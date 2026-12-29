// The stills of a printer's ink: levels in tubes, and bottles on a shelf. The app
// draws the same (`LiveInkLevels`, `LiveInkBottles`).

import { html, nothing, type TemplateResult } from "lit";
import { firstFit, line } from "../fit.js";
import { type LiveBox, type LiveDraw, type LivePlain, type LiveStill, artId, clamp, dots, f, given, goneCls, isGone, isLow, isTiny, lg, lh, mix, numberOf, rg, scene, grown } from "./gear-kit.js";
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
const two = (b: LiveBox, name: string, sub: string, px: number, ink = false): TemplateResult =>
  html`${name === "" ? nothing : line(ink ? "nm ink" : "nm", name, px, b.watch ? 13 : 14.5)}${sub === "" ? nothing : line(ink ? "sub ink" : "sub", sub, px, b.watch ? 11.5 : 12.5, ink ? "color:#ffffffc4" : "")}`;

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

// ── the bottles ──────────────────────────────────────────────────────────

/** The middle of its foot is 0,0; it is 62 wide and 88 high. */
const bottle = (id: string, ink: Ink, cap: boolean, old: boolean): string => {const{main:c,light:l,dark:d,black:bl}=ink,v=ink.level,tilt=0,q=id+ink.key,y=-9-42*clamp(v,0,100)/100,dy=0,body='M-12 -66C-12 -60 -31 -61 -31 -50V-7Q-31 0 -24 0H24Q31 0 31 -7V-50C31 -61 12 -60 12 -66z',cav='M-9 -64C-9 -56 -25 -57 -25 -49V-14Q-25 -9 -20 -9H20Q25 -9 25 -14V-49C25 -57 9 -56 9 -64z';
 return `<defs>${lh(q+'i',[0,mix(c,d,.85)],[.2,mix(c,d,ink.name==="Yellow"?.3:.42)],[.55,c],[.86,mix(c,l,bl?.18:.3)],[1,mix(c,d,.45)])}${rg(q+'j',13,-13,27,[0,bl?'#747a9c':mix(l,'#ffffff',.25),bl?.6:.9],[.45,bl?'#4a4f69':l,bl?.3:.42],[1,l,0])}${lh(q+'g',[0,'#ffffff',.42],[.1,'#ffffff',.1],[.5,'#ffffff',.05],[.88,'#ffffff',.1],[1,'#ffffff',.36])}${lg(q+'b',[0,mix(c,d,.4),v>0?.9:.1],[.45,mix(c,l,bl?.3:.6),v>0?.95:.2],[1,mix(c,l,.2),v>0?.55:.1])}<clipPath id="${q}c"><path d="${cav}"/></clipPath></defs>
<path d="${body}" fill="#cfe0ea" opacity=".13"/><path d="M-30 -9H30V-7Q30 -.8 24 -.8H-24Q-30 -.8 -30 -7z" fill="url(#${q}b)" opacity="${old?.5:1}"/>
<path d="${cav}" fill="#0b0d12" opacity=".34"/><g clip-path="url(#${q}c)" opacity="${old?.55:1}">${v>0?`<path d="M-30 ${f(y+ +dy)}L30 ${f(y-dy)}V0H-30z" fill="url(#${q}i)"/><path d="M-30 ${f(y+ +dy)}L30 ${f(y-dy)}V0H-30z" fill="url(#${q}j)"/><g transform="translate(0 ${f(y)}) rotate(${f(-tilt)})"><ellipse cy="1.600" rx="25.500" ry="4.200" fill="${d}" opacity=".35"/><ellipse rx="25.500" ry="3.600" fill="${mix(c,l,bl?.35:.4)}"/><ellipse rx="25.500" ry="3.600" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8"/><ellipse cx="-9" cy="-.4" rx="10" ry="1.300" fill="#fff" opacity="${bl?.3:.5}"/></g>`:''}</g>
<path d="${body}" fill="url(#${q}g)"/><path d="${body}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><path d="${cav}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".8"/>
<path d="M-24.500 -47V-17" stroke="#fff" stroke-opacity=".78" stroke-width="4.200" stroke-linecap="round"/><path d="M-18 -49.500V-39" stroke="#fff" stroke-opacity=".5" stroke-width="1.800" stroke-linecap="round"/><path d="M27.600 -46V-13" stroke="#fff" stroke-opacity=".55" stroke-width="1.300" stroke-linecap="round"/><path d="M-29 -53Q-26 -58.500 -14 -60" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.700" stroke-linecap="round"/><path d="M-23 -2.600H15" stroke="#fff" stroke-opacity=".6" stroke-width="1.500" stroke-linecap="round"/><path d="M-25 -9.500H25" stroke="#fff" stroke-opacity=".35" stroke-width=".9"/>
<path d="M-14.500 -70H14.500Q16 -70 16 -68T14.500 -65H-14.500Q-16 -65 -16 -67.500T-14.500 -70z" fill="#e6f1f7" opacity=".5"/><path d="M-14 -69.200H9" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/>
${cap?`<path d="M-11 -70V-81H11V-70z" fill="url(#${id}k)"/><path d="M-13.500 -80H13.500V-86Q13.500 -89 10.500 -89H-10.500Q-13.500 -89 -13.500 -86z" fill="url(#${id}k)"/><path d="M-11 -88H10" stroke="#fff6d8" stroke-opacity=".9" stroke-width="1.100" stroke-linecap="round"/><path d="${[-9,-6,-3,0,3,6,9].map(x=>`M${x} -79V-71`).join('')}" stroke="#5a3b0c" stroke-opacity=".45" stroke-width=".9"/>`:`<path d="M-10.500 -66L-12.500 -85Q-12.300 -87.500 -9.500 -87.500H9.500Q12.300 -87.500 12.500 -85L10.500 -66z" fill="url(#${id}o)"/><ellipse cy="-86" rx="11.800" ry="2.400" fill="#e9c79a"/><path d="${dots(20,-10,-83,20,14,5)}" stroke="#5f3c1c" stroke-opacity=".55" stroke-width="1.300" stroke-linecap="round"/><path d="${dots(12,-10,-83,20,14,33)}" stroke="#fff0d5" stroke-opacity=".5" stroke-width="1.100" stroke-linecap="round"/>`}`};

const inkbottlesIn: LiveStill = (t) => {
  // On a high tile the shelf hangs in the middle of the wall: all but the words
  // is drawn as if the tile ended under it.
  const own = t.box, count = Math.max(1, printerOf(t).inks.length), lift = own.watch || own.h < 290 ? 0 : Math.max(0, own.h - 66 - 15 - 90 * ((own.w - 16) / count / 74)) * 0.42, b = lift > 0 ? { ...own, h: own.h - lift } : own, w = b.watch, s = printerOf(t), id = artId("ib"), low = isLow(b), tiny = isTiny(b), least = lowest(s), all = tiny && least !== undefined ? [least] : s.inks, n = Math.max(1, all.length), alert = isAlert(s), narrow = b.w < (w ? 150 : 240);
  const edge = low ? (w ? 6 : 7) : w ? 20 : 28, top = low ? (w ? 5 : 6) : w ? 28 : 38, pw = low ? (n === 1 ? (w ? 34 : 44) : Math.min(b.w * 0.44, (w ? 18 : 24) * n + 10)) : b.w - (w ? 10 : 16), px = low ? (w ? 7 : 10) : (b.w - pw) / 2;
  const dp = low ? 5 : w ? 12 : 24, by = b.h - edge - dp * 0.62, sw = pw / n, k = Math.min((by - top) / 90, sw / (low ? 64 : 74));
  let light = "", glass = "", defs = "";
  all.forEach((ink, i) => {
    const x = f(px + sw * (i + 0.5)), bl = ink.black === true, c = ink.main, l = ink.light, q = `${id}${ink.key}`, a = ink.level > 0 ? (bl ? 0.35 : 0.45 + (0.5 * ink.level) / 100) : 0;
    defs += lg(`${q}z`, [0, bl ? "#6d7290" : c, 0.95], [1, bl ? "#6d7290" : c, 0.15]) + lg(`${q}x`, [0, bl ? "#777c99" : c, 0.55], [1, bl ? "#777c99" : c, 0]) + rg(`${q}w`, 0, 0, f(26 * k), [0, bl ? "#a9aec8" : mix(l, "#ffffff", 0.3), 0.9], [0.5, bl ? "#8b90ad" : l, 0.45], [1, bl ? "#8b90ad" : c, 0]) + rg(`${q}y`, f(x + 20 * k), f(by - 34 * k), f(50 * k), [0, bl ? "#565c78" : c, 0.42], [1, bl ? "#565c78" : c, 0]);
    light += `<ellipse cx="${f(x + 5 * k)}" cy="${f(by + 1.5)}" rx="${f(35 * k)}" ry="${f(4.2 * k)}" fill="#0a0503" opacity=".62"/><g opacity="${f(a)}"><path d="M${f(x - 24 * k)} ${f(by)}L${f(x + 30 * k)} ${f(by)}L${f(x + 52 * k)} ${f(by + dp * 0.62)}H${f(x - 10 * k)}z" fill="url(#${q}z)"/><g transform="translate(${f(x + 17 * k)} ${f(by + dp * 0.27)}) scale(1 ${Math.round(((dp * 0.27) / (26 * k)) * 100) / 100})"><circle r="${f(26 * k)}" fill="url(#${q}w)"/></g><path d="M${f(x - 6 * k)} ${f(by + dp * 0.3)}Q${f(x + 14 * k)} ${f(by + dp * 0.1)} ${f(x + 36 * k)} ${f(by + dp * 0.36)}M${f(x + 6 * k)} ${f(by + dp * 0.46)}Q${f(x + 22 * k)} ${f(by + dp * 0.26)} ${f(x + 42 * k)} ${f(by + dp * 0.5)}" fill="none" stroke="${bl ? "#c9cde0" : mix(l, "#ffffff", 0.5)}" stroke-opacity=".75" stroke-width="${f(1.2 * k)}" stroke-linecap="round"/></g><path d="M${f(x - 8 * k)} ${f(by + dp * 0.62)}H${f(x + 50 * k)}L${f(x + 47 * k)} ${f(b.h)}H${f(x - 4 * k)}z" fill="url(#${q}x)" opacity="${f(a * (low ? 0.3 : 0.6))}"/><ellipse cx="${f(x + 20 * k)}" cy="${f(by - 34 * k)}" rx="${f(52 * k)}" ry="${f(46 * k)}" fill="url(#${q}y)" opacity="${f(a * 0.75)}"/>`;
    glass += `<g transform="translate(${x} ${f(by)}) scale(${Math.round(k * 100) / 100})">${bottle(id, ink, t.option("caps") === "brass", false)}</g>`;
  });
  const grain = low ? "" : `<path d="M0 ${f(b.h - edge * 0.62)}Q${f(b.w * 0.3)} ${f(b.h - edge * 0.75)} ${f(b.w * 0.55)} ${f(b.h - edge * 0.55)}T${f(b.w)} ${f(b.h - edge * 0.66)}M0 ${f(b.h - edge * 0.25)}Q${f(b.w * 0.4)} ${f(b.h - edge * 0.4)} ${f(b.w * 0.7)} ${f(b.h - edge * 0.22)}T${f(b.w)} ${f(b.h - edge * 0.3)}" fill="none" stroke="#1d1009" stroke-opacity=".35" stroke-width="1"/>`;
  const picture = scene(own, `<defs>${rg(`${id}w`, f(b.w * 0.12), -20, f(b.w * 1.05 + 60), [0, "#a98d6b"], [0.3, "#6f5a46"], [0.65, "#3f342c"], [1, "#231d1a"])}${lg(`${id}s`, [0, "#5d3a21"], [1, "#a06c41"])}${lg(`${id}e`, [0, "#8a5a34"], [0.12, "#6d4427"], [1, "#3a2213"])}${lh(`${id}k`, [0, "#7a5518"], [0.2, "#f3d58a"], [0.42, "#c79a3f"], [0.75, "#8f661f"], [1, "#c99c48"])}${lh(`${id}o`, [0, "#8a5d33"], [0.28, "#dcb27e"], [0.6, "#c0905a"], [1, "#7a4f2a"])}${defs}</defs><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}w)"/>${low ? "" : `<path d="M${f(b.w * 0.1)} 0L${f(b.w * 0.62)} ${f(by)}H${f(b.w * 0.98)}L${f(b.w * 0.34)} 0z" fill="#ffe2b0" opacity=".07"/>`}<rect y="${f(by - dp * 0.38)}" width="${f(b.w)}" height="${f(dp)}" fill="url(#${id}s)"/><rect y="${f(by - dp * 0.38)}" width="${f(b.w)}" height="1.500" fill="#1d1009" opacity=".6"/><rect y="${f(by + dp * 0.62)}" width="${f(b.w)}" height="${f(edge + 1)}" fill="url(#${id}e)"/>${grain}${light}<path d="M0 ${f(by + dp * 0.62 + 0.6)}H${f(b.w)}" stroke="#ffd9a4" stroke-opacity=".5" stroke-width="1.200"/>${glass}${lift > 0 ? `<defs>${lg(`${id}u`, [0, "#0a0604", 0.85], [0.16, "#0a0604", 0.35], [1, "#0a0604", 0.1])}</defs><rect y="${f(b.h)}" width="${f(b.w)}" height="${f(lift + 1)}" fill="#3a3029"/><rect y="${f(b.h)}" width="${f(b.w)}" height="${f(lift + 1)}" fill="url(#${id}u)"/>` : ""}`);
  const cls = goneCls(false), vars = `--c:${least === undefined ? "#8b9099" : least.black === true ? "#aeb4c2" : least.main}`, side = w ? 10 : 14;
  if (least === undefined) return { cls, vars, body: html`${picture}<div class=${low ? "pad r" : "pad"}><div class="col">${two(b, s.name, s.gone && b.w < (w ? 110 : 150) ? "No answer" : printerLine(s), b.w - side * 2, true)}</div></div>` };
  if (low) {
    const from = px + pw + (w ? 6 : 12), room = b.w - from - 10, first = (narrow || w) && alert ? least.name : firstFit(room, w ? 13 : 14.5, printerHead(s), least.name);
    return { cls, vars, body: html`${picture}<div class="pad r" style=${`padding-left:${f(from)}px${tiny ? ";padding-right:4px" : ""}`}><div class="col sp">${tiny ? html`<div class="nm ink">${least.level}%</div>` : two(b, first, narrow && !alert && s.inks.length > 1 ? `Lowest ${least.level}%` : printerLine(s), room, true)}</div></div>` };
  }
  const room = b.w - side * 2 - (narrow || w ? 0 : Math.min(120, s.name.length * 7 + 10)), head = alert ? firstFit(room, w ? 13 : 14.5, printerHead(s), `${least.name} ${shortState(s).toLowerCase()}`, `${least.name} ${least.level}%`) : printerHead(s);
  return { cls, vars, body: html`${picture}<div class="shd2"></div><div class="pad"><div class="row" style="align-items:baseline"><div class="nm ink sp">${head}</div>${narrow || w ? nothing : html`<div class="sub ink" style="color:#ffffffc4;max-width:45%">${s.name}</div>`}</div></div>${all.map((ink, i) => html`<div class=${`ge4n ${alert && ink === least ? "lo" : ""}`} style=${`left:${f(px + sw * i)}px;width:${f(sw)}px;bottom:${f(lift + (w ? 3 : 5))}px`}>${ink.level}${sw < (w ? 30 : 34) ? "" : "%"}</div>`)}` };
};

/** On an iPad it is the shelf the mock drew, larger. */
const inkbottles: LiveStill = grown(361, 185, inkbottlesIn);

export const inkStills = { inklevels, inkbottles };
export const INK_STYLES = `
.k-inklevels{background-image:linear-gradient(155deg,#4a4f58d1,#24262bd1)}.k-inklevels .ge4n{position:absolute;text-align:center;font-size:12.5px;font-weight:600;color:#ffffffb8}.wx .k-inklevels .ge4n{font-size:11.5px}.k-inklevels .ge4n.lo{color:#fff}.k-inklevels .ge4h{white-space:normal;line-height:1.12}
.root .k-inkbottles{background:#2a2420}.k-inkbottles .ge4n{position:absolute;text-align:center;font-size:14.5px;font-weight:600;color:#fff3df;text-shadow:0 1px 2px #000c}.wx .k-inkbottles .ge4n{font-size:12px}.k-inkbottles .ge4n.lo{color:#ffe37a}.k-inkbottles .shd2{position:absolute;left:0;right:0;top:0;height:60px;background:linear-gradient(#130d09b0,transparent)}`;
