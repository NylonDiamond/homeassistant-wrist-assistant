"""In-process tests for the store's side of an iPad's pages (``library.py``,
app repo ``docs/ipad_plan_2026-12.md``; ``test_library_ipad.py`` has the pure
side).

An iPad is an iPhone to the store whose secret says ``form`` ``ipad``. What
must hold: its record keeps both kinds of page through a save, a restart, a
trip to an older build and a lost library; a home without an iPad's page is
not written by the update; nobody else ever gets such a page; and a panel from
before them cannot change one.
"""

from __future__ import annotations

import asyncio
import copy
import importlib.util
import sys
import types

import pytest
from test_library_page_kinds_store import _tile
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
    _seed,
)
from test_watch_config_store import (
    _PKG,
    _STORE_PATH,
    LIBRARY_COPY_KEY,
    LIBRARY_KEY,
    OLD_LIBRARY_KEY,
    _FakeStore,
    _Hass,
    _loaded_module,
)

PAD = "iphone:ipad"
PHONE_2 = "iphone:2"
HOME = "AAAAAAAA-0000-4000-8000-000000000001"
SOLO = "AAAAAAAA-0000-4000-8000-000000000003"
WALL = "CCCCCCCC-0000-4000-8000-000000000001"
NEW = "CCCCCCCC-0000-4000-8000-000000000002"
NEW_2 = "CCCCCCCC-0000-4000-8000-000000000003"
T1, T2, W1, W2, W9 = (f"DDDDDDDD-0000-4000-8000-00000000000{n}" for n in range(1, 6))
PHONES = {PHONE, PHONE_2, PAD}


def load_pad_fill() -> None:
    """The real rule that makes a page fill an iPad where it is there, else
    one that only makes every tile three times as wide."""
    path = _STORE_PATH.parent / "pad_fill.py"
    if path.exists():
        spec = importlib.util.spec_from_file_location(f"{_PKG}.pad_fill", path)
        sys.modules[f"{_PKG}.pad_fill"] = module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return

    def pad_items(items, *, grow=None):
        return [
            {**copy.deepcopy(tile), "gridCol": 3 * tile.get("gridCol", 0), "colSpan": 3 * tile.get("colSpan", 1)}
            for tile in items
        ]

    module = types.ModuleType(f"{_PKG}.pad_fill")
    module.pad_items = pad_items
    sys.modules[f"{_PKG}.pad_fill"] = module


class PadEnv(_Env):
    """The store with two iPhones and an iPad. ``pads`` is what the secret
    store says is an iPad."""

    def store_now(self):
        store = self.mod.WatchConfigStore(
            _Hass(),
            is_paired=lambda owner: owner in {WATCH, WATCH_2, WATCH_3},
            is_iphone=lambda owner: owner in PHONES,
            is_ipad=lambda owner: owner in self.pads,
            may_await_move=lambda _owner: False,
            rename_pages=lambda owner, pages: self.renamed.append((owner, pages)),
        )
        asyncio.run(store.async_load())
        self.store = store
        return store


@pytest.fixture
def env():
    with _loaded_module() as mod:
        load_pad_fill()
        yield PadEnv(mod=mod, pads={PAD}, renamed=[], edits=0, changes=[], store=None)


def _solo(**more) -> dict:
    return {"id": SOLO, "name": "Solo", "items": [_tile(T1, "camera.door"), _tile(T2, "light.a", 6)], **more}


def _wall(**more) -> dict:
    return {
        "id": WALL,
        "name": "Wall",
        "columns": 36,
        "items": [_tile(W1, "climate.a", 0, 0, 24, 12), _tile(W2, f"page.{SOLO}", 24, 0, 12, 6)],
        **more,
    }


def _one(page: dict) -> dict:
    return {"schemaVersion": 1, "pages": [page]}


