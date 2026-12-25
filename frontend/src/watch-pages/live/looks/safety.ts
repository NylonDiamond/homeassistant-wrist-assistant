// The stills of the new looks of alarms, sirens and cameras (15). They come when
// a tile first wants one (`looks/index.ts`), so nothing in the first load may
// import this file. The drawings are in the files beside it, taken over from
// tiles/safety.js of docs/more-looks-mocks-2026-12 in the app repo.

import type { LiveFamily } from "../kit.js";
import { SAFETY_AIR_STYLES, canary, puddle, smokelamp } from "./safety-air.js";
import { SAFETY_ALARM_STYLES, guarddog, keyswitch, steelsafe } from "./safety-alarm.js";
import { SAFETY_BEAMS_STYLES, laserbeams } from "./safety-beams.js";
import { SAFETY_CAMERA_STYLES, peephole, snapprints, videowall } from "./safety-cameras.js";
import { SAFETY_HOUSE_STYLES, allquiet, allquietPlain, bellboard, cockpit, cockpitPlain } from "./safety-house.js";
import { SAFETY_STYLES } from "./safety-kit.js";
import { SAFETY_SIREN_STYLES, beacon, helpcord, underglass } from "./safety-sirens.js";

export const safetyLooks: LiveFamily = {
  stills: { steelsafe, keyswitch, guarddog, laserbeams, underglass, beacon, helpcord, canary, smokelamp, peephole, snapprints, videowall, puddle, cockpit, bellboard, allquiet },
  plain: { cockpit: cockpitPlain, allquiet: allquietPlain },
  styles: `${SAFETY_STYLES}${SAFETY_ALARM_STYLES}${SAFETY_BEAMS_STYLES}${SAFETY_SIREN_STYLES}${SAFETY_AIR_STYLES}${SAFETY_CAMERA_STYLES}${SAFETY_HOUSE_STYLES}`,
};
