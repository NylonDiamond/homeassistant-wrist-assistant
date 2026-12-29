// The stills of the dinners of the week and of the chalkboard. The mock's
// drawings are "mealweek" and "chalkmenu" in tiles/family.js of
// docs/new-subjects-mocks-2026-12 in the app repo.

import { type TemplateResult, html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { type LiveBox, type LiveDraw, type LiveStill, artId, clamp, grown } from "../kit.js";
import { art } from "../words.js";
import { HAND, HAND_SHARE, type Food, askHand, dinnerDay, dinnersOf, esc, f1, f2, handLine, handWidth, isNarrow, missingWords, noise } from "./family-book.js";
import { CHALK_ACCENTS, CHALK_DISHES, CHALK_LETTERS, DISH_ART } from "./family-dinner-art.js";
import { nameIn, said, subIn } from "./time-kit.js";

// ── a plate, full or empty ───────────────────────────────────────────────

function plate(side: number, food: Food | undefined, style: string): TemplateResult {
  const id = artId("plate");
  return art(`<svg class="pl" style="${style}" viewBox="0 0 120 120" width="${f1(side)}" height="${f1(side)}"><defs><radialGradient id="${id}a" cx=".36" cy=".26" r=".95"><stop stop-color="#fffefb"/><stop offset=".55" stop-color="#efe8dd"/><stop offset="1" stop-color="#bfb2a1"/></radialGradient><linearGradient id="${id}b" x1=".2" y1=".1" x2=".8" y2="1"><stop stop-color="#cfc3b3"/><stop offset=".5" stop-color="#f3ede3"/><stop offset="1" stop-color="#fffdf8"/></linearGradient><radialGradient id="${id}c" cx=".45" cy=".4" r=".7"><stop stop-color="#fbf7f0"/><stop offset="1" stop-color="#e6ddd0"/></radialGradient><radialGradient id="${id}d"><stop offset=".7" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="63" cy="68" rx="57" ry="54" fill="url(#${id}d)"/><circle cx="60" cy="58" r="52" fill="url(#${id}a)"/><circle cx="60" cy="58" r="50.5" fill="none" stroke="#c98a4e" stroke-opacity=".75"/><circle cx="60" cy="58" r="36" fill="url(#${id}b)"/><circle cx="60" cy="58" r="33.5" fill="url(#${id}c)"/>${food === undefined ? "" : DISH_ART[food]}</svg>`);
}

const mealweekIn: LiveStill = (t) => {
  const b = t.box, w = b.watch, now = dinnersOf(t), tonight = now.week[0]!, narrow = isNarrow(b), two = !narrow && !w, isKnown = now.missing === undefined;
  const picks = narrow && !w && !b.low && isKnown && tonight.text === "" && b.h > 170;
  const [why, more] = now.missing === undefined ? ["", ""] : missingWords(now.missing);
  const headline = isKnown ? (tonight.text !== "" ? tonight.text : picks ? "What is for dinner?" : "Nothing yet") : why, line = isKnown ? (tonight.text !== "" ? tonight.note : picks ? "" : "Tap to write it down") : more;
  const faint = tonight.text === "" ? " e" : "";
  if (b.low) {
    const px = b.w - (w ? 59 : 96);
    return { body: html`<div class="lo">${html`<div class="lb">Tonight</div>`}${said(`nm${faint}`, headline, px, w ? 15 : 18)}</div>${plate(w ? 50 : 76, tonight.food, `right:${w ? -4 : 0}px;top:50%;margin-top:${w ? -25 : -37}px`)}` };
  }
  // A high tile gives the days and the plate what is left over.
  const high = two ? clamp((b.h - 130) / 4, 46, 84) : w ? 34 : 27, rows = !isKnown ? 0 : two ? clamp(Math.floor((b.h - 100) / 46), 0, 3) : clamp(Math.floor((b.h - (w ? 94 : 86)) / high), 0, 6), below = rows * high, H = b.h - below - (w ? 8 : 12);
  // Too low for a big name with a line under it.
  const flat = !w && b.h < 100;
  const side = narrow ? (w ? 0 : 84) : w ? 78 : Math.min(H * 1.26, clamp(150 + (b.h - 250) * 0.6, 150, b.w * 0.56)), size = narrow ? (w ? 17 : 20) : w ? 20 : flat ? 22 : headline.length > 28 ? 20 : headline.length > 17 ? 25 : 30, edge = side * (narrow ? 0.62 : 0.86);
  const px = b.w - (w ? 11 : 16) - Math.max(edge, w ? 9 : 14), lines = !narrow || flat ? 2 : 3;
  // A word that is longer than the line makes them all smaller.
  const longest = Math.max(1, ...headline.split(/\s+/).map((word) => word.length)), fit = Math.min(size, px / (longest * 0.6));
  // Where the whole hint has no room, the big words stand alone.
  const hintRoom = narrow ? (w ? 140 : 150) : w ? 106 : 0;
  const hasLine = line !== "" && (isKnown ? !narrow && !(w && tonight.text.length > 11) && !(flat && headline.length > 22) : b.h >= hintRoom);
  const head = html`<div class="tn" style=${`height:${f1(H)}px;padding-right:${f1(edge)}px`}><div class="lb">Tonight</div><div class=${`ml${faint}`} style=${`font-size:${f1(Math.max(size * 0.62, fit))}px;-webkit-line-clamp:${lines}`}>${headline}</div>${hasLine ? html`<div class="sub" style=${`-webkit-line-clamp:${isKnown ? 2 : 4}`}>${line}</div>` : nothing}</div>`;
  const top = side > 0 ? plate(side, tonight.food, `right:${narrow ? -20 : w ? -14 : -12}px;top:${narrow ? -16 : w ? -6 : -10}px`) : nothing;
  if (picks) {
    const often = now.often.slice(0, clamp(Math.floor((b.h - 100) / 47), 1, 3));
    return { body: html`${top}${head}<div class="qk">${(often.length > 0 ? often : ["Write one"]).map((one) => html`<div class="chip">${said("", one, b.w - 56, 13)}</div>`)}</div>` };
  }
  // Read down, so the second column starts after the first one's last.
  const shown = now.week.slice(1, 1 + (two ? rows * 2 : rows)), columns = two ? [shown.slice(0, rows), shown.slice(rows)] : [shown], cell = two ? (b.w - 12) / 2 - 20 : b.w - (w ? 22 : 32) - (w ? 33 : 36);
  return { body: html`${top}${head}${rows > 0 ? html`<i class="ln" style=${`bottom:${below + (w ? 6 : 11)}px`}></i><div class="dd">${columns.map((column) => html`<div>${column.map((day) => html`<div class=${`dy${two ? " tw" : ""}${day.text === "" ? " e" : ""}`} style=${`height:${high}px`}>${subIn(b, dinnerDay(day, two), two ? cell : w ? 27 : 29, two ? "" : `flex:none;width:${w ? 27 : 29}px`)}<div class="row" style="gap:5px">${two ? nameIn(b, day.text === "" ? "Nothing yet" : day.text, cell - (day.isFromCalendar ? 17 : 0)) : said("nm", day.text === "" ? "Nothing yet" : day.text, cell, w ? 13 : 13.5)}${day.isFromCalendar && two ? html`<span class="cal">${t.symbol("calendar", 12)}</span>` : nothing}</div></div>`)}</div>`)}</div>` : nothing}` };
};

/** On an iPad it is the tile the mock drew, larger. */
export const mealweek: LiveStill = grown(361, 230, mealweekIn);

export function dinnerPlain(t: LiveDraw): LivePlain {
  const now = dinnersOf(t), base = { icon: "fork.knife", name: "Tonight", unit: "", buttons: [] };
  if (now.missing !== undefined) {
    const [words, more] = missingWords(now.missing);
    return { ...base, kind: { is: "words" }, value: words === "" ? "?" : words, line: more, tone: "rest", isGone: true };
  }
  const tonight = now.week[0]!, b = t.box;
  return { ...base, value: tonight.text === "" ? "Nothing yet" : tonight.text, line: tonight.text === "" ? "Tap to write it down" : tonight.note, tone: tonight.text === "" ? "rest" : "warm", isGone: false,
    kind: b.low || b.h < (b.watch ? 120 : 170) ? { is: "words" } : { is: "list", rows: now.week.slice(1).map((day) => ({ id: `day:${day.place}`, name: day.text === "" ? "Nothing yet" : day.text, value: dinnerDay(day, false), tone: "rest" })) } };
}

// ── chalk ────────────────────────────────────────────────────────────────

const WHITE = "#f6f3ea", YELLOW = "#ffd978";
const CLOSE: ReadonlySet<string> = new Set(["AV", "VA", "AT", "TA", "LT", "LY", "AY", "YA", "TO", "FA", "PA", "AW", "WA", "RT", "LV"]);
/** The school hand's size with letters as high as the chalk's. */
const HAND_SIZE = 15.5;
interface Letter { width: number; d: string; sign: string }

/** The strokes of a text; undefined when a letter is missing: then the whole
 * text takes the school hand. */
export function chalkLetters(words: string): Letter[] | undefined {
  const out: Letter[] = [];
  const plain = words.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/\u00a0/g, " ").replace(/œ/gi, "oe").replace(/æ/gi, "ae");
  for (const sign of plain.toUpperCase().normalize("NFD")) {
    const accent = Object.hasOwn(CHALK_ACCENTS, sign) ? CHALK_ACCENTS[sign] : undefined, last = out.at(-1), own = Object.hasOwn(CHALK_LETTERS, sign) ? CHALK_LETTERS[sign] : undefined;
    if (accent !== undefined && last !== undefined) last.d += accent;
    else if (own !== undefined) out.push({ width: own[0], d: own[1], sign });
    else return undefined;
  }
  return out;
}
const step = (all: readonly Letter[], i: number): number => all[i]!.width + (i + 1 < all.length ? (CLOSE.has(all[i]!.sign + all[i + 1]!.sign) ? 0.8 : 2.1) : 0);
export function chalkWidth(words: string): number {
  const all = chalkLetters(words);
  return all === undefined ? (handWidth(words, 40) / 40) * HAND_SIZE : all.reduce((sum, _, i) => sum + step(all, i), 0);
}
/** Broken at spaces, and inside a word only when the word alone is too wide. */
export function chalkWrap(words: string, width: number): string[] {
  const lines = [""];
  for (const word of words.split(/\s+/).filter((one) => one !== "")) {
    const last = lines.at(-1)!, longer = last === "" ? word : `${last} ${word}`;
    if (chalkWidth(longer) <= width) { lines[lines.length - 1] = longer; continue; }
    if (chalkWidth(word) <= width) { lines.push(word); continue; }
    let rest = last === "" ? "" : `${last} `;
    for (const letter of word) {
      if (rest !== "" && chalkWidth(rest + letter) > width) { lines[lines.length - 1] = rest.trim(); lines.push(""); rest = ""; }
      rest += letter;
    }
    lines[lines.length - 1] = rest;
  }
  return lines;
}
/** The biggest letters that fit; a word is broken only at the smallest, and
 * what has no room at all ends in dots. */
