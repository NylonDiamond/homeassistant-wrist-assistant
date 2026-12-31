// The stills of the new looks of shades: the sun on the wall, two wooden
// shutters and the moon. See doors.ts.

import { html, nothing } from "lit";
import { shorter } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp } from "../kit.js";
import { isDay } from "../room.js";
import { wholeName } from "../shades.js";
import { both, ci, dk, drawing, el, f, goneCls, gr, hinge, low, lt, mix, type Point, pan, po, rad, rc, rg, shadeIn, sizes, words } from "./doors-kit.js";

const color = (t: LiveDraw, colors: Readonly<Record<string, string>>): string => colors[String(t.option("color"))] ?? Object.values(colors)[0]!;
/** By the home's sun, else by the clock: these looks have no option for it. */
const nightOf = (t: LiveDraw): boolean => !t.sample && !isDay(t.state("sun.sun"));

// ── the sun on the wall ──────────────────────────────────────────────────

interface Light { wall: readonly [string, string]; floor: readonly [string, string]; sun: readonly [string, string]; glow: string; tint: string; shadow: string; leaf: string; leaf2: string }
const NIGHT: Light = { wall: ["#474d74", "#2b2e4b"], floor: ["#23253f", "#14152a"], sun: ["#f1f5ff", "#a5b9ec"], glow: "#a9bdf0", tint: "#b9c8f5", shadow: "#39426f", leaf: "#263d40", leaf2: "#33504f" };
const DAY: Light = { wall: ["#7d4f45", "#5b3836"], floor: ["#4c2f2c", "#2b1b1a"], sun: ["#ffe9b4", "#ffbf62"], glow: "#ffcf7a", tint: "#ffd9a0", shadow: "#7a3d22", leaf: "#2f4a3b", leaf2: "#3f5f4a" };

function plant(ox: number, oy: number, Z: number, c: string, c2: string): string {
  const leaf = (x: number, y: number, turn: number, l: number, fill: string) => `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})" d="M0 0C${f(l * 0.3)} ${f(-l * 0.34)} ${f(l * 0.8)} ${f(-l * 0.28)} ${f(l)} 0C${f(l * 0.8)} ${f(l * 0.28)} ${f(l * 0.3)} ${f(l * 0.34)} 0 0z" fill="${fill}"/>`;
  let out = "";
  for (const [dx, dy, bend] of [[-26, -66, -12], [6, -82, 6], [28, -52, 12]] as const) {
    const [ex, ey, mx, my] = [ox + dx * Z, oy + dy * Z, ox + bend * 0.2 * Z, oy + dy * 0.55 * Z];
    out += `<path d="M${f(ox)} ${f(oy)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}" stroke="${c}" stroke-width="${f(1.6 * Z)}" fill="none"/>`;
    const lean = (Math.atan2(ey - my, ex - mx) * 180) / Math.PI;
    for (let j = 2; j <= 7; j++) {
      const q = j / 7;
      const x = (1 - q) ** 2 * ox + 2 * q * (1 - q) * mx + q * q * ex;
      const y = (1 - q) ** 2 * oy + 2 * q * (1 - q) * my + q * q * ey;
      out += leaf(x, y, lean + (j % 2 === 1 ? 48 : -48), (15 - j * 0.7) * Z, j % 2 === 1 ? c : c2) + (j === 7 ? leaf(x, y, lean, 12 * Z, c) : "");
    }
  }
  return out;
}

