"""Calendars by days in a real Home Assistant, with its own Local calendar: one
of its own starts in a folder of the test.

Home Assistant is no part of the test requirements, so these are skipped
without it. To run them:

    uv venv --python 3.14 /tmp/ha && VIRTUAL_ENV=/tmp/ha uv pip install homeassistant ical -r tests/requirements.txt
    /tmp/ha/bin/python -m pytest tests/test_calendar_edit_home.py
"""

from __future__ import annotations

import asyncio
import importlib
import socket
import sys
import types
from importlib import metadata
from pathlib import Path
from types import SimpleNamespace

import pytest

try:
    metadata.version("homeassistant")
    metadata.version("ical")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_calendar_edit_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
ce = importlib.import_module(f"{_PKG}.calendar_edit")

CONFIG = """
homeassistant:
  name: Test
  time_zone: America/Denver
  auth_providers:
    - type: homeassistant
http:
  server_host: 127.0.0.1
  server_port: {port}
"""


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    from homeassistant import bootstrap, runner

    folder = tmp_path_factory.mktemp("home")
    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        port = one.getsockname()[1]
    (folder / "configuration.yaml").write_text(CONFIG.format(port=port))
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    async def start():
        hass = await bootstrap.async_setup_hass(runner.RuntimeConfig(
            config_dir=str(folder), skip_pip=False, log_no_color=True, log_rotate_days=None,
        ))
        assert hass is not None and not hass.config.recovery_mode
        await hass.async_start()
        for name in ("Family", "School"):
            made = await hass.config_entries.flow.async_init(
                "local_calendar", context={"source": "user"}, data={"calendar_name": name, "import": "create_empty"})
            assert made["type"] == "create_entry", made
        await hass.async_block_till_done()
        mum = await hass.auth.async_create_user("Mum", group_ids=["system-admin"])
        guest = await hass.auth.async_create_user("Guest", group_ids=["system-read-only"])
        return hass, {"mum": mum, "guest": guest}

    hass, people = loop.run_until_complete(asyncio.wait_for(start(), 300))
    yield SimpleNamespace(hass=hass, run=loop.run_until_complete, people=people)
    loop.run_until_complete(hass.async_stop(force=True))


@pytest.fixture
def signed(home):
    """Ask as a paired device does. Answers ``(status, reply)``."""
    from homeassistant.core import Context

    views, calendars = importlib.import_module(f"{_PKG}.wa_v2_views"), ce.CalendarEdit(home.hass)

    def ask(op: str, by="mum", **payload):
        ctx = SimpleNamespace(
            hass=home.hass, domain_data=SimpleNamespace(calendar_edit=calendars), payload=payload, watch_id="w",
            user_id=home.people[by].id, new_context=Context, signed_json=lambda body, status=200: (status, body),
        )
        return home.run(views._OP_HANDLERS[op](ctx))

    return ask


FAMILY = "calendar.family"


def events(signed, first, after, calendar=FAMILY):
    status, reply = signed("events_get", calendars=[calendar], **{"from": first, "to": after})
    assert status == 200 and reply["failed"] == [] and reply["time_zone"] == "America/Denver"
    return reply["events"]


def add(signed, title, start, end, all_day=False, **more):
    return signed("event_add", calendar=FAMILY, title=title, start=start, end=end, all_day=all_day, request=f"request {title} {start}", **more)


def weekly(home, title, start, end, rule="FREQ=WEEKLY"):
    """One that repeats, as Home Assistant's own page makes it."""
    home.run(home.hass.data["calendar"].get_entity(FAMILY).async_create_event(summary=title, dtstart=start, dtend=end, rrule=rule))


def test_the_list(signed) -> None:
    got = signed("calendar_list")[1]["calendars"]
    assert [(row["id"], row["name"], row["can_add"], row["can_change"], row["can_remove"]) for row in got] == [
        (FAMILY, "Family", True, True, True), ("calendar.school", "School", True, True, True)]
    guest = signed("calendar_list", by="guest")[1]["calendars"]
    assert len(guest) == 2 and not any(row["can_add"] or row["can_change"] or row["can_remove"] for row in guest)


def test_add_change_and_remove_one(signed) -> None:
    assert add(signed, "Dentist", "2027-01-05T09:30:00-07:00", "2027-01-05T10:15:00-07:00", place="Main St", note="Bring the card") == (200, {"ok": True})
    # The same one again, as a device that did not hear the answer.
    assert add(signed, "Dentist", "2027-01-05T09:30:00-07:00", "2027-01-05T10:15:00-07:00")[0] == 200
    [one] = events(signed, "2027-01-05", "2027-01-06")
    assert (one["title"], one["start"], one["end"], one["place"], one["note"]) == (
        "Dentist", "2027-01-05T09:30:00-07:00", "2027-01-05T10:15:00-07:00", "Main St", "Bring the card")
    assert add(signed, "No", "2027-01-05T09:30:00-07:00", "2027-01-05T10:15:00-07:00", by="guest")[1]["error"] == "not_permitted"
    # To another day and all day; the note was not sent, so it stays.
    assert signed("event_change", calendar=FAMILY, uid=one["uid"], title="Dentists", start="2027-01-07", end="2027-01-08", all_day=True, place="")[0] == 200
    assert events(signed, "2027-01-05", "2027-01-06") == []
    [one] = events(signed, "2027-01-07", "2027-01-08")
    assert (one["title"], one["start"], one["end"], one["all_day"], one.get("place"), one["note"]) == ("Dentists", "2027-01-07", "2027-01-08", True, None, "Bring the card")
    assert signed("event_remove", by="guest", calendar=FAMILY, uid=one["uid"])[1]["error"] == "not_permitted"
    assert signed("event_remove", calendar=FAMILY, uid=one["uid"]) == (200, {"ok": True})
    assert events(signed, "2027-01-04", "2027-01-11") == []
    assert signed("event_remove", calendar=FAMILY, uid=one["uid"])[0] == 502


