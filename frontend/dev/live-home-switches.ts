// What the demo home has more of for the stills in live/switches.ts.

import type { Row } from "./live-home.js";

/** A time some minutes ago, as Home Assistant writes one. */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const SWITCHES_ROWS: readonly Row[] = [
  ["switch.lamp_plug", "on", "Lamp Plug", { device_class: "outlet" }, "office"], ["switch.patio", "off", "Patio"],
  ["switch.towel_heater", "on", "Towel Heater", {}, "bedroom"],
  ["input_button.dinner_bell", ago(140), "Dinner Bell", {}, "kitchen"],
  ["button.router_restart", ago(9 * 1440), "Restart Router", { device_class: "restart" }, "office"],
  ["automation.sunset_lights", "on", "Sunset Lights", { last_triggered: ago(95), current: 0, mode: "single" }],
  ["scene.night", ago(600), "Night", {}, "living"], ["script.all_off", "off", "All off", { last_triggered: ago(500) }],
];
