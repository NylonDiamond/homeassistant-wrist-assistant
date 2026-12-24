// The stills of the TV, its arrows and apps, the vacuum, the car and its cabin.
// The mock's drawings are in 50-tv-vacuum-car.js; the TV's are in `tv.ts`, the
// robots' in `vacuum.ts`, the car's in `car.ts`.

import { CAR_STYLES, cabin, car } from "./car.js";
import type { LiveFamily } from "./kit.js";
import { TV_STYLES, apps, keys, tv } from "./tv.js";
import { VACUUM_STYLES, vacuum } from "./vacuum.js";

export const mediaFamily: LiveFamily = {
  stills: { tv, keys, apps, vacuum, car, cabin },
  styles: `${TV_STYLES}${VACUUM_STYLES}${CAR_STYLES}`,
};
