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
}


def _home() -> object:
    return un.Home(
        lambda _: "", lambda one: CLASSES.get(one, ""), lambda one: MEMBERS.get(one, []),
        lambda one: ["lock.back"] if one == "button.identify" else [], STEPS.get, lambda one: one,
    )


@pytest.mark.parametrize(
    "entity_id",
    ["lock.back", "alarm_control_panel.house", "valve.garden", "cover.car", "cover.drive", "cover.garage_2", "script.welcome", "automation.arrive",
     "scene.home", "button.identify", "group.ways_in", "group.tasks", "switch.all"],
)
def test_it_opens_something(entity_id) -> None:
    assert pad.is_door(_home(), entity_id)


@pytest.mark.parametrize(
    "entity_id",
    ["cover.blind", "cover.glass", "cover.left", "script.night", "scene.film", "button.restart", "group.lamps", "switch.garage_light", "switch.pair"],
)
def test_it_does_not(entity_id) -> None:
    assert not pad.is_door(_home(), entity_id)


def test_the_answer_names_all_that_was_looked_at() -> None:
    got = pad.doors(_home(), ["script.night", "lock.back", "light.a", "sensor.door", "cover.blind"])
    # A light runs nothing else, so it needs no word.
    assert got == {"cover.blind": False, "lock.back": True, "script.night": False}


def test_what_the_user_may_not_read_is_left_out(monkeypatch) -> None:
    monkeypatch.setattr(pad, "home_of", lambda _: _home())
    hass = types.SimpleNamespace(states=types.SimpleNamespace(async_entity_ids=lambda: ["lock.back", "script.night"]))
    assert pad.pad_doors(hass, lambda one: one != "lock.back") == {"doors": {"script.night": False}}
