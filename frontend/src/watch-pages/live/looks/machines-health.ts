// The still of the pill box, and how a sensor says how deep the sleep is.

import { html, nothing } from "lit";
import { liveDateText } from "../../live-answers.js";
import { firstFit, line } from "../fit.js";
import { type LiveDraw, type LiveStill, art, called, markKey, changedAt, clockWords, goneCls, isGone, sensorOf, times } from "./machines-kit.js";

// ── the pill box: today's lid is up when they were taken ─────────────────

const HOURS: Readonly<Record<string, number>> = { any: 0, morning: 5, noon: 11, evening: 17, night: 20 };
export interface Pills { today: number; taken: readonly (boolean | undefined)[]; words: string; done: boolean; gone: boolean; letters: readonly string[] }
/** Monday to Sunday. Without a switch the tile's own marks say it; the days of a
 * switch are in the history, which a still does not read: not known is a plain
 * shut lid. */
export function pillsOf(t: LiveDraw, now = new Date()): Pills {
  const w = t.box.watch;
  const name = (i: number, today: number) => {
    const day = new Date(2026, 0, 5 + i).toLocaleDateString(undefined, { weekday: "short" });
    return i === today ? day.slice(0, 3) : [...day][0]!.toUpperCase();
  };
  const letters = (today: number) => times(7, (i) => name(i, today));
  const flip = sensorOf(t, "input_boolean") ?? t.role("taken")[0];
  if (t.sample || (t.card === true && flip === undefined)) return { today: 2, taken: [true, true], words: w ? "Take now" : "Take them now", done: false, gone: false, letters: letters(2) };
  const time = String(t.option("when") ?? "any");
  // Until 3 at night a tile for bedtime is still about the day before.
  const late = time === "night" ? 3 : 0;
  const shift = (at: Date) => new Date(at.getTime() - late * 3_600_000);
  const early = late > 0 && now.getHours() < late;
  const today = ((early ? shift(now) : now).getDay() + 6) % 7;
  const gone = flip !== undefined && isGone(flip);
  const at = changedAt(flip);
  // On since a day before is not taken today.
  const marks = flip !== undefined ? [] : times(7, (i) => (i > today ? undefined : t.answers.mark(markKey(t, liveDateText(new Date(now.getFullYear(), now.getMonth(), now.getDate() - today - (early ? 1 : 0) + i)), "never", "Pills"))));
  const own = marks[today];
  const done = own !== undefined ? own.n > 0 : flip?.state === "on" && at !== undefined && shift(at).toDateString() === shift(now).toDateString();
  const due = early || now.getHours() >= (HOURS[time] ?? 0);
  const taken = own?.at !== undefined ? new Date(own.at) : at;
  // A day nobody marked was missed only where an earlier one was marked.
  const first = marks.findIndex((mark) => mark?.at !== undefined);
  const before = (i: number) => (marks[i] === undefined ? undefined : marks[i]!.n > 0 ? true : marks[i]!.at !== undefined || (first >= 0 && i > first) ? false : undefined);
  const words = gone ? "Offline" : flip === undefined && own === undefined ? "" : done ? (taken === undefined ? "Taken" : w ? clockWords(taken) : `Taken at ${clockWords(taken)}`) : !due ? "Later today" : w ? "Take now" : "Take them now";
  return { today, taken: times(7, (i) => (i === today ? done : t.card === true && i < today ? true : before(i))), words, done, gone, letters: letters(today) };
}

const PILLS = `<svg class="pi" viewBox="0 0 40 50" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g transform="translate(0 4)"><rect x="6" y="28" width="19" height="9" rx="4.500" fill="#ff6b5e" transform="rotate(-24 15 32)"/><path d="M15.500 27.700h5a4.500 4.500 0 0 1 0 9h-5z" fill="#fff6e8" transform="rotate(-24 15 32)"/><circle cx="29" cy="35" r="5.800" fill="#fff6e8"/><path d="M25 35h8" stroke="#c9bda6" stroke-width="1.300"/></g></svg>`;

