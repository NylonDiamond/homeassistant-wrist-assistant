// What seven styles share (paper, ink, brass, porcelain, linen, marble,
// lacquer): where things stand on a tile of any size (`craftTile`). A style
// gives its parts as a `Craft`, and its own drawing of a level.

import { type SVGTemplateResult, type TemplateResult, html, nothing } from "lit";
import { clamp } from "../kit.js";
import type { LiveDressDraw, LiveLetters } from "./index.js";
import { fitWords, halves, keyWord, sizeOf, wide, words, splitWords } from "./parts.js";
import { isHalfWay, wholeKeys, type LivePlain, type LivePlainButton, type LivePlainChart, type LivePlainClock, type LivePlainDial, type LivePlainPlayer, type LiveTone } from "./plain.js";

// ── geometry ─────────────────────────────────────────────────────────────

export type Drawn = TemplateResult | typeof nothing;
type Strokes = SVGTemplateResult | SVGTemplateResult[] | typeof nothing;
export type Spot = readonly [x: number, y: number];
export interface Place { x: number; y: number; w: number; h: number }

export const F = (value: number): string => String(Number(value.toFixed(2)));
export const pick = (d: LiveDressDraw, phone: number, watch: number): number => (d.box.watch ? watch : phone);
/** A place on a circle: 0 is up, and it goes round with the clock. */
export function spot(x: number, y: number, r: number, degrees: number): Spot {
  const t = (degrees * Math.PI) / 180;
  return [x + Math.sin(t) * r, y - Math.cos(t) * r];
}
const P = (x: number, y: number, r: number, degrees: number): string => spot(x, y, r, degrees).map(F).join(" ");
export function arc(x: number, y: number, r: number, a: number, z: number): string {
  if (z - a < 0.05) return "";
  if (z - a > 359.5) return `M${P(x, y, r, a)}A${F(r)} ${F(r)} 0 1 1 ${P(x, y, r, a + 180)}A${F(r)} ${F(r)} 0 1 1 ${P(x, y, r, a)}`;
  return `M${P(x, y, r, a)}A${F(r)} ${F(r)} 0 ${z - a > 180 ? 1 : 0} 1 ${P(x, y, r, z)}`;
}
export const tick = (x: number, y: number, r0: number, r1: number, degrees: number): string => `M${P(x, y, r0, degrees)}L${P(x, y, r1, degrees)}`;
/** Where a share stands on a dial of three quarters. */
export const turn = (share: number): number => -135 + 270 * clamp(share, 0, 1);

/** Something at a place in the tile, in points. */
export const put = (x: number, y: number, w: number, h: number, body: unknown, style = "", cls = ""): TemplateResult =>
  html`<div class=${`d ${cls}`} style=${`left:${F(x)}px;top:${F(y)}px;width:${F(Math.max(0, w))}px;height:${F(Math.max(0, h))}px;${style}`}>${body}</div>`;
export const art = (w: number, h: number, body: Strokes | (Strokes | undefined)[], style = ""): TemplateResult =>
  html`<svg class="g" width=${F(w)} height=${F(h)} viewBox=${`0 0 ${F(w)} ${F(h)}`} style=${`overflow:visible;${style}`} aria-hidden="true">${body}</svg>`;

// ── what a style gives ───────────────────────────────────────────────────

type Pair = readonly [phone: number, watch: number];
type Round = "dial" | "clock";

export interface Craft {
  /** From the tile's edge to its words. */
  pad: Pair;
  knobSide: Pair;
  /** The class of a value in a material of its own: gold, thread. */
  shine?: string;
  /** What the tile is, round, with its sign: lit while it is on. */
  mark: (d: LiveDressDraw, plain: LivePlain, side: number) => Drawn;
  /** What the finger slides, and the place it goes to. */
  knob: (d: LiveDressDraw, plain: LivePlain, side: number) => Drawn;
  seat: (d: LiveDressDraw, side: number) => Drawn;
  key: (d: LiveDressDraw, button: LivePlainButton, side: number) => Drawn;
  /** How far along a line, 10 points high. */
  bar: (d: LiveDressDraw, share: number, room: number) => Drawn;
  /** `inside` is the picture or its sign. */
  cover: (d: LiveDressDraw, inside: Drawn, side: number) => Drawn;
  /** A round face, drawn round 0 0. */
  dial: (d: LiveDressDraw, plain: LivePlain, kind: LivePlainDial, r: number) => Drawn;
  clock: (d: LiveDressDraw, plain: LivePlain, kind: LivePlainClock, r: number) => Drawn;
  /** What a round face draws outside its radius. */
  over: Readonly<Record<Round, Pair>>;
  /** The value's size on a round face, of its radius; with none it stands under
   * it. `color` is for a face with an ink of its own. */
  inside: (d: LiveDressDraw, round: Round, r: number) => { size: number; room: number; color?: string; y?: number; drawn?: boolean; shadow?: string } | undefined;
  /** The past, on the whole tile, from `top` down. */
  chart: (d: LiveDressDraw, plain: LivePlain, kind: LivePlainChart, at: { top: number; small: boolean }) => Drawn;
  /** A round face's name on a piece of its own: what that adds. */
  tag?: { wide: Pair; high: Pair };
  /** What a list or a chart lies on, with inks of its own. */
  card?: { vars: string; edge: Pair; draw: (d: LiveDressDraw, of: "list" | "chart") => Drawn; tone: (d: LiveDressDraw, tone: LiveTone) => string };
  /** The letters of a row in a list. */
  row?: LiveLetters;
  hint?: (d: LiveDressDraw) => string;
  /** Its dial is a whole plate, not an arc that is open at the foot. */
  disc?: boolean;
  /** The share of a room its words may take: less for letters that another font
   * may stand in for until they have come. */
  spare?: number;
}
/** From the tile's edge to the card of a list or a chart. */
export const cardEdge = (c: Craft, d: LiveDressDraw): number => (c.card === undefined ? 0 : Math.min(pick(d, ...c.card.edge), d.box.w * 0.08));

/** The CSS of the shared places, under a style's own class. */
export const craftCss = (id: string): string => `
  .dx-${id} .f { display: flex; align-items: center; }
  .dx-${id} .f > .no { flex: none; position: relative; }
  .dx-${id} .so { flex: 1; min-width: 0; }
  .dx-${id} .ki { position: absolute; inset: 0; display: grid; place-items: center; }
  .dx-${id} .mid > * { text-align: center; margin-left: auto; margin-right: auto; }
  .dx-${id} .mid { text-align: center; }
  .dx-${id} .end .so { flex: none; }
  .dx-${id} .im { position: absolute; overflow: hidden; display: grid; place-items: center; background-size: cover; background-position: center; }
`;

// ── words ────────────────────────────────────────────────────────────────

export interface Said { name: string; value: string; unit: string; line: string }
/** What the tile says. A degree and a percent are as large as their number. */
export function said(plain: LivePlain): Said {
  const { name, line, isGone } = plain;
  const value = isGone && plain.value === "" ? "?" : plain.value;
  // Out of reach is said in words where there is room for them, not in a ring.
  if (isGone && value === "?" && line !== "" && plain.kind.is !== "dial" && plain.kind.is !== "clock") return { name, value: line, unit: "", line: "" };
  if (isGone || plain.unit === "") return { name, value, unit: "", line };
  const mark = /^°[CF]?$/.test(plain.unit) ? "°" : plain.unit === "%" ? "%" : "";
  return mark === "" ? { name, value, unit: plain.unit, line } : { name, value: value + mark, unit: "", line };
}
export const whole = (s: Said): string => (s.unit === "" ? s.value : `${s.value} ${s.unit}`);
/** The color of a word that needs a look; the others are in the ink. */
export const alertColor = (d: LiveDressDraw, tone: LiveTone): string | undefined => (tone === "open" || tone === "bad" ? d.color(tone) : undefined);

