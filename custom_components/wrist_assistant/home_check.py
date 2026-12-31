"""Home Check: what in the house needs a look.

The app's Home Check tile and sheet (app repo
``docs/home_check_plan_2026-12.md``, capability ``home_check``). Nothing
rides the delta: a device asks with the signed ``home_check_get`` when the
tile appears and every 5 minutes while it shows, and every 3 s while the
sheet shows a job. Every op answers the check:

- ``batteries``: low batteries, soonest first: ``key`` (the entity id),
  ``entity_id``, ``name``, ``area``, ``level`` (null for a binary battery
  sensor) and ``days_left`` (null when not known).
- ``offline``: devices offline long enough to count, newest first, each with
  ``key`` (``device:<id>``), ``device_id``, ``name``, ``area`` and ``since``.
- ``offline_waiting``: how many just went offline and do not count yet.
- ``offline_gone``: devices offline for over a week, rows as ``offline``.
- ``updates``: every update that is on, and one that finished and waits for
  a restart (``needs_restart``).
- ``backup``: Home Assistant's backup manager as it is now.
- ``hidden``: this person's hidden rows: ``key``, ``name`` and ``how``.
- ``job``: the one Home Check job running now, or null.
- ``count``: batteries + offline + updates + 1 when ``backup.counts``.
- ``admin``: whether this person is a Home Assistant admin.

The rules:

- A low battery reads 20% or less, or will be empty within 14 days. Days
  left come from a straight line through the hourly means of the last 60
  days of its statistics (its history when it has none), from after its last
  new battery; a level that is not falling gets none. Phones, tablets and
  laptops never count, nor a sensor that is disabled, hidden or has no state.
- A device counts once all its entities with a state are ``unavailable`` for
  an hour (a TV or a computer after a day), and goes to ``offline_gone``
  after 7 days. An entity left from a removed integration (``restored``)
  never counts.
- Backup counts when the last automatic backup failed, is over 8 days old,
  or there is none while automatic backups are set up.

Hides are per person and kept in a Store: ``week`` for 7 days, ``battery``
until the battery reads above 20%, ``forever`` for good.

The check is built on each ask; only the battery fit, the slow part, is kept
for 60 s.

The pure helpers (:func:`battery_reading`, :func:`is_portable`,
:func:`hourly_means`, :func:`days_left`, :func:`battery_counts`,
:func:`is_slow_device`, :func:`device_offline`, :func:`needs_restart`,
:func:`marketplace_waits`, :func:`update_row`, :func:`backup_status`,
:func:`prune_hides`, :func:`apply_hide`, :func:`build_check`) are tested
without Home Assistant.
"""

from __future__ import annotations

import asyncio
import logging
import math
import re
import time
from collections.abc import Callable, Iterable, Mapping
from datetime import datetime
from typing import Any

_LOGGER = logging.getLogger(__name__)

STORE_KEY = "wrist_assistant.home_check"
STORE_VERSION = 1
DATA_KEY = "wrist_assistant_home_check"

MAX_ROWS = 200
MAX_HIDES = 500
MAX_KEY = 300

LOW_LEVEL = 20.0
SOON_DAYS = 14
FIT_DAYS = 60
# A rise this big between two hours is a new battery: the fit starts after it.
NEW_BATTERY_RISE = 15.0
# The fit needs this many hourly means over at least this many days.
FIT_MIN_POINTS = 24
FIT_MIN_SPAN_S = 2 * 86400
# A line falling slower than this a day is not falling.
FIT_MIN_FALL_PER_DAY = 0.05
# Past a year "days left" says nothing.
FIT_MAX_DAYS = 365
# The battery fit is the slow part: kept this long.
CACHE_S = 60.0
# Sensors read from history, one query each, when they have no statistics.
MAX_HISTORY_READS = 60

OFFLINE_AFTER_S = 3600
SLOW_OFFLINE_AFTER_S = 86400
GONE_AFTER_S = 7 * 86400

BACKUP_OLD_S = 8 * 86400
# How long a backup may run before the job gives up waiting.
BACKUP_WAIT_S = 4 * 3600
BACKUP_POLL_S = 2.0

WEEK_S = 7 * 86400
HOWS = ("week", "battery", "forever")

# A job that ended stays in the check this long, so the device sees how it went.
JOB_KEEP_S = 30.0
SET_TIMEOUT_S = 10.0

# UpdateEntityFeature.BACKUP, so this file needs no import to be tested.
UPDATE_BACKUP = 8
RESTART_ISSUE_PREFIX = "restart_required_"
# Where the Marketplace of Home Assistant 2027.1 and later keeps the ids of the
# repositories that wait for a restart. Before, it made a repair.
MARKETPLACE = "marketplace"
MARKETPLACE_RESTART_KEY = "marketplace_pending_restart"

NOT_THERE = frozenset({"unavailable", "unknown"})

_PORTABLE = re.compile(r"(?<![a-z])(iphone|ipad|pixel|galaxy|macbook|laptop)", re.IGNORECASE)
_SLOW = re.compile(r"(?<![a-z])(tv|pc|mac|macbook|imac|computer)(?![a-z])", re.IGNORECASE)
_BATTERY_WORD = re.compile(r"\s+battery(\s+level)?$", re.IGNORECASE)
_UPDATE_WORD = re.compile(r"\s+(update|firmware)$", re.IGNORECASE)


