"""The later looks of the live tiles (boards 41 to 52) on the server: what
each finds by itself in a whole home (``live_home_looks_rows.py``), that
nothing a tap runs can open the house, which app draws them, and a page's and
a tile's own style.

The cases of ``frontend/test/fixtures-pages/live/roles.json`` and
``looks.json`` are for every side that finds: the panel's ``live-tiles.ts`` and
the apps' copy. After a change of the table, write what is found anew and look
at every line that changed::

    WA_UPDATE_FIXTURES=1 scripts/test.sh tests/test_live_looks.py
"""

from __future__ import annotations

import copy
import importlib
import json
import os
import re
import sys
import types
from collections import defaultdict
from pathlib import Path
from typing import Any

import pytest
from live_home_looks_rows import LOOK_AREAS, LOOK_ENERGY, looks_home
from live_home_rows import FLOORS, thing
from test_watch_config_store import mod  # noqa: F401 (a fixture)

_ROOT = Path(__file__).resolve().parents[1]
_DIR = _ROOT / "custom_components" / "wrist_assistant"
_FIXTURES = _ROOT / "frontend" / "test" / "fixtures-pages" / "live"
_PKG = "wa_live_looks_under_test"

_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
lt = importlib.import_module(f"{_PKG}.live_tiles")
lh = importlib.import_module(f"{_PKG}.live_home")
library = importlib.import_module(f"{_PKG}.library")
page_edit = importlib.import_module(f"{_PKG}.page_edit")
styles = importlib.import_module(f"{_PKG}.page_styles")

_ROLES = json.loads((_FIXTURES / "roles.json").read_text(encoding="utf-8"))
_LOOKS = json.loads((_FIXTURES / "looks.json").read_text(encoding="utf-8"))
_UPDATE = os.environ.get("WA_UPDATE_FIXTURES") == "1"


def _home() -> Any:
    rows, states = looks_home()
    return lh.Home(rows, states, LOOK_AREAS, FLOORS, LOOK_ENERGY)


HOME = _home()


def _entities() -> list[dict[str, Any]]:
    """The home as the shared file has it: each thing in one line, without
    what is not set."""
    rows, states = looks_home()
    keys = ("id", "name", "area_id", "device_id", "device_class", "entity_category", "hidden")
    return [{**{key: row[key] for key in keys if row.get(key)}, **states[row["id"]]} for row in rows]


def _self_found(face: str) -> list[str]:
    """The roles of a face that something can fill by itself."""
    return [role["role"] for role in lt.FACES[face]["with"] if set(role["find"]) - {"ask"}]


def _found(case: dict[str, Any]) -> dict[str, list[str]]:
    """What a tile of the case finds. A tile with no entity looks beside the
    one picked, or found, for a role it needs (a car's battery), and in its
    room."""
    picked = case.get("with", {})
    own = HOME.by_id[case["entity"]] if "entity" in case else None
    places = HOME.places(own) if own is not None else HOME.tile_places(case["face"], picked, case.get("area"))
    out = {}
    for role in _self_found(case["face"]):
        if role in picked:
            continue
        if ids := HOME.fills(case["face"], role, places, own):
            out[role] = ids
    return out


def _write(name: str, held: dict[str, Any], long: str) -> None:
    """The file with one line for each entity and case, so a change is read
    line by line."""
    def lines(value: Any) -> str:
        return ",\n".join(f"  {json.dumps(one, ensure_ascii=False)}" for one in value)

    parts = [
        f' {json.dumps(key)}: [\n{lines(value)}\n ]' if key in long.split() else f" {json.dumps(key)}: {json.dumps(value, ensure_ascii=False)}"
        for key, value in held.items()
    ]
    (_FIXTURES / name).write_text("{\n" + ",\n".join(parts) + "\n}\n", encoding="utf-8")


if _UPDATE:
    _ROLES["areas"], _ROLES["energy"], _ROLES["entities"] = LOOK_AREAS, LOOK_ENERGY, _entities()
    for _case in _ROLES["cases"]:
        _case["found"] = _found(_case)
    _write("roles.json", _ROLES, "entities cases")
    for _case in _LOOKS["cases"]:
        _held, _has = _case["entity"], _case.get("found", [])
        _case["first"] = lt.first_face(_held, _has) or ""
        _case["faces"] = [face for face in lt.FACES if lt.face_fits(face, _held, _has)]
    _write("looks.json", _LOOKS, "cases")


