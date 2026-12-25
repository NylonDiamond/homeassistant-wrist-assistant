"""Tests for the counts and "done" marks no entity holds (``tile_marks.py``):
what a key may be, how a count changes and starts again by Home Assistant's own
clock, what a damaged file loads, how many are kept, and the two signed ops.
"""

from __future__ import annotations

import __future__
import ast
import asyncio
import importlib.util
import sys
import types
from datetime import UTC, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from test_watch_config_store import _PKG, _FakeStore, _Hass, _loaded_module

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
KEY = "wrist_assistant.tile_marks"
HOME = ZoneInfo("America/Denver")
WATER = "count:day:water"
WALKS = "count:week:walks"
BOOKS = "count:never:books"
# A Friday, late in the evening: it is Saturday in UTC already.
FRIDAY = datetime(2026, 12, 25, 21, 0, tzinfo=HOME)
NONE = {"n": 0, "on": False, "at": None, "times": []}


class _Clock:
    now = FRIDAY


@pytest.fixture
def tm():
    _Clock.now = FRIDAY
    with _loaded_module():
        clock = types.ModuleType("homeassistant.util.dt")
        clock.now = lambda: _Clock.now
        clock.utcnow = lambda: _Clock.now.astimezone(UTC)
        clock.as_local = lambda value: value.astimezone(HOME)
        clock.utc_from_timestamp = lambda at: datetime.fromtimestamp(at, UTC)
        util = types.ModuleType("homeassistant.util")
        util.dt = clock
        sys.modules["homeassistant.util"], sys.modules["homeassistant.util.dt"] = util, clock
        const = sys.modules[f"{_PKG}.const"]
        const.TILE_MARKS_STORAGE_KEY, const.TILE_MARKS_STORAGE_VERSION = KEY, 1
        spec = importlib.util.spec_from_file_location(f"{_PKG}.tile_marks", _DIR / "tile_marks.py")
        module = importlib.util.module_from_spec(spec)
        sys.modules[f"{_PKG}.tile_marks"] = module
        spec.loader.exec_module(module)
        yield module


def _marks(tm):
    marks = tm.TileMarks(_Hass())
    asyncio.run(marks.async_load())
    return marks


def _at(moment: datetime = FRIDAY) -> int:
    return int(moment.timestamp())


def test_a_count_goes_up_and_down_and_comes_back(tm) -> None:
    marks = _marks(tm)
    assert marks.get(WATER) == NONE and KEY not in _FakeStore.files
    assert marks.set({"entity_id": WATER, "by": 1}) == {"n": 1, "on": False, "at": _at(), "times": [_at()]}
    # Swift sends a whole number as a double.
    assert marks.set({"entity_id": WATER, "by": 2.0})["n"] == 3
    assert marks.set({"entity_id": WATER, "by": -9})["n"] == 0
    assert marks.set({"entity_id": WATER, "n": 5000})["n"] == 999
    assert marks.set({"entity_id": WATER, "by": 1})["n"] == 999
    assert marks.set({"entity_id": WATER, "n": 4, "by": None})["n"] == 4
    assert _marks(tm).get(WATER) == marks.get(WATER) == {"n": 4, "on": False, "at": _at(), "times": [_at()]}
    # What is answered is a copy.
    marks.get(WATER)["n"] = 9
    marks.get(WATER)["times"].clear()
    assert marks.get(WATER)["n"] == 4 and len(marks.get(WATER)["times"]) == 1


def _step(marks, key: str, minutes: int, **change) -> dict:
    _Clock.now = FRIDAY + timedelta(minutes=minutes)
    return marks.set({"entity_id": key, **change})


