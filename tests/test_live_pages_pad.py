"""The ready-made pages for an iPad (``live_pages_pad.py``): the six with a
layout of their own as the mocks have them, and what the callers get.
``test_live_pages.py`` and ``test_live_pages_more.py`` put every page of theirs
through the iPad too.

``tests/fixtures/live_pages/mock_places_ipad.json`` holds the mocks' places
(``[thing, face, column, row, columns, rows]``), with a thermostat as high as
its dial needs, which the mock's kitchen had not, and on Home a shopping list as
high as two things to buy need.
"""

from __future__ import annotations

import asyncio
import copy
import itertools
import json
import random
import types
from collections import Counter
from typing import Any

import pytest
import test_home_map_page_add as base
from live_home_more_rows import MORE_AREAS, full_home
from live_home_rows import AREAS, DIM, ENERGY, FLOORS, THINGS, mock_home, thing
from test_live_pages import (  # noqa: F401
    _FIXTURES,
    HOME_MAP,
    _face,
    _faults,
    _home,
    _ids,
    _of,
    _page,
    _place,
    lib,
)

_MOCKS = json.loads((_FIXTURES / "mock_places_ipad.json").read_text())

# What the mocks have and their house (``live_home_rows.py``) has not: a
# doorbell at the front door, and a thermostat in the kitchen.
_ADDED = [
    thing("event.front_door_ring", "Front Door Ring", "hall", "2026-12-24T01:00:00", device_class="doorbell", device_id="d_cam1"),
    thing("climate.kitchen", "Kitchen", "kitchen", "heat", {"supported_features": 1}),
]
_THINGS = {
    **THINGS, "todo.home": "todo.home", "climate.kitchen": "climate.kitchen", "camera.door": "camera.front_door", "camera.drive": "camera.driveway",
    "camera.living": "camera.living_room", "lock.shed": "lock.shed", "cover.gate": "cover.gate", "house.map": f"home_map.{HOME_MAP['floors'][0]['id']}",
}


def _mock(lib):  # noqa: F811
    rows, states = mock_home()
    return _home(lib, [*rows, *(row for row, _ in _ADDED)], {**states, **{row["id"]: state for row, state in _ADDED}})


@pytest.mark.parametrize("name", list(_MOCKS))
def test_the_mocks_house_gives_the_mocks_page(lib, name: str) -> None:  # noqa: F811
    home = _mock(lib)
    page = _page(lib, home, name, "ipad")
    assert _faults(lib, home, page, "ipad") == []
    made = sorted((_place(tile), _face(lib, home, tile)) for tile in page["items"])
    assert made == sorted(((col, row, cols, rows), face) for _, face, col, row, cols, rows in _MOCKS[name])
    things = Counter(_THINGS[one[0]] for one in _MOCKS[name] if one[0] in _THINGS)
    # The home's cameras on one tile are a tile with no single entity.
    assert Counter(tile["entityId"] for tile in page["items"] if not tile["entityId"].startswith("live.")) == things
    assert max(row + rows for _, row, _, rows in map(_place, page["items"])) == 21


def test_the_seven_have_a_layout_and_the_four_new_ones_words(lib) -> None:  # noqa: F811
    pad = lib.pad
    assert list(pad.PAD_LAYOUTS) == list(_MOCKS)
    # The iPhone's own Living Room came later, with another layout and other words.
    assert pad.PAD_PAGES.keys() & lib.tiles.PAGES.keys() == {"living"}
    assert pad.PAD_LAYOUTS.keys() <= {*pad.PAD_PAGES, *lib.tiles.PAGES}
    words = json.dumps([pad.PAD_PAGES, pad.PAD_FACES], ensure_ascii=False)
    assert not any(dash in words for dash in ("\u2013", "\u2014", " - "))


