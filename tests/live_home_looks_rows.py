"""The house of the third round of mocks: that of the second
(``live_home_more_rows.py``) with all that the later looks show, for
``test_live_looks.py``. Beside each thing stands what is easily taken for it: a
car's lock, the fridge's door, a script that opens the garage."""

from __future__ import annotations

from typing import Any

from live_home_more_rows import MORE_AREAS, full_home
from live_home_rows import thing

LOOK_AREAS = [
    *MORE_AREAS,
    {"id": "garage", "name": "Garage", "floor_id": "ground"},
    {"id": "laundry", "name": "Laundry", "floor_id": "ground"},
    {"id": "coop", "name": "Chicken Coop", "floor_id": None},
]


def _device(key: str, name: str, **more: Any) -> dict[str, Any]:
    return {"device_id": f"d_{key}", "device_name": name, **more}


_LAMP = _device("chandelier", "Dining Lamp")
_SHELF = _device("shelf", "Shelf Strip")
_FLAP = _device("cat_flap2", "Smart Flap")
_KETTLE = _device("kettle", "Kettle")
_SOUND = _device("sound_machine", "Sound Machine")
_PROJECTOR = _device("projector", "Projector")
_CONSOLE = _device("console", "Console")
_BOX = _device("film_box", "Film Box")
_TAG = _device("tag", "Suitcase Tag")
_SAM = _device("sam_phone", "Sam's Phone", platform="mobile_app")
_BELL = _device("bell", "Doorbell")
_SMOKE = _device("smoke", "Hall Smoke Alarm")
_CO = _device("co", "Hall CO Alarm")
_LEAK = _device("leak", "Laundry Leak")
_POWERWALL = _device("powerwall", "Powerwall")
_SOLAR = _device("solar", "Solar")
_GRID = _device("grid", "Grid Meter")
_WATER = _device("water", "Water Meter")
_CHARGER = _device("charger", "Wallbox")
_STATION = _device("station", "Weather Station")
_COFFEE = _device("espresso", "Espresso Machine")
_OVEN = _device("smart_oven", "Smart Oven")
_FRIDGE = _device("fridge", "Fridge")
_DISHES = _device("dishwasher", "Dishwasher")
_WASHER = _device("washer", "Washer")
_MOWER = _device("mower2", "Grass Robot")
_ROBOT = _device("robot2", "Robot")
_CAR = _device("van", "Family Car", device_model="EV Van", platform="tessie")
_DRIP = _device("drip", "Garden Watering")
_TANK = _device("aquarium", "Aquarium")
_SMOKER = _device("smoker", "Smoker")
_MEATER = _device("meater", "Meater")
_RAIN = _device("rain", "Rain Barrel")
_SAUNA = _device("sauna", "Sauna")
_BARREL_SAUNA = _device("barrel_sauna", "Barrel Sauna")
_DEXCOM = _device("dexcom", "Dexcom")
_LIFT = _device("lift", "Lift Desk")
_PURIFIER = _device("fog", "Humidifier")
_LITTER = _device("litter_robot", "Litter-Robot 4", device_model="Litter-Robot 4", platform="litterrobot")
_SCOOPER = _device("scooper", "Litter Box")
_LUNA = _device("luna", "Luna")
_PIHOLE = _device("pihole", "Pi-hole")
_PRINTER = _device("printer", "Photo Printer")
_BAMBU = _device("bambu", "Bambu")
_HUSH = _device("hush", "Hush")
_RING = _device("ring", "Sleep Ring")
_SPA = _device("spa", "Hot Tub")
_TANK = _device("tank", "Water Tank")

PERCENT = {"unit_of_measurement": "%"}
WATT = {"unit_of_measurement": "W"}
KWH = {"unit_of_measurement": "kWh"}
MINUTES = {"unit_of_measurement": "min"}
WARM = {"unit_of_measurement": "°F"}
VOLUME = {"supported_features": 4}


def _sensor(key: str, name: str, area: str | None, state: str, kind: str | None = None,
            attributes: dict[str, Any] | None = None, **more: Any) -> tuple[dict[str, Any], dict[str, Any]]:
    return thing(f"sensor.{key}", name, area, state, attributes, device_class=kind, **more)


