// The stills of the looks of blood sugar, medicines and the standing desk (board
// 55; tiles/health.js of docs/new-subjects-mocks-2026-12 in the app repo).

import type { LiveFamily } from "../kit.js";
import { DESK_STYLES, deskPlain, deskStills } from "./health-desk.js";
import { SUGAR_STYLES, sugarPlain, sugarStills } from "./health-sugar.js";

export const healthLooks: LiveFamily = {
  stills: { ...sugarStills, ...deskStills },
  pictures: ["steadyriver", "deskside"],
  plain: { glucose: sugarPlain, steadyriver: sugarPlain, standdesk: deskPlain, deskside: deskPlain },
  styles: SUGAR_STYLES + DESK_STYLES,
};
