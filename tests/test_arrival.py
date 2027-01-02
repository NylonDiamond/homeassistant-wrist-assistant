"""Unit tests for arriving home (``arrival.py`` and the kind ``arrival`` of
``live_activities.py``).

Covered: what can be on the card and what is guessed, picking, the switch kept
per device and on disk, permissions, one card for each coming home, the test
card, the card's start push with an alert, the fall back to a notification
when no Live Activity can start, its updates, both ways it ends and Done, and
above all that one action alone never opens or unlocks anything.
"""

from __future__ import annotations

import asyncio
import sys
import types

import pytest
from test_http_actions_store import FakeStore
from test_live_activities import (
    OTHER_PHONE,
    PHONE,
    START_TOKEN,
    UPDATE_TOKEN,
    Env,
    _load_into_pkg,
    _stub,
    loaded_modules,
)

GARAGE = "cover.garage_door"
LOCK = "lock.front_door"
PORCH = "light.porch"


def _user(user_id: str, refused=(), active: bool = True):
    permissions = types.SimpleNamespace(check_entity=lambda entity_id, _policy: entity_id not in refused)
    return types.SimpleNamespace(id=user_id, is_active=active, permissions=permissions)


class States:
    def __init__(self, hooks) -> None:
        self._hooks = hooks

    def get(self, entity_id: str):
        view = self._hooks.states.get(entity_id)
        if view is None:
            return None
        return types.SimpleNamespace(entity_id=entity_id, state=view.state, attributes=view.attributes)

    def async_all(self, domain: str):
        return [self.get(one) for one in self._hooks.states if one.startswith(f"{domain}.")]


class Home(Env):
    """The Live Activities' test home with the arrivals beside them."""

    def __init__(self, timed, mod, arrival) -> None:
        super().__init__(timed, mod)
        self.arrival = arrival
        self.users = {"u1": _user("u1"), "u2": _user("u2")}

        async def get_user(user_id):
            return self.users.get(user_id)

        self.hass = types.SimpleNamespace(
            data={},
            states=States(self.hooks),
            auth=types.SimpleNamespace(async_get_user=get_user),
            config=types.SimpleNamespace(location_name="Maple Street"),
            async_create_task=lambda work, name=None: asyncio.get_running_loop().create_task(work, name=name),
        )
        self.entries: dict[str, types.SimpleNamespace] = {}
        sys.modules["homeassistant.helpers.entity_registry"].async_get = lambda _hass: types.SimpleNamespace(
            entities=self.entries
        )
        self.arrivals = self.new_arrivals()
        self.hooks.set_state(GARAGE, "closed", {"friendly_name": "Garage Door", "device_class": "garage"})
        self.hooks.set_state(LOCK, "locked", {"friendly_name": "Front Door"})
        self.hooks.set_state(PORCH, "off", {"friendly_name": "Porch Light"})
        self.hooks.set_state("light.kitchen", "off", {"friendly_name": "Kitchen"})
        self.hooks.set_state("zone.home", "0", {"latitude": 40.5, "longitude": -105.25, "radius": 80})

    def new_arrivals(self):
        return self.arrival.Arrivals(self.hass, now=lambda: self.clock.t)

    def get(self, device: str = PHONE, user: str | None = "u1"):
        return asyncio.run(self.arrivals.async_get(device, user))

    def set(self, on=None, things=None, device: str = PHONE, user: str | None = "u1"):
        return asyncio.run(self.arrivals.async_set(device, user, on, things))

    def here(self, test=None, device: str = PHONE, user: str | None = "u1"):
        reply = asyncio.run(self.arrivals.async_here(device, user, test, self.live))
        self.hooks.drain()
        return reply

    def no(self, call, code: str) -> None:
        with pytest.raises(self.arrival.ArrivalError) as err:
            call()
        assert err.value.code == code

    @property
    def card(self) -> str:
        return self.mod.arrival_id(PHONE)

    def press(self, action: str, thing: str | None = None, device: str = PHONE, user: str | None = "u1") -> None:
        body = {"entity_id": self.card, "action": action}
        if thing is not None:
            body["thing"] = thing
        asyncio.run(self.live.async_action(device, user, body, "ctx"))
        self.hooks.drain()

    def arrive(self) -> None:
        """Home, with the card on the iPhone and its token here."""
        self.put_start()
        self.set(on=True)
        assert self.here()["shown"] == "activity"
        self.put_update(self.card)
        self.hooks.sent.clear()

    def calls(self) -> list[tuple[str, str, str]]:
        return [(domain, service, data["entity_id"]) for domain, service, data, _ctx in self.hooks.calls]


