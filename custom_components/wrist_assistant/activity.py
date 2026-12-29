"""Activity: who or what changed a device, in plain words.

The app's Activity tab (app repo ``docs/activity_tab_plan_2026-12.md``). A
device asks with the signed ``activity_get`` (``{entity_id}``) and gets the
entity's changes of the last 24 hours, newest first, each with its cause:

``{"t": epoch, "state": "on"}`` or ``{"t", "message": "triggered by ..."}``
plus ``"by": {"kind", "name"?, "entity_id"?, "via"?}``, where ``kind`` is

- ``automation`` or ``script``: the one that did it (``entity_id``, ``name``),
- ``person``: a Home Assistant user, named by their person when one has the
  user. ``via`` is ``iphone``, ``ipad`` or ``watch`` when the change came
  from a HouseLit device of this home, and ``android`` or ``wearos`` for the
  Android apps (``device_platform.py``; the Apple apps read an unknown
  ``via`` as none),
- ``timer``: a HouseLit Timer ended,
- ``entity``: another entity's change set it off (a group, a linked switch),
- ``integration``: something outside, such as HomeKit or Alexa (``name``),
- ``service``: an action with no user (``name`` is ``domain.service``),
- ``device``: no cause known, so the device itself or a hand at it. A lock's
  ``changed_by`` names it on the newest row (``name``).

The reply's ``automations`` gives each automation in the rows its name,
whether it is on, and ``paused_until`` while a Timer pauses it
(``timed_actions.py``, ``end`` ``on``).

The rows come from Home Assistant's own logbook (the ``EventProcessor`` its
``logbook/get_events`` command runs), so the causes are the ones the logbook
shows. Which HouseLit device made a change is known only here: every signed
op's context is noted (:class:`ActivityContexts`), and a state change in one
of those contexts marks the entity. The marks are kept in memory for a day,
so after a restart an earlier change still names the person, without the
device.

:func:`build_rows` is pure and tested without Home Assistant.
"""

from __future__ import annotations

import logging
import math
import time
from collections import OrderedDict, deque
from collections.abc import Callable, Iterable, Mapping
from typing import Any

_LOGGER = logging.getLogger(__name__)

# How far back the tab reads, and how many rows at most.
ACTIVITY_HOURS = 24
MAX_ROWS = 50
# The contexts and marks kept, and for how long.
CONTEXT_KEEP_SECONDS = (ACTIVITY_HOURS + 2) * 3600
MAX_CONTEXTS = 4000
MAX_MARKS_PER_ENTITY = 60
# How far a logbook time may sit from a mark's time and still be its change.
MARK_SLACK_SECONDS = 2.0

SOURCE_TIMER = "timer"

KIND_AUTOMATION = "automation"
KIND_SCRIPT = "script"
KIND_PERSON = "person"
KIND_TIMER = "timer"
KIND_ENTITY = "entity"
KIND_INTEGRATION = "integration"
KIND_SERVICE = "service"
KIND_DEVICE = "device"

VIA_IPHONE = "iphone"
VIA_IPAD = "ipad"
VIA_WATCH = "watch"
VIA_ANDROID = "android"
VIA_WEAROS = "wearos"


def device_via_of(entry: Any) -> str:
    """The ``via`` of a paired device's secret store entry: ``iphone``,
    ``ipad`` or ``android`` for a phone, ``watch`` or ``wearos`` for a watch. A platform
    that does not fit the kind reads as the Apple one, as
    ``device_platform.resolve_platform`` reads it."""
    kind = getattr(entry, "device_kind", None)
    platform = getattr(entry, "platform", None)
    if kind == "iphone":
        if platform == "android":
            return VIA_ANDROID
        # An app from before the iPad names no device for a word it does not
        # know, which is better than the wrong one.
        return VIA_IPAD if getattr(entry, "form", None) == "ipad" else VIA_IPHONE
    return VIA_WEAROS if platform == "wearos" else VIA_WATCH


