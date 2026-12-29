// What the stills of the new looks of power share: gradients, the low row,
// words that fit, and what the home says of energy, money and prices. The mock's
// drawings are in tiles/power.js of docs/more-looks-mocks-2026-12 in the app repo.
//
// Meters have their hours and days from the recorder (`pastOf`, `pastDays`). A
// line by the minute is not read: there it is a plain hour that ends at the real
// value, and no words claim it.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEnergyNeed, LiveSlots } from "../../live-energy.js";
import type { LiveEntity } from "../../live-tiles.js";
import { kilowatts, wordsOf } from "../art.js";
import { sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveDraw, type LivePicture, artId, clamp, isGone, numberOf } from "../kit.js";
import { art, digits, hourNow } from "../words.js";

export const SUN = "#ffc53d";
export const BAT = "#3ecf7c";
export const GRID = "#8d9cff";
export const AQ = "#3aa8e0";
export const NO_READING = "No reading";
/** 9:41 PM, where the mock's day stands. */
export const NOW = 21.68;

export const f = (n: number, digits = 1): number => +n.toFixed(digits);

// ── drawings ─────────────────────────────────────────────────────────────

/** Offset, color, and opacity where it is not whole. */
export type Stop = readonly [at: number, color: string, opacity?: number];
export const lg = (id: string, stops: readonly Stop[], way = 'x2="0" y2="1"'): string =>
  `<linearGradient id="${id}" ${way}>${stops.map(([at, c, o]) => `<stop offset="${at}" stop-color="${c}"${o === undefined ? "" : ` stop-opacity="${o}"`}/>`).join("")}</linearGradient>`;