def test_a_trip_is_on_each_of_its_days(signed) -> None:
    assert add(signed, "Trip", "2027-02-05", "2027-02-08", all_day=True)[0] == 200
    assert [len(events(signed, day, after)) for day, after in (("2027-02-04", "2027-02-05"), ("2027-02-05", "2027-02-06"), ("2027-02-07", "2027-02-08"), ("2027-02-08", "2027-02-09"))] == [0, 1, 1, 0]


def test_every_tuesday(home, signed) -> None:
    from datetime import datetime
    from zoneinfo import ZoneInfo

    zone = ZoneInfo("America/Denver")
    weekly(home, "Piano", datetime(2027, 3, 2, 16, tzinfo=zone), datetime(2027, 3, 2, 17, tzinfo=zone))
    every = events(signed, "2027-03-01", "2027-04-01")
    # At four by the clock also after it changed on March 14.
    assert [one["start"] for one in every] == [
        "2027-03-02T16:00:00-07:00", "2027-03-09T16:00:00-07:00", "2027-03-16T16:00:00-06:00", "2027-03-23T16:00:00-06:00", "2027-03-30T16:00:00-06:00"]
    assert all(one["rrule"] and one["recurrence_id"] and one["uid"] == every[0]["uid"] for one in every)
    which = {"calendar": FAMILY, "uid": every[0]["uid"]}
    # Only one of them at five.
    second = {**which, "recurrence_id": every[1]["recurrence_id"]}
    assert signed("event_change", **second, range="", title="Piano late", start="2027-03-09T17:00:00-07:00", end="2027-03-09T18:00:00-07:00", all_day=False)[0] == 200
    now = [(one["title"], one["start"][5:16]) for one in events(signed, "2027-03-01", "2027-04-01")]
    assert now == [("Piano", "03-02T16:00"), ("Piano late", "03-09T17:00"), ("Piano", "03-16T16:00"), ("Piano", "03-23T16:00"), ("Piano", "03-30T16:00")]
    # From the 23rd on at six.
    later = {**which, "recurrence_id": every[3]["recurrence_id"]}
    assert signed("event_change", **later, range="THISANDFUTURE", title="Piano", start="2027-03-23T18:00:00-06:00", end="2027-03-23T19:00:00-06:00", all_day=False)[0] == 200
    got = events(signed, "2027-03-01", "2027-04-01")
    assert [one["start"][5:16] for one in got] == ["03-02T16:00", "03-09T17:00", "03-16T16:00", "03-23T18:00", "03-30T18:00"]
    # Without the 16th, and then without the 30th and all after it.
    assert signed("event_remove", calendar=FAMILY, uid=got[2]["uid"], recurrence_id=got[2]["recurrence_id"], range="")[0] == 200
    assert signed("event_remove", calendar=FAMILY, uid=got[4]["uid"], recurrence_id=got[4]["recurrence_id"], range="THISANDFUTURE")[0] == 200
    assert [one["start"][5:10] for one in events(signed, "2027-03-01", "2027-04-20")] == ["03-02", "03-09", "03-23"]


def test_the_day_the_clock_changes(signed) -> None:
    # From one in the morning to four is two hours that day.
    assert add(signed, "Night train", "2027-03-14T01:00:00-07:00", "2027-03-14T04:00:00-06:00")[0] == 200
    [one] = [one for one in events(signed, "2027-03-14", "2027-03-15")]
    assert (one["start"], one["end"]) == ("2027-03-14T01:00:00-07:00", "2027-03-14T04:00:00-06:00")


def test_a_calendar_that_is_gone(home, signed) -> None:
    [entry] = [one for one in home.hass.config_entries.async_entries("local_calendar") if one.title == "School"]
    home.run(home.hass.config_entries.async_unload(entry.entry_id))
    status, reply = signed("events_get", calendars=["calendar.school", FAMILY], **{"from": "2027-02-05", "to": "2027-02-06"})
    assert status == 200 and reply["failed"] == ["calendar.school"] and len(reply["events"]) == 1
    assert signed("event_add", calendar="calendar.school", title="x", start="2027-01-05", end="2027-01-06", all_day=True, request="request-9")[1]["ok"] is False
    assert [row["can_add"] for row in signed("calendar_list")[1]["calendars"]] == [True, False]
