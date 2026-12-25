// The stills of the other looks of a shade: buttons, a slide, stops, curtains,
// an awning and a row of windows. The mock's drawings are in 1-shade-light.js
// of the second set (`docs/more-tiles-and-pages-mocks-2026-12` in the app repo).

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEntity, liveMark } from "../live-tiles.js";
import { type LiveDraw, type LiveFamily, type LiveStill, clamp, numberOf } from "./kit.js";
import { isDay, shadeOf, shadeView } from "./room.js";
import { art, seedOf } from "./words.js";

// ── what the new looks share ─────────────────────────────────────────────

/** About how wide these words are in the kit's semibold, in letters' heights. */
export function wordsWidth(words: string, size: number): number {
  let wide = 0;
  for (const c of words) wide += " .,:'|".includes(c) ? 0.28 : "iljI".includes(c) ? 0.28 : "ftr1()".includes(c) ? 0.4 : "mwMW%".includes(c) ? 0.93 : c >= "A" && c <= "Z" ? 0.68 : 0.6;
  return wide * size;
}

/** A name in a line of `px` points: whole, a little smaller if it must be,
 * else without its first words, else in small letters. It is never cut while
 * there is another way. */
export function nameLine(name: string, px: number, watch: boolean, style = "", cls = "nm"): TemplateResult {
  const full = cls === "nm" ? (watch ? 13 : 14.5) : watch ? 11.5 : 12.5;
  const words = name.split(" ");
  // "Guest Room Curtains" is "Curtains", not "Room Curtains".
  const count = words.length;
  while (words.length > 1 && (words.length < count && words[0] === "Room" || wordsWidth(words.join(" "), full * 0.85) > px)) words.shift();
  const short = words.join(" ");
  // Small letters stand a little wider apart.
  const fit = px / Math.max(1, wordsWidth(short, full));
  const small = clamp(fit < 0.85 ? fit * 0.93 : fit, 0.55, 1);
  const css = `${style}${small < 1 ? `;font-size:${(full * small).toFixed(1)}px` : ""}`;
  return html`<div class=${cls} style=${css}>${short}</div>`;
}

/** The name and the value under a picture: side by side, or over each other
 * where the whole name needs the line for itself. */
export function nameAndValue(name: string, value: string, px: number, watch: boolean): { body: TemplateResult; tall: boolean } {
  const tall = wordsWidth(name, watch ? 13 : 14.5) + wordsWidth(value, watch ? 13 : 14.5) + 5 > px;
  return {
    tall,
    body: tall
      ? html`<div>${nameLine(name, px, watch)}<div class="sub ink vl">${value}</div></div>`
      : html`<div class="row" style="justify-content:space-between;align-items:baseline;gap:4px"><div class="nm ink">${name}</div><div class="nm ink" style="flex:none">${value}</div></div>`,
  };
}

/** The marks of an option, "Half=50", those that hold a number. */
export const marksOf = (t: LiveDraw, key: string): { name: string; value: number }[] => {
  const value = t.option(key);
  return Array.isArray(value) ? value.map(liveMark).filter((one) => one !== undefined) : [];
};

/** The name of a tile that is about a room: its own, else the room's. `plain`
 * is what it is called where neither is known. */
export function roomName(t: LiveDraw, plain: string): string {
  const area = t.option("area");
  return t.own ?? (typeof area === "string" ? t.areaName(area) : undefined) ?? plain;
}

/** Letters that fit a segment `px` wide. */
export const segmentSize = (names: readonly string[], px: number, watch: boolean): number => {
  const most = Math.max(1, ...names.map((name) => wordsWidth(name, 1)));
  return clamp((px - 4) / most, 8.5, watch ? 12 : 13);
};

