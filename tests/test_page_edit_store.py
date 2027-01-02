"""In-process tests for the store's side of editing a page key by key
(``WatchConfigStore.library_edit_page``) and of one device's pages
(``device_page*``). ``test_page_edit.py`` has the pure merge, and
``test_page_edit_ops.py`` the signed ops over these.
"""

from __future__ import annotations

import asyncio
import copy

import pytest
from test_library_store import (
    HOME,
    LIGHTS,
    PHONE,
    SYSTEM,
    WATCH,
    WATCH_2,
    WATCH_3,
    _doc,
    _Env,
    _ids,
    _page,
    _seed,
)
from test_watch_config_store import _loaded_module

DEN = "CCCCCCCC-0000-4000-8000-000000000001"
SPARE = "CCCCCCCC-0000-4000-8000-000000000002"
NEW = "CCCCCCCC-0000-4000-8000-0000000000A1"
T1 = "DDDDDDDD-0000-4000-8000-000000000001"
T2 = "DDDDDDDD-0000-4000-8000-000000000002"
T3 = "DDDDDDDD-0000-4000-8000-000000000003"
STATUS = "BBBBBBBB-0000-4000-8000-000000000001"


def _tile(tile_id: str, entity_id: str, col: int = 0, row: int = 0, **keys) -> dict:
    return {
        "id": tile_id, "entityId": entity_id, "gridCol": col, "gridRow": row, "colSpan": 6,
        "rowSpan": 4, **keys,
    }


def _den(**keys) -> dict:
    return {"id": DEN, "name": "Den", **keys, "items": [_tile(T1, "light.a"), _tile(T2, "lock.b", 6)]}


def _pages(*pages: dict) -> dict:
    return {"schemaVersion": 1, "pages": list(pages)}


@pytest.fixture
def env():
    """A page on two watches, another on the first alone, and an iPhone."""
    with _loaded_module() as mod:
        env = _Env(mod=mod, renamed=[], awaiting=set(), changes=[], store=None)
        home = {"id": HOME, "name": "Home", "items": [_tile(T3, f"page.{DEN}")]}
        system = {"id": SYSTEM, "name": "Settings", "isSystemPage": True, "items": []}
        _seed(
            mod,
            {
                WATCH: {"pages": _pages(system, home, _den())},
                WATCH_2: {"pages": _pages(_den())},
                PHONE: {"pages": _pages({"id": LIGHTS, "name": "Lights", "items": [_tile(T1, "light.a")]})},
            },
        )
        env.store_now()
        env.edits = 0
        yield env


def _edit(env, body: dict, *, writer: str = PHONE, item_id: str = DEN, base: int | None = None, edit_id=None):
    env.edits += 1
    if base is None:
        base = env.store.library_item("pages", item_id)["revision"]
    return env.store.library_edit_page(
        item_id,
        {"edit_id": edit_id or f"edit-{env.edits}", "base_revision": base, **body},
        writer=writer,
        updated_by=writer,
    )


def _color(value: str | None, was: str | None = None, tile_id: str = T1) -> dict:
    return {"tiles": [{"id": tile_id, "set": {"color": value}, "was": {"color": was}}]}


# ── an edit ──────────────────────────────────────────────────────────────


def test_an_edit_reaches_every_device_that_has_the_page(env) -> None:
    before = env.store.get(WATCH, "pages").revision
    delivered = env.store.get(WATCH, "pages").delivered_revision
    reply = _edit(env, _color("#d94f70"))
    assert reply["revision"] == 2 and reply["page"]["items"][0]["color"] == "#d94f70"
    assert reply["clashes"] == reply["gone"] == reply["kept"] == []
    for owner in (WATCH, WATCH_2):
        assert _page(_doc(env, owner), DEN)["items"][0]["color"] == "#d94f70"
    record = env.store.get(WATCH, "pages")
    assert record.revision > before and record.updated_by == PHONE
    assert record.delivered_revision == delivered, "nothing says the watch holds it"
    assert env.changes == [(WATCH, "pages"), (WATCH_2, "pages")]


