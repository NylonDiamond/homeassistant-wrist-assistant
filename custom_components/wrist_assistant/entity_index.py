"""Every thing of the home in a short list, for Find on the devices.

Find (app repo ``docs/night_plan_2027-01.md``, section 3) looks through the whole
home while somebody types, also without a connection, so each device keeps this
list. The signed ``entity_index`` (``{hash?}``) answers ``{"hash", "areas":
[{"id", "name", "floor"?}], "entities": [[id, name, area_id, icon]]}``, or
``{"unchanged": true}`` when the device has it already (``hash``). ``area_id`` and
``icon`` are empty when there is none.

Left out: disabled and hidden things, config and diagnostic ones, and what the
person bound to the device may not read. An entity's own area wins over its
device's. A thing outside the registry (a scene in YAML) is there too, with no
area. The icon is one somebody set or the integration gave, not one that changes
with the state, so the hash stays the same until the home itself changes.

The list is made once and dropped when a registry changes or a thing comes, goes
or is renamed (:func:`async_follow`).

:func:`plan_index` and :func:`hash_of` are pure and tested without Home Assistant.
"""

from __future__ import annotations

import hashlib
import json
from collections.abc import Callable, Iterable, Mapping
from typing import Any

# In ``hass.data``: the list as it was last made, None after a change.
DATA_KEY = "wrist_assistant_entity_index"


def plan_index(
    states: Iterable[Any],
    entries: Mapping[str, Any],
    device_area: Callable[[str], str | None],
    areas: Iterable[Any],
    floors: Mapping[str, str],
) -> dict[str, Any]:
    """``states`` are state objects, ``entries`` registry entries by entity id,
    ``device_area`` the area of a device, ``areas`` area registry entries and
    ``floors`` the floors' names by id. Everything sorted by name, then id."""
    area_rows: list[dict[str, str]] = []
    for area in sorted(areas, key=lambda one: (one.name.casefold(), one.id)):
        row = {"id": area.id, "name": area.name}
        if area.floor_id in floors:
            row["floor"] = floors[area.floor_id]
        area_rows.append(row)
    known = {row["id"] for row in area_rows}

    rows: list[list[str]] = []
    for state in states:
        entry = entries.get(state.entity_id)
        area_id, icon = None, state.attributes.get("icon")
        if entry is not None:
            if entry.disabled_by or entry.hidden_by or entry.entity_category:
                continue
            area_id = entry.area_id or (device_area(entry.device_id) if entry.device_id else None)
            icon = entry.icon or entry.original_icon
        name = state.attributes.get("friendly_name")
        rows.append([
            state.entity_id,
            name if isinstance(name, str) and name.strip() else state.entity_id,
            area_id if area_id in known else "",
            icon if isinstance(icon, str) else "",
        ])
    rows.sort(key=lambda row: (row[1].casefold(), row[0]))
    return {"areas": area_rows, "entities": rows}


def hash_of(index: Mapping[str, Any]) -> str:
    text = json.dumps([index["areas"], index["entities"]], ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def says_new_list(old: Any, new: Any) -> bool:
    """Whether a state that changed means a thing that came, went or was renamed."""
    if old is None or new is None:
        return True
    return old.attributes.get("friendly_name") != new.attributes.get("friendly_name")


def async_follow(hass: Any) -> Callable[[], None]:
    """Drops the list whenever the home changes, from now on; the answer ends it."""
    from homeassistant.const import EVENT_STATE_CHANGED
    from homeassistant.core import callback
    from homeassistant.helpers.area_registry import EVENT_AREA_REGISTRY_UPDATED
    from homeassistant.helpers.device_registry import EVENT_DEVICE_REGISTRY_UPDATED
    from homeassistant.helpers.entity_registry import EVENT_ENTITY_REGISTRY_UPDATED
    from homeassistant.helpers.floor_registry import EVENT_FLOOR_REGISTRY_UPDATED

    hass.data[DATA_KEY] = None

    @callback
    def registry_changed(_event: Any) -> None:
        hass.data[DATA_KEY] = None

    @callback
    def state_changed(event: Any) -> None:
        if hass.data.get(DATA_KEY) is not None and says_new_list(event.data.get("old_state"), event.data.get("new_state")):
            hass.data[DATA_KEY] = None

    unsubs = [hass.bus.async_listen(EVENT_STATE_CHANGED, state_changed)] + [
        hass.bus.async_listen(name, registry_changed)
        for name in (
            EVENT_ENTITY_REGISTRY_UPDATED,
            EVENT_DEVICE_REGISTRY_UPDATED,
            EVENT_AREA_REGISTRY_UPDATED,
            EVENT_FLOOR_REGISTRY_UPDATED,
        )
    ]

    def stop() -> None:
        for unsub in unsubs:
            unsub()
        hass.data.pop(DATA_KEY, None)

    return stop


def _made(hass: Any) -> dict[str, Any]:
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er
    from homeassistant.helpers import floor_registry as fr

    from .device_lookup import effective_area_id

    held = hass.data.get(DATA_KEY)
    if held is not None:
        return held
    devices = dr.async_get(hass)
    index = plan_index(
        hass.states.async_all(),
        er.async_get(hass).entities,
        lambda device_id: effective_area_id(devices, devices.async_get(device_id)),
        ar.async_get(hass).async_list_areas(),
        {floor.floor_id: floor.name for floor in fr.async_get(hass).async_list_floors()},
    )
    index["hash"] = hash_of(index)
    if DATA_KEY in hass.data:
        hass.data[DATA_KEY] = index
    return index


async def async_entity_index(hass: Any, held_hash: Any, user_id: str | None) -> dict[str, Any]:
    """The ``entity_index`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    from .house import _user

    user = await _user(hass, user_id)
    index = _made(hass)
    if user is not None and not user.permissions.access_all_entities(POLICY_READ):
        rows = [row for row in index["entities"] if user.permissions.check_entity(row[0], POLICY_READ)]
        index = {"areas": index["areas"], "entities": rows}
        index["hash"] = hash_of(index)
    if held_hash == index["hash"]:
        return {"unchanged": True}
    return index
