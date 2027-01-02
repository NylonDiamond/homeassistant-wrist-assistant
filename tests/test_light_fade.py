"""Slow fades (``light_fade.py`` and its part of ``timed_actions.py``).

A small house stands in for Home Assistant: a clock, a scheduler and lamps that
answer as real ones do. A lamp may round what it is sent, answer late, have a
lowest level, be away, and keep its last level while it is off. What it says goes
to the timers as a state change does, so these tests see what a person would: the
lamp goes out, comes up, or is left as somebody set it.
"""

from __future__ import annotations

import asyncio
from typing import Any

import pytest
from test_http_actions_store import FakeStore
from test_timed_actions import KEY, NOW, FakeHooks, loaded_module

LAMP = "light.bedroom"
class Lamp:
    def __init__(self, level: int | None, **kw: Any) -> None:
        # What it gives now, and what it comes on with.
        self.level = level or 0
        self.memory = level or 255
        self.rounds = kw.get("rounds", lambda one: one)
        self.delay = kw.get("delay", 0.0)
        self.lowest = kw.get("lowest", 1)
        self.attrs: dict[str, Any] = {"supported_color_modes": kw.get("modes", ["brightness"])}
        self.attrs |= kw.get("attrs", {})
        self.away = False


class House(FakeHooks):
    """Lamps, a clock that moves and the timers over them."""

    def __init__(self, mod, lamps: dict[str, Lamp]) -> None:
        super().__init__(mod)
        self.lamps = lamps
        self.sent: list[tuple[float, str, Any]] = []
        self.levels: dict[str, list[tuple[float, int]]] = {one: [] for one in lamps}
        self.last: dict[str, Any] = {}
        self.pending: list[Any] = []
        self.timers: Any = None
        for entity_id in lamps:
            self._write(entity_id)

    # Home Assistant's side

    def _write(self, entity_id: str) -> tuple[str, dict[str, Any]]:
        lamp = self.lamps[entity_id]
        attrs = dict(lamp.attrs)
        if lamp.away:
            state = "unavailable"
        elif lamp.level > 0:
            state, attrs["brightness"] = "on", lamp.rounds(lamp.level)
        else:
            state = "off"
        self.states[entity_id], self.attrs[entity_id] = state, attrs
        return state, attrs

    def say(self, entity_id: str, *, by_hand: bool = False) -> None:
        """The lamp reports how it is now."""
        before, attrs_before = self.states.get(entity_id), self.attrs.get(entity_id)
        state, attrs = self._write(entity_id)
        if (state, attrs) != (before, attrs_before):
            self.levels[entity_id].append((self.t, self.lamps[entity_id].level))
            self.pending.append(
                lambda: self.timers.async_note_state(
                    entity_id, state, before, by_hand=by_hand, attrs=attrs, attrs_before=attrs_before
                )
            )

    def set(self, entity_id: str, level: int, **kw: Any) -> None:
        """Somebody, or the lamp by itself, changes it."""
        lamp = self.lamps[entity_id]
        if level:
            lamp.memory = level
        lamp.level = level
        self.say(entity_id, **kw)

    def _real(self, entity_id: str) -> list[str]:
        held = self.attrs[entity_id].get("entity_id")
        return [entity_id] if held is None else [lamp for one in held for lamp in self._real(one)]

    def call_by_hand(self, service: str, entity_id: str = LAMP, **data: Any) -> None:
        """Somebody calls it at Home Assistant: each lamp does it in its own time."""
        self.timers.note_call(service, {**data, "entity_id": [entity_id]})
        for one in self._real(entity_id):
            lamp = self.lamps[one]
            level = 0 if service == "turn_off" else data.get("brightness", lamp.memory)

            async def arrive(one: str = one, level: int = level) -> None:
                self.lamps[one].attrs |= {key: value for key, value in data.items() if key != "brightness"}
                self.set(one, level, by_hand=True)

            self.schedule(self.t + lamp.delay, arrive)

    async def _do(self, entity_id: str, service: str, data: dict[str, Any]) -> None:
        if self.fail_calls:
            raise self.mod.TimedActionError("failed", "no answer")
        self.timers.note_call(service, {**data, "entity_id": entity_id}, is_timers=True)
        self.sent.append((self.t, entity_id, data.get("brightness") if service == "turn_on" else "off"))
        for one in self._real(entity_id):
            lamp = self.lamps[one]
            if lamp.away:
                continue
            level = 0 if service == "turn_off" else max(lamp.lowest, data.get("brightness", lamp.memory))

            async def arrive(one: str = one, level: int = level) -> None:
                if "color_temp_kelvin" in data:
                    self.lamps[one].attrs |= {"color_temp_kelvin": data["color_temp_kelvin"], "color_mode": "color_temp"}
                self.set(one, level)

            if lamp.delay:
                self.schedule(self.t + lamp.delay, arrive)
            else:
                await arrive()
        if self.at_call is not None:
            self.at_call(entity_id)

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        await self._do(entity_id, service, {})

    async def call_with(self, entity_id: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        await self._do(entity_id, service, data)

    async def last_light(self, entity_id: str) -> dict[str, Any]:
        return self.last.get(entity_id, self.last)

    # The clock

    def restart(self) -> None:
        if self.timers is not None:
            self.timers.async_shutdown()
        self.scheduled.clear()
        self.pending.clear()
        self.timers = self.mod.TimedActions(object(), self)
        asyncio.run(self.timers.async_load())

    def run(self, seconds: float) -> None:
        asyncio.run(self._run(self.t + seconds))

    async def _run(self, until: float) -> None:
        while True:
            while self.pending:
                await self.pending.pop(0)()
            due = min(self.scheduled.items(), key=lambda one: (one[1][0], one[0]), default=None)
            if due is None or due[1][0] > until:
                break
            del self.scheduled[due[0]]
            self.t = max(self.t, due[1][0])
            await due[1][1]()
        self.t = until

    def start(self, minutes: int | None = 10, end: str = "off", entity: str = LAMP, fade: Any = 10, **kw: Any) -> None:
        asyncio.run(self.timers.async_start(entity, minutes, end, "u1", fade=fade, **kw))

    def change(self, entity: str = LAMP, **kw: Any) -> None:
        asyncio.run(self.timers.async_change(entity, "u1", **kw))

    @property
    def level(self) -> int:
        return self.lamps[LAMP].level

    @property
    def reasons(self) -> list[str]:
        return [one["reason"] for one in self.events]


@pytest.fixture
def house():
    with loaded_module() as mod:

        def make(level: int | None = 200, lamps: dict[str, Lamp] | None = None, **kw: Any) -> House:
            home = House(mod, lamps or {LAMP: Lamp(level, **kw)})
            home.restart()
            return home

        yield make


def _falls(levels: list[int]) -> bool:
    return all(later <= sooner for sooner, later in zip(levels, levels[1:], strict=False))


# ── out ───────────────────────────────────────────────────────────────


def test_it_goes_out_in_small_steps_and_is_off_at_the_time(house):
    home = house(200)
    home.start(10)
    home.run(599)
    levels = [level for _, _, level in home.sent]
    assert _falls(levels) and levels[-1] <= 6 and home.states[LAMP] == "on"
    assert all(a - b <= 4 for a, b in zip([200, *levels], levels, strict=False))
    times = [at for at, _, _ in home.sent]
    assert all(b - a >= 5 for a, b in zip(times, times[1:], strict=False)) and len(times) <= 101
    home.run(1)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


def test_halfway_it_is_half_as_bright(house):
    home = house(200)
    home.start(60)
    home.run(1800)
    assert abs(home.level - 100) <= 3
    assert home.timers.snapshot()[LAMP]["fade"] == 60


@pytest.mark.parametrize(
    "rounds",
    [
        lambda one: round(round(one / 2.55) * 2.55),
        lambda one: round(one / 255 * 31) * 8,
        lambda one: max(1, one - 2),
    ],
)
def test_a_lamp_that_rounds_what_it_was_sent_is_nobody(house, rounds):
    home = house(200, rounds=rounds)
    home.start(5)
    home.run(300)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


@pytest.mark.parametrize("delay", [3, 12, 25])
def test_a_slow_lamp_that_reports_late_is_nobody(house, delay):
    home = house(255, delay=delay)
    home.start(5)
    home.run(300 + delay)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


def test_a_lamp_that_cannot_go_so_low_still_goes_out(house):
    home = house(200, lowest=40)
    home.start(10)
    home.run(600)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


def test_a_lamp_that_takes_a_level_and_then_says_its_lowest_still_goes_out(house):
    home = house(200)
    home.start(10)
    home.run(540)
    # Sent about 20: it says so, and a second later that it stays at 26.
    for _ in range(5):
        home.set(LAMP, 26)
        home.run(6)
    home.run(60)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


# ── somebody else wins ───────────────────────────────────────────────


@pytest.mark.parametrize("by_hand", [True, False])
def test_a_level_somebody_sets_ends_it_and_stays(house, by_hand):
    home = house(200)
    home.start(10)
    home.run(300)
    home.set(LAMP, 180, by_hand=by_hand)
    home.run(600)
    assert home.level == 180 and home.reasons == ["changed"] and home.timers.snapshot() == {}
    # And it stays the level of the lamp.
    home.set(LAMP, 0)
    home.run(60)
    home.set(LAMP, 180)
    home.run(60)
    assert home.level == 180


def test_a_small_change_by_a_person_ends_it_too(house):
    home = house(200)
    home.start(10)
    home.run(300)
    home.set(LAMP, home.level + 3, by_hand=True)
    home.run(600)
    assert home.states[LAMP] == "on" and home.reasons == ["changed"]


def test_the_word_of_a_call_from_before_the_start_ends_nothing(house):
    home = house(200)
    home.start(10)
    home.run(2)
    home.set(LAMP, 198, by_hand=True)
    home.run(600)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


def test_another_color_ends_it_and_a_rounded_one_does_not(house):
    home = house(200, attrs={"xy_color": (0.46, 0.41), "color_mode": "xy"}, modes=["xy"])
    home.start(10)
    home.run(200)
    home.lamps[LAMP].attrs["xy_color"] = (0.45, 0.405)
    home.say(LAMP)
    home.run(100)
    assert LAMP in home.timers.snapshot()
    home.lamps[LAMP].attrs["xy_color"] = (0.17, 0.05)
    home.say(LAMP)
    home.run(600)
    assert home.reasons == ["changed"] and home.states[LAMP] == "on"


def test_turned_off_by_hand_it_keeps_its_level_for_the_next_time(house):
    home = house(200)
    home.start(10)
    home.run(300)
    home.set(LAMP, 0, by_hand=True)
    home.run(900)
    assert home.reasons == ["already_there"] and home.states[LAMP] == "off"
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


# ── a restart, and a lamp that is away ───────────────────────────────


def test_after_a_restart_it_goes_on_where_it_should_be(house):
    home = house(200)
    home.start(10)
    home.run(200)
    home.timers.async_shutdown()
    home.t += 200
    home.restart()
    home.run(1)
    assert abs(home.level - 200 * 199 / 600) <= 4
    home.run(199)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]
    home.run(60)
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


