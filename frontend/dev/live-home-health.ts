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

/** The medicines of the demo home's family book, with today's taken ones. */
export function healthBook(now = new Date()): Record<string, unknown> {
  const two = (n: number) => String(n).padStart(2, "0"), today = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  const at = (h: number, m: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m).getTime() / 1000;
  const one = (id: string, who: string, name: string, dose: string | null, times: string[], more: Record<string, unknown> = {}) => ({ id, who, name, dose, times, days: null, as_needed: false, left: null, full: null, per: 1, form: null, since: "2026-01-01", ...more });
  return {
    ok: true, rev: 4, today, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    people: [{ id: "alex", name: "Alex", color: "#5aa2ff" }, { id: "sam", name: "Sam", color: "#ff9d4d" }, { id: "mia", name: "Mia", color: "#41d48b" }, { id: "rose", name: "Rose", color: "#d68bff" }, { id: "max", name: "Konstantin-Maximilian", color: null }],
    medicines: [
      one("evening", "alex", "Evening pill", "1 pill", ["23:00"], { left: 23, full: 30, form: "capsule" }), one("iron", "sam", "Iron", "1 pill", ["00:20"], { left: 6, full: 30, form: "tablet" }), one("magnesium", "sam", "Magnesium", "2 pills", ["23:30"], { left: 34, full: 60 }),
      one("d", "mia", "Vitamin D", "1 pill", ["00:05"], { left: 38, full: 40, form: "softgel" }), one("heart", "rose", "Heart pill", "1 pill", ["00:10", "23:15"], { left: 4, full: 30 }),
      one("blood", "max", "Blutdrucktabletten am Abend", "eine halbe Tablette nach dem Essen", ["23:58"]), one("pain", "max", "Kopfschmerztablette", null, [], { as_needed: true, left: 0, full: 20 }),
    ],
    taken: { [today]: { iron: { "00:20": at(0, 21) }, d: { "00:05": at(0, 6) }, heart: { "00:10": at(0, 12) } } }, extra: [],
  };
}
