"""The ten pages of ``live_pages_more.py``: laid out as the mocks show them,
in the rules of Right Now, in what a page of one room never holds, and in
homes that are small, empty, in °C or have only covers without a position.

``_MOCKS`` is ``tiles/9-pages.js`` of the app repo's
``docs/more-tiles-and-pages-mocks-2026-12`` in rows of ``face columns x
rows``. Where a tile of the mock is under the least size of its face in the
table, the row is as high as the table asks (marked ``taller``)."""

from __future__ import annotations

import json
import re
from typing import Any

import pytest
from live_home_more_rows import COLOR, MORE_AREAS, ONLY_ENDS, SHADE, full_home
from live_home_rows import DIM, ENERGY, FLOORS, thing
from test_live_pages import KINDS, _check_every_page, _face, _faults, _home, _of, _page, _place, lib  # noqa: F401

_NAMES = ("now", "shades", "office", "nursery", "guests", "away", "party", "pets", "pool", "upkeep")
_ROOM_PAGES = ("office", "nursery", "guests")


def _full(lib, without: tuple[str, ...] = ()):  # noqa: F811
    rows, states = full_home(without)
    return _home(lib, rows, states, MORE_AREAS, FLOORS, ENERGY)


# What the mock of a page leaves out of its own house, and its rows.
_MOCKS: dict[str, tuple[tuple[str, ...], list[str], list[str]]] = {
    "now": (
        ("cover.gate", "lock.front_door", "lock.back_door", "lock.shed", "lock.cat_flap", "lock.guest_room",
         "binary_sensor.kitchen_leak", "binary_sensor.laundry_leak", "binary_sensor.bedroom_window",
         "binary_sensor.kitchen_window", "binary_sensor.patio_door", "binary_sensor.front_door", "timer.tea", "sensor.dryer_status",
         "sensor.dryer_time_remaining", "binary_sensor.dryer_door", "sensor.dishwasher_status", "sensor.dishwasher_time_remaining",
         "sensor.oven_status", "sensor.oven_time_remaining", "media_player.kitchen", "media_player.office"),
        # taller: a timer beside a washer. And the quiet tile that is always there.
        ["garagedoor 12x2", "camera 12x6", "timer 6x6, appliance 6x6", "player 12x2", "packages 6x5, trashday 6x5", "house 12x2"],
        ["garagedoor 12x3", "timer 6x5, appliance 6x5", "player 12x3", "packages 6x6, trashday 6x6", "house 12x3"],
    ),
    "shades": (
        # One shade more than the mock's kitchen has looks for: it is the row on top.
        ("cover.office", "cover.nursery", "cover.guest_room"),
        ["shaderow 12x5", "head 12x1", "shade 6x5, shade 6x5", "head 12x1", "shade 6x5, curtain 6x5", "awning 6x4, sunpath 6x4"],
        ["shaderow 12x6", "shadebuttons 12x5", "shadeslider 6x6, shadeslider 6x6", "curtain 6x6, awning 6x6"],
    ),
    "office": (
        ("switch.desk_plug", "sensor.desk_plug_power"),
        ["calendar 12x4", "dimmer 4x6, heatsteps 4x6, shadeslider 4x6", "number 12x2", "toggle 6x3, toggle 6x3", "sensor 12x4",
         "player 12x2"],
        ["toggle 12x3", "dimmer 6x7, heatsteps 6x7", "number 12x3", "calendar 12x5"],
    ),
    "nursery": (
        ("light.nursery_ceiling",),
        ["nursery 12x6", "lightcolors 12x4", "fourkeys 6x5, count 6x5", "shadebuttons 6x4, sensor 6x4"],
        ["nursery 12x6", "lightcolors 12x5", "fourkeys 6x6, count 6x6", "shadebuttons 12x3"],
    ),
    "guests": (
        (),
        ["guestwifi 12x7", "lightlevels 12x3", "heatpresets 12x3", "shadebuttons 12x2", "onfor 12x3", "apps 12x2"],
        ["guestwifi 12x9", "lightlevels 12x5", "heatpresets 12x5", "shadebuttons 12x3"],
    ),
    "away": (
        ("binary_sensor.kitchen_leak",),
        ["alldoors 12x4", "camera 12x6", "automation 12x2", "daysuntil 6x4, opening 6x4", "plants 12x5"],
        # taller: a leak on a watch.
        ["alldoors 12x5", "camera 12x6", "daysuntil 6x6, opening 6x6", "plants 12x6"],
    ),
    "party": (
        ("light.pool",),
        ["scenes 12x2", "record 6x6, knob 6x6", "speakers 12x6", "lightcolors 12x4", "lock 12x2"],
        ["record 6x7, knob 6x7", "speakers 12x7", "lightcolors 12x5", "lock 12x3"],
    ),
    "pets": (
        (),
        ["petfeeder 6x5, count 6x5", "camera 12x6", "lock 12x2", "onfor 12x3", "sensor 6x4, daysuntil 6x4"],
        ["petfeeder 6x6, count 6x6", "lock 12x3", "camera 12x6", "sensor 6x5, daysuntil 6x5"],
    ),
    "pool": (
        (),
        # The mower of the page's own line, which the mock has no tile of.
        ["pool 12x5", "toggle 6x3, toggle 6x3", "lightcolors 12x4", "plants 12x5", "valve 6x4, awning 6x4", "vacuum 12x2"],
        ["pool 12x6", "toggle 12x3", "lightcolors 12x5", "plants 12x6", "valve 12x3"],
    ),
    "upkeep": (
        ("binary_sensor.kitchen_leak",),
        ["updates 12x2", "batteries 12x4", "trashday 6x4, daysuntil 6x4", "internet 6x5, printer 6x5", "opening 12x2", "sliderun 12x2"],
        ["batteries 12x6", "updates 12x3", "trashday 6x5, daysuntil 6x5", "sliderun 12x3"],
    ),
}