/** The row of segments of the mocks' second set, for these faces only. */
export function lookStyles(faces: readonly string[]): string {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .sg{display:flex;gap:7px}.wx ${k} .sg{gap:5px}${k} .sg.v{flex-direction:column;flex:1;min-height:0}
${k} .sg>div{flex:1 1 0;min-width:0;min-height:40px;border-radius:14px;background:#ffffff1f;display:grid;place-items:center;font-size:var(--sz,13px);font-weight:600;color:#ffffffd8;text-align:center;white-space:nowrap;overflow:hidden}.wx ${k} .sg>div{min-height:34px;border-radius:11px;font-size:var(--sz,12px)}
${k} .sg.v>div{min-height:0}.wx ${k} .sg.v>div{min-height:0}
${k} .sg>.o{background:#fff;color:#15171b}${k} .sg>.dim{opacity:.38}
${k} .pad.r{flex-direction:row;align-items:center;gap:11px;padding:0 12px}.wx ${k} .pad.r{gap:8px;padding:0 9px}
${k} .art{position:absolute;inset:0;width:100%;height:100%;display:block}
${k} .foot{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#000000a8)}.wx ${k} .foot{height:44px}
${k} .vl{color:#ffffffd9;font-weight:600}`;
}

// ── a cover, as these looks read it ──────────────────────────────────────

export interface Cover {
  gone: boolean;
  /** How far open, in percent. */
  v: number;
  slides: boolean;
  stops: boolean;
  /** 1 while it opens, -1 while it closes. */
  going: 1 | -1 | 0;
  words: string;
}

export function coverOf(entity: LiveEntity | undefined): Cover {
  const { gone, v, slides, words } = shadeOf(entity);
  const features = numberOf(entity, "supported_features");
  return { gone, v, slides, words, stops: features === undefined || (features & 8) !== 0, going: entity?.state === "opening" ? 1 : entity?.state === "closing" ? -1 : 0 };
}

const sampleCover = (v: number): Cover => ({ gone: false, v, slides: true, stops: true, going: 0, words: `${v}% open` });
const coverIn = (t: LiveDraw, sample: number): Cover => (t.sample ? sampleCover(sample) : coverOf(t.entity));

/** The buttons of a cover: up, stop and down. A stop that cannot be is not
 * there. `few` is a low tile on the watch: only two, and the one it runs to is
 * the stop. An awning goes `down` first, which rolls it out. */
function buttons(t: LiveDraw, s: Cover, size: number, few: boolean, down = false): TemplateResult[] {
  const one = (icon: string, dim: boolean, lit = false) => html`<div class=${lit ? "o" : dim ? "dim" : ""}>${t.symbol(icon, size)}</div>`;
  const way = (to: 1 | -1) => {
    const lit = !s.gone && s.going === to;
    return one(lit && few && s.stops ? "stop.fill" : to === 1 === !down ? "chevron.up" : "chevron.down", s.gone || (s.going === 0 && (to === 1 ? s.v > 99 : s.v < 1)), lit);
  };
  return [way(1), ...(few || !s.stops ? [] : [one("stop.fill", s.gone || s.going === 0)]), way(-1)];
}

/** A small window with its shade `v` percent open. */
const mini = (v: number, w: number, h: number) => html`<div class="mw" style=${`width:${w}px;height:${h}px`}><i style=${`height:${Math.round((100 - v) * 0.92 + 8)}%`}></i></div>`;

const PANS = [210, 0, 390, 600] as const;
const panOf = (entity: LiveEntity | undefined, sample: number): number => (entity === undefined ? sample : PANS[seedOf(entity.entity_id) % PANS.length]!);
const goneCls = (s: Cover, cls = ""): string => `${cls}${s.gone ? " gone" : ""}`.trim();

// ── up, stop, down ───────────────────────────────────────────────────────

const shadebuttons: LiveStill = (t) => {
  const s = coverIn(t, 58);
  const b = t.box;
  const w = b.watch;
  const z = w ? 15 : 18;
  const cls = goneCls(s);
  const sub = html`<div class="sub">${s.words}</div>`;
  if (b.low) {
    const m = w || b.w < 260 ? 0 : 36;
    const row = w ? 76 : Math.min(146, b.w * 0.5);
    const left = b.w - row - (w ? 26 : 35) - (m === 0 ? 0 : m + 11);
    return { cls, body: html`<div class="pad r">${m === 0 ? nothing : mini(s.v, m, m)}<div class="col sp">${nameLine(t.name, left, w)}${sub}</div><div class="sg" style=${`width:${row}px;flex:none`}>${buttons(t, s, z, w)}</div></div>` };
  }
  if (b.w < 130) {
    // Over each other, as on a remote. In a short tile the shade says by its
    // dim button and its lit one what the second line would.
    const pad = w ? 6 : 9;
    const line = !w && b.h > 150;
    const tight = b.h < (w ? 100 : 130);
    return { cls, body: html`<div class="pad" style=${`padding:${tight ? pad - 1 : pad}px;gap:${w ? 4 : tight ? 5 : 7}px`}><div class="sg v" style=${tight ? `gap:${w ? 3 : 4}px;--rr:${w ? 8 : 10}px` : ""}>${buttons(t, s, tight ? z - 2 : z + 1, false)}</div><div style="text-align:center">${s.gone && !line ? html`<div class="nm">Offline</div>` : nameLine(t.name, b.w - 2 * pad, w)}${line ? sub : nothing}</div></div>` };
  }
  const m = w ? 32 : 40;
  return { cls, body: html`<div class="pad"><div class="row"><div class="col sp">${nameLine(t.name, b.w - (w ? 27 : 38) - m, w)}${sub}</div>${mini(s.v, m, m)}</div><div class="sg end" style=${`height:${w ? 36 : Math.min(54, b.h - 76)}px`}>${buttons(t, s, z + 2, false)}</div></div>` };
};

// ── one long slide ───────────────────────────────────────────────────────

const shadeslider: LiveStill = (t) => {
  const s = coverIn(t, 58);
  const b = t.box;
  const value = s.gone ? html`<div class="val ink" style=${`font-size:${b.watch ? 15 : 17}px`}>Offline</div>` : html`<div class="val ink">${Math.round(s.v)}<small>%</small></div>`;
  // On a short tile the number stands beside the name, off the edge of the shade.
  const short = b.h < 90;
  const px = b.w - (b.watch ? 16 : 20);
  const words = short ? nameAndValue(t.name, s.gone ? "Offline" : `${Math.round(s.v)}%`, px, b.watch).body : html`<div style="text-align:center">${value}${nameLine(t.name, px, b.watch, "margin-top:3px")}</div>`;
  return { cls: goneCls(s), body: html`<div class="cl" style=${`height:${(9 + ((b.h - 9) * (100 - s.v)) / 100).toFixed(1)}px`}>${s.slides ? html`<i></i>` : nothing}</div><div class="foot" style=${`height:${Math.min(88, b.h * 0.6).toFixed(0)}px`}></div><div class="pad" style=${`padding-left:${b.watch ? 8 : 10}px;padding-right:${b.watch ? 8 : 10}px`}><div class="end">${words}</div></div>` };
};

// ── the places it stops at ───────────────────────────────────────────────

/** The stop it rests at: the nearest one, within 3 percent. -1 for none. */
export function stopAt(stops: readonly { value: number }[], v: number): number {
  let best = -1;
  stops.forEach((one, i) => { if (Math.abs(one.value - v) <= 3 && (best < 0 || Math.abs(one.value - v) < Math.abs(stops[best]!.value - v))) best = i; });
  return best;
}

const shadestops: LiveStill = (t) => {
  const s = coverIn(t, 58);
  const b = t.box;
  const w = b.watch;
  const stops = marksOf(t, "stops");
  const at = s.gone || s.going !== 0 ? -1 : stopAt(stops, s.v);
  const names = stops.map((one) => one.name);
  const n = Math.max(1, stops.length);
  const each = (b.w - (w ? 20 : 28) - (n - 1) * (w ? 5 : 7)) / n;
  // Over each other where the names do not fit side by side and there is room.
  const longest = Math.max(0, ...names.map((name) => wordsWidth(name, w ? 12 : 13)));
  if (b.w < 130 || (b.h > (w ? 90 : 140) && longest > each - 4)) {
    const inner = b.w - 18 - 18;
    const show = longest + 27 <= inner;
    const size = segmentSize(names, inner - (show ? 27 : 0), w);
    return { cls: goneCls(s), vars: `--sz:${size.toFixed(1)}px`, body: html`<div class="pad" style="padding:9px;gap:7px"><div class="sg v" style="gap:5px">${stops.map((one, i) => html`<div class=${i === at ? "o" : ""}>${show ? mini(one.value, 19, 20) : nothing}<span>${one.name}</span></div>`)}</div>${s.gone ? html`<div class="nm" style="text-align:center">Offline</div>` : nameLine(t.name, b.w - 18, w, "text-align:center")}</div>` };
  }
  // The low one on the watch gives up some of its edge, so the row stays high
  // enough for a finger.
  const tight = b.h < (w ? 70 : 84);
  return { cls: goneCls(s), vars: `--sz:${segmentSize(names, each, w).toFixed(1)}px`, body: html`<div class="pad" style=${tight ? `padding:5px ${w ? 8 : 12}px` : ""}><div class="row">${nameLine(t.name, b.w - (w ? 27 : 38) - wordsWidth(s.words, w ? 11.5 : 12.5), w, "flex:1")}<div class="sub" style="flex:none">${s.words}</div></div><div class="sg end">${stops.map((one, i) => html`<div class=${i === at ? "o" : ""}>${one.name}</div>`)}</div></div>` };
};

// ── curtains and an awning: a picture, and buttons for one with no slide ──

/** The words at the foot of a picture, and the buttons of a cover that goes to
 * no place of its own. */
function footWords(t: LiveDraw, s: Cover, line: string, down: boolean): TemplateResult {
  const b = t.box;
  const w = b.watch;
  const inner = b.w - (w ? 20 : 28);
  if (s.slides || s.gone) return html`<div class="pad"><div class="end">${nameLine(t.name, inner, w, "", "nm")}<div class="sub ink">${line}</div></div></div>`;
  const beside = b.low || (b.wide && b.h < (w ? 90 : 130));
  if (beside) {
    const row = w ? 76 : 146;
    return html`<div class="pad r"><div class="col sp">${nameLine(t.name, inner - row - 8, w)}<div class="sub ink">${line}</div></div><div class="sg on" style=${`width:${row}px;flex:none`}>${buttons(t, s, w ? 15 : 18, w, down)}</div></div>`;
  }
  return html`<div class="pad" style=${w ? "padding:7px 8px" : "padding:12px"}><div class="end">${nameLine(t.name, inner, w)}<div class="sub ink">${line}</div></div><div class="sg on" style=${`margin-top:${w ? 4 : 7}px`}>${buttons(t, s, w ? 13 : 17, false, down)}</div></div>`;
}

const curtain: LiveStill = (t) => {
  const s = coverIn(t, 46);
  const b = t.box;
  const c = (100 - s.v) / 100;
  const W = b.w * (0.13 + 0.375 * c);
  const p = ((7 + 11 * c) * (b.watch ? 0.75 : 1)).toFixed(1);
  const day = !t.sample && isDay(t.state("sun.sun"));
  // In a low tile the words stand where the knobs hang: none lies under them.
  const end = b.low ? (b.watch ? 12 : 18) + wordsWidth(t.name, b.watch ? 13 : 14.5) : 0;
  const knob = (side: string) => (s.slides && end < (side === "left" ? W - 10 : b.w - W + 2) ? html`<i class="kn" style=${`${side}:${(W - 8).toFixed(1)}px`}></i>` : nothing);
  const cloth = (side: string) => html`<div class="dr" style=${`${side}:0;width:${W.toFixed(1)}px;--p:${p}px`}></div>`;
  return { cls: goneCls(s, `${day ? "day" : ""}${b.low ? " low" : ""}${s.slides || s.gone ? "" : " by"}`), body: html`${art(shadeView(Math.ceil(b.w), Math.ceil(b.h), panOf(t.entity, 420), day))}${cloth("left")}${cloth("right")}${knob("left")}${knob("right")}<div class="rod"></div><div class="foot"></div>${footWords(t, s, s.words, false)}` };
};

/** An awning is out or in. Makers do not agree which of them 100 is, so the
 * person says it (`full`). */
export function awningOf(entity: LiveEntity | undefined, full: unknown): Cover {
  const s = coverOf(entity);
  const back = full === "in";
  const v = back ? 100 - s.v : s.v;
  const going = (back ? 0 - s.going : s.going) as Cover["going"];
  return { ...s, v, going, words: s.gone ? "Offline" : going === 1 ? "Rolling out" : going === -1 ? "Rolling in" : v < 2 ? "In" : v > 98 ? "All the way out" : `${Math.round(v)}% out` };
}

const awning: LiveStill = (t) => {
  const s = t.sample ? { ...sampleCover(70), words: "70% out" } : awningOf(t.entity, t.option("full"));
  const b = t.box;
  // Drawn in the mock's own units, a hundred to its width, so a wide tile has
  // more stripes and no bigger ones.
  const u = b.watch ? 0.97 : 1.755;
  const W = b.w / u;
  const H = b.h / u;
  const n = Math.max(4, Math.round((W - 12) / 11));
  const o = s.v / 100;
  const top = b.low ? 5 : 9;
  const edge = top + 4 + o * H * 0.42;
  const spread = o * 5;
  const wide = (x: number) => x + ((x - W / 2) / (W / 2 - 6)) * spread;
  const f = (x: number) => x.toFixed(2);
  let stripes = "";
  for (let i = 0; i < n; i++) {
    const a = 6 + (i * (W - 12)) / n;
    const c = 6 + ((i + 1) * (W - 12)) / n;
    const A = wide(a);
    const C = wide(c);
    stripes += `<path d="M${f(a)} ${top}H${f(c)}L${f(C)} ${f(edge)}H${f(A)}z" fill="${i % 2 ? "#f3ead8" : "#c8553d"}"/><path d="M${f(A)} ${f(edge)}H${f(C)}v4a${f((C - A) / 2)} 3 0 0 1 ${f(A - C)} 0z" fill="${i % 2 ? "#ddd2bb" : "#a8432e"}"/>`;
  }
  const all = "All the way out";
  const line = s.words === all && wordsWidth(all, b.watch ? 11.5 : 12.5) > b.w - (b.watch ? 20 : 28) ? "100% out" : s.words;
  const day = t.sample || isDay(t.state("sun.sun"));
  const drawn = `<svg class="art" viewBox="0 0 ${f(W)} ${f(H)}" preserveAspectRatio="none"><path d="M0 0h${f(W)}v${top}H0z" fill="#33363d"/><path d="M4 ${top - 3}h${f(W - 8)}v3.5H4z" fill="#e4e4e2"/>${stripes}</svg>`;
  return { cls: goneCls(s, `${day ? "day" : "night"}${b.low ? " low" : ""}${s.slides || s.gone ? "" : " by"}`), body: html`${art(shadeView(Math.ceil(b.w), Math.ceil(b.h), panOf(t.entity, 600), day))}${art(drawn)}<div class="foot"></div>${footWords(t, s, line, true)}` };
};

// ── a row of windows ─────────────────────────────────────────────────────

const shaderow: LiveStill = (t) => {
  const all: Cover[] = t.sample ? [30, 72, 30].map(sampleCover) : t.role("shades").map(coverOf);
  const list = all.slice(0, 6);
  const b = t.box;
  const w = b.watch;
  const known = all.filter((one) => !one.gone);
  const open = known.filter((one) => one.v > 1).length;
  const gone = all.length > 0 && known.length === 0;
  const line = all.length === 0 ? "No shades" : gone ? "Offline" : all.length === 1 ? all[0]!.words : open === 0 ? "All closed" : `${open} of ${all.length} open`;
  const foot = w ? 38 : 52;
  const h = b.h - foot;
  const day = !t.sample && isDay(t.state("sun.sun"));
  const windows = list.map((one, i) => html`<div class=${`sh${one.gone ? " out" : ""}`} style=${`left:${((i * 100) / list.length).toFixed(2)}%;width:${(100 / list.length).toFixed(2)}%;bottom:${foot}px`}><i class=${one.slides ? "s" : ""} style=${`height:${(8 + ((h - 8) * (100 - one.v)) / 100).toFixed(1)}px`}></i></div>`);
  const name = roomName(t, "Shades");
  const left = b.w - (w ? 16 + 68 + 16 : 23 + 80 + 16);
  return { cls: gone ? "gone" : "", body: html`<div class="view" style=${`bottom:${foot}px`}>${art(shadeView(Math.ceil(b.w), Math.ceil(h), 0, day))}</div>${windows}<div class="bt"><div class="col sp">${nameLine(name, left, w)}${w && !gone ? nothing : html`<div class="sub">${line}</div>`}</div><div class="btn">${t.symbol("chevron.up", w ? 14 : 17)}</div><div class="btn">${t.symbol("chevron.down", w ? 14 : 17)}</div></div>` };
};

// ── the look ─────────────────────────────────────────────────────────────

const CLOTH = "repeating-linear-gradient(0deg,#0000000d 0 1px,transparent 1px 2px),repeating-linear-gradient(90deg,#ffffff10 0 1px,transparent 1px 3px),linear-gradient(#8f8473,#a99d88)";
const FACES = ["shadebuttons", "shadeslider", "shadestops", "curtain", "awning", "shaderow"];
const MINI = ":is(.k-shadebuttons,.k-shadestops)";

export const shadesFamily: LiveFamily = {
  stills: { shadebuttons, shadeslider, shadestops, curtain, awning, shaderow },
  styles: `${lookStyles(FACES)}
${MINI} .mw{position:relative;flex:none;border-radius:9px;overflow:hidden;background:linear-gradient(#1c2f66,#5a6ca8);box-shadow:inset 0 0 0 1px #ffffff40}${MINI} .mw i{position:absolute;left:0;right:0;top:0;background:linear-gradient(#a4977f,#cfc3ac);border-bottom:2px solid #efe6d4}
.k-shadebuttons .sg.v>div{border-radius:var(--rr,14px)}.wx .k-shadebuttons .sg.v>div{border-radius:var(--rr,11px)}
.k-shadeslider .cl{position:absolute;left:0;right:0;top:0;background:${CLOTH};border-bottom:9px solid #d9cfbb;box-shadow:0 4px 10px #0007}.k-shadeslider .cl i{position:absolute;left:50%;bottom:-6px;width:30px;height:3px;margin-left:-15px;border-radius:2px;background:#5e5545}.root .k-shadeslider{background:linear-gradient(#1b2b5e,#50629c)}
.k-shadeslider .nm{text-shadow:0 1px 3px #0007}
.k-shadestops .sg.v>div{display:flex;align-items:center;gap:8px;padding:0 9px;justify-content:flex-start}.k-shadestops .mw{border-radius:6px}
:is(.k-curtain,.k-awning,.k-shaderow) .sky{position:absolute;inset:0;width:100%;height:100%;display:block}:is(.k-curtain,.k-awning) .nm{text-shadow:0 1px 3px #0009}:is(.k-curtain,.k-awning) .sub{color:#ffffffd9}
:is(.k-curtain,.k-awning) .sg>div{background:#2b2e36d9;box-shadow:inset 0 0 0 1px #ffffff1c}:is(.k-curtain,.k-awning) .sg>.o{background:#fff}:is(.k-curtain,.k-awning) .sg>.dim{opacity:1;color:#ffffff5c}
.k-curtain .dr{position:absolute;top:7px;bottom:0;overflow:hidden;box-shadow:0 0 12px #0008;background:linear-gradient(#0003,transparent 25%,transparent 60%,#0008),repeating-linear-gradient(90deg,#82745f 0,#d8cab0 calc(var(--p)*.45),#b3a58b calc(var(--p)*.7),#82745f var(--p))}
.k-curtain .rod{position:absolute;left:6px;right:6px;top:4px;height:5px;border-radius:3px;background:linear-gradient(#e6e2da,#8d8880)}.wx .k-curtain .rod{height:4px;top:3px}
.k-curtain .kn{position:absolute;top:50%;width:4px;height:30px;margin-top:-22px;border-radius:2px;background:#fff;box-shadow:0 1px 3px #0008}.wx .k-curtain .kn{height:20px;margin-top:-17px;width:3px}.k-curtain.low .kn{height:20px;margin-top:-8px}.wx .k-curtain.low .kn{height:16px;margin-top:-6px}
.k-curtain.by .foot{height:134px}.wx .k-curtain.by .foot{height:90px}
.k-awning .foot{height:78px;background:linear-gradient(transparent,#0c1c28d0 75%)}.wx .k-awning .foot{height:52px}.k-awning.by .foot{height:150px;background:linear-gradient(transparent,#0c1c28c0 45%,#0c1c28d0)}.wx .k-awning.by .foot{height:100px}.k-awning.low .foot,.wx .k-awning.low .foot{height:100%;background:linear-gradient(90deg,#0c1c28d9,#0c1c2866 45%,transparent)}
.k-awning.night .art{filter:brightness(.62) saturate(.85)}
.k-shaderow .view{position:absolute;left:0;right:0;top:0;overflow:hidden}
.k-shaderow .sh{position:absolute;top:0;overflow:hidden}.k-shaderow .sh+.sh{border-left:7px solid #17181d}.wx .k-shaderow .sh+.sh{border-left-width:5px}.k-shaderow .sh.out i{opacity:.4}
.k-shaderow .sh i{position:absolute;left:0;right:0;top:0;background:${CLOTH};border-bottom:8px solid #d9cfbb;box-shadow:0 5px 8px #0007}.k-shaderow .sh i.s:after{content:"";position:absolute;left:50%;bottom:-5px;width:24px;height:3px;margin-left:-12px;border-radius:2px;background:#5e5545}.wx .k-shaderow .sh i{border-bottom-width:7px}.wx .k-shaderow .sh i.s:after{width:18px;margin-left:-9px}
.k-shaderow .bt{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:8px;padding:0 9px 0 14px;height:52px;background:#17181de8}.wx .k-shaderow .bt{height:38px;padding:0 6px 0 10px}
`,
};
