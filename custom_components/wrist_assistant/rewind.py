"""Rewind: the Home Map plays a day again.

The app's map (app repo ``docs/magic_plan_2027-01.md``, "Rewind") asks with the
signed ``rewind_get`` for how the things on it were over one day:
``{"entity_ids", "day"}``, a day of the home's own calendar (``2026-12-31``,
or nothing for today), or ``{"entity_ids", "start", "end"}`` in epoch seconds.
At most 200 things and one day, which has 23 or 25 hours when the clock
changes. The reply::

    {"day": "2026-12-31", "time_zone": "America/Denver",
     "start": 1767164400, "end": 1767250800, "oldest": 1766300000,
     "things": {"light.kitchen": [[t, "off"], [t, "on", {"brightness": 128}]]},
     "marks": [{"t", "entity_id", "what": "Back Door opened"}],
     "people": [{"entity_id", "name", "picture"?, "spans": [[t, where, area_id?]]}],
     "sun": [[t, azimuth, elevation]]}

Times are whole seconds. The first row of a thing is how it was at ``start``, a
row stays true until the next, and a row's attributes are all it has: a light
that is on sends its brightness and color, a cover its position, a thermostat
its room's temperature, and nothing else is sent. A change that draws the same
is left out, and a busy thing is thinned (``MAX_ROWS``, ``MAX_READINGS``, and
``MAX_TOTAL`` for all of them).

``where`` is ``home``, ``away``, the name of a zone, or null when it is not
known. A person at home is in a room when a room sensor of their own phone or
watch says so (Bermuda and the like: a sensor of the same device as one of the
person's trackers, whose state is an area): ``where`` is then the area's name,
with its ``area_id``.

The history is the recorder's, read in the recorder's own executor: one day at
a time for the whole home, ``BATCH`` things at once, each batch thinned before
the next is read, so a busy home never has a whole day in memory (``Reads``). A
device that asks for another day no longer waits for the one before, which is
then refused with ``replaced``. Only what the user of the device may read is
answered.
"""

from __future__ import annotations

import asyncio
import logging
import math
from collections.abc import Awaitable, Callable, Iterable, Mapping
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, time, timedelta, tzinfo
from typing import Any

_LOGGER = logging.getLogger(__name__)

DATA_KEY = "wrist_assistant_rewind"

MAX_ENTITIES = 200
# So many things are read from the recorder at once.
BATCH = 20
# A day is at most 25 hours long.
MAX_HOURS = 25
# The rows one thing may have, one whose state is a number, and all together.
MAX_ROWS = 300
MAX_READINGS = 96
MAX_TOTAL = 12_000
MAX_MARKS = 60
# The same thing says the same again only after this long.
MARK_GAP = 5 * 60
SUN_STEP = 15 * 60

# Domains whose attributes change what the map draws, so each change of them is
# read and not only each change of the state.
ATTRIBUTE_DOMAINS = frozenset({"light", "cover", "valve", "climate"})
# The map draws these the same whatever their state is.
STILL_DOMAINS = frozenset({
    "scene", "script", "button", "input_button", "vacuum", "camera", "weather", "event", "image", "sun", "zone",
    "calendar", "todo", "update", "text", "input_text", "date", "time", "datetime", "input_datetime",
})
NOT_KNOWN = frozenset({"unavailable", "unknown", ""})

# What a door of any kind is, and what its opening weighs when there are more
# marks than fit: the highest stay.
OPENING_CLASSES = frozenset({"door", "garage_door", "window", "opening"})
DANGER_CLASSES = {
    "smoke": "found smoke",
    "gas": "found gas",
    "carbon_monoxide": "found carbon monoxide",
    "moisture": "found water",
}
COVER_DOORS = frozenset({"garage", "gate", "door"})
_ALARM_WORDS = {"triggered": "went off", "disarmed": "disarmed"}

# A row: epoch seconds, the state, and the attributes that are drawn.
Row = tuple[int, str, dict[str, Any] | None]


