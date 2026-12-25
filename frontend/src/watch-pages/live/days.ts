// The stills of a wake up time and a counter; days until, trash day and the sun
// are in `days-dates.ts`. The mocks' drawings are in 3-music-time-home.js of the
// second round ("wake", "count").

import { type TemplateResult, html, nothing } from "lit";
import { liveCountKey } from "../live-answers.js";
import type { LiveEntity } from "../live-tiles.js";
import { AROUND_STYLES, clockParts, skyAt, toggle } from "./around.js";
import { DATE_STYLES, daysuntil, sunpath, trashday } from "./days-dates.js";
import { firstFit, line, wordsWidth } from "./fit.js";
import { type LiveFamily, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { digits } from "./words.js";

// ── wake up ──────────────────────────────────────────────────────────────

/** Minutes of the day in "06:45:00", or in a date and time. */
export function timeOfDay(entity: LiveEntity | undefined): number | undefined {
  const at = /(?:^|[ T])(\d{1,2}):(\d{2})(?::|$)/.exec(entity?.state ?? "");
  return at === null || Number(at[1]) > 23 ? undefined : Number(at[1]) * 60 + Number(at[2]);
}

const wakeup: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const m = t.sample ? 405 : gone ? undefined : timeOfDay(t.entity);
  const key = t.sample ? undefined : t.role("switch").find((one) => !isGone(one));
  const has = t.sample || key !== undefined;
  const on = !gone && (key === undefined || key.state === "on");
  const said = t.role("days").find((one) => !isGone(one))?.state;
  const days = t.sample ? "Monday to Friday" : said === undefined ? "" : said.charAt(0).toUpperCase() + said.slice(1);
  const words = gone ? "Offline" : m === undefined ? "No time yet" : w ? t.name : !on ? "Off" : days === "" ? t.name : days;
  const [top, low] = on && m !== undefined ? skyAt(m / 60) : ["#2c2e35", "#202126"];
  const px = b.w - (w ? 18 : 28);
  // A short tile on the watch has no room for three lines as large as these.
  const short = w && b.h < 86;
  let time: TemplateResult | typeof nothing = nothing;
  if (m !== undefined) {
    const { time: at, half } = clockParts(m);
    const wide = (at.length - 1) * 0.62 + 0.28 + (half === "" ? 0 : 0.8);
    time = html`<div class="ink at" style=${`font-size:${Math.min(w ? (short ? 22 : 26) : 36, Math.floor(px / wide))}px${on ? "" : ";opacity:.5"}`}>${at}${half === "" ? nothing : html`<small>${half}</small>`}</div>`;
  }
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color};background:linear-gradient(${top},${low})`,
    body: html`<div class="pad" style=${short ? "padding:6px 9px" : ""}><div class="row"><div class="sp" style="color:#ffffffd8">${t.symbol(t.icon, w ? 17 : 23)}</div>${has ? toggle(on) : nothing}</div>
      <div class="end">${time}${line("sub ink", words, px, w ? 11.5 : 12.5, `color:#ffffffe0;margin-top:${short ? 0 : 3}px`)}</div></div>`,
  };
};

// ── counter ──────────────────────────────────────────────────────────────

const LOOKS: Readonly<Record<string, string>> = { drop: "drop.fill", paw: "pawprint.fill", cup: "cup.and.saucer.fill", pill: "pills.fill", walk: "figure.walk" };
const EVERY: Readonly<Record<string, string>> = { day: " a day", week: " a week" };

const count: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = t.entity !== undefined && isGone(t.entity);
  const of = clamp(Math.round(Number(t.option("of")) || 8), 1, 12);
  const given = t.option("name");
  // A new tile has the kind's name on it, which nobody gave: the option's goes
  // before it, as in the app, where the count goes by the name that is shown.
  const own = t.own === t.face.name ? undefined : t.own;
  const name = own ?? (typeof given === "string" && given.trim() !== "" ? given.trim() : t.sample && t.own === undefined ? "Water" : t.name);
  // The integration keeps the tile's own count. Until it has said it, or where
  // it is not asked, the tile says the goal alone.
  const kept = given === undefined && own === undefined ? "" : name;
  const n = t.sample ? 5 : t.entity !== undefined ? numberOf(t.entity) : t.answers.mark(liveCountKey(kept, t.option("every") === "week" ? "week" : t.option("every") === "never" ? "never" : "day"))?.n;
  const look = String(t.option("look") ?? "glass");
  const icon = LOOKS[look];
  const pad = w ? 10 : 14;
  const px = b.w - pad * 2;
  if (gone) {
    return {
      cls: "ar gone",
      body: html`<div class="pad">${line("nm", name, px, w ? 13 : 14.5)}<div class="end">${line("sub", "Offline", px, w ? 11.5 : 12.5)}</div></div>`,
    };
  }
  const keys = !w && b.h >= 100;
  // The iPhone's lower tile has everything a little closer.
  const tight = keys && b.h < 130;
  const key = tight ? 34 : 40;
  const top = tight ? 12 : w ? 9 : 14;
  const gap = w ? 4 : 6;
  const head = w ? 16 : 18;
  const room = b.h - top * 2 - head - (w ? 6 : 9) - (keys ? key + 6 : 0);
  const tall = icon === undefined ? (w ? 18 : 20) : w ? 20 : 24;
  const least = w ? 13 : 16;
  const rows = clamp(Math.floor((room + gap) / (least + gap)), 1, of > 8 && b.w < 250 ? (keys ? 2 : 3) : b.w < 250 ? 2 : 1);
  const cols = Math.max(4, Math.ceil(of / rows));
  const h = Math.floor(Math.min(tall, (room - gap * (rows - 1)) / rows));
  const side = cols > 6 ? (w ? 3 : 4) : w ? 5 : 7;
  const cell = Math.min(40, (px - side * (cols - 1)) / cols);
  // A sign is narrower than its cell: the first one stands under the name, and
  // the last one of a full row at the edge.
  const sign = icon !== undefined || look === "dot";
  const wide = sign ? Math.min(cell, icon === undefined ? h : Math.min(w ? 16 : 22, h)) : cell;
  const apart = sign ? Math.min(cell + side - wide + (w ? 2 : 6), (px - wide * cols) / (cols - 1)) : side;
  const mark = (i: number) => {
    const full = i < (n ?? 0);
    if (icon !== undefined) return html`<b class=${full ? "o" : ""} style=${`height:${h}px`}>${t.symbol(icon, Math.floor(wide))}</b>`;
    return look === "dot" ? html`<b style=${`height:${h}px`}><i class=${`dot${full ? " o" : ""}`} style=${`width:${wide}px;height:${wide}px`}></i></b>` : html`<i class=${`gs${full ? " o" : ""}`} style=${`height:${h}px`}></i>`;
  };
  const size = w ? 13 : 14.5;
  // The shorter way to write the number where the name needs the room.
  const every = `${of}${EVERY[String(t.option("every"))] ?? " in all"}`;
  const counted = digits(n ?? 0);
  const rest = firstFit(px - 6 - wordsWidth(name, size) - (n === undefined ? 0 : wordsWidth(counted, size)), size, ...(n === undefined ? [every, String(of)] : [...(w ? [] : [` of ${of}`]), `/${of}`]));
  // On the watch a long name takes the goal's place: the signs under it say it.
  const fits = (words: string, number: string) => wordsWidth(words, 10.5) + 6 + wordsWidth(number, size) <= px;
  const goal = w && n !== undefined && !fits(name, counted + rest) && (fits(name, counted) || !fits(name.split(/\s+/)[0]!, counted + rest)) ? "" : rest;
  const number = html`<div class="nm">${n === undefined ? nothing : counted}<span style="color:#ffffff90">${goal}</span></div>`;
  const said = wordsWidth(n === undefined ? goal : counted + goal, size);
  return {
    cls: "ar",
    vars: `--c:${t.face.color}`,
    body: html`<div class="pad" style=${tight ? "padding-top:12px;padding-bottom:12px" : ""}><div class="row" style="align-items:baseline;gap:6px">${line("nm sp", name, px - said - 6, size)}${number}</div>
      <div class="gl" style=${`margin-top:${w ? 6 : 9}px;grid-template-columns:repeat(${cols},${sign ? `${wide}px` : `minmax(0,${b.w < 250 ? "1fr" : "40px"})`});gap:${gap}px ${apart.toFixed(1)}px`}>${Array.from({ length: of }, (_, i) => mark(i))}</div>
      ${keys ? html`<div class="sg end"><div style=${`height:${key}px`}>${t.symbol("minus", 15)}</div><div style=${`height:${key}px`}>${t.symbol("plus", 15)}</div></div>` : nothing}</div>`,
  };
};

export const daysFamily: LiveFamily = {
  stills: { wakeup, count, daysuntil, trashday, sunpath },
  styles: `${AROUND_STYLES}
.k-wakeup .at{font-weight:600;letter-spacing:-.035em;line-height:1.05;white-space:nowrap}.k-wakeup .at small{font-size:.42em;letter-spacing:0;margin-left:4px}
.k-count .gl{display:grid}.k-count .gl .gs{clip-path:polygon(0 0,100% 0,84% 100%,16% 100%);background:linear-gradient(#ffffff26,#ffffff14)}.k-count .gl .gs.o{background:linear-gradient(#ffffff55 0 18%,var(--c) 18%)}
.k-count .gl b{display:grid;place-items:center;color:#ffffff2e}.k-count .gl b.o{color:var(--c)}.k-count .dot{border-radius:50%;background:#ffffff24}.k-count .dot.o{background:var(--c)}
${DATE_STYLES}`,
};
