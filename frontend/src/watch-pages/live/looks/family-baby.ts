// The stills of the baby's log and of the baby's day. The mock's drawings are
// "babylog" and "babyday" in tiles/family.js of docs/new-subjects-mocks-2026-12
// in the app repo.

import { type TemplateResult, html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { type LiveBox, type LiveDraw, type LiveStill, artId, clamp, grown } from "../kit.js";
import { art, clockWords } from "../words.js";
import { type Baby, type BabyLine, amountText, babyLine, babyOf, drunkOf, f1, f2, isAsleep, isDiaper, isMilk, isNarrow, longSpan, missingWords, noise, runningOf, spanOf } from "./family-book.js";
import { babyTall, isTallBaby } from "./family-baby-tall.js";
import { givenName, subIn } from "./time-kit.js";

type Span = readonly (readonly [number: string, unit: string])[];
const spanWords = (span: Span): TemplateResult => html`${span.map(([number, unit]) => html`${number}${unit === "" ? nothing : html`<small>${unit}</small>`}`)}`;
const lastOf = (baby: Baby, isIt: (one: BabyLine) => boolean): BabyLine | undefined => baby.log.find(isIt);

// ── the pictures ─────────────────────────────────────────────────────────

const MILK = "#f2a65a", DIAPER = "#4fc3a1", SLEEP = "#8d86f5";
function bottle(side: number, full: number): TemplateResult {
  const id = artId("bottle"), body = "M5 17q0-2 2-2h14q2 0 2 2v20q0 4.5-4.5 4.5h-9Q5 41.5 5 37z";
  return art(`<svg viewBox="0 0 28 44" width="${f1(side * 0.64)}" height="${f1(side)}"><defs><linearGradient id="${id}g"><stop stop-color="#ffffff66"/><stop offset=".3" stop-color="#ffffff22"/><stop offset="1" stop-color="#ffffff4a"/></linearGradient><linearGradient id="${id}m"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#e9dcc6"/></linearGradient><clipPath id="${id}c"><path d="${body}"/></clipPath></defs><path d="M10.5 8.5q.8-1 .8-3.5 0-3.5 2.7-3.5T16.7 5q0 2.5.8 3.5z" fill="#f0c9a0"/><path d="M12.6 3.2q.5-.7 1.2-.7" stroke="#fff" stroke-linecap="round" fill="none"/><rect x="6" y="8.5" width="16" height="6" rx="2" fill="${MILK}"/><rect x="6" y="8.5" width="16" height="2" rx="1" fill="#ffd6a6"/><path d="${body}" fill="url(#${id}g)"/><g clip-path="url(#${id}c)"><rect x="4" y="${f1(17 + 20 * (1 - clamp(full, 0, 1)))}" width="20" height="30" fill="url(#${id}m)"/></g><path d="${body}" fill="none" stroke="#fff" stroke-opacity=".55"/><path d="M18 21h3M18 26h3M18 31h3M18 36h3" stroke="#8a6a44" stroke-opacity=".6" stroke-width="1.1" stroke-linecap="round"/><path d="M8 19v16" stroke="#fff" stroke-opacity=".85" stroke-width="1.7" stroke-linecap="round"/></svg>`);
}
function diaper(side: number): TemplateResult {
  const id = artId("diaper");
  return art(`<svg viewBox="0 0 48 40" width="${f1(side * 1.14)}" height="${f1(side * 0.95)}"><defs><linearGradient id="${id}" x2=".3" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#cfe3dc"/></linearGradient></defs><path d="M3 7q0-3 3-3 18 4 36 0 3 0 3 3v9q0 2-2 2-10 1-11.5 16-.3 3-3 3h-9q-2.7 0-3-3Q15 19 5 18q-2 0-2-2z" fill="url(#${id})"/><path d="M5 18q10 1 11.5 16M43 18q-10 1-11.5 16" stroke="#8fbfae" stroke-width="1.5" fill="none" stroke-dasharray="1.5 2"/><path d="M3 8h8q2 0 2 2v3q0 2-2 2H3zM45 8h-8q-2 0-2 2v3q0 2 2 2h8z" fill="${DIAPER}"/><path d="M7 6.3q17 3.5 34 0" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`);
}
function moon(side: number, isOn: boolean): TemplateResult {
  const id = artId("moon");
  return art(`<svg viewBox="0 0 44 44" width="${f1(side)}" height="${f1(side)}"><defs><linearGradient id="${id}" x1=".1" x2=".8" y2="1"><stop stop-color="#fffbe8"/><stop offset="1" stop-color="${isOn ? "#f3cf86" : "#b9b4e8"}"/></linearGradient></defs><path d="M27 4A18 18 0 1 0 40 29 15.5 15.5 0 0 1 27 4z" fill="url(#${id})"/><path d="M14 13a13 13 0 0 0-4 12" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/>${isOn ? '<g fill="#fff"><path d="M34 9l1.2 2.8L38 13l-2.8 1.2L34 17l-1.2-2.8L30 13l2.8-1.2z"/><circle cx="40" cy="20" r="1.3"/><circle cx="28" cy="19" r="1"/></g>' : ""}</svg>`);
}

// ── the log ──────────────────────────────────────────────────────────────

const NONE: Span = [["Not yet", ""]];
interface Three { isBreast: boolean; milk: BabyLine | undefined; diaper: BabyLine | undefined; sleep: BabyLine | undefined; asleep: BabyLine | undefined }
const threeOf = (t: LiveDraw, baby: Baby): Three => ({ isBreast: t.option("first") === "breast", milk: lastOf(baby, isMilk), diaper: lastOf(baby, isDiaper), sleep: lastOf(baby, (one) => one.kind === "sleep"), asleep: lastOf(baby, isAsleep) });

/** What today came to: only what there is of it. */
export function babyToday(baby: Baby): string[] {
  const start = baby.now - baby.minute(baby.now), today = baby.log.filter((one) => (one.end ?? (isAsleep(one) ? baby.now : one.at)) > start);
  if (today.length === 0) return [baby.name === undefined ? "Nothing logged today" : `${baby.name}: nothing logged today`];
  const since = today.filter((one) => one.at > start), drunk = drunkOf(since), feeds = since.filter(isMilk).length, diapers = since.filter(isDiaper).length;
  const slept = today.filter((one) => one.kind === "sleep").reduce((sum, one) => sum + (one.end ?? baby.now) - Math.max(start, one.at), 0);
  return [baby.name ?? "Today", ...(drunk !== undefined ? [`${amountText(drunk.amount)} ${drunk.unit}`] : feeds > 0 ? [feeds === 1 ? "1 feeding" : `${feeds} feedings`] : []),
    ...(diapers > 0 ? [diapers === 1 ? "1 diaper" : `${diapers} diapers`] : []), ...(slept >= 1 ? [`${longSpan(slept)} asleep`] : [])];
}

const babylogIn: LiveStill = (t) => {
  const b = t.box, w = b.watch, baby = babyOf(t), now = threeOf(t, baby), /* Three columns have no room for their numbers there, where rows have. */ narrow = isNarrow(b, b.h > 170 ? 280 : 250), isRows = narrow || (w && b.h > 100), low = !isRows && b.h < 100;
  const gap = w ? 5 : narrow ? 7 : 8, pad = w ? 0 : narrow ? 8 : 10, foot = !isRows && b.h > 165 ? 48 : 0, W = b.w - 2 * pad, H = b.h - 2 * pad - foot;
  const wide = isRows ? W : (W - 2 * gap) / 3, high = isRows ? (H - 2 * gap) / 3 : H, bigRow = isRows && !w && high > 70 && wide > 230, side = isRows ? (w ? 31 : bigRow ? 46 : 33) : low ? 27 : !w && wide > 160 && wide > high * 1.35 ? clamp(high * 0.36, 24, 84) : clamp(Math.min(high * 0.335, (high - (b.w > 370 ? 76 : 68)) * 0.86), 18, high > 190 ? clamp(Math.min(wide * 0.6, high * 0.3), 44, 84) : 44);
  // A wide and low button has its picture beside the words, a high one both in its middle.
  const across = !isRows && !low && !w && wide > 160 && wide > high * 1.35, whole = side * 1.12 + 16 + 46, mid = !isRows && !low && !w && !across && high > 190;
  const [why, more] = baby.missing === undefined ? ["", ""] : missingWords(baby.missing), since = (at: number | undefined): Span => (at === undefined ? NONE : spanOf(baby.now - at));
  const says = (own: Span): Span => (baby.missing === undefined ? own : baby.missing === "waiting" ? [] : [["?", ""]]), under = (own: string, isFirst = false) => (baby.missing === undefined ? own : isFirst ? why : "");
  const night = now.asleep !== undefined;
  // A tile of the panel is drawn again now and then, not by the second.
  const parts: [string, string, Span, string, TemplateResult][] = [
    ["milk", MILK, says(since(now.milk?.at)), under(now.milk === undefined ? (now.isBreast ? "Breast" : "Bottle") : babyLine(now.milk), true), bottle(side * 1.12, now.milk?.amount === undefined ? 0.5 : now.milk.amount / (now.milk.unit === "ml" ? 240 : 8))],
    ["diaper", DIAPER, says(since(now.diaper?.at)), under(now.diaper === undefined ? "Diaper" : babyLine(now.diaper)), diaper(side * 0.86)],
    [`sleep${night ? " sl" : ""}`, SLEEP, says(now.asleep !== undefined ? [[runningOf(baby.now - now.asleep.at), ""]] : since(now.sleep?.end)), under(night ? "Asleep" : now.sleep !== undefined ? "Awake" : "Sleep"), moon(side * 0.94, night)],
  ];
  const hasArt = !isRows || wide >= 110, slim = !w && b.w < 280 ? 0.82 : 1;
  return { cls: baby.missing === undefined ? "" : "dim", body: html`${parts.map(([key, color, span, line, picture], i) => {
    const text = span.map((one) => one.join("")).join(""), tight = isRows && high < 44, size = tight ? 17 : isRows ? (w ? 21 : bigRow ? 26 : 20) : low ? 17 : /^\d+:/.test(text) ? 24 * slim : span.some((one) => one[1] !== "") ? 26 * slim : 19;
    const x = isRows ? pad : pad + i * (wide + gap), y = isRows ? pad + i * (high + gap) : pad, room = isRows ? wide - (hasArt ? (w ? 52 : bigRow ? 78 : 49) : 11) - 6 : wide - 8;
    return html`<div class=${`bb ${key}${isRows ? " rw" : low ? " lw" : across ? " acr" : ""}${tight ? " ti" : ""}`} style=${`--q:${color};left:${f1(x)}px;top:${f1(y)}px;width:${f1(wide)}px;height:${f1(high)}px`}>${hasArt ? html`<div class="im" style=${across ? `flex:none;width:${f1(side * 1.1)}px` : bigRow ? "left:12px;width:54px" : isRows || low ? "" : `top:${f1(mid ? (high - whole) / 2 : high * 0.1)}px;height:${f1(side * 1.12)}px`}>${picture}</div>` : nothing}<div class="t" style=${across ? "flex:none" : !hasArt ? "left:11px" : bigRow ? "left:78px" : mid ? `bottom:auto;top:${f1((high + whole) / 2 - 46)}px` : ""}><div class="n" style=${`font-size:${f1(size)}px`}>${spanWords(span)}</div>${low ? nothing : subIn(b, line, room)}</div></div>`;
  })}${foot > 0 ? html`<div class="ft">${(baby.missing === undefined ? babyToday(baby) : [more === "" ? why : more]).map((words) => html`<span>${words}</span>`)}</div>` : nothing}` };
};

/** The top of a page. */
const tallLog: LiveStill = (t) => {
  const b = t.box, w = b.watch, baby = babyOf(t), now = threeOf(t, baby), milk = now.milk, since = now.asleep?.at ?? now.sleep?.end, side = w ? 26 : 32, isIn = baby.missing === undefined;
  const ago = (at: number | undefined): string => (at === undefined || !isIn ? "" : spanOf(baby.now - at).map((one) => one.join("")).join("")), what = milk?.kind === "breast" ? "feeding" : "bottle", more = milk?.kind === "breast" ? milk.side : milk?.amount === undefined ? undefined : `${amountText(milk.amount)} ${milk.unit ?? "oz"}`;
  const last = baby.log.find((one) => one.kind === "bottle" && one.amount !== undefined), next = now.isBreast ? (baby.log.find((one) => one.kind === "breast")?.side === "left" ? "Right" : "Left") : `${amountText(last?.amount ?? 4)} ${last?.unit ?? "oz"}`;
  return babyTall(b, {
    name: givenName(t) ?? baby.name ?? "Baby log", span: milk === undefined ? NONE : spanOf(baby.now - milk.at), missing: isIn ? undefined : missingWords(baby.missing!),
    line: milk === undefined ? (now.isBreast ? "No feeding in the log" : "No bottle in the log") : `${baby.now - milk.at < 1 ? "The last" : "since the last"} ${what}${more === undefined ? "" : `, ${more}`}`,
    asleep: now.asleep !== undefined ? true : now.sleep !== undefined ? false : undefined, since: since === undefined ? undefined : new Date(since * 60_000),
    buttons: [{ word: now.isBreast ? "Breast" : "Bottle", more: isIn ? next : "", picture: bottle(side * 1.12, 0.5) }, { word: "Diaper", more: ago(now.diaper?.at), picture: diaper(side * 0.86) }, { word: now.asleep !== undefined ? "Wake" : "Sleep", more: ago(now.asleep?.at), picture: moon(side * 0.94, now.asleep !== undefined) }],
  });
};

/** On an iPad it is the tile the mock drew, larger. */
export const babylog: LiveStill = grown(361, 185, (t) => (isTallBaby(t.box) ? tallLog(t) : babylogIn(t)));

export function babyPlain(t: LiveDraw): LivePlain {
  const baby = babyOf(t), now = threeOf(t, baby), base = { icon: "waterbottle.fill", name: givenName(t) ?? "Baby log", unit: "", buttons: [] };
  if (baby.missing !== undefined) {
    const [words, more] = missingWords(baby.missing);
    return { ...base, kind: { is: "words" }, value: words === "" ? "?" : words, line: more, tone: "rest", isGone: true };
  }
  const span = (at: number | undefined) => (at === undefined ? "Not yet" : spanOf(baby.now - at).map((one) => one.join("")).join("")), line = now.milk === undefined ? (now.isBreast ? "Breast" : "Bottle") : babyLine(now.milk);
  return { ...base, value: span(now.milk?.at), line, tone: now.asleep !== undefined ? "on" : "warm", isGone: false, kind: { is: "list", rows: [
    { id: "milk", icon: "waterbottle.fill", name: line, value: span(now.milk?.at), tone: "warm" },
    { id: "diaper", icon: "drop.fill", name: now.diaper === undefined ? "Diaper" : babyLine(now.diaper), value: span(now.diaper?.at), tone: "rest" },
    { id: "sleep", icon: "moon.fill", name: now.asleep !== undefined ? "Asleep" : now.sleep !== undefined ? "Awake" : "Sleep", value: span(now.asleep?.at ?? now.sleep?.end), tone: now.asleep !== undefined ? "on" : "rest" },
  ] } };
}

// ── the day round a ring of sky ──────────────────────────────────────────

type Rgb = readonly [number, number, number];
/** By the hour: the ring's own, and the dark ground for white words. */
const HOURS: readonly (readonly [hour: number, ring: Rgb, ground: Rgb])[] = [
  [0, [13, 17, 48], [7, 10, 30]], [4.5, [22, 27, 72], [12, 15, 42]], [6.2, [112, 92, 150], [44, 38, 84]], [7.2, [244, 176, 126], [96, 72, 104]], [8.8, [142, 194, 226], [52, 88, 124]], [12, [98, 176, 232], [40, 86, 138]],
  [15.5, [112, 180, 226], [44, 84, 130]], [17, [240, 178, 112], [104, 72, 88]], [18.2, [168, 92, 128], [60, 40, 84]], [19.8, [44, 42, 104], [22, 22, 62]], [22, [17, 21, 58], [9, 12, 36]], [24, [13, 17, 48], [7, 10, 30]],
];
function skyAt(hour: number, k: 1 | 2): string {
  const h = ((hour % 24) + 24) % 24, i = Math.max(1, HOURS.findIndex((one) => one[0] > h)), a = HOURS[i - 1]!, b = HOURS[i]!, share = (h - a[0]) / (b[0] - a[0]);
  return `rgb(${([0, 1, 2] as const).map((j) => Math.round(a[k][j] + (b[k][j] - a[k][j]) * share)).join()})`;
}
/** Noon is on top. */
const onRing = (cx: number, cy: number, r: number, minute: number): [number, number] => { const a = ((minute / 1440) * 2 + 1) * Math.PI; return [cx + Math.sin(a) * r, cy - Math.cos(a) * r]; };
const arc = (cx: number, cy: number, r: number, from: number, to: number): string => {
  const p = onRing(cx, cy, r, from), q = onRing(cx, cy, r, to);
  return `M${f1(p[0])} ${f1(p[1])}A${f1(r)} ${f1(r)} 0 ${to - from > 720 ? 1 : 0} 1 ${f1(q[0])} ${f1(q[1])}`;
};
const milkBead = (id: string, x: number, y: number, r: number): string => `<circle cx="${f1(x + r * 0.2)}" cy="${f1(y + r * 0.35)}" r="${f1(r * 1.05)}" fill="#000" opacity=".35"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#${id})"/><ellipse cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.4)}" rx="${f1(r * 0.36)}" ry="${f1(r * 0.24)}" fill="#fff" opacity=".9"/>`;
const diaperBead = (x: number, y: number, r: number): string => `<circle cx="${f1(x + r * 0.2)}" cy="${f1(y + r * 0.35)}" r="${f1(r)}" stroke="#000" stroke-width="${f1(r * 0.8)}" opacity=".3"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.95)}" stroke="#63d3b0" stroke-width="${f1(r * 0.8)}"/><path d="M${f1(x - r * 0.8)} ${f1(y - r * 0.35)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + r * 0.1)} ${f1(y - r * 0.95)}" stroke="#e2fff5" stroke-width="${f1(r * 0.32)}"/>`;
const MILK_LIGHT = (id: string) => `<defs><radialGradient id="${id}" cx=".36" cy=".3" r=".9"><stop stop-color="#ffe6c2"/><stop offset=".45" stop-color="#f5a653"/><stop offset="1" stop-color="#a8591c"/></radialGradient></defs>`;

/** On one line, however wide the letters are: a second one is over the dots. */
const LAST = "since the last";

/** What the middle says: the big span, and the words under it. */
export function middleOf(baby: Baby, middle: string): { span: Span; words: readonly string[] } {
  if (baby.missing !== undefined) return { span: [], words: missingWords(baby.missing).filter((one) => one !== "") };
  if (baby.log.length === 0) return { span: [], words: ["Nothing yet", "Log the first"] };
  if (middle === "sleep") {
    const asleep = lastOf(baby, isAsleep), last = lastOf(baby, (one) => one.kind === "sleep");
    if (asleep !== undefined) return { span: [[runningOf(baby.now - asleep.at), ""]], words: ["asleep"] };
    return last?.end === undefined ? { span: [], words: ["No sleep yet"] } : { span: spanOf(baby.now - last.end), words: ["awake"] };
  }
  const isBottle = middle !== "diaper", last = lastOf(baby, isBottle ? isMilk : isDiaper), word = !isBottle ? "diaper" : last?.kind === "breast" ? "feeding" : "bottle";
  if (last === undefined) return { span: [], words: [`No ${word} yet`] };
  return { span: spanOf(baby.now - last.at), words: baby.now - last.at < 1 ? [babyLine(last)] : [LAST, word] };
}

const babydayIn: LiveStill = (t) => {
  const b: LiveBox = t.box, w = b.watch, W = b.w, H = b.h, baby = babyOf(t), n = baby.now, id = artId("day"), least = Math.min(W, H), hour = baby.minute(n) / 60;
  const isWide = !w && W > H * 1.15 && W > 300, big = least > (w ? 150 : 220), label = big && !w ? 17 : 0, R = Math.max(20, Math.min(least / 2 - (w ? 7 : 11) - label, isWide ? (W - 124) / 2 - label : 999));
  // A tile longer than the mock keeps the ring and the list together in its
  // middle, and a high one has the list under the ring.
  const isUnder = !w && !isWide && W >= 300 && H - W > 60, aside = isWide && W > 370 ? Math.max(0, (W - 2 * (R + label) - 14 - 11 - 100) / 2) : 0;
  const cx = isWide ? R + label + (big && !w ? 8 : 14) + aside : W / 2, cy = (H - (isUnder ? 56 : 0)) / 2, rw = R * (big ? 0.235 : 0.25), rm = R - rw / 2, r1 = R - rw - (big ? (w ? 8 : 11) : w ? 6 : 8), r2 = r1 - (big ? (w ? 9 : 13) : 0), from = n - 1440 + 22;
  const seen = baby.log.filter((one) => (one.end ?? (isAsleep(one) ? n : one.at)) > from), isKnown = baby.missing === undefined && baby.log.length > 0, minute = baby.minute;
  let g = "", beads = "";
  for (let i = 0; i < (w ? 16 : 44); i++) { const q = onRing(cx, cy, rm + (noise(i + 50) - 0.5) * rw * 0.82, (noise(i + 3) * 13 - 6.5) * 60); g += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(0.4 + noise(i + 70) * 0.75)}" fill="#fff" opacity="${f2(0.35 + noise(i + 90) * 0.55)}"/>`; }
  if (hour > 19 || hour < 6) for (let i = 0; i < (w ? 8 : 26); i++) g += `<circle cx="${f1(noise(i + 200) * W)}" cy="${f1(noise(i + 240) * H)}" r="${f1(0.4 + noise(i + 270) * 0.6)}" fill="#fff" opacity="${f2(0.12 + noise(i + 300) * 0.3)}"/>`;
  const sun = onRing(cx, cy, rm, 720);
  g += `<circle cx="${f1(sun[0])}" cy="${f1(sun[1])}" r="${f1(rw * 0.46)}" fill="#fff3c4" opacity=".35"/><circle cx="${f1(sun[0])}" cy="${f1(sun[1])}" r="${f1(rw * 0.27)}" fill="#fff4cf"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R - 0.6)}" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R - rw + 0.6)}" stroke="#000" stroke-opacity=".3" stroke-width="1.4"/>`;
  // Sleep: its round ends stay inside the time it was.
  const sw = rw * 0.58, end = ((sw / 2 / rm) * 720) / Math.PI;
  let slept = 0;
  for (const one of seen.filter((line) => line.kind === "sleep")) {
    const start = Math.max(one.at, from), stop = one.end ?? n, a = minute(start) + end, z = Math.max(a + 0.5, minute(start) + (stop - start) - end), p = arc(cx, cy, rm, a, z);
    slept += stop - start;
    g += `<path d="${p}" stroke="#0a0c2a" stroke-opacity=".35" stroke-width="${f1(sw + 3)}" transform="translate(.6 1.6)"/><path d="${p}" stroke="#a9a2f2" stroke-width="${f1(sw)}"/><path d="${p}" stroke="#cbc6ff" stroke-width="${f1(sw * 0.62)}" opacity=".8"/><path d="${arc(cx, cy, rm + sw * 0.2, a, z)}" stroke="#f3f0ff" stroke-width="${f1(sw * 0.2)}" opacity=".75"/>`;
  }
  // The ring opens a little ahead of now: there the last day begins.
  const gap = isKnown ? `<mask id="${id}o" maskUnits="userSpaceOnUse" x="0" y="0" width="${f1(W)}" height="${f1(H)}"><rect width="${f1(W)}" height="${f1(H)}" fill="#fff"/><path d="${arc(cx, cy, rm, minute(n) + 3, minute(n) + 21)}" stroke="#000" stroke-width="${f1(rw + 4)}" stroke-linecap="butt"/></mask>` : "";
  if (big) beads += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r1)}" stroke="#ffffff14"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r2)}" stroke="#ffffff10"/>`;
  const br = big ? (w ? 3.4 : 4.6) : w ? 2.7 : 3.6;
  if (big || !w) for (const one of [...seen.filter(isDiaper), ...seen.filter(isMilk)]) beads += isMilk(one) ? milkBead(`${id}m`, ...onRing(cx, cy, r1, minute(one.at)), br) : diaperBead(...onRing(cx, cy, r2, minute(one.at)), br * 0.68);
  if (baby.missing === undefined) {
    const p = onRing(cx, cy, R + 2.5, minute(n)), q = onRing(cx, cy, R - rw - 2.5, minute(n)), d = `M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}`;
    beads += `<path d="${d}" stroke="#000" stroke-opacity=".35" stroke-width="${w ? 5 : 6.5}" transform="translate(.5 1.5)"/><path d="${d}" stroke="#fff" stroke-width="${w ? 3 : 4}"/>`;
  }
  if (label > 0) {
    const is12 = /[ap]/i.test(clockWords(new Date(2026, 0, 5, 18)));
    ([["Noon", 720], [is12 ? "6 PM" : "18:00", 1080], ["Midnight", 1440], [is12 ? "6 AM" : "6:00", 360]] as const).forEach(([words, at], i) => {
      const q = onRing(cx, cy, R + 10, at);
      beads += `<text transform="translate(${f1(q[0])} ${f1(q[1])}) rotate(${i === 1 ? 90 : i === 3 ? -90 : 0})" y="4" text-anchor="middle" font-size="12" font-weight="500" fill="#ffffffa0">${words}</text>`;
    });
  }
  const { span, words } = middleOf(baby, String(t.option("middle") ?? "bottle")), size = big ? (w ? 26 : Math.min(40, Math.round(r2 * 0.45))) : w ? 16 : 21, tight = !big && (w || R < 74);
  // "since the last" takes a line only where there is one.
  const lines = !big && words.length === 2 && words[0] === LAST ? [tight ? words[1]! : `since ${words[1]}`]
    // Half a watch has room for one of the two: what to do, or what is wrong.
    : !big && w && words.length === 2 && (baby.missing !== undefined || baby.log.length === 0) ? [words[baby.missing !== undefined ? 0 : 1]!] : words, main = baby.missing !== undefined ? 0 : baby.log.length === 0 ? lines.length - 1 : -1;
  const px = (big || !w ? r2 : R - rw) * 2 - (big || !w ? 12 : 8), middle = html`<div class="mid" style=${`left:${f1(cx)}px;top:${f1(cy)}px;width:${f1(px)}px`}>${span.length === 0 ? nothing : html`<div class="n" style=${`font-size:${size}px`}>${spanWords(span)}</div>`}<div class="ws" style=${`font-size:${big ? (w ? 13 : f1(clamp(r2 * 0.26, 12, 14))) : w ? 11.5 : 12.5}px`}>${lines.map((line, i) => html`<div class=${i === main ? "m" : line === LAST ? "l" : ""} style=${line === LAST ? `font-size:min(1em,${f1(px / 6.6)}px)` : ""}>${line}</div>`)}${baby.name !== undefined && big ? html`<div class="m">${baby.name}</div>` : nothing}</div></div>`;
  const drunk = drunkOf(seen), feeds = seen.filter(isMilk).length, bottles = seen.filter((one) => one.kind === "bottle").length, diapers = seen.filter(isDiaper).length;
  const total = (sign: string, value: Span, under: string) => html`<div>${art(sign)}<div class="val">${spanWords(value)}</div><div class="sub">${under}</div></div>`;
  const totals = !(isWide || isUnder) || !isKnown ? nothing : html`<div class=${isUnder ? "tot un" : "tot"} style=${isUnder ? "" : `left:${f1(cx + R + label + 11)}px;${H < 200 ? "gap:7px" : ""}`}>${total('<svg width="18" height="10"><path d="M5 5h8" stroke="#bdb7fb" stroke-width="9" stroke-linecap="round"/></svg>', spanOf(slept), "asleep")}${
    total(`<svg width="18" height="16">${MILK_LIGHT(`${id}n`)}${milkBead(`${id}n`, 9, 8, 5.5)}</svg>`, drunk === undefined ? [[String(feeds), ""]] : [[amountText(drunk.amount), ` ${drunk.unit}`]], drunk === undefined ? (feeds === 1 ? "feeding" : "feedings") : bottles === 1 ? "1 bottle" : `${bottles} bottles`)}${
    total(`<svg width="18" height="16" fill="none" stroke-linecap="round">${diaperBead(9, 8, 4.4)}</svg>`, [[String(diapers), ""]], diapers === 1 ? "diaper" : "diapers")}</div>`;
  const sky = Array.from({ length: 25 }, (_, i) => `${skyAt(12 + i, 1)} ${f1((i / 24) * 100)}%`).join(",");
  // The ring of sky is a gradient round its middle, which only CSS has.
  const ring = `<foreignObject x="${f1(cx - R)}" y="${f1(cy - R)}" width="${f1(2 * R)}" height="${f1(2 * R)}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;border-radius:50%;background:conic-gradient(${sky});-webkit-mask:radial-gradient(circle,transparent ${f1(R - rw - 0.5)}px,#000 ${f1(R - rw + 0.5)}px);mask:radial-gradient(circle,transparent ${f1(R - rw - 0.5)}px,#000 ${f1(R - rw + 0.5)}px)"></div></foreignObject>`;
  return { vars: `--c:${SLEEP};--s:${skyAt(hour, 2)}`, body: html`${art(`<svg class="art" viewBox="0 0 ${f1(W)} ${f1(H)}" fill="none" stroke-linecap="round">${MILK_LIGHT(`${id}m`)}${gap}<g${gap === "" ? "" : ` mask="url(#${id}o)"`}>${ring}${g}</g>${beads}</svg>`)}${middle}${totals}` };
};

