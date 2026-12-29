// The still of a stadium's scoreboard: painted steel, stencilled words and
// light bulbs (53B). The app's is LiveStadiumBoard.swift.

import { type SVGTemplateResult, nothing, svg } from "lit";
import { sizeFor, wordsWidth } from "../fit.js";
import { type LiveStill, artId, grown } from "../kit.js";
import { type Clock, type Game, type Team, gameIn } from "./play-game.js";
import { drawing, f1, lg, raw, rg, rnd, ro } from "./play-kit.js";

// ── letters of bulbs ─────────────────────────────────────────────────────

/** Seven rows; a column is two hex figures, its top bulb the lowest bit. */
const TALL: Readonly<Record<string, string>> = {
  0: "3e4141413e", 1: "00427f4000", 2: "4261514946", 3: "2241494936", 4: "1814127f10", 5: "2745454539", 6: "3c4a494930", 7: "0171090503", 8: "3649494936", 9: "064949291e",
  A: "7e1111117e", B: "7f49494936", C: "3e41414122", D: "7f4141413e", E: "7f49494941", F: "7f09090901", G: "3e4149497a", H: "7f0808087f", I: "417f41", J: "2040413f01", K: "7f08142241", L: "7f40404040",
  M: "7f020c027f", N: "7f0408107f", O: "3e4141413e", P: "7f09090906", Q: "3e4151215e", R: "7f09192946", S: "4649494931", T: "01017f0101", U: "3f4040403f", V: "1f2040201f", W: "3f4038403f", X: "6314081463",
  Y: "0304780403", Z: "6151494543", ":": "14", ".": "40", " ": "0000", "'": "07", "-": "080808", "+": "081c08", "/": "601c03", ",": "4020",
};
/** Five rows for the watch: its bulbs would be only dots otherwise. */
const SHORT: Readonly<Record<string, string>> = {
  0: "1f111f", 1: "121f10", 2: "1d1517", 3: "15151f", 4: "07041f", 5: "17151d", 6: "1f151d", 7: "01011f", 8: "1f151f", 9: "17151f",
  A: "1e05051e", B: "1f15150a", C: "0e111111", D: "1f11110e", E: "1f151511", F: "1f050501", G: "0e11151d", H: "1f04041f", I: "111f11", J: "0810110f", K: "1f040a11", L: "1f101010", M: "1f0204021f", N: "1f02041f",
  O: "0e11110e", P: "1f050502", Q: "0e11191e", R: "1f050d12", S: "12151509", T: "011f01", U: "0f10100f", V: "0708100807", W: "1f0804081f", X: "1b04041b", Y: "031c03", Z: "19151513",
  ":": "0a", ".": "10", " ": "0000", "'": "03", "-": "040404", "+": "040e04", "/": "180403", ",": "1008",
};
export type BulbRows = 7 | 5;
/** As the board can write it: "ö" is an "O". */
const plain = (words: string): string => words.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/\u2019/g, "'");
/** One dark column between letters. A sign there is none of is a space. */
export function bulbColumns(words: string, rows: BulbRows): number[] {
  const letters = rows === 7 ? TALL : SHORT;
  return [...plain(words)].flatMap((c, i) => {
    const own = (letters[c] ?? "0000").match(/../g)!.map((two) => parseInt(two, 16));
    return i === 0 ? own : [0, ...own];
  });
}
const fill = (list: number[], n: number): number[] => [...list, ...Array<number>(Math.max(0, n - list.length)).fill(0)];
const zeros = (n: number): number[] => Array<number>(Math.max(0, n)).fill(0);
/** One figure alone stands in the middle of its field, more at the right. */
const inField = (words: string, n: number, rows: BulbRows): number[] => {
  const own = bulbColumns(words, rows);
  return fill([...zeros(words.length === 1 ? (n - own.length) >> 1 : n - own.length), ...own.slice(-n)], n);
};
const inMiddle = (words: string, n: number, rows: BulbRows): number[] => {
  const own = bulbColumns(words, rows);
  return fill([...zeros((n - own.length) >> 1), ...own.slice(0, n)], n);
};

/** The clock's own text, or as much of it as the bulbs have room for: "TOP 6"
 * for "Top 6th", "HALF" for "Halftime", else "LIVE". */
