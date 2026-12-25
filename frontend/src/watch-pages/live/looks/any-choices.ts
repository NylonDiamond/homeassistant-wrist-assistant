// The stills of words to choose from and of what was done: the ship's
// telegraph, the word rings and the date stamp (20L, B, M).

import { html, nothing } from "lit";
import type { LiveField } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { tileKind } from "../../model.js";
import { choiceWords } from "../climate.js";
import { speedsOf } from "../heating.js";
import { type LiveDraw, type LiveStill, artId, clamp, numberOf } from "../kit.js";
import { isOffline, line, widthOf } from "../switch-parts.js";
import { switchesFamily } from "../switches.js";
import { art, clockWords, listOf, textOf } from "../words.js";
import { NO_ANSWER, R, across, changedAt, countKey, countName, down, drawing, name, polar, ranAt, round, sampleName, sub, subSize } from "./any-kit.js";

// ── a ship's telegraph ───────────────────────────────────────────────────

interface Choices { words: string[]; rest: boolean[]; at: number; gone: boolean }
const isRest = (id: string): boolean => /^(off|stop|none|standby)$/i.test(id);
const MODES: Readonly<Record<string, string>> = { off: "Off", heat: "Heat", cool: "Cool", heat_cool: "Auto", auto: "Auto", dry: "Dry", fan_only: "Fan" };

/** What a list, a fan, a thermostat or a humidifier can be set to, in Home
 * Assistant's own order. `at` is -1 where none is in use. */
export function choicesOf(one: LiveEntity | undefined): Choices {
  const kind = tileKind(one?.entity_id ?? "");
  const gone = isOffline(one);
  const made = (ids: readonly string[], words: string[], at: number): Choices => ({ words, rest: ids.map(isRest), at: gone ? -1 : at, gone });
  if (kind === "fan") {
    const on = one?.state === "on";
    if (((numberOf(one, "supported_features") ?? 1) & 1) === 0) {
      const presets = listOf(one, "preset_modes").filter((id) => !isRest(id));
      const preset = presets.indexOf(textOf(one, "preset_mode") ?? "");
      return made(["off", ...presets], ["Off", ...presets.map(choiceWords)], !on ? 0 : preset < 0 ? -1 : preset + 1);
    }
    const speeds = speedsOf(one);
    const v = on ? numberOf(one, "percentage") : 0;
    let near = v === undefined ? -1 : 0;
    if (v !== undefined && v > 0) speeds.forEach((speed, i) => { if (i > 0 && (near === 0 || Math.abs(speed.v - v) < Math.abs(speeds[near]!.v - v))) near = i; });
    return made(speeds.map((speed) => speed.name), speeds.map((speed) => speed.name), near);
  }
  if (kind === "climate") {
    const modes = listOf(one, "hvac_modes");
    // One that has both keeps them apart.
    const both = modes.includes("heat_cool") && modes.includes("auto");
    return made(modes, modes.map((id) => (both && id === "heat_cool" ? "Range" : MODES[id] ?? choiceWords(id))), modes.indexOf(one?.state ?? ""));
  }
  if (kind === "humidifier") {
    const modes = listOf(one, "available_modes");
    return made(modes, modes.map(choiceWords), one?.state === "on" ? modes.indexOf(textOf(one, "mode") ?? "") : -1);
  }
  const options = listOf(one, "options");
  return made(options, options.map(choiceWords), options.indexOf(one?.state ?? ""));
}

/** Six places at most: five of them and More, the one in use always there. */
export function sixPlaces(count: number, at: number): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  if (count <= 6) return all;
  const five = all.slice(0, 5);
  if (at >= 5) five[4] = at;
  return [...five, -1];
}

