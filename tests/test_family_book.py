"""Tests for the family book (``family_book.py``): points and streaks that never
count twice, days by Home Assistant's own clock, who may do what, the limits,
the baby's sleeps, doses, a damaged file, and that nothing private leaves it.
"""

from __future__ import annotations

import asyncio
import importlib.util
import json
import logging
import sys
import types
from datetime import UTC, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from test_watch_config_store import _PKG, _FakeStore, _Hass, _loaded_module

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
KEY = "wrist_assistant.family_book"
HOME = ZoneInfo("America/Denver")
# A Friday, late in the evening: it is Saturday in UTC already.
FRIDAY = datetime(2026, 12, 25, 21, 0, tzinfo=HOME)


class _Clock:
    now = FRIDAY


@pytest.fixture
def fb():
    _Clock.now = FRIDAY
    with _loaded_module():
        clock = types.ModuleType("homeassistant.util.dt")
        clock.now = lambda: _Clock.now
        clock.utcnow = lambda: _Clock.now.astimezone(UTC)
        clock.as_local = lambda value: value.astimezone(HOME)
        clock.utc_from_timestamp = lambda at: datetime.fromtimestamp(at, UTC)
        clock.parse_datetime = datetime.fromisoformat
        # What waits: [seconds, what runs then].
        event = types.ModuleType("homeassistant.helpers.event")
        event.waits = []

        def async_call_later(_hass, delay, action):
            one = [delay, action]
            event.waits.append(one)
            return lambda: event.waits.remove(one) if one in event.waits else None

        event.async_call_later = async_call_later
        sys.modules["homeassistant.helpers.event"] = event
        util = types.ModuleType("homeassistant.util")
        util.dt = clock
        sys.modules["homeassistant.util"], sys.modules["homeassistant.util.dt"] = util, clock
        const = sys.modules[f"{_PKG}.const"]
        const.FAMILY_BOOK_STORAGE_KEY, const.FAMILY_BOOK_STORAGE_VERSION = KEY, 1
        spec = importlib.util.spec_from_file_location(f"{_PKG}.family_book", _DIR / "family_book.py")
        module = importlib.util.module_from_spec(spec)
        sys.modules[f"{_PKG}.family_book"] = module
        spec.loader.exec_module(module)
        yield module


def _user(name="Mum", admin=True, active=True):
    return types.SimpleNamespace(name=name, is_admin=admin, is_active=active, permissions=None)


USERS = {"mum": _user(), "kid": _user("Emma", admin=False), "gone": _user(active=False)}


class Book:
    """A book and a way to ask it, as the ops do."""

    def __init__(self, fb) -> None:
        self.fb = fb
        self.hass = _Hass()
        self.hass.config = types.SimpleNamespace(time_zone="America/Denver")

        async def user(user_id):
            return USERS.get(user_id)

        self.hass.auth = types.SimpleNamespace(async_get_user=user)
        self.load()

    @property
    def later(self) -> list:
        return sys.modules["homeassistant.helpers.event"].waits

    def run_later(self) -> None:
        for one in list(self.later):
            self.later.remove(one)
            asyncio.run(one[1](None))

    def load(self) -> None:
        # The one before is gone with its waits, as at a restart.
        self.later.clear()
        self.book = self.fb.FamilyBook(self.hass)
        asyncio.run(self.book.async_load())

    def ask(self, op, by="mum", **payload):
        reply = asyncio.run(self.fb.async_run(self.hass, self.book, op, payload, by))
        # What is answered goes over the wire.
        json.dumps(reply, allow_nan=False)
        return reply

    def refusal(self, op, by="mum", **payload) -> str:
        self.book._roll()
        before = json.dumps(self.book._serialize())
        with pytest.raises(self.fb.BookError) as refused:
            self.ask(op, by, **payload)
        assert json.dumps(self.book._serialize()) == before, "a refusal changed something"
        assert refused.value.message
        return refused.value.code


@pytest.fixture
def home(fb):
    return Book(fb)


def _go(*, days=0, hours=0, minutes=0) -> None:
    """Later by the clock on the wall for days, by real time for the rest."""
    _Clock.now += timedelta(days=days)
    _Clock.now = (_Clock.now.astimezone(UTC) + timedelta(hours=hours, minutes=minutes)).astimezone(HOME)


def _kid(home, name="Emma") -> str:
    return home.ask("chores_edit", kid={"name": name, "color": "ff8a5b"})["id"]


def _job(home, kid, **more) -> str:
    return home.ask("chores_edit", job={"kid": kid, "name": "Dishes", "points": 5, **more})["id"]


def _of(reply, kid, key):
    return next(one for one in reply["kids"] if one["id"] == kid)[key]


# ── chores ────────────────────────────────────────────────────────────────


def test_a_new_home_has_an_empty_book_and_no_file(home) -> None:
    assert home.ask("chores_get") == {
        "rev": 0, "today": "2026-12-25", "time_zone": "America/Denver", "kids": [], "jobs": [], "done": {}, "rewards": [],
        "waiting": [], "is_parent": True,
    }
    assert home.ask("chores_get", by="kid")["is_parent"] is home.ask("chores_get", by=None)["is_parent"] is False
    assert home.ask("meals_get")["meals"] == {} and home.ask("baby_get")["babies"] == []
    assert home.ask("medicines_get")["people"] == [] and KEY not in _FakeStore.files


def test_a_job_counts_once_a_day_and_a_tick_taken_back_takes_its_points(home) -> None:
    kid = _kid(home)
    job = _job(home, kid)
    reply = home.ask("chore_done", by="kid", job=job, on=True)
    assert reply["done"] == {"2026-12-25": {job: {"at": int(FRIDAY.timestamp()), "by": "Emma", "ok": True}}}
    assert _of(reply, kid, "points") == 5 and _of(reply, kid, "streak") == 1
    rev = reply["rev"]
    for by in ("kid", "mum", None):
        reply = home.ask("chore_done", by=by, job=job, on=True)
        assert _of(reply, kid, "points") == 5 and reply["rev"] == rev
    # What it is worth now makes no difference to what it gave.
    home.ask("chores_edit", job={"id": job, "points": 50})
    assert _of(home.ask("chore_done", job=job, on=False), kid, "points") == 0
    assert _of(home.ask("chore_done", job=job, on=False), kid, "points") == 0
    assert _of(home.ask("chore_done", job=job, on=True), kid, "points") == 50