class HomeCheckError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def _text(raw: Any) -> str | None:
    return raw.strip() if isinstance(raw, str) and raw.strip() else None


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def _number(raw: Any) -> float | None:
    if isinstance(raw, bool):
        return None
    try:
        value = float(raw)
    except (TypeError, ValueError):
        return None
    return value if math.isfinite(value) else None


# ── batteries ─────────────────────────────────────────────────────────


def battery_reading(domain: str, state: str | None, attributes: Mapping[str, Any]) -> dict[str, Any] | None:
    """A battery sensor's reading, ``{"level", "low"}``, or None when it is
    not a battery sensor or has no state yet.

    A sensor of device class ``battery`` in % gives its level; a binary
    sensor of class ``battery`` is low when on and has no level.
    """
    if attributes.get("device_class") != "battery" or state is None or state in NOT_THERE:
        return None
    if domain == "sensor":
        if attributes.get("unit_of_measurement") != "%":
            return None
        level = _number(state)
        if level is None:
            return None
        return {"level": level, "low": level <= LOW_LEVEL}
    if domain == "binary_sensor":
        if state not in ("on", "off"):
            return None
        return {"level": None, "low": state == "on"}
    return None


def is_portable(platform: Any, names: Iterable[Any]) -> bool:
    """A phone, tablet or laptop: a battery of the ``mobile_app``
    integration, or a device whose model or name says so."""
    if platform == "mobile_app":
        return True
    return any(isinstance(name, str) and _PORTABLE.search(name) for name in names)


