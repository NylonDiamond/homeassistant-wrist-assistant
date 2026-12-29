"""The six pages of ``live_pages_subjects.py``: laid out as the mocks show them,
offered to a home that has the thing or keeps the family book, suggested early
only when there is something in it, and never with a tile that starts a grill,
stops a server or opens the gate in the garden.

``_MOCKS`` is ``pages/subjects.js`` of the app repo's
``docs/new-subjects-mocks-2026-12`` in rows of ``face columns x rows``, from the
house of ``live_home_subject_rows.py``."""

from __future__ import annotations

import json
import re
from typing import Any

import pytest
from live_home_pages_rows import PAGE_ENERGY, PERCENT, PLAYS
from live_home_rows import DIM, FLOORS, thing
from live_home_subject_rows import BOOK, EMPTY_BOOK, SUBJECT_AREAS, game, subjects_home
from test_live_pages import _check_every_page, _face, _faults, _home, _of, _page, lib  # noqa: F401
from test_live_pages import KINDS as _KINDS
from test_live_pages_more import _rows, _tiles

_NAMES = ("gameday", "cookout", "chores", "health", "baby", "lab")
_OF_THE_BOOK = ("chores", "health", "baby")
_PATIO = [{"id": "patio", "name": "Patio"}]
_NURSERY = [{"id": "nursery", "name": "Nursery"}]

# A column of two tiles beside a high one is told as the row it starts in and
# the row its second one starts in.
_MOCKS: dict[str, tuple[list[str], list[str]]] = {
    "gameday": (
        ["stadiumboard 12x6", "homeline 12x2", "soundbar 12x2", "tubetv 6x6, receiptlist 6x10", "shelfstrip 6x4"],
        ["stadiumboard 12x8", "tubetv 6x7, littlehouse 6x7", "soundbar 12x3", "shelfstrip 12x4", "receiptlist 12x11"],
    ),
    "cookout": (
        ["grill 12x6", "eggtimer 6x6, realtank 6x6", "weather 12x3", "lampdots 12x2", "tunerdial 12x4"],
        ["grill 12x7", "eggtimer 6x7, realtank 6x7", "weather 12x3", "lampdots 12x3", "tunerdial 12x5"],
    ),
    "chores": (
        ["starchart 12x8", "chores 12x7", "familylines 12x6"],
        ["chores 12x8", "starchart 12x9", "familylines 12x7"],
    ),
    "health": (
        ["steadyriver 12x6", "medicines 12x6", "nightdive 12x4", "stepscale 6x3, hazeview 6x6", "handtally 6x3"],
        ["steadyriver 12x8", "medicines 12x8", "nightdive 12x6", "stepscale 12x4", "hazeview 12x5"],
    ),
    "baby": (
        ["babyday 12x8", "babylog 12x4", "camera 6x4, cozycat 6x6", "moonlamp 6x2", "sleepsounds 12x4"],
        ["babylog 12x10", "camera 12x6", "moonlamp 6x7, cozycat 6x7", "sleepsounds 12x5", "babyday 12x12"],
    ),
    "lab": (
        ["serverrack 12x5", "glowtubes 12x4", "internet 6x6, mothlamp 6x6", "updates 12x2", "inkbottles 12x5"],
        ["serverrack 12x6", "glowtubes 12x5", "internet 6x7, mothlamp 6x7", "updates 12x3", "inkbottles 12x7"],
    ),
}


def _full(lib, without: tuple[str, ...] = (), book=BOOK):  # noqa: F811
    rows, states = subjects_home(without)
    return _home(lib, rows, states, SUBJECT_AREAS, FLOORS, PAGE_ENERGY, book=book)


def _layout(lib, home, name: str, kind: str = "iphone", **more) -> list[str]:  # noqa: F811
    page = _page(lib, home, name, kind, **more)
    assert _faults(lib, home, page, kind) == []
    return _rows(lib, home, page)


def _choices(lib, home, **more):  # noqa: F811
    return {page["kind"]: page for page in lib.pages.page_choices(home, **more)}


