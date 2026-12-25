// The stills of an evening: the slot machine that picks (13E), the curtain of
// movie night (13F), a ticket to tear (13O) and the hearts of screen time (13P).

import { type TemplateResult, html, nothing, svg } from "lit";
import { liveCountKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { firstFit, line, wholeWords, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { andWords, listOf, minutesOf, textOf } from "../words.js";
import { type Piece, appColors, can, drawing, endWords, f1, filmAt, filmsOf, isPlug, lg, mins, raw, rnd, symbolAt } from "./screens-kit.js";

// ── the slot machine ─────────────────────────────────────────────────────

/** Six drawn posters: their sky, and what is on them, 48 by 48. */
const POSTERS: readonly (readonly [top: string, bottom: string, art: string])[] = [
  ["#33497c", "#e58a6c", '<circle cx="33" cy="17" r="6" fill="#ffe3b8"/><path d="M3 42 19 17l7 9 5-6 14 22z" fill="#1f2b52"/><path d="M19 17l-6 9.500 4-1.500 3 4 3-4 3 1z" fill="#fff"/>'],
  ["#0d2a4a", "#3f7f97", '<path d="M23 16 3 9v14z" fill="#ffe9b0" opacity=".7"/><path d="M20 40l2-22h7l2 22z" fill="#fff"/><path d="M21.500 25h8l.6 6h-9.200z" fill="#d8453c"/><path d="M21 17h9v-4l-4.500-4-4.500 4z" fill="#ffd76a"/><path d="M2 40h44v6H2z" fill="#0a1c30"/>'],
  ["#2c8a4c", "#57b56a", '<circle cx="24" cy="25" r="14" fill="#fff"/><path d="M24 17l7.500 5.500-2.900 8.800h-9.200L16.500 22.500z" fill="#1d2a22"/><path d="M24 11v6M31.500 22.500l5.500-2M28.600 31.300l3.600 5M19.400 31.300l-3.600 5M16.500 22.500l-5.500-2" stroke="#1d2a22" stroke-width="2"/>'],
  ["#c9854a", "#f3c98a", '<path d="M10 14q14-6 28 0v20q0 3-3 3H13q-3 0-3-3z" fill="#a8322d"/><path d="M13 17h22v9H13z" fill="#ffe9b4"/><circle cx="16.500" cy="31.500" r="2.300" fill="#fff3cf"/><circle cx="31.500" cy="31.500" r="2.300" fill="#fff3cf"/><path d="M14 38h20l4 6H10z" fill="#5a3a2b"/>'],
  ["#1f5a3a", "#8dbd6c", '<path d="M24 6C40 18 38 34 24 42 10 34 8 18 24 6z" fill="#d7f0a8"/><path d="M24 14v31M24 24l8-6M24 31l9-7M24 24l-8-6M24 31l-9-7" stroke="#2c6a3c" stroke-width="2" fill="none"/>'],
  ["#1a1238", "#5a2f6a", '<circle cx="24" cy="25" r="11" fill="#e8825f"/><path d="M15 20q9 4 18-1M13.500 26q10 5 21 0" stroke="#ffd9b0" stroke-width="2" fill="none" opacity=".7"/><path d="M7 32q-5 6 8 2t24-14q8-7 0-6" fill="none" stroke="#ffe0b8" stroke-width="3" stroke-linecap="round"/><circle cx="9" cy="10" r="1.200" fill="#fff"/><circle cx="40" cy="39" r="1.200" fill="#fff"/>'],
];

/** A stretch of a reel, `pick` in the middle and two on each side. */
function reel(t: LiveDraw, apps: readonly string[] | undefined, pick: number, wide: number): TemplateResult {
  const id = artId("rl");
  const count = apps?.length ?? POSTERS.length;
  const cells = [-2, -1, 0, 1, 2].map((off, j) => ({ j, i: (((pick + off) % count) + count) % count }));
  const sky = (i: number): readonly [string, string] => (apps === undefined ? [POSTERS[i]![0], POSTERS[i]![1]] : appColors(apps[i]!));
  return html`<svg viewBox="0 0 48 250" width=${f1(wide)} height=${f1((250 * wide) / 48)} style="display:block" aria-hidden="true">${raw(`<defs>${cells.map(({ i, j }) => lg(`${id}${j}`, [0, sky(i)[0]], [1, sky(i)[1]])).join("")}</defs>${cells.map(({ i, j }) => `<g transform="translate(0 ${j * 50 + 1})"><rect x="1" width="46" height="48" rx="6" fill="url(#${id}${j})"/>${apps === undefined ? POSTERS[i]![2] : ""}</g>`).join("")}`)}${apps === undefined ? "" : cells.map(({ i, j }): Piece => (isPlug(apps[i]!) ? symbolAt(t, "tv.fill", 13, j * 50 + 14, 22, "#fff") : svg`<text x="24" y=${j * 50 + 35} text-anchor="middle" font-size="28" font-weight="700" fill="#fff">${[...apps[i]!][0]!.toUpperCase()}</text>`))}</svg>`;
}

export const reelpick: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const own = t.entity;
  const gone = !t.sample && isGone(own);
  const picked = t.option("apps");
  const chosen = Array.isArray(picked) ? picked.filter((one): one is string => typeof one === "string") : [];
  const wanted = chosen.length > 0 ? chosen : listOf(own, "source_list");
  const films = t.sample || t.option("pick") === "films" || (t.option("pick") !== "apps" && can(own, 131072));
  const apps = films ? undefined : wanted;
  const now = apps?.indexOf(textOf(own, "source") ?? "") ?? -1;
  const pick = films ? 3 : Math.max(0, now);
  const list = t.option("list");
  const known = films ? filmsOf(t, ["Watchlist", "Watch list", "Favorites", "Continue Watching"]) : undefined;
  const from = known?.list ?? (typeof list === "string" && list.trim() !== "" ? list.trim() : "From your list");
  const empty = !gone && (apps ?? known?.names)?.length === 0;
  const m = w ? 8 : 13;
  const lever = w ? 34 : 46;
  const top = w ? m : 58;
  const low = w ? 40 : 62;
  const high = H - top - low - m - (w ? 7 : 12);
  const ww = W - m - lever;
  // On a wide tile the pictures stay as high as the window lets them be.
  const c = Math.min((ww - 16) / 3, ((high - 10) * 48) / 50 / .86);
  const gap = Math.max(3, (ww - 10 - 3 * c) / 2);
  const cell = (c * 50) / 48;
  const y = (high - 10 - cell) / 2 - 2 * cell;
  const R = w ? 10 : 14;
  const bx = W - lever / 2 - 1;
  const by = top + R + 2;
  const middle = top + high * .55;
  const px = W - 2 * m - (w ? 14 + 34 + 8 : 25 + 40 + 8);
  const title = gone ? "Offline" : empty ? "The list is empty" : t.sample ? filmAt(3).name : apps !== undefined ? apps[pick]! : known !== undefined ? known.names[0]! : firstFit(px, w ? 13 : 14.5, "A film for tonight", "Tonight's film");
  const under = gone || empty ? "" : t.sample ? (w ? mins(filmAt(3).length) : `${mins(filmAt(3).length)}, from your list`) : apps !== undefined ? "One of your apps" : from;
  return {
    cls: gone ? "gone" : "", vars: "--c:#1f7f7a",
    body: html`${w ? nothing : html`<div class="sg0" style=${`left:${m}px;right:${m}px;top:13px;height:33px`}>${line("nm", "What shall we watch?", W - 2 * m - 20, 14.5)}</div>`}<div class="wn" style=${`left:${m}px;top:${top}px;width:${f1(ww)}px;height:${f1(high)}px`}><div class="wi" style=${`gap:${f1(gap)}px`}>${[0, 1, 2].map(() => html`<div class="rl">${empty || gone ? nothing : html`<div style=${`transform:translate(-50%,${f1(y)}px)`}>${reel(t, apps, pick, c)}</div>`}</div>`)}</div><i class="pl" style="left:1px;top:50%;margin-top:-6px;border-left-color:#e0402f"></i><i class="pl" style="right:1px;top:50%;margin-top:-6px;border-right-color:#e0402f"></i></div>
      <div class="sl" style=${`left:${f1(bx - 6)}px;top:${top + 4}px;height:${f1(high - 8)}px`}></div><div class="rd" style=${`left:${f1(bx - 3)}px;top:${f1(by)}px;height:${f1(middle - by)}px`}></div><div class="bl" style=${`left:${f1(bx - R)}px;top:${f1(by - R)}px;width:${2 * R}px;height:${2 * R}px`}></div>
      <div class="tr" style=${`left:${m}px;right:${m}px;bottom:${m}px;height:${low}px;padding:0 ${w ? 4 : 11}px 0 ${w ? 10 : 14}px`}><div class="col sp">${line("nm", title, px, w ? 13 : 14.5)}${under === "" ? nothing : line("sub", under, px, w ? 11.5 : 12.5)}</div>${gone || empty ? nothing : html`<div class="btn">${t.symbol("play.fill", w ? 14 : 18)}</div>`}</div>`,
  };
};

// ── movie night ──────────────────────────────────────────────────────────

/** What takes part, by the things of the tile, and by those its scene sets. */
export function evening(t: LiveDraw): string[] {
  const start = t.role("start")[0] ?? (t.entity?.entity_id.startsWith("live.") === false ? t.entity : undefined);
  const sets = listOf(start, "entity_id");
  const has = (role: string, kind: string) => t.role(role).length > 0 || sets.some((id) => id.startsWith(kind));
  return [...(has("tvs", "media_player.") ? ["TV"] : []), ...(t.role("speaker").length > 0 ? ["sound"] : []), ...(has("lights", "light.") ? ["lights"] : []), ...(has("shades", "cover.") ? ["shades"] : [])];
}

const isOn = (one: LiveEntity | undefined): boolean => !isGone(one) && (one!.entity_id.startsWith("media_player.") ? !["off", "standby"].includes(one!.state ?? "") : one!.state === "on");
/** What the evening's mark is kept under: the room, else what starts it, else
 * its TV (LiveVelvetNight.swift). */
function placeOf(t: LiveDraw, start: LiveEntity | undefined): string {
  const area = t.option("area");
  const thing = start ?? t.role("tvs")[0];
  return typeof area === "string" && area !== "" ? area : thing?.entity_id.split(".")[1] ?? t.name;
}
/** Whether the TV went off since. */
const tvsOff = (t: LiveDraw, at: number): boolean => !t.role("tvs").some(isOn) && t.role("tvs").some((one) => Date.parse(one.last_changed ?? "") > at);

export const velvetnight: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W } = b;
  const small = W < (w ? 150 : 250);
  const n = w ? 5 : small ? 5 : 9;
  const sw = W / n;
  const d = w ? 17 : 26;
  const id = artId("sh");
  const p = w ? 13 : 20;
  const parts = t.sample ? ["TV", "sound", "lights", "shades"] : evening(t);
  const start = t.role("start")[0] ?? (t.entity?.entity_id.startsWith("live.") === false ? t.entity : undefined);
  const gone = !t.sample && start !== undefined && start.state === "unavailable";
  const said = parts.length === 0 ? "Tap to start" : andWords(parts);
  // The curtain is open for the evening a tap began: the integration keeps when.
  const mark = t.sample || gone ? undefined : t.answers.mark(liveCountKey(`movie ${placeOf(t, start)}`, "never"));
  const open = mark !== undefined && mark.n >= 1 && (mark.at === undefined || (Date.now() - mark.at < 8 * 3_600_000 && !tvsOff(t, mark.at)));
  const words = gone ? "Offline" : open ? "Playing" : !t.sample && parts.length === 0 && start === undefined ? firstFit(W - 24, w ? 11.5 : 12.5, "Pick what takes part", "Not set up") : w || small ? "Tap to start" : said.charAt(0).toUpperCase() + said.slice(1);
  const size = w ? 20 : small ? 22 : 27;
  const cloth = Array.from({ length: n }, (_, i) => i);
  return {
    cls: gone ? "gone" : "", vars: "--c:#c23a34",
    body: html`<div class=${`vc l${open ? " o" : ""}`} style=${`--p:${p}px`}></div><div class=${`vc r${open ? " o" : ""}`} style=${`--p:${p}px`}></div>${drawing(b, raw(`<defs>${lg(id, [0, "#7a1118"], [1, "#c42d31"])}${lg(`${id}g`, [0, "#ffe7a8"], [1, "#b98431"])}</defs>${cloth.map((i) => `<path d="M${f1(i * sw)} 0H${f1((i + 1) * sw)}V${f1(d * .35)}Q${f1((i + .5) * sw)} ${f1(d * 1.75)} ${f1(i * sw)} ${f1(d * .35)}z" fill="url(#${id})"/><path d="M${f1(i * sw)} ${f1(d * .35)}Q${f1((i + .5) * sw)} ${f1(d * 1.75)} ${f1((i + 1) * sw)} ${f1(d * .35)}" fill="none" stroke="url(#${id}g)" stroke-width="${w ? 2 : 3}"/><path d="M${f1((i + .32) * sw)} 0Q${f1((i + .42) * sw)} ${f1(d * .5)} ${f1((i + .5) * sw)} ${f1(d * .95)}M${f1((i + .68) * sw)} 0Q${f1((i + .6) * sw)} ${f1(d * .5)} ${f1((i + .5) * sw)} ${f1(d * .95)}" stroke="#4d0a10" stroke-width="1" fill="none" opacity=".6"/>`).join("")}${cloth.slice(1).map((i) => `<path d="M${f1(i * sw - 2.4)} ${f1(d * .32)}h4.800l1.200 ${w ? 8 : 13}h-7.200z" fill="url(#${id}g)"/><circle cx="${f1(i * sw)}" cy="${f1(d * .32)}" r="${w ? 2.4 : 3.4}" fill="#ffe7a8"/>`).join("")}`))}
      <div class="ti" style=${`padding-top:${w ? 14 : 20}px`}>${line("t", t.name, W - (w ? 24 : 32), size, `font-size:${Math.min(size, Math.max(12, ((W - 24) / Math.max(1, wordsWidth(t.name, 1)))))}px`)}${line("sub", words, W - (w ? 20 : 24), w ? 11.5 : 12.5)}</div>`,
  };
};

