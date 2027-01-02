"""Calendars by days, and changing them (``calendar_edit.py``), with stubbed
Home Assistant modules: who may do what, which days, a calendar that fails or
hangs, and the same request twice. ``test_calendar_edit_home.py`` does it with a
real calendar."""

from __future__ import annotations

import asyncio
import importlib
import sys
import types
from datetime import date, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_calendar_edit_pkg"
DENVER = ZoneInfo("America/Denver")
FAMILY, WORK, HOLIDAYS, AWAY = "calendar.family", "calendar.work", "calendar.holidays", "calendar.away"
ALL = 7


def event(title, start, end, **more):
    return SimpleNamespace(summary=title, start=start, end=end, **{"uid": None, "recurrence_id": None, "rrule": None, "location": None, "description": None, **more})


class Calendar:
    def __init__(self, features: int | None, events=()):
        self.supported_features, self.events = features, list(events)
        self.told: list[tuple] = []
        self.asked: list[tuple] = []
        self.fails = self.hangs = False
        self.context = None

    def async_set_context(self, context):
        self.context = context

    async def _tell(self, *what):
        self.told.append(what)
        if self.hangs:
            await asyncio.sleep(3600)
        if self.fails:
            raise RuntimeError("no")

    async def async_get_events(self, hass, start, end):
        self.asked.append((start, end))
        if self.hangs:
            await asyncio.sleep(3600)
        if self.fails:
            raise RuntimeError("no")
        return self.events

    async def async_create_event(self, **held):
        await self._tell("add", held)

    async def async_update_event(self, uid, held, recurrence_id=None, recurrence_range=None):
        await self._tell("change", uid, held, recurrence_id, recurrence_range)

    async def async_delete_event(self, uid, recurrence_id=None, recurrence_range=None):
        await self._tell("remove", uid, recurrence_id, recurrence_range)


class Hass:
    def __init__(self):
        self.calendars = {FAMILY: Calendar(ALL), WORK: Calendar(3), HOLIDAYS: Calendar(None), AWAY: Calendar(ALL)}
        self.data = {"calendar": SimpleNamespace(get_entity=self.calendars.get)}
        self.config = SimpleNamespace(time_zone="America/Denver")
        self.states = SimpleNamespace(get=self._state, async_all=lambda domain: [self._state(one) for one in self.calendars])
        self.auth = SimpleNamespace(async_get_user=self._user)

    def _state(self, one):
        if one not in self.calendars:
            return None
        return SimpleNamespace(entity_id=one, state="unavailable" if one == AWAY else "off", attributes={"friendly_name": one.split(".")[1].title()})

    async def _user(self, user_id):
        may = {
            "mum": {one: ("read", "control") for one in self.calendars}, "guest": {FAMILY: ("read",), WORK: ("read", "control")}, "gone": {},
        }.get(user_id)
        return None if may is None else SimpleNamespace(
            is_active=user_id != "gone", permissions=SimpleNamespace(check_entity=lambda one, policy: policy in may.get(one, ())))

    def async_create_task(self, work, name=None):
        return asyncio.get_running_loop().create_task(work)


@pytest.fixture
def ce(monkeypatch):
    def stub(name: str, **held) -> None:
        module = types.ModuleType(name)
        module.__path__ = []
        for key, value in held.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)

    for name in ("homeassistant", "homeassistant.auth", "homeassistant.auth.permissions"):
        stub(name)
    stub("homeassistant.auth.permissions.const", POLICY_READ="read", POLICY_CONTROL="control")
    dt_util = SimpleNamespace(DEFAULT_TIME_ZONE=DENVER)
    stub("homeassistant.util", dt=dt_util)
    package = types.ModuleType(_PKG)
    package.__path__ = [str(_DIR)]
    monkeypatch.setitem(sys.modules, _PKG, package)
    module = importlib.import_module(f"{_PKG}.calendar_edit")
    monkeypatch.setattr(module, "READ_SECONDS", 0.05)
    monkeypatch.setattr(module, "WRITE_SECONDS", 0.05)
    yield module
    sys.modules.pop(f"{_PKG}.calendar_edit", None)


