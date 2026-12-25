"""In-process tests for the page photo ops and WebSocket commands.

The two signed ops are pulled out of ``wa_v2_views.py`` by name, the way
``test_http_actions_ops.py`` pulls its own, and run against a real
``PageImagesStore`` over the stand-ins of ``test_page_images_store.py``. The
WebSocket commands are loaded from ``page_images_ws.py`` with stubbed Home
Assistant modules. The wire shapes the app and the panel are built against
are asserted as whole dicts, the photo tiles fields (a PNG's content type,
``kind``, ``label`` and ``entity_id``) among them.

Static checks at the bottom: the ops in the dispatch table, and setup
building the store, hooking the sweep and advertising both capabilities.
"""

from __future__ import annotations
import __future__

import ast
import asyncio
import base64
import json
import struct
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from test_page_images import UUID_UPPER, jpeg, png
from test_page_images_store import ICON_UUID, Env, loaded_package, pages, tiles

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_VIEWS = _PKG_DIR / "wa_v2_views.py"
_NAMES = (
    "_page_image_refusal",
    "_op_page_image_get",
    "_op_page_image_put",
    "_op_page_image_list",
    "_op_page_image_edit_get",
    "_page_image_swapped",
    "_op_page_image_replace",
)


class _Response:
    def __init__(self, status: int, body: Any, content_type: str = "application/json") -> None:
        self.status = status
        self.body = body
        self.content_type = content_type


class _Auth:
    """The users a device may be bound to: ``admins`` are administrators."""

    def __init__(self) -> None:
        self.admins: set[str] = set()

    async def async_get_user(self, user_id: str) -> Any:
        return types.SimpleNamespace(is_active=True, is_admin=user_id in self.admins)


class _Ctx:
    def __init__(
        self,
        domain_data: Any,
        payload: dict,
        body: bytes | None = None,
        *,
        hass: Any = None,
        watch_id: str = "watch-A",
        user_id: str | None = None,
    ) -> None:
        self.domain_data = domain_data
        self.hass = hass
        self.watch_id = watch_id
        self.user_id = user_id
        self.payload = payload
        self.body = json.dumps(payload).encode() if body is None else body

    def signed_json(self, payload: dict, status: int = 200) -> _Response:
        return _Response(status, payload)

    def signed_bytes(self, data: bytes, *, status: int = 200, content_type: str = "application/octet-stream") -> _Response:
        return _Response(status, data, content_type)


def _device_may_take_item(
    secrets: Any, device_id: str, user_id: str | None, is_admin_user: bool, owners: list[str]
) -> bool:
    """A stand-in for ``panel_access.device_may_take_item``: an admin, the
    device itself, or an owner in ``secrets`` (the owners bound to the
    device's user, here a plain set)."""
    if is_admin_user or device_id in owners:
        return True
    return secrets is not None and any(owner in secrets for owner in owners)


def _ops(store_mod: Any, rules: Any, wc_mod: Any) -> dict[str, Any]:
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
        and node.targets[0].id.startswith("_PAGE_IMAGE_")
    ]
    code = compile(
        ast.Module(body=wanted, type_ignores=[]),
        str(_VIEWS),
        "exec",
        flags=__future__.annotations.compiler_flag,
        dont_inherit=True,
    )
    namespace: dict[str, Any] = {
        "Any": Any,
        "Response": _Response,
        "PageImagesError": store_mod.PageImagesError,
        "PageImagesInvalidError": store_mod.PageImagesInvalidError,
        "PageImagesTooLargeError": store_mod.PageImagesTooLargeError,
        "PageImagesUnavailableError": store_mod.PageImagesUnavailableError,
        "PageImagesNotFoundError": store_mod.PageImagesNotFoundError,
        "decode_page_image": store_mod.decode_data,
        "decode_page_image_edit": store_mod.decode_edit,
        "page_image_content_type": rules.content_type,
        "normalize_page_image_id": rules.normalize_id,
        "copy": __import__("copy"),
        "device_may_take_item": _device_may_take_item,
        "WatchConfigStoreError": wc_mod.WatchConfigStoreError,
        "_LOGGER": __import__("logging").getLogger("test_page_images_ops"),
    }
    exec(code, namespace)  # noqa: S102
    return namespace


def _marker(*args: object, **kwargs: object) -> object:
    return args[0] if args else None


@pytest.fixture
def env(tmp_path):
    with loaded_package() as loaded:
        sys.modules["homeassistant.components"] = types.ModuleType("homeassistant.components")
        sys.modules["homeassistant.components.websocket_api"] = types.SimpleNamespace(
            ActiveConnection=type("ActiveConnection", (), {}),
            async_register_command=lambda hass, func: None,
            require_admin=lambda func: func,
            websocket_command=lambda schema: (lambda func: func),
            async_response=lambda func: func,
        )
        sys.modules["voluptuous"] = types.SimpleNamespace(
            Required=_marker, Optional=_marker, Any=_marker
        )
        base = Env(loaded, tmp_path)
        domain = types.SimpleNamespace(
            page_images_store=base.store,
            watch_config_store=base.watch_config,
            widget_secret_store=set(),
        )
        yield types.SimpleNamespace(
            base=base,
            store=base.store,
            ops=_ops(loaded.store_mod, loaded.rules, loaded.wc_mod),
            auth=_Auth(),
            ws=loaded.load("page_images_ws"),
            domain=domain,
            hass=types.SimpleNamespace(data={"wrist_assistant": domain}),
        )


