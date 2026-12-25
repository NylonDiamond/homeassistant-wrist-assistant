"""Where a person or a tracker was over the last hours.

The signed ``places_get`` ``{entity_id, hours}`` (app repo
``docs/many_more_looks_plan_2026-12.md``) answers ``{"places": [[t, latitude,
longitude, accuracy], ...]}``, oldest first, t in seconds since 1970 and the
accuracy in meters (null when the tracker says none). At most
:data:`MAX_HOURS` hours and :data:`MAX_PLACES` places.

Only a user who may read the person now may ask where they were, the same check
as every other ask about them.

A stay at one place is two rows, its first and its last. Of more than
:data:`MAX_PLACES` rows :func:`thin` keeps those that matter most: the turns and
the stops, by how far the way would be off without them.
"""

from __future__ import annotations

import heapq
import logging
import math
from collections.abc import Iterable, Mapping
from datetime import datetime, timedelta
from typing import Any

_LOGGER = logging.getLogger(__name__)

DOMAINS = frozenset({"person", "device_tracker"})
MAX_HOURS = 48
MAX_PLACES = 500
_METERS_A_DEGREE = 111_320.0

type Place = tuple[int, float, float, float | None]


class PlacesError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def _number(raw: Any) -> float | None:
    if isinstance(raw, bool) or not isinstance(raw, int | float) or not math.isfinite(raw):
        return None
    return float(raw)


def valid_hours(raw: Any) -> int:
    value = _number(raw)
    if value is None or not 1 <= value <= MAX_HOURS:
        raise PlacesError("invalid", f"hours must be 1 to {MAX_HOURS}")
    return math.ceil(value)


def place(at: float, attrs: Mapping[str, Any]) -> Place | None:
    """A state's place, None for one that names none."""
    latitude, longitude = _number(attrs.get("latitude")), _number(attrs.get("longitude"))
    if latitude is None or longitude is None or abs(latitude) > 90 or abs(longitude) > 180:
        return None
    accuracy = _number(attrs.get("gps_accuracy"))
    # Home Assistant writes 0 for a tracker that says none.
    return int(at), round(latitude, 6), round(longitude, 6), accuracy if accuracy and accuracy > 0 else None


def stays(places: Iterable[Place]) -> list[Place]:
    """Without the rows inside a stay: a tracker writes a new one with each
    change of its battery."""
    out: list[Place] = []
    for one in places:
        if len(out) > 1 and out[-1][1:3] == out[-2][1:3] == one[1:3]:
            out[-1] = one
        else:
            out.append(one)
    return out


def _worst(points: list[tuple[float, float, float]], first: int, last: int) -> tuple[float, int] | None:
    """The row between two that is furthest from where somebody would be who
    went straight from one to the other, and how far. By time, so somebody
    who stood still there counts as a turn."""
    t0, x0, y0 = points[first]
    t1, x1, y1 = points[last]
    span = t1 - t0
    best: tuple[float, int] | None = None
    for at in range(first + 1, last):
        t, x, y = points[at]
        share = (t - t0) / span if span > 0 else 0.0
        off = (x - x0 - (x1 - x0) * share) ** 2 + (y - y0 - (y1 - y0) * share) ** 2
        if best is None or off > best[0]:
            best = (off, at)
    return best


def thin(places: list[Place], most: int = MAX_PLACES) -> list[Place]:
    """At most ``most`` rows, the first and the last among them."""
    if len(places) <= most:
        return places
    if most < 3:
        return [places[0], places[-1]][:most]
    # Flat enough for the way of two days, in meters.
    narrow = math.cos(math.radians(places[0][1]))
    base = places[0][2]
    points = [
        (float(at), ((longitude - base + 540) % 360 - 180) * narrow * _METERS_A_DEGREE, latitude * _METERS_A_DEGREE)
        for at, latitude, longitude, _ in places
    ]
    kept = {0, len(places) - 1}
    heap: list[tuple[float, int, int, int]] = []

    def look(first: int, last: int) -> None:
        found = _worst(points, first, last)
        if found is not None:
            heapq.heappush(heap, (-found[0], found[1], first, last))

    look(0, len(places) - 1)
    while heap and len(kept) < most:
        _, at, first, last = heapq.heappop(heap)
        kept.add(at)
        look(first, at)
        look(at, last)
    return [places[at] for at in sorted(kept)]


# ── on a real Home Assistant ──────────────────────────────────────────


def _read(hass: Any, entity_id: str, start: datetime, end: datetime) -> list[Place]:
    """In the recorder's own thread, the thinning too."""
    from homeassistant.components.recorder.history import get_significant_states

    # Not only the changes of the state: on the way all of them say away.
    found = get_significant_states(
        hass, start, end, [entity_id], significant_changes_only=False, include_start_time_state=True
    )
    begin = start.timestamp()
    out = []
    for state in found.get(entity_id) or ():
        one = place(max(begin, state.last_updated.timestamp()), state.attributes)
        if one is not None:
            out.append(one)
    return out


async def async_places(hass: Any, entity_id: Any, hours: Any, user_id: str | None) -> dict[str, Any]:
    """The ``places_get`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ
    from homeassistant.util import dt as dt_util

    if not isinstance(entity_id, str) or entity_id.split(".", 1)[0] not in DOMAINS:
        raise PlacesError("invalid", "entity_id must be a person or a device_tracker")
    span = valid_hours(hours)
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise PlacesError("not_permitted", "this user may not read that entity")
    state = hass.states.get(entity_id)
    if state is None:
        raise PlacesError("not_found", "no such entity")
    if "recorder" not in hass.config.components:
        raise PlacesError("no_history", "Home Assistant keeps no history")

    from homeassistant.components.recorder import get_instance

    end = dt_util.utcnow()
    # Where they are now, which the recorder may not have written yet.
    now = place(state.last_updated.timestamp(), state.attributes)

    def work() -> list[Place]:
        found = _read(hass, entity_id, end - timedelta(hours=span), end)
        if now is not None and (not found or now[0] > found[-1][0]):
            found.append(now)
        return thin(stays(found))

    try:
        places = await get_instance(hass).async_add_executor_job(work)
    except Exception as err:  # noqa: BLE001 (a failed read is said, never a crash)
        _LOGGER.warning("Could not read where %s was: %s", entity_id, err)
        raise PlacesError("failed", "Home Assistant could not read its history") from err
    return {"entity_id": entity_id, "places": [list(one) for one in places]}
