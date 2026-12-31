"""The ready-made pages of live tiles, and a room's page of them.

Home, Security, Good Night, Climate, TV, Lights, Cleaning, Energy, Family,
Morning, Kitchen, Outside and Car (app repo ``docs/live_tiles_plan_2026-12.md``
and its mocks, whose places and sizes are the target), each laid out once for
an iPhone and once for a watch, and filled from the home (``live_home.py``).
Ten more, Right Now to Upkeep, are in ``live_pages_more.py``, and nineteen of
the later looks, Bathroom to One Style, in ``live_pages_looks.py``, and six of
the newest subjects, Game Day to Home Lab, in ``live_pages_subjects.py``; the
tiles and the rows all are made of are in ``live_page_maker.py``.

A page is a plain page of plain tiles: each is one anybody can put on any
page. How a page fills:

- every row of tiles is 12 columns wide. What the home lacks is left out, its
  neighbor takes the width, and the rows close;
- what the home has more of goes on in the mock's rhythm (three across, then
  two), up to the caps below;
- what is only good to have (a third fan, a second pair of shades) is added
  while the page stays as long as the mock's (:func:`grow`).

A routine tile holds its own list of what it locks, closes and turns off, by
name, so nothing joins it later unseen. No page ever stores a lock, a garage,
a gate or a cover that does not say what it is for a routine that opens things,
or for one whose undo does.

``PAGE_IDS`` and the names, icons and needs come from the table
(``live_tiles.json``). Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
from typing import Any

from .live_home import (
    GATE_CLASSES,
    OPENING_CLASSES,
    ROUTINE_SHADE_CLASSES,
    SHADE_CLASSES,
    Home,
    Row,
)
from .live_page_maker import (
    HIGH,
    MAX_CAMERAS,
    Band,
    Maker,
    Tile,
    grow,
    is_routine_shade,
    pair,
    spread,
    wide,
)
from .live_pages_looks import LOOK_LAYOUTS, LOOK_WHY, STYLES, look_asks
from .live_pages_looks import _carried as carried
from .live_pages_more import MORE_LAYOUTS, MORE_WHY, more_asks
from .live_pages_more import _low as low_of
from .live_pages_more import _packages as packages
from .live_pages_more import _trash_days as trash_days
from .live_pages_subjects import (
    SUBJECT_LAYOUTS,
    SUBJECT_WHY,
    in_order,
    is_filled,
    subject_asks,
)
from .live_rows import Thing, big_room, free, rows_of, settle, thing, whole
from .live_tiles import (
    DRESS_KEY,
    FACES,
    PAGES,
    TABLE,
    device_class,
    domain_of,
    face_fits,
    first_face,
    has_features,
    has_word,
)
from .ready_page import _Page, room_icon, room_rows

PAGE_IDS: tuple[str, ...] = tuple(PAGES)
# The ten with faces the first apps of live tiles do not have: only for a
# device whose own version draws them (``ready_page.build_ready_page``).
NEWER_PAGE_IDS = frozenset(MORE_LAYOUTS)
# The nineteen with the later looks and the whole styles: only for a device
# whose own version draws those (``live_tiles.draws_looks``).
LOOKS_PAGE_IDS = frozenset(LOOK_LAYOUTS)
# Those with tiles for new subjects, boards 80 and on: only for a device whose
# own version draws them (``live_tiles.draws_subjects``).
SUBJECTS_PAGE_IDS = frozenset(page for page, spec in PAGES.items() if (spec["board"] or 0) >= 80)

# At most this many of each on one page.
MAX_ROOMS = {"iphone": 12, "watch": 4}
MAX_LIGHT_ROOMS = 12
MAX_LIGHTS = 48
MAX_DOORS = {"iphone": 9, "watch": 5}
MAX_OPENINGS = {"iphone": 12, "watch": 4}
MAX_ROBOTS = 5
MAX_APPLIANCES = 6
MAX_PLUGS = 8
MAX_PEOPLE = {"iphone": 9, "watch": 6}
MAX_TIMERS = 2
MAX_ROOM_THINGS = 48

# How long the mocks' own pages are, in rows. Extras stop there.
_CLIMATE_ROWS = {"iphone": 27, "watch": 22}
_TV_ROWS = 24

# The volumes people use, in percent.
_VOLUME_MARKS = ["Quiet=18", "Normal=34", "Movie=55"]

# Why a home cannot fill a page.
_WHY = {
    "home": "Fewer than two rooms with a light yet",
    "security": "No locks or door sensors yet",
    "night": "No lights yet",
    "climate": "No thermostat or room temperatures yet",
    "tv": "No TV yet",
    "lights": "Fewer than three lights yet",
    "cleaning": "No robot vacuum or mower yet",
    "energy": "The Energy dashboard is not set up yet",
    "family": "Fewer than two people yet",
    "morning": "No weather yet",
    "kitchen": "No timer or shopping list yet",
    "outside": "Nothing in an outside area yet",
    "car": "No car yet",
    **MORE_WHY,
    **LOOK_WHY,
    **SUBJECT_WHY,
}


# ── the pages ────────────────────────────────────────────────────────────


def _home(m: Maker, _pick: Any) -> list[Band]:
    """The sky over the house, the rooms people are in, the front door and who
    is on the way, then what comes and goes."""
    home, low = m.home, low_of(m)
    rooms = home.lit_rooms()
    door = home.locks()[:1]
    several = len(home.people()) >= 2
    if several and m.looks:
        who = wide(m.free("homeline", "Who Is Here"), low)
    else:
        # An app from before that line shows where they are.
        who = wide(m.people_map(), 4) if m.phone and not m.looks else []
    out = rows_of(m, whole(m, m.weather(), *(((12, 9), (12, 8)) if m.phone else ((12, 6),))))
    if m.phone:
        tiles = [m.room(area_id) for area_id in rooms[: MAX_ROOMS["iphone"]]]
        out += spread(tiles[:2], {1: 5, 2: 4})
        out += m.spread("lock", m.locks(door))
        out += who
        out += rows_of(m, *_comes_and_goes(m))
        out += spread(tiles[2:], m.high["room"])
        out += wide(m.player(home.speaker()), 2)
        return out + pair(m.house("leaving"), m.house("lockup"), 2, 2, 2)
    most = MAX_ROOMS["watch"]
    if len(rooms) > most:
        # Three from inside, and the garden's lights.
        rooms = [*rooms[: most - 1], next((area_id for area_id in rooms if home.is_outside(area_id)), rooms[most - 1])]
    tiles = [m.room(area_id) for area_id in rooms]
    if len(tiles) % 2:
        out += wide(tiles.pop(0), 5)
    out += spread(tiles, m.high["room"])
    out += m.spread("lock", m.locks(door)) + who
    return out + wide(m.house("leaving"), low) + wide(m.house("lockup"), low)


def _comes_and_goes(m: Maker) -> list[Thing | None]:
    """The trash and the packages, side by side."""
    days = trash_days(m.home)
    box = packages(m)[0]
    return [
        free(m, "trashday", lambda: m.free("trashday", "Trash Day"), ((6, 4),), ((6, 5),)) if days else None,
        free(m, "packages", lambda: box, ((6, 4),), ((6, 5),)) if box is not None else None,
    ]


def _security(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    camera = wide(m.camera(home.cameras(), "Cameras"), 6)
    doors = m.locks([*home.locks(), *home.gates()][: MAX_DOORS[m.kind]])
    openings = [m.entity("opening", row) for row in home.openings()[: MAX_OPENINGS[m.kind]]]
    if m.phone:
        return [
            *camera,
            *wide(m.still(), 4),
            *m.spread("alarm", m.alarms(2)),
            *m.spread("lock", doors),
            *m.spread("opening", openings),
        ]
    return [
        *wide(m.still(), 6),
        *m.spread("alarm", m.alarms()),
        *wide(doors[0] if doors else None, 3),
        *camera,
        *m.spread("lock", doors[1:]),
        *([] if doors else m.spread("opening", openings)),
    ]


def _night(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = pick or next(iter(home.rooms_of("bedroom")), None)
    shades = m.shades(home.shades(room)[:2]) if room else []
    warm = next(iter(home.of("climate", area=room)), None) if room else None
    warm = warm or next(iter(home.climates()), None)
    beside = [*shades, *([m.entity("climate", warm)] if warm is not None else [])]
    out = wide(m.night_routine(), 8 if m.phone else 7) + wide(m.still(night=True), 4 if m.phone else 6)
    if len(beside) == 1:
        out += wide(beside[0], (5 if shades else 2) if m.phone else (6 if shades else 3))
    else:
        out += spread(beside, {1: 2 if m.phone else 3, 2: 6})
    if m.phone:
        out += m.spread("alarm", m.alarms())
    return out + wide(m.weather(tomorrow=True), 2 if m.phone else 3)


def _climate(m: Maker, _pick: Any) -> list[Band]:
    """The house's own thermostat, large, how warm each room is, then the air,
    the shades and the hot water."""
    home = m.home
    climates = home.climates()
    rooms = home.temperatures()
    air, damp = home.air(), home.of("humidifier") if m.phone else []
    # The first of each side by side, then the rest.
    air_rows = [*air[:1], *damp[:1], *air[1:], *damp[1:]]
    others, fans, shades = climates[1:], home.of("fan"), home.shades()
    heaters = home.of("water_heater")[:1] if m.phone else []
    # What the large tile says is not said again.
    first = climates[0]["area_id"] if climates else None
    apart = [row for row in rooms if domain_of(row["id"]) == "sensor" and (first is None or row["area_id"] != first)]

    def build(count: Mapping[str, int]) -> list[Band]:
        out: list[Band] = []
        if climates:
            out += rows_of(m, thing(m, climates[0], "climate", phone=((12, 9), (12, 8)), watch=((12, 12), (12, 11)), in_room=False))
        if climates and m.phone and len(apart) in (3, 6):
            out += spread([m.entity("sensor", row, home.area_names.get(row["area_id"] or "")) for row in apart], {3: 4})
        elif len(rooms) >= 2:
            tile = m.free("temps", "Rooms", {"rooms": [row["id"] for row in rooms]}, held=("rooms",))
            out += wide(tile, 4 if m.phone else 7)
        out += m.spread("climate", [m.entity("climate", row) for row in others[: count["others"]]])
        here = [
            thing(m, row, "humid" if domain_of(row["id"]) == "humidifier" else "sensor", phone=((6, 4),), watch=((12, 3),), in_room=False)
            for row in air_rows[: count["air"]]
        ]
        here += [thing(m, row, "fan", phone=((6, 4),), watch=((12, 4),), in_room=False) for row in fans[: count["fans"]]]
        out += _in_twos(m, here)
        below = [thing(m, row, _cover_look(row), phone=((6, 5),), watch=((6, 6),), in_room=False) for row in shades[: count["shades"]]]
        below += [thing(m, row, "heater", phone=((6, 5),), in_room=False) for row in heaters]
        return out + _in_twos(m, below)

    # One more thermostat is shown when there is room for it; a home with a
    # thermostat in every room has them all.
    several = len(others) if len(others) >= 2 else 0
    start = {"others": several, "air": 1, "fans": 1, "shades": 1 if heaters else 2}
    if not m.phone:
        start = {"others": several, "air": 1, "fans": 0, "shades": 0}
    most = {
        "others": min(len(others), 6 if m.phone else 4), "air": min(len(air_rows), 4 if m.phone else 2),
        "fans": min(len(fans), 6 if m.phone else 2), "shades": min(len(shades), 6 if m.phone else 2),
    }
    out = grow(build, start, most, _CLIMATE_ROWS[m.kind])
    if climates or len(rooms) >= 2:
        return out
    # No room to compare with another: the numbers there are.
    sensors = [m.entity("sensor", row) for row in home.of("sensor", classes={"temperature"})[:6]]
    return m.spread("sensor", sensors, 2) + out


def _in_twos(m: Maker, things: Sequence[Thing | None]) -> list[Band]:
    here = [one for one in things if one is not None]
    return [band for at in range(0, len(here), 2) for band in rows_of(m, *here[at : at + 2])]


def _cover_look(row: Row) -> str:
    """What a cover is; one that never said so may be a gate, and opens with
    a slide."""
    return first_face(row, looks=False) or "lock"


def tv_parts(m: Maker, tv: Row) -> tuple[Tile, Tile | None, Tile | None, Tile | None, Tile | None]:
    """A TV's own tiles, of those it can have: the screen, the arrows, its
    sound, its apps, and Movie Time of its room."""
    home = m.home
    remote = home.tv_remote(tv)
    room = tv["area_id"]
    with_remote = {"remote": remote["id"]} if remote is not None else None
    screen = m.entity("tv", tv, tv["name"], with_remote)
    keys = m.entity("keys", tv, "TV Arrows", with_remote) if home.has_keys(tv) else None
    sound = m.entity("number", tv, "Sound", options={"marks": _VOLUME_MARKS}) if has_features(tv, 4) else None
    if sound is not None:
        sound["icon"] = "hifispeaker.fill"
    sources = tv["attributes"].get("source_list")
    apps = m.entity("apps", tv, "TV Apps") if isinstance(sources, (list, tuple)) and sources and face_fits("apps", tv) else None
    movie = m.routine(
        "movie",
        "Movie Time",
        {
            "shades": [row for row in (home.shades(room) if room else []) if is_routine_shade(row)],
            "lights": home.lights(room) if room else [],
            "tvs": [tv],
        },
    )
    return screen, keys, sound, apps, movie


def _tv(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    tvs = home.tvs()
    tv = next((row for row in tvs if row["id"] == pick), tvs[0] if tvs else None)
    if tv is None:
        return []
    room = tv["area_id"]
    lamps = home.lamps(room) if room else []
    shades = home.shades(room) if room else []
    screen, keys, sound, apps, movie = tv_parts(m, tv)
    if not m.phone:
        out = rows_of(m, whole(m, screen, (12, 9), (12, 6)))
        if keys is not None and sound is not None:
            out.append([(8, [(keys, 9)]), (4, [(sound, 9)])])
        else:
            out += wide(keys, 8) + wide(sound, 3)
        out += wide(apps, 5) + wide(movie, 3)
        return out + spread(m.lights(lamps[: 1 if keys is not None else 3]), {1: 3}, 1)

    def build(count: Mapping[str, int]) -> list[Band]:
        out = rows_of(m, whole(m, screen, (12, 8), (12, 5))) + wide(sound, 2)
        near = sorted(lamps[: min(2, count["lights"])], key=lambda row: row["name"].casefold())
        more = lamps[2 : count["lights"]]
        if keys is None:
            more, near = [*near, *more], []
        elif near:
            out.append([(6, [(keys, 6)]), *((6 // len(near), [(tile, 6)]) for tile in m.lights(near))])
        else:
            out += wide(keys, 5)
        out += wide(apps, 2) + spread(m.lights(more), {1: 2, 2: 3, 3: 4})
        out += spread(m.shades(shades[: count["shades"]], in_room=True), {1: 5, 2: 4})
        return out + wide(movie, 2)

    return grow(build, {"lights": 2, "shades": 2}, {"lights": min(len(lamps), 8), "shades": min(len(shades), 6)}, _TV_ROWS)


def _lights(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    lit = home.lit_rooms()
    if not m.phone:
        rooms = [m.room(area_id) for area_id in lit[:MAX_LIGHT_ROOMS]]
        out = wide(rooms[0], 5) if rooms else []
        out += spread(rooms[1:], {1: 3}, 1) + wide(m.scenes(None, "Whole Home"), 3)
        # Lights in no room at all.
        return out or m.spread("light", m.lights(home.lights()[:MAX_LIGHT_ROOMS]))
    at_top = next((area_id for area_id in lit if home.scenes(area_id)), None)
    out = wide(m.scenes(at_top, home.area_names.get(at_top or "", "Scenes")), 2)
    own = [area_id for area_id in lit if not home.is_outside(area_id) and len(home.lights(area_id)) >= 2]
    rest = [
        *(row for area_id in lit if area_id not in own for row in home.lights(area_id)),
        *(row for row in home.lights() if row["area_id"] is None),
    ]
    # In a home with very many lights every room shows fewer.
    most = 12
    while most > 2 and sum(min(most, len(home.lights(area_id))) for area_id in own) + min(most, len(rest)) > MAX_LIGHTS:
        most -= 1
    left = MAX_LIGHTS
    for at, area_id in enumerate(own):
        rows = home.lights(area_id)
        shown = rows[: min(most, left)]
        if len(shown) < 2:
            break
        left -= len(shown)
        out += wide(m.head(home.area_names[area_id], rows), 1)
        out += spread(m.lights(shown), {1: 2, 2: 3, 3: 4 if at else 6})
    shown = rest[: min(most, left)]
    if shown:
        out += wide(m.head("Everywhere else" if own else "Lights", rest), 1)
        out += spread(m.lights(shown, in_room=False), {1: 2, 2: 2})
    return out


def _cleaning(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    robots = [m.entity("vacuum", row) for row in home.robots()[:MAX_ROBOTS]]
    if not robots:
        return []
    if not m.phone:
        return wide(robots[0], 10) + spread(robots[1:], {1: 3}, 1)
    out = wide(robots[0], 8) + m.spread("vacuum", robots[1:])
    machines = home.appliances("washer", "dryer", "dish")[:MAX_APPLIANCES]
    if machines:
        types = {machine["type"] for machine in machines}
        label = "Dishes" if types == {"dish"} else "Laundry and dishes" if "dish" in types else "Laundry"
        tiles = [m.appliance(machine) for machine in machines]
        out += wide(m.head(label), 1) + wide(tiles[0], 4) + spread(tiles[1:], {1: 2}, 1)
    return out


def _energy(m: Maker, _pick: Any) -> list[Band]:
    """What the house uses now, large; then the sun and the battery, the day,
    the car and what can be turned off."""
    home = m.home
    if not home.energy:
        return []
    now = m.free("energy", "Home")
    out = rows_of(m, whole(m, now, *(((12, 8),) if m.phone else ((12, 9), (12, 7)))))
    metered = home.meters or home.of("sensor", classes={"power"})
    top = m.free("usebar", "Using the most") if metered else None
    today = m.free("daychart", "Used today")
    solar = "solar" in home.sources
    sun = free(m, "solarday", lambda: m.free("solarday", "Sun Today"), ((6, 5),), ((6, 6),)) if solar and m.subjects else None
    if not m.phone:
        return out + wide(top, 7) + wide(today, 5)
    heaters = home.of("water_heater")
    heater = thing(m, heaters[0] if heaters else None, "heater", phone=((6, 5), (6, 4)), in_room=False)
    car = whole(m, m.car(home.cars[0]), *(((6, 4),) if heater is not None and sun is None else ()), (12, 6)) if home.cars else None
    # The mock's order: the sun and the day, what draws the most, the car.
    if sun is not None:
        out += rows_of(m, sun, whole(m, today, (6, 5)))
        out += rows_of(m, whole(m, top, (6, 5)), heater) + rows_of(m, car)
    else:
        out += pair(top, today, 5, 5, 5) + rows_of(m, car, heater)
    plugs = home.plugs()[:MAX_PLUGS]
    if plugs:
        tiles = [m.plug(row, meter) for row, meter in plugs]
        out += wide(m.head("Plugs", [row for row, _ in plugs]), 1)
        out += spread(tiles[:2], {1: 2, 2: 4}) + m.spread("plug", tiles[2:])
    return out


def _family(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    people = m.spread("person", [m.person(row) for row in home.people()[: MAX_PEOPLE[m.kind]]])
    calendars = home.calendars()
    calendar = m.entity("calendar", calendars[0]) if calendars else None
    where = wide(m.people_map(), 8)
    if not m.phone:
        return [*people, *wide(calendar, 6), *where, *wide(m.house("leaving"), 3)]
    out = [*where, *people, *wide(calendar, 4)]
    shopping = home.shopping()
    houses = [tile for tile in (m.house("leaving"), m.house("lockup")) if tile is not None]
    if shopping is None:
        return out + spread(houses, {1: 2, 2: 2})
    todo = m.entity("todo", shopping)
    if not houses:
        return out + wide(todo, 4)
    return [*out, [(6, [(todo, 4)]), (6, [(tile, 4 // len(houses)) for tile in houses])]]


def _morning(m: Maker, _pick: Any) -> list[Band]:
    """What is next today, large; then the button that starts the day, the
    coffee, the weather and the car."""
    home = m.home
    kitchen = next(iter(home.rooms_of("kitchen")), None)
    living = home.rooms_of("living")[:1]
    wakes = [area_id for area_id in (next(iter(home.rooms_of("bedroom")), None), kitchen) if area_id]

    def of(rooms: Sequence[str]) -> list[Row]:
        return [row for area_id in rooms for row in home.shades(area_id, ROUTINE_SHADE_CLASSES)]

    shades = of(wakes) or of(living) or home.shades(classes=ROUTINE_SHADE_CLASSES)
    light = home.main_light(kitchen) if kitchen else None
    coffee = home.coffee()
    routine = m.routine(
        "morning",
        "Good Morning",
        {
            "shades": [row for row in shades if is_routine_shade(row)],
            "lights": [light] if light is not None else [],
            "plugs": [coffee] if coffee is not None else [],
            "heat": home.climates(),
        },
    )
    calendars = home.calendars()
    calendar = m.entity("calendar", calendars[0]) if calendars else None
    weather = m.weather()
    if not m.phone:
        return rows_of(m, whole(m, calendar, (12, 8), (12, 6))) + wide(weather, 6) + wide(routine, 3)
    # One shade of each room before a second of any.
    first = [next((row for row in shades if row["area_id"] == area_id), None) for area_id in wakes]
    shown = [row for row in first if row is not None]
    shown = [*shown, *(row for row in shades if row not in shown)][:2]
    sky = whole(m, weather, (6, 4), (12, 3))
    out = rows_of(m, whole(m, calendar, (12, 8), (12, 5))) if calendar is not None else rows_of(m, whole(m, weather, (12, 9), (12, 8)))
    out += rows_of(
        m,
        whole(m, routine, (6, 4), (12, 5)),
        whole(m, m.plug(coffee, home.meter(coffee)), (6, 4), (12, 2)) if coffee is not None else None,
    )
    cabin = m.cabin(home.cars[0], "Car") if home.cars else None
    out += rows_of(
        m, sky if calendar is not None else None, whole(m, cabin, (6, 4), (12, 2))
    )
    things, rings = carried(home, 3)
    if things and m.looks:
        roles = {"things": things, **({"ring": rings} if rings else {})}
        out += rows_of(m, free(m, "doorhooks", lambda: m.free("doorhooks", "By the Door", roles, held=tuple(roles)), ((12, 4),)))
    out += _in_twos(m, [thing(m, row, _cover_look(row), phone=((6, 4),), in_room=False) for row in shown])
    return out + wide(m.entity("light", light) if light is not None else None, 2)


def _kitchen(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = pick or next(iter(home.rooms_of("kitchen")), None)
    timers = [m.entity("timer", row) for row in home.cook_timers()[:MAX_TIMERS]]
    shopping = home.shopping()
    todo = m.entity("todo", shopping) if shopping is not None else None
    machines = [
        m.appliance(machine)
        for machine in home.appliances("oven", "dish")
        if machine["row"]["area_id"] in (room, None)
    ][:4]
    lights = m.lights(home.cook_lights(room)[:8]) if room else []
    player = m.player(home.speaker(room)) if room else None
    if not m.phone:
        beside = [*timers[1:2], *machines][:2]
        return [
            *wide(timers[0] if timers else None, 6),
            *wide(todo, 6),
            *spread(beside, {1: 3, 2: 5}),
            *wide(lights[0] if lights else None, 3),
            *wide(player, 3),
        ]
    out = wide(timers[0] if timers else None, 4) + spread(timers[1:], {1: 2}, 1)
    freezer = home.freezer()
    if freezer is not None:
        cold = m.entity("sensor", freezer, "Freezer")
        out += spread([*machines, cold], {1: 5 if machines else 2, 2: 5, 3: 5})
    else:
        out += spread(machines, {1: 4, 2: 5, 3: 5})
    if todo is None:
        out += spread(lights, {1: 2, 2: 4, 3: 6})
    elif len(lights) >= 2:
        out.append([(6, [(todo, 8)]), (6, [(tile, 4) for tile in lights[:2]])])
        out += spread(lights[2:], {1: 2, 2: 3, 3: 4})
    else:
        out += pair(todo, lights[0] if lights else None, 6, 8, 2)
    return out + wide(player, 2)


def _outside(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    areas = [area_id for area_id in home.rooms if home.is_outside(area_id)]
    # A garage's light is the last of them.
    areas.sort(key=lambda area_id: has_word(home.area_names[area_id], ("garage",)))
    rows = [row for area_id in areas for row in home.lights(area_id)]
    doors = m.locks(home.gates("gate", "door") + home.gates("garage"))
    valves = [m.entity("valve", row) for row in home.valves()]
    camera = wide(m.camera(home.outside_cameras()), 5 if m.phone else 6)
    # An awning over the terrace.
    shades = [row for row in home.shades() if home.is_outside(row["area_id"])][:4]
    mowers = [m.entity("vacuum", row) for row in home.mowers()[:2]]
    if not m.phone:
        lights = m.lights(rows[:4], in_room=False)
        few = not (lights or doors or camera)
        return [
            *rows_of(m, whole(m, m.weather(), (12, 8), (12, 6))),
            *m.spread("light", lights),
            *([] if lights else m.spread("valve", valves[:2])),
            *spread(doors[:3], {1: 3}, 1),
            *m.spread("shade", m.shades(shades[:2])),
            *camera,
            *(m.spread("vacuum", mowers, 1) if few else []),
        ]
    lights = m.lights(rows[:6], in_room=False)
    growing = [*lights, *valves[:3]]
    return [
        *rows_of(m, whole(m, m.weather(), (12, 9), (12, 8))),
        *camera,
        *spread(growing, {1: 2 if lights else 4, 2: 4, 3: 5}),
        *spread(doors[:6], {1: 2, 2: 2}),
        *m.spread("shade", m.shades(shades)),
        *m.spread("vacuum", mowers),
    ]


def _car(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    car = next((one for one in home.cars if one["level"]["id"] == pick), home.cars[0] if home.cars else None)
    if car is None:
        return []
    doors = m.entity("lock", car["lock"], "Doors") if car["lock"] is not None else None
    cabin = m.cabin(car)
    garages = home.gates("garage")
    garage = m.locks(garages[:1])[0] if garages else None
    weather = wide(m.weather(), 3)
    if not m.phone:
        return [
            *wide(m.car(car), 6), *pair(doors, cabin, 6, 3, 6), *wide(garage, 3), *weather,
        ]
    place = car["place"]
    where = m.free("map", car["name"], {"who": [place["id"]]}, held=("who",), icon="car.fill") if place is not None else None
    return [
        *wide(m.car(car), 7), *wide(doors, 2), *pair(cabin, garage, 4, 2, 2), *wide(where, 5), *weather,
    ]


_LAYOUTS: dict[str, Callable[[Maker, str | None], list[Band]]] = {
    "home": _home,
    "security": _security,
    "night": _night,
    "climate": _climate,
    "tv": _tv,
    "lights": _lights,
    "cleaning": _cleaning,
    "energy": _energy,
    "family": _family,
    "morning": _morning,
    "kitchen": _kitchen,
    "outside": _outside,
    "car": _car,
    **MORE_LAYOUTS,
    **LOOK_LAYOUTS,
    **SUBJECT_LAYOUTS,
}


# ── a room ───────────────────────────────────────────────────────────────


def live_room_rows(home: Home, area_id: str) -> list[Row]:
    """The things of a room its page of live tiles shows when nobody picked
    them: those of today's room page (``ready_page.room_rows``), its cameras,
    the machines that wash or cook, the plugs with a meter and the quality of
    its air."""
    kept = {row["id"] for row in room_rows(area_id, home.rows, home.states)}
    kept |= {row["id"] for row in home.cameras()}
    kept |= {machine["row"]["id"] for machine in home.appliances("oven", "dish", "washer", "dryer")}
    kept |= {row["id"] for row, _ in home.plugs()}
    kept |= {row["id"] for row in home.air() if row["device_class"] != "humidity"}
    return [row for row in home.rows if row["area_id"] == area_id and row["id"] in kept]


def _room_bands(m: Maker, area_id: str, rows: Sequence[Row]) -> list[Band]:
    """A room from the top: the whole room, where it has lights to speak of, its camera, its lights, shades and windows, how
    warm it is, what plays, its machines and doors, then the rest as small
    buttons."""
    home = m.home
    rows = rows[:MAX_ROOM_THINGS]
    left = {row["id"]: row for row in rows}

    def take(fits: Callable[[Row], bool], most: int = 12) -> list[Row]:
        found = [row for row in left.values() if fits(row)][:most]
        for row in found:
            del left[row["id"]]
        return found

    def of(*domains: str, classes: Collection[str] | None = None, most: int = 12) -> list[Row]:
        return take(
            lambda row: domain_of(row["id"]) in domains and (classes is None or device_class(row) in classes), most
        )

    machines = {machine["row"]["id"]: machine for machine in home.appliances("oven", "dish", "washer", "dryer")}
    meters = {row["id"]: meter for row, meter in home.plugs()}

    def tiles(face: str, found: Iterable[Row]) -> list[Tile]:
        return [m.entity(face, row, in_room=True) for row in found]

    cameras = of("camera", most=MAX_CAMERAS)
    camera = wide(m.camera(cameras, "Cameras"), 6)
    lights = tiles("light", of("light"))
    shades = m.shades(of("cover", classes={*SHADE_CLASSES, ""}, most=8), in_room=True)
    openings = tiles("opening", of("binary_sensor", classes=OPENING_CLASSES))
    climates = tiles("climate", of("climate", most=4))
    fans = tiles("fan", of("fan", most=6))
    tvs = tiles("tv", of("media_player", classes={"tv"}, most=2))
    players = [m.player(row, in_room=True) for row in of("media_player", most=1)]
    cooks = [m.appliance(machines[row["id"]]) for row in take(lambda row: row["id"] in machines, 4)]
    locks = tiles("lock", of("lock", most=6))
    gates = m.locks(of("cover", classes=GATE_CLASSES, most=6), in_room=True)
    plugs = [
        m.plug(row, meters.get(row["id"]), in_room=True)
        for row in take(lambda row: row["id"] in meters or first_face(row, looks=False) == "plug", 8)
    ]
    numbers = tiles("number", of("number", "input_number", most=4))
    out = rows_of(m, big_room(m, area_id)) if len(lights) >= 2 else []

    if m.phone:
        out += camera
    if len(fans) == 1 and not climates and len(lights) == 1:
        # A light and a fan side by side, as in an office.
        out += spread([lights.pop(), fans.pop()], {2: 5 if m.phone else 7})
    if m.phone:
        few = 5 if len(rows) <= 6 else 4
        out += spread(lights, {1: 2, 2: few, 3: 6 if len(lights) <= 3 else 4})
    else:
        out += spread(lights, {1: 3, 2: 5}, 1 if len(lights) <= 2 else 2)
    if len(shades) == 1 and len(openings) == 1:
        out += spread([openings.pop(), shades.pop()], {2: 4 if m.phone else 6})
    out += m.spread("shade", shades) + m.spread("opening", openings)
    if len(climates) == 1 and len(fans) == 1:
        out += spread([climates.pop(), fans.pop()], {2: 5 if m.phone else 7})
    out += m.spread("climate", climates) + m.spread("fan", fans)
    out += spread(tvs, {1: 2 if m.phone else 3}, 1)
    out += wide(players[0] if players else None, 2 if m.phone else 3)
    out += spread(cooks, {1: 4 if m.phone else 3}, 1)
    out += m.spread("lock", gates)
    if not m.phone:
        out += camera
    out += m.spread("lock", locks)
    out += m.spread("vacuum", tiles("vacuum", of("vacuum", "lawn_mower", most=2)))
    out += m.spread("valve", tiles("valve", of("valve", classes={"water", ""}, most=6)))
    out += m.spread("humid", tiles("humid", of("humidifier", most=4)))
    out += m.spread("heater", tiles("heater", of("water_heater", most=2)))
    out += spread(numbers, {1: 2 if m.phone else 3}, 1)
    out += m.spread("plug", plugs)
    air = tiles("sensor", take(lambda row: domain_of(row["id"]) == "sensor" and first_face(row, looks=False) == "sensor", 6))
    out += wide(air.pop(), 5 if m.phone else 6) if len(air) == 1 else m.spread("sensor", air, 2)
    out += m.spread("alarm", tiles("alarm", of("alarm_control_panel", most=2)))
    small = [m.button(row, in_room=True) for row in left.values()]
    return out + (spread(small, {1: 2, 2: 2, 3: 2}) if m.phone else spread(small, {1: 3, 2: 3}))


# ── the page itself ──────────────────────────────────────────────────────


def _lay(bands: Iterable[Band], page_id: str, name: str, icon: str | None, new_id: Callable[[], str]) -> dict[str, Any]:
    """The bands from the top down, as a page."""
    page = _Page(iter(new_id, None))
    for band in bands:
        col = 0
        top = page.top
        for cols, tiles in band:
            page.top = top
            for tile, rows in tiles:
                page.put(tile, col, cols, rows)
                page.top += rows
            col += cols
    return page.page(page_id, name, icon)


def live_page(
    home: Home,
    page: str,
    page_id: str,
    new_id: Callable[[], str],
    device_kind: str,
    *,
    name: str | None = None,
    pick: str | None = None,
    subjects: bool = True,
) -> dict[str, Any]:
    """One of the pages, with only tiles the device draws (``subjects``:
    ``live_tiles.draws_subjects``). ``pick`` is what the person chose of
    :func:`page_asks`: an area's id, the id of a TV or of a car's battery, or a
    style's; one that is no answer falls back to the first. A page the home has nothing
    for has no tiles."""
    asked = page_asks(home, page)
    pick = pick if asked and any(option["id"] == pick for option in asked["options"]) else None
    # The children's page keeps its fun looks.
    maker = Maker(home, device_kind, new_id, subjects, older=page == "kids", looks=page in LOOKS_PAGE_IDS)
    bands = settle(maker, _LAYOUTS[page](maker, pick))
    if page != "style":
        return _lay(bands, page_id, name or PAGES[page]["name"], PAGES[page]["icon"], new_id)
    # The one page in a whole style, which is its name too.
    style = pick or STYLES[0][0]
    return {**_lay(bands, page_id, name or dict(STYLES)[style], PAGES[page]["icon"], new_id), DRESS_KEY: style}


def live_room_page(
    home: Home,
    area_id: str,
    rows: Sequence[Row],
    page_id: str,
    new_id: Callable[[], str],
    device_kind: str,
    name: str | None = None,
    subjects: bool = True,
) -> dict[str, Any]:
    """A room's page of live tiles. ``rows`` are of ``home`` (``home.by_id``)."""
    room = home.area_names[area_id]
    maker = Maker(home, device_kind, new_id, subjects)
    bands = settle(maker, _room_bands(maker, area_id, rows))
    return _lay(bands, page_id, name or room, room_icon(room), new_id)


