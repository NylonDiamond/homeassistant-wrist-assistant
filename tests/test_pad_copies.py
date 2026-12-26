"""An iPad's page copied to an iPhone, and iPhone pages beside each other on an
iPad's page: the cases the panel runs too (``frontend/test/pad-copies.test.ts``),
so that the picture in its copy dialog is the page Home Assistant makes.

``frontend/test/fixtures-pages/copy/narrow.json``: places in 36 columns, and
the same in 12 (``pad_pages.narrow``). ``to_phone.json`` and ``join.json``:
whole pages. Write them again with
``WA_UPDATE_FIXTURES=1 pytest tests/test_pad_copies.py``.
"""

from __future__ import annotations

import json
import os
import random
from pathlib import Path
from typing import Any

import pytest
from test_library_ipad import WALL, _joinable, _made, pads
from test_library_page_kinds import _both, lib

_ROOT = Path(__file__).resolve().parents[1]
_FOLDER = _ROOT / "frontend" / "test" / "fixtures-pages" / "copy"
_FIXTURE = json.loads((_ROOT / "tests" / "fixtures" / "live_pages" / "pages.json").read_text())
_PAD_PAGES = {name: page["ipad"] for name, page in (*_FIXTURE["pages"].items(), *_FIXTURE["pad_pages"].items())}
_KEYS = ("gridCol", "gridRow", "colSpan", "rowSpan")
_G1 = "EEEEEEEE-0000-4000-8000-000000000001"
_IDS = [f"FFFFFFFF-0000-4000-8000-00000000000{n}" for n in "ABC"]

At = list[int]


