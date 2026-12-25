// The stills of the new looks of the whole house: its front in the evening, its
// plan from above, a vault with a bar for each lock, and one wax seal. What
// stands open is read in doors-things.ts. See doors.ts.

import { type SVGTemplateResult, html, nothing, svg } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import type { LiveEntity } from "../../live-tiles.js";
import { shortDoors } from "../entries.js";
import { firstFit, inKey, line, sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, isGone } from "../kit.js";
import { doorOf } from "../lock.js";
import { BAD, OPEN, SHUT, ci, dk, drawing, f, glyph, goneCls, gr, hinge, ln, lt, paintOf, pan, po, rad, rc, rg, sizes, word } from "./doors-kit.js";
import { type House, type Stand, type Thing, brokenOf, frontOf, houseOf, isWhole, lineOf, sampleThing, sealWords, those, titleOf } from "./doors-things.js";

/** How a place in a picture of the house is drawn. `none`: no sensor is there,
 * or it does not answer, so it is a faint outline and never shut. */
type Slot = { is: "none" } | { is: Exclude<Stand, "unknown">; v?: number | undefined };
const NONE: Slot = { is: "none" };
const slotOf = (one: Thing | undefined): Slot => (one === undefined || (one.kind === "shade" ? one.v === undefined : one.stand === "unknown") ? NONE : { is: one.kind === "shade" ? "shut" : (one.stand as Exclude<Stand, "unknown">), v: one.v });
const isWindow = (one: Thing): boolean => one.kind === "window" || one.kind === "shade";

const SAMPLE_FRONT: House = { things: [sampleThing("window", "Bedroom window"), sampleThing("window", "Office window"), sampleThing("shade", "Bathroom shade", "unknown", 40), sampleThing("window", "Kitchen window", "open"), sampleThing("window", "Living room window"), sampleThing("lock", "Front Door"), sampleThing("garage", "Garage", "open")], others: false };
const SAMPLE_PLAN: House = { things: [sampleThing("window", "Living window"), sampleThing("window", "Side window"), sampleThing("window", "Kitchen window", "open"), sampleThing("window", "Bedroom window"), sampleThing("lock", "Front Door"), sampleThing("garage", "Garage", "open")], others: false };

// ── the house front ──────────────────────────────────────────────────────

interface Front { W: number; gy: number; main: readonly [number, number]; eave: number; ridge: number; up: readonly number[]; dn: readonly number[]; door: number; gar: readonly [number, number]; gdoor: readonly [number, number]; ww: number; wh: number; u1: number; d1: number }
const WIDE: Front = { W: 361, gy: 172, main: [34, 232], eave: 80, ridge: 22, up: [62, 121, 180], dn: [62, 180], door: 119, gar: [232, 328], gdoor: [243, 74], ww: 28, wh: 29, u1: 89, d1: 131 };
const SLIM: Front = { W: 198, gy: 92, main: [16, 122], eave: 40, ridge: 9, up: [25, 59, 93], dn: [25, 93], door: 61, gar: [122, 184], gdoor: [129, 46], ww: 20, wh: 17, u1: 45, d1: 69 };