class RewindError(Exception):
    """A refusal with a code for the app and words for a person."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


# ── the day ───────────────────────────────────────────────────────────


def day_bounds(day: date, zone: tzinfo) -> tuple[datetime, datetime]:
    """The start and the end of ``day`` in ``zone``, in UTC: 23 or 25 hours
    apart on the days the clock changes."""
    start = datetime.combine(day, time(), tzinfo=zone).astimezone(UTC)
    end = datetime.combine(day + timedelta(days=1), time(), tzinfo=zone).astimezone(UTC)
    return start, end


def _number(raw: Any) -> float | None:
    if isinstance(raw, bool) or not isinstance(raw, (int, float)) or not math.isfinite(raw):
        return None
    return float(raw)


def window(payload: Mapping[str, Any], now: datetime, zone: tzinfo) -> tuple[date, datetime, datetime]:
    """The day asked for, and its start and end. The end may be to come."""
    raw = payload.get("day")
    if raw is None and payload.get("start") is not None:
        first, last = _number(payload.get("start")), _number(payload.get("end"))
        if first is None or last is None:
            raise RewindError("invalid", "start and end are required")
        try:
            start, end = datetime.fromtimestamp(first, UTC), datetime.fromtimestamp(last, UTC)
        except (ValueError, OSError, OverflowError) as err:
            raise RewindError("invalid", "start or end is no time") from err
        if end <= start or end - start > timedelta(hours=MAX_HOURS):
            raise RewindError("invalid", "a day at most")
        day = start.astimezone(zone).date()
    else:
        day = now.astimezone(zone).date()
        if raw is not None:
            try:
                day = date.fromisoformat(raw)
            except (TypeError, ValueError) as err:
                raise RewindError("invalid", "day is no date") from err
        try:
            start, end = day_bounds(day, zone)
        except (ValueError, OverflowError) as err:
            raise RewindError("invalid", "day is no date") from err
    if start >= now:
        raise RewindError("invalid", "that day is still to come")
    return day, start, end


def entity_list(raw: Any) -> list[str]:
    """The things asked for, each once."""
    if not isinstance(raw, list) or any(not isinstance(item, str) or "." not in item for item in raw):
        raise RewindError("invalid", "entity_ids is a list of entity ids")
    found = list(dict.fromkeys(item.lower() for item in raw))
    if len(found) > MAX_ENTITIES:
        raise RewindError("invalid", f"at most {MAX_ENTITIES} things")
    return found


# ── rows ──────────────────────────────────────────────────────────────


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def is_still(entity_id: str, unit: Any) -> bool:
    """Whether the map draws it the same all day: a sensor with no unit shows
    no reading."""
    domain = domain_of(entity_id)
    return domain in STILL_DOMAINS or (domain == "sensor" and not unit)


def drawn(entity_id: str, state: str, attributes: Mapping[str, Any]) -> dict[str, Any] | None:
    """The attributes of a state that the map draws."""
    domain = domain_of(entity_id)
    found: dict[str, Any] = {}
    if domain == "light":
        if state != "on":
            return None
        brightness = _number(attributes.get("brightness"))
        if brightness is not None:
            found["brightness"] = round(brightness)
        color = attributes.get("rgb_color")
        if isinstance(color, (list, tuple)) and len(color) == 3 and all(_number(part) is not None for part in color):
            found["rgb_color"] = [round(part) for part in color]
        kelvin = _number(attributes.get("color_temp_kelvin"))
        if kelvin is not None and kelvin > 0:
            found["color_temp_kelvin"] = round(kelvin)
    elif domain in ("cover", "valve"):
        position = _number(attributes.get("current_position"))
        if position is not None:
            found["position"] = round(position)
    elif domain == "climate":
        temperature = _number(attributes.get("current_temperature"))
        if temperature is not None:
            found["current_temperature"] = round(temperature, 1)
    return found or None


def short_reading(state: str) -> tuple[str, bool]:
    """A state as it is drawn, and whether it is a number: one decimal, and
    none from 100 on, as the map writes it."""
    try:
        value = float(state)
    except ValueError:
        return state, False
    if not math.isfinite(value):
        return state, False
    if "." not in state and "e" not in state.lower():
        return state, True
    text = f"{value:.0f}" if abs(value) >= 100 else f"{value:.1f}".removesuffix(".0")
    return ("0" if text == "-0" else text), True


def build_rows(
    entity_id: str,
    found: Iterable[tuple[float, str, Mapping[str, Any]]],
    start: float,
    end: float,
    still: bool = False,
) -> list[Row]:
    """A thing's rows from its states, oldest first. One from before ``start``
    is how it was then; of two in one second the last stays; one that draws as
    the row before it is left out."""
    rows: list[Row] = []
    is_sensor = domain_of(entity_id) == "sensor"
    for when, state, attributes in found:
        if when >= end:
            break
        at = int(max(when, start))
        row: Row = (at, short_reading(state)[0] if is_sensor else state, drawn(entity_id, state, attributes))
        if rows and rows[-1][0] == at:
            rows.pop()
        if rows and (still or rows[-1][1:] == row[1:]):
            continue
        rows.append(row)
    return rows


def thin(rows: list[Row], limit: int, start: float, end: float) -> list[Row]:
    """At most ``limit`` rows, spread over the whole time. Each slice of it
    keeps its last row, which is how the thing then stays, and with room for
    two its first as well."""
    limit = max(1, limit)
    if len(rows) <= limit:
        return rows
    first, rest = rows[0], rows[1:]
    pairs = limit > MAX_READINGS
    slots = (limit - 1) // 2 if pairs else limit - 1
    if slots < 1 or end <= start:
        return [first]
    kept: dict[int, list[Row]] = {}
    for row in rest:
        slot = min(slots - 1, max(0, int((row[0] - start) / (end - start) * slots)))
        members = kept.setdefault(slot, [])
        if pairs and len(members) < 2:
            members.append(row)
        elif members:
            members[-1] = row
        else:
            members.append(row)
    out = [first]
    for slot in sorted(kept):
        for row in kept[slot]:
            if row[1:] != out[-1][1:]:
                out.append(row)
    return out


def is_reading(rows: Iterable[Row]) -> bool:
    """Whether a thing's states are numbers."""
    known = [row[1] for row in rows if row[1] not in NOT_KNOWN]
    return bool(known) and all(short_reading(state)[1] for state in known)