def op(env, name: str, payload: dict, body: bytes | None = None, **ctx: Any) -> _Response:
    hass = types.SimpleNamespace(auth=env.auth)
    return asyncio.run(env.ops[name](_Ctx(env.domain, payload, body, hass=hass, **ctx)))


def b64(data: bytes) -> str:
    return base64.b64encode(data).decode()


# ── page_image_get ───────────────────────────────────────────────────────


def test_get_answers_the_jpeg_bytes(env) -> None:
    data = jpeg(120, 80)
    asyncio.run(env.store.async_put(UUID_UPPER, data))
    reply = op(env, "_op_page_image_get", {"image_id": UUID_UPPER.lower()})
    assert (reply.status, reply.content_type, reply.body) == (200, "image/jpeg", data)


def test_get_answers_a_built_in_photo(env) -> None:
    reply = op(env, "_op_page_image_get", {"image_id": "preset_snow_twilight"})
    assert reply.status == 200 and reply.content_type == "image/jpeg"
    assert reply.body == (_PKG_DIR / "page_image_presets" / "preset_snow_twilight.jpg").read_bytes()


@pytest.mark.parametrize(
    ("payload", "status", "code"),
    [
        ({"image_id": UUID_UPPER}, 404, "not_found"),
        ({"image_id": "preset_stars"}, 400, "invalid"),
        ({}, 400, "invalid"),
    ],
)
def test_get_refusals(env, payload, status, code) -> None:
    reply = op(env, "_op_page_image_get", payload)
    assert reply.status == status
    assert reply.body["ok"] is False and reply.body["error"] == code
    assert set(reply.body) == {"ok", "error", "message"}


# ── page_image_put ───────────────────────────────────────────────────────


def test_put_stores_then_says_exists(env) -> None:
    data = jpeg(200, 300)
    reply = op(env, "_op_page_image_put", {"image_id": UUID_UPPER, "data": b64(data)})
    assert (reply.status, reply.body) == (200, {"ok": True, "status": "stored"})
    again = op(env, "_op_page_image_put", {"image_id": UUID_UPPER, "data": b64(jpeg(50, 50))})
    assert again.body == {"ok": True, "status": "exists"}
    assert op(env, "_op_page_image_get", {"image_id": UUID_UPPER}).body == data


def test_put_of_a_built_in_id_is_exists(env) -> None:
    reply = op(env, "_op_page_image_put", {"image_id": "preset_fern", "data": b64(jpeg())})
    assert reply.body == {"ok": True, "status": "exists"}
    assert env.base.files() == []


@pytest.mark.parametrize(
    ("payload", "status", "code"),
    [
        ({"image_id": "nope", "data": b64(jpeg())}, 400, "invalid"),
        ({"image_id": UUID_UPPER}, 400, "invalid"),
        ({"image_id": UUID_UPPER, "data": "%%%"}, 400, "invalid"),
        ({"image_id": UUID_UPPER, "data": b64(b"GIF89a" + bytes(32))}, 400, "invalid"),
        ({"image_id": UUID_UPPER, "data": b64(jpeg(4000, 10))}, 400, "invalid"),
        ({"image_id": UUID_UPPER, "data": b64(jpeg() + bytes(256 * 1024))}, 413, "too_large"),
    ],
)
def test_put_refusals(env, payload, status, code) -> None:
    reply = op(env, "_op_page_image_put", payload)
    assert reply.status == status
    assert reply.body["ok"] is False and reply.body["error"] == code
    assert env.base.files() == []


def test_a_put_body_over_the_cap_is_refused_before_it_is_read(env) -> None:
    reply = op(env, "_op_page_image_put", {}, body=b"x" * (1800 * 1024 + 1))
    assert reply.status == 413 and reply.body["error"] == "too_large"


def test_a_put_at_the_photo_cap_fits_the_body_cap(env) -> None:
    data = jpeg()
    data = data[:-2] + bytes(256 * 1024 - len(data)) + b"\xff\xd9"
    reply = op(env, "_op_page_image_put", {"image_id": UUID_UPPER, "data": b64(data)})
    assert reply.body == {"ok": True, "status": "stored"}


def test_put_when_full_is_a_409(env, monkeypatch) -> None:
    monkeypatch.setattr(env.base.loaded.store_mod, "MAX_CUSTOM_IMAGES", 0)
    reply = op(env, "_op_page_image_put", {"image_id": UUID_UPPER, "data": b64(jpeg())})
    assert reply.status == 409 and reply.body["error"] == "full"


def test_put_of_a_tile_photo_then_get_answers_the_png(env) -> None:
    data = png(256, 200)
    reply = op(
        env,
        "_op_page_image_put",
        {
            "image_id": ICON_UUID.lower(),
            "data": b64(data),
            "kind": "icon",
            "label": "Desk lamp",
            "entity_id": "light.desk_lamp",
        },
    )
    assert (reply.status, reply.body) == (200, {"ok": True, "status": "stored"})
    entry = env.store.entry(ICON_UUID)
    assert (entry["format"], entry["kind"], entry["label"], entry["entity_id"]) == (
        "png", "icon", "Desk lamp", "light.desk_lamp"
    )
    got = op(env, "_op_page_image_get", {"image_id": ICON_UUID})
    assert (got.status, got.content_type, got.body) == (200, "image/png", data)


