// What the styles are drawn with: words that always fit, a paint of the table
// as CSS, and a plain version of each part of a style (`basicGround`,
// `basicFrame`, `basicTile`, `basicPage`) for one that has none of its own.

import { type TemplateResult, html, nothing, svg } from "lit";
import type { IconProvider } from "../../../renderer.js";
import { wordsWidth } from "../fit.js";
import { type LiveBox, clamp, kitSymbol, rgbCss } from "../kit.js";
import type { LiveDressDraw, LiveDressGround, LiveDressLine, LiveDressLook, LiveDressPaint, LiveLetters } from "./index.js";
import { dressFamily, dressFile } from "./load.js";
import { wholeKeys, type LivePlain, type LivePlainButton, type LiveTone } from "./plain.js";

const n = (value: number): string => String(Number(value.toFixed(2)));

// ── what a drawing is given ──────────────────────────────────────────────

let drawn = 0;

export function dressDraw(look: LiveDressLook, box: LiveBox, tone: LiveTone, seed: number, icons: IconProvider | undefined, radius = box.watch ? look.radiusWatch : look.radius): LiveDressDraw {
  const mine = `dx${++drawn}`;
  const colors = (part: string, of?: string): readonly string[] => (of === undefined ? undefined : look.colors[`${part}.${of}`]) ?? look.colors[part] ?? look.colors["ink"]!;
  return {
    look, box, radius, tone, seed, colors,
    color: (part, of) => colors(part, of)[0]!,
    picture: (name) => {
      const picture = look.pictures?.[name];
      return picture === undefined ? "none" : `url("${dressFile(picture.file)}")`;
    },
    id: (name) => `${mine}-${name}`,
    symbol: (name, size) => kitSymbol(icons, name, size),
  };
}

/** The color of what the tile says: a lamp's own, else its tone's. The strong
 * color of a drawing where the style has one. */
export function plainColor(plain: LivePlain, d: LiveDressDraw, mark = true): string {
  if (plain.light !== undefined && plain.tone !== "rest") return rgbCss(plain.light);
  return toneColor(d, plain.tone, mark);
}
export function toneColor(d: LiveDressDraw, tone: LiveTone, mark = true): string {
  if (tone === "rest") return d.color("faint");
  if (tone === "on") return d.color("fill");
  return (mark ? d.look.colors[`mark.${tone}`]?.[0] : undefined) ?? d.color(tone);
}

// ── paint ────────────────────────────────────────────────────────────────

/** A paint of the table (`LiveDressPaint`) as a CSS background layer. */
export function paintCss(paint: LiveDressPaint | undefined, fallback = "transparent"): string {
  if (paint?.stops === undefined) return paint?.color === undefined ? `linear-gradient(${fallback}, ${fallback})` : `linear-gradient(${paint.color}, ${paint.color})`;
  const stops = paint.stops.map(([at, color]) => `${color} ${n(at * 100)}%`).join(", ");
  if (paint.conic !== undefined) return `conic-gradient(from ${paint.conic}deg, ${stops})`;
  if (paint.center !== undefined) return `radial-gradient(${n((paint.radius ?? 1) * 100)}% ${n((paint.radius ?? 1) * 100)}% at ${n(paint.center[0] * 100)}% ${n(paint.center[1] * 100)}%, ${stops})`;
  return `linear-gradient(${paint.angle ?? 180}deg, ${stops})`;
}

/** The material of a tile as one CSS `background`: what lies over it, its
 * picture cut from another place for each tile, its gradient, its color. */
