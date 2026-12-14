"""Live watts: what a plug, light or fan draws now, its day and today's kWh.

A plug tile reads "On · 480 W", and its control shows the watts now, a chart
of the last 24 hours and today's kWh. Capability ``live_watts``.

Links. A ``switch``, ``light`` or ``fan`` is linked to the sensors of its own
Home Assistant device (through the entity registry's ``device_id``), never
disabled ones:

- power: a ``sensor`` of device class ``power`` in ``W`` or ``kW``;
- energy: a ``sensor`` of device class ``energy`` in ``kWh`` or ``Wh``.

A device with one switch, light or fan (one with no entity category) and one
such sensor links the two. A device with more of either links only by name:
the sensor's friendly name, its registry name or its object id starts with
the switch's own (case and punctuation aside, with or without the device's
name before it), followed by the end or a word break, and the closest such
name wins. No match is no link, so a power strip's one total meter never
shows on each outlet. Energy follows the same rule on its own. The links are
kept until the entity or device registry changes (:class:`LiveWatts`).

Rounding (:func:`round_watts`): under 10 W to 0.1 W, under 1000 W to a whole
watt, else to 10 W. kW is read as W. A sensor that is unavailable, unknown
or not a number gives no value.

The delta. Every reply with a body, to a device that subscribes to at least
one linked entity, carries ``watts``: ``{"<switch entity_id>": W}`` for each
such entity whose power sensor has a value (an empty object when none has).
A device with no linked entity gets no key. The power sensors are never
added to the device's entity list, so they never ride the events.

The wake (:func:`should_wake`, :class:`WattsGate`). A power sensor's change
wakes the parked poll of each device subscribed to its switch only when the
new rounded value differs from the last one that device was sent by at
least 10% and at least 2 W, or crosses 0.5 W either way (off to running,
running to idle). At most one such wake per device per 10 seconds; a change
the limit holds back is looked at again when the 10 seconds are up, and any
reply before then carries it anyway.

``power_get`` (``{entity_id}``), :func:`async_power`: ``{"entity_id",
"power_entity", "energy_entity" | null, "w" | null, "today_kwh" | null,
"series": [[epoch_seconds, W], ...]}``. ``series`` is 48 half hour averages
over the last 24 hours, oldest first, each slot starting on the hour or the
half hour; a slot with no reading (before the sensor's first, or spent
offline) is left out. ``today_kwh`` is the energy sensor's change since local
midnight, from the recorder's statistics when it has them, else from its
state history, rounded to 0.01.

Everything above :class:`LiveWatts` is pure and tested without Home
Assistant.
"""

from __future__ import annotations

import logging
import math
import re
from collections.abc import Callable, Collection, Iterable, Mapping
from typing import Any, NamedTuple

_LOGGER = logging.getLogger(__name__)

SWITCH_DOMAINS = frozenset({"switch", "light", "fan"})
# Each unit and what one of it is in watts, or in kWh.
# Read without case, so a Tuya meter's "Watts" counts as W.
POWER_UNITS = {"w": 1.0, "watt": 1.0, "watts": 1.0, "kw": 1000.0}
ENERGY_UNITS = {"wh": 0.001, "kwh": 1.0}
# Entities that only stand for another one on the same device, such as a
# switch shown as a light ("Change device type"): never a second outlet.
WRAPPER_PLATFORMS = frozenset({"switch_as_x", "group", "template"})


def unit_factor(unit: Any, units: Mapping[str, float]) -> float | None:
    """What one ``unit`` is in watts (or kWh), or None for another unit."""
    if not isinstance(unit, str):
        return None
    return units.get(unit.strip().lower())

# The wake rule.
WAKE_SHARE = 0.10
WAKE_MIN_W = 2.0
RUNNING_W = 0.5
WAKE_INTERVAL_S = 10.0

# power_get's chart.
SERIES_SLOTS = 48
SLOT_SECONDS = 30 * 60
# A drop of more than this share of the last reading is a meter that started
# again from zero; a smaller one is noise.
RESET_SHARE = 0.10

# Registry changes that can move a link.
_LINK_DOMAINS = frozenset({"sensor", *SWITCH_DOMAINS})


