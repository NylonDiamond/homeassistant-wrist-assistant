"""The six pages of ``live_pages_subjects.py``, as far as only the table with
every new face can tell.

The faces of the new subjects (boards 53 to 57) come into ``live_tiles.json``
from several branches. Until all are there these tests are skipped, and the
reason names those that are not; the other tests of the pages use what stands
in ``live_subject_faces.py`` for them. Once they are all there:

1. run ``WA_UPDATE_FIXTURES=1 scripts/test.sh tests/test_live_pages.py`` when
   its fixture test says so,
2. take out ``live_subject_faces.py``, its call in ``test_live_pages.py`` and
   the last test here.
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from live_subject_faces import FACES, missing
from test_live_pages import _face, lib  # noqa: F401
from test_live_pages_subjects import _NAMES, _full, _page

_ROOT = Path(__file__).resolve().parents[1]
# Read from the file: the tests' own table has the stand-ins in it.
_TABLE = json.loads((_ROOT / "custom_components/wrist_assistant/live_tiles.json").read_text())
_FACES = {face["id"]: face for face in _TABLE["faces"]}
_NOT_YET = missing(_FACES)

pytestmark = pytest.mark.skipif(bool(_NOT_YET), reason="not in the table yet: " + ", ".join(_NOT_YET))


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


def test_what_stood_in_for_a_face_asked_for_the_same_parts() -> None:
    """A role or an option that a page sets and the real face does not have
    would be left out in silence."""
    for stand_in in FACES:
        real = _FACES[stand_in["id"]]
        for part, key in (("with", "role"), ("set", "key")):
            assert {one[key] for one in stand_in[part]} <= {one[key] for one in real[part]}, (stand_in["id"], part)