# ── which pages ──────────────────────────────────────────────────────────


def _need_holds(home: Home, need: Mapping[str, Any]) -> bool:
    """One line of the table's ``needs`` (``pageNeeds``)."""
    if "rooms" in need:
        return len(home.lit_rooms()) >= need["rooms"]
    if need.get("energy"):
        return home.energy
    if need.get("book"):
        return home.book is not None
    if need.get("device") == "car":
        return bool(home.cars)
    if "device" in need:
        return bool(home.appliances("washer", "dryer", "dish", "oven"))

    def count(fit: Mapping[str, Any]) -> int:
        # Batteries and updates are among what is for setup, which no other
        # page looks at.
        if fit["domains"] == ["update"]:
            return len(home.found("updates", "updates"))
        if fit.get("classes") == ["battery"]:
            return len(home.found("batteries", "batteries"))
        rows = home.of(*fit["domains"], classes=set(fit["classes"]) if "classes" in fit else None)
        return sum(
            # A lamp in the office is an office lamp, whatever its name is.
            ("nameWords" not in fit or has_word(home.text(row), fit["nameWords"]))
            and (not fit.get("outside") or home.is_outside(row["area_id"]))
            and all(name in row["attributes"] for name in fit.get("attributes", ()))
            for row in rows
        )

    return any(count(fit) >= fit.get("least", 1) for fit in need.get("any", ()))


