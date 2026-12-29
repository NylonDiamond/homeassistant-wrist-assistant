"""In-process tests for the signed page ops between the devices of one person
(capability ``ipad_pages``): ``my_devices_get``, ``owner_id`` and an iPad's own
pages. Over the home of ``test_page_edit_ops.py`` (alice's iPhone and watches,
bob's) with alice's iPad beside them.

What matters most: a device is reached only by a device of the same Home
Assistant user, whatever else says it is somebody's.
"""

from __future__ import annotations

import pytest
from test_library_ipad_store import load_pad_fill
from test_page_edit_ops import (  # noqa: F401 (env is a fixture)
    _ASKS,
    BOBS,
    BOBS_PHONE,
    DEN,
    HOME,
    MINE,
    NEW,
    NEWER,
    PHONE,
    T1,
    T2,
    WATCH,
    WATCH_2,
    _ask,
    _device,
    _edit,
    _held,
    _load,
    _ok,
    _pages,
    _refused,
    _tile,
    _user,
    env,
)

PAD = "iphone:ipad"
OTHER = "CCCCCCCC-0000-4000-8000-000000000002"
WALL = "CCCCCCCC-0000-4000-8000-000000000001"


@pytest.fixture
def pad(env):  # noqa: F811 (the imported fixture)
    load_pad_fill()
    entries = env.secrets.entries
    entries[PAD] = _device("iphone", "alice", "Alice's iPad", form="ipad", screen_size="1180x820", app_version="3.4")
    ipad = env.ops.entry_form
    env.store._is_iphone = lambda owner: owner in {PHONE, BOBS_PHONE, PAD}
    env.store._is_ipad = lambda owner: ipad(entries.get(owner)) == "ipad"
    env.store.panel_save(PAD, "pages", _pages({"id": MINE, "name": "Mine", "items": [_tile(T1, "light.a")]}), base_revision=0)
    env.store.panel_save(
        BOBS_PHONE, "pages", _pages({"id": NEWER.replace("A2", "B2"), "name": "Bob", "items": []}), base_revision=0
    )
    return env


def _wall(pad, **more) -> dict:
    """The iPad's own page, made by the iPad."""
    page = {"items": [_tile(T1, "light.a", 24), _tile(T2, "page." + MINE, 0, 0)]}
    return _ok(pad, "page_create", signer=PAD, page_id=WALL, name="Wall", page=page, device_kind="ipad", **more)


# ── whose devices ────────────────────────────────────────────────────────


def test_the_devices_of_a_person(pad) -> None:
    devices = _ok(pad, "my_devices_get")["devices"]
    assert devices[:2] == [
        {"id": PHONE, "name": "Alice's iPhone", "device_kind": "iphone", "form": None, "platform": None, "is_me": True, "ipad_pages": False},
        {"id": PAD, "name": "Alice's iPad", "device_kind": "iphone", "form": "ipad", "platform": None, "is_me": False, "ipad_pages": True},
    ]
    assert [d["device_kind"] for d in devices[2:]] == ["watch"] * 3
    # An app must not call an Android phone an iPhone.
    pad.secrets.entries[PHONE].platform = "android"
    assert _ok(pad, "my_devices_get")["devices"][0]["platform"] == "android"
    from_pad = _ok(pad, "my_devices_get", signer=PAD)["devices"]
    assert (from_pad[0]["id"], from_pad[0]["is_me"]) == (PAD, True)
    assert {d["id"] for d in from_pad} == {d["id"] for d in devices}
    bob = _ok(pad, "my_devices_get", signer=BOBS_PHONE)["devices"]
    assert [d["id"] for d in bob] == [BOBS_PHONE, BOBS]


def test_what_makes_no_device_mine(pad) -> None:
    """Neither being bound to nobody, nor being an administrator, nor a
    device that names the other as its iPhone."""
    entries = pad.secrets.entries

    def mine(signer: str = PHONE, **more) -> list[str]:
        reply = _ask(pad, "my_devices_get", signer=signer, **more)
        return [d["id"] for d in reply.body["devices"] if d["device_kind"] == "iphone"]

    assert mine(user=_user("alice", admin=True)) == [PHONE, PAD]
    entries[PAD].owner_iphone_id = PHONE
    entries[PAD].user_id = "bob"
    assert mine() == [PHONE]
    entries[PAD].user_id = None
    assert mine() == [PHONE] and mine(PAD) == [PAD]
    # Two that are bound to nobody are not one person either.
    entries[PHONE].user_id = None
    assert mine() == [PHONE] and mine(PAD) == [PAD]
    entries[PHONE].user_id = entries[PAD].user_id = ""
    assert mine() == [PHONE]


