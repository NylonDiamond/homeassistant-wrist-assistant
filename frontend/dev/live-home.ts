// A made-up home with something for every live tile, for `live-tiles.html`:
// a kitchen, a living room, a bedroom, an office, a garage with a car in it.

import { SHADES_ROWS } from "./live-home-shades.js";
import { LIGHTS_ROWS } from "./live-home-lights.js";
import { SWITCHES_ROWS } from "./live-home-switches.js";
import { HEATING_ROWS } from "./live-home-heating.js";
import { ENTRIES_ROWS } from "./live-home-entries.js";
import { SOUND_ROWS } from "./live-home-sound.js";
import { DAYS_ROWS } from "./live-home-days.js";
import { THINGS_ROWS } from "./live-home-things.js";
import { UPKEEP_ROWS } from "./live-home-upkeep.js";
import { LOOKS_1_AREAS, LOOKS_1_DEVICES, LOOKS_1_ENTITIES, LOOKS_1_ROWS } from "./live-home-looks-1.js";
import { LOOKS_2_AREAS, LOOKS_2_DEVICES, LOOKS_2_ENTITIES, LOOKS_2_ROWS } from "./live-home-looks-2.js";
import { LOOKS_3_AREAS, LOOKS_3_DEVICES, LOOKS_3_ENTITIES, LOOKS_3_HIDDEN, LOOKS_3_ROWS } from "./live-home-looks-3.js";
import { WORKS_DEVICES, WORKS_ENTITIES, WORKS_HIDDEN, WORKS_ROWS } from "./live-home-works.js";
import { GEAR_DEVICES, GEAR_ENTITIES, GEAR_HIDDEN, GEAR_ROWS } from "./live-home-gear.js";
import { LOOKS_4_AREAS, LOOKS_4_DEVICES, LOOKS_4_ENTITIES, LOOKS_4_HIDDEN, LOOKS_4_ROWS } from "./live-home-looks-4.js";
import { PLAY_AREAS, PLAY_DEVICES, PLAY_ENTITIES, PLAY_HIDDEN, PLAY_ROWS } from "./live-home-play.js";
import { HEALTH_ENTITIES, HEALTH_ROWS } from "./live-home-health.js";
import { CALM_DEVICES, CALM_ENTITIES, CALM_HIDDEN, CALM_ROWS } from "./live-home-calm.js";
import { GROUNDS_DEVICES, GROUNDS_ENTITIES, GROUNDS_HIDDEN, GROUNDS_ROWS } from "./live-home-grounds.js";
import { YARD_AREAS, YARD_DEVICES, YARD_ENTITIES, YARD_HIDDEN, YARD_ROWS } from "./live-home-yard.js";
import type { HassEntityState } from "../src/ha-api.js";
import type { LiveHomeView } from "../src/watch-pages/live/still.js";

export type Row = [id: string, state: string, name: string, attributes?: Record<string, unknown>, area?: string, device?: string];
const TEMP = { device_class: "temperature", unit_of_measurement: "°F" };
const WATT = { device_class: "power", unit_of_measurement: "W" };
const KWH = { device_class: "energy", unit_of_measurement: "kWh" };
const lamp = (percent: number, kelvin: number) => ({ brightness: Math.round(percent * 2.55), color_temp_kelvin: kelvin, color_mode: "color_temp", supported_color_modes: ["color_temp", "hs"], min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 });
const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

