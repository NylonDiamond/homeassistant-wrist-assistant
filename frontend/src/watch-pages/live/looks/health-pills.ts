// The stills of medicines: who takes what next, and their amber bottles
// (tiles/health.js of docs/new-subjects-mocks-2026-12 in the app repo). They live
// in the family book. The rules are the app's (LivePills.swift): it says what is
// due and what was taken, never what to do about it.

import { type TemplateResult, html, nothing } from "lit";
import type { LivePlain } from "../dress/plain.js";
import { firstFit, line, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, clockWords, f, grown, lg, lh, rg, rnd, scene, times } from "./machines-kit.js";

type Row = Readonly<Record<string, unknown>>;
type Form = "tablet" | "capsule" | "softgel";
export interface Person { id: string; name: string; color: string }
export interface Medicine { id: string; who: string; name: string; dose: string; times: readonly number[]; days: readonly number[]; needed: boolean; left: number | undefined; full: number | undefined; form: Form; since: string }
export interface Dose { medicine: Medicine; minute: number; taken: string | undefined }
export interface Pills { people: Person[]; medicines: Medicine[]; doses: Dose[]; minute: number; after: (Dose & { ahead: number }) | undefined; weekday: number }

const COLORS = ["#4fa3ff", "#ff8a5b", "#5ed18a", "#c58bff", "#ffc94d", "#ff7fa8", "#4fd3d6", "#a8b4c8"];
const text = (v: unknown): string => (typeof v === "string" ? v : "");
const amount = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((one): one is Row => typeof one === "object" && one !== null) : []);
const minuteOf = (v: unknown): number | undefined => { const m = /^(\d\d):(\d\d)$/.exec(text(v)); return m === null ? undefined : Number(m[1]) * 60 + Number(m[2]); };
const hm = (minute: number): string => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
export const clock = (minute: number): string => clockWords(new Date(2026, 0, 5, Math.floor(minute / 60), minute % 60));

