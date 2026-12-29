// The weather, the calendar and the grill as the big tile on top of a page: one
// large number, and the next hours as a line. The app's are
// `LiveWeatherTall.swift`, `LiveCalendarTall.swift` and `LiveGrillTall.swift`.
// `tall.ts` hands them to the older stills once this file is here.

import type { LiveEvent } from "../../live-answers.js";
import { type Agenda, COLORS, type Plan, SAMPLE_AGENDA, agendaOf, alongDay, planWhen, plansOf } from "../agenda.js";
import { ease, isElsewhere, sunHours, weatherOf } from "../sky.js";
import { giveTall } from "../tall-grounds.js";
import { clockWords, hourNow, hourWords } from "../words.js";
import { CALM, type LiveBox, type LiveStill, artId, clamp, dice, dotNow, f, firstWord, ground, growth, html, isGone, lg, mix, nothing, page, pick, rg, sheet, streaks, times, wide, words } from "./grounds-kit.js";
import { aheadOf } from "./sky-kit.js";
import { type Probe, farOf, grillOf, isDone } from "./yard-grill.js";
import { NO_READING, heatWords, timeWords } from "./yard-kit.js";

type Sky3 = readonly [string, string, string];
const NIGHT: Sky3 = ["#060b27", "#11225a", "#2a4a96"], DAY: Sky3 = ["#0b4394", "#1f6bc2", "#58a4e4"];
/** The sky by how high the sun stands, about in hours from its rise or set. */
const STEPS: readonly (readonly [number, Sky3])[] = [[-1.6, NIGHT], [-0.5, ["#131c52", "#46397c", "#a85c78"]], [0.1, ["#1f3478", "#7c5c90", "#ee8f66"]], [0.9, ["#1c4c98", "#5f83b8", "#f0b07a"]], [2.2, DAY]];
const SHUT_NIGHT: Sky3 = ["#0e1322", "#1c2740", "#33425f"], SHUT_DAY: Sky3 = ["#344a63", "#526c88", "#7f98b0"], SNOW_DAY: Sky3 = ["#45607f", "#6c8aaa", "#9fb8cf"], STORM: Sky3 = ["#15152b", "#2b2a4d", "#4b4771"];
const each = (make: (i: 0 | 1 | 2) => string): Sky3 => [make(0), make(1), make(2)];
export function clearSky(high: number): Sky3 {
  let i = 0;
  while (i < STEPS.length - 2 && high > STEPS[i + 1]![0]) i++;
  const [a, b] = [STEPS[i]!, STEPS[i + 1]!];
  return each((j) => mix(a[1][j], b[1][j], (high - a[0]) / (b[0] - a[0])));
}

// ── the weather ──────────────────────────────────────────────────────────

interface Falls { cloud: number; rain: number; snow: number; fog: boolean; storm: boolean; wind: boolean; heavy: boolean }
const falls = (state: string | undefined): Falls => {
  const is = (...list: string[]) => list.includes(state ?? "");
  return { cloud: is("sunny", "clear-night", "windy") ? 0 : is("partlycloudy", "windy-variant") ? 0.4 : is("cloudy", "fog", "rainy", "pouring", "snowy", "snowy-rainy", "hail", "lightning", "lightning-rainy") ? 1 : 0.3, rain: is("rainy", "pouring", "hail", "lightning-rainy", "snowy-rainy") ? 1 : 0, snow: is("snowy", "snowy-rainy") ? 1 : 0, fog: is("fog"), storm: is("lightning", "lightning-rainy"), wind: is("windy", "windy-variant"), heavy: is("pouring", "lightning-rainy") };
};
interface Hour { deg: number; state: string | undefined }
export interface Mark { title: string; when: string; x: number }
/** The lowest and the highest of the hours, each under its own hour and clear of
 * the other. */
export function marksOf(hours: readonly { deg: number; at: Date }[], x: (i: number) => number, side: number, width: number, size: number, gap: number): Mark[] {
  const all = hours.map((one) => one.deg), low = all.indexOf(Math.min(...all)), high = all.indexOf(Math.max(...all));
  if (Math.round(all[low]!) === Math.round(all[high]!)) return [];
  const marks = ([["Low", low], ["High", high]] as const).map(([word, i]) => ({ title: `${word} ${Math.round(all[i]!)}°`, when: i === 0 ? "Now" : hourWords(hours[i]!.at.getHours()), x: x(i) })).sort((a, b) => a.x - b.x);
  const half = (one: Mark) => Math.max(wide(one.title, size), wide(one.when, size)) / 2, [a, b] = [marks[0]!, marks[1]!], [first, last] = [half(a), half(b)];
  a.x = clamp(a.x, side + first, width - side - last * 2 - gap - first);
  b.x = clamp(b.x, a.x + first + gap + last, width - side - last);
  return [a, b];
}

