"""Pure tests for the ``screens`` of a page from before version 3 (``library.py``).

One page used to serve the watch and the iPhone, and its ``screens`` key placed
the tiles on each. Here: how such a page is still read (the key's checks, and
what each kind of device got, which is what each half of the page is after the
split), and what a page that still arrives with the key becomes: a save of an
old panel tab, a page copied as text. ``test_library_page_kinds.py`` has the
split itself.

Loaded from its file into a stand-in package, as ``test_library.py`` does.
"""

from __future__ import annotations

import importlib.util
import sys
import types
from pathlib import Path

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_library_screens_test_pkg"
_pkg = types.ModuleType(_PKG)
_pkg.__path__ = []
sys.modules[_PKG] = _pkg


def _load(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


_load("live_tiles")
_load("page_links")
_load("page_styles")
lib = _load("library")

WATCH = "watch-A"
WATCH_2 = "watch-B"
PHONE = "phone-1"
SCREEN = {WATCH: "watch", WATCH_2: "watch", PHONE: "iphone"}
PAGE = "AAAAAAAA-0000-4000-8000-000000000001"
OTHER = "AAAAAAAA-0000-4000-8000-000000000002"


def _tile(tile_id: str, entity_id: str, col: int = 0, row: int = 0, cols: int = 6, rows: int = 4) -> dict:
    return {"colSpan": cols, "entityId": entity_id, "gridCol": col, "gridRow": row, "id": tile_id, "rowSpan": rows}


def _at(col: int, row: int, cols: int = 6, rows: int = 4) -> dict:
    return {"col": col, "row": row, "colSpan": cols, "rowSpan": rows}


def _lights_page() -> dict:
    """Two lights and a map, as the page was before screens: the map only
    the iPhone draws."""
    return {
        "id": PAGE,
        "name": "Lights",
        "items": [
            _tile("T1", "light.a", 0, 0),
            _tile("T2", "light.b", 6, 0),
            _tile("M1", "map.home", 0, 4, 12, 6),
        ],
    }


def _split_page() -> dict:
    """The same page arranged apart: on the watch T2 comes first and the
    map is off; on the iPhone all three sit in one row of four across."""
    page = _lights_page()
    page["items"] = [
        _tile("T1", "light.a", 6, 0),
        _tile("T2", "light.b", 0, 0),
        _tile("M1", "map.home", 6, 0, 3, 3),
    ]
    page["screens"] = {
        "watch": {"T1": _at(6, 0), "T2": _at(0, 0)},
        "iphone": {"T1": _at(0, 0, 3, 3), "T2": _at(3, 0, 3, 3), "M1": _at(6, 0, 3, 3)},
    }
    return page


def _library(page: dict, owners=(WATCH, PHONE)) -> dict:
    raw = {
        "pages": {page["id"]: page},
        "picks": {owner: {"pages": [{"id": page["id"]}]} for owner in owners},
    }
    return lib.validate_library(raw)


def _pages_doc(page: dict) -> dict:
    return {"schemaVersion": 1, "pages": [page]}


def _split(library: dict) -> dict:
    return lib.split_pages(library, SCREEN.get).library


def _built(library: dict, owner: str) -> dict:
    """The page as the owner's record has it, from a library of either shape."""
    return lib.materialise(_split(library), owner, "pages")["pages"][0]


def _held(library: dict, owner: str) -> dict:
    """The owner's kind's own page, as the library holds it."""
    return library["pages"][lib.find_page(library, SCREEN[owner], PAGE)]


def _grid(page: dict) -> list[tuple]:
    return [(t["id"], t["gridCol"], t["gridRow"], t["colSpan"], t["rowSpan"]) for t in page["items"]]


# ── the key's checks ─────────────────────────────────────────────────────


def test_validate_keeps_good_screens_spelled_as_the_tiles() -> None:
    page = _split_page()
    page["screens"]["watch"] = {"t1": {**_at(6, 0), "on": True}, "T2": _at(0, 0)}
    library = _library(page)
    held = library["pages"][PAGE]["screens"]
    assert held["watch"] == {"T1": _at(6, 0), "T2": _at(0, 0)}, "the tile's spelling, no other key"
    assert held["iphone"] == _split_page()["screens"]["iphone"]


def test_validate_drops_what_does_not_fit_and_a_tile_on_no_screen() -> None:
    page = _split_page()
    page["items"].append(_tile("X1", "light.x"))
    page["screens"]["watch"]["T1"] = {"col": 12, "row": 0, "colSpan": 6, "rowSpan": 4}
    page["screens"]["watch"]["gone"] = _at(0, 0)
    page["screens"]["iphone"]["T2"] = {"col": 0, "row": 0, "colSpan": 13, "rowSpan": 4}
    page["screens"]["iphone"]["M1"] = {"col": 0, "row": "1", "colSpan": 3, "rowSpan": 3}
    held = _library(page)["pages"][PAGE]
    # T1 lost its watch place but keeps the iPhone's; T2 the other way
    # round; the map and X1 are on no screen any more, so they are gone.
    assert held["screens"] == {"watch": {"T2": _at(0, 0)}, "iphone": {"T1": _at(0, 0, 3, 3)}}
    assert [t["id"] for t in held["items"]] == ["T1", "T2"]


def test_validate_reads_a_screens_with_no_map_as_none() -> None:
    page = _lights_page()
    page["screens"] = "both"
    held = _library(page)["pages"][PAGE]
    assert "screens" not in held
    assert [t["id"] for t in held["items"]] == ["T1", "T2", "M1"]


def test_a_library_from_before_the_version_reads_as_one() -> None:
    assert lib.validate_library({"pages": {}})["version"] == 1
    assert lib.validate_library({"version": 2})["version"] == 2
    assert lib.empty_library()["version"] == lib.LIBRARY_VERSION == 3


# ── each device's record ─────────────────────────────────────────────────


def test_the_watch_gets_its_screen_in_its_order_without_the_off_tiles() -> None:
    library = _library(_split_page())
    watch = _built(library, WATCH)
    assert "screens" not in watch
    assert _grid(watch) == [("T2", 0, 0, 6, 4), ("T1", 6, 0, 6, 4)], "row then column"


def test_the_iphone_gets_its_own_screen() -> None:
    library = _library(_split_page())
    phone = _built(library, PHONE)
    assert "screens" not in phone
    assert _grid(phone) == [("T1", 0, 0, 3, 3), ("T2", 3, 0, 3, 3), ("M1", 6, 0, 3, 3)]
    # The library read from the old file is untouched.
    assert library["pages"][PAGE]["screens"] == _split_page()["screens"]


def test_a_page_without_screens_reads_as_today_less_the_map_on_the_watch() -> None:
    library = _library(_lights_page())
    assert _built(library, WATCH)["items"] == _lights_page()["items"][:2]
    assert _built(library, PHONE) == _lights_page()


def test_stamping_leaves_out_a_field_a_tile_never_had_when_it_reads_the_same() -> None:
    page = {"id": PAGE, "items": [{"entityId": "light.a", "id": "T1"}]}
    page["screens"] = {"watch": {"T1": _at(0, 0)}, "iphone": {"T1": _at(0, 2, 3, 3)}}
    library = _library(page)
    assert _built(library, WATCH)["items"] == [{"entityId": "light.a", "id": "T1"}]
    assert _built(library, PHONE)["items"] == [
        {"colSpan": 3, "entityId": "light.a", "gridRow": 2, "id": "T1", "rowSpan": 3}
    ]


def test_a_tile_taller_than_twelve_rows_keeps_its_height() -> None:
    page = _split_page()
    page["screens"]["iphone"]["M1"] = _at(0, 3, 12, 20)
    assert _grid(_built(_library(page), PHONE))[2] == ("M1", 0, 3, 12, 20)


def test_each_device_draws_a_tile_with_no_id_from_its_own_fields() -> None:
    page = _split_page()
    page["items"].insert(1, {"colSpan": 6, "entityId": "light.old", "gridCol": 0, "gridRow": 8, "rowSpan": 4})
    page["items"].append({"colSpan": 12, "entityId": "map.old", "gridCol": 0, "gridRow": 9, "rowSpan": 4})
    library = _library(page)
    assert len(library["pages"][PAGE]["items"]) == 5, "validate keeps both"
    old = {
        owner: [t["entityId"] for t in _built(library, owner)["items"] if "id" not in t]
        for owner in (WATCH, PHONE)
    }
    assert old == {WATCH: ["light.old"], PHONE: ["light.old", "map.old"]}


# ── a save that still carries the key ────────────────────────────────────


def _save(library: dict, owner: str, page: dict) -> dict:
    return lib.map_back(
        library, owner, "pages", _pages_doc(page), device_kind=SCREEN[owner]
    ).library


def test_a_record_save_with_screens_is_the_page_of_the_saver_s_kind() -> None:
    library = _split(_library(_lights_page()))
    for owner in (WATCH, PHONE):
        after = _save(library, owner, _split_page())
        assert _held(after, owner) == lib.stamp_page(_split_page(), SCREEN[owner])
        other = PHONE if owner == WATCH else WATCH
        assert _held(after, other) == _held(library, other)
        assert all("screens" not in page for page in after["pages"].values())


def test_a_record_save_with_screens_of_the_wrong_shape_is_refused() -> None:
    library = _split(_library(_lights_page()))
    bad = _split_page()
    bad["screens"]["iphone"]["T1"] = {"col": 0, "row": -1, "colSpan": 3, "rowSpan": 3}
    with pytest.raises(lib.LibraryError) as err:
        _save(library, WATCH, bad)
    assert err.value.code == "invalid"


def test_a_panel_save_with_screens_takes_the_item_s_kind_of_them() -> None:
    library = _split(_library(_split_page()))
    content = _split_page()
    content["screens"]["iphone"] = {"T1": _at(0, 0, 12, 3), "M1": _at(0, 3, 12, 6)}
    item_id = lib.find_page(library, "iphone", PAGE)
    change = lib.replace_item(library, "pages", item_id, content, knows_kinds=True)
    assert _grid(change.library["pages"][item_id]) == [("T1", 0, 0, 12, 3), ("M1", 0, 3, 12, 6)]
    assert change.touched == {PHONE: ["pages"]}


def test_a_panel_save_of_the_wrong_shape_is_refused() -> None:
    library = _split(_library(_split_page()))
    for screens in (
        "both",
        {"watch": [], "iphone": {}},
        {"watch": {"T1": {"col": 0, "row": 0, "colSpan": 0, "rowSpan": 4}}, "iphone": {}},
        {"watch": {"T1": {"col": 1.5, "row": 0, "colSpan": 6, "rowSpan": 4}}, "iphone": {}},
        {"watch": {"T1": {"col": True, "row": 0, "colSpan": 6, "rowSpan": 4}}, "iphone": {}},
    ):
        content = {**_split_page(), "screens": screens}
        with pytest.raises(lib.LibraryError) as err:
            lib.replace_item(library, "pages", PAGE, content, knows_kinds=True)
        assert err.value.code == "invalid", screens


def test_a_new_page_with_screens_is_the_page_of_its_kind() -> None:
    page = {**_split_page(), "id": OTHER}
    page["screens"]["iphone"]["gone"] = _at(0, 0)
    for kind in ("watch", "iphone"):
        made = lib.create_item(lib.empty_library(), "pages", page, device_kind=kind)
        assert made.library["pages"][OTHER] == lib.stamp_page(page, kind)
        assert "screens" not in made.library["pages"][OTHER]


# ── a first record joins by its kind's form ──────────────────────────────


def _first(library: dict, owner: str, page: dict):
    return lib.map_back(
        library, owner, "pages", _pages_doc(page), fork_conflicts=True, device_kind=SCREEN[owner]
    )


def test_a_first_iphone_record_never_meets_the_watch_s_page() -> None:
    library = _split(_library(_split_page(), owners=(WATCH,)))
    sent = _built(_library(_split_page()), PHONE)
    sent["items"][0]["colSpan"] = 12
    result = _first(library, PHONE, sent)
    assert result.renamed == {}, "the id is free on an iPhone, so it keeps it"
    assert _held(result.library, PHONE) == sent
    assert result.library["pages"][PAGE] == library["pages"][PAGE]
    assert result.touched == {}


def test_a_first_watch_record_that_still_holds_the_map_joins_the_same_page() -> None:
    # A record written before the watch's copy left the map out.
    library = _split(_library(_lights_page(), owners=(WATCH_2,)))
    result = _first(library, WATCH, _lights_page())
    assert result.renamed == {}
    assert result.library["picks"][WATCH]["pages"] == [{"id": PAGE}]
    assert result.touched == {WATCH: ["pages"]}, "its own record now leaves the map out"


def test_a_first_record_that_differs_from_its_kind_s_page_is_another_page() -> None:
    library = _split(_library(_split_page(), owners=(WATCH_2,)))
    sent = _built(_library(_split_page()), WATCH)
    sent["items"][0]["colSpan"] = 12
    result = _first(library, WATCH, sent)
    assert PAGE in result.renamed["pages"], "a copy that differs gets its own id"


def test_the_first_library_of_a_watch_and_an_iphone_keeps_both_their_pages() -> None:
    phone = _lights_page()
    phone["name"] = "Lights on the phone"
    records = {PHONE: {"pages": _pages_doc(phone)}, WATCH: {"pages": _pages_doc(_lights_page())}}
    result = lib.migrate(records, [PHONE, WATCH], {}, SCREEN)
    assert result.renamed == {}, "one id, two kinds of device, so neither needs a new one"
    assert _held(result.library, PHONE)["name"] == "Lights on the phone"
    assert _held(result.library, WATCH)["name"] == "Lights"
    # The watch's record now leaves the map out; the iPhone's is as it was.
    assert result.changed == {WATCH: ["pages"]}