const housefront: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const q = w ? SLIM : WIDE;
  const house = t.sample ? SAMPLE_FRONT : houseOf(t);
  const windows = house.things.filter(isWindow);
  const front = frontOf(house.things);
  const garage = house.things.find((one) => one.kind === "garage");
  const i = artId("hs");
  const K = b.w / q.W;
  const z = w ? 0.62 : 1;
  const gy = q.gy;
  const [wall, trim, roof, faint] = ["#77829f", "#c3cbdf", "#363d58", 'stroke="#ffffff" stroke-opacity=".34" stroke-width="1" stroke-dasharray="3 2.5"'];
  let g = rc(0, 0, q.W, b.h / K, `url(#${i}s)`);
  for (const [x, y, r] of [[20, 20, 0.8], [52, 9, 0.6], [262, 18, 0.9], [300, 40, 0.6], [336, 14, 0.8], [284, 64, 0.6], [14, 60, 0.6], [348, 58, 0.7], [246, 44, 0.5]] as const) g += ci((x * q.W) / 361, y * z, r, "#fff", 'opacity=".75"');
  const tree = (x: number, h: number, c: string) => `<path d="M${f(x)} ${f(gy - h)}c${f(h * 0.3)} ${f(h * 0.12)} ${f(h * 0.34)} ${f(h * 0.7)} ${f(h * 0.06)} ${f(h * 0.86)}v${f(h * 0.14)}h${f(-h * 0.12)}v${f(-h * 0.14)}c${f(-h * 0.28)} ${f(-h * 0.16)} ${f(-h * 0.24)} ${f(-h * 0.74)} ${f(h * 0.06)} ${f(-h * 0.86)}z" fill="${c}"/>`;
  g += `<path d="M0 ${f(gy - 16 * z)}Q${f(q.W * 0.2)} ${f(gy - 34 * z)} ${f(q.W * 0.5)} ${f(gy - 20 * z)}T${q.W} ${f(gy - 26 * z)}V${gy}H0z" fill="#34395f"/>` + tree(q.main[0] - 12 * z, 72 * z, "#252b49") + tree(q.gar[1] + 17 * z, 58 * z, "#252b49") + tree(q.gar[1] + 6 * z, 38 * z, "#2c3354");
  const [m0, m1] = q.main;
  const [g0, g1] = q.gar;
  // The garage has a wing of its own; with none the trees stand there.
  if (garage !== undefined) {
    const ge = gy - (w ? 34 : 58);
    g += rc(g0, ge, g1 - g0, gy - ge, `url(#${i}g)`) + po([[g0 - 2, ge], [g1 + 7 * z, ge], [g1 - 9 * z, ge - 22 * z], [g0 - 2, ge - 22 * z]], roof) + rc(g0, ge, g1 - g0 + 7 * z, 2.5 * z, "#1f2438");
  } else g += tree(g0 + 62 * z, 78 * z, "#252b49") + tree(g0 + 34 * z, 52 * z, "#2c3354");
  g += rc(m0 + 22 * z, q.ridge - 9 * z, 13 * z, 30 * z, "#6b6f88") + rc(m0 + 20 * z, q.ridge - 11 * z, 17 * z, 4 * z, "#8a8fa8") + rc(m0, q.eave, m1 - m0, gy - q.eave, `url(#${i}w)`) + po([[m0 - 9 * z, q.eave], [m1 + 9 * z, q.eave], [m1 - 30 * z, q.ridge], [m0 + 30 * z, q.ridge]], `url(#${i}r)`) + rc(m0 - 9 * z, q.eave, m1 - m0 + 18 * z, 3 * z, trim) + rc(m0, q.eave + 3 * z, m1 - m0, 3 * z, "#00000030");
  for (let y = q.ridge + 7 * z; y < q.eave - 3; y += 7 * z) {
    const at = (y - q.ridge) / (q.eave - q.ridge);
    g += ln(m0 + 30 * z - 39 * z * at, y, m1 - 30 * z + 39 * z * at, y, "#00000026");
  }
  const win = (x: number, y: number, s: Slot): string => {
    const [u, h] = [q.ww, q.wh];
    if (s.is === "none") return rc(x, y, u, h, "#00000014", 1.5 * z, faint);
    const open = s.is === "open";
    let r = rc(x - 2.5 * z, y - 2.5 * z, u + 5 * z, h + 5 * z, trim, 1.5 * z) + rc(x, y, u, h, open ? OPEN : "#263052", 0.5);
    if (!open) r += po([[x, y], [x + u * 0.55, y], [x, y + h * 0.7]], "#ffffff14") + rc(x + u / 2 - 0.9 * z, y, 1.8 * z, h, trim) + rc(x, y + h * 0.42, u, 1.6 * z, trim);
    // A shade hangs as far as it is down, and is never orange.
    if (s.v !== undefined && s.v < 98) {
      const c = (h * (100 - s.v)) / 100;
      r += rc(x, y, u, c, "#dccfb5") + rc(x, y + c - 2 * z, u, 2 * z, "#f6ecd6");
    }
    if (open) {
      r += ci(x + u / 2, y + h / 2, u * 1.5, `url(#${i}o)`);
      for (const [hx, side] of [[x, -1], [x + u, 1]] as const) {
        const P = hinge(hx, y, u / 2, h, rad(-58), side, 0.26);
        r += pan(P, 0, 0, 1, 1, "#fff1d2") + pan(P, 0.14, 0.06, 0.86, 0.94, "#8fa0d0") + pan(P, 0.14, 0.06, 0.86, 0.94, "#ffb34066");
      }
    }
    return r + rc(x - 4 * z, y + h + 2.5 * z, u + 8 * z, 2.5 * z, "#e6ebf7", 0.8);
  };
  g += q.up.map((x, n) => win(x, q.u1, slotOf(windows[n]))).join("") + q.dn.map((x, n) => win(x, q.d1, slotOf(windows[n + 3]))).join("");
  // The front door. Unlocked it shows a line of light.
  const dx = q.door;
  const [dw, dh] = [w ? 16 : 26, w ? 23 : 39];
  const de = slotOf(front);
  const ajar = de.is === "open" ? 1 : 0;
  if (de.is === "none") g += rc(dx, gy - dh, dw, dh, "#00000014", 1, faint);
  else {
    const P = hinge(dx, gy - dh, dw, dh, rad(ajar * 58 + (de.is === "unlocked" || de.is === "jammed" ? 9 : 0)));
    g += rc(dx - 3 * z, gy - dh - 3 * z, dw + 6 * z, dh + 3 * z, "#e6ebf7", 1) + rc(dx, gy - dh, dw, dh, "#ffc063") + pan(P, 0, 0, 1, 1, paintOf(t)) + pan(P, 0.2, 0.1, 0.8, 0.42, "#00000030") + pan(P, 0.2, 0.52, 0.8, 0.9, "#00000030") + ci(...P(0.86, 0.56), 1.3 * z, "#ffe2a0");
  }
  g += rc(dx - 7 * z, gy - dh - 6 * z, dw + 14 * z, 3.5 * z, roof, 1) + rc(dx - 6 * z, gy - 2 * z, dw + 12 * z, 3 * z, "#aab2c8");
  // The garage door, rolled up as it is open.
  const [gx, gw] = q.gdoor;
  const gh = w ? 25 : 42;
  const ga = slotOf(garage);
  const op = ga.is === "open" ? 1 : 0;
  let car: SVGTemplateResult | "" = "";
  let after = "";
  if (garage !== undefined && ga.is === "none") g += rc(gx, gy - gh, gw, gh, "#00000014", 1, faint);
  else if (garage !== undefined) {
    g += rc(gx - 3 * z, gy - gh - 3 * z, gw + 6 * z, gh + 3 * z, "#e6ebf7", 1) + rc(gx, gy - gh, gw, gh, op === 1 ? OPEN : "#2a2f45");
    const known = t.role("car")[0];
    if (op === 1 && (t.sample || known?.state === "home" || known?.state === "on")) car = glyph(t, "car.fill", gx + gw / 2, gy - gh * 0.4, gh * 0.86, "#5b3608");
    const ch = gh * (1 - op * 0.88);
    after += `<g clip-path="url(#${i}c)">`;
    for (let r = 0; r < 4; r++) {
      const y = gy - gh + ch - gh + (r * gh) / 4;
      after += rc(gx, y, gw, gh / 4 - 1.2 * z, "#dfe3ee") + [0, 1, 2, 3].map((c) => rc(gx + 4 * z + (c * (gw - 4 * z)) / 4, y + 2.5 * z, (gw - 4 * z) / 4 - 4 * z, gh / 4 - 6.5 * z, "#b9c0d3", 0.8)).join("");
    }
    after += "</g>";
  }
  after += rc(0, gy, q.W, b.h / K - gy, `url(#${i}d)`);
  if (garage !== undefined) after += po([[gx - 3, gy], [gx + gw + 3, gy], [gx + gw + 20 * z, gy + 44 * z], [gx - 18 * z, gy + 44 * z]], "#ffffff0d");
  if (op === 1) after += po([[gx, gy], [gx + gw, gy], [gx + gw + 16 * z, gy + 34 * z], [gx - 14 * z, gy + 34 * z]], `url(#${i}l)`);
  if (ajar === 1) after += po([[dx + dw * 0.4, gy], [dx + dw, gy], [dx + dw + 16 * z, gy + 30 * z], [dx + dw * 0.4, gy + 30 * z]], `url(#${i}l)`);
  const defs = gr(`${i}s`, [[0, "#131a3c"], [0.55, "#3f3f74"], [0.85, "#a06a82"]]) + gr(`${i}w`, [[0, lt(wall, 0.08)], [1, dk(wall, 0.2)]]) + gr(`${i}g`, [[0, dk(wall, 0.12)], [1, dk(wall, 0.3)]]) + gr(`${i}r`, [[0, "#444d6e"], [1, "#2c3350"]]) + rg(`${i}o`, [[0, OPEN, 0.6], [1, OPEN, 0]]) + gr(`${i}d`, [[0, "#2a3044"], [1, "#171a26"]]) + gr(`${i}l`, [[0, "#ffc063", 0.6], [1, "#ffc063", 0]]) + `<clipPath id="${i}c"><rect x="${gx}" y="${gy - gh}" width="${gw}" height="${gh}"/></clipPath>`;
  // What is open, by name: the watch has room for that alone.
  const px = b.w - (w ? 22 : 30);
  const [n, u] = sizes(w);
  const open = those(house, "open").length > 0;
  const wrong = lineOf(house, w ? 25 : 44);
  const title = firstFit(px, n, ...titleOf(house));
  const loud = open || those(house, "unlocked").length > 0;
  const under = wrong ?? (isWhole(house) ? "Every window and door" : "");
  const said = w
    ? line("nm ink", open ? wrong! : title, px, n, open ? `color:${OPEN}` : "")
    : html`${line("nm ink", title, px, n)}${under === "" ? nothing : line("sub ink", under, px, u, `color:${loud ? OPEN : "#ffffffb0"}`)}`;
  return { cls: "dr3", body: html`${drawing(b, defs, svg`<g transform=${`scale(${K.toFixed(4)})`}>${unsafeSVG(g)}${car === "" ? nothing : car}${unsafeSVG(after)}</g>`)}<div class="pad" style=${`padding:${w ? "8px 11px" : "11px 15px"}`}><div class="end">${said}</div></div>` };
};

