"""In-process tests for the signed ops of the iPhone's page editor
(``page_editor_ops.py``), over a real store: alice's iPhone and two watches,
and bob's watch.

The merge is in ``test_page_edit.py`` and the store's side in
``test_page_edit_store.py``. Here: whose pages an ask is about, who may
change what, asks sent twice, two editors at once, a watch that has not
collected the change yet, and the shapes the iPhone reads
(``Shared/PageEditorOps.swift`` in the app repo).
"""

from __future__ import annotations

import ast
import asyncio
import contextlib
import importlib.util
import json
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from device_lookup_loader import load_into
from test_notification_tokens import _loaded_notifications
from test_watch_config_ops_inprocess import _Ctx, _handlers, _Secrets
from test_watch_config_store import _PKG, _Hass, _loaded_module

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"

PHONE = "iphone:1"
BOBS_PHONE = "iphone:2"
WATCH = "watch-A"
WATCH_2 = "watch-B"
BOBS = "watch-C"
EMPTY = "watch-D"
HOME = "AAAAAAAA-0000-4000-8000-000000000001"
DEN = "AAAAAAAA-0000-4000-8000-000000000002"
MINE = "AAAAAAAA-0000-4000-8000-000000000003"
NEW = "AAAAAAAA-0000-4000-8000-0000000000A1"
NEWER = "AAAAAAAA-0000-4000-8000-0000000000A2"
T1 = "DDDDDDDD-0000-4000-8000-000000000001"
T2 = "DDDDDDDD-0000-4000-8000-000000000002"
T3 = "DDDDDDDD-0000-4000-8000-000000000003"

_OPS = (
    "my_devices_get", "pages_list", "page_get", "page_edit", "page_create", "page_copy", "page_remove",
    "page_versions", "page_version", "page_version_restore",
    "pages_arrange", "page_tiles_make", "looks_list", "looks_save", "looks_delete",
)


def _load(name: str) -> Any:
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _PKG_DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def _load_library() -> Any:
    """The pure library, without a store."""
    with _loaded_module():
        return sys.modules[f"{_PKG}.library"]


@contextlib.contextmanager
def _loaded_looks():
    """The real ``looks_store.py`` over the package's store files in memory."""
    const = sys.modules[f"{_PKG}.const"]
    const.LOOKS_STORAGE_KEY, const.LOOKS_STORAGE_VERSION = "wrist_assistant.looks", 1
    yield _load("looks_store")


def _device(kind: str, user: str | None, name: str, **more: Any) -> Any:
    return types.SimpleNamespace(
        device_kind=kind, user_id=user, owner_iphone_id=None, device_name=name, platform=None, **more
    )


def _user(name: str, *, admin: bool = False, active: bool = True) -> Any:
    return types.SimpleNamespace(id=name, is_admin=admin, is_active=active)


def _tile(tile_id: str, entity_id: str, col: int = 0, row: int = 0, **keys: Any) -> dict:
    return {
        "id": tile_id, "entityId": entity_id, "gridCol": col, "gridRow": row, "colSpan": 6,
        "rowSpan": 4, **keys,
    }


def _pages(*pages: dict) -> dict:
    return {"schemaVersion": 1, "pages": list(pages)}


@pytest.fixture
def env():
    with _loaded_module() as store_mod, _loaded_looks() as looks_mod, _loaded_notifications() as notif_mod:
        const = sys.modules[f"{_PKG}.const"]
        const.DOMAIN, const.LIBRARY_OWNER_ID = "wrist_assistant", "library"
        registry = types.ModuleType("homeassistant.helpers.device_registry")
        registry.async_get = lambda _hass: None
        sys.modules[registry.__name__] = registry
        sys.modules["homeassistant.helpers"].device_registry = registry
        sys.modules[f"{_PKG}.notifications"] = notif_mod
        load_into(_PKG)
        for name in ("panel_access", "starter_page", "new_tile", "live_tiles", "ready_page"):
            _load(name)
        ops = _load("page_editor_ops")

        hass = _Hass()
        watches = {WATCH, WATCH_2, BOBS, EMPTY}
        phones = {PHONE, BOBS_PHONE}
        store = store_mod.WatchConfigStore(
            hass, is_paired=lambda o: o in watches, is_iphone=lambda o: o in phones
        )
        asyncio.run(store.async_load())
        looks = looks_mod.LooksStore(hass)
        asyncio.run(looks.async_load())
        secrets = _Secrets()
        secrets.entries = {
            PHONE: _device("iphone", "alice", "Alice's iPhone", screen_size="402x874", app_version="3.3", app_build="6"),
            BOBS_PHONE: _device("iphone", "bob", "Bob's iPhone"),
            WATCH: _device("watch", "alice", "Alice's Watch", screen_size="208x248", app_version="3.3", app_build="6"),
            WATCH_2: _device("watch", "alice", "Old Watch"),
            BOBS: _device("watch", "bob", "Bob's Watch"),
            EMPTY: _device("watch", "alice", "New Watch"),
        }
        den = {"id": DEN, "name": "Den", "items": [_tile(T1, "light.a"), _tile(T2, "lock.b", 6)]}
        home = {"id": HOME, "name": "Home", "switcherIcon": "house", "items": [_tile(T3, f"page.{DEN}")]}
        store.panel_save(WATCH, "pages", _pages(home, den), base_revision=0)
        store.library_pick(WATCH_2, "pages", DEN, on=True)
        store.panel_save(
            PHONE, "pages", _pages({"id": MINE, "name": "Mine", "items": [_tile(T1, "light.a")]}), base_revision=0
        )
        store.panel_save(BOBS, "pages", _pages({"id": NEWER, "name": "Bob", "items": []}), base_revision=0)
        yield types.SimpleNamespace(
            store=store, secrets=secrets, ops=ops, looks=looks, store_mod=store_mod,
            notif_mod=notif_mod, edits=0,
        )


