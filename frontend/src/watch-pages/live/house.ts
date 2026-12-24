// The stills of scenes, routines, the house buttons, locks, the alarm. The
// mock's drawings are in 02-lock.js and 60-scenes-alarm-timer.js; ours are in
// `scenes.ts` and `lock.ts`.

import type { LiveFamily } from "./kit.js";
import { LOCK_STYLES, alarm, lock } from "./lock.js";
import { SCENES_STYLES, house, routine, scenes } from "./scenes.js";

export const houseFamily: LiveFamily = {
  stills: { scenes, routine, house, lock, alarm },
  styles: `${SCENES_STYLES}${LOCK_STYLES}`,
};