def test_a_time_that_was_up_during_a_restart_turns_it_off_and_keeps_the_level(house):
    home = house(200)
    home.start(10)
    home.run(300)
    home.timers.async_shutdown()
    home.t += 900
    home.restart()
    home.run(60)
    assert home.states[LAMP] == "off"
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


def test_a_level_set_during_a_restart_stays(house):
    home = house(100)
    home.start(10)
    home.run(300)
    home.timers.async_shutdown()
    home.set(LAMP, 180)
    home.restart()
    home.run(600)
    assert home.level == 180 and home.reasons == ["changed"]


@pytest.mark.parametrize("is_late", [False, True])
def test_a_lamp_at_full_after_a_restart_had_no_power_and_goes_on_out(house, is_late):
    """Home Assistant and the lamp lose power: the lamp comes on as bright as can be,
    before Home Assistant is back or after."""
    home = house(100)
    home.start(10)
    home.run(300)
    home.timers.async_shutdown()
    lamp = home.lamps[LAMP]
    if is_late:
        lamp.away = True
        home._write(LAMP)
        home.restart()
        home.run(20)
        lamp.away = False
    home.set(LAMP, 255)
    if not is_late:
        home.restart()
    home.run(1)
    assert home.level <= 52
    home.run(300)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]
    home.run(60)
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 100


