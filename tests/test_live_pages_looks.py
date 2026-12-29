"""The nineteen pages of ``live_pages_looks.py``: laid out as the mocks show
them, in what a tap may never run, in what a child's and a simple page never
hold, in the style a page is made in, and in homes that are small, empty, in °C
or have a car that burns fuel.

``_MOCKS`` is ``pages`` of the app repo's ``docs/more-looks-mocks-2026-12`` in
rows of ``face columns x rows``, from the house of ``live_home_pages_rows.py``.
Where the mock has a tile the table has no face for, or one under its least
size, the row is what stands in for it (marked ``instead``).

``pages.json`` is written by ``test_live_pages.py``; with
``WA_UPDATE_FIXTURES=1 scripts/test.sh tests/test_live_pages_looks.py`` it is
written from here too."""

from __future__ import annotations

import json
import re

import pytest
from live_home_looks_rows import LOOK_AREAS, LOOK_ENERGY, looks_home
from live_home_pages_rows import PAGE_AREAS, PAGE_ENERGY, PLAYS, pages_home
from live_home_rows import DIM, FLOORS, thing
from test_live_pages import (  # noqa: F401
    _PAGES_FILE,
    _ROOT,
    KINDS,
    _check_every_page,
    _face,
    _faults,
    _home,
    _of,
    _page,
    _place,
    lib,
)
from test_live_pages import test_the_fixture_is_what_this_code_makes as _fixture
from test_live_pages_more import _rows, _tiles

_NAMES = (
    "bathroom", "bedroom", "living", "laundry", "garage", "hallway", "movie", "dinner", "game", "focus", "workout", "holidays",
    "nightstand", "big", "kids", "trip", "storm", "sunpower", "style",
)
# Each page that asks, what it asks for and what it starts with.
_ASKS = {
    "bathroom": ("room", "bathroom"), "bedroom": ("room", "bedroom"), "living": ("room", "living_room"), "hallway": ("room", "hall"),
    "movie": ("tv", "media_player.living_room_tv"), "workout": ("room", "gym"), "nightstand": ("room", "bedroom"),
    "big": ("room", "living_room"), "kids": ("room", "kids"), "style": ("style", "paper"),
}


def _full(lib, without: tuple[str, ...] = ()):  # noqa: F811
    rows, states = pages_home(without)
    return _home(lib, rows, states, PAGE_AREAS, FLOORS, PAGE_ENERGY)


