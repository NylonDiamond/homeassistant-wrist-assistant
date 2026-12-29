// The still of the calendar: what is next, how long until then, and the day as
// one line. The mock's drawing is in 40-weather-sensor-calendar.js.
//
// A calendar entity says its next event (or the one that runs now), one for
// each calendar; the rest of the day is an answer of `calendar.get_events`,
// which a still does not ask for.

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveStill, clamp, isGone } from "./kit.js";
import { tallOf } from "./tall-grounds.js";
import { hourNow, hourWords } from "./words.js";

export const COLORS = ["#ff9d42", "#b98aff", "#38c98b", "#5aa2ff", "#ff6f91", "#4cc9d8"] as const;

/** Hours from today's midnight; tomorrow starts at 24. */
export interface Plan { from: number; to: number; name: string; place: string; color: string; allDay: boolean }
type Tick = readonly [at: number, words: string];
export interface Agenda {
  now: number;
  /** The parts of the day that are drawn; the night between is folded away. */
  seg: readonly (readonly [number, number])[];
  ticks: readonly Tick[];
  few: readonly Tick[];
  /** The events of the drawn time, in their order, and those later. */
  plans: readonly Plan[];
}

export const SAMPLE_AGENDA: Agenda = {
  now: 21.683, seg: [[18, 23], [32.5, 45]],
  ticks: [[18, ""], [21, ""], [32.5, "Tomorrow"], [38, ""], [42, ""]], few: [[18, ""], [32.5, "Tomorrow"], [42, ""]],
  plans: ([[18.5, 21.5, "Piano rehearsal", "Music school", 1], [22.083, 22.5, "Pick up Mia", "Music school", 0], [33.5, 34.25, "Dentist", "Dr. Lane", 3], [36.5, 37.5, "Lunch with Ben", "Cafe Nord", 3], [39.5, 40.25, "Haircut", "Elm Street", 2], [42, 44.5, "Dinner at Grandma's", "12 Lake Road", 0]] as const)
    .map(([from, to, name, place, color]) => ({ from, to, name, place, color: COLORS[color], allDay: false })),
};

/** A calendar's time: a day alone is its midnight here, not in London. */
const timeOf = (raw: unknown): number => (typeof raw !== "string" ? NaN : new Date(/^\d{4}-\d\d-\d\d$/.test(raw) ? `${raw}T00:00:00` : raw.replace(" ", "T")).getTime());

/** What each calendar has next, the first to come first. */
export function plansOf(calendars: readonly LiveEntity[], now = new Date()): Plan[] {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const plans = calendars.flatMap((one, i): Plan[] => {
    const name = one.attributes?.message;
    const from = (timeOf(one.attributes?.start_time) - midnight) / 3_600_000;
    const to = (timeOf(one.attributes?.end_time) - midnight) / 3_600_000;
    if (isGone(one) || typeof name !== "string" || name.trim() === "" || !Number.isFinite(from) || (Number.isFinite(to) && to <= hourNow(now))) return [];
    const place = one.attributes?.location;
    return [{ from, to: Number.isFinite(to) ? to : from + 1, name: name.trim(), place: typeof place === "string" ? place.split(/[,\n]/)[0]!.trim() : "", color: COLORS[i % COLORS.length]!, allDay: one.attributes?.all_day === true }];
  });
  // One that has a time comes before one that lasts all of the same day.
  const rank = (one: Plan) => (one.allDay ? Math.max(one.from, 0) + (one.from < 24 ? 23.9 : 0) : one.from);
  return plans.sort((a, b) => rank(a) - rank(b));
}

/** The line of the day around now and its events, tomorrow beside it where
 * something is planned then. */
