"""What a meter is on a usual day (``usual.py``): the mean up to this time and
for a whole day, which days count, and the days the clock changes. Reading the
recorder is tested in ``test_answers_home.py``.
"""

from __future__ import annotations

import importlib
import sys
import types
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

_PKG = "wa_answers_pkg"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant")]
    sys.modules[_PKG] = _package
us = importlib.import_module(f"{_PKG}.usual")

HOME = ZoneInfo("America/Denver")


def _day(day: int, used: float, hours: range = range(24), month: int = 12) -> list[tuple[float, float]]:
    return [(datetime(2026, month, day, hour, tzinfo=HOME).timestamp(), used) for hour in hours]


def test_the_mean_up_to_now_and_of_a_day() -> None:
    rows = [*_day(23, 1.0), *_day(24, 3.0), *_day(25, 50.0, range(9))]
    by_now, whole, days = us.usual(rows, datetime(2026, 12, 25, 9, 30, tzinfo=HOME))
    # Nine hours and half of the tenth.
    assert (by_now, whole, days) == (pytest.approx(19.0), pytest.approx(48.0), 2)
    assert us.usual(rows, datetime(2026, 12, 25, 0, 0, tzinfo=HOME))[0] == 0


def test_a_day_with_much_missing_is_no_usual_day() -> None:
    now = datetime(2026, 12, 25, 12, 0, tzinfo=HOME)
    assert us.usual([*_day(23, 1.0, range(4, 24)), *_day(24, 9.0, range(5, 24))], now) == (8.0, 20.0, 1)
    assert us.usual([], now) == us.usual(_day(24, 1.0, range(3)), now) == (0.0, 0.0, 0)


def test_the_day_the_clock_goes_back_has_25_hours() -> None:
    start = datetime(2026, 11, 1, tzinfo=HOME).timestamp()
    rows = [(start + hour * 3600, 1.0) for hour in range(25)]
    by_now, whole, days = us.usual(rows, datetime(2026, 11, 2, 3, 0, tzinfo=HOME))
    assert (by_now, whole, days) == (4.0, 25.0, 1)
    assert us._hours_of(datetime(2026, 11, 1).date(), HOME) == 25
    assert us._hours_of(datetime(2026, 3, 8).date() + timedelta(days=0), HOME) == 23


def test_hours_that_start_at_half_past() -> None:
    # Home Assistant counts in hours of UTC, and India is half an hour off.
    india = ZoneInfo("Asia/Kolkata")
    first = datetime(2026, 12, 24, 0, 30, tzinfo=india).timestamp()
    rows = [(first + hour * 3600, 1.0) for hour in range(23)]
    assert us.usual(rows, datetime(2026, 12, 25, 10, 15, tzinfo=india)) == (pytest.approx(9.75), 23.0, 1)
