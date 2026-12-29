"""In-process tests for the home map's ways in.

The three signed ops are pulled out of ``wa_v2_views.py`` by name, the way
``test_page_images_ops.py`` pulls its own, and run against a real
``HomeMapStore`` over the stand-ins of ``test_home_map_store.py``. The
WebSocket commands are loaded from ``home_map_ws.py``, and the areas from
``home_areas.py``, with stubbed Home Assistant modules. ``home_map_rev`` is
checked on real delta replies from the coordinator fixture of
``test_delta_coordinator_inprocess.py``. The wire shapes the app and the
panel are built against are asserted as whole dicts.

The scans: a put naming ``scanned`` rooms records them, a put without it
records none, a bad ``scanned`` is a 400 with nothing saved, and the
panel's ``home_map/scans`` reads them while its own save records none.

Static checks at the bottom: the ops in the dispatch table, and setup
building the store, attaching it to the coordinator, registering the
commands, advertising the capability beside ``tile_photos`` and
``home_map_scans`` after it, and writing the store out on unload.
"""

from __future__ import annotations
import __future__

import ast
import asyncio
import json
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from platform_names import PLATFORM_HELPERS, platform_namespace
from test_delta_coordinator_inprocess import _poll, coordinator  # noqa: F401
from test_home_map_store import (
    KEY,
    KITCHEN,
    LIVING,
    OTHER_UUID,
    SCANS_KEY,
    basic,
    loaded_package,
)
from test_http_actions_store import FakeStore

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_VIEWS = _PKG_DIR / "wa_v2_views.py"
_NAMES = (
    "_caller_is_iphone",
    *PLATFORM_HELPERS,
    "_home_map_refusal",
    "_op_home_map_get",
    "_op_home_map_put",
    "_op_areas_get",
)
IPHONE = "iphone-1"
WATCH = "watch-A"


class _Response:
    def __init__(self, status: int, body: Any) -> None:
        self.status = status
        self.body = body


class _Ctx:
    def __init__(self, env, watch_id: str, payload: dict, body: bytes | None = None) -> None:
        self.hass = env.hass
        self.domain_data = env.domain
        self.watch_id = watch_id
        # The Home Assistant user the device is bound to, None for no one.
        self.user_id = env.bound.get(watch_id)
        self.payload = payload
        self.body = json.dumps(payload).encode() if body is None else body

    def signed_json(self, payload: dict, status: int = 200) -> _Response:
        # Through JSON, as the wire carries it.
        return _Response(status, json.loads(json.dumps(payload)))


class _Secrets:
    """The widget secret store: an iPhone and a watch."""

    def __init__(self) -> None:
        self.entries = {
            IPHONE: types.SimpleNamespace(device_kind="iphone"),
            WATCH: types.SimpleNamespace(device_kind="watch"),
        }

    def get(self, watch_id: str):
        return self.entries.get(watch_id)


def _ops(store_mod: Any, areas: Any) -> dict[str, Any]:
    tree = ast.parse(_VIEWS.read_text(), filename=str(_VIEWS))
    wanted = [
        node
        for node in tree.body
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name in _NAMES
    ]
    assert sorted(n.name for n in wanted) == sorted(_NAMES)
    wanted[:0] = [
        node
        for node in tree.body
        if isinstance(node, ast.Assign)
        and isinstance(node.targets[0], ast.Name)
        and node.targets[0].id.startswith("_HOME_MAP_")
    ]
    code = compile(
        ast.Module(body=wanted, type_ignores=[]),
        str(_VIEWS),
        "exec",
        flags=__future__.annotations.compiler_flag,
        dont_inherit=True,
    )
    namespace: dict[str, Any] = {
        **platform_namespace(),
        "Any": Any,
        "Response": _Response,
        "_LOGGER": types.SimpleNamespace(debug=lambda *a, **k: None),
        "is_iphone_entry": lambda secret: getattr(secret, "device_kind", None) == "iphone",
        "home_areas": areas.home_areas,
        "home_entities": areas.home_entities,
        "home_floors": areas.home_floors,
        **{
            name: getattr(store_mod, name)
            for name in (
                "HomeMapError",
                "HomeMapConflictError",
                "HomeMapInvalidError",
                "HomeMapTooLargeError",
                "HomeMapUnavailableError",
            )
        },
    }
    exec(code, namespace)  # noqa: S102
    return namespace


# ── stand-ins for the registries ─────────────────────────────────────────


def _area(area_id: str, name: str, floor_id=None):
    return types.SimpleNamespace(id=area_id, name=name, floor_id=floor_id)


def _floor(floor_id: str, name: str, level=None):
    return types.SimpleNamespace(floor_id=floor_id, name=name, level=level)


class _Category(str):
    """Like Home Assistant's ``EntityCategory``: a string enum with a value."""

    @property
    def value(self) -> str:
        return str.__str__(self)


def _entity(entity_id: str, area_id=None, device_id=None, hidden_by=None, disabled_by=None, entity_category=None):
    return types.SimpleNamespace(
        entity_id=entity_id,
        area_id=area_id,
        device_id=device_id,
        hidden_by=hidden_by,
        disabled_by=disabled_by,
        entity_category=entity_category,
    )


class _Registries:
    """What ``ar``, ``dr`` and ``er`` hand back for the test's hass."""

    def __init__(self) -> None:
        self.areas = [
            _area("living_room", "Living room", "ground_floor"),
            _area("kitchen", "Kitchen", "ground_floor"),
            _area("attic", "attic"),
            _area("bedroom", "Bedroom", "first_floor"),
        ]
        # Out of order on purpose: the reply sorts them by level.
        self.floors = [
            _floor("loft", "Loft"),
            _floor("first_floor", "First floor", 1),
            _floor("basement", "Basement", -1),
            _floor("ground_floor", "Ground floor", 0),
        ]
        self.devices = {
            "dev-lamp": _device("living_room", "Lamp Bridge", model="Bridge v2"),
            # The user's own name wins; an empty model is none.
            "dev-hub": _device("kitchen", "HUB-01", name_by_user="Kitchen Hub", model=""),
            "dev-none": _device(None, ""),
        }
        self.entities = {
            e.entity_id: e
            for e in (
                _entity("light.reading_lamp", device_id="dev-lamp"),
                # Its own area wins over its device's.
                _entity("light.pendants", area_id="kitchen", device_id="dev-lamp"),
                _entity("lock.side_door", area_id="living_room"),
                _entity("climate.thermostat", device_id="dev-hub"),
                _entity(
                    "sensor.hub_signal",
                    device_id="dev-hub",
                    hidden_by="integration",
                    entity_category=_Category("diagnostic"),
                ),
                _entity("light.old", area_id="kitchen", disabled_by="user"),
                _entity("switch.loose", device_id="dev-none"),
                _entity("switch.unknown_device", device_id="dev-gone"),
                _entity("fan.gone_area", area_id="garage"),
                _entity("light.ceiling", device_id="dev-lamp"),
            )
        }
        # What has a state: the registry's entities that are not disabled,
        # and one that is in no registry at all.
        # A device class only where it is a non-empty string.
        device_classes = {"sensor.hub_signal": "signal_strength", "light.ceiling": "", "lock.side_door": 3}
        self.states = [
            _state(
                entity_id,
                entity_id.split(".")[1].replace("_", " ").title(),
                device_classes.get(entity_id),
            )
            for entity_id, entry in self.entities.items()
            if entry.disabled_by is None
        ] + [_state("sun.sun", None)]