def test_put_with_null_details_is_a_plain_background(env) -> None:
    reply = op(
        env,
        "_op_page_image_put",
        {"image_id": UUID_UPPER, "data": b64(jpeg()), "kind": None, "label": None, "entity_id": None},
    )
    assert reply.body == {"ok": True, "status": "stored"}
    entry = env.store.entry(UUID_UPPER)
    assert (entry["kind"], entry["label"], entry["entity_id"]) == ("background", None, None)


@pytest.mark.parametrize(
    "details",
    [
        {"kind": "photo"},
        {"kind": 2},
        {"label": "x" * 61},
        {"label": ["Lamp"]},
        {"entity_id": "desk lamp"},
        {"entity_id": 3},
    ],
)
def test_put_refuses_bad_details(env, details) -> None:
    reply = op(env, "_op_page_image_put", {"image_id": ICON_UUID, "data": b64(png()), **details})
    assert reply.status == 400 and reply.body["error"] == "invalid"
    assert env.base.files() == []


@pytest.mark.parametrize(
    ("data", "status", "code"),
    [
        (png(8, 8), 400, "invalid"),
        (png()[:12] + b"IDAT" + png()[16:], 400, "invalid"),
        (png(pad=256 * 1024), 413, "too_large"),
    ],
)
def test_put_refuses_a_bad_png(env, data, status, code) -> None:
    reply = op(env, "_op_page_image_put", {"image_id": ICON_UUID, "data": b64(data), "kind": "icon"})
    assert reply.status == status and reply.body["error"] == code
    assert env.base.files() == []


def test_a_put_with_details_at_the_photo_cap_fits_the_body_cap(env) -> None:
    base = len(png())
    data = png(pad=256 * 1024 - base - 12)
    assert len(data) == 256 * 1024
    payload = {
        "image_id": ICON_UUID,
        "data": b64(data),
        "kind": "icon",
        "label": "x" * 60,
        "entity_id": "switch." + "x" * 200,
    }
    assert len(json.dumps(payload)) < 360 * 1024
    assert op(env, "_op_page_image_put", payload).body == {"ok": True, "status": "stored"}


# ── page_image_list ──────────────────────────────────────────────────────

LAMP_UUID = "11111111-2222-4333-8444-555555555555"
FAN_UUID = "66666666-7777-4888-8999-AAAAAAAAAAAA"


def _three_photos(env) -> None:
    """A background, then a lamp photo, then an unnamed fan photo, an hour
    apart, so newest first is fan, lamp."""
    asyncio.run(env.store.async_put(UUID_UPPER, jpeg()))
    env.base.advance(hours=1)
    asyncio.run(env.store.async_put(LAMP_UUID, png(), kind="icon", label="Desk lamp", entity_id="light.desk_lamp"))
    env.base.advance(hours=1)
    asyncio.run(env.store.async_put(FAN_UUID, png(240, 240), kind="icon"))


def test_list_answers_only_icon_photos_newest_first(env) -> None:
    _three_photos(env)
    reply = op(env, "_op_page_image_list", {})
    assert reply.status == 200
    assert reply.body == {
        "images": [
            {"image_id": FAN_UUID, "kind": "icon", "format": "png", "updated_at": "2026-10-05T14:00:00Z"},
            {
                "image_id": LAMP_UUID,
                "kind": "icon",
                "label": "Desk lamp",
                "entity_id": "light.desk_lamp",
                "format": "png",
                "updated_at": "2026-10-05T13:00:00Z",
            },
        ]
    }


def test_list_of_an_empty_store(env) -> None:
    assert op(env, "_op_page_image_list", {}).body == {"images": []}


def test_list_filters_by_entity_ids(env) -> None:
    _three_photos(env)
    only = op(env, "_op_page_image_list", {"entity_ids": ["light.desk_lamp", "fan.desk"]}).body
    assert [i["image_id"] for i in only["images"]] == [LAMP_UUID]
    assert op(env, "_op_page_image_list", {"entity_ids": []}).body == {"images": []}
    # Null is the same as no filter.
    everything = op(env, "_op_page_image_list", {"entity_ids": None}).body
    assert [i["image_id"] for i in everything["images"]] == [FAN_UUID, LAMP_UUID]


@pytest.mark.parametrize("entity_ids", ["light.desk_lamp", [3], {"light.desk_lamp": True}, [None]])
def test_list_refuses_a_bad_filter(env, entity_ids) -> None:
    reply = op(env, "_op_page_image_list", {"entity_ids": entity_ids})
    assert reply.status == 400
    assert reply.body["ok"] is False and reply.body["error"] == "invalid"


def test_list_of_a_damaged_index_is_unavailable(env) -> None:
    env.store._load_failed = True
    reply = op(env, "_op_page_image_list", {})
    assert reply.status == 503 and reply.body["error"] == "unavailable"


