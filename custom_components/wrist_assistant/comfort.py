"""Comfort: a thermostat's chart, its short answer for now and the open door.

The app's Chart tab on a thermostat, and the short answer on its first page
(app repo ``docs/comfort_chart_plan_2026-12.md``). Capability
``comfort_chart``. Nothing rides the delta: a device asks with the signed
``comfort_get`` when the control opens and again while it shows.

``comfort_get`` (``{entity_id, range?}``) answers:

``{"entity_id", "unit", "now", "door", "paused", "doors"}``, and with a
``range`` (``"h6"``, ``"h24"`` or ``"d7"``) the chart's keys too.

- ``unit``: ``"°F"`` or ``"°C"``, Home Assistant's own.
- ``now``: ``{"t", "lo", "hi", "mode", "action", "eta_min", "to", "out",
  "hum"}``. ``t`` is the room, ``lo`` and ``hi`` the set points (heat to
  ``lo``, cool to ``hi``), ``action`` ``"heat"``, ``"cool"`` or null,
  ``out`` the outside temperature and ``hum`` the room's humidity. While it
  heats or cools towards a set point the room has not reached, ``to`` is
  that set point and ``eta_min`` about how many minutes it takes, from how
  fast the room moved in the last day's runs (:func:`degrees_per_minute`),
  in steps of five minutes; null when that is not known.
- ``door``: ``{"entity_id", "name", "open_s", "can_pause"}`` for a watched
  door or window that has been open for ``DOOR_OPEN_S`` while it heats or
  cools, the one open longest; else null.
- ``paused``: ``{"door", "name", "since"}`` while the heat is paused for a
  door (below); else null.
- ``doors``: how many doors and windows are watched.

The chart (``RANGES``): ``range``, ``start`` (epoch seconds of the first
point), ``step`` (seconds) and five arrays of one value per point, oldest
first, the last one now: ``t``, ``lo``, ``hi``, ``out``, ``hum``. A point
with no reading is null. ``runs`` is ``[[start, end, "heat" | "cool"], ...]``
in epoch seconds, ``heated_s`` and ``cooled_s`` their sums, and ``held``
the share of the points (0 to 100) where the room was within ``HELD_TOL``
of its set points, null when no point had one.

The outside temperature is a weather entity's ``temperature``:
``weather.home*`` and ``weather.forecast_home*`` first, then the others by
id, the first with a number, read in the thermostat's unit.

Doors. A watched door is a ``binary_sensor`` of device class ``door`` or
``window``, not disabled and not hidden, whose device has at most
``MAX_DEVICE_DOORS`` such sensors (a car has many) and whose names hold no
appliance word (a refrigerator's door). ``comfort_doors_get`` lists every
door and window with ``on`` (watched), and ``comfort_doors_set``
(``{entity_id, door, on}``) keeps a person's own choice over that rule, per
thermostat.

Pause heat. ``comfort_pause`` (``{entity_id}``) turns the thermostat off
while a watched door is open and keeps the mode it had; ``comfort_resume``
puts the mode back. Home Assistant puts it back by itself when the door
closes, and when the room falls under ``FROST_FLOOR``. A person who sets a
mode by hand ends the pause. The pause is kept on disk, so a restart keeps
it.

Everything above :class:`Comfort` is pure and tested without Home Assistant.
"""

from __future__ import annotations

import logging
import math
from collections.abc import Callable, Iterable, Mapping, Sequence
from typing import Any, NamedTuple

_LOGGER = logging.getLogger(__name__)

STORE_KEY = "wrist_assistant.comfort"
STORE_VERSION = 1