def test_points_that_were_spent_are_owed_when_the_tick_goes(home) -> None:
    kid = _kid(home)
    job = _job(home, kid)
    treat = home.ask("chores_edit", reward={"name": "Ice cream", "cost": 5})["id"]
    home.ask("chore_done", job=job, on=True)
    home.ask("reward_take", kid=kid, reward=treat)
    assert _of(home.ask("chore_done", job=job, on=False), kid, "points") == 0
    # The same tick again does not give them a second time.
    assert _of(home.ask("chore_done", job=job, on=True), kid, "points") == 0
    assert home.refusal("reward_take", kid=kid, reward=treat) == "invalid"


def test_a_job_a_parent_looks_at_waits_for_one(home) -> None:
    kid = _kid(home)
    job = _job(home, kid, check=True)
    reply = home.ask("chore_done", by="kid", job=job, on=True)
    assert reply["waiting"] == [{"job": job, "day": "2026-12-25", "at": int(FRIDAY.timestamp())}]
    assert _of(reply, kid, "points") == 0 and _of(reply, kid, "streak") == 0
    assert home.refusal("chore_check", by="kid", job=job, day="2026-12-25", ok=True) == "not_permitted"
    reply = home.ask("chore_check", job=job, day="2026-12-25", ok=True)
    assert reply["waiting"] == [] and _of(reply, kid, "points") == 5
    assert _of(home.ask("chore_check", job=job, day="2026-12-25", ok=True), kid, "points") == 5
    # Not yet: it is to do again, and what it gave goes.
    reply = home.ask("chore_check", job=job, day="2026-12-25", ok=False)
    assert reply["done"] == {} and _of(reply, kid, "points") == 0
    assert home.refusal("chore_check", job=job, day="2026-12-25", ok=True) == "not_found"
    # A parent's own tick needs no other look, and is a yes to one that waits.
    home.ask("chore_done", by="kid", job=job, on=True)
    reply = home.ask("chore_done", job=job, on=True)
    assert reply["waiting"] == [] and _of(reply, kid, "points") == 5


def test_the_streak_goes_on_over_free_days_and_ends_at_a_missed_one(home) -> None:
    kid = _kid(home)
    # Not at the weekend.
    job = _job(home, kid, days=[0, 1, 2, 3, 4])
    for day, streak in ((0, 1), (3, 2), (1, 3)):
        _go(days=day)
        reply = home.ask("chore_done", by="kid", job=job, on=True)
        assert _of(reply, kid, "streak") == streak
    _go(days=1)
    # Today is not missed yet.
    assert _of(home.ask("chores_get"), kid, "streak") == 3
    _go(days=1)
    assert _of(home.ask("chores_get"), kid, "streak") == 0
    # Yesterday, ticked today.
    assert _of(home.ask("chore_done", job=job, on=True, day="2026-12-30"), kid, "streak") == 4


def test_no_day_before_a_job_was_made_is_missed(home) -> None:
    kid = _kid(home)
    first = _job(home, kid)
    home.ask("chore_done", job=first, on=True)
    _go(days=1)
    second = _job(home, kid)
    reply = home.ask("chores_get")
    assert [one["since"] for one in reply["jobs"]] == ["2026-12-25", "2026-12-26"] and _of(reply, kid, "streak") == 1
    assert home.refusal("chore_done", job=second, on=True, day="2026-12-25") == "invalid"
    # It is the integration's own.
    home.ask("chores_edit", job={"id": second, "since": "2020-01-01"})
    assert home.ask("chores_get")["jobs"][1]["since"] == "2026-12-26"


def test_a_change_of_the_jobs_leaves_the_days_that_were(home) -> None:
    kid, other = _kid(home), _kid(home, "Leo")
    job, gone = _job(home, kid), _job(home, kid)
    for one in (job, gone):
        home.ask("chore_done", job=one, on=True)
    _go(days=1)
    home.ask("chores_edit", job={"id": gone}, remove=True)
    home.ask("chores_edit", job={"id": job, "kid": other})
    reply = home.ask("chores_get")
    assert _of(reply, kid, "streak") == 1 and _of(reply, kid, "points") == 10 and _of(reply, other, "streak") == 0
    # The points go from the child that got them.
    reply = home.ask("chore_done", job=job, on=False, day="2026-12-25")
    assert _of(reply, kid, "points") == 5 and _of(reply, other, "points") == 0 and _of(reply, kid, "streak") == 0


def test_a_long_streak_outlives_the_days_that_are_kept_and_a_restart(home) -> None:
    kid = _kid(home)
    job = _job(home, kid)
    for day in range(40):
        reply = home.ask("chore_done", by="kid", job=job, on=True)
        assert _of(reply, kid, "streak") == day + 1 and _of(reply, kid, "points") == 5 * (day + 1)
        assert len(reply["done"]) <= 14
        home.load()
        _go(days=1)
    # A home that was off for a month missed those days.
    _go(days=30)
    home.load()
    reply = home.ask("chores_get")
    assert _of(reply, kid, "streak") == 0 and _of(reply, kid, "points") == 200 and reply["done"] == {}


