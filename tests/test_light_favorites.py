"""Unit tests for the lights' favorites (``light_favorites.py``).

In-process with stubbed Home Assistant modules, as ``test_timed_actions.py``
loads the timers, and a ``FakeHooks`` in place of Home Assistant's states and
services.

Covered: the look a favorite keeps in each colour mode, an off look, the call
that brings a look back, a cover's position and tilt and the calls that bring
them back, saving new and into an old favorite, renaming,
deleting, applying as the user, the refusals (not a light, a blank name, no
such favorite, rights, a full list, a light with no state), the snapshot the
delta reply carries, a listener on every change, and a restart that reads the
lists back from disk.
"""

from __future__ import annotations

import asyncio
import contextlib
import importlib.util
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from test_http_actions_store import FakeStore

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_light_favorites_test_pkg"
KEY = "wrist_assistant.light_favorites"
LAMP = "light.office_lamps"


def _stub(name: str, **attrs: object) -> None:
    module = sys.modules.get(name) or types.ModuleType(name)
    for key, value in attrs.items():
        setattr(module, key, value)
    sys.modules[name] = module


def _load_into_pkg(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _PKG_DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[f"{_PKG}.{name}"] = module
    spec.loader.exec_module(module)
    return module


@contextlib.contextmanager
def loaded_module():
    saved = dict(sys.modules)
    FakeStore.files, FakeStore.writes, FakeStore.removed = {}, [], []
    FakeStore.unreadable = set()
    FakeStore.deferred, FakeStore.pending = False, {}
    try:
        _stub("homeassistant")
        _stub("homeassistant.helpers")
        _stub("homeassistant.helpers.storage", Store=FakeStore)
        _stub("homeassistant.core", HomeAssistant=type("HomeAssistant", (), {}), callback=lambda f: f)
        pkg = types.ModuleType(_PKG)
        pkg.__path__ = []
        sys.modules[_PKG] = pkg
        _load_into_pkg("const")
        yield _load_into_pkg("light_favorites")
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


class FakeHooks:
    def __init__(self, mod) -> None:
        self.mod = mod
        self.states: dict[str, tuple[str, dict[str, Any]]] = {}
        self.calls: list[tuple[str, dict[str, Any], str | None]] = []
        self.denied: set[str] = set()
        self.next = 0

    def state_of(self, entity_id: str):
        return self.states.get(entity_id)

    async def may_control(self, user_id, entity_id) -> bool:
        return user_id not in self.denied

    async def call(self, domain, service, data, user_id) -> None:
        self.calls.append((domain, service, data, user_id))

    def new_id(self) -> str:
        self.next += 1
        return f"f{self.next}"


def run(coro):
    return asyncio.run(coro)


@pytest.fixture
def env():
    with loaded_module() as mod:
        hooks = FakeHooks(mod)
        favorites = mod.LightFavorites(object(), hooks)
        yield mod, hooks, favorites


WARM = ("on", {
    "brightness": 153, "color_mode": "color_temp", "color_temp_kelvin": 2700,
    "rgb_color": [255, 167, 87], "effect": "none",
})
RED = ("on", {"brightness": 13, "color_mode": "hs", "hs_color": [0.0, 100.0], "rgb_color": [255, 0, 0]})


def test_look_keeps_brightness_white_and_swatch(env):
    mod, _, _ = env
    assert mod.look_from_state(*WARM) == {
        "on": True, "brightness": 153, "color_mode": "color_temp",
        "color_temp_kelvin": 2700, "swatch": [255, 167, 87],
    }


def test_look_keeps_each_colour_mode_and_effect(env):
    mod, _, _ = env
    assert mod.look_from_state(*RED)["hs_color"] == [0.0, 100.0]
    rgbw = mod.look_from_state("on", {"color_mode": "rgbw", "rgbw_color": [1, 2, 3, 4], "effect": "Rainbow"})
    assert rgbw["rgbw_color"] == [1, 2, 3, 4] and rgbw["effect"] == "Rainbow"
    xy = mod.look_from_state("on", {"color_mode": "xy", "xy_color": [0.31234567, 0.3]})
    assert xy["xy_color"] == [0.3123, 0.3]
    assert "brightness" not in mod.look_from_state("on", {"color_mode": "onoff"})


def test_off_look_is_only_off(env):
    mod, _, _ = env
    assert mod.look_from_state("off", {"brightness": 100}) == {"on": False}


def test_service_brings_the_look_back(env):
    mod, _, _ = env
    look = mod.look_from_state(*WARM)
    assert mod.service_for(look, LAMP) == ("turn_on", {
        "entity_id": LAMP, "brightness": 153, "color_temp_kelvin": 2700,
    })
    red = mod.look_from_state(*RED)
    assert mod.service_for(red, LAMP)[1]["hs_color"] == [0.0, 100.0]
    assert mod.service_for({"on": False}, LAMP) == ("turn_off", {"entity_id": LAMP})


def test_save_rename_delete_and_snapshot(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    seen = []
    favorites.async_add_listener(lambda: seen.append(favorites.rev))
    looks = run(favorites.async_save(LAMP, "  Reading  ", "u1"))
    assert [(look["id"], look["name"]) for look in looks] == [("f1", "Reading")]
    hooks.states[LAMP] = RED
    run(favorites.async_save(LAMP, "Night", "u1"))
    run(favorites.async_rename(LAMP, "f1", "Book", "u1"))
    snap = favorites.snapshot()
    assert [look["name"] for look in snap[LAMP]] == ["Book", "Night"]
    assert snap[LAMP][1]["swatch"] == [255, 0, 0]
    run(favorites.async_delete(LAMP, "f2", "u1"))
    run(favorites.async_delete(LAMP, "f1", "u1"))
    assert favorites.snapshot() == {}
    assert seen == [1, 2, 3, 4, 5]
    assert FakeStore.files[KEY] == {"lights": {}}


def test_save_into_a_favorite_keeps_its_id_and_name(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    run(favorites.async_save(LAMP, "Reading", "u1"))
    hooks.states[LAMP] = RED
    looks = run(favorites.async_save(LAMP, None, "u1", "f1"))
    assert looks[0]["id"] == "f1" and looks[0]["name"] == "Reading"
    assert looks[0]["hs_color"] == [0.0, 100.0]
    looks = run(favorites.async_save(LAMP, "Red", "u1", "f1"))
    assert looks[0]["name"] == "Red" and len(looks) == 1


def test_apply_calls_as_the_user(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    run(favorites.async_save(LAMP, "Reading", "u1"))
    run(favorites.async_apply(LAMP, "f1", "u2"))
    assert hooks.calls == [
        ("light", "turn_on", {"entity_id": LAMP, "brightness": 153, "color_temp_kelvin": 2700}, "u2")
    ]


@pytest.mark.parametrize(
    ("call", "code"),
    [
        (lambda f: f.async_save("switch.x", "A", "u1"), "invalid"),
        (lambda f: f.async_save(LAMP, "   ", "u1"), "invalid"),
        (lambda f: f.async_save("light.gone", "A", "u1"), "unavailable"),
        (lambda f: f.async_rename(LAMP, "nope", "A", "u1"), "not_found"),
        (lambda f: f.async_delete(LAMP, "", "u1"), "invalid"),
        (lambda f: f.async_apply(LAMP, "f1", "denied"), "not_permitted"),
    ],
)
def test_refusals(env, call, code):
    mod, hooks, favorites = env
    hooks.states[LAMP] = WARM
    hooks.denied.add("denied")
    run(favorites.async_save(LAMP, "Reading", "u1"))
    with pytest.raises(mod.LightFavoriteError) as err:
        run(call(favorites))
    assert err.value.code == code


SHADE = "cover.den_shade"
# Open, close, position, stop and tilt.
TILTS = {"supported_features": 1 | 2 | 4 | 8 | 128, "current_position": 40, "current_tilt_position": 25}


def test_a_cover_keeps_its_position_and_tilt(env):
    mod, hooks, favorites = env
    assert mod.cover_look_from_state(TILTS) == {"position": 40, "tilt": 25}
    # Only what the cover can be set to.
    assert mod.cover_look_from_state({**TILTS, "supported_features": 1 | 2 | 4}) == {"position": 40}
    assert mod.cover_look_from_state({**TILTS, "supported_features": 1 | 2 | 128}) == {"tilt": 25}
    assert mod.cover_look_from_state({"supported_features": 1 | 2}) == {}
    assert mod.cover_look_from_state({"supported_features": 4, "current_position": 140.4}) == {"position": 100}
    hooks.states[SHADE] = ("open", TILTS)
    looks = run(favorites.async_save(SHADE, "Movie", "u1"))
    assert looks == [{"position": 40, "tilt": 25, "name": "Movie", "id": "f1"}]
    assert favorites.snapshot() == {SHADE: looks}
    assert FakeStore.files[KEY] == {"lights": {SHADE: looks}}


def test_a_cover_goes_to_its_position_then_its_tilt(env):
    _, hooks, favorites = env
    hooks.states[SHADE] = ("open", TILTS)
    run(favorites.async_save(SHADE, "Movie", "u1"))
    hooks.states[SHADE] = ("closed", {"supported_features": 1 | 2 | 4, "current_position": 0})
    run(favorites.async_save(SHADE, "Closed", "u1"))
    run(favorites.async_apply(SHADE, "f1", "u2"))
    run(favorites.async_apply(SHADE, "f2", "u2"))
    assert hooks.calls == [
        ("cover", "set_cover_position", {"entity_id": SHADE, "position": 40}, "u2"),
        ("cover", "set_cover_tilt_position", {"entity_id": SHADE, "tilt_position": 25}, "u2"),
        ("cover", "set_cover_position", {"entity_id": SHADE, "position": 0}, "u2"),
    ]


def test_a_cover_with_no_position_keeps_nothing(env):
    mod, hooks, favorites = env
    hooks.states["cover.garage"] = ("closed", {"supported_features": 1 | 2 | 8})
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_save("cover.garage", "Shut", "u1"))
    assert err.value.code == "invalid"
    assert favorites.snapshot() == {}


def test_a_light_keeps_twelve(env):
    mod, hooks, favorites = env
    hooks.states[LAMP] = WARM
    for n in range(mod.MAX_PER_LIGHT):
        run(favorites.async_save(LAMP, f"L{n}", "u1"))
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_save(LAMP, "One more", "u1"))
    assert err.value.code == "full"


def test_names_are_cut_to_forty(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    looks = run(favorites.async_save(LAMP, "x" * 60, "u1"))
    assert len(looks[0]["name"]) == 40


def test_restart_reads_the_lists_back(env):
    mod, hooks, favorites = env
    hooks.states[LAMP] = WARM
    run(favorites.async_save(LAMP, "Reading", "u1"))
    FakeStore.files[KEY]["lights"]["switch.bad"] = [{"id": "x", "name": "y"}]
    again = mod.LightFavorites(object(), hooks)
    run(again.async_load())
    assert again.snapshot() == favorites.snapshot()
