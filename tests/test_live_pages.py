"""The ready-made pages of live tiles (``live_pages.py``, ``live_home.py``,
``live_tiles.py``): the mocks' pages from the mocks' house, and homes that are
small, empty, very big and odd.

``tests/fixtures/live_pages/page_rows.json`` holds every page of the mocks'
houses (``live_home_rows.py`` and the ones beside it) in rows of ``face columns
x rows``, to read what a change does to a page. ``pages.json`` holds the pages
whole. Write them again with ``WA_UPDATE_FIXTURES=1 pytest tests/test_live_pages*.py``
and look at the pages that changed (``frontend/dev/shot-pages.mjs``).
"""

from __future__ import annotations

import asyncio
import json
import os
import types
from collections import Counter
from pathlib import Path
from typing import Any

import pytest
import test_home_map_page_add as base
from live_home_more_rows import MORE_AREAS, full_home
from live_home_pages_rows import HOURLY, PAGE_AREAS, PAGE_ENERGY, pages_home
from live_home_rows import AREAS, DIM, ENERGY, FLOORS, mock_home, thing
from live_home_subject_rows import BOOK, SUBJECT_AREAS, subjects_home

_ROOT = Path(__file__).resolve().parents[1]
_FIXTURES = Path(__file__).resolve().parent / "fixtures" / "live_pages"
_PAGES_FILE = _FIXTURES / "pages.json"
_ROWS_FILE = _FIXTURES / "page_rows.json"
_NAMES = (
    "home", "security", "night", "climate", "tv", "lights", "cleaning", "energy", "family", "morning", "kitchen", "outside", "car",
)
KINDS = ("iphone", "watch")
# The map of the mocks' house, with its living room and its kitchen on it.
HOME_MAP = json.loads((_ROOT / "tests" / "fixtures" / "home_map" / "basic.json").read_text())

# What a mock page leaves out of its own house. The page here shows it too.
_MOCK_LEAVES_OUT = {"security": ("lock.shed", "cover.gate")}


@pytest.fixture(scope="module")
def lib():
    with base._loaded():
        for name in ("starter_page", "new_tile", "energy_settings", "ready_page"):
            base._load(name)
        tiles = base._load("live_tiles")
        home, _maker, _rows, more, looks, subjects, pages, fill, pad = (
            base._load(name)
            for name in (
                "live_home", "live_page_maker", "live_rows", "live_pages_more", "live_pages_looks", "live_pages_subjects",
                "live_pages", "pad_fill", "live_pages_pad",
            )
        )
        pad_pages = base._load("pad_pages")
        yield types.SimpleNamespace(pad_pages=pad_pages, tiles=tiles, home=home, pages=pages, more=more, looks=looks, subjects=subjects, fill=fill, pad=pad, ready=__import__("sys").modules[f"{base._PKG}.ready_page"])


def _ids():
    count = 0

    def make() -> str:
        nonlocal count
        count += 1
        return f"00000000-0000-4000-8000-{count:012x}"

    return make


def _home(lib, rows=None, states=None, areas=AREAS, floors=FLOORS, energy=ENERGY, without=(), book=None, hourly=()):
    if rows is None:
        rows, states = mock_home(without)
    return lib.home.Home(rows, states, areas, floors, energy, book, hourly)


def _of(lib, *things, areas=(), energy=None, book=None, hourly=()):
    rows, states = [row for row, _ in things], {row["id"]: state for row, state in things}
    return _home(lib, rows, states, list(areas), [], energy, book=book, hourly=hourly)


def _page(lib, home, name, kind, **more):
    if kind == "ipad":
        return lib.pad.pad_page(home, name, "p", _ids(), **{"home_map": HOME_MAP, **more})
    return lib.pages.live_page(home, name, "p", _ids(), kind, **more)


def _face(lib, home, tile) -> str:
    live = tile.get("live", {})
    if tile.get("tileControl") == "player":
        return "player"
    if tile.get("tileControl") != "live":
        return "button"
    return live.get("face") or lib.tiles.first_face(home.by_id.get(tile["entityId"], {"id": tile["entityId"]}))


def _place(tile) -> tuple[int, int, int, int]:
    return tile["gridCol"], tile["gridRow"], tile["colSpan"], tile["rowSpan"]


def _rows(lib, home, page) -> list[str]:
    """The tiles by the row they start in."""
    rows: dict[int, list[str]] = {}
    for tile in page["items"]:
        _, row, cols, high = _place(tile)
        rows.setdefault(row, []).append(f"{_face(lib, home, tile)} {cols}x{high}")
    return [", ".join(rows[row]) for row in sorted(rows)]


def _check_rows(name: str, made: dict[str, list[str]]) -> None:
    """A page is laid out as the fixture has it, for each kind of device."""
    held = json.loads(_ROWS_FILE.read_text()) if _ROWS_FILE.exists() else {}
    if os.environ.get("WA_UPDATE_FIXTURES") == "1":
        held[name] = made
        parts = (f"{json.dumps(page)}: {json.dumps(held[page], indent=1)}" for page in sorted(held))
        _ROWS_FILE.write_text("{\n" + ",\n".join(parts) + "\n}\n")
    assert made == held[name]