export function chalkFit(words: string, width: number, height: number, most: number, biggest: number): { scale: number; lines: string[] } {
  if (width <= 10 || words.trim() === "") return { scale: 0.8, lines: [] };
  const least = 0.8, wide = Math.max(...words.split(/\s+/).map(chalkWidth)), high = (n: number, scale: number) => n * 15.5 * scale - 5.5 * scale;
  for (let scale = biggest; scale > least; scale -= 0.05) {
    if (wide * scale > width) continue;
    const lines = chalkWrap(words, width / scale);
    if (lines.length <= most && high(lines.length, scale) <= height) return { scale, lines };
  }
  const room = Math.max(1, most, Math.floor((height + 5.5 * least) / (15.5 * least))), lines = chalkWrap(words, width / least);
  if (lines.length <= room) return { scale: least, lines };
  let last = lines[room - 1]!;
  while (last !== "" && chalkWidth(`${last}...`) * least > width) last = last.slice(0, -1);
  return { scale: least, lines: [...lines.slice(0, room - 1), `${last.trim()}...`] };
}

interface Hand { isMiddle?: boolean; color?: string; width?: number; opacity?: number; room: number }
/** Some words in chalk, each letter a little its own way. */
function chalk(words: string, x: number, y: number, scale: number, o: Hand): string {
  const all = chalkLetters(words), color = o.color ?? WHITE;
  if (all === undefined) {
    const size = HAND_SIZE * scale, fits = Math.min(size, (size * o.room) / Math.max(1, handWidth(words, size)));
    return `<text x="${f1(x)}" y="${f1(y + scale * 9.8)}" font-size="${f1(fits * HAND_SHARE)}" fill="${color}" opacity="${o.opacity ?? 1}" text-anchor="${o.isMiddle === true ? "middle" : "start"}">${esc(words)}</text>`;
  }
  const line = o.width ?? Math.max(1.15, scale * 1.25), whole = all.reduce((sum, _, i) => sum + step(all, i), 0) * scale;
  let at = o.isMiddle === true ? x - whole / 2 : x, strokes = "";
  all.forEach((letter, i) => {
    const seed = i * 3.3 + [...words].length + y * 0.01;
    if (letter.d !== "") strokes += `<path d="${letter.d}" transform="translate(${f1(at)} ${f1(y + (noise(seed + 1) - 0.5) * 0.5 * scale)}) rotate(${f1((noise(seed) - 0.5) * 3)}) scale(${f2(scale * (1 + (noise(seed + 2) - 0.5) * 0.05))})" stroke-width="${f2(line / scale)}"/>`;
    at += step(all, i) * scale;
  });
  // Powder round the big ones.
  const powder = scale > 1.4 ? `<g opacity=".1">${strokes.replace(/stroke-width="[^"]*"/g, `stroke-width="${f2((line / scale) * 2.1)}"`)}</g>` : "";
  return `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" opacity="${o.opacity ?? 1}">${powder}${strokes}</g>`;
}
const drawnLine = (d: string, color: string, width: number, opacity = 1): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;