def page_asks(home: Home, page: str) -> dict[str, Any] | None:
    """What to ask before the page is made, when the home has more than one:
    ``{"what", "words", "send", "options": [{"id", "name"}]}``, the best guess
    first. ``send`` is the key of the ask the answer's id goes in: ``area_id``,
    or ``entity_ids``, a list of that one id (a TV's, a car's, or a style's)."""
    if page in ("night", "kitchen"):
        rooms = home.rooms_of("bedroom" if page == "night" else "kitchen")
        ask = ("room", "Which bedroom" if page == "night" else "Which kitchen", "area_id",
               [{"id": area_id, "name": home.area_names[area_id]} for area_id in rooms])
    elif page == "tv":
        ask = ("tv", "Which TV", "entity_ids", [{"id": row["id"], "name": row["name"]} for row in home.tvs()])
    elif page == "car":
        ask = ("car", "Which car", "entity_ids",
               [{"id": car["level"]["id"], "name": car["name"]} for car in home.cars])
    elif (ask := more_asks(home, page) or look_asks(home, page) or subject_asks(home, page)) is None:
        return None
    what, words, send, options = ask
    return {"what": what, "words": words, "send": send, "options": options} if len(options) > 1 else None


def _has_faces(spec: dict[str, Any]) -> bool:
    """Whether the table has every tile the page names. One page that is ahead
    of its tiles would else take the whole list with it."""
    return all(face in FACES or face in TABLE["plain"] for ids in spec["faces"].values() for face in ids)


