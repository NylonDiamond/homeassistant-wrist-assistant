"""Unit tests for the timers (``timed_actions.py``).

In-process with stubbed Home Assistant modules, the way
``test_home_map_store.py`` loads its store, and a ``FakeHooks`` in place of
Home Assistant's states, services, clock and scheduler.

Covered: the four rows of the Turn off | Turn on table (what is set now, what
at the end), a second start replacing the first, the ending (as the user who
started it, nothing when the entity is already there), a timer dropped when
its entity reaches its end state some other way, changing the time left,
ending now, cancelling, the refusals (domain, minutes, end, unknown entity,
rights, no timer), the snapshot the delta reply carries, the ends of
locks, covers, valves and vacuums and when they act now, At a time (``until``
and ``at``), a listener on every
change, the end of a siren and of a player (also one that goes softer first), a
button or a script at a time and never one that opens, and a restart that schedules each timer again from disk.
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
_PKG = "wa_timed_actions_test_pkg"
KEY = "wrist_assistant.timed_actions"
NOW = 1_800_000_000.0
# The state each service leaves a fake entity in.
SERVICE_STATES = {
    "turn_on": "on",
    "turn_off": "off",
    "lock": "locked",
    "unlock": "unlocked",
    "close_cover": "closed",
    "open_cover": "open",
    "close_valve": "closed",
    "open_valve": "open",
    "return_to_base": "docked",
    "start": "cleaning",
    "media_stop": "idle",
    "media_pause": "paused",
    "press": "2027-01-15T08:00:00+00:00",
}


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
        _load_into_pkg("light_fade")
        yield _load_into_pkg("timed_actions")
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


class FakeHooks:
    def __init__(self, mod) -> None:
        self.mod = mod
        self.t = NOW
        self.states: dict[str, str] = {}
        self.calls: list[tuple[str, str, str | None]] = []
        self.scheduled: dict[int, tuple[float, Any]] = {}
        self.events: list[dict[str, Any]] = []
        self.refused_users: set[str] = set()
        self.fail_calls = False
        self._next = 0
        self.attrs: dict[str, dict[str, Any]] = {}
        self.default_codes: dict[str, str] = {}
        # Boost calls: (entity_id, service, data, user_id).
        self.data_calls: list[tuple[str, str, dict[str, Any], str | None]] = []
        # The service names whose boost call fails.
        self.fail_services: set[str] = set()
        # What may open or unlock.
        self.opening: set[str] = set()
        # The switches that are an ad blocker.
        self.blockers: set[str] = {"switch.pi_hole"}
        # Whose calls Home Assistant refuses, an error after the call got
        # through, and what runs at each call.
        self.refused_callers: set[str] = set()
        self.late_error = False
        self.at_call: Any = None

    def is_ad_blocker(self, entity_id: str) -> bool:
        return entity_id in self.blockers

    def opens(self, entity_id: str) -> bool:
        return entity_id in self.opening

    def now(self) -> float:
        return self.t

    def next_morning(self) -> float:
        return self.t + 9 * 3600

    def state_of(self, entity_id: str) -> str | None:
        return self.states.get(entity_id)

    async def last_light(self, entity_id: str) -> dict[str, Any]:
        return {}

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        return user_id not in self.refused_users

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        if self.at_call is not None:
            self.at_call(service)
        if user_id in self.refused_callers:
            raise self.mod.TimedActionError("not_permitted", "this user may not control that entity")
        if self.fail_calls:
            raise self.mod.TimedActionError("failed", "device offline")
        self.calls.append((entity_id, service, user_id))
        if self.states.get(entity_id) != "unavailable":
            # Home Assistant passes over a thing that is away.
            self.states[entity_id] = SERVICE_STATES[service]
        if self.late_error:
            raise self.mod.TimedActionError("failed", "no answer in time")

    def attributes_of(self, entity_id: str) -> dict[str, Any]:
        return dict(self.attrs.get(entity_id, {}))

    def default_code_of(self, entity_id: str) -> str:
        return self.default_codes.get(entity_id, "")

    async def call_with(self, entity_id: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        if self.fail_calls or service in self.fail_services:
            raise self.mod.TimedActionError("failed", "device offline")
        self.data_calls.append((entity_id, service, dict(data), user_id))
        attrs = self.attrs.setdefault(entity_id, {})
        domain = entity_id.split(".", 1)[0]
        if service == "turn_off":
            self.states[entity_id] = "off"
        elif service == "turn_on":
            self.states[entity_id] = "on"
        elif service == "set_hvac_mode":
            self.states[entity_id] = data["hvac_mode"]
        elif service == "set_operation_mode":
            attrs["operation_mode"] = data["operation_mode"]
            self.states[entity_id] = data["operation_mode"]
        elif service == "set_away_mode":
            attrs["away_mode"] = "on" if data["away_mode"] else "off"
        else:
            for key, value in data.items():
                attrs[key] = value
            if domain == "fan":
                self.states[entity_id] = "on"
                if service == "set_percentage":
                    attrs["preset_mode"] = None

    def schedule(self, when: float, action):
        self._next += 1
        key = self._next
        self.scheduled[key] = (when, action)

        def cancel() -> None:
            self.scheduled.pop(key, None)

        return cancel

    def fire_event(self, data: dict[str, Any]) -> None:
        self.events.append(data)

    def run_due(self, until: float) -> None:
        """Move the clock to ``until`` and run every action due by then."""
        self.t = until
        for key, (when, action) in sorted(self.scheduled.items(), key=lambda kv: kv[1][0]):
            if when <= until and key in self.scheduled:
                del self.scheduled[key]
                asyncio.run(action())


class Env:
    def __init__(self, mod) -> None:
        self.mod = mod
        self.hooks = FakeHooks(mod)
        self.changes = 0
        self.timers = self.new_timers()

    def new_timers(self):
        timers = self.mod.TimedActions(object(), self.hooks)
        asyncio.run(timers.async_load())

        def note() -> None:
            self.changes += 1

        timers.async_add_listener(note)
        return timers

    def start(self, entity_id: str, minutes: Any, end: Any, user: str | None = "u1", **kw: Any) -> int:
        return asyncio.run(self.timers.async_start(entity_id, minutes, end, user, **kw))

    def change(self, entity_id: str, user: str | None = "u1", **kw: Any):
        return asyncio.run(self.timers.async_change(entity_id, user, **kw))

    def note(self, entity_id: str, state: str, before: str | None = None, **kw: Any) -> None:
        """The entity says ``state`` now."""
        self.hooks.states[entity_id] = state
        asyncio.run(self.timers.async_note_state(entity_id, state, before, **kw))

    def refused(self, call, code: str) -> None:
        with pytest.raises(self.mod.TimedActionError) as err:
            call()
        assert err.value.code == code, err.value.message


@pytest.fixture
def env():
    with loaded_module() as mod:
        yield Env(mod)


# ── the Turn off | Turn on table ─────────────────────────────────────


def test_turn_off_on_a_thing_that_is_on_changes_nothing_now(env):
    env.hooks.states["fan.ceiling"] = "on"
    ends_at = env.start("fan.ceiling", 30, "off")
    assert ends_at == int(NOW + 1800)
    assert env.hooks.calls == []
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == [("fan.ceiling", "turn_off", "u1")]
    assert env.hooks.events == [{"entity_id": "fan.ceiling", "end": "off", "reason": "time_up"}]
    assert env.timers.snapshot() == {}


def test_turn_off_on_a_thing_that_is_off_turns_it_on_now(env):
    env.hooks.states["light.porch"] = "off"
    env.start("light.porch", 15, "off")
    assert env.hooks.calls == [("light.porch", "turn_on", "u1")]
    env.hooks.run_due(NOW + 900)
    assert env.hooks.calls[-1] == ("light.porch", "turn_off", "u1")


def test_turn_on_on_a_thing_that_is_off_changes_nothing_now(env):
    env.hooks.states["light.porch"] = "off"
    env.start("light.porch", 30, "on")
    assert env.hooks.calls == []
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == [("light.porch", "turn_on", "u1")]


def test_turn_on_on_a_thing_that_is_on_turns_it_off_now(env):
    env.hooks.states["switch.heater"] = "on"
    env.start("switch.heater", 20, "on")
    assert env.hooks.calls == [("switch.heater", "turn_off", "u1")]
    env.hooks.run_due(NOW + 1200)
    assert env.hooks.calls[-1] == ("switch.heater", "turn_on", "u1")


# ── a pause of a switch (an ad blocker) ──────────────────────────────

ADS = "switch.pi_hole"


def _pause(env, minutes: int = 5) -> float:
    env.hooks.states[ADS] = "on"
    env.start(ADS, minutes, "on")
    assert env.hooks.calls == [(ADS, "turn_off", "u1")]
    return NOW + minutes * 60


def test_a_pause_is_off_now_and_on_again_after(env):
    end = _pause(env)
    asyncio.run(env.timers.async_note_state(ADS, "off", "on"))
    # Once more while it is paused: longer, and still a pause.
    env.start(ADS, 10, "on")
    env.hooks.run_due(end)
    assert len(env.hooks.calls) == 1
    env.hooks.run_due(NOW + 600)
    assert env.hooks.calls[1:] == [(ADS, "turn_on", "u1")]
    assert env.hooks.events == [{"entity_id": ADS, "end": "on", "reason": "time_up"}]
    assert env.timers.snapshot() == {} == env.hooks.scheduled and FakeStore.files[KEY]["timers"] == {}


def test_a_pause_survives_a_restart(env):
    end = _pause(env)
    env.timers.async_shutdown()
    env.hooks.scheduled.clear()
    env.timers = env.new_timers()
    env.hooks.run_due(end)
    assert env.hooks.calls[-1] == (ADS, "turn_on", "u1")


def test_a_pause_that_was_over_during_a_restart_waits_for_its_switch(env):
    end = _pause(env)
    env.timers.async_shutdown()
    env.hooks.scheduled.clear()
    env.hooks.t = end + 3000
    env.hooks.states[ADS] = "unavailable"
    env.timers = env.new_timers()
    # No ring that stands at nothing.
    assert env.timers.snapshot() == {} and env.timers.follows(ADS)
    env.hooks.run_due(end + 3001)
    assert len(env.hooks.calls) == 1 and ADS in FakeStore.files[KEY]["timers"]
    # Another restart loses nothing either.
    env.timers.async_shutdown()
    env.hooks.scheduled.clear()
    env.timers = env.new_timers()
    env.hooks.states[ADS] = "off"
    asyncio.run(env.timers.async_note_state(ADS, "off", "unavailable"))
    assert env.hooks.calls[-1] == (ADS, "turn_on", "u1") and env.hooks.scheduled == {}
    assert [event["reason"] for event in env.hooks.events] == ["time_up"]


def test_a_switch_that_is_away_or_fails_at_the_end_is_tried_until_it_is_on(env):
    end = _pause(env)
    env.hooks.fail_calls = True
    for wait in (0, 10, 60, 300, 300, 300):
        end += wait
        env.hooks.run_due(end)
    assert len(env.hooks.calls) == 1 and env.hooks.events == [] and env.timers.snapshot() == {}
    env.hooks.states[ADS] = "unavailable"
    env.hooks.fail_calls = False
    env.hooks.run_due(end + 300)
    assert len(env.hooks.calls) == 1
    env.hooks.states[ADS] = "off"
    env.hooks.run_due(end + 600)
    assert env.hooks.calls[-1] == (ADS, "turn_on", "u1") and env.hooks.scheduled == {}


def test_a_switch_that_never_comes_back_fails_after_a_day(env):
    end = _pause(env)
    env.hooks.states[ADS] = "unavailable"
    env.hooks.run_due(end)
    env.hooks.run_due(end + env.mod.LATE_S)
    assert [event["reason"] for event in env.hooks.events] == ["failed"]
    assert env.hooks.scheduled == {} and not env.timers.follows(ADS)


def test_a_switch_that_still_says_on_is_turned_on_all_the_same(env):
    end = _pause(env)
    # Its integration asks only every few minutes, so this is from before.
    env.hooks.states[ADS] = "on"
    env.hooks.run_due(end)
    assert env.hooks.calls[-1] == (ADS, "turn_on", "u1")


def test_a_pause_somebody_ended_stays_ended(env):
    end = _pause(env)
    env.note(ADS, "off", "on")
    env.note(ADS, "on", "off", by_hand=True)
    assert env.timers.snapshot() == {} and env.hooks.events[-1]["reason"] == "already_there"
    env.note(ADS, "off", "on", by_hand=True)
    env.hooks.run_due(end)
    assert len(env.hooks.calls) == 1


def test_one_old_reading_does_not_end_a_pause(env):
    end = _pause(env)
    env.note(ADS, "off", "on")
    # Its integration asked the blocker before it was off, and says so late.
    env.note(ADS, "on", "off")
    # Nothing counts down on a switch that says on.
    assert env.timers.snapshot() == {} and env.timers.follows(ADS) and env.hooks.events == []
    rev = env.timers.rev
    env.note(ADS, "off", "on")
    assert ADS in env.timers.snapshot() and env.timers.rev > rev
    env.hooks.run_due(end)
    assert env.hooks.calls[1:] == [(ADS, "turn_on", "u1")]
    assert [event["reason"] for event in env.hooks.events] == ["time_up"]


def test_a_pause_that_was_ended_at_the_blocker_itself_does_no_harm(env):
    end = _pause(env)
    env.note(ADS, "off", "on")
    # On its own web page, so Home Assistant only sees that it is on.
    env.note(ADS, "on", "off")
    env.hooks.run_due(end)
    assert env.hooks.calls[1:] == [(ADS, "turn_on", "u1")] and env.hooks.scheduled == {}
    # Off for good by hand after that is somebody's choice.
    end = _again(env)
    env.note(ADS, "on", "off")
    env.note(ADS, "off", "on", by_hand=True)
    assert not env.timers.follows(ADS)
    env.hooks.run_due(end)
    assert env.hooks.calls == [(ADS, "turn_off", "u1")] and env.hooks.states[ADS] == "off"


def _again(env) -> float:
    env.hooks.calls.clear()
    env.hooks.events.clear()
    now = env.hooks.t
    env.hooks.states[ADS] = "on"
    env.start(ADS, 5, "on")
    return now + 300


def test_a_pause_that_worked_and_reported_an_error_still_ends(env):
    env.hooks.states[ADS] = "on"
    env.hooks.late_error = True
    # It is off, so it is a pause.
    assert env.start(ADS, 5, "on") == int(NOW + 300)
    env.hooks.late_error = False
    assert ADS in env.timers.snapshot()
    env.hooks.run_due(NOW + 300)
    assert env.hooks.states[ADS] == "on" and [event["reason"] for event in env.hooks.events] == ["time_up"]


def test_a_pause_nobody_knows_the_end_of_is_kept_and_not_shown(env):
    env.hooks.states[ADS] = "on"
    env.hooks.fail_calls = True
    env.refused(lambda: env.start(ADS, 5, "on"), "failed")
    env.hooks.fail_calls = False
    # It says on, and that may be from before.
    assert env.timers.snapshot() == {} and FakeStore.files[KEY]["timers"][ADS]["paused"] is True
    # The next reading says that it did go off.
    env.note(ADS, "off", "on")
    assert ADS in env.timers.snapshot()
    env.hooks.run_due(NOW + 300)
    assert env.hooks.calls == [(ADS, "turn_on", "u1")] and len(env.hooks.events) == 1


def test_a_pause_that_never_was_ends_without_a_word(env):
    env.hooks.states[ADS] = "on"
    env.hooks.fail_calls = True
    env.refused(lambda: env.start(ADS, 5, "on"), "failed")
    env.hooks.fail_calls = False
    env.hooks.run_due(NOW + 300)
    assert env.hooks.events == [] and env.hooks.states[ADS] == "on" and not env.timers.follows(ADS)
    # And one that somebody turns off by hand instead is theirs.
    env.hooks.fail_calls = True
    env.refused(lambda: env.start(ADS, 5, "on"), "failed")
    env.hooks.fail_calls = False
    env.note(ADS, "off", "on", by_hand=True)
    assert not env.timers.follows(ADS) and env.hooks.scheduled == {} and env.hooks.events == []


def test_a_longer_pause_that_fails_keeps_the_one_that_runs(env):
    end = _pause(env)
    env.note(ADS, "off", "on")
    env.note(ADS, "on", "off")
    env.hooks.fail_calls = True
    env.refused(lambda: env.start(ADS, 30, "on"), "failed")
    env.hooks.fail_calls = False
    assert FakeStore.files[KEY]["timers"][ADS]["ends_at"] == end
    env.hooks.run_due(end)
    assert env.hooks.calls[-1] == (ADS, "turn_on", "u1") and env.hooks.scheduled == {}


def test_a_pause_is_on_disk_before_the_switch_goes_off(env):
    seen = []

    def at_call(service: str) -> None:
        seen.append((service, FakeStore.files.get(KEY, {}).get("timers", {}).get(ADS, {}).get("paused")))

    env.hooks.at_call = at_call
    _pause(env)
    assert seen == [("turn_off", True)]
    # Home Assistant stops in the middle of the call.
    FakeStore.files.clear()
    env.hooks.scheduled.clear()
    env.timers = env.new_timers()

    def stops(_service: str) -> None:
        raise SystemExit

    env.hooks.states[ADS], env.hooks.at_call = "on", stops
    with pytest.raises(SystemExit):
        env.start(ADS, 5, "on")
    # A request that only went away leaves a timer that ends.
    assert len(env.hooks.scheduled) == 1
    env.hooks.scheduled.clear()
    env.hooks.states[ADS], env.hooks.at_call = "off", None
    env.timers = env.new_timers()
    assert ADS in env.timers.snapshot()
    env.hooks.run_due(NOW + 300)
    assert env.hooks.states[ADS] == "on"


def test_a_pause_that_is_refused_leaves_nothing(env):
    env.hooks.states[ADS] = "on"
    env.hooks.refused_callers.add("u1")
    env.refused(lambda: env.start(ADS, 5, "on"), "not_permitted")
    assert not env.timers.follows(ADS) and env.hooks.scheduled == {} and FakeStore.files[KEY]["timers"] == {}


def test_a_pause_ends_also_when_who_paused_it_may_no_more(env):
    end = _pause(env)
    env.hooks.refused_callers.add("u1")
    env.hooks.run_due(end)
    assert env.hooks.calls[1:] == [(ADS, "turn_on", None)] and env.hooks.states[ADS] == "on"
    assert [event["reason"] for event in env.hooks.events] == ["time_up"] and env.hooks.scheduled == {}


def test_a_call_that_was_passed_over_is_sent_again(env):
    end = _pause(env)

    def goes(_service: str) -> None:
        env.hooks.states[ADS] = "unavailable"

    # It goes away as it is asked.
    env.hooks.at_call = goes
    env.hooks.run_due(end)
    assert env.hooks.events == [] and env.timers.follows(ADS)
    env.hooks.at_call = None
    env.note(ADS, "off", "unavailable")
    assert env.hooks.states[ADS] == "on" and [event["reason"] for event in env.hooks.events] == ["time_up"]


def test_a_switch_that_still_says_off_is_asked_a_few_times_more(env):
    end = _pause(env)
    said: list[str] = []

    def stays(service: str) -> None:
        said.append(service)

    env.hooks.at_call = stays
    call = env.hooks.call

    async def slow(entity_id: str, service: str, user_id: str | None) -> None:
        await call(entity_id, service, user_id)
        env.hooks.states[ADS] = "off"

    env.hooks.call = slow
    env.hooks.run_due(end)
    assert said == ["turn_on"] and env.hooks.events == []
    # It says on a moment later, and is not asked again.
    env.note(ADS, "on", "off")
    assert [event["reason"] for event in env.hooks.events] == ["time_up"] and env.hooks.scheduled == {}
    # One that never does is not asked for a day: the call went through.
    said.clear()
    end = _again(env)
    for wait in (0, 10, 60, 300, 300, 300):
        end += wait
        env.hooks.run_due(end)
    assert said == ["turn_off", *["turn_on"] * 4] and len(env.hooks.events) == 1 and env.hooks.scheduled == {}


def test_a_late_switch_that_somebody_turned_on_or_gave_up(env):
    end = _pause(env)
    env.hooks.states[ADS] = "unavailable"
    env.hooks.run_due(end)
    env.note(ADS, "on", "unavailable", by_hand=True)
    assert [event["reason"] for event in env.hooks.events] == ["time_up"] and len(env.hooks.calls) == 1
    # One that comes back and says on may say so from before: it is asked too.
    end = _again(env)
    env.hooks.states[ADS] = "unavailable"
    env.hooks.run_due(end)
    env.note(ADS, "on", "unavailable")
    assert env.hooks.calls[-1] == (ADS, "turn_on", "u1") and not env.timers.follows(ADS)
    end = _again(env)
    env.hooks.states[ADS] = "unavailable"
    env.hooks.run_due(end)
    env.change(ADS, end="cancel")
    assert env.hooks.scheduled == {} and not env.timers.follows(ADS)


HEATER = "switch.heater_plug"


def test_another_switch_that_is_away_at_its_end_does_not_come_on_hours_later(env):
    env.hooks.states[HEATER] = "on"
    env.start(HEATER, 20, "on")
    env.hooks.states[HEATER] = "unavailable"
    env.hooks.run_due(NOW + 1200)
    # Home Assistant passed the call over, and that was it.
    assert env.hooks.calls == [(HEATER, "turn_off", "u1"), (HEATER, "turn_on", "u1")]
    assert env.hooks.scheduled == {} and not env.timers.follows(HEATER)
    env.hooks.t = NOW + 20 * 3600
    env.note(HEATER, "off", "unavailable")
    assert len(env.hooks.calls) == 2 and env.hooks.states[HEATER] == "off"
    assert "paused" not in str(FakeStore.files[KEY])


def test_another_switch_that_fails_is_tried_three_times_more(env):
    env.hooks.states[HEATER] = "unavailable"
    # Also one that is away may get a timer.
    env.start(HEATER, 20, "on")
    env.hooks.states[HEATER], env.hooks.fail_calls = "off", True
    end = NOW + 1200
    for wait in (0, 10, 60, 300):
        assert env.hooks.events == []
        end += wait
        env.hooks.run_due(end)
    assert [event["reason"] for event in env.hooks.events] == ["failed"] and env.hooks.scheduled == {}
    # And one that says on has nothing left to do.
    env.hooks.fail_calls = False
    env.hooks.states[HEATER] = "off"
    env.start(HEATER, 20, "on")
    env.note(HEATER, "on", "off")
    assert env.hooks.events[-1]["reason"] == "already_there" and env.hooks.scheduled == {}


def test_resume_now(env):
    _pause(env)
    env.hooks.states[ADS] = "unavailable"
    env.refused(lambda: env.change(ADS, end="now"), "failed")
    env.hooks.states[ADS] = "off"
    assert env.change(ADS, end="now") is None
    assert env.hooks.calls[-1] == (ADS, "turn_on", "u1") and env.hooks.scheduled == {}
    assert env.hooks.events == [{"entity_id": ADS, "end": "on", "reason": "ended_now"}]


def test_a_switch_that_does_not_answer_cannot_be_paused(env):
    env.hooks.states[ADS] = "unavailable"
    env.refused(lambda: env.start(ADS, 5, "on"), "unavailable")
    assert env.hooks.calls == [] and env.timers.snapshot() == {}


# ── replacing, ending, dropping ──────────────────────────────────────


def test_a_second_start_replaces_the_first(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.start("fan.ceiling", 60, "off")
    assert len(env.hooks.scheduled) == 1
    assert env.timers.snapshot() == {"fan.ceiling": {"ends_at": int(NOW + 3600), "end": "off", "started_at": int(NOW)}}
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == []


def test_an_ending_on_a_thing_already_there_does_nothing(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    # Turned off by an automation that the listener never heard of.
    env.hooks.states["fan.ceiling"] = "off"
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == []
    assert env.hooks.events[-1]["reason"] == "already_there"


def test_reaching_the_end_state_by_hand_drops_the_timer(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    asyncio.run(env.timers.async_note_state("fan.ceiling", "on"))
    assert "fan.ceiling" in env.timers.snapshot()
    asyncio.run(env.timers.async_note_state("fan.ceiling", "off"))
    assert env.timers.snapshot() == {}
    assert env.hooks.scheduled == {}
    assert env.hooks.events == [{"entity_id": "fan.ceiling", "end": "off", "reason": "already_there"}]


def test_the_state_set_by_start_does_not_drop_the_new_timer(env):
    env.hooks.states["light.porch"] = "off"
    env.start("light.porch", 15, "off")
    asyncio.run(env.timers.async_note_state("light.porch", "on"))
    assert "light.porch" in env.timers.snapshot()


def test_a_valve_slow_to_open_keeps_its_timer(env):
    def says(state, before):
        asyncio.run(env.timers.async_note_state("valve.garden", state, before))
        return "valve.garden" in env.timers.snapshot()

    env.hooks.states["valve.garden"] = "closed"
    env.start("valve.garden", 15, "close")
    # Closed still, and closed again after it was away: it opens in a moment.
    assert says("closed", "closed")
    assert says("closed", "unavailable") and says("unavailable", "closed")
    assert says("opening", "closed") and says("open", "opening")
    # Closed by hand, however soon.
    assert not says("closed", "open")
    # A valve that takes minutes to open keeps it too.
    env.start("valve.garden", 15, "close")
    env.hooks.t = NOW + 300
    assert says("closed", "closed") and says("unavailable", "closed") and says("closed", "unavailable")
    # Once it was open, closed after it was away is news, unless it is young.
    assert says("open", "closed") and says("unavailable", "open")
    assert not says("closed", "unavailable")
    env.hooks.states["valve.garden"] = "open"
    env.start("valve.garden", 15, "close")
    env.hooks.t = NOW + 330
    assert says("unavailable", "open") and says("closed", "unavailable")


def test_a_lock_that_cannot_lock_by_itself_gets_no_timer(env):
    """Home Assistant refuses ``lock.lock`` with no code when the lock asks for
    one and has no default code that fits."""
    env.hooks.states["lock.front"] = "locked"
    env.hooks.attrs["lock.front"] = {"code_format": r"^\d{4}$"}
    env.refused(lambda: env.start("lock.front", 10, "lock"), "invalid")
    env.hooks.default_codes["lock.front"] = "12"
    env.refused(lambda: env.start("lock.front", 10, "lock"), "invalid")
    assert env.timers.snapshot() == {}
    env.hooks.default_codes["lock.front"] = "1234"
    env.start("lock.front", 10, "lock")
    assert "lock.front" in env.timers.snapshot()


def test_a_locked_door_keeps_its_timer_until_it_is_locked_again(env):
    def says(state, before):
        asyncio.run(env.timers.async_note_state("lock.front", state, before))
        return "lock.front" in env.timers.snapshot()

    env.hooks.states["lock.front"] = "locked"
    env.start("lock.front", 30, "lock")
    env.hooks.t = NOW + 300
    # Its battery, and a restart: no word of the door itself.
    assert says("locked", "locked")
    env.timers.get("lock.front").was_at = None
    assert says("locked", None) and says("locked", "locked")
    # The person goes out and leaves it unlocked.
    env.hooks.t = NOW + 900
    env.hooks.states["lock.front"] = "unlocked"
    assert says("unlocked", "locked")
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == [("lock.front", "lock", "u1")]
    # Locked by hand on the way: the timer is over.
    env.hooks.states["lock.front"] = "locked"
    env.start("lock.front", 30, "lock")
    assert says("unlocked", "locked") and not says("locked", "unlocked")


def test_change_sets_the_new_time_left(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.hooks.t = NOW + 600
    ends_at = env.change("fan.ceiling", minutes=33)
    assert ends_at == int(NOW + 600 + 33 * 60)
    assert env.timers.snapshot()["fan.ceiling"]["started_at"] == int(NOW + 600)
    assert len(env.hooks.scheduled) == 1
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == []
    env.hooks.run_due(ends_at)
    assert env.hooks.calls == [("fan.ceiling", "turn_off", "u1")]


def test_end_now_does_the_end_action_at_once(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    assert env.change("fan.ceiling", end="now") is None
    assert env.hooks.calls == [("fan.ceiling", "turn_off", "u1")]
    assert env.timers.snapshot() == {}
    assert env.hooks.scheduled == {}
    assert env.hooks.events[-1]["reason"] == "ended_now"


def test_cancel_drops_it_and_changes_nothing(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    assert env.change("fan.ceiling", end="cancel") is None
    assert env.hooks.calls == []
    assert env.hooks.states["fan.ceiling"] == "on"
    assert env.timers.snapshot() == {}
    assert env.hooks.events[-1]["reason"] == "cancelled"


def test_a_failed_ending_still_drops_the_timer(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 1800)
    assert env.timers.snapshot() == {}


def test_a_failed_ending_is_tried_again(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.events == []
    env.hooks.run_due(NOW + 1800 + 10)
    env.hooks.fail_calls = False
    env.hooks.run_due(NOW + 1800 + 10 + 60)
    assert env.hooks.states["fan.ceiling"] == "off"
    assert env.hooks.events[-1]["reason"] == "time_up"
    assert env.hooks.scheduled == {}


def test_an_ending_that_never_works_says_failed(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.hooks.fail_calls = True
    t = NOW + 1800
    env.hooks.run_due(t)
    for wait in env.mod.END_RETRY_DELAYS:
        t += wait
        env.hooks.run_due(t)
    assert env.hooks.states["fan.ceiling"] == "on"
    assert [e["reason"] for e in env.hooks.events] == ["failed"]
    assert env.hooks.scheduled == {}


def test_a_retry_stops_when_the_thing_got_there(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 1800)
    env.hooks.states["fan.ceiling"] = "off"
    env.hooks.run_due(NOW + 1800 + 10)
    assert env.hooks.events[-1]["reason"] == "time_up"
    assert env.hooks.scheduled == {}


def test_a_door_used_and_locked_again_stays_locked_when_the_unlock_failed(env):
    """The end failed, somebody unlocked by hand and locked again: the next
    try must not unlock the door."""
    env.hooks.states["lock.front"] = "locked"
    env.start("lock.front", 30, "unlock")
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 1800)
    env.hooks.fail_calls = False
    assert env.timers.follows("lock.front")
    for before, state in (("locked", "unlocked"), ("unlocked", "locked")):
        env.hooks.states["lock.front"] = state
        if env.timers.follows("lock.front"):
            asyncio.run(env.timers.async_note_state("lock.front", state, before))
    env.hooks.run_due(NOW + 1800 + 1000)
    assert env.hooks.states["lock.front"] == "locked"
    assert env.hooks.calls == []
    assert env.hooks.scheduled == {}
    assert not env.timers.follows("lock.front")


@pytest.mark.parametrize("then", ["used", "cancelled"])
def test_what_happens_while_the_unlock_runs_counts(env, then):
    """The unlock hangs, then fails. Meanwhile the door was unlocked and
    locked again, or the timer was cancelled: no next try may unlock it."""
    env.hooks.states["lock.front"] = "locked"
    env.start("lock.front", 30, "unlock")

    async def hangs(entity_id: str, service: str, user_id: str | None) -> None:
        assert env.timers.follows(entity_id)
        if then == "cancelled":
            assert await env.timers.async_change(entity_id, "u1", end="cancel") is None
        else:
            for before, state in (("locked", "unlocked"), ("unlocked", "locked")):
                env.hooks.states[entity_id] = state
                await env.timers.async_note_state(entity_id, state, before)
        raise env.mod.TimedActionError("failed", "no answer")

    call, env.hooks.call = env.hooks.call, hangs
    env.hooks.run_due(NOW + 1800)
    env.hooks.call = call
    assert env.hooks.scheduled == {}
    env.hooks.run_due(NOW + 1800 + 1000)
    assert env.hooks.states["lock.front"] == "locked"
    assert env.hooks.calls == []
    assert [event["reason"] for event in env.hooks.events] == ["cancelled" if then == "cancelled" else "time_up"]
    assert not env.timers.follows("lock.front")


def test_cancel_stops_the_next_try_of_an_end_that_failed(env):
    env.hooks.states["lock.front"] = "locked"
    env.start("lock.front", 30, "unlock")
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 1800)
    env.hooks.fail_calls = False
    assert asyncio.run(env.timers.async_change("lock.front", "u1", end="cancel")) is None
    env.hooks.run_due(NOW + 1800 + 1000)
    assert env.hooks.calls == []
    assert env.hooks.events[-1]["reason"] == "cancelled"


@pytest.mark.parametrize("error", [TimeoutError("no answer"), ValueError()])
def test_a_plain_error_of_an_integration_is_a_failed_end(env, monkeypatch, error):
    """A lock whose integration lets a TimeoutError out is tried again and
    said to have failed, as one that raises Home Assistant's own error."""
    core, exceptions = types.ModuleType("homeassistant.core"), types.ModuleType("homeassistant.exceptions")
    core.Context = lambda user_id=None: types.SimpleNamespace(id="c", user_id=user_id)
    exceptions.HomeAssistantError = type("HomeAssistantError", (Exception,), {})
    exceptions.Unauthorized = type("Unauthorized", (exceptions.HomeAssistantError,), {})
    monkeypatch.setitem(sys.modules, "homeassistant.core", core)
    monkeypatch.setitem(sys.modules, "homeassistant.exceptions", exceptions)

    async def async_call(*_args: Any, **_kwargs: Any) -> None:
        raise error

    hooks = env.mod.HassHooks(types.SimpleNamespace(services=types.SimpleNamespace(async_call=async_call)))
    with pytest.raises(env.mod.TimedActionError) as raised:
        asyncio.run(hooks.call_with("lock.front", "lock", {}, None))
    assert raised.value.code == "failed"
    assert raised.value.message


