// The stills of any number: glow tubes, a spirit level, a jar of marbles, a
// hundred dots and a ruler (20F, G, H, K, O).

import { html, nothing } from "lit";
import { type LiveEntity, liveChoiceFor, liveFace, liveIsThing, liveOption } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { scaleOf } from "../chart.js";
import { amountOf } from "../climate.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, numberOf, valueWords } from "../kit.js";
import { marksOf } from "../shades.js";
import { widthOf } from "../switch-parts.js";
import { digits, stepDigits, textOf } from "../words.js";
import { NO_ANSWER, R, across, countKey, countName, down, drawing, name, round, sampleName, shortName, sub, subSize } from "./any-kit.js";

const unitOf = (one: LiveEntity | undefined): string => textOf(one, "unit_of_measurement") ?? "";
/** Its number, where it has one now. */
const valueOf = (one: LiveEntity | undefined): number | undefined => (isGone(one) ? undefined : numberOf(one));
const NO_NUMBER = "No number";

// ── glow tubes ───────────────────────────────────────────────────────────

/** Each digit as one bent wire, 40 by 64. */
const WIRE = ["M20 4C9 4 5 17 5 32S9 60 20 60 35 47 35 32 31 4 20 4z", "M11 15L22 4V60", "M6 17C6 9 12 4 20 4S34 9 34 18C34 31 9 43 6 60H35", "M7 4H33L19 26C29 26 35 33 35 43S28 60 19 60 7 55 5 48", "M27 60V4L4 42H36", "M32 4H11L8 30C12 26 16 25 20 25 29 25 35 32 35 42S28 60 19 60 7 55 5 49", "M30 4C16 10 5 26 5 42 5 53 11 60 20 60S35 53 35 42 29 25 20 25 5 32 5 42", "M5 4H35C27 20 18 38 16 60", "M20 29C12 29 7 23 7 16S12 4 20 4 33 9 33 16 28 29 20 29C11 29 5 36 5 44S11 60 20 60 35 53 35 44 29 29 20 29z", "M10 60C24 54 35 38 35 22 35 11 29 4 20 4S5 11 5 22 11 39 20 39 35 32 35 22"];
const MINUS = "M10 32H30";

/** The number in at most so many tubes: first without its decimals, then in
 * thousands or millions, with that word. */
export function tubesFor(v: number, decimals: number, most: number): { text: string; scale: string } {
  const count = (text: string) => text.replace(".", "").length;
  for (let d = decimals; d >= 0; d--) {
    const text = v.toFixed(d);
    if (count(text) <= most) return { text, scale: "" };
  }
  for (const [by, scale] of [[1e3, "thousand"], [1e6, "million"], [1e9, "billion"]] as const) for (const d of [1, 0]) {
    const text = (v / by).toFixed(d);
    if (count(text) <= most) return { text, scale };
  }
  return { text: "9".repeat(most), scale: "billion" };
}

/** "Alex's Steps" says the unit already. */
const saysUnit = (called: string, unit: string): boolean => unit !== "" && called.toLowerCase().includes(unit.toLowerCase()) && unit.length > 2;