_EVENT_CALL_SERVICE = "call_service"
_RUN_DOMAINS = {"automation": KIND_AUTOMATION, "script": KIND_SCRIPT}


class ActivityError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class ActivityContexts:
    """Which HouseLit device (or Timer) each recent context came from, and
    the entity changes those contexts made."""

    def __init__(self, now: Callable[[], float] = time.time) -> None:
        self._now = now
        # context id -> (source, noted at). A source is a device id or
        # SOURCE_TIMER.
        self._contexts: OrderedDict[str, tuple[str, float]] = OrderedDict()
        # entity id -> (changed at, source), oldest first.
        self._marks: dict[str, deque[tuple[float, str]]] = {}

    def note_context(self, context_id: str, source: str) -> None:
        """A device's op (or a Timer) runs in this context."""
        if not context_id or not source:
            return
        self._contexts[context_id] = (source, self._now())
        self._contexts.move_to_end(context_id)
        self._prune()

    def source_of(self, context_id: str | None) -> str | None:
        """The device id or ``SOURCE_TIMER`` a context was noted for."""
        found = self._contexts.get(context_id) if context_id is not None else None
        return None if found is None else found[0]

    def knows(self, context_id: str | None) -> bool:
        return context_id is not None and context_id in self._contexts

    def note_change(self, context_id: str | None, entity_id: str, when: float) -> None:
        """An entity changed in a context; marks it when the context is ours."""
        if context_id is None:
            return
        found = self._contexts.get(context_id)
        if found is None:
            return
        marks = self._marks.setdefault(entity_id, deque(maxlen=MAX_MARKS_PER_ENTITY))
        marks.append((when, found[0]))

    def source_at(self, entity_id: str, when: float) -> str | None:
        """The source of the entity's change at ``when``, if one is marked."""
        marks = self._marks.get(entity_id)
        if not marks:
            return None
        best: tuple[float, str] | None = None
        for at, source in marks:
            gap = abs(at - when)
            if gap <= MARK_SLACK_SECONDS and (best is None or gap < best[0]):
                best = (gap, source)
        return None if best is None else best[1]

    def _prune(self) -> None:
        cutoff = self._now() - CONTEXT_KEEP_SECONDS
        while self._contexts:
            _first, (_source, at) = next(iter(self._contexts.items()))
            if at >= cutoff and len(self._contexts) <= MAX_CONTEXTS:
                break
            self._contexts.popitem(last=False)
        for entity_id in list(self._marks):
            marks = self._marks[entity_id]
            while marks and marks[0][0] < cutoff:
                marks.popleft()
            if not marks:
                del self._marks[entity_id]


def is_by_hand(context: Any, source: str | None) -> bool:
    """Whether a person, an automation or a script made the change of this
    context, for a paused ad blocker (timed_actions.py). ``source`` is what was
    noted for it (:meth:`ActivityContexts.source_of`): a paired device, which may
    be bound to no user, or the timers themselves. What an integration reads from
    its device comes in a context with nobody in it."""
    if source is not None:
        return source != SOURCE_TIMER
    return getattr(context, "user_id", None) is not None or getattr(context, "parent_id", None) is not None


def _when(raw: Any) -> float | None:
    if isinstance(raw, bool):
        return None
    if isinstance(raw, (int, float)):
        return float(raw) if math.isfinite(raw) else None
    if isinstance(raw, str):
        from datetime import datetime

        try:
            return datetime.fromisoformat(raw).timestamp()
        except ValueError:
            return None
    return None


def _text(raw: Any) -> str | None:
    if isinstance(raw, str) and raw.strip():
        return raw.strip()
    return None