const SPAN = 14;
const weather: LiveStill = (t) => {
  const b = t.box, w = b.watch, now = new Date(), s = weatherOf(t.entity, t.role("temperature")[0], t.state("sun.sun"), now), side = pick(b, 16, 11);
  const start = t.sample ? 21.7 : hourNow(now), sun = t.sample ? { sr: 7.25, ss: 16.63 } : sunHours(t.state("sun.sun"));
  // Only what the home says of the hours to come is drawn as a line.
  const known = t.sample ? [28, 26, 25, 24, 23, 22, 22, 22, 23, 25, 28, 31, 33, 35, 36].map((deg, i) => ({ deg, at: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21 + i), state: i > 4 && i < 9 ? "snowy" : i > 9 ? "partlycloudy" : "clear-night" })) : (aheadOf(t, "hourly", now) ?? []).slice(0, SPAN + 1).flatMap((one) => (one.high === undefined ? [] : [{ deg: one.high, at: one.at, state: one.condition }]));
  const hours: Hour[] = known.map((one, i) => (i === 0 && !t.sample ? { deg: s.deg ?? one.deg, state: t.entity?.state } : one)), has = hours.length > 3, is = falls(t.sample ? "clear-night" : t.entity?.state), gone = !t.sample && s.gone;
  const g = growth(b, 361, 283), pen = w ? 0.6 : g, k = w ? 1 : Math.min(1.3, g), size = w ? 43 : 80 * Math.min(1.5, g), foot0 = w ? 41 : 24 + size * 0.727;
  const high = Math.min(start - sun.sr, sun.ss - start), light = clamp((high + 0.8) / 2, 0, 1), shut = clamp((is.cloud - 0.5) / 0.4, 0, 1);
  const colors = gone ? (["#2c2d32", "#232429", "#1b1c20"] as Sky3) : each((j) => { const gray = mix(SHUT_NIGHT[j], is.snow > 0 ? SNOW_DAY[j] : SHUT_DAY[j], light); return mix(clearSky(high)[j], is.storm ? mix(gray, STORM[j], 0.8) : gray, shut); });
  const x0 = w ? 18 : 32 * g, top = w ? 68 : Math.max(foot0 + 56 * pen, b.h * 0.52), low = b.h - (w ? 30 : 64 * k), bank = w ? 54 : foot0 + 34 * pen, n = hours.length - 1, X = (i: number) => x0 + ((b.w - x0) * i) / Math.max(1, n);
  const degs = hours.map((one) => one.deg), [min, max] = [Math.min(...degs), Math.max(...degs)], room = Math.max(s.celsius ? 5 : 9, max - min), Y = (v: number) => low + (top - low) * clamp((v - (max + min) / 2) / room + 0.5, 0, 1), y = (i: number) => Y(ease(degs, i)), at = (x: number) => clamp(((x - x0) / (b.w - x0)) * n, 0, n), stateAt = (x: number) => falls(hours[Math.round(at(x))]?.state);
  const id = artId("sky"), roll = dice(8), defs: string[] = [lg(`${id}k`, [0, colors[0]], [0.5, colors[1]], [1, colors[2]])], art: string[] = [`<rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}k)"/>`];
  const free = (x: number) => (has ? Math.max(...[-34, 0, 34].map((d) => stateAt(x + d * pen).cloud)) : is.cloud), disc = [0.7, 0.62, 0.8, 0.54].map((p) => p * b.w).sort((p, q) => free(p) - free(q) || 0)[0]!, dy = has ? bank + (w ? 0 : 4 * pen) : b.h * 0.5;
  if (!gone && high < 0 && is.cloud < 0.7) art.push(times(w ? 34 : 72, () => { const [x, sy, r, o] = [roll(0.01, 0.99) * b.w, roll(0.02, 0.6) * b.h, roll(0.6, 1.3) * Math.max(0.8, pen), roll(0.25, 0.85)]; return Math.hypot(x - disc, sy - dy) < 30 * pen || (sy < foot0 + 5 && x < b.w * 0.46) || (sy < 64 * k && x > b.w * 0.5) ? "" : `<circle cx="${f(x)}" cy="${f(sy)}" r="${r.toFixed(2)}" fill="#fff" opacity="${o.toFixed(2)}"/>`; }).join(""));
  if (!gone && is.cloud < 0.62) {
    const day = high > -0.6, r = (day ? 20 : 17) * pen, warm = mix("#ffe08a", "#ffb56b", clamp(1 - high / 2.4, 0, 1)), glow = day ? warm : "#9fc0ff";
    defs.push(rg(`${id}g`, f(disc), f(dy), f(r * 5), [0, glow, day ? 0.62 : 0.36], [0.4, glow, day ? 0.2 : 0.12], [1, glow, 0]), lg(`${id}o`, [0, day ? "#fff6d2" : "#fffdf4"], [1, day ? warm : "#dfe3ee"]));
    // The moon of tonight, the side that is lit.
    const turn = ((((now.getTime() / 86_400_000 - 10_962.76) / 29.530_588) % 1) + 1) % 1, wax = turn < 0.5, bend = Math.cos((clamp((wax ? turn : 1 - turn) * 360, 15, 165) * Math.PI) / 180) * r;
    art.push(`<circle cx="${f(disc)}" cy="${f(dy)}" r="${f(r * 5)}" fill="url(#${id}g)"/>`, day ? `<circle cx="${f(disc)}" cy="${f(dy)}" r="${f(r)}" fill="url(#${id}o)"/>` : `<circle cx="${f(disc)}" cy="${f(dy)}" r="${f(r)}" fill="#8ea6d8" opacity=".26"/><path d="M${f(disc)} ${f(dy - r)}A${f(r)} ${f(r)} 0 0 ${wax ? 1 : 0} ${f(disc)} ${f(dy + r)}A${f(Math.max(0.1, Math.abs(bend)))} ${f(r)} 0 0 ${bend > 0 === wax ? 0 : 1} ${f(disc)} ${f(dy - r)}z" fill="url(#${id}o)"/>`);
  }
  if (is.wind) art.push(streaks(`${id}w`, { x: 0, y: foot0 + 6 * pen, w: b.w, h: 70 * pen }, 0.8, pen, 0.75, () => 0));
  if (is.cloud > 0.2 && is.cloud < 0.62 && !gone) { const [cw, ch, cx, cy] = [86 * pen, 42 * pen, disc - 28 * pen, dy - 6 * pen]; defs.push(lg(`${id}c`, [0, mix("#8fa3cc", "#ffffff", light)], [1, mix("#54689a", "#cfe3f6", light)])); art.push(`<g fill="url(#${id}c)"><rect x="${f(cx)}" y="${f(cy + ch * 0.5)}" width="${f(cw)}" height="${f(ch * 0.5)}" rx="${f(ch * 0.25)}"/><circle cx="${f(cx + cw * 0.13 + ch * 0.33)}" cy="${f(cy + ch * 0.57)}" r="${f(ch * 0.33)}"/><circle cx="${f(cx + cw * 0.36 + ch * 0.47)}" cy="${f(cy + ch * 0.47)}" r="${f(ch * 0.47)}"/></g>`); }
  // A bank of cloud over the hours that have one, and what falls from it.
  defs.push(`<filter id="${id}b" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="${f(6 * pen)}"/></filter>`);
  const spells: { from: number; to: number; is: Falls }[] = has ? [] : is.cloud >= 0.62 && !gone ? [{ from: -30, to: b.w + 30, is }] : [];
  if (has) for (let i = 0; i <= n; i++) { const one = falls(hours[i]!.state); if (one.cloud < 0.75) continue; const last = spells[spells.length - 1], [from, to] = [i === 0 ? -30 : X(i - 0.4), i === n ? b.w + 30 : X(i + 0.6)]; if (last !== undefined && last.to >= from - 2) { last.to = to; if (one.storm || one.rain + one.snow > last.is.rain + last.is.snow) last.is = one; } else spells.push({ from, to, is: one }); }
  for (const one of spells) {
    const color = mix(mix("#93a6d2", "#e6eef6", light), "#4e4c76", one.is.storm ? 0.45 : one.is.heavy ? 0.2 : 0), long = Math.max(24 * pen, one.to - one.from), r = dice(5), puffs: string[] = [];
    if (one.is.fog) { art.push(`<g filter="url(#${id}b)" fill="#fff" opacity=".46">${([[0, 0.72], [0.12, 1], [0, 0.86], [0.2, 0.94]] as const).map(([p, q], i) => `<ellipse cx="${f(one.from + long * (p + q) / 2)}" cy="${f(bank + (i * 19 - 2) * pen)}" rx="${f(long * (q - p) / 2)}" ry="${f(12 * pen)}"/>`).join("")}</g>`); continue; }
    for (let x = one.from + 10 * pen; x < one.to - 6 * pen; x += r(13, 24) * pen) { const [pw, ph] = [r(34, 66) * pen, r(16, 27) * pen], edge = clamp(Math.min(x - one.from, one.to - x) / Math.min(80 * pen, long * 0.45), 0.2, 1); puffs.push(`<ellipse cx="${f(x)}" cy="${f(bank - ph * 0.22 * edge)}" rx="${f(pw / 2)}" ry="${f((ph / 2) * edge)}" opacity=".42"/>`); }
    art.push(`<g filter="url(#${id}b)" fill="${color}"><ellipse cx="${f((one.from + one.to) / 2)}" cy="${f(bank)}" rx="${f(long / 2)}" ry="${f(15 * pen)}" opacity=".5"/>${puffs.join("")}</g>`);
    if (one.is.storm) { const bx = clamp((one.from + one.to) / 2, x0 + 32 * pen, b.w - 26 * pen); defs.push(lg(`${id}z`, [0, "#ffe9a0"], [1, "#ffb52e"])); art.push(`<path transform="translate(${f(bx)} ${f(bank + 4 * pen)}) scale(${pen.toFixed(2)})" d="M5 0L-12 25H-1L-7 46L14 17H3L10 0z" fill="url(#${id}z)"/>`); }
  }
  const drop = dice(31);
  art.push(times(Math.round((b.w / pen) * 0.95), () => { const [x, part, sz, br] = [drop() * b.w, drop(), drop(), drop()], here = has ? stateAt(x) : is; if (gone || (x < x0 && !(is.rain || is.snow)) || here.rain + here.snow === 0) return ""; const ty = bank + 4 * pen, end = has ? y(at(x)) - 2 : b.h * (w ? 0.78 : 0.86), py = ty + (end - ty) * part; if (here.snow > 0 && (here.rain === 0 || br > 0.5)) return `<circle cx="${f(x)}" cy="${f(py)}" r="${f((0.7 + 1.3 * sz) * Math.max(0.7, pen))}" fill="#fff" opacity="${(0.4 + 0.55 * br).toFixed(2)}"/>`; const l = (here.heavy ? 17 : 12) * pen; return py + l > end || (!here.heavy && sz < 0.34) ? "" : `<path d="M${f(x)} ${f(py)}l${f(-l * 0.32)} ${f(l)}" stroke="#bfdcff" stroke-width="${f(1.7 * Math.max(0.7, pen))}" stroke-linecap="round" opacity="${(0.45 + 0.45 * br).toFixed(2)}"/>`; }).join(""));
  if (has && !gone) {
    const path = times(61, (i) => `${i === 0 ? "M" : "L"}${f(X((i * n) / 60))} ${f(y((i * n) / 60))}`).join(""), lw = w ? 2.6 : 3.6 * Math.min(1.4, g);
    defs.push(`<linearGradient id="${id}h" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(top)}" y2="${f(b.h)}"><stop stop-color="${mix(colors[2], "#ffffff", 0.12)}" stop-opacity=".72"/><stop offset=".5" stop-color="${mix(colors[1], colors[2], 0.25)}" stop-opacity=".8"/><stop offset="1" stop-color="${mix(colors[0], colors[1], 0.35)}" stop-opacity=".95"/></linearGradient><linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(top)}" y2="${f(low)}"><stop stop-color="#ffd08a"/><stop offset=".5" stop-color="#eef2ff"/><stop offset="1" stop-color="#9ccfff"/></linearGradient>`);
    art.push(`<path d="${path}V${f(b.h)}H0V${f(y(0))}z" fill="url(#${id}h)"/><path d="M0 ${f(y(0))}H${f(x0)}" stroke="#fff" stroke-opacity=".35" stroke-width="${f(lw)}"/><path d="${path}" fill="none" stroke="url(#${id}l)" stroke-width="${f(lw)}" stroke-linecap="round" stroke-linejoin="round"/>${dotNow(x0, y(0), w ? 4.6 : 6.6 * Math.min(1.4, g), "#7db4ff")}`);
  }
  const deg = t.sample ? "28°" : s.deg === undefined ? "" : `${Math.round(s.deg)}°`, small = w ? 12 : 13.5 * k, beside = b.w - side * 2 - wide(deg, size) - pick(b, 12, 6), away = !t.sample && isElsewhere(t), marks = has && !gone ? marksOf(hours.map((one, i) => ({ deg: one.deg, at: known[i]!.at })), X, side, b.w, small, pick(b, 18, 10)) : [];
  const [name, note] = t.sample ? ["Clear", "Snow by 2 AM"] : gone ? [t.name, "Offline"] : away ? [t.name, s.words] : [s.words, s.fact];
  return { body: html`${sheet(b, `<defs>${defs.join("")}</defs>${art.join("")}`)}${page(b,
    words(deg, { size, x: side - size * 0.03, y: foot0, room: b.w }),
    words(name, { size: w ? 14 : 17 * k, x: b.w - side, y: w ? 21 : 36 * k, side: "end", room: beside }),
    words(note, { size: w ? 12 : 14.5 * k, x: b.w - side, y: w ? 36 : 57 * k, side: "end", room: beside, color: "#d3e8ff" }),
    ...marks.flatMap((one) => [words(one.title, { size: small, x: one.x, y: b.h - (w ? 9 : 30 * k), side: "middle", room: 200 }), w ? nothing : words(one.when, { size: 12.5 * k, x: one.x, y: b.h - 13 * k, side: "middle", room: 200, weight: 500, color: "#ffffffd6" })]))}` };
};

