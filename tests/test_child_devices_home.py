"""Child devices in Home Assistant's own registries.

Since Home Assistant 2026.9 a part of a product (an outlet of a power strip, a
cover of a dual module) can be a child device. One with no area of its own is
in its parent's area, and the registry leaves the child's ``area_id`` None.
Every place that asks which room a thing is in is asked here, on the real
area, device and entity registries: a child that inherits, a child with an area
of its own, and a child of a product with no area.

A child has no maker, model or version either. Home Assistant still answers
None with a warning, and stops in 2027.9, so every test here fails when one of
its registries reports a use of anything it has deprecated.

Home Assistant is no part of the test requirements, so these are skipped
without it, and on one from before child devices. To run them:

    uv venv --python 3.14 /tmp/ha && VIRTUAL_ENV=/tmp/ha uv pip install homeassistant -r tests/requirements.txt
    /tmp/ha/bin/python -m pytest tests/test_child_devices_home.py
"""

from __future__ import annotations

import asyncio
import importlib
import logging
import sys
import types
from importlib import metadata
from pathlib import Path
from types import SimpleNamespace

import pytest

try:
    metadata.version("homeassistant")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

from homeassistant import config_entries as ce
from homeassistant import loader
from homeassistant.core import HomeAssistant
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import floor_registry as fr
from homeassistant.helpers import frame
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers import label_registry as lr

if not hasattr(dr, "ChildDeviceEntry"):
    pytest.skip("this Home Assistant has no child devices", allow_module_level=True)

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_child_devices_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package


def _module(name: str):
    return importlib.import_module(f"{_PKG}.{name}")


# name: (its own area, its parent's area), and the room it is in.
PRODUCTS = {
    "inherits": (None, "Garage", "Garage"),
    "own": ("Porch", "Garage", "Porch"),
    "nowhere": (None, None, None),
}


@pytest.fixture
def home(tmp_path, monkeypatch):
    """A Home Assistant with its registries and nothing else running. The test
    fails when a registry reports a deprecated use."""
    reports: list[str] = []
    for registry in (ar, dr, er):
        if hasattr(registry, "report_usage"):
            monkeypatch.setattr(registry, "report_usage", lambda what, **_: reports.append(what))
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    async def start():
        hass = HomeAssistant(str(tmp_path))
        frame.async_setup(hass)
        loader.async_setup(hass)
        hass.config_entries = ce.ConfigEntries(hass, {})
        # The device registry waits for them.
        await hass.config_entries.async_initialize()
        for registry in (ar, dr, er, fr, ir, lr):
            if hasattr(registry, "async_setup"):
                registry.async_setup(hass)
            await registry.async_load(hass, load_empty=True)
        return hass

    hass = loop.run_until_complete(asyncio.wait_for(start(), 60))
    areas = ar.async_get(hass)
    for name in ("Garage", "Porch"):
        areas.async_create(name)
    entry = ce.ConfigEntry(
        data={}, discovery_keys=types.MappingProxyType({}), domain="shelly", minor_version=1, options={},
        source="user", subentries_data=(), title="Shelly", unique_id=None, version=1,
    )
    hass.config_entries._entries[entry.entry_id] = entry  # noqa: SLF001
    devices, entities = dr.async_get(hass), er.async_get(hass)

    def area_id(name):
        return areas.async_get_area_by_name(name).id if name else None

    made = {}

    async def fill():
        for key, (own, parents, _room) in PRODUCTS.items():
            parent = devices.async_get_or_create(
                config_entry_id=entry.entry_id, identifiers={("shelly", key)}, name=f"{key} product",
                manufacturer="Shelly", model="Plus 2PM",
            )
            devices.async_update_device(parent.id, area_id=area_id(parents))
            child = devices.async_get_or_create_child(
                config_entry_id=entry.entry_id, parent_device_id=parent.id,
                identifiers={("shelly", f"{key}-1")}, name=f"{key} part",
            )
            devices.async_update_child_device(child.id, area_id=area_id(own))
            made[key] = child.id

    loop.run_until_complete(fill())

    def add(entity_id, key, state="on", **attributes):
        """An entity of the child ``key``, or of no device but in the area
        named, with its state."""
        domain, name = entity_id.split(".")
        in_registry = entities.async_get_or_create(
            domain, "shelly", name, suggested_object_id=name, config_entry=entry, device_id=made.get(key),
            original_device_class=attributes.get("device_class"),
        )
        if key not in made:
            entities.async_update_entity(in_registry.entity_id, area_id=area_id(key))
        assert in_registry.entity_id == entity_id
        hass.states.async_set(entity_id, state, {"friendly_name": name.replace("_", " ").title(), **attributes})

    yield SimpleNamespace(
        hass=hass, run=loop.run_until_complete, add=add, area=area_id, children=made, entry=entry,
        name_of=lambda found: areas.async_get_area(found).name if found else None,
    )
    loop.run_until_complete(hass.async_stop(force=True))
    loop.close()
    assert reports == []


