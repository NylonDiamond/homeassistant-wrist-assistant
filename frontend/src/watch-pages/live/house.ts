// The stills of scenes, routines, the house button, locks, the alarm. The mock's drawings are in 02-lock.js, 60-scenes-alarm-timer.js.

import type { LiveFamily } from "./kit.js";
import { plainStill } from "./plain.js";

export const houseFamily: LiveFamily = {
  stills: {
    scenes: plainStill,
    routine: plainStill,
    house: plainStill,
    lock: plainStill,
    alarm: plainStill,
  },
  styles: "",
};
