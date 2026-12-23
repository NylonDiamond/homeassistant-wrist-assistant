"""Pure tests for one edit of a page (``page_edit.py``, ``page_keys.py``).

The shared cases of ``frontend/test/fixtures-pages/edits``, which any language
can read, the shared tables in step with the panel's, what an edit is refused
for, and random edits.
"""

from __future__ import annotations

import copy
import importlib.util
import json
import random
import sys
import types
from pathlib import Path

import pytest

_ROOT = Path(__file__).resolve().parents[1]
_DIR = _ROOT / "custom_components" / "wrist_assistant"
_PANEL = _ROOT / "frontend" / "src" / "watch-pages"
_CASES = sorted((_ROOT / "frontend" / "test" / "fixtures-pages" / "edits").glob("*.json"))
_PKG = "wa_page_edit_under_test"

_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package


def _load(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


ps = _load("page_styles")
pk = _load("page_keys")
pe = _load("page_edit")

T1 = "6F1C2D0E-0000-4000-8000-000000000101"
T2 = "6F1C2D0E-0000-4000-8000-000000000102"
T3 = "6F1C2D0E-0000-4000-8000-000000000103"


def _place(col: int, row: int, cols: int = 6, rows: int = 4) -> dict:
    return {"gridCol": col, "gridRow": row, "colSpan": cols, "rowSpan": rows}


def _tile(tile_id: str, entity_id: str = "light.sofa", col: int = 0, row: int = 0, **keys) -> dict:
    return {"id": tile_id, "entityId": entity_id, **_place(col, row), **keys}


def _changed(base: dict, page: dict) -> set[str]:
    before = {tile["id"]: tile for tile in base["items"]}
    return {t["id"].upper() for t in page["items"] if before.get(t["id"]) != t}


# ── the shared files ─────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("ours", "panels"),
    [("page_list_units.json", "page-list-units.json"), ("page_keys.json", "page-keys.json")],
)
def test_the_tables_are_the_panels_byte_for_byte(ours: str, panels: str) -> None:
    assert (_DIR / ours).read_bytes() == (_PANEL / panels).read_bytes(), (
        f"custom_components/wrist_assistant/{ours} differs from "
        f"frontend/src/watch-pages/{panels}; copy the panel's over it"
    )


def test_every_key_of_a_unit_is_a_tile_key() -> None:
    for keys, along in pe._UNITS:
        assert {*keys, *along} <= set(pk.TILE_KEYS)
    alone = [key for keys, _along in pe._UNITS for key in keys]
    assert len(alone) == len(set(alone))


def test_there_are_enough_cases() -> None:
    names = [json.loads(path.read_text(encoding="utf-8"))["name"] for path in _CASES]
    assert len(names) >= 20 and len(names) == len(set(names))


@pytest.mark.parametrize("path", _CASES, ids=lambda path: path.stem)
def test_shared_case(path: Path) -> None:
    case = json.loads(path.read_text(encoding="utf-8"))
    given = copy.deepcopy(case)
    changed = _changed(case["base"], case["page"]) if "base" in case else set()
    # A new tile is given the keys the apps need when it is read, which the
    # cases leave out: they are about the merge.
    edit = pe.read_edit(case["edit"])
    edit = pe.PageEdit(edit.page, edit.styles, edit.tiles, tuple(case["edit"].get("add", [])), edit.remove)
    result = pe.apply_edit(case["page"], edit, changed)
    assert {
        "page": result.page,
        "clashes": result.clashes,
        "gone": result.gone,
        "kept": result.kept,
    } == case["expected"]
    assert case == given, "what was given was changed"


# ── the merge ────────────────────────────────────────────────────────────


def _apply(page: dict, body: dict, changed=()) -> object:
    return pe.apply_edit(page, pe.read_edit(body), {tile_id.upper() for tile_id in changed})


