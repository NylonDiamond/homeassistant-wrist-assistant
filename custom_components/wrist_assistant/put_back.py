"""Put it back: the last change taken back, and a room remembered.

App repo ``docs/magic_plan_2027-01.md``, section 4, capability ``put_back``.

**What is noted.** Every change a HouseLit device makes is a service call here,
in the context its signed op made (``_OpContext.new_context``). Home Assistant
says each call on its bus just before it runs it, so one listener
(:meth:`PutBack.async_call_service`) sees them all: a tile, a widget, a
notification's button, the Room page, Leaving, Lock Up, Hush, a scene, a
routine. It notes how the things are before the call and never holds it up: it
reads states in memory, and whatever goes wrong in it is logged and dropped.

Only what the op itself calls is noted, never what an entity calls to do it: a
lock made of a switch calls that switch in the same context, and the switch put
back by itself would open the door with no question. An op's calls are the first
of a context and the first of each task an op starts, which are all named
``wrist_assistant_...`` (:meth:`PutBack._is_direct`).

Changes are kept in memory, per person, the last ``KEEP`` for ``KEEP_S``. Calls
within ``JOIN_S`` of each other from one device are one change, and so are all
calls of one op: a slider goes back to before its first. A group is one thing,
noted as its members. Of a scene the things it sets are noted. What a script or
an automation does is not; a change nothing takes back (a script, a button, the
next song) is kept as a blank, so an older change never shows as the last one.

**What is put back.** Only values the change moved (``put_back_values.py``), and
only while the thing still is as the change left it. What somebody or something
else moved since is left alone and counted in ``skipped``. What the change left
is learned from the states that follow in its context, or from the device itself
for a moment after it (``_WINDOW_S``), until it is where the call wanted it. Putting back is not a change of its own,
so the next Put Back takes the change before it.

**Opening.** A call that unlocks or opens further runs only for an id in
``confirmed``, for a change and for a room. Else it goes in ``ask``. So does any
other thing that opens one by itself or through an automation (:class:`_Doors`).
A shade is no door. A lock that wants a code Home Assistant does not keep goes in ``code``:
its own control asks for it. An alarm is never touched.

Ops, all signed, answering ``{"ok": true, ...}`` or a refusal:

- ``put_back_get {}``: ``{"last": {"id", "at", "things": [{"entity_id", "name",
  "domain", "from", "to"}]} | null}``. ``from`` is how it was, in words.
- ``put_back_do {"id", "confirmed"?}``: ``{"changed", "ask": [{"entity_id",
  "name", "kind"}], "skipped", "code": [{"entity_id", "name"}], "failed":
  [name]}``. What is asked about stays noted, for a second call.
- ``room_remember {"area_id"}``, ``room_remembered {"area_id"?}``,
  ``room_put_back {"area_id", "confirmed"?}``, ``room_forget {"area_id"}``: one
  saved look per room and person, on disk until forgotten. The first two and the
  last answer ``{"rooms": [{"area_id", "name", "at", "count", "things"?}]}``,
  ``things`` (with ``area_id``) what differs now, ``from`` how it was
  remembered. Putting a room back is a change of its own: Put Back takes it back.
"""

from __future__ import annotations

import asyncio
import logging
import secrets
import time
import weakref
from collections import OrderedDict
from collections.abc import Callable, Iterable, Iterator, Mapping
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass, field
from types import SimpleNamespace
from typing import Any

from .house import HouseError
from .put_back_values import (
    DOMAINS,
    Values,
    calls_back,
    changes_nothing,
    differs,
    domain_of,
    door_kind,
    goal_of,
    has_reached,
    kind_of,
    main_of,
    members_of,
    opens,
    values_of,
    wanted_of,
    words_of,
)

_LOGGER = logging.getLogger(__name__)

STORE_KEY = "wrist_assistant.remembered_rooms"
STORE_VERSION = 1

KEEP = 10
KEEP_S = 30 * 60
JOIN_S = 2.0
MAX_CONTEXTS = 500
MAX_THINGS = 200
MAX_ROOMS = 60
MAX_CONFIRMED = 100
# How long a thing that said nothing yet may still be about to change, and how
# long Put Back waits for it.
PENDING_S = 3.0
SETTLE_S = 2.0
# How long it waits for its calls before it answers; they run on. With the
# wait above it stays under the 10 s the apps give an op.
CALL_TIMEOUT_S = 6.0
# How long after a call what the device says by itself is still that call.
_WINDOW_S = {"cover": 90.0, "lock": 30.0, "climate": 30.0}
_WINDOW_ELSE_S = 10.0
# Once a thing moved, how long it may still come to rest by itself. A cover goes
# on for longer, and a lock has only two ends.
REST_S = 4.0
# The value that says it all: when somebody moved it, the rest is theirs too.
_MAIN = frozenset({"on", "open", "locked", "mode"})


