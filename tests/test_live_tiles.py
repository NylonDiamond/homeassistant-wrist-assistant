"""Live tiles on the server (app repo docs/live_tiles_plan_2026-12.md): the
table in step with the panel's, the cases both sides read, the checks of a
save, copies, the other kind of device, the pages a tile opens, and new tiles.
"""

from __future__ import annotations

import ast
import copy
import importlib
import json
import sys
import types
from pathlib import Path
from typing import Any

import pytest

from test_watch_config_store import mod  # noqa: F401 (a fixture)

_ROOT = Path(__file__).resolve().parents[1]
_DIR = _ROOT / "custom_components" / "wrist_assistant"
_PANEL = _ROOT / "frontend" / "src" / "watch-pages"
_PKG = "wa_live_tiles_under_test"

_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
lt = importlib.import_module(f"{_PKG}.live_tiles")
library = importlib.import_module(f"{_PKG}.library")
links = importlib.import_module(f"{_PKG}.page_links")
nt = importlib.import_module(f"{_PKG}.new_tile")

HOME = "AAAAAAAA-0000-4000-8000-000000000001"
GARDEN = "AAAAAAAA-0000-4000-8000-000000000002"
OTHER = "AAAAAAAA-0000-4000-8000-000000000003"
OWN = "live.C3A0E000-0000-4000-8000-000000000009"
ROOM = {"face": "room", "set": {"area": "kitchen", "opens": "page", "page": GARDEN}}


def _tile(tile_id: str, entity_id: str, **more) -> dict:
    return {
        "id": tile_id, "entityId": entity_id,
        "gridCol": 0, "gridRow": 0, "colSpan": 6, "rowSpan": 4, **more,
    }


def _live(tile_id: str, entity_id: str, live: dict | None = None, **more) -> dict:
    return _tile(tile_id, entity_id, tileControl="live", **({"live": live} if live else {}), **more)


# ── the table ──────────────────────────────────────────────────────────────


def test_the_table_is_the_panels_byte_for_byte() -> None:
    assert (_DIR / "live_tiles.json").read_bytes() == (_PANEL / "live-tiles.json").read_bytes(), (
        "copy frontend/src/watch-pages/live-tiles.json over live_tiles.json"
    )


def test_the_table_has_every_look_and_page() -> None:
    assert (len(lt.FACES), len(lt.PAGES)) == (332, 48)
    # What a rule may say. A new word here needs a line in _fit_holds, in _score
    # and _shows, and in the panel and the apps.
    fits = {key for face in lt.FACES.values() for fit in face["fits"] for key in fit}
    assert fits == {
        "none", "domains", "classes", "noClass", "features", "numeric", "words", "roles", "modes", "has", "first",
        "lists", "units", "group", "attributes",
    }
    roles = {key for face in lt.FACES.values() for role in face["with"] for key in role}
    assert roles - {"role", "label", "what", "many", "needed", "find"} == {"domains", "classes", "words", "named", "not", "own", "all", "apart"}


def test_the_page_keys_know_the_key_the_value_and_the_switch() -> None:
    keys = json.loads((_DIR / "page_keys.json").read_text())
    assert "live" in keys["enums"]["TileControl"]
    assert keys["types"]["tile"]["keys"]["live"] == {"type": "json", "required": False}
    assert keys["types"]["page"]["keys"]["slideRightAway"]["writeWhen"] == {
        "key": "slideRightAway", "not": False,
    }
    assert "live" in keys["notes"]["virtualKinds"]


def test_the_capability_is_said() -> None:
    assert 'LIVE_TILES_CAPABILITY = "live_tiles"' in (_DIR / "const.py").read_text()
    assert "register_capability(LIVE_TILES_CAPABILITY)" in (_DIR / "__init__.py").read_text()


_CASES = json.loads(
    (_ROOT / "frontend" / "test" / "fixtures-pages" / "live" / "faces.json").read_text()
)["cases"]


@pytest.mark.parametrize("case", _CASES, ids=[c["entity"]["entity_id"] for c in _CASES])
def test_an_entity_has_the_panels_faces(case: dict) -> None:
    entity, found = case["entity"], case.get("found", [])
    first = lt.first_face(entity, found)
    assert (first or "") == case["first"]
    fits = [face for face in lt.FACES if lt.face_fits(face, entity, found)]
    assert sorted(fits) == sorted(case["faces"])


@pytest.mark.parametrize(
    ("asks", "face"),
    [
        ({"looks": True, "subjects": True}, "toggle"),
        ({"looks": False, "subjects": False}, None),
    ],
)
def test_a_new_tile_starts_as_one_its_app_draws(asks: dict, face: str | None) -> None:
    siren = {"entity_id": "siren.house", "state": "off", "attributes": {}}
    start, plain = lt.start_as(siren, (), **asks)
    assert start == face or (start is not None and asks["looks"] is False)
    assert plain.get("control") is None
    for kind in ("scene", "script", "button"):
        assert lt.start_as({"entity_id": f"{kind}.a", "state": "off", "attributes": {}}, (), **asks) == (None, lt.PLAIN_START)
    start, plain = lt.start_as({"entity_id": "media_player.a", "state": "off", "attributes": {}}, (), **asks)
    assert start is None and plain["control"] == "player"


