// The still of a printer's ink: levels in tubes. The app draws the same
// (`LiveInkLevels`).

import { html, nothing, type TemplateResult } from "lit";
import { firstFit, line } from "../fit.js";
import { type LiveBox, type LiveDraw, type LivePlain, type LiveStill, artId, f, given, goneCls, isGone, isLow, isTiny, lg, lh, mix, numberOf, scene, grown } from "./gear-kit.js";
import type { LiveEntity } from "../../live-tiles.js";

// ── what the printer says ────────────────────────────────────────────────

interface Color { name: string; main: string; light: string; dark: string; place: number; black?: boolean; three?: boolean }
export interface Ink extends Color { key: string; level: number }
export interface Printer { name: string; inks: Ink[]; toner: boolean; warn: number; gone: boolean }

const color = (words: string, name: string, main: string, light: string, dark: string, place: number, more: Partial<Color> = {}): readonly [readonly string[], Color] => [words.split(" "), { name, main, light, dark, place, ...more }];
/** The first whose words are all in the sensor's name (`LivePrinterColor`). */
const COLORS = [
  color("light cyan", "Light cyan", "#7fd3f3", "#d2f4ff", "#3a86a8", 5), color("photo cyan", "Photo cyan", "#7fd3f3", "#d2f4ff", "#3a86a8", 5), color("light magenta", "Light magenta", "#f58ac4", "#ffd6ec", "#a84c80", 6), color("photo magenta", "Photo magenta", "#f58ac4", "#ffd6ec", "#a84c80", 6),
  color("photo black", "Photo black", "#24242b", "#7d8297", "#0a0a0d", 7, { black: true }), color("matte black", "Matte black", "#24242b", "#7d8297", "#0a0a0d", 8, { black: true }), color("light gray", "Light gray", "#b4b9c4", "#e9ecf2", "#6e7380", 10), color("light grey", "Light gray", "#b4b9c4", "#e9ecf2", "#6e7380", 10),
  color("gray", "Gray", "#82889a", "#c6cbd8", "#474b58", 9), color("grey", "Gray", "#82889a", "#c6cbd8", "#474b58", 9), ...["tri", "tricolor", "tricolour"].map((one) => color(one, "Color", "#ec008c", "#ff8fcf", "#8a0052", 4, { three: true })),
  color("cyan", "Cyan", "#00aeef", "#8be4ff", "#00608f", 0), color("magenta", "Magenta", "#ec008c", "#ff8fcf", "#8a0052", 1), color("yellow", "Yellow", "#ffe100", "#fff7a0", "#b98f00", 2), color("black", "Black", "#17171b", "#6f7488", "#050507", 3, { black: true }), color("bk", "Black", "#17171b", "#6f7488", "#050507", 3, { black: true }),
  color("red", "Red", "#e5342b", "#ff9d90", "#8a130e", 11), color("blue", "Blue", "#2a5bd7", "#9dbbff", "#122f80", 12), color("green", "Green", "#2fa84f", "#9ee8b0", "#12602a", 13), color("orange", "Orange", "#f5871f", "#ffcb94", "#9a4b08", 14),
  ...["color", "colour"].map((one) => color(one, "Color", "#ec008c", "#ff8fcf", "#8a0052", 4, { three: true })),
];
const wordsOf = (text: string): string[] => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((one) => one !== "");
export function inkColor(name: string): Color | undefined {
  const there = new Set(wordsOf(name));
  return COLORS.find(([words]) => words.every((one) => there.has(one)))?.[1];
}
const NO_INK = /^(drum|waste|maintenance|fuser|belt|kit|capture|pages|developer|filament|printhead)$/;
const friendly = (one: LiveEntity): string => String(one.attributes?.friendly_name ?? one.entity_id.split(".")[1]);
/** The printer's own name stands in front of each of its sensors, and "Photo" of
 * a "Photo Printer" is no color: only what comes after it counts. */
function ownWords(all: readonly string[][], device: readonly string[]): string[][] {
  const first = all[0] ?? [];
  let same = 0;
  if (all.length > 1) while (same < first.length && all.every((one) => one.length > same && one[same] === first[same])) same++;
  else if (device.length > 0 && device.every((word, i) => first[i] === word)) same = device.length;
  return all.map((one) => (one.length > same ? one.slice(same) : one));
}
/** "Laser unit" is no ink, and a "Laser printer Black toner" is. */
const isInk = (words: readonly string[]): boolean => !words.some((word) => NO_INK.test(word)) && (!words.includes("laser") || words.some((word) => /^(ink|toner|cartridge)$/.test(word)) || inkColor(words.join(" ")) !== undefined);
const SAMPLE = (levels: Record<string, number>): Ink[] => Object.entries(levels).map(([name, level]) => ({ ...inkColor(name)!, key: name, level }));

