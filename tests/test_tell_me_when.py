"""Unit tests for Tell me when's engine (``tell_me_when.py``).

In-process with stubbed Home Assistant modules, as ``test_timed_actions.py``,
and a ``FakeHooks`` in place of Home Assistant's states, permissions,
registries, tracker, clock, scheduler and push. The table is the real one,
``tests/fixtures-tell-me-when/presets.json``.

Covered: subscribe and list, the same choice updating rather than
duplicating, the caps, the refusals, read permission, the button dropped
without control, every kind firing and clearing (state with a hold, state at
once, hysteresis, a once-rule deleted after firing, a washer's ``finished``,
a motion cooldown, ``changed`` rises, ``bus_event``, ``reaches_target``,
``offline``), clocks across an unavailable state, the restart rules, a
removed, renamed or missing entity, the flood limits, a failed delivery,
push routing, the button only while it undoes something, the Stop row only
on every-time rules, the push keys, the one tracker rebuilt only on a new
set of entities, phase changes that do not move the rev, and the snapshot per
person.
"""

from __future__ import annotations

import asyncio
import contextlib
import importlib.util
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from test_http_actions_store import FakeStore

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_FIXTURES = Path(__file__).resolve().parent / "fixtures-tell-me-when"
_PKG = "wa_tell_me_when_test_pkg"
KEY = "wrist_assistant.tell_me_when"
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


@contextlib.contextmanager
def loaded_module():
    saved = dict(sys.modules)
    FakeStore.files, FakeStore.writes, FakeStore.removed = {}, [], []
    FakeStore.unreadable = set()
    FakeStore.deferred, FakeStore.pending = False, {}
    try:
        _stub("homeassistant")
        _stub("homeassistant.helpers")
        _stub("homeassistant.helpers.storage", Store=FakeStore)
        _stub("homeassistant.core", HomeAssistant=type("HomeAssistant", (), {}), callback=lambda f: f)
        pkg = types.ModuleType(_PKG)
        pkg.__path__ = []
        sys.modules[_PKG] = pkg
        _load_into_pkg("const")
        _load_into_pkg("device_platform")
        _load_into_pkg("notifications")
        _load_into_pkg("tell_me_choices")
        yield _load_into_pkg("tell_me_when")
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


def _phone(user_id: str | None = "u1") -> Any:
    return types.SimpleNamespace(device_kind="iphone", user_id=user_id, owner_iphone_id=None, platform=None)


def _watch(user_id: str | None = "u1", owner: str | None = None) -> Any:
    return types.SimpleNamespace(device_kind="watch", user_id=user_id, owner_iphone_id=owner, platform=None)


class FakeHooks:
    def __init__(self, mod) -> None:
        self.mod = mod
        self.t = NOW
        self.states: dict[str, Any] = {}
        self.read_refused: set[tuple[str | None, str]] = set()
        self.control_refused: set[tuple[str | None, str]] = set()
        self.siblings: dict[tuple[str, str], str] = {}
        self.unit = "°C"
        self.track_calls = 0
        self.tracked: set[str] = set()
        self.on_state = None
        self.listeners: dict[str, list[Any]] = {}
        self.scheduled: dict[int, tuple[float, Any]] = {}
        self.jobs: list[Any] = []
        self.secret_entries: dict[str, Any] = {"w1": _watch("u1", owner="p1"), "p1": _phone("u1")}
        self.pushes: list[dict[str, Any]] = []
        self.events: list[dict[str, Any]] = []
        self.push_raises = False
        self.push_ok = True
        self._next = 0

    # ── Hooks ──
    def now(self) -> float:
        return self.t

    def state_of(self, entity_id: str):
        return self.states.get(entity_id)

    async def may_read(self, user_id, entity_id) -> bool:
        return (user_id, entity_id) not in self.read_refused

    async def may_control(self, user_id, entity_id) -> bool:
        return (user_id, entity_id) not in self.control_refused

    def related(self, entity_id: str, what: str):
        return self.siblings.get((entity_id, what))

    def temperature_unit(self):
        return self.unit

    def track(self, entity_ids, cb):
        self.track_calls += 1
        self.tracked = set(entity_ids)
        self.on_state = cb

        def cancel() -> None:
            self.tracked = set()

        return cancel

    def listen(self, event_type, cb):
        self.listeners.setdefault(event_type, []).append(cb)

        def cancel() -> None:
            if cb in self.listeners.get(event_type, []):
                self.listeners[event_type].remove(cb)

        return cancel

    def schedule(self, when, action):
        self._next += 1
        key = self._next
        self.scheduled[key] = (when, action)

        def cancel() -> None:
            self.scheduled.pop(key, None)

        return cancel

    def run(self, job) -> None:
        self.jobs.append(job)

    def secrets(self):
        return self.secret_entries

    async def push(self, rule, title, body, level, actions, extra, targets) -> bool:
        if self.push_raises:
            raise RuntimeError("relay down")
        self.pushes.append(
            {
                "rule": rule["id"],
                "title": title,
                "body": body,
                "level": level,
                "actions": actions,
                "extra": extra,
                "targets": targets,
            }
        )
        return self.push_ok

    def fire_event(self, data) -> None:
        self.events.append(data)

    def device_name(self, owner: str):
        return {"w1": "Jesse's Apple Watch", "p1": "Jesse's iPhone"}.get(owner)

    # ── test helpers ──
    def drain(self) -> None:
        while self.jobs:
            asyncio.run(self.jobs.pop(0))

    def put(self, entity_id: str, state: str, attributes: dict | None = None, *, at: float | None = None) -> None:
        """Set a state as Home Assistant would, telling the tracker."""
        old = self.states.get(entity_id)
        if attributes is None:
            attributes = dict(old.attributes) if old is not None else {}
        changed = at if at is not None else self.t
        if old is not None and old.state == state and at is None:
            changed = old.last_changed
        new = self.mod.StateView(state=state, attributes=attributes, last_changed=changed)
        self.states[entity_id] = new
        if self.on_state is not None and entity_id in self.tracked:
            self.on_state(entity_id, old, new)
        self.drain()

    def remove(self, entity_id: str) -> None:
        old = self.states.pop(entity_id, None)
        if self.on_state is not None and entity_id in self.tracked:
            self.on_state(entity_id, old, None)
        self.drain()

    def emit(self, event_type: str, data: dict) -> None:
        for cb in list(self.listeners.get(event_type, [])):
            cb(data)
        self.drain()

    def run_due(self, until: float) -> None:
        """Move the clock to ``until`` and run every action due by then."""
        self.t = until
        while True:
            due = sorted(
                ((when, key) for key, (when, _a) in self.scheduled.items() if when <= until),
            )
            if not due:
                break
            _when, key = due[0]
            _w, action = self.scheduled.pop(key)
            asyncio.run(action())
            self.drain()
        self.drain()

    def advance(self, seconds: float) -> None:
        self.run_due(self.t + seconds)


