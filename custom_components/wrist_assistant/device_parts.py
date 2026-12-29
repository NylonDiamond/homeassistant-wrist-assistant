"""Device: the rest of a device in one place.

The app's Device tab (app repo ``docs/device_tab_plan_2026-12.md``). A
device asks with the signed ``device_get`` (``{entity_id}``) and gets the
other entities of that entity's Home Assistant device, the device's maker,
model and firmware, and the automations that use it:

``{"entity_id", "device": {...} | null, "parts": [...], "more": n,
"automations": [...]}``

- ``device``: ``name`` (a child device's after its product's, "Garage
  Controller Channel 1"), and when Home Assistant knows them ``manufacturer``,
  ``model``, ``model_id``, ``sw_version``, ``hw_version`` and ``area``.
  ``null`` when the entity belongs to no device (a helper, a template).
- ``parts``: one per other entity of the device that the user may read and
  that is not disabled, sorted by name: ``entity_id``, ``name`` (without the
  device's name before it), ``category`` (``config``, ``diagnostic`` or
  absent), ``state``, and only what its kind needs to be drawn and set:
  ``unit``, ``device_class``, ``options`` (a select), ``min``, ``max``,
  ``step`` and ``mode`` (a number), ``installed``, ``latest``, ``title``
  and ``in_progress`` (an update). At most ``MAX_PARTS``; ``more`` counts
  the rest.
- ``automations``: the automations that use the device or one of its
  entities, at most ``MAX_AUTOMATIONS``: ``entity_id``, ``name``, ``on``
  and ``last_triggered`` (epoch seconds).

The states are read once, when asked. The app asks again while the tab is on
screen and after it sets something, so nothing is added to the delta. The
app sets a part with the ``service`` op it already uses for every control.

:func:`build_parts` is pure and tested without Home Assistant.
"""

from __future__ import annotations

import logging
import math
from collections.abc import Callable, Iterable, Mapping
from datetime import datetime
from typing import Any

_LOGGER = logging.getLogger(__name__)

MAX_PARTS = 40
MAX_AUTOMATIONS = 12

# Kinds a part of a device is never drawn as: nothing to read or set in a
# row (a camera, a picture, the voice pipeline's pieces, a notifier).
SKIPPED_DOMAINS = frozenset(
    {
        "ai_task",
        "calendar",
        "camera",
        "conversation",
        "event",
        "image",
        "notify",
        "stt",
        "todo",
        "tts",
        "wake_word",
    }
)

CATEGORIES = frozenset({"config", "diagnostic"})


class DeviceError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def _text(raw: Any) -> str | None:
    if not isinstance(raw, str):
        return None
    text = raw.strip()
    return text or None


def _number(raw: Any) -> float | int | None:
    if isinstance(raw, bool) or not isinstance(raw, (int, float)):
        return None
    if isinstance(raw, float) and not math.isfinite(raw):
        return None
    return raw


def part_name(friendly_name: str | None, device_name: str | None, entity_id: str) -> str:
    """A part's name without its device's name before it: "PM2.5" for
    "Winix purifier PM2.5". A name that is only the device's stays whole."""
    name = _text(friendly_name) or entity_id.split(".", 1)[-1].replace("_", " ").capitalize()
    if device_name:
        prefix = device_name.strip()
        if prefix and len(name) > len(prefix) and name.lower().startswith(prefix.lower()):
            rest = name[len(prefix) :].lstrip(" -:·")
            if rest:
                return rest[0].upper() + rest[1:]
    return name


def part_dict(
    entity_id: str,
    state: str,
    attributes: Mapping[str, Any],
    category: str | None,
    device_name: str | None,
) -> dict[str, Any]:
    """One part as the reply carries it."""
    domain = entity_id.split(".", 1)[0]
    part: dict[str, Any] = {
        "entity_id": entity_id,
        "name": part_name(attributes.get("friendly_name"), device_name, entity_id),
        "state": state,
    }
    if category in CATEGORIES:
        part["category"] = category
    if unit := _text(attributes.get("unit_of_measurement")):
        part["unit"] = unit
    if device_class := _text(attributes.get("device_class")):
        part["device_class"] = device_class
    if domain in ("select", "input_select"):
        options = attributes.get("options")
        if isinstance(options, list):
            part["options"] = [str(option) for option in options if isinstance(option, (str, int, float))][:40]
    if domain in ("number", "input_number"):
        for key in ("min", "max", "step"):
            if (value := _number(attributes.get(key))) is not None:
                part[key] = value
        if mode := _text(attributes.get("mode")):
            part["mode"] = mode
    if domain == "update":
        for key, out in (("installed_version", "installed"), ("latest_version", "latest"), ("title", "title")):
            if value := _text(attributes.get(key)):
                part[out] = value
        if attributes.get("in_progress") not in (None, False):
            part["in_progress"] = True
    return part


