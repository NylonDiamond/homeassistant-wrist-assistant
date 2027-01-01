"""The ready-made pages laid out by hand for an iPad: Home, House, Cameras,
Family Board, Living Room, Kitchen and Energy (app repo ``docs/ipad_plan_2026-12.md`` and its
mocks, whose places are the target). Every other page is the iPhone's, made to
fill (``pad_fill.py``).

A page has 36 columns and 21 rows on a screen::

    +------------ wide, 24 ------------+           +
    |                                  |           |
    +---- left, 12 ---+---- mid, 12 ---+ right, 12 |
    |                 |                |           |
    +-----------------+----------------+-----------+

A column is a list of parts from the top down (:func:`part`), each with how
much it matters and one or more heights. Those that matter most are taken
while they fit (:func:`column`), so what a home lacks makes room for the next,
and then the column grows to the end of the screen. A home that cannot fill
all three columns so gets the same tiles in columns of 18, as ``pad_fill.py``
lays out any page.

``house``, ``cameras``, ``familyboard`` and ``living`` are pages only an iPad
has, with their words here (:data:`PAD_PAGES`), and the faces ``roompane`` and
``weekboard`` are ones only an iPad page has (``pad_faces.json``). Neither are in ``live_tiles.json``, whose pages
have an iPhone and a watch layout each.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import copy
import json
from collections.abc import Callable, Iterable, Mapping, Sequence
from pathlib import Path
from typing import Any, NamedTuple

from .library import PAD_LOOK
from .live_home import Home, Row
from .live_page_maker import Band, Maker, Tile, height, pair, spread, wide
from .live_pages import (
    LOOKS_PAGE_IDS,
    live_page,
    live_room_page,
    live_room_rows,
    page_asks,
    page_choices,
    tv_parts,
)
from .live_rows import free, rows_of, settle
from .live_tiles import FACES, ID_PREFIX, LIVE_CONTROL, LIVE_KEY, PAGES, face_fits
from .map_page import _TILE_KEYS as _MAP_TILE_KEYS
from .map_page import home_map_entity_id, map_floor_name
from .pad_fill import PAD_COLUMNS, PAD_ROWS, face_of, pad_items, stretch
from .ready_page import _Page
from .starter_page import _TILE_KEYS

PAD_FACES: dict[str, dict[str, Any]] = {
    face["id"]: face
    for face in json.loads((Path(__file__).parent / "pad_faces.json").read_text(encoding="utf-8"))["faces"]
}

# The pages only an iPad has, as ``live_tiles.json`` has the others, and why a
# home cannot fill one.
PAD_PAGES: dict[str, dict[str, str]] = {
    "house": {
        "name": "House",
        "icon": "map.fill",
        "line": "Your home map, with the devices of the room you tap beside it.",
        "why": "No home map yet",
    },
    "cameras": {
        "name": "Cameras",
        "icon": "video.fill",
        "line": "The front door large, every other camera under it, and the locks beside them.",
        "why": "No cameras yet",
    },
    "familyboard": {
        "name": "Family Board",
        "icon": "calendar",
        "line": "Everybody's week, large, with the chores, who is home and the shopping list around it.",
        "why": "No calendar yet",
    },
    "living": {
        "name": "Living Room",
        "icon": "sofa.fill",
        "line": "What is on, the remote, the music in every room, and the light.",
        "why": "No living room yet",
    },
}

# How far from the end of the screen a column may stop. More looks half empty.
_MAY_LACK = 3
# How many cameras are on the Cameras page; the last place has all others.
_MAX_CAMERAS = 9

_WIDE = 24


class Part(NamedTuple):
    """Something for a column: how much it matters (1 is most), and the ways
    it can be there, the best one first."""

    rank: int
    ways: list[list[Band]]


class Pad(NamedTuple):
    """An iPad page: ``wide`` in rows of 24 columns, and the parts of the
    three columns. ``narrow`` is what ``wide`` holds in rows of 12, for a home
    whose columns stay too short."""

    wide: list[Band]
    narrow: list[Band]
    left: list[Part]
    mid: list[Part]
    right: list[Part]


def part(rank: int, *ways: list[Band]) -> Part:
    return Part(rank, [way for way in ways if way])


def column(parts: Sequence[Part], rows: int) -> list[Band]:
    """The parts that fit in ``rows``, in their order: what matters most is
    taken first, each in the best way there is still room for."""
    taken: dict[int, list[Band]] = {}
    left = rows
    for at in sorted(range(len(parts)), key=lambda at: parts[at].rank):
        way = next((way for way in parts[at].ways if height(way) <= left), None)
        if way is None and not taken and parts[at].ways:
            way = parts[at].ways[-1]
        if way is not None:
            taken[at] = way
            left -= height(way)
    return [band for at in sorted(taken) for band in taken[at]]


def _fills(parts: Sequence[Part], rows: int) -> bool:
    """Whether the parts are enough for a column of ``rows``."""
    places = stretch(_tiles_of(column(parts, rows))[1], rows)
    return max((place["row"] + place["rowSpan"] for place in places), default=0) >= rows - _MAY_LACK


# ── what several pages have ──────────────────────────────────────────────


def _door_rows(home: Home) -> list[Row]:
    """Every lock, garage and gate once: the front door, the back door and the
    garage are the first three."""
    locks, gates = home.locks(), home.gates()
    front = 3 - min(len(gates), 1)
    return [*locks[:front], *gates[:1], *locks[front:], *gates[1:]]


def _doors(m: Maker, rows: int) -> list[Band]:
    return spread(m.locks(_door_rows(m.home)[:3]), {1: 4, 2: rows, 3: rows})


def _climate_way(m: Maker, row: Row | None) -> list[list[Band]]:
    if row is None:
        return []
    return [wide(m.entity("climate", row), 6), wide(m.entity("climate", row), 2)]


def _next(rows: Sequence[Row]) -> Row | None:
    return next(iter(rows), None)


def _of(m: Maker, face: str, row: Row | None, **more: Any) -> Tile | None:
    return None if row is None else m.entity(face, row, **more)


# ── the pages ────────────────────────────────────────────────────────────

# How the rooms lie, by how many there are: how many in each row.
_ROOM_ROWS = {
    1: (1,), 2: (1, 1), 3: (1, 2), 4: (1, 3), 5: (1, 2, 2), 6: (1, 2, 3), 7: (1, 3, 3), 8: (2, 3, 3),
    9: (1, 2, 3, 3), 10: (2, 2, 3, 3), 11: (2, 3, 3, 3), 12: (3, 3, 3, 3),
}
_ROOM_HIGH = {1: 6, 2: 5, 3: 4}


def _home(m: Maker, _pick: str | None, _map: Any) -> Pad | None:
    """The sky and the family on the left, every room in the middle, the
    doors and the music on the right."""
    home = m.home
    calendar = wide(_of(m, "calendar", _next(home.calendars())), 5)
    houses = pair(m.house("leaving"), m.house("lockup"), 2, 2, 2)
    rooms = [m.room(area_id) for area_id in home.lit_rooms()[: max(_ROOM_ROWS)]]
    every: list[Band] = []
    for count in _ROOM_ROWS.get(len(rooms), ()):
        every += spread([rooms.pop(0) for _ in range(count)], {count: _ROOM_HIGH[count]})
    warm = _climate_way(m, _next(home.climates()))
    people = m.spread("person", [m.person(row) for row in home.people()[:3]])
    return Pad(
        wide=[],
        narrow=[],
        left=[
            part(1, wide(m.weather(), 8)),
            part(3, calendar),
            # What is left of the column is the map's, so the way out stays.
            part(4, *(wide(m.people_map(), rows) for rows in (7, 6, 5))),
            part(5, people),
            part(2, houses),
        ],
        mid=[
            part(1, every),
            part(2, *warm),
            part(3, wide(m.scenes(None, "Whole Home"), 4), wide(m.scenes(None, "Whole Home"), 2)),
        ],
        right=[
            part(1, wide(m.camera(home.cameras(), "Cameras"), 6)),
            part(2, _doors(m, 5)),
            part(3, wide(m.player(home.speaker()), 5)),
            # With the space between tiles two things to buy need five rows.
            part(4, wide(_of(m, "todo", home.shopping()), 5)),
            part(5, wide(m.still(), 4)),
            part(6, m.spread("alarm", m.alarms())),
        ],
    )


def _map_floor(home: Home, home_map: Any) -> tuple[Mapping[str, Any], str] | None:
    """The floor of the map to begin with, the one with the busiest room, and
    that room; of a map that names no rooms of the home its first floor. None
    for a map on which no room is drawn yet."""
    held = home_map.get("floors") if isinstance(home_map, Mapping) else None
    floors = [
        floor for floor in held if isinstance(floor, Mapping) and floor.get("id") and floor.get("rooms")
    ] if isinstance(held, list) else []
    lit = home.lit_rooms()
    rooms = [*lit, *(area_id for area_id in home.rooms if area_id not in lit)]
    if not floors or not rooms:
        return None
    for area_id in rooms:
        for floor in floors:
            if any(isinstance(room, Mapping) and room.get("areaId") == area_id for room in floor["rooms"]):
                return floor, area_id
    return floors[0], rooms[0]


def _house(m: Maker, _pick: str | None, home_map: Any) -> Pad | None:
    """The home map, alive, and beside it the room picked on it."""
    home = m.home
    found = _map_floor(home, home_map)
    if found is None:
        return None
    floor, area_id = found
    several = len(home_map["floors"]) > 1
    plan = {
        **{key: value for key, value in copy.deepcopy(_MAP_TILE_KEYS).items() if key not in ("gridCol", "gridRow", "colSpan", "rowSpan")},
        "entityId": home_map_entity_id(floor["id"]),
        "customLabel": map_floor_name(dict(floor)) if several else _MAP_TILE_KEYS["customLabel"],
        # Drawn in 3D on the page itself, and it takes its own touches.
        "homeMapLive": True,
    }
    face = PAD_FACES["roompane"]
    pane = {
        **copy.deepcopy(_TILE_KEYS),
        "entityId": f"{ID_PREFIX}{m.new_id().upper()}",
        "customLabel": home.area_names[area_id],
        "icon": face["icon"],
        "color": face["color"].upper(),
        "tileControl": LIVE_CONTROL,
        LIVE_KEY: {"face": "roompane", "set": {"area": area_id}},
    }
    scenes = m.scenes(None, "Whole Home")
    dial = _of(m, "climate", _next(home.climates()))
    night = m.night_routine()
    below = wide(dial, 6) + wide(night, 3)
    return Pad(
        wide=[[(_WIDE, [(plan, PAD_ROWS - 3), (scenes, 3)] if scenes is not None else [(plan, PAD_ROWS)])]],
        narrow=[],
        left=[],
        mid=[],
        right=[
            part(1, wide(pane, 11)),
            part(2, wide(m.head("Whole Home"), 1) + below if below else []),
        ],
    )


def _camera_bands(tiles: Sequence[Tile]) -> list[Band]:
    """The cameras in 24 columns and 21 rows, the first one largest."""

    def row(rows: int, *some: Tile) -> Band:
        return [(_WIDE // len(some), [(tile, rows)]) for tile in some]

    first, rest = tiles[0], tiles[1:]
    beside: Band = [(16, [(first, 13)]), (8, [(rest[0], 7), (rest[1], 6)])] if len(tiles) >= 5 else []
    return {
        1: lambda: [row(13, first)],
        2: lambda: [row(12, first), row(9, *rest)],
        3: lambda: [row(13, first), row(8, *rest)],
        4: lambda: [row(13, first), row(8, *rest)],
        5: lambda: [beside, row(8, *rest[2:])],
        6: lambda: [beside, row(8, *rest[2:])],
        7: lambda: [row(7, *tiles[:2]), row(7, *tiles[2:5]), row(7, *tiles[5:])],
        8: lambda: [row(7, *tiles[:2]), row(7, *tiles[2:5]), row(7, *tiles[5:])],
        9: lambda: [row(7, *tiles[:3]), row(7, *tiles[3:6]), row(7, *tiles[6:])],
    }[len(tiles)]()


def _cameras(m: Maker, _pick: str | None, _map: Any) -> Pad | None:
    """The front door large, the others under it, and the locks beside."""
    home = m.home
    rows = home.cameras()
    if not rows:
        return None

    def live(tile: Tile, small: bool) -> Tile:
        # A picture that moves. A small one has no use for the big stream, and
        # a stream that is not said is picked by the size of the tile.
        return {**tile, "cameraTileLive": True, **({"cameraTileStream": "sub"} if small else {})}

    apart = rows if len(rows) <= _MAX_CAMERAS else rows[: _MAX_CAMERAS - 1]
    # Each tile has its one camera: a tile that says nothing shows them all.
    tiles = [live(m.camera([row]), small=at > 0) for at, row in enumerate(apart)]
    if len(rows) > len(apart):
        tiles.append(live(m.camera(rows[len(apart) :], "More cameras"), small=True))
    openings = [m.entity("opening", row) for row in home.openings()]
    more_doors = m.spread("lock", m.locks(_door_rows(home)[3:6]))
    lamps = [row for row in home.lights() if home.is_outside(row["area_id"])]
    side = [
        part(1, wide(m.still(), 4)),
        part(4, m.spread("alarm", m.alarms())),
        part(2, _doors(m, 4)),
        part(5, m.spread("opening", openings[:3])),
        part(8, m.spread("opening", openings[3:6])),
        part(7, spread(m.lights(lamps[:3], in_room=False), {1: 2, 2: 4, 3: 4})),
        part(6, more_doors),
    ]
    bands = _camera_bands(tiles)
    if len(tiles) == 1:
        # Under one camera there is room for what is beside the others.
        return Pad(
            bands, wide(tiles[0], 6),
            left=[side[0]],
            mid=[side[2], side[1], side[5]],
            right=[
                part(1, wide(m.weather(), 7)), part(2, m.spread("opening", openings[:3])),
                part(3, more_doors),
                part(5, m.spread("opening", openings[3:6])), part(4, wide(m.night_routine(), 5)),
                part(6, m.spread("person", [m.person(row) for row in home.people()[:3]])),
            ],
        )
    narrow = [band for tile in tiles for band in wide(tile, 6)]
    return Pad(bands, narrow, left=[], mid=[], right=side)


# The family and the chores under the week: two rows of two people.
_FAMILY_ROWS = 8


def _familyboard(m: Maker, _pick: str | None, _map: Any) -> Pad | None:
    """Everybody's week, large. Under it the chores and who is home, beside it
    the weather, the shopping list and the stars (app repo
    ``docs/ipad_hub_plan_2027-01.md``, section 7). An app from before the week
    board draws the calendar tile in its place."""
    home = m.home
    calendars = home.calendars()
    if not calendars:
        return None
    week = m.entity("calendar", calendars[0])
    week[LIVE_KEY] = {**week.get(LIVE_KEY, {}), "face": "weekboard"}
    chores = m.free("chores", "Chores") if m.subjects and home.book is not None else None
    stars = m.free("starchart", "Star Chart") if chores is not None and (home.book or {}).get("kids") else None
    if stars is not None:
        # The stars themselves: on the other pages the list of chores stands in
        # for them, and here it is there already.
        face = FACES["starchart"]
        stars = {**stars, "icon": face["icon"], "color": face["color"].upper(), LIVE_KEY: {"face": "starchart"}}
    people = [m.person(row) for row in home.people()[:4]]
    who = spread(people, {1: 5, 2: 5, 3: 5}) if len(people) < 4 else [*pair(*people[:2], 4, 4, 4), *pair(*people[2:], 4, 4, 4)]
    music = wide(m.player(home.speaker()), 5)
    scenes = wide(m.scenes(None, "Whole Home"), 3)
    climate = _climate_way(m, _next(home.climates()))[:1]
    shopping = home.shopping()
    lists = [m.entity("todo", row) for row in ([shopping, *(row for row in home.of("todo") if row["id"] != shopping["id"])] if shopping is not None else [])]
    left = [
        part(1, wide(chores, _FAMILY_ROWS)),
        part(2, wide(lists[1], _FAMILY_ROWS) if len(lists) > 1 else []),
        part(3, music),
        part(4, scenes),
    ]
    mid = [
        part(1, who),
        part(2, pair(m.house("leaving"), m.house("lockup"), 2, 2, 2)),
        part(3, scenes if chores is not None else []),
    ]
    right = [
        part(1, wide(m.weather(), 7)),
        part(2, wide(lists[0] if lists else None, 7)),
        part(3, wide(stars, 7)),
        part(4, music if chores is not None else []),
        *(part(5, way) for way in climate),
    ]
    narrow = wide(week, 13)
    if all(_fills(parts, rows) for parts, rows in ((left, _FAMILY_ROWS), (mid, _FAMILY_ROWS), (right, PAD_ROWS))):
        return Pad([[(_WIDE, [(week, PAD_ROWS - _FAMILY_ROWS)])]], narrow, left, mid, right)
    # Too little for under the week: it is as high as the page, and what there
    # is stands beside it.
    beside = [part(1, wide(m.weather(), 7)), part(2, wide(lists[0] if lists else None, 7)), part(3, wide(chores, 7)), part(4, who), part(5, music), part(6, scenes)]
    if not any(one.ways for one in beside):
        return Pad([[(PAD_COLUMNS, [(week, PAD_ROWS)])]], narrow, [], [], [])
    return Pad([[(_WIDE, [(week, PAD_ROWS)])]], narrow, [], [], beside)


def _living_room(home: Home, pick: str | None) -> str | None:
    rooms = home.rooms_of("living")
    with_tv = {row["area_id"] for row in home.tvs()}
    return pick or next((area_id for area_id in rooms if area_id in with_tv), next(iter(rooms), None))


def _living(m: Maker, pick: str | None, _map: Any) -> Pad | None:
    """What is on, the remote, the music in every room, and the light."""
    home = m.home
    room = _living_room(home, pick)
    tv = next((row for row in home.tvs() if row["area_id"] == room), None) if room else None
    if tv is None:
        return None
    screen, keys, sound, apps, movie = tv_parts(m, tv)
    remote = home.tv_remote(tv)
    rockers = m.entity(
        "tvrockers", tv, "Volume and Channel", {"remote": remote["id"]} if remote is not None else None
    ) if keys is not None and face_fits("tvrockers", tv) else None
    speakers = home.speakers()
    every = m.free("speakers", "Speakers", {"speakers": [row["id"] for row in speakers]}, held=("speakers",)) if len(speakers) >= 2 else None
    lamps = home.lamps(room)
    lamps_shown = [*sorted(lamps[:3], key=lambda row: home.lights(room).index(row)), *lamps[3:6]]
    fans = [m.entity("fan", row, in_room=True) for row in home.of("fan", area=room)[:2]]
    warm = _next(home.of("climate", area=room)) or _next(home.climates())
    openings = [m.entity("opening", row, in_room=True) for row in home.openings() if row["area_id"] == room]
    return Pad(
        wide=[[(_WIDE, [(screen, 9)])]],
        narrow=wide(screen, 5),
        left=[
            part(1, pair(keys, rockers, 6, 6, 6)),
            part(2, wide(apps, 2)),
            part(3, wide(sound, 2)),
            part(4, wide(movie, 2)),
        ],
        mid=[
            part(1, wide(m.player(home.speaker(room) or _next(speakers)), 6)),
            part(2, wide(every, 6)),
            part(3, m.spread("opening", openings[:3])),
            part(4, m.spread("fan", fans)),
        ],
        right=[
            part(1, wide(m.scenes(room, home.area_names[room]) if home.scenes(room) else None, 4)),
            part(2, spread(m.lights(lamps_shown[:3]), {1: 2, 2: 5, 3: 6})),
            part(5, spread(m.lights(lamps_shown[3:6]), {1: 2, 2: 3, 3: 4})),
            part(4, m.spread("shade", m.shades(home.shades(room)[:2], in_room=True))),
            part(3, *_climate_way(m, warm)),
        ],
    )


def _kitchen(m: Maker, pick: str | None, _map: Any) -> Pad | None:
    """The timer to read across the room, the list, and the stove's light."""
    home = m.home
    room = pick or next(iter(home.rooms_of("kitchen")), None)
    timers = [m.entity("timer", row) for row in home.cook_timers()[:3]]
    todo = _of(m, "todo", home.shopping())
    machines = [
        m.appliance(machine)
        for machine in home.appliances("oven", "dish")
        if machine["row"]["area_id"] in (room, None)
    ][:3]
    freezer = home.freezer()
    if freezer is not None and len(machines) < 3:
        machines.append(m.entity("sensor", freezer, "Freezer"))
    lights = m.lights(home.cook_lights(room)[:4]) if room else []
    shades = m.shades(home.shades(room)[:2]) if room else []
    # The one of the kitchen: the whole home's has a page of its own.
    warm = _of(m, "climate", _next(home.of("climate", area=room))) if room else None
    beside = [*shades[: 1 if warm is not None else 2], *([warm] if warm is not None else [])]
    player = m.player(home.speaker(room) if room else None) or m.player(home.speaker())
    return Pad(
        wide=[[(_WIDE, [(timers[0], 7)])]] if timers else [],
        narrow=wide(timers[0], 4) if timers else [],
        left=[
            part(2, spread(timers[1:], {1: 2}, 1)),
            part(1, wide(todo, 12), wide(todo, 10)),
        ],
        mid=[
            part(1, spread(machines, {1: 4, 2: 5, 3: 5})),
            part(3, wide(_of(m, "calendar", _next(home.calendars())), 4)),
            part(2, wide(player, 5)),
        ],
        right=[
            part(1, wide(m.camera(home.cameras()[:1]), 6)),
            part(2, spread(lights[:2], {1: 4, 2: 6})),
            part(5, spread(lights[2:4], {1: 2, 2: 4})),
            part(3, spread(beside, {1: 5, 2: 5})),
            part(4, wide(m.weather(), 4)),
        ],
    )


