// The stills of the new looks of lights (9). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.
// One lamp is drawn in lights-solo.ts and lights-more.ts, several in
// lights-many.ts, and what they share is in lights-kit.ts.

import type { LiveFamily } from "../kit.js";
import { sharedStyles } from "./lights-kit.js";
import { MANY_PLAIN, MANY_STYLES, chandelier, lampdots, shelfstrip, stainedglass, townhouses } from "./lights-many.js";
import { MORE_PLAIN, MORE_STYLES, colorwheel, irisblades, lampsentence, lighthouse, litnumber, neonname } from "./lights-more.js";
import { SOLO_STYLES, brickfire, moonlamp, nightowl, pullcord, waxcandle } from "./lights-solo.js";

const stills = {
  townhouses, pullcord, brickfire, waxcandle, moonlamp, nightowl, lampdots, chandelier, litnumber, stainedglass, colorwheel, lighthouse, lampsentence, neonname, irisblades, shelfstrip,
};

export const lightsLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${SOLO_STYLES}${MORE_STYLES}${MANY_STYLES}`,
  plain: { ...MORE_PLAIN, ...MANY_PLAIN },
};
