// What the demo home has more of for the stills in live/sound.ts.

import type { Row } from "./live-home.js";

/** Volume, songs and joining others. */
const JOINS = 4 + 16 + 32 + 524288;

export const SOUND_ROWS: readonly Row[] = [
  ["media_player.living_room", "playing", "Living Room Speaker", { device_class: "speaker", volume_level: 0.42, media_title: "Golden Hour", media_artist: "The Field Day", supported_features: JOINS, group_members: ["media_player.living_room"] }, "living"],
  ["media_player.bedroom", "idle", "Bedroom Speaker", { device_class: "speaker", volume_level: 0.2, supported_features: JOINS, group_members: ["media_player.bedroom"] }, "bedroom"],
  ["media_player.tv", "on", "TV", { device_class: "tv", volume_level: 0.34, source: "PlayStation", source_list: ["Netflix", "PlayStation", "Computer", "Live TV", "HDMI 3"], supported_features: 4 + 8 + 32 + 128 + 256 + 2048 }, "living"],
  ["media_player.office", "off", "Office Speaker", { device_class: "speaker" }, "office"],
];
