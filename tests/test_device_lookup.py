"""Unit tests for ``device_lookup.py``, the device registry lookups that
work on both sides of Home Assistant 2026.8.

From 2026.8 the registry has ``async_get_device_by_identifier`` and
``async_get_devices``, and ``async_get_device`` and a DeviceInfo's
``via_device`` are deprecated (they stop working in 2027.8). Before 2026.8
only the old forms exist. Pinned: each helper takes the new path when the
registry has it and never touches the old call there, and keeps the old
call on an older registry.

The area of a device too: a child device (from 2026.9) with no area of its own
is in its parent's. ``test_child_devices_home.py`` asks the same of Home
Assistant's own registries.
"""

from __future__ import annotations

import types

from device_lookup_loader import real_module

DOMAIN = "wrist_assistant"
WATCH = "0123456789abcdef"
HUB = (DOMAIN, "entry-1")


class OldRegistry:
    """A registry from before 2026.8: only ``async_get_device``."""

    def __init__(self, devices: dict[tuple[str, str], object]) -> None:
        self.devices = devices

    def async_get_device(self, *, identifiers):
        (identifier,) = identifiers
        return self.devices.get(identifier)


class NewRegistry:
    """A registry from 2026.8 on. The deprecated call raises, so a test
    fails if a helper still reaches it."""

    def __init__(self, devices: dict[tuple[str, str], object]) -> None:
        self.devices = devices
        self.by_identifier: list[tuple[tuple[str, str], str]] = []

    def async_get_device(self, **_):
        raise AssertionError("the deprecated async_get_device was called")

    def async_get_device_by_identifier(self, identifier, config_entry_id):
        self.by_identifier.append((identifier, config_entry_id))
        return self.devices.get(identifier)

    def async_get_devices(self, *, identifiers=None, connections=None, config_entry_id=None):
        return [self.devices[i] for i in identifiers or () if i in self.devices]


def _device(device_id: str) -> object:
    return types.SimpleNamespace(id=device_id)


def test_a_paired_device_is_found_on_an_old_registry() -> None:
    lookup = real_module()
    watch = _device("dev-watch")
    registry = OldRegistry({(DOMAIN, f"watch_{WATCH}"): watch})
    assert lookup.find_paired_device(registry, WATCH) is watch
    assert lookup.find_paired_device(registry, "someone-else") is None


def test_a_paired_device_is_found_on_a_new_registry_without_the_old_call() -> None:
    lookup = real_module()
    watch = _device("dev-watch")
    registry = NewRegistry({(DOMAIN, f"watch_{WATCH}"): watch})
    assert lookup.find_paired_device(registry, WATCH) is watch
    assert lookup.find_paired_device(registry, "someone-else") is None


def test_a_config_entry_narrows_the_new_lookup_to_that_entry() -> None:
    lookup = real_module()
    watch = _device("dev-watch")
    registry = NewRegistry({(DOMAIN, f"watch_{WATCH}"): watch})
    assert lookup.find_paired_device(registry, WATCH, "entry-1") is watch
    assert registry.by_identifier == [((DOMAIN, f"watch_{WATCH}"), "entry-1")]


def test_an_old_registry_keeps_the_via_device_identifier() -> None:
    lookup = real_module()
    registry = OldRegistry({HUB: _device("dev-hub")})
    assert lookup.parent_device_fields(registry, HUB) == {"via_device": HUB}


def test_no_registry_keeps_the_via_device_identifier() -> None:
    assert real_module().parent_device_fields(None, HUB) == {"via_device": HUB}


def test_a_new_registry_names_the_parent_by_its_id() -> None:
    lookup = real_module()
    registry = NewRegistry({HUB: _device("dev-hub")})
    assert lookup.parent_device_fields(registry, HUB) == {"via_device_id": "dev-hub"}


def test_a_new_registry_without_the_parent_links_nothing() -> None:
    assert real_module().parent_device_fields(NewRegistry({}), HUB) == {}


# ── paired_device_name ───────────────────────────────────────────────────


def _named(name_by_user: str | None, name: str | None) -> object:
    return types.SimpleNamespace(id="dev-watch", name_by_user=name_by_user, name=name)


def _entry(kind: str = "watch", device_name: str | None = None, label: str | None = None):
    return types.SimpleNamespace(device_kind=kind, device_name=device_name, label=label)


def test_a_rename_on_the_device_page_wins() -> None:
    registry = NewRegistry({(DOMAIN, f"watch_{WATCH}"): _named("Kitchen watch", "Watch")})
    name = real_module().paired_device_name(registry, _entry(device_name="Apple Watch"), WATCH)
    assert name == "Kitchen watch"


def test_the_device_page_name_comes_before_the_app_s() -> None:
    registry = OldRegistry({(DOMAIN, f"watch_{WATCH}"): _named(None, "Jesse's Watch")})
    name = real_module().paired_device_name(registry, _entry(device_name="Apple Watch"), WATCH)
    assert name == "Jesse's Watch"


def test_with_no_device_page_the_app_s_name_is_used() -> None:
    name = real_module().paired_device_name(NewRegistry({}), _entry(device_name=" Apple Watch "), WATCH)
    assert name == "Apple Watch"


def test_the_pairing_label_is_never_a_name() -> None:
    """A watch paired by code carries ``watch-code-pair`` as its label."""
    entry = _entry(label="watch-code-pair")
    assert real_module().paired_device_name(None, entry, WATCH) == f"Watch {WATCH[:8]}"


def test_the_fallback_says_iphone_for_an_iphone() -> None:
    assert real_module().paired_device_name(None, _entry("iphone"), WATCH) == f"iPhone {WATCH[:8]}"
    assert real_module().paired_device_name(None, None, WATCH) == f"Watch {WATCH[:8]}"