def test_the_keys_stay_in_the_phones_sorted_order() -> None:
    page = {"id": "P", "items": [_tile(T1)], "name": "Home"}
    page["items"][0] = dict(sorted(page["items"][0].items()))
    result = _apply(
        page,
        {
            "page": {"set": {"backgroundColor": "#000000", "switcherIcon": "tv"}},
            "styles": {"set": {"page": {"color": "#ffffff"}}},
            "tiles": [{"id": T1, "set": {"color": "#ffffff", "icon": "lamp"}, "own": ["icon", "color"]}],
            "add": [_tile(T2, col=6)],
        },
    )
    assert list(result.page) == sorted(result.page)
    for tile in result.page["items"]:
        assert list(tile) == sorted(tile)


def test_a_new_tile_gets_every_key_the_apps_need_and_no_null() -> None:
    result = _apply({"id": "P", "items": []}, {"add": [_tile(T1, icon=None, showLabel=False)]})
    tile = result.page["items"][0]
    assert set(pk.REQUIRED_TILE_DEFAULTS) <= set(tile) and "icon" not in tile
    assert tile["showLabel"] is False and result.touched == {T1}


def test_half_a_place_keeps_the_other_half_as_the_editor_saw_it() -> None:
    page = {"id": "P", "items": [_tile(T1, col=6, row=8)]}
    result = _apply(page, {"tiles": [{"id": T1, "set": {"gridRow": 4}, "was": _place(0, 0)}]})
    assert {key: result.page["items"][0][key] for key in pe.PLACE_KEYS} == _place(0, 4)
    assert result.clashes[0]["theirs"] == _place(6, 8)


def test_a_page_without_tiles_takes_its_first() -> None:
    result = _apply({"id": "P", "name": "Den"}, {"add": [_tile(T1)]})
    assert [tile["id"] for tile in result.page["items"]] == [T1]


