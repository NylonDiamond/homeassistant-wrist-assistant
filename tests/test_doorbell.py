"""Unit tests for the doorbell (``doorbell.py``).

In-process with stubbed Home Assistant modules, as ``test_tell_me_when.py``.
The registries are not stubbed: ``find`` is replaced by a table, so these
cover the rules around it. Covered: what counts as a ring entity and a ring,
the porch light pick, quick replies, clip names, turning alerts on and off
per person (the last device wins, the caps), the ring routed as Tell me when
routes, the push keys, the gap between rings, a ring with no device, the
tracker following the alerts, a forgotten device or user, permissions and the
load from disk.
"""

from __future__ import annotations

import asyncio
import importlib.util
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from test_http_actions_store import FakeStore

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_doorbell_test_pkg"
KEY = "wrist_assistant.doorbells"
NOW = 1_800_000_000.0


def _stub(name: str, **attrs: object) -> None:
    module = sys.modules.get(name) or types.ModuleType(name)
    for key, value in attrs.items():
        setattr(module, key, value)
    sys.modules[name] = module


def _load_into_pkg(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _PKG_DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[f"{_PKG}.{name}"] = module
    spec.loader.exec_module(module)
    return module


@pytest.fixture
def mod():
    saved = dict(sys.modules)
    FakeStore.files, FakeStore.writes, FakeStore.removed = {}, [], []
    FakeStore.unreadable = set()
    FakeStore.deferred, FakeStore.pending = False, {}
    try:
        _stub("homeassistant")
        _stub("homeassistant.helpers")
        _stub("homeassistant.helpers.storage", Store=FakeStore)
        _stub("homeassistant.core", HomeAssistant=type("HomeAssistant", (), {}), callback=lambda f: f)
        _stub("homeassistant.auth")
        _stub("homeassistant.auth.permissions")
        _stub("homeassistant.auth.permissions.const", POLICY_READ="read", POLICY_CONTROL="control")
        pkg = types.ModuleType(_PKG)
        pkg.__path__ = []
        sys.modules[_PKG] = pkg
        _load_into_pkg("const")
        _load_into_pkg("device_platform")
        _load_into_pkg("notifications")
        _load_into_pkg("tell_me_choices")
        _load_into_pkg("tell_me_when")
        _load_into_pkg("reolink_talk")
        yield _load_into_pkg("doorbell")
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


def _run(coro):
    return asyncio.run(coro)


def _state(state: str, **attributes: Any) -> Any:
    return types.SimpleNamespace(state=state, attributes=attributes)


def _phone(user_id: str | None = "u1") -> Any:
    return types.SimpleNamespace(device_kind="iphone", user_id=user_id, owner_iphone_id=None, platform=None)


def _watch(user_id: str | None = "u1", owner: str | None = None) -> Any:
    return types.SimpleNamespace(device_kind="watch", user_id=user_id, owner_iphone_id=owner, platform=None)


FOUND = {
    "name": "Front Door",
    "camera": "camera.front_fluent",
    "cameras": ["camera.front_clear", "camera.front_fluent"],
    "ring": "binary_sensor.front_visitor",
    "talk": True,
    "lock": "lock.front_door",
    "light": "light.porch",
    "replies": {"entity_id": "select.front_reply", "options": ["Be right there"]},
    "buttons": ["lock.front_door", "light.porch"],
}


class FakeUser:
    def __init__(self, refused: set[tuple[str, str]] | None = None, active: bool = True) -> None:
        self.is_active = active
        self.refused = refused or set()
        self.permissions = self

    def check_entity(self, entity_id: str, policy: str) -> bool:
        return (entity_id, policy) not in self.refused


class FakeReolink:
    """Clips over Reolink's own protocol: which cameras take one, and what played."""

    def __init__(self) -> None:
        self.says: dict[str, bool] = {}
        self.asked: list[str] = []
        self.played: list[tuple[str, str]] = []
        self.fail = False
        self.shut = False

    def is_reolink(self, camera: str) -> bool:
        return camera in self.says

    async def can_talk(self, camera: str) -> bool:
        self.asked.append(camera)
        return self.says.get(camera, False)

    async def play(self, camera: str, path: str) -> None:
        if self.fail:
            raise RuntimeError("the camera hung up")
        self.played.append((camera, path))

    async def async_shutdown(self) -> None:
        self.shut = True


class FakeHass:
    def __init__(self) -> None:
        self.states_map = {
            "camera.front_fluent": _state("idle"),
            "camera.front_clear": _state("idle"),
            "binary_sensor.front_visitor": _state("off"),
            "light.kitchen": _state("on"),
        }
        self.states = types.SimpleNamespace(get=self.states_map.get)
        self.users: dict[str, FakeUser] = {"u1": FakeUser(), "u2": FakeUser()}
        self.auth = types.SimpleNamespace(async_get_user=self._user)
        self.tasks: list[Any] = []
        self.data: dict[str, Any] = {}

    async def _user(self, user_id: str) -> Any:
        return self.users.get(user_id)

    def async_create_task(self, coro, name=None):
        self.tasks.append(coro)

    def run_tasks(self) -> None:
        tasks, self.tasks = self.tasks, []
        for task in tasks:
            _run(task)


@pytest.fixture
def env(mod):
    hass = FakeHass()
    pushes: list[dict[str, Any]] = []
    secrets: dict[str, Any] = {"w1": _watch("u1", owner="p1"), "p1": _phone("u1"), "p2": _phone("u2")}
    clock = {"t": NOW}

    async def push(**kwargs: Any) -> bool:
        pushes.append(kwargs)
        return True

    probes: dict[str, Any] = {"answer": True, "asked": []}

    async def probe(camera: str) -> bool | None:
        probes["asked"].append(camera)
        return probes["answer"]

    reolink = FakeReolink()
    doorbells = mod.Doorbells(
        hass, push=push, secrets=lambda: secrets, now=lambda: clock["t"], probe=probe, reolink=reolink
    )
    table = {key: dict(FOUND) for key in ("camera.front_fluent", "camera.front_clear", "binary_sensor.front_visitor")}
    doorbells.find = lambda entity_id: dict(table[entity_id]) if entity_id in table else None
    tracked: list[list[str]] = []

    def retrack() -> None:
        wanted = sorted({sub["ring"] for sub in doorbells._subs.values()})
        if not tracked or tracked[-1] != wanted:
            tracked.append(wanted)

    doorbells._retrack = retrack
    return types.SimpleNamespace(
        mod=mod,
        hass=hass,
        doorbells=doorbells,
        pushes=pushes,
        secrets=secrets,
        clock=clock,
        tracked=tracked,
        probes=probes,
        reolink=reolink,
    )


def test_the_lock_a_real_doorbell_finds(mod, monkeypatch) -> None:
    """The live house: the front door's bell is in Outside, where only the
    shed has a lock."""

    def entry(entity_id: str, device: str | None = None, area: str | None = None, **more: Any) -> Any:
        held = {"disabled_by": None, "translation_key": None, "device_class": None, "original_device_class": None}
        return types.SimpleNamespace(entity_id=entity_id, device_id=device, area_id=area, **{**held, **more})

    entries = [
        entry("camera.front_door", "bell"), entry("event.front_door_bell", "bell"),
        entry("lock.front", "yale"), entry("lock.shed", None, "outside"),
    ]
    devices = {
        "bell": types.SimpleNamespace(id="bell", area_id="outside", name="Front Door", name_by_user=None),
        "yale": types.SimpleNamespace(id="yale", area_id="hall", name="Front Door", name_by_user=None),
    }
    states = {
        "camera.front_door": _state("idle", friendly_name="Front Door"),
        "event.front_door_bell": _state("x", device_class="doorbell"),
        "lock.front": _state("locked", friendly_name="Front Door"),
        "lock.shed": _state("locked", friendly_name="Shed"),
    }
    for entity_id, state in states.items():
        state.entity_id = entity_id
    by_id = {one.entity_id: one for one in entries}
    _stub("homeassistant.helpers.entity_registry", **{
        "async_get": lambda _hass: types.SimpleNamespace(async_get=by_id.get),
        "async_entries_for_device": lambda _r, device: [one for one in entries if one.device_id == device],
        "async_entries_for_area": lambda _r, area: [one for one in entries if one.area_id == area],
    })
    _stub("homeassistant.helpers.device_registry", **{
        "async_get": lambda _hass: types.SimpleNamespace(async_get=devices.get),
        "async_entries_for_area": lambda _r, area: [one for one in devices.values() if one.area_id == area],
    })
    _stub("homeassistant.helpers.area_registry", **{
        "async_get": lambda _hass: types.SimpleNamespace(
            async_get_area=lambda area: types.SimpleNamespace(name=area.title())
        ),
    })
    for name in ("entity_registry", "device_registry", "area_registry"):
        monkeypatch.setattr(sys.modules["homeassistant.helpers"], name, sys.modules[f"homeassistant.helpers.{name}"], raising=False)
    hass = FakeHass()
    hass.states = types.SimpleNamespace(
        get=states.get,
        async_all=lambda domain: [state for entity_id, state in states.items() if entity_id.startswith(f"{domain}.")],
    )
    doorbells = mod.Doorbells(hass, reolink=FakeReolink())
    monkeypatch.setattr(doorbells, "_talks", lambda _camera: False)
    found = doorbells.find("camera.front_door")
    assert found["lock"] == "lock.front" and found["buttons"] == ["lock.front"]
    del states["lock.front"]
    assert "lock" not in doorbells.find("camera.front_door")


# ── The pure rules ──


def test_ring_entities(mod) -> None:
    assert mod.is_ring_entity("event.front_doorbell", None, "doorbell")
    assert not mod.is_ring_entity("event.front_button", None, "button")
    assert mod.is_ring_entity("binary_sensor.front_door_visitor", None, None)
    assert mod.is_ring_entity("binary_sensor.cam_x", "visitor", None)
    assert mod.is_ring_entity("binary_sensor.ring_front_ding", None, "occupancy")
    assert not mod.is_ring_entity("binary_sensor.front_door_motion", "motion", "motion")
    assert not mod.is_ring_entity("sensor.front_visitor", "visitor", None)


def test_a_ring(mod) -> None:
    sensor = "binary_sensor.front_visitor"
    assert mod.ring_started(sensor, _state("off"), _state("on"))
    assert not mod.ring_started(sensor, _state("on"), _state("on"))
    assert not mod.ring_started(sensor, _state("unavailable"), _state("on"))
    assert not mod.ring_started(sensor, None, _state("on"))
    assert not mod.ring_started(sensor, _state("on"), _state("off"))
    event = "event.front_doorbell"
    fired = _state("2026-12-12T10:00:00+00:00", event_type="ring")
    assert mod.ring_started(event, _state("2026-12-12T09:00:00+00:00", event_type="ring"), fired)
    assert mod.ring_started(event, _state("unknown"), fired)
    assert not mod.ring_started(event, _state("unavailable"), fired)
    assert not mod.ring_started(event, fired, fired)
    assert not mod.ring_started(event, _state("unknown"), _state("2026-12-12T10:00:00+00:00", event_type="long_press"))
    assert not mod.ring_started(event, _state("x"), _state("unavailable"))
    assert not mod.ring_started(event, _state("x"), None)


def test_the_porch_light(mod) -> None:
    assert mod.pick_light([("light.one", "Hall")]) == "light.one"
    assert mod.pick_light([("light.a", "Hall"), ("light.b", "Porch light")]) == "light.b"
    assert mod.pick_light([("light.a", "Front porch"), ("light.b", "Porch light")]) is None
    assert mod.pick_light([("light.a", "Hall"), ("light.b", "Kitchen")]) is None
    assert mod.pick_light([]) is None


FRONT = ("lock.front", "Front Door")
BACK = ("lock.back", "Back Door")
SHED = ("lock.shed", "Shed")
CAR = ("lock.car", "Car door locks")


def _lock(mod, name, *home, area="", near=(), own=(), off=()):
    names = [name] if isinstance(name, str) else name
    return mod.pick_lock(names, area, own, [(*lock, lock[0] not in off) for lock in home], set(near))


def test_a_doorbell_never_gets_the_lock_of_another_door(mod) -> None:
    # The bell of the front door is in the area Outside, whose only lock is the shed's.
    outside = {"area": "Outside", "near": ["lock.shed"]}
    assert _lock(mod, "Front Door", FRONT, BACK, SHED, CAR, **outside) == "lock.front"
    assert _lock(mod, "Doorbell", FRONT, BACK, SHED, **outside) == "lock.front"
    assert _lock(mod, "Front Door", BACK, SHED, **outside) is None
    assert _lock(mod, "Doorbell", SHED, **outside) is None
    assert _lock(mod, "Reolink Video Doorbell", FRONT, SHED, **outside) is None
    # The only lock there is a door's, but of another door.
    there = {"area": "Outside", "near": ["lock.back"]}
    for name in ("Front Door", "Doorbell", "G4 Doorbell Pro"):
        assert _lock(mod, name, BACK, **there) is None, name
    # The front door's lock is offline: still no other door.
    assert _lock(mod, "Front Door", FRONT, BACK, off=["lock.front"], **there) == "lock.front"
    for name in ("Front Gate", "Front Garage", "Guest House Front Door", "Garage Entry Door", "Kitchen", "Safe"):
        assert _lock(mod, "Front Door", ("lock.x", name), area="Front", near=["lock.x"]) is None, name


def test_a_doorbell_finds_its_door_by_name(mod) -> None:
    for name in ("Front Door", "front door ", "Front Doorbell", "Front Door Camera", "Reolink Front Door", "Main Entrance Doorbell"):
        assert _lock(mod, name, FRONT, BACK, SHED) == "lock.front", name
    for name in ("Front Door Lock", "August Front Door", "Main Entrance", "Front Door Smart Lock"):
        assert _lock(mod, "Front Door", ("lock.x", name), BACK) == "lock.x", name
    assert _lock(mod, "Back Door Doorbell", FRONT, BACK) == "lock.back"
    assert _lock(mod, "Shed Doorbell", FRONT, SHED) == "lock.shed"
    assert _lock(mod, "Garage Doorbell", FRONT, ("lock.g", "Garage Door Lock")) == "lock.g"
    assert _lock(mod, ["Reolink Video Doorbell", "Back Door Fluent"], FRONT, BACK) == "lock.back"
    assert _lock(mod, ["Doorbell", "Back Door Fluent"], FRONT, BACK) == "lock.back"
    assert _lock(mod, "Doorbell", FRONT, BACK, area="Back Yard") is None
    assert _lock(mod, "", FRONT) is None and _lock(mod, "Driveway Camera", FRONT) is None


def test_several_locks_of_one_name(mod) -> None:
    twin = ("lock.front_2", "Front Door")
    assert _lock(mod, "Front Door", FRONT, twin) is None
    assert _lock(mod, "Front Door", FRONT, twin, off=["lock.front"]) == "lock.front_2"
    assert _lock(mod, "Front Door", FRONT, twin, near=["lock.front"]) == "lock.front"
    # The name itself comes before one that only says the same place.
    assert _lock(mod, "Front Door", FRONT, ("lock.lobby", "Main Entrance"), off=["lock.front"]) == "lock.front"


def test_the_lock_of_the_doorbells_own_device(mod) -> None:
    assert _lock(mod, "Intercom", FRONT, own=[("lock.relay", "Intercom Relay")]) == "lock.relay"
    two = [("lock.relay_1", "Front Door"), ("lock.relay_2", "Gate")]
    assert _lock(mod, "Front Door", own=two) == "lock.relay_1"
    assert _lock(mod, "Intercom", FRONT, own=two) is None


def test_the_only_lock_of_the_doorbells_area(mod) -> None:
    def near(name: str, lock: str, area: str) -> bool:
        return _lock(mod, name, ("lock.x", lock), area=area, near=["lock.x"]) == "lock.x"

    assert near("Reolink Video Doorbell", "Front Door", "Hall")
    assert near("Reolink Video Doorbell", "Entry Lock", "Entry")
    assert near("Reolink Video Doorbell", "Door Lock", "Hall")
    assert near("Front Door", "Smart Door Lock", "Hall")
    assert near("Reolink Video Doorbell", "Patio Door", "Back Patio")
    assert near("Haust\u00fcr Klingel", "Haust\u00fcr Schloss", "Flur")
    assert not near("Reolink Video Doorbell", "Front Door", "Back Yard")
    assert not near("Reolink Video Doorbell", "Shed Door", "Outside")
    assert not near("Reolink Video Doorbell", "Nuki", "Hall")
    assert not near("Front Door", "Side Door", "Hall")


def test_with_no_room(mod) -> None:
    assert mod.pick_porch([("light.a", "Porch"), ("light.b", "Front Yard Floodlight")]) == "light.a"
    assert mod.pick_porch([("light.a", "Porch"), ("light.b", "Back porch")]) is None
    assert mod.pick_porch([("light.b", "Outdoor dimmer")]) is None


def test_quick_replies(mod) -> None:
    assert mod.clean_replies(["off", "Be right there", " Leave it at the door ", "Be right there", 3, "x" * 81]) == [
        "Be right there",
        "Leave it at the door",
    ]
    assert mod.clean_replies(None) == []
    assert len(mod.clean_replies([f"Reply {n}" for n in range(30)])) == mod.MAX_REPLIES


def test_clip_names(mod) -> None:
    assert mod.clip_ok("broadcast_abcdefghijklmnopqrstuvwx.m4a")
    assert not mod.clip_ok("../secrets.yaml")
    assert not mod.clip_ok("broadcast_abc/def.m4a")
    assert not mod.clip_ok("broadcast_abcdefghijk.exe")
    assert not mod.clip_ok(None)


# ── On and off ──


def test_on_and_off(env) -> None:
    doorbells = env.doorbells
    view = _run(doorbells.async_get("p1", "u1", "camera.front_clear"))
    assert view["on"] is False
    assert view["camera"] == "camera.front_clear"
    assert view["talk"] is True
    assert view["lock"] == "lock.front_door" and view["light"] == "light.porch"
    assert view["replies"]["options"] == ["Be right there"]

    view = _run(doorbells.async_set("p1", "u1", "camera.front_fluent", True))
    assert view["on"] is True
    assert env.tracked[-1] == ["binary_sensor.front_visitor"]
    assert FakeStore.files[KEY]["subs"][0]["owner"] == "p1"

    # Another device of the same person takes the ring, with no second alert.
    view = _run(doorbells.async_set("w1", "u1", "camera.front_clear", True))
    assert len(doorbells._subs) == 1
    sub = next(iter(doorbells._subs.values()))
    assert sub["owner"] == "w1" and sub["camera"] == "camera.front_clear"
    assert _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))["on"] is True

    # Another person has their own.
    assert _run(doorbells.async_get("p2", "u2", "camera.front_fluent"))["on"] is False
    _run(doorbells.async_set("p2", "u2", "camera.front_fluent", True))
    assert len(doorbells._subs) == 2

    _run(doorbells.async_set("p1", "u1", "camera.front_fluent", False))
    assert len(doorbells._subs) == 1
    _run(doorbells.async_set("p2", "u2", "camera.front_fluent", False))
    assert doorbells._subs == {}
    assert env.tracked[-1] == []