@pytest.mark.parametrize("slide", [None, {}, {"on": True}, {"on": False, "up": "color", "side": "none"}, {"on": True, "up": None, "later": "word"},
    {"on": True, "up": "device", "upOn": {"entityId": "light.b", "sets": "warmth", "name": "Lamp"}, "side": "none", "sideOn": None}])
def test_a_tiles_slide_is_kept(mod, slide: Any) -> None:  # noqa: F811
    mod._check_items({"items": [{**_tile("1", "light.a"), "slide": slide}]}, "pages[0]")


@pytest.mark.parametrize("slide", ["on", [], True, {"on": 1}, {"on": "yes"}, {"up": 3}, {"side": "x" * 41}, {str(n): "x" for n in range(9)}, {"upOn": "light.b"},
    {"sideOn": {"entityId": 3}}, {"upOn": {"name": "x" * 256}}])
def test_a_slide_no_app_reads_is_refused(mod, slide: Any) -> None:  # noqa: F811
    with pytest.raises(mod.WatchConfigValidationError, match="slide"):
        mod._check_items({"items": [{**_tile("1", "light.a"), "slide": slide}]}, "pages[0]")


@pytest.mark.parametrize("key", ["tapDoes", "holdDoes"])
@pytest.mark.parametrize("does", [None, {}, {"do": "quickMenu"}, {"do": "device", "entityId": "lock.a", "mode": "lock", "name": None}, {"do": "later"}])
def test_what_a_touch_does_is_kept(mod, key: str, does: Any) -> None:  # noqa: F811
    mod._check_items({"items": [{**_tile("1", "light.a"), key: does}]}, "pages[0]")
    mod._check_items({"items": [_tile("1", "light.a")], "styles": {"kinds": {"light": {key: does}}}}, "pages[0]")


@pytest.mark.parametrize("key", ["tapDoes", "holdDoes"])
@pytest.mark.parametrize("does", ["toggle", [], True, {"do": 1}, {"do": ["toggle"]}, {"name": "x" * 256}, {str(n): "x" for n in range(9)}])
def test_a_touch_no_app_reads_is_refused(mod, key: str, does: Any) -> None:  # noqa: F811
    for page in ({"items": [{**_tile("1", "light.a"), key: does}]}, {"items": [_tile("1", "light.a")], "styles": {"kinds": {"light": {key: does}}}}):
        with pytest.raises(mod.WatchConfigValidationError, match=key):
            mod._check_items(page, "pages[0]")


_MADE = json.loads(
    (_ROOT / "frontend" / "test" / "fixtures-pages" / "live" / "new-tiles.json").read_text()
)["cases"]


@pytest.mark.parametrize("case", _MADE, ids=[f"{c.get('entity', {}).get('entity_id') or c['face']['face']} {c['device']}" for c in _MADE])
def test_a_new_live_tile_is_the_panels(case: dict) -> None:
    if "face" in case:
        ask = case["face"]
        tile = nt.new_face_tile(
            ask["face"], "t", "C3A0E000-0000-4000-8000-000000000001", case["device"], ask.get("area"), ask.get("with"), ask.get("name")
        )
    else:
        entity = case["entity"]
        plain = nt.new_entity_tile(entity["entity_id"], "t", {"themeOverride": nt.DEFAULT_THEME}, state=entity["state"], device_class=entity["attributes"].get("device_class"))
        # The roles its own device fills, as what fills them.
        beside = [{"entity_id": "sensor.meter", "state": "9", "attributes": {"device_class": "power"}}] if case.get("found") else []
        tile = nt.as_live_tile(plain, entity, case["device"], beside)
    assert {key: tile[key] for key in case["tile"]} == case["tile"]
    assert ("tileControl" in tile) == ("tileControl" in case["tile"])
    assert ("live" in tile) == ("live" in case["tile"])


def test_a_new_tile_starts_as_the_older_look_on_an_older_app() -> None:
    scale = {"entity_id": "sensor.scale", "state": "72", "attributes": {"device_class": "weight"}}
    plain = nt.new_entity_tile("sensor.scale", "t", {"themeOverride": nt.DEFAULT_THEME})
    assert nt.as_live_tile(plain, scale, "iphone")["live"] == {"face": "weight"}
    old = nt.as_live_tile(plain, scale, "iphone", subjects=False)
    assert "live" not in old
    assert [old["colSpan"], old["rowSpan"]] == lt.FACES["stepscale"]["size"]["iphone"]["first"]


