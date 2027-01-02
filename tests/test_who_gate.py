"""What a Kids or Guest device may ask of Home Assistant (``who_gate.py``)."""

from __future__ import annotations

import ast
import importlib.util
import re
from pathlib import Path

import pytest

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_spec = importlib.util.spec_from_file_location("who_gate_under_test", _PKG_DIR / "who_gate.py")
gate = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gate)

SWIFT = Path(__file__).resolve().parents[2] / "wrist-assistant-app" / "Shared" / "Pad" / "PadLockGate.swift"
LISTS = {"changes": gate.CHANGES, "doors": gate.DOORS, "looked at": gate.LOOKED_AT, "reads": gate._READS, "deeds": gate._DEEDS, "upkeep": gate._UPKEEP}

OPENS = {"lock.front", "alarm_control_panel.house", "valve.garden", "cover.garage", "script.welcome", "scene.home", "button.gate", "input_select.mode", "remote.gate"}
TIMERS = {"lock.front": "lock", "cover.garage": "open", "valve.garden": "off", "switch.pool_valve": "off"}


def _gate(asked=None):
    return gate.Gate(OPENS.__contains__, lambda: asked or {}, TIMERS.get)


def _opens(op: str, body: dict, asked=None) -> bool:
    return gate.may_open(op, body, _gate(asked))


def _service(call: str, entity_id=None, **more) -> dict:
    domain, service = call.split(".")
    return {"domain": domain, "service": service, **({"entity_id": entity_id} if entity_id else {}), **more}


def _signed_ops() -> set[str]:
    tree = ast.parse((_PKG_DIR / "wa_v2_views.py").read_text())
    for node in tree.body:
        if isinstance(node, ast.AnnAssign) and getattr(node.target, "id", "") == "_OP_HANDLERS":
            return {key.value for key in node.value.keys}
    raise AssertionError("no _OP_HANDLERS")


def test_every_signed_op_is_in_one_list() -> None:
    """A new op goes in a list of who_gate.py: is it a change, may it open a door,
    or neither? Put it in PadLockGate.swift of the app too."""
    ops = _signed_ops()
    assert len(ops) > 100
    counts = {op: [name for name, listed in LISTS.items() if op in listed] for op in ops}
    assert {op: names for op, names in counts.items() if len(names) != 1} == {}


def test_no_op_is_in_two_lists() -> None:
    assert sum(len(listed) for listed in LISTS.values()) == len(frozenset().union(*LISTS.values()))


@pytest.mark.skipif(not SWIFT.exists(), reason="the app's repo is not beside this one")
def test_the_app_shuts_what_home_assistant_shuts() -> None:
    source = SWIFT.read_text()

    def listed(name: str) -> set[str]:
        return set(re.findall(r'"([a-z_0-9]+)"', re.search(rf"let {name}: Set<String> = \[(.*?)\]", source, re.S).group(1)))

    ops = _signed_ops()
    assert listed("changes") <= gate.CHANGES
    # The app sends these by itself later, and stops them at their screens.
    of_old_apps = {"set_snapshot_crop", "set_stream_entity", "set_snapshot_concurrency"}
    assert (gate.CHANGES & ops) - listed("changes") - of_old_apps <= listed("changedElsewhere")
    assert listed("doors") - {"webhook_button"} == gate.DOORS
    assert listed("plain") == gate._PLAIN


