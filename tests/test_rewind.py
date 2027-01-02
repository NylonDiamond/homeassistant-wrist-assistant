"""Rewind (``rewind.py``): a day's bounds, rows that say only what the map
draws, thinning, marks and where people were.
"""

from __future__ import annotations

import importlib
import sys
import types
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

_PKG = "wa_rewind_pkg"
_ROOT = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(_ROOT)]
    sys.modules[_PKG] = _package
rw = importlib.import_module(f"{_PKG}.rewind")

HOME = ZoneInfo("America/Denver")
NOW = datetime(2026, 12, 31, 20, 0, tzinfo=UTC)
DAY = 86_400


def _refused(*args) -> str:
    with pytest.raises(rw.RewindError) as err:
        rw.window(*args)
    return err.value.code


# ── the day ───────────────────────────────────────────────────────────


def test_a_day_is_the_homes_own() -> None:
    day, start, end = rw.window({"day": "2026-12-30"}, NOW, HOME)
    assert day == date(2026, 12, 30)
    assert start == datetime(2026, 12, 30, 7, 0, tzinfo=UTC)
    assert end - start == timedelta(hours=24)


def test_no_day_is_today_at_home() -> None:
    # Four in the morning in London is still yesterday in Denver.
    day, start, _end = rw.window({}, datetime(2027, 1, 1, 4, 0, tzinfo=UTC), HOME)
    assert day == date(2026, 12, 31)
    assert start == datetime(2026, 12, 31, 7, 0, tzinfo=UTC)


@pytest.mark.parametrize(("day", "hours"), [("2026-03-08", 23), ("2026-11-01", 25), ("2026-06-01", 24)])
def test_days_the_clock_changes(day: str, hours: int) -> None:
    _day, start, end = rw.window({"day": day}, NOW, HOME)
    assert end - start == timedelta(hours=hours)
    assert start.astimezone(HOME).hour == end.astimezone(HOME).hour == 0


def test_a_start_and_an_end() -> None:
    last = NOW.timestamp() - 60
    day, start, end = rw.window({"start": last - 3600, "end": last}, NOW, HOME)
    assert (day, (end - start).total_seconds()) == (date(2026, 12, 31), 3600)
    for start_at, end_at in ((last, last), (last - 26 * 3600, last), (last, None), (float("nan"), last), (1e30, 2e30)):
        assert _refused({"start": start_at, "end": end_at}, NOW, HOME) == "invalid"


def test_days_that_are_none() -> None:
    for day in ("2027-01-01", "yesterday", 5, "9999-12-31"):
        assert _refused({"day": day}, NOW, HOME) == "invalid"


def test_the_things_asked_for() -> None:
    assert rw.entity_list(["light.a", "light.A", "lock.b"]) == ["light.a", "lock.b"]
    for raw in (None, "light.a", [3], ["light"], [f"light.n{n}" for n in range(201)]):
        with pytest.raises(rw.RewindError):
            rw.entity_list(raw)


# ── rows ──────────────────────────────────────────────────────────────


def test_a_light_sends_only_what_is_drawn() -> None:
    on = {"brightness": 128, "rgb_color": (255, 180, 90), "color_temp_kelvin": 2700, "effect": "none", "friendly_name": "Lamp"}
    rows = rw.build_rows("light.lamp", [
        (50, "off", {}),
        (150, "on", on),
        (160, "on", {**on, "effect": "rainbow"}),
        (170, "on", {**on, "brightness": 12}),
        (180, "off", on),
        (999, "on", on),
    ], 100, 900)
    assert rows == [
        (100, "off", None),
        (150, "on", {"brightness": 128, "rgb_color": [255, 180, 90], "color_temp_kelvin": 2700}),
        (170, "on", {"brightness": 12, "rgb_color": [255, 180, 90], "color_temp_kelvin": 2700}),
        (180, "off", None),
    ]
    assert [len(rw.wire(row)) for row in rows] == [2, 3, 3, 2]


