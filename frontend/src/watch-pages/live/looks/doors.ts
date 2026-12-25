// The stills of the new looks of doors, locks and shades (10). They come when a
// tile first wants one (`looks/index.ts`), so nothing in the first load may
// import this file. Here are the locks and the gate; the shades, the sensors and
// the whole house are in the files beside it. The mock's drawings are in
// tiles/doors.js of docs/more-looks-mocks-2026-12 in the app repo.

import { html, nothing, svg } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import { sizeFor } from "../fit.js";
import { type LiveFamily, type LiveStill, artId } from "../kit.js";
import { DOORS_HOUSE_STYLES, doorplan, housefront, vaultbars, waxseal } from "./doors-house.js";
import { BAD, type Bolt, DOORS_STYLES, OPEN, type Point, SHUT, boltColor, boltOf, called, ci, dk, drawing, el, f, glyph, goneCls, gr, hinge, hint, ln, low, lt, mix, named, paintOf, pan, po, rad, rc, rg, sd, sizes, stands, word, words } from "./doors-kit.js";
import { DOORS_SENSOR_STYLES, catflap, fridgeajar, lightcrack } from "./doors-sensors.js";
import { flowershutters, moonshade, sleepyhouse, sunpatch, zipper } from "./doors-shades.js";

/** The watch has the name alone, unless this has to be read. */
const lineOf = (s: Bolt, watch: boolean): string => (watch && !s.ajar && !s.gone && !s.jammed ? "" : s.words);

// ── your front door ──────────────────────────────────────────────────────