def test_the_reply_is_the_raw_page_and_the_device_gets_the_looks(env) -> None:
    reply = _edit(env, {"styles": {"set": {"kinds": {"light": {"color": "#112233"}}}}})
    assert reply["page"]["styles"] == {"kinds": {"light": {"color": "#112233"}}}
    page = _page(_doc(env, WATCH), DEN)
    assert "styles" not in page and page["items"][0]["color"] == "#112233"


def test_two_people_at_once(env) -> None:
    """The second one's page is one revision old: both changes stay, and the
    key both changed is the second one's, with the first one's named."""
    _edit(env, {**_color("#111111"), "page": {"set": {"name": "TV"}, "was": {"name": "Den"}}}, writer="other")
    reply = _edit(
        env,
        {"tiles": [{"id": T1, "set": {"color": "#222222", "icon": "lamp"}, "was": {"color": None, "icon": None}}]},
        base=1,
    )
    assert reply["page"]["name"] == "TV"
    assert reply["page"]["items"][0]["color"] == "#222222"
    assert reply["clashes"] == [{"tile": T1, "keys": ["color"], "theirs": {"color": "#111111"}}]
    # "Use theirs" is one more edit.
    again = _edit(env, _color("#111111", "#222222"))
    assert again["page"]["items"][0]["color"] == "#111111" and not again["clashes"]


def test_an_edit_sent_again_changes_nothing(env) -> None:
    first = _edit(env, {**_color("#111111"), "add": [_tile(NEW, "light.c", 0, 8)]}, edit_id="Same")
    _edit(env, _color("#333333", "#111111"), writer="other")
    changes = len(env.changes)
    again = _edit(env, {**_color("#111111"), "add": [_tile(NEW, "light.c", 0, 8)]}, edit_id="same", base=1)
    assert len(env.changes) == changes
    assert again["revision"] == first["revision"] + 1, "the page as it is now"
    assert again["page"]["items"][0]["color"] == "#333333"
    assert len(again["page"]["items"]) == 3
    # Somebody else's edit of the same name is another edit.
    assert _edit(env, _color("#444444", "#333333"), writer="other", edit_id="same")["page"]["items"][0][
        "color"
    ] == "#444444"


def test_an_edit_sent_again_is_answered_with_what_it_replaced(env) -> None:
    _edit(env, _color("#111111"), writer="other")
    first = _edit(env, {**_color("#222222"), "remove": [{"id": T3}]}, base=1, edit_id="E")
    assert first["clashes"] and _edit(env, {}, base=1, edit_id="E")["clashes"] == first["clashes"]


def test_the_edits_remembered_are_bounded(env, monkeypatch) -> None:
    monkeypatch.setattr(env.mod, "_EDITS_REMEMBERED", 3)
    for _ in range(6):
        _edit(env, {})
    assert len(env.store._edits) == 3


def test_an_edit_that_changes_nothing_writes_nothing(env) -> None:
    env.changes.clear()
    reply = _edit(env, _color(None))
    assert reply["revision"] == 1 and env.changes == []


def test_a_tile_somebody_changed_since_is_kept(env) -> None:
    _edit(env, _color("#111111"), writer="other")
    reply = _edit(env, {"remove": [{"id": T1}, {"id": T2.lower()}]}, base=1)
    assert reply["kept"] == [T1] and [tile["id"] for tile in reply["page"]["items"]] == [T1]
    assert _edit(env, {"remove": [{"id": T1}]})["page"]["items"] == []


def test_after_a_restart_an_old_base_removes_nothing(env) -> None:
    _edit(env, _color("#111111"), writer="other")
    asyncio.run(env.store.async_shutdown())
    env.store_now()
    assert env.store.library_item("pages", DEN)["revision"] == 2
    assert _edit(env, {"remove": [{"id": T2}]}, base=1)["kept"] == [T2]
    assert _edit(env, {"remove": [{"id": T2}]}, base=2)["kept"] == []


