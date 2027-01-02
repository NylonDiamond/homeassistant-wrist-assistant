"""This and all after it, in a real Home Assistant with its own Local calendar
(calendar_series.py). Skipped without one, as test_calendar_edit_home.py, which
says how to run it. Run it on the newest Home Assistant and on 2024.8.0:

    uv venv --python 3.12 /tmp/old && VIRTUAL_ENV=/tmp/old uv pip install homeassistant==2024.8.0 ical==8.1.1 "josepy<2" -r tests/requirements.txt
    /tmp/old/bin/python -m pytest tests/test_calendar_edit_home.py tests/test_calendar_series_home.py
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from test_calendar_edit_home import FAMILY, home, signed  # noqa: F401 (fixtures)

ZONE = ZoneInfo("America/Denver")
LATER = "THISANDFUTURE"


@pytest.fixture
def piano(home, signed):
    """A calendar with one series in it, and nothing of the test before."""
    entity = home.hass.data["calendar"].get_entity(FAMILY)
    entity._calendar.events.clear()
    return Series(home, signed, entity)


class Series:
    def __init__(self, home, signed, entity) -> None:
        self.home, self.signed, self.entity = home, signed, entity

    def make(self, rule, start=datetime(2027, 1, 4, 10, tzinfo=ZONE), hours=1, title="Piano", days=1, **more) -> None:
        end = start + (timedelta(hours=hours) if isinstance(start, datetime) else timedelta(days=days))
        self.home.run(self.entity.async_create_event(summary=title, dtstart=start, dtend=end, rrule=rule, **more))

    def load(self, ics) -> None:
        from ical.calendar_stream import IcsCalendarStream

        self.entity._calendar = IcsCalendarStream.calendar_from_ics(ics)

    def all(self, first="2027-01-01", after="2027-03-01"):
        status, reply = self.signed("events_get", calendars=[FAMILY], **{"from": first, "to": after})
        assert status == 200 and reply["failed"] == []
        return reply["events"]

    def seen(self, first="2027-01-01", after="2027-03-01"):
        """``01-04 10-11`` for each, with its title when that is another."""
        def one(row):
            hours = "" if row["all_day"] else f" {row['start'][11:13]}-{row['end'][11:13]}"
            return row["start"][5:10] + hours + ("" if row["title"] == "Piano" else f" {row['title']}")
        return [one(row) for row in self.all(first, after)]

    def on(self, day):
        [row] = [row for row in self.all("2026-12-01", "2027-01-31") + self.all("2027-01-31", "2027-04-01") if row["start"][5:10] == day]
        return {"calendar": FAMILY, "uid": row["uid"], "recurrence_id": row["recurrence_id"]}

    def change(self, which, start, end, range=LATER, title="Piano", **more):
        return self.signed("event_change", **which, range=range, title=title, start=at(start), end=at(end), all_day=len(start) == 5, **more)

    def remove(self, which, range=LATER):
        return self.signed("event_remove", **which, range=range)


def at(text):
    """``01-11 10`` of 2027, by the home's clock."""
    if len(text) == 5:
        return f"2027-{text}"
    return datetime.strptime(f"2027-{text}", "%Y-%m-%d %H").replace(tzinfo=ZONE).isoformat()


OK = (200, {"ok": True})
MONDAYS = ["01-04 10-11", "01-11 10-11", "01-18 10-11", "01-25 10-11"]