def test_the_registry_leaves_an_inherited_area_empty(home) -> None:
    child = dr.async_get(home.hass).async_get(home.children["inherits"])
    assert isinstance(child, dr.ChildDeviceEntry) and child.area_id is None


def test_the_room_of_a_device_is_the_one_home_assistant_says(home) -> None:
    lookup, devices = _module("device_lookup"), dr.async_get(home.hass)
    for key, (_own, _parents, room) in PRODUCTS.items():
        child = devices.async_get(home.children[key])
        for device in (child, devices.async_get(child.parent_device_id)):
            assert lookup.effective_area_id(devices, device) == dr.async_get_effective_area_id(home.hass, device)
        assert home.name_of(lookup.effective_area_id(devices, child)) == room


def test_the_areas_and_things_sent_to_the_apps(home) -> None:
    areas = _module("home_areas")
    for key in PRODUCTS:
        home.add(f"switch.{key}", key)
    rows = {row["id"]: row for row in areas.home_entities(home.hass)}
    assert {key: home.name_of(rows[f"switch.{key}"]["area_id"]) for key in PRODUCTS} == {
        key: room for key, (_own, _parents, room) in PRODUCTS.items()
    }
    assert {row["name"]: row["entity_ids"] for row in areas.home_areas(home.hass)} == {
        "Garage": ["switch.inherits"], "Porch": ["switch.own"],
    }


def test_the_room_page(home) -> None:
    room = _module("room")
    for key in PRODUCTS:
        home.add(f"switch.{key}", key)
    home.add("light.garage", "Garage")
    reply = home.run(room.async_room(home.hass, "switch.inherits", None))
    assert reply["area"]["name"] == "Garage"
    assert {thing["entity_id"] for thing in reply["things"]} == {"switch.inherits", "light.garage"}
    assert home.run(room.async_room(home.hass, "switch.nowhere", None))["area"] is None


def test_lock_up_counts_a_door_of_a_child(home) -> None:
    house = _module("house")
    for key in PRODUCTS:
        home.add(f"cover.{key}", key, "open", device_class="garage")
        home.add(f"binary_sensor.{key}", key, "on", device_class="door")
        home.add(f"lock.{key}", key, "unlocked")
    lockup = home.run(house.async_house(home.hass, True, None))["lockup"]
    assert {row["entity_id"] for row in lockup["things"]} == {"cover.inherits", "cover.own", "lock.inherits", "lock.own"}
    assert {row["entity_id"] for row in lockup["open"]} == {"binary_sensor.inherits", "binary_sensor.own"}
    # A thing in no room is still left to the person to add.
    assert {row["entity_id"] for row in lockup["all"] if row["rule"] == "out"} == {
        "cover.nowhere", "binary_sensor.nowhere", "lock.nowhere",
    }


