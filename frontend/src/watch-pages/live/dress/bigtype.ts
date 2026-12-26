// The style "bigtype" for the stills: posters in two colors, with letters as big
// as the tile. What is on turns the two colors round. The mock's drawing is in
// the app repo, docs/more-looks-mocks-2026-12/tiles/stylesb.js.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp, rgbCss } from "../kit.js";
import { type Mood, type Rect, type Svg, box, cover, curveOf, disc, growth, isBar, isFigures, mix, moodOf, pick, placesIn, r1, say, shape, shareOf, sheet, shownValue, sign, thin, unitOf, sayKey } from "./draw.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { fitWords, halves, sizeOf, toneColor, wide } from "./parts.js";
import { isHalfWay, wholeKeys, type LivePlain, type LivePlainButton } from "./plain.js";

/** A capital of its size. */
const CAP = 0.86;

/** A poster's two colors: what is printed, and the paper. */
interface Inks { paper: string; ink: string }
const MORE: Partial<Record<Mood, Inks>> = { off: { paper: "#35332f", ink: "#a9a295" } };

/** Black or white, whichever is read on it. */
function onColor(color: string): string {
  const at = [1, 3, 5].map((i) => { const c = parseInt(color.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * at[0]! + 0.7152 * at[1]! + 0.0722 * at[2]! > 0.2 ? "#17130c" : "#fff6e4";
}
function inksOf(plain: LivePlain, d: LiveDressDraw): Inks {
  const mood = moodOf(plain);
  if (MORE[mood] !== undefined) return MORE[mood]!;
  if (plain.light !== undefined && mood === "on") {
    const [r, g, b] = plain.light, most = Math.max(r, g, b, 1), least = Math.min(r, g, b);
    // White light is the yellow of the mock; a color is printed as it is.
    if (most - least > 200 || b >= r || g > r) { const own = mix(rgbCss([r, g, b].map((c) => ((c - least * 0.5) / (most - least * 0.5)) * 255)), "#ffffff", 0.12); const dark = onColor(own) === "#17130c"; return dark ? { paper: "#17130c", ink: own } : { paper: "#f3ead9", ink: own }; }
  }
  return { paper: d.color("ground", mood), ink: d.color("ink", mood) };
}

type Print = (ink: string, paper: string) => Svg;
/** The same words twice, in turned colors on each side of an edge. The upper
 * print is what a reader and the harness know; the words under it are alike. */
function twice(d: LiveDressDraw, inks: Inks, edge: string, print: Print): Svg {
  const { w, h } = d.box, all = `M0 0H${r1(w + 1)}V${r1(h + 1)}H0z`;
  return svg`${shape(all, inks.paper)}${print(inks.ink, inks.paper)}<clipPath id=${d.id("i")}><path d=${edge || "M0 0"} /></clipPath><g clip-path=${`url(#${d.id("i")})`} class="turn">${shape(all, inks.ink)}${print(inks.paper, inks.ink)}</g>`;
}

interface Fit { body: Svg; w: number; h: number; isCut?: boolean }
/** Words as wide or as high as their room, pulled up to `pull` times taller. */
function fit(d: LiveDressDraw, whole: string, r: Rect, color: string, o: { pull?: number; at?: "start" | "middle" | "end"; foot?: boolean; mid?: boolean; unit?: string } = {}): Fit {
  const unit = o.unit ?? "";
  const pull = o.pull ?? 1.15;
  // Words too long to be read in this room lose their last ones.
  const least = pick(d, 11, 8);
  const text = isFigures(whole) || wide(d, whole, least, "big") <= r.w ? whole : fitWords(d, whole, r.w, least, "big", 1).words;
  if (text === "" || r.w < 4 || r.h < 4) return { body: nothing, w: 0, h: 0 };
  const beside = unit === "" ? 0 : /^[%°]/.test(unit) ? 0.6 : 0.42;
  const long = wide(d, text, 100, "big") + (unit === "" ? 0 : wide(d, unit, 100 * beside, "big") + (beside === 0.42 ? 12 : 5));
  let kx = Math.min(r.w / long, r.h / (CAP * 100));
  const ky = Math.min(r.h / (CAP * 100), kx * pull);
  kx = Math.min(r.w / long, Math.max(kx, ky / pull));
  const wideNow = long * kx, high = ky * CAP * 100;
  const x = o.at === "end" ? r.x + r.w - wideNow : o.at === "middle" ? r.x + (r.w - wideNow) / 2 : r.x;
  const y = o.foot === true ? r.y + r.h : o.mid === true ? r.y + (r.h + high) / 2 : r.y + high;
  return {
    w: wideNow, h: high, isCut: text !== whole,
    body: svg`<text class="print" transform=${`translate(${r1(x)} ${r1(y)}) scale(${kx.toFixed(3)} ${ky.toFixed(3)})`} font-size="100" style=${`fill:${color}`}>${text}${unit === "" ? nothing : svg`<tspan font-size=${100 * beside} dx=${beside === 0.42 ? 12 : 5} dy=${/^[%°]/.test(unit) ? -(1 - beside) * CAP * 100 : 0}>${unit}</tspan>`}</text>`,
  };
}
/** Words that may take two lines, in a room: whichever is larger. */
function block(d: LiveDressDraw, text: string, r: Rect, color: string, o: { pull?: number; foot?: boolean; at?: "start" | "middle"; unit?: string; three?: boolean } = {}): Fit {
  const one = fit(d, text, r, color, o);
  const pair = isFigures(text) || (o.unit ?? "") !== "" ? undefined : halves(d, text, 100, "big");
  if (pair === undefined) return one;
  const gap = pick(d, 6, 3), high = (r.h - gap) / 2;
  // Both lines as high as the longer one lets them be.
  const k = Math.min(high, ...pair.map((half) => (r.w / wide(d, half, 100, "big")) * CAP * 100 * (o.pull ?? 1.15)));
  if (k * 1.15 <= one.h && one.isCut !== true) return one;
  const top = o.foot === true ? r.y + r.h - k * 2 - gap : r.y;
  const lines = pair.map((half, i) => fit(d, half, { x: r.x, y: top + i * (k + gap), w: r.w, h: k }, color, o));
  if (one.isCut === true && (k < pick(d, 10, 7) || lines.some((line) => line.isCut === true))) return one;
  return { body: svg`${lines.map((line) => line.body)}`, w: Math.max(...lines.map((line) => line.w)), h: k * 2 + gap };
}

const small = (d: LiveDressDraw, text: string, x: number, y: number, room: number, color: string, at: "start" | "middle" | "end" = "start", size = sizeOf(d, "name")): Svg =>
  say(d, "name", text, x, y, room, { at, size, color, least: 0.72 }).body;
const small2 = (d: LiveDressDraw, text: string, room: number, size: number) => fitWords(d, text, room, size, "name", 0.72);

/** A key printed as a disc, its sign in the paper's color. */
function key(d: LiveDressDraw, one: LivePlainButton, x: number, y: number, r: number, ink: string, paper: string): Svg {
  return svg`${shape(disc(x, y, r), ink)}${one.icon !== undefined ? sign(d, one.icon, x, y, r * 0.92, paper) : sayKey(d, one.word ?? "", x, y, r * 1.7, r * 0.8, paper)}`;
}

function poster(plain: LivePlain, d: LiveDressDraw): Svg {
  const { w, h, watch } = d.box;
  const p = (phone: number, second: number) => (watch ? second : phone);
  const { kind } = plain;
  const inks = inksOf(plain, d), m = p(12, 8), room = w - m * 2, grow = growth(d);
  const ns = sizeOf(d, "name") * grow, value = shownValue(plain), unit = unitOf(plain);
  const everything = `M0 0H${r1(w + 1)}V${r1(h + 1)}H0z`;
  const share = plain.isGone || plain.tone === "rest" ? 0 : (shareOf(plain) ?? (kind.is === "level" || kind.is === "clock" ? 1 : 0));
  const main = [...plain.buttons].sort((a, b) => Number(b.isMain === true) - Number(a.isMain === true)), first = (most: number) => wholeKeys(main, main.slice(0, most));

  if (kind.is === "slide") return slide(plain, d, inks);
  if (isBar(d, 1.25)) return bar(plain, d, inks, share);
  if (kind.is === "list") return bill(plain, d);
  if (kind.is === "chart") return chart(plain, d, inks);

  // The unit goes back to its value where the name needs the line.
  const isTight = w < p(100, 66);
  /** The name over it all, on two lines where one is too narrow. */
  const nameAt = (text: string, right: number) => {
    const lines = wide(d, text, ns) * 0.72 <= room - right || h < p(110, 62) ? [text] : (halves(d, text, ns) ?? [text]);
    return { h: lines.length * ns * 1.02, print: (ink: string) => svg`${lines.map((line, i) => small(d, line, m, m + ns * (CAP + i * 1.02), room - right, ink, "start", ns))}` };
  };

  /** An edge that would cut small words goes to the nearer side of them. */
  const clear = (y: number, foot: number) => (y <= m - 2 || y >= foot + 2 || share <= 0 || share >= 1 ? y : y < m + (foot - m) * 0.4 ? m - 3 : foot + 2);

  if (kind.is === "player") {
    const at = isFinite(share) && kind.share !== undefined ? w * share : 0;
    const R = Math.min(p(22, 14) * grow, h * 0.17, w * 0.2), keyY = h - m - R;
    const sub = plain.line === "" ? plain.name : plain.line, ss = sizeOf(d, "small") * grow;
    const keys = first(w >= p(240, 130) ? 2 : 1), keyRoom = keys.length === 0 ? 0 : keys.length * R * 2.35;
    const subRoom = room - keyRoom - 4, hasSub = subRoom >= p(50, 30) && small2(d, sub, subRoom, ss).words === sub;
    const top: Rect = { x: m, y: m, w: room, h: h - m * 2 - (keys.length > 0 || hasSub ? Math.max(R * 2, ss) + p(9, 5) : 0) };
    // The cover is a print of its own at the right of a wide poster.
    const side = kind.picture !== undefined && w > h * 1.5 ? h - m * 2 : 0;
    const said = { ...top, w: top.w - (side === 0 ? 0 : side + m) };
    return svg`${twice(d, inks, at > 0 ? `M0 0H${r1(at)}V${r1(h + 1)}H0z` : "", (ink, paper) => svg`${block(d, value, said, ink, { pull: 1.2 }).body}${hasSub ? small(d, sub, m, h - m - 1, subRoom, ink, "start", ss) : nothing}${keys.map((one, i) => key(d, one, w - m - R - (keys.length - 1 - i) * R * 2.35 - (side === 0 ? 0 : side + m), keyY, R, ink, paper))}`)}${side === 0 ? nothing : cover(d, plain, { x: w - m - side, y: m, w: side, h: side }, 4)}`;
  }

  if (kind.is === "clock" && isFigures(value)) {
    const parts = value.split(":"), isStacked = w < h * 1.25 && parts.length === 2;
    const y = h * (1 - share);
    const edge = share > 0 ? `M0 ${r1(y)}H${r1(w + 1)}V${r1(h + 1)}H0z` : "";
    const keyR = Math.min(p(20, 13) * grow, h * 0.13);
    if (isStacked) {
      // Minutes over seconds, the name along the side.
      const side = ns * 0.98 + p(6, 3), gap = p(7, 4);
      const hasKeys = plain.buttons.length > 0 && h > w * 1.42 && h >= p(175, 105), foot = hasKeys ? keyR * 2 + p(9, 5) : 0;
      const high = (h - m * 2 - gap - foot) / 2, wideRoom = room - side;
      const name = small2(d, plain.name, h - m * 2 - foot, ns);
      return twice(d, inks, edge, (ink, paper) => svg`${fit(d, parts[0]!.padStart(2, "0"), { x: m, y: m, w: wideRoom, h: high }, ink, { pull: 1.3 }).body}${fit(d, parts[1]!, { x: m, y: m + high + gap, w: wideRoom, h: high }, ink, { pull: 1.3 }).body}<text class="w-name" transform=${`translate(${r1(w - m)} ${r1(h - m - foot)}) rotate(-90)`} font-size=${r1(name.size)} style=${`fill:${ink}`}>${name.words}</text>${hasKeys ? first(Math.max(1, Math.floor(room / (keyR * 2.35)))).map((one, i) => key(d, one, m + keyR + i * keyR * 2.35, h - m - keyR, keyR, ink, paper)) : nothing}`);
    }
    const keys = main.slice(0, 2), keyRoom = keys.length * keyR * 2.35;
    const top = nameAt(plain.name, h >= p(110, 62) ? keyRoom : 0), line = clear(y, m + (h >= p(110, 62) && keys.length > 0 ? keyR * 2 : top.h));
    return twice(d, inks, share > 0 ? `M0 ${r1(line)}H${r1(w + 1)}V${r1(h + 1)}H0z` : "", (ink, paper) => svg`${top.print(ink)}${h >= p(110, 62) ? keys.map((one, i) => key(d, one, w - m - keyR - i * keyR * 2.35, m + keyR, keyR, ink, paper)) : nothing}${fit(d, value, { x: m, y: m + Math.max(top.h, h >= p(110, 62) && keys.length > 0 ? keyR * 2 : 0) + p(7, 4), w: room, h: h - m * 2 - Math.max(top.h, h >= p(110, 62) && keys.length > 0 ? keyR * 2 : 0) - p(7, 4) }, ink, { pull: 1.3, foot: true }).body}`);
  }

  if (kind.is === "level") {
    // The unit stands over the value, at the end of the name's line.
    const top = nameAt(plain.name, unit === "" || isTight ? 0 : wide(d, unit, ns) + 8), y = clear(h * (1 - share), m + top.h);
    const line = plain.line !== "" && h >= p(150, 90) ? ns * 0.92 : 0;
    // "Open" and "Opening" hang under their line, so they keep off the words there.
    const free = h - m * 2 - top.h - p(5, 3) - (line === 0 ? 0 : line + p(6, 3)), high = line > 0 && /[gjpqy]/.test(value) ? free * 0.88 : free;
    return twice(d, inks, share > 0 ? `M0 ${r1(y)}H${r1(w + 1)}V${r1(h + 1)}H0z` : "", (ink) => svg`${top.print(ink)}${unit === "" || isTight ? nothing : small(d, unit, w - m, m + ns * CAP, room, ink, "end", ns)}${block(d, value, { x: m - 1, y: m + top.h + p(5, 3), w: room + 2, h: high }, ink, { pull: 1.45, foot: true, ...(isTight ? { unit } : {}) }).body}${line === 0 ? nothing : small(d, plain.line, m, h - m, room, ink, "start", line)}`);
  }

  if (kind.is === "button") {
    // Lit is the whole poster turned round.
    const isOn = plain.tone !== "rest" && !plain.isGone;
    const [ink, paper] = isOn ? [inks.paper, inks.ink] : [inks.ink, inks.paper];
    const isWide = w > h * 1.5, iconSize = isWide ? h - m * 2 : Math.min(room, h * 0.42, h - m * 2 - p(42, 26) - (plain.line !== "" && h >= p(110, 62) ? ns : 0));
    const top = isWide ? undefined : { h: 0 };
    const textX = isWide ? m + iconSize + m : m, textW = w - textX - m;
    const hasLine = plain.line !== "" && h >= p(110, 62), line = hasLine ? ns * 0.92 + p(6, 3) : 0;
    const from = isWide ? m : m + iconSize + p(9, 5) + (top?.h ?? 0);
    const hasIcon = isWide || (iconSize >= p(22, 14) && h - from - line - m >= p(26, 16));
    const y = hasIcon ? from : m;
    // The value is a small word at the top corner: the name is the poster.
    const said = value === "" ? 0 : wide(d, value, ns) + 4;
    const stands = value !== "" && hasIcon && !isWide && room - iconSize >= said;
    const vs = isWide && value !== "" ? ns * 1.02 + p(7, 4) : 0;
    return svg`${shape(everything, paper)}${hasIcon ? sign(d, plain.icon, m + iconSize / 2, (isWide ? h / 2 : m + iconSize / 2), iconSize, ink) : nothing}${stands ? small(d, value, w - m, m + ns * CAP, room, ink, "end", ns) : vs > 0 ? small(d, value, textX, m + ns * CAP, textW, ink, "start", ns) : nothing}${block(d, plain.name, { x: textX, y: y + vs, w: textW, h: h - y - vs - line - m }, ink, { pull: 1.3, foot: true }).body}${hasLine ? small(d, plain.line, textX, h - m, textW, ink, "start", ns * 0.92) : nothing}`;
  }

  // A temperature, or words alone: what it says is the poster, what it does the
  // band at its foot.
  const isGone = plain.isGone, said = plain.line !== "" && h >= p(100, 58) ? plain.line : "";
  const band = said === "" ? 0 : clamp(h * 0.29, p(34, 21), p(66, 38));
  const top = nameAt(plain.name, 0), y = m + top.h + p(6, 3);
  const edge = band === 0 ? "" : `M0 ${r1(h - band)}H${r1(w + 1)}V${r1(h + 1)}H0z`;
  const keyR = Math.min(p(22, 14) * grow, (h - band) * 0.26), keys = kind.is === "dial" && w > h * 1.4 && h >= p(120, 66) ? plain.buttons.slice(0, 2) : [];
  const keyRoom = keys.length * keyR * 2.35;
  return twice(d, isGone ? MORE.off! : inks, edge, (ink, paper) => svg`${top.print(ink)}${block(d, value, { x: m - 1, y, w: room + 2 - keyRoom, h: h - y - band - (band === 0 ? m : p(9, 5)) }, ink, { pull: 1.3, unit, ...(band === 0 ? { foot: true } : {}) }).body}${band === 0 ? nothing : centered(d, said, { x: m, y: h - band + band * 0.17, w: room, h: band * 0.6 }, ink, p(34, 20))}${keys.map((one, i) => key(d, one, w - m - keyR - (keys.length - 1 - i) * keyR * 2.35, (h - band) / 2 + p(6, 3), keyR, ink, paper))}`);
}

/** One line: the name and what it says as high as the strip. */
function bar(plain: LivePlain, d: LiveDressDraw, inks: Inks, share: number): Svg {
  const { w, h, watch } = d.box;
  const p = (phone: number, second: number) => (watch ? second : phone);
  const m = p(12, 7), ns = sizeOf(d, "name"), value = shownValue(plain), unit = unitOf(plain), { kind } = plain;
  const isSong = kind.is === "player", isOn = plain.tone !== "rest" && !plain.isGone;
  const R = Math.min(h / 2 - p(9, 6), p(27, 17)), most = w >= p(300, 170) ? 2 : w >= p(200, 120) ? 1 : 0;
  const keys = wholeKeys(plain.buttons, [...plain.buttons].sort((a, b) => Number(b.isMain === true) - Number(a.isMain === true)).slice(0, most)), keyRoom = keys.length === 0 ? 0 : keys.length * R * 2.3 + p(6, 4);
  const room = w - m * 2 - keyRoom;
  if (kind.is === "chart" && w >= p(150, 90) && kind.values.length > 0) return chart(plain, d, inks);
  const isFull = kind.is === "button" && isOn;
  const edge = isFull ? `M0 0H${r1(w + 1)}V${r1(h + 1)}H0z` : share > 0 && kind.is !== "dial" ? `M0 0H${r1(w * share)}V${r1(h + 1)}H0z` : "";
  const v = p(12, 7), line: Rect = { x: m, y: v, w: room, h: h - v * 2 };
  if (isSong || w < p(150, 90)) {
    // Two lines: what it says, and whose it is.
    const sub = isSong ? (plain.line === "" ? plain.name : plain.line) : kind.is === "button" ? value : plain.name, first = kind.is === "button" ? plain.name : value;
    const ss = Math.min(ns, h * 0.27), high = h - v * 1.3 - ss - p(4, 2), two = high >= p(16, 12) && sub !== "";
    return twice(d, inks, edge, (ink, paper) => svg`${two ? svg`${fit(d, first, { x: m, y: v * 0.65, w: room, h: high }, ink, { pull: 1.25, ...(kind.is === "button" ? {} : { unit }) }).body}${small(d, sub, m, h - v * 0.65, room, ink, "start", ss)}` : fit(d, first, { ...line, y: p(9, 5), h: h - p(18, 10) }, ink, { pull: 1.4, at: "middle", ...(kind.is === "button" ? {} : { unit }) }).body}${keys.map((one, i) => key(d, one, w - m - R - (keys.length - 1 - i) * R * 2.3, h / 2, R, ink, paper))}`);
  }
  const high = line.h, long = (text: string) => (wide(d, text, 100, "big") / 100) * (high / CAP);
  const want = long(value) + (unit === "" ? 0 : long(unit) * 0.6 + 3), valueRoom = value === "" ? 0 : Math.min(room * 0.4, want + 2);
  const hasSign = w >= p(260, 150) && keys.length === 0, icon = hasSign ? Math.min(high * 1.05, p(46, 28)) : 0;
  const x = m + (hasSign ? icon + p(10, 6) : 0), nameRoom = w - m - keyRoom - valueRoom - x - p(14, 8);
  return twice(d, inks, edge, (ink, paper) => svg`${hasSign ? sign(d, plain.icon, m + icon / 2, h / 2, icon, ink) : nothing}${block(d, plain.name, { ...line, x, w: nameRoom }, ink, { pull: 1.1 }).h >= high * 0.98 ? block(d, plain.name, { ...line, x, w: nameRoom }, ink, { pull: 1.1 }).body : centered(d, plain.name, { ...line, x, w: nameRoom }, ink)}${valueRoom === 0 ? nothing : fit(d, value, { x: w - m - keyRoom - valueRoom, y: v, w: valueRoom, h: high }, ink, { pull: 1.1, at: "end", mid: true, unit }).body}${keys.map((one, i) => key(d, one, w - m - R - (keys.length - 1 - i) * R * 2.3, h / 2, R, ink, paper))}`);
}
/** On the middle of its strip. */
function centered(d: LiveDressDraw, text: string, r: Rect, ink: string, most = r.h): Svg {
  const line = fit(d, text, { ...r, h: Math.min(r.h, most) }, ink, { pull: 1.1 });
  const two = block(d, text, r, ink, { pull: 1.1 });
  const one = line.h >= pick(d, 13, 10) || two.h <= line.h ? line : two;
  return svg`<g transform=${`translate(0 ${r1((r.h - one.h) / 2)})`}>${one.body}</g>`;
}

function chart(plain: LivePlain, d: LiveDressDraw, inks: Inks): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>;
  const { w, h, watch } = d.box;
  const p = (phone: number, second: number) => (watch ? second : phone);
  const low = isBar(d, 1.25), m = p(12, 8), grow = growth(d), ns = sizeOf(d, "name") * (low ? 1 : grow), value = shownValue(plain), unit = unitOf(plain);
  const word = kind.values.length === 0 ? "" : plain.line, hasName = !low || h >= p(44, 34);
  const x0 = low ? w * 0.5 : p(4, 2), y0 = h - p(6, 4), isTall = h >= p(110, 74);
  // The value's room: half of the poster, or all of a narrow one.
  const isNarrow = !low && w < p(200, 110);
  const top = isNarrow ? ns * 1.05 + p(4, 2) : 0;
  const box2: Rect = low ? { x: m, y: p(9, 5), w: w * 0.4, h: h - p(18, 10) - (hasName ? ns : 0) } : { x: m, y: m + top, w: isNarrow ? w - m * 2 : w * 0.48, h: Math.min(p(62, 30) * grow, h * (isNarrow ? 0.27 : 0.42)) };
  const said = fit(d, value, box2, inks.ink, { pull: 1.15, unit });
  // The word of it stands under the name where the chart keeps enough room.
  const wordFoot = m + ns * (CAP + 1.05) + p(9, 5) + (kind.isBars === true ? 0 : p(8, 5)), hasWord = word !== "" && !low && !isNarrow && h - wordFoot >= p(30, 18);
  const y1 = low ? p(12, 7) : Math.max(isTall || isNarrow ? box2.y + said.h + p(10, 6) : h * 0.4, hasWord ? wordFoot : 0);
  const bead = p(8, 5) * (low ? 0.9 : 1), r: Rect = { x: x0, y: y1, w: w - x0 - p(18, 12), h: y0 - y1 - (kind.isBars === true ? 0 : p(12, 7)) };
  let edge = "", end: readonly [number, number] | undefined;
  if (kind.values.length > 0) {
    if (kind.isBars === true) {
      const values = thin(kind.values, Math.floor(r.w / p(11, 8))), step = (w - x0) / values.length;
      edge = values.map((v, i) => (v === undefined || v < 0.01 ? "" : `M${r1(x0 + (i + 0.08) * step)} ${r1(h)}V${r1(h - (h - y1) * v)}h${r1(step * 0.84)}V${r1(h)}z`)).join("");
    } else {
      const places = placesIn(thin(kind.values, 24), r), known = places.filter((one) => one !== undefined), first = known[0];
      end = known.at(-1);
      if (first !== undefined && end !== undefined) edge = `M${low ? r1(x0) : 0} ${r1(first[1])}L${curveOf(known).slice(1)}H${r1(w + 4)}V${r1(h)}H${low ? r1(x0) : 0}z`;
    }
  }
  const right = w - m * 2 - said.w - p(14, 8);
  const print: Print = (ink) => low
    ? svg`${fit(d, value, box2, ink, { pull: 1.15, unit }).body}${hasName ? small(d, plain.name, m, h - p(9, 5), w * 0.42, ink, "start", ns * 0.94) : nothing}`
    : isNarrow
      ? svg`${small(d, plain.name, m, m + ns * CAP, w - m * 2, ink, "start", ns)}${fit(d, value, box2, ink, { pull: 1.15, unit }).body}`
      : svg`${fit(d, value, box2, ink, { pull: 1.15, unit }).body}${small(d, plain.name, w - m, m + ns * CAP, right, ink, "end", ns)}`;
  // It goes to the foot where the ground is one color there.
  const deepest = end === undefined ? 0 : h - Math.max(...(placesIn(thin(kind.values, 24), r).filter((one) => one !== undefined).slice(-9).map((one) => one[1])));
  const deep = !low && word !== "" && kind.isBars !== true && deepest >= ns + m + bead && w >= p(100, 60);
  const beside = !deep && hasWord;
  return svg`${twice(d, inks, edge, print)}${deep ? small(d, word, w - m, h - m, w * 0.42, inks.paper, "end", ns) : beside ? small(d, word, w - m, m + ns * (CAP + 1.05), right, inks.ink, "end", ns * 0.94) : nothing}${end === undefined ? nothing : svg`<circle cx=${r1(end[0])} cy=${r1(end[1])} r=${bead} fill="#ff4a1c" stroke=${inks.ink} stroke-width=${p(3, 2)} />`}`;
}

/** A sign that is pushed over to the other end: its other print is under it. */
function slide(plain: LivePlain, d: LiveDressDraw, inks: Inks): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>;
  const { w, h, watch } = d.box;
  const p = (phone: number, second: number) => (watch ? second : phone);
  const low = isBar(d, 1.25), m = p(12, 8), isOver = kind.share > 0.5, value = shownValue(plain), grow = growth(d);
  if (low && (w - h < p(56, 44) || isHalfWay(kind))) return bar({ ...plain, kind: { is: "words" } }, d, inks, 0);
  const soft = mix(inks.ink, inks.paper, plain.tone === "good" ? 0.24 : 0.12);
  const rail = low ? h : clamp(h * 0.34, p(38, 22), p(70, 42)), y = h - rail, z = rail * 0.15;
  const R: Rect = { x: 0, y, w, h: rail }, x = (w - rail) * kind.share;
  const nob = `M${r1(x)} ${r1(y)}h${r1(rail - z)}l${r1(z)} ${r1(rail / 2)}l${r1(-z)} ${r1(rail / 2)}h${r1(z - rail)}z`;
  const nobOver = box(x, y, rail + (isOver ? 2 : 0), rail, 0);
  // The groove is the poster in a deeper print, so the knob has a place to go.
  const groove = low ? nothing : shape(`M0 ${r1(y)}H${r1(w + 1)}V${r1(h + 1)}H0z`, mix(inks.paper, isOver ? "#ffffff" : "#000000", isOver ? 0.22 : 0.26));
  const knob = svg`${shape(isOver ? nobOver : nob, inks.ink)}${sign(d, plain.icon, x + rail / 2 - (isOver ? 0 : z * 0.4), y + rail / 2, rail * 0.44, inks.paper)}`;
  const free = low ? w - rail - m * 2 : w - rail - m, hint = low || plain.isGone || isHalfWay(kind) ? "" : kind.hint;
  const zone: Rect = low ? { x: isOver ? m : rail + m, y: p(12, 7), w: free, h: h - p(24, 14) } : { x: m, y: m, w: w - m * 2, h: y - m * 2 };
  const chevrons = (from: number, count: number, s: number) => Array.from({ length: count }, (_, i) => svg`<path d=${`M${r1(from + i * s * 1.55)} ${r1(y + rail / 2 - s)}l${r1(s)} ${r1(s)}l${r1(-s)} ${r1(s)}`} fill="none" stroke=${low ? soft : inks.ink} stroke-width=${r1(s * 0.5)} opacity=${low ? 1 : 0.85} />`);
  if (low) {
    const both = `${plain.name} ${value}`, k = (Math.min(zone.w, free) / wide(d, both, 100, "big")) * CAP * 100;
    const one = k >= zone.h * 0.62;
    const high = Math.min(zone.h, k), left = zone.w - (high / CAP / 100) * wide(d, both, 100, "big");
    const words = one
      ? (() => { const Y = (h - high) / 2, a = (high / CAP / 100) * wide(d, `${plain.name} `, 100, "big"); return svg`${fit(d, plain.name, { x: zone.x, y: Y, w: 1e4, h: high }, inks.ink, { pull: 1 }).body}${fit(d, value, { x: zone.x + a, y: Y, w: 1e4, h: high }, soft, { pull: 1 }).body}`; })()
      : (() => { const ns = Math.min(sizeOf(d, "name"), h * 0.3), high2 = h - ns - p(20, 12); return svg`${fit(d, value, { x: zone.x, y: p(9, 5), w: free, h: high2 }, inks.ink, { pull: 1.15 }).body}${small(d, plain.name, zone.x, h - p(9, 5), free, soft, "start", ns)}`; })();
    const s = p(9, 6), count = !isOver && !plain.isGone && one ? Math.min(2, Math.floor((left - p(10, 6)) / (s * 1.55))) : 0;
    return svg`${shape(`M0 0H${r1(w + 1)}V${r1(h + 1)}H0z`, inks.paper)}${words}${chevrons(w - m - count * s * 1.55 + s * 0.4, count, s)}${knob}`;
  }
  const ns = sizeOf(d, "name") * grow, hintRoom = w - rail - m * 2;
  const top = ns * 1.02 + p(6, 3);
  const s = rail * 0.17, hs = Math.min(ns, rail * 0.34);
  const fitsHint = hint !== "" && wide(d, hint, hs) * 0.8 <= hintRoom && !isOver;
  return svg`${shape(`M0 0H${r1(w + 1)}V${r1(h + 1)}H0z`, inks.paper)}${groove}${small(d, plain.name, m, m + ns * CAP, w - m * 2, inks.ink, "start", ns)}${block(d, value, { ...zone, y: m + top, h: zone.h + m - top - p(4, 2) }, inks.ink, { pull: 1.35, foot: true }).body}${fitsHint ? small(d, hint, R.x + rail + m, y + rail / 2 + hs * CAP * 0.5, hintRoom, inks.ink, "start", hs) : isOver || plain.isGone ? nothing : chevrons(w - m - 2 * s * 1.55, Math.min(2, Math.floor((w - x - rail - m) / (s * 1.6))), s)}${knob}`;
}

/** A bill of stripes, one for each. */
function bill(plain: LivePlain, d: LiveDressDraw): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "list" }>;
  const { w, h, watch } = d.box;
  const p = (phone: number, second: number) => (watch ? second : phone);
  const m = p(12, 8), paper = d.color("ground", "rest"), ink = d.color("ink", "rest");
  const full = [plain.value, plain.unit].filter(Boolean).join(" ");
  const least = p(24, 17), many = Math.min(kind.rows.length, Math.max(1, Math.floor((h - least * 1.15) / least)));
  const step = Math.min((h - least * 1.15) / many, least * 1.6), head = h - step * many;
  const hs = Math.min(head * 0.62, p(24, 16)), ns = step * 0.56, isSlim = w < p(140, 88);
  // The count stays out where the name could not be read beside it.
  const value = full === "" || fitWords(d, plain.name, w - m * 2 - wide(d, full, hs) - 8, hs, "name").size < p(9, 7) ? "" : full;
  const said = value === "" ? 0 : Math.min(w * 0.3, wide(d, value, hs));
  const stripes: Record<string, Inks> = { rest: { paper: mix(paper, ink, 0.1), ink }, on: { paper: "#ffcf1a", ink: "#17130c" } };
  return svg`${shape(`M0 0H${r1(w + 1)}V${r1(h + 1)}H0z`, paper)}${say(d, "name", plain.name, m, head / 2 + hs * 0.42, w - m * 2 - said - 8, { size: hs, color: ink }).body}${value === "" ? nothing : say(d, "name", value, w - m, head / 2 + hs * 0.42, said + 1, { at: "end", size: hs, color: plain.tone === "rest" ? ink : toneColor(d, plain.tone, false) }).body}${kind.rows.slice(0, many).map((row, i) => {
    const own = stripes[row.tone] ?? { paper: d.color("ground", row.tone), ink: d.color("ink", row.tone) };
    const y = head + i * step, right = isSlim || row.value === "" ? 0 : Math.min(w * 0.4, wide(d, row.value, ns));
    const icon = row.icon !== undefined && w >= p(76, 56) && (isSlim || w >= p(200, 110)) ? step * 0.56 : 0;
    return svg`<rect y=${r1(y)} width=${r1(w)} height=${r1(step + 0.5)} fill=${own.paper} />${icon === 0 ? nothing : sign(d, row.icon!, m + icon / 2, y + step / 2, icon, own.ink)}${small(d, row.name, m + (icon === 0 ? 0 : icon + p(8, 5)), y + step / 2 + ns * 0.43, w - m * 2 - right - (icon === 0 ? 0 : icon + p(8, 5)) - (right === 0 ? 0 : 8), own.ink, "start", ns)}${right === 0 ? nothing : small(d, row.value, w - m, y + step / 2 + ns * 0.43, right + 1, own.ink, "end", ns)}`;
  })}`;
}

export const bigtypeDress: LiveDressStill = {
  id: "bigtype",
  // The big letters are pulled to their room, so their line box is no measure.
  styles: `
    .dx-bigtype .print { font-family: var(--f-big); letter-spacing: var(--t-big); white-space: nowrap; font-weight: 400; }
  `,
  ground: (d) => html`<i class="g" style=${`background:${d.color("ground")}`}></i>`,
  frame: (d) => {
    const { w, h } = d.box, i = pick(d, 6, 4);
    return sheet(d, svg`<path d=${`M0 0H${r1(w + 1)}V${r1(h + 1)}H0z${box(i, i, w - i * 2, h - i * 2, Math.max(2, d.radius - i))}`} fill-rule="evenodd" fill=${d.color("ground", "rest")} />`);
  },
  tile: (plain: LivePlain, d: LiveDressDraw): TemplateResult => sheet(d, poster(plain, d)),
  page: (d) => html`<i class="g" style=${`background:${d.color("page")}`}></i>`,
};