# ── what an entity can be ──────────────────────────────────────────────────


@pytest.mark.parametrize("case", _LOOKS["cases"], ids=[case["entity"]["entity_id"] for case in _LOOKS["cases"]])
def test_an_entity_has_the_looks_of_the_shared_cases(case: dict) -> None:
    entity, found = case["entity"], case.get("found", [])
    assert (lt.first_face(entity, found) or "") == case["first"]
    assert [face for face in lt.FACES if lt.face_fits(face, entity, found)] == case["faces"]


def test_every_look_is_in_a_case() -> None:
    of_a_thing = {
        face for face in lt.LOOK_FACES if not all(fit.get("none") for fit in lt.FACES[face]["fits"])
    }
    seen = {face for case in _LOOKS["cases"] for face in case["faces"]}
    assert of_a_thing <= seen, sorted(of_a_thing - seen)


def test_a_look_that_needs_a_list_a_unit_or_a_group() -> None:
    def climate(*modes: str) -> dict[str, Any]:
        return {"entity_id": "climate.a", "state": "off", "attributes": {"hvac_modes": list(modes)}}

    assert lt.face_fits("acribbons", climate("off", "cool"))
    assert not lt.face_fits("acribbons", climate("off", "heat"))
    assert lt.face_fits("radiator", climate("off", "heat"))
    # A thermostat that does not say what it can do has neither look.
    for held in ({"entity_id": "climate.a"}, climate(), {"entity_id": "climate.a", "attributes": {"hvac_modes": "cool"}}):
        assert not lt.face_fits("acribbons", held) and not lt.face_fits("radiator", held)

    def sensor(unit: Any, kind: str | None = None) -> dict[str, Any]:
        return {"entity_id": "sensor.a", "state": "40", "attributes": {"unit_of_measurement": unit, "device_class": kind}}

    assert lt.face_fits("hundreddots", sensor("%")) and lt.face_fits("hundreddots", sensor("%", "battery"))
    assert not lt.face_fits("hundreddots", sensor("V")) and not lt.face_fits("hundreddots", sensor(None))
    assert not lt.face_fits("hundreddots", sensor("g/m³", "humidity"))

    assert lt.face_fits("chandelier", {"entity_id": "light.a", "attributes": {"entity_id": ["light.b"]}})
    for members in ([], None, "light.b"):
        assert not lt.face_fits("chandelier", {"entity_id": "light.a", "attributes": {"entity_id": members}})


def test_a_door_is_no_desk_whatever_its_name() -> None:
    """Sit and Stand are one tap, so what says it opens the house never gets them."""
    def cover(kind: str | None, name: str = "Desk") -> dict[str, Any]:
        return {"entity_id": "cover.a", "state": "open", "attributes": {"friendly_name": name, "device_class": kind}}

    for face in ("standdesk", "deskside"):
        assert lt.face_fits(face, cover("damper")) and lt.face_fits(face, cover(None))
        assert not lt.face_fits(face, cover(None, "Garage")) and not lt.face_fits(face, cover("damper", "Air vent"))
        for kind in ("garage", "gate", "door", "window", "shade"):
            assert not lt.face_fits(face, cover(kind)), kind


# ── what fills a role ──────────────────────────────────────────────────────


def _case_id(case: dict) -> str:
    return f"{case['face']} {case.get('entity') or case.get('area') or 'home'}"


def test_the_home_of_the_cases_is_the_one_of_the_tests() -> None:
    assert _ROLES["areas"] == LOOK_AREAS and _ROLES["energy"] == LOOK_ENERGY
    assert _ROLES["entities"] == _entities(), "WA_UPDATE_FIXTURES=1 writes it"


@pytest.mark.parametrize("case", _ROLES["cases"], ids=map(_case_id, _ROLES["cases"]))
def test_a_look_finds_the_right_things(case: dict) -> None:
    if "entity" in case:
        row = HOME.by_id[case["entity"]]
        beside = HOME.places(row)["device"]
        assert lt.face_fits(case["face"], row, lt.found_roles(row, beside))
    else:
        assert case["face"] in lt.faces_without_entity()
    assert _found(case) == case["found"]