@pytest.fixture
def home():
    with loaded_modules() as (timed, mod):
        _stub("homeassistant.auth")
        _stub("homeassistant.auth.permissions")
        _stub("homeassistant.auth.permissions.const", POLICY_READ="read", POLICY_CONTROL="control")
        _stub("homeassistant.helpers.entity_registry", async_get=None)
        sys.modules["homeassistant.helpers"].entity_registry = sys.modules["homeassistant.helpers.entity_registry"]
        yield Home(timed, mod, _load_into_pkg("arrival"))


def picked(reply) -> list[str]:
    return [row["entity_id"] for row in reply["things"] if row["picked"]]


# ── what is on the card ───────────────────────────────────────────────


def test_the_garage_the_front_door_and_the_porch_light_are_guessed(home) -> None:
    home.hooks.set_state("lock.back_door", "locked", {"friendly_name": "Back Door"})
    home.hooks.set_state("cover.blind", "closed", {"friendly_name": "Blind", "device_class": "blind"})
    reply = home.get()
    assert reply["on"] is False
    assert picked(reply) == [GARAGE, LOCK, PORCH]
    assert [row["kind"] for row in reply["things"]] == ["garage", "door", "door", "light", "light"]
    assert reply["things"][0] == {
        "entity_id": GARAGE,
        "name": "Garage Door",
        "domain": "cover",
        "device_class": "garage",
        "kind": "garage",
        "picked": True,
    }
    assert reply["home"] == {"latitude": 40.5, "longitude": -105.25, "radius": 80.0}


def test_no_light_is_guessed_when_no_name_points_at_one(home) -> None:
    del home.hooks.states[PORCH]
    assert picked(home.get()) == [GARAGE, LOCK]


def test_a_switch_is_a_light_only_by_its_name(home) -> None:
    kind = home.arrival.thing_kind
    assert kind("switch.a", None, "Driveway Lights") == "light"
    assert kind("switch.a", None, "Flight Pump") is None
    assert kind("cover.a", "gate", "Gate") == "garage"
    assert kind("cover.a", "door", "Patio") == "door"
    assert kind("cover.a", None, "Patio") is None


def test_hidden_disabled_and_settings_are_left_out(home) -> None:
    for entity_id, key in ((PORCH, "hidden_by"), (LOCK, "disabled_by"), (GARAGE, "entity_category")):
        entry = types.SimpleNamespace(entity_id=entity_id, disabled_by=None, hidden_by=None, entity_category=None)
        setattr(entry, key, "config")
        home.entries[entity_id] = entry
    assert [row["entity_id"] for row in home.get()["things"]] == ["light.kitchen"]


def test_picking_is_kept_per_device_and_on_disk(home) -> None:
    home.set(on=True, things=["light.kitchen", LOCK])
    home.arrivals = home.new_arrivals()
    reply = home.get()
    assert reply["on"] is True
    assert picked(reply) == [LOCK, "light.kitchen"]
    other = home.get(OTHER_PHONE, "u2")
    assert other["on"] is False
    assert picked(other) == [GARAGE, LOCK, PORCH]
    # Nothing picked stays nothing, not the guess again.
    assert picked(home.set(things=[])) == []
    asyncio.run(home.arrivals.drop_device(PHONE))
    assert home.get()["on"] is False
    assert PHONE not in FakeStore.files["wrist_assistant.arrival"]["devices"]


