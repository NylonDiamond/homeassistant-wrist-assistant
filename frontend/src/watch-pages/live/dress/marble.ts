// The style "marble": green marble with brass let in, white marble for what is
// read, and onyx lit from behind for what is on. The mock's drawing is in the
// app repo, docs/more-looks-mocks-2026-12/tiles/stylesa.js; where things stand
// on a tile is in paper.ts.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import {
  type Craft, F, type Spot, aims, art, barsOf, craftCss, craftTile, curve, glyph, heatOf, isFull, isMove, keysFor, lastBar, lastOf, levelOf, marksOf, pick, put, quietPage, runsOf, said, spot, stack, tick, turn,
} from "./craft.js";
import { basicGround, sizeOf } from "./parts.js";
import type { LivePlain } from "./plain.js";

const BRASS = "radial-gradient(circle at 34% 24%,#fffbe8,#f0d389 26%,#bd8e3d 66%,#74501a)";
const DARK = "#3d2608";
const GREEN = "#17382c";
const ON_ONYX = "#3a1c04";
const LIT = "0 1px 0 #ffe9b680";
const PALE = "0 1px 0 #fff";

/** A stone cut from its slab: every tile has a piece of its own. */
const cut = (d: LiveDressDraw, name: string, over: string, k = 1): string => {
  const [w, h] = (d.look.pictures?.[name]?.points ?? [320, 240]).map((one) => one * k) as [number, number];
  return `background:${over},${d.picture(name)} ${F(-d.seed * w)}px ${F(-((d.seed * 7) % 1) * h)}px / ${F(w)}px ${F(h)}px`;
};
const onyx = (d: LiveDressDraw, k = 1): string => cut(d, "onyx", "linear-gradient(90deg,#7a340059,transparent 18%,transparent 82%,#7a340059)", k);
const white = (d: LiveDressDraw, k = 1): string => cut(d, "white", "linear-gradient(135deg,#ffffff80,transparent 42%)", k);
const green = (d: LiveDressDraw): string => cut(d, "green", "linear-gradient(135deg,#ffffff24,transparent 50%)");
/** Brass let in round a stone. It is finer round a small one. */
const ring = (r: number): string => {
  const k = clamp(r / 34, 0.6, 1);
  return `box-shadow:0 0 0 ${F(1.5 * k)}px #dcb769,0 0 0 ${F(2.3 * k)}px ${DARK}`;
};
/** Onyx takes another light behind it by its state. */
const lightOf = (plain: LivePlain): string => (plain.tone === "cool" ? ";filter:hue-rotate(168deg) saturate(.55)" : plain.tone === "bad" ? ";filter:hue-rotate(-24deg) saturate(1.15)" : "");
const disc = (r: number, style: string, inside: unknown = nothing): TemplateResult => html`<div class="d" style=${`left:${F(-r)}px;top:${F(-r)}px;width:${F(2 * r)}px;height:${F(2 * r)}px;border-radius:50%;${style}`}>${inside}</div>`;
const ball = ([x, y]: Spot, side: number): TemplateResult => put(x - side / 2, y - side / 2, side, side, html`<i class="g ball"></i>`);
/** A sign cut into brass. */
const engraved = (inside: unknown): TemplateResult => html`<i class="g ball"></i><span class="ki" style="color:#4a2f0b;filter:drop-shadow(0 1px 0 #ffeebb)">${inside}</span>`;