def test_a_stored_face_goes_by_the_kind_alone() -> None:
    assert lt.tile_face(_live("1", "light.a")) == "light"
    assert lt.tile_face(_live("1", "cover.a", {"face": "lock"})) == "lock"
    # A face that is written stays, whatever its kind starts as.
    assert lt.tile_face(_live("1", "switch.a", {"face": "plug"})) == "plug"
    assert lt.tile_face(_live("1", "input_datetime.a")) is None
    assert set(lt.tile_faces(_live("1", "cover.a"))) == {"lock", "garagedoor", "shade", "curtain", "awning"}
    assert set(lt.tile_faces(_live("1", "input_datetime.a"))) == {"wakeup", "daysuntil"}
    assert lt.tile_face(_live("1", OWN, {"face": "room"})) == "room"
    for tile in (
        _tile("1", "light.a"),
        _live("1", "text.a"),
        _live("1", "light.a", {"face": "room"}),
        _live("1", OWN, {"face": "from a newer app"}),
        _live("1", OWN),
    ):
        assert lt.tile_face(tile) is None


def test_the_roles_a_device_fills() -> None:
    power = {"entity_id": "sensor.coffee_power", "state": "4", "attributes": {"device_class": "power"}}
    assert lt.found_roles({"entity_id": "switch.coffee"}, [power]) == {"power"}
    assert lt.found_roles({"entity_id": "switch.coffee"}, []) == set()
    assert lt.found_roles({"entity_id": "light.coffee"}, [power]) == set()


def test_a_meter_somebody_hid_fills_nothing() -> None:
    power = {"entity_id": "sensor.coffee_power", "state": "4", "attributes": {"device_class": "power"}}
    for says, found in (
        ({"hidden": True}, set()), ({"disabled": True}, set()), ({"entity_category": "config"}, set()),
        ({"entity_category": "diagnostic"}, {"power"}), ({"hidden": False, "entity_category": None}, {"power"}),
    ):
        assert lt.found_roles({"entity_id": "switch.coffee"}, [{**power, **says}]) == found, says


def test_a_fridge_takes_its_own_temperature_before_the_freezers() -> None:
    def thing(entity_id: str, name: str, kind: str) -> dict[str, Any]:
        return {"id": entity_id, "name": name, "attributes": {"device_class": kind}}

    door = thing("binary_sensor.garage_fridge_door", "Garage Fridge Door", "door")
    cold = [
        thing("sensor.garage_fridge_freezer_temperature", "Garage Fridge Freezer Temperature", "temperature"),
        thing("sensor.garage_fridge_temperature", "Garage Fridge Temperature", "temperature"),
    ]
    assert lt.role_found("appliance", "temperature", {"device": cold}, door) == ["sensor.garage_fridge_temperature"]
    assert lt.role_found("appliance", "temperature", {"device": cold[:1]}, door) == ["sensor.garage_fridge_freezer_temperature"]


def test_a_pool_never_takes_the_heater_or_the_pump_of_the_hot_tub() -> None:
    def thing(entity_id: str, name: str) -> dict[str, Any]:
        return {"id": entity_id, "name": name, "attributes": {}}

    pool, tub = thing("sensor.pool_water", "Pool Water"), thing("climate.hot_tub", "Hot Tub")
    pumps = [thing("switch.hot_tub_pump", "Hot Tub Pump"), thing("switch.pool_pump", "Pool Pump")]
    assert lt.role_found("pool", "heater", {"home": [tub]}, pool) == []
    assert lt.role_found("pool", "pump", {"area": pumps}, pool) == ["switch.pool_pump"]
    assert lt.role_found("pool", "pump", {"area": pumps}, tub) == ["switch.hot_tub_pump"]
    # One that says neither may be either's, and a tile with no entity takes any.
    assert lt.role_found("pool", "pump", {"area": [thing("switch.pump", "Pump")]}, pool) == ["switch.pump"]
    assert lt.role_found("pool", "heater", {"home": [tub]}) == ["climate.hot_tub"]


def test_only_a_role_with_all_takes_what_is_for_setup_or_diagnostics() -> None:
    def battery(name: str, **says) -> dict:
        return {"entity_id": f"sensor.{name}", "state": "9", "attributes": {"device_class": "battery"}, **says}

    home = [battery("a", entity_category="diagnostic"), battery("b", entity_category="config"), battery("c"), battery("d", hidden=True)]
    assert lt.role_found("batteries", "batteries", {"home": home}) == ["sensor.a", "sensor.b", "sensor.c"]
    update = {"entity_id": "update.plug", "state": "on", "attributes": {}, "entity_category": "config"}
    assert lt.role_found("updates", "updates", {"home": [update]}) == ["update.plug"]
    # Any other role: a diagnostic one on its own device, none of the house.
    warm = {"entity_id": "sensor.outdoor_temperature", "state": "9", "attributes": {"device_class": "temperature"}}
    for says, found in (({}, 1), ({"entity_category": "diagnostic"}, 0), ({"entity_category": "config"}, 0)):
        assert len(lt.role_found("climate", "outside", {"home": [{**warm, **says}]})) == found
    phone = battery("phone_battery", entity_category="diagnostic")
    assert lt.role_found("person", "battery", {"device": [phone]}) == ["sensor.phone_battery"]


