"""WebSocket commands for what the panel's live tiles ask.

The panel asks what a phone asks with the signed ops of the same name, over the
WebSocket it already holds and as the signed-in user:

    wrist_assistant/media_picks        {entity_id}
    wrist_assistant/script_fields_get  {entity_id}
    wrist_assistant/prices_get         {entity_id}
    wrist_assistant/usual_get          {entity_id}
    wrist_assistant/usual_day_get      {entity_id}
    wrist_assistant/tile_marks_get     {entity_ids}
    wrist_assistant/reported_get       {entity_ids}

Any signed-in user may ask, and gets only a player or a script that user may
control, a sensor that user may read, and the marks, which are the home's.
Nothing starts or changes here. Every refusal is a WebSocket error with the code
of the signed op.
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN
from .media_picks import MediaPickError, media_picks
from .prices import PricesError, async_prices
from .reported import ReportedError, async_reported
from .script_fields import ScriptFieldsError, async_script_fields
from .tile_marks import TileMarkError
from .usual import UsualError, async_usual
from .usual_day import async_usual_day


@callback
def async_register_media_picks_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_media_picks)
    websocket_api.async_register_command(hass, ws_script_fields_get)
    websocket_api.async_register_command(hass, ws_prices_get)
    websocket_api.async_register_command(hass, ws_usual_get)
    websocket_api.async_register_command(hass, ws_usual_day_get)
    websocket_api.async_register_command(hass, ws_tile_marks_get)
    websocket_api.async_register_command(hass, ws_reported_get)


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/media_picks", vol.Required("entity_id"): str})
@websocket_api.async_response
async def ws_media_picks(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """What a player can start, as the signed ``media_picks`` answers it."""
    try:
        reply = await media_picks(hass, hass.data.get(DOMAIN)).async_picks(msg["entity_id"], connection.user.id)
    except MediaPickError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command(
    {vol.Required("type"): "wrist_assistant/script_fields_get", vol.Required("entity_id"): str}
)
@websocket_api.async_response
async def ws_script_fields_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """What a script asks for, as the signed ``script_fields_get`` answers it."""
    try:
        reply = await async_script_fields(hass, msg["entity_id"], connection.user.id)
    except ScriptFieldsError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/prices_get", vol.Required("entity_id"): str})
@websocket_api.async_response
async def ws_prices_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """What power costs today and after, as the signed ``prices_get`` answers it."""
    try:
        reply = await async_prices(hass, msg["entity_id"], connection.user.id)
    except PricesError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/usual_get", vol.Required("entity_id"): str})
@websocket_api.async_response
async def ws_usual_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Today beside a usual day, as the signed ``usual_get`` answers it."""
    try:
        reply = await async_usual(hass, msg["entity_id"], connection.user.id)
    except UsualError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/usual_day_get", vol.Required("entity_id"): str})
@websocket_api.async_response
async def ws_usual_day_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """How a sensor goes on a usual day, as the signed ``usual_day_get`` answers it."""
    try:
        reply = await async_usual_day(hass, msg["entity_id"], connection.user.id)
    except UsualError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/tile_marks_get", vol.Required("entity_ids"): [str]})
@callback
def ws_tile_marks_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Counts and check marks, as the signed ``tile_marks_get`` answers them."""
    marks = getattr(hass.data.get(DOMAIN), "tile_marks", None)
    if marks is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    try:
        reply = marks.get_many(msg["entity_ids"])
    except TileMarkError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"marks": reply})


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/reported_get", vol.Required("entity_ids"): [str]})
@websocket_api.async_response
async def ws_reported_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """When sensors last said anything, as the signed ``reported_get`` answers it."""
    try:
        reply = await async_reported(hass, msg["entity_ids"], connection.user.id)
    except ReportedError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)
