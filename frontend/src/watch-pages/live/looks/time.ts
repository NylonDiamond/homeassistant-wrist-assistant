// The stills of the new looks of time (18). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.
// Clocks are in time-clocks.ts, timers in time-timers.ts, days in time-days.ts,
// what comes next in time-boards.ts, lists and counts in time-notes.ts.

import type { LiveFamily } from "../kit.js";
import { BOARD_PLAIN, BOARD_STYLES, familylines, stationboard } from "./time-boards.js";
import { CLOCK_STYLES, flipclock, roundclock, worldclock } from "./time-clocks.js";
import { DAY_STYLES, birthdaycake, horizondays } from "./time-days.js";
import { NOTE_STYLES, handtally, receiptlist } from "./time-notes.js";
import { eggtimer } from "./time-timers.js";

const stills = {
  flipclock, eggtimer, roundclock, worldclock, familylines, horizondays, stationboard, receiptlist, birthdaycake, handtally,
};

export const timeLooks: LiveFamily = {
  stills,
  styles: `:is(${Object.keys(stills).map((face) => `.k-${face}`).join(",")}) .art{position:absolute;inset:0;width:100%;height:100%;display:block}
${CLOCK_STYLES}${DAY_STYLES}${BOARD_STYLES}${NOTE_STYLES}`,
  plain: BOARD_PLAIN,
};
