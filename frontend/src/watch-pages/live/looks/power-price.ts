// What power costs: the price as hills with a washer on them, yes or no, the
// receipt of the day and the month on a tape measure. Boards 16C, 16J, 16L and
// 16N of the mock.

import { html, nothing } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { minutesOf, wordsOf } from "../art.js";
import type { LivePlain } from "../dress/plain.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "../kit.js";
import { digits, hourWords, sinceWords } from "../words.js";
import { wordsWidth } from "../fit.js";
import { NO_READING, type Prices, amountOf, cents, cheapestStart, cls, esc, f, frameOf, hourOf, inside, isLow, isMoney, lg, lowRow, names, meanPrice, money, numberOption, pastDays, pastOf, powerOf, pricesOf, said, slotsOf, startHour, sumOf, svg, textOption, todayOf } from "./power-kit.js";
import { USED } from "./power-sun.js";

// ── the hills ────────────────────────────────────────────────────────────

type Thing = "washer" | "dryer" | "dish" | "car" | "pump";
/** What rolls, 22 to 32 points high on two wheels. The mock has the washer; the
 * others are drawn as large and stand the same way. */
function rolling(kind: Thing, q: number): string {
  const n = (v: number) => f(v * q, 2);
  const wheel = (x: number, r = 0.1, y = -0.09) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#15171b"/>`;
  const box = (fill: string) => `${wheel(-0.28)}${wheel(0.28)}<rect x="${n(-0.5)}" y="${n(-1.18)}" width="${n(1)}" height="${n(1.06)}" rx="${n(0.16)}" fill="${fill}"/>`;
  const line = (d: string, color: string, wide = 0.08) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(wide)}" stroke-linecap="round"/>`;
  const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"/>`;
  if (kind === "washer") return `${box("#f5f6f8")}${line(`M${n(-0.36)} ${n(-1.02)}h${n(0.3)}`, "#a9afba")}${dot(0.3, -1.02, 0.05, "#3f86c9")}${dot(0, -0.56, 0.3, "#c9ced8")}${dot(0, -0.56, 0.23, "#2a3850")}<path d="M${n(-0.23)} ${n(-0.54)}q${n(0.11)} ${n(-0.09)} ${n(0.23)} 0t${n(0.23)} 0a${n(0.23)} ${n(0.23)} 0 0 1 ${n(-0.46)} 0z" fill="#5fb3ec"/>`;
  if (kind === "dryer") return `${box("#f5f6f8")}${line(`M${n(-0.36)} ${n(-1.02)}h${n(0.3)}`, "#a9afba")}${dot(0.3, -1.02, 0.05, "#e58a3a")}${dot(0, -0.56, 0.3, "#c9ced8")}${dot(0, -0.56, 0.23, "#4a3226")}${[-0.1, 0, 0.1].map((x) => line(`M${n(x)} ${n(-0.44)}q${n(-0.06)} ${n(-0.06)} 0 ${n(-0.12)}t0 ${n(-0.12)}`, "#ffb35c", 0.045)).join("")}`;
  if (kind === "dish") return `${box("#e9ebef")}${line(`M${n(-0.36)} ${n(-1.03)}h${n(0.44)}`, "#9aa1ad")}${dot(0.32, -1.03, 0.045, "#4fbf82")}<rect x="${n(-0.4)}" y="${n(-0.92)}" width="${n(0.8)}" height="${n(0.7)}" rx="${n(0.07)}" fill="#26405a"/>${[-0.2, 0, 0.2].map((x) => `<ellipse cx="${n(x)}" cy="${n(-0.55)}" rx="${n(0.07)}" ry="${n(0.22)}" fill="#f5f6f8" stroke="#8fb9d8" stroke-width="${n(0.03)}"/>`).join("")}${line(`M${n(-0.33)} ${n(-0.3)}h${n(0.66)}`, "#8fd2f5", 0.05)}`;
  if (kind === "car") return `<path d="M${n(-0.68)} ${n(-0.2)}V${n(-0.46)}q0 ${n(-0.12)} ${n(0.13)} ${n(-0.14)}l${n(0.14)} ${n(-0.03)}l${n(0.16)} ${n(-0.24)}q${n(0.05)} ${n(-0.08)} ${n(0.15)} ${n(-0.08)}h${n(0.26)}q${n(0.09)} 0 ${n(0.15)} ${n(0.07)}l${n(0.2)} ${n(0.24)}l${n(0.1)} ${n(0.03)}q${n(0.1)} ${n(0.03)} ${n(0.1)} ${n(0.13)}V${n(-0.2)}z" fill="#eef1f5"/><path d="M${n(-0.23)} ${n(-0.62)}l${n(0.12)} ${n(-0.19)}q${n(0.03)} ${n(-0.05)} ${n(0.09)} ${n(-0.05)}h${n(0.06)}v${n(0.24)}zM${n(0.1)} ${n(-0.62)}v${n(-0.24)}h${n(0.1)}q${n(0.05)} 0 ${n(0.09)} ${n(0.05)}l${n(0.15)} ${n(0.19)}z" fill="#2a3850"/>${dot(0.62, -0.44, 0.045, "#ffd978")}${dot(-0.62, -0.44, 0.04, "#e5533f")}${wheel(-0.38, 0.15, -0.15)}${wheel(0.4, 0.15, -0.15)}${dot(-0.38, -0.15, 0.06, "#aab0bb")}${dot(0.4, -0.15, 0.06, "#aab0bb")}`;
  return `${wheel(-0.28)}${wheel(0.28)}<rect x="${n(-0.5)}" y="${n(-0.24)}" width="${n(1)}" height="${n(0.12)}" rx="${n(0.04)}" fill="#6f7682"/><rect x="${n(-0.02)}" y="${n(-0.74)}" width="${n(0.52)}" height="${n(0.42)}" rx="${n(0.08)}" fill="#3f86c9"/>${[0.12, 0.24, 0.36].map((x) => line(`M${n(x)} ${n(-0.68)}v${n(0.3)}`, "#2a659c", 0.04)).join("")}<rect x="${n(-0.36)}" y="${n(-1.08)}" width="${n(0.16)}" height="${n(0.3)}" fill="#c9ced8"/><rect x="${n(-0.42)}" y="${n(-1.14)}" width="${n(0.28)}" height="${n(0.09)}" rx="${n(0.03)}" fill="#eef1f5"/>${dot(-0.26, -0.54, 0.28, "#eef1f5")}${dot(-0.26, -0.54, 0.17, "#2a3850")}${[0, 60, 120].map((turn) => `<path d="M0 ${n(-0.14)}V${n(0.14)}" transform="translate(${n(-0.26)} ${n(-0.54)}) rotate(${turn})" stroke="#5fb3ec" stroke-width="${n(0.05)}" stroke-linecap="round"/>`).join("")}`;
}