NEW = {"calendar": FAMILY, "title": " Dentist ", "start": "2027-01-05T09:30:00-07:00", "end": "2027-01-05T10:15:00-07:00", "all_day": False, "request": "request-1"}


def refused(ce, work) -> str:
    with pytest.raises(ce.CalendarEditError) as info:
        asyncio.run(work)
    assert info.value.message and "—" not in info.value.message
    return info.value.code


def test_the_list_says_what_a_person_can_do(ce) -> None:
    calendars = ce.CalendarEdit(Hass())
    got = asyncio.run(calendars.async_list("mum"))
    assert got["time_zone"] == "America/Denver"
    can = {row["id"]: (row["can_add"], row["can_change"], row["can_remove"]) for row in got["calendars"]}
    # One that is away takes nothing now, and Work can add and remove only.
    assert can == {AWAY: (False,) * 3, FAMILY: (True,) * 3, HOLIDAYS: (False,) * 3, WORK: (True, False, True)}
    assert [row["name"] for row in got["calendars"]] == ["Away", "Family", "Holidays", "Work"]
    guest = asyncio.run(calendars.async_list("guest"))["calendars"]
    assert [(row["id"], row["can_add"]) for row in guest] == [(FAMILY, False), (WORK, True)]
    assert refused(ce, calendars.async_list("gone")) == refused(ce, calendars.async_list("nobody")) == "not_permitted"


def test_the_events_of_some_days(ce) -> None:
    hass = Hass()
    hass.calendars[FAMILY].events = [
        event("Late", datetime(2027, 1, 5, 4, tzinfo=ZoneInfo("UTC")), datetime(2027, 1, 5, 5, tzinfo=ZoneInfo("UTC")), uid="u1", rrule="FREQ=WEEKLY", recurrence_id="20270104T210000"),
        event("No zone", datetime(2027, 1, 4, 8), datetime(2027, 1, 4, 9), location=" Gym ", description=" "),
        event("Trip", date(2027, 1, 4), date(2027, 1, 7), description="n" * 5000),
    ]
    got = asyncio.run(ce.CalendarEdit(hass).async_events({"calendars": [FAMILY, AWAY, "calendar.none", FAMILY], "from": "2027-01-04", "to": "2027-01-11"}, "mum"))
    assert got["failed"] == [AWAY, "calendar.none"] and got["time_zone"] == "America/Denver"
    trip, gym, late = got["events"]
    assert (trip["title"], trip["start"], trip["end"], trip["all_day"]) == ("Trip", "2027-01-04", "2027-01-07", True)
    assert len(trip["note"]) == 4000 and trip["note_cut"] is True
    assert gym == {"calendar": FAMILY, "title": "No zone", "start": "2027-01-04T08:00:00-07:00", "end": "2027-01-04T09:00:00-07:00", "all_day": False, "place": "Gym"}
    # By the home's clock it is the evening before.
    assert late["start"] == "2027-01-04T21:00:00-07:00" and (late["uid"], late["rrule"], late["recurrence_id"]) == ("u1", "FREQ=WEEKLY", "20270104T210000")
    [(start, end)] = hass.calendars[FAMILY].asked
    assert (start.isoformat(), end.isoformat()) == ("2027-01-04T00:00:00-07:00", "2027-01-11T00:00:00-07:00")


def test_a_week_with_a_short_day_begins_and_ends_at_midnight(ce) -> None:
    hass = Hass()
    asyncio.run(ce.CalendarEdit(hass).async_events({"calendars": [FAMILY], "from": "2027-03-08", "to": "2027-03-15"}, "mum"))
    [(start, end)] = hass.calendars[FAMILY].asked
    assert (start.isoformat(), end.isoformat()) == ("2027-03-08T00:00:00-07:00", "2027-03-15T00:00:00-06:00")


