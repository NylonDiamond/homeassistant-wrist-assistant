// The stills of the new looks of TVs, remotes and games (13). They come when a
// tile first wants one (`looks/index.ts`), so nothing in the first load may
// import this file. What is on a screen is drawn in screens-tv.ts, what has keys
// in screens-keys.ts, an evening in screens-show.ts, and what they share is in
// screens-kit.ts.

import type { LiveFamily } from "../kit.js";
import { sharedStyles } from "./screens-kit.js";
import { KEYS_STYLES, bronzekeys, channelpad, colorcard, gamepad, slimremote } from "./screens-keys.js";
import { SHOW_STYLES, filmticket, reelpick, screenhearts, velvetnight } from "./screens-show.js";
import { TV_STYLES, cinemaseats, filmleader, marquee, projector, sleepcircle, soundbar, tubetv } from "./screens-tv.js";

const stills = {
  marquee, tubetv, filmleader, slimremote, reelpick, velvetnight, channelpad, colorcard, soundbar, projector, cinemaseats, gamepad, sleepcircle, bronzekeys, filmticket, screenhearts,
};

export const screensLooks: LiveFamily = {
  stills,
  styles: `${sharedStyles(Object.keys(stills))}${TV_STYLES}${KEYS_STYLES}${SHOW_STYLES}`,
};
