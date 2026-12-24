// The stills of timers, to-do lists, headings. The mock's drawings are in
// 00-basics.js and 60-scenes-alarm-timer.js; the first two of ours in `timer.ts`.

import { html, nothing } from "lit";
import { type LiveFamily, type LiveStill, isGone } from "./kit.js";
import { TIMER_STYLES, timer, todo } from "./timer.js";

const RESTING: ReadonlySet<string> = new Set(["off", "locked", "closed", "idle", "paused", "standby"]);

/** A line of text on the page itself, no glass, with how many are on. */
const head: LiveStill = (t) => {
  const of = t.role("of");
  const on = of.filter((entity) => !isGone(entity) && !RESTING.has(entity.state ?? "")).length;
  const note = t.option("count") === false || of.length === 0 ? "" : on === 0 ? "All off" : `${on} on`;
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
