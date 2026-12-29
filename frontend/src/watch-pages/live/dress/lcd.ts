// The style "lcd" for the stills: the window of a pocket calculator, with only
// such cells as a glass like that can have. The mock's drawing is in the app
// repo, docs/more-looks-mocks-2026-12/tiles/stylesb.js.

import { type TemplateResult, html, nothing, svg } from "lit";
import { clamp } from "../kit.js";
import { type Rect, type Svg, box, down, growth, isBar, isFigures, moodOf, pick, r1, say, shape, sheet, shownValue, sign, stroke, unitOf } from "./draw.js";
import type { LiveDressDraw, LiveDressStill } from "./index.js";
import { fitWords, halves, keyWords, sizeOf, wide } from "./parts.js";
import { isHalfWay, wholeKeys, type LivePlain, type LivePlainButton } from "./plain.js";

const INK = "#1a2018";
/** A capital of its size, in both fonts. */
const CAP = 0.7;

// ── the case and its window ──────────────────────────────────────────────

const edgeOf = (d: LiveDressDraw): number => pick(d, 6, 4);
const windowOf = (d: LiveDressDraw): string => { const m = edgeOf(d); return box(m, m, d.box.w - m * 2, d.box.h - m * 2, Math.max(4, d.radius - m + 0.5)); };