const nameOf = (t: LiveDraw, role: string): string => (t.role(role)[0] === undefined ? "" : t.nameOf(t.role(role)[0]!).replace(/\s+(plug|switch|power|start)$/i, ""));
/** What rolls: the picked one, else by the words in the name of what it starts. */
function thingOf(t: LiveDraw): { kind: Thing; name: string; icon: string } {
  const choices = t.face.set.find((one) => one.key === "type")?.choices ?? [];
  const words = `${t.own ?? ""} ${wordsOf(t.role("start")[0])}`.toLowerCase();
  // The name a person gave the tile says it too, where they picked nothing.
  const heard = t.chosen("type") !== undefined ? undefined : choices.find((one) => (one.words ?? []).some((word) => new RegExp(`\\b${word}\\b`).test(words)))?.value;
  const chosen = heard ?? t.option("type") ?? "washer";
  const choice = choices.find((one) => one.value === chosen) ?? choices[0];
  return { kind: (choice?.value ?? "washer") as Thing, name: t.own ?? (t.role("start").length > 0 && !t.sample ? nameOf(t, "start") : choice?.label ?? "Washer"), icon: choice?.icon ?? "washer.fill" };
}
/** Where a price stands between the lowest and the highest that are known. */
export function priceColor(price: number, list: readonly number[]): string {
  const [low, high] = [Math.min(...list), Math.max(...list)];
  if (high <= low * 1.15 || high === low) return "#46cf82";
  const part = (price - low) / (high - low);
  return part <= 0.25 ? "#46cf82" : part <= 0.5 ? "#e3c04a" : part <= 0.75 ? "#f0913f" : "#ee5d4c";
}
/** Hours from now to the start that is planned: a date and time, a time or a
 * delay holds it. What a switch waits for the panel does not see. */
function plannedIn(entity: LiveEntity | undefined, now = new Date()): number | undefined {
  if (isGone(entity)) return undefined;
  const id = entity!.entity_id;
  const state = String(entity!.state);
  const time = /^(\d{1,2}):(\d{2})/.exec(state);
  if (time !== null && /^(time|input_datetime)\./.test(id)) return ((Number(time[1]) + Number(time[2]) / 60 - now.getHours() - now.getMinutes() / 60 + 24) % 24);
  const minutes = /^(datetime|input_datetime|number)\./.test(id) ? minutesOf(entity, now.getTime()) : undefined;
  return minutes === undefined || minutes <= 0 ? undefined : minutes / 60;
}

/** When it starts, by its own plan or where the prices are lowest, and what that costs. */
function startOf(t: LiveDraw) {
  const thing = thingOf(t);
  const p = pricesOf(t);
  const now = hourOf(t);
  const runs = numberOption(t, "hours") ?? 2;
  const planned = t.sample ? 5 : plannedIn(t.role("start")[0]);
  const from = p === undefined || !p.known ? 0 : clamp(planned ?? cheapestStart(p.list, runs), 0, Math.max(0, p.list.length - 1));
  const uses = t.sample ? 1.9 : numberOption(t, "uses");
  const costs = (start: number) => cents((p === undefined ? 0 : meanPrice(p.list, start, runs)) * (uses ?? 1), p?.code ?? "");
  const clock = hourWords(startHour(now, from));
  // A time somebody set, not only the best one.
  const isPlan = t.sample || planned !== undefined;
  return { thing, p, now, runs, uses, from, clock, costs, isPlan };
}

