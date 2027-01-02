"""The days ``habits.py`` looks at, read from the recorder and kept.

``wrist_assistant/habits_get`` and ``habits_set`` are for an admin. Off until
turned on, and turning it off deletes what was kept. ``habits_get`` with
``preview`` looks at the days the recorder has now and keeps nothing.

The recorder has 10 days unless somebody says otherwise and a habit takes two
weeks to show, which is why days are kept here (``KEEP_DAYS``). They are read
once a night, one day at a time in the recorder's executor, so nothing listens
or counts during the day. A day is what :class:`habits.Day` holds: what changed,
when, and by what in one letter. No user and no name.
"""

from __future__ import annotations

import asyncio
import json
import logging
from collections.abc import Mapping, Sequence
from datetime import date, datetime, time, timedelta, tzinfo
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN
from .habits import DOMAINS, GROUPS, KEEP_DAYS, READY_DAYS, RUNS, Day, Raw, Thing, domain_of, find, is_press, name_for, sift

_LOGGER = logging.getLogger(__name__)

STORE_KEY = "wrist_assistant.habits"
STORE_VERSION = 1
# After midnight, before the recorder throws its oldest day away at 4:12.
NIGHT = (3, 40)
# So many things are read from the recorder at once.
BATCH = 100
DAY_S = 24 * 3600


# ── what the home has ─────────────────────────────────────────────────


def things_of(hass: HomeAssistant) -> tuple[dict[str, Thing], dict[str, list[str]]]:
    """The things a habit can be about, and the members of each group."""
    from homeassistant.helpers import entity_registry as er

    from .unattended import SHADE_CLASSES, home_of, opens

    registry = er.async_get(hass)
    home = home_of(hass, for_guests=True)
    # A switch shown as a light: the light has the name people know.
    shown = set()
    for entry in hass.config_entries.async_entries("switch_as_x"):
        held = entry.options.get("entity_id")
        found = er.async_resolve_entity_id(registry, held) if isinstance(held, str) else None
        if found:
            shown.add(found)
    things: dict[str, Thing] = {}
    groups: dict[str, list[str]] = {}
    for state in hass.states.async_all(tuple(DOMAINS)):
        entity_id, domain = state.entity_id, domain_of(state.entity_id)
        entry = registry.async_get(entity_id)
        members = state.attributes.get("entity_id")
        is_group = domain not in RUNS and (
            isinstance(members, list | tuple) or bool(state.attributes.get("is_hue_group"))
            or entry is not None and entry.platform in GROUPS
        )
        if is_group and isinstance(members, list | tuple):
            groups[entity_id] = [item for item in members if isinstance(item, str)]
        kind = home.class_of(entity_id) or None
        if domain == "cover":
            may_open = kind not in SHADE_CLASSES
        else:
            may_open = domain not in ("light", "lock") and opens(home, entity_id)
        things[entity_id] = Thing(
            name=state.name or entity_id,
            device_id=entry.device_id if entry is not None else None,
            device_class=kind,
            follows=is_group or entity_id in shown or entry is not None and (
                entry.entity_category is not None or entry.hidden_by is er.RegistryEntryHider.USER
            ),
            opens=may_open,
        )
    return things, groups


# ── a day of the recorder ─────────────────────────────────────────────


def _runs(session: Any, start: float, end: float) -> tuple[dict[bytes, str], set[bytes]]:
    """The contexts of what ran by itself: for each automation whether somebody
    pressed something for it, and the contexts a script ran in."""
    from homeassistant.components.recorder.db_schema import EventData, Events, EventTypes
    from sqlalchemy import select

    automations: dict[bytes, str] = {}
    scripts: set[bytes] = set()
    asked = (
        select(EventTypes.event_type, Events.context_id_bin, EventData.shared_data)
        .select_from(Events)
        .join(EventTypes, Events.event_type_id == EventTypes.event_type_id)
        .outerjoin(EventData, Events.data_id == EventData.data_id)
        .where(EventTypes.event_type.in_(("automation_triggered", "script_started")))
        .where(Events.time_fired_ts >= start - 3600, Events.time_fired_ts < end)
    )
    for kind, context, held in session.execute(asked):
        if context is None:
            continue
        if kind == "script_started":
            scripts.add(context)
            continue
        try:
            source = json.loads(held or "{}").get("source")
        except (ValueError, AttributeError):
            source = None
        automations[context] = "h" if is_press(source) else "a"
    return automations, scripts


