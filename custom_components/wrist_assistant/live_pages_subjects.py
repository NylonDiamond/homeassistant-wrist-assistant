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
- where a page names an older look, the tile has the Modern one in its place on
  every device that draws that (``Maker.modern``);
- no name of a child, a baby or a person is written on a tile: what is kept is
  the id the book gave them.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Collection, Sequence
from typing import Any

from .live_home import Home, Row, opens
from .live_page_maker import Band, Maker, wide
from .live_pages_looks import (
    _by_name,
    _can,
    _first,
    _lamps_dots,
    _last_night,
    _speaks,
    _timer,
)
from .live_pages_more import _finds, _low, _printer
from .live_rows import free as _free
from .live_rows import rows_of as _rows
from .live_rows import thing as _of
from .live_rows import whole as _whole
from .live_tiles import domain_of, face_fits, has_word, is_numeric, name_text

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
    return _first(row for row in home.of("switch") if face_fits("mothlamp", row) and not opens(row))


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
    out = _rows(m, _of(m, team, "stadiumboard", phone=((12, 9), (12, 8), (12, 5)), watch=((12, 9), (12, 7)), in_room=False))
    tv = _first(home.tvs())
    room = (tv["area_id"] if tv is not None else None) or next(iter(home.rooms_of("living")), None)
    screen = _of(m, tv, "tubetv", "tv", phone=((12, 5),), watch=((12, 6),), label="TV")
    colors = [row for row in home.lights(room) if face_fits("shelfstrip", row)][:MAX_STRIP] if room is not None else []
    # One strip in the team's color; more lamps than one are dots.
    strip = _of(m, colors[0], "shelfstrip", phone=((12, 4),), watch=((12, 5),), label="Team Lights") if len(colors) == 1 else None
    dots = [] if strip is not None else _lamps_dots(m, room)
    speaker = (_speaks(home, room) if room is not None else None) or (tv if tv is not None and _can(tv, 4) else None)
    sound = _rows(m, _of(m, speaker, "soundbar", phone=((12, 2),), watch=((12, 3),), label="Sound"))
    lists = _by_name(home.of("todo"), _PARTY)
    shopping = _of(m, _first(lists) or home.shopping(), "todo", phone=((12, 8),), watch=((12, 6),), in_room=False)
    house = m.free("homeline", "Who Is Here") if len(home.people()) >= 2 else None
    return [
        *out, *_rows(m, screen), *sound, *wide(house, _low(m)), *_rows(m, strip), *dots, *_rows(m, shopping),
    ]


def _cookout(m: Maker, _pick: Any) -> list[Band]:
    """The grill, and what is around it. Nothing starts the grill, and no gate
    or shed is here, though they stand in the same garden."""
    home = m.home
    probes = _probes(home)
    if not probes:
        return []
    name = str(probes[0].get("device_name") or "")
    grill = m.free("grill", name if 0 < len(name) <= 20 else "Grill", {"probes": [row["id"] for row in probes]}, held=("probes",))
    out = _rows(m, _whole(m, grill, *(((12, 9), (12, 8), (12, 6)) if m.phone else ((12, 9), (12, 7)))))
    timer = _timer(home, *_GRILLS) or _timer(home, "food", "cooking", "cook", "kitchen", "oven", "egg") or _first(home.timers())
    tanks = [row for row in home.of("sensor") if face_fits("realtank", row) and has_word(home.text(row), _GAS) and is_numeric(row)]
    # The percent before the pounds of the same bottle.
    tanks.sort(key=lambda row: row["attributes"].get("unit_of_measurement") != "%")
    out += _rows(
        m,
        _of(m, timer, "eggtimer", phone=((6, 6), (12, 4)), watch=((6, 5),), in_room=False),
        _of(m, _first(tanks), "realtank", phone=((6, 5), (12, 4)), watch=((6, 6),), label="Grill Gas"),
    )
    out += wide(m.weather(), 3)
    lit = _seat(home, home.lights)
    if lit is not None:
        out += _lamps_dots(m, lit, f"{home.area_names[lit]} Lights")
    loud = _seat(home, home.speaker)
    radio = _of(m, home.speaker(loud) if loud is not None else None, "tunerdial", "player", phone=((12, 3),), watch=((12, 4),))
    return out + _rows(m, radio)


def _chores(m: Maker, _pick: Any) -> list[Band]:
    """A child reads this page too: no lock, no camera, no screen time."""
    home = m.home
    if home.book is None:
        return []
    # The list shows an only child large by itself, and a second one later.
    one = len(_held(home, "kids")) == 1
    high = (9 if one else 8) if m.phone else (13 if one else 8)
    out = wide(m.free("chores", "Chores"), high)
    calendars = [row for row in home.calendars() if not has_word(name_text(row), _FEAST)]
    if not calendars:
        return out
    lines = {"calendars": [row["id"] for row in calendars[1:MAX_LINES]]}
    days = m.entity("calendar", calendars[0], "The Family's Day" if len(calendars) > 1 else None, lines)
    return out + _rows(m, _whole(m, days, *(((12, 8), (12, 5)) if m.phone else ((12, 6),))))


