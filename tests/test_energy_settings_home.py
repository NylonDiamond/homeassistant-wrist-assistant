"""The Energy settings with Home Assistant's own energy code: saved through
its websocket and its manager, and read by the two places that take them from
that manager (``energy_get`` and the ready-made pages).

Since Home Assistant 2027.1 the manager keeps them in another form. Both places
must give what the websocket answers in the form from before, on either.

Home Assistant is no part of the test requirements, so these are skipped
without it, and before 2026.12, which has no battery measured per direction. To
run them (the last three are what its recorder needs):

    uv venv --python 3.14 /tmp/ha && VIRTUAL_ENV=/tmp/ha uv pip install homeassistant -r tests/requirements.txt \\
        sqlalchemy fnv-hash-fast psutil-home-assistant
    /tmp/ha/bin/python -m pytest tests/test_energy_settings_home.py
"""

from __future__ import annotations

import asyncio
import copy
import importlib
import json
import sys
import types
from importlib import metadata
from pathlib import Path
from types import SimpleNamespace

import pytest

try:
    _VERSION = tuple(int(part) for part in metadata.version("homeassistant").split(".")[:2])
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)
if _VERSION < (2026, 12):
    pytest.skip("this Home Assistant has no battery measured per direction", allow_module_level=True)
pytest.importorskip("sqlalchemy")

from homeassistant import config_entries as ce
from homeassistant import loader
from homeassistant.components.energy import data as energy_data
from homeassistant.components.energy import websocket_api as energy_ws
from homeassistant.core import HomeAssistant
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import floor_registry as fr
from homeassistant.helpers import frame
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers import label_registry as lr

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_energy_settings_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
es, ready, live_home = (importlib.import_module(f"{_PKG}.{name}") for name in ("energy_settings", "ready_page", "live_home"))

IS_NEW = "sources" in energy_data.EnergyManager.default_preferences()
LISTS = ("energy_sources", "device_consumption", "device_consumption_water", "device_consumption_gas")
SETTINGS = {
    "energy_sources": [
        {"type": "grid", "stat_energy_from": "sensor.day", "stat_energy_to": "sensor.sold", "stat_cost": "sensor.day_cost",
         "entity_energy_price": "sensor.price", "number_energy_price_export": 0.07, "stat_rate": "sensor.grid_now"},
        {"type": "grid", "stat_energy_from": "sensor.night", "number_energy_price": 0.1,
         "power_config": {"stat_rate_from": "sensor.night_in", "stat_rate_to": "sensor.night_out"}},
        {"type": "solar", "stat_energy_from": "sensor.sun", "stat_rate": "sensor.sun_now", "config_entry_solar_forecast": None},
        {"type": "battery", "stat_energy_from": "sensor.out", "stat_energy_to": "sensor.in", "stat_soc": "sensor.level", "capacity": 13.5,
         "power_config": {"stat_rate": "sensor.battery_now"}},
        {"type": "battery", "stat_energy_from_solar": "sensor.sun_in", "stat_energy_to_home": "sensor.home_out",
         "power_config": {"stat_rate_from_solar": "sensor.sun_w", "stat_rate_to_home": "sensor.home_w"}, "entity_capacity": "sensor.size"},
        {"type": "home", "stat_energy_to": "sensor.house", "stat_rate": "sensor.house_now"},
        {"type": "water", "stat_energy_from": "sensor.water", "stat_rate": "sensor.flow", "stat_cost": "sensor.water_cost"},
        {"type": "gas", "stat_energy_from": "sensor.gas", "entity_energy_price": "sensor.gas_price"},
    ],
    "device_consumption": [
        {"stat_consumption": "sensor.oven", "stat_rate": "sensor.oven_now", "name": "Oven"},
        {"stat_consumption": "sensor.plug", "stat_rate": "sensor.plug_now", "included_in_stat": "sensor.oven"},
    ],
    "device_consumption_water": [{"stat_consumption": "sensor.shower", "stat_rate": "sensor.shower_flow"}],
}
ROLES = {
    "meter": ["sensor.day", "sensor.night"], "water": ["sensor.water"], "gas": ["sensor.gas"],
    "cost": ["sensor.day_cost", "sensor.water_cost"], "price": ["sensor.price"],
    "solar": ["sensor.sun_now"], "devices": ["sensor.oven_now", "sensor.plug_now"], "lines": ["sensor.oven"],
}