export const rg = (id: string, stops: readonly Stop[], way = ""): string => lg(id, stops, way).replace(/linearGradient/g, "radialGradient");
export const mix = (a: string, b: string, t: number): string =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
/** The value of a list between two of its places. */
export function at(list: readonly number[], place: number): number {
  const i = clamp(Math.floor(place), 0, list.length - 1);
  const j = Math.min(i + 1, list.length - 1);
  return list[i]! + (list[j]! - list[i]!) * clamp(place - i, 0, 1);
}
/** The same numbers every time, as the mock draws them. */
export const random = (seed: number): (() => number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** The tile a drawing is made in. A small tile of an iPhone has the watch's
 * drawing (`w`) in the iPhone's letters. */
export interface Frame { W: number; H: number; w: boolean; watch: boolean; small: boolean; id: string }
export function frameOf(t: LiveDraw, less = false): Frame {
  const small = !t.box.watch && (less || (t.box.w < 130 && t.box.h < 130));
  return { W: t.box.w, H: t.box.h, w: t.box.watch || small, watch: t.box.watch, small, id: artId("pw") };
}
export const svg = (b: Frame, markup: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${f(b.W)} ${f(b.H)}" aria-hidden="true">${markup}</svg>`);
export const cls = (b: Frame, gone: boolean, more = ""): string => `${more}${b.small ? " sm" : ""}${gone ? " gone" : ""}`.trim();

/** Words of the home inside of a drawing's markup. */
export const esc = (words: string): string => words.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ── words ────────────────────────────────────────────────────────────────

/** The first of these words that fits, else the last a little smaller, and at
 * last with fewer words. Never cut. */
export function said(kind: "nm" | "sub", words: string | readonly string[], px: number, b: Pick<Frame, "watch">, style = "", ink = "", size0?: number): TemplateResult {
  const list = typeof words === "string" ? [words] : words;
  const full = size0 ?? (kind === "nm" ? (b.watch ? 13 : 14.5) : b.watch ? 11.5 : 12.5);
  const best = list.find((one) => wordsWidth(one, full * 0.94) <= px) ?? list.at(-1)!;
  const short = wholeWords(best, px, full * 0.76);
  const size = sizeFor(short, px, full, 8);
  return html`<div class=${`${kind}${ink}`} style=${`${size < full ? `font-size:${size}px;` : ""}${style}`}>${short}</div>`;
}
/** The room for words between the sides of a tile. */
export const inside = (b: Frame): number => b.W - (b.w ? 20 : 28);

export const foot = (b: Frame, name: string | readonly string[], sub: string | readonly string[] = "", style = "", ink = " ink"): TemplateResult =>
  html`<div class="pad" style=${style}><div class="end">${said("nm", name, inside(b), b, "", ink)}${sub === "" ? nothing : said("sub", sub, inside(b), b, "", ink)}</div></div>`;
/** The same in the middle, as the jar and the orange have it. */
export const middle = (b: Frame, name: string | readonly string[], sub: string | readonly string[] = "", style = "", ink = " ink"): TemplateResult =>
  foot(b, name, sub, `text-align:center;${style}`, ink);

/** Smaller than its drawing needs: the table's sizes without the row's own. */
export function isLow(t: LiveDraw): boolean {
  const { watch, cols, rows, low } = t.box;
  const row = watch ? 3 : 2;
  const least = t.face.size[watch ? "watch" : "iphone"].least.filter(([, high]) => high > row);
  return low || !least.some(([wide, high]) => cols >= wide && rows >= high);
}

/** The low, wide size of every look: its sign, its name and its number. */
export function lowRow(t: LiveDraw, icon: string, name: string | readonly string[], value: string, gone = false, more: TemplateResult | typeof nothing = nothing): LivePicture {
  const { watch: w, w: W, h: H } = t.box;
  const b = { watch: w };
  const narrow = W < (w ? 140 : 230);
  const px = W - (w ? 9 + 29 + 7 + 9 : 12 + 38 + 10 + 12);
  const full = w ? 13 : 14.5;
  const mine = Math.min(px * 0.62, wordsWidth(value, full) + 2);
  return { cls: gone ? "low gone" : "low", vars: `--c:${t.face.color}`, body: html`<div class="pad r"><div class="well">${t.symbol(icon, w ? 14 : 19)}</div>${narrow
    ? html`<div class="col sp">${said("nm", value, px, b)}${H > 40 ? said("sub", name, px, b) : nothing}</div>`
    : html`${said("nm", name, px - mine - 10, b, "flex:1")}${said("nm", value, mine, b, "flex:none")}`}</div>${more}` };
}

/** What a tile is called: the name a person gave it, else the look's own word. */
export const called = (t: LiveDraw, plain: string): string => t.own ?? plain;
/** The same where there may be no room for it. */
export const names = (t: LiveDraw, plain: string): string[] => (t.own === undefined ? [plain] : [t.own, plain]);

// ── rollers with numbers ─────────────────────────────────────────────────

/** Black rollers, the last `red` of them red. Only digits and a point. */
export function drums(digits: string, x: number, y: number, w: number, h: number, size: number, red = 0): TemplateResult {
  const all = [...digits.replace(/[^\d.]/g, "0")];
  const count = all.filter((c) => c !== ".").length;
  let k = 0;
  return art(`<div class="pwd" style="left:${f(x)}px;top:${f(y)}px;font-size:${size}px;line-height:${h}px">${all.map((c) => (c === "." ? `<s style="line-height:${size}px">.</s>` : `<i class="${++k > count - red ? "r" : ""}" style="width:${w}px;height:${h}px">${c}</i>`)).join("")}</div>`);
}

// ── the home ─────────────────────────────────────────────────────────────

/** The hour it is, with its minutes as a part. */
export const hourOf = (t: LiveDraw): number => (t.sample ? NOW : hourNow(t.energy?.now));

/** The words of a tile that knows nothing: none while the answer is on its way. */
export const nothingWords = (t: LiveDraw): string => (t.energy !== undefined && t.energy.settings === undefined && t.entity === undefined ? "" : NO_READING);

/** The power of a role now, all of its sensors together; undefined when none of
 * them says it. */
export function powerOf(t: LiveDraw, role: string): number | undefined {
  const known = t.role(role).map(kilowatts).filter((one) => one !== undefined);
  return known.length === 0 ? undefined : known.reduce((sum, one) => sum + one, 0);
}
/** An amount in few digits: a small one of a large unit is not nothing. */
export const amountOf = (v: number): string => (Math.abs(v) < 1 ? String(Number(v.toPrecision(2))) : digits(v, Math.abs(v) < 9.95 ? 1 : 0));
export const kw = (v: number): string => (Math.abs(v) >= 99.5 ? v.toFixed(0) : v.toFixed(1));

const inKwh = (entity: LiveEntity | undefined, value: number): number => {
  const unit = String(entity?.attributes?.unit_of_measurement ?? "kWh").trim();
  return unit === "Wh" ? value / 1000 : unit === "MWh" ? value * 1000 : value;
};
export const isEnergy = (entity: LiveEntity | undefined): boolean => entity?.attributes?.device_class === "energy";
/** What a meter reads, energy in kWh. */
export function readingOf(entity: LiveEntity | undefined): number | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  return value === undefined ? undefined : isEnergy(entity) ? inKwh(entity, value) : value;
}
/** A meter that starts again every night says today by itself. */
export function todayOf(entity: LiveEntity | undefined, now = new Date()): number | undefined {
  const reset = new Date(String(entity?.attributes?.last_reset ?? ""));
  return /\b(today|daily|day)\b/.test(wordsOf(entity)) || reset.toDateString() === now.toDateString() ? readingOf(entity) : undefined;
}

const idsOf = (all: readonly LiveEntity[]): string[] => all.map((one) => one.entity_id);
/** Which meters' past a drawing would use, where the panel can ask for it. The
 * same answer always, for it is also how the past is found again. */
export function powerNeed(t: LiveDraw): LiveEnergyNeed | undefined {
  const s = t.energy?.settings;
  const own = t.entity === undefined ? undefined : [t.entity.entity_id];
  const need = (ids: readonly string[], span: LiveEnergyNeed["span"] = "today") => (ids.length === 0 ? undefined : { ids: [...new Set(ids)], span });
  switch (t.face.id) {
    case "suntree":
    case "solarday": return need(own ?? (t.picked("solar") ? idsOf(t.role("solar").filter(isEnergy)) : s?.sun ?? []));
    case "spinningmeter": return need(own !== undefined || t.picked("grid") || !s ? [] : [...s.bought, ...s.sold]);
    case "sunorange": return need(!s || t.picked("grid") || t.picked("solar") ? [] : [...s.sun, ...s.fromBattery, ...s.toBattery, ...s.bought, ...s.sold], t.option("period") === "week" ? "week" : "today");
    case "bathtub": return need(own ?? idsOf(t.role("water")));
    case "daybill": return need([...(own ?? idsOf(t.role("cost"))), ...idsOf(t.role("lines")), ...idsOf(t.role("meter"))]);
    default: return undefined;
  }
}
/** The last days of some meters together, today last; undefined until known. */
export const pastDays = (t: LiveDraw, ids: readonly string[], days: number): (number | undefined)[] | undefined =>
  ids.length === 0 ? undefined : slotsOf(t.energy?.past({ ids: [...new Set(ids)], span: days }), ids);
/** What came of that past. */
export function pastOf(t: LiveDraw): ReadonlyMap<string, LiveSlots> | undefined {
  const need = powerNeed(t);
  return need && t.energy?.past(need);
}
/** Several meters as one, slot by slot; undefined where nothing is known. */
export function slotsOf(past: ReadonlyMap<string, LiveSlots> | undefined, ids: readonly string[]): (number | undefined)[] | undefined {
  const all = ids.flatMap((id) => past?.get(id) ?? []).length === 0 ? [] : ids.map((id) => past!.get(id) ?? []);
  const count = Math.max(0, ...all.map((one) => one.length));
  const slots = Array.from({ length: count }, (_, i) => {
    const known = all.map((one) => one[i]).filter((one) => one !== undefined);
    return known.length === 0 ? undefined : known.reduce((sum, one) => sum + one, 0);
  });
  return slots.some((one) => one !== undefined) ? slots : undefined;
}
export const sumOf = (slots: readonly (number | undefined)[] | undefined): number | undefined => (slots === undefined ? undefined : slots.reduce<number>((sum, one) => sum + (one ?? 0), 0));

// ── money ────────────────────────────────────────────────────────────────

const SIGNS: Readonly<Record<string, string>> = { "$": "USD", "€": "EUR", "£": "GBP", kr: "SEK" };
const SMALL: Readonly<Record<string, string>> = { USD: "¢", CAD: "¢", AUD: "¢", NZD: "¢", EUR: " ct", GBP: "p" };
/** How an amount of a currency is written, "$4.59"; a unit that is no currency
 * goes after the number. */
export function money(value: number, unit: string, whole = false): string {
  const code = SIGNS[unit] ?? unit.toUpperCase();
  if (/^[A-Z]{3}$/.test(code)) {
    try {
      const form = new Intl.NumberFormat(undefined, { style: "currency", currency: code, currencyDisplay: "narrowSymbol", ...(whole ? { maximumFractionDigits: 0, minimumFractionDigits: 0 } : {}) });
      return form.format(value).replace(/\s/g, " ");
    } catch { /* a word of three letters that is no money */ }
  }
  return `${value.toLocaleString(undefined, { maximumFractionDigits: whole ? 0 : 2 })}${unit === "" ? "" : ` ${unit}`}`;
}
export const isMoney = (unit: string): boolean => /^[A-Z]{3}$/.test(SIGNS[unit] ?? unit);

/** A price sensor's unit, "USD/kWh" or "ct/kWh": its money, and whether it
 * counts the hundredth. */
export function priceUnit(entity: LiveEntity | undefined): { code: string; per: number } {
  const unit = String(entity?.attributes?.unit_of_measurement ?? "").split("/")[0]!.trim();
  if (/^(¢|cents?|c)$/i.test(unit)) return { code: "USD", per: 1 / 100 };
  if (/^(ct|cts|eurocents?|€?cent)$/i.test(unit)) return { code: "EUR", per: 1 / 100 };
  if (/^p(ence)?$/i.test(unit)) return { code: "GBP", per: 1 / 100 };
  if (/^(öre|øre)$/i.test(unit)) return { code: "SEK", per: 1 / 100 };
  return { code: SIGNS[unit] ?? unit, per: 1 };
}
/** A small amount as people say it: 21¢, and $1.42 from a whole one on. */
export function cents(value: number, code: string): string {
  const small = SMALL[code];
  return small !== undefined && Math.abs(value) < 0.995 ? `${Math.round(value * 100)}${small}` : money(value, code);
}

const LISTS = [["raw_today", "raw_tomorrow"], ["prices_today", "prices_tomorrow"], ["today", "tomorrow"], ["prices"], ["forecast"], ["data"], ["rates"]] as const;
const WHEN = ["start", "start_time", "startsAt", "starts_at", "from", "valid_from", "time", "hour", "datetime", "date"];
const MUCH = ["value", "price", "total", "price_per_kwh", "price_ct_per_kwh", "value_inc_vat", "electricity_price"];
/** The prices a sensor holds in its own lists, by their start: rows with a time,
 * or a day of numbers. */
export function priceRows(entity: LiveEntity | undefined, now: Date): { at: number; price: number }[] {
  const has = entity?.attributes ?? {};
  for (const keys of LISTS) {
    const rows = keys.flatMap((key, day) => {
      const list = has[key];
      if (!Array.isArray(list)) return [];
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day).getTime();
      return list.flatMap((row: unknown, i) => {
        if (typeof row === "number") return keys.length < 2 ? [] : [{ at: midnight + (i * 86_400_000) / list.length, price: row }];
        if (typeof row !== "object" || row === null) return [];
        const one = row as Record<string, unknown>;
        const when = WHEN.map((name) => one[name]).find((v) => v !== undefined);
        const start = typeof when === "number" ? when * (when < 1e11 ? 1000 : 1) : Date.parse(String(when));
        const price = MUCH.map((name) => one[name]).find((v) => v !== undefined && v !== null);
        return Number.isFinite(start) && Number.isFinite(Number(price)) ? [{ at: start, price: Number(price) }] : [];
      });
    }).sort((a, b) => a.at - b.at);
    if (rows.length > 1) return rows;
  }
  return [];
}

