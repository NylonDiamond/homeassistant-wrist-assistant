// The stills of weather, sensors, every room's temperature, the calendar. The mock's drawings are in 40-weather-sensor-calendar.js.

import type { LiveFamily } from "./kit.js";
import { plainStill } from "./plain.js";

export const weatherFamily: LiveFamily = {
  stills: {
    weather: plainStill,
    sensor: plainStill,
    temps: plainStill,
    calendar: plainStill,
  },
  styles: "",
};