# range: (seconds between points, how many steps). A chart has steps + 1 points.
RANGES: dict[str, tuple[int, int]] = {
    "h6": (300, 72),
    "h24": (600, 144),
    "d7": (3600, 168),
}
# The runs the rate for "about 20 min" is taken from.
RATE_WINDOW_S = 24 * 3600
# A run shorter than this says nothing about how fast the room moves.
RATE_MIN_RUN_S = 300
# How long after a run the room may still move from it.
RATE_AFTER_S = 20 * 60
ETA_MAX_MIN = 240
ETA_STEP_MIN = 5
# How long a door is open before it counts.
DOOR_OPEN_S = 120
DOOR_CLASSES = frozenset({"door", "window"})
# Any of these may be added by hand.
ADDABLE_CLASSES = frozenset({"door", "window", "garage_door", "opening"})
MAX_DEVICE_DOORS = 2
APPLIANCE_WORDS = (
    "refrigerator", "fridge", "freezer", "oven", "dishwasher", "washer", "dryer",
    "microwave", "mailbox", "cabinet", "safe",
)
MAX_DOORS = 60
HELD_TOL = {"°F": 0.5, "°C": 0.3}
FROST_FLOOR = {"°F": 50.0, "°C": 10.0}
# How long the rows read from the recorder are kept.
CACHE_S = {"h6": 60.0, "h24": 120.0, "d7": 300.0}

_HEAT_ACTIONS = frozenset({"heating", "preheating"})
_COOL_ACTIONS = frozenset({"cooling"})
_GONE = frozenset({"unavailable", "unknown", ""})


class ComfortError(Exception):
    """A refusal the device reads by its code."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


# ── pure ──────────────────────────────────────────────────────────────


def number(raw: Any) -> float | None:
    """A finite number, or None. A bool is no number."""
    if isinstance(raw, bool):
        return None
    if isinstance(raw, (int, float)):
        value = float(raw)
    elif isinstance(raw, str):
        try:
            value = float(raw)
        except ValueError:
            return None
    else:
        return None
    return value if math.isfinite(value) else None


def tidy(value: float | None) -> float | int | None:
    """One decimal, and a whole number as an int: 68, 67.5."""
    if value is None:
        return None
    rounded = round(value, 1)
    return int(rounded) if rounded == int(rounded) else rounded


def convert_temp(value: float, source: Any, target: str) -> float:
    """``value`` in ``target`` (``"°F"`` or ``"°C"``). An unknown source unit
    is read as the target's."""
    if source == target or source not in ("°F", "°C"):
        return value
    if target == "°F":
        return value * 9 / 5 + 32
    return (value - 32) * 5 / 9


class Row(NamedTuple):
    """A thermostat at one moment."""

    at: float
    t: float | None
    lo: float | None
    hi: float | None
    hum: float | None
    # "heat", "cool" or None.
    action: str | None
    # The hvac mode, None while the thermostat does not answer.
    mode: str | None


def set_points(mode: str | None, attributes: Mapping[str, Any]) -> tuple[float | None, float | None]:
    """What the mode heats to and cools to: ``(lo, hi)``."""
    target = number(attributes.get("temperature"))
    low = number(attributes.get("target_temp_low"))
    high = number(attributes.get("target_temp_high"))
    if mode == "heat":
        return (target if target is not None else low, None)
    if mode == "cool":
        return (None, target if target is not None else high)
    if mode in ("heat_cool", "auto"):
        if low is None and high is None:
            return (target, target)
        return (low, high)
    return (None, None)


def read_row(at: float, state: Any, attributes: Mapping[str, Any]) -> Row:
    """A thermostat's state and attributes as a :class:`Row`."""
    if not isinstance(state, str) or state in _GONE:
        return Row(at, None, None, None, None, None, None)
    lo, hi = set_points(state, attributes)
    raw = attributes.get("hvac_action")
    action = "heat" if raw in _HEAT_ACTIONS else "cool" if raw in _COOL_ACTIONS else None
    return Row(
        at,
        number(attributes.get("current_temperature")),
        lo,
        hi,
        number(attributes.get("current_humidity")),
        action,
        state,
    )


def hold(points: Sequence[tuple[float, float | None]], times: Sequence[float]) -> list[float | None]:
    """The value in force at each of ``times`` (rising): the last point at
    or before it. None before the first point."""
    out: list[float | None] = []
    index = -1
    for when in times:
        while index + 1 < len(points) and points[index + 1][0] <= when:
            index += 1
        out.append(points[index][1] if index >= 0 else None)
    return out