export function bulbSign(clock: Clock | undefined, rows: BulbRows, n: number): string {
  if (clock === undefined) return "LIVE";
  const words = clock.text.toUpperCase();
  const tries = [words];
  const set = /^(\d)(?:ST|ND|RD|TH) SET$/.exec(words);
  if (set !== null) tries.push(`SET ${set[1]}`);
  tries.push(words.replace(/(\d)(?:ST|ND|RD|TH)\b/g, "$1"));
  const round = /^R\d+, (\d+:\d\d)$/.exec(words);
  if (round !== null) tries.push(round[1]!);
  if (words.startsWith("HALF")) tries.push("HALF");
  const inning = /^(TOP|BOTTOM|BOT|MIDDLE|MID|END) (\d+)(?:ST|ND|RD|TH)$/.exec(words);
  if (inning !== null) tries.push(`${inning[1]!.slice(0, 3)} ${inning[2]}`);
  const letters = rows === 7 ? TALL : SHORT;
  return tries.find((one) => [...one].every((c) => letters[c] !== undefined) && bulbColumns(one, rows).length <= n) ?? "LIVE";
}

// ── the parts ────────────────────────────────────────────────────────────

/** The two bulbs of a size, and a pattern of those that are off. */
function bulbDefs(id: string, p: number, x: number, y: number): string {
  const r = p * 0.4;
  const fine = p > 4;
  const wire = `M${f1(-r * 0.5)} ${f1(r * 0.42)}L${f1(-r * 0.34)} ${f1(-r * 0.24)}Q${f1(-r * 0.17)} ${f1(r * 0.18)} 0 ${f1(-r * 0.24)}T${f1(r * 0.34)} ${f1(-r * 0.24)}L${f1(r * 0.5)} ${f1(r * 0.42)}`;
  const arc = `M${(p / 2 - r * 0.5).toFixed(2)} ${(p / 2 - r * 0.12).toFixed(2)}a${(r * 0.52).toFixed(2)} ${(r * 0.52).toFixed(2)} 0 0 1 ${(r * 0.42).toFixed(2)} ${(-r * 0.42).toFixed(2)}`;
  return `<pattern id="${id}p" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${p.toFixed(3)}" height="${p.toFixed(3)}" patternUnits="userSpaceOnUse"><circle cx="${(p / 2).toFixed(2)}" cy="${(p / 2).toFixed(2)}" r="${(r * 1.08).toFixed(2)}" fill="#050807"/><circle cx="${(p / 2).toFixed(2)}" cy="${(p / 2).toFixed(2)}" r="${(r * 0.86).toFixed(2)}" fill="url(#${id}f)"/>${fine ? `<path d="${arc}" stroke="#dff5e6" stroke-opacity=".5" stroke-width="${(p * 0.085).toFixed(2)}" fill="none" stroke-linecap="round"/>` : ""}</pattern>
${ro(`${id}f`, 0.38, 0.32, 0.8, [0, "#4a5b51"], [0.6, "#26332c"], [1, "#151d19"])}${ro(`${id}h`, 0.5, 0.5, 0.5, [0, "#ffb43c", 0.75], [0.42, "#ff9a26", 0.34], [1, "#ff8a14", 0])}${ro(`${id}g`, 0.5, 0.46, 0.55, [0, "#fff3c4"], [0.42, "#ffd773"], [0.8, "#ffab35"], [1, "#d9731a"])}
<g id="${id}"><circle r="${(p * 1.15).toFixed(2)}" fill="url(#${id}h)"/><circle r="${r.toFixed(2)}" fill="url(#${id}g)"/>${fine ? `<path d="${wire}" stroke="#fff" stroke-width="${(p * 0.1).toFixed(2)}" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="${wire}" stroke="#b34f0c" stroke-opacity=".45" stroke-width="${(p * 0.035).toFixed(2)}" transform="translate(0 ${(p * 0.07).toFixed(2)})" fill="none"/>` : ""}</g>`;
}
interface Field { id: string; x: number; y: number; n: number; rows: BulbRows; p: number }
const wide = (f: Field): number => f.n * f.p + 6;
const high = (f: Field): number => f.rows * f.p + 6;
/** A sunk field and its bulbs, those of `on` lit. */
function field(f: Field, on: readonly number[], r: number): string {
  const [w, h] = [wide(f), high(f)];
  let lit = "";
  on.forEach((column, c) => {
    for (let y = 0; y < f.rows; y++) if ((column >> y) & 1) lit += `<use href="#${f.id}" x="${(f.x + 3 + (c + 0.5) * f.p).toFixed(2)}" y="${(f.y + 3 + (y + 0.5) * f.p).toFixed(2)}"/>`;
  });
  return `<rect x="${f1(f.x)}" y="${f1(f.y + 1.2)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="#8fc7a6" opacity=".4"/><rect x="${f1(f.x)}" y="${f1(f.y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="#0b120f"/><path d="M${f1(f.x + r)} ${f1(f.y + 1.5)}H${f1(f.x + w - r)}" stroke="#000" stroke-width="3" opacity=".7"/><rect x="${f1(f.x + 0.5)}" y="${f1(f.y + 0.5)}" width="${f1(w - 1)}" height="${f1(h - 1)}" rx="${r}" fill="none" stroke="#000" stroke-opacity=".7"/>
<rect x="${(f.x + 3).toFixed(2)}" y="${(f.y + 3).toFixed(2)}" width="${(f.n * f.p).toFixed(2)}" height="${(f.rows * f.p).toFixed(2)}" fill="url(#${f.id}p)"/>${lit}`;
}