def _device(area_id, name, name_by_user=None, model=None):
    return types.SimpleNamespace(area_id=area_id, name=name, name_by_user=name_by_user, model=model)


def _state(entity_id: str, friendly_name, device_class=None):
    attributes = {} if friendly_name is None else {"friendly_name": friendly_name}
    if device_class is not None:
        attributes["device_class"] = device_class
    return types.SimpleNamespace(entity_id=entity_id, attributes=attributes)


@pytest.fixture
def env():
    with loaded_package() as loaded:
        registries = _Registries()
        users: dict[str, Any] = {}

        async def get_user(user_id: str) -> Any:
            return users.get(user_id)

        hass = types.SimpleNamespace(
            data={},
            states=types.SimpleNamespace(async_all=lambda: list(registries.states)),
            auth=types.SimpleNamespace(async_get_user=get_user),
        )
        sys.modules["homeassistant.helpers.area_registry"] = types.SimpleNamespace(
            async_get=lambda h: types.SimpleNamespace(async_list_areas=lambda: list(registries.areas))
        )
        sys.modules["homeassistant.helpers.device_registry"] = types.SimpleNamespace(
            async_get=lambda h: types.SimpleNamespace(async_get=registries.devices.get)
        )
        sys.modules["homeassistant.helpers.entity_registry"] = types.SimpleNamespace(
            async_get=lambda h: types.SimpleNamespace(entities=registries.entities)
        )
        sys.modules["homeassistant.helpers.floor_registry"] = types.SimpleNamespace(
            async_get=lambda h: types.SimpleNamespace(async_list_floors=lambda: list(registries.floors))
        )
        sys.modules["homeassistant.helpers"].area_registry = sys.modules["homeassistant.helpers.area_registry"]
        sys.modules["homeassistant.helpers"].floor_registry = sys.modules["homeassistant.helpers.floor_registry"]
        sys.modules["homeassistant.helpers"].device_registry = sys.modules["homeassistant.helpers.device_registry"]
        sys.modules["homeassistant.helpers"].entity_registry = sys.modules["homeassistant.helpers.entity_registry"]
        sys.modules["homeassistant.components"] = types.ModuleType("homeassistant.components")
        sys.modules["homeassistant.components.websocket_api"] = types.SimpleNamespace(
            ActiveConnection=type("ActiveConnection", (), {}),
            async_register_command=lambda hass, func: None,
            require_admin=lambda func: func,
            websocket_command=lambda schema: (lambda func: func),
            async_response=lambda func: func,
            event_message=lambda msg_id, event: {"id": msg_id, "type": "event", "event": event},
        )
        sys.modules["homeassistant.components"].websocket_api = sys.modules[
            "homeassistant.components.websocket_api"
        ]
        sys.modules["voluptuous"] = types.SimpleNamespace(
            Required=lambda key, **_k: key, Optional=lambda key, **_k: key
        )
        areas = loaded.load("home_areas")
        loaded.load("panel_access")
        relay = loaded.load("listener_relay")
        ws = loaded.load("home_map_ws")
        store = loaded.store_mod.HomeMapStore(object())
        asyncio.run(store.async_load())
        domain = types.SimpleNamespace(home_map_store=store, widget_secret_store=_Secrets())
        hass.data["wrist_assistant"] = domain
        yield types.SimpleNamespace(
            loaded=loaded,
            mod=loaded.store_mod,
            store=store,
            domain=domain,
            hass=hass,
            users=users,
            bound={},
            registries=registries,
            areas=areas,
            relay=relay,
            ws=ws,
            ops=_ops(loaded.store_mod, areas),
        )


def op(env, name: str, payload: dict, *, watch_id: str = IPHONE, body: bytes | None = None) -> _Response:
    return asyncio.run(env.ops[name](_Ctx(env, watch_id, payload, body)))


def put(env, doc: Any, base_rev: Any, **kwargs: Any) -> _Response:
    return op(env, "_op_home_map_put", {"doc": doc, "base_rev": base_rev}, **kwargs)


# ── home_map_get ─────────────────────────────────────────────────────────


def test_get_with_no_map_is_null_at_rev_0(env) -> None:
    reply = op(env, "_op_home_map_get", {})
    assert (reply.status, reply.body) == (200, {"ok": True, "doc": None, "rev": 0})
    # A watch reads it as well as the phone.
    assert op(env, "_op_home_map_get", {}, watch_id=WATCH).body == reply.body
    assert op(env, "_op_home_map_get", {"rev": 0}).body == {"ok": True, "not_modified": True, "rev": 0}


def test_get_answers_the_map_unless_the_caller_holds_its_rev(env) -> None:
    env.store.save(basic(), 0)
    assert op(env, "_op_home_map_get", {}, watch_id=WATCH).body == {"ok": True, "doc": basic(), "rev": 1}
    assert op(env, "_op_home_map_get", {"rev": 0}, watch_id=WATCH).body == {"ok": True, "doc": basic(), "rev": 1}
    assert op(env, "_op_home_map_get", {"rev": 5}).body == {"ok": True, "doc": basic(), "rev": 1}
    assert op(env, "_op_home_map_get", {"rev": 1}, watch_id=WATCH).body == {
        "ok": True, "not_modified": True, "rev": 1,
    }
    assert op(env, "_op_home_map_get", {"rev": None}).body["doc"] == basic()


@pytest.mark.parametrize("rev", [-1, True, "1", 1.0, [1]])
def test_get_refuses_a_rev_that_is_not_a_whole_number(env, rev) -> None:
    reply = op(env, "_op_home_map_get", {"rev": rev})
    assert reply.status == 400
    assert reply.body == {"ok": False, "error": "invalid", "message": "rev must be a whole number of 0 or more"}


# ── home_map_put ─────────────────────────────────────────────────────────