/** A printer that sleeps does not answer, and its last levels are in the history,
 * which a still does not read. */
export function printerOf(t: LiveDraw): Printer {
  const warn = Number(t.option("warn") ?? 25);
  if (t.sample) return { name: given(t) || "Printer", inks: SAMPLE({ cyan: 62, magenta: 41, yellow: 8, black: 73 }), toner: false, warn, gone: false };
  const own = t.entity, every = [...(own === undefined ? [] : [own]), ...t.role("inks").filter((one) => one.entity_id !== own?.entity_id)];
  const device = own === undefined ? undefined : t.deviceOf(own), plain = wordsOf(device ?? "");
  const ids = ownWords(every.map((one) => wordsOf(one.entity_id.split(".")[1]!)), plain), names = ownWords(every.map((one) => wordsOf(friendly(one))), plain);
  const known = new Map(every.map((one, i) => [one, [...ids[i]!, ...names[i]!]])), all = every.filter((one) => isInk(known.get(one)!));
  const inks = all.flatMap((one, i): Ink[] => {
    const level = isGone(one) ? undefined : numberOf(one);
    if (level === undefined || level < 0) return [];
    const found = inkColor(known.get(one)!.join(" ")) ?? { name: friendly(one), main: "#82889a", light: "#c6cbd8", dark: "#474b58", place: 20 };
    return [{ ...found, key: `i${i}`, level: Math.round(Math.min(100, level)) }];
  }).sort((a, b) => a.place - b.place).slice(0, 6);
  const before: string[] = [];
  for (const word of own === undefined ? [] : friendly(own).split(" ")) { if (/^(ink|toner|cartridge|level|remaining)$/i.test(word) || inkColor(word) !== undefined) break; before.push(word); }
  const toner = all.some((one) => wordsOf(`${one.entity_id} ${friendly(one)}`).includes("toner") || String(one.attributes?.marker_type ?? "").toLowerCase().includes("toner"));
  const label = given(t);
  // A tile made for a sensor has the sensor's name, which is of one ink.
  return { name: (own !== undefined && label === friendly(own) ? "" : label) || device || before.join(" ") || "Printer", inks, toner, warn, gone: isGone(own) && inks.length === 0 };
}
const lowest = (s: Printer): Ink | undefined => s.inks.reduce<Ink | undefined>((a, one) => (a === undefined || one.level < a.level ? one : a), undefined);
const isAlert = (s: Printer): boolean => (lowest(s)?.level ?? 101) <= s.warn;
const stateOf = (s: Printer): string => { const level = lowest(s)?.level ?? 101; return level > s.warn ? "" : level <= 0 ? "is empty" : level <= 10 ? "is almost empty" : "is low"; };
const shortState = (s: Printer): string => ({ "is empty": "Empty", "is low": "Low" })[stateOf(s)] ?? "Almost empty";
export const printerHead = (s: Printer): string => (lowest(s) === undefined ? "No levels yet" : isAlert(s) ? `${lowest(s)!.name} ${stateOf(s)}` : s.toner ? "Enough toner" : "Enough ink");
export function printerLine(s: Printer): string {
  const low = lowest(s);
  if (low === undefined) return s.gone ? "Not answering" : "No levels yet";
  if (isAlert(s)) return low.level > 0 ? `${low.level}% left` : "Buy a new one";
  return s.inks.length === 1 ? `${low.level}% left` : `${low.name} is lowest, ${low.level}%`;
}
const two = (b: LiveBox, name: string, sub: string, px: number): TemplateResult =>
  html`${name === "" ? nothing : line("nm", name, px, b.watch ? 13 : 14.5)}${sub === "" ? nothing : line("sub", sub, px, b.watch ? 11.5 : 12.5)}`;

