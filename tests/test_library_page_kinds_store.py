"""In-process tests for the store's side of pages that are for one kind of
device (``library.py`` version 3; ``test_library_page_kinds.py`` has the pure
side).

The real store over the stand-in ``Store`` that keeps every file in memory,
started over the files an older build left. What must hold:

* the start that splits the older library changes no device's record and no
  revision, writes a file of its own, and never writes the older one;
* every start after it changes nothing;
* a secret store that came back empty splits nothing, since every iPhone
  would be taken for a watch;
* going back to the older build and forward again loses nothing;
* what puts pages on a device of the other kind makes copies, once, and never
  hands over a page its person may not read.
"""

from __future__ import annotations

import asyncio
import copy
import json
import random
import sys

import pytest
from test_library_store import (
    HASH,
    INDEX_KEY,
    PHONE,
    WATCH,
    WATCH_2,
    WATCH_3,
    _doc,
    _Env,
    _ids,
    _page,
    _save,
)
from test_watch_config_store import (
    _PKG,
    LIBRARY_COPY_KEY,
    LIBRARY_KEY,
    OLD_LIBRARY_KEY,
    _FakeStore,
    _Hass,
    _loaded_module,
)

HOME = "AAAAAAAA-0000-4000-8000-000000000001"
LIGHTS = "AAAAAAAA-0000-4000-8000-000000000002"
SOLO = "AAAAAAAA-0000-4000-8000-000000000003"
SPARE = "AAAAAAAA-0000-4000-8000-000000000004"
DOORS = "BBBBBBBB-0000-4000-8000-000000000001"
MENU = "MENU-1"
KINDS = {WATCH: "watch", WATCH_2: "watch", WATCH_3: "watch", PHONE: "iphone"}


@pytest.fixture
def env():
    with _loaded_module() as mod:
        yield _Env(mod=mod, renamed=[], awaiting=set(), changes=[], store=None)


# ── an older build's files ───────────────────────────────────────────────


def _tile(tile_id: str, entity_id: str, col: int = 0, row: int = 0, cols: int = 6, rows: int = 4) -> dict:
    return {
        "colSpan": cols, "entityId": entity_id, "gridCol": col, "gridRow": row, "id": tile_id,
        "rowSpan": rows,
    }


def _slot(n: int, page_id: str, action: str = "navigateToPage") -> dict:
    return {
        "id": f"S{n}", "action": {"type": action, "pageId": page_id}, "isVisible": True,
        "position": "topLeft",
    }


def _lights() -> dict:
    """Arranged apart: the iPhone's first tile is wide, and only the iPhone
    draws the map."""
    return {
        "id": LIGHTS,
        "name": "Lights",
        "items": [
            _tile("T1", "light.a"), _tile("T2", "light.b", 6), _tile("M1", "map.home", 0, 4, 12, 6),
        ],
        "screens": {
            "watch": {
                "T1": {"col": 0, "row": 0, "colSpan": 6, "rowSpan": 4},
                "T2": {"col": 6, "row": 0, "colSpan": 6, "rowSpan": 4},
            },
            "iphone": {
                "T1": {"col": 0, "row": 0, "colSpan": 12, "rowSpan": 4},
                "T2": {"col": 0, "row": 4, "colSpan": 3, "rowSpan": 4},
                "M1": {"col": 0, "row": 8, "colSpan": 12, "rowSpan": 6},
            },
        },
    }


def _older_library() -> dict:
    """Home and Lights are on two watches and an iPhone, which share a menu
    with a slot for each and for a status page. Solo is the iPhone's, Spare on
    no device."""
    return {
        "version": 2,
        "pages": {
            HOME: {
                "id": HOME, "name": "Home",
                "items": [_tile("T1", f"page.{LIGHTS}"), _tile("T2", f"status_page.{DOORS}", 6)],
            },
            LIGHTS: _lights(),
            SOLO: {"id": SOLO, "name": "Solo", "items": [_tile("T1", "camera.door")]},
            SPARE: {"id": SPARE, "name": "Spare", "items": [_tile("T1", "light.c")]},
        },
        "status_pages": {DOORS: {"id": DOORS, "name": "Doors", "rows": []}},
        "menus": {
            MENU: {
                "name": "Anywhere menu",
                "kind": "anywhere",
                "sections": {
                    "quickAction": {
                        "schemaVersion": 1,
                        "slots": [
                            _slot(1, HOME), _slot(2, LIGHTS), _slot(3, DOORS, "showStatusPage"),
                        ],
                    },
                    "pageSwitcher": {"schemaVersion": 1},
                },
            }
        },
        "picks": {
            WATCH: {
                "pages": [{"id": HOME}, {"id": LIGHTS, "isHidden": True}],
                "status_pages": [{"id": DOORS}],
                "menus": {"anywhere": MENU},
            },
            WATCH_2: {"pages": [{"id": LIGHTS}]},
            PHONE: {
                "pages": [{"id": LIGHTS, "isHidden": False}, {"id": HOME}, {"id": SOLO}],
                "status_pages": [{"id": DOORS}],
                "menus": {"anywhere": MENU},
            },
        },
        "item_revisions": {
            "pages": {HOME: 4, LIGHTS: 7, SOLO: 2, SPARE: 1},
            "status_pages": {DOORS: 3},
            "menus": {MENU: 5},
        },
    }


def _older_pages(library: dict, owner: str) -> dict:
    """The ``pages`` record the older build made for ``owner``: each page as
    its own kind of device showed it."""
    stamp_page = sys.modules[f"{_PKG}.library"].stamp_page
    pages = []
    for pick in library["picks"][owner]["pages"]:
        page = stamp_page(library["pages"][pick["id"]], KINDS[owner])
        if "isHidden" in pick:
            page["isHidden"] = pick["isHidden"]
        pages.append(page)
    return {"schemaVersion": 1, "pages": pages}


def _leave(mod, library: dict) -> dict:
    """Put the files of an older build with ``library`` on disk, each record
    at a revision of its own with a save in its history. Returns the library
    as that build wrote it."""
    library = copy.deepcopy(library)
    library["hashes"], library["revisions"] = {}, {}
    _FakeStore.files[INDEX_KEY] = {"owners": sorted(library["picks"]), "revision_floor": 60}
    for n, (owner, picks) in enumerate(sorted(library["picks"].items())):
        documents = {"pages": _older_pages(library, owner)}
        if "status_pages" in picks:
            documents["status_pages"] = {
                "schemaVersion": 1,
                "statusPages": [library["status_pages"][p["id"]] for p in picks["status_pages"]],
            }
        if "menus" in picks:
            documents["menus"] = {
                "schemaVersion": 1, **library["menus"][MENU]["sections"],
                "entityRadial": {"schemaVersion": 1},
            }
        records = {}
        for kind, document in documents.items():
            digest = mod.canonical_hash(document)
            records[kind] = {
                "revision": 10 * (n + 1), "hash": digest, "updated_at": "2026-12-01T00:00:00Z",
                "updated_by": owner, "document": document,
                "history": [{
                    "revision": 3, "hash": HASH, "updated_at": "2026-11-01T00:00:00Z",
                    "updated_by": "panel", "document": document,
                }],
            }
            library["hashes"].setdefault(owner, {})[kind] = digest
            library["revisions"].setdefault(owner, {})[kind] = 10 * (n + 1)
        _FakeStore.files[mod._owner_key(owner)] = {
            "owner_watch_id": owner, "records": copy.deepcopy(records),
        }
    _FakeStore.files[OLD_LIBRARY_KEY] = library
    _FakeStore.writes.clear()
    return library


