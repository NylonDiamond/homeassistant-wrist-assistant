"""Unit tests for the camera full screen buttons (``camera_controls.py``, app
repo ``docs/camera_full_screen_plan_2026-12.md``).

The module runs against a small stand-in for Home Assistant, with the modules
it imports stubbed. The cameras are the shapes of a real Reolink NVR setup: a
doorbell with a siren, privacy mode and five detection sensors, two yard
cameras with a floodlight, a siren and four sensors each, and a garage camera
with motion only. Covered: the parts of each, the order of the active kinds,
the events (24 hours, newest first, at most 20, motion near a specific one
dropped), every ``camera_act`` action and refusal, the siren turned off after
10 s when it takes no duration, the clip token, finding a recording and
downloading it from the Reolink host.
"""

from __future__ import annotations

import asyncio
import base64
import importlib.util
import itertools
import sys
import time
import types
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "camera_controls.py"


@pytest.fixture(scope="module")
def cc():
    spec = importlib.util.spec_from_file_location("wa_camera_controls_test", _PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules["wa_camera_controls_test"] = module
    spec.loader.exec_module(module)
    yield module
    sys.modules.pop("wa_camera_controls_test", None)


# ── a stand-in for Home Assistant ──────────────────────────────────────


class _State:
    def __init__(self, entity_id: str, state: str, attributes: dict[str, Any], changed: float = 1_700_000_000.0):
        self.entity_id = entity_id
        self.state = state
        self.attributes = attributes
        self.last_changed = datetime.fromtimestamp(changed, UTC)


class _States:
    def __init__(self) -> None:
        self.table: dict[str, _State] = {}

    def get(self, entity_id: str) -> _State | None:
        return self.table.get(entity_id)


class _Entry:
    def __init__(self, entity_id: str, device_id: str | None, translation_key: str | None = None, **extra: Any):
        self.entity_id = entity_id
        self.device_id = device_id
        self.translation_key = translation_key
        self.disabled_by = extra.get("disabled_by")
        self.device_class = None
        self.original_device_class = extra.get("device_class")
        self.platform = extra.get("platform", "reolink")
        self.config_entry_id = extra.get("config_entry_id", "entry.nvr")
        self.unique_id = extra.get("unique_id", f"aa:bb:cc_{device_id}_{entity_id}")


class _Handle:
    def __init__(self, delay: float, callback: Any) -> None:
        self.delay = delay
        self.callback = callback
        self.cancelled = False

    def cancel(self) -> None:
        self.cancelled = True


class _Loop:
    def __init__(self) -> None:
        self.later: list[_Handle] = []

    def call_later(self, delay: float, callback: Any) -> _Handle:
        handle = _Handle(delay, callback)
        self.later.append(handle)
        return handle


class _Services:
    def __init__(self, hass: _Hass) -> None:
        self.calls: list[tuple[str, str, dict[str, Any], Any]] = []
        self._hass = hass
        self.fail = False

    async def async_call(self, domain: str, service: str, data: dict[str, Any], blocking: bool = False, context: Any = None) -> None:
        if self.fail:
            raise RuntimeError("refused")
        self.calls.append((domain, service, dict(data), context))
        target = self._hass.states.get(data["entity_id"])
        if target is not None and service in ("turn_on", "turn_off"):
            target.state = "on" if service == "turn_on" else "off"


class _User:
    def __init__(self, readable: set[str] | None = None, controllable: set[str] | None = None) -> None:
        self.is_active = True
        readable_set, controllable_set = readable, controllable

        def check(entity_id: str, policy: str) -> bool:
            allowed = readable_set if policy == "read" else controllable_set
            return allowed is None or entity_id in allowed

        self.permissions = types.SimpleNamespace(check_entity=check)


class _Hass:
    def __init__(self) -> None:
        self.states = _States()
        self.services = _Services(self)
        self.loop = _Loop()
        self.tasks: list[asyncio.Task[Any]] = []
        self.users: dict[str, _User] = {}
        self.config = types.SimpleNamespace(components={"recorder", "media_source"})
        self.entries: dict[str, Any] = {}
        self.config_entries = types.SimpleNamespace(async_get_entry=self.entries.get)

        async def get_user(user_id: str) -> _User | None:
            return self.users.get(user_id)

        self.auth = types.SimpleNamespace(async_get_user=get_user)

    def async_create_task(self, coro: Any, name: str | None = None) -> asyncio.Task[Any]:
        task = asyncio.get_event_loop().create_task(coro)
        self.tasks.append(task)
        return task

    async def async_add_executor_job(self, fn: Any, *args: Any) -> Any:
        return fn(*args)


DEVICES = {
    "dev.doorbell": types.SimpleNamespace(id="dev.doorbell", name="Reolink Video Doorbell PoE W", name_by_user=None),
    "dev.yard": types.SimpleNamespace(id="dev.yard", name="Camera1", name_by_user=None),
    "dev.yard2": types.SimpleNamespace(id="dev.yard2", name="Camera1", name_by_user=None),
    "dev.garage": types.SimpleNamespace(id="dev.garage", name="Garage", name_by_user=None),
}

# entity_id: (device, translation key, state, attributes)
ENTITIES: dict[str, tuple[str, str | None, str, dict[str, Any]]] = {}


def _add(entity_id: str, device: str, key: str | None = None, state: str = "off", **attributes: Any) -> None:
    ENTITIES[entity_id] = (device, key, state, attributes)


SIREN_FEATURES = 1 | 2 | 8 | 16  # on, off, volume, duration
for suffix in ("fluent", "clear", "snapshots_fluent_lens_0"):
    _add(f"camera.reolink_video_doorbell_poe_w_{suffix}", "dev.doorbell", state="idle")
_add("siren.reolink_video_doorbell_poe_w_siren", "dev.doorbell", "siren", supported_features=SIREN_FEATURES)
_add("switch.reolink_video_doorbell_poe_w_privacy_mode", "dev.doorbell", "privacy_mode")
_add("switch.reolink_video_doorbell_poe_w_siren_on_event", "dev.doorbell", "siren_on_event")
_add("switch.reolink_video_doorbell_poe_w_privacy_mask", "dev.doorbell", "privacy_mask")
_add("binary_sensor.reolink_video_doorbell_poe_w_motion", "dev.doorbell", None, device_class="motion")
for kind in ("person", "package", "visitor", "vehicle"):
    _add(f"binary_sensor.reolink_video_doorbell_poe_w_{kind}", "dev.doorbell", kind)
_add("binary_sensor.reolink_video_doorbell_poe_w_sleep", "dev.doorbell", "sleep")
_add("light.reolink_video_doorbell_poe_w_status_led", "dev.doorbell", "status_led")

for tail, device in (("", "dev.yard"), ("_2", "dev.yard2")):
    for suffix in ("fluent", "clear"):
        _add(f"camera.camera1_{suffix}{tail}", device, state="idle")
    _add(f"light.camera1_floodlight{tail}", device, "floodlight")
    _add(f"siren.camera1_siren{tail}", device, "siren", supported_features=SIREN_FEATURES)
    _add(f"binary_sensor.camera1_motion{tail}", device, None, device_class="motion")
    _add(f"binary_sensor.camera1_person{tail}", device, "person")
    _add(f"binary_sensor.camera1_vehicle{tail}", device, "vehicle")
    _add(f"binary_sensor.camera1_animal{tail}", device, "pet")
    _add(f"binary_sensor.camera1_crossline_person{tail}", device, "crossline_person")
    _add(f"switch.camera1_infrared_lights_in_night_mode{tail}", device, "ir_lights")
    _add(f"select.camera1_floodlight_mode{tail}", device, "floodlight_mode", options=["off", "auto"])
    _add(f"number.camera1_floodlight_turn_on_brightness{tail}", device, "floodlight_brightness", state="80")

_add("camera.garage_fluent", "dev.garage", state="idle")
_add("binary_sensor.garage_motion", "dev.garage", None, device_class="motion")


@pytest.fixture
def ha(cc):
    """The stubbed modules and a home with the cameras above."""
    saved = dict(sys.modules)
    hass = _Hass()
    entries: dict[str, _Entry] = {}

    def stub(name: str, **attrs: object) -> types.ModuleType:
        module = sys.modules.get(name) or types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        sys.modules[name] = module
        return module

    for entity_id, (device, key, state, attributes) in ENTITIES.items():
        attributes = dict(attributes)
        attributes.setdefault("friendly_name", entity_id.split(".", 1)[1].replace("_", " ").title())
        hass.states.table[entity_id] = _State(entity_id, state, attributes)
        entries[entity_id] = _Entry(entity_id, device, key, device_class=attributes.get("device_class"))

    registry = types.SimpleNamespace(async_get=entries.get, entities=entries)
    stub("homeassistant")
    stub("homeassistant.auth")
    stub("homeassistant.auth.permissions")
    stub("homeassistant.auth.permissions.const", POLICY_CONTROL="control", POLICY_READ="read")
    stub("homeassistant.helpers")
    stub(
        "homeassistant.helpers.entity_registry",
        async_get=lambda _hass: registry,
        async_entries_for_device=lambda reg, device_id: [e for e in reg.entities.values() if e.device_id == device_id],
    )
    stub(
        "homeassistant.helpers.device_registry",
        async_get=lambda _hass: types.SimpleNamespace(async_get=DEVICES.get),
    )
    history: dict[str, list[tuple[str, float]]] = {}
    reads: list[str] = []

    def changes(_hass: Any, start: datetime, end: datetime, entity_id: str, **_kwargs: Any) -> dict[str, list[Any]]:
        reads.append(entity_id)
        rows = [
            types.SimpleNamespace(state=state, last_changed_timestamp=at)
            for state, at in history.get(entity_id, [])
            if start.timestamp() <= at <= end.timestamp()
        ]
        return {entity_id: rows}

    recorder = types.SimpleNamespace(async_add_executor_job=hass.async_add_executor_job)
    stub("homeassistant.components")
    stub("homeassistant.components.recorder", get_instance=lambda _hass: recorder)
    stub("homeassistant.components.recorder.history", state_changes_during_period=changes)
    stub("homeassistant.util")
    stub("homeassistant.util.dt", get_default_time_zone=lambda: UTC)
    yield types.SimpleNamespace(hass=hass, entries=entries, history=history, reads=reads, stub=stub)
    for key in list(sys.modules):
        if key not in saved:
            del sys.modules[key]
    sys.modules.update(saved)


def run(coro: Any) -> Any:
    return asyncio.run(coro)


def parts(cc, ha, entity_id: str, user_id: str | None = None) -> dict[str, Any]:
    return run(cc.CameraControls(ha.hass).async_parts(entity_id, user_id))


# ── the parts ──────────────────────────────────────────────────────────


def test_the_doorbell_has_a_siren_and_privacy_and_no_light(cc, ha) -> None:
    reply = parts(cc, ha, "camera.reolink_video_doorbell_poe_w_fluent")
    assert reply["entity_id"] == "camera.reolink_video_doorbell_poe_w_fluent"
    assert reply["siren"] == {"entity_id": "siren.reolink_video_doorbell_poe_w_siren", "duration": True}
    assert reply["privacy"] == {"entity_id": "switch.reolink_video_doorbell_poe_w_privacy_mode", "on": False}
    # The status LED is not a floodlight.
    assert reply["light"] is None
    assert reply["ptz"] is None
    assert reply["active"] is None
    assert reply["events"] == []
    assert reply["recordings"] is False


def test_every_camera_of_a_device_gets_the_same_parts(cc, ha) -> None:
    fluent = parts(cc, ha, "camera.reolink_video_doorbell_poe_w_fluent")
    for other in ("camera.reolink_video_doorbell_poe_w_clear", "camera.reolink_video_doorbell_poe_w_snapshots_fluent_lens_0"):
        reply = parts(cc, ha, other)
        assert {k: v for k, v in reply.items() if k != "entity_id"} == {
            k: v for k, v in fluent.items() if k != "entity_id"
        }


def test_the_yard_cameras_have_their_own_floodlight_and_siren(cc, ha) -> None:
    front = parts(cc, ha, "camera.camera1_fluent")
    back = parts(cc, ha, "camera.camera1_fluent_2")
    assert front["light"] == {"entity_id": "light.camera1_floodlight", "on": False}
    assert front["siren"]["entity_id"] == "siren.camera1_siren"
    assert front["privacy"] is None
    assert back["light"]["entity_id"] == "light.camera1_floodlight_2"
    assert back["siren"]["entity_id"] == "siren.camera1_siren_2"
    clear = parts(cc, ha, "camera.camera1_clear_2")
    assert clear["light"]["entity_id"] == "light.camera1_floodlight_2"


def test_the_garage_has_only_motion(cc, ha) -> None:
    reply = parts(cc, ha, "camera.garage_fluent")
    assert reply["siren"] is reply["light"] is reply["privacy"] is reply["ptz"] is None
    ha.hass.states.table["binary_sensor.garage_motion"].state = "on"
    assert parts(cc, ha, "camera.garage_fluent")["active"] == "motion"


def test_the_sensors_and_their_kinds(cc) -> None:
    def kind(entity_id: str, key: str | None = None, device_class: str | None = None, name: str | None = None):
        return cc.sensor_kind(entity_id, key, device_class, name, "Reolink Video Doorbell PoE W")

    assert kind("binary_sensor.reolink_video_doorbell_poe_w_motion", None, "motion") == "motion"
    assert kind("binary_sensor.reolink_video_doorbell_poe_w_person", "person") == "person"
    assert kind("binary_sensor.x_animal", "pet") == "animal"
    assert kind("binary_sensor.x_bike", "non-motor_vehicle") == "vehicle"
    assert kind("binary_sensor.x_face", "face") == "face"
    # A line or a zone repeats the plain sensor; sleep is no detection.
    assert kind("binary_sensor.x_crossline_person", "crossline_person") is None
    assert kind("binary_sensor.reolink_video_doorbell_poe_w_sleep", "sleep") is None
    # The device's own name ("doorbell") never makes a kind; by the name word.
    assert kind("binary_sensor.reolink_video_doorbell_poe_w_package_detected") == "package"
    assert kind("binary_sensor.porch_occupancy", None, "occupancy") == "motion"
    assert kind("sensor.reolink_video_doorbell_poe_w_person", "person") is None


def test_the_most_specific_kind_on_wins(cc, ha) -> None:
    table = ha.hass.states.table
    doorbell = "camera.reolink_video_doorbell_poe_w_fluent"
    table["binary_sensor.reolink_video_doorbell_poe_w_motion"].state = "on"
    assert parts(cc, ha, doorbell)["active"] == "motion"
    table["binary_sensor.reolink_video_doorbell_poe_w_vehicle"].state = "on"
    assert parts(cc, ha, doorbell)["active"] == "vehicle"
    table["binary_sensor.reolink_video_doorbell_poe_w_person"].state = "on"
    assert parts(cc, ha, doorbell)["active"] == "person"
    table["binary_sensor.reolink_video_doorbell_poe_w_package"].state = "on"
    assert parts(cc, ha, doorbell)["active"] == "package"
    table["binary_sensor.reolink_video_doorbell_poe_w_visitor"].state = "on"
    assert parts(cc, ha, doorbell)["active"] == "visitor"
    found = {"sensors": {"a": "animal", "f": "face", "m": "motion"}}
    states = {"a": ("on", {}), "f": ("on", {}), "m": ("on", {})}
    assert cc.active_kind(found["sensors"], states.get) == "animal"
    states["a"] = ("off", {})
    assert cc.active_kind(found["sensors"], states.get) == "face"


def test_parts_of_another_device_are_never_the_cameras(cc, ha) -> None:
    # The yard's siren and floodlight are not the garage's.
    reply = parts(cc, ha, "camera.garage_fluent")
    assert reply["siren"] is None and reply["light"] is None


def test_a_part_the_user_may_not_read_is_left_out(cc, ha) -> None:
    ha.hass.users["u"] = _User(readable={"camera.camera1_fluent", "siren.camera1_siren"})
    reply = parts(cc, ha, "camera.camera1_fluent", "u")
    assert reply["siren"]["entity_id"] == "siren.camera1_siren"
    assert reply["light"] is None
    with pytest.raises(cc.CameraError) as err:
        parts(cc, ha, "camera.garage_fluent", "u")
    assert err.value.code == "not_permitted"


def test_bad_cameras_are_refused(cc, ha) -> None:
    with pytest.raises(cc.CameraError) as err:
        parts(cc, ha, "camera.nowhere")
    assert err.value.code == "not_found"
    with pytest.raises(cc.CameraError) as err:
        parts(cc, ha, "light.camera1_floodlight")
    assert err.value.code == "invalid"


def test_ptz_presets_and_move_buttons(cc) -> None:
    states = {
        "camera.ptz": ("idle", {}),
        "select.ptz_ptz_preset": ("Gate", {"options": ["Gate", "Porch"]}),
        "button.ptz_ptz_left": ("unknown", {}),
        "button.ptz_ptz_right": ("unknown", {}),
        "button.ptz_ptz_up": ("unknown", {}),
        "button.ptz_ptz_down": ("unknown", {}),
        "button.ptz_ptz_stop": ("unknown", {}),
        "button.ptz_ptz_zoom_in": ("unknown", {}),
    }
    entries = [{"entity_id": entity_id, "translation_key": entity_id.split(".", 1)[1][4:]} for entity_id in states]
    found = cc.find_parts("PTZ", entries, states.get, lambda _e: True)
    assert found["moves"] == {
        "left": "button.ptz_ptz_left",
        "right": "button.ptz_ptz_right",
        "up": "button.ptz_ptz_up",
        "down": "button.ptz_ptz_down",
    }
    assert found["stop"] == "button.ptz_ptz_stop"
    reply = cc.parts_reply("camera.ptz", found, states.get, [], False)
    assert reply["ptz"] == {"presets": [{"id": "Gate", "name": "Gate"}, {"id": "Porch", "name": "Porch"}], "move": True}
    # Without a translation key, by the entity id.
    plain = [{"entity_id": entity_id} for entity_id in states]
    assert cc.find_parts("Other", plain, states.get, lambda _e: True)["moves"]["left"] == "button.ptz_ptz_left"


# ── the events ─────────────────────────────────────────────────────────

NOW = 1_765_700_000.0
SINCE = NOW - 24 * 3600


def test_events_are_newest_first_with_their_end(cc) -> None:
    changes = {
        "p": [("on", NOW - 600), ("off", NOW - 570), ("on", NOW - 60)],
        "k": [("off", NOW - 5000), ("on", NOW - 4000), ("off", NOW - 3990)],
    }
    events = cc.build_events(changes, {"p": "person", "k": "package"}, SINCE)
    assert events == [
        {"kind": "person", "at": round(NOW - 60), "end": None},
        {"kind": "person", "at": round(NOW - 600), "end": round(NOW - 570)},
        {"kind": "package", "at": round(NOW - 4000), "end": round(NOW - 3990)},
    ]


def test_events_keep_only_the_last_day(cc) -> None:
    changes = {"m": [("on", SINCE - 100), ("off", SINCE + 10), ("on", SINCE + 50), ("off", SINCE + 70)]}
    assert cc.build_events(changes, {"m": "motion"}, SINCE) == [
        {"kind": "motion", "at": round(SINCE + 50), "end": round(SINCE + 70)}
    ]


def test_motion_within_a_minute_of_a_specific_one_is_dropped(cc) -> None:
    changes = {
        "m": [("on", NOW - 1000), ("off", NOW - 980), ("on", NOW - 500), ("off", NOW - 400)],
        "p": [("on", NOW - 950), ("off", NOW - 900)],
    }
    events = cc.build_events(changes, {"m": "motion", "p": "person"}, SINCE)
    # Motion at -1000 is 50 s from the person: dropped. At -500 it stays.
    assert [(event["kind"], event["at"]) for event in events] == [
        ("motion", round(NOW - 500)),
        ("person", round(NOW - 950)),
    ]
    # 61 s apart is two moments.
    changes = {"m": [("on", NOW - 1011)], "p": [("on", NOW - 950)]}
    assert len(cc.build_events(changes, {"m": "motion", "p": "person"}, SINCE)) == 2


def test_at_most_twenty_events(cc) -> None:
    rows = []
    for index in range(30):
        rows += [("on", NOW - 1000 * index - 100), ("off", NOW - 1000 * index - 90)]
    rows.sort(key=lambda row: row[1])
    events = cc.build_events({"m": rows}, {"m": "motion"}, SINCE)
    assert len(events) == 20
    assert events[0]["at"] == round(NOW - 100)
    assert all(a["at"] > b["at"] for a, b in itertools.pairwise(events))


def test_parts_read_the_events_from_the_recorder_and_hold_them(cc, ha) -> None:
    now = time.time()
    ha.history["binary_sensor.camera1_person"] = [("on", now - 300), ("off", now - 280)]
    ha.history["binary_sensor.camera1_motion"] = [("on", now - 310), ("off", now - 250), ("on", now - 7200), ("off", now - 7100)]
    ha.history["binary_sensor.camera1_person_2"] = [("on", now - 100)]  # the back yard's own
    ha.history["binary_sensor.camera1_motion"].sort(key=lambda row: row[1])
    controls = cc.CameraControls(ha.hass)
    reply = run(controls.async_parts("camera.camera1_fluent", None))
    assert [(event["kind"], event["at"]) for event in reply["events"]] == [
        ("person", round(now - 300)),
        ("motion", round(now - 7200)),
    ]
    assert "binary_sensor.camera1_crossline_person" not in ha.reads
    reads = len(ha.reads)
    run(controls.async_parts("camera.camera1_fluent", None))
    assert len(ha.reads) == reads  # held while no sensor moved
    ha.hass.states.table["binary_sensor.camera1_motion"].last_changed = datetime.now(UTC)
    run(controls.async_parts("camera.camera1_fluent", None))
    assert len(ha.reads) > reads


def test_no_recorder_means_no_events(cc, ha) -> None:
    ha.hass.config.components.discard("recorder")
    ha.history["binary_sensor.garage_motion"] = [("on", time.time() - 10)]
    assert parts(cc, ha, "camera.garage_fluent")["events"] == []


# ── camera_act ─────────────────────────────────────────────────────────


def act(cc, ha, entity_id: str, action: Any, value: Any = None, user_id: str | None = None, controls: Any = None):
    controls = controls or cc.CameraControls(ha.hass)
    return run(controls.async_act(entity_id, action, value, user_id, "ctx"))


def test_siren_on_with_a_duration(cc, ha) -> None:
    reply = act(cc, ha, "camera.camera1_fluent", "siren_on")
    assert ha.hass.services.calls == [("siren", "turn_on", {"entity_id": "siren.camera1_siren", "duration": 10}, "ctx")]
    assert ha.hass.loop.later == []  # the siren stops itself
    assert reply["siren"]["entity_id"] == "siren.camera1_siren"


def test_a_siren_without_a_duration_is_turned_off_after_ten_seconds(cc, ha) -> None:
    ha.hass.states.table["siren.camera1_siren"].attributes["supported_features"] = 1 | 2
    controls = cc.CameraControls(ha.hass)

    async def scenario() -> None:
        await controls.async_act("camera.camera1_fluent", "siren_on", None, None, "ctx")
        assert ha.hass.services.calls == [("siren", "turn_on", {"entity_id": "siren.camera1_siren"}, "ctx")]
        (handle,) = ha.hass.loop.later
        assert handle.delay == 10
        handle.callback()
        await asyncio.gather(*ha.hass.tasks)
        assert ha.hass.services.calls[-1] == ("siren", "turn_off", {"entity_id": "siren.camera1_siren"}, "ctx")

    run(scenario())


def test_stop_cancels_the_turn_off(cc, ha) -> None:
    ha.hass.states.table["siren.camera1_siren"].attributes["supported_features"] = 1 | 2
    controls = cc.CameraControls(ha.hass)

    async def scenario() -> None:
        await controls.async_act("camera.camera1_fluent", "siren_on", None, None, "ctx")
        await controls.async_act("camera.camera1_fluent", "siren_off", None, None, "ctx")
        assert ha.hass.loop.later[0].cancelled
        assert ha.hass.services.calls[-1][:2] == ("siren", "turn_off")

    run(scenario())


def test_light_and_privacy(cc, ha) -> None:
    reply = act(cc, ha, "camera.camera1_fluent", "light_on")
    assert ha.hass.services.calls[-1][:3] == ("light", "turn_on", {"entity_id": "light.camera1_floodlight"})
    assert reply["light"]["on"] is True
    reply = act(cc, ha, "camera.camera1_fluent", "light_off")
    assert reply["light"]["on"] is False
    doorbell = "camera.reolink_video_doorbell_poe_w_fluent"
    reply = act(cc, ha, doorbell, "privacy_on")
    assert ha.hass.services.calls[-1][:3] == (
        "switch",
        "turn_on",
        {"entity_id": "switch.reolink_video_doorbell_poe_w_privacy_mode"},
    )
    assert reply["privacy"]["on"] is True
    assert act(cc, ha, doorbell, "privacy_off")["privacy"]["on"] is False


def test_privacy_holds_the_siren_and_the_light(cc, ha) -> None:
    doorbell = "camera.reolink_video_doorbell_poe_w_fluent"
    ha.hass.states.table["switch.reolink_video_doorbell_poe_w_privacy_mode"].state = "on"
    with pytest.raises(cc.CameraError) as err:
        act(cc, ha, doorbell, "siren_on")
    assert err.value.code == "privacy"
    # Stop always works.
    act(cc, ha, doorbell, "siren_off")
    assert ha.hass.services.calls[-1][:2] == ("siren", "turn_off")
    states = {
        "light.flood": ("off", {}),
        "switch.cam_privacy_mode": ("on", {}),
    }
    found = {"light": "light.flood", "privacy": "switch.cam_privacy_mode"}
    with pytest.raises(cc.CameraError) as err:
        cc.plan_act("light_on", None, found, states.get)
    assert err.value.code == "privacy"


def test_a_part_the_camera_lacks_is_no_part(cc, ha) -> None:
    for camera, action, value in (
        ("camera.garage_fluent", "siren_on", None),
        ("camera.garage_fluent", "light_on", None),
        ("camera.camera1_fluent", "privacy_on", None),
        ("camera.reolink_video_doorbell_poe_w_fluent", "light_on", None),
        ("camera.camera1_fluent", "preset", "Gate"),
        ("camera.camera1_fluent", "move", "left"),
    ):
        with pytest.raises(cc.CameraError) as err:
            act(cc, ha, camera, action, value)
        assert err.value.code == "no_part", (camera, action)
    assert ha.hass.services.calls == []


def test_unknown_actions_and_values_are_invalid(cc, ha) -> None:
    for action in ("explode", None, 3):
        with pytest.raises(cc.CameraError) as err:
            act(cc, ha, "camera.camera1_fluent", action)
        assert err.value.code == "invalid"
    found = {"preset": "select.p", "moves": {"left": "button.l"}}
    states = {"select.p": ("Gate", {"options": ["Gate"]})}
    with pytest.raises(cc.CameraError) as err:
        cc.plan_act("preset", "Moon", found, states.get)
    assert err.value.code == "invalid"
    with pytest.raises(cc.CameraError) as err:
        cc.plan_act("move", "sideways", found, states.get)
    assert err.value.code == "invalid"
    with pytest.raises(cc.CameraError) as err:
        cc.plan_act("move", "up", found, states.get)
    assert err.value.code == "no_part"


def test_preset_and_move(cc) -> None:
    found = {"preset": "select.p", "moves": {"left": "button.l"}}
    states = {"select.p": ("Gate", {"options": ["Gate", "Porch"]})}
    assert cc.plan_act("preset", "Porch", found, states.get) == (
        "select",
        "select_option",
        {"entity_id": "select.p", "option": "Porch"},
    )
    assert cc.plan_act("move", "left", found, states.get) == ("button", "press", {"entity_id": "button.l"})


def test_a_move_is_one_step(cc, ha, monkeypatch) -> None:
    monkeypatch.setattr(cc, "MOVE_PULSE_S", 0)
    for direction in ("left", "right", "up", "down", "stop"):
        entity_id = f"button.camera1_ptz_{direction}"
        ha.hass.states.table[entity_id] = _State(entity_id, "unknown", {})
        ha.entries[entity_id] = _Entry(entity_id, "dev.yard", f"ptz_{direction}")
    reply = act(cc, ha, "camera.camera1_fluent", "move", "up")
    assert [call[:3] for call in ha.hass.services.calls] == [
        ("button", "press", {"entity_id": "button.camera1_ptz_up"}),
        ("button", "press", {"entity_id": "button.camera1_ptz_stop"}),
    ]
    assert reply["ptz"] == {"presets": [], "move": True}


def test_acting_needs_control_of_the_part(cc, ha) -> None:
    ha.hass.users["u"] = _User(controllable=set())
    with pytest.raises(cc.CameraError) as err:
        act(cc, ha, "camera.camera1_fluent", "light_on", user_id="u")
    assert err.value.code == "not_permitted"
    assert ha.hass.services.calls == []


def test_a_failed_call_is_failed(cc, ha) -> None:
    ha.hass.services.fail = True
    with pytest.raises(cc.CameraError) as err:
        act(cc, ha, "camera.camera1_fluent", "light_on")
    assert err.value.code == "failed"


# ── the clip token ─────────────────────────────────────────────────────

SECRET = b"k" * 32
MEDIA = "FILE|entry.nvr|1|sub|Mp4Record/2026-12-13/RecS01.mp4|20261213211500|20261213212000"


def test_a_clip_token_reads_back(cc) -> None:
    token, expires = cc.mint_clip_token(SECRET, "watch-1", "camera.camera1_fluent", MEDIA, now=1000)
    assert expires == 1600
    claims = cc.read_clip_token(token, {"watch-1": SECRET}.get, now=1599)
    assert claims == {"w": "watch-1", "e": "camera.camera1_fluent", "m": MEDIA, "x": 1600}


def test_an_expired_clip_token_is_refused(cc) -> None:
    token, _ = cc.mint_clip_token(SECRET, "watch-1", "camera.camera1_fluent", MEDIA, now=1000)
    assert cc.read_clip_token(token, {"watch-1": SECRET}.get, now=1600) is None
    assert cc.read_clip_token(token, {"watch-1": SECRET}.get, now=5000) is None


def test_a_tampered_clip_token_is_refused(cc) -> None:
    token, _ = cc.mint_clip_token(SECRET, "watch-1", "camera.camera1_fluent", MEDIA, now=1000)
    body, sig = token.split(".")
    claims = base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)).replace(b"camera1_fluent", b"garage_fluent")
    forged = base64.urlsafe_b64encode(claims).rstrip(b"=").decode() + "." + sig
    assert cc.read_clip_token(forged, {"watch-1": SECRET}.get, now=1001) is None
    # A longer life, signed by another key.
    other, _ = cc.mint_clip_token(b"x" * 32, "watch-1", "camera.camera1_fluent", MEDIA, now=1000, ttl=10**9)
    assert cc.read_clip_token(other, {"watch-1": SECRET}.get, now=1001) is None
    # A device no longer paired, and plain junk.
    assert cc.read_clip_token(token, {}.get, now=1001) is None
    for junk in ("", "abc", "a.b.c", "!!!.???", token[:-3] + "AAA"):
        assert cc.read_clip_token(junk, {"watch-1": SECRET}.get, now=1001) is None


