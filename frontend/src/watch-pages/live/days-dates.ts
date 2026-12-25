// The stills of days until, trash day and the sun. The mocks' drawings are in
// 3-music-time-home.js of the second round ("until", "bins", "sun").

import { html, nothing } from "lit";
import { type LiveEntity, isLiveDate, liveHasWord, liveRole } from "../live-tiles.js";
import { answering, skyAt, spanWords } from "./around.js";
import { firstFit, line, sizeFor, wordsWidth } from "./fit.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { art, hourNow, hourWords, textOf } from "./words.js";

/** A day as Home Assistant writes one, at its midnight here: "2027-01-06",
 * "2027-01-06 10:00:00", or a time with its zone. */
export function dayIn(text: string | undefined): Date | undefined {
  const at = /^(\d{4})-(\d{2})-(\d{2})(?:[ T].*)?$/.exec((text ?? "").trim());
  if (at === null) return undefined;
  if (/T.*(Z|[+-]\d{2}:?\d{2})$/.test(at[0])) {
    const when = new Date(at[0]);
    return Number.isFinite(when.getTime()) ? new Date(when.getFullYear(), when.getMonth(), when.getDate()) : undefined;
  }
  return isLiveDate(at[0].slice(0, 10)) ? new Date(Number(at[1]), Number(at[2]) - 1, Number(at[3])) : undefined;
}