@pytest.mark.parametrize("name", _NAMES)
def test_the_mocks_house_gives_the_mocks_page(lib, name: str) -> None:  # noqa: F811
    home = _full(lib)
    for kind, drawn in zip(_KINDS, _MOCKS[name], strict=True):
        page = _page(lib, home, name, kind)
        assert _rows(lib, home, page) == drawn, kind
        assert _faults(lib, home, page, kind) == []
        assert (page["name"], page["switcherIcon"]) == (lib.tiles.PAGES[name]["name"], lib.tiles.PAGES[name]["icon"])


@pytest.mark.parametrize("name", _NAMES)
def test_an_ipad_gets_the_iphones_page_made_to_fill(lib, name: str) -> None:  # noqa: F811
    home = _full(lib)
    page = _page(lib, home, name, "ipad")
    phone = _page(lib, home, name, "iphone")
    assert _faults(lib, home, page, "ipad") == []
    assert sorted(_face(lib, home, tile) for tile in page["items"]) == sorted(_face(lib, home, tile) for tile in phone["items"])


def test_they_come_last_and_the_table_says_what_is_on_them(lib) -> None:  # noqa: F811
    assert tuple(lib.tiles.PAGES)[42:] == _NAMES == tuple(lib.subjects.SUBJECT_LAYOUTS) == tuple(lib.subjects.SUBJECT_WHY)
    assert [lib.tiles.PAGES[name]["board"] for name in _NAMES] == list(range(80, 86))
    small = _of(
        lib, game("comets", "Comets", "PRE", "2027-01-03T18:00Z"), thing("todo.a", "Shopping", None, "2"), thing("person.ann", "Ann"),
        thing("light.a", "Lamp", "a", attributes=dict(DIM)), thing("light.b", "Lamp Two", "a", attributes=dict(DIM)),
        thing("sensor.meat", "Meat Probe", None, "120", {"unit_of_measurement": "°F"}, device_class="temperature"),
        thing("media_player.tv", "TV", "a", "off", {"supported_features": 4}, device_class="tv"),
        thing("calendar.home", "Home", None, "off"), thing("sensor.co2", "CO2", "a", "600", {"unit_of_measurement": "ppm"}, device_class="carbon_dioxide"),
        areas=[{"id": "a", "name": "Living Room"}], book=BOOK,
    )
    for home in (_full(lib), small):
        for name in _NAMES:
            for kind in _KINDS:
                faces = {_face(lib, home, tile) for tile in _page(lib, home, name, kind)["items"]}
                assert faces <= {*lib.tiles.PAGES[name]["faces"][kind]}, (name, kind)


def test_which_home_is_offered_them(lib) -> None:  # noqa: F811
    nothing = _choices(lib, _of(lib))
    assert {name: nothing[name].get("why") for name in _NAMES} == lib.subjects.SUBJECT_WHY
    # Every home keeps the book, so an empty one is enough for these.
    empty = _choices(lib, _of(lib, book=EMPTY_BOOK))
    assert {name for name in _NAMES if empty[name]["ready"]} == {*_OF_THE_BOOK}
    # A heater's or a fridge's thermometer is no grill, and a plain sensor no team.
    others = _choices(lib, _of(
        lib, thing("sensor.fridge", "Fridge Probe", None, "38", device_class="temperature"), thing("sensor.plain", "Comets", None, "IN"),
        thing("sensor.salt", "Salt Level", None, "38", dict(PERCENT)), book=EMPTY_BOOK,
    ))
    assert not any(others[name]["ready"] for name in ("gameday", "cookout", "lab"))
    assert all(page["ready"] for name, page in _choices(lib, _full(lib)).items() if name in _NAMES)