@dataclass
class Part:
    """One entity of a change: how it was, and how the change left it."""

    entity_id: str
    before: Values
    change: Change
    after: Values | None = None
    asked_at: float = 0.0
    # Where the call takes its main value, and whether it got there.
    goal: Any = None
    reached: bool = False
    # The other values the call asked for, and whether the thing said them.
    wanted: Values = field(default_factory=dict)
    settled: bool = False
    # When it first moved, and how long the call lets it take.
    moved_at: float | None = None
    takes: float = 0.0
    # A call named it itself, not only a scene that holds it.
    called: bool = False

    @property
    def window(self) -> float:
        return _WINDOW_S.get(domain_of(self.entity_id), _WINDOW_ELSE_S) + self.takes

    def ask(self, domain: str, service: str, data: Mapping[str, Any], now: Values, at: float) -> None:
        """A call is about to change it, from ``now``."""
        self.asked_at = at
        self.called = True
        self.goal = goal_of(domain, service, data, now)
        self.wanted = wanted_of(domain, service, data)
        self.reached = self.settled = False
        self.moved_at = None
        takes = data.get("transition")
        self.takes = float(takes) if isinstance(takes, (int, float)) and 0 <= takes <= 600 else 0.0

    def is_left(self, values: Values, at: float) -> bool:
        """Whether a state that is not this change's own takes it elsewhere: off
        what the call asked for once it was there, or, when the call named no
        value, off where it came to rest."""
        if self.after is None or not differs(self.after, values):
            return False
        if self.settled:
            return not has_reached(self.wanted, values)
        if domain_of(self.entity_id) in ("cover", "lock") or self.moved_at is None:
            return False
        return at - self.moved_at > REST_S + self.takes


class _CannotTellError(Exception):
    """A call names things by a room, a device or a label that cannot be read."""


@dataclass
class Thing:
    """What a call named: an entity, or a group with its members."""

    entity_id: str
    before: Values | None
    parts: list[str]


@dataclass
class Change:
    id: str
    device: str
    at: float
    last: float
    contexts: set[str] = field(default_factory=set)
    things: dict[str, Thing] = field(default_factory=dict)
    parts: dict[str, Part] = field(default_factory=dict)


@dataclass
class _Op:
    """A signed op that runs, whose calls make contexts of their own."""

    person: str
    device: str
    # Stands for the contexts its calls make: they are one change.
    id: str = field(default_factory=lambda: secrets.token_hex(6))
    is_open: bool = True


_RUNNING: ContextVar[_Op | None] = ContextVar("wrist_assistant_put_back_op", default=None)


def _remember(held: OrderedDict[str, Any], key: str, value: Any) -> None:
    held[key] = value
    while len(held) > MAX_CONTEXTS:
        held.popitem(last=False)


def _referenced(hass: Any, data: dict[str, Any]) -> Any:
    """Home Assistant's own answer to what a call's targets are."""
    try:
        from homeassistant.helpers import target

        selection = getattr(target, "TargetSelection", None) or target.TargetSelectorData
        read = target.async_extract_referenced_entity_ids
    except (ImportError, AttributeError):
        # Before 2025.7. It reads a call's ``data`` and nothing else of it.
        from homeassistant.helpers import service

        return service.async_extract_referenced_entity_ids(hass, SimpleNamespace(data=data))
    return read(hass, selection(data))


def person_of(user_id: str | None, device_id: str) -> str:
    """Whose change it is. A device paired before users were bound is its own."""
    return user_id or f"device:{device_id}"


@contextmanager
def device_op(user_id: str | None, device_id: str) -> Iterator[None]:
    """Notes the calls made inside as this device's. For an op whose calls do
    not run in the context :meth:`PutBack.note_context` knows. What it schedules
    for later is not noted: the mark is closed when the op ends."""
    op = _Op(person_of(user_id, device_id), device_id)
    token = _RUNNING.set(op)
    try:
        yield
    finally:
        op.is_open = False
        _RUNNING.reset(token)