export const glowtubes: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const low = b.h < (w ? 62 : 84);
  const v = t.sample ? 12846 : valueOf(t.entity);
  const called = t.sample ? sampleName(t, "Alex\u2019s Steps") : t.name;
  const most = w || b.cols < 12 ? 5 : 7;
  const own = stepDigits(Number(t.entity?.state));
  const told = v === undefined ? undefined : tubesFor(v, t.sample ? 0 : Math.min(own, Math.abs(v) < 10 ? 2 : 1), most);
  const tubes: { sign: string; dot: boolean }[] = [];
  for (const c of told?.text ?? "    ") {
    if (c === ".") tubes.at(-1)!.dot = true;
    else tubes.push({ sign: c, dot: false });
  }
  const given = t.option("line");
  const unit = t.sample ? "" : unitOf(t.entity);
  const small = v === undefined ? NO_NUMBER : [told!.scale, saysUnit(called, unit) ? "" : unit, typeof given === "string" && given.trim() !== "" ? given.trim() : t.sample ? "Today" : ""].filter((one) => one !== "").join(" ");
  const n = tubes.length;
  const base = low ? 0 : w ? 26 : 36;
  const high = b.h - base;
  const from = low ? b.w * 0.4 : 0;
  const g = w ? 4 : 7;
  const tw = Math.min((b.w - from - (w ? 16 : 24) - g * (n - 1)) / n, (high - (w ? 12 : 18)) * 0.62);
  const th = Math.min(high - (w ? 10 : 14), tw * 1.95);
  const sx = from + (b.w - from - (tw * n + g * (n - 1))) / 2;
  const y0 = low ? (high - th) / 2 : high - th + (w ? 1 : 2);
  const k = Math.min((tw * 0.6) / 40, Math.max(12, th - (w ? 18 : 26)) / 64);
  const u = artId("tube");
  const body = tubes.map(({ sign, dot }, i) => {
    const x = sx + i * (tw + g);
    const c = x + tw / 2;
    const r = tw * 0.48;
    const dy = y0 + (w ? 8 : 11) + (th - (w ? 18 : 25) - 64 * k) / 2;
    const place = `translate(${R(c - 20 * k)} ${R(dy)}) scale(${k.toFixed(3)})`;
    const wire = sign === "-" ? MINUS : WIRE[Number(sign)];
    const lit = sign !== " " && wire !== undefined;
    const glass = `M${R(x)} ${R(y0 + th)}V${R(y0 + tw * 0.46)}C${R(x)} ${R(y0 + tw * 0.16)} ${R(c - tw * 0.26)} ${R(y0 + 2)} ${R(c - 2.5)} ${R(y0 + 2)}Q${R(c)} ${R(y0 - 3)} ${R(c + 2.5)} ${R(y0 + 2)}C${R(c + tw * 0.26)} ${R(y0 + 2)} ${R(x + tw)} ${R(y0 + tw * 0.16)} ${R(x + tw)} ${R(y0 + tw * 0.46)}V${R(y0 + th)}z`;
    return `${lit ? `<ellipse cx="${R(c)}" cy="${R(y0 + th * 0.48)}" rx="${R(tw * 0.95)}" ry="${R(th * 0.62)}" fill="url(#${u}A)"/>` : ""}<path d="${glass}" fill="url(#${u}I)"/><g transform="${place}" fill="none" stroke="#ffd9b8" stroke-opacity=".1" stroke-width="1.3"><path d="${WIRE[8]}"/><path d="${WIRE[3]}"/><path d="${WIRE[4]}"/></g>${lit ? `<g transform="${place}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${wire}" stroke="#ff5a12" stroke-opacity=".2" stroke-width="15"/><path d="${wire}" stroke="#ff6a1c" stroke-opacity=".42" stroke-width="8.5"/><path d="${wire}" stroke="#ff9a45" stroke-width="4.6"/><path d="${wire}" stroke="#ffe9c4" stroke-width="2.1"/></g>` : ""}${dot ? `<circle cx="${R(c + tw * 0.36)}" cy="${R(dy + 60 * k)}" r="${R(5.5 * k)}" fill="#ff6a1c" opacity=".4"/><circle cx="${R(c + tw * 0.36)}" cy="${R(dy + 60 * k)}" r="${R(3 * k)}" fill="#ffd9a0"/>` : ""}<path d="${glass}" fill="url(#${u}G)" stroke="#ffe2c4" stroke-opacity=".34" stroke-width="1"/><path d="M${R(x + tw * 0.13)} ${R(y0 + r * 1.05)}V${R(y0 + th * 0.74)}" stroke="#fff" stroke-opacity=".5" stroke-width="${w ? 1.3 : 2}" stroke-linecap="round"/><rect x="${R(x - 1)}" y="${R(y0 + th - (w ? 5 : 7))}" width="${R(tw + 2)}" height="${w ? 7 : 9}" rx="2" fill="url(#${u}R)"/>`;
  }).join("");
  const defs = `<defs>${round(`${u}A`, 0.5, 0.5, 0.5, [0, "#ff7a2a", 0.42], [1, "#ff6a1c", 0])}${down(`${u}I`, "#2b150c", "#160b07")}${across(`${u}G`, [0, "#fff", 0.2], [0.2, "#fff", 0.02], [0.8, "#fff", 0.02], [1, "#fff", 0.15])}${across(`${u}R`, [0, "#5e3b20"], [0.3, "#e0a878"], [1, "#53331b"])}</defs>`;
  const px = low ? b.w * 0.4 - (w ? 18 : 24) : b.w - (w ? 22 : 28);
  // The small words give way to the name.
  const beside = Math.min(widthOf(small, subSize(b)), px * 0.5);
  const words = low ? html`<div class="pad r" style=${`right:auto;width:${R(b.w * 0.4)}px;padding-right:0`}><div class="col sp">${name(t, called, px)}${small === "" ? nothing : sub(t, small, px)}</div></div>`
    : html`<div class="bs" style=${`height:${base}px`}>${name(t, called, small === "" ? px : px - beside - 8, "flex:1;min-width:0")}${small === "" ? nothing : sub(t, small, beside + 1, "", "flex:none")}</div>`;
  return { cls: v === undefined ? "na" : "", body: html`${drawing(b, defs + body)}${words}` };
};

