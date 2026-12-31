"""Tests for the home's own looks (``looks_store.py``): a look is kept under a
name and comes back after a restart, nobody's look is written over, a look a
tile could not be saved with is refused, and a damaged file loads what it can.
"""

from __future__ import annotations

import asyncio
import copy

import pytest
from test_watch_config_store import _FakeStore, _Hass, _loaded_module
from test_watch_config_ws import _load_looks

KEY = "wrist_assistant.looks"
BIG = {
    "v": 1,
    "parts": {"icon": {"hidden": True}, "state": {"spot": "mc", "scale": 1.5}},
    "flow": {"parts": {"state": {"spot": "mc", "scale": 1.9, "bold": True}}, "order": ["state", "name"]},
}
SMALL = {"v": 1, "parts": {"name": {"hidden": True}}}


@pytest.fixture
def looks():
    with _loaded_module():
        yield _load_looks()


def _store(looks):
    store = looks.LooksStore(_Hass())
    asyncio.run(store.async_load())
    return store


def test_a_look_is_kept_and_comes_back(looks) -> None:
    store = _store(looks)
    assert store.list() == [] and KEY not in _FakeStore.files
    look = store.save("  Loud ", BIG)
    assert look == {"id": look["id"], "name": "Loud", "arrange": BIG}
    look["arrange"]["parts"].clear()
    store.list()[0]["arrange"].clear()
    assert _store(looks).list() == store.list() == [{"id": look["id"], "name": "Loud", "arrange": BIG}]


def test_the_home_counts_the_looks_with_no_name(looks) -> None:
    store = _store(looks)
    names = [store.save(None, arrange)["name"] for arrange in (BIG, SMALL)]
    assert names == ["My look 1", "My look 2"]
    store.delete(store.list()[0]["id"])
    assert store.save(None, BIG)["name"] == "My look 1"


def test_a_look_sent_twice_is_kept_once_and_none_is_written_over(looks) -> None:
    store = _store(looks)
    look = store.save("Loud", BIG)
    assert store.save("loud", copy.deepcopy(BIG)) == look
    with pytest.raises(looks.LooksValidationError) as err:
        store.save("LOUD", SMALL)
    assert err.value.message == 'this home already has a look called "Loud"'
    assert store.list() == [look]


def test_what_is_no_look_is_refused(looks) -> None:
    store = _store(looks)
    for name, arrange, said in (
        ("A", None, "look.arrange must be an object"),
        ("A", {"v": 2}, "look.arrange.v must be 1"),
        ("A", {**BIG, "flow": {"parts": {"bar": {}}}}, 'look.arrange.flow.parts has the unknown part "bar"'),
        ("  ", BIG, "a look needs a name"),
        (3, BIG, "a look needs a name"),
        ("x" * 41, BIG, "a look's name is at most 40 characters"),
    ):
        with pytest.raises(looks.LooksValidationError) as err:
            store.save(name, arrange)
        assert err.value.code == "invalid" and err.value.message.startswith(said)
    with pytest.raises(looks.LookNotFoundError):
        store.delete("nobody")
    assert store.list() == [] and KEY not in _FakeStore.files


def test_a_home_has_room_for_a_hundred(looks) -> None:
    store = _store(looks)
    for _ in range(looks.MAX_LOOKS):
        store.save(None, BIG)
    with pytest.raises(looks.LooksValidationError):
        store.save(None, BIG)


def test_a_damaged_file_loads_what_it_can(looks) -> None:
    good = {"id": "L1", "name": "Loud", "arrange": BIG}
    for held in (None, [], {"looks": {}}):
        _FakeStore.files[KEY] = held
        assert _store(looks).list() == []
    _FakeStore.files[KEY] = {
        "looks": [3, {"id": "L0"}, {"id": "L2", "name": "Bad", "arrange": {"v": 9}}, good]
    }
    assert _store(looks).list() == [good]


def test_a_file_nobody_can_read_stops_nothing_and_is_not_written_over(looks, monkeypatch) -> None:
    kept = _store(looks)
    kept.save("Loud", BIG)
    before = copy.deepcopy(_FakeStore.files[KEY])

    async def broken(self):
        raise OSError("no permission")

    with monkeypatch.context() as patch:
        patch.setattr(_FakeStore, "async_load", broken)
        store = _store(looks)
    assert store.list() == []
    store.save("New", SMALL)
    assert _FakeStore.files[KEY] == before