def _faults(lib, home, page, kind) -> list[str]:
    """Everything a page of live tiles must keep to: the table, the grid, and
    what a page never holds."""
    out: list[str] = []
    cells: Counter[tuple[int, int]] = Counter()
    ids: list[str] = []
    for tile in page["items"]:
        col, row, cols, rows = _place(tile)
        entity_id = tile["entityId"]
        ids.append(tile["id"])
        cells.update((c, r) for c in range(col, col + cols) for r in range(row, row + rows))
        # The home's weather says how it is where another has its name.
        if not tile.get("customLabel") and not entity_id.startswith("weather."):
            out.append(f"{entity_id} has no name")
        held = home.by_id.get(entity_id)
        if entity_id.startswith("home_map.") and kind == "ipad":
            if tile.get("homeMapLive") is not True or [col, cols] != [0, 24]:
                out.append("the home map is not alive")
            continue
        if held is None and not entity_id.startswith(("live.", "house.")):
            out.append(f"{entity_id} is not in the home")
        # A restart is one for setup to Home Assistant, and runs by a slide.
        is_restart = _face(lib, home, tile) == "sliderun"
        if held is not None and not is_restart and (held.get("hidden") or held.get("entity_category") or held.get("disabled")):
            out.append(f"{entity_id} is hidden or for setup")
        face = _face(lib, home, tile)
        if face in ("player", "button"):
            continue
        spec = lib.tiles.FACES.get(face) or (lib.pad.PAD_FACES.get(face) if kind == "ipad" else None)
        if spec is None:
            out.append(f"{entity_id}: no face {face}")
            continue
        if not any(cols >= c and rows >= r for c, r in spec["size"][lib.tiles.size_kind(kind)]["least"]):
            out.append(f"{face} is too small at {cols}x{rows}")
        live = tile.get("live", {})
        fits = [fit for fit in spec["fits"] if fit.get("none") or entity_id.split(".")[0] in fit["domains"]]
        if not any(entity_id.startswith("live.") if fit.get("none") else True for fit in fits):
            out.append(f"{face} is not for {entity_id}")
        if live.keys() - {"face", "with", "set"} or any(part in ({}, []) for part in live.values()):
            out.append(f"{entity_id}: live holds {live}")
        if entity_id.startswith("live.") and "face" not in live:
            out.append(f"{entity_id} has no face")
        roles = {role["role"]: role for role in spec["with"]}
        for role, value in live.get("with", {}).items():
            if role not in roles:
                out.append(f"{face} has no role {role}")
                continue
            if isinstance(value, list) != roles[role]["many"]:
                out.append(f"{face}.{role} is of the wrong shape")
            listed = value if isinstance(value, list) else [value]
            if len(set(listed)) != len(listed):
                out.append(f"{face}.{role} names one twice")
            for one in listed:
                if one.split(".")[0] not in roles[role]["domains"]:
                    out.append(f"{face}.{role} cannot be {one}")
                other = home.by_id.get(one)
                if other is None or other.get("hidden") or other.get("entity_category"):
                    out.append(f"{face}.{role}: {one} is not to be seen")
        for role in roles.values():
            # The rest a tile finds by itself, so a new one shows on its own.
            finds = held is not None and home.places(held) or home.places()
            if role["needed"] and not live.get("with", {}).get(role["role"]) and not lib.tiles.role_found(face, role["role"], finds):
                out.append(f"{face} lacks {role['role']}")
        options = {option["key"]: option for option in spec["set"]}
        for key, value in live.get("set", {}).items():
            option = options.get(key)
            if option is None:
                out.append(f"{face} has no option {key}")
            elif value == option["default"]:
                out.append(f"{face}.{key} is the default")
            elif "choices" in option:
                values = [choice["value"] for choice in option["choices"]]
                if not all(one in values for one in (value if isinstance(value, list) else [value])):
                    out.append(f"{face}.{key} cannot be {value}")
        for option in options.values():
            if option.get("needed") and option["key"] not in live.get("set", {}):
                out.append(f"{face} lacks {option['key']}")
        if face == "routine":
            out += _routine_faults(spec, live)
    bottom = max((r for _, r in cells), default=-1) + 1
    if [cell for cell, times in cells.items() if times > 1]:
        out.append("tiles lie on each other")
    if kind == "ipad":
        # A column may end early, and has no hole above its end.
        high = Counter(c for c, _ in cells)
        if any(not 0 <= c < 36 or not 0 <= r < high[c] for c, r in cells) or page.get("columns") != 36:
            out.append("a column has a hole")
        if any(rows > 21 for *_, rows in map(_place, page["items"])):
            out.append("a tile is higher than the screen")
    elif len(cells) != 12 * bottom or any(not 0 <= c < 12 or r < 0 for c, r in cells) or "columns" in page:
        out.append("a row is not full")
    if len(set(ids)) != len(ids) or any(tile_id != tile_id.upper() for tile_id in ids):
        out.append("ids are not each its own")
    own = [tile["entityId"] for tile in page["items"] if tile["entityId"].startswith(("live.", "house."))]
    if len(set(own)) != len(own):
        out.append("a live tile is there twice")
    if len({(tile["entityId"], _face(lib, home, tile)) for tile in page["items"]}) != len(page["items"]):
        out.append("a thing is there twice")
    return out


def _routine_faults(spec, live) -> list[str]:
    """A routine holds its own list for each step, and only one that closes
    the house may name a lock, a garage or a gate."""
    option = next(one for one in spec["set"] if one["key"] == "type")
    kind = live.get("set", {}).get("type", option["default"])
    steps = [step["role"] for step in next(one for one in option["choices"] if one["value"] == kind)["steps"]]
    held = live.get("with", {})
    out = [f"{kind} holds no list of {role}" for role in steps if role not in held]
    out += [f"{kind} has no step for {role}" for role in held if role not in (*steps, "check")]
    if kind not in ("night", "leaving") and {"locks", "garages"} & held.keys():
        out.append(f"{kind} may not touch a lock")
    return out


# ── the table ────────────────────────────────────────────────────────────


def test_the_table_is_the_panels_byte_for_byte() -> None:
    assert (base._PKG_DIR / "live_tiles.json").read_bytes() == (
        _ROOT / "frontend" / "src" / "watch-pages" / "live-tiles.json"
    ).read_bytes(), "copy frontend/src/watch-pages/live-tiles.json over live_tiles.json"


def test_every_page_of_the_table_has_a_layout_and_words(lib) -> None:
    assert list(lib.pages._LAYOUTS) == list(lib.pages._WHY) == list(lib.tiles.PAGES)
    assert sorted(_NAMES) == sorted(list(lib.tiles.PAGES)[: len(_NAMES)]), "those after them: test_live_pages_more.py and test_live_pages_looks.py"
    assert not any(dash in words for words in lib.pages._WHY.values() for dash in ("\u2013", "\u2014"))


def test_the_rules_of_the_table(lib) -> None:
    tiles = lib.tiles
    assert tiles.has_word("Washer Status", ["washer"]) and not tiles.has_word("Dishwasher", ["washer"])
    outlet = {"id": "switch.a", "name": "A", "device_class": "outlet"}
    assert tiles.first_face(outlet) == "plug"
    assert tiles.first_face({"id": "switch.a", "name": "A"}) == "toggle"
    assert tiles.first_face({"id": "fan.a", "name": "A"}) == "fan" and tiles.first_face({"id": "remote.a", "name": "A"}) is None
    assert tiles.first_face({"id": "cover.a", "name": "A", "device_class": "garage"}) == "garagedoor"
    assert tiles.first_face({"id": "cover.a", "name": "A", "device_class": "curtain"}) == "curtain"
    assert tiles.first_face({"id": "cover.a", "name": "A", "device_class": "awning"}) == "awning"
    assert tiles.first_face({"id": "cover.a", "name": "A"}) == "lock"
    assert tiles.auto_choice("lock", "type", {"id": "cover.a", "name": "A"}) == "gate"
    # The entity's own face, and a default, are not written.
    assert tiles.live_fields("plug", outlet) == {"tileControl": "live"}
    assert tiles.live_fields("weather", {"id": "weather.a"}, {}, {"mode": "now"}) == {"tileControl": "live"}
    assert tiles.live_fields("plug", {"id": "switch.a"}, {"power": "sensor.p"}) == {
        "tileControl": "live", "live": {"face": "plug", "with": {"power": "sensor.p"}},
    }
    assert tiles.size_fits("light", "iphone", 6, 2) and not tiles.size_fits("light", "watch", 6, 3)
    assert tiles.auto_choice("fan", "type", {"id": "fan.a", "name": "Office Purifier"}) == "purifier"