const cell = (c: string, z: number, k: number): number => z * k * (c === "I" ? 0.62 : 1);
/** Heavy capitals, each cut by a bridge as paint through a stencil has it. */
function stencil(words: string, cx: number, y: number, size: number, room = Infinity, k = 0.86): SVGTemplateResult | typeof nothing {
  const letters = [...words.toUpperCase()];
  if (letters.length === 0) return nothing;
  const own = letters.reduce((sum, c) => sum + cell(c, size, k), 0);
  const z = own > room ? (size * room) / own : size;
  const id = artId("sbs");
  let x = cx - letters.reduce((sum, c) => sum + cell(c, z, k), 0) / 2;
  const [x0, w] = [x, letters.reduce((sum, c) => sum + cell(c, z, k), 0)];
  const at = letters.map((c) => { const middle = x + cell(c, z, k) / 2; x += cell(c, z, k); return { c, middle }; });
  const cuts = at.map(({ c, middle }) => (c === " " ? "" : "ITY1".includes(c) ? `<rect x="${f1(middle - z * 0.45)}" y="${f1(y - z * 0.42)}" width="${f1(z * 0.9)}" height="${f1(z * 0.095)}"/>` : `<rect x="${f1(middle - z * 0.05)}" y="${f1(y - z)}" width="${f1(z * 0.1)}" height="${f1(z * 1.2)}"/>`)).join("");
  return svg`${raw(`<mask id="${id}" maskUnits="userSpaceOnUse" x="${f1(x0 - z)}" y="${f1(y - z * 1.1)}" width="${f1(w + 2 * z)}" height="${f1(z * 1.4)}"><rect x="${f1(x0 - z)}" y="${f1(y - z * 1.1)}" width="${f1(w + 2 * z)}" height="${f1(z * 1.4)}" fill="#fff"/><g fill="#000">${cuts}</g></mask>`)}
    <g mask=${`url(#${id})`} class="sbt" fill="#efe7d2">${at.map(({ c, middle }) => svg`<text x=${f1(middle)} y=${f1(y)} font-size=${f1(z)}>${c}</text>`)}</g>`;
}

/** A painted plate on two hooks, with the first of the words that is not too
 * small on it. */
function plate(x: number, y: number, w: number, h: number, words: readonly string[], color: string, size: number): SVGTemplateResult {
  const own = (one: string) => sizeFor(one, w - 12, size, 5);
  const text = words.find((one) => own(one) >= size * 0.72) ?? words[words.length - 1]!;
  const z = own(text);
  return svg`${raw(`<path d="M${f1(x + 11)} ${f1(y - 6)}v9M${f1(x + w - 11)} ${f1(y - 6)}v9" stroke="#c9cfc9" stroke-width="1.4"/><rect x="${f1(x + 1)}" y="${f1(y + 3)}" width="${f1(w)}" height="${f1(h)}" rx="3" fill="#02100a" opacity=".5"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="3" fill="#efe7d2"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h * 0.45)}" rx="3" fill="#fff" opacity=".4"/><rect x="${f1(x + 2.2)}" y="${f1(y + 2.2)}" width="${f1(w - 4.4)}" height="${f1(h - 4.4)}" rx="1.5" fill="none" stroke="${color}" stroke-width="1.1" opacity=".75"/>`)}<text x=${f1(x + w / 2)} y=${f1(y + h / 2 + z * 0.36)} font-size=${f1(z)} fill=${color} class="sbt" letter-spacing=".05em">${text}</text>`;
}