def read_rows(hass: HomeAssistant, start: datetime, entity_ids: Sequence[str]) -> list[Raw]:
    """What the things said on the day from ``start`` on, each with who did it,
    and first how each was then. Runs in the recorder's executor."""
    from homeassistant.components.recorder import history
    from homeassistant.components.recorder.db_schema import States, StatesMeta
    from homeassistant.helpers.recorder import session_scope
    from sqlalchemy import select

    first, last = start.timestamp(), start.timestamp() + DAY_S
    rows: list[Raw] = []
    found: list[tuple[float, str, str | None, Any, Any, Any]] = []
    with session_scope(hass=hass, read_only=True) as session:
        automations, scripts = _runs(session, first, last)
        for at in range(0, len(entity_ids), BATCH):
            part = list(entity_ids[at:at + BATCH])
            asked = (
                select(
                    States.last_updated_ts, StatesMeta.entity_id, States.state,
                    States.context_id_bin, States.context_parent_id_bin, States.context_user_id_bin,
                )
                .select_from(States)
                .join(StatesMeta, States.metadata_id == StatesMeta.metadata_id)
                .where(StatesMeta.entity_id.in_(part))
                .where(States.last_updated_ts >= first, States.last_updated_ts < last)
                # Empty when the state itself changed, not only an attribute.
                .where(States.last_changed_ts.is_(None))
            )
            found.extend(tuple(row) for row in session.execute(asked))
    for at in range(0, len(entity_ids), BATCH):
        part = list(entity_ids[at:at + BATCH])
        began = history.get_significant_states(
            hass, start, start + timedelta(milliseconds=1), part, None, True, False, False, True
        )
        for entity_id, states in began.items():
            if states:
                rows.append(Raw(first - 1, entity_id, states[0].state))

    scripts |= {context for _at, entity_id, _state, context, _parent, _user in found if domain_of(entity_id) in RUNS and context}
    for at, entity_id, state, context, parent, user in found:
        who = automations.get(context) or automations.get(parent)
        if who is None and domain_of(entity_id) not in RUNS and (context in scripts or parent in scripts):
            who = "s"
        if who is None:
            who = "p" if user else "h"
        rows.append(Raw(at, entity_id, state, who))
    return rows


def _sun_times(hass: HomeAssistant, day: date, start: float) -> tuple[float | None, float | None]:
    try:
        from astral import Observer
        from astral.sun import sunrise, sunset

        observer = Observer(hass.config.latitude, hass.config.longitude, hass.config.elevation)
        rise, fall = (sun(observer, day, tzinfo=_zone()).timestamp() - start for sun in (sunrise, sunset))
        return rise, fall
    except Exception:  # noqa: BLE001 (near the poles there is no sunset)
        return None, None


def _zone() -> tzinfo:
    from homeassistant.util import dt as dt_util

    return dt_util.get_default_time_zone()


# ── what is kept ──────────────────────────────────────────────────────


def _wire_day(day: Day) -> dict[str, Any]:
    return {
        "day": day.day, "weekday": day.weekday, "sunrise": day.sunrise, "sunset": day.sunset,
        "began": day.began, "changes": {item: [list(row) for row in rows] for item, rows in day.changes.items()},
    }


def _day_from(held: Any) -> Day | None:
    try:
        return Day(
            str(held["day"]), int(held["weekday"]), held["sunrise"], held["sunset"], dict(held["began"]),
            {item: [(int(at), str(goal), str(who)) for at, goal, who in rows] for item, rows in held["changes"].items()},
        )
    except (KeyError, TypeError, ValueError, AttributeError):
        return None