export const telegraph: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s: Choices = t.sample ? { words: ["Stop", "Slow", "Half", "Full"], rest: [true, false, false, false], at: 2, gone: false } : choicesOf(t.entity);
  const called = t.sample ? sampleName(t, "Pool Pump") : t.name;
  const few = s.words.length < 2;
  const places = few ? [] : sixPlaces(s.words.length, s.at);
  const now = places.indexOf(s.at);
  const known = now >= 0 && s.at >= 0;
  const n = Math.max(1, places.length);
  const half = b.w > b.h * 1.4;
  const k = w ? 6.5 : 9;
  const cx = b.w / 2;
  // With no place lit the words have the foot for themselves, under the wheel,
  // and there is no knob to leave room for.
  const apart = !half && !known;
  const above = (w ? 4 : 10) + (known ? k * (w ? 1.8 : 2) : 0);
  const r = apart ? Math.min(b.w - 20, b.h - 54) / 2 : half ? Math.min(b.w / 2 - 20, b.h - (w ? 26 : 51) - above) : Math.min(b.w, b.h) / 2 - k * 1.9 - (w ? 4 : 7);
  const cy = apart ? r + 8 : half ? above + r : b.h / 2 + (w ? 1 : 2);
  const sweep = half ? 180 : 250;
  const step = sweep / n;
  const from = -sweep / 2;
  const mid = (i: number) => from + step * (i + 0.5);
  const hub = r * 0.34;
  const u = artId("ship");
  const spot = (radius: number, turn: number) => polar(cx, cy, radius, turn).join(" ");
  const full = subSize(b);
  const words: { x: number; y: number; words: string; size: number; dark: boolean }[] = [];
  let hidden = false;
  const wedges = places.map((place, i) => {
    const a = from + step * i;
    const z = a + step;
    const lit = known && i === now;
    // Narrow places have their word nearer the rim.
    const m = r * (n > 4 ? 0.74 : half ? 0.68 : 0.635);
    // As wide as the wedge is at the height of its word: to the rim, to the hub
    // and to the spokes at its sides.
    const [x, y] = polar(cx, cy, m, mid(i));
    const dx = Math.abs(x - cx);
    const dy = cy - y;
    const spokes = [a, z].map((one) => (one * Math.PI) / 180).filter((one) => Math.cos(one) * dy > 0.01).map((one) => Math.abs(x - cx - dy * Math.tan(one)));
    const px = (n > 4 ? 1.9 : 2.1) * Math.min(Math.sqrt((r - 6) ** 2 - dy * dy) - dx, Math.abs(dy) < hub ? dx - Math.sqrt(hub * hub - dy * dy) : r, ...spokes);
    const whole = place < 0 ? "More" : s.words[place]!;
    const least = full * 0.62;
    const first = whole.split(/[\s/]+/)[0]!;
    // "Mode 7" is not "Mode" beside "Mode 1". A place too small for its word
    // has a dot, and the foot says the one in use.
    const alone = s.words.filter((one) => one.split(/[\s/]+/)[0] === first).length < 2;
    const said = widthOf(whole, full * 0.8) <= px || !alone ? whole : first;
    const fits = widthOf(said, least) <= px;
    if (fits) words.push({ x, y, words: said, size: clamp(px / Math.max(0.1, widthOf(said, 1)), least, full), dark: lit });
    else if (lit) hidden = true;
    return `<path d="M${spot(hub, a)}L${spot(r - 5, a)}A${R(r - 5)} ${R(r - 5)} 0 0 1 ${spot(r - 5, z)}L${spot(hub, z)}A${R(hub)} ${R(hub)} 0 0 0 ${spot(hub, a)}z" fill="${lit ? (s.rest[place] ? "#cfd3da" : "#ffcf6b") : "#14161b"}" stroke="#b98f45" stroke-width="1.3"/>${fits ? "" : `<circle cx="${x}" cy="${y}" r="2" fill="${lit ? "#2a1c05" : "#b98f45"}"/>`}`;
  }).join("");
  const turn = `transform="rotate(${R(known ? mid(now) : 0)} ${R(cx)} ${R(cy)})"`;
  const knob = known ? `<g ${turn}><rect x="${R(cx - 3)}" y="${R(cy - r - k * 0.8)}" width="6" height="${R(k * 2)}" fill="url(#${u}R)"/><circle cx="${R(cx)}" cy="${R(cy - r - k * 0.9)}" r="${k}" fill="url(#${u}H)" stroke="#4d3510" stroke-width=".8"/></g>` : "";
  const pointer = known ? `<clipPath id="${u}C"><rect width="${R(b.w)}" height="${R(half ? cy : b.h)}"/></clipPath><g clip-path="url(#${u}C)"><path ${turn} d="M${R(cx - hub * 0.4)} ${R(cy)}L${R(cx)} ${R(cy - hub * 1.3)}L${R(cx + hub * 0.4)} ${R(cy)}z" fill="url(#${u}H)"/></g>` : "";
  const plate = half
    ? `<path d="M${R(cx - r)} ${R(cy + 3)}V${R(cy)}A${R(r)} ${R(r)} 0 0 1 ${R(cx + r)} ${R(cy)}v3z" fill="url(#${u}R)" stroke="#4d3510" stroke-width=".7"/>${few ? `<path d="M${R(cx - r + 5)} ${R(cy)}A${R(r - 5)} ${R(r - 5)} 0 0 1 ${R(cx + r - 5)} ${R(cy)}z" fill="url(#${u}F)"/>` : ""}<path d="M${R(cx - hub)} ${R(cy)}A${R(hub)} ${R(hub)} 0 0 1 ${R(cx + hub)} ${R(cy)}z" fill="#0f1013"/>`
    : `<circle cx="${R(cx)}" cy="${R(cy)}" r="${R(r)}" fill="url(#${u}R)" stroke="#4d3510" stroke-width=".7"/><circle cx="${R(cx)}" cy="${R(cy)}" r="${R(r - 5)}" fill="url(#${u}F)"/>`;
  const middle = half
    ? `<path d="M${R(cx - hub * 0.5)} ${R(cy + 1)}A${R(hub * 0.5)} ${R(hub * 0.5)} 0 0 1 ${R(cx + hub * 0.5)} ${R(cy + 1)}z" fill="url(#${u}H)" stroke="#4d3510" stroke-width=".7"/><rect x="${R(cx - r - 5)}" y="${R(cy)}" width="${R(r * 2 + 10)}" height="${w ? 4 : 6}" rx="${w ? 2 : 3}" fill="url(#${u}R)"/>`
    : `<circle cx="${R(cx)}" cy="${R(cy)}" r="${R(hub * 0.55)}" fill="url(#${u}H)" stroke="#4d3510" stroke-width=".7"/>`;
  const defs = `<defs>${down(`${u}R`, "#fbe6ad", "#b98f45", "#6d4d1c")}${round(`${u}H`, 0.4, 0.25, 0.9, [0, "#fff0c0"], [0.5, "#c99f52"], [1, "#694a1b"])}${round(`${u}F`, 0.5, 0.3, 0.8, [0, "#25282f"], [1, "#0c0d10"])}</defs>`;
  const shade = half ? "" : `<ellipse cx="${R(cx)}" cy="${R(cy + 4)}" rx="${R(r + 2)}" ry="${R(r + 2)}" fill="#000" opacity=".3"/>`;
  // What it is at stands under the name, where the wedge cannot say it.
  const said = s.gone ? NO_ANSWER : few ? "No choices" : !known ? "Not chosen" : s.words[s.at]!;
  // In the wheel the name stays inside its rim, also at its foot.
  const px = half || apart ? b.w - (w ? 20 : 28) : Math.min(r * 1.44, 2 * Math.sqrt((r - 7) ** 2 - (r * 0.45 + 12) ** 2));
  const inOne = `${called}, ${known ? said : said.toLowerCase()}`;
  const foot = half || apart
    ? html`<div class="pad" style=${`padding-bottom:${w ? 6 : 11}px`}><div class="end cen">${w && (!known || hidden) ? line(widthOf(inOne, 11) <= px ? inOne : said, px, { size: 13 }) : name(t, called, px)}${w ? nothing : sub(t, said, px)}</div></div>`
    : html`<div class="gp cen" style=${`left:${R(cx - r * 0.72)}px;width:${R(r * 1.44)}px;top:${R(cy + r * 0.45)}px`}>${name(t, hidden ? s.words[s.at]! : called, px)}</div>`;
  return {
    cls: s.gone ? "na" : "",
    body: html`${drawing(b, `${defs}${shade}${knob}${plate}${wedges}${pointer}${middle}`)}${words.map((one) => html`<i class=${`wd${one.dark ? " o" : ""}`} style=${`left:${one.x}px;top:${one.y}px;font-size:${R(one.size)}px`}>${one.words}</i>`)}${foot}`,
  };
};

