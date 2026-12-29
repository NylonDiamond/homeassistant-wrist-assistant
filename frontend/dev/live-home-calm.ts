// What the demo home has more of for the calm looks (board 58): a night that is
// said in totals and one in hours, a scale, counts, purifiers and a sound
// machine. What is called old does not answer, and it is hidden, so no look for
// the whole home takes it.

import type { Row } from "./live-home.js";

const HOURS = { device_class: "duration", unit_of_measurement: "h" };
const MINUTES = { device_class: "duration", unit_of_measurement: "min" };
const FINE = { state_class: "measurement", device_class: "pm25", unit_of_measurement: "µg/m³" };
const SOUNDS = { options: ["Rain on the roof", "Ocean waves", "Forest at night", "Fireplace", "White noise"] };

export const CALM_DEVICES = { night_ring: { name: "Night Ring" }, calm_purifier: { name: "Bedroom Air" }, calm_hall: { name: "Hall Air" }, calm_noise: { name: "Bedroom Sounds" }, calm_quiet: { name: "Nursery Sounds" } };

const OLD: readonly Row[] = [
  ["sensor.old_night", "unavailable", "Old Sleep Duration", HOURS, "bedroom"],
  ["sensor.old_scale", "unavailable", "Old Scale", { device_class: "weight", unit_of_measurement: "lb" }, "bedroom"],
  ["counter.old_glasses", "unavailable", "Old Glasses", { step: 1 }, "kitchen"],
  ["fan.old_purifier", "unavailable", "Old Purifier", { supported_features: 1 }, "bedroom"],
  ["select.old_sounds", "unavailable", "Old Sounds", SOUNDS, "bedroom"],
];

export const CALM_ROWS: readonly Row[] = [
  ["sensor.night_asleep", "7.87", "Ring Time Asleep", HOURS, "bedroom", "night_ring"], ["sensor.night_deep", "102", "Ring Deep Sleep", MINUTES, "bedroom", "night_ring"], ["sensor.night_rem", "110", "Ring REM Sleep", MINUTES, "bedroom", "night_ring"],
  ["sensor.night_light", "260", "Ring Light Sleep", MINUTES, "bedroom", "night_ring"], ["sensor.night_awake", "21", "Ring Time Awake", MINUTES, "bedroom", "night_ring"],
  ["sensor.mia_slept", "6.4", "Mia Sleep Duration", HOURS, "bedroom"],
  ["counter.glasses", "5", "Water", { step: 1, minimum: 0, maximum: 8 }, "kitchen"], ["counter.stars", "1284", "Points", { step: 1 }, "kitchen"], ["counter.walks", "9", "Walks", { step: 1, maximum: 8 }, "kitchen"], ["counter.pages", "1", "Seiten im Buch von Konstantin", { step: 1, maximum: 9 }, "kitchen"],
  ["fan.calm_purifier", "on", "Bedroom Air", { percentage: 60, supported_features: 1 }, "bedroom", "calm_purifier"], ["sensor.calm_purifier_pm25", "46", "Bedroom Air PM2.5", FINE, "bedroom", "calm_purifier"],
  ["fan.calm_hall", "off", "Hall Air", { percentage: 0, supported_features: 1 }, "living", "calm_hall"], ["sensor.calm_hall_pm25", "22", "Hall Air PM2.5", FINE, "living", "calm_hall"],
  ["sensor.street_aqi", "168", "Street AQI", { state_class: "measurement", device_class: "aqi" }, "living"],
  ["select.calm_noise", "Rain on the roof", "Bedroom Sounds", SOUNDS, "bedroom", "calm_noise"], ["switch.calm_noise", "on", "Bedroom Sounds Power", {}, "bedroom", "calm_noise"],
  ["select.calm_quiet", "Fireplace", "Nursery Sounds", SOUNDS, "nursery", "calm_quiet"], ["switch.calm_quiet", "off", "Nursery Sounds Power", {}, "nursery", "calm_quiet"],
  ...OLD,
];

/** What the registry hides: only a tile that names it shows it. */
export const CALM_HIDDEN = Object.fromEntries(OLD.map(([id, , , , area]) => [id, { area_id: area ?? null, device_id: null, hidden: true }]));

/** One look with several things: first the one of its example. */
export const CALM_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  sleepnight: ["sensor.alex_sleep_stage", "sensor.night_asleep", "sensor.mia_slept", "sensor.old_night"],
  weight: ["sensor.weight", "sensor.sam_weight", "sensor.old_scale"],
  fill: ["counter.glasses", "counter.stars", "counter.walks", "counter.pages", "counter.old_glasses"],
  airnow: ["fan.purifier", "fan.calm_purifier", "fan.calm_hall", "sensor.street_aqi", "fan.old_purifier"],
  bigclock: ["live.clock", "input_datetime.wake_up", "sensor.sam_next_alarm"],
  whitenoise: ["select.calm_noise", "select.calm_quiet", "media_player.bedroom", "select.old_sounds"],
};
