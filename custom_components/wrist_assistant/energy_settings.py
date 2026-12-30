"""The person's Energy settings, for the energy tiles of the apps.

The signed ``energy_get`` op answers what Home Assistant's own Energy page is
drawn from (websocket ``energy/get_prefs``): which statistics are the grid, the
sun, the battery and single devices, and the cost sensors Home Assistant made
by itself (``energy/info``). A statistic the device's user may not read is left
out, and a row with none left goes with it.

Home Assistant 2027.1 keeps these settings in another form, and only its own
websocket still answers in the one from before (until 2028.1). The apps and the
pages made here read that one, so whoever takes the settings from the energy
manager sends them through ``as_before`` first.
"""

from __future__ import annotations

import logging
import re
from collections.abc import Callable, Mapping
from typing import Any

_LOGGER = logging.getLogger(__name__)

_ENTITY_ID = re.compile(r"[a-z0-9_]+\.[a-z0-9_]+")
# The keys of a row that name a statistic or an entity.
_NAMES_ONE = ("stat_", "entity_", "included_in_stat")
# What a source of 2027.1 (its resource and type) was called before, and which
# list the single devices of a resource were in.
_SOURCES_BEFORE = {
    ("electricity", "meter"): "grid",
    ("electricity", "production"): "solar",
    ("electricity", "storage"): "battery",
    ("electricity", "home"): "home",
    ("gas", "meter"): "gas",
    ("water", "meter"): "water",
    ("heat", "meter"): "heat",
}
_DEVICES_BEFORE = {
    "electricity": "device_consumption",
    "gas": "device_consumption_gas",
    "water": "device_consumption_water",
    "heat": "device_consumption_heat",
}


def as_before(data: Any) -> dict[str, Any] | None:
    """The settings in the form from before Home Assistant 2027.1, from either
    form: ``energy_sources`` and the ``device_consumption`` lists. A source or a
    device that had no name in that form is left out, as Home Assistant's own
    websocket does. What the energy manager holds is never changed."""
    if not isinstance(data, Mapping):
        return None

    def rows(key: str) -> list[Mapping[str, Any]]:
        return [row for row in data[key] if isinstance(row, Mapping)]

    out = {key: value for key, value in data.items() if key not in ("sources", "devices")}
    if "energy_sources" not in data and isinstance(data.get("sources"), list):
        out["energy_sources"] = [
            {
                **{"power_config" if key == "rate_config" else key: value for key, value in row.items() if key != "resource"},
                "type": kind,
            }
            for row in rows("sources")
            if (kind := _SOURCES_BEFORE.get((row.get("resource"), row.get("type")))) is not None
        ]
    if "device_consumption" not in data and isinstance(data.get("devices"), list):
        for resource, name in _DEVICES_BEFORE.items():
            out[name] = [
                {key: value for key, value in row.items() if key != "resource"}
                for row in rows("devices")
                if row.get("resource") == resource
            ]
    return out


def readable_settings(data: Any, may_read: Callable[[str], bool]) -> dict[str, Any] | None:
    """The settings in the form they come in, without what may not be read. An
    outside statistic (``energy:sun``) is no entity and stays."""

    def hidden(value: Any) -> bool:
        return isinstance(value, str) and _ENTITY_ID.fullmatch(value) is not None and not may_read(value)

    def row(held: Mapping[str, Any]) -> dict[str, Any] | None:
        out: dict[str, Any] = {}
        lost = False
        for key, value in held.items():
            if key.startswith(_NAMES_ONE) and hidden(value):
                lost = True
            elif isinstance(value, Mapping):
                inner = row(value)
                lost = lost or inner is None
                if inner is not None:
                    out[key] = inner
            elif isinstance(value, list):
                # Older grid rows keep their meters in lists of rows.
                inner_rows = [row(item) if isinstance(item, Mapping) else item for item in value]
                lost = lost or None in inner_rows
                out[key] = [item for item in inner_rows if item is not None]
            else:
                out[key] = value
        if lost and not _has_statistic(out):
            return None
        return out

    if not isinstance(data, Mapping):
        return None
    return {
        key: [kept for item in value if isinstance(item, Mapping) and (kept := row(item)) is not None]
        if isinstance(value, list)
        else value
        for key, value in data.items()
    }


def _has_statistic(held: Any) -> bool:
    if isinstance(held, list):
        return any(map(_has_statistic, held))
    if not isinstance(held, Mapping):
        return False
    return any(
        (key.startswith("stat_") and isinstance(value, str)) or _has_statistic(value) for key, value in held.items()
    )


async def async_energy_settings(hass: Any, user_id: str | None) -> dict[str, Any]:
    """``energy`` (None when nothing is set up) and ``cost_sensors``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    user = await hass.auth.async_get_user(user_id) if user_id is not None else None

    def may_read(entity_id: str) -> bool:
        if user_id is None:
            return True
        return user is not None and bool(user.permissions.check_entity(entity_id, POLICY_READ))

    held = hass.data.get("energy")
    if held is None:
        # The energy integration is not loaded (no default_config).
        return {"energy": None, "cost_sensors": {}}
    data = None
    try:
        from homeassistant.components.energy.data import async_get_manager

        data = as_before((await async_get_manager(hass)).data)
    except Exception:  # noqa: BLE001 (another integration's own trouble)
        _LOGGER.debug("Could not read the Energy settings", exc_info=True)
    costs = held.get("cost_sensors") if isinstance(held, Mapping) else None
    return {
        "energy": readable_settings(data, may_read),
        "cost_sensors": {
            meter: cost
            for meter, cost in (costs.items() if isinstance(costs, Mapping) else ())
            if isinstance(cost, str) and may_read(meter) and may_read(cost)
        },
    }