export interface Item {
  part: LiveLetters;
  text: string;
  unit?: string;
  size?: number;
  color?: string | undefined;
  /** The highest goes first where there is no room for all. */
  rank?: number;
  /** May take two lines. */
  two?: boolean;
  least?: number;
  shine?: boolean;
  tag?: boolean;
  /** A small line that says the value: it stays, with fewer words. */
  keep?: boolean;
}
/** How high a line of words is. */
export const lineHigh = (d: Pick<LiveDressDraw, "look">, part: LiveLetters, size: number): number => (size / d.look.type.size) * (part === "name" || part === "small" ? 1.2 : 1.08);
const tagHigh = (c: Craft, d: LiveDressDraw, one: Item): number => (one.tag === true && c.tag !== undefined ? pick(d, ...c.tag.high) : 0);

/** How small words may be to stay whole. Words that are cut all the same stay
 * large. */
const LEAST = 0.64;
const leastFor = (d: LiveDressDraw, text: string, room: number, size: number, part: LiveLetters): number => { const least = Math.max(LEAST, 7 / size); return wide(d, text, size, part) * least <= room ? least : 0.88; };

/** A text on two lines in a room, with its size: the two halves, or as much as
 * a line takes and then the rest. */
export function twoOf(d: LiveDressDraw, text: string, room: number, size: number, part: LiveLetters = "name"): { lines: readonly string[]; size: number } | undefined {
  const pair = halves(d, text, size, part);
  if (pair === undefined) return undefined;
  const long = Math.max(...pair.map((one) => wide(d, one, size, part)));
  if (long * Math.max(LEAST, 7 / size) <= room) return { lines: pair, size: Math.min(size, (size * room) / long) };
  const all = splitWords(text);
  const small = Math.min(size * 0.86, (size * room) / wide(d, all[0]!, size, part));
  let n = 1;
  while (n < all.length - 1 && wide(d, all.slice(0, n + 1).join(" "), small, part) <= room) n++;
  return { lines: [all.slice(0, n).join(" "), fitWords(d, all.slice(n).join(" "), room, small, part, 1).words], size: small };
}

/** Words under each other that stand in `high`: a little smaller first, and
 * then without the least of them. */
export function stack(c: Craft, d: LiveDressDraw, items: readonly Item[], room: number, high: number, mid = false): { body: TemplateResult; high: number } {
  // A label has no room of its own on a narrow tile.
  let list = items.filter((one) => one.text !== "").map((one) => ({ ...one, tag: one.tag === true && room >= pick(d, 78, 52), size: one.size ?? sizeOf(d, one.part) }));
  const highOf = (one: Item & { size: number }) => lineHigh(d, one.part, one.size) + tagHigh(c, d, one);
  const roomOf = (one: Item): number => Math.max(1, room * (c.spare ?? 1) - (one.tag === true && c.tag !== undefined ? pick(d, ...c.tag.wide) : 0));
  const total = () => list.reduce((sum, one) => sum + highOf(one), 0);
  while (list.length > 1 && total() * 0.8 > high) {
    const last = Math.max(...list.map((one) => one.rank ?? 0));
    list = list.filter((one) => one !== [...list].reverse().find((other) => (other.rank ?? 0) === last));
  }
  // A name that one line would cut comes before the line under it.
  const name = list.find((one) => one.part === "name");
  if (name !== undefined && /\s/.test(name.text) && wide(d, name.text, name.size) * LEAST > roomOf(name) && total() + lineHigh(d, "name", name.size) * 0.46 > high) list = list.filter((one) => one.part !== "small" || one.keep === true || (one.rank ?? 0) === 0);
  // A second line on its own is not worth the smallest letters.
  if (list.length === 1 && list[0]!.part === "small" && (list[0]!.rank ?? 0) > 0 && total() * 0.75 > high) list = [];
  const k = clamp(high / Math.max(1, total()), 0.4, 1);
  let spare = high - total() * k;
  let used = 0;
  const body = list.map((one): Drawn => {
    const size = Math.floor(one.size * k * 10) / 10;
    const inner = roomOf(one);
    const each = lineHigh(d, one.part, size);
    const long = one.unit === undefined || one.unit === "" ? wide(d, one.text, size, one.part) : 0;
    // A name that one line would cut takes two small ones where they fit.
    const isLong = (one.part === "name" || one.part === "small") && long * LEAST > inner && spare < each && spare >= each * 0.46;
    const pair = isLong || (one.two === true && spare >= each && long * 0.86 > inner) ? twoOf(d, one.text, inner, isLong ? size * 0.73 : size, one.part) : undefined;
    const least = leastFor(d, one.text, inner, size, one.part);
    // Half a second line says nothing.
    if (pair === undefined && one.part === "small" && (one.rank ?? 0) > 0 && one.keep !== true && least > 0.87 && /\s/.test(one.text)) return nothing;
    const both = pair?.size ?? size;
    const line = lineHigh(d, one.part, both);
    if (pair !== undefined) spare -= line * 2 - each;
    used += (pair === undefined ? each : line * 2) + tagHigh(c, d, one);
    const more = { size: both, least, style: `line-height:${F(pair === undefined ? each : line)}px`, ...(one.least === undefined ? {} : { least: one.least }), ...(one.color === undefined ? {} : { color: one.color }) };
    const said: Drawn = pair === undefined ? words(d, one.part, one.text, inner, { ...more, unit: one.unit ?? "" }) : html`${pair.lines.map((line) => words(d, one.part, line, inner + 1, more))}`;
    if (one.tag === true && c.tag !== undefined) return html`<div class="tag" style="width:fit-content">${said}</div>`;
    return one.shine === true && c.shine !== undefined && one.color === undefined ? html`<div class=${c.shine} style="width:fit-content">${said}</div>` : said;
  });
  return { body: html`<div class=${mid ? "mid" : "so"}>${body}</div>`, high: used };
}

/** A value alone, in the middle of a place. */
export function middle(c: Craft, d: LiveDressDraw, s: Said, x: number, y: number, room: number, size: number, more: { color?: string | undefined; part?: LiveLetters; shadow?: string | undefined } = {}): TemplateResult {
  const part = more.part ?? "big";
  // One letter is not made as small as the ring would have it.
  if (s.value.length === 1) size = Math.max(size, 8);
  const fit = fitWords(d, s.value, room, size, part, 0.4);
  const high = lineHigh(d, part, fit.size);
  const hang = s.value.endsWith("°") ? fit.size * 0.08 : 0;
  const said = words(d, part, s.value, room, { size, least: 0.4, style: `line-height:${F(high)}px`, ...(more.color === undefined ? {} : { color: more.color }) });
  return put(x - room / 2 + hang, y - high / 2, room, high, c.shine !== undefined && more.color === undefined ? html`<div class=${c.shine} style="width:fit-content">${said}</div>` : said, more.shadow === undefined ? "" : `--dx-shadow:${more.shadow};text-shadow:${more.shadow}`, "mid");
}

// ── buttons ──────────────────────────────────────────────────────────────