def run_spans(rows: Sequence[Row], start: float, end: float) -> list[list[Any]]:
    """The stretches it heated or cooled between ``start`` and ``end``:
    ``[[from, to, "heat" | "cool"], ...]``, oldest first."""
    spans: list[list[Any]] = []
    for index, row in enumerate(rows):
        if row.action is None:
            continue
        until = rows[index + 1].at if index + 1 < len(rows) else end
        begin, finish = max(row.at, start), min(until, end)
        if finish <= begin:
            continue
        last = spans[-1] if spans else None
        if last is not None and last[2] == row.action and begin - last[1] < 1:
            last[1] = finish
        else:
            spans.append([begin, finish, row.action])
    return spans


def run_seconds(spans: Iterable[Sequence[Any]], kind: str) -> int:
    return int(round(sum(span[1] - span[0] for span in spans if span[2] == kind)))


def held_percent(
    t: Sequence[float | None], lo: Sequence[float | None], hi: Sequence[float | None], tol: float
) -> int | None:
    """The share of the points where the room was at its set points."""
    counted = ok = 0
    for room, low, high in zip(t, lo, hi, strict=False):
        if room is None or (low is None and high is None):
            continue
        counted += 1
        if (low is None or room >= low - tol) and (high is None or room <= high + tol):
            ok += 1
    return None if counted == 0 else int(round(ok / counted * 100))


def degrees_per_minute(rows: Sequence[Row], spans: Iterable[Sequence[Any]], kind: str, unit: str) -> float | None:
    """How fast the room moves while it heats (or cools), from the runs in
    ``spans``. None when they say too little.

    A room goes on falling for a while after the heat starts and goes on
    rising after it stops, so a run's gain is from the room's lowest reading
    in the run to its highest up to ``RATE_AFTER_S`` after it (the other
    way round for cooling), never from its first reading to its last.
    """
    moved = 0.0
    minutes = 0.0
    for begin, finish, what in spans:
        if what != kind or finish - begin < RATE_MIN_RUN_S:
            continue
        before = hold([(row.at, row.t) for row in rows], [begin])[0]
        during = [row.t for row in rows if begin <= row.at <= finish and row.t is not None]
        if before is not None:
            during.append(before)
        after = [row.t for row in rows if begin <= row.at <= finish + RATE_AFTER_S and row.t is not None]
        if not during or not after:
            continue
        gain = (max(after) - min(during)) if kind == "heat" else (max(during) - min(after))
        moved += max(0.0, gain)
        minutes += (finish - begin) / 60
    least = 1.0 if unit == "°F" else 0.5
    if minutes <= 0 or moved < least:
        return None
    return moved / minutes


def eta_minutes(left: float, rate: float | None) -> int | None:
    """About how long ``left`` degrees take at ``rate``, in steps of five
    minutes. None when it is not known or too long to say."""
    if rate is None or rate <= 0 or left <= 0:
        return None
    minutes = int(math.ceil(left / rate / ETA_STEP_MIN) * ETA_STEP_MIN)
    return minutes if minutes <= ETA_MAX_MIN else None


def now_dict(row: Row, rate_of: Callable[[str], float | None], out: float | None) -> dict[str, Any]:
    """The reply's ``now``."""
    to: float | None = None
    eta: int | None = None
    if row.t is not None:
        if row.action == "heat" and row.lo is not None and row.t < row.lo:
            to, eta = row.lo, eta_minutes(row.lo - row.t, rate_of("heat"))
        elif row.action == "cool" and row.hi is not None and row.t > row.hi:
            to, eta = row.hi, eta_minutes(row.t - row.hi, rate_of("cool"))
    return {
        "t": tidy(row.t),
        "lo": tidy(row.lo),
        "hi": tidy(row.hi),
        "mode": row.mode,
        "action": row.action,
        "eta_min": eta,
        "to": tidy(to) if eta is not None else None,
        "out": tidy(out),
        "hum": tidy(row.hum),
    }