_LOOKS = [
    # lights
    thing("light.dining_lamp", "Dining Lamp", "kitchen", attributes={
        "supported_color_modes": ["brightness"], "entity_id": ["light.bulb_1", "light.bulb_2", "light.bulb_3"]}, **_LAMP),
    *(thing(f"light.bulb_{n}", f"Dining Bulb {n}", "kitchen", attributes={"supported_color_modes": ["brightness"]}, **_LAMP) for n in (1, 2, 3)),
    thing("light.shelf_main", "Shelf Strip Main", "office", attributes={"supported_color_modes": ["hs"]}, **_SHELF),
    *(thing(f"light.shelf_{n}", f"Shelf Strip Part {n}", "office", attributes={"supported_color_modes": ["hs"]}, **_SHELF) for n in (1, 2)),
    # What opens, locks or guards the house, and is easily taken for a key.
    thing("script.open_garage", "Open Garage", "living_room", "off"),
    thing("script.unlock_front_door", "Unlock Front Door", None, "off"),
    thing("script.disarm", "Disarm Alarm", None, "off"),
    thing("scene.open_gate", "Open Gate", "living_room", "unknown"),
    thing("switch.garage_opener", "Garage Door Opener", "garage", "off"),
    thing("switch.gate_relay", "Gate", "living_room", "off"),
    thing("switch.siren", "Indoor Siren", "living_room", "off"),
    thing("button.garage_toggle", "Garage Toggle", "garage", "unknown"),
    thing("input_boolean.alarm_armed", "Alarm Armed", None, "off"),
    thing("automation.open_gate", "Open Gate for Mail", None, "on"),
    thing("siren.house", "House Siren", None, "off"),
    thing("lock.car_trunk", "Family Car Trunk", None, "locked", **_CAR),
    # what a door has, and what is no door of the house
    thing("binary_sensor.fridge_door", "Fridge Door", "kitchen", "off", device_class="door", **_FRIDGE),
    thing("binary_sensor.mailbox", "Mailbox Door", "outside", "off", device_class="opening"),
    thing("binary_sensor.front_door_contact", "Front Door Contact", "hall", "off", device_class="door", device_id="d_lock", device_name="Front Door"),
    thing("binary_sensor.van_window", "Family Car Window", None, "off", device_class="window", **_CAR),
    # the cat
    thing("binary_sensor.miso", "Cat Miso Inside", None, "on", device_class="presence"),
    thing("device_tracker.miso", "Cat Miso Collar", None, "home"),
    thing("select.flap_mode", "Cat Flap Mode", "kitchen", "open", attributes={"options": ["open", "locked in", "locked out"]}, **_FLAP),
    # warm and cold
    thing("climate.living_ac", "Living Room AC", "living_room", "cool", {"hvac_modes": ["off", "cool", "dry"], "supported_features": 1}),
    thing("climate.bath", "Bath Radiator", "hall", "heat", {"hvac_modes": ["off", "heat"], "supported_features": 1}),
    thing("humidifier.fog", "Living Room Humidifier", "living_room", "on", **_PURIFIER),
    _sensor("fog_humidity", "Living Room Humidity", "living_room", "44", "humidity", dict(PERCENT), **_PURIFIER),
    _sensor("fog_tank", "Water Tank", "living_room", "60", None, dict(PERCENT), **_PURIFIER),
    thing("water_heater.kettle", "Kettle", "kitchen", "eco", **_KETTLE),
    _sensor("kettle_power", "Kettle Power", "kitchen", "1900", "power", dict(WATT), **_KETTLE),
    _sensor("kettle_ready", "Kettle Ready In", "kitchen", "3", "duration", dict(MINUTES), **_KETTLE),
    _sensor("kettle_showers", "Hot Water Showers", "kitchen", "4", **_KETTLE),
    _sensor("living_pm25", "Living Room Particles", "living_room", "9", "pm25", {"unit_of_measurement": "µg/m³"}),
    thing("fan.living_purifier", "Living Room Purifier", "living_room", "on"),
    _sensor("living_co2", "Living Room CO2", "living_room", "700", "carbon_dioxide", {"unit_of_measurement": "ppm"}),
    # what plays
    thing("media_player.sound_machine", "Sound Machine", "nursery", "on", dict(VOLUME), **_SOUND),
    thing("select.sound_machine", "Sound Machine Sound", "nursery", "rain", attributes={"options": ["rain", "waves"]}, **_SOUND),
    thing("number.sound_machine_volume", "Sound Machine Volume", "nursery", "30", **_SOUND),
    thing("switch.sound_machine", "Sound Machine Power", "nursery", "on", **_SOUND),
    thing("media_player.kitchen_speaker", "Kitchen Speaker", "kitchen", "idle", {"supported_features": 4 + 524288}, device_class="speaker"),
    thing("tts.home", "Home Voice", None, "unknown"),
    thing("media_player.projector", "Projector", "living_room", "on", {"supported_features": 4 + 2048}, device_class="tv", **_PROJECTOR),
    thing("switch.projector", "Projector Power", "living_room", "on", **_PROJECTOR),
    thing("cover.projector_screen", "Projector Screen", "living_room", "closed", {"supported_features": 3}, device_class="shade"),
    _sensor("projector_lamp", "Projector Lamp Hours", "living_room", "840", "duration", {"unit_of_measurement": "h"}, **_PROJECTOR),
    thing("media_player.console", "Console", "living_room", "playing", dict(VOLUME), **_CONSOLE),
    thing("media_player.film_box", "Film Box", "living_room", "playing",
          {"supported_features": 4 + 512 + 131072, "media_content_type": "movie"}, device_class="tv", **_BOX),
    thing("remote.film_box", "Film Box", "living_room", "on", **_BOX),
    thing("remote.console", "Console", "living_room", "on", **_CONSOLE),
    _sensor("pad_battery", "Controller Battery", "living_room", "70", "battery", dict(PERCENT), **_CONSOLE),
    # people and their things
    thing("zone.home", "Home", None, "2"), thing("zone.work", "Work", None, "0"), thing("zone.school", "School", None, "1"),
    _sensor("alex_way_home", "Alex Travel Time Home", None, "18", "duration", dict(MINUTES)),
    _sensor("commute", "Commute Time Work", None, "32", "duration", dict(MINUTES)),
    thing("device_tracker.sam_phone", "Sam's Phone", None, "not_home", {"latitude": 1.0, "longitude": 2.0}, **_SAM),
    _sensor("sam_phone_battery", "Sam's Phone Battery", None, "41", "battery", dict(PERCENT), entity_category="diagnostic", **_SAM),
    _sensor("sam_phone_battery_state", "Sam's Phone Battery State", None, "Charging", **_SAM),
    _sensor("sam_eta", "Sam's Phone Travel Time", None, "12", "duration", dict(MINUTES), **_SAM),
    _sensor("sam_distance", "Sam's Phone Distance", None, "8", "distance", {"unit_of_measurement": "mi"}, **_SAM),
    thing("device_tracker.suitcase", "Suitcase", None, "home", **_TAG),
    thing("button.suitcase_ring", "Suitcase Play Sound", None, "unknown", **_TAG),
    thing("input_boolean.dog_walk", "Dog Walk", None, "off"),
    # what guards
    thing("binary_sensor.kitchen_motion", "Kitchen Motion", "kitchen", "off", device_class="motion"),
    thing("binary_sensor.garden_motion", "Garden Motion", "outside", "off", device_class="motion"),
    thing("camera.bell", "Doorbell", "outside", "idle", **_BELL),
    thing("event.bell", "Doorbell Ring", "outside", "unknown", device_class="doorbell", **_BELL),
    thing("binary_sensor.bell_person", "Doorbell Person", "outside", "off", device_class="occupancy", **_BELL),
    thing("light.bell", "Doorbell Light", "outside", **_BELL),
    thing("image.bell", "Doorbell Last Visitor", "outside", "2026-12-25T10:00:00", **_BELL),
    thing("binary_sensor.smoke", "Hall Smoke", "hall", "off", device_class="smoke", **_SMOKE),
    _sensor("smoke_battery", "Hall Smoke Battery", "hall", "90", "battery", dict(PERCENT), entity_category="diagnostic", **_SMOKE),
    thing("button.smoke_test", "Hall Smoke Self Test", "hall", "unknown", entity_category="diagnostic", **_SMOKE),
    thing("button.smoke_hush", "Hall Smoke Hush", "hall", "unknown", entity_category="config", **_SMOKE),
    thing("binary_sensor.co", "Hall Carbon Monoxide", "hall", "off", device_class="carbon_monoxide", **_CO),
    _sensor("co_level", "Hall Carbon Monoxide Level", "hall", "0", "carbon_monoxide", {"unit_of_measurement": "ppm"}, **_CO),
    thing("binary_sensor.leak", "Laundry Floor Leak", "laundry", "off", device_class="moisture", **_LEAK),
    _sensor("leak_battery", "Laundry Leak Battery", "laundry", "80", "battery", dict(PERCENT), entity_category="diagnostic", **_LEAK),
    thing("valve.main", "Main Water Shutoff", "laundry", "open", device_class="water"),
    thing("valve.gas", "Gas Shutoff Valve", "laundry", "open", device_class="gas"),
    thing("binary_sensor.pipe", "Pipe Frost", "laundry", "off", device_class="cold"),
    thing("binary_sensor.mains", "Mains Power", None, "on", device_class="power"),
    thing("binary_sensor.internet", "Internet", None, "on", device_class="connectivity", entity_category="diagnostic"),
    # power
    _sensor("grid_power", "Grid Power", None, "900", "power", dict(WATT), **_GRID),
    _sensor("grid_energy", "Grid Energy", None, "8123", "energy", dict(KWH), **_GRID),
    _sensor("grid_cost", "Grid Energy Cost", None, "2.31", "monetary", {"unit_of_measurement": "USD"}, **_GRID),
    _sensor("grid_price", "Electricity Price", None, "0.21", None, {"unit_of_measurement": "USD/kWh"}),
    _sensor("gas_price", "Gas Price", None, "1.10", None, {"unit_of_measurement": "USD"}),
    _sensor("solar_energy", "Solar Energy", None, "4021", "energy", dict(KWH), **_SOLAR),
    _sensor("solar_power", "Solar Power", None, "2100", "power", dict(WATT), **_SOLAR),
    _sensor("powerwall_level", "Powerwall Level", None, "72", "battery", dict(PERCENT), **_POWERWALL),
    _sensor("powerwall_power", "Powerwall Power", None, "-400", "power", dict(WATT), **_POWERWALL),
    _sensor("powerwall_left", "Powerwall Energy Left", None, "9.7", "energy_storage", dict(KWH), **_POWERWALL),
    _sensor("powerwall_capacity", "Powerwall Capacity", None, "13.5", "energy_storage", dict(KWH), **_POWERWALL),
    _sensor("powerwall_runtime", "Powerwall Backup Time Left", None, "600", "duration", dict(MINUTES), **_POWERWALL),
    thing("number.powerwall_reserve", "Powerwall Reserve", None, "20", **_POWERWALL),
    _sensor("water", "Water Used", None, "310", "water", {"unit_of_measurement": "gal"}, **_WATER),
    thing("valve.house", "House Water", None, "open", device_class="water", **_WATER),
    _sensor("water_flow", "Water Flow", None, "0", "volume_flow_rate", {"unit_of_measurement": "gal/min"}, **_WATER),
    _sensor("gas_used", "Gas Used", None, "88", "gas", {"unit_of_measurement": "ft³"}),
    thing("binary_sensor.charger", "Wallbox Charging", "garage", "on", device_class="battery_charging", **_CHARGER),
    thing("switch.charger", "Wallbox Charge", "garage", "on", **_CHARGER),
    thing("switch.charger_led", "Wallbox Charge LED", "garage", "on", **_CHARGER),
    thing("lock.charger_cable", "Wallbox Cable Lock", "garage", "locked", **_CHARGER),
    _sensor("charger_session", "Wallbox Session Energy", "garage", "12", "energy", dict(KWH), **_CHARGER),
    _sensor("charger_total", "Wallbox Total Energy", "garage", "2012", "energy", dict(KWH), **_CHARGER),
    _sensor("charger_power", "Wallbox Power", "garage", "7200", "power", dict(WATT), **_CHARGER),
    _sensor("server_cpu", "Server CPU Usage", None, "21", None, dict(PERCENT), entity_category="diagnostic"),
    _sensor("server_cpu_temp", "Server CPU Temperature", None, "110", "temperature", dict(WARM), entity_category="diagnostic"),
    # the sky
    thing("weather.station", "Weather Station", "outside", "sunny", **_STATION),
    _sensor("station_wind", "Station Wind Speed", "outside", "9", "wind_speed", {"unit_of_measurement": "mph"}, **_STATION),
    _sensor("station_gust", "Station Wind Gust", "outside", "16", "wind_speed", {"unit_of_measurement": "mph"}, **_STATION),
    _sensor("station_direction", "Station Wind Direction", "outside", "220", "wind_direction", {"unit_of_measurement": "°"}, **_STATION),
    _sensor("pollen_grass", "Grass Pollen", None, "3"), _sensor("pollen_tomorrow", "Grass Pollen Tomorrow", None, "4"),
    _sensor("tide", "Harbor Tide", None, "High"), _sensor("tide_box", "Laundry Tide Box Battery", None, "80", "battery", dict(PERCENT)),
    _sensor("moon_phase", "Moon Phase", None, "full_moon", "enum"),
    thing("binary_sensor.storm", "Weather Alert", None, "off", device_class="safety"),
    # the day
    thing("input_datetime.wake", "Wake Up Alarm", None, "06:45:00", {"has_time": True, "has_date": False}),
    _sensor("alarm_panel_changed", "Alarm Panel Last Changed", None, "2026-12-25T10:00:00", "timestamp"),
    _sensor("bus", "Next Bus Main Street", None, "7", None, dict(MINUTES)),
    thing("input_select.dinner", "Dinner Tonight", None, "Pizza"),
    thing("input_text.note", "Fridge Note", None, "Milk"),
    thing("calendar.birthdays", "Birthdays", None, "off"),
    thing("counter.eggs", "Eggs Today", "coop", "4"),
    # machines
    thing("switch.espresso", "Espresso Machine", "kitchen", "on", **_COFFEE),
    thing("select.espresso_program", "Espresso Machine Drink", "kitchen", "Latte", attributes={"options": ["Latte", "Lungo"]}, **_COFFEE),
    thing("select.espresso_strength", "Espresso Machine Bean Amount", "kitchen", "Mild", attributes={"options": ["Mild", "Strong"]}, **_COFFEE),
    thing("button.espresso_double", "Espresso Machine Double Espresso", "kitchen", "unknown", **_COFFEE),
    thing("button.espresso_descale", "Espresso Machine Descale", "kitchen", "unknown", **_COFFEE),
    thing("button.espresso_stop", "Espresso Machine Stop", "kitchen", "unknown", **_COFFEE),
    _sensor("espresso_state", "Espresso Machine Status", "kitchen", "ready", "enum", **_COFFEE),
    _sensor("espresso_left", "Espresso Machine Remaining Time", "kitchen", "1", "duration", dict(MINUTES), **_COFFEE),
    _sensor("espresso_progress", "Espresso Machine Progress", "kitchen", "10", None, dict(PERCENT), **_COFFEE),
    _sensor("oven_state", "Smart Oven Operation State", "kitchen", "run", "enum", **_OVEN),
    _sensor("oven_progress", "Smart Oven Progress", "kitchen", "55", None, dict(PERCENT), **_OVEN),
    _sensor("oven_finish", "Smart Oven Finish Time", "kitchen", "2026-12-25T18:00:00", "timestamp", **_OVEN),
    _sensor("oven_temperature", "Smart Oven Temperature", "kitchen", "350", "temperature", dict(WARM), **_OVEN),
    _sensor("oven_probe", "Smart Oven Meat Probe", "kitchen", "120", "temperature", dict(WARM), **_OVEN),
    thing("number.oven_setpoint", "Smart Oven Setpoint", "kitchen", "350", device_class="temperature", **_OVEN),
    thing("light.oven", "Smart Oven Light", "kitchen", "off", **_OVEN),
    _sensor("dishwasher_progress", "Dishwasher Progress", "kitchen", "30", None, dict(PERCENT), **_DISHES),
    _sensor("washer_progress", "Washer Progress", "hall", "60", None, dict(PERCENT), **_WASHER),
    _sensor("washer_power", "Washer Power", "hall", "420", "power", dict(WATT), **_WASHER),
    thing("select.washer_program", "Washer Program", "hall", "Cotton 40", {"options": ["Cotton 40", "Wool 30", "Quick 15"]}, **_WASHER),
    _sensor("dishwasher_power", "Dishwasher Power", "kitchen", "1200", "power", dict(WATT), **_DISHES),
    thing("input_boolean.dishes_clean", "Dishes Clean", "kitchen", "off"),
    _sensor("fridge_temperature", "Fridge Temperature", "kitchen", "38", "temperature", dict(WARM), **_FRIDGE),
    _sensor("fridge_freezer", "Freezer Temperature", "kitchen", "1", "temperature", dict(WARM), **_FRIDGE),
    thing("number.fridge_setpoint", "Fridge Setpoint", "kitchen", "38", device_class="temperature", **_FRIDGE),
    thing("lawn_mower.grass", "Grass Robot", "outside", "mowing", **_MOWER),
    thing("number.grass_height", "Grass Robot Cutting Height", "outside", "2", **_MOWER),
    _sensor("grass_progress", "Grass Robot Progress", "outside", "40", None, dict(PERCENT), **_MOWER),
    thing("vacuum.robot", "Robot", "hall", "cleaning", **_ROBOT),
    _sensor("robot_battery", "Robot Battery", "hall", "77", "battery", dict(PERCENT), entity_category="diagnostic", **_ROBOT),
    _sensor("robot_error", "Robot Error", "hall", "none", entity_category="diagnostic", **_ROBOT),
    _sensor("robot_room", "Robot Current Room", "hall", "Hall", **_ROBOT),
    _sensor("robot_filter", "Robot Filter Time Left", "hall", "90", "duration", {"unit_of_measurement": "h"}, entity_category="diagnostic", **_ROBOT),
    _sensor("robot_left", "Robot Cleaning Time Remaining", "hall", "14", "duration", dict(MINUTES), **_ROBOT),
    # the van
    _sensor("van_battery", "Family Car Battery Level", None, "64", "battery", dict(PERCENT), **_CAR),
    _sensor("van_range", "Family Car Range", None, "211", "distance", {"unit_of_measurement": "mi"}, **_CAR),
    _sensor("van_odometer", "Family Car Odometer", None, "9000", "distance", {"unit_of_measurement": "mi"}, **_CAR),
    _sensor("van_inside", "Family Car Inside Temperature", None, "61", "temperature", dict(WARM), **_CAR),
    _sensor("van_outside", "Family Car Outside Temperature", None, "30", "temperature", dict(WARM), **_CAR),
    _sensor("van_full", "Family Car Time to Full Charge", None, "2026-12-25T20:00:00", "timestamp", **_CAR),
    thing("number.van_limit", "Family Car Charge Limit", None, "80", **_CAR),
    thing("binary_sensor.van_charging", "Family Car Charging", None, "off", device_class="battery_charging", **_CAR),
    thing("binary_sensor.van_plug", "Family Car Plugged In", None, "on", device_class="plug", **_CAR),
    thing("binary_sensor.van_tire", "Family Car Tire Pressure Low", None, "off", **_CAR),
    thing("binary_sensor.van_door", "Family Car Sliding Door", None, "off", device_class="door", **_CAR),
    thing("lock.van", "Family Car Lock", None, "locked", **_CAR),
    thing("lock.van_port", "Family Car Charge Port", None, "locked", **_CAR),
    thing("climate.van", "Family Car Climate", None, "off", {"supported_features": 1}, **_CAR),
    thing("switch.van_seat", "Family Car Seat Heating", None, "off", **_CAR),
    thing("button.van_flash", "Family Car Flash Lights", None, "unknown", **_CAR),
    thing("button.van_honk", "Family Car Horn", None, "unknown", **_CAR),
    thing("button.van_start", "Family Car Remote Start", None, "unknown", **_CAR),
    thing("device_tracker.van", "Family Car Location", None, "home", **_CAR),
    thing("button.van_stop", "Family Car Stop Climate", None, "unknown", **_CAR),
    # the garden, the tank and the coop
    thing("valve.bed_1", "Vegetable Bed", "outside", "closed", device_class="water", **_DRIP),
    thing("valve.bed_2", "Flower Bed", "outside", "closed", device_class="water", **_DRIP),
    thing("switch.drip_schedule", "Garden Watering Schedule", "outside", "on", **_DRIP),
    _sensor("bed_moisture", "Vegetable Bed Moisture", "outside", "22", "moisture", dict(PERCENT), **_DRIP),
    thing("light.aquarium", "Aquarium Light", "living_room", **_TANK),
    thing("switch.aquarium_filter", "Aquarium Filter", "living_room", "on", **_TANK),
    _sensor("aquarium_ph", "Aquarium pH", "living_room", "7.1", "ph", **_TANK),
    thing("cover.coop", "Chicken Coop Door", "coop", "closed", {"supported_features": 3}, device_class="door"),
    # the yard: a smoker with two probes, a probe of its own, tanks and a sauna
    _sensor("smoker_temperature", "Smoker Temperature", "outside", "250", "temperature", dict(WARM), **_SMOKER),
    thing("number.smoker_target", "Smoker Grill Target", "outside", "250", device_class="temperature", **_SMOKER),
    _sensor("smoker_probe_1", "Smoker Probe 1", "outside", "188", "temperature", dict(WARM), **_SMOKER),
    _sensor("smoker_probe_2", "Smoker Probe 2", "outside", "165", "temperature", dict(WARM), **_SMOKER),
    thing("number.smoker_probe_1_target", "Smoker Probe 1 Target", "outside", "203", device_class="temperature", **_SMOKER),
    thing("number.smoker_probe_2_target", "Smoker Probe 2 Target", "outside", "165", device_class="temperature", **_SMOKER),
    _sensor("smoker_probe_1_left", "Smoker Probe 1 Time Remaining", "outside", "40", "duration", {"unit_of_measurement": "min"}, **_SMOKER),
    thing("switch.smoker", "Smoker", "outside", "on", **_SMOKER),
    thing("switch.smoker_light", "Smoker Light", "outside", "off", **_SMOKER),
    _sensor("meater_internal", "Meater Internal Temperature", "kitchen", "131", "temperature", dict(WARM), **_MEATER),
    _sensor("meater_ambient", "Meater Ambient Temperature", "kitchen", "400", "temperature", dict(WARM), **_MEATER),
    _sensor("meater_target", "Meater Target Temperature", "kitchen", "135", "temperature", dict(WARM), **_MEATER),
    _sensor("meater_peak", "Meater Peak Temperature", "kitchen", "131", "temperature", dict(WARM), **_MEATER),
    _sensor("meater_left", "Meater Time Remaining", "kitchen", "6", "duration", {"unit_of_measurement": "min"}, **_MEATER),
    _sensor("meater_elapsed", "Meater Time Elapsed", "kitchen", "30", "duration", {"unit_of_measurement": "min"}, **_MEATER),
    _sensor("rain_level", "Rain Barrel Level", "outside", "62", attributes=dict(PERCENT), **_RAIN),
    _sensor("rain_amount", "Rain Barrel Amount", "outside", "310", "volume_storage", {"unit_of_measurement": "gal"}, **_RAIN),
    _sensor("rain_used", "Rain Barrel Used Today", "outside", "12", "volume", {"unit_of_measurement": "gal"}, **_RAIN),
    thing("climate.sauna", "Sauna", "outside", "off", {"hvac_modes": ["off", "heat"], "min_temp": 104, "max_temp": 230}, **_SAUNA),
    thing("switch.barrel_sauna", "Barrel Sauna Heater", "outside", "off", **_BARREL_SAUNA),
    _sensor("barrel_sauna_heat", "Barrel Sauna Temperature", "outside", "64", "temperature", dict(WARM), **_BARREL_SAUNA),
    # blood sugar with its arrow, and a desk that goes up and down, with a lamp of its own
    _sensor("dexcom_glucose", "Dexcom Glucose Value", None, "112", "blood_glucose_concentration", {"unit_of_measurement": "mg/dL"}, **_DEXCOM),
    _sensor("dexcom_trend", "Dexcom Glucose Trend", None, "rising_slightly", "enum", **_DEXCOM),
    _sensor("dexcom_time", "Dexcom Glucose Reading Time", None, "2026-12-16T11:58:00+00:00", "timestamp", **_DEXCOM),
    _sensor("dexcom_battery", "Dexcom Trend Battery", None, "80", "battery", dict(PERCENT), **_DEXCOM),
    thing("cover.lift_desk", "Lift Desk", "office", "open", {"current_position": 40, "supported_features": 15}, device_class="damper", **_LIFT),
    _sensor("lift_desk_height", "Lift Desk Height", "office", "29", "distance", {"unit_of_measurement": "in"}, **_LIFT),
    thing("button.lift_desk_sit", "Lift Desk Sit", "office", "unknown", **_LIFT),
    thing("button.lift_desk_stand", "Lift Desk Stand", "office", "unknown", **_LIFT),
    thing("button.lift_desk_stop", "Lift Desk Stop", "office", "unknown", **_LIFT),
    thing("light.lift_desk", "Lift Desk Lamp", "office", "off", **_LIFT),
    # a litter robot whose one button is a Reset, one with keys for each thing, and the cat that goes there
    thing("vacuum.litter_robot", "Litter-Robot 4 Litter Box", "laundry", "docked", {"supported_features": 12309}, **_LITTER),
    _sensor("litter_robot_status_code", "Litter-Robot 4 Status Code", "laundry", "rdy", "enum", entity_category="diagnostic", **_LITTER),
    _sensor("litter_robot_hopper_status", "Litter-Robot 4 Hopper Status", "laundry", "enabled", "enum", **_LITTER),
    _sensor("litter_robot_waste_drawer", "Litter-Robot 4 Waste Drawer", "laundry", "64", attributes=dict(PERCENT), **_LITTER),
    _sensor("litter_robot_litter_level", "Litter-Robot 4 Litter Level", "laundry", "72", attributes=dict(PERCENT), **_LITTER),
    _sensor("litter_robot_pet_weight", "Litter-Robot 4 Pet Weight", "laundry", "9.4", "weight", {"unit_of_measurement": "lb"}, **_LITTER),
    _sensor("litter_robot_last_seen", "Litter-Robot 4 Last Seen", "laundry", "2026-12-28T20:00:00+00:00", "timestamp", **_LITTER),
    thing("button.litter_robot_reset", "Litter-Robot 4 Reset", "laundry", "unknown", entity_category="config", **_LITTER),
    _sensor("scooper_waste_bin", "Litter Box Waste Bin", "hall", "30", attributes=dict(PERCENT), **_SCOOPER),
    _sensor("scooper_work_state", "Litter Box Work State", "hall", "ready", **_SCOOPER),
    thing("binary_sensor.scooper_pet", "Litter Box Pet Detected", "hall", "off", device_class="occupancy", **_SCOOPER),
    thing("button.scooper_scoop", "Litter Box Scoop", "hall", "unknown", **_SCOOPER),
    thing("button.scooper_filter", "Litter Box Reset Filter", "hall", "unknown", entity_category="config", **_SCOOPER),
    thing("button.scooper_drawer", "Litter Box Reset Waste Drawer", "hall", "unknown", entity_category="config", **_SCOOPER),
    _sensor("luna_visits", "Luna Visits Today", None, "4", attributes={"state_class": "total_increasing"}, **_LUNA),
    # an ad blocker with its counts, and a printer that is called Photo
    thing("switch.pihole", "Pi-hole", "office", "on", **_PIHOLE),
    _sensor("pihole_share", "Pi-hole Ads Percentage Blocked Today", "office", "18.4", attributes=dict(PERCENT), **_PIHOLE),
    _sensor("pihole_blocked", "Pi-hole Ads Blocked Today", "office", "4212", attributes={"unit_of_measurement": "ads"}, **_PIHOLE),
    _sensor("pihole_asked", "Pi-hole DNS Queries Today", "office", "22914", attributes={"unit_of_measurement": "queries"}, **_PIHOLE),
    _sensor("pihole_domains", "Pi-hole Domains Blocked", "office", "164000", attributes={"unit_of_measurement": "domains"}, **_PIHOLE),
    *(_sensor(f"photo_printer_{ink.lower()}", f"Photo Printer {ink} Ink", "office", level, attributes=dict(PERCENT), **_PRINTER)
      for ink, level in (("Black", "73"), ("Cyan", "62"), ("Magenta", "41"), ("Yellow", "8"))),
    _sensor("photo_printer_waste", "Photo Printer Waste Ink Box", "office", "22", attributes=dict(PERCENT), entity_category="diagnostic", **_PRINTER),
    _sensor("photo_printer_status", "Photo Printer Status", "office", "idle", "enum", **_PRINTER),
    # a 3D printer, a sound machine, a ring that knows how the night was, and warm water in two places
    _sensor("bambu_progress", "Bambu Print Progress", "garage", "43", attributes=dict(PERCENT), **_BAMBU),
    _sensor("bambu_status", "Bambu Print Status", "garage", "running", "enum", **_BAMBU),
    _sensor("bambu_left", "Bambu Time Remaining", "garage", "82", "duration", {"unit_of_measurement": "min"}, **_BAMBU),
    _sensor("bambu_nozzle", "Bambu Nozzle Temperature", "garage", "428", "temperature", dict(WARM), **_BAMBU),
    _sensor("bambu_bed", "Bambu Bed Temperature", "garage", "140", "temperature", dict(WARM), **_BAMBU),
    thing("camera.bambu", "Bambu Camera", "garage", "idle", **_BAMBU),
    *(thing(f"button.bambu_{word.lower()}", f"Bambu {word}", "garage", "unknown", **_BAMBU) for word in ("Pause", "Resume", "Stop")),
    thing("select.hush_sound", "Hush Sound", "bedroom", "Rain", {"options": ["Rain", "Waves", "Fan"]}, **_HUSH),
    thing("number.hush_volume", "Hush Volume", "bedroom", "35", {"min": 0, "max": 100}, **_HUSH),
    thing("switch.hush_power", "Hush Power", "bedroom", "on", **_HUSH),
    _sensor("ring_sleep", "Sleep Ring Time Asleep", None, "7.4", "duration", {"unit_of_measurement": "h"}, **_RING),
    *(_sensor(f"ring_{key}", f"Sleep Ring {name}", None, hours, "duration", {"unit_of_measurement": "h"}, **_RING)
      for key, name, hours in (("deep", "Deep Sleep", "1.2"), ("rem", "REM Sleep", "1.6"), ("light", "Light Sleep", "4.6"), ("awake", "Awake", "0.4"))),
    thing("climate.hot_tub", "Hot Tub Heater", "outside", "heat", {"hvac_modes": ["off", "heat"], "min_temp": 60, "max_temp": 104}, **_SPA),
    _sensor("hot_tub_water", "Hot Tub Water", "outside", "99", "temperature", dict(WARM), **_SPA),
    _sensor("hot_tub_ph", "Hot Tub pH", "outside", "7.4", "ph", **_SPA),
    thing("switch.hot_tub_pump", "Hot Tub Circulation Pump", "outside", "on", **_SPA),
    thing("water_heater.tank", "Water Tank", None, "eco", {"current_temperature": 122, "temperature": 130}, **_TANK),
    _sensor("tank_power", "Water Tank Power", None, "0", "power", {"unit_of_measurement": "W"}, **_TANK),
    _sensor("tank_left", "Water Tank Time Left", None, "0", "duration", {"unit_of_measurement": "min"}, **_TANK),
    _sensor("tank_hot", "Water Tank Hot Water Available", None, "68", attributes=dict(PERCENT), **_TANK),
    # a home whose names say little
    thing("switch.fridge", "Fridge", "kitchen", "on"), thing("switch.server", "Server", "office", "on"),
    _sensor("bathroom_scale", "Bathroom Scale", "hall", "154", "weight", {"unit_of_measurement": "lb"}),
]

