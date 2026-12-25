"""What may never start with nobody there (``unattended.py``): a button or a
script that opens, unlocks, disarms or sounds a siren, by its name, its device
and by each step of a script.
"""

from __future__ import annotations

import importlib
import sys
import types
from pathlib import Path

import pytest

_PKG = "wa_answers_pkg"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant")]
    sys.modules[_PKG] = _package
un = importlib.import_module(f"{_PKG}.unattended")

CLASSES = {"cover.garage": "garage", "cover.blind": "blind", "cover.gate": "gate"}
HEARD = {"input_button.guest": ["automation.other"], "input_button.tea": ["automation.kettle"]}
MEMBERS = {"group.house": ["group.all"], "group.tasks": ["script.other"], "group.lamps": ["light.a"], "scene.film": ["light.a", "cover.blind"], "scene.away": ["light.a", "lock.front"], "group.all": ["lock.front"]}
SIBLINGS = {"button.identify": ["button.identify", "lock.front"], "button.lamp": ["button.lamp", "light.a"],
            "button.toggle": ["button.toggle", "cover.garage"]}


def _opens(entity_id: str, steps: dict | None = None, name: str = "") -> bool:
    home = un.Home(
        lambda one: name if one == entity_id else "", lambda one: CLASSES.get(one, ""), lambda one: MEMBERS.get(one, []),
        lambda one: SIBLINGS.get(one, []), lambda one: (steps or {}).get(one), lambda one: one if "." in one else None,
        lambda one: HEARD.get(one, []),
    )
    return un.opens(home, entity_id)


@pytest.mark.parametrize("name", ["Open the gate", "Unlock", "Panic button", "Siren test", "Garage door", "Disarm"])
def test_a_name_that_says_so(name) -> None:
    assert _opens("button.x", name=name) and _opens("script.x", name=name)


def test_the_device_of_a_button() -> None:
    assert _opens("button.identify") and _opens("button.toggle")
    assert not _opens("button.lamp") and not _opens("input_button.feed_the_cat", name="Feed the cat")


def test_a_button_an_automation_waits_for() -> None:
    steps = {"automation.other": [{"action": "lock.unlock"}], "automation.kettle": [{"action": "switch.turn_on", "entity_id": "switch.kettle"}]}
    assert _opens("input_button.guest", steps) and not _opens("input_button.tea", steps)
    # And a script that presses it.
    press = [{"action": "input_button.press", "target": {"entity_id": "input_button.guest"}}]
    assert _opens("script.x", {**steps, "script.x": press})


@pytest.mark.parametrize(
    "step",
    [
        {"action": "lock.unlock", "target": {"entity_id": "lock.front"}},
        {"service": "lock.open", "entity_id": "lock.front"},
        {"action": "alarm_control_panel.alarm_disarm"},
        {"action": "siren.turn_on"},
        {"action": "valve.open_valve"},
        {"action": "cover.open_cover", "target": {"entity_id": "cover.garage"}},
        {"action": "cover.toggle", "target": {"area_id": "hall"}},
        {"action": "cover.open_cover", "target": {"entity_id": ["cover.blind", "cover.gate"]}},
        {"action": "homeassistant.turn_on", "target": {"entity_id": "cover.garage"}},
        {"action": "homeassistant.toggle", "data": {"entity_id": "group.all"}},
        {"action": "{{ what }}"},
        {"action": "script.turn_on", "target": {"entity_id": "{{ which }}"}},
        {"action": "script.other"},
        {"action": "script.turn_on", "target": {"entity_id": "script.other"}},
        {"action": "automation.trigger", "data": {"entity_id": "automation.other"}},
        {"action": "scene.turn_on", "target": {"entity_id": "scene.away"}},
        {"scene": "scene.away"},
        {"action": "scene.apply", "data": {"entities": {"lock.front": "unlocked"}}},
        {"action": "button.press", "target": {"entity_id": "button.identify"}},
        {"action": "switch.turn_on", "target": {"entity_id": "switch.gate_opener"}},
        {"action": "rest_command.open_garage"},
        {"action": "homeassistant.turn_on", "data": {"entity_id": "group.house"}},
        {"action": "homeassistant.turn_on", "data": {"entity_id": "group.tasks"}},
        {"action": "mqtt.publish", "data": {"topic": "hall/lock/set", "payload": "UNLOCK"}},
        {"action": "zwave_js.set_value", "data": {"entity_id": "lock.front", "property": "targetMode"}},
        {"action": "remote.send_command", "data": {"device": "Gate", "command": ["press"]}},
        {"action": "input_select.select_option", "data": {"option": "Disarm"}, "target": {"entity_id": "input_select.mode"}},
        {"device_id": "abc", "domain": "lock", "type": "unlock", "entity_id": "lock.front"},
        {"device_id": "abc", "domain": "cover", "type": "open", "entity_id": "a1b2"},
        {"if": [], "then": [{"action": "lock.unlock"}]},
        {"choose": [{"conditions": [], "sequence": [{"action": "lock.unlock"}]}]},
        {"repeat": {"count": 2, "sequence": [{"parallel": [{"action": "siren.turn_on"}]}]}},
    ],
)
def test_a_step_that_opens(step) -> None:
    steps = {"script.x": [{"delay": 1}, step], "script.other": [{"action": "lock.unlock"}],
             "automation.other": [{"action": "lock.unlock"}]}
    assert _opens("script.x", steps)


@pytest.mark.parametrize(
    "step",
    [
        {"action": "light.turn_on", "target": {"area_id": "hall"}},
        {"action": "lock.lock", "target": {"entity_id": "lock.front"}},
        {"action": "cover.open_cover", "target": {"entity_id": "cover.blind"}},
        {"action": "cover.close_cover", "target": {"entity_id": "cover.garage"}},
        {"action": "scene.turn_on", "target": {"entity_id": "scene.film"}},
        {"action": "switch.turn_on", "target": {"entity_id": "switch.coffee"}},
        {"action": "homeassistant.turn_off", "target": {"entity_id": "all"}},
        {"action": "notify.phone", "data": {"message": "The door is open"}},
        {"action": "alarm_control_panel.alarm_arm_night"},
        {"action": "script.other"},
        {"action": "homeassistant.turn_on", "data": {"entity_id": "group.lamps"}},
        {"action": "mqtt.publish", "data": {"topic": "kitchen/lamp/set", "payload": "ON"}},
        {"action": "number.set_value", "data": {"value": 40}, "target": {"entity_id": "number.fish_light"}},
        {"wait_template": "{{ true }}"},
        {"device_id": "abc", "domain": "light", "type": "turn_on", "entity_id": "light.a"},
    ],
)
def test_a_step_that_does_not(step) -> None:
    # Two scripts that start each other end the walk too.
    steps = {"script.x": [step], "script.other": [{"action": "script.x"}]}
    assert not _opens("script.x", steps)
