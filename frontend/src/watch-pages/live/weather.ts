// The stills of weather (`sky.ts`), one sensor and every room's temperature
// (`chart.ts`), and the calendar (`agenda.ts`).

import { AGENDA_STYLES, calendar } from "./agenda.js";
import { CHART_STYLES, sensor, temps } from "./chart.js";
import type { LiveFamily } from "./kit.js";
import { SKY_STYLES, weather } from "./sky.js";

export const weatherFamily: LiveFamily = {
  stills: { weather, sensor, temps, calendar },
  styles: `${SKY_STYLES}${CHART_STYLES}${AGENDA_STYLES}`,
};
