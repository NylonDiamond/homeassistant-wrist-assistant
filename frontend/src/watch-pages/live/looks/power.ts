// The stills of the new looks of power (16). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.
// Water, dots and servers are in power-water.ts, money in power-price.ts, the
// past in power-past.ts, and what they share in power-kit.ts.

import type { LiveFamily } from "../kit.js";
import { powerNeed, sharedStyles } from "./power-kit.js";
import { PAST_PLAIN, inkchart, monthquilt } from "./power-past.js";
import { PRICE_PLAIN, PRICE_STYLES, cheaphills, daybill } from "./power-price.js";
import { WATER_PLAIN, WATER_STYLES, bathtub, oddoneout, serverrack, watermain } from "./power-water.js";

/** Which meters' past the tile would draw, for whoever can ask for it. */
export { powerNeed };

const stills = { cheaphills, watermain, bathtub, inkchart, daybill, monthquilt, oddoneout, serverrack };

export const powerLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${WATER_STYLES}${PRICE_STYLES}`,
  plain: { ...PAST_PLAIN, ...WATER_PLAIN, ...PRICE_PLAIN },
};