def test_attributes_that_are_no_numbers() -> None:
    bad = {"brightness": None, "rgb_color": (1, None, 2), "color_temp_kelvin": True}
    assert rw.drawn("light.a", "on", bad) is None
    assert rw.drawn("cover.a", "open", {"current_position": 40.4}) == {"position": 40}
    assert rw.drawn("climate.a", "heat", {"current_temperature": 21.26}) == {"current_temperature": 21.3}
    assert rw.drawn("switch.a", "on", {"brightness": 3}) is None


def test_of_two_in_one_second_the_last_stays() -> None:
    found = [(10, "off", {}), (20.1, "on", {}), (20.9, "off", {}), (30.2, "on", {}), (30.4, "on", {})]
    assert rw.build_rows("switch.a", found, 0, 100) == [(10, "off", None), (30, "on", None)]


def test_a_reading_changes_only_when_it_reads_differently() -> None:
    found = [(0, "21.41", {}), (10, "21.44", {}), (20, "21.46", {}), (30, "unavailable", {}), (40, "1204.4", {})]
    assert [row[1] for row in rw.build_rows("sensor.a", found, 0, 100)] == ["21.4", "21.5", "unavailable", "1204"]
    assert rw.short_reading("-0.01") == ("0", True)
    assert rw.short_reading("nan") == ("nan", False)
    assert rw.short_reading("20.0") == ("20", True)


def test_a_thing_drawn_the_same_all_day_has_one_row() -> None:
    assert rw.is_still("sensor.mode", None) and rw.is_still("scene.a", None) and rw.is_still("vacuum.a", None)
    assert not rw.is_still("sensor.t", "°C") and not rw.is_still("light.a", None)
    assert len(rw.build_rows("sensor.mode", [(0, "a", {}), (9, "b", {})], 0, 100, still=True)) == 1


