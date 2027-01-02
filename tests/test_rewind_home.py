"""Rewind on a real Home Assistant: a day read from its own recorder, with how a
thing was at the start of the day, its brightness, its marks and its people.
Skipped where Home Assistant is not installed.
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
_PKG = "wa_rewind_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
_const = types.ModuleType(f"{_PKG}.const")
_const.DOMAIN = "wrist_assistant"
sys.modules[f"{_PKG}.const"] = _const
rw = importlib.import_module(f"{_PKG}.rewind")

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
"""


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    from homeassistant import block_async_io, bootstrap, runner
    from homeassistant.components.recorder import get_instance
    from homeassistant.util import dt as dt_util
    from sqlalchemy import text

    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        port = one.getsockname()[1]
    folder = tmp_path_factory.mktemp("home")
    (folder / "configuration.yaml").write_text(CONFIG.format(port=port))
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    # Before Home Assistant reads it from its settings.
    dt_util.set_default_time_zone(ZoneInfo("America/Denver"))
    now = dt_util.utcnow()
    today = dt_util.start_of_local_day()
    # Yesterday: a whole day, whatever the time is now.
    start = dt_util.start_of_local_day(today - timedelta(hours=12))

    def rows(hass, recorder, changes):
        """Moves the recorded states to the times the test wants."""
        with recorder.get_session() as session:
            for entity_id, times in changes.items():
                ids = [row[0] for row in session.execute(text(
                    "select s.state_id from states s join states_meta m on s.metadata_id = m.metadata_id "
                    "where m.entity_id = :one order by s.state_id"), {"one": entity_id})]
                assert len(ids) == len(times), (entity_id, ids)
                for state_id, when in zip(ids, times, strict=True):
                    session.execute(text(
                        "update states set last_updated_ts = :at, last_changed_ts = null, last_reported_ts = null "
                        "where state_id = :one"), {"at": when.timestamp(), "one": state_id})
            session.commit()

    async def begin():
        block_async_io.enable = lambda: None
        hass = await bootstrap.async_setup_hass(runner.RuntimeConfig(
            config_dir=str(folder), skip_pip=False, log_no_color=True, log_rotate_days=None,
        ))
        assert hass is not None and not hass.config.recovery_mode
        await hass.async_start()
        await hass.async_block_till_done()
        owner = await hass.auth.async_create_user("Ann", group_ids=["system-users"])
        guest = await hass.auth.async_create_user("Guest", group_ids=[])

        def put(entity_id, *states):
            for state, attributes in states:
                hass.states.async_set(entity_id, state, attributes)

        put("light.a", ("on", {"brightness": 102, "friendly_name": "Lamp"}), ("on", {"brightness": 255, "friendly_name": "Lamp"}),
            ("off", {"friendly_name": "Lamp"}))
        door = {"device_class": "door", "friendly_name": "Back Door"}
        put("binary_sensor.door", ("off", door), ("on", door), ("off", door))
        put("person.ann", ("home", {"friendly_name": "Ann"}), ("not_home", {"friendly_name": "Ann"}))
        put("lock.never", ("locked", {}))
        await hass.async_block_till_done()
        recorder = get_instance(hass)
        await recorder.async_block_till_done()
        before = start - timedelta(hours=3)
        await recorder.async_add_executor_job(rows, hass, recorder, {
            "light.a": [before, start + timedelta(hours=2), start + timedelta(hours=5)],
            "binary_sensor.door": [before, start + timedelta(hours=2, minutes=14), start + timedelta(hours=2, minutes=20)],
            "person.ann": [before, start + timedelta(hours=8)],
            "lock.never": [now],
        })
        # Home Assistant reads this from its database when it starts.
        recorder.states_manager._oldest_ts = before.timestamp()
        return hass, owner.id, guest.id

    hass, owner, guest = loop.run_until_complete(asyncio.wait_for(begin(), 300))
    day = dt_util.as_local(start).date().isoformat()

    def ask(user_id=owner, entity_ids=("light.a", "binary_sensor.door", "lock.never")):
        return loop.run_until_complete(rw.async_rewind(hass, {"entity_ids": list(entity_ids), "day": day}, user_id))

    yield SimpleNamespace(ask=ask, start=int(start.timestamp()), guest=guest)
    loop.run_until_complete(hass.async_stop(force=True))


def test_a_lamp_starts_as_it_was_before_the_day(home) -> None:
    found = home.ask()["things"]["light.a"]
    assert [(row[0], row[1]) for row in found] == [
        (home.start, "on"), (home.start + 2 * 3600, "on"), (home.start + 5 * 3600, "off"),
    ]
    assert found[0][2]["brightness"] == 102
    assert found[1][2]["brightness"] == 255


def test_a_door_has_its_marks(home) -> None:
    marks = [one for one in home.ask()["marks"] if one["entity_id"] == "binary_sensor.door"]
    assert [one["t"] for one in marks] == [home.start + 8040]
    assert "open" in marks[0]["what"].lower()


def test_a_thing_from_today_is_not_in_yesterday(home) -> None:
    assert "lock.never" not in home.ask()["things"]


def test_people_and_the_sun(home) -> None:
    reply = home.ask()
    (ann,) = [one for one in reply["people"] if one["entity_id"] == "person.ann"]
    assert [span[0] for span in ann["spans"]] == [home.start, home.start + 8 * 3600]
    assert reply["time_zone"] == "America/Denver"
    assert len(reply["sun"]) > 90


def test_who_may_not_read_gets_nothing(home) -> None:
    reply = home.ask(user_id=home.guest)
    assert reply["things"] == {} and reply["marks"] == [] and reply["people"] == []