@pytest.fixture
def home(tmp_path):
    """A Home Assistant with its registries and the energy websocket. ``stored``
    puts a settings file there before the manager is made."""
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    async def start():
        hass = HomeAssistant(str(tmp_path))
        frame.async_setup(hass)
        loader.async_setup(hass)
        hass.config_entries = ce.ConfigEntries(hass, {})
        await hass.config_entries.async_initialize()
        for registry in (ar, dr, er, fr, ir, lr):
            if hasattr(registry, "async_setup"):
                registry.async_setup(hass)
            await registry.async_load(hass, load_empty=True)
        hass.data["energy"] = {"cost_sensors": {"sensor.night": "sensor.night_cost"}, "fixed_cost_sensors": {}}
        energy_ws.async_setup(hass)
        return hass

    hass = loop.run_until_complete(asyncio.wait_for(start(), 60))
    hidden: set[str] = set()

    async def async_get_user(_user_id):
        return SimpleNamespace(permissions=SimpleNamespace(check_entity=lambda entity_id, _policy: entity_id not in hidden))

    hass.auth = SimpleNamespace(async_get_user=async_get_user)

    def ask(kind, **said):
        """A message of the websocket, checked by the schema of its command."""
        answers = []
        handler, schema = hass.data["websocket_api"][kind]
        message = {"id": 1, "type": kind, **copy.deepcopy(said)}
        connection = SimpleNamespace(
            user=SimpleNamespace(is_admin=True, id="u"), context=lambda _msg: None,
            send_result=lambda _id, result=None: answers.append(result),
            send_error=lambda _id, *error: answers.append(AssertionError(error)),
            async_handle_exception=lambda _msg, error: answers.append(error),
        )

        async def run():
            handler(hass, connection, schema(message) if schema else message)
            await hass.async_block_till_done(wait_background_tasks=True)

        loop.run_until_complete(run())
        (answer,) = answers
        if isinstance(answer, Exception):
            raise answer
        return answer

    def stored(name, held):
        folder = tmp_path / ".storage"
        folder.mkdir(exist_ok=True)
        (folder / name).write_text(json.dumps(held))

    yield SimpleNamespace(
        hass=hass, ask=ask, hidden=hidden, stored=stored,
        manager=lambda: loop.run_until_complete(energy_data.async_get_manager(hass)),
        energy_get=lambda: loop.run_until_complete(es.async_energy_settings(hass, "u")),
    )
    loop.run_until_complete(hass.async_stop(force=True))
    loop.close()


def _check(home) -> None:
    """Both places find what the websocket answers, and leave the manager's
    own as it is."""
    before = copy.deepcopy(home.manager().data)
    said = home.ask("energy/get_prefs")
    assert len(said["energy_sources"]) == len(SETTINGS["energy_sources"])
    got = home.energy_get()
    page = ready._energy_settings(home.hass)
    for settings in (got["energy"], page):
        assert {key: settings[key] for key in LISTS} == {key: said[key] for key in LISTS}
        assert not settings.keys() & {"sources", "devices"}
    assert got["cost_sensors"] == {"sensor.night": "sensor.night_cost"}
    house = live_home.Home([], {}, [], [], page)
    assert house.energy and house.meters
    assert house.sources == {"grid", "solar", "battery", "home", "water", "gas"}
    for role, found in ROLES.items():
        assert house.energy_ids(role) == found, role
    # The second of each is a sensor Home Assistant makes and names itself.
    assert [house.energy_ids(role)[0] for role in ("grid", "battery")] == ["sensor.grid_now", "sensor.battery_now"]
    assert [len(house.energy_ids(role)) for role in ("grid", "battery")] == [2, 2]
    ways = got["energy"]["energy_sources"][4]
    assert ways["entity_capacity"] == "sensor.size" and ways["power_config"]["stat_rate_to_home"] == "sensor.home_w"
    assert home.manager().data == before


