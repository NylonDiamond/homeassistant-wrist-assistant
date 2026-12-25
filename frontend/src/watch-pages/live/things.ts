// The stills of a 3D printer, packages and a pet feeder; the pool and the plants
// are in `things-water.ts`. The mocks' drawings are in 3-music-time-home.js of
// the second round ("print3", "parcel", "feeder").

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { answering, bareName, foot, spanWords } from "./around.js";
import { firstFit, line } from "./fit.js";
import { type LiveDraw, type LiveFamily, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { WATER_STYLES, plants, pool } from "./things-water.js";
import { art, digits, minutesOf, plainName, sinceWords } from "./words.js";

/** A drawing 100 wide that keeps its foot in a low tile, where the mock's would
 * lose it: as high as `least`, smaller and in the middle then. */
const drawing = (t: LiveDraw, least: number, inner: string, top = 0) => {
  const high = (100 * t.box.h) / t.box.w;
  return art(`<svg class="art" viewBox="0 ${high < 85 ? top : 0} 100 ${(high < 85 ? least : high).toFixed(1)}" preserveAspectRatio="xMidYMin meet">${inner}</svg>`);
};

// ── 3D printer ───────────────────────────────────────────────────────────

export interface Print {
  gone: boolean;
  /** How much of it is printed, 0 to 1; undefined where nothing prints. */
  part: number | undefined;
  words: string;
}

/** What the printer does, from its progress, its status and the time it has
 * left. */
export function printOf(progress: LiveEntity | undefined, status: LiveEntity | undefined, left: LiveEntity | undefined, now = Date.now()): Print {
  if (isGone(progress) && isGone(status)) return { gone: true, part: undefined, words: "Offline" };
  const percent = isGone(progress) ? undefined : numberOf(progress);
  const part = percent === undefined ? undefined : clamp(percent / 100, 0, 1);
  const said = isGone(status) ? "" : (status!.state ?? "").toLowerCase().replace(/_/g, " ");
  if (/paus/.test(said)) return { gone: false, part, words: "Paused" };
  if (/fail|error/.test(said)) return { gone: false, part, words: "Failed" };
  if (/cancel|abort|stopped/.test(said)) return { gone: false, part: undefined, words: "Stopped" };
  if (/finish|complete|success|\bdone\b/.test(said) || part === 1) return { gone: false, part: 1, words: "Done" };
  if (/idle|standby|ready|operational|\boff\b/.test(said) || (said === "" && !part)) return { gone: false, part: undefined, words: said === "off" ? "Off" : "Not printing" };
  const minutes = isGone(left) ? undefined : minutesOf(left, now);
  return { gone: false, part, words: minutes !== undefined && minutes > 0 ? `${spanWords(minutes)} left` : said === "" ? "" : "Printing" };
}

const LAYERS = 14;
const printed = (part: number | undefined): string => {
  const p = part ?? 0;
  // With nothing on the plate the head waits at the top, clear of the words.
  const top = 78 - (part ?? 1) * 46;
  let layers = "";
  for (let i = 0; i < LAYERS * p; i++) {
    const r = 17 + 7 * Math.sin((i / LAYERS) * 5 + 0.4);
    layers += `<rect x="${(50 - r).toFixed(1)}" y="${(78 - (i * 46) / LAYERS - 3.3).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="3.1" rx="1.5" fill="${i % 2 === 1 ? "#ff8b4a" : "#ee7434"}"/>`;
  }
  return `<path d="M14 8h72v3H14zM14 8h3v74h-3zM83 8h3v74h-3z" fill="#5a5e69"/><path d="M10 79h80v5H10z" fill="#41444d"/>${layers}<path d="M17 ${(top - 14).toFixed(1)}h66v2.500H17z" fill="#8c919d"/><path d="M43 ${(top - 18).toFixed(1)}h14v9l-4 5h-6l-4-5z" fill="#d5d8df"/><path d="M48.500 ${(top - 4).toFixed(1)}h3v3h-3z" fill="#ff8b4a"/>`;
};

const PRINT_WORDS = /\b(current )?((print|job) )?(progress|percentage|completion|status|state|stage)\b/gi;

const printer: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  // The tile's own sensor is the progress where it is a percentage.
  const own = t.entity !== undefined && !t.picked("progress") && (isGone(t.entity) || t.entity.attributes?.unit_of_measurement === "%") ? t.entity : undefined;
  const s: Print = t.sample ? { gone: false, part: 0.62, words: "48 min left" } : printOf(own ?? t.role("progress")[0], t.role("status")[0], t.role("left")[0]);
  const name = t.sample && t.own === undefined && t.entity === undefined ? "3D Printer" : bareName(t.name, PRINT_WORDS);
  // One that is done says so, and not 100% too.
  const percent = s.part === undefined || s.words === "Done" ? "" : `${Math.round(s.part * 100)}%`;
  // A small tile has room for one: how far it is, or why it stands still.
  const still = percent === "" || s.gone || /^(Paused|Failed)$/.test(s.words);
  const px = b.w - (w ? 20 : 28);
  const words = w && b.w < 130 ? line("nm ink", still ? s.words : percent, px, 13)
    : html`<div class="col sp">${line("nm ink", name, px - 42, w ? 13 : 14.5)}${s.words === "" ? nothing : line("sub ink", s.words, px - 42, w ? 11.5 : 12.5)}</div><div class="nm ink">${percent}</div>`;
  return {
    cls: `ar${s.gone ? " gone" : ""}`,
    body: html`${drawing(t, 87, printed(s.part))}<div class="foot" style=${`height:${Math.round(Math.min(w ? 46 : 70, b.h * 0.46))}px;background:linear-gradient(transparent,#15161af0 60%)`}></div><div class="pad"><div class="end row" style="align-items:flex-end">${words}</div></div>`,
  };
};

// ── packages ─────────────────────────────────────────────────────────────

/** How many: the one that counts them all where there is one, else the parts
 * together. A sensor that only says yes is one or more. */
export function parcelsIn(list: readonly LiveEntity[]): { n: number; counted: boolean } {
  const there = answering(list);
  const each = there.map((one) => ({ all: /\b(packages|parcels|deliveries|total|all)\b/.test(plainName(one)), counted: numberOf(one) !== undefined, n: numberOf(one) ?? (/^(on|true|yes|detected)$/i.test(one.state ?? "") ? 1 : 0) }));
  const all = each.filter((one) => one.all && one.counted);
  const n = all.length > 0 && all.length < each.length ? Math.max(...each.map((one) => one.n)) : each.reduce((sum, one) => sum + one.n, 0);
  return { n: Math.max(0, Math.round(n)), counted: each.some((one) => one.counted && one.n > 0) };
}

const parcel = (z: number): string => `<svg width="${z}" height="${(z * 0.86).toFixed(1)}" viewBox="0 0 74 64" style="display:block"><path d="M37 2l33 13v33L37 62 4 48V15z" fill="#b57d43"/><path d="M37 28l33-13v33L37 62z" fill="#96622f"/><path d="M37 2l33 13-33 13L4 15z" fill="#d9a468"/><path d="M20 8.500l33 13.200v12l-6 2.400v-12L14 11z" fill="#f0d3a2"/></svg>`;

const packages: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const roles = ["coming", "today", "door"].map((role) => t.role(role));
  // A tile of one of the sensors shows that one too, in its own part.
  const own = t.entity;
  if (own !== undefined && !roles.some((list) => list.some((one) => one.entity_id === own.entity_id))) {
    const said = plainName(own);
    roles[own.entity_id.startsWith("binary_sensor.") || /delivered|waiting|detected|at the door/.test(said) ? 2 : /transit|shipped|coming/.test(said) ? 0 : 1]!.push(own);
  }
  const every = roles.flat();
  const gone = !t.sample && every.length > 0 && every.every(isGone);
  // What came on another day is long inside.
  const now = new Date();
  const came = roles[2]!.filter((one) => numberOf(one) === undefined || one.last_changed === undefined || new Date(one.last_changed).toDateString() === now.toDateString());
  const [coming, today, door] = t.sample ? [{ n: 1, counted: true }, { n: 2, counted: true }, { n: 0, counted: true }] : [parcelsIn(roles[0]!), parcelsIn(roles[1]!), parcelsIn(came)];
  // A doorbell sees what lies there now; a carrier only counts what it brought.
  const waits = came.find((one) => !isGone(one) && numberOf(one) === undefined && parcelsIn([one]).n > 0);
  const seen = waits !== undefined;
  const at = gone ? -1 : seen ? 2 : today.n > 0 ? 1 : door.n > 0 ? 2 : coming.n > 0 ? 0 : -1;
  const since = sinceWords(waits);
  const [title, sub, short] = gone ? ["Offline", "", "Offline"] : at === 2 && !seen ? [`${door.n} delivered`, coming.n > 0 ? `${coming.n} more on the way` : "", `${door.n} came`] : at === 2 ? ["At the door", since !== undefined ? `Since ${since}` : today.n > 0 ? `${today.n} more today` : "", "At the door"]
    : at === 1 ? [today.counted ? `${today.n} out for delivery` : "Out for delivery", t.sample ? "Before 10 PM" : door.n > 0 ? `${door.n} delivered` : coming.n > 0 ? `${coming.n} more on the way` : "Today", today.counted ? `${today.n} today` : "Today"]
      : at === 0 ? [coming.counted ? `${coming.n} on the way` : "On the way", answering(roles[1]!).length > 0 ? "None today" : "", coming.counted ? `${coming.n} coming` : "On its way"] : ["No packages", "", "None"];
  const px = b.w - (w ? 20 : 28);
  const z = Math.floor(clamp((b.h - (w ? 18 : 28) - (w ? 30 : 49)) / 0.86, 20, w ? 44 : 74));
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`<div class="pad"><div style=${at < 0 ? "opacity:.45" : ""}>${art(parcel(z))}</div><div class="end">${w ? line("nm", b.w < 130 ? short : title, px, 13) : html`${line("nm", title, px, 14.5)}${sub === "" ? nothing : line("sub", sub, px, 12.5)}`}<div class="ln">${[0, 1, 2].map((k) => html`<i class=${k <= at ? "o" : ""}></i>`)}</div></div></div>`,
  };
};