// ── a spirit level ───────────────────────────────────────────────────────

/** What is good for this number: what the person said, else what the Sensor tile
 * holds good for its kind and name. */
export function goodFor(t: LiveDraw): readonly [number, number] | undefined {
  const set = (key: string) => { const v = t.option(key); return typeof v === "number" ? v : undefined; };
  const low = set("low");
  const high = set("high");
  const e = t.entity;
  const said = e === undefined ? undefined : liveChoiceFor(liveOption(liveFace("sensor")!, "type")!, e);
  const type = said === "temp" && liveIsThing(e!) ? "other" : said ?? "other";
  const good = scaleOf(type, unitOf(e) === "°C", low, high).good;
  return good !== undefined && Number.isFinite(good[0]) && Number.isFinite(good[1]) && good[1] > good[0] ? good : undefined;
}

export const spiritlevel: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const v = t.sample ? 53 : valueOf(t.entity);
  const good = t.sample ? ([45, 60] as const) : goodFor(t);
  const called = t.sample ? sampleName(t, "Cellar") : t.name;
  const q = v === undefined || good === undefined ? undefined : (v - (good[0] + good[1]) / 2) / ((good[1] - good[0]) / 2);
  const low = b.h < (w ? 62 : 100);
  const bx = low ? b.w * 0.42 : 0;
  const bw = b.w - bx;
  const bh = low ? b.h : w ? b.h - 50 : b.h - 66;
  const vh = low ? Math.min(bh * 0.52, 34) : w ? 30 : 42;
  const vw = bw - (low ? 28 : w ? 20 : 30);
  const vx = bx + (bw - vw) / 2;
  const cx = bx + bw / 2;
  const ends = !w && !low && good !== undefined;
  const cy = ends ? bh * 0.42 : bh / 2;
  const rx = vw * (w ? 0.17 : 0.155);
  const ry = vh * 0.36;
  const gap = rx + (w ? 4 : 6);
  const most = vw / 2 - rx - (w ? 4 : 6);
  const off = clamp((q ?? 0) * gap * 0.62, -most, most);
  const said = v === undefined ? NO_NUMBER : q === undefined ? "Say what is good" : q < -1 ? "Too low" : q > 1 ? "Too high" : "Just right";
  const cls = q === undefined ? "" : Math.abs(q) > 1 ? "warn" : "fine";
  const u = artId("level");
  const pill = (grow: number, fall: number, rest: string) => `<rect x="${R(vx - grow)}" y="${R(cy - vh / 2 - grow + fall)}" width="${R(vw + 2 * grow)}" height="${R(vh + 2 * grow)}" rx="${R(vh / 2 + grow)}" ${rest}/>`;
  const markup = `<defs>${down(`${u}A`, "#eef0f3", "#c3c7ce", "#9ba0a9", "#d3d6dc")}${down(`${u}G`, "#8fb51d", "#d6f04a", "#e9fa86", "#b4d92c", "#7a9c12")}${round(`${u}B`, 0.5, 0.3, 0.75, [0, "#fbffe2", 0.95], [0.55, "#e8fb9a", 0.75], [1, "#8aa81c", 0.55])}<clipPath id="${u}C">${pill(0, 0, "")}</clipPath></defs><rect x="${R(bx)}" width="${R(bw)}" height="${R(bh)}" fill="url(#${u}A)"/>${Array.from({ length: Math.ceil(bh / 3) }, (_, i) => `<path d="M${R(bx)} ${i * 3 + 1}H${R(b.w)}" stroke="#fff" stroke-opacity="${i % 2 === 1 ? 0.16 : 0.07}" stroke-width="1"/>`).join("")}${low ? `<path d="M${R(bx)} 0V${R(b.h)}" stroke="#0009" stroke-width="1.5"/>` : `<path d="M0 ${R(bh)}H${R(b.w)}" stroke="#000" stroke-opacity=".55" stroke-width="2"/><path d="M0 1H${R(b.w)}" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>`}
${pill(4, 0, 'fill="#6c717b"')}${pill(4, 1.5, 'fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1"')}${pill(1.5, 0, 'fill="#1c2106"')}<g clip-path="url(#${u}C)"><rect x="${R(vx)}" y="${R(cy - vh / 2)}" width="${R(vw)}" height="${R(vh)}" fill="url(#${u}G)"/>${q === undefined ? "" : `<g transform="translate(${R(off)} 0)"><ellipse cx="${R(cx)}" cy="${R(cy - vh * 0.06 + 1.5)}" rx="${R(rx + 0.8)}" ry="${R(ry + 0.8)}" fill="#4d6208" opacity=".55"/><ellipse cx="${R(cx)}" cy="${R(cy - vh * 0.06)}" rx="${R(rx)}" ry="${R(ry)}" fill="url(#${u}B)"/><ellipse cx="${R(cx - rx * 0.28)}" cy="${R(cy - vh * 0.06 - ry * 0.48)}" rx="${R(rx * 0.42)}" ry="${R(ry * 0.2)}" fill="#fff"/></g>`}${[-1, 1].map((side) => `<path d="M${R(cx + side * gap)} ${R(cy - vh / 2)}v${R(vh)}" stroke="#141804" stroke-width="${w ? 2 : 2.5}"/>`).join("")}<rect x="${R(vx + vh * 0.3)}" y="${R(cy - vh / 2 + vh * 0.09)}" width="${R(vw - vh * 0.6)}" height="${R(vh * 0.11)}" rx="${R(vh * 0.055)}" fill="#fff" opacity=".6"/></g>`;
  const unit = t.sample ? "%" : unitOf(t.entity);
  const number = v === undefined ? "" : digits(v, Math.abs(v) >= 100 ? 0 : 1);
  const short = /^°[CF]$/.test(unit) ? "°" : unit;
  const large = !w;
  const size = large ? 25 : 13;
  // A long number or unit goes smaller, never the name away.
  const room = low ? bx : b.w;
  const wide = number === "" ? 0 : widthOf(number, size) + widthOf(short, size * (large ? 0.58 : 1)) + (short === "" ? 0 : 3);
  const fit = Math.min(1, (room * 0.52) / Math.max(1, wide));
  const value = number === "" ? nothing : html`<div class=${large ? "val" : "nm"} style=${`flex:none${fit < 1 ? `;font-size:${(size * fit).toFixed(1)}px` : ""}`}>${large ? valueWords(number, unit) : `${number}${short.length > 1 ? " " : ""}${short}`}</div>`;
  const px = room - (w ? (low ? 18 : 20) : 28);
  const left = px - (number === "" ? 0 : wide * fit + (w ? 4 : 6));
  // On a watch a long name has a line for itself, and the number the one below,
  // with the words where they fit and always in their color.
  const alone = w && widthOf(shortName(called, left, 13), 9.5) > left;
  const beside = alone && widthOf(said, 9.5) <= left;
  const small = alone
    ? html`${name(t, called, px)}<div class="row" style="gap:4px">${beside || number === "" ? sub(t, said, left, cls, "flex:1") : nothing}<div class=${`nm${beside ? "" : ` ${cls}`}`} style="flex:none">${number}${short}</div></div>`
    : html`<div class="row" style="gap:4px">${name(t, called, left, "flex:1;min-width:0")}${value}</div>${sub(t, said, px, cls)}`;
  // Words that would lose their end beside a wide number go under both.
  const under = !w && widthOf(said, subSize(b) * 0.8) > left;
  const stacked = html`<div class="col sp"><div class="row" style="gap:6px;align-items:baseline">${name(t, called, left, "flex:1;min-width:0")}${value}</div>${sub(t, said, px, cls)}</div>`;
  const words = low ? html`<div class="pad r" style=${`right:auto;width:${R(bx)}px;padding:0 ${w ? 9 : 14}px;gap:${w ? 4 : 6}px`}>${w ? html`<div class="col sp">${small}</div>` : under ? stacked : html`<div class="col sp">${name(t, called, left)}${sub(t, said, left, cls)}</div>${value}`}</div>`
    : w ? html`<div class="pad"><div class="end">${small}</div></div>`
      : html`<div class="pad"><div class="end row" style="align-items:flex-end;gap:6px">${under ? stacked : html`<div class="col sp">${name(t, called, left)}${sub(t, said, left, cls)}</div>${value}`}</div></div>`;
  return { cls: v === undefined ? "na" : "", body: html`${drawing(b, markup)}${ends ? html`<i class="lo" style=${`top:${R(bh - 24)}px`}>Low</i><i class="hi" style=${`top:${R(bh - 24)}px`}>High</i>` : nothing}${words}` };
};