@pytest.mark.parametrize(
    ("version", "build", "platform", "kind", "said", "live"),
    [
        ("3.3", "6", None, "watch", None, True), ("3.3.0", "12", "ios", "iphone", None, True),
        ("4.0.1", "1", None, "iphone", None, True), ("3.3.1", None, None, "iphone", None, True),
        # Builds of 3.3.0 without live tiles are out: the build tells them apart.
        ("3.3.0", "5", "ios", "iphone", None, False), ("3.3", None, None, "watch", None, False), ("3.3", "beta", None, "watch", None, False),
        ("3.2.9", "99", None, "watch", None, False), (None, "9", None, "watch", None, False), ("", None, None, "iphone", None, False),
        # The Android apps count their versions on their own, and a Wear OS build is the phone's plus 100000000.
        ("0.2.0", "6", "android", "iphone", None, True), ("0.2.0", "5", "android", "iphone", None, False), ("0.3", "1", "android", "iphone", None, True),
        ("0.2.0", "100000006", "wearos", "watch", None, True), ("0.2.0", "100000005", "wearos", "watch", None, False),
        ("0.1.0", "9", "android", "iphone", None, False),
        # What an app says of itself wins.
        ("0.2.0", "1", "android", "iphone", True, True), ("3.3.0", "4", "ios", "iphone", True, True),
        ("3.3.0", "9", "ios", "iphone", False, False), ("3.3", "6", None, "watch", "yes", True),
    ],
)
def test_which_apps_draw_live_tiles(lib, version, build, platform, kind, said, live) -> None:
    entry = types.SimpleNamespace(app_version=version, app_build=build, platform=platform)
    assert lib.ready.device_draws_live(entry, kind, said) is live
    assert lib.ready.device_draws_live(None, kind) is False


# ── the mocks' house ─────────────────────────────────────────────────────


@pytest.mark.parametrize("name", _NAMES)
def test_the_mocks_house_gives_the_page(lib, name: str) -> None:
    home = _home(lib, without=_MOCK_LEAVES_OUT.get(name, ()))
    pages = {kind: _page(lib, home, name, kind) for kind in KINDS}
    _check_rows(name, {kind: _rows(lib, home, page) for kind, page in pages.items()})
    for page in pages.values():
        assert (page["name"], page["switcherIcon"]) == (lib.tiles.PAGES[name]["name"], lib.tiles.PAGES[name]["icon"])


@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize("name", _NAMES)
def test_the_mocks_pages_keep_to_the_table(lib, name: str, kind: str) -> None:
    home = _home(lib)
    page = _page(lib, home, name, kind)
    assert _faults(lib, home, page, kind) == []
    faces = {_face(lib, home, tile) for tile in page["items"]}
    assert faces <= {*lib.tiles.PAGES[name]["faces"][kind]}


def _tile(lib, home, page, face: str) -> dict[str, Any]:
    return next(tile for tile in page["items"] if _face(lib, home, tile) == face)


def test_good_night_locks_the_house_and_nothing_else(lib) -> None:
    home = _home(lib)
    routine = _tile(lib, home, _page(lib, home, "night", "iphone"), "routine")["live"]
    assert "set" not in routine, "night is what a routine is with nothing written"
    assert routine["with"]["locks"] == ["lock.front_door", "lock.back_door", "lock.shed"]
    assert routine["with"]["garages"] == ["cover.garage", "cover.gate"]
    assert "light.living_room" not in routine["with"]["lights"] and len(routine["with"]["lights"]) == 11
    assert not {"light.router_led", "light.hidden"} & set(routine["with"]["lights"])
    assert routine["with"]["heat"] == ["climate.home", "climate.bedroom"]
    assert "binary_sensor.oven_door" not in routine["with"]["check"]
    still = _tile(lib, home, _page(lib, home, "night", "iphone"), "still")["live"]["set"]
    assert still["calm"] == "night" and "lights" in still["watch"]
    assert {"lock.car", "lock.car_cable", "binary_sensor.oven_door"} <= set(still["skip"])


def test_a_routine_that_opens_things_never_names_a_lock(lib) -> None:
    home = _home(lib)
    morning = _tile(lib, home, _page(lib, home, "morning", "watch"), "routine")["live"]
    assert morning == {
        "face": "routine",
        "set": {"type": "morning"},
        "with": {
            "heat": ["climate.home", "climate.bedroom"], "lights": ["light.kitchen_ceiling"],
            "plugs": ["switch.coffee_maker"],
            "shades": ["cover.bedroom", "cover.kitchen"],
        },
    }
    movie = _tile(lib, home, _page(lib, home, "tv", "watch"), "routine")["live"]["with"]
    assert movie["tvs"] == ["media_player.living_room_tv"] and movie["shades"] == ["cover.left", "cover.right"]
    # A TV in a room with no shades never closes those of the house.
    bedroom = _tile(lib, home, _page(lib, home, "tv", "watch", pick="media_player.bedroom_tv"), "routine")
    assert bedroom["live"]["with"]["shades"] == ["cover.bedroom"]
    bare = _home(lib, without=("cover.bedroom",))
    bedroom = _tile(lib, bare, _page(lib, bare, "tv", "watch", pick="media_player.bedroom_tv"), "routine")
    assert bedroom["live"]["with"]["shades"] == []


def test_the_kitchen_shows_the_timer_that_runs(lib) -> None:
    home = _of(
        lib, thing("timer.a", "Eggs", None, "paused"), thing("timer.b", "Oven", None, "idle"),
        thing("timer.c", "Pasta", None, "active"), thing("todo.shopping", "Shopping", None, "2"),
    )
    shown = [tile["entityId"] for tile in _page(lib, home, "kitchen", "iphone")["items"] if tile["entityId"].startswith("timer.")]
    assert shown == ["timer.c", "timer.a"]


def test_a_speaker_comes_before_a_film_box(lib) -> None:
    home = _of(
        lib, thing("media_player.box", "Film Box", "living", "idle"),
        thing("media_player.living", "Speaker", "living", "playing", device_class="speaker"),
        areas=[{"id": "living", "name": "Living Room"}],
    )
    assert home.speaker("living")["id"] == "media_player.living"


def test_the_kitchen_starts_with_the_timer_for_the_food(lib) -> None:
    home = _of(lib, thing("timer.bed", "Bedtime", None, "active"), thing("timer.pasta", "Pasta", None, "active"))
    for device in ("iphone", "watch"):
        shown = [tile["entityId"] for tile in _page(lib, home, "kitchen", device)["items"] if tile["entityId"].startswith("timer.")]
        assert shown[0] == "timer.pasta"