def test_refusals(env) -> None:
    mod, doorbells = env.mod, env.doorbells
    for entity_id, code in (
        (None, "invalid"),
        ("camera", "invalid"),
        ("camera.gone", "not_found"),
        ("light.kitchen", "not_a_doorbell"),
    ):
        with pytest.raises(mod.DoorbellError) as err:
            _run(doorbells.async_get("p1", "u1", entity_id))
        assert err.value.code == code
    with pytest.raises(mod.DoorbellError) as err:
        _run(doorbells.async_set("p1", "u1", "camera.front_fluent", "yes"))
    assert err.value.code == "invalid"
    env.hass.users["u1"] = FakeUser({("binary_sensor.front_visitor", "read")})
    with pytest.raises(mod.DoorbellError) as err:
        _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert err.value.code == "not_permitted"
    env.hass.users["u1"] = FakeUser(active=False)
    with pytest.raises(mod.DoorbellError) as err:
        _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert err.value.code == "not_permitted"


def test_what_a_user_may_not_use_is_left_out(env) -> None:
    env.hass.users["u1"] = FakeUser({("lock.front_door", "read"), ("select.front_reply", "control")})
    view = _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert "lock" not in view and "replies" not in view
    assert view["light"] == "light.porch"


def test_the_cap(env) -> None:
    mod, doorbells = env.mod, env.doorbells
    for n in range(mod.PER_USER):
        doorbells._subs[f"s{n}"] = {"id": f"s{n}", "ring": f"binary_sensor.r{n}", "camera": "camera.x", "owner": "p1", "user_id": "u1"}
    with pytest.raises(mod.DoorbellError) as err:
        _run(doorbells.async_set("p1", "u1", "camera.front_fluent", True))
    assert err.value.code == "too_many"


