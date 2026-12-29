// The stills of the Modern looks for plants, the pool, the wind, bins and lost things (59).
// They come when a tile first wants one (`looks/index.ts`), so nothing in the
// first load may import this file. It brings the tall weather, calendar and
// grill with it (`grounds-tall.ts`).

import { liveDoneKey } from "../../live-answers.js";
import { type LiveEntity, liveHasWord, liveRole } from "../../live-tiles.js";
import { bareName, firstNumber } from "../around.js";
import { type Bin, binWhen, nextBins } from "../days-dates.js";
import { type Plant, plantsOf, poolWords } from "../things-water.js";
import { digits, sinceWords, textOf } from "../words.js";
import "./grounds-tall.js";
import { CALM, type LiveDraw, type LiveFamily, type LiveStill, type TemplateResult, artId, clamp, dotNow, f, firstWord, ground, growth, html, isGone, isWide, lg, mix, nothing, numberOf, page, pick, round, sheet, streaks, times, wide, words } from "./grounds-kit.js";
import { friendly, tagIcon } from "./people-kit.js";
import { tagRoom } from "./people-things.js";
import { wayOf } from "./sky-dials.js";
import { knots } from "./sky-kit.js";

// ── plants ───────────────────────────────────────────────────────────────

const AMBER = "#ffc46a";
const FERN = (() => {
  let d = "";
  [20, 29, 34, 35.5, 34.5, 32, 28, 23.5, 18.5, 13, 7.5].forEach((far, i) => {
    const y = 32 - i * 6.9;
    for (const s of [-1, 1]) d += `M0 ${f(y + 2)}Q${f(s * far * 0.55)} ${f(y + 0.6)} ${f(s * far)} ${f(y - 9)}Q${f(s * far * 0.42)} ${f(y - 7.4)} 0 ${f(y - 3.4)}z`;
  });
  return `${d}M-1.5 43V34H1.5V43z`;
})();
/** A fern, a round leaf and a pointed one: the outline, and its veins. */
const LEAF: readonly (readonly [string, string])[] = [
  [FERN, "M0 42V-38"],
  ["M0 34C-26 33-40 14-37-8-34-28-14-34 0-44 14-34 34-28 37-8 40 14 26 33 0 34z M-1.6 33h3.2V43h-3.2z", "M0 42V-38M0 24C-10 19-20 15-29 7M0 24C10 19 20 15 29 7M0 11C-10 6-20 2-32-6M0 11C10 6 20 2 32-6M0-3C-10-8-20-12-29-20M0-3C10-8 20-12 29-20M0-16C-10-21-20-25-20-33M0-16C10-21 20-25 20-33"],
  ["M0 36C-17 24-27 8-26-8-24-26-10-36 0-45 10-36 24-26 26-8 27 8 17 24 0 36z M-1.5 34h3V43h-3z", "M0 42V-39M0 25L-13 12M0 25L13 12M0 15L-18.500 2M0 15L18.500 2M0 5L-22-8M0 5L22-8M0-5L-22.500-18M0-5L22.500-18M0-15L-20-28M0-15L20-28M0-25L-13-38M0-25L13-38"],
];
/** A leaf as full from below as its soil is wet. */
function leaf(one: Plant, x: number, y: number, w: number, h: number): string {
  const id = artId("leaf"), k = Math.min(w / 78, h / 90), [outline, veins] = LEAF[one.leaves]!, level = clamp((one.wet ?? (one.dry ? 10 : one.gone ? 0 : 60)) / 100, 0, 1), [top, foot] = one.dry ? ["#ffcf70", "#ef8f34"] : ["#8fe07a", "#2f9e58"];
  return `<g transform="translate(${f(x + w / 2)} ${f(y + h - 44 * k)}) scale(${k.toFixed(3)})"><defs><clipPath id="${id}c"><rect x="-60" y="${f(43 - 88 * level)}" width="120" height="100"/></clipPath><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="-45" x2="0" y2="43"><stop stop-color="${top}"/><stop offset="1" stop-color="${foot}"/></linearGradient></defs><path d="${outline}" fill="${one.dry ? "#e88f34" : "#fff"}" opacity="${one.dry ? 0.3 : one.gone ? 0.1 : 0.16}"/>${level > 0 ? `<path d="${outline}" fill="url(#${id})" clip-path="url(#${id}c)"/>` : ""}<path d="${veins}" fill="none" stroke="#0f291c" stroke-opacity=".36" stroke-width="1.500" stroke-linecap="round"/></g>`;
}
const wetWords = (one: Plant): string => (one.gone ? "?" : one.wet === undefined ? (one.dry ? "Dry" : "Good") : `${Math.round(one.wet)}%`);
/** "Basil needs water", "2 need water", "All have water". */
export function thirstWords(all: readonly Plant[]): string {
  const dry = all.filter((one) => one.dry);
  if (dry.length === 1) return `${dry[0]!.name} needs water`;
  if (dry.length > 1) return `${dry.length} need water`;
  return all.some((one) => !one.gone) ? (all.length === 1 ? `${all[0]!.name} has water` : "All have water") : "No reading";
}
/** How many leaves stand where, as the app has it (`LivePlantBedsPlan`). */
export function bedsOf(b: Pick<LiveDraw["box"], "watch" | "w" | "h">, n: number): { one: boolean; title: boolean; strip: number; shown: number; columns: number; rows: number } {
  if (n <= 1 || b.w < pick(b, 240, 150)) return { one: true, title: false, strip: 0, shown: Math.min(1, n), columns: 1, rows: 1 };
  const title = b.h >= pick(b, 205, 100) || (!b.watch && b.h >= 145 && n > 4), few = n <= Math.max(1, Math.floor(b.w / pick(b, 68, 60)));
  const strip = title || few ? 0 : pick(b, 38, 26), across = Math.max(1, Math.floor((b.w - strip) / pick(b, 68, 54))), high = b.h - (title ? pick(b, 44, 24) : 0);
  const lines = n > Math.min(4, across) ? Math.max(1, Math.floor(high / pick(b, 98, 90))) : 1, shown = Math.min(n, lines * across), columns = Math.max(1, Math.ceil(shown / lines));
  return { one: false, title, strip, shown, columns, rows: Math.min(lines, Math.max(1, Math.ceil(shown / columns))) };
}
const SAMPLE_PLANTS: readonly Plant[] = [{ name: "Basil", wet: 16, dry: true, gone: false, leaves: 1 }, { name: "Fig", wet: 45, dry: false, gone: false, leaves: 2 }, { name: "Monstera", wet: 62, dry: false, gone: false, leaves: 0 }];