_MOCKS: dict[str, tuple[list[str], list[str]]] = {
    "bathroom": (
        ["fogwindow 12x6", "waxcandle 4x6, heatroller 3x6, glasskettle 5x6", "onfor 12x3", "bigtitle 12x3", "stepscale 6x3, puddle 6x3",
         "light 12x2"],
        ["fogwindow 12x7", "onfor 12x5", "waxcandle 6x7, heatroller 6x7", "bigtitle 12x4", "puddle 12x3"],
    ),
    "bedroom": (
        # instead: the lamps seen from above, and a shorter picture of the night.
        ["light 3x6, bedhalves 6x6, light 3x6", "sleepsounds 12x5", "moonshade 4x5, wakeup 8x5", "moonshade 4x5, cozycat 8x5",
         "nightdive 12x5", "light 12x2"],
        ["bedhalves 12x7", "light 6x5, light 6x5", "sleepsounds 12x6", "wakeup 6x7, cozycat 6x7", "moonshade 6x6, moonshade 6x6"],
    ),
    "living": (
        ["cardhand 12x7", "lampdots 12x2", "brickfire 7x6, coverframe 5x6", "sunpatch 6x5, climate 6x5"],
        ["cardhand 12x8", "lampdots 12x3", "brickfire 6x6, coverframe 6x6", "sunpatch 6x6, climate 6x6"],
    ),
    "laundry": (
        ["washline 12x6", "appliance 12x2", "yesno 6x5, watermain 6x5", "puddle 12x2", "onfor 12x3", "datestamp 8x5, irisblades 4x5"],
        ["washline 12x7", "appliance 12x3", "yesno 6x6, watermain 6x6", "puddle 12x3", "onfor 12x5", "datestamp 12x6"],
    ),
    "garage": (
        ["garagedoor 12x6", "knifeswitch 4x6, brassplate 8x6", "walnutdash 12x5", "canary 6x5, printer 6x5"],
        ["garagedoor 12x6", "knifeswitch 6x6, canary 6x6", "brassplate 12x6", "walnutdash 12x7"],
    ),
    "hallway": (
        ["doorhooks 12x5", "umbrella 6x7, streetdoor 6x7", "roadsign 8x5, roundlight 4x5", "routine 12x3"],
        ["doorhooks 12x6", "umbrella 6x7, streetdoor 6x7", "roadsign 12x7", "routine 12x3"],
    ),
    "movie": (
        ["velvetnight 12x6", "filmleader 6x5, cinemaseats 6x5", "push 4x5, toggle 8x3", "toggle 8x2", "lampdots 12x2"],
        ["velvetnight 12x6", "filmleader 6x6, push 6x6", "lampdots 12x3", "toggle 12x3"],
    ),
    "dinner": (
        ["dinnertable 12x7", "chandelier 8x5, fortissimo 4x5", "scenes 12x2", "fridgedoor 6x10, latticepie 6x5", "dishsign 6x3", "toggle 6x2"],
        ["dinnertable 12x8", "latticepie 6x6, fortissimo 6x6", "chandelier 12x5", "scenes 12x3", "toggle 12x3"],
    ),
    "game": (
        # instead: a tally for each and the dice of scenes for the board's own.
        ["gamepad 12x6", "handtally 4x3, handtally 4x3, handtally 4x3", "timer 12x4", "scenedice 6x5, light 6x5", "screenhearts 12x3",
         "lock 12x2"],
        ["gamepad 12x7", "count 6x5, count 6x5", "timer 6x7, scenedice 6x7", "screenhearts 12x5", "lock 12x3"],
    ),
    "focus": (
        ["timer 12x8", "head 12x1", "litwords 12x3", "light 12x2", "player 12x2", "litsign 12x3", "scenes 12x2"],
        ["timer 12x9", "head 12x2", "litwords 12x5", "light 12x3", "player 12x3", "litsign 12x5", "scenes 12x3"],
    ),
    "workout": (
        ["timer 12x7", "count 6x5, player 6x5", "count 6x5, climate 6x5", "fanspeeds 12x3", "light 12x2"],
        ["timer 12x7", "count 6x6, player 6x6", "count 6x6, climate 6x6", "fanspeeds 12x4", "light 12x3"],
    ),
    "holidays": (
        ["adventstreet 12x9", "brassplate 6x5, brickfire 6x5", "hundreddots 12x3", "musicbox 6x5, packages 6x5"],
        ["adventstreet 12x10", "brassplate 12x6", "brickfire 6x6, hundreddots 6x6", "musicbox 6x6, packages 6x6"],
    ),
    "nightstand": (
        ["flipclock 12x5", "wakeup 6x4, allquiet 6x4", "waxcandle 6x6, climate 6x6", "onfor 12x3", "player 12x3"],
        ["flipclock 12x5", "wakeup 6x7, waxcandle 6x7", "climate 12x3", "onfor 12x4", "player 12x3"],
    ),
    "big": (
        ["flipclock 12x5", "rocker 6x5, tubetv 6x5", "rocker 6x5, rocker 6x5", "warmwords 12x5", "lock 6x6, helpcord 6x6"],
        ["flipclock 12x6", "rocker 6x6, tubetv 6x6", "warmwords 12x7", "lock 6x7, helpcord 6x7"],
    ),
    "kids": (
        ["dressedbear 12x6", "marblejar 6x6, nightowl 6x6", "timer 6x6, player 6x6"],
        ["dressedbear 12x6", "marblejar 6x6, nightowl 6x6", "timer 6x6, player 6x6"],
    ),
    "trip": (
        # instead: the board of what is next for when to leave.
        ["stationboard 12x6", "roadsign 12x5", "umbrella 6x5, garagedoor 6x3", "house 6x2", "frostglass 12x5"],
        ["stationboard 12x7", "frostglass 12x6", "roadsign 12x7", "garagedoor 12x3"],
    ),
    "storm": (
        ["weather 12x8", "frontpage 8x6, nightcandle 4x6", "cockpit 12x3", "lightcrack 3x4, lightcrack 3x4, lightcrack 3x4, lightcrack 3x4"],
        ["weather 12x6", "frontpage 6x7, nightcandle 6x7", "cockpit 12x6"],
    ),
    "sunpower": (
        ["suntree 12x7", "glowjar 6x6, sunorange 6x6", "cheaphills 12x6", "automation 12x2"],
        ["suntree 12x6", "glowjar 6x7, sunorange 6x7", "cheaphills 12x7"],
    ),
    "style": (
        ["weather 12x7", "scenes 12x4", "light 4x5, light 4x5, light 4x5", "lock 12x2", "person 4x5, person 4x5, person 4x5", "player 12x3",
         "climate 6x6, timer 6x6"],
        ["weather 12x7", "scenes 12x5", "light 6x6, light 6x6", "lock 12x3", "player 12x3", "climate 6x6, timer 6x6"],
    ),
}