/** The buttons that have room, the one that matters first. */
export function keysFor(plain: LivePlain, room: number, side: number, gap: number, most = 3): LivePlainButton[] {
  const all = plain.buttons;
  const n = Math.min(most, all.length, Math.floor((room + gap) / (side + gap)));
  if (n <= 0) return [];
  const main = Math.max(0, all.findIndex((one) => one.isMain));
  const order = [...all.slice(main), ...all.slice(0, main)].slice(0, n);
  return wholeKeys(all, all.filter((one) => order.includes(one)));
}
export const isMove = (button: LivePlainButton): boolean => /^(forward|backward)/.test(button.icon ?? "");
export const isFull = (button: LivePlainButton): boolean => button.isMain === true || button.isOn === true;
/** The sign or the word of a button, in the color of what it stands in. */
export const glyph = (d: LiveDressDraw, button: LivePlainButton, side: number, share = 0.42): Drawn =>
  (button.icon !== undefined ? d.symbol(button.icon, side * share) : keyWord(d, button.word ?? "", side));
export const rowOf = (c: Craft, d: LiveDressDraw, keys: readonly LivePlainButton[], side: number, gap: number): Drawn =>
  (keys.length === 0 ? nothing : html`<div class="f no" style=${`gap:${gap}px`}>${keys.map((one) => html`<span class="no" style=${`width:${F(side)}px;height:${F(side)}px;position:relative`}>${c.key(d, one, side)}</span>`)}</div>`);
export const rowWide = (n: number, side: number, gap: number): number => (n === 0 ? 0 : n * side + (n - 1) * gap);

// ── one line ─────────────────────────────────────────────────────────────

/** What the player plays, else what it is. */
const songOf = (s: Said, kind: LivePlainPlayer, gone: boolean): readonly [string, string] =>
  (gone ? [s.name, whole(s)] : kind.isPlaying || s.line !== "" || kind.picture !== undefined || kind.share !== undefined ? [s.value, s.line === "" ? s.name : s.line] : [s.name, s.value]);
export function coverOf(c: Craft, d: LiveDressDraw, plain: LivePlain, side: number): Drawn {
  const picture = plain.kind.is === "player" && !plain.isGone ? plain.kind.picture : undefined;
  return c.cover(d, picture === undefined ? d.symbol(plain.icon, side * 0.42) : html`<i class="im" style=${`inset:0;background-image:url("${picture.replace(/["\\\n]/g, "")}")`}></i>`, side);
}

const shareOf = ({ kind, isGone }: LivePlain): number | undefined =>
  (isGone ? undefined : kind.is === "level" || kind.is === "player" ? kind.share : kind.is === "clock" ? kind.left : kind.is === "dial" ? kind.target ?? kind.now : undefined);

export function lowTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h, watch } = d.box;
  const s = said(plain);
  const { kind } = plain;
  const isPlayer = kind.is === "player";
  const [title, under] = isPlayer ? songOf(s, kind, plain.isGone) : [s.name, s.line];
  const color = alertColor(d, plain.tone);
  const share = shareOf(plain);
  const pad = w < (watch ? 60 : 100) ? pick(d, 9, 6) : pick(d, ...c.pad);
  if (w < (watch ? 88 : 122)) {
    const small = sizeOf(d, "name") * (isPlayer ? 1 : 0.92);
    // A name on two lines needs the place of the bar.
    const isLong = wide(d, title, small) * LEAST > w - pad * 2 && /\s/.test(title);
    const bar = share !== undefined && h >= (watch ? 40 : 50) + (isLong ? 14 : 0);
    const high = h - pick(d, 10, 5) - (bar ? 11 : 0);
    // A name too long for its line takes two small ones.
    const pair = isLong && high >= (isPlayer ? pick(d, 34, 22) : pick(d, 48, 38)) ? twoOf(d, title, (w - pad * 2) * (c.spare ?? 1), small * 0.8) : undefined;
    const named: Item[] = (pair?.lines ?? [title]).map((text) => ({ part: "name", text, size: pair?.size ?? small, rank: 1 }));
    const items: Item[] = isPlayer
      ? [...named, { part: "small", text: pair === undefined ? under : "", rank: 2 }]
      : [{ part: "value", text: s.value, unit: s.unit, size: Math.min(sizeOf(d, "value"), high * (pair === undefined ? 0.62 : 0.42)), color, shine: true, least: 0.5 }, ...named];
    const said = stack(c, d, items, w - pad * 2, high);
    return html`<div class="g f" style=${`padding:0 ${pad}px ${bar ? 11 : 0}px`}>${said.body}</div>${bar ? put(pad, h - pick(d, 15, 13), w - pad * 2, 10, c.bar(d, share, w - pad * 2)) : nothing}`;
  }
  const edge = Math.min(pick(d, 12, 8), (h - pick(d, 40, 30)) / 2 + 2);
  const side = Math.min(h - pick(d, 12, 8), pick(d, 42, 34));
  const gap = pick(d, 12, 8);
  const plot = kind.is === "chart" && !plain.isGone && kind.values.some((one) => one !== undefined);
  const markWide = plot ? Math.min(pick(d, 92, 52), w * 0.27) : side;
  const keySide = Math.min(h - pick(d, 10, 8), pick(d, 40, 33));
  const keyGap = pick(d, 8, 5);
  const inner = w - Math.max(6, edge) - pad - markWide - gap;
  // As large as it is drawn: a line of one height has no second one for it.
  let large = Math.min(sizeOf(d, "value"), h * 0.52);
  const valueWide = () => (isPlayer || s.value === "" ? 0 : wide(d, s.value, large, "value") + (s.unit === "" ? 0 : wide(d, s.unit, large * 0.62) + 5) + 8);
  let valued = valueWide();
  const least = Math.max(pick(d, 78, 50), Math.min(wide(d, title, sizeOf(d, "name")) * 0.8, inner * 0.6));
  const keys = keysFor(plain, inner - least - gap, keySide, keyGap, isPlayer ? 2 : 3);
  const rest = inner - (keys.length === 0 ? 0 : rowWide(keys.length, keySide, keyGap) + gap);
  const lines = title === "" ? 0 : lineHigh(d, "name", sizeOf(d, "name"));
  // With no room under the name, how it is comes before the end of the name.
  const single = (lines + lineHigh(d, "small", sizeOf(d, "small"))) * 0.8 > h - pick(d, 8, 4);
  if (single && valued > rest * 0.7) { large *= Math.max(0.75, (rest * 0.7) / valued); valued = valueWide(); }
  const beside = valued > 0 && (single ? valued <= rest * 0.75 : valued <= rest * 0.55 && wide(d, title, sizeOf(d, "name")) * 0.8 + valued <= rest);
  const bar = share !== undefined && kind.is !== "dial" && kind.is !== "clock" && h - lines - 12 >= pick(d, 12, 11);
  const barred = bar && (beside || isPlayer || h - lines - 12 >= pick(d, 30, 27));
  const second = beside || isPlayer || valued === 0 ? under : whole(s);
  const shown = stack(c, d, [{ part: "name", text: title, two: true }, { part: "small", text: barred && h < lines + pick(d, 34, 27) ? "" : second, rank: 1, keep: !(beside || isPlayer), color: beside || isPlayer ? undefined : color }], beside ? rest - valued : rest, h - pick(d, 8, 4) - (barred ? 13 : 0));
  const face = kind.is === "dial" || kind.is === "clock" ? rounded(c, plain, d, side) : plot ? put(0, 0, markWide, h, c.chart(d, plain, kind, { top: h * 0.2, small: true })) : isPlayer ? coverOf(c, d, plain, side) : c.mark(d, plain, side);
  return html`<div class="g f" style=${`gap:${gap}px;padding:0 ${pad}px 0 ${F(Math.max(6, edge))}px`}>
    <div class="no" style=${`width:${F(markWide)}px;height:${F(plot ? h : side)}px`}>${face}</div>
    <div class="so">${shown.body}${barred ? html`<div style="position:relative;height:10px;margin-top:3px">${c.bar(d, share, beside ? rest - valued : rest)}</div>` : nothing}</div>
    ${beside ? html`<div class="no">${stack(c, d, [{ part: "value", text: s.value, unit: s.unit, size: large, color, shine: true }], valued, h).body}</div>` : nothing}
    ${rowOf(c, d, keys, keySide, keyGap)}
  </div>`;
}
/** A round face as the small mark of a line. */
function rounded(c: Craft, plain: LivePlain, d: LiveDressDraw, side: number): Drawn {
  const { kind } = plain;
  if (kind.is !== "dial" && kind.is !== "clock") return nothing;
  const r = side / 2 - Math.min(pick(d, 5, 4), c.over[kind.is][d.box.watch ? 1 : 0]);
  return put(side / 2, side / 2, 0, 0, kind.is === "dial" ? c.dial(d, plain, kind, r) : c.clock(d, plain, kind, r));
}

