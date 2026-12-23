"""Tests for a new tile as the panel's Add tile makes it (``new_tile.py``):
the shared cases of ``frontend/test/fixtures-pages/add``, the table in step
with the panel's, and what is read from Home Assistant.
"""

from __future__ import annotations

import importlib.util
import json
import sys
import types
from pathlib import Path

import pytest

_ROOT = Path(__file__).resolve().parents[1]
_DIR = _ROOT / "custom_components" / "wrist_assistant"
_PKG = "wa_new_tile_under_test"
_PLACE = ("gridCol", "gridRow")

_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package


def _load(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


pk = _load("page_keys")
_load("starter_page")
nt = _load("new_tile")


def _cases() -> dict[str, dict]:
    """The cases that add an entity through its kind's own picker."""
    out = {}
    for path in sorted((_ROOT / "frontend" / "test" / "fixtures-pages" / "add").glob("*.json")):
        case = json.loads(path.read_text(encoding="utf-8"))
        add = case["add"]
        if add["kind"] != "entity" or not isinstance(case.get("expected"), dict):
            continue
        routes = nt._ROUTES.get(add["entityId"].split(".")[0], [])
        preferred = next((r["picker"] for r in routes if r.get("preferred")), None)
        if routes and add.get("picker", preferred) == preferred:
            out[path.stem] = case
    return out


_CASES = _cases()


def test_the_table_is_the_panels_byte_for_byte() -> None:
    assert (_DIR / "tile_defaults.json").read_bytes() == (
        _ROOT / "frontend" / "src" / "watch-pages" / "tile-defaults.json"
    ).read_bytes(), "copy frontend/src/watch-pages/tile-defaults.json over tile_defaults.json"


def test_there_are_enough_cases() -> None:
    kinds = {case["add"]["entityId"].split(".")[0] for case in _CASES.values()}
    assert len(_CASES) > 90 and kinds == set(nt._ROUTES)


@pytest.mark.parametrize("name", list(_CASES))
def test_shared_case(name: str) -> None:
    case = _CASES[name]
    add, expected = case["add"], case["expected"]
    tile = nt.new_entity_tile(
        add["entityId"],
        case["ids"][-1],
        case["page"],
        friendly_name=add.get("friendlyName"),
        state=add.get("state"),
        device_class=add.get("attributes", {}).get("device_class"),
        tv_remote=add.get("tvRemote", False),
        device_entity_ids=add.get("deviceEntityIds", []),
    )
    assert {k: v for k, v in tile.items() if k not in _PLACE} == {
        k: v for k, v in expected.items() if k not in _PLACE
    }
    assert list(tile) == sorted(tile)
    assert pk.values_fault(pk.TILE_KEYS, tile) is None


def test_every_role_has_its_color_in_every_theme() -> None:
    roles = {
        look["role"]
        for spec in nt.TABLE["domains"].values()
        for look in (spec, spec.get("tvRemote", {}))
        if "role" in look
    }
    for theme in nt._THEMES.values():
        assert roles <= set(theme["roles"]) and roles <= set(theme["gradientRoles"])


def test_the_calendar_colors() -> None:
    for entity_id, color in nt.TABLE["calendar"]["samples"].items():
        assert nt.calendar_color(entity_id) == color


# ── from Home Assistant ──────────────────────────────────────────────────


class _State:
    def __init__(self, entity_id: str, state: str, **attributes) -> None:
        self.entity_id, self.state, self.attributes = entity_id, state, attributes


@pytest.fixture
def hass(monkeypatch):
    states = [
        _State("light.sofa", "on", friendly_name="Sofa lamp"),
        _State("sensor.bath", "21", friendly_name="Bath", device_class="temperature"),
        _State("media_player.tv", "on", device_class="tv"),
        _State("remote.box", "on", friendly_name="remote.box"),
    ]
    entries = [
        types.SimpleNamespace(entity_id="remote.box", device_id="D"),
        types.SimpleNamespace(entity_id="media_player.box", device_id="D"),
    ]
    registry = types.SimpleNamespace(
        async_get=lambda entity_id: next((e for e in entries if e.entity_id == entity_id), None)
    )
    er = types.ModuleType("homeassistant.helpers.entity_registry")
    er.async_get = lambda _hass: registry
    er.async_entries_for_device = lambda _registry, device_id: [
        e for e in entries if e.device_id == device_id
    ]
    helpers = types.ModuleType("homeassistant.helpers")
    helpers.entity_registry = er
    monkeypatch.setitem(sys.modules, "homeassistant", types.ModuleType("homeassistant"))
    monkeypatch.setitem(sys.modules, "homeassistant.helpers", helpers)
    monkeypatch.setitem(sys.modules, "homeassistant.helpers.entity_registry", er)
    return types.SimpleNamespace(
        states=types.SimpleNamespace(
            async_all=lambda: states,
            get=lambda entity_id: next((s for s in states if s.entity_id == entity_id), None),
        )
    )


def _ids():
    count = iter(range(100))
    return lambda: f"c3a0e000-0000-4000-8000-{next(count):012d}"


def test_tiles_in_their_order_with_a_size_and_no_place(hass) -> None:
    tiles = nt.make_tiles(
        hass, ["sensor.bath", "light.sofa", "media_player.tv", "remote.box", "light.new_one"], _ids()
    )
    assert [tile["customLabel"] for tile in tiles] == ["Bath", "Sofa lamp", "Tv", "Box", "New One"]
    assert all(not set(_PLACE) & set(tile) for tile in tiles)
    assert all((tile["colSpan"], tile["rowSpan"]) == (6, 4) for tile in tiles)
    assert len({tile["id"] for tile in tiles}) == 5 and tiles[0]["id"].isupper()
    assert tiles[0]["icon"] == nt.TABLE["sensorState"]["deviceClasses"]["temperature"]["icon"]
    assert tiles[2]["icon"] == "av.remote", "a TV with no remote of its own is one"
    assert tiles[3]["associatedMediaPlayerId"] == "media_player.box"


def test_the_pages_theme_colors_them(hass) -> None:
    plain, ember, gradient = (
        nt.make_tiles(hass, ["light.sofa"], _ids(), page)[0]["color"]
        for page in (None, {"themeOverride": "ember"}, {"themeOverride": "ember", "useGradientColors": True})
    )
    assert plain == nt._THEMES["neonLagoon"]["roles"]["entityLight"]
    assert ember == nt._THEMES["ember"]["roles"]["entityLight"] != plain
    assert gradient.startswith("GRADIENT|")


@pytest.mark.parametrize(
    "entity_ids",
    [None, [], "light.a", [1], ["map.home"], ["template.x"], ["light"], ["light."], ["light.a"] * 101],
)
def test_refused(hass, entity_ids) -> None:
    with pytest.raises(nt.NewTileError):
        nt.make_tiles(hass, entity_ids, _ids())
