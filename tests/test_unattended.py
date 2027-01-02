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

GARAGE = "switch.garage_door"
CLASSES = {"cover.garage": "garage", "cover.blind": "blind", "cover.gate": "gate", "cover.door_blind": "blind"}
HEARD = {"input_button.guest": ["automation.other"], "input_button.tea": ["automation.kettle"], "input_boolean.guest": ["automation.other"],
         "switch.flag": ["automation.other"], "input_boolean.tea": ["automation.kettle"], "input_boolean.loop": ["automation.loop"]}
MEMBERS = {"group.house": ["group.all"], "group.tasks": ["script.other"], "group.lamps": ["light.a"], "scene.film": ["light.a", "cover.blind"], "scene.away": ["light.a", "lock.front"], "group.all": ["lock.front"],
           "scene.evening": ["light.a", GARAGE], "switch.outside": ["switch.pump", GARAGE], "switch.both": ["switch.a", "switch.b"],
           "scene.day": ["light.a", "cover.door_blind", "switch.coffee"]}
SIBLINGS = {"button.identify": ["button.identify", "lock.front"], "button.lamp": ["button.lamp", "light.a"],
            "button.toggle": ["button.toggle", "cover.garage"], "button.ten_minutes": ["valve.lawn"],
            "button.pulse": ["cover.main"], "button.tilt": ["cover.blind"]}


class Template:
    """What Home Assistant makes of a templated text."""

    def __init__(self, template: str) -> None:
        self.template = template


def _opens(entity_id: str, steps: dict | None = None, name: str = "", for_guests: bool = False) -> bool:
    home = un.Home(
        lambda one: name if one == entity_id else "", lambda one: CLASSES.get(one, ""), lambda one: MEMBERS.get(one, []),
        lambda one: SIBLINGS.get(one, []), lambda one: (steps or {}).get(one), lambda one: one if "." in one else None,
        lambda one: HEARD.get(one, []), for_guests,
    )
    return un.opens(home, entity_id)


@pytest.mark.parametrize("name", ["Open the gate", "Unlock", "Panic button", "Siren test", "Garage door", "Disarm"])
def test_a_name_that_says_so(name) -> None:
    assert _opens("button.x", name=name) and _opens("script.x", name=name)


def test_the_device_of_a_button() -> None:
    assert _opens("button.identify") and _opens("button.toggle")
    assert _opens("button.ten_minutes") and _opens("button.pulse") and not _opens("button.tilt")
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
        {"action": "alarmo.disarm", "data": {"entity_id": "alarm_control_panel.alarmo", "code": "1234"}},
        {"action": "nuki.lock_n_go", "target": {"entity_id": "lock.front"}},
        {"action": "envisalink.alarm_keypress", "data": {"keypress": "1234"}},
        {"action": "vendor.pulse", "target": {"entity_id": "cover.main"}},
        {"action": "zha.warning_device_warn", "data": {"ieee": "00:11"}},
        {"action": "conversation.process", "data": {"text": "unlock it"}},
        {"device_id": "abc", "domain": "zha", "type": "squawk"},
        {"device_id": "abc", "domain": "zha", "type": "warn"},
        {"device_id": "abc", "domain": "select", "type": "select_option", "option": "Disarm"},
        {"device_id": "abc", "domain": "switch", "type": "turn_on", "entity_id": "switch.outside"},
        {"scene": "scene.evening"},
        {"action": "scene.turn_on", "target": {"entity_id": "scene.evening"}},
        {"action": "scene.apply", "data": {"entities": {GARAGE: "on"}}},
        {"action": "switch.turn_on", "target": {"entity_id": "switch.outside"}},
        {"action": "homeassistant.turn_on", "target": {"entity_id": "switch.outside"}},
        {"action": "mqtt.publish", "data": {"topic": Template("{{ which }}/set"), "payload": "ON"}},
        {"action": "select.select_option", "data": {"option": "{{ mode }}"}, "target": {"entity_id": "select.mode"}},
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
        {"action": "number.set_value", "data": {"value": Template("{{ 4 }}")}, "target": {"entity_id": "number.fish_light"}},
        {"action": "alarmo.arm", "data": {"entity_id": "alarm_control_panel.alarmo"}},
        {"action": "nuki.lock", "target": {"entity_id": "lock.front"}},
        {"action": "tts.speak", "data": {"message": "Unlock the door"}},
        {"action": "climate.set_temperature", "data": {"temperature": 20}, "target": {"entity_id": "climate.hall"}},
        {"action": "scene.turn_on", "target": {"entity_id": "scene.day"}},
        {"action": "switch.turn_on", "target": {"entity_id": "switch.both"}},
        {"device_id": "abc", "domain": "light", "type": "turn_on", "entity_id": "light.a"},
    ],
)
def test_a_step_that_does_not(step) -> None:
    # Two scripts that start each other end the walk too.
    steps = {"script.x": [step], "script.other": [{"action": "script.x"}]}
    assert not _opens("script.x", steps)


def test_a_helper_an_automation_hears() -> None:
    """A script that turns a helper on does what the automation does that hears it."""
    home_steps = {"automation.other": [{"action": "lock.unlock"}], "automation.kettle": [{"action": "switch.turn_on", "entity_id": "switch.kettle"}]}
    for helper, is_heard in (("input_boolean.guest", True), ("switch.flag", True), ("input_boolean.tea", False)):
        domain = helper.split(".")[0]
        for step in (
            {"action": f"{domain}.turn_on", "target": {"entity_id": helper}},
            {"action": "homeassistant.toggle", "target": {"entity_id": helper}},
        ):
            steps = {**home_steps, "script.x": [step]}
            assert _opens("script.x", steps, for_guests=True) is is_heard, (helper, step)
            # A timer runs what somebody planned: a good night that turns on a
            # helper, which ends the alarm only when it goes off in the morning.
            assert not _opens("script.x", steps), (helper, step)


def test_two_that_hear_each_other_end_the_walk() -> None:
    steps = {"automation.loop": [{"action": "input_boolean.turn_on", "target": {"entity_id": "input_boolean.loop"}}]}
    assert not _opens("input_boolean.loop", steps, for_guests=True)


def test_a_light_at_a_door_is_a_light() -> None:
    def turns_on(switch: str) -> bool:
        return _opens("script.x", {"script.x": [{"action": "switch.turn_on", "target": {"entity_id": switch}}]}, for_guests=True)

    assert turns_on("switch.garage_door") and turns_on("switch.front_gate")
    assert not turns_on("switch.garage_light") and not turns_on("switch.garage_licht")