class Link(NamedTuple):
    """A switch's sensors, None where it has none."""

    power: str | None
    energy: str | None


class PowerError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


# ── numbers ───────────────────────────────────────────────────────────


def _half_up(value: float) -> int:
    """Rounds half away from zero, as people do (Python's round does not)."""
    return math.floor(abs(value) + 0.5) * (1 if value >= 0 else -1)


def round_watts(watts: float) -> float | int:
    """Under 10 W to 0.1 W, under 1000 W to a whole watt, else to 10 W."""
    size = abs(watts)
    if size < 10:
        return _half_up(watts * 10) / 10 + 0.0
    if size < 1000:
        return _half_up(watts)
    return _half_up(watts / 10) * 10


def number(raw: Any) -> float | None:
    """A state as a finite number, or None."""
    if raw is None or isinstance(raw, bool):
        return None
    try:
        value = float(raw)
    except (TypeError, ValueError):
        return None
    return value if math.isfinite(value) else None


def watts_of(state: Any, unit: Any) -> float | int | None:
    """A power sensor's state as rounded watts, or None."""
    factor = unit_factor(unit, POWER_UNITS)
    value = number(state)
    if factor is None or value is None:
        return None
    return round_watts(value * factor)


def should_wake(last: float | None, new: float | None) -> bool:
    """Whether a new rounded value is worth waking a device for, against the
    last one it was sent (None when it was sent none)."""
    if new is None:
        return False
    if last is None:
        return True
    if (abs(last) >= RUNNING_W) != (abs(new) >= RUNNING_W):
        return True
    moved = abs(new - last)
    return moved >= WAKE_MIN_W and moved >= WAKE_SHARE * abs(last)


def energy_increase(readings: Iterable[float]) -> float | None:
    """How much a meter rose over its readings, oldest first, the first being
    where it stood at the start. A drop of more than ``RESET_SHARE`` is a
    meter that started again from zero; a smaller one is noise and ignored.
    None with no reading."""
    total = 0.0
    last: float | None = None
    for value in readings:
        if last is None:
            last = value
            continue
        if value >= last:
            total += value - last
            last = value
        elif value < last * (1 - RESET_SHARE):
            total += max(value, 0.0)
            last = value
    return None if last is None else total


# ── links ─────────────────────────────────────────────────────────────


def _norm(raw: Any) -> str:
    """A name for comparing: lower case, words split by single spaces."""
    if not isinstance(raw, str):
        return ""
    return re.sub(r"[\W_]+", " ", raw.casefold()).strip()


def _without(name: str, prefix: str) -> str:
    """``name`` without ``prefix`` and the word break after it, else ""."""
    if prefix and name.startswith(prefix + " "):
        return name[len(prefix) + 1 :]
    return ""


def names_of(row: Mapping[str, Any], device_name: str | None) -> set[str]:
    """Every name a registry row may be matched by: its friendly name, its
    registry name and its object id, each with and without the device's
    name before it."""
    device = _norm(device_name)
    names: set[str] = set()
    object_id = row["entity_id"].split(".", 1)[-1]
    for raw in (row.get("name"), row.get("own_name"), object_id):
        name = _norm(raw)
        if not name:
            continue
        names.add(name)
        if rest := _without(name, device):
            names.add(rest)
    return names


def name_distance(switch_names: Collection[str], sensor_names: Collection[str]) -> int | None:
    """How many characters a sensor's closest name runs past a switch's
    name it starts with (at a word break), or None when none does."""
    best: int | None = None
    for own in switch_names:
        for name in sensor_names:
            if name == own:
                distance = 0
            elif name.startswith(own + " "):
                distance = len(name) - len(own)
            else:
                continue
            if best is None or distance < best:
                best = distance
    return best


def _is_sensor(row: Mapping[str, Any], device_class: str, units: Mapping[str, float]) -> bool:
    return (
        domain_of(row["entity_id"]) == "sensor"
        and not row.get("disabled")
        and row.get("device_class") == device_class
        and unit_factor(row.get("unit"), units) is not None
    )