/** Whole days from today: tomorrow is 1. */
export const daysTo = (day: Date, now = new Date()): number =>
  Math.round((Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);

const word = (day: Date, how: Intl.DateTimeFormatOptions): string => day.toLocaleDateString(undefined, how);
/** The size that sets the longest of these words in `px`. */
const wordSize = (words: string, px: number, most: number, least = 9.5): number => Math.min(most, ...words.split(/\s+/).map((one) => sizeFor(one, px, most, least)));

// ── days until ───────────────────────────────────────────────────────────

/** The day the tile counts to: its entity's, else the one a person set; the
 * next one of a day that comes every year. */
export function untilOf(t: Pick<LiveDraw, "entity" | "option">, now = new Date()): { day: Date | undefined; what: string | undefined } {
  const calendar = t.entity?.entity_id.startsWith("calendar.") === true;
  const set = t.option("date");
  let day = t.entity === undefined ? dayIn(typeof set === "string" ? set : undefined) : dayIn(calendar ? textOf(t.entity, "start_time") : t.entity.state);
  if (day !== undefined && t.option("yearly") === true && daysTo(day, now) < 0) {
    const [month, date] = [day.getMonth(), day.getDate()];
    day = new Date(now.getFullYear(), month, date);
    if (daysTo(day, now) < 0) day = new Date(now.getFullYear() + 1, month, date);
  }
  return { day, what: calendar ? textOf(t.entity, "message") : undefined };
}

export const daysuntil: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = t.entity !== undefined && isGone(t.entity);
  const found = gone ? { day: undefined, what: undefined } : untilOf(t);
  const sampled = t.sample && found.day === undefined;
  const day = sampled ? new Date(2027, 0, 6) : found.day;
  const d = day === undefined ? undefined : sampled ? 12 : daysTo(day);
  const set = t.option("name");
  const given = (t.own === t.face.name ? undefined : t.own) ?? (typeof set === "string" && set.trim() !== "" ? set.trim() : found.what);
  // Without a name of its own it says which day that is.
  const name = given ?? (t.sample ? "Vacation" : t.entity !== undefined ? t.name : day === undefined ? "" : word(day, { weekday: "long" }));
  const value = d === undefined ? "" : d === 0 ? "Today" : String(Math.abs(d));
  const unit = d === undefined || d === 0 ? "" : d < 0 ? (d === -1 ? "day ago" : "days ago") : d === 1 ? "day until" : "days until";
  const ask = gone ? "Offline" : t.entity === undefined ? "Pick a date" : w && b.w < 130 ? "No event" : "Nothing planned";
  const leaf = (z: number) => {
    const small = z < 50;
    const head = small ? 11 : 12;
    const body = day === undefined ? html`<b class="no" style=${`height:${z * 0.72}px`}>${t.symbol(gone ? "calendar" : "plus", z * 0.32)}</b>`
      : html`<b style=${`font-size:${z * (small ? 0.5 : 0.545)}px;padding:${small ? "2px 0 4px" : "7px 0 9px"}`}>${day.getDate()}</b>`;
    const month = day === undefined ? "\u00a0" : word(day, { month: "short" }).replace(/\.$/, "");
    return html`<div class="lf" style=${`width:${z}px;border-radius:${small ? 9 : 13}px`}><u style=${`font-size:${sizeFor(month, z - 6, head)}px;line-height:${head * 1.22}px;padding:${small ? 1 : 3}px 0`}>${month}</u>${body}</div>`;
  };
  const picture = { cls: `ar${gone ? " gone" : ""}`, vars: `--c:${t.face.color}` };
  if (w && b.w < 130) {
    const px = b.w - 18;
    if (d === undefined) return { ...picture, body: html`<div class="pad" style="padding:7px 9px"><div class="row">${leaf(38)}</div><div class="end">${line("nm", ask, px, 13)}</div></div>` };
    const side = px - 38 - 7;
    const text = html`<div class="col">${line("val", value, side, 20, "letter-spacing:-.02em")}${d < 0 ? html`<div class="sub">ago</div>` : nothing}</div>`;
    return { ...picture, body: html`<div class="pad" style="padding:7px 9px"><div class="row" style="gap:7px">${leaf(38)}${text}</div><div class="end">${line("nm", name, px, 13)}</div></div>` };
  }
  const z = w ? 38 : clamp(Math.round(b.h * 0.6), 56, 66);
  const [gap, side] = w ? [10, 10] : [13, 14];
  const px = b.w - side * 2 - z - gap;
  // A low tile holds a name on two lines only when all of it is smaller.
  const two = !w && b.h < 100 && d !== undefined && wordsWidth(name, 14.5) > px;
  const size = wordSize(d === undefined ? ask : name, px, w || two ? 13 : 14.5);
  const words = d === undefined ? html`<div class="nm wrap" style=${`font-size:${size}px`}>${ask}</div>${name === "" || name === ask ? nothing : line("sub", name, px, w ? 11.5 : 12.5)}`
    : html`<div class="val" style=${`font-size:${sizeFor(value, px, w ? 20 : two ? 22 : 27)}px`}>${value}</div>${unit === "" ? nothing : html`<div class="sub">${unit}</div>`}<div class="nm wrap two" style=${`font-size:${size}px;margin-top:2px`}>${name}</div>`;
  return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${gap}px;padding:0 ${side}px`}>${leaf(z)}<div class="col sp">${words}</div></div>` };
};

// ── trash day ────────────────────────────────────────────────────────────

export interface Bin { name: string; color: string }
const GRAY = "#6d7380";
/** The words of a bin and its color; the more exact ones first. */
const BINS: readonly (readonly [RegExp, string, string?])[] = [
  [/\brecycl\w*|\breusables?\b/i, "#3f8fe0", "Recycling"], [/\bplastics?\b/i, "#3f8fe0", "Plastic"], [/\bpackaging\b/i, "#3f8fe0", "Packaging"],
  [/\bglass\b/i, "#2fa39a", "Glass"], [/\b(news)?papers?\b/i, "#d8a72c", "Paper"], [/\bcardboard\b/i, "#d8a72c", "Cardboard"],
  [/\bcompost\w*/i, "#4fa35a", "Compost"], [/\bgarden\b/i, "#4fa35a", "Garden"], [/\byard\b/i, "#4fa35a", "Yard"], [/\borganics?\b/i, "#4fa35a", "Organic"], [/\bbio\w*/i, "#4fa35a", "Bio"], [/\bfood\b/i, "#4fa35a", "Food"], [/\bgreen\b/i, "#4fa35a", "Green"], [/\b(leaves|leaf)\b/i, "#4fa35a", "Leaves"],
  [/\btrash\b/i, GRAY, "Trash"], [/\bgarbage\b/i, GRAY, "Garbage"], [/\brubbish\b/i, GRAY, "Rubbish"], [/\brefuse\b/i, GRAY, "Refuse"], [/\blandfill\b/i, GRAY, "Trash"],
];