// ── rings of words ───────────────────────────────────────────────────────

interface Ring { words: readonly [before: string, now: string, after: string]; wide: number; color: string; label?: boolean }
const RING_COLORS = ["#c79bff", "#5fd0a5", "#ffbf5c", "#7fb4ff"];
const EVENING: readonly Ring[] = [
  { words: ["Music", "Movie", "Dinner"], wide: 1.02, color: RING_COLORS[0]! }, { words: ["Office", "Living Room", "Bedroom"], wide: 1.34, color: RING_COLORS[1]! },
  { words: ["5%", "20%", "40%"], wide: 0.72, color: RING_COLORS[2]! }, { words: ["1 hour", "2 hours", "3 hours"], wide: 0.92, color: RING_COLORS[3]! },
];

/** The rings of a script's fields: those with a list of words, the picked ones
 * in their order, each at its default, else at its first word. */
export function ringsOf(fields: readonly (Pick<LiveField, "key"> & Partial<LiveField>)[], picked: readonly string[], most: number): Ring[] {
  const able = fields.filter((one) => (one.choices?.length ?? 0) > 1);
  const shown = (picked.length === 0 ? able : picked.flatMap((key) => able.find((one) => one.key === key) ?? [])).slice(0, most);
  return shown.map((field, i) => {
    const words = field.choices!.map((one) => one.name);
    const n = words.length;
    const at = Math.max(0, field.choices!.findIndex((one) => String(one.value) === String(field.default)));
    const long = Math.max(...words.map((one) => widthOf(one, 1)));
    return { words: [words[(at + n - 1) % n]!, words[at]!, words[(at + 1) % n]!], wide: clamp(long, 2, 6) + 1.4, color: RING_COLORS[i % 4]! };
  });
}