def thin_one(rows: list[Row], start: float, end: float) -> list[Row]:
    """A thing within its own limit."""
    return thin(rows, MAX_READINGS if is_reading(rows) else MAX_ROWS, start, end)


def fit(things: Mapping[str, list[Row]], start: float, end: float, total: int = MAX_TOTAL) -> dict[str, list[Row]]:
    """All things, each within its own limit already (``thin_one``), within
    ``total`` together: the busiest give way first."""
    out = dict(things)
    limit = MAX_ROWS
    while limit > 1 and sum(len(rows) for rows in out.values()) > total:
        limit = limit * 3 // 4
        out = {entity_id: thin(rows, limit, start, end) for entity_id, rows in out.items()}
    return out


def wire(row: Row) -> list[Any]:
    return [row[0], row[1]] if row[2] is None else [row[0], row[1], row[2]]


# ── marks ─────────────────────────────────────────────────────────────


def what_happened(entity_id: str, device_class: Any, old: str, new: str) -> tuple[str, int] | None:
    """What a change is in words after the thing's name, and how much it
    matters, or None for one that is no mark. Nothing that only comes back
    from being away is one."""
    if old in NOT_KNOWN or new in NOT_KNOWN or old == new:
        return None
    domain = domain_of(entity_id)
    if domain == "binary_sensor" and new == "on":
        if device_class in DANGER_CLASSES:
            return DANGER_CLASSES[device_class], 9
        if device_class in OPENING_CLASSES:
            return "opened", 4 if device_class == "window" else 5
        return None
    if domain == "cover" and device_class in COVER_DOORS and old == "closed":
        return "opened", 6
    if domain == "lock":
        return {"unlocked": ("unlocked", 5), "locked": ("locked", 3), "jammed": ("jammed", 8)}.get(new)
    if domain == "alarm_control_panel":
        if new.startswith("armed"):
            return "armed", 6
        return (_ALARM_WORDS[new], 9 if new == "triggered" else 6) if new in _ALARM_WORDS else None
    if domain == "person":
        if new == "home":
            return "came home", 7
        if old == "home":
            return "left", 7
    return None


def thing_marks(entity_id: str, name: str, device_class: Any, rows: Iterable[Row]) -> list[tuple[int, dict[str, Any]]]:
    """The marks of one thing, each with how much it matters."""
    marks: list[tuple[int, dict[str, Any]]] = []
    last: dict[str, int] = {}
    old: str | None = None
    for at, state, _attributes in rows:
        happened = what_happened(entity_id, device_class, old, state) if old is not None else None
        # A lock on its way, or a moment without the thing, hides no change.
        if old is None or state not in NOT_KNOWN and state not in ("locking", "unlocking"):
            old = state
        if happened is None:
            continue
        words, weight = happened
        if words in last and at - last[words] < MARK_GAP:
            continue
        last[words] = at
        marks.append((weight, {"t": at, "entity_id": entity_id, "what": f"{name} {words}"}))
    return marks