def _rows(lib, home, page) -> list[str]:  # noqa: F811
    rows: dict[int, list[str]] = {}
    for tile in page["items"]:
        _, row, cols, high = _place(tile)
        rows.setdefault(row, []).append(f"{_face(lib, home, tile)} {cols}x{high}")
    return [", ".join(rows[row]) for row in sorted(rows)]


def _tiles(lib, home, page, face: str) -> list[dict[str, Any]]:  # noqa: F811
    return [tile for tile in page["items"] if _face(lib, home, tile) == face]


@pytest.mark.parametrize("name", _NAMES)
def test_the_mocks_house_gives_the_mocks_page(lib, name: str) -> None:  # noqa: F811
    without, phone, watch = _MOCKS[name]
    home = _full(lib, without)
    for kind, drawn in (("iphone", phone), ("watch", watch)):
        page = _page(lib, home, name, kind)
        assert _rows(lib, home, page) == drawn, kind
        assert _faults(lib, home, page, kind) == []
        assert (page["name"], page["switcherIcon"]) == (lib.tiles.PAGES[name]["name"], lib.tiles.PAGES[name]["icon"])


@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize("name", _NAMES)
def test_the_whole_house_keeps_to_the_table(lib, name: str, kind: str) -> None:  # noqa: F811
    home = _full(lib)
    page = _page(lib, home, name, kind)
    assert _faults(lib, home, page, kind) == []
    faces = {_face(lib, home, tile) for tile in page["items"]}
    # The other lights of a room are plain ones.
    assert faces <= {*lib.tiles.PAGES[name]["faces"][kind], "light"}


def test_they_come_after_the_thirteen_and_the_home_is_ready_for_all(lib) -> None:  # noqa: F811
    assert tuple(lib.tiles.PAGES)[13:23] == _NAMES == tuple(lib.more.MORE_LAYOUTS) == tuple(lib.more.MORE_WHY)
    pages = lib.pages.page_choices(_full(lib), looks=False, subjects=False)
    assert len(pages) == 23 and all(page["ready"] for page in pages)


def test_no_words_have_a_long_dash(lib) -> None:  # noqa: F811
    home = _full(lib)
    said = json.dumps([lib.pages.page_choices(home), *(_page(lib, home, name, kind) for name in _NAMES for kind in KINDS)], ensure_ascii=False)
    assert not re.search("[\u2013\u2014]", said)


# ── Right Now ────────────────────────────────────────────────────────────


def _rules(page) -> dict[str, Any]:
    out = {}
    for tile in page["items"]:
        rule = tile.get("showWhen")
        key = tile["entityId"] if not tile["entityId"].startswith("live.") else tile["customLabel"]
        out[key] = tuple(rule.values()) if rule else tile.get("showWhenTemplate")
    return out


@pytest.mark.parametrize("kind", KINDS)
def test_right_now_shows_each_thing_only_while_it_goes_on(lib, kind: str) -> None:  # noqa: F811
    rules = _rules(_page(lib, _full(lib), "now", kind))
    assert [key for key, rule in rules.items() if rule is None] == ["house.check"], "one quiet tile, always there"
    assert list(rules)[-1] == "house.check"
    assert rules["cover.garage"] == ("cover.garage", "neq", "closed")
    assert rules["lock.front_door"] == ("lock.front_door", "neq", "locked")
    assert rules["binary_sensor.patio_door"] == ("binary_sensor.patio_door", "eq", "on")
    assert rules["timer.pasta"] == ("timer.pasta", "neq", "idle"), "a paused one has to be found again"
    assert rules["media_player.living_room"] == ("media_player.living_room", "eq", "playing")
    if kind == "iphone":
        assert rules["camera.front_door"] == ("binary_sensor.front_door_visitor", "eq", "on")
    assert rules["Packages"] == "{{ states('sensor.packages_today') | float(0) > 0 or states('sensor.packages_transit') | float(0) > 0 }}"
    assert "is_state('calendar.trash', 'on')" in rules["Trash Day"] and "'start_time'" in rules["Trash Day"]