@pytest.mark.parametrize("back", [60, 255])
def test_a_lamp_that_was_away_goes_on_where_it_should_be(house, back):
    home = house(200)
    home.start(10)
    home.run(200)
    home.lamps[LAMP].away = True
    home.say(LAMP)
    home.run(200)
    home.lamps[LAMP].away = False
    home.set(LAMP, back)
    home.run(10)
    assert abs(home.level - 200 * 195 / 600) <= 6
    home.run(190)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


def test_a_lamp_that_is_away_when_the_time_is_up_goes_off_once_it_is_back(house):
    home = house(200)
    home.start(5)
    home.run(290)
    home.lamps[LAMP].away = True
    home.say(LAMP)
    home.run(40)
    assert home.events == []
    home.lamps[LAMP].away = False
    home.say(LAMP)
    home.run(120)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


def test_steps_that_fail_are_made_up_for(house):
    home = house(200)
    home.start(10)
    home.run(100)
    home.fail_calls = True
    home.run(200)
    home.fail_calls = False
    home.run(10)
    assert abs(home.level - 97) <= 4


# ── after it ──────────────────────────────────────────────────────────


def _after_a_fade(home) -> None:
    home.start(10)
    home.run(700)
    assert home.states[LAMP] == "off" and home.lamps[LAMP].memory <= 8


def test_the_next_time_it_comes_on_as_bright_as_it_was(house):
    home = house(200)
    _after_a_fade(home)
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200
    assert "lamps" not in FakeStore.files[KEY]
    # Once: a faint level later is what somebody wants.
    home.set(LAMP, 0)
    home.run(60)
    home.set(LAMP, 3)
    home.run(60)
    assert home.level == 3


def test_it_comes_on_as_bright_as_it_was_also_after_a_restart(house):
    home = house(200)
    _after_a_fade(home)
    home.restart()
    home.run(60)
    assert home.states[LAMP] == "off"
    home.call_by_hand("toggle")
    home.run(5)
    assert home.level == 200


def test_a_level_somebody_asks_for_stays_however_faint(house):
    home = house(200)
    _after_a_fade(home)
    home.call_by_hand("turn_on", brightness=3)
    home.run(60)
    assert home.level == 3
    # And the next time, as it is theirs now.
    home.call_by_hand("turn_off")
    home.run(60)
    home.call_by_hand("turn_on")
    home.run(60)
    assert home.level == 3


@pytest.mark.parametrize("seconds", [0, 40])
@pytest.mark.parametrize("level", [3, 8])
def test_a_lamp_that_comes_on_without_a_call_is_left_as_it_is(house, seconds, level):
    """A late word, a poll, the switch at the wall, a scene of the bridge."""
    home = house(200)
    home.start(10)
    home.run(601 + seconds)
    home.set(LAMP, level, by_hand=bool(seconds))
    home.run(300)
    assert home.level == level and home.sent[-1][2] == "off"
    home.restart()
    home.run(300)
    assert home.level == level


@pytest.mark.parametrize("seconds", [5, 100])
@pytest.mark.parametrize("data", [{}, {"color_temp_kelvin": 2200}, {"rgb_color": [255, 0, 0]}])
def test_a_lamp_that_is_on_and_faint_already_is_not_raised_by_a_call(house, seconds, data):
    """On at the wall at three in the morning, and then only another color."""
    home = house(200)
    home.start(10)
    home.run(601 + seconds)
    home.set(LAMP, 3)
    home.run(60)
    home.call_by_hand("turn_on", **data)
    home.run(60)
    assert home.level == 3
    # It was seen on, so that is how it is now.
    home.call_by_hand("turn_off")
    home.run(60)
    home.call_by_hand("turn_on")
    home.run(60)
    assert home.level == 3


def test_a_call_while_it_is_away_forgets_nothing_and_raises_nothing(house):
    home = house(200)
    _after_a_fade(home)
    home.lamps[LAMP].away = True
    home.say(LAMP)
    home.timers.note_call("turn_on", {"entity_id": LAMP})
    home.lamps[LAMP].away = False
    home.say(LAMP)
    home.run(5)
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


def test_a_call_long_before_it_comes_on_did_not_turn_it_on(house):
    home = house(200)
    _after_a_fade(home)
    home.timers.note_call("turn_on", {"entity_id": LAMP})
    home.run(30)
    home.set(LAMP, 3)
    home.run(60)
    assert home.level == 3


def test_a_toggle_that_turns_it_off_asks_for_nothing(house):
    home = house(200)
    _after_a_fade(home)
    home.set(LAMP, 3)
    home.timers.note_call("toggle", {"entity_id": [LAMP]})
    home.set(LAMP, 0)
    home.run(1)
    home.set(LAMP, 3)
    home.run(60)
    assert home.level == 3


def test_a_color_somebody_asks_for_is_not_undone(house):
    home = house(200, modes=["color_temp"], attrs={"color_mode": "color_temp", "color_temp_kelvin": 4000})
    _after_a_fade(home)
    home.call_by_hand("turn_on", color_temp_kelvin=2200)
    home.lamps[LAMP].attrs["color_temp_kelvin"] = 2200
    home.run(5)
    assert home.level == 200 and home.attrs[LAMP]["color_temp_kelvin"] == 2200


