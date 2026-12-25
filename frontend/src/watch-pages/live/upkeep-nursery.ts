// The stills of the updates and of the nursery. The mocks' drawings are in
// 3-music-time-home.js ("upd") and 9-pages.js ("baby") of the second round.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { answering, bareName, foot, spanWords } from "./around.js";
import { line, wordsWidth } from "./fit.js";
import { type LiveStill, isGone, numberOf } from "./kit.js";
import { art, cssUrl, minutesSince, pictureOf, plainName, textOf } from "./words.js";

// ── updates ──────────────────────────────────────────────────────────────

const isInstalling = (one: LiveEntity): boolean => one.attributes?.in_progress === true || numberOf(one, "in_progress") !== undefined;
/** Whether Home Assistant can install it (UpdateEntityFeature.INSTALL). */
const installs = (one: LiveEntity): boolean => ((numberOf(one, "supported_features") ?? 0) & 1) === 1;

/** As many of the names as fit, and how many more. */
export function namesThatFit(names: readonly string[], px: number, size: number): string {
  for (let k = names.length; k > 0; k--) {
    const more = names.length - k;
    const words = `${names.slice(0, k).join(", ")}${more === 0 ? "" : ` and ${more} more`}`;
    if (wordsWidth(words, size) <= px) return words;
  }
  return names[0] ?? "";
}

export const updates: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const list = t.entity !== undefined ? [t.entity] : t.role("updates");
  const there = answering(list);
  const gone = !t.sample && there.length === 0;
  // Home Assistant's own update comes before those of the devices.
  const first = (one: LiveEntity) => (/^home assistant/i.test(textOf(one, "title") ?? "") ? 0 : 1);
  const open = there.filter((one) => one.state === "on").sort((a, z) => first(a) - first(z));
  const busy = there.find(isInstalling);
  const nameOf = (one: LiveEntity) => textOf(one, "title") ?? bareName(t.nameOf(one), /\b(firmware|software)?\s*update$/i);
  const button = !w && (t.sample || (busy === undefined && open.some(installs)));
  const [side, icon, gap] = w ? [9, 20, 8] : [12, 27, 11];
  const px = b.w - side * 2 - icon - gap - (button ? 76 + gap : 0);
  const size = w ? 11.5 : 12.5;
  let title: string;
  let sub = "";
  if (t.sample) [title, sub] = ["2 updates ready", w ? "Home Assistant" : "Home Assistant, Front Door Lock"];
  else if (gone) title = "Offline";
  else if (busy !== undefined) {
    const part = numberOf(busy, "update_percentage") ?? numberOf(busy, "in_progress");
    [title, sub] = [part === undefined ? "Updating" : `Updating, ${Math.round(part)}%`, nameOf(busy)];
  } else if (open.length === 0) title = "All up to date";
  else if (open.length === 1) {
    const version = textOf(open[0], "latest_version");
    const name = nameOf(open[0]!);
    title = "1 update ready";
    sub = version !== undefined && wordsWidth(`${name} ${version}`, size) <= px ? `${name} ${version}` : name;
  } else [title, sub] = [`${open.length} updates ready`, namesThatFit(open.map(nameOf), px * 1.08, size)];
  const done = !t.sample && !gone && busy === undefined && open.length === 0;
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`<div class="pad r"><div style="color:#5aa9ff">${t.symbol(done ? "checkmark.circle.fill" : "arrow.down.circle.fill", icon)}</div><div class="col sp">${line("nm", title, px, w ? 13 : 14.5)}${sub === "" ? nothing : line("sub", sub, px, size)}</div>${button ? html`<div class="btn" style="padding:0 15px">Update</div>` : nothing}</div>`,
  };
};

// ── nursery ──────────────────────────────────────────────────────────────

export interface Nursery {
  /** What is known of the room: whether the baby sleeps, else whether it is
   * quiet; nothing with only a camera. */
  words: string;
  /** Since when, in minutes. */
  minutes: number | undefined;
  /** The baby lies in the crib, sits up in it, or nobody says. */
  baby: "lies" | "up" | undefined;
  asleep: boolean;
  /** undefined: nothing listens. */
  loud: boolean | undefined;
}

const least = (ages: readonly (number | undefined)[]): number | undefined => {
  const known = ages.filter((one): one is number => one !== undefined);
  return known.length === 0 ? undefined : Math.min(...known);
};