def test_every_role_of_a_look_is_found_somewhere() -> None:
    found: dict[str, set[str]] = defaultdict(set)
    for case in _ROLES["cases"]:
        found[case["face"]].update(case["found"], case.get("with", {}))
    missing = {
        (face, role) for face in lt.LOOK_FACES for role in _self_found(face) if role not in found[face]
    }
    assert missing == set()


def test_a_group_names_its_own_lamps() -> None:
    lamp = {"entity_id": "light.a", "attributes": {"entity_id": ["light.c", "switch.x", "light.b"]}}
    # In its own order, and only of the role's domains.
    assert lt.role_found("chandelier", "lights", {}, lamp) == ["light.c", "light.b"]
    beside = [{"entity_id": "light.a"}, {"entity_id": "light.d"}]
    assert lt.role_found("chandelier", "lights", {"device": beside}, {"entity_id": "light.a"}) == ["light.d"]
    assert lt.role_found("chandelier", "lights", {}) == []


def test_the_energy_settings_fill_their_roles() -> None:
    settings = {
        "energy_sources": [
            {"type": "grid", "stat_energy_from": "sensor.day", "stat_cost": "sensor.day_cost", "entity_energy_price": "sensor.price",
             # Older settings: the meters in a list of the row.
             "flow_from": [{"stat_energy_from": "sensor.night", "stat_cost": "sensor.night_cost", "entity_energy_price": "input_number.night"}]},
            {"type": "solar", "stat_energy_from": "sensor.sun", "stat_rate": "sensor.sun_now"},
            {"type": "battery", "stat_energy_from": "sensor.out", "power": [{"stat_rate": "sensor.battery_now"}]},
            {"type": "water", "stat_energy_from": "sensor.water", "stat_cost": "sensor.water_cost"},
            {"type": "gas", "stat_energy_from": "sensor.gas", "entity_energy_price": "sensor.gas_price"},
            {"type": "grid", "stat_energy_from": "energy:outside", "stat_cost": None},
            "broken",
        ],
        "device_consumption": [
            {"stat_consumption": "sensor.oven"},
            {"stat_consumption": "sensor.plug", "included_in_stat": "sensor.oven"},
            {"stat_consumption": "sensor.oven"},
        ],
    }
    for role, found in {
        "meter": ["sensor.day", "sensor.night"], "water": ["sensor.water"], "gas": ["sensor.gas"],
        "cost": ["sensor.day_cost", "sensor.night_cost", "sensor.water_cost"],
        # What the gas costs is no price of the grid's.
        "price": ["sensor.price", "input_number.night"],
        "lines": ["sensor.oven"], "solar": ["sensor.sun_now"], "battery": ["sensor.battery_now"], "grid": [],
    }.items():
        assert lt.energy_found(role, settings) == found, role

    def beside(meter: str) -> list[dict[str, Any]]:
        own = {"entity_id": meter, "attributes": {"device_class": "energy"}}
        now = {"entity_id": f"{meter}_now", "attributes": {"device_class": "power"}}
        return [own, {**now, "entity_id": f"{meter}_old", "hidden": True}, now]

    # No power sensor is named: the one of the meter's own device.
    assert lt.energy_found("grid", settings, beside) == ["sensor.day_now"]
    assert lt.energy_found("devices", settings, beside) == ["sensor.oven_now", "sensor.plug_now"]
    # A battery measured per direction may have a power sensor for each: one on
    # its device is no guess at the whole, only the one the settings name is.
    ways = {"type": "battery", "stat_energy_from_solar": "sensor.sun_in", "stat_energy_to_home": "sensor.home_out"}
    assert lt.energy_found("battery", {"energy_sources": [ways]}, beside) == []
    assert lt.energy_found("battery", {"energy_sources": [{**ways, "stat_rate": "sensor.net"}]}, beside) == ["sensor.net"]
    for odd in (None, {}, {"energy_sources": None, "device_consumption": "x"}):
        assert lt.energy_found("grid", odd) == []
    # A role of one takes the first, and a home without Energy goes on looking.
    one = [{"entity_id": "sensor.tariff", "attributes": {"friendly_name": "Electricity Price"}}]
    assert lt.role_found("yesno", "price", {"home": one}, energy=lambda role: lt.energy_found(role, settings)) == ["sensor.price"]
    assert lt.role_found("yesno", "price", {"home": one}, energy=lambda _role: []) == ["sensor.tariff"]
    assert lt.role_found("yesno", "price", {"home": one}) == ["sensor.tariff"]


