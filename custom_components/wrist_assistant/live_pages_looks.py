"""Nineteen more ready-made pages of live tiles, of the later looks: Bathroom,
Bedroom, Living Room, Laundry, Garage and Workshop, Hallway, Movie Night,
Dinner, Game Night, Focus, Workout, Holidays, Nightstand, Big and Simple, Kids,
Commute, Bad Weather, Sun and Power, and One Style (app repo
``docs/many_more_looks_plan_2026-12.md``; its mocks' ``pages`` are the target).
They keep the rules of ``live_pages.py``, and a few of their own:

- a thing gets the look the page wants when it can do it, else a plainer one of
  its own; ``live_rows.py`` picks the look and the size together, so that a row
  is full with looks at sizes they were drawn for;
- where a page names an older look, the tile has the Modern one in its place on
  every device that draws that (``Maker.modern``);
- a page of one room asks which, and starts with the one whose name fits;
- what one tap runs has nothing to do with a door, a gate, a garage or an alarm
  (:func:`opens`), and a scene that has is left out. A list a tap runs is held
  by the tile, so nothing joins it later unseen;
- **Kids** has only what a child may use, and keeps its fun looks; **Big and
  Simple** has no small tile;
- a car that burns fuel is never warmed from **Garage and Workshop** or
  **Commute**: it may stand in a closed garage;
- **One Style** is a page in one of the whole styles (:data:`STYLES`). No other
  page has one; a few give it to single tiles.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Collection, Iterable, Sequence
from typing import Any

from .live_home import Home, Row, opens
from .live_page_maker import Band, Maker, Tile, is_routine_shade, spread, wide
from .live_pages_more import _low, _packages, _printer, _shade_look
from .live_rows import Thing as _Thing
from .live_rows import big_room
from .live_rows import free as _free
from .live_rows import rows_of as _rows
from .live_rows import thing as _of
from .live_rows import whole as _whole
from .live_tiles import (
    auto_choice,
    domain_of,
    face_fits,
    first_face,
    has_word,
    name_text,
    plain_words,
)

# The whole styles that are offered, in the panel's order and with its names
# (``frontend/src/watch-pages/dresses.json``, those with ``offered``). A page
# that has one of the ten others keeps it.
STYLES: tuple[tuple[str, str], ...] = (("paper", "Paper"), ("ink", "Ink"), ("neon", "Neon"), ("lcd", "Pocket LCD"))

# At most this many of each on one page.
MAX_CARDS = 8
MAX_LEVERS = 4
MAX_THINGS = {"iphone": 4, "watch": 3}

# Each player's own: blue, green, orange, purple.
_PLAYERS = ("#2F8CF0", "#2FA866", "#E8743B", "#9B6BF2")
# The time asleep, and not a part of it, a goal or an average.
_HOURS = ("s", "min", "h")
_PART_OF_A_NIGHT = (
    "deep", "rem", "light", "core", "awake", "wake", "dreaming", "latency", "time to", "fall asleep", "goal", "target", "need", "debt", "average", "avg",
    "in bed", "nap", "timer",
)
_BABIES = ("baby", "nursery", "crib", "cot")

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
_TELLS_END = re.compile(r"\s+notifications?$", re.IGNORECASE)
_QUIET = ("focus", "do not disturb", "dnd", "in a call", "meeting", "quiet", "on air", "deep work")
# One that keeps something quiet is on when nothing disturbs.
_HUSHES = ("quiet", "mute", "muted", "silent", "silence")
_WORKS = ("focus", "pomodoro", "study", "deep work", "work")
_COOKS = ("dinner", "kitchen", "cooking", "cook", "oven", "pasta", "rice", "egg", "eggs", "pizza", "food", "stove", "tea")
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
    rows = home.scenes(area)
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
    return [row for row in _by_name(home.of("switch", "input_boolean"), words) if not opens(row)]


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
    """How damp it is, large, for that is what a bathroom's fan and mirror are
    about; then the water, the warmth and the light."""
    home = m.home
    room = _pick(m, "bathroom", pick)
    if room is None:
        return []
    damp = _first([*home.of("sensor", classes={"humidity"}, area=room), *home.of("humidifier", area=room)])
    lights = sorted(home.lights(room), key=lambda row: not has_word(name_text(row), ("candle", "candles", "mirror", "night")))
    lamp = _first(lights)
    towels = _first(
        row for row in home.of("switch", "input_boolean", "fan", area=room) if has_word(name_text(row), ("towel", "towels", "towel rail"))
    )
    # A kettle has the same look, and is no part of the bathroom.
    boilers = [*home.of("water_heater"), *_by_name(home.of("sensor"), ("boiler", "water heater", "hot water"))]
    boiler = _first(row for row in boilers if face_fits("glasskettle", row)) if m.phone else None
    scale = [row for row in home.of("sensor", "input_number") if face_fits("stepscale", row) and row["area_id"] in (room, None)]
    scale.sort(key=lambda row: row["area_id"] is None)
    leak = _first(home.of("binary_sensor", classes={"moisture"}, area=room))
    # A sensor's own look, and a dehumidifier's.
    out = _rows(m, _of(m, damp, "fogwindow", "humid", phone=((12, 5),), watch=((12, 6),), label="Humidity"))
    warm = _of(m, _first(home.of("climate", area=room)), "climate", phone=((6, 5),), watch=((6, 6), (12, 3)))
    water = _of(m, boiler, "glasskettle", phone=((6, 5),), label="Hot Water", in_room=False)
    light = _lamp(m, lamp, "light", phone=((6, 4), (12, 2)), watch=((6, 6), (6, 5), (12, 3)))
    dry = _of(m, towels, "onfor", phone=((6, 4), (12, 3)), watch=((12, 4),))
    if m.phone:
        out += _rows(m, warm, water) + _rows(m, light, dry)
    else:
        out += _rows(m, dry) + _rows(m, warm, light)
    out += _rows(m, _of(m, _music(m, room), "bigtitle", phone=((12, 3),), watch=((12, 4),)))
    out += _rows(
        m,
        _of(m, _first(scale) if m.phone else None, "stepscale", phone=((6, 4), (12, 4)), label="Weight"),
        _of(m, leak, "puddle", phone=((6, 4), (12, 2)), watch=((12, 3),)),
    )
    return out + _more_lights(m, room, {_id(lamp)})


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


def _colored(tile: Tile, color: str | None) -> Tile:
    """The tile in a color of its own, to tell it from the one beside it."""
    return tile if color is None else {**tile, "color": color}


def _last_night(m: Maker, room: str | None = None) -> tuple[Row | None, str]:
    """What tells how somebody slept, and the look for it: a tracker that says
    the stages, or, where the Modern look is drawn, one that says only for how
    long. ``room`` leaves out what stands in another one."""
    found = [
        row for row in m.home.of("sensor")
        if (room is None or row["area_id"] in (room, None)) and not has_word(f"{name_text(row)} {row.get('device_name') or ''}", _BABIES)
    ]
    stages = _first(row for row in found if face_fits("nightdive", row))
    if stages is not None or not m.subjects:
        return stages, "nightdive"
    hours = [
        row for row in found
        if face_fits("sleepnight", row) and row["attributes"].get("unit_of_measurement") in _HOURS and not has_word(name_text(row), _PART_OF_A_NIGHT)
    ]
    return _first(hours), "sleepnight"


def _bedroom(m: Maker, pick: str | None) -> list[Band]:
    """The clock with the way to the morning in it, a sound to sleep to, then
    the lamp, the shade, how warm it is, and the bed."""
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
    alarm = _alarm_time(home, room)
    out = _clock(m, alarm)
    if not m.subjects:
        # The older clock tells only the time.
        out += _rows(m, _of(m, alarm, "wakeup", in_room=False))
    sound = _speaks(home, room, 512) or _first(
        row for row in home.of("select", "input_select", area=room) if face_fits("sleepsounds", row)
    )
    if sound is not None:
        out += _rows(m, _of(m, sound, "sleepsounds", phone=((12, 5),), watch=((12, 7),)))
    else:
        out += _rows(m, _of(m, _music(m, room), "player"))
    shades = home.shades(room)[:2]
    covers = [_of(m, row, _shade_look(row, "shade"), phone=((6, 4), (6, 5)), watch=((6, 6),)) for row in shades]
    warm = _first(home.of("climate", area=room)) or _first(row for row in home.temperatures() if row["area_id"] == room)
    look = "climate" if warm is not None and domain_of(warm["id"]) == "climate" else "sensor"
    dial = _of(m, warm, look, phone=((6, 5), (6, 4)), watch=((6, 6), (6, 5)))
    lamps = [_lamp(m, row, "light", phone=((6, 4), (12, 2)), watch=((6, 5), (12, 3))) for row in beside]
    if len(lamps) == 1 and len(covers) != 1:
        # One lamp, and what it is warm by.
        out += _rows(m, lamps[0], dial)
        dial = None
    else:
        out += _rows(m, *lamps)
    out += _rows(m, *covers, dial) if len(covers) == 1 else _rows(m, *covers) + _rows(m, dial)
    if halves is not None:
        sides = [_bed_side(m, row, side) for row, side in zip(halves, ("Bed, Left", "Bed, Right"), strict=True)]
        out += _rows(m, *sides)
    if m.phone:
        night, look = _last_night(m, room)
        out += _rows(m, _of(m, night, look, phone=((12, 4),), label="Last Night", in_room=False))
        out += _rows(m, _good_night(m))
    return out + _more_lights(m, room, {row["id"] for row in beside})


def _clock(m: Maker, alarm: Row | None = None) -> list[Band]:
    """The large clock, with the alarm in it where there is one."""
    roles = {"alarm": alarm["id"]} if alarm is not None else None
    return _rows(
        m, _free(m, "flipclock", lambda: m.free("flipclock", "Clock", roles, held=("alarm",)), ((12, 7), (12, 5)), ((12, 8), (12, 6)))
    )


def _bed_side(m: Maker, row: Row, label: str) -> _Thing | None:
    """How warm one side of the bed is, as what it is."""
    return _of(m, row, "climate", "number", "select", phone=((6, 5), (12, 2)), watch=((12, 3), (6, 5)), label=label, in_room=False)


def _good_night(m: Maker) -> _Thing | None:
    tile = m.night_routine()
    return _whole(m, tile, (12, 2))


def _living(m: Maker, pick: str | None) -> list[Band]:
    """The whole room on top, how warm it is and how light, then the lamps, what plays, the fire,
    the shade and the heat."""
    home = m.home
    room = _pick(m, "living", pick)
    if room is None:
        return []
    scenes = [row["id"] for row in _safe_scenes(home, room)][:MAX_CARDS]
    if len(home.lights(room)) >= 2:
        # Its scenes are on it: a slide goes from one to the next.
        out = _rows(m, big_room(m, room))
    elif scenes:
        # A room with one lamp is that lamp.
        out = wide(
            m.free("cardhand", "Tonight", {"scenes": scenes}, {"area": room}, held=("scenes",), places=home.places(area=room)),
            7 if m.phone else 8,
        )
    else:
        out = []
    out += _lamps_dots(m, room)
    out += _rows(m, _of(m, _music(m, room), "coverframe", "player", phone=((12, 3),), watch=((12, 4),)))
    fires = _by_name([*home.of("switch", "input_boolean", area=room), *home.lights(room)], _FIRE)
    shade = _first(home.shades(room, classes=frozenset({"blind", "curtain", "shade", "shutter"})))
    warm = _first(home.of("climate", area=room)) or _first(home.climates())
    things = [
        _of(m, _first(row for row in fires if face_fits("brickfire", row)), "toggle", "light", phone=((12, 2), (6, 3)), watch=((12, 3),)),
        _of(m, shade, _shade_look(shade), phone=((6, 5),), watch=((6, 6),)) if shade is not None else None,
        _of(m, warm, "climate", phone=((6, 5),), watch=((6, 6),), in_room=warm is not None and warm["area_id"] == room),
    ]
    return out + _rows(m, things[0]) + _rows(m, *things[1:]) + _more_lights(m, room, {row["id"] for row in fires}, 2)


def _laundry(m: Maker, pick: str | None) -> list[Band]:
    """How far the wash is, and whether it is a good time for the next one."""
    home = m.home
    machines = home.appliances("washer", "dryer")
    room = pick or next(iter(_laundries(home)), None)
    here = [one for one in machines if one["row"]["area_id"] == room] or machines
    if not here:
        return []
    first, *more = [m.appliance(one) for one in here[:3]]
    out = _rows(m, _whole(m, first, *(((12, 8), (12, 4)) if m.phone else ((12, 9), (12, 6)))))
    out += [band for tile in more for band in wide(tile, 4 if m.phone else 6)]
    price = home.found("yesno", "price")
    sunny = "solar" in home.sources and home.found("yesno", "grid")
    ask = "Run the dryer?" if any(one["type"] == "dryer" for one in here) else "Run the washer?"
    options = {"ask": ask, **({} if price else {"means": "sun"})}
    leaks = [*home.of("binary_sensor", classes={"moisture"}, area=room)] if room is not None else []
    leaks += [row for row in _by_name(home.leaks(), _LAUNDRY) if row not in leaks]
    iron = _first(_switched(home, ("iron", "ironing", "steam iron")))
    good = _free(m, "yesno", lambda: m.free("yesno", "Good Time?", options=options), ((6, 5),), ((6, 6),)) if price or sunny else None
    hot = _of(m, iron, "onfor", phone=((6, 5), (12, 3)), watch=((6, 6), (12, 4)), in_room=False)
    out += _rows(m, good, hot)
    # The water main is not here: a tap beside the washer would shut it.
    out += _rows(m, _of(m, _first(leaks), "puddle", phone=((12, 2),), watch=((12, 3),), in_room=False))
    lights = home.lights(room) if room is not None else []
    return out + spread(m.lights(lights[: 4 if m.phone else 1]), {1: _low(m), 2: 3})


def _harmless(home: Home, row: Row) -> bool:
    """A switch of the garage that is no relay of its door: it says what it is
    for, and beside the room's own name nothing of a door."""
    room = set(plain_words(home.area_names.get(row["area_id"] or "", "")).split())
    name = " ".join(word for word in plain_words(name_text(row)).split() if word not in room)
    return has_word(name, _LEVERS) and not has_word(name, (*_HOT, *_KEEPS_ON)) and not opens({"id": "", "name": name})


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
    levers = [*home.of("fan", area=room), *(row for row in switches if row is not knife)] if room is not None else []
    levers = [row for row in [knife, *levers] if row is not None and face_fits("toggle", row)][:MAX_LEVERS]
    gas = [
        row
        for row in [
            *home.of("binary_sensor", classes={"carbon_monoxide", "gas"}), *home.of("sensor", classes={"carbon_monoxide"}),
        ]
        if row["area_id"] in (room, None)
    ]
    # A saw asks before it starts: a tap is too easy.
    out += spread(
        [
            {**m.entity("toggle", row, in_room=True), **({"requiresConfirmation": True} if has_word(name_text(row), _MACHINES) else {})}
            for row in levers
        ],
        {1: low, 2: 3 if m.phone else 4},
    )
    out += spread(m.lights(lights[: 4 if m.phone else 2]), {1: low, 2: 3 if m.phone else 5})
    out += wide(_dash(m), 6 if m.phone else 7)
    # Is the air all right? A number has its levels, and one that is not in
    # them, or an alarm that only says yes or no, the look made for it: each
    # turns red and says to go outside.
    for row in gas[: 2 if m.phone else 1]:
        if m.subjects and domain_of(row["id"]) == "sensor" and auto_choice("sensor", "type", row) == "co":
            out += _rows(m, _of(m, row, "sensor", phone=((12, 2),), watch=((12, 3),)))
        else:
            out += _rows(m, _of(m, row, "canary", phone=((12, 5),), watch=((12, 6),)))
    if m.phone:
        printer = _printer(m)
        cold = home.freezer()
        # The kitchen's has its own page.
        cold = cold if cold is not None and room is not None and cold["area_id"] == room else None
        out += _rows(
            m,
            _free(m, "printer", lambda: printer, ((6, 5), (12, 5))) if printer is not None else None,
            _of(m, cold, "sensor", phone=((6, 4), (12, 2))),
        )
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
    rings = [row for row in _by_name(home.of("button"), _RINGS) if row.get("device_id") in devices and not opens(row)]
    return [row["id"] for row in rows], [row["id"] for row in rings][:most]