export const cheaphills: LiveStill = (t) => {
  const { thing, p, now, runs, uses, from, clock, costs, isPlan } = startOf(t);
  if (isLow(t)) return lowRow(t, thing.icon, thing.name, p === undefined ? "No prices yet" : !p.known ? costs(0) : from < 0.25 ? "Now" : clock, false);
  const b = frameOf(t, t.box.w < 240);
  const { W, H, w, id } = b;
  const q = w ? 22 : H < 150 ? 24 : 32;
  const y0 = w ? 52 : 52 + q * 1.15;
  const y1 = H - (w ? 23 : 30);
  if (p === undefined) return { cls: cls(b, false), body: html`${svg(b, `<path d="M0 ${f(y1 - 8)}H${f(W)}" stroke="#ffffff40" stroke-width="${w ? 3 : 4}"/>`)}<div class="pad">${said("nm", "No prices yet", inside(b), b)}${w ? nothing : said("sub", "They come once a day", inside(b), b)}</div>` };
  const list = p.list;
  // As wide as the prices go, and at most 23 hours.
  const span = clamp(list.length - 1, 2, 23);
  const [low, high] = [Math.min(...list), Math.max(...list)];
  const px = (h: number) => (h / span) * W;
  const py = (c: number) => y1 - 4 - (high === low ? 0.3 : 0.075 + ((c - low) / (high - low)) * 0.85) * (y1 - y0);
  const price = (i: number) => list[clamp(i, 0, list.length - 1)]!;
  const points = Array.from({ length: span * 6 + 1 }, (_, i) => {
    const [k, z] = [Math.floor(i / 6), (i % 6) / 6];
    const [a, c, d, e] = [price(k - 1), price(k), price(k + 1), price(k + 2)];
    return [px(i / 6), py(0.5 * (2 * c + (d - a) * z + (2 * a - 5 * c + 4 * d - e) * z * z + (3 * c - a - 3 * d + e) * z * z * z))] as const;
  });
  const spot = (h: number) => points[clamp(Math.round(h * 6), 0, points.length - 1)]!;
  const path = (all: readonly (readonly [number, number])[]) => all.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("");
  const line = path(points);
  const half = (q * 0.74 * span) / W;
  const mid = clamp(from + runs / 2, half, span - half);
  const [m1, m2, here] = [spot(mid - 0.4), spot(mid + 0.4), spot(mid)];
  const lean = clamp((Math.atan2(m2[1] - m1[1], m2[0] - m1[0]) * 180) / Math.PI, -24, 24);
  const seg = points.filter(([x]) => x >= px(from) - 0.5 && x <= px(from + runs) + 0.5);
  const band = priceColor(meanPrice(list, from, runs), list);
  const best = p.known && meanPrice(list, from, runs) <= meanPrice(list, cheapestStart(list, runs), runs) * 1.02 + 1e-9;
  const every = W < 180 ? 12 : span < 12 ? 3 : 6;
  const edge = w ? 26 : 20;
  const labels: string[] = [];
  for (let hour = Math.ceil(now / every) * every, free = 0; hour - now <= span; hour += every) {
    const x = Math.max(px(hour - now), edge);
    if (x < free || x > W - edge) continue;
    free = x + (w ? 46 : 52);
    labels.push(`<text x="${f(x)}" y="${f(H - (w ? 8 : 10))}" text-anchor="middle" fill="#ffffffa8" font-size="${w ? 11 : 12}" font-weight="500">${hourWords(hour)}</text>`);
  }
  const at = from < 0.25 ? "now" : `at ${hourWords(startHour(now, from), true)}`;
  const plan = isPlan || from < 0.25;
  const title = !p.known ? [`${thing.name} now`, "Now"] : W < 190 && b.watch ? [from < 0.25 ? "Now" : clock] : plan ? [`${thing.name} ${at}`, from < 0.25 ? "Now" : clock] : [`Cheapest ${at}`, `Cheapest at ${clock}`, clock];
  const sub = uses === undefined ? (from < 0.25 ? [`${costs(from)} a kWh`] : [`${costs(from)} a kWh, now ${costs(0)}`, `${costs(from)}, now ${costs(0)}`]) : from < 0.25 ? [costs(from)] : [`${costs(from)}, now it is ${costs(0)}`, `${costs(from)}, now ${costs(0)}`];
  return { cls: cls(b, false), body: html`${svg(b, `<defs>${lg(id + "l", list.slice(0, span + 1).map((c, i) => [f(i / span, 3), priceColor(c, list)] as const), 'x2="1" y2="0"')}${lg(id + "m", [[0, "#fff", 0.42], [1, "#fff", 0]])}${lg(id + "o", [[0, band, 0.6], [1, band, 0]])}<mask id="${id}k"><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}m)"/></mask></defs>
