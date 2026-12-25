// The stills of the new looks of shades: a zip, the sun on the wall, two wooden
// shutters, the moon, and a house whose eyelids they are. See doors.ts.

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { shorter } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp } from "../kit.js";
import { isDay } from "../room.js";
import { roomName, wholeName } from "../shades.js";
import { type Shade, NO_ANSWER, both, ci, dk, drawing, el, f, goneCls, gr, hinge, ln, low, lt, mix, type Point, pan, po, rad, rc, readShade, rg, shadeIn, sizes, word, words } from "./doors-kit.js";

const color = (t: LiveDraw, colors: Readonly<Record<string, string>>): string => colors[String(t.option("color"))] ?? Object.values(colors)[0]!;
/** By the home's sun, else by the clock: these looks have no option for it. */
const nightOf = (t: LiveDraw): boolean => !t.sample && !isDay(t.state("sun.sun"));

// ── a zip, pulled down for light ─────────────────────────────────────────

const zipper: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = shadeIn(t, 52);
  const i = artId("zp");
  const z = w ? 0.8 : 1;
  const cx = b.w / 2;
  const c = color(t, { green: "#2f6f5e", navy: "#2c4270", red: "#a3402f", sand: "#b89a6a" });
  const y0 = w ? 10 : 12;
  const hem = w ? 30 : 50;
  const y1 = b.h - hem - (w ? 22 : 30);
  const v = s.v;
  const ys = y0 + ((y1 - y0) * v) / 100;
  // How far each side of the cloth falls away at a height.
  const g = (y: number): number => (y >= ys ? 0 : b.w * 0.62 * (1 - Math.exp((-2.5 * (ys - y)) / b.h)) * Math.min(1, v / 10) * (0.5 + (0.6 * v) / 100 + 0.8 * (v / 100) ** 3));
  const sp = 5 * z;
  let d = rc(0, 0, b.w, b.h, `url(#${i}s)`);
  for (const [x, y, r] of [[0.2, 0.1, 1], [0.42, 0.2, 0.7], [0.62, 0.09, 0.9], [0.8, 0.2, 0.7], [0.5, 0.34, 0.9], [0.34, 0.42, 0.6], [0.66, 0.44, 0.7], [0.5, 0.55, 0.6]] as const) d += ci(x * b.w, y * b.h, r, "#fff", 'opacity=".9"');
  d += ci(b.w * 0.5, b.h * 0.15, 24 * z, `url(#${i}m)`) + `<path d="M${f(b.w * 0.47)} ${f(b.h * 0.15 - 8 * z)}a${f(8.5 * z)} ${f(8.5 * z)} 0 1 0 ${f(9.5 * z)} ${f(11 * z)}a${f(7.5 * z)} ${f(7.5 * z)} 0 0 1 ${f(-9.5 * z)} ${f(-11 * z)}z" fill="#fdf3d8"/><path d="M0 ${f(b.h * 0.52)}l${f(b.w * 0.3)} ${f(-b.h * 0.12)}l${f(b.w * 0.18)} ${f(b.h * 0.07)}l${f(b.w * 0.24)} ${f(-b.h * 0.13)}l${f(b.w * 0.28)} ${f(b.h * 0.16)}V${f(b.h)}H0z" fill="#1c2550"/>`;
  for (const side of [-1, 1] as const) {
    let edge = "";
    let band = "";
    let seam = "";
    for (let y = 0; y <= ys; y += 4) edge += `L${f(cx + side * g(y))} ${f(y)}`;
    for (let y = 0; y <= b.h; y += 4) {
      band += `${y > 0 ? "L" : "M"}${f(cx + side * (g(y) + 4 * z))} ${y}`;
      seam += `${y > 0 ? "L" : "M"}${f(cx + side * (g(y) + 11 * z))} ${y}`;
    }
    const x0 = side < 0 ? 0 : b.w;
    d += `<path d="M${f(x0)} 0${edge}L${f(cx)} ${f(ys)}V${f(b.h)}H${f(x0)}z" fill="url(#${i}${side < 0 ? "a" : "b"})"/><path d="${band}" fill="none" stroke="${dk(c, 0.42)}" stroke-width="${f(8 * z)}"/><path d="${seam}" fill="none" stroke="${lt(c, 0.42)}" stroke-width="1.1" stroke-dasharray="4 3" opacity=".8"/>`;
    // The teeth, brass where they are apart.
    for (let y = 0, j = 0; y < b.h - hem; y += sp / 2, j++) {
      if ((j % 2 === 0) !== side < 0) continue;
      const at = g(y);
      d += rc(cx + side * at - (side < 0 ? (at > 0 ? 0 : 1.5 * z) + 3 * z * (at > 0 ? 1 : 0.5) : at > 0 ? 0 : 1.5 * z), y, 4.5 * z, sp * 0.44, at > 0 ? "#f6dfa4" : "#d9b566", 0.7);
    }
  }
  // The slider with its pull.
  d += `<path d="M${f(cx - 8 * z)} ${f(ys - 9 * z)}h${f(16 * z)}l${f(-3 * z)} ${f(19 * z)}h${f(-10 * z)}z" fill="url(#${i}k)" stroke="#7a5a20" stroke-width=".8" stroke-linejoin="round"/>` + rc(cx - 3 * z, ys - 4 * z, 6 * z, 9 * z, "#8a682a", 2 * z) + rc(cx - 5.5 * z, ys + 3 * z, 11 * z, 26 * z, `url(#${i}k)`, 5 * z, 'stroke="#7a5a20" stroke-width=".8"') + rc(cx - 2.3 * z, ys + 16 * z, 4.6 * z, 9 * z, dk(c, 0.4), 2.3 * z);
  d += rc(0, b.h - hem, b.w, hem, dk(c, 0.42)) + rc(0, b.h - hem - 3, b.w, 3, "#00000030") + ln(0, b.h - hem + 4, b.w, b.h - hem + 4, lt(c, 0.42), 1.1, 'stroke-dasharray="4 3" opacity=".8"');
  const defs = gr(`${i}s`, [[0, "#0f1840"], [0.55, "#33457f"], [1, "#33457f"]]) + rg(`${i}m`, [[0, "#fff3d0", 0.5], [1, "#fff3d0", 0]]) + gr(`${i}a`, [[0, dk(c, 0.3)], [0.6, c], [1, lt(c, 0.1)]], 'x2="1" y2="0"') + gr(`${i}b`, [[0, lt(c, 0.1)], [0.4, c], [1, dk(c, 0.3)]], 'x2="1" y2="0"') + gr(`${i}k`, [[0, "#c6983f"], [0.4, "#fff0c0"], [1, "#a97d2e"]], 'x2="1" y2="0"');
  // The watch has one line: at an end, where the cloth cannot say it, the word.
  const px = b.w - (w ? 18 : 26);
  const name = w && (s.end || s.gone) ? s.words : t.name;
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d)}<div class="pad" style=${`padding:${w ? "0 9px 7px" : "0 13px 9px"}`}><div class="end">${words(w, name, w ? "" : s.words, px)}</div></div>` };
};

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

// ── the sleepy house ─────────────────────────────────────────────────────

/** How awake a house is that is so far open. */
export const moodOf = (v: number): string => (v < 4 ? "Fast asleep" : v < 35 ? "Dozing off" : v < 70 ? "Half awake" : v < 97 ? "Awake" : "Wide awake");

/** The first half of the shades is the left eye, the rest the right one. One
 * shade alone is both. */
export function eyesOf(shades: readonly LiveEntity[]): readonly [LiveEntity[], LiveEntity[]] {
  if (shades.length < 2) return [[...shades], [...shades]];
  const half = Math.ceil(shades.length / 2);
  return [shades.slice(0, half), shades.slice(half)];
}
const meanOf = (all: readonly Shade[]): number | undefined => {
  const known = all.filter((one) => !one.gone);
  return known.length === 0 ? undefined : known.reduce((sum, one) => sum + one.v, 0) / known.length;
};

const sleepyhouse: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const shades = t.sample ? [] : t.role("shades");
  const each = shades.map(readShade);
  const eyes = t.sample ? [58, 58] : eyesOf(shades).map((own) => meanOf(own.map(readShade)));
  const mean = t.sample ? 58 : meanOf(each);
  const lost = !t.sample && eyes.some((v) => v === undefined);
  const mood = !t.sample && shades.length === 0 ? "No shades here" : mean === undefined ? NO_ANSWER : moodOf(mean);
  const i = artId("fc");
  const Z = Math.min(b.w / 175, b.h / (w && b.w < b.h * 1.3 ? 160 : 186));
  const X = (x: number) => (b.w - 175 * Z) / 2 + x * Z;
  const gy = 140 * Z;
  const oy = Math.max(0, (b.h - (w ? 32 : 46) - gy) * 0.62);
  let d = rc(0, 0, b.w, b.h, `url(#${i}s)`);
  for (const [x, y, r] of [[12, 18, 1], [34, 8, 0.7], [150, 14, 0.8], [164, 40, 0.7], [8, 56, 0.7], [24, 36, 0.6], [140, 34, 0.5]] as const) d += ci(x * (b.w / 175), y * Z, r, "#fff", 'opacity=".8"');
  d += `<g transform="translate(0 ${f(oy)})">${el(X(20), gy + 4 * Z, 38 * Z, 26 * Z, "#3a3a6b")}${el(X(160), gy + 4 * Z, 34 * Z, 20 * Z, "#3a3a6b")}`;
  // The chimney, the body, and the roof like a cap.
  d += rc(X(122), 16 * Z, 13 * Z, 32 * Z, "#a9617a", 2 * Z) + rc(X(120), 13 * Z, 17 * Z, 6 * Z, "#c67a90", 2 * Z) + rc(X(29), 50 * Z, 117 * Z, gy - 36 * Z, `url(#${i}b)`, 9 * Z);
  d += `<path d="M${f(X(18))} ${f(62 * Z)}Q${f(X(16))} ${f(55 * Z)} ${f(X(23))} ${f(50 * Z)}L${f(X(76))} ${f(17 * Z)}Q${f(X(87.5))} ${f(10 * Z)} ${f(X(99))} ${f(17 * Z)}L${f(X(152))} ${f(50 * Z)}Q${f(X(159))} ${f(55 * Z)} ${f(X(157))} ${f(62 * Z)}Q${f(X(152))} ${f(65 * Z)} ${f(X(146))} ${f(62 * Z)}H${f(X(29))}Q${f(X(23))} ${f(65 * Z)} ${f(X(18))} ${f(62 * Z)}z" fill="url(#${i}r)"/>`;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3 + r; c++) d += `<path d="M${f(X(79.5 + (c - (2 + r) / 2) * 19))} ${f((30 + r * 10) * Z)}q${f(8 * Z)} ${f(7 * Z)} ${f(16 * Z)} 0" stroke="#ffffff" stroke-opacity=".16" stroke-width="${f(1.5 * Z)}" fill="none"/>`;
  // The eyes. One that does not answer is gray and shut, with no lashes.
  let clips = "";
  eyes.forEach((open, j) => {
    const gone = open === undefined;
    const v = (open ?? 0) / 100;
    const cx = X(j === 1 ? 113 : 62);
    const [ew, eh, y] = [34 * Z, 42 * Z, 72 * Z];
    const r = ew / 2;
    const shape = `M${f(cx - r)} ${f(y + eh)}V${f(y + r)}a${f(r)} ${f(r)} 0 0 1 ${f(ew)} 0V${f(y + eh)}z`;
    const lid = y + eh * (1 - v) * 1.02 + (v < 0.03 ? 6 * Z : 0);
    // The eyes look down as they close.
    const py = y + eh * (0.6 + 0.18 * (1 - v) ** 1.5);
    const hy = Math.max(py - 4 * Z, Math.min(py + 1.5 * Z, lid + 6 * Z));
    const cu = 4.5 * Z;
    const px = cx + (j === 1 ? -2 : 2) * Z;
    const sag = lid + cu * (v < 0.03 ? 0.2 : 1.2);
    clips += `<clipPath id="${i}e${j}"><path d="${shape}"/></clipPath>`;
    d += `<path d="${shape}" fill="none" stroke="#fff4e6" stroke-width="${f(6 * Z)}" stroke-linejoin="round"/><g clip-path="url(#${i}e${j})"><path d="${shape}" fill="url(#${i}g)"/>${ci(px, py, 10.5 * Z, "#3a2140")}${ci(px + 3.5 * Z, hy, 3.2 * Z, "#fff")}${ci(px - 3.5 * Z, py + 4.5 * Z, 1.5 * Z, "#fff", 'opacity=".7"')}${v > 0.985 ? "" : `<path d="M${f(cx - r - 2)} ${f(y - 4)}H${f(cx + r + 2)}V${f(lid - cu * 0.4)}Q${f(cx)} ${f(sag)} ${f(cx - r - 2)} ${f(lid - cu * 0.4)}z" fill="${gone ? "#83848f" : `url(#${i}l)`}"/><path d="M${f(cx - r)} ${f(lid - cu * 0.4)}Q${f(cx)} ${f(sag)} ${f(cx + r)} ${f(lid - cu * 0.4)}" stroke="${gone ? "#5c5d68" : "#6b3d5c"}" stroke-width="${f(2.2 * Z)}" fill="none"/>`}</g>` + rc(cx - r - 4 * Z, y + eh + 2 * Z, ew + 8 * Z, 4 * Z, "#fff4e6", 2 * Z);
    if (v < 0.12 && !gone) {
      const yy = y + eh * 0.62;
      d += `<g opacity="${f(1 - v / 0.12)}" stroke="#5e2f50" stroke-width="${f(2.4 * Z)}" stroke-linecap="round" fill="none"><path d="M${f(cx - 11 * Z)} ${f(yy)}q${f(11 * Z)} ${f(9 * Z)} ${f(22 * Z)} 0"/><path d="M${f(cx - 8 * Z)} ${f(yy + 4 * Z)}l${f(-2.5 * Z)} ${f(4 * Z)}M${f(cx)} ${f(yy + 5.5 * Z)}v${f(4.5 * Z)}M${f(cx + 8 * Z)} ${f(yy + 4 * Z)}l${f(2.5 * Z)} ${f(4 * Z)}"/></g>`;
    }
  });
  // Cheeks, and the front door as a small mouth.
  d += el(X(43), 126 * Z, 8 * Z, 4.5 * Z, "#ff8f8f", 'opacity=".5"') + el(X(132), 126 * Z, 8 * Z, 4.5 * Z, "#ff8f8f", 'opacity=".5"') + `<path d="M${f(X(78))} ${f(gy)}V${f(127 * Z)}a${f(9.5 * Z)} ${f(9.5 * Z)} 0 0 1 ${f(19 * Z)} 0V${f(gy)}z" fill="#8a3f5e"/>` + ci(X(93), 131 * Z, 1.3 * Z, "#ffd98a") + rc(0, gy, b.w, b.h - gy, `url(#${i}d)`) + "</g>";
  const zz = mean !== undefined && mean < 20 ? ([[150, 44, 10], [158, 31, 12.5]] as const).map(([x, y, size]) => word(X(x), y * Z, "z", size * Math.max(1, Z), "#ffffffd9")) : [];
  const defs = gr(`${i}s`, [[0, "#1a1d4a"], [0.8, "#6a5796"], [1, "#8a689c"]]) + gr(`${i}b`, [[0, "#f3c3ac"], [1, "#d99a92"]]) + gr(`${i}r`, [[0, "#c8587a"], [1, "#8f3a62"]]) + gr(`${i}g`, [[0, "#fffdf2"], [1, "#ffe3a0"]]) + gr(`${i}l`, [[0, "#e08fa0"], [1, "#c9728c"]]) + gr(`${i}d`, [[0, "#39396a"], [1, "#1c1d3c"]]) + clips;
  const sign = !w && (t.sample || each.some((one) => one.slides));
  const px = b.w - (w ? 18 : 26) - (sign ? 20 : 0);
  const room = t.sample ? "Bedroom" : roomName(t, "");
  const name = t.own ?? (room === "" ? "Shades" : `${room} shades`);
  // On the watch only how awake it is, or that one eye does not answer.
  const title = w && lost ? NO_ANSWER : mood;
  return { cls: goneCls(!t.sample && shades.length > 0 && mean === undefined, "dr3"), body: html`${drawing(b, defs, d, ...zz)}<div class="pad" style=${`padding:${w ? "6px 9px" : "11px 13px"}`}><div class="end row" style="align-items:flex-end"><div class="col sp">${words(w, title, w ? "" : lost && mean !== undefined ? NO_ANSWER : name, px)}</div>${sign ? both(t, "v") : nothing}</div></div>` };
};

export { flowershutters, moonshade, sleepyhouse, sunpatch, zipper };
