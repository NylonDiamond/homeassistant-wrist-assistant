// The stills of the new looks of lights (9). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.
// One lamp is drawn in lights-solo.ts and lights-more.ts, several in
// lights-many.ts, and what they share is in lights-kit.ts.

import type { LiveFamily } from "../kit.js";
import { sharedStyles } from "./lights-kit.js";
import { MANY_PLAIN, MANY_STYLES, lampdots, shelfstrip } from "./lights-many.js";
import { MORE_STYLES, litnumber, neonname } from "./lights-more.js";
import { SOLO_STYLES, brickfire, moonlamp, nightowl, pullcord } from "./lights-solo.js";

const stills = {
  pullcord, brickfire, moonlamp, nightowl, lampdots, litnumber, neonname, shelfstrip,
};

export const lightsLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${SOLO_STYLES}${MORE_STYLES}${MANY_STYLES}`,
  plain: MANY_PLAIN,
};