class Env:
    def __init__(self, mod) -> None:
        self.mod = mod
        self.hooks = FakeHooks(mod)
        choices = sys.modules[f"{_PKG}.tell_me_choices"]
        self.table = choices.load_table(_FIXTURES / "presets.json")
        self.woken: list[str] = []
        self.engine = self.new_engine()

    def new_engine(self, start: bool = True):
        engine = self.mod.TellMeWhen(object(), self.hooks, self.table)
        asyncio.run(engine.async_load())
        engine.async_add_listener(self.woken.append)
        if start:
            asyncio.run(engine.async_start())
            self.hooks.drain()
        return engine

    def restart(self, *, start: bool = True):
        asyncio.run(self.engine.async_shutdown())
        self.hooks.scheduled.clear()
        self.hooks.on_state = None
        self.hooks.tracked = set()
        self.hooks.listeners.clear()
        self.engine = self.new_engine(start=start)
        return self.engine

    def start(self) -> None:
        asyncio.run(self.engine.async_start())
        self.hooks.drain()

    def subscribe(self, entity_id: str, choice: str, repeat: str | None = None, value: Any = None,
                  owner: str = "w1", user: str | None = "u1") -> dict:
        payload: dict[str, Any] = {"entity_id": entity_id, "choice": choice}
        if repeat is not None:
            payload["repeat"] = repeat
        if value is not None:
            payload["value"] = value
        reply = asyncio.run(self.engine.async_subscribe(owner, user, payload))
        self.hooks.drain()
        return reply

    def refused(self, code: str, entity_id: str, choice: str, **kwargs: Any) -> None:
        with pytest.raises(self.mod.TellMeError) as err:
            self.subscribe(entity_id, choice, **kwargs)
        assert err.value.code == code

    def cancel(self, payload: dict, owner: str = "w1", user: str | None = "u1") -> int:
        return asyncio.run(self.engine.async_cancel(owner, user, payload))

    def rules(self) -> list[dict]:
        return [dict(rule) for rule in self.engine._rules.values()]

    def only(self) -> dict:
        (rule,) = self.engine._rules.values()
        return rule


@pytest.fixture
def mod():
    with loaded_module() as loaded:
        yield loaded


@pytest.fixture
def env(mod):
    environment = Env(mod)
    yield environment
    environment.hooks.drain()


GARAGE = "cover.garage_door"
FRIDGE = "sensor.fridge_temperature"
LIGHT = "light.desk"


def garage(env: Env, state: str = "closed", *, at: float | None = None) -> None:
    env.hooks.put(GARAGE, state, {"device_class": "garage", "friendly_name": "Garage Door"}, at=at)


def fridge(env: Env, value: float) -> None:
    env.hooks.put(
        FRIDGE,
        str(value),
        {"device_class": "temperature", "unit_of_measurement": "°C", "friendly_name": "Fridge"},
    )


# ── subscribe, list, update, caps, refusals ──────────────────────────


def test_subscribe_makes_a_rule_and_lists_it(env) -> None:
    garage(env)
    reply = env.subscribe(GARAGE, "left_open_10")
    alert = reply["alert"]
    assert reply["updated"] is False
    assert alert["id"].startswith("tm_") and len(alert["id"]) == 15
    assert alert["entity_id"] == alert["tile"] == GARAGE
    assert alert["name"] == "Garage Door"
    assert alert["label"] == "Open for 10 min"
    assert alert["repeat"] == "every"
    assert alert["action_label"] == "Close Garage Door"
    assert alert["state"] == "armed"
    assert alert["from"] == "Jesse's Apple Watch"
    assert alert["mine"] is True
    assert alert["broken"] is None and alert["skipped"] == 0
    assert alert["created_at"] == int(NOW) and alert["last_fired"] is None
    assert set(alert) == {
        "id", "entity_id", "tile", "name", "choice", "label", "repeat", "value", "unit",
        "action_label", "state", "created_at", "last_fired", "from", "mine", "broken", "skipped",
    }
    # On disk before the reply.
    assert alert["id"] in FakeStore.files[KEY]["rules"]
    # Every device of the person sees it, not another person.
    assert [a["id"] for a in env.engine.list_for("p1", "u1")] == [alert["id"]]
    assert env.engine.list_for("p1", "u1")[0]["mine"] is False
    assert env.engine.list_for("w9", "u2") == []
    rule = env.only()
    assert rule["owner"] == "w1" and rule["user_id"] == "u1"
    assert rule["kind"] == "state" and rule["params"]["to"] == ["open"] and rule["for_s"] == 600
    assert rule["action"] == {"entity_id": GARAGE, "key": "close"}
    assert rule["level"] == "time-sensitive"


def test_the_same_choice_updates_rather_than_duplicates(env) -> None:
    garage(env)
    first = env.subscribe(GARAGE, "left_open_10")["alert"]
    again = env.subscribe(GARAGE, "left_open_10", repeat="once", owner="p1")
    assert again["updated"] is True
    assert again["alert"]["id"] == first["id"]
    assert again["alert"]["repeat"] == "once"
    assert len(env.rules()) == 1
    # The push now goes to the device that asked last.
    assert env.only()["owner"] == "p1"


def test_list_order_every_then_once_then_broken(env) -> None:
    garage(env)
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    env.hooks.put("light.attic", "off", {"friendly_name": "Attic"})
    env.subscribe(GARAGE, "closes", repeat="once")
    env.subscribe(LIGHT, "turns_on")
    env.subscribe("light.attic", "turns_on")
    env.hooks.emit("entity_registry_updated", {"action": "remove", "entity_id": "light.attic"})
    names = [(a["name"], a["repeat"], a["broken"]) for a in env.engine.list_for("w1", "u1")]
    assert names == [("Desk", "every", None), ("Garage Door", "once", None), ("Attic", "every", "entity_removed")]


