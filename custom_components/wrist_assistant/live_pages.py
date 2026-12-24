"""The thirteen ready-made pages of live tiles, and a room's page of them.

Home, Security, Good Night, Climate, TV, Lights, Cleaning, Energy, Family,
Morning, Kitchen, Outside and Car (app repo ``docs/live_tiles_plan_2026-12.md``
and its mocks, whose places and sizes are the target), each laid out once for
an iPhone and once for a watch, and filled from the home (``live_home.py``).

A page is a plain page of plain tiles: each is one anybody can put on any
page. How a page fills:

- every row of tiles is 12 columns wide. What the home lacks is left out, its
  neighbor takes the width, and the rows close;
- what the home has more of goes on in the mock's rhythm (three across, then
  two), up to the caps below;
- what is only good to have (a third fan, a second pair of shades) is added
  while the page stays as long as the mock's (:func:`_grow`).

A routine tile holds its own list of what it locks, closes and turns off, by
name, so nothing joins it later unseen. No page ever stores a lock, a garage,
a gate or a cover that does not say what it is for a routine that opens things,
or for one whose undo does.

``PAGE_IDS`` and the names, icons and needs come from the table
(``live_tiles.json``). Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import copy
import json
import re
from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
from typing import Any

from .const import LIVE_MAX_BYTES, LIVE_MAX_LIST
from .live_home import GATE_CLASSES, OPENING_CLASSES, ROUTINE_SHADE_CLASSES, SHADE_CLASSES, Home, Row
from .live_tiles import (
    FACES,
    ID_PREFIX,
    LIVE_KEY,
    PAGES,
    device_class,
    domain_of,
    face_fits,
    first_face,
    has_features,
    has_word,
    live_fields,
    name_text,
    role_found,
)
from .new_tile import DEFAULT_THEME, new_entity_tile
from .ready_page import _Page, room_icon, room_rows, split_even
from .starter_page import _TILE_KEYS, is_tv_remote

PAGE_IDS: tuple[str, ...] = tuple(PAGES)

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
MAX_TIMERS = 4
MAX_SCENES = 12
MAX_CAMERAS = 24
MAX_ROOM_THINGS = 48

_THERMOSTAT = re.compile(r"\s+(thermostat|climate)$", re.IGNORECASE)

# How long the mocks' own pages are, in rows. Extras stop there.
_CLIMATE_ROWS = {"iphone": 26, "watch": 21}
_TV_ROWS = 21

# How high a tile of a face is, by how many share its row.
_HIGH: dict[str, dict[str, dict[int, int]]] = {
    "iphone": {
        "light": {1: 2, 2: 3, 3: 6},
        "lock": {1: 2, 2: 4, 3: 4},
        "opening": {1: 2, 2: 4, 3: 6},
        "shade": {1: 5, 2: 5},
        "fan": {1: 2, 2: 5},
        "climate": {1: 2, 2: 5},
        "sensor": {1: 2, 2: 4, 3: 4},
        "humid": {1: 4, 2: 4},
        "heater": {1: 4, 2: 4},
        "valve": {1: 4, 2: 4, 3: 5},
        "plug": {1: 2, 2: 2},
        "person": {1: 4, 2: 4, 3: 5},
        "vacuum": {1: 2, 2: 5},
        "appliance": {1: 4, 2: 5, 3: 5},
        "room": {1: 2, 2: 4, 3: 4},
        "number": {1: 2},
        "alarm": {1: 2, 2: 5},
        "tv": {1: 2, 2: 4},
        "player": {1: 2},
        "timer": {1: 2},
        "camera": {1: 6},
    },
    "watch": {
        "light": {1: 3, 2: 5},
        "lock": {1: 3, 2: 5},
        "opening": {1: 3, 2: 6},
        "shade": {1: 3, 2: 6},
        "fan": {1: 3, 2: 7},
        "climate": {1: 3, 2: 5},
        "sensor": {1: 3, 2: 5},
        "humid": {1: 5, 2: 5},
        "heater": {1: 5, 2: 5},
        "valve": {1: 3, 2: 5},
        "plug": {1: 3, 2: 5},
        "person": {1: 5, 2: 6, 3: 6},
        "vacuum": {1: 3},
        "appliance": {1: 3, 2: 5},
        "room": {1: 3, 2: 5},
        "number": {1: 3},
        "alarm": {1: 3, 2: 5},
        "tv": {1: 3},
        "player": {1: 3},
        "timer": {1: 3, 2: 5},
        "camera": {1: 6},
    },
}

_HOUSE = {
    "leaving": ("figure.walk.departure", "#5E5CE6", "Leaving"),
    "lockup": ("lock.fill", "#30D158", "Lock Up"),
}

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
}

# A tile with its height, a column of them with its width, and a row of
# columns that are equally high.
Tile = dict[str, Any]
Column = tuple[int, list[tuple[Tile, int]]]
Band = list[Column]


# ── rows of tiles ────────────────────────────────────────────────────────


def _wide(tile: Tile | None, rows: int) -> list[Band]:
    return [] if tile is None else [[(12, [(tile, rows)])]]


def _pair(left: Tile | None, right: Tile | None, rows: int, left_alone: int, right_alone: int) -> list[Band]:
    """Two tiles side by side, or the one there is over the whole width."""
    if left is None or right is None:
        return _wide(left, left_alone) + _wide(right, right_alone)
    return [[(6, [(left, rows)]), (6, [(right, rows)])]]


def _spread(tiles: Sequence[Tile], high: Mapping[int, int], most: int | None = None) -> list[Band]:
    """The tiles in rows of at most ``most``, the fuller rows first, each as
    high as ``high`` says for how many share it."""
    out: list[Band] = []
    at = 0
    for count in split_even(len(tiles), most or max(high)):
        out.append([(12 // count, [(tile, high[count])]) for tile in tiles[at : at + count]])
        at += count
    return out


def _height(bands: Iterable[Band]) -> int:
    return sum(sum(rows for _, rows in band[0][1]) for band in bands)


def _grow(
    build: Callable[[Mapping[str, int]], list[Band]], start: Mapping[str, int], most: Mapping[str, int], rows: int
) -> list[Band]:
    """The page of ``build`` with ``start`` of each thing, and then one more
    of a thing, in the order of ``most``, while it stays within ``rows``."""
    counts = {key: min(count, most[key]) for key, count in start.items()}
    best = build(counts)
    for key in most:
        while counts[key] < most[key]:
            more = {**counts, key: counts[key] + 1}
            bands = build(more)
            if _height(bands) > rows:
                break
            counts, best = more, bands
    return best


# ── tiles ────────────────────────────────────────────────────────────────


def _within_limits(keys: dict[str, Any]) -> dict[str, Any]:
    """The live keys with no list longer than a tile may hold, so that a page
    offered is one that can be saved: of a home with more the first ones."""
    parts = [part for part in (keys.get(LIVE_KEY, {}).get(name) for name in ("with", "set")) if part]
    for part in parts:
        for key, value in part.items():
            if isinstance(value, list):
                part[key] = value[:LIVE_MAX_LIST]
    while parts and len(json.dumps(keys[LIVE_KEY], ensure_ascii=False, separators=(",", ":")).encode()) > LIVE_MAX_BYTES:
        part, key = max(
            ((part, key) for part in parts for key, value in part.items() if isinstance(value, list)),
            key=lambda one: len(one[0][one[1]]),
        )
        part[key] = part[key][: len(part[key]) * 9 // 10]
    return keys


def _is_routine_shade(row: Row) -> bool:
    """Whether a routine may move the cover: it says that it is a shade. One
    that says nothing may as well be a garage door."""
    return row["device_class"] in ROUTINE_SHADE_CLASSES


class _Maker:
    """The tiles of one page of one home, for one kind of device."""

    def __init__(self, home: Home, kind: str, new_id: Callable[[], str]) -> None:
        self.home, self.kind, self.new_id = home, kind, new_id
        self.phone = kind == "iphone"
        self.high = _HIGH[kind]

    def spread(self, face: str, tiles: Sequence[Tile], most: int | None = None) -> list[Band]:
        return _spread(tiles, self.high[face], most)

    def _live(
        self,
        face: str,
        row: Row,
        places: Mapping[str, Sequence[Row]],
        roles: Mapping[str, Any] | None,
        options: Mapping[str, Any] | None,
        held: Collection[str],
    ) -> dict[str, Any]:
        """The live keys: a role that would be found by itself is left out,
        unless it is one the tile has to hold (``held``)."""
        written = {}
        for role, value in (roles or {}).items():
            if value is None:
                continue
            found = role_found(face, role, places)
            if role in held or found != ([value] if isinstance(value, str) else list(value)):
                written[role] = value
        return _within_limits(live_fields(face, row, written, options))

    def entity(
        self,
        face: str,
        row: Row,
        label: str | None = None,
        roles: Mapping[str, Any] | None = None,
        options: Mapping[str, Any] | None = None,
        in_room: bool = False,
    ) -> Tile:
        """A live tile of an entity."""
        if face == "climate" and label is None:
            # The dial says what it is: "Bedroom Thermostat" is "Bedroom".
            label = _THERMOSTAT.sub("", self.home.label(row, in_room)) if row["name"] != row["id"] else None
        return {
            **self.button(row, label, in_room),
            **self._live(face, row, self.home.places(row), roles, options, ()),
        }

    def person(self, row: Row) -> Tile:
        """Somebody, with their own phone and their own way home."""
        theirs = {"device": self.home.belongings(row)}
        found = {role: role_found("person", role, theirs) for role in ("eta", "distance", "battery")}
        return self.entity("person", row, roles={role: ids[0] for role, ids in found.items() if ids})

    def button(self, row: Row, label: str | None = None, in_room: bool = False) -> Tile:
        """The entity's tile as Add tile makes it."""
        tile = new_entity_tile(
            row["id"],
            "",
            {"themeOverride": DEFAULT_THEME},
            friendly_name=None if row["name"] == row["id"] else row["name"],
            state=row["state"],
            device_class=row["device_class"],
            tv_remote=is_tv_remote(row, self.home.state_ids),
        )
        if label is None and row["name"] != row["id"]:
            label = self.home.label(row, in_room)
        if label is not None:
            tile["customLabel"] = label
        return tile

    def free(
        self,
        face: str,
        label: str,
        roles: Mapping[str, Any] | None = None,
        options: Mapping[str, Any] | None = None,
        *,
        held: Collection[str] = (),
        places: Mapping[str, Sequence[Row]] | None = None,
        icon: str | None = None,
        color: str | None = None,
    ) -> Tile:
        """A live tile with no single entity."""
        entity_id = f"{ID_PREFIX}{self.new_id().upper()}"
        return {
            **copy.deepcopy(_TILE_KEYS),
            "entityId": entity_id,
            "customLabel": label,
            "icon": icon or FACES[face]["icon"],
            "color": (color or FACES[face]["color"]).upper(),
            **self._live(face, {"id": entity_id}, places or self.home.places(), roles, options, held),
        }

    # ── the ones several pages have ──────────────────────────────────────

    def lights(self, rows: Iterable[Row], in_room: bool = True) -> list[Tile]:
        return [self.entity("light", row, in_room=in_room) for row in rows]

    def shades(self, rows: Iterable[Row], in_room: bool = False) -> list[Tile]:
        """One that never said what it is may be a gate, so it is the tile that
        opens with a slide; a person can make it a shade."""
        return [self.entity("shade" if row["device_class"] else "lock", row, in_room=in_room) for row in rows]

    def locks(self, rows: Iterable[Row], in_room: bool = False) -> list[Tile]:
        return [self.entity("lock", row, in_room=in_room) for row in rows]

    def weather(self, tomorrow: bool = False) -> Tile | None:
        row = self.home.weather()
        if row is None:
            return None
        tile = self.entity("weather", row, "Tomorrow", options={"mode": "day" if tomorrow else "now"})
        if not tomorrow:
            # The home's own weather needs no name: the tile says "Clear".
            del tile["customLabel"]
        return tile

    def room(self, area_id: str) -> Tile:
        """A whole room. What is in it is read from the area each time, so a
        new lamp shows by itself."""
        name = self.home.area_names[area_id]
        return self.free("room", name, options={"area": area_id}, icon=room_icon(name) or "house.fill")

    def still(self, night: bool = False) -> Tile | None:
        home = self.home
        if not (home.locks() or home.gates() or home.way_in() or (night and home.lights())):
            return None
        options: dict[str, Any] = {"skip": home.not_the_house()}
        if night:
            options.update(watch=["doors", "windows", "locks", "lights", "leaks"], calm="night")
        return self.free("still", "Before bed" if night else "Still open", options=options)

    def alarms(self, most: int = 1) -> list[Tile]:
        return [self.entity("alarm", row) for row in self.home.of("alarm_control_panel")[:most]]

    def camera(self, rows: Sequence[Row], label: str | None = None) -> Tile | None:
        """One tile for all of these cameras."""
        if not rows:
            return None
        rows = rows[:MAX_CAMERAS]
        ids = [row["id"] for row in rows]
        if label is not None and len(rows) > 1:
            return self.free("camera", label, {"cameras": ids}, held=("cameras",))
        others = ids[1:]
        return self.entity("camera", rows[0], roles={"cameras": others})

    def house(self, kind: str) -> Tile | None:
        """Leaving or Lock Up, in a home that has something for it."""
        home = self.home
        has = home.lights() or home.of("media_player") if kind == "leaving" else (
            home.locks() or home.gates() or home.way_in()
        )
        if not has:
            return None
        icon, color, label = _HOUSE[kind]
        row = {"id": f"house.{kind}"}
        return {
            **copy.deepcopy(_TILE_KEYS),
            "entityId": row["id"],
            "customLabel": label,
            "icon": icon,
            "color": color,
            **live_fields("house", row),
        }

    def player(self, row: Row | None, in_room: bool = False) -> Tile | None:
        if row is None:
            return None
        return {**self.button(row, in_room=in_room), "tileControl": "player"}

    def people_map(self) -> Tile | None:
        people = [row["id"] for row in self.home.people()]
        return self.free("map", "Family", {"who": people}, held=("who",)) if people else None

    def routine(self, kind: str, label: str, roles: Mapping[str, Sequence[Row]]) -> Tile | None:
        """A routine with its own list for every step it has. A step whose
        list is empty is written as none, so that it never finds the whole
        house by itself; one with no step at all is no routine."""
        option = next(one for one in FACES["routine"]["set"] if one["key"] == "type")
        spec = next(one for one in option["choices"] if one["value"] == kind)
        steps = [step["role"] for step in spec["steps"]]
        lists = {role: [row["id"] for row in roles.get(role, ())] for role in dict.fromkeys(steps)}
        if not any(lists.values()):
            return None
        if "check" in roles:
            lists["check"] = [row["id"] for row in roles["check"]]
        return self.free(
            "routine", label, lists, {"type": kind}, held=tuple(lists), icon=spec["icon"], color=spec["color"]
        )

    def night_routine(self) -> Tile | None:
        home = self.home
        return self.routine(
            "night",
            "Good Night",
            {
                "locks": home.locks(),
                "garages": home.gates("garage", "gate"),
                "lights": home.lights(),
                "heat": home.climates(),
                "check": home.way_in(),
            },
        )

    def car(self, car: Mapping[str, Any]) -> Tile:
        roles = {
            role: row["id"]
            for role, row in (
                ("level", car["level"]), ("lock", car["lock"]), ("climate", car["cabin"]), ("place", car["place"])
            )
            if row is not None
        }
        return self.free(
            "car", car["name"], roles, {"type": "fuel"} if car["fuel"] else None,
            held=("level",), places=self.home.places(car["level"]),
        )

    def cabin(self, car: Mapping[str, Any], label: str = "Cabin") -> Tile | None:
        return None if car["cabin"] is None else self.entity("cabin", car["cabin"], label)

    def appliance(self, machine: Mapping[str, Any]) -> Tile:
        names = {"washer": "Washer", "dryer": "Dryer", "dish": "Dishwasher", "oven": "Oven"}
        row = machine["row"]
        power = self.home.meter(row) if domain_of(row["id"]) == "switch" else None
        return self.entity(
            "appliance",
            row,
            names[machine["type"]],
            roles={"power": power["id"]} if power is not None else None,
            options=None if machine["said"] else {"type": machine["type"]},
        )

    def plug(self, row: Row, meter: Row | None, in_room: bool = False) -> Tile:
        return self.entity(
            "plug", row, roles={"power": meter["id"]} if meter is not None else None, in_room=in_room
        )

    def scenes(self, area_id: str | None, label: str) -> Tile | None:
        rows = self.home.scenes(area_id)[:MAX_SCENES]
        if not rows:
            return None
        return self.free(
            "scenes", label, {"scenes": [row["id"] for row in rows]}, {"area": area_id},
            held=("scenes",), places=self.home.places(area=area_id),
        )

    def head(self, label: str, of: Sequence[Row] = ()) -> Tile:
        if not of:
            return self.free("head", label, options={"count": False})
        return self.free("head", label, {"of": [row["id"] for row in of]}, held=("of",))


