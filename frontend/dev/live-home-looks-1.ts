// What the demo home has more of for the looks of lights, doors and heating
// (boards 41 to 43), with the names and values of their mocks. For each kind of
// thing there is one that does not answer.

import type { Row } from "./live-home.js";

const lamp = (percent: number, kelvin: number, icon?: string) => ({ brightness: Math.round(percent * 2.55), color_temp_kelvin: kelvin, color_mode: "color_temp", supported_color_modes: ["color_temp"], min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500, ...(icon === undefined ? {} : { icon }) });
/** A color as Home Assistant says it, from its hue and saturation. */
const color = (percent: number, hue: number, saturation: number, white = false) => {
  const part = (n: number) => {
    const k = (n + hue / 60) % 6;
    return Math.round(255 * (1 - (saturation / 100) * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return { brightness: Math.round(percent * 2.55), color_mode: "hs", hs_color: [hue, saturation], rgb_color: [part(5), part(3), part(1)], supported_color_modes: white ? ["color_temp", "hs"] : ["hs"], ...(white ? { min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500 } : {}) };
};
const shade = (current_position: number, device_class: string, supported_features = 15) => ({ device_class, current_position, supported_features });
const heat = (now: number, to: number, more: Record<string, unknown> = {}) =>
  ({ current_temperature: now, temperature: to, hvac_action: to > now ? "heating" : "idle", hvac_modes: ["off", "heat"], min_temp: 50, max_temp: 90, target_temp_step: 1, supported_features: 1, ...more });
const TEMP = { device_class: "temperature", unit_of_measurement: "°F" };
const HUMID = { device_class: "humidity", unit_of_measurement: "%" };
const DUST = { device_class: "pm25", unit_of_measurement: "µg/m³" };
const LEVELS = { options: ["Off", "Low", "Medium", "High"] };

export const LOOKS_1_AREAS = { dining: { name: "Dining Room" }, den: { name: "Den" }, bathroom: { name: "Bathroom" }, playroom: { name: "Playroom" }, attic: { name: "Attic" } };
export const LOOKS_1_DEVICES = {
  shelves: { name: "Bookshelf" }, chandelier: { name: "Chandelier" }, miso: { name: "Pet Miso" }, purifier: { name: "Purifier" },
  den_purifier: { name: "Den Purifier" }, dehumidifier: { name: "Bathroom Dehumidifier" }, heater: { name: "Hot Water" }, bed: { name: "Bed Warmer" },
};

export const LOOKS_1_ROWS: readonly Row[] = [
  // lights
  ["light.desk_lamp", "on", "Desk Lamp", lamp(75, 2700, "mdi:desk-lamp"), "office"],
  ["light.fireplace", "on", "Fireplace", lamp(70, 2300, "mdi:fireplace"), "den"],
  ["light.dining_table", "on", "Dinner", lamp(60, 2300, "mdi:candle"), "dining"],
  ["light.bedside", "on", "Bedside", lamp(34, 2800, "mdi:lamp"), "bedroom"],
  ["light.nursery", "on", "Nursery", color(62, 35, 60, true), "nursery"],
  ["light.reading_lamp", "on", "Reading", lamp(62, 2700, "mdi:floor-lamp"), "den"],
  ["light.tv_strip", "on", "TV", color(80, 270, 80, true), "den"],
  ["light.porch", "on", "Porch", lamp(80, 2700, "mdi:outdoor-lamp")],
  ["light.cinema_strip", "on", "Cinema", color(90, 338, 76)],
  ["light.bar_strip", "off", "Bar", { supported_color_modes: ["hs"] }],
  ["light.sink", "on", "Sink", lamp(45, 3000, "mdi:light-recessed"), "kitchen"],
  ["light.stove", "on", "Stove", lamp(85, 3000, "mdi:light-recessed"), "kitchen"],
  ["light.table", "off", "Table", { supported_color_modes: ["color_temp"], icon: "mdi:light-recessed" }, "kitchen"],
  ...[1, 2, 3, 4, 5].map((n): Row => [`light.dining_${n}`, n === 4 ? "off" : "on", `Bulb ${n}`, n === 4 ? { supported_color_modes: ["color_temp"] } : lamp(80, 2500, "mdi:lightbulb"), "dining", "chandelier"]),
  ["light.chandelier", "on", "Chandelier", { ...lamp(80, 2500, "mdi:chandelier"), entity_id: [1, 2, 3, 4, 5].map((n) => `light.dining_${n}`) }, "dining", "chandelier"],
  ...[28, 350, 318, 275, 235, 200].map((hue, i): Row => [`light.shelf_${i + 1}`, "on", `Shelf ${i + 1}`, color(85, hue, 76), "den", "shelves"]),
  ["switch.floodlight", "on", "Yard Floodlight", { device_class: "switch" }],
  ["switch.gas_fire", "off", "Gas Fireplace", { device_class: "switch" }, "den"],
  ["light.attic", "unavailable", "Attic Light", { supported_color_modes: ["color_temp", "hs"] }, "attic"],
  // doors, locks and shades
  ["lock.office", "locked", "Office", { changed_by: "Alex" }, "office"],
  ["cover.driveway_gate", "closed", "Gate", shade(0, "gate")],
  ["cover.porch_screen", "open", "Porch", shade(52, "shade")],
  ["cover.living_room_shade", "open", "Living Shade", shade(72, "shade"), "living"],
  ["cover.bedroom_shutters", "open", "Shutters", shade(84, "shutter"), "dining"],
  ["cover.skylight", "open", "Skylight", { current_position: 40, supported_features: 15 }],
  ["binary_sensor.kitchen_window", "on", "Kitchen window", { device_class: "window" }, "kitchen"],
  ["binary_sensor.living_window", "off", "Living room window", { device_class: "window" }, "living"],
  ["binary_sensor.office_window", "off", "Office window", { device_class: "window" }, "office"],
  // in the garage: in the kitchen it would stand for the back door
  ["binary_sensor.fridge_door", "on", "Fridge", { device_class: "door" }, "garage"],
  ["binary_sensor.pet_miso", "off", "Pet Miso", { device_class: "presence" }, "kitchen", "miso"],
  ["select.pet_miso_flap", "In and out", "Pet Miso Flap", { options: ["In and out", "Only in", "Only out", "Shut"] }, "kitchen", "miso"],
  // named so that a look for all doors does not take them by itself
  ["lock.attic_trunk", "unavailable", "Attic Trunk", {}, "attic"],
  ["cover.pet_gate", "unavailable", "Pet Gate", { device_class: "gate", supported_features: 15 }, "attic"],
  ["cover.attic_shade", "unavailable", "Attic Shade", { device_class: "shade", supported_features: 15 }, "attic"],
  ["binary_sensor.attic_closet", "unavailable", "Attic Closet Door", { device_class: "door" }, "attic"],
  ["binary_sensor.attic_fridge", "unavailable", "Attic Fridge Door", { device_class: "door" }, "attic"],
  ["binary_sensor.pet_coco", "unavailable", "Pet Coco", { device_class: "presence" }],
  // heating, fans and air
  ["climate.guest_room", "heat", "Guest Room", heat(67, 70, { current_humidity: 41 })],
  ["climate.playroom", "heat", "Playroom", heat(66, 66, { current_humidity: 41 }), "playroom"],
  ["climate.kitchen", "heat", "Kitchen", heat(70, 69, { current_humidity: 41 }), "kitchen"],
  ["climate.hall", "off", "Hall", heat(61, 62, { hvac_action: "off" })],
  ["climate.dining_room", "heat", "Dining Room", heat(64, 66, { current_humidity: 41 }), "dining"],
  ["climate.den", "heat_cool", "Den", heat(71, 71, { temperature: null, target_temp_low: 68, target_temp_high: 74, hvac_action: "idle", hvac_modes: ["off", "heat", "cool", "heat_cool"], supported_features: 3, current_humidity: 46 }), "den"],
  ["climate.bedroom_air", "cool", "Bedroom Air", heat(76, 72, { hvac_action: "cooling", hvac_modes: ["off", "cool", "heat", "dry", "fan_only"], fan_mode: "low", fan_modes: ["auto", "quiet", "low", "high"], supported_features: 9, current_humidity: 48 }), "bedroom"],
  // it says neither how warm the room is nor whether it heats
  ["climate.basement", "heat", "Basement", { temperature: 60, hvac_modes: ["off", "heat"], min_temp: 50, max_temp: 90, supported_features: 1 }],
  ["humidifier.bathroom", "off", "Bathroom", { device_class: "dehumidifier", current_humidity: 64, humidity: 48, min_humidity: 30, max_humidity: 70, action: "off" }, "bathroom", "dehumidifier"],
  ["sensor.bathroom_dehumidifier_water", "35", "Water Tank", { unit_of_measurement: "%" }, "bathroom", "dehumidifier"],
  ["water_heater.hot_water", "electric", "Hot Water", { temperature: 125, current_temperature: 112, min_temp: 100, max_temp: 140, operation_mode: "electric", operation_list: ["eco", "electric", "performance", "off"] }, "garage", "heater"],
  ["sensor.hot_water_power", "4500", "Hot Water Power", { device_class: "power", unit_of_measurement: "W" }, "garage", "heater"],
  ["sensor.hot_water_time_left", "32", "Hot Water Time Left", { device_class: "duration", unit_of_measurement: "min" }, "garage", "heater"],
  ["sensor.hot_water_showers", "2", "Hot Water Showers Left", { unit_of_measurement: "showers" }, "garage", "heater"],
  ["sensor.kettle", "168", "Kettle", TEMP, "kitchen"],
  ["sensor.living_room_humidity", "46", "Living Room Air Humidity", HUMID, "living"],
  ["fan.purifier", "on", "Purifier", { percentage: 40, percentage_step: 1, preset_modes: ["Auto", "Sleep", "Turbo"], supported_features: 9 }, "office", "purifier"],
  ["sensor.purifier_pm25", "7", "Purifier Fine Dust", DUST, "office", "purifier"],
  ["fan.den_purifier", "off", "Den Purifier", { percentage: 0, percentage_step: 1, preset_modes: ["Auto", "Sleep", "Turbo"], supported_features: 9 }, "den", "den_purifier"],
  ["sensor.den_purifier_pm25", "44", "Den Purifier Fine Dust", DUST, "den", "den_purifier"],
  ["number.bed_left_level", "2", "Left Side", { min: 0, max: 3, step: 1 }, "bedroom", "bed"],
  ["number.bed_right_level", "0", "Right Side", { min: 0, max: 3, step: 1 }, "bedroom", "bed"],
  ["select.guest_bed_left", "Low", "Guest Bed Left", LEVELS],
  ["select.guest_bed_right", "Off", "Guest Bed Right", LEVELS],
  ["sensor.office_pm25", "9", "Office Fine Dust", DUST, "office"],
  ["sensor.office_humidity", "36", "Office Humidity", HUMID, "office"],
  ["sensor.office_voc", "180", "Office Air Quality", { device_class: "volatile_organic_compounds_parts", unit_of_measurement: "ppb" }, "office"],
  ["climate.attic", "unavailable", "Attic", { hvac_modes: ["off", "heat", "cool"], min_temp: 50, max_temp: 90, supported_features: 1 }, "attic"],
  ["humidifier.attic", "unavailable", "Attic Humidifier", { device_class: "humidifier", min_humidity: 30, max_humidity: 65 }, "attic"],
  ["water_heater.attic", "unavailable", "Attic Boiler", { min_temp: 100, max_temp: 140 }, "attic"],
  ["fan.attic", "unavailable", "Attic Purifier", { supported_features: 1 }, "attic"],
  ["number.attic_bed_level", "unavailable", "Attic Bed Warmer", { min: 0, max: 3, step: 1 }, "attic"],
  ["sensor.attic_temperature", "unavailable", "Attic Temperature", TEMP, "attic"],
  ["sensor.attic_humidity", "unavailable", "Attic Humidity", HUMID, "attic"],
  ["sensor.attic_pm25", "unavailable", "Attic Fine Dust", DUST, "attic"],
];

/** Where the mocks show one look with several things. */
export const LOOKS_1_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  irisblades: ["light.sink", "light.stove", "light.table"],
  neonname: ["light.cinema_strip", "light.bar_strip"],
  colorchip: ["climate.living_room", "climate.kitchen", "climate.hall", "climate.bathroom"],
};