def chart_dict(
    key: str,
    rows: Sequence[Row],
    outside: Sequence[tuple[float, float | None]],
    now: float,
    unit: str,
) -> dict[str, Any]:
    """The reply's chart keys for the range ``key``."""
    step, steps = RANGES[key]
    start = now - step * steps
    times = [start + step * index for index in range(steps + 1)]
    t = hold([(row.at, row.t) for row in rows], times)
    lo = hold([(row.at, row.lo) for row in rows], times)
    hi = hold([(row.at, row.hi) for row in rows], times)
    hum = hold([(row.at, row.hum) for row in rows], times)
    out = hold(outside, times)
    spans = run_spans(rows, start, now)
    return {
        "range": key,
        "start": int(start),
        "step": step,
        "t": [tidy(value) for value in t],
        "lo": [tidy(value) for value in lo],
        "hi": [tidy(value) for value in hi],
        "out": [tidy(value) for value in out],
        "hum": [tidy(value) for value in hum],
        "runs": [[int(begin), int(finish), kind] for begin, finish, kind in spans],
        "heated_s": run_seconds(spans, "heat"),
        "cooled_s": run_seconds(spans, "cool"),
        "held": held_percent(t, lo, hi, HELD_TOL.get(unit, 0.5)),
    }


def weather_order(entity_ids: Iterable[str]) -> list[str]:
    """The weather entities, the home's own first."""
    def rank(entity_id: str) -> tuple[int, str]:
        home = entity_id.startswith(("weather.home", "weather.forecast_home"))
        return (0 if home else 1, entity_id)

    return sorted((item for item in entity_ids if item.startswith("weather.")), key=rank)


def _has_appliance_word(*names: Any) -> bool:
    text = " ".join(name.lower() for name in names if isinstance(name, str)).replace("_", " ")
    return any(word in text for word in APPLIANCE_WORDS)


def door_list(
    rows: Iterable[Mapping[str, Any]], skip: Iterable[str] = (), add: Iterable[str] = ()
) -> list[dict[str, Any]]:
    """Every door and window with ``on``, whether it is watched.

    ``rows``: ``{"entity_id", "name", "device_class", "device_id",
    "device_name", "disabled", "hidden"}``. A person's ``skip`` and ``add``
    stand over the rule in the module's docstring.
    """
    rows = [row for row in rows if row.get("device_class") in ADDABLE_CLASSES and not row.get("disabled")]
    per_device: dict[str, int] = {}
    for row in rows:
        device = row.get("device_id")
        if isinstance(device, str) and row.get("device_class") in DOOR_CLASSES:
            per_device[device] = per_device.get(device, 0) + 1
    skip, add = set(skip), set(add)
    doors: list[dict[str, Any]] = []
    for row in rows:
        entity_id = row["entity_id"]
        device = row.get("device_id")
        by_rule = (
            row.get("device_class") in DOOR_CLASSES
            and not row.get("hidden")
            and per_device.get(device if isinstance(device, str) else "", 0) <= MAX_DEVICE_DOORS
            and not _has_appliance_word(entity_id, row.get("name"), row.get("device_name"))
        )
        watched = entity_id in add or (by_rule and entity_id not in skip)
        doors.append({"entity_id": entity_id, "name": row.get("name") or entity_id, "on": watched})
    doors.sort(key=lambda door: (not door["on"], str(door["name"]).lower(), door["entity_id"]))
    return doors[:MAX_DOORS]


def open_door(
    doors: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, float] | None],
    now: float,
    least: float = DOOR_OPEN_S,
) -> dict[str, Any] | None:
    """The watched door open longest, once it has been open for ``least``
    seconds. ``state_of`` gives a door's state and when it last changed."""
    best: dict[str, Any] | None = None
    for door in doors:
        if not door.get("on"):
            continue
        found = state_of(door["entity_id"])
        if found is None or found[0] != "on":
            continue
        seconds = int(now - found[1])
        if seconds >= least and (best is None or seconds > best["open_s"]):
            best = {"entity_id": door["entity_id"], "name": door["name"], "open_s": seconds}
    return best