# ── The ring ──


def test_a_ring_goes_to_the_person(env) -> None:
    doorbells = env.doorbells
    _run(doorbells.async_set("p1", "u1", "camera.front_fluent", True))
    doorbells.on_state("binary_sensor.front_visitor", _state("off"), _state("on"))
    env.hass.run_tasks()
    assert len(env.pushes) == 1
    push = env.pushes[0]
    # An iPhone with a watch of its own: the watch, as the test push goes.
    assert push["targets"] == ["w1"]
    assert push["title"] == "Front Door"
    assert push["message"] == env.mod.RING_BODY
    assert push["camera"] == "camera.front_fluent"
    assert push["actions"] == [{"entity_id": "lock.front_door"}, {"entity_id": "light.porch"}]
    assert push["extra"] == {
        "priority": "time-sensitive",
        "tag": "doorbell_binary_sensor.front_visitor",
        "group": "doorbell",
        "wa_doorbell": "camera.front_fluent",
        "wa_doorbell_talk": True,
    }


def test_a_ring_reaches_android_devices_with_the_doorbell_keys(env) -> None:
    """An Android phone with a Wear OS watch of its own: the ring goes to the
    watch, carrying the camera and Talk in its data as for an iPhone's (the
    relay sends them in FCM's data, where the Android apps read them)."""
    env.secrets["a1"] = types.SimpleNamespace(device_kind="iphone", user_id="u3", owner_iphone_id=None, platform="android")
    env.secrets["ww1"] = types.SimpleNamespace(device_kind="watch", user_id="u3", owner_iphone_id=None, platform="wearos")
    env.secrets["a2"] = types.SimpleNamespace(device_kind="iphone", user_id="u4", owner_iphone_id=None, platform="android")
    env.hass.users["u3"] = FakeUser()
    env.hass.users["u4"] = FakeUser()
    doorbells = env.doorbells
    _run(doorbells.async_set("a1", "u3", "camera.front_fluent", True))
    _run(doorbells.async_set("a2", "u4", "camera.front_fluent", True))
    doorbells.on_state("binary_sensor.front_visitor", _state("off"), _state("on"))
    env.hass.run_tasks()
    assert sorted(tuple(p["targets"]) for p in env.pushes) == [("a2",), ("ww1",)]
    for push in env.pushes:
        assert push["extra"]["wa_doorbell"] == "camera.front_fluent"
        assert push["extra"]["wa_doorbell_talk"] is True


