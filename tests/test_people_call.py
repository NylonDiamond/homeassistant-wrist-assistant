"""Calling people by their phones (``people_call.py``), with stubbed Home
Assistant modules: what a phone is told, which phones a person has, who said
Coming, and what is refused. The same with the real Home Assistant app's
integration is in ``test_answers_home.py``.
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
_PKG = "wa_people_call_pkg"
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
        self.heard: list = []
        self.later: list = []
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
        self.bus = SimpleNamespace(async_listen=self._listen)

    async def _get_user(self, user_id):
        return self._users.get(user_id)

    async def _call(self, domain, service, data, blocking, context):
        assert domain == "notify" and blocking
        if service in self.fails:
            raise RuntimeError("not connected")
        self.sent.append((service, data))

    def _listen(self, event, heard):
        assert event == "mobile_app_notification_action"
        self.heard.append(heard)
        return lambda: self.heard.remove(heard)

    def async_create_task(self, work):
        return asyncio.get_running_loop().create_task(work)

    def press(self, action) -> None:
        for heard in list(self.heard):
            heard(SimpleNamespace(data={"action": action}))


@pytest.fixture
def pc(monkeypatch):
    def stub(name: str, **held) -> None:
        module = types.ModuleType(name)
        module.__path__ = []
        for key, value in held.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)

    def later(hass, seconds, act):
        hass.later.append((seconds, act))
        return lambda: None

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
    stub("homeassistant.auth.permissions.const", POLICY_READ="read", POLICY_CONTROL="control")
    monkeypatch.setitem(sys.modules, "homeassistant.helpers", helpers)
    monkeypatch.setitem(sys.modules, "homeassistant.helpers.entity_registry", registry)
    stub("homeassistant.helpers.event", async_call_later=later)
    stub("homeassistant.components.mobile_app.util", get_notify_service=lambda _, hook: f"mobile_app_{hook[2:]}",
         supports_push=lambda _, hook: hook != "e-old")
    package = types.ModuleType(_PKG)
    package.__path__ = [str(_DIR)]
    monkeypatch.setitem(sys.modules, _PKG, package)
    yield importlib.import_module(f"{_PKG}.people_call")
    for name in [name for name in sys.modules if name.startswith(f"{_PKG}.")]:
        del sys.modules[name]


@pytest.fixture
def calls(pc):
    return pc.PeopleCall(_Hass(), lambda: float(NOW))


def _call(calls, *people: str, message: str = "Dinner", user: str | None = "all") -> dict:
    return asyncio.run(calls.async_call(list(people), message, user, None))


def _get(calls, user: str | None = None) -> dict:
    return asyncio.run(calls.async_get(user))


def _ring(calls, entity_id, user: str | None = None) -> dict:
    return asyncio.run(calls.async_ring(entity_id, user, None))


def test_a_call_goes_to_every_phone_and_each_answer_has_a_name(pc, calls) -> None:
    hass = calls._hass
    reply = _call(calls, "person.ann", "person.bob", "person.kid", "person.old", "person.ann")
    assert reply == {
        "at": NOW, "message": "Dinner", "sent": ["person.ann", "person.bob"], "no_phone": ["person.kid", "person.old"],
        "coming": {},
    }
    assert sorted(service for service, _ in hass.sent) == ["mobile_app_ann", "mobile_app_bob", "mobile_app_pad"]
    names = {service: data["data"]["actions"][0] for service, data in hass.sent}
    assert all(name["title"] == "Coming" for name in names.values())
    assert names["mobile_app_ann"] == names["mobile_app_pad"] != names["mobile_app_bob"]
    # From their own button nobody can tell another's.
    ann, bob = (names[phone]["action"].rsplit("_", 1)[1] for phone in ("mobile_app_ann", "mobile_app_bob"))
    assert len(ann) == len(bob) == 16 and ann[:15] != bob[:15]
    hass.press(names["mobile_app_ann"]["action"])
    calls._now = lambda: NOW + 60.0
    hass.press(names["mobile_app_pad"]["action"])
    hass.press("another")
    hass.press(None)
    assert _get(calls)["coming"] == {"person.ann": NOW}
    # Who may see only Ann sees only Ann.
    seen = _get(calls, "ann")
    assert (seen["sent"], seen["no_phone"], list(seen["coming"])) == (["person.ann"], [], ["person.ann"])


def test_who_may_see_nobody_of_a_call_reads_no_word_of_it(calls) -> None:
    _call(calls, "person.bob", message="The key is under the pot")
    for user in ("ann", "guest"):
        assert _get(calls, user) == {"at": None, "message": "", "sent": [], "no_phone": [], "coming": {}}


def test_ten_a_minute_from_one_person(pc, calls) -> None:
    for turn in range(pc.MAX_SENDS):
        _ring(calls, "person.ann", "all") if turn % 2 else _call(calls, "person.ann")
    sent = len(calls._hass.sent)
    for ask in (lambda: _ring(calls, "person.ann", "all"), lambda: _call(calls, "person.bob", message="More")):
        with pytest.raises(pc.CallError) as err:
            ask()
        assert err.value.code == "too_many"
    # The last call stands, and nobody else has to wait.
    assert len(calls._hass.sent) == sent and _get(calls)["message"] == "Dinner"
    assert _ring(calls, "person.ann", "ann") == {"sent": True}
    calls._now = lambda: NOW + 60.0
    assert _ring(calls, "person.ann", "all") == {"sent": True}
    # What was refused for another reason is not counted.
    with pytest.raises(pc.CallError):
        _ring(calls, "person.bob", "guest")
    assert "guest" not in calls._sends


def test_a_phone_that_does_not_take_it_is_no_phone(calls) -> None:
    calls._hass.fails = {"mobile_app_bob", "mobile_app_ann"}
    reply = _call(calls, "person.ann", "person.bob")
    # Ann has an iPad too.
    assert (reply["sent"], reply["no_phone"]) == (["person.ann"], ["person.bob"])


def test_a_slow_phone_does_not_hold_the_answer(pc, calls, monkeypatch) -> None:
    monkeypatch.setattr(pc, "SEND_WAIT_S", 0.01)

    async def slow(*_, **__):
        await asyncio.sleep(0.2)

    calls._hass.services.async_call = slow
    assert _call(calls, "person.bob")["sent"] == ["person.bob"]


def test_a_call_is_over_after_an_hour_or_with_the_next(pc, calls) -> None:
    hass = calls._hass
    _call(calls, "person.bob")
    first = hass.sent[0][1]["data"]["actions"][0]["action"]
    _call(calls, "person.bob", message="Bedtime")
    hass.press(first)
    assert _get(calls)["coming"] == {} and _get(calls)["message"] == "Bedtime" and len(hass.heard) == 1
    seconds, over = hass.later[-1]
    assert seconds == 3600
    over(None)
    assert _get(calls) == {"at": None, "message": "", "sent": [], "no_phone": [], "coming": {}} and hass.heard == []


def test_what_is_refused(pc, calls) -> None:
    for people, message, user, code in (
        ([], "Hi", None, "invalid"), ("person.ann", "Hi", None, "invalid"), (["light.a"], "Hi", None, "invalid"),
        (["person.ann"] * 21, "Hi", None, "invalid"), (["person.ann"], "", None, "invalid"), (["person.ann"], 3, None, "invalid"),
        (["person.ann"], "x" * 201, None, "invalid"), (["person.none"], "Hi", None, "not_found"),
        (["person.ann", "person.bob"], "Hi", "ann", "not_permitted"), (["person.ann"], "Hi", "nobody", "not_permitted"),
    ):
        with pytest.raises(pc.CallError) as err:
            asyncio.run(calls.async_call(people, message, user, None))
        assert (err.value.code, bool(err.value.message)) == (code, True)
    for entity_id, user, code in (("light.a", None, "invalid"), (None, None, "invalid"), ("person.none", None, "not_found"),
                                  ("person.bob", "ann", "not_permitted")):
        with pytest.raises(pc.CallError) as err:
            _ring(calls, entity_id, user)
        assert err.value.code == code
    assert calls._hass.sent == [] and calls._call is None


def test_a_phone_rings_also_when_it_is_silent(calls) -> None:
    hass = calls._hass
    assert _ring(calls, "person.ann") == {"sent": True}
    (service, data), = hass.sent
    # Her iPhone and not her iPad.
    assert service == "mobile_app_ann"
    assert data["data"]["push"] == {
        "interruption-level": "critical", "sound": {"name": "default", "critical": 1, "volume": 1.0}
    }
    hass.sent.clear()
    # A battery of another integration on the same device.
    assert _ring(calls, "sensor.bob_battery") == {"sent": True}
    assert hass.sent[0][0] == "mobile_app_bob" and hass.sent[0][1]["data"]["channel"] == "alarm_stream"
    hass.sent.clear()
    assert _ring(calls, "device_tracker.pad") == {"sent": True} and hass.sent[0][0] == "mobile_app_pad"
    for nobody in ("person.kid", "person.old", "device_tracker.router"):
        assert _ring(calls, nobody) == {"sent": False}


def test_the_ops_are_there() -> None:
    views = (_DIR / "wa_v2_views.py").read_text()
    for op in ("prices_get", "usual_get", "usual_day_get", "places_get", "people_call", "people_call_get", "phone_ring", "tile_marks_get"):
        assert f'"{op}": _op_{op},' in views
