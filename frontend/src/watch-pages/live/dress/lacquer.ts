// The style "lacquer": black lacquer, gold dust put on while it was wet, red
// inside, and a little shell. The mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesa.js; where things stand on a tile
// is in paper.ts.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import {
  type Craft, F, type Place, type Spot, aims, arc, art, barsOf, craftCss, craftTile, curve, glyph, heatOf, isFull, isMove, keysFor, lastBar, lastOf, levelOf, marksOf, pick, put, quietPage, runsOf, said, spot, stack, tick, turn,
} from "./craft.js";
import { basicGround, sizeOf } from "./parts.js";
import type { LivePlain } from "./plain.js";

const GOLD = "radial-gradient(circle at 32% 22%,#fff7d8,#f0cd80 30%,#cf9d45 70%,#8b6020)";
const RED = "radial-gradient(circle at 50% 25%,#6e130a,#b22a17 80%)";
const WARM = ["#ffa06a", "#ff8457", "#ffb685"];
const COLD = ["#8fd0ff", "#6fb4f0", "#b3e0ff"];

const ball = ([x, y]: Spot, side: number): TemplateResult => put(x - side / 2, y - side / 2, side, side, html`<i class="g gold"></i>`);
const golden = (inside: unknown): TemplateResult => html`<i class="g gold"></i><span class="ki" style="color:#3b1c08">${inside}</span>`;

