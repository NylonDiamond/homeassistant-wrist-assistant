"""How a sensor goes on a usual day (``usual_day.py``): the half hours of the
home's clock, what a silence and a gap do, days the clock changes, and too few
days. Reading the recorder is tested in ``test_answers_home.py``.
"""

from __future__ import annotations

import importlib
import sys
import types
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

_PKG = "wa_answers_pkg"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant")]
    sys.modules[_PKG] = _package
ud = importlib.import_module(f"{_PKG}.usual_day")

HOME = ZoneInfo("America/Denver")
TODAY = date(2026, 12, 25)


def _readings(day: date, value, every: int = 300, start: int = 0, end: int = 24 * 3600) -> list:
    """``value`` (a number, or made from the seconds into the day) every so many
    seconds, from ``start`` to ``end``."""
    first = datetime(day.year, day.month, day.day, tzinfo=HOME).timestamp()
    return [(first + at, value(at) if callable(value) else value) for at in range(start, end, every)]


def _made(by_day: dict[date, list], today: date = TODAY, tz: ZoneInfo = HOME) -> dict:
    rows = sorted(row for day in by_day.values() for row in day)
    return ud.make(lambda start, end: [row for row in rows if start <= row[0] < end], today, tz)


def _back(days: int, today: date = TODAY) -> date:
    return today - timedelta(days=days)


def test_the_middle_and_where_eight_of_ten_are() -> None:
    # Ten days are there, and only the last seven count: 1 to 7.
    made = _made({_back(back): _readings(_back(back), float(back)) for back in range(1, 11)})
    assert made["days"] == 7 and len(made["slots"]) == 48
    assert all(slot == [1.0, 4.0, 7.0] for slot in made["slots"])
    # In one slot the readings go from 0 to 1.
    made = _made({_back(back): _readings(_back(back), lambda at: at % 1800 / 1500) for back in range(1, 8)})
    assert made["slots"][20] == [0.0, 0.5, 1.0]
    wide = _made({_back(back): _readings(_back(back), lambda at, back=back: 100.0 + at % 1800 / 300 + 10 * back) for back in range(1, 8)})
    low, middle, high = wide["slots"][0]
    said = [100 + step + 10 * back for back in range(1, 8) for step in range(6)]
    assert sum(low <= one <= high for one in said) == pytest.approx(0.8 * len(said), abs=2)
    assert middle == pytest.approx(142.5)


def test_today_is_not_a_part_of_it() -> None:
    days = {_back(back): _readings(_back(back), 5.0) for back in range(1, 8)}
    assert _made({**days, TODAY: _readings(TODAY, 900.0)}) == _made(days)


def test_the_slots_go_by_the_clock_on_the_wall() -> None:
    made = _made({_back(back): _readings(_back(back), lambda at: float(at // 3600)) for back in range(1, 8)})
    assert [slot[1] for slot in made["slots"]] == [hour for hour in range(24) for _ in range(2)]


def test_with_fewer_than_four_days_nothing_is_usual() -> None:
    three = {_back(back): _readings(_back(back), 5.0) for back in (1, 3, 6)}
    assert _made(three) == {"days": 3, "slots": [None] * 48}
    four = _made({**three, _back(7): _readings(_back(7), 5.0, start=8 * 3600, end=9 * 3600)})
    assert four["days"] == 4 and four["slots"][0] == [5.0, 5.0, 5.0]
    assert _made({}) == {"days": 0, "slots": [None] * 48}


def test_a_gap_is_no_reading() -> None:
    # Off from two to five every night.
    gaps = {_back(back): [*_readings(_back(back), 5.0, end=2 * 3600), *_readings(_back(back), 6.0, start=5 * 3600)] for back in range(1, 8)}
    made = _made(gaps)
    # The last one holds for half an hour, not for the night.
    assert made["slots"][3] == made["slots"][4] == [5.0, 5.0, 5.0]
    assert made["slots"][5:10] == [None] * 5 and made["slots"][10] == [6.0, 6.0, 6.0]
    # One that says it has no number says nothing at once.
    said = {day: [*rows, (_readings(day, 0, start=2 * 3600)[0][0], None)] for day, rows in gaps.items()}
    assert _made(said)["slots"][4] is None


def test_a_reading_holds_past_midnight_but_makes_no_day() -> None:
    late = {_back(back): _readings(_back(back), 5.0, start=24 * 3600 - 600) for back in range(1, 8)}
    made = _made(late)
    assert made["days"] == 7
    # The first day read has one from the evening before it only when it is there.
    assert made["slots"][0] == [5.0, 5.0, 5.0] and made["slots"][1] is None and made["slots"][47] == [5.0, 5.0, 5.0]
    # Silent since eight days ago but for one evening.
    assert _made({_back(8): _readings(_back(8), 5.0)})["days"] == 0


def test_a_half_hour_of_only_two_days_is_not_usual() -> None:
    days = {_back(back): _readings(_back(back), 5.0, end=12 * 3600) for back in range(1, 8)}
    for back in (1, 2):
        days[_back(back)] = _readings(_back(back), 5.0)
    assert _made(days)["slots"][30] is None
    days[_back(3)] = _readings(_back(3), 5.0)
    assert _made(days)["slots"][30] == [5.0, 5.0, 5.0]


def test_one_that_stays_the_same_counts_until_it_changes() -> None:
    # Home Assistant writes the change alone: 5 for 25 minutes, then 9 for 5.
    rows = {
        _back(back): [row for hour in range(24) for half in (0, 1800) for row in (
            _readings(_back(back), 5.0, start=hour * 3600 + half)[0], _readings(_back(back), 9.0, start=hour * 3600 + half + 1500)[0])]
        for back in range(1, 8)
    }
    assert _made(rows)["slots"][12] == [5.0, 5.0, 9.0]


@pytest.mark.parametrize(("today", "hours"), [(date(2026, 11, 3), 25), (date(2026, 3, 10), 23)])
def test_a_day_the_clock_changes(today, hours) -> None:
    changed = _back(2, today)
    length = datetime(changed.year, changed.month, changed.day, tzinfo=HOME).timestamp()
    assert round((datetime(changed.year, changed.month, changed.day + 1, tzinfo=HOME).timestamp() - length) / 3600) == hours

    def by_wall(day: date) -> list:
        rows = _readings(day, 0.0, end=26 * 3600)
        said = [(at, datetime.fromtimestamp(at, HOME)) for at, _ in rows]
        return [(at, float(clock.hour)) for at, clock in said if clock.date() == day]

    made = _made({_back(back, today): by_wall(_back(back, today)) for back in range(1, 8)}, today)
    # Six in the morning is six in the morning on that day too.
    assert made["days"] == 7
    assert made["slots"] == [[float(hour)] * 3 for hour in range(24) for _ in range(2)]
    values = ud.day_values(by_wall(changed), changed, HOME)
    assert len(values.get(2, ())) == (12 if hours == 25 else 6)
    assert (4 in values) is (hours == 25)