def describe_cause(
    entry: Mapping[str, Any],
    *,
    entity_id: str,
    when: float,
    source_at: Callable[[str, float], str | None],
    device_via: Callable[[str], str | None],
    person_name: Callable[[str], tuple[str, bool] | None],
) -> dict[str, Any]:
    """The ``by`` of one logbook entry.

    ``person_name(user_id)`` gives ``(name, is_system)`` or None for a user
    that is gone; ``device_via(device_id)`` gives ``iphone``, ``ipad``,
    ``watch``, ``android`` or ``wearos`` (:func:`device_via_of`), or None for a device
    this home does not know.
    """
    context_domain = entry.get("context_domain")
    context_entity = _text(entry.get("context_entity_id"))
    context_entity_name = _text(entry.get("context_entity_id_name")) or _text(entry.get("context_name"))
    context_event = entry.get("context_event_type")

    # An automation or a script: the logbook links the change to its run.
    run_kind = None
    if context_entity is not None and context_event != _EVENT_CALL_SERVICE:
        run_kind = _RUN_DOMAINS.get(context_entity.split(".", 1)[0])
    if run_kind is not None and context_entity is not None:
        by: dict[str, Any] = {"kind": run_kind, "entity_id": context_entity}
        if context_entity_name:
            by["name"] = context_entity_name
        return by

    # A HouseLit device or Timer of this home.
    source = source_at(entity_id, when)
    if source == SOURCE_TIMER:
        return {"kind": KIND_TIMER}
    user_id = _text(entry.get("context_user_id"))
    if source is not None or user_id is not None:
        by = {"kind": KIND_PERSON}
        named = person_name(user_id) if user_id is not None else None
        if named is not None:
            name, is_system = named
            if is_system:
                return {"kind": KIND_INTEGRATION, "name": name}
            by["name"] = name
        if source is not None:
            via = device_via(source)
            if via is not None:
                by["via"] = via
        return by

    # Another entity's change set this one off.
    if context_entity is not None and context_entity != entity_id:
        by = {"kind": KIND_ENTITY, "entity_id": context_entity}
        if context_entity_name:
            by["name"] = context_entity_name
        return by

    if context_event == _EVENT_CALL_SERVICE:
        domain = _text(context_domain)
        service = _text(entry.get("context_service"))
        by = {"kind": KIND_SERVICE}
        if domain and service:
            by["name"] = f"{domain}.{service}"
        return by

    if isinstance(context_event, str) and context_event:
        by = {"kind": KIND_INTEGRATION}
        name = context_entity_name or _text(context_domain)
        if name:
            by["name"] = name
        return by

    return {"kind": KIND_DEVICE}


def build_rows(
    entries: Iterable[Mapping[str, Any]],
    *,
    entity_id: str,
    source_at: Callable[[str, float], str | None],
    device_via: Callable[[str], str | None],
    person_name: Callable[[str], tuple[str, bool] | None],
    changed_by: str | None = None,
    limit: int = MAX_ROWS,
) -> list[dict[str, Any]]:
    """The tab's rows from the logbook's entries for one entity, newest
    first. A lock's ``changed_by`` names the newest row whose cause is not
    known otherwise."""
    rows: list[dict[str, Any]] = []
    for entry in entries:
        if entry.get("entity_id") not in (None, entity_id):
            continue
        when = _when(entry.get("when"))
        if when is None:
            continue
        row: dict[str, Any] = {"t": round(when, 3)}
        state = entry.get("state")
        message = _text(entry.get("message"))
        if isinstance(state, str) and state:
            row["state"] = state
        elif message is not None:
            row["message"] = message
        else:
            continue
        row["by"] = describe_cause(
            entry,
            entity_id=entity_id,
            when=when,
            source_at=source_at,
            device_via=device_via,
            person_name=person_name,
        )
        rows.append(row)
    rows.sort(key=lambda r: r["t"], reverse=True)
    rows = rows[:limit]
    if changed_by and rows and rows[0]["by"].get("kind") == KIND_DEVICE and "state" in rows[0]:
        rows[0]["by"] = {"kind": KIND_DEVICE, "name": changed_by}
    return rows