const weeklids: LiveStill = (t) => {
  const s = pillsOf(t);
  const b = t.box;
  const w = b.watch;
  const inner = b.w - (w ? 22 : 30);
  const due = !s.done && !s.gone && s.words !== "Later today";
  const size = due ? (w ? 13 : 14.5) : w ? 11.5 : 12.5;
  const said = firstFit(inner * 0.6, size, s.words);
  const side = said.length * size * 0.56 + 12;
  const color = s.gone || s.words === "Later today" ? "#ffffffa8" : s.done ? "#8ff0b8" : "#ffb27a";
  return {
    cls: goneCls(s.gone), vars: "--c:#ff8a3d",
    body: html`<div class="pad" style=${w ? "padding:7px 11px" : "padding:12px 15px"}><div class="row"><div class="sp">${line("nm", called(t, "Evening pills"), inner - (said === "" ? 0 : side), w ? 13 : 14.5)}</div><div class=${due ? "nm" : "sub"} style=${`flex:none;color:${color}`}>${said}</div></div></div><div class="bx3" style=${`top:${w ? 32 : 57}px;bottom:${w ? 8 : 12}px`}>${s.letters.map((letter, i) => html`<div class=${`c3${s.taken[i] === true ? " x" : ""}${i === s.today ? " t" : ""}`}>${s.taken[i] === true ? html`<em>${letter}</em><div class="ck3">${t.symbol("checkmark", w ? 12 : 17)}</div>` : art(PILLS)}<div class="li3">${s.taken[i] === true ? nothing : letter}</div></div>`)}</div>`,
  };
};

// ── how deep the sleep is ────────────────────────────────────────────────

/** Whether a sensor says a stage of sleep, in the words of the trackers. */
export const isStage = (state: string): boolean => /(^|[^a-z])(deep|rem|dream(ing)?|light|core|asleep|sleeping|awake|wake|up)([^a-z]|$)/i.test(state.replace(/([a-z])([A-Z])/g, "$1 $2"));

export const healthStills = { weeklids };

export const HEALTH_STYLES = `
.k-weeklids .bx3{position:absolute;left:10px;right:10px;display:flex;gap:4px;padding:5px;border-radius:14px;background:linear-gradient(#4b8fd6,#2a62a3);box-shadow:inset 0 1px 0 #ffffff66,0 6px 12px #0006}.wx .k-weeklids .bx3{left:6px;right:6px;gap:3px;padding:4px;border-radius:11px}
.k-weeklids .c3{flex:1;position:relative;border-radius:9px;background:linear-gradient(#143a66,#1f5490);box-shadow:inset 0 3px 6px #0008;perspective:260px}.wx .k-weeklids .c3{border-radius:7px}.k-weeklids .c3.t{flex:1.55;box-shadow:inset 0 3px 6px #0008,0 0 0 2.5px #fff}.k-weeklids .pi{position:absolute;inset:0;width:100%;height:100%}
.k-weeklids .li3{position:absolute;inset:0;border-radius:inherit;background:linear-gradient(150deg,#ffffff70,#ffffff2b 45%,#ffffff45);box-shadow:inset 0 0 0 1px #ffffff70;display:grid;place-items:start center;padding-top:5px;transform-origin:50% 0;font-size:14.5px;font-weight:600;color:#fff;text-shadow:0 1px 2px #0009}.wx .k-weeklids .li3{font-size:12px;padding-top:2px}.k-weeklids .c3.x .li3{bottom:auto;height:min(100%,42px);transform:rotateX(108deg);opacity:.5}.wx .k-weeklids .c3.x .li3{opacity:0}
.k-weeklids em{position:absolute;left:0;right:0;top:5px;text-align:center;font-style:normal;font-size:12.5px;font-weight:600;color:#ffffffb0}.wx .k-weeklids em{font-size:11px;top:2px}.k-weeklids .ck3{position:absolute;inset:14px 0 0;display:grid;place-items:center;color:#8ff0b8}
`;
