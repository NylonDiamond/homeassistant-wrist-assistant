"""Calendars an app can read by days, and change (app repo
``docs/ipad_hub_plan_2027-01.md``, section 7, capability ``calendar_edit``).

Five signed ops, each with what the person of the device may read or control in
Home Assistant::

    calendar_list {}        calendars: [{id, name, can_add, can_change,
                            can_remove, can_all_after}], time_zone
    events_get              {calendars: [id], from, to} -> events: [{calendar,
                            uid?, recurrence_id?, rrule?, title, start, end,
                            all_day, place?, note?, note_cut?}], failed: [id],
                            time_zone
    event_add               {calendar, title, start, end, all_day, place?,
                            note?, request}
    event_change            {calendar, uid, recurrence_id?, range?, title,
                            start, end, all_day, place?, note?}
    event_remove            {calendar, uid, recurrence_id?, range?}

Days are ``YYYY-MM-DD`` and times ISO with an offset. ``to`` is the day after
the last one asked for, and ``end`` of an all day event the day after its last
one, as Home Assistant has both. A day is a day of the home: it has 23 or 25
hours twice a year, and a device that is in another time zone shows the home's.

``range`` is ``""`` for only this one of an event that repeats, and
``"THISANDFUTURE"`` for it and all after it, where ``can_all_after`` says so
(calendar_series.py). A ``place`` or ``note`` that is not sent stays as it is,
and ``""`` takes it away.

The same ``request`` again within ten minutes adds nothing twice: a device that
did not hear the answer asks again. One that failed may be tried again.

Home Assistant has an action only for adding an event. Changing and removing go
to the calendar itself, as its own calendar page does.
"""

from __future__ import annotations

import asyncio
import logging
import time as clock
from collections.abc import Mapping
from datetime import date, datetime, time
from typing import Any

from .calendar_series import SeriesError, async_split, can_split, is_several

_LOGGER = logging.getLogger(__name__)

# Home Assistant's ``CalendarEntityFeature``.
CAN_ADD, CAN_REMOVE, CAN_CHANGE = 1, 2, 4

MAX_CALENDARS = 12
MAX_DAYS = 62
MAX_EVENTS = 2000
MAX_TITLE = 200
MAX_PLACE = 500
MAX_NOTE = 4000
# A calendar on the internet can hang. The others are shown without it.
READ_SECONDS = 10
WRITE_SECONDS = 20
REQUEST_SECONDS = 600
MAX_REQUESTS = 200

ONLY_THIS, AND_AFTER = "", "THISANDFUTURE"
RANGES = (ONLY_THIS, AND_AFTER)


class CalendarEditError(Exception):
    """A refusal the device reads by its code: ``invalid``, ``not_found``,
    ``not_permitted``, ``not_supported``, ``failed``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


# ── pure ──────────────────────────────────────────────────────────────


def day_of(raw: Any, what: str) -> date:
    """``YYYY-MM-DD`` and nothing else."""
    try:
        if isinstance(raw, str) and len(raw) == 10:
            return date.fromisoformat(raw)
    except ValueError:
        pass
    raise CalendarEditError("invalid", f"{what} must be a day, YYYY-MM-DD")


def moment_of(raw: Any, what: str) -> datetime:
    """A time with an offset: one without says nothing on the day the clock
    changes."""
    try:
        if isinstance(raw, str) and len(raw) > 10:
            found = datetime.fromisoformat(raw)
            if found.tzinfo is not None:
                return found
    except ValueError:
        pass
    raise CalendarEditError("invalid", f"{what} must be a time with an offset")


def _words(raw: Any, what: str, most: int) -> str | None:
    if raw is None:
        return None
    if not isinstance(raw, str):
        raise CalendarEditError("invalid", f"{what} must be text")
    words = raw.strip()
    if len(words) > most:
        raise CalendarEditError("invalid", f"The {what} is too long")
    return words


def event_of(payload: Mapping[str, Any], tz: Any) -> dict[str, Any]:
    """The event of a request with Home Assistant's own names, its times by
    the home's clock."""
    title = _words(payload.get("title"), "title", MAX_TITLE)
    if not title:
        raise CalendarEditError("invalid", "An event needs a title")
    all_day = payload.get("all_day")
    if not isinstance(all_day, bool):
        raise CalendarEditError("invalid", "all_day must be true or false")
    start: date
    end: date
    if all_day:
        start, end = day_of(payload.get("start"), "start"), day_of(payload.get("end"), "end")
    else:
        try:
            start = moment_of(payload.get("start"), "start").astimezone(tz)
            end = moment_of(payload.get("end"), "end").astimezone(tz)
        except OverflowError as err:
            raise CalendarEditError("invalid", "That is not a time") from err
    # Two times of one zone are compared by the clock on the wall, which goes
    # back an hour once a year.
    if (end <= start) if all_day else (end.timestamp() <= start.timestamp()):
        raise CalendarEditError("invalid", "It must end after it starts")
    event: dict[str, Any] = {"dtstart": start, "dtend": end, "summary": title}
    for key, name, most in (("place", "location", MAX_PLACE), ("note", "description", MAX_NOTE)):
        words = _words(payload.get(key), key, most)
        if words is not None:
            event[name] = words
    return event