const plantbeds: LiveStill = (t) => {
  const b = t.box, w = b.watch, side = pick(b, 16, 11);
  const list = [...(t.entity === undefined ? [] : [t.entity]), ...t.role("plants").filter((one) => one.entity_id !== t.entity?.entity_id)];
  const under = Number(t.option("dry")) || 25, rank = (one: Plant) => (one.dry ? -1000 : 0) + (one.wet ?? (one.dry ? 0 : one.gone ? 200 : 100));
  const all = t.sample ? [...SAMPLE_PLANTS] : plantsOf(list, under, list.length, t.nameOf).shown.map((one, i) => ({ one, i })).sort((x, y) => rank(x.one) - rank(y.one) || x.i - y.i).map((x) => x.one);
  if (all.length === 0) {
    const z = pick(b, 64, 36);
    return { body: html`${sheet(b, leaf({ name: "", wet: undefined, dry: false, gone: true, leaves: 2 }, (b.w - z) / 2, b.h / 2 - z * 0.75, z, z))}${page(b, words("Pick your plants", { size: pick(b, 14.5, 13), x: b.w / 2, y: b.h / 2 + z * 0.25 + pick(b, 24, 16), side: "middle", room: b.w - 12 }))}` };
  }
  const plan = bedsOf(b, all.length), more = all.length - plan.shown;
  if (plan.one) {
    const p = all[0]!, k = growth(b, 176, 153), high = b.h - pick(b, 26, 16), size = w ? 27 : 40 * Math.min(1.6, k), value = p.dry ? "Dry" : wetWords(p), at = b.h - pick(b, 16, 10);
    const lw = Math.min(b.w * pick(b, 0.5, 0.52), high * 1.05, Math.max(b.w * 0.3, b.w - side - wide(value, size) - pick(b, 20, 12))), beside = Math.max(b.w - side - lw - pick(b, 14, 8), wide(value, size));
    const sub = all.filter((one) => one.dry).length > 1 || (!p.dry && more > 0) ? thirstWords(all) : p.dry ? "Needs water" : p.gone ? "No reading" : "Has water";
    return { body: html`${sheet(b, leaf(p, b.w - lw - pick(b, 8, 5), pick(b, 10, 5), lw, high))}${page(b,
      words(firstWord(p.name), { size: pick(b, 15, 13), x: side, y: pick(b, 30, 20), room: beside }),
      words(value, { size, x: side, y: at - pick(b, 22, 16), room: beside + pick(b, 14, 6), color: p.dry ? AMBER : p.gone ? "#ffffff80" : "#fff", least: 0.5 }),
      words(sub, { size: pick(b, 13, 12), x: side, y: at, room: w ? beside + 14 : (b.w - side * 2) * 0.72, weight: 500, color: "#ffffffd9" }))}` };
  }
  const head = plan.title ? pick(b, 44, 24) : pick(b, 6, 3), edge = pick(b, 8, 5), cw = (b.w - edge * 2 - plan.strip) / plan.columns, ch = (b.h - head - pick(b, 8, 3)) / plan.rows;
  const k = w ? 1 : clamp(Math.min(cw / 116, ch / 150), 1, 1.5), has = !w || ch >= 80, small = cw < 84, vs = w ? 14 : small ? 16 : 21 * k, ns = w ? 12 : small ? 12 : 13.5 * Math.min(1.3, k), foot = ch - pick(b, 8, 5);
  const lh = Math.max(12, foot - (has ? ns * 1.3 + vs * 1.1 : ns * 1.25) - pick(b, 5, 2)), lw = cw * (small || ch > 170 ? 0.84 : 0.74);
  const cells = all.slice(0, plan.shown).map((p, i) => {
    const row = Math.floor(i / plan.columns), inRow = Math.min(plan.columns, plan.shown - row * plan.columns);
    return { p, x: edge + ((plan.columns - inRow) / 2 + (i % plan.columns)) * cw, y: head + row * ch };
  });
  return { body: html`${sheet(b, cells.map((one) => leaf(one.p, one.x + (cw - lw) / 2, one.y + 2, lw, lh)).join(""))}${page(b,
    plan.title ? words(thirstWords(all), { size: pick(b, 17, 14), x: side, y: pick(b, 35, 21), room: b.w - side * 2 - (more > 0 ? 40 : 0), color: all[0]!.dry ? AMBER : "#fff" }) : nothing,
    more > 0 ? words(`+${more}`, { size: pick(b, 13, 12), x: b.w - side, y: plan.title ? pick(b, 35, 21) : b.h / 2 + 5, side: "end", room: 60, weight: 500, color: "#ffffffa8" }) : nothing,
    ...cells.flatMap(({ p, x, y }) => {
      const mid = x + cw / 2, both = p.dry && !w && vs > 17 && p.wet !== undefined;
      return [
        has ? words(p.dry ? "Dry" : wetWords(p), { size: vs, x: mid, y: y + foot - ns * 1.35, side: "middle", room: cw - 4, color: p.dry ? AMBER : p.gone ? "#ffffff80" : "#fff", ...(both ? { unit: ` ${wetWords(p)}` } : {}) }) : nothing,
        words(firstWord(p.name), { size: ns, x: mid, y: y + foot - 2, side: "middle", room: cw - pick(b, 5, 1), weight: 500, color: has ? "#ffffffe0" : p.dry ? AMBER : "#fff" }),
      ];
    }))}` };
};