def test_a_camera_has_a_tile_of_its_own_and_plays(lib) -> None:  # noqa: F811
    home = _mock(lib)
    first, *rest = [tile for tile in _page(lib, home, "cameras", "ipad")["items"] if _face(lib, home, tile) == "camera"]
    for tile in (first, *rest):
        assert tile["cameraTileLive"] is True and tile["live"]["with"]["cameras"] == [], "one that says nothing shows them all"
    assert "cameraTileStream" not in first, "picked by the tile's size"
    assert [tile["cameraTileStream"] for tile in rest] == ["sub"] * 3


def test_every_door_is_there_once_the_front_ones_first(lib) -> None:  # noqa: F811
    areas = [{"id": "yard", "name": "Yard"}]
    for locks, gates, cameras in itertools.product(range(6), range(5), (1, 3, 5)):
        doors = [f"lock.l{n}" for n in range(locks)] + [f"cover.g{n}" for n in range(gates)]
        home = _of(
            lib, *(thing(f"camera.c{n}", f"Camera {n}", "yard") for n in range(cameras)),
            *(thing(one, one[-2:].upper(), "yard", device_class="garage" if one.startswith("cover") else "") for one in doors), areas=areas,
        )
        page = _page(lib, home, "cameras", "ipad")
        assert _faults(lib, home, page, "ipad") == []
        shown = [tile["entityId"] for tile in page["items"] if tile["entityId"] in doors]
        assert len(shown) == len(set(shown)) == min(len(doors), 6), (locks, gates, cameras)
        if locks > 1 and gates:
            assert {"lock.l0", "lock.l1", "cover.g0"} <= set(shown)


@pytest.mark.parametrize("count", range(1, 13))
def test_any_number_of_cameras(lib, count: int) -> None:  # noqa: F811
    cameras = [thing(f"camera.c{n:02}", f"Camera {n:02}", "yard") for n in range(count)]
    areas = [{"id": "yard", "name": "Yard"}]
    side = [
        *(thing(f"lock.l{n}", f"Door {n}", "yard", "locked") for n in range(4)), thing("weather.home", "Home", None, "sunny"),
        thing("alarm_control_panel.a", "Alarm"), *(thing(f"light.a{n}", f"Lamp {n}", "yard") for n in range(3)),
        *(thing(f"binary_sensor.w{n}", f"Window {n}", "yard", "off", device_class="window") for n in range(6)),
    ]
    for more in (side, []):
        home = _of(lib, *cameras, *more, areas=areas)
        page = _page(lib, home, "cameras", "ipad")
        assert _faults(lib, home, page, "ipad") == [], bool(more)
        shown = [tile for tile in page["items"] if _face(lib, home, tile) == "camera"]
        assert len(shown) == min(count, 9)
        seen = [one for tile in shown for one in (tile["entityId"], *tile.get("live", {}).get("with", {}).get("cameras", ())) if one.startswith("camera.")]
        assert sorted(seen) == [f"camera.c{n:02}" for n in range(count)], "every camera is there once"
        if more:
            assert _place(shown[0])[0] == 0 and max(row + rows for _, row, _, rows in map(_place, page["items"])) == 21


def test_the_house_begins_on_the_floor_of_the_busiest_room(lib) -> None:  # noqa: F811
    home = _home(lib)
    up = {"id": "UP", "name": "Upstairs", "story": 1, "rooms": [{"id": "r", "areaId": "bedroom"}]}
    both = {**HOME_MAP, "floors": [up, *HOME_MAP["floors"]]}

    def of(home_map, held=home):
        items = _page(lib, held, "house", "ipad", home_map=home_map)["items"]
        plan = next((tile for tile in items if tile["entityId"].startswith("home_map.")), None)
        pane = next((tile for tile in items if tile.get("live", {}).get("face") == "roompane"), None)
        return plan and (plan["entityId"], plan["customLabel"]), pane and pane["live"]["set"]["area"]

    ground = HOME_MAP["floors"][0]
    assert of(both) == ((f"home_map.{ground['id']}", ground["name"]), "living_room")
    assert of({**HOME_MAP, "floors": HOME_MAP["floors"][:1]}) == ((f"home_map.{ground['id']}", "Home map"), "living_room")
    assert of({"floors": [up]}) == (("home_map.UP", "Home map"), "bedroom")
    # A map whose rooms name no room of the home: it still has a room beside it.
    assert of({"floors": [{"id": "X", "rooms": [{"id": "r"}]}]}) == (("home_map.X", "Home map"), "living_room")
    # A floor nobody drew a room on is no map yet, and not the one to begin on.
    assert of({"floors": [{**up, "rooms": []}, ground]}) == ((f"home_map.{ground['id']}", ground["name"]), "living_room")
    for nothing in (None, {}, {"floors": []}, {"floors": [{**up, "rooms": []}]}, {"floors": None}, {"floors": ["x"]}, "x"):
        assert of(nothing) == (None, None)
    assert of(HOME_MAP, _of(lib, thing("light.a", "A"))) == (None, None), "a home with no rooms"