def pick_marks(marks: Iterable[tuple[int, dict[str, Any]]], limit: int = MAX_MARKS) -> list[dict[str, Any]]:
    """The marks that matter most, oldest first. A door that opens all day
    first says so less often, before others give way."""
    left = sorted(marks, key=lambda mark: (mark[1]["t"], mark[1]["entity_id"]))
    gap = MARK_GAP
    while len(left) > limit and gap < 4 * 3600:
        gap *= 2
        last: dict[str, int] = {}
        fewer = []
        for mark in left:
            what, at = f"{mark[1]['entity_id']} {mark[1]['what']}", mark[1]["t"]
            if what in last and at - last[what] < gap:
                continue
            last[what] = at
            fewer.append(mark)
        left = fewer
    best = sorted(left, key=lambda mark: -mark[0])[:limit]
    return sorted((mark for _weight, mark in best), key=lambda mark: (mark["t"], mark["entity_id"]))


# ── people ────────────────────────────────────────────────────────────


def where_of(state: str) -> str | None:
    if state in NOT_KNOWN:
        return None
    return "away" if state == "not_home" else state


def spans(rows: Iterable[Row], room_rows: Iterable[Row], areas: Mapping[str, tuple[str, str]], end: float) -> list[list[Any]]:
    """Where a person was: ``rows`` of the person, and ``room_rows`` of their
    room sensor, whose states ``areas`` knows by name or id, in lower case, as
    ``(area_id, name)``. A room counts only at home."""
    changes = sorted(
        [(row[0], 0, row[1]) for row in rows] + [(row[0], 1, row[1]) for row in room_rows if row[0] < end],
        key=lambda change: change[:2],
    )
    where: str | None = None
    area: tuple[str, str] | None = None
    started = False
    out: list[list[Any]] = []
    for at, kind, state in changes:
        if kind == 0:
            where, started = where_of(state), True
        else:
            area = areas.get(state.strip().lower())
        if not started:
            continue
        place = [area[1], area[0]] if where == "home" and area is not None else [where]
        if out and out[-1][0] == at:
            out.pop()
        if not out or out[-1][1:] != place:
            out.append([at, *place])
    return out


# ── on a real Home Assistant ──────────────────────────────────────────


def _states(hass: Any, start: datetime, end: datetime, entity_ids: list[str], attributes: bool) -> dict[str, list[Any]]:
    """Each thing's recorded states. Runs in the recorder's executor."""
    from homeassistant.components.recorder.history import get_significant_states

    return dict(get_significant_states(
        hass,
        start,
        end,
        entity_ids,
        include_start_time_state=True,
        significant_changes_only=not attributes,
        minimal_response=False,
        no_attributes=not attributes,
    ))


def _sun(place: Callable[[datetime], tuple[float, float]] | None, start: float, end: float) -> list[list[float]]:
    """Where the sun was, every quarter of an hour: the recorder keeps none of
    it, so it is worked out."""
    if place is None:
        return []
    out: list[list[float]] = []
    at = start
    while True:
        when = datetime.fromtimestamp(at, UTC)
        azimuth, elevation = place(when)
        out.append([int(at), round(azimuth, 1), round(elevation, 1)])
        if at >= end:
            return out
        at = min(at + SUN_STEP, end)


def _sun_or_none(place: Callable[[datetime], tuple[float, float]] | None, start: float, end: float) -> list[list[float]]:
    try:
        return _sun(place, start, end)
    except Exception as err:  # noqa: BLE001 (near the poles the sun's hours do not exist)
        _LOGGER.debug("No sun for the day: %s", err)
        return []


@dataclass(frozen=True)
class DayAsked:
    """What to read of a day. ``names`` has the name and the device class of
    each thing that can have marks, ``tracks`` the people and their room
    sensors."""

    start: datetime
    end: datetime
    entity_ids: list[str]
    still: set[str]
    tracks: list[str]
    names: dict[str, tuple[str, Any]]

    def batches(self) -> list[tuple[list[str], bool]]:
        """The things in parts, and whether a part's attributes are read."""
        every = list(dict.fromkeys([*self.entity_ids, *self.tracks]))
        out: list[tuple[list[str], bool]] = []
        for rich in (True, False):
            part = [item for item in every if (domain_of(item) in ATTRIBUTE_DOMAINS) is rich]
            out.extend((part[at:at + BATCH], rich) for at in range(0, len(part), BATCH))
        return out