def test_the_last_ten_steps_up_are_kept_the_newest_first(tm) -> None:
    marks = _marks(tm)
    for minute in range(12):
        _step(marks, BOOKS, minute, by=1)
    times = marks.get(BOOKS)["times"]
    assert times == [_at(FRIDAY + timedelta(minutes=minute)) for minute in range(11, 1, -1)]
    # Down is no step, and none is a new start.
    assert _step(marks, BOOKS, 12, by=-1)["times"] == times
    assert _step(marks, BOOKS, 13, n=0)["times"] == []
    assert _marks(tm).get(BOOKS)["times"] == []


def test_back_is_as_if_the_last_step_never_was(tm) -> None:
    marks = _marks(tm)
    _step(marks, WATER, 0, by=1)
    before = _step(marks, WATER, 5, by=1)
    _step(marks, WATER, 9, by=1)
    assert _step(marks, WATER, 10, back=True) == before
    assert _marks(tm).get(WATER) == before
    assert _step(marks, WATER, 11, back=True)["at"] == _at()
    for _ in range(2):
        assert _step(marks, WATER, 12, back=True) == NONE
    assert WATER not in marks._marks


def test_a_count_from_before_the_steps_were_kept(tm) -> None:
    _FakeStore.files[KEY] = {"marks": {BOOKS: {"n": 3, "on": False, "at": _at()}}}
    marks = _marks(tm)
    assert marks.get(BOOKS) == {"n": 3, "on": False, "at": _at(), "times": []}
    assert _step(marks, BOOKS, 5, back=True) == {"n": 2, "on": False, "at": _at(), "times": []}


def test_many_marks_at_once(tm) -> None:
    marks = _marks(tm)
    marks.set({"entity_id": WATER, "by": 1})
    trash = "done:2026-12-26:trash"
    assert marks.get_many([WATER, trash]) == {WATER: marks.get(WATER), trash: NONE}
    for asked in (None, WATER, [], [WATER, "light.a"], [WATER, None], [[WATER]], [WATER] * 101):
        with pytest.raises(tm.TileMarkError) as err:
            marks.get_many(asked)
        assert err.value.code == "invalid"


def test_a_day_ends_at_midnight_at_home_and_a_week_on_monday(tm) -> None:
    marks = _marks(tm)
    for key in (WATER, WALKS, BOOKS):
        marks.set({"entity_id": key, "n": 2})

    def read(day: int, hour: int, minute: int = 0) -> list[int]:
        _Clock.now = datetime(2026, 12, day, hour, minute, tzinfo=HOME)
        return [marks.get(key)["n"] for key in (WATER, WALKS, BOOKS)]

    assert read(25, 23, 59) == [2, 2, 2]
    assert read(26, 0) == [0, 2, 2]
    assert marks.get(WATER) == NONE
    assert read(27, 23, 59) == [0, 2, 2]
    assert read(28, 0) == [0, 0, 2]
    # The next one of the day is the first.
    assert marks.set({"entity_id": WATER, "by": 1})["n"] == 1
    assert marks.set({"entity_id": WALKS, "by": 1})["n"] == 1
    # A clock that went back starts nothing again.
    assert read(27, 12) == [1, 1, 2]


def test_a_done_mark_is_kept_for_eight_days(tm) -> None:
    marks = _marks(tm)
    today, tomorrow = "done:2026-12-25:recycling", "done:2026-12-26:trash"
    assert marks.set({"entity_id": today, "on": True}) == {"n": 0, "on": True, "at": _at(), "times": []}
    marks.set({"entity_id": tomorrow, "on": True})
    assert marks.set({"entity_id": today, "on": False})["on"] is False
    marks.set({"entity_id": today, "on": True})
    # Late on the eighth day after it, and still set in those days.
    _Clock.now = FRIDAY + timedelta(days=8, hours=2)
    assert marks.set({"entity_id": today, "on": False})["on"] is False
    assert marks.set({"entity_id": today, "on": True})["on"] is True
    _Clock.now = FRIDAY + timedelta(days=8, hours=3)
    assert marks.get(today) == NONE and marks.get(tomorrow)["on"] is True
    with pytest.raises(tm.TileMarkError) as err:
        marks.set({"entity_id": today, "on": True})
    assert (err.value.code, err.value.message) == ("invalid", "that day is over")
    # The next save leaves it out.
    marks.set({"entity_id": BOOKS, "by": 1})
    assert set(_FakeStore.files[KEY]["marks"]) == {tomorrow, BOOKS}