def _hallway(m: Maker, pick: str | None) -> list[Band]:
    """Have I got everything? Then the sky, the door and the roads."""
    home, low = m.home, _low(m)
    room = _pick(m, "hallway", pick)
    if room is None:
        return []
    out: list[Band] = []
    things, rings = _carried(home, MAX_THINGS[m.kind])
    if things:
        roles = {"things": things, **({"ring": rings} if rings else {})}
        out += _rows(m, _free(m, "doorhooks", lambda: m.free("doorhooks", "By the Door", roles, held=tuple(roles)),
                              ((12, 6), (12, 5)), ((12, 8), (12, 6))))
    weather = m.weather()
    if weather is not None:
        out += _rows(m, _whole(m, weather, (12, 3) if out else (12, 8), (12, 6)))
    out += spread(m.locks(home.locks()[:1]), {1: low})
    lamp = home.main_light(room)
    drives = home.found("roadsign", "drives")
    if drives:
        out += _rows(m, _free(m, "roadsign", lambda: m.free("roadsign", "Drive Times"), ((12, 5),), ((12, 7),)))
    out += spread(m.lights([lamp] if lamp is not None else []), {1: low})
    out += _more_lights(m, room, {_id(lamp)}, 2)
    leave = m.routine(
        "leaving", "Leaving",
        {"lights": home.lights(), "tvs": home.tvs(), "heat": home.climates(), "locks": home.locks()},
    )
    return out + wide(leave, low)