def _ask(env, op: str, signer: str = PHONE, user: Any = None, **body: Any) -> Any:
    if user is None and signer in env.secrets.entries:
        bound = env.secrets.entries[signer].user_id
        user = _user(bound) if bound else None
    ctx = _Ctx(env.store, signer, body, env.secrets, user)
    ctx.domain_data.looks_store = env.looks
    if hasattr(env, "states"):
        ctx.hass.states = env.states
    reply = asyncio.run(getattr(env.ops, f"op_{op}")(ctx))
    json.dumps(reply.body)
    return reply


def _ok(env, op: str, **body: Any) -> dict:
    reply = _ask(env, op, **body)
    assert reply.status == 200 and reply.body["ok"] is True, reply.body
    return reply.body


def _refused(env, op: str, **body: Any) -> tuple[int, str]:
    library = json.dumps(env.store._library, sort_keys=True)
    reply = _ask(env, op, **body)
    assert reply.body["ok"] is False and reply.body["reason"] and reply.body["message"]
    assert json.dumps(env.store._library, sort_keys=True) == library
    return reply.status, reply.body["error"]


def _edit(env, page_id: str = DEN, owner: str | None = WATCH, base: int | None = None, **body: Any) -> dict:
    env.edits += 1
    where = {} if owner is None else {"owner_watch_id": owner}
    if base is None:
        base = _ok(env, "page_get", page_id=page_id, **where)["revision"]
    return {"page_id": page_id, "edit_id": f"E{env.edits}", "base_revision": base, **where, **body}


def _color(value: str, was: str | None = None) -> dict:
    return {"tiles": [{"id": T1, "set": {"color": value}, "was": {"color": was}}]}


def _held(env, owner: str, page_id: str) -> dict:
    return next(p for p in env.store.get(owner, "pages").document["pages"] if p["id"] == page_id)


# ── reading ──────────────────────────────────────────────────────────────


def test_the_pages_of_a_watch(env) -> None:
    body = _ok(env, "pages_list", owner_watch_id=WATCH)
    assert body == {
        "ok": True,
        "pages": [
            {
                "page_id": HOME, "device_kind": "watch", "name": "Home", "icon": "house", "hidden": False, "revision": 1,
                "tiles": 1, "editable": True, "shared_with": [], "slides_off": [], "touch_off": ["Alice's Watch"],
            },
            {
                "page_id": DEN, "device_kind": "watch", "name": "Den", "icon": None, "hidden": False, "revision": 1,
                "tiles": 2, "editable": True, "shared_with": ["Old Watch"], "slides_off": ["Old Watch"], "touch_off": ["Alice's Watch", "Old Watch"],
            },
        ],
        "device_kind": "watch",
        "form": None,
        "screen_size": "208x248",
        "app_version": "3.3",
        "draws_live": True,
        "draws_looks": False,
        "draws_subjects": False,
        "draws_slides": False,
    }


def test_the_iphones_own_pages(env) -> None:
    body = _ok(env, "pages_list")
    assert [page["page_id"] for page in body["pages"]] == [MINE]
    assert (body["device_kind"], body["screen_size"]) == ("iphone", "402x874")
    # A device that never told its version draws no live tiles.
    empty = _ok(env, "pages_list", owner_watch_id=EMPTY)
    assert (empty["pages"], empty["draws_live"]) == ([], False)


def test_one_page(env) -> None:
    body = _ok(env, "page_get", owner_watch_id=WATCH, page_id=DEN.lower())
    assert body["page"]["id"] == DEN and body["revision"] == 1 and body["device_kind"] == "watch"
    assert body["owners"] == ["Alice's Watch", "Old Watch"] and body["editable"] is True
    same = _ok(env, "page_get", owner_watch_id=WATCH, page_id=DEN, since_revision=1)
    assert same == {"ok": True, "unchanged": True, "revision": 1}
    assert "page" in _ok(env, "page_get", owner_watch_id=WATCH, page_id=DEN, since_revision=0)


