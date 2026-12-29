"""Read Home Assistant's device registry: the integration's own devices, and
the area and the full name of any device.

Home Assistant 2026.8 added ``async_get_device_by_identifier`` and
``async_get_devices`` and deprecated ``async_get_device`` and a DeviceInfo's
``via_device``; both old forms stop working in 2027.8. ``hacs.json`` still
allows older releases, which have only the old forms, so each helper uses
the new call when the registry has it and the old one before that.

Home Assistant 2026.9 added child devices (an outlet of a power strip, a cover
of a dual module). One with no area of its own is in its parent's area, and
its ``area_id`` stays None, so nothing reads a device's ``area_id`` itself:
:func:`effective_area_id` does. Its name is often short too ("Channel 1"), and
an entity's friendly name has only that: :func:`full_device_name` and
:func:`full_entity_name` put the product's name in front. It has no maker,
model or version either, and from 2027.9 asking it for one raises:
:func:`product_field` reads those.

Takes the registry object rather than ``hass`` and imports nothing from Home
Assistant, so the stubbed test packages can load it as is.
"""

from __future__ import annotations

import re
from typing import Any

from .const import DOMAIN
from .device_platform import default_device_name, device_model, entry_form


def _has_new_lookups(dev_reg: Any) -> bool:
    return hasattr(dev_reg, "async_get_device_by_identifier")


def effective_area_id(dev_reg: Any, device: Any | None) -> str | None:
    """The area ``device`` is in: its own, else its parent's when it is a
    child device. None for no area or no device.

    The rule of Home Assistant's ``async_get_effective_area_id``, which only
    2026.9 and later have. Before that no device names a parent, so this is
    the device's own area there.
    """
    if device is None:
        return None
    if device.area_id is not None:
        return device.area_id
    parent_id = getattr(device, "parent_device_id", None)
    parent = dev_reg.async_get(parent_id) if parent_id is not None else None
    return parent.area_id if parent is not None else None


def product_field(device: Any | None, key: str) -> Any | None:
    """What only a whole product has: its ``manufacturer``, ``model``,
    ``model_id``, ``sw_version`` or ``hw_version``. None for a child device,
    which has none of its own and is not given its parent's, for no device,
    and for a field this Home Assistant does not have."""
    if getattr(device, "parent_device_id", None) is not None:
        return None
    return getattr(device, key, None)


def _own_name(device: Any) -> str | None:
    """The person's name for a device, else the one it came with."""
    for key in ("name_by_user", "name"):
        name = getattr(device, key, None)
        if isinstance(name, str) and name.strip():
            return name.strip()
    return None


def _product_name(dev_reg: Any, device: Any | None) -> str | None:
    """The name that goes in front of a child device's: its parent's, as Home
    Assistant's ``async_get_full_entity_name`` has it. None for any other
    device, and for a child in an area of its own, which Home Assistant names
    without its parent. None too when a person named the child."""
    parent_id = getattr(device, "parent_device_id", None)
    if parent_id is None or device.area_id is not None or getattr(device, "name_by_user", None):
        return None
    parent = dev_reg.async_get(parent_id)
    return _own_name(parent) if parent is not None else None


def _with_product(name: str, product: str | None) -> str:
    """``name`` after its product's, unless the product is in it already."""

    def words(text: str) -> str:
        return " ".join(re.split(r"[\W_]+", f" {text.casefold()} "))

    return name if product is None or words(product) in words(name) else f"{product} {name}"


def full_device_name(dev_reg: Any, device: Any | None) -> str | None:
    """What a person can tell a device by on its own: "Garage Controller
    Channel 1" for the child device "Channel 1". None for one with no name."""
    name = _own_name(device)
    return _with_product(name, _product_name(dev_reg, device)) if name is not None else None


def full_entity_name(dev_reg: Any, entry: Any, states: Any) -> str | None:
    """The friendly name of an entity of a child device with its product's
    name in front. None when the friendly name is right as it is: any other
    entity, one a person named or put in an area of its own, and one whose
    friendly name does not begin with its device's."""
    if not entry.device_id or entry.area_id is not None or getattr(entry, "name", None):
        return None
    device = dev_reg.async_get(entry.device_id)
    product = _product_name(dev_reg, device)
    state = states.get(entry.entity_id) if product is not None else None
    friendly = state.attributes.get("friendly_name") if state is not None else None
    own = _own_name(device)
    if not isinstance(friendly, str) or own is None or not friendly.casefold().startswith(own.casefold()):
        return None
    full = _with_product(friendly, product)
    return full if full != friendly else None


