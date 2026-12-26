"""An iPhone page made to fill an iPad (``pad_fill.py``): the cases the panel
runs too (``frontend/test/fixtures-pages/copy/pad.json``, whose README says
the rule), and what holds for any page.

The seeds of the cases are here, the ready-made iPhone pages of
``pages.json`` among them. Write the file again with
``WA_UPDATE_FIXTURES=1 pytest tests/test_pad_fill.py``, read the difference,
then change ``pad-fill.ts`` until ``pad-fill.test.ts`` holds.
"""

from __future__ import annotations

import json
import os
import random
import types
from pathlib import Path
from typing import Any

import pytest
import test_home_map_page_add as base

_ROOT = Path(__file__).resolve().parents[1]
_FILE = _ROOT / "frontend" / "test" / "fixtures-pages" / "copy" / "pad.json"
_FIXTURE = json.loads((_ROOT / "tests" / "fixtures" / "live_pages" / "pages.json").read_text())
_PHONE_PAGES = {
    **{name: page["iphone"] for name, page in _FIXTURE["pages"].items()},
    **{f"room {name}": page["iphone"] for name, page in _FIXTURE["rooms"].items()},
}


@pytest.fixture(scope="module")
def lib():
    with base._loaded():
        yield types.SimpleNamespace(pad=base._load("pad_fill"), tiles=__import__("sys").modules[f"{base._PKG}.live_tiles"])


def _face(lib, tile: dict[str, Any]) -> str | None:
    """As ``pad_fill`` reads it, with the entity's class for the one that has it."""
    if tile.get("tileControl") == "live" and "face" not in tile.get("live", {}) and tile["entityId"] in _FIXTURE["states"]:
        return lib.tiles.first_face({"id": tile["entityId"], **_FIXTURE["states"][tile["entityId"]]})
    return lib.pad.face_of(tile)


def _line(tile: dict[str, Any], face: str | None) -> dict[str, Any]:
    at = [tile["gridCol"], tile["gridRow"], tile["colSpan"], tile["rowSpan"]]
    return {"at": at, **({"face": face} if face else {})}


def _rolled(roll: random.Random) -> list[dict[str, Any]]:
    """A page as somebody may have made it: rows, headings, holes, a column
    beside a tall tile, and now and then tiles that lie on each other."""
    out: list[dict[str, Any]] = []
    top = 0
    for _ in range(roll.randint(1, 14)):
        kind = roll.random()
        high = roll.randint(1, 10)
        if kind < 0.2:
            out.append({"at": [0, top, 12, 1], "face": "head"})
            top += 1
            continue
        if kind < 0.35:
            out.append({"at": [0, top, 6, 2 * high], "face": "todo"})
            out += [{"at": [6, top + n * high, 6, high], "face": "light"} for n in range(2)]
            top += 2 * high
            continue
        across = roll.choice([1, 2, 3, 4, 6])
        cols = 12 // across
        face = roll.choice([None, "light", "camera", "map", "player", "scenes", "climate", "alarm", "timer", "cabin", "room"])
        for place in range(across):
            if roll.random() < 0.9:
                out.append({"at": [place * cols, top, cols, high], **({"face": face} if face else {})})
        top += high + (roll.randint(1, 3) if roll.random() < 0.1 else 0)
    return out