# ── nothing a tap runs opens the house ─────────────────────────────────────

_ENTRY_CLASSES = {"garage", "gate", "door"}
_GUARDS = {"lock", "alarm_control_panel", "siren"}
# What a name says that opens the house, or wakes it.
_OPENS = re.compile(r"\b(unlock|garage|gate|disarm|siren|alarm|open)\b", re.IGNORECASE)
_RUN = {"scene", "script", "button", "input_button", "switch", "input_boolean", "automation"}

# The roles that take a lock, a garage door, a gate, an alarm or a siren, each
# looked at by hand: a tap there only shows, locks or closes, and opening takes
# a hold and a slide. A new one is added here only once that is so.
_LOOKED_AT = {
    # opens a sheet, or the thing's own controls with their slide
    ("room", "has"), ("camera", "lock"), ("camact", "lock"), ("car", "lock"), ("car", "more"), ("peephole", "lock"),
    ("walnutdash", "lock"), ("catflap", "flap"), ("catbasket", "flap"),
    # locks and closes
    ("alldoors", "locks"), ("still", "doors"), ("still", "locks"), ("routine", "locks"), ("routine", "garages"),
    ("housefront", "doors"), ("housefront", "locks"), ("vaultbars", "locks"), ("waxseal", "locks"), ("waxseal", "doors"),
    ("doorplan", "doors"), ("doorplan", "locks"), ("greeting", "garages"), ("greeting", "locks"),
    # says how it is
    ("allquiet", "doors"), ("head", "of"),
    # stops the siren
    ("underglass", "cancel"),
}


def _is_guard(domains: Any, classes: Any) -> bool:
    return bool(_GUARDS & set(domains)) or (
        "cover" in domains and (classes is None or not _ENTRY_CLASSES.isdisjoint(classes))
    )


def test_no_role_that_a_tap_runs_offers_what_guards_the_house() -> None:
    offers = {
        (face, role["role"])
        for face, spec in lt.FACES.items()
        for role in spec["with"]
        if _is_guard(role["domains"], role.get("classes"))
    }
    assert offers == _LOOKED_AT


def test_a_face_of_what_guards_the_house_asks_for_a_hold_and_a_slide() -> None:
    # A cover that never said what it is may be a shade, so a person can make it
    # one, but it never starts as one (``first``). A siren's switch is the
    # person's own choice too.
    may_be_a_shade = {
        "shade", "shadebuttons", "shadeslider", "shadestops", "curtain", "awning", "zipper", "sunpatch",
        "flowershutters", "moonshade", "standdesk", "deskside",
    }
    for face, spec in lt.FACES.items():
        guards = [fit for fit in spec["fits"] if _is_guard(fit.get("domains", ()), fit.get("classes"))]
        if not guards or face == "toggle":
            continue
        if face in may_be_a_shade:
            assert all(fit.get("noClass") and not fit.get("first") for fit in guards), face
            continue
        how = next((option for option in spec["set"] if option["key"] == "how"), None)
        assert how is None or how["default"] == "slide", face
        assert re.search(r"\b(says|and says) Hold\b", spec["tap"]), (face, spec["tap"])


@pytest.mark.parametrize("area", [None, *(area["id"] for area in LOOK_AREAS)])
def test_nothing_that_opens_the_house_is_found_where_a_tap_runs_it(area: str | None) -> None:
    """Over the whole table, old faces too, in a home that has a script to open
    the garage, a scene for the gate and a switch for the siren in its rooms."""
    wrong = {}
    for face, spec in lt.FACES.items():
        for role in spec["with"]:
            if (face, role["role"]) in _LOOKED_AT:
                continue
            for entity_id in HOME.fills(face, role["role"], HOME.tile_places(face, area=area)):
                row = HOME.by_id[entity_id]
                domain = lt.domain_of(entity_id)
                guards = domain in _GUARDS or domain == "cover" and row["device_class"] in _ENTRY_CLASSES
                opens = domain in _RUN and _OPENS.search(f"{row['name']} {entity_id.replace('_', ' ')}")
                if guards or opens:
                    wrong.setdefault(f"{face} {role['role']}", []).append(entity_id)
    assert wrong == {}