def test_what_cannot_be_picked(home) -> None:
    home.hooks.set_state("lock.a", "locked", {"friendly_name": "A"})
    home.no(lambda: home.set(things=[GARAGE, LOCK, PORCH, "lock.a"]), "invalid")
    home.no(lambda: home.set(things=["climate.hall"]), "not_found")
    home.no(lambda: home.set(things="x"), "invalid")
    home.no(lambda: home.set(on="yes"), "invalid")


def test_only_what_the_person_may_control(home) -> None:
    home.users["u1"] = _user("u1", refused={LOCK, "zone.home"})
    reply = home.get()
    assert LOCK not in [row["entity_id"] for row in reply["things"]]
    assert reply["home"] is None
    home.no(lambda: home.set(things=[LOCK]), "not_found")
    home.users["u1"] = _user("u1", active=False)
    home.no(home.get, "not_permitted")


def test_a_right_lost_after_picking_takes_the_thing_off_the_card(home) -> None:
    home.put_start()
    home.set(on=True, things=[GARAGE, LOCK])
    home.users["u1"] = _user("u1", refused={LOCK})
    home.here()
    things = home.live.run_of(home.card)["content"]["things"]
    assert [row["entity_id"] for row in things] == [GARAGE]


# ── coming home ───────────────────────────────────────────────────────


def test_the_card_starts_with_its_facts_and_an_alert(home) -> None:
    home.put_start()
    home.set(on=True)
    assert home.here() == {"shown": "activity", "card": home.card}
    (device, token, _env, _relay, priority, live), = home.hooks.sent
    assert (device, token, priority, live["event"]) == (PHONE, START_TOKEN, 10, "start")
    assert live["attributes"]["kind"] == "arrival"
    assert live["attributes"]["entity_id"] == home.card
    assert live["attributes"]["name"] == "Maple Street"
    assert live["alert"] == {
        "title": "Welcome home",
        "body": "Garage Door closed · Front Door locked · Porch Light is off",
    }
    content = live["content_state"]
    assert content["ends_at"] - content["started_at"] == 600
    assert [(row["kind"], row["state"]) for row in content["things"]] == [
        ("garage", "closed"),
        ("door", "locked"),
        ("light", "off"),
    ]
    assert PHONE not in home.card


def test_off_shows_nothing_and_says_so(home) -> None:
    home.put_start()
    assert home.here() == {"shown": "off"}
    assert home.hooks.sent == []


def test_one_card_for_each_coming_home(home) -> None:
    home.arrive()
    # The same ask again, as after a lost reply, gets the same answer.
    home.clock.run_due(home.clock.t + 10)
    assert home.here()["shown"] == "activity"
    home.clock.run_due(home.clock.t + 60)
    assert home.here() == {"shown": "recent"}
    assert [live["event"] for *_rest, live in home.hooks.sent] == []
    home.clock.run_due(home.clock.t + 600)
    home.hooks.sent.clear()
    assert home.here()["shown"] == "activity"


def test_try_it_now_always_shows_one(home) -> None:
    home.put_start()
    assert home.here(test=True)["shown"] == "activity"
    assert home.here(test=True)["shown"] == "activity"
    home.set(on=True)
    # A test does not use up the real one.
    assert home.here()["shown"] == "activity"
    home.set(things=[])
    home.no(lambda: home.here(test=True), "nothing")
    home.no(lambda: home.here(test="x"), "invalid")