@pytest.mark.parametrize("name", _NAMES)
def test_the_mocks_house_gives_the_mocks_page(lib, name: str) -> None:  # noqa: F811
    home = _full(lib)
    for kind, drawn in zip(KINDS, _MOCKS[name], strict=True):
        page = _page(lib, home, name, kind)
        assert _rows(lib, home, page) == drawn, kind
        assert _faults(lib, home, page, kind) == []
        assert {_face(lib, home, tile) for tile in page["items"]} <= {*lib.tiles.PAGES[name]["faces"][kind]}
        assert page["switcherIcon"] == lib.tiles.PAGES[name]["icon"]
        assert page["name"] == ("Paper" if name == "style" else lib.tiles.PAGES[name]["name"])


def test_they_come_last_and_the_home_is_ready_for_all(lib) -> None:  # noqa: F811
    assert tuple(lib.tiles.PAGES)[23:42] == _NAMES == tuple(lib.looks.LOOK_LAYOUTS) == tuple(lib.looks.LOOK_WHY)
    assert [lib.tiles.PAGES[name]["board"] for name in _NAMES] == list(range(61, 80))
    pages = {page["kind"]: page for page in lib.pages.page_choices(_full(lib), subjects=False)}
    assert len(pages) == 42 and all(page["ready"] for page in pages.values())
    asked = {name: pages[name]["ask"] for name in _NAMES if "ask" in pages[name]}
    assert {name: (ask["what"], ask["options"][0]["id"]) for name, ask in asked.items()} == _ASKS
    assert {ask["send"] for name, ask in asked.items() if ask["what"] == "room"} == {"area_id"}
    assert asked["style"]["send"] == asked["movie"]["send"] == "entity_ids"


def test_what_the_table_says_is_missing_is_what_the_page_says(lib) -> None:  # noqa: F811
    empty = {page["kind"]: page for page in lib.pages.page_choices(_of(lib))}
    assert {name: empty[name]["why"] for name in _NAMES} == lib.looks.LOOK_WHY
    assert not any(empty[name]["ready"] for name in _NAMES)


def test_no_words_have_a_long_dash_and_no_page_an_unsaid_face(lib) -> None:  # noqa: F811
    home = _full(lib)
    said = json.dumps([lib.pages.page_choices(home), *(_page(lib, home, name, kind) for name in _NAMES for kind in KINDS)], ensure_ascii=False)
    assert not re.search("[\u2013\u2014]| - ", said)


@pytest.mark.parametrize("name", [name for name, (what, _) in _ASKS.items() if what == "room"])
def test_a_page_of_any_room_keeps_to_the_table(lib, name: str) -> None:  # noqa: F811
    home = _full(lib)
    options = lib.pages.page_asks(home, name)["options"]
    assert len(options) >= 10 and not any(home.is_outside(one["id"]) for one in options)
    for one in options:
        for kind in KINDS:
            page = _page(lib, home, name, kind, pick=one["id"])
            assert page["items"] and _faults(lib, home, page, kind) == [], (one, kind)
            # What is of a room is of the one that was picked.
            own = {tile["entityId"] for tile in page["items"] if tile["entityId"].startswith("light.")}
            assert name == "nightstand" or {home.by_id[light]["area_id"] for light in own} <= {one["id"]}


# ── what a tap runs ──────────────────────────────────────────────────────

# The faces that run what they hold at a touch, and those that open a door only
# with a slide (their ``how`` says so when it is not).
_SLIDES = {"lock", "garagedoor", "streetdoor", "velvetnight"}


@pytest.mark.parametrize("house", ["pages", "looks"])
def test_no_tap_opens_the_house(lib, house: str) -> None:  # noqa: F811
    """Not in the house of these pages, nor in the one of the looks, which has
    a trap beside every thing."""
    if house == "pages":
        home = _full(lib)
    else:
        rows, states = looks_home()
        home = _home(lib, rows, states, LOOK_AREAS, FLOORS, LOOK_ENERGY)
        assert _check_every_page(lib, home)
    for name in _NAMES:
        for kind in KINDS:
            options = (lib.pages.page_asks(home, name) or {"options": [{"id": None}]})["options"]
            for one in options:
                for tile in _page(lib, home, name, kind, pick=one["id"])["items"]:
                    face = _face(lib, home, tile)
                    held = tile.get("live", {}).get("with", {})
                    assert "how" not in tile.get("live", {}).get("set", {}), "it opens with a slide"
                    ids = [tile["entityId"], *(one for ids in held.values() for one in ([ids] if isinstance(ids, str) else ids))]
                    for entity_id in ids:
                        domain = entity_id.split(".")[0]
                        if domain in ("live", "house") or entity_id not in home.by_id:
                            continue
                        row = home.by_id[entity_id]
                        if domain in ("lock", "alarm_control_panel") or (domain == "cover" and row["device_class"] in ("garage", "gate", "door", None)):
                            # Leaving locks and never opens; a dash has its own slide.
                            assert face in _SLIDES or face in ("routine", "walnutdash"), (name, face, entity_id)
                        elif domain in ("scene", "script", "button", "input_button", "switch", "input_boolean", "automation"):
                            opens = lib.more._opens(row)
                            # A garage's own switch is known by the rest of its name.
                            assert not opens or (name == "garage" and lib.looks._harmless(home, row)), (name, face, entity_id)