def test_a_busy_thing_is_thinned_over_the_whole_day() -> None:
    rows = rw.build_rows("sensor.w", [(n * 10, str(n), {}) for n in range(DAY // 10)], 0, DAY)
    thinned = rw.fit({"sensor.w": rows}, 0, DAY)["sensor.w"]
    assert thinned[0] == rows[0] and thinned[-1] == rows[-1]
    assert 90 <= len(thinned) <= rw.MAX_READINGS
    assert max(b[0] - a[0] for a, b in zip(thinned, thinned[1:])) < 2000
    doors = rw.build_rows("binary_sensor.d", [(n * 20, "on" if n % 2 else "off", {}) for n in range(4000)], 0, DAY)
    thinned = rw.fit({"binary_sensor.d": doors}, 0, DAY)["binary_sensor.d"]
    assert len(thinned) <= rw.MAX_ROWS and thinned[-1][1] == doors[-1][1]
    # Each row still says something new.
    assert all(a[1] != b[1] for a, b in zip(thinned, thinned[1:]))


def test_a_house_of_200_busy_things_stays_small() -> None:
    import gzip
    import json

    rows = [(n * 60, "on" if n % 2 else "off", None) for n in range(1440)]
    quiet = [(0, "off", None), (500, "on", None)]
    fitted = rw.fit({**{f"light.n{n}": rows for n in range(199)}, "lock.quiet": quiet}, 0, DAY)
    assert sum(map(len, fitted.values())) <= rw.MAX_TOTAL
    assert fitted["lock.quiet"] == quiet
    body = json.dumps({key: [rw.wire(row) for row in value] for key, value in fitted.items()}).encode()
    assert len(body) < 300_000 and len(gzip.compress(body)) < 60_000


def test_thinning_to_nearly_nothing() -> None:
    rows = [(n, str(n), None) for n in range(10)]
    for limit in (0, 1, 2, 3):
        assert 1 <= len(rw.thin(rows, limit, 0, 10)) <= max(1, limit)


# ── marks ─────────────────────────────────────────────────────────────


def _marks(entity_id: str, device_class, *states: str, step: int = 600) -> list[str]:
    rows = [(n * step, state, None) for n, state in enumerate(states)]
    return [mark["what"] for _weight, mark in rw.thing_marks(entity_id, "It", device_class, rows)]


def test_what_is_a_mark() -> None:
    assert _marks("binary_sensor.d", "door", "off", "on", "off", "on") == ["It opened", "It opened"]
    assert _marks("binary_sensor.m", "motion", "off", "on") == []
    assert _marks("binary_sensor.w", "moisture", "off", "on") == ["It found water"]
    assert _marks("cover.g", "garage", "closed", "opening", "open", "closing", "closed") == ["It opened"]
    assert _marks("cover.s", "shade", "closed", "open") == []
    assert _marks("lock.f", None, "locked", "unlocking", "unlocked", "locking", "locked") == ["It unlocked", "It locked"]
    assert _marks("alarm_control_panel.a", None, "disarmed", "armed_away", "triggered", "disarmed") == ["It armed", "It went off", "It disarmed"]
    assert _marks("person.a", None, "home", "not_home", "Work", "home") == ["It left", "It came home"]


def test_coming_back_is_no_mark() -> None:
    assert _marks("binary_sensor.d", "door", "on", "unavailable", "on") == []
    assert _marks("lock.f", None, "unavailable", "locked") == []
    # It opened while nobody heard it.
    assert _marks("binary_sensor.d", "door", "off", "unavailable", "on") == ["It opened"]


def test_a_mark_is_not_said_again_at_once() -> None:
    assert _marks("binary_sensor.d", "door", "off", "on", "off", "on", step=60) == ["It opened"]


def test_the_marks_that_matter_stay() -> None:
    door = [(5, {"t": n * 400, "entity_id": "binary_sensor.d", "what": "Door opened"}) for n in range(200)]
    left = (7, {"t": 50_001, "entity_id": "person.a", "what": "Ann left"})
    picked = rw.pick_marks([*door, left])
    assert len(picked) <= rw.MAX_MARKS and left[1] in picked
    assert [mark["t"] for mark in picked] == sorted(mark["t"] for mark in picked)
    # Thinned over the day, not cut at its end.
    assert picked[-1]["t"] > 70_000
    many = [(1, {"t": n, "entity_id": f"lock.n{n}", "what": "x"}) for n in range(90)]
    assert len(rw.pick_marks([*many, left])) == rw.MAX_MARKS and left[1] in rw.pick_marks([*many, left])


# ── people ────────────────────────────────────────────────────────────

AREAS = {"kitchen": ("kitchen", "Kitchen"), "living room": ("living_room", "Living Room"), "living_room": ("living_room", "Living Room")}


def test_where_a_person_was() -> None:
    rows = [(0, "home", None), (100, "not_home", None), (200, "Work", None), (300, "unknown", None), (400, "home", None)]
    assert rw.spans(rows, [], AREAS, 500) == [[0, "home"], [100, "away"], [200, "Work"], [300, None], [400, "home"]]


def test_a_room_counts_only_at_home() -> None:
    rows = [(0, "home", None), (100, "not_home", None), (300, "home", None)]
    rooms = [(0, "Kitchen", None), (50, "living_room", None), (150, "Kitchen", None), (350, "unknown", None)]
    assert rw.spans(rows, rooms, AREAS, 500) == [
        [0, "Kitchen", "kitchen"], [50, "Living Room", "living_room"], [100, "away"], [300, "Kitchen", "kitchen"], [350, "home"],
    ]
    assert rw.spans([], rooms, AREAS, 500) == []


# ── the sun ───────────────────────────────────────────────────────────


def test_the_sun_every_quarter_of_an_hour() -> None:
    class Place:
        def solar_azimuth(self, when, height):
            return when.timestamp() / 1000

        solar_elevation = solar_azimuth

    sun = rw._sun((Place(), 0), 0, DAY)
    assert len(sun) == 97 and sun[0][0] == 0 and sun[-1][0] == DAY
    assert len(rw._sun((Place(), 0), 0, 23 * 3600 + 60)) == 94
    assert rw._sun(None, 0, DAY) == []


# ── wiring ────────────────────────────────────────────────────────────


def test_rewind_is_wired() -> None:
    assert 'REWIND_CAPABILITY = "rewind"' in (_ROOT / "const.py").read_text()
    assert "register_capability(REWIND_CAPABILITY)" in (_ROOT / "__init__.py").read_text()
    assert '"rewind_get": _op_rewind_get,' in (_ROOT / "wa_v2_views.py").read_text()
