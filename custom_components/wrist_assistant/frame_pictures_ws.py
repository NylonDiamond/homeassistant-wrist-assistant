"""The folders of pictures, for the panel's row that picks one for an iPad on
the wall (``wallPhotoFolder``):

    wrist_assistant/frame_folders  {anew?}

as the signed op of the same name answers it, for any signed-in user. ``anew``
is for "Look again": the folders are read again, however short ago that was.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback
import voluptuous as vol

from .frame_pictures import FrameError, frame_pictures


@callback
def async_register_frame_pictures_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_frame_folders)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "wrist_assistant/frame_folders",
        vol.Optional("anew", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_frame_folders(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Every folder with pictures in Home Assistant's media."""
    try:
        reply = await frame_pictures(hass).async_folders(connection.user.id, anew=msg["anew"])
    except FrameError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)