@dataclass
class DayRead:
    """What is kept of a day: rows within each thing's own limit, and every
    mark, which is made from all the rows."""

    things: dict[str, list[Row]] = field(default_factory=dict)
    tracks: dict[str, list[Row]] = field(default_factory=dict)
    marks: list[tuple[int, dict[str, Any]]] = field(default_factory=list)


def _read_batch(hass: Any, asked: DayAsked, entity_ids: list[str], attributes: bool) -> DayRead:
    """One part of a day, thinned. Runs in the recorder's executor."""
    found = _states(hass, asked.start, asked.end, entity_ids, attributes)
    first, last = asked.start.timestamp(), asked.end.timestamp()
    wanted, tracks = set(asked.entity_ids), set(asked.tracks)
    read = DayRead()
    for item in entity_ids:
        states = found.pop(item, None)
        if not states:
            continue
        changes = (
            (state.last_updated.timestamp(), state.state, state.attributes if attributes else {}) for state in states
        )
        rows = build_rows(item, changes, first, last, item in asked.still)
        if item in asked.names:
            read.marks.extend(thing_marks(item, *asked.names[item], rows))
        if item in wanted:
            read.things[item] = thin_one(rows, first, last)
        if item in tracks:
            read.tracks[item] = thin(rows, MAX_ROWS, first, last)
    return read


class Reads:
    """One day is read at a time for the whole home. A device plays one day,
    so its newest request ends the ones before it, waiting or half read."""

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._newest: dict[str, object] = {}

    async def read(self, run: Callable[..., Awaitable[DayRead]], hass: Any, asked: DayAsked, device_id: str | None) -> DayRead:
        """``run`` runs a function in the recorder's executor."""
        turn = object()
        if device_id is not None:
            self._newest[device_id] = turn
        whole = DayRead()
        try:
            async with self._lock:
                for entity_ids, attributes in asked.batches():
                    if device_id is not None and self._newest.get(device_id) is not turn:
                        raise RewindError("replaced", "This device asked for another day.")
                    part = await run(_read_batch, hass, asked, entity_ids, attributes)
                    whole.things.update(part.things)
                    whole.tracks.update(part.tracks)
                    whole.marks.extend(part.marks)
        finally:
            if device_id is not None and self._newest.get(device_id) is turn:
                del self._newest[device_id]
        return whole


def _room_sensors(hass: Any, person: Any, areas: Mapping[str, tuple[str, str]], may_read: Callable[[str], bool]) -> list[str]:
    """The sensors that say which room a person is in: of the same device as
    one of the person's trackers, with an area for a state."""
    from homeassistant.helpers import entity_registry as er

    entities = er.async_get(hass)
    trackers = person.attributes.get("device_trackers")
    if not isinstance(trackers, (list, tuple)):
        return []
    found: list[str] = []
    for tracker in trackers:
        entry = entities.async_get(tracker)
        if entry is None or not entry.device_id:
            continue
        for other in er.async_entries_for_device(entities, entry.device_id):
            state = hass.states.get(other.entity_id)
            if domain_of(other.entity_id) != "sensor" or state is None or not may_read(other.entity_id):
                continue
            says_room = other.entity_id.endswith(("_area", "_room"))
            if says_room or state.state.strip().lower() in areas:
                found.append(other.entity_id)
    return sorted(dict.fromkeys(found), key=lambda item: not item.endswith("_area"))


def _areas(hass: Any) -> dict[str, tuple[str, str]]:
    from homeassistant.helpers import area_registry as ar

    found: dict[str, tuple[str, str]] = {}
    for area in ar.async_get(hass).async_list_areas():
        found[area.id.lower()] = (area.id, area.name)
        found[area.name.strip().lower()] = (area.id, area.name)
    return found