def choice_after(skip: Iterable[str], add: Iterable[str], door: str, on: bool, by_rule: bool) -> tuple[list[str], list[str]]:
    """A person's lists after they turn ``door`` on or off. A door the rule
    already answers the same way needs no entry."""
    skip, add = set(skip) - {door}, set(add) - {door}
    if on and not by_rule:
        add.add(door)
    if not on and by_rule:
        skip.add(door)
    return sorted(skip), sorted(add)


def pause_ends(pause: Mapping[str, Any], entity_id: str, state: Any, attributes: Mapping[str, Any], unit: str) -> str | None:
    """What a state change means for a pause: ``"resume"`` (the door closed,
    or the room is too cold), ``"forget"`` (somebody set a mode by hand),
    ``"armed"`` (the thermostat is now off, as asked) or None.

    ``entity_id`` is the pause's door or its thermostat.
    """
    if entity_id == pause.get("door"):
        return "resume" if state == "off" else None
    if not isinstance(state, str) or state in _GONE:
        return None
    if state != "off":
        # Until the thermostat has gone off, a late report of the old mode
        # is not a person's hand.
        return "forget" if pause.get("armed") else None
    room = number(attributes.get("current_temperature"))
    if room is not None and room < FROST_FLOOR.get(unit, 50.0):
        return "resume"
    return None if pause.get("armed") else "armed"


# ── Home Assistant ────────────────────────────────────────────────────