def build_parts(
    asked: str,
    device_name: str | None,
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
    may_read: Callable[[str], bool],
) -> tuple[list[dict[str, Any]], int]:
    """The parts of a device, sorted by name, and how many were left out
    past the cap.

    ``entries`` are the device's registry entries as ``{entity_id,
    disabled, category}``; ``state_of`` gives an entity's ``(state,
    attributes)`` or None; ``may_read`` says whether the user may read it.
    """
    parts: list[dict[str, Any]] = []
    for entry in entries:
        entity_id = entry.get("entity_id")
        if not isinstance(entity_id, str) or entity_id == asked or entry.get("disabled"):
            continue
        if entity_id.split(".", 1)[0] in SKIPPED_DOMAINS:
            continue
        found = state_of(entity_id)
        if found is None or not may_read(entity_id):
            continue
        state, attributes = found
        parts.append(part_dict(entity_id, state, attributes, entry.get("category"), device_name))
    parts.sort(key=lambda part: (part["name"].lower(), part["entity_id"]))
    more = max(0, len(parts) - MAX_PARTS)
    return parts[:MAX_PARTS], more


def automation_dict(entity_id: str, state: str, attributes: Mapping[str, Any]) -> dict[str, Any]:
    """One automation as the reply carries it."""
    out: dict[str, Any] = {
        "entity_id": entity_id,
        "name": _text(attributes.get("friendly_name")) or entity_id.split(".", 1)[-1].replace("_", " ").capitalize(),
        "on": state == "on",
    }
    last = attributes.get("last_triggered")
    if isinstance(last, datetime):
        out["last_triggered"] = round(last.timestamp())
    elif isinstance(last, str):
        try:
            out["last_triggered"] = round(datetime.fromisoformat(last).timestamp())
        except ValueError:
            pass
    return out


# ── on a real Home Assistant ──────────────────────────────────────────


async def async_device(hass: Any, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``device_get`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    from .device_lookup import effective_area_id, full_device_name, product_field

    if not isinstance(entity_id, str) or "." not in entity_id:
        raise DeviceError("invalid", "entity_id is required")
    if hass.states.get(entity_id) is None:
        raise DeviceError("not_found", "no such entity")
    user = None
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise DeviceError("not_permitted", "this user may not read that entity")

    def may_read(target: str) -> bool:
        return user is None or user.permissions.check_entity(target, POLICY_READ)

    entities = er.async_get(hass)
    entry = entities.async_get(entity_id)
    devices = dr.async_get(hass)
    device = devices.async_get(entry.device_id) if entry is not None and entry.device_id else None
    if device is None:
        return {"entity_id": entity_id, "device": None, "parts": [], "automations": []}

    device_name = _text(device.name_by_user) or _text(device.name)
    # The parts' names have only the device's own in front, which is cut below.
    info: dict[str, Any] = {"name": full_device_name(devices, device) or entity_id}
    for key in ("manufacturer", "model", "model_id", "sw_version", "hw_version"):
        if value := _text(product_field(device, key)):
            info[key] = value
    area_id = effective_area_id(devices, device)
    if area_id and (area := ar.async_get(hass).async_get_area(area_id)) is not None:
        info["area"] = area.name

    registry_entries = er.async_entries_for_device(entities, device.id)

    def state_of(target: str) -> tuple[str, Mapping[str, Any]] | None:
        found = hass.states.get(target)
        return (found.state, found.attributes) if found is not None else None

    entries = [
        {
            "entity_id": item.entity_id,
            "disabled": item.disabled_by is not None,
            "category": getattr(item.entity_category, "value", item.entity_category),
        }
        for item in registry_entries
    ]
    parts, more = build_parts(entity_id, device_name, entries, state_of, may_read)

    automations = _automation_ids(hass, device.id, [entity_id, *(item.entity_id for item in registry_entries)])
    automation_rows: list[dict[str, Any]] = []
    for automation_id in automations:
        found = hass.states.get(automation_id)
        if found is None or not may_read(automation_id):
            continue
        automation_rows.append(automation_dict(automation_id, found.state, found.attributes))
    automation_rows.sort(key=lambda row: row["name"].lower())

    reply: dict[str, Any] = {
        "entity_id": entity_id,
        "device": info,
        "parts": parts,
        "automations": automation_rows[:MAX_AUTOMATIONS],
    }
    if more:
        reply["more"] = more
    return reply


def _automation_ids(hass: Any, device_id: str, entity_ids: Iterable[str]) -> list[str]:
    """The automations that use the device or one of its entities, in a
    stable order. Empty when automations are not set up."""
    if "automation" not in hass.config.components:
        return []
    try:
        from homeassistant.components.automation import (
            automations_with_device,
            automations_with_entity,
        )
    except ImportError:  # pragma: no cover - a core without the helpers
        return []
    found: dict[str, None] = {}
    try:
        for automation_id in automations_with_device(hass, device_id):
            found[automation_id] = None
        for target in entity_ids:
            for automation_id in automations_with_entity(hass, target):
                found[automation_id] = None
    except Exception:
        _LOGGER.debug("Could not list the automations of %s", device_id, exc_info=True)
    return list(found)