// ── the plan from above ──────────────────────────────────────────────────

/** Which thing stands at a place: a window by its number, the front door, the
 * garage. */
type Spot = number | "front" | "garage";
interface Plan { W: number; H: number; walls: string; rooms: readonly { at: readonly [number, number]; wide: number; /** The largest letters on two lines. */ two?: number; of: readonly Spot[]; name: string }[]; ops: readonly { x: number; y: number; long: number; up?: true; spot: Spot }[] }
const PLAN: Plan = {
  W: 361, H: 158, walls: "M262 84V20H20V138H262M126 20V56M126 80V138M126 84H195M195 20V54M195 76V138M195 88H216M240 88H262M262 56H341V138H262V56",
  rooms: [{ at: [73, 79], wide: 96, of: [0, 1], name: "Living" }, { at: [160.5, 55], wide: 60, of: [2], name: "Kitchen" }, { at: [228.5, 55], wide: 58, of: [3], name: "Bedroom" }, { at: [228.5, 116], wide: 58, of: [], name: "Bath" }, { at: [301.5, 86], wide: 70, of: ["garage"], name: "Garage" }, { at: [162, 99], wide: 60, two: 9.5, of: ["front"], name: "Hall" }],
  ops: [{ x: 56, y: 20, long: 34, spot: 0 }, { x: 20, y: 64, long: 30, up: true, spot: 1 }, { x: 144.5, y: 20, long: 32, spot: 2 }, { x: 212.5, y: 20, long: 32, spot: 3 }, { x: 148, y: 138, long: 28, spot: "front" }, { x: 271, y: 138, long: 60, spot: "garage" }],
};
const PLAN_SLIM: Plan = {
  W: 198, H: 90, walls: "M14 14H140V90H14zM70 14V34M70 52V90M140 42H184V90H140",
  rooms: [{ at: [42, 54], wide: 44, of: [0, 1], name: "Living" }, { at: [106, 34], wide: 60, of: [2], name: "Kitchen" }, { at: [162, 57], wide: 34, of: ["garage"], name: "Car" }],
  ops: [{ x: 24, y: 14, long: 26, spot: 0 }, { x: 14, y: 40, long: 24, up: true, spot: 1 }, { x: 88, y: 14, long: 28, spot: 2 }, { x: 94, y: 90, long: 24, spot: "front" }, { x: 146, y: 90, long: 32, spot: "garage" }],
};

