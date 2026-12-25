// What the demo home has more of for the stills in live/lights.ts.

import type { Row } from "./live-home.js";

const lamp = (percent: number, kelvin: number, icon?: string) => ({ brightness: Math.round(percent * 2.55), color_temp_kelvin: kelvin, color_mode: "color_temp", supported_color_modes: ["color_temp", "hs"], ...(icon === undefined ? {} : { icon }) });

export const LIGHTS_ROWS: readonly Row[] = [
  ["light.sofa_lamp", "on", "Sofa Lamp", lamp(62, 2700, "mdi:floor-lamp"), "living"],
  ["light.shelf_strip", "on", "Shelf Strip", { brightness: 178, color_mode: "hs", hs_color: [267, 64], rgb_color: [163, 91, 255], supported_color_modes: ["color_temp", "hs"] }, "office"],
  ["light.lounge_ceiling", "on", "Living Room Ceiling", lamp(75, 3000), "living_room"],
  ["light.lounge_reading", "on", "Living Room Reading", lamp(62, 2700, "mdi:floor-lamp"), "living_room"],
  ["light.lounge_desk", "on", "Living Room Desk", lamp(40, 4800, "mdi:desk-lamp"), "living_room"],
  ["light.lounge_spots", "off", "Living Room Spots", { supported_color_modes: ["brightness"] }, "living_room"],
  ["light.lounge_window", "on", "Living Room Window", lamp(28, 2400, "mdi:led-strip"), "living_room"],
];
