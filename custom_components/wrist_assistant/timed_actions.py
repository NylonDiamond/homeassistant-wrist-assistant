"""Timers: turn a light, fan or switch off or on after a set time.

The app's Timer (app repo ``docs/just_for_a_while_plan_2026-11.md``). A device
asks with the signed ``timed_action_start``: an entity, a number of minutes and
the end action, ``off`` or ``on``. The entity is set to the other state now if
it is not there yet, and Home Assistant sets it to the end state when the time
is up, whether or not any app is open. One timer per entity; a new start
replaces the old one.

Timers are kept on disk, so a restart never loses an ending: at setup each one
is scheduled again, and one already past runs once Home Assistant has started.
A timer whose entity reaches its end state some other way (a person turns the
light off by hand) is dropped then, and one that ends on an entity already in
its end state does nothing.

An ending whose call fails (a mesh hiccup, a cloud light offline) is tried
again after 10 s, 1 min and 5 min, each time only while the entity is not in
its end state and no new timer took its place. The ring goes at the first try.
Once every try failed, the event says ``failed``. The tries are kept in memory
only, so a restart drops the ones left.

A start that replaces a running timer and whose call fails puts the old timer
back, as it was on disk, so nothing changed.

The running timers ride every delta reply with a body as ``timers``
(``{entity_id: {"ends_at", "end", "started_at", "at"?}}``, epoch
seconds; ``started_at`` moves on a change, for the ring's length), and any
change wakes every parked poll, so the tiles draw their ring from one end time
and never poll for it.

Locks, covers, valves and vacuums have a timer too (app repo
``docs/timer_more_kinds_plan_2026-12.md``), each with its own two ends:
``lock`` and ``unlock``, ``close`` and ``open``, ``dock`` and ``start``
(``END_TABLE``). For these a start never does anything now: the thing acts
only when the time is up, so no timer ever unlocks a door or opens a garage
at the tap. A start whose entity is already at the end picked (Lock on a
locked door) would do nothing, so it is refused ``already_there``. A timer started with ``until`` carries ``"at": true`` on the wire, so
the tiles say "Starts at 2:00 PM" rather than a count of minutes.

An automation can be paused the same way (the Activity tab, app repo
``docs/activity_tab_plan_2026-12.md``): a timer on an automation always ends
``on``, so the start turns it off now and Home Assistant turns it back on.
Instead of ``minutes`` a start may give ``until``: ``"morning"`` (the next
7:00 in Home Assistant's time zone) or an epoch time, at most 24 hours away.

The logic takes its Home Assistant calls from a ``hooks`` object
(:class:`HassHooks` in production), which keeps it testable without Home
Assistant.
"""

from __future__ import annotations

import logging
import math
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any, Protocol

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.timed_actions"
STORAGE_VERSION = 1

# The end actions of each domain a timer runs on: the service each one calls
# and the states that count as there. A domain's two ends are each other's
# opposite.
_ON_OFF: dict[str, tuple[str, frozenset[str]]] = {
    "off": ("turn_off", frozenset({"off"})),
    "on": ("turn_on", frozenset({"on"})),
}
END_TABLE: dict[str, dict[str, tuple[str, frozenset[str]]]] = {
    "light": _ON_OFF,
    "switch": _ON_OFF,
    "fan": _ON_OFF,
    "input_boolean": _ON_OFF,
    "automation": _ON_OFF,
    "lock": {
        "lock": ("lock", frozenset({"locked"})),
        "unlock": ("unlock", frozenset({"unlocked", "open"})),
    },
    "cover": {
        "close": ("close_cover", frozenset({"closed"})),
        "open": ("open_cover", frozenset({"open"})),
    },
    "valve": {
        "close": ("close_valve", frozenset({"closed"})),
        "open": ("open_valve", frozenset({"open"})),
    },
    "vacuum": {
        "dock": ("return_to_base", frozenset({"docked"})),
        "start": ("start", frozenset({"cleaning"})),
    },
}
# The domains a timer may run on.
TIMED_DOMAINS = frozenset(END_TABLE)
# The domains whose start never acts now, and is refused when the entity is
# already at the end (the capability ``timed_actions_kinds``).
KIND_DOMAINS = frozenset({"lock", "cover", "valve", "vacuum"})
# The domains a timer only pauses: off now, on at the end.
PAUSE_DOMAINS = frozenset({"automation"})
# Every end action any domain has.
END_ACTIONS = tuple(sorted({end for ends in END_TABLE.values() for end in ends}))
MAX_MINUTES = 12 * 60
# How far away an ``until`` may be, and the hour "morning" means.
MAX_UNTIL_SECONDS = 24 * 3600
MORNING_HOUR = 7
# Fired when a timer ends, for automations. ``reason`` is one of the
# REASON_* values.
EVENT_TIMER_ENDED = f"{DOMAIN}_timed_action_ended"
REASON_TIME_UP = "time_up"
REASON_ENDED_NOW = "ended_now"
REASON_CANCELLED = "cancelled"
REASON_ALREADY_THERE = "already_there"
REASON_FAILED = "failed"
# The waits, in seconds, before each new try of an ending that failed.
END_RETRY_DELAYS = (10, 60, 300)