/** An opening in the wall, `l` long from its hinge at 0. */
function opening(kind: "window" | "door" | "garage", s: Slot, l: number, wall: number, up: boolean, w: boolean, lit: string): string {
  const open = s.is === "open";
  const none = s.is === "none";
  const c = open ? OPEN : "#eaf2fb";
  let h = rc(-0.5, -wall / 2 - 1, l + 1, wall + 2, "#17304a");
  if (kind === "window") {
    h += rc(0, -wall / 2 + 0.4, l, wall - 0.8, "none", 0, `stroke="${c}" stroke-width="1.2"`);
    if (!open) h += ln(0, 0, l, 0, c, 1.2);
    else for (const [x, side] of [[0, 1], [l, -1]] as const) {
      // Two leaves, out of the house.
      const R = l / 2;
      const a = rad(62);
      const out = up ? 1 : -1;
      const [ex, ey] = [x + side * R * Math.cos(a), out * R * Math.sin(a)];
      h += `<path d="M${x} 0L${f(x + side * R)} 0A${f(R)} ${f(R)} 0 0 ${side > 0 === out < 0 ? 0 : 1} ${f(ex)} ${f(ey)}z" fill="${OPEN}" opacity=".35"/>${ln(x, 0, ex, ey, c, 2.4, 'stroke-linecap="round"')}`;
    }
  } else if (kind === "door") {
    const a = rad(open ? 78 : 0);
    const loose = s.is === "unlocked" || s.is === "jammed";
    if (open) h += `<path d="M0 0L${l} 0A${l} ${l} 0 0 0 ${f(l * Math.cos(a))} ${f(-l * Math.sin(a))}z" fill="${OPEN}" opacity=".4"/>`;
    h += `<path d="M${l} 0A${l} ${l} 0 0 0 0 ${-l}" fill="none" stroke="${open || loose ? OPEN : c}" stroke-opacity="${loose ? 0.95 : 0.45}"${loose ? ' stroke-width="1.4"' : ""} stroke-dasharray="2 3"/>${ln(0, 0, l * Math.cos(a), -l * Math.sin(a), c, 3, 'stroke-linecap="round"')}`;
  } else if (open) {
    const dp = w ? 18 : 28;
    h += rc(1, -dp - wall / 2, l - 2, dp, `url(#${lit})`) + rc(1, -dp - wall / 2, l - 2, dp, "none", 0, `stroke="${OPEN}" stroke-width="1.3" stroke-dasharray="4 3"`) + ln(0, 0, l, 0, OPEN, 1.6);
  } else h += rc(0, -1.2, l, 2.4, "#eaf2fb") + [0, 1, 2, 3, 4].map((j) => ln((j * l) / 4, -3, (j * l) / 4, 3, "#eaf2fb", 1, 'opacity=".7"')).join("");
  // Never as shut where nobody knows.
  return none ? `${rc(-0.5, -wall / 2 - 1, l + 1, wall + 2, "#17304a")}<g opacity=".34">${h}</g>` : h;
}

