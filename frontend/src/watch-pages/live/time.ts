// The stills of timers, to-do lists, headings. The mock's drawings are in
// 00-basics.js and 60-scenes-alarm-timer.js; the first two of ours in `timer.ts`.

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveFamily, type LiveStill, isGone } from "./kit.js";
import { TIMER_STYLES, timer, todo } from "./timer.js";

const RESTING: ReadonlySet<string> = new Set(["off", "locked", "closed", "idle", "paused", "standby"]);

/** What a heading counts: a lock, a door or a cover, music, or anything else. */
function headKind(entity: LiveEntity): "plain" | "lock" | "opening" | "player" {
  const domain = entity.entity_id.split(".")[0];
  if (domain === "lock") return "lock";
  if (domain === "cover") return "opening";
  if (domain === "media_player") return entity.state === "on" ? "plain" : "player";
  return domain === "binary_sensor" && ["door", "window", "opening", "garage_door"].includes(String(entity.attributes?.device_class)) ? "opening" : "plain";
}

/** "3 on", "2 open", "1 unlocked", in the word of the things it counts
 * (`LiveHead.note` in the app). */
export function headNote(of: readonly LiveEntity[]): string {
  const known = of.filter((entity) => !isGone(entity));
  if (known.length === 0) return "";
  const active = known.filter((entity) => !RESTING.has(entity.state ?? ""));
  const only = (all: readonly LiveEntity[], ...kinds: string[]) => all.every((entity) => kinds.includes(headKind(entity)));
  if (active.length === 0) return only(known, "lock") ? "All locked" : only(known, "lock", "opening") ? "All closed" : "All off";
  return `${active.length} ${only(active, "lock") ? "unlocked" : only(active, "lock", "opening") ? "open" : only(active, "player") ? "playing" : "on"}`;
}

/** A line of text on the page itself, no glass, with how many are on. */
const head: LiveStill = (t) => {
  const note = t.option("count") === false ? "" : headNote(t.role("of"));
  return { cls: "clear", body: html`<p>${t.name}${note === "" ? nothing : html`<span>${note}</span>`}</p>` };
};

export const timeFamily: LiveFamily = {
  stills: {
    timer,
    todo,
    head,
  },
  styles: `
.k-head p{margin:0;position:absolute;left:4px;right:4px;bottom:1px;font-size:15.5px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;display:flex;gap:8px;align-items:baseline}
.k-head span{font-size:13.5px;font-weight:500;color:#ffffff96}.wx .k-head p{font-size:13px;left:8px;bottom:0}.wx .k-head span{font-size:11.5px}.solid .k-head{color:#000}.solid .k-head span{color:#00000099}
${TIMER_STYLES}`,
};