const sunpatch: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = shadeIn(t, 72);
  const C = nightOf(t) ? NIGHT : DAY;
  const i = artId("su");
  const v = s.v / 100;
  const H = b.h;
  // Things are as large as the height lets them, and spread over a wide wall.
  const S = b.w / 175;
  const Z = Math.min(S, H / 122);
  const fl = H * 0.8;
  const x = 24 * S;
  const y = H * (w ? 0.06 : 0.07);
  const pw = 74 * Z;
  const ph = H * (w ? 0.44 : 0.5);
  const pt = (u: number, q: number): Point => [x + u * pw + q * 18 * Z, y + q * ph + u * pw * 0.165];
  const c0 = 1 - v;
  let d = rc(0, 0, b.w, H, `url(#${i}w)`) + rc(0, 0, b.w, H, C.tint, 0, `opacity="${(v * 0.16).toFixed(3)}"`) + po([pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)], "#ffffff", 'opacity=".035"');
  if (v > 0.01) {
    // A soft edge: the same window three times, a little larger each time.
    for (const [e, o] of [[0.07, 0.1], [0.045, 0.13], [0.02, 0.2]] as const) d += po([pt(-e, c0 - e * 0.8), pt(1 + e, c0 - e * 0.8), pt(1 + e, 1 + e * 0.8), pt(-e, 1 + e * 0.8)], C.glow, `opacity="${o}"`);
    for (let a = 0; a < 2; a++) for (let q = 0; q < 3; q++) {
      const [u0, u1, q0, q1] = [a * 0.515, a * 0.515 + 0.485, Math.max(q * 0.345, c0), q * 0.345 + 0.31];
      if (q1 > q0) d += po([pt(u0, q0), pt(u1, q0), pt(u1, q1), pt(u0, q1)], `url(#${i}s)`);
    }
  }
  // A branch in a vase, and its shadow in the light.
  const vx = Math.max(137 * S, x + pw + 39 * Z);
  if (v > 0.05) d += `<g clip-path="url(#${i}c)" opacity=".62">${plant(x + pw * 0.98, fl - 24 * Z, Z, C.shadow, C.shadow)}</g>`;
  d += rc(0, fl, b.w, H - fl, `url(#${i}f)`) + rc(0, fl - 1.5 * Z, b.w, 3 * Z, "#00000030");
  d += el(vx, fl + 5 * Z, 19 * Z, 3.5 * Z, "#000", 'opacity=".35"') + plant(vx, fl - 26 * Z, Z, C.leaf, C.leaf2) + `<path d="M${f(vx - 6 * Z)} ${f(fl - 29 * Z)}h${f(12 * Z)}c0 ${f(8 * Z)} ${f(9 * Z)} ${f(10 * Z)} ${f(9 * Z)} ${f(20 * Z)}c0 ${f(9 * Z)} ${f(-5 * Z)} ${f(14 * Z)} ${f(-9 * Z)} ${f(14 * Z)}h${f(-12 * Z)}c${f(-4 * Z)} 0 ${f(-9 * Z)} ${f(-5 * Z)} ${f(-9 * Z)} ${f(-14 * Z)}c0 ${f(-10 * Z)} ${f(9 * Z)} ${f(-12 * Z)} ${f(9 * Z)} ${f(-20 * Z)}z" fill="url(#${i}v)"/>`;
  // The bar a finger pulls, on the top edge of the light.
  if (s.slides) {
    const at = pt(0.5, c0);
    const l = w ? 20 : 26;
    d += `<g transform="translate(${f(at[0])} ${f(at[1] - (w ? 5 : 6))}) rotate(9.4)">${rc(-l / 2, -1.2, l, 4, "#00000045", 2)}${rc(-l / 2, -2, l, 4, "#ffffff", 2, 'opacity=".9"')}</g>`;
  }
  const clip = [pt(-0.05, c0), pt(1.05, c0), pt(1.05, 1.05), pt(-0.05, 1.05)].map((p) => `${f(p[0])} ${f(p[1])}`).join("L");
  const defs = gr(`${i}w`, [[0, C.wall[0]], [1, C.wall[1]]]) + gr(`${i}f`, [[0, C.floor[0]], [1, C.floor[1]]]) + gr(`${i}s`, [[0, C.sun[0]], [1, C.sun[1]]]) + gr(`${i}v`, [[0, "#f3e7d6"], [0.5, "#cdbba6"], [1, "#8a7869"]], 'x2="1" y2=".2"') + `<clipPath id="${i}c"><path d="M${clip}z"/></clipPath>`;
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d)}${low(b, t.name, s.words)}` };
};

// ── two wooden shutters ──────────────────────────────────────────────────

const flowershutters: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = shadeIn(t, 84);
  const nt = nightOf(t);
  const i = artId("st");
  const S = b.w / 175;
  const H = b.h;
  // Open, both of them need their own half on each side.
  const Z = Math.min(S, H / (w ? 128 : 104));
  const paint = color(t, { blue: "#3f7fa6", green: "#4b7a5a", red: "#a8483a", white: "#e8e2d4" });
  const c = nt ? mix(paint, "#141a3a", 0.42) : paint;
  const ww = 62 * Z;
  const wh = Math.min(H * (w ? 0.5 : 0.44), 92 * Z);
  const x = b.w / 2 - ww / 2;
  const y = H * 0.085;
  const th = rad((s.v / 100) * 168);
  let d = rc(0, 0, b.w, H, `url(#${i}w)`);
  for (const [a, q, l] of [[8, 20, 18], [150, 34, 14], [14, 96, 12], [146, 104, 18], [4, 62, 9], [158, 72, 10]] as const) d += rc(a * S, q * Z, l * Z, 2 * Z, "#00000010", 1);
  d += rc(x - 6 * Z, y - 6 * Z, ww + 12 * Z, wh + 12 * Z, nt ? "#aab2cf" : "#f6ead3", 2) + rc(x - 6 * Z, y + wh + 5 * Z, ww + 12 * Z, 2 * Z, "#00000020") + rc(x, y, ww, wh, `url(#${i}g)`) + rc(x, y, ww, 3 * Z, "#00000030");
  // The room behind the glass.
  d += ci(x + ww * 0.5, y + wh * 0.3, ww * 0.7, `url(#${i}r)`) + `<path d="M${f(x)} ${f(y)}h${f(ww * 0.2)}q${f(-2 * Z)} ${f(wh * 0.4)} ${f(-ww * 0.2)} ${f(wh * 0.6)}zM${f(x + ww)} ${f(y)}h${f(-ww * 0.2)}q${f(2 * Z)} ${f(wh * 0.4)} ${f(ww * 0.2)} ${f(wh * 0.6)}z" fill="#fff6e2" opacity=".75"/>` + rc(x + ww / 2 - 1.5 * Z, y, 3 * Z, wh, "#fffaf0") + rc(x, y + wh * 0.36, ww, 2.4 * Z, "#fffaf0");
  // The shutters: slats in perspective.
  for (const [hx, side] of [[x, 1], [x + ww, -1]] as const) {
    const cs = Math.cos(th);
    const P = hinge(hx - side * (th > Math.PI / 2 ? 2 * Z : 0), y - Z, ww / 2, wh + 2 * Z, -th, side, 0.3, 0.5);
    const C = dk(c, 0.3 * Math.sin(th) + (cs < 0 ? 0.06 : 0));
    const n = w ? 9 : 13;
    const [far, near] = [P(1, 1), P(0, 1)];
    if (cs < 0) d += po([P(0, 0), P(1, 0), [far[0] - side * 3 * Z, far[1] + 4 * Z], [near[0], near[1] + 4 * Z]], "#00000026");
    d += pan(P, 0, 0, 1, 1, dk(C, 0.18)) + pan(P, 0, 0, 0.12, 1, C) + pan(P, 0.88, 0, 1, 1, lt(C, 0.06)) + pan(P, 0, 0, 1, 0.06, lt(C, 0.12)) + pan(P, 0, 0.94, 1, 1, C) + pan(P, 0, 0.48, 1, 0.53, C);
    for (let j = 0; j < n; j++) {
      const v0 = 0.07 + (j * 0.86) / n;
      if (v0 > 0.45 && v0 < 0.52) continue;
      d += pan(P, 0.12, v0, 0.88, v0 + (0.86 / n) * 0.62, lt(C, 0.14)) + pan(P, 0.12, v0 + (0.86 / n) * 0.62, 0.88, v0 + 0.86 / n, dk(C, 0.42));
    }
  }
  // The flower box.
  const fy = y + wh + (w ? 5 : 7) * Z;
  for (let j = 0; j < 15; j++) d += ci(x - 2 * Z + (j * (ww + 4 * Z)) / 14, fy - ((j * 7) % 5) * 1.5 * Z + Z, 4.2 * Z, nt ? (j % 2 === 1 ? "#35564f" : "#2b4746") : j % 2 === 1 ? "#4d7c45" : "#3d6a3a");
  for (let j = 0; j < 11; j++) d += ci(x + Z + (j * (ww - 2 * Z)) / 10, fy - (3 + ((j * 5) % 4) * 1.7) * Z, 2.7 * Z, nt ? (j % 3 !== 0 ? "#a83f55" : "#cf6f78") : j % 3 !== 0 ? "#e2463f" : "#ff7d6b");
  d += rc(x - 7 * Z, fy + 2 * Z, ww + 14 * Z, 11 * Z, `url(#${i}b)`, 2 * Z);
  const defs = gr(`${i}w`, nt ? [[0, "#59618c"], [1, "#30365a"]] : [[0, "#eebf83"], [1, "#c98a55"]], 'x2=".5" y2="1"') + gr(`${i}g`, nt ? [[0, "#d08d3a"], [1, "#ffc566"]] : [[0, "#8a5f33"], [1, "#d99b4a"]]) + rg(`${i}r`, [[0, "#ffdf96", 0.95], [1, "#ffc05a", 0]]) + gr(`${i}b`, nt ? [[0, "#7d4a4a"], [1, "#4b2c38"]] : [[0, "#b8603a"], [1, "#843d20"]]);
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d)}${low(b, t.name, s.words, "", w || !s.slides ? nothing : both(t, "h"))}` };
};

// ── the moon ─────────────────────────────────────────────────────────────

const SEAS: readonly (readonly [number, number, number])[] = [[-0.38, -0.28, 0.25], [0.14, -0.52, 0.15], [-0.04, 0.14, 0.2], [0.46, -0.06, 0.19], [0.3, 0.5, 0.14], [-0.44, 0.42, 0.15], [-0.12, 0.7, 0.09], [0.58, -0.5, 0.08], [-0.14, -0.76, 0.06], [-0.74, 0.08, 0.07], [0.7, 0.3, 0.06]];

/** Four moons in a row are told apart by their rooms: "Bedroom Shade" is
 * "Bedroom". */
const SHADE = /\b(shades?|blinds?|curtains?|shutters?|window)\b/gi;

const moonshade: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = shadeIn(t, 62);
  const i = artId("mo");
  const R = Math.max(8, Math.min(b.w / 2 - 1, (b.h - (w ? 20 : 43)) / 2));
  const [cx, cy] = [b.w / 2, R + 1];
  const v = clamp(s.v / 100, 0, 1);
  // The light grows from the right, over the middle at half.
  const lit = v < 0.005 ? "" : `M${f(cx)} ${f(cy - R)}A${f(R)} ${f(R)} 0 0 1 ${f(cx)} ${f(cy + R)}A${f(R * Math.abs(1 - 2 * v))} ${f(R)} 0 0 ${v < 0.5 ? 0 : 1} ${f(cx)} ${f(cy - R)}z`;
  const defs = rg(`${i}d`, [[0, "#3a4056"], [1, "#20243a"]], 'cx=".4" cy=".35"') + rg(`${i}l`, [[0, "#fffaf0"], [0.7, "#ece0c4"], [1, "#cdbd9a"]], 'cx=".6" cy=".4"') + (lit === "" ? "" : `<clipPath id="${i}c"><path d="${lit}"/></clipPath>`);
  const dark = ci(cx, cy, R, `url(#${i}d)`) + SEAS.map(([x, y, r]) => ci(cx + x * R, cy + y * R, r * R, "#ffffff", 'opacity=".035"')).join("") + ci(cx, cy, R - 0.5, "none", 'stroke="#ffffff" stroke-opacity=".16"');
  const light = lit === "" ? "" : `<g clip-path="url(#${i}c)">${ci(cx, cy, R, `url(#${i}l)`)}${SEAS.map(([x, y, r]) => ci(cx + x * R, cy + y * R, r * R, "#8f7f60", 'opacity=".42"') + ci(cx + (x + r * 0.13) * R, cy + (y + r * 0.15) * R, r * R * 0.86, "#d3c5a4", 'opacity=".9"')).join("")}</g>`;
  const short = s.words.replace(/ open$/, "");
  // The watch has the name alone, unless nobody knows how the shade stands.
  const name = w && s.gone ? short : shorter(wholeName(t), b.w - 2, sizes(w)[0], SHADE);
  return { cls: goneCls(s.gone, "dr3 clear"), body: html`${drawing(b, defs, dark + light)}<div style=${`position:absolute;left:0;right:0;top:${f(2 * R + (w ? 4 : 7))}px;text-align:center`}>${words(w, name, w ? "" : short, b.w - 2, "color:#ffffffa8", "")}</div>` };
};

export { flowershutters, moonshade, sunpatch };