def hourly_means(samples: Iterable[tuple[float, float]]) -> list[tuple[float, float]]:
    """Readings as the mean of each hour, oldest first."""
    hours: dict[int, list[float]] = {}
    for when, value in samples:
        hours.setdefault(int(when // 3600), []).append(value)
    return [(hour * 3600.0, sum(values) / len(values)) for hour, values in sorted(hours.items())]


def days_left(points: Iterable[tuple[float, float]], level: float, now: float) -> int | None:
    """Days until the battery is empty, from a straight line through the
    hourly means of the last 60 days (``(start, mean)``, any order), or
    None: too few points, not falling, or more than a year away.

    The line starts after the last new battery (a rise of 15 points or more
    from one hour to the next).
    """
    since = now - FIT_DAYS * 86400
    kept = sorted((when, value) for when, value in points if when >= since and math.isfinite(value))
    start = 0
    for i in range(1, len(kept)):
        if kept[i][1] - kept[i - 1][1] >= NEW_BATTERY_RISE:
            start = i
    kept = kept[start:]
    if len(kept) < FIT_MIN_POINTS or kept[-1][0] - kept[0][0] < FIT_MIN_SPAN_S:
        return None
    n = len(kept)
    mean_x = sum(x for x, _ in kept) / n
    mean_y = sum(y for _, y in kept) / n
    spread = sum((x - mean_x) ** 2 for x, _ in kept)
    if spread <= 0:
        return None
    slope = sum((x - mean_x) * (y - mean_y) for x, y in kept) / spread
    per_day = -slope * 86400
    if per_day < FIT_MIN_FALL_PER_DAY:
        return None
    days = max(0.0, level) / per_day
    if days > FIT_MAX_DAYS:
        return None
    return round(days)


def battery_counts(level: float | None, low: bool, days: int | None) -> bool:
    """A battery counts at 20% or less, or when empty within 14 days."""
    if low:
        return True
    if level is not None and level <= LOW_LEVEL:
        return True
    return days is not None and days <= SOON_DAYS


def _battery_order(row: Mapping[str, Any]) -> tuple[Any, ...]:
    # Soonest first: days left when known, else the level stands in for it.
    level = row.get("level")
    days = row.get("days_left")
    guess = [x for x in (days, level) if x is not None]
    soon = min(guess) if guess else -1.0
    return (soon, row["name"].casefold(), row["key"])


# ── offline ───────────────────────────────────────────────────────────


def is_slow_device(names: Iterable[Any], tv: bool) -> bool:
    """A TV or a computer, which may sleep for a day: a media player of
    device class ``tv`` (``tv``), or a name with TV, PC, Mac or computer."""
    if tv:
        return True
    return any(isinstance(name, str) and _SLOW.search(name) for name in names)


def device_offline(
    entities: Iterable[tuple[str, float | None, bool]],
    now: float,
    slow: bool,
) -> tuple[str, float | None]:
    """How a device stands from its entities with a state, each ``(state,
    since, restored)``: ``("ok" | "waiting" | "offline" | "gone", since)``.

    It is offline once every entity that is not ``restored`` is
    ``unavailable``, since the last of them went; ``waiting`` for the first
    hour (a day when ``slow``), ``gone`` after 7 days. A device with only
    restored entities, or none, is ``ok``.
    """
    counted = [(state, since) for state, since, restored in entities if not restored]
    if not counted or any(state != "unavailable" for state, _ in counted):
        return "ok", None
    times = [since for _, since in counted if since is not None]
    since = max(times) if times else None
    if since is None:
        return "waiting", None
    gone_for = now - since
    if gone_for >= GONE_AFTER_S:
        return "gone", since
    if gone_for >= (SLOW_OFFLINE_AFTER_S if slow else OFFLINE_AFTER_S):
        return "offline", since
    return "waiting", since


# ── updates ───────────────────────────────────────────────────────────


def needs_restart(platform: Any, unique_id: Any, issues: Iterable[tuple[str, str]]) -> bool:
    """Whether the Marketplace (or HACS) holds a repair asking for a restart
    for this update: ``restart_required_<repository id>_<version>`` in the
    update entity's own integration."""
    if not isinstance(platform, str) or unique_id is None:
        return False
    prefix = f"{RESTART_ISSUE_PREFIX}{unique_id}_"
    return any(domain == platform and issue_id.startswith(prefix) for domain, issue_id in issues)


def marketplace_waits(platform: Any, unique_id: Any, waiting: Any) -> bool:
    """Whether the Marketplace of Home Assistant 2027.1 and later has this
    update in ``waiting``, its set of repository ids that wait for a restart
    (the update entity's unique id is the repository id). That set is not
    public, so anything else in its place reads as not waiting. HACS uses the
    same ids and never this set."""
    if platform != MARKETPLACE or not isinstance(unique_id, str):
        return False
    return isinstance(waiting, (set, frozenset)) and unique_id in waiting


def update_row(entity_id: str, state: str, attributes: Mapping[str, Any], restart: bool) -> dict[str, Any] | None:
    """An update's row, or None when it neither offers a version nor waits
    for a restart."""
    if state != "on" and not restart:
        return None
    name = _text(attributes.get("title"))
    if name is None:
        name = _UPDATE_WORD.sub("", _text(attributes.get("friendly_name")) or entity_id) or entity_id
    in_progress = attributes.get("in_progress")
    percent = _number(attributes.get("update_percentage"))
    if percent is None and isinstance(in_progress, int) and not isinstance(in_progress, bool):
        # Before update_percentage the percent rode in_progress.
        percent = float(in_progress)
    features = attributes.get("supported_features", 0)
    features = features if isinstance(features, int) else 0
    return {
        "entity_id": entity_id,
        "name": name,
        "installed": _text(attributes.get("installed_version")),
        "latest": _text(attributes.get("latest_version")),
        "summary": _text(attributes.get("release_summary")),
        "url": _text(attributes.get("release_url")),
        "can_backup": bool(features & UPDATE_BACKUP),
        "in_progress": bool(in_progress),
        "percent": percent,
        "needs_restart": restart and state != "on" and not in_progress,
    }


# ── backup ────────────────────────────────────────────────────────────


def _epoch(raw: Any) -> int | None:
    if isinstance(raw, datetime):
        return int(raw.timestamp())
    if isinstance(raw, (int, float)) and not isinstance(raw, bool):
        return int(raw)
    return None


def backup_status(
    *,
    present: bool,
    configured: bool,
    last_attempted: int | None,
    last_completed: int | None,
    size: int | None,
    next_at: int | None,
    running: bool,
    now: float,
) -> dict[str, Any]:
    """The check's ``backup``. ``state`` is ``none`` with no backup set up
    (no backup integration, or automatic backups never set up and never
    made), ``running``, ``failed`` (the last attempt did not complete),
    ``old`` (over 8 days, or none made yet) or ``ok``. ``counts`` follows
    the last backup, a running one included."""
    if not present or (not configured and last_completed is None and last_attempted is None):
        return {
            "state": "none",
            "counts": False,
            "last": None,
            "last_ok": None,
            "next": None,
            "size": None,
            "running": running and present,
        }
    failed = last_attempted is not None and (last_completed is None or last_attempted > last_completed)
    if failed:
        state, last, last_ok = "failed", last_attempted, False
    elif last_completed is None or now - last_completed > BACKUP_OLD_S:
        state, last, last_ok = "old", last_completed, (True if last_completed is not None else None)
    else:
        state, last, last_ok = "ok", last_completed, True
    return {
        "state": "running" if running else state,
        "counts": state != "ok",
        "last": last,
        "last_ok": last_ok,
        "next": next_at,
        "size": size if last_ok else None,
        "running": running,
    }


# ── hides ─────────────────────────────────────────────────────────────


def hide_active(hide: Mapping[str, Any], now: float) -> bool:
    """Whether a hide still hides its row: a week that has not run out, a
    battery hide, or forever (a battery hide ends in :func:`prune_hides`)."""
    if hide.get("how") == "week":
        until = hide.get("until")
        return isinstance(until, (int, float)) and now < until
    return hide.get("how") in ("battery", "forever")


def prune_hides(
    hides: Mapping[str, Mapping[str, Any]],
    now: float,
    level_of: Callable[[str], dict[str, Any] | None],
) -> dict[str, dict[str, Any]]:
    """The hides still on: a week that ran out ends, and a battery hide ends
    once its battery reads above 20% (or a binary battery sensor reads not
    low)."""
    kept: dict[str, dict[str, Any]] = {}
    for key, hide in hides.items():
        if not hide_active(hide, now):
            continue
        if hide.get("how") == "battery":
            reading = level_of(key)
            if reading is not None and not reading["low"] and (reading["level"] is None or reading["level"] > LOW_LEVEL):
                continue
        kept[key] = dict(hide)
    return kept


def apply_hide(
    hides: Mapping[str, Mapping[str, Any]],
    key: Any,
    how: Any,
    off: Any,
    name: str | None,
    now: float,
) -> dict[str, dict[str, Any]]:
    """A person's hides after ``home_check_hide``. ``off`` true takes the
    hide away (Undo, Check again)."""
    if not isinstance(key, str) or not key.strip() or len(key) > MAX_KEY:
        raise HomeCheckError("invalid", "key must be a row's key")
    if off is not None and not isinstance(off, bool):
        raise HomeCheckError("invalid", "off must be true or false")
    new = {k: dict(v) for k, v in hides.items()}
    if off:
        new.pop(key, None)
        return new
    if how not in HOWS:
        raise HomeCheckError("invalid", "how must be week, battery or forever")
    if how == "battery" and key.startswith("device:"):
        raise HomeCheckError("invalid", "only a battery takes New battery in")
    if key not in new and len(new) >= MAX_HIDES:
        raise HomeCheckError("invalid", "too many hidden rows")
    hide: dict[str, Any] = {"how": how, "name": name or key}
    if how == "week":
        hide["until"] = now + WEEK_S
    new[key] = hide
    return new


# ── the check ─────────────────────────────────────────────────────────


def build_check(
    *,
    batteries: Iterable[Mapping[str, Any]],
    offline: Iterable[Mapping[str, Any]],
    waiting: Iterable[str],
    gone: Iterable[Mapping[str, Any]],
    updates: Iterable[Mapping[str, Any]],
    backup: Mapping[str, Any],
    hides: Mapping[str, Mapping[str, Any]],
    job: Mapping[str, Any] | None,
    admin: bool,
    now: float,
) -> dict[str, Any]:
    """The check a person sees: their hidden rows left out, sorted, counted.

    ``waiting`` holds the keys of the devices that just went offline.
    """
    hidden_keys = {key for key, hide in hides.items() if hide_active(hide, now)}
    names: dict[str, str] = {}

    def shown(rows: Iterable[Mapping[str, Any]]) -> list[dict[str, Any]]:
        out = []
        for row in rows:
            names[row["key"]] = row["name"]
            if row["key"] not in hidden_keys:
                out.append(dict(row))
        return out

    battery_rows = sorted(shown(batteries), key=_battery_order)[:MAX_ROWS]
    offline_rows = sorted(shown(offline), key=lambda r: (-(r.get("since") or 0), r["name"].casefold(), r["key"]))[
        :MAX_ROWS
    ]
    gone_rows = sorted(shown(gone), key=lambda r: (-(r.get("since") or 0), r["name"].casefold(), r["key"]))[:MAX_ROWS]
    update_rows = sorted((dict(row) for row in updates), key=lambda r: (r["name"].casefold(), r["entity_id"]))[
        :MAX_ROWS
    ]
    waiting_count = sum(1 for key in set(waiting) if key not in hidden_keys)
    hidden = sorted(
        (
            {"key": key, "name": names.get(key) or hides[key].get("name") or key, "how": hides[key]["how"]}
            for key in hidden_keys
        ),
        key=lambda r: (r["name"].casefold(), r["key"]),
    )[:MAX_ROWS]
    count = len(battery_rows) + len(offline_rows) + len(update_rows) + (1 if backup.get("counts") else 0)
    return {
        "count": count,
        "batteries": battery_rows,
        "offline": offline_rows,
        "offline_waiting": waiting_count,
        "offline_gone": gone_rows,
        "updates": update_rows,
        "backup": dict(backup),
        "hidden": hidden,
        "job": dict(job) if job is not None else None,
        "admin": admin,
    }


def job_public(job: Mapping[str, Any] | None, percent: float | None) -> dict[str, Any] | None:
    """The job as the check shows it: ``kind``, ``entity_id``, ``step``, and
    ``percent`` while an update installs with one, ``error`` when it failed."""
    if job is None:
        return None
    out: dict[str, Any] = {"kind": job["kind"], "step": job["step"]}
    if job.get("entity_id"):
        out["entity_id"] = job["entity_id"]
    if job["step"] == "install" and percent is not None:
        out["percent"] = percent
    if job.get("error"):
        out["error"] = job["error"]
    return out


# ── on a real Home Assistant ──────────────────────────────────────────


class _HomeCheck:
    """Each person's hides, the battery fit cache and the one job."""

    def __init__(self, hass: Any) -> None:
        from homeassistant.helpers.storage import Store

        self.store = Store(hass, STORE_VERSION, STORE_KEY)
        self.hides: dict[str, dict[str, dict[str, Any]]] = {}
        self.loaded = False
        self.lock = asyncio.Lock()
        self.fits: dict[str, int | None] = {}
        self.fits_at = 0.0
        self.fit_lock = asyncio.Lock()
        self.job: dict[str, Any] | None = None
        self.task: asyncio.Task[Any] | None = None

    async def load(self) -> None:
        if self.loaded:
            return
        data = await self.store.async_load()
        hides = data.get("hides") if isinstance(data, dict) else None
        if isinstance(hides, dict):
            for user_id, rows in hides.items():
                if not isinstance(user_id, str) or not isinstance(rows, dict):
                    continue
                self.hides[user_id] = {
                    key: dict(hide)
                    for key, hide in list(rows.items())[:MAX_HIDES]
                    if isinstance(key, str) and isinstance(hide, dict) and hide.get("how") in HOWS
                }
        self.loaded = True

    async def save(self) -> None:
        await self.store.async_save({"hides": self.hides})

    def job_now(self, now: float) -> dict[str, Any] | None:
        job = self.job
        if job is not None and job.get("ended") is not None and now - job["ended"] > JOB_KEEP_S:
            self.job = job = None
        return job

    def busy(self) -> bool:
        return self.job is not None and self.job["step"] in ("backup", "install")


def _home_check(hass: Any) -> _HomeCheck:
    found = hass.data.get(DATA_KEY)
    if found is None:
        found = hass.data[DATA_KEY] = _HomeCheck(hass)
    return found


async def _user(hass: Any, user_id: str | None) -> Any:
    if user_id is None:
        return None
    user = await hass.auth.async_get_user(user_id)
    if user is None or not user.is_active:
        raise HomeCheckError("not_permitted", "no such user")
    return user


def _is_admin(user: Any) -> bool:
    return user is not None and bool(getattr(user, "is_admin", False))


def _may(user: Any, policy: str) -> Callable[[str], bool]:
    return lambda target: user is None or bool(user.permissions.check_entity(target, policy))


def _since(state: Any) -> float | None:
    changed = getattr(state, "last_changed", None)
    return changed.timestamp() if changed is not None else None


class _Registries:
    """The entity, device and area registries, read once per check."""

    def __init__(self, hass: Any) -> None:
        from homeassistant.helpers import area_registry as ar
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        self.entities = er.async_get(hass).entities
        self.devices = dr.async_get(hass)
        self.areas = ar.async_get(hass)

    def entry(self, entity_id: str) -> Any:
        return self.entities.get(entity_id)

    def device(self, device_id: str | None) -> Any:
        return self.devices.async_get(device_id) if device_id else None

    def area_name(self, area_id: str | None) -> str | None:
        area = self.areas.async_get_area(area_id) if area_id else None
        return _text(getattr(area, "name", None)) if area is not None else None

    def area_of(self, entry: Any, device: Any) -> str | None:
        from .device_lookup import effective_area_id

        if entry is not None and entry.area_id:
            return self.area_name(entry.area_id)
        return self.area_name(effective_area_id(self.devices, device))

    def device_name(self, device: Any) -> str | None:
        from .device_lookup import full_device_name

        return full_device_name(self.devices, device)


def _battery_rows(hass: Any, regs: _Registries, may_read: Callable[[str], bool]) -> list[dict[str, Any]]:
    """Every battery sensor that may count, with its reading (no fit yet)."""
    from .device_lookup import product_field

    rows: list[dict[str, Any]] = []
    for domain in ("sensor", "binary_sensor"):
        for state in hass.states.async_all(domain):
            reading = battery_reading(domain, state.state, state.attributes)
            if reading is None or not may_read(state.entity_id):
                continue
            entry = regs.entry(state.entity_id)
            if entry is not None and (entry.disabled_by is not None or entry.hidden_by is not None):
                continue
            device = regs.device(getattr(entry, "device_id", None))
            names = [product_field(device, "model"), getattr(device, "name", None), getattr(device, "name_by_user", None)]
            names.append(state.attributes.get("friendly_name"))
            if is_portable(getattr(entry, "platform", None), names):
                continue
            friendly = _text(state.attributes.get("friendly_name")) or state.entity_id
            name = regs.device_name(device) or _BATTERY_WORD.sub("", friendly) or friendly
            level = reading["level"]
            rows.append(
                {
                    "key": state.entity_id,
                    "entity_id": state.entity_id,
                    "name": name,
                    "area": regs.area_of(entry, device),
                    "level": round(level) if level is not None else None,
                    "low": reading["low"],
                    "raw": level,
                }
            )
    return rows


async def _async_points(hass: Any, entity_ids: list[str]) -> dict[str, list[tuple[float, float]]]:
    """The hourly means of the last 60 days of each sensor: its statistics,
    else its history. Empty with no recorder."""
    if not entity_ids or "recorder" not in hass.config.components:
        return {}
    from datetime import UTC, timedelta

    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.history import state_changes_during_period
    from homeassistant.components.recorder.statistics import statistics_during_period

    end = datetime.now(UTC)
    start = end - timedelta(days=FIT_DAYS)

    def read() -> dict[str, list[tuple[float, float]]]:
        out: dict[str, list[tuple[float, float]]] = {}
        try:
            stats = statistics_during_period(
                hass,
                start_time=start,
                end_time=end,
                statistic_ids=set(entity_ids),
                period="hour",
                units=None,
                types={"mean"},
            )
        except Exception as err:  # noqa: BLE001 (history below may still answer)
            _LOGGER.debug("Home Check could not read battery statistics: %s", err)
            stats = {}
        for entity_id, rows in (stats or {}).items():
            points = []
            for row in rows or []:
                when = _epoch(row.get("start"))
                mean = _number(row.get("mean"))
                if when is not None and mean is not None:
                    points.append((float(when), mean))
            if points:
                out[entity_id] = points
        for entity_id in [x for x in entity_ids if x not in out][:MAX_HISTORY_READS]:
            try:
                found = state_changes_during_period(hass, start, end, entity_id, no_attributes=True)
            except Exception as err:  # noqa: BLE001 (one sensor never stops the rest)
                _LOGGER.debug("Home Check could not read the history of %s: %s", entity_id, err)
                continue
            samples = []
            for row in found.get(entity_id, []) or []:
                when = getattr(row, "last_changed", None)
                value = _number(getattr(row, "state", None))
                if when is not None and value is not None:
                    samples.append((when.timestamp(), value))
            if samples:
                out[entity_id] = hourly_means(samples)
        return out

    try:
        return await get_instance(hass).async_add_executor_job(read)
    except Exception as err:  # noqa: BLE001 (no fit is better than no check)
        _LOGGER.warning("Home Check could not read the battery history: %s", err)
        return {}


async def _fits(hass: Any, hc: _HomeCheck, rows: list[dict[str, Any]], now: float) -> dict[str, int | None]:
    """Days left of each battery with a level, kept for 60 s."""
    wanted = sorted(row["entity_id"] for row in rows if row["raw"] is not None)
    async with hc.fit_lock:
        if now - hc.fits_at > CACHE_S or any(x not in hc.fits for x in wanted):
            points = await _async_points(hass, wanted)
            levels = {row["entity_id"]: row["raw"] for row in rows}
            hc.fits = {x: days_left(points.get(x, []), levels[x], now) for x in wanted}
            hc.fits_at = now
        return dict(hc.fits)


def _offline(
    hass: Any, regs: _Registries, may_read: Callable[[str], bool], now: float
) -> tuple[list[dict[str, Any]], list[str], list[dict[str, Any]]]:
    """``(offline, waiting keys, gone)`` from the device registry."""
    from .device_lookup import product_field

    by_device: dict[str, list[Any]] = {}
    for entry in regs.entities.values():
        if entry.device_id and entry.disabled_by is None:
            by_device.setdefault(entry.device_id, []).append(entry)
    offline: list[dict[str, Any]] = []
    waiting: list[str] = []
    gone: list[dict[str, Any]] = []
    for device_id, entries in by_device.items():
        device = regs.device(device_id)
        if device is None or getattr(device, "disabled_by", None) is not None:
            continue
        seen: list[tuple[str, float | None, bool]] = []
        tv = False
        readable = False
        for entry in entries:
            state = hass.states.get(entry.entity_id)
            if state is None:
                continue
            readable = readable or may_read(entry.entity_id)
            seen.append((state.state, _since(state), state.attributes.get("restored") is True))
            if domain_of(entry.entity_id) == "media_player":
                tv = tv or (state.attributes.get("device_class") or entry.device_class or entry.original_device_class) == "tv"
        if not readable:
            continue
        name = regs.device_name(device) or device_id
        slow = is_slow_device([name, getattr(device, "name", None), product_field(device, "model")], tv)
        status, since = device_offline(seen, now, slow)
        if status == "ok":
            continue
        key = f"device:{device_id}"
        if status == "waiting":
            waiting.append(key)
            continue
        row = {
            "key": key,
            "device_id": device_id,
            "name": name,
            "area": regs.area_of(None, device),
            "since": int(since) if since is not None else None,
        }
        (gone if status == "gone" else offline).append(row)
    return offline, waiting, gone


def _updates(hass: Any, regs: _Registries, may_read: Callable[[str], bool]) -> list[dict[str, Any]]:
    from homeassistant.helpers import issue_registry as ir

    issues = [key for key, issue in ir.async_get(hass).issues.items() if getattr(issue, "active", True)]
    waiting = hass.data.get(MARKETPLACE_RESTART_KEY)
    rows: list[dict[str, Any]] = []
    for state in hass.states.async_all("update"):
        if not may_read(state.entity_id):
            continue
        entry = regs.entry(state.entity_id)
        if entry is not None and (entry.disabled_by is not None or entry.hidden_by is not None):
            continue
        platform, unique_id = getattr(entry, "platform", None), getattr(entry, "unique_id", None)
        restart = needs_restart(platform, unique_id, issues) or marketplace_waits(platform, unique_id, waiting)
        row = update_row(state.entity_id, state.state, state.attributes, restart)
        if row is not None:
            rows.append(row)
    return rows


def _manager(hass: Any) -> Any:
    """Home Assistant's backup manager, or None with no backup integration."""
    if "backup" not in hass.config.components:
        return None
    try:
        from homeassistant.components.backup import async_get_manager

        return async_get_manager(hass)
    except Exception:  # noqa: BLE001 (no backup integration reads as none)
        return None


def _backup_running(manager: Any) -> bool:
    return str(getattr(manager, "state", "")) == "create_backup"


def _backup(hass: Any, now: float) -> dict[str, Any]:
    manager = _manager(hass)
    if manager is None:
        return backup_status(
            present=False,
            configured=False,
            last_attempted=None,
            last_completed=None,
            size=None,
            next_at=None,
            running=False,
            now=now,
        )
    data = getattr(getattr(manager, "config", None), "data", None)
    schedule = getattr(data, "schedule", None)
    size = getattr(data, "last_completed_automatic_backup_size", None)
    return backup_status(
        present=True,
        configured=bool(getattr(data, "automatic_backups_configured", False)),
        last_attempted=_epoch(getattr(data, "last_attempted_automatic_backup", None)),
        last_completed=_epoch(getattr(data, "last_completed_automatic_backup", None)),
        size=size if isinstance(size, int) and not isinstance(size, bool) else None,
        next_at=_epoch(getattr(schedule, "next_automatic_backup", None)),
        running=_backup_running(manager),
        now=now,
    )


async def _check(hass: Any, user: Any, hc: _HomeCheck) -> dict[str, Any]:
    from homeassistant.auth.permissions.const import POLICY_READ

    now = time.time()
    regs = _Registries(hass)
    may_read = _may(user, POLICY_READ)
    batteries = _battery_rows(hass, regs, may_read)
    fits = await _fits(hass, hc, batteries, now)
    counted: list[dict[str, Any]] = []
    for row in batteries:
        days = fits.get(row["entity_id"])
        if not battery_counts(row["raw"], row["low"], days):
            continue
        counted.append({key: row[key] for key in ("key", "entity_id", "name", "area", "level")} | {"days_left": days})
    offline, waiting, gone = _offline(hass, regs, may_read, now)
    user_key = getattr(user, "id", None) or ""
    readings = {row["entity_id"]: {"level": row["raw"], "low": row["low"]} for row in batteries}
    async with hc.lock:
        mine = hc.hides.get(user_key, {})
        kept = prune_hides(mine, now, readings.get)
        if kept != mine:
            if kept:
                hc.hides[user_key] = kept
            else:
                hc.hides.pop(user_key, None)
            await hc.save()
    job = hc.job_now(now)
    percent = None
    if job is not None and job.get("entity_id"):
        found = hass.states.get(job["entity_id"])
        percent = _number(found.attributes.get("update_percentage")) if found is not None else None
    return build_check(
        batteries=counted,
        offline=offline,
        waiting=waiting,
        gone=gone,
        updates=_updates(hass, regs, may_read),
        backup=_backup(hass, now),
        hides=kept,
        job=job_public(job, percent),
        admin=_is_admin(user),
        now=now,
    )


async def _start(hass: Any, user_id: str | None) -> tuple[Any, _HomeCheck]:
    user = await _user(hass, user_id)
    hc = _home_check(hass)
    await hc.load()
    return user, hc


async def async_home_check_get(hass: Any, user_id: str | None) -> dict[str, Any]:
    """The ``home_check_get`` reply's fields beside ``ok``."""
    user, hc = await _start(hass, user_id)
    return await _check(hass, user, hc)


async def async_home_check_hide(hass: Any, payload: Mapping[str, Any], user_id: str | None) -> dict[str, Any]:
    """Runs ``home_check_hide`` (``{key, how, off?}``); the check."""
    user, hc = await _start(hass, user_id)
    key = payload.get("key")
    name: str | None = None
    if isinstance(key, str) and payload.get("off") is not True:
        # The row's name now, for the "not checked" list.
        check = await _check(hass, user, hc)
        for group in ("batteries", "offline", "offline_gone"):
            for row in check[group]:
                if row["key"] == key:
                    name = row["name"]
    async with hc.lock:
        user_key = getattr(user, "id", None) or ""
        hides = apply_hide(hc.hides.get(user_key, {}), key, payload.get("how"), payload.get("off"), name, time.time())
        if hides:
            hc.hides[user_key] = hides
        else:
            hc.hides.pop(user_key, None)
        await hc.save()
    return await _check(hass, user, hc)


def _update_target(hass: Any, user: Any, entity_id: Any) -> Any:
    from homeassistant.auth.permissions.const import POLICY_CONTROL

    if not isinstance(entity_id, str) or domain_of(entity_id) != "update":
        raise HomeCheckError("invalid", "entity_id must be an update")
    found = hass.states.get(entity_id)
    if found is None:
        raise HomeCheckError("not_found", "no such update")
    if not _may(user, POLICY_CONTROL)(entity_id):
        raise HomeCheckError("not_permitted", "this user may not install it")
    return found


def _backup_service(hass: Any) -> str | None:
    """``create_automatic`` (the backup's own settings), else ``create``."""
    for service in ("create_automatic", "create"):
        if hass.services.has_service("backup", service):
            return service
    return None


def _may_back_up(hass: Any, user: Any) -> str:
    """The backup service to call, or a refusal: no backup set up, or a
    person who is not an admin (the backup services are admin only)."""
    service = _backup_service(hass) if _manager(hass) is not None else None
    if service is None:
        raise HomeCheckError("no_backup", "backups are not set up in Home Assistant")
    if not _is_admin(user):
        raise HomeCheckError("not_admin", "only a Home Assistant admin may back up")
    return service


async def _run_backup(hass: Any, service: str, context: Any) -> str | None:
    """Backs up and waits for it; None when it worked, else an error code."""
    manager = _manager(hass)
    started = time.time()
    try:
        await hass.services.async_call("backup", service, {}, blocking=True, context=context)
    except Exception as err:  # noqa: BLE001 (the job says it failed)
        _LOGGER.warning("Home Check could not start a backup: %s", err)
        return "backup_failed"
    waited = 0.0
    while manager is not None and _backup_running(manager) and waited < BACKUP_WAIT_S:
        await asyncio.sleep(BACKUP_POLL_S)
        waited += BACKUP_POLL_S
    if manager is None:
        return None
    if _backup_running(manager):
        return "timeout"
    event = getattr(manager, "last_action_event", None)
    outcome = str(getattr(event, "state", "") or "")
    if outcome == "failed":
        return "backup_failed"
    if outcome == "completed":
        return None
    data = getattr(getattr(manager, "config", None), "data", None)
    completed = _epoch(getattr(data, "last_completed_automatic_backup", None))
    return None if completed is not None and completed >= int(started) else "backup_failed"


async def _run_job(hass: Any, hc: _HomeCheck, job: dict[str, Any], plan: Mapping[str, Any], context: Any) -> None:
    """Runs a job step by step: back up (and wait), then install."""
    try:
        if job["step"] == "backup":
            error = await _run_backup(hass, plan["service"], context)
            if error is not None:
                job.update(step="failed", error=error)
                return
            if job["kind"] == "backup":
                job["step"] = "done"
                return
            job["step"] = "install"
        data: dict[str, Any] = {"entity_id": job["entity_id"]}
        if plan.get("update_backup"):
            data["backup"] = True
        try:
            await hass.services.async_call("update", "install", data, blocking=True, context=context)
        except Exception as err:  # noqa: BLE001 (the job says it failed)
            _LOGGER.warning("Home Check could not install %s: %s", job["entity_id"], err)
            job.update(step="failed", error="install_failed")
            return
        job["step"] = "done"
    except asyncio.CancelledError:
        job.update(step="failed", error="cancelled")
        raise
    except Exception:  # a job never stays running
        _LOGGER.exception("Home Check job failed")
        job.update(step="failed", error="failed")
    finally:
        job["ended"] = time.time()


def _launch(hass: Any, hc: _HomeCheck, job: dict[str, Any], plan: Mapping[str, Any], context: Any) -> None:
    hc.job = job
    hc.task = hass.async_create_task(_run_job(hass, hc, job, plan, context), name="wrist_assistant_home_check_job")


async def async_home_check_install(
    hass: Any, payload: Mapping[str, Any], user_id: str | None, context: Any
) -> dict[str, Any]:
    """Runs ``home_check_install`` (``{entity_id, backup}``): starts the job
    and answers the check at once."""
    user, hc = await _start(hass, user_id)
    want_backup = payload.get("backup", False)
    if not isinstance(want_backup, bool):
        raise HomeCheckError("invalid", "backup must be true or false")
    found = _update_target(hass, user, payload.get("entity_id"))
    if found.state != "on":
        raise HomeCheckError("not_found", "this update has nothing to install")
    features = found.attributes.get("supported_features", 0)
    can_backup = bool((features if isinstance(features, int) else 0) & UPDATE_BACKUP)
    async with hc.lock:
        hc.job_now(time.time())
        if hc.busy():
            raise HomeCheckError("busy", "a Home Check job is running")
        plan: dict[str, Any] = {}
        step = "install"
        if want_backup and can_backup:
            plan["update_backup"] = True
        elif want_backup:
            plan["service"] = _may_back_up(hass, user)
            step = "backup"
        _launch(hass, hc, {"kind": "install", "entity_id": found.entity_id, "step": step}, plan, context)
    return await _check(hass, user, hc)


async def async_home_check_backup(hass: Any, user_id: str | None, context: Any) -> dict[str, Any]:
    """Runs ``home_check_backup``: starts a backup job; the check at once."""
    user, hc = await _start(hass, user_id)
    async with hc.lock:
        hc.job_now(time.time())
        manager = _manager(hass)
        if hc.busy() or (manager is not None and _backup_running(manager)):
            raise HomeCheckError("busy", "a backup or Home Check job is running")
        service = _may_back_up(hass, user)
        _launch(hass, hc, {"kind": "backup", "step": "backup"}, {"service": service}, context)
    return await _check(hass, user, hc)


async def async_home_check_skip(
    hass: Any, payload: Mapping[str, Any], user_id: str | None, context: Any
) -> dict[str, Any]:
    """Runs ``home_check_skip`` (``{entity_id, off?}``): skips the version on
    offer, or with ``off`` true clears the skip; the check."""
    user, hc = await _start(hass, user_id)
    off = payload.get("off", False)
    if not isinstance(off, bool):
        raise HomeCheckError("invalid", "off must be true or false")
    found = _update_target(hass, user, payload.get("entity_id"))
    service = "clear_skipped" if off else "skip"
    try:
        await asyncio.wait_for(
            hass.services.async_call("update", service, {"entity_id": found.entity_id}, blocking=True, context=context),
            SET_TIMEOUT_S,
        )
    except TimeoutError:
        pass
    except Exception as err:
        raise HomeCheckError("invalid", str(err) or "the update could not change") from err
    return await _check(hass, user, hc)


async def async_home_check_restart(hass: Any, user_id: str | None, context: Any) -> dict[str, Any]:
    """Runs ``home_check_restart``: restarts Home Assistant, admin only."""
    user = await _user(hass, user_id)
    if not _is_admin(user):
        raise HomeCheckError("not_admin", "only a Home Assistant admin may restart")
    hass.async_create_task(
        hass.services.async_call("homeassistant", "restart", {}, blocking=False, context=context),
        name="wrist_assistant_home_check_restart",
    )
    return {}
