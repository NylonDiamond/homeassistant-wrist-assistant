"""The Energy settings an app is given (``energy_settings.py``): as Home
Assistant keeps them, without what the device's user may not read."""

from __future__ import annotations

import asyncio
import importlib.util
import sys
import types
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "energy_settings.py"
_SPEC = importlib.util.spec_from_file_location("wa_energy_settings_test", _PATH)
es = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(es)

DATA = {
    "energy_sources": [
        {
            "type": "grid", "stat_energy_from": "sensor.grid_in", "stat_energy_to": "sensor.grid_out",
            "stat_cost": None, "entity_energy_price": "sensor.price", "number_energy_price": None,
            "stat_rate": "sensor.grid_power", "cost_adjustment_day": 0,
        },
        # As rows were before Home Assistant 2026.
        {"type": "grid", "flow_from": [{"stat_energy_from": "sensor.old_in"}], "flow_to": []},
        {"type": "solar", "stat_energy_from": "energy:sun", "config_entry_solar_forecast": ["a.b"]},
        {"type": "battery", "stat_energy_from": "sensor.out", "stat_energy_to": "sensor.in",
         "power_config": {"stat_rate_inverted": "sensor.battery"}},
        # Measured per direction, since Home Assistant 2026.12.
        {"type": "battery", "stat_energy_from_solar": "sensor.sun_in", "stat_energy_to_home": "sensor.home_out",
         "stat_rate": "sensor.net", "power_config": {"stat_rate_from_solar": "sensor.sun_w", "stat_rate_to_home": "sensor.home_w"},
         "entity_capacity": "sensor.size"},
    ],
    "device_consumption": [
        {"stat_consumption": "sensor.tv", "name": "sensor.tv", "included_in_stat": "sensor.room"},
        {"stat_consumption": "sensor.oven"},
    ],
    "device_consumption_water": [],
}


def _but(*hidden):
    return lambda entity_id: entity_id not in hidden


def test_all_of_it_is_there_as_it_is_kept() -> None:
    assert es.readable_settings(DATA, _but()) == DATA
    assert es.readable_settings(None, _but()) is None


def test_what_may_not_be_read_is_not_there() -> None:
    kept = es.readable_settings(DATA, _but("sensor.price", "sensor.old_in", "sensor.oven", "sensor.room", "sensor.battery", "sensor.home_out"))
    grid, sun, battery, ways = kept["energy_sources"]
    assert "entity_energy_price" not in grid and grid["stat_energy_from"] == "sensor.grid_in"
    assert sun == DATA["energy_sources"][2]
    assert "power_config" not in battery and battery["stat_energy_from"] == "sensor.out"
    assert ways == {key: value for key, value in DATA["energy_sources"][4].items() if key != "stat_energy_to_home"}
    assert kept["device_consumption"] == [{"stat_consumption": "sensor.tv", "name": "sensor.tv"}]


class _Manager:
    data = DATA


@pytest.fixture
def ask(monkeypatch):
    def stub(name, **attrs):
        module = types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)

    async def async_get_manager(_hass):
        return _Manager

    for name in (
        "homeassistant", "homeassistant.auth", "homeassistant.auth.permissions",
        "homeassistant.components", "homeassistant.components.energy",
    ):
        stub(name)
    stub("homeassistant.auth.permissions.const", POLICY_READ="read")
    stub("homeassistant.components.energy.data", async_get_manager=async_get_manager)

    def run(user_id="u", hidden=(), user=True, data=None):
        async def async_get_user(_user_id):
            check = lambda entity_id, policy: policy == "read" and entity_id not in hidden  # noqa: E731
            return types.SimpleNamespace(permissions=types.SimpleNamespace(check_entity=check)) if user else None

        hass = types.SimpleNamespace(
            auth=types.SimpleNamespace(async_get_user=async_get_user),
            data={"energy": {"cost_sensors": {"sensor.grid_in": "sensor.grid_in_cost", "sensor.tv": "sensor.tv_cost"}}}
            if data is None else data,
        )
        return asyncio.run(es.async_energy_settings(hass, user_id))

    return run


def test_the_reply(ask) -> None:
    reply = ask()
    assert reply["energy"] == DATA
    assert reply["cost_sensors"] == {"sensor.grid_in": "sensor.grid_in_cost", "sensor.tv": "sensor.tv_cost"}
    assert ask(user_id=None) == reply
    assert ask(hidden=("sensor.tv_cost", "sensor.grid_in"))["cost_sensors"] == {}


def test_nobody_reads_nothing_and_no_energy_is_null(ask, monkeypatch) -> None:
    reply = ask(user=False)
    assert reply["cost_sensors"] == {}
    assert "sensor." not in str(reply["energy"]["energy_sources"])
    assert reply["energy"]["device_consumption"] == []
    assert ask(data={}) == {"energy": None, "cost_sensors": {}}
    monkeypatch.setattr(_Manager, "data", None)
    assert ask()["energy"] is None