def test_a_panel_save_counts_as_a_change(env) -> None:
    document = env.store.library_item("pages", DEN)["document"]
    document["pages"][0]["items"][1]["color"] = "#ffffff"
    env.store.library_save_item("pages", DEN, 1, document, knows_kinds=True, knows_styles=True)
    assert _edit(env, {"remove": [{"id": T1}, {"id": T2}]}, base=1)["kept"] == [T2]


@pytest.mark.parametrize(
    "body",
    [
        {"page": {"set": {"items": []}}},
        {"tiles": [{"id": T1, "set": {"color": 7}}]},
        {"tiles": [{"id": T1, "set": {"arrange": {"nope": 1}}}]},
        {"tiles": [{"id": T1, "set": {"iconPhotoId": "not a photo"}}]},
        {"add": [_tile(NEW, "map.home")]},
        {"tiles": [{"id": T1, "set": {"entityId": "web.page"}, "was": {"entityId": "light.a"}}]},
        {"styles": {"set": {"kinds": {"cover": {"color": "#ffffff"}}}}},
        {"styles": {"set": {"page": {"tileControl": "slider"}}}},
        {"styles": {"set": {"page": {"arrange": {"nope": 1}}}}},
        {"page": {"set": {"switcherText": "x" * 2_000_000}}},
        {"edit_id": ""},
        {"edit_id": 5},
        {"edit_id": "x" * 101},
        {"base_revision": "1"},
    ],
)
def test_refused_with_nothing_written(env, body: dict) -> None:
    env.changes.clear()
    library = copy.deepcopy(env.store._library)
    with pytest.raises(env.mod.WatchConfigStoreError) as err:
        env.store.library_edit_page(DEN, {"edit_id": "E", "base_revision": 1, **body}, writer=PHONE)
    assert err.value.code == "invalid" and err.value.message
    assert env.store._library == library and env.changes == []
    # Sent right, the same edit id works.
    assert _edit(env, _color("#ffffff"), edit_id="E")["revision"] == 2


def test_an_iphone_page_takes_what_only_an_iphone_draws(env) -> None:
    reply = _edit(env, {"add": [_tile(NEW, "map.home", 0, 4)]}, item_id=LIGHTS)
    assert len(reply["page"]["items"]) == 2
    assert _page(_doc(env, PHONE), LIGHTS)["items"][1]["entityId"] == "map.home"


def test_an_old_fault_in_another_tile_keeps_no_edit_out(env) -> None:
    """A device's save may hold a value the panel would refuse."""
    document = _doc(env, WATCH_2)
    document["pages"][0]["items"][1]["arrange"] = {"nope": 1}
    env.store.put(
        WATCH_2, "pages", document, base_revision=env.store.get(WATCH_2, "pages").revision,
        document_hash="a" * 64, updated_by=WATCH_2,
    )
    assert _edit(env, _color("#ffffff"))["page"]["items"][0]["color"] == "#ffffff"


def test_no_such_page(env) -> None:
    with pytest.raises(env.mod.WatchConfigStoreError) as err:
        env.store.library_edit_page(SPARE, {"edit_id": "E", "base_revision": 1}, writer=PHONE)
    assert err.value.code == "not_found"


# ── one session, one entry ───────────────────────────────────────────────


@pytest.fixture
def clock(env, monkeypatch):
    now = [1000.0]
    monkeypatch.setattr(env.mod.time, "monotonic", lambda: now[0])
    return now


def _history(env, owner: str = WATCH) -> list:
    return env.store.history(owner, "pages")


def test_a_session_is_one_entry_with_the_page_from_before_it(env, clock) -> None:
    held = len(_history(env))
    for n in range(5):
        clock[0] += 599
        _edit(env, _color(f"#11111{n}", f"#11111{n - 1}" if n else None))
    entries = _history(env)
    assert len(entries) == held + 1
    newest = max(entries, key=lambda entry: entry.revision)
    assert "color" not in _page(newest.document, DEN)["items"][0]