/** Which bins a text names, in its own order; none where it only says that
 * something is collected. */
export function binsIn(text: string): Bin[] {
  return BINS.flatMap(([words, color, name]) => {
    const at = text.search(words);
    return at < 0 ? [] : [{ at, name: name!, color }];
  }).sort((a, b) => a.at - b.at).map(({ name, color }) => ({ name, color }));
}

/** Words that say it is about bins and not which one. */
const PLAIN: ReadonlySet<string> = new Set(["waste", "bin", "bins", "collection", "collections", "pickup", "pick", "up", "day", "days", "next", "upcoming", "sensor", "schedule", "date", "the", "of", "and", "calendar"]);
/** Said of a day of no collection. */
const ASIDES: ReadonlySet<string> = new Set(["collection", "collections", "pickup", "day", "next", "upcoming", "schedule", "calendar"]);
/** One of these beside "Garden" or "Food" makes it a bin's. */
const OF_BINS: ReadonlySet<string> = new Set(["waste", "bin", "bins", "collection", "collections", "pickup", "trash", "garbage", "rubbish", "recycling"]);
/** One of these makes a bin of a name nobody here knows. */
const TELLS: ReadonlySet<string> = new Set(["waste", "bin", "bins", "collection"]);

/** The bins of an event or a sensor. One that is trusted to be about bins says
 * it in any words, "Restmüll" too; of another only what sounds like one counts,
 * or a dentist would be a bin, and a garden party one for the garden. The app
 * has the same rule (`LiveBin.read`). */
export function binsOf(text: string, trusted: boolean): Bin[] {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  const lower = words.map((word) => word.toLowerCase());
  const known = binsIn(text);
  // "Bio" alone tells nothing: the other bins of that home have no names here.
  const all = lower.every((word) => PLAIN.has(word) || (binsIn(word).length > 0 && !word.startsWith("bio")));
  if (known.length > 0) return trusted || all || lower.some((word) => OF_BINS.has(word)) ? known : [];
  if (!trusted && !lower.some((word) => TELLS.has(word))) return [];
  if (lower.every((word) => PLAIN.has(word))) return [{ name: "Trash", color: GRAY }];
  // "Black bin collection" is "Black bin".
  const name = words.filter((_, i) => !ASIDES.has(lower[i]!)).join(" ");
  return [{ name: name.charAt(0).toUpperCase() + name.slice(1), color: GRAY }];
}

const WEEK = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
/** How many days until the collection a sensor tells of: a date, a number of
 * days, or words. */
export function collectionIn(entity: LiveEntity, now = new Date()): number | undefined {
  const state = (entity.state ?? "").trim();
  const day = dayIn(state) ?? dayIn(/\d{4}-\d{2}-\d{2}/.exec(state)?.[0]);
  if (day !== undefined) return daysTo(day, now);
  const local = /\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/.exec(state);
  if (local !== null) return daysTo(new Date(Number(local[3]), Number(local[2]) - 1, Number(local[1])), now);
  const attribute = numberOf(entity, "daysTo");
  if (attribute !== undefined) return attribute;
  if (numberOf(entity) !== undefined) return Math.round(numberOf(entity)!);
  const words = state.toLowerCase();
  if (/\btoday\b/.test(words)) return 0;
  if (/\btomorrow\b/.test(words)) return 1;
  const inDays = /\b(\d+) days?\b/.exec(words);
  if (inDays !== null) return Number(inDays[1]);
  const week = WEEK.findIndex((one) => words.includes(one));
  return week < 0 ? undefined : (week - now.getDay() + 7) % 7;
}