def _highest_after(home, at: float, lamp: str = LAMP) -> int:
    return max((level for when, level in home.levels[lamp] if when > at), default=0)


@pytest.mark.parametrize("delay", [0, 4, 20])
def test_on_at_seven_set_while_it_goes_out_leaves_the_night_dark(house, delay):
    home = house(200, delay=delay)
    home.start(60)
    home.run(1800)
    was = home.level
    home.start(480, "on", fade=30)
    at = home.t
    home.run(450 * 60 - 5)
    assert home.states[LAMP] == "off" and _highest_after(home, at) <= was
    home.run(1805 + delay)
    assert home.level == 200


def test_a_lamp_that_has_its_own_way_to_come_on_is_left_alone(house):
    home = house(200)
    _after_a_fade(home)
    home.set(LAMP, 255)
    home.run(60)
    assert home.level == 255
    home.set(LAMP, 3)
    home.run(60)
    assert home.level == 3


def test_a_late_word_after_it_went_out_does_not_light_the_room(house):
    home = house(200)
    home.start(10)
    home.run(601)
    home.lamps[LAMP].level = 3
    home.say(LAMP)
    home.run(5)
    home.set(LAMP, 0)
    home.run(120)
    assert home.states[LAMP] == "off" and all(level in ("off",) or level <= 200 for _, _, level in home.sent)
    assert home.sent[-1][2] == "off"


def test_cancel_gives_the_level_back_also_after_a_second_change(house):
    home = house(200)
    home.start(10)
    home.run(300)
    home.change(minutes=20)
    home.run(300)
    assert 60 < home.level < 90
    home.start(30)
    home.run(600)
    home.change(end="cancel")
    home.run(5)
    assert home.level == 200 and home.timers.snapshot() == {} and home.reasons[-1] == "cancelled"


def test_an_ordinary_timer_in_its_place_gives_the_level_back(house):
    home = house(200)
    home.start(10)
    home.run(300)
    home.start(30, fade=None)
    home.run(5)
    assert home.level == 200 and "fade" not in home.timers.snapshot()[LAMP]


def test_more_time_goes_on_from_where_it_is(house):
    home = house(200)
    home.start(10)
    home.run(300)
    before = home.level
    home.change(minutes=20)
    home.run(10)
    assert abs(home.level - before) <= 3
    home.run(590)
    assert abs(home.level - before / 2) <= 3
    assert home.timers.snapshot()[LAMP]["fade"] == 20


def test_now_turns_it_off_and_keeps_the_level(house):
    home = house(200)
    home.start(10)
    home.run(300)
    home.change(end="now")
    home.run(60)
    assert home.states[LAMP] == "off"
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


def test_a_light_that_is_off_comes_on_first(house):
    home = house(None)
    home.lamps[LAMP].memory = 120
    home.start(10)
    home.run(60)
    assert 100 < home.level < 120
    home.run(541)
    assert home.states[LAMP] == "off"


# ── up ────────────────────────────────────────────────────────────────


def test_it_comes_up_over_the_last_part_and_is_full_at_the_time(house):
    home = house(None)
    home.last = {"brightness": 180}
    home.start(60, "on", fade=30)
    home.run(1795)
    assert home.states[LAMP] == "off" and home.sent == []
    home.run(10)
    assert home.states[LAMP] == "on" and home.level <= 6
    home.run(900)
    assert abs(home.level - 90) <= 4 and home.timers.snapshot()[LAMP]["fade"] == 30
    home.run(895)
    assert home.level == 180 and home.reasons == ["time_up"]


def test_a_level_nobody_knows_is_all_of_it(house):
    home = house(None)
    home.start(5, "on", fade=5)
    home.run(300)
    assert home.level == 255


def test_a_light_that_is_on_goes_off_now_and_comes_back_as_it_was(house):
    home = house(140)
    home.start(20, "on", fade=10)
    home.run(5)
    assert home.states[LAMP] == "off"
    home.run(1195)
    assert home.level == 140


def test_it_starts_warm_and_ends_in_its_own_white(house):
    white = {"min_color_temp_kelvin": 2000, "max_color_temp_kelvin": 6500}
    home = house(None, modes=["color_temp", "xy"], attrs=white)
    home.last = {"brightness": 200, "color_temp_kelvin": 4000, "color_mode": "color_temp"}
    home.start(10, "on", fade=10)
    home.run(6)
    assert 2150 <= home.attrs[LAMP]["color_temp_kelvin"] <= 2300
    home.run(300)
    assert 3000 <= home.attrs[LAMP]["color_temp_kelvin"] <= 3200
    home.run(300)
    assert home.attrs[LAMP]["color_temp_kelvin"] == 4000 and home.reasons == ["time_up"]


def test_a_light_with_a_color_of_its_own_keeps_it(house):
    home = house(None, modes=["color_temp", "xy"])
    home.last = {"brightness": 200, "color_mode": "xy", "xy_color": (0.2, 0.1)}
    home.start(10, "on", fade=10)
    home.run(600)
    assert "color_temp_kelvin" not in home.attrs[LAMP]


def test_turned_off_while_it_comes_up_it_stays_off_and_is_itself_the_next_time(house):
    home = house(None)
    home.last = {"brightness": 200}
    home.start(10, "on", fade=10)
    home.run(300)
    home.set(LAMP, 0)
    home.run(600)
    assert home.states[LAMP] == "off" and home.reasons == ["changed"]
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


def test_set_brighter_while_it_comes_up_it_stays_so(house):
    home = house(None)
    home.start(10, "on", fade=10)
    home.run(300)
    home.set(LAMP, 255)
    home.run(600)
    assert home.level == 255 and home.reasons == ["changed"]


def test_cancelled_while_it_comes_up_it_stays_as_it_is(house):
    home = house(None)
    home.start(10, "on", fade=10)
    home.run(300)
    level = home.level
    home.change(end="cancel")
    home.run(600)
    assert home.level == level