// ── a jar of marbles ─────────────────────────────────────────────────────

const MARBLES = [["#7fe3d4", "#168a7d"], ["#ffd98a", "#d98a1d"], ["#9fc4ff", "#2f63d6"], ["#ff9f8f", "#cf3a2f"], ["#e8ecf5", "#8d97ad"]] as const;

interface Jar { name: string; n: number | undefined; of: number; gone: boolean }
export function jarOf(t: LiveDraw): Jar {
  const given = t.option("of");
  const e = t.entity;
  const max = numberOf(e, tileKind(e?.entity_id ?? "") === "counter" ? "maximum" : "max");
  const of = Math.round(typeof given === "number" ? given : max !== undefined && max >= 2 && (tileKind(e?.entity_id ?? "") === "counter" || max <= 200) ? max : 20);
  if (t.sample) return { name: countName(t, "Mia\u2019s Chores"), n: 14, of: typeof given === "number" ? Math.max(of, 14) : 20, gone: false };
  if (e !== undefined) return { name: t.name, n: valueOf(e), of, gone: isGone(e) };
  const called = countName(t, "");
  return { name: called, n: t.answers.mark(countKey(t, t.option("every")))?.n, of, gone: false };
}

export const marblejar: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = jarOf(t);
  const n = Math.max(0, s.n ?? 0);
  const full = s.n !== undefined && n >= s.of;
  // Over thirty one marble stands for several.
  const each = Math.max(1, Math.ceil(s.of / 30));
  const places = Math.ceil(s.of / each);
  const marbles = full ? places : Math.min(places - 1, Math.max(n > 0 ? 1 : 0, Math.floor(n / each)));
  const foot = w ? 28 : 52;
  const jh = b.h - foot - (w ? 12 : 20);
  const jw = Math.min(b.w - (w ? 26 : 44), jh * 1.06);
  const cx = b.w / 2;
  const x0 = cx - jw / 2;
  const y0 = w ? 12 : 20;
  const inner = jw - 10;
  const r = Math.min(inner / 10.1, (jh - 16) / (2 * (1 + (Math.ceil(places / 4.5) - 1) * 0.88)));
  const px = (inner - 2 * r) / 4;
  const yb = y0 + jh - 6 - r;
  const u = artId("jar");
  let marble = "";
  // Rows of five and four, each from the middle outward.
  for (let i = 0; i < marbles; i++) {
    const q = Math.floor(i / 9);
    const z = i % 9;
    const upper = z > 4;
    const row = q * 2 + (upper ? 1 : 0);
    const k = (upper ? [1, 2, 0, 3][z - 5] : [2, 1, 3, 0, 4][z])!;
    const x = x0 + 5 + r + (upper ? px / 2 : 0) + k * px + Math.sin(i * 7.3) * 0.7;
    const y = yb - row * r * 1.74 + Math.cos(i * 5.1) * 0.8;
    const c = ([0, 1, 2, 3, 4, 4, 3, 2, 0][z]! + q * 2) % 5;
    marble += `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r * 0.985)}" fill="url(#${u}${c})"/><path d="M${R(x - r * 0.55)} ${R(y + r * 0.25)}Q${R(x)} ${R(y - r * 0.5)} ${R(x + r * 0.6)} ${R(y + r * 0.1)}" stroke="#fff" stroke-opacity=".38" stroke-width="${R(r * 0.2)}" fill="none" stroke-linecap="round"/><ellipse cx="${R(x - r * 0.32)}" cy="${R(y - r * 0.42)}" rx="${R(r * 0.26)}" ry="${R(r * 0.17)}" fill="#fff" opacity=".85"/>`;
  }
  const neck = jw * 0.4;
  const glass = `M${R(cx - neck)} ${y0}V${R(y0 + jh * 0.07)}Q${R(x0)} ${R(y0 + jh * 0.13)} ${R(x0)} ${R(y0 + jh * 0.3)}V${R(y0 + jh - 14)}Q${R(x0)} ${R(y0 + jh)} ${R(x0 + 14)} ${R(y0 + jh)}H${R(x0 + jw - 14)}Q${R(x0 + jw)} ${R(y0 + jh)} ${R(x0 + jw)} ${R(y0 + jh - 14)}V${R(y0 + jh * 0.3)}Q${R(x0 + jw)} ${R(y0 + jh * 0.13)} ${R(cx + neck)} ${R(y0 + jh * 0.07)}V${y0}`;
  const lid = w ? 7 : 10;
  const markup = `<defs>${MARBLES.map(([light, deep], i) => round(`${u}${i}`, 0.36, 0.3, 0.8, [0, light], [0.55, deep], [1, deep])).join("")}${across(`${u}G`, [0, "#fff", 0.34], [0.12, "#fff", 0.07], [0.86, "#fff", 0.04], [1, "#fff", 0.26])}${down(`${u}L`, "#f0f2f6", "#a3a8b4", "#6e7380")}</defs><ellipse cx="${R(cx)}" cy="${R(y0 + jh + 1)}" rx="${R(jw * 0.54)}" ry="5" fill="#000" opacity=".4"/><path d="${glass}z" fill="#0c1018" opacity=".35"/>${marble}<path d="${glass}z" fill="url(#${u}G)" stroke="#ffffff75" stroke-width="1.3"/><path d="M${R(x0 + 7)} ${R(y0 + jh * 0.34)}V${R(y0 + jh * 0.78)}" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><rect x="${R(cx - neck - 3)}" y="${y0 - 2}" width="${R(neck * 2 + 6)}" height="4.5" rx="2.2" fill="#ffffff90"/>${full ? `<rect x="${R(cx - neck - 4)}" y="${y0 - lid + 2}" width="${R(neck * 2 + 8)}" height="${lid}" rx="3" fill="url(#${u}L)"/>` : ""}`;
  const number = s.n === undefined ? "" : digits(s.n);
  const size = w ? 13 : 25;
  const all = b.w - (w ? 20 : 28);
  const left = all - (number === "" ? 0 : widthOf(number, size) + (w ? 4 : 6));
  // The tile's own count is kept by the integration: a still that was not told
  // says the goal and never a number of its own.
  const said = s.gone ? (t.entity?.state === "unknown" ? "Unknown" : NO_ANSWER) : s.n === undefined ? `Goal ${s.of}` : full ? "Full, well done" : `${digits(s.of - n)} to go`;
  const value = number === "" ? nothing : html`<div class=${w ? "nm" : "val"} style="flex:none">${number}</div>`;
  return {
    cls: s.gone ? "na" : full ? "full" : "",
    body: html`${drawing(b, markup)}<div class="pad"><div class="end row" style=${`align-items:flex-end;gap:${w ? 4 : 6}px`}>${w ? name(t, s.name, left, "flex:1;min-width:0") : html`<div class="col sp">${name(t, s.name, left)}${sub(t, said, left)}</div>`}${value}</div></div>`,
  };
};

