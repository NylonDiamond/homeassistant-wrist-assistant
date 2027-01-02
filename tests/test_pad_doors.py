"""What a locked iPad must not run (``pad_doors.py``): the locks, the garage and
the alarm, and each script, scene, button and group that reaches one of them.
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
pad = importlib.import_module(f"{_PKG}.pad_doors")
un = importlib.import_module(f"{_PKG}.unattended")

CLASSES = {"cover.car": "garage", "cover.drive": "gate", "cover.blind": "blind", "cover.glass": "window"}
MEMBERS = {
    "group.ways_in": ["lock.back", "light.a"], "group.lamps": ["light.a"], "group.tasks": ["script.welcome"],
    "switch.all": ["switch.a", "cover.car"], "switch.pair": ["switch.a", "switch.b"],
    "scene.film": ["light.a", "cover.blind"], "scene.home": ["light.a", "lock.back"],
}
STEPS = {
    "script.welcome": [{"action": "light.turn_on"}, {"action": "lock.unlock", "target": {"entity_id": "lock.back"}}],
    "script.night": [{"action": "lock.lock", "target": {"entity_id": "lock.back"}}, {"action": "light.turn_off", "target": {"area_id": "all"}}],
    "automation.arrive": [{"action": "script.welcome"}],
    "automation.hears_guest": [{"action": "lock.unlock", "target": {"entity_id": "lock.back"}}],
    "automation.hears_party": [{"action": "light.turn_on", "target": {"entity_id": "light.a"}}],
    "switch.made": [[{"action": "cover.open_cover", "target": {"entity_id": "cover.car"}}]],
}
HEARD = {
    "input_boolean.guest": ["automation.hears_guest"], "input_select.mode": ["automation.hears_guest"],
    "light.signal": ["automation.hears_guest"], "input_boolean.party": ["automation.hears_party"],
    # Its steps are not known: its name tells.
    "switch.ring": ["automation.open_gate"], "switch.bell": ["automation.chime"],
}


def _home() -> object:
    return un.Home(
        lambda _: "", lambda one: CLASSES.get(one, ""), lambda one: MEMBERS.get(one, []),
        lambda one: ["lock.back"] if one == "button.identify" else [], STEPS.get, lambda one: one,
        lambda one: HEARD.get(one, []), True,
    )


@pytest.mark.parametrize(
    "entity_id",
    ["lock.back", "alarm_control_panel.house", "valve.garden", "cover.car", "cover.drive", "cover.garage_2", "script.welcome", "automation.arrive",
     "scene.home", "button.identify", "group.ways_in", "group.tasks", "switch.all", "switch.garage_door", "input_boolean.open_gate", "input_boolean.guest",
     "input_select.mode", "light.signal", "switch.made", "switch.ring"],
)
def test_it_opens_something(entity_id) -> None:
    assert pad.is_door(_home(), entity_id)


@pytest.mark.parametrize(
    "entity_id",
    ["cover.blind", "cover.glass", "cover.left", "script.night", "scene.film", "button.restart", "group.lamps", "switch.garage_light", "switch.pair",
     "input_boolean.party", "switch.bell", "switch.coffee", "light.a", "input_select.scene"],
)
def test_it_does_not(entity_id) -> None:
    assert not pad.is_door(_home(), entity_id)


def test_the_answer_names_all_that_was_looked_at() -> None:
    got = pad.doors(_home(), ["script.night", "lock.back", "light.a", "light.signal", "sensor.door", "cover.blind"])
    # A light needs no word, but for the one that an automation waits for.
    assert got == {"cover.blind": False, "light.signal": True, "lock.back": True, "script.night": False}


class _Entity:
    def __init__(self, entity_id: str, **held) -> None:
        self.entity_id = entity_id
        self.__dict__.update(held)


class _Component:
    def __init__(self, *entities: _Entity) -> None:
        self.entities = entities

    def get_entity(self, entity_id: str):
        return next((one for one in self.entities if one.entity_id == entity_id), None)


def test_the_triggers_of_a_real_home(monkeypatch) -> None:
    """Who hears what, from the automations as Home Assistant keeps them."""
    registry = types.SimpleNamespace(async_get=lambda one: types.SimpleNamespace(entity_id="switch.by_id") if one == "a" * 32 else None)
    helpers = types.ModuleType("homeassistant.helpers")
    helpers.entity_registry = types.SimpleNamespace(async_get=lambda _: registry)
    monkeypatch.setitem(sys.modules, "homeassistant", types.ModuleType("homeassistant"))
    monkeypatch.setitem(sys.modules, "homeassistant.helpers", helpers)
    opens = types.SimpleNamespace(sequence=[{"action": "lock.unlock"}])
    hass = types.SimpleNamespace(
        states=types.SimpleNamespace(get=lambda _: None),
        data={
            "automation": _Component(
                _Entity("automation.one", action_script=opens, _trigger_config=[
                    {"trigger": "state", "entity_id": ["input_boolean.guest"], "to": "on"},
                    {"trigger": "template", "value_template": types.SimpleNamespace(template="{{ is_state('input_select.mode', 'x') }}")},
                    {"trigger": "device", "domain": "switch", "type": "turned_on", "entity_id": "a" * 32},
                ]),
                # It only looks at this one, or sets it.
                _Entity("automation.two", action_script=types.SimpleNamespace(sequence=[{"action": "lock.unlock"}, {"action": "switch.turn_on", "entity_id": "switch.fan"}]),
                        _trigger_config=[{"trigger": "time", "at": "07:00"}]),
            ),
            "switch": _Component(_Entity("switch.made", _action_scripts={"turn_on": opens})),
        },
    )
    home = un.home_of(hass, for_guests=True)
    assert all(pad.is_door(home, one) for one in ("input_boolean.guest", "input_select.mode", "switch.by_id", "switch.made"))
    assert not pad.is_door(home, "switch.fan") and not pad.is_door(home, "input_boolean.other")


def test_what_the_user_may_not_read_is_left_out(monkeypatch) -> None:
    monkeypatch.setattr(pad, "home_of", lambda _, for_guests: _home())
    hass = types.SimpleNamespace(states=types.SimpleNamespace(async_entity_ids=lambda: ["lock.back", "script.night"]))
    assert pad.pad_doors(hass, lambda one: one != "lock.back") == {"doors": {"script.night": False}}
