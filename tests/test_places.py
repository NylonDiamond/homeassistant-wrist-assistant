"""Where somebody was (``places.py``): which rows are places, a stay is two
rows, and what is left of a long way. Reading the recorder is tested in
``test_answers_home.py``.
"""

from __future__ import annotations

import importlib
import math
import sys
import types
from pathlib import Path

import pytest

_PKG = "wa_answers_pkg"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant")]
    sys.modules[_PKG] = _package
pl = importlib.import_module(f"{_PKG}.places")


def test_which_states_are_places() -> None:
    good = {"latitude": 39.7392358, "longitude": -104.990251, "gps_accuracy": 12}
    assert pl.place(1000.7, good) == (1000, 39.739236, -104.990251, 12.0)
    assert pl.place(1, {**good, "gps_accuracy": 0})[3] is None
    assert pl.place(1, {"latitude": 1, "longitude": 2}) == (1, 1.0, 2.0, None)
    for bad in ({}, {"latitude": 1}, {**good, "latitude": "39"}, {**good, "latitude": True}, {**good, "longitude": 181},
                {**good, "latitude": float("nan")}):
        assert pl.place(1, bad) is None


def test_hours() -> None:
    assert [pl.valid_hours(raw) for raw in (1, 24, 48, 2.0, 1.5)] == [1, 24, 48, 2, 2]
    for bad in (None, 0, 49, "24", True, float("nan")):
        with pytest.raises(pl.PlacesError) as err:
            pl.valid_hours(bad)
        assert err.value.code == "invalid"


def test_a_stay_is_its_first_and_its_last_row() -> None:
    home = [(at, 1.0, 1.0, 5.0) for at in range(5)]
    away = [(9, 1.0, 2.0, 5.0)]
    back = [(at, 1.0, 1.0, 5.0) for at in range(20, 23)]
    assert [row[0] for row in pl.stays(home + away + back)] == [0, 4, 9, 20, 22]
    assert pl.stays([]) == [] and pl.stays(away) == away


def _way(rows: int) -> list:
    """North for a third, still for a third, then east, with a small tremble."""
    out = []
    third = rows // 3
    for at in range(rows):
        north = min(at, third) * 1e-4
        east = max(0, at - 2 * third) * 1e-4
        out.append((at * 10, 39.7 + north + math.sin(at) * 1e-6, -105.0 + east, 5.0))
    return out


def test_a_long_way_keeps_its_turns_and_its_stop() -> None:
    way = _way(6000)
    thin = pl.thin(way)
    assert len(thin) == pl.MAX_PLACES and thin[0] == way[0] and thin[-1] == way[-1]
    assert thin == sorted(thin) and set(thin) <= set(way)
    # The three rows that matter most: where it stopped and where it went on.
    few = pl.thin(way, 4)
    assert abs(few[1][0] - 20000) <= 60 and abs(few[2][0] - 40000) <= 60
    assert pl.thin(way[:500]) == way[:500]


def test_the_way_across_the_date_line_is_short() -> None:
    way = [(at, 0.0, 179.9 + at * 0.01 if at < 10 else -180.0 + (at - 10) * 0.01, None) for at in range(20)]
    way[5] = (5, 0.05, way[5][2], None)
    assert way[5] in pl.thin(way, 3)
