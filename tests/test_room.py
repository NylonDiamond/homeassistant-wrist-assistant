"""Unit tests for the Room page (``room.py``).

The pure part needs nothing from Home Assistant, so it is loaded on its own.
Covered: what counts as on, a row's keys and brightness, what is left out
(other kinds, disabled, hidden, categories, unreadable, no state), order and
the cap, and which calls All off, Lights on and one thing's switch make.
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "room.py"


@pytest.fixture(scope="module")
def room():
    spec = importlib.util.spec_from_file_location("wa_room_test", _PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules["wa_room_test"] = module
    spec.loader.exec_module(module)
    yield module
    sys.modules.pop("wa_room_test", None)


STATES = {
    "light.kitchen_ceiling": ("on", {"friendly_name": "Kitchen ceiling", "brightness": 204}),
    "light.pendants": ("off", {"friendly_name": "Pendants"}),
    "switch.coffee": ("off", {"friendly_name": "Coffee maker"}),
    "fan.range_hood": ("on", {"friendly_name": "Range hood"}),
    "media_player.kitchen": ("playing", {"friendly_name": "Kitchen speaker", "supported_features": 1 | 16384}),
    "media_player.kitchen_tv": ("on", {"friendly_name": "Kitchen TV", "supported_features": 128 | 256}),
    "sensor.kitchen_temp": ("21", {"friendly_name": "Kitchen temperature"}),
    "switch.kitchen_led": ("on", {"friendly_name": "Kitchen LED setting"}),
    "light.hidden": ("on", {"friendly_name": "Hidden"}),
}


def entry(entity_id, **flags):
    return {"entity_id": entity_id, "disabled": False, "hidden": False, "category": None, **flags}


ENTRIES = [
    entry("light.kitchen_ceiling"),
    entry("light.pendants"),
    entry("switch.coffee"),
    entry("fan.range_hood"),
    entry("media_player.kitchen"),
    entry("media_player.kitchen_tv"),
    entry("sensor.kitchen_temp"),
    entry("switch.kitchen_led", category="config"),
    entry("light.hidden", hidden=True),
    entry("light.gone"),
    entry("switch.disabled", disabled=True),
]


def state_of(entity_id):
    return STATES.get(entity_id)


def things(room, may_read=lambda _e: True):
    return room.build_things(ENTRIES, state_of, may_read)


def test_on_means_on_or_playing(room) -> None:
    assert room.is_on("light", "on")
    assert not room.is_on("light", "off")
    assert room.is_on("media_player", "playing")
    assert room.is_on("media_player", "buffering")
    assert not room.is_on("media_player", "paused")
    assert not room.is_on("media_player", "idle")


def test_rows_are_the_room_kinds_by_name(room) -> None:
    rows, more = things(room)
    assert more == 0
    assert [row["entity_id"] for row in rows] == [
        "switch.coffee",
        "light.kitchen_ceiling",
        "media_player.kitchen",
        "media_player.kitchen_tv",
        "light.pendants",
        "fan.range_hood",
    ]
    ceiling = next(row for row in rows if row["entity_id"] == "light.kitchen_ceiling")
    assert ceiling == {
        "entity_id": "light.kitchen_ceiling",
        "name": "Kitchen ceiling",
        "domain": "light",
        "state": "on",
        "on": True,
        "brightness": 80,
    }
    pendants = next(row for row in rows if row["entity_id"] == "light.pendants")
    assert "brightness" not in pendants


def test_unreadable_things_are_left_out(room) -> None:
    rows, _ = things(room, may_read=lambda e: e != "fan.range_hood")
    assert "fan.range_hood" not in [row["entity_id"] for row in rows]


def test_the_cap_counts_the_rest(room) -> None:
    many = [entry(f"light.l{i:02d}") for i in range(room.MAX_THINGS + 3)]
    rows, more = room.build_things(many, lambda _e: ("off", {}), lambda _e: True)
    assert len(rows) == room.MAX_THINGS
    assert more == 3


def features(entity_id):
    return STATES[entity_id][1].get("supported_features", 0)


def test_all_off_turns_off_what_is_on(room) -> None:
    rows, _ = things(room)
    calls = room.plan_calls(rows, "off", None, features, lambda _e: True)
    assert sorted(calls) == sorted([
        ("light", "turn_off", "light.kitchen_ceiling"),
        ("fan", "turn_off", "fan.range_hood"),
        ("media_player", "media_pause", "media_player.kitchen"),
        ("media_player", "turn_off", "media_player.kitchen_tv"),
    ])


def test_lights_on_turns_on_only_lights(room) -> None:
    rows, _ = things(room)
    calls = room.plan_calls(rows, "on", None, features, lambda _e: True)
    assert calls == [("light", "turn_on", "light.pendants")]


def test_one_thing_and_permissions(room) -> None:
    rows, _ = things(room)
    assert room.plan_calls(rows, "on", "switch.coffee", features, lambda _e: True) == [
        ("switch", "turn_on", "switch.coffee")
    ]
    # Already off: nothing to do.
    assert room.plan_calls(rows, "off", "switch.coffee", features, lambda _e: True) == []
    # One the user may not control is skipped.
    calls = room.plan_calls(rows, "off", None, features, lambda e: e != "fan.range_hood")
    assert ("fan", "turn_off", "fan.range_hood") not in calls
