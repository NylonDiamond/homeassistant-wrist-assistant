"""Tell me when: alerts Home Assistant keeps for a person and sends as a push.

The app's Tell me tab (app repo ``docs/tell_me_when_plan_2026-12.md``). A
device asks ``alert_choices`` for the choices that fit an entity, built from
the one table in ``tell_me_presets.json`` (``tell_me_choices.py``), and makes
a rule with ``alert_subscribe``: only the entity, the choice, once or every
time and an optional value. Everything else a rule holds (its kind, numbers,
words and button) comes from the table, so a device can never make a rule the
table does not offer.

Rules belong to a person: their user key is the device's Home Assistant user,
or ``device:<id>`` for a device bound to no user. The list, the delta's
``alerts`` and the caps all go by that key, so every device of one person sees
and can stop the same alerts. A device bound to a user later takes its rules
to that user's key (:meth:`TellMeWhen.async_sync_owners`). The push goes to
the device that made the rule, routed as the test notification is
(:func:`route_targets`), so a watch alone gets its own. A rule of a user with
no device right now stays for their next one; only an unbound rule whose
device is gone is dropped. Stop on a push works from any device the push went
to or through, even one with a key of its own.

How it listens. One state tracker over the entities the rules watch, rebuilt
only when that set changes, so a change of any other entity costs nothing.
Each event runs the rules of that entity synchronously: comparisons and timer
handles only. A clock (a ``for_s`` hold, a cooldown wait, a washer's run and
idle times) is one scheduled handle per rule. A fire hands the push to a task.
No polling and no templates.

What a rule remembers. ``phase`` is ``armed`` (waiting), ``pending`` (the
condition holds and its clock runs from ``since``), ``running`` (a washer
seen running), ``fired`` (an every-time rule that fired and waits for the
condition to clear) or ``broken`` (the entity is gone; one broken for having
no state mends when a state comes back). A number's hysteresis only governs
the way back from ``fired``: a hold needs the value past its limit the whole
time. Once-rules are
deleted when they fire. ``phase``, ``since`` and ``last_fired`` are saved
(debounced), so a restart neither repeats a push nor loses a clock; the rules
are judged again once Home Assistant has started (:meth:`TellMeWhen.async_start`).
A state of ``unknown`` or ``unavailable`` is never a reading: it changes
nothing, and a clock that ends on one fires on the next real state if the
condition still holds then.

Flood limits: an every-time rule never fires twice within
``max(cooldown_s, MIN_GAP_S)``, and at most ``USER_PER_HOUR`` pushes go to
one person and ``HOME_PER_HOUR`` to the home in a rolling hour. A push over a
limit is skipped (counted in the view as ``skipped``) and the rule goes on as
if it had fired, so it never retries in a loop.

The logic takes its Home Assistant calls from a ``hooks`` object
(:class:`HassHooks` in production), which keeps it testable without Home
Assistant.
"""

from __future__ import annotations

import logging
import secrets as _secrets
from collections import deque
from collections.abc import Awaitable, Callable, Coroutine, Mapping
from dataclasses import dataclass, field
from typing import Any, Protocol

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .notifications import is_iphone_entry, phone_family_watch_ids
from .tell_me_choices import (
    HOME_PER_HOUR,
    KINDS,
    MAX_FOR_S,
    MIN_GAP_S,
    PER_HOME,
    PER_TILE,
    PER_USER,
    REPEATS,
    USER_PER_HOUR,
    ChoiceError,
    build_choices,
    choice_view,
    choice_with_value,
    domain_of,
    fill_words,
    friendly_name,
    reading,
    word_vars,
)

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.tell_me_when"
STORAGE_VERSION = 1
# The debounce of a save that only moves a rule's phase or clock.
SAVE_DELAY_S = 5
# Fired after a push is handed off, for automations and the logbook:
# entity_id, tile, alert_id, choice, user_id, name, reason.
EVENT_ALERT_FIRED = f"{DOMAIN}_alert_fired"
REASON_FIRED = "fired"
REASON_SKIPPED_FLOOD = "skipped_flood"
REASON_FAILED = "failed"

PHASES = ("armed", "pending", "running", "fired", "broken")
BROKEN_REMOVED = "entity_removed"
BROKEN_MISSING = "entity_missing"
# How long a rule's entity may have no state before the rule is broken: after
# a start, integrations that load late get their time.
MISSING_GRACE_S = 120
# A broken rule keeps its row this long, so the list can say "Device is gone".
BROKEN_KEEP_S = 30 * 86400
STOP_LABEL = "Stop telling me"
MAX_ACTIONS = 2
# How often a skipped push is logged at warning, at most.
FLOOD_LOG_EVERY_S = 60
HOUR_S = 3600

# States that are never a reading.
NO_READING = frozenset({"unknown", "unavailable", ""})
# The states each action's button undoes. The button goes on a push only
# while the action entity is in one of them, so a tap never does the opposite.
UNDOES = {
    "close": frozenset({"open", "opening"}),
    "lock": frozenset({"unlocked", "open"}),
    "turn_off": frozenset({"on"}),
}
# The state each button is frozen at on the push. The apps pick the service
# from it (`NotificationEntityAction.isEntityOn`), and they do not read
# "opening" as open: frozen as it is, a Close button on a door that is
# opening would open it. Each is a state the apps read as on.
FROZEN_STATE = {
    "close": "open",
    "lock": "unlocked",
    "turn_off": "on",
}
# Kinds that fire at the moment of a change and have nothing to clear.
INSTANT_KINDS = frozenset({"changed", "bus_event"})
# Domains whose numbers are in the system's temperature unit.
TEMPERATURE_DOMAINS = frozenset({"climate", "water_heater"})
# Within this of the target counts as reached.
REACH_SLACK = 0.5
REGISTRY_UPDATED = "entity_registry_updated"
TIMER_FINISHED = "timer.finished"
RELATED_KINDS = ("battery", "power", "valve", "cover")


class TellMeError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``.

    ``invalid``, ``not_found``, ``no_choice``, ``no_alert``,
    ``not_permitted``, ``too_many``, ``unavailable``.
    """

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(slots=True)
class StateView:
    """What a rule reads of an entity's state."""

    state: str
    attributes: Mapping[str, Any] = field(default_factory=dict)
    last_changed: float = 0.0


class Hooks(Protocol):
    """What the alerts need from Home Assistant."""

    def now(self) -> float: ...

    def state_of(self, entity_id: str) -> StateView | None: ...

    async def may_read(self, user_id: str | None, entity_id: str) -> bool: ...

    async def may_control(self, user_id: str | None, entity_id: str) -> bool: ...

    def related(self, entity_id: str, what: str) -> str | None:
        """The sibling ``battery``, ``power``, ``valve`` or ``cover``."""

    def temperature_unit(self) -> str | None: ...

    def track(
        self,
        entity_ids: set[str],
        cb: Callable[[str, StateView | None, StateView | None], None],
    ) -> Callable[[], None]:
        """Call ``cb(entity_id, old, new)`` on each state change of these."""

    def listen(self, event_type: str, cb: Callable[[dict[str, Any]], None]) -> Callable[[], None]: ...

    def schedule(self, when: float, action: Callable[[], Awaitable[None]]) -> Callable[[], None]:
        """Run ``action`` at epoch ``when``. Returns a cancel."""

    def run(self, job: Coroutine[Any, Any, None]) -> None:
        """Run a coroutine as a task."""

    def secrets(self) -> Mapping[str, Any] | None:
        """The widget secret store's entries, for routing. None while the
        entry has no runtime data (a reload): nothing can be routed then, and
        no rule may be judged gone."""

    async def push(
        self,
        rule: dict[str, Any],
        title: str,
        body: str,
        level: str,
        actions: list[dict[str, Any]],
        extra: dict[str, Any],
        targets: list[str],
    ) -> bool:
        """Hand the push to the relay. True when any copy went."""

    def fire_event(self, data: dict[str, Any]) -> None: ...

    def device_name(self, owner: str) -> str | None: ...