@pytest.mark.parametrize(
    "slug",
    [
        "water", "glasses-of-water", "2nd-walk", "müll", "воду-пить", "水", "ゴミの日", "पानी",
        # A joiner inside a word, and a name cut at the limit.
        "می\u200cخواهم", "a" * 60, "a" * 59 + "-", "ي\u0651" * 60,
    ],
)
def test_words_of_any_language(tm, slug) -> None:
    marks = _marks(tm)
    marks.set({"entity_id": f"count:day:{slug}", "by": 1})
    assert _marks(tm).get(f"count:day:{slug}")["n"] == 1


def test_one_name_written_two_ways_is_one_mark(tm) -> None:
    marks = _marks(tm)
    marks.set({"entity_id": "count:day:cafe\u0301", "by": 1})
    assert marks.get("count:day:caf\u00e9")["n"] == 1


@pytest.mark.parametrize(
    "key",
    [
        None, 3, "", "water", "count:water", "count:hour:water", "count:day:", "count:day:Water", "count:day:two words",
        "count:day:a--b", "count:day:-a", "count:day:-", "count:day:a:b", "count:day:a_b", "count:day:a\n",
        "count:day:" + "a" * 61, "count:day:\u200c", "count:day:a" + "\u0301" * 900,
        "done:recycling", "done:2026-13-01:trash", "done:2026-2-1:trash", "done:20261225:trash", "done:٢٠٢٦-12-25:trash",
        "light.kitchen",
    ],
)
def test_what_is_no_key_is_refused(tm, key) -> None:
    marks = _marks(tm)
    for ask in (lambda: marks.get(key), lambda: marks.set({"entity_id": key, "by": 1, "on": None})):
        with pytest.raises(tm.TileMarkError) as err:
            ask()
        assert err.value.code == "invalid"
    assert KEY not in _FakeStore.files


@pytest.mark.parametrize(
    ("key", "change"),
    [
        (WATER, {}), (WATER, {"by": 1, "n": 2}), (WATER, {"by": True}), (WATER, {"by": "1"}), (WATER, {"by": 0.5}),
        (WATER, {"n": float("nan")}), (WATER, {"n": float("inf")}), (WATER, {"on": True}), (WATER, {"n": [1]}),
        (WATER, {"back": False}), (WATER, {"back": 1}), (WATER, {"back": True, "by": 1}), ("done:2026-12-26:trash", {"back": True}),
        ("done:2026-12-26:trash", {"by": 1}), ("done:2026-12-26:trash", {"on": 1}), ("done:2026-12-26:trash", {"on": True, "n": 1}),
    ],
)
def test_a_change_of_another_shape_is_refused(tm, key, change) -> None:
    marks = _marks(tm)
    with pytest.raises(tm.TileMarkError) as err:
        marks.set({"entity_id": key, **change})
    assert err.value.code == "invalid" and marks.get(key) == NONE and KEY not in _FakeStore.files


def test_the_oldest_go(tm) -> None:
    marks = _marks(tm)
    for at in range(tm.MAX_MARKS):
        marks.set({"entity_id": f"count:never:n{at}", "n": 1})
    # The first is changed again, so it is not the oldest any more.
    marks.set({"entity_id": "count:never:n0", "by": 1})
    marks.set({"entity_id": "count:never:new", "n": 7})
    for held in (marks, _marks(tm)):
        assert len(held._marks) == tm.MAX_MARKS
        assert [held.get(f"count:never:{name}")["n"] for name in ("n0", "n1", "n2", "new")] == [2, 0, 1, 7]