export function agendaOf(plans: readonly Plan[], now: number): Agenda {
  const timed = plans.filter((one) => !one.allDay && one.from < 48);
  const today = timed.filter((one) => one.from < 24);
  const next = timed.filter((one) => one.from >= 24);
  const last = Math.max(now + 1, ...today.map((one) => Math.min(one.to, 24)));
  let a = Math.min(Math.floor(now) - 1, ...today.map((one) => Math.floor(Math.max(one.from, 0) - 0.5)));
  let z = Math.max(Math.ceil(last + 0.5), 20);
  if (next.length > 0) {
    a = Math.min(a, 18);
    z = Math.max(Math.ceil(last), Math.min(23, a + 5));
  }
  [a, z] = [clamp(a, 0, 21), clamp(z, 3, 24)];
  if (z - a < 5) a = z - 5;
  const seg: (readonly [number, number])[] = [[a, z]];
  if (next.length > 0) seg.push([Math.min(32.5, Math.floor(next[0]!.from) - 0.5), Math.max(45, Math.ceil(Math.max(...next.map((one) => Math.min(one.to, 48)))))]);
  const every = z - a > 11 ? 3 : z - a > 6 ? 2 : 3;
  const marks = (from: number, to: number, step: number, edge: number): Tick[] => {
    const out: Tick[] = [];
    for (let h = Math.ceil(from / step) * step; h <= to - edge; h += step) out.push([h, ""]);
    return out;
  };
  const second = seg[1];
  const ticks: Tick[] = [...marks(a, z, every, second === undefined ? 1.5 : 1.8), ...(second === undefined ? [] : [[second[0], "Tomorrow"] as const, ...marks(second[0] + 5.5, second[1], 4, 1.5)])];
  const few: Tick[] = second === undefined ? marks(a, z, z - a > 11 ? 4 : 3, 1.5) : [...marks(a, z, 3, 1.8).slice(0, 1), [second[0], "Tomorrow"], ...marks(second[0] + 7, second[1], 4, 2).slice(-1)];
  return { now, seg, ticks, few, plans };
}

const FOLD = 1.1;
/** How far along the line an hour is, from 0 to 1. */
export function alongDay(seg: Agenda["seg"], t: number): number {
  let x = 0;
  for (const [a, b] of seg) {
    if (t < a) break;
    x += Math.min(t, b) - a + (t > b ? FOLD : 0);
  }
  return clamp(x / (seg.reduce((n, [a, b]) => n + b - a, 0) + FOLD * (seg.length - 1)), 0, 1);
}

/** The hours that have room under the line, `width` points wide: "Tomorrow"
 * first, then from the left. `left` ones begin at their hour. */
export function ticksThatFit(ticks: readonly Tick[], seg: Agenda["seg"], width: number, letter: number): { at: number; words: string; left: boolean }[] {
  const placed: { at: number; words: string; left: boolean; x0: number; x1: number }[] = [];
  for (const [at, own] of [...ticks].sort((a, b) => (a[1] === "" ? 1 : 0) - (b[1] === "" ? 1 : 0))) {
    const words = own === "" ? hourWords(at) : own;
    const wide = words.length * letter;
    const x = alongDay(seg, at) * width;
    const left = own !== "" || at === seg[0]![0] || x < wide / 2;
    const x0 = left ? x : x - wide / 2;
    if (x0 + wide > width + 4 || placed.some((one) => x0 < one.x1 + 6 && x0 + wide > one.x0 - 6)) continue;
    placed.push({ at, words, left, x0, x1: x0 + wide });
  }
  return placed;
}

const weekday = (hour: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + Math.floor(hour / 24));
};
/** "in 24 min", "9:30 AM", "Now", "All day", "Friday". */
export function planWhen(one: Plan, now: number): string {
  if (one.from >= 48) return one.from >= 7 * 24 ? weekday(one.from).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : weekday(one.from).toLocaleDateString(undefined, { weekday: "short" });
  if (one.allDay) return one.from < 24 ? "All day" : "Tomorrow";
  if (one.from <= now) return "Now";
  const minutes = Math.round((one.from - now) * 60);
  return minutes <= 60 ? `in ${Math.max(1, minutes)} min` : hourWords(one.from);
}

