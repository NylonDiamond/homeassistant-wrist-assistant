"""What power costs (``prices.py``): the lists each integration keeps on its
own sensor, quarter hours, days of 23 and 25 hours, units, and what is left of
yesterday. The price actions are tested in ``test_answers_home.py``.
"""

from __future__ import annotations

import importlib
import sys
import types
from datetime import date, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from zoneinfo import ZoneInfo

import pytest

_PKG = "wa_answers_pkg"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant")]
    sys.modules[_PKG] = _package
pr = importlib.import_module(f"{_PKG}.prices")

HOME = ZoneInfo("Europe/Stockholm")
DAY = date(2026, 12, 25)
START = int(datetime(2026, 12, 25, tzinfo=HOME).timestamp())
NOW = START + 10 * 3600 + 60


def _known(attrs: dict, now: float = NOW, day: date = DAY) -> dict[int, float]:
    return pr.known(attrs, now, day, HOME)


def _rows(key: str, price: str, first: int = START, count: int = 24, step: int = 3600, wrap=lambda at: at) -> list[dict]:
    return [
        {key: wrap(datetime.fromtimestamp(first + n * step, HOME)), price: n / 10} for n in range(count)
    ]


WHOLE = {START + hour * 3600: hour / 10 for hour in range(24)}


@pytest.mark.parametrize(
    "attrs",
    [
        {"raw_today": _rows("start", "value"), "raw_tomorrow": []},
        {"raw_today": _rows("hour", "price"), "raw_tomorrow": None},
        {"prices_today": _rows("time", "price", wrap=str), "prices_tomorrow": []},
        {"prices": _rows("from", "price")},
        {"prices": _rows("timestamp", "price", wrap=lambda at: at.isoformat())},
        {"prices": {datetime.fromtimestamp(at, HOME).isoformat(): price for at, price in WHOLE.items()}},
        {"data": _rows("start_time", "price_per_kwh", wrap=lambda at: at.isoformat())},
        {"data": _rows("start_time", "market_price_per_kwh", wrap=lambda at: at.isoformat())},
        {"forecast": _rows("start_time", "per_kwh")},
        {"rates": _rows("start", "value_inc_vat")},
        {"today": [hour / 10 for hour in range(24)], "tomorrow": []},
        {"today": [str(hour / 10) for hour in range(24)], "tomorrow": ["unknown"] * 24},
        {f"price_{hour:02}h": hour / 10 for hour in range(24)},
        # Thousandths of a second, and no zone at all.
        {"prices": _rows("start", "price", wrap=lambda at: int(at.timestamp() * 1000))},
        {"prices": _rows("start", "price", wrap=lambda at: at.replace(tzinfo=None).isoformat())},
    ],
)
def test_the_lists_the_integrations_keep(attrs) -> None:
    assert _known(attrs) == pytest.approx(WHOLE)


def test_a_price_that_changes_through_the_day() -> None:
    hours = [[START + hour * 3600, 0.2] for hour in range(24)]
    assert not pr.changes([]) and not pr.changes(hours[:1]) and not pr.changes(hours)
    assert pr.changes([*hours[:17], [START + 17 * 3600, 0.4], *hours[18:]])
    # A night tariff, and a price for each day.
    assert pr.changes([[START, 0.1], [START + 7 * 3600, 0.3], [START + 23 * 3600, 0.1]])
    assert not pr.changes([[START, 0.1], [START + 86400, 0.3]])


def test_today_and_tomorrow_in_quarter_hours() -> None:
    attrs = {
        "raw_today": _rows("start", "value", count=96, step=900),
        "raw_tomorrow": _rows("start", "value", START + 86400, 96, 900),
        "today": [1.0] * 24,
    }
    rows = pr.from_today(_known(attrs), DAY, HOME)
    assert len(rows) == 192 and rows[0] == [START, 0.0] and rows[-1] == [START + 2 * 86400 - 900, 9.5]
    bare = pr.spread([1.0] * 96, DAY, HOME)
    assert len(bare) == 96 and max(bare) == START + 86400 - 900


def test_the_list_that_knows_the_price_now_comes_first() -> None:
    attrs = {"forecast": _rows("start", "price", START + 5 * 86400, 48), "prices": _rows("start", "price")}
    assert _known(attrs) == pytest.approx(WHOLE)


def test_a_weather_list_or_a_word_is_no_price() -> None:
    for attrs in ({}, {"data": "on"}, {"forecast": _rows("datetime", "temperature")}, {"today": 3.4},
                  {"prices": [{"start": "soon", "price": 1}, {"start": START, "price": "high"}]}, {"today": [1, 2, 3]}):
        assert _known(attrs) == {}


def test_days_of_23_and_25_hours() -> None:
    for day, hours in ((date(2026, 3, 29), 23), (date(2026, 10, 25), 25)):
        start = int(datetime(day.year, day.month, day.day, tzinfo=HOME).timestamp())
        own = pr.spread([float(n) for n in range(hours)], day, HOME)
        assert list(own) == [start + n * 3600 for n in range(hours)]
        # Some always say 24: by the clock on the wall, each hour once.
        wall = pr.spread([float(n) for n in range(24)], day, HOME)
        assert max(wall) == start + (hours - 1) * 3600 and wall[max(wall)] == 23.0
        assert len(wall) == (23 if hours == 23 else 24)


def test_a_stretch_from_yesterday_begins_at_midnight() -> None:
    prices = {START - 7200: 3.0, START - 1800: 2.0, START + 1800: 1.0, START + 5400: 0.5}
    assert pr.from_today(prices, DAY, HOME) == [[START, 2.0], [START + 1800, 1.0], [START + 5400, 0.5]]
    assert pr.from_today({START - 7200: 3.0}, DAY, HOME) == []


def test_units() -> None:
    assert [pr.per_kwh(unit) for unit in ("EUR/kWh", "SEK/MWh", "öre / kWh", "EUR", None)] == [1e-3, 1.0, 1e-3, None, None]
    assert pr._unit({"unit_of_measurement": "SEK/kWh"}) == "SEK/kWh"
    assert pr._unit({"currency": "NOK"}) == "NOK/kWh" and pr._unit({}) is None


def _state(value: str, **attrs) -> SimpleNamespace:
    return SimpleNamespace(entity_id="sensor.x", state=value, attributes=attrs)


def test_another_entity_of_the_device_knows_them() -> None:
    now_price = _state("1.0", unit_of_measurement="EUR/kWh")
    average = _state("1.2", unit_of_measurement="EUR/kWh", prices=_rows("time", "price"))
    export = _state("0.2", unit_of_measurement="EUR/kWh", prices=[{**row, "price": 9} for row in _rows("time", "price")])
    found = pr._of_the_device(now_price, [export, average], NOW, DAY, HOME)
    assert found == (pytest.approx(WHOLE), "EUR/kWh")
    assert pr._of_the_device(now_price, [_state("3", unit_of_measurement="W")], NOW, DAY, HOME) is None


def test_the_two_days_of_octopus_are_one_list() -> None:
    now_price = _state("0.2", unit_of_measurement="GBP/kWh")
    days = [_state("x", rates=_rows("start", "value_inc_vat", START + 86400 * n), tariff_code="A") for n in (0, 1)]
    prices, unit = pr._of_the_device(now_price, days, NOW, DAY, HOME)
    assert len(prices) == 48 and unit == "GBP/kWh"
    assert timedelta(seconds=max(prices) - START) == timedelta(hours=47)
