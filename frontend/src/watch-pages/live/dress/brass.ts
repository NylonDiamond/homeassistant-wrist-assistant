// The style "brass": a ship's instruments. Walnut, turned brass, enamel dials
// and blued steel hands. The mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesa.js; where things stand on a tile
// is in paper.ts.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import {
  type Craft, type Drawn, F, aims, arc, art, barsOf, cardEdge, craftCss, craftTile, curve, lowTile, glyph, heatOf, isFull, isMove, keysFor, lastBar, lastOf, levelOf, lineHigh, marksOf, pick, put, quietPage, runsOf, said, spot, stack, tick, turn,
} from "./craft.js";
import { basicGround, fitWords, plainColor, sizeOf, words } from "./parts.js";
import type { LivePlain, LiveTone } from "./plain.js";

const TURNED = "conic-gradient(from 25deg,#fff3c9,#a9782f,#f2d58d,#8a6022,#fdeebd,#b07f35,#efcf84,#8f6526,#fff3c9)";
const ENAMEL = "radial-gradient(circle at 38% 24%,#fffdf6,#f5efdf 55%,#dcd2ba)";
const NIGHT = "radial-gradient(circle at 38% 24%,#3a3d44,#17181c 60%,#0c0d10)";
const LAMP = "#ffd27a";

/** The light a thing gives while it is on. */
const lit = (d: LiveDressDraw, plain: LivePlain): string | undefined => (plain.tone === "rest" || plain.isGone ? undefined : plain.light === undefined && plain.tone === "on" ? LAMP : plainColor(plain, d));
const cardTone = (d: LiveDressDraw, tone: LiveTone): string => d.color(tone === "bad" || tone === "open" || tone === "warm" ? "card.warm" : tone === "cool" ? "card.cool" : tone === "rest" ? "card.soft" : "card.ink");

/** A knob of turned brass, its top smooth, or lit from inside. */
const knob = (side: number, inside: Drawn, light?: string): TemplateResult =>
  html`<i class="g turn" style=${`border-radius:50%;${light === undefined ? "" : `--lit:radial-gradient(circle at 42% 32%,color-mix(in srgb,${light} 35%,#fff),${light});box-shadow:0 3px 6px #000a,0 0 0 1px #4a2d0c,0 0 ${F(side * 0.4)}px ${light}90`}`}></i><span class="ki cut">${inside}</span>`;
