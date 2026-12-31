// The stills of the new looks of the sky (17). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.
// The weather as things is in sky-weather.ts and sky-bear.ts, dials in
// sky-dials.ts, the week in sky-year.ts, pollen, tide and moon in
// sky-nature.ts. What they share is in sky-kit.ts,
// and what the home says of them in sky-facts.ts.

import type { LiveFamily } from "../kit.js";
import { BEAR_STYLES, dressedbear } from "./sky-bear.js";
import { DIAL_STYLES, sunPlain, sunclock, windsock } from "./sky-dials.js";
import { sharedStyles } from "./sky-kit.js";
import { NATURE_STYLES, dandelion, moonphase, tideboat } from "./sky-nature.js";
import { WEATHER_STYLES, pixelsky, umbrella } from "./sky-weather.js";
import { YEAR_STYLES, peakweek } from "./sky-year.js";

const stills = {
  umbrella, peakweek, dressedbear, dandelion, tideboat, moonphase, pixelsky, sunclock, windsock,
};

export const skyLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${WEATHER_STYLES}${BEAR_STYLES}${DIAL_STYLES}${YEAR_STYLES}${NATURE_STYLES}`,
  plain: { sunclock: sunPlain },
};