def test_who_changed_a_page() -> None:
    lookup = real_module()
    assert lookup.page_changed_by(None, None, "panel") is None, "Home Assistant itself"
    assert lookup.page_changed_by(None, None, "1a2b3c4d5e") == "a device that was removed"
    entry = _entry("iphone", device_name="Alex's iPhone")
    assert lookup.page_changed_by(None, entry, "1a2b3c4d5e") == "Alex's iPhone"


# ── the area of a device ──────────────────────────────────────────────


class _Devices:
    def __init__(self, **devices: object) -> None:
        self.held = devices

    def async_get(self, device_id):
        return self.held.get(device_id)


def test_a_child_with_no_area_is_in_its_parents() -> None:
    area = real_module().effective_area_id
    registry = _Devices(
        strip=types.SimpleNamespace(area_id="garage"), loose=types.SimpleNamespace(area_id=None),
    )

    def child(area_id, parent):
        return types.SimpleNamespace(area_id=area_id, parent_device_id=parent)

    assert area(registry, child(None, "strip")) == "garage"
    assert area(registry, child("porch", "strip")) == "porch"
    assert area(registry, child(None, "loose")) is None
    assert area(registry, child(None, "gone")) is None
    assert area(registry, None) is None


def test_the_area_on_a_registry_without_child_devices() -> None:
    """Before 2026.9 a device has no ``parent_device_id`` at all, and no
    second lookup is made."""
    area = real_module().effective_area_id
    assert area(object(), types.SimpleNamespace(area_id="garage")) == "garage"
    assert area(object(), types.SimpleNamespace(area_id=None)) is None


def test_every_device_on_both_kinds_of_registry() -> None:
    every = real_module().every_device
    strip, outlet = _device("strip"), _device("outlet")
    old = types.SimpleNamespace(devices={"strip": strip})
    assert every(old) == [strip]
    new = types.SimpleNamespace(devices=(strip,), child_devices=(outlet,))
    assert every(new) == [strip, outlet]


# ── the name of a device ──────────────────────────────────────────────


def _part(name, *, by_user=None, area_id=None, parent=None):
    device = types.SimpleNamespace(name=name, name_by_user=by_user, area_id=area_id)
    if parent is not None:
        device.parent_device_id = parent
    return device


def test_a_childs_name_goes_after_its_products() -> None:
    name = real_module().full_device_name
    registry = _Devices(
        box=_part("Garage Controller"), mine=_part("GC-2", by_user="Side garage"), lamp=_part("Lamp"), bare=_part(None),
    )
    for child, told in (
        (_part("Channel 1", parent="box"), "Garage Controller Channel 1"),
        (_part("Channel 1", parent="mine"), "Side garage Channel 1"),
        # Never twice, whatever stands between the words, and only whole words.
        (_part("Garage Controller Channel 1", parent="box"), "Garage Controller Channel 1"),
        (_part("garage-controller: 1", parent="box"), "garage-controller: 1"),
        (_part("Lamplight", parent="lamp"), "Lamp Lamplight"),
        # A person's name, and a child in a room of its own.
        (_part("Channel 1", by_user="Left door", parent="box"), "Left door"),
        (_part("Channel 1", area_id="porch", parent="box"), "Channel 1"),
        # Nothing to put in front, and no name.
        (_part("Channel 1", parent="bare"), "Channel 1"),
        (_part("Channel 1", parent="gone"), "Channel 1"),
        (_part(" ", parent="box"), None),
        # Not a child, as every device before 2026.9.
        (_part("Garage Controller"), "Garage Controller"),
        (None, None),
    ):
        assert name(registry, child) == told


def test_an_entitys_name_goes_after_the_product() -> None:
    lookup = real_module()
    registry = _Devices(box=_part("Garage Controller"), part=_part("Channel 1", parent="box"), other=_part("Hub"))

    def told(friendly, *, device="part", name=None, area_id=None):
        entry = types.SimpleNamespace(entity_id="cover.one", device_id=device, area_id=area_id, name=name)
        state = None if friendly is None else types.SimpleNamespace(attributes={"friendly_name": friendly})
        return lookup.full_entity_name(registry, entry, {"cover.one": state})

    assert told("Channel 1") == "Garage Controller Channel 1"
    assert told("Channel 1 Power") == "Garage Controller Channel 1 Power"
    for unchanged in (
        told("Garage Controller Channel 1"), told("Left door"), told("Channel 1 Door", name="Door"), told("Channel 1", area_id="porch"),
        told("Hub Power", device="other"), told("Hub", device=None), told("Hub", device="gone"), told(None),
    ):
        assert unchanged is None


# ── what only a whole product has ─────────────────────────────────────


class _Child:
    """A child device from 2027.9 on: it has no maker, model or version, and
    asking for one is an error, never a None."""

    parent_device_id = "strip"
    name = "Outlet 1"

    def __getattribute__(self, name):
        if name in ("manufacturer", "model", "model_id", "sw_version", "hw_version"):
            raise AssertionError(f"a child device was asked for its {name}")
        return super().__getattribute__(name)


def test_a_child_is_never_asked_for_its_maker() -> None:
    field = real_module().product_field
    strip = types.SimpleNamespace(manufacturer="Shelly", model="Strip 4", parent_device_id=None)
    before_2026_9 = types.SimpleNamespace(manufacturer="Shelly", model="Strip 4")
    for device in (strip, before_2026_9):
        assert (field(device, "manufacturer"), field(device, "model")) == ("Shelly", "Strip 4")
        # A field this Home Assistant does not have yet.
        assert field(device, "model_id") is None
    for key in ("manufacturer", "model", "model_id", "sw_version", "hw_version"):
        assert field(_Child(), key) is None
        assert field(None, key) is None