// ── the pool ─────────────────────────────────────────────────────────────

const HEATS: ReadonlySet<string> = new Set(["climate", "water_heater"]);
const domain = (one: LiveEntity | undefined): string => one?.entity_id.split(".")[0] ?? "";
const warmth = (value: number): string => `${value > 45 ? Math.round(value) : digits(Math.round(value * 2) / 2)}°`;
const VALUES: readonly (readonly [string, string])[] = [["ph", "pH"], ["chlorine", "Chlorine"], ["orp", "ORP"], ["salt", "Salt"], ["alkalinity", "Alkalinity"]];
/** "pH 7.4", "Chlorine 1.8 ppm". */
function valuesOf(t: LiveDraw): string[] {
  const all = t.role("water").filter((one) => !isGone(one) && numberOf(one) !== undefined);
  return VALUES.flatMap(([word, name]) => {
    const one = all.find((own) => liveHasWord(`${friendly(own)} ${own.entity_id}`, [word]));
    if (one === undefined) return [];
    const unit = textOf(one, "unit_of_measurement") ?? "";
    return [name === "pH" ? `pH ${digits(numberOf(one)!)}` : `${name} ${digits(numberOf(one)!, 2)}${unit === "" ? "" : ` ${unit}`}`];
  });
}
/** A bent net of light on the floor of a pool, in one tile that repeats. */
const NET = "M0 18Q22 4 41 16T78 12Q96 26 118 14T160 20M0 52Q18 40 38 50T84 46Q104 60 126 48T160 54M0 86Q24 74 44 84T90 80Q108 94 130 82T160 88M41 16Q30 34 38 50Q50 66 44 84Q34 98 40 104M78 12Q92 30 84 46Q76 64 90 80Q98 94 88 104M118 14Q110 32 126 48Q138 64 130 82Q120 96 126 104M8 14Q14 32 6 48Q2 68 12 82Q18 94 8 104M40 0Q36 8 41 16M88 0Q82 6 78 12M126 0Q122 8 118 14M8 0Q12 8 8 14";