def test_the_page_on_the_wire_has_its_looks_and_the_record_has_them_in_the_tiles(env) -> None:
    look = {"set": {"kinds": {"light": {"color": "#112233"}}}}
    body = _ok(env, "page_edit", **_edit(env, styles=look, tiles=[{"id": T2, "own": ["color"]}]))
    assert body["page"]["styles"] == look["set"] and body["page"]["items"][1]["own"] == ["color"]
    record = _held(env, WATCH, DEN)
    assert "styles" not in record and record["items"][0]["color"] == "#112233"
    assert "own" not in record["items"][1]


# ── an edit ──────────────────────────────────────────────────────────────


def test_an_edit_of_a_watchs_page(env) -> None:
    env.store.mark_delivered(WATCH, "pages", 1, confirmed=True)
    own = env.store.get(PHONE, "pages").revision
    body = _ok(env, "page_edit", **_edit(env, **_color("#d94f70")))
    assert set(body) == {"ok", "revision", "page", "clashes", "gone", "kept", "pages_revision"}
    assert body["revision"] == 2 and body["pages_revision"] == own
    record = env.store.get(WATCH, "pages")
    assert record.updated_by == PHONE and record.revision == 2
    assert record.delivered_revision == 1, "the watch has not collected it"
    assert _held(env, WATCH_2, DEN)["items"][0]["color"] == "#d94f70"


def test_an_edit_of_the_iphones_own_page(env) -> None:
    before = env.store.get(PHONE, "pages").revision
    body = _ok(env, "page_edit", **_edit(env, MINE, None, **_color("#d94f70")))
    assert body["pages_revision"] == env.store.get(PHONE, "pages").revision > before


def test_two_editors_at_once(env) -> None:
    """The panel saved in between: its other changes stay, the key both
    changed is named, and "Use theirs" is one more edit."""
    env.store.library_edit_page(
        DEN,
        {
            "edit_id": "P", "base_revision": 1, "page": {"set": {"name": "TV"}, "was": {"name": "Den"}},
            **_color("#111111"),
        },
        writer="panel:alice",
    )
    body = _ok(env, "page_edit", **_edit(env, base=1, remove=[{"id": T1}]))
    assert body["kept"] == [T1]
    body = _ok(env, "page_edit", **_edit(env, base=1, **_color("#222222")))
    assert body["page"]["name"] == "TV"
    assert body["clashes"] == [{"tile": T1, "keys": ["color"], "theirs": {"color": "#111111"}}]
    body = _ok(env, "page_edit", **_edit(env, **_color("#111111", "#222222")))
    assert body["page"]["items"][0]["color"] == "#111111" and body["clashes"] == []


def test_an_edit_sent_twice_counts_once(env) -> None:
    ask = _edit(env, add=[_tile(NEW, "light.c", 0, 4)])
    first, revision = _ok(env, "page_edit", **ask), env.store.get(WATCH, "pages").revision
    assert _ok(env, "page_edit", **ask) == first
    assert env.store.get(WATCH, "pages").revision == revision


def test_a_session_is_one_entry(env) -> None:
    held = len(env.store.history(WATCH, "pages"))
    was = None
    for value in ("#111111", "#222222", "#333333"):
        _ok(env, "page_edit", **_edit(env, **_color(value, was)))
        was = value
    assert len(env.store.history(WATCH, "pages")) == held + 1


@pytest.mark.parametrize(
    "body",
    [
        {"page": {"set": {"items": []}}},
        {"tiles": [{"id": T1, "set": {"colSpan": "wide"}}]},
        {"tiles": [{"id": T1, "set": {"showLabel": None}, "was": {"showLabel": True}}]},
        {"add": [_tile(NEW, "chart.a")]},
        {"edit_id": None},
        {"base_revision": None},
    ],
)
def test_an_edit_that_cannot_be_made(env, body: dict) -> None:
    assert _refused(env, "page_edit", **{**_edit(env), **body}) == (400, "invalid")


# ── whose pages ──────────────────────────────────────────────────────────

_ASKS: dict[str, dict] = {
    "pages_list": {},
    "page_get": {"page_id": NEWER},
    "page_edit": {"page_id": NEWER, "edit_id": "E", "base_revision": 1},
    "page_create": {"page_id": NEW, "name": "A"},
    "page_copy": {"page_id": NEWER, "new_page_id": NEW},
    "page_remove": {"page_id": NEWER},
    "pages_arrange": {"hide": [NEWER]},
    "page_tiles_make": {"entity_ids": ["light.a"]},
    "page_versions": {"page_id": NEWER},
    "page_version": {"page_id": NEWER, "id": "A"},
    "page_version_restore": {"page_id": NEWER, "id": "A"},
}


@pytest.mark.parametrize("op", list(_ASKS))
def test_another_persons_watch(env, op: str) -> None:
    for owner in (BOBS, "nobody", PHONE, 5):
        assert _refused(env, op, owner_watch_id=owner, **_ASKS[op]) == (403, "not_yours")