def test_a_role_finds_only_its_own_domains() -> None:
    def of(*ids: str) -> list[dict]:
        return [{"entity_id": one, "state": "off", "attributes": {}} for one in ids]

    # Four keys start with scenes and scripts; a person can pick a light too.
    keys = lt.role_found("fourkeys", "keys", {"area": of("light.a", "switch.b"), "home": of("scene.c", "script.d", "light.e")})
    assert sorted(keys) == ["scene.c", "script.d"]


def test_a_vacuums_filter_is_not_its_time_left() -> None:
    def left(name: str) -> dict:
        return {"entity_id": f"sensor.{name}", "state": "9", "attributes": {"device_class": "duration"}}

    beside = [left("x_filter_time_left"), left("x_sensor_time_left"), left("x_time_left")]
    assert lt.role_found("vacuum", "minutes", {"device": beside}) == ["sensor.x_time_left"]
    assert lt.role_found("vacuum", "minutes", {"device": beside[:2]}) == []


def test_a_cars_doors_and_cabin_are_not_its_charging() -> None:
    def of(*ids: str) -> list[dict]:
        return [{"entity_id": one, "state": "on", "attributes": {}} for one in ids]

    def found(role: str, *ids: str) -> list[str]:
        return lt.role_found("car", role, {"device": of(*ids)})

    assert found("lock", "lock.a_charge_cable_lock", "lock.a_lock") == ["lock.a_lock"]
    assert found("lock", "lock.a_charge_cable_lock") == []
    switches = ("switch.a_charge", "switch.a_heating", "switch.a_seat_heating")
    assert found("climate", *switches, "climate.car") == ["climate.car"]
    assert found("climate", *switches) == ["switch.a_heating"]
    assert found("climate", "switch.a_charge", "switch.a_block_heater", "switch.a_defrost") == []
    assert found("climate", "switch.a_defrost", "switch.e_golf_climatisation") == ["switch.e_golf_climatisation"]
    assert found("lock", "lock.a_tailgate", "lock.a_glove_box", "lock.a_sentry_mode") == []


def test_outside_is_not_the_inside_of_a_car() -> None:
    def warm(entity_id: str) -> dict:
        return {"entity_id": entity_id, "state": "9", "attributes": {"device_class": "temperature"}}

    inside = [warm("sensor.car_inside_temperature"), warm("sensor.car_outside_temperature"), warm("sensor.kitchen_temperature")]
    assert lt.role_found("climate", "outside", {"home": inside}) == []
    assert lt.role_found("climate", "outside", {"home": [*inside, {"entity_id": "weather.home", "state": "sunny", "attributes": {}}]}) == ["weather.home"]


# ── a save ─────────────────────────────────────────────────────────────────


def _document(live) -> dict:
    return {"schemaVersion": 1, "pages": [{"id": HOME, "name": "Home", "items": [_live("1", "light.a", None) | {"live": live}]}]}


@pytest.mark.parametrize(
    "live",
    [
        None,
        {},
        {"face": "climate", "with": {"humidity": "sensor.x", "lights": ["light.a"]}, "set": {"big": "now"}},
        {"face": "from a newer app", "with": {"new": None}, "set": {"a": 1.5, "b": True, "c": ["d"]}},
        {"more": {"a": ["b"]}},
        {"with": {"lights": [f"light.l{n}" for n in range(500)]}},
        # A date, words a person typed and marks.
        {"face": "daysuntil", "set": {"date": "2027-02-01", "name": "Our trip", "yearly": True}},
        {"face": "guestwifi", "set": {"network": "n" * 32, "password": "\u00fc" * 63}},
        {"face": "lightlevels", "set": {"levels": ["Off=0", "Low=15", "Half=50", "Bright=80", "Full=100"]}},
        {"face": "number", "set": {"marks": [f"{'A long name for a mark ' * 4}{n}={n}" for n in range(4)]}},
        {"set": {"name": "x" * 500}},
    ],
)
def test_a_live_object_in_shape_is_taken(mod, live) -> None:  # noqa: F811
    mod.validate_document("pages", _document(live), check_items=True)


