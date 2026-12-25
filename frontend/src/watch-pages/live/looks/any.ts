// The stills of the new looks of any thing (20). They come when a tile first
// wants one (`looks/index.ts`), so nothing in the first load may import this
// file. What is flipped is drawn in any-keys.ts, scenes in any-scenes.ts,
// numbers in any-numbers.ts, words and stamps in any-choices.ts.

import type { LiveFamily } from "../kit.js";
import { CHOICES_STYLES, datestamp, telegraph, wordrings } from "./any-choices.js";
import { KEYS_STYLES, arcadestick, brassplate, eclipse, knifeswitch, litsign, litwords } from "./any-keys.js";
import { sharedStyles } from "./any-kit.js";
import { NUMBERS_STYLES, glowtubes, hundreddots, marblejar, spiritlevel, woodruler } from "./any-numbers.js";
import { SCENES_STYLES, cardhand, scenedice } from "./any-scenes.js";

const stills = {
  brassplate, wordrings, eclipse, knifeswitch, cardhand, glowtubes, spiritlevel, marblejar, litsign, litwords, hundreddots, telegraph, datestamp, scenedice, woodruler, arcadestick,
};

// White words with no ground of their own: in a light whole style they would be
// white on paper, so there they stand on a dark one.
const NO_GROUND = ["wordrings", "cardhand", "marblejar", "telegraph", "scenedice", "woodruler"];
const DRESSED = `:is(.root.dx-pic,.dx-pic.dx) .tile:is(${NO_GROUND.map((id) => `.k-${id}`).join(",")}){background:linear-gradient(155deg,#35353b,#212125)}`;

export const anyLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${KEYS_STYLES}${SCENES_STYLES}${NUMBERS_STYLES}${CHOICES_STYLES}${DRESSED}`,
};