# ── which app draws them ───────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("version", "build", "platform", "kind", "live", "looks"),
    [
        ("3.3.0", "6", "ios", "iphone", True, False),
        ("3.3.0", "7", "ios", "iphone", True, True),
        ("3.3.0", "6", None, "watch", True, False),
        ("3.3.0", "7", None, "watch", True, True),
        ("3.3.0", "5", None, "watch", False, False),
        ("3.3.1", "1", None, "watch", True, True),
        ("3.2.2", "90", "ios", "iphone", False, False),
        ("3.3.0", None, "ios", "iphone", False, False),
        (None, None, "ios", "iphone", False, False),
        ("3.3.0", "6", "android", "iphone", True, False),
        ("3.3.0", "7", "android", "iphone", True, True),
        ("3.3.0", "100000006", "wearos", "watch", True, False),
        ("3.3.0", "100000007", "wearos", "watch", True, True),
    ],
)
def test_the_later_looks_need_a_newer_build(version, build, platform, kind, live, looks) -> None:
    assert lt.draws_live(version, build, platform, kind) is live
    assert lt.draws_looks(version, build, platform, kind) is looks


@pytest.mark.parametrize(
    ("version", "build", "platform", "kind", "subjects"),
    [
        ("3.3.0", "9", "ios", "iphone", False), ("3.3.0", "10", "ios", "iphone", True), ("3.3.0", "9", None, "watch", False),
        ("3.3.0", "10", None, "watch", True), ("3.3.1", "1", None, "watch", True), ("3.2.9", "90", "ios", "iphone", False),
        ("3.3.0", None, "ios", "iphone", False), (None, None, None, "watch", False), ("3.3.0", "7", "android", "iphone", False),
        ("3.3.0", "8", "android", "iphone", True), ("3.3.0", "100000007", "wearos", "watch", False),
        ("3.3.0", "100000008", "wearos", "watch", True),
    ],
)
def test_the_new_subjects_need_a_newer_build_still(version, build, platform, kind, subjects) -> None:
    assert lt.draws_subjects(version, build, platform, kind) is subjects
    # An app that draws them draws the later looks too.
    assert lt.draws_looks(version, build, platform, kind) or not subjects


@pytest.mark.parametrize(
    ("version", "build", "platform", "kind", "slides"),
    [
        ("3.3.0", "10", "ios", "iphone", False), ("3.3.0", "11", "ios", "iphone", True), ("3.3.0", "10", None, "watch", False),
        ("3.3.0", "11", None, "watch", True), ("3.3.1", "1", None, "watch", True), (None, None, None, "watch", False),
        ("3.3.0", "7", "android", "iphone", False), ("3.3.0", "8", "android", "iphone", True),
        ("3.3.0", "100000007", "wearos", "watch", False), ("3.3.0", "100000008", "wearos", "watch", True),
    ],
)
def test_a_tiles_own_slide_needs_a_newer_build_still(version, build, platform, kind, slides) -> None:
    assert lt.draws_slides(version, build, platform, kind) is slides


@pytest.mark.parametrize(
    ("version", "build", "platform", "kind", "reads"),
    [
        ("3.3.0", "11", "ios", "iphone", False), ("3.3.0", "12", "ios", "iphone", True), ("3.3.0", "11", None, "watch", False),
        ("3.3.0", "12", None, "watch", True), ("3.3.1", "1", None, "watch", True), (None, None, None, "watch", False),
        ("3.3.0", "8", "android", "iphone", False), ("3.3.0", "9", "android", "iphone", True),
        ("3.3.0", "100000008", "wearos", "watch", False), ("3.3.0", "100000009", "wearos", "watch", True),
    ],
)
def test_what_a_touch_does_needs_the_newest_build(version, build, platform, kind, reads) -> None:
    assert lt.reads_touch(version, build, platform, kind) is reads