def test_an_iphone_puts_the_map(env) -> None:
    reply = put(env, basic(), 0)
    assert (reply.status, reply.body) == (200, {"ok": True, "rev": 1})
    assert env.store.get() == (basic(), 1)
    assert FakeStore.files[KEY] == {"rev": 1, "doc": basic()}
    doc = basic()
    doc["floors"][0]["pins"].pop()
    assert put(env, doc, 1).body == {"ok": True, "rev": 2}
    assert op(env, "_op_home_map_get", {"rev": 1}, watch_id=WATCH).body == {"ok": True, "doc": doc, "rev": 2}


def test_a_watch_may_not_put_the_map(env) -> None:
    reply = put(env, basic(), 0, watch_id=WATCH)
    assert reply.status == 403
    assert reply.body == {"ok": False, "error": "not_an_iphone", "message": "Only an iPhone saves the home map."}
    # Nor may an id the secret store does not know.
    assert put(env, basic(), 0, watch_id="stranger").status == 403
    assert env.store.get() == (None, 0)
    assert KEY not in FakeStore.files


def test_a_stale_put_is_a_409_naming_the_stored_rev(env) -> None:
    put(env, basic(), 0)
    put(env, basic(), 1)
    reply = put(env, basic(), 1)
    assert reply.status == 409
    assert reply.body == {
        "ok": False,
        "error": "conflict",
        "message": "stored revision is 2, save was based on 1",
        "rev": 2,
    }


@pytest.mark.parametrize(
    ("doc", "base_rev", "message"),
    [
        ({"v": 1}, 0, "doc.floors is missing"),
        (None, 0, "doc must be an object"),
        ("map", 0, "doc must be an object"),
        (basic(), None, "base_rev must be a whole number of 0 or more"),
        (basic(), "0", "base_rev must be a whole number of 0 or more"),
    ],
)
def test_put_refuses_a_bad_map(env, doc, base_rev, message) -> None:
    reply = put(env, doc, base_rev)
    assert reply.status == 400
    assert reply.body == {"ok": False, "error": "invalid", "message": message}
    assert KEY not in FakeStore.files


def test_put_of_a_pin_on_a_room_of_no_floor_says_where(env) -> None:
    doc = basic()
    doc["floors"][0]["pins"][3]["roomId"] = LIVING.replace("0010", "0099")
    reply = put(env, doc, 0)
    assert reply.status == 400
    assert reply.body["message"] == "doc.floors[0].pins[3].roomId names no room of this floor"


def test_a_map_over_256_kib_is_a_413(env) -> None:
    doc = basic()
    sofa = {"kind": "sofa", "c": [2.71, 4.15], "size": [3.01, 0.91, 0.75], "turn": 12.5}
    for item in doc["floors"][0]["rooms"]:
        item["objects"] = [dict(sofa) for _ in range(256)]
    for n in range(2, 20):
        extra = json.loads(json.dumps(doc["floors"][0]["rooms"][0]))
        extra["id"] = f"00000000-0000-4000-8000-{n:012d}"
        doc["floors"][0]["rooms"].append(extra)
    # Sent as a small body (the cap is checked on the raw bytes), it is
    # refused by the store's own measure.
    reply = put(env, doc, 0, body=b"{}")
    assert reply.status == 413 and reply.body["error"] == "too_large"
    assert reply.body["message"].startswith("a home map is at most 256 KiB")


def test_a_put_body_over_the_cap_is_refused_before_it_is_read(env) -> None:
    reply = put(env, basic(), 0, body=b"x" * (384 * 1024 + 1))
    assert reply.status == 413
    assert reply.body == {"ok": False, "error": "too_large", "message": "a home map is at most 256 KiB"}
    assert put(env, basic(), 0, body=b"x" * (384 * 1024)).body == {"ok": True, "rev": 1}


def test_a_put_naming_scanned_rooms_records_them(env) -> None:
    reply = op(env, "_op_home_map_put", {"doc": basic(), "base_rev": 0, "scanned": [LIVING]})
    assert (reply.status, reply.body) == (200, {"ok": True, "rev": 1})
    # Not the kitchen: it was not scanned.
    assert set(env.store.scans()) == {LIVING}
    assert env.store.scans()[LIVING]["outline"] == basic()["floors"][0]["rooms"][0]["outline"]


def test_a_put_without_scanned_is_todays_put(env) -> None:
    assert put(env, basic(), 0).body == {"ok": True, "rev": 1}
    assert op(env, "_op_home_map_put", {"doc": basic(), "base_rev": 1, "scanned": None}).body == {"ok": True, "rev": 2}
    assert env.store.scans() == {}


@pytest.mark.parametrize(
    ("scanned", "message"),
    [
        ("all", "scanned must be a list"),
        ([LIVING] * 41, "scanned holds at most 40"),
        ([12], "scanned[0] must be a UUID"),
        ([OTHER_UUID], "scanned[0] names no room of the map"),
    ],
)
def test_a_put_with_a_bad_scanned_is_a_400(env, scanned, message) -> None:
    reply = op(env, "_op_home_map_put", {"doc": basic(), "base_rev": 0, "scanned": scanned})
    assert reply.status == 400
    assert reply.body == {"ok": False, "error": "invalid", "message": message}
    assert env.store.get() == (None, 0)
    assert KEY not in FakeStore.files


def test_both_map_ops_are_unavailable_with_no_store_or_an_unreadable_one(env) -> None:
    env.domain.home_map_store = None
    for reply in (op(env, "_op_home_map_get", {}), put(env, basic(), 0)):
        assert reply.status == 503
        assert reply.body == {"ok": False, "error": "unavailable", "message": "integration not ready"}
    FakeStore.unreadable.add(KEY)
    store = env.mod.HomeMapStore(object())
    asyncio.run(store.async_load())
    env.domain.home_map_store = store
    for reply in (op(env, "_op_home_map_get", {}), put(env, basic(), 0)):
        assert reply.status == 503 and reply.body["error"] == "unavailable"


# ── areas_get ────────────────────────────────────────────────────────────

AREAS = [
    {"id": "attic", "name": "attic", "floor_id": None, "entity_ids": []},
    {"id": "bedroom", "name": "Bedroom", "floor_id": "first_floor", "entity_ids": []},
    {
        "id": "kitchen",
        "name": "Kitchen",
        "floor_id": "ground_floor",
        "entity_ids": ["climate.thermostat", "light.pendants", "sensor.hub_signal"],
    },
    {
        "id": "living_room",
        "name": "Living room",
        "floor_id": "ground_floor",
        "entity_ids": ["light.ceiling", "light.reading_lamp", "lock.side_door"],
    },
]


FLOORS = [
    {"id": "basement", "name": "Basement", "level": -1},
    {"id": "ground_floor", "name": "Ground floor", "level": 0},
    {"id": "first_floor", "name": "First floor", "level": 1},
    {"id": "loft", "name": "Loft", "level": None},
]