# ── recordings ─────────────────────────────────────────────────────────


def test_file_times_and_picking_the_file(cc) -> None:
    zone = UTC
    start, end = cc.file_times(MEDIA, zone)
    assert start == datetime(2026, 12, 13, 21, 15, tzinfo=UTC).timestamp()
    assert end - start == 300
    assert cc.file_times("DAY|x|1|sub|2026|12|13", zone) is None
    assert cc.file_times("FILE|e|1|sub|f.mp4|2026121321|20261213212000", zone) is None
    files = [("a", 100.0, 400.0), ("b", 400.0, 700.0), ("c", 1000.0, 1300.0)]
    assert cc.pick_file(files, 450)[0] == "b"
    assert cc.pick_file(files, 400)[0] == "b"
    assert cc.pick_file(files, 705)[0] == "b"  # within the slack
    assert cc.pick_file(files, 995)[0] == "c"
    assert cc.pick_file(files, 850) is None


def test_the_proxy_url_is_read(cc) -> None:
    name = base64.urlsafe_b64encode(b"Mp4Record/2026-12-13/RecS01.mp4").decode()
    assert cc.parse_proxy_url(f"/api/reolink/video/entry.nvr/1/sub/download/{name}") == (
        "entry.nvr",
        1,
        "sub",
        "download",
        "Mp4Record/2026-12-13/RecS01.mp4",
    )
    assert cc.parse_proxy_url("/api/hls/abc/playlist.m3u8") is None