export const wordrings: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const most = w ? 3 : 4;
  const gone = !t.sample && isOffline(t.entity);
  const given = t.option("rings");
  const picked = Array.isArray(given) ? given : [];
  const fields = t.sample || t.entity === undefined ? undefined : t.answers.fields(t.entity.entity_id);
  // One that asks for nothing is a plain button to push.
  if (fields !== undefined && !gone && ringsOf(fields, picked, most).length === 0) {
    const push = switchesFamily.stills.push!(t);
    return { ...push, cls: `k-push ${push.cls ?? ""}`.trim() };
  }
  // Without an answer each ring says what it is for, and no word it may not have.
  const blank = (i: number, words = ""): Ring => ({ words: ["", words, ""], wide: words === "" ? 3 : widthOf(words, 1) + 1.4, color: RING_COLORS[i]!, label: true });
  const rings = t.sample ? EVENING.slice(0, most) : fields !== undefined ? ringsOf(fields, picked, most)
    : picked.length > 0 ? picked.slice(0, most).map((key, i) => blank(i, choiceWords(key))) : Array.from({ length: most }, (_, i) => blank(i));
  const high = w ? 68 : 90;
  const row = high / 3.1;
  const sum = rings.reduce((all, one) => all + one.wide, 0);
  const p = w ? 35 : 44;
  const at = high + (b.h - high) / 2;
  const left = w ? 11 : 14;
  const px = b.w - left - (w ? 52 : 70);
  const running = !t.sample && t.entity?.state === "on";
  const says = gone ? NO_ANSWER : running ? "Running" : w ? "Turn, then play" : "Turn the words, then press play";
  const called = t.sample ? sampleName(t, "Set the evening") : t.name;
  return {
    cls: gone ? "na" : "",
    body: html`<div class="cy gl" style=${`height:${high}px`}>${rings.map((ring) => {
      const each = (b.w * ring.wide) / sum - 2;
      const word = (said: string, i: number) => line(t.sample && w ? said.replace(" Room", "") : said, each - 12, { size: i === 1 ? (w ? 13.5 : 15.5) : w ? 11.5 : 13, cls: `u${i === 1 ? (ring.label ? " l" : " o") : ""}`, style: `height:${R(row)}px;line-height:${R(row)}px` });
      return html`<div class="rg" style=${`flex:${(ring.wide / sum).toFixed(3)} 1 0;--k:${ring.color}`}><div class="ws" style=${`top:${R(high / 2 - row * 1.5)}px`}>${ring.words.map(word)}</div><div class="sh"></div><div class="ln" style=${`top:${R(high / 2 + row / 2 - 2)}px`}></div></div>`;
    })}</div><div class="ft" style=${`left:${left}px;width:${R(px)}px;top:${R(at - (w ? 16 : 17))}px`}>${name(t, called, px)}${sub(t, says, px)}</div><div class="pl" style=${`width:${p}px;height:${p}px;right:${w ? 8 : 12}px;top:${R(at - p / 2)}px`}>${t.symbol("play.fill", w ? 14 : 17)}</div>`,
  };
};