def test_a_lamp_that_first_comes_on_as_it_was_last_still_comes_up(house):
    home = house(None)
    home.last = {"brightness": 200}
    home.start(10, "on", fade=10)
    home.run(1)
    home.set(LAMP, 200)
    home.run(1)
    home.set(LAMP, 3)
    home.run(298)
    assert abs(home.level - 100) <= 4
    home.run(300)
    assert home.level == 200 and home.reasons == ["time_up"]


@pytest.mark.parametrize("at", [100, 400])
def test_a_restart_on_the_way_up_goes_on(house, at):
    home = house(None)
    home.last = {"brightness": 200}
    home.start(20, "on", fade=10)
    home.run(600 + at)
    home.timers.async_shutdown()
    home.t += 60
    home.restart()
    home.run(1)
    assert abs(home.level - 200 * (at + 61) / 600) <= 5
    home.run(539 - at)
    assert home.level == 200


def test_up_after_out_ends_at_the_level_from_before_both(house):
    home = house(200)
    _after_a_fade(home)
    home.last = {"brightness": 3}
    home.start(30, "on", fade=10)
    home.run(1800)
    assert home.level == 200


def test_a_short_time_is_all_of_the_way(house):
    home = house(None)
    home.start(5, "on", fade=30)
    home.run(150)
    assert abs(home.level - 127) <= 5


# ── a group ───────────────────────────────────────────────────────────


ALL, A, B = "light.all", "light.a", "light.b"


def _groups(home) -> None:
    """A group's own state from its lamps, as Home Assistant makes it."""
    plain, say = home._write, home.say
    groups = [one for one, lamp in home.lamps.items() if "entity_id" in lamp.attrs]

    def write(entity_id: str):
        if entity_id in groups:
            lit = [home.lamps[one].level for one in home._real(entity_id) if home.lamps[one].level > 0]
            home.lamps[entity_id].level = round(sum(lit) / len(lit)) if lit else 0
        return plain(entity_id)

    def both(entity_id: str, **kw: Any) -> None:
        say(entity_id, **kw)
        for one in groups if entity_id not in groups else ():
            say(one, **kw)

    home._write, home.say = write, both
    for one in groups:
        home.say(one)


def _lamps(a: int, b: int, **kw: Any) -> dict[str, Lamp]:
    return {A: Lamp(a, **kw), B: Lamp(b, **kw), ALL: Lamp(0, attrs={"entity_id": [A, B]})}


def _never_rises(home, *lamps: str) -> bool:
    return all(_falls([level for _, level in home.levels[one]]) for one in lamps)


@pytest.mark.parametrize("delay", [0, 4])
@pytest.mark.parametrize("is_restarted", [False, True])
def test_each_lamp_of_a_group_goes_out_from_its_own_level_and_has_it_back(house, delay, is_restarted):
    home = house(lamps=_lamps(248, 26, delay=delay))
    _groups(home)
    home.start(10, entity=ALL)
    home.run(300)
    assert abs(home.lamps[A].level - 124) <= 6 and abs(home.lamps[B].level - 13) <= 3
    if is_restarted:
        home.restart()
    home.run(310)
    assert home.states[A] == home.states[B] == "off" and home.reasons == ["time_up"]
    assert _never_rises(home, A, B) and home.levels[B][0][1] <= 26
    # One by itself, and then the other: each has its own.
    home.call_by_hand("turn_on", B)
    home.run(60)
    assert home.lamps[B].level == 26 and home.lamps[A].level == 0
    home.call_by_hand("turn_off", ALL)
    home.run(60)
    home.call_by_hand("turn_on", ALL)
    home.run(60)
    assert home.lamps[A].level == 248 and home.lamps[B].level == 26


def test_each_lamp_of_a_group_has_its_own_white_back(house):
    home = house(lamps=_lamps(200, 100, modes=["color_temp"]))
    for one, white in ((A, 4000), (B, 2700)):
        home.lamps[one].attrs |= {"color_mode": "color_temp", "color_temp_kelvin": white}
        home._write(one)
    _groups(home)
    home.start(10, entity=ALL)
    home.run(300)
    home.change(ALL, end="cancel")
    home.run(20)
    assert [(home.lamps[one].level, home.attrs[one]["color_temp_kelvin"]) for one in (A, B)] == [(200, 4000), (100, 2700)]


def test_a_group_with_a_lamp_off_does_not_turn_that_on(house):
    home = house(lamps=_lamps(200, 0))
    _groups(home)
    home.start(5, entity=ALL)
    home.run(299)
    assert home.levels[B] == []
    home.run(1)
    assert home.states[A] == "off"


def test_a_group_in_a_group_is_its_real_lamps(house):
    inner = Lamp(0, attrs={"entity_id": [A, B, "light.house"]})
    home = house(lamps={A: Lamp(200), B: Lamp(0), "light.c": Lamp(100), "light.inner": inner, "light.house": Lamp(0)})
    home.lamps["light.house"].attrs["entity_id"] = ["light.inner", "light.c", A]
    home._real = lambda one: {"light.house": [A, B, "light.c"], "light.inner": [A, B]}.get(one, [one])
    _groups(home)
    home.start(5, entity="light.house")
    home.run(295)
    assert home.levels[B] == [] and {one for _, one, _ in home.sent} == {A, "light.c"}
    home.run(10)
    assert home.states[A] == home.states["light.c"] == "off"


@pytest.mark.parametrize("delay", [0, 3])
@pytest.mark.parametrize("entity", [ALL, LAMP])
def test_off_in_the_middle_of_a_step_turns_nothing_on_again(house, delay, entity):
    home = house(lamps=_lamps(200, 150, delay=delay) | {LAMP: Lamp(200, delay=delay)})
    _groups(home)
    home.start(10, entity=entity)
    home.run(300)
    calls = []

    def off(one: str) -> None:
        home.at_call = None
        calls.append(one)
        home.call_by_hand("turn_off", entity)

    home.at_call = off
    home.run(60)
    at = home.t - 40
    assert calls and home.reasons == ["already_there"]
    assert all(home.states[one] == "off" and _highest_after(home, at, one) == 0 for one in home._real(entity))