def test_one_ring_in_the_gap(env) -> None:
    doorbells = env.doorbells
    _run(doorbells.async_set("p1", "u1", "camera.front_fluent", True))
    ring = ("binary_sensor.front_visitor", _state("off"), _state("on"))
    doorbells.on_state(*ring)
    env.clock["t"] += env.mod.RING_GAP_S - 1
    doorbells.on_state(*ring)
    env.hass.run_tasks()
    assert len(env.pushes) == 1
    env.clock["t"] += 2
    doorbells.on_state(*ring)
    env.hass.run_tasks()
    assert len(env.pushes) == 2


def test_not_a_ring_sends_nothing(env) -> None:
    _run(env.doorbells.async_set("p1", "u1", "camera.front_fluent", True))
    env.doorbells.on_state("binary_sensor.front_visitor", _state("on"), _state("off"))
    env.doorbells.on_state("binary_sensor.other_visitor", _state("off"), _state("on"))
    env.hass.run_tasks()
    assert env.pushes == []


def test_no_device_to_send_to(env) -> None:
    _run(env.doorbells.async_set("p9", None, "camera.front_fluent", True))
    env.secrets.pop("p9", None)
    env.doorbells.on_state("binary_sensor.front_visitor", _state("off"), _state("on"))
    env.hass.run_tasks()
    assert env.pushes == []


