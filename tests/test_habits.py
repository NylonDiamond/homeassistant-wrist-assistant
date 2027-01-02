"""What the habit finder takes for a habit, and everything it leaves out."""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "habits.py"
_SPEC = importlib.util.spec_from_file_location("wa_habits_alone", _PATH)
hb = importlib.util.module_from_spec(_SPEC)
sys.modules[_SPEC.name] = hb
_SPEC.loader.exec_module(hb)

H = 3600
LAMP = {"light.a": hb.Thing("Lamp", "dev_a")}
# A few minutes either way, so no day is a schedule's.
JITTER = [0, 240, -300, 420, -120, 540, -480, 60, 300, -60, 180, -360, 480, -240]


def at(hour: int, minute: int = 0) -> int:
    return hour * H + minute * 60


def days(changes, count=14, began=None, others=True):
    """``changes(n)`` gives the changes of day ``n``, which starts on a Monday."""
    out = []
    for n in range(count):
        rows = {item: sorted(found) for item, found in changes(n).items()}
        if others:
            rows["switch.lived"] = [(at(9) + 601 * n, "on", "p"), (at(13) + 307 * n, "off", "p"), (at(20) - 401 * n, "on", "p")]
        out.append(hb.Day(f"2027-01-{n + 4:02d}", n % 7, at(7, 20), at(17), dict(began or {"light.a": "off"}), rows))
    return out


def evening(n, goal="off", hour=22, minute=15, who="p"):
    other = {"off": "on", "on": "off"}[goal]
    return [(at(hour - 4), other, "p"), (at(hour, minute) + JITTER[n % 14], goal, who)]


def found(some_days, things=LAMP):
    return hb.find(some_days, things)


def test_a_lamp_turned_off_each_night_is_a_habit():
    (habit,), _why = found(days(lambda n: {"light.a": evening(n)}))
    assert (habit.entity_id, habit.goal, habit.sun, habit.days) == ("light.a", "off", None, "every")
    assert abs(habit.at - at(22, 15)) <= 600
    assert (habit.right, habit.wrong, habit.of) == (14, 0, 14)


def test_a_week_is_not_enough_days():
    assert found(days(lambda n: {"light.a": evening(n)}, count=6))[0] == []


def test_a_night_it_was_off_already_speaks_neither_way():
    (habit,), _why = found(days(lambda n: {"light.a": evening(n)} if n % 3 else {}))
    assert habit.wrong == 0 and habit.right == 9


def test_nights_it_stays_on_speak_against_it():
    late = lambda n: {"light.a": evening(n) if n % 2 else [(at(18) + JITTER[n], "on", "p")]}  # noqa: E731
    listed, why = found(days(late))
    assert [habit for habit in listed if habit.goal == "off"] == []
    assert why["wrong"] >= 1


@pytest.mark.parametrize("who", ["a", "s"])
def test_what_an_automation_or_a_script_did_is_none(who):
    assert found(days(lambda n: {"light.a": evening(n, who=who)}))[0] == []


def test_what_an_automation_does_on_other_days_is_automated():
    listed, why = found(days(lambda n: {"light.a": evening(n, who="a" if n % 3 == 0 else "p")}))
    assert listed == [] and why["automated"] >= 1


def test_the_same_second_each_day_is_a_schedule():
    exact = lambda n: {"light.a": [(at(18), "on", "p"), (at(22, 15) + n % 3, "off", "h")]}  # noqa: E731
    listed, why = found(days(exact))
    assert listed == [] and why["schedule"] >= 1


def test_a_schedule_by_the_sun_is_one_too():
    some = days(lambda n: {"light.a": [(at(17) + 200 * n, "on", "h"), (at(23) + 90 * (n % 5), "off", "a")]})
    for n, day in enumerate(some):
        day.sunset = at(17) + 200 * n
    listed, why = found(some)
    assert listed == [] and why["schedule"] >= 1


def test_what_happens_all_day_is_busy():
    def busy(n):
        # Every half hour or so, and never at the same times.
        times = sorted((at(7) + (n * 7919 + k * 2741) % (17 * H)) for k in range(50))
        return {"light.a": [(when, "off" if k % 2 else "on", "p") for k, when in enumerate(times)]}

    assert found(days(busy))[0] == []


def test_a_door_locked_again_after_a_moment_is_none():
    lock = {"lock.a": hb.Thing("Front Door")}
    out = lambda n: {"lock.a": [(at(21, 50) + JITTER[n], "unlocked", "h"), (at(21, 56) + JITTER[n], "locked", "h")]}  # noqa: E731
    listed, why = found(days(out, began={"lock.a": "locked"}), lock)
    assert listed == [] and why["brief"] >= 1


def test_a_door_left_open_all_evening_is_one():
    lock = {"lock.a": hb.Thing("Front Door")}
    out = lambda n: {"lock.a": [(at(18), "unlocked", "h"), (at(22) + JITTER[n], "locked", "h")]}  # noqa: E731
    (habit,), _why = found(days(out, began={"lock.a": "locked"}), lock)
    assert habit.goal == "locked"


def test_days_nobody_was_home_do_not_count():
    some = days(lambda n: {"light.a": evening(n)}) + days(lambda n: {}, count=10, others=False, began={"light.a": "on"})
    (habit,), _why = found(some)
    assert habit.of == 14 and habit.wrong == 0


def test_work_days_only():
    work = lambda n: {"light.a": [(at(6, 30) + JITTER[n % 14], "on", "p"), (at(8), "off", "p")] if n % 7 < 5 else []}  # noqa: E731
    (habit, *_), _why = found(days(work, count=21))
    assert habit.days == "weekdays" and habit.of == 15