function caseOf(d: LiveDressDraw, isOpen: boolean, of: string): Svg {
  const { w, h } = d.box, id = d.id(`${of}-case`), stops = d.colors("case");
  return svg`<defs>${down(id, [0, stops[0]!], [0.12, stops[1] ?? stops[0]!], [1, stops[2] ?? stops[0]!])}</defs><path d=${`${box(0, 0, w, h, 0)}${isOpen ? windowOf(d) : ""}`} fill-rule="evenodd" fill=${`url(#${id})`} />${stroke(box(0.6, 0.6, w - 1.2, h - 1.2, d.radius - 0.6), "#fff", 1, 0.16)}`;
}
const lipOf = (d: LiveDressDraw): Svg => { const { w, h } = d.box, m = edgeOf(d), r = d.radius - m; return svg`${stroke(windowOf(d), "#0d0e0d", 1.5)}${stroke(`M${r1(m + r)} ${r1(h - m + 0.7)}H${r1(w - m - r)}`, "#fff", 0.8, 0.22)}`; };

/** What the glass shows: `ink` with its shade on the plate behind, `ghost` the
 * cells that are out. `over` is cut out of the ink. */
function glass(d: LiveDressDraw, tone: string, ink: Svg, ghost: Svg, over: Svg = nothing, of = "tile"): Svg {
  // The ground lies under the tile and has its own ids.
  const { w, h } = d.box, m = edgeOf(d), [a, b] = d.colors("ground", tone), clip = d.id(`${of}-clip`), lit = d.id(`${of}-lit`), top = d.id(`${of}-top`), cast = d.id(`${of}-cast`);
  return svg`${caseOf(d, false, of)}<defs>${down(lit, [0, a!], [1, b ?? a!])}${down(top, [0, "#000", 0.42], [0.5, "#000", 0.1], [1, "#000", 0])}<clipPath id=${clip}><path d=${windowOf(d)} /></clipPath><filter id=${cast} x="-5%" y="-10%" width="112%" height="125%"><feDropShadow dx=${pick(d, 1.4, 0.9)} dy=${pick(d, 2, 1.2)} stdDeviation="0" flood-color=${INK} flood-opacity=".17" /></filter></defs>
    <path d=${windowOf(d)} fill=${`url(#${lit})`} /><g clip-path=${`url(#${clip})`}><g opacity=".055" fill=${INK}>${ghost}</g><g fill=${INK} filter=${`url(#${cast})`}>${ink}</g>${over}<rect x=${m} y=${m} width=${r1(w - m * 2)} height=${pick(d, 9, 6)} fill=${`url(#${top})`} /><path d=${`M${r1(w * 0.55)} 0H${r1(w * 0.9)}L${r1(w * 0.9 - h * 0.62)} ${r1(h)}H${r1(w * 0.55 - h * 0.62)}z`} fill="#fff" opacity=".07" /></g>${lipOf(d)}`;
}

// ── what it can show ─────────────────────────────────────────────────────

interface Shown { ink: Svg; ghost: Svg; w: number; h: number }
const NONE: Shown = { ink: nothing, ghost: nothing, w: 0, h: 0 };

/** One line in letters of dots, from its top. */
function dots(d: LiveDressDraw, text: string, x: number, y: number, room: number, o: { size?: number; at?: "start" | "middle" | "end"; color?: string; least?: number } = {}): Shown {
  if (text === "" || room < 6) return NONE;
  const size = o.size ?? sizeOf(d, "name"), one = fitWords(d, text, room, size, "name", o.least ?? 0.76);
  return { ink: say(d, "name", one.words, x, y + one.size * CAP, 1e4, { at: o.at ?? "start", size: one.size, color: o.color ?? INK }).body, ghost: nothing, w: wide(d, one.words, one.size), h: one.size * CAP };
}
/** The same on two lines where one is too narrow. */
function dots2(d: LiveDressDraw, text: string, x: number, y: number, room: number, o: { size?: number; at?: "start" | "middle" | "end"; lines?: number } = {}): Shown {
  const size = o.size ?? sizeOf(d, "name"), pair = (o.lines ?? 2) < 2 || wide(d, text, size) * 0.8 <= room ? undefined : halves(d, text, size);
  if (pair === undefined) return dots(d, text, x, y, room, o);
  const step = size * 0.98, rows = pair.map((one, i) => dots(d, one, x, y + i * step, room, o));
  return { ink: svg`${rows.map((one) => one.ink)}`, ghost: nothing, w: Math.max(...rows.map((one) => one.w)), h: step + rows[1]!.h };
}

/** What a tile says, as large as its room: a number in seven bars with the
 * bars that are out behind it, words in dots. */
function said(d: LiveDressDraw, plain: LivePlain, r: Rect, o: { at?: "start" | "middle"; most?: number; mid?: boolean } = {}): Shown {
  const text = shownValue(plain) === "?" ? "--" : shownValue(plain), unit = unitOf(plain), most = Math.min(r.h, o.most ?? 1e4), at = o.at ?? "start";
  if (text === "" || r.w < 8 || r.h < 5) return NONE;
  const place = (w: number, h: number) => ({ x: at === "middle" ? r.x + (r.w - w) / 2 : r.x, y: r.y + (o.mid === false ? 0 : (r.h - h) / 2) });
  if (isFigures(text)) {
    const own = unit === "°" ? `${text}°` : text, small = unit === "" || unit === "°" ? "" : unit;
    const share = small === "%" ? 0.36 : 0.3, one = wide(d, own, 1, "big"), least = pick(d, 13, 10), gap = small === "" ? 0 : 0.12;
    // The unit has a least size: the figures give it the room.
    let size = Math.min(most / CAP, r.w / (one + (small === "" ? 0 : wide(d, small, share)) + gap));
    if (small !== "" && size * share < least) size = Math.min(most / CAP, (r.w - wide(d, small, least)) / (one + gap));
    // No room for both: the number alone.
    if (small !== "" && size * CAP < pick(d, 11, 8)) return said(d, { ...plain, unit: "" }, r, o);
    const us = Math.max(size * share, least), high = size * CAP, all = one * size + (small === "" ? 0 : wide(d, small, us) + size * gap), { x, y } = place(all, high), first = one * size;
    const style = "font-family:var(--f-big);letter-spacing:var(--t-big)";
    return {
      w: all, h: high,
      ghost: svg`<text x=${r1(x)} y=${r1(y + high)} font-size=${r1(size)} style=${style} aria-hidden="true">${own.replace(/\d/g, "8")}</text>`,
      ink: svg`<text class="w-big" x=${r1(x)} y=${r1(y + high)} font-size=${r1(size)} style=${`fill:${INK}`}>${own}</text>${small === "" ? nothing : dots(d, small, x + first + size * 0.09, small === "%" ? Math.min(y + high * 0.5, y + high - us * CAP) : y + high - us * CAP, 200, { size: us }).ink}`,
    };
  }
  const own = unit === "" ? text : `${text} ${unit}`, one = Math.min(most / CAP, r.w / wide(d, own, 1)), pair = halves(d, own, 1);
  const two = pair === undefined ? 0 : Math.min(most / (CAP + 0.95), r.w / Math.max(...pair.map((half) => wide(d, half, 1))));
  const least = pick(d, 13, 10);
  if (Math.max(one, two) < least) {
    const shown = dots2(d, own, r.x, 0, r.w, { size: least, lines: r.h >= least * 1.7 ? 2 : 1 }), { y } = place(shown.w, shown.h);
    return { ...shown, ink: svg`<g transform=${`translate(0 ${r1(y)})`}>${shown.ink}</g>` };
  }
  const isTwo = two > one * 1.12, size = Math.min(isTwo ? two : one, pick(d, 52, 30)), high = size * (isTwo ? CAP + 0.95 : CAP), lines = isTwo ? pair! : [own];
  const { x, y } = place(Math.max(...lines.map((line) => wide(d, line, size))), high);
  return { w: Math.max(...lines.map((line) => wide(d, line, size))), h: high, ghost: nothing, ink: svg`${lines.map((line, i) => dots(d, line, x, y + i * size * 0.95, 1e4, { size }).ink)}` };
}

/** Whether words fit without losing any. */
const fits = (d: LiveDressDraw, text: string, room: number, size: number): boolean => wide(d, text, size) * 0.76 <= room;

const cell = (x: number, y: number, w: number, h: number): string => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z`;
/** Rows of blocks, so many of them on. */
function blocks(r: Rect, many: number, rows: number, share: number): Shown {
  const step = r.w / many, high = r.h / rows, all = Array.from({ length: many * rows }, (_, i) => cell(r.x + (i % many) * step, r.y + Math.floor(i / many) * high, step * 0.78, high * (rows === 1 ? 1 : 0.76)));
  const on = share <= 0.001 ? 0 : Math.max(1, Math.ceil(share * many * rows - 0.01));
  return { ink: svg`<path d=${all.slice(0, on).join("") || "M0 0"} />`, ghost: svg`<path d=${all.join("")} />`, w: r.w, h: r.h };
}
/** Blocks that grow, for how much. */
function stairs(r: Rect, share: number): Shown {
  const many = clamp(Math.floor(r.w / 6), 5, r.w > 150 ? 16 : 10), step = r.w / many, all = Array.from({ length: many }, (_, i) => { const h = r.h * (0.2 + (0.8 * (i + 1)) / many); return cell(r.x + i * step, r.y + r.h - h, step * 0.76, h); });
  const on = share <= 0.001 ? 0 : Math.max(1, Math.round(share * many));
  return { ink: svg`<path d=${all.slice(0, on).join("") || "M0 0"} />`, ghost: svg`<path d=${all.join("")} />`, w: r.w, h: r.h };
}
/** The day in columns of cells. */
function cells(d: LiveDressDraw, r: Rect, values: readonly (number | undefined)[]): Shown {
  const many = Math.max(4, Math.floor(r.w / pick(d, 8.3, 5.4))), high = pick(d, 5.2, 4.2), rows = Math.max(2, Math.floor(r.h / high)), step = r.w / many;
  let ink = "", ghost = "";
  for (let i = 0; i < many; i++) {
    const v = values[Math.min(values.length - 1, Math.floor(((i + 0.5) * values.length) / many))], on = v === undefined ? 0 : clamp(Math.round(v * rows + 0.4), 1, rows);
    for (let j = 0; j < rows; j++) { const one = cell(r.x + i * step, r.y + r.h - (j + 1) * high, step * 0.8, high * 0.78); ghost += one; if (j < on) ink += one; }
  }
  return { ink: svg`<path d=${ink || "M0 0"} />`, ghost: svg`<path d=${ghost} />`, w: r.w, h: r.h };
}
const chevron = (x: number, y: number, s: number): string => `M${r1(x)} ${r1(y - s)}h${r1(s * 0.65)}l${r1(s * 0.86)} ${r1(s)}l${r1(-s * 0.86)} ${r1(s)}h${r1(-s * 0.65)}l${r1(s * 0.86)} ${r1(-s)}z`;

/** The word of a key, on two lines where one is too narrow for it. */
function keyDots(d: LiveDressDraw, word: string, x: number, y: number, room: number, h: number): Svg {
  const fit = keyWords(d, word, room * 1.1, h * 0.38);
  const step = fit.size * 0.98;
  return svg`${fit.lines.map((one, i) => dots(d, one, x, y - h * 0.13 * (fit.size / (h * 0.38)) + (i - (fit.lines.length - 1) / 2) * step, room, { at: "middle", size: fit.size, least: 0.5 }).ink)}`;
}
const keySize = (d: LiveDressDraw): readonly [number, number] => [pick(d, 40, 27) * growth(d), pick(d, 34, 23) * growth(d)];
/** A key is a line round its sign. */
function key(d: LiveDressDraw, one: LivePlainButton, x: number, y: number, w: number, h: number): Svg {
  const line = pick(d, 2, 1.4);
  return svg`<path d=${box(x + line / 2, y + line / 2, w - line, h - line, Math.min(w, h) * 0.24)} fill="none" stroke=${INK} stroke-width=${line} />${one.icon !== undefined ? sign(d, one.icon, x + w / 2, y + h / 2, Math.min(w, h) * 0.56, INK) : keyDots(d, one.word ?? "", x + w / 2, y + h / 2, w - 6, h)}`;
}
/** The keys that fit, the one that matters first, their right end at `x`. */
function keysAt(d: LiveDressDraw, plain: LivePlain, x: number, y: number, room: number, [w, h]: readonly [number, number]): Shown {
  const gap = pick(d, 7, 4), many = Math.max(0, Math.floor((room + gap) / (w + gap)));
  let list = plain.isGone ? [] : [...plain.buttons];
  while (list.length > many) { const at = list.reduce((found, one, i) => (one.isMain === true ? found : i), -1); list = list.filter((_, i) => i !== (at < 0 ? list.length - 1 : at)); }
  list = wholeKeys(plain.buttons, list);
  const all = list.length === 0 ? 0 : list.length * (w + gap) - gap;
  return { ink: svg`${list.map((one, i) => key(d, one, x - all + i * (w + gap), y, w, h))}`, ghost: nothing, w: all, h: all === 0 ? 0 : h };
}

const put = (d: LiveDressDraw, plain: LivePlain, parts: readonly Shown[], over: Svg = nothing): Svg => {
  // A song, a day and a clock leave the light out, as the mock has it.
  const mood = moodOf(plain), tone = mood === "time" || mood === "music" || mood === "number" || mood === "off" || mood === "good" ? "rest" : mood;
  return glass(d, tone, svg`${parts.map((one) => one.ink)}`, svg`${parts.map((one) => one.ghost)}`, over);
};
const shareOn = (plain: LivePlain): number => {
  const { kind } = plain;
  if (plain.isGone || (plain.tone === "rest" && kind.is !== "clock")) return 0;
  return clamp((kind.is === "level" || kind.is === "player" ? kind.share : kind.is === "clock" ? kind.left : kind.is === "dial" ? kind.now ?? kind.target : undefined) ?? (kind.is === "level" ? 1 : 0), 0, 1);
};

// ── the tiles ────────────────────────────────────────────────────────────

function draw(plain: LivePlain, d: LiveDressDraw): Svg {
  const { w, h, watch } = d.box, { kind } = plain;
  const p = (phone: number, second: number) => (watch ? second : phone);
  // A knob half way has no hint to say what the thing does: its words come first.
  if ((isBar(d, 1.25) && !(kind.is === "slide" && h >= p(80, 56) && w < p(200, 130))) || (isHalfWay(kind) && h < p(100, 60) && w > h * 1.25)) {
    if (kind.is === "slide" && !isHalfWay(kind) && w - h >= p(58, 46)) return lowSlide(plain, d);
    // Whatever cuts the name goes first: the blocks, then the sign.
    for (const less of [0, 1, 2]) { const one = low(plain, d, less); if (one.isWhole) return one.body; }
    return low(plain, d, h >= p(50, 40) ? 1 : 0).body;
  }
  if (kind.is === "list") return list(plain, d);
  if (kind.is === "chart") return chart(plain, d);
  if (kind.is === "slide") return slide(plain, d);
  const x = w < p(100, 56) ? p(12, 7.5) : p(16, 10), top = p(17, 11), room = w - x * 2, grow = growth(d), ns = sizeOf(d, "name") * Math.min(grow, 1.25), foot0 = h - p(16, 9.5);
  const isWide = w > h * 1.35 && w >= p(200, 110), parts: Shown[] = [], icon = p(17, 12) * Math.min(grow, 1.25);
  const isSong = kind.is === "player", first = isSong ? shownValue(plain) : plain.name;
  // The sign in the corner, where the name has room beside it.
  // Its keys stand where the big one would be.
  const bigSign = isWide && (plain.isGone || plain.buttons.length === 0) && (kind.is === "button" || kind.is === "words" || (kind.is === "player" && plain.isGone));
  const beside = !bigSign && room - icon - 6 >= p(66, 40);
  const name = dots2(d, first, x, top, room - (beside ? icon + p(8, 5) : bigSign ? h * 0.5 : 0), { size: ns, lines: h >= p(84, 60) ? 2 : 1 });
  parts.push(name);
  if (beside) parts.push({ ...NONE, ink: sign(d, plain.icon, w - x - icon / 2, top + ns * CAP * 0.5, icon, INK) });
  let y = top + name.h, foot = foot0;
  const line = isSong ? (plain.line === "" ? plain.name : plain.line) : plain.line, ls = ns * 0.89;
  if (isSong && line !== "" && h >= p(96, 60) && (h >= p(150, 92) || fits(d, line, room, ls))) { const one = dots(d, line, x, y + ns * 0.34, room - (beside && name.h > ns ? 0 : beside ? icon : 0), { size: ls }); parts.push(one); y += ns * 0.34 + one.h; }
  const gap = p(10, 6);

  if (kind.is === "level") {
    const high = Math.min(p(34, 19) * grow, h * 0.24);
    if (isWide) {
      const half = room * 0.46, r: Rect = { x, y: y + gap, w: half, h: foot - y - gap };
      parts.push(said(d, plain, r), stairs({ x: x + half + p(12, 7), y: y + gap, w: room - half - p(12, 7), h: foot - y - gap }, shareOn(plain)));
      return put(d, plain, parts);
    }
    if (foot - y - gap * 2 - high >= p(22, 14)) { parts.push(stairs({ x, y: foot - high, w: room, h: high }, shareOn(plain))); foot -= high + gap; }
  }
  if (kind.is === "clock" || isSong) {
    const rows = kind.is === "clock" && h >= p(120, 74) ? 2 : 1, high = rows * p(isSong ? 7 : 11, isSong ? 5 : 6.4), many = Math.round(room / p(isSong ? 8 : 11.5, isSong ? 5.4 : 7.6));
    if ((shareOn(plain) > 0 || kind.is === "clock") && foot - y - gap - high >= p(22, 13)) { parts.push(blocks({ x, y: foot - high, w: room, h: high }, many, rows, shareOn(plain))); foot -= high + gap; }
  }
  if ((kind.is === "dial" || kind.is === "words" || kind.is === "button") && line !== "" && foot - y - ls - gap * 2 >= p(24, 14)) {
    const fire = kind.is === "dial" && !plain.isGone && (plain.tone === "warm" || plain.tone === "cool") && room >= p(96, 60), fs = ls * 1.05;
    const lr = room - (fire ? fs + p(7, 4) : 0) - (bigSign ? h * 0.52 : 0), isTwo = foot - y > p(80, 48);
    const one = (isTwo && (halves(d, line, ls) ?? [line]).every((half) => fits(d, half, lr, ls))) || fits(d, line, lr, ls) ? dots2(d, line, x + (fire ? fs + p(7, 4) : 0), 0, lr, { size: ls, lines: isTwo ? 2 : 1 }) : NONE;
    parts.push({ ...one, ink: svg`<g transform=${`translate(0 ${r1(foot - one.h)})`}>${one.ink}</g>` });
    if (fire && one.h > 0) parts.push({ ...NONE, ink: sign(d, plain.tone === "warm" ? "flame.fill" : "snowflake", x + fs / 2, foot - one.h / 2, fs * 1.1, INK) });
    if (one.h > 0) foot -= one.h + gap;
  }
  // The keys: at the right of the figure, or in a row under it.
  const size = keySize(d), all = plain.isGone ? 0 : plain.buttons.length;
  let right = w - x;
  y += gap;
  if (all > 0 && foot - y >= size[1]) {
    const isBeside = isWide || (isSong && room - size[0] - 10 >= p(48, 30)), isUnder = !isBeside && foot - y - size[1] - gap >= p(40, 24);
    if (isBeside) { const keys = keysAt(d, plain, w - x, y + (foot - y - size[1]) / 2, isWide ? room * 0.46 : size[0], size); parts.push(keys); if (keys.w > 0) right -= keys.w + p(12, 7); }
    if (isUnder) { const wideOf = keysAt(d, plain, 0, 0, room, size).w; if (wideOf > 0) { parts.push(keysAt(d, plain, x + (room + wideOf) / 2, foot - size[1], room, size)); foot -= size[1] + gap; } }
  }
  if (bigSign) { const s = Math.min(h * 0.46, w * 0.28); parts.push({ ...NONE, ink: sign(d, plain.icon, w - x - s / 2, h / 2, s, INK) }); right -= s + p(12, 7); }
  const r: Rect = { x, y, w: right - x, h: foot - y };
  if (isSong) {
    const past = plain.isGone ? "" : (kind.past ?? "");
    if (past !== "" && r.h >= p(13, 9)) parts.push(said(d, { ...plain, value: past, unit: "", isGone: false }, r, { most: p(30, 18) * grow }));
    else if (plain.isGone && line !== plain.line) parts.push(dots(d, plain.line, x, r.y + r.h / 2 - ls * 0.35, r.w, { size: ls }));
    return put(d, plain, parts);
  }
  parts.push(said(d, plain, r, { at: isWide || !isFigures(shownValue(plain)) ? "start" : "middle", most: isFigures(shownValue(plain)) ? p(96, 54) * grow : p(28, 17) * grow }));
  return put(d, plain, parts);
}

/** One line in a low window. */
function low(plain: LivePlain, d: LiveDressDraw, less: number): { body: Svg; isWhole: boolean } {
  const { w, h, watch } = d.box, { kind } = plain, parts: Shown[] = [];
  const p = (phone: number, second: number) => (watch ? second : phone);
  const m = edgeOf(d), x = p(17, 11), isSong = kind.is === "player", ns = sizeOf(d, "name");
  const size: readonly [number, number] = [p(36, 25), Math.min(p(29, 21), h - m * 2 - p(10, 7))];
  const keys = w >= p(190, 112) ? keysAt(d, plain, w - x + p(4, 3), (h - size[1]) / 2, w * 0.36, size) : NONE;
  parts.push(keys);
  let right = w - x - (keys.w === 0 ? 0 : keys.w + p(6, 4)), left = x;
  const share = shareOn(plain), hasRow = less < 1 && h - m * 2 >= p(40, 34) && (kind.is === "level" || kind.is === "clock" || kind.is === "dial" || (isSong && share > 0)) && !plain.isGone;
  const rowH = p(6, 4.6), textH = h - m * 2 - (hasRow ? rowH + p(7, 5) : 0), mid = m + textH / 2 + (hasRow ? p(1.5, 1) : 0);
  if (w >= p(110, 70) && less < 2 && kind.is !== "chart") { const s = p(18, 13); parts.push({ ...NONE, ink: sign(d, plain.icon, left + s / 2, mid, s, INK) }); left += s + p(9, 6); }
  if (hasRow) parts.push(blocks({ x, y: h - m - rowH - p(6, 4), w: right - x, h: rowH }, Math.round((right - x) / p(9, 6)), 1, share));
  if (kind.is === "chart" && right - left >= p(170, 100) && kind.values.length > 0) { const span = (right - left) * 0.44; parts.push(cells(d, { x: right - span, y: m + p(7, 5), w: span, h: h - m * 2 - p(14, 10) }, kind.values)); right -= span + p(12, 8); }
  const first = isSong ? shownValue(plain) : plain.name, under = isSong ? plain.line || plain.name : plain.line, room = right - left;
  if (isSong) {
    const isTwo = under !== "" && textH >= ns * 1.9, step = ns * 0.98, y = mid - ns * CAP * 0.5 - (isTwo ? step / 2 : 0);
    parts.push(dots(d, first, left, y, room, { size: ns }));
    if (isTwo) parts.push(dots(d, under, left, y + step, room, { size: ns * 0.89 }));
    return { body: put(d, plain, parts), isWhole: fits(d, first, room, ns) };
  }
  let isWhole = false;
  const value = said(d, plain, { x: 0, y: 0, w: Math.max(room * 0.46, Math.min(room, p(46, 28))), h: Math.min(textH - p(12, 8), p(23, 15)) }), text = shownValue(plain), isWords = !isFigures(text) && text !== "?";
  const own = text === "" ? NONE : isWords ? dots(d, text, 0, 0, Math.max(room * 0.46, 30), { size: ns }) : value;
  const free = room - (own.w === 0 ? 0 : own.w + p(10, 6));
  if (free >= p(52, 34) || own.w === 0) {
    const isTwo = wide(d, plain.name, ns) * 0.8 > free && textH >= ns * 1.9 && halves(d, plain.name, ns) !== undefined;
    const one = dots2(d, plain.name, left, 0, free, { size: ns, lines: isTwo ? 2 : 1 });
    isWhole = isTwo ? halves(d, plain.name, ns)!.every((half) => fits(d, half, free, ns)) : fits(d, plain.name, free, ns);
    parts.push({ ...one, ink: svg`<g transform=${`translate(0 ${r1(mid - one.h / 2)})`}>${one.ink}</g>` });
    if (own.w > 0) parts.push(moved(own, right - own.w, mid - own.h / 2));
  } else if (textH >= ns * 1.9) {
    const step = ns * 0.98, y = mid - ns * CAP * 0.5 - step / 2;
    isWhole = fits(d, plain.name, room, ns);
    parts.push(dots(d, plain.name, left, y, room, { size: ns }), isWords ? dots(d, text, left, y + step, room, { size: ns }) : moved(said(d, plain, { x: 0, y: 0, w: room, h: ns * CAP }), left, y + step));
  } else parts.push(moved(own, left + (room - own.w) / 2, mid - own.h / 2));
  return { body: put(d, plain, parts), isWhole };
}
const moved = (one: Shown, x: number, y: number): Shown => ({ ...one, ink: svg`<g transform=${`translate(${r1(x)} ${r1(y)})`}>${one.ink}</g>`, ghost: svg`<g transform=${`translate(${r1(x)} ${r1(y)})`}>${one.ghost}</g>` });

function chart(plain: LivePlain, d: LiveDressDraw): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "chart" }>, { w, h, watch } = d.box, parts: Shown[] = [];
  const p = (phone: number, second: number) => (watch ? second : phone);
  const x = w < p(100, 56) ? p(12, 7.5) : p(16, 10), top = p(17, 11), room = w - x * 2, grow = growth(d), ns = sizeOf(d, "name") * Math.min(grow, 1.25), isNarrow = w < p(210, 118);
  let y = top, foot = h - p(14, 8.5);
  const figure = Math.min(p(33, 18) * grow, h * 0.22);
  if (isNarrow) {
    const name = dots2(d, plain.name, x, top, room, { size: ns, lines: h >= p(110, 90) ? 2 : 1 }), value = said(d, plain, { x, y: top + name.h + p(8, 5), w: room, h: figure }, { mid: false });
    parts.push(name, value);
    y = top + name.h + p(8, 5) + value.h;
    if (plain.line !== "" && foot - y >= p(90, 58)) { const one = dots(d, plain.line, x, y + p(8, 5), room, { size: ns * 0.86 }); parts.push(one); y += p(8, 5) + one.h; }
  } else {
    const value = said(d, plain, { x, y: top, w: room * 0.5, h: figure }, { mid: false }), free = room - value.w - p(14, 8);
    const name = dots(d, plain.name, w - x, top, free, { size: ns, at: "end" }), one = h >= p(110, 66) ? dots(d, plain.line, w - x, top + ns, free, { size: ns * 0.89, at: "end" }) : NONE;
    parts.push(value, name, one);
    y = top + Math.max(value.h, one.h > 0 ? ns + one.h : name.h);
  }
  const last = kind.marks.length - 1, ms = p(13, 10.5);
  if (last > 0 && !plain.isGone && wide(d, kind.marks[0]!, ms) + wide(d, kind.marks[last]!, ms) + 6 <= room && foot - y >= p(66, 42)) {
    const all = kind.marks.reduce((sum, one) => sum + wide(d, one, ms) + 8, 0) <= room;
    kind.marks.forEach((text, i) => { if (all || i === 0 || i === last) parts.push(dots(d, text, x + (room * i) / last, foot - ms * CAP, room / 2, { size: ms, at: i === 0 ? "start" : i === last ? "end" : "middle" })); });
    foot -= ms * CAP + p(6, 4);
  }
  y += p(8, 5);
  if (foot - y >= p(12, 9)) parts.push(cells(d, { x, y, w: room, h: foot - y }, plain.isGone ? [] : kind.values));
  return put(d, plain, parts);
}

/** The knob is a black cell that goes along a row of arrows. */
function track(d: LiveDressDraw, plain: LivePlain, r: Rect, arrows: Rect | undefined): { shown: Shown; over: Svg } {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>, side = r.h, x = r.x + (r.w - side) * clamp(kind.share, 0, 1), isOver = kind.share > 0.5;
  const s = Math.min(pick(d, 7, 5), side * 0.24), step = s * 1.93, many = arrows === undefined ? 0 : Math.min(9, Math.floor(arrows.w / step)), from = arrows === undefined ? 0 : arrows.x + arrows.w - many * step + s * 0.3;
  const all = Array.from({ length: many }, (_, i) => chevron(from + i * step, r.y + side / 2, s));
  return {
    shown: { ...NONE, ink: svg`<path d=${box(x, r.y, side, side, side * 0.26)} /><path d=${(plain.isGone || isOver ? "" : all.slice(-Math.max(2, Math.ceil(many * 0.75))).join("")) || "M0 0"} />`, ghost: svg`<path d=${all.join("") || "M0 0"} />` },
    over: sign(d, plain.icon, x + side / 2, r.y + side / 2, side * 0.56, d.color("ground", plain.isGone || plain.tone === "good" ? "rest" : plain.tone)),
  };
}
function lowSlide(plain: LivePlain, d: LiveDressDraw): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>, { w, h } = d.box, m = edgeOf(d) + pick(d, 5, 3), side = h - m * 2, gap = pick(d, 12, 8);
  const isOver = kind.share > 0.5, left = isOver ? m + gap : m + side + gap, right = isOver ? w - m - side - gap : w - m - gap, room = right - left, ns = sizeOf(d, "name"), value = shownValue(plain), big = ns * 1.14;
  const parts: Shown[] = [], both = wide(d, plain.name, big) + wide(d, value, big) + big * 0.65;
  let used = room;
  if (both * 0.8 <= room) {
    const size = Math.min(big, (big * room) / both), y = h / 2 - size * CAP * 0.5, one = dots(d, plain.name, left, y, room, { size });
    parts.push(one, dots(d, value, left + one.w + size * 0.62, y, room, { size }));
    used = one.w + size * 0.62 + wide(d, value, size);
  } else if (side >= ns * 1.9) {
    const step = ns * 0.98, y = h / 2 - ns * CAP * 0.5 - step / 2, one = dots(d, plain.name, left, y, room, { size: ns }), two = dots(d, value, left, y + step, room, { size: ns });
    parts.push(one, two);
    used = Math.max(one.w, two.w);
  } else { const one = dots(d, value, left, h / 2 - ns * CAP * 0.5, room, { size: ns }); parts.push(one); used = one.w; }
  const free = room - used - gap, { shown, over } = track(d, plain, { x: m, y: m, w: w - m * 2, h: side }, free >= pick(d, 26, 18) && !isOver ? { x: right - Math.min(free, w * 0.3), y: m, w: Math.min(free, w * 0.3), h: side } : undefined);
  return put(d, plain, [...parts, shown], over);
}
function slide(plain: LivePlain, d: LiveDressDraw): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "slide" }>, { w, h, watch } = d.box;
  const p = (phone: number, second: number) => (watch ? second : phone);
  const x = w < p(100, 56) ? p(12, 7.5) : p(16, 10), top = p(17, 11), room = w - x * 2, grow = growth(d), ns = sizeOf(d, "name") * Math.min(grow, 1.25), side = clamp(h * 0.29, p(28, 19), p(48, 30)), y = h - p(13, 8.5) - side, r: Rect = { x: x - p(3, 2), y, w: room + p(6, 4), h: side };
  const name = dots2(d, plain.name, x, top, room, { size: ns, lines: h >= p(120, 78) ? 2 : 1 }), from = top + name.h + p(9, 5), isOver = kind.share > 0.5;
  const parts: Shown[] = [name, said(d, plain, { x, y: from, w: room, h: y - from - p(9, 5) }, { most: p(30, 18) * grow })];
  // The hint, or arrows where it has no room. Half way the knob stands on it.
  const way = isHalfWay(kind) ? (r.w - side) * kind.share : 0, free = r.w - way - side - p(12, 7), hs = Math.min(ns, side * 0.44), hint = plain.isGone || isHalfWay(kind) ? "" : kind.hint, left = isOver ? r.x : r.x + way + side + p(12, 7), isHint = hint !== "" && hs >= p(12, 9.5) && wide(d, hint, hs) * 0.84 <= free;
  if (isHint) parts.push(dots(d, hint, isOver ? r.x + p(2, 1) : left, y + side / 2 - hs * CAP * 0.5, free, { size: hs }));
  const used = isHint ? wide(d, hint, hs) + p(12, 8) : 0, { shown, over } = track(d, plain, r, !isOver && free - used >= p(16, 10) ? { x: left + used, y, w: free - used, h: side } : undefined);
  return put(d, plain, [...parts, shown], over);
}

/** A row that asks for something is a dark bar with the light in its letters. */
function list(plain: LivePlain, d: LiveDressDraw): Svg {
  const kind = plain.kind as Extract<LivePlain["kind"], { is: "list" }>, { w, h, watch } = d.box, parts: Shown[] = [], over: Svg[] = [];
  const p = (phone: number, second: number) => (watch ? second : phone);
  const x = w < p(100, 56) ? p(12, 7.5) : p(16, 10), top = p(16, 10), room = w - x * 2, ns = sizeOf(d, "name"), rs = p(15.5, 12.5), full = shownValue(plain);
  // The count stays out where the name could not be read beside it.
  const value = full === "" || fitWords(d, plain.name, room - wide(d, full, ns) - 8, ns, "name", 0.76).size < p(9, 7.5) ? "" : full, hv = value === "" ? 0 : wide(d, value, ns) + 8;
  parts.push(dots(d, plain.name, x, top, room - hv, { size: ns }), dots(d, value, w - x, top, hv, { size: ns, at: "end" }));
  const y0 = top + ns * CAP + p(7, 4), least = p(20, 15), many = Math.min(kind.rows.length, Math.max(1, Math.floor((h - p(10, 6.5) - y0 - 3) / least))), step = Math.min((h - p(10, 6.5) - y0 - 3) / many, least * 1.45), isSlim = room < p(118, 78);
  parts.push({ ...NONE, ink: svg`<path d=${cell(x, y0, room, p(1.6, 1.1))} />` });
  const light = d.colors("ground", plain.tone === "good" ? "rest" : plain.tone)[0]!;
  kind.rows.slice(0, many).forEach((row, i) => {
    const y = y0 + p(3, 2) + i * step, isLoud = row.tone === "open" || row.tone === "bad", color = isLoud ? light : INK, icon = row.icon === undefined || room < p(62, 44) ? 0 : p(13, 10), rx = x + (icon === 0 ? 0 : icon + p(7, 4));
    const whole = row.value === "" ? 0 : wide(d, row.value, rs);
    // A value that would cut the name stays out: a dark bar says enough.
    const right = isSlim || (room < p(230, 120) && wide(d, row.name, rs) * 0.8 > w - x - rx - whole - 8) ? 0 : whole, out = isLoud ? over : undefined, ty = y + step / 2 - rs * CAP * 0.5;
    if (isLoud) parts.push({ ...NONE, ink: shape(box(x - p(5, 3), y + 0.8, room + p(10, 6), step - 1.6, p(4, 3)), INK) });
    const drawn = svg`${icon === 0 ? nothing : sign(d, row.icon!, x + icon / 2, y + step / 2, icon, color)}${dots(d, row.name, rx, ty, w - x - rx - (right === 0 ? 0 : right + 8), { size: rs, color, least: 0.8 }).ink}${right === 0 ? nothing : dots(d, row.value, w - x, ty, right + 2, { size: rs, color, at: "end" }).ink}`;
    if (out === undefined) parts.push({ ...NONE, ink: drawn }); else out.push(drawn);
  });
  return put(d, plain, parts, svg`${over}`);
}

export const lcdDress: LiveDressStill = {
  id: "lcd",
  // A picture measured its words in the app's font: the letters of dots are wider.
  styles: `.dx-lcd.dx-pic .tile .nm,.dx-lcd.dx-pic .tile .sub{letter-spacing:-.06em}`,
  ground: (d) => sheet(d, glass(d, d.tone === "good" ? "rest" : d.tone, nothing, nothing, nothing, "ground")),
  frame: (d) => sheet(d, svg`${caseOf(d, true, "frame")}${lipOf(d)}`),
  tile: (plain: LivePlain, d: LiveDressDraw): TemplateResult => sheet(d, draw(plain, d)),
  page: (d) => html`<i class="g" style=${`background:linear-gradient(#ffffff0a, transparent 30%), ${d.color("page")}`}></i>`,
};