def test_a_new_timer_stops_the_retry(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 1800)
    env.hooks.fail_calls = False
    env.start("fan.ceiling", 15, "off")
    assert len(env.hooks.scheduled) == 1
    assert env.hooks.events == []


# ── refusals ─────────────────────────────────────────────────────────


@pytest.mark.parametrize("entity_id", ["lock.front", "climate.hall", "", None, "light"])
def test_only_the_four_domains(env, entity_id):
    env.refused(lambda: env.start(entity_id, 30, "off"), "invalid")


@pytest.mark.parametrize("minutes", [0, -5, 721, 1.5, True, "30", None, float("nan")])
def test_minutes_from_1_to_12_hours(env, minutes):
    env.hooks.states["fan.ceiling"] = "on"
    env.refused(lambda: env.start("fan.ceiling", minutes, "off"), "invalid")


def test_twelve_hours_is_the_most(env):
    env.hooks.states["fan.ceiling"] = "on"
    assert env.start("fan.ceiling", 720, "off") == int(NOW + 720 * 60)


@pytest.mark.parametrize("end", ["toggle", "", None, True])
def test_end_is_off_or_on(env, end):
    env.hooks.states["fan.ceiling"] = "on"
    env.refused(lambda: env.start("fan.ceiling", 30, end), "invalid")