/** Specks where the slate shows through the chalk. */
const SPECKS = Array.from({ length: 560 }, (_, i) => {
  const r = 0.16 + noise(i + 800) ** 4 * 0.8;
  return `M${f1(noise(i) * 64)} ${f1(noise(i + 400) * 64)}l${f1(r * 1.5)} ${f1(-r)}l${f1(r)} ${f1(r * 1.3)}l${f1(-r * 1.4)} ${f1(r)}z`;
}).join("");
const SMEARS = [[0.1, 0.75, 0.55, 0.2, 0.95, 0.55], [0.35, 0.95, 0.7, 0.55, 1.05, 0.75], [-0.05, 0.35, 0.3, 0.1, 0.7, 0.22], [0.5, 0.3, 0.75, 0.12, 1, 0.3]] as const;
function dust(b: LiveBox): string {
  const { w: W, h: H } = b;
  return SMEARS.map((a, i) => `<path d="M${f1(a[0] * W)} ${f1(a[1] * H)}Q${f1(a[2] * W)} ${f1(a[3] * H)} ${f1(a[4] * W)} ${f1(a[5] * H)}" stroke="#e9f0ea" stroke-width="${f1(H * (0.13 + 0.05 * i))}" stroke-opacity="${[0.05, 0.04, 0.035, 0.03][i]}" fill="none" stroke-linecap="round"/>`).join("")
    + Array.from({ length: b.watch ? 26 : 70 }, (_, i) => `<circle cx="${f1(noise(i + 1) * W)}" cy="${f1(H * (1 - noise(i + 90) ** 1.7))}" r="${f1(0.35 + noise(i + 30) * 0.6)}" fill="#fff" opacity="${f2(0.08 + noise(i + 60) * 0.2)}"/>`).join("");
}
/** The frame, its corners cut, and the ledge below. */
function wood(b: LiveBox, id: string, rim: number, ledge: number): string {
  const { w: W, h: H } = b;
  const grain = (x: number, y: number, w: number, h: number, isUp: boolean, seed: number) => `<g fill="none" stroke="#4a2812" stroke-width=".8" opacity=".5">${Array.from({ length: b.watch ? 3 : 5 }, (_, i) => {
    const o = (i + 0.25 + noise(seed + i) * 0.5) / (b.watch ? 3 : 5), p = (noise(seed + i) - 0.5) * 4, q = (noise(seed + i + 9) - 0.5) * 4;
    return isUp ? `<path d="M${f1(x + w * o)} ${f1(y)}C${f1(x + w * o + p)} ${f1(y + h * 0.35)} ${f1(x + w * o + q)} ${f1(y + h * 0.7)} ${f1(x + w * o)} ${f1(y + h)}"/>` : `<path d="M${f1(x)} ${f1(y + h * o)}C${f1(x + w * 0.3)} ${f1(y + h * o + p)} ${f1(x + w * 0.7)} ${f1(y + h * o + q)} ${f1(x + w)} ${f1(y + h * o)}"/>`;
  }).join("")}</g>`;
  const part = (d: string, light: string) => `<path d="${d}" fill="url(#${id}${light})"/>`;
  return `<defs><linearGradient id="${id}t" x2="0" y2="1"><stop stop-color="#d79a62"/><stop offset=".25" stop-color="#b87643"/><stop offset="1" stop-color="#8a5229"/></linearGradient><linearGradient id="${id}l"><stop stop-color="#b87643"/><stop offset="1" stop-color="#94592e"/></linearGradient><linearGradient id="${id}r"><stop stop-color="#7d4823"/><stop offset="1" stop-color="#a5673a"/></linearGradient><linearGradient id="${id}o" x2="0" y2="1"><stop stop-color="#c98a54"/><stop offset=".3" stop-color="#a5673a"/><stop offset="1" stop-color="#6b3b1b"/></linearGradient></defs>
<path fill-rule="evenodd" d="M0 0H${W}V${H}H0zM${rim} ${rim}V${H - ledge}H${W - rim}V${rim}z" fill="#7a4622"/>${part(`M0 0V${H}L${rim} ${H - ledge}V${rim}z`, "l")}${grain(0, 0, rim, H, true, 3)}${part(`M${W} 0V${H}L${W - rim} ${H - ledge}V${rim}z`, "r")}${grain(W - rim, 0, rim, H, true, 23)}${part(`M0 0H${W}L${W - rim} ${rim}H${rim}z`, "t")}${grain(rim, 0, W - 2 * rim, rim, false, 43)}${part(`M0 ${H}H${W}L${W - rim} ${H - ledge}H${rim}z`, "o")}${grain(rim, H - ledge, W - 2 * rim, ledge, false, 63)}
<path d="M0 0L${rim} ${rim}M${W} 0L${W - rim} ${rim}M0 ${H}L${rim} ${H - ledge}M${W} ${H}L${W - rim} ${H - ledge}" stroke="#3a1d0b" stroke-width=".9" opacity=".7"/><path d="M${rim} ${H - ledge}V${rim}H${W - rim}" fill="none" stroke="#2a1306" stroke-width="1.4" opacity=".8"/><path d="M${rim} ${H - ledge + 0.8}H${W - rim}" stroke="#f3c796" stroke-width="1.3" opacity=".75"/>`;
}
function sticks(W: number, y: number): string {
  const one = (x: number, l: number, color: string) => `<rect x="${f1(x - 1)}" y="${f1(y - 3)}" width="${l + 3}" height="5.5" rx="2" opacity=".35"/><rect x="${f1(x)}" y="${f1(y - 5.5)}" width="${l}" height="5.5" rx="1.9" fill="${color}"/><rect x="${f1(x + 1)}" y="${f1(y - 4.8)}" width="${l - 3}" height="1.7" rx="1" fill="#fff" opacity=".6"/>`, x = W * 0.8;
  return `${one(W * 0.09, 31, "#ece8dc")}${one(W * 0.19, 20, "#f3c56a")}<rect x="${f1(x - 1)}" y="${f1(y - 10)}" width="50" height="13" rx="2" opacity=".3"/><rect x="${f1(x)}" y="${f1(y - 5)}" width="46" height="5.5" rx="1.5" fill="#c9c6bd"/><rect x="${f1(x)}" y="${f1(y - 12)}" width="46" height="8" rx="2.5" fill="#b5743f"/><rect x="${f1(x + 1.5)}" y="${f1(y - 11.4)}" width="43" height="2" rx="1" fill="#e2a873"/>`;
}