class _Api:
    def __init__(self, replay: bool = True) -> None:
        self.replay = replay
        self.hdd_info = [{"capacity": 1}]

    def supported(self, channel: int, feature: str) -> bool:
        return feature == "replay" and self.replay

    def channel_for_uid(self, uid: str) -> int:
        return {"cam1uid": 1}.get(uid, -1)

    def timezone(self):
        return UTC


def _reolink_home(cc, ha, *, replay: bool = True) -> None:
    api = _Api(replay)
    ha.hass.entries["entry.nvr"] = types.SimpleNamespace(
        entry_id="entry.nvr", runtime_data=types.SimpleNamespace(host=types.SimpleNamespace(api=api))
    )
    for entity_id in ("camera.camera1_fluent", "camera.camera1_clear"):
        ha.entries[entity_id].unique_id = f"aa:bb:cc_cam1uid_{entity_id}"
    browsed: list[str] = []

    async def browse(_hass: Any, content_id: str) -> Any:
        browsed.append(content_id)
        files = [
            f"FILE|entry.nvr|1|sub|Mp4Record/2026-12-13/RecS01_{n}.mp4|202612132{n}0000|202612132{n}0500" for n in (0, 1)
        ]
        children = [types.SimpleNamespace(identifier="EVE|entry.nvr|1|sub|2026|12|13|PERSON")]
        children += [types.SimpleNamespace(identifier=item) for item in files]
        return types.SimpleNamespace(children=children)

    async def resolve(_hass: Any, content_id: str, _player: Any) -> Any:
        name = base64.urlsafe_b64encode(content_id.split("|")[4].encode()).decode()
        return types.SimpleNamespace(url=f"/api/reolink/video/entry.nvr/1/sub/download/{name}", mime_type="video/mp4")

    ha.stub("homeassistant.components.media_source", async_browse_media=browse, async_resolve_media=resolve)
    ha.browsed = browsed