def test_what_ends_a_session(env, clock) -> None:
    held = len(_history(env))
    _edit(env, _color("#111111"))
    clock[0] += 600
    _edit(env, _color("#111112", "#111111"))
    assert len(_history(env)) == held + 2, "ten minutes later"
    _edit(env, _color("#111113", "#111112"), writer="other")
    assert len(_history(env)) == held + 3, "somebody else"
    _edit(env, {"page": {"set": {"name": "First"}}}, item_id=HOME, writer="other")
    assert len(_history(env)) == held + 4, "another page"
    env.store.device_pages_arrange(WATCH, [DEN, HOME], updated_by="other")
    _edit(env, {"page": {"set": {"name": "Second"}}}, item_id=HOME, writer="other")
    entries = _history(env)
    assert len(entries) == min(held + 6, env.mod.WATCH_CONFIG_HISTORY_LIMIT), "a save in between"


# ── the library's own listeners ──────────────────────────────────────────


def test_the_library_tells_of_a_page_no_device_has(env) -> None:
    heard: list[tuple] = []
    remove = env.store.async_add_library_listener(
        lambda change: heard.append((change.kind, change.item_id, change.revision))
    )
    env.store.library_create_item("pages", _pages({"id": SPARE, "name": "Spare", "items": []}), "watch")
    env.changes.clear()
    _edit(env, {"add": [_tile(NEW, "light.c")]}, item_id=SPARE)
    assert env.changes == [], "no device has it"
    env.store.library_delete("pages", SPARE)
    assert heard == [("pages", SPARE, 1), ("pages", SPARE, 2), ("pages", SPARE, 0)]
    _edit(env, _color("#111111"))
    assert heard[3:] == [("pages", DEN, 2)]
    env.store.device_pages_arrange(WATCH, hide=[DEN], updated_by=PHONE)
    assert len(heard) == 4, "no page changed"
    remove()
    _edit(env, _color("#111112", "#111111"))
    assert len(heard) == 4


def test_a_listener_that_fails_stops_nothing(env) -> None:
    def broken(_change) -> None:
        raise RuntimeError("no")

    env.store.async_add_library_listener(broken)
    assert _edit(env, _color("#111111"))["revision"] == 2


# ── one device's pages ───────────────────────────────────────────────────


def test_the_pages_of_a_device(env) -> None:
    env.store.device_pages_arrange(WATCH, hide=[DEN.lower()], updated_by=PHONE)
    assert env.store.device_pages(WATCH) == [
        {
            "item_id": HOME, "page_id": HOME, "device_kind": "watch", "name": "Home", "icon": None, "hidden": False,
            "revision": 1, "tiles": 1, "one_picture": False, "owners": [WATCH],
        },
        {
            "item_id": DEN, "page_id": DEN, "device_kind": "watch", "name": "Den", "icon": None, "hidden": True,
            "revision": 1, "tiles": 2, "one_picture": False, "owners": [WATCH, WATCH_2],
        },
    ]
    assert env.store.device_pages(WATCH_3) == []
    assert env.store.device_page(WATCH, DEN.lower())["owners"] == [WATCH, WATCH_2]
    with pytest.raises(env.mod.WatchConfigLinkError):
        env.store.device_page(WATCH_2, HOME)


def test_order_and_hidden(env) -> None:
    env.store.device_page_create(WATCH, SPARE, "Spare", updated_by=PHONE)
    env.store.device_pages_arrange(WATCH, [SPARE, "gone", HOME], updated_by=PHONE)
    assert _ids(_doc(env, WATCH)) == [SYSTEM, SPARE, DEN, HOME], "Den was not named"
    env.store.device_pages_arrange(WATCH, hide=[HOME], updated_by=PHONE)
    env.store.device_pages_arrange(WATCH, hide=[DEN], show=[HOME], updated_by=PHONE)
    hidden = {page["id"] for page in _doc(env, WATCH)["pages"] if page.get("isHidden")}
    assert hidden == {DEN}
    assert not _page(_doc(env, WATCH_2), DEN).get("isHidden"), "another device keeps its own"


