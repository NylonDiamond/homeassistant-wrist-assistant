"""This and all after it, of an event that repeats (calendar_edit.py).

Home Assistant's own Local Calendar can be asked for that, but its library can
lose events: both halves of the series keep one uid, so a second change of the
later half takes the earlier one away, one that was moved by itself goes with
them, and a new length is not taken. So it is worked out here on copies, the
same library says what would be in the calendar then, and only when nothing
else changed is it put in its place, in one step. What cannot be done so is
refused before anything is written.

Only for Local Calendar: of no other is it known what it holds.
"""

from __future__ import annotations

import contextlib
import uuid
from collections import Counter
from collections.abc import Callable, Iterator, Mapping
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

# A day each day for a hundred years.
MAX_SLOTS = 40_000
# How many of one without an end are looked at.
LOOK_AHEAD = 400
DAYS = ("MO", "TU", "WE", "TH", "FR", "SA", "SU")

GONE = "This event is not there any more. Look at the calendar again."
ONLY_TIME = "These cannot all go to another day. Change their time, or change only this one."
TOO_HARD = "This event repeats in a way that cannot be changed from here on. Change only this one, or use Home Assistant's own calendar page."
BY_ITSELF = "This one was changed by itself before. Change only this one, or start from another one."


class SeriesError(Exception):
    """A refusal, in words for a person. Nothing was written."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def can_split(entity: Any) -> bool:
    """Whether this is a Local Calendar with the parts this needs."""
    if getattr(getattr(entity, "platform", None), "platform_name", None) != "local_calendar":
        return False
    events = getattr(getattr(entity, "_calendar", None), "events", None)
    return isinstance(events, list) and callable(getattr(entity, "_async_store", None))


def is_several(entity: Any, uid: str) -> bool:
    """Whether more than one entry has this uid. Changed without saying which
    one, Local Calendar would keep only the last of them."""
    return can_split(entity) and sum(one.uid == uid for one in entity._calendar.events) > 1


# ── times ─────────────────────────────────────────────────────────────


def _name(moment: date) -> str:
    """As the library names one of a series: by the clock on the wall."""
    return moment.strftime("%Y%m%dT%H%M%S" if isinstance(moment, datetime) else "%Y%m%d")


def _named(raw: Any) -> str:
    """The same from a recurrence id, which may say its zone first."""
    return str(raw).rsplit(":", 1)[-1].removesuffix("Z")


def _at(moment: date, tz: Any) -> datetime:
    """By the home's clock, to put them in order."""
    if not isinstance(moment, datetime):
        return datetime.combine(moment, time.min)
    return moment.astimezone(tz).replace(tzinfo=None) if moment.tzinfo is not None else moment


def _until(moment: date) -> str:
    if isinstance(moment, datetime) and moment.tzinfo is not None:
        return moment.astimezone(UTC).strftime("%Y%m%dT%H%M%SZ")
    return _name(moment)


# ── one entry of the calendar ─────────────────────────────────────────


def _copy(item: Any, **update: Any) -> Any:
    return getattr(item, "model_copy", item.copy)(deep=True, update=update)


def _repeats(item: Any) -> bool:
    return bool(item.rrule or item.rdate)


def _rule(item: Any) -> dict[str, str]:
    return dict(part.split("=", 1) for part in item.rrule.as_rrule_str().split(";"))


def _with_rule(item: Any, rule: Mapping[str, str]) -> Any:
    return type(item.rrule).from_rrule(";".join(f"{key}={value}" for key, value in rule.items()))


def _slots(item: Any, **without: Any) -> Iterator[date]:
    """Every time it is on, also those taken out with ``exdate=[]``."""
    for count, slot in enumerate((_copy(item, **without) if without else item).as_rrule() or ()):
        if count >= MAX_SLOTS:
            raise SeriesError("not_supported", TOO_HARD)
        yield slot


def _before(item: Any, cut: datetime, tz: Any) -> Any | None:
    """What is left of a series before a time. None when that is nothing."""
    def early(slots: Iterator[date]) -> list[date]:
        kept = []
        for slot in slots:
            if _at(slot, tz) >= cut:
                break
            kept.append(slot)
        return kept

    if not early(_slots(item)):
        return None
    rule, update = early(_slots(item, rdate=[], exdate=[])) if item.rrule else [], {}
    if item.rrule:
        # The last one that stays, so no clock change can take one more away.
        parts = {key: value for key, value in _rule(item).items() if key not in ("COUNT", "UNTIL")}
        update["rrule"] = _with_rule(item, {**parts, "UNTIL": _until(rule[-1])}) if rule else None
    for key in ("rdate", "exdate"):
        update[key] = [one for one in getattr(item, key) if _at(getattr(one, "start", one), tz) < cut]
    return _copy(item, **update)


