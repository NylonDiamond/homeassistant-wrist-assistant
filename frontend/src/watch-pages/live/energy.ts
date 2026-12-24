// The stills of energy, what uses the most, the day in bars, plugs, appliances. The mock's drawings are in 40-weather-sensor-calendar.js.

import type { LiveFamily } from "./kit.js";
import { plainStill } from "./plain.js";

export const energyFamily: LiveFamily = {
  stills: {
    energy: plainStill,
    usebar: plainStill,
    daychart: plainStill,
    plug: plainStill,
    appliance: plainStill,
  },
  styles: "",
};