def _energy(m: Maker, _pick: str | None, _map: Any) -> Pad | None:
    """Where the power comes from, the whole day, and what to turn off."""
    home = m.home
    if not home.energy:
        return None
    metered = home.meters or home.of("sensor", classes={"power"})
    plugs = home.plugs()[:8]
    tiles = [m.plug(row, meter) for row, meter in plugs]
    head = wide(m.head("Plugs", [row for row, _ in plugs]), 1) if plugs else []
    every = [
        head + spread(tiles[:2], {1: 2, 2: 4}) + spread(tiles[2:count], {1: 2, 2: 3})
        for count in (4, 2)
    ]
    now = m.free("energy", "Home")
    solar = "solar" in home.sources and m.subjects
    sun = rows_of(m, free(m, "solarday", lambda: m.free("solarday", "Sun Today"), ((12, 5),))) if solar else []
    return Pad(
        wide=[[(_WIDE, [(now, 11)])]],
        narrow=wide(now, 6),
        left=[part(1, wide(m.free("daychart", "Used today"), 5 if sun else 10)), part(2, sun)],
        mid=[part(1, wide(m.free("usebar", "Using the most") if metered else None, 10))],
        right=[
            part(1, wide(m.car(home.cars[0]) if home.cars else None, 5)),
            part(2, wide(_of(m, "heater", _next(home.of("water_heater"))), 4)),
            part(3, *every),
            part(5, spread(tiles[4:], {1: 2, 2: 3}) if len(tiles) > 4 else []),
            part(4, wide(m.weather(), 4)),
        ],
    )