def _row(
    entity_id,
    name,
    area_id,
    device_class=None,
    device_id=None,
    device_name=None,
    device_model=None,
    entity_category=None,
    hidden=False,
):
    return {
        "id": entity_id,
        "name": name,
        "area_id": area_id,
        "device_class": device_class,
        "device_id": device_id,
        "device_name": device_name,
        "device_model": device_model,
        "entity_category": entity_category,
        "hidden": hidden,
    }


LAMP = ("dev-lamp", "Lamp Bridge", "Bridge v2")
HUB = ("dev-hub", "Kitchen Hub", None)

ENTITIES = [
    _row("light.ceiling", "Ceiling", "living_room", None, *LAMP),
    _row("fan.gone_area", "Gone Area", "garage"),
    # Hidden, and a diagnostic entity: the waiting rule leaves it out.
    _row("sensor.hub_signal", "Hub Signal", "kitchen", "signal_strength", *HUB, "diagnostic", True),
    # A device with no name and no model.
    _row("switch.loose", "Loose", None, None, "dev-none"),
    _row("light.pendants", "Pendants", "kitchen", None, *LAMP),
    _row("light.reading_lamp", "Reading Lamp", "living_room", None, *LAMP),
    _row("lock.side_door", "Side Door", "living_room"),
    # Not in the registry: no device at all.
    _row("sun.sun", "sun.sun", None),
    _row("climate.thermostat", "Thermostat", "kitchen", None, *HUB),
    # Its device is gone from the device registry: the id, nothing more.
    _row("switch.unknown_device", "Unknown Device", None, None, "dev-gone"),
]


def test_areas_get_lists_every_area_and_its_entities(env) -> None:
    for watch_id in (IPHONE, WATCH):
        reply = op(env, "_op_areas_get", {}, watch_id=watch_id)
        assert (reply.status, reply.body) == (
            200,
            {"ok": True, "areas": AREAS, "entities": ENTITIES, "floors": FLOORS, "user_name": None},
        )


def test_areas_get_names_the_user_the_device_is_bound_to(env) -> None:
    env.users["u-jesse"] = types.SimpleNamespace(name="  Jesse Skelton ")
    env.users["u-blank"] = types.SimpleNamespace(name="   ")
    env.bound[IPHONE] = "u-jesse"
    assert op(env, "_op_areas_get", {}).body["user_name"] == "Jesse Skelton"
    # A watch bound to no one, a user with no name, and a user that is gone.
    assert op(env, "_op_areas_get", {}, watch_id=WATCH).body["user_name"] is None
    env.bound[IPHONE] = "u-blank"
    assert op(env, "_op_areas_get", {}).body["user_name"] is None
    env.bound[IPHONE] = "u-gone"
    assert op(env, "_op_areas_get", {}).body["user_name"] is None


def test_floors_sort_by_level_with_no_level_last_then_by_name(env) -> None:
    rows = env.areas.floors_from_registry(
        [
            _floor("z", "attic"),
            _floor("up2", "Upstairs", 1),
            _floor("b", "Barn"),
            _floor("down", "Cellar", -2),
            _floor("up1", "loft", 1),
            _floor("g", "Ground", 0),
        ]
    )
    assert [row["id"] for row in rows] == ["down", "g", "up1", "up2", "z", "b"]
    assert rows[0] == {"id": "down", "name": "Cellar", "level": -2}


def test_a_home_with_no_floors_has_an_empty_list_and_areas_on_none(env) -> None:
    env.registries.floors.clear()
    for area in env.registries.areas:
        area.floor_id = None
    body = op(env, "_op_areas_get", {}).body
    assert body["floors"] == []
    assert {area["floor_id"] for area in body["areas"]} == {None}


def test_every_entity_with_a_state_is_listed_by_name(env) -> None:
    rows = env.areas.home_entities(env.hass)
    ids = [row["id"] for row in rows]
    # Hidden kept (a light group's lamps), disabled has no state; one
    # outside the registry is in.
    assert "sensor.hub_signal" in ids and "light.old" not in ids
    assert "sun.sun" in ids
    # Its own area wins over its device's, as for the areas.
    assert {row["id"]: row["area_id"] for row in rows}["light.pendants"] == "kitchen"
    names = [row["name"].casefold() for row in rows]
    assert names == sorted(names)


def test_an_entity_names_its_device_class_device_and_model(env) -> None:
    rows = {row["id"]: row for row in env.areas.home_entities(env.hass)}
    assert rows["sensor.hub_signal"]["device_class"] == "signal_strength"
    # An empty or non-string device class is none.
    assert rows["light.ceiling"]["device_class"] is None
    assert rows["lock.side_door"]["device_class"] is None
    # The device's own name when the user gave it none.
    env.registries.devices["dev-hub"].name_by_user = None
    env.registries.devices["dev-hub"].model = "TV-55"
    rows = {row["id"]: row for row in env.areas.home_entities(env.hass)}
    assert (rows["climate.thermostat"]["device_name"], rows["climate.thermostat"]["device_model"]) == (
        "HUB-01",
        "TV-55",
    )
    # A model that is not a string is none.
    env.registries.devices["dev-hub"].model = 55
    assert {row["id"]: row for row in env.areas.home_entities(env.hass)}["climate.thermostat"]["device_model"] is None


def test_entities_from_states_without_a_device_lookup_names_no_device(env) -> None:
    # Called as before, with no device lookup: the id is there, the names not.
    rows = env.areas.entities_from_states(
        [_state("media_player.tv", "TV", "tv")],
        [_entity("media_player.tv", area_id="living_room", device_id="dev-tv")],
        lambda _device: None,
    )
    assert rows == [_row("media_player.tv", "TV", "living_room", "tv", "dev-tv")]


def test_an_entity_says_its_category_and_whether_it_is_hidden(env) -> None:
    rows = {row["id"]: row for row in env.areas.home_entities(env.hass)}
    assert (rows["sensor.hub_signal"]["entity_category"], rows["sensor.hub_signal"]["hidden"]) == (
        "diagnostic",
        True,
    )
    assert (rows["light.ceiling"]["entity_category"], rows["light.ceiling"]["hidden"]) == (None, False)
    # Outside the registry: no category, not hidden.
    assert (rows["sun.sun"]["entity_category"], rows["sun.sun"]["hidden"]) == (None, False)
    # A plain string category is read as it is, an empty one is none.
    env.registries.entities["light.ceiling"].entity_category = "config"
    env.registries.entities["lock.side_door"].entity_category = ""
    rows = {row["id"]: row for row in env.areas.home_entities(env.hass)}
    assert rows["light.ceiling"]["entity_category"] == "config"
    assert rows["lock.side_door"]["entity_category"] is None


