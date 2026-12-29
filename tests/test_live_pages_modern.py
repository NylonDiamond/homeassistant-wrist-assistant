"""Every ready-made page has the Modern looks: none of an older look the table
has a new one for (``modern`` in ``live_tiles.json``), on an app that draws the
new one; and none of the new ones on an app from before them. Only Kids keeps
its own."""

from __future__ import annotations

import pytest
from live_home_looks_rows import LOOK_AREAS, LOOK_ENERGY, looks_home
from live_home_pages_rows import PAGE_AREAS, PAGE_ENERGY, pages_home
from live_home_rows import DIM, FLOORS, thing
from live_home_subject_rows import BOOK, EMPTY_BOOK, SUBJECT_AREAS, subjects_home
from test_live_pages import KINDS, _face, _faults, _home, _of, _page, _place, lib  # noqa: F401
from test_live_pages_more import _full as _more_home

_HOUSES = ("mocks", "more", "looks", "every", "subjects", "small", "book", "empty")


def _house(lib, name: str):  # noqa: F811
    if name == "mocks":
        return _home(lib)
    if name == "more":
        return _more_home(lib)
    if name == "looks":
        return _home(lib, *pages_home(), PAGE_AREAS, FLOORS, PAGE_ENERGY)
    if name == "every":
        return _home(lib, *looks_home(), LOOK_AREAS, FLOORS, LOOK_ENERGY)
    if name == "subjects":
        return _home(lib, *subjects_home(), SUBJECT_AREAS, FLOORS, PAGE_ENERGY, book=BOOK)
    if name == "small":
        return _of(
            lib, thing("light.lamp", "Lamp", "studio", attributes=dict(DIM)), thing("light.desk", "Desk", "studio", attributes=dict(DIM)),
            thing("light.bath", "Bath", "bath"), thing("weather.home", "Home", None, "sunny"), thing("person.ana", "Ana", None, "home"),
            thing("lock.door", "Door", "studio", "locked"), thing("cover.shade", "Shade", "studio", "open", device_class="shade"),
            thing("media_player.tv", "TV", "studio", "off", {"supported_features": 4}, device_class="tv"), thing("timer.a", "Eggs", None, "idle"),
            areas=[{"id": "studio", "name": "Studio"}, {"id": "bath", "name": "Bathroom"}], book=EMPTY_BOOK,
        )
    return _of(lib, book=BOOK if name == "book" else None)


def _too_new(lib, page: str) -> frozenset[str]:  # noqa: F811
    """The faces that an app from before the Modern ones, but new enough for
    this page, may not draw."""
    return lib.tiles.SUBJECT_FACES if page in lib.pages.LOOKS_PAGE_IDS else lib.tiles.LOOK_FACES


@pytest.mark.parametrize("house", _HOUSES)
def test_no_page_has_a_look_that_gives_way_to_a_modern_one(lib, house: str) -> None:  # noqa: F811
    home = _house(lib, house)
    for name in lib.tiles.PAGES:
        for kind in (*KINDS, "ipad"):
            page = _page(lib, home, name, kind)
            assert _faults(lib, home, page, kind) == [], (name, kind)
            if name == "kids":
                continue
            for tile in page["items"]:
                face = _face(lib, home, tile)
                row = home.by_id.get(tile["entityId"])
                assert lib.tiles.modern_face(face, row) == face, (name, kind, tile["entityId"])


@pytest.mark.parametrize("house", _HOUSES)
def test_an_older_app_gets_no_face_it_cannot_draw(lib, house: str) -> None:  # noqa: F811
    home = _house(lib, house)
    for name in lib.tiles.PAGES:
        if name in lib.pages.SUBJECTS_PAGE_IDS:
            continue
        for kind in (*KINDS, "ipad"):
            page = _page(lib, home, name, kind, subjects=False)
            assert _faults(lib, home, page, kind) == [], (name, kind)
            assert not {_face(lib, home, tile) for tile in page["items"]} & _too_new(lib, name), (name, kind)


@pytest.mark.parametrize("house", _HOUSES)
def test_a_look_of_the_new_ones_stands_at_a_size_it_was_drawn_for(lib, house: str) -> None:  # noqa: F811
    """Or a row higher, to stand beside another: on a phone and a watch. An
    iPad's page is the phone's, made larger."""
    home = _house(lib, house)
    new = {face for face, spec in lib.tiles.FACES.items() if (spec["board"] or 0) >= 58}
    for name in lib.tiles.PAGES:
        for kind in KINDS:
            for tile in _page(lib, home, name, kind)["items"]:
                face = _face(lib, home, tile)
                if face in new:
                    _, _, cols, rows = _place(tile)
                    drawn = [tuple(size) for size in lib.tiles.FACES[face]["size"][kind]["drawn"]]
                    assert (cols, rows) in drawn or (cols, rows - 1) in drawn, (name, kind, face, cols, rows)


def test_what_a_modern_look_stands_in_for(lib) -> None:  # noqa: F811
    modern, faces = lib.tiles.MODERN, lib.tiles.FACES
    assert modern.keys() | set(modern.values()) <= faces.keys()
    assert not modern.keys() & set(modern.values()), "one step, never two"
    # Without the thing it is about it is not guessed.
    row = {"id": "sensor.a", "device_class": "temperature"}
    assert lib.tiles.modern_face("glasskettle", row) == "glasskettle"
    assert lib.tiles.modern_face("light", row) == "light"
