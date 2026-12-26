// The style "pixel" for the stills: a game of sixteen colors, one size of pixel
// everywhere, and light made of dots. The mock's drawing is in the app repo,
// docs/more-looks-mocks-2026-12/tiles/stylesb.js. Everything here is counted in
// pixels of the tile: 1.5 points on the iPhone, one on the watch.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import { type Svg, box as boxPath, cover, isLamp as lampOf, r1, sheet, thin } from "./draw.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { fitWords, wide } from "./parts.js";
import { isHalfWay, wholeKeys, type LivePlain, type LivePlainButton, type LiveTone } from "./plain.js";

type Color = number;
type Side = "start" | "middle" | "end";
type Paint = (x: number, y: number) => Color | undefined;
type Kind<K extends LivePlain["kind"]["is"]> = Extract<LivePlain["kind"], { is: K }>;

// ── dots ─────────────────────────────────────────────────────────────────

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FLOOR = 0x110d26, STONE = 0x4a3f74, PALE = 0x5d5190, SHADE = 0x0f0b26, WHITE = 0xffffff, CREAM = 0xfff1cf, GRAY = 0x8f88b8;

/** Between two colors of a ramp by a pattern of dots, 0 the first to 1 the last. */
function dither(ramp: readonly Color[], value: number, x: number, y: number): Color {
  const place = clamp(value, 0, 0.999) * (ramp.length - 1), step = Math.floor(place);
  return place - step > (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16 ? ramp[step + 1]! : ramp[step]!;
}
function blend(a: Color, b: Color, share: number): Color {
  const part = (shift: number) => clamp(Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * share), 0, 255) << shift;
  return part(16) | part(8) | part(0);
}
function luminance(color: Color): number {
  const part = (shift: number) => { const v = ((color >> shift) & 255) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * part(16) + 0.7152 * part(8) + 0.0722 * part(0);
}

/** Whether a dot is in a box with round corners. */
function isIn(x: number, y: number, w: number, h: number, r: number): boolean {
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  const dx = x < r ? r - x - 0.5 : x >= w - r ? x - (w - r) + 0.5 : 0, dy = y < r ? r - y - 0.5 : y >= h - r ? y - (h - r) + 0.5 : 0;
  return dx * dx + dy * dy <= r * r;
}

const canvasOf = (w: number, h: number): CanvasRenderingContext2D | null => {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d", { willReadFrequently: true });
};

/** A small picture, dot by dot. */
class Art {
  readonly #dots: Int32Array;
  constructor(readonly w: number, readonly h: number) { this.#dots = new Int32Array(w * h).fill(-1); }

  isSet(x: number, y: number): boolean { return this.#dots[y * this.w + x]! >= 0; }
  dot(x: number, y: number, color: Color): void { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.#dots[y * this.w + x] = color; }
  /** Every dot of a box that has a color; none leaves what is there. */
  paint(x: number, y: number, w: number, h: number, color: Paint): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const one = color(i, j); if (one !== undefined) this.dot(x + i, y + j, one); }
  }
  rect(x: number, y: number, w: number, h: number, color: Color): void { this.paint(x, y, w, h, () => color); }
  sprite(rows: readonly string[], x: number, y: number, colors: Readonly<Record<string, Color>>): void {
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const one = colors[row[i]!]; if (one !== undefined) this.dot(x + i, y + j, one); } });
  }
  /** The tile's own shape with a frame `line` dots wide, and what `color` says
   * inside. */
  scene(r: number, frame: Color, color: Paint, line = 1): void {
    const { w, h } = this;
    const isEdge = (x: number, y: number) => { for (let i = 1; i <= line; i++) if (!isIn(x - i, y, w, h, r) || !isIn(x + i, y, w, h, r) || !isIn(x, y - i, w, h, r) || !isIn(x, y + i, w, h, r)) return true; return false; };
    this.paint(0, 0, w, h, (x, y) => (!isIn(x, y, w, h, r) ? undefined : isEdge(x, y) ? frame : color(x, y)));
  }
  /** A raised block: its shadow, its face and the light on its upper edge. */
  block(x: number, y: number, w: number, h: number, face: Color, shade: Color, shine: Color): void {
    this.rect(x + 1, y + 1, w - 2, h, SHADE);
    this.rect(x + 1, y, w - 2, h, shade);
    this.rect(x, y + 1, w, h - 2, shade);
    this.rect(x + 1, y, w - 2, h - 3, face);
    this.rect(x, y + 1, w, h - 5, face);
    this.rect(x + 1, y, w - 2, 1, shine);
    this.rect(x, y + 1, 1, h - 6, shine);
  }
  /** A row of blocks, `on` of them lit in the colors of `steps`. */
  meter(x: number, y: number, w: number, h: number, on: number | undefined, steps: readonly Color[], rest: Color): void {
    const { from, size, count } = meterOf(x, w), lit = on === undefined || on <= 0.001 ? 0 : Math.max(1, Math.round(on * count));
    for (let i = 0; i < count; i++) this.rect(from + i * (size + 1), y, size, h, i < lit ? steps[Math.min(steps.length - 1, Math.floor((i * steps.length) / count))]! : rest);
  }
  url(): string {
    const pen = canvasOf(this.w, this.h);
    if (pen === null) return "";
    const image = pen.createImageData(this.w, this.h);
    this.#dots.forEach((color, i) => { if (color >= 0) image.data.set([color >> 16, (color >> 8) & 255, color & 255, 255], i * 4); });
    pen.putImageData(image, 0, 0);
    return pen.canvas.toDataURL();
  }
}
function meterOf(x: number, w: number): { from: number; to: number; size: number; count: number } {
  const count = w > 170 ? 20 : 10, size = Math.max(1, Math.floor((w + 1) / count) - 1), from = x + Math.floor((w - count * (size + 1) + 1) / 2);
  return { from, to: from + count * (size + 1) - 1, size, count };
}

/** The scenes that were drawn: the same tile is drawn many times. */
const kept = new Map<string, string>();
function once(key: string, make: () => Art): string {
  let url = kept.get(key);
  if (url === undefined) {
    url = make().url();
    if (kept.size > 300) kept.clear();
    kept.set(key, url);
  }
  return url;
}

const signs = new Map<string, readonly boolean[]>();
/** Any symbol as `side` by `side` dots. None while the symbols are on their way. */
function dotsOf(d: LiveDressDraw, name: string, side: number): readonly boolean[] | undefined {
  const known = signs.get(`${name} ${side}`);
  if (known !== undefined || side < 3) return known;
  // The path and its box are the values of the symbol's own drawing.
  const found: string[] = [];
  const look = (value: unknown): void => { if (typeof value === "string") found.push(value); else if (typeof value === "object" && value !== null && "values" in value) (value.values as unknown[]).forEach(look); };
  look(d.symbol(name, side));
  const path = found.find((one) => /^\s*[Mm]\s*-?[\d.]/.test(one)), view = found.filter((one) => /^\s*-?[\d.]+( -?[\d.]+){3}\s*$/.test(one)).at(-1)?.trim().split(" ").map(Number);
  // Four times as fine, then by how much of a dot is covered.
  const fine = 4, pen = canvasOf(side * fine, side * fine);
  if (path === undefined || view === undefined || pen === null) return undefined;
  const k = (side * fine) / Math.max(view[2]!, view[3]!);
  pen.setTransform(k, 0, 0, k, (side * fine - view[2]! * k) / 2 - view[0]! * k, (side * fine - view[3]! * k) / 2 - view[1]! * k);
  pen.fill(new Path2D(path));
  const { data } = pen.getImageData(0, 0, side * fine, side * fine);
  const dots = Array.from({ length: side * side }, (_, i) => {
    let sum = 0;
    for (let j = 0; j < fine * fine; j++) sum += data[((Math.floor(i / side) * fine + Math.floor(j / fine)) * side * fine + (i % side) * fine + (j % fine)) * 4 + 3]!;
    return sum / (fine * fine) > 112;
  });
  if (signs.size > 300) signs.clear();
  signs.set(`${name} ${side}`, dots);
  return dots;
}

const PAUSE = Array.from({ length: 9 }, () => "ww..ww");
const PLAY = ["ww....", "www...", "wwww..", "wwwww.", "wwwwww", "wwwww.", "wwww..", "www...", "ww...."];
const KEY = [
  "..ggggg...........", ".gghhhgg..........", "gghhhhhgg.........", "ghh...hhgggggggggg", "ghh...hhhhhhhhhhhg",
  "ghh...hhhhhhhhhhhg", "gghhhhhggggghhghhg", ".gghhhgg...ghhghhg", "..ggggg....ggggggg",
];
const FLAG = ["poooooo..", "prrrrrrr.", "prrrrrrrr", "prrrrrrrr", "prrrrrrr.", ...Array.from({ length: 8 }, () => "p........")];

// ── the pen of one tile ──────────────────────────────────────────────────

interface Word { text: string; x: number; y: number; at: Side; color: string; size: number; room?: number; part: "name" | "value" | "big" }
interface Key { button: LivePlainButton; x: number; y: number; w: number; h: number }
interface Plan { art: string; more?: Svg; says: Word[]; keys: Key[] }
interface Keys { buttons: LivePlainButton[]; widths: number[] }

/** "Heating to 70°", and shorter "To 70°". */
const shorter = (line: string): string[] => (/^(Heating|Cooling) to /.test(line) ? [line, `To ${line.slice(11)}`] : [line]);

class Pen {
  readonly unit: number;
  readonly w: number;
  readonly h: number;
  readonly watch: boolean;
  constructor(readonly d: LiveDressDraw) {
    this.watch = d.box.watch;
    this.unit = this.watch ? 1 : 1.5;
    this.w = Math.max(12, Math.round(d.box.w / this.unit));
    this.h = Math.max(12, Math.round(d.box.h / this.unit));
  }
  get across(): number { return this.d.box.w / this.w; }
  get down(): number { return this.d.box.h / this.h; }
  /** A little rounder than the tile, so its corners show their steps. */
  get radius(): number { return Math.min(Math.round(this.d.radius / this.unit) + 2, this.h >> 1); }
  /** Words from the tile's side. */
  get pad(): number { return this.w < 60 ? 6 : 9; }
  /** From one line of words to the next. */
  get row(): number { return this.watch ? 14 : 13; }
  /** The height a key has room for. */
  get finger(): number { return this.pick(23, 24); }
  /** The small size, for words that are too long for the usual one. */
  get little(): number { return this.watch ? 0.75 : 2 / 3; }
  get isLow(): boolean { return this.h < this.pick(56, 60) && this.w > this.h * 1.25; }
  pick(phone: number, watch: number): number { return this.watch ? watch : phone; }