def test_an_app_without_the_new_subjects_gets_none(monkeypatch) -> None:
    assert lt.SUBJECT_FACES <= lt.LOOK_FACES
    monkeypatch.setattr(lt, "SUBJECT_FACES", frozenset({"smokelamp", "brickfire"}))
    smoke = {"entity_id": "binary_sensor.a", "attributes": {"device_class": "smoke"}}
    assert (lt.first_face(smoke), lt.first_face(smoke, subjects=False)) == ("smokelamp", None)

    def tile(entity_id: str, face: str | None = None) -> dict[str, Any]:
        return {"entityId": entity_id, "tileControl": "live", **({"live": {"face": face}} if face else {})}

    assert lt.needs_subjects(tile("light.a", "brickfire")) and lt.needs_subjects({"items": [tile("light.a"), tile("light.b", "brickfire")]})
    for other in (tile("light.a"), tile("siren.a"), tile("light.a", "waxcandle"), {**tile("light.a"), "dress": "ink"}, {"items": None}, {}):
        assert not lt.needs_subjects(other), other


def test_what_only_a_newer_app_draws() -> None:
    def tile(entity_id: str, face: str | None = None, **more: Any) -> dict[str, Any]:
        return {"entityId": entity_id, "tileControl": "live", **({"live": {"face": face}} if face else {}), **more}

    for older in (
        tile("light.a"), tile("light.a", "lamp"), tile("sensor.a"), tile("binary_sensor.a"), tile("light.a", "a newer one"),
        {"entityId": "light.a", "live": {"face": "brickfire"}}, tile("light.a", dress="none"), tile("light.a", dress=None),
        {"items": [tile("light.a"), "broken"]}, {"items": None}, {},
    ):
        assert lt.needs_looks(older) is False, older
    for newer in (
        tile("light.a", "brickfire"), tile("siren.a"), tile("light.a", dress="neon"), {"entityId": "light.a", "dress": "paper"},
        {"items": [tile("light.a"), tile("light.b", "brickfire")]}, {"items": [], "dress": "paper"},
    ):
        assert lt.needs_looks(newer) is True, newer


def test_an_older_app_gets_no_first_face_it_cannot_draw() -> None:
    smoke = {"entity_id": "binary_sensor.a", "attributes": {"device_class": "smoke"}}
    assert (lt.first_face(smoke), lt.first_face(smoke, looks=False)) == ("smokelamp", None)
    assert lt.first_face({"entity_id": "light.a"}, looks=False) == "light"


def test_the_looks_are_the_boards_of_the_round() -> None:
    boards = {lt.FACES[face]["board"] for face in lt.LOOK_FACES}
    assert boards == {*range(41, 61)} and len(lt.LOOK_FACES) == 241


def test_every_feel_and_season_reads() -> None:
    for face, spec in lt.FACES.items():
        if face in lt.LOOK_FACES or "feel" in spec:
            assert spec["feel"] in {"clear", "real", "fun", "scenic", "numbers"}, face
        if "season" in spec:
            first_month, first_day, last_month, last_day = spec["season"]
            assert all(1 <= month <= 12 for month in (first_month, last_month)), face
            assert all(1 <= day <= 31 for day in (first_day, last_day)), face


# ── a style ────────────────────────────────────────────────────────────────

PAGE = "AAAAAAAA-0000-4000-8000-000000000001"
TILE = "BBBBBBBB-0000-4000-8000-000000000001"


def _page(page: Any = None, tile: Any = None) -> dict[str, Any]:
    held: dict[str, Any] = {"id": PAGE, "name": "Home", "items": [
        {"id": TILE, "entityId": "light.a", "gridCol": 0, "gridRow": 0, "colSpan": 6, "rowSpan": 4}]}
    if page is not None:
        held["dress"] = page
    if tile is not None:
        held["items"][0]["dress"] = tile
    return held


def _document(page: dict[str, Any]) -> dict[str, Any]:
    return {"schemaVersion": 1, "pages": [page]}


@pytest.mark.parametrize("dress", ["paper", "none", "bigtype", "from_a-newer2", "a" * 24])
def test_a_style_is_taken_known_or_not(mod, dress) -> None:  # noqa: F811
    for page in (_page(dress), _page(None, dress)):
        before = copy.deepcopy(page)
        mod.validate_document("pages", _document(page), check_items=True)
        assert page == before