def test_tell_me_finds_the_door_of_the_room(home) -> None:
    hooks = _module("tell_me_when").HassHooks(home.hass)
    for key in ("inherits", "nowhere"):
        home.add(f"binary_sensor.{key}", key, "on", device_class="garage_door")
    home.add("cover.big_door", "Garage", "open", device_class="garage")
    assert hooks.related("binary_sensor.inherits", "cover") == "cover.big_door"
    assert hooks.related("binary_sensor.nowhere", "cover") is None


def test_a_doorbell_finds_the_light_of_its_room(home, monkeypatch) -> None:
    doorbell = _module("doorbell")
    for key in ("inherits", "nowhere"):
        home.add(f"camera.{key}", key, "idle")
        home.add(f"event.{key}", key, "x", device_class="doorbell")
    home.add("light.porch_side", "Garage")
    home.add("light.den", "Porch")
    doorbells = doorbell.Doorbells(home.hass, reolink=SimpleNamespace())
    monkeypatch.setattr(doorbells, "_talks", lambda _camera: False)
    registry, devices = er.async_get(home.hass), dr.async_get(home.hass)
    for key, room, lights in (("inherits", "Garage", ["light.porch_side"]), ("nowhere", "", [])):
        entry, device = registry.async_get(f"camera.{key}"), devices.async_get(home.children[key])
        assert doorbells.find(f"camera.{key}") is not None
        assert doorbells._area_name(entry, device) == room  # noqa: SLF001
        assert [one for one, _name in doorbells._area_entities(entry, device, "light")] == lights  # noqa: SLF001


def test_home_check_names_the_room(home) -> None:
    check = _module("home_check")
    regs = check._Registries(home.hass)  # noqa: SLF001
    for key in PRODUCTS:
        home.add(f"sensor.{key}_battery", key, "3", device_class="battery", unit_of_measurement="%")
    rows = check._battery_rows(home.hass, regs, lambda _entity: True)  # noqa: SLF001
    assert {row["entity_id"].removeprefix("sensor.").removesuffix("_battery"): row["area"] for row in rows} == {
        key: room for key, (_own, _parents, room) in PRODUCTS.items()
    }
    for key in PRODUCTS:
        home.hass.states.async_set(f"sensor.{key}_battery", "unavailable")
    offline, _waiting, _gone = check._offline(  # noqa: SLF001
        home.hass, regs, lambda _entity: True, check.time.time() + 86400
    )
    assert {row["name"]: row["area"] for row in offline} == {
        "inherits product inherits part": "Garage", "own part": "Porch", "nowhere product nowhere part": None,
    }


def test_the_device_tab_names_the_room(home) -> None:
    parts = _module("device_parts")
    for key, (_own, _parents, room) in PRODUCTS.items():
        home.add(f"switch.{key}", key)
        found = home.run(parts.async_device(home.hass, f"switch.{key}", None))["device"]
        # As Home Assistant names it: a part in a room of its own goes without its product.
        name = {"own": "own part"}.get(key, f"{key} product {key} part")
        assert (found["name"], found.get("area")) == (name, room)
        assert not {"manufacturer", "model", "model_id", "sw_version", "hw_version"} & set(found)


def test_a_child_has_no_maker_and_no_model(home) -> None:
    """Its product's are not given to it, and nothing asks it for them."""
    child = home.children["inherits"]
    product = dr.async_get(home.hass).async_get(child).parent_device_id
    home.children["product"] = product
    home.add("camera.part", "inherits")
    home.add("camera.whole", "product")
    rows = {row["id"]: row for row in _module("home_areas").home_entities(home.hass)}
    assert (rows["camera.part"]["device_model"], rows["camera.whole"]["device_model"]) == (None, "Plus 2PM")
    groups = {row["device_id"]: row for row in _module("camera_devices").build_camera_device_groups(home.hass)}
    assert (groups[child]["manufacturer"], groups[child]["model"]) == (None, None)
    assert (groups[product]["manufacturer"], groups[product]["model"]) == ("Shelly", "Plus 2PM")
    hooks = _module("live_activities").HassHooks(home.hass)
    assert hooks.describe("camera.part") == "camera.part Part shelly inherits part"
    assert hooks.describe("camera.whole") == "camera.whole Whole shelly inherits product Plus 2PM Shelly"