@pytest.fixture
def home(env):
    """A watch, an iPhone with Solo, and an iPad with Solo and its own Wall."""
    watch = {"id": HOME, "name": "Home", "items": [_tile(T1, "light.a")]}
    _seed(
        env.mod,
        {
            WATCH: {"pages": {"schemaVersion": 1, "pages": [watch]}},
            PHONE: {"pages": {"schemaVersion": 1, "pages": [_solo()]}},
            PAD: {"pages": {"schemaVersion": 1, "pages": [_solo()]}},
        },
    )
    env.store_now()
    made = env.store.library_add_page(PAD, _one(_wall()), device_kind="ipad", updated_by="panel")
    assert made["id"] == WALL
    return env


def _kinds(env, owner: str) -> list[str]:
    return [row["device_kind"] for row in env.store.device_pages(owner)]


def _state(env) -> dict:
    """Every file, less the copy of the library and the floor under new
    revisions, which each start raises."""
    files = {key: value for key, value in _FakeStore.files.items() if key != LIBRARY_COPY_KEY}
    files[INDEX_KEY] = files[INDEX_KEY]["owners"]
    return copy.deepcopy(files)


# ── the update, a restart, the older build ───────────────────────────────


def test_the_update_writes_no_record_of_a_home_without_an_ipads_page(env) -> None:
    """With an iPad in the home: its pages are an iPhone's, as they were."""
    docs = {
        WATCH: {"pages": {"schemaVersion": 1, "pages": [{"id": HOME, "name": "Home", "items": []}]}},
        PHONE: {"pages": {"schemaVersion": 1, "pages": [_solo()]}},
        PAD: {"pages": {"schemaVersion": 1, "pages": [_solo()]}},
    }
    _seed(env.mod, docs)
    pads, env.pads = env.pads, set()
    env.store_now()
    before = _state(env)
    env.pads = pads
    store = env.store_now()
    assert _state(env) == before
    for owner in (WATCH, PHONE, PAD):
        assert store.get(owner, "pages").hash == HASH and store.get(owner, "pages").revision == 1
        assert store.get(owner, "pages").document == docs[owner]["pages"]


def test_an_ipads_record_keeps_both_kinds(home) -> None:
    doc = _doc(home, PAD)
    assert [page.get("columns") for page in doc["pages"]] == [None, 36]
    assert _kinds(home, PAD) == ["iphone", "ipad"] and _kinds(home, PHONE) == ["iphone"]
    before = _state(home)
    home.store_now()
    assert _state(home) == before and _doc(home, PAD) == doc
    # The iPad itself puts its whole record, with a name of each changed.
    for page in doc["pages"]:
        page["name"] += "!"
    record = home.store.get(PAD, "pages")
    home.store.put(
        PAD, "pages", doc, document_hash="d" * 64, base_revision=record.revision, force=False, updated_by=PAD,
    )
    assert _kinds(home, PAD) == ["iphone", "ipad"] and _ids(_doc(home, PAD)) == [SOLO, WALL]
    assert _page(_doc(home, PAD), WALL)["name"] == "Wall!" and _page(_doc(home, PAD), WALL)["columns"] == 36
    assert home.renamed == []


@pytest.mark.parametrize("says", ["watch", "iphone", None])
def test_an_older_build_in_between_costs_nothing(home, says) -> None:
    """It takes a kind it does not know for a watch's, keeps the pages and
    writes the file."""
    doc = _doc(home, PAD)
    info = _FakeStore.files[LIBRARY_KEY]["page_info"]
    if says is None:
        del info[WALL]
    else:
        info[WALL]["device_kind"] = says
    home.store_now()
    assert _kinds(home, PAD) == ["iphone", "ipad"] and _doc(home, PAD) == doc
    assert _doc(home, PHONE) == {"schemaVersion": 1, "pages": [_solo()]}


@pytest.mark.parametrize("known", [True, False])
def test_a_lost_library_is_made_again_from_the_records(home, known) -> None:
    doc = _doc(home, PAD)
    for key in (LIBRARY_KEY, LIBRARY_COPY_KEY, OLD_LIBRARY_KEY):
        _FakeStore.files.pop(key, None)
    home.pads = {PAD} if known else set()
    home.store_now()
    assert _kinds(home, PAD) == ["iphone", "ipad"] and _doc(home, PAD) == doc