const lamp = (id: string, x: number, y: number, r: number, on: boolean): string =>
  `<circle cx="${f1(x)}" cy="${f1(y + 0.8)}" r="${f1(r * 1.35)}" fill="#8fc7a6" opacity=".35"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.35)}" fill="#0a100d"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#${id}f)"/>${on ? `<use href="#${id}l" transform="translate(${f1(x)} ${f1(y)}) scale(${(r / 4).toFixed(2)})"/>` : ""}`;
const rivet = (x: number, y: number, r: number): string =>
  `<circle cx="${f1(x + 0.5)}" cy="${f1(y + 1)}" r="${r}" fill="#04110b" opacity=".6"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="#2c654a"/><circle cx="${f1(x - r * 0.25)}" cy="${f1(y - r * 0.35)}" r="${f1(r * 0.42)}" fill="#a5cfb7" opacity=".8"/>`;

function steel(W: number, H: number, id: string, w: boolean, large: boolean, round: number): { defs: string; art: string } {
  const n = w ? 2 : Math.max(2, Math.round(W / 92));
  let seams = "";
  for (let i = 1; i < n; i++) seams += `<path d="M${f1((i * W) / n)} 0V${f1(H)}" stroke="#03120b" stroke-opacity=".5" stroke-width="1.2"/><path d="M${f1((i * W) / n + 1.1)} 0V${f1(H)}" stroke="#9fd0b4" stroke-opacity=".2"/>`;
  let [rain, chips] = ["", ""];
  if (!w) {
    for (let i = 0; i < 9; i++) {
      rain += `<path d="M${f1(10 + rnd(i + 200) * (W - 20))} 0V${f1(H * (0.3 + rnd(i + 90) * 0.6))}" stroke="#07261a" stroke-opacity="${(0.1 + rnd(i + 20) * 0.12).toFixed(2)}" stroke-width="${f1(2 + rnd(i + 60) * 7)}"/>`;
      const [x, y, a] = [rnd(i + 3) * W, rnd(i + 40) > 0.5 ? 2 + rnd(i + 9) * 5 : H - 2 - rnd(i + 9) * 6, 2 + rnd(i + 70) * 5];
      chips += `M${f1(x)} ${f1(y)}l${f1(a)} ${f1(-1 - rnd(i) * 1.4)}l${f1(a * 0.7)} 1.5l${f1(-a * 0.8)} 1.6z`;
    }
  }
  const at = [[9, 9], [W - 9, 9], [9, H - 9], [W - 9, H - 9], ...(large ? [[W / 4, 8], [(W * 3) / 4, 8], [W / 4, H - 8], [(W * 3) / 4, H - 8]] : [])] as [number, number][];
  return {
    defs: `${lg(`${id}s`, [0, "#3f8a65"], [0.12, "#2b6a4b"], [0.6, "#1b4d36"], [1, "#103425"])}${rg(`${id}y`, W / 2, -H * 0.2, W * 0.62, [0, "#eaffe0", 0.34], [0.5, "#d8f5d0", 0.1], [1, "#fff", 0])}`,
    art: `<rect width="${f1(W)}" height="${f1(H)}" fill="url(#${id}s)"/>${rain}${seams}<rect width="${f1(W)}" height="${f1(H)}" fill="url(#${id}y)"/><path d="${chips}" fill="#8d6142" opacity=".5"/><rect x="1" y="1" width="${f1(W - 2)}" height="${f1(H - 2)}" rx="${w ? 15 : f1(21 * round)}" fill="none" stroke="#b7e2c8" stroke-opacity=".28" stroke-width="1.5"/>${at.map(([x, y]) => rivet(x, y, w ? 1.7 : 2.3)).join("")}`,
  };
}

// ── the board ────────────────────────────────────────────────────────────

/** "HAR". A person's name in short is long: its first letters. */
export const boardName = (team: Team): string => (team.short.length <= 5 ? team.short : (team.short.split(" ").pop() ?? "").slice(0, 4)).toUpperCase();

/** What the bulbs of the clock say. */
export const clockSign = (g: Game, rows: BulbRows, n: number): string => (g.phase === "before" ? g.time : g.phase === "over" ? "FINAL" : g.phase === "live" ? bulbSign(g.clock, rows, n) : "");

const INK = "#1d3b2e";
/** The two of a tall board: the clock over the scores, beside the lamps or
 * with the lamps under it. */
