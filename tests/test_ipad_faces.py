"""Every face there is on an iPad page: an iPad draws an iPhone's faces at an
iPhone's sizes (``live_tiles.size_kind``), so a face added later needs nothing
of its own for it. A copy to an iPad and from one keeps each big enough. The
panel has the same test in ``frontend/test/pad-faces.test.ts``.
"""

from __future__ import annotations

import sys
from itertools import combinations

import pytest
import test_library_ipad  # noqa: F401 (loads what an iPad page needs)
from test_library_page_kinds import _PKG, HOME, _load, _one, lib

live_tiles = sys.modules[f"{_PKG}.live_tiles"]
_load("pad_fill")
_load("page_keys")
new_tile = _load("new_tile")

_COLUMNS = {"ipad": 36, "iphone": 12, "watch": 12}


def _tile(face: str, kind: str, n: int) -> dict:
    fits = [fit for fit in live_tiles.FACES[face]["fits"] if fit.get("domains")]
    entity = f"{fits[0]['domains'][0]}.thing_{n}" if fits else f"live.{n}"
    tile = {"id": f"t{n}", "entityId": entity, "gridCol": 0, "live": {"face": face}}
    return new_tile._live_sized(tile, face, kind)


@pytest.mark.parametrize(
    ("source", "target"), [("iphone", "ipad"), ("watch", "ipad"), ("ipad", "iphone"), ("ipad", "watch")]
)
def test_a_copy_keeps_every_face_big_enough(source: str, target: str) -> None:
    small = []
    for face in live_tiles.FACES:
        first, second = _tile(face, source, 1), _tile(face, source, 2)
        first["gridRow"], second["gridRow"] = 0, first["rowSpan"]
        made = lib.copy_to_kind(_one(source, first, second), HOME, target)
        page = made.library["pages"][made.id]
        assert page.get("columns", 12) == _COLUMNS[target]
        items = page["items"]
        assert len(items) == 2, f"{face} was left out"
        for item in items:
            if (
                not live_tiles.size_fits(face, target, item["colSpan"], item["rowSpan"])
                or item["gridCol"] + item["colSpan"] > _COLUMNS[target]
            ):
                small.append((face, item["colSpan"], item["rowSpan"]))
        if any(lib._overlap(*_places(two)) for two in combinations(items, 2)):
            small.append((face, "overlap", ""))
    assert small == []


def _places(tiles) -> list[dict]:
    return [
        {"col": t["gridCol"], "row": t["gridRow"], "colSpan": t["colSpan"], "rowSpan": t["rowSpan"]} for t in tiles
    ]


def test_a_new_tile_on_an_ipad_page_has_the_iphones_size() -> None:
    for face in live_tiles.FACES:
        assert new_tile._live_sized({}, face, "ipad") == new_tile._live_sized({}, face, "iphone")