  hexes(part: string, tone?: string): Color[] { return this.d.colors(part, tone).map((one) => parseInt(one.slice(1, 7), 16)); }
  hex(part: string, tone?: string): Color { return this.hexes(part, tone)[0]!; }
  ramp(word: string): Color[] { return this.hexes("ground", word); }
  /** The part of a ramp that small words read on. */
  quiet(ramp: readonly Color[]): Color[] { const from = ramp.findIndex((one) => luminance(one) >= 0.063); return from < 0 ? [...ramp] : ramp.slice(0, Math.max(1, from)); }
  line(word: string): Color { return this.hex("line", word); }
  get ink(): string { return this.d.color("ink"); }
  get soft(): string { return this.d.color("soft"); }
  bright(tone: LiveTone): Color { return tone === "rest" ? GRAY : tone === "on" ? 0xffb84e : this.hex(tone); }
  tint(plain: LivePlain): string { return plain.isGone || plain.tone === "rest" ? this.soft : this.d.color(plain.tone === "on" ? "open" : plain.tone); }
  tintOf(tone: LiveTone): string { return tone === "rest" ? this.soft : this.d.color(tone === "on" ? "open" : tone); }

  // Words.
  width(text: string, size = 1): number { return text === "" ? 0 : Math.ceil((wide(this.d, text, 18.6667) - 0.5) * size); }
  fits(texts: readonly string[], room: number): { text: string; size: number } | undefined {
    for (const size of [1, this.little]) { const text = texts.find((one) => one !== "" && this.width(one, size) <= room); if (text !== undefined) return { text, size }; }
    return undefined;
  }
  /** Words on up to so many lines, none where one word alone is too wide. */
  lines(text: string, room: number, size: number, most: number): string[] | undefined {
    const out: string[] = [];
    for (const word of text.split(/\s+/)) {
      if (this.width(word, size) > room) return undefined;
      const last = out.at(-1);
      if (last !== undefined && this.width(`${last} ${word}`, size) <= room) out[out.length - 1] = `${last} ${word}`; else out.push(word);
    }
    return out.length > most ? undefined : out;
  }
  say(text: string, x: number, y: number, at: Side, color: string, size = 1, room?: number, part: Word["part"] = "name"): Word { return { text, x, y, at, color, size, part, ...(room === undefined ? {} : { room }) }; }
  value(plain: LivePlain): string { return plain.isGone && plain.value === "" ? "?" : plain.value; }
  unitOf(plain: LivePlain): { text: string; isWord: boolean } { const text = /^°[CF]$/.test(plain.unit) ? "°" : plain.unit; return { text, isWord: /^[a-zµ]/i.test(text) }; }
  whole(plain: LivePlain): string { const unit = this.unitOf(plain); return unit.isWord ? `${this.value(plain)} ${unit.text}` : this.value(plain) + unit.text; }

  /** The value in the large figures, a word of a unit small behind it. */
  big(plain: LivePlain, x: number, y: number, at: Side, room: number, color: string): Word[] | undefined {
    const unit = this.unitOf(plain), text = unit.isWord ? this.value(plain) : this.value(plain) + unit.text;
    const main = this.width(text, 2), tail = unit.isWord ? this.width(unit.text) + 3 : 0;
    if (main + tail > room) return undefined;
    if (!unit.isWord) return [this.say(text, x, y, at, color, 2, undefined, "big")];
    const from = at === "start" ? x : at === "middle" ? x - ((main + tail) >> 1) : x - main - tail;
    return [this.say(text, from, y, "start", color, 2, undefined, "big"), this.say(unit.text, from + main + 3, y, "start", this.soft)];
  }
  /** Name, value and line under each other. The name goes first where the room
   * is short, then the figure is small, then the line goes. */
  head(plain: LivePlain, x: number, at: Side, room: number, top: number, limit: number): { says: Word[]; foot: number } {
    const ways: readonly (readonly [boolean, boolean, boolean])[] = plain.line === ""
      ? [[true, true, false], [true, false, false], [false, true, false], [false, false, false]]
      : [[true, true, true], [true, false, true], [true, true, false], [true, false, false], [false, true, false], [false, false, false]];
    for (const [name, isBig, line] of ways) { const one = this.stack(plain, name, isBig, line, x, at, room, top, limit); if (one !== undefined) return one; }
    const text = this.whole(plain) || plain.name;
    // A value a little too wide is set smaller, under the name where that fits.
    const named = plain.name === "" || text === plain.name ? undefined : this.stack({ ...plain, value: "", unit: "", line: "", isGone: false }, true, false, false, x, at, room, top, limit - 12);
    if (named !== undefined) return { says: [...named.says, this.say(text, x, named.foot + 12, at, this.d.color("mark"), this.little, room, "value")], foot: named.foot + 12 };
    return { says: [this.say(text, x, top + 9, at, this.d.color("mark"), this.little, room, "value")], foot: top + 9 };
  }
  /** One of its ways, where that has room. */
  stack(plain: LivePlain, hasName: boolean, isBig: boolean, hasLine: boolean, x: number, at: Side, room: number, top: number, limit: number): { says: Word[]; foot: number } | undefined {
    const says: Word[] = [];
    let foot = top - 5;
    const add = (texts: readonly string[], color: string, part: Word["part"], most: number): boolean => {
      const fit = this.fits(texts, room);
      if (fit !== undefined) { foot += fit.size < 1 ? 12 : 15; says.push(this.say(fit.text, x, foot, at, color, fit.size, undefined, part)); return true; }
      const text = texts[0]!;
      const rows = this.lines(text, room, 1, most) ?? this.lines(text, room, this.little, most);
      if (rows === undefined) return false;
      const size = rows.every((row) => this.width(row) <= room) ? 1 : this.little;
      for (const row of rows) { foot += size < 1 ? 11 : 14; says.push(this.say(row, x, foot, at, color, size, undefined, part)); }
      return true;
    };
    if (hasName && plain.name !== "" && !add([plain.name], this.ink, "name", 2)) {
      // A name as long as a sentence is cut, and not left out.
      foot += 12;
      says.push(this.say(plain.name, x, foot, at, this.ink, this.little, room));
    }
    const text = this.whole(plain), color = plain.isGone || (plain.tone === "rest" && !/\d/.test(plain.value)) ? this.soft : this.d.color("mark");
    if (text !== "") {
      if (isBig) {
        const big = this.big(plain, x, foot + 25, at, room, color);
        if (big === undefined) return undefined;
        says.push(...big);
        foot += 25;
      } else if (!add([text], color, "value", 3)) return undefined;
    }
    if (hasLine && plain.line !== "" && !add(shorter(plain.line), this.tint(plain), "name", 2)) return undefined;
    return foot <= limit && says.length > 0 ? { says, foot } : undefined;
  }

  // Keys.
  /** The keys that fit in a row of `room`, the ones that matter first. */
  keys(plain: LivePlain, room: number, height: number): Keys {
    const size = (one: LivePlainButton) => Math.max(this.pick(26, 24), (one.icon ?? "") !== "" ? 0 : this.width(one.word ?? "") + 10);
    const total = (list: readonly LivePlainButton[]) => list.reduce((sum, one) => sum + size(one) + 3, -3);
    let buttons = height < 19 || plain.isGone ? [] : plain.buttons.slice(0, 5);
    while (buttons.length > 0 && total(buttons) > room) { const at = buttons.reduce((found, one, i) => (one.isMain === true ? found : i), -1); buttons = buttons.filter((_, i) => i !== (at < 0 ? buttons.length - 1 : at)); }
    buttons = wholeKeys(plain.buttons, buttons);
    return { buttons, widths: buttons.map(size) };
  }
  /** A row of keys, its middle or its right end at `x`. */
  strip(keys: Keys, x: number, y: number, height: number, isEnd = false): Key[] {
    const total = keys.widths.reduce((sum, one) => sum + one + 3, -3);
    let at = isEnd ? x - total : x - (total >> 1);
    return keys.buttons.map((button, i) => { const w = keys.widths[i]!, from = at; at += w + 3; return { button, x: from, y, w, h: height }; });
  }

  // Dots.
  sign(art: Art, name: string, x: number, y: number, side: number, color: (i: number, j: number) => Color): void {
    const dots = dotsOf(this.d, name, side);
    if (dots === undefined) return;
    art.paint(x, y, side, side, (i, j) => (dots[j * side + i] === true ? color(i, j) : undefined));
  }
  /** A picture of the whole tile, drawn once. The signs in it are in its key:
   * they may not have come yet. */
  draw(key: string, make: (art: Art) => void, icons: readonly string[] = []): string {
    const come = icons.map((one) => `${one}${dotsOf(this.d, one, 9) === undefined ? "?" : ""}`).join();
    return once(`${this.w} ${this.h} ${this.radius} ${this.watch} ${key} ${come}`, () => { const art = new Art(this.w, this.h); make(art); return art; });
  }
}

// ── on one line ──────────────────────────────────────────────────────────