def _text(raw: Any) -> str | None:
    words = str(raw).strip() if raw is not None else ""
    return words or None


def row_of(calendar: str, event: Any, tz: Any) -> dict[str, Any]:
    """One event as a device reads it."""
    all_day = not isinstance(event.start, datetime)

    def said(moment: date) -> str:
        if not isinstance(moment, datetime):
            return moment.isoformat()
        # One with no zone is by the home's clock.
        held = moment if moment.tzinfo is not None else moment.replace(tzinfo=tz)
        return held.astimezone(tz).isoformat(timespec="seconds")

    row: dict[str, Any] = {
        "calendar": calendar,
        "title": (_text(event.summary) or "")[:MAX_TITLE],
        "start": said(event.start),
        "end": said(event.end),
        "all_day": all_day,
    }
    for key in ("uid", "recurrence_id", "rrule"):
        if (words := _text(getattr(event, key, None))) is not None:
            row[key] = words
    if (place := _text(getattr(event, "location", None))) is not None:
        row["place"] = place[:MAX_PLACE]
    if (note := _text(getattr(event, "description", None))) is not None:
        row["note"] = note[:MAX_NOTE]
        if len(note) > MAX_NOTE:
            # A change that sent it back would lose the rest.
            row["note_cut"] = True
    return row


def _order(row: Mapping[str, Any]) -> tuple[str, bool, float, str]:
    all_day = bool(row["all_day"])
    at = 0.0 if all_day else datetime.fromisoformat(row["start"]).timestamp()
    return row["start"][:10], not all_day, at, row["title"].casefold()


def _ids(raw: Any) -> list[str]:
    if not isinstance(raw, list) or not raw:
        raise CalendarEditError("invalid", "calendars must be a list of calendars")
    ids = list(dict.fromkeys(raw_id for raw_id in raw if isinstance(raw_id, str)))
    if len(ids) > MAX_CALENDARS or any(not one.startswith("calendar.") for one in ids) or not ids:
        raise CalendarEditError("invalid", f"At most {MAX_CALENDARS} calendars at a time")
    return ids


# ── the home ──────────────────────────────────────────────────────────