// ── pet feeder ───────────────────────────────────────────────────────────

/** How full the bowl is drawn, 0 to 0.62: from the food left, half where
 * nothing says. */
export function bowlOf(food: LiveEntity | undefined): number {
  if (isGone(food)) return 0.31;
  if (food!.entity_id.startsWith("binary_sensor.")) return food!.state === "on" ? 0.08 : 0.31;
  const n = numberOf(food);
  if (n !== undefined && food!.attributes?.unit_of_measurement === "%") return clamp(n / 100, 0, 1) * 0.62;
  return /low|empty|refill/i.test(food!.state ?? "") ? 0.08 : /full|high/i.test(food!.state ?? "") ? 0.62 : 0.31;
}

/** What the feeder gave today. An amount in grams is no number of meals. */
export function mealsOf(meals: LiveEntity | undefined, last: LiveEntity | undefined, of: number, now = new Date()): { words: string; short: string } {
  const n = isGone(meals) ? undefined : numberOf(meals);
  const unit = String(meals?.attributes?.unit_of_measurement ?? "").trim();
  const amount = /^(g|kg|mg|oz|lb|ml|l|cups?|%)$/i.test(unit) || /\bamount\b/.test(plainName(meals));
  if (n !== undefined && !amount) return { words: n > of ? `${digits(n)} meals` : `${digits(n)} of ${of} meals`, short: n > of ? `${digits(n)} meals` : `${digits(n)} of ${of}` };
  const at = isGone(last) ? undefined : sinceWords({ entity_id: "", last_changed: last!.state! }, now, true);
  if (at !== undefined) return { words: `Last meal ${at}`, short: at };
  if (n !== undefined && unit !== "" && unit !== "%" && /today/.test(plainName(meals))) return { words: `${digits(n)} ${unit} today`, short: `${digits(n)} ${unit}` };
  return { words: of === 1 ? "1 meal a day" : `${of} meals a day`, short: "" };
}