def test_a_test_ring(env) -> None:
    assert _run(env.doorbells.async_test("p2", "u2", "camera.front_clear")) is True
    push = env.pushes[0]
    assert push["targets"] == ["p2"]
    assert push["message"] == env.mod.TEST_BODY
    assert push["camera"] == "camera.front_clear"
    assert env.doorbells._subs == {}


def test_forgetting(env) -> None:
    doorbells = env.doorbells
    _run(doorbells.async_set("p9", None, "camera.front_fluent", True))
    _run(doorbells.async_set("p2", "u2", "camera.front_fluent", True))
    assert doorbells.drop_owner("p2") == 0
    assert doorbells.drop_owner("p9") == 1
    assert doorbells.drop_user("u2") == 1
    assert doorbells._subs == {}


def test_load_keeps_only_good_alerts(env, mod) -> None:
    FakeStore.files[KEY] = {
        "subs": [
            {"id": "a", "ring": "binary_sensor.front_visitor", "camera": "camera.front_fluent", "owner": "p1", "user_id": "u1"},
            {"id": "b", "ring": "binary_sensor.x", "camera": "light.not_a_camera", "owner": "p1"},
            {"id": "c", "ring": "", "camera": "camera.x", "owner": "p1"},
            "junk",
        ]
    }
    doorbells = mod.Doorbells(env.hass)
    _run(doorbells.async_load())
    assert list(doorbells._subs) == ["a"]