@pytest.mark.parametrize("body", [
    _service("lock.unlock", "lock.front"), _service("lock.open", "lock.front"), _service("alarm_control_panel.alarm_disarm", "alarm_control_panel.house"),
    _service("alarm_control_panel.alarm_arm_away", "alarm_control_panel.house"), _service("valve.open_valve", "valve.garden"),
    _service("cover.open_cover", "cover.garage"), _service("cover.toggle", "cover.garage"), _service("cover.open_cover"),
    _service("cover.open_cover", target={"area_id": "garage"}), _service("homeassistant.turn_off", "lock.front"), _service("homeassistant.toggle", "cover.garage"),
    _service("homeassistant.turn_on", target={"label_id": "doors"}), _service("script.welcome"), _service("script.turn_on", "script.welcome"),
    _service("scene.turn_on", "scene.home"), _service("button.press", "button.gate"), _service("shell_command.open_gate"), _service("python_script.x"),
    _service("automation.turn_off", "automation.night"), _service("mqtt.publish", service_data={"topic": "door"}), _service("camera.turn_off", "camera.front"),
    _service("calendar.create_event", "calendar.family"), _service("input_select.select_option", "input_select.mode"),
    _service("cover.set_cover_position", "cover.garage", service_data={"position": 50}), _service("cover.set_cover_position", "cover.garage"),
    _service("light.turn_on", "lock.front"), _service("light.turn_on", ["light.a", "lock.front"]),
    # Which helper it is, nobody can tell.
    *(_service(call, target={"area_id": "hall"}) for call in ("input_select.select_option", "select.select_option", "input_number.set_value", "number.set_value", "input_text.set_value", "text.set_value", "timer.start")),
    _service("input_select.select_next", target={"label_id": "mode"}), _service("input_select.select_option", service_data={"device_id": "x"}), _service("input_text.set_value"),
    _service("remote.send_command", "remote.gate"),
    # Odd input.
    {}, {"domain": "light"}, {"domain": None, "service": "turn_on"}, _service("switch.turn_on", "{{ states.lock }}"),
    _service("switch.turn_on", {"a": 1}), _service("LOCK.UNLOCK", "LOCK.FRONT"), _service("switch.turn_on", "switch.a, cover.garage"),
    _service("cover.set_cover_position", "cover.garage", service_data={"position": False}),
])
def test_a_service_that_waits_for_the_pin(body) -> None:
    assert _opens("service", body)


@pytest.mark.parametrize("body", [
    _service("lock.lock", "lock.front"), _service("lock.lock"), _service("cover.close_cover", "cover.garage"), _service("cover.stop_cover", "cover.garage"),
    _service("cover.set_cover_position", "cover.garage", service_data={"position": 0}), _service("valve.close_valve", "valve.garden"),
    _service("light.turn_on", "light.a"), _service("light.turn_off", target={"area_id": "kitchen"}), _service("switch.toggle", "switch.fan"),
    _service("cover.open_cover", "cover.blind"), _service("script.turn_on", "script.night"), _service("scene.turn_on", "scene.film"),
    _service("media_player.play_media", "media_player.tv"), _service("climate.set_temperature", "climate.hall"), _service("calendar.get_events", "calendar.family"),
    _service("siren.turn_off", "siren.house"), _service("switch.turn_off", "switch.pool_valve"), _service("vacuum.return_to_base", "vacuum.robo"),
    _service("todo.add_item", "todo.shopping"), _service("input_select.select_option", "input_select.film"), _service("climate.set_temperature", target={"area_id": "hall"}),
])
def test_a_service_that_goes(body) -> None:
    assert not _opens("service", body)


def test_what_a_tile_asks_about_waits_too() -> None:
    body = _service("switch.turn_on", "switch.heater")
    assert not _opens("service", body)
    assert _opens("service", body, {"switch.heater": True})
    # A vacuum asks by itself, unless somebody said that it does not.
    start = _service("vacuum.start", "vacuum.robo")
    assert _opens("service", start) and not _opens("service", start, {"vacuum.robo": False})
    assert _opens("vacuum_clean", {"entity_id": "vacuum.robo"}) and not _opens("vacuum_clean", {"entity_id": "vacuum.robo"}, {"vacuum.robo": False})
    hold = {"entity_id": "remote.tv", "action": "hold_start", "command": "open"}
    assert _opens("remote_command", hold, {"remote.tv": True}) and not _opens("remote_command", {**hold, "action": "hold_stop"}, {"remote.tv": True})
    # No tile's word opens a lock.
    assert _opens("service", _service("lock.unlock", "lock.front"), {"lock.front": False})