def user_key(owner: str, user_id: str | None) -> str:
    """Whose rules these are: the Home Assistant user, else the device."""
    return user_id if user_id else f"device:{owner}"


def route_targets(secrets: Mapping[str, Any], owner: str, user_id: str | None) -> list[str]:
    """The ids a rule's push targets, routed as the test notification is.

    The owner while it is paired: an iPhone's watches of its own family (or
    the iPhone alone when it has none), a watch itself. With the owner gone,
    the person's other devices: every watch of that user, and every phone of
    that user with no watch of its family. Nothing for an unbound rule whose
    owner is gone.
    """
    entry = secrets.get(owner)
    if entry is not None:
        if is_iphone_entry(entry):
            return phone_family_watch_ids(secrets, owner) or [owner]
        return [owner]
    if not user_id:
        return []
    watches = sorted(
        device_id
        for device_id, other in secrets.items()
        if not is_iphone_entry(other) and getattr(other, "user_id", None) == user_id
    )
    phones = sorted(
        device_id
        for device_id, other in secrets.items()
        if is_iphone_entry(other)
        and getattr(other, "user_id", None) == user_id
        and not phone_family_watch_ids(secrets, device_id)
    )
    return watches + phones


def _gap(rule: dict[str, Any]) -> float:
    return float(max(int(rule.get("cooldown_s") or 0), MIN_GAP_S))


def _valid_rule(rule_id: Any, raw: Any) -> dict[str, Any] | None:
    """A stored rule, checked, else None."""
    if not isinstance(rule_id, str) or not rule_id.startswith("tm_") or not isinstance(raw, dict):
        return None
    if raw.get("id") != rule_id:
        return None
    for key in ("entity_id", "tile", "choice", "owner", "title", "body", "label"):
        if not isinstance(raw.get(key), str) or (key in ("entity_id", "tile") and "." not in raw[key]):
            return None
    if raw.get("kind") not in KINDS or raw.get("repeat") not in REPEATS:
        return None
    if not isinstance(raw.get("params"), dict) or raw.get("phase") not in PHASES:
        return None
    if raw.get("user_id") is not None and not isinstance(raw.get("user_id"), str):
        return None
    action = raw.get("action")
    if action is not None and not (
        isinstance(action, dict)
        and isinstance(action.get("entity_id"), str)
        and action.get("key") in UNDOES
    ):
        return None
    rule = dict(raw)
    for key in ("for_s", "cooldown_s", "fired_count"):
        number = reading(rule.get(key))
        rule[key] = int(number) if number is not None else 0
    rule["for_s"] = min(max(rule["for_s"], 0), MAX_FOR_S)
    for key in ("since", "last_fired", "created_at", "broken_at"):
        number = reading(rule.get(key))
        rule[key] = number if number is not None else None
    if rule.get("level") not in ("active", "time-sensitive"):
        rule["level"] = "active"
    for key in ("short", "short_detail", "name"):
        if not isinstance(rule.get(key), str):
            rule[key] = ""
    if rule["phase"] == "broken" and rule.get("broken") not in (BROKEN_REMOVED, BROKEN_MISSING):
        rule["broken"] = BROKEN_MISSING
    if rule["phase"] != "broken":
        rule["broken"] = None
    return rule


