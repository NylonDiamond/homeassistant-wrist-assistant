"""What a meter is on a usual day, beside today so far.

The signed ``usual_get`` ``{entity_id}`` (app repo
``docs/many_more_looks_plan_2026-12.md``) answers ``{"today", "by_now", "day",
"days"}`` in the meter's own unit: what it counted since midnight, the mean of
the last 30 days up to this time of the day and for a whole day, and how many
days that is from. With ``days`` 0 the two means are 0 and say nothing.

The days are Home Assistant's own, from the recorder's hourly statistics. A day
with more than :data:`MOST_GONE` hours missing is left out: the meter's first
one, or one the recorder was off. A single hour left out does no harm, since
the next one has what was used in it.

A sensor that is no meter is refused as ``no_meter``.
"""

from __future__ import annotations

import logging
import math
from collections.abc import Iterable, Mapping
from datetime import datetime, timedelta, tzinfo
from functools import partial
from typing import Any

_LOGGER = logging.getLogger(__name__)

DAYS = 30
MOST_GONE = 4
_DIGITS = 4


class UsualError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def _number(raw: Any) -> float | None:
    if raw is None or isinstance(raw, bool):
        return None
    try:
        value = float(raw)
    except (TypeError, ValueError):
        return None
    return value if math.isfinite(value) else None


def _hours_of(day: Any, tz: tzinfo) -> int:
    """23 or 25 when the clock changes."""
    start = datetime(day.year, day.month, day.day, tzinfo=tz)
    after = day + timedelta(days=1)
    return round((datetime(after.year, after.month, after.day, tzinfo=tz).timestamp() - start.timestamp()) / 3600)


def _clock(at: datetime) -> int:
    """Seconds into the day, as the clock on the wall says."""
    return at.hour * 3600 + at.minute * 60 + at.second


def usual(rows: Iterable[tuple[float, float]], now: datetime) -> tuple[float, float, int]:
    """The mean up to this time of day, the mean of a day and how many days,
    from ``(start of an hour, what was used in it)``. ``now`` has the home's
    time zone; its own day is left out."""
    tz = now.tzinfo
    assert tz is not None
    today, until = now.date(), _clock(now)
    days: dict[Any, list[tuple[int, float]]] = {}
    for start, used in rows:
        at = datetime.fromtimestamp(start, tz)
        if at.date() < today:
            days.setdefault(at.date(), []).append((_clock(at), used))
    kept = [hours for day, hours in days.items() if len(hours) >= _hours_of(day, tz) - MOST_GONE]
    if not kept:
        return 0.0, 0.0, 0
    whole = sum(used for hours in kept for _, used in hours)
    # Home Assistant's hours may start at half past.
    by_now = sum(used * min(1.0, max(0.0, (until - at) / 3600)) for hours in kept for at, used in hours)
    return by_now / len(kept), whole / len(kept), len(kept)


# ── on a real Home Assistant ──────────────────────────────────────────


async def async_readable(hass: Any, entity_id: Any, user_id: str | None) -> Any:
    """The state of an entity this user may read, in a home that keeps history;
    :class:`UsualError` for any other."""
    from homeassistant.auth.permissions.const import POLICY_READ

    if not isinstance(entity_id, str) or "." not in entity_id:
        raise UsualError("invalid", "entity_id is required")
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise UsualError("not_permitted", "this user may not read that entity")
    state = hass.states.get(entity_id)
    if state is None:
        raise UsualError("not_found", "no such entity")
    if "recorder" not in hass.config.components:
        raise UsualError("no_history", "Home Assistant keeps no history")
    return state


async def async_usual(hass: Any, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``usual_get`` reply's fields beside ``ok``."""
    from homeassistant.util import dt as dt_util

    state = await async_readable(hass, entity_id, user_id)
    now = dt_util.now()
    midnight = dt_util.start_of_local_day()
    by_now, day, days = usual(await _hours(hass, entity_id, midnight), now)
    today = await _today(hass, entity_id, state, midnight)
    if today is None:
        if not days:
            raise UsualError("no_meter", "this sensor does not add up")
        # Nothing was heard of it yet today.
        today = 0.0
    return {
        "entity_id": entity_id,
        "today": round(today, _DIGITS) + 0.0,
        "by_now": round(by_now, _DIGITS) + 0.0,
        "day": round(day, _DIGITS) + 0.0,
        "days": days,
    }


async def _hours(hass: Any, entity_id: str, midnight: datetime) -> list[tuple[float, float]]:
    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.statistics import statistics_during_period
    from homeassistant.util import dt as dt_util

    from .statistics_series import row_start_ts

    # The home's own days, so one of 25 hours is a day too.
    start = dt_util.start_of_local_day(midnight.date() - timedelta(days=DAYS))
    try:
        found = await get_instance(hass).async_add_executor_job(
            # With no units the numbers come in the unit of the state.
            partial(statistics_during_period, hass, start, midnight, {entity_id}, "hour", None, {"change"})
        )
    except Exception as err:  # noqa: BLE001 (today alone is better than nothing)
        _LOGGER.warning("Could not read the statistics of %s: %s", entity_id, err)
        return []
    out = []
    for row in found.get(entity_id) or ():
        at, used = row_start_ts(row), _number(row.get("change"))
        if at is not None and used is not None:
            out.append((at, used))
    return out


def _adds_up(attrs: Mapping[str, Any]) -> bool:
    kind = attrs.get("state_class")
    return kind in ("total", "total_increasing") or kind is None and attrs.get("device_class") in ("energy", "gas", "water")


async def _today(hass: Any, entity_id: str, state: Any, midnight: datetime) -> float | None:
    """Since midnight: from the statistics, which know when a meter began
    again, else from its states. None for a sensor that does not add up."""
    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.history import state_changes_during_period
    from homeassistant.components.recorder.statistics import statistic_during_period
    from homeassistant.util import dt as dt_util

    from .live_watts import energy_increase

    if not _adds_up(state.attributes):
        return None
    recorder, end = get_instance(hass), dt_util.utcnow()
    counted: float | None = None
    try:
        if state.attributes.get("state_class") is not None:
            found = await recorder.async_add_executor_job(
                partial(
                    statistic_during_period, hass, start_time=midnight, end_time=end, statistic_id=entity_id,
                    types={"change"}, units=None,
                )
            )
            counted = _number((found or {}).get("change"))
    except Exception as err:  # noqa: BLE001 (the states below may still answer)
        _LOGGER.debug("No statistics for %s: %s", entity_id, err)
    if counted is not None:
        return counted
    try:
        rows = await recorder.async_add_executor_job(
            partial(state_changes_during_period, hass, midnight, end, entity_id, no_attributes=True)
        )
    except Exception as err:  # noqa: BLE001 (nothing is known then)
        _LOGGER.debug("No history for %s: %s", entity_id, err)
        return None
    readings = [value for row in rows.get(entity_id) or () if (value := _number(row.state)) is not None]
    if (now := _number(state.state)) is not None:
        readings.append(now)
    return energy_increase(readings)
