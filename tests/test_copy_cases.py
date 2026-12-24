"""Where the tiles go when a page is copied to the other kind of device
(``library._laid_out``): the cases the panel runs too, in
``frontend/test/fixtures-pages/copy``, whose README says the rule, and the
ready-made pages, which have no holes on the other device either.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from test_library_page_kinds import HOME, _one, lib

_ROOT = Path(__file__).resolve().parents[1]
_CASES = [
    case
    for name in ("cases", "many")
    for case in json.loads((_ROOT / "frontend" / "test" / "fixtures-pages" / "copy" / f"{name}.json").read_text())
]
_PAGES = json.loads((_ROOT / "tests" / "fixtures" / "live_pages" / "pages.json").read_text())["pages"]


def _copied(items: list[dict], source: str, target: str) -> list[dict]:
    made = lib.copy_to_kind(_one(source, *items), HOME, target, keep_page_id=True)
    return made.library["pages"][made.id]["items"]


def _place(tile: dict) -> list[int]:
    return [tile[key] for key in ("gridCol", "gridRow", "colSpan", "rowSpan")]


@pytest.mark.parametrize("case", _CASES, ids=[case["name"] for case in _CASES])
def test_a_page_for_the_other_kind(case: dict) -> None:
    items = []
    for held in case["tiles"]:
        col, row, cols, rows = held["at"]
        tile = {key: value for key, value in held.items() if key != "at"}
        items.append({**tile, "gridCol": col, "gridRow": row, "colSpan": cols, "rowSpan": rows})
    source = "iphone" if case["to"] == "watch" else "watch"
    assert {tile["id"]: _place(tile) for tile in _copied(items, source, case["to"])} == case["expected"]


@pytest.mark.parametrize("name", list(_PAGES))
@pytest.mark.parametrize(("source", "target"), [("iphone", "watch"), ("watch", "iphone")])
def test_a_ready_made_page_has_no_holes_there(name: str, source: str, target: str) -> None:
    tiles = _copied(_PAGES[name][source]["items"], source, target)
    cells = [
        (col + c, row + r) for col, row, cols, rows in map(_place, tiles) for c in range(cols) for r in range(rows)
    ]
    assert len(set(cells)) == len(cells) == 12 * (max(row for _col, row in cells) + 1)