def test_an_unknown_entity(env):
    env.refused(lambda: env.start("light.nowhere", 30, "off"), "not_found")


def test_a_user_without_rights(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.hooks.refused_users.add("guest")
    env.refused(lambda: env.start("fan.ceiling", 30, "off", user="guest"), "not_permitted")
    assert env.timers.snapshot() == {}
    env.start("fan.ceiling", 30, "off")
    env.refused(lambda: env.change("fan.ceiling", user="guest", end="cancel"), "not_permitted")


def test_a_failed_replace_keeps_the_old_timer(env):
    env.hooks.states["fan.ceiling"] = "on"
    ends = env.start("fan.ceiling", 30, "off")
    env.hooks.fail_calls = True
    # Ends on: the fan goes off now, and that call fails.
    env.refused(lambda: env.start("fan.ceiling", 10, "on"), "failed")
    assert env.timers.snapshot()["fan.ceiling"]["ends_at"] == ends
    assert env.timers.snapshot()["fan.ceiling"]["end"] == "off"
    assert len(env.hooks.scheduled) == 1


def test_a_failed_turn_on_starts_no_timer(env):
    env.hooks.states["light.porch"] = "off"
    env.hooks.fail_calls = True
    env.refused(lambda: env.start("light.porch", 30, "off"), "failed")
    assert env.timers.snapshot() == {}


def test_change_with_no_timer(env):
    env.refused(lambda: env.change("fan.ceiling", minutes=10), "no_timer")


def test_change_needs_minutes_or_a_known_end(env):
    env.hooks.states["fan.ceiling"] = "on"
    env.start("fan.ceiling", 30, "off")
    env.refused(lambda: env.change("fan.ceiling"), "invalid")
    env.refused(lambda: env.change("fan.ceiling", end="later"), "invalid")
    env.refused(lambda: env.change("fan.ceiling", minutes=0), "invalid")


# ── the snapshot, listeners, disk ────────────────────────────────────


def test_snapshot_and_listener(env):
    env.hooks.states.update({"fan.ceiling": "on", "light.porch": "off"})
    env.start("fan.ceiling", 30, "off")
    env.start("light.porch", 60, "on")
    assert env.timers.snapshot() == {
        "fan.ceiling": {"ends_at": int(NOW + 1800), "end": "off", "started_at": int(NOW)},
        "light.porch": {"ends_at": int(NOW + 3600), "end": "on", "started_at": int(NOW)},
    }
    assert env.changes == 2
    rev = env.timers.rev
    env.change("fan.ceiling", end="cancel")
    assert env.changes == 3 and env.timers.rev == rev + 1


def test_a_restart_schedules_each_timer_again(env):
    env.hooks.states.update({"fan.ceiling": "on", "light.porch": "off"})
    env.start("fan.ceiling", 30, "off")
    env.start("light.porch", 60, "on", user="u2")
    stored = FakeStore.files[KEY]["timers"]
    assert stored["light.porch"]["user_id"] == "u2"

    env.hooks.scheduled.clear()
    env.hooks.calls.clear()
    timers = env.new_timers()
    assert timers.snapshot() == env.timers.snapshot()
    assert sorted(when for when, _ in env.hooks.scheduled.values()) == [NOW + 1800, NOW + 3600]
    # Past due by the time Home Assistant is back: it runs then.
    env.hooks.run_due(NOW + 7200)
    assert env.hooks.calls == [("fan.ceiling", "turn_off", "u1"), ("light.porch", "turn_on", "u2")]
    assert FakeStore.files[KEY] == {"timers": {}}


def test_a_bad_file_entry_is_skipped(env):
    FakeStore.files[KEY] = {
        "timers": {
            "fan.ceiling": {"ends_at": NOW + 60, "end": "off", "user_id": "u1", "started_at": NOW},
            "lock.front": {"ends_at": NOW + 60, "end": "off"},
            "light.porch": {"ends_at": "soon", "end": "off"},
            "switch.x": {"ends_at": NOW + 60, "end": "toggle"},
            "light.y": "nope",
        }
    }
    timers = env.new_timers()
    assert list(timers.snapshot()) == ["fan.ceiling"]


def test_an_unreadable_file_starts_empty(env):
    FakeStore.unreadable.add(KEY)
    timers = env.new_timers()
    assert timers.snapshot() == {}


# ── pausing an automation (the Activity tab) ─────────────────────────


def test_an_automation_is_paused_for_an_hour_and_turned_back_on(env):
    env.hooks.states["automation.hallway_motion"] = "on"
    ends_at = env.start("automation.hallway_motion", 60, "on")
    assert ends_at == int(NOW + 3600)
    assert env.hooks.calls == [("automation.hallway_motion", "turn_off", "u1")]
    assert env.timers.snapshot()["automation.hallway_motion"]["end"] == "on"
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.calls[-1] == ("automation.hallway_motion", "turn_on", "u1")
    assert env.timers.snapshot() == {}


def test_an_automation_is_paused_until_morning(env):
    env.hooks.states["automation.hallway_motion"] = "on"
    ends_at = env.start("automation.hallway_motion", None, "on", until="morning")
    assert ends_at == int(NOW + 9 * 3600)
    env.hooks.run_due(NOW + 9 * 3600)
    assert env.hooks.calls[-1] == ("automation.hallway_motion", "turn_on", "u1")


def test_until_takes_an_epoch_time_up_to_a_day_away(env):
    env.hooks.states["light.porch"] = "on"
    assert env.start("light.porch", None, "off", until=NOW + 20 * 3600) == int(NOW + 20 * 3600)


@pytest.mark.parametrize("until", [NOW + 30, NOW + 25 * 3600, "noon", True, float("nan")])
def test_a_bad_until_is_refused(env, until):
    env.hooks.states["automation.hallway_motion"] = "on"
    env.refused(lambda: env.start("automation.hallway_motion", None, "on", until=until), "invalid")
    assert env.hooks.calls == []


def test_an_automation_only_pauses(env):
    env.hooks.states["automation.hallway_motion"] = "off"
    env.refused(lambda: env.start("automation.hallway_motion", 30, "off"), "invalid")
    assert env.hooks.calls == []


def test_an_automation_turned_back_on_by_hand_drops_its_pause(env):
    env.hooks.states["automation.hallway_motion"] = "on"
    env.start("automation.hallway_motion", 60, "on")
    env.hooks.states["automation.hallway_motion"] = "on"
    asyncio.run(env.timers.async_note_state("automation.hallway_motion", "on"))
    assert env.timers.snapshot() == {}
    assert env.hooks.events[-1]["reason"] == "already_there"


def test_resume_now_turns_the_automation_back_on(env):
    env.hooks.states["automation.hallway_motion"] = "on"
    env.start("automation.hallway_motion", 60, "on")
    assert env.change("automation.hallway_motion", end="now") is None
    assert env.hooks.calls[-1] == ("automation.hallway_motion", "turn_on", "u1")


# ── locks, covers, valves, vacuums ───────────────────────────────────


def test_an_unlocked_door_locks_again_after_the_time(env):
    env.hooks.states["lock.front_door"] = "unlocked"
    assert env.start("lock.front_door", 5, "lock") == int(NOW + 300)
    assert env.hooks.calls == []
    env.hooks.run_due(NOW + 300)
    assert env.hooks.calls == [("lock.front_door", "lock", "u1")]
    assert env.hooks.events[-1] == {"entity_id": "lock.front_door", "end": "lock", "reason": "time_up"}


def test_a_locked_door_may_have_a_lock_timer_and_is_never_unlocked(env):
    env.hooks.states["lock.front_door"] = "locked"
    env.start("lock.front_door", 30, "lock")
    assert env.hooks.calls == []
    # The person unlocks it to go out; the timer locks it after.
    env.hooks.states["lock.front_door"] = "unlocked"
    asyncio.run(env.timers.async_note_state("lock.front_door", "unlocked"))
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == [("lock.front_door", "lock", "u1")]


def test_a_door_still_locked_at_the_end_is_left_alone(env):
    env.hooks.states["lock.front_door"] = "locked"
    env.start("lock.front_door", 30, "lock")
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == []
    assert env.hooks.events[-1]["reason"] == "already_there"


def test_a_locked_door_unlocks_only_when_the_time_is_up(env):
    env.hooks.states["lock.front_door"] = "locked"
    env.start("lock.front_door", None, "unlock", until=NOW + 3 * 3600)
    assert env.hooks.calls == []
    env.hooks.run_due(NOW + 3 * 3600)
    assert env.hooks.calls == [("lock.front_door", "unlock", "u1")]


def test_an_open_garage_closes_after_the_time(env):
    env.hooks.states["cover.garage_door"] = "open"
    env.start("cover.garage_door", 15, "close")
    assert env.hooks.calls == []
    env.hooks.run_due(NOW + 900)
    assert env.hooks.calls == [("cover.garage_door", "close_cover", "u1")]


@pytest.mark.parametrize(
    ("entity_id", "state", "end"),
    [("valve.garden_hose", "closed", "close"), ("cover.garage_door", "open", "open"), ("vacuum.roborock", "docked", "dock")],
)
def test_a_thing_already_at_the_end_is_not_moved_now(env, entity_id, state, end):
    env.hooks.states[entity_id] = state
    env.start(entity_id, 10, end)
    assert env.hooks.calls == []
    assert entity_id in env.timers.snapshot()


def test_a_docked_vacuum_starts_at_a_time_and_nothing_happens_now(env):
    env.hooks.states["vacuum.roborock"] = "docked"
    ends_at = env.start("vacuum.roborock", None, "start", until=NOW + 4 * 3600)
    assert ends_at == int(NOW + 4 * 3600)
    assert env.hooks.calls == []
    assert env.timers.snapshot()["vacuum.roborock"] == {
        "ends_at": int(NOW + 4 * 3600),
        "end": "start",
        "started_at": int(NOW),
        "at": True,
    }
    env.hooks.run_due(NOW + 4 * 3600)
    assert env.hooks.calls == [("vacuum.roborock", "start", "u1")]


def test_an_idle_vacuum_is_left_where_it_is(env):
    env.hooks.states["vacuum.roborock"] = "idle"
    env.start("vacuum.roborock", 60, "start")
    env.start("vacuum.roborock", 60, "dock")
    assert env.hooks.calls == []


def test_a_door_locked_by_hand_drops_its_timer(env):
    env.hooks.states["lock.front_door"] = "unlocked"
    env.start("lock.front_door", 5, "lock")
    asyncio.run(env.timers.async_note_state("lock.front_door", "locked"))
    assert env.timers.snapshot() == {}
    assert env.hooks.events[-1]["reason"] == "already_there"
    # A state on its way ("locking") is not there yet.
    env.hooks.states["lock.front_door"] = "unlocked"
    env.start("lock.front_door", 5, "lock")
    asyncio.run(env.timers.async_note_state("lock.front_door", "locking"))
    assert "lock.front_door" in env.timers.snapshot()


def test_end_now_does_the_kinds_own_action(env):
    env.hooks.states["cover.garage_door"] = "open"
    env.start("cover.garage_door", 15, "close")
    assert env.change("cover.garage_door", end="now") is None
    assert env.hooks.calls == [("cover.garage_door", "close_cover", "u1")]


@pytest.mark.parametrize(
    ("entity_id", "end"),
    [("lock.front_door", "off"), ("cover.garage_door", "lock"), ("light.porch", "close"), ("vacuum.roborock", "on")],
)
def test_each_kind_takes_only_its_own_ends(env, entity_id, end):
    env.hooks.states[entity_id] = "on"
    env.refused(lambda: env.start(entity_id, 5, end), "invalid")
    assert env.hooks.calls == []


def test_a_media_player_has_no_timer(env):
    env.hooks.states["media_player.den"] = "playing"
    env.refused(lambda: env.start("media_player.den", 5, "off"), "invalid")


def test_change_to_a_time_of_day_and_back_to_minutes(env):
    env.hooks.states["lock.front_door"] = "unlocked"
    env.start("lock.front_door", 5, "lock")
    assert "at" not in env.timers.snapshot()["lock.front_door"]
    assert env.change("lock.front_door", until=NOW + 13 * 3600) == int(NOW + 13 * 3600)
    assert env.timers.snapshot()["lock.front_door"]["at"] is True
    assert env.change("lock.front_door", minutes=20) == int(NOW + 1200)
    assert "at" not in env.timers.snapshot()["lock.front_door"]


def test_at_and_the_new_ends_survive_a_restart(env):
    env.hooks.states["vacuum.roborock"] = "docked"
    env.start("vacuum.roborock", None, "start", until=NOW + 3 * 3600)
    assert FakeStore.files[KEY]["timers"]["vacuum.roborock"]["at"] is True
    again = env.new_timers()
    assert again.snapshot()["vacuum.roborock"]["at"] is True
    assert again.snapshot()["vacuum.roborock"]["end"] == "start"


def test_a_stored_end_of_another_kind_is_skipped(env):
    FakeStore.files[KEY] = {
        "timers": {
            "lock.front_door": {"ends_at": NOW + 60, "end": "off", "user_id": "u1", "started_at": NOW},
            "cover.garage_door": {"ends_at": NOW + 60, "end": "close", "user_id": "u1", "started_at": NOW},
        }
    }
    again = env.new_timers()
    assert set(again.snapshot()) == {"cover.garage_door"}


# ── boosts ───────────────────────────────────────────────────────────


def _thermostat(env, entity_id: str = "climate.upstairs") -> str:
    env.hooks.states[entity_id] = "heat"
    env.hooks.attrs[entity_id] = {
        "hvac_modes": ["off", "heat", "cool"],
        "preset_modes": ["none", "eco", "away"],
        "preset_mode": "none",
        "temperature": 66.0,
        "min_temp": 45,
        "max_temp": 90,
    }
    return entity_id


def test_a_warm_boost_sets_now_and_puts_the_set_point_back(env):
    entity = _thermostat(env)
    ends_at = env.start(entity, 60, "restore", values={"temperature": 72})
    assert ends_at == int(NOW + 3600)
    assert env.hooks.data_calls == [(entity, "set_temperature", {"temperature": 72.0}, "u1")]
    snap = env.timers.snapshot()[entity]
    assert snap["end"] == "restore"
    assert snap["set"] == {"temperature": 72.0}
    assert snap["back"] == {"temperature": 66.0}
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.data_calls[-1] == (entity, "set_temperature", {"temperature": 66.0}, "u1")
    assert env.hooks.events[-1] == {"entity_id": entity, "end": "restore", "reason": "time_up"}
    assert env.timers.snapshot() == {}


def test_a_heat_cool_boost_sends_both_set_points_and_puts_both_back(env):
    entity = "climate.my_ecobee"
    env.hooks.states[entity] = "heat_cool"
    env.hooks.attrs[entity] = {
        "hvac_modes": ["off", "heat", "cool", "heat_cool"],
        "preset_modes": None,
        "temperature": None,
        "target_temp_low": 68,
        "target_temp_high": 77,
        "min_temp": 45,
        "max_temp": 92,
    }
    env.start(entity, 60, "restore", values={"target_temp_low": 72, "target_temp_high": 77})
    assert env.hooks.data_calls == [(entity, "set_temperature", {"target_temp_low": 72.0, "target_temp_high": 77.0}, "u1")]
    assert env.timers.snapshot()[entity]["back"] == {"target_temp_low": 68, "target_temp_high": 77}
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.data_calls[-1] == (entity, "set_temperature", {"target_temp_low": 68, "target_temp_high": 77}, "u1")
    assert env.hooks.events[-1]["reason"] == "time_up"


def test_a_boost_changed_by_hand_is_not_put_back(env):
    entity = _thermostat(env)
    env.start(entity, 60, "restore", values={"temperature": 72})
    env.hooks.attrs[entity]["temperature"] = 68.0
    env.hooks.run_due(NOW + 3600)
    assert len(env.hooks.data_calls) == 1
    assert env.hooks.attrs[entity]["temperature"] == 68.0
    assert env.hooks.events[-1]["reason"] == "changed"


def test_an_eco_preset_goes_back_to_none(env):
    entity = _thermostat(env)
    env.start(entity, 30, "restore", values={"preset_mode": "eco"})
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.data_calls[-1] == (entity, "set_preset_mode", {"preset_mode": "none"}, "u1")


def test_off_for_two_hours_turns_the_heat_back_on(env):
    entity = _thermostat(env)
    env.start(entity, 120, "restore", values={"hvac_mode": "off"})
    assert env.hooks.states[entity] == "off"
    env.hooks.run_due(NOW + 7200)
    assert env.hooks.data_calls[-1] == (entity, "set_hvac_mode", {"hvac_mode": "heat"}, "u1")


def test_heat_from_off_turns_off_last(env):
    entity = _thermostat(env)
    env.hooks.states[entity] = "off"
    env.start(entity, 60, "restore", values={"hvac_mode": "heat", "temperature": 70})
    assert [c[1] for c in env.hooks.data_calls] == ["set_hvac_mode", "set_temperature"]
    env.hooks.run_due(NOW + 3600)
    assert [c[1] for c in env.hooks.data_calls[2:]] == ["set_temperature", "set_hvac_mode"]
    assert env.hooks.states[entity] == "off"


def test_end_now_puts_back_even_after_a_change(env):
    entity = _thermostat(env)
    env.start(entity, 60, "restore", values={"temperature": 72})
    env.hooks.attrs[entity]["temperature"] = 70.0
    assert env.change(entity, end="now") is None
    assert env.hooks.attrs[entity]["temperature"] == 66.0
    assert env.hooks.events[-1]["reason"] == "ended_now"


def test_cancel_keeps_the_boost(env):
    entity = _thermostat(env)
    env.start(entity, 60, "restore", values={"temperature": 72})
    env.change(entity, end="cancel")
    assert env.hooks.attrs[entity]["temperature"] == 72.0
    assert env.timers.snapshot() == {}


def test_a_boost_over_a_boost_goes_back_to_before_both(env):
    entity = _thermostat(env)
    env.start(entity, 60, "restore", values={"temperature": 72})
    env.start(entity, 30, "restore", values={"temperature": 70})
    assert env.timers.snapshot()[entity]["back"] == {"temperature": 66.0}
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.attrs[entity]["temperature"] == 66.0


def test_a_turbo_boost_on_a_fan_that_was_off_turns_it_off(env):
    env.hooks.states["fan.winix"] = "off"
    env.hooks.attrs["fan.winix"] = {"preset_modes": ["auto", "turbo", "sleep"], "preset_mode": None, "percentage": 0}
    env.start("fan.winix", 20, "restore", values={"preset_mode": "turbo"})
    assert env.hooks.states["fan.winix"] == "on"
    env.hooks.run_due(NOW + 1200)
    assert env.hooks.data_calls[-1] == ("fan.winix", "turn_off", {}, "u1")


def test_a_fan_on_auto_goes_back_to_its_preset_not_its_speed(env):
    env.hooks.states["fan.winix"] = "on"
    env.hooks.attrs["fan.winix"] = {"preset_modes": ["auto", "turbo"], "preset_mode": "auto", "percentage": 40}
    env.start("fan.winix", 20, "restore", values={"percentage": 100})
    env.hooks.run_due(NOW + 1200)
    assert env.hooks.data_calls[-1] == ("fan.winix", "set_preset_mode", {"preset_mode": "auto"}, "u1")


def test_fan_off_for_an_hour_turns_back_on(env):
    env.hooks.states["fan.winix"] = "on"
    env.hooks.attrs["fan.winix"] = {"preset_modes": ["auto"], "preset_mode": "auto"}
    env.start("fan.winix", 60, "restore", values={"on": False})
    assert env.hooks.states["fan.winix"] == "off"
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.data_calls[-1] == ("fan.winix", "turn_on", {}, "u1")


def test_a_water_heater_high_demand_goes_back_to_eco(env):
    entity = "water_heater.tank"
    env.hooks.states[entity] = "eco"
    env.hooks.attrs[entity] = {"operation_list": ["eco", "high_demand", "off"], "operation_mode": "eco", "temperature": 120}
    env.start(entity, 60, "restore", values={"operation_mode": "high_demand"})
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.data_calls[-1] == (entity, "set_operation_mode", {"operation_mode": "eco"}, "u1")


def test_end_now_that_fails_keeps_the_boost_and_what_was_before(env):
    entity = _thermostat(env)
    env.start(entity, 60, "restore", values={"temperature": 72})
    env.hooks.fail_calls = True
    with pytest.raises(env.mod.TimedActionError):
        env.change(entity, end="now")
    assert env.timers.snapshot()[entity]["back"] == env.timers.get(entity).back and env.hooks.events == []
    assert entity in FakeStore.files[KEY]["timers"]
    env.hooks.fail_calls = False
    env.change(entity, end="now")
    assert env.hooks.data_calls[-1][2] == {"temperature": 66.0}
    assert FakeStore.files[KEY]["timers"] == {} and [one["reason"] for one in env.hooks.events] == ["ended_now"]


def test_a_humidifier_that_was_off_turns_on_for_its_boost_and_off_after(env):
    entity = "humidifier.bedroom"
    env.hooks.states[entity] = "off"
    env.hooks.attrs[entity] = {"available_modes": ["normal", "boost"], "mode": "normal", "humidity": 45}
    env.start(entity, 30, "restore", values={"mode": "boost"})
    assert [c[1] for c in env.hooks.data_calls] == ["turn_on", "set_mode"]
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.data_calls[-1] == (entity, "turn_off", {}, "u1")


def test_an_unavailable_thing_is_put_back_on_a_retry(env):
    entity = _thermostat(env)
    env.start(entity, 60, "restore", values={"temperature": 72})
    env.hooks.states[entity] = "unavailable"
    env.hooks.run_due(NOW + 3600)
    assert len(env.hooks.data_calls) == 1
    env.hooks.states[entity] = "heat"
    env.hooks.run_due(NOW + 3600 + 10)
    assert env.hooks.attrs[entity]["temperature"] == 66.0


def test_a_failed_boost_undoes_what_it_set_and_keeps_the_old_timer(env):
    entity = _thermostat(env)
    env.hooks.states[entity] = "off"
    env.hooks.fail_services = {"set_temperature"}
    env.refused(lambda: env.start(entity, 60, "restore", values={"hvac_mode": "heat", "temperature": 72}), "failed")
    assert env.hooks.states[entity] == "off"
    assert env.timers.snapshot() == {}


@pytest.mark.parametrize(
    "values",
    [
        None,
        {},
        {"preset_mode": "turbo"},
        {"temperature": 200},
        {"temperature": "warm"},
        {"fan_mode": "high"},
        {"hvac_mode": "off", "temperature": 70},
        {"target_temp_low": 70},
        {"target_temp_low": 70, "target_temp_high": 75, "temperature": 72},
        {"target_temp_low": 78, "target_temp_high": 75},
    ],
)
def test_a_bad_boost_is_refused(env, values):
    entity = _thermostat(env)
    env.refused(lambda: env.start(entity, 60, "restore", values=values), "invalid")
    assert env.hooks.data_calls == []


def test_a_boost_may_run_a_day_but_a_light_timer_only_twelve_hours(env):
    entity = _thermostat(env)
    env.start(entity, 24 * 60, "restore", values={"temperature": 70})
    env.hooks.states["light.porch"] = "on"
    env.refused(lambda: env.start("light.porch", 24 * 60, "off"), "invalid")


def test_restore_is_only_for_boost_kinds_and_climate_only_takes_restore(env):
    env.hooks.states["light.porch"] = "on"
    env.refused(lambda: env.start("light.porch", 30, "restore", values={"on": False}), "invalid")
    entity = _thermostat(env)
    env.refused(lambda: env.start(entity, 30, "off"), "invalid")


def test_a_boost_survives_a_restart(env):
    entity = _thermostat(env)
    env.start(entity, 60, "restore", values={"temperature": 72})
    env.hooks.scheduled.clear()
    env.timers = env.new_timers()
    assert env.timers.snapshot()[entity]["back"] == {"temperature": 66.0}
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.attrs[entity]["temperature"] == 66.0


# ── a siren, a player, a button and a script ─────────────────────────

STOP, PAUSE, VOLUME, TURN_OFF = 4096, 1, 4, 256
PLAYER = "media_player.bedroom"


def _note(env, entity: str, state: str, before: str | None = None) -> None:
    env.hooks.states[entity], before = state, before or env.hooks.states.get(entity)
    asyncio.run(env.timers.async_note_state(entity, state, before))


def _player(env, features: int = STOP | PAUSE | VOLUME | TURN_OFF, state: str = "playing", **attrs) -> None:
    env.hooks.states[PLAYER] = state
    env.hooks.attrs[PLAYER] = {"supported_features": features, **attrs}


def _reasons(env) -> list[str]:
    return [event["reason"] for event in env.hooks.events]


def test_a_siren_only_ever_goes_off(env):
    env.hooks.states["siren.hall"] = "off"
    env.start("siren.hall", 10, "off")
    assert env.hooks.calls == []
    env.refused(lambda: env.start("siren.hall", 10, "on"), "invalid")
    # Turned on right after its timer: that is what the timer is for.
    env.hooks.t = NOW + 5
    _note(env, "siren.hall", "on")
    env.hooks.run_due(NOW + 600)
    assert env.hooks.calls == [("siren.hall", "turn_off", "u1")]


@pytest.mark.parametrize(
    ("features", "service"),
    [(STOP | PAUSE | TURN_OFF, "media_stop"), (PAUSE | TURN_OFF, "media_pause"), (TURN_OFF, "turn_off")],
)
def test_a_player_is_stopped_else_paused_else_turned_off(env, features, service):
    _player(env, features)
    env.start(PLAYER, 30, "off")
    assert env.hooks.calls == []
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == [(PLAYER, service, "u1")]


def test_a_player_that_cannot_be_stopped_takes_no_timer(env):
    _player(env, VOLUME)
    env.refused(lambda: env.start(PLAYER, 30, "off"), "invalid")


def test_what_something_else_started_later_plays_on(env):
    # The doorbell in the night: the timer was set on a player at rest.
    _player(env, state="off")
    env.start(PLAYER, 30, "off")
    env.hooks.t = NOW + 600
    _note(env, PLAYER, "playing")
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == [] and _reasons(env) == ["changed"]
    # And one that was stopped by hand, then something new began.
    env.hooks.t = NOW
    env.start(PLAYER, 30, "off")
    _note(env, PLAYER, "paused")
    _note(env, PLAYER, "playing")
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == [] and env.timers.snapshot() == {}


def test_a_player_paused_before_its_end_has_no_timer_any_more(env):
    _player(env)
    env.start(PLAYER, 30, "off")
    env.hooks.t = NOW + 600
    _note(env, PLAYER, "paused")
    assert env.timers.snapshot() == {} and _reasons(env) == ["already_there"]
    # It goes on later: nothing stops it.
    _note(env, PLAYER, "playing")
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.calls == []


def test_a_player_is_idle_between_two_songs(env):
    _player(env)
    env.start(PLAYER, 30, "off")
    env.hooks.t = NOW + 100
    _note(env, PLAYER, "idle")
    env.hooks.t = NOW + 103
    _note(env, PLAYER, "playing")
    env.hooks.run_due(NOW + 120)
    assert PLAYER in env.timers.snapshot()
    _note(env, PLAYER, "idle")
    env.hooks.run_due(NOW + 129)
    assert PLAYER in env.timers.snapshot()
    env.hooks.run_due(NOW + 130)
    assert env.timers.snapshot() == {} and _reasons(env) == ["already_there"]


def _walk_to(env, end: float) -> list[float]:
    """The clock second by second, and the volumes sent."""
    while env.hooks.t < end:
        env.hooks.run_due(env.hooks.t + 1)
    return [call[2]["volume_level"] for call in env.hooks.data_calls]


def test_a_softer_end_goes_down_and_gives_the_volume_back(env):
    _player(env, volume_level=0.5)
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.run_due(NOW + 479)
    assert env.hooks.data_calls == []
    assert env.timers.snapshot()[PLAYER]["softer"] is True
    sent = _walk_to(env, NOW + 600)
    assert sent == sorted(sent, reverse=True) and 0.05 <= sent[-1] < 0.1 and len(sent) >= 10
    assert env.hooks.calls == [(PLAYER, "media_stop", "u1")]
    assert _walk_to(env, NOW + 604)[-1] == 0.5


def _volumes_of(env, entity: str) -> list[float]:
    return [call[2]["volume_level"] for call in env.hooks.data_calls if call[0] == entity]


@pytest.mark.parametrize("is_restarted", [False, True])
def test_the_speakers_that_play_along_go_softer_too(env, is_restarted):
    _player(env, volume_level=0.5, group_members=[PLAYER, "media_player.hall", "media_player.bath", "media_player.gone"])
    for one, volume in (("media_player.hall", 0.3), ("media_player.bath", 0.8)):
        env.hooks.states[one] = "playing"
        env.hooks.attrs[one] = {**env.hooks.attrs[PLAYER], "volume_level": volume}
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.t = NOW + 479
    _walk_to(env, NOW + 540)
    # Somebody turns one up: that one is left alone.
    env.hooks.attrs["media_player.bath"]["volume_level"] = 1.0
    if is_restarted:
        env.hooks.scheduled.clear()
        env.timers = env.new_timers()
    _walk_to(env, NOW + 607)
    hall = _volumes_of(env, "media_player.hall")
    assert min(hall) < 0.06 and hall[-1] == 0.3 and _volumes_of(env, PLAYER)[-1] == 0.5
    assert env.hooks.attrs["media_player.bath"]["volume_level"] == 1.0
    assert "media_player.gone" not in {call[0] for call in env.hooks.data_calls}


HALL = "media_player.hall"


def _group(env, **start) -> None:
    """A timer of 10 minutes on a player with the hall in its group. No volume may
    go up on a speaker that plays."""
    _player(env, volume_level=0.5, group_members=[PLAYER, HALL], media_title="Rain")
    env.hooks.states[HALL] = "playing"
    env.hooks.attrs[HALL] = {**env.hooks.attrs[PLAYER], "volume_level": 0.4}
    env.hooks.ups = []
    sends = env.hooks.call_with

    async def send(entity_id, service, data, user_id):
        is_up = data["volume_level"] > env.hooks.attrs[entity_id]["volume_level"]
        if is_up and env.hooks.states[entity_id] == "playing":
            env.hooks.ups.append(entity_id)
        await sends(entity_id, service, data, user_id)

    env.hooks.call_with = send
    env.start(PLAYER, 10, "off", **start)
    env.hooks.t = NOW + 479


def _volume(env, entity: str = HALL) -> float:
    return env.hooks.attrs[entity]["volume_level"]


def _stops(env) -> list[str]:
    return [entity for entity, _, _ in env.hooks.calls]


@pytest.mark.parametrize("softer", [True, False])
@pytest.mark.parametrize("now", [True, False])
def test_a_speaker_of_the_group_that_plays_on_is_stopped_too(env, softer, now):
    _group(env, softer=softer)
    if now:
        _walk_to(env, NOW + 560)
        env.change(PLAYER, end="now")
        end = NOW + 560
    else:
        end = NOW + 600
    _walk_to(env, end + 2)
    assert _stops(env) == [PLAYER]
    _walk_to(env, end + 3)
    assert env.hooks.calls[1:] == [(HALL, "media_stop", "u1")]
    assert _volume(env) == 0.4 if not softer else _volume(env) < 0.3
    _walk_to(env, end + 7)
    assert _volume(env) == 0.4 and _volume(env, PLAYER) == 0.5
    _walk_to(env, end + 500)
    assert _stops(env) == [PLAYER, HALL] and env.hooks.ups == [] and not env.timers.follows(HALL)


def test_a_speaker_that_can_only_pause_or_go_off(env):
    _group(env)
    env.hooks.attrs[HALL]["supported_features"] = TURN_OFF | VOLUME
    _walk_to(env, NOW + 604)
    assert env.hooks.calls[1:] == [(HALL, "turn_off", "u1")]


def test_a_speaker_that_stops_with_its_group_is_not_stopped_again(env):
    _group(env, softer=True)
    _walk_to(env, NOW + 601)
    _note(env, HALL, "paused")
    _walk_to(env, NOW + 604)
    assert _stops(env) == [PLAYER] and _volume(env) == 0.4


def test_the_next_song_of_the_group_changes_nothing(env):
    _group(env, softer=True)
    _walk_to(env, NOW + 550)
    for one in (PLAYER, HALL):
        env.hooks.attrs[one]["media_title"] = "Wind"
    _walk_to(env, NOW + 607)
    assert _stops(env) == [PLAYER, HALL]


@pytest.mark.parametrize("softer", [True, False])
@pytest.mark.parametrize("how", ["out", "own group", "else", "by hand"])
def test_a_speaker_somebody_took_is_left_alone(env, how, softer):
    _group(env, softer=softer)
    _walk_to(env, NOW + 541)
    if how == "out":
        env.hooks.attrs[PLAYER]["group_members"] = [PLAYER]
    elif how == "own group":
        env.hooks.attrs[HALL]["group_members"] = [HALL, "media_player.bath"]
    elif how == "else" and softer:
        env.hooks.attrs[HALL]["media_title"] = "News"
    else:
        # It stops with its group, and somebody starts it at once.
        _walk_to(env, NOW + 601)
        _note(env, HALL, "idle")
        env.note(HALL, "playing", "idle", by_hand=True)
    _walk_to(env, NOW + 1200)
    assert _stops(env) == [PLAYER] and env.hooks.ups == []
    if not softer:
        assert _volume(env) == 0.4
        return
    assert _volume(env) < 0.3
    # Its volume comes back at rest, also after a restart.
    env.hooks.scheduled.clear()
    env.timers = env.new_timers()
    _walk_to(env, NOW + 1300)
    assert _volume(env) < 0.3 and env.timers.follows(HALL)
    _note(env, HALL, "idle")
    _walk_to(env, NOW + 1305)
    _note(env, HALL, "playing")
    _walk_to(env, NOW + 1320)
    assert _volume(env) < 0.3
    _note(env, HALL, "idle")
    _walk_to(env, NOW + 1331)
    assert _volume(env) == 0.4 and env.hooks.ups == [] and not env.timers.follows(HALL)
    assert "players" not in FakeStore.files[KEY]


def test_a_speaker_that_will_not_stop_stays_soft(env):
    _group(env, softer=True)
    calls = env.hooks.call

    async def deaf(entity_id, service, user_id):
        await calls(entity_id, service, user_id)
        if entity_id == HALL:
            env.hooks.states[HALL] = "playing"

    env.hooks.call = deaf
    _walk_to(env, NOW + 2000)
    assert _stops(env).count(HALL) == 4 and _volume(env) < 0.1 and env.hooks.ups == []
    _note(env, HALL, "paused")
    _walk_to(env, NOW + 2004)
    assert _volume(env) == 0.4


@pytest.mark.parametrize("how", ["out", "the volume of the first", "the first stops early", "the end"])
@pytest.mark.parametrize("at", range(-4, 14))
def test_a_speaker_between_two_songs_does_not_get_loud(env, how, at):
    """Idle for five seconds, whenever that is, and then it plays on."""
    _group(env, softer=True)
    _walk_to(env, NOW + 541)
    since = NOW + 549
    if how == "out":
        env.hooks.attrs[PLAYER]["group_members"] = [PLAYER]
    elif how == "the volume of the first":
        env.hooks.attrs[PLAYER]["volume_level"] = 0.9
    elif how == "the first stops early":
        _note(env, PLAYER, "paused", "playing")
        since = NOW + 541
    else:
        _walk_to(env, NOW + 600)
        since = NOW + 600
    _walk_to(env, since + at)
    if env.hooks.states[HALL] == "playing":
        _note(env, HALL, "idle", "playing")
        _walk_to(env, since + at + 5)
        if HALL not in _stops(env):
            _note(env, HALL, "playing", "idle")
    _walk_to(env, since + 60)
    assert env.hooks.ups == []
    if env.hooks.states[HALL] == "playing":
        assert how != "the end" and _volume(env) < 0.3
        # Its volume comes back once it is quiet.
        _note(env, HALL, "paused", "playing")
        _walk_to(env, since + 80)
    assert _volume(env) == 0.4


def test_what_plays_after_its_stop_is_somebodys(env):
    _group(env, softer=True)
    _walk_to(env, NOW + 603)
    _note(env, HALL, "idle", "playing")
    _note(env, HALL, "playing")
    _walk_to(env, NOW + 2000)
    assert _stops(env) == [PLAYER, HALL] and env.hooks.ups == []


def test_a_speaker_that_is_away_is_stopped_when_it_is_back(env):
    _group(env, softer=True)
    _walk_to(env, NOW + 590)
    env.hooks.states[HALL] = "unavailable"
    _walk_to(env, NOW + 608)
    _note(env, HALL, "playing")
    _walk_to(env, NOW + 620)
    _note(env, HALL, "idle", "playing")
    _walk_to(env, NOW + 630)
    assert _stops(env) == [PLAYER, HALL] and _volume(env) == 0.4 and env.hooks.ups == []


def test_nobody_gets_louder_when_the_player_is_turned_down_or_paused(env):
    _group(env, softer=True)
    _walk_to(env, NOW + 541)
    env.hooks.attrs[PLAYER]["volume_level"] = 0.01
    _walk_to(env, NOW + 599)
    assert _volume(env) < 0.3 and env.hooks.ups == []
    _walk_to(env, NOW + 607)
    assert _volume(env) == 0.4 and _volume(env, PLAYER) == 0.01 and env.hooks.ups == []


def test_a_player_paused_by_hand_leaves_the_others_as_they_are(env):
    _group(env, softer=True)
    _walk_to(env, NOW + 541)
    _note(env, PLAYER, "paused")
    _walk_to(env, NOW + 700)
    assert _stops(env) == [] and env.hooks.ups == [] and _volume(env) < 0.3 and _volume(env, PLAYER) == 0.5


def test_a_volume_somebody_sets_after_the_end_stays(env):
    _group(env, softer=True)
    env.hooks.attrs[HALL]["supported_features"] = VOLUME
    _walk_to(env, NOW + 700)
    for level in (_volume(env), 0.2):
        attrs = {**env.hooks.attrs[HALL], "volume_level": level}
        env.hooks.attrs[HALL] = attrs
        env.note(HALL, "playing", "playing", attrs=attrs)
    _note(env, HALL, "paused")
    _walk_to(env, NOW + 720)
    assert _volume(env) == 0.2


def test_the_next_timer_knows_the_full_volume_of_a_soft_speaker(env):
    _group(env, softer=True)
    _walk_to(env, NOW + 541)
    _note(env, PLAYER, "paused")
    _walk_to(env, NOW + 560)
    _note(env, PLAYER, "playing")
    env.start(PLAYER, 10, "off", softer=True)
    _walk_to(env, NOW + 560 + 607)
    assert _stops(env) == [PLAYER, HALL] and _volume(env) == 0.4 and env.hooks.ups == []


def test_a_volume_somebody_set_meanwhile_stays(env):
    _player(env, volume_level=0.5)
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.t = NOW + 479
    _walk_to(env, NOW + 500)
    env.hooks.attrs[PLAYER]["volume_level"] = 0.8
    before = len(env.hooks.data_calls)
    _walk_to(env, NOW + 610)
    assert len(env.hooks.data_calls) == before and env.hooks.calls == [(PLAYER, "media_stop", "u1")]
    assert env.hooks.attrs[PLAYER]["volume_level"] == 0.8


def test_a_softer_end_survives_a_restart(env):
    _player(env, volume_level=0.5)
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.t = NOW + 479
    _walk_to(env, NOW + 550)
    env.hooks.scheduled.clear()
    env.timers = env.new_timers()
    assert _walk_to(env, NOW + 604)[-1] == 0.5 and env.hooks.calls == [(PLAYER, "media_stop", "u1")]


def test_a_longer_time_gives_the_volume_back_now(env):
    _player(env, volume_level=0.5)
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.t = NOW + 479
    _walk_to(env, NOW + 550)
    env.change(PLAYER, minutes=30)
    assert _walk_to(env, NOW + 551)[-1] == 0.5


@pytest.mark.parametrize(
    ("entity", "end", "service"),
    [("button.feeder", "press", "press"), ("input_button.feed", "press", "press"), ("script.coffee", "run", "turn_on")],
)
def test_a_button_and_a_script_at_a_time(env, entity, end, service):
    env.hooks.states[entity] = "off" if end == "run" else "unknown"
    env.refused(lambda: env.start(entity, 30, end), "invalid")
    assert env.start(entity, None, end, until=NOW + 3600) == int(NOW + 3600)
    assert env.hooks.calls == []
    env.refused(lambda: env.change(entity, minutes=5), "invalid")
    env.change(entity, until=NOW + 7200)
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.calls == []
    env.hooks.run_due(NOW + 7200)
    assert env.hooks.calls == [(entity, service, "u1")] and _reasons(env) == ["time_up"]


def test_nothing_that_opens_is_ever_planned(env):
    env.hooks.states |= {"button.gate": "unknown", "script.come_home": "off"}
    env.hooks.opening = {"button.gate", "script.come_home"}
    env.refused(lambda: env.start("button.gate", None, "press", until=NOW + 3600), "invalid")
    env.refused(lambda: env.start("script.come_home", None, "run", until="morning"), "invalid")
    assert env.timers.snapshot() == {} and env.hooks.scheduled == {}


def test_a_script_that_opens_by_now_does_not_run(env):
    env.hooks.states["script.night"] = "off"
    env.start("script.night", None, "run", until=NOW + 3600)
    env.hooks.opening = {"script.night"}
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.calls == [] and _reasons(env) == ["failed"] and env.timers.snapshot() == {}


def test_a_button_pressed_by_hand_is_not_pressed_again(env):
    env.hooks.states |= {"button.feeder": "2027-01-14T08:00:00+00:00", "script.coffee": "off"}
    env.start("button.feeder", None, "press", until=NOW + 3600)
    env.start("script.coffee", None, "run", until=NOW + 3600)
    # Away and back again is no press.
    _note(env, "button.feeder", "unavailable")
    _note(env, "button.feeder", "2027-01-14T08:00:00+00:00")
    assert set(env.timers.snapshot()) == {"button.feeder", "script.coffee"}
    _note(env, "button.feeder", "2027-01-15T07:00:00+00:00")
    _note(env, "script.coffee", "on")
    env.hooks.run_due(NOW + 3600)
    assert env.hooks.calls == [] and _reasons(env) == ["already_there"] * 2


def _slow_to_say(env, seconds: float = 1) -> None:
    """The player says its new volume a little later."""
    hooks, sends = env.hooks, env.hooks.call_with

    async def late(entity_id, service, data, user_id):
        held = hooks.attrs[entity_id]["volume_level"]
        await sends(entity_id, service, data, user_id)
        hooks.attrs[entity_id]["volume_level"] = held

        async def says() -> None:
            hooks.attrs[entity_id]["volume_level"] = data["volume_level"]

        hooks.schedule(hooks.t + seconds, says)

    hooks.call_with = late


@pytest.mark.parametrize("how", ["start", "change"])
def test_a_short_new_end_still_knows_the_full_volume(env, how):
    _player(env, volume_level=0.5)
    _slow_to_say(env)
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.t = NOW + 479
    _walk_to(env, NOW + 570)
    assert env.hooks.attrs[PLAYER]["volume_level"] < 0.2
    if how == "start":
        env.start(PLAYER, 1, "off", softer=True)
    else:
        env.change(PLAYER, minutes=1)
    assert max(_walk_to(env, NOW + 629)[10:]) < 0.3
    _walk_to(env, NOW + 640)
    assert env.hooks.attrs[PLAYER]["volume_level"] == 0.5
    assert env.hooks.calls == [(PLAYER, "media_stop", "u1")]


def test_a_new_timer_takes_the_volume_of_one_that_waits_to_stop(env):
    _player(env, volume_level=0.5)
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.t = NOW + 479
    _walk_to(env, NOW + 599)
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 600)
    env.hooks.fail_calls = False
    env.start(PLAYER, 30, "off")
    assert _walk_to(env, NOW + 601)[-1] == 0.5