class TellMeWhen:
    """Every person's alerts, on disk and listening."""

    def __init__(self, hass: HomeAssistant, hooks: Hooks, table: dict[str, Any]) -> None:
        self._hooks = hooks
        self._table = table
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._rules: dict[str, dict[str, Any]] = {}
        self._revs: dict[str, int] = {}
        self._listeners: list[Callable[[str], None]] = []
        # Indexes, rebuilt with the tracker.
        self._by_entity: dict[str, set[str]] = {}
        # entity id → rules broken because it had no state. Still tracked,
        # so a state coming back (an entity enabled again, an integration
        # that loaded late) mends them.
        self._missing_by_entity: dict[str, set[str]] = {}
        self._by_user: dict[str, set[str]] = {}
        self._tracked: frozenset[str] = frozenset()
        self._untrack: Callable[[], None] | None = None
        self._bus_entities: set[str] = set()
        self._unlisten_bus: Callable[[], None] | None = None
        self._unlisten_registry: Callable[[], None] | None = None
        # rule id → the cancel of its one clock.
        self._clocks: dict[str, Callable[[], None]] = {}
        # entity id → the cancel of its missing check.
        self._missing: dict[str, Callable[[], None]] = {}
        # Rules whose clock ended on no reading: they fire on the next real
        # reading if their condition holds then.
        self._due: set[str] = set()
        # rule id → the last real value it read, in memory. A rule with no
        # entry has not read one since start (or since it was made).
        self._last: dict[str, Any] = {}
        # rule id → pushes skipped over a flood limit, in memory.
        self._skipped: dict[str, int] = {}
        self._user_fires: dict[str, deque[float]] = {}
        self._home_fires: deque[float] = deque()
        self._flood_logged_at = 0.0
        self._started = False
        self._closed = False
        self._save_pending = False

    # ── loading, starting and listeners ───────────────────────────────

    async def async_load(self) -> None:
        """Read the rules. Bad rows are skipped one by one, and an unreadable
        file starts empty. Nothing is judged until :meth:`async_start`."""
        try:
            data = await self._store.async_load()
        except Exception:  # noqa: BLE001 (an unreadable file starts empty)
            _LOGGER.warning("Could not read the Tell me when alerts; starting with none")
            data = None
        if not isinstance(data, dict):
            return
        rules = data.get("rules")
        if isinstance(rules, dict):
            for rule_id, raw in rules.items():
                rule = _valid_rule(rule_id, raw)
                if rule is not None:
                    self._rules[rule_id] = rule
        revs = data.get("revs")
        if isinstance(revs, dict):
            for key, rev in revs.items():
                if isinstance(key, str) and isinstance(rev, int) and not isinstance(rev, bool):
                    self._revs[key] = rev
        self._index()

    async def async_start(self) -> None:
        """Judge every rule against the states now and start listening. Run
        once Home Assistant has started (or at once on a reload)."""
        if self._started or self._closed:
            return
        self._started = True
        self._unlisten_registry = self._hooks.listen(REGISTRY_UPDATED, self._on_registry)
        self.async_sync_owners()
        changed_keys = self._prune_broken()
        now = self._hooks.now()
        missing: set[str] = set()
        for rule in list(self._rules.values()):
            if rule["phase"] == "broken":
                if self._hooks.state_of(rule["entity_id"]) is not None:
                    self._unbreak(rule)
                    changed_keys.add(self._key(rule))
                continue
            view = self._hooks.state_of(rule["entity_id"])
            if view is None:
                missing.add(rule["entity_id"])
                self._resume(rule)
                continue
            self._settle(rule, view, at_start=True)
        self._rebuild()
        for entity_id in missing:
            self._watch_missing(entity_id, now)
        self._note(changed_keys)
        self._save_later()

    @callback
    def async_add_listener(self, listener: Callable[[str], None]) -> Callable[[], None]:
        """Call ``listener(user_key)`` after a change of that person's list.
        Returns the remove."""
        self._listeners.append(listener)

        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    async def async_shutdown(self) -> None:
        """Stop listening, cancel every clock, and write a waiting save now.
        Rules stay on disk."""
        self._closed = True
        for cancel in (self._untrack, self._unlisten_bus, self._unlisten_registry):
            if cancel is not None:
                cancel()
        self._untrack = self._unlisten_bus = self._unlisten_registry = None
        self._tracked = frozenset()
        for cancel in [*self._clocks.values(), *self._missing.values()]:
            cancel()
        self._clocks.clear()
        self._missing.clear()
        if self._save_pending:
            self._save_pending = False
            await self._store.async_save(self._serialize())

    # ── reading ───────────────────────────────────────────────────────

    def rev(self, key: str) -> int:
        return self._revs.get(key, 0)

    def snapshot(self, key: str) -> dict[str, Any]:
        """What the delta carries for this person: the tiles with an alert,
        how many are broken, and the rev."""
        on: set[str] = set()
        broken = 0
        for rule_id in self._by_user.get(key, ()):
            rule = self._rules[rule_id]
            if rule["phase"] == "broken":
                broken += 1
            else:
                on.add(rule["tile"])
        return {"rev": self.rev(key), "on": sorted(on), "broken": broken}

    def list_for(self, owner: str, user_id: str | None) -> list[dict[str, Any]]:
        """Every alert of this person: every time, then once, then broken,
        each by name and label."""
        views = [self._view(self._rules[rule_id], owner) for rule_id in self._by_user.get(user_key(owner, user_id), ())]

        def order(view: dict[str, Any]) -> tuple[int, str, str]:
            group = 2 if view["broken"] else (0 if view["repeat"] == "every" else 1)
            return (group, str(view["name"]).casefold(), str(view["label"]).casefold())

        return sorted(views, key=order)

    def rule(self, rule_id: str) -> dict[str, Any] | None:
        return self._rules.get(rule_id)

    # ── the ops ───────────────────────────────────────────────────────

    async def async_choices(self, entity_id: Any, user_id: str | None, owner: str) -> dict[str, Any]:
        """The choices that fit an entity now, and this person's alerts on it."""
        entity_id = self._valid_entity(entity_id)
        entity = self._snap(entity_id)
        if entity is None:
            raise TellMeError("not_found", "That device has no state.")
        if not await self._hooks.may_read(user_id, entity_id):
            raise TellMeError("not_permitted", "This user may not read that device.")
        related = await self._related(entity_id, user_id)
        choices = []
        for choice in build_choices(self._table, entity, related):
            if choice["action_entity"] and not await self._hooks.may_control(user_id, choice["action_entity"]):
                choice = {**choice, "action": None, "action_entity": None, "action_label": None}
            choices.append(choice_view(choice))
        key = user_key(owner, user_id)
        alerts = [
            self._view(self._rules[rule_id], owner)
            for rule_id in sorted(self._by_user.get(key, ()))
            if self._rules[rule_id]["tile"] == entity_id
        ]
        return {
            "entity_id": entity_id,
            "name": friendly_name(entity),
            "choices": choices,
            "alerts": alerts,
        }

    async def async_subscribe(self, owner: str, user_id: str | None, payload: Any) -> dict[str, Any]:
        """Make an alert, or update the same choice on the same tile.

        ``payload``: ``entity_id``, ``choice``, ``repeat`` and an optional
        ``value``. Returns ``{"alert": view, "updated": bool}``.
        """
        if not isinstance(payload, dict):
            raise TellMeError("invalid", "The body must be an object.")
        entity_id = self._valid_entity(payload.get("entity_id"))
        choice_id = payload.get("choice")
        if not isinstance(choice_id, str) or not choice_id:
            raise TellMeError("invalid", "choice is required.")
        repeat = payload.get("repeat")
        if repeat is not None and repeat not in REPEATS:
            raise TellMeError("invalid", "repeat must be once or every.")
        value = payload.get("value")
        if value is not None and (isinstance(value, bool) or not isinstance(value, (int, float, str))):
            raise TellMeError("invalid", "That value is not allowed.")
        entity = self._snap(entity_id)
        if entity is None:
            raise TellMeError("not_found", "That device has no state.")
        if not await self._hooks.may_read(user_id, entity_id):
            raise TellMeError("not_permitted", "This user may not read that device.")
        related = await self._related(entity_id, user_id)
        try:
            choice = choice_with_value(self._table, entity, related, choice_id, value)
        except ChoiceError as err:
            raise TellMeError(err.code, err.message) from err
        key = user_key(owner, user_id)
        existing = next(
            (
                self._rules[rule_id]
                for rule_id in self._by_user.get(key, ())
                if self._rules[rule_id]["tile"] == entity_id and self._rules[rule_id]["choice"] == choice_id
            ),
            None,
        )
        if existing is None:
            mine = self._by_user.get(key, set())
            if len(mine) >= PER_USER:
                raise TellMeError("too_many", "You have the most alerts this home allows. Stop one first.")
            if len(self._rules) >= PER_HOME:
                raise TellMeError("too_many", "This home has the most alerts it allows. Stop one first.")
            if sum(1 for rule_id in mine if self._rules[rule_id]["tile"] == entity_id) >= PER_TILE:
                raise TellMeError("too_many", "This device has the most alerts it allows. Stop one first.")
        action = None
        if (
            choice["action"]
            and choice["action_entity"]
            and await self._hooks.may_control(user_id, choice["action_entity"])
        ):
            action = {"entity_id": choice["action_entity"], "key": choice["action"]}
        now = self._hooks.now()
        made = {
            "entity_id": choice["watch"] or entity_id,
            "tile": entity_id,
            "choice": choice_id,
            "kind": choice["kind"],
            "params": choice["params"],
            "for_s": min(max(int(choice["for_s"] or 0), 0), MAX_FOR_S),
            "cooldown_s": max(int(choice["cooldown_s"] or 0), 0),
            "repeat": repeat or choice["repeat"],
            "value": choice["value"],
            "unit": choice["unit"],
            "owner": owner,
            "user_id": user_id,
            "name": friendly_name(entity),
            "label": choice["label"],
            "short": choice["short"],
            "short_detail": choice["short_detail"],
            "title": choice["title"],
            "body": choice["body"],
            "level": choice["level"],
            "action": action,
            "phase": "armed",
            "since": None,
            "broken": None,
            "broken_at": None,
        }
        if existing is not None:
            rule = existing
            self._forget_memory(rule["id"])
            # Asked again, maybe from another device of the same person: the
            # push now goes to the device that asked last.
            rule.update(made)
            updated = True
        else:
            rule_id = self._new_id()
            rule = {
                "id": rule_id,
                **made,
                "created_at": int(now),
                "last_fired": None,
                "fired_count": 0,
            }
            self._rules[rule_id] = rule
            updated = False
        self._index()
        if self._started:
            view = self._hooks.state_of(rule["entity_id"])
            if view is not None:
                self._settle(rule, view, at_start=False)
            else:
                self._watch_missing(rule["entity_id"], now)
            self._rebuild()
        await self._commit({key})
        # Settling a new rule fires only a number already past its limit with
        # no hold (carbon monoxide over 35 ppm): the reply still names it.
        return {"alert": self._view(rule, owner), "updated": updated}

    async def async_cancel(self, owner: str, user_id: str | None, payload: Any) -> int:
        """Stop alerts of this person: ``{"id"}``, ``{"tile", "choice"}`` or
        ``{"tile"}`` (all on that tile). Returns how many went."""
        if not isinstance(payload, dict):
            raise TellMeError("invalid", "The body must be an object.")
        key = user_key(owner, user_id)
        mine = [self._rules[rule_id] for rule_id in self._by_user.get(key, ())]
        rule_id = payload.get("id")
        tile = payload.get("tile")
        choice = payload.get("choice")
        if isinstance(rule_id, str) and rule_id:
            gone = [rule for rule in mine if rule["id"] == rule_id]
            other = self._rules.get(rule_id)
            if not gone and other is not None and self._reaches(other, owner, user_id):
                # Stop on a push, from a device the push went to or through
                # (a device bound to no user has a key of its own).
                gone = [other]
        elif isinstance(tile, str) and tile:
            if choice is not None and not isinstance(choice, str):
                raise TellMeError("invalid", "choice must be a string.")
            gone = [rule for rule in mine if rule["tile"] == tile and (choice is None or rule["choice"] == choice)]
        else:
            raise TellMeError("invalid", "id or tile is required.")
        if not gone:
            raise TellMeError("no_alert", "No such alert.")
        keys = {self._key(rule) for rule in gone}
        for rule in gone:
            self._delete(rule)
        self._rebuild()
        await self._commit(keys)
        return len(gone)

    def _reaches(self, rule: dict[str, Any], caller: str, user_id: str | None) -> bool:
        """Whether a device of another user key got this rule's push: one of
        its targets, or the owner's iPhone or a watch of the owner's iPhone,
        which mirror it. Never a device of another Home Assistant user."""
        if user_id and rule["user_id"] and user_id != rule["user_id"]:
            return False
        secrets = self._hooks.secrets() or {}
        if caller not in secrets:
            return False
        if caller in route_targets(secrets, rule["owner"], rule["user_id"]):
            return True
        owner_entry = secrets.get(rule["owner"])
        caller_entry = secrets.get(caller)
        return (owner_entry is not None and getattr(owner_entry, "owner_iphone_id", None) == caller) or (
            getattr(caller_entry, "owner_iphone_id", None) == rule["owner"]
        )

    @callback
    def async_sync_owners(self) -> None:
        """Rules of a device bound to no user follow it once it is bound (an
        iPhone's re-register binds its watches): they move to that user's
        key, so its list, the bell and Stop find them. A choice the person
        already has on that tile keeps the one rule. Called on every change
        of the widget secret store."""
        unbound = [rule for rule in self._rules.values() if not rule["user_id"]]
        if not unbound:
            return
        secrets = self._hooks.secrets()
        if not secrets:
            return
        keys: set[str] = set()
        moved: list[dict[str, Any]] = []
        for rule in unbound:
            bound = getattr(secrets.get(rule["owner"]), "user_id", None)
            if not isinstance(bound, str) or not bound:
                continue
            keys.add(self._key(rule))
            rule["user_id"] = bound
            keys.add(bound)
            moved.append(rule)
        if not moved:
            return
        moved_ids = {rule["id"] for rule in moved}
        keep: dict[tuple[str, str, str], dict[str, Any]] = {}
        for rule in self._rules.values():
            if not rule["user_id"]:
                continue
            slot = (rule["user_id"], rule["tile"], rule["choice"])
            held = keep.get(slot)
            if held is None:
                keep[slot] = rule
            elif held["id"] in moved_ids and (
                rule["id"] not in moved_ids or (rule.get("created_at") or 0) > (held.get("created_at") or 0)
            ):
                # One the user key already held wins, else the newest.
                keep[slot] = rule
        kept = {rule["id"] for rule in keep.values()}
        for rule in [rule for rule in moved if rule["id"] not in kept]:
            self._delete(rule)
        self._rebuild()
        self._note(keys)
        self._save_later()

    @callback
    def async_drop_owner(self, owner: str) -> int:
        """A device is forgotten: its unbound rules go. Rules of a bound user
        stay, and reach that person's other devices."""
        gone = [rule for rule in self._rules.values() if rule["owner"] == owner and not rule["user_id"]]
        return self._drop(gone)

    @callback
    def async_drop_user(self, user_id: str) -> int:
        """A Home Assistant user is removed: all of their rules go."""
        gone = [rule for rule in self._rules.values() if rule["user_id"] == user_id]
        return self._drop(gone)

    def _drop(self, gone: list[dict[str, Any]]) -> int:
        if not gone:
            return 0
        keys = {self._key(rule) for rule in gone}
        for rule in gone:
            self._delete(rule)
        self._rebuild()
        self._note(keys)
        self._save_later()
        return len(gone)

    # ── states ────────────────────────────────────────────────────────

    @callback
    def _on_state(self, entity_id: str, _old: StateView | None, new: StateView | None) -> None:
        stepping = list(self._by_entity.get(entity_id, ()))
        if new is not None and entity_id in self._missing_by_entity:
            self._mend(entity_id)
        for rule_id in stepping:
            rule = self._rules.get(rule_id)
            if rule is None or rule["phase"] == "broken":
                continue
            self._step(rule, new)

    def _mend(self, entity_id: str) -> None:
        """The entity of rules broken for having no state has one again."""
        keys: set[str] = set()
        for rule_id in list(self._missing_by_entity.get(entity_id, ())):
            rule = self._rules.get(rule_id)
            if rule is not None and rule["phase"] == "broken" and rule.get("broken") == BROKEN_MISSING:
                self._unbreak(rule)
                keys.add(self._key(rule))
        if keys:
            self._rebuild()
            self._note(keys)
            self._save_later()

    def _step(self, rule: dict[str, Any], view: StateView | None) -> None:
        """One new state for one rule."""
        rule_id = rule["id"]
        kind = rule["kind"]
        now = self._hooks.now()
        if view is None:
            self._watch_missing(rule["entity_id"], now)
            return
        if kind == "offline":
            if view.state == "unavailable":
                if rule_id in self._due:
                    self._trigger(rule)
                elif rule["phase"] == "armed":
                    self._enter(rule, now)
            elif view.state not in NO_READING and (rule["phase"] in ("pending", "fired") or rule_id in self._due):
                self._to_armed(rule)
            return
        if kind == "bus_event":
            return
        value = self._value(rule, view)
        if value is None:
            return
        if rule_id not in self._last:
            # The first reading since start (or since the rule was made, with
            # no state then): judged as at a start, so it never fires alone.
            self._settle(rule, view, at_start=True)
            return
        last = self._last[rule_id]
        self._last[rule_id] = value
        due = rule_id in self._due
        if kind == "state":
            held = self._holds(rule, value)
            if due:
                self._due.discard(rule_id)
                if held:
                    self._trigger(rule)
                    return
            if not held:
                if rule["phase"] in ("pending", "fired"):
                    self._to_armed(rule)
                return
            if rule["phase"] != "armed" or self._holds(rule, last):
                return
            source = rule["params"].get("from")
            if source is not None and last not in source:
                return
            self._enter(rule, now)
        elif kind in ("above", "below"):
            # The band (hysteresis) only governs the way back from fired. A
            # hold needs the value past the limit the whole time: a reading
            # back at or inside the limit ends it, and the next excursion
            # starts a fresh one.
            held = self._holds(rule, value)
            if due:
                self._due.discard(rule_id)
                if held:
                    self._trigger(rule)
                else:
                    self._to_armed(rule)
                return
            if rule["phase"] == "armed" and held:
                self._enter(rule, now)
            elif rule["phase"] == "pending" and not held:
                self._to_armed(rule)
            elif rule["phase"] == "fired" and self._clears(rule, value):
                self._to_armed(rule)
        elif kind == "finished":
            self._step_finished(rule, value, now, due)
        elif kind == "changed":
            if last == value:
                return
            params = rule["params"]
            if params.get("rises"):
                before, after = reading(last), reading(value)
                if before is None or after is None or not after > before:
                    return
            types = params.get("event_types")
            if types is not None and view.attributes.get("event_type") not in types:
                return
            self._instant(rule)
        elif kind == "reaches_target":
            held, target = value
            last_held, last_target = last
            if rule["phase"] == "fired":
                if held and target == last_target:
                    return
                self._to_armed(rule)
                if held:
                    # The target moved and the new one is reached too.
                    self._enter(rule, now)
                return
            if not held:
                if rule["phase"] == "pending":
                    self._to_armed(rule)
                return
            if rule["phase"] == "armed" and (not last_held or target != last_target):
                self._enter(rule, now)

    def _step_finished(self, rule: dict[str, Any], value: float, now: float, due: bool) -> None:
        params = rule["params"]
        run_above = params.get("run_above")
        idle_below = params.get("idle_below")
        if run_above is None or idle_below is None:
            return
        if due:
            self._due.discard(rule["id"])
            if rule["phase"] == "running" and value < idle_below:
                self._trigger(rule)
                return
            if rule["phase"] == "armed" and value >= run_above:
                self._set_running(rule)
        if rule["phase"] == "running":
            if value < idle_below:
                if rule["since"] is None:
                    rule["since"] = now
                    self._arm_clock(rule, now + rule["for_s"])
                    self._save_later()
            elif rule["since"] is not None:
                # A rise during the idle clock: still running.
                rule["since"] = None
                self._cancel_clock(rule["id"])
                self._save_later()
        elif value >= run_above:
            if rule["since"] is None:
                rule["since"] = now
                self._arm_clock(rule, now + int(params.get("run_for_s") or 0))
                self._save_later()
        elif rule["since"] is not None:
            rule["since"] = None
            self._cancel_clock(rule["id"])
            self._save_later()

    def _settle(self, rule: dict[str, Any], view: StateView, *, at_start: bool) -> None:
        """Judge a rule against its state at a start, at its first reading,
        or when it is made (``at_start`` False). This never fires on its own:
        only a clock that already ran out does (a garage that stayed open
        through a restart)."""
        rule_id = rule["id"]
        kind = rule["kind"]
        now = self._hooks.now()
        self._due.discard(rule_id)
        if kind == "offline":
            if view.state == "unavailable":
                if rule["phase"] == "fired":
                    return
                if rule["phase"] == "pending" and rule["since"] is not None:
                    since = rule["since"]
                else:
                    since = view.last_changed if at_start else now
                self._enter(rule, since)
            elif view.state in NO_READING:
                self._resume(rule)
            else:
                self._to_armed(rule)
            return
        if kind == "bus_event":
            self._to_armed(rule)
            return
        value = self._value(rule, view)
        if value is None:
            self._resume(rule)
            return
        self._last[rule_id] = value
        if kind == "state":
            if not self._holds(rule, value):
                self._to_armed(rule)
                return
            if rule["phase"] == "fired":
                return
            if rule["phase"] == "pending" and rule["since"] is not None:
                self._enter(rule, rule["since"])
                return
            if rule["for_s"] > 0 and rule["params"].get("from") is None:
                self._enter(rule, view.last_changed if at_start else now)
                return
            # Already true with no clock to finish: a door that is open at a
            # start never pings. An every-time rule waits for it to clear.
            self._set(rule, "fired" if rule["repeat"] == "every" else "armed")
        elif kind in ("above", "below"):
            if self._holds(rule, value):
                if rule["phase"] == "fired":
                    return
                # Numbers move all the time, so the clock starts again now.
                self._enter(rule, now)
            elif rule["phase"] == "fired" and not self._clears(rule, value):
                # Inside the band after a fire: still waiting to clear.
                return
            else:
                self._to_armed(rule)
        elif kind == "finished":
            params = rule["params"]
            run_above, idle_below = params.get("run_above"), params.get("idle_below")
            if run_above is None or idle_below is None:
                return
            self._cancel_clock(rule_id)
            if rule["phase"] == "running":
                if value < idle_below:
                    rule["since"] = now
                    self._arm_clock(rule, now + rule["for_s"])
                else:
                    rule["since"] = None
            else:
                rule["phase"] = "armed"
                if value >= run_above:
                    rule["since"] = now
                    self._arm_clock(rule, now + int(params.get("run_for_s") or 0))
                else:
                    rule["since"] = None
        elif kind == "changed":
            self._to_armed(rule)
        elif kind == "reaches_target":
            held, _target = value
            if held and rule["phase"] == "pending":
                self._enter(rule, rule["since"] or now)
            elif held and rule["repeat"] == "every":
                self._set(rule, "fired")
            else:
                self._to_armed(rule)

    def _resume(self, rule: dict[str, Any]) -> None:
        """No reading now: keep the phase, and let a stored clock run on."""
        if rule["id"] in self._clocks:
            return
        since = rule.get("since")
        if since is None:
            return
        if rule["phase"] == "pending":
            self._arm_clock(rule, self._deadline(rule, since))
        elif rule["kind"] == "finished":
            hold = rule["for_s"] if rule["phase"] == "running" else int(rule["params"].get("run_for_s") or 0)
            self._arm_clock(rule, since + hold)

    # ── conditions ────────────────────────────────────────────────────

    def _value(self, rule: dict[str, Any], view: StateView) -> Any:
        """What the rule reads of a state, or None for no reading."""
        kind = rule["kind"]
        if kind == "reaches_target":
            return self._reached(rule["entity_id"], view)
        state = view.state
        if state in NO_READING and not (
            # An event entity reads "unknown" until its first event, so that
            # change is a real one.
            kind == "changed" and state == "unknown" and domain_of(rule["entity_id"]) == "event"
        ):
            return None
        attribute = rule["params"].get("attribute")
        raw = view.attributes.get(attribute) if attribute else state
        if kind == "state":
            return None if raw is None or raw == "" else str(raw)
        if kind in ("above", "below", "finished"):
            return reading(raw)
        if raw is None or raw == "":
            return None
        return raw

    @staticmethod
    def _reached(entity_id: str, view: StateView) -> tuple[bool, tuple[Any, ...]] | None:
        """Whether a climate or water heater is at its target, and the
        target it was judged by. None for no reading."""
        if view.state in NO_READING:
            return None
        attributes = view.attributes
        current = reading(attributes.get("current_temperature"))
        if current is None:
            return None
        mode = view.state
        target = reading(attributes.get("temperature"))
        low = reading(attributes.get("target_temp_low"))
        high = reading(attributes.get("target_temp_high"))
        key = (mode, target, low, high)
        if mode == "off":
            return False, key
        if domain_of(entity_id) == "water_heater":
            return (target is not None and current >= target - REACH_SLACK), key
        if mode == "heat":
            return (target is not None and current >= target - REACH_SLACK), key
        if mode == "cool":
            return (target is not None and current <= target + REACH_SLACK), key
        if mode in ("heat_cool", "auto"):
            if low is not None and high is not None:
                return (low <= current <= high), key
            if mode == "auto" and target is not None:
                return (abs(current - target) <= REACH_SLACK), key
        return False, key

    @staticmethod
    def _holds(rule: dict[str, Any], value: Any) -> bool:
        kind = rule["kind"]
        if kind == "state":
            params = rule["params"]
            to, source = params.get("to"), params.get("from")
            if to is not None:
                return value in to
            return source is not None and value not in source
        if kind in ("above", "below"):
            limit = reading(rule.get("value"))
            if limit is None or value is None:
                return False
            return value > limit if kind == "above" else value < limit
        if kind == "reaches_target":
            return bool(value and value[0])
        return False

    @staticmethod
    def _clears(rule: dict[str, Any], value: float) -> bool:
        limit = reading(rule.get("value"))
        if limit is None:
            return True
        band = reading(rule["params"].get("hysteresis")) or 0.0
        if rule["kind"] == "above":
            return value <= limit - band
        return value >= limit + band

    # ── phases and clocks ─────────────────────────────────────────────

    def _deadline(self, rule: dict[str, Any], since: float) -> float:
        deadline = since + rule["for_s"]
        if rule["repeat"] == "every" and rule.get("last_fired") is not None:
            deadline = max(deadline, rule["last_fired"] + _gap(rule))
        return deadline

    def _enter(self, rule: dict[str, Any], since: float) -> None:
        """The condition holds from ``since``: fire when its hold and the
        rule's cooldown are over, now when they already are."""
        deadline = self._deadline(rule, since)
        if deadline <= self._hooks.now():
            self._trigger(rule)
            return
        if rule["phase"] != "pending" or rule["since"] != since:
            rule["phase"] = "pending"
            rule["since"] = since
            self._save_later()
        self._arm_clock(rule, deadline)

    def _instant(self, rule: dict[str, Any]) -> None:
        """A change that fires at once, or not at all inside the cooldown."""
        last = rule.get("last_fired")
        if rule["repeat"] == "every" and last is not None and self._hooks.now() < last + _gap(rule):
            return
        self._trigger(rule)

    def _set(self, rule: dict[str, Any], phase: str) -> None:
        self._cancel_clock(rule["id"])
        if rule["phase"] != phase or rule["since"] is not None:
            rule["phase"] = phase
            rule["since"] = None
            self._save_later()

    def _to_armed(self, rule: dict[str, Any]) -> None:
        self._due.discard(rule["id"])
        self._set(rule, "armed")

    def _set_running(self, rule: dict[str, Any]) -> None:
        self._cancel_clock(rule["id"])
        rule["phase"] = "running"
        rule["since"] = None
        self._save_later()

    def _arm_clock(self, rule: dict[str, Any], when: float) -> None:
        rule_id = rule["id"]
        self._cancel_clock(rule_id)

        async def done() -> None:
            self._clock_done(rule_id)

        self._clocks[rule_id] = self._hooks.schedule(when, done)

    def _cancel_clock(self, rule_id: str) -> None:
        cancel = self._clocks.pop(rule_id, None)
        if cancel is not None:
            cancel()

    @callback
    def _clock_done(self, rule_id: str) -> None:
        self._clocks.pop(rule_id, None)
        rule = self._rules.get(rule_id)
        if rule is None or rule["phase"] == "broken" or self._closed:
            return
        view = self._hooks.state_of(rule["entity_id"])
        kind = rule["kind"]
        if kind == "offline":
            if view is not None and view.state == "unavailable":
                self._trigger(rule)
            elif view is None:
                self._due.add(rule_id)
            else:
                self._to_armed(rule)
            return
        value = self._value(rule, view) if view is not None else None
        if value is None:
            # Ended on no reading: the next real state decides.
            self._due.add(rule_id)
            return
        if kind == "finished":
            params = rule["params"]
            if rule["phase"] == "running":
                if value < params["idle_below"]:
                    self._trigger(rule)
                else:
                    rule["since"] = None
                    self._save_later()
            elif value >= params["run_above"]:
                self._set_running(rule)
            else:
                rule["since"] = None
                self._save_later()
            return
        if self._holds(rule, value):
            self._trigger(rule)
        else:
            self._to_armed(rule)

    # ── firing ────────────────────────────────────────────────────────

    def _trigger(self, rule: dict[str, Any]) -> None:
        """Send the rule's push now, and move it on: an every-time rule to
        ``fired`` (or back to ``armed`` when it has nothing to clear), a
        once-rule out of the list."""
        rule_id = rule["id"]
        key = self._key(rule)
        now = self._hooks.now()
        self._cancel_clock(rule_id)
        self._due.discard(rule_id)
        secrets = self._hooks.secrets()
        targets = route_targets(secrets, rule["owner"], rule["user_id"]) if secrets is not None else []
        after = "armed" if rule["kind"] in INSTANT_KINDS or rule["kind"] == "finished" else "fired"
        if not targets:
            if secrets is not None and not rule["user_id"] and rule["owner"] not in secrets:
                _LOGGER.info("Dropping a Tell me when alert on %s: its device is gone", rule["tile"])
                self._delete(rule)
                self._rebuild()
                self._note({key})
                self._save_later()
                return
            # A person with no paired device right now (their next one gets
            # the rule), or a reload with nothing to route through: no push,
            # and the rule stays. It moves on as after a flood skip, so it
            # never retries in a loop.
            _LOGGER.info("Tell me when could not send the alert for %s: no device to send it to", rule["tile"])
            self._set(rule, after)
            self._hooks.fire_event(self._event(rule, REASON_FAILED))
            return
        if not self._flood_ok(key, now):
            self._skipped[rule_id] = self._skipped.get(rule_id, 0) + 1
            if now - self._flood_logged_at >= FLOOD_LOG_EVERY_S:
                self._flood_logged_at = now
                _LOGGER.warning(
                    "Tell me when skipped a push for %s: over the limit of %s an hour for one person "
                    "or %s for the home",
                    rule["tile"],
                    USER_PER_HOUR,
                    HOME_PER_HOUR,
                )
            self._set(rule, after)
            self._hooks.fire_event(self._event(rule, REASON_SKIPPED_FLOOD))
            return
        self._user_fires.setdefault(key, deque()).append(now)
        self._home_fires.append(now)
        title, body, actions = self._words(rule)
        extra = {
            "wa_alert_id": rule_id,
            "wa_alert_tile": rule["tile"],
            "tag": f"tell_me_{rule_id}",
            "group": f"tell_me_{rule_id}",
            "priority": rule["level"],
        }
        sent = dict(rule)
        rule["last_fired"] = now
        rule["fired_count"] = int(rule.get("fired_count") or 0) + 1
        if rule["repeat"] == "once":
            # Gone before the push is even handed off: a rule that cannot
            # reach anyone must not fire again and again.
            self._delete(rule)
            self._rebuild()
            self._note({key})
            self._save_later()
        else:
            self._set(rule, after)
            self._save_later()
        self._hooks.run(self._deliver(sent, title, body, actions, extra, targets))

    async def _deliver(
        self,
        rule: dict[str, Any],
        title: str,
        body: str,
        actions: list[dict[str, Any]],
        extra: dict[str, Any],
        targets: list[str],
    ) -> None:
        try:
            ok = await self._hooks.push(rule, title, body, rule["level"], actions, extra, targets)
        except Exception:  # noqa: BLE001 (a failed push is logged, never raised)
            _LOGGER.warning("Tell me when could not send the alert for %s", rule["tile"], exc_info=True)
            ok = False
        self._hooks.fire_event(self._event(rule, REASON_FIRED if ok else REASON_FAILED))

    def _words(self, rule: dict[str, Any]) -> tuple[str, str, list[dict[str, Any]]]:
        """The push's title, body and buttons, from the states now."""
        tile = self._snap(rule["tile"]) or {
            "entity_id": rule["tile"],
            "state": None,
            "attributes": {"friendly_name": rule.get("name") or rule["tile"]},
        }
        watched = tile if rule["entity_id"] == rule["tile"] else self._snap(rule["entity_id"])
        action = rule.get("action")
        action_entity = self._snap(action["entity_id"]) if action else None
        words = word_vars(rule, tile, watched, action_entity)
        actions: list[dict[str, Any]] = []
        if action and action_entity and action_entity.get("state") in UNDOES.get(action["key"], ()):
            actions.append(
                {
                    "entity_id": action["entity_id"],
                    "label": self._action_label(rule),
                    "state": FROZEN_STATE[action["key"]],
                }
            )
        if rule["repeat"] == "every":
            actions.append({"alert_stop": rule["id"], "label": STOP_LABEL})
        return fill_words(rule["title"], words), fill_words(rule["body"], words), actions[:MAX_ACTIONS]

    def _flood_ok(self, key: str, now: float) -> bool:
        hour_ago = now - HOUR_S
        mine = self._user_fires.get(key)
        for fires in (mine, self._home_fires):
            while fires and fires[0] <= hour_ago:
                fires.popleft()
        if mine is not None and not mine:
            self._user_fires.pop(key, None)
            mine = None
        return (len(mine) if mine else 0) < USER_PER_HOUR and len(self._home_fires) < HOME_PER_HOUR

    def _event(self, rule: dict[str, Any], reason: str) -> dict[str, Any]:
        return {
            "entity_id": rule["entity_id"],
            "tile": rule["tile"],
            "alert_id": rule["id"],
            "choice": rule["choice"],
            "user_id": rule["user_id"],
            "name": self._name(rule),
            "reason": reason,
        }

    def _on_bus(self, data: dict[str, Any]) -> None:
        entity_id = data.get("entity_id")
        if not isinstance(entity_id, str) or entity_id not in self._bus_entities:
            return
        for rule_id in list(self._by_entity.get(entity_id, ())):
            rule = self._rules.get(rule_id)
            if (
                rule is not None
                and rule["kind"] == "bus_event"
                and rule["phase"] != "broken"
                and rule["params"].get("event_type") == TIMER_FINISHED
            ):
                self._instant(rule)

    # ── the registry ──────────────────────────────────────────────────

    def _on_registry(self, data: dict[str, Any]) -> None:
        action = data.get("action")
        entity_id = data.get("entity_id")
        if not isinstance(entity_id, str):
            return
        if action == "update":
            old = data.get("old_entity_id")
            if isinstance(old, str) and old != entity_id:
                self._rename(old, entity_id)
        elif action == "remove":
            keys: set[str] = set()
            for rule in self._rules.values():
                if rule["phase"] != "broken" and entity_id in (rule["entity_id"], rule["tile"]):
                    self._break(rule, BROKEN_REMOVED)
                    keys.add(self._key(rule))
                elif rule.get("action") and rule["action"]["entity_id"] == entity_id:
                    rule["action"] = None
                    self._save_later()
            if keys:
                self._rebuild()
                self._note(keys)
                self._save_later()
        elif action == "create":
            keys = set()
            for rule in self._rules.values():
                if rule["phase"] == "broken" and entity_id in (rule["entity_id"], rule["tile"]):
                    self._unbreak(rule)
                    keys.add(self._key(rule))
            if keys:
                self._rebuild()
                self._note(keys)
                self._save_later()

    def _rename(self, old: str, new: str) -> None:
        """An entity id was changed: the rules follow it."""
        keys: set[str] = set()
        for rule in self._rules.values():
            touched = False
            if rule["entity_id"] == old:
                rule["entity_id"] = new
                touched = True
            if rule["tile"] == old:
                rule["tile"] = new
                touched = True
            action = rule.get("action")
            if action and action["entity_id"] == old:
                rule["action"] = {**action, "entity_id": new}
                touched = True
            if touched:
                keys.add(self._key(rule))
        if keys:
            self._rebuild()
            self._note(keys)
            self._save_later()

    def _break(self, rule: dict[str, Any], reason: str) -> None:
        self._cancel_clock(rule["id"])
        self._forget_memory(rule["id"])
        rule["phase"] = "broken"
        rule["since"] = None
        rule["broken"] = reason
        rule["broken_at"] = self._hooks.now()

    def _unbreak(self, rule: dict[str, Any]) -> None:
        rule["phase"] = "armed"
        rule["broken"] = None
        rule["broken_at"] = None
        rule["since"] = None
        if self._started:
            view = self._hooks.state_of(rule["entity_id"])
            if view is not None:
                self._settle(rule, view, at_start=True)
            else:
                # Mended by its tile, or created before its state: broken
                # again if the state never comes.
                self._watch_missing(rule["entity_id"], self._hooks.now())

    def _watch_missing(self, entity_id: str, now: float) -> None:
        """Break the rules of an entity that still has no state after the
        grace time."""
        if entity_id in self._missing or self._closed:
            return

        async def check() -> None:
            self._missing.pop(entity_id, None)
            if self._hooks.state_of(entity_id) is not None:
                return
            keys: set[str] = set()
            for rule in self._rules.values():
                if rule["entity_id"] == entity_id and rule["phase"] != "broken":
                    self._break(rule, BROKEN_MISSING)
                    keys.add(self._key(rule))
            if keys:
                self._rebuild()
                self._note(keys)
                self._save_later()

        self._missing[entity_id] = self._hooks.schedule(now + MISSING_GRACE_S, check)

    def _prune_broken(self) -> set[str]:
        """Broken rules go 30 days after they broke."""
        cutoff = self._hooks.now() - BROKEN_KEEP_S
        old = [
            rule
            for rule in self._rules.values()
            if rule["phase"] == "broken" and rule.get("broken_at") is not None and rule["broken_at"] < cutoff
        ]
        keys = {self._key(rule) for rule in old}
        for rule in old:
            self._delete(rule)
        if old:
            self._index()
            self._save_later()
        return keys

    # ── inside ────────────────────────────────────────────────────────

    @staticmethod
    def _key(rule: dict[str, Any]) -> str:
        return user_key(rule["owner"], rule["user_id"])

    @staticmethod
    def _valid_entity(entity_id: Any) -> str:
        if not isinstance(entity_id, str) or "." not in entity_id or len(entity_id) > 255:
            raise TellMeError("invalid", "entity_id is required.")
        return entity_id

    def _new_id(self) -> str:
        while True:
            rule_id = f"tm_{_secrets.token_hex(6)}"
            if rule_id not in self._rules:
                return rule_id

    def _snap(self, entity_id: str) -> dict[str, Any] | None:
        view = self._hooks.state_of(entity_id)
        if view is None:
            return None
        snap: dict[str, Any] = {"entity_id": entity_id, "state": view.state, "attributes": view.attributes}
        if domain_of(entity_id) in TEMPERATURE_DOMAINS:
            unit = self._hooks.temperature_unit()
            if unit:
                snap["unit"] = unit
        return snap

    async def _related(self, entity_id: str, user_id: str | None) -> dict[str, Any]:
        """The siblings this user may read, as snapshots."""
        related: dict[str, Any] = {}
        for what in RELATED_KINDS:
            other = self._hooks.related(entity_id, what)
            if not other or other == entity_id:
                continue
            snap = self._snap(other)
            if snap is not None and await self._hooks.may_read(user_id, other):
                related[what] = snap
        return related

    def _name(self, rule: dict[str, Any]) -> str:
        view = self._hooks.state_of(rule["tile"])
        if view is not None:
            name = friendly_name({"entity_id": rule["tile"], "attributes": view.attributes})
            if name:
                return name
        return rule.get("name") or rule["tile"]

    def _action_label(self, rule: dict[str, Any]) -> str | None:
        action = rule.get("action")
        if not action:
            return None
        spec = (self._table.get("actions") or {}).get(action["key"])
        if not spec:
            return None
        view = self._hooks.state_of(action["entity_id"])
        attributes = view.attributes if view is not None else {}
        return fill_words(
            spec.get("label"),
            {"action_name": friendly_name({"entity_id": action["entity_id"], "attributes": attributes})},
        )

    def _view(self, rule: dict[str, Any], caller: str) -> dict[str, Any]:
        phase = rule["phase"]
        return {
            "id": rule["id"],
            "entity_id": rule["entity_id"],
            "tile": rule["tile"],
            "name": self._name(rule),
            "choice": rule["choice"],
            "label": rule["label"],
            "repeat": rule["repeat"],
            "value": rule.get("value"),
            "unit": rule.get("unit"),
            "action_label": self._action_label(rule),
            "state": "armed" if phase == "running" else phase,
            "created_at": int(rule["created_at"]) if rule.get("created_at") is not None else None,
            "last_fired": int(rule["last_fired"]) if rule.get("last_fired") is not None else None,
            "from": self._hooks.device_name(rule["owner"]),
            "mine": rule["owner"] == caller,
            "broken": rule.get("broken"),
            "skipped": self._skipped.get(rule["id"], 0),
        }

    def _forget_memory(self, rule_id: str) -> None:
        self._cancel_clock(rule_id)
        self._due.discard(rule_id)
        self._last.pop(rule_id, None)

    def _delete(self, rule: dict[str, Any]) -> None:
        rule_id = rule["id"]
        self._forget_memory(rule_id)
        self._skipped.pop(rule_id, None)
        self._rules.pop(rule_id, None)

    def _index(self) -> None:
        by_entity: dict[str, set[str]] = {}
        missing: dict[str, set[str]] = {}
        by_user: dict[str, set[str]] = {}
        bus: set[str] = set()
        for rule_id, rule in self._rules.items():
            by_user.setdefault(self._key(rule), set()).add(rule_id)
            if rule["phase"] == "broken":
                if rule.get("broken") == BROKEN_MISSING:
                    missing.setdefault(rule["entity_id"], set()).add(rule_id)
                continue
            by_entity.setdefault(rule["entity_id"], set()).add(rule_id)
            if rule["kind"] == "bus_event":
                bus.add(rule["entity_id"])
        self._by_entity = by_entity
        self._missing_by_entity = missing
        self._by_user = by_user
        self._bus_entities = bus

    def _rebuild(self) -> None:
        """The indexes, and the one tracker over the watched entities, which
        is made again only when that set changed."""
        self._index()
        if not self._started or self._closed:
            return
        watched = frozenset(self._by_entity) | frozenset(self._missing_by_entity)
        if watched != self._tracked:
            if self._untrack is not None:
                self._untrack()
                self._untrack = None
            if watched:
                self._untrack = self._hooks.track(set(watched), self._on_state)
            self._tracked = watched
        if self._bus_entities and self._unlisten_bus is None:
            self._unlisten_bus = self._hooks.listen(TIMER_FINISHED, self._on_bus)
        elif not self._bus_entities and self._unlisten_bus is not None:
            self._unlisten_bus()
            self._unlisten_bus = None

    def _serialize(self) -> dict[str, Any]:
        return {
            "rules": {rule_id: dict(rule) for rule_id, rule in self._rules.items()},
            "revs": dict(self._revs),
        }

    def _save_later(self) -> None:
        if self._closed:
            return
        self._save_pending = True
        self._store.async_delay_save(self._serialize, SAVE_DELAY_S)

    def _note(self, keys: set[str]) -> None:
        """A change of these people's lists: their revs move and their
        devices hear."""
        for key in keys:
            self._revs[key] = self._revs.get(key, 0) + 1
        for key in sorted(keys):
            for listener in list(self._listeners):
                try:
                    listener(key)
                except Exception:  # noqa: BLE001 (one listener never stops the rest)
                    _LOGGER.exception("A Tell me when listener failed")

    async def _commit(self, keys: set[str]) -> None:
        """An op's change: on disk before the reply, so ``ok`` means saved."""
        keys |= self._prune_broken()
        for key in keys:
            self._revs[key] = self._revs.get(key, 0) + 1
        self._save_pending = False
        await self._store.async_save(self._serialize())
        for key in sorted(keys):
            for listener in list(self._listeners):
                try:
                    listener(key)
                except Exception:  # noqa: BLE001 (one listener never stops the rest)
                    _LOGGER.exception("A Tell me when listener failed")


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
            # A device paired before users were bound, as may_control.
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

    def related(self, entity_id: str, what: str) -> str | None:
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        entities = er.async_get(self._hass)
        entry = entities.async_get(entity_id)
        if entry is None:
            return None
        domain = domain_of(entity_id)
        own_class = self._device_class(entity_id, entry)

        def siblings() -> list[Any]:
            if not entry.device_id:
                return []
            return [
                other
                for other in er.async_entries_for_device(entities, entry.device_id)
                if other.entity_id != entity_id and other.disabled_by is None
            ]

        def first(candidates: list[Any], domain_name: str, classes: tuple[str, ...]) -> str | None:
            found = sorted(
                other.entity_id
                for other in candidates
                if domain_of(other.entity_id) == domain_name
                and self._device_class(other.entity_id, other) in classes
                and self._hass.states.get(other.entity_id) is not None
            )
            return found[0] if found else None

        def only_in_area(domain_name: str, classes: tuple[str, ...]) -> str | None:
            area_id = entry.area_id
            if area_id is None and entry.device_id:
                device = dr.async_get(self._hass).async_get(entry.device_id)
                area_id = device.area_id if device is not None else None
            if area_id is None:
                return None
            devices = dr.async_get(self._hass)
            in_area: dict[str, Any] = {other.entity_id: other for other in er.async_entries_for_area(entities, area_id)}
            for device in dr.async_entries_for_area(devices, area_id):
                for other in er.async_entries_for_device(entities, device.id):
                    if other.area_id in (None, area_id):
                        in_area.setdefault(other.entity_id, other)
            found = [
                other.entity_id
                for other in in_area.values()
                if domain_of(other.entity_id) == domain_name
                and other.disabled_by is None
                and self._device_class(other.entity_id, other) in classes
                and self._hass.states.get(other.entity_id) is not None
            ]
            return found[0] if len(found) == 1 else None

        if what == "battery":
            return first(siblings(), "sensor", ("battery",))
        if what == "power":
            return first(siblings(), "sensor", ("power",)) if domain == "switch" else None
        if what == "valve":
            if domain != "binary_sensor" or own_class != "moisture":
                return None
            return first(siblings(), "valve", ("water", "gas", None)) or only_in_area("valve", ("water",))
        if what == "cover":
            if domain != "binary_sensor" or own_class not in ("garage_door", "door", "window", "opening"):
                return None
            covers = ("garage", "door", "gate")
            found = first(siblings(), "cover", covers)
            if found is None and own_class != "window":
                found = only_in_area("cover", covers)
            return found
        return None

    def _device_class(self, entity_id: str, entry: Any) -> str | None:
        state = self._hass.states.get(entity_id)
        if state is not None and state.attributes.get("device_class"):
            return state.attributes.get("device_class")
        return entry.device_class or entry.original_device_class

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
        self._hass.async_create_task(job, name="wrist_assistant_tell_me_when_push")

    def secrets(self) -> Mapping[str, Any] | None:
        data = self._hass.data.get(DOMAIN)
        store = getattr(data, "widget_secret_store", None)
        return store.all_entries if store is not None else None

    async def push(
        self,
        rule: dict[str, Any],
        title: str,
        body: str,
        level: str,
        actions: list[dict[str, Any]],
        extra: dict[str, Any],
        targets: list[str],
    ) -> bool:
        from homeassistant.exceptions import HomeAssistantError

        from . import _deliver_push, enrich_actions

        # Read at fire time: the relay client may arrive after setup.
        data = self._hass.data.get(DOMAIN)
        if data is None or not targets:
            return False
        entity_rows = enrich_actions(self._hass, [row for row in actions if "entity_id" in row])
        rows = entity_rows + [row for row in actions if "entity_id" not in row]
        try:
            result = await _deliver_push(
                self._hass,
                data,
                title=title,
                message=body,
                enriched_actions=rows or None,
                push_type="alert",
                target_watch_ids=list(targets),
                extra_data={**extra, "priority": level},
            )
        except HomeAssistantError as err:
            _LOGGER.warning("Tell me when could not send the alert for %s: %s", rule.get("tile"), err)
            return False
        return bool(result.get("sent"))

    def fire_event(self, data: dict[str, Any]) -> None:
        self._hass.bus.async_fire(EVENT_ALERT_FIRED, data)
        if data.get("reason") == REASON_FIRED:
            from .logbook_events import log_alert_fired

            try:
                log_alert_fired(self._hass, name=str(data.get("name") or ""), entity_id=data.get("tile"))
            except Exception:  # noqa: BLE001 (a log line must never fail its caller)
                _LOGGER.debug("No logbook entry for a Tell me when alert", exc_info=True)

    def device_name(self, owner: str) -> str | None:
        from homeassistant.helpers import device_registry as dr

        from .device_lookup import paired_device_name

        data = self._hass.data.get(DOMAIN)
        store = getattr(data, "widget_secret_store", None)
        entry = store.get(owner) if store is not None else None
        if entry is None:
            return None
        return paired_device_name(dr.async_get(self._hass), entry, owner)
