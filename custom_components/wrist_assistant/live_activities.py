"""Live Activities: things that run, on the iPhone's Lock Screen.

The app's running cards (app repo ``docs/live_activities_plan_2026-12.md``,
whose "The contract" section is binding on every key here). A timer, a boost,
a garage door left open, a vacuum that cleans, heating on its way to its set
point, a washer or dryer, a timer helper, an alarm panel's delays, an
automation paused for a while, an EV charging and a 3D printer printing (the
plan's section "Added 2026-12-12") show as one activity each, on the Lock Screen, in
the Dynamic Island and in the watch's Smart Stack. Home Assistant starts,
updates and ends them with pushes through the relay (``apns_client.py``,
``send_live_activity``), and sends facts only: the app builds the words.

Who gets one. A timer, a boost or a pause goes to the iPhones of the Home
Assistant user who started it (``Timer.user_id``). Any other kind goes only to the iPhones of the people who turned that thing's Lock
Screen switch on (``live_set``), kept per person as Tell me when's rules are
(their user id, or ``device:<id>`` for a device bound to no user). A device
that holds an update token for a thing gets ``update`` and ``end``, never a
second ``start``.

What it keeps, on disk:

* ``devices``: per iPhone (the HMAC signer id), its push to start token with
  its environment and the ``home`` label it gave, and its update tokens by
  entity, each with its activity id. Each token keeps the relay token it was
  bound with.
* ``switches``: per person, the things whose Lock Screen switch is on.
* ``runs``: per entity, the activity that runs now (or is done and waits for
  its dismissal): its kind, its fixed attributes and its facts now.
* ``sent``: per device and entity, the facts last sent for the run, so a push
  goes only when a fact the card shows changed.

When each kind runs is in :meth:`LiveActivities._evaluate` and the tables
below. Timers, boosts and pauses come from ``timed_actions.py``'s listeners. The
other kinds come from state changes of the switched on things (and the
sensors of their device a washer, vacuum, car or printer reads). A reading
(a temperature, a battery, a print's progress) goes at most once a minute. While a timer or boost runs on a
thing, its state kind waits: one activity per thing, since the app's tokens
and buttons go by entity id.

Android phones. An Android phone (paired as the iPhone kind with platform
``android``, ``device_platform.py``) has no ActivityKit: its card is an
ongoing notification (a Live Update on Android 16) that the app draws from
the same facts. It opts in per home with ``live_token_put`` ``{"kind":
"start", "transport": "fcm", "enabled": true, "home": "<label>"}`` (``false``
takes it back), and the pushes go to its own ``android`` notification token
as FCM data messages through the relay (``wa_live``, :func:`fcm_data`): the
same events, facts and rate limits as the iPhone's, with the attributes and
the run's id (``activity_id``) in every one, since the app keeps no
activity. A priority 10 push is an ``alert`` push (FCM high priority) and a
priority 5 one a ``background`` push (normal priority). A card the person
swipes away is ``live_token_put`` ``{"kind": "update", "entity_id",
"token": null}``, as an iPhone's ended activity is. Capability
``live_activities_fcm``.

Arriving home. The kind ``arrival`` (``arrival.py``, app repo
``docs/magic_plan_2027-01.md``) is one device's card with up to three things on
it, under an id of its own (:func:`arrival_id`). Opening and unlocking take two
requests: ``ask`` and then ``open`` within a few seconds (``ASK_S``). One
request alone never opens anything.

The logic takes its Home Assistant calls from a ``hooks`` object
(:class:`HassHooks` in production), which keeps it testable without Home
Assistant.
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import math
import re
import secrets as _secrets
from collections.abc import Awaitable, Callable, Coroutine, Iterable, Mapping
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any, Protocol

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .device_platform import PLATFORM_ANDROID, resolve_platform
from .notifications import is_iphone_entry
from .timed_actions import (
    BOOST_MAX_MINUTES,
    END_RESTORE,
    MAX_MINUTES,
    PAUSE_DOMAINS,
    REASON_ALREADY_THERE,
    REASON_CANCELLED,
    REASON_CHANGED,
    REASON_ENDED_NOW,
    REASON_FAILED,
    REASON_TIME_UP,
    RUN_ENDS,
    TimedActionError,
)

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.live_activities"
STORAGE_VERSION = 1
SAVE_DELAY_S = 1.0

# The Swift type's name, sent with a start.
ATTRIBUTES_TYPE = "RunningActivityAttributes"

KIND_TIMER = "timer"
KIND_BOOST = "boost"
KIND_GARAGE = "garage"
KIND_VACUUM = "vacuum"
KIND_HEAT = "heat"
KIND_WASHER = "washer"
# A Home Assistant timer helper (``timer.*``).
KIND_COUNTDOWN = "countdown"
# An alarm panel's exit or entry delay, or the alarm going off.
KIND_ALARM = "alarm"
# An automation paused for a while: a Timer on ``automation.*``.
KIND_PAUSE = "pause"
KIND_CHARGING = "charging"
KIND_PRINTING = "printing"
# The card of a person who just came home (arrival.py).
KIND_ARRIVAL = "arrival"
# The kinds timed_actions.py keeps: they show for whoever started them.
TIMER_KINDS = frozenset({KIND_TIMER, KIND_BOOST, KIND_PAUSE})
# The kinds a person turns on with the Lock Screen switch.
SWITCH_KINDS = frozenset({
    KIND_GARAGE, KIND_VACUUM, KIND_HEAT, KIND_WASHER, KIND_COUNTDOWN,
    KIND_ALARM, KIND_CHARGING, KIND_PRINTING,
})
# The kinds whose facts come from the other entities of the thing's device.
PART_KINDS = frozenset({KIND_WASHER, KIND_VACUUM, KIND_CHARGING, KIND_PRINTING})

STATE_RUNNING = "running"
STATE_PAUSED = "paused"
STATE_CLOSING = "closing"
STATE_RETURNING = "returning"
STATE_DONE = "done"

LIVE_TIME_UP = "time_up"
LIVE_CANCELLED = "cancelled"
LIVE_CHANGED = "changed"
LIVE_REACHED = "reached"
LIVE_STOPPED = "stopped"
LIVE_CLOSED = "closed"
LIVE_DOCKED = "docked"
LIVE_FINISHED = "finished"
LIVE_ARMED = "armed"
LIVE_DISARMED = "disarmed"

# A timer's end reason (timed_actions.py) as the card's ``reason``. Ended at
# once from a card and reached by hand both leave the thing where the timer
# would have, so the card says so; a failed ending did not happen.
TIMER_REASONS = {
    REASON_TIME_UP: LIVE_TIME_UP,
    REASON_ENDED_NOW: LIVE_TIME_UP,
    REASON_ALREADY_THERE: LIVE_TIME_UP,
    REASON_CANCELLED: LIVE_CANCELLED,
    REASON_FAILED: LIVE_CANCELLED,
    REASON_CHANGED: LIVE_CHANGED,
}
# A pause is done ``time_up`` only when its automation came back on by
# itself; any other end (turned on by hand, Resume) is ``cancelled``.
PAUSE_REASONS = {REASON_TIME_UP: LIVE_TIME_UP}

# The card's buttons, and the kinds each one fits.
ACTIONS: dict[str, frozenset[str]] = {
    "plus15": frozenset({KIND_TIMER, KIND_BOOST}),
    "end": frozenset({KIND_TIMER, KIND_BOOST, KIND_COUNTDOWN}),
    "close": frozenset({KIND_GARAGE, KIND_ARRIVAL}),
    "dock": frozenset({KIND_VACUUM}),
    "stop": frozenset({KIND_HEAT, KIND_CHARGING}),
    "pause": frozenset({KIND_WASHER, KIND_COUNTDOWN, KIND_PRINTING}),
    "resume": frozenset({KIND_WASHER, KIND_COUNTDOWN, KIND_PRINTING, KIND_PAUSE}),
    "disarm": frozenset({KIND_ALARM}),
    "dismiss": TIMER_KINDS | SWITCH_KINDS,
    # An arrival card's, each but ``done`` with the ``thing`` it is for.
    "ask": frozenset({KIND_ARRIVAL}),
    "open": frozenset({KIND_ARRIVAL}),
    "turn_on": frozenset({KIND_ARRIVAL}),
    "turn_off": frozenset({KIND_ARRIVAL}),
    "done": frozenset({KIND_ARRIVAL}),
}

# An arrival card stays this long, or this long after the garage closed again.
ARRIVAL_S = 600
ARRIVAL_CLOSED_S = 60
# How long after ``ask`` an ``open`` counts. The card shows "Open?" for 5
# seconds; the rest is for the way here. A notification's second button is a
# notification of its own, so it gets longer.
ASK_S = 10
ASK_SHOWN_S = 5
ASK_ALERT_S = 60
# How long the iPhone waits to hear whether its card could be started.
ARRIVAL_SEND_S = 8
# The iPhone draws what a tap will most likely bring. A thing that has not
# moved this long after one has its state sent again, to put the card right.
ARRIVAL_SETTLE_S = 20
# Each button's service, by the thing's domain.
ARRIVAL_CALLS: dict[str, dict[str, str]] = {
    "open": {"cover": "open_cover", "lock": "unlock"},
    "close": {"cover": "close_cover", "lock": "lock"},
    "turn_on": {"light": "turn_on", "switch": "turn_on"},
    "turn_off": {"light": "turn_off", "switch": "turn_off"},
}

# A garage door shows once it has been open this long.
GARAGE_OPEN_S = 300
GARAGE_CLASSES = frozenset({"garage", "door", "gate"})
# How long a done card stays: five minutes, a washer's half an hour (or until
# Got it).
DISMISS_S = 300
WASHER_DISMISS_S = 1800
# A done card's stay, by kind (``DISMISS_S`` for the rest).
DISMISS_BY_KIND = {
    KIND_WASHER: WASHER_DISMISS_S,
    KIND_CHARGING: 1800,
    KIND_PRINTING: 1800,
    KIND_ALARM: 60,
    KIND_PAUSE: 60,
}
# A reading goes at most this often.
READING_GAP_S = 60
READING_KEYS = frozenset({"current", "battery"})
# A printer's layer moves like a reading.
READING_KEYS_BY_KIND = {KIND_PRINTING: frozenset({"current", "phase"})}
# Kinds whose every change goes at once: a timer helper only changes on a
# person's tap, and an alarm's phase must never wait.
UNTHROTTLED_KINDS = frozenset({KIND_COUNTDOWN, KIND_ALARM, KIND_ARRIVAL})
# Kinds whose end time is read from a time left and drifts.
DRIFTING_KINDS = frozenset({KIND_WASHER, KIND_CHARGING, KIND_PRINTING})
# An alarm panel's states that run a card, and the arming modes.
ALARM_PHASES = frozenset({"arming", "pending", "triggered"})
ALARM_ARMED_MODES = frozenset({"away", "home", "night", "vacation", "custom_bypass"})
# A timer helper that goes idle within this of its end ran out; the event
# Home Assistant fires for it counts this long too.
COUNTDOWN_FINISH_SLACK_S = 5
# Fired by Home Assistant when a timer helper runs out.
EVENT_TIMER_FINISHED = "timer.finished"
# A washer's end time read from a time left moves a little each minute; less
# than this is no change.
ENDS_AT_SLACK_S = 90
# A start of a timer or boost waits this long, so the iPhone that started it
# (which asks for its own activity at once) can say so first.
START_GRACE_S = 4.0
# Heating starts 1 degree or more from its set point and is there within 0.5.
HEAT_START_GAP = 1.0
HEAT_REACHED = 0.5
HEAT_ACTIONS = frozenset({"heating", "cooling"})
PRIORITY_HIGH = 10
PRIORITY_LOW = 5
RELEVANCE = 50
STALE_AFTER_S = 60
MAX_TOKEN_CHARS = 512
MAX_LABEL_CHARS = 200
MAX_LIST_IDS = 200
MAX_SWITCHES_PER_PERSON = 64

ENVIRONMENTS = frozenset({"development", "production"})
# An Android phone's cards go through FCM: the start entry it puts says so.
TRANSPORT_FCM = "fcm"
# The FCM data key of a card's push, its category and its tag (the relay's
# collapse key, so an offline phone gets only the newest push of a thing).
FCM_LIVE_KEY = "wa_live"
FCM_CATEGORY = "WA_LIVE"
FCM_TAG_PREFIX = "wa_live."
# The level the relay is told; the app draws the card on its own channel.
FCM_LEVEL = "passive"
NO_READING = frozenset({"unknown", "unavailable", "", "none"})
_HEX = re.compile(r"^[0-9a-fA-F]+$")

# A washer or dryer by name: words in its entity id, its name or its
# device's name or model.
WASHER_NAME_WORDS = ("wash", "dryer", "laundry", "washing_machine", "washing machine")

# The one table of washer and dryer rules: which sensor of the device holds
# what, read by words in its entity id, name and translation key. Brands name
# them differently, so a new one is a row here and a case in the tests.
WASHER_RULES: dict[str, dict[str, Any]] = {
    # A finish time. Some integrations (Home Connect) give the time left as a
    # timestamp of the end, so its words count too.
    "finish": {
        "domains": ("sensor",),
        "device_classes": ("timestamp",),
        "words": (
            "finish", "finishes", "finished", "completion", "complete", "end", "ends",
            "done", "ready", "remaining", "time left", "remain",
        ),
    },
    # A time left in minutes (or the unit it says).
    "remaining": {
        "domains": ("sensor",),
        "device_classes": ("duration", None),
        "words": ("remaining", "time left", "remain", "minutes left"),
        "needs_unit": True,
    },
    # The phase now, as Home Assistant has it ("Rinse").
    "phase": {
        "domains": ("sensor",),
        "device_classes": ("enum", None),
        "words": ("phase", "cycle", "stage", "job state", "operation", "operating state", "run state", "process state"),
    },
    # A pause: a button named for it, or a select with a pause option.
    "pause": {"domains": ("button", "select"), "words": ("pause",)},
    "resume": {"domains": ("button", "select"), "words": ("resume", "start", "play", "run")},
}
WASHER_STATES: dict[str, frozenset[str]] = {
    "running": frozenset({
        "run", "running", "wash", "washing", "rinse", "rinsing", "spin", "spinning",
        "dry", "drying", "on",
    }),
    "paused": frozenset({"pause", "paused"}),
    # A main state that says it is not running, whatever a time left says
    # (some keep the picked program's length while idle).
    "idle": frozenset({
        "off", "idle", "standby", "ready", "finished", "finish", "end", "done", "complete",
        "completed", "inactive", "stop", "stopped",
    }),
}
# A vacuum's room now: an attribute, else a sensor of its device.
VACUUM_RULES: dict[str, Any] = {
    "phase_attributes": ("current_room", "room", "current_segment", "segment"),
    "phase_words": ("current room", "current segment", "cleaning room", "current area"),
    "battery_attribute": "battery_level",
}
# The one table of EV charging rules: Tesla (Tesla Fleet, Teslemetry,
# Tessie), Wallbox, Easee, ChargePoint, OCPP, zappi and the like. ``name``
# words make a sensor with a ``charging`` option a car's or charger's; the
# roles find the device's other entities.
CHARGING_RULES: dict[str, Any] = {
    "name": (
        "tesla", "tessie", "teslemetry", "car", "vehicle", "ev", "charger", "charge point",
        "chargepoint", "wallbox", "easee", "ocpp", "zappi", "wall connector", "model 3",
        "model y", "model s", "model x", "cybertruck", "charging station",
    ),
    "charging_states": frozenset({"charging"}),
    "roles": {
        "battery": {"domains": ("sensor",), "device_classes": ("battery",), "words": ()},
        "battery_words": {
            "domains": ("sensor",),
            "words": ("battery level", "state of charge", "soc", "battery"),
            "exclude": ("limit", "target", "range"),
            "units": ("%",),
        },
        "limit": {
            "domains": ("number", "sensor"),
            "words": (
                "charge limit", "charging limit", "charge limit soc", "target soc", "charge target",
                "target state of charge", "charge level limit",
            ),
        },
        "finish": {
            "domains": ("sensor",),
            "device_classes": ("timestamp",),
            "words": ("charging end", "charge end", "end time", "full charge", "finish", "charged at", "ready"),
        },
        "remaining": {
            "domains": ("sensor",),
            "device_classes": ("duration", None),
            "words": (
                "time to full", "time to full charge", "remaining charge time", "charging time remaining",
                "charge time remaining", "time remaining", "remaining time", "time left",
            ),
            "needs_unit": True,
        },
        # The device's charge switch: a switch whose name holds "charg".
        "switch": {
            "domains": ("switch",),
            "words": (),
            "contains": ("charg",),
            "exclude": ("port", "cable", "lock", "scheduled", "schedule"),
        },
    },
}
# The one table of 3D printer rules: Bambu Lab, OctoPrint, PrusaLink and
# Moonraker. ``name`` words make an entity a printer's status entity.
PRINTER_RULES: dict[str, Any] = {
    "name": (
        "print status", "printer status", "print state", "printer state", "current print state",
        "print job state", "printing",
    ),
    # Names other things use too: these count only on a printer's device.
    "name_generic": ("current stage", "job state", "current state"),
    "name_device": (
        "print", "printer", "bambu", "bambu lab", "octoprint", "prusa", "prusalink", "moonraker",
        "klipper", "mainsail", "fluidd", "3d printer",
    ),
    "states": {
        "running": frozenset({
            "printing", "running", "prepare", "preparing", "print", "busy", "heating", "slicing",
            "finishing", "on",
        }),
        "paused": frozenset({"pause", "paused", "pausing"}),
        "finished": frozenset({"finish", "finished", "complete", "completed"}),
        "stopped": frozenset({
            "failed", "cancelled", "canceled", "cancelling", "canceling", "error", "stopped",
            "aborted",
        }),
        "idle": frozenset({"idle", "standby", "operational", "ready", "off"}),
    },
    "roles": {
        "progress": {
            "domains": ("sensor",),
            "words": ("print progress", "progress", "job percentage", "job progress", "percent complete"),
        },
        "finish": {
            "domains": ("sensor",),
            "device_classes": ("timestamp",),
            "words": ("end time", "print end", "estimated finish time", "print finish", "finish", "eta"),
        },
        "start": {
            "domains": ("sensor",),
            "device_classes": ("timestamp",),
            "words": ("start time", "print start", "started"),
        },
        "remaining": {
            "domains": ("sensor",),
            "device_classes": ("duration", None),
            "words": ("remaining time", "time remaining", "print time left", "print remaining", "time left"),
            "needs_unit": True,
        },
        "layer": {"domains": ("sensor",), "words": ("current layer",)},
        "layers": {"domains": ("sensor",), "words": ("total layer count", "total layers", "total layer", "layer count")},
        "pause": {"domains": ("button",), "words": ("pause",), "exclude": ("resume",)},
        "resume": {"domains": ("button",), "words": ("resume",)},
    },
}
# The units a time left may be in, in seconds.
_DURATION_UNITS = {"s": 1, "sec": 1, "min": 60, "m": 60, "h": 3600, "hr": 3600, "d": 86400}


class LiveError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``.

    ``invalid``, ``not_live``, ``not_found``, ``not_permitted``,
    ``no_timer``, ``ask_first``, ``failed``, ``unavailable``.
    """

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(slots=True)
class StateView:
    """What the rules read of an entity's state."""

    state: str
    attributes: Mapping[str, Any] = field(default_factory=dict)
    last_changed: float = 0.0