// ── a hundred dots ───────────────────────────────────────────────────────

/** How many of the hundred are lit: over nothing at least one, under all of it
 * at most 99. */
export const dotsOf = (share: number): number => (share <= 0 ? 0 : share >= 1 ? 100 : clamp(Math.round(share * 100), 1, 99));

export const hundreddots: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const a = t.sample ? { gone: false, v: 63, min: 0, max: 100, step: 1, unit: "%" } : amountOf(t.entity);
  const called = t.sample ? sampleName(t, "Rain Barrel") : t.name;
  const lit = a.gone ? 0 : dotsOf((a.v - a.min) / (a.max - a.min));
  const wide = b.w > b.h * 1.6;
  const p = w ? 10 : 14;
  // Beside its name the number has no room on a narrow tile.
  const narrow = !w && !wide && b.w < 140;
  const nx = wide ? 20 : 10;
  const ny = 100 / nx;
  const under = wide ? 0 : w ? 20 : narrow ? 50 : 32;
  const width = wide ? b.w * 0.6 : b.w - 2 * p;
  const px = width / nx;
  const py = wide ? Math.min((b.h - 2 * p) / ny, px * 1.25) : (b.h - 2 * p - under) / ny;
  const r = Math.min(px, py) * 0.34;
  const x0 = wide ? b.w - p - width : p;
  const y0 = wide ? (b.h - py * ny) / 2 : p;
  const color = t.color ?? t.face.color;
  let dots = "";
  for (let i = 0; i < 100; i++) {
    const col = wide ? Math.floor(i / ny) : i % 10;
    const row = wide ? i % ny : Math.floor(i / 10);
    const on = i < lit;
    dots += `<circle cx="${R(x0 + (col + 0.5) * px)}" cy="${R(y0 + (ny - row - 0.5) * py)}" r="${R(on ? r * 1.12 : r)}" fill="${on ? color : "#ffffff24"}"/>`;
  }
  const number = a.gone ? "" : digits(a.v, a.unit === "%" ? 0 : stepDigits(a.step));
  const unit = /^°[CF]$/.test(a.unit) ? "°" : a.unit;
  const size = w ? 13 : 25;
  const none = w ? "None" : NO_NUMBER;
  const all = wide ? b.w - width - 2 * p - 8 : b.w - 2 * p;
  const taken = Math.min(all * 0.6, a.gone ? widthOf(none, subSize(b)) : widthOf(number, size) + widthOf(unit, size * (w ? 1 : 0.58)) + 2);
  const left = all - taken - 4;
  const value = a.gone ? sub(t, none, wide || narrow ? all : taken + 1, "", "flex:none") : w && !wide ? html`<div class="nm" style="flex:none">${number}${unit}</div>` : html`<div class="val" style="flex:none">${valueWords(number, a.unit)}</div>`;
  const words = wide ? html`<div class="pad" style="justify-content:center">${value}${name(t, called, all, "margin-top:3px")}</div>`
    : narrow ? html`<div class="pad"><div class="end">${value}${name(t, called, all, "margin-top:1px")}</div></div>`
      : html`<div class="pad"><div class="end row" style="align-items:baseline;gap:4px">${name(t, called, left, "flex:1;min-width:0")}${value}</div></div>`;
  return { cls: a.gone ? "na" : "", vars: `--c:${color}`, body: html`${drawing(b, dots)}${words}` };
};