def test_caps_per_tile_per_user_and_per_home(env, mod, monkeypatch) -> None:
    env.hooks.put("sensor.power", "5", {"device_class": "power", "unit_of_measurement": "W"})
    monkeypatch.setattr(mod, "PER_TILE", 1)
    env.subscribe("sensor.power", "done")
    env.refused("too_many", "sensor.power", "above")
    # Updating one is never a new rule.
    env.subscribe("sensor.power", "done", repeat="every")
    monkeypatch.setattr(mod, "PER_TILE", 6)
    monkeypatch.setattr(mod, "PER_USER", 2)
    env.subscribe("sensor.power", "above")
    garage(env)
    env.refused("too_many", GARAGE, "opens")
    # Another person has their own count, up to the home's.
    monkeypatch.setattr(mod, "PER_HOME", 3)
    env.subscribe(GARAGE, "opens", owner="w9", user="u2")
    env.refused("too_many", GARAGE, "closes", owner="w9", user="u2")


def test_refusals(env) -> None:
    garage(env)
    env.refused("not_found", "cover.nope", "opens")
    env.refused("no_choice", GARAGE, "nope")
    env.refused("invalid", GARAGE, "opens", repeat="sometimes")
    env.refused("invalid", "not an entity", "opens")
    fridge(env, 4)
    env.refused("invalid", FRIDGE, "warmer", value=99)
    env.refused("invalid", FRIDGE, "warmer", value="warm")
    env.refused("invalid", FRIDGE, "warmer", value=True)
    with pytest.raises(env.mod.TellMeError) as err:
        asyncio.run(env.engine.async_subscribe("w1", "u1", ["not", "an", "object"]))
    assert err.value.code == "invalid"
    # A value inside the range is rounded to the step.
    alert = env.subscribe(FRIDGE, "warmer", value=8.4)["alert"]
    assert alert["value"] == 8 and alert["label"] == "Warmer than 8°"


def test_read_permission_refused(env) -> None:
    garage(env)
    env.hooks.read_refused.add(("u1", GARAGE))
    env.refused("not_permitted", GARAGE, "opens")
    with pytest.raises(env.mod.TellMeError) as err:
        asyncio.run(env.engine.async_choices(GARAGE, "u1", "w1"))
    assert err.value.code == "not_permitted"


def test_a_sibling_the_user_may_not_read_is_left_out(env) -> None:
    env.hooks.put("lock.front", "locked", {"friendly_name": "Front Door"})
    env.hooks.put("sensor.front_battery", "60", {"device_class": "battery", "unit_of_measurement": "%"})
    env.hooks.siblings[("lock.front", "battery")] = "sensor.front_battery"
    ids = [c["id"] for c in asyncio.run(env.engine.async_choices("lock.front", "u1", "w1"))["choices"]]
    assert "battery" in ids
    env.hooks.read_refused.add(("u1", "sensor.front_battery"))
    ids = [c["id"] for c in asyncio.run(env.engine.async_choices("lock.front", "u1", "w1"))["choices"]]
    assert "battery" not in ids
    env.refused("no_choice", "lock.front", "battery")


def test_the_button_is_dropped_without_control(env) -> None:
    garage(env)
    env.hooks.control_refused.add(("u1", GARAGE))
    choices = asyncio.run(env.engine.async_choices(GARAGE, "u1", "w1"))
    assert {c["action_label"] for c in choices["choices"]} == {None}
    alert = env.subscribe(GARAGE, "opens")["alert"]
    assert alert["action_label"] is None
    assert env.only()["action"] is None


