// What the demo home has more of for the stills in live/heating.ts.

import type { Row } from "./live-home.js";

const heat = (now: number, to: number, more: Record<string, unknown> = {}) =>
  ({ current_temperature: now, temperature: to, hvac_action: to > now ? "heating" : "idle", hvac_modes: ["off", "heat"], min_temp: 50, max_temp: 90, supported_features: 1, ...more });

export const HEATING_ROWS: readonly Row[] = [
  ["climate.bedroom", "heat", "Bedroom", heat(65, 65), "bedroom"],
  ["climate.office", "heat", "Office", heat(67, 70), "office"],
  ["climate.bathroom", "heat", "Bathroom", heat(68, 72)],
  ["fan.bedroom", "on", "Bedroom Fan", { percentage: 66, percentage_step: 100 / 3, supported_features: 1 }, "bedroom"],
  ["fan.living_room", "on", "Ceiling Fan", { percentage: 45, percentage_step: 1, supported_features: 1 }, "living", "ceiling"],
  ["light.fan_light", "on", "Ceiling Fan Light", { brightness: 153, color_mode: "brightness", supported_color_modes: ["brightness"] }, "living", "ceiling"],
];