def test_a_second_change_keeps_the_earlier_ones(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    which = piano.on("01-11")
    assert piano.change(which, "01-11 11", "01-11 12") == OK
    assert piano.seen(after="2027-02-01") == ["01-04 10-11", "01-11 11-12", "01-18 11-12", "01-25 11-12"]
    # The answer got lost and it is sent again: nothing is there by that name.
    status, reply = piano.change(which, "01-11 11", "01-11 12")
    assert status == 409 and reply["error"] == "not_found"
    # Really a second time, and a third, each from the same day on.
    for hour in (14, 16):
        assert piano.change(piano.on("01-11"), f"01-11 {hour}", f"01-11 {hour + 1}") == OK
        assert piano.seen(after="2027-02-01") == ["01-04 10-11"] + [f"{day} {hour}-{hour + 1}" for day in ("01-11", "01-18", "01-25")]
    assert piano.change(piano.on("01-25"), "01-25 08", "01-25 09") == OK
    assert piano.seen(after="2027-02-09") == ["01-04 10-11", "01-11 16-17", "01-18 16-17", "01-25 08-09", "02-01 08-09", "02-08 08-09"]


def test_only_the_title_twice(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    which = piano.on("01-11")
    assert piano.change(which, "01-11 10", "01-11 11", title="Cello") == OK
    assert piano.change(which, "01-11 10", "01-11 11", title="Cello")[0] == 409
    assert piano.change(piano.on("01-11"), "01-11 10", "01-11 11", title="Violin") == OK
    assert piano.seen(after="2027-02-01") == ["01-04 10-11"] + [f"{one} Violin" for one in MONDAYS[1:]]


def test_a_new_length_is_taken(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    assert piano.change(piano.on("01-11"), "01-11 10", "01-11 12") == OK
    assert piano.seen(after="2027-02-01") == ["01-04 10-11", "01-11 10-12", "01-18 10-12", "01-25 10-12"]
    # All of them, from the first on.
    assert piano.change(piano.on("01-04"), "01-04 09", "01-04 12") == OK
    assert piano.seen(after="2027-01-12") == ["01-04 09-12", "01-11 10-12"]


def test_one_moved_by_itself_stays(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    assert piano.change(piano.on("01-18"), "01-19 15", "01-19 16", range="") == OK
    moved = ["01-04 10-11", "01-11 10-11", "01-19 15-16", "01-25 10-11"]
    assert piano.seen(after="2027-02-01") == moved
    # From the first, and from the one before it.
    assert piano.change(piano.on("01-04"), "01-04 11", "01-04 12") == OK
    assert piano.seen(after="2027-02-01") == ["01-04 11-12", "01-11 11-12", "01-19 15-16", "01-25 11-12"]
    assert piano.change(piano.on("01-11"), "01-11 08", "01-11 09") == OK
    assert piano.seen(after="2027-02-01") == ["01-04 11-12", "01-11 08-09", "01-19 15-16", "01-25 08-09"]
    # It can still be changed alone, but nothing is changed from it on.
    status, reply = piano.change(piano.on("01-19"), "01-19 17", "01-19 18")
    assert (status, reply["error"]) == (409, "not_supported") and "by itself" in reply["message"]
    assert piano.change(piano.on("01-19"), "01-19 17", "01-19 18", range="") == OK
    assert piano.seen(after="2027-02-01") == ["01-04 11-12", "01-11 08-09", "01-19 17-18", "01-25 08-09"]
    # Removing from before it takes it too, removing from after it does not.
    assert piano.remove(piano.on("01-25")) == OK
    assert piano.seen() == ["01-04 11-12", "01-11 08-09", "01-19 17-18"]
    assert piano.remove(piano.on("01-11")) == OK
    assert piano.seen() == ["01-04 11-12"]


def test_removing_twice_and_after_a_change(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    which = piano.on("01-25")
    assert piano.remove(which) == OK
    assert piano.seen() == MONDAYS[:3]
    status, reply = piano.remove(which)
    assert (status, reply["error"]) == (409, "not_found") and piano.seen() == MONDAYS[:3]
    assert piano.change(piano.on("01-11"), "01-11 12", "01-11 13") == OK
    assert piano.remove(piano.on("01-11")) == OK
    assert piano.seen() == MONDAYS[:1]
    assert piano.remove(piano.on("01-04")) == OK
    assert piano.seen() == []


def test_one_taken_out_does_not_come_back(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO;COUNT=6")
    assert piano.remove(piano.on("01-25"), range="") == OK
    assert piano.seen() == MONDAYS[:3] + ["02-01 10-11", "02-08 10-11"]
    # Six in all: the one that came before is off the count, the one taken out is not.
    assert piano.change(piano.on("01-11"), "01-12 11", "01-12 12") == OK
    assert piano.seen() == ["01-04 10-11", "01-12 11-12", "01-19 11-12", "02-02 11-12", "02-09 11-12"]
    assert piano.change(piano.on("02-09"), "02-09 09", "02-09 10") == OK
    assert piano.seen() == ["01-04 10-11", "01-12 11-12", "01-19 11-12", "02-02 11-12", "02-09 09-10"]


@pytest.mark.parametrize("until", ["20270125T100000", "20270125T235959"])
def test_an_end_by_a_day(piano, until) -> None:
    piano.make(f"FREQ=WEEKLY;UNTIL={until}")
    # Later on the day than the rule's own end, and the last one is still there.
    assert piano.change(piano.on("01-11"), "01-11 20", "01-11 21") == OK
    assert piano.seen() == ["01-04 10-11", "01-11 20-21", "01-18 20-21", "01-25 20-21"]


def test_all_day_and_back(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO;COUNT=4", start=date(2027, 1, 4))
    assert piano.change(piano.on("01-11"), "01-11", "01-13", title="Trip") == OK
    assert [(row["start"], row["end"]) for row in piano.all()] == [
        ("2027-01-04", "2027-01-05"), ("2027-01-11", "2027-01-13"), ("2027-01-18", "2027-01-20"), ("2027-01-25", "2027-01-27")]
    assert piano.change(piano.on("01-18"), "01-18 10", "01-18 11") == OK
    assert piano.seen() == ["01-04", "01-11 Trip", "01-18 10-11", "01-25 10-11"]
    assert piano.change(piano.on("01-25"), "01-26", "01-27", title="Trip") == OK
    assert piano.seen() == ["01-04", "01-11 Trip", "01-18 10-11", "01-26 Trip"]


@pytest.mark.parametrize(("rule", "day", "to"), [
    ("FREQ=DAILY;INTERVAL=3", "01-10", "01-11"),
    ("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO", "01-18", "01-17"),
    ("FREQ=MONTHLY", "02-04", "02-06"),
])
def test_to_another_day(piano, rule, day, to) -> None:
    piano.make(rule)
    before = piano.all("2027-01-01", "2027-03-01")
    shift = (date.fromisoformat(f"2027-{to}") - date.fromisoformat(f"2027-{day}")).days
    assert piano.change(piano.on(day), f"{to} 10", f"{to} 11") == OK

    def days(rows):
        return [date.fromisoformat(row["start"][:10]) for row in rows]

    want = [one + timedelta(days=shift if one >= date.fromisoformat(f"2027-{day}") else 0) for one in days(before)]
    assert days(piano.all("2027-01-01", "2027-03-01"))[:len(want) - 1] == want[:-1]


@pytest.mark.parametrize("rule", ["FREQ=WEEKLY;BYDAY=MO,WE", "FREQ=MONTHLY;BYDAY=1MO", "FREQ=MONTHLY;BYMONTHDAY=4", "FREQ=YEARLY;BYMONTH=1,2"])
def test_what_cannot_all_move_is_refused(piano, rule) -> None:
    piano.make(rule)
    first = piano.all("2027-01-01", "2027-03-01")
    day = first[1]["start"][5:10]
    other = (date.fromisoformat(first[1]["start"][:10]) + timedelta(days=1)).isoformat()[5:]
    status, reply = piano.change(piano.on(day), f"{other} 10", f"{other} 11")
    assert (status, reply["error"]) == (409, "not_supported") and "another day" in reply["message"]
    assert piano.all("2027-01-01", "2027-03-01") == first
    # Its time can.
    assert piano.change(piano.on(day), f"{day} 15", f"{day} 17") == OK
    assert [row["start"][11:13] for row in piano.all("2027-01-01", "2027-03-01")] == ["10"] + ["15"] * (len(first) - 1)
    assert [row["start"][:10] for row in piano.all("2027-01-01", "2027-03-01")] == [row["start"][:10] for row in first]


def test_the_last_day_of_a_month(piano) -> None:
    """January, March and May have a 31st: a day earlier it would be others."""
    piano.make("FREQ=MONTHLY", start=datetime(2027, 1, 31, 10, tzinfo=ZONE))
    before = piano.all("2027-01-31", "2027-04-01")
    assert piano.change(piano.on("01-31"), "01-30 10", "01-30 11")[0] == 409
    assert piano.all("2027-01-31", "2027-04-01") == before and len(before) == 2


def test_over_the_change_of_the_clock(piano) -> None:
    piano.make("FREQ=DAILY", start=datetime(2027, 3, 10, 10, tzinfo=ZONE))
    assert piano.change(piano.on("03-14"), "03-14 12", "03-14 13") == OK
    assert piano.seen("2027-03-10", "2027-03-17") == [
        "03-10 10-11", "03-11 10-11", "03-12 10-11", "03-13 10-11", "03-14 12-13", "03-15 12-13", "03-16 12-13"]
    assert piano.remove(piano.on("03-15")) == OK
    assert piano.seen("2027-03-10", "2027-03-27") == ["03-10 10-11", "03-11 10-11", "03-12 10-11", "03-13 10-11", "03-14 12-13"]


ICS = """BEGIN:VCALENDAR
PRODID:-//test//EN
VERSION:2.0
BEGIN:VEVENT
UID:run
DTSTAMP:20270101T000000Z
DTSTART;TZID={zone}:20270310T100000
{end}
SUMMARY:Run
RRULE:FREQ=DAILY;UNTIL=20270320T235959Z
{more}END:VEVENT
END:VCALENDAR
"""


@pytest.mark.parametrize("end", ["DTEND;TZID={zone}:20270310T110000", "DURATION:PT1H"])
def test_one_from_a_file_with_a_zone(piano, end) -> None:
    """Each day at ten in Denver: the library alone takes March 13 too, the day
    before the clocks change."""
    piano.load(ICS.format(zone="America/Denver", end=end.format(zone="America/Denver"), more=""))
    which = piano.on("03-14")
    assert piano.change(which, "03-14 10", "03-14 12", title="Run far") == OK
    seen = piano.seen("2027-03-10", "2027-03-31")
    assert seen == [f"03-{day} 10-11 Run" for day in range(10, 14)] + [f"03-{day} 10-12 Run far" for day in range(14, 21)]
    assert piano.remove(piano.on("03-14")) == OK
    assert piano.seen("2027-03-10", "2027-03-31") == seen[:4]


def test_extra_dates_are_refused_and_can_be_removed(piano) -> None:
    piano.load(ICS.format(zone="America/Denver", end="DURATION:PT1H", more="RDATE;TZID=America/Denver:20270325T100000\n"))
    before = piano.seen("2027-03-10", "2027-03-31")
    status, reply = piano.change(piano.on("03-14"), "03-14 12", "03-14 13")
    assert (status, reply["error"]) == (409, "not_supported") and piano.seen("2027-03-10", "2027-03-31") == before
    assert len(before) == 12 and piano.remove(piano.on("03-14")) == OK
    assert piano.seen("2027-03-10", "2027-03-31") == before[:4]


def test_both_halves_home_assistant_made_itself(piano) -> None:
    """Split on its own page both halves have one uid. What is before stays."""
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    which = piano.on("01-18")
    piano.home.run(piano.entity.async_update_event(
        which["uid"], {"summary": "Cello", "dtstart": datetime(2027, 1, 18, 10, tzinfo=ZONE), "dtend": datetime(2027, 1, 18, 11, tzinfo=ZONE)},
        recurrence_id=which["recurrence_id"], recurrence_range=LATER))
    assert piano.seen(after="2027-02-01") == MONDAYS[:2] + [f"{one} Cello" for one in MONDAYS[2:]]
    assert piano.change(piano.on("01-18"), "01-18 10", "01-18 12", title="Cello") == OK
    assert piano.seen(after="2027-02-01") == MONDAYS[:2] + ["01-18 10-12 Cello", "01-25 10-12 Cello"]
    assert piano.change(piano.on("01-18"), "01-18 15", "01-18 16", title="Cello") == OK
    assert piano.seen(after="2027-02-01") == MONDAYS[:2] + ["01-18 15-16 Cello", "01-25 15-16 Cello"]


def test_without_saying_which_one(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    assert piano.change(piano.on("01-18"), "01-19 15", "01-19 16", range="") == OK
    before, which = piano.seen(), piano.on("01-04")
    del which["recurrence_id"]
    assert piano.change(which, "01-04 12", "01-04 13", range="")[1]["error"] == "invalid" and piano.seen() == before


def test_words_stay_and_go(piano) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO", location="Main St", description="Bring the book")
    assert piano.change(piano.on("01-11"), "01-11 10", "01-11 11", place="") == OK
    first, second = piano.all(after="2027-01-12")
    assert (first["place"], first["note"], second.get("place"), second["note"]) == ("Main St", "Bring the book", None, "Bring the book")


@pytest.mark.parametrize("change", [True, False])
def test_a_disk_that_is_full_loses_nothing(piano, monkeypatch, change) -> None:
    piano.make("FREQ=WEEKLY;BYDAY=MO")
    piano.make("FREQ=DAILY;COUNT=2", title="Other")
    before, which = piano.all(), piano.on("01-11")

    async def full() -> None:
        raise OSError("No space left")

    monkeypatch.setattr(piano.entity, "_async_store", full)
    status, _ = piano.change(which, "01-11 11", "01-11 12") if change else piano.remove(which)
    monkeypatch.undo()
    assert status == 502 and piano.all() == before


def test_it_is_still_there_after_a_restart(piano) -> None:
    from ical.calendar_stream import IcsCalendarStream

    piano.make("FREQ=WEEKLY;BYDAY=MO")
    piano.make("FREQ=DAILY;COUNT=3", title="Other")
    assert piano.change(piano.on("01-18"), "01-19 15", "01-19 16", range="") == OK
    assert piano.change(piano.on("01-11"), "01-11 11", "01-11 13") == OK
    before = piano.all()
    assert len([row for row in before if row["title"] == "Other"]) == 3
    stored = piano.home.run(piano.entity._store.async_load())
    piano.entity._calendar = IcsCalendarStream.calendar_from_ics(stored)
    assert piano.all() == before


def test_where_it_is_offered(piano) -> None:
    rows = piano.signed("calendar_list")[1]["calendars"]
    assert next(row for row in rows if row["id"] == FAMILY)["can_all_after"] is True
    assert not any(row["can_all_after"] for row in piano.signed("calendar_list", by="guest")[1]["calendars"])