@pytest.mark.parametrize("op", list(_ASKS))
def test_another_persons_device(pad, op: str) -> None:
    for owner in (BOBS_PHONE, BOBS, "nobody", 5, ["iphone:ipad"]):
        assert _refused(pad, op, owner_id=owner, **_ASKS[op]) == (403, "not_yours")
    assert _refused(pad, op, signer=BOBS_PHONE, owner_id=PAD, **_ASKS[op]) == (403, "not_yours")
    # The older field stays the watches' own.
    assert _refused(pad, op, owner_watch_id=PAD, **_ASKS[op]) == (403, "not_yours")
    assert _refused(pad, op, owner_watch_id=WATCH, owner_id=PAD, **_ASKS[op]) == (400, "invalid")


def test_a_copy_goes_to_ones_own_devices(pad) -> None:
    ask = {"page_id": MINE, "new_page_id": NEW}
    for where in ({"to_owner_id": BOBS_PHONE}, {"to_owner_watch_id": PAD}, {"to_owner_id": BOBS}):
        assert _refused(pad, "page_copy", **ask, **where) == (403, "not_yours")
    assert _refused(pad, "page_copy", **ask, to_owner_id=PAD, to_self=True) == (400, "invalid")


# ── another device's pages ───────────────────────────────────────────────


def test_an_iphone_edits_its_ipads_pages(pad) -> None:
    _wall(pad)
    listed = _ok(pad, "pages_list", owner_id=PAD)
    assert (listed["device_kind"], listed["form"], listed["screen_size"]) == ("iphone", "ipad", "1180x820")
    assert [(p["page_id"], p["device_kind"], p["editable"]) for p in listed["pages"]] == [
        (MINE, "iphone", True), (WALL, "ipad", True),
    ]
    assert listed["pages"][0]["shared_with"] == ["Alice's iPhone"]
    assert _ok(pad, "pages_list", owner_id=PHONE) == _ok(pad, "pages_list")
    got = _ok(pad, "page_get", owner_id=PAD, page_id=WALL)
    assert got["device_kind"] == "ipad" and got["page"]["columns"] == 36

    own = pad.store.get(PHONE, "pages").revision
    edit = {"tiles": [{"id": T1, "set": {"gridCol": 30}, "was": {"gridCol": 24}}]}
    ask = {"page_id": WALL, "edit_id": "E", "base_revision": 1, "owner_id": PAD, **edit}
    body = _ok(pad, "page_edit", **ask)
    assert body["page"]["columns"] == 36 and body["pages_revision"] == own
    assert _held(pad, PAD, WALL)["items"][0]["gridCol"] == 30
    assert pad.store.get(PAD, "pages").updated_by == PHONE
    edit["tiles"][0].update(set={"gridCol": 31}, was={"gridCol": 30})
    assert _refused(pad, "page_edit", **{**ask, "edit_id": "F", **edit}) == (400, "invalid")
    [version] = _ok(pad, "page_versions", owner_id=PAD, page_id=WALL)["versions"]
    assert version["by"] == "Alice's iPhone"
    back = _ok(pad, "page_version_restore", owner_id=PAD, page_id=WALL, id=version["id"])
    assert back["page"]["columns"] == 36 and back["page"]["items"][0]["gridCol"] == 24
    _ok(pad, "pages_arrange", owner_id=PAD, order=[WALL, MINE])
    _ok(pad, "page_remove", owner_id=PAD, page_id=WALL)
    assert [p["page_id"] for p in _ok(pad, "pages_list", signer=PAD)["pages"]] == [MINE]


def test_an_ipad_edits_the_pages_of_the_iphone_and_the_watch(pad) -> None:
    for owner, page_id in ((PHONE, MINE), (WATCH, HOME)):
        ask = {"edit_id": page_id, "base_revision": 1, "page": {"set": {"name": "New"}}}
        assert _ok(pad, "page_edit", signer=PAD, owner_id=owner, page_id=page_id, **ask)["page"]["name"] == "New"
    assert _held(pad, PHONE, MINE)["name"] == _held(pad, PAD, MINE)["name"] == "New", "both have this one"


def test_a_page_bob_has_too_stays_bobs(pad) -> None:
    pad.store.library_pick(BOBS_PHONE, "pages", MINE, on=True)
    ask = {"page_id": MINE, "edit_id": "E", "base_revision": 1, "owner_id": PAD}
    assert _refused(pad, "page_edit", **ask) == (409, "shared_with_others")
    assert _ask(pad, "page_edit", **ask).body["owners"] == ["Bob's iPhone"]


# ── an iPad's own pages ──────────────────────────────────────────────────