@pytest.mark.parametrize("op", _OPS)
def test_only_an_iphone_asks(env, op: str) -> None:
    for signer in (WATCH, "nobody"):
        assert _refused(env, op, signer=signer, **_ASKS.get(op, {})) == (403, "not_an_iphone")


@pytest.mark.parametrize("op", _OPS)
def test_before_setup_is_done(env, op: str) -> None:
    env.looks = None
    env.store, store = None, env.store
    reply = _ask(env, op, **_ASKS.get(op, {}))
    assert (reply.status, reply.body["error"]) == (503, "unavailable")
    env.store = store


@pytest.mark.parametrize("op", ["page_get", "page_edit", "page_copy", "page_remove"])
def test_a_page_the_device_does_not_have(env, op: str) -> None:
    for owner in ({}, {"owner_watch_id": WATCH_2}):
        assert _refused(env, op, **{**_ASKS[op], "page_id": HOME}, **owner) == (404, "not_found")
        assert _refused(env, op, **{**_ASKS[op], "page_id": None}, **owner) == (404, "not_found")


def test_a_page_somebody_else_has_too(env) -> None:
    """It can be read, copied and taken off, and not changed."""
    env.store.library_pick(BOBS, "pages", DEN, on=True)
    listed = _ok(env, "pages_list", owner_watch_id=WATCH)["pages"][1]
    assert listed["editable"] is False and listed["shared_with"] == ["Old Watch", "Bob's Watch"]
    assert _ok(env, "page_get", owner_watch_id=WATCH, page_id=DEN)["editable"] is False
    ask = _edit(env, **_color("#d94f70"))
    assert _refused(env, "page_edit", **ask) == (409, "shared_with_others")
    assert _ask(env, "page_edit", **ask).body["owners"] == ["Bob's Watch"]

    copied = _ok(env, "page_copy", owner_watch_id=WATCH, page_id=DEN, new_page_id=NEW)
    assert _ok(env, "page_edit", **_edit(env, copied["page_id"], page={"set": {"name": "Ours"}}))
    _ok(env, "page_remove", owner_watch_id=WATCH, page_id=DEN)
    _ok(env, "page_remove", owner_watch_id=WATCH_2, page_id=DEN)
    assert _held(env, BOBS, DEN), "Bob keeps it"


def test_an_administrator_changes_it(env) -> None:
    env.store.library_pick(BOBS, "pages", DEN, on=True)
    ask = _edit(env, **_color("#d94f70"))
    retired = _ask(env, "page_edit", user=_user("alice", admin=True, active=False), **ask)
    assert retired.body["error"] == "shared_with_others"
    assert _ask(env, "page_edit", user=_user("alice", admin=True), **ask).status == 200
    assert _held(env, BOBS, DEN)["items"][0]["color"] == "#d94f70"


def test_an_old_pair_bound_to_nobody(env) -> None:
    """A watch that names the iPhone as its own is its own; one bound to
    nobody that does not is somebody else's."""
    env.secrets.entries[PHONE].user_id = None
    for watch in (WATCH, WATCH_2):
        env.secrets.entries[watch].user_id = None
    env.secrets.entries[WATCH].owner_iphone_id = PHONE
    assert _refused(env, "page_edit", **_edit(env, **_color("#d94f70"))) == (409, "shared_with_others")
    env.secrets.entries[WATCH_2].owner_iphone_id = PHONE
    assert _ok(env, "page_edit", **_edit(env, **_color("#d94f70")))


@pytest.mark.parametrize("bound", ["alice", None])
def test_a_watch_of_somebody_else_that_names_this_iphone(env, bound: str | None) -> None:
    """Whose a watch is, is who it is bound to: naming an iPhone opens
    nothing, neither the watch nor a page it has."""
    env.secrets.entries[PHONE].user_id = bound
    env.secrets.entries[WATCH].user_id = bound
    env.secrets.entries[WATCH].owner_iphone_id = PHONE
    env.secrets.entries[WATCH_2].user_id = "bob"
    env.secrets.entries[WATCH_2].owner_iphone_id = PHONE
    assert _refused(env, "pages_list", owner_watch_id=WATCH_2) == (403, "not_yours")
    assert _refused(env, "page_edit", **_edit(env, **_color("#d94f70"))) == (409, "shared_with_others")


def test_a_page_on_a_forgotten_device_is_not_editable(env) -> None:
    del env.secrets.entries[WATCH_2]
    assert _refused(env, "page_edit", **_edit(env, **_color("#d94f70"))) == (409, "shared_with_others")


# ── making, copying, removing, arranging ─────────────────────────────────