def test_the_rules_are_ones_both_apps_read(lib) -> None:  # noqa: F811
    keys = json.loads((lib_dir() / "page_keys.json").read_text())
    text = json.dumps(keys)
    page = _page(lib, _full(lib), "now", "iphone")
    for tile in page["items"]:
        rule = tile.get("showWhen")
        assert not (rule and "showWhenTemplate" in tile), "a tile has one of them"
        if rule:
            assert list(rule) == ["entityId", "comparisonOperator", "state"]
            assert f'"{rule["comparisonOperator"]}"' in text and isinstance(rule["state"], str)
        assert len(tile.get("showWhenTemplate", "")) < 4096
    assert sum("showWhenTemplate" in tile for tile in page["items"]) <= 6, "a device follows 100 of them at most"


def lib_dir():
    import test_home_map_page_add as base

    return base._PKG_DIR


@pytest.mark.parametrize(
    ("state", "runs"),
    [
        ("run", True), ("Running", True), ("washing", True), ("rinse", True), ("spin_dry", True), ("pause", True), ("drying", True),
        ("off", False), ("power_off", False), ("idle", False), ("not_running", False), ("finished", False), ("run_completed", False),
        ("end", False), ("cycle-complete", False), ("delay_start", False), ("unavailable", False), ("unknown", False), ("Ready", False),
        ("no_program", False), ("none", False),
    ],
)
def test_a_machine_runs_when_its_word_is_none_for_doing_nothing(lib, state: str, runs: bool) -> None:  # noqa: F811
    rule = _rules(_page(lib, _full(lib), "now", "watch"))["sensor.washer_status"]
    pattern = re.fullmatch(r"\{\{ states\('sensor\.washer_status'\) \| lower is not search\('(.+)'\) \}\}", rule)
    assert pattern and "\\" not in pattern[1]
    assert (re.search(pattern[1], state.lower()) is None) is runs


def test_the_other_ways_a_machine_says_that_it_runs(lib) -> None:  # noqa: F811
    plug = {"device_id": "d", "device_name": "Dryer"}
    home = _of(
        lib,
        thing("binary_sensor.washer", "Washer", None, "off", device_class="running"),
        thing("switch.dryer", "Dryer", None, "on", device_class="outlet", **plug),
        thing("sensor.dryer_power", "Dryer Power", None, "0.4", {"unit_of_measurement": "kW"}, device_class="power", **plug),
        thing("sensor.dishwasher_left", "Dishwasher Time Left", None, "0", {"unit_of_measurement": "min"}, device_class="duration"),
        thing("sensor.oven_end", "Oven Finish", None, "unknown", device_class="timestamp"),
    )
    rules = _rules(_page(lib, home, "now", "iphone"))
    assert rules["binary_sensor.washer"] == ("binary_sensor.washer", "eq", "on")
    assert rules["switch.dryer"] == ("sensor.dryer_power", "gt", "0.01")
    assert rules["sensor.dishwasher_left"] == ("sensor.dishwasher_left", "gt", "0")
    assert rules["sensor.oven_end"] == "{{ as_timestamp(states('sensor.oven_end'), 0) > as_timestamp(now()) }}"


def test_what_a_rule_cannot_say_is_always_there(lib) -> None:  # noqa: F811
    timer = thing("timer.a", "Eggs", None, "idle")
    words = _of(lib, timer, thing("sensor.bins", "Bins", None, "Recycling in 2 days"), thing("sensor.packages_in_transit", "Packages In Transit", None, "two"))
    assert _rules(_page(lib, words, "now", "watch")) == {
        "timer.a": ("timer.a", "neq", "idle"), "Packages": None, "Trash Day": None, "house.check": None,
    }
    days = _of(
        lib, timer, thing("sensor.bin", "Bin", None, "2026-12-27", device_class="date"), thing("sensor.paper_bin", "Paper Bin", None, "3"),
        thing("binary_sensor.door_package", "Package Detected", None, "off"),
    )
    rules = _rules(_page(lib, days, "now", "watch"))
    assert rules["Packages"] == ("binary_sensor.door_package", "eq", "on")
    assert rules["Trash Day"].startswith("{{ -86400 < as_timestamp(states('sensor.bin'), 0)") and "float(99) <= 1" in rules["Trash Day"]


