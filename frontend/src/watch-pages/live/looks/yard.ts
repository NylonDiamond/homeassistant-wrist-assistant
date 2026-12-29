// The stills of the grill, the tanks and the sauna (56). They come when a tile
// first wants one (`looks/index.ts`), so nothing in the first load may import
// this file.

import type { LiveFamily } from "../kit.js";
import { CUT_STYLES, cutPlain, cutStills } from "./yard-cut.js";
import { GRILL_STYLES, grillPlain, grillStills } from "./yard-grill.js";
import { SAUNA_STYLES, saunaPlain, saunaStills } from "./yard-sauna.js";
import { TANK_STYLES, tankPlain, tankStills } from "./yard-tank.js";

const stills = { ...grillStills, ...cutStills, ...tankStills, ...saunaStills };
const k = `:is(${Object.keys(stills)
  .map((face) => `.k-${face}`)
  .join(",")})`;

export const yardLooks: LiveFamily = {
  stills,
  // The app says the same (`isPicture`). The rings and the level are facts, so a
  // style draws those its own way.
  pictures: ["steakcut", "realtank", "sauna", "saunaglass"],
  plain: { grill: grillPlain, steakcut: cutPlain, tank: tankPlain, realtank: tankPlain, sauna: saunaPlain, saunaglass: saunaPlain },
  styles: `
${k} .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}
${k} .lb{position:absolute}${k} .foot{position:absolute;left:0;right:0;bottom:0}${k} .sub.ink{color:#ffffffd8}
${GRILL_STYLES}${CUT_STYLES}${TANK_STYLES}${SAUNA_STYLES}`,
};