def _bytes(value) -> str:
    """JSON with the keys in their own order: equal only for equal bytes."""
    return json.dumps(value)


def _files() -> str:
    """Every file on disk but the index, whose revision floor each start
    raises."""
    return _bytes({key: data for key, data in _FakeStore.files.items() if key != INDEX_KEY})


def _writes() -> set[str]:
    return set(_FakeStore.writes) - {INDEX_KEY}


def _records(store) -> dict:
    """Every device's record of every kind, as a device would be sent it."""
    return {
        owner: {
            kind: (record.revision, record.hash, record.updated_by, _bytes(record.document),
                   len(record.history))
            for kind in ("pages", "status_pages", "menus", "rooms")
            if (record := store.get(owner, kind)) is not None
        }
        for owner in store.owners()
    }


def _on_disk() -> dict:
    """The same, read from the files the older build left."""
    out = {}
    for key, data in _FakeStore.files.items():
        if isinstance(data, dict) and "owner_watch_id" in data:
            out[data["owner_watch_id"]] = {
                kind: (r["revision"], r["hash"], r["updated_by"], _bytes(r["document"]),
                       len(r["history"]))
                for kind, r in data["records"].items()
            }
    return out


def _held(store, owner: str) -> list[tuple[str, str]]:
    """``(item id, page id)`` of each page a device has, in its order."""
    summary = store.library_summary()
    return [
        (pick["id"], summary["pages"][pick["id"]]["page_id"])
        for pick in summary["picks"][owner]["pages"]
        if pick["id"] in summary["pages"]
    ]


def _item(store, owner: str, page_id: str) -> str:
    return next(item for item, held in _held(store, owner) if held == page_id)


# ── the split ────────────────────────────────────────────────────────────


def test_the_split_moves_no_record_and_writes_one_new_file(env) -> None:
    older = _leave(env.mod, _older_library())
    before = _on_disk()
    kept = _bytes(older)
    store = env.store_now()

    assert _records(store) == before, "every record is what the device had, revision and all"
    assert _writes() == {LIBRARY_KEY, LIBRARY_COPY_KEY}
    assert _bytes(_FakeStore.files[OLD_LIBRARY_KEY]) == kept, "the way back is as it was"
    assert env.renamed == [], "no complication is told of a new id"
    held = _FakeStore.files[LIBRARY_KEY]
    assert held["version"] == 3
    assert held["split_from"] == env.mod.canonical_hash(older)

    # Two pages of one id for Home and Lights, one for the others.
    summary = store.library_summary()["pages"]
    kinds = sorted((p["page_id"], p["device_kind"], p["owners"]) for p in summary.values())
    assert kinds == [
        (HOME, "iphone", [PHONE]), (HOME, "watch", [WATCH]),
        (LIGHTS, "iphone", [PHONE]), (LIGHTS, "watch", [WATCH, WATCH_2]),
        (SOLO, "iphone", [PHONE]), (SPARE, "watch", []),
    ]
    assert all("screens" not in page["item"] for page in summary.values())
    assert _item(store, WATCH, LIGHTS) == LIGHTS, "the watch's page keeps the item id"
    # Status pages and menus are for every device, as they were.
    assert store.library_summary()["status_pages"][DOORS]["owners"] == [PHONE, WATCH]
    assert store.library_summary()["menus"][MENU]["owners"] == [PHONE, WATCH]


def test_a_second_start_changes_nothing(env) -> None:
    _leave(env.mod, _older_library())
    env.store_now()
    files = _files()
    _FakeStore.writes.clear()
    for _ in range(3):
        env.store_now()
    assert _writes() == set()
    assert _files() == files


def test_a_library_from_before_the_screens_is_split_too(env) -> None:
    older = _older_library()
    older["pages"][LIGHTS].pop("screens")
    _leave(env.mod, older)
    raw = _FakeStore.files[OLD_LIBRARY_KEY]
    raw.pop("version")
    raw.pop("item_revisions")
    before = _on_disk()
    store = env.store_now()
    assert _records(store) == before
    assert [t["id"] for t in _page(_doc(env, WATCH), LIGHTS)["items"]] == ["T1", "T2"]
    assert [t["id"] for t in _page(_doc(env, PHONE), LIGHTS)["items"]] == ["T1", "T2", "M1"]
    assert store.library_item("pages", LIGHTS)["revision"] >= 1


def test_a_page_the_split_got_wrong_is_logged_and_the_old_one_is_in_the_history(
    env, monkeypatch, caplog
) -> None:
    """The self check. Not expected ever to say anything: here the split is
    made to lose a tile."""
    _leave(env.mod, _older_library())
    real = env.mod.split_pages

    def lossy(library, kind_of):
        split = real(library, kind_of)
        if library["version"] < 3:
            split.library["pages"][LIGHTS]["items"].pop()
        return split

    monkeypatch.setattr(env.mod, "split_pages", lossy)
    with caplog.at_level("ERROR"):
        store = env.store_now()
    said = [r.getMessage() for r in caplog.records]
    assert any(LIGHTS in line and WATCH in line for line in said)
    record = store.get(WATCH, "pages")
    assert record.revision > 30
    assert len(_page(record.history[0].document, LIGHTS)["items"]) == 2


# ── a start that must not split ──────────────────────────────────────────


def _start_with(env, paired: set[str], iphones: set[str]):
    store = env.mod.WatchConfigStore(
        _Hass(), is_paired=lambda o: o in paired, is_iphone=lambda o: o in iphones,
        any_paired=lambda: bool(paired | iphones),
    )
    asyncio.run(store.async_load())
    return store