def test_only_an_ipad_gets_a_page_of_36_columns(pad) -> None:
    make = {"page_id": NEW, "name": "Wall", "device_kind": "ipad"}
    for where in ({}, {"owner_id": PHONE}, {"owner_watch_id": WATCH}):
        assert _refused(pad, "page_create", **make, **where) == (409, "wrong_kind")
    assert _refused(pad, "page_create", **{**make, "device_kind": "car"}) == (400, "invalid")
    assert _ok(pad, "page_create", owner_id=PAD, **make)["already"] is False
    assert _held(pad, PAD, NEW) == {"id": NEW, "name": "Wall", "columns": 36, "fitToScreen": True, "tileGap": "large", "items": []}
    copy = {"page_id": MINE, "new_page_id": NEWER, "device_kind": "ipad"}
    for where in ({}, {"to_owner_watch_id": WATCH}, {"to_owner_id": WATCH_2}):
        assert _refused(pad, "page_copy", **copy, **where) == (409, "wrong_kind")


def test_a_laid_out_page_for_an_ipad(pad, monkeypatch) -> None:
    asked = []

    def build(_hass, *args, **more):
        asked.append((args[0], more["device_kind"], more["live"]))
        return {"id": args[1], "name": "House", "items": []}

    monkeypatch.setattr(pad.ops, "build_ready_page", build)
    ask = {"page_id": NEW, "name": "House", "ready": {"kind": "house", "live": True}, "device_kind": "ipad"}
    assert _refused(pad, "page_create", **ask) == (409, "wrong_kind")
    _ok(pad, "page_create", signer=PAD, **ask)
    assert asked == [("house", "ipad", True)]
    assert _held(pad, PAD, NEW)["columns"] == 36


def test_copy_to_my_ipad(pad) -> None:
    ask = {"page_id": MINE, "new_page_id": NEW, "to_owner_id": PAD, "device_kind": "ipad"}
    body = _ok(pad, "page_copy", **ask)
    assert (body["page_id"], body["already"], body["left_out"]) == (NEW, False, [])
    assert _held(pad, PAD, NEW)["columns"] == 36
    assert _ok(pad, "page_copy", **ask)["already"] is True
    # From the iPad itself, of its iPhone's page.
    body = _ok(
        pad, "page_copy", signer=PAD, owner_id=PHONE, page_id=MINE, new_page_id=NEWER, to_self=True, device_kind="ipad"
    )
    assert _held(pad, PAD, body["page_id"])["columns"] == 36


def test_two_pages_joined_on_my_ipad(pad) -> None:
    _load("starter_page")
    _ok(pad, "page_create", page_id=OTHER, name="Two", page={"items": [_tile(T1, "house.lock_up")]})
    ask = {"page_ids": [MINE, OTHER], "new_page_id": NEW, "to_owner_id": PAD, "device_kind": "ipad", "name": "Both"}
    body = _ok(pad, "page_copy", **ask)
    assert (body["page_id"], body["already"], body["left_out"]) == (NEW, False, [])
    page = _held(pad, PAD, NEW)
    assert (page["columns"], page["name"], len(page["items"])) == (36, "Both", 4)
    revision = pad.store.get(PAD, "pages").revision
    again = _ok(pad, "page_copy", **ask)
    assert again == {**body, "already": True} and pad.store.get(PAD, "pages").revision == revision
    ask["new_page_id"] = WALL
    for wrong, refusal in (
        ({"page_ids": [MINE]}, (400, "invalid")),
        ({"page_ids": []}, (400, "invalid")),
        ({"page_ids": [MINE, MINE]}, (400, "invalid")),
        ({"page_ids": "both"}, (400, "invalid")),
        ({"page_id": MINE}, (400, "invalid")),
        ({"device_kind": "iphone"}, (400, "invalid")),
        ({"page_ids": [MINE, HOME]}, (404, "not_found")),
        ({"to_owner_id": PHONE}, (409, "wrong_kind")),
        ({"to_owner_id": BOBS_PHONE}, (403, "not_yours")),
        ({"page_ids": [MINE, OTHER, NEWER]}, (404, "not_found")),
    ):
        assert _refused(pad, "page_copy", **{**ask, **wrong}) == refusal, wrong


def _still(page: dict) -> dict:
    """A page without the ids that are new each time, a header's name among them."""
    own = lambda tile: tile["entityId"].partition(".")[0] if tile["entityId"].startswith("live.") else tile["entityId"]
    return {**page, "id": "", "items": [{**tile, "id": "", "entityId": own(tile)} for tile in page["items"]]}