@pytest.mark.parametrize("night", [datetime(2027, 3, 13, 23, 30, tzinfo=HOME), datetime(2027, 11, 6, 23, 30, tzinfo=HOME)])
def test_days_go_by_the_homes_clock_also_when_it_changes(home, night) -> None:
    _Clock.now = night
    kid = _kid(home)
    job = _job(home, kid)
    days = []
    for _ in range(3):
        reply = home.ask("chore_done", job=job, on=True)
        days.append(reply["today"])
        _go(days=1)
    first = night.date()
    assert days == [(first + timedelta(days=at)).isoformat() for at in range(3)]
    assert _of(home.ask("chores_get"), kid, "streak") == 3 and _of(home.ask("chores_get"), kid, "points") == 15
    # The hour from 23:30 to 0:30 is another day, the one before is not.
    _Clock.now = datetime(first.year, first.month, first.day, 23, 59, tzinfo=HOME) + timedelta(days=5)
    before = home.ask("chores_get")["today"]
    _go(minutes=2)
    assert home.ask("chores_get")["today"] > before


def test_a_job_for_one_day_and_the_days_that_can_be_ticked(home) -> None:
    kid = _kid(home)
    once = _job(home, kid, once="2026-12-27")
    assert "days" not in home.ask("chores_get")["jobs"][0]
    assert home.refusal("chore_done", job=once, on=True) == "invalid"
    _go(days=2)
    home.ask("chore_done", job=once, on=True)
    _go(days=1)
    assert _of(home.ask("chores_get"), kid, "streak") == 1
    # This Monday: the week and the seven days before it.
    assert home.refusal("chore_done", job=once, on=True, day="2026-12-20") == "invalid"
    assert home.refusal("chore_done", job=once, on=True, day="2026-12-29") == "invalid"
    assert home.refusal("chores_edit", job={"kid": kid, "name": "Late", "once": "2026-12-01"}) == "invalid"
    assert home.refusal("chores_edit", job={"kid": kid, "name": "Both", "once": "2027-01-01", "days": [1]}) == "invalid"
    _go(days=20)
    assert home.ask("chores_get")["jobs"] == [] and _of(home.ask("chores_get"), kid, "points") == 5


def test_rewards_are_a_parents_and_come_back_for_ten_minutes(home) -> None:
    kid = _kid(home)
    job = _job(home, kid, points=30)
    treat = home.ask("chores_edit", reward={"name": "Film night", "cost": 20})["id"]
    home.ask("chore_done", job=job, on=True)
    assert home.refusal("reward_take", by="kid", kid=kid, reward=treat) == "not_permitted"
    reply = home.ask("reward_take", kid=kid, reward=treat)
    assert _of(reply, kid, "points") == 10 and _of(reply, kid, "took")["reward"] == treat
    assert home.refusal("reward_take", kid=kid, reward=treat) == "invalid"
    assert home.refusal("reward_undo", by="kid", kid=kid) == "not_permitted"
    # Its price now is not what it cost.
    home.ask("chores_edit", reward={"id": treat, "cost": 1})
    _go(minutes=9)
    reply = home.ask("reward_undo", kid=kid)
    assert _of(reply, kid, "points") == 30 and "took" not in reply["kids"][0]
    assert home.refusal("reward_undo", kid=kid) == "not_found"
    home.ask("reward_take", kid=kid, reward=treat)
    _go(minutes=10)
    assert home.refusal("reward_undo", kid=kid) == "not_found" and "took" not in home.ask("chores_get")["kids"][0]


def test_a_reward_that_is_asked_for_twice_by_one_press_costs_once(home) -> None:
    kid = _kid(home)
    job = _job(home, kid, points=30)
    treat = home.ask("chores_edit", reward={"name": "Film night", "cost": 10})["id"]
    home.ask("chore_done", job=job, on=True)
    first = home.ask("reward_take", kid=kid, reward=treat, request="press-1")
    again = home.ask("reward_take", kid=kid, reward=treat, request="press-1")
    assert again == first and _of(again, kid, "points") == 20
    # Another press is another one, and so is one with no id, as before.
    assert _of(home.ask("reward_take", kid=kid, reward=treat, request="press-2"), kid, "points") == 10
    assert _of(home.ask("reward_take", kid=kid, reward=treat), kid, "points") == 0
    # It is the same press also with nothing left, after a restart and after Undo.
    assert _of(home.ask("reward_take", kid=kid, reward=treat, request="press-2"), kid, "points") == 0
    home.load()
    home.ask("reward_undo", kid=kid)
    assert _of(home.ask("reward_take", kid=kid, reward=treat, request="press-2"), kid, "points") == 10
    # A press that was refused was none.
    _go(minutes=11)
    assert _of(home.ask("reward_take", kid=kid, reward=treat, request="press-2"), kid, "points") == 0
    assert home.refusal("reward_take", kid=kid, reward=treat, request="press-3") == "invalid"
    home.ask("chore_done", job=_job(home, kid, points=10), on=True)
    assert _of(home.ask("reward_take", kid=kid, reward=treat, request="press-3"), kid, "points") == 0
    for odd in ("", "x" * 65, 5, [], {}):
        assert home.refusal("reward_take", kid=kid, reward=treat, request=odd) == "invalid"
    assert home.refusal("reward_take", by="kid", kid=kid, reward=treat, request="press-3") == "not_permitted"


def test_only_a_parent_changes_chores(home) -> None:
    kid = _kid(home)
    for by in ("kid", None, "gone", "nobody"):
        assert home.refusal("chores_edit", by=by, kid={"name": "Leo"}) == "not_permitted"
        assert home.refusal("chores_edit", by=by, kid={"id": kid}, remove=True) == "not_permitted"
    # Everybody changes the rest.
    home.ask("meal_set", by="kid", day="2026-12-25", text="Soup")
    home.ask("baby_edit", by="kid", baby={"name": "Mia"})
    home.ask("medicines_edit", by="kid", who={"name": "Ann"})


