"""The person's Energy settings, for the energy tiles of the apps.

The signed ``energy_get`` op answers what Home Assistant's own Energy page is
drawn from (websocket ``energy/get_prefs``): which statistics are the grid, the
sun, the battery and single devices, and the cost sensors Home Assistant made
by itself (``energy/info``). A statistic the device's user may not read is left
out, and a row with none left goes with it.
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


def readable_settings(data: Any, may_read: Callable[[str], bool]) -> dict[str, Any] | None:
    """The settings as they are stored, without what may not be read. An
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

        data = (await async_get_manager(hass)).data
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
