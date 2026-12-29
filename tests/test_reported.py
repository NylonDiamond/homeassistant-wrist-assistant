"""When a sensor last said the same again (``reported.py``): what the op answers,
whom it answers, and that nothing of it is in a log. That Home Assistant keeps
the time as it is read here is tested in ``test_answers_home.py``."""

from __future__ import annotations

import asyncio
import importlib
import logging
import sys
import types
from datetime import UTC, datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_answers_pkg"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(_DIR)]
    sys.modules[_PKG] = _package
rp = importlib.import_module(f"{_PKG}.reported")

NOW = datetime(2026, 12, 29, 12, 0, tzinfo=UTC)
SUGAR, PROBE, PRIVATE = "sensor.sugar", "sensor.probe", "sensor.private"


def _state(changed: float, updated: float | None = None, reported: float | None = None) -> SimpleNamespace:
    """So many minutes ago each."""
    at = {"last_changed": changed, "last_updated": updated if updated is not None else changed, "last_reported": reported}
    return SimpleNamespace(state="112", **{key: NOW - timedelta(minutes=ago) for key, ago in at.items() if ago is not None})


@pytest.fixture
def hass(monkeypatch) -> SimpleNamespace:
    for name, held in (
        ("homeassistant", {}), ("homeassistant.auth", {}), ("homeassistant.auth.permissions", {}),
        ("homeassistant.auth.permissions.const", {"POLICY_READ": "read"}),
    ):
        module = types.ModuleType(name)
        module.__path__ = []
        vars(module).update(held)
        monkeypatch.setitem(sys.modules, name, module)
    states = {SUGAR: _state(28, reported=2), PROBE: _state(20, 4, 1), PRIVATE: _state(1, reported=1)}
    reads = SimpleNamespace(check_entity=lambda entity_id, policy: policy == "read" and entity_id != PRIVATE)
    users = {"ann": SimpleNamespace(is_active=True, permissions=reads), "gone": SimpleNamespace(is_active=False, permissions=reads)}

    async def user(user_id: str) -> Any:
        return users.get(user_id)

    return SimpleNamespace(states=states, auth=SimpleNamespace(async_get_user=user))


def _ask(hass: Any, ids: Any, user: str | None = "ann") -> dict[str, Any]:
    return asyncio.run(rp.async_reported(hass, ids, user))["reported"]


def _ago(minutes: float) -> float:
    return (NOW - timedelta(minutes=minutes)).timestamp()


def test_the_same_number_said_again_has_a_new_time(hass) -> None:
    assert _ask(hass, [SUGAR, PROBE]) == {
        SUGAR: {"at": _ago(2), "changed": _ago(28)}, PROBE: {"at": _ago(1), "changed": _ago(20)},
    }


def test_a_home_assistant_that_does_not_know_it_says_the_last_update(hass) -> None:
    hass.states[SUGAR] = _state(28, 9)
    assert _ask(hass, [SUGAR]) == {SUGAR: {"at": _ago(9), "changed": _ago(28)}}


def test_what_is_not_there_or_not_for_this_person_is_left_out(hass) -> None:
    # One that may not be read looks as one that is not there.
    assert list(_ask(hass, [PRIVATE, SUGAR, "sensor.nothing"])) == [SUGAR]
    assert set(_ask(hass, [PRIVATE, SUGAR], None)) == {PRIVATE, SUGAR}
    for nobody in ("gone", "unknown"):
        with pytest.raises(rp.ReportedError) as err:
            _ask(hass, [SUGAR], nobody)
        assert err.value.code == "not_permitted"


@pytest.mark.parametrize("ids", [None, [], "sensor.sugar", ["sugar"], [1], [SUGAR] * 21, {SUGAR: 1}])
def test_what_is_no_question(hass, ids) -> None:
    with pytest.raises(rp.ReportedError) as err:
        _ask(hass, ids)
    assert err.value.code == "invalid"


def test_it_logs_nothing(hass, caplog) -> None:
    caplog.set_level(logging.DEBUG)
    _ask(hass, [SUGAR, PRIVATE])
    assert [one for one in caplog.records if one.name != "asyncio"] == [] and "logging" not in (_DIR / "reported.py").read_text()


def test_the_op_is_there_and_told() -> None:
    assert '"reported_get": _op_reported_get,' in (_DIR / "wa_v2_views.py").read_text()
    assert "register_capability(REPORTED_CAPABILITY)" in (_DIR / "__init__.py").read_text()