def test_a_new_page_is_made_once(env) -> None:
    ask = {"owner_watch_id": WATCH, "page_id": NEW, "name": "Kitchen"}
    body = _ok(env, "page_create", **ask)
    assert body == {
        "ok": True, "page_id": NEW, "revision": 1, "already": False,
        "pages_revision": env.store.get(PHONE, "pages").revision,
    }
    assert _ok(env, "page_create", **ask)["already"] is True
    assert [p["name"] for p in env.store.get(WATCH, "pages").document["pages"]] == ["Home", "Den", "Kitchen"]
    # The page id of somebody else's page is taken.
    assert _refused(env, "page_create", owner_watch_id=WATCH, page_id=NEWER, name="A") == (400, "invalid")
    assert _refused(env, "page_create", owner_watch_id=EMPTY, page_id=NEWER, name="A") == (409, "no_pages_record")


def test_a_new_page_of_the_iphone(env) -> None:
    before = env.store.get(PHONE, "pages").revision
    page = {"items": [_tile(T1, "map.home")], "styles": {"page": {"color": "#112233"}}}
    body = _ok(env, "page_create", page_id=NEW, name="Map", page=page)
    assert body["pages_revision"] == env.store.get(PHONE, "pages").revision == before + 1
    assert _ok(env, "page_get", page_id=NEW)["page"]["styles"] == page["styles"]


@pytest.mark.parametrize(
    ("source", "to", "on"),
    [
        ({"owner_watch_id": WATCH, "page_id": DEN}, {}, WATCH),
        ({"owner_watch_id": WATCH, "page_id": DEN}, {"to_owner_watch_id": WATCH_2}, WATCH_2),
        ({"owner_watch_id": WATCH, "page_id": DEN}, {"to_self": True}, PHONE),
        ({"page_id": MINE}, {"to_owner_watch_id": WATCH}, WATCH),
        ({"page_id": MINE}, {}, PHONE),
    ],
)
def test_copies(env, source: dict, to: dict, on: str) -> None:
    ask = {**source, **to, "new_page_id": NEW, "name": "Copy"}
    body = _ok(env, "page_copy", **ask)
    assert (body["page_id"], body["already"], body["left_out"]) == (NEW, False, [])
    assert env.store.get(on, "pages").document["pages"][-1]["name"] == "Copy"
    assert env.store.device_page(on, NEW)["device_kind"] == ("iphone" if on == PHONE else "watch")
    assert _ok(env, "page_copy", **ask)["already"] is True


def test_a_copy_goes_to_one_of_the_persons_own(env) -> None:
    ask = {"page_id": MINE, "new_page_id": NEW}
    assert _refused(env, "page_copy", **ask, to_owner_watch_id=BOBS) == (403, "not_yours")
    assert _refused(env, "page_copy", **ask, to_owner_watch_id=EMPTY) == (409, "no_pages_record")
    assert _refused(env, "page_copy", **ask, to_owner_watch_id=WATCH, to_self=True) == (400, "invalid")
    assert _refused(env, "page_copy", **ask, name="") == (400, "invalid")


def test_order_and_hidden(env) -> None:
    _ok(env, "pages_arrange", owner_watch_id=WATCH, order=[DEN, HOME], hide=[HOME])
    pages = _ok(env, "pages_list", owner_watch_id=WATCH)["pages"]
    assert [(page["page_id"], page["hidden"]) for page in pages] == [(DEN, False), (HOME, True)]
    revision = env.store.get(WATCH, "pages").revision
    _ok(env, "pages_arrange", owner_watch_id=WATCH, order=[DEN, HOME])
    assert env.store.get(WATCH, "pages").revision == revision, "nothing changed"
    assert _refused(env, "pages_arrange", owner_watch_id=WATCH, hide=HOME) == (400, "invalid")


def test_removing_a_page_leaves_what_is_somebody_elses(env) -> None:
    """A page only alice's iPhone has goes from the home with the tiles and
    slots that open it on hers. Bob's dead link is his to take off."""
    link = _tile(T2, f"page.{MINE}", 6)
    env.store.panel_save(
        BOBS_PHONE, "pages", _pages({"id": NEW, "name": "Bob's", "items": [_tile(T1, "light.a"), link]}),
        base_revision=0,
    )
    hers = env.store.get(PHONE, "pages").document["pages"]
    env.store.panel_save(
        PHONE, "pages", _pages(*hers, {"id": DEN, "name": "Hers", "items": [link]}),
        base_revision=env.store.get(PHONE, "pages").revision,
    )
    slot = {"id": "S1", "action": {"type": "navigateToPage", "pageId": MINE}, "position": "topLeft"}
    menus = {
        "schemaVersion": 1, "quickAction": {"schemaVersion": 1, "slots": [slot]},
        "pageSwitcher": {"schemaVersion": 1}, "entityRadial": {"schemaVersion": 1},
    }
    for owner in (PHONE, BOBS_PHONE):
        env.store.panel_save(owner, "menus", menus, base_revision=0)
    assert env.store.library_summary()["picks"][PHONE]["menus"] != (
        env.store.library_summary()["picks"][BOBS_PHONE]["menus"]
    )
    bobs = {kind: env.store.get(BOBS_PHONE, kind).revision for kind in ("pages", "menus")}

    _ok(env, "page_remove", page_id=MINE)
    assert MINE not in {page["page_id"] for page in env.store.library_summary()["pages"].values()}
    assert _held(env, PHONE, DEN)["items"] == []
    assert env.store.get(PHONE, "menus").document["quickAction"]["slots"] == []
    assert [tile["id"] for tile in _held(env, BOBS_PHONE, NEW)["items"]] == [T1, T2]
    assert {kind: env.store.get(BOBS_PHONE, kind).revision for kind in bobs} == bobs


