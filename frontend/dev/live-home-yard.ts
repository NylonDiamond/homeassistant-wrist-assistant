// What the demo home has for the looks of the yard (board 56): a smoker with
// four probes, a steak on a probe, tanks and a sauna, with the names and values
// of their mocks. What is called old does not answer, and it is hidden, so no
// look for the whole home takes it.

import type { Row } from "./live-home.js";

const IN = { state_class: "measurement" };
const TEMP = { ...IN, device_class: "temperature", unit_of_measurement: "°F" };
const PART = { ...IN, unit_of_measurement: "%" };
const GALLONS = { ...IN, device_class: "volume_storage", unit_of_measurement: "gal" };
const AIM = { device_class: "temperature", unit_of_measurement: "°F", min: 100, max: 210, step: 1 };
const LEFT = { device_class: "duration", unit_of_measurement: "min" };
const SAUNA = { hvac_modes: ["off", "heat"], min_temp: 104, max_temp: 230, target_temp_step: 1, supported_features: 385, icon: "mdi:hot-tub" };

export const YARD_AREAS = { patio: { name: "Patio" }, spa: { name: "Spa" } };
export const YARD_DEVICES = { smoker: { name: "Smoker" }, grill_probe: { name: "Grill Probe" }, rain_tank: { name: "Rain Water" }, propane: { name: "Propane" }, softener: { name: "Water Softener" }, sauna: { name: "Sauna" } };

const OLD: readonly Row[] = [
  ["sensor.old_meat_probe", "unavailable", "Old Meat Probe", TEMP, "patio"],
  ["sensor.old_propane_tank", "unavailable", "Old Propane Tank", { ...PART, icon: "mdi:propane-tank" }, "patio"],
  ["climate.old_sauna", "unavailable", "Old Sauna", SAUNA, "spa"],
];

export const YARD_ROWS: readonly Row[] = [
  ["sensor.smoker_temperature", "250", "Smoker Temperature", TEMP, "patio", "smoker"],
  ["sensor.smoker_probe_1", "188", "Smoker Probe 1", TEMP, "patio", "smoker"],
  ["sensor.smoker_probe_2", "165", "Smoker Probe 2", TEMP, "patio", "smoker"],
  ["number.smoker_probe_1_target", "203", "Smoker Probe 1 Target", AIM, "patio", "smoker"],
  ["number.smoker_probe_2_target", "165", "Smoker Probe 2 Target", AIM, "patio", "smoker"],
  ["sensor.smoker_probe_1_time_left", "40", "Smoker Probe 1 Time Left", LEFT, "patio", "smoker"],
  ["sensor.grill_probe_1", "131", "Ribeye Probe", TEMP, "patio", "grill_probe"],
  ["number.grill_probe_1_target", "135", "Ribeye Probe Target", AIM, "patio", "grill_probe"],
  ["sensor.grill_probe_1_time_left", "6", "Ribeye Probe Time Left", LEFT, "patio", "grill_probe"],
  ["sensor.rain_tank_level", "62", "Rain Water Level", { ...PART, icon: "mdi:barrel" }, "yard", "rain_tank"],
  ["sensor.rain_tank_amount", "310", "Rain Water Amount", GALLONS, "yard", "rain_tank"],
  ["sensor.propane_level", "46", "Propane Level", { ...PART, icon: "mdi:propane-tank" }, "patio", "propane"],
  ["sensor.softener_salt_level", "12", "Softener Salt Level", { ...PART, icon: "mdi:shaker" }, "basement", "softener"],
  ["sensor.heating_oil", "180", "Heating Oil", { ...GALLONS, icon: "mdi:oil" }, "basement"],
  ["climate.sauna", "heat", "Sauna", { ...SAUNA, current_temperature: 142, temperature: 176, hvac_action: "heating" }, "spa", "sauna"],
  ["climate.barrel_sauna", "off", "Barrel Sauna", { ...SAUNA, current_temperature: 64, temperature: 176, hvac_action: "off" }, "spa"],
  ...OLD,
];

/** What the registry hides: only a tile that names it shows it. */
export const YARD_HIDDEN = Object.fromEntries(OLD.map(([id, , , , area]) => [id, { area_id: area ?? null, device_id: null, hidden: true }]));

/** One look with several things: first the one of its example. */
export const YARD_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  grill: ["live.grill"],
  steakcut: ["sensor.grill_probe_1", "sensor.old_meat_probe"],
  tank: ["sensor.rain_tank_level", "sensor.softener_salt_level", "sensor.heating_oil", "sensor.old_propane_tank"],
  realtank: ["sensor.propane_level", "sensor.rain_tank_level", "sensor.softener_salt_level", "sensor.old_propane_tank"],
  sauna: ["climate.sauna", "climate.barrel_sauna", "climate.old_sauna"],
  saunaglass: ["climate.sauna", "climate.barrel_sauna", "climate.old_sauna"],
};
