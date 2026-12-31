"""The house of the nineteen pages of ``live_pages_looks.py``: that of the
second round of mocks (``live_home_more_rows.py``) with a bathroom, a laundry,
a garage, a dining room, a gym and a child's room, and what each of the pages
shows. Among them stands what is easily taken for it and opens the house: a
scene for the garage, a relay of its door, a script for the gate."""

from __future__ import annotations

from typing import Any

from live_home_more_rows import MORE_AREAS, SHADE, full_home
from live_home_rows import DIM, ENERGY, thing

PAGE_AREAS = [
    *MORE_AREAS,
    {"id": "bathroom", "name": "Bathroom", "floor_id": "up"},
    {"id": "laundry", "name": "Laundry", "floor_id": "ground"},
    {"id": "garage", "name": "Garage", "floor_id": "ground"},
    {"id": "dining", "name": "Dining Room", "floor_id": "ground"},
    {"id": "gym", "name": "Gym", "floor_id": "ground"},
    {"id": "kids", "name": "Kids Room", "floor_id": "up"},
]
# This home pays another price each hour.
HOURLY = ("sensor.price",)
PAGE_ENERGY = {
    **ENERGY,
    "energy_sources": [
        {"type": "grid", "stat_energy_from": "sensor.grid_energy", "stat_rate": "sensor.grid_power"},
        {"type": "solar", "stat_energy_from": "sensor.solar_energy", "stat_rate": "sensor.solar_power"},
        {"type": "battery", "stat_energy_from": "sensor.powerwall_out", "stat_energy_to": "sensor.powerwall_in"},
    ],
}
PERCENT = {"unit_of_measurement": "%"}
# It takes a song or a sound to play, beside its volume.
PLAYS = {"supported_features": 4 + 512}
_KEYS = {"device_id": "d_tag_keys", "device_name": "Keys Tag"}
_CONSOLE = {"device_id": "d_ps5", "device_name": "PlayStation 5"}
_WALL = {"device_id": "d_wall", "device_name": "Powerwall"}
_CO = {"device_id": "d_co", "device_name": "Garage CO"}


def _wh(key: str, name: str, **more: Any) -> tuple[dict[str, Any], dict[str, Any]]:
    return thing(f"sensor.{key}", name, None, "9.1", {"unit_of_measurement": "kWh"}, device_class="energy", **more)


def _watts(key: str, name: str, watts: str) -> tuple[dict[str, Any], dict[str, Any]]:
    return thing(f"sensor.{key}", name, None, watts, {"unit_of_measurement": "W"}, device_class="power")