@pytest.mark.parametrize(
    ("live", "words"),
    [
        ("climate", "live must be an object"),
        ({"face": 4}, "live.face must be a string"),
        ({"with": ["light.a"]}, "live.with must be an object"),
        ({"with": {"lights": 4}}, "live.with.lights must be"),
        ({"with": {"lights": ["light.a", 4]}}, "live.with.lights must be"),
        ({"set": {"a": {"b": 1}}}, "live.set.a must be"),
        ({"with": {"lights": ["light.a"] * 501}}, "limited to 500"),
        ({"more": {"a": {"b": {"c": 1}}}}, "too deep"),
        ({"set": {"a": "x" * (32 * 1024)}}, "limited to 32768"),
        ({"set": {"password": "x" * 501}}, "live.set.password has a text of 501 characters; it is limited to 500"),
        ({"set": {"marks": ["a=1", "x" * 501]}}, "limited to 500"),
    ],
)
def test_a_live_object_out_of_shape_is_refused(mod, live, words) -> None:  # noqa: F811
    with pytest.raises(mod.WatchConfigValidationError, match=words):
        mod.validate_document("pages", _document(live), check_items=True)
    # A device save skips the tiles, as for a design.
    mod.validate_document("pages", _document(live))


# ── what stays in the home ─────────────────────────────────────────────────


WIFI = {"face": "guestwifi", "set": {"network": "Welcome", "password": "come on in"}}


def test_a_tile_that_leaves_the_home_has_no_password() -> None:
    tile = _live("1", OWN, copy.deepcopy(WIFI), more=1)
    assert lt.strip_secrets(tile) == {**tile, "live": {"face": "guestwifi", "set": {"network": "Welcome"}}}
    assert list(lt.strip_secrets(tile)) == list(tile) and tile["live"] == WIFI
    # Nothing empty stays, and another face's leftover goes too.
    alone = lt.strip_secrets(_live("1", OWN, {"face": "guestwifi", "set": {"password": "x"}}))
    assert alone["live"] == {"face": "guestwifi"}
    for left in ({"set": {"password": "x"}}, {"face": "from a newer app", "set": {"password": "x"}}):
        assert "password" not in str(lt.strip_secrets(_live("1", "light.a", left)))
    assert "live" not in lt.strip_secrets(_live("1", "light.a", {"set": {"password": "x"}}))
    # The entity the password is read from is a name, not the password.
    role = {"face": "guestwifi", "with": {"password": "input_text.wifi"}}
    assert lt.strip_secrets(_live("1", OWN, role))["live"] == role
    for odd in ({}, _tile("1", "light.a"), {"live": None}, {"live": "x"}, {"live": {"set": None}}, {"live": {"set": ["password"]}}):
        assert lt.strip_secrets(odd) == odd


def test_a_page_that_leaves_the_home_has_none_either() -> None:
    page = {"id": HOME, "name": "Home", "items": [_live("1", OWN, copy.deepcopy(WIFI)), _tile("2", "light.a")]}
    for held in (page, {"pages": [page]}, {"page": page, "entities": {}}):
        before = copy.deepcopy(held)
        assert "come on in" not in json.dumps(lt.without_secrets(held)) and held == before
    assert lt.without_secrets({"pages": [page]})["pages"][0]["items"][1] == page["items"][1]


def test_a_copy_between_devices_of_one_home_keeps_it() -> None:
    lib = _library((HOME, "iphone", [_live("1", OWN, copy.deepcopy(WIFI), colSpan=6, rowSpan=6)]))
    made = library.copy_to_kind(lib, HOME, "watch")
    [tile] = made.library["pages"][made.id if hasattr(made, "id") else made[2]]["items"]
    assert tile["live"] == WIFI


def test_who_of_the_family_book_it_is_stays_in_the_home(monkeypatch) -> None:
    kid = {"key": "kid", "label": "Who", "kind": "book", "default": None}
    monkeypatch.setitem(lt.FACES, "count", {**lt.FACES["count"], "set": [*lt.FACES["count"]["set"], kid]})

    def left(live):
        return lt.strip_secrets(_live("1", OWN, live)).get("live")

    assert left({"face": "count", "set": {"kid": "emma2345", "name": "Cups"}}) == {"face": "count", "set": {"name": "Cups"}}
    assert left({"face": "later", "set": {"who": "ann23456"}}) == {"face": "later"} and left({"set": {"baby": "mia23456"}}) is None
    # The help cord's "Who it calls" is words of its own.
    assert left({"face": "helpcord", "set": {"who": "Grandma"}}) == {"face": "helpcord", "set": {"who": "Grandma"}}
    # A new tile leaves everybody out, and keeps an id as it is.
    made = [lt.live_fields("count", {"id": OWN}, options={"kid": one})["live"].get("set") for one in (None, "emma2345")]
    assert made == [None, {"kid": "emma2345"}]