def _written(name: str, cases: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The file's cases, written anew when asked to. It holds what this code
    makes, and nothing else."""
    file = _FOLDER / f"{name}.json"
    if os.environ.get("WA_UPDATE_FIXTURES") == "1":
        lines = ",\n".join(json.dumps(case, separators=(",", ":"), ensure_ascii=False) for case in cases)
        file.write_text(f"[\n{lines}\n]\n")
    held = json.loads(file.read_text())
    assert held == json.loads(json.dumps(cases))
    return held


def _overlaps(places: list[At]) -> bool:
    cells = [(c, r) for col, row, cols, rows in places for c in range(col, col + cols) for r in range(row, row + rows)]
    return len(cells) != len(set(cells))


def _rolled(roll: random.Random, left: int = 0, width: int = 36, depth: int = 0) -> list[At]:
    """A page as somebody may have made it: columns beside each other, a wide
    part over them, a header now and then, tiles that reach where they like."""
    out: list[At] = []
    top = 0
    for _ in range(roll.randint(1, 3 if depth else 4)):
        kind = roll.random()
        if width > 12 and kind < 0.55:
            ways = {36: [(12, 12, 12), (24, 12), (12, 24), (18, 18)], 24: [(12, 12)]}.get(width)
            if ways:
                deep = 0
                at = left
                for wide in roll.choice(ways):
                    part = _rolled(roll, at, wide, depth + 1)
                    out += [[col, row + top, cols, rows] for col, row, cols, rows in part]
                    deep = max([deep, *(row + rows for _, row, _, rows in part)])
                    at += wide
                top += deep
                continue
        high = roll.choice([1, 2, 3, 4, 5, 7, 11])
        across = roll.choice([one for one in (1, 1, 2, 3, 4, 6) if width % one == 0])
        for n in range(across):
            if roll.random() < 0.9:
                out.append([left + n * width // across, top, width // across, high])
        top += high + (roll.randint(1, 2) if roll.random() < 0.15 else 0)
    return out


def _narrowed(places: list[At]) -> list[At]:
    given = [dict(zip(("col", "row", "colSpan", "rowSpan"), at, strict=True)) for at in places]
    return [[one[key] for key in ("col", "row", "colSpan", "rowSpan")] for one in pads.narrow(given)]


def test_the_places_the_panel_makes_too() -> None:
    roll = random.Random(20261225)
    pages = {
        **{name: [[tile[key] for key in _KEYS] for tile in page["items"]] for name, page in _PAD_PAGES.items()},
        "an empty page": [],
        "one wide tile": [[0, 0, 36, 10]],
        "two columns of 18": [[0, 0, 9, 8], [9, 0, 9, 8], [18, 0, 6, 5], [24, 0, 12, 5]],
        "a tile over every cut": [[0, 0, 12, 4], [6, 4, 24, 6], [30, 0, 6, 10]],
        "not in reading order": [[24, 0, 12, 4], [0, 4, 12, 4], [12, 0, 12, 8], [0, 0, 12, 4]],
        **{f"rolled {n}": _rolled(roll) for n in range(80)},
    }
    cases = [{"name": name, "tiles": places, "expected": _narrowed(places)} for name, places in pages.items()]
    for case in _written("narrow", cases):
        assert not _overlaps(case["expected"]), case["name"]
        assert all(0 <= col and col + cols <= 12 and cols >= 1 and rows >= 1 for col, _, cols, rows in case["expected"])


def test_an_ipads_page_on_an_iphone_is_the_panels_picture() -> None:
    cases = []
    for name, page in _PAD_PAGES.items():
        made = lib.copy_to_kind(_made(_both(), {**page, "id": WALL}), WALL, "iphone")
        copied = made.library["pages"][made.id]
        assert not {"columns", "fitToScreen", "tileGap"} & copied.keys()
        cases.append({
            "page": name,
            "expected": [[tile["entityId"].split(".")[0], *(tile[key] for key in _KEYS)] for tile in copied["items"]],
        })
    _written("to_phone", cases)


def _head(n: int, row: int) -> dict[str, Any]:
    return {
        "id": f"T{n}", "entityId": f"live.{_G1}", "gridCol": 0, "gridRow": row, "colSpan": 12, "rowSpan": 1,
        "tileControl": "live", "live": {"face": "head"},
    }


def _tile(n: int, entity_id: str, *at: int, **more: Any) -> dict[str, Any]:
    return {"id": f"T{n}", "entityId": entity_id, **dict(zip(_KEYS, at, strict=True)), **more}


def _joins() -> dict[str, dict[str, Any]]:
    def page(name: str, *items: dict[str, Any], **more: Any) -> dict[str, Any]:
        return {"name": name, "items": list(items), **more}

    two = lambda name, color, **more: page(
        name, _tile(1, "light.a", 0, 0, 6, 4, groupId=_G1), _tile(2, "light.b", 6, 0, 6, 4),
        styles={"kinds": {"light": {"color": color}}}, groups=[{"id": _G1, "name": name}], **more,
    )
    # A pick says whether a page is hidden, the library's page does not.
    ready = lambda name: {key: value for key, value in _FIXTURE["pages"][name]["iphone"].items() if key not in ("id", "isHidden")}
    return {
        "two pages with looks and one group id": {"pages": [two("One", "#111111"), two("Two", "#222222")]},
        "three, of which each has a style": {"pages": [
            page("One", _tile(1, "light.a", 0, 0, 12, 4), dress="paper", backgroundColor="#111111"),
            page("Two", _tile(1, "light.b", 0, 0, 12, 4), _tile(2, "light.c", 0, 4, 12, 4, dress="neon"), _head(3, 8), dress="neon"),
            page("Three", _tile(1, "light.d", 0, 0, 12, 4), {"id": "T2", "entityId": "divider.x", "gridCol": 0, "gridRow": 4, "colSpan": 12, "rowSpan": 1}),
        ]},
        "the first has no style": {"pages": [page("One", _tile(1, "light.a", 0, 0, 12, 4)), page("Two", _tile(1, "light.b", 0, 0, 12, 4), dress="ink")]},
        "a name of its own": {"name": "Downstairs", "pages": [
            page("Home", _tile(1, "light.a", 0, 0, 4, 3), _tile(2, "light.b", 4, 0, 4, 3), _tile(3, "light.c", 8, 0, 4, 3), tileGap="medium", watchFitToScreen=True),
            page("Home", _tile(1, "light.d", 0, 0, 7, 3), _tile(2, "light.e", 7, 0, 5, 3)),
        ]},
        "headings two rows high get one, but not beside a tile": {"pages": [
            page("One", _tile(1, "light.a", 0, 0, 12, 3), {**_head(2, 3), "rowSpan": 2}, _tile(3, "light.b", 0, 5, 6, 3), _tile(4, "light.c", 6, 5, 6, 3)),
            page(
                "Two", _tile(1, "divider.x", 0, 0, 12, 2), _tile(2, "light.d", 0, 2, 12, 3),
                _tile(3, "divider.y", 0, 5, 6, 2), _tile(4, "light.e", 6, 5, 6, 2), _tile(5, "light.f", 0, 7, 12, 3),
            ),
        ]},
        "ready-made": {"pages": [ready("home"), ready("security"), ready("energy")]},
        "ready-made, two": {"pages": [ready("kitchen"), ready("bedroom")]},
    }


def _plain(page: dict[str, Any]) -> dict[str, Any]:
    """A page without what is made anew each time: ids, but for which tiles are
    of one group."""
    groups = [group["id"] for group in page.get("groups") or []]
    tiles = []
    for tile in page["items"]:
        kind, _dot, _own = tile["entityId"].partition(".")
        held = {key: value for key, value in tile.items() if key != "id"}
        if kind in ("live", "divider"):
            held["entityId"] = kind
        if "groupId" in held:
            held["groupId"] = groups.index(held["groupId"])
        tiles.append(held)
    groups = [{key: value for key, value in group.items() if key != "id"} for group in page.get("groups") or []]
    return {**{key: value for key, value in page.items() if key != "id"}, "groups": groups, "items": tiles}


def test_a_joined_page_is_the_panels_picture() -> None:
    cases = []
    for name, join in _joins().items():
        library = _joinable(*({**page, "id": item} for item, page in zip(_IDS, join["pages"])))
        made = lib.join_pages(library, _IDS[: len(join["pages"])], join.get("name"))
        page = made.library["pages"][made.id]
        assert not _overlaps([[tile[key] for key in _KEYS] for tile in page["items"]])
        cases.append({"name": name, **({"called": join["name"]} if "name" in join else {}), "pages": join["pages"], "expected": _plain(page), "left_out": len(made.left_out)})
    _written("join", cases)


@pytest.mark.parametrize("seed", range(4))
def test_no_tile_of_any_page_lies_on_another(seed: int) -> None:
    roll = random.Random(seed)
    for _ in range(500):
        places = _rolled(roll)
        made = _narrowed(places)
        assert not _overlaps(made), places
        assert all(0 <= col and col + cols <= 12 for col, _, cols, _ in made)
