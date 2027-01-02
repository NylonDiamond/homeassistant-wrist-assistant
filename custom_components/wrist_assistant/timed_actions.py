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
its end state and no new timer took its place. A button or a script is not: the
first call may have got through. The ring goes at the first try.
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
at the tap. A start whose entity is already at the end picked is fine (Lock
in 30 min on a locked door: the person goes out in 15 and leaves it
unlocked); if it is still there at the end, nothing is called. A timer started with ``until`` carries ``"at": true`` on the wire, so
the tiles say "Starts at 2:00 PM" rather than a count of minutes.

A boost (app repo ``docs/boost_plan_2026-12.md``) is a timer whose end is
``restore``, on a climate, water heater, humidifier or fan
(``BOOST_DOMAINS``). Its start makes the change in ``set`` now ("72°",
"Eco", "Turbo") and keeps ``back``, the values from before. When the time is
up ``back`` is put back, but only if every key of ``set`` still has the
value the boost set: a change someone made in the meantime stays. A boost
rides ``timers`` with its ``set`` and ``back``.

An automation can be paused the same way (the Activity tab, app repo
``docs/activity_tab_plan_2026-12.md``): a timer on an automation always ends
``on``, so the start turns it off now and Home Assistant turns it back on.
Instead of ``minutes`` a start may give ``until``: ``"morning"`` (the next
7:00 in Home Assistant's time zone) or an epoch time, at most 24 hours away.

An ad blocker with the end ``on`` is paused (app repo
``docs/new_subjects_plan_2026-12.md``), and must never stay off for good. That is
a switch the table of live tiles has the ad blocker for
(:meth:`Hooks.is_ad_blocker`); any other switch has the timer of a light. For it:

- the timer is on disk before the switch goes off. When the call fails it stays,
  since the call may have got through all the same: with the switch off it is a
  pause like any other, else it is not shown until a report says off, and ends
  without a word. Only a call Home Assistant refused leaves nothing.
- a report of ``on`` does not end it, since one may be from before the pause. The
  timer is only not shown meanwhile. It ends early when a person, an automation
  or a script turned the switch on, which the context of the change says
  (``by_hand`` of :meth:`TimedActions.async_note_state`): a poll has none, and the
  timers' own calls are told apart. Turned on at the blocker's own page is no more
  than a report, and the call at the end changes nothing then.
- at its end the switch is turned on whatever it says. Home Assistant passes over
  a call to a thing that is unavailable, without an error, so a pause is refused
  then, and at the end the timer stays on disk until the switch took the call: it
  is asked again after the waits below, then every five minutes, and at once when
  it comes back, for a day (:data:`LATE_S`), also after a restart. One that took
  the call and still says off is asked a few times more.
- who paused it was allowed to, so one who no longer is does not keep it off: it
  is turned on as Home Assistant itself then.

A siren and a media player take ``off`` alone (app repo
``docs/many_more_looks_plan_2026-12.md``), and a start does nothing now. At the
end a player is stopped, else paused, else turned off. Its timer goes when it
comes to rest before that, ten seconds after for a player that is only idle
(:data:`IDLE_S`, songs have a gap between them), so it never ends what
something else started later. With ``softer`` its volume goes down over the last
two minutes, and comes back once it has stopped; so do the speakers that play
along with it (``others``), each from its own volume. The speakers of its group
stop with it: each one that still plays a moment after it is stopped too, but not
one that somebody took out of the group or started on something else (``After``).
No volume goes up on a speaker that plays: one that plays on stays soft, and gets
its volume back when it comes to rest, also after a restart. Only a timer that is
cancelled or moved gives it back at once. A sound of the night goes round
on repeat, which the app sets once it plays: a start with ``sound`` puts that
back to off after the stop, so the next song does not go round too.

A button, a helper button (``press``) and a script (``run``) start at a time
(``until``), never after a count of minutes, and never one that opens, unlocks,
disarms or sounds a siren (unattended.py). One that somebody starts before its
time has nothing left to do.

A light that dims takes ``fade`` (app repo ``docs/night_plan_2027-01.md``): it goes
out from now until the time, or comes up over the last ``fade`` minutes before it.
What it should be at and whose change a report is, is in ``light_fade.py``. Here:

- each step is a call of its own, and where the light should be comes from the clock
  alone, so a step that failed, a lamp that was away and a restart all go on where it
  should be by then. A lamp that is away when the time is up is tried again like an
  end that failed, as its call would be passed over without an error.
- a change that is not the fade's own ends it and its timer. Coming back from being
  away is none: a lamp often comes back brighter than it was, and has to go out all
  the same.
- a group is its real lamps, also those of a group in it. Each that is on goes its own
  way, and none of those that are off is called. On the way up all of them are called,
  the end too, but not one that somebody turned off.
- a lamp in the fades of two timers follows the one with the fewest lamps, which is
  its own. What one timer does is not a person's hand to another: the other lamps of
  the group go on, and the group's end leaves that lamp out while its own fade runs.
- a lamp that says no level is only turned off at the end.
- one that was to come up while Home Assistant was down does so late, and slowly, or
  not at all after half an hour.
- once a lamp went out by a fade its level from before is kept on disk (``lamps``).
  :meth:`TimedActions.note_call` sees the calls that turn it on, and only after one
  that names no level, for a lamp that is off, it gets its level back. A cancelled fade
  gives it back at once, unless it was coming up or the lamp was turned off.

A lamp that was away when its group or its fade went off is turned off when it is back,
for ten minutes (``late``), unless somebody turned it on.

The apps leave out a timer of a domain or an end they do not know.

The logic takes its Home Assistant calls from a ``hooks`` object
(:class:`HassHooks` in production), which keeps it testable without Home
Assistant.
"""

from __future__ import annotations

import asyncio
import logging
import math
import re
from collections.abc import Awaitable, Callable, Iterator
from dataclasses import dataclass, field
from typing import Any, Protocol

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .light_fade import (
    ASKED_S,
    LEAST_UP_S,
    MAX_ON_MINUTES,
    SETTLES_S,
    STEP_S,
    TOO_LATE_S,
    Fade,
    Kept,
    can_dim,
    color_changed,
    has_color,
    number,
    warm_start,
)
from .light_fade import LATE_S as LATE_WORD_S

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
_PRESS: dict[str, tuple[str, frozenset[str]]] = {"press": ("press", frozenset())}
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
    "siren": {"off": ("turn_off", frozenset({"off"}))},
    # Which service stops a player is its own (``_player_service``).
    "media_player": {"off": ("media_stop", frozenset({"off", "standby", "idle", "paused"}))},
    "button": _PRESS,
    "input_button": _PRESS,
    "script": {"run": ("turn_on", frozenset())},
}
# Boosts (capability ``boosts``): the domains a boost runs on, and the keys
# ``set`` may hold on each, in the order they are applied. Each key reads as
# a mode from the entity's own list attribute, a number, a percentage or a
# flag.
END_RESTORE = "restore"
BOOST_KEYS: dict[str, dict[str, tuple[str, str | None]]] = {
    "climate": {
        "hvac_mode": ("mode", "hvac_modes"),
        "preset_mode": ("mode", "preset_modes"),
        "temperature": ("number", None),
        # A thermostat on heat_cool keeps two set points, always sent together.
        "target_temp_low": ("number", None),
        "target_temp_high": ("number", None),
    },
    "water_heater": {
        "away_mode": ("flag", None),
        "operation_mode": ("mode", "operation_list"),
        "temperature": ("number", None),
    },
    "fan": {
        "on": ("flag", None),
        "preset_mode": ("mode", "preset_modes"),
        "percentage": ("percent", None),
    },
    "humidifier": {
        "on": ("flag", None),
        "mode": ("mode", "available_modes"),
        "humidity": ("percent", None),
    },
}
BOOST_DOMAINS = frozenset(BOOST_KEYS)
# A boost may run a day, as far as ``until`` reaches.
BOOST_MAX_MINUTES = 24 * 60
# States an entity cannot be put back from: the ending waits for a retry.
_GONE_STATES = frozenset({"unavailable", "unknown"})
# The domains a timer may run on.
TIMED_DOMAINS = frozenset(END_TABLE) | BOOST_DOMAINS
# The domains whose start never acts now (the capability
# ``timed_actions_kinds``).
KIND_DOMAINS = frozenset({"lock", "cover", "valve", "vacuum"})
# The domains that only end: a start leaves them as they are.
END_ONLY_DOMAINS = frozenset({"siren", "media_player"})
# The ends that start something, at a time of day and with no end state.
RUN_ENDS = frozenset({"press", "run"})
# The domains a timer only pauses: off now, on at the end.
PAUSE_DOMAINS = frozenset({"automation"})
# Every end action any domain has.
END_ACTIONS = tuple(sorted({end for ends in END_TABLE.values() for end in ends} | {END_RESTORE}))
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
# A boost whose thing someone changed in the meantime: nothing is put back.
REASON_CHANGED = "changed"
# The waits, in seconds, before each new try of an ending that failed.
END_RETRY_DELAYS = (10, 60, 300)
# How long a paused ad blocker is tried after its time, before it counts as failed.
LATE_S = 24 * 3600
# How long after its start a timer outlives a report that its thing still is,
# or is again after it was away, where the timer would bring it.
SETTLE_S = 60
_AWAY = frozenset({"unavailable", "unknown"})
# How long a player may be idle, as between two songs, before it has stopped.
IDLE_S = 10
# What a player can do, Home Assistant's ``MediaPlayerEntityFeature``.
_CAN_PAUSE, _CAN_SET_VOLUME, _CAN_TURN_OFF, _CAN_STOP, _CAN_REPEAT = 1, 4, 256, 4096, 262144
# A softer end: how long it takes, in what steps, how much of the volume is
# left, and how long after the stop it comes back.
SOFTER_S = 120
SOFTER_STEP_S = 10
SOFTER_LEFT = 0.1
VOLUME_BACK_S = 3
# How long after each stop of a speaker of the group it is looked at again.
_GROUP_WAITS = (VOLUME_BACK_S, *END_RETRY_DELAYS)
# How far a volume may be from what was sent, for players that round it.
_VOLUME_SLACK = 0.03
# How long the context of a person's call rides on what the light says next, which
# is Home Assistant's own ``CONTEXT_RECENT_TIME_SECONDS``.
_CONTEXT_S = 5
# What of a light's call asks for a level, and what says nothing of its look.
_LEVEL_KEYS = frozenset(
    {"brightness", "brightness_pct", "brightness_step", "brightness_step_pct", "profile", "white", "flash"}
)
_PLAIN_KEYS = frozenset({"entity_id", "transition"})
# How long a lamp that was away when its group went off is turned off once it is back. Short: later it
# is somebody at the wall switch, who would stand in the dark.
LATE_OFF_S = 10 * 60
# How far back a light's last level is looked up.
LAST_LIGHT_DAYS = 10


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

    def attributes_of(self, entity_id: str) -> dict[str, Any]:
        """The entity's attributes, empty when it has none."""

    def default_code_of(self, entity_id: str) -> str:
        """The code a lock uses when none is sent, empty when it has none."""

    def next_morning(self) -> float:
        """The next ``MORNING_HOUR``:00 in Home Assistant's time zone, epoch."""

    def opens(self, entity_id: str) -> bool:
        """Whether a button or a script may open, unlock, disarm or sound a
        siren (unattended.py)."""

    def is_ad_blocker(self, entity_id: str) -> bool:
        """Whether a switch is an ad blocker (``live_tiles.is_ad_blocker``)."""

    async def last_light(self, entity_id: str) -> dict[str, Any]:
        """The attributes a light that is off had when it was on last, empty when
        nobody knows."""

    async def may_control(self, user_id: str | None, entity_id: str) -> bool: ...

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        """Call ``<domain>.<service>`` on the entity as the user. Raises
        :class:`TimedActionError` (``not_permitted``, ``failed``)."""

    async def call_with(self, entity_id: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        """As :meth:`call`, with ``data`` beside the entity id."""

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
    # A boost's change, and the values it puts back.
    set: dict[str, Any] | None = None
    back: dict[str, Any] | None = None
    # Whether the entity was at its end state when it was last heard from. Not
    # stored: None until the first word after a restart.
    was_at: bool | None = None
    # A player that goes softer before it stops, and its volume from before
    # while it does. ``sent``: the last volume sent, not stored.
    softer: bool = False
    volume: float | None = None
    sent: float | None = None
    # The same of the speakers that play along with it.
    others: dict[str, float] = field(default_factory=dict)
    others_sent: dict[str, float] = field(default_factory=dict)
    # What each of them played at the last step, and which speakers stop with the
    # player, found before its own stop. Not stored.
    others_play: dict[str, Any] = field(default_factory=dict)
    along: list[str] | None = None
    # A player that plays a sound of the night, and was not on repeat before it:
    # what goes round now does so for that sound.
    sound: bool = False
    # An ad blocker that has to come back on. The rest is not stored. ``late``:
    # its time is up and it is not on yet, which ``ends_at`` says. ``tries``: how
    # often it was asked, and ``took`` whether it took the call. ``unsure``: the
    # call that turns it off failed, and it may be off all the same. ``said_on``:
    # it said on after it was off, and nobody turned it on.
    paused: bool = False
    late: bool = False
    tries: int = 0
    took: bool = False
    unsure: bool = False
    said_on: bool = False
    # A light that goes slowly.
    fade: Fade | None = None

    @property
    def is_shown(self) -> bool:
        """Whether there is something to count down to."""
        return not (self.late or self.unsure or self.said_on)

    def as_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "ends_at": self.ends_at,
            "end": self.end,
            "user_id": self.user_id,
            "started_at": self.started_at,
        }
        if self.at:
            out["at"] = True
        if self.set is not None:
            out["set"] = dict(self.set)
            out["back"] = dict(self.back or {})
        if self.softer:
            out["softer"] = True
        if self.volume is not None:
            out["volume"] = self.volume
        if self.others:
            out["others"] = dict(self.others)
        if self.sound:
            out["sound"] = True
        if self.paused:
            out["paused"] = True
        if self.fade is not None:
            out["fade"] = self.fade.as_dict()
        return out

    def is_done(self, state: str | None) -> bool:
        """Whether nothing is left to do. A light that comes up is on long before
        it is as bright as it should be."""
        comes_up = self.fade is not None and not self.fade.is_out and self.fade.is_under_way
        return not comes_up and _is_at(self.entity_id, self.end, state)


@dataclass
class After:
    """A player whose timer is over: one of the group that has to stop too, or one
    that is softer than it was and waits until it no longer plays."""

    user_id: str | None
    # Its volume from before, None with nothing to give back, and the last one sent.
    volume: float | None = None
    sent: float | None = None
    # Not stored. ``stops``: it is stopped if it still plays. ``said``: it said the
    # last volume sent, so any other is somebody's.
    stops: bool = False
    tries: int = 0
    said: bool = False


@dataclass
class Late:
    """A lamp that did not go off with its group or its fade."""

    until: float
    user_id: str | None
    # How often it was turned off since. Not stored.
    tries: int = 0


def _domain(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def _ends(entity_id: str) -> dict[str, tuple[str, frozenset[str]]]:
    return END_TABLE.get(_domain(entity_id), {})


def _features(attrs: dict[str, Any]) -> int:
    held = attrs.get("supported_features")
    return int(held) if isinstance(held, int) and not isinstance(held, bool) else 0


def _player_service(attrs: dict[str, Any]) -> str | None:
    """Stop, else pause, else turn off: what the player has."""
    can = _features(attrs)
    if can & _CAN_STOP:
        return "media_stop"
    if can & _CAN_PAUSE:
        return "media_pause"
    return "turn_off" if can & _CAN_TURN_OFF else None


def _service(entity_id: str, end: str, attrs: dict[str, Any] | None = None) -> str:
    """The service that does ``end`` on the entity, a player's by ``attrs``."""
    if _domain(entity_id) == "media_player":
        return _player_service(attrs or {}) or "turn_off"
    return _ends(entity_id)[end][0]


def _is_at(entity_id: str, end: str, state: str | None) -> bool:
    """Whether ``state`` is where ``end`` leaves the entity. A boost has no
    such state."""
    if end == END_RESTORE:
        return False
    return state in _ends(entity_id)[end][1]


def _other(entity_id: str, end: str) -> str:
    """The domain's other end."""
    return next(other for other in _ends(entity_id) if other != end)


def _valid_end(entity_id: str, end: Any) -> str:
    ends = list(_ends(entity_id))
    if _domain(entity_id) in BOOST_DOMAINS:
        ends.append(END_RESTORE)
    if end not in ends:
        raise TimedActionError("invalid", "end must be " + " or ".join(ends))
    return end


def _valid_minutes(value: Any, maximum: int = MAX_MINUTES) -> int:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise TimedActionError("invalid", "minutes must be a number")
    if value != int(value):
        raise TimedActionError("invalid", "minutes must be whole")
    minutes = int(value)
    if not 1 <= minutes <= maximum:
        raise TimedActionError("invalid", f"minutes must be 1 to {maximum}")
    return minutes


def _valid_fade(entity_id: str, value: Any, end: str, attrs: dict[str, Any]) -> int | None:
    if value is None:
        return None
    if _domain(entity_id) != "light":
        raise TimedActionError("invalid", "only a light takes fade")
    if not can_dim(attrs):
        raise TimedActionError("invalid", "this light cannot dim")
    return _valid_minutes(value, MAX_ON_MINUTES if end == "on" else MAX_UNTIL_SECONDS // 60)


def _valid_entity(entity_id: Any) -> str:
    if not isinstance(entity_id, str) or "." not in entity_id:
        raise TimedActionError("invalid", "entity_id is required")
    if entity_id.split(".", 1)[0] not in TIMED_DOMAINS:
        raise TimedActionError(
            "invalid",
            "a timer runs on a light, switch, fan, input_boolean, automation, lock, cover, valve, vacuum, "
            "climate, water_heater, humidifier, siren, media_player, button, input_button or script",
        )
    return entity_id


# ── boosts ────────────────────────────────────────────────────────────


def _number(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return None
    return float(value)


def _volumes(raw: Any) -> dict[str, float]:
    held = raw.items() if isinstance(raw, dict) else ()
    return {one: volume for one, value in held if (volume := _number(value)) is not None}


# The keys one set_temperature call carries together.
_SET_POINT_PAIR = ("target_temp_low", "target_temp_high")


def _valid_set(entity_id: str, raw: Any, attrs: dict[str, Any]) -> dict[str, Any]:
    """A boost's ``set``, checked against the entity's own lists and range."""
    keys = BOOST_KEYS[_domain(entity_id)]
    if not isinstance(raw, dict) or not raw:
        raise TimedActionError("invalid", "set is required")
    out: dict[str, Any] = {}
    for key, value in raw.items():
        if key not in keys:
            raise TimedActionError("invalid", "set may hold " + ", ".join(keys))
        kind, options = keys[key]
        if kind == "mode":
            allowed = attrs.get(options) if options else None
            if not isinstance(value, str) or not isinstance(allowed, (list, tuple)) or value not in allowed:
                raise TimedActionError("invalid", f"{key} must be one of the entity's {options}")
            out[key] = value
        elif kind == "number":
            number = _number(value)
            if number is None:
                raise TimedActionError("invalid", f"{key} must be a number")
            low, high = _number(attrs.get("min_temp")), _number(attrs.get("max_temp"))
            if (low is not None and number < low - 0.01) or (high is not None and number > high + 0.01):
                raise TimedActionError("invalid", f"{key} is out of the entity's range")
            out[key] = number
        elif kind == "percent":
            number = _number(value)
            if number is None or number != int(number) or not 0 <= number <= 100:
                raise TimedActionError("invalid", f"{key} must be a whole number 0 to 100")
            out[key] = int(number)
        else:
            if not isinstance(value, bool):
                raise TimedActionError("invalid", f"{key} must be true or false")
            out[key] = value
    if "on" in out and (out["on"] is not False or len(out) > 1):
        raise TimedActionError("invalid", "on may only be false, alone")
    if out.get("hvac_mode") == "off" and len(out) > 1:
        raise TimedActionError("invalid", "hvac_mode off stands alone")
    pair = [key for key in _SET_POINT_PAIR if key in out]
    if pair:
        if len(pair) != 2 or "temperature" in out:
            raise TimedActionError("invalid", "target_temp_low and target_temp_high go together, without temperature")
        if out["target_temp_low"] > out["target_temp_high"]:
            raise TimedActionError("invalid", "target_temp_low is above target_temp_high")
    return out


def _current(entity_id: str, key: str, state: str | None, attrs: dict[str, Any]) -> Any:
    """The value a key has now, as a boost's ``back`` keeps it."""
    domain = _domain(entity_id)
    if key == "on":
        return state == "on"
    if domain == "climate" and key == "hvac_mode":
        return state
    if domain == "water_heater" and key == "operation_mode":
        return attrs.get("operation_mode") or state
    if domain == "water_heater" and key == "away_mode":
        away = attrs.get("away_mode")
        return None if away is None else away == "on"
    return attrs.get(key)


def _matches(key: str, now: Any, wanted: Any, attrs: dict[str, Any]) -> bool:
    """Whether a key still has the value a boost set."""
    if isinstance(wanted, bool) or isinstance(now, bool):
        return now == wanted
    if isinstance(wanted, (int, float)):
        number = _number(now)
        if number is None:
            return False
        slack = 0.05
        if key == "percentage":
            step = _number(attrs.get("percentage_step"))
            slack = max(1.0, step or 0)
        return abs(number - wanted) <= slack
    return now == wanted


def _apply_calls(entity_id: str, values: dict[str, Any], *, was_on: bool) -> list[tuple[str, dict[str, Any]]]:
    """The service calls that set ``values``, in ``BOOST_KEYS`` order."""
    domain = _domain(entity_id)
    calls: list[tuple[str, dict[str, Any]]] = []
    if values.get("on") is False:
        return [("turn_off", {})]
    if domain == "humidifier" and not was_on:
        calls.append(("turn_on", {}))
    services = {
        "hvac_mode": "set_hvac_mode",
        "preset_mode": "set_preset_mode",
        "temperature": "set_temperature",
        "away_mode": "set_away_mode",
        "operation_mode": "set_operation_mode",
        "percentage": "set_percentage",
        "mode": "set_mode",
        "humidity": "set_humidity",
    }
    for key in BOOST_KEYS[domain]:
        if key in values and key in services and values[key] is not None:
            calls.append((services[key], {key: values[key]}))
    # A thermostat's two set points go in one call, as Home Assistant needs.
    pair = {key: values[key] for key in _SET_POINT_PAIR if values.get(key) is not None}
    if domain == "climate" and len(pair) == 2:
        calls.append(("set_temperature", pair))
    return calls


def _restore_calls(entity_id: str, back: dict[str, Any], attrs: dict[str, Any]) -> list[tuple[str, dict[str, Any]]]:
    """The service calls that put ``back`` back. A fan or humidifier that was
    off only turns off. A thermostat that was off turns off last. A preset
    that was none goes back to ``none`` where the entity has it."""
    domain = _domain(entity_id)
    if domain in ("fan", "humidifier"):
        if back.get("on") is False:
            return [("turn_off", {})]
        values = {key: value for key, value in back.items() if key != "on" and value is not None}
        # A fan's preset and its percentage are one setting: the preset wins,
        # since setting the percentage after it would clear it.
        if domain == "fan" and "preset_mode" in values:
            values.pop("percentage", None)
        if not values:
            return [("turn_on", {})] if "on" in back else []
        calls = _apply_calls(entity_id, values, was_on=True)
        return calls if domain == "fan" or "on" not in back else [("turn_on", {}), *calls]
    values = dict(back)
    if domain == "climate" and "preset_mode" in values and values["preset_mode"] is None:
        presets = attrs.get("preset_modes")
        values["preset_mode"] = "none" if isinstance(presets, (list, tuple)) and "none" in presets else None
    off_last = domain == "climate" and values.get("hvac_mode") == "off"
    if off_last:
        values.pop("hvac_mode")
    calls = _apply_calls(entity_id, {k: v for k, v in values.items() if v is not None}, was_on=True)
    if off_last:
        calls.append(("set_hvac_mode", {"hvac_mode": "off"}))
    return calls


class TimedActions:
    """The running timers, on disk and scheduled."""

    def __init__(self, hass: HomeAssistant, hooks: Hooks) -> None:
        self._hooks = hooks
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._timers: dict[str, Timer] = {}
        self._cancels: dict[str, Callable[[], None]] = {}
        # Endings that failed and wait for their next try, by entity.
        self._retries: dict[str, Callable[[], None]] = {}
        # Their timers.
        self._waiting: dict[str, Timer] = {}
        # Timers whose end action runs right now. A lock may take half a
        # minute to fail, and what happens meanwhile counts: one that got
        # there or was cancelled leaves here, and is never tried again.
        self._ending: dict[str, Timer] = {}
        # Players that are idle, and the next step of a softer end.
        self._idles: dict[str, Callable[[], None]] = {}
        self._fades: dict[str, Callable[[], None]] = {}
        # Players with something to come after their timer, and the next look at each.
        self._after: dict[str, After] = {}
        self._looks: dict[str, Callable[[], None]] = {}
        # Lamps a fade left faint, until they have their level back or another.
        self._kept: dict[str, Kept] = {}
        # Lamps that have to go off yet, and the next look at each.
        self._late: dict[str, Late] = {}
        self._late_looks: dict[str, Callable[[], None]] = {}
        # Timers that are ended now: on disk until that worked.
        self._trying: dict[str, Timer] = {}
        self._listeners: list[Callable[[], None]] = []
        # Called with the timer and its reason whenever one ends.
        self._end_listeners: list[Callable[[Timer, str], None]] = []
        self.rev = 0
        self._closed = False

    # ── loading and listeners ─────────────────────────────────────────

    async def async_load(self) -> None:
        """Read the timers and schedule each one again."""
        try:
            data = await self._store.async_load()
        except Exception:  # noqa: BLE001 (an unreadable file starts empty)
            _LOGGER.warning("Could not read the timers; starting with none")
            data = None
        self._load_kept(data.get("lamps") if isinstance(data, dict) else None)
        self._load_after(data.get("players") if isinstance(data, dict) else None)
        self._load_late(data.get("late") if isinstance(data, dict) else None)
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
            boost = end == END_RESTORE and _domain(entity_id) in BOOST_DOMAINS
            if isinstance(ends_at, bool) or not isinstance(ends_at, (int, float)) or (end not in _ends(entity_id) and not boost):
                continue
            values = raw.get("set") if boost else None
            back = raw.get("back") if boost else None
            if boost and (not isinstance(values, dict) or not values or not isinstance(back, dict)):
                continue
            user_id = raw.get("user_id") if isinstance(raw.get("user_id"), str) else None
            started = raw.get("started_at")
            started_at = float(started) if isinstance(started, (int, float)) and not isinstance(started, bool) else float(ends_at)
            volume = _number(raw.get("volume"))
            self._timers[entity_id] = Timer(
                entity_id, float(ends_at), end, user_id, started_at, raw.get("at") is True, values, back,
                softer=raw.get("softer") is True, volume=volume, sound=raw.get("sound") is True,
                paused=raw.get("paused") is True,
                others=_volumes(raw.get("others")),
                fade=Fade.from_dict(raw.get("fade"), end) if _domain(entity_id) == "light" else None,
            )
            timer = self._timers[entity_id]
            timer.late = timer.paused and timer.ends_at <= self._hooks.now()
            timer.said_on = timer.paused and _is_at(entity_id, end, self._hooks.state_of(entity_id))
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
    def async_add_end_listener(self, listener: Callable[[Timer, str], None]) -> Callable[[], None]:
        """Call ``listener(timer, reason)`` when a timer ends, with one of the
        REASON_* values, after the event fires. The Live Activities read it
        (live_activities.py). Returns the remove."""
        self._end_listeners.append(listener)

        def remove() -> None:
            if listener in self._end_listeners:
                self._end_listeners.remove(listener)

        return remove

    @callback
    def async_shutdown(self) -> None:
        """Cancel the scheduled endings; the timers stay on disk."""
        self._closed = True
        for cancels in (self._cancels, self._retries, self._idles, self._fades, self._looks, self._late_looks):
            for cancel in cancels.values():
                cancel()
            cancels.clear()

    # ── reading ───────────────────────────────────────────────────────

    def snapshot(self) -> dict[str, dict[str, Any]]:
        """The running timers as the delta reply carries them."""
        out: dict[str, dict[str, Any]] = {}
        for entity_id, timer in sorted(self._timers.items()):
            if not timer.is_shown:
                continue
            one: dict[str, Any] = {
                "ends_at": int(round(timer.ends_at)),
                "end": timer.end,
                "started_at": int(round(timer.started_at)),
            }
            if timer.at:
                one["at"] = True
            if timer.set is not None:
                one["set"] = dict(timer.set)
                one["back"] = dict(timer.back or {})
            if timer.softer:
                one["softer"] = True
            if timer.fade is not None:
                since = timer.fade.since if timer.fade.is_out else None
                one["fade"] = timer.fade.minutes if since is None else max(1, round((timer.ends_at - since) / 60))
            out[entity_id] = one
        return out

    def get(self, entity_id: str) -> Timer | None:
        return self._timers.get(entity_id)

    def follows(self, entity_id: str) -> bool:
        """Whether a change of the entity matters here: a timer runs on it,
        its end action runs, one that failed waits for its next try, or a fade
        or a softer end left it faint."""
        held = (self._timers, self._kept, self._after, self._late)
        return (
            any(entity_id in one for one in held)
            or self._unfinished(entity_id) is not None
            or next(self._fading(entity_id), None) is not None
        )

    def _unfinished(self, entity_id: str) -> Timer | None:
        """The timer whose time is up and whose end is not done yet."""
        return self._ending.get(entity_id) or self._waiting.get(entity_id)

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
        self, entity_id: Any, minutes: Any, end: Any, user_id: str | None, *, until: Any = None, values: Any = None,
        softer: bool = False, sound: bool | None = None, fade: Any = None,
    ) -> int:
        """Start (or replace) a timer. Returns its end time, epoch seconds.
        ``until`` (``"morning"`` or an epoch time) takes the place of
        ``minutes``. A boost (``end`` ``restore``) makes the change in
        ``values`` now. ``softer``: a player's volume goes down first.
        ``sound``: whether it starts a sound that goes round until the end;
        None when nothing new starts, so it stays what it was. ``fade``: how
        many minutes a light takes to come up; one that goes out does so over the
        whole time."""
        entity_id = _valid_entity(entity_id)
        end = _valid_end(entity_id, end)
        boost = end == END_RESTORE
        if end in RUN_ENDS and until is None:
            raise TimedActionError("invalid", f"{end} takes until, a time of day")
        if until is not None:
            ends_at = self._until(until)
        else:
            minutes = _valid_minutes(minutes, BOOST_MAX_MINUTES if boost else MAX_MINUTES)
            ends_at = None
        if boost:
            return await self._async_start_boost(entity_id, minutes, ends_at, until is not None, values, user_id)
        if _domain(entity_id) in PAUSE_DOMAINS and end != "on":
            raise TimedActionError("invalid", "an automation is paused: end must be on")
        state = self._hooks.state_of(entity_id)
        if state is None:
            raise TimedActionError("not_found", "no such entity")
        if not await self._hooks.may_control(user_id, entity_id):
            raise TimedActionError("not_permitted", "this user may not control that entity")
        if end == "lock" and not self._locks_by_itself(entity_id):
            # Better no timer, and so no open door, than one that stays open.
            raise TimedActionError("invalid", "this lock needs a default code in Home Assistant to lock by itself")
        if end in RUN_ENDS and self._hooks.opens(entity_id):
            raise TimedActionError("invalid", "what may open, unlock, disarm or sound a siren never starts by itself")
        if _domain(entity_id) == "media_player" and not _is_at(entity_id, end, state) and state not in _AWAY:
            if _player_service(self._hooks.attributes_of(entity_id) or {}) is None:
                raise TimedActionError("invalid", "this player cannot be stopped")
        # The other end now, for on and off only: whenever the entity is not
        # at the other end yet (a light that ends off turns on now). A lock,
        # cover, valve or vacuum never acts now, nor what only ends or runs.
        still = _domain(entity_id) in KIND_DOMAINS | END_ONLY_DOMAINS or end in RUN_ENDS
        other = end if still else _other(entity_id, end)
        act_now = not still and not _is_at(entity_id, other, state)
        if end == "on" and _domain(entity_id) == "switch" and self._hooks.is_ad_blocker(entity_id):
            if state == "unavailable":
                # The call would be passed over, and the tile say that it is off.
                raise TimedActionError("unavailable", "the switch does not answer now")
            return await self._async_start_pause(entity_id, minutes, ends_at, act_now, user_id)
        slowly = _valid_fade(entity_id, fade, end, self._hooks.attributes_of(entity_id) or {})
        new_fade = None if slowly is None else await self._new_fade(entity_id, slowly, end, comes_on=act_now and end == "off")
        # The old timer goes first, so the state change below cannot drop the
        # new one. A failed call puts it back: the disk still holds it.
        old = self._timers.get(entity_id)
        faded = old or self._unfinished(entity_id)
        self._drop(entity_id)
        if _domain(entity_id) == "light":
            for one in self._lamps(entity_id) or [entity_id]:
                self._forget_late(one)
        if act_now:
            self._claim(entity_id, turns_on=other == "on")
            # Not faint for a moment first.
            lamps = (self._lamps(entity_id) or [entity_id]) if other == "on" else []
            kept = {one: self._kept.pop(one) for one in lamps if one in self._kept}
            try:
                if len(kept) < len(lamps) or not lamps:
                    await self._hooks.call(entity_id, _service(entity_id, other), user_id)
                for one, held in kept.items():
                    await self._hooks.call_with(one, "turn_on", held.look, user_id)
            except TimedActionError:
                self._kept.update(kept)
                if old is not None and entity_id not in self._timers:
                    self._timers[entity_id] = old
                    self._schedule(entity_id)
                raise
        if _domain(entity_id) == "media_player":
            # What plays now has an end of its own.
            for one in (entity_id, *(self._members(entity_id) or ())):
                self._play_on(one)
        now = self._hooks.now()
        if ends_at is None:
            ends_at = float(round(now + minutes * 60))
        timer = Timer(entity_id, ends_at, end, user_id, now, until is not None)
        timer.softer = softer and _domain(entity_id) == "media_player"
        timer.sound = bool(faded is not None and faded.sound if sound is None else sound)
        if faded is not None:
            self._keep_or_give_back(faded, timer)
            if new_fade is None or not new_fade.is_out:
                self._fade_over(faded, REASON_CANCELLED, turned_off=act_now and other == "off")
            if new_fade is None:
                self._let_go(faded, REASON_CANCELLED)
        if new_fade is not None:
            timer.fade = new_fade
            if new_fade.is_out:
                new_fade.begin(now, None)
                for one, part in new_fade.parts(entity_id).items():
                    self._kept.pop(one, None)
                    level = None if act_now else self._level(one)
                    part.begin(now, level)
                    if level is not None:
                        part.whole = part.whole or round(level)
                        part.note(now, level)
        timer.was_at = _is_at(entity_id, end, self._hooks.state_of(entity_id))
        self._timers[entity_id] = timer
        self._schedule(entity_id)
        await self._changed()
        return int(timer.ends_at)

    async def _async_start_pause(
        self, entity_id: str, minutes: int | None, ends_at: float | None, act_now: bool, user_id: str | None
    ) -> int:
        """Pause an ad blocker: the timer first, then the switch."""
        old, now = self._timers.get(entity_id), self._hooks.now()
        timer = Timer(
            entity_id, float(round(now + (minutes or 0) * 60)) if ends_at is None else ends_at, "on", user_id, now,
            ends_at is not None, paused=True, unsure=act_now,
        )
        self._drop(entity_id)
        self._timers[entity_id] = timer
        # A stop of Home Assistant from here on leaves a timer that turns it on.
        await self._save()
        failure: TimedActionError | None = None
        if act_now:
            try:
                await self._hooks.call(entity_id, _service(entity_id, "off"), user_id)
            except TimedActionError as err:
                failure = err
            except BaseException:
                # The request went away in the middle of the call.
                if self._timers.get(entity_id) is timer:
                    self._schedule(entity_id)
                raise
        if self._timers.get(entity_id) is not timer:
            # Somebody ended it or started another during the call.
            if failure is not None:
                raise failure
            return int(timer.ends_at)
        if failure is not None and (failure.code != "failed" or (old is not None and old.paused)):
            # Refused, so nothing was sent; or the pause that runs turns it on.
            del self._timers[entity_id]
            if old is not None:
                self._timers[entity_id] = old
                self._schedule(entity_id)
            await self._save()
            raise failure
        if failure is None or _is_at(entity_id, "off", self._hooks.state_of(entity_id)):
            # An error after the call got through: it is off, so it is paused.
            timer.unsure, failure = False, None
        if ends_at is None:
            # The minutes count from when it is off.
            timer.started_at = self._hooks.now()
            timer.ends_at = float(round(timer.started_at + (minutes or 0) * 60))
        self._schedule(entity_id)
        await self._changed()
        if failure is not None:
            raise failure
        return int(timer.ends_at)

    def _locks_by_itself(self, entity_id: str) -> bool:
        """Whether Home Assistant takes ``lock.lock`` with no code: its lock
        entity checks the default code of the entity's options against
        ``code_format``, and refuses the call when that does not match."""
        code_format = (self._hooks.attributes_of(entity_id) or {}).get("code_format")
        if not isinstance(code_format, str) or not code_format:
            return True
        try:
            return re.match(code_format, self._hooks.default_code_of(entity_id)) is not None
        except re.error:
            return True

    async def _async_start_boost(
        self,
        entity_id: str,
        minutes: int | None,
        ends_at: float | None,
        at: bool,
        raw_values: Any,
        user_id: str | None,
    ) -> int:
        state = self._hooks.state_of(entity_id)
        if state is None:
            raise TimedActionError("not_found", "no such entity")
        attrs = self._hooks.attributes_of(entity_id) or {}
        values = _valid_set(entity_id, raw_values, attrs)
        if not await self._hooks.may_control(user_id, entity_id):
            raise TimedActionError("not_permitted", "this user may not control that entity")
        old = self._timers.get(entity_id)
        # What goes back: a boost that replaces a boost keeps the first
        # one's values, so the end goes back to before both.
        back: dict[str, Any] = dict(old.back or {}) if old is not None and old.end == END_RESTORE else {}
        keys = list(values)
        # A fan's preset and speed are one setting: keep both, so a fan on
        # Auto goes back to Auto, not to the speed Auto had.
        if _domain(entity_id) == "fan" and ("preset_mode" in values or "percentage" in values):
            keys += ["preset_mode", "percentage"]
        for key in keys:
            back.setdefault(key, _current(entity_id, key, state, attrs))
        if _domain(entity_id) in ("fan", "humidifier"):
            back.setdefault("on", state == "on")
        self._drop(entity_id)
        done: list[tuple[str, dict[str, Any]]] = []
        try:
            for service, data in _apply_calls(entity_id, values, was_on=state == "on"):
                await self._hooks.call_with(entity_id, service, data, user_id)
                done.append((service, data))
        except TimedActionError:
            # Undo what was set, as far as it goes, and keep the old timer.
            if done:
                undo = {key: value for key, value in back.items() if any(key in data for _, data in done)}
                for service, data in _restore_calls(entity_id, undo, attrs):
                    try:
                        await self._hooks.call_with(entity_id, service, data, user_id)
                    except TimedActionError:
                        pass
            if old is not None and entity_id not in self._timers:
                self._timers[entity_id] = old
                self._schedule(entity_id)
            raise
        now = self._hooks.now()
        if ends_at is None:
            ends_at = float(round(now + (minutes or 0) * 60))
        timer = Timer(entity_id, ends_at, END_RESTORE, user_id, now, at, values, back)
        self._timers[entity_id] = timer
        self._schedule(entity_id)
        await self._changed()
        return int(timer.ends_at)

    async def _async_restore(self, timer: Timer, *, always: bool) -> str:
        """Put a boost's ``back`` back. Returns the reason it ended:
        ``changed`` when someone changed a key the boost set (and ``always``
        is false), else ``time_up``. Raises :class:`TimedActionError`
        (``failed``) while the entity is unavailable or a call fails."""
        entity_id = timer.entity_id
        state = self._hooks.state_of(entity_id)
        if state is None or state in _GONE_STATES:
            raise TimedActionError("failed", "the entity is unavailable")
        attrs = self._hooks.attributes_of(entity_id) or {}
        if not always:
            for key, wanted in (timer.set or {}).items():
                if not _matches(key, _current(entity_id, key, state, attrs), wanted, attrs):
                    return REASON_CHANGED
        for service, data in _restore_calls(entity_id, timer.back or {}, attrs):
            await self._hooks.call_with(entity_id, service, data, timer.user_id)
        return REASON_TIME_UP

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
        if timer is None and end == "cancel":
            # Its time is up, but a failed end would be tried again.
            timer = self._unfinished(entity_id)
        if timer is None:
            raise TimedActionError("no_timer", "no timer runs on that entity")
        if not await self._hooks.may_control(user_id, entity_id):
            raise TimedActionError("not_permitted", "this user may not control that entity")
        if end == "now" and timer.paused:
            timer.ends_at = self._hooks.now()
            await self._async_resume(timer, REASON_ENDED_NOW)
            if self._timers.get(entity_id) is timer and not timer.took:
                raise TimedActionError("failed", "the switch does not answer; it is turned on once it does")
            return None
        if end == "now":
            await self._end_now(timer, user_id)
            return None
        if end == "cancel":
            self._drop(entity_id)
            await self._changed()
            self._ended(timer, REASON_CANCELLED)
            return None
        if end is not None:
            raise TimedActionError("invalid", "end must be now or cancel")
        if timer.end in RUN_ENDS and until is None:
            raise TimedActionError("invalid", f"{timer.end} takes until, a time of day")
        now, ended_at = self._hooks.now(), timer.ends_at
        if until is not None:
            timer.ends_at = self._until(until)
            timer.at = True
        elif minutes is None:
            raise TimedActionError("invalid", "minutes, until or end is required")
        else:
            minutes = _valid_minutes(minutes, BOOST_MAX_MINUTES if timer.end == END_RESTORE else MAX_MINUTES)
            timer.ends_at = float(round(now + minutes * 60))
            timer.at = False
        # The ring's length starts again from here.
        timer.started_at = now
        timer.late, timer.tries, timer.took = False, 0, False
        if timer.fade is not None:
            timer.fade.turn_to(now, ended_at)
        self._keep_or_give_back(timer, timer)
        self._schedule(entity_id)
        await self._changed()
        return int(timer.ends_at)

    async def _end_now(self, timer: Timer, user_id: str | None) -> None:
        """Somebody ends it before its time. It stays on disk until that worked, and
        goes on when it did not."""
        entity_id = timer.entity_id
        self._drop(entity_id)
        self._trying[entity_id] = timer
        is_done = False
        try:
            await self._changed()
            if timer.end == END_RESTORE:
                # Ended at once from the card: put back whatever changed.
                await self._async_restore(timer, always=True)
            elif not timer.is_done(self._hooks.state_of(entity_id)):
                if _domain(entity_id) == "light" and self._hooks.state_of(entity_id) in _AWAY:
                    # The call would be passed over without an error.
                    raise TimedActionError("failed", "the light is unavailable")
                await self._async_stop(timer, user_id)
            is_done = True
        finally:
            if self._trying.get(entity_id) is timer:
                del self._trying[entity_id]
            if not is_done and entity_id not in self._timers and not self._closed:
                timer.along = None
                self._timers[entity_id] = timer
                self._schedule(entity_id)
            # Written once more: without it, or with it as it goes on.
            await self._changed()
        self._ended(timer, REASON_ENDED_NOW)

    # ── states and endings ────────────────────────────────────────────

    async def async_note_state(
        self, entity_id: str, state: str | None, before: str | None = None, *, by_hand: bool = False,
        attrs: dict[str, Any] | None = None, attrs_before: dict[str, Any] | None = None,
    ) -> None:
        """An entity's state changed, from ``before`` when that is known. A
        timer whose entity reached its end state some other way has nothing
        left to do. ``by_hand``: a person, an automation or a script changed it
        (:func:`activity.is_by_hand`), which a paused ad blocker and a fade ask.

        Only getting there counts, never being there: a timer may start on a
        door that is locked already ("Lock in 30 min", to go out in 15), and
        on a valve that opens a moment later. Such a thing says ``locked`` or
        ``closed`` again with every change of an attribute, and when it comes
        back from being away. One that had left and was away for a moment in
        the timer's first minute may not have settled yet."""
        timer = self._timers.get(entity_id)
        if entity_id in self._late:
            await self._note_late(entity_id, state, before, attrs or {}, by_hand)
        elif entity_id in self._kept:
            await self._note_kept(entity_id, state, attrs or {})
        if entity_id in self._after:
            await self._note_after(entity_id, state, before, attrs or {}, attrs_before or {}, by_hand)
        fading = timer or self._unfinished(entity_id)
        for one in list(self._fading(entity_id)):
            is_its = await self._note_fade(one, entity_id, state, before, attrs or {}, attrs_before or {}, by_hand)
            if one is fading and is_its:
                return
        if fading is not None and fading.fade is not None and fading.fade.lamps and fading.fade.is_under_way:
            # Its lamps say it all, but for a group that is off.
            if state != "off" or not fading.fade.is_out:
                return
        if timer is None:
            unfinished = self._unfinished(entity_id)
            if unfinished is not None and _is_at(entity_id, unfinished.end, state):
                # It got there. Any next try must go now: somebody may lock
                # the door again, and it would unlock it.
                self._drop(entity_id)
                self._ended(unfinished, REASON_TIME_UP)
            return
        if timer.end in RUN_ENDS:
            if self._was_run(entity_id, state, before):
                await self._already_there(timer)
            return
        if timer.paused:
            await self._note_paused(timer, state, before, by_hand)
            return
        at = _is_at(entity_id, timer.end, state)
        was_at = timer.was_at
        if self._is_anothers(timer, state, at, before):
            self._drop(entity_id)
            await self._changed()
            self._ended(timer, REASON_CHANGED)
            return
        if state is not None and state not in _AWAY:
            timer.was_at = at
        if not at or before == state:
            return
        if before is None or before in _AWAY:
            if was_at is not False:
                return
            if before is not None and self._hooks.now() - timer.started_at < SETTLE_S:
                return
        if _domain(entity_id) == "media_player" and state == "idle":
            self._wait_idle(timer)
            return
        await self._already_there(timer)

    async def _note_paused(self, timer: Timer, state: str | None, before: str | None, by_hand: bool) -> None:
        """What a report says of a paused ad blocker: see the module's text."""
        entity_id = timer.entity_id
        if state == before or state is None or state in _GONE_STATES or entity_id in self._ending:
            return
        is_on = _is_at(entity_id, timer.end, state)
        if by_hand and is_on:
            await self._resumed(timer, REASON_TIME_UP if timer.late else REASON_ALREADY_THERE)
        elif by_hand and (timer.unsure or timer.said_on):
            # It was on, and somebody turns it off: for as long as they like.
            await self._resumed(timer, REASON_CHANGED)
        elif timer.late:
            if is_on and timer.took:
                await self._resumed(timer)
            elif not timer.took or before is None or before in _GONE_STATES:
                await self._async_resume(timer)
        elif is_on:
            if not timer.said_on:
                timer.said_on = True
                await self._changed()
        elif timer.unsure or timer.said_on:
            timer.unsure = timer.said_on = False
            await self._changed()

    async def _already_there(self, timer: Timer) -> None:
        self._drop(timer.entity_id)
        await self._changed()
        self._ended(timer, REASON_ALREADY_THERE)

    @staticmethod
    def _was_run(entity_id: str, state: str | None, before: str | None) -> bool:
        """Whether a button was pressed or a script started just now. A
        button's state is when it was pressed last, ``unknown`` before."""
        if state is None or state in _AWAY or before is None or before == "unavailable":
            return False
        return state != before and (_domain(entity_id) != "script" or state == "on")

    def _is_anothers(self, timer: Timer, state: str | None, at: bool, before: str | None) -> bool:
        """Whether a siren or a player at rest was started by something else,
        long after its timer: that one is not the timer's to end."""
        if _domain(timer.entity_id) not in END_ONLY_DOMAINS or timer.entity_id in self._idles:
            return False
        if at or state is None or state in _AWAY or before is None or before in _AWAY:
            return False
        return timer.was_at is True and self._hooks.now() - timer.started_at > SETTLE_S

    def _wait_idle(self, timer: Timer) -> None:
        """A player is idle between two songs, so its timer goes only when
        it still is after ``IDLE_S``."""
        entity_id = timer.entity_id
        if entity_id in self._idles:
            return

        async def look() -> None:
            self._idles.pop(entity_id, None)
            if self._timers.get(entity_id) is timer and _is_at(entity_id, timer.end, self._hooks.state_of(entity_id)):
                await self._already_there(timer)

        self._idles[entity_id] = self._hooks.schedule(self._hooks.now() + IDLE_S, look)

    async def _async_fire(self, entity_id: str) -> None:
        timer = self._timers.get(entity_id)
        self._cancels.pop(entity_id, None)
        if timer is None:
            return
        if timer.paused:
            await self._async_resume(timer)
            return
        if timer.fade is not None and timer.fade.is_read and not timer.is_done(self._hooks.state_of(entity_id)):
            await self._come_up_late(timer)
            return
        for one, part in timer.fade.parts(entity_id).items() if timer.fade is not None else ():
            if part.is_fresh and (level := self._level(one)) is not None:
                # The time was up during a restart, and it goes out from here.
                part.last = round(level)
        self._drop(entity_id)
        await self._changed()
        if timer.is_done(self._hooks.state_of(entity_id)):
            self._ended(timer, REASON_ALREADY_THERE)
            return
        await self._async_end(timer, 0)

    async def _async_resume(self, timer: Timer, reason: str = REASON_TIME_UP) -> None:
        """Turn a paused ad blocker back on. One that does not take it keeps
        its timer, late, until it does (:data:`LATE_S`)."""
        entity_id = timer.entity_id
        if entity_id in self._ending:
            return
        cancel = self._cancels.pop(entity_id, None)
        if cancel is not None:
            cancel()
        if not timer.late:
            timer.late = True
            await self._changed()
            if self._timers.get(entity_id) is not timer:
                return
        failure: TimedActionError | None = TimedActionError("failed", "the switch does not answer")
        if self._hooks.state_of(entity_id) not in (None, "unavailable"):
            self._ending[entity_id] = timer
            try:
                failure = await self._call_on(timer)
            finally:
                if self._ending.get(entity_id) is timer:
                    del self._ending[entity_id]
            if self._timers.get(entity_id) is not timer:
                # Somebody cancelled it or started another meanwhile.
                return
        state = self._hooks.state_of(entity_id)
        if failure is None:
            # Gone as it was asked: the call may have been passed over.
            took = state not in (None, "unavailable")
            if took and not timer.took:
                timer.tries = 0
            timer.took = took
            if took and (_is_at(entity_id, timer.end, state) or timer.tries >= len(END_RETRY_DELAYS)):
                await self._resumed(timer, reason)
                return
        elif self._hooks.now() >= timer.ends_at + LATE_S:
            _LOGGER.warning("A timer could not turn %s back on: %s", entity_id, failure.message)
            await self._resumed(timer, REASON_FAILED)
            return
        if self._closed:
            return
        wait = END_RETRY_DELAYS[min(timer.tries, len(END_RETRY_DELAYS) - 1)]
        timer.tries += 1

        async def again() -> None:
            if self._timers.get(entity_id) is timer:
                await self._async_resume(timer)

        self._cancels[entity_id] = self._hooks.schedule(self._hooks.now() + wait, again)

    async def _call_on(self, timer: Timer) -> TimedActionError | None:
        """The call that turns it on, as who paused it, else as Home Assistant."""
        failure: TimedActionError | None = None
        for user_id in dict.fromkeys((timer.user_id, None)):
            try:
                await self._hooks.call(timer.entity_id, self._service(timer), user_id)
                return None
            except TimedActionError as err:
                failure = err
                if err.code != "not_permitted":
                    break
        return failure

    async def _resumed(self, timer: Timer, reason: str = REASON_TIME_UP) -> None:
        """A pause is over. Of one nobody was told of, nobody is told this."""
        self._drop(timer.entity_id)
        await self._changed()
        if not timer.unsure:
            self._ended(timer, reason)

    async def _async_end(self, timer: Timer, attempt: int) -> None:
        """Do ``timer``'s end action, the ``attempt``-th try. A failed try
        waits for the next, while there is one. When it was over before the
        action was done (``_ending``), that was said already."""
        entity_id = timer.entity_id
        self._ending[entity_id] = timer
        reason = REASON_TIME_UP
        failure: TimedActionError | None = None
        try:
            if timer.end == END_RESTORE:
                reason = await self._async_restore(timer, always=False)
            elif timer.end in RUN_ENDS and self._hooks.opens(entity_id):
                # A script may do something else now than when it was planned.
                raise TimedActionError("invalid", "it may open, unlock, disarm or sound a siren now")
            elif timer.fade is not None and self._hooks.state_of(entity_id) in _AWAY:
                raise TimedActionError("failed", "the light is unavailable")
            else:
                await self._async_stop(timer, timer.user_id, lambda: self._ending.get(entity_id) is not timer, spares=True)
        except TimedActionError as err:
            failure = err
        finally:
            is_open = self._ending.get(entity_id) is timer
            if is_open:
                del self._ending[entity_id]
        if not is_open:
            return
        if failure is not None and not timer.is_done(self._hooks.state_of(entity_id)):
            if failure.code == "failed" and timer.end not in RUN_ENDS and attempt < len(END_RETRY_DELAYS):
                _LOGGER.info("A timer could not %s %s (%s); trying again", timer.end, entity_id, failure.message)
                self._retry(timer, attempt + 1)
                return
            _LOGGER.warning("A timer could not %s %s: %s", timer.end, entity_id, failure.message)
            self._ended(timer, REASON_FAILED)
            return
        self._ended(timer, reason)

    async def _async_stop(
        self, timer: Timer, user_id: str | None, is_over: Callable[[], bool] | None = None, *, spares: bool = False
    ) -> None:
        """The end action, and for a sound that went round the repeat back to
        off. What a player at rest says of its repeat may be nothing, so that
        is read before the stop. ``spares``: a group leaves out a lamp that goes
        slowly by a timer of its own."""
        entity_id = timer.entity_id
        if timer.fade is not None and not timer.fade.is_out:
            looks = {one: part.end_look for one, part in timer.fade.parts(entity_id).items()}
            failure = await self._light(timer, looks, user_id, is_over or (lambda: entity_id in self._timers))
            if failure is not None:
                raise failure
            return
        if timer.along is None:
            timer.along = self._stops_along(timer)
        if spares and timer.fade is not None:
            lamps = self._lamps(entity_id)
            free = [one for one in lamps if not self._is_anothers_lamp(timer, one)]
            if len(free) < len(lamps):
                for one in free:
                    self._claim(one, turns_on=False)
                await asyncio.gather(*(self._hooks.call(one, self._service(timer), user_id) for one in free))
                return
        self._claim(entity_id, turns_on=timer.end == "on")
        attrs = self._hooks.attributes_of(entity_id) or {}
        goes_round = timer.sound and attrs.get("repeat") == "one" and bool(_features(attrs) & _CAN_REPEAT)
        await self._hooks.call(entity_id, self._service(timer), user_id)
        if not goes_round:
            return
        try:
            await self._hooks.call_with(entity_id, "repeat_set", {"repeat": "off"}, user_id)
        except TimedActionError:
            _LOGGER.debug("The repeat of %s could not go off", entity_id)

    def _retry(self, timer: Timer, attempt: int) -> None:
        entity_id = timer.entity_id
        if self._closed:
            return

        async def again() -> None:
            self._retries.pop(entity_id, None)
            self._waiting.pop(entity_id, None)
            # A new timer took its place, or the entity got there.
            if entity_id in self._timers:
                return
            if timer.is_done(self._hooks.state_of(entity_id)):
                self._ended(timer, REASON_TIME_UP)
                return
            await self._async_end(timer, attempt)

        when = self._hooks.now() + END_RETRY_DELAYS[attempt - 1]
        self._retries[entity_id] = self._hooks.schedule(when, again)
        self._waiting[entity_id] = timer

    # ── a softer end ──────────────────────────────────────────────────

    def _volume(self, entity_id: str) -> float | None:
        """A player's volume, None when it cannot be set or is not known."""
        attrs = self._hooks.attributes_of(entity_id) or {}
        return _number(attrs.get("volume_level")) if _features(attrs) & _CAN_SET_VOLUME else None

    def _is_ours(self, timer: Timer) -> bool:
        """Whether the volume is still one of those the timer went through,
        so nobody set another. A player may be late to say it."""
        return self._is_own_volume(timer.entity_id, timer.volume, timer.sent)

    def _is_own_volume(self, entity_id: str, whole: float | None, sent: float | None) -> bool:
        now = self._volume(entity_id)
        if now is None or whole is None:
            # A player that is off says no volume.
            return True
        least = whole * SOFTER_LEFT if sent is None else sent
        return least - _VOLUME_SLACK <= now <= whole + _VOLUME_SLACK

    def _members(self, entity_id: str) -> list[str] | None:
        """The speakers that play along with a player, None when it says nothing
        of a group."""
        held = (self._hooks.attributes_of(entity_id) or {}).get("group_members")
        if not isinstance(held, (list, tuple)):
            return None
        return [one for one in held if isinstance(one, str) and one != entity_id and _domain(one) == "media_player"]

    def _whole(self, entity_id: str) -> float | None:
        """A player's volume before it goes softer. One that is soft from a timer
        before has the volume it had then."""
        now, after = self._volume(entity_id), self._after.get(entity_id)
        if now is not None and after is not None and after.volume is not None:
            self._forget_after(entity_id)
            if self._is_own_volume(entity_id, after.volume, after.sent):
                return after.volume
        return now

    def _plays(self, entity_id: str) -> Any:
        attrs = self._hooks.attributes_of(entity_id) or {}
        return attrs.get("media_title") or attrs.get("media_content_id")

    def _is_out(self, timer: Timer, one: str) -> bool:
        """Whether somebody took a speaker out of the timer's group, or started it
        on something else. A song that changed changed on the whole group."""
        members = self._members(timer.entity_id)
        own = self._members(one)
        if (members is not None and one not in members) or (own and timer.entity_id not in own):
            return True
        now, had = self._plays(one), timer.others_play.get(one)
        return bool(now and had) and now not in (had, self._plays(timer.entity_id))

    def _stops_along(self, timer: Timer) -> list[str]:
        """The speakers that stop with the timer's player."""
        if _domain(timer.entity_id) != "media_player":
            return []
        members = self._members(timer.entity_id)
        return [one for one in (timer.others if members is None else members) if not self._is_out(timer, one)]

    def _softer_level(self, entity_id: str, whole: float, share: float) -> float:
        """One that is soft already does not get louder first."""
        level, now = round(whole * share, 3), self._volume(entity_id)
        return level if now is None else min(level, now)

    async def _soften_others(self, timer: Timer, share: float, is_over: Callable[[], bool]) -> None:
        for one, whole in list(timer.others.items()):
            if is_over():
                return
            if self._is_out(timer, one):
                self._wait_for_rest(timer, [one], IDLE_S)
                continue
            timer.others_play[one] = self._plays(one)
            if not self._is_own_volume(one, whole, timer.others_sent.get(one)):
                # Somebody set another: it stays.
                timer.others.pop(one, None)
                continue
            level = self._softer_level(one, whole, share)
            try:
                await self._hooks.call_with(one, "volume_set", {"volume_level": level}, timer.user_id)
                timer.others_sent[one] = level
            except TimedActionError:
                _LOGGER.debug("The volume of %s could not go down", one)

    async def _soften(self, timer: Timer) -> None:
        """One step down, and the next in ``SOFTER_STEP_S``."""
        entity_id = timer.entity_id
        self._fades.pop(entity_id, None)
        left = timer.ends_at - self._hooks.now()
        planned = (timer.ends_at, timer.started_at)

        def is_over() -> bool:
            """Whether it ended or was changed, also during a call."""
            return self._closed or self._timers.get(entity_id) is not timer or (timer.ends_at, timer.started_at) != planned

        if is_over() or left <= 0:
            return
        if not _is_at(entity_id, timer.end, self._hooks.state_of(entity_id)):
            if timer.volume is None:
                timer.volume = self._whole(entity_id)
                if not timer.volume:
                    timer.volume, timer.softer = None, False
                    return
                found = {one: self._whole(one) for one in self._members(entity_id) or ()}
                timer.others = {one: volume for one, volume in found.items() if volume}
                # On disk, so a restart now still gives it back.
                await self._save()
                if is_over():
                    return
            elif not self._is_ours(timer):
                # Somebody set another: it stays.
                timer.volume, timer.sent, timer.softer = None, None, False
                self._wait_for_rest(timer, list(timer.others), IDLE_S)
                await self._save()
                return
            share = max(SOFTER_LEFT, min(1.0, (left - SOFTER_STEP_S) / SOFTER_S))
            level = self._softer_level(entity_id, timer.volume, share)
            try:
                await self._hooks.call_with(entity_id, "volume_set", {"volume_level": level}, timer.user_id)
                if not is_over():
                    timer.sent = level
            except TimedActionError:
                _LOGGER.debug("The volume of %s could not go down", entity_id)
            await self._soften_others(timer, share, is_over)
        if not is_over():
            self._plan_softer(timer, self._hooks.now() + SOFTER_STEP_S)

    def _plan_softer(self, timer: Timer, when: float) -> None:
        if when >= timer.ends_at:
            return

        async def step() -> None:
            await self._soften(timer)

        self._fades[timer.entity_id] = self._hooks.schedule(when, step)

    def _keep_or_give_back(self, old: Timer, new: Timer) -> None:
        """What a new end does with the volume of a player that goes softer.
        One that softens at once goes on from the full volume: the player may
        be late to say that it has it back."""
        if new.softer and new.ends_at - self._hooks.now() <= SOFTER_S + SOFTER_STEP_S:
            if self._is_ours(old):
                new.volume, new.sent = old.volume, None
                new.others, new.others_sent = old.others, {}
                return
            old.volume = None
        self._volume_back(old, 0)

    def _volume_back(self, timer: Timer, wait: float) -> None:
        """Gives a player and those that play along their volume back, also while
        they play: somebody cancelled or moved the timer."""
        whole = {
            one: volume for one, (volume, sent) in self._softened(timer).items()
            if self._is_own_volume(one, volume, sent)
        }
        timer.volume, timer.sent, timer.others, timer.others_sent = None, None, {}, {}
        if not whole:
            return

        async def back() -> None:
            for one, volume in whole.items():
                await self._send_volume(one, volume, timer.user_id)

        self._hooks.schedule(self._hooks.now() + wait, back)

    async def _send_volume(self, entity_id: str, volume: float, user_id: str | None) -> None:
        try:
            await self._hooks.call_with(entity_id, "volume_set", {"volume_level": volume}, user_id)
        except TimedActionError:
            _LOGGER.debug("The volume of %s could not go back", entity_id)

    @staticmethod
    def _softened(timer: Timer) -> dict[str, tuple[float, float | None]]:
        """Each player the timer made softer: its volume from before, and the last
        one sent."""
        out = {one: (volume, timer.others_sent.get(one)) for one, volume in timer.others.items()}
        if timer.volume is not None:
            out[timer.entity_id] = (timer.volume, timer.sent)
        return out

    # ── players after their timer ─────────────────────────────────────

    def _wind_down(self, timer: Timer, reason: str) -> None:
        """A player's timer is over. The speakers of its group stop too, unless it
        came to rest before its time, and every volume goes back at rest."""
        is_up = reason != REASON_ALREADY_THERE or self._hooks.now() >= timer.ends_at
        stops = (self._stops_along(timer) if timer.along is None else timer.along) if is_up else []
        for one in list(self._softened(timer)):
            self._wait_for_rest(timer, [one], VOLUME_BACK_S if one == timer.entity_id or one in stops else IDLE_S)
        for one in stops:
            self._after.setdefault(one, After(timer.user_id)).stops = True
            self._look_at(one, VOLUME_BACK_S)

    def _wait_for_rest(self, timer: Timer, players: list[str], wait: float = VOLUME_BACK_S) -> None:
        """These get their volume back once they no longer play. ``wait``: how long
        one that nobody stopped has to be idle for that."""
        softened = self._softened(timer)
        for one in players:
            volume, sent = softened[one]
            if one == timer.entity_id:
                timer.volume, timer.sent = None, None
            else:
                timer.others.pop(one, None)
                timer.others_sent.pop(one, None)
            if self._is_own_volume(one, volume, sent):
                now = self._volume(one)
                said = now is not None and sent is not None and abs(now - sent) <= _VOLUME_SLACK
                self._after[one] = After(timer.user_id, volume, sent, said=said)
                self._look_at(one, wait)

    def _look_at(self, entity_id: str, wait: float) -> None:
        cancel = self._looks.pop(entity_id, None)
        if cancel is not None:
            cancel()
        if self._closed:
            return

        async def look() -> None:
            self._looks.pop(entity_id, None)
            await self._look(entity_id)

        self._looks[entity_id] = self._hooks.schedule(self._hooks.now() + wait, look)

    async def _look(self, entity_id: str) -> None:
        """At rest it gets its volume back. One that still plays is stopped, and
        looked at again."""
        after = self._after.get(entity_id)
        if after is None:
            return
        state = self._hooks.state_of(entity_id)
        is_away = state is None or state in _AWAY
        # Idle it may be between two songs, as long as nobody has stopped it.
        is_between = state == "idle" and after.stops and not after.tries
        if not is_away and not is_between and _is_at(entity_id, "off", state):
            self._forget_after(entity_id)
            if after.volume is not None and self._is_own_volume(entity_id, after.volume, after.sent):
                await self._send_volume(entity_id, after.volume, after.user_id)
        elif after.stops and after.tries < len(_GROUP_WAITS):
            after.tries += 1
            service = _player_service(self._hooks.attributes_of(entity_id) or {})
            if service is not None and not is_away:
                try:
                    await self._hooks.call(entity_id, service, after.user_id)
                except TimedActionError as err:
                    _LOGGER.info("%s could not stop with its group: %s", entity_id, err.message)
            if self._after.get(entity_id) is after and after.stops:
                self._look_at(entity_id, _GROUP_WAITS[after.tries - 1])
        else:
            self._play_on(entity_id)
        await self._save()

    async def _note_after(
        self, entity_id: str, state: str | None, before: str | None, attrs: dict[str, Any], attrs_before: dict[str, Any],
        by_hand: bool,
    ) -> None:
        """A player whose timer is over says something."""
        after = self._after[entity_id]
        if state is None or state in _AWAY:
            return
        now = _number(attrs.get("volume_level"))
        if after.volume is not None and now is not None:
            is_sent = after.sent is not None and abs(now - after.sent) <= _VOLUME_SLACK
            if not is_sent and (after.said or not self._is_own_volume(entity_id, after.volume, after.sent)):
                # Somebody set another: it stays.
                after.volume = None
                if not after.stops:
                    self._forget_after(entity_id)
                await self._save()
                if not after.stops:
                    return
            after.said = after.said or is_sent
        was_at = before is not None and _is_at(entity_id, "off", before)
        if _is_at(entity_id, "off", state):
            if state == before:
                return
            if after.tries:
                # It stopped: what plays on it later is somebody's.
                after.stops = False
            if after.tries or not after.stops:
                # Between two songs it is idle as well.
                self._look_at(entity_id, VOLUME_BACK_S if after.tries or state != "idle" else IDLE_S)
        elif after.stops and before in _AWAY:
            self._look_at(entity_id, VOLUME_BACK_S)
        elif by_hand and (was_at or attrs.get("media_title") != attrs_before.get("media_title")):
            self._play_on(entity_id)

    def _play_on(self, entity_id: str) -> None:
        """It is not stopped any more. Still soft, it waits until it is at rest."""
        after = self._after.get(entity_id)
        if after is not None:
            after.stops = False
            if after.volume is None:
                self._forget_after(entity_id)

    def _forget_after(self, entity_id: str) -> None:
        self._after.pop(entity_id, None)
        cancel = self._looks.pop(entity_id, None)
        if cancel is not None:
            cancel()

    def _load_after(self, players: Any) -> None:
        for entity_id, raw in players.items() if isinstance(players, dict) else ():
            volume = _number(raw.get("volume")) if isinstance(raw, dict) else None
            if volume is None or _domain(entity_id) != "media_player":
                continue
            user_id = raw.get("user_id") if isinstance(raw.get("user_id"), str) else None
            self._after[entity_id] = After(user_id, volume, _number(raw.get("sent")))
            self._look_at(entity_id, IDLE_S)

    # ── a light that goes slowly (light_fade.py) ─────────────────────

    def _level(self, entity_id: str) -> float | None:
        """A light's level, None while it is off or does not say."""
        if self._hooks.state_of(entity_id) != "on":
            return None
        return number((self._hooks.attributes_of(entity_id) or {}).get("brightness"))

    def _lamps(self, entity_id: str) -> list[str]:
        """The real lamps of a group, also of the groups in it. None when it is a
        lamp or does not say."""
        found, seen, groups = [], {entity_id}, [entity_id]
        while groups:
            held = (self._hooks.attributes_of(groups.pop(0)) or {}).get("entity_id")
            for one in held if isinstance(held, (list, tuple)) else ():
                if not isinstance(one, str) or one in seen or _domain(one) != "light":
                    continue
                seen.add(one)
                inner = (self._hooks.attributes_of(one) or {}).get("entity_id")
                (groups if isinstance(inner, (list, tuple)) else found).append(one)
        return found

    def _fading(self, entity_id: str) -> Iterator[Timer]:
        """The timers whose fade this lamp is in."""
        for held in (self._timers, self._ending, self._waiting):
            for timer in held.values():
                if timer.fade is not None and entity_id in timer.fade.parts(timer.entity_id):
                    yield timer

    def _comes_first(self, one: Timer, other: Timer) -> bool:
        """Whether a lamp in both follows ``one``: the timer of the fewest lamps, else
        the newest."""
        assert one.fade is not None and other.fade is not None
        sizes = len(one.fade.parts(one.entity_id)), len(other.fade.parts(other.entity_id))
        if sizes[0] != sizes[1]:
            return sizes[0] < sizes[1]
        return (one.started_at, one.entity_id) > (other.started_at, other.entity_id)

    def _others(self, lamp: str, timer: Timer) -> Iterator[tuple[Timer, Fade]]:
        """The other timers under way that still have this lamp, each with its part."""
        for other in list(self._fading(lamp)):
            part = other.fade.parts(other.entity_id)[lamp] if other.fade is not None else None
            if other is not timer and part is not None and part.is_under_way and not part.is_done_with:
                yield other, part

    def _is_anothers_lamp(self, timer: Timer, lamp: str) -> bool:
        """Whether the lamp goes slowly by another timer now, and not by this one."""
        return any(self._comes_first(other, timer) for other, _ in self._others(lamp, timer))

    def _claim(self, entity_id: str, *, turns_on: bool) -> None:
        """A timer is about to turn a light on or off. In a bigger fade that lamp is
        not called any more; a smaller one goes on, whatever the lamp says now."""
        if _domain(entity_id) != "light":
            return
        now, lamps = self._hooks.now(), self._lamps(entity_id) or [entity_id]
        for lamp in lamps:
            for other in self._fading(lamp):
                if other.entity_id == entity_id or other.fade is None or not other.fade.is_under_way:
                    continue
                parts = other.fade.parts(other.entity_id)
                if len(lamps) > len(parts):
                    parts[lamp].after_another(now)
                elif turns_on:
                    parts[lamp].is_taken = True
                else:
                    parts[lamp].is_left = True

    def _let_go(self, timer: Timer, reason: str) -> None:
        """A fade is over. A lamp that is in a bigger one too goes on with that only
        when this one was cancelled or failed, and only to go out."""
        if timer.fade is None or not timer.fade.is_under_way:
            return
        now = self._hooks.now()
        for lamp in timer.fade.parts(timer.entity_id):
            for other, part in self._others(lamp, timer):
                if not self._comes_first(timer, other):
                    continue
                if part.is_out and reason in (REASON_CANCELLED, REASON_FAILED):
                    part.after_another(now)
                    if self._timers.get(other.entity_id) is other:
                        self._plan_fade(other, now)
                else:
                    part.is_taken = True

    async def _come_up_late(self, timer: Timer) -> None:
        """Its time to be up passed while Home Assistant was down. Long ago: nothing
        comes on any more. Else it comes up now, from where it is or the faintest."""
        entity_id, fade, now = timer.entity_id, timer.fade, self._hooks.now()
        late = now - timer.ends_at
        if fade is None or late > TOO_LATE_S:
            self._drop(entity_id)
            await self._changed()
            self._ended(timer, REASON_FAILED)
            return
        self._begin_up(timer, now, max(LEAST_UP_S, fade.minutes * 60 - late))
        self._schedule(entity_id)
        self._plan_fade(timer, now)
        await self._changed()

    def _begin_up(self, timer: Timer, now: float, rest: float) -> None:
        fade = timer.fade
        if fade is None:
            return
        for one, part in fade.parts(timer.entity_id).items():
            white = number((self._hooks.attributes_of(one) or {}).get("color_temp_kelvin"))
            if part.kelvin is not None and white is not None and self._level(one) is not None:
                part.kelvin = (round(min(white, part.kelvin[1])), part.kelvin[1])
            part.begin(now, self._level(one) or 0)
            part.last, part.is_fresh, part.is_read = None, False, False
            self._kept.pop(one, None)
        if fade.lamps:
            fade.begin(now, 0)
            fade.is_fresh = fade.is_read = False
        timer.ends_at, timer.started_at = float(round(now + rest)), now

    async def _light(
        self, timer: Timer, looks: dict[str, dict[str, Any]], user_id: str | None, is_over: Callable[[], bool]
    ) -> TimedActionError | None:
        """Turn each lamp of a fade on as its look says, all at once as a group
        does. One is passed over when the fade is over by then, or somebody turned
        it off. Returns what went wrong."""
        fade = timer.fade
        parts = fade.parts(timer.entity_id) if fade is not None else {}

        async def send(one: str, look: dict[str, Any]) -> TimedActionError | None:
            part = parts[one]
            if is_over() or part.is_done_with or self._is_anothers_lamp(timer, one):
                return None
            if part.is_out and self._hooks.state_of(one) != "on":
                return None
            part.note(self._hooks.now(), look["brightness"], self._level(one))
            try:
                await self._hooks.call_with(one, "turn_on", look, user_id)
            except TimedActionError as err:
                return err
            return None

        said = await asyncio.gather(*(send(one, look) for one, look in looks.items()))
        return next((err for err in said if err is not None), None)

    async def _new_fade(self, entity_id: str, minutes: int, end: str, *, comes_on: bool) -> Fade:
        """A fade that has not begun. A group that goes out does so with the lamps
        that are on, or with all of them when the start turns it on (``comes_on``)."""
        lamps = self._lamps(entity_id)
        if not lamps:
            return await self._lamp_fade(entity_id, minutes, end)
        if end == "off" and not comes_on:
            lamps = [one for one in lamps if self._hooks.state_of(one) == "on"] or lamps
        fade = Fade(end, minutes)
        parts = await asyncio.gather(*(self._lamp_fade(one, minutes, end) for one in lamps))
        fade.lamps = dict(zip(lamps, parts, strict=True))
        return fade

    async def _lamp_fade(self, lamp: str, minutes: int, end: str) -> Fade:
        """One lamp's, with the level it has otherwise. One that takes the place of
        another keeps what was before both."""
        fade = Fade(end, minutes)
        held = (timer.fade.parts(timer.entity_id)[lamp] for timer in self._fading(lamp) if timer.fade is not None)
        old = next((part for part in held if part.is_under_way), None)
        kept = self._kept.get(lamp)
        if old is not None:
            fade.whole, fade.white = old.whole, old.own_white
        elif kept is not None:
            fade.whole, fade.white = kept.whole, kept.kelvin
        attrs = self._hooks.attributes_of(lamp) or {}
        if fade.is_out:
            if old is None and fade.white is None and attrs.get("color_mode") == "color_temp":
                white = number(attrs.get("color_temp_kelvin"))
                fade.white = None if white is None else round(white)
            return fade
        had = attrs if self._level(lamp) is not None else await self._hooks.last_light(lamp)
        fade.whole = fade.whole or round(number(had.get("brightness")) or 0) or None
        if fade.white is not None or not has_color(had):
            fade.kelvin = warm_start(attrs, fade.white or number(had.get("color_temp_kelvin")))
        return fade

    async def _fade_step(self, timer: Timer) -> None:
        """Bring each lamp to where it should be now, and plan the next step."""
        entity_id, fade = timer.entity_id, timer.fade
        self._fades.pop(entity_id, None)
        now = self._hooks.now()
        planned = (timer.ends_at, timer.started_at)

        def is_over() -> bool:
            return self._closed or self._timers.get(entity_id) is not timer or (timer.ends_at, timer.started_at) != planned

        if fade is None or is_over() or now >= timer.ends_at:
            return
        is_late = now - (timer.ends_at - fade.minutes * 60) > 2 * STEP_S
        if fade.is_read and is_late and not fade.is_under_way and timer.ends_at - now < LEAST_UP_S:
            # Home Assistant was down when it had to begin.
            self._begin_up(timer, now, LEAST_UP_S)
            self._schedule(entity_id)
            self._plan_fade(timer, now)
            await self._changed()
            return
        fade.is_read = False
        parts = fade.parts(entity_id)
        is_new = not fade.is_under_way
        if is_new:
            fade.begin(now, 0)
            for one, part in parts.items():
                part.begin(now, 0)
                self._kept.pop(one, None)
        looks: dict[str, dict[str, Any]] = {}
        waits = []
        for one, part in parts.items():
            state, level = self._hooks.state_of(one), self._level(one)
            if part.is_done_with or state is None or state in _AWAY or (state == "off" and fade.is_out):
                # Away, or not on yet since the start turned it on.
                continue
            if self._is_anothers_lamp(timer, one) or (fade.is_out and not level):
                # Of a lamp that says no level nobody knows what is darker: it only goes
                # off at the end.
                continue
            if part.level is None:
                part.begin(now, level)
                part.whole = part.whole or round(part.level or 255)
                part.note(now, level)
                is_new = True
            if part.is_fresh:
                part.is_fresh = False
                if level is not None and not part.was_left_alone(now, timer.ends_at, level):
                    await self._end_changed(timer)
                    return
            target = part.level_at(now, timer.ends_at)
            if target is None:
                continue
            if fade.is_out and level:
                # A lamp that goes out never gets brighter.
                target = min(target, round(level))
            if target != part.last or state != "on":
                looks[one] = {"brightness": target}
                white = part.kelvin_at(now, timer.ends_at)
                if white is not None:
                    looks[one]["color_temp_kelvin"] = white
                part.sent_on_at = part.sent_on_at or now
                part.last = target
            waits.append(part.next_step_at(now, timer.ends_at) - now)
        if is_new:
            await self._save()
        if looks and await self._light(timer, looks, timer.user_id, is_over) is not None:
            _LOGGER.debug("%s could not dim; the next step makes up for it", entity_id)
        if not is_over():
            self._plan_fade(timer, self._hooks.now() + min(waits, default=STEP_S))

    def _plan_fade(self, timer: Timer, when: float) -> None:
        cancel = self._fades.pop(timer.entity_id, None)
        if cancel is not None:
            cancel()
        if when >= timer.ends_at:
            return

        async def step() -> None:
            await self._fade_step(timer)

        self._fades[timer.entity_id] = self._hooks.schedule(when, step)

    async def _note_fade(
        self, timer: Timer, lamp: str, state: str | None, before: str | None,
        attrs: dict[str, Any], attrs_before: dict[str, Any], by_hand: bool,
    ) -> bool:
        """What a report says of a lamp that goes slowly. True when nothing else
        is to be made of it."""
        if timer.fade is None or not timer.fade.is_under_way or state is None:
            return False
        part = timer.fade.parts(timer.entity_id)[lamp]
        now = self._hooks.now()
        if state == "on" and (said := number(attrs.get("brightness"))) is not None:
            part.said = said
        if state in _AWAY or part.is_taken or self._is_anothers_lamp(timer, lamp):
            return True
        if state == "off":
            if part.is_out or before != "on":
                # One that goes out is there. One that comes up is sent on again.
                return not part.is_out
            if by_hand or part.is_left or part.sent_on_at is None or now - part.sent_on_at > SETTLES_S:
                part.is_left = True
                if all(one.is_done_with for one in timer.fade.parts(timer.entity_id).values()):
                    await self._end_changed(timer)
            return True
        if before is None or before in _AWAY:
            # Back again, often brighter than it should be.
            part.last = None
            if self._timers.get(timer.entity_id) is timer:
                self._plan_fade(timer, now)
            return True
        if part.level is None or part.is_left:
            # It has just been turned on, and the way begins at what it says. Or it
            # does not go that way any more.
            return True
        if not by_hand and part.sent_on_at is not None and not part.is_out and now - part.sent_on_at <= SETTLES_S:
            # It may come on as it was last, before it does what it was told.
            return True
        level, level_before = number(attrs.get("brightness")), number(attrs_before.get("brightness"))
        is_new = before != "on" or level != level_before
        is_own = level is None or not is_new or part.is_own(now, level)
        is_told = by_hand and now - (part.since or 0) > _CONTEXT_S and (
            (is_new and level is not None) or attrs.get("xy_color") != attrs_before.get("xy_color")
        )
        if not is_own or is_told or color_changed(attrs_before, attrs, part, now, timer.ends_at):
            await self._end_changed(timer)
        return True

    async def _end_changed(self, timer: Timer) -> None:
        """Somebody else set the light: it stays as they want it."""
        self._drop(timer.entity_id)
        await self._changed()
        self._ended(timer, REASON_CHANGED)

    def _fade_over(self, timer: Timer, reason: str, *, turned_off: bool = False) -> None:
        """A fade is over. A lamp that is off now has its level from before kept for
        the next time; one whose fade was cancelled gets it back. ``turned_off``: a
        new timer has just turned it off, and it may not say so yet."""
        fade, now = timer.fade, self._hooks.now()
        if fade is None:
            return
        for one, part in fade.parts(timer.entity_id).items():
            if not part.is_under_way or not part.whole or part.is_taken or self._is_anothers_lamp(timer, one):
                continue
            # What it comes on with the next time: the last it was sent, or said when
            # it came back from being away.
            last = part.last or part.said or (part.level_at(now, timer.ends_at) if part.is_fresh or part.is_out else None)
            if last is None or last >= part.whole:
                continue
            went_out = turned_off or part.is_left or (part.is_out and reason not in (REASON_CANCELLED, REASON_CHANGED))
            kept = Kept(part.whole, round(last), part.own_white, timer.user_id, out_at=now)
            if went_out or self._hooks.state_of(one) != "on":
                self._kept[one] = kept
                self._hooks.schedule(now, self._save)
            elif reason == REASON_CANCELLED and part.is_out and next(self._others(one, timer), None) is None:
                self._give_back(one, kept)

    def _give_back(self, lamp: str, kept: Kept) -> None:
        async def back() -> None:
            if self._hooks.state_of(lamp) != "on":
                return
            try:
                await self._hooks.call_with(lamp, "turn_on", kept.look, kept.user_id)
            except TimedActionError:
                _LOGGER.debug("The level of %s could not go back", lamp)

        self._hooks.schedule(self._hooks.now(), back)

    def _load_kept(self, lamps: Any) -> None:
        for entity_id, raw in lamps.items() if isinstance(lamps, dict) else ():
            kept = Kept.from_dict(raw)
            if kept is not None and _domain(entity_id) == "light":
                self._kept[entity_id] = kept

    @callback
    def note_call(self, service: Any, data: Any, *, is_timers: bool = False) -> None:
        """Somebody calls ``light`` or ``homeassistant`` to turn things on or off.
        Turned on with no level a lamp that a fade left faint may have its own back.
        Turned off one that goes slowly is not called any more. ``is_timers``: the
        call is the timers' own."""
        if service not in ("turn_on", "turn_off", "toggle") or not isinstance(data, dict):
            return
        named = data.get("entity_id")
        if isinstance(named, str):
            named = [one.strip() for one in named.split(",")]
        for entity_id in named if isinstance(named, (list, tuple)) else ():
            if not isinstance(entity_id, str) or _domain(entity_id) != "light":
                continue
            turns_on = service == "turn_on" or (service == "toggle" and self._hooks.state_of(entity_id) != "on")
            for lamp in self._lamps(entity_id) or [entity_id]:
                kept = self._kept.get(lamp)
                if turns_on:
                    self._forget_late(lamp)
                if not turns_on:
                    for timer in self._fading(lamp) if not is_timers else ():
                        if timer.fade is not None and timer.fade.is_under_way:
                            timer.fade.parts(timer.entity_id)[lamp].is_left = True
                elif kept is not None and (self._hooks.state_of(lamp) == "on" or not _LEVEL_KEYS.isdisjoint(data)):
                    # It is on already and stays as it is, or somebody asked for another.
                    del self._kept[lamp]
                    self._hooks.schedule(self._hooks.now(), self._save)
                elif kept is not None and self._hooks.state_of(lamp) == "off":
                    kept.asked_at = self._hooks.now()
                    if not _PLAIN_KEYS.issuperset(data):
                        # With a color of its own.
                        kept.kelvin = None

    async def _note_kept(self, lamp: str, state: str | None, attrs: dict[str, Any]) -> None:
        """A lamp whose last fade left it faint says something."""
        kept, now, level = self._kept[lamp], self._hooks.now(), number(attrs.get("brightness"))
        if state != "on" or level is None:
            return
        is_asked = kept.asked_at is not None and now - kept.asked_at <= ASKED_S
        if is_asked:
            await self._forget(lamp)
            if kept.is_faint(level):
                self._give_back(lamp, kept)
            return
        if kept.out_at is None or now > kept.out_at + LATE_WORD_S:
            # It came on some other way, and is as it is. Before that it may be a late word.
            await self._forget(lamp)

    # ── a lamp that did not go off with the rest ─────────────────────

    def _watch_late(self, timer: Timer) -> None:
        """A light's timer turned it off, or tried to. A lamp that was away may come
        back as bright as can be, and one may have missed the call."""
        entity_id = timer.entity_id
        lamps = self._lamps(entity_id)
        found = False
        for one in lamps or ([entity_id] if timer.fade is not None else []):
            state = self._hooks.state_of(one)
            if state is None or state == "off" or (timer.fade is not None and self._is_anothers_lamp(timer, one)):
                continue
            if state in _AWAY or lamps:
                found = True
                self._late[one] = Late(self._hooks.now() + LATE_OFF_S, timer.user_id)
                if state not in _AWAY:
                    self._look_late(one, END_RETRY_DELAYS[0])
        if found:
            self._hooks.schedule(self._hooks.now(), self._save)

    def _forget_late(self, lamp: str) -> None:
        cancel = self._late_looks.pop(lamp, None)
        if cancel is not None:
            cancel()
        if self._late.pop(lamp, None) is not None:
            self._hooks.schedule(self._hooks.now(), self._save)

    def _look_late(self, lamp: str, wait: float) -> None:
        cancel = self._late_looks.pop(lamp, None)
        if cancel is not None:
            cancel()
        if self._closed:
            return

        async def look() -> None:
            self._late_looks.pop(lamp, None)
            if lamp in self._late and self._hooks.state_of(lamp) == "on":
                await self._off_late(lamp)

        self._late_looks[lamp] = self._hooks.schedule(self._hooks.now() + wait, look)

    async def _off_late(self, lamp: str) -> None:
        late = self._late[lamp]
        if self._hooks.now() > late.until or late.tries >= len(END_RETRY_DELAYS):
            self._forget_late(lamp)
            return
        late.tries += 1
        # It may not take it, as it has just come back.
        self._look_late(lamp, END_RETRY_DELAYS[late.tries - 1])
        kept, level = self._kept.get(lamp), self._level(lamp)
        if kept is not None:
            kept.out_at = self._hooks.now()
            if level and level < kept.whole:
                kept.last = round(level)
        try:
            await self._hooks.call(lamp, "turn_off", late.user_id)
        except TimedActionError as err:
            _LOGGER.info("%s could not go off with the rest: %s", lamp, err.message)

    async def _note_late(
        self, lamp: str, state: str | None, before: str | None, attrs: dict[str, Any], by_hand: bool
    ) -> None:
        """A lamp that has to go off yet says something."""
        if state == "off" or (state == "on" and by_hand):
            # It is off, or somebody wants it on.
            self._forget_late(lamp)
            if lamp in self._kept:
                await self._note_kept(lamp, state, attrs)
        elif state == "on" and (before is None or before in _AWAY):
            await self._off_late(lamp)

    def _load_late(self, lamps: Any) -> None:
        now = self._hooks.now()
        for lamp, raw in lamps.items() if isinstance(lamps, dict) else ():
            until = _number(raw.get("until")) if isinstance(raw, dict) else None
            if until is not None and now < until and _domain(lamp) == "light":
                user_id = raw.get("user_id") if isinstance(raw.get("user_id"), str) else None
                self._late[lamp] = Late(until, user_id)
                self._look_late(lamp, 0)

    async def _forget(self, entity_id: str) -> None:
        self._kept.pop(entity_id, None)
        await self._save()

    # ── inside ────────────────────────────────────────────────────────

    def _service(self, timer: Timer) -> str:
        """The service that ends it."""
        return _service(timer.entity_id, timer.end, self._hooks.attributes_of(timer.entity_id))

    def _schedule(self, entity_id: str) -> None:
        for cancels in (self._cancels, self._fades):
            cancel = cancels.pop(entity_id, None)
            if cancel is not None:
                cancel()
        timer = self._timers[entity_id]
        if timer.softer:
            self._plan_softer(timer, max(self._hooks.now(), timer.ends_at - SOFTER_S))
        if timer.fade is not None:
            now = self._hooks.now()
            is_going = timer.fade.is_under_way and not timer.fade.is_fresh
            self._plan_fade(timer, (timer.fade.next_step_at if is_going else timer.fade.begins_at)(now, timer.ends_at))

        async def fire() -> None:
            await self._async_fire(entity_id)

        self._cancels[entity_id] = self._hooks.schedule(timer.ends_at, fire)

    def _drop(self, entity_id: str) -> None:
        for cancels in (self._cancels, self._retries, self._idles, self._fades):
            cancel = cancels.pop(entity_id, None)
            if cancel is not None:
                cancel()
        self._waiting.pop(entity_id, None)
        self._ending.pop(entity_id, None)
        self._timers.pop(entity_id, None)

    def _ended(self, timer: Timer, reason: str) -> None:
        if _domain(timer.entity_id) == "media_player":
            if reason == REASON_CANCELLED:
                self._volume_back(timer, VOLUME_BACK_S)
            else:
                self._wind_down(timer, reason)
        self._fade_over(timer, reason)
        self._let_go(timer, reason)
        if _domain(timer.entity_id) == "light" and timer.end == "off" and reason not in (REASON_CANCELLED, REASON_CHANGED):
            self._watch_late(timer)
        self._hooks.fire_event({"entity_id": timer.entity_id, "end": timer.end, "reason": reason})
        for listener in list(self._end_listeners):
            try:
                listener(timer, reason)
            except Exception:  # one listener never stops the rest
                _LOGGER.exception("A timer end listener failed")

    async def _save(self) -> None:
        data: dict[str, Any] = {
            "timers": {
                entity_id: timer.as_dict() for entity_id, timer in sorted({**self._trying, **self._timers}.items())
            }
        }
        if self._late:
            data["late"] = {one: {"until": late.until, "user_id": late.user_id} for one, late in sorted(self._late.items())}
        if self._kept:
            data["lamps"] = {entity_id: kept.as_dict() for entity_id, kept in sorted(self._kept.items())}
        soft = {one: after for one, after in sorted(self._after.items()) if after.volume is not None}
        if soft:
            data["players"] = {
                one: {"volume": after.volume, "sent": after.sent, "user_id": after.user_id} for one, after in soft.items()
            }
        await self._store.async_save(data)

    async def _changed(self) -> None:
        self.rev += 1
        await self._save()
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

    def attributes_of(self, entity_id: str) -> dict[str, Any]:
        state = self._hass.states.get(entity_id)
        return {} if state is None else dict(state.attributes)

    def default_code_of(self, entity_id: str) -> str:
        from homeassistant.helpers import entity_registry as er

        entry = er.async_get(self._hass).async_get(entity_id)
        code = (entry.options.get("lock") or {}).get("default_code") if entry is not None else None
        return code if isinstance(code, str) else ""

    def opens(self, entity_id: str) -> bool:
        from .unattended import opens_in

        return opens_in(self._hass, entity_id)

    def is_ad_blocker(self, entity_id: str) -> bool:
        from .live_tiles import is_ad_blocker

        return is_ad_blocker({"id": entity_id, "attributes": self.attributes_of(entity_id)})

    def next_morning(self) -> float:
        from datetime import timedelta

        from homeassistant.util import dt as dt_util

        now = dt_util.now()
        morning = now.replace(hour=MORNING_HOUR, minute=0, second=0, microsecond=0)
        if morning <= now:
            morning += timedelta(days=1)
        return morning.timestamp()

    async def last_light(self, entity_id: str) -> dict[str, Any]:
        """Read from the recorder: how it was just before it last went off. A
        state's own row has the attributes of when it came on, not of later."""
        from datetime import timedelta
        from functools import partial

        from homeassistant.util import dt as dt_util

        try:
            from homeassistant.components.recorder import get_instance
            from homeassistant.components.recorder.history import (
                get_significant_states,
                state_changes_during_period,
            )

            recorder, now = get_instance(self._hass), dt_util.utcnow()
            rows = (
                await recorder.async_add_executor_job(
                    partial(
                        state_changes_during_period, self._hass, now - timedelta(days=LAST_LIGHT_DAYS), now, entity_id,
                        no_attributes=True, descending=True, limit=20, include_start_time_state=False,
                    )
                )
            ).get(entity_id, [])
            # Newest first: the row after the last time it was on is when it ended.
            lit = next((at for at, row in enumerate(rows) if row.state == "on"), None)
            if not lit:
                return {}
            off_at = rows[lit - 1].last_changed
            states = (
                await recorder.async_add_executor_job(
                    partial(
                        get_significant_states, self._hass, off_at - timedelta(seconds=1), off_at, [entity_id],
                        significant_changes_only=False,
                    )
                )
            ).get(entity_id, [])
        except Exception:  # noqa: BLE001 (no recorder, or one that cannot answer now)
            _LOGGER.debug("The last level of %s is not known", entity_id, exc_info=True)
            return {}
        return next((dict(one.attributes) for one in reversed(states) if one.state == "on"), {})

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
        await self.call_with(entity_id, service, {}, user_id)

    async def call_with(self, entity_id: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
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
                {**data, "entity_id": entity_id},
                blocking=True,
                context=context,
            )
        except Unauthorized as err:
            raise TimedActionError("not_permitted", "this user may not control that entity") from err
        except HomeAssistantError as err:
            raise TimedActionError("failed", str(err) or type(err).__name__) from err
        except Exception as err:
            # An integration may let a plain error out, such as a TimeoutError
            # of a lock that does not answer. That end failed all the same.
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
            # The listener for the start has fired and cannot be removed again.
            cancels.clear()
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
                    _LOGGER.debug("Timer listener already gone", exc_info=True)
            cancels.clear()

        return cancel

    def fire_event(self, data: dict[str, Any]) -> None:
        self._hass.bus.async_fire(EVENT_TIMER_ENDED, data)