def test_a_page_goes_only_while_it_is_as_the_editor_knew_it(env) -> None:
    revision = _ok(env, "page_get", page_id=MINE)["revision"]
    assert _refused(env, "page_remove", page_id=MINE, if_revision=revision + 1) == (409, "changed")
    assert _refused(env, "page_remove", page_id=MINE, if_revision="1") == (400, "invalid")
    assert _refused(env, "page_remove", page_id=MINE, if_revision=True) == (400, "invalid")
    assert _ok(env, "page_get", page_id=MINE)["revision"] == revision
    _ok(env, "page_remove", page_id=MINE, if_revision=revision)
    assert _refused(env, "page_get", page_id=MINE) == (404, "not_found")


def test_removing_a_page_clears_that_devices_taps(env) -> None:
    told = []
    env.store._clear_page = lambda owner, page_id: told.append((owner, page_id))
    _ok(env, "page_remove", owner_watch_id=WATCH_2, page_id=DEN.lower())
    assert told == [(WATCH_2, DEN)], "the other watch still has it"
    assert _refused(env, "page_remove", owner_watch_id=WATCH_2, page_id=DEN) == (404, "not_found")
    assert len(told) == 1


def test_a_complication_that_opened_a_page_that_is_gone_opens_nothing() -> None:
    """Setup's side of it (``__init__.py``), over stand-in stores."""
    library = _load_library()
    source = (_PKG_DIR / "__init__.py").read_text()
    [function] = [
        node for node in ast.parse(source).body
        if isinstance(node, ast.FunctionDef) and node.name == "_clear_complication_page"
    ]
    refused = type("ComplicationStoreError", (Exception,), {})
    names = {
        "ComplicationStore": object, "ComplicationStoreError": refused,
        "clear_complication_page": library.clear_complication_page,
        "_LOGGER": types.SimpleNamespace(warning=lambda *_args: warned.append(1)),
    }
    exec(compile(ast.Module([function], []), "__init__", "exec"), names)

    def tap(page_id: str) -> dict:
        return {"action": {"type": "openPage"}, "openPageId": page_id, "openPageName": "Den"}

    opens = {
        "name": "A", "tapAction": {"type": "openPage"}, "openPageId": DEN.lower(), "openPageName": "Den",
        "elements": [
            {"kind": "tap", "payload": tap(DEN)},
            {"kind": "tap", "payload": tap(HOME)},
            {"kind": "list", "payload": {"template": [{"kind": "tap", "payload": tap(DEN)}]}},
        ],
    }
    other = {"name": "B", "tapAction": {"type": "openPage"}, "openPageId": HOME, "elements": []}
    records = [
        types.SimpleNamespace(id="full", document=opens, revision=1),
        types.SimpleNamespace(id="1", document=opens, revision=4),
        types.SimpleNamespace(id="2", document=other, revision=5),
    ]
    saved, warned = [], []

    def save(owner: str, document: dict, *, base_revision: int, updated_by: str) -> None:
        if base_revision == 1:
            raise refused("no")
        saved.append((owner, document, base_revision))

    store = types.SimpleNamespace(list=lambda _owner: records, save=save)
    names["_clear_complication_page"](store, WATCH, DEN)
    [(owner, document, base)] = saved
    assert (owner, base, len(warned)) == (WATCH, 4, 1)
    nothing = {"action": {"type": "none"}}
    assert document == {
        "name": "A", "tapAction": {"type": "none"},
        "elements": [
            {"kind": "tap", "payload": nothing},
            {"kind": "tap", "payload": tap(HOME)},
            {"kind": "list", "payload": {"template": [{"kind": "tap", "payload": nothing}]}},
        ],
    }


# ── earlier versions ─────────────────────────────────────────────────────


