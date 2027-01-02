"""Unit tests for the Live Activities (``live_activities.py``).

In-process with stubbed Home Assistant modules, the way
``test_timed_actions.py`` loads its module, the real timers
(``timed_actions.py``) on fake hooks, and a ``FakeHooks`` in place of Home
Assistant's states, registries, clock, scheduler and the relay.

Covered: putting and clearing tokens, the Lock Screen switch and its kinds
(``not_live``), a timer's start push to the starter's iPhone only, an update
for an iPhone that holds an update token (never a second start), a timer's
end with its reason, a garage door after five minutes open, heating that
reaches its set point (with a reading at most once a minute), a washer that
finishes, a timer helper that runs, pauses, restarts and ends (finished or
cancelled), a paused automation, an alarm panel's delays, an EV charging, a
3D printer printing, dismissing a done card, the priority of each push, the buttons,
and a token the relay reports dead.

Run with ``pytest --noconftest tests/test_live_activities.py``.
"""

from __future__ import annotations

import asyncio
import contextlib
import importlib.util
import sys
import types
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest
from test_http_actions_store import FakeStore

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_live_activities_test_pkg"
KEY = "wrist_assistant.live_activities"
NOW = 1_800_000_000.0
PHONE = "phone-1"
OTHER_PHONE = "phone-2"
WATCH = "watch-1"
START_TOKEN = "aa" * 32
OTHER_START_TOKEN = "bb" * 32
UPDATE_TOKEN = "cc" * 32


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
def loaded_modules():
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
        _load_into_pkg("light_fade")
        timed = _load_into_pkg("timed_actions")
        yield timed, _load_into_pkg("live_activities")
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


class Clock:
    """One clock and scheduler for the timers and the Live Activities."""

    def __init__(self) -> None:
        self.t = NOW
        self.scheduled: dict[int, tuple[float, Any]] = {}
        self._next = 0
        self.after_each: Any = None

    def schedule(self, when: float, action):
        self._next += 1
        key = self._next
        self.scheduled[key] = (when, action)

        def cancel() -> None:
            self.scheduled.pop(key, None)

        return cancel

    def run_due(self, until: float) -> None:
        """Move the clock to ``until`` and run every action due by then."""
        self.t = until
        while True:
            due = sorted(
                ((when, key) for key, (when, _a) in self.scheduled.items() if when <= until),
            )
            if not due:
                return
            _when, key = due[0]
            _w, action = self.scheduled.pop(key)
            asyncio.run(action())
            if self.after_each is not None:
                self.after_each()


_SERVICE_STATES = {"turn_on": "on", "turn_off": "off"}