def test_a_script_asks_for_the_room_of_a_child(home, caplog) -> None:
    fields = _module("script_fields")
    home.add("switch.inherits", "inherits")
    home.add("fan.own", "own")
    with caplog.at_level(logging.WARNING):
        found = fields._home(home.hass, lambda _entity: True)  # noqa: SLF001

    def rooms(selector):
        return [one["name"] for one in fields.choices({"area": selector}, found) or []]

    assert rooms({"entity": {"domain": "switch"}}) == ["Garage"]
    assert rooms({"entity": {"domain": "fan"}}) == ["Porch"]
    # The child in the Porch counts, and Home Assistant gives it no maker.
    assert rooms({"device": {"integration": "shelly"}}) == ["Garage", "Porch"]
    assert rooms({"device": {"manufacturer": "Shelly"}}) == ["Garage"]
    # None of it uses what Home Assistant is about to take away.
    assert "will stop working" not in caplog.text


def test_a_name_is_the_one_home_assistant_makes(home) -> None:
    """On what an integration made: a main entity, one with a name, and one in
    a room of its own. The friendly name lacks the product, so it is put in
    front as Home Assistant's own full name has it."""
    lookup, registry, devices = _module("device_lookup"), er.async_get(home.hass), dr.async_get(home.hass)
    asked = {}
    for key in PRODUCTS:
        for name in (None, "Power"):
            entry = registry.async_get_or_create(
                "sensor", "shelly", f"{key}-{name}", config_entry=home.entry, device_id=home.children[key],
                has_entity_name=True, original_name=name,
            )
            home.hass.states.async_set(entry.entity_id, "1", {"friendly_name": er.async_get_legacy_friendly_name(home.hass, entry)})
            asked[key, name] = entry
    for (key, name), entry in asked.items():
        friendly = home.hass.states.get(entry.entity_id).attributes["friendly_name"]
        assert friendly == " ".join(filter(None, (f"{key} part", name)))
        told = lookup.full_entity_name(devices, entry, home.hass.states) or friendly
        assert told == er.async_get_full_entity_name(home.hass, entry)
    assert lookup.full_entity_name(devices, asked["inherits", "Power"], home.hass.states) == "inherits product inherits part Power"


def test_a_name_a_person_gave_is_left_alone(home) -> None:
    lookup, registry, devices = _module("device_lookup"), er.async_get(home.hass), dr.async_get(home.hass)
    home.add("switch.inherits", "inherits")
    home.hass.states.async_set("switch.inherits", "on", {"friendly_name": "inherits part"})
    entry = registry.async_get("switch.inherits")

    def told():
        return lookup.full_entity_name(devices, registry.async_get("switch.inherits"), home.hass.states)

    assert told() == "inherits product inherits part"
    registry.async_update_entity("switch.inherits", name="Freezer")
    assert told() is None
    registry.async_update_entity("switch.inherits", name=None)
    child = home.children["inherits"]
    devices.async_update_child_device(child, name_by_user="Freezer")
    home.hass.states.async_set("switch.inherits", "on", {"friendly_name": "Freezer"})
    assert told() is None and lookup.full_device_name(devices, devices.async_get(child)) == "Freezer"
    # The product's own new name is the one in front.
    devices.async_update_child_device(child, name_by_user=None)
    devices.async_update_device(devices.async_get(child).parent_device_id, name_by_user="Garage strip")
    assert lookup.full_device_name(devices, devices.async_get(child)) == "Garage strip inherits part"
    assert entry.device_id == child