def test_recordings_are_offered_for_a_reolink_camera_with_storage(cc, ha) -> None:
    _reolink_home(cc, ha)
    assert parts(cc, ha, "camera.camera1_fluent")["recordings"] is True
    assert parts(cc, ha, "camera.camera1_clear")["recordings"] is True
    assert parts(cc, ha, "camera.garage_fluent")["recordings"] is False  # another channel
    ha.hass.config.components.discard("media_source")
    assert parts(cc, ha, "camera.camera1_fluent")["recordings"] is False


def test_a_clip_is_the_file_holding_the_moment(cc, ha) -> None:
    _reolink_home(cc, ha)
    controls = cc.CameraControls(ha.hass)
    controls.prefetch = lambda _media_id: None
    at = datetime(2026, 12, 13, 21, 2, 30, tzinfo=UTC).timestamp()
    reply = run(controls.async_clip("camera.camera1_fluent", at, None, "watch-1", SECRET))
    assert ha.browsed == ["media-source://reolink/DAY|entry.nvr|1|sub|2026|12|13"]
    assert reply["start"] == round(datetime(2026, 12, 13, 21, 0, tzinfo=UTC).timestamp())
    assert reply["end"] == reply["start"] + 300
    assert reply["content_type"] == "video/mp4"
    token = reply["url"].removeprefix("/api/wrist_assistant/v2/clip/")
    claims = cc.read_clip_token(token, {"watch-1": SECRET}.get)
    assert claims["e"] == "camera.camera1_fluent"
    assert claims["m"].startswith("FILE|entry.nvr|1|sub|Mp4Record/2026-12-13/RecS01_1.mp4|20261213210000|")
    assert claims["x"] - time.time() == pytest.approx(600, abs=5)