const poolnow: LiveStill = (t) => {
  const b = t.box, w = b.watch, own = t.entity, heater = HEATS.has(domain(own)) ? own : t.role("heater")[0], pump = t.role("pump")[0];
  // The tile's own thermometer first, then what the heater reads.
  const sensor = domain(own) === "sensor" ? own : undefined, known = firstNumber(sensor) ?? (isGone(heater) ? undefined : numberOf(heater, "current_temperature")) ?? firstNumber(...t.role("temperature").filter((one) => (textOf(one, "unit_of_measurement") ?? "").startsWith("°")));
  const now = t.sample ? 81 : known, celsius = !t.sample && (textOf(sensor, "unit_of_measurement") === "°C" || (numberOf(heater, "max_temp") ?? 100) < (heater?.entity_id.startsWith("water_heater.") === true ? 100 : 70));
  const off = !t.sample && (heater === undefined || isGone(heater) || heater.state === "off"), aim = off ? undefined : t.sample ? 84 : numberOf(heater, "temperature") ?? numberOf(heater, "target_temp_low");
  const long = t.sample ? "Heating to 84°" : heater === undefined || isGone(heater) ? "" : poolWords(heater, false), short = t.sample ? "To 84°" : heater === undefined || isGone(heater) ? "" : poolWords(heater, true);
  const works = /^(Heating|Cooling)/.test(long), pumpOn = t.sample || pump?.state === "on", pumpWords = t.sample ? "Pump is on" : pump === undefined ? "" : isGone(pump) ? "Pump does not answer" : pumpOn ? "Pump is on" : "Pump is off";
  const values = t.sample ? ["pH 7.4", "Chlorine 1.8 ppm"] : valuesOf(t), name = t.sample && t.own === undefined ? "Pool" : bareName(t.name, /\b(water )?(heater|temperature|thermostat)$/i);
  const big = isWide(b), tall = b.h >= pick(b, 200, 118), pen = w ? 0.7 : growth(b, big ? 361 : 175, big && tall ? 251 : 153), grown = Math.min(1.5, pen), k = w ? 1 : Math.min(1.3, pen);
  const size = w ? (tall ? 42 : big ? 34 : 28) : (tall ? 76 : big ? 58 : 40) * grown, foot0 = big ? (w ? 10 : tall ? 22 : 17) + size * 0.727 : (w ? (b.h >= 90 ? 23 : 19) : 28 * grown) + size * (w ? 0.84 : 0.9), button = w ? (tall ? 32 : 27) : (tall ? 44 : big ? 40 : 34) * Math.min(1.3, grown);
  const top = foot0 + (w ? 11 : tall ? 18 : 15), low = Math.max(top + 4, b.h - (w ? (tall ? 44 : 30) : tall ? 88 : big ? 57 : 46) * (w ? 1 : Math.min(1.2, grown)));
  const f0 = (v: number) => (celsius ? v * 1.8 + 32 : v), level = now === undefined ? 0.2 : clamp((f0(now) - 50) / 54, 0, 1), far = now === undefined || aim === undefined ? 0 : (aim - now) * (celsius ? 1.8 : 1);
  const way = Math.abs(far) < 0.5 ? 0 : Math.sign(far) * Math.min(1, 0.4 + Math.abs(far) / 14), hasWay = way !== 0 && (big || !w || b.h >= 90), span = low - top, step = span * 0.72 * Math.abs(way), under = low - (span - step) * level;
  const calm = low - span * (0.35 + 0.45 * level), [here, there] = !hasWay ? [calm, calm] : way > 0 ? [under, under - step] : [under - step, under], dot = b.w * (big ? 0.4 : 0.3), ring = b.w * (big ? 0.84 : 0.82), on = pumpOn || works;
  const y = (x: number) => { const p = clamp((x - dot) / Math.max(1, ring - dot), 0, 1); return here + (there - here) * p * p * (3 - 2 * p) + (hasWay ? 0 : 2.4 * pen * Math.sin(x / (26 * pen))); };
  const side = pick(b, 16, 11), hasPump = t.sample || pump !== undefined, foot = b.h - (w ? 9 : 15 * k), left = b.w - side * 2 - (hasPump ? button + 6 : 0), warm = now === undefined ? "?" : warmth(now), mint = "#8ff0e0";
  const flat = big && b.h < pick(b, 100, 66), beside = b.w - side * 2 - wide(warm, size) - pick(b, 12, 6) - (flat && hasPump ? button + 6 : 0), over = b.w - side - (flat && hasPump ? button + 6 : 0), id = artId("pool"), at = (from: number, to: number) => times(Math.ceil((to - from) / 5) + 1, (i) => Math.min(to, from + i * 5)).map((x, i) => `${i === 0 ? "M" : "L"}${f(x)} ${f(y(x))}`).join("");
  const lw = w ? 2.2 : 3 * Math.min(1.3, pen), r = w ? 3.4 : 5 * Math.min(1.3, pen), colors = on ? ["#1f7ae6", "#17a9d6", "#2fd0c0"] : ["#1c5c9c", "#1a6c98", "#1f7f92"], deep = Math.min(here, there);
  const drawn = now === undefined ? "" : `<defs><linearGradient id="${id}w" gradientUnits="userSpaceOnUse" x2="${f(b.w)}" y2="0">${colors.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")}</linearGradient><linearGradient id="${id}d" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${f(deep)}" y2="${f(b.h)}"><stop stop-color="#06283f" stop-opacity="0"/><stop offset="1" stop-color="#06283f" stop-opacity=".66"/></linearGradient><pattern id="${id}n" width="160" height="104" patternUnits="userSpaceOnUse" patternTransform="scale(${(pen * 0.9).toFixed(2)})"><path d="${NET}" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity="${on ? 0.24 : 0.13}"/></pattern><filter id="${id}b" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="${(0.9 * pen).toFixed(2)}"/></filter></defs>
    ${["w", "n", "d"].map((one) => `<path d="${at(-4, b.w + 4)}V${f(b.h)}H-4z" fill="url(#${id}${one})"${one === "n" ? ` filter="url(#${id}b)"` : ""}/>`).join("")}<path d="${at(-4, hasWay ? dot : b.w + 4)}" fill="none" stroke="#b9e4ff" stroke-width="${f(lw)}" stroke-linecap="round" stroke-linejoin="round"/>${hasWay ? `<path d="${at(dot, b.w + 4)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="${f(lw * 0.8)}" stroke-linecap="round" stroke-dasharray="0.1 ${f(lw * 2.3)}"/><circle cx="${f(ring)}" cy="${f(y(ring))}" r="${f(r * 1.5)}" fill="#0d3a55"/><circle cx="${f(ring)}" cy="${f(y(ring))}" r="${f(r)}" fill="none" stroke="#fff" stroke-width="${f(r * 0.44)}"/>${dotNow(dot, y(dot), w ? 4.2 : 6.2 * Math.min(1.3, pen), "#2ba6e0")}` : ""}`;
  const said = values.join(", "), lines = [pumpWords, said].filter((one) => one !== ""), two = big && tall && !w && lines.length > 1;
  return { body: html`${ground(now === undefined ? CALM : "linear-gradient(#0e4a68,#0b2b42)")}${sheet(b, drawn)}${page(b,
    words(warm, { size, x: side - size * 0.03, y: foot0, room: b.w - side * 2 }),
    big ? words(name, { size: w ? 14 : 17 * k, x: over, y: w ? 21 : 33 * k, side: "end", room: beside }) : words(name, { size: w ? 13 : 15 * k, x: side, y: w ? 19 : 28 * k, room: b.w - side * 2 }),
    big ? words([long, short], { size: w ? 12 : 14.5 * k, x: over, y: w ? 36 : 54 * k, side: "end", room: beside, color: works ? mint : "#ffffffdb" }) : nothing,
    tall && !w && hasWay && aim !== undefined && values.length === 0 ? words(warmth(aim), { size: 15 * k, x: ring, y: there - 13 * k, side: "middle", room: 90 }) : nothing,
    two ? words(pumpWords, { size: 15 * k, x: side, y: foot - 19 * k, room: left }) : nothing,
    two ? words([said, values.slice(0, 2).join(", "), values[0]!], { size: 13.5 * k, x: side, y: foot, room: left, weight: 500, color: "#ffffffdb" }) : flat ? nothing : big ? words(lines.length > 1 ? [lines.join(", "), lines[0]!] : lines, { size: w ? 12 : 14.5 * k, x: side, y: foot, room: left }) : words(short !== "" ? [long, short, short === "Heater off" ? "Off" : short] : pumpWords !== "" ? [pumpWords, isGone(pump) ? "No answer" : pumpOn ? "Pump on" : "Pump off"] : lines.slice(0, 1), { size: w ? 12 : 14 * k, x: side, y: foot, room: left, color: works ? mint : "#ffffffe6" }))}${hasPump ? round(t, "power", b.w - pick(b, 14, 7) - button, flat ? (b.h - button) / 2 : b.h - pick(b, 14, 7) - button, button, "#0b5f86", !pumpOn, !t.sample && isGone(pump) ? 0.4 : 1) : nothing}` };
};