// ── a dial and a clock ───────────────────────────────────────────────────

export function roundTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { kind } = plain;
  if (kind.is !== "dial" && kind.is !== "clock") return lowTile(c, plain, d);
  const { w, h } = d.box;
  const s = said(plain);
  const over = pick(d, ...c.over[kind.is]);
  const isOpen = kind.is === "dial" && c.disc !== true && c.inside(d, "dial", 60)?.drawn !== true;
  const turns = isOpen ? 1.72 : 2;
  const pad = Math.min(pick(d, ...c.pad), w * 0.1);
  const face = (r: number) => (kind.is === "dial" ? c.dial(d, plain, kind, r) : c.clock(d, plain, kind, r));
  const inner = (x: number, y: number, r: number): Drawn => {
    const at = c.inside(d, kind.is, r);
    return at === undefined || at.drawn === true ? nothing : middle(c, d, s, x, y + (at.y ?? 0), at.room, at.size, { color: at.color, shadow: at.shadow });
  };
  const keyGap = pick(d, 8, 5);
  if (w > h * 1.5 && w >= pick(d, 210, 126)) {
    const r = Math.max(8, Math.min(w * 0.23, (h - pick(d, 20, 12) - (isOpen ? over : over * 2)) / turns));
    const x = pick(d, 10, 6) + over + r;
    const y = (h - r * turns - (isOpen ? over : 0)) / 2 + r + (isOpen ? over : 0);
    const at = x + r + over + pick(d, 16, 9);
    const room = w - at - pad;
    const outside = c.inside(d, kind.is, r) === undefined;
    const keySide = pick(d, 40, 32);
    const under = h >= pick(d, 116, 88);
    const keys = keysFor(plain, under ? room : room - pick(d, 96, 60), keySide, keyGap);
    const beside = under ? room : room - (keys.length === 0 ? 0 : rowWide(keys.length, keySide, keyGap) + 8);
    const more = keys.length > 0 && under ? keySide + pick(d, 12, 6) : 0;
    const block = stack(c, d, [
      { part: "name", text: s.name, two: true, tag: true }, ...(outside ? [{ part: "big" as const, text: s.value, unit: s.unit, size: Math.min(sizeOf(d, "big") * 0.85, h * 0.3), shine: true, least: 0.4 }] : []),
      { part: "small", text: s.line, rank: 1 },
    ], beside, h - pick(d, 16, 10) - more);
    const top = (h - block.high - more) / 2;
    return html`${put(x, y, 0, 0, face(r))}${inner(x, y, r)}${put(at, top, beside, block.high, block.body)}
      ${under ? put(at, top + block.high + pick(d, 12, 6), room, keySide, rowOf(c, d, keys, keySide, keyGap)) : put(w - pad - rowWide(keys.length, keySide, keyGap), (h - keySide) / 2, rowWide(keys.length, keySide, keyGap), keySide, rowOf(c, d, keys, keySide, keyGap))}`;
  }
  const keySide = pick(d, 36, 30);
  const top = h < pick(d, 130, 84) ? pick(d, 9, 5) : pick(d, 13, 7);
  const foot = pick(d, 9, 5);
  const small = c.inside(d, kind.is, (h - top * 2) * 0.32) === undefined;
  const nameWide = wide(d, s.name, sizeOf(d, "name")) + (c.tag === undefined ? 0 : pick(d, ...c.tag.wide));
  const free = w - pad * 2;
  let keys = h >= pick(d, 145, 90) && !small ? keysFor(plain, free - Math.max(pick(d, 52, 32), nameWide * 0.8) - pick(d, 14, 6), keySide, 0, 2) : [];
  if (kind.is === "clock" && keys.length === 2 && free - keySide * 2 - 14 < wide(d, s.line, sizeOf(d, "small"), "small") * 0.8 && h < pick(d, 190, 125)) keys = [];
  const room = free - (keys.length === 0 ? 0 : keySide * keys.length + pick(d, 14, 6));
  const valueSize = Math.min(sizeOf(d, "value"), w * 0.19);
  const valueWide = small ? wide(d, whole(s), valueSize, "value") + pick(d, 12, 7) : 0;
  const isRow = small && nameWide * 0.78 + valueWide <= free;
  const lineFits = s.line !== "" && h >= pick(d, plain.isGone ? 110 : 140, plain.isGone ? 76 : 105) && wide(d, s.line, sizeOf(d, "small"), "small") * 0.8 <= (isRow ? free - valueWide : room);
  const items: Item[] = small && !isRow
    ? [{ part: "value", text: s.value, unit: s.unit, size: valueSize, shine: true, least: 0.5 }, { part: "name", text: s.name, rank: 1 }]
    : [{ part: "name", text: s.name, tag: true }, { part: "small", text: lineFits ? s.line : "", rank: 1 }];
  const wish = items.reduce((sum, one) => sum + (one.text === "" ? 0 : lineHigh(d, one.part, one.size ?? sizeOf(d, one.part)) + tagHigh(c, d, one)), 0);
  // A long name takes a second line.
  const extra = /\s/.test(s.name) && nameWide * LEAST > (isRow ? free - valueWide : room) * (c.spare ?? 1) ? lineHigh(d, "name", sizeOf(d, "name")) * 0.48 : 0;
  const block = stack(c, d, items, isRow ? free - valueWide : room, Math.min(Math.max(wish + extra, keys.length > 0 ? keySide : 0), h * 0.46), !small || !isRow);
  const footHigh = Math.max(block.high, keys.length > 0 ? keySide : 0, isRow ? lineHigh(d, "value", valueSize) : 0);
  // Short words stand up in the ring's gap, long ones under its ends.
  const inGap = isOpen && nameWide < h * 0.42 && !small;
  const gap = isOpen ? (inGap ? -pick(d, 4, 2) : pick(d, 4, 2)) : pick(d, 5, 2);
  const r = Math.max(8, Math.min(w / 2 - over - pick(d, 6, 2), (h - top - footHigh - foot - gap - (isOpen ? over : over * 2)) / turns));
  const slack = Math.max(0, h - (top + over + r * turns + (isOpen ? 0 : over) + gap + footHigh + foot)) * 0.4;
  const y = top + over + r + slack;
  const baseY = h - foot - slack - footHigh;
  const left = pad + (keys.length === 2 ? keySide + pick(d, 7, 3) : 0);
  const one = (at: number) => html`<div class="d" style=${`left:0;top:0;width:${keySide}px;height:${keySide}px`}>${c.key(d, keys[at]!, keySide)}</div>`;
  return html`${put(w / 2, y, 0, 0, face(r))}${inner(w / 2, y, r)}
    ${put(left, baseY + (footHigh - block.high) / (isRow ? 1 : 2), isRow ? free - valueWide : room, block.high, block.body)}
    ${isRow ? put(w - pad - valueWide, baseY, valueWide, footHigh, html`<div class="g" style="display:flex;align-items:flex-end;justify-content:flex-end">${stack({ ...c }, d, [{ part: "value", text: s.value, unit: s.unit, size: valueSize, shine: true }], valueWide, footHigh).body}</div>`, "", "end") : nothing}
    ${keys.length === 2 ? put(pad, baseY + (footHigh - keySide) / 2, keySide, keySide, one(0)) : nothing}
    ${keys.length > 0 ? put(w - pad - keySide, baseY + (footHigh - keySide) / 2, keySide, keySide, one(keys.length - 1)) : nothing}`;
}