def test_a_group_that_comes_on_first_has_each_lamp_at_its_own_level(house):
    home = house(lamps=_lamps(200, 40))
    _groups(home)
    home.start(10, entity=ALL)
    home.run(700)
    home.start(10, entity=ALL)
    home.run(1)
    assert home.lamps[A].level == 200 and home.lamps[B].level == 40
    home.run(300)
    assert abs(home.lamps[A].level - 100) <= 6 and abs(home.lamps[B].level - 20) <= 4
    home.run(700)
    home.call_by_hand("turn_on", ALL)
    home.run(5)
    assert home.lamps[A].level == 200 and home.lamps[B].level == 40


def test_a_lamp_somebody_turns_off_leaves_the_others_their_way(house):
    home = house(lamps=_lamps(200, 150))
    _groups(home)
    home.start(10, entity=ALL)
    home.run(300)
    home.call_by_hand("turn_off", B)
    home.run(150)
    assert home.states[B] == "off" and abs(home.lamps[A].level - 50) <= 5
    home.run(160)
    assert home.states[A] == "off" and home.reasons == ["time_up"]


def test_a_level_somebody_gives_one_lamp_ends_it_for_the_group(house):
    home = house(lamps=_lamps(200, 150))
    _groups(home)
    home.start(10, entity=ALL)
    home.run(300)
    home.call_by_hand("turn_on", B, brightness=255)
    home.run(600)
    assert home.lamps[B].level == 255 and 80 < home.lamps[A].level < 110 and home.reasons == ["changed"]


def test_a_lamp_that_misses_its_first_on_comes_up_with_the_rest(house):
    home = house(lamps=_lamps(0, 0))
    home.last = {A: {"brightness": 200}, B: {"brightness": 60}}
    _groups(home)
    home.start(10, "on", entity=ALL, fade=10)
    home.lamps[B].away = True
    home.run(30)
    home.lamps[B].away = False
    home.run(270)
    assert abs(home.lamps[A].level - 100) <= 5 and abs(home.lamps[B].level - 30) <= 4
    home.run(301)
    assert home.lamps[A].level == 200 and home.lamps[B].level == 60 and home.reasons == ["time_up"]


def test_a_lamp_that_is_off_at_the_end_is_called_but_not_one_somebody_turned_off(house):
    for by_hand in (False, True):
        home = house(lamps=_lamps(0, 0))
        home.last = {"brightness": 200}
        _groups(home)
        home.start(10, "on", entity=ALL, fade=10)
        home.run(597)
        if by_hand:
            home.call_by_hand("turn_off", B)
        else:
            # It never took one of the calls.
            home.lamps[B].level = 0
            home._write(B)
        home.run(5)
        assert home.lamps[A].level == 200 and home.lamps[B].level == (0 if by_hand else 200)


# ── a lamp in two timers ──────────────────────────────────────────────


@pytest.mark.parametrize("delay", [0, 4, 9])
@pytest.mark.parametrize("group_first", [True, False])
def test_a_lamp_with_a_timer_of_its_own_follows_that_and_the_group_goes_on(house, group_first, delay):
    home = house(lamps=_lamps(200, 200, delay=delay))
    _groups(home)
    for entity, minutes in ((ALL, 60), (A, 10)) if group_first else ((A, 10), (ALL, 60)):
        home.start(minutes, entity=entity, fade=minutes)
    home.run(300)
    assert abs(home.lamps[A].level - 100) <= 8 and home.lamps[B].level >= 180
    home.run(320)
    assert home.states[A] == "off" and home.reasons == ["time_up"]
    home.run(1180)
    assert abs(home.lamps[B].level - 100) <= 5 and home.lamps[A].level == 0
    home.run(1830)
    assert home.states[A] == home.states[B] == "off" and home.reasons == ["time_up"] * 2
    assert _never_rises(home, A, B)
    home.call_by_hand("turn_on", ALL)
    home.run(30)
    assert home.lamps[A].level == home.lamps[B].level == 200


def test_a_lamp_whose_own_fade_is_longer_goes_on_after_the_group_is_off(house):
    home = house(lamps=_lamps(200, 200))
    _groups(home)
    home.start(60, entity=A, fade=60)
    home.start(10, entity=ALL)
    home.run(610)
    assert home.states[B] == "off" and home.lamps[A].level >= 160
    home.run(1190)
    assert abs(home.lamps[A].level - 100) <= 4
    home.run(1810)
    assert home.states[A] == "off" and _never_rises(home, A, B)


@pytest.mark.parametrize("group_first", [True, False])
def test_cancelling_the_lamps_own_fade_gives_it_back_to_the_group(house, group_first):
    home = house(lamps=_lamps(200, 200))
    _groups(home)
    for entity, minutes in ((ALL, 20), (A, 40)) if group_first else ((A, 40), (ALL, 20)):
        home.start(minutes, entity=entity, fade=minutes)
    home.run(600)
    home.change(A, end="cancel")
    home.run(300)
    assert abs(home.lamps[A].level - 50) <= 6 and abs(home.lamps[B].level - 50) <= 4
    home.run(310)
    assert home.states[A] == home.states[B] == "off" and _never_rises(home, A, B)


def test_cancelling_the_group_leaves_the_lamp_its_own_fade(house):
    home = house(lamps=_lamps(200, 200))
    _groups(home)
    home.start(20, entity=ALL)
    home.start(20, entity=A)
    home.run(600)
    home.change(ALL, end="cancel")
    home.run(60)
    assert home.lamps[B].level == 200 and home.lamps[A].level < 100
    home.run(560)
    assert home.states[A] == "off" and home.states[B] == "on" and _never_rises(home, A)