def test_every_op_is_unavailable_with_no_store(env) -> None:
    env.domain.page_images_store = None
    for name, payload in (
        ("_op_page_image_get", {"image_id": "preset_fern"}),
        ("_op_page_image_put", {"image_id": UUID_UPPER, "data": b64(jpeg())}),
        ("_op_page_image_list", {}),
    ):
        reply = op(env, name, payload)
        assert reply.status == 503 and reply.body["error"] == "unavailable"


# ── WebSocket ────────────────────────────────────────────────────────────


class _Connection:
    def __init__(self) -> None:
        self.results: dict[int, Any] = {}
        self.errors: list[tuple[int, str, str]] = []

    def send_result(self, msg_id: int, payload: Any) -> None:
        self.results[msg_id] = payload

    def send_error(self, msg_id: int, code: str, message: str) -> None:
        self.errors.append((msg_id, code, message))


def ws_call(env, command, **msg) -> _Connection:
    connection = _Connection()
    result = command(env.hass, connection, {"id": 1, **msg})
    if asyncio.iscoroutine(result):
        asyncio.run(result)
    return connection


def test_ws_upload_list_get_delete(env) -> None:
    data = jpeg(160, 90)
    uploaded = ws_call(env, env.ws.ws_page_images_upload, data=b64(data)).results[1]
    image_id = uploaded["image_id"]
    assert uploaded == {"image_id": image_id, "width": 160, "height": 90, "bytes": len(data)}
    assert image_id == image_id.upper()

    listed = ws_call(env, env.ws.ws_page_images_list).results[1]
    assert set(listed) == {"presets", "images"}
    assert len(listed["presets"]) == 15
    assert all(set(p) == {"id", "name", "width", "height"} for p in listed["presets"])
    assert listed["images"] == [
        {
            "id": image_id,
            "width": 160,
            "height": 90,
            "bytes": len(data),
            "added_at": "2026-10-05T12:00:00Z",
            "used_by": [],
            "format": "jpeg",
            "kind": "background",
            "label": None,
            "entity_id": None,
            "has_edit": False,
        }
    ]

    got = ws_call(env, env.ws.ws_page_images_get, image_id=image_id.lower()).results[1]
    assert got == {"image_id": image_id, "content_type": "image/jpeg", "data": b64(data)}

    deleted = ws_call(env, env.ws.ws_page_images_delete, image_id=image_id).results[1]
    assert deleted == {"image_id": image_id}
    assert ws_call(env, env.ws.ws_page_images_list).results[1]["images"] == []


def test_ws_get_of_a_built_in_photo(env) -> None:
    got = ws_call(env, env.ws.ws_page_images_get, image_id="preset_dark_rock").results[1]
    assert got["image_id"] == "preset_dark_rock"
    assert base64.b64decode(got["data"]) == (_PKG_DIR / "page_image_presets" / "preset_dark_rock.jpg").read_bytes()


def test_ws_upload_of_the_same_bytes_answers_the_same_id(env) -> None:
    first = ws_call(env, env.ws.ws_page_images_upload, data=b64(jpeg())).results[1]
    second = ws_call(env, env.ws.ws_page_images_upload, data=b64(jpeg())).results[1]
    assert first == second


def test_ws_refusals(env) -> None:
    image_id = ws_call(env, env.ws.ws_page_images_upload, data=b64(jpeg())).results[1]["image_id"]
    env.base.put_pages("watch-A", pages(image_id))
    cases = [
        (env.ws.ws_page_images_upload, {"data": "%%%"}, "invalid"),
        (env.ws.ws_page_images_upload, {"data": b64(b"\x89PNG\r\n\x1a\n")}, "invalid"),
        (env.ws.ws_page_images_upload, {"data": b64(jpeg() + bytes(256 * 1024))}, "too_large"),
        (env.ws.ws_page_images_get, {"image_id": "preset_stars"}, "invalid"),
        (env.ws.ws_page_images_get, {"image_id": UUID_UPPER}, "not_found"),
        (env.ws.ws_page_images_delete, {"image_id": image_id}, "in_use"),
        (env.ws.ws_page_images_delete, {"image_id": "preset_waves"}, "invalid"),
        (env.ws.ws_page_images_delete, {"image_id": UUID_UPPER}, "not_found"),
    ]
    for command, msg, code in cases:
        errors = ws_call(env, command, **msg).errors
        assert [e[1] for e in errors] == [code], (command.__name__, msg)
    listed = ws_call(env, env.ws.ws_page_images_list).results[1]
    assert listed["images"][0]["used_by"] == ["watch-A"]


def test_ws_upload_of_an_icon_photo_list_get_and_tile_use(env) -> None:
    data = png(300, 240)
    uploaded = ws_call(
        env,
        env.ws.ws_page_images_upload,
        data=b64(data),
        kind="icon",
        label=" Coffee machine ",
        entity_id="switch.coffee",
    ).results[1]
    image_id = uploaded["image_id"]
    assert uploaded == {"image_id": image_id, "width": 300, "height": 240, "bytes": len(data)}
    env.base.put_pages("watch-A", tiles(image_id))

    [listed] = ws_call(env, env.ws.ws_page_images_list).results[1]["images"]
    assert listed == {
        "id": image_id,
        "width": 300,
        "height": 240,
        "bytes": len(data),
        "added_at": "2026-10-05T12:00:00Z",
        "used_by": ["watch-A"],
        "format": "png",
        "kind": "icon",
        "label": "Coffee machine",
        "entity_id": "switch.coffee",
        "has_edit": False,
    }

    got = ws_call(env, env.ws.ws_page_images_get, image_id=image_id).results[1]
    assert got == {"image_id": image_id, "content_type": "image/png", "data": b64(data)}

    [(_, code, message)] = ws_call(env, env.ws.ws_page_images_delete, image_id=image_id).errors
    assert code == "in_use" and "watch-A" in message