def test_an_empty_secret_store_splits_nothing_and_the_next_start_does(env, caplog) -> None:
    _leave(env.mod, _older_library())
    before, files = _on_disk(), _files()
    with caplog.at_level("ERROR"):
        store = _start_with(env, set(), set())
    assert any("No device is paired" in r.getMessage() for r in caplog.records)
    assert _records(store) == before, "devices still get what they had"
    assert _files() == files, "nothing is written"
    assert store.library_diagnostics()["readable"] is False
    # Refused, for every kind the library holds, and nothing half done.
    record = store.get(PHONE, "pages")
    with pytest.raises(env.mod.WatchConfigUnavailableError):
        store.put(PHONE, "pages", record.document, document_hash="d" * 64,
                  base_revision=record.revision, updated_by=PHONE)
    with pytest.raises(env.mod.WatchConfigUnavailableError):
        store.library_pick(WATCH, "pages", SPARE, on=True)
    assert _files() == files

    store = env.store_now()
    assert _records(store) == before
    assert _FakeStore.files[LIBRARY_KEY]["page_info"][_item(store, PHONE, LIGHTS)] == {
        "device_kind": "iphone", "page_id": LIGHTS,
    }


def test_one_device_the_secret_store_knows_is_enough(env) -> None:
    """A watch unpaired long ago keeps its pages without holding up the rest."""
    _leave(env.mod, _older_library())
    before = _on_disk()
    store = _start_with(env, set(), {PHONE})
    assert store.library_diagnostics()["readable"] is True
    assert _records(store) == before


def test_an_empty_secret_store_does_not_hold_up_a_home_already_split(env) -> None:
    """The kinds are in the file by then."""
    _leave(env.mod, _older_library())
    env.store_now()
    before, files = _on_disk(), _files()
    store = _start_with(env, set(), set())
    assert _records(store) == before
    assert _files() == files
    assert env.store_now().library_diagnostics()["readable"] is True


def test_an_empty_secret_store_builds_no_library_from_the_records_either(env) -> None:
    _leave(env.mod, _older_library())
    del _FakeStore.files[OLD_LIBRARY_KEY]
    files = _files()
    store = _start_with(env, set(), set())
    assert store.library_diagnostics()["readable"] is False
    assert _files() == files


def test_an_older_library_that_cannot_be_read_is_not_split_and_not_replaced(env) -> None:
    _leave(env.mod, _older_library())
    files = _files()
    _FakeStore.unreadable.add(OLD_LIBRARY_KEY)
    store = env.store_now()
    assert store.library_diagnostics()["readable"] is False
    assert _files() == files

    # Once split, that file is only the way back.
    _FakeStore.unreadable.clear()
    env.store_now()
    _FakeStore.unreadable.add(OLD_LIBRARY_KEY)
    assert env.store_now().library_diagnostics()["readable"] is True


def _phone_unknown(env):
    return _start_with(env, {WATCH, WATCH_2}, set())


def test_an_iphone_nobody_knows_keeps_its_layout(env, caplog) -> None:
    """The secret store was lost and only the watches paired again. The
    iPhone's own record says what it is, and it can save once it is back."""
    phone = "0F1E2D3C-4B5A-6978-8796-A5B4C3D2E1F0"
    older = _older_library()
    older["picks"][phone] = older["picks"].pop(PHONE)
    KINDS[phone] = "iphone"
    try:
        _leave(env.mod, older)
    finally:
        del KINDS[phone]
    before = _on_disk()
    with caplog.at_level("WARNING"):
        store = _phone_unknown(env)
    assert any(phone in r.getMessage() and "an iPhone" in r.getMessage() for r in caplog.records)
    assert _records(store) == before
    for known in (set(), {phone}):
        store = _start_with(env, {WATCH, WATCH_2}, known)
        assert _records(store) == before
    record = store.get(phone, "pages")
    assert [t["id"] for t in _page(record.document, LIGHTS)["items"]] == ["T1", "T2", "M1"]
    document = copy.deepcopy(record.document)
    _page(document, LIGHTS)["name"] = "Lamps"
    store.put(phone, "pages", document, document_hash="d" * 64,
              base_revision=record.revision, updated_by=phone)
    assert _page(store.get(phone, "pages").document, LIGHTS)["name"] == "Lamps"
    assert _page(store.get(WATCH, "pages").document, LIGHTS)["name"] == "Lights"


@pytest.mark.parametrize("shared", [True, False])
def test_an_iphone_taken_for_a_watch_gets_its_own_pages_when_it_is_back(env, shared) -> None:
    """Its pages were the same on both, so nothing told what it is. Known
    again, it is off the watch's pages, and its saves are taken."""
    phone = "0F1E2D3C-4B5A-6978-8796-A5B4C3D2E1F0"
    older = _older_library()
    del older["picks"][PHONE]
    older["picks"][phone] = {"pages": [{"id": HOME, "isHidden": True}, {"id": SPARE}]}
    if not shared:
        del older["picks"][WATCH]["pages"][0]
    KINDS[phone] = "watch"
    try:
        _leave(env.mod, older)
    finally:
        del KINDS[phone]
    before = _on_disk()
    store = _phone_unknown(env)
    assert store.library_summary()["pages"][SPARE]["device_kind"] == "watch"
    for _ in range(2):
        store = _start_with(env, {WATCH, WATCH_2}, {phone})
        assert _records(store) == before
    summary = store.library_summary()
    held = [summary["pages"][item] for item, _page_id in _held(store, phone)]
    assert [(p["page_id"], p["device_kind"], p["owners"]) for p in held] == [
        (HOME, "iphone", [phone]), (SPARE, "iphone", [phone]),
    ]
    assert summary["pages"][SPARE]["device_kind"] == "iphone", "a page only it had is not left behind"
    record = store.get(phone, "pages")
    document = copy.deepcopy(record.document)
    document["pages"][0]["name"] = "Phone home"
    store.put(phone, "pages", document, document_hash="d" * 64,
              base_revision=record.revision, updated_by=phone)
    if shared:
        assert _page(store.get(WATCH, "pages").document, HOME)["name"] == "Home"


def test_new_devices_do_not_wait_for_old_ones_that_never_come_back(env) -> None:
    """The secret store was lost and every device paired again under a new
    id. The old ids are sorted by what their records say, and the new ones
    can save."""
    _leave(env.mod, _older_library())
    before = _on_disk()
    for _ in range(2):
        store = _start_with(env, {"new-watch"}, set())
        assert store.library_diagnostics()["readable"] is True
        assert _records(store) == before
    pages = store.library_summary()["pages"].values()
    assert [(PHONE in p["owners"]) for p in pages if p["device_kind"] == "iphone"] == [True] * 3
    store.panel_save("new-watch", "pages", {"schemaVersion": 1, "pages": []}, base_revision=0)


# ── the library file is gone ─────────────────────────────────────────────


def _content(store) -> dict:
    """What every device has, without the revisions."""
    return {
        owner: {kind: _bytes(r.document) for kind in ("pages", "status_pages", "menus")
                if (r := store.get(owner, kind)) is not None}
        for owner in store.owners()
    }


def _lose(*, copy_too: bool = False) -> None:
    """Home Assistant sets a file it cannot parse aside and answers None."""
    del _FakeStore.files[LIBRARY_KEY]
    if copy_too:
        _FakeStore.files.pop(LIBRARY_COPY_KEY, None)


