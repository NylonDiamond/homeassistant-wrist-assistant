"""The mocks' house as Home Assistant would list it, for the tests of the
ready-made pages of live tiles (``test_live_pages.py``). ``THINGS`` maps each
thing on a mock page to its entity."""

from __future__ import annotations

from typing import Any

AREAS = [
    {"id": "living_room", "name": "Living Room", "floor_id": "ground"},
    {"id": "kitchen", "name": "Kitchen", "floor_id": "ground"},
    {"id": "hall", "name": "Hall", "floor_id": "ground"},
    {"id": "office", "name": "Office", "floor_id": "up"},
    {"id": "bedroom", "name": "Bedroom", "floor_id": "up"},
    {"id": "outside", "name": "Outside", "floor_id": None},
]
FLOORS = [{"id": "ground", "name": "Ground floor", "level": 0}, {"id": "up", "name": "Upstairs", "level": 1}]
ENERGY = {
    "energy_sources": [{"type": "grid", "stat_energy_from": "sensor.grid_energy"}],
    "device_consumption": [{"stat_consumption": "sensor.tv_plug_energy"}],
}

DIM = {"supported_color_modes": ["color_temp"], "brightness": 180}


def row(entity_id: str, name: str, area_id: str | None = None, **extra: Any) -> dict[str, Any]:
    return {
        "id": entity_id, "name": name, "area_id": area_id, "device_class": None, "device_id": None,
        "device_name": None, "device_model": None, "entity_category": None, "hidden": False, "platform": None,
        **extra,
    }


def thing(
    entity_id: str, name: str, area_id: str | None = None, state: str = "on",
    attributes: dict[str, Any] | None = None, **extra: Any,
) -> tuple[dict[str, Any], dict[str, Any]]:
    return row(entity_id, name, area_id, **extra), {"state": state, "attributes": attributes or {}}


def _light(entity_id: str, name: str, area_id: str) -> tuple[dict[str, Any], dict[str, Any]]:
    return thing(entity_id, name, area_id, attributes=dict(DIM))


def _plug(key: str, name: str, area_id: str, watts: str) -> list[tuple[dict[str, Any], dict[str, Any]]]:
    device = {"device_id": f"d_{key}", "device_name": name}
    return [
        thing(f"switch.{key}", name, area_id, device_class="outlet", **device),
        thing(f"sensor.{key}_power", f"{name} Power", area_id, watts, {"unit_of_measurement": "W"}, device_class="power", **device),
        thing(f"sensor.{key}_energy", f"{name} Energy", area_id, "1.2", {"unit_of_measurement": "kWh"}, device_class="energy", **device),
    ]


def _machine(key: str, name: str, area_id: str) -> list[tuple[dict[str, Any], dict[str, Any]]]:
    device = {"device_id": f"d_{key}", "device_name": name}
    return [
        thing(f"sensor.{key}_status", f"{name} Status", area_id, "run", device_class="enum", **device),
        thing(f"sensor.{key}_time_remaining", f"{name} Time Remaining", area_id, "42", {"unit_of_measurement": "min"}, device_class="duration", **device),
        thing(f"binary_sensor.{key}_door", f"{name} Door", area_id, "off", device_class="door", **device),
    ]


_CAR = {"device_id": "d_car", "device_name": "Alex's Car", "device_model": "Model 3", "platform": "teslemetry"}
_TV = {"device_id": "d_tv", "device_name": "Living Room TV", "platform": "androidtv_remote"}
_PHONE = {"device_id": "d_phone", "device_name": "Alex's Phone", "platform": "mobile_app"}