def _seeds(lib) -> list[dict[str, Any]]:
    pages = {name: [_line(tile, _face(lib, tile)) for tile in page["items"]] for name, page in _PHONE_PAGES.items()}
    head = {"at": [0, 0, 12, 1], "face": "head"}
    made: dict[str, list[dict[str, Any]]] = {
        **pages,
        "an empty page": [],
        "one tile": [{"at": [0, 0, 12, 8], "face": "weather"}],
        "one line": [{"at": [0, 0, 12, 2], "face": "player"}],
        "a map alone": [{"at": [0, 0, 12, 7], "face": "map"}],
        "a heading alone": [head],
        "a heading with nothing under it": [{"at": [0, 0, 12, 4]}, {"at": [0, 4, 12, 1], "face": "head"}],
        "two headings in a row": [head, {"at": [0, 1, 12, 1], "face": "head"}, {"at": [0, 2, 12, 4]}, {"at": [0, 6, 12, 4]}],
        "one heading over the whole page": [head, *({"at": [0, 1 + 4 * n, 12, 4], "face": "room"} for n in range(5))],
        "tiles three wide": [{"at": [3 * n, 4 * row, 3, 4], "face": "light"} for row in range(3) for n in range(4)],
        "holes": [{"at": [0, 3, 6, 4]}, {"at": [6, 12, 6, 4]}, {"at": [0, 20, 4, 3]}],
        "a tile past the last column": [{"at": [10, 0, 8, 4]}, {"at": [0, 4, 20, 4]}],
        "tiles that lie on each other": [{"at": [0, 0, 6, 4]}, {"at": [3, 2, 6, 4]}, {"at": [0, 6, 12, 5]}],
        "not in reading order": [{"at": [0, 9, 12, 4]}, {"at": [6, 0, 6, 9]}, {"at": [0, 0, 6, 9]}],
        "a long page": [{"at": [6 * (n % 2), 4 * (n // 2), 6, 4], "face": "light"} for n in range(60)],
        "one large thing and two lines": [{"at": [0, 0, 12, 8], "face": "timer"}, {"at": [0, 8, 12, 2]}, {"at": [0, 10, 12, 2]}],
        "one large thing and four doors": [{"at": [0, 0, 12, 8], "face": "weather"}, *({"at": [3 * n, 8, 3, 4], "face": "lightcrack"} for n in range(4))],
        # Where Python adds up fractions of rows more exactly than JavaScript,
        # a page came out a row different (``_grown``).
        "heights on the edge between two": [
            {"at": at, **({"face": face} if face else {})}
            for at, face in (
                ([0, 1, 12, 8], None), ([7, 11, 5, 8], "scenes"), ([0, 21, 6, 5], None), ([1, 12, 6, 1], "head"), ([0, 27, 12, 2], None),
                ([2, 30, 3, 2], "timer"), ([0, 10, 12, 1], "climate"), ([6, 19, 6, 4], "timer"), ([6, 29, 5, 2], None), ([1, 16, 6, 3], None),
            )
        ],
        "low tiles that jump": [
            {"at": [0, 2 * n, 12, 2], "face": face} for n, face in enumerate(["player", "scenes", "cabin", "climate", "alarm", "timer"])
        ],
    }
    cases = [{"name": name, "do": "fill", "columns": 36, "rows": 21, "tiles": tiles} for name, tiles in made.items()]
    cases += [{**case, "name": f"{case['name']}, held upright", "columns": 24, "rows": 32} for case in cases if case["name"] in ("home", "lights", "holes", "one tile")]
    cases += [
        {"name": f"{name}, only shared", "do": "share", "columns": 36, "tiles": made[name]}
        for name in ("now", "home", "shades", "an empty page", "one tile", "a long page")
    ]
    roll = random.Random(20261225)
    return [*cases, *({"name": f"rolled {n}", "do": "fill", "columns": 36, "rows": 21, "tiles": _rolled(roll)} for n in range(60))]


def _run(lib, case: dict[str, Any]) -> list[list[int]]:
    tiles = [
        {**dict(zip(("col", "row", "colSpan", "rowSpan"), tile["at"])), **({"face": tile["face"]} if "face" in tile else {})}
        for tile in case["tiles"]
    ]
    places = lib.pad.fill(tiles, case["columns"], case["rows"]) if case["do"] == "fill" else lib.pad.share(tiles, case["columns"])
    return [[place[key] for key in ("col", "row", "colSpan", "rowSpan")] for place in places]


def test_the_cases_the_panel_runs_too(lib) -> None:
    if os.environ.get("WA_UPDATE_FIXTURES") == "1":
        cases = [{**case, "expected": _run(lib, case)} for case in _seeds(lib)]
        lines = ",\n".join(json.dumps(case, separators=(",", ":")) for case in cases)
        _FILE.write_text(f"[\n{lines}\n]\n")
    held = json.loads(_FILE.read_text())
    assert [{key: value for key, value in case.items() if key != "expected"} for case in held] == _seeds(lib)
    assert {case["name"]: _run(lib, case) for case in held} == {case["name"]: case["expected"] for case in held}


def _cells(at: list[int]) -> set[tuple[int, int]]:
    col, row, cols, rows = at
    return {(c, r) for c in range(col, col + cols) for r in range(row, row + rows)}


def _overlaps(places: list[list[int]]) -> bool:
    return sum(len(_cells(at)) for at in places) != len(set().union(*map(_cells, places)))


def test_what_holds_for_any_page(lib) -> None:
    roll = random.Random(7)
    for turn in range(400):
        tiles = _rolled(roll)
        if turn % 5 == 0:
            roll.shuffle(tiles)
        for do, columns, rows in (("fill", 36, 21), ("fill", 24, 32), ("share", 36, 21)):
            case = {"tiles": tiles, "do": do, "columns": columns, "rows": rows}
            made = _run(lib, case)
            assert len(made) == len(tiles)
            assert not _overlaps(made), tiles
            for tile, (col, row, cols, high) in zip(tiles, made):
                assert 0 <= col and col + cols <= columns and row >= 0
                # Never smaller, so whatever it shows still fits.
                assert cols >= tile["at"][2] and high >= tile["at"][3]
                if tile.get("face") == "head" and tile["at"][2] == 12:
                    assert high == 1, "a heading is one line"
                if do == "share":
                    assert [cols, high] == tile["at"][2:]
            # A heading is never the last thing of a column when something came after it.
            order = sorted(range(len(tiles)), key=lambda at: (tiles[at]["at"][1], tiles[at]["at"][0]))
            for at, after in zip(order, order[1:]):
                if tiles[at].get("face") == "head":
                    assert made[after][0] // 12 == made[at][0] // 12 or made[after][0] // 18 == made[at][0] // 18
                    assert made[after][1] == made[at][1] + 1


def test_every_ready_made_page_fills_the_screen_and_no_tile_is_stretched(lib) -> None:
    low = {}
    for name, page in _PHONE_PAGES.items():
        tiles = [_line(tile, _face(lib, tile)) for tile in page["items"]]
        made = _run(lib, {"tiles": tiles, "do": "fill", "columns": 36, "rows": 21})
        for tile, place in zip(tiles, made):
            assert place[3] <= tile["at"][3] * (3 if tile.get("face") in ("map", "camera") else 2.75) + 0.5, (name, tile, place)
        if name in ("now", "room office"):
            # Shared without growing, and a room of four things.
            continue
        assert max(row + rows for _, row, _, rows in made) == 21, name
        full = sum(len(_cells(at)) for at in made) / (36 * 21)
        if full < 0.92:
            low[name] = round(full, 2)
    assert low == {}


def test_the_stored_tiles_of_a_page(lib) -> None:
    items = [
        {"id": "B", "entityId": "media_player.tv", "tileControl": "player", "gridCol": 0, "gridRow": 9, "colSpan": 12, "rowSpan": 2},
        {"id": "H", "entityId": "divider.a", "gridCol": 0, "gridRow": 0, "colSpan": 12, "rowSpan": 1},
        {"id": "A", "entityId": "light.a", "gridCol": 0, "gridRow": 1, "colSpan": 12, "rowSpan": 8, "live": {"face": "x"}},
        {"id": "C", "entityId": "sensor.odd", "gridCol": None, "gridRow": 12.0, "colSpan": True},
    ]
    before = json.dumps(items)
    made = lib.pad.pad_items(items)
    assert json.dumps(items) == before, "the page it came from stays as it is"
    assert {tile["id"] for tile in made} == {"A", "B", "C", "H"}
    assert next(tile for tile in made if tile["id"] == "H")["rowSpan"] == 1
    assert made == sorted(made, key=lambda tile: (tile["gridRow"], tile["gridCol"]))
    assert {(tile["colSpan"], tile["rowSpan"]) for tile in lib.pad.pad_items(items[:3], grow=False)} == {(12, 2), (12, 1), (12, 8)}
    assert lib.pad.pad_items([]) == []