// ── a ticket ─────────────────────────────────────────────────────────────

/** Bold serif capitals and letters are a little wider than the tiles' own. */
const SERIF = 1.06;

export const filmticket: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const gone = !t.sample && isGone(t.entity);
  const stub = w ? 48 : 92;
  const x = W - stub;
  const n = w ? 6 : 9;
  const r = w ? 11 : 15;
  const m = w ? 11 : 18;
  const [ink, red, paper] = ["#3a1512", "#b52b22", "#fbf0d4"];
  const id = artId("tk");
  const film = filmAt(1);
  const list = t.option("list");
  const room = x - 2 * m - (w ? 5 : 10);
  const big = w ? 19 : 29;
  const known = filmsOf(t, ["Continue Watching", "Up Next", "On Deck", "Watchlist", "Watch list"]);
  const title = t.sample ? film.name : gone ? "Offline" : known === undefined ? "Your next film" : known.names[0] ?? "The list is empty";
  const words = wholeWords(title, room / SERIF / .6, big);
  const size = Math.min(big, (room / Math.max(1, wordsWidth(words, 100) * SERIF)) * 100);
  const under = gone ? "" : t.sample ? (w ? mins(film.length) : `${mins(film.length)}, ends ${endWords(t, film.length)}`) : known?.list ?? (typeof list === "string" && list.trim() !== "" ? list.trim() : "From your list");
  const underSize = w ? 11.5 : 13;
  const below = wholeWords(under, room, underSize * .85);
  const main = `M${r} 0H${f1(x - n)}A${n} ${n} 0 0 0 ${f1(x)} ${n}V${f1(H - n)}A${n} ${n} 0 0 0 ${f1(x - n)} ${f1(H)}H${r}A${r} ${r} 0 0 1 0 ${f1(H - r)}V${r}A${r} ${r} 0 0 1 ${r} 0z`;
  const end = `M${f1(x + n)} 0H${f1(W - r)}A${r} ${r} 0 0 1 ${f1(W)} ${r}V${f1(H - r)}A${r} ${r} 0 0 1 ${f1(W - r)} ${f1(H)}H${f1(x + n)}A${n} ${n} 0 0 0 ${f1(x)} ${f1(H - n)}V${n}A${n} ${n} 0 0 0 ${f1(x + n)} 0z`;
  let bars = "";
  let bx = x + (w ? 11 : 18);
  for (let i = 0; bx < W - (w ? 9 : 16); i++) {
    const wide = (w ? 1 : 1.3) + rnd(i * 7 + 3) * (w ? 1.8 : 3);
    bars += `<rect x="${f1(bx)}" y="${f1(H - (w ? 27 : 44))}" width="${f1(wide)}" height="${w ? 18 : 28}" fill="${ink}"/>`;
    bx += wide + (w ? 1 : 1.4) + rnd(i * 3 + 1) * (w ? 1.6 : 2.4);
  }
  return {
    cls: `clear${gone ? " gone" : ""}`, vars: "--c:#c23a34",
    body: drawing(b, raw(`<defs><linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${paper}"/><stop offset=".6" stop-color="#f0dcb0"/><stop offset="1" stop-color="#e2c78f"/></linearGradient></defs><path d="${main}" fill="url(#${id}p)"/><rect x="${w ? 5 : 8}" y="${w ? 5 : 8}" width="${f1(x - (w ? 12 : 19))}" height="${f1(H - (w ? 10 : 16))}" rx="${w ? 7 : 9}" fill="none" stroke="${red}" stroke-width="${w ? 1 : 1.4}" opacity=".75"/><text x="${m}" y="${w ? 24 : 34}" font-size="${w ? 11 : 12.5}" font-weight="700" letter-spacing=".4" fill="${red}">Up next</text>`),
      svg`<text class="se" x=${m - 1} y=${f1(H * (w ? .62 : .6))} font-size=${f1(size)} font-weight="700" fill=${ink}>${words}</text><text x=${m} y=${f1(H - (w ? 14 : 23))} font-size=${f1(Math.min(underSize, (room / Math.max(1, wordsWidth(below, 100))) * 100))} font-weight="600" fill=${ink} opacity=".8">${below}</text>`,
      raw(`<path d="M${f1(x)} ${n + 3}V${f1(H - n - 2)}" stroke="#9a7a45" stroke-width="1.8" stroke-dasharray=".1 5" stroke-linecap="round"/><path d="${end}" fill="url(#${id}p)"/><path d="${end}" fill="${red}" opacity=".9"/>${w ? "" : `<text x="${f1(x + stub / 2)}" y="33" text-anchor="middle" font-size="15" font-weight="700" fill="${paper}">Tear</text><text x="${f1(x + stub / 2)}" y="50" text-anchor="middle" font-size="12.5" font-weight="600" fill="${paper}">to play</text>`}<rect x="${f1(x + (w ? 8 : 14))}" y="${f1(H - (w ? 30 : 48))}" width="${stub - (w ? 14 : 26)}" height="${w ? 24 : 36}" rx="3" fill="${paper}"/>${bars}`),
      w ? symbolAt(t, "play.fill", x + stub / 2 - 8, 12, 17, paper) : ""),
  };
};