<path d="${line}V${f(H)}H0Z" fill="url(#${id}l)" mask="url(#${id}k)" opacity=".62"/>${seg.length < 2 ? "" : `<path d="${path(seg)}V${f(H)}H${f(seg[0]![0])}Z" fill="url(#${id}o)"/>`}<path d="${line}" fill="none" stroke="url(#${id}l)" stroke-width="${w ? 3 : 4}" stroke-linejoin="round"/>
<g transform="translate(${f(px(mid))} ${f(here[1] - (w ? 1.5 : 2))}) rotate(${f(lean)})">${rolling(thing.kind, q)}</g>${labels.join("")}`)}
    <div class="pad" style=${`padding:${b.watch ? "8px 11px" : b.small ? "8px 10px" : "12px 14px"}`}><div class="row" style="align-items:flex-start"><div class="col sp">${said("nm", title, W - (w ? (W < 130 ? 22 : 66) : 28 + 104), b)}${w ? nothing : said("sub", sub, W - 28 - 104, b)}</div>${w
      ? W < 130 ? nothing : html`<div class="nm" style=${`flex:none;color:${best ? "#7be8ae" : "#fff"}`}>${costs(from)}</div>`
      : p.known ? html`<div class=${`chip${best ? " on" : ""}`} style="--c:#2b8f58">${best ? t.symbol("checkmark", 12) : nothing}Cheapest</div>` : nothing}</div></div>` };
};

// ── yes or no ────────────────────────────────────────────────────────────

interface Answer { ask: string[]; yes: boolean | undefined; why: string[] }
/** At what hour it is a good deal cheaper, or nothing. */
export function betterHour(p: Prices, runs: number): { from: number; saves: number } | undefined {
  const [now, from] = [meanPrice(p.list, 0, runs), cheapestStart(p.list, runs)];
  const saves = now <= 0 ? 0 : 1 - meanPrice(p.list, from, runs) / now;
  return saves >= 0.25 ? { from, saves } : undefined;
}
/** "Run the dryer?", and "Dryer?" where there is less room. */
const brief = (ask: string): string[] => { const rest = ask.replace(/^\s*(run|start|use|charge|turn on) (the )?/i, ""); return rest === ask ? [ask] : [ask, rest.charAt(0).toUpperCase() + rest.slice(1)]; };
export function answerOf(t: LiveDraw): Answer {
  if (t.sample) return { ask: ["Run the dryer?", "Dryer?"], yes: false, why: ["At 1 AM it costs half", "Wait for 1 AM"] };
  const own = [textOption(t, "yes"), textOption(t, "no")] as const;
  const words = (yes: boolean, ...why: string[]) => ({ yes, why: own[yes ? 0 : 1] === "" ? why : [own[yes ? 0 : 1]] });
  const typed = textOption(t, "ask");
  const unknown = (ask: string[], why: string) => ({ ask: ask, yes: undefined, why: [why] });
  if (t.entity !== undefined) {
    const name = t.name.replace(/\?$/, "");
    const ask = brief(typed === "" ? `${name}?` : typed);
    if (isGone(t.entity)) return unknown(ask, NO_READING);
    const since = sinceWords(t.entity);
    return { ask, ...words(t.entity.state === "on", since === undefined ? "" : `Since ${since}`) };
  }
  const starts = nameOf(t, "start");
  const means = t.option("means");
  const short = starts.charAt(0).toUpperCase() + starts.slice(1);
  const ask = typed !== "" ? brief(typed) : t.own !== undefined ? brief(t.own) : starts !== "" ? [`Run the ${starts.toLowerCase()}?`, `${short}?`] : means === "sun" ? ["Is there sun to spare?", "Sun to spare?"] : means === "battery" ? ["Is the battery full enough?", "Battery full?"] : ["Is power cheap?", "Cheap now?"];
  if (means === "sun") {
    const grid = powerOf(t, "grid");
    if (grid === undefined) return unknown(ask, "No reading");
    return { ask, ...(-grid >= (numberOption(t, "spare") ?? 1) ? words(true, `${(-grid).toFixed(1)} kW to spare`) : words(false, "Not enough sun")) };
  }
  if (means === "battery") {
    const level = isGone(t.role("level")[0]) ? undefined : numberOf(t.role("level")[0]);
    if (level === undefined) return unknown(ask, "No reading");
    return { ask, ...(level >= (numberOption(t, "over") ?? 50) ? words(true, "The battery has enough", "On battery") : words(false, `Only ${Math.round(level)}% in the battery`, `Only ${Math.round(level)}%`)) };
  }
  const p = pricesOf(t);
  // One price and no hours to compare it with is no answer.
  if (p === undefined || !p.known) return unknown(ask, "No prices yet");
  const better = betterHour(p, numberOption(t, "hours") ?? 2);
  if (better === undefined) return { ask, ...words(true, p.list.length < 4 ? "No cheaper hour is known" : "Power is cheap now", "Cheap now") };
  const hour = hourWords(startHour(hourOf(t), better.from));
  return { ask, ...words(false, better.saves >= 0.45 && better.saves <= 0.55 ? `At ${hour} it costs half` : `At ${hour} it costs ${Math.round(better.saves * 100)}% less`, `Wait for ${hour}`) };
}