export function groundCss(d: LiveDressDraw, tone: string | undefined = d.tone): string {
  const { look, box, seed } = d;
  const ground: LiveDressGround = look.parts.ground;
  const layers = (ground.over ?? []).map((one) => paintCss(one));
  if (ground.grid !== undefined) {
    const { color, width, step } = ground.grid;
    const size = step[box.watch ? 1 : 0];
    for (const way of ["", "90deg, "]) layers.push(`repeating-linear-gradient(${way}${color} 0 ${width}px, transparent ${width}px ${size}px)`);
  }
  const picture = ground.picture === undefined ? undefined : look.pictures?.[ground.picture];
  if (picture !== undefined) {
    const scale = box.watch ? (ground.watchScale ?? 1) : 1;
    const [w, h] = [picture.points[0] * scale, picture.points[1] * scale];
    const cut = ground.offsets?.[Math.floor(seed * ground.offsets.length) % ground.offsets.length] ?? [-Math.round(seed * w), -Math.round(((seed * 7) % 1) * h)];
    layers.push(`${d.picture(ground.picture!)} ${n(cut[0]!)}px ${n(cut[1]!)}px / ${n(w)}px ${n(h)}px ${picture.tiles === true ? "repeat" : picture.tiles === "x" ? "repeat-x" : "no-repeat"}`);
  }
  if (ground.gradient !== undefined) layers.push(paintCss(ground.gradient));
  return [...layers, look.colors[`ground.${tone}`]?.[0] ?? ground.color].join(", ");
}

/** The lines at a tile's edge as one CSS `box-shadow`. */
export function rimCss(lines: readonly LiveDressLine[]): string {
  if (lines.length === 0) return "none";
  return lines.map(({ color, width, edge, blur }) => (edge === undefined && blur === undefined
    ? `inset 0 0 0 ${width}px ${color}`
    : `inset 0 ${edge === "bottom" ? -width : edge === "top" ? width : 0}px ${blur ?? 0}px ${color}`)).join(", ");
}

/** The style's shadow under its words, where it has one. */
export function textShadowCss(look: LiveDressLook): string {
  const s = look.parts.textShadow;
  return s === undefined ? "none" : `${s.x ?? 0}px ${s.y ?? 0}px ${s.blur}px ${s.color}`;
}

// ── words ────────────────────────────────────────────────────────────────

/** The CSS font stack of a kind of words. A cut that lacks a letter takes it
 * from the regular one, and only then from the system. */
export function fontStack(look: LiveDressLook, part: LiveLetters): string {
  const { type } = look;
  const files = { regular: type.regular, bold: type.bold, small: type.small, figures: type.figures } as Record<string, string | undefined>;
  const file = files[type.weightFor[part]] ?? type.regular;
  return [...new Set([file, type.regular])].map((one) => `"${dressFamily(one)}"`).concat(["system-ui", "sans-serif"]).join(", ");
}

/** The room between the letters of a kind of words, of their size. */
export const trackingOf = (look: LiveDressLook, part: LiveLetters): number => (part === "value" ? look.type.tight[0] : part === "big" ? look.type.tight[1] : look.type.tracking);

/** The mock's size for a kind of words, in points. */
export const sizeOf = (d: Pick<LiveDressDraw, "look" | "box">, part: LiveLetters): number => d.look.type.points[part][d.box.watch ? 1 : 0];

let pen: CanvasRenderingContext2D | null | undefined;
const widths = new Map<string, number>();

/** How wide words are in the style's own letters. The fonts are there before a
 * tile is drawn (`load.ts`); with no canvas (a test) it is a guess. */
export function wide(d: Pick<LiveDressDraw, "look">, words: string, size: number, part: LiveLetters = "name"): number {
  const stack = fontStack(d.look, part);
  const key = `${stack}|${words}`;
  let one = widths.get(key);
  if (one === undefined) {
    pen ??= typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
    if (pen === null) return wordsWidth(words, size / d.look.type.size) + words.length * trackingOf(d.look, part) * size;
    pen.font = `400 100px ${stack}`;
    one = pen.measureText(words).width / 100;
    if (widths.size > 4000) widths.clear();
    widths.set(key, one);
  }
  return (one + [...words].length * trackingOf(d.look, part)) * size;
}

export interface WordsFit { words: string; size: number }