@pytest.mark.parametrize("end", ["off", "on"])
def test_an_ordinary_timer_on_one_lamp_leaves_the_group_going(house, end):
    home = house(lamps=_lamps(200, 200))
    _groups(home)
    home.start(20, entity=ALL)
    home.start(5, end, entity=A, fade=None)
    home.run(320)
    assert home.states[A] == end and abs(home.lamps[B].level - 147) <= 5
    home.run(300)
    assert abs(home.lamps[B].level - 97) <= 5
    home.run(600)
    assert home.states[A] == home.states[B] == "off" and home.reasons == ["time_up"] * 2


def test_a_hand_on_the_lamp_with_its_own_fade_leaves_the_group_going(house):
    home = house(lamps=_lamps(200, 200))
    _groups(home)
    home.start(20, entity=ALL)
    home.start(20, entity=A)
    home.run(300)
    home.call_by_hand("turn_on", A, brightness=255)
    home.run(300)
    assert home.lamps[A].level == 255 and abs(home.lamps[B].level - 100) <= 4 and home.reasons == ["changed"]
    home.run(610)
    assert home.states[A] == home.states[B] == "off"


def test_a_lamp_that_went_out_by_itself_does_not_come_up_with_the_group(house):
    home = house(lamps=_lamps(0, 0))
    home.last = {"brightness": 200}
    _groups(home)
    home.start(20, "on", entity=ALL, fade=20)
    home.run(300)
    home.start(5, entity=A)
    home.run(1000)
    assert home.states[A] == "off" and home.lamps[B].level == 200 and home.reasons == ["time_up"] * 2


def test_two_timers_on_a_lamp_go_on_after_a_restart(house):
    home = house(lamps=_lamps(200, 200))
    _groups(home)
    home.start(60, entity=ALL)
    home.start(10, entity=A)
    home.run(300)
    home.restart()
    home.run(310)
    assert home.states[A] == "off" and home.reasons == ["time_up"]
    home.restart()
    home.run(1190)
    assert abs(home.lamps[B].level - 100) <= 5 and home.lamps[A].level == 0


# ── a lamp nobody can hear ────────────────────────────────────────────


def test_a_lamp_that_says_no_level_is_only_turned_off(house):
    home = house(200, rounds=lambda _level: None)
    home.start(10)
    home.run(599)
    assert home.sent == [] and home.level == 200
    home.run(1)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]


def test_a_lamp_that_says_its_level_later_goes_from_there(house):
    says = [None]
    home = house(150, rounds=lambda level: level if says[0] else None)
    home.start(10)
    home.run(60)
    says[0] = True
    home.say(LAMP)
    home.run(270)
    assert abs(home.level - 75) <= 5 and _falls([level for _, _, level in home.sent])


@pytest.mark.parametrize("fade", [10, None])
@pytest.mark.parametrize("is_restarted", [False, True])
@pytest.mark.parametrize("comes", [300, 800])
def test_a_lamp_of_a_group_that_was_away_at_the_end_goes_off_when_it_is_back(house, fade, is_restarted, comes):
    home = house(lamps=_lamps(200, 150))
    _groups(home)
    home.start(10, entity=ALL, fade=fade)
    home.run(300)
    home.lamps[B].away = True
    home.say(B)
    home.run(comes)
    if is_restarted:
        home.restart()
    home.lamps[B].away = False
    home.set(B, 255)
    home.run(5)
    if comes > 300:
        assert home.states[A] == home.states[B] == "off"
    home.run(900)
    assert home.states[A] == home.states[B] == "off" and home.reasons == ["time_up"]
    # Once: what comes on later is somebody's.
    home.set(B, 255)
    home.run(3600)
    assert home.lamps[B].level == 255


def test_a_lamp_that_is_back_after_ten_minutes_or_wanted_on_stays(house):
    for is_wanted in (False, True):
        home = house(lamps=_lamps(200, 150))
        _groups(home)
        home.start(10, entity=ALL)
        home.run(300)
        home.lamps[B].away = True
        home.say(B)
        home.run(400 if is_wanted else 1000)
        if is_wanted:
            home.timers.note_call("turn_on", {"entity_id": ALL})
        home.lamps[B].away = False
        home.set(B, 255)
        home.run(600)
        assert home.lamps[B].level == 255


@pytest.mark.parametrize("fade", [10, None])
def test_a_lamp_of_a_group_that_missed_the_off_is_asked_again(house, fade):
    home = house(lamps=_lamps(200, 150))
    _groups(home)
    home.start(10, entity=ALL, fade=fade)
    home.run(598)
    lost = home.lamps[B]
    home.lamps[B] = Lamp(150)
    home._write(B)

    def misses(_entity: str) -> None:
        home.at_call = None
        lost.level = 20
        home.lamps[B] = lost
        home._write(B)
        home.pending.clear()

    home.at_call = misses
    home.run(3)
    assert home.states[B] == "on"
    home.run(15)
    assert home.states[B] == "off"


@pytest.mark.parametrize("back", [3, 60])
@pytest.mark.parametrize("after", [20, 500])
def test_a_lamp_that_is_away_at_the_end_keeps_its_level(house, back, after):
    home = house(200)
    home.start(10)
    home.run(590)
    home.lamps[LAMP].away = True
    home.say(LAMP)
    home.run(10 + after)
    home.lamps[LAMP].away = False
    home.set(LAMP, back)
    home.run(400)
    assert home.states[LAMP] == "off" and _highest_after(home, NOW + 601) <= back
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


# ── on slowly, and nothing ran at the time ────────────────────────────