/** What power costs from now on, for each hour from this minute. `known` is
 * false where the sensor has only the price now: then the rest is a plain day. */
export interface Prices { list: readonly number[]; code: string; known: boolean }
/** The mock's day in cents, from now on. */
export const DAY_PRICES = [33, 27, 21, 16, 12.4, 11, 11.6, 15, 23, 33, 37, 31, 24, 20, 17.5, 17, 20, 28, 39, 45, 43, 36, 31, 27, 24];
export function pricesOf(t: LiveDraw, now = new Date()): Prices | undefined {
  if (t.sample) return { list: DAY_PRICES.map((c) => c / 100), code: "USD", known: true };
  const entity = t.entity ?? t.role("price")[0];
  const { code, per } = priceUnit(entity);
  const known = priceRows(entity, now);
  // A sensor that keeps its hours elsewhere: Home Assistant knows them.
  const rows = known.length > 1 || entity === undefined || isGone(entity) ? known : t.answers.prices(entity.entity_id)?.rows ?? [];
  const list: number[] = [];
  for (let i = 0; i < 25; i++) {
    const time = now.getTime() + i * 3_600_000;
    const next = rows.findIndex((row) => row.at > time);
    const row = next === -1 ? rows.at(-1) : rows[next - 1];
    // The last row is good for as long as the one before it was.
    const until = next === -1 && rows.length > 1 ? rows.at(-1)!.at + (rows.at(-1)!.at - rows.at(-2)!.at) : Infinity;
    if (row === undefined || time >= until) break;
    list.push(row.price * per);
  }
  if (list.length > 1) return { list, code, known: true };
  const price = isGone(entity) ? undefined : numberOf(entity);
  if (price === undefined) return undefined;
  return { list: DAY_PRICES.map((c) => (c / DAY_PRICES[0]!) * price * per), code, known: false };
}
/** What a kWh costs over a run of `hours` that starts `from` hours from now. */
export function meanPrice(list: readonly number[], from: number, hours: number): number {
  let sum = 0;
  const parts = Math.max(1, Math.round(hours * 4));
  for (let i = 0; i < parts; i++) sum += list[Math.min(list.length - 1, Math.floor(from + ((i + 0.5) / parts) * hours))]!;
  return sum / parts;
}
/** The cheapest start among the hours that are known, in half hours. */
export function cheapestStart(list: readonly number[], hours: number): number {
  let best = 0;
  for (let from = 0.5; from + hours <= list.length - 1 && from <= 21; from += 0.5) if (meanPrice(list, from, hours) < meanPrice(list, best, hours) - 1e-9) best = from;
  return best;
}
/** The hour of the day `from` hours from now, on a whole half hour. */
export const startHour = (now: number, from: number): number => (from < 0.25 ? now : Math.round((now + from) * 2) / 2);

