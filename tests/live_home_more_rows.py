"""The house of the second round of mocks: that of the first
(``live_home_rows.py``) with a nursery, a guest room, a pool, a cat and all
that has to be looked after, for ``test_live_pages_more.py``."""

from __future__ import annotations

from typing import Any

from live_home_rows import AREAS, DIM, mock_home, thing

MORE_AREAS = [
    *AREAS,
    {"id": "nursery", "name": "Nursery", "floor_id": "up"},
    {"id": "guest_room", "name": "Guest Room", "floor_id": "up"},
    {"id": "pool", "name": "Pool", "floor_id": None},
]
COLOR = {"supported_color_modes": ["color_temp", "hs"], "brightness": 180}
# Open, close, stop and any place between, and the same without the place.
SHADE, ONLY_ENDS = {"supported_features": 15}, {"supported_features": 11}

_FEEDER = {"device_id": "d_feeder", "device_name": "Cat Feeder"}
_PRINTER = {"device_id": "d_printer", "device_name": "3D Printer"}
_ROUTER = {"device_id": "d_router", "device_name": "Router"}
_CAMERA = {"device_id": "d_cam1", "device_name": "Front Door"}


def _battery(key: str, name: str, percent: str) -> tuple[dict[str, Any], dict[str, Any]]:
    return thing(f"sensor.{key}_battery", f"{name} Battery", None, percent, {"unit_of_measurement": "%"},
                 device_class="battery", entity_category="diagnostic", device_id=f"d_{key}", device_name=name)


def _plant(key: str, percent: str) -> tuple[dict[str, Any], dict[str, Any]]:
    return thing(f"sensor.{key}_moisture", f"{key.title()} Moisture", "living_room", percent, {"unit_of_measurement": "%"},
                 device_class="moisture")