// ── a date stamp ─────────────────────────────────────────────────────────

interface Stamped { date: string; time: string; day: string; seed: number }
interface Card { name: string; stamps: Stamped[]; today: string; says: string }
const upper = (words: string): string => words.replace(/\s/g, " ").toLocaleUpperCase();
const stampOf = (at: Date): Stamped => ({
  date: upper(at.toLocaleDateString(undefined, { month: "short", day: "numeric" })), time: upper(clockWords(at)), day: upper(at.toLocaleDateString(undefined, { weekday: "short" })), seed: Math.floor(at.getTime() / 60_000),
});

/** The times on the card, the newest first. The tile's own stamps are kept by
 * the integration; those of a thing are in the history, which a still does not
 * read: of these it has the last one alone, and no count. */
export function cardOf(t: LiveDraw): Card {
  if (t.sample) return { name: countName(t, "Cat Fed"), today: "1 today", says: "", stamps: [{ date: "DEC 23", time: "7:02 AM", day: "WED", seed: 3 }, { date: "DEC 22", time: "6:15 PM", day: "TUE", seed: 2 }, { date: "DEC 22", time: "7:10 AM", day: "TUE", seed: 1 }] };
  const e = t.entity;
  if (e === undefined) {
    const called = countName(t, "");
    const last = t.answers.mark(countKey(t, "never"));
    const today = t.answers.mark(countKey(t, "day"));
    const times = last === undefined ? [] : last.times.length > 0 ? last.times : last.at === undefined || last.n === 0 ? [] : [last.at];
    return { name: called, today: today === undefined ? "" : `${today.n} today`, says: last === undefined || times.length > 0 ? "" : "Not stamped yet", stamps: times.map((at) => stampOf(new Date(at))) };
  }
  const at = tileKind(e.entity_id) === "counter" ? ((numberOf(e) ?? 0) > 0 ? changedAt(e) : undefined) : ranAt(e);
  return { name: t.name, today: "", says: isOffline(e) ? NO_ANSWER : at === undefined ? "Not stamped yet" : "", stamps: at === undefined || isOffline(e) ? [] : [stampOf(at)] };
}