def test_an_ipad_whose_secret_does_not_say_so_yet_keeps_its_pages(home) -> None:
    home.pads = set()
    home.store_now()
    doc = _doc(home, PAD)
    _page(doc, WALL)["name"] = "Hall"
    home.store.panel_save(
        PAD, "pages", doc, base_revision=home.store.get(PAD, "pages").revision, knows_ipad=True
    )
    assert _kinds(home, PAD) == ["iphone", "ipad"] and _page(_doc(home, PAD), WALL)["name"] == "Hall"


# ── who may have one ─────────────────────────────────────────────────────


def _refused(env, code: str, call, *args, **kwargs):
    with pytest.raises(env.mod.WatchConfigLinkError) as err:
        call(*args, **kwargs)
    assert err.value.code == code
    return err.value


def test_only_an_ipad_is_given_an_ipads_page(home) -> None:
    before = _state(home)
    store = home.store
    for owner in (PHONE, WATCH):
        said = _refused(home, "wrong_kind", store.library_add_page, owner, _one(_wall(id=NEW)),
                        device_kind="ipad", updated_by="panel")
        assert str(said) == "Only an iPad has iPad pages."
        _refused(home, "wrong_kind", store.device_page_create, owner, NEW, "Hall", device_kind="ipad", updated_by=PAD)
        _refused(home, "wrong_kind", store.library_pick, owner, "pages", WALL, on=True)
        _refused(home, "wrong_kind", store.device_page_copy, PHONE, SOLO, owner, NEW, device_kind="ipad", updated_by=PAD)
    _refused(home, "wrong_kind", store.device_page_create, PAD, NEW, "Hall", device_kind="watch", updated_by=PAD)
    _refused(home, "wrong_kind", store.library_give_page, PAD, PHONE, WALL, updated_by=PAD)
    assert _state(home) == before


def test_a_new_page_on_an_ipad(home) -> None:
    home.store.device_page_create(PAD, NEW, "Hall", device_kind="ipad", updated_by=PAD)
    home.store.device_page_create(PAD, NEW_2, "Small", updated_by=PAD)
    assert _kinds(home, PAD) == ["iphone", "ipad", "ipad", "iphone"]
    hall, small = _doc(home, PAD)["pages"][-2:]
    assert hall == {"id": NEW, "name": "Hall", "columns": 36, "fitToScreen": True, "tileGap": "large", "items": []}
    assert "columns" not in small
    # Asked again, whatever kind is asked for.
    assert home.store.device_page_create(PAD, NEW, "Hall", updated_by=PAD)["already"] is True


def test_a_page_its_maker_sends_scrolls_when_it_says_nothing(home) -> None:
    """Only what is true is stored, so a page without the key is one that
    somebody lets scroll."""
    home.store.device_page_create(PAD, NEW, "Hall", {"items": [_tile(W9, "light.c")]}, device_kind="ipad", updated_by=PAD)
    page = _page(_doc(home, PAD), NEW)
    assert page["columns"] == 36 and not {"fitToScreen", "tileGap"} & page.keys()


def test_the_shared_menu_brings_an_iphone_no_ipads_page(home) -> None:
    """The iPad and an iPhone use one menu. A slot the iPad gives it for Wall
    brings that page to nobody, one for its Hall brings the iPhone Hall."""

    def menus(*pages: str) -> dict:
        slots = [
            {"id": f"S{n}", "action": {"type": "navigateToPage", "pageId": page}, "isVisible": True}
            for n, page in enumerate(pages)
        ]
        return {
            "schemaVersion": 1,
            "quickAction": {"schemaVersion": 1, "slots": slots},
            "pageSwitcher": {"schemaVersion": 1},
            "entityRadial": {"schemaVersion": 1, "allSlots": []},
        }

    store = home.store
    store.device_page_create(PAD, NEW, "Hall", updated_by=PAD)
    store.library_create_menu("anywhere", "Ours", {k: menus()[k] for k in ("quickAction", "pageSwitcher")})
    [menu] = store.library_summary()["menus"]
    for owner in (PAD, PHONE):
        store.library_pick(owner, "menus", menu, on=True, unit="anywhere", start=menus())
    _save(home, PAD, menus(WALL, NEW), "menus")
    assert _ids(_doc(home, PHONE)) == [SOLO, NEW] and _kinds(home, PHONE) == ["iphone", "iphone"]
    assert _ids(_doc(home, PAD)) == [SOLO, WALL, NEW]


