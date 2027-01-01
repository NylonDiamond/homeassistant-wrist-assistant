"""The four actions that show something on an iPad: a page, a camera, a message
or the clock (``pad_show.py``). Everything a person could have got wrong is said
before anything is shown on any of the iPads."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable
from typing import Any

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr

from .const import DOMAIN
from .device_lookup import paired_device_name
from .device_platform import is_ipad_entry
from .pad_show import NOT_OPEN, PadShow, find_page

_LOGGER = logging.getLogger(__name__)

SHOW_PAGE = "show_page"
SHOW_CAMERA = "show_camera"
SHOW_MESSAGE = "show_message"
SHOW_CLOCK = "show_clock"
SERVICES = (SHOW_PAGE, SHOW_CAMERA, SHOW_MESSAGE, SHOW_CLOCK)

SECONDS = 60
MOST_CAMERA_SECONDS = 600
MOST_MESSAGE_SECONDS = 3600
# More does not fit on the screen.
MOST_MESSAGE = 500
MOST_TITLE = 100

# `device_id` is where YAML with `target: {device_id: ...}` ends up.
_PADS = {
    vol.Optional("target"): vol.All(cv.ensure_list, [cv.string]),
    vol.Optional("device_id"): vol.All(cv.ensure_list, [cv.string]),
}


def _seconds(most: int) -> Any:
    return vol.All(vol.Coerce(int), vol.Range(min=10, max=most))


SCHEMAS = {
    SHOW_PAGE: vol.Schema({**_PADS, vol.Required("page"): cv.string}),
    SHOW_CAMERA: vol.Schema(
        {
            **_PADS,
            vol.Required("camera"): cv.entity_domain("camera"),
            vol.Optional("seconds", default=SECONDS): _seconds(MOST_CAMERA_SECONDS),
        }
    ),
    SHOW_MESSAGE: vol.Schema(
        {
            **_PADS,
            vol.Required("message"): cv.string,
            vol.Optional("title"): cv.string,
            vol.Optional("icon"): cv.string,
            vol.Optional("seconds", default=SECONDS): _seconds(MOST_MESSAGE_SECONDS),
        }
    ),
    SHOW_CLOCK: vol.Schema(_PADS),
}


def and_list(words: list[str]) -> str:
    """``Home, Lights and Kitchen``."""
    return words[0] if len(words) == 1 else f"{', '.join(words[:-1])} and {words[-1]}"


def _cut(text: str, most: int) -> str:
    text = text.strip()
    return text if len(text) <= most else f"{text[: most - 3].rstrip()}..."


def _pads(hass: HomeAssistant, data: Any, asked: list[str]) -> dict[str, str]:
    """The iPads that are meant, their ids to their names."""
    if not asked:
        raise ServiceValidationError("Pick the iPad this should be shown on.")
    registry = dr.async_get(hass)
    found: dict[str, str] = {}
    gone = 0
    for device_id in asked:
        device = registry.async_get(device_id)
        if device is None:
            gone += 1
            continue
        pad = next((one.removeprefix("watch_") for domain, one in device.identifiers if domain == DOMAIN and one.startswith("watch_")), None)
        entry = data.widget_secret_store.get(pad) if pad is not None else None
        if entry is None or not is_ipad_entry(entry):
            name = device.name_by_user or device.name or device_id
            raise ServiceValidationError(
                f"{name} is not an iPad with HouseLit. Pick an iPad. If it is one, open HouseLit on it once and try again."
            )
        found[pad] = paired_device_name(registry, entry, pad)
    if not found:
        raise ServiceValidationError("This iPad is no longer in Home Assistant. Pick an iPad again.")
    if gone:
        _LOGGER.warning("An action shows something on %d iPad(s) that are no longer in Home Assistant. Pick its iPads again", gone)
    return found


def _named(pads: dict[str, str], results: list[str]) -> dict[str, str]:
    """By name, two iPads of one name as ``iPad`` and ``iPad 2``."""
    named: dict[str, str] = {}
    for name, result in zip(pads.values(), results, strict=True):
        key, count = name, 2
        while key in named:
            key, count = f"{name} {count}", count + 1
        named[key] = result
    return named


def _page(data: Any, pad: str, name: str, asked: str) -> dict[str, Any]:
    from .watch_config_store import WatchConfigStoreError

    try:
        pages = data.watch_config_store.device_pages(pad)
    except WatchConfigStoreError as err:
        raise HomeAssistantError(f"The pages of {name} cannot be read right now.") from err
    if not pages:
        raise ServiceValidationError(f"{name} has no pages yet. Make one in HouseLit first.")
    page = find_page(pages, asked)
    if page is None:
        has = and_list(list(dict.fromkeys(one["name"] for one in pages)))
        raise ServiceValidationError(f'{name} has no page "{asked.strip()}". It has {has}.')
    return {"kind": "page", "page_id": page["page_id"]}


async def _camera(hass: HomeAssistant, data: Any, pad: str, name: str, call: ServiceCall) -> dict[str, Any]:
    """Only a camera that the person who uses this iPad may see."""
    from homeassistant.auth.permissions.const import POLICY_READ

    camera = call.data["camera"]
    state = hass.states.get(camera)
    if state is None:
        raise ServiceValidationError(f"There is no camera {camera} in Home Assistant.")
    user_id = data.widget_secret_store.get(pad).user_id
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(camera, POLICY_READ):
            raise ServiceValidationError(f"{name} may not show {state.name}: the person who uses it has no access to that camera.")
    # An iPad without a tile for this camera does not know what it is called.
    return {"kind": "camera", "camera": camera, "title": _cut(state.name, MOST_TITLE), "seconds": call.data["seconds"]}


def _message(call: ServiceCall) -> dict[str, Any]:
    message = _cut(call.data["message"], MOST_MESSAGE)
    if not message:
        raise ServiceValidationError("The message is empty. Write what the iPad should show.")
    item = {"kind": "message", "message": message, "seconds": call.data["seconds"]}
    title, icon = _cut(call.data.get("title") or "", MOST_TITLE), (call.data.get("icon") or "").strip()
    return {**item, **({"title": title} if title else {}), **({"icon": icon} if icon else {})}


async def _item(hass: HomeAssistant, data: Any, pad: str, name: str, call: ServiceCall) -> dict[str, Any]:
    if call.service == SHOW_PAGE:
        return _page(data, pad, name, call.data["page"])
    if call.service == SHOW_CAMERA:
        return await _camera(hass, data, pad, name, call)
    return _message(call) if call.service == SHOW_MESSAGE else {"kind": "clock"}


def _handler(hass: HomeAssistant, pad_show: PadShow) -> Callable[[ServiceCall], Awaitable[ServiceResponse]]:
    async def run(call: ServiceCall) -> ServiceResponse:
        data = hass.data[DOMAIN]
        asked = list(dict.fromkeys([*call.data.get("target", []), *call.data.get("device_id", [])]))
        pads = _pads(hass, data, asked)
        items = [await _item(hass, data, pad, name, call) for pad, name in pads.items()]
        results = list(await asyncio.gather(*(pad_show.async_show(pad, item) for pad, item in zip(pads, items, strict=True))))
        if all(result == NOT_OPEN for result in results):
            names = and_list(list(pads.values()))
            # One that said how it is can do this, and is only not open now.
            is_known = any(pad_show.report_of(pad) for pad in pads)
            older = "" if is_known else " An older HouseLit cannot do this yet: update it in the App Store."
            raise HomeAssistantError(f"{names} did not answer. Open HouseLit on the iPad and leave it open.{older}")
        return {"results": _named(pads, results)}

    return run


def async_register(hass: HomeAssistant, pad_show: PadShow) -> Callable[[], None]:
    """Add the actions. Returns what takes them away again."""
    run = _handler(hass, pad_show)
    for service in SERVICES:
        hass.services.async_register(DOMAIN, service, run, schema=SCHEMAS[service], supports_response=SupportsResponse.OPTIONAL)

    def remove() -> None:
        for service in SERVICES:
            hass.services.async_remove(DOMAIN, service)

    return remove