PAD_LAYOUTS: dict[str, Callable[[Maker, str | None, Any], Pad | None]] = {
    "home": _home,
    "house": _house,
    "cameras": _cameras,
    "familyboard": _familyboard,
    "living": _living,
    "kitchen": _kitchen,
    "energy": _energy,
}


# ── the page itself ──────────────────────────────────────────────────────


def _settled(m: Maker, pad: Pad) -> Pad:
    """The page with every Modern look at a size it was drawn for."""

    def parts(column: Sequence[Part]) -> list[Part]:
        return [Part(one.rank, [settle(m, way) for way in one.ways]) for one in column]

    return pad._replace(left=parts(pad.left), mid=parts(pad.mid), right=parts(pad.right))


def _tiles_of(bands: Iterable[Band]) -> tuple[list[Tile], list[dict[str, Any]]]:
    """The tiles of bands from the top down, and the place of each."""
    tiles: list[Tile] = []
    places: list[dict[str, Any]] = []
    top = 0
    for band in bands:
        col = 0
        for cols, stack in band:
            row = top
            for tile, rows in stack:
                tiles.append(tile)
                places.append({"col": col, "row": row, "colSpan": cols, "rowSpan": rows, "face": face_of(tile)})
                row += rows
            col += cols
        top += height([band])
    return tiles, places