export const inkPlain = (t: LiveDraw): LivePlain => {
  const s = printerOf(t), low = lowest(s);
  return {
    kind: s.inks.length > 1 ? { is: "list", rows: s.inks.map((one) => ({ id: one.key, icon: "drop.fill", name: one.name, value: `${one.level}%`, tone: one.level <= s.warn ? ("bad" as const) : ("rest" as const) })) } : { is: "level", share: low === undefined ? undefined : low.level / 100 },
    icon: t.icon, name: s.name, value: low === undefined ? "?" : String(low.level), unit: low === undefined ? "" : "%", line: isAlert(s) ? printerHead(s) : printerLine(s), tone: isAlert(s) ? "bad" : low === undefined ? "rest" : "on", buttons: [], isGone: low === undefined,
  };
};

// ── the tubes ────────────────────────────────────────────────────────────

const tube = (id: string, x: number, y: number, w: number, h: number, ink: Ink, old: boolean): string => {const{main:c,light:l,dark:d,black:bl}=ink,v=ink.level,r=w/2,ih=h-4,fh=Math.max(v>0?w-4:0,ih*v/100),y1=y+2+ih-fh,q=id+ink.key;
 return `<defs>${lh(q+'t',[0,'#0b0c0f'],[.5,'#1d2025'],[1,'#33373e'])}${lh(q+'f',[0,mix(c,l,bl?.32:.18)],[.32,mix(c,l,bl?.22:.45)],[.55,c],[1,d])}</defs><rect x="${f(x)}" y="${f(y)}" width="${w}" height="${f(h)}" rx="${r}" fill="${bl?'#50555f':`url(#${q}t)`}"/><rect x="${f(x+.5)}" y="${f(y+.5)}" width="${w-1}" height="${f(h-1)}" rx="${r-.5}" fill="none" stroke="#fff" stroke-opacity="${bl?.34:.2}"/><g opacity="${old?.42:1}">${v>0?`<rect x="${f(x+2)}" y="${f(y1)}" width="${w-4}" height="${f(fh)}" rx="${r-2}" fill="url(#${q}f)"/><ellipse cx="${f(x+w/2)}" cy="${f(y1+(w-4)*.2+.6)}" rx="${f((w-4)*.34)}" ry="${f((w-4)*.13)}" fill="#fff" opacity="${bl?.35:.5}"/>`:''}</g><rect x="${f(x+w*.24)}" y="${f(y+r)}" width="${f(Math.max(1.200,w*.1))}" height="${f(h-w)}" rx="1" fill="#fff" opacity=".28"/>`};
/** Cyan, magenta and yellow, one over the other, in place of one color. */
const three = (id: string, ink: Ink): string => (ink.three === true ? lg(`${id}${ink.key}f3`, [0, "#ffe100"], [0.3, "#ffe100"], [0.36, "#ec008c"], [0.64, "#ec008c"], [0.7, "#00aeef"], [1, "#00aeef"]) : "");
const inklevelsIn: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = printerOf(t), id = artId("il"), n = s.inks.length, low = lowest(s), alert = isAlert(s), line1 = printerHead(s), side = w ? 10 : 14, cls = goneCls(n === 0), vars = `--c:${low === undefined ? "#8b9099" : low.black === true || !alert ? "#aeb4c2" : low.main}`;
  const list = !t.sample && t.role("list").length > 0;
  const set = (x: number, y: number, W: number, h: number, tw: number) => s.inks.map((one, i) => { const one3 = tube(id, f(x + (W / n) * (i + 0.5) - tw / 2), y, tw, h, one, false); return one.three === true ? `<defs>${three(id, one)}</defs>${one3.replace(`fill="url(#${id}${one.key}f)"`, `fill="url(#${id}${one.key}f3)"`)}` : one3; }).join("");
  const numbers = (x: number, y: number, W: number) => s.inks.map((one, i) => html`<div class=${`ge4n ${alert && one === low ? "lo" : ""}`} style=${`left:${f(x + (W / n) * i - 6)}px;width:${f(W / n + 12)}px;top:${f(y)}px`}>${one.level}${n === 1 || W / n > 30 ? "%" : ""}</div>`);
  if (low === undefined) return { cls, vars, body: isLow(b) ? html`<div class="pad r"><div class="col sp">${two(b, s.name, s.gone && b.w < (w ? 110 : 150) ? "No answer" : printerLine(s), b.w - side * 2)}</div></div>` : html`<div class="pad"><div style="opacity:.55">${t.symbol("printer.fill", w ? 18 : 24)}</div><div class="end">${two(b, s.name, s.gone && b.w < (w ? 110 : 150) ? "No answer" : printerLine(s), b.w - side * 2)}</div></div>` };
  if (isLow(b)) {
    const tiny = isTiny(b), narrow = b.w < (w ? 150 : 240), short = narrow || w, W = n === 1 ? (w ? 18 : 24) : w ? 44 : tiny ? 50 : 60, from = W + (w ? 17 : tiny ? 20 : 25), room = b.w - from - (narrow ? 8 : 62);
    const first = tiny ? `${low.level}%` : short && alert ? low.name : firstFit(room, w ? 13 : 14.5, line1, low.name);
    const second = tiny ? "" : short && alert ? (low.level <= 0 ? "Empty" : narrow ? `${low.level}% left` : shortState(s)) : alert ? s.name : narrow && n > 1 ? `Lowest ${low.level}%` : printerLine(s);
    return { cls, vars, body: html`${scene(b, set(w ? 9 : 13, w ? 8 : 9, W, b.h - (w ? 16 : 18), w ? 8 : 10))}<div class="pad r" style=${`padding-left:${from}px${tiny ? ";padding-right:4px" : ""}`}><div class="col sp">${two(b, first, second, room)}</div>${narrow ? nothing : html`<div class=${w ? "nm" : "val"}>${low.level}%</div>`}</div>` };
  }
  if (b.w > (w ? 150 : 260)) {
    const W = n === 1 ? (w ? 40 : 70) : w ? 100 : b.w < 300 ? 96 : 164, x = b.w - W - (w ? 6 : 10), y = w ? 11 : 16, h = b.h - (w ? 36 : 46), room = b.w - W - (w ? 20 : 34);
    const foot = list && alert && !w ? html`<div class="row"><div class="btn ge4b" style="padding:0 14px;margin-left:-2px">Put on the list</div></div>` : two(b, w ? "" : s.name, w && !alert && n > 1 ? `Lowest ${low.level}%` : printerLine(s), room);
    return { cls, vars, body: html`${scene(b, set(x, y, W, h, w ? 13 : 20))}${numbers(x, y + h + (w ? 2 : 5), W)}<div class="pad"><div style=${`width:${f(room)}px;flex:1;display:flex;flex-direction:column`}><div class="val ge4h" style=${w ? "font-size:16.5px" : ""}>${line1}</div><div class="end">${foot}</div></div></div>` };
  }
  const tight = b.w < (w ? 90 : 150), W = n === 1 ? (w ? 44 : 70) : Math.min(b.w - (w ? 8 : 14), w ? 110 : 176), more = b.h > (w ? 90 : 115), x = (b.w - W) / 2, y = w ? 9 : 14, h = b.h - (w ? 31 : 44) - (w ? 17 : 25) - (more ? (w ? 14 : 20) : 0), room = b.w - (w ? 18 : 28);
  const words = alert ? (w || tight ? two(b, low.name, low.level <= 0 ? "Empty" : tight ? `${low.level}% left` : shortState(s), room) : html`<div class="nm">${stateOf(s) === "is almost empty" ? `${low.name} is almost` : line1}</div>${stateOf(s) === "is almost empty" ? html`<div class="nm">empty</div>` : html`<div class="sub">${printerLine(s)}</div>`}`)
    : two(b, line1, (w || tight) && n > 1 ? `Lowest ${low.level}%` : printerLine(s), room);
  return { cls, vars, body: html`${scene(b, set(x, y, W, h, w ? (n === 1 ? 13 : 11) : n === 1 ? 26 : 16))}${more ? numbers(x, y + h + (w ? 2 : 5), W) : nothing}<div class="pad" style=${w ? "padding:8px 9px 7px" : "padding:14px 14px 12px"}><div class="end">${words}</div></div>` };
};

/** On an iPad it is the tile the mock drew, larger. */
const inklevels: LiveStill = grown(361, 153, inklevelsIn);

export const inkStills = { inklevels };
export const INK_STYLES = `
.k-inklevels{background-image:linear-gradient(155deg,#4a4f58d1,#24262bd1)}.k-inklevels .ge4n{position:absolute;text-align:center;font-size:12.5px;font-weight:600;color:#ffffffb8}.wx .k-inklevels .ge4n{font-size:11.5px}.k-inklevels .ge4n.lo{color:#fff}.k-inklevels .ge4h{white-space:normal;line-height:1.12}`;