/** The same grains each time a tile is drawn. */
function chance(seed: number): () => number {
  let s = (seed * 7919 + 13) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Grains of gold in four sizes, as four paths. */
function grains(n: number, seed: number, at: (r: () => number) => Spot | undefined): SVGTemplateResult[] {
  const r = chance(seed);
  const paths = ["", "", "", ""];
  for (let i = 0; i < n; i++) {
    const one = at(r);
    if (one !== undefined) paths[Math.floor(r() * r() * 4)] += `M${one[0].toFixed(1)} ${one[1].toFixed(1)}h.01`;
  }
  return paths.map((path, i) => svg`<path d=${path} fill="none" stroke=${["#e2b257", "#c8963f", "#ffe9ae", "#fff4d0"][i]} stroke-width=${[0.9, 1.3, 1.5, 1.9][i]} stroke-linecap="round" />`);
}
/** How high the line stands at a place. */
function heightAt(run: readonly Spot[], x: number): number {
  const i = Math.max(1, run.findIndex((one) => one[0] >= x));
  const [a, b] = [run[i - 1]!, run[i] ?? run[i - 1]!];
  return b[0] === a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}

const LACQUER: Craft = {
  pad: [15, 10],
  knobSide: [42, 33],
  row: "small",
  shine: "gl",
  // Gold for what is on, the red inside for what needs a look.
  mark(d, plain, side) {
    const sign = d.symbol(plain.icon, side * 0.42);
    if (plain.tone === "rest" || plain.isGone) return html`<i class="g wire"></i><span class="ki" style=${`color:${d.color("soft")}`}>${sign}</span>`;
    return plain.tone === "open" || plain.tone === "bad" || plain.tone === "warm" ? html`<i class="g red"></i><span class="ki" style="color:#ffe3a8">${sign}</span>` : golden(sign);
  },
  knob: (d, plain, side) => golden(d.symbol(plain.icon, side * 0.4)),
  seat: () => html`<i class="g red"></i>`,
  key(d, button, side) {
    if (isMove(button) && !isFull(button)) return html`<span class="ki">${glyph(d, button, side, 0.48)}</span>`;
    return isFull(button) ? golden(glyph(d, button, side, 0.4)) : html`<i class="g wire"></i><span class="ki">${glyph(d, button, side, 0.38)}</span>`;
  },
  bar: (_, share, room) => html`<i class="d" style=${`left:0;top:3px;width:${F(room)}px;height:4px;border-radius:2px;background:#8d1f11;box-shadow:inset 0 1px 2px #2a0402`}></i><i class="d" style=${`left:0;top:3px;width:${F(clamp(share, 0, 1) * room)}px;height:4px;border-radius:2px;background:linear-gradient(90deg,#d9a74b,#fff0bf)`}></i>`,
  cover: (d, inside, side) => html`<span class="im" style=${`inset:1px;border-radius:${F(Math.min(8, side * 0.16))}px;background:${RED};color:${d.color("ink")};box-shadow:0 0 0 1px #ecc879b0`}>${inside}</span>`,
  over: { dial: [7, 5], clock: [4, 3] },
  inside: (d, round, r) => (round === "dial" ? { size: Math.min(r * pick(d, 0.72, 0.78), 96), room: r * 1.28 } : undefined),
  // Pieces of shell between two gold wires.
  dial(d, plain, kind, r) {
    const n = r > 24 ? 30 : 15;
    const heat = heatOf(plain, kind);
    const [deep, gap] = [r * 0.13, clamp(50 / r, 0.8, 2.2)];
    const each = 270 / n;
    const pieces = Array.from({ length: n }, (_, i) => {
      const [a, z] = [turn(i / n) + gap, turn(i / n) + each - gap];
      const isOn = heat !== undefined && a >= heat[0] - 1 && z <= heat[1] + 1;
      const v = (i * 30) / n;
      const [p, q, s, t] = [spot(0, 0, r, a), spot(0, 0, r, z), spot(0, 0, r - deep, z), spot(0, 0, r - deep, a)].map((one) => one.map(F).join(" "));
      const shell = `hsl(${F(212 + 48 * Math.sin(v * 0.42))} ${F(30 + 7 * Math.sin((v + 55) * 1.9))}% ${F(76 + 6 * Math.sin((v + 55) * 2.6))}%)`;
      return svg`<path d=${`M${p}L${q}L${s}L${t}z`} fill=${isOn ? (plain.tone === "cool" ? COLD : WARM)[i % 3] : shell} opacity=${isOn ? 1 : plain.isGone ? 0.35 : heat === undefined ? 0.85 : 0.7} />`;
    });
    const side = clamp(r * 0.26, 7, 24);
    return html`${art(1, 1, svg`${pieces}<path d=${arc(0, 0, r + r * 0.044, -135, 135) + arc(0, 0, r - r * 0.181, -135, 135)} fill="none" stroke="#ecc879" stroke-opacity=".75" stroke-width=${r > 24 ? 1 : 0.7} />
        <path d=${plain.isGone || kind.now === undefined ? "" : tick(0, 0, r * 0.71, r * 1.044, turn(kind.now))} stroke="#ffedb4" stroke-width=${F(clamp(r * 0.035, 1.4, 3.2))} stroke-linecap="round" />`)}${aims(plain, kind).map((one) => ball(spot(0, 0, r - deep / 2, turn(one)), side))}`;
  },
  // A moon: its lit part is the time that is left.
  clock(d, plain, kind, r) {
    const moon = d.id("moon");
    const left = plain.isGone ? 0 : clamp(kind.left ?? 0, 0, 1);
    const e = r * (2 * (1 - left) - 1);
    const lit = left <= 0 ? "" : left >= 1 ? `${arc(0, 0, r, 0, 360)}z` : `M0 ${F(-r)}A${F(r)} ${F(r)} 0 0 1 0 ${F(r)}A${F(Math.abs(e))} ${F(r)} 0 0 ${e > 0 ? 0 : 1} 0 ${F(-r)}z`;
    return art(1, 1, svg`<defs><radialGradient id=${moon} gradientUnits="userSpaceOnUse" cx=${F(r * 0.3)} cy=${F(-r * 0.4)} r=${F(r * 1.5)}><stop stop-color="#fff3cb" /><stop offset=".4" stop-color="#eec673" /><stop offset="1" stop-color="#b07a2c" /></radialGradient></defs>
      <circle r=${F(r)} fill="#1b0f0c" stroke="#ecc879" stroke-opacity=".55" /><path d=${lit} fill=${`url(#${moon})`} opacity=${kind.isRunning || plain.tone !== "rest" ? 1 : 0.6} />`);
  },
  chart(d, plain, kind, { top, small }) {
    const { w, h } = d.box;
    const wideHere = small ? Math.min(pick(d, 92, 52), w * 0.27) : w;
    const [sink, clip] = [d.id("sink"), d.id("area")];
    if (kind.isBars === true) {
      const marked = !small && kind.marks.length > 0 && h >= pick(d, 150, 110);
      const edge = small ? 0 : Math.min(w * 0.08, pick(d, 14, 9));
      const foot = small ? h * 0.18 : marked ? pick(d, 27, 19) : pick(d, 11, 8);
      const at: Place = { x: edge, y: top + 4, w: wideHere - edge * 2, h: h - foot - top - 4 };
      const last = lastBar(kind.values);
      const paint = plain.tone === "bad" || plain.tone === "open" ? d.color(`mark.${plain.tone}`) : "#ffedb4";
      return html`${art(w, h, svg`<defs><linearGradient id=${sink} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1=${F(at.y)} y2=${F(at.y + at.h)}><stop stop-color="#f0cd80" /><stop offset="1" stop-color="#7a5118" /></linearGradient></defs><path d=${barsOf(kind.values, at, (i) => i !== last)} fill=${`url(#${sink})`} /><path d=${barsOf(kind.values, at, (i) => i === last)} fill=${paint} /><path d=${`M${F(edge)} ${F(h - foot + 1)}h${F(at.w)}`} stroke="#ecc879" stroke-opacity=".6" stroke-width=".8" />`)}${marked ? marksOf(d, kind.marks, { x: edge, y: h - foot + 3, w: at.w, h: foot - 6 }) : nothing}`;
    }
    const at: Place = small ? { x: 1, y: top, w: wideHere - 6, h: h * 0.42 } : { x: 0, y: top + 6, w: w - pick(d, 20, 12), h: 0 };
    if (!small) at.h = Math.max(4, h - pick(d, 30, 16) - at.y);
    const ground = small ? h * 0.9 : h;
    const runs = runsOf(kind.values, at);
    const end = lastOf(runs);
    // The last line goes on to the edge of the tile.
    const lines = runs.map((run): Spot[] => (!small && Math.abs(run.at(-1)![0] - (at.x + at.w)) < 1 ? [...run, [w, run.at(-1)![1]]] : run));
    const area = lines.map((run) => `${curve(run)}V${F(ground)}H${F(run[0]![0])}z`).join("");
    const all = lines.reduce((sum, run) => sum + run.at(-1)![0] - run[0]![0], 0);
    // Thick just under the line, and thin at the foot.
    const dust = lines.map((run, i) => {
      const [from, to] = [run[0]![0], run.at(-1)![0]];
      const n = Math.round(clamp((w * h) / 60, 90, 900) * (small ? 0.5 : 1) * ((to - from) / Math.max(1, all)));
      return grains(n, d.seed * 997 + i + 1, (r) => { const x = from + r() * (to - from); const y0 = heightAt(run, x); const y = y0 + 1 + r() ** 2.2 * (ground - y0); return y < ground - 1 ? [x, y] : undefined; });
    });
    return html`${small ? nothing : html`<div class="g" style=${`clip-path:path("${area}");border-radius:${d.radius}px;background:${d.picture("dust")} 0 0 / 200px 200px;opacity:.75`}></div>`}
      ${art(w, h, svg`<defs><clipPath id=${clip}><rect width=${F(w)} height=${F(h)} rx=${F(d.radius)} /></clipPath></defs><g clip-path=${small ? nothing : `url(#${clip})`}>${dust}</g><path d=${lines.map(curve).join("")} fill="none" stroke="#f7dc98" stroke-width=${pick(d, 1.7, 1.3)} stroke-linejoin="round" />`)}${end === undefined ? nothing : ball(end, small ? 6.5 : pick(d, 15, 10))}`;
  },
};

/** Gold dust falls from the line of the level. The words stand under it, so the
 * lowest line is just over them. */
function dustLevel(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h } = d.box;
  const s = said(plain);
  const pad = Math.min(pick(d, 15, 9), w * 0.1);
  const share = levelOf(plain);
  const keySide = pick(d, 40, 32);
  const isLarge = h > pick(d, 170, 105) && w > pick(d, 140, 90);
  const keys = h >= pick(d, 116, 84) && w >= pick(d, 165, 98) ? keysFor(plain, w * 0.5, keySide, 8, 2) : [];
  const room = w - pad * 2 - (keys.length === 0 ? 0 : keys.length * (keySide + 8));
  const color = plain.tone === "bad" || plain.tone === "open" ? d.color(plain.tone) : undefined;
  const block = stack(LACQUER, d, [
    { part: "value", text: s.value, unit: s.unit, size: Math.min(sizeOf(d, "value") * (isLarge ? 1.4 : 1.08), h * 0.3), color, shine: true, least: 0.45 },
    { part: "name", text: s.name, two: h > w * 0.9, rank: 1 }, { part: "small", text: h > pick(d, 120, 84) ? s.line : "", rank: 2 },
  ], room, h * 0.66);
  const base = h - pick(d, 11, 7) - block.high;
  const [high, low] = [Math.min(pick(d, 16, 10), h * 0.1), base - pick(d, 10, 6)];
  const y = low - (low - high) * share;
  const deep = Math.max(pick(d, 15, 9), base + 1 - y);
  const k = clamp(deep / 110, 0.5, 1.3);
  const fade = `linear-gradient(#000 ${deep < 60 ? 45 : 70}%,#0000)`;
  return html`${share <= 0 ? nothing : html`<div class="g" style=${`overflow:hidden;border-radius:${d.radius}px`}><i class="d" style=${`left:0;right:0;top:${F(y)}px;height:${F(deep)}px;background:${d.picture("fall")} ${F(-d.seed * 240 * k)}px 0 / ${F(240 * k)}px ${F(120 * k)}px repeat-x;-webkit-mask:${fade};mask:${fade}`}></i>
      <i class="d" style=${`left:0;right:0;top:${F(y - 0.75)}px;height:1.5px;background:linear-gradient(90deg,#d9a74b00,#ffedb4 30%,#e2b257 70%,#d9a74b00)`}></i></div>`}
    ${put(pad, base, room, block.high, block.body)}${keys.map((one, i) => put(w - pad - (keys.length - i) * (keySide + 8) + 8, h - pad - keySide, keySide, keySide, LACQUER.key(d, one, keySide)))}`;
}

export const lacquerDress: LiveDressStill = {
  id: "lacquer",
  styles: `${craftCss("lacquer")}
  .dx-lacquer .gl { color: transparent; background: linear-gradient(105deg, #d9a74b, #fff0bf 38%, #e2b257 62%, #f7dc98); -webkit-background-clip: text; background-clip: text; text-shadow: none; }
  .dx-lacquer .gold { border-radius: 50%; background: ${GOLD}; box-shadow: 0 3px 8px #000c; }
  .dx-lacquer .red { border-radius: 50%; background: ${RED}; box-shadow: inset 0 3px 6px #2a0402, 0 0 0 1px #ecc87966; }
  .dx-lacquer .wire { border-radius: 50%; background: #1b0f0c; box-shadow: inset 0 0 0 1px #ecc879a6; }
  .dx-lacquer .rule { box-shadow: inset 0 1px #ecc87938; }
`,
  ground: basicGround,
  frame: (d) => {
    const edge = pick(d, 6, 4.5);
    return html`<i class="g" style=${`border:${edge}px solid #0f0807;border-radius:${d.radius}px;box-shadow:inset 0 0 0 1px #ecc87999`}></i><i class="g" style=${`border-radius:${d.radius}px;box-shadow:inset 0 0 0 1px #592415,inset 0 1px 0 1px #ffffff33`}></i><i class="d" style=${`inset:${edge - 1.3}px;border:1.3px solid #ecc879;border-radius:${Math.max(1, d.radius - edge + 1.3)}px`}></i>`;
  },
  tile: (plain, d) => craftTile(LACQUER, dustLevel, plain, d),
  page: (d) => quietPage(d, "shimmer", 0.55),
};