def _sun_place(hass: Any) -> Callable[[datetime], tuple[float, float]] | None:
    """Where the sun stands over the home at a time: azimuth and elevation."""
    try:
        from astral import Observer
        from astral.sun import azimuth, elevation

        # Not Home Assistant's own helper: the old one goes in 2027.7 and the
        # new one is not in the oldest version this runs on.
        observer = Observer(hass.config.latitude, hass.config.longitude, hass.config.elevation)
        return lambda when: (azimuth(observer, when), elevation(observer, when))
    except Exception as err:  # noqa: BLE001 (the map then keeps the light it has)
        _LOGGER.debug("No place for the sun: %s", err)
        return None


def _oldest(recorder: Any, now: datetime) -> int | None:
    """Since when Home Assistant has history, or None when it does not say."""
    oldest = getattr(getattr(recorder, "states_manager", None), "oldest_ts", None)
    if _number(oldest) is not None:
        return int(oldest)
    days = _number(getattr(recorder, "keep_days", None))
    return int((now - timedelta(days=days)).timestamp()) if days else None


def _name(hass: Any, entity_id: str) -> str:
    state = hass.states.get(entity_id)
    name = state.attributes.get("friendly_name") if state is not None else None
    return name if isinstance(name, str) and name.strip() else entity_id


async def async_rewind(
    hass: Any, payload: Mapping[str, Any], user_id: str | None, device_id: str | None = None
) -> dict[str, Any]:
    """The ``rewind_get`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ
    from homeassistant.util import dt as dt_util

    asked = entity_list(payload.get("entity_ids"))
    now = dt_util.utcnow()
    zone = dt_util.get_default_time_zone()
    day, start, end = window(payload, now, zone)

    user = None
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise RewindError("not_permitted", "no such user")

    def may_read(target: str) -> bool:
        return user is None or bool(user.permissions.check_entity(target, POLICY_READ))

    if "recorder" not in hass.config.components:
        raise RewindError("no_history", "Turn on the Recorder in Home Assistant to rewind your home.")

    entity_ids = [item for item in asked if may_read(item)]
    people = [state for state in hass.states.async_all("person") if may_read(state.entity_id)]
    areas = _areas(hass)
    rooms = {person.entity_id: _room_sensors(hass, person, areas, may_read)[:1] for person in people}
    attributes = {item: state.attributes for item in entity_ids if (state := hass.states.get(item)) is not None}
    still = {
        item for item in entity_ids
        if is_still(item, attributes[item].get("unit_of_measurement") if item in attributes else None)
    }
    extra = [person.entity_id for person in people] + [item for found in rooms.values() for item in found]
    # A room sensor has no unit, and each of its changes counts.
    still.difference_update(extra)

    names = {
        item: (_name(hass, item), attributes[item].get("device_class") if item in attributes else None)
        for item in dict.fromkeys([*entity_ids, *(person.entity_id for person in people)])
    }
    asked_for = DayAsked(start, min(end, now), entity_ids, still, extra, names)

    try:
        from homeassistant.components.recorder import get_instance

        recorder = get_instance(hass)
        reads = hass.data.setdefault(DATA_KEY, Reads())
        read = await reads.read(recorder.async_add_executor_job, hass, asked_for, device_id)
        sun = await recorder.async_add_executor_job(_sun_or_none, _sun_place(hass), start.timestamp(), end.timestamp())
    except RewindError:
        raise
    except Exception as err:  # noqa: BLE001 (the recorder's inner API may move)
        _LOGGER.warning("Could not read a day of history: %s", err)
        raise RewindError("failed", "Home Assistant could not read its history.") from err

    first, last = start.timestamp(), min(end, now).timestamp()
    things = fit({item: read.things[item] for item in entity_ids if item in read.things}, first, last)
    faces = []
    for person in people:
        room = [row for item in rooms[person.entity_id] for row in read.tracks.get(item, [])]
        face: dict[str, Any] = {
            "entity_id": person.entity_id,
            "name": _name(hass, person.entity_id),
            "spans": spans(read.tracks.get(person.entity_id, []), room, areas, last),
        }
        picture = person.attributes.get("entity_picture")
        if isinstance(picture, str) and picture:
            face["picture"] = picture
        faces.append(face)
    return {
        "day": day.isoformat(),
        "time_zone": str(getattr(hass.config, "time_zone", None) or "UTC"),
        "start": int(first),
        "end": int(end.timestamp()),
        "now": int(now.timestamp()),
        "oldest": _oldest(recorder, now),
        "things": {item: [wire(row) for row in found] for item, found in things.items()},
        "marks": pick_marks(read.marks),
        "people": faces,
        "sun": sun,
    }