def test_a_new_page(env) -> None:
    made = env.store.device_page_create(
        WATCH, SPARE.lower(), " Spare ",
        {"id": "x", "name": "x", "isHidden": True, "tileGap": "none", "items": [_tile(T1, "light.a")],
         "styles": {"page": {"color": "#112233"}}},
        updated_by=PHONE,
    )
    assert made == {"page_id": SPARE, "revision": 1, "already": False}
    page = _doc(env, WATCH)["pages"][-1]
    assert page["name"] == "Spare" and page["tileGap"] == "none" and not page.get("isHidden")
    assert page["items"][0]["color"] == "#112233" and page["items"][0]["showLabel"] is True
    assert env.store.device_page_create(WATCH, SPARE, "Other", updated_by=PHONE)["already"] is True
    assert len(_doc(env, WATCH)["pages"]) == 4


@pytest.mark.parametrize(
    ("owner", "page_id", "name", "page", "code"),
    [
        (WATCH, "nope", "A", None, "invalid"),
        (WATCH, SPARE, "  ", None, "invalid"),
        (WATCH, SPARE, None, None, "invalid"),
        (WATCH_2, HOME, "A", None, "invalid"),
        (WATCH, SPARE, "A", {"items": [_tile(T1, "web.page")]}, "invalid"),
        (WATCH, SPARE, "A", {"items": [_tile(T1, "light.a", color=1)]}, "invalid"),
        (WATCH, SPARE, "A", {"items": [_tile(T1, "light.a"), _tile(T1, "light.b")]}, "invalid"),
        (WATCH, SPARE, "A", {"styles": {"page": {"nope": 1}}}, "invalid"),
        (WATCH_3, SPARE, "A", None, "no_pages_record"),
        ("nobody", SPARE, "A", None, "unknown_device"),
    ],
)
def test_a_new_page_is_refused(env, owner, page_id, name, page, code) -> None:
    library = copy.deepcopy(env.store._library)
    with pytest.raises(env.mod.WatchConfigStoreError) as err:
        env.store.device_page_create(owner, page_id, name, page, updated_by=PHONE)
    assert err.value.code == code
    assert env.store._library == library


def test_a_copy_on_the_same_device(env) -> None:
    made = env.store.device_page_copy(WATCH, DEN, WATCH, SPARE, "Den 2", updated_by=PHONE)
    assert made == {"page_id": SPARE, "revision": 1, "already": False, "left_out": []}
    copied = _doc(env, WATCH)["pages"][-1]
    assert copied["id"] == SPARE and copied["name"] == "Den 2"
    assert {tile["id"] for tile in copied["items"]}.isdisjoint({T1, T2})
    assert env.store.device_page_copy(WATCH, DEN, WATCH, SPARE, updated_by=PHONE)["already"] is True
    # The two never follow each other.
    _edit(env, _color("#111111"))
    assert "color" not in _page(_doc(env, WATCH), SPARE)["items"][0]


def test_a_copy_for_the_other_kind(env) -> None:
    _edit(env, {"add": [_tile(NEW, "map.home", 0, 4), _tile(T2, f"page.{LIGHTS}", 0, 12)]}, item_id=LIGHTS)
    made = env.store.device_page_copy(PHONE, LIGHTS, WATCH, SPARE, updated_by=PHONE)
    assert [left["reason"] for left in made["left_out"]] == ["The watch cannot show this tile"]
    copied = _doc(env, WATCH)["pages"][-1]
    assert copied["name"] == "Lights" and copied["items"][1]["entityId"] == f"page.{SPARE}"
    again = env.store.device_page_copy(PHONE, LIGHTS, WATCH, SPARE, updated_by=PHONE)
    assert again == {**made, "already": True}