/** The home's own map is not among what a still knows: the ready-made house
 * stands for it. */
const doorplan: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const q = w ? PLAN_SLIM : PLAN;
  const house = t.sample ? SAMPLE_PLAN : houseOf(t);
  const windows = house.things.filter(isWindow);
  const at = (spot: Spot): Thing | undefined => (spot === "front" ? frontOf(house.things) : spot === "garage" ? house.things.find((one) => one.kind === "garage") : windows[spot]);
  const i = artId("pl");
  const wall = w ? 4 : 5;
  const step = w ? 9 : 12;
  let g = "";
  for (let x = step; x < b.w; x += step) for (let y = step; y < b.h; y += step) g += ci(x, y, 0.6, "#ffffff", 'opacity=".13"');
  const dy = Math.max(w ? 3 : 4, (b.h - (w ? 32 : 27) - q.H) / 2);
  g += `<g transform="translate(${f((b.w - q.W) / 2)} ${f(dy)})"><path d="${q.walls}" fill="none" stroke="#eaf2fb" stroke-width="${wall}" stroke-linejoin="miter"/>`;
  for (const { x, y, long, up, spot } of q.ops) g += `<g transform="translate(${x} ${y}) rotate(${up === true ? 90 : 0})">${opening(typeof spot === "number" ? "window" : spot === "front" ? "door" : "garage", slotOf(at(spot)), long, wall, up === true, w, `${i}l`)}</g>`;
  g += "</g>";
  // A room has the name of the area of what is in it, on two lines at most.
  const names = q.rooms.flatMap((room) => {
    const name = t.sample ? room.name : room.of.map(at).map((one) => (one?.entity === undefined ? undefined : t.roomOf(one.entity))).find((one) => one !== undefined);
    if (name === undefined) return [];
    const key = inKey(name, room.wide, 12, 10.5, room.two ?? 11);
    const lines = key.size < 8.5 ? [wholeWords(name, room.wide, 8.5)] : key.lines;
    const size = key.size < 8.5 ? sizeFor(lines[0]!, room.wide, 11, 7) : key.size;
    return lines.map((one, j) => word((b.w - q.W) / 2 + room.at[0], dy + room.at[1] + 4 + (j - (lines.length - 1) / 2) * size * 1.12, one, size, "#a9c3dc", "middle"));
  });
  const [n, u] = sizes(w);
  const px = b.w - (w ? 24 : 36);
  // Fewer names before the words after them are left out.
  const lines = [38, 30, 22, 0].map((most) => lineOf(house, most));
  const wrong = lines.find((one) => one === undefined || wordsWidth(one, 10.5) <= px * 0.6) ?? lines.at(-1);
  const loud = those(house, "open").length > 0 || those(house, "unlocked").length > 0;
  const area = t.option("area");
  const floor = t.own ?? (t.sample ? "Ground floor" : typeof area === "string" ? t.areaName(area) : undefined) ?? "Home";
  // The title may take its short form, so that the names beside it stay whole.
  const titles = titleOf(house);
  const under = w ? "" : wrong ?? floor;
  const title = firstFit(px - (under === "" ? 0 : 9 + Math.min(px * 0.55, wordsWidth(under, u))), n, ...titles);
  const room = px - wordsWidth(title, n) - 9;
  return { cls: "dr3", body: html`${drawing(b, gr(`${i}l`, [[0, OPEN, 0.12], [1, OPEN, 0.42]]), g, ...names)}<div class="pad" style=${`padding:${w ? "7px 12px" : "10px 18px"}`}><div class="end row" style="gap:9px;align-items:baseline"><div class="nm" style=${`flex:none;max-width:100%${wordsWidth(title, n) > px ? `;font-size:${sizeFor(title, px, n)}px` : ""}`}>${title}</div>${under === "" ? nothing : line("sub sp", under, room, u, `color:${loud ? OPEN : "#ffffffa8"}`)}</div></div>` };
};

// ── the vault ────────────────────────────────────────────────────────────