def test_say_refuses_a_bad_clip(env) -> None:
    mod = env.mod
    with pytest.raises(mod.DoorbellError) as err:
        _run(env.doorbells.async_say("u1", "camera.front_fluent", "../../secrets.yaml"))
    assert err.value.code == "invalid"
    env.doorbells.find = lambda entity_id: {**FOUND, "talk": False}
    with pytest.raises(mod.DoorbellError) as err:
        _run(env.doorbells.async_say("u1", "camera.front_fluent", "broadcast_abcdefghijklmnopqrstuvwx.m4a"))
    assert err.value.code == "no_talk"


# ── Talk only with a real talk-back line ──


def test_a_probe_shows_a_talk_back_line(mod) -> None:
    nvr = {
        "producers": [
            {"medias": ["video, recvonly, H264", "audio, recvonly, MPEG4-GENERIC/16000"]},
            {"medias": ["audio, recvonly, OPUS/48000/2"]},
        ],
        "consumers": [{"medias": ["audio, sendonly, ANY"]}],
    }
    assert not mod.has_backchannel(nvr)
    doorbell = {"producers": [{"medias": ["video, recvonly, H264", "audio, sendonly, PCMA/8000, PCMU/8000"]}]}
    assert mod.has_backchannel(doorbell)
    assert not mod.has_backchannel(None)
    assert not mod.has_backchannel({"producers": "junk"})