def test_a_setup_that_moves_to_an_iphone_leaves_the_ipads_pages(home) -> None:
    _FakeStore.files[INDEX_KEY]["owners"].append(PHONE_2)
    assert home.store.ipad_pages_staying(PAD, PHONE_2) == 1
    assert home.store.ipad_pages_staying(PHONE, PHONE_2) == 0
    home.store.move_owner(PAD, PHONE_2, updated_by=PAD)
    assert _ids(_doc(home, PHONE_2)) == [SOLO]
    assert WALL in home.store.library_summary()["pages"], "it is still in the library"


def test_an_ipad_with_only_its_own_pages_gives_an_iphone_none(home) -> None:
    """Not an empty list either: that iPhone still gets its starter page."""
    store = home.store
    store.device_page_remove(PAD, SOLO, updated_by=PAD)
    assert store.ipad_pages_staying(PAD, PHONE_2) == 1
    store.move_owner(PAD, PHONE_2, updated_by=PAD)
    assert store.holds_no_record(PHONE_2, "pages") and store.holds_no_record(PAD, "pages")
    assert WALL in store.library_summary()["pages"]
    store.library_first_page(PHONE_2, _one(_solo(id=NEW)))
    home.store_now()
    assert _kinds(home, PHONE_2) == ["iphone"]


def test_a_setup_that_moves_to_a_new_ipad_takes_them(home) -> None:
    home.pads = {PAD, PHONE_2}
    assert home.store.ipad_pages_staying(PAD, PHONE_2) == 0
    home.store.move_owner(PAD, PHONE_2, updated_by=PAD)
    assert _ids(_doc(home, PHONE_2)) == [SOLO, WALL] and _kinds(home, PHONE_2) == ["iphone", "ipad"]


# ── a panel from before them ─────────────────────────────────────────────


def _invalid(env, call, *args, **kwargs) -> str:
    before = _state(env)
    with pytest.raises(env.mod.WatchConfigValidationError) as err:
        call(*args, **kwargs)
    assert _state(env) == before
    return str(err.value)


def _edit(env, page_id: str = WALL, body: dict | None = None, **kwargs) -> dict:
    env.edits += 1
    body = {"page": {"set": {"name": "Hall"}}} if body is None else body
    revision = env.store.library_item("pages", page_id)["revision"]
    return env.store.library_edit_page(
        page_id, {"edit_id": f"E{env.edits}", "base_revision": revision, **body}, writer="panel", **kwargs
    )


def test_an_older_panel_changes_no_ipads_page(home) -> None:
    store = home.store
    revision = store.library_item("pages", WALL)["revision"]
    assert "reload the panel" in _invalid(home, _edit, home)
    assert "reload the panel" in _invalid(
        home, store.library_save_item, "pages", WALL, revision, _one(_wall(name="Hall")),
        knows_kinds=True, knows_styles=True,
    )
    doc = _doc(home, PAD)
    record = store.get(PAD, "pages").revision
    assert "reload the panel" in _invalid(home, store.panel_save, PAD, "pages", doc, base_revision=record)
    # Nor may it leave the page out, which would take it off the iPad.
    doc["pages"] = doc["pages"][:1]
    assert "reload the panel" in _invalid(home, store.panel_save, PAD, "pages", doc, base_revision=record)
    # The iPhone page beside it is as it was, and so is every other device.
    _edit(home, SOLO)
    _save(home, PHONE, _doc(home, PHONE))
    # A panel that knows.
    assert _edit(home, knows_ipad=True)["page"]["columns"] == 36
    assert _page(_doc(home, PAD), WALL)["name"] == "Hall"
    assert _page(_doc(home, PAD), WALL)["columns"] == 36