def test_the_familys_pages_are_early_only_with_something_in_them(lib) -> None:  # noqa: F811
    def order(book, *things):
        rows, states = subjects_home()
        if things:
            return [page["kind"] for page in lib.pages.page_choices(_of(lib, *things, book=book))]
        return [page["kind"] for page in lib.pages.page_choices(_home(lib, rows, states, SUBJECT_AREAS, FLOORS, PAGE_ENERGY, book=book))]

    lamp = thing("light.a", "Lamp")
    table = list(lib.tiles.PAGES)
    # A home with no child is never pushed to one, and still finds the pages last.
    assert order(EMPTY_BOOK, lamp) == table == order(None, lamp)
    assert order(BOOK)[:4] == ["home", "chores", "health", "baby"] and sorted(order(BOOK)) == sorted(table)
    assert order({**EMPTY_BOOK, "babies": ["babynoa2"]}, lamp)[:3] == ["home", "baby", "security"]
    sugar = thing("sensor.sugar", "Dexcom Glucose", None, "5.6", {"unit_of_measurement": "mmol/L"})
    assert order(EMPTY_BOOK, sugar)[:3] == ["home", "health", "security"]
    # The iPad's own pages stay before them, after Home.
    pad = [page["kind"] for page in lib.pad.pad_choices(_full(lib))]
    own = len(lib.pad.PAD_PAGES)
    assert pad[0] == "home" and pad[1 + own : 4 + own] == ["chores", "health", "baby"]


def test_an_app_from_before_them_is_not_offered_them(lib) -> None:  # noqa: F811
    home = _full(lib)
    assert not {*_NAMES} & _choices(lib, home, subjects=False).keys()
    assert len(_choices(lib, home, subjects=False)) == 42
    assert not {*_NAMES} & {page["kind"] for page in lib.pad.pad_choices(home, subjects=False)}
    for version, build, platform, kind, draws in (
        ("3.3.0", "8", "ios", "iphone", False), ("3.3.0", "9", "ios", "iphone", True), ("3.3.0", "9", None, "watch", True),
        ("3.3.1", "1", None, "watch", True), ("3.2.9", "99", None, "iphone", False), (None, None, None, "iphone", False),
        ("0.2.0", "9", "android", "iphone", False), ("3.3.0", "100000007", "wearos", "watch", True), ("3.3.0", "100000006", "wearos", "watch", False),
    ):
        assert lib.tiles.draws_subjects(version, build, platform, kind) is draws, (version, build, platform)


def test_what_is_asked(lib) -> None:  # noqa: F811
    pages = _choices(lib, _full(lib))
    assert {name for name in _NAMES if "ask" in pages[name]} == {"gameday", "baby"}
    team, room = pages["gameday"]["ask"], pages["baby"]["ask"]
    # The one that plays now comes first.
    assert (team["what"], team["send"], [one["id"] for one in team["options"]]) == ("team", "entity_ids", ["sensor.comets", "sensor.owls"])
    assert (room["what"], room["send"], room["options"][0]["id"]) == ("room", "area_id", "nursery")
    home = _full(lib)
    owls = _page(lib, home, "gameday", "iphone", pick="sensor.owls")
    assert owls["items"][0]["entityId"] == "sensor.owls"
    kids = {tile["entityId"] for tile in _page(lib, home, "baby", "iphone", pick="kids")["items"]}
    assert "camera.kids" in kids and "camera.nursery" not in kids


def test_the_next_game_is_before_one_that_is_over(lib) -> None:  # noqa: F811
    home = _of(
        lib, game("a", "A", "POST", "2026-12-28T01:15Z"), game("b", "B", "PRE", "2027-01-09T01:15Z"),
        game("c", "C", "PRE", "2027-01-02T01:15Z"), game("d", "D", "NOT_FOUND", "2027-01-01T01:15Z", team_abbr=None),
    )
    assert [row["id"] for row in lib.subjects.games(home)] == ["sensor.c", "sensor.b", "sensor.a", "sensor.d"]


# ── what is never on them ────────────────────────────────────────────────


def test_nothing_starts_a_grill_stops_a_server_or_opens_a_gate(lib) -> None:  # noqa: F811
    home = _full(lib)
    for name in _NAMES:
        for kind in (*_KINDS, "ipad"):
            page = _page(lib, home, name, kind)
            for tile in page["items"]:
                domain = tile["entityId"].split(".")[0]
                assert domain not in ("cover", "lock", "alarm_control_panel", "script", "scene", "button", "automation", "vacuum"), (name, tile["entityId"])
                assert domain != "switch" or _face(lib, home, tile) == "mothlamp", (name, tile["entityId"])
            assert "switch.smoker" not in json.dumps(page) and "patio_gate" not in json.dumps(page)


