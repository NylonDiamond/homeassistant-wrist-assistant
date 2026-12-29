// The stills of the looks for the house's gear (57): the litter robot, the ad
// blocker and a printer's ink. They come when a tile first wants one
// (`looks/index.ts`), so nothing in the first load may import this file.

import type { LiveFamily } from "../kit.js";
import { ADS_STYLES, adsPlain, adsStills } from "./gear-ads.js";
import { INK_STYLES, inkPlain, inkStills } from "./gear-ink.js";
import { LITTER_STYLES, litterPlain, litterStills } from "./gear-litter.js";

const stills = { ...litterStills, ...adsStills, ...inkStills };
const k = `:is(${Object.keys(stills).map((face) => `.k-${face}`).join(",")})`;

export const gearLooks: LiveFamily = {
  stills,
  // Those that are a thing or a scene. The other three are facts, and a style
  // draws them in its own way (`isPicture` in the app).
  pictures: ["litterglobe", "mothlamp", "inkbottles"],
  plain: { litterbox: litterPlain, adblock: adsPlain, inklevels: inkPlain },
  styles: `
${k} .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}
${k} .foot{position:absolute;left:0;right:0;bottom:0}
${k} .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 9px 0 15px}.wx ${k} .pad.r{gap:8px;padding:0 7px 0 11px}
${LITTER_STYLES}${ADS_STYLES}${INK_STYLES}`,
};