export const yesno: LiveStill = (t) => {
  const s = answerOf(t);
  const word = s.yes === undefined ? "Not known" : s.yes ? "Yes" : "No";
  if (isLow(t)) return lowRow(t, "questionmark", s.ask[0]!, word, s.yes === undefined);
  const b = frameOf(t);
  const large = b.watch ? (b.H < 84 ? 32 : 38) : t.box.rows < 5 || t.box.cols < 5 || b.W < 150 ? 50 : 80;
  return { cls: cls(b, false, s.yes === true ? "yy" : ""), body: html`<div class="pad" style=${b.w ? "padding:8px 10px" : ""}>${said("nm", s.ask, inside(b), b)}<div class="an end" style=${`font-size:${large}px;margin-left:${large === 80 ? -4 : -2}px;line-height:${b.watch && b.H >= 84 ? 1 : 0.92}`}>${s.yes === undefined ? html`<span class="ds"></span>` : word}</div>${said("sub", s.yes === undefined && !b.w ? [`Not known. ${s.why[0]}`, s.why[0]!] : s.why, inside(b), b, `margin-top:${b.w ? 0 : 4}px`)}</div>` };
};

// ── the receipt ──────────────────────────────────────────────────────────

/** One day on the paper. `lines` holds what each device cost, or used where no
 * price is known; `hours` what the house used in each. */
export interface Bill { empty: boolean; head: string; date: string; day: string; lines: readonly (readonly [name: string, value: number])[]; total: number | undefined; unit: string; hours: readonly number[] }
const DEVICE = /\s+(energy|power|consumption|usage|use|cost|today|total|daily)\b/gi;
export function billOf(t: LiveDraw, now = new Date()): Bill {
  if (t.sample) return { empty: false, head: "Today", date: "Dec 23", day: "23", lines: [["Heating", 1.42], ["Hot water", 0.98], ["Car", 1.02], ["Kitchen", 0.61], ["The rest", 0.56]], total: 4.59, unit: "USD", hours: USED.map((v, i) => (i <= 21 ? v * (1 + 0.25 * Math.sin(i * 2.1)) : 0)) };
  const date = now.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const past = pastOf(t);
  const each = (all: readonly LiveEntity[]) => all.flatMap((one) => { const v = sumOf(slotsOf(past, [one.entity_id])) ?? todayOf(one, now); return v === undefined ? [] : [[one, v] as const]; });
  const ids = (all: readonly LiveEntity[]) => all.map((one) => one.entity_id);
  const costs = t.entity === undefined ? t.role("cost") : [t.entity];
  const meters = t.role("meter");
  const add = (all: readonly (readonly [LiveEntity, number])[]) => (all.length === 0 ? undefined : all.reduce((sum, [, v]) => sum + v, 0));
  const [paid, used] = [add(each(costs)), add(each(meters))];
  // A cost that counts for longer than a day is said as it stands, with no day.
  const counted = paid === undefined ? costs.filter((one) => !isGone(one)).map((one) => numberOf(one)).filter((one) => one !== undefined) : [];
  const devices = each(t.role("lines"));
  // The roof and the battery feed the devices too: the house used at least what
  // they did, so the lines are never more than the total.
  const all = Math.max(used ?? 0, add(devices) ?? 0);
  const total = paid ?? (counted.length > 0 ? counted.reduce((a, v) => a + v, 0) : used === undefined ? undefined : all);
  const priced = paid !== undefined || counted.length > 0;
  const rate = !priced ? 1 : paid !== undefined && used !== undefined && all > 0 ? paid / all : undefined;
  const lines = rate === undefined || total === undefined ? [] : devices.map(([one, v]) => [t.nameOf(one).replace(DEVICE, "").trim() || t.nameOf(one), v * rate] as [string, number]).sort((a, b) => b[1] - a[1]);
  const rest = total === undefined ? 0 : total - lines.reduce((a, [, v]) => a + v, 0);
  const hours = slotsOf(past, ids(meters)) ?? slotsOf(past, ids(costs)) ?? [];
  return { empty: total === undefined, head: counted.length > 0 ? "So far" : "Today", date, day: String(now.getDate()), lines: lines.length === 0 ? [] : [...lines, ["The rest", Math.max(0, rest)]], total, unit: priced || total === undefined ? String(costs[0]?.attributes?.unit_of_measurement ?? "") : "kWh", hours: hours.map((v) => v ?? 0) };
}
const totalWords = (s: Bill): string => (isMoney(s.unit) ? money(s.total ?? 0, s.unit) : `${(s.total ?? 0).toFixed(1)}${s.unit === "" ? "" : ` ${s.unit}`}`);