def page_choices(home: Home, newer: bool = True, looks: bool = True, subjects: bool = True) -> list[dict[str, Any]]:
    """Every page in the table's order, but for one of the family book that has
    something in it, which comes right after Home: ``kind``, ``name``, ``icon``,
    ``line``, ``ready``, and ``why`` for one this home cannot fill, or
    ``ask`` (:func:`page_asks`). Without ``newer`` those of
    :data:`NEWER_PAGE_IDS` are left out, without ``looks`` those of
    :data:`LOOKS_PAGE_IDS`, and without ``subjects`` those of
    :data:`SUBJECTS_PAGE_IDS`."""
    out = []
    for page, spec in PAGES.items():
        if (
            (page in NEWER_PAGE_IDS and not newer) or (page in LOOKS_PAGE_IDS and not looks)
            or (page in SUBJECTS_PAGE_IDS and not subjects) or not _has_faces(spec)
        ):
            continue
        # What the table asks of a home, and never a page that comes out empty.
        ready = all(_need_holds(home, need) for need in spec["needs"]) and all(
            _LAYOUTS[page](Maker(home, kind, lambda: ""), None) for kind in HIGH
        )
        row = {
            "kind": page, "name": spec["name"], "icon": spec["icon"], "line": spec["line"], "ready": ready,
        }
        if not ready:
            row["why"] = _WHY[page]
        elif (ask := page_asks(home, page)) is not None:
            row["ask"] = ask
        out.append(row)
    return in_order(out, {row["kind"] for row in out if row["ready"] and is_filled(home, row["kind"])})