/** At its spaces, but not at one that holds two words together ("7 PM"). */
export const splitWords = (text: string): string[] => text.split(/[^\S\u00a0]+/);
/** Words in `room` points: first smaller, down to `least` of their size, then
 * without the last ones, and one long word as small as it must be. Never cut
 * in the middle. */
export function fitWords(d: Pick<LiveDressDraw, "look">, words: string, room: number, size: number, part: LiveLetters = "name", least = 0.78): WordsFit {
  const whole = wide(d, words, size, part);
  if (whole <= room) return { words, size };
  if (whole * least <= room) return { words, size: Math.floor(((size * room) / whole) * 20) / 20 };
  const small = size * least;
  // "4:38 PM" is still a time without its half of the day, and no word is lost.
  const clock = /^(\d{1,2}:\d\d)\s?[AP]M$/i.exec(words)?.[1];
  if (clock !== undefined && wide(d, clock, small, part) <= room) return { words: clock, size: Math.min(size, Math.floor(((size * room) / wide(d, clock, size, part)) * 20) / 20) };
  const parts = splitWords(words);
  while (parts.length > 1) {
    parts.pop();
    const rest = `${parts.join(" ").replace(/[\s,.:;(&-]+$/, "")}\u2026`;
    if (wide(d, rest, small, part) <= room) return { words: rest, size: small };
  }
  return { words: parts[0]!, size: Math.max(5, Math.floor(((small * room) / Math.max(1, wide(d, parts[0]!, small, part))) * 20) / 20) };
}

/** A name on two lines where one is too narrow for it: the two halves that
 * leave the longer one shortest. */
export function halves(d: Pick<LiveDressDraw, "look">, text: string, size: number, part: LiveLetters = "name"): readonly [string, string] | undefined {
  const all = splitWords(text);
  if (all.length < 2) return undefined;
  const longer = (pair: readonly string[]) => Math.max(...pair.map((one) => wide(d, one, size, part)));
  return all.slice(1).map((_, i) => [all.slice(0, i + 1).join(" "), all.slice(i + 1).join(" ")] as const).sort((x, y) => longer(x) - longer(y))[0]!;
}

/** The word in a round key: two words that are too wide for it stand under each
 * other, and long ones get smaller before they are cut. */
export function keyWords(d: LiveDressDraw, word: string, room: number, size: number): { lines: readonly string[]; size: number } {
  const long = (lines: readonly string[]) => Math.max(...lines.map((one) => wide(d, one, size)));
  const lines = long([word]) * 0.8 <= room ? [word] : halves(d, word, size) ?? [word];
  const least = Math.min(size, 6.5);
  // Above and under its middle a round key is narrower.
  if (lines.length > 1) room *= 0.88;
  const fits = Math.min(size * (lines.length > 1 ? 0.86 : 1), Math.max(least, Math.floor(((size * room) / Math.max(1, long(lines))) * 20) / 20));
  return { lines: lines.map((one) => fitWords(d, one, room, fits, "name", 1).words), size: fits };
}
/** The same as lines of words. */
export function keyWord(d: LiveDressDraw, word: string, side: number): TemplateResult {
  const fit = keyWords(d, word, side * 0.84, Math.min(sizeOf(d, "name"), side * 0.4));
  return html`<span style=${`display:block;text-align:center${fit.lines.length > 1 ? ";line-height:1" : ""}`}>${fit.lines.map((one) => words(d, "name", one, side * 0.9, { size: fit.size, color: "inherit" }))}</span>`;
}

/** Words on two lines, else on one where they fit or there is only one. Says
 * how many it took. */
export function twoLines(d: LiveDressDraw, part: LiveLetters, text: string, room: number, more: { size?: number; color?: string; style?: string } = {}): { body: TemplateResult | typeof nothing; lines: 1 | 2 } {
  const size = more.size ?? sizeOf(d, part);
  const pair = wide(d, text, size, part) * 0.9 <= room ? undefined : halves(d, text, size, part);
  if (pair === undefined) return { body: words(d, part, text, room, more), lines: 1 };
  return { body: html`${words(d, part, pair[0], room, more)}${words(d, part, pair[1], room, more)}`, lines: 2 };
}