/** On an iPad it is the ring the mock drew, larger with all that is on it. */
export const babyday: LiveStill = grown(420, 240, babydayIn);

export const BABY_STYLES = `
.k-babylog{--c:${SLEEP};background:linear-gradient(155deg,#ffffff1c,#ffffff0c)}.wx .k-babylog{background:none;box-shadow:none}
.k-babylog .bb{position:absolute;border-radius:17px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0,color-mix(in srgb,var(--q) 40%,transparent),transparent 78%),color-mix(in srgb,var(--q) 15%,#24252b);box-shadow:inset 0 1px 0 #ffffff2e,inset 0 0 0 1px #ffffff12,0 3px 8px #0004}.k-babylog .bb.sl{background:radial-gradient(90% 80% at 50% 0,#6a62d8,transparent 80%),linear-gradient(#3b378c,#201f4e)}
.k-babylog .im{position:absolute;left:0;right:0;display:grid;place-items:center}.k-babylog .t{position:absolute;left:4px;right:4px;bottom:13px;text-align:center;white-space:nowrap}.k-babylog .n{font-weight:600;letter-spacing:-.03em;line-height:1.02}.k-babylog .n small{font-size:.6em;letter-spacing:0;font-weight:600;opacity:.8;margin-left:1px}.k-babylog .t .sub{margin-top:4px;color:#ffffffb8}.k-babylog.dim .im{opacity:.45}
.k-babylog .rw .im{left:5px;right:auto;top:0;bottom:0;width:38px}.wx .k-babylog .rw .im{left:6px}.k-babylog .rw .t{left:49px;right:4px;top:50%;bottom:auto;transform:translateY(-50%);text-align:left}.wx .k-babylog .rw .t{left:52px}
.k-babylog .ti .im svg{transform:scale(.88)}.k-babylog .ti .sub{font-size:11.5px;margin-top:0}
.k-babylog .lw .im{left:7px;right:auto;top:0;bottom:0;width:26px}.k-babylog .lw .t{left:38px;right:2px;top:50%;bottom:auto;transform:translateY(-50%);text-align:left}
.k-babylog .acr{display:flex;align-items:center;justify-content:center;gap:12px}.k-babylog .acr .im,.k-babylog .acr .t{position:static}.k-babylog .acr .t{text-align:left}
.k-babylog .ft{position:absolute;left:16px;right:16px;bottom:9px;height:40px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12.5px;font-weight:500;color:#ffffffa8;white-space:nowrap}
.k-babyday,.wx .k-babyday{background:radial-gradient(90% 90% at 40% 45%,color-mix(in srgb,var(--s) 72%,#8f8cff),var(--s) 76%)}.k-babyday .mid{position:absolute;text-align:center;transform:translate(-50%,-50%)}.k-babyday .n{font-weight:600;letter-spacing:-.035em;line-height:1;white-space:nowrap}.k-babyday small{font-size:.56em;letter-spacing:0;opacity:.8;margin-left:1px}.k-babyday .ws{color:#ffffffc8;margin-top:5px;line-height:1.25;font-weight:500}.k-babyday .ws .m{color:#fff;font-weight:600}.k-babyday .ws .l{display:grid;justify-content:center;white-space:nowrap}
.k-babyday .tot{position:absolute;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:19px}.k-babyday .tot.un{left:14px;right:14px;top:auto;bottom:16px;transform:none;flex-direction:row;justify-content:space-evenly;gap:6px}.k-babyday .tot>div{display:grid;grid-template-columns:20px auto;column-gap:7px;align-items:center}.k-babyday .tot .val{font-size:19px}.k-babyday .tot .sub{grid-column:2;color:#ffffffb8}
`;