def test_saved_in_the_form_from_before(home) -> None:
    home.ask("energy/save_prefs", **SETTINGS)
    assert ("sources" in home.manager().data) is IS_NEW
    _check(home)


@pytest.mark.skipif(not IS_NEW, reason="before Home Assistant 2027.1")
def test_saved_in_the_new_form(home) -> None:
    kinds = {"grid": ("electricity", "meter"), "solar": ("electricity", "production"), "battery": ("electricity", "storage"),
             "home": ("electricity", "home"), "water": ("water", "meter"), "gas": ("gas", "meter")}
    sources = []
    for row in SETTINGS["energy_sources"]:
        row = {**row, **dict(zip(("resource", "type"), kinds[row["type"]], strict=True))}
        if "power_config" in row:
            row["rate_config"] = row.pop("power_config")
        sources.append(row)
    devices = [
        *({"resource": "electricity", **row} for row in SETTINGS["device_consumption"]),
        *({"resource": "water", **row} for row in SETTINGS["device_consumption_water"]),
    ]
    home.ask("energy/save_prefs", sources=sources, devices=devices)
    _check(home)


@pytest.mark.skipif(not IS_NEW, reason="before Home Assistant 2027.1")
def test_every_name_from_before_is_the_one_home_assistant_gives(home) -> None:
    """Whatever kind of source and device it can hold, both leave out the same."""
    from homeassistant.components.energy.resources import ENERGY_RESOURCES

    manager = home.manager()
    kinds = [(key, kind) for key, resource in ENERGY_RESOURCES.items() for kind in resource.source_schemas()]
    kinds += [("gas", "production"), ("steam", "meter")]
    manager.data = {
        "sources": [{"resource": key, "type": kind, "stat_energy_from": f"sensor.{key}_{kind}"} for key, kind in kinds],
        "devices": [{"resource": key, "stat_consumption": f"sensor.{key}"} for key in (*ENERGY_RESOURCES, "steam")],
        "fixed_costs": [],
    }
    said = home.ask("energy/get_prefs")
    want = {key: value for key, value in said.items() if key not in ("sources", "devices", "fixed_costs")}
    assert {key: value for key, value in es.as_before(manager.data).items() if key != "fixed_costs"} == want


def test_a_home_that_was_set_up_on_2026_12(home) -> None:
    """The file 2026.12 wrote, which 2027.1 brings into its own form."""
    home.stored("energy", {"version": 1, "minor_version": 5, "key": "energy", "data": {
        **copy.deepcopy(SETTINGS), "device_consumption_gas": [],
        "energy_sources": [
            {**({"stat_rate": f"sensor.made_{at}"} if at in (1, 4) else {"stat_rate": "sensor.battery_now"} if at == 3 else {}), **row}
            for at, row in enumerate(SETTINGS["energy_sources"])
        ],
    }})
    _check(home)


def test_what_the_person_may_not_read_is_left_out(home) -> None:
    home.ask("energy/save_prefs", **SETTINGS)
    home.hidden.update(("sensor.price", "sensor.night_cost", "sensor.sun", "sensor.sun_now", "sensor.sun_w", "sensor.plug", "sensor.plug_now"))
    got = home.energy_get()
    assert got["cost_sensors"] == {}
    sources = got["energy"]["energy_sources"]
    assert "entity_energy_price" not in sources[0] and sources[0]["stat_energy_from"] == "sensor.day"
    assert "solar" not in {row["type"] for row in sources}
    assert [row["stat_consumption"] for row in got["energy"]["device_consumption"]] == ["sensor.oven"]
    assert not home.hidden & {word for word in json.dumps(got).split('"')}