export const chalkmenu: LiveStill = grown(361, 316, (t) => {
  const b = t.box, w = b.watch, W = b.w, H = b.h, now = dinnersOf(t), day = now.week[0]!, small = isNarrow(b), isKnown = now.missing === undefined, id = artId("chalk");
  const rim = w ? 6 : small ? 8 : 11, ledge = w ? 7 : small ? 9 : 17, inside = W - 2 * rim, middle = W / 2;
  const hasDays = t.option("days") !== "hide" && !small && isKnown && H > (w ? 140 : 220), below = hasDays ? (w ? 66 : 104 + clamp((H - 350) * 0.35, 0, 60)) : 0, foot = H - ledge - below;
  const top = rim + (w ? 9 : small ? 10 : 14), size = w ? 0.88 : small ? 0.95 : 1.15;
  if (now.week.some((one) => chalkLetters(one.text) === undefined || chalkLetters(one.note) === undefined || chalkLetters(dinnerDay(one, true)) === undefined)) askHand();
  // Tonight, between two strokes.
  const half = (chalkWidth("Tonight") * size) / 2 + (w ? (small ? 6 : 8) : 12), flick = Math.min(w ? 14 : small ? 16 : 46, inside / 2 - half - 5), y = top + size * 5;
  let g = chalk("Tonight", middle, top, size, { isMiddle: true, color: YELLOW, room: inside - 12 })
    // Beside a long day the strokes are short, or not there.
    + (flick < 5 ? "" : drawnLine(`M${f1(middle - half - flick)} ${f1(y)}Q${f1(middle - half - flick / 2)} ${f1(y - 3)} ${f1(middle - half)} ${f1(y)}M${f1(middle + half)} ${f1(y)}Q${f1(middle + half + flick / 2)} ${f1(y + 3)} ${f1(middle + half + flick)} ${f1(y)}`, YELLOW, w ? 1.2 : 1.6));
  // The dinner and its picture.
  const [why, more] = now.missing === undefined ? ["", ""] : missingWords(now.missing), words = isKnown ? (day.text === "" ? "Nothing yet" : day.text) : why, note = isKnown ? day.note : more, isFaint = !isKnown || day.text === "";
  const first = top + size * 10 + (w ? 9 : small ? 11 : 15), room = foot - first - (w ? 6 : 10), isWide = !small && !w, beside = isWide && room < 220, hasNote = isWide && note !== "";
  const wide = isWide ? 106 : small ? (w ? 0 : room * 0.78) : w ? 62 : 0, high = beside ? room : room * 0.46, hasPicture = isKnown && wide > 0 && (isWide || high > (w ? 24 : 34));
  const across = beside ? inside - (isKnown ? wide + 50 : 30) : inside - (w ? 16 : 20), down = beside ? room - (hasNote ? 20 : 4) : room - (hasPicture ? high : 0) - (hasNote ? 26 : 4);
  const fit = chalkFit(words, across, down, beside ? 2 : small ? 3 : 2, w ? 2.3 : small ? 2.5 : 3.7), row = 15.5 * fit.scale, tall = fit.lines.length * row - 5.5 * fit.scale;
  const x = beside && isKnown ? rim + 20 + across / 2 : middle, at = beside ? first + (room - tall - (hasNote ? 22 : 0)) / 2 : first + (hasPicture ? high + 4 : 0) + (down - tall) / 2;
  if (hasPicture) {
    const zoom = beside ? wide / 100 : (high - 4) / 66;
    g += `<g transform="translate(${f1(beside ? W - rim - 20 - wide : middle - 50 * zoom)} ${f1(beside ? first + (room - 64 * zoom) / 2 : first)}) scale(${f2(zoom)})">${CHALK_DISHES[day.food ?? "none"].map((one) => drawnLine(...one)).join("")}</g>`;
  }
  fit.lines.forEach((line, i) => { g += chalk(line, x, at + i * row, fit.scale, { isMiddle: true, opacity: isFaint ? 0.72 : 1, width: Math.max(1.2, fit.scale * (isFaint ? 1.05 : 1.35)), room: across }); });
  /** Small words in one line: smaller, then with dots, never too small to read. */
  const short = (text: string, px: number, most: number): [string, number] => {
    const own = Math.min(most, px / Math.max(1, chalkWidth(text)));
    return own < 0.62 ? [chalkFit(text, (px / 0.62) * 0.8, 1, 1, 0.8).lines[0] ?? "", 0.62] : [text, own];
  };
  if (hasNote) { const [text, scale] = short(note, across, 0.88); g += chalk(text, x, at + tall + 13, scale, { isMiddle: true, opacity: 0.78, room: across }); }
  if (hasDays) {
    const rule = foot + (w ? 1 : 2), inset = w ? 8 : 18, line = w ? (below - 6) / 3 : (below - 17) / 3, cell = w ? inside - 16 : (inside - 36) / 2, big = w ? 0.86 : inside < 300 ? 0.9 : Math.min(1.15, 0.9 * Math.max(1, line / 29)), start = w ? 34 : (42 * big) / 0.9;
    g += drawnLine(handLine(rim + inset, rule, W - rim - inset, rule, 5, 0.9), WHITE, w ? 1 : 1.5, 0.55);
    // Read down, then the second column.
    now.week.slice(1, w ? 4 : 7).forEach((one, i) => {
      const left = rim + inset + Math.floor(i / 3) * (cell + 8), y2 = rule + (w ? 5 : 7) + (i % 3) * line + (line - 9) / 2, [text, scale] = short(one.text === "" ? "Nothing yet" : one.text, cell - start - 6, big), width = w ? 1.15 : 1.3;
      g += chalk(dinnerDay(one, false), left, y2, big, { color: YELLOW, opacity: 0.95, width, room: start - 4 }) + chalk(text, left + start, y2 + ((w ? 0.9 : big) - scale) * 5, scale, { opacity: one.text === "" ? 0.45 : 0.94, width, room: cell - start - 6 });
    });
  }
  return { body: art(`<svg class="art" viewBox="0 0 ${f1(W)} ${f1(H)}"><defs><pattern id="${id}g" width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(17) scale(${w ? 0.75 : 1})"><rect width="64" height="64" fill="#fff"/><path d="${SPECKS}" fill-opacity=".72"/></pattern><mask id="${id}k" maskUnits="userSpaceOnUse" x="0" y="0" width="${f1(W)}" height="${f1(H)}"><rect width="${f1(W)}" height="${f1(H)}" fill="url(#${id}g)"/></mask><linearGradient id="${id}h" x2="0" y2="1"><stop stop-opacity=".55"/><stop offset="1" stop-opacity="0"/></linearGradient></defs>${dust(b)}<g mask="url(#${id}k)">${g}</g><rect x="${rim}" y="${rim}" width="${f1(inside)}" height="${w ? 7 : 12}" fill="url(#${id}h)"/>${wood(b, id, rim, ledge)}${beside ? sticks(W, H - ledge + 3) : ""}</svg>`) };
});

