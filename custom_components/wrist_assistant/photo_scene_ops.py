"""The signed ops of a photo you can control, and the panel's two commands.

What a scene is, is in ``photo_scene.py``; the lamps one at a time in
``photo_lamps.py``. Every reply has ``ok``, and a refusal is ``{"ok": false,
"error", "message"}``.

- ``photo_scene_list {}``: ``{"scenes": [{"id", "name", "kind", "rev", "mine",
  "lit", "dark"?, "size", "shown"}]}``, the person's own and those on a page of
  the device. ``shown`` says whether any page has it.
- ``photo_scene_get {"id", "have"?, "mark"?}``: ``{"scene", "rev", "mark",
  "mine"}``, or ``{"unchanged": true, "rev"}`` when ``have`` is that revision and
  ``mark`` the one that came with it.
- ``photo_scene_put {"scene", "base"}``: ``{"rev", "mark"}``; ``conflict`` names the
  ``rev`` there is, ``no_picture`` the ``pictures`` that did not arrive.
- ``photo_scene_picture {"id", "picture"}``: the JPEG's bytes.
- ``photo_scene_picture_put {"id", "data", "light"?: true}``: ``{"picture"}``, its
  name. Sent before the scene that names it.
- ``photo_scene_remove {"id"}``.
- ``photo_scene_place {"id", "as": "tile" | "page", "page_id"?, "crop"?,
  "owner_id"? | "owner_watch_id"?, "device_kind"?}``: ``{"page_id", "already",
  "pages_revision", "free_plan_note"}``. On the phone's own pages, or as its page
  editor does on another device of the person. ``page_id`` is the page the tile
  goes on. ``crop`` is the part a watch shows.
- ``photo_lamps``: see ``photo_lamps.py``.

A device reads a scene that is its person's, or that is on one of its pages; of
somebody else's it gets only the spots it may read. Only who made it changes it,
and a photo whose maker was removed nobody but an administrator, in the panel.
While the home's list of photos is lost, one that is not in it is
``unavailable`` and not ``not_found``: the device keeps what it has.

The panel has ``wrist_assistant/photo_scenes/get`` (every scene) and ``wrist_assistant/photo_scenes/picture``, for administrators, and
``.../remove``.
"""

from __future__ import annotations

import base64
import copy
from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN
from .library import PAD_LOOK, is_one_picture, new_item_id
from .map_page import _PAGE_KEYS as _MAP_PAGE_KEYS
from .page_editor_ops import _Call, _Refused
from .page_keys import with_required
from .page_links import listed_page_ids
from .photo_scene import (
    PhotoSceneError,
    check_crop,
    entities_of,
    holds,
    mark_of,
    new_tile,
    next_row,
    tile_entity_id,
)
from .put_back import person_of
from .watch_config_store import WatchConfigStoreError

_STATUS = {
    "invalid": 400,
    "too_large": 413,
    "not_permitted": 403,
    "not_yours": 403,
    "not_an_iphone": 403,
    "not_found": 404,
    "unavailable": 503,
}


def _refused(ctx: Any, code: str, message: str, **more: Any) -> Any:
    return ctx.signed_json({"ok": False, "error": code, "message": message, **more}, status=_STATUS.get(code, 409))


def _op(run: Callable[[Any], Awaitable[Any]]) -> Callable[[Any], Awaitable[Any]]:
    """The handler of one op: ``run`` gives the reply beside ``ok``, or a whole
    response."""

    async def handler(ctx: Any) -> Any:
        try:
            reply = await run(ctx)
        except PhotoSceneError as err:
            return _refused(ctx, err.code, err.message, **err.more)
        except _Refused as err:
            return _refused(ctx, err.code, err.reason, **err.more)
        except WatchConfigStoreError as err:
            return _refused(ctx, err.code, err.message)
        return ctx.signed_json({"ok": True, **reply}) if isinstance(reply, dict) else reply

    handler.__name__, handler.__doc__ = run.__name__, run.__doc__
    return handler


def _part(ctx: Any, name: str) -> Any:
    held = getattr(ctx.domain_data, name, None)
    if held is None:
        raise PhotoSceneError("unavailable", "integration not ready")
    return held


async def _user(ctx: Any) -> Any:
    if ctx.user_id is None:
        return None
    user = await ctx.hass.auth.async_get_user(ctx.user_id)
    if user is None or not user.is_active:
        raise PhotoSceneError("not_permitted", "no such user")
    return user


def _may(user: Any, policy: str) -> Callable[[str], bool]:
    return lambda entity_id: user is None or bool(user.permissions.check_entity(entity_id, policy))


def _me(ctx: Any) -> str:
    return person_of(ctx.user_id, ctx.watch_id)


def _is_on_my_pages(ctx: Any, scene_id: str) -> bool:
    pages = _part(ctx, "watch_config_store")
    want = tile_entity_id(scene_id)
    return any(pages.page_with_tile(ctx.watch_id, want, ipad=ipad) is not None for ipad in (False, True))


