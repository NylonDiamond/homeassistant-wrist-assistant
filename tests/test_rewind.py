"""Rewind (``rewind.py``): a day's bounds, rows that say only what the map
draws, thinning, marks and where people were.
"""

from __future__ import annotations

import asyncio
import importlib
import sys
import types
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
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
    thinned = rw.thin_one(rows, 0, DAY)
    assert thinned[0] == rows[0] and thinned[-1] == rows[-1]
    assert 90 <= len(thinned) <= rw.MAX_READINGS
    assert max(b[0] - a[0] for a, b in zip(thinned, thinned[1:])) < 2000
    doors = rw.build_rows("binary_sensor.d", [(n * 20, "on" if n % 2 else "off", {}) for n in range(4000)], 0, DAY)
    thinned = rw.thin_one(doors, 0, DAY)
    assert len(thinned) <= rw.MAX_ROWS and thinned[-1][1] == doors[-1][1]
    # Each row still says something new.
    assert all(a[1] != b[1] for a, b in zip(thinned, thinned[1:]))


def test_a_house_of_200_busy_things_stays_small() -> None:
    import gzip
    import json

    rows = rw.thin_one([(n * 60, "on" if n % 2 else "off", None) for n in range(1440)], 0, DAY)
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


# ── reading the recorder ──────────────────────────────────────────────

START = datetime(2026, 12, 30, 7, 0, tzinfo=UTC)


class _Recorder:
    """A recorder whose things all change every two minutes, and that counts
    what is asked of it."""

    def __init__(self, monkeypatch) -> None:
        self.batches: list[list[str]] = []
        self.running = self.most = 0
        monkeypatch.setattr(rw, "_states", self.states)

    @staticmethod
    def changes(item: str) -> list[tuple[float, str, dict]]:
        def state(n: int) -> str:
            if item.startswith("sensor."):
                return f"{n % 50}.5"
            if item.startswith("person."):
                return "home" if n // 90 % 2 else "not_home"
            return "on" if n % 2 else "off"

        # The first is from before the day.
        return [(START.timestamp() + 120 * n - 60, state(n), {"brightness": n % 255}) for n in range(720)]

    def states(self, _hass, _start, _end, entity_ids, attributes):
        self.batches.append(list(entity_ids))
        assert all((rw.domain_of(item) in rw.ATTRIBUTE_DOMAINS) is attributes for item in entity_ids)
        return {
            item: [
                SimpleNamespace(last_updated=datetime.fromtimestamp(at, UTC), state=state, attributes=found)
                for at, state, found in self.changes(item)
            ]
            for item in entity_ids if item != "lock.silent"
        }

    async def run(self, function, *args):
        self.running += 1
        self.most = max(self.most, self.running)
        await asyncio.sleep(0)
        try:
            return function(*args)
        finally:
            self.running -= 1


def _asked(count: int = 45) -> rw.DayAsked:
    things = [f"{kind}.n{n}" for n in range(count) for kind in ("sensor", "light", "binary_sensor")]
    return rw.DayAsked(
        START, START + timedelta(days=1), [*things, "lock.silent"], {"sensor.n3"}, ["person.ann", "sensor.n1"],
        {**{item: (item, "door") for item in things}, "person.ann": ("Ann", None)},
    )


def test_a_day_read_in_parts_is_the_day_read_at_once(monkeypatch) -> None:
    recorder, asked = _Recorder(monkeypatch), _asked()
    read = asyncio.run(rw.Reads().read(recorder.run, None, asked, "phone"))
    assert max(map(len, recorder.batches)) == rw.BATCH
    assert sorted(item for batch in recorder.batches for item in batch) == sorted({*asked.entity_ids, *asked.tracks})

    first, last = asked.start.timestamp(), asked.end.timestamp()
    rows = {
        item: rw.build_rows(
            item, [(at, state, found if item.startswith("light.") else {}) for at, state, found in recorder.changes(item)],
            first, last, item in asked.still,
        )
        for item in [*asked.entity_ids, "person.ann"] if item != "lock.silent"
    }
    # Each thing keeps no more than its own limit, and says what it said whole.
    assert read.things == {item: rw.thin_one(rows[item], first, last) for item in asked.entity_ids if item in rows}
    assert max(map(len, read.things.values())) <= rw.MAX_ROWS < len(rows["light.n0"])
    assert read.tracks == {item: rw.thin(rows[item], rw.MAX_ROWS, first, last) for item in asked.tracks}
    # Marks come from every change, also one that thinning leaves out.
    marks = [mark for item, (name, kind) in asked.names.items() for mark in rw.thing_marks(item, name, kind, rows[item])]
    assert marks and rw.pick_marks(read.marks) == rw.pick_marks(marks)


def test_one_day_is_read_at_a_time(monkeypatch) -> None:
    recorder = _Recorder(monkeypatch)

    async def three():
        reads = rw.Reads()
        # Two requests with no device known never end each other.
        return await asyncio.gather(*(reads.read(recorder.run, None, _asked(8), device) for device in ("phone", None, None)))

    assert [len(read.things) for read in asyncio.run(three())] == [24, 24, 24]
    assert recorder.most == 1


def test_a_newer_request_of_a_device_ends_its_older_ones(monkeypatch) -> None:
    recorder = _Recorder(monkeypatch)
    reads = rw.Reads()

    async def quick():
        started = asyncio.create_task(reads.read(recorder.run, None, _asked(), "phone"))
        while not recorder.batches:
            await asyncio.sleep(0)
        # The day before, twice more, and an iPad beside it.
        return await asyncio.gather(
            started, *(reads.read(recorder.run, None, _asked(8), device) for device in ("phone", "pad", "phone")),
            return_exceptions=True,
        )

    first, second, pad, newest = asyncio.run(quick())
    assert [first.code, second.code] == ["replaced", "replaced"]
    assert len(pad.things) == len(newest.things) == 24
    # The first stopped part way, the second read nothing.
    assert len(recorder.batches) < len(_asked().batches()) + 2 * len(_asked(8).batches())
    assert recorder.most == 1 and not reads._newest


def test_a_read_that_fails_lets_the_next_one_in(monkeypatch) -> None:
    recorder = _Recorder(monkeypatch)
    reads = rw.Reads()

    async def broken(*_args):
        raise OSError("no database")

    async def both():
        with pytest.raises(OSError):
            await reads.read(broken, None, _asked(8), "phone")
        return await reads.read(recorder.run, None, _asked(8), "phone")

    assert len(asyncio.run(both()).things) == 24


# ── the sun ───────────────────────────────────────────────────────────


def test_the_sun_every_quarter_of_an_hour() -> None:
    def place(when):
        return 12.34, 12.34

    sun = rw._sun(place, 0, DAY)
    assert len(sun) == 97 and sun[0][0] == 0 and sun[-1][0] == DAY
    assert len(rw._sun(place, 0, 23 * 3600 + 60)) == 94
    assert rw._sun(None, 0, DAY) == []


# ── wiring ────────────────────────────────────────────────────────────


def test_rewind_is_wired() -> None:
    assert 'REWIND_CAPABILITY = "rewind"' in (_ROOT / "const.py").read_text()
    assert "register_capability(REWIND_CAPABILITY)" in (_ROOT / "__init__.py").read_text()
    assert '"rewind_get": _op_rewind_get,' in (_ROOT / "wa_v2_views.py").read_text()