/** The minute of the home's day, and that day, by the zone the book says. */
function homeTime(at: Date, zone: string): { day: string; minute: number } {
  const part = (options: Intl.DateTimeFormatOptions) => {
    try { return new Intl.DateTimeFormat("en-CA", { ...options, ...(zone === "" ? {} : { timeZone: zone }) }).format(at); } catch { return new Intl.DateTimeFormat("en-CA", options).format(at); }
  };
  return { day: part({ year: "numeric", month: "2-digit", day: "2-digit" }), minute: minuteOf(part({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })) ?? 0 };
}
const dayAfter = (day: string, days: number): string => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
/** 0 is Monday, as the book counts. */
const weekdayOf = (day: string): number => (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;

const medicine = (one: Row): Medicine => ({
  id: text(one["id"]), who: text(one["who"]), name: text(one["name"]), dose: text(one["dose"]), times: (Array.isArray(one["times"]) ? one["times"] : []).map(minuteOf).filter((m): m is number => m !== undefined).sort((a, b) => a - b),
  days: (Array.isArray(one["days"]) ? one["days"] : []).filter((d): d is number => typeof d === "number"), needed: one["as_needed"] === true, left: amount(one["left"]), full: amount(one["full"]),
  form: one["form"] === "capsule" || one["form"] === "softgel" ? one["form"] : "tablet", since: text(one["since"]),
});

/** What the book says of the people on the tile; `who` empty is everybody, and
 * somebody who left the book is nobody. */
export function pillsOf(book: Row, who: string, now = new Date()): Pills {
  const { day, minute } = homeTime(now, text(book["time_zone"]));
  const everybody = rows(book["people"]).map((one, i): Person => ({ id: text(one["id"]), name: text(one["name"]), color: /^#[0-9a-f]{6}$/i.test(text(one["color"])) ? text(one["color"]) : COLORS[i % COLORS.length]! }));
  const medicines = rows(book["medicines"]).map(medicine).filter((one) => (who === "" || one.who === who) && everybody.some((p) => p.id === one.who));
  const taken = (book["taken"] ?? {}) as Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>>;
  const on = (date: string): Dose[] => medicines.filter((one) => !one.needed && one.since <= date && (one.days.length === 0 || one.days.includes(weekdayOf(date))))
    .flatMap((one) => one.times.map((at): Dose => { const t = amount(taken[date]?.[one.id]?.[hm(at)]); return { medicine: one, minute: at, taken: t === undefined ? undefined : clock(homeTime(new Date(t * 1000), text(book["time_zone"])).minute) }; }))
    .sort((a, b) => a.minute - b.minute || a.medicine.name.localeCompare(b.medicine.name));
  let after: Pills["after"];
  for (let ahead = 1; ahead <= 7 && after === undefined; ahead++) { const first = on(dayAfter(day, ahead))[0]; if (first !== undefined) after = { ...first, ahead }; }
  return { people: everybody.filter((p) => medicines.some((one) => one.who === p.id)), medicines, doses: on(day), minute, after, weekday: weekdayOf(day) };
}

/** The mock's families, for a tile with no home behind it. */
export function sampleBook(face: string): Row {
  const day = "2026-12-16", at = (h: number, m: number) => Date.UTC(2026, 11, 16, h, m) / 1000, one = (id: string, who: string, name: string, dose: string, list: string[], more: Row = {}) => ({ id, who, name, dose, times: list, ...more });
  const book = { today: day, time_zone: "UTC", people: [{ id: "alex", name: "Alex", color: "#5aa2ff" }, { id: "sam", name: "Sam", color: "#ff9d4d" }, { id: "mia", name: "Mia", color: "#41d48b" }] };
  return face === "pillbottles" ? {
    ...book, medicines: [one("evening", "alex", "Evening pill", "1 pill", ["22:00"], { left: 23, full: 30, form: "capsule" }), one("iron", "sam", "Iron", "1 pill", ["08:00"], { left: 6, full: 30 }), one("magnesium", "sam", "Magnesium", "2 pills", ["22:30"], { left: 34, full: 60 }), one("d", "mia", "Vitamin D", "1 pill", ["08:00"], { left: 38, full: 40, form: "softgel" })],
    taken: { [day]: { iron: { "08:00": at(8, 20) }, d: { "08:00": at(8, 4) } } },
  } : {
    ...book, medicines: [one("d", "alex", "Vitamin D", "1 pill", ["08:00"]), one("evening", "alex", "Evening pill", "1 pill", ["22:00"]), one("iron", "sam", "Iron", "1 pill", ["08:00"]), one("drops", "sam", "Eye drops", "2 drops", ["14:00"]), one("magnesium", "sam", "Magnesium", "2 pills", ["22:30"]), one("syrup", "mia", "Allergy syrup", "5 ml", ["07:30", "19:30"])],
    taken: { [day]: { d: { "08:00": at(8, 4) }, iron: { "08:00": at(8, 20) }, drops: { "14:00": at(14, 5) }, syrup: { "07:30": at(7, 31), "19:30": at(19, 36) } } },
  };
}
const SAMPLE_NOW = new Date(Date.UTC(2026, 11, 16, 21, 41));

type Shown = { pills: Pills } | { none: string; canAdd: boolean };
/** What the tile has to say, or why it has nothing. */
export function shownOf(t: LiveDraw): Shown {
  if (t.sample) return { pills: pillsOf(sampleBook(t.face.id), "", SAMPLE_NOW) };
  const book = t.answers.book("medicines"), who = t.option("who");
  if (book === null) return { none: "Needs a newer integration", canAdd: false };
  if (book === undefined) return t.card === true ? { pills: pillsOf(sampleBook(t.face.id), "", SAMPLE_NOW) } : { none: "Loading", canAdd: false };
  const pills = pillsOf(book, typeof who === "string" ? who : "");
  if (pills.medicines.length > 0) return { pills };
  return t.card === true ? { pills: pillsOf(sampleBook(t.face.id), "", SAMPLE_NOW) } : { none: "No medicines yet", canAdd: true };
}

const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const personOf = (p: Pills, one: Medicine): Person => p.people.find((x) => x.id === one.who) ?? { id: "", name: "", color: "#9aa2b0" };
const nextOf = (p: Pills): Dose | undefined => p.doses.find((d) => d.taken === undefined);
export const soon = (p: Pills, d: Dose): string => { const m = d.minute - p.minute; return m < 0 ? "not taken yet" : m === 0 ? "now" : m < 60 ? `in ${m} min` : ""; };
const doneWords = (p: Pills): string => (p.doses.length === 0 ? "Nothing today" : "All done today");
const afterWords = (p: Pills, isShort = false): string => {
  if (p.after === undefined) return "";
  const when = p.after.ahead === 1 ? clock(p.after.minute) : WEEK[(p.weekday + p.after.ahead) % 7]!;
  return isShort ? when : `Next: ${personOf(p, p.after.medicine).name}, ${when}`;
};
const nameOf = (t: LiveDraw): string => t.own ?? "Medicines";
const list = (...words: (string | undefined)[]): string => words.filter((one) => one !== undefined && one !== "").join(", ");

const nm = (words: string, px: number, w: boolean, style = ""): TemplateResult => line("nm", words, px, w ? 13 : 14.5, style);
const sub = (words: string, px: number, w: boolean, style = ""): TemplateResult | typeof nothing => (words === "" ? nothing : line("sub", words, px, w ? 11.5 : 12.5, style));
const m1 = (words: string, px: number, size: number): TemplateResult => line("m1", words, px, size);
const disc = (t: LiveDraw, p: Person, z: number, done = false): TemplateResult => html`<div class="di" style=${`width:${z}px;height:${z}px;font-size:${f(z * 0.44)}px;--p:${p.color}`}>${done ? t.symbol("checkmark", Math.round(z * 4.6) / 10) : p.name.slice(0, 1).toUpperCase()}</div>`;
const caps = (p: Pills, doses: readonly Dose[]): TemplateResult => html`<div class="cp">${doses.map((d) => html`<i class=${d.taken === undefined ? "" : "t"} style=${`--p:${personOf(p, d.medicine).color}`}></i>`)}</div>`;
const add = (px: number): TemplateResult => html`<div class="add" style=${`font-size:${px}px`}>Add the first</div>`;

function empty(t: LiveDraw, { none, canAdd }: { none: string; canAdd: boolean }, isLow: boolean, hasIcon: boolean): TemplateResult {
  const w = t.box.watch, px = t.box.w - (w ? 20 : 28), beside = w && !hasIcon && t.box.w > 150 ? 66 : 0;
  if (isLow) return html`<div class="pad r"><div class="col sp">${nm(nameOf(t), px - (canAdd && !w ? 120 : 0), w)}${sub(canAdd ? "None yet" : none, px - (canAdd && !w ? 120 : 0), w)}</div>${canAdd && !w ? html`<div style="align-self:center">${add(13.5)}</div>` : nothing}</div>`;
  const words = nm(firstFit(px, w ? 13 : 14.5, none, canAdd ? "No medicines" : "Update needed", canAdd ? "None yet" : "Update"), px, w), more = !canAdd ? nothing : w ? sub(firstFit(px - beside, 11.5, "Add them in the iPhone app", "Add on iPhone", "Use iPhone"), px, w) : html`<div style="margin-top:10px">${add(13.5)}</div>`;
  return hasIcon ? html`<div class="pad"><span style="color:#ffffff90">${t.symbol("pills.fill", w ? 20 : 26)}</span><div class="end">${words}${more}</div></div>` : html`<div class="pad">${words}${more}</div>`;
}

/** What a row says under its name, the longest that fits. */
function rowWords(p: Pills, one: Person, next: Dose | undefined, single: Dose | undefined, w: boolean, px: number): string {
  if (next === undefined) return single?.taken !== undefined ? `Taken ${single.taken}` : w ? "All done" : "All done today";
  const time = clock(next.minute), late = next.minute < p.minute ? `${time}, not taken yet` : time;
  if (w) return time;
  return single !== undefined ? firstFit(px, 12.5, late, time) : firstFit(px, 12.5, `${one.name}, ${late}`, `${one.name}, ${time}`, late, time);
}

const medicines: LiveStill = (t) => {
  const s = shownOf(t), b = t.box, w = b.watch, { w: W, h: H } = b, wide = W > (w ? 150 : 260), low = H < (w ? 62 : 110), vars = "--c:#5aa2ff";
  if (!("pills" in s)) return { vars, body: empty(t, s, low, true) };
  const p = s.pills, n = nextOf(p), white = "color:#ffffffc8";
  if (n === undefined) {
    const isDone = p.doses.length > 0;
    if (low) return { vars, body: html`<div class="pad r"><div class="dn" style="margin-right:7px">${p.people.slice(0, 3).map((one) => disc(t, one, w ? 24 : 32, isDone))}</div><div class="col sp">${nm(doneWords(p), W - (w ? 100 : 140), w)}${w && W < 150 ? nothing : sub(afterWords(p), W - (w ? 100 : 140), w)}</div></div>` };
    const all = p.people.flatMap((one) => p.doses.filter((d) => d.medicine.who === one.id)), px = W - (w ? 20 : 28);
    return { vars, body: html`<div class="pad"><div class="dn">${p.people.slice(0, 4).map((one) => disc(t, one, w ? (W < 110 ? 24 : 30) : W < 200 ? 36 : 42, isDone))}</div>${H > (w ? 95 : 150) && isDone ? html`<div style=${`margin-top:${w ? 8 : 14}px`}>${caps(p, all.slice(0, w ? 8 : 11))}</div>` : nothing}<div class="end">${w ? nm(W < 110 && isDone ? "All done" : doneWords(p), px, w) : m1(doneWords(p), px, 17)}${sub(afterWords(p, W < (w ? 110 : 130)), px, w)}</div></div>` };
  }
  const who = personOf(p, n.medicine), pc = `--p:${who.color}`, at = clock(n.minute), whoT = `${who.name}, ${at}`, dose = list(n.medicine.dose, soon(p, n));
  if (low) return { vars, body: html`<div class="he" style=${`${pc};bottom:0`}>${disc(t, who, w ? 28 : 34)}<div class="col sp">${nm(n.medicine.name, W - (w ? 110 : 164), w)}${sub(wide && !w ? firstFit(W - 164, 12.5, list(whoT, n.medicine.dose), whoT, at) : firstFit(W - (w ? 110 : 164), w ? 10.5 : 12.5, whoT, at), W - (w ? 110 : 164), w, white)}</div><div class="tk" style=${`height:${w ? 34 : 40}px`}>Take</div></div>` };
  const own = (one: Person) => p.doses.filter((d) => d.medicine.who === one.id);
  if (!wide) {
    const pills = W > 150 ? own(who).slice(-4) : [], beside = pills.length * (w ? 10 : 13) + (pills.length > 0 ? 10 : 0), px = W - (w ? 20 : 28);
    return { vars, body: html`<div class="he" style=${`${pc};bottom:0`}></div><div class="pad" style=${pc}><div class="row">${disc(t, who, w ? 22 : 34)}<div class="col sp">${nm(firstFit(px - (w ? 30 : 44) - beside, w ? 13 : 14.5, who.name, who.name.split(" ")[0]!), px - (w ? 30 : 44) - beside, w)}${w ? nothing : sub(at, px - 44 - beside, w, white)}</div>${pills.length > 0 ? caps(p, pills) : nothing}</div><div style=${`margin-top:${w ? 4 : H < 165 ? 7 : 11}px`}>${w ? nm(n.medicine.name, px, w) : m1(n.medicine.name, px, 19)}</div>${sub(w ? at : firstFit(px, 12.5, dose, soon(p, n), n.medicine.dose), px, w, white)}<div class="end tk" style=${`min-width:0;height:${w ? 34 : H < 165 ? 38 : 42}px`}>Take</div></div>` };
  }
  // Where one person is on the tile, the rows are what else they take today.
  const mine = p.doses.filter((d) => d !== n), isMine = p.people.length === 1;
  const others: { one: Person; all: Dose[]; next: Dose | undefined; dose?: Dose }[] = isMine ? [...mine.filter((d) => d.taken === undefined), ...mine.filter((d) => d.taken !== undefined).reverse()].map((d) => ({ one: who, all: [], next: d.taken === undefined ? d : undefined, dose: d })) : p.people.filter((one) => one.id !== who.id).map((one) => ({ one, all: own(one), next: own(one).find((d) => d.taken === undefined) })).filter((q) => q.all.length > 0).sort((a, c) => (a.next?.minute ?? 9999) - (c.next?.minute ?? 9999));
  const least = w ? 37 : 52, count = clamp(Math.floor((H - (w ? 48 : 86)) / (least - 2)), 0, others.length);
  // What a high tile of an iPad has left goes to the rows, before the one on top.
  const rh = t.box.round === undefined || H <= 260 || count === 0 ? least : Math.min(84, least + (Math.max(0, H - count * least - 154) / count) * 0.8), top = H - count * rh - (count > 0 ? (w ? 2 : 4) : 0), room = W - (w ? 110 : 178);
  return { vars, body: html`<div class="he" style=${`${pc};height:${f(top)}px`}>${disc(t, who, w ? 26 : 46)}<div class="col sp" style=${`gap:${w ? 0 : 2}px`}>${m1(n.medicine.name, room, w ? 15.5 : 21)}${line("nm", firstFit(room, w ? 11 : 14.5, whoT, at), room, w ? 12 : 14.5, "font-weight:500;color:#ffffffdc")}${w ? nothing : sub(dose, room, w, "color:#ffffffb8")}</div><div class="tk">Take</div></div>${others.slice(0, count).map(({ one, all, next, dose: single }, i) => {
    const shown = all.slice(-(w ? 5 : 6)), px = W - (w ? 48 : 71) - shown.length * (w ? 10 : 13) - (w ? 8 : next === undefined ? 11 : 62);
    return html`<div class="rw" style=${`--p:${one.color};height:${rh}px;top:${f(top + i * rh + (w ? 0 : 2))}px`}>${disc(t, one, w ? 22 : 32, next === undefined)}<div class="col sp">${nm(single?.medicine.name ?? (w || next === undefined ? one.name : next.medicine.name), px, w)}${sub(rowWords(p, one, next, single, w, px), px, w)}</div>${caps(p, shown)}${next !== undefined && !w ? html`<div class="rg">${t.symbol("checkmark", 17)}</div>` : nothing}</div>`;
  })}` };
};

// ── bottles: amber glass, light from behind on the left ─────────────────

const FORMS: Readonly<Record<Form, (z: number) => string>> = {
  tablet: (z) => `<ellipse rx="${f(z * 0.52)}" ry="${f(z * 0.44)}" fill="#7c3c0c" cy="${f(z * 0.12)}"/><ellipse rx="${f(z * 0.5)}" ry="${f(z * 0.41)}" fill="#ffe6bd"/><path d="M${f(-z * 0.36)} 0H${f(z * 0.36)}" stroke="#c98d4c" stroke-width="${f(z * 0.08)}"/>`,
  capsule: (z) => `<rect x="${f(-z * 0.68)}" y="${f(-z * 0.22)}" width="${f(z * 1.36)}" height="${f(z * 0.62)}" rx="${f(z * 0.3)}" fill="#7c3c0c"/><rect x="${f(-z * 0.66)}" y="${f(-z * 0.31)}" width="${f(z * 1.32)}" height="${f(z * 0.62)}" rx="${f(z * 0.31)}" fill="#fff0d2"/><path d="M${f(-z * 0.35)} ${f(-z * 0.31)}H0V${f(z * 0.31)}H${f(-z * 0.35)}A${f(z * 0.31)} ${f(z * 0.31)} 0 0 1 ${f(-z * 0.35)} ${f(-z * 0.31)}z" fill="#d9502c"/><path d="M${f(-z * 0.4)} ${f(-z * 0.16)}H${f(z * 0.36)}" stroke="#fff" stroke-opacity=".6" stroke-width="${f(z * 0.1)}" stroke-linecap="round"/>`,
  softgel: (z) => `<ellipse rx="${f(z * 0.62)}" ry="${f(z * 0.42)}" cy="${f(z * 0.08)}" fill="#8a4208"/><ellipse rx="${f(z * 0.6)}" ry="${f(z * 0.39)}" fill="#ffc64a"/><ellipse rx="${f(z * 0.26)}" ry="${f(z * 0.1)}" cx="${f(-z * 0.14)}" cy="${f(-z * 0.15)}" fill="#fff6d0"/>`,
};
/** How many pills are drawn: one stands for more where there are many, and one
 * that is left is always seen. */
export function drawnPills(left: number, full: number, isSmall: boolean): readonly [number, number] {
  const each = Math.max(1, full / (isSmall ? 26 : 46));
  return [left <= 0 ? 0 : Math.max(1, Math.ceil(left / each - 1e-6)), Math.max(1, Math.ceil(full / each))];
}
const escaped = (words: string): string => words.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** A word as it goes on a label: whole, or in two with a hyphen, before a
 * consonant and its vowel where there is one: "Augentrop-", "fen". */
export function wordParts(word: string, fits: (part: string) => boolean): string[] {
  const all = [...word];
  if (fits(word) || all.length < 7) return [word];
  const isVowel = (one: string) => "aeiouyäöüéèàáíóú".includes(one.toLowerCase());
  const places = all.map((_, i) => i).filter((i) => i >= 3 && i <= all.length - 3 && fits(`${all.slice(0, i).join("")}-`));
  const place = places.filter((i) => !isVowel(all[i]!) && isVowel(all[i + 1]!)).pop() ?? places.pop();
  return place === undefined ? [word] : [`${all.slice(0, place).join("")}-`, all.slice(place).join("")];
}

interface Bottle { medicine: Medicine; person: Person; next: number | undefined; taken: string | undefined }
const bottlesOf = (p: Pills): Bottle[] => p.medicines.map((medicine) => {
  const own = p.doses.filter((d) => d.medicine.id === medicine.id), next = own.find((d) => d.taken === undefined);
  return { medicine, person: personOf(p, medicine), next: next?.minute, taken: next === undefined ? own[own.length - 1]?.taken : undefined };
});
const whenOf = (o: Bottle): string => (o.medicine.needed ? "As needed" : o.next !== undefined ? clock(o.next) : (o.taken ?? "Not today"));

function glass(o: Bottle | undefined, cx: number, by: number, BW: number, BH: number, id: string, n: number, k: number, lit: boolean, isAlone = false): string {
  const x = cx - BW / 2, y = by - BH, r = 7 * k, ch = BH * 0.21, cw = BW * 1.04, m = o?.medicine, known = o === undefined || m!.left !== undefined, small = k < 0.8;
  const body = `M${f(x)} ${f(y + 9 * k)}Q${f(x)} ${f(y)} ${f(x + 7 * k)} ${f(y)}H${f(x + BW - 7 * k)}Q${f(x + BW)} ${f(y)} ${f(x + BW)} ${f(y + 9 * k)}V${f(by - r)}Q${f(x + BW)} ${f(by)} ${f(x + BW - r)} ${f(by)}H${f(x + r)}Q${f(x)} ${f(by)} ${f(x)} ${f(by - r)}z`;
  let pills = "";
  if (m?.left !== undefined) {
    const full = Math.max(m.full ?? Math.max(30, m.left), m.left, 1), [N, F] = drawnPills(m.left, full, small), iw = BW - 9 * k, ih = BH - 16 * k, z = clamp(Math.sqrt((iw * ih * 0.98) / F / ((m.form === "tablet" ? 0.8 : 0.92) * 0.86)), 5 * k, 19 * k), cols = Math.max(2, Math.floor(iw / (z * (m.form === "tablet" ? 0.98 : 1.22)))), dy = Math.min(z * 0.84, ih / Math.max(Math.ceil(F / cols), 1));
    pills = times(N, (i) => {
      const R = Math.floor(i / cols), px = x + 4.5 * k + (iw * ((i % cols) + 0.5 + (R % 2 ? 0.24 : -0.14))) / cols + (rnd(i + n * 50) - 0.5) * z * 0.26, py = by - 5 * k - z * 0.42 - R * dy + (rnd(i * 3 + n) - 0.5) * z * 0.22;
      return `<g transform="translate(${f(clamp(px, x + 4 * k + z * 0.5, x + BW - 4 * k - z * 0.5))} ${f(py)}) rotate(${f((rnd(i * 7 + n) - 0.5) * (m.form === "tablet" ? 70 : 110))})">${FORMS[m.form](z)}</g>`;
    }).join("");
  }
  const ly = y + BH * (known ? 0.13 : 0.12), lh2 = known ? Math.max(BH * 0.5, (small ? 31 : 53) * Math.min(1, BH / 80)) : BH * 0.76, cu = 2.6 * k, lx = x + 1.2 * k, lw = BW - 2.4 * k;
  const strip = (to: number) => `M${f(lx)} ${f(ly)}Q${f(cx)} ${f(ly + cu * 2)} ${f(lx + lw)} ${f(ly)}V${f(to)}Q${f(cx)} ${f(to + cu * 2)} ${f(lx)} ${f(to)}z`, lab = strip(ly + lh2), band = strip(ly + 6 * k), color = o?.person.color ?? "#9aa2b0";
  let label = "";
  if (o !== undefined && m !== undefined) {
    // In at most two lines, broken between words, and a word in itself only
    // where it would be cut.
    const sizes = small ? [11, 10, 9] : [12.5, 12, 11, 10], smallest = sizes[sizes.length - 1]!;
    const room = BW - 8 * k, least = small ? 11 : 12, fits = (words: string, size: number) => wordsWidth(words, size) <= room;
    let lines: string[] = [];
    // Its name stands over it where it is alone, so it says whose it is.
    for (const word of (isAlone ? o.person.name : m.name).split(" ").flatMap((one) => wordParts(one, (part) => fits(part, smallest)))) { const last = lines[lines.length - 1]; if (last !== undefined && fits(`${last} ${word}`, small ? 10 : least)) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word); }
    const size = sizes.find((one) => lines.every((l) => fits(l, one))) ?? (lines.length > 1 ? smallest : least), t0 = ly + cu + 6 * k + size * 1.08, max = t0 + size * 1.12 > ly + lh2 + cu * 0.6 ? 1 : 2;
    if (lines.length > max) lines = [...lines.slice(0, max - 1), lines.slice(max - 1).join(" ")];
    const cut = (words: string) => { if (fits(words, size)) return words; let one = words; while (one.length > 1 && !fits(`${one}…`, size)) one = one.slice(0, -1); return `${one.trim()}…`; };
    const under = t0 + lines.length * size * 1.12;
    label = lines.map((one, i) => `<text x="${f(cx)}" y="${f(t0 + i * size * 1.12)}" text-anchor="middle" font-size="${size}" font-weight="600" letter-spacing="-.2" fill="#221c16">${escaped(cut(one))}</text>`).join("") + ((small && lines.length > 1) || isAlone || under > ly + lh2 + cu || !fits(o.person.name, least) ? "" : `<text x="${f(cx)}" y="${f(under + (small ? 0 : 1))}" text-anchor="middle" font-size="${least}" font-weight="600" fill="#6d6458">${escaped(o.person.name)}</text>`);
  }
  const cy = y - ch + 3 * k, cx0 = cx - cw / 2, ribs = times((small ? 9 : 15) - 1, (i) => { const u = -Math.cos(((i + 1) / (small ? 9 : 15)) * Math.PI); return `M${f(cx + (u * cw) / 2)} ${f(cy + ch * 0.3)}V${f(cy + ch - 2.6 * k)}`; }).join("");
  const q = `${id}${n}`;
  return `<clipPath id="${q}c"><rect x="${f(x + 0.8)}" y="${f(y)}" width="${f(BW - 1.6)}" height="${f(BH)}" rx="${f(7 * k)}"/></clipPath><ellipse cx="${f(cx + BW * 0.1)}" cy="${f(by + 1.5 * k)}" rx="${f(BW * 0.6)}" ry="${f(4 * k)}" fill="#000" opacity=".55"/><path d="M${f(x + BW * 0.2)} ${f(by + 1)}H${f(x + BW * 0.95)}L${f(x + BW * 1.42)} ${f(by + 12 * k)}H${f(x + BW * 0.55)}z" fill="url(#${id}ca)" opacity="${lit ? 1 : 0.6}"/><path d="${body}" fill="url(#${id}gb)"/><g clip-path="url(#${q}c)"><rect x="${f(x)}" y="${f(y)}" width="${f(BW)}" height="${f(BH)}" fill="url(#${id}gv)"/>${lit ? `<ellipse cx="${f(cx - BW * 0.06)}" cy="${f(by - BH * 0.3)}" rx="${f(BW * 0.42)}" ry="${f(BH * 0.36)}" fill="url(#${id}lt)"/>` : ""}${pills}<rect x="${f(x)}" y="${f(y)}" width="${f(BW)}" height="${f(BH)}" fill="url(#${id}go)"/><path d="M${f(x)} ${f(by - 3.2 * k)}Q${f(cx)} ${f(by - 0.5 * k)} ${f(x + BW)} ${f(by - 3.2 * k)}V${f(by)}H${f(x)}z" fill="#ffcf7a" opacity=".55"/></g>
<path d="M${f(x + BW * 0.1)} ${f(y + 9 * k)}V${f(by - 8 * k)}" stroke="#fff" stroke-width="${f(3.4 * k)}" stroke-linecap="round" opacity=".62"/><path d="M${f(x + BW * 0.92)} ${f(y + 9 * k)}V${f(by - 9 * k)}" stroke="#ffe0ae" stroke-width="${f(1.6 * k)}" stroke-linecap="round" opacity=".7"/><path d="${lab}" transform="translate(0 ${f(1.4 * k)})" fill="#3a1604" opacity=".45"/><path d="${lab}" fill="url(#${id}pa)"/><path d="${band}" fill="${color}"/><path d="${band}" fill="url(#${id}ps)"/>${label}<path d="${body}" fill="none" stroke="#ffb968" stroke-opacity=".5" stroke-width="${f(0.9 * k)}"/>${lit ? "" : `<path d="${body}" fill="#10131c" opacity=".17"/>`}
<path d="M${f(cx0 + 1.5 * k)} ${f(cy + 4 * k)}Q${f(cx0 + 1.5 * k)} ${f(cy)} ${f(cx0 + 6 * k)} ${f(cy)}H${f(cx0 + cw - 6 * k)}Q${f(cx0 + cw - 1.5 * k)} ${f(cy)} ${f(cx0 + cw - 1.5 * k)} ${f(cy + 4 * k)}L${f(cx0 + cw)} ${f(cy + ch - 3 * k)}Q${f(cx0 + cw)} ${f(cy + ch)} ${f(cx0 + cw - 3 * k)} ${f(cy + ch)}H${f(cx0 + 3 * k)}Q${f(cx0)} ${f(cy + ch)} ${f(cx0)} ${f(cy + ch - 3 * k)}z" fill="url(#${id}cp)"/><path d="${ribs}" stroke="#5f6570" stroke-opacity=".34" stroke-width="${f(1.2 * k)}"/><path d="M${f(cx0 + 3 * k)} ${f(cy + ch * 0.24)}H${f(cx0 + cw - 3 * k)}" stroke="#fff" stroke-width="${f(1.4 * k)}" opacity=".9"/>${lit ? "" : `<rect x="${f(cx0)}" y="${f(cy)}" width="${f(cw)}" height="${f(ch)}" rx="${f(3 * k)}" fill="#10131c" opacity=".2"/>`}<path d="M${f(x + 3 * k)} ${f(y + 2.6 * k)}H${f(x + BW - 3 * k)}" stroke="#3c1504" stroke-opacity=".55" stroke-width="${f(2 * k)}"/>`;
}

const pillbottles: LiveStill = (t) => {
  const s = shownOf(t), b = t.box, w = b.watch, { w: W, h: H } = b, id = artId("bo"), vars = "--c:#f0a03c", L = "pills" in s ? bottlesOf(s.pills) : [];
  const foc = L.reduce((best, o, i) => (o.next !== undefined && (best < 0 || o.next < L[best]!.next!) ? i : best), -1), max = Math.max(1, Math.floor((W - (w ? 8 : 14)) / (w ? 60 : 78)));
  const from = L.length > max ? clamp(Math.max(foc, 0) - (max > 2 ? 1 : 0), 0, L.length - max) : 0, V = L.map((_, i) => i).slice(from, from + max), n = Math.max(V.length, 1);
  const head = w ? (H > 100 ? 22 : 0) : n === 1 ? 48 : 40, foot = w ? 26 : n === 1 || L.every((o) => o.medicine.left === undefined) ? 32 : 46, k = w ? 0.68 : 1, cell = (W - (w ? 8 : 16)) / n, B0 = Math.min(cell - (w ? 7 : 12), w ? 56 : 74), BH = Math.max(10, Math.min((H - foot - head - 3) / 1.21, B0 * 1.62)), lift = b.round === undefined ? 0 : Math.max(0, H - foot - head - BH * 1.21 - 60) * 0.35, by = H - foot - lift, BW = Math.min(B0, BH * 0.8), x0 = w ? 4 : 8, kk = k * (BW / (w ? 54 : 74)) ** 0.4;
  const light = V.length === 0 ? (W > (w ? 150 : 260) ? W - (w ? 40 : 64) : W / 2) : x0 + cell * (foc < 0 ? n / 2 : V.indexOf(foc) + 0.5), dim = foc < 0;
  const defs = rg(`${id}bg`, light - 10 * k, by - BH * 0.55, BH * 1.25, [0, "#fff0d6", dim ? 0.16 : 0.42], [0.45, "#d9b48a", dim ? 0.07 : 0.16], [1, "#d9b48a", 0]) + lh(`${id}gb`, [0, "#5c2305"], [0.1, "#b85c10"], [0.3, "#f39a2b"], [0.46, "#ffbd55"], [0.66, "#e98a1e"], [0.88, "#a34d0b"], [1, "#4c1b04"]) + lg(`${id}gv`, [0, "#ffdf9c", 0.34], [0.5, "#ffb340", 0.05], [1, "#7a3206", 0.38]) + lh(`${id}go`, [0, "#4a1903", 0.72], [0.16, "#c5650f", 0.34], [0.42, "#ffb040", 0.1], [0.72, "#e07c14", 0.24], [1, "#3f1502", 0.76])
    + lh(`${id}pa`, [0, "#a99a84"], [0.14, "#ece3d2"], [0.42, "#fffcf4"], [0.75, "#efe7d8"], [1, "#a08f78"]) + lh(`${id}ps`, [0, "#000", 0.34], [0.3, "#fff", 0.2], [0.7, "#000", 0], [1, "#000", 0.38]) + lh(`${id}cp`, [0, "#9298a3"], [0.2, "#e3e6ea"], [0.42, "#ffffff"], [0.72, "#dfe2e7"], [1, "#8a909b"]) + `<radialGradient id="${id}lt"><stop offset="0" stop-color="#fff0b8" stop-opacity=".85"/><stop offset=".5" stop-color="#ffd070" stop-opacity=".4"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>` + lg(`${id}ca`, [0, "#ffb04a", 0.85], [1, "#ff8a1e", 0]) + lg(`${id}sh`, [0, "#dfe9f0", 0.75], [0.18, "#9fb0bd", 0.5], [1, "#5c6c7a", 0.25]);
  const room = `<defs>${defs}</defs><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}bg)"/><rect y="${f(by)}" width="${f(W)}" height="${f(H - by)}" fill="#0c0e13" opacity=".42"/><rect y="${f(by - 0.5)}" width="${f(W)}" height="${w ? 4 : 6}" fill="url(#${id}sh)"/>`;
  if (!("pills" in s)) return { vars, body: html`${scene(b, room + (W > (w ? 150 : 260) ? glass(undefined, W - (w ? 40 : 64), by, BW, BH, id, 0, kk, true) : ""))}${empty(t, s, false, false)}` };
  const F = foc < 0 ? undefined : L[foc], one = n === 1, px = W - (w ? 20 : 30), when = F === undefined ? "" : w || W < 230 ? whenOf(F) : firstFit(px * 0.55, 14.5, `${F.person.name}, ${whenOf(F)}`, whenOf(F)), beside = one || F === undefined ? 0 : wordsWidth(when, w ? 11.5 : 14.5) + 8;
  const top = head === 0 ? nothing : html`<div class="pad" style=${`pointer-events:none;${w ? "padding:6px 10px" : "padding:12px 15px"}`}><div class="row" style="align-items:baseline;gap:8px"><div class="sp">${nm(F === undefined ? doneWords(s.pills) : F.medicine.name, px - beside, w)}</div>${beside > 0 ? html`<div class=${`${w ? "sub" : "nm"} ink`} style=${`white-space:nowrap;color:${w ? "#ffffffd0" : "#ffcf8f"}`}>${when}</div>` : nothing}</div>${one && F !== undefined && !w ? sub(firstFit(px, 12.5, `${F.person.name}, ${whenOf(F)}`, whenOf(F)), px, w, "color:#ffcf8f") : nothing}</div>`;
  const feet = V.map((i, j) => { const o = L[i]!, left = o.medicine.left; return html`<div class="lb" style=${`left:${f(x0 + cell * j)}px;width:${f(cell)}px;top:${f(by + (w ? 6 : foot > 40 ? 6 : 9))}px`}>${line("nm ink", left !== undefined ? `${+left.toFixed(1)} left` : o.taken !== undefined ? "Taken" : whenOf(o), cell - 4, w ? 12 : 13.5)}${left === undefined || w || one ? nothing : html`<div class="sub ink" style="font-size:12px;color:#ffffffd0">${o.taken === undefined ? nothing : t.symbol("checkmark", 10)}${whenOf(o)}</div>`}</div>`; });
  return { vars, body: html`${scene(b, room + V.map((i, j) => glass(L[i], x0 + cell * (j + 0.5), by, BW, BH, id, i, kk, dim || i === foc, w && one)).join(""))}${feet}${top}` };
};

/** The same in plain facts, for a whole style. */
export function pillsPlain(t: LiveDraw): LivePlain {
  const s = shownOf(t), base = { icon: t.icon, name: nameOf(t), unit: "", buttons: [], isGone: false };
  if (!("pills" in s)) return { ...base, kind: { is: "words" }, value: s.none, line: "", tone: "rest" };
  const p = s.pills, open = p.doses.filter((d) => d.taken === undefined), next = open[0];
  if (next === undefined) return { ...base, kind: { is: "words" }, value: doneWords(p), line: afterWords(p, t.box.w < 180), tone: "good" };
  const who = personOf(p, next.medicine).name, isWide = t.box.w > (t.box.watch ? 150 : 260), isTall = t.box.h >= (t.box.watch ? 62 : 110);
  return {
    ...base, kind: { is: "list", rows: open.slice(0, 6).map((d, i) => ({ id: `${d.medicine.id} ${d.minute}`, icon: "circle", name: isWide && p.people.length > 1 ? `${personOf(p, d.medicine).name}, ${d.medicine.name}` : d.medicine.name, value: clock(d.minute), tone: i === 0 ? "on" : "rest" })) },
    name: isTall ? nameOf(t) : next.medicine.name, value: isTall ? `${p.doses.length - open.length}${t.box.w < 120 ? "/" : " of "}${p.doses.length}` : clock(next.minute), line: t.box.w < 180 ? who : list(who, next.medicine.dose, soon(p, next)), tone: "on", buttons: [{ id: "take", icon: "checkmark", word: "Take", isMain: true }],
  };
}

/** On an iPad both are what the mock drew, larger. */
export const pillStills = { medicines: grown(361, 290, medicines), pillbottles: grown(361, 218, pillbottles) };

export const PILL_STYLES = `
.k-medicines .di{border-radius:50%;display:grid;place-items:center;flex:none;font-weight:700;color:#fff;background:linear-gradient(150deg,color-mix(in srgb,var(--p) 88%,#fff),color-mix(in srgb,var(--p) 78%,#000));box-shadow:inset 0 1px 0 #ffffff50}
.k-medicines .cp{display:flex;gap:4px;flex:none}.k-medicines .cp i{width:9px;height:19px;border-radius:5px;box-shadow:inset 0 0 0 1.6px color-mix(in srgb,var(--p) 75%,#ffffff40)}.k-medicines .cp .t{background:linear-gradient(color-mix(in srgb,var(--p) 55%,#fff) 0 48%,var(--p) 48%);box-shadow:none}.wx .k-medicines .cp{gap:3px}.wx .k-medicines .cp i{width:7px;height:15px}
.k-medicines .he{position:absolute;left:0;right:0;top:0;padding:0 14px;display:flex;align-items:center;gap:13px;background:linear-gradient(100deg,color-mix(in srgb,var(--p) 42%,#20242c),color-mix(in srgb,var(--p) 13%,#22252b) 80%)}.wx .k-medicines .he{padding:0 9px;gap:8px}
.k-medicines .rw{position:absolute;left:0;right:0;padding:0 14px;display:flex;align-items:center;gap:11px}.k-medicines .rw+.rw:before{content:"";position:absolute;left:57px;right:14px;top:0;height:1px;background:#ffffff14}.wx .k-medicines .rw{padding:0 9px;gap:8px}
.k-medicines .tk{height:46px;min-width:72px;border-radius:23px;background:var(--p);color:#101319;font-size:15px;font-weight:700;display:grid;place-items:center;flex:none}.wx .k-medicines .tk{height:34px;min-width:48px;font-size:13px;border-radius:18px}
.k-medicines .rg{width:40px;height:40px;margin:0 -2px;border-radius:50%;display:grid;place-items:center;flex:none;box-shadow:inset 0 0 0 2.5px var(--p);color:var(--p)}
.k-medicines .m1{font-size:21px;line-height:1.15;font-weight:600;letter-spacing:-.02em;white-space:nowrap}.wx .k-medicines .m1{font-size:15.5px}
.k-medicines .dn{display:flex}.k-medicines .dn>div{margin-right:-7px;box-shadow:0 0 0 2.5px #2a2e35,inset 0 1px 0 #ffffff50}
.k-medicines .add,.k-pillbottles .add{height:36px;padding:0 15px;border-radius:18px;background:#ffffff24;font-weight:600;display:inline-grid;place-items:center;white-space:nowrap}
.k-medicines .pad.r{flex-direction:row;align-items:center;gap:10px;padding:0 14px}.wx .k-medicines .pad.r{gap:7px;padding:0 10px}
.root .k-pillbottles{background:linear-gradient(165deg,#39414d,#171a21)}.k-pillbottles .lb{position:absolute;text-align:center;pointer-events:none}.k-pillbottles .lb .sub{display:flex;align-items:center;justify-content:center;gap:4px}
`;
