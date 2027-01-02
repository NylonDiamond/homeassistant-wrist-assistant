"""Unit tests for ``entity_index.py``: what is in the list of the home."""

from __future__ import annotations

from types import SimpleNamespace

import pytest
from device_lookup_loader import load_beside


@pytest.fixture(scope="module")
def index():
    return load_beside("entity_index")


def state(entity_id, name=None, **attributes):
    if name is not None:
        attributes["friendly_name"] = name
    return SimpleNamespace(entity_id=entity_id, attributes=attributes)


def entry(**more):
    base = dict.fromkeys(("area_id", "device_id", "disabled_by", "hidden_by", "entity_category", "icon", "original_icon"))
    return SimpleNamespace(**{**base, **more})


AREAS = [
    SimpleNamespace(id="office", name="office", floor_id=None),
    SimpleNamespace(id="kitchen", name="Kitchen", floor_id="ground"),
    SimpleNamespace(id="attic", name="Attic", floor_id="gone"),
]


def run(index, states, entries):
    devices = {"d1": "office", "d2": "nowhere"}
    return index.plan_index(states, entries, devices.get, AREAS, {"ground": "Ground Floor"})


def test_rows_have_name_area_and_icon_and_are_sorted(index):
    found = run(
        index,
        [
            state("light.b", "lamp", icon="mdi:changes"),
            state("light.a", "Lamp"),
            state("switch.c", "Kettle"),
            state("scene.yaml", "Evening", icon="mdi:sofa"),
            state("sensor.plain"),
        ],
        {
            "light.b": entry(area_id="kitchen", device_id="d1", icon="mdi:lamp"),
            "light.a": entry(device_id="d1"),
            "switch.c": entry(device_id="d2", original_icon="mdi:kettle"),
        },
    )
    assert found["entities"] == [
        ["scene.yaml", "Evening", "", "mdi:sofa"],
        ["switch.c", "Kettle", "", "mdi:kettle"],
        ["light.a", "Lamp", "office", ""],
        ["light.b", "lamp", "kitchen", "mdi:lamp"],
        ["sensor.plain", "sensor.plain", "", ""],
    ]
    assert found["areas"] == [
        {"id": "attic", "name": "Attic"},
        {"id": "kitchen", "name": "Kitchen", "floor": "Ground Floor"},
        {"id": "office", "name": "office"},
    ]


def test_hidden_disabled_config_and_diagnostic_are_left_out(index):
    found = run(
        index,
        [state(f"sensor.{name}", name) for name in ("a", "b", "c", "d", "e")],
        {
            "sensor.a": entry(hidden_by="user"),
            "sensor.b": entry(disabled_by="user"),
            "sensor.c": entry(entity_category="config"),
            "sensor.d": entry(entity_category="diagnostic"),
            "sensor.e": entry(),
        },
    )
    assert [row[0] for row in found["entities"]] == ["sensor.e"]


def test_the_hash_stays_until_the_home_changes(index):
    lamp = {"light.a": entry(area_id="kitchen")}
    first = index.hash_of(run(index, [state("light.a", "Lamp", brightness=10)], lamp))
    assert index.hash_of(run(index, [state("light.a", "Lamp", brightness=200, icon="mdi:x")], lamp)) == first
    assert index.hash_of(run(index, [state("light.a", "Lamp 2")], lamp)) != first
    assert index.hash_of(run(index, [state("light.a", "Lamp")], {"light.a": entry(area_id="office")})) != first


def test_only_a_thing_that_came_went_or_was_renamed_drops_the_list(index):
    lamp = state("light.a", "Lamp")
    assert index.says_new_list(None, lamp)
    assert index.says_new_list(lamp, None)
    assert index.says_new_list(lamp, state("light.a", "Reading Lamp"))
    assert not index.says_new_list(lamp, state("light.a", "Lamp", brightness=3))
