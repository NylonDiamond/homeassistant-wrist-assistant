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
MINE = "ctx-timer"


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

    def say(self, entity_id: str, *, by_hand: bool = False, context: str | None = None) -> None:
        """The lamp reports how it is now."""
        before, attrs_before = self.states.get(entity_id), self.attrs.get(entity_id)
        state, attrs = self._write(entity_id)
        if (state, attrs) != (before, attrs_before):
            self.levels[entity_id].append((self.t, self.lamps[entity_id].level))
            self.pending.append(
                lambda: self.timers.async_note_state(
                    entity_id, state, before, by_hand=by_hand, attrs=attrs, attrs_before=attrs_before, context_id=context
                )
            )

    def set(self, entity_id: str, level: int, **kw: Any) -> None:
        """Somebody, or the lamp by itself, changes it."""
        lamp = self.lamps[entity_id]
        if level:
            lamp.memory = level
        lamp.level = level
        self.say(entity_id, **kw)

    async def _do(self, entity_id: str, service: str, data: dict[str, Any]) -> None:
        if self.fail_calls:
            raise self.mod.TimedActionError("failed", "no answer")
        self.sent.append((self.t, entity_id, data.get("brightness") if service == "turn_on" else "off"))
        for one in self.attrs[entity_id].get("entity_id", [entity_id]):
            lamp = self.lamps[one]
            if lamp.away:
                continue
            level = 0 if service == "turn_off" else max(lamp.lowest, data.get("brightness", lamp.memory))

            async def arrive(one: str = one, level: int = level) -> None:
                if "color_temp_kelvin" in data:
                    self.lamps[one].attrs |= {"color_temp_kelvin": data["color_temp_kelvin"], "color_mode": "color_temp"}
                self.set(one, level, context=MINE)

            if lamp.delay:
                self.schedule(self.t + lamp.delay, arrive)
            else:
                await arrive()

    async def call(self, entity_id: str, service: str, user_id: str | None) -> None:
        await self._do(entity_id, service, {})

    async def call_with(self, entity_id: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        await self._do(entity_id, service, data)

    async def last_light(self, entity_id: str) -> dict[str, Any]:
        return self.last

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
    home.set(LAMP, home.lamps[LAMP].memory)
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
    home.set(LAMP, 3)
    home.run(5)
    assert home.level == 200


def test_a_time_that_was_up_during_a_restart_turns_it_off_and_keeps_the_level(house):
    home = house(200)
    home.start(10)
    home.run(300)
    faint = home.level
    home.timers.async_shutdown()
    home.t += 900
    home.restart()
    home.run(60)
    assert home.states[LAMP] == "off"
    home.set(LAMP, faint)
    home.run(5)
    assert home.level == 200


def test_a_level_set_during_a_restart_stays(house):
    home = house(100)
    home.start(10)
    home.run(300)
    home.timers.async_shutdown()
    home.set(LAMP, 255)
    home.restart()
    home.run(600)
    assert home.level == 255 and home.reasons == ["changed"]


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
    home.set(LAMP, home.lamps[LAMP].memory)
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
    home.set(LAMP, 3)
    home.run(5)
    assert home.level == 200


def test_a_level_somebody_asks_for_stays_however_faint(house):
    home = house(200)
    _after_a_fade(home)
    home.timers.note_call("turn_on", {"entity_id": [LAMP], "brightness_pct": 1}, "ctx-app")
    home.set(LAMP, 3, by_hand=True, context="ctx-app")
    home.run(60)
    assert home.level == 3


def test_a_tap_on_its_tile_asks_for_no_level(house):
    home = house(200)
    _after_a_fade(home)
    home.timers.note_call("turn_on", {"entity_id": [LAMP]}, "ctx-app")
    home.set(LAMP, 3, by_hand=True, context="ctx-app")
    home.run(1)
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
    home.set(LAMP, home.lamps[LAMP].memory)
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
    faint = home.level
    home.set(LAMP, 0)
    home.run(600)
    assert home.states[LAMP] == "off" and home.reasons == ["changed"]
    home.set(LAMP, faint)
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


def _group(home) -> None:
    """A group's own state from its lamps, as Home Assistant makes it."""
    plain = home._write

    def write(entity_id: str):
        lit = [one for one in ("light.a", "light.b") if home.lamps[one].level > 0]
        home.lamps["light.all"].level = round(sum(home.lamps[one].level for one in lit) / len(lit)) if lit else 0
        return plain(entity_id)

    home._write = write
    say = home.say

    def both(entity_id: str, **kw: Any) -> None:
        say(entity_id, **kw)
        if entity_id != "light.all":
            say("light.all", **kw)

    home.say = both
    home.say("light.all")


def _lamps(a: int, b: int, **kw: Any) -> dict[str, Lamp]:
    return {
        "light.a": Lamp(a, **kw),
        "light.b": Lamp(b),
        "light.all": Lamp(0, attrs={"entity_id": ["light.a", "light.b"]}),
    }


def test_a_group_is_called_as_one(house):
    home = house(lamps=_lamps(200, 60, delay=4))
    _group(home)
    home.start(5, entity="light.all")
    home.run(310)
    assert {one for _, one, _ in home.sent} == {"light.all"}
    assert home.states["light.a"] == home.states["light.b"] == "off" and home.reasons == ["time_up"]


def test_a_group_with_a_lamp_off_does_not_turn_that_on(house):
    home = house(lamps=_lamps(200, 0))
    _group(home)
    home.start(5, entity="light.all")
    home.run(299)
    assert home.levels["light.b"] == []
    home.run(1)
    assert home.states["light.a"] == "off"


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
