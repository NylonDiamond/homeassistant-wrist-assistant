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
    "scene.film": ["light.a", "cover.blind"], "scene.home": ["light.a", "lock.back"], "scene.of_a_bridge": [],
    # Groups: of covers, in each other, and round in a ring.
    "cover.ground_floor": ["cover.blind", "cover.car"], "cover.whole_house": ["cover.blind", "cover.ground_floor"], "cover.shades": ["cover.blind", "cover.left"],
    "cover.ring_a": ["cover.ring_b", "cover.blind"], "cover.ring_b": ["cover.ring_a"], "cover.ring_c": ["cover.ring_d"], "cover.ring_d": ["cover.ring_c", "cover.car"],
    "group.nest": ["group.lamps", "group.inner"], "group.inner": ["cover.whole_house"], "group.shades": ["cover.shades", "group.lamps"],
    "light.all": ["light.a", "light.b"], "light.with_signal": ["light.a", "light.signal"], "lock.all": ["lock.back"],
    # Made from a switch, both ways.
    "switch.relay": ["cover.car"], "light.of_switch": ["switch.garage_door"],
}
NAMES = {"select.mode": "House Alarm Mode", "number.position": "Garage door position", "button.kids_alarm": "Kids alarm clock snooze",
         "switch.opener": "GarageDoor", "script.blinds": "Open the blinds", "input_boolean.wake": "Wake up alarm", "remote.tv": "Garage TV",
         "remote.hall": "Gate remote"}
SIBLINGS = {"button.identify": ["lock.back"], "select.lock_sound": ["lock.back"], "switch.auto": ["lock.back"], "number.pulse": ["cover.car"],
            "number.keypad_light": ["lock.back"], "select.speed": ["fan.a"], "number.tilt": ["cover.blind"]}
STEPS = {
    "script.welcome": [{"action": "light.turn_on"}, {"action": "lock.unlock", "target": {"entity_id": "lock.back"}}],
    "script.night": [{"action": "lock.lock", "target": {"entity_id": "lock.back"}}, {"action": "light.turn_off", "target": {"area_id": "all"}}],
    "automation.arrive": [{"action": "script.welcome"}],
    "automation.hears_guest": [{"action": "lock.unlock", "target": {"entity_id": "lock.back"}}],
    "automation.hears_party": [{"action": "light.turn_on", "target": {"entity_id": "light.a"}}],
    "switch.made": [[{"action": "cover.open_cover", "target": {"entity_id": "cover.car"}}]],
    # A tile that calls these itself asks too.
    "script.webhook": [{"action": "rest_command.arrive"}], "script.pulse": [{"action": "mqtt.publish", "data": {"topic": "relay/3/set"}}],
    "script.mode": [{"action": "select.select_option", "target": {"entity_id": "select.mode"}, "data": {"option": "x"}}],
    "script.shades_up": [{"action": "cover.open_cover", "target": {"entity_id": "cover.ground_floor"}}],
    "script.by_room": [{"action": "cover.open_cover", "target": {"area_id": "drive"}}],
    "script.rf": [{"action": "remote.send_command", "data": {"device": "garage", "command": "press"}}],
    "script.says": [{"event": "come_in"}], "script.says_tea": [{"event": "tea"}], "automation.come_in": [{"action": "lock.unlock"}],
    "script.template": [{"action": "switch.turn_on", "target": {"entity_id": "{{ which }}"}}],
    "script.cinema": [
        {"action": "media_player.turn_on", "target": {"area_id": "den"}}, {"action": "hue.activate_scene", "data": {"scene": "x"}},
        {"action": "remote.send_command", "target": {"entity_id": "remote.tv"}, "data": {"device": "TV", "command": "power"}},
        {"action": "cover.open_cover", "target": {"area_id": "den"}}, {"delay": 2}, {"action": "notify.family", "data": {"message": "The door is open"}},
        {"condition": "state", "entity_id": "lock.back", "state": "locked"}, {"action": "homeassistant.turn_off", "target": {"entity_id": ["light.a", "cover.car"]}},
    ],
    "script.blinds": [{"action": "cover.open_cover", "target": {"entity_id": "cover.shades"}}],
    # A blind moved by a message stays a blind.
    "cover.by_message": [[{"action": "mqtt.publish", "data": {"topic": "blind/set"}}]], "automation.lamp_post": [{"action": "mqtt.publish", "data": {"topic": "lamp"}}],
}
AREAS = {"all": ["light.a"], "drive": ["cover.blind", "cover.drive"], "den": ["media_player.tv", "cover.blind", "lock.back"]}
HEARD = {
    "input_boolean.guest": ["automation.hears_guest"], "input_select.mode": ["automation.hears_guest"],
    "light.signal": ["automation.hears_guest"], "input_boolean.party": ["automation.hears_party"],
    # Its steps are not known: its name tells.
    "event:come_in": ["automation.come_in"], "media_player.den": ["automation.lamp_post"],
    "switch.ring": ["automation.open_gate"], "switch.bell": ["automation.chime"],
}


def _home() -> object:
    return un.Home(
        lambda one: NAMES.get(one, ""), lambda one: CLASSES.get(one, ""), lambda one: MEMBERS.get(one, []),
        lambda one: SIBLINGS.get(one, []), STEPS.get, lambda one: one,
        lambda one: HEARD.get(one, []), True, lambda target: AREAS.get(target["area_id"][0]), lambda one: "hue" if one == "scene.hue" else "",
    )