def test_what_looks_alike_is_left_out(lib) -> None:  # noqa: F811
    home = _full(lib, without=("switch.pi_hole", "sensor.propane_level", "sensor.propane_weight", "sensor.scale"))
    said = json.dumps([_page(lib, home, name, kind) for name in _NAMES for kind in _KINDS])
    # Of AdGuard only its protection, no oil on a cookout, and not what the cat weighs.
    for one in ("switch.adguard_parental", "sensor.oil_tank", "sensor.cat_weight", "calendar.birthdays"):
        assert one not in said, one
    # The heat of the grill itself is no probe.
    [grill] = _tiles(lib, home, _page(lib, home, "cookout", "iphone"), "grill")
    assert grill["live"]["with"] == {"probes": [f"sensor.smoker_probe_{at}" for at in range(1, 5)]}


def test_a_child_or_a_baby_is_told_only_by_id(lib) -> None:  # noqa: F811
    one = _full(lib, book={**EMPTY_BOOK, "kids": ["kidmia22"]})
    assert _layout(lib, one, "chores") == ["starchart 12x10", "chores 12x9", "familylines 12x6"]
    assert _layout(lib, one, "chores", "watch") == ["chores 12x13", "starchart 12x12", "familylines 12x7"]
    page = _page(lib, one, "chores", "iphone")
    # The chart is told whose it is; the list shows an only child by itself, and a second one later.
    assert [tile.get("live", {}).get("set") for tile in page["items"]] == [{"kid": "kidmia22"}, None, None]
    twins = _full(lib, book={**EMPTY_BOOK, "babies": ["babynoa2", "babyeli2"]})
    log = [tile["live"].get("set") for face in ("babylog", "babyday") for tile in _tiles(lib, twins, _page(lib, twins, "baby", "watch"), face)]
    assert log == [{"baby": "babynoa2"}] * 2
    # A tile that is about one of them says so to nobody outside the home.
    assert "set" not in lib.tiles.strip_secrets(page["items"][0])["live"]


# ── what steps in ────────────────────────────────────────────────────────


def test_an_empty_book_asks_for_the_first(lib) -> None:  # noqa: F811
    bare = _of(lib, book=EMPTY_BOOK)
    assert _layout(lib, bare, "chores") == ["chores 12x7", "starchart 12x8"] and _layout(lib, bare, "chores", "watch") == ["chores 12x8", "starchart 12x9"]
    assert _layout(lib, bare, "health") == ["medicines 12x7", "handtally 12x3"]
    assert _layout(lib, bare, "health", "watch") == ["medicines 12x8"]
    assert _layout(lib, bare, "baby") == ["babyday 12x8", "babylog 12x4"] and _layout(lib, bare, "baby", "watch") == ["babylog 12x10", "babyday 12x12"]


def test_one_calendar_is_the_familys_day(lib) -> None:  # noqa: F811
    home = _of(lib, thing("calendar.family", "Family", None, "off"), thing("calendar.bins", "Garbage", None, "off"), book=BOOK)
    assert _layout(lib, home, "chores")[-1] == "calendar 12x4" and _layout(lib, home, "chores", "watch")[-1] == "calendar 12x6"


def test_a_cookout_takes_the_grill_at_work_and_only_its_probes(lib) -> None:  # noqa: F811
    heat = {"unit_of_measurement": "°F"}
    meater = [
        thing("sensor.meater_internal", "Meat Probe Internal", None, "137", heat, device_class="temperature", device_id="meater"),
        # What is cooking, in words: no heat of any food.
        thing("sensor.meater_cooking", "Meat Probe Cooking", None, "Ribeye steak", device_id="meater"),
        thing("sensor.meater_state", "Meat Probe Cook state", None, "started", device_id="meater"),
    ]

    def probes(*rows: Any) -> list[str]:
        home = _of(lib, *rows)
        [grill] = _tiles(lib, home, _page(lib, home, "cookout", "iphone"), "grill")
        return grill["live"]["with"]["probes"]

    assert probes(*meater) == ["sensor.meater_internal"]
    smoker = [
        thing(f"sensor.smoker_{at}", f"Smoker Probe {at}", None, state, heat, device_class="temperature", device_id="smoker")
        for at, state in enumerate(("169", "155", "unavailable"), start=1)
    ]
    assert probes(*meater, *smoker) == [f"sensor.smoker_{at}" for at in (1, 2, 3)]
    # One that is off has no reading at all.
    off = [(row, {**state, "state": "unavailable"}) for row, state in smoker]
    assert probes(*meater, *off) == ["sensor.meater_internal"]
    # The name of the grill is in the names of its probes, and what is in its hopper is none.
    pellet = [
        thing(f"sensor.pellet_grill_{key}", f"Pellet Grill {name}", None, "160", heat, device_class="temperature", device_id="pellet")
        for key, name in (("probe_1", "Probe 1"), ("probe_2", "Probe 2"), ("pellet_level", "Pellet level"))
    ]
    assert probes(*pellet) == ["sensor.pellet_grill_probe_1", "sensor.pellet_grill_probe_2"]