// ── screen time ──────────────────────────────────────────────────────────

/** A heart of 7 by 7: 1 red, 2 light, 3 dark. */
const HEART = ["0110110", "1221111", "1211111", "1111113", "0111130", "0011300", "0001000"] as const;
const heart = (x: number, p: number, full: number): string => HEART.map((row, j) => [...row].map((c, i) => (c === "0" ? "" : `<rect x="${f1(x + i * p)}" y="${f1(j * p)}" width="${f1(p + .2)}" height="${f1(p + .2)}" fill="${i < full * 7 - .01 ? (c === "2" ? "#ffd0cb" : c === "3" ? "#a8182a" : "#f03a47") : "#3b3f58"}"/>`)).join("")).join("");

/** The minutes of one heart: never more than eight of them. */
export const perHeart = (whole: number): number => (whole <= 120 ? 15 : Math.max(30, Math.ceil(whole / 8 / 15) * 15));

export const screenhearts: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const counter = t.role("used")[0];
  const limit = t.role("limit")[0];
  const used = isGone(counter) ? undefined : minutesOf(counter);
  const every = t.option("of");
  const child = t.option("name");
  const who = typeof child === "string" && child.trim() !== "" ? child.trim() : undefined;
  // Fifteen more minutes for today are kept by the integration.
  const given = t.sample || limit !== undefined || t.entity === undefined ? undefined : t.answers.mark(liveCountKey(`screen ${who ?? t.entity.entity_id.split(".")[1] ?? ""}`, "day"));
  const day = given?.at !== undefined ? given.n : typeof every === "number" ? every : 120;
  const whole = t.sample ? 120 : Math.max(0, limit !== undefined && !isGone(limit) ? numberOf(limit) ?? day : day);
  // How long the thing itself was on is in its history, which a still does not
  // ask for: it shows a whole day, and how long that is.
  const left = t.sample ? 75 : used === undefined ? undefined : clamp(whole - used, 0, whole);
  const each = perHeart(whole);
  const count = Math.max(1, Math.ceil(whole / each));
  const name = t.sample ? "Mia" : t.own ?? who ?? t.name;
  const tight = b.w - (w ? 22 : 30 + 57 + 12);
  const gap = w ? 3.2 : 7;
  const p = Math.min(w ? 2.55 : 3.6, (tight + gap) / count / 7 - gap / 7);
  const wide = count * (7 * p + gap) - gap;
  const up = left !== undefined && left < 1;
  const low = left !== undefined && !up && left <= 15;
  const off = !t.sample && !isOn(t.entity) && t.entity !== undefined;
  const words = counter !== undefined && used === undefined && !t.sample ? "Not known now" : left === undefined ? `${mins(whole)} a day` : up ? (off && !w ? `Time is up, ${t.nameOf(t.entity!)} is off` : "Time is up") : `${mins(left)} left${w ? "" : " today"}`;
  const tint = low ? "color:#ffb0b6" : "";
  const hearts = html`<svg width=${f1(wide)} height=${f1(7 * p)} shape-rendering="crispEdges" style="display:block;flex:none" aria-hidden="true">${raw(Array.from({ length: count }, (_, i) => heart(i * (7 * p + gap), p, clamp(((left ?? whole) - i * each) / each, 0, 1))).join(""))}</svg>`;
  const more = html`<div class="pl">+15</div>`;
  if (w) {
    const px = b.w - 22 - 50 - 7;
    return { vars: "--c:#f03a47", body: html`<div class="pad" style="padding:9px 11px"><div class="row"><div class="col sp">${line("nm", name, px, 13)}${line("sub", words, px, 11.5, tint)}</div>${more}</div><div class="end">${hearts}</div></div>` };
  }
  const full = Math.min(wordsWidth(name, 14.5), tight * .45);
  return { vars: "--c:#f03a47", body: html`<div class="pad" style="padding:13px 14px 14px 16px"><div class="row" style="height:100%"><div class="col sp" style="height:100%;justify-content:space-between"><div style="display:flex;gap:7px;align-items:baseline">${line("nm", name, tight * .45, 14.5, "flex:none")}${line("sub", words, tight - full - 7, 12.5, tint)}</div>${hearts}</div>${more}</div></div>` };
};