@dataclass(slots=True)
class Part:
    """Another entity of a thing's device, as the washer and vacuum rules
    read it. ``words`` is its entity id, names and translation key in lower
    case, one space between words and one at each end."""

    entity_id: str
    words: str
    device_class: str | None = None
    unit: str | None = None
    options: tuple[str, ...] = ()

    @property
    def domain(self) -> str:
        return self.entity_id.split(".", 1)[0]


@dataclass(slots=True)
class SendResult:
    """How one push went (``apns_client.LiveSendResult``)."""

    ok: bool
    reason: str | None = None
    relay_token: str | None = None
    dead: bool = False


class Hooks(Protocol):
    """What the Live Activities need from Home Assistant."""

    def now(self) -> float: ...

    def state_of(self, entity_id: str) -> StateView | None: ...

    async def may_read(self, user_id: str | None, entity_id: str) -> bool: ...

    async def may_control(self, user_id: str | None, entity_id: str) -> bool: ...

    def temperature_unit(self) -> str | None: ...

    def clock_words(self, when: float) -> str:
        """A time of day in Home Assistant's time zone, as "6:00 AM"."""

    def describe(self, entity_id: str) -> str | None:
        """The entity id, its names and its device's name and model as one
        text, for the washer rule. None when the entity is unknown."""

    def parts(self, entity_id: str) -> list[Part]:
        """The other enabled entities of the entity's device."""

    def track(
        self,
        entity_ids: set[str],
        cb: Callable[[str, StateView | None, StateView | None], None],
    ) -> Callable[[], None]:
        """Call ``cb(entity_id, old, new)`` on each state change of these."""

    def listen(self, event_type: str, cb: Callable[[dict[str, Any]], None]) -> Callable[[], None]:
        """Call ``cb(event data)`` on each bus event of this type."""

    def schedule(self, when: float, action: Callable[[], Awaitable[None]]) -> Callable[[], None]:
        """Run ``action`` at epoch ``when``. Returns a cancel."""

    def run(self, job: Coroutine[Any, Any, None]) -> None:
        """Run a coroutine as a task."""

    def secrets(self) -> Mapping[str, Any] | None:
        """The widget secret store's entries. None while there are none to
        read (a reload): nothing is sent then."""

    async def send(
        self,
        device_id: str,
        token: str,
        environment: str,
        relay_token: str | None,
        priority: int,
        live: dict[str, Any],
    ) -> SendResult:
        """Hand one push to the relay. Never raises for a relay failure."""

    async def send_fcm(self, device_id: str, entity_id: str, priority: int, live: dict[str, Any]) -> SendResult:
        """Hand one card's push to the relay for an Android phone's own
        ``android`` token, as an FCM data message (:func:`fcm_data`). Never
        raises for a relay failure; ``dead`` when the token is gone."""

    async def call(self, domain: str, service: str, data: dict[str, Any], context: Any) -> None:
        """Call a service. Raises :class:`LiveError` (``not_permitted``,
        ``failed``)."""


# ── reading facts ─────────────────────────────────────────────────────


def _domain(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def words_of(*texts: Any) -> str:
    """Texts as one run of lower case words with a space at each end."""
    joined = " ".join(str(text) for text in texts if text)
    return " " + " ".join(re.sub(r"[^a-z0-9]+", " ", joined.lower()).split()) + " "


def _has(words: str, wanted: Iterable[str]) -> bool:
    return any(f" {word} " in words for word in wanted)


def _number(value: Any) -> float | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value) if math.isfinite(value) else None
    if isinstance(value, str):
        try:
            number = float(value)
        except ValueError:
            return None
        return number if math.isfinite(number) else None
    return None


def _reading(view: StateView | None) -> str | None:
    if view is None or not isinstance(view.state, str) or view.state.strip().lower() in NO_READING:
        return None
    return view.state.strip()


def parse_time(value: Any) -> float | None:
    """An epoch time from a timestamp sensor's state (ISO or a number)."""
    number = _number(value)
    if number is not None:
        return number if number > 1_000_000_000 else None
    if not isinstance(value, str) or not value.strip():
        return None
    text = value.strip().replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        return None
    if parsed.tzinfo is None:
        return None
    return parsed.timestamp()


def parse_duration(value: Any, unit: str | None) -> float | None:
    """Seconds from a time left: a number in ``unit`` (minutes when it says
    none), or ``H:MM`` or ``H:MM:SS`` (with ``N days, `` before it, as Home
    Assistant writes a timer helper's ``duration`` of a day or more)."""
    if isinstance(value, str) and ":" in value:
        text = value.strip()
        days = 0
        match = re.match(r"^(\d+) days?, (.+)$", text)
        if match:
            days, text = int(match.group(1)), match.group(2)
        pieces = text.split(":")
        try:
            numbers = [float(piece) for piece in pieces]
        except ValueError:
            return None
        if len(numbers) == 2:
            numbers.append(0.0)
        if len(numbers) != 3 or any(not math.isfinite(n) or n < 0 for n in numbers):
            return None
        return days * 86400 + numbers[0] * 3600 + numbers[1] * 60 + numbers[2]
    number = _number(value)
    if number is None or number < 0:
        return None
    factor = _DURATION_UNITS.get((unit or "min").strip().lower())
    if factor is None:
        return None
    return number * factor


def _role(part: Part, rule: dict[str, Any]) -> str | None:
    """Whether a part fits a rule: ``""`` by its words, the option for a
    select by one of its options, else None."""
    if part.domain not in rule["domains"]:
        return None
    classes = rule.get("device_classes")
    if classes is not None and part.device_class not in classes:
        return None
    if _has(part.words, rule["words"]):
        return ""
    if part.domain == "select":
        for option in part.options:
            if _has(words_of(option), rule["words"]):
                return option
    return None


def find_parts(parts: Iterable[Part], rules: Mapping[str, dict[str, Any]]) -> dict[str, tuple[Part, str]]:
    """The device's parts by role: each role's first fit by entity id, with
    the select option it fits on (``""`` for none). A sensor fills one role
    only. A rule may also ask for a piece of a word (``contains``), refuse
    words (``exclude``), want a unit (``needs_unit``) or name its units."""
    found: dict[str, tuple[Part, str]] = {}
    used: set[str] = set()
    ordered = sorted(parts, key=lambda part: part.entity_id)
    for role, rule in rules.items():
        for part in ordered:
            if part.entity_id in used and part.domain == "sensor":
                continue
            if _has(part.words, rule.get("exclude", ())):
                continue
            contains = rule.get("contains")
            if contains:
                fit: str | None = "" if part.domain in rule["domains"] and any(
                    piece in part.words for piece in contains
                ) else None
            elif not rule["words"]:
                # A role by device class alone.
                classes = rule.get("device_classes") or ()
                fit = "" if part.domain in rule["domains"] and part.device_class in classes else None
            else:
                fit = _role(part, rule)
            if fit is None:
                continue
            if rule.get("needs_unit") and part.device_class is None and part.unit is None:
                # A plain sensor counts only with a unit, else it is not a time.
                continue
            units = rule.get("units")
            if units and part.unit not in units:
                continue
            found[role] = (part, fit)
            used.add(part.entity_id)
            break
    return found


def washer_parts(parts: Iterable[Part]) -> dict[str, tuple[Part, str]]:
    """The device's parts by role (``WASHER_RULES``)."""
    return find_parts(parts, WASHER_RULES)