def test_the_family_board_by_what_the_home_has(lib) -> None:  # noqa: F811
    """The chores, who is home and the stars where there are some; with little
    else the week is as high as the page."""
    weather, todo = thing("weather.home", "Home", None, "sunny"), thing("todo.shopping", "Shopping")
    people = [thing(f"person.{name}", name.title(), None, "home") for name in ("ann", "ben", "cleo", "dan", "eve")]
    week = thing("calendar.family", "Family")

    def of(*things, **more):
        home = _of(lib, *things, **more)
        page = _page(lib, home, "familyboard", "ipad")
        assert _faults(lib, home, page, "ipad") == []
        return {(_face(lib, home, tile), tile["entityId"].split(".")[1] if "live." not in tile["entityId"] else ""): _place(tile) for tile in page["items"]}

    assert of() == {} and of(weather, todo, *people) == {}
    assert of(week) == {("weekboard", "family"): (0, 0, 36, 21)}
    beside = of(week, weather, todo)
    assert beside[("weekboard", "family")] == (0, 0, 24, 21) and {place[0] for place in beside.values()} == {0, 24}
    full = of(week, weather, todo, *people, book={"kids": ["a", "b"]})
    assert full[("weekboard", "family")] == (0, 0, 24, 13) and full[("chores", "")] == (0, 13, 12, 8) and full[("starchart", "")][0] == 24
    # A family of four is two rows of two.
    assert [full[("person", name)][:3] for name in ("ann", "ben", "cleo", "dan")] == [(12, 13, 6), (18, 13, 6), (12, 17, 6), (18, 17, 6)]
    # Nobody earns stars yet, and a book that is not there.
    assert ("starchart", "") not in of(week, weather, todo, *people, book={"kids": []})
    assert not {face for face, _ in of(week, weather, todo, *people)} & {"chores", "starchart"}


def test_the_week_board_is_the_calendar_tile_on_another_device(lib) -> None:  # noqa: F811
    """One that no calendar was picked for finds the home's itself, as the
    calendar tile does. What was picked and its colors go along."""
    change = lib.pad_pages.without_pad_parts
    tile = {"id": "a", "entityId": "calendar.family", "tileControl": "live", "rowSpan": 13, "calendarSourceColors": {"calendar.family": "#112233"},
            "live": {"face": "weekboard", "with": {"calendars": ["calendar.work"]}, "set": {"weekView": "month", "weekFrom": "first", "other": 1}}}
    [made] = change([tile])
    assert made == {**tile, "rowSpan": 8, "live": {"face": "calendar", "with": {"calendars": ["calendar.work"]}, "set": {"other": 1}}}
    [bare] = change([{**tile, "rowSpan": 5, "live": {"face": "weekboard", "set": {"weekView": "month"}}}])
    assert (bare["rowSpan"], bare["live"]) == (5, {"face": "calendar"})
    assert tile["live"]["face"] == "weekboard", "the page itself stays"


def test_a_living_room_with_no_tv_is_the_rooms_own_page(lib) -> None:  # noqa: F811
    home = _home(lib, without=("media_player.living_room_tv",))
    page = _page(lib, home, "living", "ipad")
    assert _faults(lib, home, page, "ipad") == []
    assert (page["name"], page["switcherIcon"]) == ("Living Room", "sofa.fill")
    assert {"light.living_room_sofa", "cover.left", "climate.home"} <= {tile["entityId"] for tile in page["items"]}


