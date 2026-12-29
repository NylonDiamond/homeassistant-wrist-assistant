// The stills of the looks of blood sugar, medicines and the standing desk (board
// 55; tiles/health.js of docs/new-subjects-mocks-2026-12 in the app repo).

import type { LiveFamily } from "../kit.js";
import { DESK_STYLES, deskPlain, deskStills } from "./health-desk.js";
import { PILL_STYLES, pillStills, pillsPlain } from "./health-pills.js";
import { SUGAR_STYLES, sugarPlain, sugarStills } from "./health-sugar.js";

export const healthLooks: LiveFamily = {
  stills: { ...sugarStills, ...pillStills, ...deskStills },
  pictures: ["steadyriver", "pillbottles", "deskside"],
  plain: { glucose: sugarPlain, steadyriver: sugarPlain, medicines: pillsPlain, pillbottles: pillsPlain, standdesk: deskPlain, deskside: deskPlain },
  styles: SUGAR_STYLES + PILL_STYLES + DESK_STYLES,
};