const ROWS: readonly Row[] = [
  ["light.ceiling", "on", "Living Room Ceiling", lamp(71, 3100), "living"],
  ["light.sofa", "on", "Living Room Sofa", lamp(46, 2500), "living"],
  ["light.shelf", "off", "Living Room Shelf", { supported_color_modes: ["color_temp"] }, "living"],
  ["light.kitchen", "on", "Kitchen Ceiling", lamp(64, 3500), "kitchen"],
  ["light.island", "on", "Kitchen Island", lamp(88, 3700), "kitchen"],
  ["light.bed", "on", "Bed Lamp", lamp(28, 2300), "bedroom"],
  ["light.desk", "on", "Desk", lamp(80, 5200), "office"],
  ["light.strip", "on", "Color Strip", { brightness: 178, color_mode: "hs", rgb_color: [170, 60, 255], supported_color_modes: ["hs"] }, "office"],
  ["light.hall", "on", "Hall", { brightness: 90, color_mode: "brightness", supported_color_modes: ["brightness"] }],
  ["light.pantry", "on", "Pantry", { color_mode: "onoff", supported_color_modes: ["onoff"] }],
  ["light.gone", "unavailable", "Garden"],
  ["scene.movie", "2026-12-20T19:00:00Z", "Movie", {}, "living"], ["scene.bright", "2026-12-20T19:00:00Z", "Bright", {}, "living"],
  ["scene.relax", "2026-12-20T19:00:00Z", "Relax", {}, "living"], ["scene.dinner", "2026-12-20T19:00:00Z", "Dinner", {}, "kitchen"],
  ["lock.front_door", "locked", "Front Door", {}, "living", "front"], ["lock.back_door", "unlocked", "Back Door", {}, "kitchen"],
  ["cover.garage", "open", "Garage", { device_class: "garage" }, "garage"], ["cover.gate", "closed", "Gate", { device_class: "gate" }],
  ["cover.bedroom_blinds", "open", "Bedroom Blinds", { device_class: "blind", current_position: 62, current_tilt_position: 40, supported_features: 255 }, "bedroom"],
  ["climate.living_room", "heat", "Living Room", { current_temperature: 70, temperature: 72, hvac_action: "heating", hvac_modes: ["off", "heat", "cool", "heat_cool", "auto"], fan_mode: "auto", min_temp: 50, max_temp: 90, current_humidity: 44 }, "living"],
  ["fan.bedroom_purifier", "on", "Purifier", { percentage: 60, percentage_step: 20, preset_modes: ["Auto", "Sleep"] }, "bedroom"],
  ["number.standing_desk", "104", "Standing Desk", { min: 70, max: 130, step: 1, unit_of_measurement: "cm" }, "office"],
  ["select.washer_program", "Cotton 40", "Washer Program", { options: ["Cotton 40", "Wool", "Quick", "Eco"] }, "garage"],
  ["humidifier.bedroom", "on", "Humidifier", { humidity: 45, current_humidity: 38, min_humidity: 30, max_humidity: 70 }, "bedroom"],
  ["water_heater.garage", "eco", "Water Heater", { temperature: 122, current_temperature: 118, min_temp: 95, max_temp: 140, operation_list: ["eco", "electric", "off"] }, "garage"],
  ["valve.front_lawn", "open", "Front Lawn", { device_class: "water", current_position: 100 }],
  ["vacuum.downstairs", "cleaning", "Downstairs", { battery_level: 76, fan_speed: "Balanced", fan_speed_list: ["Quiet", "Balanced", "Max"] }, "living"],
  ["lawn_mower.yard", "mowing", "Yard Mower"],
  ["camera.front_door", "idle", "Front Door", {}, undefined, "bell"], ["camera.driveway", "recording", "Driveway"],
  ["binary_sensor.bell", "off", "Front Door Bell", { device_class: "occupancy" }, undefined, "bell"],
  ["weather.home", "partlycloudy", "Home", { temperature: 64, temperature_unit: "°F", humidity: 52, wind_speed: 6, wind_speed_unit: "mph" }],
  ["sensor.outside", "63", "Outside", TEMP],
  ["sensor.office_co2", "912", "Office CO2", { device_class: "carbon_dioxide", unit_of_measurement: "ppm" }, "office"],
  ["sensor.living_temperature", "70.4", "Living Room Temperature", TEMP, "living"], ["sensor.bedroom_temperature", "66.8", "Bedroom Temperature", TEMP, "bedroom"],
  ["sensor.kitchen_temperature", "72.1", "Kitchen Temperature", TEMP, "kitchen"], ["sensor.office_temperature", "74.6", "Office Temperature", TEMP, "office"],
  ["sensor.living_humidity", "44", "Living Room Humidity", { device_class: "humidity", unit_of_measurement: "%" }, "living"],
  ["calendar.family", "on", "Family", { message: "Dentist", start_time: inMinutes(35), end_time: inMinutes(95), location: "Main Street 4" }],
  ["sensor.grid_power", "640", "Grid Power", WATT], ["sensor.solar_power", "2850", "Solar Power", WATT], ["sensor.day_energy", "14.2", "Energy Today", KWH],
  ["switch.coffee_maker", "on", "Coffee Maker", { device_class: "outlet" }, "kitchen", "coffee"], ["sensor.coffee_power", "1180", "Coffee Maker Power", WATT, "kitchen", "coffee"],
  ["sensor.dryer_power", "2140", "Dryer Power", WATT, "garage"], ["sensor.fridge_power", "96", "Fridge Power", WATT, "kitchen"],
  ["sensor.washer_status", "Rinsing", "Washer", { device_class: "enum", options: ["Off", "Washing", "Rinsing", "Done"] }, "garage", "washer"],
  ["sensor.washer_left", "24", "Washer Time Left", { device_class: "duration", unit_of_measurement: "min" }, "garage", "washer"],
  ["media_player.living_room_tv", "playing", "Living Room TV", { device_class: "tv", source: "Netflix", source_list: ["Netflix", "YouTube", "Apple TV", "HDMI 1"], volume_level: 0.32, media_title: "The Long Road", supported_features: 2492 }, "living"],
  ["media_player.kitchen", "playing", "Kitchen Speaker", { device_class: "speaker", volume_level: 0.4, media_title: "Slow Tide", media_artist: "Marlow Bay" }, "kitchen"],
  ["remote.living_room_tv", "on", "Living Room TV", {}, "living"],
  ["person.alex", "home", "Alex"], ["person.sam", "not_home", "Sam", { latitude: 40.71, longitude: -74.0 }],
  ["binary_sensor.patio_door", "on", "Patio Door", { device_class: "door" }, "kitchen"], ["binary_sensor.hall_motion", "off", "Hall Motion", { device_class: "motion" }],
  ["binary_sensor.sink", "off", "Sink Leak", { device_class: "moisture" }, "kitchen"], ["binary_sensor.bedroom_window", "off", "Bedroom Window", { device_class: "window" }, "bedroom"],
  ["alarm_control_panel.home", "armed_home", "Alarm", { code_format: "number" }],
  ["timer.pasta", "active", "Pasta", { duration: "0:12:00", remaining: "0:07:30", finishes_at: inMinutes(7.5) }],
  ["todo.shopping", "5", "Shopping"],
  ["sensor.car_battery", "71", "Kona Battery", { device_class: "battery", unit_of_measurement: "%" }, "garage", "car"], ["sensor.car_range", "212", "Kona Range", { device_class: "distance", unit_of_measurement: "mi" }, "garage", "car"],
  ["lock.car", "locked", "Kona Doors", {}, "garage", "car"], ["climate.car", "off", "Kona Climate", { temperature: 70, current_temperature: 48 }, "garage", "car"],
  ["binary_sensor.car_charging", "on", "Kona Charging", { device_class: "battery_charging" }, "garage", "car"],
  ...SHADES_ROWS,
  ...LIGHTS_ROWS,
  ...SWITCHES_ROWS,
  ...HEATING_ROWS,
  ...ENTRIES_ROWS,
  ...SOUND_ROWS,
  ...DAYS_ROWS,
  ...THINGS_ROWS,
  ...UPKEEP_ROWS,
  ...LOOKS_1_ROWS,
  ...LOOKS_2_ROWS,
  ...LOOKS_3_ROWS,
  ...LOOKS_4_ROWS,
  ...PLAY_ROWS,
  ...HEALTH_ROWS,
  ...YARD_ROWS,
  ...CALM_ROWS,
  ...GROUNDS_ROWS,
  ...GEAR_ROWS,
  ...WORKS_ROWS,
];