@pytest.mark.parametrize(
    ("name", "fine"),
    [
        ("Garage Machines", True), ("Garage Light", True), ("Garage Fan", True), ("Garage Charger", True), ("Garage Power", True),
        ("Garage", False), ("Garage 1", False), ("Garage Opener", False), ("Garage Door", False), ("Garage Door Power", False),
        ("Garage Freezer Power", False), ("Garage Pump Power", False), ("Garage Heater", False), ("Garage Relay", False), ("Garage Gate Light", False), ("Garagentor Licht Power", False),
    ],
)
def test_the_relay_of_a_garage_door_is_no_lever(lib, name: str, fine: bool) -> None:  # noqa: F811
    home = _of(lib, thing("switch.it", name, "garage"), areas=[{"id": "garage", "name": "Garage"}])
    assert lib.looks._harmless(home, home.by_id["switch.it"]) is fine


def test_a_car_that_burns_fuel_is_never_warmed_from_the_garage(lib) -> None:  # noqa: F811
    car = {"device_id": "d", "device_name": "Truck", "platform": "fordpass"}
    things = [
        thing("cover.garage", "Garage Door", "garage", "closed", device_class="garage"), thing("calendar.home", "Home", None, "off"),
        thing("climate.truck", "Truck Climate", None, "off", {"supported_features": 1}, **car),
        thing("sensor.truck_odometer", "Truck Odometer", None, "9000", {"unit_of_measurement": "mi"}, device_class="distance", **car),
    ]
    areas = [{"id": "garage", "name": "Garage"}]
    level = {"unit_of_measurement": "%"}
    for row, has in (
        (thing("sensor.truck_fuel", "Truck Fuel Level", None, "60", level, **car), False),
        (thing("sensor.truck_battery", "Truck Battery", None, "60", level, device_class="battery", **car), True),
    ):
        home = _of(lib, *things, row, areas=areas)
        assert home.cars[0]["fuel"] is not has
        for kind in KINDS:
            assert bool(_tiles(lib, home, _page(lib, home, "garage", kind), "walnutdash")) is has
            assert bool(_tiles(lib, home, _page(lib, home, "trip", kind), "frostglass")) is has


def test_a_movie_scene_that_opens_the_gate_is_not_the_one_it_starts(lib) -> None:  # noqa: F811
    areas = [{"id": "den", "name": "Den"}]
    tv = thing("media_player.tv", "TV", "den", "off", {"supported_features": 4}, device_class="tv")
    trap = thing("scene.a", "Cinema and Open Gate", "den")
    home = _of(lib, tv, trap, areas=areas)
    assert not _tiles(lib, home, _page(lib, home, "movie", "watch"), "velvetnight")
    home = _of(lib, tv, trap, thing("scene.z", "Movie", "den"), areas=areas)
    tile = _tiles(lib, home, _page(lib, home, "movie", "watch"), "velvetnight")[0]
    assert tile["live"]["with"] == {"start": "scene.z", "tvs": ["media_player.tv"]}


# ── the pages with rules of their own ────────────────────────────────────


@pytest.mark.parametrize("kind", KINDS)
def test_kids_has_only_what_is_a_childs(lib, kind: str) -> None:  # noqa: F811
    home = _full(lib)
    for one in lib.pages.page_asks(home, "kids")["options"]:
        text = json.dumps(_page(lib, home, "kids", kind, pick=one["id"]))
        assert not re.search(r'"(lock|alarm_control_panel|camera|cover|siren|switch|script|scene|automation|climate)\.', text)


@pytest.mark.parametrize("kind", KINDS)
def test_big_and_simple_has_no_small_tile(lib, kind: str) -> None:  # noqa: F811
    home = _full(lib)
    for without in ((), ("media_player.living_room_tv",), ("script.help",), ("lock.front_door",), ("climate.home",)):
        home = _full(lib, without)
        for one in lib.pages.page_asks(home, "big")["options"]:
            for tile in _page(lib, home, "big", kind, pick=one["id"])["items"]:
                _, _, cols, rows = _place(tile)
                assert cols >= 6 and rows >= (3 if kind == "iphone" else 4), (without, one, tile["entityId"])


