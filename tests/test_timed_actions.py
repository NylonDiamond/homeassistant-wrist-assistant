"""Unit tests for the timers (``timed_actions.py``).

In-process with stubbed Home Assistant modules, the way
``test_home_map_store.py`` loads its store, and a ``FakeHooks`` in place of
Home Assistant's states, services, clock and scheduler.

Covered: the four rows of the Turn off | Turn on table (what is set now, what
at the end), a second start replacing the first, the ending (as the user who
started it, nothing when the entity is already there), a timer dropped when
its entity reaches its end state some other way, changing the time left,
ending now, cancelling, the refusals (domain, minutes, end, unknown entity,
rights, no timer), the snapshot the delta reply carries, a listener on every
change, and a restart that schedules each timer again from disk.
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

    def now(self) -> float:
        return self.t

    def next_morning(self) -> float:
        return self.t + 9 * 3600

    def state_of(self, entity_id: str) -> str | None:
        return self.states.get(entity_id)

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        return user_id not in self.refused_users

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        if self.fail_calls:
            raise self.mod.TimedActionError("failed", "device offline")
        self.calls.append((entity_id, service, user_id))
        self.states[entity_id] = "on" if service == "turn_on" else "off"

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
