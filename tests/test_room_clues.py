"""Unit tests for ``room_clues.py``: which areas count as a hint."""

from __future__ import annotations

import sys
import types
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from device_lookup_loader import load_beside


@pytest.fixture(scope="module")
def clues():
    load_beside("house")
    return load_beside("room_clues")


NAMES = {"kitchen": "Kitchen", "office": "Office", "hall": "Hall", "bed": "Bedroom"}


def sensor(name, area, device_class="motion", **more):
    return {"entity_id": f"binary_sensor.{name}", "area_id": area, "device_class": device_class, **more}


def run(clues, sensors, states, hidden=()):
    return clues.plan_clues(
        sensors,
        lambda entity_id: states.get(entity_id.split(".")[1]),
        lambda entity_id: entity_id.split(".")[1] not in hidden,
        NAMES,
        1000.0,
    )


def test_on_now_and_off_a_moment_ago_count_newest_first(clues):
    rows = run(
        clues,
        [sensor("a", "office"), sensor("b", "kitchen", "occupancy"), sensor("c", "hall"), sensor("d", "bed", "presence")],
        {"a": ("off", 970.0), "b": ("on", 10.0), "c": ("off", 880.0), "d": ("off", 881.0)},
    )
    assert rows == [
        {"area_id": "kitchen", "name": "Kitchen", "ago": 0},
        {"area_id": "office", "name": "Office", "ago": 30},
        {"area_id": "bed", "name": "Bedroom", "ago": 119},
    ]


def test_an_area_has_its_newest_sensor(clues):
    rows = run(clues, [sensor("a", "office"), sensor("b", "office")], {"a": ("off", 900.0), "b": ("off", 990.0)})
    assert [row["ago"] for row in rows] == [10]


def test_what_says_nothing_is_left_out(clues):
    sensors = [
        sensor("door", "kitchen", "door"),
        sensor("nowhere", None),
        sensor("gone_area", "attic"),
        sensor("off_line", "office"),
        sensor("no_state", "office"),
        sensor("disabled", "office", disabled=True),
        sensor("secret", "hall"),
    ]
    states = {name: ("on", 999.0) for name in ("door", "nowhere", "gone_area", "disabled", "secret")}
    states["off_line"] = ("unavailable", 999.0)
    assert run(clues, sensors, states, hidden={"secret"}) == []


def test_a_clock_that_went_back_is_no_time_ago(clues):
    assert run(clues, [sensor("a", "office")], {"a": ("off", 1005.0)})[0]["ago"] == 0


def change(name, old, new, at=1000.0, domain="binary_sensor"):
    def state(value):
        if value is None:
            return None
        return SimpleNamespace(
            entity_id=f"{domain}.{name}", state=value, last_changed=datetime.fromtimestamp(at, UTC)
        )

    return {"entity_id": f"{domain}.{name}", "old_state": state(old), "new_state": state(new)}


def test_only_going_from_on_to_off_is_a_movement(clues):
    """After a restart a sensor is written anew, and one comes back from unavailable."""
    went_off = {}
    for data in (
        change("a", None, "off"),
        change("a", "unavailable", "off"),
        change("a", "unknown", "off"),
        change("a", "off", None),
        change("a", "on", "unavailable"),
        change("lamp", "on", "off", domain="light"),
    ):
        clues.note_off(went_off, data)
    assert went_off == {}
    clues.note_off(went_off, change("a", "on", "off", 950.0))
    # It was away for a moment since: the movement is as old as it is.
    clues.note_off(went_off, change("a", "unavailable", "off", 990.0))
    assert went_off == {"binary_sensor.a": 950.0}


def test_an_off_nobody_saw_is_no_clue(clues):
    assert run(clues, [sensor("a", "office"), sensor("b", "hall")], {"a": ("off", None), "b": ("on", None)}) == [
        {"area_id": "hall", "name": "Hall", "ago": 0}
    ]


def test_it_follows_until_it_is_ended(clues, monkeypatch):
    const, core = types.ModuleType("homeassistant.const"), types.ModuleType("homeassistant.core")
    const.EVENT_STATE_CHANGED = "state_changed"
    core.callback = lambda function: function
    if "homeassistant" not in sys.modules:
        monkeypatch.setitem(sys.modules, "homeassistant", types.ModuleType("homeassistant"))
    monkeypatch.setitem(sys.modules, "homeassistant.const", const)
    monkeypatch.setitem(sys.modules, "homeassistant.core", core)
    listeners = []

    def listen(event, listener):
        assert event == "state_changed"
        listeners.append(listener)
        return lambda: listeners.remove(listener)

    hass = SimpleNamespace(data={}, bus=SimpleNamespace(async_listen=listen))
    stop = clues.async_follow(hass)
    listeners[0](SimpleNamespace(data=change("a", "on", "off", 950.0)))
    assert hass.data[clues.DATA_KEY] == {"binary_sensor.a": 950.0}
    stop()
    assert listeners == [] and hass.data == {}