def test_a_calendar_that_fails_or_hangs_takes_nothing_from_the_others(ce) -> None:
    hass = Hass()
    hass.calendars[FAMILY].events = [event("Here", date(2027, 1, 4), date(2027, 1, 5))]
    hass.calendars[WORK].fails = hass.calendars[HOLIDAYS].hangs = True
    got = asyncio.run(ce.CalendarEdit(hass).async_events({"calendars": [WORK, HOLIDAYS, FAMILY], "from": "2027-01-04", "to": "2027-01-05"}, "mum"))
    assert [row["title"] for row in got["events"]] == ["Here"] and got["failed"] == [WORK, HOLIDAYS]
    # What a person may not read is not read.
    guest = asyncio.run(ce.CalendarEdit(hass).async_events({"calendars": [HOLIDAYS, FAMILY], "from": "2027-01-04", "to": "2027-01-05"}, "guest"))
    assert guest["failed"] == [HOLIDAYS] and len(hass.calendars[HOLIDAYS].asked) == 1


@pytest.mark.parametrize("wrong", [
    {"calendars": []}, {"calendars": "calendar.family"}, {"calendars": ["light.a"]}, {"calendars": [f"calendar.c{i}" for i in range(13)]},
    {"from": "2027-1-4"}, {"from": "2027-02-30"}, {"to": "2027-01-04"}, {"to": "2027-01-01"}, {"to": "2027-03-08"}, {"to": 5}, {"from": "2027-01-04T00:00:00"},
])
def test_events_of_a_wrong_request(ce, wrong) -> None:
    assert refused(ce, ce.CalendarEdit(Hass()).async_events({"calendars": [FAMILY], "from": "2027-01-04", "to": "2027-01-11", **wrong}, "mum")) == "invalid"


def test_adding_one(ce) -> None:
    hass = Hass()
    calendars = ce.CalendarEdit(hass)
    asyncio.run(calendars.async_add({**NEW, "place": " Main St ", "note": ""}, "mum", context="who"))
    [(_, held)] = hass.calendars[FAMILY].told
    assert held == {
        "summary": "Dentist", "location": "Main St", "dtstart": datetime(2027, 1, 5, 9, 30, tzinfo=DENVER), "dtend": datetime(2027, 1, 5, 10, 15, tzinfo=DENVER),
    }
    assert hass.calendars[FAMILY].context == "who"
    asyncio.run(calendars.async_add({**NEW, "all_day": True, "start": "2027-01-05", "end": "2027-01-08", "request": "request-2"}, "mum"))
    assert hass.calendars[FAMILY].told[1][1] == {"summary": "Dentist", "dtstart": date(2027, 1, 5), "dtend": date(2027, 1, 8)}


def test_the_same_request_again_adds_nothing_twice(ce) -> None:
    hass = Hass()
    calendars, family = ce.CalendarEdit(hass), hass.calendars[FAMILY]

    async def twice():
        # At the same time, and once more after it.
        await asyncio.gather(calendars.async_add(NEW, "mum"), calendars.async_add(NEW, "mum"))
        await calendars.async_add(NEW, "mum")

    asyncio.run(twice())
    assert len(family.told) == 1
    # Another person's device may have made the same word up.
    asyncio.run(calendars.async_add({**NEW, "calendar": WORK}, "guest"))
    assert len(hass.calendars[WORK].told) == 1


def test_one_that_failed_may_be_tried_again(ce) -> None:
    hass = Hass()
    calendars, family = ce.CalendarEdit(hass), hass.calendars[FAMILY]
    family.fails = True
    assert refused(ce, calendars.async_add(NEW, "mum")) == "failed"
    family.fails = False
    asyncio.run(calendars.async_add(NEW, "mum"))
    assert len(family.told) == 2


def test_a_slow_calendar_is_asked_once(ce) -> None:
    hass = Hass()
    calendars, family = ce.CalendarEdit(hass), hass.calendars[FAMILY]
    family.hangs = True

    async def patient():
        for _ in range(2):
            with pytest.raises(ce.CalendarEditError) as info:
                await calendars.async_add(NEW, "mum")
            assert info.value.code == "failed"

    asyncio.run(patient())
    assert len(family.told) == 1