@pytest.mark.parametrize(
    "details",
    [{"kind": "sticker"}, {"label": "y" * 61}, {"entity_id": "Lamp"}, {"entity_id": "light."}],
)
def test_ws_upload_refuses_bad_details(env, details) -> None:
    [(_, code, _m)] = ws_call(env, env.ws.ws_page_images_upload, data=b64(png()), **details).errors
    assert code == "invalid"
    assert env.base.files() == []


def test_ws_upload_of_a_bad_png(env) -> None:
    for data, code in (
        (png(2000, 20), "invalid"),
        (png()[:8] + struct.pack(">I", 12) + png()[12:], "invalid"),
        (png(pad=256 * 1024), "too_large"),
    ):
        [(_, got, _m)] = ws_call(env, env.ws.ws_page_images_upload, data=b64(data)).errors
        assert got == code


def test_ws_upload_when_full(env, monkeypatch) -> None:
    monkeypatch.setattr(env.base.loaded.store_mod, "MAX_CUSTOM_IMAGES", 0)
    [(_, code, _m)] = ws_call(env, env.ws.ws_page_images_upload, data=b64(jpeg())).errors
    assert code == "full"


def test_ws_commands_are_unavailable_without_the_integration(env) -> None:
    env.hass.data = {}
    for command, msg in (
        (env.ws.ws_page_images_list, {}),
        (env.ws.ws_page_images_get, {"image_id": "preset_fern"}),
        (env.ws.ws_page_images_upload, {"data": b64(jpeg())}),
        (env.ws.ws_page_images_delete, {"image_id": UUID_UPPER}),
    ):
        [(_, code, _m)] = ws_call(env, command, **msg).errors
        assert code == "unavailable"


# ── edit packs (tile_photo_edit) ─────────────────────────────────────────

PACK = b"WAED" + bytes(range(256)) * 8
NEW_UUID = "BBBBBBBB-CCCC-4DDD-8EEE-FFFFFFFFFFFF"


def _put_icon(env, image_id: str, **extra: Any) -> _Response:
    return op(
        env,
        "_op_page_image_put",
        {"image_id": image_id, "data": b64(png()), "kind": "icon", "entity_id": "light.desk_lamp", **extra},
    )


def test_put_with_an_edit_pack_then_edit_get_answers_it(env) -> None:
    assert _put_icon(env, ICON_UUID, edit=b64(PACK)).body == {"ok": True, "status": "stored"}
    got = op(env, "_op_page_image_edit_get", {"image_id": ICON_UUID.lower()})
    assert (got.status, got.content_type, got.body) == (200, "application/octet-stream", PACK)
    [listed] = op(env, "_op_page_image_list", {}).body["images"]
    assert listed["has_edit"] is True
    [row] = env.store.list()["images"]
    assert row["has_edit"] is True


def test_the_list_says_which_photos_a_page_names(env) -> None:
    _three_photos(env)
    env.base.put_pages("watch-A", tiles(LAMP_UUID.lower(), None))
    rows = {i["image_id"]: i for i in op(env, "_op_page_image_list", {}).body["images"]}
    assert rows[LAMP_UUID]["in_use"] is True
    assert "in_use" not in rows[FAN_UUID]


def test_a_photo_without_a_pack_lists_no_has_edit(env) -> None:
    assert _put_icon(env, ICON_UUID, edit=None).body == {"ok": True, "status": "stored"}
    [listed] = op(env, "_op_page_image_list", {}).body["images"]
    assert "has_edit" not in listed


@pytest.mark.parametrize(
    ("edit", "status", "code"),
    [
        ("%%%", 400, "invalid"),
        (b64(b"NOPE" + bytes(8)), 400, "invalid"),
        (3, 400, "invalid"),
        (b64(b"WAED" + bytes(1024 * 1024)), 413, "too_large"),
    ],
)
def test_put_refuses_a_bad_edit_pack(env, edit, status, code) -> None:
    reply = _put_icon(env, ICON_UUID, edit=edit)
    assert reply.status == status and reply.body["error"] == code
    assert env.base.files() == []


def test_a_put_with_a_pack_at_the_cap_fits_the_body_cap(env) -> None:
    base = len(png())
    data = png(pad=256 * 1024 - base - 12)
    pack = b"WAED" + bytes(1024 * 1024 - 4)
    payload = {
        "image_id": ICON_UUID,
        "data": b64(data),
        "kind": "icon",
        "label": "x" * 60,
        "entity_id": "switch." + "x" * 200,
        "edit": b64(pack),
    }
    assert len(json.dumps(payload)) < 1800 * 1024
    assert op(env, "_op_page_image_put", payload).body == {"ok": True, "status": "stored"}
    assert op(env, "_op_page_image_edit_get", {"image_id": ICON_UUID}).body == pack