// ── the calendar ─────────────────────────────────────────────────────────

/** How high the way of the sun is over an hour of the line, 0 to 1. */
export function sunWay(seg: Agenda["seg"], hour: number): number {
  const part = ([a, z]: readonly [number, number]) => clamp((hour - a) / Math.max(0.1, z - a), 0, 1), [first, second] = [seg[0]!, seg[1]];
  if (second === undefined) return Math.sin(Math.PI * (0.1 + 0.84 * part(first)));
  return hour <= first[1] ? 0.42 * (1 - part(first) ** 1.6) : hour < second[0] ? 0 : Math.sin(Math.PI * 0.88 * part(second));
}
const planOf = (one: LiveEvent, midnight: number, i: number): Plan => ({ from: (one.start.getTime() - midnight) / 3_600_000, to: (one.end.getTime() - midnight) / 3_600_000, name: one.title, place: one.place.split(/[,\n]/)[0]!.trim(), color: COLORS[i % COLORS.length]!, allDay: one.allDay });

const calendar: LiveStill = (t) => {
  const b = t.box, w = b.watch, now = new Date(), side = pick(b, 16, 11), all = t.sample ? [] : [...(t.entity === undefined ? [] : [t.entity]), ...t.role("calendars").filter((one) => one.entity_id !== t.entity?.entity_id)], gone = !t.sample && all.every(isGone), live = all.filter((one) => !isGone(one)).map((one) => one.entity_id);
  const told = t.sample || live.length === 0 ? undefined : t.answers.events(live, 2), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const D = t.sample ? SAMPLE_AGENDA : agendaOf(told === undefined ? plansOf(all, now) : told.map((one) => planOf(one, midnight, live.indexOf(one.calendar))), hourNow(now)), at = D.plans.findIndex((one) => one.to > D.now && !(one.allDay && D.plans.some((x) => !x.allDay && x.to > D.now && x.from < 24))), next = at < 0 ? undefined : D.plans[at];
  t.answers.ages();
  const g = growth(b, 361, 251), pen = w ? 0.6 : g, k = w ? 1 : Math.min(1.35, g), figure = w ? 40 : 76 * Math.min(1.5, g), foot = (w ? 10 : 22) + figure * 0.727, land = b.h - (w ? 23 : 50 * Math.min(1.35, g)), top = foot + (w ? 9 : 18 * Math.min(1.4, g));
  const X = (h: number) => b.w * alongDay(D.seg, h), Y = (h: number) => land - (land - top) * sunWay(D.seg, h), hours = (from: number, to: number) => [...new Set([from, ...D.seg.flatMap(([p, q]) => [...times(Math.ceil((q - p) / 0.25), (i) => p + i * 0.25), q]).filter((h) => h > from && h < to), to])], path = (from: number, to: number) => hours(from, to).map((h, i) => `${i === 0 ? "M" : "L"}${f(X(h))} ${f(Y(h))}`).join("");
  const [first, last] = [D.seg[0]![0], D.seg[D.seg.length - 1]![1]], hour = D.now % 24, sun = 6 * Math.sin((Math.PI * (hour - 6.5)) / 12.5) * (hour < 6.5 || hour > 19 ? 2 : 1), sky = clearSky(clamp(sun, -3, 3)), light = clamp((sun + 0.8) / 2, 0, 1), id = artId("day"), [nx, ny] = [X(D.now), Y(D.now)];
  const drawnPlans = D.plans.filter((one) => !one.allDay && one.from < 48 && one.to > first), block = (one: Plan, fill: string, o: number) => { const x = X(Math.max(first, one.from)); return `<rect x="${f(x)}" width="${f(Math.max(w ? 4 : 6 * pen, X(one.to) - x - 1))}" height="${f(land)}" fill="${fill}" opacity="${o}" clip-path="url(#${id}u)"/>`; }, shade = (name: string, a: string, z: string, o: number, p: number) => `<linearGradient id="${id}${name}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(top)}" y2="${f(land)}"><stop stop-color="${a}" stop-opacity="${o}"/><stop offset="1" stop-color="${z}" stop-opacity="${p}"/></linearGradient>`;
  const lw = w ? 2.4 : 3.2 * Math.min(1.4, pen), dead = gone && next === undefined;
  const drawn = dead ? "" : `<defs>${lg(`${id}k`, [0, sky[0]], [0.5, sky[1]], [1, sky[2]])}${rg(`${id}s`, f(nx), f(ny), f(170 * pen), [0, "#ffdf9c", 0.5 * light + 0.12], [1, "#ffd98a", 0])}${shade("a", "#fff", "#fff", 0.2, 0.1)}${shade("w", "#fff", "#fff", 0.86, 0.42)}${shade("g", "#ffcf66", "#ff9f3c", 1, 1)}<clipPath id="${id}u"><path d="${path(first, last)}V${f(land)}H0z"/></clipPath></defs><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}k)"/><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}s)"/><path d="${path(first, last)}V${f(land)}H0z" fill="url(#${id}a)"/>${drawnPlans.filter((one) => one !== next).map((one) => block(one, `url(#${id}w)`, one.to <= D.now ? 0.28 : 1)).join("")}${next !== undefined && drawnPlans.includes(next) ? block(next, `url(#${id}g)`, 1) : ""}<rect y="${f(land)}" width="${f(b.w)}" height="${f(b.h - land)}" fill="${mix(sky[0], "#04102e", 0.35)}"/><g fill="none" stroke-width="${f(lw)}" stroke-linecap="round" stroke-linejoin="round"><path d="${path(D.now, last)}" stroke="#fff" stroke-opacity=".66"/><path d="${path(first, D.now)}" stroke="#ffd98a"/></g>${dotNow(nx, ny, w ? 4.6 : 6.8 * Math.min(1.4, pen), "#ffbf47")}`;
  const back = html`${ground(dead ? CALM : sky[0])}${sheet(b, drawn)}`, gold = "#ffd98a", clock = (h: number) => clockWords(new Date(midnight + h * 3_600_000));
  if (next === undefined) return { body: html`${back}${page(b, words(gone ? t.name : "Nothing planned", { size: w ? 17 : 28 * k, x: side, y: w ? 25 : 42 * k, room: b.w - side * 2 }), words(gone ? "Offline" : D.plans.length > 0 ? "All done for today" : "Free", { size: w ? 12 : 15 * k, x: side, y: w ? 42 : 66 * k, room: b.w - side * 2, color: gold }))}` };
  const when = planWhen(next, D.now), soon = /^in (\S+) (.+)$/.exec(when), time = !next.allDay && next.from < 48 && when !== "Now" ? clock(next.from).split(" ") : [when], [number, unit] = soon !== null ? [soon[1]!, soon[2]!] : [time[0]!, time.slice(1).join(" ")], isTime = number.includes(":"), size = isTime ? figure * (w ? 0.75 : 0.72) : when.length > 4 && soon === null ? figure * 0.62 : figure, tail = unit === "" ? "" : `\u2009${unit}`;
  const beside = b.w - side * 2 - wide(number, size) - (tail === "" ? 0 : wide(tail, size * 0.5)) - pick(b, 14, 7), second = when === "Now" ? `Until ${clock(next.to)}` : soon !== null ? [`At ${clock(next.from)}`, clock(next.from)] : next.from >= 24 && next.from < 48 && !next.allDay ? "Tomorrow" : next.place !== "" ? next.place : next.from < 24 ? "Today" : next.allDay ? "All day" : clock(next.from % 24);
  // The time of the next one, then the ones after it, each under its own place.
  const labels: { time: string; name: string; x: number; end: boolean; gold: boolean }[] = [], ts = w ? 12 : 14 * k, ns = 12.5 * k;
  let free = side;
  for (const one of D.plans.slice(at)) {
    if (!drawnPlans.includes(one) || labels.length > 2) continue;
    const isNext = one === next, words1 = clock(one.from), name = isNext || w ? "" : one.name, want = Math.max(wide(words1, ts), name === "" ? 0 : Math.min(120 * k, wide(name, ns))), x = Math.max(side, X(one.from)), most = b.w - side - want;
    if (x >= free && x <= most) { labels.push({ time: words1, name, x, end: false, gold: isNext }); free = x + want + pick(b, 14, 9); } else if (x > most && most >= free) { labels.push({ time: words1, name, x: b.w - side, end: true, gold: isNext }); break; } else if (isNext) { labels.push({ time: words1, name, x: Math.min(x, most), end: false, gold: true }); free = Math.min(x, most) + want + pick(b, 14, 9); }
  }
  return { body: html`${back}${page(b,
    words(number, { size, x: side - size * 0.03, y: foot, room: b.w - side * 2, unit: tail }),
    words(next.name, { size: w ? 14 : 17 * k, x: b.w - side, y: w ? 21 : 34 * k, side: "end", room: beside }),
    words(second, { size: w ? 12 : 14.5 * k, x: b.w - side, y: w ? 36 : 55 * k, side: "end", room: beside, color: gold }),
    ...labels.flatMap((one) => [words(one.time, { size: ts, x: one.x, y: land + (w ? 15.5 : (one.name === "" ? 30 : 21) * k), side: one.end ? "end" : "start", room: 130 * k, color: one.gold ? gold : "#fff" }), words(one.name, { size: ns, x: one.x, y: land + 38 * k, side: one.end ? "end" : "start", room: Math.min(126 * k, one.end ? 126 * k : b.w - side - one.x), weight: 500, color: "#ffffffe6" })]))}` };
};

// ── the grill ────────────────────────────────────────────────────────────

const probeSays = (p: Probe): string[] => (p.heat === undefined ? [NO_READING, "Lost"] : isDone(p) ? ["Done"] : p.minutes !== undefined ? [timeWords(p.minutes)] : p.target === undefined ? ["No target", ""] : ["Not known yet", ""]);
/** A name for a narrow column: what tells "Smoker Probe 1" from "Smoker Probe 2"
 * is at its end. */
export function probeNames(name: string): string[] {
  const all = name.split(" "), last = all[all.length - 1]!;
  return all.length < 2 ? [name] : /^\d+$/.test(last) ? [name, all.slice(-2).join(" "), `No. ${last}`, last] : [name, all[0]!];
}
/** "Chicken is done", "Ribs in 40 min", "Brisket is next", then in fewer words. */
export function grillNext(probes: readonly Probe[]): string[] {
  const read = probes.filter((one) => one.heat !== undefined), done = read.filter(isDone);
  if (read.length === 0) return ["No probes in"];
  if (done.length > 1) return [`${done.length} are done`];
  if (done.length === 1) return [`${done[0]!.name} is done`, `${done[0]!.name} done`, "Done"];
  const next = [...read].filter((one) => one.target !== undefined).sort((a, b) => (a.minutes ?? 1e6) - (b.minutes ?? 1e6) || farOf(b) - farOf(a))[0];
  return next === undefined ? [] : next.minutes !== undefined ? [`${next.name} in ${timeWords(next.minutes)}`, `Ready in ${timeWords(next.minutes)}`, `In ${timeWords(next.minutes)}`] : read.length > 1 ? [`${next.name} is next`] : [];
}

const grill: LiveStill = (t) => {
  const b: LiveBox = t.box, w = b.watch, s = grillOf(t), side = pick(b, 16, 11), food = s.on && s.probes.some((one) => one.heat !== undefined), hot = s.on && (food || s.pit !== undefined);
  const g = growth(b, 361, 283), pen = w ? 0.62 : g, k = w ? 1 : Math.min(1.35, g), figure = w ? 40 : 76 * Math.min(1.5, g), foot = (w ? 10 : 22) + figure * 0.727, line = foot + (w ? 27 : 46 * k), low = Math.max(line + 12, b.h - (w ? 52 : 84 * k)), id = artId("grill"), Y = (v: number) => low - (low - line) * clamp(v, 0, 1);
  const done = s.probes.some(isDone), next = grillNext(s.probes), first = done ? undefined : [...s.probes].filter((one) => one.heat !== undefined && one.target !== undefined).sort((a, c) => (a.minutes ?? 1e6) - (c.minutes ?? 1e6) || farOf(c) - farOf(a))[0], n = s.probes.length, cw = b.w / Math.max(1, n);
  const cols = food ? s.probes.map((one, i) => {
    if (one.heat === undefined) return "";
    const x = i * cw, dx = x + cw * 0.62, aim = one.target !== undefined, y = aim ? Y(farOf(one)) : low, burns = isDone(one) || one === first, end = aim ? line : y, lw = w ? 2.2 : 3.2 * Math.min(1.4, pen), r = w ? 3.6 : 5.4 * Math.min(1.4, pen);
    // A still reads no past: it is as high as it is now.
    return `<linearGradient id="${id}m${i}" gradientUnits="userSpaceOnUse" x1="${f(dx)}" x2="${f(x + cw)}" y1="0" y2="0"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${id}k${i}" maskUnits="userSpaceOnUse" x="${f(x)}" y="0" width="${f(cw)}" height="${f(b.h)}"><rect x="${f(x)}" width="${f(cw)}" height="${f(b.h)}" fill="url(#${id}m${i})"/></mask><path d="M${f(x)} ${f(b.h)}V${f(y)}H${f(dx)}L${f(x + cw)} ${f(end)}V${f(b.h)}z" fill="url(#${id}f)" mask="url(#${id}k${i})" opacity="${burns ? 1 : 0.62}"/>${aim && !isDone(one) ? `<path d="M${f(dx)} ${f(y)}L${f(x + cw)} ${f(end)}" stroke="${burns ? "#ffd58a" : "#ffb98a"}" stroke-width="${f(lw * 0.7)}" stroke-linecap="round" stroke-dasharray="0.1 ${w ? 4 : 5}"/>` : ""}<path d="M${f(x)} ${f(y)}H${f(dx)}" stroke="${mix("#ff6a33", "#fff0c0", farOf(one))}" stroke-width="${f(lw)}"/>${burns ? dotNow(dx, y, r * 1.15, isDone(one) ? "#3bb56c" : "#ff8a2e") : `<circle cx="${f(dx)}" cy="${f(y)}" r="${f(r * 1.2)}" fill="#e8602c"/><circle cx="${f(dx)}" cy="${f(y)}" r="${f(r * 0.75)}" fill="#fff"/>`}`;
  }).join("") : "";
  const drawn = !hot ? "" : `<defs><linearGradient id="${id}b" x2=".35" y2="1"><stop stop-color="#4b1c12"/><stop offset=".5" stop-color="#2c1311"/><stop offset="1" stop-color="#1b0e10"/></linearGradient>${rg(`${id}g`, f(b.w * 0.6), f(b.h + 10), f(b.w * 0.7), [0, "#ff6a26", 0.5], [1, "#ff5a20", 0])}<linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(line)}" y2="${f(b.h)}"><stop stop-color="#ffc04a"/><stop offset=".28" stop-color="#ff7d2e"/><stop offset=".62" stop-color="#c93c1a"/><stop offset="1" stop-color="#7d1d12"/></linearGradient></defs><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}b)"/><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}g)"/>${cols}${s.probes.some((one) => one.heat !== undefined && one.target !== undefined) && food ? `<path d="M0 ${f(line)}H${f(b.w)}" stroke="#ffe3c4" stroke-opacity=".6" stroke-width="${w ? 1.4 : 1.8}" stroke-linecap="round" stroke-dasharray="0.1 ${w ? 4 : 5}"/>` : ""}`;
  const big = !s.on ? "Off" : s.pit === undefined ? "" : heatWords(s.pit), size = s.on ? figure : figure * 0.8, beside = b.w - side * 2 - wide(big, size) - pick(b, 14, 7), tone = done ? "#9bf0b8" : "#ffdf9a", nx = w ? (n > 3 ? 17 : 20) : (n === 1 ? 44 : n === 2 ? 36 : 27) * k, base = b.h - (w ? 8 : 13 * k), step = w ? 13 : 17 * k, pad = n === 1 ? side : w ? (cw > 60 ? 9 : 4) : 13, room = cw - pad - pick(b, 5, 0);
  return { body: html`${ground(hot ? "#2c1311" : CALM)}${sheet(b, drawn)}${page(b,
    ...(big === "" ? [words(s.name, { size: w ? 19 : 30 * k, x: side, y: w ? 25 : 46 * k, room: b.w - side * 2 }), words(next, { size: w ? 12 : 15 * k, x: side, y: w ? 41 : 69 * k, room: b.w - side * 2, color: tone })] : [words(big, { size, x: side - size * 0.03, y: foot, room: b.w - side * 2 }), words(s.name, { size: w ? 14 : 17 * k, x: b.w - side, y: w ? 21 : 34 * k, side: "end", room: beside }), s.on ? words(next, { size: w ? 12 : 14.5 * k, x: b.w - side, y: w ? 36 : 55 * k, side: "end", room: beside, color: tone }) : nothing]),
    ...(food ? s.probes.flatMap((one, i) => { const x = i * cw + pad; return [
      one.target !== undefined && one.heat !== undefined ? words(w ? heatWords(one.target) : [`Ready ${heatWords(one.target)}`, heatWords(one.target)], { size: w ? 12 : 12.5 * k, x, y: line - (w ? 10 : 17 * k), room, weight: 500, color: "#ffe3c4f2" }) : nothing,
      words(one.heat === undefined ? "?" : heatWords(one.heat), { size: nx, x: x - nx * 0.03, y: base - step * 2, room: room + 4, color: one.heat === undefined ? "#ffffff99" : "#fff" }),
      words(probeNames(one.name), { size: w ? 12 : 14.5 * k, x, y: base - step, room }),
      words(probeSays(one), { size: w ? 12 : 13 * k, x, y: base, room, weight: 500, color: isDone(one) ? "#9bf0b8" : one === first ? "#ffdf9a" : "#ffffffd6" }),
    ]; }) : []))}` };
};

giveTall("weather", weather);
giveTall("calendar", calendar);
giveTall("grill", grill);