def test_a_cookout_without_the_gas_the_lamps_or_the_music(lib) -> None:  # noqa: F811
    probe = thing("sensor.meat", "Meat Probe", None, "48", {"unit_of_measurement": "°C"}, device_class="temperature")
    assert _layout(lib, _of(lib, probe), "cookout") == ["grill 12x6"]
    timer = thing("timer.kitchen", "Kitchen", None, "idle")
    assert _layout(lib, _of(lib, probe, timer), "cookout") == ["grill 12x6", "eggtimer 12x6"]
    lamp = thing("light.patio", "Patio Lamp", "patio", attributes=dict(DIM))
    # A speaker whose sound level nothing can set is the plain player.
    radio = thing("media_player.patio", "Patio", "patio", "idle", {"supported_features": 1})
    assert _layout(lib, _of(lib, probe, lamp, radio, areas=_PATIO), "cookout") == ["grill 12x6", "light 12x2", "player 12x2"]
    # Lights and music of the garage or the kitchen are no part of it.
    inside = [{"id": "patio", "name": "Garage"}]
    assert _layout(lib, _of(lib, probe, lamp, radio, areas=inside), "cookout") == ["grill 12x6"]


def test_a_game_without_the_tv_or_the_list(lib) -> None:  # noqa: F811
    team = game("comets", "Comets", "PRE", "2027-01-03T18:00Z")
    assert _layout(lib, _of(lib, team), "gameday") == ["stadiumboard 12x6"]
    tv = thing("media_player.tv", "TV", "a", "off", {"supported_features": 4}, device_class="tv")
    living = [{"id": "a", "name": "Living Room"}]
    assert _layout(lib, _of(lib, team, tv, areas=living), "gameday") == ["stadiumboard 12x6", "soundbar 12x2", "tubetv 12x6"]
    lamps = [thing(f"light.{at}", f"Lamp {at}", "a", attributes=dict(DIM)) for at in range(2)]
    assert _layout(lib, _of(lib, team, *lamps, areas=living), "gameday") == ["stadiumboard 12x6", "lampdots 12x2"]
    # The list is as narrow as a till's slip, so it stands beside the TV.
    shop = thing("todo.shopping", "Shopping List", None, "4")
    assert _layout(lib, _of(lib, team, tv, shop, areas=living), "gameday") == ["stadiumboard 12x6", "soundbar 12x2", "tubetv 6x7, receiptlist 6x7"]


def test_health_without_a_sensor_starts_with_the_medicines(lib) -> None:  # noqa: F811
    home = _full(lib, without=("sensor.glucose",))
    assert _layout(lib, home, "health")[0] == "medicines 12x7" and _layout(lib, home, "health", "watch")[0] == "medicines 12x8"


def test_a_nursery_with_only_some_of_it(lib) -> None:  # noqa: F811
    lamp = thing("light.night", "Nursery Night Light", "nursery", attributes=dict(DIM))
    camera = thing("camera.crib", "Crib", "nursery", "idle")
    warm = thing("climate.nursery", "Nursery", "nursery", "heat", {"supported_features": 1})
    top = ["babyday 12x8", "babylog 12x4"]
    for things, rows in (
        ((lamp, warm), ["moonlamp 6x5, cozycat 6x5"]), ((camera, lamp), ["camera 12x5", "moonlamp 12x2"]),
        ((lamp,), ["moonlamp 12x2"]), ((camera, warm), ["camera 6x5, cozycat 6x5"]), ((), []),
    ):
        assert _layout(lib, _of(lib, *things, areas=_NURSERY, book=BOOK), "baby") == top + rows