@pytest.mark.parametrize(
    # How long after its time Home Assistant is back, and how long it then takes.
    ("late", "takes"), [(20, 1180), (600, 600), (1000, 300), (1790, 300), (-60, 300)],
)
def test_a_light_whose_time_to_be_up_passed_still_comes_up_slowly(house, late, takes):
    home = house(None)
    home.last = {"brightness": 200}
    home.start(60, "on", fade=20)
    home.run(600)
    home.timers.async_shutdown()
    home.t += 3000 + late
    home.restart()
    home.run(1)
    assert 0 < home.level <= 6
    home.run(takes / 2)
    assert abs(home.level - 100) <= 6
    home.run(takes / 2 - 10)
    assert home.level < 200 and LAMP in home.timers.snapshot()
    home.run(12)
    assert home.level == 200 and home.reasons == ["time_up"]


@pytest.mark.parametrize("hours", [0.6, 5])
def test_a_light_that_is_more_than_half_an_hour_late_stays_dark(house, hours):
    home = house(None)
    home.start(60, "on", fade=20)
    home.run(600)
    home.timers.async_shutdown()
    home.t += 3000 + hours * 3600
    home.restart()
    home.run(7200)
    assert home.states[LAMP] == "off" and home.sent == [] and home.timers.snapshot() == {} and home.reasons == ["failed"]


def test_a_light_that_was_on_its_way_up_goes_on_from_where_it_is(house):
    home = house(None)
    home.last = {"brightness": 200}
    home.start(20, "on", fade=20)
    home.run(600)
    was = home.level
    home.timers.async_shutdown()
    home.t += 660
    home.restart()
    home.run(1)
    assert was <= home.level <= was + 4
    home.run(1200)
    assert home.level == 200


def test_a_restart_before_it_begins_changes_nothing(house):
    home = house(None)
    home.last = {"brightness": 200}
    home.start(60, "on", fade=2)
    home.run(600)
    home.restart()
    home.run(2990)
    assert 170 <= home.level < 200
    home.run(11)
    assert home.level == 200 and home.reasons == ["time_up"]


def test_an_ordinary_timer_that_is_late_still_turns_it_on(house):
    home = house(None)
    home.start(60, "on", fade=None)
    home.timers.async_shutdown()
    home.t += 3 * 3600
    home.restart()
    home.run(1)
    assert home.states[LAMP] == "on"


# ── off now, and it does not work ─────────────────────────────────────


@pytest.mark.parametrize("how", ["fails", "away"])
def test_now_that_does_not_work_keeps_the_fade_and_the_level(house, how):
    home = house(200)
    home.start(10)
    home.run(300)
    home.fail_calls, home.lamps[LAMP].away = how == "fails", how == "away"
    if how == "away":
        home.say(LAMP)
        home.run(1)
    with pytest.raises(home.mod.TimedActionError):
        home.change(end="now")
    assert LAMP in home.timers.snapshot() and LAMP in FakeStore.files[KEY]["timers"] and home.reasons == []
    home.fail_calls = home.lamps[LAMP].away = False
    home.say(LAMP)
    home.run(290)
    assert 0 < home.level < 12
    home.run(20)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]
    home.call_by_hand("turn_on")
    home.run(5)
    assert home.level == 200


def test_a_stop_of_home_assistant_while_it_is_ended_now_loses_nothing(house):
    home = house(200)
    home.start(10)
    home.run(300)
    seen = []
    home.at_call = lambda _entity: seen.append(dict(FakeStore.files[KEY]["timers"]))
    home.change(end="now")
    assert LAMP in seen[0] and FakeStore.files[KEY]["timers"] == {} and home.reasons == ["ended_now"]


# ── what is asked and stored ─────────────────────────────────────────


@pytest.mark.parametrize(
    ("entity", "fade", "attrs"),
    [
        ("light.bedroom", 0, None),
        ("light.bedroom", 2.5, None),
        ("light.bedroom", "10", None),
        ("light.bedroom", True, None),
        ("light.bedroom", 10, {"supported_color_modes": ["onoff"]}),
        ("switch.fan", 10, None),
    ],
)
def test_a_fade_that_makes_no_sense_is_refused(house, entity, fade, attrs):
    home = house(200)
    home.states["switch.fan"] = "on"
    if attrs:
        home.attrs[LAMP] = attrs
    with pytest.raises(home.mod.TimedActionError) as err:
        home.start(10, entity=entity, fade=fade)
    assert err.value.code == "invalid" and home.timers.snapshot() == {}


def test_coming_up_takes_an_hour_at_most(house):
    home = house(None)
    with pytest.raises(home.mod.TimedActionError):
        home.start(120, "on", fade=61)


def test_what_the_version_before_kept_still_runs(house):
    home = house(200)
    FakeStore.files[KEY] = {
        "timers": {LAMP: {"ends_at": NOW + 600, "end": "off", "user_id": "u1", "started_at": NOW}}
    }
    home.restart()
    home.run(599)
    assert home.level == 200 and "fade" not in home.timers.snapshot()[LAMP]
    home.run(1)
    assert home.states[LAMP] == "off"


@pytest.mark.parametrize("raw", [None, 7, {}, {"minutes": "x"}, {"minutes": 5, "since": "y", "level": [1]}])
def test_an_odd_fade_on_disk_leaves_a_timer(house, raw):
    home = house(200)
    FakeStore.files[KEY] = {
        "timers": {LAMP: {"ends_at": NOW + 300, "end": "off", "user_id": "u1", "started_at": NOW, "fade": raw}},
        "lamps": {LAMP: raw, "light.x": {"whole": 1}},
    }
    home.restart()
    home.run(300)
    assert home.states[LAMP] == "off"


def test_two_devices_at_the_same_time_leave_one_fade(house):
    home = house(200)

    async def both() -> None:
        await asyncio.gather(
            home.timers.async_start(LAMP, 10, "off", "u1", fade=10),
            home.timers.async_start(LAMP, 20, "off", "u2", fade=20),
        )

    asyncio.run(both())
    assert len(home.timers.snapshot()) == 1
    home.run(1200)
    assert home.states[LAMP] == "off" and home.reasons == ["time_up"]
    assert _falls([level for _, _, level in home.sent if level != "off"])