/** The next collection of the home: what goes out, and in how many days.
 * `trusted` are the calendars that are all about bins. */
export function nextBins(from: readonly LiveEntity[], trusted: (calendar: LiveEntity) => boolean, now = new Date()): { bins: Bin[]; days: number } | undefined {
  const all = answering(from).flatMap((one) => {
    const calendar = one.entity_id.startsWith("calendar.");
    const start = dayIn(textOf(one, "start_time"));
    const days = !calendar ? collectionIn(one, now) : one.state === "on" ? 0 : start === undefined ? undefined : daysTo(start, now);
    if (days === undefined || days < 0) return [];
    const said = binsIn(one.state ?? "");
    const bins = calendar ? binsOf(textOf(one, "message") ?? "", trusted(one)) : said.length > 0 ? said : binsOf(textOf(one, "friendly_name") ?? "", true);
    return bins.length > 0 ? [{ days, bins }] : [];
  });
  if (all.length === 0) return undefined;
  const days = Math.min(...all.map((one) => one.days));
  const bins = new Map(all.filter((one) => one.days === days).flatMap((one) => one.bins).map((one) => [one.name, one]));
  // One that says which bin is worth more than one that does not.
  const known = [...bins.values()];
  return { bins: known, days };
}

/** The evening before is when it goes out: from noon on it says so. */
export function binWhen(days: number, now = new Date()): string {
  if (days === 0) return "Today";
  if (days === 1) return now.getHours() >= 12 ? "Tonight" : "Tomorrow";
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return word(day, days < 7 ? { weekday: "long" } : { month: "short", day: "numeric" });
}

const bin = (c: string, z: number): string => `<svg width="${z}" height="${(z * 1.15).toFixed(1)}" viewBox="0 0 60 69" style="flex:none;display:block"><defs><linearGradient id="bn" x2="1"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".62"/></linearGradient></defs><ellipse cx="31" cy="64" rx="24" ry="3.5" fill="#0006"/><path d="M11 18h39l-4 42q-.4 3-3 3H18q-2.600 0-3-3z" fill="url(#bn)"/><path d="M8 11q0-3 3-3h38q3 0 3 3v6q0 2-2 2H10q-2 0-2-2z" fill="${c}"/><path d="M8 11q0-3 3-3h38q3 0 3 3v1.500H8z" fill="#fff" opacity=".35"/><path d="M22 4h16v4H22z" fill="${c}"/><circle cx="17" cy="61" r="5" fill="#1a1b1f"/><circle cx="44" cy="61" r="5" fill="#1a1b1f"/><path d="M21 27l1.500 27M30.500 27v27M40 27l-1.500 27" stroke="#0000002e" stroke-width="2.600" stroke-linecap="round"/></svg>`;

