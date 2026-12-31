"""A phone that rings loud (``phone_ring.py``), with stubbed Home Assistant
modules: what it is told, which phones a person has, and what is refused. The same
with the real Home Assistant app's integration is in ``test_answers_home.py``.
"""

from __future__ import annotations

import asyncio
import importlib
import sys
import types
from pathlib import Path
from types import SimpleNamespace

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_phone_ring_pkg"
NOW = 1_800_000_000

ENTRIES = {
    "device_tracker.ann": ("mobile_app", "e-ann", "d-ann"), "device_tracker.pad": ("mobile_app", "e-pad", "d-pad"),
    "device_tracker.bob": ("mobile_app", "e-bob", "d-bob"), "device_tracker.old": ("mobile_app", "e-old", "d-old"),
    "device_tracker.router": ("router", "e-router", "d-router"), "sensor.bob_battery": ("ble", "e-ble", "d-bob"),
}
PHONES = {
    "e-ann": {"manufacturer": "Apple", "model": "iPhone17,1"}, "e-pad": {"manufacturer": "Apple", "model": "iPad14,1"},
    "e-bob": {"manufacturer": "Google", "model": "Pixel 9"}, "e-old": {"manufacturer": "Google", "model": "Pixel 2"},
}


class _User:
    def __init__(self, *may: str) -> None:
        self.is_active = True
        self.permissions = SimpleNamespace(check_entity=lambda entity_id, policy: entity_id in may)


class _Hass:
    def __init__(self) -> None:
        self.data: dict = {}
        self.sent: list[tuple[str, dict]] = []
        self.fails: set[str] = set()
        people = {"person.ann": ["device_tracker.ann", "device_tracker.pad"], "person.kid": [],
                  "person.bob": ("device_tracker.bob", "device_tracker.router"), "person.old": ["device_tracker.old"]}
        states = {one: SimpleNamespace(attributes={"device_trackers": held}) for one, held in people.items()}
        states |= {one: SimpleNamespace(attributes={}) for one in ENTRIES}
        users = {"all": _User(*people, *ENTRIES), "ann": _User("person.ann"), "guest": _User()}
        self.states = SimpleNamespace(get=states.get)
        self.auth = SimpleNamespace(async_get_user=self._get_user)
        self._users = users
        self.config_entries = SimpleNamespace(async_get_entry=lambda one: SimpleNamespace(
            data={**PHONES[one], "webhook_id": one}) if one in PHONES else None)
        self.services = SimpleNamespace(async_call=self._call)

    async def _get_user(self, user_id):
        return self._users.get(user_id)

    async def _call(self, domain, service, data, blocking, context):
        assert domain == "notify" and blocking
        if service in self.fails:
            raise RuntimeError("not connected")
        self.sent.append((service, data))

    def async_create_task(self, work):
        return asyncio.get_running_loop().create_task(work)


@pytest.fixture
def pr(monkeypatch):
    def stub(name: str, **held) -> None:
        module = types.ModuleType(name)
        module.__path__ = []
        for key, value in held.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)

    entries = {
        one: SimpleNamespace(entity_id=one, platform=platform, config_entry_id=entry, device_id=device)
        for one, (platform, entry, device) in ENTRIES.items()
    }
    helpers = types.ModuleType("homeassistant.helpers")
    registry = types.ModuleType("homeassistant.helpers.entity_registry")
    registry.async_get = lambda hass: SimpleNamespace(async_get=entries.get)
    registry.async_entries_for_device = lambda _, device: [one for one in entries.values() if one.device_id == device]
    helpers.entity_registry = registry
    for name in ("homeassistant", "homeassistant.auth", "homeassistant.auth.permissions", "homeassistant.components",
                 "homeassistant.components.mobile_app"):
        stub(name)
    stub("homeassistant.core", HomeAssistant=object, callback=lambda f: f)
    stub("homeassistant.auth.permissions.const", POLICY_CONTROL="control")
    monkeypatch.setitem(sys.modules, "homeassistant.helpers", helpers)
    monkeypatch.setitem(sys.modules, "homeassistant.helpers.entity_registry", registry)
    stub("homeassistant.components.mobile_app.util", get_notify_service=lambda _, hook: f"mobile_app_{hook[2:]}",
         supports_push=lambda _, hook: hook != "e-old")
    package = types.ModuleType(_PKG)
    package.__path__ = [str(_DIR)]
    monkeypatch.setitem(sys.modules, _PKG, package)
    yield importlib.import_module(f"{_PKG}.phone_ring")
    for name in [name for name in sys.modules if name.startswith(f"{_PKG}.")]:
        del sys.modules[name]