def test_other_names_are_sent_only_where_there_are_some(env) -> None:
    # No registry entry and no aliases: the key is not there at all.
    rows = {row["id"]: row for row in env.areas.home_entities(env.hass)}
    assert all("aliases" not in row for row in rows.values())
    assert all("aliases" not in area for area in env.areas.home_areas(env.hass))
    # Sorted ignoring case, trimmed, once. Home Assistant keeps a None in
    # the set for the entity's own name: it is not a name to send.
    env.registries.entities["light.ceiling"].aliases = {"  big light ", "Chandelier", None, "", "Chandelier"}
    env.registries.entities["lock.side_door"].aliases = "side"
    rows = {row["id"]: row for row in env.areas.home_entities(env.hass)}
    assert rows["light.ceiling"]["aliases"] == ["big light", "Chandelier"]
    assert "aliases" not in rows["lock.side_door"]
    areas = [_area("den", "Den"), _area("kitchen", "Kitchen")]
    areas[0].aliases = {"TV room", "the cave"}
    listed = {area["id"]: area for area in env.areas.areas_from_registries(areas, [], lambda _device: None)}
    assert listed["den"]["aliases"] == ["the cave", "TV room"]
    assert "aliases" not in listed["kitchen"]


def test_an_entitys_own_area_wins_over_its_devices(env) -> None:
    by_id = {a["id"]: a["entity_ids"] for a in env.areas.home_areas(env.hass)}
    assert "light.pendants" in by_id["kitchen"]
    assert "light.pendants" not in by_id["living_room"]
    env.registries.entities["light.pendants"].area_id = None
    by_id = {a["id"]: a["entity_ids"] for a in env.areas.home_areas(env.hass)}
    assert "light.pendants" in by_id["living_room"]


def test_a_part_of_a_product_is_in_its_products_area(env) -> None:
    """A child device (Home Assistant 2026.9) with no area of its own: the
    registry leaves it None and names the parent."""
    for name, area_id, parent in (
        ("strip", "attic", None), ("outlet-1", None, "strip"), ("outlet-2", "bedroom", "strip"), ("outlet-3", None, "dev-none"),
    ):
        env.registries.devices[name] = _device(area_id, name)
        env.registries.devices[name].parent_device_id = parent
    for number in (1, 2, 3):
        entry = _entity(f"switch.outlet_{number}", device_id=f"outlet-{number}")
        env.registries.entities[entry.entity_id] = entry
        env.registries.states.append(_state(entry.entity_id, f"Outlet {number}"))
    by_id = {a["id"]: a["entity_ids"] for a in env.areas.home_areas(env.hass)}
    assert (by_id["attic"], by_id["bedroom"]) == (["switch.outlet_1"], ["switch.outlet_2"])
    rows = {row["id"]: row["area_id"] for row in env.areas.home_entities(env.hass)}
    assert [rows[f"switch.outlet_{number}"] for number in (1, 2, 3)] == ["attic", "bedroom", None]


def test_disabled_and_unplaced_entities_are_left_out(env) -> None:
    listed = {e for a in env.areas.home_areas(env.hass) for e in a["entity_ids"]}
    # Hidden is kept: Home Assistant hides a light group's lamps.
    assert "sensor.hub_signal" in listed
    for entity_id in (
        "light.old",  # disabled
        "switch.loose",  # its device has no area
        "switch.unknown_device",  # its device is gone
        "fan.gone_area",  # its area is gone
    ):
        assert entity_id not in listed, entity_id


def test_areas_sort_by_name_whatever_the_case_then_by_id(env) -> None:
    rows = env.areas.areas_from_registries(
        [_area("b2", "Hall"), _area("z", "attic"), _area("b1", "Hall"), _area("a", "Bath")],
        [],
        lambda _device: None,
    )
    assert [row["id"] for row in rows] == ["z", "a", "b1", "b2"]


def test_a_home_with_no_areas_has_an_empty_list(env) -> None:
    env.registries.areas.clear()
    assert op(env, "_op_areas_get", {}).body["areas"] == []


# ── WebSocket ────────────────────────────────────────────────────────────


class _Connection:
    def __init__(self, user: Any = "default") -> None:
        self.user = types.SimpleNamespace(id="user-1", is_admin=False) if user == "default" else user
        self.results: dict[int, Any] = {}
        self.errors: list[tuple[int, str, str]] = []
        self.events: list[tuple[int, Any]] = []
        self.subscriptions: dict[int, Any] = {}

    def send_result(self, msg_id: int, payload: Any) -> None:
        self.results[msg_id] = json.loads(json.dumps(payload))

    def send_error(self, msg_id: int, code: str, message: str) -> None:
        self.errors.append((msg_id, code, message))

    def send_message(self, message: dict) -> None:
        assert message["type"] == "event"
        self.events.append((message["id"], json.loads(json.dumps(message["event"]))))


def ws_call(env, command, connection: _Connection | None = None, **msg) -> _Connection:
    connection = connection or _Connection()
    command(env.hass, connection, {"id": 1, **msg})
    return connection


def test_ws_get_save_and_get_again(env) -> None:
    assert ws_call(env, env.ws.ws_home_map_get).results[1] == {"doc": None, "rev": 0}
    saved = ws_call(env, env.ws.ws_home_map_save, doc=basic(), base_rev=0)
    assert saved.results[1] == {"rev": 1} and saved.errors == []
    assert ws_call(env, env.ws.ws_home_map_get).results[1] == {"doc": basic(), "rev": 1}
    # The iPhone reads what the panel saved.
    assert op(env, "_op_home_map_get", {}).body == {"ok": True, "doc": basic(), "rev": 1}


def test_ws_a_stale_save_is_a_conflict_whose_message_names_the_rev(env) -> None:
    put(env, basic(), 0)
    [(_, code, message)] = ws_call(env, env.ws.ws_home_map_save, doc=basic(), base_rev=0).errors
    assert code == "conflict"
    assert message == "stored revision is 1, save was based on 0"


def test_ws_refusals(env) -> None:
    for msg, code in (
        ({"doc": {"v": 2, "floors": []}, "base_rev": 0}, "invalid"),
        ({"doc": basic(), "base_rev": -1}, "invalid"),
    ):
        [(_, got, _m)] = ws_call(env, env.ws.ws_home_map_save, **msg).errors
        assert got == code
    assert env.store.get() == (None, 0)