def is_shown_to_others(hass: HomeAssistant, scene_id: str, user_id: str) -> bool:
    """Whether a device of somebody else than this user has the scene on a page.
    A device of no user, such as a wall iPad, is somebody else's. So is every one
    while the pages cannot all be read."""
    data = hass.data[DOMAIN]
    documents, is_all = data.watch_config_store.documents("pages")
    for device_id, document in documents.items():
        entry = data.widget_secret_store.get(device_id)
        if entry is None or entry.user_id == user_id:
            continue
        if any(isinstance(page, dict) and holds(page, scene_id) for page in document.get("pages") or []):
            return True
    return not is_all


def _readable(ctx: Any, scene_id: Any) -> dict[str, Any]:
    row = _part(ctx, "photo_scenes").row(scene_id)
    if row["owner"] != _me(ctx) and not _is_on_my_pages(ctx, row["scene"]["id"]):
        raise PhotoSceneError("not_found", "That photo is not there any more.")
    return row


def _head(row: dict[str, Any]) -> dict[str, Any]:
    scene = row["scene"]
    return {**{key: scene[key] for key in ("id", "name", "kind", "lit", "dark", "size") if key in scene}, "rev": row["rev"]}


@_op
async def op_list(ctx: Any) -> dict[str, Any]:
    documents, _ = _part(ctx, "watch_config_store").documents("pages")
    pages = [page for held in documents.values() for page in held.get("pages") or [] if isinstance(page, dict)]
    return {
        "scenes": [
            {**_head(row), "mine": row["owner"] == _me(ctx), "shown": any(holds(page, row["scene"]["id"]) for page in pages)}
            for row in _part(ctx, "photo_scenes").rows()
            if row["owner"] == _me(ctx) or _is_on_my_pages(ctx, row["scene"]["id"])
        ]
    }


@_op
async def op_get(ctx: Any) -> dict[str, Any]:
    from homeassistant.auth.permissions.const import POLICY_READ

    row = _readable(ctx, ctx.payload.get("id"))
    scene, mine = row["scene"], row["owner"] == _me(ctx)
    if not mine:
        may_read = _may(await _user(ctx), POLICY_READ)
        scene = {**scene, "spots": [spot for spot in scene["spots"] if all(map(may_read, entities_of(spot)))]}
    mark = mark_of(scene)
    if ctx.payload.get("have") == row["rev"] and ctx.payload.get("mark") == mark:
        return {"unchanged": True, "rev": row["rev"]}
    return {"scene": scene, "rev": row["rev"], "mark": mark, "mine": mine}


@_op
async def op_put(ctx: Any) -> dict[str, Any]:
    from homeassistant.auth.permissions.const import POLICY_READ

    may_read = _may(await _user(ctx), POLICY_READ)
    row = await _part(ctx, "photo_scenes").async_put(ctx.payload.get("scene"), ctx.payload.get("base"), _me(ctx), may_read)
    return {"rev": row["rev"], "mark": mark_of(row["scene"])}


@_op
async def op_picture(ctx: Any) -> Any:
    _readable(ctx, ctx.payload.get("id"))
    data = await _part(ctx, "photo_scenes").async_read(ctx.payload.get("id"), ctx.payload.get("picture"))
    return ctx.signed_bytes(data, content_type="image/jpeg")


@_op
async def op_picture_put(ctx: Any) -> dict[str, Any]:
    await _user(ctx)
    name = await _part(ctx, "photo_scenes").async_put_picture(
        ctx.payload.get("id"), ctx.payload.get("data"), ctx.payload.get("light") is True, _me(ctx)
    )
    return {"picture": name}


@_op
async def op_remove(ctx: Any) -> dict[str, Any]:
    await _part(ctx, "photo_scenes").async_remove(ctx.payload.get("id"), _me(ctx))
    return {}


@_op
async def op_place(ctx: Any) -> dict[str, Any]:
    """Puts the scene on a page, or on a page of its own."""
    from .notifications import is_iphone_entry

    _part(ctx, "watch_config_store")
    if not is_iphone_entry(_part(ctx, "widget_secret_store").get(ctx.watch_id)):
        raise _Refused("not_an_iphone", "Only a phone edits pages from its app.")
    user = await _user(ctx)
    call = _Call(ctx, bool(user is not None and user.is_admin))
    scene = _readable(ctx, ctx.payload.get("id"))["scene"]
    way, crop = ctx.payload.get("as"), check_crop(ctx.payload.get("crop"))
    if way not in ("tile", "page"):
        raise PhotoSceneError("invalid", "as must be tile or page")
    page_id, already = _tile_on(call, scene, crop) if way == "tile" else _own_page(call, scene, crop)
    record = call.store.get(call.owner, "pages")
    return {
        "page_id": page_id,
        "already": already,
        "pages_revision": record.revision if record is not None else 0,
        "free_plan_note": way == "page" and not already and record is not None
        and record.multiple_pages is False and len(listed_page_ids(record.document)) >= 2,
    }


