"""Habits on a real Home Assistant: two weeks read from its own recorder, with
who did what taken from the contexts it kept. Skipped where Home Assistant is
not installed.
"""

from __future__ import annotations

import asyncio
import importlib
import socket
import sys
import types
from datetime import timedelta
from importlib import metadata
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest

try:
    metadata.version("homeassistant")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_habits_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
_const = types.ModuleType(f"{_PKG}.const")
_const.DOMAIN = "wrist_assistant"
sys.modules[f"{_PKG}.const"] = _const
book_module = importlib.import_module(f"{_PKG}.habits_book")

CONFIG = """
homeassistant:
  latitude: 40.0
  longitude: -105.0
  time_zone: America/Denver
http:
  server_host: 127.0.0.1
  server_port: {port}
recorder:
  commit_interval: 0
  purge_keep_days: 30
"""
DAYS = 16
JITTER = [0, 240, -300, 420, -120, 540, -480, 60, 300, -60, 180, -360, 480, -240, 200, -150]


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    from homeassistant import block_async_io, bootstrap, runner
    from homeassistant.components.recorder import get_instance
    from homeassistant.core import Context
    from homeassistant.util import dt as dt_util
    from sqlalchemy import text

    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        port = one.getsockname()[1]
    folder = tmp_path_factory.mktemp("home")
    (folder / "configuration.yaml").write_text(CONFIG.format(port=port))
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    dt_util.set_default_time_zone(ZoneInfo("America/Denver"))
    today = dt_util.start_of_local_day()

    def move(recorder, states, events):
        """Moves what was recorded to the times the test wants, in order."""
        with recorder.get_session() as session:
            for entity_id, times in states.items():
                ids = [row[0] for row in session.execute(text(
                    "select s.state_id from states s join states_meta m on s.metadata_id = m.metadata_id "
                    "where m.entity_id = :one order by s.state_id"), {"one": entity_id})]
                assert len(ids) == len(times), (entity_id, len(ids), len(times))
                for state_id, when in zip(ids, times, strict=True):
                    session.execute(text("update states set last_updated_ts = :at, last_changed_ts = null, "
                                         "last_reported_ts = null where state_id = :one"), {"at": when, "one": state_id})
            ids = [row[0] for row in session.execute(text(
                "select e.event_id from events e join event_types t on e.event_type_id = t.event_type_id "
                "where t.event_type = 'automation_triggered' order by e.event_id"))]
            assert len(ids) == len(events)
            for event_id, when in zip(ids, events, strict=True):
                session.execute(text("update events set time_fired_ts = :at where event_id = :one"), {"at": when, "one": event_id})
            session.commit()

    async def begin():
        block_async_io.enable = lambda: None
        hass = await bootstrap.async_setup_hass(runner.RuntimeConfig(
            config_dir=str(folder), skip_pip=False, log_no_color=True, log_rotate_days=None,
        ))
        assert hass is not None and not hass.config.recovery_mode
        await hass.async_start()
        await hass.async_block_till_done()
        ann = (await hass.auth.async_create_user("Ann", group_ids=["system-users"])).id

        states: dict[str, list[float]] = {}
        events: list[float] = []

        def put(entity_id, state, when, context=None):
            hass.states.async_set(entity_id, state, {"friendly_name": entity_id.split(".")[1].title()}, context=context)
            states.setdefault(entity_id, []).append(when)

        def triggered(source, when):
            context = Context()
            hass.bus.async_fire("automation_triggered", {"name": "x", "entity_id": "automation.x", "source": source}, context=context)
            events.append(when)
            return context

        first = (today - timedelta(days=DAYS)).timestamp()
        for item in ("light.person", "light.remote", "light.motion", "light.clock"):
            put(item, "off", first - 3600)
        for n in range(DAYS):
            midnight = dt_util.start_of_local_day(today - timedelta(days=DAYS - n, hours=-12)).timestamp()
            on, off = midnight + 18 * 3600 + 400 * (n % 5), midnight + 22 * 3600 + JITTER[n]
            put("light.person", "on", on, Context(user_id=ann))
            put("light.person", "off", off, Context(user_id=ann))
            put("light.remote", "on", on + 1000, triggered("mqtt topic zigbee2mqtt/Remote/action", on + 1000))
            put("light.remote", "off", off + 1500, triggered("mqtt topic zigbee2mqtt/Remote/action", off + 1500))
            put("light.motion", "on", on + 2000, triggered("state of binary_sensor.hall_occupancy", on + 2000))
            put("light.motion", "off", off - 1500, triggered("state of binary_sensor.hall_occupancy", off - 1500))
            put("light.clock", "on", midnight + 20 * 3600 + 1)
            put("light.clock", "off", midnight + 21 * 3600 + 1)
            await hass.async_block_till_done()
        recorder = get_instance(hass)
        await recorder.async_block_till_done()
        await recorder.async_add_executor_job(move, recorder, states, events)
        # Home Assistant reads this from its database when it starts.
        recorder.states_manager._oldest_ts = first - 3600
        return hass

    hass = loop.run_until_complete(asyncio.wait_for(begin(), 300))

    def run(work):
        return loop.run_until_complete(asyncio.wait_for(work, 120))

    yield SimpleNamespace(hass=hass, run=run, book=lambda: book_module.HabitBook(hass))
    loop.run_until_complete(hass.async_stop(force=True))


def _named(reply):
    return {(name, done["goal"]): habit for habit in reply["habits"] for done in habit["does"] for name in done["names"]}


def test_a_look_keeps_nothing(home) -> None:
    book = home.book()
    reply = home.run(book.async_answer(True))
    # The days the clock changes are left out.
    assert reply["on"] is False and reply["ready"] is True and DAYS - 1 <= reply["days"] <= DAYS
    found = _named(reply)
    assert {name for name, _goal in found} == {"Person", "Remote"}
    off = found["Person", "off"]
    assert abs(off["at"] - 22 * 3600) <= 600
    assert off["wrong"] == 0
    assert reply["left_out"]["schedule"] >= 1
    assert home.run(book._store.async_load()) is None


def test_on_keeps_days_and_off_forgets_them(home) -> None:
    book = home.book()
    assert home.run(book.async_answer(False))["days"] == 0
    home.run(book.async_set(True))
    again = home.book()
    home.run(again.async_load())
    reply = home.run(again.async_answer(False))
    assert reply["on"] is True and {name for name, _goal in _named(reply)} == {"Person", "Remote"}
    held = home.run(again._store.async_load())
    assert "user" not in str(held).lower()
    # A second night has nothing new to read.
    assert home.run(again._async_days(again._days)) == []
    home.run(again.async_set(False))
    last = home.book()
    home.run(last.async_load())
    assert last.is_on is False and home.run(last.async_answer(False))["days"] == 0