def test_a_cars_place_is_found_among_the_diagnostic_ones(lib) -> None:
    """Home Assistant calls every tracker diagnostic by itself."""
    rows, states = mock_home()
    car = next(row for row in rows if row["id"] == "sensor.car_battery")["device_id"]
    rows = [row for row in rows if not (row["id"].startswith("device_tracker.") and row.get("device_id") == car)]
    row, state = thing("device_tracker.car", "Car", None, "home", device_id=car)
    hidden, gone = thing("device_tracker.a_car", "A Car", None, "home", device_id=car)
    rows += [{**row, "entity_category": "diagnostic"}, {**hidden, "entity_category": "diagnostic", "hidden": True}]
    home = _home(lib, rows, {**states, row["id"]: state, hidden["id"]: gone})
    assert home.cars[0]["place"]["id"] == "device_tracker.car"
    assert any("device_tracker.car" in json.dumps(tile) for tile in _page(lib, home, "car", "iphone")["items"])


def test_the_car_and_its_parts(lib) -> None:
    home = _home(lib)
    assert [car["name"] for car in home.cars] == ["Alex's Car"], "a phone and a door lock are no cars"
    car = _tile(lib, home, _page(lib, home, "car", "iphone"), "car")
    assert car["customLabel"] == "Alex's Car"
    # Of two locks and a climate beside a switch the tile finds the ones it means.
    assert car["live"]["with"] == {"level": "sensor.car_battery"}
    fuel = _of(
        lib,
        thing("sensor.f_fuel", "Fiesta Fuel Level", None, "40", {"unit_of_measurement": "%"}, device_id="f", device_name="Fiesta"),
        thing("sensor.f_odo", "Fiesta Odometer", None, "9", device_id="f", device_name="Fiesta", device_class="distance"),
    )
    assert _tile(lib, fuel, _page(lib, fuel, "car", "watch"), "car")["live"]["set"] == {"type": "fuel"}


def test_names_leave_the_room_out_unless_nothing_is_left_to_say(lib) -> None:
    home = _home(lib)
    names = lambda page, kind="iphone": {tile["entityId"]: tile["customLabel"] for tile in _page(lib, home, page, kind)["items"]}
    lights = names("lights")
    assert lights["light.living_room_ceiling"] == "Ceiling" and lights["light.kitchen_island"] == "Island"
    assert names("security")["binary_sensor.kitchen_window"] == "Kitchen Window"
    assert names("climate")["cover.left"] == "Left Shade"
    assert names("tv")["cover.left"] == "Left Shade"
    assert names("night")["cover.bedroom"] == "Bedroom Blinds"
    assert names("climate")["sensor.office_co2"] == "CO2"


def test_a_thermostat_is_named_for_what_it_warms(lib) -> None:
    home = _of(lib, thing("climate.a", "Bedroom Thermostat", "bedroom"), thing("climate.b", "Thermostat", "hall"))
    tiles = [tile for tile in _page(lib, home, "climate", "iphone")["items"] if tile["entityId"].startswith("climate.")]
    assert sorted(tile["customLabel"] for tile in tiles) == ["Bedroom", "Thermostat"]


def test_the_cameras_are_each_once_and_the_robots_map_is_none(lib) -> None:
    home = _home(lib)
    camera = _tile(lib, home, _page(lib, home, "security", "watch"), "camera")
    assert camera["live"] == {
        "face": "camera",
        "with": {"cameras": ["camera.front_door", "camera.driveway", "camera.back_yard", "camera.living_room"]},
    }
    yard = _tile(lib, home, _page(lib, home, "outside", "watch"), "camera")
    assert yard["entityId"] == "camera.back_yard"
    assert yard["live"]["with"]["cameras"] == ["camera.driveway", "camera.front_door"]


# ── the room page ────────────────────────────────────────────────────────


@pytest.mark.parametrize("kind", KINDS)
def test_a_rooms_page_of_live_tiles(lib, kind: str) -> None:
    home = _home(lib)
    for area in AREAS:
        rows = lib.pages.live_room_rows(home, area["id"])
        page = lib.pages.live_room_page(home, area["id"], rows, "p", _ids(), kind)
        assert _faults(lib, home, page, kind) == [], area["id"]
        assert page["name"] == area["name"] and page["switcherIcon"]
        shown = {tile["entityId"] for tile in page["items"]}
        # Several cameras are one tile.
        shown |= {one for tile in page["items"] for one in tile.get("live", {}).get("with", {}).get("cameras", ())}
        assert {row["id"] for row in rows} <= shown, area["id"]
    office = lib.pages.live_room_page(home, "office", lib.pages.live_room_rows(home, "office"), "p", _ids(), "iphone")
    assert [(tile["entityId"], _place(tile)) for tile in office["items"][:2]] == [
        ("light.office_desk", (0, 0, 6, 5)), ("fan.purifier", (6, 0, 6, 5)),
    ], "side by side, as the mock has them"
    assert office["items"][0]["customLabel"] == "Desk"


def test_the_energy_settings_of_2027_1_make_the_same_home(lib) -> None:
    kinds = {"grid": "meter", "solar": "production", "battery": "storage"}
    new = {
        "sources": [{**row, "resource": "electricity", "type": kinds[row["type"]]} for row in ENERGY["energy_sources"]],
        "devices": [{"resource": "electricity", **row} for row in ENERGY["device_consumption"]],
    }
    homes = []
    for held in (ENERGY, new):
        settings = lib.ready._energy_settings(types.SimpleNamespace(data={"energy_manager": types.SimpleNamespace(data=held)}))
        assert {key: settings[key] for key in ENERGY} == ENERGY
        homes.append(_home(lib, energy=settings))
    old, now = homes
    assert now.energy and now.meters and now.sources == old.sources
    for role in ("grid", "solar", "battery", "devices", "lines", "meter", "cost", "price"):
        assert now.energy_ids(role) == old.energy_ids(role), role
    assert lib.ready._energy_settings(types.SimpleNamespace(data={})) is None