/** The wooden stamp at the right edge. */
function tool(w: number, h: number): string {
  const x = w - 40;
  const y = h - 12;
  const u = artId("stamp");
  return `<svg class="tl" viewBox="0 0 ${R(w)} ${R(h)}" aria-hidden="true"><defs>${across(`${u}W`, [0, "#5a2413"], [0.32, "#c9683f"], [0.5, "#a94e2b"], [1, "#4a1c0e"])}${across(`${u}M`, [0, "#7b7f89"], [0.35, "#f4f5f8"], [1, "#6a6e78"])}</defs><ellipse cx="${R(x + 2)}" cy="${R(y + 1)}" rx="31" ry="5" fill="#5c4a1e" opacity=".35"/><rect x="${R(x - 25)}" y="${R(y - 5)}" width="50" height="5" rx="1.5" fill="#4a2a94"/><path d="M${R(x - 27)} ${R(y - 5)}v-9q0-3 3-3h48q3 0 3 3v9z" fill="url(#${u}W)"/><path d="M${R(x - 24)} ${R(y - 15.5)}h48" stroke="#ffd0b0" stroke-opacity=".5"/><rect x="${R(x - 10)}" y="${R(y - 22)}" width="20" height="5.5" rx="1.5" fill="url(#${u}M)"/><path d="M${R(x - 8)} ${R(y - 22)}C${R(x - 4)} ${R(y - 30)} ${R(x - 6)} ${R(y - 35)} ${R(x - 11)} ${R(y - 41)}C${R(x - 19)} ${R(y - 52)} ${R(x - 11)} ${R(y - 66)} ${R(x)} ${R(y - 66)}S${R(x + 19)} ${R(y - 52)} ${R(x + 11)} ${R(y - 41)}C${R(x + 6)} ${R(y - 35)} ${R(x + 4)} ${R(y - 30)} ${R(x + 8)} ${R(y - 22)}z" fill="url(#${u}W)"/><ellipse cx="${R(x - 5)}" cy="${R(y - 56)}" rx="4" ry="6" fill="#ffe3d0" opacity=".55" transform="rotate(20 ${R(x - 5)} ${R(y - 56)})"/></svg>`;
}

const TURNS = [-3.5, 1.5, -1.5, 2.5, -2.5];
const INSETS = [0, 14, 4, 20, 8];

export const datestamp: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = cardOf(t);
  const large = b.w > 200;
  const narrow = w && b.w < 150;
  const head = w ? 26 : 36;
  const most = w ? 2 : 3;
  const row = (b.h - head - (w ? 4 : 8)) / (w ? 2.4 : 3.3);
  const pad = w ? 10 : 14;
  let y = head;
  const prints = Array.from({ length: most }, (_, i) => {
    const high = i > 0 ? row : row * (w ? 1.25 : 1.3);
    const one = s.stamps[i];
    const top = y;
    y += high;
    const rule = html`<div class="ru" style=${`top:${R(y)}px`}></div>`;
    if (one === undefined) return rule;
    const words = !narrow ? `${one.date}  ${one.time}` : i > 0 ? `${one.day} ${one.time}` : one.time;
    const full = i > 0 ? (w ? (narrow ? 11 : 12.5) : large ? 14.5 : 13) : w ? 13 : large ? 19 : 15;
    const inset = pad + (i > 0 ? INSETS[one.seed % 5]! * (large ? 1.1 : w ? (narrow ? 0 : 0.6) : 0.7) : large ? 18 : 0);
    const frame = large ? b.w * 0.76 : b.w - 2 * pad;
    const room = i > 0 ? b.w - inset - pad : frame - (w ? 8 : 14);
    const size = Math.min(full, room / (widthOf(words, 1.05) + (narrow && i > 0 ? 0 : 0.03) * words.length));
    return html`<div class=${`pt${i > 0 ? "" : " a"}`} style=${`--r:${TURNS[one.seed % 5]}deg;opacity:${[0.95, 0.62, 0.42][i]};${narrow && i > 0 ? "letter-spacing:0;" : ""}font-size:${size.toFixed(1)}px;left:${R(inset)}px;top:${R(top + high * (i > 0 ? 0.16 : 0.14))}px;height:${R(high * (i > 0 ? 0.7 : 0.74))}px;${i > 0 ? "" : `width:${R(frame)}px`}`}>${words}</div>${rule}`;
  });
  const px = b.w - 2 * pad;
  const today = narrow || s.today === "" ? "" : s.today;
  const left = px - (today === "" ? 0 : widthOf(today, w ? 13 : 14.5) + 8);
  return {
    cls: s.says === NO_ANSWER ? "na" : "",
    body: html`<div class="hd">${name(t, s.name, left, "flex:1;min-width:0")}${today === "" ? nothing : html`<div class="nm" style="flex:none;opacity:.6">${today}</div>`}</div>${large ? art(tool(b.w, b.h)) : nothing}<div class="rd" style=${`top:${head - 1}px`}></div>${prints}
      ${s.says === "" ? nothing : line(s.says, large ? b.w * 0.62 : px, { size: w ? 12 : 14, cls: "yt", style: `left:${pad}px;top:${head}px;height:${R(row * (w ? 1.25 : 1.3))}px;line-height:${R(row * (w ? 1.25 : 1.3))}px` })}`,
  };
};