def test_going_back_to_an_earlier_version_and_undoing_it(env) -> None:
    where = {"owner_watch_id": WATCH, "page_id": DEN}
    assert _ok(env, "page_versions", **where)["versions"] == []
    first = _ok(env, "page_get", **where)["page"]
    for value, was in (("#111111", None), ("#222222", "#111111")):
        _ok(env, "page_edit", **_edit(env, **_color(value, was)))
    [version] = _ok(env, "page_versions", **where)["versions"]
    assert set(version) == {"id", "until", "by"} and version["by"] == "Alice's iPhone"
    assert _ok(env, "page_version", id=version["id"].lower(), **where)["page"] == first
    revision = env.store.get(WATCH_2, "pages").revision
    body = _ok(env, "page_version_restore", id=version["id"], **where)
    assert set(body) == {"ok", "revision", "page", "undo", "pages_revision"}
    assert body["page"] == first and body["revision"] == 4
    assert env.store.get(WATCH_2, "pages").revision == revision + 1, "every device that has it"
    # The version that is the page now is not offered; the one it replaced is.
    assert [held["id"] for held in _ok(env, "page_versions", **where)["versions"]] == [body["undo"]]
    # A lost answer asked again changes nothing.
    again = _ok(env, "page_version_restore", id=version["id"], **where)
    assert again["undo"] is None and again["revision"] == 4
    back = _ok(env, "page_version_restore", id=body["undo"], **where)
    assert back["page"]["items"][0]["color"] == "#222222"


def test_the_panels_change_has_no_name_and_who_may_go_back(env) -> None:
    env.store.library_edit_page(DEN, {"edit_id": "P", "base_revision": 1, **_color("#111111")}, writer="panel:alice")
    where = {"owner_watch_id": WATCH, "page_id": DEN}
    [version] = _ok(env, "page_versions", **where)["versions"]
    assert version["by"] is None
    assert _refused(env, "page_version", id="gone", **where) == (404, "not_found")
    assert _refused(env, "page_version_restore", id=5, **where) == (404, "not_found")
    assert _refused(env, "page_versions", page_id=NEWER) == (404, "not_found")
    env.store.library_pick(BOBS, "pages", DEN, on=True)
    assert _refused(env, "page_version_restore", id=version["id"], **where) == (409, "shared_with_others")
    assert _ok(env, "page_version", id=version["id"], **where)["page"]["name"] == "Den"


@pytest.mark.parametrize(("owner", "kind"), [(WATCH, "watch"), (None, "iphone")])
def test_a_page_home_assistant_lays_out(env, monkeypatch, owner: str | None, kind: str) -> None:
    asked = []

    async def hourly(_hass, page_kind):
        return {f"sensor.{page_kind}"}

    def build(_hass, *args, **more):
        assert more["hourly"] == {"sensor.room"}
        asked.append((args[0], more["area_id"], more["device_kind"]))
        return {"id": args[1], "name": more["name"], "items": [_tile(T1, "light.a")]}

    monkeypatch.setattr(env.ops, "build_ready_page", build)
    monkeypatch.setattr(env.ops, "async_hourly", hourly)
    where = {} if owner is None else {"owner_watch_id": owner}
    ask = {"page_id": NEW, "name": "Kitchen", "ready": {"kind": "room", "area_id": "kitchen"}, **where}
    assert _ok(env, "page_create", **ask)["already"] is False
    assert asked == [("room", "kitchen", kind)]
    assert _held(env, owner or PHONE, NEW)["items"][0]["entityId"] == "light.a"
    assert _ok(env, "page_create", **ask)["already"] is True
    assert _refused(env, "page_create", **{**ask, "page": {}}) == (400, "invalid")
    assert _refused(env, "page_create", **{**ask, "ready": "room"}) == (400, "invalid")

    def nothing(*_args, **_more):
        raise env.ops.ReadyPageError("empty", "Kitchen has nothing to show")

    monkeypatch.setattr(env.ops, "build_ready_page", nothing)
    assert _refused(env, "page_create", **{**ask, "page_id": T3}) == (409, "empty")


def test_whether_a_laid_out_page_may_hold_live_tiles(env, monkeypatch) -> None:
    asked = []

    def build(_hass, *args, **more):
        asked.append((more["live"], more["newer"]))
        return {"id": args[1], "name": "Home", "items": []}

    monkeypatch.setattr(env.ops, "build_ready_page", build)
    watch, phone = env.secrets.entries[WATCH], env.secrets.entries[PHONE]
    for owner, entry, version, said, live in (
        (WATCH, watch, "3.3", None, (True, True)),
        (WATCH, watch, "3.2.4", None, (False, False)),
        # What the iPhone says of itself is not said of the watch.
        (WATCH, watch, "3.2.4", True, (False, False)),
        (None, phone, "3.2.4", None, (False, False)),
        # Nor is it enough for the ten newer pages.
        (None, phone, "3.2.4", True, (True, False)),
        (None, phone, "3.3", True, (True, True)),
    ):
        entry.app_version = version
        ready = {"kind": "home"} if said is None else {"kind": "home", "live": said}
        where = {} if owner is None else {"owner_watch_id": owner}
        page_id = f"7B1E0C2A-5D3F-4A8B-9C6D-{len(asked):012d}"
        _ok(env, "page_create", page_id=page_id, name="Home", ready=ready, **where)
        assert asked[-1] == live


# ── new tiles and looks ──────────────────────────────────────────────────