def test_a_room_page_is_live_only_for_a_device_that_draws_it(lib, monkeypatch) -> None:
    rows, states = mock_home()
    monkeypatch.setattr(lib.ready, "_home", lambda _hass: (rows, states))
    stub = types.ModuleType(f"{base._PKG}.home_areas")
    stub.home_areas, stub.home_floors = (lambda _hass: AREAS), (lambda _hass: FLOORS)
    monkeypatch.setitem(__import__("sys").modules, stub.__name__, stub)
    hass = types.SimpleNamespace(data={"energy_manager": types.SimpleNamespace(data=ENERGY)})
    build = lambda kind, **more: lib.ready.build_ready_page(hass, kind, "p", _ids(), **more)
    controls = lambda page: {tile.get("tileControl") for tile in page["items"]}
    assert "live" in controls(build("room", area_id="kitchen", live=True))
    old = build("room", area_id="kitchen")
    assert "live" not in controls(old) and "slider" in controls(old)
    picked = build("room", area_id="kitchen", entity_ids=["light.kitchen_island"], live=True)
    assert [tile["entityId"] for tile in picked["items"]] == ["light.kitchen_island"]
    assert build("energy", live=True)["items"] and build("home", live=True, name=" Us ")["name"] == "Us"
    picked = build("tv", live=True, entity_ids=["media_player.bedroom_tv"], device_kind="watch")
    assert picked["items"][0]["entityId"] == "media_player.bedroom_tv"
    assert build("party", live=True, newer=True)["items"]
    assert build("storm", live=True, newer=True, looks=True)["items"]
    neon = build("style", live=True, newer=True, looks=True, entity_ids=["neon"])
    assert (neon["dress"], neon["name"]) == ("neon", "Neon")
    for kind, more, code in (
        ("home", {}, "app_too_old"), ("party", {"live": True}, "app_too_old"), ("party", {"newer": True}, "app_too_old"),
        ("storm", {"live": True, "newer": True}, "app_too_old"), ("style", {"live": True, "newer": True}, "app_too_old"),
        ("storm", {"looks": True}, "app_too_old"), ("attic", {"live": True}, "invalid"), (["home"], {"live": True}, "invalid"),
        ("room", {"live": True, "area_id": "attic"}, "unknown_room"),
        ("chores", {"live": True, "newer": True, "looks": True}, "app_too_old"),
        # Before the integration has its family book there is nothing to put on it.
        ("chores", {"live": True, "newer": True, "looks": True, "subjects": True}, "empty"),
    ):
        with pytest.raises(lib.ready.ReadyPageError) as err:
            build(kind, **more)
        assert err.value.code == code
    loop = []

    async def job(work):
        loop.append(work)
        return work()

    hass.async_add_executor_job = job
    choices = asyncio.run(lib.ready.async_ready_choices(hass))
    assert len(loop) == 1, "laid out beside the event loop"
    older = asyncio.run(lib.ready.async_ready_choices(hass, False))["pages"]
    assert older == [page for page in choices["pages"] if page["kind"] in _NAMES], "the ten, the nineteen and the six newer ones are left out"
    assert [page["kind"] for page in choices["pages"]] == list(lib.tiles.PAGES), "the panel gets all"
    kinds = lambda *said: [page["kind"] for page in asyncio.run(lib.ready.async_ready_choices(hass, *said))["pages"]]
    # Who asks for a device and does not say that it draws the later looks, or
    # the tiles for new subjects.
    looks = [page for page in lib.tiles.PAGES if page not in lib.pages.SUBJECTS_PAGE_IDS]
    assert kinds(True) == kinds(True, False) == looks[:23] and kinds(True, True) == kinds(True, True, "iphone", False) == looks
    assert kinds(True, True, "iphone", True) == list(lib.tiles.PAGES)
    # A page with those is for an app that draws them alone, on an iPad too.
    monkeypatch.setattr(lib.pages, "SUBJECTS_PAGE_IDS", frozenset({"storm"}))
    assert "storm" not in kinds(True, True) and "storm" in kinds(True, True, "iphone", True)
    assert "storm" not in kinds(True, True, "ipad") and "storm" in kinds(True, True, "ipad", True) and "storm" in kinds(None, None, "ipad")
    for device in ("iphone", "ipad"):
        with pytest.raises(lib.ready.ReadyPageError) as err:
            build("storm", live=True, newer=True, looks=True, device_kind=device)
        assert err.value.code == "app_too_old"
        assert build("storm", live=True, newer=True, looks=True, subjects=True, device_kind=device)["items"]
    assert all(page["ready"] for page in choices["pages"] if page["kind"] in _NAMES) and choices["rooms"]
    # The family book is asked who is in it, and the page is made for them.
    book = types.SimpleNamespace(ids=lambda: {"kids": ["kidmia22"], "babies": [], "medicines": []}, is_read=False)
    hass.data["wrist_assistant"] = types.SimpleNamespace(family_book=book)
    # One the disk did not give is no empty one, so nothing is made of it.
    with pytest.raises(lib.ready.ReadyPageError) as err:
        build("chores", live=True, newer=True, looks=True, subjects=True)
    assert err.value.code == "empty"
    book.is_read = True
    chores = build("chores", live=True, newer=True, looks=True, subjects=True)
    assert [tile["live"]["face"] for tile in chores["items"][:1]] == ["chores"]
    assert kinds()[:3] == ["home", "chores", "security"]
    # Energy that is not there yet, as in the first moments of a start.
    hass.data = {}
    with pytest.raises(lib.ready.ReadyPageError) as err:
        build("energy", live=True)
    assert err.value.code == "empty"


# ── which pages ──────────────────────────────────────────────────────────


def test_which_pages_a_home_can_fill_and_what_is_asked(lib) -> None:
    pages = {page["kind"]: page for page in lib.pages.page_choices(_home(lib))}
    assert list(pages) == list(lib.tiles.PAGES)
    assert all(pages[kind]["ready"] and "why" not in pages[kind] for kind in _NAMES)
    assert all(page["ready"] != ("why" in page) for page in pages.values())
    assert pages["tv"]["ask"] == {
        "what": "tv", "words": "Which TV", "send": "entity_ids",
        "options": [
            {"id": "media_player.living_room_tv", "name": "Living Room TV"},
            {"id": "media_player.bedroom_tv", "name": "Bedroom TV"},
        ],
    }
    assert [kind for kind, page in pages.items() if "ask" in page] == [
        "tv", "office", "nursery", "guests",
        "bathroom", "bedroom", "living", "hallway", "movie", "workout", "nightstand", "big", "kids", "style",
    ], "one of a kind is not asked about"
    empty = lib.pages.page_choices(_of(lib))
    assert not any(page["ready"] for page in empty) and all(page["why"] for page in empty)
    assert next(page for page in empty if page["kind"] == "security")["why"] == "No locks or door sensors yet"


def test_a_page_that_is_ahead_of_its_tiles_is_left_out_and_takes_no_other_with_it(lib, monkeypatch) -> None:
    every = [page["kind"] for page in lib.pages.page_choices(_home(lib))]
    monkeypatch.delitem(lib.tiles.FACES, "medicines")
    left = [page["kind"] for page in lib.pages.page_choices(_home(lib))]
    assert "health" in every
    assert left == [kind for kind in every if kind != "health"]


def test_two_bedrooms_are_asked_about_the_main_one_first(lib) -> None:
    areas = [{"id": word, "name": name} for word, name in (("guest", "Guest Bedroom"), ("kids", "Kids Bedroom"), ("main", "Main Bedroom"))]
    home = _of(
        lib,
        *(thing(f"light.{area['id']}", "Lamp", area["id"], attributes=dict(DIM)) for area in areas),
        thing("cover.guest", "Guest Shade", "guest", device_class="shade"),
        areas=areas,
    )
    ask = lib.pages.page_asks(home, "night")
    assert [option["id"] for option in ask["options"]] == ["main", "guest", "kids"] and ask["send"] == "area_id"
    faces = lambda pick: [_face(lib, home, tile) for tile in _page(lib, home, "night", "iphone", pick=pick)["items"]]
    assert "shade" in faces("guest") and "shade" not in faces(None) and "shade" not in faces("nowhere")


# ── other homes ──────────────────────────────────────────────────────────