def test_the_limits(home) -> None:
    kids = [_kid(home, f"Kid {at}") for at in range(12)]
    assert home.refusal("chores_edit", kid={"name": "One more"}) == "full"
    for _ in range(60):
        _job(home, kids[0])
    assert home.refusal("chores_edit", job={"kid": kids[0], "name": "One more"}) == "full"
    for at in range(30):
        home.ask("chores_edit", reward={"name": f"R{at}", "cost": 1})
    assert home.refusal("chores_edit", reward={"name": "One more", "cost": 1}) == "full"
    for at in range(4):
        home.ask("baby_edit", baby={"name": f"B{at}"})
    assert home.refusal("baby_edit", baby={"name": "One more"}) == "full"
    people = [home.ask("medicines_edit", who={"name": f"P{at}"})["id"] for at in range(12)]
    assert home.refusal("medicines_edit", who={"name": "One more"}) == "full"
    for at in range(60):
        home.ask("medicines_edit", medicine={"who": people[0], "name": f"M{at}", "times": ["08:00"]})
    assert home.refusal("medicines_edit", medicine={"who": people[0], "name": "One more", "times": ["08:00"]}) == "full"
    # A change of one that is there still goes.
    home.ask("chores_edit", kid={"id": kids[0], "name": "Zoe"})
    # A child that goes takes its jobs along.
    reply = home.ask("chores_edit", kid={"id": kids[0]}, remove=True)
    assert reply["jobs"] == [] and len(reply["kids"]) == 11


@pytest.mark.parametrize("payload", [
    {}, {"kid": "x"}, {"kid": {}}, {"kid": {"name": ""}}, {"kid": {"name": "\n\t"}}, {"kid": {"name": "x" * 41}}, {"kid": {"name": 5}},
    {"kid": {"name": "A", "color": "red"}}, {"kid": {"name": "A", "color": None}}, {"kid": {"name": "A", "person": "light.a"}},
    {"kid": {"name": "A"}, "job": {"name": "B"}}, {"kid": {"name": "A"}, "remove": True}, {"kid": {"name": "A"}, "remove": "yes"},
    {"reward": {"name": "A"}}, {"reward": {"name": "A", "cost": 0}}, {"reward": {"name": "A", "cost": 10**400}},
    {"reward": {"name": "A", "cost": 1.5}}, {"reward": {"name": "A", "cost": True}}, {"reward": {"name": "A", "cost": float("nan")}},
])
def test_what_is_no_edit_is_refused(home, payload) -> None:
    assert home.refusal("chores_edit", **payload) == "invalid"


@pytest.mark.parametrize("more", [
    {"points": -1}, {"points": 1001}, {"days": []}, {"days": [7]}, {"days": [True]}, {"days": "1"}, {"when": "noon"}, {"check": 1},
    {"once": "2026-13-01"}, {"once": "٢٠٢٧-01-01"}, {"icon": "a b"}, {"icon": "x" * 61},
])
def test_what_is_no_job_is_refused(home, more) -> None:
    kid = _kid(home)
    assert home.refusal("chores_edit", job={"kid": kid, "name": "Dishes", **more}) == "invalid"


def test_ids_that_are_none_are_not_found(home) -> None:
    kid = _kid(home)
    for odd in ("nothere1", 5, [], {}, True):
        assert home.refusal("chore_done", job=odd, on=True) == "not_found"
        assert home.refusal("chores_edit", kid={"id": odd, "name": "A"}) == "not_found"
        assert home.refusal("chores_edit", job={"kid": odd, "name": "A"}) == "not_found"
        assert home.refusal("reward_take", kid=kid, reward=odd) == "not_found"
        assert home.refusal("baby_get", baby=odd) == home.refusal("baby_remove", id=odd) == "not_found"
        assert home.refusal("medicine_take", medicine=odd, on=True) == "not_found"
    assert home.refusal("chore_done", job=_job(home, kid), on="yes") == "invalid"


def test_a_device_sends_a_thing_back_as_it_got_it(home) -> None:
    kid = _kid(home, "Zoë 👩‍👧\ud83d")
    job = _job(home, kid, when="evening", days=[4, 0, 4.0])
    home.ask("chore_done", job=job, on=True)
    reply = home.ask("chores_get")
    assert reply["kids"][0]["name"] == "Zoë 👩‍👧" and reply["kids"][0]["color"] == "#FF8A5B" and reply["jobs"][0]["days"] == [0, 4]
    for what, row in (("kid", {**reply["kids"][0], "points": 999, "streak": 99}), ("job", reply["jobs"][0])):
        again = home.ask("chores_edit", **{what: row})
        assert {**again, "id": None} == {**reply, "id": None}
    # Null takes a part away that can go.
    assert "when" not in home.ask("chores_edit", job={"id": job, "when": None})["jobs"][0]


# ── dinners ───────────────────────────────────────────────────────────────


def test_dinners_are_written_and_the_ones_written_most_come_first(home) -> None:
    assert home.ask("meal_set", day="2026-12-26", text=" Fish  pie ", note="With peas", icon="fish") == {
        "rev": home.book.rev, "day": "2026-12-26", "meal": {"text": "Fish pie", "note": "With peas", "icon": "fish", "from": "book"},
    }
    home.ask("meal_set", day="2026-12-27", text="Pizza", icon="pizza")
    home.ask("meal_set", day="2026-12-20", text="fish pie")
    home.ask("meal_set", day="2027-01-05", text="Tacos")
    reply = home.ask("meals_get")
    assert list(reply["meals"]) == ["2026-12-26", "2026-12-27"] and reply["often"] == ["Fish pie", "Tacos", "Pizza"]
    assert list(home.ask("meals_get", **{"from": "2027-01-01", "days": 31})["meals"]) == ["2027-01-05"]
    rev = home.book.rev
    assert home.ask("meal_set", day="2026-12-27", text="Pizza", icon="pizza")["rev"] == rev
    assert home.ask("meal_set", day="2026-12-27", text="")["meal"] is None
    assert list(home.ask("meals_get")["meals"]) == ["2026-12-26"]
    for odd in ({"days": 0}, {"days": 32}, {"from": "today"}, {"from": "1999-01-01"}, {"from": "9999-12-31"}):
        assert home.refusal("meals_get", **odd) == "invalid"
    for odd in ({"text": "A" * 121}, {"text": 5}, {"text": "A", "icon": "sushi"}, {"text": "A", "note": 5}, {"text": "A", "day": "2028-12-25"}):
        assert home.refusal("meal_set", **{"day": "2026-12-26", **odd}) == "invalid"