@pytest.mark.parametrize(
    ("payload", "status", "code"),
    [
        ({"image_id": ICON_UUID}, 404, "not_found"),
        ({"image_id": "nope"}, 400, "invalid"),
        ({}, 400, "invalid"),
    ],
)
def test_edit_get_refusals(env, payload, status, code) -> None:
    reply = op(env, "_op_page_image_edit_get", payload)
    assert reply.status == status and reply.body["error"] == code
    assert set(reply.body) == {"ok", "error", "message"}


def test_edit_get_of_a_photo_with_no_pack_is_not_found(env) -> None:
    _put_icon(env, ICON_UUID)
    reply = op(env, "_op_page_image_edit_get", {"image_id": ICON_UUID})
    assert reply.status == 404 and reply.body["error"] == "not_found"


def _pages_with(*photo_ids: str | None) -> dict[str, Any]:
    """Two pages: tiles naming ``photo_ids`` on the first, and one more tile
    naming the first id on the second."""
    document = tiles(*photo_ids)
    document["pages"].append(
        {"id": "p1", "items": [{"id": "u0", "entityId": "light.desk_lamp", "iconPhotoId": photo_ids[0]}]}
    )
    return document


def _icon_ids(env, owner: str) -> list[str | None]:
    record = env.base.watch_config.get(owner, "pages")
    return [item.get("iconPhotoId") for page in record.document["pages"] for item in page.get("items", [])]


def test_replace_moves_every_tile_of_every_owner_the_device_may_change(env) -> None:
    _put_icon(env, ICON_UUID)
    _put_icon(env, NEW_UUID)
    env.base.put_pages("watch-A", _pages_with(ICON_UUID.lower(), None, FAN_UUID))
    env.base.put_pages("watch-B", _pages_with(ICON_UUID))
    env.base.put_pages("watch-C", _pages_with(ICON_UUID))
    env.base.put_pages("watch-D", _pages_with(FAN_UUID))
    # watch-A signs; watch-B is bound to the same user, watch-C is not.
    env.domain.widget_secret_store = {"watch-B"}
    revisions = {o: env.base.watch_config.get(o, "pages").revision for o in ("watch-A", "watch-B", "watch-C", "watch-D")}

    reply = op(env, "_op_page_image_replace", {"image_id": ICON_UUID, "with": NEW_UUID.lower()})

    assert (reply.status, reply.body) == (200, {"ok": True, "tiles": 4, "owners": 2, "skipped": 1})
    assert _icon_ids(env, "watch-A") == [NEW_UUID, None, FAN_UUID, NEW_UUID]
    assert _icon_ids(env, "watch-B") == [NEW_UUID, NEW_UUID]
    assert _icon_ids(env, "watch-C") == [ICON_UUID, ICON_UUID]
    assert _icon_ids(env, "watch-D") == [FAN_UUID, FAN_UUID]
    for owner in ("watch-A", "watch-B"):
        record = env.base.watch_config.get(owner, "pages")
        assert record.revision > revisions[owner]
        assert record.updated_by == "panel"
    for owner in ("watch-C", "watch-D"):
        assert env.base.watch_config.get(owner, "pages").revision == revisions[owner]
    # The new photo is in use now; the old one only by watch-C.
    used = {row["id"]: row["used_by"] for row in env.store.list()["images"]}
    assert used[NEW_UUID] == ["watch-A", "watch-B"]
    assert used[ICON_UUID] == ["watch-C"]


def test_replace_by_an_admin_moves_every_owner(env) -> None:
    _put_icon(env, ICON_UUID)
    _put_icon(env, NEW_UUID)
    env.base.put_pages("watch-B", _pages_with(ICON_UUID))
    env.base.put_pages("watch-C", _pages_with(ICON_UUID))
    env.auth.admins.add("user-1")
    reply = op(env, "_op_page_image_replace", {"image_id": ICON_UUID, "with": NEW_UUID}, user_id="user-1")
    assert reply.body == {"ok": True, "tiles": 4, "owners": 2, "skipped": 0}


def test_replace_reaches_an_ipads_own_page(env) -> None:
    """The gate for a panel from before iPad pages is no gate for this one."""
    _put_icon(env, ICON_UUID)
    _put_icon(env, NEW_UUID)
    wc = env.base.watch_config
    wc._is_iphone = wc._is_ipad = lambda owner: owner == "watch-A"
    pages = _pages_with(ICON_UUID)
    pages["pages"][0]["columns"] = 36
    env.base.put_pages("watch-A", pages)
    reply = op(env, "_op_page_image_replace", {"image_id": ICON_UUID, "with": NEW_UUID})
    assert reply.body == {"ok": True, "tiles": 2, "owners": 1, "skipped": 0}
    assert [page.get("columns") for page in wc.get("watch-A", "pages").document["pages"]] == [36, None]


def test_replace_with_no_tile_naming_the_photo_changes_nothing(env) -> None:
    _put_icon(env, NEW_UUID)
    env.base.put_pages("watch-A", _pages_with(FAN_UUID))
    revision = env.base.watch_config.get("watch-A", "pages").revision
    reply = op(env, "_op_page_image_replace", {"image_id": ICON_UUID, "with": NEW_UUID})
    assert reply.body == {"ok": True, "tiles": 0, "owners": 0, "skipped": 0}
    assert env.base.watch_config.get("watch-A", "pages").revision == revision