def _tile_on(call: _Call, scene: dict[str, Any], crop: list[float] | None) -> tuple[str, bool]:
    held = call.store.device_page(call.owner, call.field("page_id"))
    page = held["page"]
    if crop is None and holds(page, scene["id"]):
        return page["id"], True
    if is_one_picture(page):
        raise _Refused("not_for_tiles", "That page is one picture. Pick another page.")
    _edit(call, held, {"add": [new_tile(scene, new_item_id(), held["device_kind"], next_row(page), crop)]})
    return page["id"], False


def _own_page(call: _Call, scene: dict[str, Any], crop: list[float] | None) -> tuple[str, bool]:
    kind = call.store.page_kind_for(call.owner, call.field("device_kind"))
    record = call.store.get(call.owner, "pages")
    for page in (record.document.get("pages") or []) if record is not None else []:
        if isinstance(page, dict) and page.get("photoPage") is True and holds(page, scene["id"]):
            # The page is there already. It shows the part picked now.
            _show_part(call, page["id"], scene["id"], crop)
            return page["id"], True
    return call.store.device_page_create(
        call.owner, new_item_id(), scene["name"], new_page(scene, kind, crop), device_kind=kind, updated_by=call.phone,
        may_take=call.may_take,
    )["page_id"], False


def _show_part(call: _Call, page_id: str, scene_id: str, crop: list[float] | None) -> None:
    if crop is None:
        return
    held = call.store.device_page(call.owner, page_id)
    tiles = [
        {"id": tile["id"], "set": {"photoCrop": crop}, "was": {"photoCrop": tile.get("photoCrop")}}
        for tile in held["page"]["items"]
        if holds({"items": [tile]}, scene_id) and tile.get("photoCrop") != crop
    ]
    if tiles:
        _edit(call, held, {"tiles": tiles})


def _edit(call: _Call, held: dict[str, Any], change: dict[str, Any]) -> None:
    if others := call.others(held["owners"]):
        raise _Refused("shared_with_others", "Somebody else has this page too.", owners=call.names(others))
    call.store.library_edit_page(
        held["item_id"],
        {"edit_id": new_item_id(), "base_revision": held["revision"], **change},
        writer=call.phone,
        updated_by=call.phone,
        knows_ipad=True,
    )


def new_page(scene: dict[str, Any], kind: str, crop: list[float] | None = None) -> dict[str, Any]:
    """A page of the photo alone, as a map page is one of the map."""
    page = {key: copy.deepcopy(value) for key, value in _MAP_PAGE_KEYS.items() if key != "mapPage"}
    page.update(photoPage=True, pageTitleIcon="photo", items=[with_required(new_tile(scene, new_item_id(), kind, 0, crop))])
    if kind == "ipad":
        page.update(PAD_LOOK)
        page["items"][0]["rowSpan"] = 21
    return page


@_op
async def op_lamps(ctx: Any) -> dict[str, Any]:
    """Find My Lamps: ``start``, ``only``, ``here`` and ``stop``."""
    lamps, step, asked = _part(ctx, "photo_lamps"), ctx.payload.get("step"), ctx.payload.get("entity_ids")
    if asked is None and isinstance(one := ctx.payload.get("entity_id"), str):
        asked = [one]
    if step == "here":
        return lamps.here(ctx.watch_id)
    # What it does is no change of the home: it puts everything back.
    context = ctx.undo_context()
    if step == "start":
        return await lamps.start(ctx.watch_id, ctx.user_id, asked, context, _may_touch(ctx, await _user(ctx)))
    if step == "only":
        return await lamps.only(ctx.watch_id, asked, context)
    if step == "stop":
        return await lamps.stop(ctx.watch_id, context)
    raise PhotoSceneError("invalid", "step must be start, only, here or stop")


def _may_touch(ctx: Any, user: Any) -> Callable[[str], bool]:
    """A lamp the person may control, and no switch that opens something."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL

    from .pad_doors import is_door
    from .unattended import home_of

    may, home = _may(user, POLICY_CONTROL), home_of(ctx.hass, for_guests=True)
    return lambda entity_id: may(entity_id) and not is_door(home, entity_id)


# ── the panel ─────────────────────────────────────────────────────────


@callback
def async_register_photo_scene_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_get)
    websocket_api.async_register_command(hass, ws_picture)
    websocket_api.async_register_command(hass, ws_remove)


def _scenes(hass: HomeAssistant) -> Any:
    held = getattr(hass.data.get(DOMAIN), "photo_scenes", None)
    if held is None:
        raise PhotoSceneError("unavailable", "integration not ready")
    return held


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/photo_scenes/get"})
@websocket_api.require_admin
@callback
def ws_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        rows = _scenes(hass).rows()
    except PhotoSceneError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"scenes": [{"scene": row["scene"], "rev": row["rev"]} for row in rows]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "wrist_assistant/photo_scenes/picture",
        vol.Required("scene_id"): str,
        vol.Required("picture"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_picture(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        data = await _scenes(hass).async_read(msg["scene_id"], msg["picture"])
    except PhotoSceneError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"data": base64.b64encode(data).decode("ascii")})


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/photo_scenes/remove", vol.Required("scene_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_remove(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        held = _scenes(hass)
        await held.async_remove(msg["scene_id"], held.row(msg["scene_id"])["owner"])
    except PhotoSceneError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {})