// ── the wind ─────────────────────────────────────────────────────────────

const windnow: LiveStill = (t) => {
  const b = t.box, w = b.watch, sky = t.entity?.entity_id.startsWith("weather.") === true, dead = !t.sample && isGone(t.entity);
  const speed = t.sample ? 14 : dead ? undefined : numberOf(t.entity, sky ? "wind_speed" : undefined), unit = t.sample ? "mph" : textOf(t.entity, sky ? "wind_speed_unit" : "unit_of_measurement") ?? "";
  const kn = speed === undefined ? 0 : unit === "" ? speed : knots(speed, unit), whole = Math.round(speed ?? 0), role = (one: string) => t.role(one).find((x) => !isGone(x));
  const gust = t.sample ? 22 : (sky ? numberOf(t.entity, "wind_gust_speed") : undefined) ?? numberOf(role("gusts")), way = t.sample ? "west" : wayOf(sky ? t.entity?.attributes?.wind_bearing : undefined) ?? wayOf(role("direction")?.state);
  const calm = speed === undefined || whole < 1, from = way === undefined || whole < 1 ? "" : way.charAt(0).toUpperCase() + way.slice(1), gusts = gust !== undefined && Math.round(gust) > whole ? String(Math.round(gust)) : "";
  const lines = speed === undefined ? ["No data"] : [[from, gusts === "" ? "" : from === "" ? `Gusts ${gusts}` : `gusts ${gusts}`].filter((one) => one !== "").join(", "), gusts === "" ? "" : `Gusts ${gusts}`, from].filter((one) => one !== "");
  const big = isWide(b), low = b.low || (big && b.h < pick(b, 112, 62)), side = pick(b, 16, 11), k = w ? 1 : growth(b, big ? 361 : 175, big ? 186 : 120), grown = Math.min(1.6, k), size0 = low ? pick(b, 32, 25) : big ? (w ? (b.h > 100 ? 52 : 40) : 78 * grown) : w ? 30 : 41 * grown;
  const foot = low ? b.h / 2 + size0 * 0.36 : b.h - pick(b, 15, 10), small = w ? 12 : (big && !low ? 15 : 13.5) * Math.min(1.3, grown), value = speed === undefined ? "?" : calm ? "Calm" : String(whole), stand = low ? foot : foot - small - (w ? 6 : big ? 11 : 8), top = w ? 13 : (big ? 17 : 15) * Math.min(1.3, grown), title = w ? 20 : (big ? 34 : 28) * Math.min(1.2, grown), size = Math.min(calm && speed !== undefined ? size0 * 0.72 : size0, low ? size0 : (stand - title - pick(b, 9, 5)) / 0.72);
  const tail = calm || unit === "" ? "" : `\u2009${unit}`, long = wide(value, size) + (tail === "" ? 0 : wide(tail, size * 0.5) + 2), gap = pick(b, 16, 9), room = b.w - side * 2 - (low ? long + gap : 0), line2 = low ? pick(b, 14.5, 12) : small;
  const line = lines.find((one) => wide(one, line2) <= room) ?? lines[lines.length - 1] ?? (low ? t.name : ""), said = wide(line, line2), strength = clamp(kn / 35, 0.12, 1), deep = clamp((kn - 14) / 26, 0, 1), x0 = low ? side + long + gap + said + 14 : b.w * (big ? 0.34 : 0.4), after = pick(b, 12, 6);
  const drawn = calm ? "" : streaks(artId("wind"), { x: x0, y: 5, w: b.w - x0, h: b.h - 10 }, strength, w ? 0.8 : Math.max(1, k * (big && !low ? 1.35 : 1)), 1, (y) => (low ? x0 : y < title + 7 ? side + wide(t.name, top) + after : y < stand - size * 0.8 ? 0 : y < stand + 6 ? side + long + after : side + said + after));
  return { body: html`${ground(calm ? CALM : `linear-gradient(to bottom right,${mix("#2f4f7c", "#1c2148", deep)},${mix("#5f86ac", "#4a4c86", deep)})`)}${sheet(b, drawn)}${low
    ? page(b, words(value, { size, x: side, y: foot, room: long + 8, unit: tail }), words(line, { size: line2, x: side + long + gap, y: foot - pick(b, 2, 1), room, color: "#fffffff2" }))
    : page(b, words(t.name, { size: top, x: side, y: title, room }), words(value, { size, x: side - size * 0.03, y: stand, room, unit: tail }), words(line, { size: small, x: side, y: foot, room, color: calm ? "#ffffffcc" : "#fffffff2" }))}` };
};

// ── the next bin ─────────────────────────────────────────────────────────