// ── a ruler ──────────────────────────────────────────────────────────────

/** From one long line to the next, and from one number to the next: 1, 2, 5 or
 * 10 times a power of ten, the numbers as far apart as they need. */
export function rulerSteps(perUnit: number, apart: number): { line: number; number: number } {
  for (let power = -3; power < 9; power++) for (const one of [1, 2, 5]) {
    const step = one * 10 ** power;
    if (step * perUnit < apart / 2) continue;
    const number = step * perUnit >= apart ? step : step * 2;
    return { line: step, number };
  }
  return { line: 1 / perUnit, number: 1 / perUnit };
}

export const woodruler: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const a = t.sample ? { gone: false, v: 42, min: 28, max: 50, step: 1, unit: "in" } : amountOf(t.entity);
  const called = t.sample ? sampleName(t, "Desk") : t.name;
  const v = clamp(a.v, a.min, a.max);
  const p = w ? 21 : 28;
  const unit = (b.w - 2 * p) / (a.max - a.min);
  const at = (one: number) => p + (one - a.min) * unit;
  // A low tile has the rule a little higher and slimmer, so it stays whole.
  const small = b.h < (w ? 74 : 94);
  const ry = small ? (w ? 30 : 38) : w ? 34 : 46;
  const rh = Math.min(w ? 36 : 44, b.h - ry - (w ? 7 : 8));
  const far = Math.max(...[a.min, a.max].map((one) => widthOf(digits(one), w ? 11.5 : 13.5)));
  const steps = rulerSteps(unit, Math.max(24, far + 6));
  const between = w ? 2 : 4;
  const decimals = steps.number < 1 ? 3 : 0;
  let lines = "";
  const marks: { x: number; words: string }[] = [];
  for (let i = Math.ceil((a.min * between) / steps.line - 1e-6); i <= (a.max * between) / steps.line + 1e-6; i++) {
    const one = (i * steps.line) / between;
    const big = i % between === 0;
    const mid = i % between === between / 2;
    if (w && !big && !mid) continue;
    lines += `<path d="M${R(at(one))} ${ry}v${R(rh * (big ? 0.34 : mid ? 0.23 : 0.14))}" stroke="#2a1a05" stroke-width="${big ? 1.5 : 0.9}" opacity="${big ? 1 : 0.75}"/>`;
    const whole = one / steps.number;
    if (!big || Math.abs(whole - Math.round(whole)) > 1e-6) continue;
    const words = digits(one, decimals);
    const half = widthOf(words, w ? 11.5 : 13.5) / 2;
    // The glass would cut a number beside its own.
    if ((a.gone || Math.abs(at(one) - at(v)) > (w ? 17 : 21) + half) && at(one) - half > 1 && at(one) + half < b.w - 1) marks.push({ x: at(one), words });
  }
  const said = digits(v, stepDigits(a.step));
  const glass = w ? 34 : 42;
  const places = b.h - ry - rh > (w ? 16 : 22) ? marksOf(t, "marks").slice(0, 4) : [];
  const names = t.sample && places.length === 0 && b.h - ry - rh > (w ? 16 : 22) ? [{ name: "Sit", value: 30 }, { name: "Stand", value: 42 }] : places;
  const lit = a.gone ? undefined : names.find((one) => Math.abs(one.value - v) <= a.step / 2);
  let end = -Infinity;
  const under = [...names].sort((one, other) => one.value - other.value).flatMap((one) => {
    if (one.value < a.min || one.value > a.max) return [];
    const half = widthOf(one.name, subSize(b)) / 2;
    const x = clamp(at(one.value), half + 8, b.w - half - 8);
    // Two that would touch: the first stays.
    if (x - half < end + 6) return [];
    end = x + half;
    return [{ ...one, x }];
  });
  const short = /^°[CF]$/.test(a.unit) ? "°" : a.unit;
  const size = w ? 20 : 25;
  const taken = a.gone ? widthOf(NO_NUMBER, subSize(b)) : widthOf(said, size) + widthOf(short, size * 0.58) + 4;
  const px = b.w - (w ? 20 : 28);
  return {
    cls: a.gone ? "na" : "",
    body: html`<div class="pad" style=${`padding-top:${small ? (w ? 5 : 9) : w ? 8 : 12}px`}><div class="row">${name(t, called, px - taken - 8, "flex:1;min-width:0")}${a.gone ? html`<div class="sub" style="flex:none">${NO_NUMBER}</div>` : html`<div class="val" style="flex:none">${valueWords(said, a.unit)}</div>`}</div></div>
      <div class="rl gl" style=${`top:${ry}px;height:${R(rh)}px`}></div>${drawing(b, lines)}${marks.map((one) => html`<i class="no" style=${`left:${R(one.x)}px;top:${R(ry + rh * 0.68)}px`}>${one.words}</i>`)}
      ${a.gone ? nothing : html`<div class="cu" style=${`left:${R(at(v) - glass / 2)}px;width:${glass}px;top:${ry - 3}px;height:${R(rh + 6)}px`}><i></i><b style=${`font-size:${R(Math.min(w ? 14 : 17, (glass - 6) / widthOf(said, 1)))}px`}>${said}</b></div>`}
      ${under.map((one) => html`<div class=${`mk sub${one === lit || one.value === lit?.value ? " o" : ""}`} style=${`left:${R(one.x)}px;top:${R(ry + rh - (w ? 9 : 10))}px`}>${one.name}</div>`)}`,
  };
};