_PAGES = [
    # the bathroom
    thing("light.mirror", "Bathroom Mirror", "bathroom", attributes=dict(DIM)),
    thing("light.bathroom", "Bathroom Ceiling", "bathroom", attributes=dict(DIM)),
    thing("sensor.bathroom_humidity", "Bathroom Humidity", "bathroom", "78", dict(PERCENT), device_class="humidity"),
    thing("climate.bathroom", "Bathroom Floor", "bathroom", "heat", {"supported_features": 1}),
    thing("switch.towels", "Bathroom Towel Warmer", "bathroom"),
    thing("media_player.bathroom", "Bathroom", "bathroom", "playing", dict(PLAYS), device_class="speaker"),
    thing("sensor.scale", "Bathroom Scale Weight", "bathroom", "168.4", {"unit_of_measurement": "lb"}, device_class="weight"),
    thing("binary_sensor.bathroom_leak", "Bathroom Leak", "bathroom", "off", device_class="moisture"),
    # the bedroom
    thing("number.bed_left", "Bed Left Side", "bedroom", "4", {"min": 0, "max": 10}),
    thing("number.bed_right", "Bed Right Side", "bedroom", "2", {"min": 0, "max": 10}),
    thing("number.bed_left_firmness", "Bed Left Firmness", "bedroom", "40", {"min": 0, "max": 100}),
    thing("light.bed_right", "Bedroom Right Bed Lamp", "bedroom", attributes=dict(DIM)),
    thing("media_player.bedroom", "Bedroom", "bedroom", "idle", dict(PLAYS), device_class="speaker"),
    thing("input_datetime.wake_up", "Wake Up", None, "06:45:00", {"has_time": True, "has_date": False}),
    thing("sensor.sleep_stage", "Sleep Stage", "bedroom", "deep"),
    # the living room
    thing("switch.fireplace", "Living Room Fireplace", "living_room", "off"),
    thing("scene.living_garage", "Living Room Open Garage", "living_room", "unknown"),
    # the laundry
    thing("valve.main", "Main Water", "laundry", "open", device_class="water"),
    thing("sensor.price", "Electricity Price", None, "0.21", {"unit_of_measurement": "$/kWh"}),
    thing("switch.iron", "Iron", "laundry", "on"),
    thing("light.laundry", "Laundry Ceiling", "laundry", attributes=dict(DIM)),
    # the garage
    thing("switch.machines", "Garage Machines", "garage", "off"),
    thing("switch.garage_opener", "Garage Door Opener", "garage", "off"),
    thing("switch.garage_relay", "Garage", "garage", "off"),
    thing("switch.garage_heater", "Garage Heater", "garage", "off"),
    thing("light.workbench", "Garage Workbench", "garage", attributes=dict(DIM)),
    thing("switch.dust", "Garage Dust Collector", "garage", "off"),
    thing("switch.charger", "Garage Charger", "garage", "on"),
    thing("binary_sensor.garage_co", "Garage CO", "garage", "off", device_class="carbon_monoxide", **_CO),
    # the hallway
    thing("device_tracker.keys", "Keys", None, "home", **_KEYS),
    thing("button.keys_ring", "Keys Play Sound", None, "unknown", **_KEYS),
    thing("device_tracker.backpack", "Backpack", None, "home"),
    thing("device_tracker.umbrella", "Umbrella", None, "not_home"),
    thing("device_tracker.wallet", "Wallet", None, "home"),
    thing("sensor.to_work", "Travel Time Work", None, "24", {"unit_of_measurement": "min"}, device_class="duration"),
    # the movie
    thing("script.snack", "Snack Break", "living_room", "off"),
    thing("input_boolean.quiet_bell", "Quiet Doorbell", None, "off"),
    thing("input_boolean.lights_up", "Lights Up After the Movie", None, "on"),
    # dinner
    thing("light.dining_1", "Dining Lamp Left", "dining", attributes=dict(DIM)),
    thing("light.dining_2", "Dining Lamp Right", "dining", attributes=dict(DIM)),
    thing("media_player.dining", "Dining Room", "dining", "playing", dict(PLAYS), device_class="speaker"),
    thing("input_text.dinner", "Dinner Menu", None, "Lasagna"),
    thing("switch.kids_wifi", "Kids Wi-Fi", None, "on"),
    thing("scene.dinner", "Dinner", None, "unknown"),
    # the game
    thing("remote.ps5", "PlayStation 5", "living_room", "on", **_CONSOLE),
    thing("media_player.ps5", "PlayStation 5", "living_room", "playing", {"supported_features": 384}, **_CONSOLE),
    thing("timer.turn", "Turn", None, "active"),
    # focus
    thing("timer.focus", "Focus", None, "active"),
    *(thing(f"input_boolean.{key}_notifications", f"{name} Notifications", None, "off") for key, name in (
        ("doorbell", "Doorbell"), ("laundry", "Laundry"), ("package", "Package"), ("vacuum", "Vacuum"))),
    thing("scene.office_focus", "Office Focus", "office", "unknown"),
    # the workout
    thing("light.gym", "Gym Ceiling", "gym", attributes=dict(DIM)),
    thing("timer.workout", "Workout", None, "active"),
    thing("media_player.gym", "Gym", "gym", "playing", dict(PLAYS), device_class="speaker"),
    thing("climate.gym", "Gym Thermostat", "gym", "cool", {"supported_features": 1}),
    thing("fan.gym", "Gym Fan", "gym", "on", {"supported_features": 1, "percentage": 66}),
    # the holidays
    thing("switch.christmas_tree", "Christmas Tree", "living_room", "on"),
    thing("switch.fairy_lights", "Fairy Lights", "living_room", "on"),
    thing("switch.garland", "Garland", "outside", "on"),
    thing("sensor.tree_water", "Christmas Tree Water", "living_room", "62", dict(PERCENT), device_class="moisture"),
    # a home that is simple
    thing("script.help", "Call for Help", None, "off"),
    # the child's room
    thing("light.kids_night", "Kids Room Night Light", "kids", attributes=dict(DIM)),
    thing("timer.teeth", "Brush Teeth", None, "active"),
    thing("media_player.kids", "Kids Room", "kids", "playing", dict(PLAYS), device_class="speaker"),
    thing("lock.kids", "Kids Room Door", "kids", "locked"),
    thing("camera.kids", "Kids Room", "kids", "idle", device_id="d_cam9"),
    thing("cover.kids", "Kids Room Shade", "kids", "open", dict(SHADE), device_class="shade"),
    # the weather and the power
    thing("sensor.weather_alerts", "Weather Alerts", None, "1"),
    thing("sensor.powerwall", "Powerwall Charge", None, "82", dict(PERCENT), device_class="battery", **_WALL),
    _wh("powerwall_out", "Powerwall Out", **_WALL), _wh("powerwall_in", "Powerwall In", **_WALL),
    _wh("solar_energy", "Solar Energy"), _watts("solar_power", "Solar Power", "3400"), _watts("grid_power", "Grid Power", "-1200"),
    *(thing(f"binary_sensor.{key}_door", f"{key.title()} Door", None, "off", device_class="door") for key in ("side", "balcony", "basement")),
    thing("binary_sensor.smoke", "Hall Smoke", "hall", "off", device_class="smoke"),
    thing("automation.sunny", "Dishwasher When Sunny", None, "on"),
    thing("automation.sunset", "Lights at Sunset and Sun", None, "on"),
]


def pages_home(without: tuple[str, ...] = ()) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    """The rows and the states, in the order Home Assistant lists them. The
    garage's door and the machines stand in the rooms this house has for them."""
    rows, states = full_home(without)
    more = [pair for pair in _PAGES if pair[0]["id"] not in without]
    rows = sorted([*rows, *(dict(row) for row, _ in more)], key=lambda row: (row["name"].casefold(), row["id"]))
    for row in rows:
        if row["id"] == "cover.garage":
            row["area_id"] = "garage"
        elif row.get("device_id") in ("d_washer", "d_dryer") or row["id"] == "binary_sensor.laundry_leak":
            row["area_id"] = "laundry"
    return rows, {**states, **{row["id"]: state for row, state in more}}