@pytest.fixture
def rings(pr):
    return pr.PhoneRing(_Hass(), lambda: float(NOW))


def _ring(rings, entity_id, user: str | None = None) -> dict:
    return asyncio.run(rings.async_ring(entity_id, user, None))


def test_ten_a_minute_from_one_person(pr, rings) -> None:
    for _ in range(pr.MAX_SENDS):
        _ring(rings, "person.ann", "all")
    sent = len(rings._hass.sent)
    with pytest.raises(pr.RingError) as err:
        _ring(rings, "person.bob", "all")
    assert err.value.code == "too_many" and len(rings._hass.sent) == sent
    # Nobody else has to wait.
    assert _ring(rings, "person.ann", "ann") == {"sent": True}
    rings._now = lambda: NOW + 60.0
    assert _ring(rings, "person.ann", "all") == {"sent": True}
    # What was refused for another reason is not counted.
    with pytest.raises(pr.RingError):
        _ring(rings, "person.bob", "guest")
    assert "guest" not in rings._sends


def test_a_phone_that_does_not_take_it_did_not_ring(rings) -> None:
    rings._hass.fails = {"mobile_app_bob"}
    assert _ring(rings, "person.bob") == {"sent": False} and _ring(rings, "person.ann") == {"sent": True}


def test_a_slow_phone_does_not_hold_the_answer(pr, rings, monkeypatch) -> None:
    monkeypatch.setattr(pr, "SEND_WAIT_S", 0.01)

    async def slow(*_, **__):
        await asyncio.sleep(0.2)

    rings._hass.services.async_call = slow
    assert _ring(rings, "person.bob") == {"sent": True}


def test_what_is_refused(pr, rings) -> None:
    for entity_id, user, code in (("light.a", None, "invalid"), (None, None, "invalid"), ("person.none", None, "not_found"),
                                  ("person.bob", "ann", "not_permitted"), ("person.ann", "nobody", "not_permitted")):
        with pytest.raises(pr.RingError) as err:
            _ring(rings, entity_id, user)
        assert (err.value.code, bool(err.value.message)) == (code, True)
    assert rings._hass.sent == []


def test_a_phone_rings_also_when_it_is_silent(rings) -> None:
    hass = rings._hass
    assert _ring(rings, "person.ann") == {"sent": True}
    (service, data), = hass.sent
    # Her iPhone and not her iPad.
    assert service == "mobile_app_ann"
    assert data["data"]["push"] == {
        "interruption-level": "critical", "sound": {"name": "default", "critical": 1, "volume": 1.0}
    }
    hass.sent.clear()
    # A battery of another integration on the same device.
    assert _ring(rings, "sensor.bob_battery") == {"sent": True}
    assert hass.sent[0][0] == "mobile_app_bob" and hass.sent[0][1]["data"]["channel"] == "alarm_stream"
    hass.sent.clear()
    assert _ring(rings, "device_tracker.pad") == {"sent": True} and hass.sent[0][0] == "mobile_app_pad"
    for nobody in ("person.kid", "person.old", "device_tracker.router"):
        assert _ring(rings, nobody) == {"sent": False}


def test_the_ops_are_there() -> None:
    views = (_DIR / "wa_v2_views.py").read_text()
    for op in ("prices_get", "usual_get", "usual_day_get", "phone_ring", "tile_marks_get"):
        assert f'"{op}": _op_{op},' in views