def test_a_refused_save_is_skipped_and_never_fails_the_replace(env, monkeypatch) -> None:
    _put_icon(env, ICON_UUID)
    _put_icon(env, NEW_UUID)
    env.base.put_pages("watch-A", _pages_with(ICON_UUID))
    wc = env.base.watch_config

    def refuse(*_args: Any, **_kwargs: Any) -> None:
        raise env.base.loaded.wc_mod.WatchConfigValidationError("refused")

    monkeypatch.setattr(wc, "panel_save", refuse)
    reply = op(env, "_op_page_image_replace", {"image_id": ICON_UUID, "with": NEW_UUID})
    assert reply.body == {"ok": True, "tiles": 0, "owners": 0, "skipped": 1}
    assert _icon_ids(env, "watch-A") == [ICON_UUID, ICON_UUID]


@pytest.mark.parametrize(
    ("payload", "status", "code"),
    [
        ({"image_id": ICON_UUID, "with": ICON_UUID.lower()}, 400, "invalid"),
        ({"image_id": "nope", "with": NEW_UUID}, 400, "invalid"),
        ({"image_id": ICON_UUID}, 400, "invalid"),
        ({"image_id": ICON_UUID, "with": FAN_UUID}, 404, "not_found"),
    ],
)
def test_replace_refusals(env, payload, status, code) -> None:
    _put_icon(env, ICON_UUID)
    _put_icon(env, NEW_UUID)
    env.base.put_pages("watch-A", _pages_with(ICON_UUID))
    reply = op(env, "_op_page_image_replace", payload)
    assert reply.status == status and reply.body["error"] == code
    assert set(reply.body) == {"ok", "error", "message"}
    assert _icon_ids(env, "watch-A") == [ICON_UUID, ICON_UUID]


def test_replace_without_the_store_is_unavailable(env) -> None:
    env.domain.page_images_store = None
    reply = op(env, "_op_page_image_replace", {"image_id": ICON_UUID, "with": NEW_UUID})
    assert reply.status == 503 and reply.body["error"] == "unavailable"
    reply = op(env, "_op_page_image_edit_get", {"image_id": ICON_UUID})
    assert reply.status == 503 and reply.body["error"] == "unavailable"


# ── static ───────────────────────────────────────────────────────────────


def test_the_two_ops_are_in_the_dispatch_table() -> None:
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
    assert table["page_image_get"] == "_op_page_image_get"
    assert table["page_image_put"] == "_op_page_image_put"
    assert table["page_image_list"] == "_op_page_image_list"
    assert table["page_image_edit_get"] == "_op_page_image_edit_get"
    assert table["page_image_replace"] == "_op_page_image_replace"


def test_setup_builds_the_store_hooks_the_sweep_and_advertises() -> None:
    init = (_PKG_DIR / "__init__.py").read_text()
    const = (_PKG_DIR / "const.py").read_text()
    for expected in (
        'pages=lambda: watch_config_store.documents("pages")',
        # The history, plus the library's pages no device picks.
        "history=watch_config_store.page_photo_history,",
        "await page_images_store.async_load()",
        "await page_images_store.async_start()",
        "watch_config_store.async_add_listener(page_images_store.pages_changed)",
        "page_images_store=page_images_store,",
        "register_capability(PAGE_IMAGES_CAPABILITY)",
        "register_capability(TILE_PHOTOS_CAPABILITY)",
        "register_capability(TILE_PHOTO_LIST_CAPABILITY)",
        "register_capability(TILE_PHOTO_EDIT_CAPABILITY)",
        "async_register_page_images_commands(hass)",
        # Listed among the stores unload writes out and stops.
        '"page_images_store",',
    ):
        assert expected in init, expected
    # Removing the integration keeps the photos, as it keeps every file.
    assert "await PageImagesStore(hass).async_remove()" not in init
    assert 'PAGE_IMAGES_CAPABILITY = "page_images"' in const
    assert 'TILE_PHOTOS_CAPABILITY = "tile_photos"' in const
    assert 'TILE_PHOTO_LIST_CAPABILITY = "tile_photo_list"' in const
    assert 'TILE_PHOTO_EDIT_CAPABILITY = "tile_photo_edit"' in const
    # Registered right beside page_images, the list right after tile_photos.
    lines = [line.strip() for line in init.splitlines() if "register_capability(" in line]
    photos = lines.index("coordinator.register_capability(TILE_PHOTOS_CAPABILITY)")
    assert photos > lines.index("coordinator.register_capability(PAGE_IMAGES_CAPABILITY)")
    assert lines[photos + 1] == "coordinator.register_capability(TILE_PHOTO_LIST_CAPABILITY)"
    assert lines[photos + 2] == "coordinator.register_capability(TILE_PHOTO_EDIT_CAPABILITY)"
    assert 'PAGE_IMAGES_STORAGE_KEY = "wrist_assistant.page_images"' in const


# ── an Android phone and a Wear OS watch ─────────────────────────────────
#
# The photo ops are open to any paired device and read only the signer's
# id and user, so the Android apps' Photo Icons maker (an Android phone)
# stores, lists, edits again and replaces as the iPhone's does, and a Wear
# OS watch reads the list. Replace runs with the real
# ``panel_access.device_may_take_item`` here: it reads each owner's bound
# user, never the platform.