@pytest.mark.parametrize("how", ["change", "shutdown"])
def test_a_step_on_its_way_does_not_go_on_after_a_change(env, how):
    _player(env, volume_level=0.5)
    env.start(PLAYER, 10, "off", softer=True)
    env.hooks.t = NOW + 479
    _walk_to(env, NOW + 500)
    sends = env.hooks.call_with

    async def meanwhile(entity_id, service, data, user_id):
        env.hooks.call_with = sends
        if how == "change":
            await env.timers.async_change(PLAYER, "u1", minutes=30)
        else:
            env.timers.async_shutdown()
        await sends(entity_id, service, data, user_id)

    env.hooks.call_with = meanwhile
    _walk_to(env, NOW + 511)
    before = len(env.hooks.data_calls)
    _walk_to(env, NOW + 580)
    assert len(env.hooks.data_calls) == before


@pytest.mark.parametrize(("entity", "end"), [("button.feeder", "press"), ("script.coffee", "run")])
def test_a_press_that_failed_is_not_done_again(env, entity, end):
    # The feeder may have had it all the same.
    env.hooks.states[entity] = "off"
    env.start(entity, None, end, until=NOW + 3600)
    env.hooks.fail_calls = True
    env.hooks.run_due(NOW + 3600)
    env.hooks.fail_calls = False
    env.hooks.run_due(NOW + 3700)
    assert env.hooks.calls == [] and _reasons(env) == ["failed"]