def test_the_end_of_the_card_before_does_not_end_the_new_one(home) -> None:
    home.arrive()
    home.here(test=True)
    # Two tokens, so their order does not matter.
    assert sorted(live["event"] for *_rest, live in home.hooks.sent) == ["end", "start"]
    home.put(PHONE, kind="update", entity_id=home.card, activity_id="act-1", token=None)
    home.put(PHONE, kind="update", entity_id=home.card, activity_id="act-2", token="dd" * 32)
    home.hooks.sent.clear()
    home.hooks.set_state(PORCH, "on")
    assert [(token, live["event"]) for _d, token, _e, _r, _p, live in home.hooks.sent] == [("dd" * 32, "update")]
    # Its own end counts.
    home.put(PHONE, kind="update", entity_id=home.card, activity_id="act-2", token=None)
    home.hooks.sent.clear()
    home.hooks.set_state(PORCH, "off")
    assert home.hooks.sent == []


def test_a_copy_that_ends_before_any_token_came_does_not_end_the_new_one(home) -> None:
    home.put_start()
    # Try It Now twice: the app ends the older of the two at once.
    home.here(test=True)
    home.here(test=True)
    home.put(PHONE, kind="update", entity_id=home.card, activity_id="act-1", token=None)
    home.put(PHONE, kind="update", entity_id=home.card, activity_id="act-2", token="dd" * 32)
    # Also when its end comes after the new one's token.
    home.put(PHONE, kind="update", entity_id=home.card, activity_id="act-1", token=None)
    home.hooks.sent.clear()
    home.hooks.set_state(PORCH, "on")
    assert [(token, live["event"]) for _d, token, _e, _r, _p, live in home.hooks.sent] == [("dd" * 32, "update")]


@pytest.mark.parametrize("first_hangs_up", [False, True])
@pytest.mark.parametrize("works", [False, True])
def test_an_ask_while_the_first_still_waits_gets_the_same_answer(home, first_hangs_up, works) -> None:
    home.put_start()
    home.set(on=True)
    send = home.hooks.send
    if not works:
        home.hooks.results[START_TOKEN] = home.mod.SendResult(False, "Unregistered", None, True)

    async def both():
        sending, relay = asyncio.Event(), asyncio.Event()

        async def slow(*args):
            sending.set()
            await relay.wait()
            return await send(*args)

        home.hooks.send = slow
        first = asyncio.create_task(home.arrivals.async_here(PHONE, "u1", None, home.live))
        await sending.wait()
        second = asyncio.create_task(home.arrivals.async_here(PHONE, "u1", None, home.live))
        await asyncio.sleep(0)
        if first_hangs_up:
            first.cancel()
        relay.set()
        return await asyncio.gather(first, second, return_exceptions=True)

    first, second = asyncio.run(both())
    home.hooks.drain()
    assert second["shown"] == ("activity" if works else "alert")
    assert ("things" in second) is not works
    assert isinstance(first, asyncio.CancelledError) if first_hangs_up else first == second
    assert [live["event"] for *_rest, live in home.hooks.sent] == ["start"]


def test_a_notification_nobody_heard_of_is_told_again(home) -> None:
    home.set(on=True)
    first = home.here()
    home.clock.run_due(home.clock.t + 300)
    assert first["shown"] == "alert" and home.here() == first


def test_a_notification_when_no_live_activity_can_start(home) -> None:
    home.set(on=True)
    reply = home.here()
    assert reply["shown"] == "alert"
    assert [row["entity_id"] for row in reply["things"]] == [GARAGE, LOCK, PORCH]
    assert home.hooks.sent == []
    # Its buttons work the same, with longer for the second one.
    home.press("ask", GARAGE)
    home.clock.run_due(home.clock.t + 40)
    home.press("open", GARAGE)
    assert home.calls() == [("cover", "open_cover", GARAGE)]


def test_a_start_the_relay_refuses_becomes_a_notification(home) -> None:
    home.put_start()
    home.set(on=True)
    home.hooks.results[START_TOKEN] = home.mod.SendResult(False, "Unregistered", None, True)
    assert home.here()["shown"] == "alert"


# ── opening takes two ─────────────────────────────────────────────────


