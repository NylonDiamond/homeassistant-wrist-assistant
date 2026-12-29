// The stills of the Modern looks for the night, the body, the air, the clock and sounds (58).
// They come when a tile first wants one (`looks/index.ts`), so nothing in the
// first load may import this file.

import type { LiveFamily } from "../kit.js";
import { airPlain, airnow, fill, fillPlain, weight, weightPlain } from "./calm-day.js";
import { KIT_STYLES } from "./calm-kit.js";
import { NIGHT_STYLES, bigclock, clockPlain, nightPlain, noisePlain, sleepnight, whitenoise } from "./calm-night.js";

export const calmLooks: LiveFamily = {
  stills: { sleepnight, weight, fill, airnow, bigclock, whitenoise },
  plain: { sleepnight: nightPlain, weight: weightPlain, fill: fillPlain, airnow: airPlain, bigclock: clockPlain, whitenoise: noisePlain },
  styles: KIT_STYLES + NIGHT_STYLES,
};