def test_the_page_in_a_style(lib) -> None:  # noqa: F811
    styles = json.loads((_ROOT / "frontend" / "src" / "watch-pages" / "dresses.json").read_text())["dresses"]
    assert [(one["id"], one["name"]) for one in styles] == list(lib.looks.STYLES)
    home = _full(lib)
    ask = lib.pages.page_asks(home, "style")
    assert [(one["id"], one["name"]) for one in ask["options"]] == list(lib.looks.STYLES)
    for style, name in lib.looks.STYLES:
        page = _page(lib, home, "style", "iphone", pick=style)
        assert (page["dress"], page["name"]) == (style, name)
    own = lib.pages.live_page(home, "style", "p", iter(map(str, range(99))).__next__, "watch", name="Mine", pick="tweed")
    assert (own["dress"], own["name"]) == ("paper", "Mine")
    # No other page has one; a few single tiles do.
    dressed = {}
    for name in lib.tiles.PAGES:
        page = _page(lib, home, name, "iphone")
        assert ("dress" in page) is (name == "style")
        dressed[name] = {tile["dress"] for tile in page["items"] if "dress" in tile}
    assert {name: held for name, held in dressed.items() if held} == {
        "game": {"pixel"}, "focus": {"ink"}, "workout": {"bigtype"}, "nightstand": {"ink"}, "kids": {"toy"},
    }


def test_a_bed_needs_two_sides_that_warm(lib) -> None:  # noqa: F811
    areas = [{"id": "bed", "name": "Bedroom"}]
    lamps = [thing(f"light.{side}", f"{side.title()} Lamp", "bed", attributes=dict(DIM)) for side in ("right", "left")]
    left, right = thing("number.l", "Bed Left Heat", "bed", "2"), thing("number.r", "Bed Right Heat", "bed", "2")
    firm = thing("number.f", "Bed Right Firmness", "bed", "50")
    home = _of(lib, *lamps, left, right, areas=areas)
    assert _rows(lib, home, _page(lib, home, "bedroom", "iphone"))[0] == "light 3x6, bedhalves 6x6, light 3x6"
    first = _page(lib, home, "bedroom", "iphone")["items"][0]
    assert first["entityId"] == "light.left", "the left lamp is on the left"
    home = _of(lib, *lamps, left, firm, areas=areas)
    assert _rows(lib, home, _page(lib, home, "bedroom", "iphone")) == ["light 6x3, light 6x3"]
    home = _of(lib, lamps[0], left, right, areas=areas)
    assert _rows(lib, home, _page(lib, home, "bedroom", "iphone")) == ["bedhalves 12x6", "light 12x2"]


def test_the_sun_needs_panels_and_the_price_a_price(lib) -> None:  # noqa: F811
    grid = {"type": "grid", "stat_energy_from": "sensor.grid"}
    home = _of(lib, thing("light.a", "A"), energy={"energy_sources": [grid]})
    page = next(page for page in lib.pages.page_choices(home) if page["kind"] == "sunpower")
    assert not page["ready"] and page["why"] == "No solar power in the Energy dashboard yet"
    home = _of(lib, thing("light.a", "A"), energy={"energy_sources": [grid, {"type": "solar", "stat_energy_from": "sensor.pv"}]})
    assert _rows(lib, home, _page(lib, home, "sunpower", "iphone")) == ["suntree 12x7", "sunorange 12x2"]
    # The battery of a phone or a car is not the house's.
    phone = thing("sensor.phone", "Phone Battery", None, "50", {"unit_of_measurement": "%"}, device_class="battery")
    assert _of(lib, phone).home_battery is None
    assert _full(lib).home_battery["id"] == "sensor.powerwall"


def test_the_home_battery_is_found_by_any_of_its_meters(lib) -> None:  # noqa: F811
    # No word of its name says it is the house's: only the meter on its device does.
    level = thing("sensor.acme", "Acme", None, "50", {"unit_of_measurement": "%"}, device_class="battery", device_id="d_acme")
    meter = thing("sensor.meter", "Acme Meter", None, "9", {"unit_of_measurement": "kWh"}, device_class="energy", device_id="d_acme")

    def found(**keys: str):
        row = _of(lib, level, meter, energy={"energy_sources": [{"type": "battery", **keys}]}).home_battery
        return row and row["id"]

    # In total, and since Home Assistant 2026.12 per direction.
    assert found(stat_energy_from="sensor.meter", stat_energy_to="sensor.other") == "sensor.acme"
    ways = ("stat_energy_from_grid", "stat_energy_from_solar", "stat_energy_to_home", "stat_energy_to_grid")
    for way in ways:
        assert found(**{**{one: f"sensor.{one}" for one in ways}, way: "sensor.meter"}) == "sensor.acme", way
    assert found(stat_energy_from_solar="sensor.other", stat_energy_to_home="sensor.meter") == "sensor.acme"
    assert found(stat_energy_from_solar="sensor.other", stat_energy_to_home="sensor.another") is None


