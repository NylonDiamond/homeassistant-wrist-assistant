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

/** The largest letters of a name, and of the smaller words under a picture. */
const nameSize = (watch: boolean, cls = "nm"): number => (cls === "nm" ? (watch ? 13 : 14.5) : watch ? 11.5 : 12.5);

/** The name as a line of `px` points has room for it: whole, or a little
 * smaller, else without its first words. "Guest Room Curtains" is "Curtains"
 * then, and a "Garden Party Room" is "Party" and never "Room". */
export function shortened(name: string, px: number, full: number): string {
  const words = name.split(" ").filter((word) => word !== "");
  const fits = () => wordsWidth(words.join(" "), full * 0.85) <= px;
  if (words.length < 2 || fits()) return words.join(" ");
  if (words.at(-1) === "Room") words.pop();
  const count = words.length;
  while (words.length > 1 && (!fits() || (words.length < count && words[0] === "Room"))) words.shift();
  return words.join(" ");
}

/** The name the tile's thing has, with its room: for a line that has the whole
 * width and takes away itself what does not fit. */
export function wholeName(t: LiveDraw): string {
  const name = t.entity?.attributes?.friendly_name;
  return t.own ?? (typeof name === "string" && name.trim() !== "" ? name.trim() : t.name);
}

/** A name in a line of `px` points, whole or without its first words, in
 * smaller letters if it must be. The line stays as high as with large ones, so
 * nothing beside it moves. Only one word that is far too long is cut. */
export function nameLine(name: string, px: number, watch: boolean, style = "", cls = "nm"): TemplateResult {
  const full = nameSize(watch, cls);
  const short = shortened(name, px, full);
  // Small letters stand a little wider apart.
  const fit = px / Math.max(1, wordsWidth(short, full));
  const wanted = fit < (cls === "nm" ? 0.92 : 1) ? fit * 0.93 : Math.min(1, fit);
  const small = wanted < 0.6 ? 0.8 : wanted;
  const css = `${style}${small < 1 ? `;font-size:${(full * small).toFixed(1)}px;line-height:${(full * (cls === "nm" ? 1.2 : 1.28)).toFixed(1)}px` : ""}`;
  return html`<div class=${cls} style=${css}>${short}</div>`;
}

/** The name and the value under a picture: side by side, or over each other
 * where the name needs the line for itself. */