def _own_menu(store, owner: str, page_id: str) -> None:
    store.library_copy_menu(owner, "anywhere", f"{owner}'s own")
    record = store.get(owner, "menus")
    document = copy.deepcopy(record.document)
    document["quickAction"]["slots"] = [_slot(1, page_id)]
    store.panel_save(owner, "menus", document, base_revision=record.revision)


@pytest.mark.parametrize("copy_too", [False, True])
@pytest.mark.parametrize("stale", [False, True])
@pytest.mark.parametrize("phone_too", [False, True])
def test_a_lost_library_changes_no_device(env, caplog, copy_too, stale, phone_too) -> None:
    """Menus that were one at the split and are two by now stay two, whatever
    is left to make the library from: its second copy (with ``stale`` from
    before the changes) or, without it, the file from before the split."""
    _leave(env.mod, _older_library())
    store = env.store_now()
    held = copy.deepcopy(_FakeStore.files[LIBRARY_COPY_KEY])
    _own_menu(store, WATCH, LIGHTS)
    if phone_too:
        record = store.get(PHONE, "menus")
        document = copy.deepcopy(record.document)
        document["quickAction"]["slots"] = [_slot(1, SOLO)]
        store.panel_save(PHONE, "menus", document, base_revision=record.revision)
    document = _doc(env, WATCH)
    _page(document, LIGHTS)["name"] = "Lamps"
    _save(env, WATCH, document)
    edits = store.library_item("pages", LIGHTS)["revision"]
    before = _records(store)
    if stale:
        _FakeStore.files[LIBRARY_COPY_KEY] = held
    _lose(copy_too=copy_too)
    with caplog.at_level("ERROR"):
        store = env.store_now()
    assert any("is gone" in r.getMessage() for r in caplog.records)
    assert _records(store) == before, "revisions too: no device downloads a thing"
    picks = store.library_summary()["picks"]
    assert picks[WATCH]["menus"]["anywhere"] != picks[PHONE]["menus"]["anywhere"]
    assert _item(store, WATCH, LIGHTS) == _item(store, WATCH_2, LIGHTS)
    assert store.library_item("pages", LIGHTS)["revision"] > edits + 1000, "no editor is up to date"
    assert env.renamed == []
    caplog.clear()
    files = _files()
    assert _records(env.store_now()) == before
    assert _files() == files and not caplog.records


@pytest.mark.parametrize("copy_too", [False, True])
def test_a_watch_paired_since_the_split_shares_its_pages_after_a_loss(env, copy_too) -> None:
    """Its id is the first and the file from before the split does not know
    it, so its page is edited since but not another page."""
    _leave(env.mod, _older_library())
    new = "a-watch"

    def start():
        store = env.mod.WatchConfigStore(
            _Hass(), is_paired=lambda o: o in {WATCH, WATCH_2, new}, is_iphone=lambda o: o == PHONE,
            rename_pages=lambda owner, pages: env.renamed.append((owner, pages)),
        )
        asyncio.run(store.async_load())
        env.store = store
        return store

    start().library_pick(new, "pages", LIGHTS, on=True)
    document = _doc(env, WATCH_2)
    document["pages"][0]["name"] = "Lamps"
    _save(env, WATCH_2, document)
    before = _records(env.store)
    _lose(copy_too=copy_too)
    store = start()
    assert _records(store) == before and env.renamed == []
    assert store.library_summary()["pages"][LIGHTS]["owners"] == sorted([new, WATCH, WATCH_2])


def test_the_second_copy_keeps_looks_and_what_no_device_has(env) -> None:
    _leave(env.mod, _older_library())
    store = env.store_now()
    look = {"kinds": {"light": {"color": "#ff0000"}}}
    store.library_edit_page(
        LIGHTS, {"edit_id": "e", "base_revision": 0, "styles": {"set": look}}, writer="x"
    )
    made = store.library_copy_to_kind(SOLO, "watch", "On no device")["id"]
    before, summary = _records(store), store.library_summary()
    _lose()
    store = env.store_now()
    assert _records(store) == before
    assert store.library_item("pages", LIGHTS)["document"]["pages"][0]["styles"] == look
    now = store.library_summary()
    assert made in now["pages"]
    for owner, held in summary["picks"].items():
        assert now["picks"][owner]["pages"] == held["pages"]
    assert now["menus"][MENU] == {**summary["menus"][MENU], "revision": now["menus"][MENU]["revision"]}


def test_the_second_copy_waits_and_is_not_put_off(env, monkeypatch) -> None:
    _leave(env.mod, _older_library())
    asked = []
    monkeypatch.setattr(
        _FakeStore, "async_delay_save", lambda self, _data, delay=0: asked.append((self.key, delay))
    )
    store = env.store_now()
    for name in ("One", "Two"):
        document = _doc(env, WATCH)
        document["pages"][0]["name"] = name
        _save(env, WATCH, document)
    assert [delay for key, delay in asked if key == LIBRARY_COPY_KEY] == [600]
    asyncio.run(store.async_shutdown())
    assert _FakeStore.files[LIBRARY_COPY_KEY] == _FakeStore.files[LIBRARY_KEY]


def test_a_library_that_was_never_written_loses_nothing_done_since(env, monkeypatch) -> None:
    """The write of the split failed for the whole run, the records' did
    not."""
    _leave(env.mod, _older_library())
    real = _FakeStore.async_delay_save
    files = (LIBRARY_KEY, LIBRARY_COPY_KEY)
    save = _FakeStore.async_save

    async def lose(self, data) -> None:
        if self.key not in files:
            await save(self, data)

    with monkeypatch.context() as patch:
        patch.setattr(_FakeStore, "async_save", lose)
        patch.setattr(
            _FakeStore, "async_delay_save",
            lambda self, *a, **k: None if self.key in files else real(self, *a, **k),
        )
        _own_menu(env.store_now(), WATCH, LIGHTS)
        before = _records(env.store)
    assert LIBRARY_KEY not in _FakeStore.files
    assert _records(env.store_now()) == before