def test_no_camera_is_there_all_day(lib) -> None:  # noqa: F811
    home = _full(lib, ("binary_sensor.front_door_visitor",))
    assert not _tiles(lib, home, _page(lib, home, "now", "iphone"), "camera"), "motion at the door is nobody at the door"


# ── a page of one room ───────────────────────────────────────────────────


def test_the_rooms_that_are_offered(lib) -> None:  # noqa: F811
    home = _full(lib)
    pages = {page["kind"]: page for page in lib.pages.page_choices(home)}
    first = {"office": "office", "nursery": "nursery", "guests": "guest_room"}
    for name in _ROOM_PAGES:
        ask = pages[name]["ask"]
        assert (ask["what"], ask["send"], ask["options"][0]["id"]) == ("room", "area_id", first[name])
        assert {option["id"] for option in ask["options"]} == {area["id"] for area in MORE_AREAS} - {"outside", "pool"}
    assert "ask" not in pages["shades"] and "ask" not in pages["now"]
    # The baby and the guests get the main bedroom late.
    assert [option["id"] for option in pages["guests"]["ask"]["options"]][:2] == ["guest_room", "nursery"]
    # An office is known by its lamp's name too.
    studio = _of(lib, thing("light.desk", "Desk Lamp", "a"), thing("light.b", "Lamp", "b"),
                 areas=[{"id": "b", "name": "Living Room"}, {"id": "a", "name": "Loft"}])
    ask = lib.pages.page_asks(studio, "office")
    assert [option["id"] for option in ask["options"]] == ["a", "b"]


@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize("name", _ROOM_PAGES)
def test_a_page_of_one_room_never_looks_into_another(lib, name: str, kind: str) -> None:  # noqa: F811
    home = _full(lib)
    for area in MORE_AREAS[:-1]:
        page = _page(lib, home, name, kind, pick=area["id"])
        assert _faults(lib, home, page, kind) == []
        text = json.dumps(page["items"])
        for camera in home.cameras():
            if name == "guests" or camera["area_id"] not in (area["id"], None):
                assert camera["id"] not in text, (area["id"], camera["id"])
        # What a nursery tile finds by itself is of its room.
        for tile in _tiles(lib, home, page, "nursery"):
            assert tile["live"]["set"] == {"area": lib.pages.page_asks(home, name)["options"][0]["id"] if area["id"] == "outside" else area["id"]}
        if name == "guests":
            assert not re.search(r'"(lock|alarm_control_panel|camera)\.|cover\.(garage|gate)|house\.', text)
            assert not {_face(lib, home, tile) for tile in page["items"]} & {"lock", "garagedoor", "bolt", "letin", "alldoors", "alarm", "camera", "still"}


def test_a_monitor_in_no_room_is_the_nurserys(lib) -> None:  # noqa: F811
    things = [
        thing("light.a", "Lamp", "n"), thing("light.b", "Lamp", "k"), thing("camera.baby", "Baby Monitor", None, "idle"),
        thing("camera.kitchen", "Kitchen", "k", "idle"), thing("camera.loose", "Drive", None, "idle"),
    ]
    home = _of(lib, *things, areas=[{"id": "k", "name": "Kitchen"}, {"id": "n", "name": "Nursery"}])
    tile = _tiles(lib, home, _page(lib, home, "nursery", "watch"), "nursery")[0]
    assert tile["live"] == {"face": "nursery", "set": {"area": "n"}, "with": {"camera": "camera.baby"}}
    assert not _tiles(lib, home, _page(lib, home, "nursery", "watch", pick="k"), "nursery")[0]["live"].get("with")


# ── what may not happen ──────────────────────────────────────────────────


def test_nothing_that_opens_the_house_runs_by_one_touch(lib) -> None:  # noqa: F811
    home = _full(lib)
    opens = re.compile(r"^(lock\.|cover\.(garage|gate))")
    for name in _NAMES:
        for kind in KINDS:
            for tile in _page(lib, home, name, kind)["items"]:
                face = _face(lib, home, tile)
                if opens.search(tile["entityId"]):
                    assert face in ("lock", "garagedoor"), "it opens with a slide"
                    assert "set" not in tile.get("live", {}), "and its way of opening is the face's own"
                listed = [one for value in tile.get("live", {}).get("with", {}).values() for one in ([value] if isinstance(value, str) else value)]
                if any(opens.search(one) for one in listed):
                    assert face == "alldoors", "Lock all only closes"
                assert "script.nursery_door" not in listed