@pytest.mark.parametrize(
    "entity_id",
    ["lock.back", "alarm_control_panel.house", "valve.garden", "cover.car", "cover.drive", "cover.garage_2", "script.welcome", "automation.arrive",
     "scene.home", "button.identify", "group.ways_in", "group.tasks", "switch.all", "switch.garage_door", "input_boolean.open_gate", "input_boolean.guest",
     "input_select.mode", "light.signal", "switch.made", "switch.ring",
     # What is in a group, of whatever kind.
     "cover.ground_floor", "cover.whole_house", "cover.ring_c", "cover.ring_d", "group.nest", "group.inner", "light.with_signal", "lock.all",
     "cover.glass", "switch.relay", "light.of_switch",
     # By its name, and by the device it belongs to.
     "select.mode", "select.front_door_lock_mode", "number.garage_door_position", "number.position", "input_select.alarm_mode", "input_number.gate_position",
     "input_button.garage", "button.open_gate", "valve.water", "siren.house", "switch.opener", "switch.garagedoor", "remote.hall",
     "select.lock_sound", "switch.auto", "number.pulse",
     # What nobody can tell, and what is not known.
     "script.webhook", "script.pulse", "script.mode", "script.shades_up", "script.by_room", "script.rf", "script.says", "script.template",
     "script.not_read", "scene.of_a_bridge"],
)
def test_it_opens_something(entity_id) -> None:
    assert pad.is_door(_home(), entity_id)


@pytest.mark.parametrize(
    "entity_id",
    ["cover.shades", "cover.ring_a", "cover.ring_b", "group.shades", "light.all", "cover.by_message", "media_player.den", "script.cinema", "script.blinds",
     "script.says_tea", "scene.hue", "number.keypad_light", "select.speed", "number.tilt", "button.kids_alarm", "input_boolean.wake", "remote.tv",
     "fan.a", "media_player.tv", "climate.hall", "number.volume", "todo.shopping", "vacuum.robo",
     "cover.blind", "cover.left", "script.night", "scene.film", "button.restart", "group.lamps", "switch.garage_light", "switch.pair",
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


def test_what_is_made_of_what_in_a_real_home(monkeypatch) -> None:
    """A garage door made from a relay, a lamp made from a switch, and who hears a
    room, an event or a group."""
    entries = {"cover.garage": "one", "light.hall": "two"}
    registry = types.SimpleNamespace(async_get=lambda _: None)
    helpers = types.ModuleType("homeassistant.helpers")
    helpers.entity_registry = types.SimpleNamespace(
        async_get=lambda _: registry,
        async_entries_for_config_entry=lambda _, entry: [types.SimpleNamespace(entity_id=one) for one, held in entries.items() if held == entry],
    )
    monkeypatch.setitem(sys.modules, "homeassistant", types.ModuleType("homeassistant"))
    monkeypatch.setitem(sys.modules, "homeassistant.helpers", helpers)
    put_back = types.ModuleType(f"{_PKG}.put_back")
    put_back._referenced = lambda _, target: types.SimpleNamespace(
        referenced=set(), indirectly_referenced={"light.study", "input_select.mode"} if "study" in (target.get("area_id") or ()) else set())
    monkeypatch.setitem(sys.modules, f"{_PKG}.put_back", put_back)
    unlocks = types.SimpleNamespace(sequence=[{"action": "lock.unlock"}])
    states = {"cover.floor": ["cover.garage", "cover.blind"], "light.group": ["light.one", "light.two"], "group.ring": ["group.ring"]}
    hass = types.SimpleNamespace(
        states=types.SimpleNamespace(
            get=lambda one: types.SimpleNamespace(attributes={"entity_id": states[one]}) if one in states else None,
            async_entity_ids=lambda: ["light.one", "lock.front"],
        ),
        config_entries=types.SimpleNamespace(async_entries=lambda _: [
            types.SimpleNamespace(entry_id="one", options={"entity_id": "switch.relay"}), types.SimpleNamespace(entry_id="two", options={"entity_id": "switch.hall"}),
        ]),
        data={
            "automation": _Component(_Entity("automation.one", action_script=unlocks, _trigger_config=[
                {"trigger": "light.turned_on", "target": {"area_id": "study"}}, {"trigger": "event", "event_type": "come_in"},
                {"trigger": "state", "entity_id": "light.group"}, {"trigger": "template", "value_template": "{{ states.input_select.guest.state }}"},
            ])),
            "script": _Component(
                _Entity("script.in", script=types.SimpleNamespace(sequence=[{"event": "come_in"}])),
                _Entity("script.room", script=types.SimpleNamespace(sequence=[{"action": "homeassistant.toggle", "target": {"area_id": "study"}}])),
                _Entity("script.porch", script=types.SimpleNamespace(sequence=[{"action": "light.turn_on", "target": {"area_id": "porch"}}])),
                _Entity("script.all", script=types.SimpleNamespace(sequence=[{"action": "homeassistant.turn_on", "target": {"entity_id": "all"}}])),
            ),
            "cover": _Component(
                _Entity("cover.gate", _action_scripts={"open": types.SimpleNamespace(sequence=[{"action": "switch.turn_on", "target": {"entity_id": "switch.pulse"}}])}),
                _Entity("cover.shade", _action_scripts={"open": types.SimpleNamespace(sequence=[{"action": "switch.turn_on", "target": {"entity_id": "switch.motor"}}])}),
            ),
        },
    )
    home = un.home_of(hass, for_guests=True)
    for one in ("switch.relay", "switch.pulse", "cover.floor", "light.study", "input_select.mode", "input_select.guest", "light.one", "light.group", "script.in", "script.room", "script.all"):
        assert pad.is_door(home, one), one
    for one in ("switch.hall", "light.hall", "switch.motor", "cover.shade", "group.ring", "light.three", "script.porch"):
        assert not pad.is_door(home, one), one