def test_a_preview_is_the_page_and_keeps_nothing(pad) -> None:
    _load("starter_page")
    _ok(pad, "page_create", page_id=OTHER, name="Two", page={"items": [_tile(T1, "house.lock_up")]})
    before = {owner: pad.store.get(owner, "pages").revision for owner in (PHONE, PAD)}
    library = pad.store._library
    for ask in (
        {"page_id": MINE, "device_kind": "ipad"},
        {"page_ids": [MINE, OTHER], "device_kind": "ipad"},
        {"page_ids": [OTHER, MINE], "name": "Both"},
    ):
        ask["to_owner_id"] = PAD
        seen = _ok(pad, "page_copy", preview=True, **ask)
        assert set(seen) == {"ok", "page", "left_out"} and seen["page"]["columns"] == 36
        assert pad.store._library is library
        assert {owner: pad.store.get(owner, "pages").revision for owner in before} == before
        made = pad.store.device_page_copy(
            PHONE, ask.get("page_id") or ask["page_ids"][0], PAD, NEW, ask.get("name"),
            device_kind="ipad", join=ask.get("page_ids", [])[1:], updated_by=PHONE,
        )
        assert made["left_out"] == seen["left_out"]
        assert _still(_held(pad, PAD, NEW)) == _still(seen["page"])
        pad.store.device_page_remove(PAD, NEW, updated_by=PHONE)
        library = pad.store._library
        before = {owner: pad.store.get(owner, "pages").revision for owner in before}
    for wrong, refusal in (
        ({"to_owner_id": PHONE}, (409, "wrong_kind")),
        ({"to_owner_id": BOBS_PHONE}, (403, "not_yours")),
        ({"page_id": HOME}, (404, "not_found")),
    ):
        ask = {"page_id": MINE, "to_owner_id": PAD, "device_kind": "ipad", **wrong}
        assert _refused(pad, "page_copy", preview=True, **ask) == refusal, wrong


def test_a_preview_of_a_laid_out_page(pad, monkeypatch) -> None:
    monkeypatch.setattr(
        pad.ops, "build_ready_page", lambda _hass, kind, page_id, *_args, **_more: {"id": page_id, "name": kind, "items": [], "fitToScreen": True}
    )
    library = pad.store._library
    ask = {"ready": {"kind": "house", "live": True}, "device_kind": "ipad", "preview": True}
    seen = _ok(pad, "page_create", signer=PAD, **ask)
    assert (seen["page"]["name"], seen["page"]["fitToScreen"]) == ("house", True)
    assert pad.store._library is library
    assert _refused(pad, "page_create", **ask) == (409, "wrong_kind")
    # An empty page is nothing to look at, and is not made either.
    assert _refused(pad, "page_create", signer=PAD, page_id=NEW, name="Empty", preview=True) == (400, "invalid")
    assert pad.store._library is library


def test_an_ipads_page_on_an_iphone_and_a_watch_is_their_own_kind(pad) -> None:
    _wall(pad)
    _ok(pad, "page_copy", owner_id=PAD, page_id=WALL, new_page_id=NEW, to_self=True)
    page = _held(pad, PHONE, NEW)
    assert "columns" not in page and all(t["gridCol"] + t["colSpan"] <= 12 for t in page["items"])
    _ok(pad, "page_copy", signer=PAD, page_id=WALL, new_page_id=OTHER, to_owner_id=WATCH)
    assert pad.store.device_page(WATCH, OTHER)["device_kind"] == "watch"
    assert _held(pad, WATCH, DEN), "and what it had is there"


def test_tiles_for_an_ipads_page_are_an_iphones(pad, monkeypatch) -> None:
    asked = []
    monkeypatch.setattr(pad.ops, "make_tiles", lambda _h, _ids, _new, _page, live, _faces, _looks, _subjects: asked.append(live) or [])
    for live in ("ipad", "iphone", "watch"):
        _ok(pad, "page_tiles_make", entity_ids=["light.a"], live=live)
    assert asked == ["iphone", "iphone", "watch"]


def test_new_tiles_for_another_phone_or_ipad_are_asked_as_a_phones(pad, monkeypatch) -> None:
    """Which version draws the later looks is another number on an Android
    phone than on a watch, so the device is read as what it is."""
    asked = []
    monkeypatch.setattr(pad.ops, "make_tiles", lambda *args: [])
    monkeypatch.setattr(pad.ops, "device_draws_looks", lambda entry, kind: asked.append(kind) or True)
    newest = []
    monkeypatch.setattr(pad.ops, "device_draws_subjects", lambda entry, kind: newest.append(kind) or True)
    for where in ({}, {"owner_id": PAD}, {"owner_watch_id": WATCH}):
        _ok(pad, "page_tiles_make", entity_ids=["light.a"], **where)
    assert asked == newest == ["iphone", "iphone", "watch"]