@pytest.mark.parametrize("wrong", [
    {"title": " "}, {"title": None}, {"title": "x" * 201}, {"place": 4}, {"note": "n" * 4001}, {"all_day": 1}, {"all_day": None}, {"request": "short"}, {"request": None},
    {"start": "2027-01-05T09:30:00"}, {"start": "2027-01-05"}, {"end": "2027-01-05T09:30:00-07:00"}, {"end": "2027-01-05T09:00:00-07:00"}, {"start": "soon, maybe"},
    {"all_day": True}, {"all_day": True, "start": "2027-01-05", "end": "2027-01-05"}, {"calendar": "light.a"}, {"calendar": None},
])
def test_an_event_that_is_wrong(ce, wrong) -> None:
    hass = Hass()
    assert refused(ce, ce.CalendarEdit(hass).async_add({**NEW, **wrong}, "mum")) == "invalid"
    assert hass.calendars[FAMILY].told == []


def test_the_hour_that_comes_twice(ce) -> None:
    """From 1:30 to 1:15 by the clock on the wall, and 45 minutes long."""
    hass = Hass()
    asyncio.run(ce.CalendarEdit(hass).async_add({**NEW, "start": "2027-11-07T01:30:00-06:00", "end": "2027-11-07T01:15:00-07:00"}, "mum"))
    held = hass.calendars[FAMILY].told[0][1]
    assert held["dtend"].timestamp() - held["dtstart"].timestamp() == timedelta(minutes=45).total_seconds()


def test_changing_and_removing(ce) -> None:
    hass = Hass()
    calendars, family = ce.CalendarEdit(hass), hass.calendars[FAMILY]
    change = {key: value for key, value in NEW.items() if key != "request"}
    asyncio.run(calendars.async_change({**change, "uid": "u", "place": ""}, "mum"))
    kind, uid, held, one, reach = family.told[0]
    # A place taken away is said, a note that was not sent is left alone.
    assert (kind, uid, one, reach, held["location"], "description" in held) == ("change", "u", None, None, "", False)
    asyncio.run(calendars.async_remove({"calendar": FAMILY, "uid": "u", "recurrence_id": "20270105", "range": ""}, "mum"))
    assert family.told[1] == ("remove", "u", "20270105", None)
    # This and all after it: only where nothing can get lost by it
    # (test_calendar_series_home.py), and a calendar that is not is never asked.
    later = {"uid": "u", "recurrence_id": "20270105", "range": "THISANDFUTURE"}
    assert refused(ce, calendars.async_change({**change, **later}, "mum")) == "not_supported"
    assert refused(ce, calendars.async_remove({"calendar": FAMILY, **later}, "mum")) == "not_supported"
    assert len(family.told) == 2 and not any(row["can_all_after"] for row in asyncio.run(calendars.async_list("mum"))["calendars"])
    for wrong in ({"uid": ""}, {"uid": None}, {"range": "ALL"}, {"range": "THISANDFUTURE"}, {"recurrence_id": 5}):
        assert refused(ce, calendars.async_remove({"calendar": FAMILY, "uid": "u", **wrong}, "mum")) == "invalid"


def test_who_may_and_what_a_calendar_can(ce) -> None:
    hass = Hass()
    calendars = ce.CalendarEdit(hass)
    gone = {"uid": "u"}
    assert refused(ce, calendars.async_add(NEW, "guest")) == "not_permitted"
    # One they may not even see is not there for them.
    assert refused(ce, calendars.async_add({**NEW, "calendar": HOLIDAYS}, "guest")) == "not_found"
    assert refused(ce, calendars.async_add({**NEW, "calendar": "calendar.none"}, "mum")) == "not_found"
    assert refused(ce, calendars.async_add({**NEW, "calendar": HOLIDAYS}, "mum")) == "not_supported"
    assert refused(ce, calendars.async_change({**NEW, **gone, "calendar": WORK}, "mum")) == "not_supported"
    assert refused(ce, calendars.async_remove({**gone, "calendar": AWAY}, "mum")) == "failed"
    hass.data.clear()
    assert refused(ce, calendars.async_add(NEW, "mum")) == "not_found"
    assert all(not row["can_add"] for row in asyncio.run(calendars.async_list("mum"))["calendars"])