# ── the pages ────────────────────────────────────────────────────────────


def _home(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    rooms = home.lit_rooms()
    out: list[Band] = []
    if m.phone:
        out += _pair(m.weather(), m.people_map(), 4, 3, 5)
        tiles = [m.room(area_id) for area_id in rooms[: MAX_ROOMS["iphone"]]]
        out += _wide(tiles[0], 5) if tiles else []
        if len(tiles) == 2:
            out += _wide(tiles[1], 5)
        else:
            out += _spread(tiles[1:3], {2: 4}) + _spread(tiles[3:], m.high["room"])
        out += _wide(m.player(home.speaker()), 2)
        return out + _pair(m.house("leaving"), m.house("lockup"), 2, 2, 2)
    most = MAX_ROOMS["watch"]
    if len(rooms) > most:
        # Three from inside, and the garden's lights.
        rooms = [*rooms[: most - 1], next((area_id for area_id in rooms if home.is_outside(area_id)), rooms[most - 1])]
    tiles = [m.room(area_id) for area_id in rooms]
    if len(tiles) % 2:
        out += _wide(tiles.pop(0), 5)
    out += _spread(tiles, m.high["room"])
    return out + _wide(m.house("leaving"), 3) + _wide(m.house("lockup"), 3)


def _security(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    camera = _wide(m.camera(home.cameras(), "Cameras"), 6)
    doors = m.locks([*home.locks(), *home.gates()][: MAX_DOORS[m.kind]])
    openings = [m.entity("opening", row) for row in home.openings()[: MAX_OPENINGS[m.kind]]]
    if m.phone:
        return [
            *camera,
            *_wide(m.still(), 4),
            *m.spread("alarm", m.alarms(2)),
            *m.spread("lock", doors),
            *m.spread("opening", openings),
        ]
    return [
        *_wide(m.still(), 6),
        *m.spread("alarm", m.alarms()),
        *_wide(doors[0] if doors else None, 3),
        *camera,
        *m.spread("lock", doors[1:]),
        *([] if doors else m.spread("opening", openings)),
    ]


def _night(m: _Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = pick or next(iter(home.rooms_of("bedroom")), None)
    shades = m.shades(home.shades(room)[:2]) if room else []
    warm = next(iter(home.of("climate", area=room)), None) if room else None
    warm = warm or next(iter(home.climates()), None)
    beside = [*shades, *([m.entity("climate", warm)] if warm is not None else [])]
    out = _wide(m.night_routine(), 8 if m.phone else 7) + _wide(m.still(night=True), 4 if m.phone else 6)
    if len(beside) == 1:
        out += _wide(beside[0], (5 if shades else 2) if m.phone else (6 if shades else 3))
    else:
        out += _spread(beside, {1: 2 if m.phone else 3, 2: 6})
    if m.phone:
        out += m.spread("alarm", m.alarms())
    return out + _wide(m.weather(tomorrow=True), 2 if m.phone else 3)


def _climate(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    climates = home.climates()
    rooms = home.temperatures()
    air, damp = home.air(), home.of("humidifier") if m.phone else []
    # The first of each side by side, then the rest.
    air_rows = [*air[:1], *damp[:1], *air[1:], *damp[1:]]
    others, fans, shades = climates[1:], home.of("fan"), home.shades()

    def build(count: Mapping[str, int]) -> list[Band]:
        out: list[Band] = []
        if climates:
            out += _wide(m.entity("climate", climates[0]), 8 if m.phone else 11)
        if len(rooms) >= 2:
            tile = m.free("temps", "Rooms", {"rooms": [row["id"] for row in rooms]}, held=("rooms",))
            out += _wide(tile, 4 if m.phone else 7)
        out += m.spread("climate", [m.entity("climate", row) for row in others[: count["others"]]])
        tiles = [
            m.entity("humid" if domain_of(row["id"]) == "humidifier" else "sensor", row)
            for row in air_rows[: count["air"]]
        ]
        if m.phone:
            damp_last = bool(tiles) and domain_of(air_rows[len(tiles) - 1]["id"]) == "humidifier"
            out += _spread(tiles, {1: 4 if damp_last else 2, 2: 4})
        else:
            out += _spread(tiles, {1: 3}, 1)
        out += m.spread("fan", [m.entity("fan", row) for row in fans[: count["fans"]]])
        return out + m.spread("shade", m.shades(shades[: count["shades"]]))

    # One more thermostat is shown when there is room for it; a home with a
    # thermostat in every room has them all.
    several = len(others) if len(others) >= 2 else 0
    start = {"others": several, "air": 2, "fans": 2, "shades": 2}
    if not m.phone:
        start = {"others": several, "air": 1, "fans": 0, "shades": 0}
    most = {
        "others": min(len(others), 6 if m.phone else 4), "air": min(len(air_rows), 4 if m.phone else 2),
        "fans": min(len(fans), 6 if m.phone else 2), "shades": min(len(shades), 6 if m.phone else 2),
    }
    out = _grow(build, start, most, _CLIMATE_ROWS[m.kind])
    if climates or len(rooms) >= 2:
        return out
    # No room to compare with another: the numbers there are.
    sensors = [m.entity("sensor", row) for row in home.of("sensor", classes={"temperature"})[:6]]
    return m.spread("sensor", sensors, 2) + out


def _tv(m: _Maker, pick: str | None) -> list[Band]:
    home = m.home
    tvs = home.tvs()
    tv = next((row for row in tvs if row["id"] == pick), tvs[0] if tvs else None)
    if tv is None:
        return []
    remote = home.tv_remote(tv)
    room = tv["area_id"]
    lamps = home.lamps(room) if room else []
    shades = home.shades(room) if room else []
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
            "shades": [row for row in shades if _is_routine_shade(row)],
            "lights": home.lights(room) if room else [],
            "tvs": [tv],
        },
    )
    if not m.phone:
        out = _wide(screen, 3)
        if keys is not None and sound is not None:
            out.append([(8, [(keys, 9)]), (4, [(sound, 9)])])
        else:
            out += _wide(keys, 8) + _wide(sound, 3)
        out += _wide(apps, 5) + _wide(movie, 3)
        return out + _spread(m.lights(lamps[: 1 if keys is not None else 3]), {1: 3}, 1)

    def build(count: Mapping[str, int]) -> list[Band]:
        out = _wide(screen, 5) + _wide(sound, 2)
        near = sorted(lamps[: min(2, count["lights"])], key=lambda row: row["name"].casefold())
        more = lamps[2 : count["lights"]]
        if keys is None:
            more, near = [*near, *more], []
        elif near:
            out.append([(6, [(keys, 6)]), *((6 // len(near), [(tile, 6)]) for tile in m.lights(near))])
        else:
            out += _wide(keys, 5)
        out += _wide(apps, 2) + _spread(m.lights(more), {1: 2, 2: 3, 3: 4})
        out += _spread(m.shades(shades[: count["shades"]], in_room=True), {1: 5, 2: 4})
        return out + _wide(movie, 2)

    return _grow(build, {"lights": 2, "shades": 2}, {"lights": min(len(lamps), 8), "shades": min(len(shades), 6)}, _TV_ROWS)


def _lights(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    lit = home.lit_rooms()
    if not m.phone:
        rooms = [m.room(area_id) for area_id in lit[:MAX_LIGHT_ROOMS]]
        out = _wide(rooms[0], 5) if rooms else []
        out += _spread(rooms[1:], {1: 3}, 1) + _wide(m.scenes(None, "Whole Home"), 3)
        # Lights in no room at all.
        return out or m.spread("light", m.lights(home.lights()[:MAX_LIGHT_ROOMS]))
    at_top = next((area_id for area_id in lit if home.scenes(area_id)), None)
    out = _wide(m.scenes(at_top, home.area_names.get(at_top or "", "Scenes")), 2)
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
        out += _wide(m.head(home.area_names[area_id], rows), 1)
        out += _spread(m.lights(shown), {1: 2, 2: 3, 3: 4 if at else 6})
    shown = rest[: min(most, left)]
    if shown:
        out += _wide(m.head("Everywhere else" if own else "Lights", rest), 1)
        out += _spread(m.lights(shown, in_room=False), {1: 2, 2: 2})
    return out


def _cleaning(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    robots = [m.entity("vacuum", row) for row in home.robots()[:MAX_ROBOTS]]
    if not robots:
        return []
    if not m.phone:
        return _wide(robots[0], 10) + _spread(robots[1:], {1: 3}, 1)
    out = _wide(robots[0], 8) + m.spread("vacuum", robots[1:])
    machines = home.appliances("washer", "dryer", "dish")[:MAX_APPLIANCES]
    if machines:
        types = {machine["type"] for machine in machines}
        label = "Dishes" if types == {"dish"} else "Laundry and dishes" if "dish" in types else "Laundry"
        tiles = [m.appliance(machine) for machine in machines]
        out += _wide(m.head(label), 1) + _wide(tiles[0], 4) + _spread(tiles[1:], {1: 2}, 1)
    return out


def _energy(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    if not home.energy:
        return []
    out = _wide(m.free("energy", "Home"), 6)
    metered = home.meters or home.of("sensor", classes={"power"})
    top = m.free("usebar", "Using the most") if metered else None
    today = m.free("daychart", "Used today")
    if not m.phone:
        return out + _wide(top, 7) + _wide(today, 5)
    out += _pair(top, today, 5, 5, 5)
    heaters = home.of("water_heater")
    out += _pair(
        m.car(home.cars[0]) if home.cars else None,
        m.entity("heater", heaters[0]) if heaters else None,
        4, 6, 4,
    )
    plugs = home.plugs()[:MAX_PLUGS]
    if plugs:
        tiles = [m.plug(row, meter) for row, meter in plugs]
        out += _wide(m.head("Plugs", [row for row, _ in plugs]), 1)
        out += _spread(tiles[:2], {1: 2, 2: 4}) + m.spread("plug", tiles[2:])
    return out


def _family(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    people = m.spread("person", [m.person(row) for row in home.people()[: MAX_PEOPLE[m.kind]]])
    calendars = home.calendars()
    calendar = m.entity("calendar", calendars[0]) if calendars else None
    where = _wide(m.people_map(), 8)
    if not m.phone:
        return [*people, *_wide(calendar, 6), *where, *_wide(m.house("leaving"), 3)]
    out = [*where, *people, *_wide(calendar, 4)]
    shopping = home.shopping()
    houses = [tile for tile in (m.house("leaving"), m.house("lockup")) if tile is not None]
    if shopping is None:
        return out + _spread(houses, {1: 2, 2: 2})
    todo = m.entity("todo", shopping)
    if not houses:
        return out + _wide(todo, 4)
    return [*out, [(6, [(todo, 4)]), (6, [(tile, 4 // len(houses)) for tile in houses])]]


def _morning(m: _Maker, _pick: Any) -> list[Band]:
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
            "shades": [row for row in shades if _is_routine_shade(row)],
            "lights": [light] if light is not None else [],
            "plugs": [coffee] if coffee is not None else [],
            "heat": home.climates(),
        },
    )
    calendars = home.calendars()
    calendar = m.entity("calendar", calendars[0]) if calendars else None
    weather = m.weather()
    if not m.phone:
        return _wide(weather, 6) + _wide(calendar, 3) + _wide(routine, 3)
    # One shade of each room before a second of any.
    first = [next((row for row in shades if row["area_id"] == area_id), None) for area_id in wakes]
    shown = [row for row in first if row is not None]
    shown = [*shown, *(row for row in shades if row not in shown)][:2]
    out = _wide(routine, 5) + _wide(calendar, 4)
    out += _pair(weather, m.plug(coffee, home.meter(coffee)) if coffee is not None else None, 4, 3, 2)
    out += m.spread("shade", m.shades(shown))
    out += _wide(m.entity("light", light) if light is not None else None, 2)
    return out + _wide(m.cabin(home.cars[0], "Car") if home.cars else None, 2)


def _kitchen(m: _Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = pick or next(iter(home.rooms_of("kitchen")), None)
    timers = [m.entity("timer", row) for row in home.timers()[:MAX_TIMERS]]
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
            *_wide(timers[0] if timers else None, 6),
            *_wide(todo, 6),
            *_spread(beside, {1: 3, 2: 5}),
            *_wide(lights[0] if lights else None, 3),
            *_wide(player, 3),
        ]
    out = _wide(timers[0] if timers else None, 4) + _spread(timers[1:], {1: 2}, 1)
    freezer = home.freezer()
    if freezer is not None:
        cold = m.entity("sensor", freezer, "Freezer")
        out += _spread([*machines, cold], {1: 5 if machines else 2, 2: 5, 3: 5})
    else:
        out += _spread(machines, {1: 4, 2: 5, 3: 5})
    if todo is None:
        out += _spread(lights, {1: 2, 2: 4, 3: 6})
    elif len(lights) >= 2:
        out.append([(6, [(todo, 8)]), (6, [(tile, 4) for tile in lights[:2]])])
        out += _spread(lights[2:], {1: 2, 2: 3, 3: 4})
    else:
        out += _pair(todo, lights[0] if lights else None, 6, 8, 2)
    return out + _wide(player, 2)


def _outside(m: _Maker, _pick: Any) -> list[Band]:
    home = m.home
    areas = [area_id for area_id in home.rooms if home.is_outside(area_id)]
    # A garage's light is the last of them.
    areas.sort(key=lambda area_id: has_word(home.area_names[area_id], ("garage",)))
    rows = [row for area_id in areas for row in home.lights(area_id)]
    doors = m.locks(home.gates("gate", "door") + home.gates("garage"))
    valves = [m.entity("valve", row) for row in home.valves()]
    camera = _wide(m.camera(home.outside_cameras()), 5 if m.phone else 6)
    # An awning over the terrace.
    shades = [row for row in home.shades() if home.is_outside(row["area_id"])][:4]
    mowers = [m.entity("vacuum", row) for row in home.mowers()[:2]]
    if not m.phone:
        lights = m.lights(rows[:4], in_room=False)
        few = not (lights or doors or camera)
        return [
            *_wide(m.weather(), 6),
            *m.spread("light", lights),
            *([] if lights else m.spread("valve", valves[:2])),
            *_spread(doors[:3], {1: 3}, 1),
            *m.spread("shade", m.shades(shades[:2])),
            *camera,
            *(m.spread("vacuum", mowers, 1) if few else []),
        ]
    lights = m.lights(rows[:6], in_room=False)
    growing = [*lights, *valves[:3]]
    return [
        *_wide(m.weather(), 8),
        *camera,
        *_spread(growing, {1: 2 if lights else 4, 2: 4, 3: 5}),
        *_spread(doors[:6], {1: 2, 2: 2}),
        *m.spread("shade", m.shades(shades)),
        *m.spread("vacuum", mowers),
    ]


def _car(m: _Maker, pick: str | None) -> list[Band]:
    home = m.home
    car = next((one for one in home.cars if one["level"]["id"] == pick), home.cars[0] if home.cars else None)
    if car is None:
        return []
    doors = m.entity("lock", car["lock"], "Doors") if car["lock"] is not None else None
    cabin = m.cabin(car)
    garages = home.gates("garage")
    garage = m.locks(garages[:1])[0] if garages else None
    weather = _wide(m.weather(), 3)
    if not m.phone:
        return [
            *_wide(m.car(car), 6), *_pair(doors, cabin, 6, 3, 6), *_wide(garage, 3), *weather,
        ]
    place = car["place"]
    where = m.free("map", car["name"], {"who": [place["id"]]}, held=("who",), icon="car.fill") if place is not None else None
    return [
        *_wide(m.car(car), 7), *_wide(doors, 2), *_pair(cabin, garage, 4, 2, 2), *_wide(where, 5), *weather,
    ]


_LAYOUTS: dict[str, Callable[[_Maker, str | None], list[Band]]] = {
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


def _room_bands(m: _Maker, rows: Sequence[Row]) -> list[Band]:
    """A room from the top: its camera, its lights, shades and windows, how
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
    camera = _wide(m.camera(cameras, "Cameras"), 6)
    lights = tiles("light", of("light"))
    shades = m.shades(of("cover", classes={*SHADE_CLASSES, ""}, most=8), in_room=True)
    openings = tiles("opening", of("binary_sensor", classes=OPENING_CLASSES))
    climates = tiles("climate", of("climate", most=4))
    fans = tiles("fan", of("fan", most=6))
    tvs = tiles("tv", of("media_player", classes={"tv"}, most=2))
    players = [m.player(row, in_room=True) for row in of("media_player", most=1)]
    cooks = [m.appliance(machines[row["id"]]) for row in take(lambda row: row["id"] in machines, 4)]
    locks = tiles("lock", of("lock", most=6))
    gates = tiles("lock", of("cover", classes=GATE_CLASSES, most=6))
    plugs = [
        m.plug(row, meters.get(row["id"]), in_room=True)
        for row in take(lambda row: row["id"] in meters or first_face(row) == "plug", 8)
    ]
    numbers = tiles("number", of("number", "input_number", most=4))
    out: list[Band] = []

    if m.phone:
        out += camera
    if len(fans) == 1 and not climates and len(lights) == 1:
        # A light and a fan side by side, as in an office.
        out += _spread([lights.pop(), fans.pop()], {2: 5 if m.phone else 7})
    if m.phone:
        few = 5 if len(rows) <= 6 else 4
        out += _spread(lights, {1: 2, 2: few, 3: 6 if len(lights) <= 3 else 4})
    else:
        out += _spread(lights, {1: 3, 2: 5}, 1 if len(lights) <= 2 else 2)
    if len(shades) == 1 and len(openings) == 1:
        out += _spread([openings.pop(), shades.pop()], {2: 4 if m.phone else 6})
    out += m.spread("shade", shades) + m.spread("opening", openings)
    if len(climates) == 1 and len(fans) == 1:
        out += _spread([climates.pop(), fans.pop()], {2: 5 if m.phone else 7})
    out += m.spread("climate", climates) + m.spread("fan", fans)
    out += _spread(tvs, {1: 2 if m.phone else 3}, 1)
    out += _wide(players[0] if players else None, 2 if m.phone else 3)
    out += _spread(cooks, {1: 4 if m.phone else 3}, 1)
    out += m.spread("lock", gates)
    if not m.phone:
        out += camera
    out += m.spread("lock", locks)
    out += m.spread("vacuum", tiles("vacuum", of("vacuum", "lawn_mower", most=2)))
    out += m.spread("valve", tiles("valve", of("valve", classes={"water", ""}, most=6)))
    out += m.spread("humid", tiles("humid", of("humidifier", most=4)))
    out += m.spread("heater", tiles("heater", of("water_heater", most=2)))
    out += _spread(numbers, {1: 2 if m.phone else 3}, 1)
    out += m.spread("plug", plugs)
    air = tiles("sensor", take(lambda row: domain_of(row["id"]) == "sensor" and first_face(row) == "sensor", 6))
    out += _wide(air.pop(), 5 if m.phone else 6) if len(air) == 1 else m.spread("sensor", air, 2)
    out += m.spread("alarm", tiles("alarm", of("alarm_control_panel", most=2)))
    small = [m.button(row, in_room=True) for row in left.values()]
    return out + (_spread(small, {1: 2, 2: 2, 3: 2}) if m.phone else _spread(small, {1: 3, 2: 3}))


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
) -> dict[str, Any]:
    """One of the thirteen pages. ``pick`` is what the person chose of
    :func:`page_asks`: an area's id, or the id of a TV or of a car's battery;
    one the home has not falls back to the first. A page the home has nothing
    for has no tiles."""
    asked = page_asks(home, page)
    pick = pick if asked and any(option["id"] == pick for option in asked["options"]) else None
    bands = _LAYOUTS[page](_Maker(home, device_kind, new_id), pick)
    return _lay(bands, page_id, name or PAGES[page]["name"], PAGES[page]["icon"], new_id)


def live_room_page(
    home: Home,
    area_id: str,
    rows: Sequence[Row],
    page_id: str,
    new_id: Callable[[], str],
    device_kind: str,
    name: str | None = None,
) -> dict[str, Any]:
    """A room's page of live tiles. ``rows`` are of ``home`` (``home.by_id``)."""
    room = home.area_names[area_id]
    bands = _room_bands(_Maker(home, device_kind, new_id), rows)
    return _lay(bands, page_id, name or room, room_icon(room), new_id)


# ── which pages ──────────────────────────────────────────────────────────


def _need_holds(home: Home, need: Mapping[str, Any]) -> bool:
    """One line of the table's ``needs`` (``pageNeeds``)."""
    if "rooms" in need:
        return len(home.lit_rooms()) >= need["rooms"]
    if need.get("energy"):
        return home.energy
    if need.get("device") == "car":
        return bool(home.cars)
    if "device" in need:
        return bool(home.appliances("washer", "dryer", "dish", "oven"))

    def count(fit: Mapping[str, Any]) -> int:
        rows = home.of(*fit["domains"], classes=set(fit["classes"]) if "classes" in fit else None)
        return sum(
            ("nameWords" not in fit or has_word(name_text(row), fit["nameWords"]))
            and (not fit.get("outside") or home.is_outside(row["area_id"]))
            for row in rows
        )

    return any(count(fit) >= fit.get("least", 1) for fit in need.get("any", ()))


def page_asks(home: Home, page: str) -> dict[str, Any] | None:
    """What to ask before the page is made, when the home has more than one:
    ``{"what", "words", "send", "options": [{"id", "name"}]}``, the best guess
    first. ``send`` is the key of the ask the answer's id goes in: ``area_id``,
    or ``entity_ids``, a list of that one id."""
    if page in ("night", "kitchen"):
        rooms = home.rooms_of("bedroom" if page == "night" else "kitchen")
        ask = ("room", "Which bedroom" if page == "night" else "Which kitchen", "area_id",
               [{"id": area_id, "name": home.area_names[area_id]} for area_id in rooms])
    elif page == "tv":
        ask = ("tv", "Which TV", "entity_ids", [{"id": row["id"], "name": row["name"]} for row in home.tvs()])
    elif page == "car":
        ask = ("car", "Which car", "entity_ids",
               [{"id": car["level"]["id"], "name": car["name"]} for car in home.cars])
    else:
        return None
    what, words, send, options = ask
    return {"what": what, "words": words, "send": send, "options": options} if len(options) > 1 else None


def page_choices(home: Home) -> list[dict[str, Any]]:
    """Every page in the table's order: ``kind``, ``name``, ``icon``,
    ``line``, ``ready``, and ``why`` for one this home cannot fill, or
    ``ask`` (:func:`page_asks`)."""
    out = []
    for page, spec in PAGES.items():
        # What the table asks of a home, and never a page that comes out empty.
        ready = all(_need_holds(home, need) for need in spec["needs"]) and all(
            _LAYOUTS[page](_Maker(home, kind, lambda: ""), None) for kind in _HIGH
        )
        row = {
            "kind": page, "name": spec["name"], "icon": spec["icon"], "line": spec["line"], "ready": ready,
        }
        if not ready:
            row["why"] = _WHY[page]
        elif (ask := page_asks(home, page)) is not None:
            row["ask"] = ask
        out.append(row)
    return out