def _pick(
    asked: Mapping[str, Any],
    candidates: list[Mapping[str, Any]],
    alone: bool,
    device_name: str | None,
) -> str | None:
    if not candidates:
        return None
    if alone and len(candidates) == 1:
        return candidates[0]["entity_id"]
    own = names_of(asked, device_name)
    best: tuple[int, str] | None = None
    for row in candidates:
        distance = name_distance(own, names_of(row, device_name))
        if distance is None:
            continue
        key = (distance, row["entity_id"])
        if best is None or key < best:
            best = key
    return best[1] if best is not None else None


def pick_links(asked: str, rows: Iterable[Mapping[str, Any]], device_name: str | None = None) -> Link:
    """The power and energy sensors of ``asked`` among its device's registry
    rows.

    Each row is ``{"entity_id", "disabled", "category", "device_class",
    "unit", "name" (friendly), "own_name" (the registry's, without the
    device)}``. A switch, light or fan with an entity category (a child lock,
    an LED setting) does not count as one of the device's switches.
    """
    rows = [row for row in rows if isinstance(row.get("entity_id"), str)]
    own = next((row for row in rows if row["entity_id"] == asked), None)
    if own is None or own.get("disabled") or domain_of(asked) not in SWITCH_DOMAINS:
        return Link(None, None)
    switches = [
        row
        for row in rows
        if domain_of(row["entity_id"]) in SWITCH_DOMAINS
        and not row.get("disabled")
        and (row["entity_id"] == asked or not row.get("category"))
        and row.get("platform") not in WRAPPER_PLATFORMS
    ]
    # A wrapper asked for itself stands for the device's one outlet.
    alone = len(switches) == 1 or (not switches and own.get("platform") in WRAPPER_PLATFORMS)
    powers = [row for row in rows if _is_sensor(row, "power", POWER_UNITS)]
    energies = [row for row in rows if _is_sensor(row, "energy", ENERGY_UNITS)]
    return Link(
        _pick(own, powers, alone, device_name),
        _pick(own, energies, alone, device_name),
    )


# ── the wake ──────────────────────────────────────────────────────────

WAKE = "wake"
HOLD = "hold"


class WattsGate:
    """What each device was last sent and when it was last woken for watts.

    Times are the caller's (the loop's clock), so this is tested without one.
    """

    def __init__(self, interval: float = WAKE_INTERVAL_S) -> None:
        self.interval = interval
        # watch_id → switch → the value its last reply with a body carried
        # (None for a linked switch it was sent no value for).
        self.sent: dict[str, dict[str, float | int | None]] = {}
        self.last_wake: dict[str, float] = {}
        # Devices woken for watts whose reply has not gone out yet.
        self.due: set[str] = set()

    def note_sent(self, watch_id: str, watts: Mapping[str, float | int], linked: Iterable[str]) -> None:
        """A reply with a body carried ``watts`` for the ``linked`` switches."""
        self.sent[watch_id] = {switch: watts.get(switch) for switch in linked}
        self.due.discard(watch_id)

    def consider(self, watch_id: str, switch: str, value: float | None, now: float) -> str | None:
        """``WAKE`` to wake the device now, ``HOLD`` when the limit holds a
        wake back (see :meth:`next_at`), None when there is nothing to do."""
        if not should_wake(self.sent.get(watch_id, {}).get(switch), value):
            return None
        if watch_id in self.due:
            return None
        last = self.last_wake.get(watch_id)
        if last is not None and now - last < self.interval:
            return HOLD
        self.last_wake[watch_id] = now
        self.due.add(watch_id)
        return WAKE

    def next_at(self, watch_id: str) -> float:
        """When a held back wake may go."""
        return self.last_wake.get(watch_id, 0.0) + self.interval

    def forget(self, watch_id: str) -> None:
        self.sent.pop(watch_id, None)
        self.last_wake.pop(watch_id, None)
        self.due.discard(watch_id)


# ── on a real Home Assistant ──────────────────────────────────────────