class PutBack:
    """The changes of each person, and the rooms they had remembered."""

    def __init__(self, hass: Any, now: Callable[[], float] = time.time) -> None:
        self._hass = hass
        self._now = now
        # context id -> (person, device).
        self._contexts: OrderedDict[str, tuple[str, str]] = OrderedDict()
        # Contexts that made a call, and the ops' tasks that did.
        self._called: OrderedDict[str, None] = OrderedDict()
        self._tasks: weakref.WeakSet[Any] = weakref.WeakSet()
        # Contexts of something said to Assist -> the first domain it changed.
        self._said: OrderedDict[str, str | None] = OrderedDict()
        # Contexts of a script, and of Put Back itself: not noted.
        self._quiet: OrderedDict[str, None] = OrderedDict()
        self._changes: dict[str, list[Change]] = {}
        # entity id -> the newest part of it, while it still learns.
        self._follows: dict[str, Part] = {}
        self._lock = asyncio.Lock()
        self._store: Any = None
        self._rooms: dict[str, dict[str, dict[str, Any]]] | None = None

    # ── noting ────────────────────────────────────────────────────────

    def note_context(self, context_id: str, user_id: str | None, device_id: str) -> None:
        """A device's op runs in this context."""
        _remember(self._contexts, context_id, (person_of(user_id, device_id), device_id))

    def keep_quiet(self, context_id: str) -> None:
        """Nothing in this context is noted."""
        _remember(self._quiet, context_id, None)

    def async_call_service(self, event: Any) -> None:
        """A service is about to be called. Never raises."""
        try:
            context = event.context
            who = self._contexts.get(context.id)
            together = context.id
            if who is None:
                op = _RUNNING.get()
                if op is None or not op.is_open:
                    return
                who, together = (op.person, op.device), op.id
            if context.id in self._quiet:
                return
            data = event.data
            domain, service = data["domain"], data["service"]
            direct = self._is_direct(context.id, domain)
            self._note(who, (together, context.id), domain, service, data.get("service_data") or {}, direct)
        except Exception:
            _LOGGER.debug("Could not note a change", exc_info=True)

    def _is_direct(self, context_id: str, domain: str) -> bool:
        """Whether the op made this call itself."""
        task = asyncio.current_task()
        fresh = task is not None and task not in self._tasks and task.get_name().startswith("wrist_assistant_")
        if task is not None:
            self._tasks.add(task)
        first = context_id not in self._called
        _remember(self._called, context_id, None)
        if domain == "conversation":
            # What Assist understood follows, a call for each thing. Only of one
            # kind, so what a thing calls by itself is not taken for one.
            _remember(self._said, context_id, None)
            return True
        if context_id in self._said:
            held = self._said[context_id] = self._said[context_id] or domain
            return held == domain
        return first or fresh

    def async_state_changed(self, event: Any) -> None:
        """Learns how a change left its things. Never raises."""
        try:
            part = self._follows.get(event.data.get("entity_id"))
            if part is not None:
                self._learn(part, event.data.get("new_state"), event.context)
        except Exception:
            _LOGGER.debug("Could not follow a change", exc_info=True)

    def _learn(self, part: Part, state: Any, context: Any) -> None:
        is_ours = context.id in part.change.contexts
        by_other = not is_ours and (context.user_id is not None or context.parent_id is not None)
        if by_other or not is_ours and self._now() - part.asked_at > part.window:
            del self._follows[part.entity_id]
            return
        values = None if state is None else values_of(part.entity_id, state.state, state.attributes)
        if values is None:
            return
        main = main_of(values)
        if part.goal is not None and part.reached and main != part.goal:
            # It got there and then left: a hand at the device.
            del self._follows[part.entity_id]
            return
        if not is_ours and part.is_left(values, self._now()):
            del self._follows[part.entity_id]
            return
        part.reached = part.reached or main == part.goal
        part.settled = part.settled or has_reached(part.wanted, values)
        if part.moved_at is None and differs(part.before, values):
            part.moved_at = self._now()
        part.after = values

    def _values(self, entity_id: str) -> Values | None:
        state = self._hass.states.get(entity_id)
        return None if state is None else values_of(entity_id, state.state, state.attributes)

    def _attributes(self, entity_id: str) -> Mapping[str, Any] | None:
        state = self._hass.states.get(entity_id)
        return None if state is None else state.attributes

    def _change(self, who: tuple[str, str], ids: tuple[str, str], *, blank: bool = False) -> Change:
        """The change this call is part of: the one of its context, else the
        last one when this device made it a moment ago, else a new one."""
        person, device = who
        now = self._now()
        held = self._changes.setdefault(person, [])
        self._prune(person)
        found = next((one for one in reversed(held) if ids[0] in one.contexts), None)
        if found is None and held:
            last = held[-1]
            if last.device == device and now - last.last <= JOIN_S and not (blank and last.things):
                found = last
        if found is None:
            found = Change(secrets.token_hex(6), device, now, now)
            held.append(found)
            for old in held[:-KEEP]:
                self._drop(person, old)
        found.last = now
        found.contexts.update(ids)
        return found

    def _prune(self, person: str) -> None:
        now = self._now()
        for one in [one for one in self._changes.get(person, ()) if now - one.last > KEEP_S]:
            self._drop(person, one)

    def _drop(self, person: str, change: Change) -> None:
        held = self._changes.get(person, [])
        if change in held:
            held.remove(change)
        for part in change.parts.values():
            if self._follows.get(part.entity_id) is part:
                del self._follows[part.entity_id]

    def _note(self, who: tuple[str, str], ids: tuple[str, str], domain: str, service: str, data: Mapping[str, Any], direct: bool) -> None:
        kind = kind_of(domain, service)
        if kind is None:
            return
        if not direct:
            self._note_inside(ids, domain, service, data)
            return
        if kind in ("run", "blank"):
            self._change(who, ids, blank=True)
            if kind == "run":
                self.keep_quiet(ids[1])
            return
        try:
            self._note_direct(who, ids, kind, domain, service, data)
        except _CannotTellError:
            # It changes something: an older change is not the last one.
            self._change(who, ids, blank=True)

    def _note_direct(
        self, who: tuple[str, str], ids: tuple[str, str], kind: str, domain: str, service: str, data: Mapping[str, Any]
    ) -> None:
        targets = [] if kind == "any" else self._targets(domain, data)
        if kind == "stop":
            # It stands still where it is: that is how the change left it.
            for one in targets:
                for each in members_of(one, self._attributes):
                    if (part := self._follows.get(each)) is not None:
                        part.change.contexts.update(ids)
                        part.goal = None
                        part.wanted = {}
                        part.settled = False
            return
        if kind == "scene":
            held = data.get("entities")
            things = list(held) if service == "apply" and isinstance(held, Mapping) else [
                one for scene in targets for one in ((self._attributes(scene) or {}).get("entity_id") or ())
            ]
            things = [one for one in things if isinstance(one, str) and domain_of(one) in DOMAINS]
            change = self._change(who, ids, blank=not things)
            for one in things[:MAX_THINGS]:
                self._note_thing(change, one)
            return
        if kind == "any":
            things = [one for one in self._any_targets(data) if domain_of(one) in DOMAINS]
            change = self._change(who, ids, blank=not things)
            for one in things[:MAX_THINGS]:
                self._note_thing(change, one, domain_of(one), service, data)
            return
        # Lock on a locked lock is no change.
        todo = []
        for one in targets[:MAX_THINGS]:
            was = self._values(one)
            goal = None if was is None else goal_of(domain, service, data, was)
            if was is None or not changes_nothing(service, data, goal, was) or self._is_group(one):
                todo.append(one)
        if not todo:
            return
        change = self._change(who, ids)
        for one in todo:
            self._note_thing(change, one, domain, service, data)

    def _note_inside(self, ids: tuple[str, str], domain: str, service: str, data: Mapping[str, Any]) -> None:
        """What a noted thing calls: a group its lamps, a scene its things. It
        says where those go; nothing new is noted."""
        try:
            targets = self._targets(domain, data)
        except _CannotTellError:
            return
        for one in targets:
            part = self._follows.get(one)
            if part is not None and ids[0] in part.change.contexts:
                part.ask(domain, service, data, self._values(one) or part.before, self._now())

    def _is_group(self, entity_id: str) -> bool:
        return members_of(entity_id, self._attributes) != [entity_id]

    def _note_thing(
        self, change: Change, entity_id: str, domain: str | None = None, service: str = "", data: Mapping[str, Any] | None = None
    ) -> None:
        now = self._now()
        inside = members_of(entity_id, self._attributes)
        ids: list[str] = []
        fresh = False
        for one in inside[:MAX_THINGS]:
            part = change.parts.get(one)
            if part is None:
                if len(change.parts) >= MAX_THINGS or (was := self._values(one)) is None:
                    continue
                part = change.parts[one] = Part(one, was, change)
                fresh = True
            ids.append(one)
            part.asked_at = now
            if domain is not None:
                part.ask(domain, service, data or {}, self._values(one) or part.before, now)
                if inside != [entity_id] and service == "toggle":
                    # A group turns all its members one way, off when any is on.
                    part.goal = None
            # From now on it learns for this change, no more for an older one.
            self._follows[one] = part
        # The lamps a group asks by itself are not things of their own.
        if fresh and ids and entity_id not in change.things:
            change.things[entity_id] = Thing(entity_id, self._values(entity_id), ids)

    def _any_targets(self, data: Mapping[str, Any]) -> list[str]:
        """The things of any kind a call names, a mixed group as what is in it."""
        held = data.get("entity_id")
        todo = [one.strip() for one in held.split(",")] if isinstance(held, str) else list(held or ())
        todo += self._wide_targets(data)
        out: dict[str, None] = {}
        seen: set[str] = set()
        while todo:
            one = todo.pop(0)
            if not isinstance(one, str) or one in seen:
                continue
            seen.add(one)
            if domain_of(one) == "group":
                todo += list((self._attributes(one) or {}).get("entity_id") or ())
            else:
                out[one] = None
        return list(out)

    def _targets(self, domain: str, data: Mapping[str, Any]) -> list[str]:
        """The things of ``domain`` a call names."""
        held = data.get("entity_id")
        ids = [one.strip() for one in held.split(",")] if isinstance(held, str) else (
            [one for one in held if isinstance(one, str)] if isinstance(held, (list, tuple, set)) else []
        )
        if "all" in ids:
            ids = [state.entity_id for state in self._hass.states.async_all(domain)]
        ids += self._wide_targets(data)
        return [one for one in dict.fromkeys(ids) if domain_of(one) == domain]

    def _wide_targets(self, data: Mapping[str, Any]) -> list[str]:
        """The things of the rooms, devices and labels a call names."""
        if not any(data.get(key) for key in ("area_id", "device_id", "label_id", "floor_id")):
            return []
        try:
            found = _referenced(self._hass, dict(data))
            return sorted(found.referenced | found.indirectly_referenced)
        except Exception as err:
            _LOGGER.debug("Could not tell what a call is for", exc_info=True)
            raise _CannotTellError from err

    # ── the last change ───────────────────────────────────────────────

    def _state_of_part(self, part: Part) -> tuple[str, set[str]]:
        """``ours`` with the values to put back, ``pending``, ``same`` or
        ``touched``."""
        now = self._values(part.entity_id)
        if now is None:
            return "touched", set()
        if part.after is None:
            if differs(part.before, now):
                return "touched", set()
            waits = part.called and self._now() - part.asked_at < PENDING_S and self._follows.get(part.entity_id) is part
            return ("pending" if waits else "same"), set()
        keys = differs(part.before, part.after)
        if not differs(part.before, now):
            return "same", set()
        moved = differs(part.after, now)
        # A heating somebody set to cool is theirs, and so is a light this
        # change turned on and somebody dimmed since.
        if moved & _MAIN:
            return "touched", set()
        if not differs(part.before, now) & keys:
            return "same", set()
        if moved & keys or moved and _MAIN & keys:
            return "touched", set()
        if not calls_back(part.entity_id, part.before, keys, now, self._attributes(part.entity_id) or {}):
            return "touched", set()
        return "ours", keys

    def _name(self, entity_id: str) -> str:
        try:
            from homeassistant.helpers import device_registry as dr
            from homeassistant.helpers import entity_registry as er

            from .device_lookup import full_entity_name

            entry = er.async_get(self._hass).async_get(entity_id)
            if entry is not None and (full := full_entity_name(dr.async_get(self._hass), entry, self._hass.states)):
                return full
        except Exception:
            _LOGGER.debug("No registry name for %s", entity_id, exc_info=True)
        name = (self._attributes(entity_id) or {}).get("friendly_name")
        return name if isinstance(name, str) and name.strip() else entity_id

    def _row(self, entity_id: str, was: Values | None, now: Values | None, keys: set[str]) -> dict[str, Any]:
        return {
            "entity_id": entity_id,
            "name": self._name(entity_id),
            "domain": domain_of(entity_id),
            "from": words_of(entity_id, was, keys),
            "to": words_of(entity_id, now, keys),
        }

    async def async_get(self, user_id: str | None, device_id: str) -> dict[str, Any]:
        """The reply of ``put_back_get`` beside ``ok``."""
        may = await self._may_control(user_id)
        person = person_of(user_id, device_id)
        self._prune(person)
        for change in reversed(self._changes.get(person, [])):
            if not change.parts:
                break
            rows = []
            touched = False
            for thing in change.things.values():
                keys: set[str] = set()
                back = False
                for one in thing.parts:
                    part = change.parts.get(one)
                    if part is None or not may(one):
                        continue
                    state, moved = self._state_of_part(part)
                    touched = touched or state == "touched"
                    if state in ("ours", "pending"):
                        back = True
                        keys |= moved
                if back:
                    now = self._values(thing.entity_id)
                    if len(thing.parts) > 1 and thing.before is not None and now is not None:
                        keys = differs(thing.before, now) or keys
                    rows.append(self._row(thing.entity_id, thing.before, now, keys))
            if rows:
                return {"last": {"id": change.id, "at": change.at, "things": rows}}
            if touched:
                break
            # It changed nothing in the end, or was taken back by hand.
        return {"last": None}

    async def async_do(
        self,
        change_id: Any,
        confirmed: Any,
        user_id: str | None,
        device_id: str,
        context: Any,
        may_start: Callable[[str], bool] = lambda _: True,
        asks: Callable[[str], bool] = lambda _: False,
    ) -> dict[str, Any]:
        """Runs ``put_back_do``."""
        yes = _confirmed(confirmed)
        if not isinstance(change_id, str):
            raise HouseError("invalid", "id is required")
        self.keep_quiet(context.id)
        may = await self._may_control(user_id)
        person = person_of(user_id, device_id)
        async with self._lock:
            self._prune(person)
            change = next((one for one in self._changes.get(person, ()) if one.id == change_id), None)
            if change is None or not change.parts:
                raise HouseError("no_undo", "there is nothing to put back")
            await self._wait_pending(change)
            jobs: dict[str, tuple[Values, set[str]]] = {}
            left_alone: set[str] = set()
            for one, part in list(change.parts.items()):
                state, keys = self._state_of_part(part)
                if state == "ours":
                    jobs[one] = (part.before, keys)
                    continue
                if state == "touched":
                    left_alone.add(one)
                del change.parts[one]
            result = await self._restore(jobs, yes, may, may_start, context, asks)
            for one in result.finished:
                change.parts.pop(one, None)
            things = list(change.things.values())
            if not change.parts:
                self._drop(person, change)

        def count(ids: set[str]) -> int:
            return sum(1 for thing in things if ids & set(thing.parts))

        return {**result.reply(), "changed": count(result.changed), "skipped": count(left_alone | result.refused)}

    async def _wait_pending(self, change: Change) -> None:
        for _ in range(int(SETTLE_S / 0.1)):
            if not any(self._state_of_part(part)[0] == "pending" for part in change.parts.values()):
                return
            await asyncio.sleep(0.1)

    # ── putting back ──────────────────────────────────────────────────

    async def _may_control(self, user_id: str | None) -> Callable[[str], bool]:
        return await self._may(user_id, "POLICY_CONTROL")

    async def _may(self, user_id: str | None, policy: str) -> Callable[[str], bool]:
        from homeassistant.auth.permissions import const as policies

        if user_id is None:
            return lambda _: True
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise HouseError("not_permitted", "no such user")
        kind = getattr(policies, policy)
        return lambda one: bool(user.permissions.check_entity(one, kind))

    def _class_of(self, entity_id: str) -> Any:
        held = (self._attributes(entity_id) or {}).get("device_class")
        try:
            from homeassistant.helpers import entity_registry as er

            entry = er.async_get(self._hass).async_get(entity_id)
            if entry is not None:
                held = entry.device_class or held or entry.original_device_class
        except Exception:
            _LOGGER.debug("No registry entry for %s", entity_id, exc_info=True)
        return held

    def _asks_as(self, entity_id: str, was: Values, now: Values, calls: list[Any], doors: _Doors, asks: Callable[[str], bool]) -> str | None:
        """The kind of door these calls would open, or None."""
        domain = domain_of(entity_id)
        kind = door_kind(entity_id, self._class_of(entity_id)) if domain in ("lock", "cover") else None
        if kind is not None:
            # Back to locked or closed is at once.
            return kind if opens(calls, now) else None
        try:
            return "door" if asks(entity_id) or doors.moves_one(entity_id) else None
        except Exception:
            _LOGGER.debug("Could not tell whether %s opens", entity_id, exc_info=True)
            return "door"

    def _wants_code(self, entity_id: str) -> bool:
        """Whether a lock takes a code that Home Assistant does not keep."""
        if domain_of(entity_id) != "lock" or not (self._attributes(entity_id) or {}).get("code_format"):
            return False
        try:
            from homeassistant.helpers import entity_registry as er

            entry = er.async_get(self._hass).async_get(entity_id)
            return not (entry is not None and (entry.options.get("lock") or {}).get("default_code"))
        except Exception:
            return True

    async def _restore(
        self,
        jobs: Mapping[str, tuple[Values, set[str]]],
        confirmed: set[str],
        may: Callable[[str], bool],
        may_start: Callable[[str], bool],
        context: Any,
        asks: Callable[[str], bool] = lambda _: False,
    ) -> _Result:
        result = _Result()
        todo: dict[str, list[Any]] = {}
        doors = _Doors(self._hass)
        for one, (was, keys) in jobs.items():
            now = self._values(one)
            # A sauna starts with a slide on its own tile, never from here.
            starts = domain_of(one) == "switch" and was.get("on") and "on" in keys
            if now is None or not may(one) or starts and not may_start(one):
                result.refused.add(one)
                result.finished.add(one)
                continue
            calls = calls_back(one, was, keys, now, self._attributes(one) or {})
            if not calls:
                result.refused.add(one)
                result.finished.add(one)
                continue
            if self._wants_code(one):
                result.code.append({"entity_id": one, "name": self._name(one)})
                result.finished.add(one)
                continue
            kind = self._asks_as(one, was, now, calls, doors, asks)
            if kind is not None and one not in confirmed:
                result.ask.append({"entity_id": one, "name": self._name(one), "kind": kind})
                continue
            todo[one] = calls
        if not todo:
            return result

        async def run(one: str, calls: list[Any]) -> bool:
            worked = False
            for domain, service, data in calls:
                try:
                    await self._hass.services.async_call(domain, service, data, blocking=True, context=context)
                    worked = True
                except Exception:  # one thing that fails never stops the rest
                    _LOGGER.debug("Put Back %s.%s failed for %s", domain, service, one, exc_info=True)
            return worked

        # Tasks Home Assistant keeps: a slow one runs on after the answer.
        tasks = {
            one: self._hass.async_create_task(run(one, calls), name=f"wrist_assistant_put_back_{one}")
            for one, calls in todo.items()
        }
        _done, pending = await asyncio.wait(tasks.values(), timeout=CALL_TIMEOUT_S)
        for one, task in tasks.items():
            if task in pending or task.result():
                result.changed.add(one)
                result.finished.add(one)
            else:
                result.failed.append(self._name(one))
        return result

    # ── a device or a person goes ─────────────────────────────────────

    async def drop_device(self, device_id: str) -> None:
        """A device was removed: what it kept as a person of its own goes. A
        user's rooms stay, for their other devices."""
        await self._drop_person(person_of(None, device_id))

    async def drop_user(self, user_id: str) -> None:
        """A Home Assistant user was removed: their changes and rooms go."""
        await self._drop_person(user_id)

    async def _drop_person(self, person: str) -> None:
        for change in list(self._changes.get(person, ())):
            self._drop(person, change)
        self._changes.pop(person, None)
        for context_id in [key for key, who in self._contexts.items() if who[0] == person]:
            del self._contexts[context_id]
        async with self._lock:
            if (await self._load()).pop(person, None) is not None:
                await self._save()

    # ── remember this room ────────────────────────────────────────────

    async def _load(self) -> dict[str, dict[str, dict[str, Any]]]:
        if self._rooms is None:
            from homeassistant.helpers.storage import Store

            self._store = Store(self._hass, STORE_VERSION, STORE_KEY)
            held = await self._store.async_load()
            people = held.get("people") if isinstance(held, dict) else None
            self._rooms = {
                person: {
                    area: dict(room) for area, room in rooms.items()
                    if isinstance(room, dict) and isinstance(room.get("things"), dict)
                }
                for person, rooms in (people if isinstance(people, dict) else {}).items()
                if isinstance(rooms, dict)
            }
        return self._rooms

    async def _save(self) -> None:
        await self._store.async_save({"people": self._rooms})

    def _area(self, area_id: Any) -> Any:
        from homeassistant.helpers import area_registry as ar

        if not isinstance(area_id, str) or not area_id:
            raise HouseError("invalid", "area_id is required")
        area = ar.async_get(self._hass).async_get_area(area_id)
        if area is None:
            raise HouseError("not_found", "no such room")
        return area

    def _room_things(self, area_id: str, may: Callable[[str], bool]) -> dict[str, Values]:
        """Each thing of the room as it is now, a group as its members."""
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        from .device_lookup import effective_area_id

        devices = dr.async_get(self._hass)
        out: dict[str, Values] = {}
        for item in er.async_get(self._hass).entities.values():
            if domain_of(item.entity_id) not in DOMAINS or item.disabled_by is not None or item.entity_category is not None:
                continue
            # A group hides its lamps: those stay, as on the Room page. A hidden
            # switch is what a lock or a door is made of, and that one counts.
            hidden = getattr(item.hidden_by, "value", item.hidden_by)
            if hidden == "user" or hidden is not None and domain_of(item.entity_id) != "light":
                continue
            area = item.area_id or (
                effective_area_id(devices, devices.async_get(item.device_id)) if item.device_id else None
            )
            if area != area_id:
                continue
            for one in members_of(item.entity_id, self._attributes):
                if one in out or not may(one) or (values := self._values(one)) is None:
                    continue
                if domain_of(one) == "media_player":
                    # Its volume only: a room put back starts no music or TV.
                    values = {key: value for key, value in values.items() if key != "on"}
                if values:
                    out[one] = values
        return dict(list(out.items())[:MAX_THINGS])

    def _room_differs(self, things: Mapping[str, Any]) -> dict[str, tuple[Values, set[str]]]:
        out: dict[str, tuple[Values, set[str]]] = {}
        for one, was in things.items():
            if isinstance(was, dict) and (now := self._values(one)) is not None and (keys := differs(was, now)):
                out[one] = (was, keys)
        return out

    def _rooms_reply(self, rooms: Mapping[str, dict[str, Any]], area_id: str | None, may: Callable[[str], bool]) -> dict[str, Any]:
        from homeassistant.helpers import area_registry as ar

        areas = ar.async_get(self._hass)
        out = []
        for key, room in rooms.items():
            if area_id is not None and key != area_id or (area := areas.async_get_area(key)) is None:
                continue
            row: dict[str, Any] = {"area_id": key, "name": area.name, "at": room.get("at"), "count": len(room["things"])}
            if area_id is not None:
                row["things"] = [
                    self._row(one, was, self._values(one), keys)
                    for one, (was, keys) in self._room_differs(room["things"]).items()
                    if may(one)
                ]
                row["things"].sort(key=lambda one: (one["domain"] != "light", one["name"].casefold(), one["entity_id"]))
            out.append(row)
        return {"rooms": sorted(out, key=lambda row: row["name"].casefold())}

    async def async_remember(self, area_id: Any, user_id: str | None, device_id: str) -> dict[str, Any]:
        """Runs ``room_remember``."""
        area = self._area(area_id)
        may = await self._may_control(user_id)
        things = self._room_things(area.id, may)
        if not things:
            raise HouseError("not_found", "nothing in this room can be put back")
        async with self._lock:
            rooms = (await self._load()).setdefault(person_of(user_id, device_id), {})
            rooms.pop(area.id, None)
            rooms[area.id] = {"at": self._now(), "things": things}
            while len(rooms) > MAX_ROOMS:
                rooms.pop(next(iter(rooms)))
            await self._save()
        return self._rooms_reply(rooms, area.id, may)

    async def async_remembered(self, area_id: Any, user_id: str | None, device_id: str) -> dict[str, Any]:
        """Runs ``room_remembered``."""
        if area_id is not None and not isinstance(area_id, str):
            raise HouseError("invalid", "area_id must be an area id")
        may = await self._may_control(user_id)
        return self._rooms_reply((await self._load()).get(person_of(user_id, device_id), {}), area_id, may)

    async def async_forget(self, area_id: Any, user_id: str | None, device_id: str) -> dict[str, Any]:
        """Runs ``room_forget``."""
        if not isinstance(area_id, str):
            raise HouseError("invalid", "area_id is required")
        may = await self._may_control(user_id)
        async with self._lock:
            rooms = (await self._load()).get(person_of(user_id, device_id), {})
            if rooms.pop(area_id, None) is not None:
                await self._save()
        return self._rooms_reply(rooms, None, may)

    async def async_room_put_back(
        self,
        area_id: Any,
        confirmed: Any,
        user_id: str | None,
        device_id: str,
        context: Any,
        may_start: Callable[[str], bool] = lambda _: True,
    ) -> dict[str, Any]:
        """Runs ``room_put_back``. Its calls are noted like any other."""
        yes = _confirmed(confirmed)
        may = await self._may_control(user_id)
        rooms = (await self._load()).get(person_of(user_id, device_id), {})
        room = rooms.get(area_id) if isinstance(area_id, str) else None
        if room is None:
            raise HouseError("not_found", "this room is not remembered")
        async with self._lock:
            result = await self._restore(self._room_differs(room["things"]), yes, may, may_start, context)
        return {**result.reply(), "changed": len(result.changed), "skipped": len(result.refused)}