export const trashday: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const from = [...(t.entity === undefined ? [] : [t.entity]), ...t.role("days").filter((one) => one.entity_id !== t.entity?.entity_id)];
  const gone = !t.sample && from.length > 0 && from.every(isGone);
  // The tile's own calendar and one a person picked, whatever they are called;
  // of the others those with such a word in their name.
  const telling = liveRole(t.face, "days")?.words ?? [];
  const trusted = (one: LiveEntity) => one.entity_id === t.entity?.entity_id || t.picked("days") || liveHasWord(`${textOf(one, "friendly_name") ?? ""} ${one.entity_id}`, telling);
  const next = t.sample ? { bins: [{ name: "Recycling", color: "#3f8fe0" }], days: 1 } : nextBins(from, trusted);
  const when = gone ? "Offline" : t.sample ? "Tonight" : next === undefined ? (w && b.w < 130 ? "No day yet" : "Nothing planned") : binWhen(next.days);
  const names = next?.bins.map((one) => one.name) ?? [t.own ?? "Trash"];
  const color = next?.bins[0]!.color ?? GRAY;
  const picture = { cls: `ar${gone ? " gone" : ""}`, vars: `--c:${color}` };
  const dim = next === undefined ? "opacity:.45" : "";
  if (w && b.w < 130) {
    const px = b.w - 14;
    const z = clamp(Math.round((b.h - 43) / 1.15), 24, 44);
    const short = names.length < 2 ? names[0]! : firstFit(px, 11.5, names.join(", "), `${names[0]} +${names.length - 1}`);
    return { ...picture, body: html`<div class="pad" style="padding:5px 7px;align-items:center"><div style=${dim}>${art(bin(color, z))}</div><div class="end" style="text-align:center;max-width:100%">${line("nm", short, px, 13)}${line("sub", when, px, 11.5)}</div></div>` };
  }
  const z = w ? 38 : Math.round(clamp((b.h - 8) / 1.15, 60, 70));
  const [left, gap, right] = w ? [8, 8, 10] : [12, 10, 14];
  const px = b.w - left - gap - right - z;
  const words = names.length > 3 ? [names[0]!, `and ${names.length - 1} more`] : names.map((one, i) => (i < names.length - 1 ? `${one},` : one));
  const said = words.join(" ");
  return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${gap}px;padding:0 ${right}px 0 ${left}px`}><div style=${dim}>${art(bin(color, z))}</div><div class="col sp"><div class="nm wrap" style=${`font-size:${wordSize(said, px, w ? 13 : 14.5)}px`}>${said}</div><div class="sub wrap" style=${`font-size:${wordSize(when, px, w ? 11.5 : 12.5)}px`}>${when}</div></div></div>` };
};

// ── the sun ──────────────────────────────────────────────────────────────

const DAY = 24;
const turn = (h: number) => ((h % DAY) + DAY) % DAY;
export interface Sun {
  h: number;
  sr: number;
  ss: number;
  /** Hours of light: 24 where it does not set, 0 where it does not rise. */
  light: number;
  up: boolean;
  /** Hours until it next rises or sets; undefined where it does neither. */
  left: number | undefined;
}

/** Where the sun is, from the next times sun.sun gives. */
export function sunOf(entity: LiveEntity | undefined, now = new Date()): Sun | undefined {
  if (isGone(entity)) return undefined;
  const at = (key: string) => {
    const when = new Date(textOf(entity, key) ?? NaN);
    return Number.isFinite(when.getTime()) ? when : undefined;
  };
  const [rise, set, noon] = [at("next_rising"), at("next_setting"), at("next_noon")];
  const up = entity!.state === "above_horizon";
  const h = hourNow(now);
  const next = up ? set : rise;
  const left = next === undefined ? undefined : Math.max(0, (next.getTime() - now.getTime()) / 3_600_000);
  // Farther than a day off: it does not set, or does not rise, today.
  if (rise === undefined || set === undefined || left === undefined || left > 25) {
    const mid = noon === undefined ? 12 : hourNow(noon);
    return { h, sr: turn(up ? mid - 12 : mid), ss: turn(up ? mid + 12 : mid), light: up ? DAY : 0, up, left: undefined };
  }
  const [sr, ss] = [hourNow(rise), hourNow(set)];
  return { h, sr, ss, light: turn(ss - sr), up, left };
}

/** The hour of the mock's winter day that has the same light. */
export function lightHour(s: Sun, h = s.h): number {
  if (s.light === 0) return 5;
  const since = turn(h - s.sr);
  if (since <= s.light) return 7.25 + (since / s.light) * 9.38;
  const dark = since - s.light;
  const until = DAY - since;
  return dark < until ? Math.min(DAY, 16.63 + dark) : Math.max(0, 7.25 - until);
}

