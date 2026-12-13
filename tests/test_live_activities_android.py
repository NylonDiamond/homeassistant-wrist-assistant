"""Unit tests for an Android phone's Live Updates (``live_activities.py``).

An Android phone has no ActivityKit: it opts in per home with
``live_token_put`` ``{"kind": "start", "transport": "fcm", ...}`` and gets
the same start, update and end events as FCM data pushes to its own token
(``send_fcm``), with the attributes and the run's id in every one. The fake
Home Assistant is ``test_live_activities``'s.

Covered: opting in and out, refusing an iPhone or a watch, a timer's start
at once (no wait for the phone's own card), an update and an end, a reading
at most once a minute and its low priority, a card swiped away never coming
back in the same run, the switch off ending the card, a dead token taking
the phone's cards off, an iPhone beside it keeping its own path, the opt-in
kept on disk, and the FCM data's shape.

Run with ``pytest --noconftest tests/test_live_activities_android.py``.
"""

from __future__ import annotations

import asyncio
import types
from typing import Any

import pytest
from test_live_activities import (
    KEY,
    NOW,
    PHONE,
    START_TOKEN,
    UPDATE_TOKEN,
    WATCH,
    Env,
    FakeStore,
    _climate,
    _light,
    loaded_modules,
)

ANDROID = "android-1"


class AndroidEnv(Env):
    """The fake home with an Android phone of user u1 beside its iPhone."""

    def __init__(self, timed, mod) -> None:
        super().__init__(timed, mod)
        self.hooks.secret_entries[ANDROID] = types.SimpleNamespace(device_kind="iphone", user_id="u1", platform="android")
        # Each FCM push: (device_id, entity_id, priority, live).
        self.fcm: list[tuple[str, str, int, dict[str, Any]]] = []
        self.fcm_result: Any = None
        hooks = self.hooks
        env = self

        async def send_fcm(device_id, entity_id, priority, live):
            env.fcm.append((device_id, entity_id, priority, live))
            return env.fcm_result or mod.SendResult(True, None, None)

        hooks.send_fcm = send_fcm

    def opt_in(self, enabled: bool = True, device_id: str = ANDROID, home: str = "home-a") -> None:
        self.put(device_id, kind="start", transport="fcm", enabled=enabled, home=home)

    def fcm_events(self) -> list[tuple[str, str]]:
        return [(device_id, live["event"]) for device_id, _e, _p, live in self.fcm]

    def last_fcm(self) -> dict[str, Any]:
        return self.fcm[-1][3]


@pytest.fixture
def env():
    with loaded_modules() as (timed, mod):
        yield AndroidEnv(timed, mod)


def _garage(env: AndroidEnv) -> None:
    env.hooks.states["cover.garage"] = env.mod.StateView(
        "closed", {"device_class": "garage", "friendly_name": "Garage Door"}, NOW - 3600
    )
    env.opt_in()
    env.switch("cover.garage", device_id=ANDROID)


# ── opting in ────────────────────────────────────────────────────────


def test_an_android_phone_opts_in_and_out(env):
    env.opt_in()
    assert env.stored()["devices"][ANDROID] == {"start": {"transport": "fcm", "home": "home-a"}, "updates": {}}
    env.opt_in(False)
    assert ANDROID not in env.stored().get("devices", {})


def test_the_opt_in_is_kept_across_a_restart(env):
    env.opt_in()
    asyncio.run(env.live.async_shutdown())
    env.live = env.new_live()
    _light(env)
    env.start_timer("light.office", 30, "off", user="u1")
    assert env.fcm_events() == [(ANDROID, "start")]


@pytest.mark.parametrize(
    "device_id, payload",
    [
        (PHONE, {"kind": "start", "transport": "fcm", "enabled": True, "home": "h"}),
        (WATCH, {"kind": "start", "transport": "fcm", "enabled": True, "home": "h"}),
        (ANDROID, {"kind": "start", "transport": "fcm", "home": "h"}),
        (ANDROID, {"kind": "start", "transport": "fcm", "enabled": True}),
    ],
)
def test_a_bad_opt_in_is_refused(env, device_id, payload):
    env.refused(lambda: asyncio.run(env.live.async_token_put(device_id, payload)), "invalid")


# ── a timer ──────────────────────────────────────────────────────────


def test_a_timer_starts_on_the_android_phone_at_once(env):
    _light(env)
    env.opt_in()
    env.start_timer("light.office", 30, "off", user="u1")
    # No wait: no Android phone asks for its own card first.
    assert env.fcm_events() == [(ANDROID, "start")]
    device_id, entity_id, priority, live = env.fcm[0]
    assert (device_id, entity_id, priority) == (ANDROID, "light.office", 10)
    assert "attributes_type" not in live
    assert live["attributes"] == {
        "home": "home-a",
        "entity_id": "light.office",
        "kind": "timer",
        "name": "Office Lamps",
        "domain": "light",
        "device_class": None,
    }
    assert live["content_state"] == {"state": "running", "started_at": int(NOW), "ends_at": int(NOW + 1800), "end": "off"}
    assert live["alert"] == {"title": "Office Lamps", "body": "Off in 30 min"}
    run_id = env.live.run_of("light.office")["id"]
    assert live["activity_id"] == run_id
    # The iPhone without a start token got nothing; the APNs path is untouched.
    assert env.hooks.sent == []