_EVERY: list[tuple[dict[str, Any], dict[str, Any]]] = [
    # lights
    _light("light.living_room_ceiling", "Living Room Ceiling", "living_room"),
    _light("light.living_room_sofa", "Living Room Sofa", "living_room"),
    _light("light.living_room_shelf", "Living Room Shelf", "living_room"),
    thing("light.living_room", "Living Room Lights", "living_room", attributes={
        **DIM, "entity_id": ["light.living_room_ceiling", "light.living_room_sofa", "light.living_room_shelf"]}),
    _light("light.kitchen_island", "Kitchen Island", "kitchen"),
    _light("light.kitchen_ceiling", "Kitchen Ceiling", "kitchen"),
    _light("light.bedroom_lamp", "Bedroom Bed Lamp", "bedroom"),
    _light("light.bedroom_ceiling", "Bedroom Ceiling", "bedroom"),
    _light("light.office_desk", "Office Desk", "office"),
    _light("light.hall", "Hall", "hall"),
    _light("light.porch", "Porch", "outside"),
    _light("light.garden", "Garden", "outside"),
    thing("light.router_led", "Router LED", "hall", entity_category="config"),
    thing("light.hidden", "Old Lamp", "hall", hidden=True),
    # scenes
    *(
        thing(f"scene.living_{word}", f"Living Room {word.title()}", "living_room", "2026-12-24T01:00:00")
        for word in ("night", "relax", "movie")
    ),
    thing("scene.goodbye", "Goodbye", None, "unknown"),
    # what locks and opens
    thing("lock.front_door", "Front Door", "hall", "locked", device_id="d_lock", device_name="Front Door"),
    thing("sensor.front_door_battery", "Front Door Battery", "hall", "88", {"unit_of_measurement": "%"}, device_class="battery",
          device_id="d_lock", device_name="Front Door"),
    thing("lock.back_door", "Back Door", "kitchen", "locked"),
    thing("lock.shed", "Shed", "outside", "unlocked"),
    thing("cover.garage", "Garage Door", "outside", "closed", {"supported_features": 11}, device_class="garage"),
    thing("cover.gate", "Gate", "outside", "closed", {"supported_features": 11}, device_class="gate"),
    thing("binary_sensor.front_door", "Front Door", "hall", "off", device_class="door"),
    thing("binary_sensor.patio_door", "Patio Door", "living_room", "on", device_class="door"),
    thing("binary_sensor.kitchen_window", "Kitchen Window", "kitchen", "off", device_class="window"),
    thing("binary_sensor.bedroom_window", "Bedroom Window", "bedroom", "off", device_class="window"),
    thing("binary_sensor.hall_motion", "Hall Motion", "hall", "off", device_class="motion"),
    thing("alarm_control_panel.home", "Alarm", None, "disarmed", {"supported_features": 7}),
    # cameras
    thing("camera.back_yard", "Backyard", "outside", "idle", device_id="d_cam3"),
    thing("camera.driveway", "Driveway", "outside", "idle", device_id="d_cam2"),
    thing("camera.front_door", "Front Door", "hall", "idle", device_id="d_cam1"),
    thing("camera.front_door_sub", "Front Door Sub", "hall", "idle", device_id="d_cam1"),
    thing("camera.living_room", "Living Room", "living_room", "idle", device_id="d_cam4"),
    # shades
    thing("cover.left", "Living Room Left Shade", "living_room", "open", {"supported_features": 15}, device_class="shade"),
    thing("cover.right", "Living Room Right Shade", "living_room", "open", {"supported_features": 15}, device_class="shade"),
    thing("cover.bedroom", "Bedroom Blinds", "bedroom", "open", {"supported_features": 255}, device_class="blind"),
    thing("cover.kitchen", "Kitchen Shade", "kitchen", "open", {"supported_features": 15}, device_class="shade"),
    # warm and cold
    thing("climate.home", "Home", "living_room", "heat", {"supported_features": 1}),
    thing("climate.bedroom", "Bedroom", "bedroom", "auto", {"supported_features": 1}),
    thing("fan.bedroom", "Bedroom Fan", "bedroom", "off", {"supported_features": 3}),
    thing("fan.purifier", "Office Purifier", "office", "on", {"supported_features": 1}),
    thing("humidifier.bedroom", "Bedroom Humidifier", "bedroom", "on"),
    thing("water_heater.garage", "Water Heater", None, "eco"),
    *(
        thing(f"sensor.{area}_temperature", f"{name} Temperature", area, "68", {"unit_of_measurement": "°F"}, device_class="temperature")
        for area, name in (("living_room", "Living Room"), ("kitchen", "Kitchen"), ("bedroom", "Bedroom"), ("office", "Office"), ("hall", "Hall"))
    ),
    thing("sensor.outside_temperature", "Outside Temperature", "outside", "28", {"unit_of_measurement": "°F"}, device_class="temperature"),
    thing("sensor.freezer", "Kitchen Freezer Temperature", "kitchen", "1", {"unit_of_measurement": "°F"}, device_class="temperature"),
    thing("sensor.office_co2", "Office CO2", "office", "1180", {"unit_of_measurement": "ppm"}, device_class="carbon_dioxide"),
    # what plays
    thing("media_player.living_room_tv", "Living Room TV", "living_room", "playing",
          {"supported_features": 4 + 2048, "source_list": ["Netflix", "YouTube"]}, device_class="tv", **_TV),
    thing("remote.living_room_tv", "Living Room TV", "living_room", "on", **_TV),
    thing("media_player.bedroom_tv", "Bedroom TV", "bedroom", "off", {"supported_features": 4}, device_class="tv"),
    thing("media_player.living_room", "Living Room", "living_room", "playing", {"supported_features": 4}, platform="music_assistant"),
    thing("media_player.living_room_2", "Living Room", "living_room", "playing", {"supported_features": 4}, platform="cast"),
    thing("media_player.kitchen", "Kitchen", "kitchen", "idle", {"supported_features": 4}, platform="music_assistant"),
    # machines
    *_machine("washer", "Washer", "hall"),
    *_machine("dryer", "Dryer", "hall"),
    *_machine("dishwasher", "Dishwasher", "kitchen"),
    *_machine("oven", "Oven", "kitchen"),
    thing("vacuum.downstairs", "Vacuum", None, "cleaning", {"supported_features": 16384}, device_id="d_robot"),
    thing("camera.vacuum_map", "Vacuum Map", None, "idle", device_id="d_robot"),
    thing("vacuum.upstairs", "Upstairs", None, "docked"),
    thing("lawn_mower.mower", "Mower", "outside", "docked"),
    thing("valve.lawn", "Lawn", "outside", "closed", device_class="water"),
    *_plug("tv_plug", "TV", "living_room", "118"),
    *_plug("desk_plug", "Desk", "office", "74"),
    *_plug("heater_plug", "Heater", "hall", "0"),
    *_plug("coffee_maker", "Coffee", "kitchen", "0"),
    # the day
    thing("weather.home", "Home", None, "clear-night"),
    thing("person.alex", "Alex", None, "home"),
    thing("person.sam", "Sam", None, "Work"),
    thing("person.mia", "Mia", None, "School"),
    thing("calendar.family", "Family", None, "off"),
    thing("calendar.holidays", "Holidays", None, "off"),
    thing("todo.home", "To Do", None, "4"),
    thing("todo.shopping", "Shopping", None, "7"),
    thing("timer.pasta", "Pasta", None, "active"),
    thing("timer.tea", "Tea", None, "idle"),
    thing("timer.hall_motion", "Hall Motion Delay", None, "idle"),
    # the car
    thing("sensor.car_battery", "Alex's Car Battery", None, "64", {"unit_of_measurement": "%"}, device_class="battery", **_CAR),
    thing("sensor.car_range", "Alex's Car Range", None, "211", {"unit_of_measurement": "mi"}, device_class="distance", **_CAR),
    thing("sensor.car_odometer", "Alex's Car Odometer", None, "12000", {"unit_of_measurement": "mi"}, device_class="distance", **_CAR),
    thing("lock.car_cable", "Alex's Car Charge Cable", None, "locked", **_CAR),
    thing("lock.car", "Alex's Car Doors", None, "locked", **_CAR),
    thing("climate.car", "Alex's Car Climate", None, "off", {"supported_features": 1}, **_CAR),
    thing("switch.car_charge", "Alex's Car Charge", None, "on", **_CAR),
    thing("device_tracker.car", "Alex's Car Location", None, "home", **_CAR),
    # a phone has a battery and a place too, and is no car
    thing("sensor.phone_battery", "Alex's Phone Battery", None, "82", {"unit_of_measurement": "%"}, device_class="battery", **_PHONE),
    thing("device_tracker.phone", "Alex's Phone", None, "home", **_PHONE),
]