// ── a chart ──────────────────────────────────────────────────────────────

/** The stretches of a past in a place, as points. */
export function runsOf(values: readonly (number | undefined)[], at: Place): Spot[][] {
  const runs: Spot[][] = [];
  let open = false;
  values.forEach((value, i) => {
    if (value === undefined) { open = false; return; }
    if (!open) runs.push([]);
    open = true;
    runs.at(-1)!.push([at.x + (at.w * i) / Math.max(1, values.length - 1), at.y + at.h * (1 - clamp(value, 0, 1))]);
  });
  return runs;
}
/** A soft line through points, from the first to the last. */
export function curve(run: readonly Spot[]): string {
  if (run.length === 0) return "";
  let path = `M${F(run[0]![0])} ${F(run[0]![1])}`;
  if (run.length === 1) return `${path}h.1`;
  for (let i = 1; i < run.length - 1; i++) path += `Q${F(run[i]![0])} ${F(run[i]![1])} ${F((run[i]![0] + run[i + 1]![0]) / 2)} ${F((run[i]![1] + run[i + 1]![1]) / 2)}`;
  return `${path}L${F(run.at(-1)![0])} ${F(run.at(-1)![1])}`;
}
/** The same, closed down to the ground. */
export const under = (run: readonly Spot[], ground: number): string => (run.length === 0 ? "" : `${curve(run)}L${F(run.at(-1)![0])} ${F(ground)}L${F(run[0]![0])} ${F(ground)}z`);
export const lastOf = (runs: readonly Spot[][]): Spot | undefined => runs.at(-1)?.at(-1);
/** Bars as one path, with round heads. */
export function barsOf(values: readonly (number | undefined)[], at: Place, only?: (i: number) => boolean, round = 1.5): string {
  const each = at.w / Math.max(1, values.length);
  const wide = Math.max(1, Math.min(each * 0.68, 26));
  return values.map((value, i) => {
    if (value === undefined || only?.(i) === false) return "";
    const high = Math.max(1.5, at.h * clamp(value, 0, 1));
    const r = Math.min(round, high / 2, wide / 2);
    const x = at.x + each * i + (each - wide) / 2;
    return `M${F(x)} ${F(at.y + at.h)}v${F(r - high)}q0 ${F(-r)} ${F(r)} ${F(-r)}h${F(wide - 2 * r)}q${F(r)} 0 ${F(r)} ${F(r)}v${F(high - r)}z`;
  }).join("");
}
export const lastBar = (values: readonly (number | undefined)[]): number => values.reduce<number>((last, value, i) => (value === undefined ? last : i), -1);

/** The words under a past. */
export function marksOf(d: LiveDressDraw, marks: readonly string[], at: Place, color?: string): Drawn {
  if (marks.length === 0) return nothing;
  const size = sizeOf(d, "small") * 0.96;
  const wides = marks.map((one) => wide(d, one, size, "small"));
  // Only the first and the last where they would touch.
  const shown = wides.reduce((sum, one) => sum + one + 8, 0) <= at.w ? marks : marks.length > 2 && wides[0]! + wides.at(-1)! + 8 <= at.w ? [marks[0]!, marks.at(-1)!] : [marks.at(-1)!];
  return put(at.x, at.y, at.w, at.h, shown.map((one) => words(d, "small", one, at.w, { size, ...(color === undefined ? {} : { color }) })), "display:flex;justify-content:space-between;align-items:center");
}

export function chartTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { kind } = plain;
  if (kind.is !== "chart" || plain.isGone || !kind.values.some((one) => one !== undefined)) return wordsTile(c, plain, d);
  const { w, h } = d.box;
  const s = said(plain);
  const edge = cardEdge(c, d);
  const pad = edge + Math.min(w * (c.card === undefined ? 0.1 : 0.06), pick(d, c.pad[0] + (c.card === undefined ? 2 : -4), c.pad[1] + (c.card === undefined ? 1 : -3)));
  const top = edge + pick(d, h < 110 ? 8 : 12, 6);
  const free = w - pad * 2;
  const tone = plain.tone === "bad" || plain.tone === "open" ? (c.card?.tone(d, plain.tone) ?? d.color(plain.tone)) : undefined;
  const tagged = c.tag === undefined ? 0 : pick(d, ...c.tag.wide);
  const nameWide = Math.max(wide(d, s.name, sizeOf(d, "name")) + tagged, h < pick(d, 110, 76) ? 0 : wide(d, s.line, sizeOf(d, "small"), "small"));
  const wish = Math.min(sizeOf(d, "big") * (h > pick(d, 200, 125) ? 1.2 : 1), h * 0.34);
  const valueWide = (size: number) => wide(d, s.value, size, "big") + (s.unit === "" ? 0 : wide(d, s.unit, size * 0.52) + size * 0.14) + 2;
  // The value gives way first, down to six tenths.
  const size = [1, 0.85, 0.72, 0.6].map((k) => wish * k).find((one) => valueWide(one) + pick(d, 12, 6) + nameWide * 0.85 <= free);
  const card = c.card === undefined ? nothing : c.card.draw(d, "chart");
  const lineOf: Item = { part: "small", text: s.line, rank: 2 };
  const isTall = h > w * 1.2;
  let head: TemplateResult;
  let high: number;
  if (size !== undefined) {
    const valued = Math.ceil(valueWide(size));
    const block = stack(c, d, [{ part: "name", text: s.name, tag: true }, lineOf], free - valued - pick(d, 10, 5), h * 0.36);
    const lead = lineHigh(d, "big", size);
    high = Math.max(block.high, lead * 0.94);
    head = html`${put(pad, top, free - valued - pick(d, 10, 5), block.high, block.body)}${put(w - pad - valued, top - size * 0.06, valued, lead, stack(c, d, [{ part: "big", text: s.value, unit: s.unit, size, shine: true, color: tone }], valued + 2, lead + 1).body, "display:flex;justify-content:flex-end", "end")}`;
  } else {
    const block = stack(c, d, [{ part: "big", text: s.value, unit: s.unit, size: Math.min(wish, h * 0.24), shine: true, color: tone, least: 0.45 }, { part: "name", text: s.name, tag: true, rank: 1, two: isTall }, ...(isTall || h >= pick(d, 170, 108) ? [lineOf] : [])], free, h * (isTall ? 0.52 : 0.5));
    high = block.high;
    head = put(pad, top, free, block.high, block.body);
  }
  return html`${card}<div class="g" style=${c.card?.vars ?? ""}>${c.chart(d, plain, kind, { top: top + high + pick(d, 6, 3), small: false })}${head}</div>`;
}

// ── a slide ──────────────────────────────────────────────────────────────

const arrows = html`<svg width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex:none"><path d="M1 1l5 6-5 6" opacity=".55" /><path d="M10 1l5 6-5 6" /></svg>`;