const streetdoor: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = boltOf(t);
  const said = lineOf(s, w);
  const i = artId("fd");
  const H = b.h;
  const foot = w ? (said === "" ? 33 : 44) : 58;
  // A short tile has the whole door, smaller.
  const z = Math.min(w ? 0.58 : 1, (H - foot) / (w ? 157 : 151));
  const [Dw, Dh] = [68 * z, (w ? 120 : 119) * z];
  const fy = H - foot;
  const x = b.w / 2 - Dw / 2;
  const y = fy - Dh;
  const a = s.ajar && !s.gone ? 1 : 0;
  const c = paintOf(t);
  const k = s.k;
  const th = rad(a * 52 + k * (1 - a) * 7);
  const P = hinge(x, y, Dw, Dh, th, 1);
  const lit = Math.max(a, k);
  const fr = 6 * z;
  let d = rc(0, 0, b.w, H, `url(#${i}w)`);
  for (let q = (y - 26 * z - 20) % (10 * z); q < fy; q += 10 * z) if (q > 0) d += ln(0, q, b.w, q, "#00000038") + ln(0, q + 1, b.w, q + 1, "#ffffff0b");
  // The lamp beside the door is a drawing: it always burns.
  const [lx, ly] = [x - 23 * z, y + 30 * z];
  d += ci(lx, ly, 52 * z, `url(#${i}g)`) + rc(lx - 5 * z, ly - 9 * z, 10 * z, 17 * z, "#ffe3a8", 2 * z) + `<path d="M${f(lx - 7 * z)} ${f(ly - 9 * z)}h${f(14 * z)}l${f(-4 * z)} ${f(-6 * z)}h${f(-6 * z)}z" fill="#15171c"/>` + rc(lx - 6 * z, ly + 8 * z, 12 * z, 2.5 * z, "#15171c", 1) + rc(lx - 0.6 * z, ly - 9 * z, 1.2 * z, 17 * z, "#15171c");
  // The house number, on what is left of the wall.
  const number = t.sample ? "24" : String(t.option("number") ?? "").trim();
  const wall = Math.min(b.w - (x + Dw + fr) - 8, 46);
  const size = sizeFor(number, wall, w ? 12 : 17, 5);
  const plate = number === "" ? "" : word(x + Dw + fr + (number.length > 2 ? wall / 2 + 4 : 19 * z), ly + 3 * z, number, size, "#e7c98b", "middle");
  // The frame, the window over the door, and the hall behind it.
  let p = rc(x - fr, y - 27 * z, Dw + fr * 2, Dh + 27 * z, "#ece7dc", 2 * z) + rc(x - fr - 3 * z, y - 31 * z, Dw + fr * 2 + 6 * z, 5 * z, "#f8f5ee", 1.5 * z) + rc(x - fr, y - 26 * z, Dw + fr * 2, 2 * z, "#00000022");
  p += rc(x, y - 21 * z, Dw, 16 * z, mix("#39425a", "#ffcf82", 0.25 + lit * 0.75), 1.5 * z) + [1, 2].map((n) => rc(x + (Dw * n) / 3 - z, y - 21 * z, 2 * z, 16 * z, "#ece7dc")).join("");
  p += rc(x, y, Dw, Dh, `url(#${i}h)`) + po([[x, y + Dh], [x + Dw, y + Dh], [x + Dw * 0.86, y + Dh * 0.84], [x + Dw * 0.14, y + Dh * 0.84]], "#8a5a2b") + rc(x + Dw * 0.66, y + Dh * 0.3, Dw * 0.18, Dh * 0.2, "#b06f34", 1) + rc(x + Dw * 0.68, y + Dh * 0.315, Dw * 0.14, Dh * 0.17, "#ffe9bf", 0.5);
  // The door: six raised panels, all in true perspective.
  const C = sd(c, Math.sin(th) * 0.38);
  p += pan(P, 0, 0, 1, 1, C) + pan(P, 0, 0, 1, 1, `url(#${i}s)`);
  for (const [v0, v1] of [[0.07, 0.25], [0.31, 0.58], [0.67, 0.92]] as const) for (const [u0, u1] of [[0.13, 0.455], [0.545, 0.87]] as const) p += pan(P, u0, v0, u1, v1, sd(C, 0.34)) + pan(P, u0 + 0.018, v0 + 0.01, u1, v1, lt(C, 0.2)) + pan(P, u0 + 0.018, v0 + 0.01, u1 - 0.018, v1 - 0.008, sd(C, 0.1)) + pan(P, u0 + 0.075, v0 + 0.036, u1 - 0.075, v1 - 0.036, lt(C, 0.05));
  p += po([P(0.985, 0), P(1, 0), P(1, 1), P(0.985, 1)], lt(c, 0.35), 'opacity=".6"');
  // The lock and the handle, which goes down as it opens.
  const [hx, hy] = P(0.915, 0.625);
  const [kx, ky] = P(0.915, 0.545);
  const sc = Math.max(0.45, Math.cos(th));
  const L = 15 * z * sc;
  const g = rad(k * (1 - a) * 38);
  p += el(kx, ky, 4 * z * sc, 4 * z, `url(#${i}b)`) + el(kx, ky, 1.9 * z * sc, 1.9 * z, k > 0.4 ? "#ff9f0a" : "#2fbf5a") + el(hx, hy, 3.6 * z * sc, 3.6 * z, `url(#${i}b)`) + ln(hx, hy, hx - L * Math.cos(g), hy + 15 * z * Math.sin(g), "#f0d79e", 3.4 * z, 'stroke-linecap="round"') + ln(hx, hy + 0.9 * z, hx - L * Math.cos(g), hy + 15 * z * Math.sin(g) + 0.9 * z, "#8a6a2c", z, 'stroke-linecap="round"');
  // The step, the mat, and the light that falls out.
  p += rc(0, fy, b.w, H - fy, "#20242c") + po([[x - 16 * z, fy], [x + Dw + 16 * z, fy], [x + Dw + 24 * z, fy + 9 * z], [x - 24 * z, fy + 9 * z]], "#7f8590") + rc(x - 24 * z, fy + 9 * z, Dw + 48 * z, 5 * z, "#565b66") + po([[x + 6 * z, fy + 2 * z], [x + Dw - 6 * z, fy + 2 * z], [x + Dw - 2 * z, fy + 7 * z], [x + 2 * z, fy + 7 * z]], "#4b3a2a");
  const e = P(1, 1)[0];
  p += po([[e, fy], [x + Dw, fy], [x + Dw + 34 * z, H], [e + (6 + 22 * a) * z, H]], `url(#${i}l)`, `opacity="${f(lit)}"`);
  const defs = gr(`${i}w`, [[0, "#3d4655"], [1, "#2b313d"]]) + rg(`${i}g`, [[0, "#ffd88f", 0.55], [0.4, "#ffc46b", 0.2], [1, "#ffc46b", 0]]) + gr(`${i}h`, [[0, "#ffe2a6"], [1, "#f0a94c"]]) + gr(`${i}s`, [[0, "#ffffff", 0.16], [0.5, "#ffffff", 0], [1, "#000000", 0.22]]) + rg(`${i}b`, [[0, "#fff0c4"], [1, "#a67f36"]]) + gr(`${i}l`, [[0, "#ffd27e", 0.8], [1, "#ffd27e", 0]]);
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d, plate, p)}${low(b, t.name, said, boltColor(s), s.slides ? hint(t, "right", w ? 13 : 16) : nothing, w ? "7px 9px" : "11px 13px", false, w ? 26 : 30)}` };
};

// ── a drawbridge ─────────────────────────────────────────────────────────

const STARS: readonly (readonly [number, number, number])[] = [[14, 16, 0.9], [30, 44, 0.6], [52, 22, 0.7], [70, 50, 0.6], [88, 14, 0.9], [20, 74, 0.6], [150, 12, 0.7], [60, 78, 0.5]];

const drawbridge: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = boltOf(t, true);
  const said = w && !s.gone && !s.busy ? "" : s.words;
  const i = artId("br");
  const H = b.h;
  const B = H - (w ? 40 : 68);
  // The castle is as large as it fits with its flag, and stands at the right:
  // a wide tile has more land and water.
  const Z = Math.min(b.w / 175, B / 150);
  const S = b.w / 175;
  const X = (x: number) => b.w - (175 - x) * Z;
  const px = X(101);
  const k = s.k;
  const an = rad((1 - k) * 89);
  const Lb = 76 * Z;
  const [nx, ny] = [-Math.sin(an), Math.cos(an)];
  let d = rc(0, 0, b.w, H, `url(#${i}s)`);
  for (const [x, y, r] of STARS) d += ci(x * S, y * Z, r, "#fff", 'opacity=".8"');
  const mx = 40 * S;
  d += ci(mx, 34 * Z, 30 * Z, `url(#${i}m)`) + ci(mx, 34 * Z, 10.5 * Z, "#fbf1d6") + ci(mx - 3 * Z, 31 * Z, 2.2 * Z, "#e4d6b4") + ci(mx + 3.5 * Z, 36.5 * Z, 1.5 * Z, "#e4d6b4");
  d += `<path d="M0 ${f(B - 22 * Z)}Q${f(28 * S)} ${f(B - 46 * Z)} ${f(58 * S)} ${f(B - 26 * Z)}T${f(120 * S)} ${f(B - 30 * Z)}V${f(B + 6)}H0z" fill="#3b3f63"/><path d="M0 ${f(B - 10 * Z)}Q${f(20 * S)} ${f(B - 22 * Z)} ${f(46 * S)} ${f(B - 8 * Z)}T${f(110 * S)} ${f(B - 12 * Z)}V${f(B + 6)}H0z" fill="#2b2f4e"/>`;
  // The far tower with its flag, then the gatehouse.
  const top = B - 92 * Z;
  const bat = (x: number, y: number, wide: number, n: number, c: string) => Array.from({ length: n }, (_, j) => rc(x + (j * 2 * wide) / (n * 2 - 1), y - 6 * Z, wide / (n * 2 - 1), 7 * Z, c)).join("");
  d += rc(X(136), top - 22 * Z, 27 * Z, 130 * Z, "#474e68") + rc(X(133), top - 24 * Z, 33 * Z, 6 * Z, "#525a77") + bat(X(133), top - 24 * Z, 33 * Z, 4, "#525a77") + rc(X(147.5), top - 16.5 * Z, 4 * Z, 6.5 * Z, mix("#343a54", "#ffcf82", k), 2 * Z) + ln(X(149.5), top - 30 * Z, X(149.5), top - 49 * Z, "#c9cfe0", 1.3 * Z) + `<path d="M${f(X(149.5))} ${f(top - 49 * Z)}q${f(-8 * Z)} ${f(-3 * Z)} ${f(-17 * Z)} ${f(2 * Z)}l${f(4 * Z)} ${f(4 * Z)}l${f(-4 * Z)} ${f(4 * Z)}q${f(9 * Z)} ${f(-4 * Z)} ${f(17 * Z)} ${f(-1 * Z)}z" fill="${mix("#8c9bd0", "#ff9f0a", k)}"/>`;
  d += rc(px, top, b.w - px, B - top + 30 * Z, `url(#${i}t)`) + rc(px - 4 * Z, top - 3 * Z, b.w - px + 4 * Z, 8 * Z, "#6b7592") + bat(px - 4 * Z, top - 3 * Z, b.w - px + 10 * Z, 6, "#6b7592");
  for (let r = 0; r < 11; r++) for (let q = 0; q < 4; q++) if ((r * 3 + q * 5) % 4 < 2) d += rc(px + 6 * Z + q * 18 * Z + (r % 2) * 7 * Z, top + 11 * Z + r * 9.5 * Z, 11 * Z, 5 * Z, (r + q) % 3 !== 0 ? "#ffffff0d" : "#0000001c", 1);
  d += rc(X(124), top + 20 * Z, 6 * Z, 16 * Z, mix("#2a2e42", "#ffcf82", 0.2 + 0.75 * k), 3 * Z) + rc(X(150), top + 20 * Z, 6 * Z, 16 * Z, mix("#2a2e42", "#ffcf82", 0.1 + 0.8 * k), 3 * Z);
  // The gateway: light comes out as the bridge goes down.
  d += `<path d="M${f(px)} ${f(B)}V${f(B - 62 * Z)}h${f(5 * Z)}a${f(8 * Z)} ${f(10 * Z)} 0 0 1 ${f(7 * Z)} ${f(10 * Z)}V${f(B)}z" fill="#ffc86f" opacity="${f(Math.min(1, k * 2.5))}"/>`;
  // The moat and its other bank.
  const bank = X(25);
  d += rc(0, B + 4 * Z, b.w, H - B, `url(#${i}w)`) + `<path d="M0 ${f(B - Z)}H${f(bank)}q${f(5 * Z)} ${f(3 * Z)} ${f(3 * Z)} ${f(10 * Z)}t${f(5 * Z)} ${f(14 * Z)}Q${f(bank - 7 * Z)} ${f(B + 30 * Z)} 0 ${f(B + 28 * Z)}z" fill="#4a4a5e"/><path d="M0 ${f(B - 2 * Z)}H${f(bank)}q${f(3 * Z)} ${f(Z)} ${f(3 * Z)} ${f(4 * Z)}H0z" fill="#69806b"/>`;
  for (const [x, y, l] of [[40, 10, 26], [74, 14, 18], [52, 19, 34], [112, 16, 30], [90, 24, 40], [36, 27, 22], [140, 26, 24]] as const) d += rc(X(x), B + (y + 3) * Z, l * Z, 1.3 * Z, "#cfd8ff", 0.6, 'opacity=".28"');
  d += po([[px, B + 5 * Z], [px - 50 * Z, B + 5 * Z], [px - 70 * Z, B + 34 * Z], [px - 10 * Z, B + 34 * Z]], `url(#${i}l)`, `opacity="${f(k * 0.8)}"`);
  // The planks and the chains.
  const at = (u: number, o: number): Point => [px - Lb * u * Math.cos(an) + nx * o, B - Lb * u * Math.sin(an) + ny * o];
  const hp: Point = [px + 2 * Z, B - 66 * Z];
  const c1 = at(0.9, 0);
  const n = Math.max(3, Math.round(Math.hypot(hp[0] - c1[0], hp[1] - c1[1]) / (5 * Z)));
  d += po([at(0, 0), at(1, 0), at(1, 8 * Z), at(0, 8 * Z)], "#a9713d") + po([at(0, 5.7 * Z), at(1, 5.7 * Z), at(1, 8 * Z), at(0, 8 * Z)], "#6d4522");
  for (let j = 1; j < 9; j++) d += ln(...at(j / 9, 0), ...at(j / 9, 8 * Z), "#4e3015");
  d += po([at(0.88, -Z), at(0.93, -Z), at(0.93, 9 * Z), at(0.88, 9 * Z)], "#2d3040");
  if (n > 3) {
    const [cx, cy] = [c1[0] - hp[0], c1[1] - hp[1]];
    const lean = (Math.atan2(cy, cx) * 180) / Math.PI;
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n;
      d += `<g transform="translate(${f(hp[0] + cx * u)} ${f(hp[1] + cy * u + Math.sin(u * Math.PI) * 4 * Z * k)}) rotate(${f(lean + (0.5 - u) * 14 * k)})">${j % 2 === 1 ? ln(-3.2 * Z, 0, 3.2 * Z, 0, "#e4e9f5", 1.7 * Z, 'stroke-linecap="round"') : el(0, 0, 3.3 * Z, 1.7 * Z, "none", `stroke="#aeb7cf" stroke-width="${f(1.1 * Z)}"`)}</g>`;
    }
  }
  d += ci(hp[0], hp[1], 3 * Z, "#2d3040");
  const defs = gr(`${i}s`, [[0, "#141a3a"], [0.45, "#38376a"], [0.8, "#8a5f7e"]]) + rg(`${i}m`, [[0, "#fff3d0", 0.45], [1, "#fff3d0", 0]]) + gr(`${i}t`, [[0, "#6a7492"], [1, "#454c66"]], 'x2="1" y2=".5"') + gr(`${i}w`, [[0, "#3c4a80"], [1, "#141a34"]]) + gr(`${i}l`, [[0, "#ffcf82", 0.7], [1, "#ffcf82", 0]]);
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d)}${low(b, t.name, said, s.open ? `color:${OPEN}` : "", s.slides ? hint(t, "down", w ? 13 : 16) : nothing)}` };
};

// ── a key in the lock, cut open ──────────────────────────────────────────

const CUT = [15, 9, 18, 12, 16] as const;

const keypins: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = boltOf(t);
  const i = artId("ky");
  const z = w ? 0.66 : 1;
  const n = w ? 4 : 5;
  const p = 23 * z;
  const face = b.w - (w ? 14 : 18) - n * p - 14 * z;
  const x1 = b.w - (w ? 10 : 14);
  // In a low tile the key lies lower, clear of the words.
  const flat = b.h < 84;
  const cy = b.h - (w ? (flat ? 25 : 29) : 43);
  const k = s.k;
  const shear = cy - 15 * z;
  const top = w ? 11 : 14;
  const L = n * p + 8 * z;
  const gp = w ? 2.6 : 13;
  const tip = face - gp + k * (L + gp - 2 * z);
  // How high the key is, `u` from its tip.
  const high = (u: number): number => {
    if (u < 0) return 0;
    const at = u / z;
    if (at < 9) return 4 + at * 1.3;
    let m = 20;
    for (let j = 0; j < n; j++) m = Math.min(m, CUT[j]! + Math.max(0, Math.abs(at - (L / z - 2 - (16 + (j * p) / z))) - 3) * 1.05);
    return m;
  };
  const body = `M${f(face)} ${top}H${f(x1 - 10 * z)}a${f(10 * z)} ${f(10 * z)} 0 0 1 ${f(10 * z)} ${f(10 * z)}V${f(cy + 16 * z)}a${f(10 * z)} ${f(10 * z)} 0 0 1 ${f(-10 * z)} ${f(10 * z)}H${f(face)}a${f(5 * z)} ${f(5 * z)} 0 0 1 ${f(-5 * z)} ${f(-5 * z)}V${f(top + 5 * z)}a${f(5 * z)} ${f(5 * z)} 0 0 1 ${f(5 * z)} ${f(-5 * z)}z`;
  let d = `<path d="${body}" fill="url(#${i}b)"/>`;
  for (let q = face - 10; q < x1 + 30; q += 5 * z) d += `<path d="M${f(q)} ${f(shear)}L${f(q + (shear - top) * 0.6)} ${top}" stroke="#ffffff" stroke-opacity=".1" clip-path="url(#${i}c)"/>`;
  d += rc(face - 5 * z, shear, x1 - face + z, cy + 13 * z - shear, `url(#${i}p)`) + rc(face - 5 * z, cy - 11 * z, x1 - face - 3 * z, 22 * z, "#241a0c", 1.5 * z);
  // The line all pins must meet: only when the key is all the way in.
  const meets = k > 0.97;
  d += ln(face - 5 * z, shear, x1, shear, meets ? OPEN : "#4a3413", meets ? 2.4 * z : 1.3 * z);
  let pins = "";
  for (let j = 0; j < n; j++) {
    const x = face + 16 * z + j * p;
    const bottom = cy + 9 * z - Math.max(5 * z, high(tip - x) * z);
    const tp = bottom - (cy + 9 * z - CUT[j]! * z - shear);
    const ct = top + 7 * z;
    d += rc(x - 6 * z, ct, 12 * z, cy - 11 * z - ct, "#241a0c", 2 * z);
    const [y0, y1] = [ct + 1, tp - 11 * z];
    let coil = `M${f(x - 4 * z)} ${f(y0)}`;
    for (let a = 1; a <= 7; a++) coil += `L${f(x + (a % 2 === 1 ? 4 : -4) * z)} ${f(y0 + ((y1 - y0) * a) / 7)}`;
    d += `<path d="${coil}" stroke="#cfd4de" stroke-width="${f(1.3 * z)}" fill="none" stroke-linejoin="round"/>` + rc(x - 5 * z, y1, 10 * z, 10 * z, `url(#${i}d)`, 1.5 * z);
    pins += `<path d="M${f(x - 5 * z)} ${f(tp)}h${f(10 * z)}V${f(bottom - 4 * z)}L${f(x + 1.5 * z)} ${f(bottom)}h${f(-3 * z)}L${f(x - 5 * z)} ${f(bottom - 4 * z)}z" fill="url(#${i}r)"/>`;
  }
  // The key.
  let blade = `M${f(tip)} ${f(cy + 6 * z)}`;
  for (let u = 0; u <= L + 6 * z; u += 1.5 * z) blade += `L${f(tip - u)} ${f(cy + 9 * z - high(u) * z)}`;
  const sh = tip - L - 6 * z;
  const R = w ? 12 : 24;
  const bx = sh - R - 6 * z;
  blade += `V${f(cy - 12 * z)}H${f(sh - 7 * z)}V${f(cy + 12 * z)}H${f(sh)}V${f(cy + 9 * z)}H${f(tip - 3 * z)}z`;
  d += `<path d="${blade}" fill="url(#${i}k)"/>${ln(sh, cy + 4 * z, tip - 9 * z, cy + 4 * z, "#00000040", 1.8 * z)}<path fill-rule="evenodd" d="M${f(bx - R)} ${f(cy)}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0zM${f(bx - R * 0.66)} ${f(cy)}a${f(R * 0.3)} ${f(R * 0.3)} 0 1 0 ${f(R * 0.6)} 0a${f(R * 0.3)} ${f(R * 0.3)} 0 1 0 ${f(-R * 0.6)} 0z" fill="url(#${i}k)"/>${ci(bx, cy, R - 3 * z, "none", 'stroke="#fff" stroke-opacity=".35"')}${pins}`;
  const defs = gr(`${i}b`, [[0, "#e6c783"], [0.5, "#c19a51"], [1, "#8f6c2f"]]) + gr(`${i}p`, [[0, "#d3ad63"], [1, "#a37d3b"]]) + gr(`${i}d`, [[0, "#7f8694"], [0.4, "#f1f3f7"], [1, "#767c89"]], 'x2="1" y2="0"') + gr(`${i}r`, [[0, "#a8452a"], [0.4, "#ff9a72"], [1, "#96381f"]], 'x2="1" y2="0"') + gr(`${i}k`, [[0, "#fbfcfe"], [0.5, "#c4c9d3"], [1, "#8b919e"]]) + `<clipPath id="${i}c"><path d="${body}"/></clipPath>`;
  const sign = s.slides && !w;
  const px = face - (w ? 16 : 28) - (sign ? 30 : 0);
  const [n1, n2] = sizes(w);
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d)}<div class="pad" style=${w ? `padding:${flat ? 6 : 9}px 10px` : ""}><div style=${`width:${f(px)}px`}>${named("nm", called(t.name, px, n1), px, n1)}${stands("sub", s.words, px, n2, boltColor(s))}</div></div>${sign ? html`<div style=${`position:absolute;left:${f(face - 42)}px;top:17px`}>${hint(t, "right", 16)}</div>` : nothing}` };
};

// ── the card on the knob ─────────────────────────────────────────────────

/** A card's words on two lines at most, broken where the longer one is
 * shortest; the first such break, as the app has it. */
export function cardLines(said: string): string[] {
  const parts = said.trim().split(/\s+/);
  if (parts.length < 2) return parts;
  const ways = parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(" "), parts.slice(i + 1).join(" ")]);
  const long = (one: readonly string[]) => Math.max(...one.map((part) => part.length));
  return ways.reduce((best, one) => (long(one) < long(best) ? one : best));
}

const doorhanger: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = boltOf(t);
  // The words of the family come under the name only when the card cannot say it.
  const said = s.ajar || s.gone || s.jammed ? s.words : "";
  const i = artId("hg");
  const z = w ? 0.68 : 1;
  const cx = b.w / 2;
  const ky = w ? 21 : 30;
  const back = !s.gone && !s.jammed && s.k >= 0.5;
  const flat = s.gone ? 1 : s.jammed ? 0.62 : s.busy ? 0.5 : 1;
  const strip = (w ? 24 : 34) + (said === "" ? 0 : w ? 13 : 15);
  const cw = 80 * z;
  const ct = ky - 19 * z;
  const chh = b.h - ct - strip - (w ? 2 : 4);
  const col = s.gone ? "#5a5e68" : back ? "#f4c65a" : "#26365f";
  const ink = back ? "#4a3208" : "#fff";
  let d = rc(0, 0, b.w, b.h, `url(#${i}w)`);
  for (let q = 0; q < 7; q++) d += `<path d="M${f((b.w * (q + 0.4)) / 7)} 0C${f((b.w * (q + 0.9)) / 7)} ${f(b.h * 0.3)} ${f((b.w * (q - 0.2)) / 7)} ${f(b.h * 0.6)} ${f((b.w * (q + 0.6)) / 7)} ${f(b.h)}" stroke="#2a160a" stroke-opacity=".28" fill="none"/>`;
  d += ci(cx, ky, 17 * z, "#2b170b");
  // The card with its hole, once for its shadow.
  const card = `M${f(cx - cw / 2 + 9 * z)} ${f(ct)}h${f(cw - 18 * z)}a${f(9 * z)} ${f(9 * z)} 0 0 1 ${f(9 * z)} ${f(9 * z)}v${f(chh - 18 * z)}a${f(9 * z)} ${f(9 * z)} 0 0 1 ${f(-9 * z)} ${f(9 * z)}h${f(-cw + 18 * z)}a${f(9 * z)} ${f(9 * z)} 0 0 1 ${f(-9 * z)} ${f(-9 * z)}v${f(-chh + 18 * z)}a${f(9 * z)} ${f(9 * z)} 0 0 1 ${f(9 * z)} ${f(-9 * z)}zM${f(cx - 14.5 * z)} ${f(ky)}a${f(14.5 * z)} ${f(14.5 * z)} 0 1 0 ${f(29 * z)} 0a${f(14.5 * z)} ${f(14.5 * z)} 0 1 0 ${f(-29 * z)} 0z`;
  const inside = chh - (ky - ct) - 25 * z;
  const box = `<path fill-rule="evenodd" d="${card}" fill="#00000055" transform="translate(${f(2 + (flat < 1 ? 3 : 0))} 4)"/><path fill-rule="evenodd" d="${card}" fill="${dk(col, (1 - flat) * 0.45)}"/><rect x="${f(cx - cw / 2 + 4 * z)}" y="${f(ky + 21 * z)}" width="${f(cw - 8 * z)}" height="${f(inside)}" rx="${f(6 * z)}" fill="none" stroke="${ink}" stroke-opacity=".3"/>`;
  const my = ky + 21 * z + inside / 2;
  // What it says, on two lines and smaller before it is cut.
  const own = (key: string, plain: string) => (typeof t.option(key) === "string" && String(t.option(key)).trim() !== "" ? String(t.option(key)) : plain);
  const lines = s.gone || s.jammed ? cardLines(s.words) : back ? cardLines(own("open", "Come in")) : cardLines(own("closed", "Do not disturb"));
  const icon = s.gone || s.jammed || inside < (w ? 52 : 66) ? undefined : back ? "cup.and.saucer.fill" : "moon.zzz.fill";
  const most = w ? 12.5 : 16;
  const size = Math.min(...lines.map((one) => sizeFor(one, cw - 14 * z, most, 5)));
  const step = Math.min(19 * z + (w ? 2 : 0), size * 1.25);
  const first = (icon === undefined ? my : my + 20.5 * z) - ((lines.length - 1) * step) / 2 + size * 0.35;
  const text = lines.map((one, j) => word(cx, first + j * step, one, size, s.jammed ? BAD : ink, "middle"));
  const over = ci(cx, ky, 11.5 * z, `url(#${i}k)`) + ci(cx - 3.5 * z, ky - 4 * z, 3.2 * z, "#fff", 'opacity=".75"') + rc(0, b.h - strip, b.w, strip, "#00000040");
  const defs = gr(`${i}w`, [[0, "#7d4d2b"], [1, "#4c2b16"]], 'x2="1" y2=".6"') + rg(`${i}k`, [[0, "#fff3cf"], [0.55, "#d8ae5c"], [1, "#8a6426"]], 'cx=".38" cy=".34"');
  const px = b.w - (w ? 16 : 24) - (w ? 16 : 18);
  return {
    cls: goneCls(s.gone, "dr3"),
    body: html`${drawing(b, defs, d, svg`<g transform=${`translate(${f(cx)} 0) scale(${flat} 1) translate(${f(-cx)} 0)`}>${unsafeSVG(box)}${icon === undefined ? nothing : glyph(t, icon, cx + (back ? z : 0), my - 19 * z, 24 * z, back ? ink : "#ffd98a")}${text}</g>`, over)}
      <div class="pad" style=${`padding:${w ? "0 8px 5px" : "0 12px 9px"}`}><div class="end row" style="justify-content:space-between;gap:4px"><div class="col sp">${words(w, called(t.name, px, sizes(w)[0]), said, px, boltColor(s))}</div><div style=${`color:${s.gone ? "#ffffff70" : s.jammed ? BAD : s.open || s.ajar ? OPEN : SHUT}`}>${t.symbol(s.gone ? "questionmark" : s.open ? "lock.open.fill" : "lock.fill", w ? 12 : 14)}</div></div></div>
      ${s.slides && !s.jammed ? html`<div class="dr3t" style=${`left:${f(cx + cw / 2)}px;width:${f(Math.min(b.w / 2 - cw / 2, 26))}px;top:${f(my - 8)}px`}>${t.symbol("chevron.compact.right", w ? 13 : 16)}</div>` : nothing}`,
  };
};

export const doorsLooks: LiveFamily = {
  stills: { streetdoor, drawbridge, housefront, keypins, zipper, doorhanger, fridgeajar, vaultbars, sunpatch, flowershutters, lightcrack, sleepyhouse, catflap, waxseal, moonshade, doorplan },
  // The app keeps these as pictures in a style too.
  pictures: ["housefront", "doorplan"],
  styles: `${DOORS_STYLES}
.k-doorhanger .dr3t{position:absolute;display:grid;place-items:center;color:#fff}.k-doorhanger .dr3t svg{filter:drop-shadow(0 1px 2px #0008)}${DOORS_SENSOR_STYLES}${DOORS_HOUSE_STYLES}`,
};
