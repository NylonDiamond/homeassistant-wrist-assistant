"""WebSocket commands for the panel's tiles of the new subjects.

The panel asks what a phone asks with the signed ops of the same name, over the
WebSocket it already holds and as the signed-in user: every op of the family
book (``family_book.OPS``) and the photo frame's ``frame_folders``, ``frame_list``
and ``frame_picture``, each as ``wrist_assistant/<op>`` with the same keys. One key
has another name here, since every WebSocket message has an ``id`` of its own:
the ``id`` of ``baby_change``, ``baby_remove`` and ``frame_picture`` is ``entry``.

``family_book_subscribe`` is the panel's alone: it says the book's number at once
and after each change, as a phone reads it in its delta, so an open panel shows
what somebody else ticked. The number is all it says.

Any signed-in user may ask. What only a parent may change is refused inside, by
the user of the connection. Every refusal is a WebSocket error with the code of
the signed op.

The schemas take any key and any value, and the store checks them: Home Assistant
writes what a schema refuses into its log, and these are names and medicines.
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN
from .family_book import BookError, async_run
from .frame_pictures import FrameError, frame_pictures


@callback
def async_register_subjects_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_family_book_subscribe)
    websocket_api.async_register_command(hass, ws_chores_get)
    websocket_api.async_register_command(hass, ws_chore_done)
    websocket_api.async_register_command(hass, ws_chore_check)
    websocket_api.async_register_command(hass, ws_reward_take)
    websocket_api.async_register_command(hass, ws_reward_undo)
    websocket_api.async_register_command(hass, ws_chores_edit)
    websocket_api.async_register_command(hass, ws_meals_get)
    websocket_api.async_register_command(hass, ws_meal_set)
    websocket_api.async_register_command(hass, ws_baby_get)
    websocket_api.async_register_command(hass, ws_baby_add)
    websocket_api.async_register_command(hass, ws_baby_change)
    websocket_api.async_register_command(hass, ws_baby_remove)
    websocket_api.async_register_command(hass, ws_baby_edit)
    websocket_api.async_register_command(hass, ws_medicines_get)
    websocket_api.async_register_command(hass, ws_medicine_take)
    websocket_api.async_register_command(hass, ws_medicines_edit)
    websocket_api.async_register_command(hass, ws_frame_folders)
    websocket_api.async_register_command(hass, ws_frame_list)
    websocket_api.async_register_command(hass, ws_frame_picture)


def _asked(msg: dict[str, Any]) -> dict[str, Any]:
    """What a signed op would have been sent."""
    asked = {key: value for key, value in msg.items() if key not in ("id", "type", "entry")}
    return {**asked, "id": msg["entry"]} if "entry" in msg else asked


async def _book(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any], op: str) -> None:
    book = getattr(hass.data.get(DOMAIN), "family_book", None)
    try:
        reply = await async_run(hass, book, op, _asked(msg), connection.user.id)
    except BookError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/family_book_subscribe"})
@callback
def ws_family_book_subscribe(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    book = getattr(hass.data.get(DOMAIN), "family_book", None)
    if book is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return

    @callback
    def say() -> None:
        connection.send_event(msg["id"], {"rev": book.rev})

    connection.subscriptions[msg["id"]] = book.async_add_listener(say)
    connection.send_result(msg["id"])
    say()


async def _frame(connection: ActiveConnection, msg: dict[str, Any], asked: Any) -> None:
    try:
        reply = await asked
    except FrameError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], reply)


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/chores_get", vol.Extra: object})
@websocket_api.async_response
async def ws_chores_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Children, their jobs, points and streaks: ``{}``."""
    await _book(hass, connection, msg, "chores_get")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/chore_done", vol.Extra: object})
@websocket_api.async_response
async def ws_chore_done(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Tick a job or take it back: ``{job, on, day?}``."""
    await _book(hass, connection, msg, "chore_done")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/chore_check", vol.Extra: object})
@websocket_api.async_response
async def ws_chore_check(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """A parent's yes or not yet: ``{job, day, ok}``."""
    await _book(hass, connection, msg, "chore_check")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/reward_take", vol.Extra: object})
@websocket_api.async_response
async def ws_reward_take(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """A child's points for a reward: ``{kid, reward}``. A parent only."""
    await _book(hass, connection, msg, "reward_take")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/reward_undo", vol.Extra: object})
@websocket_api.async_response
async def ws_reward_undo(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The last reward back, for ten minutes: ``{kid}``. A parent only."""
    await _book(hass, connection, msg, "reward_undo")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/chores_edit", vol.Extra: object})
@websocket_api.async_response
async def ws_chores_edit(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Make, change or remove one: ``{kid | job | reward, remove?}``. A parent only."""
    await _book(hass, connection, msg, "chores_edit")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/meals_get", vol.Extra: object})
@websocket_api.async_response
async def ws_meals_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The dinners of some days: ``{from?, days?, entity_id?}``."""
    await _book(hass, connection, msg, "meals_get")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/meal_set", vol.Extra: object})
@websocket_api.async_response
async def ws_meal_set(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Write a dinner down: ``{day, text, note?, icon?}``."""
    await _book(hass, connection, msg, "meal_set")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/baby_get", vol.Extra: object})
@websocket_api.async_response
async def ws_baby_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The babies and the log: ``{baby?, hours?}``."""
    await _book(hass, connection, msg, "baby_get")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/baby_add", vol.Extra: object})
@websocket_api.async_response
async def ws_baby_add(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """A line in the log: ``{baby?, kind, at?, end?, amount?, unit?, side?}``."""
    await _book(hass, connection, msg, "baby_add")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/baby_change", vol.Extra: object})
@websocket_api.async_response
async def ws_baby_change(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Change a line: ``{entry, ...}``."""
    await _book(hass, connection, msg, "baby_change")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/baby_remove", vol.Extra: object})
@websocket_api.async_response
async def ws_baby_remove(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Take a line out: ``{entry}``."""
    await _book(hass, connection, msg, "baby_remove")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/baby_edit", vol.Extra: object})
@websocket_api.async_response
async def ws_baby_edit(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Make, change or remove a baby: ``{baby, remove?}``."""
    await _book(hass, connection, msg, "baby_edit")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/medicines_get", vol.Extra: object})
@websocket_api.async_response
async def ws_medicines_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """People, their medicines and what was taken: ``{}``."""
    await _book(hass, connection, msg, "medicines_get")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/medicine_take", vol.Extra: object})
@websocket_api.async_response
async def ws_medicine_take(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Taken, or not after all: ``{medicine, time?, day?, on}``."""
    await _book(hass, connection, msg, "medicine_take")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/medicines_edit", vol.Extra: object})
@websocket_api.async_response
async def ws_medicines_edit(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """Make, change or remove one: ``{who | medicine, remove?}``."""
    await _book(hass, connection, msg, "medicines_edit")


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/frame_folders", vol.Extra: object})
@websocket_api.async_response
async def ws_frame_folders(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The media folders with pictures: ``{}``."""
    await _frame(connection, msg, frame_pictures(hass).async_folders(connection.user.id))


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/frame_list", vol.Extra: object})
@websocket_api.async_response
async def ws_frame_list(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """The pictures of one: ``{source}``."""
    await _frame(connection, msg, frame_pictures(hass).async_list(msg.get("source"), connection.user.id))


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/frame_picture", vol.Extra: object})
@websocket_api.async_response
async def ws_frame_picture(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    """One picture: ``{entry, width}``."""
    await _frame(connection, msg, frame_pictures(hass).async_picture(msg.get("entry"), msg.get("width"), connection.user.id))