interface Bar { name: string; word: string; k: number; bad: boolean; gone: boolean; open: boolean; cover: boolean }
const MOST = 4;

function barsOf(t: LiveDraw): { bars: Bar[]; others: boolean } {
  if (t.sample) return { others: false, bars: ["Front Door", "Back Door", "Shed", "Side"].map((name) => ({ name, word: name === "Shed" ? "Unlocked" : "", k: name === "Shed" ? 1 : 0, bad: false, gone: false, open: name === "Shed", cover: false })) };
  const own = t.role("locks").filter((one) => /^(lock|cover)\./.test(one.entity_id));
  const names = shortDoors(own.map(t.nameOf));
  return {
    others: t.leftOut("locks"),
    bars: own.map((one: LiveEntity, i): Bar => {
      const cover = one.entity_id.startsWith("cover.");
      const s = doorOf(one.state, cover ? "gate" : "lock", false);
      const bad = s.words === "Jammed";
      return { name: own.length > 1 && t.box.watch ? names[i]! : t.nameOf(one), word: isGone(one) ? (one.state === "unknown" ? "Not known" : "No answer") : !s.open && !s.busy && !bad ? "" : s.words, k: s.gone ? 0 : bad || s.busy ? 0.5 : s.open ? 1 : 0, bad, gone: s.gone, open: s.open, cover };
    }),
  };
}