class TimedActionError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class Hooks(Protocol):
    """What the timers need from Home Assistant."""

    def now(self) -> float: ...

    def state_of(self, entity_id: str) -> str | None: ...

    def next_morning(self) -> float:
        """The next ``MORNING_HOUR``:00 in Home Assistant's time zone, epoch."""

    async def may_control(self, user_id: str | None, entity_id: str) -> bool: ...

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        """Call ``<domain>.<service>`` on the entity as the user. Raises
        :class:`TimedActionError` (``not_permitted``, ``failed``)."""

    def schedule(self, when: float, action: Callable[[], Awaitable[None]]) -> Callable[[], None]:
        """Run ``action`` at epoch ``when`` (at once when past, but never
        before Home Assistant has started). Returns a cancel."""

    def fire_event(self, data: dict[str, Any]) -> None: ...


@dataclass
class Timer:
    entity_id: str
    ends_at: float
    end: str
    user_id: str | None
    started_at: float
    # Started or changed with ``until``: a time of day, not a count.
    at: bool = False

    def as_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "ends_at": self.ends_at,
            "end": self.end,
            "user_id": self.user_id,
            "started_at": self.started_at,
        }
        if self.at:
            out["at"] = True
        return out


def _domain(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def _ends(entity_id: str) -> dict[str, tuple[str, frozenset[str]]]:
    return END_TABLE[_domain(entity_id)]


def _service(entity_id: str, end: str) -> str:
    """The service that does ``end`` on the entity."""
    return _ends(entity_id)[end][0]


def _is_at(entity_id: str, end: str, state: str | None) -> bool:
    """Whether ``state`` is where ``end`` leaves the entity."""
    return state in _ends(entity_id)[end][1]


def _other(entity_id: str, end: str) -> str:
    """The domain's other end."""
    return next(other for other in _ends(entity_id) if other != end)


def _valid_end(entity_id: str, end: Any) -> str:
    ends = _ends(entity_id)
    if end not in ends:
        raise TimedActionError("invalid", "end must be " + " or ".join(ends))
    return end


def _valid_minutes(value: Any) -> int:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise TimedActionError("invalid", "minutes must be a number")
    if value != int(value):
        raise TimedActionError("invalid", "minutes must be whole")
    minutes = int(value)
    if not 1 <= minutes <= MAX_MINUTES:
        raise TimedActionError("invalid", f"minutes must be 1 to {MAX_MINUTES}")
    return minutes


def _valid_entity(entity_id: Any) -> str:
    if not isinstance(entity_id, str) or "." not in entity_id:
        raise TimedActionError("invalid", "entity_id is required")
    if entity_id.split(".", 1)[0] not in TIMED_DOMAINS:
        raise TimedActionError(
            "invalid", "a timer runs on a light, switch, fan, input_boolean, automation, lock, cover, valve or vacuum"
        )
    return entity_id


class TimedActions:
    """The running timers, on disk and scheduled."""

    def __init__(self, hass: HomeAssistant, hooks: Hooks) -> None:
        self._hooks = hooks
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._timers: dict[str, Timer] = {}
        self._cancels: dict[str, Callable[[], None]] = {}
        # Endings that failed and wait for their next try, by entity.
        self._retries: dict[str, Callable[[], None]] = {}
        self._listeners: list[Callable[[], None]] = []
        self.rev = 0

    # ── loading and listeners ─────────────────────────────────────────

    async def async_load(self) -> None:
        """Read the timers and schedule each one again."""
        try:
            data = await self._store.async_load()
        except Exception:  # noqa: BLE001 (an unreadable file starts empty)
            _LOGGER.warning("Could not read the timers; starting with none")
            data = None
        timers = data.get("timers") if isinstance(data, dict) else None
        if not isinstance(timers, dict):
            return
        for entity_id, raw in timers.items():
            if not isinstance(raw, dict):
                continue
            try:
                _valid_entity(entity_id)
            except TimedActionError:
                continue
            ends_at = raw.get("ends_at")
            end = raw.get("end")
            if isinstance(ends_at, bool) or not isinstance(ends_at, (int, float)) or end not in _ends(entity_id):
                continue
            user_id = raw.get("user_id") if isinstance(raw.get("user_id"), str) else None
            started = raw.get("started_at")
            started_at = float(started) if isinstance(started, (int, float)) and not isinstance(started, bool) else float(ends_at)
            self._timers[entity_id] = Timer(entity_id, float(ends_at), end, user_id, started_at, raw.get("at") is True)
            self._schedule(entity_id)

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call ``listener`` after any change. Returns the remove."""
        self._listeners.append(listener)

        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    @callback
    def async_shutdown(self) -> None:
        """Cancel the scheduled endings; the timers stay on disk."""
        for cancel in [*self._cancels.values(), *self._retries.values()]:
            cancel()
        self._cancels.clear()
        self._retries.clear()

    # ── reading ───────────────────────────────────────────────────────

    def snapshot(self) -> dict[str, dict[str, Any]]:
        """The running timers as the delta reply carries them."""
        out: dict[str, dict[str, Any]] = {}
        for entity_id, timer in sorted(self._timers.items()):
            one: dict[str, Any] = {
                "ends_at": int(round(timer.ends_at)),
                "end": timer.end,
                "started_at": int(round(timer.started_at)),
            }
            if timer.at:
                one["at"] = True
            out[entity_id] = one
        return out

    def get(self, entity_id: str) -> Timer | None:
        return self._timers.get(entity_id)

    # ── the ops ───────────────────────────────────────────────────────

    def _until(self, until: Any) -> float:
        """The end time an ``until`` names: ``"morning"`` or an epoch time,
        more than a minute and at most ``MAX_UNTIL_SECONDS`` away."""
        now = self._hooks.now()
        if until == "morning":
            when = float(self._hooks.next_morning())
        elif isinstance(until, bool) or not isinstance(until, (int, float)) or not math.isfinite(until):
            raise TimedActionError("invalid", "until must be morning or a time")
        else:
            when = float(until)
        if not now + 60 <= when <= now + MAX_UNTIL_SECONDS:
            raise TimedActionError("invalid", "until must be 1 minute to 24 hours away")
        return float(round(when))

    async def async_start(
        self, entity_id: Any, minutes: Any, end: Any, user_id: str | None, *, until: Any = None
    ) -> int:
        """Start (or replace) a timer. Returns its end time, epoch seconds.
        ``until`` (``"morning"`` or an epoch time) takes the place of
        ``minutes``."""
        entity_id = _valid_entity(entity_id)
        if until is not None:
            ends_at = self._until(until)
        else:
            minutes = _valid_minutes(minutes)
            ends_at = None
        end = _valid_end(entity_id, end)
        if _domain(entity_id) in PAUSE_DOMAINS and end != "on":
            raise TimedActionError("invalid", "an automation is paused: end must be on")
        state = self._hooks.state_of(entity_id)
        if state is None:
            raise TimedActionError("not_found", "no such entity")
        if not await self._hooks.may_control(user_id, entity_id):
            raise TimedActionError("not_permitted", "this user may not control that entity")
        # The other end now, for on and off only: whenever the entity is not
        # at the other end yet (a light that ends off turns on now). A lock,
        # cover, valve or vacuum never acts now, and one already at the end
        # picked has nothing to wait for.
        other = _other(entity_id, end)
        if _domain(entity_id) in KIND_DOMAINS:
            if _is_at(entity_id, end, state):
                raise TimedActionError("already_there", "it is already there")
            act_now = False
        else:
            act_now = not _is_at(entity_id, other, state)
        # The old timer goes first, so the state change below cannot drop the
        # new one. A failed call puts it back: the disk still holds it.
        old = self._timers.get(entity_id)
        self._drop(entity_id)
        if act_now:
            try:
                await self._hooks.call(entity_id, _service(entity_id, other), user_id)
            except TimedActionError:
                if old is not None and entity_id not in self._timers:
                    self._timers[entity_id] = old
                    self._schedule(entity_id)
                raise
        now = self._hooks.now()
        if ends_at is None:
            ends_at = float(round(now + minutes * 60))
        timer = Timer(entity_id, ends_at, end, user_id, now, until is not None)
        self._timers[entity_id] = timer
        self._schedule(entity_id)
        await self._changed()
        return int(timer.ends_at)

    async def async_change(
        self,
        entity_id: Any,
        user_id: str | None,
        *,
        minutes: Any = None,
        end: Any = None,
        until: Any = None,
    ) -> int | None:
        """Change a running timer. ``minutes``: the new time left. ``until``:
        the new end, as for a start. ``end``: ``now`` (do the end action now)
        or ``cancel`` (drop it, nothing changes). Returns the new end time,
        or None when it ended."""
        entity_id = _valid_entity(entity_id)
        timer = self._timers.get(entity_id)
        if timer is None:
            raise TimedActionError("no_timer", "no timer runs on that entity")
        if not await self._hooks.may_control(user_id, entity_id):
            raise TimedActionError("not_permitted", "this user may not control that entity")
        if end == "now":
            self._drop(entity_id)
            await self._changed()
            if not _is_at(entity_id, timer.end, self._hooks.state_of(entity_id)):
                await self._hooks.call(entity_id, _service(entity_id, timer.end), user_id)
            self._ended(timer, REASON_ENDED_NOW)
            return None
        if end == "cancel":
            self._drop(entity_id)
            await self._changed()
            self._ended(timer, REASON_CANCELLED)
            return None
        if end is not None:
            raise TimedActionError("invalid", "end must be now or cancel")
        now = self._hooks.now()
        if until is not None:
            timer.ends_at = self._until(until)
            timer.at = True
        elif minutes is None:
            raise TimedActionError("invalid", "minutes, until or end is required")
        else:
            minutes = _valid_minutes(minutes)
            timer.ends_at = float(round(now + minutes * 60))
            timer.at = False
        # The ring's length starts again from here.
        timer.started_at = now
        self._schedule(entity_id)
        await self._changed()
        return int(timer.ends_at)

    # ── states and endings ────────────────────────────────────────────

    async def async_note_state(self, entity_id: str, state: str | None) -> None:
        """An entity's state changed. A timer whose entity reached its end
        state some other way has nothing left to do."""
        timer = self._timers.get(entity_id)
        if timer is None or not _is_at(entity_id, timer.end, state):
            return
        self._drop(entity_id)
        await self._changed()
        self._ended(timer, REASON_ALREADY_THERE)

    async def _async_fire(self, entity_id: str) -> None:
        timer = self._timers.get(entity_id)
        self._cancels.pop(entity_id, None)
        if timer is None:
            return
        self._timers.pop(entity_id, None)
        await self._changed()
        if _is_at(entity_id, timer.end, self._hooks.state_of(entity_id)):
            self._ended(timer, REASON_ALREADY_THERE)
            return
        await self._async_end(timer, 0)

    async def _async_end(self, timer: Timer, attempt: int) -> None:
        """Do ``timer``'s end action, the ``attempt``-th try. A failed try
        waits for the next, while there is one."""
        entity_id = timer.entity_id
        try:
            await self._hooks.call(entity_id, _service(entity_id, timer.end), timer.user_id)
        except TimedActionError as err:
            if err.code == "failed" and attempt < len(END_RETRY_DELAYS):
                _LOGGER.info("A timer could not %s %s (%s); trying again", timer.end, entity_id, err.message)
                self._retry(timer, attempt + 1)
                return
            _LOGGER.warning("A timer could not %s %s: %s", timer.end, entity_id, err.message)
            self._ended(timer, REASON_FAILED)
            return
        self._ended(timer, REASON_TIME_UP)

    def _retry(self, timer: Timer, attempt: int) -> None:
        entity_id = timer.entity_id

        async def again() -> None:
            self._retries.pop(entity_id, None)
            # A new timer took its place, or the entity got there.
            if entity_id in self._timers:
                return
            if _is_at(entity_id, timer.end, self._hooks.state_of(entity_id)):
                self._ended(timer, REASON_TIME_UP)
                return
            await self._async_end(timer, attempt)

        when = self._hooks.now() + END_RETRY_DELAYS[attempt - 1]
        self._retries[entity_id] = self._hooks.schedule(when, again)

    # ── inside ────────────────────────────────────────────────────────

    def _schedule(self, entity_id: str) -> None:
        cancel = self._cancels.pop(entity_id, None)
        if cancel is not None:
            cancel()
        timer = self._timers[entity_id]

        async def fire() -> None:
            await self._async_fire(entity_id)

        self._cancels[entity_id] = self._hooks.schedule(timer.ends_at, fire)

    def _drop(self, entity_id: str) -> None:
        for cancels in (self._cancels, self._retries):
            cancel = cancels.pop(entity_id, None)
            if cancel is not None:
                cancel()
        self._timers.pop(entity_id, None)

    def _ended(self, timer: Timer, reason: str) -> None:
        self._hooks.fire_event({"entity_id": timer.entity_id, "end": timer.end, "reason": reason})

    async def _changed(self) -> None:
        self.rev += 1
        await self._store.async_save(
            {"timers": {entity_id: timer.as_dict() for entity_id, timer in sorted(self._timers.items())}}
        )
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:  # noqa: BLE001 (one listener never stops the rest)
                _LOGGER.exception("A timers listener failed")


class HassHooks:
    """:class:`Hooks` on a real Home Assistant."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        # Set by setup: notes a context the timers' own calls run in.
        self.note_context: Callable[[str], None] | None = None

    def now(self) -> float:
        import time

        return time.time()

    def state_of(self, entity_id: str) -> str | None:
        state = self._hass.states.get(entity_id)
        return None if state is None else state.state

    def next_morning(self) -> float:
        from datetime import timedelta

        from homeassistant.util import dt as dt_util

        now = dt_util.now()
        morning = now.replace(hour=MORNING_HOUR, minute=0, second=0, microsecond=0)
        if morning <= now:
            morning += timedelta(days=1)
        return morning.timestamp()

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        if user_id is None:
            # A device paired before users were bound: Home Assistant's own
            # anonymous context, as the service op calls with.
            return True
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            return False
        return bool(user.permissions.check_entity(entity_id, POLICY_CONTROL))

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        from homeassistant.core import Context
        from homeassistant.exceptions import HomeAssistantError, Unauthorized

        domain = entity_id.split(".", 1)[0]
        context = Context(user_id=user_id)
        if self.note_context is not None:
            # The Activity tab says "By Timer" for the change this makes.
            self.note_context(context.id)
        try:
            await self._hass.services.async_call(
                domain,
                service,
                {"entity_id": entity_id},
                blocking=True,
                context=context,
            )
        except Unauthorized as err:
            raise TimedActionError("not_permitted", "this user may not control that entity") from err
        except HomeAssistantError as err:
            raise TimedActionError("failed", str(err) or type(err).__name__) from err

    def schedule(self, when: float, action: Callable[[], Awaitable[None]]) -> Callable[[], None]:
        from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
        from homeassistant.helpers.event import async_track_point_in_utc_time
        from homeassistant.util import dt as dt_util

        hass = self._hass
        cancels: list[Callable[[], None]] = []

        @callback
        def run(_now: Any = None) -> None:
            hass.async_create_task(action())

        @callback
        def arm(_event: Any = None) -> None:
            cancels.append(async_track_point_in_utc_time(hass, run, dt_util.utc_from_timestamp(when)))

        if hass.is_running:
            arm()
        else:
            # Before start the entities may not have their states yet; an
            # ending already past waits for them.
            cancels.append(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, arm))

        def cancel() -> None:
            for one in cancels:
                try:
                    one()
                except Exception:  # noqa: BLE001 (a listener already fired)
                    pass
            cancels.clear()

        return cancel

    def fire_event(self, data: dict[str, Any]) -> None:
        self._hass.bus.async_fire(EVENT_TIMER_ENDED, data)