export const DINNER_STYLES = `
.k-mealweek{--c:#f0a35c;background:radial-gradient(85% 75% at 92% 0,#b9652c80,transparent 70%),linear-gradient(155deg,#ffffff24,#ffffff11)}.wx .k-mealweek{background:radial-gradient(100% 60% at 92% 0,#b9652c90,transparent 70%),linear-gradient(155deg,#35332f,#212125)}
.k-mealweek .lo{position:absolute;inset:0;padding:0 80px 0 16px;display:flex;flex-direction:column;justify-content:center}.wx .k-mealweek .lo{padding:0 48px 0 11px}.k-mealweek .lb{color:#f6bd85;font-weight:600;font-size:13px}.wx .k-mealweek .lb{font-size:12px}
.k-mealweek .tn{position:absolute;left:0;right:0;top:0;padding:14px 14px 0 16px}.wx .k-mealweek .tn{padding:9px 9px 0 11px}.k-mealweek .ml{font-weight:600;letter-spacing:-.025em;line-height:1.08;margin-top:3px;text-wrap:balance;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;padding-bottom:.08em}.k-mealweek .e{color:#ffffff80}.k-mealweek .tn .sub{margin-top:5px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.k-mealweek .pl{position:absolute;overflow:visible}
.k-mealweek .dd{position:absolute;left:6px;right:6px;bottom:7px;display:flex}.wx .k-mealweek .dd{left:3px;right:3px;bottom:4px}.k-mealweek .dd>div{flex:1;min-width:0}.k-mealweek .dy{display:flex;align-items:center;gap:7px;padding:0 10px}.wx .k-mealweek .dy{gap:6px;padding:0 8px}.k-mealweek .dy.tw{flex-direction:column;align-items:stretch;justify-content:center;gap:1px}.k-mealweek .dy .sub{color:#ffffff94;font-weight:600}.k-mealweek .dy.e{color:inherit}.k-mealweek .dy.e .nm{color:#ffffff70;font-weight:500}.k-mealweek .cal{opacity:.55}
.k-mealweek .ln{position:absolute;left:16px;right:16px;height:1px;background:#ffffff18}.wx .k-mealweek .ln{left:11px;right:11px}.k-mealweek .qk{position:absolute;left:14px;right:14px;bottom:14px;display:flex;flex-direction:column;gap:7px}.k-mealweek .qk .chip{height:40px;border-radius:20px;justify-content:center;color:#fff}
.k-chalkmenu,.wx .k-chalkmenu{background:radial-gradient(110% 90% at 30% 0,#46524d,#2d3633 55%,#222927)}.k-chalkmenu text{font-family:${HAND};font-weight:400}
`;