_MORE = [
    # shades
    thing("cover.bedroom_curtain", "Bedroom Curtain", "bedroom", "open", dict(SHADE), device_class="curtain"),
    thing("cover.kitchen_door", "Kitchen Patio Shade", "kitchen", "open", dict(SHADE), device_class="shade"),
    thing("cover.kitchen_roof", "Kitchen Roof Shade", "kitchen", "open", dict(ONLY_ENDS), device_class="shade"),
    thing("cover.terrace", "Awning", "outside", "closed", dict(SHADE), device_class="awning"),
    thing("cover.office", "Office Shade", "office", "open", dict(SHADE), device_class="shade"),
    thing("cover.nursery", "Nursery Shade", "nursery", "closed", dict(ONLY_ENDS), device_class="shade"),
    thing("cover.guest_room", "Guest Room Shade", "guest_room", "open", dict(ONLY_ENDS), device_class="blind"),
    thing("sun.sun", "Sun", None, "above_horizon"),
    # the office
    thing("climate.office", "Office Thermostat", "office", "heat", {"supported_features": 1}),
    thing("number.standing_desk", "Office Standing Desk", "office", "42", {"unit_of_measurement": "in", "min": 29, "max": 49}),
    thing("input_boolean.in_a_call", "In a Call", None, "off"),
    thing("switch.monitors", "Office Monitors", "office"),
    thing("media_player.office", "Office", "office", "idle", {"supported_features": 4}, device_class="speaker"),
    # the nursery
    thing("camera.nursery", "Nursery", "nursery", "idle", device_id="d_cam5"),
    thing("sensor.nursery_sound", "Nursery Sound", "nursery", "38", {"unit_of_measurement": "dB"}, device_class="sound_pressure"),
    thing("light.nursery_night", "Nursery Night Light", "nursery", attributes=dict(COLOR)),
    thing("light.nursery_ceiling", "Nursery Ceiling", "nursery", attributes=dict(DIM)),
    *(thing(f"script.nursery_{word}", f"Nursery {name}", "nursery", "off") for word, name in (
        ("rain", "Rain Sound"), ("waves", "Waves"), ("noise", "White Noise"), ("stop", "Stop Sounds"))),
    thing("script.nursery_door", "Nursery Open Door", "nursery", "off"),
    thing("sensor.nursery_temperature", "Nursery Temperature", "nursery", "70", {"unit_of_measurement": "°F"}, device_class="temperature"),
    # the guests
    thing("light.guest_room", "Guest Room Lamp", "guest_room", attributes=dict(DIM)),
    thing("climate.guest_room", "Guest Room", "guest_room", "heat", {"supported_features": 1}),
    thing("lock.guest_room", "Guest Room Door", "guest_room", "locked"),
    thing("camera.guest_room", "Guest Room", "guest_room", "idle", device_id="d_cam6"),
    thing("media_player.guest_room_tv", "Guest Room TV", "guest_room", "off",
          {"supported_features": 4 + 2048, "source_list": ["Netflix"]}, device_class="tv"),
    # nobody is home
    thing("automation.lived_in", "Lights Look Lived In", None, "on"),
    thing("automation.garage_away", "Open Garage When Away Ends", None, "on"),
    thing("binary_sensor.laundry_leak", "Laundry Leak", "hall", "off", device_class="moisture"),
    thing("binary_sensor.kitchen_leak", "Kitchen Sink Leak", "kitchen", "off", device_class="moisture"),
    _plant("monstera", "18"), _plant("basil", "44"), _plant("fig", "31"),
    # a party
    thing("light.party", "Party Lights", "living_room", attributes=dict(COLOR)),
    # the cat
    thing("button.feeder_feed", "Cat Feeder Feed", "kitchen", "unknown", **_FEEDER),
    thing("sensor.feeder_today", "Cat Feeder Feedings Today", "kitchen", "2", **_FEEDER),
    thing("lock.cat_flap", "Cat Flap", "kitchen", "locked"),
    thing("switch.heat_lamp", "Heat Lamp", "living_room", "on"),
    thing("sensor.aquarium_temperature", "Aquarium Temperature", "living_room", "77", {"unit_of_measurement": "°F"}, device_class="temperature"),
    # the pool
    thing("climate.hot_tub", "Hot Tub", "pool", "heat", {"supported_features": 1}),
    thing("switch.pool_pump", "Pool Pump", "pool"),
    thing("switch.pool_jets", "Pool Jets", "pool", "off"),
    thing("switch.heating_pump", "Heating Pump", "hall"),
    thing("light.pool", "Pool Light", "pool", attributes=dict(COLOR)),
    # what the house needs
    thing("update.core", "Home Assistant Core Update", None, "on", entity_category="config"),
    thing("update.router", "Router Update", None, "off", entity_category="config", **_ROUTER),
    _battery("hall_motion", "Hall Motion", "12"), _battery("patio_door", "Patio Door", "71"),
    thing("calendar.trash", "Trash", None, "off", {"start_time": "2026-12-26 00:00:00"}),
    thing("sensor.download", "Router Download Speed", None, "412", {"unit_of_measurement": "Mbit/s"}, device_class="data_rate", **_ROUTER),
    thing("sensor.upload", "Router Upload Speed", None, "38", {"unit_of_measurement": "Mbit/s"}, device_class="data_rate", **_ROUTER),
    thing("button.router_restart", "Router Restart", None, "unknown", device_class="restart", entity_category="config", **_ROUTER),
    thing("sensor.printer_progress", "3D Printer Print Progress", None, "62", {"unit_of_measurement": "%"}, **_PRINTER),
    thing("sensor.printer_status", "3D Printer Print Status", None, "printing", **_PRINTER),
    # at the door
    thing("binary_sensor.front_door_visitor", "Front Door Visitor", "hall", "off", **_CAMERA),
    thing("binary_sensor.front_door_moves", "Front Door Motion", "hall", "off", device_class="motion", **_CAMERA),
    thing("sensor.packages_today", "Packages Arriving Today", None, "1", {"unit_of_measurement": "packages"}),
    thing("sensor.packages_transit", "Packages In Transit", None, "2", {"unit_of_measurement": "packages"}),
]


def full_home(without: tuple[str, ...] = ()) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    """The rows and the states, in the order Home Assistant lists them."""
    rows, states = mock_home(without)
    more = [pair for pair in _MORE if pair[0]["id"] not in without]
    rows = sorted([*rows, *(dict(row) for row, _ in more)], key=lambda row: (row["name"].casefold(), row["id"]))
    return rows, {**states, **{row["id"]: state for row, state in more}}