def test_choices_reply_shape(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    reply = asyncio.run(env.engine.async_choices(GARAGE, "u1", "w1"))
    assert reply["entity_id"] == GARAGE and reply["name"] == "Garage Door"
    assert [c["id"] for c in reply["choices"]] == ["opens", "left_open_10", "left_open_30", "closes"]
    assert reply["choices"][0] == {
        "id": "opens", "kind": "state", "label": "It opens", "short": "Opens", "short_detail": "any time",
        "repeat": "every", "level": "active", "action_label": "Close Garage Door",
    }
    assert [a["choice"] for a in reply["alerts"]] == ["opens"]
    fridge(env, 4)
    warmer = asyncio.run(env.engine.async_choices(FRIDGE, "u1", "w1"))["choices"][0]
    assert warmer["value"] == 7 and warmer["unit"] == "°C"
    assert warmer["adjust"] == {"min": 0, "max": 15, "step": 1}


# ── the kinds ────────────────────────────────────────────────────────


def test_left_open_10_fires_once_and_rearms_after_close(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    garage(env, "open")
    assert env.only()["phase"] == "pending"
    env.hooks.advance(599)
    assert env.hooks.pushes == []
    env.hooks.advance(1)
    (push,) = env.hooks.pushes
    assert push["title"] == "Garage Door is still open"
    assert push["body"] == "Open for 10 min."
    assert push["level"] == "time-sensitive"
    assert env.only()["phase"] == "fired"
    # Still open: never again.
    env.hooks.advance(3600)
    assert len(env.hooks.pushes) == 1
    garage(env, "closed")
    assert env.only()["phase"] == "armed"
    garage(env, "open")
    env.hooks.advance(600)
    assert len(env.hooks.pushes) == 2
    assert env.only()["fired_count"] == 2


def test_closing_during_the_hold_cancels_it(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    garage(env, "open")
    env.hooks.advance(300)
    garage(env, "closed")
    assert env.hooks.scheduled == {} or all(w > env.hooks.t + 1000 for w, _ in env.hooks.scheduled.values())
    env.hooks.advance(600)
    assert env.hooks.pushes == []


def test_opens_fires_at_once(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    garage(env, "opening")
    (push,) = env.hooks.pushes
    assert push["title"] == "Garage Door opened"
    garage(env, "open")
    assert len(env.hooks.pushes) == 1


def test_fridge_hysteresis_gives_one_push(env) -> None:
    fridge(env, 4)
    env.subscribe(FRIDGE, "warmer")
    fridge(env, 7.1)
    env.hooks.advance(300)
    assert len(env.hooks.pushes) == 1
    assert env.hooks.pushes[0]["title"] == "Fridge is at 7.1°"
    fridge(env, 6.9)
    fridge(env, 7.2)
    env.hooks.advance(600)
    assert len(env.hooks.pushes) == 1
    # Back under the band, then warm again: a new episode.
    fridge(env, 5.9)
    assert env.only()["phase"] == "armed"
    fridge(env, 7.5)
    env.hooks.advance(300)
    assert len(env.hooks.pushes) == 2


def test_a_dip_under_the_limit_starts_the_hold_again(env) -> None:
    fridge(env, 4)
    env.subscribe(FRIDGE, "warmer")
    fridge(env, 7.1)
    env.hooks.advance(100)
    # Back under the limit, though inside the band: the hold ends.
    fridge(env, 6.5)
    env.hooks.advance(200)
    assert env.hooks.pushes == []
    assert env.rules()[0]["phase"] == "armed"
    # A new excursion holds the whole time again.
    fridge(env, 7.3)
    assert env.hooks.pushes == []
    env.hooks.advance(299)
    assert env.hooks.pushes == []
    env.hooks.advance(1)
    assert len(env.hooks.pushes) == 1


def test_readings_inside_the_band_never_leave_a_rule_due(env) -> None:
    # The door opens, shuts after a minute, and the fridge sits just under
    # the limit for hours: one reading over it is not five minutes warm.
    fridge(env, 4)
    env.subscribe(FRIDGE, "warmer")
    fridge(env, 7.2)
    env.hooks.advance(60)
    fridge(env, 6.5)
    env.hooks.advance(240)
    for step in range(36):
        env.hooks.advance(300)
        fridge(env, 6.4 + (step % 3) * 0.1)
    fridge(env, 7.05)
    assert env.hooks.pushes == []
    env.hooks.advance(300)
    assert len(env.hooks.pushes) == 1


def test_battery_once_is_deleted_after_firing(env) -> None:
    env.hooks.put("sensor.phone_battery", "40", {"device_class": "battery", "unit_of_measurement": "%",
                                                 "friendly_name": "Phone Battery"})
    env.subscribe("sensor.phone_battery", "under")
    woken = len(env.woken)
    env.hooks.put("sensor.phone_battery", "14")
    (push,) = env.hooks.pushes
    assert push["body"] == "At 14%, under 15%."
    assert env.rules() == []
    assert env.engine.snapshot("u1")["on"] == []
    assert len(env.woken) == woken + 1
    # No Stop row on a once-rule.
    assert all("alert_stop" not in row for row in push["actions"])


def test_washer_finished_needs_a_run_and_a_blip_cancels_the_idle_clock(env) -> None:
    env.hooks.put("switch.washer", "on", {"friendly_name": "Washer"})
    env.hooks.put("sensor.washer_power", "1", {"device_class": "power", "unit_of_measurement": "W"})
    env.hooks.siblings[("switch.washer", "power")] = "sensor.washer_power"
    env.subscribe("switch.washer", "done")
    rule = env.only()
    assert rule["entity_id"] == "sensor.washer_power" and rule["tile"] == "switch.washer"
    # Idle with no run first: nothing.
    env.hooks.advance(600)
    assert env.hooks.pushes == []
    env.hooks.put("sensor.washer_power", "400")
    env.hooks.advance(60)
    env.hooks.put("sensor.washer_power", "2")
    assert env.only()["phase"] == "armed"
    env.hooks.put("sensor.washer_power", "400")
    env.hooks.advance(120)
    assert env.only()["phase"] == "running"
    env.hooks.put("sensor.washer_power", "3")
    env.hooks.advance(60)
    env.hooks.put("sensor.washer_power", "50")
    env.hooks.advance(120)
    assert env.hooks.pushes == []
    env.hooks.put("sensor.washer_power", "1")
    env.hooks.advance(120)
    (push,) = env.hooks.pushes
    assert push["title"] == "Washer is done"
    assert push["body"] == "Power dropped under 5 W for 2 min."
    assert env.rules() == []


def test_motion_cooldown_900(env) -> None:
    env.hooks.put("binary_sensor.hall", "off", {"device_class": "motion", "friendly_name": "Hall"})
    env.subscribe("binary_sensor.hall", "detected")
    env.hooks.put("binary_sensor.hall", "on")
    assert len(env.hooks.pushes) == 1
    env.hooks.put("binary_sensor.hall", "off")
    env.hooks.advance(60)
    env.hooks.put("binary_sensor.hall", "on")
    # Inside the cooldown: waits for its end.
    assert len(env.hooks.pushes) == 1 and env.only()["phase"] == "pending"
    env.hooks.run_due(NOW + 900)
    assert len(env.hooks.pushes) == 2
    # Motion that clears inside the wait never pings.
    env.hooks.put("binary_sensor.hall", "off")
    env.hooks.advance(10)
    env.hooks.put("binary_sensor.hall", "on")
    env.hooks.advance(10)
    env.hooks.put("binary_sensor.hall", "off")
    env.hooks.advance(2000)
    assert len(env.hooks.pushes) == 2


def test_changed_rises(env) -> None:
    env.hooks.put("zone.home", "1", {"friendly_name": "Home"})
    env.subscribe("zone.home", "someone_arrives")
    env.hooks.put("zone.home", "2")
    assert len(env.hooks.pushes) == 1
    assert env.hooks.pushes[0]["title"] == "Someone arrived at Home"
    env.hooks.advance(120)
    env.hooks.put("zone.home", "1")
    assert len(env.hooks.pushes) == 1
    env.hooks.put("zone.home", "unavailable")
    env.hooks.put("zone.home", "1")
    env.hooks.put("zone.home", "3")
    assert len(env.hooks.pushes) == 2
    assert env.only()["phase"] == "armed"


def test_a_doorbell_rings_with_its_cooldown(env) -> None:
    env.hooks.put("event.doorbell", "unknown", {"device_class": "doorbell", "friendly_name": "Front Door"})
    env.subscribe("event.doorbell", "rings")
    env.hooks.put("event.doorbell", "2026-12-11T10:00:00+00:00", {"device_class": "doorbell",
                                                                  "event_type": "ring",
                                                                  "friendly_name": "Front Door"})
    (push,) = env.hooks.pushes
    assert push["title"] == "Someone is at Front Door"
    assert push["level"] == "time-sensitive"
    env.hooks.advance(10)
    env.hooks.put("event.doorbell", "2026-12-11T10:00:10+00:00")
    assert len(env.hooks.pushes) == 1
    env.hooks.advance(60)
    env.hooks.put("event.doorbell", "2026-12-11T10:01:10+00:00")
    assert len(env.hooks.pushes) == 2


def test_bus_event_timer_finished(env) -> None:
    env.hooks.put("timer.pasta", "active", {"friendly_name": "Pasta"})
    assert "timer.finished" not in env.hooks.listeners
    env.subscribe("timer.pasta", "finished")
    assert len(env.hooks.listeners["timer.finished"]) == 1
    env.hooks.emit("timer.finished", {"entity_id": "timer.other"})
    assert env.hooks.pushes == []
    env.hooks.emit("timer.finished", {"entity_id": "timer.pasta"})
    assert env.hooks.pushes[0]["title"] == "Pasta is done"
    env.cancel({"tile": "timer.pasta"})
    assert env.hooks.listeners["timer.finished"] == []


def test_reaches_target(env) -> None:
    def thermostat(mode: str, current: float, target: float) -> None:
        env.hooks.put("climate.living", mode, {"current_temperature": current, "temperature": target,
                                               "friendly_name": "Living Room"})

    thermostat("heat", 18, 21)
    env.subscribe("climate.living", "reaches_target", repeat="every")
    thermostat("heat", 20, 21)
    assert env.hooks.pushes == []
    thermostat("heat", 20.6, 21)
    (push,) = env.hooks.pushes
    assert push["title"] == "Living Room reached its target"
    assert push["body"] == "It is at 20.6°."
    thermostat("heat", 21, 21)
    assert len(env.hooks.pushes) == 1
    env.hooks.advance(120)
    # A new target clears it; reaching that one is a new push.
    thermostat("heat", 21, 23)
    thermostat("heat", 22.8, 23)
    assert len(env.hooks.pushes) == 2
    thermostat("off", 22.8, 23)
    assert env.only()["phase"] == "armed"


def test_offline_for_600(env) -> None:
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    env.subscribe(LIGHT, "offline")
    env.hooks.put(LIGHT, "unavailable")
    env.hooks.advance(599)
    assert env.hooks.pushes == []
    env.hooks.advance(1)
    (push,) = env.hooks.pushes
    assert push["title"] == "Desk went offline"
    assert push["body"] == "Unavailable for 10 min."
    env.hooks.put(LIGHT, "on")
    assert env.only()["phase"] == "armed"
    # Back for a moment inside the hold: it starts again.
    env.hooks.advance(120)
    env.hooks.put(LIGHT, "unavailable")
    env.hooks.advance(300)
    env.hooks.put(LIGHT, "off")
    env.hooks.advance(600)
    assert len(env.hooks.pushes) == 1


# ── clocks and unavailable ───────────────────────────────────────────


def test_unavailable_in_the_middle_of_a_clock(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    garage(env, "open")
    env.hooks.advance(300)
    garage(env, "unavailable")
    assert env.only()["phase"] == "pending"
    env.hooks.advance(100)
    garage(env, "open")
    # No reset: the clock still ends at 600 from the opening.
    env.hooks.advance(200)
    assert len(env.hooks.pushes) == 1


def test_a_clock_that_ends_on_unavailable_fires_on_the_next_real_state(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    garage(env, "open")
    env.hooks.advance(500)
    garage(env, "unavailable")
    env.hooks.advance(200)
    assert env.hooks.pushes == []
    garage(env, "open")
    assert len(env.hooks.pushes) == 1


def test_a_clock_that_ends_on_unavailable_and_comes_back_closed_does_not_fire(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    garage(env, "open")
    env.hooks.advance(500)
    garage(env, "unavailable")
    env.hooks.advance(200)
    garage(env, "closed")
    assert env.hooks.pushes == []
    assert env.only()["phase"] == "armed"


# ── restart ──────────────────────────────────────────────────────────


def test_restart_with_the_garage_open_20_min_fires_at_once(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    env.restart(start=False)
    garage(env, "open", at=NOW - 1200)
    env.start()
    assert len(env.hooks.pushes) == 1


def test_restart_with_the_garage_open_5_min_fires_5_min_later(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    env.restart(start=False)
    garage(env, "open", at=NOW - 300)
    env.start()
    env.hooks.advance(299)
    assert env.hooks.pushes == []
    env.hooks.advance(1)
    assert len(env.hooks.pushes) == 1


def test_a_door_already_open_at_start_does_not_ping_opens(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    env.restart(start=False)
    garage(env, "open", at=NOW - 30)
    env.start()
    env.hooks.advance(3600)
    assert env.hooks.pushes == []
    assert env.only()["phase"] == "fired"
    garage(env, "closed")
    garage(env, "open")
    assert len(env.hooks.pushes) == 1


def test_a_fired_every_time_rule_does_not_fire_again_after_a_restart(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    garage(env, "open")
    env.hooks.advance(600)
    assert len(env.hooks.pushes) == 1
    env.restart()
    env.hooks.advance(3600)
    assert len(env.hooks.pushes) == 1
    assert env.only()["phase"] == "fired"


def test_a_pending_clock_survives_a_restart(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    garage(env, "open")
    env.hooks.advance(400)
    env.restart()
    env.hooks.advance(199)
    assert env.hooks.pushes == []
    env.hooks.advance(1)
    assert len(env.hooks.pushes) == 1


def test_numbers_wait_a_full_hold_after_a_restart(env) -> None:
    fridge(env, 4)
    env.subscribe(FRIDGE, "warmer")
    fridge(env, 8)
    env.hooks.advance(250)
    env.restart()
    env.hooks.advance(250)
    assert env.hooks.pushes == []
    env.hooks.advance(50)
    assert len(env.hooks.pushes) == 1


def test_a_media_player_idle_at_start_does_not_count_as_stopped(env) -> None:
    env.hooks.put("media_player.tv", "playing", {"friendly_name": "TV"})
    env.subscribe("media_player.tv", "stops")
    env.restart(start=False)
    env.hooks.put("media_player.tv", "idle", at=NOW - 86400)
    env.start()
    env.hooks.advance(3600)
    assert env.hooks.pushes == []
    env.hooks.put("media_player.tv", "playing")
    env.hooks.put("media_player.tv", "paused")
    env.hooks.advance(60)
    assert len(env.hooks.pushes) == 1


def test_an_unreadable_file_starts_empty_and_bad_rows_are_skipped(env, mod) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    data = FakeStore.files[KEY]
    good = next(iter(data["rules"]))
    data["rules"]["tm_bad000000000"] = {"id": "tm_bad000000000", "kind": "nope"}
    data["rules"]["oops"] = {}
    env.restart()
    assert [rule["id"] for rule in env.rules()] == [good]
    FakeStore.unreadable.add(KEY)
    env.restart()
    assert env.rules() == []


# ── registry ─────────────────────────────────────────────────────────


def test_a_removed_entity_breaks_its_rule(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    rev = env.engine.rev("u1")
    env.hooks.emit("entity_registry_updated", {"action": "remove", "entity_id": GARAGE})
    rule = env.only()
    assert rule["phase"] == "broken" and rule["broken"] == "entity_removed"
    assert env.engine.snapshot("u1") == {"rev": rev + 1, "on": [], "broken": 1}
    assert GARAGE not in env.hooks.tracked
    (view,) = env.engine.list_for("w1", "u1")
    assert view["state"] == "broken" and view["broken"] == "entity_removed"
    # Stop still works on it.
    assert env.cancel({"id": view["id"]}) == 1


def test_a_rename_follows_the_entity(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    env.hooks.states["cover.big_door"] = env.hooks.states.pop(GARAGE)
    rev = env.engine.rev("u1")
    env.hooks.emit("entity_registry_updated", {"action": "update", "entity_id": "cover.big_door",
                                               "old_entity_id": GARAGE})
    rule = env.only()
    assert rule["entity_id"] == rule["tile"] == "cover.big_door"
    assert rule["action"] == {"entity_id": "cover.big_door", "key": "close"}
    assert env.hooks.tracked == {"cover.big_door"}
    assert env.engine.snapshot("u1") == {"rev": rev + 1, "on": ["cover.big_door"], "broken": 0}
    env.hooks.put("cover.big_door", "open")
    assert len(env.hooks.pushes) == 1


def test_missing_120_s_after_start_breaks_and_a_late_one_does_not(env) -> None:
    garage(env)
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    env.subscribe(GARAGE, "opens")
    env.subscribe(LIGHT, "turns_on")
    env.restart(start=False)
    del env.hooks.states[GARAGE]
    del env.hooks.states[LIGHT]
    env.start()
    env.hooks.advance(60)
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    env.hooks.advance(60)
    by_tile = {rule["tile"]: rule for rule in env.rules()}
    assert by_tile[GARAGE]["phase"] == "broken" and by_tile[GARAGE]["broken"] == "entity_missing"
    assert by_tile[LIGHT]["phase"] == "armed"
    env.hooks.put(LIGHT, "on")
    assert len(env.hooks.pushes) == 1
    # It comes back: the rule works again.
    garage(env)
    env.hooks.emit("entity_registry_updated", {"action": "create", "entity_id": GARAGE})
    assert {rule["tile"]: rule["phase"] for rule in env.rules()}[GARAGE] == "armed"


def test_broken_rules_go_after_30_days(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    env.hooks.emit("entity_registry_updated", {"action": "remove", "entity_id": GARAGE})
    env.hooks.t += 31 * 86400
    env.restart()
    assert env.rules() == []


# ── flood ────────────────────────────────────────────────────────────


def test_flood_floor_of_60_s(env) -> None:
    env.hooks.put("binary_sensor.door", "off", {"device_class": "door", "friendly_name": "Door"})
    env.subscribe("binary_sensor.door", "opens")
    env.hooks.put("binary_sensor.door", "on")
    env.hooks.put("binary_sensor.door", "off")
    env.hooks.advance(5)
    env.hooks.put("binary_sensor.door", "on")
    assert len(env.hooks.pushes) == 1
    env.hooks.advance(55)
    assert len(env.hooks.pushes) == 2


def test_30_pushes_an_hour_per_person(env) -> None:
    env.hooks.put("zone.home", "0", {"friendly_name": "Home"})
    env.subscribe("zone.home", "someone_arrives")
    for count in range(1, 36):
        env.hooks.advance(61)
        env.hooks.put("zone.home", str(count))
    assert len(env.hooks.pushes) == 30
    reasons = [event["reason"] for event in env.hooks.events]
    assert reasons.count("fired") == 30 and reasons.count("skipped_flood") == 5
    (view,) = env.engine.list_for("w1", "u1")
    assert view["skipped"] == 5
    # An hour on, it sends again.
    env.hooks.advance(3600)
    env.hooks.put("zone.home", "99")
    assert len(env.hooks.pushes) == 31


def test_a_skipped_level_rule_goes_fired_and_does_not_retry(env, mod, monkeypatch) -> None:
    monkeypatch.setattr(mod, "USER_PER_HOUR", 0)
    garage(env)
    env.subscribe(GARAGE, "opens")
    garage(env, "open")
    assert env.hooks.pushes == []
    assert env.only()["phase"] == "fired"
    garage(env, "opening")
    assert [event["reason"] for event in env.hooks.events] == ["skipped_flood"]


# ── delivery and routing ─────────────────────────────────────────────


def test_a_failed_delivery_is_logged_and_a_once_rule_is_still_deleted(env, caplog) -> None:
    env.hooks.push_raises = True
    garage(env)
    env.subscribe(GARAGE, "opens", repeat="once")
    garage(env, "open")
    assert env.rules() == []
    assert env.hooks.events[-1]["reason"] == "failed"
    assert "could not send" in caplog.text


def test_routing_targets(mod) -> None:
    secrets = {
        "p1": _phone("u1"),
        "w1": _watch("u1", owner="p1"),
        "w2": _watch("u1", owner="p1"),
        "p2": _phone("u2"),
        "p3": _phone("u3"),
        "w3": _watch("u3"),
    }
    route = mod.route_targets
    assert route(secrets, "w1", "u1") == ["w1"]
    assert route(secrets, "p1", "u1") == ["w1", "w2"]
    assert route(secrets, "p2", "u2") == ["p2"]
    # The owner is gone: the person's devices.
    assert route(secrets, "gone", "u1") == ["w1", "w2"]
    assert route(secrets, "gone", "u2") == ["p2"]
    assert route(secrets, "gone", "u3") == ["w3"]
    assert route(secrets, "gone", None) == []
    assert route({"w5": _watch(None)}, "w5", None) == ["w5"]


def test_route_targets_reach_the_android_apps(mod) -> None:
    """An Android phone's rule goes to its Wear OS watches, never to the
    same person's Apple Watch, and an Android phone alone gets its own."""
    import types as _types

    def device(kind, user, platform):
        return _types.SimpleNamespace(device_kind=kind, user_id=user, owner_iphone_id=None, platform=platform)

    secrets = {
        "a1": device("iphone", "u1", "android"),
        "ww1": device("watch", "u1", "wearos"),
        "aw1": device("watch", "u1", None),
        "a2": device("iphone", "u2", "android"),
        "ww2": device("watch", "u2", "wearos"),
        "a3": device("iphone", "u3", "android"),
    }
    route = mod.route_targets
    assert route(secrets, "a1", "u1") == ["ww1"]
    assert route(secrets, "ww2", "u2") == ["ww2"]
    assert route(secrets, "a3", "u3") == ["a3"]
    # The owner is gone: every watch of the person, and a phone with none of its family.
    assert route(secrets, "gone", "u3") == ["a3"]


def test_an_unbound_rule_whose_device_is_gone_is_dropped_when_it_fires(env) -> None:
    env.hooks.secret_entries["w5"] = _watch(None)
    garage(env)
    env.subscribe(GARAGE, "opens", owner="w5", user=None)
    assert env.engine.snapshot("device:w5")["on"] == [GARAGE]
    del env.hooks.secret_entries["w5"]
    garage(env, "open")
    assert env.hooks.pushes == [] and env.rules() == []


def test_the_push_goes_to_the_creating_device(env) -> None:
    env.hooks.secret_entries.update({"w2": _watch("u1", owner="p1")})
    garage(env)
    env.subscribe(GARAGE, "opens", owner="p1")
    garage(env, "open")
    assert env.hooks.pushes[-1]["targets"] == ["w1", "w2"]
    garage(env, "closed")
    env.subscribe(GARAGE, "closes", owner="w2")
    env.hooks.advance(60)
    garage(env, "open")
    garage(env, "closed")
    assert env.hooks.pushes[-1]["targets"] == ["w2"]


def test_the_button_only_while_it_undoes_and_stop_only_on_every_time(env) -> None:
    env.hooks.put("binary_sensor.garage_contact", "off", {"device_class": "garage_door",
                                                          "friendly_name": "Garage Contact"})
    garage(env)
    env.hooks.siblings[("binary_sensor.garage_contact", "cover")] = GARAGE
    rule_id = env.subscribe("binary_sensor.garage_contact", "opens")["alert"]["id"]
    # The sensor opens before the cover reads open: no button, only Stop.
    env.hooks.put("binary_sensor.garage_contact", "on")
    push = env.hooks.pushes[-1]
    assert push["actions"] == [{"alert_stop": rule_id, "label": "Stop telling me"}]
    env.hooks.put("binary_sensor.garage_contact", "off")
    garage(env, "open")
    env.hooks.advance(60)
    env.hooks.put("binary_sensor.garage_contact", "on")
    push = env.hooks.pushes[-1]
    assert push["actions"] == [
        {"entity_id": GARAGE, "label": "Close Garage Door", "state": "open"},
        {"alert_stop": rule_id, "label": "Stop telling me"},
    ]
    assert push["extra"] == {
        "wa_alert_id": rule_id,
        "wa_alert_tile": "binary_sensor.garage_contact",
        "tag": f"tell_me_{rule_id}",
        "group": f"tell_me_{rule_id}",
        "priority": "active",
    }
    event = env.hooks.events[-1]
    assert event == {
        "entity_id": "binary_sensor.garage_contact",
        "tile": "binary_sensor.garage_contact",
        "alert_id": rule_id,
        "choice": "opens",
        "user_id": "u1",
        "name": "Garage Contact",
        "reason": "fired",
    }


# ── tracker, revs and the snapshot ───────────────────────────────────


def test_the_tracker_is_rebuilt_only_when_the_set_changes(env) -> None:
    garage(env)
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    calls = env.hooks.track_calls
    env.subscribe(GARAGE, "opens")
    assert env.hooks.track_calls == calls + 1
    env.subscribe(GARAGE, "closes")
    env.subscribe(GARAGE, "opens", repeat="once")
    assert env.hooks.track_calls == calls + 1
    env.subscribe(LIGHT, "turns_on")
    assert env.hooks.track_calls == calls + 2
    assert env.hooks.tracked == {GARAGE, LIGHT}
    env.cancel({"tile": GARAGE, "choice": "closes"})
    assert env.hooks.track_calls == calls + 2
    env.cancel({"tile": LIGHT})
    assert env.hooks.track_calls == calls + 3
    assert env.hooks.tracked == {GARAGE}
    # Other entities' changes cost nothing: they never reach the engine.
    env.hooks.put("light.elsewhere", "on")


def test_phase_changes_do_not_move_the_rev(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    rev = env.engine.rev("u1")
    woken = len(env.woken)
    garage(env, "open")
    env.hooks.advance(600)
    garage(env, "closed")
    assert len(env.hooks.pushes) == 1
    assert env.engine.rev("u1") == rev
    assert len(env.woken) == woken


def test_the_snapshot_is_per_person(env) -> None:
    garage(env)
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    assert env.engine.snapshot("u1") == {"rev": 0, "on": [], "broken": 0}
    env.subscribe(LIGHT, "turns_on")
    env.subscribe(GARAGE, "opens")
    env.subscribe(GARAGE, "closes")
    env.subscribe(GARAGE, "opens", owner="w9", user="u2")
    assert env.engine.snapshot("u1") == {"rev": 3, "on": [GARAGE, LIGHT], "broken": 0}
    assert env.engine.snapshot("u2") == {"rev": 1, "on": [GARAGE], "broken": 0}
    assert env.woken == ["u1", "u1", "u1", "u2"]
    # Revs are kept across a restart, so a device never sees one go back.
    env.restart()
    assert env.engine.rev("u1") == 3


def test_cancel_by_id_tile_and_choice_only_the_callers(env) -> None:
    garage(env)
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    mine = env.subscribe(GARAGE, "opens")["alert"]["id"]
    env.subscribe(GARAGE, "closes")
    env.subscribe(LIGHT, "turns_on")
    theirs = env.subscribe(GARAGE, "opens", owner="w9", user="u2")["alert"]["id"]
    with pytest.raises(env.mod.TellMeError) as err:
        env.cancel({"id": theirs})
    assert err.value.code == "no_alert"
    with pytest.raises(env.mod.TellMeError) as err:
        env.cancel({})
    assert err.value.code == "invalid"
    assert env.cancel({"id": mine}, owner="p1") == 1
    assert env.cancel({"tile": GARAGE}) == 1
    with pytest.raises(env.mod.TellMeError):
        env.cancel({"tile": GARAGE, "choice": "closes"})
    assert env.cancel({"tile": LIGHT, "choice": "turns_on"}) == 1
    assert [rule["id"] for rule in env.rules()] == [theirs]


def test_forgetting_a_device_drops_only_unbound_rules(env) -> None:
    env.hooks.secret_entries["w5"] = _watch(None)
    garage(env)
    env.subscribe(GARAGE, "opens", owner="w5", user=None)
    env.subscribe(GARAGE, "closes", owner="w1", user="u1")
    assert env.engine.async_drop_owner("w1") == 0
    assert env.engine.async_drop_owner("w5") == 1
    assert [rule["owner"] for rule in env.rules()] == ["w1"]
    assert env.engine.async_drop_user("u1") == 1
    assert env.rules() == []


def test_shutdown_writes_a_waiting_save(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "left_open_10")
    FakeStore.deferred = True
    garage(env, "open")
    assert FakeStore.files[KEY]["rules"][env.only()["id"]]["phase"] == "armed"
    asyncio.run(env.engine.async_shutdown())
    assert FakeStore.files[KEY]["rules"][env.only()["id"]]["phase"] == "pending"
    assert env.hooks.tracked == set()


def test_a_once_rule_true_at_start_waits_for_a_real_entry(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens", repeat="once")
    env.restart(start=False)
    garage(env, "open", at=NOW - 30)
    env.start()
    assert env.only()["phase"] == "armed"
    # Only an attribute moves: still open, not an opening.
    env.hooks.put(GARAGE, "open", {"device_class": "garage", "friendly_name": "Garage Door", "current_position": 90})
    assert env.hooks.pushes == []
    garage(env, "closed")
    garage(env, "open")
    assert len(env.hooks.pushes) == 1
    assert env.rules() == []


def test_offline_counts_from_when_it_went_unavailable_across_a_restart(env) -> None:
    env.hooks.put(LIGHT, "off", {"friendly_name": "Desk"})
    env.subscribe(LIGHT, "offline")
    env.restart(start=False)
    env.hooks.put(LIGHT, "unavailable", at=NOW - 1200)
    env.start()
    assert len(env.hooks.pushes) == 1


# ── review fixes ──


def test_a_bound_rule_with_no_device_now_is_kept(env) -> None:
    # The person's only watch was forgotten; their next one gets the rule.
    garage(env)
    env.subscribe(GARAGE, "opens")
    env.engine.async_drop_owner("w1")
    env.hooks.secret_entries.clear()
    garage(env, "open")
    assert env.hooks.pushes == []
    assert env.hooks.events[-1]["reason"] == "failed"
    rule = env.only()
    assert rule["phase"] == "fired"
    garage(env, "closed")
    env.hooks.secret_entries["w7"] = _watch("u1")
    env.hooks.advance(60)
    garage(env, "open")
    assert env.hooks.pushes[-1]["targets"] == ["w7"]


def test_a_reload_with_no_secrets_never_drops_a_rule(env) -> None:
    env.hooks.secret_entries["w5"] = _watch(None)
    garage(env)
    env.subscribe(GARAGE, "opens", owner="w5", user=None)
    env.subscribe(GARAGE, "left_open_10")
    real = env.hooks.secrets
    env.hooks.secrets = lambda: None
    garage(env, "open")
    env.hooks.advance(600)
    assert env.hooks.pushes == []
    assert len(env.rules()) == 2
    env.hooks.secrets = real


def test_a_close_button_on_a_door_still_opening_is_frozen_open(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    garage(env, "opening")
    (push,) = env.hooks.pushes
    rows = [row for row in push["actions"] if "entity_id" in row]
    assert rows == [{"entity_id": GARAGE, "label": "Close Garage Door", "state": "open"}]


def test_a_frozen_button_state_is_always_one_the_apps_read_as_on(mod) -> None:
    # NotificationEntityAction.isEntityOn: on, unlocked, open, playing,
    # buffering, home, armed*.
    app_on = {"on", "unlocked", "open", "playing", "buffering", "home"}
    assert set(mod.FROZEN_STATE) == set(mod.UNDOES)
    for key, state in mod.FROZEN_STATE.items():
        assert state in app_on and state in mod.UNDOES[key]


def test_a_missing_rule_mends_when_its_state_comes_back(env) -> None:
    garage(env)
    env.subscribe(GARAGE, "opens")
    env.hooks.remove(GARAGE)
    env.hooks.advance(121)
    assert env.only()["phase"] == "broken"
    assert env.hooks.tracked == {GARAGE}
    rev = env.engine.rev("u1")
    garage(env)
    assert env.only()["phase"] == "armed"
    assert env.engine.rev("u1") == rev + 1
    garage(env, "open")
    assert len(env.hooks.pushes) == 1


def test_a_rule_broken_by_its_tile_mends_when_the_tile_comes_back(env) -> None:
    env.hooks.put("binary_sensor.garage_contact", "off", {"device_class": "garage_door",
                                                          "friendly_name": "Garage Contact"})
    env.subscribe("binary_sensor.garage_contact", "opens")
    env.hooks.emit("entity_registry_updated", {"action": "remove", "entity_id": "binary_sensor.garage_contact"})
    assert env.only()["phase"] == "broken"
    env.hooks.emit("entity_registry_updated", {"action": "create", "entity_id": "binary_sensor.garage_contact"})
    assert env.only()["phase"] == "armed"


def test_rules_of_an_unbound_device_follow_it_when_it_is_bound(env) -> None:
    env.hooks.secret_entries["w5"] = _watch(None, owner="p1")
    garage(env)
    env.subscribe(GARAGE, "left_open_10", owner="w5", user=None)
    env.subscribe(GARAGE, "opens", owner="w5", user=None)
    env.subscribe(GARAGE, "opens", owner="p1", user="u1")
    assert env.engine.snapshot("device:w5")["on"] == [GARAGE]
    env.woken.clear()
    env.hooks.secret_entries["w5"].user_id = "u1"
    env.engine.async_sync_owners()
    assert env.engine.snapshot("device:w5")["on"] == []
    assert env.engine.snapshot("u1")["on"] == [GARAGE]
    assert sorted(env.woken) == ["device:w5", "u1"]
    # The same choice twice keeps the one the user already had.
    rules = sorted((rule["choice"], rule["owner"], rule["user_id"]) for rule in env.rules())
    assert rules == [("left_open_10", "w5", "u1"), ("opens", "p1", "u1")]
    garage(env, "open")
    assert len(env.hooks.pushes) == 1


def test_a_device_the_push_went_through_may_stop_it(env) -> None:
    # An unbound watch's rule, mirrored through its unbound iPhone.
    env.hooks.secret_entries.update({"w5": _watch(None, owner="p5"), "p5": _phone(None)})
    garage(env)
    rule_id = env.subscribe(GARAGE, "opens", owner="w5", user=None)["alert"]["id"]
    assert env.cancel({"id": rule_id}, owner="p5", user=None) == 1
    assert env.rules() == []
    # A device of another user may not, even by id.
    rule_id = env.subscribe(GARAGE, "opens", owner="w1", user="u1")["alert"]["id"]
    env.hooks.secret_entries["w9"] = _watch("u2", owner="p1")
    with pytest.raises(env.mod.TellMeError) as err:
        env.cancel({"id": rule_id}, owner="w9", user="u2")
    assert err.value.code == "no_alert"