def automations_in(rows: Iterable[Mapping[str, Any]]) -> list[str]:
    """The automations the rows name, first seen first."""
    seen: list[str] = []
    for row in rows:
        by = row.get("by") or {}
        target = by.get("entity_id")
        if by.get("kind") == KIND_AUTOMATION and isinstance(target, str) and target not in seen:
            seen.append(target)
    return seen


# ── on a real Home Assistant ──────────────────────────────────────────


async def async_activity(
    hass: Any,
    domain_data: Any,
    entity_id: Any,
    user_id: str | None,
) -> dict[str, Any]:
    """The ``activity_get`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    if not isinstance(entity_id, str) or "." not in entity_id:
        raise ActivityError("invalid", "entity_id is required")
    state = hass.states.get(entity_id)
    if state is None:
        raise ActivityError("not_found", "no such entity")
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise ActivityError("not_permitted", "this user may not read that entity")
    if "logbook" not in hass.config.components:
        raise ActivityError("no_logbook", "Turn on the Logbook in Home Assistant to see activity.")

    entries = await _async_logbook(hass, entity_id)
    contexts: ActivityContexts | None = getattr(domain_data, "activity_contexts", None)
    secrets = getattr(domain_data, "widget_secret_store", None)
    people = await _async_people(hass)

    def source_at(target: str, when: float) -> str | None:
        return contexts.source_at(target, when) if contexts is not None else None

    def device_via(device_id: str) -> str | None:
        entry = secrets.get(device_id) if secrets is not None else None
        if entry is None:
            return None
        return device_via_of(entry)

    changed_by = None
    if entity_id.startswith("lock."):
        changed_by = _text(state.attributes.get("changed_by"))

    rows = build_rows(
        entries,
        entity_id=entity_id,
        source_at=source_at,
        device_via=device_via,
        person_name=people.get,
        changed_by=changed_by,
    )
    timers = getattr(domain_data, "timed_actions", None)
    automations: dict[str, Any] = {}
    for automation_id in automations_in(rows):
        found = hass.states.get(automation_id)
        info: dict[str, Any] = {"on": found is not None and found.state == "on"}
        if found is not None and (name := _text(found.attributes.get("friendly_name"))):
            info["name"] = name
        timer = timers.get(automation_id) if timers is not None else None
        if timer is not None:
            info["paused_until"] = round(timer.ends_at)
        automations[automation_id] = info
    return {"entity_id": entity_id, "rows": rows, "automations": automations}


async def _async_logbook(hass: Any, entity_id: str) -> list[dict[str, Any]]:
    """The logbook's entries for one entity over the last day."""
    from datetime import timedelta

    from homeassistant.components.logbook.helpers import async_determine_event_types
    from homeassistant.components.logbook.processor import EventProcessor
    from homeassistant.components.recorder import get_instance
    from homeassistant.util import dt as dt_util

    end = dt_util.utcnow()
    start = end - timedelta(hours=ACTIVITY_HOURS)
    try:
        event_types = async_determine_event_types(hass, [entity_id], None)
        processor = EventProcessor(
            hass,
            event_types,
            [entity_id],
            None,
            None,
            timestamp=True,
            include_entity_name=True,
        )
        return await get_instance(hass).async_add_executor_job(processor.get_events, start, end)
    except Exception as err:  # noqa: BLE001 (the logbook's inner API may move)
        _LOGGER.warning("Could not read the logbook for %s: %s", entity_id, err)
        raise ActivityError("failed", "Home Assistant could not read the logbook.") from err


async def _async_people(hass: Any) -> dict[str, tuple[str, bool]]:
    """Each user id with the name to show: their person's, else their own."""
    names: dict[str, tuple[str, bool]] = {}
    for user in await hass.auth.async_get_users():
        name = _text(getattr(user, "name", None))
        if name:
            names[user.id] = (name, bool(getattr(user, "system_generated", False)))
    for person in hass.states.async_all("person"):
        user_id = person.attributes.get("user_id")
        name = _text(person.attributes.get("friendly_name"))
        if isinstance(user_id, str) and name:
            names[user_id] = (name, False)
    return names