@pytest.mark.parametrize("dress", ["", "Paper", "two words", "a" * 25, "paper\n", "2paper", "päper", 4, True, ["paper"], {}])
def test_a_style_out_of_shape_is_refused(mod, dress) -> None:  # noqa: F811
    for page, where in ((_page(dress), r'pages\[0\] \(id ".*"\)'), (_page(None, dress), r"items\[0\]")):
        with pytest.raises(mod.WatchConfigValidationError, match=where + r"\.dress must be the name of a style"):
            mod.validate_document("pages", _document(page), check_items=True)
        # A device save skips it, as for every other key.
        mod.validate_document("pages", _document(page))


def test_every_style_of_the_table_is_a_name_a_save_takes(mod) -> None:  # noqa: F811
    table = json.loads((_ROOT / "frontend" / "src" / "watch-pages" / "dresses.json").read_text(encoding="utf-8"))
    ids = [dress["id"] for dress in table["dresses"]]
    assert len(ids) == len(set(ids)) == 14
    for dress in ids:
        mod.validate_document("pages", _document(_page(dress, dress)), check_items=True)


def test_no_style_is_no_key_and_null_is_none(mod) -> None:  # noqa: F811
    page = {**_page(), "dress": None}
    page["items"][0]["dress"] = None
    mod.validate_document("pages", _document(page), check_items=True)
    assert not lt.needs_looks(page)


def _library(page: dict[str, Any], kind: str = "iphone") -> dict[str, Any]:
    return {
        "pages": {PAGE: page}, "page_info": {PAGE: {"device_kind": kind, "page_id": PAGE}}, "status_pages": {}, "menus": {},
        "picks": {"w1": {"pages": [{"id": PAGE}]}},
    }


def _worn(page: dict[str, Any]) -> tuple[Any, Any]:
    return page.get("dress"), page["items"][0].get("dress")


def test_a_copy_keeps_the_style() -> None:
    lib = _library(_page("paper", "neon"))
    assert _worn(library._with_new_tile_ids(lib["pages"][PAGE])) == ("paper", "neon")
    for kind in ("watch", "iphone"):
        made = library.copy_page(lib, PAGE, kind, "AAAAAAAA-0000-4000-8000-000000000009", "Copy")
        assert _worn(made.library["pages"][made.id]) == ("paper", "neon")
    made = library.copy_to_kind(lib, PAGE, "watch")
    assert _worn(made.library["pages"][made.id]) == ("paper", "neon")
    # What leaves the home loses only its passwords.
    assert lt.without_secrets(lib["pages"][PAGE]) == lib["pages"][PAGE]


def test_a_style_goes_to_the_device_and_comes_back() -> None:
    page = {**_page("paper", "neon"), "styles": {"page": {"color": "#5b8def"}}}
    drawn = styles.resolve_page(page)
    assert _worn(drawn) == ("paper", "neon") and "styles" not in drawn
    kept = styles.keep_styles(page, {**drawn, "dress": "ink"})
    assert _worn(kept) == ("ink", "neon") and kept["styles"] == page["styles"]


def test_an_edit_puts_a_style_on_and_takes_it_off() -> None:
    def edited(held: dict[str, Any], **parts: Any) -> dict[str, Any]:
        return page_edit.apply_edit(held, page_edit.read_edit(parts)).page

    on = edited(_page(), page={"set": {"dress": "paper"}, "was": {}}, tiles=[{"id": TILE, "set": {"dress": "none"}, "was": {}}])
    assert _worn(on) == ("paper", "none")
    off = edited(on, page={"set": {"dress": None}, "was": {"dress": "paper"}}, tiles=[{"id": TILE, "set": {"dress": None}, "was": {"dress": "none"}}])
    assert "dress" not in off and "dress" not in off["items"][0]
    made = page_edit.read_new_page({**_page("paper"), "items": []}, PAGE, "Home")
    assert made["dress"] == "paper"
    with pytest.raises(page_edit.EditError, match="dress is not text"):
        page_edit.read_edit({"page": {"set": {"dress": 4}}})


def test_a_page_without_a_style_is_never_given_one() -> None:
    lib = _library(_page())
    made = library.copy_to_kind(lib, PAGE, "watch")
    assert "dress" not in json.dumps(made.library) and "dress" not in json.dumps(styles.resolve_page(_page()))


# ── what the words of the table cannot say ─────────────────────────────────

_AREAS = [{"id": "hall", "name": "Hall"}, {"id": "utility", "name": "Utility"}]