@pytest.mark.parametrize(
    ("name", "opens"),
    [
        *((name, True) for name in (
            "Garagentor", "Tor", "Haustür", "Haustuer", "Türöffner", "Hoftor öffnen", "Schiebetor", "Parktor", "Porte d'entrée",
            "Portail", "Déverrouiller", "Puerta", "Portón", "Abrir garaje", "Cancello", "Apri porta", "Voordeur", "Tuinpoort",
            "Deuropener", "Portão", "Ytterdörr", "Öppna", "Hoveddør", "Garasjeport", "Åpne", "Brama wjazdowa", "Drzwi", "Otwórz",
        )),
        *((name, False) for name in (
            "Monitor", "Motor", "Ventilator", "Radiator", "Projektor", "Kontor", "Stor lampa", "Support", "Store", "Natur",
        )),
    ],
)
def test_what_opens_the_house_is_known_in_other_languages(lib, name: str, opens: bool) -> None:  # noqa: F811
    areas = [{"id": "o", "name": "Office"}, {"id": "n", "name": "Nursery"}, {"id": "h", "name": "Hall"}]
    home = _of(
        lib, thing("light.o", "Lamp", "o"), thing("light.n", "Lamp", "n"), thing("lock.h", "Front", "h", "locked"),
        thing("switch.a", name, "o"), thing("script.a", name, "n", "off"), thing("automation.a", f"Vacation {name}"), areas=areas,
    )
    shown = lambda page, entity_id: entity_id in json.dumps(_page(lib, home, page, "iphone")["items"])
    assert [shown("office", "switch.a"), shown("nursery", "script.a"), shown("away", "automation.a")] == [not opens] * 3


def test_vacation_takes_only_an_automation_whose_name_says_so(lib) -> None:  # noqa: F811
    door = thing("lock.a", "Front", "h", "locked")
    areas = [{"id": "h", "name": "Hall"}]

    def shown(*things) -> list[str]:
        home = _of(lib, door, *things, areas=areas)
        return [tile["entityId"] for tile in _page(lib, home, "away", "iphone")["items"] if tile["entityId"].startswith(("automation.", "input_boolean."))]

    assert shown(thing("automation.a", "Lights At Sunset"), thing("automation.b", "Unlock Door When Vacation Ends")) == []
    assert shown(thing("input_boolean.vacation", "Vacation Mode"), thing("automation.c", "Away Lights")) == ["input_boolean.vacation"]
    assert shown(thing("input_boolean.v", "Vacation"), thing("automation.d", "Vacation Lights")) == ["automation.d"]


def test_the_counters_and_the_dates_have_their_names(lib) -> None:  # noqa: F811
    home = _full(lib)
    count = lambda name: _tiles(lib, home, _page(lib, home, name, "watch"), "count")[0]["live"]["set"]
    assert count("pets") == {"name": "Walks", "look": "paw", "of": 4}
    assert count("nursery") == {"name": "Bottles", "look": "drop"}
    date = lambda home, name: _tiles(lib, home, _page(lib, home, name, "iphone"), "daysuntil")[0]
    assert [date(home, name)["live"]["set"] for name in ("away", "pets", "upkeep")] == [{"name": "Home"}, {"name": "Vet"}, {"name": "New filter"}]
    # A date there is already is taken.
    rows, states = full_home()
    row, state = thing("input_datetime.filter", "Furnace Filter", None, "2027-01-12", {"has_date": True})
    clock, noon = thing("input_datetime.filter_time", "Filter Time", None, "12:00:00", {"has_date": False})
    known = _home(lib, [clock, row, *rows], {**states, row["id"]: state, clock["id"]: noon}, MORE_AREAS, FLOORS, ENERGY)
    assert date(known, "upkeep")["entityId"] == "input_datetime.filter" and "live" not in date(known, "upkeep")


def test_what_a_tile_finds_by_itself_is_not_written(lib) -> None:  # noqa: F811
    """So the battery of a new sensor shows without anybody changing the page."""
    home = _full(lib)
    page = _page(lib, home, "upkeep", "iphone")
    assert [_tiles(lib, home, page, face)[0]["live"] for face in ("batteries", "updates", "trashday", "internet")] == [
        {"face": "batteries"}, {"face": "updates"}, {"face": "trashday"}, {"face": "internet"},
    ]
    assert _tiles(lib, home, _page(lib, home, "pool", "watch"), "plants")[0]["live"] == {"face": "plants"}
    assert _tiles(lib, home, page, "sliderun")[0]["entityId"] == "button.router_restart"
    feeder = _tiles(lib, home, _page(lib, home, "pets", "watch"), "petfeeder")[0]
    assert (feeder["entityId"], feeder["customLabel"]) == ("button.feeder_feed", "Cat Feeder")