@pytest.mark.parametrize("thing", [GARAGE, LOCK])
def test_one_action_alone_opens_nothing(home, thing) -> None:
    home.arrive()
    for action in home.mod.ACTIONS:
        if action in ("done", "dismiss"):
            continue
        # Each on a card of its own, as the very first action.
        home.here(test=True)
        home.hooks.calls.clear()
        try:
            home.press(action, thing)
        except home.mod.LiveError:
            pass
        assert not [call for call in home.calls() if call[1] in ("open_cover", "unlock", "toggle")], action


@pytest.mark.parametrize(("thing", "call"), [(GARAGE, ("cover", "open_cover")), (LOCK, ("lock", "unlock"))])
def test_asked_and_then_opened(home, thing, call) -> None:
    home.arrive()
    home.press("ask", thing)
    assert home.calls() == []
    home.clock.run_due(home.clock.t + 4)
    home.press("open", thing)
    assert home.calls() == [(*call, thing)]
    # One yes for one question.
    home.refused(lambda: home.press("open", thing), "ask_first")
    assert len(home.calls()) == 1


def test_a_yes_that_comes_late_or_for_another_thing_counts_for_nothing(home) -> None:
    home.arrive()
    home.refused(lambda: home.press("open", GARAGE), "ask_first")
    home.press("ask", GARAGE)
    home.refused(lambda: home.press("open", LOCK), "ask_first")
    # The wrong one used the question up.
    home.refused(lambda: home.press("open", GARAGE), "ask_first")
    home.press("ask", GARAGE)
    home.clock.run_due(home.clock.t + 11)
    home.refused(lambda: home.press("open", GARAGE), "ask_first")
    assert home.calls() == []


def test_a_question_does_not_outlive_a_restart(home) -> None:
    home.arrive()
    home.press("ask", GARAGE)
    asyncio.run(home.live.async_shutdown())
    home.live = home.new_live()
    assert "ask" not in home.live.run_of(home.card)["content"]
    home.refused(lambda: home.press("open", GARAGE), "ask_first")


def test_permission_is_looked_up_again_at_each_tap(home) -> None:
    home.arrive()
    home.press("ask", GARAGE)
    home.hooks.refused.add("u1")
    home.refused(lambda: home.press("open", GARAGE), "not_permitted")
    home.refused(lambda: home.press("close", GARAGE), "not_permitted")
    assert home.calls() == []


def test_another_device_or_another_thing_is_refused(home) -> None:
    home.arrive()
    home.refused(lambda: home.press("close", GARAGE, device=OTHER_PHONE, user="u2"), "not_permitted")
    home.refused(lambda: home.press("turn_on", "light.kitchen"), "not_found")
    home.refused(lambda: home.press("turn_on", GARAGE), "invalid")
    home.refused(lambda: home.press("plus15", GARAGE), "invalid")
    home.refused(lambda: home.press("close"), "not_found")


def test_closing_locking_and_lights_take_one_tap(home) -> None:
    home.arrive()
    home.press("close", GARAGE)
    home.press("close", LOCK)
    home.press("turn_on", PORCH)
    home.press("turn_off", PORCH)
    assert home.calls() == [
        ("cover", "close_cover", GARAGE),
        ("lock", "lock", LOCK),
        ("light", "turn_on", PORCH),
        ("light", "turn_off", PORCH),
    ]


# ── while it shows, and its end ───────────────────────────────────────


def test_the_question_is_not_pushed_back_but_its_end_is(home) -> None:
    home.arrive()
    home.press("ask", GARAGE)
    assert home.hooks.sent == []
    home.clock.run_due(home.clock.t + 11)
    (*_rest, live), = home.hooks.sent
    assert live["event"] == "update"
    assert "ask" not in live["content_state"]


def test_a_change_while_it_asks_keeps_the_question_short(home) -> None:
    home.arrive()
    home.press("ask", GARAGE)
    home.hooks.set_state(PORCH, "on")
    live = home.hooks.sent[-1][-1]
    assert live["content_state"]["ask"] == GARAGE
    assert live["stale_date"] == home.clock.t + 5


