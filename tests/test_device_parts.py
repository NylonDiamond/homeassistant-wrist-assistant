"""Unit tests for the Device tab's parts (``device_parts.py``).

The pure part needs nothing from Home Assistant, so it is loaded on its own.
Covered: a part's name without the device's name, each kind's own keys
(select options, number range, update versions), categories, what is left
out (the asked entity, disabled entities, kinds with nothing to show,
entities the user may not read, entities with no state), order, the cap,
and the automations' rows.
"""

from __future__ import annotations

import importlib.util
import sys
from datetime import UTC, datetime
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "device_parts.py"


@pytest.fixture(scope="module")
def dev():
    spec = importlib.util.spec_from_file_location("wa_device_parts_test", _PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules["wa_device_parts_test"] = module
    spec.loader.exec_module(module)
    yield module
    sys.modules.pop("wa_device_parts_test", None)


STATES = {
    "fan.winix": ("on", {"friendly_name": "Winix purifier"}),
    "sensor.winix_pm25": ("12", {"friendly_name": "Winix purifier PM2.5", "unit_of_measurement": "µg/m³", "device_class": "pm25"}),
    "sensor.winix_filter": ("64", {"friendly_name": "Winix purifier Filter life", "unit_of_measurement": "%"}),
    "switch.winix_child_lock": ("off", {"friendly_name": "Winix purifier Child lock"}),
    "select.winix_light": ("medium", {"friendly_name": "Winix purifier Panel light", "options": ["off", "low", "medium", "high"]}),
    "number.winix_timer": ("2", {"friendly_name": "Winix purifier Off timer", "min": 0, "max": 12, "step": 1.0, "mode": "slider"}),
    "button.winix_reset": ("unknown", {"friendly_name": "Winix purifier Reset filter"}),
    "update.winix_fw": ("on", {"friendly_name": "Winix purifier Firmware", "installed_version": "1.0.4", "latest_version": "1.0.6", "title": "Winix"}),
    "camera.winix": ("idle", {"friendly_name": "Winix purifier Camera"}),
    "sensor.winix_secret": ("1", {"friendly_name": "Winix purifier Secret"}),
    "sensor.winix_disabled": ("1", {"friendly_name": "Winix purifier Disabled"}),
}


def entries(*ids, disabled=(), category=None):
    category = category or {}
    return [{"entity_id": i, "disabled": i in disabled, "category": category.get(i)} for i in ids]


def build(dev, ids, **kw):
    return dev.build_parts(
        "fan.winix",
        "Winix purifier",
        entries(*ids, **kw),
        lambda e: STATES.get(e),
        lambda e: e != "sensor.winix_secret",
    )


def test_a_part_is_named_without_its_device(dev):
    assert dev.part_name("Winix purifier PM2.5", "Winix purifier", "sensor.x") == "PM2.5"
    assert dev.part_name("winix purifier filter life", "Winix Purifier", "sensor.x") == "Filter life"
    assert dev.part_name("Winix purifier", "Winix purifier", "sensor.x") == "Winix purifier"
    assert dev.part_name("Kitchen light", "Winix purifier", "sensor.x") == "Kitchen light"
    assert dev.part_name(None, None, "sensor.filter_life") == "Filter life"


def test_each_kind_carries_what_it_needs(dev):
    parts, more = build(
        dev,
        ["fan.winix", "sensor.winix_pm25", "select.winix_light", "number.winix_timer", "update.winix_fw", "switch.winix_child_lock"],
        category={"select.winix_light": "config", "update.winix_fw": "diagnostic"},
    )
    by_id = {p["entity_id"]: p for p in parts}
    assert more == 0
    assert "fan.winix" not in by_id
    assert by_id["sensor.winix_pm25"] == {
        "entity_id": "sensor.winix_pm25",
        "name": "PM2.5",
        "state": "12",
        "unit": "µg/m³",
        "device_class": "pm25",
    }
    assert by_id["select.winix_light"]["options"] == ["off", "low", "medium", "high"]
    assert by_id["select.winix_light"]["category"] == "config"
    assert by_id["number.winix_timer"] | {} == {
        "entity_id": "number.winix_timer",
        "name": "Off timer",
        "state": "2",
        "min": 0,
        "max": 12,
        "step": 1.0,
        "mode": "slider",
    }
    assert by_id["update.winix_fw"]["installed"] == "1.0.4"
    assert by_id["update.winix_fw"]["latest"] == "1.0.6"
    assert by_id["update.winix_fw"]["category"] == "diagnostic"
    assert "category" not in by_id["switch.winix_child_lock"]


def test_what_is_left_out(dev):
    parts, _ = build(
        dev,
        ["fan.winix", "camera.winix", "sensor.winix_secret", "sensor.winix_disabled", "sensor.missing", "sensor.winix_pm25"],
        disabled={"sensor.winix_disabled"},
    )
    assert [p["entity_id"] for p in parts] == ["sensor.winix_pm25"]


def test_parts_are_sorted_by_name_and_capped(dev):
    parts, _ = build(dev, ["switch.winix_child_lock", "sensor.winix_filter", "sensor.winix_pm25", "button.winix_reset"])
    assert [p["name"] for p in parts] == ["Child lock", "Filter life", "PM2.5", "Reset filter"]
    many = [{"entity_id": f"sensor.s{i:02d}", "disabled": False, "category": None} for i in range(dev.MAX_PARTS + 5)]
    parts, more = dev.build_parts("fan.x", None, many, lambda e: ("1", {}), lambda e: True)
    assert len(parts) == dev.MAX_PARTS
    assert more == 5


def test_an_unknown_category_is_dropped(dev):
    parts, _ = build(dev, ["sensor.winix_pm25"], category={"sensor.winix_pm25": "system"})
    assert "category" not in parts[0]


def test_an_automation_row(dev):
    when = datetime(2026, 12, 12, 22, 0, tzinfo=UTC)
    row = dev.automation_dict("automation.purifier_up", "on", {"friendly_name": "Purifier up", "last_triggered": when})
    assert row == {"entity_id": "automation.purifier_up", "name": "Purifier up", "on": True, "last_triggered": round(when.timestamp())}
    row = dev.automation_dict("automation.sleep_at_10", "off", {"last_triggered": None})
    assert row == {"entity_id": "automation.sleep_at_10", "name": "Sleep at 10", "on": False}
    row = dev.automation_dict("automation.x", "on", {"last_triggered": when.isoformat()})
    assert row["last_triggered"] == round(when.timestamp())