def _lay(pad: Pad) -> list[tuple[Tile, dict[str, int]]] | None:
    """Every tile with its place on 36 columns, or None when a column stays
    too short."""
    tiles, places = _tiles_of(pad.wide)
    out = list(zip(tiles, places))
    under = height(pad.wide)
    columns = [(24, 0, pad.right)]
    if pad.wide and sum(cols for cols, _ in pad.wide[0]) == PAD_COLUMNS:
        # One thing over the whole page.
        columns = []
    elif under < PAD_ROWS:
        columns += [(0, under, pad.left), (12, under, pad.mid)]
    for col, top, parts in columns:
        rows = PAD_ROWS - top
        tiles, places = _tiles_of(column(parts, rows))
        grown = stretch(places, rows)
        if max((place["row"] + place["rowSpan"] for place in grown), default=0) < rows - _MAY_LACK:
            return None
        out += [(tile, {**place, "col": place["col"] + col, "row": place["row"] + top}) for tile, place in zip(tiles, grown)]
    return out


def _page(placed: Iterable[tuple[Tile, Mapping[str, int]]], page_id: str, name: str, icon: str, new_id: Callable[[], str]) -> dict[str, Any]:
    page = _Page(iter(new_id, None))
    for tile, place in sorted(placed, key=lambda one: (one[1]["row"], one[1]["col"])):
        page.top = place["row"]
        page.put(tile, place["col"], place["colSpan"], place["rowSpan"])
    return page.page(page_id, name, icon)