def test_a_copy_brings_no_status_page_of_somebody_else(env) -> None:
    env.store.library_create_item(
        "status_pages", {"schemaVersion": 1, "statusPages": [{"id": STATUS, "name": "Doors", "rows": []}]}
    )
    _edit(env, {"add": [_tile(NEW, f"status_page.{STATUS}", 0, 4)]})
    for page_id, may, expected in ((SPARE, False, 0), (NEW, True, 1)):
        env.store.device_page_copy(
            WATCH, DEN, WATCH_2, page_id, updated_by=PHONE, may_take=lambda _owners, may=may: may
        )
        held = env.store.library_summary()["picks"][WATCH_2].get("status_pages", [])
        assert len(held) == expected


@pytest.mark.parametrize(
    ("source", "page_id", "target", "new_id", "code"),
    [
        (WATCH_2, HOME, WATCH, SPARE, "not_found"),
        (WATCH, DEN, WATCH, "nope", "invalid"),
        (WATCH, DEN, WATCH_2, HOME, "invalid"),
        (WATCH, DEN, WATCH_3, SPARE, "no_pages_record"),
    ],
)
def test_a_copy_is_refused(env, source, page_id, target, new_id, code) -> None:
    library = copy.deepcopy(env.store._library)
    with pytest.raises(env.mod.WatchConfigStoreError) as err:
        env.store.device_page_copy(source, page_id, target, new_id, updated_by=PHONE)
    assert err.value.code == code
    assert env.store._library == library


def test_a_page_off_one_device_then_off_the_last(env) -> None:
    env.store.device_page_remove(WATCH_2, DEN, updated_by=PHONE)
    assert _ids(_doc(env, WATCH_2)) == [] and DEN in _ids(_doc(env, WATCH))
    env.store.device_page_remove(WATCH, DEN, updated_by=PHONE)
    assert DEN not in env.store.library_summary()["pages"]
    assert _page(_doc(env, WATCH), HOME)["items"] == [], "the tile that opened it went too"
    with pytest.raises(env.mod.WatchConfigLinkError):
        env.store.device_page_remove(WATCH, DEN, updated_by=PHONE)


# ── a style ──────────────────────────────────────────────────────────────


def test_a_style_reaches_every_device_and_an_undo_brings_it_back(env) -> None:
    _edit(env, {"page": {"set": {"dress": "paper"}, "was": {}}, "tiles": [{"id": T1, "set": {"dress": "neon"}, "was": {}}]})
    for owner in (WATCH, WATCH_2):
        page = _page(_doc(env, owner), DEN)
        assert (page["dress"], page["items"][0]["dress"]) == ("paper", "neon")
    dressed = env.store.library_item("pages", DEN)["document"]["pages"][0]
    env.store._versions.end_session(DEN)
    _edit(env, {"page": {"set": {"dress": None}, "was": {"dress": "paper"}}}, writer="other")
    assert "dress" not in _page(_doc(env, WATCH), DEN)
    [version, *_] = env.store.library_page_versions(DEN)
    back = env.store.library_restore_page(DEN, version["id"], writer=PHONE)
    assert back["page"] == dressed


def test_an_edit_cannot_give_a_style_no_table_can_have(env) -> None:
    for body in (
        {"page": {"set": {"dress": "Two Words"}, "was": {}}},
        {"tiles": [{"id": T1, "set": {"dress": "x" * 25}, "was": {}}]},
        {"add": [_tile(NEW, "light.c", 0, 8, dress="Paper")]},
    ):
        with pytest.raises(env.mod.WatchConfigValidationError, match="dress must be the name of a style"):
            _edit(env, body)
    # One a newer app knows is kept.
    assert _edit(env, {"page": {"set": {"dress": "later-1"}, "was": {}}})["page"]["dress"] == "later-1"


def test_an_old_fault_in_a_style_keeps_no_other_edit_out(env) -> None:
    env.store._library["pages"][DEN]["dress"] = "Out Of Shape"
    assert _edit(env, {"page": {"set": {"name": "Movie"}, "was": {"name": "Den"}}})["page"]["name"] == "Movie"