def test_another_button_takes_the_question_back(home) -> None:
    home.arrive()
    home.press("ask", GARAGE)
    home.press("turn_on", PORCH)
    assert "ask" not in home.live.run_of(home.card)["content"]
    home.refused(lambda: home.press("open", GARAGE), "ask_first")


def test_a_change_goes_to_the_card_at_once(home) -> None:
    home.arrive()
    home.hooks.set_state(PORCH, "on")
    (_device, token, _env, _relay, priority, live), = home.hooks.sent
    assert (token, priority, live["event"]) == (UPDATE_TOKEN, 10, "update")
    assert live["content_state"]["things"][2]["state"] == "on"


def test_a_door_that_did_not_move_puts_the_card_right(home) -> None:
    home.hooks.set_state(GARAGE, "open")
    home.arrive()
    home.press("close", GARAGE)
    home.press("turn_on", PORCH)
    home.hooks.set_state(PORCH, "on")
    home.hooks.sent.clear()
    home.clock.run_due(home.clock.t + 21)
    (*_rest, live), = home.hooks.sent
    assert live["content_state"]["things"][0]["state"] == "open"
    # Everything moved: nothing to put right.
    home.press("close", GARAGE)
    home.hooks.set_state(GARAGE, "closing")
    home.hooks.sent.clear()
    home.clock.run_due(home.clock.t + 21)
    assert home.hooks.sent == []


def test_it_leaves_after_ten_minutes(home) -> None:
    home.arrive()
    home.clock.run_due(home.clock.t + 599)
    assert home.live.run_of(home.card) is not None
    home.clock.run_due(home.clock.t + 2)
    assert home.live.run_of(home.card) is None
    (*_rest, live), = home.hooks.sent
    assert live["event"] == "end"
    assert live["dismissal_date"] <= home.clock.t


def test_it_leaves_a_minute_after_the_garage_closed_again(home) -> None:
    home.arrive()
    # Closed all along: that is no reason to leave.
    home.clock.run_due(home.clock.t + 120)
    assert home.live.run_of(home.card) is not None
    home.hooks.set_state(GARAGE, "open")
    home.hooks.set_state(GARAGE, "closed")
    home.clock.run_due(home.clock.t + 30)
    # Opened once more: it stays.
    home.hooks.set_state(GARAGE, "opening")
    home.clock.run_due(home.clock.t + 90)
    assert home.live.run_of(home.card) is not None
    home.hooks.set_state(GARAGE, "closed")
    home.clock.run_due(home.clock.t + 61)
    assert home.live.run_of(home.card) is None


def test_done_ends_it_at_once(home) -> None:
    home.arrive()
    home.press("done")
    assert home.live.run_of(home.card) is None
    assert home.hooks.sent[-1][-1]["event"] == "end"
    home.refused(lambda: home.press("ask", GARAGE), "not_live")


def test_a_restart_goes_on_with_it_or_takes_it_away(home) -> None:
    home.arrive()
    asyncio.run(home.live.async_shutdown())
    home.hooks.set_state(PORCH, "on")
    home.clock.scheduled.clear()
    home.live = home.new_live()
    assert home.hooks.sent[-1][-1]["content_state"]["things"][2]["state"] == "on"
    assert GARAGE in home.hooks.tracked
    asyncio.run(home.live.async_shutdown())
    home.clock.t += 700
    home.live = home.new_live()
    assert home.live.run_of(home.card) is None
    assert home.hooks.sent[-1][-1]["event"] == "end"


def test_a_removed_device_loses_its_card(home) -> None:
    home.arrive()
    home.live.drop_device(PHONE)
    assert home.live.run_of(home.card) is None


def test_the_other_kinds_go_on_as_before(home) -> None:
    home.arrive()
    home.timer_hooks.states["light.kitchen"] = "on"
    home.start_timer("light.kitchen", 15, "off")
    home.switch(GARAGE)
    assert home.live.run_of("light.kitchen")["kind"] == "timer"
    assert {GARAGE, PORCH} <= home.hooks.tracked