# ── a sound that goes round ──────────────────────────────────────────

REPEAT = 262144
_REPEAT_OFF = (PLAYER, "repeat_set", {"repeat": "off"}, "u1")


def _sound(env, features: int = STOP | REPEAT, **start) -> None:
    """A sound of the night with its timer; the app sets the repeat after."""
    _player(env, features, repeat="off")
    env.start(PLAYER, 10, "off", **{"sound": True, **start})
    env.hooks.attrs[PLAYER]["repeat"] = "one"


def test_the_repeat_of_a_sound_goes_off_after_the_stop(env):
    _sound(env)
    order = []
    call, call_with = env.hooks.call, env.hooks.call_with

    async def stop(*args):
        order.append(args[1])
        await call(*args)
        # A player at rest may say nothing of its repeat.
        del env.hooks.attrs[PLAYER]["repeat"]

    async def then(*args):
        order.append(args[1])
        await call_with(*args)

    env.hooks.call, env.hooks.call_with = stop, then
    env.hooks.run_due(NOW + 600)
    assert order == ["media_stop", "repeat_set"] and env.hooks.data_calls == [_REPEAT_OFF]
    assert _reasons(env) == ["time_up"]


def test_the_repeat_of_a_sound_goes_off_when_it_ends_now(env):
    _sound(env)
    env.change(PLAYER, end="now")
    assert env.hooks.data_calls == [_REPEAT_OFF]