/** The bin's own color, clear and deep. */
const DEEP: Readonly<Record<string, string>> = { "#3f8fe0": "#2f7bf2", "#4fa35a": "#2c9a54", "#2fa39a": "#169a90", "#d8a72c": "#f2b92f" };
const deepOf = (one: Bin | undefined): string => DEEP[one?.color ?? ""] ?? "#6b7488";
const PAPER = "#f2b92f";

const trashnext: LiveStill = (t) => {
  const b = t.box, w = b.watch, from = [...(t.entity === undefined ? [] : [t.entity]), ...t.role("days").filter((one) => one.entity_id !== t.entity?.entity_id)], dead = !t.sample && from.length > 0 && from.every(isGone);
  const telling = liveRole(t.face, "days")?.words ?? [], trusted = (one: LiveEntity) => one.entity_id === t.entity?.entity_id || t.picked("days") || liveHasWord(`${friendly(one)} ${one.entity_id}`, telling);
  const next = t.sample ? { bins: [{ name: "Recycling", color: "#3f8fe0" }], days: 1 } : nextBins(from, trusted), bins = next?.bins ?? [], when = next === undefined ? (dead ? "Offline" : "Nothing planned") : t.sample ? "Tomorrow" : binWhen(next.days);
  const day = new Date(); day.setDate(day.getDate() + (next?.days ?? 0));
  // Everybody who has the tile sees that it is out.
  const out = !t.sample && next !== undefined && t.answers.mark(liveDoneKey(bins.map((one) => one.name).sort().join(" "), day))?.on === true, calm = next === undefined || out, main = deepOf(bins[0]), paper = !calm && main === PAPER, ink = paper ? "#2e2000" : "#ffffff";
  const big = isWide(b), low = b.low || (big && !w && b.h < 112), pen = w ? 0.72 : growth(b, big ? 361 : 175, 120), grown = w ? 1 : Math.min(1.5, pen), lid = low ? 0 : w ? 21 : 32 * grown, side = low ? pick(b, 16, 11) : w ? 15 : (big ? 26 : 24) * grown;
  const list = bins.length < 2 ? bins.map((one) => one.name) : [bins.map((one) => one.name).join(", "), `${bins[0]!.name} +${bins.length - 1}`, `${bins.length} bins`], within = ["Today", "Tonight", "Tomorrow"].includes(when) ? when.toLowerCase() : when, names = out ? [...list.map((one) => `${one}, ${within}`), ...list] : list, says = out ? ["It is out", "Out"] : [when, ...(next === undefined && !dead ? ["No day yet"] : [])], name = t.own ?? "Trash", id = artId("bin");
  const top = calm ? "#3a3c43" : main, foot0 = calm ? "#26272c" : mix(main, "#000000", paper ? 0.16 : 0.42), inset = Math.min(b.w * 0.05, 9 * pen), part = b.w / Math.max(1, bins.length), body = `M${f(inset)} ${f(lid - 1)}H${f(b.w - inset)}L${f(b.w - inset * 2)} ${f(b.h + 1)}H${f(inset * 2)}z`;
  const lids = (bins.length === 0 ? [undefined] : bins.slice(0, 3)).map((one, i) => { const c = calm ? "#4a4c54" : deepOf(one); return `<defs>${lg(`${id}l${i}`, [0, mix(c, "#ffffff", calm ? 0.04 : 0.26)], [1, calm ? "#3d3f46" : c])}</defs><rect x="${f(part * i)}" width="${f(i < Math.min(3, bins.length) - 1 ? part - 1 : part)}" height="${f(lid)}" fill="url(#${id}l${i})"/>`; }).join("");
  const drawn = low ? (calm ? "" : `<defs>${lg(id, [0, top], [1, foot0])}</defs><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id})"/>`) : `<defs>${lg(id, [0, top], [1, foot0])}${lg(`${id}s`, [0, "#000", 0.3], [1, "#000", 0])}</defs><path d="${body}" fill="url(#${id})"/><rect x="${f(inset)}" y="${f(lid)}" width="${f(b.w - inset * 2)}" height="${f(9 * pen)}" fill="url(#${id}s)"/>${lids}<rect x="${f(b.w - 51 * pen)}" y="${f(lid / 2 - 3.5 * pen)}" width="${f(36 * pen)}" height="${f(7 * pen)}" rx="${f(3.5 * pen)}" opacity=".26"/>`;
  const pill = (right: number, y: number, high: number, size: number): TemplateResult => html`<div style=${`position:absolute;right:${f(right)}px;top:${f(y)}px;height:${f(high)}px;width:${f(wide("It is out", size) + high * (big && !low ? 0.9 : 0.75))}px;border-radius:99px;display:grid;place-items:center;font-weight:600;font-size:${f(size)}px;letter-spacing:-.01em;background:${paper ? "#2e2000" : "#fff"};color:${paper ? "#f7c948" : mix(main, "#000000", 0.32)}`}>It is out</div>`;
  const check = (x: number, y: number, z: number): TemplateResult => html`<div style=${`position:absolute;left:${f(x)}px;top:${f(y)}px;width:${f(z)}px;height:${f(z)}px;border-radius:50%;display:grid;place-items:center;background:#7fe0a0;color:#0e3b22`}>${t.symbol("checkmark", Math.round(z * 0.5))}</div>`;
  const soft = calm ? "#ffffffbf" : `${ink}f2`, lidLine = words(bins.length > 1 ? "" : firstWord(name), { size: w ? 12 : 15 * grown, x: pick(b, 16, 11), y: lid * (w ? 0.72 : 0.68), room: b.w - pick(b, 80, 52) * grown, color: ink });
  const back = html`${ground(calm ? CALM : "linear-gradient(#141b2e,#0c1120)")}${sheet(b, drawn)}`;
  if (low) {
    const high = pick(b, 32, 26), has = !calm && big, size = pick(b, 13.5, 12), room = b.w - side * 2 - (has ? wide("It is out", size) + high * 0.8 + 8 : out ? high : 0), y = b.h / 2;
    return { body: html`${back}${page(b, words(says, { size: pick(b, 19, 15), x: side, y: y - 1, room, color: ink, least: 0.7 }), words(names, { size, x: side, y: y + pick(b, 17, 14), room, color: soft }))}${has ? pill(pick(b, 12, 7), y - high / 2, high, size) : nothing}${out ? check(b.w - side - high * 0.8, y - high * 0.4, high * 0.8) : nothing}` };
  }
  if (big) {
    const foot = b.h - pick(b, 15, 10), high = w ? 27 : 40 * grown, size = w ? 25 : Math.min(56, 38 * grown), tiny = w ? 12 : 15 * grown, room = b.w - side * 2 - (!calm ? wide("It is out", tiny) + high * 0.9 + 8 : out ? high : 0);
    return { body: html`${back}${page(b, lidLine, words(says, { size, x: side - size * 0.03, y: foot - (w ? 15 : 22 * grown), room, color: ink, least: 0.6 }), words(names, { size: tiny, x: side, y: foot, room, color: soft }))}${calm ? nothing : pill(side - 4, lid + (b.h - lid - high) / 2, high, tiny)}${out ? check(b.w - side - high, lid + (b.h - lid - high) / 2, high) : nothing}` };
  }
  const foot = b.h - pick(b, 15, 9), size = w ? 21 : 27 * grown, middle = lid + (foot - pick(b, 30, 14) - lid) / 2, has = !w && !calm, tiny = w ? 12 : 14 * grown, short = list.some((one) => wide(one, tiny) <= b.w - side * 2 - 76 * grown), high = 30 * grown;
  return { body: html`${back}${page(b, lidLine, words(says, { size, x: side, y: middle + (w ? 5 : 0) + size * 0.36, room: b.w - side - (out ? 40 : 12), color: ink, least: 0.55 }), words(names, { size: tiny, x: side + 1, y: foot - (has ? 6 : 0), room: b.w - side * 2 - (has ? (short ? 76 : 32) * grown : 0), color: soft }))}${has ? (short ? pill(20 * grown, b.h - 11 - high, high, 13) : round(t, "checkmark", b.w - 50 * grown, b.h - 11 - high, high, mix(main, "#000000", 0.32))) : nothing}${out ? check(b.w - (w ? 30 : 44 * grown), middle - (w ? 6 : 14 * grown), w ? 20 : 28 * grown) : nothing}` };
};