export const daybill: LiveStill = (t) => {
  const s = billOf(t);
  if (isLow(t)) return lowRow(t, "dollarsign.circle.fill", names(t, s.unit === "kWh" ? "Used today" : s.head === "Today" ? "Today costs" : "Costs so far"), s.empty ? "No prices yet" : totalWords(s), false);
  const b = frameOf(t);
  const { W, H, watch: w, id } = b;
  const mg = w ? 7 : 14;
  const pw = W - mg * 2;
  const top = w ? 9 : 14;
  const ph = H - top - (w ? 14 : 19);
  const z = w ? 6 : 7;
  const n = Math.round(pw / z);
  const tooth = pw / n;
  const edge = `M0 0H${f(pw)}V${f(ph - z * 0.6)}${Array.from({ length: n }, (_, k) => `L${f(pw - (k + 0.5) * tooth)} ${f(ph)}L${f(pw - (k + 1) * tooth)} ${f(ph - z * 0.6)}`).join("")}Z`;
  const fits = Math.min(5, Math.floor((ph - 116) / 17));
  const few = w || fits < 2 || s.lines.length === 0;
  const own = s.lines.slice(0, -1);
  const list = few ? [] : own.length < fits ? s.lines : [...own.slice(0, fits - 1), ["The rest", s.lines.slice(fits - 1).reduce((a, [, v]) => a + v, 0)] as const];
  const px = pw - (w ? 18 : 24);
  const step = px / 24;
  const most = Math.max(...s.hours, 0.1);
  const bars = s.hours.map((v, k) => (v > 0 ? `<rect x="${f(k * step)}" y="0" width="${f(clamp((v / most) * 0.9, 0.16, 0.9) * step)}" height="24" fill="#26241f"/>` : "")).join("");
  const total = totalWords(s);
  // The bars are as high as the paper under the price allows.
  const barsHigh = Math.min(24, ph - (w ? 10 + 16 + 9 + 27 + 5 : 9 + 18 + 11 + (few ? 0 : list.length * 17 + 11) + 26 + 7) - (w ? 5 : 8));
  // Letters all as wide: what fits is counted.
  const large = Math.min(21, f((px - (w ? 0 : 52)) / (total.length * 0.57)));
  const value = (v: number) => v.toLocaleString(undefined, { minimumFractionDigits: s.unit === "kWh" ? 1 : 2, maximumFractionDigits: s.unit === "kWh" ? 1 : 2 });
  const short = (name: string, much: string) => { const room = Math.floor(px / 7.1) - much.length - 1; const words = name.split(/\s+/); while (words.length > 1 && words.join(" ").length > room) words.pop(); return words.join(" ").slice(0, Math.max(room, 4)); };
  const weekday = t.sample ? "Wed" : new Date().toLocaleDateString(undefined, { weekday: "short" });
  return { cls: cls(b, false), body: html`${svg(b, `<defs>${lg(id + "p", [[0, "#b9b2a1"], [0.07, "#f3eee1"], [1, "#ece5d4"]])}</defs><path transform="translate(${mg + 1.5} ${top + 3})" d="${edge}" fill="#000" opacity=".35"/><path transform="translate(${mg} ${top})" d="${edge}" fill="url(#${id}p)"/><rect x="${mg - (w ? 4 : 7)}" y="${top - (w ? 4 : 6)}" width="${f(pw + (w ? 8 : 14))}" height="${w ? 6 : 9}" rx="${w ? 3 : 4.5}" fill="#08090a"/><rect x="${mg - (w ? 4 : 7)}" y="${top + (w ? 1.5 : 2.5)}" width="${f(pw + (w ? 8 : 14))}" height="1" rx=".5" fill="#fff" opacity=".25"/>
${Array.from({ length: 7 }, (_, k) => `<circle cx="${f(W / 2 + (3 - k) * (w ? 8 : 10))}" cy="${f(H - (w ? 6 : 9))}" r="${w ? 1.7 : 2.3}" fill="#fff" opacity="${k === 0 ? 1 : 0.3}"/>`).join("")}`)}
    <div class="pp" style=${`left:${mg}px;top:${top}px;width:${f(pw)}px;height:${f(ph)}px`}>${s.empty ? html`<p class="h">${w ? "No prices" : "No prices yet"}</p>` : html`<p class="h"><span>${w && s.head === "Today" ? weekday : s.head}</span><span style="font-weight:500">${w ? s.day : s.date}</span></p><div class="d"></div>
      ${few ? nothing : html`${list.map(([name, v]) => html`<p><span>${short(name, value(v))}</span><span>${value(v)}</span></p>`)}<div class="d"></div>`}<p class="t"><span>${w ? "" : "Total"}</span><span style=${`font-size:${large}px`}>${total}</span></p>${bars === "" || barsHigh < 9 ? nothing : html`<div style=${`margin-top:${w ? 5 : 7}px;position:relative;height:${f(barsHigh)}px;overflow:hidden`}>${svg({ ...b, W: px, H: barsHigh }, bars)}</div>`}`}</div>` };
};

// ── the tape measure ─────────────────────────────────────────────────────