def filled(page: Mapping[str, Any]) -> dict[str, Any]:
    """An iPhone page as an iPad page that fills the screen."""
    return _whole({**page, "items": pad_items(page["items"])})


def _whole(page: Mapping[str, Any]) -> dict[str, Any]:
    return {**page, "columns": PAD_COLUMNS, **PAD_LOOK}


def pad_page(
    home: Home,
    page: str,
    page_id: str,
    new_id: Callable[[], str],
    *,
    name: str | None = None,
    pick: str | None = None,
    home_map: Any = None,
    subjects: bool = True,
) -> dict[str, Any]:
    """One of the pages for an iPad: of ``live_pages.PAGE_IDS``, or of
    :data:`PAD_PAGES`. ``home_map`` is the stored map of the home
    (``home_map_store.py``), or None. A page the home has nothing for has no
    tiles."""
    spec = PAD_PAGES.get(page) or PAGES[page]
    asked = pad_asks(home, page)
    chosen = pick if asked and any(option["id"] == pick for option in asked["options"]) else None
    room = _living_room(home, chosen) if page == "living" else None
    # That page is of one room, so it has the room's own name: Family Room.
    title = name or (home.area_names[room] if room is not None else spec["name"])
    maker = Maker(home, "iphone", new_id, subjects, looks=page in LOOKS_PAGE_IDS)
    pad = PAD_LAYOUTS[page](maker, chosen, home_map) if page in PAD_LAYOUTS else None
    pad = _settled(maker, pad) if pad is not None else None
    placed = _lay(pad) if pad is not None else None
    if placed is not None:
        return _whole(_page(placed, page_id, title, spec["icon"], new_id))
    if pad is not None:
        parts = [one for parts in (pad.left, pad.mid, pad.right) for one in parts if one.ways]
        bands = [*pad.narrow, *(band for one in parts for band in one.ways[0])]
        return filled(_page(zip(*_tiles_of(bands)), page_id, title, spec["icon"], new_id))
    if room is not None:
        # No TV in it: the room's own page.
        whole = live_room_page(home, room, live_room_rows(home, room), page_id, new_id, "iphone", title, subjects)
        return filled({**whole, "switcherIcon": spec["icon"]})
    if page in PAD_PAGES:
        return _whole(_page((), page_id, title, spec["icon"], new_id))
    return filled(live_page(home, page, page_id, new_id, "iphone", name=name, pick=pick, subjects=subjects))