export function nurseryOf(asleep: LiveEntity | undefined, sound: LiveEntity | undefined, motion: LiveEntity | undefined, over: number, now = Date.now()): Nursery {
  const level = isGone(sound) ? undefined : numberOf(sound);
  const loud = isGone(sound) ? undefined : level !== undefined ? level > over : /^(on|crying|loud|noise|detected)$/i.test(sound!.state ?? "");
  // Noise comes first: that is what a parent looks for.
  if (loud === true) {
    const cries = /\bcry(ing)?\b/.test(`${plainName(sound)} ${sound!.state}`.toLowerCase());
    return { words: cries ? "Crying now" : "Loud now", minutes: undefined, baby: "up", asleep: false, loud };
  }
  if (!isGone(asleep)) {
    const state = (asleep!.state ?? "").toLowerCase();
    const minutes = minutesSince(asleep, now);
    const bed = /\bin[ _]bed\b/.test(`${asleep!.entity_id} ${textOf(asleep, "friendly_name") ?? ""}`.toLowerCase()) && !/sleep/.test(asleep!.entity_id);
    if (state === "on" || /asleep|sleeping|deep|light|rem|in_bed/.test(state)) return { words: bed ? "In bed" : "Asleep", minutes, baby: "lies", asleep: !bed, loud };
    if (state === "off" || /awake|not_|out/.test(state)) return { words: bed ? "Not in bed" : "Awake", minutes, baby: bed ? undefined : "up", asleep: false, loud };
  }
  if (!isGone(motion) && motion!.state === "on") return { words: "Moving now", minutes: undefined, baby: undefined, asleep: false, loud };
  if (loud === undefined && isGone(motion)) return { words: "", minutes: undefined, baby: undefined, asleep: false, loud };
  // A level in dB changes all the time: only one that says on and off tells
  // since when it is quiet.
  const since = least([level === undefined ? minutesSince(sound, now) : undefined, isGone(motion) ? undefined : minutesSince(motion, now)]);
  return { words: loud === undefined ? "No motion" : "Quiet", minutes: since, baby: undefined, asleep: false, loud };
}

const STARS = '<circle cx="40" cy="30" r="1.3" fill="#fff"/><circle cx="70" cy="28" r="1" fill="#fff"/>';
const MOBILE = '<path d="M150 0v14M112 22q38-16 76 0M112 22v16M150 14v24M188 22v14" stroke="#cfc6f0" stroke-width="1.5" fill="none"/><path d="M112 38l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd98a"/><circle cx="150" cy="46" r="8" fill="#9ec5ff"/><path d="M188 36a9 9 0 1 0 6 15a10 10 0 0 1-6-15z" fill="#ffb3a0"/>';
/** What lies in the crib: with nobody to say who is in it, only the blanket. */
const inCrib = (s: Pick<Nursery, "baby" | "asleep" | "loud">): string => s.baby === "lies"
  ? `<path d="M101 112q12-13 30-9h52q16 0 16 12v10h-98z" fill="#8fa9e8"/><circle cx="118" cy="105" r="9" fill="#f0c9a8"/>${s.asleep ? '<path d="M112.500 106q2 1.800 4 0M119.500 106q2 1.800 4 0" stroke="#8a5f45" stroke-width="1.1" stroke-linecap="round" fill="none"/>' : ""}`
  : `<path d="M101 117q40-8 98 0v8h-98z" fill="#8fa9e8"/>${s.baby === undefined ? "" : `<path d="M136 118q0-22 14-22t14 22z" fill="#f2e3c8"/><circle cx="150" cy="88" r="10" fill="#f0c9a8"/><circle cx="146.4" cy="87.5" r="1.2" fill="#4a3528"/><circle cx="153.6" cy="87.5" r="1.2" fill="#4a3528"/>${s.loud === true ? '<circle cx="150" cy="92.4" r="2" fill="#a85b4a"/>' : '<path d="M147.500 91.500q2.500 2 5 0" stroke="#8a5f45" stroke-width="1.1" stroke-linecap="round" fill="none"/>'}`}`;