export const sunpath: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s: Sun | undefined = t.sample ? { h: 21.68, sr: 7.25, ss: 16.63, light: 9.38, up: false, left: 9.57 } : sunOf(t.entity ?? t.state("sun.sun"));
  if (s === undefined) return { cls: "ar gone", body: html`<div class="pad">${b.low ? nothing : html`<div>${t.symbol("sunset.fill", w ? 20 : 27)}</div>`}<div class="end"><div class="nm">Sun</div>${line("sub", firstFit(b.w - 28, 12.5, "Not set up in Home Assistant", "Not set up"), b.w - (w ? 20 : 28), w ? 11.5 : 12.5)}</div></div>` };
  const [W, H] = [b.w, b.h];
  const ground = H * 0.56;
  const mid = s.sr + s.light / 2;
  const edge = Math.cos((s.light / 2 / 12) * Math.PI);
  const x = (h: number) => (h / DAY) * W;
  // As high as the mock's winter day, and never over the top in June.
  const high = Math.min(0.55, 0.4 / Math.max(0.01, 1 - edge));
  const y = (h: number) => {
    const q = Math.cos(((h - mid) / 12) * Math.PI) - edge;
    return ground - q * H * (q > 0 ? high : 0.075);
  };
  const path = Array.from({ length: 97 }, (_, i) => `${i > 0 ? "L" : "M"}${x(i / 4).toFixed(1)} ${y(i / 4).toFixed(1)}`).join("");
  const [top, low] = skyAt(lightHour(s));
  const [cx, cy] = [x(s.h).toFixed(1), y(s.h).toFixed(1)];
  const narrow = b.w < 220 && !w;
  const next = s.up ? "Sunset" : "Sunrise";
  const words = s.left === undefined ? (s.up ? "Up all day" : "No sunrise today") : narrow ? `${next} ${hourWords(s.up ? s.ss : s.sr, true)}` : s.left < 1 / 60 ? `${next} now` : `${next} in ${sunLeft(s.left)}`;
  return {
    cls: "ar",
    body: html`<div style=${`position:absolute;inset:0;background:linear-gradient(${top},${low})`}></div>
      ${art(`<svg class="art" style="overflow:visible" viewBox="0 0 ${W} ${H}"><path d="${path}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.6"/><path d="M-2 ${ground.toFixed(1)}H${W + 2}V${H + 2}H-2z" fill="#070a14" opacity=".62"/><path d="M0 ${ground.toFixed(1)}H${W}" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${w ? 15 : 21}" fill="#ffc65c" opacity="${s.up ? 0.3 : 0.12}"/><circle cx="${cx}" cy="${cy}" r="${w ? 6.5 : 9}" fill="${s.up ? "#ffe2a0" : "#8f97b5"}"/></svg>`)}
      <div class="pad" style=${`padding-bottom:${w ? 7 : 11}px`}><div class="end row" style="justify-content:space-between">${line("nm ink", words, b.w - (w ? 20 : 28), w ? 13 : 14.5)}${w || narrow || s.left === undefined ? nothing : html`<div class="sub" style="color:#ffffffc8">${hourWords(s.sr, true)} to ${hourWords(s.ss, true)}</div>`}</div></div>`,
  };
};

const sunLeft = (hours: number): string => {
  const m = Math.round(hours * 60);
  return m < 60 ? spanWords(m) : `${Math.floor(m / 60)} h${m % 60 === 0 ? "" : ` ${m % 60} min`}`;
};

export const DATE_STYLES = `
.k-daysuntil .lf{flex:none;overflow:hidden;background:#f4f1ea;color:#1c1d21;text-align:center;box-shadow:0 5px 14px #0007}.k-daysuntil .lf u{display:block;background:var(--c);color:#fff;text-decoration:none;font-weight:600}.k-daysuntil .lf b{display:block;font-weight:600;letter-spacing:-.04em;line-height:1}.k-daysuntil .lf .no{display:grid;place-items:center;color:#1c1d2199}
.k-daysuntil .two{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.k-sunpath:not(.gone){background:none}`;