def test_no_file_is_no_recording(cc, ha) -> None:
    _reolink_home(cc, ha)
    controls = cc.CameraControls(ha.hass)
    at = datetime(2026, 12, 13, 22, 30, tzinfo=UTC).timestamp()
    with pytest.raises(cc.CameraError) as err:
        run(controls.async_clip("camera.camera1_fluent", at, None, "watch-1", SECRET))
    assert err.value.code == "no_recording"


def test_a_camera_without_recordings_is_not_supported(cc, ha) -> None:
    _reolink_home(cc, ha, replay=False)
    controls = cc.CameraControls(ha.hass)
    for camera in ("camera.camera1_fluent", "camera.garage_fluent"):
        with pytest.raises(cc.CameraError) as err:
            run(controls.async_clip(camera, NOW, None, "watch-1", SECRET))
        assert err.value.code == "not_supported"
    with pytest.raises(cc.CameraError) as err:
        run(controls.async_clip("camera.camera1_fluent", "noon", None, "watch-1", SECRET))
    assert err.value.code == "invalid"


class _Content:
    def __init__(self, chunks: list[bytes]) -> None:
        self._chunks = chunks

    async def iter_chunked(self, _size: int):
        for chunk in self._chunks:
            yield chunk


class _Response:
    def __init__(self, content_type: str, chunks: list[bytes], status: int = 200) -> None:
        self.status = status
        self.content_type = content_type
        self.content = _Content(chunks)
        self.released = False

    def release(self) -> None:
        self.released = True