class TimerHooks:
    """``timed_actions.Hooks`` on plain dicts."""

    def __init__(self, mod, clock: Clock) -> None:
        self.mod = mod
        self.clock = clock
        self.states: dict[str, str] = {}
        self.attrs: dict[str, dict[str, Any]] = {}
        self.calls: list[tuple[str, str, Any]] = []

    def now(self) -> float:
        return self.clock.t

    def next_morning(self) -> float:
        return self.clock.t + 9 * 3600

    def state_of(self, entity_id: str) -> str | None:
        return self.states.get(entity_id)

    def attributes_of(self, entity_id: str) -> dict[str, Any]:
        return dict(self.attrs.get(entity_id, {}))

    def default_code_of(self, entity_id: str) -> str:
        return ""

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        return True

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        self.calls.append((entity_id, service, user_id))
        self.states[entity_id] = _SERVICE_STATES.get(service, self.states.get(entity_id))

    async def call_with(self, entity_id: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        self.calls.append((entity_id, service, user_id))

    def schedule(self, when: float, action):
        return self.clock.schedule(when, action)

    def fire_event(self, data: dict[str, Any]) -> None:
        pass


class FakeHooks:
    """``live_activities.Hooks`` on plain dicts, with the relay as a list."""

    def __init__(self, mod, clock: Clock) -> None:
        self.mod = mod
        self.clock = clock
        self.states: dict[str, Any] = {}
        self.descriptions: dict[str, str] = {}
        self.part_lists: dict[str, list[Any]] = {}
        self.refused: set[str] = set()
        self.tracked: set[str] = set()
        self._cb: Any = None
        self.jobs: list[Any] = []
        self.secret_entries: dict[str, Any] = {
            PHONE: types.SimpleNamespace(device_kind="iphone", user_id="u1"),
            OTHER_PHONE: types.SimpleNamespace(device_kind="iphone", user_id="u2"),
            WATCH: types.SimpleNamespace(device_kind="watch", user_id="u1"),
        }
        # Each push: (device_id, token, environment, relay_token, priority, live).
        self.sent: list[tuple[str, str, str, str | None, int, dict[str, Any]]] = []
        # The result of the next sends, by token; ok with a relay token else.
        self.results: dict[str, Any] = {}
        self.calls: list[tuple[str, str, dict[str, Any], Any]] = []
        self.listeners: dict[str, list[Any]] = {}

    def now(self) -> float:
        return self.clock.t

    def state_of(self, entity_id: str):
        return self.states.get(entity_id)

    async def may_read(self, user_id: str | None, entity_id: str) -> bool:
        return user_id not in self.refused

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        return user_id not in self.refused

    def temperature_unit(self) -> str | None:
        return "°F"

    def clock_words(self, when: float) -> str:
        local = datetime.fromtimestamp(when, tz=UTC)
        return f"{local.hour % 12 or 12}:{local.minute:02d} {'AM' if local.hour < 12 else 'PM'}"

    def describe(self, entity_id: str) -> str | None:
        if entity_id in self.descriptions:
            return self.descriptions[entity_id]
        view = self.states.get(entity_id)
        if view is None:
            return None
        return f"{entity_id} {view.attributes.get('friendly_name', '')}"

    def parts(self, entity_id: str) -> list[Any]:
        return list(self.part_lists.get(entity_id, []))

    def track(self, entity_ids: set[str], cb):
        self.tracked = set(entity_ids)
        self._cb = cb

        def cancel() -> None:
            self.tracked = set()

        return cancel

    def listen(self, event_type: str, cb):
        self.listeners.setdefault(event_type, []).append(cb)

        def remove() -> None:
            self.listeners.get(event_type, []).remove(cb)

        return remove

    def schedule(self, when: float, action):
        return self.clock.schedule(when, action)

    def run(self, job) -> None:
        self.jobs.append(job)

    def secrets(self):
        return self.secret_entries

    async def send(self, device_id, token, environment, relay_token, priority, live):
        self.sent.append((device_id, token, environment, relay_token, priority, live))
        result = self.results.get(token)
        if result is not None:
            return result
        return self.mod.SendResult(True, None, relay_token or f"rt-{token[:4]}")

    async def call(self, domain, service, data, context) -> None:
        self.calls.append((domain, service, dict(data), context))

    # ── test helpers ──

    def set_state(self, entity_id: str, state: str, attributes: dict[str, Any] | None = None, **kw: Any) -> None:
        old = self.states.get(entity_id)
        attrs = dict(attributes if attributes is not None else (old.attributes if old is not None else {}))
        changed = kw.get("last_changed", self.clock.t if old is None or old.state != state else old.last_changed)
        new = self.mod.StateView(state=state, attributes=attrs, last_changed=changed)
        self.states[entity_id] = new
        if self._cb is not None and entity_id in self.tracked:
            self._cb(entity_id, old, new)
            # Home Assistant runs the sends a state change hands off as tasks.
            self.drain()

    def fire(self, event_type: str, data: dict[str, Any]) -> None:
        for cb in list(self.listeners.get(event_type, [])):
            cb(dict(data))

    def drain(self) -> None:
        while self.jobs:
            asyncio.run(self.jobs.pop(0))


class Env:
    def __init__(self, timed, mod) -> None:
        self.timed = timed
        self.mod = mod
        self.clock = Clock()
        self.timer_hooks = TimerHooks(timed, self.clock)
        self.hooks = FakeHooks(mod, self.clock)
        self.clock.after_each = self.hooks.drain
        self.timers = timed.TimedActions(object(), self.timer_hooks)
        asyncio.run(self.timers.async_load())
        self.live = self.new_live()

    def new_live(self):
        live = self.mod.LiveActivities(object(), self.hooks, self.timers)
        asyncio.run(live.async_load())
        asyncio.run(live.async_start())
        self.hooks.drain()
        return live

    # ── ops ──

    def put(self, device_id: str = PHONE, **payload: Any) -> None:
        asyncio.run(self.live.async_token_put(device_id, payload))
        self.hooks.drain()

    def put_start(self, device_id: str = PHONE, token: str = START_TOKEN, home: str = "legacy") -> None:
        self.put(device_id, kind="start", token=token, environment="production", home=home)

    def put_update(self, entity_id: str, device_id: str = PHONE, token: str = UPDATE_TOKEN) -> None:
        self.put(device_id, kind="update", entity_id=entity_id, activity_id="act-1", token=token)

    def switch(self, entity_id: str, on: bool = True, user: str | None = "u1", device_id: str = PHONE) -> list[str]:
        result = asyncio.run(self.live.async_set(device_id, user, entity_id, on))
        self.hooks.drain()
        return result

    def action(self, entity_id: str, action: str, user: str | None = "u1") -> None:
        asyncio.run(self.live.async_action(PHONE, user, {"entity_id": entity_id, "action": action}, "ctx"))
        self.hooks.drain()

    def start_timer(self, entity_id: str, minutes: int, end: str, user: str | None = "u1") -> None:
        asyncio.run(self.timers.async_start(entity_id, minutes, end, user))
        self.hooks.drain()

    def refused(self, call, code: str) -> None:
        with pytest.raises(self.mod.LiveError) as err:
            call()
        assert err.value.code == code, err.value.message

    def events(self) -> list[tuple[str, str]]:
        return [(device_id, live["event"]) for device_id, _t, _e, _r, _p, live in self.hooks.sent]

    def last(self) -> dict[str, Any]:
        return self.hooks.sent[-1][5]

    def stored(self) -> dict[str, Any]:
        return FakeStore.files.get(KEY) or {}


@pytest.fixture
def env():
    with loaded_modules() as (timed, mod):
        yield Env(timed, mod)


def _light(env: Env, entity_id: str = "light.office", state: str = "on") -> None:
    env.timer_hooks.states[entity_id] = state
    env.hooks.states[entity_id] = env.mod.StateView(state, {"friendly_name": "Office Lamps"}, NOW)


# ── tokens ───────────────────────────────────────────────────────────


def test_a_start_token_is_kept_and_cleared(env):
    env.put_start()
    start = env.stored()["devices"][PHONE]["start"]
    assert start["token"] == START_TOKEN and start["home"] == "legacy" and start["environment"] == "production"
    env.put(kind="start", token=None)
    assert PHONE not in env.stored()["devices"]


def test_an_update_token_is_kept_and_cleared(env):
    env.put_update("light.office")
    assert env.stored()["devices"][PHONE]["updates"]["light.office"]["activity_id"] == "act-1"
    env.put(kind="update", entity_id="light.office", token=None)
    assert PHONE not in env.stored()["devices"]


@pytest.mark.parametrize(
    "payload",
    [
        {"kind": "start", "token": "not hex", "home": "legacy"},
        {"kind": "start", "token": START_TOKEN},
        {"kind": "start", "token": START_TOKEN, "home": "legacy", "environment": "sandbox"},
        {"kind": "update", "token": UPDATE_TOKEN, "activity_id": "a"},
        {"kind": "update", "entity_id": "light.office", "token": UPDATE_TOKEN},
        {"kind": "other", "token": None},
    ],
)
def test_a_bad_token_put_is_refused(env, payload):
    env.refused(lambda: asyncio.run(env.live.async_token_put(PHONE, payload)), "invalid")


# ── the Lock Screen switch ───────────────────────────────────────────


def test_live_set_reads_each_kind(env):
    view = env.mod.StateView
    env.hooks.states["cover.garage"] = view("closed", {"device_class": "garage"}, NOW)
    env.hooks.states["vacuum.downstairs"] = view("docked", {}, NOW)
    env.hooks.states["climate.upstairs"] = view("heat", {}, NOW)
    env.hooks.states["sensor.laundry_status"] = view("off", {"friendly_name": "Laundry"}, NOW)
    env.hooks.states["switch.plug"] = view("off", {}, NOW)
    env.hooks.descriptions["switch.plug"] = "switch.plug Plug Bosch Washing machine WAW28"
    for entity_id in ("cover.garage", "vacuum.downstairs", "climate.upstairs", "sensor.laundry_status", "switch.plug"):
        env.switch(entity_id)
    assert env.live.switched_on(PHONE, "u1") == [
        "climate.upstairs",
        "cover.garage",
        "sensor.laundry_status",
        "switch.plug",
        "vacuum.downstairs",
    ]
    listed = env.live.list_for(PHONE, "u1", ["cover.garage", "switch.plug", "climate.upstairs", "light.nope"])
    assert listed["kinds"] == {"cover.garage": "garage", "switch.plug": "washer", "climate.upstairs": "heat"}
    assert env.stored()["switches"]["u1"] == listed["on"]


def test_live_set_refuses_a_thing_of_no_kind(env):
    env.hooks.states["light.office"] = env.mod.StateView("on", {}, NOW)
    env.hooks.states["cover.blinds"] = env.mod.StateView("open", {"device_class": "blind"}, NOW)
    env.refused(lambda: asyncio.run(env.live.async_set(PHONE, "u1", "light.office", True)), "not_live")
    env.refused(lambda: asyncio.run(env.live.async_set(PHONE, "u1", "cover.blinds", True)), "not_live")
    env.refused(lambda: asyncio.run(env.live.async_set(PHONE, "u1", "sensor.gone", True)), "not_found")
    # Off always works.
    assert env.switch("light.office", on=False) == []


def test_a_switch_is_per_person(env):
    env.hooks.states["vacuum.downstairs"] = env.mod.StateView("docked", {}, NOW)
    env.switch("vacuum.downstairs", user="u1")
    assert env.live.switched_on(OTHER_PHONE, "u2") == []
    assert env.live.switched_on("another-phone-of-u1", "u1") == ["vacuum.downstairs"]
    # A device bound to no user keeps its own.
    env.switch("vacuum.downstairs", user=None, device_id="old-phone")
    assert env.stored()["switches"]["device:old-phone"] == ["vacuum.downstairs"]


# ── timers and boosts ────────────────────────────────────────────────


def test_a_timer_starts_on_the_starters_iphone_only(env):
    _light(env)
    env.put_start(PHONE)
    env.put_start(OTHER_PHONE, OTHER_START_TOKEN, home="home-2")
    env.start_timer("light.office", 30, "off", user="u1")
    # The start waits a moment for the iPhone that started it.
    assert env.hooks.sent == []
    env.clock.run_due(NOW + env.mod.START_GRACE_S)
    assert env.events() == [(PHONE, "start")]
    _device_id, token, environment, relay, priority, live = env.hooks.sent[0]
    assert token == START_TOKEN and environment == "production" and relay is None and priority == 10
    ends_at = int(NOW + 1800)
    assert live["attributes_type"] == "RunningActivityAttributes"
    assert live["attributes"] == {
        "home": "legacy",
        "entity_id": "light.office",
        "kind": "timer",
        "name": "Office Lamps",
        "domain": "light",
        "device_class": None,
    }
    assert live["content_state"] == {"state": "running", "started_at": int(NOW), "ends_at": ends_at, "end": "off"}
    assert live["alert"] == {"title": "Office Lamps", "body": "Off in 30 min"}
    assert live["stale_date"] == ends_at + 60
    assert live["dismissal_date"] is None
    # The relay token the send used is kept for the next one.
    assert env.stored()["devices"][PHONE]["start"]["relay_token"] == f"rt-{START_TOKEN[:4]}"


def test_an_iphone_holding_an_update_token_gets_an_update_never_a_second_start(env):
    _light(env)
    env.put_start(PHONE)
    env.start_timer("light.office", 30, "off")
    # The iPhone that started it asked for its own activity at once.
    env.put_update("light.office")
    assert env.events() == [(PHONE, "update")]
    env.clock.run_due(NOW + env.mod.START_GRACE_S + 1)
    assert env.events() == [(PHONE, "update")]
    assert env.hooks.sent[0][1] == UPDATE_TOKEN
    # A change of the time left is an update at priority 5.
    asyncio.run(env.timers.async_change("light.office", "u1", minutes=45))
    env.hooks.drain()
    assert env.events()[-1] == (PHONE, "update")
    assert env.hooks.sent[-1][4] == 5
    assert env.last()["content_state"]["ends_at"] == int(env.clock.t + 45 * 60)


def test_a_timer_ends_with_its_reason(env):
    _light(env)
    env.put_start(PHONE)
    env.start_timer("light.office", 30, "off")
    env.put_update("light.office")
    env.clock.run_due(NOW + 1800)
    assert env.events()[-1] == (PHONE, "end")
    live = env.last()
    assert live["content_state"]["state"] == "done" and live["content_state"]["reason"] == "time_up"
    assert live["dismissal_date"] == int(NOW + 1800 + 300)
    assert env.hooks.sent[-1][4] == 10
    # Nothing more goes for it.
    count = len(env.hooks.sent)
    env.clock.run_due(NOW + 1800 + 400)
    assert len(env.hooks.sent) == count
    assert "light.office" not in env.stored()["runs"]


def test_a_cancelled_timer_ends_cancelled(env):
    _light(env)
    env.put_start(PHONE)
    env.start_timer("light.office", 30, "off")
    env.put_update("light.office")
    asyncio.run(env.timers.async_change("light.office", "u1", end="cancel"))
    env.hooks.drain()
    assert env.last()["event"] == "end"
    assert env.last()["content_state"]["reason"] == "cancelled"


def _pause(env: Env, user: str | None = "u1") -> int:
    """Pause the porch automation for an hour; returns when it ends."""
    env.timer_hooks.states["automation.porch"] = "on"
    env.hooks.states["automation.porch"] = env.mod.StateView("on", {"friendly_name": "Porch lights"}, NOW)
    asyncio.run(env.timers.async_start("automation.porch", 60, "on", user))
    env.hooks.drain()
    return int(NOW + 3600)


def test_a_pause_shows_for_whoever_paused_it(env):
    env.put_start(PHONE)
    env.put_start(OTHER_PHONE, OTHER_START_TOKEN)
    ends_at = _pause(env)
    env.clock.run_due(NOW + env.mod.START_GRACE_S)
    assert env.events() == [(PHONE, "start")]
    live = env.last()
    assert live["attributes"]["kind"] == "pause" and live["attributes"]["domain"] == "automation"
    assert live["content_state"] == {"state": "running", "started_at": int(NOW), "ends_at": ends_at, "end": "on"}
    assert live["alert"]["body"] == f"Paused until {env.hooks.clock_words(ends_at)}"
    assert live["alert"]["body"].endswith(("AM", "PM"))


def test_a_pause_that_runs_out_is_time_up(env):
    env.put_start(PHONE)
    ends_at = _pause(env)
    env.put_update("automation.porch")
    env.clock.run_due(ends_at)
    assert env.last()["event"] == "end"
    assert env.last()["content_state"]["reason"] == "time_up"
    assert env.last()["dismissal_date"] == ends_at + 60


def test_a_pause_turned_back_on_by_hand_is_cancelled(env):
    env.put_start(PHONE)
    _pause(env)
    env.put_update("automation.porch")
    env.timer_hooks.states["automation.porch"] = "on"
    asyncio.run(env.timers.async_note_state("automation.porch", "on"))
    env.hooks.drain()
    assert env.last()["content_state"]["reason"] == "cancelled"


def test_resume_ends_a_pause_now(env):
    env.put_start(PHONE)
    _pause(env)
    env.put_update("automation.porch")
    env.action("automation.porch", "resume")
    assert env.timers.get("automation.porch") is None
    assert env.timer_hooks.calls[-1] == ("automation.porch", "turn_on", "u1")
    assert env.last()["content_state"]["reason"] == "cancelled"
    for action in ("plus15", "end", "pause", "disarm"):
        env.refused(lambda action=action: env.action("automation.porch", action), "invalid")


def test_a_run_at_a_time_of_day_has_no_card(env):
    """It is a plan: "Off in" and fifteen more minutes would say nothing."""
    env.put_start(PHONE)
    timers = env.timers
    env.timer_hooks.opens = lambda _entity: False
    env.timer_hooks.states["script.coffee"] = "off"
    asyncio.run(timers.async_start("script.coffee", None, "run", "u1", until=NOW + 7200))
    env.hooks.drain()
    env.clock.run_due(NOW + env.mod.START_GRACE_S)
    assert "script.coffee" in timers.snapshot() and env.events() == []


def test_a_timer_of_no_user_starts_nowhere(env):
    _light(env)
    env.put_start(PHONE)
    env.start_timer("light.office", 30, "off", user=None)
    env.clock.run_due(NOW + 10)
    assert env.hooks.sent == []


def test_plus15_and_end_act_on_the_timer(env):
    _light(env)
    env.start_timer("light.office", 30, "off")
    env.action("light.office", "plus15")
    assert env.timers.get("light.office").ends_at == NOW + 45 * 60
    env.action("light.office", "end")
    assert env.timers.get("light.office") is None
    assert env.timer_hooks.calls[-1] == ("light.office", "turn_off", "u1")


# ── garage door ──────────────────────────────────────────────────────


def _garage(env: Env) -> None:
    env.hooks.states["cover.garage"] = env.mod.StateView(
        "closed", {"device_class": "garage", "friendly_name": "Garage Door"}, NOW - 3600
    )
    env.put_start(PHONE)
    env.switch("cover.garage")


def test_a_garage_door_shows_after_five_minutes_open(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    assert env.hooks.sent == []
    env.clock.run_due(NOW + 299)
    assert env.hooks.sent == []
    env.clock.run_due(NOW + 300)
    assert env.events() == [(PHONE, "start")]
    live = env.last()
    assert live["content_state"] == {"state": "running", "opened_at": int(NOW)}
    assert live["alert"]["body"] == "Open for 5 min"
    assert live["attributes"]["device_class"] == "garage"
    assert live["stale_date"] is None


def test_a_garage_door_closed_within_five_minutes_shows_nothing(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 120)
    env.hooks.set_state("cover.garage", "closed")
    env.clock.run_due(NOW + 600)
    assert env.hooks.sent == []


def test_a_garage_door_closing_then_closed(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    env.put_update("cover.garage")
    # The token arrived for the activity the start made: nothing changed.
    assert env.events() == [(PHONE, "start")]
    env.hooks.set_state("cover.garage", "closing")
    assert env.last()["content_state"]["state"] == "closing"
    assert env.hooks.sent[-1][4] == 10
    env.hooks.set_state("cover.garage", "closed")
    assert env.last()["event"] == "end"
    assert env.last()["content_state"]["reason"] == "closed"


def test_close_calls_the_cover(env):
    _garage(env)
    env.action("cover.garage", "close")
    assert env.hooks.calls == [("cover", "close_cover", {"entity_id": "cover.garage"}, "ctx")]


def test_a_button_that_does_not_fit_is_refused(env):
    _garage(env)
    env.refused(lambda: env.action("cover.garage", "dock"), "invalid")
    env.refused(lambda: env.action("cover.garage", "fly"), "invalid")


def test_only_the_people_who_switched_it_on_get_it(env):
    _garage(env)
    env.put_start(OTHER_PHONE, OTHER_START_TOKEN)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    assert env.events() == [(PHONE, "start")]


# ── heating ──────────────────────────────────────────────────────────


def _climate(env: Env, current: float, target: float = 70, action: str = "heating", state: str = "heat") -> None:
    env.hooks.set_state(
        "climate.upstairs",
        state,
        {"friendly_name": "Upstairs", "hvac_action": action, "current_temperature": current, "temperature": target},
    )


def test_heating_reaches_its_set_point(env):
    env.hooks.states["climate.upstairs"] = env.mod.StateView("heat", {"hvac_action": "idle"}, NOW)
    env.put_start(PHONE)
    env.switch("climate.upstairs")
    # Under 1 degree away: no card.
    _climate(env, 69.5)
    assert env.hooks.sent == []
    _climate(env, 66)
    assert env.events() == [(PHONE, "start")]
    assert env.last()["content_state"] == {
        "state": "running",
        "started_at": int(NOW),
        "current": 66.0,
        "target": 70.0,
        "from": 66.0,
        "action": "heating",
        "unit": "°F",
    }
    assert env.last()["alert"]["body"] == "Heating to 70°"
    env.put_update("climate.upstairs")
    sent = len(env.hooks.sent)
    # A reading goes at most once a minute.
    env.clock.t = NOW + 10
    _climate(env, 67)
    assert len(env.hooks.sent) == sent
    env.clock.run_due(NOW + 61)
    assert env.last()["event"] == "update"
    assert env.last()["content_state"]["current"] == 67.0
    assert env.hooks.sent[-1][4] == 5
    _climate(env, 69.6)
    assert env.last()["event"] == "end"
    assert env.last()["content_state"]["reason"] == "reached"


def test_heating_turned_off_is_stopped(env):
    env.hooks.states["climate.upstairs"] = env.mod.StateView("heat", {"hvac_action": "idle"}, NOW)
    env.put_start(PHONE)
    env.switch("climate.upstairs")
    _climate(env, 66)
    env.put_update("climate.upstairs")
    _climate(env, 66, action="off", state="off")
    assert env.last()["content_state"]["reason"] == "stopped"


def test_stop_turns_the_heating_off(env):
    env.hooks.states["climate.upstairs"] = env.mod.StateView("heat", {"hvac_action": "idle"}, NOW)
    env.switch("climate.upstairs")
    env.action("climate.upstairs", "stop")
    assert env.hooks.calls == [("climate", "set_hvac_mode", {"entity_id": "climate.upstairs", "hvac_mode": "off"}, "ctx")]


# ── vacuum ───────────────────────────────────────────────────────────


def test_a_vacuum_cleans_and_docks(env):
    env.hooks.states["vacuum.downstairs"] = env.mod.StateView("docked", {"battery_level": 100}, NOW)
    env.put_start(PHONE)
    env.switch("vacuum.downstairs")
    env.hooks.set_state("vacuum.downstairs", "cleaning", {"battery_level": 90, "current_room": "Kitchen"})
    assert env.last()["content_state"] == {"state": "running", "started_at": int(NOW), "battery": 90, "phase": "Kitchen"}
    env.put_update("vacuum.downstairs")
    env.hooks.set_state("vacuum.downstairs", "returning", {"battery_level": 60})
    assert env.last()["content_state"]["state"] == "returning"
    env.hooks.set_state("vacuum.downstairs", "docked")
    assert env.last()["event"] == "end" and env.last()["content_state"]["reason"] == "docked"
    env.action("vacuum.downstairs", "dismiss")
    assert env.last()["dismissal_date"] == int(env.clock.t)


# ── washer ───────────────────────────────────────────────────────────


def _washer(env: Env) -> None:
    mod = env.mod
    env.hooks.part_lists["sensor.washer_state"] = [
        mod.Part("sensor.washer_remaining_time", mod.words_of("washer_remaining_time"), "duration", "min"),
        mod.Part("sensor.washer_job_state", mod.words_of("washer_job_state"), "enum"),
        mod.Part("button.washer_pause", mod.words_of("washer_pause"), None),
    ]
    env.hooks.states["sensor.washer_state"] = mod.StateView("stop", {"friendly_name": "Washer"}, NOW)
    env.hooks.states["sensor.washer_remaining_time"] = mod.StateView("0", {}, NOW)
    env.hooks.states["sensor.washer_job_state"] = mod.StateView("none", {}, NOW)
    env.put_start(PHONE)
    env.switch("sensor.washer_state")


def test_washer_parts_are_read_by_the_table(env):
    mod = env.mod
    parts = [
        mod.Part("sensor.dryer_completion_time", mod.words_of("dryer_completion_time"), "timestamp"),
        mod.Part("sensor.dryer_remaining", mod.words_of("dryer_remaining"), None, "min"),
        mod.Part("sensor.dryer_program_phase", mod.words_of("dryer_program_phase"), "enum"),
        mod.Part("select.dryer_command", mod.words_of("dryer_command"), None, None, ("Start", "Pause", "Stop")),
    ]
    found = mod.washer_parts(parts)
    assert found["finish"][0].entity_id == "sensor.dryer_completion_time"
    assert found["remaining"][0].entity_id == "sensor.dryer_remaining"
    assert found["phase"][0].entity_id == "sensor.dryer_program_phase"
    assert found["pause"] == (parts[3], "Pause")
    assert found["resume"] == (parts[3], "Start")


def test_a_washer_runs_and_finishes(env):
    _washer(env)
    assert env.hooks.sent == []
    env.hooks.states["sensor.washer_remaining_time"] = env.mod.StateView("40", {}, NOW)
    env.hooks.set_state("sensor.washer_job_state", "Rinse")
    env.hooks.set_state("sensor.washer_state", "run")
    assert env.events()[-1] == (PHONE, "start")
    content = env.last()["content_state"]
    assert content["state"] == "running" and content["phase"] == "Rinse" and content["can_pause"] is True
    assert content["ends_at"] == int(NOW + 2400)
    assert env.last()["alert"]["body"] == "Done in 40 min"
    env.put_update("sensor.washer_state")
    sent = len(env.hooks.sent)
    # A time left that moves with the clock is no change.
    env.clock.t = NOW + 60
    env.hooks.set_state("sensor.washer_remaining_time", "39")
    assert len(env.hooks.sent) == sent
    env.hooks.set_state("sensor.washer_state", "finished")
    assert env.last()["event"] == "end"
    assert env.last()["content_state"]["reason"] == "finished"
    assert env.last()["dismissal_date"] == int(env.clock.t + 1800)
    # Got it: ended at once everywhere.
    env.action("sensor.washer_state", "dismiss")
    assert env.last()["event"] == "end" and env.last()["dismissal_date"] == int(env.clock.t)
    assert "sensor.washer_state" not in env.stored()["runs"]


def test_pause_presses_the_washers_button(env):
    _washer(env)
    env.action("sensor.washer_state", "pause")
    assert env.hooks.calls == [("button", "press", {"entity_id": "button.washer_pause"}, "ctx")]
    env.refused(lambda: env.action("sensor.washer_state", "resume"), "invalid")


def test_only_a_done_card_is_dismissed(env):
    _washer(env)
    env.hooks.states["sensor.washer_remaining_time"] = env.mod.StateView("40", {}, NOW)
    env.hooks.set_state("sensor.washer_state", "run")
    env.refused(lambda: env.action("sensor.washer_state", "dismiss"), "invalid")


# ── priorities, dead tokens, switch off, restart ─────────────────────


def test_priority_is_10_for_a_start_an_end_and_a_new_state(env):
    p = env.mod.push_priority
    running = {"state": "running", "current": 66}
    assert p("start", None, running) == 10
    assert p("end", running, {"state": "done"}) == 10
    assert p("update", None, running) == 10
    assert p("update", running, {"state": "closing"}) == 10
    assert p("update", running, {"state": "running", "current": 67}) == 5


def test_a_dead_start_token_is_dropped(env):
    _light(env)
    env.put_start(PHONE)
    env.hooks.results[START_TOKEN] = env.mod.SendResult(False, "Unregistered", "rt", True)
    env.start_timer("light.office", 30, "off")
    env.clock.run_due(NOW + 10)
    assert env.events() == [(PHONE, "start")]
    assert PHONE not in env.stored().get("devices", {}) or env.stored()["devices"][PHONE]["start"] is None


def test_a_dead_update_token_is_dropped_and_never_started_again(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    env.put_update("cover.garage")
    env.hooks.results[UPDATE_TOKEN] = env.mod.SendResult(False, "ExpiredToken", "rt", True)
    env.hooks.set_state("cover.garage", "closing")
    assert "cover.garage" not in env.stored()["devices"][PHONE]["updates"]
    count = len(env.hooks.sent)
    env.hooks.set_state("cover.garage", "open")
    assert len(env.hooks.sent) == count


def test_a_token_taken_back_never_starts_again_in_the_same_run(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    env.put_update("cover.garage")
    env.put(kind="update", entity_id="cover.garage", token=None)
    count = len(env.hooks.sent)
    env.hooks.set_state("cover.garage", "closing")
    assert len(env.hooks.sent) == count


def test_switching_off_ends_the_card_now(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    env.put_update("cover.garage")
    env.switch("cover.garage", on=False)
    assert env.last()["event"] == "end"
    assert env.last()["dismissal_date"] == int(env.clock.t)
    assert "cover.garage" not in env.stored()["runs"]


def test_a_removed_device_takes_its_tokens(env):
    env.put_start(PHONE)
    env.live.drop_device(PHONE)
    assert PHONE not in env.stored().get("devices", {})


def test_a_restart_keeps_tokens_switches_and_runs(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    env.put_update("cover.garage")
    asyncio.run(env.live.async_shutdown())
    env.live = env.new_live()
    assert env.live.switched_on(PHONE, "u1") == ["cover.garage"]
    assert env.live.run_of("cover.garage")["content"]["state"] == "running"
    count = len(env.hooks.sent)
    env.hooks.set_state("cover.garage", "closed")
    assert len(env.hooks.sent) == count + 1
    assert env.last()["content_state"]["reason"] == "closed"


# ── timer helpers ────────────────────────────────────────────────────


def _iso(when: float) -> str:
    return datetime.fromtimestamp(when, tz=UTC).isoformat()


def _countdown(env: Env, state: str = "idle", **attrs: Any) -> None:
    env.hooks.set_state("timer.tea", state, {"friendly_name": "Tea", "duration": "0:25:00", **attrs})


def _switched_countdown(env: Env) -> None:
    env.hooks.states["timer.tea"] = env.mod.StateView(
        "idle", {"friendly_name": "Tea", "duration": "0:25:00", "remaining": "0:25:00"}, NOW
    )
    env.put_start(PHONE)
    env.switch("timer.tea")


def _run_countdown(env: Env) -> int:
    """Start the timer now; returns when it ends."""
    ends_at = int(env.clock.t + 1500)
    _countdown(env, "active", remaining="0:25:00", finishes_at=_iso(ends_at))
    return ends_at


def test_a_timer_helper_is_a_countdown(env):
    env.hooks.states["timer.tea"] = env.mod.StateView("idle", {"duration": "0:25:00"}, NOW)
    assert env.switch("timer.tea") == ["timer.tea"]
    assert env.live.list_for(PHONE, "u1", ["timer.tea"])["kinds"] == {"timer.tea": "countdown"}


def test_parse_duration_reads_home_assistants_spellings(env):
    parse = env.mod.parse_duration
    assert parse("0:25:00", None) == 1500
    assert parse("1:02:03", None) == 3723
    assert parse("1 day, 0:00:10", None) == 86410
    assert parse("2 days, 1:00:00", None) == 2 * 86400 + 3600
    assert parse("soon", None) is None


def test_a_countdown_starts_when_it_runs(env):
    _switched_countdown(env)
    assert env.hooks.sent == []
    ends_at = _run_countdown(env)
    assert env.events() == [(PHONE, "start")]
    live = env.last()
    assert live["attributes"]["kind"] == "countdown" and live["attributes"]["domain"] == "timer"
    assert live["content_state"] == {
        "state": "running",
        "started_at": ends_at - 1500,
        "ends_at": ends_at,
        "can_pause": True,
    }
    assert live["alert"] == {"title": "Tea", "body": "Ends in 25 min"}
    assert live["stale_date"] == ends_at + 60
    # Only someone who switched it on gets it.
    assert all(device_id == PHONE for device_id, _event in env.events())


def test_a_countdown_running_when_switched_on_starts_at_once(env):
    ends_at = int(NOW + 600)
    env.hooks.states["timer.tea"] = env.mod.StateView(
        "active", {"friendly_name": "Tea", "duration": "0:25:00", "finishes_at": _iso(ends_at)}, NOW
    )
    env.put_start(PHONE)
    env.switch("timer.tea")
    assert env.events() == [(PHONE, "start")]
    assert env.last()["content_state"]["started_at"] == ends_at - 1500
    assert env.last()["alert"]["body"] == "Ends in 10 min"


def test_a_paused_countdown_does_not_start(env):
    _switched_countdown(env)
    _countdown(env, "paused", remaining="0:10:00")
    assert env.hooks.sent == []


def test_a_countdown_pauses_resumes_and_restarts_as_updates(env):
    _switched_countdown(env)
    _run_countdown(env)
    env.put_update("timer.tea")
    count = len(env.hooks.sent)
    # The same facts again send nothing: no readings by the minute.
    env.clock.t = NOW + 30
    env.hooks.set_state("timer.tea", "active", dict(env.hooks.states["timer.tea"].attributes))
    assert len(env.hooks.sent) == count
    # Paused with 15 minutes left.
    env.clock.t = NOW + 600
    _countdown(env, "paused", remaining="0:15:00")
    assert env.last()["event"] == "update"
    assert env.last()["content_state"] == {"state": "paused", "can_pause": True, "current": 900, "target": 1500}
    assert env.hooks.sent[-1][4] == 10
    assert env.last()["stale_date"] is None
    # Resumed: running again to the new end.
    env.clock.t = NOW + 900
    resumed = int(env.clock.t + 900)
    _countdown(env, "active", remaining="0:15:00", finishes_at=_iso(resumed))
    assert env.last()["event"] == "update"
    assert env.last()["content_state"]["ends_at"] == resumed
    assert env.last()["stale_date"] == resumed + 60
    # Restarted while running: one more update, never a second card.
    restarted = int(env.clock.t + 1500)
    _countdown(env, "active", remaining="0:25:00", finishes_at=_iso(restarted))
    assert env.last()["event"] == "update"
    assert env.last()["content_state"]["ends_at"] == restarted
    assert [event for _d, event in env.events()].count("start") == 1


def test_a_countdown_that_runs_out_is_finished(env):
    _switched_countdown(env)
    ends_at = _run_countdown(env)
    env.put_update("timer.tea")
    env.clock.t = ends_at
    _countdown(env, "idle", remaining="0:25:00")
    live = env.last()
    assert live["event"] == "end"
    assert live["content_state"]["state"] == "done" and live["content_state"]["reason"] == "finished"
    assert live["dismissal_date"] == ends_at + 300


def test_the_finished_event_counts_even_off_the_clock(env):
    _switched_countdown(env)
    ends_at = _run_countdown(env)
    env.put_update("timer.tea")
    # Home Assistant's clock and the attribute can disagree by a little.
    env.clock.t = ends_at + 30
    env.hooks.fire("timer.finished", {"entity_id": "timer.tea"})
    _countdown(env, "idle")
    assert env.last()["content_state"]["reason"] == "finished"


def test_a_countdown_stopped_early_is_cancelled(env):
    _switched_countdown(env)
    _run_countdown(env)
    env.put_update("timer.tea")
    env.clock.t = NOW + 300
    _countdown(env, "idle")
    assert env.last()["event"] == "end"
    assert env.last()["content_state"]["reason"] == "cancelled"


def test_a_paused_countdown_cancelled_is_cancelled(env):
    _switched_countdown(env)
    _run_countdown(env)
    env.put_update("timer.tea")
    _countdown(env, "paused", remaining="0:25:00")
    env.clock.t = NOW + 1500
    _countdown(env, "idle")
    assert env.last()["content_state"]["reason"] == "cancelled"


def test_a_countdowns_buttons_call_its_services(env):
    _switched_countdown(env)
    _run_countdown(env)
    env.action("timer.tea", "pause")
    env.action("timer.tea", "resume")
    env.action("timer.tea", "end")
    assert env.hooks.calls == [
        ("timer", "pause", {"entity_id": "timer.tea"}, "ctx"),
        ("timer", "start", {"entity_id": "timer.tea"}, "ctx"),
        ("timer", "cancel", {"entity_id": "timer.tea"}, "ctx"),
    ]
    for action in ("plus15", "close", "dock", "stop"):
        env.refused(lambda action=action: env.action("timer.tea", action), "invalid")


# ── alarm panels ─────────────────────────────────────────────────────


def _alarm(env: Env, **attrs: Any) -> None:
    env.hooks.states["alarm_control_panel.house"] = env.mod.StateView(
        "disarmed", {"friendly_name": "House", "code_format": None, **attrs}, NOW - 3600
    )
    env.put_start(PHONE)
    env.switch("alarm_control_panel.house")


def test_an_alarm_panel_is_an_alarm(env):
    _alarm(env)
    listed = env.live.list_for(PHONE, "u1", ["alarm_control_panel.house"])
    assert listed["kinds"] == {"alarm_control_panel.house": "alarm"}


def test_arming_counts_down_to_armed(env):
    _alarm(env)
    attrs = {"friendly_name": "House", "code_format": None, "arm_mode": "armed_away", "expiration": _iso(NOW + 30)}
    env.hooks.set_state("alarm_control_panel.house", "arming", attrs)
    assert env.events() == [(PHONE, "start")]
    assert env.last()["content_state"] == {
        "state": "running",
        "phase": "arming",
        "started_at": int(NOW),
        "ends_at": int(NOW + 30),
        "end": "armed_away",
        "can_disarm": True,
    }
    assert env.last()["alert"] == {"title": "House", "body": "Arming · 30 s"}
    env.put_update("alarm_control_panel.house")
    env.clock.t = NOW + 30
    env.hooks.set_state("alarm_control_panel.house", "armed_away")
    live = env.last()
    assert live["event"] == "end"
    assert live["content_state"]["reason"] == "armed" and live["content_state"]["end"] == "armed_away"
    assert live["dismissal_date"] == int(NOW + 30 + 60)


def test_an_entry_delay_then_triggered_stays_until_disarmed(env):
    _alarm(env)
    env.hooks.set_state("alarm_control_panel.house", "pending", {"friendly_name": "House", "delay": 20})
    assert env.last()["alert"]["body"] == "Disarm in 20 s"
    assert env.last()["content_state"]["ends_at"] == int(NOW + 20)
    env.put_update("alarm_control_panel.house")
    env.clock.t = NOW + 20
    env.hooks.set_state("alarm_control_panel.house", "triggered")
    live = env.last()
    assert live["event"] == "update" and live["content_state"]["phase"] == "triggered"
    assert "ends_at" not in live["content_state"]
    assert env.hooks.sent[-1][4] == 10
    count = len(env.hooks.sent)
    # Back to armed after the siren: the card stays.
    env.hooks.set_state("alarm_control_panel.house", "armed_away")
    assert len(env.hooks.sent) == count
    env.hooks.set_state("alarm_control_panel.house", "disarmed")
    assert env.last()["event"] == "end"
    assert env.last()["content_state"]["reason"] == "disarmed"


def test_a_triggered_alarm_starts_a_card(env):
    _alarm(env)
    env.hooks.set_state("alarm_control_panel.house", "triggered")
    assert env.last()["alert"]["body"] == "Alarm triggered"


def test_a_panel_that_needs_a_code_has_no_disarm(env):
    _alarm(env)
    env.hooks.set_state(
        "alarm_control_panel.house", "arming", {"code_format": "number", "code_arm_required": True}
    )
    assert env.last()["content_state"]["can_disarm"] is False
    assert "ends_at" not in env.last()["content_state"]
    assert env.last()["alert"]["body"] == "Arming"


def test_disarm_calls_the_panel(env):
    _alarm(env)
    env.action("alarm_control_panel.house", "disarm")
    assert env.hooks.calls == [("alarm_control_panel", "alarm_disarm", {"entity_id": "alarm_control_panel.house"}, "ctx")]
    for action in ("stop", "pause", "resume", "end"):
        env.refused(lambda action=action: env.action("alarm_control_panel.house", action), "invalid")


# ── EV charging ──────────────────────────────────────────────────────


def _car(env: Env, *, battery: str = "64", limit: str = "80", switch: bool = True) -> None:
    mod = env.mod
    parts = [
        mod.Part("sensor.tesla_battery_level", mod.words_of("tesla_battery_level"), "battery", "%"),
        mod.Part("number.tesla_charge_limit", mod.words_of("tesla_charge_limit"), None, "%"),
        mod.Part("sensor.tesla_time_to_full_charge", mod.words_of("tesla_time_to_full_charge"), "duration", "h"),
        mod.Part("switch.tesla_charge_port_heater", mod.words_of("tesla_charge_port_heater")),
    ]
    if switch:
        parts.append(mod.Part("switch.tesla_charge", mod.words_of("tesla_charge")))
    env.hooks.part_lists["binary_sensor.tesla_charging"] = parts
    env.hooks.states["sensor.tesla_battery_level"] = mod.StateView(battery, {}, NOW)
    env.hooks.states["number.tesla_charge_limit"] = mod.StateView(limit, {}, NOW)
    env.hooks.states["sensor.tesla_time_to_full_charge"] = mod.StateView("1.5", {}, NOW)
    env.hooks.states["binary_sensor.tesla_charging"] = mod.StateView(
        "off", {"friendly_name": "Model Y", "device_class": "battery_charging"}, NOW
    )
    env.put_start(PHONE)
    env.switch("binary_sensor.tesla_charging")


def test_charging_is_found_by_class_or_by_a_cars_charging_state(env):
    view = env.mod.StateView
    env.hooks.states["binary_sensor.phone_charging"] = view("on", {"device_class": "battery_charging"}, NOW)
    options = ["starting", "charging", "stopped", "complete", "disconnected"]
    env.hooks.states["sensor.my_car_charging"] = view("stopped", {"options": options}, NOW)
    env.hooks.descriptions["sensor.my_car_charging"] = "sensor.my_car_charging Charging Tessie Model Y"
    env.hooks.states["sensor.robot_mower_status"] = view("charging", {"options": ["mowing", "charging"]}, NOW)
    listed = env.live.list_for(
        PHONE, "u1", ["binary_sensor.phone_charging", "sensor.my_car_charging", "sensor.robot_mower_status"]
    )
    assert listed["kinds"] == {"binary_sensor.phone_charging": "charging", "sensor.my_car_charging": "charging"}


def test_charging_runs_with_its_battery_limit_and_time(env):
    _car(env)
    env.hooks.set_state("binary_sensor.tesla_charging", "on")
    assert env.events() == [(PHONE, "start")]
    assert env.last()["content_state"] == {
        "state": "running",
        "started_at": int(NOW),
        "unit": "%",
        "can_pause": True,
        "current": 64,
        "target": 80,
        "ends_at": int(NOW + 5400),
    }
    assert env.last()["alert"]["body"] == "Charging · 64%"
    env.put_update("binary_sensor.tesla_charging")
    count = len(env.hooks.sent)
    # The battery is a reading: at most once a minute.
    env.clock.t = NOW + 20
    env.hooks.set_state("sensor.tesla_battery_level", "65")
    assert len(env.hooks.sent) == count
    env.clock.run_due(NOW + 61)
    assert env.last()["content_state"]["current"] == 65
    assert env.hooks.sent[-1][4] == 5


def test_charging_to_the_limit_is_finished(env):
    _car(env)
    env.hooks.set_state("binary_sensor.tesla_charging", "on")
    env.put_update("binary_sensor.tesla_charging")
    env.hooks.states["sensor.tesla_battery_level"] = env.mod.StateView("79.5", {}, NOW)
    env.hooks.set_state("binary_sensor.tesla_charging", "off")
    live = env.last()
    assert live["event"] == "end" and live["content_state"]["reason"] == "finished"
    assert live["dismissal_date"] == int(env.clock.t + 1800)


def test_charging_that_stops_short_is_stopped(env):
    _car(env)
    env.hooks.set_state("binary_sensor.tesla_charging", "on")
    env.put_update("binary_sensor.tesla_charging")
    env.hooks.set_state("binary_sensor.tesla_charging", "off")
    assert env.last()["content_state"]["reason"] == "stopped"


def test_stop_turns_off_the_charge_switch(env):
    _car(env)
    env.action("binary_sensor.tesla_charging", "stop")
    assert env.hooks.calls == [("switch", "turn_off", {"entity_id": "switch.tesla_charge"}, "ctx")]
    for action in ("pause", "close", "disarm"):
        env.refused(lambda action=action: env.action("binary_sensor.tesla_charging", action), "invalid")


def test_a_charger_with_no_switch_has_no_stop(env):
    _car(env, switch=False)
    env.hooks.set_state("binary_sensor.tesla_charging", "on")
    assert env.last()["content_state"]["can_pause"] is False
    env.refused(lambda: env.action("binary_sensor.tesla_charging", "stop"), "invalid")


# ── 3D printers ──────────────────────────────────────────────────────


def _printer(env: Env) -> None:
    mod = env.mod
    names = (
        "p1s_print_progress", "p1s_remaining_time", "p1s_current_layer", "p1s_total_layer_count",
    )
    parts = [
        mod.Part("sensor.p1s_print_progress", mod.words_of(names[0]), None, "%"),
        mod.Part("sensor.p1s_remaining_time", mod.words_of(names[1]), "duration", "min"),
        mod.Part("sensor.p1s_current_layer", mod.words_of(names[2])),
        mod.Part("sensor.p1s_total_layer_count", mod.words_of(names[3])),
        mod.Part("button.p1s_pause_printing", mod.words_of("p1s_pause_printing")),
        mod.Part("button.p1s_resume_printing", mod.words_of("p1s_resume_printing")),
    ]
    env.hooks.part_lists["sensor.p1s_print_status"] = parts
    for entity_id, value in (
        ("sensor.p1s_print_progress", "41"),
        ("sensor.p1s_remaining_time", "30"),
        ("sensor.p1s_current_layer", "41"),
        ("sensor.p1s_total_layer_count", "220"),
    ):
        env.hooks.states[entity_id] = mod.StateView(value, {}, NOW)
    env.hooks.states["sensor.p1s_print_status"] = mod.StateView("idle", {"friendly_name": "P1S"}, NOW)
    env.put_start(PHONE)
    env.switch("sensor.p1s_print_status")


def test_a_printers_status_entity_is_printing(env):
    view = env.mod.StateView
    env.hooks.states["sensor.p1s_print_status"] = view("idle", {}, NOW)
    env.hooks.states["binary_sensor.octoprint_printing"] = view("off", {}, NOW)
    env.hooks.states["sensor.ender_current_state"] = view("Operational", {}, NOW)
    env.hooks.descriptions["sensor.ender_current_state"] = "sensor.ender_current_state Current State OctoPrint"
    env.hooks.states["sensor.boiler_current_state"] = view("heating", {}, NOW)
    asked = [
        "sensor.p1s_print_status",
        "binary_sensor.octoprint_printing",
        "sensor.ender_current_state",
        "sensor.boiler_current_state",
    ]
    assert env.live.list_for(PHONE, "u1", asked)["kinds"] == {
        "sensor.p1s_print_status": "printing",
        "binary_sensor.octoprint_printing": "printing",
        "sensor.ender_current_state": "printing",
    }


def test_printing_runs_pauses_and_finishes(env):
    _printer(env)
    env.hooks.set_state("sensor.p1s_print_status", "running")
    assert env.events() == [(PHONE, "start")]
    assert env.last()["content_state"] == {
        "state": "running",
        "unit": "%",
        "can_pause": True,
        "current": 41,
        "started_at": int(NOW),
        "ends_at": int(NOW + 1800),
        "phase": "Layer 41 of 220",
    }
    assert env.last()["alert"]["body"] == "Printing · 41%"
    env.put_update("sensor.p1s_print_status")
    count = len(env.hooks.sent)
    # Progress and layer are readings.
    env.clock.t = NOW + 10
    env.hooks.states["sensor.p1s_current_layer"] = env.mod.StateView("42", {}, NOW)
    env.hooks.set_state("sensor.p1s_print_progress", "42")
    assert len(env.hooks.sent) == count
    env.hooks.set_state("sensor.p1s_print_status", "pause")
    assert env.last()["content_state"]["state"] == "paused"
    assert "ends_at" not in env.last()["content_state"]
    assert env.hooks.sent[-1][4] == 10
    env.hooks.set_state("sensor.p1s_print_status", "finish")
    live = env.last()
    assert live["event"] == "end"
    assert live["content_state"]["reason"] == "finished" and live["content_state"]["current"] == 100
    assert live["dismissal_date"] == int(env.clock.t + 1800)


def test_a_failed_print_is_stopped(env):
    _printer(env)
    env.hooks.set_state("sensor.p1s_print_status", "running")
    env.put_update("sensor.p1s_print_status")
    env.hooks.set_state("sensor.p1s_print_status", "failed")
    assert env.last()["content_state"]["reason"] == "stopped"


def test_idle_after_a_full_print_is_finished(env):
    _printer(env)
    env.hooks.set_state("sensor.p1s_print_status", "running")
    env.put_update("sensor.p1s_print_status")
    env.hooks.states["sensor.p1s_print_progress"] = env.mod.StateView("100", {}, NOW)
    env.hooks.set_state("sensor.p1s_print_status", "idle")
    assert env.last()["content_state"]["reason"] == "finished"


def test_idle_before_the_end_is_stopped(env):
    _printer(env)
    env.hooks.set_state("sensor.p1s_print_status", "running")
    env.put_update("sensor.p1s_print_status")
    env.hooks.set_state("sensor.p1s_print_status", "idle")
    assert env.last()["content_state"]["reason"] == "stopped"


def test_a_printers_pause_and_resume_press_its_buttons(env):
    _printer(env)
    env.action("sensor.p1s_print_status", "pause")
    env.action("sensor.p1s_print_status", "resume")
    assert env.hooks.calls == [
        ("button", "press", {"entity_id": "button.p1s_pause_printing"}, "ctx"),
        ("button", "press", {"entity_id": "button.p1s_resume_printing"}, "ctx"),
    ]
    for action in ("stop", "end", "disarm"):
        env.refused(lambda action=action: env.action("sensor.p1s_print_status", action), "invalid")