@pytest.mark.parametrize(("entity_id", "goal", "thing", "may"), [
    ("lock.a", "unlocked", hb.Thing("Door"), False),
    ("lock.a", "locked", hb.Thing("Door"), True),
    ("cover.garage", "open", hb.Thing("Garage", device_class="garage", opens=True), False),
    ("cover.garage", "closed", hb.Thing("Garage", device_class="garage", opens=True), True),
    ("cover.what", "open", hb.Thing("What", opens=True), False),
    ("cover.shade", "open", hb.Thing("Shade", device_class="shade"), True),
    ("script.gate", "run", hb.Thing("Gate", opens=True), False),
    ("switch.gate", "on", hb.Thing("Gate", opens=True), False),
    ("switch.gate", "off", hb.Thing("Gate", opens=True), False),
    ("light.group", "off", hb.Thing("All", follows=True), False),
])
def test_nothing_that_opens_is_ever_one(entity_id, goal, thing, may):
    assert hb.may_offer(entity_id, goal, thing) is may


def test_things_done_together_are_one_habit():
    things = {item: hb.Thing(item) for item in ("light.a", "light.b", "cover.c")} | {"light.room": hb.Thing("Bedroom", follows=True)}
    night = lambda n: {  # noqa: E731
        "light.a": evening(n), "light.b": evening(n, minute=16),
        "cover.c": [(at(9) + 700 * n, "open", "a"), (at(22, 16) + JITTER[n], "closed", "p")],
    }
    (habit,), _why = found(days(night, began={"light.a": "off", "light.b": "off", "cover.c": "closed"}), things)
    assert {habit.entity_id, *(one for one, _goal in habit.with_it)} == {"light.a", "light.b", "cover.c"}
    assert hb.name_for(["light.a", "light.b", "cover.c"], {"light.room": ["light.a", "light.b"]}, things) == ["Bedroom", "cover.c"]
    assert hb.name_for(["light.a"], {"light.room": ["light.a", "light.b"]}, things) == ["light.a"]


@pytest.mark.parametrize(("source", "is_press"), [
    ("mqtt topic zigbee2mqtt/Ikea Remote 3/action", True),
    ("mqtt topic zigbee2mqtt/Hue Dimmer Switch 2", True),
    ("state of event.bedside_button", True),
    ("state of input_button.good_night", True),
    ("state of sensor.remote_action", True),
    ("event 'zha_event'", True),
    ("event 'hue_event'", True),
    ("Tag scanned", True),
    ("time", False),
    ("sunset", False),
    ("state of binary_sensor.kitchen_occupancy", False),
    ("state of light.garage_light_switch", False),
    ("numeric state of sensor.lux", False),
    ("mqtt topic weather/now", False),
    (None, False),
])
def test_a_button_is_a_hand(source, is_press):
    assert hb.is_press(source) is is_press


# ── a day ─────────────────────────────────────────────────────────────


def sifted(rows, things=LAMP):
    return hb.sift([hb.Raw(1000 + when, *rest) for when, *rest in rows], things, 1000)


def test_a_change_needs_to_know_what_was_before():
    began, changes = sifted([(-1, "light.a", "on"), (60, "light.a", "off", "p"), (90, "light.a", "unavailable"), (99, "light.a", "on"), (200, "light.a", "off")])
    assert began == {"light.a": "on"}
    assert changes == {"light.a": [(60, "off", "p"), (200, "off", "h")]}


def test_what_changes_right_after_an_automation_came_with_it():
    things = LAMP | {"light.b": hb.Thing("B")}
    rows = [(-1, "light.a", "on"), (-1, "light.b", "on"), (60, "light.a", "off", "a"), (62, "light.b", "off")]
    assert sifted(rows, things)[1]["light.b"] == [(62, "off", "a")]
    rows[-1] = (80, "light.b", "off")
    assert sifted(rows, things)[1]["light.b"] == [(80, "off", "h")]


def test_a_device_that_says_everything_at_once_did_nothing():
    things = {f"switch.s{n}": hb.Thing(str(n), "box") for n in range(6)}
    rows = [(-1, item, "on") for item in things] + [(60 + n, item, "off") for n, item in enumerate(things)]
    assert sifted(rows, things)[1] == {}


def test_a_shade_and_a_lock_count_from_when_they_start():
    things = {"cover.c": hb.Thing("C"), "lock.l": hb.Thing("L")}
    rows = [(-1, "cover.c", "open"), (60, "cover.c", "closing", "p"), (90, "cover.c", "closed"),
            (-1, "lock.l", "unlocked"), (70, "lock.l", "locking", "p"), (72, "lock.l", "locked")]
    assert sifted(rows, things)[1] == {"cover.c": [(60, "closed", "p")], "lock.l": [(70, "locked", "p")]}


def test_scripts_and_scenes_run():
    things = {"script.s": hb.Thing("S"), "scene.s": hb.Thing("S")}
    rows = [(-1, "script.s", "off"), (60, "script.s", "on", "p"), (62, "script.s", "off", "p"),
            (-1, "scene.s", "2027-01-01T00:00:00"), (80, "scene.s", "2027-01-04T00:01:20", "p")]
    assert sifted(rows, things)[1] == {"script.s": [(60, "run", "p")], "scene.s": [(80, "run", "p")]}


def test_what_only_follows_is_not_read():
    assert sifted([(-1, "light.a", "on"), (60, "light.a", "off", "p")], {"light.a": hb.Thing("A", follows=True)}) == ({}, {})