def _after(item: Any, start: date, tz: Any, extra: set[str]) -> tuple[list[date], int, bool]:
    """The times of the rule from one on, how many came before it, and whether
    those are all of them. Times that were taken out are among them."""
    past, found, parts = 0, [], _rule(item)
    has_end = "COUNT" in parts or "UNTIL" in parts
    last = max(extra, default="")
    for slot in _slots(item, rdate=[], exdate=[]):
        if _name(slot) < _name(start):
            past += 1
            continue
        if not has_end and len(found) >= LOOK_AHEAD and _name(slot) > last:
            return found, past, False
        found.append(slot)
    return found, past, True


# ── what would be in the calendar ─────────────────────────────────────


def _row(item: Any, start: date, end: date, tz: Any) -> tuple[Any, ...]:
    return item.summary, isinstance(start, datetime), _at(start, tz), _at(end, tz), item.location or None, item.description or None


def _rows(calendar: Any, tz: Any, first: datetime, last: datetime) -> Counter[tuple[Any, ...]]:
    """Each event between two times, as Home Assistant finds them."""
    found: Counter[tuple[Any, ...]] = Counter()
    for event in calendar.timeline_tz(tz):
        if (at := _at(event.start, tz)) > last:
            break
        if at >= first:
            found[_row(event, event.start, event.end, tz)] += 1
    return found


def _calendar_of(items: list[Any], zones: list[Any]) -> Any:
    from ical.calendar import Calendar

    calendar = Calendar()
    calendar.timezones.extend(zones)
    calendar.events.extend(items)
    return calendar


def _read_again(items: list[Any], zones: list[Any]) -> Any:
    """Written and read, as after a restart."""
    from ical.calendar_stream import IcsCalendarStream

    return IcsCalendarStream.calendar_from_ics(IcsCalendarStream.calendar_to_ics(_calendar_of(items, zones)))


# ── the two changes ───────────────────────────────────────────────────


def _find(items: list[Any], name: str) -> tuple[Any, date]:
    """The entry one of them is in, and when it is."""
    alone = [one for one in items if not _repeats(one) and one.recurrence_id and _named(one.recurrence_id) == name]
    if len(alone) == 1:
        return alone[0], alone[0].dtstart
    found = []
    for item in items if not alone else ():
        if not _repeats(item):
            continue
        for slot in _slots(item):
            if _name(slot) >= name:
                if _name(slot) == name:
                    found.append((item, slot))
                break
    if len(found) != 1:
        raise SeriesError("not_found" if not found and not alone else "not_supported", TOO_HARD if found or alone else GONE)
    return found[0]


def removed(items: list[Any], zones: list[Any], name: str, tz: Any) -> list[Any]:
    """The entries of one uid without one of them and all after it, also those
    that were moved by themselves."""
    _, slot = _find(items, name)
    cut = _at(slot, tz)
    left = []
    for item in items:
        if not _repeats(item):
            kept = item if _at(item.dtstart, tz) < cut else None
        else:
            kept = _before(item, cut, tz)
        if kept is not None:
            left.append(kept)
    after = _read_again(left, zones)
    was = _rows(_calendar_of(items, zones), tz, datetime.min, cut - timedelta(microseconds=1))
    if _rows(after, tz, datetime.min, datetime.max) != was:
        raise SeriesError("not_supported", TOO_HARD)
    return list(after.events)