export const SHOW_STYLES = `
.k-reelpick{background:linear-gradient(90deg,#0c3f40,#1f7f7a 10%,#17686a 45%,#125456 80%,#093033)!important;box-shadow:inset 0 1.5px 0 #ffffff50,inset 0 0 0 1px #ffffff20!important}.k-reelpick .sg0{position:absolute;border-radius:11px;background:linear-gradient(#fff6da,#ffd98a);display:grid;place-items:center;box-shadow:0 0 0 2.5px #d9b36a,0 0 18px #ffcf6a55}.k-reelpick .sg0 .nm{color:#5a2408}
.k-reelpick .wn{position:absolute;border-radius:14px;background:linear-gradient(#e9e4d6,#8e8878);padding:5px;box-shadow:0 2px 0 #ffffff40,0 -1px 0 #0006}.k-reelpick .wi{position:absolute;inset:5px;border-radius:10px;background:#15110c;overflow:hidden;display:flex}.k-reelpick .rl{flex:1;overflow:hidden;background:linear-gradient(90deg,#d5cfbf,#fbf7ec 30%,#fbf7ec 70%,#d5cfbf);position:relative}.k-reelpick .rl>div{position:absolute;left:50%;top:0}.k-reelpick .wi:after{content:"";position:absolute;inset:0;background:linear-gradient(#000c,transparent 30%,transparent 70%,#000c)}.k-reelpick .pl{position:absolute;z-index:2;width:0;height:0;border:6px solid transparent}
.k-reelpick .sl{position:absolute;width:12px;border-radius:6px;background:#06201f;box-shadow:inset 0 2px 4px #000c,0 1px 0 #ffffff30}.k-reelpick .rd{position:absolute;width:6px;background:linear-gradient(90deg,#8d9292,#f3f6f6 40%,#7b8080);border-radius:3px}.k-reelpick .bl{position:absolute;border-radius:50%;background:radial-gradient(circle at 34% 28%,#ffb7a8,#e0402f 38%,#8d160e 95%);box-shadow:0 4px 7px #0009}
.k-reelpick .tr{position:absolute;border-radius:14px;background:#06201fb0;box-shadow:inset 0 2px 5px #000a,0 1px 0 #ffffff26;display:flex;align-items:center;gap:8px}.k-reelpick .btn{background:#fff;color:#0c3f40}
.k-velvetnight{background:#0b0709!important}.k-velvetnight .vc{position:absolute;top:0;bottom:0;width:51%;background:linear-gradient(#0006,transparent 24%,transparent 62%,#000a),repeating-linear-gradient(90deg,#4d0a10 0,#b8232b calc(var(--p)*.34),#d93a3c calc(var(--p)*.46),#8b151d calc(var(--p)*.72),#4d0a10 var(--p));box-shadow:0 0 18px #000c}.k-velvetnight .vc.o{width:16%}.k-velvetnight .vc.l{left:0;border-radius:0 0 14px 0}.k-velvetnight .vc.r{right:0;border-radius:0 0 0 14px;transform:scaleX(-1)}
.k-velvetnight .ti{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(58% 60% at 50% 56%,#1e0406d9,#1e040680 55%,transparent)}.k-velvetnight .t{font-weight:600;letter-spacing:-.025em;line-height:1.2;white-space:nowrap;color:#ffe9c2;text-shadow:0 2px 6px #000a}.k-velvetnight .ti .sub{color:#ffe0b8d0;margin-top:3px}
.k-filmticket .art{overflow:visible;filter:drop-shadow(0 6px 9px #0008)}.k-filmticket .se{font-family:"New York",Georgia,"Noto Serif",serif}
.k-screenhearts{background:linear-gradient(#262a45,#181b30)!important;box-shadow:inset 0 0 0 1px #ffffff1c,inset 0 1px 0 #ffffff30!important}.k-screenhearts .pl{display:flex;align-items:center;border-radius:14px;background:#fff;color:#181b30;height:40px;padding:0 14px;font-weight:700;font-size:14px;flex:none}.wx .k-screenhearts .pl{height:34px;padding:0 11px;border-radius:11px;font-size:13px}`;