export function nameAndValue(name: string, value: string, px: number, watch: boolean): { body: TemplateResult; tall: boolean } {
  const full = nameSize(watch);
  const short = shortened(name, px, full);
  const tall = wordsWidth(short, full) + wordsWidth(value, full) + 5 > px;
  return {
    tall,
    body: tall
      ? html`<div>${nameLine(name, px, watch)}<div class="sub ink vl">${value}</div></div>`
      : html`<div class="row" style="justify-content:space-between;align-items:baseline;gap:4px"><div class="nm ink">${short}</div><div class="nm ink" style="flex:none">${value}</div></div>`,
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

/** A row of words as buttons, in a row of `room` points without its gaps: of
 * one width, or each as wide as its own word needs where one needs more. */
export function segments(names: readonly string[], room: number, watch: boolean): { cls: string; size: number } {
  const n = Math.max(1, names.length);
  const full = watch ? 12 : 13;
  const wide = names.map((name) => wordsWidth(name, 1));
  if (Math.max(0, ...wide) * full + 8 <= room / n) return { cls: "", size: full };
  return { cls: " fit", size: clamp((room - 8 * n) / Math.max(1, wide.reduce((sum, one) => sum + one, 0)), 8.5, full) };
}

/** The row of segments of the mocks' second set, for these faces only. */
export function lookStyles(faces: readonly string[]): string {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .sg{display:flex;gap:7px}.wx ${k} .sg{gap:5px}${k} .sg.v{flex-direction:column;flex:1;min-height:0}
${k} .sg>div{flex:1 1 0;min-width:0;min-height:40px;border-radius:14px;background:#ffffff1f;display:grid;place-items:center;font-size:var(--sz,13px);font-weight:600;color:#ffffffd8;text-align:center;white-space:nowrap;overflow:hidden}.wx ${k} .sg>div{min-height:34px;border-radius:11px;font-size:var(--sz,12px)}
${k} .sg.v>div{min-height:0}.wx ${k} .sg.v>div{min-height:0}
${k} .sg.fit>div{flex:1 1 auto;padding:0 2px}
${k} .sg>.o{background:#fff;color:#15171b}${k} .sg>.dim{opacity:.38}
${k} .pad.r{flex-direction:row;align-items:center;gap:11px;padding:0 12px}.wx ${k} .pad.r{gap:8px;padding:0 9px}
${k} .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}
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
 * the stop. */
function buttons(t: LiveDraw, s: Cover, size: number, few: boolean): TemplateResult[] {
  const one = (icon: string, dim: boolean, lit = false) => html`<div class=${lit ? "o" : dim ? "dim" : ""}>${t.symbol(icon, size)}</div>`;
  const way = (to: 1 | -1) => {
    const lit = !s.gone && s.going === to;
    return one(lit && few && s.stops ? "stop.fill" : to === 1 ? "chevron.up" : "chevron.down", s.gone || (s.going === 0 && (to === 1 ? s.v > 99 : s.v < 1)), lit);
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
  const low = short ? nameAndValue(t.name, s.gone ? "Offline" : `${Math.round(s.v)}%`, px, b.watch) : undefined;
  const words = low?.body ?? html`<div style="text-align:center">${value}${nameLine(t.name, px, b.watch, "margin-top:3px")}</div>`;
  // The line on the foot of the shade is never behind the words.
  const cloth = 9 + ((b.h - 9) * (100 - s.v)) / 100;
  const words0 = b.h - (low ? (b.watch ? 27 : 34) + (low.tall ? 15 : 0) : b.watch ? 51 : 62);
  const grips = s.slides && (cloth < words0 || cloth > b.h - 3);
  return { cls: goneCls(s), body: html`<div class="cl" style=${`height:${cloth.toFixed(1)}px`}>${grips ? html`<i></i>` : nothing}</div><div class="foot" style=${`height:${Math.min(88, b.h * 0.6).toFixed(0)}px`}></div><div class="pad" style=${`padding-left:${b.watch ? 8 : 10}px;padding-right:${b.watch ? 8 : 10}px`}><div class="end">${words}</div></div>` };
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
  const side = tight ? (w ? 8 : 12) : w ? 10 : 14;
  const row = segments(names, b.w - 2 * side - (n - 1) * (w ? 5 : 7), w);
  return { cls: goneCls(s), vars: `--sz:${row.size.toFixed(1)}px`, body: html`<div class="pad" style=${`padding:${tight ? 5 : w ? 9 : 12}px ${side}px`}><div class="row">${nameLine(wholeName(t), b.w - 2 * side - 10 - wordsWidth(s.words, w ? 11.5 : 12.5), w, "flex:1")}<div class="sub" style="flex:none">${s.words}</div></div><div class=${`sg end${row.cls}`}>${stops.map((one, i) => html`<div class=${i === at ? "o" : ""}>${one.name}</div>`)}</div></div>` };
};

// ── curtains and an awning: a picture, and buttons for one with no slide ──

/** One of the round buttons over a picture: its symbol, and the way it goes. */
type Round = readonly [icon: string, way: 1 | -1];
const PARTS: readonly [Round, Round] = [["arrow.left.and.right", 1], ["arrow.right.and.line.vertical.and.arrow.left", -1]];
const ROLLS: readonly [Round, Round] = [["chevron.up", -1], ["chevron.down", 1]];

/** Both ways, with a stop between them where three have room. With two, the
 * one it runs to now is the stop. */
function rounds(t: LiveDraw, s: Cover, [first, last]: readonly [Round, Round], stop: boolean): TemplateResult {
  const size = t.box.watch ? 14 : 17;
  const one = ([icon, way]: Round) => html`<div class="btn">${t.symbol(s.going === way && s.stops && !stop ? "stop.fill" : icon, size)}</div>`;
  return html`<div class="rd">${one(first)}${stop ? html`<div class="btn" style=${s.going === 0 ? "opacity:.6" : ""}>${t.symbol("stop.fill", size)}</div>` : nothing}${one(last)}</div>`;
}

/** The words at the foot of a picture, and over them the buttons of a cover
 * that goes to no place of its own. */
function pictured(t: LiveDraw, s: Cover, line: string, picture: TemplateResult, ways: readonly [Round, Round]): TemplateResult {
  const b = t.box;
  const w = b.watch;
  const by = s.slides || s.gone ? nothing : rounds(t, s, ways, s.stops && b.w >= (w ? 134 : 168));
  return html`${picture}<div class="foot"></div><div class="pad" style=${`padding-top:${w ? 7 : 10}px`}><div class="over">${by}</div>${nameLine(t.name, b.w - (w ? 20 : 28), w)}<div class="sub ink">${line}</div></div>`;
}

/** A low tile: the picture small, the words and the buttons. On the watch the
 * buttons come only where nothing slides, in place of the picture. */
function low(t: LiveDraw, s: Cover, line: string, picture: (w: number, h: number) => TemplateResult, ways: readonly [Round, Round]): TemplateResult {
  const b = t.box;
  const w = b.watch;
  const has = w ? !s.slides && !s.gone : b.w > 280;
  const stop = has && !s.slides && s.stops && b.w >= (w ? 260 : 300);
  const [pw, ph] = [w ? 46 : 64, Math.max(1, b.h - (w ? 12 : 16))];
  const small = w && has ? nothing : html`<div class="lw" style=${`width:${pw}px;height:${ph}px`}>${picture(pw, ph)}</div>`;
  const side = w && has ? 10 : w ? 6 : 8;
  const gap = w ? 9 : 12;
  const row = has ? (stop ? 3 : 2) * (w ? 34 : 40) + (stop ? 2 : 1) * (w ? 8 : 10) + gap : 0;
  const left = b.w - side - (w ? 10 : 14) - row - (small === nothing ? 0 : pw + gap);
  return html`<div class="pad r" style=${`gap:${gap}px;padding:0 ${w ? 10 : 14}px 0 ${side}px`}>${small}<div class="col sp">${nameLine(wholeName(t), left, w)}<div class="sub">${line}</div></div>${has ? rounds(t, s, ways, stop) : nothing}</div>`;
}

/** Two curtains, the rod they hang from, and the bars a finger pulls. */
function cloths(w: number, h: number, v: number, o: { day: boolean; pan: number; small?: boolean; watch?: boolean; knobs?: boolean }): TemplateResult {
  const c = (100 - v) / 100;
  const W = w * (0.13 + 0.375 * c);
  const p = ((7 + 11 * c) * (o.small ? 0.55 : o.watch ? 0.75 : 1)).toFixed(1);
  const cloth = (side: string) => html`<div class="dr" style=${`${side}:0;width:${W.toFixed(1)}px;--p:${p}px`}></div>`;
  const knob = (side: string) => (o.knobs ? html`<i class="kn" style=${`${side}:${(W - 8).toFixed(1)}px`}></i>` : nothing);
  return html`<div class=${`cu${o.small ? " s" : ""}${o.day ? " day" : ""}`}>${art(shadeView(Math.ceil(w), Math.ceil(h), o.pan, o.day))}${cloth("left")}${cloth("right")}${knob("left")}${knob("right")}<div class="rod"></div></div>`;
}

const curtain: LiveStill = (t) => {
  const s = coverIn(t, 46);
  const b = t.box;
  const day = !t.sample && isDay(t.state("sun.sun"));
  const pan = panOf(t.entity, 420);
  return {
    cls: goneCls(s),
    body: b.low ? low(t, s, s.words, (w, h) => cloths(w, h, s.v, { day, pan, small: true }), PARTS)
      : pictured(t, s, s.words, cloths(b.w, b.h, s.v, { day, pan, watch: b.watch, knobs: s.slides }), PARTS),
  };
};

/** An awning is out or in. Makers do not agree which of them 100 is, so the
 * person says it (`full`). */
export function awningOf(entity: LiveEntity | undefined, full: unknown): Cover {
  const s = coverOf(entity);
  const back = full === "in";
  // With nobody knowing where it is, it is drawn in.
  const v = s.gone ? 0 : back ? 100 - s.v : s.v;
  const going = (back ? 0 - s.going : s.going) as Cover["going"];
  return { ...s, v, going, words: s.gone ? "Offline" : going === 1 ? "Rolling out" : going === -1 ? "Rolling in" : v < 2 ? "In" : v > 98 ? "All the way out" : `${Math.round(v)}% out` };
}

/** The striped cloth under its box, in the mock's own units: a hundred to the
 * width, fewer in a wide low window, so its stripes stay stripes. */
function striped(w: number, h: number, out: number): string {
  const u = Math.max(0.1, Math.min(w / 100, h / 68));
  const W = w / u;
  const H = h / u;
  const n = w > h * 1.9 ? 16 : 8;
  const o = out / 100;
  const top = 9;
  const edge = top + 4 + o * H * 0.42;
  const wide = (x: number) => x + ((x - W / 2) / (W / 2 - 6)) * o * 5;
  const f = (x: number) => x.toFixed(2);
  let stripes = "";
  for (let i = 0; i < n; i++) {
    const a = 6 + (i * (W - 12)) / n;
    const c = 6 + ((i + 1) * (W - 12)) / n;
    const A = wide(a);
    const C = wide(c);
    stripes += `<path d="M${f(a)} ${top}H${f(c)}L${f(C)} ${f(edge)}H${f(A)}z" fill="${i % 2 ? "#f3ead8" : "#c8553d"}"/><path d="M${f(A)} ${f(edge)}H${f(C)}v4a${f((C - A) / 2)} 3 0 0 1 ${f(A - C)} 0z" fill="${i % 2 ? "#ddd2bb" : "#a8432e"}"/>`;
  }
  return `<svg class="art" viewBox="0 0 ${f(W)} ${f(H)}" preserveAspectRatio="none"><path d="M0 0h${f(W)}v${top}H0z" fill="#33363d"/>${stripes}<path d="M4 ${top - 3}h${f(W - 8)}v3.5H4z" fill="#e4e4e2"/></svg>`;
}

const awning: LiveStill = (t) => {
  const s = t.sample ? { ...sampleCover(70), words: "70% out" } : awningOf(t.entity, t.option("full"));
  const b = t.box;
  // An awning is for the sun: always a day outside.
  const picture = (w: number, h: number) => html`${art(shadeView(Math.ceil(w), Math.ceil(h), panOf(t.entity, 600), true))}${art(striped(w, h, s.v))}`;
  const all = "All the way out";
  const line = s.words === all && wordsWidth(all, b.watch ? 11.5 : 12.5) > b.w - (b.watch ? 20 : 28) ? "100% out" : s.words;
  return { cls: goneCls(s), body: b.low ? low(t, s, line, picture, ROLLS) : pictured(t, s, line, picture(b.w, b.h), ROLLS) };
};

// ── a row of windows ─────────────────────────────────────────────────────

interface Pane { s: Cover; curtain: boolean }

/** "2 of 3 open", of those Home Assistant can reach, or the way they all go. */
export function rowWords(all: readonly Cover[]): string {
  const known = all.filter((one) => !one.gone);
  if (all.length === 0) return "No shades";
  if (known.length === 0) return "Offline";
  const ways = new Set(known.map((one) => one.going).filter((way) => way !== 0));
  if (ways.size === 1) return ways.has(1) ? "Opening" : "Closing";
  const open = known.filter((one) => one.v >= 2).length;
  return open === 0 ? "All closed" : `${open} of ${known.length} open`;
}

const shaderow: LiveStill = (t) => {
  const all: Pane[] = t.sample ? [30, 72, 30].map((v) => ({ s: sampleCover(v), curtain: false })) : t.role("shades").map((one) => ({ s: coverOf(one), curtain: one.attributes?.device_class === "curtain" }));
  const covers = all.map((one) => one.s);
  const list = all.slice(0, 6);
  const b = t.box;
  const w = b.watch;
  const gone = covers.length > 0 && covers.every((one) => one.gone);
  const line = rowWords(covers);
  const foot = w ? 38 : 52;
  const h = b.h - foot;
  const day = !t.sample && isDay(t.state("sun.sun"));
  const post = w ? 5 : 7;
  const n = Math.max(1, list.length);
  const wide = (b.w - post * (n - 1)) / n;
  const pane = ({ s, curtain }: Pane) =>
    s.gone ? html`<div class="away">${t.symbol("wifi.slash", w ? 14 : 18)}</div>`
    : curtain ? cloths(wide, h, s.v, { day, pan: 0, small: true })
    : html`<i class=${s.slides ? "s" : ""} style=${`height:${(8 + ((h - 8) * (100 - s.v)) / 100).toFixed(1)}px`}></i>`;
  const windows = list.map((one, i) => html`<div class="sh" style=${`left:${(i * (wide + post)).toFixed(1)}px;width:${wide.toFixed(1)}px;bottom:${foot}px`}>${pane(one)}</div>${i === 0 ? nothing : html`<div class="po" style=${`left:${(i * (wide + post) - post).toFixed(1)}px;width:${post}px;bottom:${foot}px`}></div>`}`);
  const name = roomName(t, "Shades");
  const left = b.w - (w ? 16 + 68 + 16 : 23 + 80 + 16);
  // The button is a stop for those that go its way.
  const button = (icon: string, way: 1 | -1) => html`<div class="btn">${t.symbol(covers.some((one) => one.going === way && one.stops) ? "stop.fill" : icon, w ? 14 : 17)}</div>`;
  return { cls: gone ? "gone" : "", body: html`<div class="view" style=${`bottom:${foot}px`}>${art(shadeView(Math.ceil(b.w), Math.ceil(h), 0, day))}</div>${windows}<div class="bt"><div class="col sp">${nameLine(name, left, w)}${w && !gone ? nothing : html`<div class="sub">${line}</div>`}</div>${button("chevron.up", 1)}${button("chevron.down", -1)}</div>` };
};

// ── the look ─────────────────────────────────────────────────────────────

const CLOTH = "repeating-linear-gradient(0deg,#0000000d 0 1px,transparent 1px 2px),repeating-linear-gradient(90deg,#ffffff10 0 1px,transparent 1px 3px),linear-gradient(#8f8473,#a99d88)";
const FACES = ["shadebuttons", "shadeslider", "shadestops", "curtain", "awning", "shaderow"];
const PICTURED = ":is(.k-curtain,.k-awning,.k-shaderow)";
const MINI = ":is(.k-shadebuttons,.k-shadestops)";

export const shadesFamily: LiveFamily = {
  stills: { shadebuttons, shadeslider, shadestops, curtain, awning, shaderow },
  styles: `${lookStyles(FACES)}
${MINI} .mw{position:relative;flex:none;border-radius:9px;overflow:hidden;background:linear-gradient(#1c2f66,#5a6ca8);box-shadow:inset 0 0 0 1px #ffffff40}${MINI} .mw i{position:absolute;left:0;right:0;top:0;background:linear-gradient(#a4977f,#cfc3ac);border-bottom:2px solid #efe6d4}
.k-shadebuttons .sg.v>div{border-radius:var(--rr,14px)}.wx .k-shadebuttons .sg.v>div{border-radius:var(--rr,11px)}
.k-shadeslider .cl{position:absolute;left:0;right:0;top:0;background:${CLOTH};border-bottom:9px solid #d9cfbb;box-shadow:0 4px 10px #0007}.k-shadeslider .cl i{position:absolute;left:50%;bottom:-6px;width:30px;height:3px;margin-left:-15px;border-radius:2px;background:#5e5545}.root .k-shadeslider{background:linear-gradient(#1b2b5e,#50629c)}
.k-shadeslider :is(.nm,.val,.sub){text-shadow:0 1px 3px #000a}
.k-shadestops .sg.v>div{display:flex;align-items:center;gap:8px;padding:0 9px;justify-content:flex-start}.k-shadestops .mw{border-radius:6px}
${PICTURED} .sky{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}.k-shaderow .cu .sky{display:none}
:is(.k-curtain,.k-awning) .pad:not(.r) .nm{text-shadow:0 1px 3px #0009}:is(.k-curtain,.k-awning) .pad:not(.r) .sub{color:#ffffffd9}:is(.k-curtain,.k-awning) .over{flex:1;min-height:0;display:grid;place-items:center}
:is(.k-curtain,.k-awning) .rd{display:flex;flex:none;gap:10px}.wx :is(.k-curtain,.k-awning) .rd{gap:8px}:is(.k-curtain,.k-awning) .over .btn{background:linear-gradient(#ffffff24,#ffffff24),#0000006b}
:is(.k-curtain,.k-awning) .lw{position:relative;flex:none;overflow:hidden;border-radius:15px}.wx :is(.k-curtain,.k-awning) .lw{border-radius:11px}:is(.k-curtain,.k-awning) .lw:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #fff3}
.cu{position:absolute;inset:0;--a:#82745f;--b:#d8cab0;--d:#b3a58b}.cu.day{--a:#9a8a71;--b:#eaddc4;--d:#c7b99e}
.cu .dr{position:absolute;top:7px;bottom:0;overflow:hidden;box-shadow:0 0 12px #0008;background:linear-gradient(#0003,transparent 25%,transparent 60%,#0008),repeating-linear-gradient(90deg,var(--a) 0,var(--b) calc(var(--p)*.45),var(--d) calc(var(--p)*.7),var(--a) var(--p))}.cu.s .dr{top:3px;box-shadow:0 0 5px #0008}
.cu .rod{position:absolute;left:6px;right:6px;top:4px;height:5px;border-radius:3px;background:linear-gradient(#e6e2da,#8d8880)}.wx .cu .rod{height:4px;top:3px}.cu.s .rod,.wx .cu.s .rod{left:2px;right:2px;top:1.5px;height:2.5px}
.cu .kn{position:absolute;top:50%;width:4px;height:30px;margin-top:-22px;border-radius:2px;background:#fff;box-shadow:0 1px 3px #0008}
.k-awning .foot{height:78px;background:linear-gradient(transparent,#0c1c28d0 75%)}.wx .k-awning .foot{height:60px}
.k-shaderow .view{position:absolute;left:0;right:0;top:0;overflow:hidden}
.k-shaderow .sh{position:absolute;top:0;overflow:hidden}.k-shaderow .po{position:absolute;top:0;background:#17181d}.k-shaderow .away{position:absolute;inset:0;display:grid;place-items:center;background:#0000009e;color:#fff9}
.k-shaderow .sh>i{position:absolute;left:0;right:0;top:0;background:${CLOTH};border-bottom:8px solid #d9cfbb;box-shadow:0 5px 8px #0007}.k-shaderow .sh>i.s:after{content:"";position:absolute;left:50%;bottom:-5px;width:24px;height:3px;margin-left:-12px;border-radius:2px;background:#5e5545}.wx .k-shaderow .sh>i{border-bottom-width:7px}.wx .k-shaderow .sh>i.s:after{width:18px;margin-left:-9px}
.k-shaderow .bt{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:8px;padding:0 9px 0 14px;height:52px;background:#17181de8}.wx .k-shaderow .bt{height:38px;padding:0 6px 0 10px}
`,
};