def test_random_changes_then_a_lost_library(env) -> None:
    """Menus copied, edited, swapped and shared, pages edited, picked and
    dropped: whatever a home did since, no device's record moves."""
    for seed in range(60):
        rng = random.Random(seed)
        _FakeStore.files.clear()
        env.renamed.clear()
        _leave(env.mod, _older_library())
        store = env.store_now()
        copies = [copy.deepcopy(_FakeStore.files[LIBRARY_COPY_KEY])]
        for n in range(rng.randint(1, 14)):
            owner = rng.choice([WATCH, WATCH_2, PHONE])
            what = rng.randint(0, 5)
            if what == 0 and store.get(owner, "menus"):
                store.library_copy_menu(owner, "anywhere", f"Menu {n}")
            elif what == 1 and store.get(owner, "menus"):
                menus = _doc(env, owner, "menus")
                menus["quickAction"]["slots"] = [_slot(n, rng.choice([HOME, LIGHTS, SOLO]))]
                _save(env, owner, menus, "menus")
            elif what == 2:
                menu = rng.choice([
                    m for m, held in store.library_summary()["menus"].items()
                    if held["kind"] == "anywhere"
                ])
                store.library_pick(owner, "menus", menu, unit="anywhere")
            elif what == 3:
                document = _doc(env, owner)
                if document["pages"]:
                    rng.choice(document["pages"])["name"] = f"Page {n}"
                    _save(env, owner, document)
            elif what == 4 and owner != PHONE:
                store.library_pick(owner, "pages", rng.choice([HOME, LIGHTS, SPARE]), on=rng.random() < 0.6)
            elif what == 5:
                store.library_create_item(
                    "pages",
                    {"schemaVersion": 1, "pages": [{"id": f"NEW-{n}", "name": f"New {n}", "items": []}]},
                    device_kind=KINDS[owner],
                )
            copies.append(copy.deepcopy(_FakeStore.files[LIBRARY_COPY_KEY]))
        before = _records(store)
        _lose(copy_too=True)
        if rng.random() < 0.6:
            _FakeStore.files[LIBRARY_COPY_KEY] = rng.choice(copies)
        store = env.store_now()
        assert _records(store) == before, seed
        assert env.renamed == [], seed
        assert _records(env.store_now()) == before, seed


# ── a write that does not land ───────────────────────────────────────────


@pytest.mark.parametrize("raises", [True, False])
def test_a_failed_write_is_tried_again_and_a_restart_makes_the_same_library(
    env, monkeypatch, raises
) -> None:
    """Home Assistant logs a write it could not make and returns; an older
    one raises. Either way the split is not on disk: a restart before a
    write lands makes it again, with the same item ids."""
    _leave(env.mod, _older_library())
    before = _on_disk()

    async def fail(self, _data) -> None:
        if raises:
            raise OSError("disk full")
        self.write_failed = True

    with monkeypatch.context() as patch:
        patch.setattr(_FakeStore, "async_save", fail)
        patch.setattr(_FakeStore, "async_delay_save", lambda *_a, **_k: None)
        store = env.store_now()
        assert _records(store) == before
        assert store._library_save_pending is True, "tried again soon"
        first = store.library_summary()
    assert LIBRARY_KEY not in _FakeStore.files

    store = env.store_now()
    assert _records(store) == before
    assert store.library_summary() == first
    assert LIBRARY_KEY in _FakeStore.files


# ── back to the older build, and forward again ───────────────────────────


def _older_build_ran(env, change, by_itself: tuple[str, ...] = ()) -> None:
    """The older build starts over its own library file and the records as
    they are now, and ``change`` is what it does. It knows nothing of the
    new file. The records of ``by_itself`` it wrote with nobody asking, to
    put them in step with its library."""
    library = _FakeStore.files[OLD_LIBRARY_KEY]
    change(library)
    for owner, picks in library["picks"].items():
        documents = {"pages": _older_pages(library, owner)}
        if "menus" in picks:
            documents["menus"] = {
                "schemaVersion": 1, **library["menus"][picks["menus"]["anywhere"]]["sections"],
                "entityRadial": {"schemaVersion": 1},
            }
        held = _FakeStore.files.setdefault(
            env.mod._owner_key(owner), {"owner_watch_id": owner, "records": {}}
        )["records"]
        for kind, document in documents.items():
            data = held.setdefault(kind, {"revision": 70, "document": None, "history": []})
            if document == data["document"]:
                continue
            digest = env.mod.canonical_hash(document)
            if data["document"] is not None:
                envelope = ("revision", "hash", "updated_at", "updated_by", "document")
                data["history"] = [{key: data[key] for key in envelope}, *data["history"]]
            data.update(
                document=document, hash=digest, revision=data["revision"] + 1,
                updated_at="2026-12-02T00:00:00Z",
                updated_by="library" if owner in by_itself else "panel",
            )
            library["hashes"].setdefault(owner, {})[kind] = digest
            library["revisions"].setdefault(owner, {})[kind] = data["revision"]
    _FakeStore.files[INDEX_KEY]["owners"] = sorted(library["picks"])


def test_the_older_build_finds_its_library_as_it_left_it(env) -> None:
    """The rollback itself: nothing this build does, an edit and a new page
    included, reaches the older file."""
    kept = _bytes(_leave(env.mod, _older_library()))
    store = env.store_now()
    document = _doc(env, WATCH)
    document["pages"][0]["name"] = "Home, edited"
    _save(env, WATCH, document)
    store.library_copy_to_kind(SOLO, "watch", owner_ids=[WATCH])
    store.library_delete("pages", SPARE)
    env.store_now()
    assert _bytes(_FakeStore.files[OLD_LIBRARY_KEY]) == kept
    assert _FakeStore.writes.count(OLD_LIBRARY_KEY) == 0


def test_an_upgrade_after_a_rollback_keeps_what_the_older_build_did(env) -> None:
    _leave(env.mod, _older_library())
    env.store_now()
    first = _FakeStore.files[LIBRARY_KEY]["split_from"]
    new_page = "AAAAAAAA-0000-4000-8000-0000000000A1"

    def change(library: dict) -> None:
        # An edit every device got, and a new page on no device.
        library["pages"][HOME]["name"] = "Home, by the older build"
        library["pages"][new_page] = {
            "id": new_page, "name": "New", "items": [_tile("T1", "light.z")],
        }

    _older_build_ran(env, change)
    kept = _bytes(_FakeStore.files[OLD_LIBRARY_KEY])
    before = _on_disk()
    store = env.store_now()
    assert _records(store) == before, "the devices keep what the older build gave them"
    pages = store.library_summary()["pages"]
    names = {(p["page_id"], p["device_kind"]): p["item"]["name"] for p in pages.values()}
    assert names[(HOME, "watch")] == names[(HOME, "iphone")] == "Home, by the older build"
    assert pages[new_page]["owners"] == []
    held = _FakeStore.files[LIBRARY_KEY]
    assert held["split_from"] == env.mod.canonical_hash(_FakeStore.files[OLD_LIBRARY_KEY]) != first
    assert _bytes(_FakeStore.files[OLD_LIBRARY_KEY]) == kept

    # Taken over once: deleted here, it does not come back.
    store.library_delete("pages", new_page)
    files = _files()
    store = env.store_now()
    assert new_page not in store.library_summary()["pages"]
    assert _files() == files