def test_which_living_room(lib) -> None:  # noqa: F811
    areas = [{"id": "living", "name": "Living Room"}, {"id": "family", "name": "Family Room"}, {"id": "bath", "name": "Bathroom"}]
    things = [thing(f"light.{area['id']}", "Lamp", area["id"], attributes=dict(DIM)) for area in areas]
    tv = thing("media_player.tv", "TV", "family", "on", {"supported_features": 4}, device_class="tv")
    home = _of(lib, *things, tv, areas=areas)
    living = next(page for page in lib.pad.pad_choices(home) if page["kind"] == "living")
    assert living["ready"] and living["ask"] == {
        "what": "room", "words": "Which living room", "send": "area_id",
        "options": [{"id": "family", "name": "Family Room"}, {"id": "living", "name": "Living Room"}],
    }, "the one with the TV first"
    lamp = lambda pick: {tile["entityId"] for tile in _page(lib, home, "living", "ipad", pick=pick)["items"]} & {"light.family", "light.living", "light.bath"}
    assert lamp(None) == lamp("family") == lamp("bath") == lamp("nowhere") == {"light.family"} and lamp("living") == {"light.living"}
    # The page is of that room, so it says its name.
    named = lambda **more: lib.pad.pad_page(home, "living", "p", _ids(), **more)["name"]
    assert (named(), named(pick="living"), named(name="Ours")) == ("Family Room", "Living Room", "Ours")
    one = _of(lib, things[0], things[2], areas=[areas[0], areas[2]])
    assert "ask" not in next(page for page in lib.pad.pad_choices(one) if page["kind"] == "living")


def test_the_choices_of_an_ipad(lib) -> None:  # noqa: F811
    home = _home(lib)
    choices = lib.pad.pad_choices(home, home_map=HOME_MAP)
    kinds = [page["kind"] for page in choices]
    assert kinds[:5] == ["home", "house", "cameras", "familyboard", "living"]
    assert [page for page in choices if page["kind"] not in lib.pad.PAD_PAGES] == [page for page in lib.pages.page_choices(home) if page["kind"] != "living"]
    assert all(page["ready"] for page in choices[:5])
    assert {page["kind"] for page in lib.pad.pad_choices(home, newer=False)}.isdisjoint(lib.pages.NEWER_PAGE_IDS)
    bare = {page["kind"]: page for page in lib.pad.pad_choices(_of(lib))}
    assert [(bare[kind]["ready"], bare[kind]["why"]) for kind in lib.pad.PAD_PAGES] == [
        (False, "No home map yet"), (False, "No cameras yet"), (False, "No calendar yet"), (False, "No living room yet"),
    ]


def test_many_homes(lib) -> None:  # noqa: F811
    """Homes rolled from the big mock house: every page keeps to the table, and
    one with something in every column is full."""
    rows, states = full_home()
    domains = sorted({row["id"].split(".")[0] for row in rows})
    roll = random.Random(20261225)
    for _ in range(60):
        some = {domain for domain in domains if roll.random() < roll.choice((0.3, 0.6, 0.9))}
        held = [row for row in rows if row["id"].split(".")[0] in some and roll.random() < 0.8]
        home = _home(lib, held, {row["id"]: states[row["id"]] for row in held}, MORE_AREAS)
        for name in lib.pad.PAD_LAYOUTS:
            page = _page(lib, home, name, "ipad")
            assert _faults(lib, home, page, "ipad") == [], name
            if len(page["items"]) >= 12:
                full = sum(cols * high for _, _, cols, high in map(_place, page["items"])) / (36 * 21)
                assert 0.85 <= full, (name, full)


