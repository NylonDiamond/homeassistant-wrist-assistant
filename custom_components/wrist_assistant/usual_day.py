"""How a sensor goes on a usual day, half hour by half hour.

The signed ``usual_day_get`` ``{entity_id}`` (app repo
``docs/modern_pages_plan_2026-12.md``) answers ``{"days", "slots"}`` in the
sensor's own unit: the last :data:`DAYS` whole days laid over each other. Each
of the 48 slots, from midnight by the clock on the home's wall, is ``[low,
middle, high]``: half of the readings are under the middle, and 8 of 10 are from
low to high. A half hour that fewer than :data:`SLOT_DAYS` days have readings in
is null, since one day is not what is usual. ``days`` is how many days had
readings, and with fewer than :data:`LEAST_DAYS` every slot is null.

Home Assistant writes a reading only when it changed, so one counts until the
next, for :data:`HOLDS` at most: a sensor that fell silent says nothing. That
also makes a sensor that talks each second no louder than one of every five
minutes.

The days end at last midnight, so an answer is good until the next one. It is
made once a day for a sensor and kept in memory, not on disk: it can be about
somebody's health.
"""

from __future__ import annotations

import asyncio
import logging
from bisect import bisect_right
from collections.abc import Callable, Iterable, Sequence
from datetime import date, datetime, timedelta, tzinfo
from typing import Any

from .usual import UsualError, _number, async_readable

_LOGGER = logging.getLogger(__name__)

DAYS = 7
LEAST_DAYS = 4
SLOT_DAYS = 3
SLOTS = 48
# Seconds between two looks at what the sensor said, and how long one reading
# holds when no other comes.
STEP = 300
HOLDS = 1800
_DIGITS = 2
# At most this many sensors are kept.
_MOST_KEPT = 40
_KEPT = "wrist_assistant_usual_days"

# When it was said, in seconds, and the number; None: it said none.
Reading = tuple[float, float | None]


def _midnight(day: date, tz: tzinfo) -> float:
    return datetime(day.year, day.month, day.day, tzinfo=tz).timestamp()


def _share(ordered: Sequence[float], part: float) -> float:
    """The value that ``part`` of these are under, between two when it falls
    between them."""
    at = part * (len(ordered) - 1)
    low = int(at)
    high = min(low + 1, len(ordered) - 1)
    return ordered[low] + (ordered[high] - ordered[low]) * (at - low)


def day_values(readings: Iterable[Reading], day: date, tz: tzinfo) -> dict[int, list[float]]:
    """What the sensor said on one day of the home's clock, by the slot. A day
    of 25 hours has one hour twice, and both are in the same slots."""
    rows = sorted(readings, key=lambda row: row[0])
    times = [at for at, _ in rows]
    start, end = _midnight(day, tz), _midnight(day + timedelta(days=1), tz)
    out: dict[int, list[float]] = {}
    if not any(start <= at < end for at in times):
        # What was said the evening before is no reading of this day.
        return out
    for step in range(round((end - start) / STEP)):
        # The end of the step, so that a reading in it counts.
        look = start + (step + 1) * STEP - 1
        index = bisect_right(times, look) - 1
        if index < 0 or look - times[index] > HOLDS or (value := rows[index][1]) is None:
            continue
        clock = datetime.fromtimestamp(start + step * STEP, tz)
        out.setdefault(clock.hour * 2 + clock.minute // 30, []).append(value)
    return out


def usual_day(days: Iterable[dict[int, list[float]]]) -> dict[str, Any]:
    """``{"days", "slots"}`` from what :func:`day_values` found on each day."""
    kept = [day for day in days if day]
    slots: list[list[float] | None] = [None] * SLOTS
    if len(kept) >= LEAST_DAYS:
        for slot in range(SLOTS):
            said = [day[slot] for day in kept if slot in day]
            if len(said) < SLOT_DAYS:
                continue
            ordered = sorted(value for values in said for value in values)
            slots[slot] = [round(_share(ordered, part), _DIGITS) + 0.0 for part in (0.1, 0.5, 0.9)]
    return {"days": len(kept), "slots": slots}


def make(read: Callable[[float, float], Iterable[Reading]], today: date, tz: tzinfo) -> dict[str, Any]:
    """The answer for the days before ``today``. ``read`` gives the readings
    between two times; it is asked for one day at a time, so that a sensor that
    talks each second does not fill the memory."""
    found = []
    for back in range(DAYS, 0, -1):
        day = today - timedelta(days=back)
        # What was said just before midnight still holds after it.
        found.append(day_values(read(_midnight(day, tz) - HOLDS, _midnight(day + timedelta(days=1), tz)), day, tz))
    return usual_day(found)


# ── on a real Home Assistant ──────────────────────────────────────────


async def async_usual_day(hass: Any, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``usual_day_get`` reply's fields beside ``ok``."""
    from homeassistant.util import dt as dt_util

    await async_readable(hass, entity_id, user_id)
    today, tz = dt_util.now().date(), dt_util.get_default_time_zone()
    kept: dict[str, tuple[Any, asyncio.Task[dict[str, Any]]]] = hass.data.setdefault(_KEPT, {})
    good = (today, str(tz))
    for gone in [one for one, (of, _) in kept.items() if of != good]:
        del kept[gone]
    if entity_id not in kept:
        while len(kept) >= _MOST_KEPT:
            del kept[next(iter(kept))]
        # Two that ask at once wait for the same one.
        kept[entity_id] = (good, hass.async_create_task(_read(hass, entity_id, today, tz), f"usual day of {entity_id}"))
    task = kept[entity_id][1]
    try:
        # One that stops waiting does not stop it for the others.
        made = await asyncio.shield(task)
    except Exception as err:
        if kept.get(entity_id, (None, None))[1] is task:
            del kept[entity_id]
        _LOGGER.warning("Could not read the days of %s: %s", entity_id, err)
        raise UsualError("failed", "the history could not be read") from err
    return {"entity_id": entity_id, **made}


async def _read(hass: Any, entity_id: str, today: date, tz: tzinfo) -> dict[str, Any]:
    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.history import state_changes_during_period
    from homeassistant.util import dt as dt_util

    def read(start: float, end: float) -> list[Reading]:
        rows = state_changes_during_period(
            hass, dt_util.utc_from_timestamp(start), dt_util.utc_from_timestamp(end), entity_id, no_attributes=True,
            # It would come with the time asked for, however old it is.
            include_start_time_state=False,
        )
        return [(row.last_updated.timestamp(), _number(row.state)) for row in rows.get(entity_id) or ()]

    return await get_instance(hass).async_add_executor_job(make, read, today, tz)