def test_a_calendar_fills_the_days_the_book_has_not(fb, home) -> None:
    events = [
        {"start": "2026-12-26T08:00:00-07:00", "end": "2026-12-26T09:00:00-07:00", "summary": "Pancakes"},
        # 18:30 at home.
        {"start": "2026-12-27T01:30:00+00:00", "end": "2026-12-27T02:00:00+00:00", "summary": "Curry"},
        {"start": "2026-12-26T20:00:00-07:00", "summary": "Cake"},
        {"start": "2026-12-26", "end": "2026-12-28", "summary": "Leftovers"},
        {"start": "2026-12-29", "end": "2026-12-30", "summary": "Pizza"},
        {"start": None, "summary": "Odd"}, {"start": "2026-12-28", "summary": " "}, {"start": "soon", "summary": 5},
    ]
    first = _Clock.now.date()
    planned = fb.dinners(events, first, 7)
    assert planned == {"2026-12-26": "Curry", "2026-12-27": "Leftovers", "2026-12-29": "Pizza"}
    assert fb.dinners(events, first, 1) | {"2026-12-26": "Curry"} == {"2026-12-26": "Curry"}
    home.ask("meal_set", day="2026-12-29", text="Soup")
    meals = home.book.meals_get({}, planned)["meals"]
    assert meals["2026-12-29"] == {"text": "Soup", "from": "book"} and meals["2026-12-26"] == {"text": "Curry", "from": "calendar"}


# ── the baby ──────────────────────────────────────────────────────────────


def _log(reply) -> list[tuple]:
    return [(one["kind"], one["at"], one.get("end")) for one in reply["log"]]


def test_a_new_sleep_ends_the_one_that_runs(home) -> None:
    assert home.refusal("baby_add", kind="sleep") == "not_found"
    mia = home.ask("baby_edit", baby={"name": "Mia", "born": "2026-11-02"})["id"]
    start = int(FRIDAY.timestamp())
    first = home.ask("baby_add", by="kid", kind="sleep")
    assert first["sleeping"] == first["id"] and first["log"][0] == {"id": first["id"], "baby": mia, "kind": "sleep", "at": start, "by": "Emma"}
    _go(hours=1)
    second = home.ask("baby_add", kind="sleep")
    assert second["sleeping"] == second["id"] and _log(second) == [("sleep", start + 3600, None), ("sleep", start, start + 3600)]
    # Waking up, and Undo of it.
    woke = home.ask("baby_change", id=second["id"], end=start + 3600)
    assert woke["sleeping"] is None
    assert home.ask("baby_change", id=second["id"], end=None)["sleeping"] == second["id"]
    assert home.refusal("baby_change", id=first["id"], end=None) == "invalid"
    # One written down later, from before: it ends where the next began.
    late = home.ask("baby_add", kind="sleep", at=start - 7200)
    assert late["sleeping"] == second["id"] and _log(late)[-1] == ("sleep", start - 7200, start)
    # Another baby's sleep is its own.
    leo = home.ask("baby_edit", baby={"name": "Leo"})["id"]
    assert home.refusal("baby_add", kind="wet") == "invalid"
    other = home.ask("baby_add", baby=leo, kind="sleep")
    assert other["sleeping"] == other["id"] and home.ask("baby_get", baby=mia)["sleeping"] == second["id"]


def test_a_sleep_that_ran_for_more_than_a_day_can_be_ended(home) -> None:
    home.ask("baby_edit", baby={"name": "Mia"})
    start, day = int(FRIDAY.timestamp()), 24 * 3600
    # Nobody said that it was over.
    line = home.ask("baby_add", kind="sleep")["id"]
    _go(hours=40)
    now = start + 40 * 3600
    reply = home.ask("baby_change", id=line, end=now)
    assert reply["sleeping"] is None and _log(reply) == [("sleep", start, start + day)]
    # With a better start it is not cut.
    home.ask("baby_change", id=line, end=None)
    assert _log(home.ask("baby_change", id=line, at=now - 7200, end=now)) == [("sleep", now - 7200, now)]
    # A new sleep ends it the same way.
    home.ask("baby_change", id=line, at=start, end=None)
    assert _log(home.ask("baby_add", kind="sleep"))[1] == ("sleep", start, start + day)
    # One that is over is still no longer than a day.
    assert home.refusal("baby_change", id=line, end=now) == "invalid"


def test_the_log_takes_each_kind_with_its_own_parts(home) -> None:
    home.ask("baby_edit", baby={"name": "Mia"})
    now = int(FRIDAY.timestamp())
    line = home.ask("baby_add", kind="bottle", at=now - 60.7, amount=4.5, unit="oz")
    assert line["log"][0]["at"] == now - 61 or line["log"][0]["at"] == now - 60
    assert (line["log"][0]["amount"], line["log"][0]["unit"]) == (4.5, "oz")
    # A device's clock may be a little ahead.
    assert home.ask("baby_add", kind="wet", at=now + 90)["log"][0]["at"] == now
    home.ask("baby_add", kind="breast", side="left", at=now - 900, end=now)
    for odd in (
        {"kind": "nap"}, {"kind": ["wet"]}, {"kind": "wet", "amount": 5}, {"kind": "bottle", "amount": -1}, {"kind": "bottle", "unit": "cups"},
        {"kind": "breast", "side": "both"}, {"kind": "wet", "at": now + 3600}, {"kind": "wet", "at": now - 91 * 86400},
        {"kind": "wet", "at": "now"}, {"kind": "sleep", "at": now, "end": now - 60}, {"kind": "sleep", "at": now - 90000, "end": now},
    ):
        assert home.refusal("baby_add", **odd) == "invalid", odd
    changed = home.ask("baby_change", id=line["id"], amount=None, unit=None, at=now - 30)
    assert next(one for one in changed["log"] if one["id"] == line["id"]) == {
        "id": line["id"], "baby": line["log"][0]["baby"], "kind": "bottle", "at": now - 30, "by": "Mum",
    }
    assert line["id"] not in {one["id"] for one in home.ask("baby_remove", id=line["id"])["log"]}