def test_ws_is_open_to_every_signed_in_user_and_no_one_else(env) -> None:
    admin = _Connection(types.SimpleNamespace(id="admin", is_admin=True))
    assert ws_call(env, env.ws.ws_home_map_save, admin, doc=basic(), base_rev=0).results[1] == {"rev": 1}
    member = _Connection()
    assert ws_call(env, env.ws.ws_home_map_save, member, doc=basic(), base_rev=1).results[1] == {"rev": 2}
    for command, msg in (
        (env.ws.ws_home_map_get, {}),
        (env.ws.ws_home_map_save, {"doc": basic(), "base_rev": 2}),
    ):
        [(_, code, _m)] = ws_call(env, command, _Connection(None), **msg).errors
        assert code == "unauthorized"
    assert env.store.rev == 2


def test_ws_commands_are_unavailable_without_the_integration(env) -> None:
    env.hass.data = {}
    for command, msg in (
        (env.ws.ws_home_map_get, {}),
        (env.ws.ws_home_map_save, {"doc": basic(), "base_rev": 0}),
        (env.ws.ws_home_map_scans, {}),
    ):
        [(_, code, _m)] = ws_call(env, command, **msg).errors
        assert code == "unavailable"


def test_ws_scans_reads_the_iphones_scans_and_a_panel_save_writes_none(env) -> None:
    assert ws_call(env, env.ws.ws_home_map_scans).results[1] == {"scans": {}, "rev": 0}
    ws_call(env, env.ws.ws_home_map_save, doc=basic(), base_rev=0)
    assert ws_call(env, env.ws.ws_home_map_scans).results[1] == {"scans": {}, "rev": 1}
    op(env, "_op_home_map_put", {"doc": basic(), "base_rev": 1, "scanned": [LIVING, KITCHEN]})
    result = ws_call(env, env.ws.ws_home_map_scans).results[1]
    assert result["rev"] == 2
    assert set(result["scans"]) == {LIVING, KITCHEN}
    kitchen = basic()["floors"][0]["rooms"][1]
    record = result["scans"][KITCHEN]
    assert {key: record[key] for key in ("outline", "walls", "openings", "objects")} == {
        key: kitchen[key] for key in ("outline", "walls", "openings", "objects")
    }
    assert isinstance(record["at"], str)
    # A panel save that takes the kitchen away drops its record.
    doc = basic()
    doc["floors"][0]["rooms"].pop()
    doc["floors"][0]["pins"] = [p for p in doc["floors"][0]["pins"] if p.get("roomId") != KITCHEN]
    assert ws_call(env, env.ws.ws_home_map_save, doc=doc, base_rev=2).results[1] == {"rev": 3}
    assert set(ws_call(env, env.ws.ws_home_map_scans).results[1]["scans"]) == {LIVING}
    [(_, code, _m)] = ws_call(env, env.ws.ws_home_map_scans, _Connection(None)).errors
    assert code == "unauthorized"


def test_ws_scans_is_unavailable_while_the_scans_cannot_be_read(env) -> None:
    FakeStore.unreadable.add(SCANS_KEY)
    store = env.mod.HomeMapStore(object())
    asyncio.run(store.async_load())
    env.domain.home_map_store = store
    [(_, code, _m)] = ws_call(env, env.ws.ws_home_map_scans).errors
    assert code == "unavailable"


def test_ws_get_answers_not_modified_for_the_rev_held(env) -> None:
    assert ws_call(env, env.ws.ws_home_map_get, rev=0).results[1] == {"not_modified": True, "rev": 0}
    ws_call(env, env.ws.ws_home_map_save, doc=basic(), base_rev=0)
    assert ws_call(env, env.ws.ws_home_map_get, rev=0).results[1] == {"doc": basic(), "rev": 1}
    assert ws_call(env, env.ws.ws_home_map_get, rev=1).results[1] == {"not_modified": True, "rev": 1}
    for rev in (-1, True):
        [(_, code, _m)] = ws_call(env, env.ws.ws_home_map_get, rev=rev).errors
        assert code == "invalid"


def test_ws_subscribe_names_the_rev_now_and_after_every_save_from_anyone(env) -> None:
    panel = ws_call(env, env.ws.ws_home_map_subscribe)
    assert panel.results[1] is None and panel.errors == []
    assert panel.events == [(1, {"rev": 0})]
    # The iPhone's save, then a panel's.
    put(env, basic(), 0)
    ws_call(env, env.ws.ws_home_map_save, doc=basic(), base_rev=1)
    assert panel.events == [(1, {"rev": 0}), (1, {"rev": 1}), (1, {"rev": 2})]
    # A refused save says nothing.
    ws_call(env, env.ws.ws_home_map_save, doc=basic(), base_rev=0)
    put(env, {"v": 2, "floors": []}, 2)
    assert len(panel.events) == 3
    # Closed: nothing more.
    panel.subscriptions[1]()
    put(env, basic(), 2)
    assert len(panel.events) == 3


def test_ws_subscribe_follows_the_store_of_a_reload(env) -> None:
    panel = ws_call(env, env.ws.ws_home_map_subscribe)
    relay = env.relay
    # A reload: the old store let go, a new one followed by setup.
    relay.listener_relay(env.hass, relay.HOME_MAP).release()
    fresh = env.mod.HomeMapStore(object())
    asyncio.run(fresh.async_load())
    env.domain.home_map_store = fresh
    relay.listener_relay(env.hass, relay.HOME_MAP).follow(fresh)
    fresh.save(basic(), 0)
    assert panel.events[-1] == (1, {"rev": 1})


def test_ws_subscribe_is_open_to_every_signed_in_user_and_no_one_else(env) -> None:
    member = ws_call(env, env.ws.ws_home_map_subscribe, _Connection())
    assert member.errors == [] and member.events == [(1, {"rev": 0})]
    stranger = ws_call(env, env.ws.ws_home_map_subscribe, _Connection(None))
    [(_, code, _m)] = stranger.errors
    assert code == "unauthorized" and stranger.events == [] and stranger.subscriptions == {}
    env.hass.data = {}
    [(_, code, _m)] = ws_call(env, env.ws.ws_home_map_subscribe).errors
    assert code == "unavailable"


# ── an Android phone and a Wear OS watch ─────────────────────────────────
#
# An Android phone pairs as the iPhone kind and a Wear OS watch as the watch
# kind (`device_platform.py`), so each op answers them as it answers the
# Apple device of their kind, with only a refusal's words in the phone's.

PIXEL = "pixel-1"
WEAR = "wear-1"


def _android(env) -> None:
    env.domain.widget_secret_store.entries[PIXEL] = types.SimpleNamespace(device_kind="iphone", platform="android")
    env.domain.widget_secret_store.entries[WEAR] = types.SimpleNamespace(device_kind="watch", platform="wearos")


