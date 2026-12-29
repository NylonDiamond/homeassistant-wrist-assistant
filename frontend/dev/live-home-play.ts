// What the demo home has more of for the looks of games, pictures and talking
// (board 53), with the names and values of their mocks. What is called old does
// not answer. It is hidden, so no look for the whole home takes it.

import { LANDS } from "../src/watch-pages/live/looks/play-lands.js";
import type { Row } from "./live-home.js";

/** So many days from now at that hour, as Team Tracker writes it: a Z and no
 * seconds. */
const at = (days: number, hour: number, minute = 0): string => {
  const time = new Date();
  time.setDate(time.getDate() + days);
  time.setHours(hour, minute, 0, 0);
  return `${time.toISOString().slice(0, 16)}Z`;
};
const BLANK = { date: null, clock: null, quarter: null, possession: null, last_play: null, venue: null, tv_network: null, event_name: null, icon: "mdi:scoreboard" };
type Team = readonly [name: string, short: string, colors: readonly string[] | null, record?: string];
const side = (key: string, id: string, team: Team | undefined, score: string | number | null, home: boolean | undefined) => ({
  [`${key}_name`]: team?.[0] ?? null, [`${key}_abbr`]: team?.[1] ?? null, [`${key}_id`]: team === undefined ? null : id, [`${key}_colors`]: team?.[2] ?? null, [`${key}_record`]: team?.[3] ?? null,
  [`${key}_score`]: score, [`${key}_homeaway`]: home === undefined ? null : home ? "home" : "away", [`${key}_winner`]: null,
});
/** A sensor as the integration makes one. */
export const game = (sport: string, team: Team, other: Team | undefined, scores: readonly [string | number | null, string | number | null], home: boolean | undefined, more: Record<string, unknown> = {}): Record<string, unknown> =>
  ({ sport, ...BLANK, ...side("team", "1", team, scores[0], home), ...side("opponent", "2", other, scores[1], home === undefined ? undefined : !home), ...more });

export const HERONS: Team = ["Herons", "HAR", ["#0c7f8f", "#ffd166"], "9-4"];
export const FOXES: Team = ["Foxes", "RDG", ["#cf4a1c", "#ffe3c2"], "8-5"];
const OWLS: Team = ["Owls", "PIN", ["#1f7a4a", "#f0dfa2"], "14-6"];
const KINGS: Team = ["Kings", "SUM", ["#5d40b8", "#ffc23d"], "11-9"];
const OTTERS: Team = ["Otters", "LAK", ["#2450ad", "#a5d8ff"], "20-7"];
const COMETS: Team = ["Comets", "DUN", ["#b0203c", "#ffd5d0"], "17-10"];

export const PLAY_AREAS = {};
export const PLAY_DEVICES = {};

const OLD: readonly Row[] = [["sensor.team_tracker_gulls", "unavailable", "Team Tracker Gulls", {}], ["image.old_webcam", "unavailable", "Old Webcam", {}]];

export const PLAY_ROWS: readonly Row[] = [
  ["sensor.team_tracker_herons", "IN", "Team Tracker Herons", game("football", HERONS, FOXES, ["21", "17"], true, { clock: "8:42 - 3rd", quarter: 3, possession: "1", last_play: "Bell runs for 12 yards", venue: "Harbor Field", tv_network: "Channel 7", date: at(0, 20) })],
  ["sensor.team_tracker_owls", "PRE", "Team Tracker Owls", game("basketball", OWLS, KINGS, [null, null], false, { date: at(1, 19, 30), clock: "Tomorrow at 7:30 PM", venue: "Summit Hall", tv_network: "Channel 4" })],
  ["sensor.team_tracker_otters", "POST", "Team Tracker Otters", game("hockey", OTTERS, COMETS, ["3", "2"], true, { date: at(-3, 19), clock: "Final/OT", quarter: 4, venue: "Lakeside Arena", last_play: "Reed scores in overtime", team_winner: true, opponent_winner: false })],
  ["sensor.team_tracker_free", "BYE", "Team Tracker Herons Cup", game("football", HERONS, undefined, [null, null], undefined)],
  ["sensor.team_tracker_kings", "IN", "Team Tracker Kings", game("basketball", KINGS, OWLS, [128, 131], true, { clock: "2:10 - OT", quarter: 5, last_play: "Timeout" })],
  ["sensor.team_tracker_race", "IN", "Team Tracker Race", game("racing", ["M. Verhoeven", "VER", null], ["L. Hartmann", "HAR", null], ["1", "2"], undefined, { clock: "In Progress", quarter: "Race", event_name: "Harbor City Grand Prix", venue: "Harbor Circuit" })],
  ["image.lake_webcam", "2026-12-20T10:00:00+00:00", "Lake Webcam", { entity_picture: LANDS[1].url }],
  ...OLD,
];
export const PLAY_HIDDEN = Object.fromEntries(OLD.map(([id, , , , area]) => [id, { area_id: area ?? null, device_id: null, hidden: true }]));

/** One look with several things: first the one of its example, then others of
 * the mocks, then one that does not answer. */
export const PLAY_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  gamescore: ["sensor.team_tracker_herons", "sensor.team_tracker_owls", "sensor.team_tracker_otters", "sensor.team_tracker_free", "sensor.team_tracker_kings", "sensor.team_tracker_race", "sensor.team_tracker_gulls"],
  stadiumboard: ["sensor.team_tracker_herons", "sensor.team_tracker_owls", "sensor.team_tracker_otters", "sensor.team_tracker_free", "sensor.team_tracker_kings", "sensor.team_tracker_race", "sensor.team_tracker_gulls"],
  photoframe: ["live.photos", "image.lake_webcam", "image.old_webcam"],
  photofull: ["live.photos", "image.lake_webcam", "image.old_webcam"],
  announce: ["live.announce"],
  intercom: ["live.intercom"],
};

/** What Home Assistant says of its media: a folder of three pictures, and one
 * with nothing in it that can be shown. */
export function playAnswer(message: Record<string, unknown>): unknown {
  switch (message.type) {
    case "wrist_assistant/frame_folders": return { rev: 1, folders: [{ id: FAMILY, name: "family", count: 3 }] };
    case "wrist_assistant/frame_list": return { rev: 1, pictures: message.source === FAMILY ? LANDS.map((land, i) => ({ id: `land${i}`, at: land.taken.getTime() / 1000, name: land.name })) : [] };
    case "wrist_assistant/frame_picture": {
      const land = LANDS[Number(String(message.entry).slice(4))];
      return land === undefined ? undefined : { jpeg: land.url.split(",")[1], at: land.taken.getTime() / 1000 };
    }
    default: return undefined;
  }
}
const FAMILY = "media-source://media_source/local/family";