def test_a_clip_file_is_downloaded_once_from_the_reolink_host(cc, ha, tmp_path) -> None:
    import enum

    _reolink_home(cc, ha)
    asked: list[tuple[int, str, str, str]] = []

    class VodRequestType(enum.Enum):
        PLAYBACK = "playback"
        DOWNLOAD = "download"

    api = ha.hass.entries["entry.nvr"].runtime_data.host.api

    async def get_vod_source(channel: int, filename: str, stream: str, kind: Any) -> tuple[str, str]:
        asked.append((channel, filename, stream, kind.value))
        return "video/mp4", f"https://nvr/cgi-bin/api.cgi?cmd={kind.value}"

    api.get_vod_source = get_vod_source
    api.hide_password = str
    responses = [_Response("video/mp4", [b"abc", b"def"])]

    async def get(url: str, timeout: Any = None) -> _Response:
        return responses.pop(0)

    ha.stub("homeassistant.helpers.aiohttp_client", async_get_clientsession=lambda _hass, **_kw: types.SimpleNamespace(get=get))
    ha.stub("reolink_aio")
    ha.stub("reolink_aio.enums", VodRequestType=VodRequestType)
    controls = cc.CameraControls(ha.hass)
    controls._clip_dir = str(tmp_path)

    async def scenario() -> None:
        first = await controls.async_clip_file(MEDIA)
        again = await controls.async_clip_file(MEDIA)
        assert first == again
        assert Path(first).read_bytes() == b"abcdef"
        await asyncio.gather(*ha.hass.tasks)
        await controls.async_shutdown()

    run(scenario())
    assert asked == [(1, "Mp4Record/2026-12-13/RecS01.mp4", "sub", "download")]