def changed(items: list[Any], zones: list[Any], name: str, event: Mapping[str, Any], tz: Any) -> list[Any]:
    """The entries of one uid with one of them and all after it changed. One
    that was moved by itself stays as it is."""
    item, slot = _find(items, name)
    if not _repeats(item):
        raise SeriesError("not_supported", BY_ITSELF)
    if not item.rrule or item.rdate:
        raise SeriesError("not_supported", TOO_HARD)
    rule = _rule(item)
    if {"BYHOUR", "BYMINUTE", "BYSECOND"} & rule.keys() or rule["FREQ"] not in ("DAILY", "WEEKLY", "MONTHLY", "YEARLY"):
        raise SeriesError("not_supported", TOO_HARD)

    zone = item.dtstart.tzinfo if isinstance(item.dtstart, datetime) else None
    start, end = event["dtstart"], event["dtend"]
    if isinstance(start, datetime):
        # One with no zone is by the home's clock, as Local Calendar keeps it.
        length = timedelta(seconds=end.timestamp() - start.timestamp())
        start, end = (one.astimezone(zone or tz).replace(tzinfo=zone) for one in (start, end))
        if end <= start:
            # Over the hour that comes twice.
            end = start + length
    days = (_day(start) - _day(slot)).days

    def moved(one: date) -> date:
        day = _day(one) + timedelta(days=days)
        return datetime.combine(day, start.timetz()) if isinstance(start, datetime) else day

    if days:
        by = [key for key in rule if key.startswith("BY")]
        if by == ["BYDAY"] and rule["FREQ"] == "WEEKLY" and rule["BYDAY"] == DAYS[slot.weekday()]:
            rule["BYDAY"] = DAYS[start.weekday()]
        elif by:
            raise SeriesError("not_supported", ONLY_TIME)

    alone = {_named(one.recurrence_id): one for one in items if not _repeats(one) and one.recurrence_id}
    out = {_name(one) for one in item.exdate} | alone.keys()
    later, past, is_whole = _after(item, slot, tz, {one for one in out if one >= name})
    if "COUNT" in rule:
        rule["COUNT"] = str(int(rule["COUNT"]) - past)
    elif "UNTIL" in rule:
        rule["UNTIL"] = _until(moved(later[-1]))

    head = _before(item, _at(slot, tz), tz)
    others = [one for one in items if one is not item]
    # A uid of its own: the next change must not find the earlier ones by it.
    uid = item.uid if head is None and not any(map(_repeats, others)) else str(uuid.uuid4())
    now = datetime.now(UTC).replace(microsecond=0)
    update = {
        "uid": uid, "recurrence_id": None, "dtstart": start, "dtend": end, "duration": None, "summary": event["summary"],
        "rrule": _with_rule(item, rule), "exdate": [moved(one) for one in later if _name(one) in out],
        "created": now, "dtstamp": now, "last_modified": now, "sequence": 0,
    }
    for key in ("location", "description"):
        if key in event:
            update[key] = event[key] or None
    tail = _copy(item, **update)

    # Those moved by themselves go with the half they are of.
    names = {_name(one): _name(moved(one)) for one in later}
    others = [
        _copy(one, uid=uid, recurrence_id=type(one.recurrence_id)(names[_named(one.recurrence_id)]))
        if not _repeats(one) and one.recurrence_id and _named(one.recurrence_id) in names else one
        for one in others
    ]
    after = _read_again([*others, *([head] if head is not None else []), tail], zones)

    # As far as both the old and the new ones were counted out.
    ends = _at(later[-1], tz), _at(moved(later[-1]), tz)
    last = max(ends) if is_whole else min(ends)
    want = _rows(_calendar_of(items, zones), tz, datetime.min, last)
    gone: Counter[tuple[Any, ...]] = Counter()
    new: Counter[tuple[Any, ...]] = Counter()
    for one in later:
        if _name(one) in out:
            continue
        if _at(one, tz) <= last:
            gone[_row(item, one, one + item.computed_duration, tz)] += 1
        if _at(to := moved(one), tz) <= last:
            new[_row(tail, to, to + (end - start), tz)] += 1
    if gone - want or _rows(after, tz, datetime.min, last) != want - gone + new:
        raise SeriesError("not_supported", ONLY_TIME if days else TOO_HARD)
    return list(after.events)


def _day(moment: date) -> date:
    return moment.date() if isinstance(moment, datetime) else moment


# ── the calendar itself ───────────────────────────────────────────────


async def async_split(hass: Any, entity: Any, uid: str, recurrence_id: str, event: Mapping[str, Any] | None, tz: Any) -> None:
    """Changes one of a series and all after it to ``event``, or removes them
    for None. The calendar has the old ones or the new ones, never neither."""
    lock = getattr(entity, "_calendar_lock", None)
    async with lock if lock is not None else contextlib.nullcontext():
        calendar = entity._calendar
        events: list[Any] = calendar.events
        old, zones, name = [one for one in events if one.uid == uid], list(calendar.timezones), _named(recurrence_id)
        if not old:
            raise SeriesError("not_found", GONE)
        work: Callable[..., list[Any]] = changed if event is not None else removed
        args = (old, zones, name, event, tz) if event is not None else (old, zones, name, tz)
        # Without the lock of a newer Home Assistant nothing may come between.
        new = await hass.async_add_executor_job(work, *args) if lock is not None else work(*args)
        _swap(events, old, new)
        try:
            await entity._async_store()
        except BaseException:
            _swap(events, new, old)
            with contextlib.suppress(Exception):
                await entity._async_store()
            raise
    await entity.async_update_ha_state(force_refresh=True)


def _swap(events: list[Any], out: list[Any], into: list[Any]) -> None:
    gone = {id(one) for one in out}
    events[:] = [*(one for one in events if id(one) not in gone), *into]