export function slideTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { kind } = plain;
  if (kind.is !== "slide") return lowTile(c, plain, d);
  const { w, h, watch } = d.box;
  const s = said(plain);
  const pad = Math.min(pick(d, ...c.pad), w * 0.12);
  const share = plain.isGone ? 0 : clamp(kind.share, 0, 1);
  const color = plain.tone === "warm" ? d.color("warm") : alertColor(d, plain.tone);
  const need = Math.max(wide(d, s.name, sizeOf(d, "name")), wide(d, whole(s), sizeOf(d, "small"), "small")) * 0.82;
  const hintColor = c.hint?.(d) ?? d.color("soft");
  const hintWide = kind.hint === "" ? 0 : wide(d, kind.hint, sizeOf(d, "small"), "small");
  const hinted = (free: number): Drawn => {
    if (kind.hint === "" || plain.isGone) return nothing;
    const hasHint = free >= hintWide + (kind.isOpen ? 4 : 26);
    const hasArrows = !kind.isOpen && free >= 24;
    if (!hasHint && !hasArrows) return nothing;
    return html`<div class="f no" style=${`gap:8px;color:${hintColor}`}>${hasHint ? words(d, "small", kind.hint, hintWide + 2, { color: hintColor }) : nothing}${hasArrows ? arrows : nothing}</div>`;
  };
  const parts = (side: number, left: number, top: number, seat = true) => {
    const run = w - side - left * 2;
    return html`${seat ? put(left + (share > 0.5 ? 0 : run), top, side, side, c.seat(d, side)) : nothing}${put(left + run * share, top, side, side, c.knob(d, plain, side))}`;
  };
  // All in one line: the words between the knob and the place it goes to.
  const side = Math.max(12, Math.min(pick(d, ...c.knobSide), h - pick(d, 9, 8), w * 0.5));
  const left = Math.min((h - side) / 2, pick(d, 12, 7));
  const gap = pick(d, 13, 8);
  const at = left + (w - side - left * 2) * share;
  const from = share > 0.04 && share <= 0.5 ? at + side + gap : left + side + gap;
  const to = share > 0.5 && share < 0.96 ? at - gap : w - left - side - gap;
  const two: Item[] = [{ part: "name", text: s.name }, { part: "small", text: whole(s), color, rank: 1, keep: true }];
  if (to - from >= need && h < pick(d, 125, 86)) {
    const block = stack(c, d, two, to - from, h - pick(d, 6, 3));
    return html`${parts(side, left, (h - side) / 2)}${put(from, 0, to - from, h, html`${block.body}${watch ? hinted(Math.min(25, to - from - need / 0.82 - 4)) : hinted(to - from - need / 0.82 - 10)}`, "display:flex;align-items:center;gap:7px")}`;
  }
  const lead = lineHigh(d, "name", sizeOf(d, "name"));
  if (isHalfWay(kind) && !plain.isGone && h < pick(d, 38, 30) + lead + lineHigh(d, "small", sizeOf(d, "small")) + pick(d, 18, 12)) return lowTile(c, plain, d);
  if (h >= pick(d, 34, 26) + lead + pick(d, 17, 11)) {
    const edge = pick(d, 9, 6);
    const both = lead + lineHigh(d, "small", sizeOf(d, "small"));
    const tall = h > pick(d, 140, 96);
    const under = Math.max(14, Math.min(pick(d, ...c.knobSide) * (tall ? 1.25 : 1), h - (h - both - edge * 2 - 4 >= pick(d, 34, 26) ? both : lead) - edge * 2 - 4, (w - edge * 2) * 0.46));
    const top = h - edge - under;
    const block = stack(c, d, [
      { part: "name", text: s.name, two: true }, tall ? { part: "value", text: s.value, unit: s.unit, color, rank: 1, least: 0.6 } : { part: "small", text: whole(s), color, rank: 1, keep: true }, { part: "small", text: s.line, rank: 2 },
    ], w - pad * 2, top - edge - 2);
    const free = w - edge * 2 - under * 2 - 16;
    const isMid = share > 0.04 && share < 0.96;
    return html`${put(pad, tall ? pick(d, 12, 7) : (top - block.high) / 2 + 1, w - pad * 2, block.high, block.body)}${parts(under, edge, top)}${isMid ? nothing : put(edge + under + 8, top, free, under, hinted(free), "display:flex;align-items:center;justify-content:center")}`;
  }
  // The words go over the place it goes to.
  const room = w - left - side - gap - pad;
  if (room < Math.max(pick(d, 40, 30), need * 0.8)) return lowTile(c, plain, d);
  const block = stack(c, d, two, room, h - 4);
  const isRight = share > 0.5;
  return html`${put(isRight ? w - left - side : left, (h - side) / 2, side, side, c.knob(d, plain, side))}${put(isRight ? pad : left + side + gap, 0, room, h, block.body, "display:flex;align-items:center")}`;
}

// ── a player ─────────────────────────────────────────────────────────────