const MARBLE: Craft = {
  pad: [15, 10],
  knobSide: [41, 32],
  row: "small",
  disc: true,
  // White marble for what is on, onyx for a light and for what needs a look.
  mark(d, plain, side) {
    const r = side / 2 - Math.max(1.6, side * 0.03);
    const isLit = plain.light !== undefined || plain.tone === "warm" || plain.tone === "open" || plain.tone === "bad" || plain.tone === "cool";
    if (plain.tone === "rest" || plain.isGone) return html`<i class="g hole"></i><span class="ki" style=${`color:${d.color("faint")}`}>${d.symbol(plain.icon, side * 0.42)}</span>`;
    return html`${put(side / 2, side / 2, 0, 0, disc(r, ring(r), html`<i class="g" style=${`border-radius:50%;${isLit ? onyx(d, 0.6) + lightOf(plain) : white(d, 0.6)}`}></i>`))}<span class="ki" style=${`color:${isLit ? ON_ONYX : GREEN};filter:drop-shadow(0 1px 0 ${isLit ? "#ffe9b680" : "#fff"})`}>${d.symbol(plain.icon, side * 0.42)}</span>`;
  },
  knob: (d, plain, side) => engraved(d.symbol(plain.icon, side * 0.4)),
  seat: () => html`<i class="g hole"></i>`,
  key(d, button, side) {
    if (isMove(button) && !isFull(button)) return html`<span class="ki">${glyph(d, button, side, 0.48)}</span>`;
    return isFull(button) ? engraved(glyph(d, button, side, 0.4)) : html`<i class="g hole"></i><span class="ki">${glyph(d, button, side, 0.38)}</span>`;
  },
  bar: (_, share, room) => html`<i class="d" style=${`left:0;top:3.5px;width:${F(room)}px;height:3px;background:#03110cb0;box-shadow:0 1px 0 #cfeedd4d`}></i><i class="d" style=${`left:0;top:3.5px;width:${F(clamp(share, 0, 1) * room)}px;height:3px;background:linear-gradient(90deg,#c99a45,#fbe6ae)`}></i>`,
  cover: (d, inside, side) => html`<span class="im" style=${`inset:2.2px;${white(d)};color:${GREEN};${ring(side)}`}>${inside}</span>`,
  over: { dial: [4, 3], clock: [4, 3] },
  inside: (d, round, r) => (round === "dial" ? { size: Math.min(r * pick(d, 0.7, 0.76), 88), room: r * 1.2, color: GREEN, shadow: PALE } : { size: Math.min(r * pick(d, 0.43, 0.45), 58), room: r * 1.04 }),
  dial(d, plain, kind, r) {
    const steps = r > 24 ? 12 : 6;
    const [long, short] = [r * 0.15, r * 0.066];
    let scale = "";
    for (let i = 0; i <= steps; i++) scale += tick(0, 0, r - long * 0.36, r - long * 0.36 - (i % (steps / 6) === 0 ? long : short), turn(i / steps));
    const heat = heatOf(plain, kind);
    const side = clamp(r * 0.3, 7, 26);
    const mask = heat === undefined ? "" : `conic-gradient(from ${F(heat[0])}deg,#000 ${F(heat[1] - heat[0])}deg,#0000 0),radial-gradient(circle,#0000 ${F(r * 0.717)}px,#000 0)`;
    return html`${disc(r, `${white(d)};${ring(r)}`)}${heat === undefined ? nothing : disc(r, `${onyx(d)};${plain.tone === "cool" ? "filter:hue-rotate(168deg) saturate(.55);" : ""}-webkit-mask:${mask};-webkit-mask-composite:source-in;mask:${mask};mask-composite:intersect`)}
      ${art(1, 1, svg`<path d=${scale} stroke="#a97a2e" stroke-width=${F(clamp(r * 0.027, 0.8, 2.2))} /><path d=${plain.isGone || kind.now === undefined ? "" : tick(0, 0, r * 0.6, r - 1, turn(kind.now))} stroke=${GREEN} stroke-width=${F(clamp(r * 0.05, 1.4, 4))} stroke-linecap="round" />`)}
      ${aims(plain, kind).map((one) => ball(spot(0, 0, r - side * 0.44, turn(one)), side))}`;
  },
  clock(d, plain, kind, r) {
    const left = plain.isGone ? 0 : clamp(kind.left ?? 0, 0, 1) * 360;
    const mask = `conic-gradient(#0000 ${F(360 - left)}deg,#000 0)`;
    const isStill = !kind.isRunning && plain.tone === "rest";
    return html`${disc(r, `background:#03110c;${ring(r)}`, html`${left <= 0 ? nothing : html`<i class="g" style=${`border-radius:50%;${onyx(d)};-webkit-mask:${mask};mask:${mask}${isStill ? ";filter:saturate(.45) brightness(.72)" : ""}`}></i>`}<i class="g" style="border-radius:50%;box-shadow:inset 0 3px 8px #0009"></i>`)}
      ${left <= 0 || left >= 359.9 ? nothing : art(1, 1, svg`<path d=${tick(0, 0, r * 0.56, r, 360 - left) + tick(0, 0, r * 0.56, r, 0)} stroke="#f3d894" stroke-width=${F(clamp(r * 0.027, 1, 2))} />`)}${disc(r * 0.6, `${green(d)};box-shadow:0 0 0 ${r < 24 ? 1 : 1.5}px #dcb769,0 1px 5px 2px #0007`)}`;
  },
  // White marble up to the line, and brass let in along it.
  chart(d, plain, kind, { top, small }) {
    const { w, h } = d.box;
    const wideHere = small ? Math.min(pick(d, 92, 52), w * 0.27) : w;
    const line = pick(d, 2, 1.6);
    if (kind.isBars === true) {
      const marked = !small && kind.marks.length > 0 && h >= pick(d, 150, 110);
      const edge = small ? 0 : Math.min(w * 0.08, pick(d, 13, 8));
      const foot = small ? h * 0.2 : marked ? pick(d, 26, 18) : pick(d, 11, 7);
      const at = { x: edge, y: top + 4, w: wideHere - edge * 2, h: h - foot - top - 4 };
      const last = lastBar(kind.values);
      const [rest, now] = [barsOf(kind.values, at, (i) => i !== last, 0), barsOf(kind.values, at, (i) => i === last, 0)];
      return html`<div class="g" style=${`${white(d)};clip-path:path("${rest}")`}></div><div class="g" style=${`${onyx(d)};clip-path:path("${now}")${lightOf(plain)}`}></div>${art(w, h, svg`<path d=${rest + now} fill="none" stroke="#dcb769" stroke-width=".9" /><path d=${`M${F(edge)} ${F(h - foot)}h${F(at.w)}`} stroke="#e6c27a" stroke-width="1.5" />`)}${marked ? marksOf(d, kind.marks, { x: edge, y: h - foot + 3, w: at.w, h: foot - 5 }) : nothing}`;
    }
    const at = small ? { x: 1, y: top, w: wideHere - 6, h: h * 0.44 } : { x: 0, y: top + 6, w: w - pick(d, 20, 12), h: 0 };
    const ground = small ? h * 0.84 : h;
    if (!small) at.h = Math.max(4, h - pick(d, 30, 15) - at.y);
    const runs = runsOf(kind.values, at);
    const end = lastOf(runs);
    // The last stone goes on to the edge of the tile.
    const lines = runs.map((run) => { const isEnd = !small && Math.abs(run.at(-1)![0] - (at.x + at.w)) < 1; return { path: `${curve(run)}${isEnd ? `H${F(w)}` : ""}`, from: run[0]![0], to: isEnd ? w : run.at(-1)![0] }; });
    const area = lines.map((one) => `${one.path}V${F(ground)}H${F(one.from)}z`).join("");
    const strokes = lines.map((one) => one.path).join("");
    return html`<div class="g" style=${`${white(d)};clip-path:path("${area}");border-radius:${small ? 0 : d.radius}px`}></div>${art(w, h, svg`<path d=${strokes} fill="none" stroke=${DARK} stroke-width=${F(line + 1)} stroke-linejoin="round" /><path d=${strokes} fill="none" stroke="#e6c27a" stroke-width=${F(line)} stroke-linejoin="round" />`)}${end === undefined ? nothing : ball(end, small ? 7 : pick(d, 15, 10))}`;
  },
};

/** Onyx from the foot up. The words are brass on the marble and dark on it. */
function onyxLevel(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const s = said(plain);
  const pad = Math.min(pick(d, 15, 9), w * 0.1);
  const share = levelOf(plain);
  const keySide = pick(d, 40, 32);
  const keys = h >= pick(d, 145, 96) && w >= pick(d, 150, 92) ? keysFor(plain, w * 0.5, keySide, 8, 2) : [];
  const room = w - pad * 2 - (keys.length === 0 ? 0 : keys.length * (keySide + 8));
  const isLarge = h > pick(d, 170, 105) && w > pick(d, 140, 90);
  const edge = h * share;
  const foot = pick(d, 11, 7);
  const written = (color?: string) => {
    const tone = plain.tone === "bad" || plain.tone === "open" ? d.color(plain.tone) : undefined;
    const value = stack(MARBLE, d, [{ part: "value", text: s.value, unit: s.unit, size: Math.min(sizeOf(d, "value") * (isLarge ? 1.35 : 1), h * 0.3), color: color ?? tone, least: 0.45 }], room, h * 0.4);
    const rest = stack(MARBLE, d, [{ part: "name", text: s.name, color, two: h > w * 0.9 }, { part: "small", text: h > pick(d, 120, 84) ? s.line : "", color, rank: 2 }], room, h * 0.7 - value.high);
    // The brass edge of the onyx never runs through a word: what it would
    // strike stands on it.
    let low = foot;
    let over = low + rest.high;
    if (share > 0 && edge > low && edge < over && edge + 2 + rest.high + value.high < h - 3) { low = edge + 2; over = low + rest.high; }
    else if (share > 0 && edge > over + value.high * 0.1 && edge < over + value.high * 0.9 && edge + value.high < h - 3) over = edge;
    return html`${put(pad, h - over - value.high, room, value.high, value.body)}${put(pad, h - low - rest.high, room, rest.high, rest.body)}`;
  };
  return html`${written()}<div class="d" style=${`left:0;right:0;bottom:0;height:${F(h * share)}px;overflow:hidden;border-radius:${share > 0.97 ? d.radius : 0}px ${share > 0.97 ? d.radius : 0}px ${d.radius}px ${d.radius}px`}>
      <div class="d" style=${`left:0;bottom:0;width:${F(w)}px;height:${F(h)}px;--dx-shadow:${LIT};text-shadow:${LIT}`}><i class="g" style=${`${onyx(d)}${lightOf(plain)}`}></i>${written(ON_ONYX)}</div></div>
    ${share <= 0 ? nothing : html`<i class="d" style=${`left:0;right:0;bottom:${F(Math.min(h * share, h - 2) - 1)}px;height:2px;background:linear-gradient(90deg,#b98a3b,#fff0bd,#b98a3b);box-shadow:0 0 0 .5px ${DARK}`}></i>`}
    ${keys.map((one, i) => put(w - pad - (keys.length - i) * (keySide + 8) + 8, pad, keySide, keySide, MARBLE.key(d, one, keySide)))}`;
}

export const marbleDress: LiveDressStill = {
  id: "marble",
  styles: `${craftCss("marble")}
  .dx-marble .ball { border-radius: 50%; background: ${BRASS}; box-shadow: 0 3px 7px #000b, 0 0 0 .7px ${DARK}; }
  .dx-marble .hole { border-radius: 50%; background: radial-gradient(circle at 50% 30%, #020a07, #082119); box-shadow: inset 0 2px 5px #000, inset 0 0 0 1.5px #dcb769, 0 0 0 .7px ${DARK}; }
  .dx-marble .rule { box-shadow: inset 0 1px #e6c27a59; }
  .dx-marble .inlay { background-origin: border-box; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude; }
`,
  ground: basicGround,
  frame: (d) => {
    const edge = pick(d, 6.5, 5);
    const r = (inset: number) => Math.max(1, d.radius - inset);
    return html`<i class="g inlay" style=${`padding:${edge}px;${green(d)};border-radius:${d.radius}px`}></i>
      <i class="g" style=${`border-radius:${d.radius}px;box-shadow:inset 0 0 0 .7px #d8f5e64d,inset 0 1px #e9fff266`}></i><i class="d" style=${`inset:${edge - 2.4}px;border:2.4px solid #dcb769;border-radius:${r(edge - 2.4)}px;box-shadow:0 0 0 .7px ${DARK},inset 0 0 0 .7px ${DARK}`}></i>`;
  },
  tile: (plain, d) => craftTile(MARBLE, onyxLevel, plain, d),
  page: (d) => quietPage(d, "green", 0.32),
};