class _Doors:
    """Whether a thing that is no door opens one: a switch made from a template,
    an input boolean or a light an automation waits for. Read with the strict
    rules of a locked iPad (``pad_doors.py``), once for all things put back."""

    def __init__(self, hass: Any) -> None:
        self._hass = hass
        self._home: Any = None
        self._groups: dict[str, list[str]] = {}

    def moves_one(self, entity_id: str) -> bool:
        from .pad_doors import is_door
        from .unattended import SWITCHES, home_of, sets_off

        if self._home is None:
            home = home_of(self._hass, for_guests=True)
            for state in self._hass.states.async_all():
                for one in home.members_of(state.entity_id):
                    self._groups.setdefault(one, []).append(state.entity_id)
            self._home = home
        domain = domain_of(entity_id)
        if sets_off(self._home, entity_id) if domain == "cover" else is_door(self._home, entity_id):
            return True
        if domain in SWITCHES and self._is_beside_a_door(entity_id):
            return True
        # A lamp put back moves its group, which an automation may wait for.
        todo, seen = [entity_id], {entity_id}
        while todo:
            for group in self._groups.get(todo.pop(), ()):
                if group in seen or domain_of(group) not in DOMAINS | {"group"}:
                    continue
                seen.add(group)
                todo.append(group)
                if sets_off(self._home, group):
                    return True
        return False

    def _is_beside_a_door(self, entity_id: str) -> bool:
        """Whether the device of a switch has a lock or a door too."""
        from homeassistant.helpers import entity_registry as er

        registry = er.async_get(self._hass)
        entry = registry.async_get(entity_id)
        if entry is None or not entry.device_id:
            return False
        return any(
            domain_of(one.entity_id) in ("lock", "cover") and door_kind(one.entity_id, self._home.class_of(one.entity_id))
            for one in er.async_entries_for_device(registry, entry.device_id)
        )


@dataclass
class _Result:
    ask: list[dict[str, Any]] = field(default_factory=list)
    code: list[dict[str, Any]] = field(default_factory=list)
    failed: list[str] = field(default_factory=list)
    changed: set[str] = field(default_factory=set)
    # Not permitted, gone, or it has no way back.
    refused: set[str] = field(default_factory=set)
    # Nothing more to do for these.
    finished: set[str] = field(default_factory=set)

    def reply(self) -> dict[str, Any]:
        return {"ask": self.ask, "code": self.code, "failed": self.failed}


def _confirmed(raw: Any) -> set[str]:
    if raw is None:
        return set()
    if not isinstance(raw, list) or len(raw) > MAX_CONFIRMED or not all(isinstance(one, str) for one in raw):
        raise HouseError("invalid", "confirmed must be a list of entity ids")
    return set(raw)