class HabitBook:
    """The days of this home, and the habits in them."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, STORE_VERSION, STORE_KEY)
        self.is_on = False
        self._days: dict[str, Day] = {}
        # One look at the recorder at a time.
        self._lock = asyncio.Lock()
        self._closed = False

    async def async_load(self) -> None:
        try:
            held = await self._store.async_load()
        except Exception:  # noqa: BLE001 (a damaged file must not fail setup)
            _LOGGER.warning("Could not read the days for habits; starting with none", exc_info=True)
            return
        if isinstance(held, Mapping):
            self.is_on = held.get("on") is True
            days = [_day_from(one) for one in held.get("days") or []]
            self._days = {day.day: day for day in days if day is not None}

    @callback
    def async_start(self) -> Any:
        """Reads the last day each night. Returns what stops that."""
        from homeassistant.helpers.event import async_track_time_change

        async def night(_now: datetime) -> None:
            if self.is_on:
                await self.async_read()

        stop_clock = async_track_time_change(self.hass, night, hour=NIGHT[0], minute=NIGHT[1], second=0)

        @callback
        def stop() -> None:
            # Each save is written at once, so none waits; a look that still runs
            # saves nothing after this.
            self._closed = True
            stop_clock()

        return stop

    async def async_set(self, on: bool) -> None:
        if on and not self.is_on:
            self.is_on = True
            await self._store.async_save({"on": True, "days": []})
            await self.async_read()
        elif not on:
            self.is_on = False
            self._days = {}
            await self._store.async_remove()

    async def async_read(self) -> None:
        """Takes in the whole days that are not kept yet."""
        try:
            async with self._lock:
                days = await self._async_days(self._days)
            if not self.is_on or self._closed:
                return
            self._days |= {day.day: day for day in days}
            self._days = {key: self._days[key] for key in sorted(self._days)[-KEEP_DAYS:]}
            await self._store.async_save({"on": True, "days": [_wire_day(day) for day in self._days.values()]})
        except Exception as err:  # noqa: BLE001 (the recorder's inner tables may move)
            _LOGGER.warning("Could not read the days for habits: %s", err)

    async def _async_days(self, known: Mapping[str, Day]) -> list[Day]:
        """The days up to yesterday that the recorder has whole and ``known`` has not."""
        if "recorder" not in self.hass.config.components:
            return []
        from homeassistant.components.recorder import get_instance
        from homeassistant.util import dt as dt_util

        recorder = get_instance(self.hass)
        zone = _zone()
        today = dt_util.now().date()
        oldest = getattr(getattr(recorder, "states_manager", None), "oldest_ts", None)
        things, _groups = things_of(self.hass)
        entity_ids = [item for item, thing in things.items() if not thing.follows]
        found: list[Day] = []
        for back in range(1, KEEP_DAYS + 1):
            day = today - timedelta(days=back)
            start = datetime.combine(day, time(), tzinfo=zone)
            after = datetime.combine(day + timedelta(days=1), time(), tzinfo=zone)
            if oldest is None or start.timestamp() < oldest:
                break
            # The two days a year the clock changes have no one time of day.
            if day.isoformat() in known or after.timestamp() - start.timestamp() != DAY_S:
                continue
            rows = await recorder.async_add_executor_job(read_rows, self.hass, dt_util.as_utc(start), entity_ids)
            began, changes = sift(rows, things, start.timestamp())
            found.append(Day(day.isoformat(), day.weekday(), *_sun_times(self.hass, day, start.timestamp()), began, changes))
        return found

    async def async_answer(self, preview: bool) -> dict[str, Any]:
        """The habits found so far, for ``habits_get``."""
        days = dict(self._days)
        if preview and not self.is_on:
            async with self._lock:
                days = {day.day: day for day in await self._async_days({})}
        things, groups = things_of(self.hass)
        ordered = [days[key] for key in sorted(days)]
        found, left_out = await self.hass.async_add_executor_job(find, ordered, things)
        return {
            "on": self.is_on,
            "days": len(ordered),
            "since": ordered[0].day if ordered else None,
            "ready": len(ordered) >= READY_DAYS,
            "habits": [_wire_habit(habit, groups, things) for habit in found],
            "left_out": left_out,
        }


def _wire_habit(habit: Any, groups: Mapping[str, Sequence[str]], things: Mapping[str, Thing]) -> dict[str, Any]:
    does: dict[str, list[str]] = {}
    for entity_id, goal in [(habit.entity_id, habit.goal), *habit.with_it]:
        does.setdefault(goal, []).append(entity_id)
    return {
        "does": [
            {"goal": goal, "entity_ids": entity_ids, "names": name_for(entity_ids, groups, things)}
            for goal, entity_ids in does.items()
        ],
        # Seconds after midnight, or after sunrise or sunset, where it may be less than 0.
        "at": habit.at,
        "sun": habit.sun,
        "days": habit.days,
        "of": habit.of,
        "right": habit.right,
        "wrong": habit.wrong,
        "spread": habit.spread,
    }


# ── for an admin ──────────────────────────────────────────────────────


@callback
def async_register_habits_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_habits_get)
    websocket_api.async_register_command(hass, ws_habits_set)


def _book(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> HabitBook | None:
    book = getattr(hass.data.get(DOMAIN), "habit_book", None)
    if book is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
    return book


@websocket_api.websocket_command({
    vol.Required("type"): "wrist_assistant/habits_get",
    vol.Optional("preview", default=False): bool,
})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_habits_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    if (book := _book(hass, connection, msg)) is None:
        return
    try:
        reply = await book.async_answer(msg["preview"])
    except Exception:  # noqa: BLE001 (the recorder's inner tables may move)
        _LOGGER.exception("Could not look for habits")
        connection.send_error(msg["id"], "failed", "Home Assistant could not read its history.")
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command({
    vol.Required("type"): "wrist_assistant/habits_set",
    vol.Required("on"): bool,
})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_habits_set(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    if (book := _book(hass, connection, msg)) is None:
        return
    await book.async_set(msg["on"])
    connection.send_result(msg["id"], await book.async_answer(False))
