"""The DeviceInfo of a paired watch in Home Assistant's own device registry.

On any Home Assistant, the oldest ``hacs.json`` allows and the newest: what
``build_device_info`` makes is registered as an entity's device is, and the
name comes out right. Nothing on the way may use what Home Assistant has
deprecated. Skipped without Home Assistant, as ``test_child_devices_home.py``
is, which says how to get one. For the oldest:

    uv venv --python 3.12 /tmp/old && VIRTUAL_ENV=/tmp/old uv pip install homeassistant==2024.8.0 "josepy<2" -r tests/requirements.txt
    /tmp/old/bin/python -m pytest tests/test_device_info_home.py
"""

from __future__ import annotations

import asyncio
import base64
import importlib
import inspect
import sys
import types
from importlib import metadata
from pathlib import Path

import pytest

try:
    metadata.version("homeassistant")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

from homeassistant import config_entries as ce
from homeassistant import loader
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import frame

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_device_info_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package

SECRET = base64.b64encode(b"s" * 32).decode("ascii")
WATCH = "0123456789abcdef"


def _entry() -> ce.ConfigEntry:
    """A config entry, with only the arguments this Home Assistant knows."""
    given = {
        "data": {}, "discovery_keys": types.MappingProxyType({}), "domain": "wrist_assistant", "minor_version": 1,
        "options": {}, "source": "user", "subentries_data": (), "title": "HouseLit", "unique_id": None, "version": 1,
    }
    known = inspect.signature(ce.ConfigEntry.__init__).parameters
    return ce.ConfigEntry(**{key: value for key, value in given.items() if key in known})


def test_a_paired_watch_keeps_its_name_and_a_persons(tmp_path, monkeypatch) -> None:
    reports: list[str] = []
    if hasattr(dr, "report_usage"):
        monkeypatch.setattr(dr, "report_usage", lambda what, **_: reports.append(what))
    mod = importlib.import_module(f"{_PKG}.widget_secret_store")

    async def run() -> None:
        hass = HomeAssistant(str(tmp_path))
        if hasattr(frame, "async_setup"):
            frame.async_setup(hass)
        loader.async_setup(hass)
        hass.config_entries = ce.ConfigEntries(hass, {})
        await hass.config_entries.async_initialize()
        for registry in (dr, er):
            if hasattr(registry, "async_setup"):
                registry.async_setup(hass)
            await registry.async_load(hass, **(
                {"load_empty": True} if "load_empty" in inspect.signature(registry.async_load).parameters else {}
            ))
        entry = _entry()
        hass.config_entries._entries[entry.entry_id] = entry  # noqa: SLF001
        devices = dr.async_get(hass)
        hub = ("wrist_assistant", entry.entry_id)
        hub_id = devices.async_get_or_create(config_entry_id=entry.entry_id, identifiers={hub}, name="HouseLit").id
        store = mod.WidgetSecretStore(hass)

        def shown():
            """The device after an entity of the watch is added, as the
            entity platform does it."""
            info = mod.build_device_info(store, WATCH, kind="watch", via_device=hub, hass=hass)
            assert isinstance(info, dict if dr.DeviceInfo.__base__ is dict else dr.DeviceInfo)
            if hasattr(devices, "async_get_or_create_from_info"):
                return devices.async_get_or_create_from_info(
                    config_entry_id=entry.entry_id, config_subentry_id=None, device_info=info
                )
            return devices.async_get_or_create(config_entry_id=entry.entry_id, **info)

        store.register(WATCH, SECRET, None)
        device = shown()
        assert (device.name, device.model, device.via_device_id) == ("Watch 01234567", "Apple Watch", hub_id)
        store.register(WATCH, SECRET, None, device_name="Jesse's Apple Watch")
        assert shown().name == "Jesse's Apple Watch"
        # Renamed by a person: the name under theirs stays, neither replaced
        # by the next one the app reports nor erased.
        devices.async_update_device(device.id, name_by_user="Kitchen watch")
        store.register(WATCH, SECRET, None, device_name="Apple Watch")
        device = shown()
        assert (device.name_by_user, device.name) == ("Kitchen watch", "Jesse's Apple Watch")
        # The rename taken back: the app's own name again.
        devices.async_update_device(device.id, name_by_user=None)
        assert shown().name == "Apple Watch"
        await hass.async_stop(force=True)

    asyncio.run(asyncio.wait_for(run(), 60))
    assert reports == []