def test_the_repeat_of_a_sound_goes_off_after_a_restart_and_a_longer_time(env):
    _sound(env)
    env.change(PLAYER, minutes=20)
    # The Timer card sets a new time on what plays already.
    env.start(PLAYER, 30, "off")
    env.hooks.scheduled.clear()
    env.timers = env.new_timers()
    env.hooks.run_due(NOW + 1800)
    assert env.hooks.data_calls == [_REPEAT_OFF]


def test_a_repeat_that_is_not_the_sounds_stays(env):
    def end() -> list:
        env.hooks.run_due(env.hooks.t + 600)
        return env.hooks.data_calls

    # Somebody chose another, or none.
    for repeat in ("all", "off"):
        _sound(env)
        env.hooks.attrs[PLAYER]["repeat"] = repeat
        assert end() == []
    # A player that cannot, and a timer on what is no sound.
    _sound(env, STOP)
    assert end() == []
    _sound(env, sound=False)
    assert end() == []
    # Something else began on the timer's player.
    _sound(env)
    env.start(PLAYER, 10, "off", sound=False)
    assert end() == []
    # And one that is taken back plays on, round and round.
    _sound(env)
    env.change(PLAYER, end="cancel")
    assert end() == []


def test_a_repeat_that_cannot_go_off_is_no_failed_end(env):
    _sound(env)
    env.hooks.fail_services = {"repeat_set"}
    env.hooks.run_due(NOW + 600)
    assert env.hooks.calls == [(PLAYER, "media_stop", "u1")] and _reasons(env) == ["time_up"]