def test_the_things_of_a_photo_go_as_those_of_any_tile_do() -> None:
    """A page names only the photo. Home Assistant looks at what a call opens and
    never at which page it is on, so a lamp in a photo goes and a door waits."""
    page = {"pages": [{"items": [{"entityId": "photo_scene.1E5B2C0A-0000-4000-8000-000000000001"}]}]}
    asked = gate.asked_of(page)
    assert asked == {}
    for body in (_service("light.turn_on", "light.left", service_data={"brightness_pct": 40}), _service("light.turn_off", "light.left"), _service("climate.set_temperature", "climate.hall")):
        assert not _opens("service", body, asked)
    assert _opens("service", _service("lock.unlock", "lock.front"), asked) and _opens("service", _service("cover.open_cover", "cover.garage"), asked)
    assert "photo_scene_get" in gate.HARMLESS and "photo_scene_picture" in gate.HARMLESS


def test_what_the_tiles_ask_about_is_read_from_its_pages() -> None:
    tile = {"entityId": "switch.a", "requiresConfirmation": True, "tapDoes": {"entityId": "script.x"}, "holdDoes": {"entityId": 4}, "slide": {"upOn": {"entityId": "light.b"}}}
    quiet = {"entityId": "vacuum.robo", "requiresConfirmation": False}
    document = {"pages": [{"items": [tile, quiet, None, {"entityId": "light.c"}]}, {"items": [{"entityId": "switch.a", "requiresConfirmation": False}]}, 3]}
    assert gate.asked_of(document) == {"switch.a": True, "script.x": True, "light.b": True, "vacuum.robo": False}
    assert gate.asked_of(None) == gate.asked_of({"pages": "no"}) == {}


@pytest.mark.parametrize(("op", "body", "opens"), [
    # Its end is read here, never taken from the call.
    ("timed_action_change", {"entity_id": "lock.front", "end": "now"}, False),
    ("timed_action_change", {"entity_id": "cover.garage", "end": "now", "timer_end": "close"}, True),
    ("timed_action_change", {"entity_id": "cover.garage", "end": "cancel"}, False),
    ("timed_action_change", {"entity_id": "lock.front", "end": "cancel"}, True),
    ("timed_action_change", {"entity_id": "lock.front", "minutes": 5}, True),
    ("timed_action_change", {"entity_id": "switch.pool_valve", "end": "now"}, False),
    ("timed_action_change", {"entity_id": "automation.night", "end": "now"}, False),
    ("timed_action_change", {"entity_id": "automation.night", "minutes": 5}, True),
    ("timed_action_change", {"entity_id": "light.a", "minutes": 5}, False),
    ("timed_action_change", {}, True),
    ("timed_action_start", {"entity_id": "light.a"}, False),
    ("timed_action_start", {"entity_id": "lock.front"}, True),
    ("timed_action_start", {"entity_id": "automation.night"}, True),
    ("timed_action_start", {"entity_id": 7}, True),
    ("live_action", {"action": "close", "entity_id": "cover.garage"}, False),
    ("live_action", {"action": "disarm"}, True),
    ("live_action", {}, True),
    ("live_action", {"action": "end", "entity_id": "lock.front"}, False),
    ("live_action", {"action": "turn_on", "thing": "light.a"}, False),
    ("live_action", {"action": "turn_on", "thing": "script.welcome"}, True),
    ("live_action", {"action": "open", "thing": "cover.garage"}, True),
    ("house_lock_up", {"arm": False}, False),
    ("house_lock_up", {}, True),
    ("put_back_do", {}, False),
    ("put_back_do", {"confirmed": ["lock.front"]}, True),
    ("camera_act", {"action": "light_on"}, False),
    ("camera_act", {"action": "siren_on"}, True),
    ("http_action_run", {"id": "x"}, True),
    ("remote_command", {"entity_id": "remote.tv", "action": "hold_start", "command": "up"}, False),
    ("remote_command", {"entity_id": "remote.gate", "action": "hold_start", "command": "up"}, True),
    ("remote_command", {"entity_id": "REMOTE.GATE", "action": "hold_start", "command": "up"}, True),
    ("remote_command", {"entity_id": "remote.gate", "action": "hold_stop"}, False),
    ("fire_event", {"event_type": "x"}, True),
    ("room_put_back", {}, True),
    ("an_op_of_next_year", {}, True),
    ("state", {"entity_id": "lock.front"}, False),
])
def test_the_other_calls(op, body, opens) -> None:
    assert _opens(op, body) is opens