def test_carols_wake_nobody(lib) -> None:  # noqa: F811
    areas = [{"id": "bed", "name": "Bedroom"}, {"id": "hall", "name": "Hall"}]
    asleep = thing("media_player.bed", "Bedroom", "bed", "idle", dict(PLAYS), device_class="speaker")
    scene = thing("scene.a", "Cozy")
    home = _of(lib, asleep, scene, areas=areas)
    assert _rows(lib, home, _page(lib, home, "holidays", "iphone")) == ["adventstreet 12x9"]
    awake = thing("media_player.hall", "Hall", "hall", "idle", dict(PLAYS), device_class="speaker")
    home = _of(lib, asleep, awake, scene, areas=areas)
    carols = _page(lib, home, "holidays", "iphone")["items"][-1]
    assert (carols["entityId"], carols["customLabel"]) == ("media_player.hall", "Carols")


def test_a_tag_is_found_among_the_diagnostic_ones(lib) -> None:  # noqa: F811
    """Home Assistant calls every tracker diagnostic by itself. A phone is no
    thing by the door."""
    areas = [{"id": "hall", "name": "Hall"}]
    lamp = thing("light.hall", "Hall", "hall")
    keys = thing("device_tracker.keys", "Keys", None, "home", entity_category="diagnostic")
    phone = thing("device_tracker.phone", "Bag Phone", None, "home", entity_category="diagnostic")
    home = _of(lib, lamp, keys, phone, areas=areas)
    hooks = _tiles(lib, home, _page(lib, home, "hallway", "iphone"), "doorhooks")[0]
    assert hooks["live"]["with"] == {"things": ["device_tracker.keys"]}


def test_the_garage_is_the_one_with_something_in_it(lib) -> None:  # noqa: F811
    areas = [{"id": one, "name": one.title()} for one in ("shed", "workshop", "garage")]
    lights = [thing(f"light.{n}", f"Lamp {n}", "garage", attributes=dict(DIM)) for n in "ab"]
    home = _of(lib, *lights, areas=areas)
    assert lib.looks._garages(home) == ["garage"] and _page(lib, home, "garage", "iphone")["items"]
    tools = [thing(f"switch.{n}", f"Saw {n}", "workshop") for n in "abcd"]
    assert lib.looks._garages(_of(lib, *lights, *tools, areas=areas)) == ["garage", "workshop"]
    # The door says which one it is, whatever they are called.
    door = thing("cover.a", "Door", "workshop", "closed", device_class="garage")
    assert lib.looks._garages(_of(lib, *lights, door, areas=areas)) == ["workshop", "garage"]


def test_the_big_switch_is_that_of_the_machines(lib) -> None:  # noqa: F811
    areas = [{"id": "garage", "name": "Garage"}]
    switches = [thing("switch.b", "All Power", "garage"), thing("switch.c", "Machines", "garage")]
    home = _of(lib, *switches, thing("light.a", "Lamp", "garage", attributes=dict(DIM)), areas=areas)
    assert _tiles(lib, home, _page(lib, home, "garage", "iphone"), "knifeswitch")[0]["entityId"] == "switch.c"


def test_each_child_has_a_jar_and_each_player_a_count(lib) -> None:  # noqa: F811
    lamps = [thing(f"light.{one}", "Lamp", one, attributes=dict(DIM)) for one in ("ann", "ben")]
    areas = [{"id": "ann", "name": "Ann Kids Room"}, {"id": "ben", "name": "Ben Kids Room"}]

    def jar(home, room: str) -> str:
        return _tiles(lib, home, _page(lib, home, "kids", "iphone", pick=room), "marblejar")[0]["live"]["set"]["name"]

    home = _of(lib, *lamps, areas=areas)
    assert (jar(home, "ann"), jar(home, "ben")) == ("Ann Kids Room chores", "Ben Kids Room chores")
    assert jar(_of(lib, lamps[0], areas=areas[:1]), "ann") == "My chores"
    people = [thing(f"person.{n}", name, None, "home") for n, name in enumerate(("Ann A", "Ann B", "Ben C"))]
    home = _of(lib, lamps[0], *people, areas=areas)
    for kind, face, names in (("iphone", "handtally", ["Ann A", "Ann B", "Ben"]), ("watch", "count", ["Ann A", "Ann B"])):
        assert [tile["live"]["set"]["name"] for tile in _tiles(lib, home, _page(lib, home, "game", kind), face)] == names
    assert lib.looks._short_names(["Ann", "Ann", "Ben"]) == ["Ann", "Ann 2", "Ben"]


