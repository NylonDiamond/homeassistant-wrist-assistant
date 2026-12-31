// The stills of the new looks of games and talking (53). They come
// when a tile first wants one (`looks/index.ts`), so nothing in the first load
// may import this file. A game is read in play-game.ts and drawn in
// play-score.ts and play-board.ts, talking in play-talk.ts; what they share is
// in play-kit.ts.

import type { LiveFamily } from "../kit.js";
import { BOARD_STYLES, stadiumboard } from "./play-board.js";
import { sharedStyles } from "./play-kit.js";
import { SCORE_STYLES, gamescore } from "./play-score.js";
import { TALK_STYLES, announce, intercom } from "./play-talk.js";

const stills = { gamescore, stadiumboard, announce, intercom };

export const playLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${SCORE_STYLES}${BOARD_STYLES}${TALK_STYLES}`,
  pictures: ["gamescore", "stadiumboard", "intercom"],
};