def _health(m: Maker, _pick: Any) -> list[Band]:
    """Nothing here is an alarm."""
    home = m.home
    if home.book is None:
        return []
    out = _rows(m, _of(m, _glucose(home), "steadyriver", phone=((12, 8), (12, 6)), watch=((12, 10), (12, 7)), label="Blood Sugar", in_room=False))
    medicines = _rows(m, _whole(m, m.free("medicines", "Medicines"), (12, 7) if m.phone else (12, 8)))
    if not out and _held(home, "medicines"):
        # What to take next is what the page is about then.
        out, medicines = medicines, []
    asleep, look = _last_night(m)
    night = _of(m, asleep, look,
                phone=((12, 4),) if out else ((12, 7),), watch=((12, 5),) if out else ((12, 8),), label="Last Night", in_room=False)
    out += _rows(m, night) + medicines
    scale = _of(m, _scale(home), "stepscale", phone=((6, 4),), watch=((6, 5), (12, 3)), label="Weight", in_room=False)
    water = _free(m, "handtally", lambda: m.free("handtally", "Water", options={"name": "Glasses of water", "of": 8}),
                  ((6, 4), (6, 5), (12, 2)), ((6, 6), (12, 3)))
    # A fan that cleans the air knows how clean it is.
    fans = [row for row in home.of("fan") if face_fits("hazeview", row)]
    air = _of(m, _first([*fans, *home.air()]), "hazeview", "sensor", phone=((12, 2),), watch=((12, 3),), in_room=False)
    return out + _rows(m, scale, water) + _rows(m, air)


def _baby(m: Maker, pick: str | None) -> list[Band]:
    """The log, and only what is in the baby's room."""
    home = m.home
    if home.book is None:
        return []
    babies = _held(home, "babies")
    # Of twins the first one's page; each tile can be set to the other.
    whose = {"baby": babies[0]} if len(babies) > 1 else None
    log = m.free("babylog", "Baby's Log", options=whose)
    out = _rows(m, _whole(m, log, *(((12, 9), (12, 8), (12, 6)) if m.phone else ((12, 10),))))
    room = pick or next(iter(home.rooms_for(*_CRIB)), None)
    if room is None:
        return out
    out += wide(m.camera([row for row in home.cameras() if row["area_id"] == room]), 5 if m.phone else 6)
    lights = sorted(home.lights(room), key=lambda row: (not has_word(name_text(row), _NIGHT), not face_fits("moonlamp", row)))
    lamp = _of(m, _first(lights), "moonlamp", phone=((6, 4), (12, 2)), watch=((6, 5), (12, 3)), label="Night Light")
    speaker = _speaks(home, room, 512)
    sounds = _of(m, speaker, "sleepsounds", phone=((6, 4), (12, 5)), watch=((12, 4),), label="Sleep Sounds")
    warm = _first([*home.of("climate", area=room), *home.of("sensor", classes={"temperature"}, area=room)])
    look = "climate" if warm is not None and domain_of(warm["id"]) == "climate" else "sensor"
    heat = _of(m, warm, look, phone=((6, 4), (6, 5), (12, 2)), watch=((6, 5), (12, 3)), label=home.area_names[room][:20])
    if not m.phone:
        return out + _rows(m, lamp, heat) + _rows(m, sounds)
    door = _of(m, _first(home.of("binary_sensor", classes={"door", "opening"}, area=room)), "opening", phone=((6, 4),), label="Door")
    return out + _rows(m, lamp, sounds) + _rows(m, heat, door)


def _lab(m: Maker, _pick: Any) -> list[Band]:
    """What the servers do. Nothing here stops one of them."""
    home = m.home
    servers = _finds(m, "serverrack", "Servers", "servers")
    blocker = _blocker(home)
    if servers is None and blocker is None:
        return []
    tall = ((12, 8), (12, 5)) if m.phone else ((12, 7),)
    out = _rows(m, _whole(m, servers, *tall)) if servers is not None else []
    meters = [row for row in home.of("sensor", classes={"power"}) if has_word(home.text(row), _RACK) and is_numeric(row)]
    # The rack's plug before that of one server in it.
    meters.sort(key=lambda row: not has_word(home.text(row), ("rack",)))
    rack = _of(m, _first(meters), "glowtubes", phone=((6, 4), (12, 2)), watch=((12, 3),), label="Rack Power", in_room=False)
    internet = _finds(m, "internet", "Internet", "down", "up", "online")
    printer = _printer(m) if m.phone else None
    moth = _of(m, blocker, "mothlamp", phone=((6, 4), (12, 5)), watch=((6, 5), (12, 6)), in_room=False)
    if servers is None:
        # The ad blocker is the first thing then.
        moth = _of(m, blocker, "mothlamp", phone=((12, 5),), watch=((12, 6),), in_room=False)
        out += _rows(m, moth)
        moth = None
    net = _whole(m, internet, (6, 5) if m.phone else (6, 6))
    if m.phone:
        out += _rows(m, net, _whole(m, printer, (6, 5))) + _rows(m, moth, rack)
    else:
        out += _rows(m, net, moth) + _rows(m, rack)
    out += wide(_finds(m, "updates", "Updates", "updates"), _low(m))
    if m.phone:
        out += wide(_finds(m, "batteries", "Batteries", "batteries"), 4)
    ink = _first(row for row in home.of("sensor") if face_fits("inkbottles", row))
    name = str(ink.get("device_name") or "") if ink is not None else ""
    return out + _rows(
        m, _of(m, ink, "inkbottles", phone=((12, 5),), watch=((12, 6),), label=name if 0 < len(name) <= 24 else "Printer Ink"),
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