def test_no_vacation_mode_among_the_holiday_lights(lib) -> None:  # noqa: F811
    names = ("Holiday Mode", "Holiday", "Christmas Vacation Mode", "Holiday Lights", "Christmas Tree")
    home = _of(lib, *(thing(f"input_boolean.s{n}", name) for n, name in enumerate(names)), thing("scene.a", "Cozy"))
    plate = _tiles(lib, home, _page(lib, home, "holidays", "iphone"), "brassplate")[0]
    assert {plate["entityId"], *plate["live"]["with"]["more"]} == {"input_boolean.s3", "input_boolean.s4"}


def test_the_bathrooms_water_is_no_kettles(lib) -> None:  # noqa: F811
    areas = [{"id": "bath", "name": "Bathroom"}, {"id": "kitchen", "name": "Kitchen"}]
    warm = {"unit_of_measurement": "°C"}
    lamp = thing("light.a", "Lamp", "bath", attributes=dict(DIM))
    kettle = thing("sensor.kettle", "Kettle Temperature", "kitchen", "20", dict(warm), device_class="temperature")
    heater = thing("water_heater.boiler", "Water Heater", None, "eco", {"current_temperature": 50})
    tank = thing("sensor.tank", "Hot Water", None, "50", dict(warm), device_class="temperature")
    for more, found in (([], []), ([heater], ["water_heater.boiler"]), ([tank], ["sensor.tank"])):
        home = _of(lib, lamp, kettle, *more, areas=areas)
        assert [tile["entityId"] for tile in _tiles(lib, home, _page(lib, home, "bathroom", "iphone"), "glasskettle")] == found


# ── other homes ──────────────────────────────────────────────────────────


def test_a_home_in_celsius(lib) -> None:  # noqa: F811
    """Nothing here writes a temperature: the same page in either unit."""
    rows, states = pages_home()
    celsius = json.loads(json.dumps(states).replace("\\u00b0F", "\\u00b0C"))
    assert celsius != states
    home = _home(lib, rows, celsius, PAGE_AREAS, FLOORS, PAGE_ENERGY)
    pages = _check_every_page(lib, home)
    assert pages == _check_every_page(lib, _full(lib))
    assert not re.search(r'"(low|high|frost)"', json.dumps(list(pages.values())))


def test_a_small_home(lib) -> None:  # noqa: F811
    home = _of(
        lib,
        thing("light.lamp", "Lamp", "studio", attributes=dict(DIM)), thing("media_player.tv", "TV", "studio", "off", device_class="tv"),
        thing("weather.home", "Home", None, "sunny"), thing("lock.door", "Door", "studio", "locked"),
        areas=[{"id": "studio", "name": "Studio"}],
    )
    pages = _check_every_page(lib, home)
    rows = {name: _rows(lib, home, pages[name, "iphone"]) for name in _NAMES if pages[name, "iphone"]["items"]}
    assert rows == {
        "bathroom": ["light 12x2"],
        "bedroom": ["light 12x2"],
        "living": ["light 12x2"],
        "hallway": ["umbrella 6x7, streetdoor 6x7", "light 12x2", "routine 12x3"],
        "movie": ["velvetnight 12x6", "filmleader 12x5", "light 12x2"],
        "game": ["handtally 6x3, handtally 6x3", "light 12x2", "screenhearts 12x3", "lock 12x2"],
        "workout": ["count 6x5, count 6x5", "light 12x2"],
        "holidays": ["adventstreet 12x9"],
        "nightstand": ["flipclock 12x5", "light 12x2"],
        "big": ["flipclock 12x5", "rocker 6x5, tubetv 6x5", "lock 12x3"],
        "kids": ["dressedbear 12x6", "marblejar 6x6, nightowl 6x6"],
        "storm": ["weather 12x8", "windsock 12x5"],
        "style": ["weather 12x7", "light 12x2", "lock 12x2"],
    }