export const calendar: LiveStill = (t) => {
  const tall = tallOf("calendar", t);
  if (tall !== undefined) return tall;
  const calendars = t.sample ? [] : [...(t.entity === undefined ? [] : [t.entity]), ...t.role("calendars").filter((one) => one.entity_id !== t.entity?.entity_id)];
  const gone = !t.sample && calendars.every(isGone);
  const D = t.sample ? SAMPLE_AGENDA : agendaOf(plansOf(calendars), hourNow());
  const b = t.box;
  const w = b.watch;
  const i = D.plans.findIndex((one) => one.to > D.now);
  const e = i < 0 ? undefined : D.plans[i];
  const pc = (h: number) => `${(alongDay(D.seg, h) * 100).toFixed(2)}%`;
  const drawn = D.plans.filter((one) => !one.allDay && one.from < 48);
  const tom = e !== undefined && e.from >= 24 && e.from < 48 && !e.allDay;
  const name = e?.name ?? (gone ? t.name : "Nothing planned");
  const when = e === undefined ? "" : planWhen(e, D.now);
  // Where it is, and for a day further on its hour.
  const place = e === undefined ? (gone ? "Offline" : "Free") : e.from >= 48 && !e.allDay ? [hourWords(e.from), ...(e.place === "" ? [] : [e.place])].join(", ") : e.place;
  const low = b.low;
  const wide = b.w > (w ? 150 : 260);
  const vars = `--c:${e?.color ?? "#8a90a0"}`;
  const cls = gone ? "gone" : "";
  const quiet = e === undefined ? " no" : "";
  const color = (one: Plan) => `--q:${one.color};left:${pc(one.from)};width:calc(${pc(one.to)} - ${pc(one.from)})`;
  const mini = html`<div class="mt">${drawn.map((one) => html`<b class=${one.to <= D.now ? "o" : ""} style=${color(one)}></b>`)}<i style=${`left:${pc(e === undefined || e.allDay || e.from >= 48 ? D.now : (e.from + e.to) / 2)}`}></i></div>`;
  if (low && w && !wide) return { cls, vars, body: html`<div class="pad r" style="padding-right:7px;gap:7px"><div class="cb"></div><div class="col sp"><div class=${`nm${quiet}`}>${e === undefined ? (gone ? "Offline" : "All done") : when}</div><div class="sub">${e === undefined ? "for today" : name}</div></div></div>${mini}` };
  const later = tom && !w ? "Tomorrow" : "";
  const joined = (...words: string[]) => words.filter((one) => one !== "").join(", ");
  if (low) return { cls, vars, body: html`<div class="pad r"><div class="cb"></div><div class="col sp"><div class=${`nm${quiet}`}>${name}</div><div class="sub">${e === undefined || wide ? joined(later, place) : joined(later, when)}</div></div>${e !== undefined && wide ? html`<div class="val" style=${`font-size:${w ? 15 : 19}px`}>${when}</div>` : nothing}</div>${mini}` };
  const more = !wide && !w && b.h >= 150 && i >= 0 ? D.plans.slice(i + 1, i + 1 + Math.floor((b.h - 112) / 30)) : [];
  if (!wide || b.h < (w ? 70 : 105)) {
    const list = more.length > 0;
    return { cls, vars, body: html`<div class="pad" style=${`padding-bottom:${w ? 15 : 24}px`}><div class=${`val${quiet}`} style=${w ? "font-size:17px" : b.w < 150 ? "font-size:19px" : ""}>${e === undefined ? t.symbol(gone ? "calendar" : "moon.stars.fill", w ? 18 : 25) : when}</div><div class=${`${list ? "" : "end "}row`} style=${`gap:${w ? 7 : b.w < 150 ? 8 : 10}px${list ? ";margin-top:12px" : ""}`}><div class="cb"></div><div class="col"><div class=${`nm${quiet}`} style=${b.w < (w ? 120 : 150) ? "white-space:normal;line-height:1.12;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2" : ""}>${name}</div>${w || joined(later, place) === "" ? nothing : html`<div class="sub">${joined(later, place)}</div>`}</div></div></div>${list ? html`<div class="ls" style="--rh:30px;bottom:19px;left:14px">${more.map((one) => html`<div style=${`--q:${one.color}`}><i></i><div class="nm">${one.name}</div>${b.w < 200 ? nothing : html`<span class="sub">${planWhen(one, D.now)}</span>`}</div>`)}</div>` : nothing}${mini}` };
  }
  const list = b.h >= (w ? 140 : 215);
  const head = w ? 44 : 62;
  const bh = w ? (b.h < 84 ? 14 : 20) : list ? 34 : clamp(b.h - head - 48, 18, 52);
  const labels = !w || b.h > 84;
  const ty = head + (w ? 4 : bh < 24 ? 7 : 12);
  const rh = w ? 24 : 32;
  const up = list && i >= 0 ? D.plans.slice(i + 1, i + 1 + Math.floor((b.h - ty - bh - (w ? 26 : 40)) / rh)) : [];
  const long = w && name.length > 14;
  const sub = e === undefined ? place : w ? joined(long ? when : "", place) : joined(tom ? "Tomorrow" : e.allDay || e.from >= 48 || when === hourWords(e.from) ? "" : hourWords(e.from), place);
  return { cls, vars, body: html`<div class="pad"><div class="row" style=${`gap:${w ? 8 : 12}px`}><div class="cb"></div><div class="col sp"><div class=${`${w ? "nm" : "val"}${quiet}`} style=${w ? "" : "font-size:22px;line-height:1.2;overflow:hidden;text-overflow:ellipsis"}>${name}</div>${sub === "" ? nothing : html`<div class="sub">${sub}</div>`}</div>${e !== undefined && !long ? html`<div class=${w ? "nm" : "val"} style=${`${w ? "font-size:15px" : "font-size:22px;line-height:1.2"};align-self:flex-start;flex:none`}>${when}</div>` : nothing}</div></div>
<div class="tl" style=${`top:${ty}px;height:${bh}px;--in:${w || bh < 24 ? 3 : 5}px`}>${D.seg.map(([a, z]) => html`<div class="g" style=${`left:${pc(a)};right:calc(100% - ${pc(z)})`}></div>`)}${D.seg.length > 1 ? html`<div class="ml" style=${`left:calc((${pc(D.seg[0]![1])} + ${pc(D.seg[1]![0])})/2)`}>${t.symbol("moon.fill", w ? 9 : 12)}</div>` : nothing}<div class="nw" style=${`left:${pc(D.now)}`}></div>${drawn.map((one) => html`<div class=${`e${one.to <= D.now ? " o" : ""}${one === e ? " s" : ""}`} style=${color(one)}></div>`)}${labels ? ticksThatFit(w ? D.few : D.ticks, D.seg, b.w - (w ? 24 : 32), w ? 6 : 6.5).map((one) => html`<div class=${`t${one.left ? " l" : ""}`} style=${`left:${pc(one.at)}`}>${one.words}</div>`) : nothing}</div>${list && up.length > 0 ? html`<div class="ls" style=${`--rh:${rh}px`}>${up.map((one) => html`<div style=${`--q:${one.color}`}><i></i><div class="nm">${one.name}</div><span class="sub">${one.from >= 24 && one.from < 48 && !one.allDay && !w && !tom ? "Tomorrow, " : ""}${planWhen(one, D.now)}</span></div>`)}</div>` : nothing}` };
};