def _of(*things: tuple[dict[str, Any], dict[str, Any]], energy: Any = None) -> Any:
    return lh.Home([row for row, _ in things], {row["id"]: state for row, state in things}, _AREAS, [], energy)


def _fills(home: Any, face: str, role: str, entity: str | None = None, **picked: Any) -> list[str]:
    own = home.by_id[entity] if entity else None
    return home.fills(face, role, home.places(own) if own else home.tile_places(face, picked), own)


@pytest.mark.parametrize("face", ["lock", "bolt", "letin", "streetdoor", "keypins", "doorhanger"])
def test_a_door_sensor_is_this_doors_by_its_name(face: str) -> None:
    home = _of(
        thing("lock.front", "Front Door Lock", "hall", "locked"), thing("lock.plain", "Lock", "hall", "locked"),
        thing("binary_sensor.back", "Back Door", "hall", "on", device_class="door"),
        thing("binary_sensor.front", "Front Door Contact", "hall", "off", device_class="door"),
    )
    assert _fills(home, face, "door", "lock.front") == ["binary_sensor.front"]
    assert _fills(home, face, "door", "lock.plain") == []
    # The only other door of the room says nothing of this one.
    home = _of(
        thing("lock.front", "Front Door Lock", "hall", "locked"),
        thing("binary_sensor.back", "Back Door", "hall", "on", device_class="door"),
    )
    assert _fills(home, face, "door", "lock.front") == []


@pytest.mark.parametrize("face", ["housefront", "vaultbars", "waxseal", "doorplan"])
def test_every_lock_of_the_house_and_no_more(face: str) -> None:
    home = _of(
        thing("lock.front", "Front Door", "hall", "locked"), thing("lock.car", "Family Car", None, "unlocked"),
        thing("lock.cat", "Cat Door", "utility", "unlocked"), thing("lock.pet_flap", "Pet Flap", "utility", "unlocked"),
        thing("cover.side", "Side Garage", "utility", "closed", device_class="garage"),
        thing("cover.lost", "Garage", None, "open", device_class="garage"),
    )
    found = {one for role in _self_found(face) for one in _fills(home, face, role)}
    assert "lock.front" in found
    assert not found & {"lock.car", "lock.cat", "lock.pet_flap", "cover.lost"}


def test_a_flap_is_the_one_of_the_pets_own_device() -> None:
    roles = {role["role"]: role for role in lt.FACES["catflap"]["with"]}
    flap = next(name for name, role in roles.items() if "device" in role["find"] and not role["needed"])
    pet = next(name for name, role in roles.items() if role["needed"])
    assert (pet, flap) == ("pet", "flap")
    home = _of(
        thing("device_tracker.zoe", "Cat Zoe", None, "home", device_id="b", device_name="Cat Flap B"),
        thing("device_tracker.abe", "Cat Abe", None, "home", device_id="a", device_name="Cat Flap A"),
        thing("select.a", "Cat Flap A Mode", "hall", "open", device_id="a", device_name="Cat Flap A"),
        thing("select.b", "Cat Flap B Mode", "hall", "open", device_id="b", device_name="Cat Flap B"),
    )
    assert _fills(home, "catflap", "flap", pet="device_tracker.zoe") == ["select.b"]
    assert _fills(home, "catflap", "flap", pet="device_tracker.abe") == ["select.a"]


@pytest.mark.parametrize("face", ["glowjar", "nightcandle"])
def test_the_battery_of_the_house_and_not_what_it_gives_the_house(face: str) -> None:
    box = {"device_id": "d_box", "device_name": "Powerwall"}

    def meter(entity: str, name: str) -> tuple[dict[str, Any], dict[str, Any]]:
        return thing(entity, name, None, "300", {"unit_of_measurement": "W"}, device_class="power", **box)

    level = thing("sensor.level", "Charge", None, "80", {"unit_of_measurement": "%"}, device_class="battery", **box)
    home = _of(level, meter("sensor.home_battery_power", "Home Battery Power"), meter("sensor.home_power", "Home Power"),
               meter("sensor.solar_battery_power", "Solar to Battery Power"))
    assert _fills(home, face, "battery", "sensor.level") == ["sensor.home_battery_power"]
    assert _fills(_of(level, meter("sensor.home_power", "Home Power")), face, "battery", "sensor.level") == []