def classify(entity_id: str, view: StateView | None, description: str | None) -> str | None:
    """The switch kind of an entity: ``garage``, ``vacuum``, ``heat``,
    ``countdown``, ``alarm``, ``charging``, ``washer``, ``printing``, or
    None."""
    domain = _domain(entity_id)
    attrs = view.attributes if view is not None else {}
    if domain == "cover":
        device_class = view.attributes.get("device_class") if view is not None else None
        return KIND_GARAGE if device_class in GARAGE_CLASSES else None
    if domain == "vacuum":
        return KIND_VACUUM
    if domain == "climate":
        return KIND_HEAT
    if domain == "timer":
        return KIND_COUNTDOWN
    if domain == "alarm_control_panel":
        return KIND_ALARM
    if domain == "binary_sensor" and attrs.get("device_class") == "battery_charging":
        return KIND_CHARGING
    words = words_of(description or entity_id)
    options = attrs.get("options")
    if (
        domain == "sensor"
        and isinstance(options, (list, tuple))
        and any(str(option).lower() in CHARGING_RULES["charging_states"] for option in options)
        and _has(words, CHARGING_RULES["name"])
    ):
        return KIND_CHARGING
    text = (description or entity_id).lower()
    if any(word in text for word in WASHER_NAME_WORDS):
        return KIND_WASHER
    if domain == "binary_sensor":
        return KIND_PRINTING if _has(words, ("printing",)) else None
    if domain == "sensor" and (
        _has(words, PRINTER_RULES["name"])
        or (_has(words, PRINTER_RULES["name_generic"]) and _has(words, PRINTER_RULES["name_device"]))
    ):
        return KIND_PRINTING
    return None


def _minutes_words(seconds: float) -> str:
    minutes = max(1, math.ceil(seconds / 60))
    if minutes < 60:
        return f"{minutes} min"
    hours, rest = divmod(minutes, 60)
    return f"{hours} hr" if rest == 0 else f"{hours} hr {rest} min"


def _degrees(value: Any) -> str:
    number = _number(value)
    if number is None:
        return ""
    return f"{int(number)}°" if number == int(number) else f"{number:.1f}°"


# The start alert's first word for each end of a timer.
_END_WORDS = {
    "off": "Off",
    "on": "On",
    "lock": "Locks",
    "unlock": "Unlocks",
    "close": "Closes",
    "open": "Opens",
    "dock": "Docks",
    "start": "Starts",
}


def _seconds_words(seconds: float) -> str:
    seconds = max(0, math.ceil(seconds))
    return f"{seconds} s" if seconds < 120 else _minutes_words(seconds)


def _percent(value: Any) -> str | None:
    number = _number(value)
    return None if number is None else f"{round(number)}%"


def start_body(
    kind: str, content: Mapping[str, Any], now: float, clock: Callable[[float], str] | None = None
) -> str:
    """The short phrase of a start's alert. APNs needs an alert to start an
    activity; the card itself builds its words from the facts. ``clock``
    gives a time of day in Home Assistant's time zone ("6:00 AM")."""
    ends_at = _number(content.get("ends_at"))
    left = _minutes_words(ends_at - now) if ends_at is not None else None
    if kind == KIND_TIMER:
        word = _END_WORDS.get(str(content.get("end")), "Ends")
        return f"{word} in {left}" if left else word
    if kind == KIND_BOOST:
        values = content.get("set") if isinstance(content.get("set"), dict) else {}
        what = _degrees(values.get("temperature")) or "Boost"
        return f"{what} for {left}" if left else what
    if kind == KIND_GARAGE:
        opened = _number(content.get("opened_at"))
        return f"Open for {_minutes_words(now - opened)}" if opened is not None else "Open"
    if kind == KIND_VACUUM:
        return "Cleaning"
    if kind == KIND_HEAT:
        verb = "Cooling" if content.get("action") == "cooling" else "Heating"
        return f"{verb} to {_degrees(content.get('target'))}".rstrip()
    if kind == KIND_WASHER:
        return f"Done in {left}" if left else "Running"
    if kind == KIND_COUNTDOWN:
        return f"Ends in {left}" if left else "Running"
    if kind == KIND_ALARM:
        phase = content.get("phase")
        if phase == "triggered":
            return "Alarm triggered"
        if phase == "pending":
            return f"Disarm in {_seconds_words(ends_at - now)}" if ends_at is not None else "Disarm now"
        return f"Arming · {_seconds_words(ends_at - now)}" if ends_at is not None else "Arming"
    if kind == KIND_PAUSE:
        if ends_at is not None and clock is not None:
            return f"Paused until {clock(ends_at)}"
        return f"Paused for {left}" if left else "Paused"
    if kind == KIND_CHARGING:
        percent = _percent(content.get("current"))
        return f"Charging · {percent}" if percent else "Charging"
    if kind == KIND_PRINTING:
        percent = _percent(content.get("current"))
        return f"Printing · {percent}" if percent else "Printing"
    if kind == KIND_ARRIVAL:
        things = content.get("things") if isinstance(content.get("things"), list) else []
        return " · ".join(f"{one['name']} {_STATE_WORDS.get(one['state'], one['state'])}" for one in things)
    return "Running"


# A state in an arrival's alert, where the plain word reads wrong.
_STATE_WORDS = {"on": "is on", "off": "is off"}


def arrival_id(device_id: str) -> str:
    """The id of a device's arrival card. It says nothing of the device."""
    return f"{KIND_ARRIVAL}.{hashlib.sha256(device_id.encode()).hexdigest()[:12]}"


def push_priority(
    event: str, old: Mapping[str, Any] | None, new: Mapping[str, Any], kind: str | None = None
) -> int:
    """10 for a start, an end and a change of ``state`` (and of an alarm's
    ``phase``); 5 for any other update, since Apple limits the priority 10
    updates an app gets."""
    if event != "update" or old is None or old.get("state") != new.get("state"):
        return PRIORITY_HIGH
    if kind == KIND_ALARM and old.get("phase") != new.get("phase"):
        return PRIORITY_HIGH
    if kind == KIND_ARRIVAL and old.get("things") != new.get("things"):
        return PRIORITY_HIGH
    return PRIORITY_LOW


def same_facts(kind: str, old: Mapping[str, Any], new: Mapping[str, Any]) -> bool:
    """Whether two content states show the same card. A washer's end time
    read from a time left may drift by less than ``ENDS_AT_SLACK_S``."""
    if old == new:
        return True
    if kind not in DRIFTING_KINDS:
        return False
    keys = set(old) | set(new)
    for key in keys:
        if key == "ends_at":
            a, b = _number(old.get(key)), _number(new.get(key))
            if (a is None) != (b is None) or (a is not None and b is not None and abs(a - b) >= ENDS_AT_SLACK_S):
                return False
        elif old.get(key) != new.get(key):
            return False
    return True


def only_readings(old: Mapping[str, Any], new: Mapping[str, Any], kind: str | None = None) -> bool:
    """Whether only readings (``READING_KEYS``, or the kind's own) differ. An
    end time that drifted less than ``ENDS_AT_SLACK_S`` is no difference."""
    keys = {key for key in set(old) | set(new) if old.get(key) != new.get(key)}
    if "ends_at" in keys and kind in DRIFTING_KINDS:
        a, b = _number(old.get("ends_at")), _number(new.get("ends_at"))
        if a is not None and b is not None and abs(a - b) < ENDS_AT_SLACK_S:
            keys.discard("ends_at")
    return bool(keys) and keys <= READING_KEYS_BY_KIND.get(kind or "", READING_KEYS)


def _timer_kind(timer: Any) -> str:
    """A timed_actions timer's kind: a boost, a pause or a timer."""
    if timer.end == END_RESTORE:
        return KIND_BOOST
    if _domain(timer.entity_id) in PAUSE_DOMAINS:
        return KIND_PAUSE
    return KIND_TIMER


def _seconds(value: float) -> int:
    return round(value)


def user_key(owner: str, user_id: str | None) -> str:
    """Whose switch this is: the Home Assistant user, else the device."""
    return user_id if user_id else f"device:{owner}"


def _valid_token(value: Any) -> str | None:
    if isinstance(value, str) and 0 < len(value) <= MAX_TOKEN_CHARS and _HEX.match(value):
        return value.lower()
    return None


def _valid_label(value: Any) -> str | None:
    if isinstance(value, str) and value.strip() and len(value) <= MAX_LABEL_CHARS:
        return value
    return None


def fcm_data(entity_id: str, live: Mapping[str, Any], instance_id: str | None = None) -> dict[str, Any]:
    """The ``data`` of an Android phone's card push: the ``live_activity``
    body under ``wa_live`` (without its alert, which rides as the push's
    title and body), the thing's tag and the Home Assistant it came from.
    The relay sends every key of it inside FCM's ``data`` text."""
    body = {key: value for key, value in live.items() if key != "alert" and value is not None}
    data: dict[str, Any] = {
        FCM_LIVE_KEY: body,
        "tag": f"{FCM_TAG_PREFIX}{entity_id}",
        "priority": FCM_LEVEL,
    }
    if instance_id:
        data["instanceId"] = instance_id
    return data


# ── the activities ────────────────────────────────────────────────────


