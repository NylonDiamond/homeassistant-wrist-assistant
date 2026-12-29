"""Six more ready-made pages of live tiles, one for each of the newest subjects:
Game Day, Cookout, Chores, Health, New Baby and Home Lab (app repo
``docs/new-subjects-mocks-2026-12``: its ``pages`` are the target and
``spec/pages.md`` says what steps in when something is missing).

They keep the rules of ``live_pages.py`` and ``live_pages_looks.py``, and a few
of their own:

- **Chores, Health and New Baby** are about what this integration keeps itself
  (the family book), so a home can have them with nothing in it: their tiles
  then say "Add the first". They are only suggested high up when there is
  something for them (:func:`is_filled`);
- nothing here starts a **grill**, stops a **server**, or opens anything, though
  a gate or a shed may stand in the same garden;
- the number of a **tank** is only on Cookout when it is gas, and a **scale** only
  on Health when it is one for people;
- no name of a child, a baby or a person is written on a tile: what is kept is
  the id the book gave them.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Collection, Sequence
from typing import Any

from .live_home import Home, Row
from .live_page_maker import Band, Maker, wide
from .live_pages_looks import _by_name, _can, _first, _free, _lamps_dots, _of, _rows, _speaks, _stack, _Thing, _timer
from .live_pages_more import _finds, _low, _opens
from .live_tiles import face_fits, has_word, is_numeric, name_text

# At most this many of each on one page.
MAX_STRIP = 6
MAX_PROBES = 4
MAX_LINES = 4

# What Home Assistant says of a team it follows, and of nothing else.
_GAME = ("team_abbr", "opponent_abbr", "date")
_PARTY = ("snack", "snacks", "party", "game day", "gameday", "watch party")
_GRILLS = ("grill", "smoker", "bbq", "barbecue", "meat", "meater", "traeger", "weber")
_GAS = ("propane", "lpg", "gas bottle", "gas cylinder", "gas tank", "grill tank", "grill gas", "butane")
# Where people sit outside, the best guess first. Not where a car stands.
_SITS = ("patio", "deck", "terrace", "porch", "balcony", "backyard", "yard", "garden", "outside", "outdoor", "pool", "lawn")
_NO_SEAT = ("garage", "driveway", "carport")
# A weight that is no person's.
_NOT_A_PERSON = (
    "pet", "cat", "cats", "dog", "dogs", "litter", "feeder", "food", "tank", "propane", "gas", "lpg", "salt", "pellet", "pellets",
    "filament", "spool", "mail", "mailbox", "package", "bin", "keg", "coffee", "beans", "hive", "kitchen", "bed", "truck", "car",
)
# Where a baby sleeps; a child's room is only the next best guess.
_CRIB = ("nursery", "baby", "crib")
_NIGHT = ("night light", "nightlight", "night", "moon", "lamp", "crib")
_RACK = ("rack", "server", "servers", "homelab", "home lab", "lab", "nas", "ups", "proxmox", "synology", "unraid", "truenas")
_FEAST = ("holiday", "holidays", "birthday", "birthdays", "garbage", "waste", "trash", "bins", "recycling", "week numbers", "contacts")

SUBJECT_WHY = {
    "gameday": "No team to follow yet",
    "cookout": "No grill or meat thermometer yet",
    "chores": "The family book is not there yet",
    "health": "The family book is not there yet",
    "baby": "The family book is not there yet",
    "lab": "No server or ad blocker yet",
}


# ── what a home has ──────────────────────────────────────────────────────


def games(home: Home) -> list[Row]:
    """The teams the home follows: one that plays now first, then the one
    that plays next, then those that are done or have no game."""

    def key(row: Row) -> tuple[int, str]:
        rank = {"IN": 0, "PRE": 1}.get(row["state"], 2)
        return rank, str(row["attributes"].get("date") or "") if rank == 1 else ""

    return sorted((row for row in home.of("sensor") if all(name in row["attributes"] for name in _GAME)), key=key)


def _probes(home: Home) -> list[Row]:
    """The probes of one grill: the one with the most that have a reading,
    else the first. A smoker at work goes before a probe in its drawer."""
    rows = [row for row in home.found("grill", "probes") if row["attributes"].get("restored") is not True]
    grills: dict[Any, list[Row]] = {}
    for row in rows:
        grills.setdefault(row.get("device_id"), []).append(row)
    return max(grills.values(), key=lambda probes: sum(_reads(row) for row in probes), default=[])[:MAX_PROBES]


def _reads(row: Row) -> bool:
    try:
        return math.isfinite(float(row["state"]))
    except (TypeError, ValueError):
        return False


def _glucose(home: Home) -> Row | None:
    return _first(row for row in home.of("sensor") if face_fits("steadyriver", row))


def _scale(home: Home) -> Row | None:
    return _first(
        row
        for row in home.of("sensor", "input_number")
        if face_fits("stepscale", row)
        and not has_word(f"{name_text(row)} {row.get('device_name') or ''}", _NOT_A_PERSON)
    )


def _blocker(home: Home) -> Row | None:
    return _first(row for row in home.of("switch") if face_fits("mothlamp", row) and not _opens(row))


def _seat(home: Home, wanted: Callable[[str], Any]) -> str | None:
    """The place outside where people sit that has what is ``wanted``."""
    rooms = [
        room for room in home.rooms
        if home.is_outside(room) and not has_word(home.area_names[room], _NO_SEAT) and wanted(room)
    ]
    rank = {room: next((at for at, word in enumerate(_SITS) if has_word(home.area_names[room], (word,))), 99) for room in rooms}
    return min(rooms, key=lambda room: rank[room], default=None)


def _held(home: Home, what: str) -> list[str]:
    """The ids of the ``kids``, ``babies`` or ``medicines`` in the family book."""
    return list((home.book or {}).get(what) or ())


def is_filled(home: Home, page: str) -> bool:
    """Whether there is something for a page that any home can have, so that it
    is worth suggesting before others."""
    if home.book is None:
        return False
    if page == "chores":
        return bool(_held(home, "kids"))
    if page == "health":
        return bool(_held(home, "medicines")) or _glucose(home) is not None
    return page == "baby" and bool(_held(home, "babies"))


# ── the pages ────────────────────────────────────────────────────────────


def _gameday(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    teams = games(home)
    team = next((row for row in teams if row["id"] == pick), _first(teams))
    if team is None:
        return []
    out = _rows(m, _of(m, team, "stadiumboard", phone=((12, 6),), watch=((12, 8),), in_room=False))
    tv = _first(home.tvs())
    room = (tv["area_id"] if tv is not None else None) or next(iter(home.rooms_of("living")), None)
    screen = _of(m, tv, "tubetv", "tv", phone=((6, 6), (12, 6)), watch=((6, 7), (12, 7)), label="TV")
    colors = [row for row in home.lights(room) if face_fits("shelfstrip", row)][:MAX_STRIP] if room is not None else []
    strip = _of(
        m, _first(colors), "shelfstrip", phone=((6, 4), (12, 4)), watch=((12, 4),), label="Team Lights",
        roles={"lights": [row["id"] for row in colors]} if len(colors) > 1 else None,
    )
    # A home whose lamps have no colors has them as dots.
    dots = [] if colors else _lamps_dots(m, room)
    speaker = (_speaks(home, room) if room is not None else None) or (tv if tv is not None and _can(tv, 4) else None)
    sound = _rows(m, _of(m, speaker, "soundbar", phone=((12, 2),), watch=((12, 3),), label="Sound"))
    lists = _by_name(home.of("todo"), _PARTY)
    shopping = _of(
        m, _first(lists) or home.shopping(), "receiptlist", "todo", phone=((6, 10), (6, 7), (12, 10)), watch=((12, 11),), in_room=False,
    )
    several = len(home.people()) >= 2
    if not m.phone:
        house = _Thing(("littlehouse", "homeline"), lambda face: m.free(face, "Who Is Here"), ((6, 7),)) if several else None
        return out + _rows(m, screen, house) + sound + _rows(m, strip) + dots + _rows(m, shopping)
    # The low tiles are under the board: so an iPad has them in its first column,
    # and the TV, the lamps and the list fill the other.
    out += wide(m.free("homeline", "Who Is Here") if several else None, 2) + sound
    side = [one for one in (screen, strip) if one is not None]
    # The list is a narrow slip of paper, beside the TV with the lamps under it.
    high = 10 if len(side) == 2 else 7
    stack = _stack(m, side, 6, high) if shopping is not None and screen is not None else None
    if stack is not None and shopping is not None:
        out.append([(6, stack), (6, [(shopping.make(shopping.faces[0]), high)])])
    else:
        out += _rows(m, *side) + _rows(m, shopping)
    return out + dots


def _cookout(m: Maker, _pick: Any) -> list[Band]:
    """The grill, and what is around it. Nothing starts the grill, and no gate
    or shed is here, though they stand in the same garden."""
    home, low = m.home, _low(m)
    probes = _probes(home)
    if not probes:
        return []
    name = str(probes[0].get("device_name") or "")
    grill = m.free("grill", name if 0 < len(name) <= 20 else "Grill", {"probes": [row["id"] for row in probes]}, held=("probes",))
    out = wide(grill, 6 if m.phone else 7)
    timer = _timer(home, *_GRILLS) or _timer(home, "food", "cooking", "cook", "kitchen", "oven", "egg") or _first(home.timers())
    tanks = [row for row in home.of("sensor") if face_fits("realtank", row) and has_word(home.text(row), _GAS) and is_numeric(row)]
    # The percent before the pounds of the same bottle.
    tanks.sort(key=lambda row: row["attributes"].get("unit_of_measurement") != "%")
    out += _rows(
        m,
        _of(m, timer, "eggtimer", phone=((6, 6), (12, 6)), watch=((6, 7),), in_room=False),
        _of(m, _first(tanks), "realtank", phone=((6, 6), (12, 5)), watch=((6, 7),), label="Grill Gas"),
    )
    out += wide(m.weather(), 3)
    lit = _seat(home, home.lights)
    if lit is not None:
        out += _lamps_dots(m, lit, f"{home.area_names[lit]} Lights")
    loud = _seat(home, home.speaker)
    radio = _of(m, home.speaker(loud) if loud is not None else None, "tunerdial", "player", phone=((12, 4),), watch=((12, 5),))
    if radio is not None and radio.faces[0] == "player":
        return out + wide(radio.make("player"), low)
    return out + _rows(m, radio)


def _chores(m: Maker, _pick: Any) -> list[Band]:
    """A child reads this page too: no lock, no camera, no screen time."""
    home = m.home
    if home.book is None:
        return []
    kids = _held(home, "kids")
    # The list knows by itself what one child is; the chart is told.
    one = {"kid": kids[0]} if len(kids) == 1 else None
    chart = m.free("starchart", "Star Chart", options=one)
    jobs = m.free("chores", "Chores")
    if m.phone:
        stars, todo = wide(chart, 10 if one else 8), wide(jobs, 9 if one else 7)
    else:
        stars, todo = wide(chart, 12 if one else 9), wide(jobs, 13 if one else 8)
    # With nobody in it yet the list is first: it is where the first is added.
    out = stars + todo if m.phone and kids else todo + stars
    calendars = [row for row in home.calendars() if not has_word(name_text(row), _FEAST)]
    if len(calendars) >= 2:
        lines = {"calendars": [row["id"] for row in calendars[:MAX_LINES]]}
        return out + wide(m.free("familylines", "The Family's Day", lines, held=("calendars",)), 6 if m.phone else 7)
    return out + wide(m.entity("calendar", calendars[0]) if calendars else None, 4 if m.phone else 6)


def _health(m: Maker, _pick: Any) -> list[Band]:
    """Nothing here is an alarm."""
    home = m.home
    if home.book is None:
        return []
    river = _of(m, _glucose(home), "steadyriver", phone=((12, 6),), watch=((12, 8),), label="Blood Sugar", in_room=False)
    out = _rows(m, river)
    out += wide(m.free("medicines", "Medicines"), (6 if out else 7) if m.phone else 8)
    night = _first(row for row in home.of("sensor") if face_fits("nightdive", row))
    out += _rows(m, _of(m, night, "nightdive", phone=((12, 4),), watch=((12, 6),), label="Last Night", in_room=False))
    scale = _of(m, _scale(home), "stepscale", phone=((6, 3),), watch=((12, 4),), label="Weight", in_room=False)
    # A fan that cleans the air knows how clean it is.
    fans = [row for row in home.of("fan") if face_fits("hazeview", row)]
    air = _of(m, _first([*fans, *home.air()]), "hazeview", "sensor", phone=((6, 6), (12, 5)), watch=((12, 5),), in_room=False)
    if not m.phone:
        return out + _rows(m, scale) + _rows(m, air)
    water = _free(m, "handtally", lambda: m.free("handtally", "Glasses of Water", options={"name": "Glasses of water"}), ((6, 3),))
    stack = _stack(m, [scale, water], 6, 6) if scale is not None and air is not None else None
    if stack is not None and air is not None:
        return [*out, [(6, stack), (6, [(air.make(air.faces[0]), 6)])]]
    return out + _rows(m, water, scale or air)


def _baby(m: Maker, pick: str | None) -> list[Band]:
    """The log, and only what is in the baby's room."""
    home = m.home
    if home.book is None:
        return []
    babies = _held(home, "babies")
    # Of twins the first one's page; each tile can be set to the other.
    whose = {"baby": babies[0]} if len(babies) > 1 else None
    day, log = m.free("babyday", "The Day", options=whose), m.free("babylog", "Baby's Log", options=whose)
    room = pick or next(iter(home.rooms_for(*_CRIB)), None)
    camera = lamp = warm = None
    sounds: list[Band] = []
    if room is not None:
        cameras = [row for row in home.cameras() if row["area_id"] == room]
        if cameras:
            camera = _Thing(("camera",), lambda _face: m.camera(cameras) or {}, ((6, 4), (12, 5)) if m.phone else ((12, 6),))
        lights = sorted(home.lights(room), key=lambda row: (not has_word(name_text(row), _NIGHT), not face_fits("moonlamp", row)))
        # A short name: beside the camera there is room for one word.
        lamp = _of(m, _first(lights), "moonlamp", "light", phone=((6, 2), (6, 5), (12, 2)), watch=((6, 7), (12, 3)), label="Lamp")
        cat = _first([*home.of("climate", area=room), *home.of("sensor", classes={"temperature"}, area=room)])
        warm = _of(m, cat, "cozycat", phone=((6, 6), (6, 5)), watch=((6, 7),), label=home.area_names[room][:20])
        speaker = _speaks(home, room, 512)
        sounds = _rows(m, _of(m, speaker, "sleepsounds", phone=((12, 4),), watch=((12, 5),), label="Sleep Sounds"))
    if not m.phone:
        return [*wide(log, 10), *_rows(m, camera), *_rows(m, lamp, warm), *sounds, *wide(day, 12)]
    out = wide(day, 8) + wide(log, 4)
    side = [one for one in (camera, lamp) if one is not None]
    stack = _stack(m, side, 6, 6) if warm is not None and len(side) == 2 else None
    if stack is not None and warm is not None:
        out.append([(6, stack), (6, [(warm.make("cozycat"), 6)])])
    elif camera is not None and warm is None:
        out += _rows(m, camera) + _rows(m, lamp)
    else:
        out += _rows(m, *side, warm)
    return out + sounds