// ── lost things ──────────────────────────────────────────────────────────

interface Lost { name: string; icon: string; kind: "home" | "away" | "lost"; place: string; since: string; ring: boolean }
const RING = ["ring", "play sound", "find", "locate", "beep", "identify"];
/** How many stand beside each other, as the app has it (`LiveFindItem.grid`). */
export function placesOf(b: Pick<LiveDraw["box"], "watch" | "w" | "h">, n: number): { columns: number; rows: number } {
  if (!isWide(b as LiveDraw["box"])) return { columns: 1, rows: Math.min(Math.max(1, n), Math.max(1, Math.floor(b.h / pick(b, 48, 34)))) };
  const across = Math.max(1, Math.floor(b.w / pick(b, 88, 60))), rows = n > across && b.h / 2 >= pick(b, 88, 62) ? 2 : 1;
  return { columns: Math.min(across, Math.max(1, Math.ceil(Math.min(n, across * rows) / rows))), rows };
}
function lostOf(t: LiveDraw): Lost[] {
  if (t.sample) return [{ name: "Keys", icon: "key.fill", kind: "home", place: "Hall", since: "since 6:24 PM", ring: true }, { name: "Wallet", icon: "wallet.pass.fill", kind: "home", place: "Bedroom", since: "since 5:10 PM", ring: true }, { name: "Backpack", icon: "backpack.fill", kind: "away", place: "At Grandma", since: "since 3:05 PM", ring: false }];
  const things = t.role("things"), picked = t.role("ring");
  return things.map((one, i): Lost => {
    const name = friendly(one), gone = isGone(one), home = one.state === "home", since = sinceWords(one);
    const own = t.deviceOf(one), ring = picked[i] !== undefined || (own !== undefined && t.every("button").some((button) => t.deviceOf(button) === own && button.state !== "unavailable" && liveHasWord(friendly(button), RING)));
    return { name, icon: tagIcon(name), kind: home ? "home" : gone ? "lost" : "away", place: gone ? "No place known" : home ? tagRoom(t, one, i) ?? "Home" : one.state === "not_home" ? "Out" : `At ${one.state}`, since: gone || since === undefined ? "" : `since ${since}`, ring: home && ring };
  });
}
const SOFT = { home: "#93f2c4", away: "#aecbff", lost: "#ffc46b" } as const;
const GROUND = { home: "linear-gradient(#236b52,#164a39)", away: "linear-gradient(#2c4f92,#1b3264)", lost: CALM } as const;