@pytest.fixture
def home(env):
    registry = types.ModuleType("homeassistant.helpers.entity_registry")
    registry.async_get = lambda _hass: types.SimpleNamespace(async_get=lambda _entity_id: None)
    sys.modules[registry.__name__] = registry
    sys.modules["homeassistant.helpers"].entity_registry = registry
    lamp = types.SimpleNamespace(entity_id="light.a", state="on", attributes={"friendly_name": "Lamp"})
    env.states = types.SimpleNamespace(
        async_all=lambda: [lamp], get=lambda entity_id: lamp if entity_id == "light.a" else None
    )
    return env


def test_new_tiles_can_be_added_as_they_come(home) -> None:
    [tile] = _ok(home, "page_tiles_make", owner_watch_id=WATCH, entity_ids=["light.a"])["tiles"]
    assert tile["customLabel"] == "Lamp" and tile["icon"] == "lightbulb"
    assert "gridCol" not in tile and (tile["colSpan"], tile["rowSpan"]) == (6, 4)
    body = _ok(home, "page_edit", **_edit(home, add=[{**tile, "gridCol": 0, "gridRow": 4}]))
    assert body["page"]["items"][-1] == {**tile, "gridCol": 0, "gridRow": 4}, "nothing was missing"
    _ok(home, "page_edit", **_edit(home, page={"set": {"themeOverride": "ember"}}))
    [ember] = _ok(home, "page_tiles_make", owner_watch_id=WATCH, page_id=DEN, entity_ids=["light.a"])["tiles"]
    assert ember["color"] != tile["color"]

    # A theme the editor picked and has not sent yet goes before the page's.
    def color(**ask: Any) -> str:
        ask = {"owner_watch_id": WATCH, "entity_ids": ["light.a"], **ask}
        return _ok(home, "page_tiles_make", **ask)["tiles"][0]["color"]

    assert color(theme="ember") == ember["color"]
    assert color(page_id=DEN, theme="neonLagoon") == tile["color"]
    assert color(page_id=DEN, gradient=True).startswith("GRADIENT|")
    assert color(page_id=DEN, gradient=False) == ember["color"]
    assert _refused(home, "page_tiles_make", entity_ids=["light.a"], theme=1) == (400, "invalid")
    assert _refused(home, "page_tiles_make", entity_ids=["light.a"], gradient=1) == (400, "invalid")


def test_no_tile_for_that(home) -> None:
    assert _refused(home, "page_tiles_make", entity_ids=["nope.a"]) == (400, "invalid")
    assert _refused(home, "page_tiles_make") == (400, "invalid")
    assert _refused(home, "page_tiles_make", entity_ids=["light.a"], page_id=HOME) == (404, "not_found")


def test_the_homes_looks(env) -> None:
    assert _ok(env, "looks_list") == {"ok": True, "looks": []}
    arrange = {"v": 1, "parts": {"icon": {"spot": "tl", "dx": 0.1}}}
    [look] = _ok(env, "looks_save", name="Big", arrange=arrange)["looks"]
    assert look["name"] == "Big" and look["arrange"] == arrange
    assert _ok(env, "looks_list", signer=BOBS_PHONE)["looks"] == [look], "the whole home's"
    assert _refused(env, "looks_save", name="Bad", arrange={"nope": 1}) == (400, "invalid")
    assert _refused(env, "looks_delete", id="gone") == (404, "not_found")
    assert _refused(env, "looks_delete", id=[1]) == (400, "invalid")
    assert _ok(env, "looks_delete", id=look["id"])["looks"] == []


# ── beside the older ops ─────────────────────────────────────────────────


def test_a_whole_put_that_names_a_watch_still_saves_the_iphones_own(env) -> None:
    """What apps from before the page ops do, and what they rely on."""
    views = _handlers(env.store_mod, env.notif_mod)
    held = env.store.get(PHONE, "pages")
    document = {"schemaVersion": 1, "pages": [{"id": MINE, "name": "Renamed", "items": []}]}
    watch = env.store.get(WATCH, "pages").revision
    reply = asyncio.run(
        views["_op_watch_config_put"](
            _Ctx(
                env.store, PHONE,
                {
                    "kind": "pages", "owner_watch_id": WATCH, "base_revision": held.revision,
                    "hash": "b" * 64, "document": document,
                },
                env.secrets, _user("alice"),
            )
        )
    )
    assert reply.status == 200
    assert _held(env, PHONE, MINE)["name"] == "Renamed"
    assert env.store.get(WATCH, "pages").revision == watch


def test_the_ops_are_served_and_announced() -> None:
    tree = ast.parse((_PKG_DIR / "wa_v2_views.py").read_text())
    table = next(
        node.value
        for node in tree.body
        if isinstance(node, ast.AnnAssign) and getattr(node.target, "id", None) == "_OP_HANDLERS"
    )
    served = {
        key.value: ast.unparse(value) for key, value in zip(table.keys, table.values, strict=True)
    }
    for op in _OPS:
        assert served[op] == f"page_editor_ops.op_{op}"
    assert 'PAGE_EDIT_CAPABILITY = "page_edit"' in (_PKG_DIR / "const.py").read_text()