def _lab(m: Maker, _pick: Any) -> list[Band]:
    """What the servers do. Nothing here stops one of them."""
    home = m.home
    servers = _finds(m, "serverrack", "Servers", "servers")
    blocker = _blocker(home)
    if servers is None and blocker is None:
        return []
    out = wide(servers, 5 if m.phone else 6)
    meters = [row for row in home.of("sensor", classes={"power"}) if has_word(home.text(row), _RACK) and is_numeric(row)]
    # The rack's plug before that of one server in it.
    meters.sort(key=lambda row: not has_word(home.text(row), ("rack",)))
    rack = _rows(
        m, _of(m, _first(meters), "glowtubes", phone=((12, 4),), watch=((12, 5),), label="Rack Power", options={"line": "now"})
    )
    internet = _finds(m, "internet", "Internet", "down", "up", "online")
    net = _free(m, "internet", lambda: internet, ((6, 6),), ((6, 7),)) if internet is not None else None
    moth = _of(m, blocker, "mothlamp", phone=((6, 6), (12, 6)), watch=((6, 7), (12, 7)), in_room=False)
    if servers is None:
        # The lamp is the first thing then.
        out += _rows(m, moth) + rack + _rows(m, net)
    else:
        out += rack + _rows(m, net, moth)
    out += wide(_finds(m, "updates", "Updates", "updates"), _low(m))
    ink = _first(row for row in home.of("sensor") if face_fits("inkbottles", row))
    name = str(ink.get("device_name") or "") if ink is not None else ""
    return out + _rows(
        m, _of(m, ink, "inkbottles", phone=((12, 5),), watch=((12, 7),), label=name if 0 < len(name) <= 24 else "Printer Ink"),
    )


SUBJECT_LAYOUTS: dict[str, Callable[[Maker, str | None], list[Band]]] = {
    "gameday": _gameday,
    "cookout": _cookout,
    "chores": _chores,
    "health": _health,
    "baby": _baby,
    "lab": _lab,
}


def subject_asks(home: Home, page: str) -> tuple[str, str, str, list[dict[str, str]]] | None:
    """What ``live_pages.page_asks`` asks for one of these pages: whose game,
    or which room is the baby's."""
    if page == "gameday":
        return "team", "Which team", "entity_ids", [{"id": row["id"], "name": row["name"]} for row in games(home)]
    if page == "baby":
        rooms = home.rooms_for(*_CRIB)
        return "room", "Which room is the baby's", "area_id", [{"id": room, "name": home.area_names[room]} for room in rooms]
    return None


def in_order(rows: Sequence[dict[str, Any]], filled: Collection[str]) -> list[dict[str, Any]]:
    """The choices with those of the family book that have something in them
    right after the first page, Home; the others stay the last there are."""
    first = [row for row in rows if row["kind"] in filled]
    rest = [row for row in rows if row["kind"] not in filled]
    return [*rest[:1], *first, *rest[1:]]