def test_a_host_that_answers_no_video_is_no_recording(cc, ha, tmp_path) -> None:
    import enum

    _reolink_home(cc, ha)

    class VodRequestType(enum.Enum):
        PLAYBACK = "playback"
        DOWNLOAD = "download"

    api = ha.hass.entries["entry.nvr"].runtime_data.host.api

    async def get_vod_source(*_args: Any) -> tuple[str, str]:
        return "video/mp4", "https://nvr/x"

    async def get(url: str, timeout: Any = None) -> _Response:
        return _Response("text/html", [b"<html>"])

    api.get_vod_source = get_vod_source
    api.hide_password = str
    ha.stub("homeassistant.helpers.aiohttp_client", async_get_clientsession=lambda _hass, **_kw: types.SimpleNamespace(get=get))
    ha.stub("reolink_aio")
    ha.stub("reolink_aio.enums", VodRequestType=VodRequestType)
    controls = cc.CameraControls(ha.hass)
    controls._clip_dir = str(tmp_path)

    async def scenario() -> None:
        with pytest.raises(cc.CameraError) as err:
            await controls.async_clip_file(MEDIA)
        assert err.value.code == "no_recording"
        await asyncio.gather(*ha.hass.tasks, return_exceptions=True)

    run(scenario())
    assert list(tmp_path.iterdir()) == []


def test_a_reolink_hls_playlist_is_handed_over_as_it_is(cc):
    hls_path = cc.hls_path
    url = "/api/reolink/hls/ENTRY/abc123/playlist.m3u8?authSig=xyz"
    assert hls_path(url) == url
    assert hls_path("/api/reolink/hls/ENTRY/abc123/playlist.m3u8") is None
    assert hls_path("/api/reolink/video/ENTRY/3/sub/download/eHl6") is None
    assert hls_path("") is None


def test_a_sensor_that_flickers_shows_once(cc):
    changes = {"binary_sensor.door_motion": [("on", 1000.0), ("off", 1010.0), ("on", 1040.0), ("off", 1050.0), ("on", 1500.0), ("off", 1510.0)]}
    events = cc.build_events(changes, {"binary_sensor.door_motion": "motion"}, 0)
    assert [(e["at"], e["end"]) for e in events] == [(1500, 1510), (1000, 1050)]