const bowl = (f: number): string => `<ellipse cx="50" cy="55" rx="39" ry="4" fill="#0006"/><path d="M18 ${35 - f * 20}Q50 ${26 - f * 34} 82 ${35 - f * 20}L82 36H18z" fill="#a9713c"/>${Array.from({ length: 11 }, (_, i) => `<ellipse cx="${(24 + i * 5.2).toFixed(1)}" cy="${(35 - f * 15 - Math.sin((i / 10) * 3.14) * f * 13 + (i % 3) * 2).toFixed(1)}" rx="3.6" ry="2.6" fill="${i % 2 === 1 ? "#c98d50" : "#8d5a2c"}"/>`).join("")}<path d="M12 33h76l-9 19q-1.500 3-5 3H26q-3.500 0-5-3z" fill="#e8eaee"/><path d="M12 33h76l-2 4H14z" fill="#fff"/>`;

const FEED_WORDS = /\b(manual )?(feed(ing)?( now)?|dispense|feedings? today|meals today|portions today|food (level|left))$/i;

const petfeeder: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const own = t.entity;
  const reads = own?.entity_id.startsWith("sensor.") === true;
  const feed = own !== undefined && !reads ? own : t.role("feed")[0];
  const meals = t.role("meals")[0] ?? (reads ? own : undefined);
  const gone = !t.sample && (feed === undefined ? isGone(meals) : feed.state === "unavailable");
  const of = Math.round(Number(t.option("of")) || 3);
  const given = t.option("name");
  const name = (t.own === t.face.name ? undefined : t.own) ?? (typeof given === "string" && given.trim() !== "" ? given.trim() : t.sample ? "Cat Food" : bareName(t.name, FEED_WORDS));
  const said = gone ? { words: "Offline", short: "Offline" } : t.sample ? { words: `2 of ${of} meals`, short: `2 of ${of}` } : mealsOf(meals, t.role("last")[0], of);
  const px = b.w - (w ? 20 : 28);
  const key = !w && (t.sample || feed !== undefined);
  const room = px - (key ? 50 : 0);
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`${drawing(t, 100, bowl(t.sample ? 0.34 : bowlOf(t.role("food")[0])), 6)}${foot(w ? 40 : 60)}<div class="pad"><div class="end row"><div class="col sp">${w && b.w < 130 ? line("nm ink", said.short === "" ? name : said.short, px, 13)
      : html`${line("nm ink", name, room, w ? 13 : 14.5)}${line("sub ink", firstFit(room, 11, said.words, said.words.replace(/^Last meal /, "Fed ")), room, w ? 11.5 : 12.5)}`}</div>${key ? html`<div class="btn w">${t.symbol("plus", 15)}</div>` : nothing}</div></div>`,
  };
};

export const thingsFamily: LiveFamily = {
  stills: { printer, packages, petfeeder, pool, plants },
  styles: `
.k-packages .ln{display:flex;gap:4px;margin-top:7px}.k-packages .ln i{height:4px;flex:1;border-radius:2px;background:#ffffff2a}.k-packages .ln i.o{background:var(--c)}
${WATER_STYLES}`,
};