# ── what a page takes for its own ────────────────────────────────────────


@pytest.mark.parametrize("kind", KINDS)
def test_only_the_pools_pump_is_on_the_pool_page(lib, kind: str) -> None:  # noqa: F811
    areas = [{"id": "p", "name": "Pool"}, {"id": "l", "name": "Living Room"}, {"id": "g", "name": "Garden"}]
    pool = thing("climate.ph", "Heater", "p", "heat")
    others = [
        thing("switch.aq", "Aquarium Pump", "l"), thing("switch.hw", "Hot Water Recirculation Pump"), thing("switch.any", "Pump", "l"),
        thing("switch.irrigation_pump", "Irrigation Pump", "p"), thing("switch.pond", "Pond Pump", "p"),
    ]

    def shown(*things) -> tuple[Any, list[str]]:
        home = _of(lib, *things, areas=areas)
        page = _page(lib, home, "pool", kind)
        tile = _tiles(lib, home, page, "pool")[0]
        found = lib.tiles.role_found("pool", "pump", home.places(home.by_id[tile["entityId"]]))
        return tile.get("live", {}).get("with", {}).get("pump") or next(iter(found), None), [
            one["entityId"] for one in page["items"] if one["entityId"].startswith("switch.")
        ]

    # The one that waters is there once, as a valve.
    assert shown(pool, *others) == (None, ["switch.irrigation_pump"])
    assert shown(pool, *others, thing("switch.f", "Filter Pump")) == ("switch.f", ["switch.f", "switch.irrigation_pump"])
    assert shown(pool, *others, thing("switch.g", "Pool Pump", "g")) == ("switch.g", ["switch.g", "switch.irrigation_pump"])
    assert shown(pool, *others, thing("switch.p", "Pump", "p")) == ("switch.p", ["switch.p", "switch.irrigation_pump"])


@pytest.mark.parametrize("kind", KINDS)
def test_a_nurserys_sounds_are_a_babys(lib, kind: str) -> None:  # noqa: F811
    def keys(*things) -> list[str]:
        home = _of(lib, thing("light.n", "Lamp", "n"), *things, areas=[{"id": "n", "name": "Nursery"}, {"id": "k", "name": "Kitchen"}])
        return [one for tile in _tiles(lib, home, _page(lib, home, "nursery", kind), "fourkeys") for one in tile["live"]["with"]["keys"]]

    loose = [
        thing("switch.rachio_rain_delay", "Rachio Rain Delay"), thing("media_player.sound_bar", "Sound Bar"),
        thing("switch.siren_sound", "Hub Sound"), thing("script.k", "White Noise", "k"),
    ]
    assert keys(*loose) == []
    assert keys(*loose, thing("script.a", "Baby Rain"), thing("switch.b", "White Noise"), thing("script.c", "Rain", "n")) == [
        "script.a", "script.c", "switch.b",
    ]


def test_a_speaker_music_assistant_has_too_is_one(lib) -> None:  # noqa: F811
    areas = [{"id": "k", "name": "Kitchen"}, {"id": "b", "name": "Bath"}, {"id": "d", "name": "Bedroom"}]
    player = lambda key, name, area, platform: thing(f"media_player.{key}", name, area, "playing", {"supported_features": 4}, platform=platform)
    home = _of(
        lib, player("kitchen", "Kitchen", "k", "sonos"), player("kitchen_2", "Kitchen", None, "music_assistant"),
        # Which of these two it is nobody knows, so none goes.
        player("box_b", "Box", "b", "cast"), player("box_d", "Box", "d", "cast"), player("box", "Box", None, "music_assistant"),
        areas=areas,
    )
    assert [row["id"] for row in home.speakers()] == ["media_player.kitchen_2", "media_player.box_d", "media_player.box_b", "media_player.box"]
    assert home.speaker("k")["id"] == "media_player.kitchen_2" and home.speaker("b")["id"] == "media_player.box_b"
    party = _tiles(lib, home, _page(lib, home, "party", "watch"), "speakers")[0]["live"]["with"]["speakers"]
    assert "media_player.kitchen_2" in party and "media_player.kitchen" not in party
    # One that is offline gives way to the speaker itself.
    row, state = player("kitchen_2", "Kitchen", None, "music_assistant")
    gone = _of(lib, player("kitchen", "Kitchen", "k", "sonos"), (row, {**state, "state": "unavailable"}), areas=areas)
    assert [row["id"] for row in gone.speakers()] == ["media_player.kitchen"]