def test_every_thing_of_the_house_can_be_missing(lib) -> None:  # noqa: F811
    rows, states = pages_home()
    ids = [row["id"] for row in rows]

    def check(without: set[str]) -> None:
        kept = [row for row in rows if row["id"] not in without]
        home = _home(lib, kept, {row["id"]: states[row["id"]] for row in kept}, PAGE_AREAS, FLOORS, PAGE_ENERGY)
        for name in _NAMES:
            for kind in KINDS:
                page = _page(lib, home, name, kind)
                assert _faults(lib, home, page, kind) == [], (name, kind, without if len(without) < 9 else len(without))

    for domain in sorted({one.split(".")[0] for one in ids}):
        only = {one for one in ids if one.split(".")[0] == domain}
        check(only)
        check(set(ids) - only)
    for one in ids:
        check({one})


@pytest.mark.parametrize("count", range(1, 9))
def test_any_number_of_things_fills_its_rows(lib, count: int) -> None:  # noqa: F811
    areas = [{"id": "garage", "name": "Garage"}, {"id": "bed", "name": "Bedroom"}, {"id": "bath", "name": "Bathroom"}]
    things = [thing("weather.home", "Home", None, "sunny")]
    for n in range(count):
        things += [thing(f"light.{area}_{n}", f"{area} Lamp {n}", area, attributes=dict(DIM)) for area in ("garage", "bed", "bath")]
        things += [
            thing(f"cover.garage_{n}", f"Garage Door {n}", "garage", "closed", device_class="garage"),
            thing(f"cover.bed_{n}", f"Shade {n}", "bed", "open", {"supported_features": 15}, device_class="shade"),
            thing(f"binary_sensor.door_{n}", f"Door {n}", "bed", "off", device_class="door"),
            thing(f"person.p{n}", f"P{n} Smith", None, "home"),
            thing(f"scene.s{n}", f"Mood {n}", "bed"), thing(f"device_tracker.t{n}", f"Bag {n}", None, "home"),
            thing(f"input_boolean.n{n}", f"Notifications {n}", None), thing(f"timer.focus_{n}", f"Focus {n}", None, "idle"),
            thing(f"switch.xmas_{n}", f"Christmas {n}", "bed"), thing(f"media_player.tv_{n}", f"TV {n}", "bed", "off", {"supported_features": 4}, device_class="tv"),
        ]
    _check_every_page(lib, _of(lib, *things, areas=areas))


def test_the_fixture_is_what_this_code_makes(lib) -> None:  # noqa: F811
    _fixture(lib)
    pages = json.loads(_PAGES_FILE.read_text())["pages"]
    assert set(_NAMES) <= pages.keys() and pages["style"]["watch"]["dress"] == "paper"


def test_an_older_page_has_none_of_the_later_looks(lib) -> None:  # noqa: F811
    """An app from before them gets these pages, and would draw a button."""
    small = [
        thing("lock.door", "Door", "a", "locked"), thing("cover.shade", "Shade", "a", "open", {"supported_features": 15}, device_class="shade"),
        thing("cover.garage", "Garage", "a", "closed", device_class="garage"), thing("climate.a", "Heating", "a", "heat", {"hvac_modes": ["off", "heat"]}),
        thing("sensor.a", "Humidity", "a", "40", {"unit_of_measurement": "%"}, device_class="humidity"), thing("person.ann", "Ann", None, "home"),
        thing("media_player.tv", "TV", "a", "off", device_class="tv"), thing("fan.a", "Fan", "a", "off"),
    ]
    homes = {
        "the pages' own": _full(lib),
        "every look's": _home(lib, *looks_home(), LOOK_AREAS, FLOORS, LOOK_ENERGY),
        "small": _of(lib, *small, areas=[{"id": "a", "name": "Living Room"}]),
        "empty": _of(lib),
    }
    older = [name for name in lib.tiles.PAGES if name not in lib.pages.LOOKS_PAGE_IDS | lib.pages.SUBJECTS_PAGE_IDS]
    assert len(older) == 23
    for house, home in homes.items():
        for name in older:
            for kind in KINDS:
                page = _page(lib, home, name, kind)
                later = [_face(lib, home, tile) for tile in page["items"] if lib.tiles.needs_looks(tile)]
                assert later == [] and not lib.tiles.needs_looks(page), (house, name, kind)


def test_a_look_that_needs_something_waits_for_it(lib) -> None:  # noqa: F811
    lamp = thing("light.a", "Lamp", "a", attributes=dict(DIM))
    for home in (_of(lib), _of(lib, lamp, areas=[{"id": "a", "name": "Hallway"}]), _of(lib, lamp, areas=[{"id": "a", "name": "Bedroom"}])):
        faces = {_face(lib, home, tile) for name in _NAMES for kind in KINDS for tile in _page(lib, home, name, kind)["items"]}
        assert not faces & {"bedhalves", "doorhooks", "helpcord", "familylines"}