def test_a_damaged_file_loads_what_it_can(tm) -> None:
    good = {"n": 3, "on": False, "at": _at()}
    for held in (None, [], "x", {"marks": []}, {"marks": None}):
        _FakeStore.files[KEY] = held
        assert _marks(tm).get(BOOKS) == NONE
    _FakeStore.files[KEY] = {
        "marks": {
            "nonsense": good, "count:day:a": 3, "count:day:b": {**good, "n": -1}, "count:day:c": {**good, "n": 1000},
            "count:day:d": {**good, "on": 1}, "count:day:e": {"n": 1, "on": False}, "count:day:f": {**good, "at": "now"},
            "count:never:t": {**good, "times": [5, "x", -1, True, 4.0]}, "count:never:u": {**good, "times": 3},
            "count:day:old": {**good, "at": _at(FRIDAY - timedelta(days=1))}, BOOKS: good,
        }
    }
    marks = _marks(tm)
    assert marks._marks.pop("count:never:t")["times"] == [5, 4] and marks._marks.pop("count:never:u")["times"] == []
    assert marks._marks == {BOOKS: {**good, "times": []}}
    _FakeStore.unreadable = {KEY}
    assert _marks(tm)._marks == {}


# ── the ops ────────────────────────────────────────────────────────────────


def _op(name: str):
    tree = ast.parse((_DIR / "wa_v2_views.py").read_text())
    wanted = [node for node in tree.body if getattr(node, "name", None) in ("_tile_marks", name)]
    assert len(wanted) == 2
    space = {"__package__": _PKG, "__name__": f"{_PKG}.wa_v2_views"}
    code = compile(ast.Module(wanted, []), "wa_v2_views.py", "exec", __future__.annotations.compiler_flag, True)
    exec(code, space)  # noqa: S102
    return space[name]


def _ask(name: str, marks, payload: dict):
    ctx = types.SimpleNamespace(
        domain_data=types.SimpleNamespace(tile_marks=marks), payload=payload,
        signed_json=lambda body, status=200: (status, body),
    )
    return asyncio.run(_op(name)(ctx))


def test_the_ops_answer_and_refuse(tm) -> None:
    marks = _marks(tm)
    assert _ask("_op_tile_mark_get", marks, {"entity_id": WATER}) == (200, {"ok": True, "mark": NONE})
    said = {"ok": True, "mark": {"n": 2, "on": False, "at": _at(), "times": [_at()]}}
    assert _ask("_op_tile_mark_set", marks, {"entity_id": WATER, "by": 2}) == (200, said)
    assert _ask("_op_tile_mark_get", marks, {"entity_id": WATER}) == (200, said)
    many = {"ok": True, "marks": {WATER: said["mark"], WALKS: NONE}}
    assert _ask("_op_tile_marks_get", marks, {"entity_ids": [WATER, WALKS]}) == (200, many)
    assert _ask("_op_tile_marks_get", marks, {"entity_id": WATER})[1]["error"] == "invalid"
    for name in ("_op_tile_mark_get", "_op_tile_mark_set"):
        status, body = _ask(name, marks, {"entity_id": "light.a"})
        assert status == 400 and body["ok"] is False and body["error"] == "invalid" and body["message"]
        assert _ask(name, None, {"entity_id": WATER})[0] == 503


def test_the_ops_and_the_capability_are_there() -> None:
    views, setup, const = ((_DIR / name).read_text() for name in ("wa_v2_views.py", "__init__.py", "const.py"))
    for op in ("tile_mark_get", "tile_mark_set", "tile_marks_get"):
        assert f'"{op}": _op_{op},' in views
    assert "register_capability(TILE_MARKS_CAPABILITY)" in setup and "runtime_data.tile_marks = tile_marks" in setup
    assert 'TILE_MARKS_CAPABILITY = "tile_marks"' in const and f'TILE_MARKS_STORAGE_KEY = "{KEY}"' in const
