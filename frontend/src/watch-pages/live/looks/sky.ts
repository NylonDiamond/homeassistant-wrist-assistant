// The stills of the new looks of the sky (17). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.
// The weather as things is in sky-weather.ts and sky-bear.ts, dials in
// sky-dials.ts, the week and the year in sky-year.ts, pollen, tide, moon and tree
// in sky-nature.ts, warnings in sky-paper.ts. What they share is in sky-kit.ts,
// and what the home says of them in sky-facts.ts.

import type { LiveFamily } from "../kit.js";
import { BEAR_STYLES, dressedbear } from "./sky-bear.js";
import { DIAL_STYLES, barometer, sunPlain, sunclock, windsock } from "./sky-dials.js";
import { sharedStyles } from "./sky-kit.js";
import { NATURE_STYLES, dandelion, moonphase, tideboat, yeartree } from "./sky-nature.js";
import { PAPER_STYLES, frontpage } from "./sky-paper.js";
import { WEATHER_STYLES, alpinehouse, pixelsky, sentencePlain, skysentence, snowglobe, umbrella } from "./sky-weather.js";
import { YEAR_STYLES, peakweek, woolyear } from "./sky-year.js";

const stills = {
  skysentence, umbrella, peakweek, barometer, alpinehouse, dressedbear, woolyear, dandelion, tideboat, moonphase, snowglobe, frontpage, pixelsky, sunclock, windsock, yeartree,
};

export const skyLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${WEATHER_STYLES}${BEAR_STYLES}${DIAL_STYLES}${YEAR_STYLES}${NATURE_STYLES}${PAPER_STYLES}`,
  plain: { skysentence: sentencePlain, sunclock: sunPlain },
};