def test_no_talk_back_line_hides_talk(env) -> None:
    env.probes["answer"] = False
    view = _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert view["talk"] is False
    with pytest.raises(env.mod.DoorbellError) as err:
        _run(env.doorbells.async_say("u1", "camera.front_fluent", "broadcast_abcdefghijklmnopqrstuvwx.m4a"))
    assert err.value.code == "no_talk"


def test_a_probe_that_cannot_tell_is_a_no(env) -> None:
    env.probes["answer"] = None
    assert _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))["talk"] is False


def test_the_probe_is_held(env) -> None:
    doorbells, probes, mod = env.doorbells, env.probes, env.mod
    _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))
    _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert probes["asked"] == ["camera.front_fluent"]
    # Each camera of the device is its own stream.
    _run(doorbells.async_get("p1", "u1", "camera.front_clear"))
    assert probes["asked"] == ["camera.front_fluent", "camera.front_clear"]
    # A no is asked again sooner than a yes.
    probes["answer"] = False
    env.clock["t"] += mod.TALK_CHECK_S + 1
    _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))
    env.clock["t"] += mod.TALK_RETRY_S - 1
    _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert probes["asked"].count("camera.front_fluent") == 2
    env.clock["t"] += 2
    probes["answer"] = True
    assert _run(doorbells.async_get("p1", "u1", "camera.front_fluent"))["talk"] is True


def test_home_assistant_saying_no_is_never_probed(env) -> None:
    env.doorbells.find = lambda entity_id: {**FOUND, "talk": False}
    assert _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))["talk"] is False
    assert env.probes["asked"] == []


def test_a_ring_without_a_talk_back_line_says_so(env) -> None:
    env.probes["answer"] = False
    _run(env.doorbells.async_set("p1", "u1", "camera.front_fluent", True))
    env.doorbells.on_state("binary_sensor.front_visitor", _state("off"), _state("on"))
    env.hass.run_tasks()
    assert "wa_doorbell_talk" not in env.pushes[0]["extra"]


# ── A clip over Reolink's own protocol (a doorbell behind an NVR) ──


def _clips(env, tmp_path, monkeypatch) -> Path:
    clip = tmp_path / "broadcast_abcdefghijklmnopqrstuvwx.m4a"
    clip.write_bytes(b"clip")
    audio = types.ModuleType(f"{_PKG}.audio_upload")
    audio.clips_dir = lambda hass: tmp_path
    monkeypatch.setitem(sys.modules, f"{_PKG}.audio_upload", audio)

    async def run(func, *args):
        return func(*args)

    env.hass.async_add_executor_job = run
    return clip


def test_a_reolink_doorbell_without_talk_back_can_say(env, tmp_path, monkeypatch) -> None:
    env.probes["answer"] = False
    env.reolink.says["camera.front_fluent"] = True
    view = _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert view["talk"] is False
    assert view["say"] is True
    clip = _clips(env, tmp_path, monkeypatch)
    _run(env.doorbells.async_say("u1", "camera.front_fluent", clip.name))
    # The op answers at once; the clip plays in the background.
    assert env.reolink.played == []
    env.hass.run_tasks()
    assert env.reolink.played == [("camera.front_fluent", str(clip))]


def test_live_talk_never_asks_reolink(env) -> None:
    view = _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert view["talk"] is True and view["say"] is True
    assert env.reolink.asked == []


def test_no_speaker_at_all_refuses_a_clip(env) -> None:
    env.probes["answer"] = False
    view = _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert view["say"] is False
    with pytest.raises(env.mod.DoorbellError) as err:
        _run(env.doorbells.async_say("u1", "camera.front_fluent", "broadcast_abcdefghijklmnopqrstuvwx.m4a"))
    assert err.value.code == "no_talk"


def test_the_reolink_answer_is_held(env) -> None:
    env.probes["answer"] = False
    env.reolink.says["camera.front_fluent"] = True
    _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))
    _run(env.doorbells.async_get("p1", "u1", "camera.front_fluent"))
    assert env.reolink.asked == ["camera.front_fluent"]