def test_the_folder_of_its_pictures_stays_in_the_home() -> None:
    folder = "media-source://media_source/local/family"

    def left(live):
        return lt.strip_secrets(_live("1", OWN, live)).get("live")

    assert left({"face": "photoframe", "set": {"folder": folder, "frame": "black"}}) == {"face": "photoframe", "set": {"frame": "black"}}
    # Also after another look was picked, and of a face this version does not know.
    assert left({"face": "lamp", "set": {"folder": folder}}) == {"face": "lamp"} == left({"face": "lamp"})
    assert left({"face": "later", "set": {"folder": folder}}) == {"face": "later"}
    for face in lt.TABLE["faces"]:
        for option in face["set"]:
            assert (option["kind"] == "folder") == (option["key"] == "folder")


def test_every_book_option_names_a_list_of_the_book() -> None:
    for face in lt.TABLE["faces"]:
        for option in face["set"]:
            if option["kind"] == "book":
                assert option["key"] in lt._BOOK_KEYS and option["default"] is None


def test_every_secret_is_words_a_person_types() -> None:
    secret = {(face["id"], option["key"]) for face in lt.TABLE["faces"] for option in face["set"] if option.get("secret")}
    assert secret == {("guestwifi", "password")}
    for face in lt.TABLE["faces"]:
        for option in face["set"]:
            assert not option.get("secret") or option["kind"] == "text"
            # The save's own limit has room for the longest there may be.
            assert option["kind"] != "text" or 0 < option["max"] <= 200


# ── the library ────────────────────────────────────────────────────────────


def _library(*pages: tuple[str, str, list[dict]]) -> dict:
    """A library of one watch's pages: item id, device kind, tiles."""
    return {
        "pages": {
            item: {"id": item, "name": item[-1], "items": tiles} for item, _kind, tiles in pages
        },
        "page_info": {item: {"device_kind": kind} for item, kind, _tiles in pages},
        "status_pages": {}, "menus": {},
        "picks": {"w1": {"pages": [{"id": item} for item, kind, _t in pages if kind == "watch"]}},
    }


def test_a_copy_gets_an_id_of_its_own_and_follows_the_page() -> None:
    page = {"id": HOME, "items": [_live("1", OWN, {**ROOM, "set": {**ROOM["set"], "page": HOME.lower()}})]}
    out = library._with_new_tile_ids(page)
    tile = out["items"][0]
    assert tile["entityId"].startswith("live.") and tile["entityId"] != OWN
    renamed = library.rename_refs("pages", {"pages": [out]}, {HOME: OTHER})["pages"][0]
    assert renamed["items"][0]["live"]["set"]["page"] == OTHER
    assert page["items"][0]["live"]["set"]["page"] == HOME.lower()


def test_the_page_a_tile_opens_comes_along_and_is_named() -> None:
    document = {"pages": [
        {"id": HOME, "name": "Home", "items": [_live("1", OWN, ROOM)]},
        {"id": GARDEN, "name": "Garden", "items": []},
        {"id": OTHER, "name": "Other", "items": []},
    ]}
    assert links.link_reach(document, {}, [HOME])[0] == [HOME, GARDEN]
    assert library._tile_words(document["pages"][0], GARDEN) == ["Live tile tap on Home"]
    # A page picked for an option that is not in use is not opened.
    document["pages"][0]["items"][0]["live"] = {"face": "room", "set": {"area": "kitchen", "page": GARDEN}}
    assert links.link_reach(document, {}, [HOME])[0] == [HOME]


def test_a_page_that_goes_leaves_the_tile_with_its_own_sheet() -> None:
    lib = _library((HOME, "watch", [_live("1", OWN, copy.deepcopy(ROOM))]))
    library._drop_tiles(lib["pages"][HOME], ("page", "show_page"), GARDEN)
    assert lib["pages"][HOME]["items"][0]["live"] == {"face": "room", "set": {"area": "kitchen"}}
    # An earlier version of the page says the same.
    was = {"id": HOME, "items": [_live("1", OWN, copy.deepcopy(ROOM))]}
    out = library.without_lost_links(lib, HOME, was)
    assert out["items"][0]["live"] == {"face": "room", "set": {"area": "kitchen"}}
    assert was["items"][0]["live"] == ROOM


def test_the_other_kind_of_device_gets_the_size_the_face_needs() -> None:
    lib = _library((HOME, "iphone", [
        _live("1", "light.a", colSpan=4, rowSpan=6),
        _live("2", "camera.a", colSpan=6, rowSpan=2, gridRow=8),
        _live("3", OWN, copy.deepcopy(ROOM), colSpan=12, rowSpan=2, gridRow=12),
    ]))
    made = library.copy_to_kind(lib, HOME, "watch")
    tiles = made.library["pages"][made.id if hasattr(made, "id") else made[2]]["items"]
    assert [(t["colSpan"], t["rowSpan"]) for t in tiles] == [(6, 6), (6, 5), (12, 3)]
    assert tiles[2]["live"] == {"face": "room", "set": {"area": "kitchen"}}
    assert made.left_out == []