const AT = new Date(Date.now() - 12 * 60_000).toISOString();
export const LIVE_STATES: Readonly<Record<string, HassEntityState>> = Object.fromEntries(ROWS.map(([id, state, name, attributes]) =>
  [id, { entity_id: id, state, attributes: { friendly_name: name, ...attributes }, last_changed: AT, last_updated: AT }]));

export const LIVE_HOME: LiveHomeView = {
  areas: { living: { name: "Living Room" }, living_room: { name: "Living Room" }, nursery: { name: "Nursery" }, kitchen: { name: "Kitchen" }, bedroom: { name: "Bedroom" }, office: { name: "Office" }, garage: { name: "Garage" }, ...LOOKS_1_AREAS, ...LOOKS_2_AREAS, ...LOOKS_3_AREAS, ...LOOKS_4_AREAS, ...PLAY_AREAS, ...YARD_AREAS },
  devices: { car: { name: "Kona" }, washer: { name: "Washer" }, coffee: { name: "Coffee Maker" }, bell: { name: "Doorbell" }, front: { name: "Front Door Lock" }, ...LOOKS_1_DEVICES, ...LOOKS_2_DEVICES, ...LOOKS_3_DEVICES, ...LOOKS_4_DEVICES, ...PLAY_DEVICES, ...YARD_DEVICES, ...CALM_DEVICES, ...GROUNDS_DEVICES, ...GEAR_DEVICES, ...WORKS_DEVICES },
  entities: { ...Object.fromEntries(ROWS.map(([id, , , , area, device]) => [id, { area_id: area ?? null, device_id: device ?? null }])), ...LOOKS_3_HIDDEN, ...LOOKS_4_HIDDEN, ...PLAY_HIDDEN, ...YARD_HIDDEN, ...CALM_HIDDEN, ...GROUNDS_HIDDEN, ...GEAR_HIDDEN, ...WORKS_HIDDEN },
};

/** Tiles that show what a face does with other things than its example: by
 * face, the entities to draw it for in turn. */
export const LIVE_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  light: ["light.ceiling", "light.sofa", "light.shelf", "light.kitchen", "light.desk", "light.strip", "light.hall", "light.pantry", "light.gone"],
  lock: ["lock.front_door", "lock.back_door", "cover.garage", "cover.gate"],
  vacuum: ["vacuum.downstairs", "lawn_mower.yard"],
  person: ["person.alex", "person.sam"],
  opening: ["binary_sensor.patio_door", "binary_sensor.hall_motion", "binary_sensor.sink"],
  roundlight: ["light.sofa_lamp", "light.shelf"],
  toggle: ["switch.patio", "switch.lamp_plug"],
  rocker: ["switch.lamp_plug", "switch.patio"],
  house: ["house.leaving", "house.lockup", "house.hush", "house.check"],
  ...LOOKS_1_ENTITIES,
  ...LOOKS_2_ENTITIES,
  ...LOOKS_3_ENTITIES,
  ...LOOKS_4_ENTITIES,
  ...PLAY_ENTITIES,
  ...HEALTH_ENTITIES,
  ...YARD_ENTITIES,
  ...CALM_ENTITIES,
  ...GROUNDS_ENTITIES,
  ...GEAR_ENTITIES,
  ...WORKS_ENTITIES,
};