class CalendarEdit:
    """The calendars of the home, for the person of one device at a time."""

    def __init__(self, hass: Any) -> None:
        self._hass = hass
        # What was asked to be added, until nobody asks again:
        # (user, request) -> (until, task).
        self._asked: dict[tuple[str | None, str], tuple[float, asyncio.Task[None]]] = {}

    async def _user(self, user_id: str | None) -> Any:
        if user_id is None:
            return None
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise CalendarEditError("not_permitted", "You may not see the calendars of this home")
        return user

    @staticmethod
    def _may(user: Any, entity_id: str, control: bool = False) -> bool:
        from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ

        return user is None or bool(user.permissions.check_entity(entity_id, POLICY_CONTROL if control else POLICY_READ))

    def _entity(self, entity_id: str) -> Any:
        component = self._hass.data.get("calendar")
        return component.get_entity(entity_id) if component is not None and hasattr(component, "get_entity") else None

    def _is_away(self, entity_id: str) -> bool:
        state = self._hass.states.get(entity_id)
        return state is None or state.state == "unavailable"

    def _name(self, entity_id: str) -> str:
        state = self._hass.states.get(entity_id)
        return str((state.attributes.get("friendly_name") if state is not None else None) or entity_id)

    def _zone(self) -> Any:
        from homeassistant.util import dt as dt_util

        return dt_util.DEFAULT_TIME_ZONE

    # ── reading ───────────────────────────────────────────────────────

    async def async_list(self, user_id: str | None) -> dict[str, Any]:
        """Every calendar this person may see, and what they can do in it."""
        user = await self._user(user_id)
        rows = []
        for state in self._hass.states.async_all("calendar"):
            entity_id = state.entity_id
            if not self._may(user, entity_id):
                continue
            entity = self._entity(entity_id)
            can = 0
            if entity is not None and state.state != "unavailable" and self._may(user, entity_id, control=True):
                can = int(entity.supported_features or 0)
            rows.append({
                "id": entity_id,
                "name": self._name(entity_id),
                "can_add": bool(can & CAN_ADD),
                "can_change": bool(can & CAN_CHANGE),
                "can_remove": bool(can & CAN_REMOVE),
                "can_all_after": bool(can & CAN_CHANGE and can & CAN_REMOVE) and can_split(entity),
            })
        rows.sort(key=lambda row: (row["name"].casefold(), row["id"]))
        return {"calendars": rows, "time_zone": self._hass.config.time_zone}

    async def async_events(self, payload: Mapping[str, Any], user_id: str | None) -> dict[str, Any]:
        """What is in the calendars on these days. One that does not answer is
        named in ``failed`` and takes nothing from the others."""
        user = await self._user(user_id)
        ids = _ids(payload.get("calendars"))
        first, after = day_of(payload.get("from"), "from"), day_of(payload.get("to"), "to")
        if not 0 < (after - first).days <= MAX_DAYS:
            raise CalendarEditError("invalid", f"Between 1 and {MAX_DAYS} days at a time")
        tz = self._zone()
        start, end = datetime.combine(first, time.min, tz), datetime.combine(after, time.min, tz)

        async def read(entity_id: str) -> list[dict[str, Any]] | None:
            entity = self._entity(entity_id)
            if entity is None or self._is_away(entity_id) or not self._may(user, entity_id):
                return None
            try:
                async with asyncio.timeout(READ_SECONDS):
                    found = await entity.async_get_events(self._hass, start, end)
                return [row_of(entity_id, event, tz) for event in found]
            except Exception as err:  # noqa: BLE001 (a calendar's own error is its own)
                _LOGGER.warning("Could not read %s: %s", entity_id, str(err) or type(err).__name__)
                return None

        answers = await asyncio.gather(*(read(one) for one in ids))
        rows = sorted((row for answer in answers for row in answer or ()), key=_order)
        return {
            "events": rows[:MAX_EVENTS],
            "failed": [one for one, answer in zip(ids, answers, strict=True) if answer is None],
            "time_zone": self._hass.config.time_zone,
        }

    # ── changing ──────────────────────────────────────────────────────

    async def _calendar(self, payload: Mapping[str, Any], user_id: str | None, feature: int, context: Any) -> tuple[str, Any]:
        """The calendar of a request, once this person may do this in it."""
        user = await self._user(user_id)
        entity_id = payload.get("calendar")
        if not isinstance(entity_id, str) or not entity_id.startswith("calendar."):
            raise CalendarEditError("invalid", "calendar must be a calendar")
        if not self._may(user, entity_id):
            # As one that is not there: its name is not told.
            raise CalendarEditError("not_found", "This calendar is not in the home")
        entity = self._entity(entity_id)
        if entity is None:
            raise CalendarEditError("not_found", "This calendar is not in the home")
        name = self._name(entity_id)
        if not self._may(user, entity_id, control=True):
            raise CalendarEditError("not_permitted", f"You may look at {name}, but not change it")
        if not int(entity.supported_features or 0) & feature:
            raise CalendarEditError("not_supported", f"Home Assistant cannot do this in {name}. Use the calendar's own app.")
        if self._is_away(entity_id):
            raise CalendarEditError("failed", f"{name} does not answer right now")
        if context is not None and hasattr(entity, "async_set_context"):
            # So the log says who it was.
            entity.async_set_context(context)
        return name, entity

    @staticmethod
    async def _finish(task: asyncio.Task[None], name: str) -> None:
        """Waits for a calendar to take a change, which goes on when the
        device hangs up or this has waited long enough."""
        try:
            async with asyncio.timeout(WRITE_SECONDS):
                await asyncio.shield(task)
        except TimeoutError as err:
            raise CalendarEditError("failed", f"{name} does not answer. Look at it before you try again.") from err
        except asyncio.CancelledError:
            raise
        except SeriesError as err:
            raise CalendarEditError(err.code, err.message) from err
        except Exception as err:  # noqa: BLE001 (each calendar has its own)
            _LOGGER.warning("%s refused a change: %s", name, str(err) or type(err).__name__)
            raise CalendarEditError("failed", f"{name} did not take it") from err

    def _start(self, work: Any) -> asyncio.Task[None]:
        task = self._hass.async_create_task(work, name="wrist_assistant_calendar_edit")
        # One nobody waits for any more must not complain that it failed.
        task.add_done_callback(lambda done: done.cancelled() or done.exception())
        return task

    async def async_add(self, payload: Mapping[str, Any], user_id: str | None, context: Any = None) -> dict[str, Any]:
        name, entity = await self._calendar(payload, user_id, CAN_ADD, context)
        event = event_of(payload, self._zone())
        request = payload.get("request")
        if not isinstance(request, str) or not 8 <= len(request) <= 100:
            raise CalendarEditError("invalid", "request must name this one event")
        now = clock.monotonic()
        self._asked = {
            key: held for key, held in self._asked.items()
            if held[0] > now and not (held[1].done() and (held[1].cancelled() or held[1].exception() is not None))
        }
        key = (user_id, request)
        held = self._asked.get(key)
        if held is None:
            while len(self._asked) >= MAX_REQUESTS:
                self._asked.pop(next(iter(self._asked)))
            # An empty place or note is none at all in a new event.
            held = (now + REQUEST_SECONDS, self._start(entity.async_create_event(**{k: v for k, v in event.items() if v != ""})))
            self._asked[key] = held
        await self._finish(held[1], name)
        return {}

    @staticmethod
    def _which(payload: Mapping[str, Any]) -> tuple[str, str | None, str | None]:
        """The uid, which one of those that repeat, and whether those after it
        too."""
        uid, one, reach = payload.get("uid"), payload.get("recurrence_id"), payload.get("range", ONLY_THIS)
        if not isinstance(uid, str) or not uid:
            raise CalendarEditError("invalid", "uid must name the event")
        if one is not None and not isinstance(one, str):
            raise CalendarEditError("invalid", "recurrence_id must be text")
        if reach not in RANGES:
            raise CalendarEditError("invalid", 'range must be "" or "THISANDFUTURE"')
        if reach == AND_AFTER and not one:
            raise CalendarEditError("invalid", "Only an event that repeats has others after it")
        return uid, one or None, reach or None

    def _later(self, name: str, entity: Any, which: tuple[str, str | None, str | None], event: dict[str, Any] | None) -> asyncio.Task[None] | None:
        """This one and all after it, for a calendar where nothing is lost by
        it. None when only one is meant."""
        uid, one, reach = which
        if reach != AND_AFTER:
            return None
        if not can_split(entity) or one is None:
            raise CalendarEditError(
                "not_supported", f"In {name} only one of them can be changed or removed at a time. Use the calendar's own app for all of them.")
        return self._start(async_split(self._hass, entity, uid, one, event, self._zone()))

    async def async_change(self, payload: Mapping[str, Any], user_id: str | None, context: Any = None) -> dict[str, Any]:
        name, entity = await self._calendar(payload, user_id, CAN_CHANGE, context)
        uid, one, _ = which = self._which(payload)
        event = event_of(payload, self._zone())
        if one is None and is_several(entity, uid):
            raise CalendarEditError("invalid", "This event repeats: say which one")
        later = self._later(name, entity, which, event)
        await self._finish(later or self._start(entity.async_update_event(uid, event, recurrence_id=one, recurrence_range=None)), name)
        return {}

    async def async_remove(self, payload: Mapping[str, Any], user_id: str | None, context: Any = None) -> dict[str, Any]:
        name, entity = await self._calendar(payload, user_id, CAN_REMOVE, context)
        uid, one, _ = which = self._which(payload)
        later = self._later(name, entity, which, None)
        await self._finish(later or self._start(entity.async_delete_event(uid, recurrence_id=one, recurrence_range=None)), name)
        return {}