type Tall = "row" | "stack" | undefined;
/** The heights of a tall board's parts, and the board they make. */
function tallParts(W: number, n: number, kind: "row" | "stack"): { p: number; mp: number; all: number } {
  const p = ((W - 2 * 15 - 14) / 2 - 6) / n;
  const mp = ((kind === "row" ? (W - 2 * 15 - 14) / 2 : W - 2 * 15) - 6) / 29;
  const scores = 10.6 + 7 + 7 * p + 6 + 36;
  return { p, mp, all: 10.6 + 7 + 7 * mp + 6 + 20 + (kind === "stack" ? 52 : 0) + scores };
}
const tallOf = (w: boolean, W: number, H: number, n: number): Tall =>
  w || W < 240 || H <= 255 ? undefined : H >= tallParts(W, n, "stack").all + 18 ? "stack" : W >= 300 && H >= tallParts(W, n, "row").all + 14 ? "row" : undefined;

export const stadiumboard: LiveStill = grown(361, 153, (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const g = gameIn(t);
  const id = artId("sb");
  // Bulbs are bulbs only when they are large enough: the watch has five rows
  // of them where the iPhone has seven.
  const rows: BulbRows = w ? 5 : 7;
  const narrow = w && W < 150;
  const tall: BulbRows = narrow ? 5 : 7;
  const n = tall === 5 ? (g.long ? 11 : 7) : g.long ? 17 : 11;
  const kind = tallOf(w, W, H, n);
  const large = !w && ((W >= 300 && H > 140) || kind !== undefined);
  const M = narrow ? 7 : w ? 9 : large ? 15 : 11;
  const gap = narrow ? 6 : w ? 8 : 9;
  const mid = large ? (g.long ? 96 : 113) : 0;
  const label = narrow ? 11 : w ? 10.5 : large ? 14.5 : 13;
  const cap = label * 0.73;
  const space = large ? 7 : 6;
  let p = ((W - 2 * M - (large ? mid + 2 * gap : gap)) / 2 - 6) / n;
  // A wide board is no higher than its room.
  if (large && kind === undefined) p = Math.min(p, (H - 24 - cap - space - 36 - 6) / tall);
  let [mn, mp] = [29, large ? (mid - 6) / 29 : Math.min(3.25, (W - 2 * M - 6) / 29)];
  if (kind !== undefined) ({ p, mp } = tallParts(W, n, kind));
  const wh = tall * p + 6;
  /** Between the two fields of a wide board. */
  const between = W - 2 * M - 2 * gap - 2 * (n * p + 6);
  if (large && kind === undefined) mp = Math.max(mp, Math.min((between - 6) / 29, (wh * 0.5 - 6) / rows));
  if (w) {
    const room = W - 2 * M - 6;
    mp = Math.min(room / 23, Math.max(2.4, (H - 2 * (narrow ? 9 : 8) - cap - space - wh - gap - 6) / 5), 5);
    mn = Math.floor(room / mp + 1e-6);
    mn = Math.max(23, mn % 2 === 0 ? mn - 1 : mn);
  }
  const k = large ? g.pieces.length : 0;
  const sign = clockSign(g, rows, mn);
  const note = !large ? "" : !g.hasGame ? g.big : k > 0 ? "" : g.phase === "before" ? g.day || "Still to come" : g.phase === "over" ? g.day : g.clock !== undefined && g.clock.text.toUpperCase() !== sign ? g.clock.text : "";
  const clockHigh = rows * mp + 6;
  const clockWide = mn * mp + 6;
  const xm = W / 2;
  /** The clock, the word over it, and the middle of the lamps or the plate. */
  let [cx, cy, cw, lx, ly] = [xm, 0, 0, xm, 0];
  let y1: number;
  if (kind === undefined) {
    const all = large ? cap + space + wh + 11 + 25 : cap + space + wh + (w ? gap : 7) + rows * mp + 6;
    y1 = (H - all) / 2 + cap + space;
    [cy, cw] = [large ? y1 : y1 + wh + (w ? gap : 7), y1 - space];
    ly = y1 + clockHigh + (wh - clockHigh) * 0.5 + (n > 11 ? 4 : 0);
  } else {
    const isRow = kind === "row";
    const more = isRow || k > 0 || note !== "";
    const all = tallParts(W, n, kind).all - (more ? 0 : 52);
    const parts = isRow || !more ? 1 : 2;
    const air = Math.min((H - all) / (parts + 2), 40);
    const top = (H - all - air * parts) / 2;
    cw = top + cap;
    cy = cw + space;
    if (isRow && (k > 0 || note !== "")) cx = M + clockWide / 2;
    lx = isRow ? W - M - clockWide / 2 : xm;
    ly = isRow ? cy + clockHigh / 2 - (k > 0 ? 2 : 5) : cy + clockHigh + 20 + air + 14;
    y1 = H - top - 36 - wh;
  }
  const y0 = y1 - space;
  const L: Field = { id: `${id}a`, x: M, y: y1, n, rows: tall, p };
  const R: Field = { ...L, id: `${id}b`, x: W - M - wide(L) };
  const C: Field = { id: `${id}c`, x: cx - clockWide / 2, y: cy, n: mn, rows, p: mp };
  const played = g.phase === "live" || g.phase === "over";
  const { defs, art } = steel(W, H, id, w, large, t.box.round ?? 1);
  const [A, B] = [g.left, g.right];
  const homes = large && g.match && A.home !== undefined ? (A.home ? ["HOME", "GUEST"] : ["GUEST", "HOME"]) : [boardName(A), B === undefined ? "" : boardName(B)];
  const dark = !large && !g.hasGame;
  const foot = y1 + wh + 11;
  const more: unknown[] = [];
  if (dark) more.push(plate(xm - (w ? 38 : 44), C.y - 1, w ? 76 : 88, w ? 22 : 24, [g.whole], INK, w ? 11.5 : 13));
  if (large) {
    if (g.hasGame) more.push(stencil(g.phase === "before" ? "STARTS" : "TIME", cx, cw, label));
    if (k > 0) {
      const u = (kind === undefined ? Math.min(between, 113) : Math.min(clockWide, 170)) / k;
      const x = (i: number) => lx - (u * k) / 2 + u * (i + 0.5);
      const lampSize = kind === undefined ? 5.2 : 6.6;
      more.push(raw(g.pieces.map((_, i) => lamp(id, x(i), ly - 4, lampSize, i < (g.period ?? 0))).join("")));
      more.push(g.pieces.map((_, i) => svg`<text x=${f1(x(i))} y=${f1(ly + (kind === undefined ? 17 : 21))} font-size=${kind === undefined ? 12 : 13.5} class="sbt" fill="#efe7d2">${g.overtime && i === k - 1 ? "OT" : i + 1}</text>`));
      more.push(kind === undefined ? stencil(g.part, xm, foot + 17.5, 12, Infinity, 0.88) : stencil(g.part, lx, kind === "row" ? cw : ly - 21, kind === "row" ? label : 12.5));
    } else if (note !== "") {
      const pw = kind === undefined ? Math.min(Math.max(80, wordsWidth(note, 13.5) + 24), mid + 6, 118) : Math.min(clockWide, Math.max(110, wordsWidth(note, 15) + 30));
      more.push(plate(lx - pw / 2, ly - 8, pw, kind === undefined ? 26 : 30, [note], INK, kind === undefined ? 13.5 : 15));
    }
    for (const [team, f] of [[A, L], [B, R]] as const) {
      if (!g.hasGame || team === undefined) continue;
      more.push(plate(f.x + 4, foot, wide(f) - 8 - (team.ball ? 20 : 0), 25, [team.name.toUpperCase(), team.short.toUpperCase()], team.ground, 13.5));
      if (team.ball) more.push(raw(lamp(id, f.x + wide(f) - 9, foot + 13, 5.2, true)));
    }
  }
  return {
    cls: g.phase === "silent" ? "gone" : "lk", vars: "--c:#ffb53f",
    body: drawing(t.box, raw(`<defs>${defs}${bulbDefs(L.id, p, L.x + 3, L.y + 3)}${bulbDefs(R.id, p, R.x + 3, R.y + 3)}${bulbDefs(C.id, mp, C.x + 3, C.y + 3)}${bulbDefs(`${id}l`, 10, 0, 0)}${ro(`${id}f`, 0.38, 0.32, 0.8, [0, "#4a5b51"], [0.6, "#26332c"], [1, "#151d19"])}</defs>${art}`),
      stencil(homes[0]!, L.x + wide(L) / 2, y0, label, wide(L)), stencil(homes[1]!, R.x + wide(R) / 2, y0, label, wide(R)),
      raw(field(L, played && A.score !== undefined ? inField(A.score, n, tall) : [], w ? 4 : 5) + field(R, played && B?.score !== undefined ? inField(B.score, n, tall) : [], w ? 4 : 5) + (dark ? "" : field(C, inMiddle(sign, mn, rows), 4))),
      ...more),
  };
});

export const BOARD_STYLES = `
.k-stadiumboard{background:#1b4d36!important}.k-stadiumboard .sbt{font-weight:700;text-anchor:middle}.k-stadiumboard .sbt text{text-anchor:middle}`;