def test_a_live_tile_left_alone_in_its_row_takes_the_whole_width() -> None:
    lib = _library((HOME, "iphone", [
        _live("1", "weather.a", colSpan=6, rowSpan=4),
        _live("2", OWN, {"face": "map"}, gridCol=6, colSpan=6, rowSpan=4),
        _live("3", "light.a", gridRow=4, colSpan=6, rowSpan=4),
    ]))
    made = library.copy_to_kind(lib, HOME, "watch")
    tiles = made.library["pages"][made.id if hasattr(made, "id") else made[2]]["items"]
    # The map needs the width, so the weather has its row for itself. The light
    # had it before.
    assert [(t["gridCol"], t["colSpan"]) for t in tiles] == [(0, 12), (0, 12), (0, 6)]


# ── new tiles ──────────────────────────────────────────────────────────────


def _ids():
    count = iter(range(1, 100))
    return lambda: f"c3a0e000-0000-4000-8000-{next(count):012d}"


class _States:
    def __init__(self, states: dict[str, tuple[str, dict]]) -> None:
        self._all = {
            i: types.SimpleNamespace(entity_id=i, state=s, attributes=a) for i, (s, a) in states.items()
        }

    def get(self, entity_id: str):
        return self._all.get(entity_id)

    def async_all(self):
        return list(self._all.values())


@pytest.fixture
def hass(monkeypatch):
    entries = {
        "switch.coffee": types.SimpleNamespace(entity_id="switch.coffee", device_id="d1"),
        "sensor.coffee_power": types.SimpleNamespace(entity_id="sensor.coffee_power", device_id="d1"),
    }
    er = types.ModuleType("homeassistant.helpers.entity_registry")
    er.async_get = lambda _hass: types.SimpleNamespace(async_get=entries.get)
    er.async_entries_for_device = lambda _r, device: [e for e in entries.values() if e.device_id == device]
    ar = types.ModuleType("homeassistant.helpers.area_registry")
    areas = {"kitchen": types.SimpleNamespace(id="kitchen", name="Kitchen")}
    ar.async_get = lambda _hass: types.SimpleNamespace(async_get_area=areas.get)
    helpers = types.ModuleType("homeassistant.helpers")
    helpers.entity_registry, helpers.area_registry = er, ar
    top = types.ModuleType("homeassistant")
    top.helpers = helpers
    for name, module in {
        "homeassistant": top, "homeassistant.helpers": helpers,
        "homeassistant.helpers.entity_registry": er, "homeassistant.helpers.area_registry": ar,
    }.items():
        monkeypatch.setitem(sys.modules, name, module)
    return types.SimpleNamespace(states=_States({
        "light.sofa": ("on", {"friendly_name": "Sofa"}),
        "switch.coffee": ("on", {}),
        "sensor.coffee_power": ("40", {"device_class": "power"}),
        "text.door": ("hello", {}),
        "siren.hall": ("off", {}),
    }))


def test_new_tiles_start_as_their_live_tile_when_asked(hass) -> None:
    plain = nt.make_tiles(hass, ["light.sofa"], _ids())[0]
    assert "tileControl" not in plain and (plain["colSpan"], plain["rowSpan"]) == (6, 4)
    light, plug, text = nt.make_tiles(hass, ["light.sofa", "switch.coffee", "text.door"], _ids(), live="iphone")
    assert (light["tileControl"], light["colSpan"], light["rowSpan"]) == ("live", 4, 6)
    assert "live" not in light and light["customLabel"] == "Sofa"
    # Only the meter on its device makes it a plug, so the face is written.
    assert plug["live"] == {"face": "plug"}
    assert "tileControl" not in text
    watch = nt.make_tiles(hass, ["light.sofa"], _ids(), live="watch")[0]
    assert (watch["colSpan"], watch["rowSpan"]) == (6, 7)
    assert list(light) == sorted(light)


def test_an_app_without_the_later_looks_is_never_given_one(hass, monkeypatch) -> None:
    [now] = nt.make_tiles(hass, ["siren.hall"], _ids(), live="watch")
    [before] = nt.make_tiles(hass, ["siren.hall"], _ids(), live="watch", looks=False)
    assert now["tileControl"] == "live" and "tileControl" not in before
    [light] = nt.make_tiles(hass, ["light.sofa"], _ids(), live="watch", looks=False)
    assert light["tileControl"] == "live"
    asked = [{"face": "yeartree"}]
    assert nt.make_tiles(hass, None, _ids(), live="watch", faces=asked)
    with pytest.raises(nt.NewTileError, match="needs a newer app"):
        nt.make_tiles(hass, None, _ids(), live="watch", faces=asked, looks=False)
    # The same of the tiles for new subjects.
    monkeypatch.setattr(nt, "SUBJECT_FACES", frozenset({asked[0]["face"]}))
    monkeypatch.setattr(lt, "SUBJECT_FACES", frozenset({"beacon"}))
    assert nt.make_tiles(hass, None, _ids(), live="watch", faces=asked)
    with pytest.raises(nt.NewTileError, match="newer app"):
        nt.make_tiles(hass, None, _ids(), live="watch", faces=asked, subjects=False)
    [before] = nt.make_tiles(hass, ["siren.hall"], _ids(), live="watch", subjects=False)
    assert before.get("tileControl") != "live"