def test_a_menu_an_older_build_gave_one_device_stays_that_devices(env) -> None:
    """There the watch got a copy of the menu it shares with the iPhone, and
    changed it. Its record says what the menu holds and not which one it is,
    so without the older build's picks the change would reach the iPhone."""
    _leave(env.mod, _older_library())
    env.store_now()
    copied = "AAAAAAAA-0000-4000-8000-0000000000B2"

    def change(library: dict) -> None:
        menu = copy.deepcopy(library["menus"][MENU])
        menu["sections"]["quickAction"]["slots"] = [_slot(1, SOLO)]
        library["menus"][copied] = {**menu, "name": "Watch's own"}
        library["picks"][WATCH]["menus"] = {"anywhere": copied}

    _older_build_ran(env, change)
    before = _on_disk()
    store = env.store_now()
    assert _records(store) == before
    summary = store.library_summary()
    assert summary["picks"][WATCH]["menus"]["anywhere"] == copied
    assert summary["picks"][PHONE]["menus"]["anywhere"] == MENU
    files = _files()
    env.store_now()
    assert _files() == files


def test_a_device_paired_on_the_older_build_has_the_homes_own_pages(env) -> None:
    """It shares its page and menu with the others there. They changed too,
    and it comes first in the index, so what it holds is not yet what this
    library does."""
    _leave(env.mod, _older_library())
    env.store_now()
    new = "a-watch"
    KINDS[new] = "watch"

    def change(library: dict) -> None:
        library["pages"][HOME]["name"] = "Home, by the older build"
        library["menus"][MENU]["sections"]["quickAction"]["slots"] = [_slot(1, HOME)]
        library["picks"][new] = {"pages": [{"id": HOME}], "menus": {"anywhere": MENU}}

    try:
        _older_build_ran(env, change)
        before = _on_disk()
        store = env.store_now()
        assert _records(store) == before
        pages = store.library_summary()["pages"].values()
        [home] = [p for p in pages if (p["page_id"], p["device_kind"]) == (HOME, "watch")]
        assert home["owners"] == [new, WATCH]
        assert store.library_summary()["picks"][new]["menus"]["anywhere"] == MENU
    finally:
        del KINDS[new]


def _parted(env) -> tuple[dict, dict]:
    """Here the watch gets a menu of its own and its half of Lights another
    name. What each device has, and what the older build makes of it: it reads
    the library from before, so the watch's records become everybody's."""
    _leave(env.mod, _older_library())
    store = env.store_now()
    _own_menu(store, WATCH, HOME)
    document = _doc(env, WATCH)
    _page(document, LIGHTS)["name"] = "Wrist"
    _save(env, WATCH, document)
    slots = [_slot(1, HOME)]
    return _content(store), slots


def test_what_the_older_build_changed_by_itself_is_put_back(env, caplog) -> None:
    before, slots = _parted(env)

    def change(library: dict) -> None:
        library["pages"][LIGHTS]["name"] = "Wrist"
        library["menus"][MENU]["sections"]["quickAction"]["slots"] = slots

    _older_build_ran(env, change, by_itself=(PHONE,))
    revisions = {kind: held[0] for kind, held in _on_disk()[PHONE].items()}
    with caplog.at_level("WARNING"):
        store = env.store_now()
    assert _content(store) == before, "the iPhone has its own menu and page name again"
    assert store.get(PHONE, "pages").revision > revisions["pages"], "and is told"
    assert store.get(PHONE, "menus").revision > revisions["menus"]
    picks = store.library_summary()["picks"]
    assert picks[WATCH]["menus"]["anywhere"] != picks[PHONE]["menus"]["anywhere"] == MENU
    [said] = [r.getMessage() for r in caplog.records]
    assert "menus of Jesse's iPhone" in said
    assert "as they were before it again" in said
    files = _files()
    caplog.clear()
    env.store_now()
    assert _files() == files and not caplog.records


def test_what_a_person_changed_on_the_older_build_stays_and_is_named(env, caplog) -> None:
    """The older build changed the iPhone's page by itself, then somebody
    renamed Solo there: that record says what the person saw, so it stays."""
    before, slots = _parted(env)

    def itself(library: dict) -> None:
        library["pages"][LIGHTS]["name"] = "Wrist"
        library["menus"][MENU]["sections"]["quickAction"]["slots"] = slots

    _older_build_ran(env, itself, by_itself=(PHONE,))
    _older_build_ran(env, lambda library: library["pages"][SOLO].update(name="Solo 2"))
    left = _on_disk()
    with caplog.at_level("WARNING"):
        store = env.store_now()
    assert _records(store)[PHONE]["pages"] == left[PHONE]["pages"]
    assert _page(_doc(env, PHONE), SOLO)["name"] == "Solo 2"
    assert _content(store)[PHONE]["menus"] == before[PHONE]["menus"], "nobody touched the menu"
    assert _content(store)[WATCH] == before[WATCH]
    said = " ".join(r.getMessage() for r in caplog.records)
    assert "stay so" in said and "put back" not in said


def test_a_watch_the_older_build_took_for_new_keeps_what_it_got_there(env) -> None:
    """That build gave its page a new id, which its complications name by
    now, so it is not put back under the old one."""
    _leave(env.mod, _older_library())
    env.store_now()
    fork = "AAAAAAAA-0000-4000-8000-0000000000C1"

    def change(library: dict) -> None:
        library["pages"][fork] = {**copy.deepcopy(library["pages"][HOME]), "id": fork}
        library["picks"][WATCH]["pages"][0] = {"id": fork}
        library["renames"] = {WATCH: {"pages": {HOME: fork}, "status_pages": {}}}

    _older_build_ran(env, change, by_itself=(WATCH,))
    before = _on_disk()
    store = env.store_now()
    assert _records(store) == before
    assert _ids(_doc(env, WATCH)) == [fork, LIGHTS]


def test_a_page_deleted_here_stays_deleted_when_the_older_build_never_ran(env) -> None:
    _leave(env.mod, _older_library())
    env.store_now().library_delete("pages", SPARE)
    assert SPARE not in env.store_now().library_summary()["pages"]


# ── a home with no library at all ────────────────────────────────────────


def test_an_upgrade_from_no_library_makes_a_page_for_each_kind(env) -> None:
    """From a build older than the library: only records. The iPhone's copy of
    a page is its own arrangement, and neither device's record changes."""
    _leave(env.mod, _older_library())
    del _FakeStore.files[OLD_LIBRARY_KEY]
    before = _on_disk()
    store = env.store_now()
    assert _records(store) == before
    held = _FakeStore.files[LIBRARY_KEY]
    assert held["version"] == 3 and "split_from" not in held
    assert OLD_LIBRARY_KEY not in _FakeStore.files, "the older file is never made"
    assert _item(store, WATCH, LIGHTS) == _item(store, WATCH_2, LIGHTS) != _item(store, PHONE, LIGHTS)
    files = _files()
    env.store_now()
    assert _files() == files


# ── after the split: each kind goes its own way ──────────────────────────


@pytest.fixture
def split(env):
    """The older home, split, with the next revisions still to come."""
    _leave(env.mod, _older_library())
    env.store_now()
    return env