class LiveWatts:
    """The links, ``watts`` on the delta and the wake, for one coordinator.

    The coordinator hands each state change to :meth:`note_state` and asks
    :meth:`watts_for` while it stamps a reply with a body. Nothing is read
    until setup calls :meth:`async_start`.
    """

    def __init__(self, hass: Any) -> None:
        self._hass = hass
        self.gate = WattsGate()
        self._links: dict[str, Link] = {}
        # power sensor → the switches linked to it.
        self._by_power: dict[str, set[str]] = {}
        # The registry moved since the links of the subscribed switches were
        # last made: made again at the next power reading.
        self._dirty = False
        self._started = False
        self._timers: dict[str, Any] = {}
        self._sessions: Callable[[], Iterable[tuple[str, Collection[str]]]] = lambda: ()
        self._wake: Callable[[str], None] = lambda _watch_id: None

    def bind(
        self,
        sessions: Callable[[], Iterable[tuple[str, Collection[str]]]],
        wake: Callable[[str], None],
    ) -> None:
        """Each device's subscribed entities, and how to wake its poll."""
        self._sessions = sessions
        self._wake = wake

    def async_start(self) -> Callable[[], None]:
        """Listens to the registries; returns what stops it all."""
        unsubs = [
            self._hass.bus.async_listen("entity_registry_updated", self._entity_registry_updated),
            self._hass.bus.async_listen("device_registry_updated", self._device_registry_updated),
        ]
        self._started = True

        def stop() -> None:
            self._started = False
            for unsub in unsubs:
                unsub()
            for timer in self._timers.values():
                timer.cancel()
            self._timers.clear()

        return stop

    # ── the links ──

    def invalidate(self) -> None:
        self._links.clear()
        self._by_power.clear()
        self._dirty = True

    def _entity_registry_updated(self, event: Any) -> None:
        data = getattr(event, "data", {}) or {}
        for key in ("entity_id", "old_entity_id"):
            entity_id = data.get(key)
            if isinstance(entity_id, str) and domain_of(entity_id) in _LINK_DOMAINS:
                self.invalidate()
                return

    def _device_registry_updated(self, _event: Any) -> None:
        self.invalidate()

    def _remember(self, entity_id: str, link: Link) -> Link:
        self._links[entity_id] = link
        if link.power is not None:
            self._by_power.setdefault(link.power, set()).add(entity_id)
        return link

    def link(self, entity_id: str) -> Link:
        """The entity's link, made from the registries on first ask."""
        found = self._links.get(entity_id)
        if found is not None:
            return found
        try:
            link = self._make_link(entity_id)
        except Exception:  # a registry read must not fail a poll
            _LOGGER.debug("Could not link %s to its meters", entity_id, exc_info=True)
            link = Link(None, None)
        return self._remember(entity_id, link)

    def _make_link(self, entity_id: str) -> Link:
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        if domain_of(entity_id) not in SWITCH_DOMAINS:
            return Link(None, None)
        entities = er.async_get(self._hass)
        own = entities.async_get(entity_id)
        if own is None or not own.device_id or own.disabled_by is not None:
            return Link(None, None)
        device = dr.async_get(self._hass).async_get(own.device_id)
        device_name = None
        if device is not None:
            device_name = device.name_by_user or device.name
        rows = [self._row(item) for item in er.async_entries_for_device(entities, own.device_id)]
        return pick_links(entity_id, rows, device_name)

    def _row(self, item: Any) -> dict[str, Any]:
        state = self._hass.states.get(item.entity_id)
        attributes = state.attributes if state is not None else {}
        own_name = item.name or item.original_name
        return {
            "entity_id": item.entity_id,
            "disabled": item.disabled_by is not None,
            "category": getattr(item.entity_category, "value", item.entity_category),
            "platform": item.platform,
            "device_class": item.device_class or item.original_device_class or attributes.get("device_class"),
            "unit": attributes.get("unit_of_measurement") if state is not None else item.unit_of_measurement,
            "name": attributes.get("friendly_name"),
            "own_name": own_name if isinstance(own_name, str) else None,
        }

    def _relink(self) -> None:
        self._dirty = False
        for _watch_id, entities in self._sessions():
            for entity_id in entities:
                if domain_of(entity_id) in SWITCH_DOMAINS:
                    self.link(entity_id)

    # ── the delta ──

    def watts_of_switch(self, entity_id: str) -> float | int | None:
        power = self.link(entity_id).power
        state = self._hass.states.get(power) if power is not None else None
        if state is None:
            return None
        return watts_of(state.state, state.attributes.get("unit_of_measurement"))

    def watts_for(self, watch_id: str, entities: Iterable[str]) -> dict[str, float | int] | None:
        """``watts`` for a reply with a body to this device, None when it
        subscribes to no linked entity. Noted as sent."""
        if not self._started:
            return None
        linked: list[str] = []
        watts: dict[str, float | int] = {}
        for entity_id in entities:
            if domain_of(entity_id) not in SWITCH_DOMAINS or self.link(entity_id).power is None:
                continue
            linked.append(entity_id)
            value = self.watts_of_switch(entity_id)
            if value is not None:
                watts[entity_id] = value
        self.gate.note_sent(watch_id, watts, linked)
        return watts if linked else None

    def wake_due(self, watch_id: str) -> bool:
        """Whether a wake for watts is owed a reply."""
        return watch_id in self.gate.due

    def note_state(self, entity_id: str, state: Any) -> None:
        """Every state change in the house: a linked power sensor's may wake
        the devices subscribed to its switch."""
        if not self._started or not entity_id.startswith("sensor."):
            return
        if self._dirty:
            self._relink()
        switches = self._by_power.get(entity_id)
        if not switches:
            return
        value = None
        if state is not None:
            value = watts_of(state.state, state.attributes.get("unit_of_measurement"))
        now = self._hass.loop.time()
        for watch_id, entities in list(self._sessions()):
            for switch in switches:
                if switch in entities:
                    self._consider(watch_id, switch, value, now)

    def _consider(self, watch_id: str, switch: str, value: float | None, now: float) -> None:
        verdict = self.gate.consider(watch_id, switch, value, now)
        if verdict == WAKE:
            self._wake(watch_id)
        elif verdict == HOLD and watch_id not in self._timers:
            self._timers[watch_id] = self._hass.loop.call_at(
                self.gate.next_at(watch_id), self._look_again, watch_id
            )

    def _look_again(self, watch_id: str) -> None:
        """The limit is up: wake for a held back change still unsent."""
        self._timers.pop(watch_id, None)
        if not self._started:
            return
        now = self._hass.loop.time()
        for found_id, entities in list(self._sessions()):
            if found_id != watch_id:
                continue
            for switch in entities:
                if domain_of(switch) in SWITCH_DOMAINS and self.link(switch).power is not None:
                    self._consider(watch_id, switch, self.watts_of_switch(switch), now)
            return

    def forget(self, watch_id: str) -> None:
        """A session that ended or a device paired again."""
        self.gate.forget(watch_id)
        timer = self._timers.pop(watch_id, None)
        if timer is not None:
            timer.cancel()


