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
];

export const HEALTH_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  glucose: ["sensor.blood_sugar", "sensor.mia_glucose", "sensor.sam_glucose", "sensor.alex_glucose", "sensor.old_glucose"],
  steadyriver: ["sensor.blood_sugar", "sensor.mia_glucose", "sensor.sam_glucose", "sensor.alex_glucose", "sensor.old_glucose"],
};