def _check_every_page(lib, home) -> dict[tuple[str, str], dict[str, Any]]:
    of = lambda choices: {page["kind"]: page["ready"] for page in choices}
    phone, pad = of(lib.pages.page_choices(home)), of(lib.pad.pad_choices(home, home_map=HOME_MAP))
    out = {}
    for name in dict.fromkeys((*lib.tiles.PAGES, *lib.pad.PAD_PAGES)):
        for kind in (*KINDS, "ipad") if name in phone else ("ipad",):
            ready = pad if kind == "ipad" else phone
            page = _page(lib, home, name, kind)
            assert _faults(lib, home, page, kind) == [], (name, kind)
            assert page["items"] or not ready[name], f"{name} is offered to a {kind} and has nothing"
            out[name, kind] = page
    return out


def test_an_empty_home_has_no_page_with_a_tile(lib) -> None:
    pages = _check_every_page(lib, _of(lib))
    assert not any(page["items"] for page in pages.values())


def test_a_small_home(lib) -> None:
    home = _of(
        lib,
        thing("light.lamp", "Lamp", "studio", attributes=dict(DIM)),
        thing("light.desk", "Desk", "studio", attributes=dict(DIM)),
        thing("light.bath", "Bath", "bath", attributes=dict(DIM)),
        thing("weather.forecast_home", "Forecast Home", None, "sunny"),
        thing("person.ana", "Ana", None, "home"),
        thing("lock.door", "Door", "studio", "locked"),
        areas=[{"id": "studio", "name": "Studio"}, {"id": "bath", "name": "Bathroom"}],
    )
    pages = _check_every_page(lib, home)
    ready = [page["kind"] for page in lib.pages.page_choices(home) if page["ready"]]
    assert ready == [
        "home", "security", "night", "lights", "morning", "now", "office", "nursery", "guests", "away",
        "bathroom", "bedroom", "living", "hallway", "game", "workout", "holidays", "nightstand", "big", "kids", "storm", "style",
    ]
    # The sky over the whole width, then the rooms, the door and the way out.
    assert _rows(lib, home, pages["home", "iphone"]) == ["weather 12x9", "room 6x4, room 6x4", "lock 12x2", "house 6x2, house 6x2"]
    assert [_face(lib, home, tile) for tile in pages["night", "iphone"]["items"]] == ["routine", "still", "weather"]


@pytest.mark.parametrize("part", range(4))
def test_every_thing_of_the_mocks_house_can_be_missing(lib, part: int) -> None:
    """The rows close whatever is not there: each kind of thing left out by
    itself, and everything but each kind. In parts, to run side by side."""
    rows, _states = mock_home()
    domains = sorted({row["id"].split(".")[0] for row in rows})
    for domain in domains[part::4]:
        only = {row["id"] for row in rows if row["id"].split(".")[0] == domain}
        _check_every_page(lib, _home(lib, without=tuple(only)))
        _check_every_page(lib, _home(lib, without=tuple(row["id"] for row in rows if row["id"] not in only)))
    for row in rows[part::4]:
        _check_every_page(lib, _home(lib, without=(row["id"],)))


def _big(count: int) -> tuple[list[Any], list[dict[str, Any]]]:
    areas = [{"id": f"a{n:02}", "name": f"Room {n:02}"} for n in range(count)]
    areas += [{"id": "yard", "name": "Front Yard"}, {"id": "garage", "name": "Garage"}]
    things = [thing("weather.home", "Home", None, "sunny"), thing("alarm_control_panel.a", "Alarm"), thing("alarm_control_panel.b", "Alarm 2")]
    for area in areas:
        key, name = area["id"], area["name"]
        things += [thing(f"light.{key}_{n}", f"{name} Light {n}", key, attributes=dict(DIM)) for n in range(5)]
        things += [thing(f"scene.{key}_{n}", f"{name} Scene {n}", key) for n in range(3)]
        for domain, extra in (
            ("cover", {"device_class": "shade"}), ("climate", {}), ("fan", {}), ("humidifier", {}), ("vacuum", {}),
            ("lock", {}), ("camera", {}), ("person", {}), ("timer", {}), ("calendar", {}), ("todo", {}), ("valve", {}),
            ("water_heater", {}), ("lawn_mower", {}), ("number", {}),
        ):
            things.append(thing(f"{domain}.{key}", f"{name} {domain.title()}", key, **extra))
        things.append(thing(f"cover.{key}_g", f"{name} Garage", key, device_class="garage"))
        things.append(thing(f"binary_sensor.{key}_w", f"{name} Window", key, "off", device_class="window"))
        things.append(thing(f"media_player.{key}", f"{name} TV", key, "off", {"supported_features": 4}, device_class="tv"))
        things.append(thing(f"media_player.{key}_s", f"{name} Speaker", key, "off"))
        for kind, unit in (("temperature", "°C"), ("carbon_dioxide", "ppm"), ("humidity", "%")):
            things.append(thing(f"sensor.{key}_{kind}", f"{name} {kind}", key, "20", {"unit_of_measurement": unit}, device_class=kind))
        device = {"device_id": f"d_{key}", "device_name": f"{name} Plug"}
        things.append(thing(f"switch.{key}", f"{name} Plug", key, **device))
        things.append(thing(f"sensor.{key}_p", f"{name} Plug Power", key, "5", {"unit_of_measurement": "W"}, device_class="power", **device))
    return things, areas


def test_a_very_big_home_stops_at_the_caps(lib) -> None:
    for count in (4, 7, 30):
        things, areas = _big(count)
        home = _of(lib, *things, areas=areas, energy=ENERGY)
        pages = _check_every_page(lib, home)
        for (name, kind), page in pages.items():
            # 48 lights and a heading for each room of them is the most.
            assert len(page["items"]) <= 74, (name, kind, count)
        for kind in KINDS:
            rows = lib.pages.live_room_rows(home, "a00")
            assert _faults(lib, home, lib.pages.live_room_page(home, "a00", rows, "p", _ids(), kind), kind) == []
    of = lambda name, kind, face: [tile for tile in pages[name, kind]["items"] if _face(lib, home, tile) == face]
    assert len(of("home", "iphone", "room")) == 12 and len(of("home", "watch", "room")) == 4
    assert of("home", "watch", "room")[-1]["customLabel"] == "Front Yard", "the garden is one of the watch's four"
    assert len(of("lights", "iphone", "light")) == 48 and len(of("lights", "watch", "room")) == 12
    assert len(of("security", "iphone", "lock")) == 9 and len(of("security", "watch", "lock")) == 5
    assert len(of("security", "iphone", "opening")) == 12
    assert len(of("climate", "iphone", "climate")) == 7 and len(of("energy", "iphone", "plug")) == 8
    # What waits behind the caps is still counted and still turned off.
    assert len(of("night", "iphone", "routine")[0]["live"]["with"]["lights"]) == 32 * 5