def test_an_earlier_version_of_an_ipads_page(home) -> None:
    store = home.store
    _edit(home, knows_ipad=True)
    [version, *_] = store.library_page_versions(WALL)
    assert "reload the panel" in _invalid(home, store.library_restore_page, WALL, version["id"], writer="panel")
    store.library_restore_page(WALL, version["id"], writer="panel", knows_ipad=True)
    page = _page(_doc(home, PAD), WALL)
    assert page["name"] == "Wall" and page["columns"] == 36


# ── the places on 36 columns ─────────────────────────────────────────────


@pytest.mark.parametrize("place", [(30, 12), (36, 1), (-1, 4), (0, 37), (0, 0)])
def test_a_tile_outside_the_columns_is_refused(home, place) -> None:
    store = home.store
    col, wide = place
    tile = _tile(W9, "light.c", col, 0, wide, 4)
    revision = store.library_item("pages", WALL)["revision"]
    words = "is not inside the 36 columns of an iPad page"
    assert words in _invalid(
        home, store.device_page_create, PAD, NEW, "Hall", {"items": [tile]}, device_kind="ipad", updated_by=PAD
    )
    assert words in _invalid(
        home, store.library_add_page, PAD, _one(_wall(id=NEW, items=[tile])), device_kind="ipad", updated_by=PAD
    )
    assert words in _invalid(home, store.library_create_item, "pages", _one(_wall(id=NEW, items=[tile])), "ipad")
    assert words in _invalid(
        home, store.library_save_item, "pages", WALL, revision, _one(_wall(items=[tile])),
        knows_kinds=True, knows_styles=True, knows_ipad=True,
    )
    assert words in _invalid(home, _edit, home, body={"add": [tile]}, knows_ipad=True)
    moved = {"id": W2, "set": {"gridCol": col, "colSpan": wide}, "was": {"gridCol": 24, "colSpan": 12}}
    assert words in _invalid(home, _edit, home, body={"tiles": [moved]}, knows_ipad=True)


def test_an_iphones_page_is_not_looked_at(home) -> None:
    """Old pages hold any place, and a save of one must not fail now."""
    tile = _tile(W9, "light.c", 11, 0, 6, 4)
    home.store.device_page_create(PHONE, NEW, "Old", {"items": [tile]}, updated_by=PHONE)
    assert _page(_doc(home, PHONE), NEW)["items"][0]["colSpan"] == 6


# ── copies ───────────────────────────────────────────────────────────────


def test_a_copy_is_what_the_page_is(home) -> None:
    """With nothing asked: an iPad's page stays one on an iPad and is an
    iPhone's on an iPhone, and an iPhone's stays one everywhere."""
    store = home.store
    store.device_page_copy(PAD, WALL, PAD, NEW, updated_by=PAD)
    store.device_page_copy(PAD, WALL, PHONE, NEW_2, updated_by=PAD)
    three = "CCCCCCCC-0000-4000-8000-000000000009"
    store.device_page_copy(PHONE, SOLO, PAD, three, updated_by=PAD)
    assert _kinds(home, PAD) == ["iphone", "ipad", "ipad", "iphone"] and _kinds(home, PHONE) == ["iphone"] * 2
    places = [(t["gridCol"], t["colSpan"]) for t in _page(_doc(home, PAD), NEW)["items"]]
    assert places == [(0, 24), (24, 12)]
    small = _page(_doc(home, PHONE), NEW_2)
    assert "columns" not in small and all(t["gridCol"] + t["colSpan"] <= 12 for t in small["items"])


def test_a_copy_made_to_fill(home) -> None:
    made = home.store.device_page_copy(PHONE, SOLO, PAD, NEW, device_kind="ipad", updated_by=PHONE)
    assert made["page_id"] == NEW and made["already"] is False and made["left_out"] == []
    page = _page(_doc(home, PAD), NEW)
    assert [page[key] for key in ("columns", "fitToScreen", "tileGap")] == [36, True, "large"]
    assert max(t["gridCol"] + t["colSpan"] for t in page["items"]) > 12
    again = home.store.device_page_copy(PHONE, SOLO, PAD, NEW, device_kind="ipad", updated_by=PHONE)
    assert again["already"] is True
    assert _doc(home, PHONE) == {"schemaVersion": 1, "pages": [_solo()]}