@pytest.mark.parametrize("kind", KINDS)
def test_how_full_a_bin_is_is_no_trash_day(lib, kind: str) -> None:  # noqa: F811
    def trash(*things) -> list[Any]:
        home = _of(lib, thing("timer.a", "Eggs", None, "idle"), thing("binary_sensor.l", "Leak", None, "off", device_class="moisture"), *things)
        return [
            tile.get("showWhenTemplate", "") for name in ("now", "upkeep")
            for tile in _tiles(lib, home, _page(lib, home, name, kind), "trashday")
        ]

    percent = {"unit_of_measurement": "%"}
    drawer = thing("sensor.lr_waste", "Litter-Robot Waste Drawer", None, "45", percent)
    full = thing("sensor.kitchen_bin", "Kitchen Bin", None, "45", percent)
    assert trash(drawer, full, thing("sensor.lr_words", "Litter Robot Waste", None, "ok")) == []
    now, upkeep = trash(drawer, full, thing("sensor.paper", "Paper Bin", None, "3", {"unit_of_measurement": "days"}))
    assert "sensor.paper" in now and "sensor.lr_waste" not in now and "sensor.kitchen_bin" not in now and upkeep == ""


# ── other homes ──────────────────────────────────────────────────────────


def test_every_thing_of_the_house_can_be_missing(lib) -> None:  # noqa: F811
    rows, _ = full_home()
    for domain in sorted({row["id"].split(".")[0] for row in rows}):
        only = tuple(row["id"] for row in rows if row["id"].split(".")[0] == domain)
        _check_every_page(lib, _full(lib, only))
        _check_every_page(lib, _full(lib, tuple(row["id"] for row in rows if row["id"] not in only)))
    pages = [(name, kind) for name in _NAMES for kind in KINDS]
    for row in rows:
        home = _full(lib, (row["id"],))
        for name, kind in pages:
            page = _page(lib, home, name, kind)
            assert page["items"] and _faults(lib, home, page, kind) == [], (row["id"], name, kind)


def test_a_small_home(lib) -> None:  # noqa: F811
    home = _of(
        lib,
        thing("light.lamp", "Lamp", "studio", attributes={"supported_color_modes": ["onoff"]}),
        thing("light.desk", "Desk", "studio", attributes=dict(DIM)),
        thing("media_player.box", "Box", "studio", "off"),
        thing("lock.door", "Door", "studio", "locked"),
        areas=[{"id": "studio", "name": "Studio"}],
    )
    pages = _check_every_page(lib, home)
    ready = [page["kind"] for page in lib.pages.page_choices(home) if page["ready"]]
    assert [kind for kind in ready if kind in _NAMES] == ["now", "office", "nursery", "guests", "away", "party"]
    rows = lambda name, kind="iphone": _rows(lib, home, pages[name, kind])
    assert rows("now", "watch") == ["lock 12x3", "player 12x3", "house 12x3"]
    # One light alone is a low one, and the brightest guess is the one that dims.
    assert rows("office") == ["light 12x2", "light 12x2", "player 12x2"]
    assert rows("guests") == ["guestwifi 12x7", "lightlevels 12x3", "light 12x2"]
    # A speaker that takes no volume has no knob.
    assert rows("party") == ["record 12x6", "lock 12x2"]
    assert rows("away", "watch") == ["alldoors 12x5", "daysuntil 12x5"]


def test_an_empty_home_has_nothing_on_them(lib) -> None:  # noqa: F811
    home = _of(lib, areas=[{"id": "a", "name": "Office"}, {"id": "b", "name": "Nursery"}])
    choices = lib.pages.page_choices(home)
    assert not any(page["ready"] for page in choices) and all(page["why"] for page in choices)
    for name in _NAMES:
        for kind in KINDS:
            shown = _page(lib, home, name, kind)["items"]
            assert not shown or name in _ROOM_PAGES, name


def test_shades_that_only_open_and_close(lib) -> None:  # noqa: F811
    areas = [{"id": "living", "name": "Living Room"}, {"id": "bed", "name": "Bedroom"}, {"id": "terrace", "name": "Terrace"}]
    ends = lambda key, name, area, kind="shade": thing(f"cover.{key}", name, area, "open", dict(ONLY_ENDS), device_class=kind)
    home = _of(
        lib, ends("a", "Left", "living"), ends("b", "Right", "living"), ends("c", "Door", "living"), ends("d", "Blind", "bed", "blind"),
        ends("e", "Curtain", "bed", "curtain"), ends("f", "Awning", "terrace", "awning"),
        thing("cover.g", "Bedroom Thing", "bed", "closed"), areas=areas,
    )
    pages = _check_every_page(lib, home)
    for (name, kind), page in pages.items():
        for tile in page["items"]:
            face = _face(lib, home, tile)
            assert face not in ("shadeslider", "shadestops"), (name, kind)
            if name in _NAMES and face == "shade":
                raise AssertionError(f"{tile['entityId']} has no place between open and closed")
            if tile["entityId"] == "cover.g":
                assert face == "lock", "it never said what it is: it may be a gate"
    assert _rows(lib, home, pages["shades", "iphone"]) == [
        "shaderow 12x5", "head 12x1", "lock 4x6, shadebuttons 4x6, shadebuttons 4x6", "awning 12x4",
    ]
    assert _rows(lib, home, pages["shades", "watch"]) == [
        "shaderow 12x6", "shadebuttons 12x5", "curtain 6x6, lock 6x6", "awning 12x3",
    ]