def test_an_android_phone_and_a_wear_watch_read_the_map_as_an_iphone_does(env) -> None:
    _android(env)
    assert op(env, "_op_home_map_get", {}, watch_id=WEAR).body == {"ok": True, "doc": None, "rev": 0}
    env.store.save(basic(), 0)
    for watch_id in (PIXEL, WEAR):
        assert op(env, "_op_home_map_get", {}, watch_id=watch_id).body == {"ok": True, "doc": basic(), "rev": 1}
        assert op(env, "_op_home_map_get", {"rev": 1}, watch_id=watch_id).body == {
            "ok": True, "not_modified": True, "rev": 1,
        }


def test_an_android_phone_saves_the_map_and_a_wear_watch_may_not(env) -> None:
    _android(env)
    assert put(env, basic(), 0, watch_id=PIXEL).body == {"ok": True, "rev": 1}
    doc = basic()
    doc["floors"][0]["pins"].pop()
    # Place Devices on the phone saves on top of what it read.
    assert put(env, doc, 1, watch_id=PIXEL).body == {"ok": True, "rev": 2}
    assert op(env, "_op_home_map_get", {"rev": 1}, watch_id=WEAR).body == {"ok": True, "doc": doc, "rev": 2}
    # A stale save hears the stored rev, as an iPhone's does.
    stale = put(env, basic(), 1, watch_id=PIXEL)
    assert (stale.status, stale.body["error"], stale.body["rev"]) == (409, "conflict", 2)
    reply = put(env, basic(), 2, watch_id=WEAR)
    assert reply.status == 403
    assert reply.body == {"ok": False, "error": "not_an_iphone", "message": "Only a phone saves the home map."}
    assert env.store.get() == (doc, 2)


def test_an_android_phone_s_scan_free_save_records_no_scanned_room(env) -> None:
    """Android has no room scan (decision D5): its saves name no
    ``scanned``, so no room is kept as scanned."""
    _android(env)
    assert put(env, basic(), 0, watch_id=PIXEL).body == {"ok": True, "rev": 1}
    assert env.store.scans() == {}


def test_areas_get_answers_an_android_phone_and_a_wear_watch_alike(env) -> None:
    _android(env)
    iphone = op(env, "_op_areas_get", {}).body
    for watch_id in (PIXEL, WEAR):
        reply = op(env, "_op_areas_get", {}, watch_id=watch_id)
        assert (reply.status, reply.body) == (200, iphone)
    # No device here is bound to a user, so the reply names no one.
    assert iphone == {"ok": True, "areas": AREAS, "entities": ENTITIES, "floors": FLOORS, "user_name": None}


# ── home_map_rev on the delta reply ──────────────────────────────────────


def test_the_delta_reply_names_the_map_rev_only_once_a_map_is_stored(coordinator) -> None:  # noqa: F811
    _module, hass, coord = coordinator
    hass.states.set("light.x", "off")
    with loaded_package() as loaded:
        store =loaded.store_mod.HomeMapStore(object())
        asyncio.run(store.async_load())

        async def run() -> None:
            # No store attached: nothing.
            _status, body = await _poll(coord, entities=["light.x"], timeout=0)
            assert "home_map_rev" not in body
            # A store with no map: still nothing.
            coord.attach_home_map_store(store)
            _status, body = await _poll(coord, entities=["light.x"], timeout=0)
            assert "home_map_rev" not in body
            store.save(basic(), 0)
            _status, body = await _poll(coord, entities=["light.x"], timeout=0)
            assert body["home_map_rev"] == 1
            store.save(basic(), 1)
            _status, body = await _poll(coord, entities=["light.x"], timeout=0, lean=True)
            # Whole on a lean reply too: the poll does not report it.
            assert body["home_map_rev"] == 2
            _status, body = await _poll(coord, entities=["light.x"], timeout=0, lean=True)
            assert body["home_map_rev"] == 2

        asyncio.run(run())
        assert coord.home_map_revision() == 2


def test_the_delta_reply_says_where_the_sun_is_once_a_map_is_stored(coordinator) -> None:  # noqa: F811
    _module, hass, coord = coordinator
    hass.states.set("light.x", "off")
    with loaded_package() as loaded:
        store = loaded.store_mod.HomeMapStore(object())
        asyncio.run(store.async_load())

        async def run() -> None:
            coord.attach_home_map_store(store)
            hass.states.set("sun.sun", "above_horizon").attributes = {"azimuth": 182.46, "elevation": 31.04}
            _status, body = await _poll(coord, entities=["light.x"], timeout=0)
            # No map: no sun.
            assert "home_sun" not in body
            store.save(basic(), 0)
            _status, body = await _poll(coord, entities=["light.x"], timeout=0)
            assert body["home_sun"] == {"azimuth": 182.5, "elevation": 31.0}
            _status, body = await _poll(coord, entities=["light.x"], timeout=0, lean=True)
            assert body["home_sun"] == {"azimuth": 182.5, "elevation": 31.0}
            # A sun entity with no numbers says nothing.
            hass.states.set("sun.sun", "above_horizon").attributes = {"azimuth": "south"}
            _status, body = await _poll(coord, entities=["light.x"], timeout=0)
            assert "home_sun" not in body

        asyncio.run(run())


def test_a_save_releases_every_parked_poll_once_with_the_new_rev(coordinator) -> None:  # noqa: F811
    """Any save, the home's first map included, wakes every parked poll,
    which answers at once naming the new rev; told once, the next poll
    parks again."""
    _module, hass, coord = coordinator
    hass.states.set("light.x", "off")
    with loaded_package() as loaded:
        store = loaded.store_mod.HomeMapStore(object())
        asyncio.run(store.async_load())
        coord.attach_home_map_store(store)
        store.async_add_listener(coord.home_map_changed)

        async def run() -> None:
            _s, body = await _poll(coord, watch_id="w1", entities=["light.x"])
            c1 = body["next_cursor"]
            _s, body = await _poll(coord, watch_id="w2", entities=["light.x"])
            c2 = body["next_cursor"]
            for doc, base_rev in ((basic(), 0), (basic(), 1)):
                held = [
                    asyncio.create_task(_poll(coord, watch_id="w1", since=c1, entities=["light.x"], timeout=10)),
                    asyncio.create_task(_poll(coord, watch_id="w2", since=c2, entities=["light.x"], timeout=10)),
                ]
                await asyncio.sleep(0.05)
                assert {"w1", "w2"} <= set(coord._waiters)
                started = hass.loop.time()
                store.save(doc, base_rev)
                for task in held:
                    status, body = await asyncio.wait_for(task, timeout=2)
                    assert status == 200 and body["events"] == []
                    assert body["home_map_rev"] == base_rev + 1
                assert hass.loop.time() - started < 1.0
            status, body = await asyncio.wait_for(
                _poll(coord, watch_id="w1", since=c1, entities=["light.x"], timeout=1), timeout=3
            )
            assert status == 204 and body is None
            # A save between polls is answered by the next poll at once.
            store.save(basic(), 2)
            status, body = await asyncio.wait_for(
                _poll(coord, watch_id="w1", since=c1, entities=["light.x"], timeout=10), timeout=2
            )
            assert status == 200 and body["home_map_rev"] == 3

        asyncio.run(run())