def test_a_switch_with_a_hidden_meter_is_no_plug(hass) -> None:
    from homeassistant.helpers import entity_registry as er

    er.async_get(hass).async_get("sensor.coffee_power").hidden_by = "user"
    [tile] = nt.make_tiles(hass, ["switch.coffee"], _ids(), live="watch")
    # A switch by itself starts as a toggle, its first face, so none is written.
    assert tile["tileControl"] == "live" and "live" not in tile
    assert (tile["colSpan"], tile["rowSpan"]) == tuple(lt.FACES["toggle"]["size"]["watch"]["first"])


def test_new_tiles_with_no_entity(hass) -> None:
    room, energy = nt.make_tiles(
        hass, None, _ids(), live="watch", faces=[{"face": "room", "area_id": "kitchen"}, {"face": "energy"}]
    )
    assert room["entityId"].startswith("live.C3A0E000-")
    assert room["entityId"] != f"live.{room['id']}"
    assert room["live"] == {"face": "room", "set": {"area": "kitchen"}}
    assert (room["customLabel"], room["tileControl"]) == ("Kitchen", "live")
    assert (room["colSpan"], room["rowSpan"]) == (12, 5)
    assert (energy["customLabel"], energy["live"]) == ("Energy", {"face": "energy"})
    assert "gridCol" not in room


@pytest.mark.parametrize(
    "ask",
    [
        {"entity_ids": ["light.sofa"], "live": "tablet"},
        {"entity_ids": None, "live": "watch"},
        {"entity_ids": None, "live": "watch", "faces": [{"face": "light"}]},
        {"entity_ids": None, "live": "watch", "faces": [{"face": "room"}]},
        {"entity_ids": None, "live": "watch", "faces": [{"face": "room", "area_id": "attic"}]},
        {"entity_ids": None, "live": "watch", "faces": "room"},
        {"entity_ids": None, "faces": [{"face": "energy"}]},
        {"entity_ids": None, "live": "watch", "faces": [{"face": "energy"}] * 101},
    ],
)
def test_new_tiles_refused(hass, ask) -> None:
    entity_ids = ask.pop("entity_ids")
    with pytest.raises(nt.NewTileError):
        nt.make_tiles(hass, entity_ids, _ids(), **ask)


def test_every_new_live_tile_is_one_that_works() -> None:
    for face in lt.TABLE["faces"]:
        for device, size in face["size"].items():
            assert lt.size_fits(face["id"], device, *size["first"]), (face["id"], device)
    for face in lt.faces_without_entity():
        tile = nt.new_face_tile(face, "a", "b", "watch", {"id": "k", "name": "Kitchen"})
        assert lt.tile_face(tile) == face


def test_the_limits_are_the_consts() -> None:
    tree = ast.parse((_DIR / "const.py").read_text())
    names = {n.targets[0].id for n in tree.body if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name)}
    assert {"LIVE_MAX_BYTES", "LIVE_MAX_LIST", "LIVE_MAX_TEXT", "LIVE_TILES_CAPABILITY"} <= names


def test_which_switch_is_an_ad_blocker() -> None:
    for entity_id, name in (("switch.pi_hole", None), ("switch.a", "Pi-hole"), ("switch.adguard_home_protection", "Protection")):
        assert lt.is_ad_blocker({"id": entity_id, "attributes": {"friendly_name": name} if name else {}}), entity_id
    for entity_id, name in (
        ("switch.heater_plug", "Heater"), ("switch.adguard_home_parental_control", "AdGuard Parental control"),
        ("light.pi_hole", "Pi-hole"), ("switch.sauna", "Sauna"), ("switch.nightlight", None),
    ):
        assert not lt.is_ad_blocker({"id": entity_id, "attributes": {"friendly_name": name} if name else {}}), entity_id
    assert set(lt.AD_BLOCKER_FACES) == {
        face for face, spec in lt.FACES.items() if face in lt.SUBJECT_FACES and "end: on" in str(spec.get("x"))
    }


def test_the_faces_that_start_only_with_a_slide_are_all_known() -> None:
    assert lt.SLIDE_TO_START_FACES == {
        face for face, spec in lt.FACES.items() if "switch.turn_on" in str((spec.get("x") or {}).get("sets")) and "Hold, then" in spec["x"]["words"]
    }