def test_a_timer_of_another_person_never_starts_here(env):
    _light(env)
    env.opt_in()
    env.start_timer("light.office", 30, "off", user="u2")
    assert env.fcm == []


def test_a_timer_changes_and_ends_with_every_fact(env):
    _light(env)
    env.opt_in()
    env.start_timer("light.office", 30, "off", user="u1")
    env.action("light.office", "plus15")
    assert env.fcm_events()[-1] == (ANDROID, "update")
    assert env.last_fcm()["content_state"]["ends_at"] == int(NOW + 45 * 60)
    assert env.last_fcm()["attributes"]["kind"] == "timer"
    env.action("light.office", "end")
    live = env.last_fcm()
    assert live["event"] == "end"
    assert live["content_state"]["state"] == "done" and live["content_state"]["reason"] == "time_up"
    assert live["dismissal_date"] == int(env.clock.t + 300)
    assert env.fcm[-1][2] == 10
    count = len(env.fcm)
    # One end only.
    env.clock.run_due(NOW + 400)
    assert len(env.fcm) == count


def test_an_iphone_beside_it_keeps_its_own_path(env):
    _light(env)
    env.opt_in()
    env.put_start(PHONE)
    env.start_timer("light.office", 30, "off", user="u1")
    assert env.fcm_events() == [(ANDROID, "start")]
    env.clock.run_due(NOW + env.mod.START_GRACE_S)
    assert env.events() == [(PHONE, "start")]
    assert env.hooks.sent[0][1] == START_TOKEN


# ── switched things ──────────────────────────────────────────────────


def test_a_reading_goes_at_most_once_a_minute_at_low_priority(env):
    env.hooks.states["climate.upstairs"] = env.mod.StateView("heat", {"hvac_action": "idle"}, NOW)
    env.opt_in()
    env.switch("climate.upstairs", device_id=ANDROID)
    _climate(env, 66)
    assert env.fcm_events() == [(ANDROID, "start")]
    env.clock.t = NOW + 10
    _climate(env, 67)
    assert len(env.fcm) == 1
    env.clock.run_due(NOW + 61)
    assert env.fcm_events()[-1] == (ANDROID, "update")
    assert env.last_fcm()["content_state"]["current"] == 67.0
    assert env.fcm[-1][2] == 5
    _climate(env, 69.6)
    assert env.last_fcm()["event"] == "end"
    assert env.last_fcm()["content_state"]["reason"] == "reached"


def test_a_garage_door_card_swiped_away_never_comes_back_in_the_run(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    assert env.fcm_events() == [(ANDROID, "start")]
    env.put(ANDROID, kind="update", entity_id="cover.garage", token=None)
    env.hooks.set_state("cover.garage", "closing")
    assert len(env.fcm) == 1
    # The phone is still opted in.
    assert env.stored()["devices"][ANDROID]["start"]["transport"] == "fcm"


def test_switching_off_ends_the_card_now(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    env.switch("cover.garage", on=False, device_id=ANDROID)
    live = env.last_fcm()
    assert live["event"] == "end" and live["dismissal_date"] == int(env.clock.t)


def test_opting_out_sends_nothing_more_and_in_again_starts_again(env):
    _garage(env)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    env.opt_in(False)
    env.hooks.set_state("cover.garage", "closing")
    assert env.fcm_events() == [(ANDROID, "start")]
    env.opt_in(True)
    assert env.fcm_events() == [(ANDROID, "start"), (ANDROID, "start")]


def test_a_dead_token_takes_the_phones_cards_off(env):
    _garage(env)
    env.fcm_result = env.mod.SendResult(False, "Unregistered", None, True)
    env.hooks.set_state("cover.garage", "open")
    env.clock.run_due(NOW + 300)
    assert env.fcm_events() == [(ANDROID, "start")]
    assert ANDROID not in env.stored().get("devices", {})
    env.hooks.set_state("cover.garage", "closing")
    assert len(env.fcm) == 1


# ── the FCM data ─────────────────────────────────────────────────────


def test_fcm_data_carries_the_card_under_wa_live(env):
    live = {
        "event": "update",
        "timestamp": 1,
        "content_state": {"state": "running"},
        "stale_date": None,
        "attributes": {"home": "h", "entity_id": "cover.garage"},
        "activity_id": "abc",
        "alert": {"title": "x", "body": "y"},
    }
    data = env.mod.fcm_data("cover.garage", live, "uuid-1")
    assert data == {
        "wa_live": {
            "event": "update",
            "timestamp": 1,
            "content_state": {"state": "running"},
            "attributes": {"home": "h", "entity_id": "cover.garage"},
            "activity_id": "abc",
        },
        "tag": "wa_live.cover.garage",
        "priority": "passive",
        "instanceId": "uuid-1",
    }
    assert "instanceId" not in env.mod.fcm_data("cover.garage", live)


def test_an_old_start_entry_still_loads(env):
    FakeStore.files[KEY] = {
        "devices": {
            ANDROID: {"start": {"transport": "fcm", "home": "home-a"}, "updates": {"x.y": {"token": UPDATE_TOKEN}}},
            PHONE: {"start": {"token": START_TOKEN, "home": "legacy", "environment": "production"}, "updates": {}},
        }
    }
    env.live = env.new_live()
    stored = env.live._devices
    assert stored[ANDROID] == {"start": {"transport": "fcm", "home": "home-a"}, "updates": {}}
    assert stored[PHONE]["start"]["token"] == START_TOKEN