def test_the_log_is_kept_for_ninety_days(home) -> None:
    home.ask("baby_edit", baby={"name": "Mia"})
    home.ask("baby_add", kind="bath")
    _go(days=13)
    assert home.ask("baby_get")["log"] == [] and len(home.ask("baby_get", hours=14 * 24)["log"]) == 1
    assert home.refusal("baby_get", hours=14 * 24 + 1) == "invalid"
    _go(days=78)
    home.ask("baby_get")
    assert home.book._log == []


# ── medicines ─────────────────────────────────────────────────────────────


def _pill(home, **more) -> str:
    who = home.ask("medicines_edit", who={"name": "Ann"})["id"]
    return home.ask("medicines_edit", medicine={"who": who, "name": "Iron", "times": ["20:00", "08:00"], **more})["id"]


def test_a_dose_counts_once_and_comes_back(home) -> None:
    pill = _pill(home, left=30, full=30, per=2, form="tablet")
    reply = home.ask("medicine_take", medicine=pill, time="08:00", on=True)
    assert reply["taken"] == {"2026-12-25": {pill: {"08:00": int(FRIDAY.timestamp())}}} and reply["medicines"][0]["left"] == 28
    assert home.ask("medicine_take", medicine=pill, time="08:00", on=True)["medicines"][0]["left"] == 28
    # How much one is now makes no difference to what was taken.
    home.ask("medicines_edit", medicine={"id": pill, "per": 5})
    reply = home.ask("medicine_take", medicine=pill, time="08:00", on=False)
    assert reply["taken"] == {} and reply["medicines"][0]["left"] == 30
    assert home.ask("medicine_take", medicine=pill, time="08:00", on=False)["medicines"][0]["left"] == 30
    for odd in ({"time": "09:00"}, {"time": "8:00"}, {}, {"time": "08:00", "day": "2026-12-26"}, {"time": "08:00", "day": "2026-12-17"}):
        assert home.refusal("medicine_take", medicine=pill, on=True, **odd) == "invalid"
    # An empty bottle gives back only what was in it.
    home.ask("medicines_edit", medicine={"id": pill, "left": 1})
    assert home.ask("medicine_take", medicine=pill, time="20:00", on=True)["medicines"][0]["left"] == 0
    assert home.ask("medicine_take", medicine=pill, time="20:00", on=False)["medicines"][0]["left"] == 1


def test_no_day_before_a_medicine_was_made_is_missed(home) -> None:
    pill = _pill(home)
    assert home.ask("medicines_get")["medicines"][0]["since"] == "2026-12-25"
    assert home.refusal("medicine_take", medicine=pill, time="08:00", on=True, day="2026-12-24") == "invalid"
    _go(days=3)
    # It is the integration's own.
    home.ask("medicines_edit", medicine={"id": pill, "since": "2020-01-01", "times": ["07:00"]})
    assert home.ask("medicines_get")["medicines"][0]["since"] == "2026-12-25"
    home.load()
    assert home.ask("medicines_get")["medicines"][0]["since"] == "2026-12-25"


def test_a_medicine_from_before_has_the_day_of_its_first_dose(home) -> None:
    first, second, none = _pill(home), _pill(home, as_needed=True), _pill(home)
    home.ask("medicine_take", medicine=first, time="08:00", on=True)
    home.ask("medicine_take", medicine=second, on=True)
    _go(days=2)
    home.ask("medicine_take", medicine=first, time="08:00", on=True)
    for medicine in _FakeStore.files[KEY]["medicines"].values():
        del medicine["since"]
    home.load()
    since = {one["id"]: one["since"] for one in home.ask("medicines_get")["medicines"]}
    assert since == {first: "2026-12-25", second: "2026-12-25", none: "2026-12-27"}


def _taken(reply, pill) -> list[str]:
    return sorted(reply["taken"].get("2026-12-25", {}).get(pill, {}))


@pytest.mark.parametrize(("times", "taken", "after", "stays"), [
    (["08:00"], ["08:00"], ["09:30"], ["09:30"]),
    (["08:00", "20:00"], ["08:00"], ["09:00", "21:00"], ["09:00"]),
    # In their order, also where another is nearer.
    (["08:00", "12:00"], ["08:00"], ["11:00", "15:00"], ["11:00"]),
    (["08:00"], ["08:00"], ["09:00", "20:00"], ["09:00"]),
    (["08:00"], ["08:00"], ["06:00", "08:00"], ["08:00"]),
    # The evening's dose is not taken by the one that is gone.
    (["08:00", "20:00"], ["08:00"], ["20:00"], ["08:00"]),
    (["08:00", "20:00"], ["08:00"], ["20:30"], ["08:00"]),
    (["08:00", "20:00"], ["08:00", "20:00"], ["20:30"], ["08:00", "20:30"]),
])
def test_a_dose_that_was_taken_stays_taken_when_its_time_moves(home, times, taken, after, stays) -> None:
    pill = _pill(home, times=times, left=10)
    for time in taken:
        home.ask("medicine_take", medicine=pill, time=time, on=True)
    at = int(FRIDAY.timestamp())
    _go(minutes=5)
    reply = home.ask("medicines_edit", medicine={"id": pill, "times": after})
    assert _taken(reply, pill) == stays and set(reply["taken"]["2026-12-25"][pill].values()) == {at}
    # The same dose again costs nothing, and taken back it all comes back.
    for time in set(stays) & set(after):
        reply = home.ask("medicine_take", medicine=pill, time=time, on=True)
    assert reply["medicines"][0]["left"] == 10 - len(taken)
    for time in stays:
        reply = home.ask("medicine_take", medicine=pill, time=time, on=False)
    assert reply["medicines"][0]["left"] == 10 and reply["taken"] == {}


