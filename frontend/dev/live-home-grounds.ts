// What the demo home has for the Modern looks of outside (board 59): a pool
// with its pump and values, winds, bins and more plants, with the names and
// values of their mocks. What is called old does not answer, and it is hidden,
// so no look for the whole home takes it.

import type { Row } from "./live-home.js";

const SOIL = { state_class: "measurement", device_class: "moisture", unit_of_measurement: "%" };
const WIND = { state_class: "measurement", device_class: "wind_speed", unit_of_measurement: "mph" };
const POOL = { hvac_modes: ["off", "heat"], min_temp: 60, max_temp: 104, target_temp_step: 1, supported_features: 385 };
const date = (days: number): string => { const at = new Date(); at.setDate(at.getDate() + days); return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`; };

export const GROUNDS_DEVICES = { pool: { name: "Pool" }, plunge: { name: "Plunge Pool" } };

const OLD: readonly Row[] = [
  ["climate.old_pool", "unavailable", "Old Pool", POOL, "yard"],
  ["sensor.old_wind_speed", "unavailable", "Old Wind Speed", WIND, "yard"],
  ["sensor.old_bin", "unavailable", "Old Bin", {}, "yard"],
  ["sensor.still_wind_speed", "0", "Still Wind Speed", WIND, "yard"],
  ["sensor.storm_wind_speed", "46", "Storm Wind Speed", WIND, "yard"],
  ["sensor.paper_collection", date(0), "Paper Collection", {}, "yard"],
  ["sensor.glass_collection", date(3), "Glass Collection", {}, "yard"],
  ["sensor.both_collections", date(1), "Garden and Trash Collection", {}, "yard"],
  ["sensor.string_of_pearls_moisture", "12", "String of Pearls Moisture", SOIL, "yard"],
  ["sensor.old_palm_moisture", "unavailable", "Old Palm Moisture", SOIL, "yard"],
];

export const GROUNDS_ROWS: readonly Row[] = [
  ["climate.pool", "heat", "Pool", { ...POOL, current_temperature: 81, temperature: 84, hvac_action: "heating" }, "yard", "pool"],
  ["switch.pool_pump", "on", "Pool Pump", { icon: "mdi:pump" }, "yard", "pool"],
  ["sensor.pool_ph", "7.4", "Pool pH", {}, "yard", "pool"],
  ["sensor.pool_chlorine", "1.8", "Pool Chlorine", { unit_of_measurement: "ppm" }, "yard", "pool"],
  ["climate.plunge_pool", "off", "Plunge Pool", { ...POOL, current_temperature: 58, temperature: 60, hvac_action: "off" }, "yard", "plunge"],
  ["switch.plunge_pool_pump", "off", "Plunge Pool Pump", { icon: "mdi:pump" }, "yard", "plunge"],
  ...OLD,
];

/** What the registry hides: only a tile that names it shows it. */
export const GROUNDS_HIDDEN = Object.fromEntries(OLD.map(([id, , , , area]) => [id, { area_id: area ?? null, device_id: null, hidden: true }]));

/** One look with several things: first the one of its example. */
export const GROUNDS_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  plantbeds: ["live.plantbeds", "live.plantbeds", "sensor.string_of_pearls_moisture", "sensor.old_palm_moisture"],
  poolnow: ["climate.pool", "climate.plunge_pool", "climate.hot_tub", "climate.old_pool"],
  windnow: ["weather.home", "sensor.outside_wind_speed", "sensor.storm_wind_speed", "sensor.still_wind_speed", "sensor.old_wind_speed"],
  trashnext: ["live.trashnext", "sensor.paper_collection", "sensor.both_collections", "sensor.glass_collection", "sensor.old_bin"],
};