def test_a_clip_that_fails_is_only_logged(env, tmp_path, monkeypatch) -> None:
    env.probes["answer"] = False
    env.reolink.says["camera.front_fluent"] = True
    env.reolink.fail = True
    clip = _clips(env, tmp_path, monkeypatch)
    _run(env.doorbells.async_say("u1", "camera.front_fluent", clip.name))
    env.hass.run_tasks()
    assert env.reolink.played == []


def test_a_ring_of_a_doorbell_that_can_say(env) -> None:
    env.probes["answer"] = False
    env.reolink.says["camera.front_fluent"] = True
    _run(env.doorbells.async_set("p1", "u1", "camera.front_fluent", True))
    env.doorbells.on_state("binary_sensor.front_visitor", _state("off"), _state("on"))
    env.hass.run_tasks()
    assert env.pushes[0]["extra"]["wa_doorbell_talk"] is True


def test_shutdown_closes_reolink(env) -> None:
    _run(env.doorbells.async_shutdown())
    assert env.reolink.shut


def test_a_slow_first_check_does_not_hold_the_reply(env) -> None:
    gate = {}

    async def slow(camera: str) -> bool:
        await asyncio.sleep(0.2)
        return True

    env.reolink.can_talk = slow

    async def run() -> None:
        first = await env.doorbells._reolink_says("camera.front_fluent", wait=0.01)
        gate["first"] = first
        await asyncio.sleep(0.3)
        gate["then"] = await env.doorbells._reolink_says("camera.front_fluent", wait=0.01)

    asyncio.run(run())
    assert gate == {"first": False, "then": True}


# ── Any camera with a speaker (camera_talk_list, camera_say) ──


def _cameras(env, flagged: set[str], **states: str) -> None:
    """The home's cameras; ``flagged`` have Home Assistant's two-way audio flag."""
    rows = [types.SimpleNamespace(entity_id=camera, state=state) for camera, state in states.items()]
    env.hass.states.async_all = lambda domain: rows if domain == "camera" else []
    for camera, state in states.items():
        env.hass.states_map[camera] = _state(state)
    env.doorbells._talks = lambda camera: camera in flagged


def test_the_talk_list_holds_every_camera_with_a_speaker(env) -> None:
    _cameras(
        env,
        {"camera.porch"},
        **{"camera.porch": "idle", "camera.back_yard": "idle", "camera.garage": "idle", "camera.gone": "unavailable"},
    )
    env.reolink.says.update({"camera.back_yard": True, "camera.garage": False, "camera.gone": True})
    reply = _run(env.doorbells.async_camera_talk_list("u1"))
    # The porch talks live (the probe says yes); the back yard takes a clip.
    assert sorted(reply["cameras"]) == ["camera.back_yard", "camera.porch"]
    assert reply["pending"] is False
    # A camera with no flag that is not Reolink is never asked.
    assert "camera.gone" not in env.reolink.asked


def test_the_talk_list_leaves_out_what_the_user_may_not_read(env) -> None:
    _cameras(env, set(), **{"camera.back_yard": "idle"})
    env.reolink.says["camera.back_yard"] = True
    env.hass.users["u1"].refused = {("camera.back_yard", "read")}
    reply = _run(env.doorbells.async_camera_talk_list("u1"))
    assert reply["cameras"] == []


def test_a_camera_clip_plays(env, tmp_path, monkeypatch) -> None:
    _cameras(env, set(), **{"camera.back_yard": "idle"})
    env.reolink.says["camera.back_yard"] = True
    clip = _clips(env, tmp_path, monkeypatch)
    _run(env.doorbells.async_camera_say("u1", "camera.back_yard", clip.name))
    env.hass.run_tasks()
    assert env.reolink.played == [("camera.back_yard", str(clip))]


def test_a_camera_without_a_speaker_refuses_a_clip(env) -> None:
    _cameras(env, set(), **{"camera.garage": "idle"})
    with pytest.raises(env.mod.DoorbellError) as err:
        _run(env.doorbells.async_camera_say("u1", "camera.garage", "broadcast_abcdefghijklmnopqrstuvwx.m4a"))
    assert err.value.code == "no_talk"


def test_camera_say_takes_only_a_camera(env) -> None:
    with pytest.raises(env.mod.DoorbellError) as err:
        _run(env.doorbells.async_camera_say("u1", "light.kitchen", "broadcast_abcdefghijklmnopqrstuvwx.m4a"))
    assert err.value.code == "invalid"