class Comfort:
    """The pauses and the door choices, kept on disk, and the replies."""

    def __init__(self, hass: Any) -> None:
        from homeassistant.helpers.storage import Store

        self._hass = hass
        self._store = Store(hass, STORE_VERSION, STORE_KEY)
        self._paused: dict[str, dict[str, Any]] = {}
        self._doors: dict[str, dict[str, list[str]]] = {}
        self._unsub: Callable[[], None] | None = None
        self._cache: dict[tuple[str, str], tuple[float, list[Row], list[tuple[float, float | None]]]] = {}

    async def async_load(self) -> None:
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        paused = data.get("paused")
        if isinstance(paused, dict):
            self._paused = {
                key: dict(value)
                for key, value in paused.items()
                if isinstance(key, str) and isinstance(value, dict) and isinstance(value.get("door"), str)
            }
        doors = data.get("doors")
        if isinstance(doors, dict):
            for key, value in doors.items():
                if not isinstance(key, str) or not isinstance(value, dict):
                    continue
                self._doors[key] = {
                    name: [item for item in value.get(name, []) if isinstance(item, str)]
                    for name in ("skip", "add")
                }

    def _serialize(self) -> dict[str, Any]:
        return {"paused": self._paused, "doors": self._doors}

    def _save(self) -> None:
        self._store.async_delay_save(self._serialize, 1.0)

    async def async_shutdown(self) -> None:
        """Stops watching and writes now, so an unload inside the save's
        delay keeps a pause or a door choice just made."""
        if self._unsub is not None:
            self._unsub()
            self._unsub = None
        await self._store.async_save(self._serialize())

    def async_start(self) -> Callable[[], None]:
        """Watches the paused thermostats and their doors. A door that
        closed while Home Assistant was down ends its pause now."""
        self._arm()
        for entity_id, pause in list(self._paused.items()):
            door = self._hass.states.get(pause["door"])
            if door is not None and door.state == "off":
                self._hass.async_create_task(self._async_resume(entity_id), name="wrist_assistant_comfort_resume")

        def stop() -> None:
            if self._unsub is not None:
                self._unsub()
                self._unsub = None

        return stop

    def _arm(self) -> None:
        from homeassistant.helpers.event import async_track_state_change_event

        if self._unsub is not None:
            self._unsub()
            self._unsub = None
        watched = set(self._paused) | {pause["door"] for pause in self._paused.values()}
        if watched:
            self._unsub = async_track_state_change_event(self._hass, sorted(watched), self._changed)

    def _unit(self) -> str:
        unit = getattr(self._hass.config.units, "temperature_unit", "°C")
        return "°F" if unit == "°F" else "°C"

    def _changed(self, event: Any) -> None:
        changed = event.data.get("entity_id")
        new = event.data.get("new_state")
        if new is None or not isinstance(changed, str):
            return
        for entity_id, pause in list(self._paused.items()):
            if changed not in (entity_id, pause.get("door")):
                continue
            what = pause_ends(pause, changed, new.state, new.attributes, self._unit())
            if what == "armed":
                pause["armed"] = True
                self._save()
            elif what == "forget":
                self._paused.pop(entity_id, None)
                self._arm()
                self._save()
            elif what == "resume":
                self._hass.async_create_task(self._async_resume(entity_id), name="wrist_assistant_comfort_resume")

    async def _async_resume(self, entity_id: str, context: Any = None) -> bool:
        """Puts the kept mode back. The pause is dropped first, so the
        thermostat's own change is not read as a hand."""
        from homeassistant.core import Context

        pause = self._paused.pop(entity_id, None)
        if pause is None:
            return False
        self._arm()
        self._save()
        back = pause.get("back")
        if not isinstance(back, str) or back in _GONE or back == "off":
            return True
        try:
            await self._hass.services.async_call(
                "climate",
                "set_hvac_mode",
                {"entity_id": entity_id, "hvac_mode": back},
                blocking=True,
                context=context or Context(user_id=pause.get("user_id")),
            )
        except Exception as err:  # noqa: BLE001 (the pause is over either way)
            _LOGGER.warning("Comfort: could not put %s back to %s: %s", entity_id, back, err)
            return False
        return True

    # ── doors ─────────────────────────────────────────────────────────

    def _door_rows(self, user: Any) -> list[dict[str, Any]]:
        from homeassistant.auth.permissions.const import POLICY_READ
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        entities = er.async_get(self._hass)
        devices = dr.async_get(self._hass)
        rows: list[dict[str, Any]] = []
        for state in self._hass.states.async_all("binary_sensor"):
            device_class = state.attributes.get("device_class")
            if device_class not in ADDABLE_CLASSES:
                continue
            if user is not None and not user.permissions.check_entity(state.entity_id, POLICY_READ):
                continue
            entry = entities.async_get(state.entity_id)
            device = devices.async_get(entry.device_id) if entry is not None and entry.device_id else None
            rows.append(
                {
                    "entity_id": state.entity_id,
                    "name": state.attributes.get("friendly_name") or state.entity_id,
                    "device_class": device_class,
                    "device_id": entry.device_id if entry is not None else None,
                    "device_name": (device.name_by_user or device.name) if device is not None else None,
                    "disabled": entry is not None and entry.disabled_by is not None,
                    "hidden": entry is not None and entry.hidden_by is not None,
                }
            )
        return rows

    def _door_choice(self, entity_id: str) -> tuple[list[str], list[str]]:
        choice = self._doors.get(entity_id, {})
        return choice.get("skip", []), choice.get("add", [])

    def _doors_of(self, entity_id: str, user: Any) -> list[dict[str, Any]]:
        skip, add = self._door_choice(entity_id)
        return door_list(self._door_rows(user), skip, add)

    def _door_state(self, door: str) -> tuple[str, float] | None:
        state = self._hass.states.get(door)
        return None if state is None else (state.state, state.last_changed.timestamp())

    # ── the replies ───────────────────────────────────────────────────

    async def _user(self, user_id: str | None, entity_id: Any, control: bool = False) -> Any:
        from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ

        if not isinstance(entity_id, str) or not entity_id.startswith("climate."):
            raise ComfortError("invalid", "entity_id must be a climate entity")
        if self._hass.states.get(entity_id) is None:
            raise ComfortError("not_found", "no such entity")
        if user_id is None:
            return None
        user = await self._hass.auth.async_get_user(user_id)
        policy = POLICY_CONTROL if control else POLICY_READ
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, policy):
            raise ComfortError("not_permitted", "this user may not do that")
        return user

    def _outside_entity(self) -> str | None:
        for entity_id in weather_order(state.entity_id for state in self._hass.states.async_all("weather")):
            state = self._hass.states.get(entity_id)
            if state is not None and number(state.attributes.get("temperature")) is not None:
                return entity_id
        return None

    def _outside_now(self, weather: str | None, unit: str) -> float | None:
        state = self._hass.states.get(weather) if weather else None
        value = number(state.attributes.get("temperature")) if state is not None else None
        if value is None or state is None:
            return None
        return convert_temp(value, state.attributes.get("temperature_unit"), unit)

    async def _async_rows(
        self, entity_id: str, weather: str | None, key: str, now: float, unit: str
    ) -> tuple[list[Row], list[tuple[float, float | None]]]:
        """The thermostat's and the weather's history over the range, from
        the recorder, kept for ``CACHE_S``."""
        cached = self._cache.get((entity_id, key))
        if cached is not None and cached[0] > now:
            return cached[1], cached[2]
        rows: list[Row] = []
        outside: list[tuple[float, float | None]] = []
        if "recorder" in self._hass.config.components:
            from datetime import UTC, datetime
            from functools import partial

            from homeassistant.components.recorder import get_instance
            from homeassistant.components.recorder.history import get_significant_states

            step, steps = RANGES[key]
            span = max(step * steps, RATE_WINDOW_S)
            start = datetime.fromtimestamp(now - span, UTC)
            ids = [entity_id] + ([weather] if weather else [])
            try:
                found = await get_instance(self._hass).async_add_executor_job(
                    partial(
                        get_significant_states,
                        self._hass,
                        start,
                        None,
                        ids,
                        include_start_time_state=True,
                        significant_changes_only=False,
                        minimal_response=False,
                        no_attributes=False,
                    )
                )
            except Exception as err:  # noqa: BLE001 (no chart is better than no reply)
                _LOGGER.warning("Comfort: could not read the history of %s: %s", entity_id, err)
                found = {}
            for state in found.get(entity_id, []) or []:
                when = getattr(state, "last_updated", None)
                if when is not None:
                    rows.append(read_row(when.timestamp(), state.state, state.attributes))
            for state in (found.get(weather, []) if weather else []) or []:
                when = getattr(state, "last_updated", None)
                value = number(state.attributes.get("temperature"))
                if when is None:
                    continue
                if value is not None:
                    value = convert_temp(value, state.attributes.get("temperature_unit"), unit)
                outside.append((when.timestamp(), value))
            rows.sort(key=lambda row: row.at)
            outside.sort(key=lambda point: point[0])
        self._cache[(entity_id, key)] = (now + CACHE_S[key], rows, outside)
        if len(self._cache) > 24:
            for stale in [item for item, value in self._cache.items() if value[0] <= now]:
                self._cache.pop(stale, None)
        return rows, outside

    async def async_get(self, entity_id: Any, key: Any, user_id: str | None) -> dict[str, Any]:
        """The ``comfort_get`` reply's fields beside ``ok``."""
        import time

        user = await self._user(user_id, entity_id)
        if key is not None and key not in RANGES:
            raise ComfortError("invalid", "range must be h6, h24 or d7")
        now = time.time()
        unit = self._unit()
        state = self._hass.states.get(entity_id)
        live = read_row(now, state.state, state.attributes)
        weather = self._outside_entity()
        rows, outside = await self._async_rows(entity_id, weather, key or "h24", now, unit)
        # The state now ends the history, so the last point is never stale.
        rows = [row for row in rows if row.at < now] + [live]
        outside_now = self._outside_now(weather, unit)
        outside = [point for point in outside if point[0] < now] + [(now, outside_now)]
        day_spans = run_spans(rows, now - RATE_WINDOW_S, now)

        def rate_of(kind: str) -> float | None:
            return degrees_per_minute(rows, day_spans, kind, unit)

        doors = self._doors_of(entity_id, user)
        pause = self._paused.get(entity_id)
        paused: dict[str, Any] | None = None
        door: dict[str, Any] | None = None
        if pause is not None:
            named = next((item["name"] for item in doors if item["entity_id"] == pause["door"]), None)
            paused = {"door": pause["door"], "name": named or pause.get("name") or pause["door"], "since": pause.get("since")}
        elif live.action is not None:
            door = open_door(doors, self._door_state, now)
            if door is not None:
                modes = state.attributes.get("hvac_modes")
                door["can_pause"] = isinstance(modes, (list, tuple)) and "off" in modes
        reply: dict[str, Any] = {
            "entity_id": entity_id,
            "unit": unit,
            "now": now_dict(live, rate_of, outside_now),
            "door": door,
            "paused": paused,
            "doors": sum(1 for item in doors if item["on"]),
        }
        if key is not None:
            reply.update(chart_dict(key, rows, outside, now, unit))
        return reply

    async def async_pause(self, entity_id: Any, user_id: str | None, context: Any) -> dict[str, Any]:
        """Turns the thermostat off for the open door and keeps its mode."""
        import time

        user = await self._user(user_id, entity_id, control=True)
        state = self._hass.states.get(entity_id)
        modes = state.attributes.get("hvac_modes")
        if state.state in _GONE or state.state == "off" or not isinstance(modes, (list, tuple)) or "off" not in modes:
            raise ComfortError("cannot_pause", "this thermostat cannot be paused now")
        if entity_id in self._paused:
            raise ComfortError("paused", "the heat is paused already")
        now = time.time()
        door = open_door(self._doors_of(entity_id, user), self._door_state, now, least=0)
        if door is None:
            raise ComfortError("no_door", "no watched door or window is open")
        self._paused[entity_id] = {
            "door": door["entity_id"],
            "name": door["name"],
            "back": state.state,
            "since": int(now),
            "user_id": user_id,
            "armed": False,
        }
        self._arm()
        self._save()
        try:
            await self._hass.services.async_call(
                "climate", "set_hvac_mode", {"entity_id": entity_id, "hvac_mode": "off"},
                blocking=True, context=context,
            )
        except Exception as err:  # noqa: BLE001
            self._paused.pop(entity_id, None)
            self._arm()
            self._save()
            raise ComfortError("failed", "the thermostat did not turn off") from err
        return await self.async_get(entity_id, None, user_id)

    async def async_resume(self, entity_id: Any, user_id: str | None, context: Any) -> dict[str, Any]:
        """Puts the mode back before the door closes."""
        await self._user(user_id, entity_id, control=True)
        if entity_id not in self._paused:
            raise ComfortError("not_paused", "the heat is not paused")
        if not await self._async_resume(entity_id, context):
            raise ComfortError("failed", "the thermostat did not turn back on")
        return await self.async_get(entity_id, None, user_id)

    async def async_doors(self, entity_id: Any, user_id: str | None) -> dict[str, Any]:
        """Every door and window, with whether this thermostat watches it."""
        user = await self._user(user_id, entity_id)
        doors = self._doors_of(entity_id, user)
        for door in doors:
            found = self._hass.states.get(door["entity_id"])
            door["open"] = found is not None and found.state == "on"
        return {"entity_id": entity_id, "doors": doors}

    async def async_set_door(self, entity_id: Any, door: Any, on: Any, user_id: str | None) -> dict[str, Any]:
        """A person's choice for one door, kept over the rule."""
        user = await self._user(user_id, entity_id, control=True)
        if not isinstance(on, bool):
            raise ComfortError("invalid", "on must be true or false")
        rows = self._door_rows(user)
        if not isinstance(door, str) or all(row["entity_id"] != door for row in rows):
            raise ComfortError("invalid", "door is not a door or a window")
        by_rule = next((item["on"] for item in door_list(rows) if item["entity_id"] == door), False)
        skip, add = choice_after(*self._door_choice(entity_id), door, on, by_rule)
        if skip or add:
            self._doors[entity_id] = {"skip": skip, "add": add}
        else:
            self._doors.pop(entity_id, None)
        self._save()
        return await self.async_doors(entity_id, user_id)