/** One line of words that fits: `<div class="w-name">`. A unit stands small
 * beside a value. */
export function words(d: LiveDressDraw, part: LiveLetters, text: string, room: number, more: { unit?: string; size?: number; least?: number; color?: string; style?: string } = {}): TemplateResult | typeof nothing {
  if (text === "") return nothing;
  const size = more.size ?? sizeOf(d, part);
  const unit = /^°[CF]$/.test(more.unit ?? "") ? "°" : (more.unit ?? "");
  const beside = unit === "" ? 0 : /^[%°]/.test(unit) ? 0.62 : 0.52;
  const share = unit === "" ? 1 : wide(d, text, size, part) / (wide(d, text, size, part) + wide(d, unit, size * beside, "name") + (beside === 0.52 ? size * 0.14 : size * 0.04));
  const fit = fitWords(d, text, room * share, size, part, more.least);
  return html`<div class=${`w-${part}`} style=${`font-size:${n(fit.size)}px;line-height:${n((fit.size / d.look.type.size) * 1.2)}px${more.color === undefined ? "" : `;color:${more.color}`}${more.style === undefined ? "" : `;${more.style}`}`}>${fit.words}${unit === "" ? nothing : html`<span class="w-unit" style=${`font-size:${n(fit.size * beside)}px;margin-left:${beside === 0.52 ? ".26em" : ".06em"}`}>${unit}</span>`}</div>`;
}

/** The CSS every dressed tile has: the style's letters on the classes of
 * `words`, its inks, and the kit's own parts in its colors for a drawing that
 * stands on the ground as it is. */
export const DRESS_STYLES = `
  .dx { color: var(--ink); }
  .dx .dress-ground, .dx .dress-frame, .dx .dress-tile { position: absolute; inset: 0; }
  .dx .dress-tile { text-shadow: var(--dx-shadow); }
  .dx .dress-ground, .dx .dress-tile { overflow: hidden; border-radius: var(--r); }
  .dx .dress-frame { overflow: hidden; border-radius: var(--r); pointer-events: none; }
  .dx .dress-ground.cast { box-shadow: 0 2px 6px #00000059; }
  .dx .dress-tile.gone { opacity: .78; }
  .dx-own > .tile { background: none !important; box-shadow: none; }
  .w-name, .w-small, .w-value, .w-big { white-space: nowrap; font-weight: 400; }
  .w-name { font-family: var(--f-name); letter-spacing: var(--t-name); }
  .w-small { font-family: var(--f-small); letter-spacing: var(--t-name); color: var(--soft); }
  .w-value { font-family: var(--f-value); letter-spacing: var(--t-value); }
  .w-big { font-family: var(--f-big); letter-spacing: var(--t-big); }
  .w-unit { font-family: var(--f-name); letter-spacing: 0; }
  :is(.dress-ground, .dress-frame, .dress-tile) .g { position: absolute; inset: 0; }
  :is(.dress-ground, .dress-frame, .dress-tile) .d { position: absolute; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt { display: flex; flex-direction: column; justify-content: space-between; position: absolute; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt.low { flex-direction: row; align-items: center; justify-content: flex-start; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .key { display: grid; place-items: center; border-radius: 99px; background: var(--plate); color: var(--ink); flex: none; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .key.on { background: var(--btn); color: var(--on-btn); text-shadow: none; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .line { position: relative; border-radius: 9px; background: var(--rest-fill); flex: none; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .line i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 9px; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .line b { position: absolute; top: 50%; border-radius: 50%; box-shadow: 0 1px 3px #0006; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .lr { display: flex; align-items: baseline; justify-content: space-between; }
  :is(.dress-ground, .dress-frame, .dress-tile) .bt .off { opacity: .75; }
`;