export const numberOption = (t: LiveDraw, key: string): number | undefined => {
  const value = t.option(key);
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};
export const textOption = (t: LiveDraw, key: string): string => {
  const value = t.option(key);
  return typeof value === "string" ? value.trim() : "";
};

// ── the look ─────────────────────────────────────────────────────────────

export function sharedStyles(faces: readonly string[]): string {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;left:0;top:0;width:calc(100% + .5px);height:calc(100% + .5px);display:block;overflow:hidden}
${k} .pad.r{flex-direction:row;align-items:center;gap:10px;padding:0 12px}.wx ${k} .pad.r{gap:7px;padding:0 9px}
${k}.sm .pad{padding:8px 10px}${k} .sub.ink{color:#ffffffd8}
${k} .pwd{position:absolute;display:flex;gap:1px;padding:2px;border-radius:4px;background:#050506;box-shadow:inset 0 1px 3px #000,0 1px 0 #ffffff30}
${k} .pwd i{display:block;position:relative;overflow:hidden;border-radius:2px;background:#17181b;font-style:normal;font-weight:600;color:#f4f1e8;text-align:center}${k} .pwd i.r{background:#b3372b;color:#fff}
${k} .pwd i:after{content:"";position:absolute;inset:0;background:linear-gradient(#000c,#0000 32%,#ffffff18 50%,#0000 68%,#000c)}${k} .pwd s{text-decoration:none;align-self:flex-end;color:#f4f1e8;font-weight:700}`;
}