export const AGENDA_STYLES = `
.k-calendar .cb{width:4px;border-radius:2px;background:var(--c);flex:none;align-self:stretch}.wx .k-calendar .cb{width:3.500px}
.k-calendar .pad.r{flex-direction:row;align-items:center;gap:12px;padding:10px 16px 17px 15px}.wx .k-calendar .pad.r{gap:8px;padding:6px 12px 11px 11px}
.k-calendar .mt{position:absolute;left:16px;right:16px;bottom:9px;height:4px;border-radius:2px;background:#ffffff24}.wx .k-calendar .mt{left:12px;right:12px;bottom:6px;height:3px}.k-calendar .mt b{position:absolute;top:0;bottom:0;border-radius:2px;background:var(--q);min-width:4px}.k-calendar .mt .o{opacity:.3}.k-calendar .mt i{position:absolute;top:50%;width:10px;height:10px;margin:-5px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #0009}.wx .k-calendar .mt i{width:8px;height:8px;margin:-4px}
.k-calendar .tl{position:absolute;left:16px;right:16px}.wx .k-calendar .tl{left:12px;right:12px}.k-calendar .tl .e{position:absolute;top:var(--in);bottom:var(--in);border-radius:5px;background:var(--q);opacity:.62;min-width:7px}.wx .k-calendar .tl .e{border-radius:3.500px;min-width:5px}.k-calendar .tl .o{opacity:.24}.k-calendar .tl .s{opacity:1;top:0;bottom:0;box-shadow:0 0 0 2px #fff}
.k-calendar .tl .g{position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;border-radius:1px;background:#ffffff24}.k-calendar .tl .t{position:absolute;top:calc(100% + 7px);font-size:12px;font-weight:500;color:#ffffffa8;transform:translateX(-50%);white-space:nowrap;font-style:normal}.wx .k-calendar .tl .t{font-size:11px;top:calc(100% + 4px)}.k-calendar .tl .t.l{transform:none}.k-calendar .tl .nw{position:absolute;top:-7px;bottom:-5px;width:2px;margin-left:-1px;border-radius:1px;background:#ff5145}.k-calendar .tl .nw:before{content:"";position:absolute;left:-3px;top:-3px;width:8px;height:8px;border-radius:50%;background:#ff5145}.wx .k-calendar .tl .nw{top:-4px;bottom:-2px}.wx .k-calendar .tl .nw:before{width:6px;height:6px;left:-2px}
.k-calendar .tl .ml{position:absolute;top:50%;margin:-6px;color:#ffffff80;background:none}
.k-calendar .ls{position:absolute;left:16px;right:16px;bottom:14px;display:grid}.wx .k-calendar .ls{left:12px;right:12px;bottom:9px}.k-calendar .ls div{display:flex;align-items:center;gap:11px;height:var(--rh);min-width:0}.k-calendar .ls .nm{display:block;height:auto}.wx .k-calendar .ls div{gap:8px}.k-calendar .ls i{width:4px;height:18px;border-radius:2px;background:var(--q);flex:none}.wx .k-calendar .ls i{height:14px;width:3.500px}.k-calendar .ls .nm{flex:1;font-weight:500}.k-calendar .no{color:#ffffffc8}
`;