interface Tape { off: boolean; name: string; short: string; v: number; goal: number | undefined; last?: boolean; day: number; days: number; unit: string }
/** Which day of the month it is, and of how many, where it starts on `first`. */
export function monthPlace(now: Date, first: number): { day: number; days: number } {
  const start = new Date(now.getFullYear(), now.getMonth() - (now.getDate() < first ? 1 : 0), first);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, first);
  const days = (a: Date, z: Date) => Math.round((z.getTime() - a.getTime()) / 86_400_000);
  return { day: days(start, new Date(now.getFullYear(), now.getMonth(), now.getDate())) + 1, days: days(start, end) };
}
function tapeOf(t: LiveDraw): Tape {
  if (t.sample) return { off: false, name: t.own ?? "Power bill", short: "Power bill", v: 84, goal: 120, day: 23, days: 31, unit: "USD" };
  const all = t.entity === undefined ? t.role("cost") : [t.entity];
  const known = all.filter((one) => !isGone(one)).map((one) => numberOf(one)).filter((one) => one !== undefined);
  const limit = t.role("limit")[0];
  const from = numberOption(t, "from") ?? 1, now = new Date();
  const place = monthPlace(now, from);
  // This month by its days, and the one before it where no limit is set.
  const days = pastDays(t, all.map((one) => one.entity_id), 62);
  const month = sumOf(days?.slice(-place.day).filter((v) => v !== undefined));
  const before = monthPlace(new Date(now.getFullYear(), now.getMonth(), now.getDate() - place.day), from).days;
  const last = days?.slice(0, -place.day).slice(-before).filter((v) => v !== undefined) ?? [];
  const own = (isGone(limit) ? undefined : numberOf(limit)) ?? numberOption(t, "max");
  const goal = own ?? (last.length >= before - 2 ? sumOf(last) : undefined);
  return { off: known.length === 0, name: t.own ?? (t.entity === undefined ? "Power bill" : t.name), short: t.name, v: month ?? known.reduce((a, v) => a + v, 0), goal, last: own === undefined && goal !== undefined, ...place, unit: String(all[0]?.attributes?.unit_of_measurement ?? "").trim() };
}
const amount = (s: Tape, v: number): string => (Math.abs(v) < 9.95 && !isMoney(s.unit) ? `${amountOf(v)}${s.unit === "" ? "" : ` ${s.unit}`}` : money(Math.round(v), s.unit, true));
/** Where today should be, and what the difference is called. */
export function planOf(s: Pick<Tape, "v" | "goal" | "day" | "days">): { pace: number; over: boolean; on: boolean } | undefined {
  if (s.goal === undefined || s.goal <= 0) return undefined;
  const pace = (s.goal * s.day) / s.days;
  return { pace, over: s.v > pace * 1.02, on: Math.abs(s.v - pace) <= pace * 0.02 };
}
const planWords = (s: Tape): string => { const p = planOf(s); return p === undefined ? "So far" : p.on ? (s.last ? "As last month" : "On plan") : `${amount(s, Math.abs(p.pace - s.v))} ${s.last ? `${p.over ? "more" : "less"} than last month` : `${p.over ? "over" : "under"} plan`}`; };