const vaultbars: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { bars: all } = barsOf(t);
  // What is not locked comes first, and the last bar says how many more.
  const rank = (one: Bar) => (one.open || one.bad ? 0 : one.gone ? 1 : 2);
  const shown = all.length <= MOST ? all : [...all].sort((x, y) => rank(x) - rank(y)).slice(0, MOST - 1);
  const rest = all.length > MOST ? [...all].sort((x, y) => rank(x) - rank(y)).slice(MOST - 1) : [];
  const L: Bar[] = [...shown, ...(rest.length > 0 ? [{ name: `${rest.length} more`, word: rest.some((one) => one.open) ? "Unlocked" : "", k: rest.some((one) => one.open) ? 1 : 0, bad: false, gone: rest.every((one) => one.gone), open: false, cover: false }] : []), ...(all.length === 0 ? [{ name: "No locks here", word: "", k: 0, bad: false, gone: true, open: false, cover: false }] : [])];
  const open = all.filter((one) => one.open).length;
  const i = artId("va");
  const H = b.h;
  const R = Math.min(w ? 27 : 46, H / 2 - (w ? 16 : 13));
  const cx = w ? 35 : 61;
  const cy = w ? H / 2 - 7 : H / 2;
  const x0 = w ? 82 : 140;
  const fx = b.w - (w ? 20 : 40);
  const mv = w ? 17 : 34;
  const gap = w ? 4 : 7;
  const p = Math.min((H - 2 * (w ? 9 : 15)) / L.length, (w ? 28 : 34) + gap);
  const m = (H - p * L.length) / 2;
  const rh = p - gap;
  let g = rc(0, 0, b.w, H, `url(#${i}b)`);
  for (let y = 2; y < H; y += 3) g += ln(0, y, b.w, y, "#ffffff", 0.6, 'opacity=".025"');
  // The frame the bars go into.
  g += rc(fx, 0, b.w - fx, H, `url(#${i}f)`) + rc(fx, 0, 1.5, H, "#ffffff40") + rc(x0 - (w ? 10 : 16), 0, w ? 6 : 9, H, "#00000040");
  const texts: SVGTemplateResult[] = [];
  L.forEach((one, j) => {
    const y = m + j * p + gap / 2;
    const xe = fx + (w ? 10 : 21) - one.k * mv;
    g += rc(fx - 1, y - 2, w ? 13 : 26, rh + 4, "#0b0c0f", 3);
    if (one.k > 0) g += rc(fx - mv + (w ? 8 : 16), y, mv + (w ? 2 : 8), rh, one.bad ? "#e5483b" : "#ff9f0a", 2, 'opacity=".95"') + rc(fx - mv + (w ? 8 : 16), y, mv + (w ? 2 : 8), rh, `url(#${i}o)`, 2);
    g += rc(x0 - 8, y + 3, xe - x0 + 8, rh, "#00000060", 5) + rc(x0 - 8, y, xe - x0 + 8, rh, one.gone ? "#7d828d" : `url(#${i}r)`, w ? 3 : 5) + rc(xe - (w ? 4 : 7), y, w ? 4 : 7, rh, "#ffffff30", w ? 2 : 4);
    const said = w ? "" : one.word;
    const small = Math.min(12.5, rh * 0.72);
    const wide = said === "" ? 0 : wordsWidth(said, small) + 10;
    if (said !== "") texts.push(word(xe - 13, y + rh / 2 + 4.5, said, small, one.gone ? "#23262d" : one.bad ? "#9c1c12" : "#8a4300", "end"));
    const px = xe - x0 - (w ? 8 : 21) - wide;
    const name = wholeWords(one.name, px, w ? 10 : 11);
    texts.push(word(x0 + (w ? 2 : 8), y + rh / 2 + (w ? 4.3 : 5), name, sizeFor(name, px, Math.min(w ? 12.5 : 14.5, rh * 0.82)), "#1b1e25"));
  });
  g += rc(x0 - (w ? 12 : 19), 0, w ? 9 : 13, H, `url(#${i}f)`) + rc(x0 - (w ? 4 : 7), 0, 1, H, "#00000070");
  // The wheel, which turns with every bar that is out.
  g += ci(cx, cy + 3, R + 3, "#00000055") + `<g transform="rotate(${open * -38} ${f(cx)} ${f(cy)})">`;
  const long = R + (w ? 3 : 5);
  for (let j = 0; j < 5; j++) {
    const a = rad(j * 72 - 90);
    const [c, q] = [Math.cos(a), Math.sin(a)];
    g += ln(cx, cy, cx + c * long, cy + q * long, "#8f96a4", w ? 5 : 8, 'stroke-linecap="round"') + ln(cx - q * 1.5, cy + c * 1.5, cx + c * R - q * 1.5, cy + q * R + c * 1.5, "#e9ecf2", w ? 1.2 : 2) + ci(cx + c * long, cy + q * long, w ? 4 : 6.5, `url(#${i}k)`);
  }
  g += ci(cx, cy, R * 0.78, "none", `stroke="url(#${i}w)" stroke-width="${w ? 6 : 9}"`) + ci(cx, cy, R * 0.78 - (w ? 3 : 4.5), "none", 'stroke="#ffffff" stroke-opacity=".35" stroke-width=".8"') + "</g>" + ci(cx, cy, w ? 13 : 20, `url(#${i}k)`) + ci(cx, cy, w ? 10.5 : 16, "#191b21");
  // Green only when every one of them is known and locked.
  const lost = all.length === 0 || all.some((one) => one.gone);
  const jam = all.some((one) => one.bad);
  const mark = glyph(t, jam && open === 0 ? "exclamationmark" : open > 0 ? "lock.open.fill" : lost ? "questionmark" : "lock.fill", cx, cy, w ? 12 : 18, jam ? BAD : open > 0 || all.some((one) => one.k > 0) ? OPEN : lost ? "#ffffff90" : SHUT);
  const defs = gr(`${i}b`, [[0, "#444a56"], [1, "#23262d"]], 'x2=".4" y2="1"') + gr(`${i}f`, [[0, "#7b828f"], [0.5, "#5a606c"], [1, "#3b404a"]], 'x2="1" y2=".3"') + gr(`${i}r`, [[0, "#fdfdff"], [0.35, "#c9ced8"], [0.75, "#8b92a0"], [1, "#b4bac6"]]) + gr(`${i}o`, [[0, "#000000", 0.56], [0.4, "#000000", 0], [1, "#000000", 0.38]]) + gr(`${i}w`, [[0, "#f4f6fa"], [0.5, "#9aa1af"], [1, "#5f6572"]], 'x2=".7" y2="1"') + rg(`${i}k`, [[0, "#fbfcfe"], [1, "#868d9b"]], 'cx=".35" cy=".3"');
  // On the watch one word under the wheel, never "Locked" where one is not known.
  const locks = all.some((one) => !one.cover);
  const under = all.length === 0 ? "No locks" : open > 0 ? `${open} open` : jam ? "Jammed" : lost ? "Not known" : all.some((one) => one.k > 0) ? (locks ? "Locking" : "Closing") : locks ? "Locked" : "Closed";
  return { cls: "dr3", body: html`${drawing(b, defs, g, ...texts, mark)}${w ? html`<div class="pad" style=${`padding:0 0 7px;width:${x0 - 12}px`}><div class="end" style="text-align:center">${line("nm", under, x0 - 16, 13)}</div></div>` : nothing}` };
};

// ── one seal for every door ──────────────────────────────────────────────

