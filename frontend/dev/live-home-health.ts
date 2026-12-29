// What the demo home has more of for the looks of health (board 55), with the
// names and values of its mock. What is called old does not answer.

import type { Row } from "./live-home.js";

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const SUGAR = { state_class: "measurement", device_class: "blood_glucose_concentration", unit_of_measurement: "mg/dL", icon: "mdi:diabetes" };

export const HEALTH_ROWS: readonly Row[] = [
  ["sensor.blood_sugar", "112", "Blood sugar", { ...SUGAR, trend_description: "rising slightly", timestamp: ago(2) }, "living"],
  ["sensor.mia_glucose", "63", "Mia", { ...SUGAR, direction: "FortyFiveDown", date: Date.now() - 120_000 }, "bedroom"],
  ["sensor.alex_glucose", "13.0", "Alex", { ...SUGAR, unit_of_measurement: "mmol/L", trend_description: "rising", timestamp: ago(3) }, "bedroom"],
  ["sensor.sam_glucose", "131", "Sam", { ...SUGAR, trend_description: "falling slightly", timestamp: ago(28) }, "bedroom"],
  ["sensor.old_glucose", "unavailable", "Old Blood sugar", SUGAR, "bedroom"],
  ["number.up_desk", "42.5", "Desk", { min: 26, max: 50, step: 0.1, unit_of_measurement: "in", icon: "mdi:desk" }, "office"],
  ["number.low_desk", "74", "Anna\u2019s desk", { min: 66, max: 127, step: 0.5, unit_of_measurement: "cm", icon: "mdi:desk" }, "office"],
  ["cover.lift_desk", "opening", "Lift desk", { current_position: 44, supported_features: 15, icon: "mdi:desk" }, "office"],
  ["number.old_desk", "unavailable", "Old desk", { min: 26, max: 50, unit_of_measurement: "in", icon: "mdi:desk" }, "office"],
  ["sensor.lift_desk_height", "36.4", "Lift desk height", { unit_of_measurement: "in", icon: "mdi:arrow-up-down" }, "office"],
];

export const HEALTH_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  glucose: ["sensor.blood_sugar", "sensor.mia_glucose", "sensor.sam_glucose", "sensor.alex_glucose", "sensor.old_glucose"],
  steadyriver: ["sensor.blood_sugar", "sensor.mia_glucose", "sensor.sam_glucose", "sensor.alex_glucose", "sensor.old_glucose"],
  standdesk: ["number.up_desk", "number.low_desk", "cover.lift_desk", "number.old_desk"],
  deskside: ["number.up_desk", "number.low_desk", "cover.lift_desk", "number.old_desk"],
};
