"""Nineteen more ready-made pages of live tiles, of the later looks: Bathroom,
Bedroom, Living Room, Laundry, Garage and Workshop, Hallway, Movie Night,
Dinner, Game Night, Focus, Workout, Holidays, Nightstand, Big and Simple, Kids,
Commute, Bad Weather, Sun and Power, and One Style (app repo
``docs/many_more_looks_plan_2026-12.md``; its mocks' ``pages`` are the target).
They keep the rules of ``live_pages.py``, and a few of their own:

- a thing gets the look the mock gives it when it can do it, else a plainer one
  of its own; :func:`_rows` picks the look and the size together, so that a row
  is full with looks at sizes they were drawn for;
- a page of one room asks which, and starts with the one whose name fits;
- what one tap runs has nothing to do with a door, a gate, a garage or an alarm
  (:func:`_opens`), and a scene that has is left out. A list a tap runs is held
  by the tile, so nothing joins it later unseen;
- **Kids** has only what a child may use, **Big and Simple** no small tile;
- a car that burns fuel is never warmed from **Garage and Workshop** or
  **Commute**: it may stand in a closed garage;
- **One Style** is a page in one of the whole styles (:data:`STYLES`). No other
  page has one; a few give it to single tiles.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
from dataclasses import dataclass
from itertools import combinations
from typing import Any

from .live_home import Home, Row
from .live_page_maker import Band, Maker, Tile, spread, wide
from .live_pages_more import _count, _low, _opens, _packages, _printer, _shade_look
from .live_tiles import (
    DRESS_KEY,
    FACES,
    auto_choice,
    domain_of,
    face_fits,
    first_face,
    has_word,
    name_text,
    plain_words,
    size_fits,
)

# The whole styles a page can have, in the panel's order and with its names
# (``frontend/src/watch-pages/dresses.json``).
STYLES: tuple[tuple[str, str], ...] = (
    ("paper", "Paper"), ("ink", "Ink"), ("brass", "Brass and wood"), ("porcelain", "Porcelain"), ("linen", "Indigo linen"),
    ("marble", "Marble"), ("lacquer", "Lacquer"), ("neon", "Neon"), ("pixel", "Pixel"), ("glass", "Stained glass"),
    ("bigtype", "Big type"), ("toy", "Wooden toy"), ("lcd", "Pocket LCD"), ("blueprint", "Blueprint"),
)

# At most this many of each on one page.
MAX_CARDS = 8
MAX_SURPRISES = 24
MAX_LEVERS = 4
MAX_KEYS = 6
MAX_THINGS = {"iphone": 4, "watch": 3}

# Words that say what a room or a thing is for.
_BATH = ("bath", "shower", "toilet", "powder", "wc", "ensuite", "washroom")
_BED = ("bedroom", "bed")
_LIVING = ("living", "family", "lounge", "sitting", "den")
_LAUNDRY = ("laundry", "utility", "utility room", "laundry room")
_GARAGE = ("garage", "workshop", "shed", "carport", "basement workshop")
_HALL = ("hall", "entry", "entrance", "foyer", "mudroom", "vestibule", "porch")
_DINING = ("dining",)
_GYM = ("gym", "workout", "fitness", "exercise", "training", "basement")
_KID = ("kid", "child", "playroom", "nursery", "boy", "girl", "toy")
_OFFICE = ("office", "study", "desk", "workroom")
_MACHINES = ("machine", "machines", "workshop", "bench", "power", "tools", "saw", "lathe", "drill press")
_LEVERS = (
    "light", "lights", "lamp", "fan", "dust collector", "extractor", "compressor", "charger", "chargers", "radio", "vacuum",
    *_MACHINES,
)
# What a machine is called before the word that only says it runs on power.
_NAMED_MACHINES = tuple(word for word in _MACHINES if word != "power")
# What has to stay on.
_KEEPS_ON = ("freezer", "fridge", "refrigerator", "pump", "sump", "server", "router")
_HOT = ("heater", "heating", "heat", "forge", "oven", "kiln", "welder", "stove")
_CARRIED = (
    "keys", "key", "wallet", "purse", "backpack", "bag", "handbag", "umbrella", "helmet", "leash", "jacket", "suitcase",
    "luggage",
)
_RINGS = ("ring", "sound", "play sound", "find", "locate", "beep")
_CONSOLES = (
    "xbox", "playstation", "ps4", "ps5", "nintendo", "nintendo switch", "wii", "steam", "steam deck", "steamlink",
    "steam link", "console", "game console",
)
_TELLS = ("notify", "notifications", "notification", "doorbell", "laundry", "washer", "dryer", "vacuum", "package", "packages",
          "reminder", "reminders", "announce", "announcements", "calls", "messages")
_QUIET = ("focus", "do not disturb", "dnd", "in a call", "meeting", "quiet", "on air", "deep work")
_WORKS = ("focus", "pomodoro", "study", "deep work", "work")
_FESTIVE = (
    "christmas", "xmas", "christmas tree", "tree", "fairy lights", "string lights", "garland", "garlands", "holiday", "advent",
    "wreath", "candles", "star", "menorah",
)
# "Holiday Mode" is as often the switch of a home that is left alone.
_FESTIVE_SWITCH = (
    *(word for word in _FESTIVE if word != "holiday"),
    *(f"holiday {word}" for word in ("light", "lights", "lamp", "lamps", "tree", "decoration", "decorations")),
)
_NO_LIGHT = ("mode", "away", "vacation")
_FIRE = ("fireplace", "fireplaces", "fire place", "gas fire", "hearth", "fire")
_HELP = ("help", "emergency", "sos", "panic")
_AWAY = ("goodbye", "away", "off", "night", "leaving", "vacation", "sleep", "bedtime")
_IN_BED = ("bed", "mattress", "blanket", "under blanket", "underblanket", "mattress pad", "sleep number", "eight sleep")
_NOT_ITS_HEAT = ("firmness", "foot", "head", "position", "angle", "massage", "volume", "light", "alarm")
# What an automation that runs on the sun's power says.
_SUNNY = ("solar", "sun", "sunny", "surplus", "excess")

LOOK_WHY = {
    "bathroom": "No room with a light yet",
    "bedroom": "No room with a light yet",
    "living": "No room with a light yet",
    "laundry": "No washer or dryer yet",
    "garage": "No garage or workshop yet",
    "hallway": "No room with a light yet",
    "movie": "No TV yet",
    "dinner": "Fewer than two people yet",
    "game": "No game console, TV or light yet",
    "focus": "No timer or switch named Focus yet",
    "workout": "No room with a light yet",
    "holidays": "No scene, speaker or light yet",
    "nightstand": "No room with a light yet",
    "big": "No room with a light yet",
    "kids": "No room with a light yet",
    "trip": "No calendar or travel time yet",
    "storm": "No weather yet",
    "sunpower": "No solar power in the Energy dashboard yet",
    "style": "No weather, light or speaker yet",
}


# ── rows whose looks and sizes are chosen together ───────────────────────

Size = tuple[int, int]
_COLS = (3, 4, 5, 6, 7, 8, 9, 12)
_ROWS = range(1, 13)
_PLAYER = {"iphone": ((12, 2),), "watch": ((12, 3),)}


@dataclass(frozen=True)
class _Thing:
    """One thing of a row: the looks it can have, the best first, the sizes
    the mock has the first of them at, and what makes the tile. One in a style
    is drawn plainly by it, at any size (``dressed``)."""

    faces: tuple[str, ...]
    make: Callable[[str], Tile]
    like: tuple[Size, ...] = ()
    dressed: bool = False


def _sizes(m: Maker, thing: _Thing) -> dict[int, dict[int, tuple[float, str]]]:
    """By height and width what a size costs, and the look at it: nothing for
    the mock's, a little for another the look was drawn for, much for one it
    only has room for."""
    out: dict[int, dict[int, tuple[float, str]]] = {}
    for at, face in enumerate(thing.faces):
        player = face == "player"
        drawn = _PLAYER[m.kind] if player else tuple((c, r) for c, r in FACES[face]["size"][m.kind]["drawn"])
        like = thing.like if at == 0 and thing.like else drawn
        for cols in _COLS:
            for rows in _ROWS:
                size = (cols, rows)
                if not (player and (size in drawn or (thing.dressed and cols >= 6 and rows >= 3 + 2 * (not m.phone)))) and (
                    player or not size_fits(face, m.kind, cols, rows)
                ):
                    continue
                # A wider tile than the mock's is a lower one.
                off = abs(rows - like[0][1] * min(1, like[0][0] / cols))
                cost = 8 * at + (
                    like.index(size) if size in like and at == 0 and thing.like
                    else 5 + off if size in drawn
                    else (4 if thing.dressed else 20) + off + abs(cols - like[0][0])
                )
                best = out.setdefault(rows, {})
                if cols not in best or cost < best[cols][0]:
                    best[cols] = (cost, face)
    return out


def _row(m: Maker, things: Sequence[_Thing]) -> tuple[float, int, list[tuple[int, str]]] | None:
    """The best single row of these: its cost, height, and the width and look
    of each."""
    sizes = [_sizes(m, thing) for thing in things]
    best: tuple[float, int, list[tuple[int, str]]] | None = None
    for rows in _ROWS:
        ways: dict[int, tuple[float, list[tuple[int, str]]]] = {0: (0, [])}
        for size in sizes:
            more: dict[int, tuple[float, list[tuple[int, str]]]] = {}
            for wide_so_far, (cost, held) in ways.items():
                for cols, (own, face) in size.get(rows, {}).items():
                    total = wide_so_far + cols
                    if total <= 12 and (total not in more or cost + own < more[total][0]):
                        more[total] = (cost + own, [*held, (cols, face)])
            ways = more
        if 12 in ways and (best is None or ways[12][0] < best[0]):
            best = (ways[12][0], rows, ways[12][1])
    return best


def _rows(m: Maker, *things: _Thing | None) -> list[Band]:
    """Those there are of the things in as few rows as they stand well in."""
    here = [thing for thing in things if thing is not None]
    best: tuple[float, list[tuple[Sequence[_Thing], int, list[tuple[int, str]]]]] | None = None
    for cuts in (cut for count in range(len(here)) for cut in combinations(range(1, len(here)), count)):
        parts = [here[a:b] for a, b in zip((0, *cuts), (*cuts, len(here)), strict=True)]
        rows = [_row(m, part) for part in parts]
        if any(row is None for row in rows):
            continue
        cost = 3 * len(cuts) + sum(row[0] for row in rows if row is not None)
        if best is None or cost < best[0]:
            best = cost, [(part, row[1], row[2]) for part, row in zip(parts, rows, strict=True) if row is not None]
    return [
        [(cols, [(thing.make(face), high)]) for thing, (cols, face) in zip(part, places, strict=True)]
        for part, high, places in (best[1] if best else ())
    ]


def _stack(m: Maker, things: Sequence[_Thing], cols: int, rows: int) -> list[tuple[Tile, int]] | None:
    """The things on top of each other in a column as high as ``rows``, or
    None when they have no room there."""
    ways: dict[int, tuple[float, list[tuple[int, str]]]] = {0: (0, [])}
    for thing in things:
        more: dict[int, tuple[float, list[tuple[int, str]]]] = {}
        for so_far, (cost, held) in ways.items():
            for high, by_cols in _sizes(m, thing).items():
                if cols not in by_cols:
                    continue
                own, face = by_cols[cols]
                total = so_far + high
                if total <= rows and (total not in more or cost + own < more[total][0]):
                    more[total] = (cost + own, [*held, (high, face)])
        ways = more
    if not things or rows not in ways:
        return None
    return [(thing.make(face), high) for thing, (high, face) in zip(things, ways[rows][1], strict=True)]


def _dressed(tile: Tile, style: str | None) -> Tile:
    return tile if style is None else {**tile, DRESS_KEY: style}


def _of(
    m: Maker,
    row: Row | None,
    *faces: str,
    phone: Sequence[Size] = (),
    watch: Sequence[Size] = (),
    label: str | None = None,
    roles: Mapping[str, Any] | None = None,
    options: Mapping[str, Any] | None = None,
    in_room: bool = True,
    style: str | None = None,
) -> _Thing | None:
    """A thing of the home with the first of the looks it can have. ``roles``
    and ``options`` are of the first look."""
    if row is None:
        return None
    fits = tuple(face for face in faces if face == "player" or face_fits(face, row))
    if not fits:
        own = first_face(row, subjects=False)
        if own is None:
            return None
        fits = (own,)

    def make(face: str) -> Tile:
        if face == "player":
            tile = m.player(row, in_room)
            assert tile is not None
            if label is not None:
                tile["customLabel"] = label
        else:
            own = face == faces[0]
            tile = m.entity(face, row, label, roles if own else None, options if own else None, in_room)
        return _dressed(tile, style)

    like = tuple(phone if m.phone else watch) if fits[0] == faces[0] else ()
    return _Thing(fits, make, like, style is not None)


def _free(
    m: Maker, face: str, make: Callable[[], Tile | None], phone: Sequence[Size] = (), watch: Sequence[Size] = (),
    style: str | None = None,
) -> _Thing:
    """A tile with no single entity."""
    return _Thing((face,), lambda _face: _dressed(make() or {}, style), tuple(phone if m.phone else watch), style is not None)


# ── what a home has ──────────────────────────────────────────────────────


def _first(rows: Iterable[Row]) -> Row | None:
    return next(iter(rows), None)


def _by_name(rows: Iterable[Row], words: Collection[str]) -> list[Row]:
    return [row for row in rows if has_word(name_text(row), words)]


def _lit(home: Home, *starts: str) -> list[str]:
    return [room for room in home.rooms_for(*starts) if home.lights(room)]


def _of_kind(home: Home, kind: str) -> list[str]:
    """The rooms of a kind, and then every other one with a light."""
    first = [room for room in home.rooms_of(kind) if home.lights(room)]
    return [*first, *(room for room in home.lit_rooms() if room not in first and not home.is_outside(room))]


def _laundries(home: Home) -> list[str]:
    """The rooms with a washer or a dryer, one named for it first."""
    rooms = dict.fromkeys(one["row"]["area_id"] for one in home.appliances("washer", "dryer"))
    found = [room for room in rooms if room is not None]
    return sorted(found, key=lambda room: not has_word(home.area_names[room], _LAUNDRY))


def _garages(home: Home) -> list[str]:
    """The rooms named for it with something in them: one with its door
    first, then a garage, then the busiest."""
    held = [row["area_id"] for row in home.rows]
    doors = {row["area_id"] for row in home.gates("garage")}
    rooms = [room for room in home.rooms if room in held and has_word(home.area_names[room], _GARAGE)]
    return sorted(
        rooms, key=lambda room: (room not in doors, not has_word(home.area_names[room], ("garage", "carport")), -held.count(room))
    )


def _rooms(home: Home, page: str) -> list[str]:
    """The rooms a page of one room can be of, the best guess first."""
    starts = _ASKS[page][1]
    if callable(starts):
        return starts(home)
    return _lit(home, *starts)


def _pick(m: Maker, page: str, pick: str | None) -> str | None:
    return pick or next(iter(_rooms(m.home, page)), None)


def _safe_scenes(home: Home, area: str | None, words: Collection[str] = ()) -> list[Row]:
    """The scenes of a room, else of the home, that one tap may start."""
    rows = [row for row in home.scenes(area) if not _opens(row)]
    return _by_name(rows, words) if words else rows


def _speaks(home: Home, area: str | None, features: int = 4) -> Row | None:
    """A speaker of the room that can do this."""
    return _first(row for row in home.speakers(area) if _can(row, features))


def _can(row: Row, features: int) -> bool:
    held = row["attributes"].get("supported_features")
    return isinstance(held, int) and held & features == features


def _more_lights(m: Maker, room: str, shown: Collection[str | None], most: int = 4) -> list[Band]:
    """The other lights of a room, on the iPhone, as plain ones."""
    if not m.phone:
        return []
    rows = [row for row in m.home.lamps(room) if row["id"] not in shown]
    return spread(m.lights(rows[:most]), {1: 2, 2: 3})


def _id(row: Row | None) -> str | None:
    return row["id"] if row is not None else None


def _lamp(m: Maker, row: Row | None, *faces: str, **more: Any) -> _Thing | None:
    return _of(m, row, *faces, "light", **more)


def _music(m: Maker, room: str | None) -> Row | None:
    """The room's player: its speaker."""
    return m.home.speaker(room) if room is not None else None