const crib = (inside: string, high: number): string => `<svg class="art" viewBox="0 0 300 ${high}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="by" x2="0" y2="1"><stop stop-color="#1a2052"/><stop offset="1" stop-color="#43396f"/></linearGradient><radialGradient id="bz" cx=".78" cy=".42" r=".55"><stop stop-color="#ffc27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffc27a" stop-opacity="0"/></radialGradient></defs><rect width="300" height="${high}" fill="url(#by)"/><rect width="300" height="${high}" fill="url(#bz)"/><rect x="28" y="16" width="52" height="56" rx="4" fill="#0f1538"/><path d="M58 30a14 14 0 1 0 9 24a15 15 0 0 1-9-24z" fill="#f4ecd4"/>${STARS}${MOBILE}<rect x="92" y="78" width="116" height="7" rx="3" fill="#e9dcc6"/><path d="M96 85h4v52h-4zM200 85h4v52h-4z" fill="#e9dcc6"/>${inside}${Array.from({ length: 9 }, (_, i) => `<path d="M${108 + i * 10.5} 85h2.500v42h-2.500z" fill="#d9cbb2" opacity=".85"/>`).join("")}<rect x="92" y="125" width="116" height="7" rx="3" fill="#d9cbb2"/><path d="M96 132h4v14h-4zM200 132h4v14h-4z" fill="#c4b59b"/></svg>`;

const BARS = [8, 13, 7, 16, 10, 6, 12, 8];

export const nursery: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const camera = t.entity?.entity_id.startsWith("camera.") === true ? t.entity : t.role("camera")[0];
  const s: Nursery = t.sample ? { words: "Asleep", minutes: 80, baby: "lies", asleep: true, loud: false } : nurseryOf(t.role("asleep")[0], t.role("sound")[0], t.role("motion")[0], Number(t.option("loud")) || 60);
  const gone = !t.sample && s.words === "" && isGone(camera);
  const area = t.option("area");
  const name = t.own ?? (typeof area === "string" ? t.areaName(area) : undefined) ?? bareName(t.name, /\bcamera$/i);
  const for1 = s.minutes === undefined || s.minutes < 1 ? "" : spanWords(s.minutes);
  const words = gone ? "Offline" : s.words === "" ? "" : for1 === "" ? s.words : `${s.words} for ${for1}`;
  const px = b.w - (w ? 20 : 28);
  const small = b.w < (w ? 130 : 220);
  const color = s.loud === true ? "#ffb340" : "#8fe0a4";
  const bars = s.loud === undefined || (small && w) ? nothing : html`<div class="bv" style=${`gap:${w ? 2 : 3}px`}>${BARS.slice(0, w ? 5 : small ? 6 : 8).map((h) => html`<i style=${`height:${Math.min(26, s.loud === true ? h * 1.6 : h)}px;background:${color}`}></i>`)}</div>`;
  const beside = bars === nothing || small ? 0 : (w ? 31 : s.words === "Quiet" ? 55 : 99);
  let text: TemplateResult;
  if (w) text = small && for1 !== "" ? html`${line("nm ink", s.words, px, 13)}${line("sub ink", for1, px, 11.5, "color:#ffffffd0")}` : line("nm ink", words === "" ? name : for1 === "" ? words : `${s.words}, ${for1.replace(/ min$/, for1.includes(" h ") ? "" : " min")}`, px - beside, 13);
  else text = html`${line("nm ink", name, px - beside, 14.5)}${words === "" ? nothing : line("sub ink", words, px - beside, 12.5, "color:#ffffffd0")}`;
  const at = pictureOf(camera);
  // With only a camera nothing is known of the baby, so nothing is drawn of one.
  const back = s.words !== "" ? art(crib(inCrib(s), small ? 190 : 160)) : html`<div class="cam">${t.symbol(gone ? "video.slash.fill" : "video.fill", w ? 24 : 34)}</div>${at === undefined || gone ? nothing : html`<div class="cam" style=${`background-image:${cssUrl(at)}`}></div>`}`;
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`${back}${foot(w ? 52 : 76)}${small && bars !== nothing ? html`<div class="tr">${bars}</div>` : nothing}<div class="pad"><div class="end row"><div class="col sp">${text}</div>${small ? nothing : html`${bars}${w || s.loud === undefined || s.words === "Quiet" || s.words.endsWith(" now") && s.loud ? nothing : html`<div class="sub" style=${`color:${color}`}>${s.loud ? "Loud" : "Quiet"}</div>`}`}</div></div>`,
  };
};

export const NURSERY_STYLES = `
.k-nursery .bv{display:flex;align-items:center;height:26px;flex:none}.k-nursery .bv i{width:3px;border-radius:2px}.k-nursery .tr{position:absolute;right:14px;top:10px}
.k-nursery .cam{position:absolute;inset:0;display:grid;place-items:center;color:#ffffff80;background:#17191e center/cover no-repeat}.k-nursery .cam+.cam{background-color:transparent}`;
