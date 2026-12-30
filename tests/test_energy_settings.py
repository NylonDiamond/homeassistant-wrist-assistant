"""The Energy settings an app is given (``energy_settings.py``): as Home
Assistant keeps them, without what the device's user may not read."""

from __future__ import annotations

import asyncio
import copy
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

# The same home on Home Assistant 2027.1, with what the form from before had no
# name for: a gas producer, a store of heat, and a resource of later.
NEW = {
    "sources": [
        {**DATA["energy_sources"][0], "resource": "electricity", "type": "meter"},
        {"resource": "gas", "type": "production", "stat_energy_from": "sensor.biogas"},
        {**DATA["energy_sources"][2], "resource": "electricity", "type": "production"},
        {"resource": "electricity", "type": "storage", "stat_energy_from": "sensor.out", "stat_energy_to": "sensor.in",
         "rate_config": {"stat_rate_inverted": "sensor.battery"}},
        {"resource": "electricity", "type": "storage", "stat_energy_from_solar": "sensor.sun_in", "stat_energy_to_home": "sensor.home_out",
         "stat_rate": "sensor.net", "rate_config": {"stat_rate_from_solar": "sensor.sun_w", "stat_rate_to_home": "sensor.home_w"},
         "entity_capacity": "sensor.size"},
        {"resource": "heat", "type": "storage", "stat_energy_from": "sensor.tank"},
        {"resource": "electricity", "type": "home", "stat_energy_to": "sensor.house"},
        {"resource": "water", "type": "meter", "stat_energy_from": "sensor.water", "stat_rate": "sensor.flow"},
        {"resource": "gas", "type": "meter", "stat_energy_from": "sensor.gas", "stat_cost": "sensor.gas_cost"},
        {"resource": "heat", "type": "meter", "stat_energy_from": "sensor.heat"},
        {"type": "meter", "stat_energy_from": "sensor.of_nothing"},
        "broken",
    ],
    "devices": [
        {"resource": "electricity", **DATA["device_consumption"][0]},
        {"resource": "water", "stat_consumption": "sensor.shower", "stat_rate": "sensor.shower_flow"},
        {"resource": "steam", "stat_consumption": "sensor.boiler"},
        {"resource": "electricity", **DATA["device_consumption"][1]},
    ],
    "fixed_costs": [],
}
BEFORE = {
    "energy_sources": [
        *(DATA["energy_sources"][at] for at in (0, 2, 3, 4)),
        {"type": "home", "stat_energy_to": "sensor.house"},
        {"type": "water", "stat_energy_from": "sensor.water", "stat_rate": "sensor.flow"},
        {"type": "gas", "stat_energy_from": "sensor.gas", "stat_cost": "sensor.gas_cost"},
        {"type": "heat", "stat_energy_from": "sensor.heat"},
    ],
    "device_consumption": DATA["device_consumption"],
    "device_consumption_gas": [],
    "device_consumption_water": [{"stat_consumption": "sensor.shower", "stat_rate": "sensor.shower_flow"}],
    "device_consumption_heat": [],
    "fixed_costs": [],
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


def test_either_form_is_read_as_the_one_from_before() -> None:
    held = copy.deepcopy(NEW)
    assert es.as_before(held) == BEFORE
    assert held == NEW, "what Home Assistant holds stays as it is"
    assert es.as_before(DATA) == DATA and es.as_before(BEFORE) == BEFORE
    # With both, as its websocket answers, what is there is taken.
    assert es.as_before({**NEW, **BEFORE}) == BEFORE
    assert es.as_before({"sources": [], "devices": []}) == {
        "energy_sources": [], "device_consumption": [], "device_consumption_gas": [],
        "device_consumption_water": [], "device_consumption_heat": [],
    }
    assert es.as_before({"sources": None, "devices": "x"}) == {}
    assert es.as_before(None) is None and es.as_before([]) is None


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


def test_the_reply_of_2027_1(ask, monkeypatch) -> None:
    monkeypatch.setattr(_Manager, "data", NEW)
    assert ask()["energy"] == BEFORE
    assert ask()["cost_sensors"] == {"sensor.grid_in": "sensor.grid_in_cost", "sensor.tv": "sensor.tv_cost"}
    kept = ask(hidden=("sensor.price", "sensor.battery", "sensor.oven", "sensor.water", "sensor.flow"))["energy"]
    assert "entity_energy_price" not in kept["energy_sources"][0] and "power_config" not in kept["energy_sources"][2]
    assert "water" not in {row["type"] for row in kept["energy_sources"]}
    assert kept["device_consumption"] == [DATA["device_consumption"][0]]


def test_nobody_reads_nothing_and_no_energy_is_null(ask, monkeypatch) -> None:
    reply = ask(user=False)
    assert reply["cost_sensors"] == {}
    assert "sensor." not in str(reply["energy"]["energy_sources"])
    assert reply["energy"]["device_consumption"] == []
    assert ask(data={}) == {"energy": None, "cost_sensors": {}}
    monkeypatch.setattr(_Manager, "data", None)
    assert ask()["energy"] is None