/** Figures on enamel in a brass frame. */
const pane = (d: LiveDressDraw, text: string, size: number, room: number, color = "var(--card)"): { body: TemplateResult; w: number; h: number } => {
  const fit = fitWords(d, text, room - size * 0.7 - 5, size, "value", 0.45);
  const high = lineHigh(d, "value", fit.size) + size * 0.24;
  return { body: html`<div class="win" style=${`padding:0 ${F(size * 0.36)}px;height:${F(high)}px;--card:#221a10`}>${words(d, "value", fit.words, room, { size: fit.size, color, least: 0.4 })}</div>`, w: room, h: high };
};
const bezel = (r: number, face: string): TemplateResult => html`<div class="d bz" style=${`left:${F(-r - 7 * k(r))}px;top:${F(-r - 7 * k(r))}px;width:${F(2 * r + 14 * k(r))}px;height:${F(2 * r + 14 * k(r))}px`}>
  <i style=${`inset:${F(4 * k(r))}px;background:linear-gradient(140deg,#6d4814,#f8e3a6)`}></i><i style=${`inset:${F(7 * k(r))}px;background:${face}`}></i></div>`;
/** The frame is thinner round a small face. */
const k = (r: number): number => clamp(r / 40, 0.42, 1);
function hand(degrees: number, long: number, color: string, thick: number, back = 0.22): SVGTemplateResult {
  const path = `M${F(-thick * 0.5)} ${F(long * back)}L${F(-thick * 0.8)} 0L-.5 ${F(-long)}h1L${F(thick * 0.8)} 0L${F(thick * 0.5)} ${F(long * back)}z`;
  return svg`<g transform=${`rotate(${F(degrees)})`}><path d=${path} fill="#0006" transform="translate(1.2 2)" /><path d=${path} fill=${color} /></g>`;
}
const pin = (r: number): SVGTemplateResult => svg`<circle r=${F(clamp(r * 0.088, 2, 5.5))} fill="#d9ae58" stroke="#5a3a0f" />`;
const figure = (d: LiveDressDraw, r: number, degrees: number, text: string, size: number, color: string): SVGTemplateResult => {
  const [x, y] = spot(0, 0, r, degrees);
  return svg`<text x=${F(x)} y=${F(y + size * 0.34)} text-anchor="middle" font-size=${F(size)} fill=${color} style="font-family:var(--f-small);text-shadow:none">${text}</text>`;
};

/** The numbers of a scale by its two ends: three or four round ones. */
function numbersOf(ends: readonly [string, string] | undefined): { at: number; text: string }[] {
  const [low, high] = (ends ?? ["", ""]).map((one) => Number.parseFloat(one)) as [number, number];
  if (!(high > low)) return [];
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((one) => (high - low) / one <= 4.5);
  if (step === undefined) return [];
  const all: { at: number; text: string }[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) all.push({ at: (v - low) / (high - low), text: String(v) });
  return all;
}

/** Cream paper in a brass frame. */
const sheet = (d: LiveDressDraw): TemplateResult => {
  return html`<div class="d log" style=${`inset:${F(cardEdge(BRASS, d))}px`}></div>`;
};

const BRASS: Craft = {
  pad: [12, 7],
  knobSide: [40, 32],
  row: "small",
  mark: (d, plain, side) => knob(side, d.symbol(plain.icon, side * 0.38), lit(d, plain)),
  knob: (d, plain, side) => knob(side, d.symbol(plain.icon, side * 0.4)),
  seat: () => html`<i class="g hole"></i>`,
  key(d, button, side) {
    if (isMove(button) && !isFull(button)) return html`<span class="ki">${glyph(d, button, side, 0.5)}</span>`;
    return knob(side, glyph(d, button, side, 0.36), button.isOn === true ? LAMP : undefined);
  },
  bar: (d, share, room) => html`<div class="d slot" style=${`left:0;top:1.5px;width:${F(room)}px;height:7px`}><i style=${`width:${F(clamp(share, 0, 1) * (room - 3))}px;background:linear-gradient(${d.colors("fill").join(",")})`}></i></div>`,
  cover: (_, inside, side) => html`<i class="g" style=${`background:${TURNED};border-radius:5px;box-shadow:0 2px 5px #0009`}></i><span class="im" style=${`inset:${side > 40 ? 4 : 3}px;border-radius:2px;background:linear-gradient(135deg,#3a3d44,#17181c 60%,#0c0d10);color:#f2d798;box-shadow:0 0 0 1px #4a2d0c`}>${inside}</span>`,
  over: { dial: [9, 7], clock: [7, 5] },
  // The value stands in a window of the dial itself.
  inside: (_, round, r) => (round === "dial" && r >= 44 ? { size: 0, room: 0, drawn: true } : undefined),
  dial(d, plain, kind, r) {
    const R = r - 4 * k(r);
    const numbers = r >= 40 ? numbersOf(kind.ends) : [];
    const marks = numbers.length === 0 ? [0, 1, 2, 3, 4, 5, 6] : [];
    const steps = r > 24 ? 30 : 12;
    let fine = "", strong = "";
    for (let i = 0; i <= steps; i++) fine += tick(0, 0, R, R - R * 0.085, turn(i / steps));
    for (const i of marks) strong += tick(0, 0, R, R - R * 0.155, turn(i / 6));
    for (const one of numbers) strong += tick(0, 0, R, R - R * 0.155, turn(one.at));
    const heat = heatOf(plain, kind);
    const size = clamp(r * 0.21, 10, 17);
    const s = said(plain);
    const window = r < 44 ? undefined : pane(d, s.value, clamp(r * 0.36, 15, 30), r * 0.98);
    const ball = clamp(r * 0.33, 8, 24);
    return html`${bezel(r, ENAMEL)}${art(1, 1, svg`<g fill="none" stroke="#221a10"><path d=${fine} stroke-width=".8" /><path d=${strong} stroke-width="1.5" />
        ${heat === undefined ? nothing : svg`<path d=${arc(0, 0, R - 2.5 * k(r), heat[0], heat[1])} stroke=${plain.tone === "cool" ? "#2f68bd" : "#c23a1e"} stroke-width=${F(5 * k(r))} />`}</g>
        ${numbers.map((one) => figure(d, R - R * 0.34, turn(one.at), one.text, size, "#221a10"))}
        ${plain.isGone || kind.now === undefined ? nothing : hand(turn(kind.now), R - 4 * k(r), "#1f3a86", clamp(r * 0.053, 1.3, 4))}${pin(r)}`)}
      ${window === undefined ? nothing : put(-window.w / 2, r * 0.38, window.w, window.h, window.body, "display:flex;justify-content:center")}
      ${aims(plain, kind).map((one) => { const [x, y] = spot(0, 0, r + 2.5 * k(r), turn(one)); return put(x - ball / 2, y - ball / 2, ball, ball, html`<i class="g turn" style="border-radius:50%"></i>`); })}`;
  },
  clock(d, plain, kind, r) {
    const R = r - 4 * k(r);
    let fine = "", strong = "";
    for (let i = 0; i < 60; i++) if (i % 5 === 0) strong += tick(0, 0, R, R - R * 0.15, i * 6); else if (r > 24) fine += tick(0, 0, R, R - R * 0.075, i * 6);
    // On a face of an hour the hand says the minutes, else how much is left.
    const [, minutes, seconds] = /^(\d+):(\d\d)$/.exec(plain.value) ?? [];
    const left = minutes === undefined || Number(minutes) >= 60 ? undefined : Number(minutes) + Number(seconds) / 60;
    const has = !plain.isGone && (left !== undefined || kind.left !== undefined);
    const isHour = left !== undefined;
    const small = clamp(r * 0.23, 5, 26);
    const numbers = r >= 40 && isHour ? [0, 2, 4, 8, 10] : [];
    const size = clamp(r * 0.21, 10, 17);
    return html`${bezel(r, NIGHT)}${art(1, 1, svg`<g fill="none" stroke="#f4ecd8"><path d=${fine} stroke-width=".8" /><path d=${strong} stroke-width="1.5" />
        ${r < 24 ? nothing : svg`<circle cy=${F(r * 0.45)} r=${F(small)} fill="#0a0b0d" stroke-opacity=".55" stroke-width=".8" /><path d=${[0, 1, 2, 3, 4, 5].map((i) => tick(0, r * 0.45, small, small * 0.73, i * 60)).join("")} stroke-width=".9" />`}</g>
        ${numbers.map((i) => figure(d, R - R * 0.31, i * 30, String(i === 0 ? 60 : i * 5), size, "#f4ecd8"))}
        ${r < 24 || !has || !isHour ? nothing : svg`<g transform=${`translate(0 ${F(r * 0.45)})`}>${hand(Number(seconds) * 6, small * 0.82, "#e9694c", 1)}</g>`}
        ${has ? hand(isHour ? left * 6 : (kind.left ?? 0) * 360, R - R * 0.17, "#f2d798", clamp(r * 0.056, 1.4, 4)) : nothing}${pin(r)}`)}`;
  },
  card: {
    vars: "--ink:#221a10;--soft:#5a4d38;--dx-shadow:none;color:#221a10;text-shadow:none",
    edge: [11, 7],
    draw: sheet,
    tone: cardTone,
  },
  chart(d, plain, kind, { top, small }) {
    const { w, h } = d.box;
    const edge = small ? 0 : cardEdge(BRASS, d);
    const room = small ? Math.min(pick(d, 92, 52), w * 0.27) : w - edge * 2;
    const high = small ? h - pick(d, 14, 10) : h - edge * 2;
    const y0 = small ? (h - high) / 2 : edge;
    const hasMarks = !small && kind.marks.length > 0 && h >= pick(d, 130, 125) && w >= pick(d, 150, 96);
    let grid = "";
    const n = Math.max(3, Math.round(room / pick(d, 17, 13)));
    const rows = Math.max(2, Math.round(high / pick(d, 15.5, 13)));
    for (let i = 1; i < n; i++) grid += `M${F(edge + (room * i) / n)} ${F(y0)}q${pick(d, 7, 4)} ${F(high / 2)} 0 ${F(high)}`;
    for (let i = 1; i < rows; i++) grid += `M${F(edge)} ${F(y0 + (high * i) / rows)}h${F(room)}`;
    const base = y0 + high - (hasMarks ? pick(d, 24, 18) : small ? 5 : pick(d, 9, 6));
    const at = { x: edge + pick(d, 9, 5), y: small ? y0 + 6 : top + 3, w: room - (small ? pick(d, 16, 10) : pick(d, 26, 16)), h: 0 };
    at.h = Math.max(4, base - at.y);
    const color = plain.tone === "bad" || plain.tone === "open" ? d.color("card.warm") : "#5b2a86";
    const back = small ? html`<div class="d log" style=${`left:0;top:${F(y0)}px;width:${F(room)}px;height:${F(high)}px`}></div>` : nothing;
    const lines = svg`<path d=${grid} fill="none" stroke="#3f8a72" stroke-opacity=".34" stroke-width=".7" />`;
    const marks = hasMarks ? marksOf(d, kind.marks, { x: edge + pick(d, 9, 5), y: y0 + high - pick(d, 22, 17), w: at.w - (kind.isBars === true ? 0 : pick(d, 9, 5)), h: pick(d, 20, 16) }, "#4b4433") : nothing;
    if (kind.isBars === true) {
      const last = lastBar(kind.values);
      const bars = { ...at, w: room - pick(d, 18, 10) };
      return html`${back}${art(w, h, svg`${lines}<path d=${barsOf(kind.values, bars, (i) => i !== last, 0.5)} fill="#5b2a86" fill-opacity=".62" /><path d=${barsOf(kind.values, bars, (i) => i === last, 0.5)} fill=${color === "#5b2a86" ? "#b23317" : color} />`)}${marks}`;
    }
    const runs = runsOf(kind.values, at);
    const end = lastOf(runs);
    const pen = pick(d, 1.8, 1.2);
    const nib = end === undefined ? "" : `M${F(end[0] - pen)} ${F(y0 + high)}V${F(end[1] + pick(d, 14, 9))}L${F(end[0])} ${F(end[1])}L${F(end[0] + pen)} ${F(end[1] + pick(d, 14, 9))}V${F(y0 + high)}z`;
    return html`${back}${art(w, h, svg`${lines}${runs.map((run) => svg`<path d=${curve(run)} fill="none" stroke=${color} stroke-width=${pick(d, 2, 1.6)} stroke-linejoin="round" stroke-linecap="round" />`)}
      ${end === undefined ? nothing : svg`<path d=${nib} fill="#0005" transform="translate(1.6 1.2)" /><path d=${nib} fill="#d3a24c" stroke="#59390e" stroke-width=".7" /><circle cx=${F(end[0])} cy=${F(end[1])} r=${pick(d, 3.2, 2.4)} fill=${color} />`}`)}${marks}`;
  },
};

/** A slider on a brass plate, its slot lit up to the knob, and the value in a
 * window. */
function brassLevel(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const s = said(plain);
  const top = pick(d, 13, 7);
  const edge = Math.min(pick(d, 12, 7), w * 0.09);
  const plateWide = Math.min(pick(d, h > 170 ? 50 : 42, h > 105 ? 30 : 24), w * 0.38);
  const plateHigh = h - top * 2;
  const x = w - plateWide - Math.min(pick(d, 11, 6), edge);
  const share = levelOf(plain);
  const turned = plateWide * 0.6;
  const slot = plateWide * 0.27;
  const run = plateHigh - turned - pick(d, 12, 6);
  const y0 = top + (plateHigh - run) / 2;
  const slotX = x + plateWide * 0.57;
  const steps = run > 70 ? 20 : 10;
  let scale = "";
  for (let i = 0; i <= steps; i++) scale += `M${F(slotX - plateWide * 0.09)} ${F(y0 + (run * i) / steps)}h${F(-plateWide * (i % 10 === 0 ? 0.26 : i % 5 === 0 ? 0.19 : 0.12))}`;
  const light = lit(d, plain) ?? LAMP;
  const room = x - edge - pick(d, 8, 4);
  const size = Math.min(pick(d, 21, 13.5) * (h > pick(d, 170, 105) && room > pick(d, 90, 60) ? 1.4 : 1), room * 0.42);
  // Beside its scale a percent needs no sign where there is no room for it.
  const bare = s.value.replace(/%$/, "");
  const text = s.unit !== "" ? `${s.value} ${s.unit}` : s.value;
  const isShort = fitWords(d, text, room - size * 0.7 - 5, size, "value", 0.45).size < size * 0.9;
  const window = pane(d, isShort ? bare : text, size, room, plain.tone === "bad" ? d.color("card.warm") : "#221a10");
  const keySide = pick(d, 38, 31);
  const keys = h >= pick(d, 145, 96) ? keysFor(plain, room, keySide, pick(d, 8, 5)) : [];
  const foot = stack(BRASS, d, [{ part: "name", text: s.name, two: true }, { part: "small", text: s.line, rank: 1 }], room, h - top * 2 - window.h - pick(d, 8, 4) - (keys.length === 0 ? 0 : keySide + 8));
  const free = h - top * 2 - window.h - foot.high;
  return html`<div class="d plate" style=${`left:${F(x)}px;top:${top}px;width:${F(plateWide)}px;height:${F(plateHigh)}px`}></div>
    ${art(w, h, svg`<path d=${scale} stroke="#2c1c08" stroke-width="1" fill="none" />`)}
    <div class="d groove" style=${`left:${F(slotX)}px;top:${F(y0 - slot / 2)}px;width:${F(slot)}px;height:${F(run + slot)}px`}>${share > 0 ? html`<i style=${`height:${F(run * share + slot / 2)}px;background:linear-gradient(90deg,#0004,transparent 40%,#0003),linear-gradient(color-mix(in srgb,${light} 45%,#fff),${light});box-shadow:0 0 12px ${light}`}></i>` : nothing}</div>
    ${put(slotX + slot / 2 - turned / 2, y0 + run * (1 - share) - turned / 2, turned, turned, html`<i class="g turn" style="border-radius:50%"></i>`)}
    ${put(edge, top + 2, room, window.h, window.body, "display:flex")}
    ${keys.length === 0 ? nothing : put(edge, top + window.h + (free - keySide) / 2, room, keySide, keys.map((one, i) => put(i * (keySide + pick(d, 8, 5)), 0, keySide, keySide, BRASS.key(d, one, keySide))))}
    ${put(edge, h - top - foot.high + 1, room, foot.high, foot.body)}`;
}

/** One fact on an enamel plaque let into the wood. */
function brassWords(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const s = said(plain);
  const pad = Math.min(pick(d, 12, 7), w * 0.09);
  const room = w - pad * 2;
  const side = clamp(h * 0.25, pick(d, 26, 19), pick(d, 48, 30));
  const text = s.unit === "" ? s.value : `${s.value} ${s.unit}`;
  const window = pane(d, text, Math.min(sizeOf(d, "value") * (h > pick(d, 170, 105) ? 1.35 : 1), h * 0.2), Math.min(room, Math.max(room * 0.66, pick(d, 160, 100))), plain.isGone ? "#5a4d38" : cardTone(d, plain.tone === "rest" ? "on" : plain.tone));
  const isRow = room >= pick(d, 130, 78);
  const keySide = pick(d, 40, 31);
  const keys = keysFor(plain, room - side - 8 - (isRow ? pick(d, 60, 36) : 0), Math.min(keySide, side + 8), pick(d, 8, 5));
  const keysWide = keys.length * (Math.min(keySide, side + 8) + pick(d, 8, 5));
  const name = isRow ? stack(BRASS, d, [{ part: "name", text: s.name, two: true }], room - side - pick(d, 10, 7) - keysWide, side + 4) : undefined;
  const foot = stack(BRASS, d, [{ part: "name", text: name === undefined ? s.name : "" }, { part: "small", text: s.line, rank: 1 }], room, h - pad * 2 - side - window.h - 8);
  const y = pad + side + (h - pad * 2 - side - window.h - foot.high) / 2;
  return html`${put(pad, pad, side, side, BRASS.mark(d, plain, side))}${name === undefined ? nothing : put(pad + side + pick(d, 10, 7), pad + (side - name.high) / 2, room - side - pick(d, 10, 7) - keysWide, name.high, name.body)}
    ${keys.map((one, i) => { const each = Math.min(keySide, side + 8); return put(w - pad - keysWide + pick(d, 8, 5) + i * (each + pick(d, 8, 5)), pad + (side - each) / 2, each, each, BRASS.key(d, one, each)); })}
    ${put(pad, y, window.w, window.h, window.body, "display:flex")}${put(pad, h - pad - foot.high + 2, room, foot.high, foot.body)}`;
}

export const brassDress: LiveDressStill = {
  id: "brass",
  styles: `${craftCss("brass")}
  .dx-brass .turn { background: radial-gradient(circle at 36% 28%, #fffbe6aa, transparent 32%), ${TURNED}; box-shadow: 0 3px 6px #000a, 0 0 0 1px #4a2d0c, inset 0 0 0 2px #f8e5ae88; }
  .dx-brass .turn::before { content: ""; position: absolute; inset: 18%; border-radius: 50%; background: var(--lit, linear-gradient(145deg, #d1a552, #f7e2a7 60%, #c39343)); box-shadow: 0 0 0 1px #7b531b; }
  .dx-brass .cut { color: #3a240a; text-shadow: none; filter: drop-shadow(0 1px 0 #fff3cc); }
  .dx-brass .bz { border-radius: 50%; background: ${TURNED}; box-shadow: 0 3px 7px #000a, 0 0 0 1px #3d2409; }
  .dx-brass .bz i { position: absolute; border-radius: 50%; box-shadow: inset 0 3px 6px #0006; }
  .dx-brass .plate { border-radius: 6px; background: linear-gradient(90deg, #ffffff38 0 1px, transparent 1px 3px) 0 0 / 0 0, linear-gradient(170deg, #f6e2aa, #cfa352 48%, #e7c67d 70%, #b68a3e); box-shadow: 0 1.5px 3px #000a, inset 0 1px 0 #fff6d6, inset 0 -1px 0 #7d5519, 0 0 0 .7px #452a0b; }
  .dx-brass .hole { border-radius: 50%; background: radial-gradient(circle at 50% 35%, #0b0401 40%, #24120699 61%, #0000 62.5%), radial-gradient(circle, #0b0401 61%, #0000 62%), ${TURNED}; box-shadow: 0 1.5px 3px #000a, 0 0 0 .7px #452a0b; }
  .dx-brass .win { border-radius: 5px; background: ${ENAMEL}; color: #221a10; text-shadow: none; box-shadow: inset 0 2px 3px #0006, 0 0 0 1.5px #a87b34, 0 0 0 2.5px #f3dc9d; display: grid; place-items: center; margin: 0 2.5px; }
  .dx-brass .groove { border-radius: 9px; background: #0d0603; box-shadow: inset 0 2px 5px #000, 0 1px 0 #ffefb8; overflow: hidden; }
  .dx-brass .groove i { position: absolute; left: 0; right: 0; bottom: 0; }
  .dx-brass .slot { border-radius: 4px; background: #120803; box-shadow: inset 0 1px 3px #000, 0 1px 0 #ffffff26; }
  .dx-brass .slot i { position: absolute; left: 1.5px; top: 1.5px; bottom: 1.5px; border-radius: 3px; }
  .dx-brass .log { border-radius: 4px; background: linear-gradient(90deg, #0004, transparent 9%, transparent 88%, #0003), #f3ead2; box-shadow: inset 0 2px 5px #0007, 0 0 0 2px #c69a49, 0 0 0 3px #f7e3a8; }
  .dx-brass .rule { box-shadow: inset 0 .8px #3f8a7266; }
  .dx-brass .edge { padding: var(--e); background: ${TURNED}; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
`,
  ground: basicGround,
  frame: (d) => {
    const edge = pick(d, 4.5, 3.5);
    return html`<i class="g edge" style=${`--e:${edge}px;border-radius:${d.radius}px`}></i><i class="g" style=${`box-shadow:inset 0 0 0 .7px #3d2409;border-radius:${d.radius}px`}></i><i class="d" style=${`inset:${edge}px;border-radius:${Math.max(1, d.radius - edge)}px;box-shadow:inset 0 0 0 .8px #3d2409,inset 0 2px 4px #0007`}></i>`;
  },
  tile: (plain, d) => (plain.kind.is === "words" && !d.box.low ? brassWords(plain, d)
    // A narrow tile has no room for a plate beside the words.
    : plain.kind.is === "level" && d.box.w < (plain.isGone ? pick(d, 116, 72) : pick(d, 76, 52)) ? lowTile(BRASS, plain, d) : craftTile(BRASS, brassLevel, plain, d)),
  page: (d) => quietPage(d, "walnut", 0.2),
};