/** The kit's words in the style's letters, on a picture too. */
export const DRESS_PICTURE_STYLES = `
  .dx .tile { font-family: var(--f-name); }
  .dx .tile .sub { font-family: var(--f-small); font-size: calc(12.5px * var(--zoom)); line-height: calc(16px / var(--zoom)); }
  .dx.wx .tile .sub { font-size: calc(11.5px * var(--zoom)); }
  .dx .tile .nm { font-family: var(--f-name); font-weight: 400; font-size: calc(14.5px * var(--zoom)); letter-spacing: var(--t-name); }
  .dx.wx .tile .nm { font-size: calc(13px * var(--zoom)); }
  .dx .tile .val { font-family: var(--f-value); font-weight: 400; letter-spacing: var(--t-value); }
  .dx .tile .big { font-family: var(--f-big); font-weight: 400; letter-spacing: var(--t-big); }
`;

/** Only for a drawing that keeps its own layout on the ground: its words and
 * the kit's parts in the style's colors. */
export const DRESS_KIT_STYLES = `
  .dx .tile { text-shadow: var(--dx-shadow); }
  .dx .tile, .dx .tile .nm, .dx .tile .val, .dx .tile .big { color: var(--ink); }
  .dx .tile .sub { color: var(--soft); }
  .dx .tile .well, .dx .tile .btn, .dx .tile .chip { background: var(--plate); color: var(--ink); text-shadow: none; }
  .dx .tile .well.on, .dx .tile .btn.w, .dx .tile .btn.c, .dx .tile .chip.on { background: var(--btn); color: var(--on-btn); }
  .dx .tile .fill { background: var(--fill); opacity: .5; }
  .dx .tile .grip { background: var(--knob); }
  .dx .tile .rail { background: var(--rest-fill); }
  .dx .tile .rail i { background: var(--knob); }
  .dx .tile .lvt { background: var(--fill); }
  .dx .tile .lvg { background: var(--rest-fill); }
  .dx .tile .lvg i { background: var(--fill); }
  .dx .tile .ink { text-shadow: var(--dx-shadow); }
  /* The shade under words, and the words on a maker's own color. */
  .dx .tile .foot { background: linear-gradient(transparent, color-mix(in srgb, var(--face) 80%, transparent)); }
  .dx .tile .tqcd { color: #fff; text-shadow: none; }
  .dx .tile [style^="color:#fff"], .dx .tile [style*=";color:#fff"] { color: var(--ink) !important; }
  .dx .tile [style^="color:#ffffff"], .dx .tile [style*=";color:#ffffff"] { color: var(--soft) !important; }
`;

/** The variables of a style for one tile. */
export function dressVars(d: LiveDressDraw): string {
  const { look } = d;
  const tracking = (part: LiveLetters) => `${trackingOf(look, part)}em`;
  const vars: Record<string, string> = {
    r: `${d.radius}px`, zoom: String(look.type.size),
    ink: d.color("ink", d.tone), soft: d.look.colors[`ink.${d.tone}`] === undefined ? d.color("soft") : `color-mix(in srgb, ${d.color("ink", d.tone)} 88%, ${d.color("ground", d.tone)})`,
    faint: d.color("faint"), face: d.color("ground", d.tone), plate: d.color("plate"), btn: d.color("button"), "on-btn": d.color("onButton"),
    fill: d.color("fill"), knob: d.color("knob"), "rest-fill": d.color("rest"),
    "f-name": fontStack(look, "name"), "f-small": fontStack(look, "small"), "f-value": fontStack(look, "value"), "f-big": fontStack(look, "big"),
    "t-name": tracking("name"), "t-value": tracking("value"), "t-big": tracking("big"), "dx-shadow": textShadowCss(look),
  };
  return Object.entries(vars).map(([name, value]) => `--${name}:${value}`).join(";");
}