# ── which pages ──────────────────────────────────────────────────────────


def pad_asks(home: Home, page: str) -> dict[str, Any] | None:
    """``live_pages.page_asks``, and which living room."""
    if page != "living":
        return page_asks(home, page) if page not in PAD_PAGES else None
    first = _living_room(home, None)
    rooms = sorted(home.rooms_of("living"), key=lambda area_id: area_id != first)
    if len(rooms) < 2:
        return None
    options = [{"id": area_id, "name": home.area_names[area_id]} for area_id in rooms]
    return {"what": "room", "words": "Which living room", "send": "area_id", "options": options}


def pad_choices(home: Home, newer: bool = True, looks: bool = True, home_map: Any = None, subjects: bool = True) -> list[dict[str, Any]]:
    """``live_pages.page_choices`` for an iPad: the pages only it has come
    right after Home, and its own Living Room is there in place of the iPhone's."""
    own = []
    for page, spec in PAD_PAGES.items():
        ready = bool(pad_page(home, page, "", lambda: "", home_map=home_map)["items"])
        row = {"kind": page, "name": spec["name"], "icon": spec["icon"], "line": spec["line"], "ready": ready}
        if not ready:
            row["why"] = spec["why"]
        elif (ask := pad_asks(home, page)) is not None:
            row["ask"] = ask
        own.append(row)
    every = [row for row in page_choices(home, newer, looks, subjects) if row["kind"] not in PAD_PAGES]
    return [*every[:1], *own, *every[1:]]
