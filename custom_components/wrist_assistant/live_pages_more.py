"""Ten more ready-made pages of live tiles: Right Now, Shades, Office, Nursery,
Guests, Vacation, Party, Pets, Pool and Garden, and Upkeep (app repo
``docs/more_tiles_plan_2026-12.md``; its mocks' ``tiles/9-pages.js`` is the
target). They keep the rules of ``live_pages.py``, and a few of their own:

- a device gets the look the mock gives it only when it can do it
  (:func:`face_fits`): a shade that cannot stop half way gets the buttons, a
  light without colors the levels or the plain light;
- **Right Now** stores on every tile the "Show only when" both apps already
  read (``showWhen``, or ``showWhenTemplate`` where one device's state does not
  say it), and ends with one quiet tile that is always there;
- **Office**, **Nursery** and **Guests** are of one room, which is asked. They
  hold no camera of another room, and Guests no camera, lock or alarm at all;
- what a tile finds by itself (batteries, updates, plants, trash days) is not
  written on it, so a new one shows without anybody changing the page;
- a counter and a date no entity holds are named by the tile itself.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Mapping, Sequence
from typing import Any

from .live_home import Home, Row
from .live_page_maker import Band, Maker, Tile, pair, spread, wide
from .live_rows import rows_of, thing, whole
from .live_tiles import (
    device_class,
    domain_of,
    face_fits,
    has_features,
    has_word,
    is_apart,
    is_numeric,
    name_text,
    not_words,
    plain_words,
    role_found,
)
from .ready_page import split_even

# At most this many of each on one page.
MAX_NOW = {"doors": 8, "openings": 8, "timers": 4, "machines": 4, "players": 3}
MAX_SHADES = {"iphone": 24, "watch": 7}
# How many windows a row of them shows; those behind them get tiles.
_ROW_SHOWS = 6

# Words that say what a room or a thing is for.
_OFFICE = ("office", "study", "desk", "workroom")
_BABY = ("nursery", "baby", "crib", "kid", "kids", "toddler")
_GUEST = ("guest", "guests", "spare")
_IN_A_CALL = ("call", "in a call", "meeting", "do not disturb", "busy", "on air")
_DOORBELL = ("doorbell", "visitor", "ring", "ringing", "button", "person")
_NOT_A_RING = ("motion", "package", "vehicle", "animal", "pet", "sound", "battery", "online", "charging", "privacy", "light")
# What says by itself that it is for somebody who sleeps; the other words are as
# good for a rain delay or a sound bar.
_SLEEP_SOUNDS = ("white noise", "lullaby", "sound machine", "music box")
_SOUNDS = ("rain", "waves", "ocean", "white noise", "noise", "sound", "sounds", "lullaby", "music box", "sound machine")
_PARCELS = ("package", "packages", "parcel", "parcels", "delivery", "deliveries", "delivered", "shipment", "shipments")
_POOL = ("pool", "spa", "hot tub", "jacuzzi", "whirlpool")
_PUMPS = ("pump", "jet", "jets", "bubbles", "blower")
# What the pump of a pool is called when it does not say pool.
_FILTERS = ("filter pump", "circulation")
_PET = (
    "pet", "pets", "cat", "cats", "dog", "dogs", "puppy", "kitten", "aquarium", "terrarium", "vivarium", "fish",
    "fish tank", "litter", "chicken", "coop", "hamster", "rabbit", "turtle", "reptile", "kennel",
)
_FLAP = ("flap", "pet door", "cat door", "dog door")
_WARM_LAMP = ("heat lamp", "basking", "uvb", "heat mat", "aquarium light", "terrarium light", "tank light")
_LIVED_IN = (("lived in", "presence simulation", "simulate presence"), ("vacation",), ("away",))
_RESTART = ("restart", "reboot", "power cycle")
_ROUTER = ("router", "gateway", "modem", "fritz", "access point", "wifi", "wi fi", "internet")
# Whatever has one of these in its name is never run by one touch: a door, a
# gate, a garage, to unlock and to open, also as an entity id spells them.
_OPENS = (
    "unlock", "open", "garage", "gate", "door", "lock", "disarm", "alarm",
    # German
    "tür", "tuer", "türen", "tueren", "haustur", "garagentur", "tor", "tore", "garagen", "öffnen", "oeffnen", "offnen",
    "aufschließen", "aufschliessen", "aufsperren", "entriegeln", "entsperren",
    # French
    "porte", "portes", "portail", "portillon", "ouvrir", "ouvre", "ouverture", "déverrouiller", "deverrouiller",
    "déverrouillage", "deverrouillage",
    # Spanish
    "puerta", "puertas", "portón", "porton", "verja", "garaje", "cochera", "abrir", "abre", "desbloquear",
    # Italian
    "porta", "portone", "cancello", "cancelletto", "aprire", "apri", "apertura", "sbloccare", "sblocca",
    # Dutch
    "deur", "deuren", "poort", "poorten", "hek", "openen", "ontgrendelen", "ontgrendel",
    # Portuguese
    "portas", "portão", "portao", "garagem", "destrancar",
    # Swedish, Danish and Norwegian
    "dörr", "dörren", "dorr", "dør", "døren", "dor", "port", "porten", "garageport", "garasjeport", "grind", "grinden",
    "låge", "garasje", "öppna", "oppna", "åbn", "åbne", "abne", "åpne", "apne", "lås upp", "las upp", "lås op", "las op",
    "lås opp", "las opp",
    # Polish
    "drzwi", "brama", "bramę", "brame", "bramka", "furtka", "garaż", "garaz", "otwórz", "otworz", "otwieranie", "otwarcie",
    "odblokuj",
)
# A word of German, Dutch, Swedish, Danish or Norwegian that ends in a door or
# a gate: Garagentor, Haustür, Tuinpoort, Ytterdörr, and what opens one. Not a
# motor, a monitor, a ventilator, a projector, an office (kontor) or big (stor).
_OPENS_AT_THE_END = re.compile(
    r"(?:tür|tuer|deur|poort|dörr|dør|öffner|oeffner|opener"
    r"|(?<!mo)(?<!ro)(?<!kon)(?<![aiuc])(?<![aeiou]k)(?<! s)tor) "
)

# The states of a machine that does nothing now, in the words the makers use
# (the app's own list, ``LiveApplianceModel``).
_AT_REST = (
    "off", "idle", "standby", "ready", "none", "inactive", "stop", "stopped", "not", "initial", "unknown", "unavailable",
    "nothing", "no", "0", "false", "done", "finished", "finish", "complete", "completed", "end", "ended", "aborted",
    "delay", "delayed", "delayedstart", "scheduled", "waiting", "reserved",
)

MORE_WHY = {
    "now": "No doors, timers, machines or speakers yet",
    "shades": "Fewer than two shades or curtains yet",
    "office": "No room with a light yet",
    "nursery": "No room with a light yet",
    "guests": "No room with a light yet",
    "away": "No locks or cameras yet",
    "party": "No speaker yet",
    "pets": "No feeder, flap or pet camera yet",
    "pool": "No pool, plants or sprinkler yet",
    "upkeep": "No batteries, updates or leak sensors yet",
}


# ── when a tile shows ────────────────────────────────────────────────────


def _when(tile: Tile, entity_id: str, compare: str, state: str) -> Tile:
    """The tile, shown only while this device is so: the "Show only when" a
    person can change in both apps."""
    return {**tile, "showWhen": {"entityId": entity_id, "comparisonOperator": compare, "state": state}}


def _while(tile: Tile, *tests: str) -> Tile:
    """The tile, shown only while one of these tests of a template is true."""
    return {**tile, "showWhenTemplate": "{{ " + " or ".join(tests) + " }}"}


def _while_it_runs(tile: Tile, machine: Mapping[str, Any], meter: Row | None) -> Tile:
    """A machine's tile, while it runs. Each maker has its own word for a
    step, so what is asked is that it is none of those for doing nothing."""
    row = machine["row"]
    entity_id, kind = row["id"], domain_of(row["id"])
    if kind == "binary_sensor":
        return _when(tile, entity_id, "eq", "on")
    if kind == "switch":
        if meter is None:
            return _when(tile, entity_id, "eq", "on")
        in_kw = str(meter["attributes"].get("unit_of_measurement")).casefold() == "kw"
        return _when(tile, meter["id"], "gt", "0.01" if in_kw else "10")
    if row["device_class"] == "duration":
        return _when(tile, entity_id, "gt", "0")
    if row["device_class"] == "timestamp":
        return _while(tile, f"as_timestamp(states('{entity_id}'), 0) > as_timestamp(now())")
    words = "|".join(_AT_REST)
    return _while(tile, f"states('{entity_id}') | lower is not search('(^|[ _-])({words})([ _-]|$)')")


def _while_there_are_any(tile: Tile, rows: Sequence[Row]) -> Tile:
    """The packages' tile, while one of its numbers is more than none or one
    of its sensors is on; always when one of them says it in words."""
    numbers = [row["id"] for row in rows if domain_of(row["id"]) == "sensor"]
    seen = [row["id"] for row in rows if domain_of(row["id"]) == "binary_sensor"]
    if any(not is_numeric(row) for row in rows if row["id"] in numbers):
        return tile
    if len(rows) == 1:
        return _when(tile, rows[0]["id"], *(("gt", "0") if numbers else ("eq", "on")))
    tests = [f"states('{one}') | float(0) > 0" for one in numbers] + [f"is_state('{one}', 'on')" for one in seen]
    return _while(tile, *tests)


def _while_it_is_near(tile: Tile, rows: Sequence[Row]) -> Tile:
    """The trash's tile, from noon of the day before until the day is over;
    always when a sensor says the day in words."""
    tests = []
    for row in rows:
        one = row["id"]
        if domain_of(one) == "calendar":
            tests.append(f"is_state('{one}', 'on')")
            tests.append(f"0 < as_timestamp(state_attr('{one}', 'start_time'), 0) - as_timestamp(now()) < 43200")
        elif row["device_class"] in ("date", "timestamp"):
            tests.append(f"-86400 < as_timestamp(states('{one}'), 0) - as_timestamp(now()) < 43200")
        elif is_numeric(row):
            tests.append(f"0 <= states('{one}') | float(99) <= 1")
        else:
            return tile
    return _while(tile, *tests)


def _trash_days(home: Home) -> list[Row]:
    """What says when the trash goes out. A number of anything but days says
    how full a bin is, and the tile does not read it either."""
    return [
        row
        for row in home.found("trashday", "days")
        if str(row["attributes"].get("unit_of_measurement") or "d").casefold() in ("d", "day", "days")
    ]


# ── tiles ────────────────────────────────────────────────────────────────


def _shade_look(row: Row, look: str | None = None) -> str:
    """The face of a cover: ``look`` where it fits a shade, else what the
    cover is, a shade, a curtain or an awning; and the tile that opens with a
    slide for one that never said what it is, which may be a gate."""
    if not row["device_class"]:
        return "lock"
    if row["device_class"] in ("curtain", "awning"):
        return row["device_class"]
    return look if look is not None and face_fits(look, row) else "shade"


def _light_look(row: Row) -> str:
    """The best of the wide light faces the lamp can do."""
    return next((face for face in ("lightcolors", "lightlevels") if face_fits(face, row)), "light")


def _light_high(m: Maker, face: str) -> int:
    return {"lightcolors": (4, 5), "lightlevels": (3, 5), "light": (2, 3)}[face][not m.phone]


def _wide_light(m: Maker, row: Row | None, *, face: str | None = None, in_room: bool = False) -> list[Band]:
    if row is None:
        return []
    face = face if face is not None and face_fits(face, row) else _light_look(row) if face is None else "light"
    return wide(m.entity(face, row, in_room=in_room), _light_high(m, face))


def _low(m: Maker) -> int:
    """The height of one line of a page."""
    return 2 if m.phone else 3


def _count(m: Maker, name: str, look: str, of: int) -> Tile:
    return m.free("count", name, options={"name": name, "look": look, "of": of})


def _until(m: Maker, name: str, *words: str) -> Tile:
    """The days until a date: a helper named so, else one the tile asks for."""
    row = m.home.date(*words)
    return m.entity("daysuntil", row) if row is not None else m.free("daysuntil", name, options={"name": name})


def _finds(m: Maker, face: str, label: str, *roles: str) -> Tile | None:
    """A tile that fills itself from the whole home, when there is something."""
    return m.free(face, label) if any(m.home.found(face, role) for role in roles) else None


def _opens(row: Row) -> bool:
    """Whether its name has to do with a door, a gate or an alarm."""
    text = name_text(row)
    return has_word(text, _OPENS) or _OPENS_AT_THE_END.search(plain_words(text)) is not None


def _is_desk(row: Row) -> bool:
    """A desk that goes up and down is a cover to Home Assistant."""
    return device_class(row) in ("", "damper") and has_word(name_text(row), ("desk", "standing desk"))


def _takes_a_temperature(row: Row) -> bool:
    return has_features(row, 1) or has_features(row, 2)


# ── the pages ────────────────────────────────────────────────────────────


def _now(m: Maker, _pick: Any) -> list[Band]:
    """Each thing is there only while something goes on with it, so the page
    has room for many. Those side by side close up when one of them goes."""
    home, low = m.home, _low(m)
    doors = [
        _when(tile, row["id"], "neq", "locked" if domain_of(row["id"]) == "lock" else "closed")
        for row in [*home.gates(), *home.locks()][: MAX_NOW["doors"]]
        for tile in m.locks([row])
    ]
    openings = [
        _when(m.entity("opening", row), row["id"], "eq", "on")
        for row in [*home.leaks(), *home.openings()][: MAX_NOW["openings"]]
    ]
    camera = _door_camera(m) if m.phone else None
    timers = [_when(m.entity("timer", row), row["id"], "neq", "idle") for row in home.timers()[: MAX_NOW["timers"]]]
    machines = [
        _while_it_runs(m.appliance(machine), machine, home.meter(machine["row"]))
        for machine in home.appliances("washer", "dryer", "dish", "oven")[: MAX_NOW["machines"]]
    ]
    players = [_when(m.player(row), row["id"], "eq", "playing") for row in home.speakers()[: MAX_NOW["players"]]]
    box, parcels = _packages(m)
    days = _trash_days(home)
    late = [
        *([_while_there_are_any(box, parcels)] if box is not None else []),
        *([_while_it_is_near(m.free("trashday", "Trash Day"), days)] if days else []),
    ]
    out = spread(doors, {1: low}) + spread(openings, {1: low}) + wide(camera, 6)
    # A timer needs a taller tile than the mock's beside another.
    out += spread([*timers, *machines], {1: 4, 2: 6} if m.phone else {1: 3, 2: 5})
    out += spread(players, {1: low}) + spread(late, {1: 5, 2: 5} if m.phone else {1: 6, 2: 6})
    return out + wide(m.house("check"), low) if out else []


def _packages(m: Maker) -> tuple[Tile | None, list[Row]]:
    """The packages' tile and all it counts. A number of today that is none of
    packages is no reason to show it, so its own lists are written then."""
    roles = {
        role: [row for row in m.home.found("packages", role) if has_word(m.home.text(row), _PARCELS)]
        for role in ("today", "coming", "door")
    }
    rows = {row["id"]: row for found in roles.values() for row in found}
    if not rows:
        return None, []
    lists = {role: [row["id"] for row in found] for role, found in roles.items()}
    return m.free("packages", "Packages", lists), list(rows.values())


def _door_camera(m: Maker) -> Tile | None:
    """The camera of a door while somebody is at it. One with nothing on it
    that says so is left out: it would be there all day."""
    home = m.home
    for camera in home.cameras():
        if not camera.get("device_id"):
            continue
        rings = [
            row
            for row in home.of("binary_sensor", classes={"", "occupancy", "sound", "running"})
            if row.get("device_id") == camera["device_id"]
            and has_word(name_text(row), _DOORBELL)
            and not has_word(name_text(row), _NOT_A_RING)
        ]
        # The button before a face the camera sees.
        rings.sort(key=lambda row: has_word(name_text(row), ("person",)))
        if rings:
            return _when(m.entity("camera", camera), rings[0]["id"], "eq", "on")
    return None


def _shades(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    every = [row for row in home.shades() if not _is_desk(row)]
    if not every:
        return []
    by_room: dict[str | None, list[Row]] = {}
    for row in every:
        by_room.setdefault(row["area_id"], []).append(row)
    # The room with the most windows is the row on top.
    rows = {area_id: home.found("shaderow", "shades", area_id) for area_id in by_room if area_id is not None}
    top = max(rows, key=lambda area_id: len(rows[area_id]), default=None)
    out: list[Band] = []
    on_top: set[str] = set()
    if top is not None and len(rows[top]) >= 2:
        out += wide(m.free("shaderow", home.area_names[top], options={"area": top}), 5 if m.phone else 6)
        on_top = {row["id"] for row in rows[top][:_ROW_SHOWS]}
    left = [row for row in every if row["id"] not in on_top]
    awnings = [row for row in left if row["device_class"] == "awning"]
    left = [row for row in left if row["device_class"] != "awning"]
    if not m.phone:
        # One that never said what it is comes after those that are shades.
        left = [*sorted(left, key=lambda row: not row["device_class"]), *awnings][: MAX_SHADES["watch"]]
        first, rest = left[:1], left[1:]
        out += spread([m.entity(_shade_look(row, "shadebuttons"), row) for row in first], {1: 5})
        for count, some in _in_rows(rest, 2):
            # A tile alone in its row is as wide as the page and low.
            look = "shadeslider" if count == 2 else "shadebuttons"
            faces = [_shade_look(row, None if row["device_class"] in ("curtain", "awning") else look) for row in some]
            out += spread([m.entity(face, row) for face, row in zip(faces, some, strict=True)], {1: 3, 2: 6})
        return out

    groups: list[tuple[str, list[Row]]] = []
    single: list[Row] = []
    for area_id in [*home.rooms, None]:
        here = [row for row in left if row["area_id"] == area_id]
        if area_id is not None and len(here) >= 2:
            groups.append((home.area_names[area_id], here))
        else:
            single += here
    if single:
        groups.append(("Everywhere else" if out or groups else "Shades", single))
    room = MAX_SHADES["iphone"]
    for name, here in groups:
        shown = here[:room]
        room -= len(shown)
        if not shown:
            break
        if out or len(groups) > 1:
            out += wide(m.head(name, here), 1)
        in_room = here is not single
        # Three across are all sliders; a curtain needs half the width.
        plain = all(_shade_look(row, "shadeslider") == "shadeslider" for row in shown)
        for count, some in _in_rows(shown, 3 if plain and len(shown) not in (2, 4) else 2):
            look = "shadeslider" if count == 3 else None
            tiles = [m.entity(_shade_look(row, look), row, in_room=in_room) for row in some]
            out += spread(tiles, {1: 2, 2: 5, 3: 6})
    below = [m.entity("awning", row) for row in awnings[:3]]
    if "sun.sun" in home.state_ids:
        below.append(m.free("sunpath", "Sun"))
    return out + spread(below, {1: 4, 2: 4})


def _in_rows(rows: Sequence[Row], most: int) -> list[tuple[int, list[Row]]]:
    """The rows as :func:`spread` will put them, each with how many share it,
    for a look that depends on it."""
    out, at = [], 0
    for count in split_even(len(rows), most):
        out.append((count, list(rows[at : at + count])))
        at += count
    return out


def _office(m: Maker, pick: str | None) -> list[Band]:
    home = m.home
    room = pick or next((one for one in home.rooms_for(*_OFFICE) if home.lights(one)), None)
    if room is None:
        return []
    calendars = sorted(home.calendars(), key=lambda row: not has_word(name_text(row), ("work", "office")))
    calendar = m.entity("calendar", calendars[0]) if calendars else None
    lights = home.lights(room)
    lights = sorted(lights, key=lambda row: (not has_word(name_text(row), ("desk",)), not face_fits("dimmer", row)))
    warm = next(iter(home.of("climate", area=room)), None)
    shade = next((row for row in home.shades(room) if not _is_desk(row)), None)
    # The light, the heat and the window side by side.
    several = sum(one is not None for one in (*lights[:1], warm, shade)) > 1
    phone, watch = (((4, 6), (6, 4), (6, 5)), ((6, 7), (6, 6))) if several else (((12, 2),), ((12, 3),))
    three = [
        thing(m, lights[0] if lights else None, "light", phone=phone, watch=watch),
        thing(m, warm, *(("heatsteps",) if warm is not None and _takes_a_temperature(warm) else ()), "climate", phone=phone, watch=watch),
        thing(m, shade, _shade_look(shade, "shadeslider"), _shade_look(shade), phone=phone, watch=watch) if shade is not None else None,
    ]
    beside = rows_of(m, *(three if m.phone else [one for one in three if one is not None][:2]))
    desk = next(iter(home.of("number", "input_number", area=room)), None)
    named = [row for row in home.of("number", "input_number") if has_word(name_text(row), ("desk", "standing desk"))]
    desk = next((row for row in named if row["area_id"] in (room, None)), None)
    if desk is not None:
        table = m.entity("number", desk, in_room=True)
    else:
        desk = next((row for row in home.of("cover", area=room) if _is_desk(row)), None)
        table = m.button(desk, in_room=True) if desk is not None else None
    calls = [
        row
        for row in home.of("input_boolean", "switch")
        if has_word(name_text(row), _IN_A_CALL) and row["area_id"] in (room, None)
    ]
    # Not the relay of a gate: one touch would open it.
    others = [row for row in home.of("switch", "input_boolean", area=room) if not _opens(row)]
    switches = [*calls, *(row for row in others if row not in calls)]
    toggles = [m.entity("toggle", row, in_room=True) for row in switches[: 4 if m.phone else 1]]
    if not m.phone:
        return [*spread(toggles, {1: 3}), *beside, *wide(table, 3), *wide(calendar, 5)]
    air = next((row for row in home.air() if row["area_id"] == room), None)
    air = air or next((row for row in home.temperatures() if row["area_id"] == room and domain_of(row["id"]) == "sensor"), None)
    return [
        *wide(calendar, 4),
        *beside,
        *spread(m.lights(lights[1:5]), {1: 2, 2: 3}),
        *wide(table, 2),
        *spread(toggles, {1: 2, 2: 3}),
        *wide(m.entity("sensor", air, in_room=True) if air is not None else None, 4),
        *wide(m.player(home.speaker(room), in_room=True), 2),
    ]


def _nursery(m: Maker, pick: str | None) -> list[Band]:
    home, low = m.home, _low(m)
    rooms = home.rooms_for(*_BABY)
    room = pick or next(iter(rooms), None)
    if room is None:
        return []
    # A monitor nobody put in a room is this one's when it is named for it.
    roles: dict[str, str] = {}
    placed = {role: home.found("nursery", role, room) for role in ("sound", "camera", "asleep", "motion")}
    if room == rooms[0]:
        loose = [row for row in home.rows if row["area_id"] is None and has_word(home.text(row), _BABY)]
        for role in ("sound", "camera", "asleep"):
            ids = [] if placed[role] else role_found("nursery", role, {"area": loose})
            if ids:
                roles[role] = ids[0]
    baby = None
    if any(placed.values()) or roles:
        baby = m.free(
            "nursery", home.area_names[room], roles, {"area": room}, held=tuple(roles), places=home.places(area=room)
        )
    lights = sorted(
        home.lights(room),
        key=lambda row: (not has_word(name_text(row), ("night light", "nightlight", "night")), not face_fits("lightcolors", row)),
    )
    keys = [
        row
        for row in home.of("scene", "script", "button", "input_button", "switch", "input_boolean", "media_player")
        if not _opens(row)
        and (
            (row["area_id"] == room and (domain_of(row["id"]) in ("scene", "script") or has_word(name_text(row), _SOUNDS)))
            # In no room it has to say that it is for a baby or for sleep.
            or (row["area_id"] is None and has_word(name_text(row), _SOUNDS if has_word(home.text(row), _BABY) else _SLEEP_SOUNDS))
        )
    ]
    keys.sort(key=lambda row: not has_word(name_text(row), _SOUNDS))
    # What stops them is the last of the four.
    stops = [row for row in keys if has_word(name_text(row), ("stop", "off", "quiet"))]
    keys = [*[row for row in keys if row not in stops][: 4 - len(stops[:1])], *stops[:1]]
    label = "Sounds" if keys and has_word(name_text(keys[0]), _SOUNDS) else "Scenes"
    pad = m.free("fourkeys", label, {"keys": [row["id"] for row in keys]}, held=("keys",)) if keys else None
    bottles = _count(m, "Bottles", "drop", 8)
    shades = [m.entity(_shade_look(row, "shadebuttons"), row, in_room=True) for row in home.shades(room)[:3]]
    warm = next((row for row in home.temperatures() if row["area_id"] == room and domain_of(row["id"]) == "sensor"), None)
    out = wide(baby, 6) + _wide_light(m, lights[0] if lights else None, in_room=True)
    if m.phone:
        out += pair(pad, bottles, 5, 4, 4)
        warm_tile = [m.entity("sensor", warm, in_room=True)] if warm is not None else []
        out += spread([*shades[:1], *warm_tile, *shades[1:]], {1: 2, 2: 4})
        return out + spread(m.lights(lights[1:5]), {1: 2, 2: 3})
    return out + pair(pad, bottles, 6, 6, 6) + spread(shades[:2], {1: low})


def _guests(m: Maker, pick: str | None) -> list[Band]:
    """Nothing here opens the house or looks into it: no lock, no alarm, no
    camera, and no cover that does not say it is a shade."""
    home, low = m.home, _low(m)
    room = pick or next(iter(home.rooms_for(*_GUEST)), None)
    if room is None:
        return []
    lights = home.lights(room)
    lights = sorted(lights, key=lambda row: (not face_fits("lightlevels", row), row is not home.main_light(room)))
    warm = next(iter(home.of("climate", area=room)), None)
    shades = [row for row in home.shades(room) if row["device_class"]][: 4 if m.phone else 2]
    wifi = m.free("guestwifi", "Guest Wi-Fi")
    out = wide(wifi, 7 if m.phone else 9)
    out += _wide_light(m, lights[0] if lights else None, face="lightlevels", in_room=True)
    if m.phone:
        out += spread(m.lights(lights[1:5]), {1: 2, 2: 3})
    if warm is not None:
        face = "heatpresets" if _takes_a_temperature(warm) else "climate"
        out += wide(m.entity(face, warm), (3 if m.phone else 5) if face == "heatpresets" else low)
    tiles = [m.entity(_shade_look(row, "shadebuttons"), row, in_room=True) for row in shades]
    out += spread(tiles, {1: low, 2: 5} if m.phone else {1: low})
    if not m.phone:
        return out
    coffee = home.coffee()
    out += wide(m.entity("onfor", coffee) if coffee is not None else None, 3)
    tv = next((row for row in home.tvs() if row["area_id"] == room), None)
    if tv is not None:
        sources = tv["attributes"].get("source_list")
        has_apps = isinstance(sources, (list, tuple)) and bool(sources) and face_fits("apps", tv)
        out += wide(m.entity("apps" if has_apps else "tv", tv, "TV"), 2)
    return out


def _away(m: Maker, _pick: Any) -> list[Band]:
    home, low = m.home, _low(m)
    doors = [row["id"] for row in [*home.locks(), *home.gates()]]
    every = m.free("alldoors", "Doors", {"locks": doors}, held=("locks",)) if doors else None
    camera = m.camera(home.cameras(), "Cameras")
    leaks = [m.entity("opening", row) for row in home.leaks()[: 5 if m.phone else 3]]
    plants = _finds(m, "plants", "Plants", "plants")
    out = wide(camera, 6) + wide(every, 4 if m.phone else 5)
    lived = _lived_in(home) if m.phone else None
    if lived is not None:
        out += wide(m.entity("automation" if domain_of(lived["id"]) == "automation" else "toggle", lived), low)
    if not (out or leaks or plants):
        return []
    # A sensor's tile is a little higher than the mock's on a watch.
    out += spread([_until(m, "Home", "vacation", "return", "home again", "back home", "trip"), *leaks[:1]],
                  {1: 4, 2: 4} if m.phone else {1: 5, 2: 6})
    return out + spread(leaks[1:], {1: low, 2: 2} if m.phone else {1: low}) + wide(plants, 5 if m.phone else 6)


def _lived_in(home: Home) -> Row | None:
    """What makes the house look lived in: only an automation or a helper
    whose name says so, and never one that has to do with a door."""
    rows = [row for row in home.of("automation", "input_boolean") if not _opens(row)]
    for words in _LIVED_IN:
        found = [row for row in rows if has_word(name_text(row), words)]
        if found:
            return min(found, key=lambda row: domain_of(row["id"]) != "automation")
    return None


def _party(m: Maker, _pick: Any) -> list[Band]:
    home = m.home
    speakers = home.speakers()
    player = next(iter([*speakers, *home.tvs()]), None)
    if player is None:
        return []
    # What plays, in large letters, and how loud: with a hand full of glasses.
    out = rows_of(m, thing(m, player, "record", phone=((12, 4),), watch=((12, 5),), in_room=False))
    if face_fits("knob", player):
        loud = thing(m, player, "knob", phone=((12, 2),), watch=((12, 3),), label="Volume")
        out += rows_of(m, loud)
    if m.phone:
        at = next((area_id for area_id in home.lit_rooms() if home.scenes(area_id)), None)
        out += wide(m.scenes(at, home.area_names.get(at or "", "Scenes")), 2)
    high = 6 if m.phone else 7
    if len(speakers) >= 2:
        # By name: many speakers do not tell Home Assistant that they are one.
        out += wide(m.free("speakers", "Speakers", {"speakers": [row["id"] for row in speakers]}, held=("speakers",)), high)
    colored = [row for row in home.of("light") if face_fits("lightcolors", row)]
    own = {row["id"] for row in home.lights()}
    party = [row for row in colored if has_word(name_text(row), ("party", "disco"))]
    # A group beside its lamps only when it is named for this.
    # And nobody who sleeps is woken.
    quiet = home.rooms_of("bedroom")
    lamps = [*party, *(row for row in home.by_room(colored) if row["id"] in own and row not in party and row["area_id"] not in quiet)]
    for row in lamps[: 3 if m.phone else 2]:
        out += _wide_light(m, row, face="lightcolors")
    return out + spread(m.locks(home.locks()[:1]), {1: _low(m)})


def _pets(m: Maker, _pick: Any) -> list[Band]:
    home, low = m.home, _low(m)
    feeder = _feeder(m)
    cameras = [row for row in home.cameras() if not home.is_outside(row["area_id"])]
    named = [row for row in home.cameras() if has_word(home.text(row), _PET)]
    living = [row for row in cameras if home.kind_of(row["area_id"]) == "living"]
    camera = next(iter([*named, *living, *cameras]), None)
    flaps = m.locks([row for row in home.of("lock") if has_word(name_text(row), _FLAP)][:2])
    lamps = [row for row in home.of("switch", "light", "input_boolean") if has_word(home.text(row), _WARM_LAMP)][:2]
    numbers = [
        row
        for row in home.of("sensor")
        if has_word(home.text(row), _PET) and face_fits("sensor", row) and row["device_class"] in ("temperature", "humidity")
    ]
    if not (feeder or named or flaps or lamps or numbers):
        # Nothing of a pet's: a page of the rooms' cameras is no page of pets.
        return []
    # What they are up to is what one looks for first.
    out = wide(m.entity("camera", camera) if camera is not None else None, 6)
    out += pair(feeder, _count(m, "Walks", "paw", 4), 5 if m.phone else 6, 5, 4 if m.phone else 6)
    out += spread(flaps, {1: low})
    if m.phone:
        out += spread([m.entity("onfor", row) for row in lamps], {1: 3})
    vet = _until(m, "Vet", "vet", "vaccination", "flea")
    beside = [m.entity("sensor", row) for row in numbers[: 3 if m.phone else 1]]
    return out + spread([*beside[:1], vet, *beside[1:]], {1: 4, 2: 4} if m.phone else {1: 5, 2: 5})


def _feeder(m: Maker) -> Tile | None:
    home = m.home
    shown = {row["id"] for row in home.rows}
    feed = next((row for row in home.found("petfeeder", "feed") if row["id"] in shown), None)
    if feed is None:
        return None
    # "Cat Feeder Feed" is "Cat Feeder".
    label = feed.get("device_name") or None
    if face_fits("petfeeder", feed):
        return m.entity("petfeeder", feed, label, {"feed": feed["id"]})
    # A feeder that gives a meal by a choice of a list has no tile of its own.
    beside = {role: role_found("petfeeder", role, home.places(feed))[:1] for role in ("meals", "last", "food")}
    roles = {"feed": feed["id"], **{role: ids[0] for role, ids in beside.items() if ids}}
    return m.free("petfeeder", label or home.label(feed), roles, held=tuple(roles))


def _pool(m: Maker, _pick: Any) -> list[Band]:
    home, low = m.home, _low(m)
    waters = home.named("climate", "water_heater", words=_POOL)
    waters = waters or home.named("sensor", words=_POOL, classes={"temperature"})[:1]
    watering = home.valves()
    # What waters the garden is a valve here, and no other pump of the house is
    # the pool's: one says so, is beside the water, or is in no room and filters.
    beside = {row["area_id"] for row in waters} - {None}
    pumps = [
        row
        for row in home.of("switch", "input_boolean", "fan")
        if has_word(name_text(row), _PUMPS)
        and not has_word(name_text(row), not_words("pool", "pump"))
        and row not in watering
        and (
            has_word(home.text(row), _POOL)
            or row["area_id"] in beside
            or (waters and row["area_id"] is None and has_word(name_text(row), _FILTERS))
        )
    ]
    pumps.sort(key=lambda row: not has_word(name_text(row), ("pump",)))
    tiles, on_a_tile = [], set()
    for row in waters[:2]:
        # A pump of the other one, by its name, is not this one's.
        fits = [one for one in pumps if not is_apart("pool", "pump", row, one)]
        near = [one for one in fits if row["area_id"] is not None and one["area_id"] == row["area_id"]] or [
            one for one in fits if one["area_id"] is None or has_word(home.text(one), _POOL)
        ]
        own = role_found("pool", "pump", home.places(row), row)
        pump = own[0] if own else next((one["id"] for one in near if has_word(name_text(one), ("pump",))), None)
        on_a_tile.add(pump)
        tiles.append(thing(m, row, "pool", roles={"pump": pump}, in_room=False,
                           phone=((12, 8), (12, 5)) if len(waters) == 1 else ((6, 5),),
                           watch=((12, 8), (12, 6)) if len(waters) == 1 else ((6, 6),)))
    lights = [row for row in home.lights() if has_word(home.text(row), _POOL)]
    lights.sort(key=lambda row: not face_fits("lightcolors", row))
    plants = _finds(m, "plants", "Plants", "plants")
    valves = [m.entity("valve", row) for row in watering]
    out = rows_of(m, *tiles)
    # With no water of its own the garden is what the page is about.
    tall = () if out else ((12, 8),)
    out += rows_of(m, whole(m, plants, *tall, (12, 5)))
    # The pump of a pool is on its tile, and is no switch beside it too.
    others = [row for row in pumps if not (m.subjects and row["id"] in on_a_tile)]
    out += spread([m.entity("toggle", row) for row in others[: 4 if m.phone else 1]], {1: 2, 2: 3} if m.phone else {1: 3})
    for row in lights[: 2 if m.phone else 1]:
        out += _wide_light(m, row)
    if not m.phone:
        return out + spread(valves[:2], {1: low})
    # Wind says whether to water and to leave the awning out.
    sky = home.weather() if out and (valves or m.home.of("cover", classes={"awning"})) else None
    wind = thing(m, sky, "windsock", phone=((6, 4),), label="Wind") if m.subjects else None
    things = [whole(m, tile, (6, 4)) for tile in valves[:4]]
    things += [wind] if wind is not None else []
    things += [thing(m, row, "awning", phone=((6, 4),), in_room=False) for row in home.of("cover", classes={"awning"})[:2]]
    things += [thing(m, row, "vacuum", phone=((6, 4),), in_room=False) for row in home.mowers()[:2]]
    return out + [band for at in range(0, len(things), 2) for band in rows_of(m, *things[at : at + 2])]


def _upkeep(m: Maker, _pick: Any) -> list[Band]:
    home, low = m.home, _low(m)
    updates = _finds(m, "updates", "Updates", "updates")
    batteries = _finds(m, "batteries", "Batteries", "batteries")
    trash = m.free("trashday", "Trash Day") if _trash_days(home) else None
    leaks = [m.entity("opening", row) for row in home.leaks()[:4]]
    internet = _finds(m, "internet", "Internet", "down", "up", "online")
    printer = _printer(m)
    restart = _restart(home)
    run = m.entity("sliderun", restart) if restart is not None else None
    if not (updates or batteries or trash or leaks or internet or printer or run):
        return []
    dates = [*([trash] if trash is not None else []), _until(m, "New filter", "filter", "filters")]
    if m.phone:
        return [
            *wide(batteries, 4),
            *wide(updates, 2),
            *spread(dates, {1: 4, 2: 4}),
            *pair(internet, printer, 5, 6, 5),
            *spread(leaks, {1: 2, 2: 2}),
            *wide(run, 2),
        ]
    return [
        *wide(batteries, 6),
        *wide(updates, 3),
        *spread(dates, {1: 5, 2: 5}),
        # The mock's watch leaves the leaks to the iPhone; a home with nothing
        # else to look after has them here.
        *([] if batteries or updates else spread(leaks[:2], {1: low})),
        *wide(run, 3),
    ]


def _printer(m: Maker) -> Tile | None:
    home = m.home
    rows = [row for row in home.of("sensor") if face_fits("printer", row) or has_word(home.text(row), ("3d printer",))]
    ids = role_found("printer", "progress", {"device": rows})
    if not ids:
        return None
    row = home.by_id[ids[0]]
    label = row.get("device_name") or None
    if face_fits("printer", row):
        return m.entity("printer", row, label, {"progress": row["id"]})
    return m.free("printer", label or "3D Printer", {"progress": row["id"]}, held=("progress",))


def _restart(home: Home) -> Row | None:
    """What starts the router again. Home Assistant calls such a button one
    for setup, so it is looked for among those too; it only runs by a slide."""
    rows = [
        row
        for row in home.all
        if domain_of(row["id"]) in ("button", "input_button", "script")
        and not row.get("hidden")
        and not row.get("disabled")
        and (row["device_class"] == "restart" or has_word(name_text(row), _RESTART))
        and has_word(home.text(row), _ROUTER)
    ]
    return min(rows, key=lambda row: (row["state"] == "unavailable", row["name"].casefold(), row["id"]), default=None)


MORE_LAYOUTS: dict[str, Callable[[Maker, str | None], list[Band]]] = {
    "now": _now,
    "shades": _shades,
    "office": _office,
    "nursery": _nursery,
    "guests": _guests,
    "away": _away,
    "party": _party,
    "pets": _pets,
    "pool": _pool,
    "upkeep": _upkeep,
}

_ASKS = {
    "office": ("Which room you work in", _OFFICE),
    "nursery": ("Which room is the nursery", _BABY),
    "guests": ("Which room guests sleep in", _GUEST),
}


def more_asks(home: Home, page: str) -> tuple[str, str, str, list[dict[str, str]]] | None:
    """What ``live_pages.page_asks`` asks for one of these pages: the room of
    the three that are of one."""
    if page not in _ASKS:
        return None
    words, starts = _ASKS[page]
    rooms = [one for one in home.rooms_for(*starts) if page != "office" or home.lights(one)]
    return "room", words, "area_id", [{"id": one, "name": home.area_names[one]} for one in rooms]