# What the person set up under Energy.
LOOK_ENERGY = {
    "energy_sources": [
        {"type": "grid", "stat_energy_from": "sensor.grid_energy", "stat_cost": "sensor.grid_cost",
         "entity_energy_price": "sensor.grid_price", "stat_rate": "sensor.grid_power"},
        # No live power is named: the one of the same device is taken.
        {"type": "solar", "stat_energy_from": "sensor.solar_energy"},
        {"type": "battery", "stat_energy_from": "sensor.powerwall_out", "stat_rate": "sensor.powerwall_power"},
        {"type": "water", "stat_energy_from": "sensor.water"},
        {"type": "gas", "stat_energy_from": "sensor.gas_used"},
        # From outside, so no entity.
        {"type": "grid", "stat_energy_from": "energy:grid"},
    ],
    "device_consumption": [
        {"stat_consumption": "sensor.tv_plug_energy", "stat_rate": "sensor.tv_plug_power"},
        {"stat_consumption": "sensor.desk_plug_energy", "stat_rate": "sensor.desk_plug_power", "included_in_stat": "sensor.tv_plug_energy"},
        {"stat_consumption": "sensor.charger_total"},
    ],
}


def looks_home() -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    """The rows and the states, in the order Home Assistant lists them."""
    rows, states = full_home()
    more = {found["id"]: (found, state) for found, state in _LOOKS}
    rows = [found for found in rows if found["id"] not in more] + [dict(found) for found, _ in more.values()]
    rows.sort(key=lambda found: (found["name"].casefold(), found["id"]))
    return rows, {**states, **{key: state for key, (_, state) in more.items()}}