export const NUMBERS_STYLES = `
.k-glowtubes{background:radial-gradient(80% 70% at 50% 46%,#5a2a10,#2a150b 60%,#170d08)!important}.k-glowtubes.na{background:linear-gradient(#2a2623,#151312)!important}.k-glowtubes .bs{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#3a3c42,#212327 30%,#17181b);box-shadow:inset 0 1px 0 #ffffff47,0 -2px 8px #0008;display:flex;align-items:center;gap:8px;padding:0 14px}.wx .k-glowtubes .bs{padding:0 11px}
.k-spiritlevel{background:linear-gradient(155deg,#33363c,#1f2125)!important}.k-spiritlevel .warn{color:#ffc15e}.k-spiritlevel .fine{color:#c8ea6b}.k-spiritlevel .lo,.k-spiritlevel .hi{position:absolute;font-style:normal;font-size:12.5px;line-height:16px;font-weight:600;color:#24272d}.k-spiritlevel .lo{left:16px}.k-spiritlevel .hi{right:16px}
.k-woodruler .rl{position:absolute;left:0;right:0;background:repeating-linear-gradient(1deg,#8a5a1a14 0 2px,transparent 2px 7px),linear-gradient(#f4d78f,#e2b75e 55%,#c8963f);box-shadow:0 5px 12px #0009,inset 0 1px 0 #fff4cf,inset 0 -2px 0 #8c6121}
.k-woodruler .no{position:absolute;transform:translate(-50%,-50%);font-style:normal;font-size:13.5px;line-height:1;font-weight:700;color:#2a1a05;white-space:nowrap}.wx .k-woodruler .no{font-size:11.5px}
.k-woodruler .cu{position:absolute;border-radius:9px;background:linear-gradient(100deg,#fff9,#fff0 34%,#fff0 70%,#fff6),#f2d089;box-shadow:0 5px 14px #0009,inset 0 0 0 1.5px #ffffffc8}.k-woodruler .cu:before,.k-woodruler .cu:after{content:"";position:absolute;left:-2px;right:-2px;height:8px;border-radius:4px;background:linear-gradient(#f4f5f8,#9da1ab);box-shadow:0 1px 2px #0008}.k-woodruler .cu:before{top:-4px}.k-woodruler .cu:after{bottom:-4px}.k-woodruler .cu i{position:absolute;left:50%;top:3px;height:32%;width:2px;margin-left:-1px;background:#e0261c}.k-woodruler .cu b{position:absolute;left:0;right:0;bottom:7px;text-align:center;font-size:17px;line-height:1.1;font-weight:700;letter-spacing:-.04em;color:#1f1303}
.k-woodruler .mk{position:absolute;transform:translateX(-50%);text-align:center;padding-top:21px;overflow:visible}.wx .k-woodruler .mk{padding-top:16px}.k-woodruler .mk.o{color:#fff}.k-woodruler .mk:before{content:"";position:absolute;left:50%;top:15px;margin-left:-4px;border:4px solid transparent;border-top:0;border-bottom:5px solid #ffffff70}.wx .k-woodruler .mk:before{top:12px;border-width:0 3px 4px;margin-left:-3px}.k-woodruler .mk.o:before{border-bottom-color:#e2b75e}`;