def test_a_dose_stays_taken_over_as_needed_and_back(home) -> None:
    pill = _pill(home, times=["08:00"])
    home.ask("medicine_take", medicine=pill, time="08:00", on=True)
    home.ask("medicines_edit", medicine={"id": pill, "as_needed": True})
    reply = home.ask("medicines_edit", medicine={"id": pill, "as_needed": False, "times": ["09:00"]})
    assert _taken(reply, pill) == ["09:00"]


def test_one_that_is_taken_as_needed(home) -> None:
    pill = _pill(home, as_needed=True, left=2)
    now = int(FRIDAY.timestamp())
    assert home.ask("medicines_get")["medicines"][0]["times"] == []
    home.ask("medicine_take", medicine=pill, on=True)
    # Sent twice by a bad line.
    reply = home.ask("medicine_take", medicine=pill, on=True)
    assert reply["extra"] == [{"medicine": pill, "at": now}] and reply["medicines"][0]["left"] == 1
    _go(minutes=2)
    assert len(home.ask("medicine_take", medicine=pill, on=True)["extra"]) == 2
    reply = home.ask("medicine_take", medicine=pill, on=False)
    assert reply["extra"] == [{"medicine": pill, "at": now}] and reply["medicines"][0]["left"] == 1
    _go(days=8)
    assert home.ask("medicines_get")["extra"] == []


def test_the_most_it_held_stands_in_for_full(home) -> None:
    pill = _pill(home, left=20)

    def row(**change):
        if change:
            home.ask("medicines_edit", medicine={"id": pill, **change})
        return home.ask("medicines_get")["medicines"][0]

    assert row()["full"] == 20 and "most" not in row() and "form" not in row()
    home.ask("medicine_take", medicine=pill, time="08:00", on=True)
    assert (row()["left"], row()["full"]) == (19, 20)
    # A device sends the row back with a new count, and nobody set full.
    assert row(**{**row(), "left": 60})["full"] == 60
    home.load()
    assert row(left=5)["full"] == 60
    assert row(full=30)["full"] == 30 and row(left=40)["full"] == 30
    assert row(full=None)["full"] == 60
    assert "full" not in row(left=None)
    assert home.refusal("medicines_edit", medicine={"id": pill, "form": "syrup"}) == "invalid"
    assert row(form="softgel")["form"] == "softgel" and "form" not in row(form=None)


def test_a_person_that_goes_takes_the_medicines_along(home) -> None:
    pill = _pill(home)
    who = home.ask("medicines_get")["people"][0]["id"]
    assert home.refusal("medicines_edit", medicine={"id": pill, "times": []}) == "invalid"
    assert home.refusal("medicines_edit", medicine={"who": "nothere1", "name": "A", "times": ["08:00"]}) == "not_found"
    reply = home.ask("medicines_edit", who={"id": who}, remove=True)
    assert reply["people"] == reply["medicines"] == []


# ── the file, the number and what stays private ───────────────────────────


def _full(home) -> None:
    kid = _kid(home)
    job = _job(home, kid, check=True)
    home.ask("chore_done", by="kid", job=job, on=True)
    home.ask("chores_edit", reward={"name": "Zoo", "cost": 5})
    home.ask("meal_set", day="2026-12-26", text="Curry", note="Mild")
    home.ask("baby_edit", baby={"name": "Mia"})
    home.ask("baby_add", kind="bottle", amount=90, unit="ml")
    pill = _pill(home, left=9)
    home.ask("medicine_take", medicine=pill, time="08:00", on=True)


def test_a_restart_reads_it_all_back(home) -> None:
    _full(home)
    asked = ("chores_get", "meals_get", "baby_get", "medicines_get")
    before = [home.ask(op) for op in asked]
    home.load()
    assert [home.ask(op) for op in asked] == before


def _spoiled(value, at: list[int]):
    """Every version of a stored value with one place of it damaged."""
    odd = (None, "x", -5, 1e300, [], {"x": 1}, [None, {"at": "x"}])
    if isinstance(value, dict):
        for key in value:
            yield from ({**value, key: other} for other in odd)
            yield from ({**value, key: one} for one in _spoiled(value[key], at))
    elif isinstance(value, list):
        for place in range(len(value)):
            yield from ([*value[:place], other, *value[place + 1:]] for other in odd)
            yield from ([*value[:place], one, *value[place + 1:]] for one in _spoiled(value[place], at))


def test_a_damaged_file_never_stops_it(home) -> None:
    _full(home)
    good = json.loads(json.dumps(_FakeStore.files[KEY]))
    asked = ("chores_get", "meals_get", "baby_get", "medicines_get")
    tried = 0
    for bad in (*_spoiled(good, []), None):
        _FakeStore.files[KEY] = bad
        home.load()
        for op in asked:
            home.ask(op)
        tried += 1
    assert tried > 300


def test_a_file_that_cannot_be_read_is_never_saved_over(fb, home) -> None:
    _full(home)
    kept = json.loads(json.dumps(_FakeStore.files[KEY]))
    heard = []
    _FakeStore.unreadable = {KEY}
    home.load()
    home.book.async_add_listener(lambda: heard.append(home.book.rev))
    for op, sent in (("chores_get", {}), ("meals_get", {}), ("chores_edit", {"kid": {"name": "Leo"}}), ("baby_add", {"kind": "wet"})):
        with pytest.raises(fb.BookError) as refused:
            home.ask(op, **sent)
        assert refused.value.code == "unavailable"
    asyncio.run(home.book.async_shutdown())
    assert _FakeStore.files[KEY] == kept and not home.book.is_read and heard == []
    # The disk is there again: it is read at the next ask, but not at each.
    home.load()
    _FakeStore.unreadable = set()
    with pytest.raises(fb.BookError):
        home.ask("chores_get")
    home.book.async_add_listener(lambda: heard.append(home.book.rev))
    _go(minutes=1)
    assert [one["name"] for one in home.ask("chores_get")["kids"]] == ["Emma"]
    # Who shows such a tile hears that there is something to ask for.
    assert heard == [home.book.rev] and home.book.rev >= kept["rev"]
    home.ask("chores_edit", kid={"name": "Leo"})
    assert len(_FakeStore.files[KEY]["kids"]) == 2 and _FakeStore.files[KEY]["medicines"] == kept["medicines"]