def _alarm_time(home: Home, room: str | None) -> Row | None:
    """The time somebody set to be woken at."""
    rows = [
        row
        for row in _by_name(home.of("input_datetime", "time"), ("alarm", "wake", "wake up", "morning"))
        if face_fits("wakeup", row) and row["area_id"] in (room, None)
    ]
    return _first(sorted(rows, key=lambda row: row["area_id"] is None))


def _timer(home: Home, *words: str) -> Row | None:
    return _first(_by_name(home.timers(), words))


def _switched(home: Home, words: Collection[str]) -> list[Row]:
    """Switches and helpers named so, none that has to do with a door."""
    return [row for row in _by_name(home.of("switch", "input_boolean"), words) if not _opens(row)]


def _lamps_dots(m: Maker, room: str | None, label: str = "Lamps") -> list[Band]:
    """All lamps of a room as dots, or the one there is."""
    if room is None:
        return []
    lights = m.home.lights(room)
    if len(lights) >= 2:
        return wide(m.free("lampdots", label, options={"area": room}), _low(m))
    return spread(m.lights(lights), {1: _low(m)})


# ── the pages of a room ──────────────────────────────────────────────────


def _bathroom(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = _pick(m, "bathroom", pick)
    if room is None:
        return []
    damp = _first([*home.of("sensor", classes={"humidity"}, area=room), *home.of("humidifier", area=room)])
    lights = sorted(home.lights(room), key=lambda row: not has_word(name_text(row), ("candle", "candles", "mirror", "night")))
    candle = _first(lights)
    towels = _first(
        row for row in home.of("switch", "input_boolean", "fan", area=room) if has_word(name_text(row), ("towel", "towels", "towel rail"))
    )
    # A kettle has the same look, and is no part of the bathroom.
    boilers = [*home.of("water_heater"), *_by_name(home.of("sensor"), ("boiler", "water heater", "hot water"))]
    boiler = _first(row for row in boilers if face_fits("glasskettle", row)) if m.phone else None
    scale = [row for row in home.of("sensor", "input_number") if face_fits("stepscale", row) and row["area_id"] in (room, None)]
    scale.sort(key=lambda row: row["area_id"] is None)
    leak = _first(home.of("binary_sensor", classes={"moisture"}, area=room))
    out = _rows(m, _of(m, damp, "fogwindow", phone=((12, 6),), watch=((12, 7), (12, 8))))
    three = [
        _lamp(m, candle, "waxcandle", phone=((4, 6),), watch=((6, 7),)),
        _of(m, _first(home.of("climate", area=room)), "heatroller", "climate", phone=((3, 6),), watch=((6, 7),)),
        _of(m, boiler, "glasskettle", phone=((5, 6),)),
    ]
    warm = _rows(m, _of(m, towels, "onfor", phone=((12, 3),), watch=((12, 5),)))
    out += _rows(m, *three) + warm if m.phone else warm + _rows(m, *three)
    out += _rows(m, _of(m, _music(m, room), "bigtitle", phone=((12, 3),), watch=((12, 4),)))
    out += _rows(
        m,
        _of(m, _first(scale) if m.phone else None, "stepscale", phone=((6, 3),)),
        _of(m, leak, "puddle", phone=((6, 3), (6, 2)), watch=((12, 3),)),
    )
    return out + _more_lights(m, room, {_id(candle)})


def _bed_halves(home: Home, room: str) -> tuple[Row, Row] | None:
    """What warms the two sides of the bed."""
    rows = [
        row
        for row in home.of("climate", "number", "input_number", "select", "input_select")
        if row["area_id"] in (room, None)
        and has_word(home.text(row), _IN_BED)
        and not has_word(name_text(row), _NOT_ITS_HEAT)
    ]
    left, right = (_first(_by_name(rows, (side,))) for side in ("left", "right"))
    return (left, right) if left is not None and right is not None else None


def _bedroom(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = _pick(m, "bedroom", pick)
    if room is None:
        return []
    halves = _bed_halves(home, room)
    lights = sorted(
        home.lights(room),
        key=lambda row: not has_word(name_text(row), ("bed", "bedside", "nightstand", "night", "reading", "left", "right")),
    )
    # The lamp on the left of the bed is on the left of the page.
    beside = sorted(lights[:2], key=lambda row: has_word(name_text(row), ("right",)))
    out: list[Band] = []
    bed = None
    if halves is not None:
        roles = {"left": halves[0]["id"], "right": halves[1]["id"]}
        bed = _free(m, "bedhalves", lambda: m.free("bedhalves", "Bed", roles, held=tuple(roles)), ((6, 6), (12, 6)), ((12, 7),))
    lamps = [_lamp(m, row, "light", phone=((3, 6),) if bed else ((6, 3), (12, 2)), watch=((6, 5), (12, 3))) for row in beside]
    if bed is not None and m.phone and len(lamps) == 2:
        out += _rows(m, lamps[0], bed, lamps[1])
    else:
        out += _rows(m, bed) + _rows(m, *lamps)
    sound = _speaks(home, room, 512) or _first(
        row for row in home.of("select", "input_select", area=room) if face_fits("sleepsounds", row)
    )
    if sound is not None:
        out += _rows(m, _of(m, sound, "sleepsounds", phone=((12, 5),), watch=((12, 6),)))
    else:
        out += _rows(m, _of(m, _music(m, room), "player"))
    shades = home.shades(room)[:2]
    moons = [_of(m, row, _shade_look(row, "moonshade"), phone=((3, 4), (4, 5)), watch=((6, 6),)) for row in shades]
    wake = _of(m, _alarm_time(home, room), "wakeup", phone=((6, 4), (6, 5), (8, 5)), watch=((6, 6), (6, 5), (6, 7)),
               in_room=False)
    warm = _first(home.of("climate", area=room)) or _first(row for row in home.temperatures() if row["area_id"] == room)
    cat = _of(m, warm, "cozycat", "climate" if warm is not None and domain_of(warm["id"]) == "climate" else "sensor",
              phone=((6, 5), (6, 6), (8, 5)), watch=((6, 7),))
    column = None
    if m.phone and len(moons) == 2 and wake is not None and cat is not None:
        left, right = _stack(m, [one for one in moons if one is not None], 4, 10), _stack(m, [wake, cat], 8, 10)
        column = [(4, left), (8, right)] if left is not None and right is not None else None
    if column is not None:
        out.append(column)
    elif m.phone:
        out += _rows(m, *moons, wake, cat)
    else:
        out += _rows(m, wake, cat) + _rows(m, *moons)
    if m.phone:
        dive = _first(row for row in home.of("sensor") if face_fits("nightdive", row) and row["area_id"] in (room, None))
        out += _rows(m, _of(m, dive, "nightdive", phone=((12, 5),), label="Last Night" if dive is not None else None))
    return out + _more_lights(m, room, {row["id"] for row in beside})


def _living(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = _pick(m, "living", pick)
    if room is None:
        return []
    out: list[Band] = []
    scenes = [row["id"] for row in _safe_scenes(home, room)][:MAX_CARDS]
    if scenes:
        out += wide(
            m.free("cardhand", "Tonight", {"scenes": scenes}, {"area": room}, held=("scenes",), places=home.places(area=room)),
            7 if m.phone else 8,
        )
    out += _lamps_dots(m, room)
    fires = _by_name([*home.of("switch", "input_boolean", area=room), *home.lights(room)], _FIRE)
    shade = _first(home.shades(room, classes=frozenset({"blind", "curtain", "shade", "shutter"})))
    warm = _first(home.of("climate", area=room)) or _first(home.climates())
    things = [
        _of(m, _first(row for row in fires if face_fits("brickfire", row)), "brickfire", phone=((7, 6), (6, 6), (6, 5)), watch=((6, 6),)),
        _of(m, _music(m, room), "coverframe", "player", phone=((5, 6), (6, 5), (6, 6)), watch=((6, 6),)),
        _of(m, shade, _shade_look(shade, "sunpatch"), phone=((7, 5), (6, 5), (6, 6)), watch=((6, 6),)) if shade is not None else None,
        _of(m, warm, "climate", phone=((5, 5), (6, 5)), watch=((6, 6),), in_room=warm is not None and warm["area_id"] == room),
    ]
    here = [thing for thing in things if thing is not None]
    return out + [band for at in range(0, len(here), 2) for band in _rows(m, *here[at : at + 2])]


def _laundry(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    machines = home.appliances("washer", "dryer")
    room = pick or next(iter(_laundries(home)), None)
    here = [one for one in machines if one["row"]["area_id"] == room] or machines
    if not here:
        return []
    first, rest = here[0], here[1:3]
    row = first["row"]
    out: list[Band]
    if face_fits("washline", row, ("power",)):
        power = home.meter(row) if domain_of(row["id"]) == "switch" else None
        kind = None if auto_choice("washline", "type", row) == first["type"] else {"type": first["type"]}
        name = "Washer" if first["type"] == "washer" else "Dryer"
        out = wide(m.entity("washline", row, name, {"power": _id(power)}, kind), 6 if m.phone else 7)
    else:
        out = wide(m.appliance(first), 4 if m.phone else 6)
    out += spread([m.appliance(one) for one in rest], {1: _low(m)}, 1)
    price = home.found("yesno", "price")
    sunny = "solar" in home.sources and home.found("yesno", "grid")
    ask = "Run the dryer?" if any(one["type"] == "dryer" for one in here) else "Run the washer?"
    options = {"ask": ask, **({} if price else {"means": "sun"})}
    main = _first(home.found("puddle", "water"))
    out += _rows(
        m,
        _free(m, "yesno", lambda: m.free("yesno", "Good Time?", options=options), ((6, 5),), ((6, 6),)) if price or sunny else None,
        _of(m, main if main is not None and face_fits("watermain", main) else None, "watermain", phone=((6, 5),), watch=((6, 6),),
            in_room=False),
    )
    leaks = [*home.of("binary_sensor", classes={"moisture"}, area=room)] if room is not None else []
    leaks += [row for row in _by_name(home.leaks(), _LAUNDRY) if row not in leaks]
    out += _rows(m, _of(m, _first(leaks), "puddle", phone=((12, 2),), watch=((12, 3),), in_room=False))
    iron = _first(_switched(home, ("iron", "ironing", "steam iron")))
    out += _rows(m, _of(m, iron, "onfor", phone=((12, 3),), watch=((12, 5),), in_room=False))
    lights = home.lights(room) if room is not None else []
    lamp = _first(row for row in lights if face_fits("irisblades", row))
    out += _rows(
        m,
        _free(m, "datestamp", lambda: m.free("datestamp", "Lint Filter", options={"name": "Lint filter cleaned"}),
              ((8, 5), (12, 5)), ((12, 6),)),
        _lamp(m, lamp if m.phone else None, "irisblades", phone=((4, 5),)),
    )
    return out + (_more_lights(m, room, {_id(lamp)}) if room is not None else [])


def _harmless(home: Home, row: Row) -> bool:
    """A switch of the garage that is no relay of its door: it says what it is
    for, and beside the room's own name nothing of a door."""
    room = set(plain_words(home.area_names.get(row["area_id"] or "", "")).split())
    name = " ".join(word for word in plain_words(name_text(row)).split() if word not in room)
    return has_word(name, _LEVERS) and not has_word(name, (*_HOT, *_KEEPS_ON)) and not _opens({"id": "", "name": name})


def _garage(m: Maker, pick: str | None) -> list[Band]:
    home, low = m.home, _low(m)
    rooms = [pick] if pick else _garages(home)[:1]
    room = rooms[0] if rooms else None
    doors = home.gates("garage")
    # The doors of the garage that was picked before those of another.
    doors.sort(key=lambda row: row["area_id"] != room)
    inside = [row for row in home.rows if room is not None and row["area_id"] == room]
    if not doors and not inside:
        return []
    out: list[Band] = []
    if len(doors) == 1:
        out += wide(m.locks(doors)[0], 6)
    else:
        out += spread(m.locks(doors[:4]), {1: 2, 2: 5} if m.phone else {1: 3, 2: 6}, 2)
    switches = [row for row in home.of("switch", "input_boolean", area=room) if _harmless(home, row)] if room is not None else []
    knife = _first([*_by_name(switches, _NAMED_MACHINES), *_by_name(switches, _MACHINES)])
    lights = home.lights(room) if room is not None else []
    levers = [*lights, *home.of("fan", area=room), *(row for row in switches if row is not knife)] if room is not None else []
    levers = [row for row in levers if face_fits("brassplate", row)][:MAX_LEVERS]
    gas = [
        row
        for row in [
            *home.of("binary_sensor", classes={"carbon_monoxide", "gas"}), *home.of("sensor", classes={"carbon_monoxide"}),
        ]
        if row["area_id"] in (room, None)
    ]
    gas.sort(key=lambda row: row["area_id"] is None)
    power = _of(m, knife, "knifeswitch", "toggle", phone=((4, 6),), watch=((6, 6),))
    air = _of(m, _first(gas), "canary", phone=((6, 5), (4, 6)), watch=((6, 6), (6, 7)))
    plate = None
    if len(levers) >= 2:
        more = {"more": [row["id"] for row in levers[1:]]}
        plate = _of(m, levers[0], "brassplate", phone=((8, 6), (12, 5)), watch=((12, 6),), roles=more, label="Switches")
    alone = m.lights(levers) if len(levers) == 1 and levers[0] in lights else [
        m.entity(first_face(row, subjects=False) or "toggle", row, in_room=True) for row in levers[:1]
    ]
    printer = _printer(m) if m.phone else None
    out += _rows(m, power, plate) if m.phone else _rows(m, power, air) + _rows(m, plate)
    if plate is None:
        out += spread(alone, {1: low})
    out += wide(_dash(m), 5 if m.phone else 7)
    if m.phone:
        out += _rows(m, air, _free(m, "printer", lambda: printer, ((6, 5),)) if printer is not None else None)
        cold = home.freezer()
        # The kitchen's has its own page.
        out += wide(m.entity("sensor", cold) if cold is not None and room is not None and cold["area_id"] == room else None, 2)
    return out


def _dash(m: Maker) -> Tile | None:
    """The car that runs on power. One that burns fuel is not warmed from a
    page of the garage: it may stand in it with the door shut."""
    car = next((one for one in m.home.cars if not one["fuel"]), None)
    if car is None:
        return None
    roles = {role: row["id"] for role, row in (("level", car["level"]), ("lock", car["lock"]), ("climate", car["cabin"])) if row}
    return m.free("walnutdash", car["name"], roles, held=("level",), places=m.home.places(car["level"]))


def _carried(home: Home, most: int) -> tuple[list[str], list[str]]:
    """What has a tag on it and is taken along, and what lets each ring. Home
    Assistant calls every tracker diagnostic by itself."""
    phones = {one for row in home.people() for one in row["attributes"].get("device_trackers") or ()}
    rows = [
        row
        for row in home.all
        if domain_of(row["id"]) == "device_tracker"
        and not row.get("hidden")
        and not row.get("disabled")
        and row["id"] not in phones
        and has_word(f"{name_text(row)} {row.get('device_name') or ''}", _CARRIED)
        and not has_word(f"{name_text(row)} {row.get('device_name') or ''}", ("phone", "watch", "ipad", "car"))
    ]
    # Keys before a suitcase.
    rank = {row["id"]: next((at for at, word in enumerate(_CARRIED) if has_word(name_text(row), (word,))), 99) for row in rows}
    rows.sort(key=lambda row: (row["state"] == "unavailable", rank[row["id"]], row["name"].casefold(), row["id"]))
    rows = rows[:most]
    devices = {row.get("device_id") for row in rows} - {None, ""}
    rings = [row for row in _by_name(home.of("button"), _RINGS) if row.get("device_id") in devices and not _opens(row)]
    return [row["id"] for row in rows], [row["id"] for row in rings][:most]


def _hallway(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = _pick(m, "hallway", pick)
    if room is None:
        return []
    out: list[Band] = []
    things, rings = _carried(home, MAX_THINGS[m.kind])
    if things:
        roles = {"things": things, **({"ring": rings} if rings else {})}
        out += wide(m.free("doorhooks", "By the Door", roles, held=tuple(roles)), 5 if m.phone else 6)
    out += _rows(
        m,
        _of(m, home.weather(), "umbrella", phone=((6, 7), (6, 6)), watch=((6, 7),), label="Umbrella?"),
        _of(m, _first(home.locks()), "streetdoor", phone=((6, 7),), watch=((6, 7),), in_room=False),
    )
    lights = home.lights(room)
    lamp = home.main_light(room)
    drives = home.found("roadsign", "drives")
    out += _rows(
        m,
        _free(m, "roadsign", lambda: m.free("roadsign", "Drive Times"), ((8, 5), (12, 5)), ((12, 7),)) if drives else None,
        _lamp(m, lamp if m.phone else None, "roundlight", phone=((4, 5),)),
    )
    if m.phone:
        out += _more_lights(m, room, {_id(lamp)}, 2)
    elif lights and not (things or drives):
        out += spread(m.lights(lights[:2]), {1: 3, 2: 5})
    leave = m.routine(
        "leaving", "Leaving",
        {"lights": home.lights(), "tvs": home.tvs(), "heat": home.climates(), "locks": home.locks()},
    )
    return out + wide(leave, 3)


# ── the pages of an evening ──────────────────────────────────────────────


def _movie(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    tvs = home.tvs()
    tv = home.by_id.get(pick or "") or _first(tvs)
    if tv is None:
        return []
    room = tv["area_id"]
    out = wide(_curtain(m, tv), 6)
    keys = [row for row in home.of("button", "input_button", "script", "scene") if not _opens(row)]
    snack = _first(_by_name(keys, ("snack", "snacks", "intermission", "popcorn", "movie break")))
    push = _of(m, snack, "push", phone=((4, 5),), watch=((6, 6),), in_room=False)
    ways = [
        *_switched(home, ("doorbell quiet", "quiet doorbell", "mute doorbell", "silent doorbell", "doorbell silent", "quiet door")),
        *_switched(home, ("lights up", "after the movie", "after movie", "lights after movie", "credits")),
    ]
    ways = list({row["id"]: row for row in ways}.values())[: 2 if m.phone else 1]
    leader = _of(m, tv, "filmleader", "tv", phone=((6, 5), (12, 5)), watch=((6, 6),))
    seats = _of(m, tv, "cinemaseats", phone=((6, 5),), watch=((6, 6),), label="Volume") if _can(tv, 4) else None
    ticket = _of(m, tv, "filmticket", phone=((12, 4),), watch=((12, 5),), label="Film") if face_fits("filmticket", tv) else None
    if not m.phone:
        out += _rows(m, leader, push or seats) + _lamps_dots(m, room) + _rows(m, ticket)
        return out + spread([m.entity("toggle", row) for row in ways], {1: 3})
    out += _rows(m, leader, seats)
    stack = _stack(m, [one for row in ways if (one := _of(m, row, "toggle", phone=((8, 3), (8, 2)), in_room=False))], 8, 5)
    if push is not None and len(ways) == 2 and stack is not None:
        out.append([(4, [(push.make("push"), 5)]), (8, stack)])
    else:
        out += _rows(m, push, *(_of(m, row, "toggle", phone=((8, 5), (6, 3), (12, 2)), in_room=False) for row in ways))
    return out + _lamps_dots(m, room) + _rows(m, ticket)


def _curtain(m: Maker, tv: Row) -> Tile | None:
    """Movie Night: the TV that was picked, and the lamps and shades of its
    room. The scene it starts is held when the first one found may not be run
    by a tap; with no other the tile is left out."""
    home, room = m.home, tv["area_id"]
    places = home.places(area=room)
    roles: dict[str, Any] = {"tvs": [tv["id"]]}
    held = ["tvs"]
    found = _first(home.found("velvetnight", "start", room))
    if found is not None and _opens(found):
        words = ("movie", "film", "cinema", "theater")
        safe = _first([*_safe_scenes(home, room, words), *_safe_scenes(home, None, words)])
        if safe is None:
            return None
        roles["start"] = safe["id"]
        held.append("start")
    return m.free("velvetnight", "Movie Night", roles, {"area": room}, held=held, places=places)


def _dinner(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    if len(home.people()) < 2:
        return []
    out = wide(m.free("dinnertable", "Dinner"), 7 if m.phone else 8)
    rooms = [*home.rooms_of("dining"), *home.rooms_of("kitchen")]
    room = next((one for one in rooms if home.lights(one)), None)
    lamp = None
    if room is not None:
        # A table in the kitchen has its lamps among the kitchen's.
        near = _by_name(home.of("light", area=room), ("dining", "table", "chandelier", "pendant", "pendants"))
        group = _first(row for row in [*near, *home.of("light", area=room)] if face_fits("chandelier", row))
        lights = [row for row in home.lights(room) if row in near] or home.lights(room)
        if group is not None:
            lamp = _of(m, group, "chandelier", phone=((8, 5), (7, 5), (12, 6)), watch=((12, 5),))
        elif len(lights) >= 2:
            roles = {"lights": [row["id"] for row in lights[:6]]}
            lamp = _free(m, "chandelier", lambda: m.free("chandelier", "Over the Table", roles, held=("lights",)),
                         ((8, 5), (7, 5), (12, 6)), ((12, 5),))
        else:
            lamp = _lamp(m, lights[0], "light")
    speakers = [*(_speaks(home, one) for one in rooms), _speaks(home, None)]
    loud = _of(m, _first(row for row in speakers if row is not None), "fortissimo", phone=((4, 5), (6, 6)), watch=((6, 6),),
               label="Music")
    oven = _first(one["row"] for one in home.appliances("oven") if face_fits("latticepie", one["row"]))
    pie = _of(m, oven or _first(home.timers()), "latticepie", phone=((6, 5), (6, 6)), watch=((6, 6),),
              label="Oven" if oven is not None else None, in_room=False)
    dish = _first(one["row"] for one in home.appliances("dish") if face_fits("dishsign", one["row"], ("power",)))
    sign = _of(m, dish, "dishsign", phone=((6, 3), (6, 4)), watch=((6, 4),), label="Dishwasher")
    wifi = _of(m, _first(_switched(home, ("kids wifi", "kids wi fi", "kids internet", "kid wifi", "kids network"))), "toggle",
               phone=((6, 2), (6, 3)), watch=((12, 3),), in_room=False)
    menu = home.found("fridgedoor", "dinner")
    scenes = _safe_scenes(home, room, ("dinner", "supper", "dining")) if room is not None else []
    scenes = scenes or _safe_scenes(home, None, ("dinner", "supper", "dining"))
    low = m.free("scenes", "Scenes", {"scenes": [row["id"] for row in scenes[:4]]}, held=("scenes",)) if scenes else None
    if not m.phone:
        return out + _rows(m, pie, loud) + _rows(m, lamp) + wide(low, 3) + _rows(m, wifi)
    out += _rows(m, lamp, loud) + wide(low, 2)
    side = [one for one in (pie, sign, wifi) if one is not None]
    stack = _stack(m, side, 6, 10) if menu and len(side) >= 2 else None
    if stack is not None:
        out.append([(6, [(m.free("fridgedoor", "On the Fridge"), 10)]), (6, stack)])
        return out
    if menu:
        fridge = _free(m, "fridgedoor", lambda: m.free("fridgedoor", "On the Fridge"), ((6, 10),))
        # Beside one tile it would be a column as high as the page is wide.
        return out + _rows(m, *side) + _rows(m, fridge)
    return out + _rows(m, *side)


def _console(home: Home) -> tuple[Row | None, Row | None]:
    """The remote and the player of a game console."""
    remote = _first(row for row in home.of("remote") if has_word(home.text(row), _CONSOLES))
    players = [row for row in home.of("media_player") if has_word(home.text(row), _CONSOLES)]
    if remote is not None:
        players.sort(key=lambda row: row.get("device_id") != remote.get("device_id"))
    return remote, _first(players)


def _short_names(names: Sequence[str]) -> list[str]:
    """First names, each once: tiles of one name count together."""
    first = [name.split()[0] for name in names]
    out: list[str] = []
    for name, short in zip(names, first, strict=True):
        name = name[:27] if first.count(short) > 1 else short
        out.append(next(one for one in (name, *(f"{name} {n}" for n in range(2, 9))) if one not in out))
    return out


def _game(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    remote, player = _console(home)
    tv = _first(home.tvs())
    place = player or remote or tv
    room = place["area_id"] if place is not None else None
    room = room or next(iter(_of_kind(home, "living")), None)
    if place is None and room is None:
        return []
    out = _rows(m, _of(m, remote, "gamepad", phone=((12, 6),), watch=((12, 7),), in_room=False))
    names = _short_names([str(row["name"]) for row in home.people()[: 4 if m.phone else 2]])
    names = names if len(names) >= 2 else ["Player 1", "Player 2"]
    if m.phone:
        tally = [m.free("handtally", name, options={"name": name, "every": "never"}) for name in names]
        out += spread(tally, {1: 3, 2: 3, 3: 3})
    else:
        score = [m.free("count", name, options={"name": name, "look": "dot", "of": 12, "every": "never"}) for name in names]
        out += spread([_dressed(tile, "pixel") for tile in score], {2: 5})
    turn = _timer(home, "turn", "game", "games", "hourglass", "round")
    clock = _of(m, turn, "timer", phone=((12, 4), (6, 6)), watch=((6, 7),), style="pixel", in_room=False)
    scenes = [row["id"] for row in _safe_scenes(home, room)][:MAX_CARDS]
    dice = None
    if len(scenes) >= 2:
        dice = _free(
            m, "scenedice",
            lambda: m.free("scenedice", "Roll a Scene", {"scenes": scenes}, {"area": room}, held=("scenes",), places=home.places(area=room)),
            ((6, 5), (4, 5)), ((6, 7), (6, 6)),
        )
    lamp = _lamp(m, _first(home.lamps(room)) if room is not None else None, "light", phone=((6, 5), (12, 2)), watch=((6, 6), (12, 3)),
                 style="pixel")
    if m.phone:
        out += _rows(m, clock) + _rows(m, dice, lamp)
    else:
        out += _rows(m, clock, dice) if clock is not None or dice is not None else _rows(m, lamp)
    seen = player or tv
    hearts = _of(m, seen, "screenhearts", phone=((12, 3),), watch=((12, 5),), label="Game Time", options={"name": "Game time"})
    if seen is not None and face_fits("screenhearts", seen):
        out += _rows(m, hearts)
    # Who is at the door in the middle of a round.
    return out + spread([_dressed(tile, "pixel") for tile in m.locks(home.locks()[:1])], {1: _low(m)})


def _focus(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    room = next(iter(_lit(home, *_OFFICE)), None)
    timer = _timer(home, *_WORKS)
    sign = _first(_switched(home, _QUIET))
    if timer is None and sign is None:
        return []
    out = _rows(m, _of(m, timer, "timer", phone=((12, 8),), watch=((12, 9),), style="ink", in_room=False))
    tells = [
        row
        for row in _by_name(home.of("input_boolean", "switch", "automation"), _TELLS)
        if not _opens(row) and row is not sign and home.meter(row) is None
    ][:MAX_KEYS]
    if tells:
        head = wide(m.head("May Interrupt You"), 1 if m.phone else 2)
        if len(tells) >= 3:
            words = m.free("litwords", "May Interrupt You", {"keys": [row["id"] for row in tells]}, held=("keys",))
            out += head + wide(words, 3 if m.phone else 5)
        else:
            out += head + spread([m.entity(first_face(row, subjects=False) or "toggle", row) for row in tells], {1: _low(m)}, 1)
    lamp = _lamp(m, _first(home.lamps(room)) if room is not None else None, "light", phone=((12, 2),), watch=((12, 3),), style="ink")
    out += _rows(m, lamp)
    sound = _speaks(home, room, 512) if room is not None else None
    if sound is not None:
        out += _rows(m, _of(m, sound, "sleepsounds", phone=((12, 5),), watch=((12, 6),), style="ink"))
    elif room is not None:
        out += _rows(m, _of(m, _music(m, room), "player", style="ink", phone=((12, 2),), watch=((12, 3),)))
    out += _rows(m, _of(m, sign, "litsign", phone=((12, 3),), watch=((12, 5), (12, 4)), options={"words": "Quiet please"}, in_room=False))
    scenes = _safe_scenes(home, room, ("focus", "work", "read", "reading")) if room is not None else []
    if scenes:
        out += wide(m.free("scenes", "Scenes", {"scenes": [row["id"] for row in scenes[:4]]}, held=("scenes",)), _low(m))
    return out


def _workout(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = _pick(m, "workout", pick)
    if room is None:
        return []
    style = "bigtype"
    timer = _timer(home, "workout", "interval", "exercise", "training", "gym", "fitness", "rest")
    out = _rows(m, _of(m, timer, "timer", phone=((12, 7),), watch=((12, 7),), style=style, in_room=False))
    warm = _first(home.of("climate", area=room))
    pairs = (
        (_free(m, "count", lambda: _count(m, "Round", "dot", 8), ((6, 5),), ((6, 6),), style),
         _of(m, _music(m, room), "player", phone=((6, 5),), watch=((6, 6),), style=style)),
        (_free(m, "count", lambda: _count(m, "Water", "glass", 8), ((6, 5),), ((6, 6),), style),
         _of(m, warm, "climate", phone=((6, 5),), watch=((6, 6),), style=style)),
    )
    if any(second is None for _, second in pairs):
        out += _rows(m, *(first for first, _ in pairs)) + _rows(m, *(second for _, second in pairs))
    else:
        out += [band for pair_of in pairs for band in _rows(m, *pair_of)]
    fan = _first(home.of("fan", area=room))
    out += _rows(m, _of(m, fan, "fanspeeds", "fan", phone=((12, 3),), watch=((12, 4),), style=style))
    lamp = home.main_light(room)
    return out + _rows(m, _lamp(m, lamp, "light", phone=((12, 2),), watch=((12, 3),), style=style))


def _holidays(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    scenes = [row for row in home.of("scene") if not _opens(row) and not has_word(name_text(row), _AWAY)]
    room = next(iter(_of_kind(home, "living")), None)
    # Carols where everybody is, and nobody who sleeps is woken.
    awake = [row for row in home.speakers() if home.kind_of(row["area_id"]) not in ("bedroom", "bath")]
    speaker = (_speaks(home, room, 512) if room is not None else None) or _first(row for row in awake if _can(row, 512))
    any_player = _music(m, room) or _first(awake)
    if not scenes and any_player is None and not home.lights():
        return []
    roles = {"surprises": [row["id"] for row in scenes[:MAX_SURPRISES]]} if scenes else {}
    out = wide(m.free("adventstreet", "Advent Street", roles, held=("surprises",)), 9 if m.phone else 10)
    lit = [
        row
        for row in _by_name(home.of("switch", "input_boolean", "light"), _FESTIVE)
        if (domain_of(row["id"]) == "light" or (has_word(name_text(row), _FESTIVE_SWITCH) and not has_word(name_text(row), _NO_LIGHT)))
        and not _opens(row) and face_fits("brassplate", row) and home.of(domain_of(row["id"]))
    ][:MAX_LEVERS]
    plate = None
    if lit:
        more = {"more": [row["id"] for row in lit[1:]]} if len(lit) > 1 else None
        plate = _of(m, lit[0], "brassplate", phone=((6, 5), (12, 5)), watch=((12, 6),), roles=more,
                    label="Holiday Lights" if more else None, in_room=False)
    fires = _by_name([*home.of("switch", "input_boolean"), *home.lights()], _FIRE)
    fire = _of(m, _first(row for row in fires if face_fits("brickfire", row) and row not in lit), "brickfire", phone=((6, 5), (6, 6)),
               watch=((6, 6),))
    water = _first(row for row in _by_name(home.of("sensor"), ("tree", "christmas tree", "tree water")) if face_fits("hundreddots", row))
    dots = _of(m, water, "hundreddots", phone=((12, 3),), watch=((6, 6),), label="Tree Water", in_room=False)
    carols = _of(m, speaker or any_player, *(("musicbox",) if speaker is not None else ()), "player", phone=((6, 5),), watch=((6, 6),),
                 label="Carols")
    if speaker is None and carols is not None:
        carols = _Thing(("player",), carols.make)
    box = _free(m, "packages", lambda: _packages(m)[0], ((6, 5),), ((6, 6),)) if _packages(m)[0] is not None else None
    if m.phone:
        return out + _rows(m, plate, fire) + _rows(m, dots) + _rows(m, carols, box)
    return out + _rows(m, plate) + _rows(m, fire, dots) + _rows(m, carols, box)


# ── the pages for one person ─────────────────────────────────────────────


def _nightstand(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = _pick(m, "nightstand", pick)
    if room is None:
        return []
    wake = _of(m, _alarm_time(home, room), "wakeup", phone=((6, 4),), watch=((6, 6), (6, 7)), in_room=False)
    out = wide(m.free("flipclock", "Clock"), 5)
    guarded = any(home.found("allquiet", role) for role in ("doors", "windows", "motion", "smoke", "leaks"))
    quiet = None
    if guarded and m.phone:
        quiet = _free(m, "allquiet", lambda: m.free("allquiet", "The House"), ((6, 4), (12, 2)))
    lights = sorted(
        home.lights(room), key=lambda row: not has_word(name_text(row), ("bed", "bedside", "nightstand", "night", "lamp", "candle"))
    )
    candle = _lamp(m, _first(lights), "waxcandle", phone=((6, 6),), watch=((6, 7),))
    warm = _of(m, _first(home.of("climate", area=room)), "climate", phone=((6, 6),), watch=((6, 7),), style="ink")
    path = _path_light(home, room)
    way = _of(m, path, "onfor", phone=((12, 3),), watch=((12, 4),), label="Path to the Bathroom",
              options={"times": ["5 min=5", "10 min=10", "20 min=20", "1 hour=60"]})
    music = _of(m, _music(m, room), "player", phone=((12, 3),), watch=((12, 3),), style="ink")
    if m.phone:
        return out + _rows(m, wake, quiet) + _rows(m, candle, warm) + _rows(m, way) + _rows(m, music)
    return out + _rows(m, wake, candle, warm) + _rows(m, way) + _rows(m, music)


def _path_light(home: Home, room: str) -> Row | None:
    """The light on the way to the bathroom at night."""
    rows = [row for one in ("hall", "bath") for area in home.rooms_of(one) if area != room for row in home.lights(area)]
    named = _by_name([row for row in home.lights() if not home.is_outside(row["area_id"])], ("path", "night light", "nightlight"))
    named = [row for row in named if row["area_id"] != room and home.kind_of(row["area_id"]) != "bedroom"]
    return _first([*named, *rows])


def _big(m: Maker, pick: str | None) -> list[Band]:
    """No tile under half the width, and each a finger can hit without
    glasses."""
    home = m.home
    room = _pick(m, "big", pick)
    if room is None:
        return []
    out = wide(m.free("flipclock", "Clock"), 5 if m.phone else 6)
    tv = _first(row for row in home.tvs() if row["area_id"] == room)
    lamp = home.main_light(room)
    out += _rows(
        m,
        _of(m, lamp, "rocker", phone=((6, 5), (6, 6), (12, 5)), watch=((6, 6), (12, 6))),
        _of(m, tv, "tubetv", phone=((6, 5), (6, 6), (12, 6)), watch=((6, 6), (12, 7)), label="TV"),
    )
    if m.phone:
        # The others as large as the first.
        others = [row for row in home.lamps(room) if row is not lamp][:2]
        out += _rows(m, *(_of(m, row, "rocker", phone=((6, 5), (12, 5))) for row in others))
    warm = _first(home.of("climate", area=room)) or _first(home.climates())
    out += _rows(m, _of(m, warm, "warmwords", phone=((12, 5),), watch=((12, 7),), in_room=False))
    door = _of(m, _first(home.locks()), "lock", phone=((6, 6), (12, 3)), watch=((6, 7), (12, 4)), in_room=False)
    calls = [row for row in _by_name(home.of("script", "scene", "input_button", "button"), _HELP) if not _opens(row)]
    cord = None
    if calls:
        roles = {"run": calls[0]["id"]}
        cord = _free(m, "helpcord", lambda: m.free("helpcord", "Call for Help", roles, held=("run",)), ((6, 6),), ((6, 7),))
    return out + _rows(m, door, cord)


def _kids(m: Maker, pick: str | None) -> list[Band]:
    """Only what is a child's to use: their own room's light, music and
    chores. No lock, no alarm, no garage, no camera."""
    home = m.home
    room = _pick(m, "kids", pick)
    if room is None:
        return []
    out = _rows(m, _of(m, home.weather(), "dressedbear", phone=((12, 6),), watch=((12, 6),), label="What to Wear"))
    lights = sorted(
        home.lights(room),
        key=lambda row: (not has_word(name_text(row), ("night light", "nightlight", "night", "owl")), not face_fits("nightowl", row)),
    )
    # A count is kept by its name, so each child of several has their own.
    chores = f"{home.area_names[room][:23].strip()} chores" if len(_rooms(home, "kids")) > 1 else "My chores"
    jar = _free(m, "marblejar", lambda: m.free("marblejar", "My Chores", options={"name": chores}), ((6, 6),), ((6, 6),))
    out += _rows(m, jar, _lamp(m, _first(lights), "nightowl", phone=((6, 6),), watch=((6, 6), (6, 7))))
    brush = _timer(home, "brush", "brushing", "teeth", "toothbrush")
    out += _rows(
        m,
        _of(m, brush, "timer", phone=((6, 6),), watch=((6, 6),), style="toy", in_room=False),
        _of(m, _music(m, room), "player", phone=((6, 6),), watch=((6, 6),), style="toy"),
    )
    return out


# ── the pages of the day ─────────────────────────────────────────────────


def _trip(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    board = home.found("stationboard", "calendars") or home.found("stationboard", "departures")
    drives = home.found("roadsign", "drives")
    if not board and not drives:
        return []
    out = wide(m.free("stationboard", "Next Up") if board else None, 6 if m.phone else 7)
    sign = wide(m.free("roadsign", "Drive Times") if drives else None, 5 if m.phone else 7)
    car = next((one for one in home.cars if one["cabin"] is not None and not one["fuel"]), None)
    glass = _rows(m, _of(m, car["cabin"] if car else None, "frostglass", phone=((12, 5),), watch=((12, 6),), label="Windshield"))
    doors = home.gates("garage") or home.locks()[:1]
    door = _of(m, _first(doors), "garagedoor" if doors and domain_of(doors[0]["id"]) == "cover" else "lock",
               phone=((6, 3), (6, 2)), watch=((12, 3),), in_room=False)
    if not m.phone:
        return out + glass + sign + _rows(m, door)
    leaving = m.house("leaving")
    leave = _Thing(("house",), lambda _face: leaving or {}, ((6, 2), (6, 3))) if leaving is not None else None
    rain = _of(m, home.weather(), "umbrella", phone=((6, 5), (6, 6)), label="Umbrella?")
    side = [one for one in (door, leave) if one is not None]
    stack = _stack(m, side, 6, 5) if rain is not None and len(side) == 2 else None
    out += sign
    if rain is not None and stack is not None:
        out.append([(6, [(rain.make("umbrella"), 5)]), (6, stack)])
    else:
        out += _rows(m, rain, *side)
    return out + glass


def _storm(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    weather = m.weather()
    if weather is None:
        return []
    out = wide(weather, 8 if m.phone else 6)
    alerts = home.found("frontpage", "alerts")
    battery = home.home_battery
    out += _rows(
        m,
        _free(m, "frontpage", lambda: m.free("frontpage", "Warnings"), ((8, 6), (6, 6)), ((6, 7),)) if alerts else None,
        _of(m, battery, "nightcandle", phone=((4, 6), (6, 6)), watch=((6, 7),), label="Battery", in_room=False)
        if battery is not None
        else _of(m, home.weather(), "windsock", phone=((4, 6), (6, 6)), watch=((6, 7),), label="Wind"),
    )
    warned = ("smoke", "gas", "leaks", "cold", "windows", "power", "online")
    if any(home.found("cockpit", role) for role in warned):
        out += wide(m.free("cockpit", "The House"), 3 if m.phone else 6)
    if not m.phone:
        return out
    doors = [row for row in home.openings() if face_fits("lightcrack", row)][:4]
    if len(doors) == 1:
        return out + spread([m.entity("opening", doors[0])], {1: 2})
    return out + _rows(m, *(_of(m, row, "lightcrack", phone=((3, 4), (4, 4)), in_room=False) for row in doors))


def _sunpower(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    if "solar" not in home.sources:
        return []
    out = wide(m.free("suntree", "Solar"), 7 if m.phone else 6)
    battery = home.home_battery
    out += _rows(
        m,
        _of(m, battery, "glowjar", phone=((6, 6),), watch=((6, 7), (6, 6)), label="Battery", in_room=False),
        _free(m, "sunorange", lambda: m.free("sunorange", "Own Power"), ((6, 6), (6, 5)), ((6, 7), (6, 6))),
    )
    if home.found("cheaphills", "price"):
        out += wide(m.free("cheaphills", "Cheap Hours"), 6 if m.phone else 7)
    if m.phone:
        own = [row for row in _by_name(home.of("automation"), _SUNNY) if not _opens(row)]
        own = [row for row in own if not has_word(name_text(row), ("sunset", "sunrise", "sunday"))]
        out += spread([m.entity("automation", row) for row in own[:2]], {1: 2}, 1)
    return out


def _style(m: Maker, _pick: Any) -> list[Band]:
    """A bit of the whole home, each tile drawn by the style."""
    home, low = m.home, _low(m)
    out = wide(m.weather(), 7)
    scenes = _safe_scenes(home, None)[:4]
    if scenes:
        out += wide(m.free("scenes", "Scenes", {"scenes": [row["id"] for row in scenes]}, held=("scenes",)), 4 if m.phone else 5)
    # One lamp of each room under the room's name, for "Ceiling" says little here.
    lamps = [m.entity("light", row, home.area_names[room]) for room in home.lit_rooms() if (row := home.main_light(room)) is not None]
    lamps = (lamps or m.lights(home.lights(), in_room=False))[: 3 if m.phone else 2]
    out += spread(lamps, {1: 2, 2: 5, 3: 5} if m.phone else {1: 3, 2: 6})
    out += spread(m.locks(home.locks()[:1]), {1: low})
    if m.phone:
        out += spread([m.person(row) for row in home.people()[:3]], {1: 4, 2: 4, 3: 5})
    out += wide(m.player(home.speaker()), 3)
    warm, timer = _first(home.climates()), _first(home.timers())
    two = [m.entity(face, row) for face, row in (("climate", warm), ("timer", timer)) if row is not None]
    return out + spread(two, {1: low, 2: 6})


LOOK_LAYOUTS: dict[str, Callable[[Maker, str | None], list[Band]]] = {
    "bathroom": _bathroom,
    "bedroom": _bedroom,
    "living": _living,
    "laundry": _laundry,
    "garage": _garage,
    "hallway": _hallway,
    "movie": _movie,
    "dinner": _dinner,
    "game": _game,
    "focus": _focus,
    "workout": _workout,
    "holidays": _holidays,
    "nightstand": _nightstand,
    "big": _big,
    "kids": _kids,
    "trip": _trip,
    "storm": _storm,
    "sunpower": _sunpower,
    "style": _style,
}

_ASKS: dict[str, tuple[str, tuple[str, ...] | Callable[[Home], list[str]]]] = {
    "bathroom": ("Which bathroom", _BATH),
    "bedroom": ("Which bedroom", lambda home: _of_kind(home, "bedroom")),
    "living": ("Which room you spend the evening in", lambda home: _of_kind(home, "living")),
    "laundry": ("Which laundry room", _laundries),
    "garage": ("Which garage or workshop", _garages),
    "hallway": ("Which room the front door is in", _HALL),
    "workout": ("Which room you work out in", _GYM),
    "nightstand": ("Which bedroom", lambda home: _of_kind(home, "bedroom")),
    "big": ("Which room it is for", lambda home: _of_kind(home, "living")),
    "kids": ("Which room is the child's", _KID),
}


def look_asks(home: Home, page: str) -> tuple[str, str, str, list[dict[str, str]]] | None:
    """What ``live_pages.page_asks`` asks for one of these pages: the room,
    the TV, or the style. A style's id goes where a TV's would, so an app that
    asks for one knows how to ask for the other."""
    if page == "style":
        return "style", "Which style", "entity_ids", [{"id": style, "name": name} for style, name in STYLES]
    if page == "movie":
        return "tv", "Which TV", "entity_ids", [{"id": row["id"], "name": row["name"]} for row in home.tvs()]
    if page not in _ASKS:
        return None
    return "room", _ASKS[page][0], "area_id", [{"id": room, "name": home.area_names[room]} for room in _rooms(home, page)]