@pytest.mark.parametrize(("lights", "name", "kept"), [(225, "lamp", 225), (900, "lamp", 500), (500, "x" * 90, None)])
def test_good_night_of_a_home_with_very_many_lights_can_be_saved(lib, lights: int, name: str, kept: int | None) -> None:
    home = _of(lib, *(thing(f"light.{name}_{n}", f"Lamp {n}", "a", attributes=dict(DIM)) for n in range(lights)), areas=[{"id": "a", "name": "Hall"}])
    assert next(page for page in lib.pages.page_choices(home) if page["kind"] == "night")["ready"]
    with base._loaded():
        check = base._load("watch_config_store")._check_live
    for kind in KINDS:
        page = _page(lib, home, "night", kind)
        for tile in page["items"]:
            if "live" in tile:
                check(tile["live"], "pages[0].items[0]")
        held = next(tile for tile in page["items"] if _face(lib, home, tile) == "routine")["live"]["with"]["lights"]
        assert len(held) == kept if kept else 200 < len(held) < 500


def test_a_cover_that_does_not_say_what_it_is_opens_with_a_slide(lib) -> None:
    # It may as well be a gate: no page makes it a tile that opens with a tap.
    things = [
        thing("cover.plain", "Plain", "living", "closed"),
        thing("cover.blind", "Blind", "living", "closed", device_class="blind"),
        thing("light.a", "Lamp", "living", "on"),
        thing("weather.home", "Home", None, "sunny"),
    ]
    home = _of(lib, *things, areas=[{"id": "living", "name": "Living Room"}])
    tiles = [tile for name in ("climate", "home", "morning") for kind in KINDS for tile in _page(lib, home, name, kind)["items"]]
    tiles += [tile for kind in KINDS for tile in lib.pages.live_room_page(home, "living", lib.pages.live_room_rows(home, "living"), "p", _ids(), kind)["items"]]
    faces = {(tile["entityId"], _face(lib, home, tile)) for tile in tiles if tile["entityId"].startswith("cover.")}
    assert faces == {("cover.plain", "lock"), ("cover.blind", "shade")}
    # The home's own weather is no place's: it says "Clear", not "Weather".
    assert {tile.get("customLabel") for tile in tiles if tile["entityId"] == "weather.home"} <= {None, "Tomorrow"}


def test_scenes_of_the_whole_home_are_not_a_rooms(lib) -> None:
    areas = [{"id": "living", "name": "Living Room"}, {"id": "hall", "name": "Hall"}]
    relax, night = thing("scene.living_relax", "Living Room Relax", "living"), thing("scene.away", "Away")
    whole = thing("scene.home_dinner", "Whole Home Dinner", "living")

    def scenes(area, *things):
        return [row["id"] for row in _of(lib, *things, areas=areas).scenes(area)]

    assert scenes("living", relax, whole, night) == ["scene.living_relax"]
    assert scenes("living", whole, night) == ["scene.home_dinner"]
    assert scenes(None, relax, whole, night) == ["scene.home_dinner"]
    assert scenes(None, relax, night) == ["scene.away"]
    assert scenes(None, relax) == ["scene.living_relax"]


def test_a_routine_never_holds_a_cover_that_does_not_say_it_is_a_shade(lib) -> None:
    areas = [{"id": "living", "name": "Living Room"}, {"id": "bed", "name": "Bedroom"}]
    common = [
        thing("media_player.tv", "TV", "living", "on", {"supported_features": 4}, device_class="tv"),
        thing("light.a", "Lamp", "living", attributes=dict(DIM)), thing("climate.a", "Home", "living", "heat"),
        thing("weather.home", "Home", None, "sunny"),
        thing("cover.garage_door", "Garage Door", None, "closed"), thing("cover.patio", "Patio Gate", "living", "closed"),
    ]

    def shades(*more):
        home = _of(lib, *common, *more, areas=areas)
        held = [
            tile["live"]["with"]["shades"]
            for name in ("tv", "morning") for kind in KINDS for tile in _page(lib, home, name, kind)["items"]
            if _face(lib, home, tile) == "routine"
        ]
        assert len(held) == 4
        return held

    assert shades() == [[]] * 4
    assert shades(thing("cover.blind", "Blind", "living", "open", device_class="blind")) == [["cover.blind"]] * 4


@pytest.mark.parametrize("name", ["Backyard", "Deck", "Front Lawn", "Pool"])
def test_an_area_around_the_house_is_outside(lib, name: str) -> None:
    home = _of(lib, thing("light.a", "Lamp", "a"), areas=[{"id": "a", "name": name, "floor_id": None}])
    assert home.is_outside("a")
    assert next(page for page in lib.pages.page_choices(home) if page["kind"] == "outside")["ready"]


def test_a_sauna_is_no_room_to_compare(lib) -> None:
    areas = [{"id": "sauna", "name": "Sauna"}, {"id": "den", "name": "Den"}]
    home = _of(lib, thing("climate.sauna", "Sauna", "sauna"), thing("climate.den", "Den", "den"), areas=areas)
    assert [row["id"] for row in home.temperatures()] == ["climate.den"]


def test_outside_is_offered_for_an_awning_and_not_for_the_gas(lib) -> None:
    areas = [{"id": "terrace", "name": "Terrace"}]
    awning = _of(lib, thing("cover.a", "Awning", "terrace", device_class="awning"), areas=areas)
    gas = _of(lib, thing("valve.gas", "Gas", "terrace", device_class="gas"), areas=areas)
    ready = lambda home: {page["kind"]: page["ready"] for page in lib.pages.page_choices(home)}["outside"]
    assert ready(awning) and not ready(gas)
    _check_every_page(lib, awning)


@pytest.mark.parametrize("count", range(1, 15))
def test_any_number_of_things_fills_its_rows(lib, count: int) -> None:
    areas = [{"id": f"r{n}", "name": f"Room {n}"} for n in range(count)] + [{"id": "garden", "name": "Garden"}]
    things = [thing("weather.home", "Home", None)]
    for n in range(count):
        things += [
            thing(f"light.a{n}", f"A {n}", f"r{n}", attributes=dict(DIM)), thing(f"light.g{n}", f"G {n}", "garden"),
            thing(f"lock.l{n}", f"L {n}", f"r{n}"), thing(f"person.p{n}", f"P {n}"),
            thing(f"timer.t{n}", f"T {n}"), thing(f"vacuum.v{n}", f"V {n}"),
            thing(f"valve.w{n}", f"W {n}", "garden"), thing(f"climate.c{n}", f"C {n}", f"r{n}"),
            thing(f"binary_sensor.d{n}", f"D {n}", f"r{n}", device_class="window"),
        ]
    home = _of(lib, *things, areas=areas)
    _check_every_page(lib, home)
    for kind in KINDS:
        page = lib.pages.live_room_page(home, "garden", lib.pages.live_room_rows(home, "garden"), "p", _ids(), kind)
        assert _faults(lib, home, page, kind) == []