const finditem: LiveStill = (t) => {
  const b = t.box, w = b.watch, all = lostOf(t);
  if (all.length === 0) return { body: html`${ground(CALM)}${page(b, words("Pick your things", { size: pick(b, 14.5, 13), x: b.w / 2, y: b.h / 2 + 5, side: "middle", room: b.w - 16 }))}` };
  const grid = placesOf(b, all.length), room = grid.columns * grid.rows, most = all.length > room && room > 1 ? room - 1 : room;
  // Those that are gone stay, then the first ones of the list.
  const keep = new Set([...all.filter((one) => one.kind !== "home"), ...all.filter((one) => one.kind === "home")].slice(0, most)), shown = all.filter((one) => keep.has(one)), more = all.length - shown.length, n = shown.length + (more > 0 ? 1 : 0), rows = Math.max(1, Math.ceil(n / grid.columns)), list = !isWide(b);
  const box = (i: number) => { const row = Math.floor(i / grid.columns), inRow = Math.min(grid.columns, n - row * grid.columns), col = i % grid.columns, x = Math.round((b.w * col) / inRow), y = Math.round((b.h * row) / rows); return { x, y, w: Math.round((b.w * (col + 1)) / inRow) - x, h: Math.round((b.h * (row + 1)) / rows) - y }; };
  const cells = shown.map((one, i) => {
    const c = box(i), row = list && (rows > 1 || c.h < pick(b, 110, 80)), sign = (x: number, y: number, z: number) => html`<div style=${`position:absolute;left:${f(x)}px;top:${f(y)}px;width:${f(z)}px;height:${f(z)}px;border-radius:50%;display:grid;place-items:center;${one.kind === "lost" ? "border:2px dashed #ffffff6b;color:#ffffff8c" : `background:linear-gradient(${one.kind === "home" ? "#ffdb73,#f0a22e" : "#6ba4ff,#2b62dc"});color:${one.kind === "home" ? "#3a2600" : "#fff"}`}`}>${t.symbol(one.icon, Math.round(z * 0.5))}</div>`;
    const place = one.kind === "lost" ? [one.place, "Not known", "Unknown"] : [one.place, one.place.replace(/^At /, "")], own = { ...b, w: c.w, h: c.h };
    let body: TemplateResult;
    if (row) {
      const z = Math.min(c.h - pick(b, 14, 8), w && c.w < 110 ? 24 : pick(b, 38, 30)), side = pick(b, 10, 7), button = Math.min(z, pick(b, 34, 26)), x = side + z + pick(b, 10, 7), px = c.w - x - (one.ring ? button + side + 6 : side), two = c.h >= pick(b, 38, 32);
      body = html`${sign(side, (c.h - z) / 2, z)}${page(own, words(firstWord(one.name), { size: pick(b, 14.5, 13), x, y: two ? c.h / 2 - 1 : c.h / 2 + 5, room: px }), two ? words(place, { size: pick(b, 13, 12), x, y: c.h / 2 + pick(b, 16, 13), room: px, color: SOFT[one.kind] }) : nothing)}${one.ring ? round(t, "speaker.wave.2.fill", c.w - side - button, (c.h - button) / 2, button, "#14523e") : nothing}`;
    } else {
      const k = w ? 1 : clamp(Math.min(c.w / 120, c.h / 150), 1, 1.5), nm = w ? (c.w > 90 ? 14 : 12) : (c.w > 100 ? 15.5 : 13.5) * k, sm = w ? 12 : (c.w > 100 ? 13.5 : 12.5) * k, since = one.since !== "" && c.h >= pick(b, 140, 118), flat = w && c.h < 80, foot = c.h - (flat ? 6 : pick(b, 14, 9)), lh = sm * 1.32, over = foot - lh * (since ? 2 : 1) - nm * 0.95;
      const z = Math.min(w ? 46 : 62 * k, over - (flat ? 5 : pick(b, 14, 9)), c.w * (one.ring && c.w > 100 ? 0.44 : 0.6)), y = Math.max(flat ? 4 : pick(b, 7, 5), (over - z) / 2 + pick(b, 2, 1)), button = w ? Math.max(18, z * 0.5) : Math.max(24, z * 0.6), beside = one.ring && c.w > z + button + pick(b, 26, 18), pair = beside ? z + pick(b, 9, 5) + button : z, x = (c.w - pair) / 2, px = c.w - pick(b, 12, 6);
      body = html`${z < 16 ? nothing : sign(x, y, z)}${one.ring && z >= 16 ? round(t, "speaker.wave.2.fill", beside ? x + pair - button : Math.min(c.w - button - 3, x + z - button * 0.45), beside ? y + (z - button) / 2 : y + z - button * 0.8, button, "#14523e") : nothing}${page(own, words(firstWord(one.name), { size: nm, x: c.w / 2, y: foot - lh * (since ? 2 : 1), side: "middle", room: px }), words(place, { size: sm, x: c.w / 2, y: foot - (since ? lh : 0), side: "middle", room: px, color: SOFT[one.kind] }), since ? words([one.since, one.since.slice(6)], { size: sm, x: c.w / 2, y: foot, side: "middle", room: px, weight: 500, color: "#ffffffbf" }) : nothing)}`;
    }
    return html`<div style=${`position:absolute;overflow:hidden;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;background:${GROUND[one.kind]}`}>${body}</div>`;
  });
  const last = box(shown.length), size = list ? pick(b, 17, 14) : pick(b, 24, 17);
  return { body: html`${ground(CALM)}${cells}${more > 0 ? page(b, words(list ? `${more} more` : `+${more}`, { size, x: last.x + last.w / 2, y: last.y + last.h / 2 + size * 0.36, side: "middle", room: last.w - 8, color: "#ffffffd9" })) : nothing}` };
};

export const groundsLooks: LiveFamily = { stills: { plantbeds, poolnow, windnow, trashnext, finditem }, styles: "" };
