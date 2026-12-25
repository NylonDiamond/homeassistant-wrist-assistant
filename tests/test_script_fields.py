"""Unit tests for what a script asks for (``script_fields.py``): each selector's
words, the order, the names and the defaults. The part that reads Home
Assistant is in ``test_media_picks_home.py``.
"""

from __future__ import annotations

import pytest
import test_light_favorites as base


@pytest.fixture
def mod():
    with base.loaded_module():
        yield base._load_into_pkg("script_fields")


@pytest.fixture
def home(mod):
    return mod.Home(
        areas={"den": "Den", "bath": "bathroom", "attic": "Attic"},
        entities=[
            mod.EntityRow("light.lamp", "Lamp", area_id="den", integration="hue", attributes={"supported_features": 44}),
            mod.EntityRow("light.bulb", "bulb", device_id="d1", integration="hue", attributes={"supported_features": 4}),
            mod.EntityRow("sensor.warm", "Warm", attributes={"device_class": "temperature", "unit_of_measurement": "°C"}),
        ],
        devices={"d1": mod.DeviceRow("bath", frozenset({"hue"}), "Signify", "A19")},
    )


def _values(found) -> list:
    return [row["value"] for row in found]


def test_a_select(mod, home) -> None:
    assert mod.choices({"select": {"options": ["b", "a", "b"]}}, home) == [
        {"value": "b", "name": "b"}, {"value": "a", "name": "a"},
    ]
    options = [{"value": "2", "label": "Zebra"}, {"value": "1", "label": "Ant"}]
    assert mod.choices({"select": {"options": options}}, home)[0] == {"value": "2", "name": "Zebra"}
    assert _values(mod.choices({"select": {"options": options, "sort": True}}, home)) == ["1", "2"]
    # A list of several is no word on a ring.
    assert mod.choices({"select": {"options": ["a"], "multiple": True}}, home) is None
    assert mod.choices({"select": {"options": [str(i) for i in range(mod.MAX_CHOICES + 1)]}}, home) is None


def test_numbers_of_few_steps(mod, home) -> None:
    def names(**config):
        found = mod.choices({"number": config}, home)
        return found and [row["name"] for row in found]

    assert names(min=0, max=60, step=5, unit_of_measurement="min")[:3] == ["0 min", "5 min", "10 min"]
    assert len(names(min=0, max=60, step=5)) == 13
    assert names(min=0, max=65, step=5) is None
    assert names(min=1.0, max=2.0, step=0.5) == ["1", "1.5", "2"]
    assert names(min=0, max=0.3, step=0.1) == ["0", "0.1", "0.2", "0.3"]
    assert names(min=0, max=100, step=50, unit_of_measurement="%") == ["0%", "50%", "100%"]
    assert names(min=0, max=10, step="any") is None and names(max=5) is None and names(min=5, max=5) is None


def test_areas_and_entities(mod, home) -> None:
    assert _values(mod.choices({"area": {}}, home)) == ["attic", "bath", "den"]
    assert _values(mod.choices({"area": None}, home)) == ["attic", "bath", "den"]
    assert _values(mod.choices({"area": {"entity": [{"domain": ["light"]}]}}, home)) == ["bath", "den"]
    assert _values(mod.choices({"area": {"device": {"manufacturer": "Signify"}}}, home)) == ["bath"]
    assert _values(mod.choices({"entity": {}}, home)) == ["light.bulb", "light.lamp", "sensor.warm"]
    assert _values(mod.choices({"entity": {"domain": "light", "exclude_entities": ["light.lamp"]}}, home)) == ["light.bulb"]
    assert _values(mod.choices({"entity": {"filter": [{"supported_features": [32]}]}}, home)) == ["light.lamp"]
    assert _values(mod.choices({"entity": {"filter": {"device_class": ["temperature"]}}}, home)) == ["sensor.warm"]
    assert _values(mod.choices({"entity": {"filter": [{"device": {"model": "A19"}}]}}, home)) == ["light.bulb"]
    assert mod.choices({"entity": {"domain": "lock"}}, home) is None
    assert mod.choices({"entity": {"multiple": True}}, home) is None


def test_the_fields(mod, home) -> None:
    asked = []

    def ask():
        asked.append(1)
        return home

    fields = mod.script_fields({
        "wake_up": {"selector": {"time": {}}, "default": "07:00"},
        "loud": {"name": " Loud  one ", "required": True, "default": False, "selector": {"boolean": {}}},
        "for_how_long": {"selector": {"duration": {}}, "default": {"minutes": 5.0}},
        "bare": None,
    }, ask)
    assert fields == [
        {"key": "wake_up", "name": "Wake up", "required": False, "default": "07:00"},
        {
            "key": "loud", "name": "Loud one", "required": True, "default": False,
            "choices": [{"value": True, "name": "On"}, {"value": False, "name": "Off"}],
        },
        {"key": "for_how_long", "name": "For how long", "required": False, "default": {"minutes": 5}},
        {"key": "bare", "name": "Bare", "required": False, "default": None},
    ]
    # The home is read only for a field that picks from it, and once.
    assert asked == []
    mod.script_fields({"a": {"selector": {"area": {}}}, "b": {"selector": {"entity": {}}}}, ask)
    assert asked == [1]
    assert mod.script_fields(None, ask) == []