# ── the pages of an evening ──────────────────────────────────────────────


def _movie(m: Maker, pick: str | None) -> list[Band]:
    """What is on, large, the button for the evening, and the remote with the
    lamps beside it."""
    home, low = m.home, _low(m)
    tv = home.by_id.get(pick or "") or _first(home.tvs())
    if tv is None:
        return []
    room = tv["area_id"]
    remote = home.tv_remote(tv)
    with_remote = {"remote": remote["id"]} if remote is not None else None
    out = _rows(m, _of(m, tv, "tv", phone=((12, 8), (12, 5)), watch=((12, 9), (12, 6)), label=tv["name"], roles=with_remote, in_room=False))
    out += wide(_movie_button(m, tv), 2 if m.phone else 3)
    keys = [row for row in home.of("button", "input_button", "script", "scene") if not opens(row)]
    snack = _first(_by_name(keys, ("snack", "snacks", "intermission", "popcorn", "movie break")))
    ways = [
        *_switched(home, ("doorbell quiet", "quiet doorbell", "mute doorbell", "silent doorbell", "doorbell silent", "quiet door")),
        *_switched(home, ("lights up", "after the movie", "after movie", "lights after movie", "credits")),
    ]
    ways = list({row["id"]: row for row in ways}.values())[: 2 if m.phone else 1]
    arrows = m.entity("keys", tv, "TV Arrows", with_remote) if home.has_keys(tv) else None
    lamps = home.lamps(room) if room is not None else []
    sound = _rows(m, _of(m, tv, "cinemaseats", phone=((12, 2),), watch=((12, 3),), label="Volume")) if _can(tv, 4) else []
    if arrows is not None and m.phone and lamps:
        near = m.lights(sorted(lamps[:2], key=lambda row: row["name"].casefold()))
        out.append([(6, [(arrows, 6)]), *((6 // len(near), [(tile, 6)]) for tile in near)])
        out += sound + _more_lights(m, room, {row["id"] for row in lamps[:2]}, 2)
    else:
        out += wide(arrows, 5 if m.phone else 8) + sound + _lamps_dots(m, room)
    shade = _first(row for row in home.shades(room) if is_routine_shade(row)) if room is not None else None
    warm = _first(home.of("climate", area=room)) if room is not None else None
    if m.phone:
        out += _rows(
            m,
            _of(m, shade, _shade_look(shade), phone=((6, 4), (6, 5))) if shade is not None else None,
            _of(m, warm, "climate", phone=((6, 5),)),
        )
    if snack is not None:
        out += wide(m.button(snack), low)
    return out + spread([m.entity("toggle", row) for row in ways], {1: low, 2: 3})


def _movie_button(m: Maker, tv: Row) -> Tile | None:
    """Movie Night: the TV that was picked, and the lamps and shades of its
    room, each by name."""
    home, room = m.home, tv["area_id"]
    return m.routine(
        "movie", "Movie Night",
        {
            "shades": [row for row in (home.shades(room) if room else []) if is_routine_shade(row)],
            "lights": home.lights(room) if room else [],
            "tvs": [tv],
        },
    )


def _dinner(m: Maker, _pick: Any) -> list[Band]:
    """What there is tonight, who will be there, and the kitchen's machines."""
    home, low = m.home, _low(m)
    if len(home.people()) < 2:
        return []
    rooms = [*home.rooms_of("dining"), *home.rooms_of("kitchen")]
    room = next((one for one in rooms if home.lights(one)), None)
    # The week's dinners are kept in the family book, or in a calendar of the
    # home. A helper that only says today's is a button, which does not even show
    # what it holds, so it is there only in a home without the book.
    menu = _first(home.found("fridgedoor", "dinner"))
    out: list[Band] = []
    said = menu is not None and domain_of(menu["id"]) != "calendar"
    if said and (home.book is None or not m.subjects):
        out = wide(m.button(menu, "Tonight"), low)
    elif m.subjects and (menu is not None or home.book is not None):
        roles = {"calendar": menu["id"]} if menu is not None and not said else None
        out = _rows(m, _free(m, "mealweek", lambda: m.free("mealweek", "Dinner", roles, held=("calendar",)), ((12, 8),), ((12, 12),)))
    out += _rows(m, _free(m, "homeline", lambda: m.free("homeline", "Dinner With"), ((12, 2),) if out else ((12, 3), (12, 2)),
                          ((12, 3),) if out else ((12, 4), (12, 3))))
    oven = _first(home.appliances("oven"))
    dish = _first(home.appliances("dish"))
    # Not the timer for the teeth or for the homework.
    cooks = [*_by_name(home.timers(), _COOKS), *(row for row in home.timers() if row["area_id"] in rooms)]
    out += _rows(m, _of(m, _first(cooks), "timer", phone=((12, 4),), watch=((12, 6),), in_room=False))
    out += _rows(m, *(_whole(m, m.appliance(one), *(((6, 5), (12, 4)) if m.phone else ((6, 5), (12, 3)))) for one in (oven, dish) if one))
    if room is not None:
        # A table in the kitchen has its lamps among the kitchen's.
        near = _by_name(home.lights(room), ("dining", "table", "chandelier", "pendant", "pendants"))
        if near and home.kind_of(room) != "dining":
            out += spread(m.lights(near[: 2 if m.phone else 1]), {1: low, 2: 3})
        else:
            out += _lamps_dots(m, room, f"{home.area_names[room]} Lights")
    speakers = [*(home.speaker(one) for one in rooms), home.speaker()]
    out += _rows(m, _of(m, _first(row for row in speakers if row is not None), "bigtitle", phone=((12, 3),), watch=((12, 4),),
                        label="Music", in_room=False))
    scenes = _safe_scenes(home, room, ("dinner", "supper", "dining")) if room is not None else []
    scenes = scenes or _safe_scenes(home, None, ("dinner", "supper", "dining"))
    if scenes:
        out += wide(m.free("scenes", "Scenes", {"scenes": [row["id"] for row in scenes[:4]]}, held=("scenes",)), low)
    wifi = _first(_switched(home, ("kids wifi", "kids wi fi", "kids internet", "kid wifi", "kids network")))
    return out + spread([m.entity("toggle", wifi)] if wifi is not None else [], {1: low})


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
    # Whose turn, and for how long; then a score for each, to tap up.
    turn = _timer(home, "turn", "game", "games", "hourglass", "round")
    out = _rows(m, _of(m, turn, "timer", phone=((12, 4),), watch=((12, 6),), in_room=False))
    names = _short_names([str(row["name"]) for row in home.people()[: 4 if m.phone else 2]])
    names = names if len(names) >= 2 else ["Player 1", "Player 2"]

    three = ((4, 4),) if len(names) == 3 else ((6, 5),)

    def score(name: str) -> _Thing:
        color = _PLAYERS[names.index(name) % len(_PLAYERS)]
        return _free(m, "handtally", lambda: _colored(m.free("handtally", name, options={"name": name, "every": "never"}), color),
                     three, ((6, 6), (6, 5)))

    most = 3 if len(names) == 3 else 2
    out += [band for at in range(0, len(names), most) for band in _rows(m, *(score(name) for name in names[at : at + most]))]
    out += _rows(m, _of(m, remote, "gamepad", phone=((12, 5),), watch=((12, 8),), in_room=False))
    scenes = [row["id"] for row in _safe_scenes(home, room)][:MAX_CARDS]
    if len(scenes) >= 2:
        out += wide(
            m.free("scenedice", "Scenes", {"scenes": scenes}, {"area": room}, held=("scenes",), places=home.places(area=room)),
            2 if m.phone else 3,
        )
    lamps = home.lamps(room)[: 2 if m.phone else 1] if room is not None else []
    out += spread(m.lights(lamps), {1: _low(m), 2: 3})
    # Who is at the door in the middle of a round.
    return out + spread(m.locks(home.locks()[:1]), {1: _low(m)})


def _focus(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    room = next(iter(_lit(home, *_OFFICE)), None)
    timer = _timer(home, *_WORKS)
    sign = _first(_switched(home, _QUIET))
    if timer is None and sign is None:
        return []
    out = _rows(m, _of(m, timer, "timer", phone=((12, 4),), watch=((12, 6),), in_room=False))
    # Whether anybody may come in, right under how long it is still.
    out += _rows(m, _of(m, sign, "litsign", phone=((12, 2),), watch=((12, 3),), in_room=False))
    tells = [
        row
        for row in _by_name(home.of("input_boolean", "switch", "automation"), _TELLS)
        if not opens(row) and row is not sign and home.meter(row) is None and not has_word(name_text(row), _HUSHES)
    ][: 4 if m.phone else 3]
    if tells:
        head = wide(m.head("May Interrupt You"), 1 if m.phone else 2)
        # The heading says what they are: "Doorbell Notifications" is "Doorbell".
        out += head + spread(
            [m.entity(first_face(row, subjects=False) or "toggle", row, _TELLS_END.sub("", home.label(row)) or None) for row in tells],
            {1: _low(m), 2: 3 if m.phone else 4},
        )
    lamp = _lamp(m, _first(home.lamps(room)) if room is not None else None, "light", phone=((12, 2),), watch=((12, 3),))
    out += _rows(m, lamp)
    sound = _speaks(home, room, 512) if room is not None else None
    if sound is not None:
        out += _rows(m, _of(m, sound, "sleepsounds", phone=((12, 5),), watch=((12, 7),)))
    elif room is not None:
        out += _rows(m, _of(m, _music(m, room), "player"))
    scenes = _safe_scenes(home, room, ("focus", "work", "read", "reading")) if room is not None else []
    if scenes:
        out += wide(m.free("scenes", "Scenes", {"scenes": [row["id"] for row in scenes[:4]]}, held=("scenes",)), _low(m))
    return out


def _workout(m: Maker, pick: str | None) -> list[Band]:
    """How long, which round, how cool is it: large numbers and few of them."""
    home = m.home
    room = _pick(m, "workout", pick)
    if room is None:
        return []
    timer = _timer(home, "workout", "interval", "exercise", "training", "gym", "fitness", "rest")
    out = _rows(m, _of(m, timer, "timer", phone=((12, 4),), watch=((12, 6),), in_room=False))

    def counted(name: str, of: int, color: str | None = None) -> _Thing:
        return _free(m, "handtally", lambda: _colored(m.free("handtally", name, options={"name": name, "of": of, "every": "day"}), color),
                     ((6, 5),), ((6, 6), (6, 5)))

    out += _rows(m, counted("Round", 8, "#E8743B"), counted("Water", 8))
    out += _rows(m, _of(m, _music(m, room), "bigtitle", phone=((12, 3),), watch=((12, 4),)))
    fan = _of(m, _first(home.of("fan", area=room)), "fanspeeds", "fan", phone=((6, 4), (12, 3)), watch=((12, 4),))
    warm = _of(m, _first(home.of("climate", area=room)), "climate", phone=((6, 5), (6, 4)), watch=((12, 3), (6, 5)))
    out += _rows(m, warm, fan)
    lamp = home.main_light(room)
    return out + _rows(m, _lamp(m, lamp, "light", phone=((12, 2),), watch=((12, 3),)))


def _holidays(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    scenes = [row for row in home.of("scene") if not opens(row) and not has_word(name_text(row), _AWAY)]
    room = next(iter(_of_kind(home, "living")), None)
    # Carols where everybody is, and nobody who sleeps is woken.
    awake = [row for row in home.speakers() if home.kind_of(row["area_id"]) not in ("bedroom", "bath")]
    speaker = (_speaks(home, room, 512) if room is not None else None) or _first(row for row in awake if _can(row, 512))
    any_player = _music(m, room) or _first(awake)
    if not scenes and any_player is None and not home.lights():
        return []
    christmas = {"name": "Christmas", "date": "2026-12-25", "yearly": True}
    until = _free(m, "horizondays", lambda: m.free("horizondays", "Christmas", options=christmas), ((12, 6),), ((6, 7), (12, 7)))
    box = _free(m, "packages", lambda: _packages(m)[0], ((6, 4),), ((6, 5),)) if _packages(m)[0] is not None else None
    out = _rows(m, until)
    lit = [
        row
        for row in _by_name(home.of("switch", "input_boolean", "light"), _FESTIVE)
        if (domain_of(row["id"]) == "light" or (has_word(name_text(row), _FESTIVE_SWITCH) and not has_word(name_text(row), _NO_LIGHT)))
        and not opens(row) and home.of(domain_of(row["id"]))
    ][:MAX_LEVERS]
    # Each light of the feast by its own name, to turn on with one tap.
    out += spread(
        [m.entity("light" if domain_of(row["id"]) == "light" else "toggle", row, in_room=False) for row in lit],
        {1: _low(m), 2: 3 if m.phone else 5},
    )
    fires = _by_name([*home.of("switch", "input_boolean"), *home.lights()], _FIRE)
    fire = _of(m, _first(row for row in fires if row not in lit), "toggle", "light", phone=((6, 4), (12, 2)), watch=((12, 3),),
               in_room=False)
    water = _first(row for row in _by_name(home.of("sensor"), ("tree", "christmas tree", "tree water")) if face_fits("hundreddots", row))
    dots = _of(m, water, "hundreddots", phone=((6, 4), (12, 2)), watch=((6, 5),), label="Tree Water", in_room=False)
    out += _rows(m, _of(m, speaker or any_player, "musicbox", phone=((12, 3),), watch=((12, 4),), label="Carols"))
    out += _rows(m, dots, box) + _rows(m, fire)
    if scenes:
        # Those of the feast, else the living room's, whose names are short there.
        ids = [row["id"] for row in scenes if has_word(name_text(row), _FESTIVE)]
        own = None if ids or room is None else m.scenes(room, home.area_names[room])
        ids = ids or [row["id"] for row in scenes]
        out += wide(own or m.free("scenes", "Scenes", {"scenes": ids[:3]}, held=("scenes",)), _low(m))
    return out


# ── the pages for one person ─────────────────────────────────────────────


def _nightstand(m: Maker, pick: str | None) -> list[Band]:
    """The time to read half asleep, the alarm in it, and a light for the
    way."""
    home = m.home
    room = _pick(m, "nightstand", pick)
    if room is None:
        return []
    out = _clock(m, _alarm_time(home, room))
    # The time to be woken at can be moved on its own tile.
    wake = _of(m, _alarm_time(home, room), "wakeup", phone=((6, 4),), watch=((6, 6), (6, 5)),
               in_room=False)
    guarded = any(home.found("allquiet", role) for role in ("doors", "windows", "motion", "smoke", "leaks"))
    quiet = None
    if guarded and m.phone:
        quiet = _free(m, "allquiet", lambda: m.free("allquiet", "The House"), ((6, 4), (12, 2)))
    lights = sorted(
        home.lights(room), key=lambda row: not has_word(name_text(row), ("bed", "bedside", "nightstand", "night", "lamp", "candle"))
    )
    lamp = _lamp(m, _first(lights), "light", phone=((6, 4), (12, 2)), watch=((6, 5), (6, 7), (12, 3)))
    warm = _of(m, _first(home.of("climate", area=room)), "climate", phone=((6, 5),), watch=((6, 6), (6, 5)))
    path = _path_light(home, room)
    way = _of(m, path, "onfor", phone=((12, 3),), watch=((12, 4),), label="Path to the Bathroom",
              options={"times": ["5 min=5", "10 min=10", "20 min=20", "1 hour=60"]})
    music = _of(m, _music(m, room), "player")
    if m.phone:
        return out + _rows(m, wake, quiet) + _rows(m, lamp, warm) + _rows(m, way) + _rows(m, music)
    return out + _rows(m, wake, lamp, warm) + _rows(m, way) + _rows(m, music)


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
    out = _clock(m)
    tv = _first(row for row in home.tvs() if row["area_id"] == room)
    lamp = home.main_light(room)
    others = [row for row in home.lamps(room) if row is not lamp][:2] if m.phone else []
    # One alone in its row is higher than on another page.
    out += spread(m.lights([row for row in (lamp, *others) if row is not None]), {1: 3 if m.phone else 4, 2: 4}, 2)
    out += _rows(m, _of(m, tv, "tv", phone=((12, 5),), watch=((12, 6),), label="TV"))
    warm = _first(home.of("climate", area=room)) or _first(home.climates())
    out += _rows(m, _of(m, warm, "warmwords", phone=((12, 5),), watch=((12, 7),), in_room=False))
    out += spread(m.locks(home.locks()[:1]), {1: 3 if m.phone else 4})
    calls = [row for row in _by_name(home.of("script", "scene", "input_button", "button"), _HELP) if not opens(row)]
    # A slide, so that nobody calls by leaning on it.
    return out + (wide(m.entity("helpcord", calls[0], "Call for Help"), 3 if m.phone else 4) if calls else [])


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
    """What is next, how the roads are, what falls from the sky, and the car
    warm before one sits in it."""
    home, low = m.home, _low(m)
    calendars = home.calendars()
    drives = home.found("roadsign", "drives")
    if not calendars and not drives and not home.found("stationboard", "departures"):
        return []
    out = _rows(m, _of(m, _first(calendars), "calendar", phone=((12, 8), (12, 5)), watch=((12, 8), (12, 6)), label="Next Up", in_room=False))
    out += wide(m.free("roadsign", "Drive Times") if drives else None, 5 if m.phone else 7)
    if not out:
        # Only the times of trains and buses: the board is all there is.
        out = wide(m.free("stationboard", "Next Up"), 6 if m.phone else 7)
    weather = m.weather()
    car = next((one for one in home.cars if one["cabin"] is not None and not one["fuel"]), None)
    cabin = _of(m, car["cabin"] if car else None, "frostglass", phone=((6, 4), (12, 2)), watch=((12, 6), (6, 6)), label="Car", in_room=False)
    sky = _whole(m, weather, *(((6, 4), (12, 3)) if m.phone else ((12, 3),)))
    out += _rows(m, sky, cabin) if m.phone else _rows(m, cabin) + _rows(m, sky)
    doors = home.gates("garage") or home.locks()[:1]
    out += spread(m.locks(doors[:1]), {1: low})
    return out + wide(m.house("leaving"), low)


def _storm(m: Maker, _pick: Any) -> list[Band]:
    """How bad it gets, what is warned of, the wind and the power, and what
    is still open."""
    home, low = m.home, _low(m)
    weather = m.weather()
    if weather is None:
        return []
    out = _rows(m, _whole(m, weather, *(((12, 9), (12, 8)) if m.phone else ((12, 8), (12, 6)))))
    # A warning in its own words, as Home Assistant has it.
    alerts = home.found("frontpage", "alerts")[: 2 if m.phone else 1]
    out += [band for row in alerts for band in wide(m.button(row), low)]
    battery = home.home_battery
    out += _rows(
        m,
        _of(m, home.weather(), "windsock", phone=((6, 4),), watch=((6, 5),), label="Wind", in_room=False),
        _of(m, battery, "sensor", phone=((6, 4),), watch=((6, 5),), label="Battery", in_room=False),
    )
    # What is still open or wet, each with its own name.
    return out + wide(m.still(storm=True), 4 if m.phone else 6)


def _sunpower(m: Maker, _pick: Any) -> list[Band]:
    """The sun of today and the battery in one picture, then the day and
    whether it is a good time to use power."""
    home = m.home
    if "solar" not in home.sources:
        return []
    battery = home.home_battery
    roles = {"battery": battery["id"]} if battery is not None else None
    out = _rows(m, _free(m, "suntree", lambda: m.free("suntree", "Sun Today", roles), ((12, 8), (12, 7)), ((12, 8), (12, 6))))
    today = _free(m, "daychart", lambda: m.free("daychart", "Used today"), ((6, 5),), ((12, 5),))
    ask = {"ask": "Run the washer?", **({} if home.found("yesno", "price") else {"means": "sun"})}
    good = None
    if home.found("yesno", "price") or home.found("yesno", "grid"):
        good = _free(m, "yesno", lambda: m.free("yesno", "Good Time?", options=ask), ((6, 5),), ((12, 3),))
    out += _rows(m, today, good)
    if m.phone:
        if not m.subjects:
            # The older look of the sun has no battery in it.
            out += _rows(m, _of(m, battery, "sensor", phone=((12, 2), (6, 4)), label="Home Battery", in_room=False))
        own = [row for row in _by_name(home.of("automation"), _SUNNY) if not opens(row)]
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