@pytest.mark.parametrize("odd", ["x", 5, [1]])
def test_a_file_that_is_no_book_is_left_alone(fb, home, odd) -> None:
    _FakeStore.files[KEY] = odd
    home.load()
    with pytest.raises(fb.BookError) as refused:
        home.ask("chores_edit", kid={"name": "Leo"})
    assert refused.value.code == "unavailable" and _FakeStore.files[KEY] == odd


def test_a_book_that_could_not_be_read_is_tried_again_by_itself(fb, home) -> None:
    _full(home)
    _FakeStore.unreadable = {KEY}
    home.load()
    assert len(home.later) == 1
    _go(minutes=1)
    home.run_later()
    assert not home.book.is_read and len(home.later) == 1
    _FakeStore.unreadable = set()
    _go(minutes=6)
    home.run_later()
    assert home.book.is_read and home.later == [] and len(home.ask("chores_get")["kids"]) == 1
    # One that is unloaded asks no more.
    _FakeStore.unreadable = {KEY}
    home.load()
    asyncio.run(home.book.async_shutdown())
    assert home.later == []


def test_every_change_raises_the_number_and_tells(home) -> None:
    heard = []
    stop = home.book.async_add_listener(lambda: heard.append(home.book.rev))
    kid = _kid(home)
    job = _job(home, kid)
    home.ask("chore_done", job=job, on=True)
    assert len(heard) == 3 and heard == sorted(set(heard)) and heard[0] >= int(FRIDAY.timestamp())
    home.ask("chores_get")
    home.ask("chore_done", job=job, on=True)
    assert len(heard) == 3
    stop()
    home.ask("chore_done", job=job, on=False)
    assert len(heard) == 3
    # A clock that went back, or a file of a backup, does not take it down.
    rev = home.book.rev
    _go(days=-3)
    home.ask("chores_edit", kid={"id": kid, "name": "Zoe"})
    assert home.book.rev > rev


def test_nothing_private_is_written_to_the_log(home, caplog) -> None:
    caplog.set_level(logging.DEBUG)
    _full(home)
    home.refusal("chores_edit", kid={"name": "Emma" * 20})
    _FakeStore.files[KEY]["kids"] = {"bad": {"name": "Emma"}}
    home.load()

    async def fails(*_a, **_k):
        raise RuntimeError("Curry at Emma's")

    home.hass.states = types.SimpleNamespace(get=lambda _: object())
    home.hass.services = types.SimpleNamespace(async_call=fails)
    sys.modules["homeassistant.core"].Context = lambda **_: None
    for name, held in (("homeassistant.auth", {}), ("homeassistant.auth.permissions", {}), ("homeassistant.auth.permissions.const", {"POLICY_READ": "read"})):
        module = types.ModuleType(name)
        module.__dict__.update(held)
        sys.modules[name] = module
    sys.modules["homeassistant.util.dt"].start_of_local_day = lambda day: datetime(day.year, day.month, day.day, tzinfo=HOME)
    assert list(home.ask("meals_get", by=None, entity_id="calendar.food")["meals"]) == ["2026-12-26"]
    assert "could not be read: RuntimeError" in caplog.text
    assert home.refusal("meals_get", entity_id="light.a") == "invalid"
    for word in ("Emma", "Curry", "Iron", "Mia", "Ann"):
        assert word not in caplog.text


def test_the_rest_of_the_integration_only_knows_its_number() -> None:
    ops = {"chores_get", "chore_done", "chore_check", "reward_take", "reward_undo", "chores_edit", "meals_get", "meal_set",
           "baby_get", "baby_add", "baby_change", "baby_remove", "baby_edit", "medicines_get", "medicine_take", "medicines_edit"}
    views, setup, sockets = ((_DIR / name).read_text() for name in ("wa_v2_views.py", "__init__.py", "subjects_ws.py"))
    for op in ops:
        assert f'"{op}": _family_op("{op}"),' in views and f'"wrist_assistant/{op}", vol.Extra: object}}' in sockets
    assert "register_capability(FAMILY_BOOK_CAPABILITY)" in setup and "runtime_data.family_book = family_book" in setup
    # Nobody else reads it.
    for file in _DIR.glob("*.py"):
        if file.name not in ("__init__.py", "api.py", "const.py", "family_book.py", "subjects_ws.py", "wa_v2_views.py", "ready_page.py"):
            assert "family_book" not in file.read_text(), file.name
    # But a ready-made page, which asks whether there is a child in it and gets ids.
    lines = [line.strip() for line in (_DIR / "ready_page.py").read_text().splitlines() if "book." in line and "``" not in line]
    assert lines == ["return book.ids() if book is not None and book.is_read else None"]
    lines = [line.strip() for line in (_DIR / "api.py").read_text().splitlines() if 'body["family_book"]' in line]
    assert lines == ['body["family_book"] = int(book.rev)']


def test_a_ready_made_page_is_told_ids_and_no_name(home) -> None:
    assert home.book.ids() == {"kids": [], "babies": [], "medicines": []}
    kid = _kid(home, "Mia")
    assert home.book.ids()["kids"] == [kid] and "Mia" not in str(home.book.ids())


def test_a_home_without_the_book_says_so(fb, home) -> None:
    home.book = None
    with pytest.raises(fb.BookError) as refused:
        asyncio.run(fb.async_run(home.hass, None, "chores_get", {}, "mum"))
    assert refused.value.code == "unavailable" and len(fb.OPS) == 16
