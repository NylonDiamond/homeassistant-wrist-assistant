"""The DeviceInfo of a paired watch or iPhone, ``build_device_info`` in
``widget_secret_store.py``, without Home Assistant.

A DeviceInfo is a dict before Home Assistant 2026.11 and a dataclass from then
on. Writing it like a dict stops working in 2027.12, and setting an attribute
never worked on the dict, so it is built in one go. Pinned on both shapes, with
the rule about names: a device a person renamed is sent with no name at all.
``test_device_info_home.py`` asks the same of a real device registry.
"""

from __future__ import annotations

import base64
import types

import pytest

from test_widget_secret_user_binding import _PKG, _loaded_store, _stub

SECRET = base64.b64encode(b"s" * 32).decode("ascii")
WATCH = "0123456789abcdef"
HUB = ("wrist_assistant", "entry-1")


class _DataclassInfo(types.SimpleNamespace):
    """The new shape: attributes only, so any use as a dict is a TypeError."""


@pytest.mark.parametrize("shape", [dict, _DataclassInfo])
@pytest.mark.parametrize(
    ("reported", "renamed", "name"),
    [
        ("Jesse's Apple Watch", None, "Jesse's Apple Watch"),
        (None, None, "Watch 01234567"),
        ("Jesse's Apple Watch", "Kitchen watch", None),
    ],
)
def test_the_name_is_sent_unless_a_person_renamed_the_device(shape, reported, renamed, name) -> None:
    device = types.SimpleNamespace(id="dev-watch", name="Watch", name_by_user=renamed)
    registry = types.SimpleNamespace(async_get_device=lambda identifiers: device)
    with _loaded_store() as mod:
        _stub(f"{_PKG}.const", PANEL_CONFIGURATION_URL="homeassistant://wrist-assistant")
        _stub("homeassistant.helpers.device_registry", DeviceInfo=shape, async_get=lambda _hass: registry)
        store = mod.WidgetSecretStore(object())
        store.register(WATCH, SECRET, None, device_name=reported)
        info = mod.build_device_info(store, WATCH, kind="watch", via_device=HUB, hass=object())
    fields = info if shape is dict else vars(info)
    assert type(info) is shape
    # Left out, never None: Home Assistant would write the None over the name.
    assert fields.get("name", "left out") == (name or "left out")
    assert fields["model"] == "Apple Watch" and fields["via_device"] == HUB