export function playerTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { kind } = plain;
  const { w, h, low } = d.box;
  if (kind.is !== "player" || low) return lowTile(c, plain, d);
  const s = said(plain);
  const [title, sub] = songOf(s, kind, plain.isGone);
  const share = plain.isGone ? undefined : kind.share;
  const edge = pick(d, 13, 8);
  const gap = pick(d, 15, 9);
  const keyGap = pick(d, 8, 4);
  if (h < pick(d, 130, 84) && w >= pick(d, 150, 110)) {
    const side = Math.min(h - edge * 2, pick(d, 64, 50));
    const keySide = pick(d, 44, 34);
    const all = w - edge * 2 - side - gap;
    const keys = keysFor(plain, all - Math.max(pick(d, 90, 60), all * 0.42), keySide, keyGap, 2);
    const room = all - (keys.length === 0 ? 0 : rowWide(keys.length, keySide, keyGap) + gap);
    const block = stack(c, d, [{ part: "name", text: title, two: true }, { part: "small", text: sub, rank: 1 }], room, h - edge - (share === undefined ? 0 : 16));
    return html`<div class="g f" style=${`padding:0 ${edge}px;gap:${gap}px`}><div class="no" style=${`width:${side}px;height:${side}px`}>${coverOf(c, d, plain, side)}</div>
      <div class="so">${block.body}${share === undefined ? nothing : html`<div style=${`position:relative;height:10px;margin-top:${pick(d, 7, 3)}px`}>${c.bar(d, share, room)}</div>`}</div>${rowOf(c, d, keys, keySide, keyGap)}</div>`;
  }
  const times = (x: number, y: number, room: number): Drawn => {
    const size = sizeOf(d, "small") * 0.9;
    return kind.past === undefined || kind.length === undefined ? nothing : put(x, y, room, lineHigh(d, "small", size), html`${words(d, "small", kind.past, room / 2, { size })}${words(d, "small", kind.length, room / 2, { size })}`, "display:flex;justify-content:space-between");
  };
  if (w >= h * 1.2 && w >= pick(d, 230, 150)) {
    const side = Math.min(h - edge * 2, w * 0.42);
    const x = edge + side + gap + 2;
    const room = w - x - edge - 2;
    const top = (h - side) / 2;
    const keySide = h < pick(d, 150, 96) ? pick(d, 40, 30) : pick(d, 48, 35);
    const keys = keysFor(plain, room, keySide, keyGap * 2);
    const hasTimes = share !== undefined && kind.past !== undefined && side >= pick(d, 140, 98);
    const barHigh = share === undefined ? 0 : pick(d, 20, 13) + (hasTimes ? pick(d, 16, 13) : 0);
    const block = stack(c, d, [{ part: "name", text: title, two: true, size: sizeOf(d, "name") * 1.12 }, { part: "small", text: sub, rank: 1 }], room, side - barHigh - (keys.length === 0 ? 0 : keySide + 4));
    const spare = side - block.high - barHigh - (keys.length === 0 ? 0 : keySide);
    const barY = top + block.high + spare * 0.5;
    return html`${put(edge, top, side, side, coverOf(c, d, plain, side))}${put(x, top, room, block.high, block.body)}
      ${share === undefined ? nothing : put(x, barY + pick(d, 4, 1), room, 10, c.bar(d, share, room))}${hasTimes ? times(x, barY + pick(d, 18, 13), room) : nothing}
      ${put(x, top + side - keySide, room, keySide, rowOf(c, d, keys, keySide, keyGap * 2))}`;
  }
  const pad = Math.min(edge, w * 0.1);
  const room = w - pad * 2;
  const text = lineHigh(d, "name", sizeOf(d, "name")) + lineHigh(d, "small", sizeOf(d, "small"));
  const hasBar = share !== undefined && h >= pick(d, 100, 66);
  const barHigh = hasBar ? pick(d, 17, 12) : 0;
  const keySide = pick(d, 38, 31);
  const rest = h - pad * 2 - text - barHigh - keySide - pick(d, 16, 9);
  if (rest >= pick(d, 50, 36)) {
    const side = Math.min(rest, room);
    const slack = (rest - side) / 3;
    const top = pad + slack;
    const block = stack(c, d, [{ part: "name", text: title }, { part: "small", text: sub, rank: 1 }], room, text, true);
    const barY = top + side + pick(d, 7, 4) + block.high + slack / 2;
    const keys = keysFor(plain, room, keySide, keyGap * 2);
    return html`${put((w - side) / 2, top, side, side, coverOf(c, d, plain, side))}${put(pad, top + side + pick(d, 7, 4), room, block.high, block.body)}
      ${share === undefined ? nothing : put(pad, barY + pick(d, 4, 1), room, 10, c.bar(d, share, room))}
      ${put(pad, h - pad - keySide, room, keySide, rowOf(c, d, keys, keySide, keyGap * 2), "display:flex;justify-content:center")}`;
  }
  const lines = h - pad * 2 - barHigh - pick(d, 34, 24) - pick(d, 6, 3);
  const block = stack(c, d, [{ part: "name", text: title, two: true }, { part: "small", text: sub, rank: 1 }], room, lines);
  const high = h - pad * 2 - barHigh - block.high - pick(d, 6, 3);
  const beside = room - (plain.buttons.length === 0 ? 0 : Math.min(high, keySide) + 6);
  const hasCover = Math.min(high, beside) >= pick(d, 32, 22);
  const side = Math.min(pick(d, 72, 48), high, hasCover ? beside : high);
  const keys = keysFor(plain, room - (hasCover ? side + 6 : 0), Math.min(side, keySide), keyGap);
  return html`${hasCover ? put(pad, pad, side, side, coverOf(c, d, plain, side)) : nothing}
    ${put(pad, pad, room, side, rowOf(c, d, keys, Math.min(side, keySide), keyGap), `display:flex;align-items:center;justify-content:${hasCover ? "flex-end" : "flex-start"}`)}
    ${put(pad, h - pad - barHigh - block.high, room, block.high, block.body)}${!hasBar ? nothing : put(pad, h - pad - 9, room, 10, c.bar(d, share, room))}`;
}

// ── words, a button, a list ──────────────────────────────────────────────

/** Its sign at the head, the fact at the foot. */
export function wordsTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h, low } = d.box;
  if (low) return lowTile(c, plain, d);
  const s = said(plain);
  const pad = Math.min(pick(d, ...c.pad), w * 0.1);
  const room = w - pad * 2;
  const side = clamp(h * 0.27, pick(d, 26, 20), pick(d, 58, 36));
  const top = Math.max(pad - 2, pick(d, 9, 6));
  const keySide = Math.min(pick(d, 40, 31), side + 6);
  const keys = keysFor(plain, room - side - 8, keySide, pick(d, 8, 5));
  const isRow = w >= h * 1.5 && keys.length === 0 && h < pick(d, 130, 86);
  const color = alertColor(d, plain.tone);
  const big = Math.min(sizeOf(d, "big"), h * 0.26);
  // Words that would be small as a big value take two lines as a value.
  const isBig = wide(d, whole(s), big, "big") * 0.7 <= room;
  const items: Item[] = [
    { part: isBig ? "big" : "value", text: s.value, unit: s.unit, size: isBig ? big : sizeOf(d, "value"), color, shine: true, two: true, least: 0.6 },
    { part: "name", text: s.name, two: true, rank: 1 }, { part: "small", text: s.line, rank: 2 },
  ];
  if (isRow) {
    const mark = Math.min(h - pad * 2, pick(d, 84, 50));
    const block = stack(c, d, items, room - mark - pick(d, 16, 9), h - pad);
    return html`<div class="g f" style=${`padding:0 ${pad}px;gap:${pick(d, 16, 9)}px`}><div class="no" style=${`width:${F(mark)}px;height:${F(mark)}px`}>${c.mark(d, plain, mark)}</div>${block.body}</div>`;
  }
  const block = stack(c, d, items, room, h - top - side - pad - 3);
  return html`${put(pad, top, side, side, c.mark(d, plain, side))}${put(w - pad - rowWide(keys.length, keySide, pick(d, 8, 5)), top + (side - keySide) / 2, rowWide(keys.length, keySide, pick(d, 8, 5)), keySide, rowOf(c, d, keys, keySide, pick(d, 8, 5)))}
    ${put(pad, h - pad + 2 - block.high, room, block.high, block.body)}`;
}

/** One round thing to press, its name under it or beside it. */
export function buttonTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { w, h, low } = d.box;
  if (low) return lowTile(c, plain, d);
  const s = said(plain);
  const pad = Math.min(pick(d, ...c.pad), w * 0.09);
  const color = alertColor(d, plain.tone);
  const second = s.line === "" || s.name === "" ? whole(s) : s.line;
  const keySide = pick(d, 40, 32);
  const keyGap = pick(d, 8, 5);
  if (w > h * 1.5) {
    const side = Math.min(h - pick(d, 30, 16), pick(d, 104, 64));
    const x = pad + side + pick(d, 18, 10);
    const keys = keysFor(plain, w - x - pad - pick(d, 100, 60), keySide, keyGap);
    const room = w - x - pad - (keys.length === 0 ? 0 : rowWide(keys.length, keySide, keyGap) + 8);
    const block = stack(c, d, [{ part: "name", text: s.name, two: true }, { part: "value", text: s.value, unit: s.unit, color, shine: true, rank: 1, least: 0.6 }, { part: "small", text: s.line, rank: 2 }], room, h - pad);
    return html`${put(pad, (h - side) / 2, side, side, c.mark(d, plain, side))}${put(x, (h - block.high) / 2, room, block.high, block.body)}${put(w - pad - rowWide(keys.length, keySide, keyGap), (h - keySide) / 2, rowWide(keys.length, keySide, keyGap), keySide, rowOf(c, d, keys, keySide, keyGap))}`;
  }
  const room = w - pad * 2;
  const keys = h >= pick(d, 170, 118) ? keysFor(plain, room, keySide, keyGap) : [];
  const foot = keys.length === 0 ? 0 : keySide + pick(d, 8, 5);
  const free = h - pad * 2 - foot;
  const block = stack(c, d, [{ part: "name", text: s.name, two: free > pick(d, 105, 72) }, { part: "small", text: second, keep: s.line === "", color: s.line === "" ? color : undefined, rank: 1 }], room, Math.min(free - pick(d, 32, 22), free * 0.58), true);
  const side = Math.min(free - block.high - pick(d, 6, 3), Math.min(w, h) * 0.52, pick(d, 116, 70));
  const gap = (free - block.high - side) / 3;
  return html`${put((w - side) / 2, pad + gap, side, side, c.mark(d, plain, side))}${put(pad, h - pad - foot - gap * 0.6 - block.high, room, block.high, block.body)}
    ${put(pad, h - pad - keySide, room, keySide, rowOf(c, d, keys, keySide, keyGap), "display:flex;justify-content:center")}`;
}

