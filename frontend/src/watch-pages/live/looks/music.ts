// The stills of the new looks of music (12). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file.

import type { LiveFamily } from "../kit.js";
import { HOME_STYLES, dinnerbell, patchcables, rabbit, sleepsounds, vumeter } from "./music-home.js";
import { SHARED } from "./music-kit.js";
import { PICKS_STYLES, jukebox, musicbox, recordcrate, setlist, tunerdial } from "./music-picks.js";
import { PLAYER_STYLES, bigtitle, cassette, coverframe, fortissimo, loudnessPlain, wirebirds, woofer } from "./music-player.js";

const stills = { tunerdial, cassette, vumeter, wirebirds, woofer, coverframe, fortissimo, dinnerbell, rabbit, bigtitle, jukebox, setlist, patchcables, musicbox, recordcrate, sleepsounds };

export const musicLooks: LiveFamily = {
  stills,
  styles: `${SHARED(Object.keys(stills))}${PLAYER_STYLES}${PICKS_STYLES}${HOME_STYLES}`,
  plain: { fortissimo: loudnessPlain },
};