def test_an_edit_stays_with_its_kind_of_device(split) -> None:
    document = _doc(split, WATCH)
    _page(document, LIGHTS)["name"] = "Lamps"
    _save(split, WATCH, document)
    assert split.changes == [(WATCH, "pages"), (WATCH_2, "pages")]
    assert _page(_doc(split, WATCH_2), LIGHTS)["name"] == "Lamps"
    assert _page(_doc(split, PHONE), LIGHTS)["name"] == "Lights"
    split.changes.clear()

    document = _doc(split, PHONE)
    _page(document, LIGHTS)["name"] = "Phone lights"
    _save(split, PHONE, document)
    assert split.changes == [(PHONE, "pages")]


def test_a_menu_two_kinds_share_brings_a_page_only_to_its_own_kind(split) -> None:
    """Solo is the iPhone's. A slot for it, added on the iPhone, puts nothing
    on the watch; one for a page two watches could have does."""
    store = split.store
    menus = _doc(split, PHONE, "menus")
    menus["quickAction"]["slots"].append(_slot(4, SOLO))
    _save(split, PHONE, menus, "menus")
    assert _doc(split, WATCH, "menus")["quickAction"]["slots"][-1]["action"]["pageId"] == SOLO
    assert SOLO not in _ids(_doc(split, WATCH))
    assert split.changes == [(PHONE, "menus"), (WATCH, "menus")]
    split.changes.clear()

    # Once the watch kind has a page of that id, a new slot brings it.
    store.library_pick(WATCH, "pages", SPARE, on=True)
    store.library_pick(WATCH_2, "menus", MENU, unit="anywhere")
    split.changes.clear()
    menus = _doc(split, WATCH, "menus")
    menus["quickAction"]["slots"].append(_slot(5, SPARE))
    _save(split, WATCH, menus, "menus")
    assert SPARE in _ids(_doc(split, WATCH_2))
    assert SPARE not in _ids(_doc(split, PHONE))
    assert (PHONE, "pages") not in split.changes


def test_deleting_one_kind_s_page_leaves_the_other_and_what_opens_it(split) -> None:
    store = split.store
    phone_half = _item(store, PHONE, LIGHTS)
    store.library_delete("pages", phone_half)
    assert LIGHTS not in _ids(_doc(split, PHONE))
    assert LIGHTS in _ids(_doc(split, WATCH))
    assert [t["id"] for t in _page(_doc(split, PHONE), HOME)["items"]] == ["T2"]
    assert [t["id"] for t in _page(_doc(split, WATCH), HOME)["items"]] == ["T1", "T2"]
    # The watch still opens Lights from the menu both use.
    slots = _doc(split, WATCH, "menus")["quickAction"]["slots"]
    assert [s["action"]["pageId"] for s in slots] == [HOME, LIGHTS, DOORS]
    assert not [c for c in split.changes if c[0] != PHONE]


def test_a_panel_pick_across_kinds_is_refused_and_writes_nothing(split) -> None:
    for owner, page in ((PHONE, SPARE), (WATCH, SOLO)):
        with pytest.raises(split.mod.WatchConfigLinkError) as err:
            split.store.library_pick(owner, "pages", page, on=True)
        assert err.value.code == "wrong_kind"
    assert split.changes == []


def test_order_and_hide_go_by_the_item_on_each_device(split) -> None:
    """What the panel's Pages list sends: the device's record in a new order
    with a page hidden, and a pick by item id."""
    document = _doc(split, PHONE)
    document["pages"].reverse()
    _page(document, HOME)["isHidden"] = True
    _save(split, PHONE, document)
    phone = split.store.library_summary()["picks"][PHONE]["pages"]
    assert [page_id for _item_id, page_id in _held(split.store, PHONE)] == [SOLO, HOME, LIGHTS]
    assert [p.get("isHidden") for p in phone] == [None, True, False]
    assert _ids(_doc(split, WATCH)) == [HOME, LIGHTS]
    split.changes.clear()

    split.store.library_pick(PHONE, "pages", _item(split.store, PHONE, LIGHTS), on=False)
    assert _ids(_doc(split, PHONE)) == [SOLO, HOME]
    assert LIGHTS in _ids(_doc(split, WATCH))
    assert split.changes == [(PHONE, "pages")]


# ── copies across kinds ──────────────────────────────────────────────────


def _alone(env) -> None:
    """A watch with everything, and an iPhone with nothing."""
    older = _older_library()
    del older["picks"][PHONE]
    _leave(env.mod, older)
    env.store_now()


def test_link_device_gives_the_iphone_copies_under_the_same_ids(env) -> None:
    _alone(env)
    store = env.store
    before = store.get(WATCH, "pages").revision
    out = store.link_device(WATCH, PHONE, updated_by=PHONE)
    assert out["page_ids"] == [HOME, LIGHTS]
    assert out["targets"][PHONE]["pages"] == [HOME, LIGHTS]
    phone = _doc(env, PHONE)
    assert _ids(phone) == [HOME, LIGHTS]
    assert _page(phone, LIGHTS)["isHidden"] is True, "hidden as on the watch"
    assert [t["entityId"] for t in _page(phone, HOME)["items"]] == [
        f"page.{LIGHTS}", f"status_page.{DOORS}",
    ]
    assert _ids(_doc(env, PHONE, "status_pages"), "statusPages") == [DOORS]
    assert store.library_summary()["picks"][PHONE]["menus"]["anywhere"] == MENU
    assert store.get(WATCH, "pages").revision == before

    # Once: neither follows the other from here, and asking again adds nothing.
    _page(phone, HOME)["name"] = "Phone home"
    _save(env, PHONE, phone)
    assert _page(_doc(env, WATCH), HOME)["name"] == "Home"
    env.changes.clear()
    assert store.link_device(WATCH, PHONE, updated_by=PHONE)["targets"][PHONE]["pages"] == []
    assert env.changes == []