THINGS = {
    "light.ceiling": "light.living_room_ceiling", "light.sofa": "light.living_room_sofa",
    "light.shelf": "light.living_room_shelf", "light.island": "light.kitchen_island",
    "light.kitchen": "light.kitchen_ceiling", "light.am_kitchen": "light.kitchen_ceiling",
    "light.bed": "light.bedroom_lamp", "light.bedceiling": "light.bedroom_ceiling",
    "light.desk": "light.office_desk", "light.hall": "light.hall", "light.porch": "light.porch",
    "light.garden": "light.garden",
    "lock.front": "lock.front_door", "lock.back": "lock.back_door", "lock.car": "lock.car",
    "cover.garage": "cover.garage", "cover.gate": "cover.gate",
    "window.kitchen": "binary_sensor.kitchen_window", "window.bedroom": "binary_sensor.bedroom_window",
    "door.patio": "binary_sensor.patio_door", "alarm.home": "alarm_control_panel.home",
    "camera.yard": "camera.back_yard",
    "cover.left": "cover.left", "cover.right": "cover.right", "cover.bedroom": "cover.bedroom",
    "cover.am_bedroom": "cover.bedroom", "cover.am_kitchen": "cover.kitchen",
    "climate.home": "climate.home", "climate.bedroom": "climate.bedroom", "fan.bedroom": "fan.bedroom",
    "fan.quiet": "fan.purifier", "humid.bedroom": "humidifier.bedroom", "heater.full": "water_heater.garage",
    "sensor.co2": "sensor.office_co2", "sensor.freezer": "sensor.freezer",
    "tv.living": "media_player.living_room_tv", "keys.living": "media_player.living_room_tv",
    "apps.living": "media_player.living_room_tv", "number.sound": "media_player.living_room_tv",
    "player.living": "media_player.living_room", "player.kitchen": "media_player.kitchen",
    "appliance.washer": "sensor.washer_status", "appliance.dryer": "sensor.dryer_status",
    "appliance.dish": "sensor.dishwasher_status", "appliance.oven": "sensor.oven_status",
    "vacuum.down": "vacuum.downstairs", "vacuum.up": "vacuum.upstairs", "mower.night": "lawn_mower.mower",
    "mower.shed": "lawn_mower.mower", "valve.grass": "valve.lawn",
    "plug.screen": "switch.tv_plug", "plug.desk": "switch.desk_plug", "plug.warmer": "switch.heater_plug",
    "plug.brewer": "switch.coffee_maker", "plug.am_coffee": "switch.coffee_maker",
    "weather.home": "weather.home", "weather.tomorrow": "weather.home", "weather.morning": "weather.home",
    "person.alex": "person.alex", "person.sam": "person.sam", "person.mia": "person.mia",
    "calendar.family": "calendar.family", "calendar.morning": "calendar.family",
    "todo.shopping": "todo.shopping", "timer.pasta": "timer.pasta", "timer.tea": "timer.tea",
    "cabin.main": "climate.car", "cabin.am": "climate.car",
    "house.leaving": "house.leaving", "house.lockup": "house.lockup",
}


def mock_home(without: tuple[str, ...] = ()) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    """The rows and the states, in the order Home Assistant lists them."""
    every = sorted((pair for pair in _EVERY if pair[0]["id"] not in without), key=lambda pair: (pair[0]["name"].casefold(), pair[0]["id"]))
    return [dict(found) for found, _ in every], {found["id"]: state for found, state in every}
