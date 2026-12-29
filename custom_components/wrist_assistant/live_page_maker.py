"""The tiles the ready-made pages of live tiles are made of, and how they lie
in rows: what ``live_pages.py`` and ``live_pages_more.py`` share.

:class:`Maker` makes the tiles of one page of one home for one kind of device.
:func:`wide`, :func:`pair`, :func:`spread` and :func:`grow` put them in rows of
12 columns, with no hole where something is missing.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import copy
import json
import re
from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
from typing import Any

from .const import LIVE_MAX_BYTES, LIVE_MAX_LIST
from .live_home import ROUTINE_SHADE_CLASSES, Home, Row
from .live_tiles import (
    FACES,
    ID_PREFIX,
    LIVE_KEY,
    LOOK_FACES,
    MODERN,
    SUBJECT_FACES,
    domain_of,
    first_face,
    live_fields,
    modern_face,
    role_found,
)
from .new_tile import DEFAULT_THEME, new_entity_tile
from .ready_page import room_icon, split_even
from .starter_page import _TILE_KEYS, is_tv_remote

# At most this many in one tile.
MAX_SCENES = 12
MAX_CAMERAS = 24

_THERMOSTAT = re.compile(r"\s+(thermostat|climate)$", re.IGNORECASE)

# How high a tile of a face is, by how many share its row. Locks and garage
# doors stand in one row, and so do shades, curtains and awnings.
HIGH: dict[str, dict[str, dict[int, int]]] = {
    "iphone": {
        "light": {1: 2, 2: 3, 3: 6},
        "lock": {1: 2, 2: 4, 3: 4},
        "garagedoor": {1: 2, 2: 4, 3: 4},
        # No three in a row: "Kitchen Window" is only "Window" there.
        "opening": {1: 2, 2: 4},
        "shade": {1: 5, 2: 5},
        "curtain": {1: 5, 2: 5},
        "awning": {1: 5, 2: 5},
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
        "garagedoor": {1: 3, 2: 5},
        "opening": {1: 3, 2: 6},
        "shade": {1: 3, 2: 6},
        "curtain": {1: 3, 2: 6},
        "awning": {1: 3, 2: 6},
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
    "check": ("exclamationmark.shield.fill", "#FF453A", "Home Check"),
}

# A tile with its height, a column of them with its width, and a row of
# columns that are equally high.
Tile = dict[str, Any]
Column = tuple[int, list[tuple[Tile, int]]]
Band = list[Column]


# ── rows of tiles ────────────────────────────────────────────────────────


def wide(tile: Tile | None, rows: int) -> list[Band]:
    return [] if tile is None else [[(12, [(tile, rows)])]]


def pair(left: Tile | None, right: Tile | None, rows: int, left_alone: int, right_alone: int) -> list[Band]:
    """Two tiles side by side, or the one there is over the whole width."""
    if left is None or right is None:
        return wide(left, left_alone) + wide(right, right_alone)
    return [[(6, [(left, rows)]), (6, [(right, rows)])]]


def spread(tiles: Sequence[Tile], high: Mapping[int, int], most: int | None = None) -> list[Band]:
    """The tiles in rows of at most ``most``, the fuller rows first, each as
    high as ``high`` says for how many share it."""
    out: list[Band] = []
    at = 0
    for count in split_even(len(tiles), most or max(high)):
        out.append([(12 // count, [(tile, high[count])]) for tile in tiles[at : at + count]])
        at += count
    return out


def height(bands: Iterable[Band]) -> int:
    return sum(sum(rows for _, rows in band[0][1]) for band in bands)


def grow(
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
            if height(bands) > rows:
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


def _known(
    face: str, asked: str, roles: Mapping[str, Any] | None, options: Mapping[str, Any] | None
) -> tuple[dict[str, Any], dict[str, Any]]:
    """The roles and the options a look has, of those a page wrote for the
    one it ``asked`` for, or for the Modern one of an older look: another look
    may have fewer."""
    if face == asked and face not in MODERN:
        return dict(roles or {}), dict(options or {})
    held = {one["role"] for one in FACES[face].get("with", ())}
    choices = {one["key"]: [choice["value"] for choice in one.get("choices") or ()] for one in FACES[face]["set"]}
    return (
        {role: value for role, value in (roles or {}).items() if role in held},
        {
            key: value for key, value in (options or {}).items()
            if key in choices and (not choices[key] or isinstance(value, list) or value in choices[key])
        },
    )


def is_routine_shade(row: Row) -> bool:
    """Whether a routine may move the cover: it says that it is a shade. One
    that says nothing may as well be a garage door."""
    return row["device_class"] in ROUTINE_SHADE_CLASSES


class Maker:
    """The tiles of one page of one home, for one kind of device. A page may
    ask for an older look: the tile has the Modern one in its place
    (:meth:`modern`), and the older one on a device that cannot draw that."""

    def __init__(self, home: Home, kind: str, new_id: Callable[[], str], subjects: bool = True, older: bool = False,
                 looks: bool | None = None) -> None:
        self.home, self.kind, self.new_id = home, kind, new_id
        # Whether the device draws the tiles of ``live_tiles.SUBJECT_FACES``.
        self.subjects = subjects
        # And those of ``live_tiles.LOOK_FACES``. An app that does not say so gets none.
        self.looks = subjects if looks is None else looks or subjects
        # Whether the page keeps the older looks: only the children's does.
        self.older = older
        # The tiles that took a Modern look, for ``live_rows.settle``.
        self.swapped: set[tuple[str, str]] = set()
        self.phone = kind == "iphone"
        self.high = HIGH[kind]

    def modern(self, face: str, row: Row | None = None) -> str:
        """The look a page takes when it asks for this one."""
        return face if self.older else modern_face(face, row, self.subjects, self.looks)

    def is_older(self, face: str) -> bool:
        """Whether a look is one of those that give way to a Modern one this
        device draws."""
        if self.older or face not in MODERN:
            return False
        new = MODERN[face]
        return (self.subjects or new not in SUBJECT_FACES) and (self.looks or new not in LOOK_FACES)

    def spread(self, face: str, tiles: Sequence[Tile], most: int | None = None) -> list[Band]:
        return spread(tiles, self.high[face], most)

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
        own = self.home.by_id.get(row["id"])
        for role, value in (roles or {}).items():
            if value is None:
                continue
            # A tile's own thing is on it already: a feeder's button is its "feed".
            found = self.home.fills(face, role, places, own if value != row["id"] else None)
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
        asked, face = face, self.modern(face, row)
        if face != asked:
            self.swapped.add((row["id"], face))
        roles, options = _known(face, asked, roles, options)
        if domain_of(row["id"]) == "climate" and label is None:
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
        asked, face = face, self.modern(face)
        if face != asked:
            # The roles of another look may be looked for elsewhere.
            self.swapped.add((entity_id, face))
            icon, color = None, None
        roles, options = _known(face, asked, roles, options)
        return {
            **copy.deepcopy(_TILE_KEYS),
            "entityId": entity_id,
            "customLabel": label,
            "icon": icon or FACES[face]["icon"],
            "color": (color or FACES[face]["color"]).upper(),
            **self._live(face, {"id": entity_id}, places or self.home.tile_places(face, roles), roles, options, held),
        }

    # ── the ones several pages have ──────────────────────────────────────

    def lights(self, rows: Iterable[Row], in_room: bool = True) -> list[Tile]:
        return [self.entity("light", row, in_room=in_room) for row in rows]

    def shades(self, rows: Iterable[Row], in_room: bool = False) -> list[Tile]:
        """Each as what it is: a shade, a curtain, an awning. One that never
        said what it is may be a gate, so it is the tile that opens with a
        slide; a person can make it a shade."""
        return [self.entity(first_face(row, looks=False) or "shade", row, in_room=in_room) for row in rows]

    def locks(self, rows: Iterable[Row], in_room: bool = False) -> list[Tile]:
        """Locks, gates and garage doors: each opens with a slide."""
        return [self.entity(first_face(row, looks=False) or "lock", row, in_room=in_room) for row in rows]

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

    def still(self, night: bool = False, storm: bool = False) -> Tile | None:
        """What is still open; before bed also what is on, and in bad weather
        what is wet."""
        home = self.home
        if not (home.locks() or home.gates() or home.way_in() or (night and home.lights()) or (storm and home.leaks())):
            return None
        options: dict[str, Any] = {"skip": home.not_the_house()}
        if night:
            options.update(watch=["doors", "windows", "locks", "lights", "leaks"], calm="night")
        if storm:
            options["watch"] = ["doors", "windows", "locks", "leaks"]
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
        """Leaving or Lock Up, in a home that has something for it, or Home
        Check, which every home has."""
        home = self.home
        has = {
            "leaving": lambda: home.lights() or home.of("media_player"),
            "lockup": lambda: home.locks() or home.gates() or home.way_in(),
            "check": lambda: True,
        }[kind]
        if not has():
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