def test_the_page_is_built_and_chosen_for_an_ipad(lib) -> None:  # noqa: F811
    rows, states = mock_home()
    lib.ready._home = lambda _hass: (copy.deepcopy(rows), copy.deepcopy(states))
    import sys

    base._stub(
        f"{base._PKG}.home_areas", home_areas=lambda _hass: copy.deepcopy(AREAS), home_floors=lambda _hass: copy.deepcopy(FLOORS),
    )
    domain = sys.modules[f"{base._PKG}.const"].DOMAIN
    maps = types.SimpleNamespace(available=True, get=lambda: (copy.deepcopy(HOME_MAP), 3))
    hass = types.SimpleNamespace(data={
        "energy_manager": types.SimpleNamespace(data=ENERGY), domain: types.SimpleNamespace(home_map_store=maps),
    })

    def build(kind: Any, **more: Any) -> dict[str, Any]:
        return lib.ready.build_ready_page(hass, kind, "p", _ids(), device_kind="ipad", **{"live": True, "newer": True, **more})

    def refused(kind: Any, **more: Any) -> str:
        with pytest.raises(lib.ready.ReadyPageError) as err:
            build(kind, **more)
        return err.value.code

    home = _home(lib)
    for kind in (*lib.pad.PAD_LAYOUTS, "security", "night", "now"):
        page = build(kind)
        assert [page[key] for key in ("columns", "fitToScreen", "tileGap")] == [36, True, "large"]
        assert page["items"] and _faults(lib, home, page, "ipad") == [], kind
    assert build("house", name=" Us ")["name"] == "Us"
    kitchen = build("room", area_id="kitchen")
    assert kitchen["columns"] == 36 and _faults(lib, home, kitchen, "ipad") == []
    assert [tile["entityId"] for tile in build("room", area_id="kitchen", entity_ids=["light.kitchen_island"])["items"]] == ["light.kitchen_island"]
    music = build("music")
    cells = Counter((c, r) for col, row, cols, high in map(_place, music["items"]) for c in range(col, col + cols) for r in range(row, row + high))
    assert music["columns"] == 36 and max(cells.values()) == 1 and max(c for c, _ in cells) == 35
    # Right Now's tiles come and go: three columns, and none of them grows.
    phone = lib.ready.build_ready_page(hass, "now", "p", _ids(), live=True, newer=True)
    size = lambda page: Counter((tile["entityId"].split(".")[0], tile["colSpan"], tile["rowSpan"]) for tile in page["items"])
    assert size(build("now")) == size(phone) and {tile["gridCol"] for tile in build("now")["items"]} >= {0, 12, 24}

    assert {refused(kind, live=False) for kind in ("home", "house", "security", "room", "music")} == {"app_too_old"}
    assert refused("now", newer=False) == "app_too_old"
    assert refused("attic") == refused(["home"]) == refused("home", name=" ") == "invalid"
    assert refused("room", area_id="attic") == "unknown_room"
    with pytest.raises(lib.ready.ReadyPageError):
        lib.ready.build_ready_page(hass, "house", "p", _ids(), live=True, newer=True)

    async def job(work):
        return work()

    hass.async_add_executor_job = job
    ask = lambda *more: [page["kind"] for page in asyncio.run(lib.ready.async_ready_choices(hass, *more))["pages"]]
    assert ask() == list(lib.tiles.PAGES) and ask(True, None, "ipad")[:5] == ["home", "house", "cameras", "familyboard", "living"]
    # A map that could not be read, and none at all.
    maps.available = False
    assert refused("house") == "empty"
    hass.data = {}
    assert refused("house") == "empty"


def test_an_ipad_draws_live_tiles_as_an_iphone_does(lib) -> None:  # noqa: F811
    entry = types.SimpleNamespace(app_version="3.3.0", app_build="6", platform="ios")
    assert lib.ready.device_draws_live(entry, "ipad") is lib.ready.device_draws_live(entry, "iphone") is True
    assert [lib.tiles.size_kind(kind) for kind in ("ipad", "iphone", "watch")] == ["iphone", "iphone", "watch"]
    assert lib.tiles.size_fits("light", "ipad", 6, 2) and not lib.tiles.size_fits("light", "ipad", 3, 3)
