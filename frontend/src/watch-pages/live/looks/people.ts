// The stills of the new looks of people (14). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.
// The family is drawn in people-family.ts and people-more.ts, things, pets and
// places in people-things.ts. Who is where is in people-kit.ts, the pictures in
// people-art.ts.

import type { LiveFamily } from "../kit.js";
import { FAMILY_STILLS, FAMILY_STYLES } from "./people-family.js";
import { KIT_STYLES, familyPlain } from "./people-kit.js";
import { MORE_STILLS, MORE_STYLES } from "./people-more.js";
import { THING_STILLS, THING_STYLES } from "./people-things.js";

export const peopleLooks: LiveFamily = {
  stills: { ...FAMILY_STILLS, ...MORE_STILLS, ...THING_STILLS },
  styles: `${KIT_STYLES}${FAMILY_STYLES}${MORE_STYLES}${THING_STYLES}`,
  plain: {
    homeline: familyPlain,
    citylines: (t) => familyPlain(t, (count) => (count.soonest === undefined ? count.others : `${count.soonest.name} is on the way`)),
  },
};
