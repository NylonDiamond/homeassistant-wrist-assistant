"""The list of the home on a real Home Assistant: a rename, a new area and a thing
that goes make a new one, and a person who may not read a thing does not get it.
Skipped where Home Assistant is not installed.
"""

from __future__ import annotations

import asyncio
import importlib
import socket
import sys
import types
from importlib import metadata
from pathlib import Path

import pytest

try:
    metadata.version("homeassistant")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_entity_index_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
ei = importlib.import_module(f"{_PKG}.entity_index")

CONFIG = """
http:
  server_host: 127.0.0.1
  server_port: {port}
input_boolean:
  a:
    name: Plug
scene:
  - name: Evening
    entities:
      input_boolean.a: "on"
template:
  - switch:
      - name: Heater
        unique_id: heater
        turn_on: []
        turn_off: []
"""


def test_the_list_follows_the_home(tmp_path):
    from homeassistant import block_async_io, bootstrap, runner
    from homeassistant.auth.models import Group
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        port = one.getsockname()[1]
    (tmp_path / "configuration.yaml").write_text(CONFIG.format(port=port))

    async def go():
        block_async_io.enable = lambda: None
        hass = await bootstrap.async_setup_hass(runner.RuntimeConfig(
            config_dir=str(tmp_path), skip_pip=False, log_no_color=True, log_rotate_days=None,
        ))
        assert hass is not None and not hass.config.recovery_mode
        await hass.async_start()
        await hass.async_block_till_done()
        try:
            stop = ei.async_follow(hass)
            first = await ei.async_entity_index(hass, None, None)
            rows = {row[0]: row for row in first["entities"]}
            assert rows["switch.heater"][1:3] == ["Heater", ""]
            assert rows["scene.evening"][1] == "Evening"
            assert await ei.async_entity_index(hass, first["hash"], None) == {"unchanged": True, "on": []}
            assert first["on"] == []

            # A state is no change of the home.
            hass.states.async_set("input_boolean.a", "on", hass.states.get("input_boolean.a").attributes)
            hass.states.async_set("switch.heater", "on", hass.states.get("switch.heater").attributes)
            await hass.async_block_till_done()
            assert hass.data[ei.DATA_KEY] is not None
            assert await ei.async_entity_index(hass, first["hash"], None) == {"unchanged": True, "on": ["switch.heater"]}

            kitchen = ar.async_get(hass).async_create("Kitchen")
            er.async_get(hass).async_update_entity("switch.heater", name="Kettle", area_id=kitchen.id)
            await hass.async_block_till_done()
            second = await ei.async_entity_index(hass, first["hash"], None)
            assert ["switch.heater", "Kettle", kitchen.id, ""] in second["entities"]
            assert second["areas"] == [{"id": kitchen.id, "name": "Kitchen"}]

            hass.states.async_remove("input_boolean.a")
            await hass.async_block_till_done()
            third = await ei.async_entity_index(hass, second["hash"], None)
            assert "input_boolean.a" not in [row[0] for row in third["entities"]]

            # Somebody who may read one thing only, and no room but its own. The first user is the owner.
            ar.async_get(hass).async_create("Attic")
            await hass.async_block_till_done()
            await hass.auth.async_create_user("Ann")
            group = {"id": "one", "name": "One", "policy": {"entities": {"entity_ids": {"switch.heater": {"read": True}}}}}
            hass.auth._store._groups["one"] = Group(**group)
            user = await hass.auth.async_create_user("Kid", group_ids=["one"])
            mine = await ei.async_entity_index(hass, None, user.id)
            assert [row[0] for row in mine["entities"]] == ["switch.heater"]
            assert mine["areas"] == [{"id": kitchen.id, "name": "Kitchen"}]
            assert mine["hash"] != third["hash"]
            assert (await ei.async_entity_index(hass, mine["hash"], user.id)).get("unchanged") is True

            stop()
            assert ei.DATA_KEY not in hass.data
        finally:
            await hass.async_stop(force=True)

    asyncio.run(asyncio.wait_for(go(), 300))