export const CHOICES_STYLES = `
.k-telegraph .wd{position:absolute;transform:translate(-50%,-50%);font-style:normal;line-height:1;font-weight:600;color:#f1e6cb;white-space:nowrap}.k-telegraph .wd.o{color:#241703}.k-telegraph.na .wd{opacity:.5}.k-telegraph .gp{position:absolute}
.k-wordrings .cy{position:absolute;left:0;right:0;top:0;display:flex;background:#08090b;box-shadow:0 7px 12px #0007}.k-wordrings .rg{position:relative;overflow:hidden;min-width:0;margin:0 1px;background:linear-gradient(90deg,#fff3,#fff0 5px,#fff0 calc(100% - 5px),#0006),linear-gradient(#17181c,#3c3f47 34%,#555962 50%,#3c3f47 66%,#131417)}
.k-wordrings .rg:before,.k-wordrings .rg:after{content:"";position:absolute;top:0;bottom:0;width:4px;background:repeating-linear-gradient(#0008 0 1.5px,#ffffff2e 1.5px 3px)}.k-wordrings .rg:before{left:0}.k-wordrings .rg:after{right:0}
.k-wordrings .ws{position:absolute;left:0;right:0}.k-wordrings .u{text-align:center;white-space:nowrap;font-weight:600;letter-spacing:-.01em;color:#ffffff94;transform:scaleY(.8)}.k-wordrings .u.o{color:#fff;transform:none}.k-wordrings .u.l{color:#ffffffa8;transform:none}
.k-wordrings .sh{position:absolute;inset:0;background:linear-gradient(#000000c4,#00000030 30%,transparent 42%,transparent 58%,#0000003d 70%,#000000d0)}.k-wordrings .ln{position:absolute;left:0;right:0;height:2.5px;background:var(--k);opacity:.95}
.k-wordrings .ft{position:absolute}.k-wordrings .pl{position:absolute;border-radius:50%;background:#fff;color:#15171b;display:grid;place-items:center}.k-wordrings.na .pl{opacity:.4}
.k-datestamp{background:linear-gradient(160deg,#efe5cc,#dccfae)!important;color:#2b2415!important}.k-datestamp.na{filter:saturate(.25) brightness(.82)}.k-datestamp .hd{position:absolute;left:0;right:0;top:0;padding:11px 14px 0;display:flex;gap:8px;justify-content:space-between}.wx .k-datestamp .hd{padding:7px 10px 0}
.k-datestamp .ru{position:absolute;left:0;right:0;height:1px;background:#4f74a852}.k-datestamp .rd{position:absolute;left:0;right:0;height:1.5px;background:#c2453a80}.k-datestamp .tl{position:absolute;inset:0;width:100%;height:100%;z-index:2;overflow:visible}.k-datestamp .yt{position:absolute;font-weight:600;color:#2b2415a8;white-space:nowrap}
.k-datestamp .pt{position:absolute;white-space:nowrap;font-weight:700;letter-spacing:.03em;color:#5a35a8;display:flex;align-items:center;justify-content:center;transform:rotate(var(--r));-webkit-mask:repeating-linear-gradient(103deg,#000 0 6px,#0007 7px 8px,#000 9px 17px,#000a 18px 19px,#000 20px 31px);mask:repeating-linear-gradient(103deg,#000 0 6px,#0007 7px 8px,#000 9px 17px,#000a 18px 19px,#000 20px 31px)}.k-datestamp .pt.a{border:2.2px solid;border-radius:6px;box-shadow:inset 0 0 0 1.5px #e9dfc4,inset 0 0 0 2.3px #5a35a880}`;