def test_random_edits_of_two_people() -> None:
    """Whoever saves last gets all of its keys and places. No other tile lies
    under one it placed, and with no clash the order of the two is no matter
    for the keys."""
    rng = random.Random(7)
    keys = {"color": ["#111111", "#222222", None], "icon": ["lamp", "tv", None], "customLabel": ["A", "B"]}
    ids = [f"6F1C2D0E-0000-4000-8000-0000000002{n:02d}" for n in range(8)]

    def random_edit(page: dict) -> dict:
        tiles = []
        for tile in rng.sample(page["items"], rng.randint(1, len(page["items"]))):
            change = {key: rng.choice(values) for key, values in keys.items() if rng.random() < 0.5}
            if rng.random() < 0.5:
                change |= _place(rng.choice([0, 3, 6]), rng.randint(0, 12))
            # An editor sends what it changed, never a value as it was.
            change = {key: value for key, value in change.items() if value != tile.get(key)}
            tiles.append({"id": tile["id"], "set": change, "was": {key: tile.get(key) for key in change}})
        return {"tiles": tiles}

    def by_id(page: dict) -> dict[str, dict]:
        return {tile["id"]: tile for tile in page["items"]}

    clashed = 0
    for _round in range(400):
        page = {
            "id": "P",
            "items": [
                _tile(tile_id, col=6 * (n % 2), row=4 * (n // 2))
                for n, tile_id in enumerate(ids[: rng.randint(1, 6)])
            ],
        }
        mine, theirs = random_edit(page), random_edit(page)
        first = _apply(page, mine)
        assert not first.clashes
        both = _apply(first.page, theirs)
        before, after = by_id(first.page), by_id(both.page)
        assert list(before) == list(after)
        placed = set()
        for change in theirs["tiles"]:
            tile_id, new = change["id"], change["set"]
            place = {key: new[key] for key in pe.PLACE_KEYS if key in new}
            if place and any(before[tile_id][key] != place[key] for key in place):
                placed.add(tile_id)
                assert {key: after[tile_id][key] for key in place} == place
            assert all(after[tile_id].get(key) == new[key] for key in keys if key in new)
        for tile_id in placed:
            for other in set(after) - placed:
                assert not pe._place(after[tile_id]).overlaps(pe._place(after[other]))
        clashed += bool(both.clashes)
        if not both.clashes:
            other_way = by_id(_apply(_apply(page, theirs).page, mine).page)
            for tile_id, tile in after.items():
                assert all(tile.get(key) == other_way[tile_id].get(key) for key in keys)
    assert 50 < clashed < 350


# ── what an edit is refused for ──────────────────────────────────────────


def _set(**keys) -> dict:
    return {"tiles": [{"id": T1, "set": keys, "was": {}}]}


@pytest.mark.parametrize(
    ("body", "words"),
    [
        *(({"page": {"set": {key: None}}}, key) for key in sorted(pe.RESERVED_PAGE_KEYS)),
        ({"page": {"set": {"name": None}}}, "name"),
        ({"page": {"set": {"name": 4}}}, "name is not text"),
        ({"page": {"set": {"backgroundImageFit": "huge"}}}, "one of its choices"),
        ({"page": {"set": {}, "sett": {}}}, "sett"),
        ({"page": []}, "page must be an object"),
        ({"tiles": {}}, "tiles must be a list"),
        ({"tiles": [{"set": {}}]}, "id"),
        (_set(id=T2), "id"),
        (_set(own=["color"]), "own"),
        (_set(entityId=None), "entityId"),
        ({"tiles": [{"id": T1, "set": {"showLabel": None}, "was": {"showLabel": True}}]}, "showLabel"),
        (_set(color="blurple"), "color is not a color"),
        (_set(showLabel=1), "showLabel is not true or false"),
        (_set(colSpan=2.5), "colSpan is not a whole number"),
        (_set(colSpan=2**31), "out of range"),
        (_set(cameraRowWeights=[1, "2"]), "cameraRowWeights"),
        (_set(holdSlideActions=["sideways", "toggle"]), "direction"),
        (_set(holdSlideActions=["up"]), "directions and values"),
        (_set(musicHubGroupPresets=[{"id": T2, "name": "All"}]), "speakerIds"),
        ({"tiles": [{"id": T1, "own": ["entityId"]}]}, "own"),
        ({"tiles": [{"id": T1, "own": ["color"], "follow": ["color"]}]}, "color"),
        ({"tiles": [{"id": T1}], "remove": [{"id": T1.lower()}]}, "twice"),
        ({"add": [{"id": "x", "entityId": "light.a"}]}, "UUID"),
        ({"add": [{"id": T1}]}, "entityId"),
        ({"add": [{"id": T1, "entityId": "light.a", "gridCol": "0"}]}, "gridCol"),
        ({"remove": [{"id": ""}]}, "id"),
        ({"styles": {"set": {"page": {"color": 1}}}}, "color"),
        ({"styles": {"set": {"page": {"color": None}}, "clear": {"page": ["color"]}}}, "color"),
        ({"styles": {"set": {"color": "#ffffff"}}}, "color"),
        ({"add": [_tile(T1)] * (pe.MAX_TILES + 1)}, "more than"),
    ],
)
def test_refused(body: dict, words: str) -> None:
    with pytest.raises(pe.EditError, match=words):
        pe.read_edit(body)


def test_taken_as_they_are() -> None:
    """A key a newer app knows, a loose choice, a key that was not there and
    is sent as null inside its unit, and the parts of the request that are no
    edit."""
    edit = pe.read_edit(
        {
            "page_id": "P",
            "edit_id": "E",
            "base_revision": 3,
            "tiles": [
                {
                    "id": T1,
                    "set": {"newKey": {"a": 1}, "holdSlideActions": ["up", "a_new_action"], "gridCol": None},
                    "was": {"gridCol": None},
                }
            ],
        }
    )
    page = {"id": "P", "items": [{"id": T1, "entityId": "light.a"}]}
    tile = pe.apply_edit(page, edit).page["items"][0]
    assert tile["newKey"] == {"a": 1} and tile["gridCol"] == 0


def test_the_shared_pages_hold_only_values_the_apps_read() -> None:
    """The check against pages the apps wrote: it must not refuse them."""
    count = 0
    for path in sorted((_ROOT / "frontend" / "test" / "fixtures-pages").glob("0*.json")):
        document = json.loads(path.read_text(encoding="utf-8"))
        for page in document.get("pages", []):
            assert pk.values_fault(pk.PAGE_KEYS, page) is None, path.name
            for tile in page.get("items", []):
                assert pk.values_fault(pk.TILE_KEYS, tile) is None, path.name
                count += 1
    assert count > 50
