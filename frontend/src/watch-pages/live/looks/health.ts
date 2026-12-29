// The stills of the looks of blood sugar, medicines and the standing desk (board
// 55; tiles/health.js of docs/new-subjects-mocks-2026-12 in the app repo).

import type { LiveFamily } from "../kit.js";
import { SUGAR_STYLES, sugarPlain, sugarStills } from "./health-sugar.js";

export const healthLooks: LiveFamily = {
  stills: { ...sugarStills },
  pictures: ["steadyriver"],
  plain: { glucose: sugarPlain, steadyriver: sugarPlain },
  styles: SUGAR_STYLES,
};