# ── power_get ─────────────────────────────────────────────────────────


def slot_series(
    values: list[float | None],
    start_ts: float,
    slots: int = SERIES_SLOTS,
    slot_seconds: int = SLOT_SECONDS,
) -> list[list[float | int]]:
    """``history_series.bucket_series``'s slots as ``[[start, W], ...]``.

    That function drops the leading slots with nothing before them and gives
    None for a slot spent offline; both are left out here.
    """
    first = slots - len(values)
    series: list[list[float | int]] = []
    for index, value in enumerate(values):
        if value is None:
            continue
        series.append([int(start_ts + (first + index) * slot_seconds), round_watts(value)])
    return series


async def async_power(hass: Any, live_watts: LiveWatts | None, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``power_get`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    if not isinstance(entity_id, str) or "." not in entity_id:
        raise PowerError("invalid", "entity_id is required")
    if domain_of(entity_id) not in SWITCH_DOMAINS or hass.states.get(entity_id) is None:
        raise PowerError("no_power", "no power meter is linked to this entity")
    user = None
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise PowerError("not_permitted", "this user may not read that entity")

    def may_read(target: str | None) -> bool:
        return target is not None and (user is None or bool(user.permissions.check_entity(target, POLICY_READ)))

    finder = live_watts if live_watts is not None else LiveWatts(hass)
    link = finder.link(entity_id)
    power = link.power if may_read(link.power) else None
    if power is None:
        raise PowerError("no_power", "no power meter is linked to this entity")
    energy = link.energy if may_read(link.energy) else None

    state = hass.states.get(power)
    unit = state.attributes.get("unit_of_measurement") if state is not None else None
    w = watts_of(state.state, unit) if state is not None else None
    series: list[list[float | int]] = []
    today_kwh: float | None = None
    if "recorder" in hass.config.components:
        series = await _async_series(hass, power, unit_factor(unit, POWER_UNITS) or 1.0)
        if energy is not None:
            today_kwh = await _async_today_kwh(hass, energy)
    return {
        "entity_id": entity_id,
        "power_entity": power,
        "energy_entity": energy,
        "w": w,
        "today_kwh": today_kwh,
        "series": series,
    }


async def _async_series(hass: Any, power: str, factor: float) -> list[list[float | int]]:
    """48 half hour averages of the power sensor, in W."""
    from datetime import UTC, datetime, timedelta
    from functools import partial

    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.history import state_changes_during_period

    from .history_series import bucket_series, outage_intervals

    now_ts = datetime.now(UTC).timestamp()
    end_ts = math.ceil(now_ts / SLOT_SECONDS) * SLOT_SECONDS
    end = datetime.fromtimestamp(end_ts, UTC)
    start = end - timedelta(seconds=SERIES_SLOTS * SLOT_SECONDS)
    try:
        rows = await get_instance(hass).async_add_executor_job(
            partial(state_changes_during_period, hass, start, datetime.now(UTC), power, no_attributes=True)
        )
    except Exception as err:  # noqa: BLE001 (no chart is better than no reply)
        _LOGGER.warning("Could not read the power history of %s: %s", power, err)
        return []
    anchor: float | None = None
    samples: list[tuple[datetime, float]] = []
    recorded: list[tuple[datetime, str]] = []
    for row in rows.get(power, []) or []:
        when = getattr(row, "last_changed", None)
        text = getattr(row, "state", None)
        if when is None:
            continue
        if isinstance(text, str):
            recorded.append((when, text))
        value = number(text)
        if value is None:
            continue
        if when < start:
            anchor = value * factor
        else:
            samples.append((when, value * factor))
    values = bucket_series(samples, start, end, SERIES_SLOTS, anchor, outage_intervals(recorded, start, end))
    return slot_series(values, start.timestamp())


async def _async_today_kwh(hass: Any, energy: str) -> float | None:
    """The energy sensor's change since local midnight, in kWh."""
    from functools import partial

    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.history import state_changes_during_period
    from homeassistant.components.recorder.statistics import statistic_during_period
    from homeassistant.util import dt as dt_util

    recorder = get_instance(hass)
    midnight = dt_util.start_of_local_day()
    now = dt_util.utcnow()
    try:
        found = await recorder.async_add_executor_job(
            partial(
                statistic_during_period,
                hass,
                start_time=midnight,
                end_time=now,
                statistic_id=energy,
                types={"change"},
                units={"energy": "kWh"},
            )
        )
        change = number((found or {}).get("change"))
        if change is not None:
            return round(change, 2) + 0.0
    except Exception as err:  # noqa: BLE001 (the history below may still answer)
        _LOGGER.debug("No statistics for %s: %s", energy, err)
    state = hass.states.get(energy)
    factor = unit_factor(state.attributes.get("unit_of_measurement"), ENERGY_UNITS) if state is not None else None
    if factor is None:
        return None
    try:
        rows = await recorder.async_add_executor_job(
            partial(state_changes_during_period, hass, midnight, now, energy, no_attributes=True)
        )
    except Exception as err:  # noqa: BLE001
        _LOGGER.warning("Could not read the energy history of %s: %s", energy, err)
        return None
    readings = [value for row in rows.get(energy, []) or [] if (value := number(getattr(row, "state", None))) is not None]
    rise = energy_increase(readings)
    return None if rise is None else round(rise * factor, 2) + 0.0