class LiveActivities:
    """Every running card: tokens, switches, runs, and what was sent."""

    def __init__(self, hass: HomeAssistant, hooks: Hooks, timers: Any = None) -> None:
        self._hooks = hooks
        self._timers = timers
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        # device id → {"start": token or None, "updates": {entity id: token}}.
        self._devices: dict[str, dict[str, Any]] = {}
        # person key → entity ids switched on.
        self._switches: dict[str, set[str]] = {}
        # entity id → the run.
        self._runs: dict[str, dict[str, Any]] = {}
        # device id → entity id → what was sent of the run.
        self._sent: dict[str, dict[str, dict[str, Any]]] = {}
        # In memory: each switched entity's kind and parts, the parts each
        # entity's rules read, when a garage door opened, the clocks, and
        # when a timer's start may go.
        self._kinds: dict[str, str] = {}
        self._parts: dict[str, list[Part]] = {}
        self._part_owner: dict[str, set[str]] = {}
        self._switched: set[str] = set()
        self._opened: dict[str, float] = {}
        self._clocks: dict[tuple[str, str], Callable[[], None]] = {}
        self._holds: dict[str, float] = {}
        # entity id → when Home Assistant said a timer helper ran out.
        self._finished: dict[str, float] = {}
        self._untrack: Callable[[], None] | None = None
        self._unlisten: list[Callable[[], None]] = []
        self._started = False
        self._closed = False
        self._save_pending = False

    # ── loading, starting, stopping ───────────────────────────────────

    async def async_load(self) -> None:
        """Read the tokens, switches and runs. Bad rows are skipped, and an
        unreadable file starts empty."""
        try:
            data = await self._store.async_load()
        except Exception:  # noqa: BLE001 (an unreadable file starts empty)
            _LOGGER.warning("Could not read the Live Activities; starting with none")
            data = None
        if not isinstance(data, dict):
            return
        devices = data.get("devices")
        if isinstance(devices, dict):
            for device_id, raw in devices.items():
                if isinstance(device_id, str) and isinstance(raw, dict):
                    self._devices[device_id] = self._load_device(raw)
        switches = data.get("switches")
        if isinstance(switches, dict):
            for key, ids in switches.items():
                if isinstance(key, str) and isinstance(ids, list):
                    kept = {e for e in ids if isinstance(e, str) and "." in e}
                    if kept:
                        self._switches[key] = kept
        runs = data.get("runs")
        if isinstance(runs, dict):
            for entity_id, raw in runs.items():
                run = self._load_run(entity_id, raw)
                if run is not None:
                    self._runs[entity_id] = run
        sent = data.get("sent")
        if isinstance(sent, dict):
            for device_id, by_entity in sent.items():
                if not isinstance(device_id, str) or not isinstance(by_entity, dict):
                    continue
                for entity_id, rec in by_entity.items():
                    if isinstance(entity_id, str) and isinstance(rec, dict) and isinstance(rec.get("run"), str):
                        self._sent.setdefault(device_id, {})[entity_id] = dict(rec)

    @staticmethod
    def _load_device(raw: dict[str, Any]) -> dict[str, Any]:
        start = raw.get("start")
        if isinstance(start, dict) and start.get("transport") == TRANSPORT_FCM:
            # An Android phone's: no token of its own.
            home = start.get("home")
            fcm = {"transport": TRANSPORT_FCM, "home": home} if isinstance(home, str) else None
            return {"start": fcm, "updates": {}}
        if not (isinstance(start, dict) and _valid_token(start.get("token")) and isinstance(start.get("home"), str)):
            start = None
        updates: dict[str, dict[str, Any]] = {}
        if isinstance(raw.get("updates"), dict):
            for entity_id, token in raw["updates"].items():
                if isinstance(entity_id, str) and isinstance(token, dict) and _valid_token(token.get("token")):
                    updates[entity_id] = dict(token)
        return {"start": dict(start) if start else None, "updates": updates}

    @staticmethod
    def _load_run(entity_id: Any, raw: Any) -> dict[str, Any] | None:
        if not isinstance(entity_id, str) or "." not in entity_id or not isinstance(raw, dict):
            return None
        if raw.get("kind") not in TIMER_KINDS | SWITCH_KINDS | {KIND_ARRIVAL} or not isinstance(raw.get("id"), str):
            return None
        if not isinstance(raw.get("content"), dict) or not isinstance(raw.get("attributes"), dict):
            return None
        if not isinstance(raw["content"].get("state"), str):
            return None
        run = dict(raw)
        if run["kind"] == KIND_ARRIVAL:
            if not isinstance(run.get("device_id"), str) or not isinstance(run["content"].get("things"), list):
                return None
            # A question does not outlive a restart.
            run["content"] = {key: value for key, value in run["content"].items() if key not in ("ask", "ask_until")}
            run.pop("ask", None)
        if run.get("user_id") is not None and not isinstance(run.get("user_id"), str):
            run["user_id"] = None
        if _number(run.get("dismiss_at")) is None:
            run["dismiss_at"] = None
        return run

    async def async_start(self) -> None:
        """Bring the runs up to date and start listening. Run once Home
        Assistant has started (or at once on a reload)."""
        if self._started or self._closed:
            return
        self._started = True
        now = self._hooks.now()
        timers = self._timers
        self._unlisten.append(self._hooks.listen(EVENT_TIMER_FINISHED, self._on_countdown_finished))
        if timers is not None:
            self._unlisten.append(timers.async_add_listener(self._on_timers))
            self._unlisten.append(timers.async_add_end_listener(self._on_timer_ended))
        for entity_id, run in list(self._runs.items()):
            if run["kind"] == KIND_ARRIVAL:
                self._arrival_resume(entity_id, run)
                continue
            if run["content"].get("state") == STATE_DONE:
                if (run.get("dismiss_at") or 0) <= now:
                    self._drop_run(entity_id)
                else:
                    self._schedule_drop(entity_id)
                continue
            if run["kind"] in TIMER_KINDS and (timers is None or timers.get(entity_id) is None):
                # Ended while Home Assistant was down.
                ends_at = _number(run["content"].get("ends_at"))
                reason = LIVE_TIME_UP if ends_at is not None and ends_at <= now else LIVE_CANCELLED
                self._finish(entity_id, reason)
        if timers is not None:
            self._on_timers()
        self._rebuild()
        for entity_id in sorted(self._kinds):
            self._evaluate(entity_id)
        self._save_later()

    async def async_shutdown(self) -> None:
        """Stop listening, cancel every clock and write a waiting save now."""
        self._closed = True
        if self._untrack is not None:
            self._untrack()
            self._untrack = None
        for remove in self._unlisten:
            try:
                remove()
            except Exception:  # a listener already gone
                _LOGGER.debug("A Live Activities listener was already gone", exc_info=True)
        self._unlisten.clear()
        for cancel in self._clocks.values():
            cancel()
        self._clocks.clear()
        if self._save_pending:
            self._save_pending = False
            await self._store.async_save(self._serialize())

    # ── reading ───────────────────────────────────────────────────────

    def switched_on(self, owner: str, user_id: str | None) -> list[str]:
        return sorted(self._switches.get(user_key(owner, user_id), ()))

    def run_of(self, entity_id: str) -> dict[str, Any] | None:
        return self._runs.get(entity_id)

    def kind_of(self, entity_id: str) -> str | None:
        """The kind a card of this entity has: its run's, a running timer's,
        else its switch kind."""
        run = self._runs.get(entity_id)
        if run is not None:
            return run["kind"]
        timer = self._timer(entity_id)
        if timer is not None:
            return _timer_kind(timer)
        return self._classify(entity_id)

    # ── the ops ───────────────────────────────────────────────────────

    async def async_token_put(self, device_id: str, payload: Any) -> None:
        """``live_token_put``: a device's push to start token for this home,
        or one activity's update token. A null token takes it back."""
        if not isinstance(payload, dict):
            raise LiveError("invalid", "a body is required")
        kind = payload.get("kind")
        if kind == "start" and payload.get("transport") == TRANSPORT_FCM:
            await self._fcm_start_put(device_id, payload)
            return
        raw_token = payload.get("token")
        token = _valid_token(raw_token)
        if raw_token is not None and token is None:
            raise LiveError("invalid", "token must be hex or null")
        if kind == "start":
            if token is None:
                if device_id in self._devices:
                    self._devices[device_id]["start"] = None
                    self._tidy_device(device_id)
                await self._commit()
                return
            environment = payload.get("environment", "production")
            if environment not in ENVIRONMENTS:
                raise LiveError("invalid", "environment must be development or production")
            home = _valid_label(payload.get("home"))
            if home is None:
                raise LiveError("invalid", "home is required")
            device = self._devices.setdefault(device_id, {"start": None, "updates": {}})
            old = device.get("start") or {}
            device["start"] = {
                "token": token,
                "environment": environment,
                "home": home,
                # A token bound before keeps its binding.
                "relay_token": old.get("relay_token") if old.get("token") == token else None,
            }
            await self._commit()
            # Things running now may start here.
            for entity_id in sorted(self._runs):
                self._push(entity_id)
            return
        if kind != "update":
            raise LiveError("invalid", "kind must be start or update")
        entity_id = payload.get("entity_id")
        if not isinstance(entity_id, str) or "." not in entity_id:
            raise LiveError("invalid", "entity_id is required")
        run = self._runs.get(entity_id)
        if token is None:
            if run is not None and run["kind"] == KIND_ARRIVAL and payload.get("activity_id") == run.get("replaces"):
                # The card before this one ended, not this one.
                return
            if device_id in self._devices:
                self._devices[device_id]["updates"].pop(entity_id, None)
            if run is not None and run["content"].get("state") != STATE_DONE:
                # The activity ended on the device (swiped away, or Apple's
                # eight hours): this run never starts there again.
                rec = self._rec(device_id, entity_id, run) or self._new_rec(device_id, entity_id, run)
                rec["closed"] = True
            self._tidy_device(device_id)
            await self._commit()
            return
        activity_id = _valid_label(payload.get("activity_id"))
        if activity_id is None:
            raise LiveError("invalid", "activity_id is required")
        device = self._devices.setdefault(device_id, {"start": None, "updates": {}})
        environment = payload.get("environment")
        if environment not in ENVIRONMENTS:
            start = device.get("start") or {}
            environment = start.get("environment", "production")
        old = device["updates"].get(entity_id) or {}
        device["updates"][entity_id] = {
            "token": token,
            "activity_id": activity_id,
            "environment": environment,
            "relay_token": old.get("relay_token") if old.get("token") == token else None,
            "ended": False,
        }
        if run is not None:
            rec = self._rec(device_id, entity_id, run)
            if rec is not None and rec.get("closed"):
                # A new activity on the device for the same run.
                rec["closed"] = False
        await self._commit()
        self._push(entity_id)

    async def _fcm_start_put(self, device_id: str, payload: dict[str, Any]) -> None:
        """An Android phone's cards for this home on (``enabled``, with the
        home's label) or off. Off forgets what it was sent, so a thing still
        running when they come back on starts there again."""
        if not self._is_android(device_id):
            raise LiveError("invalid", "transport fcm is for an Android phone")
        enabled = payload.get("enabled")
        if not isinstance(enabled, bool):
            raise LiveError("invalid", "enabled must be true or false")
        if not enabled:
            device = self._devices.get(device_id)
            if device is not None:
                device["start"] = None
                self._tidy_device(device_id)
            self._sent.pop(device_id, None)
            await self._commit()
            return
        home = _valid_label(payload.get("home"))
        if home is None:
            raise LiveError("invalid", "home is required")
        device = self._devices.setdefault(device_id, {"start": None, "updates": {}})
        device["start"] = {"transport": TRANSPORT_FCM, "home": home}
        device["updates"] = {}
        await self._commit()
        # Things running now may start here.
        for entity_id in sorted(self._runs):
            self._push(entity_id)

    async def async_set(self, owner: str, user_id: str | None, entity_id: Any, on: Any) -> list[str]:
        """``live_set``: the Lock Screen switch of one thing for this person.
        Returns the things switched on."""
        if not isinstance(entity_id, str) or "." not in entity_id:
            raise LiveError("invalid", "entity_id is required")
        if not isinstance(on, bool):
            raise LiveError("invalid", "on must be true or false")
        key = user_key(owner, user_id)
        ids = set(self._switches.get(key, ()))
        if on:
            kind = self._classify(entity_id)
            if kind is None:
                if self._hooks.state_of(entity_id) is None and self._hooks.describe(entity_id) is None:
                    raise LiveError("not_found", "no such entity")
                raise LiveError("not_live", "this thing has no Lock Screen card")
            if not await self._hooks.may_read(user_id, entity_id):
                raise LiveError("not_permitted", "this user may not see that entity")
            if entity_id not in ids and len(ids) >= MAX_SWITCHES_PER_PERSON:
                raise LiveError("invalid", f"at most {MAX_SWITCHES_PER_PERSON} things per person")
            ids.add(entity_id)
        else:
            ids.discard(entity_id)
            self._end_for_person(key, entity_id)
        if ids:
            self._switches[key] = ids
        else:
            self._switches.pop(key, None)
        await self._commit()
        self._rebuild()
        if on:
            self._evaluate(entity_id)
        return sorted(ids)

    def list_for(self, owner: str, user_id: str | None, entity_ids: Any) -> dict[str, Any]:
        """``live_list``: the things switched on, and the kind of each
        entity asked about (those with none are left out)."""
        kinds: dict[str, str] = {}
        if isinstance(entity_ids, list):
            for entity_id in entity_ids[:MAX_LIST_IDS]:
                if isinstance(entity_id, str) and "." in entity_id:
                    kind = self._classify(entity_id)
                    if kind is not None:
                        kinds[entity_id] = kind
        return {"on": self.switched_on(owner, user_id), "kinds": kinds}

    async def async_action(self, owner: str, user_id: str | None, payload: Any, context: Any = None) -> None:
        """``live_action``: the card's button."""
        if not isinstance(payload, dict):
            raise LiveError("invalid", "a body is required")
        entity_id = payload.get("entity_id")
        action = payload.get("action")
        if not isinstance(entity_id, str) or "." not in entity_id:
            raise LiveError("invalid", "entity_id is required")
        if action not in ACTIONS:
            raise LiveError("invalid", "action must be " + ", ".join(ACTIONS))
        arrival = self._runs.get(entity_id)
        if arrival is not None and arrival["kind"] == KIND_ARRIVAL:
            await self._arrival_action(owner, user_id, entity_id, arrival, action, payload.get("thing"), context)
            return
        if action == "dismiss":
            if not await self._hooks.may_read(user_id, entity_id):
                raise LiveError("not_permitted", "this user may not see that entity")
            self._dismiss(entity_id)
            await self._commit()
            return
        kind = self.kind_of(entity_id)
        if kind is None:
            raise LiveError("not_live", "this thing has no Lock Screen card")
        if kind not in ACTIONS[action]:
            raise LiveError("invalid", f"{action} does not fit a {kind} card")
        if not await self._hooks.may_control(user_id, entity_id):
            raise LiveError("not_permitted", "this user may not control that entity")
        if kind == KIND_COUNTDOWN:
            # A timer helper's own services: resume is a start with no
            # duration.
            service = {"pause": "pause", "resume": "start", "end": "cancel"}[action]
            await self._hooks.call("timer", service, {"entity_id": entity_id}, context)
        elif kind == KIND_PAUSE:
            # Resume: the pause's Timer ends now, which turns it back on.
            await self._timer_action(entity_id, "end", user_id)
        elif kind == KIND_ALARM:
            await self._hooks.call("alarm_control_panel", "alarm_disarm", {"entity_id": entity_id}, context)
        elif kind == KIND_CHARGING:
            found = find_parts(self._parts_of(entity_id), CHARGING_RULES["roles"])
            if "switch" not in found:
                raise LiveError("invalid", "this charger has no charge switch in Home Assistant")
            switch_id = found["switch"][0].entity_id
            if not await self._hooks.may_control(user_id, switch_id):
                raise LiveError("not_permitted", "this user may not control that entity")
            await self._hooks.call("switch", "turn_off", {"entity_id": switch_id}, context)
        elif action in ("plus15", "end"):
            await self._timer_action(entity_id, action, user_id)
        elif action == "close":
            await self._hooks.call("cover", "close_cover", {"entity_id": entity_id}, context)
        elif action == "dock":
            await self._hooks.call("vacuum", "return_to_base", {"entity_id": entity_id}, context)
        elif action == "stop":
            await self._hooks.call("climate", "set_hvac_mode", {"entity_id": entity_id, "hvac_mode": "off"}, context)
        else:
            target = self._pause_call(entity_id, action, kind)
            if target is None:
                raise LiveError("invalid", f"this thing cannot {action} from Home Assistant")
            domain, service, data = target
            if not await self._hooks.may_control(user_id, data["entity_id"]):
                raise LiveError("not_permitted", "this user may not control that entity")
            await self._hooks.call(domain, service, data, context)

    async def _timer_action(self, entity_id: str, action: str, user_id: str | None) -> None:
        timer = self._timer(entity_id)
        if timer is None or self._timers is None:
            raise LiveError("no_timer", "no timer runs on that entity")
        try:
            if action == "end":
                await self._timers.async_change(entity_id, user_id, end="now")
                return
            cap = BOOST_MAX_MINUTES if timer.end == END_RESTORE else MAX_MINUTES
            left = max(0, math.ceil((timer.ends_at - self._hooks.now()) / 60))
            await self._timers.async_change(entity_id, user_id, minutes=max(1, min(left + 15, cap)))
        except TimedActionError as err:
            raise LiveError(err.code, err.message) from err

    def _pause_call(
        self, entity_id: str, action: str, kind: str = KIND_WASHER
    ) -> tuple[str, str, dict[str, Any]] | None:
        """The service call of a washer's or printer's pause or resume: its
        button, or its select's option. A resume with no button of its own
        presses a pause button that says it resumes too."""
        rules = PRINTER_RULES["roles"] if kind == KIND_PRINTING else WASHER_RULES
        found = find_parts(self._parts_of(entity_id), rules)
        picked = found.get(action)
        if picked is None and action == "resume":
            pause = found.get("pause")
            if pause is not None and pause[0].domain == "button" and _has(pause[0].words, ("resume", "start")):
                picked = pause
        if picked is None:
            return None
        part, option = picked
        if part.domain == "button":
            return ("button", "press", {"entity_id": part.entity_id})
        if not option:
            return None
        return ("select", "select_option", {"entity_id": part.entity_id, "option": option})

    # ── arriving home ─────────────────────────────────────────────────

    async def async_arrive(
        self, device_id: str, user_id: str | None, things: Iterable[Mapping[str, Any]], home_name: Any
    ) -> dict[str, Any]:
        """Show a device its arrival card with these things (rows of
        ``arrival.py``). Gives ``{"shown": "activity", "card"}``, or with
        ``alert`` the things too: no Live Activity could start, so the iPhone
        shows a notification with the same buttons."""
        card = arrival_id(device_id)
        now = self._hooks.now()
        device = self._devices.get(device_id)
        held = device["updates"].get(card) if device is not None else None
        if card in self._runs:
            self._close_now(card)
        # A card left from before, with its token: this one starts anew.
        if device is not None:
            device["updates"].pop(card, None)
        for by_entity in self._sent.values():
            by_entity.pop(card, None)
        rows = [
            {
                "entity_id": str(row["entity_id"]),
                "name": str(row["name"]),
                "kind": str(row["kind"]),
                "domain": _domain(str(row["entity_id"])),
                "device_class": row.get("device_class"),
                "state": "unavailable",
            }
            for row in things
        ]
        run = {
            "id": _secrets.token_hex(6),
            "kind": KIND_ARRIVAL,
            "user_id": user_id,
            "device_id": device_id,
            "alert": False,
            # The activity this one takes the place of: its end comes later.
            "replaces": held["activity_id"] if held is not None else "",
            "attributes": {
                "entity_id": card,
                "kind": KIND_ARRIVAL,
                "name": home_name.strip() if isinstance(home_name, str) and home_name.strip() else "Home",
                "domain": KIND_ARRIVAL,
                "device_class": None,
            },
            "content": {
                "state": STATE_RUNNING,
                "started_at": _seconds(now),
                "ends_at": _seconds(now + ARRIVAL_S),
                "things": rows,
            },
            "dismiss_at": None,
        }
        self._runs[card] = run
        self._read_arrival(run)
        self._rebuild()
        self._at(("end", card), now + ARRIVAL_S, lambda: self._close_now(card))
        run["alert"] = not await self._start_arrival(device_id, card, run)
        self._save_later()
        reply: dict[str, Any] = {"shown": "alert" if run["alert"] else "activity", "card": card}
        if run["alert"]:
            reply["things"] = [dict(row) for row in run["content"]["things"]]
        else:
            self._arrival_changed(card)
        return reply

    async def _start_arrival(self, device_id: str, card: str, run: dict[str, Any]) -> bool:
        """Whether the card's start went out to the iPhone. Waited for, unlike
        any other start: the iPhone has something else to show when not."""
        device = self._devices.get(device_id)
        start = (device or {}).get("start")
        if not start or self._is_fcm(device or {}) or not self._is_iphone(device_id):
            return False
        now = self._hooks.now()
        live = self._live("start", run, device_id, now)
        # Said before it is sent: the iPhone may answer with the card's token
        # before the relay answers here.
        rec = self._new_rec(device_id, card, run)
        rec.update({"content": dict(run["content"]), "sent_at": now, "started": True})
        sent_token = start["token"]
        try:
            async with asyncio.timeout(ARRIVAL_SEND_S):
                result = await self._hooks.send(
                    device_id,
                    sent_token,
                    start.get("environment") or "production",
                    start.get("relay_token"),
                    PRIORITY_HIGH,
                    live,
                )
        except Exception:  # noqa: BLE001 (the iPhone shows a notification then)
            _LOGGER.warning("The arrival card could not be sent", exc_info=True)
            return False
        self._after_send(device_id, card, "start", sent_token, result)
        return bool(result.ok)

    def _read_arrival(self, run: dict[str, Any]) -> None:
        """The card's things as they are now."""
        rows = []
        for row in run["content"]["things"]:
            view = self._hooks.state_of(row["entity_id"])
            rows.append({**row, "state": view.state if view is not None else "unavailable"})
        run["content"] = {**run["content"], "things": rows}

    def _arrival_changed(self, card: str) -> None:
        """A thing on the card changed, or may have: its facts go out, and the
        card leaves a minute after the garage closed again."""
        run = self._runs.get(card)
        if run is None or run["kind"] != KIND_ARRIVAL:
            return
        self._read_arrival(run)
        garages = [row["state"] for row in run["content"]["things"] if row["kind"] == KIND_GARAGE]
        if any(state in ("open", "opening", "closing") for state in garages):
            run["garage_was_open"] = True
            self._cancel(("leave", card))
        elif run.get("garage_was_open") and garages and all(state == "closed" for state in garages):
            if ("leave", card) not in self._clocks:
                self._at(("leave", card), self._hooks.now() + ARRIVAL_CLOSED_S, lambda: self._close_now(card))
        self._save_later()
        self._push(card)

    def _arrival_resume(self, card: str, run: dict[str, Any]) -> None:
        """A card found on disk at the start: on with it, or away."""
        ends_at = _number(run["content"].get("ends_at")) or 0
        if ends_at <= self._hooks.now():
            self._close_now(card)
            return
        self._at(("end", card), ends_at, lambda: self._close_now(card))
        self._arrival_changed(card)

    def _ask_over(self, card: str) -> None:
        """Nobody said yes, or somebody did: the question goes."""
        self._cancel(("ask", card))
        run = self._runs.get(card)
        if run is None:
            return
        run.pop("ask", None)
        if "ask" in run["content"]:
            run["content"] = {key: value for key, value in run["content"].items() if key not in ("ask", "ask_until")}
            self._push(card)

    async def _arrival_action(
        self,
        owner: str,
        user_id: str | None,
        card: str,
        run: dict[str, Any],
        action: str,
        thing: Any,
        context: Any,
    ) -> None:
        """A button of an arrival card. Only the device that has the card
        presses it, only for a thing on it, and what the person may control is
        looked up again each time."""
        if run["device_id"] != owner:
            raise LiveError("not_permitted", "this card belongs to another device")
        if action in ("done", "dismiss"):
            self._close_now(card)
            await self._commit()
            return
        if KIND_ARRIVAL not in ACTIONS[action]:
            raise LiveError("invalid", f"{action} does not fit an {KIND_ARRIVAL} card")
        row = next((one for one in run["content"]["things"] if one["entity_id"] == thing), None)
        if row is None:
            raise LiveError("not_found", "that thing is not on the card")
        entity_id, domain = row["entity_id"], row["domain"]
        service = ARRIVAL_CALLS["open" if action == "ask" else action].get(domain)
        if service is None:
            raise LiveError("invalid", f"{action} does not fit {entity_id}")
        if not await self._hooks.may_control(user_id, entity_id):
            raise LiveError("not_permitted", "this user may not control that entity")
        now = self._hooks.now()
        if action == "ask":
            until = now + (ASK_ALERT_S if run.get("alert") else ASK_S)
            run["ask"] = {"thing": entity_id, "until": until}
            run["content"] = {**run["content"], "ask": entity_id, "ask_until": _seconds(now + ASK_SHOWN_S)}
            # The iPhone turned its button before it sent this, so the card
            # there has these facts.
            rec = self._rec(owner, card, run)
            if rec is not None:
                rec["content"] = dict(run["content"])
            self._at(("ask", card), until, lambda: self._ask_over(card))
            return
        # One yes for one question, and any other button takes it back.
        ask = run.get("ask")
        self._ask_over(card)
        if action == "open":
            if not isinstance(ask, dict) or ask.get("thing") != entity_id or now > float(ask["until"]):
                raise LiveError("ask_first", "opening needs a second tap")
        run.setdefault("pressed", {})[entity_id] = row["state"]
        self._at(("check", card), now + ARRIVAL_SETTLE_S, lambda: self._arrival_settle(card))
        await self._hooks.call(domain, service, {"entity_id": entity_id}, context)

    def _arrival_settle(self, card: str) -> None:
        """Send the facts again when a pressed thing stayed as it was."""
        run = self._runs.get(card)
        if run is None:
            return
        pressed = run.pop("pressed", {})
        self._read_arrival(run)
        if any(pressed.get(row["entity_id"]) == row["state"] for row in run["content"]["things"]):
            for device_id in self._devices:
                rec = self._rec(device_id, card, run)
                if rec is not None:
                    rec["content"] = None
            self._push(card)

    # ── devices and people going away ─────────────────────────────────

    def drop_device(self, device_id: str) -> None:
        """A device was removed: its tokens, records and own switches go."""
        changed = self._devices.pop(device_id, None) is not None
        changed |= self._sent.pop(device_id, None) is not None
        changed |= self._switches.pop(f"device:{device_id}", None) is not None
        if arrival_id(device_id) in self._runs:
            self._drop_run(arrival_id(device_id))
            changed = True
        if changed:
            self._rebuild()
            self._save_later()

    def drop_user(self, user_id: str) -> None:
        """A Home Assistant user was removed: their switches go."""
        if self._switches.pop(user_id, None) is not None:
            self._rebuild()
            self._save_later()

    # ── timers ────────────────────────────────────────────────────────

    def _timer(self, entity_id: str) -> Any:
        if self._timers is None:
            return None
        return self._timers.get(entity_id)

    @callback
    def _on_timers(self) -> None:
        """A change of the timers: a start or a change of each one running.
        An ending comes by :meth:`_on_timer_ended`."""
        if self._timers is None or self._closed:
            return
        for entity_id in sorted(self._timers.snapshot()):
            timer = self._timers.get(entity_id)
            # A press or a run at a time of day is a plan, not a thing that is on:
            # its card would say "Off in" and offer more minutes.
            if timer is not None and timer.end not in RUN_ENDS:
                self._timer_running(timer)

    def _timer_content(self, timer: Any) -> dict[str, Any]:
        content: dict[str, Any] = {
            "state": STATE_RUNNING,
            "started_at": _seconds(timer.started_at),
            "ends_at": _seconds(timer.ends_at),
            "end": timer.end,
        }
        if timer.end == END_RESTORE:
            content["set"] = dict(timer.set or {})
            content["back"] = dict(timer.back or {})
        return content

    def _timer_running(self, timer: Any) -> None:
        entity_id = timer.entity_id
        kind = _timer_kind(timer)
        content = self._timer_content(timer)
        run = self._runs.get(entity_id)
        active = run is not None and run["content"].get("state") != STATE_DONE
        if active and run["kind"] == kind:
            run["user_id"] = timer.user_id
            if run["content"] == content:
                return
            run["content"] = content
        else:
            # A done card, or a state kind on this thing: the timer takes its
            # place (``_new_run`` ends it everywhere).
            self._new_run(entity_id, kind, content, user_id=timer.user_id)
            self._holds[entity_id] = self._hooks.now() + START_GRACE_S
        self._save_later()
        self._push(entity_id)

    @callback
    def _on_timer_ended(self, timer: Any, reason: str) -> None:
        if self._closed:
            return
        run = self._runs.get(timer.entity_id)
        if run is None or run["kind"] not in TIMER_KINDS or run["content"].get("state") == STATE_DONE:
            return
        current = self._timer(timer.entity_id)
        if current is not None and current is not timer:
            # A new timer already took its place.
            return
        table = PAUSE_REASONS if run["kind"] == KIND_PAUSE else TIMER_REASONS
        self._finish(timer.entity_id, table.get(reason, LIVE_CANCELLED))
        # Its state kind may show again.
        if timer.entity_id in self._kinds:
            self._evaluate(timer.entity_id)

    # ── state kinds ───────────────────────────────────────────────────

    def _classify(self, entity_id: str) -> str | None:
        return classify(entity_id, self._hooks.state_of(entity_id), self._hooks.describe(entity_id))

    def _rebuild(self) -> None:
        """Track the switched on things and the parts their rules read. A
        thing whose kind cannot be read now (no state yet, unavailable) keeps
        the kind it had, and is tracked, so a state later reads it."""
        if self._closed:
            return
        wanted: set[str] = set()
        for ids in self._switches.values():
            wanted |= ids
        before = self._kinds
        self._kinds = {}
        self._part_owner = {}
        for entity_id in sorted(wanted):
            kind = self._classify(entity_id) or before.get(entity_id)
            run = self._runs.get(entity_id)
            if kind is None and run is not None and run["kind"] in SWITCH_KINDS:
                kind = run["kind"]
            if kind is None:
                continue
            self._kinds[entity_id] = kind
            if kind in PART_KINDS:
                self._parts[entity_id] = self._hooks.parts(entity_id)
                for part in self._read_parts(entity_id, kind):
                    self._part_owner.setdefault(part.entity_id, set()).add(entity_id)
            else:
                self._parts.pop(entity_id, None)
        for entity_id in list(self._parts):
            if entity_id not in self._kinds:
                del self._parts[entity_id]
        # A run whose thing nobody switches on any more goes.
        for entity_id, run in list(self._runs.items()):
            if run["kind"] in SWITCH_KINDS and entity_id not in wanted:
                self._close_now(entity_id)
        self._switched = wanted
        if not self._started:
            return
        tracked = wanted | set(self._part_owner) | self._arrival_things()
        if self._untrack is not None:
            self._untrack()
            self._untrack = None
        if tracked:
            self._untrack = self._hooks.track(tracked, self._on_state)

    def _arrival_things(self) -> set[str]:
        """The things on the arrival cards that show now."""
        return {
            row["entity_id"]
            for run in self._runs.values()
            if run["kind"] == KIND_ARRIVAL
            for row in run["content"]["things"]
        }

    def _parts_of(self, entity_id: str) -> list[Part]:
        if entity_id not in self._parts:
            self._parts[entity_id] = self._hooks.parts(entity_id)
        return self._parts[entity_id]

    def _read_parts(self, entity_id: str, kind: str) -> list[Part]:
        """The parts whose states a kind's rules read."""
        parts = self._parts_of(entity_id)
        if kind == KIND_WASHER:
            found = washer_parts(parts)
            return [found[role][0] for role in ("finish", "remaining", "phase") if role in found]
        if kind == KIND_CHARGING:
            found = find_parts(parts, CHARGING_RULES["roles"])
            return [found[role][0] for role in ("battery", "battery_words", "limit", "finish", "remaining") if role in found]
        if kind == KIND_PRINTING:
            found = find_parts(parts, PRINTER_RULES["roles"])
            return [
                found[role][0]
                for role in ("progress", "finish", "start", "remaining", "layer", "layers")
                if role in found
            ]
        battery = self._battery_part(parts)
        phase = self._vacuum_phase_part(parts)
        return [part for part in (battery, phase) if part is not None]

    @staticmethod
    def _battery_part(parts: list[Part]) -> Part | None:
        for part in sorted(parts, key=lambda p: p.entity_id):
            if part.domain == "sensor" and part.device_class == "battery":
                return part
        return None

    @staticmethod
    def _vacuum_phase_part(parts: list[Part]) -> Part | None:
        for part in sorted(parts, key=lambda p: p.entity_id):
            if part.domain == "sensor" and _has(part.words, VACUUM_RULES["phase_words"]):
                return part
        return None

    @callback
    def _on_state(self, entity_id: str, old: StateView | None, new: StateView | None) -> None:
        if self._closed:
            return
        for card, run in list(self._runs.items()):
            if run["kind"] == KIND_ARRIVAL and any(row["entity_id"] == entity_id for row in run["content"]["things"]):
                self._arrival_changed(card)
        if entity_id in self._switched and entity_id not in self._kinds and new is not None:
            # Its kind can be read now.
            self._rebuild()
        if entity_id in self._kinds and self._kinds[entity_id] == KIND_GARAGE:
            was_closed = old is None or old.state == "closed"
            if new is not None and new.state in ("open", "opening") and was_closed:
                self._opened[entity_id] = new.last_changed or self._hooks.now()
            elif new is not None and new.state == "closed":
                self._opened.pop(entity_id, None)
        owners = set(self._part_owner.get(entity_id, ()))
        if entity_id in self._kinds:
            owners.add(entity_id)
        for owner in sorted(owners):
            self._evaluate(owner)

    def _evaluate(self, entity_id: str) -> None:
        """Judge one switched on thing against its state now."""
        kind = self._kinds.get(entity_id)
        if kind is None or self._closed:
            return
        run = self._runs.get(entity_id)
        if run is not None and run["kind"] in TIMER_KINDS and run["content"].get("state") != STATE_DONE:
            # A timer or boost holds the thing's card.
            return
        active = run if run is not None and run["kind"] == kind and run["content"].get("state") != STATE_DONE else None
        view = self._hooks.state_of(entity_id)
        if view is None or view.state in ("unknown", "unavailable"):
            return
        now = self._hooks.now()
        judge = {
            KIND_GARAGE: self._judge_garage,
            KIND_VACUUM: self._judge_vacuum,
            KIND_HEAT: self._judge_heat,
            KIND_WASHER: self._judge_washer,
            KIND_COUNTDOWN: self._judge_countdown,
            KIND_ALARM: self._judge_alarm,
            KIND_CHARGING: self._judge_charging,
            KIND_PRINTING: self._judge_printing,
        }[kind]
        outcome = judge(entity_id, view, active, now)
        if outcome is None:
            return
        verdict, value = outcome
        if verdict == "done":
            if active is not None:
                # A reason, or a reason with facts to set at the end.
                reason, extra = value if isinstance(value, tuple) else (value, None)
                self._finish(entity_id, reason, extra)
            return
        if active is None:
            self._new_run(entity_id, kind, value)
        elif active["content"] == value:
            return
        else:
            active["content"] = value
        self._save_later()
        self._push(entity_id)

    def _judge_garage(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        state = view.state
        if state == "closed":
            self._cancel(("check", entity_id))
            self._opened.pop(entity_id, None)
            return ("done", LIVE_CLOSED)
        if state not in ("open", "opening", "closing"):
            return None
        if active is not None:
            opened_at = active["content"].get("opened_at")
            return ("run", {"state": STATE_CLOSING if state == "closing" else STATE_RUNNING, "opened_at": opened_at})
        if state == "closing":
            return None
        opened_at = self._opened.get(entity_id) or view.last_changed or now
        self._opened[entity_id] = opened_at
        if now - opened_at < GARAGE_OPEN_S:
            self._at(("check", entity_id), opened_at + GARAGE_OPEN_S, lambda: self._evaluate(entity_id))
            return None
        return ("run", {"state": STATE_RUNNING, "opened_at": _seconds(opened_at)})

    def _judge_vacuum(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        state = view.state
        if active is None:
            if state != "cleaning":
                return None
            started_at = _seconds(now)
        else:
            if state == "docked":
                return ("done", LIVE_DOCKED)
            started_at = active["content"].get("started_at", _seconds(now))
        mapped = {"cleaning": STATE_RUNNING, "paused": STATE_PAUSED, "returning": STATE_RETURNING}.get(state)
        if mapped is None:
            # Idle or an error: the card stays as it was until it docks.
            return None
        content: dict[str, Any] = {"state": mapped, "started_at": started_at}
        parts = self._parts_of(entity_id)
        battery = _number(view.attributes.get(VACUUM_RULES["battery_attribute"]))
        if battery is None:
            part = self._battery_part(parts)
            battery = _number(_reading(self._hooks.state_of(part.entity_id))) if part is not None else None
        if battery is not None and 0 <= battery <= 100:
            content["battery"] = round(battery)
        phase = None
        for key in VACUUM_RULES["phase_attributes"]:
            value = view.attributes.get(key)
            if isinstance(value, str) and value.strip() and value.strip().lower() not in NO_READING:
                phase = value.strip()
                break
        if phase is None:
            part = self._vacuum_phase_part(parts)
            text = _reading(self._hooks.state_of(part.entity_id)) if part is not None else None
            if text is not None and _number(text) is None:
                phase = text
        if phase is not None:
            content["phase"] = phase
        return ("run", content)

    def _judge_heat(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        if view.state == "off":
            return ("done", LIVE_STOPPED)
        attrs = view.attributes
        action = attrs.get("hvac_action")
        if action not in HEAT_ACTIONS:
            return ("done", LIVE_REACHED)
        current = _number(attrs.get("current_temperature"))
        target = _number(attrs.get("temperature"))
        if target is None:
            target = _number(attrs.get("target_temp_low" if action == "heating" else "target_temp_high"))
        if current is None or target is None:
            return None
        gap = target - current if action == "heating" else current - target
        if active is None:
            if gap < HEAT_START_GAP:
                return None
            content = {"from": current, "started_at": _seconds(now)}
        else:
            if gap <= HEAT_REACHED:
                return ("done", LIVE_REACHED)
            old = active["content"]
            content = {"from": old.get("from", current), "started_at": old.get("started_at", _seconds(now))}
            if old.get("action") not in (None, action):
                # Heating turned to cooling: the ring starts from here.
                content["from"] = current
        content = {
            "state": STATE_RUNNING,
            "started_at": content["started_at"],
            "current": current,
            "target": target,
            "from": content["from"],
            "action": action,
        }
        unit = self._hooks.temperature_unit()
        if unit:
            content["unit"] = unit
        return ("run", content)

    @callback
    def _on_countdown_finished(self, data: dict[str, Any]) -> None:
        entity_id = data.get("entity_id")
        if isinstance(entity_id, str) and not self._closed:
            self._finished[entity_id] = self._hooks.now()

    def _judge_countdown(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        """A timer helper: running while ``active``, paused while
        ``paused``, and done once idle again, finished when it ran out."""
        attrs = view.attributes
        duration = parse_duration(attrs.get("duration"), None)
        if view.state == "active":
            ends_at = parse_time(attrs.get("finishes_at"))
            if ends_at is None:
                return None
            content: dict[str, Any] = {
                "state": STATE_RUNNING,
                "started_at": _seconds(ends_at - (duration or 0)),
                "ends_at": _seconds(ends_at),
                "can_pause": True,
            }
            return ("run", content)
        if view.state == "paused":
            if active is None:
                # A card starts only when it runs.
                return None
            content = {"state": STATE_PAUSED, "can_pause": True}
            left = parse_duration(attrs.get("remaining"), None)
            if left is not None:
                content["current"] = _seconds(left)
            if duration is not None:
                content["target"] = _seconds(duration)
            return ("run", content)
        if view.state != "idle" or active is None:
            return None
        heard = self._finished.pop(entity_id, None)
        ends_at = _number(active["content"].get("ends_at"))
        ran_out = (heard is not None and now - heard <= COUNTDOWN_FINISH_SLACK_S) or (
            active["content"].get("state") == STATE_RUNNING
            and ends_at is not None
            and abs(now - ends_at) <= COUNTDOWN_FINISH_SLACK_S
        )
        return ("done", LIVE_FINISHED if ran_out else LIVE_CANCELLED)

    def _judge_alarm(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        """An alarm panel: running while arming, pending or triggered; done
        once armed or disarmed. A triggered panel stays until disarmed."""
        state = view.state
        attrs = view.attributes
        if state == "disarmed":
            return ("done", LIVE_DISARMED)
        if state.startswith("armed_"):
            if active is not None and active["content"].get("phase") == "triggered":
                return None
            return ("done", (LIVE_ARMED, {"end": state}))
        if state not in ALARM_PHASES:
            return None
        started_at = view.last_changed or now
        if active is not None and active["content"].get("phase") == state:
            started_at = active["content"].get("started_at", started_at)
        content: dict[str, Any] = {"state": STATE_RUNNING, "phase": state, "started_at": _seconds(started_at)}
        ends_at = parse_time(attrs.get("expiration"))
        delay = _number(attrs.get("delay"))
        if ends_at is None and delay is not None and delay > 0 and view.last_changed:
            ends_at = view.last_changed + delay
        if ends_at is not None and state != "triggered":
            content["ends_at"] = _seconds(ends_at)
        if state == "arming":
            for key in ("next_state", "arm_mode"):
                mode = attrs.get(key)
                if isinstance(mode, str) and mode:
                    mode = mode if mode.startswith("armed_") else f"armed_{mode}"
                    if mode[len("armed_"):] in ALARM_ARMED_MODES:
                        content["end"] = mode
                        break
        # A panel with a code format whose code is not known to be optional
        # cannot be disarmed without one.
        needs_code = bool(attrs.get("code_format")) and attrs.get("code_arm_required") is not False
        content["can_disarm"] = not needs_code
        return ("run", content)

    def _judge_charging(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        """An EV charging: running while its main entity says charging, done
        once it stops, finished when the battery reached its limit."""
        found = find_parts(self._parts_of(entity_id), CHARGING_RULES["roles"])
        state = view.state.strip().lower()
        charging = state == "on" if _domain(entity_id) == "binary_sensor" else state in CHARGING_RULES["charging_states"]

        def reading_of(role: str) -> float | None:
            if role not in found:
                return None
            return _number(_reading(self._hooks.state_of(found[role][0].entity_id)))

        battery = reading_of("battery")
        if battery is None:
            battery = reading_of("battery_words")
        limit = reading_of("limit")
        if not charging:
            if active is None:
                return None
            last = battery if battery is not None else _number(active["content"].get("current"))
            goal = limit if limit is not None else _number(active["content"].get("target")) or 100.0
            done = last is not None and last >= goal - 1
            extra = {"current": round(battery)} if battery is not None else None
            return ("done", (LIVE_FINISHED if done else LIVE_STOPPED, extra))
        content: dict[str, Any] = {
            "state": STATE_RUNNING,
            "started_at": active["content"].get("started_at", _seconds(now)) if active else _seconds(now),
            "unit": "%",
            "can_pause": "switch" in found,
        }
        if battery is not None:
            content["current"] = round(battery)
        if limit is not None:
            content["target"] = round(limit)
        ends_at = self._ends_at(found, now)
        if ends_at is not None:
            content["ends_at"] = _seconds(ends_at)
        return ("run", content)

    def _ends_at(self, found: Mapping[str, tuple[Part, str]], now: float) -> float | None:
        """An end time from a finish timestamp, else a time left; None when
        neither says a time ahead."""
        ends_at = None
        if "finish" in found:
            ends_at = parse_time(_reading(self._hooks.state_of(found["finish"][0].entity_id)))
        if ends_at is None and "remaining" in found:
            part = found["remaining"][0]
            seconds = parse_duration(_reading(self._hooks.state_of(part.entity_id)), part.unit)
            if seconds:
                ends_at = now + seconds
        return ends_at if ends_at is not None and ends_at > now else None

    def _judge_printing(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        """A 3D printer: running or paused while printing; finished or
        stopped at the end."""
        found = find_parts(self._parts_of(entity_id), PRINTER_RULES["roles"])
        states = PRINTER_RULES["states"]
        state = view.state.strip().lower()
        progress = None
        if "progress" in found:
            progress = _number(_reading(self._hooks.state_of(found["progress"][0].entity_id)))
        if state in states["finished"]:
            return ("done", (LIVE_FINISHED, {"current": 100})) if active is not None else None
        if state in states["stopped"]:
            return ("done", LIVE_STOPPED) if active is not None else None
        if state in states["idle"]:
            if active is None:
                return None
            last = max(
                value for value in (progress, _number(active["content"].get("current")), 0.0) if value is not None
            )
            return ("done", LIVE_FINISHED if last >= 99.5 else LIVE_STOPPED)
        paused = state in states["paused"]
        if not paused and state not in states["running"]:
            # Offline, starting up and the like change nothing.
            return None
        content: dict[str, Any] = {
            "state": STATE_PAUSED if paused else STATE_RUNNING,
            "unit": "%",
            "can_pause": "pause" in found,
        }
        if progress is not None:
            content["current"] = round(progress)
        started = None
        if "start" in found:
            started = parse_time(_reading(self._hooks.state_of(found["start"][0].entity_id)))
        if started is None:
            started = active["content"].get("started_at") if active else now
        content["started_at"] = _seconds(started)
        ends_at = self._ends_at(found, now)
        if ends_at is not None and not paused:
            content["ends_at"] = _seconds(ends_at)
        if "layer" in found:
            layer = _number(_reading(self._hooks.state_of(found["layer"][0].entity_id)))
            total = None
            if "layers" in found:
                total = _number(_reading(self._hooks.state_of(found["layers"][0].entity_id)))
            if layer is not None and total:
                content["phase"] = f"Layer {round(layer)} of {round(total)}"
            elif layer is not None:
                content["phase"] = f"Layer {round(layer)}"
        return ("run", content)

    def _judge_washer(
        self, entity_id: str, view: StateView, active: dict[str, Any] | None, now: float
    ) -> tuple[str, Any] | None:
        found = washer_parts(self._parts_of(entity_id))
        main = view.state.strip().lower()
        ends_at: float | None = None
        if "finish" in found:
            ends_at = parse_time(_reading(self._hooks.state_of(found["finish"][0].entity_id)))
        if ends_at is None and "remaining" in found:
            part = found["remaining"][0]
            seconds = parse_duration(_reading(self._hooks.state_of(part.entity_id)), part.unit)
            if seconds:
                ends_at = now + seconds
        if ends_at is not None and ends_at <= now:
            ends_at = None
        phase = None
        if "phase" in found:
            text = _reading(self._hooks.state_of(found["phase"][0].entity_id))
            if text is not None and _number(text) is None:
                phase = text
        paused = main in WASHER_STATES["paused"] or (phase is not None and phase.lower() in WASHER_STATES["paused"])
        running = main not in WASHER_STATES["idle"] and (
            main in WASHER_STATES["running"] or paused or ends_at is not None
        )
        if not running:
            self._cancel(("check", entity_id))
            return ("done", LIVE_FINISHED)
        if ends_at is not None:
            # Judge again at the end, should nothing else change then.
            self._at(("check", entity_id), ends_at + 5, lambda: self._evaluate(entity_id))
        content: dict[str, Any] = {
            "state": STATE_PAUSED if paused else STATE_RUNNING,
            "started_at": active["content"].get("started_at", _seconds(now)) if active else _seconds(now),
            "can_pause": "pause" in found,
        }
        if ends_at is not None:
            content["ends_at"] = _seconds(ends_at)
        if phase is not None:
            content["phase"] = phase
        return ("run", content)

    # ── runs ──────────────────────────────────────────────────────────

    def _new_run(self, entity_id: str, kind: str, content: dict[str, Any], *, user_id: str | None = None) -> None:
        view = self._hooks.state_of(entity_id)
        attrs = view.attributes if view is not None else {}
        name = attrs.get("friendly_name")
        if not isinstance(name, str) or not name.strip():
            name = entity_id.split(".", 1)[1].replace("_", " ").title()
        device_class = attrs.get("device_class")
        if entity_id in self._runs:
            # The card before (done, or of another kind) leaves now.
            self._end_everywhere(entity_id)
        self._cancel(("drop", entity_id))
        self._cancel(("flush", entity_id))
        self._runs[entity_id] = {
            "id": _secrets.token_hex(6),
            "kind": kind,
            "user_id": user_id,
            "attributes": {
                "entity_id": entity_id,
                "kind": kind,
                "name": name.strip(),
                "domain": _domain(entity_id),
                "device_class": device_class if isinstance(device_class, str) else None,
            },
            "content": content,
            "dismiss_at": None,
        }
        # What was sent of the old run, and the tokens of its ended
        # activities, are done with.
        for by_entity in self._sent.values():
            by_entity.pop(entity_id, None)
        for device in self._devices.values():
            token = device["updates"].get(entity_id)
            if token is not None and token.get("ended"):
                del device["updates"][entity_id]

    def _finish(self, entity_id: str, reason: str, extra: Mapping[str, Any] | None = None) -> None:
        """The run is done: its last facts (with ``extra``) with ``done`` and
        the reason, and a dismissal a few minutes on (``DISMISS_BY_KIND``)."""
        run = self._runs.get(entity_id)
        if run is None or run["content"].get("state") == STATE_DONE:
            return
        now = self._hooks.now()
        run["content"] = {**run["content"], **(extra or {}), "state": STATE_DONE, "reason": reason}
        run["dismiss_at"] = _seconds(now + DISMISS_BY_KIND.get(run["kind"], DISMISS_S))
        self._holds.pop(entity_id, None)
        self._cancel(("check", entity_id))
        self._cancel(("flush", entity_id))
        self._schedule_drop(entity_id)
        self._save_later()
        self._push(entity_id)

    def _schedule_drop(self, entity_id: str) -> None:
        run = self._runs.get(entity_id)
        if run is None or run.get("dismiss_at") is None:
            return
        run_id = run["id"]

        def drop() -> None:
            current = self._runs.get(entity_id)
            if current is not None and current["id"] == run_id and current["content"].get("state") == STATE_DONE:
                self._drop_run(entity_id)
                self._save_later()
                if entity_id in self._kinds:
                    self._evaluate(entity_id)

        self._at(("drop", entity_id), float(run["dismiss_at"]) + 1, drop)

    def _drop_run(self, entity_id: str) -> None:
        self._runs.pop(entity_id, None)
        self._holds.pop(entity_id, None)
        for key in ("check", "drop", "flush", "hold", "end", "leave", "ask"):
            self._cancel((key, entity_id))
        for by_entity in self._sent.values():
            by_entity.pop(entity_id, None)
        for device in self._devices.values():
            token = device["updates"].get(entity_id)
            if token is not None and token.get("ended"):
                del device["updates"][entity_id]

    def _end_everywhere(self, entity_id: str, devices: Iterable[str] | None = None) -> None:
        """End a run's card at once on every device that holds it (or these),
        with its facts as they are. A done card whose end went with a later
        dismissal is ended again, now."""
        run = self._runs.get(entity_id)
        if run is None:
            return
        now = self._hooks.now()
        wanted = set(devices) if devices is not None else None
        for device_id, device in sorted(self._devices.items()):
            if wanted is not None and device_id not in wanted:
                continue
            if self._is_fcm(device):
                rec = self._rec(device_id, entity_id, run)
                if rec is None or rec.get("gone") or not self._is_iphone(device_id):
                    continue
                self._dispatch_fcm(device_id, entity_id, PRIORITY_HIGH, self._live_fcm("end", run, device_id, now, dismissal=now))
                rec.update({"content": dict(run["content"]), "sent_at": now, "ended": True, "gone": True})
                continue
            token = device["updates"].get(entity_id)
            if token is None or not self._is_iphone(device_id):
                continue
            rec = self._rec(device_id, entity_id, run) or self._new_rec(device_id, entity_id, run)
            if rec.get("gone"):
                continue
            live = self._live("end", run, device_id, now, dismissal=now)
            self._dispatch(device_id, entity_id, token, PRIORITY_HIGH, live)
            token["ended"] = True
            rec.update({"content": dict(run["content"]), "sent_at": now, "ended": True, "gone": True})

    def _close_now(self, entity_id: str) -> None:
        """Take a run away now: its cards end at once and it is dropped."""
        self._end_everywhere(entity_id)
        self._drop_run(entity_id)
        self._save_later()

    def _dismiss(self, entity_id: str) -> None:
        """Got it (or a done card dismissed): ended at once everywhere."""
        run = self._runs.get(entity_id)
        if run is None:
            return
        if run["content"].get("state") != STATE_DONE:
            raise LiveError("invalid", "only a done card is dismissed")
        self._close_now(entity_id)

    def _end_for_person(self, key: str, entity_id: str) -> None:
        """A person turned a thing's switch off: their cards of it end now."""
        run = self._runs.get(entity_id)
        if run is None or run["kind"] not in SWITCH_KINDS:
            return
        self._end_everywhere(entity_id, self._devices_of(key))

    # ── who gets what ─────────────────────────────────────────────────

    def _is_iphone(self, device_id: str) -> bool:
        secrets = self._hooks.secrets()
        return secrets is not None and is_iphone_entry(secrets.get(device_id))

    def _is_android(self, device_id: str) -> bool:
        """Whether the device is an Android phone (``device_platform.py``)."""
        secrets = self._hooks.secrets()
        entry = secrets.get(device_id) if secrets is not None else None
        if not is_iphone_entry(entry):
            return False
        return resolve_platform(getattr(entry, "device_kind", None), getattr(entry, "platform", None)) == PLATFORM_ANDROID

    @staticmethod
    def _is_fcm(device: Mapping[str, Any]) -> bool:
        """Whether the device's cards go through FCM: an Android phone's."""
        return (device.get("start") or {}).get("transport") == TRANSPORT_FCM

    def _devices_of(self, key: str) -> set[str]:
        """The iPhones of a person key."""
        secrets = self._hooks.secrets()
        if secrets is None:
            return set()
        if key.startswith("device:"):
            device_id = key[len("device:"):]
            return {device_id} if is_iphone_entry(secrets.get(device_id)) else set()
        return {
            device_id
            for device_id, entry in secrets.items()
            if is_iphone_entry(entry) and getattr(entry, "user_id", None) == key
        }

    def _audience(self, entity_id: str, run: dict[str, Any]) -> set[str]:
        """The iPhones a run may start on."""
        if run["kind"] == KIND_ARRIVAL:
            # Its one start is sent by ``_start_arrival``.
            return set()
        if run["kind"] in TIMER_KINDS:
            keys = {run["user_id"]} if run.get("user_id") else set()
        else:
            keys = {key for key, ids in self._switches.items() if entity_id in ids}
        devices: set[str] = set()
        for key in keys:
            devices |= self._devices_of(key)
        return devices

    # ── sending ───────────────────────────────────────────────────────

    def _rec(self, device_id: str, entity_id: str, run: dict[str, Any]) -> dict[str, Any] | None:
        rec = self._sent.get(device_id, {}).get(entity_id)
        return rec if rec is not None and rec.get("run") == run["id"] else None

    def _new_rec(self, device_id: str, entity_id: str, run: dict[str, Any]) -> dict[str, Any]:
        rec = {"run": run["id"], "content": None, "sent_at": 0.0, "ended": False, "closed": False}
        self._sent.setdefault(device_id, {})[entity_id] = rec
        return rec

    def _push(self, entity_id: str) -> None:
        """Send each device what it misses of a run: a start, an update or
        an end."""
        run = self._runs.get(entity_id)
        if run is None or self._closed or self._hooks.secrets() is None:
            return
        now = self._hooks.now()
        content = run["content"]
        done = content.get("state") == STATE_DONE
        audience = set() if done else self._audience(entity_id, run)
        hold_until = self._holds.get(entity_id, 0.0)
        for device_id, device in sorted(self._devices.items()):
            if not self._is_iphone(device_id):
                continue
            rec = self._rec(device_id, entity_id, run)
            if rec is not None and rec.get("closed"):
                continue
            if self._is_fcm(device):
                self._push_fcm(device_id, entity_id, run, rec, audience, now)
                continue
            token = device["updates"].get(entity_id)
            if token is not None and token.get("ended"):
                token = None
            if token is not None:
                old = rec.get("content") if rec is not None else None
                if done:
                    if rec is not None and rec.get("ended"):
                        continue
                    live = self._live("end", run, device_id, now)
                    self._dispatch(device_id, entity_id, token, PRIORITY_HIGH, live)
                    token["ended"] = True
                    rec = rec or self._new_rec(device_id, entity_id, run)
                    rec.update({"content": dict(content), "sent_at": now, "ended": True})
                    continue
                if old is not None and same_facts(run["kind"], old, content):
                    continue
                if (
                    old is not None
                    and run["kind"] not in UNTHROTTLED_KINDS
                    and only_readings(old, content, run["kind"])
                    and now - rec["sent_at"] < READING_GAP_S
                ):
                    self._at(("flush", entity_id), rec["sent_at"] + READING_GAP_S, lambda: self._push(entity_id))
                    continue
                live = self._live("update", run, device_id, now)
                self._dispatch(device_id, entity_id, token, push_priority("update", old, content, run["kind"]), live)
                rec = rec or self._new_rec(device_id, entity_id, run)
                rec.update({"content": dict(content), "sent_at": now})
                continue
            if done or rec is not None or device_id not in audience or not device.get("start"):
                continue
            if hold_until > now:
                self._at(("hold", entity_id), hold_until, lambda: self._push(entity_id))
                continue
            live = self._live("start", run, device_id, now)
            self._dispatch(device_id, entity_id, device["start"], PRIORITY_HIGH, live)
            rec = self._new_rec(device_id, entity_id, run)
            rec.update({"content": dict(content), "sent_at": now, "started": True})
        self._save_later()

    def _push_fcm(
        self,
        device_id: str,
        entity_id: str,
        run: dict[str, Any],
        rec: dict[str, Any] | None,
        audience: set[str],
        now: float,
    ) -> None:
        """What an Android phone misses of a run, as for an iPhone: a start
        while it has none, then updates, then one end. Its own start goes at
        once: no phone of it asks for its own card first."""
        if rec is not None and rec.get("ended"):
            return
        content = run["content"]
        if content.get("state") == STATE_DONE:
            if rec is None:
                return
            self._dispatch_fcm(device_id, entity_id, PRIORITY_HIGH, self._live_fcm("end", run, device_id, now))
            rec.update({"content": dict(content), "sent_at": now, "ended": True})
            return
        if rec is None:
            if device_id not in audience:
                return
            self._dispatch_fcm(device_id, entity_id, PRIORITY_HIGH, self._live_fcm("start", run, device_id, now))
            rec = self._new_rec(device_id, entity_id, run)
            rec.update({"content": dict(content), "sent_at": now, "started": True})
            return
        old = rec.get("content")
        if old is not None and same_facts(run["kind"], old, content):
            return
        if (
            old is not None
            and run["kind"] not in UNTHROTTLED_KINDS
            and only_readings(old, content, run["kind"])
            and now - rec["sent_at"] < READING_GAP_S
        ):
            self._at(("flush", entity_id), rec["sent_at"] + READING_GAP_S, lambda: self._push(entity_id))
            return
        priority = push_priority("update", old, content, run["kind"])
        self._dispatch_fcm(device_id, entity_id, priority, self._live_fcm("update", run, device_id, now))
        rec.update({"content": dict(content), "sent_at": now})

    def _live_fcm(
        self, event: str, run: dict[str, Any], device_id: str, now: float, *, dismissal: float | None = None
    ) -> dict[str, Any]:
        """An Android phone's push body: the iPhone's, with the attributes
        and the run's id in every event, since the app keeps no activity."""
        live = self._live(event, run, device_id, now, dismissal=dismissal)
        live.pop("attributes_type", None)
        start = self._devices.get(device_id, {}).get("start") or {}
        live["attributes"] = {"home": start.get("home", ""), **run["attributes"]}
        live["activity_id"] = run["id"]
        return live

    def _dispatch_fcm(self, device_id: str, entity_id: str, priority: int, live: dict[str, Any]) -> None:
        """Hand one Android push to a task. A dead token takes the phone's
        cards off: it registers again with a new one."""
        hooks = self._hooks

        async def go() -> None:
            try:
                result = await hooks.send_fcm(device_id, entity_id, priority, dict(live))
            except Exception:  # a push never fails Home Assistant
                _LOGGER.warning("A Live Update push for %s could not be sent", entity_id, exc_info=True)
                return
            if result.dead:
                device = self._devices.get(device_id)
                if device is not None and self._is_fcm(device):
                    _LOGGER.debug("Dropped the Live Updates of %s: its token is gone (%s)", device_id, result.reason)
                    device["start"] = None
                    self._tidy_device(device_id)
                    self._sent.pop(device_id, None)
                    self._save_later()
            elif not result.ok:
                _LOGGER.debug("A Live Update push for %s was refused: %s", entity_id, result.reason)

        hooks.run(go())

    def _live(
        self, event: str, run: dict[str, Any], device_id: str, now: float, *, dismissal: float | None = None
    ) -> dict[str, Any]:
        """The ``live_activity`` body of one push, as the contract has it."""
        content = dict(run["content"])
        live: dict[str, Any] = {
            "event": event,
            "timestamp": _seconds(now),
            "content_state": content,
            "stale_date": None,
            "dismissal_date": None,
            "relevance_score": RELEVANCE,
        }
        ends_at = _number(content.get("ends_at"))
        if event != "end" and ends_at is not None:
            live["stale_date"] = _seconds(ends_at + STALE_AFTER_S)
            # A card that asks "Open?" stops asking by itself.
            if content.get("ask") and content.get("ask_until"):
                live["stale_date"] = content["ask_until"]
        if event == "end":
            when = dismissal if dismissal is not None else run.get("dismiss_at")
            live["dismissal_date"] = _seconds(when if when is not None else now)
        if event == "start":
            start = self._devices.get(device_id, {}).get("start") or {}
            live["attributes_type"] = ATTRIBUTES_TYPE
            live["attributes"] = {"home": start.get("home", ""), **run["attributes"]}
            live["alert"] = {
                "title": "Welcome home" if run["kind"] == KIND_ARRIVAL else run["attributes"]["name"],
                "body": start_body(run["kind"], content, now, self._hooks.clock_words),
            }
        return live

    def _dispatch(
        self, device_id: str, entity_id: str, token: dict[str, Any], priority: int, live: dict[str, Any]
    ) -> None:
        """Hand one push to a task. What comes back (a new relay token, a
        dead token) is kept by :meth:`_after_send`."""
        device = self._devices.get(device_id) or {}
        start = device.get("start") or {}
        environment = token.get("environment") or start.get("environment") or "production"
        sent_token = token["token"]
        which = "start" if live["event"] == "start" else "update"
        hooks = self._hooks

        async def go() -> None:
            try:
                result = await hooks.send(
                    device_id, sent_token, environment, token.get("relay_token"), priority, dict(live)
                )
            except Exception:  # a push never fails Home Assistant
                _LOGGER.warning("A Live Activity push for %s could not be sent", entity_id, exc_info=True)
                return
            self._after_send(device_id, entity_id, which, sent_token, result)

        hooks.run(go())

    def _after_send(self, device_id: str, entity_id: str, which: str, sent_token: str, result: SendResult) -> None:
        device = self._devices.get(device_id)
        if device is None:
            return
        held = device.get("start") if which == "start" else device["updates"].get(entity_id)
        if held is None or held.get("token") != sent_token:
            # The device sent a new token meanwhile; that one stays.
            return
        if result.dead:
            _LOGGER.debug("Dropped a finished Live Activity token of %s (%s)", device_id, result.reason)
            if which == "start":
                device["start"] = None
            else:
                device["updates"].pop(entity_id, None)
                run = self._runs.get(entity_id)
                if run is not None and run["content"].get("state") != STATE_DONE:
                    rec = self._rec(device_id, entity_id, run) or self._new_rec(device_id, entity_id, run)
                    rec["closed"] = True
            self._save_later()
            return
        if result.relay_token and result.relay_token != held.get("relay_token"):
            held["relay_token"] = result.relay_token
            self._save_later()
        if not result.ok:
            _LOGGER.debug("A Live Activity push for %s was refused: %s", entity_id, result.reason)

    # ── clocks and saving ─────────────────────────────────────────────

    def _at(self, key: tuple[str, str], when: float, fn: Callable[[], None]) -> None:
        self._cancel(key)
        if self._closed:
            return

        async def action() -> None:
            self._clocks.pop(key, None)
            if not self._closed:
                fn()

        self._clocks[key] = self._hooks.schedule(when, action)

    def _cancel(self, key: tuple[str, str]) -> None:
        cancel = self._clocks.pop(key, None)
        if cancel is not None:
            cancel()

    def _tidy_device(self, device_id: str) -> None:
        device = self._devices.get(device_id)
        if device is not None and device.get("start") is None and not device["updates"]:
            del self._devices[device_id]

    def _serialize(self) -> dict[str, Any]:
        return {
            "devices": {
                device_id: {"start": device.get("start"), "updates": dict(device["updates"])}
                for device_id, device in self._devices.items()
            },
            "switches": {key: sorted(ids) for key, ids in self._switches.items() if ids},
            "runs": {entity_id: dict(run) for entity_id, run in self._runs.items()},
            "sent": {device_id: dict(by_entity) for device_id, by_entity in self._sent.items() if by_entity},
        }

    def _save_later(self) -> None:
        if self._closed:
            return
        self._save_pending = True
        self._store.async_delay_save(self._serialize, SAVE_DELAY_S)

    async def _commit(self) -> None:
        """An op's change: on disk before the reply."""
        if self._closed:
            return
        self._save_pending = False
        await self._store.async_save(self._serialize())


# ── Home Assistant ────────────────────────────────────────────────────


def _view_of(state: Any) -> StateView | None:
    if state is None:
        return None
    changed = getattr(state, "last_changed_timestamp", None)
    if changed is None:
        last = getattr(state, "last_changed", None)
        changed = last.timestamp() if last is not None else 0.0
    return StateView(state=state.state, attributes=state.attributes, last_changed=float(changed))


class HassHooks:
    """:class:`Hooks` on a real Home Assistant."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    def now(self) -> float:
        import time

        return time.time()

    def state_of(self, entity_id: str) -> StateView | None:
        return _view_of(self._hass.states.get(entity_id))

    async def _user(self, user_id: str) -> Any:
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            return None
        return user

    async def may_read(self, user_id: str | None, entity_id: str) -> bool:
        if user_id is None:
            # A device paired before users were bound, as the service op.
            return True
        from homeassistant.auth.permissions.const import POLICY_READ

        user = await self._user(user_id)
        return user is not None and bool(user.permissions.check_entity(entity_id, POLICY_READ))

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        if user_id is None:
            return True
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        user = await self._user(user_id)
        return user is not None and bool(user.permissions.check_entity(entity_id, POLICY_CONTROL))

    def temperature_unit(self) -> str | None:
        units = getattr(self._hass.config, "units", None)
        return getattr(units, "temperature_unit", None)

    def clock_words(self, when: float) -> str:
        from homeassistant.util import dt as dt_util

        local = dt_util.as_local(dt_util.utc_from_timestamp(when))
        return f"{local.hour % 12 or 12}:{local.minute:02d} {'AM' if local.hour < 12 else 'PM'}"

    def describe(self, entity_id: str) -> str | None:
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        from .device_lookup import product_field

        state = self._hass.states.get(entity_id)
        entry = er.async_get(self._hass).async_get(entity_id)
        if state is None and entry is None:
            return None
        texts: list[Any] = [entity_id]
        if state is not None:
            texts.append(state.attributes.get("friendly_name"))
        if entry is not None:
            # The integration's own name ("bambu_lab", "tessie") names the
            # thing too, for the charging and printer rules.
            texts += [entry.name, entry.original_name, entry.translation_key, entry.platform]
            if entry.device_id:
                device = dr.async_get(self._hass).async_get(entry.device_id)
                if device is not None:
                    made = [product_field(device, key) for key in ("model", "manufacturer")]
                    texts += [device.name, device.name_by_user, *made]
        return " ".join(str(text) for text in texts if text)

    def parts(self, entity_id: str) -> list[Part]:
        from homeassistant.helpers import entity_registry as er

        entities = er.async_get(self._hass)
        entry = entities.async_get(entity_id)
        if entry is None or not entry.device_id:
            return []
        out: list[Part] = []
        for other in er.async_entries_for_device(entities, entry.device_id):
            if other.entity_id == entity_id or other.disabled_by is not None:
                continue
            state = self._hass.states.get(other.entity_id)
            attrs = state.attributes if state is not None else {}
            device_class = attrs.get("device_class") or other.device_class or other.original_device_class
            options = attrs.get("options") if isinstance(attrs.get("options"), list) else []
            out.append(
                Part(
                    entity_id=other.entity_id,
                    words=words_of(other.entity_id.split(".", 1)[1], other.name, other.original_name, other.translation_key),
                    device_class=device_class if isinstance(device_class, str) else None,
                    unit=attrs.get("unit_of_measurement") or other.unit_of_measurement,
                    options=tuple(str(option) for option in options),
                )
            )
        return out

    def track(
        self,
        entity_ids: set[str],
        cb: Callable[[str, StateView | None, StateView | None], None],
    ) -> Callable[[], None]:
        from homeassistant.helpers.event import async_track_state_change_event

        @callback
        def handle(event: Any) -> None:
            data = event.data
            cb(data["entity_id"], _view_of(data.get("old_state")), _view_of(data.get("new_state")))

        return async_track_state_change_event(self._hass, sorted(entity_ids), handle)

    def listen(self, event_type: str, cb: Callable[[dict[str, Any]], None]) -> Callable[[], None]:
        @callback
        def handle(event: Any) -> None:
            cb(dict(event.data))

        return self._hass.bus.async_listen(event_type, handle)

    def schedule(self, when: float, action: Callable[[], Awaitable[None]]) -> Callable[[], None]:
        from .timed_actions import HassHooks as TimerHooks

        return TimerHooks(self._hass).schedule(when, action)

    def run(self, job: Coroutine[Any, Any, None]) -> None:
        self._hass.async_create_task(job, name="wrist_assistant_live_activity_push")

    def secrets(self) -> Mapping[str, Any] | None:
        data = self._hass.data.get(DOMAIN)
        store = getattr(data, "widget_secret_store", None)
        return store.all_entries if store is not None else None

    async def send(
        self,
        device_id: str,
        token: str,
        environment: str,
        relay_token: str | None,
        priority: int,
        live: dict[str, Any],
    ) -> SendResult:
        # Read at send time: the relay client arrives after setup.
        data = self._hass.data.get(DOMAIN)
        client = getattr(data, "apns_client", None)
        if client is None:
            return SendResult(False, "no_relay_client", relay_token)
        try:
            result = await client.send_live_activity(
                device_id=device_id,
                activity_token=token,
                environment=environment,
                relay_token=relay_token,
                priority=priority,
                live_activity=live,
            )
        except Exception:  # a push never fails Home Assistant
            _LOGGER.warning("A Live Activity push could not reach the relay", exc_info=True)
            return SendResult(False, "connection_error", relay_token)
        return SendResult(result.ok, result.reason, result.relay_token, result.dead)

    async def send_fcm(self, device_id: str, entity_id: str, priority: int, live: dict[str, Any]) -> SendResult:
        from .notifications import is_dead_token_reason, purge_dead_token

        data = self._hass.data.get(DOMAIN)
        client = getattr(data, "apns_client", None)
        store = getattr(data, "notification_store", None)
        if client is None or store is None:
            return SendResult(False, "no_relay_client")
        entry = store.get_entry(device_id, PLATFORM_ANDROID)
        if entry is None:
            return SendResult(False, "missing_token_registration")
        try:
            from homeassistant.helpers import instance_id

            uuid = await instance_id.async_get(self._hass)
        except Exception:  # noqa: BLE001 (the home's label still names it)
            uuid = None
        alert = live.get("alert") if isinstance(live.get("alert"), dict) else {}
        try:
            ok, reason, _env = await client.send_push(
                watch_id=device_id,
                device_token=entry.device_token,
                title=alert.get("title"),
                body=alert.get("body"),
                category=FCM_CATEGORY,
                data=fcm_data(entity_id, live, uuid),
                push_type="alert" if priority >= PRIORITY_HIGH else "background",
                environment=entry.environment,
                platform=entry.platform,
            )
        except Exception:  # a push never fails Home Assistant
            _LOGGER.warning("A Live Update push could not reach the relay", exc_info=True)
            return SendResult(False, "connection_error")
        if not ok:
            purge_dead_token(store, device_id, entry, reason)
        return SendResult(ok, reason, None, is_dead_token_reason(reason))

    async def call(self, domain: str, service: str, data: dict[str, Any], context: Any) -> None:
        from homeassistant.exceptions import HomeAssistantError, Unauthorized

        try:
            await self._hass.services.async_call(domain, service, dict(data), blocking=True, context=context)
        except Unauthorized as err:
            raise LiveError("not_permitted", "this user may not control that entity") from err
        except HomeAssistantError as err:
            raise LiveError("failed", str(err) or type(err).__name__) from err