def test_a_home_in_celsius(lib) -> None:  # noqa: F811
    """No page writes a temperature, so none can be of the wrong scale."""
    celsius = {"unit_of_measurement": "°C"}
    home = _of(
        lib,
        thing("light.n", "Baby Lamp", "n", attributes=dict(COLOR)), thing("climate.n", "Nursery", "n", "heat", {"supported_features": 1, "min_temp": 7, "max_temp": 30, "current_temperature": 20.5}),
        thing("sensor.n", "Nursery Temperature", "n", "20.5", celsius, device_class="temperature"),
        thing("sensor.pool", "Pool Temperature", "p", "27", celsius, device_class="temperature"),
        thing("sensor.fish", "Aquarium Temperature", "n", "25", celsius, device_class="temperature"),
        areas=[{"id": "n", "name": "Nursery"}, {"id": "p", "name": "Garden"}],
    )
    pages = _check_every_page(lib, home)
    for name in ("nursery", "guests", "office", "pool", "pets"):
        for kind in KINDS:
            for tile in pages[name, kind]["items"]:
                assert not {"temps", "low", "high"} & tile.get("live", {}).get("set", {}).keys()
    assert _rows(lib, home, pages["pool", "watch"]) == ["pool 12x6"], "a thermometer is enough"
    assert "heatpresets 12x3" in _rows(lib, home, pages["guests", "iphone"])


@pytest.mark.parametrize("count", [1, 2, 3, 5, 9, 40])
def test_any_number_of_them_fills_its_rows(lib, count: int) -> None:  # noqa: F811
    areas = [{"id": "o", "name": "Office"}, {"id": "p", "name": "Pool"}, *({"id": f"r{n}", "name": f"Room {n}"} for n in range(count))]
    things = [thing("sun.sun", "Sun", None, "above_horizon")]
    for n in range(count):
        for area in ("o", "p", f"r{n}"):
            things += [
                thing(f"light.{area}{n}", f"Lamp {area} {n}", area, attributes=dict(COLOR if n % 2 else DIM)),
                thing(f"cover.{area}{n}", f"Shade {area} {n}", area, "open", dict(SHADE if n % 3 else ONLY_ENDS), device_class="shade"),
                thing(f"cover.{area}{n}a", f"Awning {area} {n}", area, "open", dict(SHADE), device_class="awning"),
                thing(f"switch.{area}{n}", f"Pump {area} {n}", area), thing(f"climate.{area}{n}", f"Spa {area} {n}", area, "heat"),
                thing(f"media_player.{area}{n}", f"Speaker {area} {n}", area, "idle", {"supported_features": 4}),
                thing(f"binary_sensor.{area}{n}", f"Leak {area} {n}", area, "off", device_class="moisture"),
                thing(f"lock.{area}{n}", f"Cat Flap {area} {n}", area, "locked"),
                thing(f"timer.{area}{n}", f"Timer {area} {n}", None, "idle"), thing(f"script.{area}{n}", f"Script {area} {n}", area, "off"),
                thing(f"sensor.{area}{n}", f"Fish Tank {area} {n}", area, "20", {"unit_of_measurement": "°C"}, device_class="temperature"),
            ]
    home = _of(lib, *things, areas=areas)
    pages = _check_every_page(lib, home)
    most = {name: max(len(pages[name, kind]["items"]) for kind in KINDS) for name in _NAMES}
    assert most["now"] <= 8 + 8 + 1 + 4 + 4 + 3 + 2 + 1 and most["shades"] <= 24 + 26 + 5
    assert all(number <= 24 for name, number in most.items() if name not in ("now", "shades")), most
    if count <= 5:
        # Every window is on the page or on the row of a room.
        page = pages["shades", "iphone"]
        held = {tile["live"]["set"]["area"] for tile in _tiles(lib, home, page, "shaderow")}
        shown = {tile["entityId"] for tile in page["items"]}
        windows = [row for row in home.of("cover", classes={"shade"}) if row["area_id"] not in held]
        assert windows and {row["id"] for row in windows} <= shown or count == 1
