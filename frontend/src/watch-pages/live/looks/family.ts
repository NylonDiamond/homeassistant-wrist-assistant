// The stills of the family (board 54): the children's jobs in family-chores.ts,
// the baby in family-baby.ts. They come when a tile first wants one
// (`looks/index.ts`), so nothing in the first load may import this file. All of
// them read the family book (family-book.ts).

import type { LiveFamily } from "../kit.js";
import { BABY_STYLES, babyPlain, babylog } from "./family-baby.js";
import { CHORE_STYLES, chores, choresPlain, starchart } from "./family-chores.js";

const stills = { chores, starchart, babylog };

export const familyLooks: LiveFamily = {
  stills,
  styles: `.k-starchart .art{position:absolute;inset:0;width:100%;height:100%;display:block}
${CHORE_STYLES}${BABY_STYLES}`,
  plain: { chores: choresPlain, babylog: babyPlain },
  pictures: ["starchart"],
};