def test_a_home_with_odd_data(lib) -> None:
    things = [
        # No name, a blank one, a class with odd letters, an area that is gone, features that are no number.
        thing("light.a", "light.a", "gone", attributes={"supported_color_modes": None}),
        thing("light.b", "", "r", attributes={"supported_features": "many", "entity_id": "light.a"}),
        thing("light.c", "R", "r", "unavailable"),
        thing("light.dead", "Dead", "r", "unavailable", {"restored": True}),
        thing("light.loop", "Loop", "r", attributes={"entity_id": ["light.loop"]}),
        thing("cover.x", "X", "r", device_class=" Garage "),
        thing("sensor.p", "P Power", "r", "nan", {"unit_of_measurement": "W"}, device_class="power", device_id="d"),
        thing("switch.p", "P", "r", device_id="d"),
        thing("media_player.tv", "TV", None, "unknown", {"source_list": "Netflix", "supported_features": True}, device_class="tv"),
        thing("person.a", "A \u2014 B"), thing("person.b", "日本"),
        thing("weather.z", "Z", None, "unavailable"),
        thing("sensor.t1", "T1", "r", "unknown", device_class="temperature"),
        thing("sensor.t2", "T2", "gone", "x", device_class="temperature"),
        thing("timer.motion", "Motion"),
    ]
    rows = [row for row, _ in things]
    # A row twice, one with no id, one that has no state.
    rows += [dict(rows[0]), {"id": None, "name": "?"}, {"id": "lock.ghost"}, {"id": "nodot", "name": "x"}]
    states = {row["id"]: state for row, state in things}
    states["light.b"]["attributes"] = None
    areas = [{"id": "r", "name": "R"}, {"id": None, "name": "?"}, {"id": "s", "name": None}]
    home = _home(lib, rows, states, areas, [{"id": "f", "name": None, "level": "x"}], {"energy_sources": "yes"})
    pages = _check_every_page(lib, home)
    listed = json.dumps(pages["night", "iphone"])
    assert "light.dead" not in listed and "light.loop" in listed
    for energy in (None, [], {"energy_sources": []}, "x"):
        assert _home(lib, rows, states, areas, [], energy).energy is False


# ── the fixture ──────────────────────────────────────────────────────────


def test_the_fixture_is_what_this_code_makes(lib) -> None:
    """The thirteen from the first mocks' house, the ten after them from the
    second's, the nineteen after those from the third's and the six of the newest
    subjects from the fourth's, each of which is the one before with more in it.
    The states and the choices are the last's."""
    home = _home(lib)
    rows, states = full_home()
    more = _home(lib, rows, states, MORE_AREAS)
    rows, states = pages_home()
    third = _home(lib, rows, states, PAGE_AREAS, energy=PAGE_ENERGY, book=BOOK, hourly=HOURLY)
    rows, states = subjects_home()
    last = _home(lib, rows, states, SUBJECT_AREAS, energy=PAGE_ENERGY, book=BOOK, hourly=HOURLY)
    homes = {**dict.fromkeys(lib.tiles.PAGES, last), **dict.fromkeys(lib.looks.LOOK_LAYOUTS, third), **dict.fromkeys(lib.more.MORE_LAYOUTS, more), **dict.fromkeys(_NAMES, home)}
    make = _ids()
    given: dict[str, Any] = {
        "states": {
            row["id"]: {
                "state": states[row["id"]]["state"],
                "attributes": {
                    **states[row["id"]]["attributes"], "friendly_name": row["name"],
                    **({"device_class": row["device_class"]} if row["device_class"] else {}),
                },
            }
            for row in rows
        },
        # Where each thing is, as the panel has it (``frontend/dev/live-pages.ts``).
        "home": {
            "areas": {area["id"]: {"name": area["name"]} for area in SUBJECT_AREAS},
            "devices": {row["device_id"]: {"name": row["device_name"]} for row in rows if row["device_id"]},
            "entities": {
                row["id"]: {
                    key: row[of] for key, of in (("area_id", "area_id"), ("device_id", "device_id"), ("platform", "platform"), ("entity_category", "entity_category"))
                    if row.get(of)
                }
                for row in rows
            },
        },
        "choices": lib.pages.page_choices(last),
        "pages": {
            name: {kind: lib.pages.live_page(homes[name], name, make(), make, kind) for kind in KINDS}
            for name in lib.tiles.PAGES
        },
        "rooms": {
            area["id"]: {
                kind: lib.pages.live_room_page(home, area["id"], lib.pages.live_room_rows(home, area["id"]), make(), make, kind)
                for kind in KINDS
            }
            for area in AREAS
        },
    }
    # After the others, so that these keep their ids.
    for name, page in given["pages"].items():
        page["ipad"] = lib.pad.pad_page(homes[name], name, make(), make)
    for page in given["rooms"].values():
        page["ipad"] = lib.pad.filled(page["iphone"])
    given["pad_pages"] = {name: {"ipad": lib.pad.pad_page(third, name, make(), make, home_map=HOME_MAP)} for name in lib.pad.PAD_PAGES}
    given["pad_choices"] = lib.pad.pad_choices(last, home_map=HOME_MAP)
    # A line for each page and each thing, so a change shows where it is.
    line = lambda value: json.dumps(value, sort_keys=True, ensure_ascii=False)
    parts = {
        name: "[\n" + ",\n".join(map(line, part)) + "\n]"
        if isinstance(part, list)
        else "{\n" + ",\n".join(f"{line(key)}: {line(part[key])}" for key in sorted(part)) + "\n}"
        for name, part in given.items()
    }
    text = "{\n" + ",\n".join(f"{line(name)}: {parts[name]}" for name in sorted(parts)) + "\n}\n"
    if os.environ.get("WA_UPDATE_FIXTURES") == "1":
        _PAGES_FILE.write_text(text)
    assert json.loads(_PAGES_FILE.read_text()) == json.loads(text)


def test_a_person_has_their_own_phone_and_way_home(lib) -> None:
    phone = {"device_id": "p1", "device_name": "Pixel 9"}
    home = _of(
        lib,
        thing("person.alex", "Alex", None, "home"),
        thing("person.sam", "Sam", None, "Work", {"device_trackers": ["device_tracker.p1"]}),
        thing("device_tracker.p1", "Pixel 9", None, "Work", **phone),
        thing("sensor.p1_battery", "Pixel 9 Battery", None, "58", device_class="battery", **phone),
        thing("sensor.sam_travel_time", "Sam Travel Time", None, "20", device_class="duration"),
        thing("sensor.sam_distance", "Sam's Phone Distance Home", None, "8.4", device_class="distance"),
        thing("sensor.brush", "Alex's Toothbrush Battery", None, "9", device_class="battery"),
    )
    people = {tile["entityId"]: tile.get("live", {}).get("with") for tile in _page(lib, home, "family", "iphone")["items"] if tile["entityId"].startswith("person.")}
    assert people == {
        "person.alex": None,
        "person.sam": {"eta": "sensor.sam_travel_time", "distance": "sensor.sam_distance", "battery": "sensor.p1_battery"},
    }