/** White of some CSS in the style's ink, as strong as it was. */
const whiteToInk = (css: string): string => css.replace(/#fff(?:fff([0-9a-f]{2})?|([0-9a-f]))?(?![0-9a-f])/gi, (_, two?: string, one?: string) => {
  const alpha = two !== undefined ? parseInt(two, 16) / 255 : one !== undefined ? parseInt(one, 16) / 15 : 1;
  return alpha === 1 ? "var(--ink)" : `color-mix(in srgb, var(--ink) ${Math.round(alpha * 100)}%, transparent)`;
});
/** A color of three or six figures that is almost black and has no hue. */
const GRAPHITE = /#(?:[0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi;
const isGraphite = (hex: string): boolean => {
  const figures = hex.length === 4 ? [...hex.slice(1)].map((one) => parseInt(one + one, 16)) : [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return Math.max(...figures) <= 0x60 && Math.max(...figures) - Math.min(...figures) <= 16;
};
const graphiteTo = (css: string, to: string): string => css.replace(GRAPHITE, (hex) => (isGraphite(hex) ? to : hex));

/** A family's own CSS for a drawing that keeps its layout on a style's ground:
 * white is the style's ink, a graphite key its plate, and a white one that says
 * on its button. Words on a color of the thing itself stay as they are. */
export const inkedCss = (css: string): string => css.replace(/([^{}]+)\{([^{}]*)\}/g, (_, of: string, text: string) => {
  const ground = /(?:^|;)background(?:-color)?:([^;]*)/.exec(text)?.[1] ?? "";
  const isWhite = /^#fff(fff)?$/i.test(ground.trim());
  // A code is read by a camera: it stays black on white.
  if (isWhite && of.includes(".qr")) return `${of}{${text}}`;
  const isKey = isWhite && /(?:^|;)color:#[0-9a-f]{3,6}/i.test(text);
  const isColored = /var\(--c\)/.test(ground) && !/transparent|#[0-9a-f]{6}/i.test(ground);
  const lines = text.split(";").map((line) => {
    const at = line.indexOf(":");
    const name = line.slice(0, at).trim();
    const value = line.slice(at + 1);
    if (name.startsWith("background")) return `${name}:${isKey ? "var(--btn)" : whiteToInk(graphiteTo(value, "var(--plate)"))}`;
    // The round key of a ring of arrows.
    if (name === "fill" && value === "#fff" && of.trim().endsWith("circle")) return "fill:var(--btn)";
    if (name === "text-shadow") return "text-shadow:var(--dx-shadow)";
    if (name !== "color") return whiteToInk(line);
    return isColored ? line : `color:${whiteToInk(graphiteTo(value, "var(--on-btn)"))}`;
  });
  return `${of}{${lines.join(";")}${isKey || isColored ? ";text-shadow:none" : ""}}`;
});

// ── a plain version of each part ─────────────────────────────────────────

export const basicGround = (d: LiveDressDraw): TemplateResult => {
  const inner = d.look.parts.rim.filter((line) => line.inset !== undefined && line.edge === undefined);
  const outer = d.look.parts.rim.filter((line) => !inner.includes(line));
  return html`<i class="g" style=${`background:${groundCss(d)};box-shadow:${rimCss(outer)};border-radius:${d.radius}px`}></i>${inner.map((line) => html`<i class="d" style=${`inset:${line.inset}px;border:${line.width}px solid ${line.color};border-radius:${Math.max(0, d.radius - line.inset!)}px`}></i>`)}`;
};

export const basicFrame = (d: LiveDressDraw): TemplateResult =>
  html`<i class="g" style=${`border:${d.box.watch ? 2.5 : 3}px solid ${d.color("line")};border-radius:${d.radius}px`}></i>`;

export const basicPage = (d: LiveDressDraw): TemplateResult => html`<i class="g" style=${`background:${d.color("page")}`}></i>`;

/** One key of a tile. */
function key(d: LiveDressDraw, button: LivePlainButton, side: number): TemplateResult {
  const on = button.isOn === true || button.isMain === true;
  const inside = button.icon !== undefined ? d.symbol(button.icon, side * 0.46) : keyWord(d, button.word ?? "", side);
  return html`<span class=${`key${on ? " on" : ""}`} style=${`width:${n(side)}px;height:${n(side)}px`}>${inside}</span>`;
}

/** How far along a line: what is on, and where the finger's knob is. */
function lineOf(d: LiveDressDraw, share: number, color: string, room: number, knob: boolean): TemplateResult {
  const high = d.box.watch ? 4 : 5;
  const at = clamp(share, 0, 1) * 100;
  return html`<div class="line" style=${`width:${n(room)}px;height:${high}px`}><i style=${`width:${n(at)}%;background:${color}`}></i>${knob ? html`<b style=${`left:${n(at)}%;width:${high * 2.4}px;height:${high * 2.4}px;margin:${n(-high * 1.2)}px;background:${d.color("knob")}`}></b>` : nothing}</div>`;
}

/** The line of a past, with its last place marked. */
export function pastPath(values: readonly (number | undefined)[], w: number, h: number): string {
  let path = "";
  let gap = true;
  values.forEach((value, i) => {
    if (value === undefined) { gap = true; return; }
    path += `${gap ? "M" : "L"}${n((i / Math.max(1, values.length - 1)) * w)} ${n((1 - clamp(value, 0, 1)) * h)}`;
    gap = false;
  });
  return path;
}

function pastOf(d: LiveDressDraw, plain: LivePlain, w: number, h: number, color: string): TemplateResult | typeof nothing {
  if (plain.kind.is !== "chart" || h < 10) return nothing;
  const { values, isBars } = plain.kind;
  if (values.length === 0) return nothing;
  const each = w / values.length;
  return html`<svg width=${n(w)} height=${n(h)} viewBox=${`0 0 ${n(w)} ${n(h)}`} style="display:block;overflow:visible">${isBars === true
    ? values.map((value, i) => (value === undefined ? nothing : svg`<rect x=${n(i * each + each * 0.14)} y=${n(h * (1 - clamp(value, 0, 1)))} width=${n(each * 0.72)} height=${n(Math.max(1, h * clamp(value, 0, 1)))} rx="1" fill=${color} />`))
    : svg`<path d=${pastPath(values, w, h)} fill="none" stroke=${color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`}</svg>`;
}

/** The middle of a tile: the kind's own drawing, as simple as it can be. */
function middleOf(plain: LivePlain, d: LiveDressDraw, room: number, high: number): TemplateResult | typeof nothing {
  const color = plainColor(plain, d);
  const { kind } = plain;
  if (plain.isGone || high < 8) return nothing;
  switch (kind.is) {
    case "level": return kind.share === undefined ? nothing : lineOf(d, kind.share, color, room, true);
    case "dial": return kind.target === undefined && kind.now === undefined ? nothing : lineOf(d, kind.target ?? kind.now ?? 0, color, room, kind.target !== undefined);
    case "clock": return kind.left === undefined ? nothing : lineOf(d, kind.left, color, room, false);
    case "player": return kind.share === undefined ? nothing : lineOf(d, kind.share, color, room, false);
    case "chart": return pastOf(d, plain, room, Math.min(high, 70), color);
    case "slide": return lineOf(d, kind.share, color, room, true);
    default: return nothing;
  }
}

export function basicTile(plain: LivePlain, d: LiveDressDraw): TemplateResult {
  const { box } = d;
  const rim = d.look.parts.rim.reduce((most, line) => Math.max(most, (line.inset ?? 0) + (line.edge === undefined ? line.width : 0)), 0);
  const pad = Math.max(box.watch ? 9 : 14, rim + (box.watch ? 4 : 6));
  const room = box.w - pad * 2;
  const tint = plain.tone === "rest" || plain.isGone ? d.color("faint") : plainColor(plain, d, false);
  const value = plain.isGone && plain.value === "" ? "?" : plain.value;
  if (box.low) {
    const mark = box.w < (box.watch ? 84 : 118) ? 0 : box.watch ? 17 : 23;
    const keys = box.w > (box.watch ? 120 : 200) ? wholeKeys(plain.buttons, plain.buttons.slice(0, box.w > (box.watch ? 170 : 300) ? 2 : 1)) : [];
    const side = Math.min(box.h - pad, box.watch ? 30 : 40);
    const rest = room - (mark === 0 ? 0 : mark + 8) - keys.length * (side + 8);
    const full = value === "" ? 0 : wide(d, value + plain.unit, sizeOf(d, "value"), "value") + 4;
    // A song's name is too long to stand beside the player's: it goes under it.
    const tight = box.w < (box.watch ? 130 : 176) || full > rest * 0.45;
    const two = box.h > (box.watch ? 38 : 44);
    const said = Math.min(rest * 0.45, full);
    const small = tight ? value + (/^[%°]/.test(plain.unit) ? plain.unit.slice(0, 1) : plain.unit === "" ? "" : ` ${plain.unit}`) : plain.line;
    return html`<div class="bt low" style=${`inset:0 ${pad}px;gap:8px`}>
      ${mark === 0 ? nothing : html`<span style=${`color:${tint}`}>${d.symbol(plain.icon, mark)}</span>`}
      <div style="flex:1;min-width:0">${words(d, "name", plain.name, tight ? rest : rest - said - 6)}${two && small !== "" ? words(d, "small", small, tight ? rest : rest - said - 6) : nothing}</div>
      ${tight ? nothing : words(d, "value", value, said, { unit: plain.unit, size: Math.min(sizeOf(d, "value"), box.h * 0.5) })}
      ${keys.map((one) => key(d, one, side))}
    </div>`;
  }
  const line = (part: LiveLetters) => (sizeOf(d, part) / d.look.type.size) * 1.2;
  if (plain.kind.is === "list") {
    const step = line("name") + (box.watch ? 4 : 7);
    const rows = plain.kind.rows.slice(0, Math.max(0, Math.floor((box.h - pad * 2 - step) / step)));
    return html`<div class="bt" style=${`inset:${pad}px;justify-content:flex-start`}>
      <div class="lr" style=${`height:${n(step)}px`}>${words(d, "name", plain.name, room * 0.62, { color: "var(--soft)" })}${words(d, "small", value === "" ? "" : `${value} ${plain.unit}`.trim(), room * 0.34)}</div>
      ${rows.map((row) => html`<div class="lr" style=${`height:${n(step)}px`}>${words(d, "name", row.name, room * (row.value === "" ? 1 : 0.6))}${words(d, "small", row.value, room * 0.37, row.tone === "rest" ? {} : { color: toneColor(d, row.tone, false) })}</div>`)}
    </div>`;
  }
  const mark = box.watch ? 18 : 24;
  const side = Math.min(box.watch ? 28 : 38, box.h * 0.34);
  const keys = wholeKeys(plain.buttons, plain.buttons.slice(0, Math.max(0, Math.min(3, Math.floor((room - mark - 6) / (side + 6))))));
  const top = keys.length > 0 ? side : mark;
  const spare = box.h - pad * 2 - top - line("value") - line("name") - 4;
  const name = spare > line("name") ? twoLines(d, "name", plain.name, room) : { body: words(d, "name", plain.name, room), lines: 1 };
  const showLine = plain.line !== "" && spare - (name.lines - 1) * line("name") > line("small") + 4;
  const under = line("value") + line("name") * name.lines + (showLine ? line("small") : 0);
  const high = box.h - pad * 2 - top - under - 10;
  return html`<div class="bt" style=${`inset:${pad}px`}>
    <div class="top" style=${`height:${n(top)}px`}><span style=${`color:${tint}`}>${d.symbol(plain.icon, mark)}</span><span style="display:flex;gap:6px">${keys.map((one) => key(d, one, side))}</span></div>
    ${middleOf(plain, d, room, high)}
    <div>${words(d, "value", value, room, { unit: plain.unit })}${name.body}${showLine ? words(d, "small", plain.line, room) : nothing}</div>
  </div>`;
}
