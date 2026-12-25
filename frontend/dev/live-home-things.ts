// What the demo home has more of for the stills in live/things.ts.

import type { Row } from "./live-home.js";

const PERCENT = { unit_of_measurement: "%" };
const SOIL = { device_class: "moisture", unit_of_measurement: "%" };
/** Today at that hour, or the day before when it is still to come. */
const last = (hour: number, minute: number) => {
  const at = new Date();
  at.setHours(hour, minute, 0, 0);
  if (at.getTime() > Date.now()) at.setDate(at.getDate() - 1);
  return at.toISOString();
};

export const THINGS_ROWS: readonly Row[] = [
  ["sensor.printer_print_progress", "62", "3D Printer Print Progress", PERCENT, "office", "printer"],
  ["sensor.printer_print_status", "running", "3D Printer Print Status", {}, "office", "printer"],
  ["sensor.printer_remaining_time", "48", "3D Printer Remaining Time", { device_class: "duration", unit_of_measurement: "min" }, "office", "printer"],
  ["sensor.packages_in_transit", "1", "Packages in Transit", { unit_of_measurement: "packages" }],
  ["sensor.packages_out_for_delivery", "2", "Packages Out for Delivery", { unit_of_measurement: "packages" }],
  ["sensor.packages_delivered", "0", "Packages Delivered", { unit_of_measurement: "packages" }],
  ["button.cat_feeder_feed", "2026-12-20T17:30:00Z", "Cat Feeder Feed", {}, "kitchen", "feeder"],
  ["sensor.cat_feeder_meals_today", "2", "Cat Feeder Meals Today", {}, "kitchen", "feeder"],
  ["sensor.cat_feeder_last_feeding", last(17, 30), "Cat Feeder Last Feeding", { device_class: "timestamp" }, "kitchen", "feeder"],
  ["sensor.cat_feeder_food_level", "55", "Cat Feeder Food Level", PERCENT, "kitchen", "feeder"],
  ["climate.hot_tub", "heat", "Hot Tub", { current_temperature: 99, temperature: 102, hvac_action: "heating", hvac_modes: ["off", "heat"], min_temp: 80, max_temp: 104 }, undefined, "tub"],
  ["switch.hot_tub_pump", "on", "Hot Tub Pump", {}, undefined, "tub"],
  ["sensor.monstera_moisture", "62", "Monstera Moisture", SOIL, "living"],
  ["sensor.basil_moisture", "16", "Basil Moisture", SOIL, "kitchen"],
  ["sensor.fig_moisture", "45", "Fig Moisture", SOIL, "office"],
];
