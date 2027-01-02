"""Unit tests for ``room_clues.py``: which areas count as a hint."""

from __future__ import annotations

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