def test_a_wear_watch_hears_the_map_rev_as_an_apple_watch_does(coordinator) -> None:  # noqa: F811
    """``home_map_rev`` rides a Wear OS watch's replies, lean ones too, and a
    save wakes its parked poll with the new rev; its ``stored_metadata``
    says its platform beside it."""
    from test_widget_secret_user_binding import _loaded_store

    _module, hass, coord = coordinator
    hass.states.set("light.x", "off")
    with _loaded_store() as secrets_mod:
        secrets = secrets_mod.WidgetSecretStore(object())
        secrets.register(WEAR, "a" * 44, "watch-code-pair", platform="wearos")
    coord.attach_stored_metadata(secrets.stored_metadata)
    with loaded_package() as loaded:
        store = loaded.store_mod.HomeMapStore(object())
        asyncio.run(store.async_load())
        coord.attach_home_map_store(store)
        store.async_add_listener(coord.home_map_changed)

        async def run() -> None:
            _s, body = await _poll(coord, watch_id=WEAR, entities=["light.x"], timeout=0)
            assert "home_map_rev" not in body
            assert body["stored_metadata"]["platform"] == "wearos"
            store.save(basic(), 0)
            _s, body = await _poll(coord, watch_id=WEAR, entities=["light.x"], timeout=0)
            assert body["home_map_rev"] == 1
            cursor = body["next_cursor"]
            _s, body = await _poll(coord, watch_id=WEAR, entities=["light.x"], timeout=0, lean=True)
            # Whole on a lean reply too.
            assert body["home_map_rev"] == 1
            held = asyncio.create_task(_poll(coord, watch_id=WEAR, since=cursor, entities=["light.x"], timeout=10))
            await asyncio.sleep(0.05)
            assert WEAR in coord._waiters
            store.save(basic(), 1)
            status, body = await asyncio.wait_for(held, timeout=2)
            assert status == 200 and body["home_map_rev"] == 2
            assert body["stored_metadata"] == {"app_version": "", "standard_settings": None, "platform": "wearos"}

        asyncio.run(run())


def test_an_unreadable_map_leaves_the_field_out(coordinator) -> None:  # noqa: F811
    _module, hass, coord = coordinator
    hass.states.set("light.x", "off")
    with loaded_package() as loaded:
        FakeStore.files[KEY] = {"rev": 3, "doc": basic()}
        FakeStore.unreadable.add(KEY)
        store = loaded.store_mod.HomeMapStore(object())
        asyncio.run(store.async_load())
        coord.attach_home_map_store(store)
        _status, body = asyncio.run(_poll(coord, entities=["light.x"], timeout=0))
        assert "home_map_rev" not in body
        assert coord.home_map_revision() is None


# ── static ───────────────────────────────────────────────────────────────


def test_the_three_ops_are_in_the_dispatch_table() -> None:
    tree = ast.parse(_VIEWS.read_text())
    for node in tree.body:
        target = node.target if isinstance(node, ast.AnnAssign) else (
            node.targets[0] if isinstance(node, ast.Assign) else None
        )
        if isinstance(target, ast.Name) and target.id == "_OP_HANDLERS":
            table = {
                k.value: v.id
                for k, v in zip(node.value.keys, node.value.values, strict=True)
                if isinstance(k, ast.Constant) and isinstance(v, ast.Name)
            }
            break
    else:
        raise AssertionError("no _OP_HANDLERS")
    assert table["home_map_get"] == "_op_home_map_get"
    assert table["home_map_put"] == "_op_home_map_put"
    assert table["areas_get"] == "_op_areas_get"


def test_setup_builds_the_store_attaches_it_and_advertises() -> None:
    init = (_PKG_DIR / "__init__.py").read_text()
    const = (_PKG_DIR / "const.py").read_text()
    for expected in (
        "home_map_store = HomeMapStore(hass)",
        "await home_map_store.async_load()",
        "coordinator.attach_home_map_store(home_map_store)",
        "entry.async_on_unload(home_map_store.async_add_listener(coordinator.home_map_changed))",
        "listener_relay(hass, HOME_MAP).follow(home_map_store)",
        "listener_relay(hass, HOME_MAP).release()",
        "home_map_store=home_map_store,",
        "register_capability(HOME_MAP_CAPABILITY)",
        "async_register_home_map_commands(hass)",
        # Listed among the stores unload writes out and stops.
        '"home_map_store",',
    ):
        assert expected in init, expected
    assert 'HOME_MAP_CAPABILITY = "home_map"' in const
    assert 'HOME_MAP_STORAGE_KEY = "wrist_assistant.home_map"' in const
    assert "home_map_store: HomeMapStore" in const
    # Registered right after the photo capabilities, tile_photo_edit last.
    lines = [line.strip() for line in init.splitlines() if "register_capability(" in line]
    assert lines.index("coordinator.register_capability(HOME_MAP_CAPABILITY)") == lines.index(
        "coordinator.register_capability(TILE_PHOTO_EDIT_CAPABILITY)"
    ) + 1
    # The scans, advertised right after the map.
    assert 'HOME_MAP_SCANS_CAPABILITY = "home_map_scans"' in const
    assert 'HOME_MAP_SCANS_STORAGE_KEY = "wrist_assistant.home_map_scans"' in const
    assert lines.index("coordinator.register_capability(HOME_MAP_SCANS_CAPABILITY)") == lines.index(
        "coordinator.register_capability(HOME_MAP_CAPABILITY)"
    ) + 1
    # The home style of the realistic 3D look, only with a store that takes it.
    assert 'HOME_MAP_DECOR_CAPABILITY = "home_map_decor"' in const
    assert "coordinator.register_capability(HOME_MAP_DECOR_CAPABILITY)" in lines
    # The op hands the iPhone's scanned rooms to the store.
    views = _VIEWS.read_text()
    assert 'scanned=ctx.payload.get("scanned")' in views


def test_the_panel_commands_use_the_library_guard() -> None:
    """The map is the home's: the rule of a save in the home's library,
    every signed-in user, checked before anything is read or written."""
    source = (_PKG_DIR / "home_map_ws.py").read_text()
    assert source.count("require_owner(hass, connection, msg, LIBRARY_OWNER_ID)") == 4
    assert "require_admin" not in source
