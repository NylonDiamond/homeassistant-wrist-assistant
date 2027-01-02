"""Which rooms somebody moved in a moment ago.

An iPhone or a watch tells the room it is in from the Bluetooth devices it
hears, and that never leaves the device. The signed ``room_clues`` (``{}``)
gives it a small hint to add: ``{"areas": [{"area_id", "name", "ago"}]}``, the
areas with a motion, occupancy or presence sensor that is on, or that was seen
going from on to off in the last two minutes (:func:`async_follow`; a state's own
time also moves when a sensor comes back after a restart). ``ago`` is the seconds since, 0 while it is on; the
newest first. Only sensors the person bound to the device may read count.

:func:`plan_clues` and :func:`note_off` are pure and tested without Home Assistant.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping, MutableMapping
from typing import Any

# In ``hass.data``: when each sensor was last seen going from on to off.
DATA_KEY = "wrist_assistant_room_clues"
# How long after the last movement an area still counts.
CLUE_FOR_S = 120
CLUE_CLASSES = frozenset({"motion", "occupancy", "presence"})


def plan_clues(
    sensors: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, float | None] | None],
    may_read: Callable[[str], bool],
    names: Mapping[str, str],
    now: float,
) -> list[dict[str, Any]]:
    """``sensors`` are ``{"entity_id", "area_id", "device_class", "disabled"}``,
    ``state_of`` answers the state and when it was seen going off, None when it
    was not, ``names`` the areas."""
    ago: dict[str, int] = {}
    for sensor in sensors:
        area_id = sensor.get("area_id")
        if sensor.get("disabled") or sensor.get("device_class") not in CLUE_CLASSES or area_id not in names:
            continue
        if not may_read(sensor["entity_id"]):
            continue
        found = state_of(sensor["entity_id"])
        if found is None or found[0] not in ("on", "off"):
            continue
        if found[0] == "off" and found[1] is None:
            continue
        since = 0 if found[0] == "on" else max(0, int(now - found[1]))
        if since < CLUE_FOR_S:
            ago[area_id] = min(since, ago.get(area_id, since))
    rows = [{"area_id": area_id, "name": names[area_id], "ago": since} for area_id, since in ago.items()]
    return sorted(rows, key=lambda row: (row["ago"], row["name"].casefold()))


def note_off(went_off: MutableMapping[str, float], data: Mapping[str, Any]) -> None:
    """Keeps when a binary sensor went from on to off, from a ``state_changed``."""
    old, new = data.get("old_state"), data.get("new_state")
    if old is None or new is None or old.state != "on" or new.state != "off":
        return
    if new.entity_id.startswith("binary_sensor."):
        went_off[new.entity_id] = new.last_changed.timestamp()


def async_follow(hass: Any) -> Callable[[], None]:
    """Follows the sensors from now on; the answer ends it."""
    from homeassistant.const import EVENT_STATE_CHANGED
    from homeassistant.core import callback

    went_off: dict[str, float] = {}
    hass.data[DATA_KEY] = went_off

    @callback
    def changed(event: Any) -> None:
        note_off(went_off, event.data)

    unsub = hass.bus.async_listen(EVENT_STATE_CHANGED, changed)

    def stop() -> None:
        unsub()
        hass.data.pop(DATA_KEY, None)

    return stop


async def async_room_clues(hass: Any, user_id: str | None) -> dict[str, Any]:
    """The ``room_clues`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er
    from homeassistant.util import dt as dt_util

    from .device_lookup import effective_area_id
    from .house import _user

    user = await _user(hass, user_id)
    devices = dr.async_get(hass)

    def device_class(item: Any) -> Any:
        if item.device_class or item.original_device_class:
            return item.device_class or item.original_device_class
        found = hass.states.get(item.entity_id)
        return found.attributes.get("device_class") if found is not None else None

    sensors = [
        {
            "entity_id": item.entity_id,
            "area_id": item.area_id
            or (effective_area_id(devices, devices.async_get(item.device_id)) if item.device_id else None),
            "device_class": device_class(item),
            "disabled": item.disabled_by is not None,
        }
        for item in er.async_get(hass).entities.values()
        if item.entity_id.startswith("binary_sensor.")
    ]

    went_off: Mapping[str, float] = hass.data.get(DATA_KEY, {})

    def state_of(target: str) -> tuple[str, float | None] | None:
        found = hass.states.get(target)
        return (found.state, went_off.get(target)) if found is not None else None

    names = {area.id: area.name for area in ar.async_get(hass).async_list_areas()}
    may_read = lambda target: user is None or bool(user.permissions.check_entity(target, POLICY_READ))  # noqa: E731
    return {"areas": plan_clues(sensors, state_of, may_read, names, dt_util.utcnow().timestamp())}
