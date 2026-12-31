// The stills of the new looks of alarms, sirens and cameras (15). They come when
// a tile first wants one (`looks/index.ts`), so nothing in the first load may
// import this file. The drawings are in the files beside it, taken over from
// tiles/safety.js of docs/more-looks-mocks-2026-12 in the app repo.

import type { LiveFamily } from "../kit.js";
import { SAFETY_AIR_STYLES, puddle, smokelamp } from "./safety-air.js";
import { SAFETY_ALARM_STYLES, keyswitch } from "./safety-alarm.js";
import { SAFETY_CAMERA_STYLES, videowall } from "./safety-cameras.js";
import { SAFETY_HOUSE_STYLES, bellboard, cockpit, cockpitPlain } from "./safety-house.js";
import { SAFETY_STYLES } from "./safety-kit.js";
import { SAFETY_SIREN_STYLES, beacon, helpcord, underglass } from "./safety-sirens.js";

export const safetyLooks: LiveFamily = {
  stills: { keyswitch, underglass, beacon, helpcord, smokelamp, videowall, puddle, cockpit, bellboard },
  plain: { cockpit: cockpitPlain },
  styles: `${SAFETY_STYLES}${SAFETY_ALARM_STYLES}${SAFETY_SIREN_STYLES}${SAFETY_AIR_STYLES}${SAFETY_CAMERA_STYLES}${SAFETY_HOUSE_STYLES}`,
};
