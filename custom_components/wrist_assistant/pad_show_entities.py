"""How an iPad is, for automations: its battery, whether it charges, which page is
in front and whether somebody uses it (``pad_show.py``).

They are made once an iPad has said how it is, and are there again after a
restart, unavailable until it says so anew. An iPad that has not polled for five
minutes, or whose person turned this off, is unavailable too: a battery from
yesterday would be believed.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.const import PERCENTAGE, EntityCategory
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .pad_show import PadReport, PadShow
from .widget_secret_store import DEVICE_KIND_IPHONE, build_device_info

# What the page sensor says while the clock is up.
CLOCK = "Clock"


class _PadEntity(Entity):
    _attr_has_entity_name = True
    _attr_should_poll = False
    key: str

    def __init__(self, hass: HomeAssistant, entry: Any, pad_show: PadShow, pad: str) -> None:
        self._pad_show, self._pad = pad_show, pad
        self._data = entry.runtime_data
        self._attr_translation_key = f"pad_{self.key}"
        self._attr_unique_id = unique_id(pad, self.key)
        self._attr_device_info = build_device_info(
            entry.runtime_data.widget_secret_store, pad, kind=DEVICE_KIND_IPHONE, via_device=(DOMAIN, entry.entry_id), hass=hass
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._pad_show.async_add_listener(self._said))

    @callback
    def _said(self, pad: str) -> None:
        if pad == self._pad:
            self.async_write_ha_state()

    @property
    def report(self) -> PadReport | None:
        return self._pad_show.report_of(self._pad)

    @property
    def available(self) -> bool:
        return self.report is not None


class PadBattery(_PadEntity, SensorEntity):
    key = "battery"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_device_class = SensorDeviceClass.BATTERY
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = PERCENTAGE

    @property
    def native_value(self) -> int | None:
        return self.report.battery if self.report is not None else None


class PadPage(_PadEntity, SensorEntity):
    key = "page"

    def _name(self, page_id: str | None) -> str | None:
        from .watch_config_store import WatchConfigStoreError

        if page_id is None:
            return None
        try:
            pages = self._data.watch_config_store.device_pages(self._pad)
        except WatchConfigStoreError:
            return None
        return next((page["name"] for page in pages if page["page_id"].casefold() == page_id.casefold()), None)

    @property
    def native_value(self) -> str | None:
        report = self.report
        if report is None:
            return None
        # A state takes 255 characters.
        return CLOCK if report.on_wall else (self._name(report.page_id) or "")[:255] or None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        report = self.report
        return {} if report is None else {"on_wall": report.on_wall, "page_id": report.page_id}


class PadCharging(_PadEntity, BinarySensorEntity):
    key = "charging"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_device_class = BinarySensorDeviceClass.BATTERY_CHARGING

    @property
    def is_on(self) -> bool | None:
        return self.report.charging if self.report is not None else None


class PadInUse(_PadEntity, BinarySensorEntity):
    key = "in_use"

    @property
    def is_on(self) -> bool | None:
        return self.report.in_use if self.report is not None else None


SENSORS = (PadBattery, PadPage)
BINARY_SENSORS = (PadCharging, PadInUse)


def unique_id(pad: str, key: str) -> str:
    return f"wrist_assistant_{pad}_pad_{key}"


@callback
def async_follow(
    hass: HomeAssistant, entry: Any, platform: str, kinds: tuple[type[_PadEntity], ...], add: Callable[[list[Any]], None]
) -> None:
    """Add these for every iPad that says how it is, now or later, and for those
    that did so before this start."""
    pad_show: PadShow | None = getattr(entry.runtime_data, "pad_show", None)
    if pad_show is None:
        return
    store = entry.runtime_data.widget_secret_store
    registry = er.async_get(hass)
    known: set[str] = set()

    @callback
    def look(pads: list[str]) -> None:
        new = [pad for pad in pads if pad not in known and store.get(pad) is not None]
        known.update(new)
        if new:
            add([kind(hass, entry, pad_show, pad) for pad in new for kind in kinds])

    @callback
    def said(pad: str) -> None:
        if pad_show.report_of(pad) is not None:
            look([pad])

    look(
        [
            pad
            for pad in store.all_entries
            if pad_show.report_of(pad) is not None
            or registry.async_get_entity_id(platform, DOMAIN, unique_id(pad, kinds[0].key)) is not None
        ]
    )
    entry.async_on_unload(pad_show.async_add_listener(said))

    @callback
    def paired() -> None:
        # One that is removed and paired again gets new ones.
        known.intersection_update(store.all_entries)

    entry.async_on_unload(store.async_add_listener(paired))