def test_a_lab_with_only_an_ad_blocker(lib) -> None:  # noqa: F811
    hole = thing("switch.pi_hole", "Pi-hole", None, "on")
    house = thing("sensor.house_power", "House Power", None, "900", {"unit_of_measurement": "W"}, device_class="power")
    # The power of the whole house says nothing of a rack.
    assert _layout(lib, _of(lib, hole, house), "lab") == ["mothlamp 12x6"]
    assert _layout(lib, _of(lib, hole, house), "lab", "watch") == ["mothlamp 12x7"]


def test_every_thing_of_the_house_can_be_missing(lib) -> None:  # noqa: F811
    rows, states = subjects_home()
    ids = [row["id"] for row in rows]
    # What none of the six pages looks at changes nothing on them.
    seen = json.dumps([_page(lib, _full(lib), name, kind) for name in _NAMES for kind in _KINDS])

    def check(without: set[str], book=BOOK) -> None:
        kept = [row for row in rows if row["id"] not in without]
        home = _home(lib, kept, {row["id"]: states[row["id"]] for row in kept}, SUBJECT_AREAS, FLOORS, PAGE_ENERGY, book=book)
        for name in _NAMES:
            for kind in _KINDS:
                page = _page(lib, home, name, kind)
                assert _faults(lib, home, page, kind) == [], (name, kind, without if len(without) < 9 else len(without))

    for domain in sorted({one.split(".")[0] for one in ids}):
        only = {one for one in ids if one.split(".")[0] == domain}
        check(only)
        check(set(ids) - only, EMPTY_BOOK)
    for one in ids:
        if f'"{one}"' in seen:
            check({one})


@pytest.mark.parametrize("count", (1, 2, 3, 5, 8))
def test_any_number_of_things_fills_its_rows(lib, count: int) -> None:  # noqa: F811
    things = [thing("weather.home", "Home", None, "sunny")]
    for at in range(count):
        things += [
            game(f"t{at}", f"Team {at}", "PRE", f"2027-01-0{at + 1}T18:00Z"), thing(f"person.p{at}", f"P{at}"),
            thing(f"sensor.probe_{at}", f"Smoker Probe {at}", "patio", "150", {"unit_of_measurement": "°F"}, device_class="temperature"),
            thing(f"light.p{at}", f"String {at}", "patio", attributes=dict(DIM)), thing(f"timer.t{at}", f"Timer {at}", None, "idle"),
            thing(f"calendar.c{at}", f"C{at}", None, "off"), thing(f"camera.n{at}", f"Crib {at}", "nursery", "idle"),
            thing(f"light.n{at}", f"Nursery {at}", "nursery", attributes=dict(DIM)),
            thing(f"media_player.n{at}", f"Nursery Speaker {at}", "nursery", "idle", dict(PLAYS), device_class="speaker"),
            thing(f"switch.pi_hole_{at}", f"Pi-hole {at}", None, "on"),
            thing(f"sensor.ink_{at}", f"Printer Ink {at}", None, "40", dict(PERCENT)),
        ]
    book = {key: [f"{key}{at}" for at in range(count)] for key in EMPTY_BOOK}
    _check_every_page(lib, _of(lib, *things, areas=[*_PATIO, *_NURSERY], book=book))


def test_no_words_have_a_long_dash(lib) -> None:  # noqa: F811
    home = _full(lib)
    said = json.dumps([lib.pages.page_choices(home), *(_page(lib, home, name, kind) for name in _NAMES for kind in _KINDS)], ensure_ascii=False)
    assert not re.search("[\u2013\u2014]| - ", said)
    said = json.dumps([lib.tiles.PAGES[name] for name in _NAMES], ensure_ascii=False)
    assert not re.search("[\u2013\u2014]| - ", said)