def test_a_page_of_someone_else_is_never_handed_over_by_its_id(env) -> None:
    """Another person's iPhone has a page of the same id. The link gives this
    iPhone a copy of the watch's instead, under an id of its own, and all
    that opens the page here follows: menus, tiles, rooms, complications."""
    _alone(env)
    store = env.store
    made = store.link_device(WATCH, PHONE, updated_by=PHONE)
    assert made["targets"][PHONE]["pages"] == [HOME, LIGHTS]
    theirs = _doc(env, PHONE)
    _page(theirs, LIGHTS)["name"] = "Theirs"
    _save(env, PHONE, theirs)
    other = "iphone:2"
    # The store again, knowing a second iPhone.
    store = env.mod.WatchConfigStore(
        _Hass(), is_paired=lambda o: o in {WATCH, WATCH_2}, is_iphone=lambda o: o in {PHONE, other},
        rename_pages=lambda owner, pages: env.renamed.append((owner, pages)),
    )
    asyncio.run(store.async_load())
    env.store = store
    rooms = {"schemaVersion": 1, "roomQuickJumpMappings": {"kitchen": LIGHTS}}
    store.panel_save(WATCH, "rooms", rooms, base_revision=0)

    store.link_device(WATCH, other, updated_by=other, may_take=lambda owners: PHONE not in owners)
    mine = _doc(env, other)
    home, lights = _ids(mine)
    assert (home in (HOME, LIGHTS), lights in (HOME, LIGHTS)) == (False, False)
    assert _page(mine, lights)["name"] == "Lights"
    assert _page(mine, home)["items"][0]["entityId"] == f"page.{lights}"
    slots = _doc(env, other, "menus")["quickAction"]["slots"]
    assert [s["action"]["pageId"] for s in slots] == [home, lights, DOORS]
    assert _doc(env, other, "rooms")["roomQuickJumpMappings"] == {"kitchen": lights}
    assert env.renamed[-1] == (other, {HOME: home, LIGHTS: lights})
    assert _page(_doc(env, PHONE), LIGHTS)["name"] == "Theirs"
    # The watch's own menu still opens the watch's pages.
    slots = _doc(env, WATCH, "menus")["quickAction"]["slots"]
    assert [s["action"]["pageId"] for s in slots] == [HOME, LIGHTS, DOORS]
    assert store.given_page_id(other, HOME) == home
    files = _files()
    asyncio.run(store.async_load())
    assert _files() == files


def test_give_page_puts_one_page_and_its_status_page_on_a_watch(env) -> None:
    older = _older_library()
    del older["picks"][WATCH], older["picks"][WATCH_2]
    _leave(env.mod, older)
    store = env.store_now()
    assert store.library_page_of(PHONE, HOME.lower()) == _item(store, PHONE, HOME)
    assert store.library_page_of(WATCH, HOME) is None
    store.library_give_page(PHONE, WATCH, HOME, updated_by=PHONE)
    assert _ids(_doc(env, WATCH)) == [HOME]
    assert _ids(_doc(env, WATCH, "status_pages"), "statusPages") == [DOORS]
    assert _item(store, WATCH, HOME) != _item(store, PHONE, HOME)
    assert store.given_page_id(WATCH, HOME) == HOME
    with pytest.raises(env.mod.WatchConfigLinkError) as err:
        store.library_give_page(PHONE, WATCH, SPARE, updated_by=PHONE)
    assert err.value.code == "not_found"


def test_a_move_between_two_watches_takes_the_pages_themselves(split) -> None:
    store = split.store
    held = _held(store, WATCH)
    revision = store.get(WATCH, "pages").revision
    store.move_owner(WATCH, WATCH_3, updated_by="move")
    assert _held(store, WATCH_3) == held
    assert store.get(WATCH_3, "pages").revision == revision


def test_a_move_across_kinds_takes_copies_under_the_same_ids(env) -> None:
    _alone(env)
    store = env.store
    document = _bytes(_doc(env, WATCH))
    store.move_owner(WATCH, PHONE, updated_by="move")
    assert store.get(WATCH, "pages") is None
    assert _bytes(_doc(env, PHONE)) == document
    summary = store.library_summary()
    assert [page_id for _i, page_id in _held(store, PHONE)] == [HOME, LIGHTS]
    assert all(
        summary["pages"][item]["device_kind"] == "iphone" for item, _p in _held(store, PHONE)
    )
    # The watch's own stay in the library, Lights still on the second watch.
    assert summary["pages"][HOME]["owners"] == []
    assert summary["pages"][LIGHTS]["owners"] == [WATCH_2]
    before = _records(store)
    assert _records(env.store_now()) == before


def test_a_phone_page_that_moves_to_a_watch_loses_what_a_watch_cannot_show(env) -> None:
    older = _older_library()
    del older["picks"][WATCH], older["picks"][WATCH_2]
    _leave(env.mod, older)
    store = env.store_now()
    was = store.get(PHONE, "pages")
    revision, document = was.revision, _bytes(was.document)
    store.move_owner(PHONE, WATCH, updated_by="move")
    record = store.get(WATCH, "pages")
    assert [t["id"] for t in _page(record.document, LIGHTS)["items"]] == ["T1", "T2"]
    assert record.revision > revision
    assert document in [_bytes(entry.document) for entry in record.history], "nothing is lost"


def test_copy_to_kind_in_the_store_goes_on_no_device_or_on_those_named(split) -> None:
    store = split.store
    made = store.library_copy_to_kind(SOLO, "watch")
    assert made["revisions"] == {} and split.changes == []
    assert store.library_summary()["pages"][made["id"]]["owners"] == []
    made = store.library_copy_to_kind(LIGHTS, "iphone", "Lights 2", [PHONE])
    assert _ids(_doc(split, PHONE)) == [LIGHTS, HOME, SOLO, made["page_id"]]
    assert _doc(split, PHONE)["pages"][-1]["name"] == "Lights 2"
    assert split.changes == [(PHONE, "pages")]
    pages = set(store.library_summary()["pages"])
    split.awaiting.add(WATCH_3)
    with pytest.raises(split.mod.WatchConfigLinkError) as err:
        store.library_copy_to_kind(SOLO, "watch", owner_ids=[WATCH_3])
    assert err.value.code == "awaiting_move"
    assert set(store.library_summary()["pages"]) == pages


# ── a file this build does not fully know, removal, diagnostics ──────────


def test_a_record_that_cannot_be_folded_in_is_left_as_it_is(split, monkeypatch) -> None:
    """A device read as the other kind for one start (a secret store that
    lost an entry) never has its record written over."""
    key = split.mod._owner_key(PHONE)
    on_disk = _FakeStore.files[key]["records"]["pages"]
    _page(on_disk["document"], LIGHTS)["name"] = "Saved by an older build"
    on_disk["hash"] = "d" * 64
    kept = _bytes(on_disk)
    store = _start_with(split, {WATCH, WATCH_2, PHONE}, set())
    assert store.get(PHONE, "pages").hash == "d" * 64
    assert _bytes(_FakeStore.files[key]["records"]["pages"]) == kept
    # The next start, with the entry back, takes the save in.
    store = split.store_now()
    assert store.library_item("pages", _item(store, PHONE, LIGHTS))["document"]["pages"][0]["name"] == (
        "Saved by an older build"
    )


def test_removing_the_integration_takes_every_library_file(split) -> None:
    asyncio.run(split.store.async_remove())
    held = {LIBRARY_KEY, LIBRARY_COPY_KEY, OLD_LIBRARY_KEY}
    assert held <= set(_FakeStore.removed) and not held & set(_FakeStore.files)


def test_diagnostics_count_the_pages_of_each_kind(split) -> None:
    counted = split.store.library_diagnostics()
    assert (counted["pages"], counted["pages_for"], counted["split"]) == (
        6, {"watch": 3, "iphone": 3, "ipad": 0}, True,
    )
    text = json.dumps(counted)
    assert not any(name in text for name in ("Home", "Lights", HOME, WATCH, PHONE))