/** A lamp's own color, for one that is not the usual warm white. */
function ownLight(plain: LivePlain): Color | undefined {
  if (plain.light === undefined || plain.isGone || plain.tone === "rest") return undefined;
  const [r, g, b] = plain.light;
  return r > 200 && g < r * 0.96 && g > r * 0.5 && b < g ? undefined : (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}
function stepsOf(pen: Pen, plain: LivePlain): Color[] {
  const own = ownLight(plain);
  if (own !== undefined) return [blend(own, 0, 0.2), own, blend(own, WHITE, 0.3)];
  if (plain.tone === "cool" || plain.tone === "good" || plain.tone === "bad") { const one = pen.bright(plain.tone); return [blend(one, 0, 0.3), blend(one, 0, 0.15), one]; }
  return pen.hexes("fillSteps");
}
const isLit = (plain: LivePlain): boolean => plain.tone !== "rest" && !plain.isGone;

/** Whatever cuts the name goes first: the keys, the blocks, then the sign. */
function low(pen: Pen, plain: LivePlain): Plan {
  const name = plain.kind.is === "player" ? pen.whole(plain) : plain.name;
  const ways = [[true, true, true], [false, true, true], [false, false, true], [false, false, false]] as const;
  for (const [hasKeys, hasMeter, hasSign] of ways) {
    const plan = lowWay(pen, plain, hasKeys, hasMeter, hasSign);
    if (plan.says.some((one) => one.text === name && (one.room === undefined || pen.width(name, one.size) <= one.room))) return plan;
  }
  return lowWay(pen, plain, false, true, true);
}
function lowWay(pen: Pen, plain: LivePlain, hasKeys: boolean, hasMeter: boolean, hasSign: boolean): Plan {
  const { w, h, pad, row, finger, little } = pen, { kind } = plain;
  const level = plain.isGone ? undefined : kind.is === "level" || kind.is === "player" ? kind.share : kind.is === "clock" ? kind.left : kind.is === "dial" ? kind.now ?? kind.target : undefined;
  const meter = level === undefined || h < 28 || !hasMeter ? 0 : pen.pick(4, 3), meterY = h - (h < 34 ? 8 : h < 44 ? 11 : 13), foot = meter > 0 ? meterY - 1 : h;
  const text = pen.whole(plain), { name } = plain;
  const main = kind.is === "player" ? [text, plain.line === "" ? name : plain.line] : [name, plain.line];
  const high = Math.min(h - 6, finger), found = w < pen.pick(100, 84) || !hasKeys ? { buttons: [], widths: [] } : pen.keys(plain, w * 0.42, high);
  const places = pen.strip(found, w - 7, (h - Math.min(19, high)) >> 1, Math.min(19, high), true);
  const right = (places[0]?.x ?? w - pad + 5) - 5;
  let side = Math.min(foot - 8, pen.pick(18, 16));
  if (!hasSign || side < 9 || right - pad - side - 5 < pen.width(text === "" ? name : text, little)) side = 0;
  const left = side > 0 ? pad + side + 5 : pad, room = right - left;
  const isTwo = foot >= 2 * row + 1, one = (foot >> 1) + 5, above = Math.max(pen.pick(12, 14), ((foot - 2 * row) >> 1) + 11), lit = pen.tint(plain);
  const said = kind.is === "player" ? "" : text;
  const words = (): Word[] => {
    const [first, second] = main as [string, string];
    for (const size of [1, little]) {
      const n = pen.width(first, size), v = pen.width(said, size), l = pen.width(second, size);
      const last = said === "" ? [] : [pen.say(said, right, one, "end", lit, size, undefined, "value")];
      if (isTwo && second !== "" && Math.max(n, l) + (v > 0 ? v + 7 : 0) <= room) return [pen.say(first, left, above, "start", pen.ink, size), pen.say(second, left, above + row, "start", pen.soft, size), ...last];
      if (kind.is === "player" && second !== "" && n + l + 10 <= room) return [pen.say(first, left, one, "start", pen.ink, size), pen.say(second, right, one, "end", pen.soft, size)];
      if (n + v + (v > 0 ? 7 : 0) <= room) return [pen.say(first, left, one, "start", pen.ink, size), ...last];
      if (isTwo && said !== "" && Math.max(n, v) <= room) return [pen.say(first, left, above, "start", pen.ink, size), pen.say(said, left, above + row, "start", lit, size, undefined, "value")];
    }
    const v = said === "" ? 0 : pen.width(said, little) + 6;
    if (room - v >= 34) return [pen.say(first, left, one, "start", pen.ink, little, room - v), ...(v === 0 ? [] : [pen.say(said, right, one, "end", lit, little, undefined, "value")])];
    const only = said === "" ? first : said, fit = pen.fits([only], room);
    return [pen.say(only, side > 0 ? left : (left + right) >> 1, one, side > 0 ? "start" : "middle", lit, fit?.size ?? little, room, "value")];
  };
  const isOn = isLit(plain), tone = kind.is === "player" ? "music" : isOn ? plain.tone : "rest", own = ownLight(plain), step = Math.round((level ?? 0) * 40);
  const picture = kind.is === "player" && !plain.isGone && side > 0 ? kind.picture : undefined;
  const art = pen.draw(`low ${tone} ${own} ${level === undefined} ${step} ${side} ${right} ${meter} ${isOn} ${places.length}`, (a) => {
    const ramp = pen.quiet(pen.ramp(tone)), color = own ?? (isOn ? (kind.is === "player" ? 0x7fe8c0 : pen.bright(plain.tone)) : GRAY);
    a.scene(pen.radius, pen.line(tone), (x, y) => dither(ramp, isOn ? 1.05 - (Math.abs(x - left + side / 2) / Math.max(60, w)) * 1.5 : (y / h) * 0.6, x, y));
    if (side > 0) pen.sign(a, plain.icon, pad, (foot - side) >> 1, side, (_, j) => (kind.is === "level" && level !== undefined && (side - j) / side > step / 40 + 0.04 ? PALE : color));
    if (meter > 0) a.meter(pad, meterY, (places.length === 0 ? w - pad : right) - pad, meter, level, kind.is === "player" ? [pen.hex("fill")] : stepsOf(pen, plain), pen.hex("rest"));
  }, [plain.icon]);
  return { art, says: words(), keys: places, ...(picture === undefined ? {} : { more: picturePart(pen, plain, pad, (foot - side) >> 1, side) }) };
}

/** A player's own picture, in its place of the scene. */
const picturePart = (pen: Pen, plain: LivePlain, x: number, y: number, side: number): Svg => cover(pen.d, plain, { x: x * pen.across, y: y * pen.down, w: side * pen.across, h: side * pen.down }, 0);

// ── a level: a thing in a dark room ──────────────────────────────────────

function stage(pen: Pen, plain: LivePlain, o: { level: number | undefined; floor: number; top: number; isQuiet: boolean; meter?: number; mid?: number }): string {
  const { w, h } = pen, hasLamp = lampOf(plain) && plain.kind.is === "level", isOn = !plain.isGone && (isLit(plain) || (o.level ?? 0) > 0), k0 = isOn ? clamp(o.level ?? 0.75, 0, 1) : 0;
  const step = k0 > 0 ? Math.max(2, Math.round(k0 * 25)) : 0, k = step / 25, word: LiveTone = isOn ? (plain.tone === "rest" ? "on" : plain.tone) : "rest", own = ownLight(plain);
  const { floor, top } = o, mid = o.mid ?? w / 2;
  return pen.draw(`stage ${hasLamp} ${step} ${o.level === undefined} ${word} ${own} ${floor} ${top} ${o.isQuiet} ${o.meter} ${mid}`, (a) => {
    const night = own === undefined ? pen.ramp(word) : [0x15112c, 0x231a47, ...[0.22, 0.42, 0.65, 0.88].map((s) => blend(0x231a47, own, s)), blend(own, WHITE, 0.35)];
    const ramp = o.isQuiet ? pen.quiet(night) : night;
    const boards = own === undefined ? word === "on" || word === "warm" || word === "open" || word === "rest" ? [0x231a3c, 0x5c3040, 0xa65a40, 0xf0a050] : [0.05, 0.3, 0.6, 0.9].map((one) => blend(0x231a3c, pen.bright(word), one)) : [0x231a3c, blend(0x231a3c, own, 0.3), blend(0x231a3c, own, 0.6), own];
    const shade = own === undefined ? [0xe8743a, 0xffb84e, 0xffe7a0, 0xfffbe6] : [blend(own, 0, 0.25), own, blend(own, WHITE, 0.5), blend(own, WHITE, 0.88)];
    const wideRoom = o.mid === undefined ? w : o.mid * 2;
    // A lamp in a high room is twice as large.
    const s = floor >= 110 && wideRoom >= 70 ? 2 : 1, pole = Math.min(16 * s, Math.max(6, floor - 17)), stand = floor - pole, head = stand - 13 * s;
    const hasWindow = hasLamp && !pen.watch && wideRoom >= 70 && floor >= 34;
    const size = Math.min(wideRoom, floor * 1.1) / 78;
    a.scene(pen.radius, pen.line(word), (x, y) => {
      const dx = Math.abs(x - mid + 0.5);
      if (y >= floor + 3) return FLOOR;
      if (y >= floor) { const light = k * (1.05 - dx / (wideRoom * 0.62)); return dither(boards, y === floor ? light + 0.12 : light - 0.2, x, y); }
      if (hasLamp) {
        if (y >= floor - 2 * s && dx < 6 * s) return y < floor - s ? (dx < 5 * s ? 0xc98a4a : 0x231a3c) : 0x8a5230;
        if (y >= stand && dx < s) return 0xc98a4a;
        const half = 7 * s + (y - head) * 0.5;
        if (y >= head && y < stand && dx < half) return k > 0 ? dither(shade, 0.25 + k * 0.75 - (dx / half) * 0.35, x, y) : dx > half - 1.5 ? STONE : PALE;
        if (hasWindow && x >= 8 && x < 24 && y >= 12 && y < 30) {
          if (x === 8 || x === 23 || y === 12 || y === 29 || x === 15 || y === 20) return k > 0.48 ? 0x8a5a6a : STONE;
          if ((x - 19) ** 2 + (y - 16) ** 2 < 7) return CREAM;
          return (x * 7 + y * 13) % 29 === 0 ? 0xa79bd0 : 0x101a3c;
        }
      }
      const far = Math.hypot(dx, (y - (hasLamp ? stand - 5 * s : (floor + top) / 2)) * 1.05) / ((24 + k * 46) * Math.max(1, size));
      let light = k > 0 ? (0.3 + k * 0.72) * (1 - far) : 0;
      if (hasLamp && k > 0) {
        if (y >= stand && dx < 9 * s + (y - stand) * 1.15) light += 0.2 + k * 0.14;
        if (y < head && dx < 5 * s + (head - y) * 0.8) light += 0.1 + k * 0.1;
      }
      return dither(ramp, light, x, y);
    });
    if (!hasLamp) {
      const side = Math.min(floor - top - 5, wideRoom - 24, pen.pick(56, 44), Math.max(20, Math.floor(h / 3)));
      if (side >= 10) {
        const main = own ?? pen.bright(word), colors = [blend(main, 0, 0.25), main, blend(main, WHITE, 0.55)], full = o.level === undefined ? (isOn ? 1 : 0) : k;
        pen.sign(a, plain.icon, Math.round(mid - side / 2), floor - 1 - side, side, (i, j) => ((side - j) / side <= full + 0.02 ? dither(colors, 1 - (j / side) * 0.9, i, j) : isOn || o.level !== undefined ? PALE : GRAY));
      }
    }
    if (o.meter !== undefined) a.meter(pen.pad - 1, o.meter, w - 2 * pen.pad + 2, pen.pick(5, 4), o.level, stepsOf(pen, plain), pen.hex("rest"));
  }, [plain.icon]);
}

function levelTile(pen: Pen, plain: LivePlain, share: number | undefined): Plan {
  const { w, h, pad, row, finger, little } = pen, isLamp = lampOf(plain), isTall = h >= pen.pick(118, 116), hasBar = share !== undefined;
  const below = isTall ? pen.keys(plain, w - 12, finger) : { buttons: [], widths: [] }, up = below.buttons.length === 0 ? 0 : finger + 2;
  const ends = meterOf(pad - 1, w - 2 * pad + 2), room = ends.to - ends.from, mid = w >> 1;
  const { name, line } = plain, text = pen.whole(plain), lit = plain.isGone || !isLit(plain) ? pen.soft : pen.d.color("open");
  let base = h - up - (hasBar ? pen.pick(17, 14) : pen.pick(10, 9));
  const says: Word[] = [];
  if (line !== "" && (plain.isGone ? h >= 70 : isLamp ? isTall : h >= pen.pick(88, 84))) {
    const fit = pen.fits([line], room);
    if (fit !== undefined) { says.push(pen.say(line, mid, base, "middle", pen.soft, fit.size)); base -= row; }
  }
  const size = [1, little].find((one) => pen.width(name, one) + pen.width(text, one) + 6 <= room);
  if (size !== undefined) says.push(pen.say(name, ends.from, base, "start", pen.ink, size), pen.say(text, ends.to, base, "end", lit, size, undefined, "value"));
  else {
    // Under each other, the name on two lines where there is height.
    const fit = pen.fits([name], room);
    if (h - up >= pen.pick(56, 66)) {
      says.push(pen.say(text, mid, base, "middle", lit, pen.fits([text], room)?.size ?? little, room, "value"));
      base -= row;
      const pair = fit === undefined && h - up >= pen.pick(80, 84) ? pen.lines(name, room, 1, 2) ?? pen.lines(name, room, little, 2) : undefined;
      if (pair === undefined) says.push(pen.say(name, mid, base, "middle", pen.ink, fit?.size ?? little, room));
      else { const two = pair.every((one) => pen.width(one) <= room) ? 1 : little; [...pair].reverse().forEach((one, i) => { if (i > 0) base -= row; says.push(pen.say(one, mid, base, "middle", pen.ink, two)); }); }
    } else says.push(pen.say(text, mid, base, "middle", lit, pen.fits([text], room)?.size ?? little, room, "value"));
  }
  const floor = Math.max(14, base - pen.pick(16, 14)), corner = below.buttons.length === 0 ? pen.keys(plain, w / 2 - pen.pick(20, 17), finger) : { buttons: [], widths: [] };
  return {
    says, keys: [...pen.strip(below, mid, h - finger - 2, 19), ...pen.strip(corner, w - 6, 6, 19, true)],
    art: stage(pen, plain, { level: share, floor, top: 5, isQuiet: false, ...(hasBar ? { meter: h - up - pen.pick(13, 11) } : {}) }),
  };
}

// ── words and a button ───────────────────────────────────────────────────

function wordsTile(pen: Pen, plain: LivePlain): Plan {
  const { w, h, pad, finger } = pen;
  if (w >= h * 1.35) {
    // The thing at the left on its floor, the words beside it.
    const mid = Math.round(Math.min(w * 0.22, h * 0.5)), left = mid * 2 + 4, floor = h - 9;
    const head = pen.head(plain, left, "start", w - left - pad, 0, h - 12), down = Math.max(7, (h - head.foot) >> 1);
    return { says: head.says.map((one) => ({ ...one, y: one.y + down })), keys: [], art: stage(pen, plain, { level: undefined, floor, top: 5, isQuiet: true, mid }) };
  }
  const below = pen.keys(plain, w - 12, finger), hasKeys = below.buttons.length > 0 && h >= finger + 44;
  const head = pen.head(plain, w >> 1, "middle", w - 2 * pad, pen.pick(10, 8), hasKeys ? h - finger - 6 : h - 8), floor = hasKeys ? h - finger - 8 : h - 9;
  return { says: head.says, keys: hasKeys ? pen.strip(below, w >> 1, h - finger - 1, 19) : [], art: stage(pen, plain, { level: undefined, floor, top: Math.min(floor, head.foot + 5), isQuiet: true }) };
}

/** A big key with the symbol on it, pressed in while it is on. */
function buttonTile(pen: Pen, plain: LivePlain): Plan {
  const { w, h, pad } = pen, isWide = w > h * 1.35, isOn = isLit(plain);
  let side = isWide ? Math.min(h - 16, Math.floor(w / 3), pen.pick(64, 48)) : 0;
  let x = isWide ? pad + 3 : 0, y = isWide ? (h - side) >> 1 : 9, says: Word[] = [];
  if (side >= 18) {
    const left = x + side + 8, head = pen.head(plain, left, "start", w - left - pad, 0, h - 12), down = Math.max(7, (h - head.foot) >> 1);
    says = head.says.map((one) => ({ ...one, y: one.y + down }));
  }
  // The largest key that leaves room for the words. The name stays: the key
  // itself says whether it is on.
  const only: LivePlain = { ...plain, line: "", value: "", unit: "" }, most = Math.min(w - 24, h - 34, pen.pick(56, 44));
  for (const [facts, isBig, least] of [[plain, true, 0.34], [plain, false, 0.34], [{ ...plain, line: "" }, true, 0.32], [{ ...plain, line: "" }, false, 0.28], [only, false, 0.2]] as const) {
    for (let one = most; says.length === 0 && one >= Math.max(18, h * least); one -= 2) {
      const head = pen.stack(facts, true, isBig, true, w >> 1, "middle", w - 2 * pad, 17 + one, h - 7);
      if (head === undefined) continue;
      const by = Math.max(-2, (h - 9 - head.foot) >> 1);
      side = one;
      x = (w - side) >> 1;
      y += by;
      says = head.says.map((word) => ({ ...word, y: word.y + by }));
    }
  }
  if (says.length === 0) says = pen.head(plain, w >> 1, "middle", w - 2 * pad, 9, h - 7).says;
  x = Math.round(x);
  const word = isOn ? plain.tone : "rest", own = ownLight(plain);
  const art = pen.draw(`button ${word} ${own} ${x} ${y} ${side}`, (a) => {
    const ramp = pen.quiet(pen.ramp(word)), cx = x + side / 2, cy = y + side / 2;
    const face = own ?? (isOn ? (plain.tone === "on" ? 0xffb84e : plain.tone === "good" ? pen.hex("knob") : pen.bright(plain.tone)) : pen.hex("buttonTwo"));
    a.scene(pen.radius, pen.line(word), (i, j) => dither(ramp, isOn ? 1.15 - (Math.hypot(i - cx, j - cy) / Math.max(side, 20)) * 0.75 : (j / h) * 0.7, i, j));
    if (side < 18) return;
    const depth = isOn ? 2 : 0, sign = Math.floor((side * 3) / 5), ink = luminance(face) > 0.2 ? 0x2a1608 : pen.hex("onButtonTwo");
    a.block(x, y + depth, side, side - depth, face, blend(face, SHADE, 0.6), blend(face, WHITE, 0.6));
    pen.sign(a, plain.icon, x + ((side - sign) >> 1), y + depth + ((side - 3 - sign) >> 1), sign, () => ink);
  }, [plain.icon]);
  return { art, says, keys: [] };
}

// ── a list ───────────────────────────────────────────────────────────────

/** Header and rows, as the menu of a game has them. */
function listTile(pen: Pen, plain: LivePlain, rows: Kind<"list">["rows"]): Plan {
  if (rows.length === 0 || plain.isGone) return wordsTile(pen, plain);
  const { w, h, pad, row, little } = pen, end = w - pad, base = pen.pick(19, 17), text = pen.whole(plain), says: Word[] = [];
  const tail = text === "" ? 0 : pen.width(text) + 6, room = end - pad - tail, fit = pen.fits([plain.name], room);
  says.push(pen.say(plain.name, pad, base, "start", pen.ink, fit?.size ?? little, room));
  if (text !== "") says.push(pen.say(text, end, base, "end", pen.tint(plain), 1, undefined, "value"));
  const top = base + 5, count = Math.max(1, Math.min(rows.length, Math.floor((h - top - 5) / row))), each = Math.min(Math.floor((h - top - 5) / count), row + 6), shown = rows.slice(0, count);
  // In the narrowest tile the color of the name is the sign.
  const indent = w >= pen.pick(60, 58) ? 13 : 0;
  // All rows in one size.
  const fitsAll = shown.every((one) => pen.width(one.name) + (one.value === "" ? 0 : pen.width(one.value) + 5) <= end - pad - indent);
  shown.forEach((one, i) => {
    const y = top + i * each + (each >> 1) + 5, from = pad + indent, color = pen.tintOf(one.tone), all = end - from;
    const size = fitsAll ? 1 : pen.width(one.name, little) + (one.value === "" ? 0 : pen.width(one.value, little) + 5) <= all ? little : undefined;
    if (size !== undefined) { says.push(pen.say(one.name, from, y, "start", pen.ink, size)); if (one.value !== "") says.push(pen.say(one.value, end, y, "end", color, size, undefined, "value")); return; }
    const last = one.value === "" ? 0 : pen.width(one.value, little) + 5;
    if (last > 0 && all - last >= pen.pick(48, 52)) { says.push(pen.say(one.name, from, y, "start", pen.ink, little, all - last), pen.say(one.value, end, y, "end", color, little, undefined, "value")); return; }
    // Too narrow for both: the name says which one it is, its color how it is.
    says.push(pen.say(one.name, from, y, "start", one.tone === "rest" ? pen.ink : color, little, all));
  });
  const word = plain.isGone ? "rest" : plain.tone;
  const art = pen.draw(`list ${word} ${top} ${each} ${shown.map((one) => `${one.icon}${one.tone}`).join()}`, (a) => {
    const ramp = pen.quiet(pen.ramp(word)), deep = ramp.length > 1 ? ramp : [ramp[0]!, ramp[0]!];
    a.scene(pen.radius, pen.line(word), (x, y) => (y === top - 1 ? (x & 1 ? FLOOR : PALE) : y < top ? dither(deep, 0.5, x, y) : dither(deep.slice(0, 2), (y / h) * 0.35, x, y)));
    if (indent > 0) shown.forEach((one, i) => { const y = top + i * each + (each >> 1); if (one.icon === undefined || one.icon === "") a.rect(pad, y - 2, 5, 5, pen.bright(one.tone)); else pen.sign(a, one.icon, pad - 1, y - 5, 11, () => pen.bright(one.tone)); });
  }, shown.map((one) => one.icon ?? ""));
  return { art, says, keys: [] };
}

// ── a player ─────────────────────────────────────────────────────────────

/** The cover as 8 bit art, the title beside it or under it. */
function playerTile(pen: Pen, plain: LivePlain): Plan {
  const kind = plain.kind as Kind<"player">, { w, h, pad, row, finger, little } = pen;
  const hasBar = kind.share !== undefined && !plain.isGone && h >= 60, found = pen.keys(plain, w - 14, finger), hasKeys = found.buttons.length > 0 && h >= finger + 46;
  const past = hasBar && h >= 74 ? (kind.past ?? "") : "";
  const foot = hasKeys ? h - finger - 4 : past === "" ? h - 6 : h - 8 - row, barY = foot - 6, body = hasBar ? barY - 4 : foot, isBeside = w >= body + pen.pick(34, 40) || w > h * 1.25;
  let side = isBeside ? Math.min(body - 8, Math.floor(w * 0.31)) : Math.min(w - 24, body - 8 - pen.pick(34, 32));
  if (side < 16) side = 0;
  const title = pen.whole(plain), under = plain.line === "" ? plain.name : plain.line;
  let x = side > 0 && isBeside ? 8 + side + pen.pick(8, 6) : pad;
  if (isBeside && side > 0 && pen.fits([title], w - pad - x) === undefined && pen.lines(title, w - pad - x, little, 2) === undefined && w < 130) { side = 0; x = pad; }
  const coverX = isBeside ? 8 : (w - side) >> 1, at: Side = isBeside ? "start" : "middle", room = isBeside ? w - pad - x : w - 2 * pad, top = isBeside ? 9 : side > 0 ? side + 13 : 9;
  const says: Word[] = [], most = Math.max(1, Math.min(3, Math.floor((body - top + 3) / row))), one = pen.lines(title, room, 1, most), rows = one ?? pen.lines(title, room, little, most), size = one === undefined ? little : 1;
  let y = top + 10;
  for (const text of rows ?? [title]) { says.push(pen.say(text, isBeside ? x : w >> 1, y, at, plain.isGone ? pen.soft : pen.ink, size, room, "value")); y += row; }
  for (const text of under === plain.name ? [under] : [under, plain.name]) {
    const fit = y <= body ? pen.fits([text], room) : undefined;
    if (fit !== undefined) { says.push(pen.say(text, isBeside ? x : w >> 1, y, at, pen.soft, fit.size)); y += row; }
  }
  let keys: Key[] = [];
  if (hasKeys) {
    const total = found.widths.reduce((sum, width) => sum + width + 3, -3), hasPast = past !== "" && total + pen.width(past) + 6 <= w - 2 * pad;
    keys = pen.strip(found, hasPast ? w - 7 : w >> 1, h - finger - 1, 19, hasPast);
    if (hasPast) says.push(pen.say(past, pad, h - finger + 13, "start", pen.soft));
  } else if (past !== "") {
    says.push(pen.say(past, pad, h - 9, "start", pen.soft));
    if (kind.length !== undefined && pen.width(past) + pen.width(kind.length) + 8 <= w - 2 * pad) says.push(pen.say(kind.length, w - pad, h - 9, "end", pen.soft));
  }
  const step = hasBar ? Math.round(clamp(kind.share!, 0, 1) * (w - 16)) : -1, isOn = isLit(plain), hasPicture = !plain.isGone && (kind.picture ?? "") !== "";
  const art = pen.draw(`player ${side} ${coverX} ${step} ${barY} ${isOn} ${hasPicture}`, (a) => {
    const night = pen.quiet(pen.ramp("music"));
    a.scene(pen.radius, pen.line("music"), (i, j) => dither(night, 0.95 - (j / h) * 0.9 + (i / w) * 0.1, i, j));
    if (side > 0) {
      a.rect(coverX - 1, 7, side + 2, side + 2, isOn ? CREAM : PALE);
      // A sun over the sea stands for a cover the song has not.
      a.paint(coverX, 8, side, side, (i, j) => {
        if (!isOn) return (i + j) % 8 < 4 ? 0x2c2450 : 0x342a5c;
        const u = i / side, v = j / side;
        if (v < 0.55) return Math.hypot(u - 0.56, v - 0.36) < 0.2 ? 0xffe9a8 : dither([0x2a4f86, 0x7a5a94, 0xe0785a, 0xffb45e], v * 1.7, i, j);
        return Math.abs(u - 0.56) < 0.17 - (v - 0.55) * 0.2 && j % 3 !== 0 ? 0xffd27e : dither([0x2fa39b, 0x1d6f86, 0x173f6b], (v - 0.55) * 2.1, i, j);
      });
      if (!isOn) pen.sign(a, plain.icon, coverX + (side >> 2), 8 + (side >> 2), side >> 1, () => GRAY);
    }
    if (step >= 0) { a.rect(8, barY, w - 16, 3, 0x120d2c); a.rect(8, barY, step, 3, pen.hex("fill")); a.rect(7 + Math.min(step, w - 18), barY - 1, 3, 5, WHITE); }
  }, [plain.icon]);
  return { art, says, keys, ...(hasPicture && side > 0 ? { more: picturePart(pen, plain, coverX, 8, side) } : {}) };
}

// ── a dial: a fire, ice, or blocks from cold to hot ──────────────────────

function dialTile(pen: Pen, plain: LivePlain): Plan {
  const dial = plain.kind as Kind<"dial">, { w, h, pad, finger, little } = pen, isHeat = /thermometer|flame|snowflake|heater|heat|air\.|fan/.test(plain.icon);
  const isSplit = isHeat && w >= 130 && w > h * 1.4, area = isSplit ? Math.floor(w * 0.56) : w, mid = area >> 1, found = pen.keys(plain, area - 10, finger);
  const isFlanked = found.buttons.length === 2 && (area - pen.width(pen.whole(plain), 2)) / 2 >= Math.max(...found.widths) + 8 && h >= finger + 24;
  const hasEnds = !isHeat && dial.ends !== undefined && h >= pen.pick(76, 84), foot = isHeat ? h - (isSplit ? 7 : 18) : h - (hasEnds ? pen.pick(28, 27) : pen.pick(18, 16));
  const isBelow = !isFlanked && found.buttons.length > 0 && (isSplit ? h >= finger + 58 : !isHeat && foot - finger >= 58), stripY = (isHeat ? h - 4 : foot) - finger - 1;
  const head = pen.head(plain, mid, "middle", area - 2 * pad + 4, h >= 74 ? pen.pick(10, 8) : 7, Math.max(16, isBelow ? stripY - 3 : foot));
  const says = [...head.says];
  let keys: Key[] = [];
  const figure = says.find((one) => one.size === 2);
  if (isFlanked && figure !== undefined) {
    const y = Math.max(3, figure.y - 20), out = Math.min(area / 2 - 8, pen.width(figure.text, 2) / 2 + 14 + found.widths[0]!);
    keys = found.buttons.map((button, i) => ({ button, x: Math.round(i === 0 ? area / 2 - out : area / 2 + out - found.widths[i]!), y, w: found.widths[i]!, h: 19 }));
  } else if (isBelow) keys = pen.strip(found, mid, stripY, 19);
  // Beside its fire the words stand in the middle of the height.
  if (isSplit) { const by = Math.max(0, ((isBelow ? stripY : h) - 6 - head.foot) >> 1); says.forEach((one) => { one.y += by; }); if (isFlanked) keys.forEach((one) => { one.y += by; }); }
  if (isHeat) return { says, keys, art: isSplit ? hearth(pen, plain, area, w - 8, 8, h / 4) : hearth(pen, plain, 0, w, head.foot + 5, Math.max(h * 0.3, head.foot - 14)) };
  if (hasEnds) says.push(pen.say(dial.ends![0], pad, h - 7, "start", pen.soft, little, w / 2 - pad - 4), pen.say(dial.ends![1], w - pad, h - 7, "end", pen.soft, little, w / 2 - pad - 4));
  const tone = plain.isGone ? "rest" : plain.tone, high = pen.pick(5, 4), across = w - 2 * pad, bar = foot + 4, top = head.foot + 5, floor = isBelow ? foot - finger - 6 : foot - 4;
  const place = (share: number | undefined) => (share === undefined ? -1 : pad + Math.round(clamp(share, 0, 1) * (across - 1))), aims = plain.isGone ? [] : [place(dial.target), place(dial.high)].filter((one) => one >= 0);
  const now = plain.isGone || dial.now === undefined ? undefined : Math.round(clamp(dial.now, 0, 1) * 60) / 60;
  const art = pen.draw(`gauge ${tone} ${now} ${aims.join()} ${top} ${floor} ${bar}`, (a) => {
    const ramp = pen.quiet(pen.ramp(tone)), side = Math.min(floor - top, pen.pick(40, 34), w - 24);
    a.scene(pen.radius, pen.line(tone), (x, y) => dither(ramp, (y / h) * (tone === "rest" ? 0.6 : 0.95), x, y));
    if (side >= 11) pen.sign(a, plain.icon, (w - side) >> 1, top + ((floor - top - side) >> 1), side, () => pen.bright(tone));
    a.meter(pad, bar, across, high, now, [0x3f8fd0, 0x8fd6f0, 0x7fe8c0, 0xffd27e, 0xf0844a], pen.hex("rest"));
    for (const aim of aims) { a.rect(aim - 2, bar - 3, 5, high + 6, FLOOR); a.rect(aim - 1, bar - 2, 3, high + 4, WHITE); }
  }, [plain.icon]);
  return { art, says, keys };
}

/** The fire while it heats, ice while it cools, logs at rest. */
function hearth(pen: Pen, plain: LivePlain, from: number, to: number, top: number, sky: number): string {
  const { w, h } = pen, isHot = plain.tone === "warm" && !plain.isGone, isCold = plain.tone === "cool" && !plain.isGone, word = isHot ? "warm" : isCold ? "cool" : "rest";
  const room = h - 6 - top, high = Math.floor(Math.min(room, to - from < 70 ? 30 : h > 130 ? 52 : 36));
  return pen.draw(`hearth ${word} ${from} ${to} ${high} ${sky} ${room}`, (a) => {
    const ramp = pen.ramp(word), mid = (from + to) / 2, across = Math.max(1, to - from), isWhole = from === 0;
    a.scene(pen.radius, pen.line(word), (x, y) => {
      if (y >= h - 5) return ((x >> 2) + (y >> 1)) & 1 ? 0x3a2030 : 0x4f2b34;
      if (!isHot && !isCold) return dither(ramp, (y / h) * 0.5, x, y);
      const glow = (y - sky) / (h * 0.72) - (Math.abs(x - mid) / across) * (isWhole ? 0.16 : 0.9);
      // Only what glows under words is dark enough for them.
      return dither(ramp, Math.min(isWhole ? glow : glow + 0.1, isWhole ? (y < top - 2 ? 0.3 : 1) : 0.3 + Math.max(0, x - from + 26) / 44), x, y);
    });
    if (isCold && high >= 8) {
      const start = h - high - 1, ice = Math.min(high - 3, pen.pick(15, 9));
      for (let x = 1; x < w - 1; x++) {
        const edge = h - 1 - ice - 2 * Math.sin(x * 0.13) - 1.5 * Math.sin(x * 0.31 + 1);
        for (let y = start; y < h - 1; y++) {
          if (!isIn(x - 1, y - 1, w - 2, h - 2, pen.radius - 1)) continue;
          if (y >= edge) a.dot(x, y, y < edge + 2 ? WHITE : dither([0x8fd6f0, 0x3f8fd0, 0x28508f], (y - edge) / pen.pick(18, 11), x, y));
          else { const i = x % 19, j = (y - start + Math.floor(x / 19) * 7) % 13; if ((i === 5 && j > 1 && j < 5) || (j === 3 && i > 3 && i < 7)) a.dot(x, y, 0xd8f2ff); }
        }
      }
    }
    if (isHot && high >= 8) {
      for (let x = 2; x < w - 2; x++) {
        const near = 1 - Math.abs(x - mid) / (across * 0.42);
        if (near <= 0) continue;
        const tall = high * 0.98 * near ** 0.6 * (0.62 + 0.24 * Math.sin(x * 0.52) + 0.16 * Math.sin(x * 1.13 + 1));
        for (let up = 0; up < Math.min(high, Math.floor(tall)); up++) { const part = up / Math.max(1, tall); a.dot(x, h - 5 - up, part > 0.8 ? 0xa8323a : part > 0.56 ? 0xf0644a : part > 0.3 || (x % 2 === 1 && part > 0.22) ? 0xffb84e : CREAM); }
      }
    }
    // Logs need their own height, clear of the words.
    if (!isCold && room >= 20) {
      for (const [dx, up] of [[-10, 5], [0, 5], [10, 5], [-5, 13], [5, 13]] as const) {
        a.paint(Math.floor(mid) + dx - 5, h - 3 - up - 5, 10, 10, (i, j) => { const far = Math.hypot(i - 4.5, j - 4.5); return far >= 5 ? undefined : far > 3.9 ? 0x663c2a : far > 2.6 ? 0xd9a066 : far > 1.5 ? 0xb0703c : 0xe8bd84; });
      }
    }
  });
}

// ── a chart: hills with a flag, or a town at night ───────────────────────

function chartTile(pen: Pen, plain: LivePlain): Plan {
  const kind = plain.kind as Kind<"chart">, { w, h, pad, row, little } = pen, isOneRow = h < 60, isNarrow = w < pen.pick(130, 110), color = plain.isGone ? pen.soft : pen.d.color("mark");
  const hasMarks = kind.marks.length > 1 && h >= pen.pick(96, 100) && !plain.isGone && pen.width(kind.marks[0]!, little) + pen.width(kind.marks.at(-1)!, little) + 6 <= w - 2 * pad, floor = hasMarks ? h - 15 : h, says: Word[] = [];
  let foot = 0;
  if (isNarrow) { const head = pen.head(plain, w >> 1, "middle", w - 2 * pad + 4, 8, floor - Math.max(isOneRow ? 14 : 18, Math.floor(floor * 0.32))); says.push(...head.says); foot = head.foot; } else {
    const half = isOneRow ? w - 2 * pad : Math.floor(w * 0.62), base = isOneRow ? (h < 40 ? (h >> 1) + 1 : 18) : 30;
    says.push(...((isOneRow ? undefined : pen.big(plain, 9, base, "start", half, color)) ?? [pen.say(pen.whole(plain), 9, isOneRow ? base : 19, "start", color, pen.fits([pen.whole(plain)], half)?.size ?? little, half, "value")]));
    const used = Math.max(...says.map((one) => one.x + pen.width(one.text, one.size))), room = w - (isOneRow ? 26 : 9) - used - 6;
    foot = isOneRow ? base : 32;
    (plain.isGone && isOneRow ? [plain.line] : isOneRow ? [plain.name] : [plain.name, plain.line]).filter((one) => one !== "").forEach((text, i) => {
      const fit = pen.fits([text], room);
      if (fit !== undefined || i === 0) says.push(pen.say(text, isOneRow ? w - 26 : w - 9, (isOneRow ? base : 19) + i * row, "end", i > 0 ? pen.tint(plain) : pen.ink, fit?.size ?? little, room));
    });
  }
  const known = !plain.isGone && kind.values.some((one) => one !== undefined), last = kind.marks.length - 1;
  if (hasMarks) {
    const all = kind.marks.reduce((sum, one) => sum + pen.width(one, little) + 8, 0) <= w - 2 * pad;
    kind.marks.forEach((text, i) => { if (all || i === 0 || i === last) says.push(pen.say(text, pad + ((w - 2 * pad) * i) / last, h - 5, i === 0 ? "start" : i === last ? "end" : "middle", pen.soft, little)); });
  }
  const lowest = floor - pen.pick(10, 8), top = Math.min(lowest - 8, foot + 12), tone: LiveTone = plain.isGone ? "rest" : plain.tone, isPlain = tone === "rest" || tone === "cool", word = isPlain ? "number" : tone;
  if (kind.isBars === true) return { says, keys: [], art: town(pen, tone, word, known ? kind.values : [], top - 6, floor - 3) };
  const end = w - pen.pick(14, 12), values = thin(kind.values, 48);
  const hills = Array.from({ length: w }, (_, x) => {
    if (!known || values.length < 2) return lowest;
    const place = Math.min(1, x / end) * (values.length - 1), i = Math.min(values.length - 2, Math.floor(place)), part = place - i, a = values[i], b = values[i + 1];
    const v = a === undefined || b === undefined ? (part < 0.5 ? a : b) : a + (b - a) * part * part * (3 - 2 * part);
    return v === undefined ? undefined : lowest - Math.round(clamp(v, 0, 1) * (lowest - top));
  });
  // Snow for a plain number, sand for a warm one, grass, or glowing rock.
  const [edge, soil] = isPlain ? [WHITE, [0x7fb4e0, 0x3f78b8, 0x2a4a8a, 0x1d2f62]] as const : tone === "good" ? [0xbfe6b4, [0x5fc27a, 0x2f7d6a, 0x1f4a4a, 0x15303c]] as const : tone === "bad" ? [0xffd27e, [0xf0644a, 0xa83a28, 0x7a2526, 0x47171f]] as const : [0xffe7a0, [0xf19a4f, 0xc45b54, 0x7f3a60, 0x46285c]] as const;
  const art = pen.draw(`land ${word} ${floor} ${known} ${foot} ${hills.join()}`, (a) => {
    const all = pen.ramp(word), quiet = pen.quiet(all), sky = known ? all : quiet, most = quiet.length / all.length;
    a.scene(pen.radius, pen.line(word), (x, y) => {
      if (y >= floor) return y === floor ? SHADE : FLOOR;
      const ground = hills[x];
      if (ground !== undefined && y >= ground) {
        const depth = y - ground;
        if (!known) return dither([0x3f3570, 0x2c2450, 0x1d1740], depth / 10, x, y);
        return depth < 2 || (depth < 4 && (x + y) & 1) ? edge : dither(soil, depth / pen.pick(28, 22), x, y);
      }
      if (ground === undefined && y === floor - 5 && x % 4 < 2) return PALE;
      if (y > foot + 3 && y < h * 0.7 && (x * 73 + y * 151 + ((x * y) % 7) * 31) % 397 === 5) return CREAM;
      // The words lie on the upper part: it stays dark there.
      return dither(sky, Math.min((y / h) * (isPlain ? 0.85 : 0.66), y <= foot + 2 ? most * 0.8 : 1), x, y);
    });
    if (known && tone !== "bad") {
      for (const [share, tall] of [[0.12, 11], [0.21, 8], [0.53, 9], [0.77, 12]] as const) {
        const x = Math.floor(share * w), high = pen.watch ? tall - 4 : tall, ground = hills[x];
        if (ground === undefined || ground - high < foot + 2) continue;
        for (let up = 1; up <= high; up++) { const half = up < 3 ? 0 : Math.floor((high - up) * 0.42 + 0.4); for (let dx = -half; dx <= half; dx++) a.dot(x + dx, ground - up, up < 3 ? 0x5c3040 : (high - up) % 3 === 0 && dx !== 0 ? edge : 0x2f7d6a); }
      }
    }
    const at = hills[end];
    if (known && at !== undefined && (isOneRow ? h < 60 : at - 12 > foot + 1)) a.sprite(FLAG, end, at - 12, { p: CREAM, r: pen.hex("mark", "bad"), o: 0xffa08a });
  });
  return { art, says, keys: [] };
}

/** Bars as houses, the last one with its lights on. */
function town(pen: Pen, tone: LiveTone, word: string, values: readonly (number | undefined)[], top: number, floor: number): string {
  const { w, h, pad } = pen, room = w - 2 * pad + 4, bars = thin(values, Math.max(1, Math.min(31, Math.floor(room / 4)))), count = bars.length;
  return pen.draw(`town ${word} ${top} ${floor} ${bars.join()}`, (a) => {
    const ramp = pen.quiet(pen.ramp(word)), main = tone === "rest" || tone === "cool" ? 0x3f78b8 : blend(pen.bright(tone), SHADE, 0.35);
    a.scene(pen.radius, pen.line(word), (x, y) => (y >= floor ? (y === floor ? PALE : FLOOR) : dither(ramp, y / h, x, y)));
    if (count === 0) return;
    const each = Math.floor(room / count), start = pad - 2 + ((room - each * count) >> 1), across = Math.max(1, each - 1);
    bars.forEach((bar, i) => {
      if (bar === undefined) return;
      const high = Math.max(1, Math.round(clamp(bar, 0, 1) * (floor - top))), isLast = i === count - 1, color = isLast ? 0xffb84e : main;
      a.paint(start + i * each, floor - high, across, high, (x, y) => (y === 0 ? (isLast ? 0xffe7a0 : blend(color, WHITE, 0.4)) : across >= 5 && x % 3 === 1 && x < across - 1 && y % 4 === 2 && y < high - 2 ? (isLast ? 0xfffbe6 : blend(color, SHADE, 0.5)) : color));
    });
  });
}

// ── a slide: the key's block goes to its door ────────────────────────────

function slideTile(pen: Pen, plain: LivePlain): Plan {
  const kind = plain.kind as Kind<"slide">, { w, h, pad, row, little } = pen, isTall = h >= pen.pick(62, 66) && !pen.isLow, track = isTall ? pen.pick(42, 40) : h, y0 = h - track, share = clamp(kind.share, 0, 1);
  const isDoor = /lock|door|garage|key|gate/.test(plain.icon), isOpen = kind.isOpen && !plain.isGone, text = pen.whole(plain), word = plain.isGone ? "rest" : isOpen ? "open" : plain.tone === "bad" ? "bad" : "good";
  const block = Math.min(pen.pick(27, 27), track - 10), seat = 26;
  const hasSeat = isTall ? w >= block + seat + 26 : w - block - seat - 40 >= pen.width(text, little), door = hasSeat ? w - seat - pen.pick(9, 9) : w - 5;
  const to = Math.max(5, door - block - (hasSeat ? 4 : 0)), x = 5 + Math.round(share * (to - 5)), high = track - (isTall ? 4 : 0), blockY = y0 + ((high - block) >> 1);
  const says: Word[] = [];
  let dots: number | undefined, top = y0;
  if (isTall) {
    const head = pen.head({ ...plain, line: "" }, w >> 1, "middle", w - 2 * pad, pen.pick(10, 8), y0 - 4), fit = pen.fits([kind.hint], door - block - 19);
    says.push(...head.says);
    top = head.foot + 6;
    if (share < 0.1 && !plain.isGone && fit !== undefined) says.push(pen.say(kind.hint, 13 + block, y0 + (track >> 1) + 3, "start", pen.soft, fit.size));
    else if (share < 0.1) dots = block + 11;
  } else {
    const left = share < 0.5 ? block + 13 : pad + 2, room = (share < 0.5 ? door - 5 : x - 6) - left, mid = ((h - 3) >> 1) + 5, color = plain.isGone ? pen.soft : pen.tint(plain);
    let end = left;
    const lay = (): boolean => {
      for (const size of [1, little]) {
        const n = pen.width(plain.name, size), t = pen.width(text, size);
        if (n + t + 7 <= room) { says.push(pen.say(plain.name, left, mid, "start", pen.ink, size), pen.say(text, left + n + 7, mid, "start", color, size, undefined, "value")); end = left + n + 7 + t; return true; }
        if (h >= 2 * row + 6 && Math.max(n, t) <= room) { const above = mid - (row >> 1) - 1; says.push(pen.say(text, left, above, "start", color, size, undefined, "value"), pen.say(plain.name, left, above + row, "start", pen.ink, size)); end = left + Math.max(n, t); return true; }
      }
      return false;
    };
    if (!lay()) { says.push(pen.say(text, left, mid, "start", color, pen.fits([text], room)?.size ?? little, Math.max(8, room), "value")); end = left + room; }
    if (share < 0.1 && hasSeat) dots = end + 7;
  }
  const art = pen.draw(`slide ${word} ${y0} ${door} ${hasSeat} ${isDoor} ${dots} ${top} ${x} ${block}`, (a) => {
    const ramp = pen.quiet(pen.ramp(word)), bright = plain.isGone ? GRAY : isOpen ? 0xffd27e : word === "bad" ? pen.hex("bad") : pen.hex("fill");
    a.scene(pen.radius, pen.line(word), (i, j) => (j >= h - 4 ? ((i + j * 3) % 9 < 1 ? 0x2a5a50 : j === h - 4 ? (isOpen ? 0xa06a3a : 0x4f9a78) : isOpen ? 0x5c3040 : 0x1f4a44) : dither(ramp, isOpen ? (i / w) * 1.05 - 0.2 : (j / h) * 0.7, i, j)));
    const free = y0 - top, size = Math.min(free - 4, pen.pick(44, 36), w - 24);
    if (size >= 14) pen.sign(a, plain.icon, (w - size) >> 1, top + ((free - size) >> 1), size, () => bright);
    if (hasSeat && isDoor) doorArt(a, door, y0 + 4, high - 4, isOpen);
    else if (hasSeat) {
      const side = Math.min(26, high - 8), y = y0 + ((high - side) >> 1);
      a.paint(door, y, side, side, (i, j) => (i === 0 || j === 0 || i === side - 1 || j === side - 1 ? ((i + j) % 4 < 2 ? bright : undefined) : FLOOR));
      a.sprite(PLAY, door + (side >> 1) - 2, y + (side >> 1) - 4, { w: blend(bright, FLOOR, 0.35) });
    }
    if (dots !== undefined) for (let i = dots; i < (hasSeat ? door - 5 : w - 8); i += 9) a.rect(i, y0 + (high >> 1) - 1, 2, 2, blend(bright, FLOOR, 0.35));
    // The block a finger moves, with a key or the thing's sign on it.
    const face = plain.isGone ? GRAY : isOpen ? 0xffb84e : pen.hex("knob"), sign = pen.hex("onKnob");
    a.block(x, blockY, block, block, face, plain.isGone ? 0x4a4570 : isOpen ? 0xc4602e : pen.hex("knobShade"), plain.isGone ? 0xd8d2f0 : isOpen ? CREAM : pen.hex("knobShine"));
    if (isDoor && block >= 22 && plain.icon.includes("lock")) a.sprite(KEY, x + ((block - 18) >> 1), blockY + ((block - 12) >> 1), { g: sign, h: CREAM });
    else { const s = Math.floor((block * 3) / 5); pen.sign(a, plain.icon, x + ((block - s) >> 1), blockY + ((block - 3 - s) >> 1), s, () => sign); }
  }, [plain.icon]);
  return { art, says, keys: [] };
}

/** An arch of stone with a door of boards, or the light behind it. */
function doorArt(a: Art, x: number, y: number, high: number, isOpen: boolean): void {
  a.paint(x, y, 26, high - 1, (i, j) => {
    const far = Math.hypot(i - 12.5, j - 13);
    if (j < 13 && far >= 13) return undefined;
    if (i < 3 || i >= 23 || (j < 13 && far > 10.3)) return (i * 3 + (j >> 2) * 5) % 7 < 1 ? 0x5a5480 : j % 4 === 0 ? 0x6d6696 : GRAY;
    if (isOpen) return dither([0xffe7a0, 0xffb84e, 0xc45b54], (j / high) * 1.05, i, j);
    if (i > 18 && i < 21 && j > 17 && j < 21) return 0xffd27e;
    if (j === 11 || j === 24) return 0x4a4570;
    return i % 4 === 3 ? 0x5c3040 : dither([0x8a5230, 0xb0703c], 0.8 - j / high, i, j);
  });
}

// ── a clock: what is left is the upper sand ──────────────────────────────

function clockTile(pen: Pen, plain: LivePlain): Plan {
  const kind = plain.kind as Kind<"clock">, { w, h, pad, row, finger, little } = pen, left = kind.left === undefined ? undefined : clamp(kind.left, 0, 1);
  if (left === undefined || plain.isGone) return wordsTile(pen, plain);
  const isWide = w >= h * 1.25 && w >= 88, found = pen.keys(plain, isWide ? w * 0.6 - 8 : w - 12, finger), says: Word[] = [];
  let keys: Key[] = [], top = 8, foot = h - 8, x = w >> 1;
  if (isWide) {
    x = w - Math.max(24, Math.floor(w * 0.18));
    const room = x - 18 - pad, hasKeys = found.buttons.length > 0 && h >= finger + 58, limit = hasKeys ? h - finger - 6 : h - 4;
    const head = pen.head(plain, pad + 2, "start", room, 0, limit - 6), down = Math.max(7, (limit - head.foot) >> 1);
    says.push(...head.says.map((one) => ({ ...one, y: one.y + down })));
    if (hasKeys) keys = pen.strip({ ...found }, pad + 2 + (found.widths.reduce((sum, one) => sum + one + 3, -3) >> 1), h - finger - 3, 19);
  } else {
    // The figure over the glass, the name under it.
    const hasKeys = found.buttons.length > 0 && h >= finger + 96, end = hasKeys ? h - finger - 3 : h, color = !kind.isRunning && plain.tone === "rest" ? pen.soft : pen.d.color("mark");
    let base = pen.pick(28, 30);
    const big = pen.big(plain, w >> 1, base, "middle", w - 8, color);
    if (big !== undefined) says.push(...big); else { base = 18; says.push(pen.say(pen.whole(plain), w >> 1, base, "middle", color, pen.fits([pen.whole(plain)], w - 2 * pad + 4)?.size ?? little, w - 2 * pad + 4, "value")); }
    foot = end - 8;
    const under = [plain.line, plain.name].filter((one) => one !== ""), shown = under.length > 1 && end - base >= 26 + 2 * row + 34 ? under : under.slice(-1);
    for (const text of shown) {
      if (foot - base < 14) continue;
      const fit = pen.fits([text], w - 2 * pad + 4);
      if (fit === undefined && text !== plain.name) continue;
      says.push(pen.say(text, w >> 1, foot, "middle", text === plain.name ? pen.ink : pen.soft, fit?.size ?? little, w - 2 * pad + 4));
      foot -= row;
    }
    if (hasKeys) keys = pen.strip(found, w >> 1, h - finger - 2, 19);
    foot -= 1;
    top = base + 8;
  }
  const step = Math.round(left * 60), high = Math.min(foot - top, pen.pick(74, 60)), start = top + ((foot - top - high) >> 1), half = Math.max(0, (high - 6) >> 1), isDone = plain.tone === "bad" || (!kind.isRunning && plain.tone === "warm"), word = isDone ? plain.tone : "time";
  const art = pen.draw(`clock ${word} ${step} ${x} ${start} ${high} ${kind.isRunning} ${top} ${foot}`, (a) => {
    const sky = pen.quiet(pen.ramp(word)), share = step / 60;
    a.scene(pen.radius, pen.line(word), (i, j) => dither(sky, 0.95 - (Math.hypot(i - x + 0.5, j - start - high / 2) / Math.max(h, w)) * 1.6, i, j));
    if (half < 7) { if (foot > top + 3) a.meter(pad, ((top + foot) >> 1) - 1, w - 2 * pad, 3, share, pen.hexes("fillSteps"), pen.hex("rest")); return; }
    const most = Math.min(pen.pick(13, 11), Math.max(6, Math.floor((half * 6) / 10))) * (half > 26 ? 1.3 : 1);
    const widths = Array.from({ length: half }, (_, i) => { const part = i / half; return Math.max(1, Math.round(most * (part < 0.35 ? 1 : 1 - ((part - 0.35) / 0.65) ** 1.25 * 0.93))); });
    // The upper sand falls from its top: its level is by its area.
    const all = widths.reduce((sum, one) => sum + one, 0);
    let level = half, sum = 0;
    for (let i = half - 1; i >= 0 && sum < all * share - 0.01; i--) { sum += widths[i]!; level = i; }
    const edge = Math.floor(most) + 3;
    for (let y = 0; y < half * 2 + 6; y++) {
      const isCap = y < 3 || y >= half * 2 + 3, isUp = y - 3 < half, place = isUp ? y - 3 : half * 2 + 2 - y;
      for (let i = -edge; i < edge; i++) {
        const dx = Math.abs(i + 0.5);
        if (isCap) { a.dot(x + i, start + y, y === 0 || y === half * 2 + 3 ? 0xd99a5a : y === 2 || y === half * 2 + 5 ? 0x5c3040 : 0xa65a40); continue; }
        const across = widths[place];
        if (across === undefined || dx >= across + 1) continue;
        if (dx >= across) { a.dot(x + i, start + y, 0x9fdcf5); continue; }
        const pile = (1 - share) * half * 1.05 + (1 - share) * 5 - dx * 0.42, isSand = isUp ? place >= level && share > 0 : place < pile - 1, isTop = isUp ? place === level : place > pile - 2.2;
        a.dot(x + i, start + y, isSand ? (isTop ? CREAM : dither([0xe08a3a, 0xffc45e], 0.75 - (i / across) * 0.5, x + i, y)) : i === 2 - across || (i === 3 - across && place < 4) ? 0x5f93b8 : 0x1d3352);
      }
    }
    if (kind.isRunning && share > 0.01) for (let y = 0; y < Math.floor(half * 0.82); y++) if (y % 3 < 2) a.dot(x, start + 1 + half + y, 0xffc45e);
  });
  return { art, says, keys };
}

// ── the tile ─────────────────────────────────────────────────────────────

function planOf(pen: Pen, plain: LivePlain): Plan {
  const { kind } = plain;
  if (kind.is === "slide" && pen.w >= 68 && pen.h >= 30 && !(isHalfWay(kind) && (pen.isLow || pen.h < pen.pick(62, 66)))) return slideTile(pen, plain);
  if (kind.is === "slide") return pen.isLow ? low(pen, plain) : wordsTile(pen, plain);
  if (kind.is === "chart" && (!pen.isLow || (pen.w >= pen.pick(130, 110) && pen.h >= 28)) && pen.h >= pen.pick(28, 26)) return chartTile(pen, plain);
  if (kind.is === "player" && !(pen.isLow || pen.h < 44)) return playerTile(pen, plain);
  if (pen.isLow) return low(pen, plain);
  if (kind.is === "level") return levelTile(pen, plain, plain.isGone ? undefined : kind.share);
  if (kind.is === "dial") return dialTile(pen, plain);
  if (kind.is === "clock") return clockTile(pen, plain);
  if (kind.is === "button") return buttonTile(pen, plain);
  if (kind.is === "list") return listTile(pen, plain, kind.rows);
  return wordsTile(pen, plain);
}

const picture = (href: string, x: number, y: number, w: number, h: number): Svg => (href === "" ? nothing : svg`<image href=${href} x=${r1(x)} y=${r1(y)} width=${w.toFixed(3)} height=${h.toFixed(3)} preserveAspectRatio="none" style="image-rendering:pixelated" />`);

function word(pen: Pen, one: Word): Svg {
  const size = 18.6667 * pen.unit * one.size, room = one.room === undefined ? undefined : one.room * pen.across;
  const fit = room === undefined || wide(pen.d, one.text, size) <= room + pen.unit ? { words: one.text, size } : fitWords(pen.d, one.text, room, size, "name", 1);
  return svg`<text class=${`w-${one.part}`} x=${r1(one.x * pen.across)} y=${r1(one.y * pen.down)} font-size=${fit.size.toFixed(3)} text-anchor=${one.at} style=${`fill:${one.color}`}>${fit.words}</text>`;
}
/** A raised block with its symbol or its word. */
function keyPart(pen: Pen, key: Key): Svg {
  const { button } = key, isStrong = button.isMain === true || button.isOn === true, icon = button.icon ?? "", h = Math.min(19, key.h);
  const come = icon === "" || dotsOf(pen.d, icon, 11) !== undefined;
  const url = once(`key ${key.w} ${h} ${icon} ${isStrong} ${come}`, () => {
    const a = new Art(key.w, h), face = pen.hex(isStrong ? "button" : "buttonTwo"), sign = pen.hex(isStrong ? "onButton" : "onButtonTwo");
    a.block(0, 0, key.w, h - 1, face, blend(face, SHADE, 0.55), blend(face, WHITE, 0.45));
    if (/^(play|pause)\.fill$/.test(icon)) a.sprite(icon.startsWith("play") ? PLAY : PAUSE, (key.w - 6) >> 1, (h - 4 - 9) >> 1, { w: sign });
    else if (icon !== "") pen.sign(a, icon, (key.w - 11) >> 1, (h - 4 - 11) >> 1, 11, () => sign);
    return a;
  });
  return svg`${picture(url, key.x * pen.across, key.y * pen.down, key.w * pen.across, h * pen.down)}${icon !== "" ? nothing : word(pen, pen.say(button.word ?? "", key.x + key.w / 2, key.y + (h >> 1) + 3, "middle", pen.d.color(isStrong ? "onButton" : "onButtonTwo"), pen.fits([button.word ?? ""], key.w - 4)?.size ?? pen.little, key.w - 4))}`;
}

export const pixelDress: LiveDressStill = {
  id: "pixel",
  // The corners are steps of the drawing: nothing rounds them again.
  styles: `
    .dx-pixel .dress-ground, .dx-pixel .dress-tile { border-radius: 0; }
  `,
  // Only the dark part of the evening, so words read on every place.
  ground: (d) => {
    const pen = new Pen(d), word = d.tone;
    return sheet(d, picture(pen.draw(`ground ${word}`, (a) => { const ramp = pen.quiet(pen.ramp(word)); a.scene(pen.radius, pen.line(word), (x, y) => dither(ramp, (y / pen.h) * 0.95, x, y)); }), 0, 0, d.box.w, d.box.h));
  },
  // Two dots of line and one of shade, with steps for corners.
  frame: (d) => {
    const pen = new Pen(d);
    return sheet(d, picture(pen.draw("frame", (a) => {
      const { w, h, radius } = pen, line = pen.line("music"), inner = new Art(w, h);
      inner.scene(radius, SHADE, () => undefined, 3);
      a.paint(0, 0, w, h, (x, y) => (isIn(x, y, w, h, radius) ? undefined : pen.hex("page")));
      a.scene(radius, line, (x, y) => (inner.isSet(x, y) ? SHADE : undefined), 2);
    }), 0, 0, d.box.w, d.box.h));
  },
  tile: (plain: LivePlain, d: LiveDressDraw): TemplateResult => {
    const pen = new Pen(d), plan = planOf(pen, plain);
    return sheet(d, svg`${plan.art === "" ? shapeOf(d) : picture(plan.art, 0, 0, d.box.w, d.box.h)}${plan.more ?? nothing}${plan.keys.map((one) => keyPart(pen, one))}${plan.says.map((one) => word(pen, one))}`);
  },
  // A night sky of a few dots, one small picture laid as tiles.
  page: (d) => {
    const url = once("page", () => { const a = new Art(96, 96); a.paint(0, 0, 96, 96, (x, y) => ((x * 73 + y * 151 + ((x * y) % 7) * 31) % 1543 === 5 ? 0x3f3570 : (x & 7) === ((y & 8) === 0 ? 0 : 4) && (y & 7) === 0 ? 0x17123a : 0x0f0b26)); return a; });
    const size = d.box.watch ? 96 : 144;
    return html`<i class="g" style=${`background:${url === "" ? "" : `url(${url}) 0 0/${size}px ${size}px, `}${d.color("page")};image-rendering:pixelated`}></i>`;
  },
};

/** Where nothing can be drawn dot by dot: the plain ground. */
const shapeOf = (d: LiveDressDraw): Svg => svg`<path d=${boxPath(0, 0, d.box.w, d.box.h, d.radius)} fill=${d.color("ground")} />`;