export function listTile(c: Craft, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { kind } = plain;
  const { w, h, low } = d.box;
  if (kind.is !== "list" || low || plain.isGone || kind.rows.length === 0) return wordsTile(c, plain, d);
  const s = said(plain);
  const edge = cardEdge(c, d);
  const pad = edge + Math.min(w * (c.card === undefined ? 0.09 : 0.06), pick(d, c.pad[0], c.pad[1]) - (c.card === undefined ? 0 : pick(d, 4, 3)));
  const top = edge + pick(d, c.card === undefined ? 10 : 6, c.card === undefined ? 6 : 3);
  const room = w - pad * 2;
  const part = c.row ?? "name";
  const size = sizeOf(d, "name") * 0.93;
  const least = Math.max(pick(d, 23, 18), lineHigh(d, part, size) + pick(d, 4, 2));
  const headHigh = lineHigh(d, "name", sizeOf(d, "name")) + pick(d, 8, 4);
  const free = h - top - headHigh - edge - pick(d, 6, 4);
  const fit = Math.max(1, Math.floor(free / least));
  const columns = kind.rows.length > fit && w >= pick(d, 300, 260) ? 2 : 1;
  const shown = kind.rows.slice(0, fit * columns);
  const each = Math.ceil(shown.length / columns);
  const step = Math.min(Math.max(least, pick(d, 36, 27)), free / each);
  const gap = pick(d, 22, 12);
  const one = (room - gap * (columns - 1)) / columns;
  const toned = (tone: LiveTone): string => (tone === "rest" ? "var(--soft)" : c.card?.tone(d, tone) ?? (tone === "on" ? "var(--soft)" : d.color(tone)));
  const valueWide = wide(d, whole(s), sizeOf(d, "small"), "small");
  const hasValue = s.value !== "" && wide(d, s.name, sizeOf(d, "name")) * 0.8 + valueWide + 10 <= room;
  const headRoom = (hasValue ? room - valueWide - 8 : room) * (c.spare ?? 1);
  const rows = shown.map((row, i) => {
    const icon = row.icon !== undefined && one >= pick(d, 84, 70) ? size * 0.95 : 0;
    const left = one - (icon === 0 ? 0 : icon + pick(d, 8, 6));
    const value = row.value === "" ? 0 : wide(d, row.value, size * 0.95, "small") + 2;
    // A narrow list says it with the color of its sign alone.
    const says = value > 0 && left - value - 8 >= Math.min(wide(d, row.name, size, part) * 0.74, pick(d, 74, 48));
    const color = row.tone === "rest" ? undefined : toned(row.tone);
    const inner = (says ? left - value - 8 : left) * (c.spare ?? 1);
    // A name too long for its line takes two small ones where the row is high enough.
    const half = Math.min(size * 0.82, (step - 2) / 2.16 / (lineHigh(d, part, 10) / 12));
    const pair = wide(d, row.name, size, part) * LEAST > inner && half >= pick(d, 9.5, 8) ? twoOf(d, row.name, inner, half, part) : undefined;
    const more = { color: !says && icon === 0 && color !== undefined ? color : "var(--ink)" };
    return put(pad + (one + gap) * Math.floor(i / each), top + headHigh + step * (i % each), one, step, html`
      ${icon === 0 ? nothing : html`<span class="no" style=${`color:${toned(row.tone)}`}>${d.symbol(row.icon!, icon)}</span>`}
      <div class="so">${pair === undefined ? words(d, part, row.name, inner, { ...more, size, least: leastFor(d, row.name, inner, size, part) }) : pair.lines.map((one) => words(d, part, one, inner + 1, { ...more, size: pair.size, style: `line-height:${F(half * 1.08)}px` }))}</div>
      ${says ? words(d, "small", row.value, value, { size: size * 0.95, color: color ?? "var(--soft)" }) : nothing}`, `gap:${pick(d, 8, 6)}px`, "f rule");
  });
  return html`${c.card === undefined ? nothing : c.card.draw(d, "list")}<div class="g" style=${c.card?.vars ?? ""}>
    ${put(pad, top, room, headHigh - pick(d, 4, 2), html`${words(d, "name", s.name, headRoom, { least: leastFor(d, s.name, headRoom, sizeOf(d, "name"), "name") })}${hasValue ? words(d, "small", whole(s), valueWide + 2, { color: plain.tone === "rest" || plain.tone === "on" ? "var(--soft)" : toned(plain.tone) }) : nothing}`, "justify-content:space-between", "f")}${rows}</div>`;
}

/** Every kind but a level, which each style draws in a way of its own. */
export function craftTile(c: Craft, level: (plain: LivePlain, d: LiveDressDraw) => TemplateResult, plain: LivePlain, d: LiveDressDraw): TemplateResult {
  switch (plain.kind.is) {
    case "level": return d.box.low ? lowTile(c, plain, d) : level(plain, d);
    case "dial": case "clock": return d.box.low ? lowTile(c, plain, d) : roundTile(c, plain, d);
    case "chart": return d.box.low ? lowTile(c, plain, d) : chartTile(c, plain, d);
    case "slide": return slideTile(c, plain, d);
    case "player": return playerTile(c, plain, d);
    case "button": return buttonTile(c, plain, d);
    case "list": return listTile(c, plain, d);
    default: return wordsTile(c, plain, d);
  }
}
/** What is on of a level, 0 to 1. With none it is all or nothing. */
export const levelOf = (plain: LivePlain): number => (plain.isGone || plain.kind.is !== "level" ? 0 : clamp(plain.kind.share ?? (plain.tone === "rest" ? 0 : 1), 0, 1));
/** From where it is to where it goes: the two ends, and none while it rests. */
export function heatOf(plain: LivePlain, kind: LivePlainDial): readonly [number, number] | undefined {
  if (plain.isGone || kind.now === undefined || kind.target === undefined || plain.tone === "rest" || plain.tone === "good") return undefined;
  const to = kind.high !== undefined && plain.tone === "cool" ? kind.high : kind.target;
  return Math.abs(to - kind.now) < 0.004 ? undefined : [turn(Math.min(kind.now, to)), turn(Math.max(kind.now, to))];
}
/** Where a finger set it: one place, or two. */
export const aims = (plain: LivePlain, kind: LivePlainDial): number[] => (plain.isGone ? [] : [kind.target, kind.high].filter((one): one is number => one !== undefined));
/** A page behind the tiles: the color, and the material very quiet on it. */
export const quietPage = (d: LiveDressDraw, name: string | undefined, opacity: number, blend = "normal"): TemplateResult => {
  const picture = name === undefined ? undefined : d.look.pictures?.[name];
  return html`<i class="g" style=${`background:${d.color("page")}`}></i>${picture === undefined ? nothing : html`<i class="g" style=${`background:${d.picture(name!)} 0 0 / ${picture.points[0]}px ${picture.points[1]}px;opacity:${opacity};mix-blend-mode:${blend}`}></i>`}`;
};