def every_device(dev_reg: Any) -> list[Any]:
    """Every device of the registry, child devices too.

    From 2026.9 ``devices`` holds the main devices only and is read by going
    over it; before that it is a mapping, and there are no child devices.
    """
    children = getattr(dev_reg, "child_devices", None)
    if children is None:
        return list(dev_reg.devices.values())
    return [*dev_reg.devices, *children]


def paired_identifier(device_id: str) -> tuple[str, str]:
    """The registry identifier of a paired watch or iPhone."""
    return (DOMAIN, f"watch_{device_id}")


def find_device(
    dev_reg: Any, identifier: tuple[str, str], config_entry_id: str | None = None
) -> Any | None:
    """The device registered under ``identifier``, or None."""
    if not _has_new_lookups(dev_reg):
        return dev_reg.async_get_device(identifiers={identifier})
    if config_entry_id is not None:
        return dev_reg.async_get_device_by_identifier(identifier, config_entry_id)
    devices = dev_reg.async_get_devices(identifiers={identifier})
    return devices[0] if devices else None


def find_paired_device(
    dev_reg: Any, device_id: str, config_entry_id: str | None = None
) -> Any | None:
    """The registry device of a paired watch or iPhone, or None."""
    return find_device(dev_reg, paired_identifier(device_id), config_entry_id)


def show_reported_device(
    dev_reg: Any, device_id: str, device_name: str | None, entry: Any | None
) -> None:
    """Show on the device page what a paired device just said about itself.

    Its name at once, rather than at the next restart. A user's own rename
    (``name_by_user``) still wins on display and is left alone. And an iPad
    that was paired as an iPhone gets an iPad's model, which the device lists
    and the selectors go by, and an iPad's short name if it never said its
    own. Every other device's model is left as its entities wrote it.
    """
    device = find_paired_device(dev_reg, device_id)
    if device is None:
        return
    form = entry_form(entry)
    changes: dict[str, str] = {}
    if device_name is not None:
        if device.name != device_name:
            changes["name"] = device_name
    elif form is not None and device.name == default_device_name(_DEVICE_KIND_IPHONE, None, device_id):
        changes["name"] = default_device_name(_DEVICE_KIND_IPHONE, None, device_id, form)
    if form is not None:
        model = device_model(_DEVICE_KIND_IPHONE, None, form)
        if device.model != model:
            changes["model"] = model
    if changes:
        dev_reg.async_update_device(device.id, **changes)


# `widget_secret_store.DEVICE_KIND_IPHONE`, repeated so this module keeps
# importing nothing but the constants.
_DEVICE_KIND_IPHONE = "iphone"


def paired_device_name(dev_reg: Any | None, entry: Any | None, device_id: str) -> str:
    """What a person calls a paired watch or iPhone.

    The name on its device page (a rename there wins), then the name the app
    reported (``entry.device_name``, ``entry`` being its secret store entry),
    then the short form the device page falls back to. Never the bare id,
    and never the entry's ``label``: that says how the device paired
    (``watch-code-pair``), not what it is called.
    """
    device = find_paired_device(dev_reg, device_id) if dev_reg is not None else None
    if device is not None and (device.name_by_user or device.name):
        return device.name_by_user or device.name
    name = getattr(entry, "device_name", None)
    if isinstance(name, str) and name.strip():
        return name.strip()
    return default_device_name(
        getattr(entry, "device_kind", None),
        getattr(entry, "platform", None),
        device_id,
        getattr(entry, "form", None),
    )


def page_changed_by(dev_reg: Any | None, entry: Any | None, by: str) -> str | None:
    """Who made a page another, for its earlier versions: None for Home
    Assistant itself, else the device's name. One that is no longer paired has
    no name left, and not even its kind is known."""
    if by == "panel":
        return None
    if entry is None and (dev_reg is None or find_paired_device(dev_reg, by) is None):
        return "a device that was removed"
    return paired_device_name(dev_reg, entry, by)


def parent_device_fields(dev_reg: Any | None, via_device: tuple[str, str]) -> dict[str, str]:
    """The DeviceInfo fields that put a device under ``via_device``.

    The new form names the parent by its registry id, so the parent must
    exist already; the integration creates its hub device before any platform
    sets up. Without a registry, or on a release before 2026.8, this is the
    old ``via_device`` identifier.
    """
    if dev_reg is None or not _has_new_lookups(dev_reg):
        return {"via_device": via_device}
    parent = find_device(dev_reg, via_device)
    return {"via_device_id": parent.id} if parent is not None else {}