export const tapelimit: LiveStill = (t) => {
  const s = tapeOf(t);
  if (isLow(t)) return lowRow(t, "flag.fill", [s.name, s.short], s.off ? NO_READING : amount(s, s.v), s.off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const r = W - (w ? 12 : 20);
  const most = Math.max(s.goal ?? s.v * 1.35, s.v, 1) * 1.04;
  const sc = r / most;
  const th = w ? 22 : 36;
  const ty = H - th - (w ? 21 : 32);
  const plan = s.off ? undefined : planOf(s);
  const ten = 10 ** Math.floor(Math.log10(most) - 2);
  const major = [1, 2, 4, 5, 10, 20, 40, 50, 100, 200, 400, 500, 1000].map((k) => k * ten).find((k) => k * sc >= (w ? 36 : 46)) ?? most;
  const parts = w ? 4 : 8;
  const hx = s.off ? 14 : s.v * sc;
  let marks = "";
  for (let i = 1; (i * major) / parts <= most; i++) {
    const v = (i * major) / parts;
    const x = v * sc;
    if (s.off || x > hx) break;
    const whole = i % parts === 0;
    marks += `<path d="M${f(x)} ${f(ty)}v${f(th * (whole ? 0.95 : i % (parts / 2) === 0 ? 0.42 : 0.26))}" stroke="#1d1a10" stroke-width="${whole ? 1.6 : 1.1}"/>${whole ? `<text x="${f(x - 4)}" y="${f(ty + th - (w ? 5 : 8))}" text-anchor="end" font-size="${w ? 12 : 15}" font-weight="700" fill="#1d1a10">${v >= 10_000 ? `${digits(v / 1000)}k` : digits(v)}</text>` : ""}`;
  }
  const gx = (s.goal ?? 0) * sc;
  const px = (plan?.pace ?? 0) * sc;
  const y = f(ty + th + (w ? 15 : 18));
  const word = (x: number, words: string, anchor: string, color: string) => `<text x="${f(x)}" y="${y}" text-anchor="${anchor}" font-size="${w ? 11 : 12}" font-weight="600" fill="${color}">${esc(words)}</text>`;
  const goal = s.goal === undefined ? "" : isMoney(s.unit) ? money(s.goal, s.unit, true) : Math.round(s.goal).toLocaleString();
  // The day stands left of its mark, or right of it early in the month.
  const early = px < (w ? 46 : 54);
  const value = s.off ? "" : amount(s, s.v);
  const right = wordsWidth(value, b.watch ? 13 : 14.5);
  const line = html`<span style=${plan?.over === true ? "color:#ffb45c" : ""}>${planWords(s)}</span>`;
  return { cls: cls(b, s.off), body: html`${svg(b, `<defs>${lg(id + "y", [[0, "#d9a800"], [0.18, "#ffdb3d"], [0.6, "#ffcb1f"], [1, "#c28f00"]])}${lg(id + "m", [[0, "#e8ebf0"], [1, "#7d838e"]])}</defs>${plan === undefined || gx <= hx ? "" : `<path d="M${f(hx)} ${f(ty + th / 2)}H${f(gx)}" stroke="#ffffff38" stroke-width="2" stroke-dasharray="2 5"/>`}
<rect x="-20" y="${f(ty + 3)}" width="${f(hx + 20)}" height="${th}" fill="#000" opacity=".35"/><rect x="-20" y="${f(ty)}" width="${f(hx + 20)}" height="${th}" fill="url(#${id}y)"/>${marks}<rect x="${f(hx - 3)}" y="${f(ty - 1)}" width="${w ? 4 : 6}" height="${th + (w ? 3 : 4)}" rx="1" fill="url(#${id}m)"/>
${plan === undefined ? "" : `<path d="M${f(gx)} ${f(ty - (w ? 3 : 4))}V${f(ty + th + (w ? 3 : 4))}" stroke="#ff6b57" stroke-width="${w ? 2 : 2.5}" stroke-linecap="round"/>${px + (early ? (w ? 46 : 54) : w ? 7 : 9) < Math.min(gx, W - (w ? 24 : 28)) - wordsWidth(goal, w ? 11 : 12) / 2 ? word(Math.min(gx, W - (w ? 24 : 28)), goal, "middle", "#ff9384") : ""}<path d="M${f(px)} ${f(ty + th + (w ? 5 : 7))}l${w ? 4 : 5.5} ${w ? 6 : 8}h${w ? -8 : -11}z" fill="#fff"/>${word(px + (early ? 1 : -1) * (w ? 7 : 9), `Day ${s.day}`, early ? "start" : "end", "#ffffffc8")}`}`)}
    <div class="pad" style=${`padding:${w ? "7px 10px" : "12px 14px"}`}><div class="row" style="align-items:baseline;gap:6px">${said("nm", [s.name, s.short], inside(b) - (W < 130 ? 0 : right + 6), b, "flex:1")}${W < 130 ? nothing : html`<div class="nm" style="flex:none">${value}</div>`}</div><div class="sub">${s.off ? NO_READING : W < 130 ? value : line}</div></div>` };
};

// ── for a whole style ────────────────────────────────────────────────────

const words = (t: LiveDraw, more: Partial<LivePlain>): LivePlain => ({ kind: { is: "words" }, icon: t.icon, name: t.name, value: "", unit: "", line: "", tone: "rest", buttons: [], isGone: false, ...more });
export const PRICE_PLAIN: Readonly<Record<string, (t: LiveDraw) => LivePlain>> = {
  yesno: (t) => { const s = answerOf(t); return words(t, { name: s.ask[0]!, value: s.yes === undefined ? "?" : s.yes ? "Yes" : "No", line: s.why[0] ?? "", tone: s.yes === true ? "good" : "rest", isGone: s.yes === undefined }); },
  cheaphills: (t) => {
    const { thing, p, from, clock, costs, isPlan } = startOf(t);
    if (p === undefined) return words(t, { icon: thing.icon, name: thing.name, value: t.box.watch ? "No prices" : "No prices yet", line: "They come once a day", isGone: true });
    return words(t, { icon: thing.icon, name: isPlan || !p.known ? thing.name : "Cheapest", value: !p.known ? costs(0) : from < 0.25 ? "Now" : clock, line: !p.known ? "Now" : from < 0.25 ? costs(from) : `${costs(from)}, now ${costs(0)}`, tone: isPlan ? "good" : "rest" });
  },
  tapelimit: (t) => {
    const s = tapeOf(t);
    if (s.off) return words(t, { name: s.name, value: "?", line: NO_READING, isGone: true });
    return words(t, { kind: { is: "level", share: s.goal === undefined || s.goal <= 0 ? undefined : clamp(s.v / s.goal, 0, 1) }, name: s.name, value: amount(s, s.v), line: planWords(s), tone: planOf(s)?.over === true ? "warm" : "on" });
  },
};

export const PRICE_STYLES = `
.k-yesno .an{font-weight:700;letter-spacing:-.055em;white-space:nowrap}.root .k-yesno.yy{background:linear-gradient(160deg,#3ecb7d,#15824a)}.k-yesno.yy .sub{color:#fffffff0}
.k-yesno .ds{display:inline-block;width:.62em;height:.13em;border-radius:.07em;background:#ffffff70;vertical-align:.28em;margin-left:.04em}
.root .k-daybill{background:linear-gradient(#2b2d33,#1a1b1f)}.k-daybill .pp{position:absolute;color:#26241f;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:9px 12px 0}
.k-daybill .pp p{margin:0;display:flex;justify-content:space-between;font-size:12px;line-height:17px;font-weight:500;white-space:nowrap;letter-spacing:-.02em}.k-daybill .pp .d{height:1px;margin:5px 0;background:repeating-linear-gradient(90deg,#26241f99 0 4px,transparent 4px 7px)}
.k-daybill .pp .h{font-size:14px;line-height:18px;font-weight:700}.k-daybill .pp .t{font-size:21px;line-height:26px;font-weight:700;letter-spacing:-.04em;align-items:baseline}.k-daybill .pp .t span:first-child{font-size:14px;letter-spacing:-.02em}
.wx .k-daybill .pp{padding:10px 9px 0}.wx .k-daybill .pp p{font-size:11px;line-height:15px}.wx .k-daybill .pp .t{font-size:21px;line-height:27px;justify-content:center}.wx .k-daybill .pp .d{margin:4px 0}.wx .k-daybill .pp .h{font-size:12.5px;line-height:16px}`;
