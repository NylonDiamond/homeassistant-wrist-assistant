"""The six pages of ``live_pages_subjects.py``, held to the table itself: every
face they name is in ``live_tiles.json``, and every tile is of one at a size it
has."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from test_live_pages import _face, lib  # noqa: F401
from test_live_pages_subjects import _NAMES, _full, _page

_ROOT = Path(__file__).resolve().parents[1]
_TABLE = json.loads((_ROOT / "custom_components/wrist_assistant/live_tiles.json").read_text())
_FACES = {face["id"]: face for face in _TABLE["faces"]}


def test_the_pages_name_faces_that_are_in_the_table() -> None:
    known = _FACES.keys() | _TABLE["plain"].keys()
    for page in _TABLE["pages"]:
        for kind, ids in page["faces"].items():
            assert set(ids) <= known, (page["id"], kind)


@pytest.mark.parametrize("name", _NAMES)
def test_every_tile_of_a_page_is_of_a_face_in_the_table_and_at_a_size_it_has(lib, name) -> None:  # noqa: F811
    home = _full(lib)
    for kind in ("iphone", "watch"):
        for tile in _page(lib, home, name, kind)["items"]:
            face = _face(lib, home, tile)
            if face in _TABLE["plain"]:
                continue
            least = _FACES[face]["size"][kind]["least"]
            assert any(tile["colSpan"] >= cols and tile["rowSpan"] >= rows for cols, rows in least), (kind, face)
