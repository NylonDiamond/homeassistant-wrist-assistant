// What the demo home has more of for the Modern looks of hot water, a print,
// servers and the sun (board 60). What is called old does not answer. It is
// hidden, so no look for the whole home takes it.

import type { Row } from "./live-home.js";

const PERCENT = { unit_of_measurement: "%" };
const heater = (id: string, name: string, state: string, now: number | undefined, target: number, more: Record<string, unknown> = {}): Row => [
  `water_heater.${id}`, state, name, { ...(now === undefined ? {} : { current_temperature: now }), temperature: target, min_temp: 95, max_temp: 140, operation_list: ["eco", "electric", "off"], ...more }, "garage", id,
];
const print = (id: string, name: string, status: string, progress: string, left?: string): Row[] => [
  [`sensor.${id}_print_progress`, progress, `${name} Print Progress`, PERCENT, "office", id],
  [`sensor.${id}_print_status`, status, `${name} Print Status`, {}, "office", id],
  ...(left === undefined ? [] : [[`sensor.${id}_time_left`, left, `${name} Remaining Time`, { device_class: "duration", unit_of_measurement: "min" }, "office", id] as Row]),
  [`button.${id}_pause`, "unknown", `${name} Pause`, {}, "office", id], [`button.${id}_resume`, "unknown", `${name} Resume`, {}, "office", id],
];
const battery = (id: string, name: string, state: string): Row => [`sensor.${id}`, state, name, { ...PERCENT, device_class: "battery" }, "garage", id];

const OLD: readonly Row[] = [
  heater("old_tank", "Old Tank", "unavailable", undefined, 120), ...print("old_workshop_printer", "Old Workshop Printer", "unavailable", "unavailable"), battery("old_house_battery", "Old House Battery", "unavailable"),
];
const NEW: readonly Row[] = [
  heater("tank_warming", "Water Heater", "electric", 104, 125), [`sensor.tank_warming_time_left`, "18", "Water Heater Time left", { device_class: "duration", unit_of_measurement: "min" }, "garage", "tank_warming"],
  heater("tank_ready", "Water Heater", "eco", 120, 120), heater("tank_blind", "Guest Water", "electric", undefined, 125), heater("tank_off", "Cabin Water", "off", 71, 120),
  heater("tank_celsius", "Warmwasserspeicher im Hauswirtschaftsraum", "eco", 48.5, 55, { min_temp: 35, max_temp: 65 }),
  ["sensor.works_kettle_temperature", "188", "Kettle Temperature", { device_class: "temperature", unit_of_measurement: "°F" }, "kitchen", "works_kettle"],
  ...print("workshop_printer", "Workshop Printer", "running", "64", "72"), ...print("held_printer", "Held Printer", "paused", "35", "95"), ...print("ended_printer", "Ended Printer", "finish", "100"),
  ...print("rest_printer", "Rest Printer", "idle", "0"), ...print("failed_printer", "Failed Printer", "failed", "44"),
  battery("house_battery", "House Battery", "72"), battery("low_house_battery", "Hausspeicher im Keller", "14"),
];

const named = (rows: readonly Row[]) => Object.fromEntries(rows.flatMap(([, , name, , , device]) => (device === undefined || device === null ? [] : [[device, { name: name.replace(/ (Print Progress|Print Status|Remaining Time|Pause|Resume|Temperature|Time left)$/, "") }]])));
export const WORKS_DEVICES = named([...NEW, ...OLD]);
export const WORKS_ROWS: readonly Row[] = [...NEW, ...OLD];
export const WORKS_HIDDEN = Object.fromEntries([...NEW, ...OLD].map(([id, , , , area, device]) => [id, { area_id: area ?? null, device_id: device ?? null, hidden: true }]));
export const WORKS_ENTITIES = {
  heatlevel: ["water_heater.tank_warming", "water_heater.tank_ready", "sensor.works_kettle_temperature", "water_heater.tank_blind", "water_heater.tank_off", "water_heater.tank_celsius", "water_heater.old_tank"],
  printjob: ["workshop", "held", "ended", "rest", "failed", "old_workshop"].map((id) => `sensor.${id}_printer_print_progress`),
  solarday: ["sensor.house_battery", "sensor.low_house_battery", "sensor.old_house_battery"],
};