const waxseal: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const house: House = t.sample ? { things: [], others: false } : houseOf(t);
  const none = !t.sample && house.things.length === 0;
  const whole = t.sample || isWhole(house);
  const i = artId("se");
  const H = b.h;
  const cx = b.w / 2;
  // It ends over the words.
  const cy = w ? Math.min(H * 0.42, (H - 20) / 2) : H * 0.44;
  const R = Math.min(w ? 23 : 29, (H - 24) * 0.36);
  let g = rc(0, 0, b.w, H, `url(#${i}p)`) + `<path d="M0 ${f(H)}L${f(cx - 14)} ${f(cy - 6)}M${f(b.w)} ${f(H)}L${f(cx + 14)} ${f(cy - 6)}" stroke="#a48c68" stroke-opacity=".55" fill="none"/><path d="M0 0H${f(b.w)}L${f(cx + 10)} ${f(cy + 2)}q-10 8 -20 0z" fill="#00000022" transform="translate(0 4)"/><path d="M0 0H${f(b.w)}L${f(cx + 10)} ${f(cy + 2)}q-10 8 -20 0z" fill="url(#${i}f)"/><path d="M0 0L${f(cx - 10)} ${f(cy + 2)}q10 8 20 0L${f(b.w)} 0" stroke="#fffaf0" stroke-opacity=".9" fill="none"/>`;
  // The wax: a poured edge, a pressed middle, a house in it.
  let d = "";
  for (let j = 0; j <= 60; j++) {
    const a = (j / 60) * 2 * Math.PI;
    const r = R * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 5 + 2.2) + 0.02 * Math.sin(a * 8));
    d += `${j > 0 ? "L" : "M"}${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
  }
  d += "z";
  const wax = () => svg`${unsafeSVG(`<path d="${d}" fill="#00000050" transform="translate(1.5 3.5)"/><path d="${d}" fill="url(#${i}w)"/><path d="${d}" fill="none" stroke="#ff9c86" stroke-opacity=".45" stroke-width="1"/>${ci(cx, cy, R * 0.72, "#7c1717")}${ci(cx, cy + 1.2, R * 0.72, `url(#${i}q)`)}${ci(cx, cy, R * 0.72, "none", 'stroke="#5c0f10" stroke-opacity=".7" stroke-width="1"')}`)}${glyph(t, "house.fill", cx, cy + 1.3, R * 0.78, "#ff9a86", 0.55)}${glyph(t, "house.fill", cx, cy, R * 0.78, "#6d1213")}${unsafeSVG(`<path d="M${f(cx - R * 0.62)} ${f(cy - R * 0.6)}Q${f(cx - R * 0.1)} ${f(cy - R * 1.05)} ${f(cx + R * 0.42)} ${f(cy - R * 0.76)}" stroke="#ffd3c6" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".75"/>`)}`;
  const crack = [[0.02, -1.3], [0.03, -0.86], [-0.07, -0.6], [0.05, -0.36], [-0.03, -0.08], [0.09, 0.16], [-0.05, 0.46], [0.04, 0.72], [-0.02, 1.4]].map(([x, y]) => `${f(cx + x! * R)} ${f(cy + y! * R)}`).join("L");
  const half = (e: number) => `M${crack}L${f(cx + e * R * 2)} ${f(cy + R * 2)}L${f(cx + e * R * 2)} ${f(cy - R * 2)}z`;
  const seal = none ? [] : whole ? [wax()] : [-1, 1].map((e) => svg`<g transform=${`translate(${f(e * (w ? 4 : 5))} ${e > 0 ? 3 : 0}) rotate(${e * 7} ${f(cx)} ${f(cy + R)})`}><g clip-path=${`url(#${i}${e > 0 ? "b" : "a"})`}>${wax()}</g></g>`);
  const defs = gr(`${i}p`, [[0, "#efe3cb"], [1, "#d9c6a2"]]) + gr(`${i}f`, [[0, "#e6d6b8"], [1, "#f6ecd8"]]) + gr(`${i}w`, [[0, "#e4533f"], [0.5, "#b22a26"], [1, "#85181a"]], 'x2=".5" y2="1"') + gr(`${i}q`, [[0, "#94201f"], [1, "#c4392f"]]) + `<clipPath id="${i}a"><path d="${half(-1)}"/></clipPath><clipPath id="${i}b"><path d="${half(1)}"/></clipPath>`;
  const px = b.w - (w ? 22 : 26);
  const [n] = sizes(w);
  const said = t.sample ? ["Sealed at 9:12 PM"] : sealWords(house);
  // A little smaller before it is said in fewer words.
  const title = said.find((one) => wordsWidth(one, n * 0.9) <= px) ?? said.at(-1)!;
  const lost = !none && !whole && brokenOf(house).every((one) => one.stand === "unknown");
  return { cls: goneCls(lost, "dr3"), body: html`${drawing(b, defs, g, ...seal)}<div class="pad" style=${`padding:${w ? "7px 11px" : "10px 13px"}`}><div class="end" style="text-align:center">${line("nm", title, px, n, whole || none ? "" : `color:${lost ? "#2b2b2b" : "#9c3510"}`)}</div></div>` };
};

export { doorplan, housefront, vaultbars, waxseal };

export const DOORS_HOUSE_STYLES = `
.k-doorplan,.wx .k-doorplan,.solid .k-doorplan{background:linear-gradient(160deg,#1d3a56,#12263c)}
.k-waxseal .nm{color:#3a2a1c}`;