def _real_device_may_take_item() -> Any:
    source = _PKG_DIR / "panel_access.py"
    tree = ast.parse(source.read_text(), filename=str(source))
    wanted = ("_device_shares_user", "device_may_take_item")
    nodes = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in wanted]
    assert len(nodes) == len(wanted)
    namespace: dict[str, Any] = {"Any": Any, "LIBRARY_OWNER_ID": "library"}
    exec(  # noqa: S102
        compile(ast.Module(body=nodes, type_ignores=[]), str(source), "exec", flags=__future__.annotations.compiler_flag, dont_inherit=True),
        namespace,
    )
    return namespace["device_may_take_item"]


class _PlatformSecrets(dict):
    """The secret store's entries as the ops read them: kind, platform, the
    bound user and the old phone link."""

    def add(self, device_id: str, kind: str, platform: str, user_id: str | None) -> None:
        self[device_id] = types.SimpleNamespace(
            device_kind=kind, platform=platform, user_id=user_id, owner_iphone_id=None
        )


PIXEL = "pixel-1"
WEAR = "wear-1"


def _android_home(env) -> None:
    secrets = _PlatformSecrets()
    secrets.add(PIXEL, "iphone", "android", "anna")
    secrets.add(WEAR, "watch", "wearos", "anna")
    secrets.add("watch-B", "watch", "watchos", "ben")
    env.domain.widget_secret_store = secrets
    env.ops["device_may_take_item"] = _real_device_may_take_item()


def test_an_android_phone_puts_an_icon_with_its_edit_pack_and_reads_it_back(env) -> None:
    _android_home(env)
    reply = _put_icon_as(env, PIXEL, ICON_UUID, edit=b64(PACK))
    assert (reply.status, reply.body) == (200, {"ok": True, "status": "stored"})
    for watch_id in (PIXEL, WEAR):
        [listed] = op(env, "_op_page_image_list", {}, watch_id=watch_id, user_id="anna").body["images"]
        assert listed["image_id"] == ICON_UUID and listed["has_edit"] is True
        assert listed["entity_id"] == "light.desk_lamp"
    got = op(env, "_op_page_image_edit_get", {"image_id": ICON_UUID}, watch_id=PIXEL, user_id="anna")
    assert (got.status, got.content_type, got.body) == (200, "application/octet-stream", PACK)
    # The photo itself, as a Wear watch fetches it for a tile.
    photo = op(env, "_op_page_image_get", {"image_id": ICON_UUID}, watch_id=WEAR, user_id="anna")
    assert (photo.status, photo.content_type) == (200, "image/png")


def test_an_android_phone_s_pack_is_held_to_the_same_contract(env) -> None:
    """``WAED`` first and at most 1 MiB, whichever app made it."""
    _android_home(env)
    bad = _put_icon_as(env, PIXEL, ICON_UUID, edit=b64(b"NOPE" + bytes(8)))
    assert (bad.status, bad.body["error"]) == (400, "invalid")
    big = _put_icon_as(env, PIXEL, ICON_UUID, edit=b64(b"WAED" + bytes(1024 * 1024)))
    assert (big.status, big.body["error"]) == (413, "too_large")
    assert env.base.files() == []


def test_an_android_phone_replaces_its_own_and_its_wear_watch_s_tiles(env) -> None:
    _android_home(env)
    _put_icon_as(env, PIXEL, ICON_UUID)
    _put_icon_as(env, PIXEL, NEW_UUID)
    env.base.put_pages(PIXEL, _pages_with(ICON_UUID))
    env.base.put_pages(WEAR, _pages_with(ICON_UUID, FAN_UUID))
    # Another person's watch, with pages of its own, keeps its tiles.
    env.base.put_pages("watch-B", _own_pages("b", ICON_UUID))
    reply = op(env, "_op_page_image_replace", {"image_id": ICON_UUID, "with": NEW_UUID}, watch_id=PIXEL, user_id="anna")
    assert (reply.status, reply.body) == (200, {"ok": True, "tiles": 4, "owners": 2, "skipped": 1})
    assert _icon_ids(env, PIXEL) == [NEW_UUID, NEW_UUID]
    assert _icon_ids(env, WEAR) == [NEW_UUID, FAN_UUID, NEW_UUID]
    assert _icon_ids(env, "watch-B") == [ICON_UUID, ICON_UUID]


def _own_pages(prefix: str, *photo_ids: str | None) -> dict[str, Any]:
    """`_pages_with` under page and tile ids of the owner's own, so no page
    is one the library links to another owner's."""
    document = _pages_with(*photo_ids)
    for page in document["pages"]:
        page["id"] = f"{prefix}-{page['id']}"
        for item in page["items"]:
            item["id"] = f"{prefix}-{item['id']}"
    return document


def _put_icon_as(env, watch_id: str, image_id: str, **extra: Any) -> _Response:
    return op(
        env,
        "_op_page_image_put",
        {"image_id": image_id, "data": b64(png()), "kind": "icon", "entity_id": "light.desk_lamp", **extra},
        watch_id=watch_id,
        user_id="anna",
    )
