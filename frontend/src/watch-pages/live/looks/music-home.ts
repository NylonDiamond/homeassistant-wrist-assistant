// Looks of the sound in the house: a noise meter, a rabbit that hears it, the
// dinner bell, the speakers as patch cables, and sounds to sleep to.

import { html, nothing } from "lit";
import { liveCountKey } from "../../live-answers.js";
import type { LiveEntity } from "../../live-tiles.js";
import { wholeWords } from "../fit.js";
import { type LiveStill, artId, clamp, isGone, numberOf } from "../kit.js";
import { shortened, wholeName } from "../shades.js";
import { soundOf, speakersOf } from "../sound.js";
import { art, clockWords, listOf, textOf } from "../words.js";
import { RAD, nameIn, sizeFor, goneWord, coverOf, drawnCover, f1, fits, ground, partPicture, picksOf, picture, playingPick, sampleTrack, trackOf, words, wordsWidth } from "./music-kit.js";

/** What a sound sensor's own name says it is, not where. */
const LEVEL = /\s+(sound( pressure)?|noise|loudness)( level| sensor| meter)?s?$/i;
const NOISE = /\s+(crying|cry|sound|noise)( detected| detection| sensor)?$/i;

// ── a noise meter ────────────────────────────────────────────────────────

export const vumeter: LiveStill = (t) => {
  const { watch: w, w: W, h: T } = t.box;
  const loud = t.sample ? 70 : Number(t.option("loud") ?? 70);
  const heard = t.sample ? 58 : isGone(t.entity) ? undefined : numberOf(t.entity);
  const hot = heard !== undefined && heard >= loud;
  const m = w ? 6 : 9;
  const B = W - 2 * m;
  const H = T - (w ? 31 : 42);
  const cx = B / 2;
  // The 30 and the 90 keep clear of the rim.
  const r = Math.min(H * 0.92, B * (w ? 0.375 : 0.54), (B / 2 - (w ? 11 : 14)) / Math.sin(46 * RAD) - (w ? 13 : 19));
  // Where the arc is smaller than the glass it stands higher, on a pivot.
  const cy = Math.min(H * 1.22, r + (w ? 26 : 38) + (H - r) * 0.12);
  const turn = (d: number) => -46 + ((clamp(d, 30, 90) - 30) / 60) * 92;
  const at = (a: number, q: number): [number, number] => [cx + Math.sin(a * RAD) * q, cy - Math.cos(a * RAD) * q];
  const P = (a: number, q: number) => at(a, q).map(f1).join(" ");
  const from = turn(loud);
  let marks = "";
  for (let d = 30; d <= 90; d += 5) {
    const a = turn(d);
    const long = d % 20 === 10;
    const red = d >= loud;
    marks += `<path d="M${P(a, r)}L${P(a, r + (long ? (w ? 6 : 8) : w ? 4 : 5))}" stroke="${red ? "#c4281a" : "#33210e"}" stroke-width="${long ? 2 : 1.3}"/>`;
    if (long) marks += `<text x="${f1(at(a, r + (w ? 13 : 19))[0])}" y="${f1(at(a, r + (w ? 13 : 15))[1] + 4)}" text-anchor="middle" font-size="${w ? 11 : 12}" font-weight="600" fill="${red ? "#b32114" : "#33210e"}">${d}</text>`;
  }
  const band = from < 45.9 ? `<path d="M${P(from, r - 2)}A${f1(r)} ${f1(r)} 0 0 1 ${P(46, r - 2)}" fill="none" stroke="#d6311f" stroke-width="6"/>` : "";
  const unit = t.sample ? "dB" : (textOf(t.entity, "unit_of_measurement") ?? "dB");
  const value = heard === undefined ? goneWord(t.entity) : String(Math.round(heard));
  const full = w ? 13 : 14.5;
  const side = w ? 10 : 14;
  const room = (said: string) => W - 2 * side - wordsWidth(said, full) - 8;
  const whole = nameIn(t, "Hall", 0, LEVEL);
  // A name that is one long word takes the place of the unit: the scale says it.
  const bare = heard !== undefined && wordsWidth(whole.split(/\s+/)[0]!, 9) > room(`${value} ${unit}`);
  const left = room(heard === undefined || bare ? value : `${value} ${unit}`);
  return {
    vars: `--c:${t.face.color}`,
    cls: heard === undefined ? "gone" : hot ? "hot" : "",
    body: html`<div class="fc" style=${`left:${m}px;top:${m}px;width:${f1(B)}px;height:${f1(H)}px`}>${partPicture(B, H, `<path d="M${P(-46, r)}A${f1(r)} ${f1(r)} 0 0 1 ${P(Math.max(-46, from), r)}" fill="none" stroke="#33210e" stroke-width="2"/>${band}${marks}<g transform="rotate(${f1(turn(heard ?? 30))} ${f1(cx)} ${f1(cy)})"><path d="M${f1(cx + 2.5)} ${f1(cy)}V${f1(cy - r - 2)}" stroke="#5a340040" stroke-width="3"/><path d="M${f1(cx)} ${f1(cy)}V${f1(cy - r - 5)}" stroke="#1d130a" stroke-width="2"/></g>${cy < H + 4 ? `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${w ? 4 : 6}" fill="#1d130a"/>` : ""}`)}<i></i></div>
      <div class="pad" style=${`padding:0 ${side}px ${w ? 8 : 12}px`}><div class="end row" style="justify-content:space-between;gap:8px">${words(t, "nm sp", nameIn(t, "Hall", left, LEVEL), left)}<div class="nm vl">${value}${heard === undefined || bare ? nothing : html`<span> ${unit}</span>`}</div></div></div>`,
  };
};

// ── a rabbit ─────────────────────────────────────────────────────────────

/** What it hears: a level from 0 asleep to 3 very loud, and how far the wall
 * has gone from blue to red. */
export function noiseOf(entity: LiveEntity | undefined, loud: number): { gone: boolean; step: 0 | 1 | 2 | 3; warm: number; word: string } {
  const SAID = ["Quiet", "A little noise", "Noisy", "Very loud"] as const;
  const at = (step: 0 | 1 | 2 | 3, warm: number) => ({ gone: false, step, warm, word: SAID[step] });
  if (isGone(entity)) return { gone: true, step: 0, warm: 0, word: goneWord(entity) };
  const db = numberOf(entity);
  // One that only says on or off has two pictures.
  if (db === undefined) return entity?.state === "on" ? at(2, 0.55) : at(0, 0);
  return at(db < loud - 14 ? 0 : db < loud ? 1 : db < loud + 14 ? 2 : 3, clamp((db + 20 - loud) / 36, 0, 1));
}

export const rabbit: LiveStill = (t) => {
  const { watch: w, w: B, h: H } = t.box;
  const s = t.sample ? { gone: false, step: 0 as const, warm: 0, word: "Quiet" } : noiseOf(t.entity, Number(t.option("loud") ?? 52));
  const k = Math.min(B / 118, (H - (w ? 20 : 40)) / 118);
  const cx = B / 2;
  const hy = H - 35 * k;
  const f = s.warm;
  const awake = s.step > 0;
  const turn = (up: boolean) => (up ? (s.step === 3 ? 9 : 17) : 152);
  const y = (n: number) => f1(hy + n * k);
  const ear = (side: -1 | 1, a: number) => {
    const x = (n: number) => f1(cx + side * 18 * k + n * k);
    const down = a > 90;
    return `<g transform="translate(${down ? f1(side * 3 * k) : 0} ${down ? f1(6 * k) : 0}) rotate(${side * a} ${x(0)} ${y(-24)})"><path d="M${x(-7)} ${y(-20)}C${x(-15)} ${y(-48)} ${x(-10)} ${y(-78)} ${x(0)} ${y(-78)}S${x(15)} ${y(-48)} ${x(7)} ${y(-20)}z" fill="#f1ebe6"/><path d="M${x(-3)} ${y(-30)}C${x(-8)} ${y(-48)} ${x(-6)} ${y(-70)} ${x(0)} ${y(-70)}S${x(8)} ${y(-48)} ${x(3)} ${y(-30)}z" fill="#eeb4ab"/><circle cx="${x(0)}" cy="${y(-24)}" r="${f1(8.5 * k)}" fill="#f1ebe6"/></g>`;
  };
  const E = (dx: number, dy: number, rx: number, ry: number, fill: string, more = "") => `<ellipse cx="${f1(cx + dx * k)}" cy="${y(dy)}" rx="${f1(rx * k)}" ry="${f1(ry * k)}" fill="${fill}"${more}/>`;
  const eye = (dx: number) => (awake ? `${E(dx, -3, 3.4 + f * 1.3, 4 + f * 2, "#2a2030")}${E(dx + 1.2, -5, 1.3, 1.3, "#fff")}` : `<path d="M${f1(cx + (dx - 5) * k)} ${y(-3)}q${f1(5 * k)} ${f1(4.5 * k)} ${f1(10 * k)} 0" stroke="#2a2030" stroke-width="${f1(1.9 * k)}" fill="none" stroke-linecap="round"/>`);
  const px = B - (w ? 18 : 24);
  const name = nameIn(t, "Nursery", px, t.entity?.entity_id.startsWith("binary_sensor.") ? NOISE : LEVEL);
  return {
    cls: s.gone ? "gone" : "",
    body: html`<div class="wm" style=${`opacity:${(f * 0.95).toFixed(2)}`}></div>${picture(t.box, `${ear(-1, turn(s.step > 0))}${ear(1, turn(s.step > 1))}${E(0, 4, 37, 32, "#f1ebe6")}${E(-9, 13, 12, 10, "#fffdfb")}${E(9, 13, 12, 10, "#fffdfb")}${E(-26, 8, 6, 4, "#f0b0a4", ' opacity=".6"')}${E(26, 8, 6, 4, "#f0b0a4", ' opacity=".6"')}${eye(-15)}${eye(15)}<path d="M${f1(cx - 4 * k)} ${y(4)}h${f1(8 * k)}l${f1(-4 * k)} ${f1(4.5 * k)}z" fill="#d9776d"/>`)}
      <div class="pad" style=${`padding:${w ? 6 : 11}px ${w ? 9 : 12}px`}>${w ? words(t, "nm ink", s.word, px) : html`${words(t, "nm ink", name, px)}${words(t, "sub ink wt", s.word, px)}`}</div>`,
  };
};

// ── the dinner bell ──────────────────────────────────────────────────────

/** When a script or a button last ran today: "6:32 PM". */
export function rungAt(entity: LiveEntity | undefined, now = new Date()): string | undefined {
  const at = new Date(textOf(entity, "last_triggered") ?? (/^\d{4}-/.test(entity?.state ?? "") ? entity!.state! : ""));
  return Number.isFinite(at.getTime()) && at.toDateString() === now.toDateString() ? clockWords(at) : undefined;
}

export const dinnerbell: LiveStill = (t) => {
  const { watch: w, w: B, h: H } = t.box;
  const id = artId("bell");
  const cx = B / 2;
  const r = Math.min(B * 0.35, H * (w ? 0.36 : 0.29));
  const by = H - (w ? 30 : 63);
  const top = by - r * 0.98;
  const picked = t.option("name");
  const name = t.entity !== undefined ? wholeName(t) : (t.own ?? (typeof picked === "string" && picked.trim() !== "" ? picked.trim() : "Dinner bell"));
  const runs = t.entity !== undefined;
  const gone = runs && t.entity!.state === "unavailable";
  const none = t.sample || runs ? "" : t.role("voice").length === 0 ? "Pick a voice" : t.role("speakers").length === 0 ? "Pick speakers" : "";
  // One that is no script counts its rings by the day.
  const mark = t.sample || runs || none !== "" ? undefined : t.answers.mark(liveCountKey(`bell-${name}`, "day"));
  const last = t.sample ? "6:32 PM" : runs ? rungAt(t.entity) : mark?.at === undefined || mark.n <= 0 ? undefined : clockWords(new Date(mark.at));
  const line = gone ? "Offline" : none !== "" ? none : last === undefined ? "Tap to ring" : `Rung ${last}`;
  const px = B - (w ? 12 : 16);
  const fill = `url(#${id})`;
  return {
    vars: `--c:${t.face.color}`,
    cls: gone ? "gone" : "",
    body: html`${picture(t.box, `<defs><linearGradient id="${id}"><stop stop-color="#8f5f1d"/><stop offset=".22" stop-color="#f3cd7c"/><stop offset=".36" stop-color="#fff2c9"/><stop offset=".52" stop-color="#dca344"/><stop offset=".84" stop-color="#8b5b1b"/><stop offset="1" stop-color="#c8924a"/></linearGradient><linearGradient id="${id}b" x2="0" y2="1"><stop stop-color="#4b4d55"/><stop offset="1" stop-color="#131417"/></linearGradient></defs><ellipse cx="${f1(cx)}" cy="${f1(by + 6)}" rx="${f1(r * 1.25)}" ry="5" fill="#0007"/>
<rect x="${f1(cx - r * 0.07)}" y="${f1(top - r * 0.2)}" width="${f1(r * 0.14)}" height="${f1(r * 0.3)}" fill="#c08a35"/><rect x="${f1(cx - r * 0.19)}" y="${f1(top - r * 0.34)}" width="${f1(r * 0.38)}" height="${f1(r * 0.2)}" rx="${f1(r * 0.09)}" fill="${fill}"/><path d="M${f1(cx - r)} ${f1(by)}C${f1(cx - r)} ${f1(by - r * 0.62)} ${f1(cx - r * 0.62)} ${f1(top)} ${f1(cx)} ${f1(top)}S${f1(cx + r)} ${f1(by - r * 0.62)} ${f1(cx + r)} ${f1(by)}z" fill="${fill}"/><path d="M${f1(cx - r)} ${f1(by - 3)}h${f1(2 * r)}v3h${f1(-2 * r)}z" fill="#7a4e14" opacity=".55"/><rect x="${f1(cx - r * 1.14)}" y="${f1(by)}" width="${f1(r * 2.28)}" height="${w ? 5 : 8}" rx="${w ? 2.5 : 4}" fill="url(#${id}b)"/>`)}
      <div class="pad" style=${`padding:0 ${w ? 6 : 8}px ${w ? 5 : 11}px;text-align:center`}><div class="end">${words(t, "nm ink", w && (gone || none !== "") ? line : name, px)}${w ? nothing : words(t, "sub ink wt", line, px)}</div></div>`,
  };
};

// ── patch cables ─────────────────────────────────────────────────────────

interface Jack { name: string; on: boolean; gone: boolean; volume: number | undefined; more?: boolean }
const JACKS: readonly Jack[] = [["Living", 46, true], ["Kitchen", 30, true], ["Bedroom", 20, false], ["Patio", 62, true]].map(([name, volume, on]) => ({ name: String(name), volume: Number(volume), on: on === true, gone: false }));

/** Who leads: the player whose song and cover the tile shows, and whether it plays. */
function leaderOf(all: readonly LiveEntity[]): { lead: LiveEntity | undefined; plays: boolean } {
  const best = (list: LiveEntity[]) => list.find((one) => listOf(one, "group_members").length > 1) ?? list[0];
  const playing = best(all.filter((one) => soundOf(one).playing));
  return playing !== undefined ? { lead: playing, plays: true } : { lead: best(all.filter((one) => one.state === "paused")), plays: false };
}

/** The names of the rooms in their places, all in one size: without "Room",
 * then with fewer words. */
function placed(names: readonly string[], px: number, watch: boolean): { names: string[]; size: number } {
  const most = watch ? 12 : 14.5;
  const said = names.map((name) => shortened(name.replace(/\s+(room|speakers?)$/i, "").trim() || name, px, most));
  return { names: said, size: Math.min(...said.map((one) => sizeFor(one, px, most))) };
}

export const patchcables: LiveStill = (t) => {
  const { watch: w, w: B, h: H } = t.box;
  const speakers = t.sample ? [] : t.role("speakers");
  const { lead, plays: leads } = leaderOf(speakers);
  const plays = t.sample || leads;
  const song = t.sample ? sampleTrack(3, 46, 88) : trackOf(lead);
  // A room that waits with the others keeps its cable in.
  const with_ = new Set(plays || lead === undefined ? [] : [lead.entity_id, ...listOf(lead, "group_members")]);
  let list: Jack[] = t.sample ? [...JACKS] : speakersOf(speakers, t.roomOf, t.nameOf).map((one, i) => ({ name: one.name, on: one.on || with_.has(speakers[i]!.entity_id), gone: one.gone, volume: one.muted ? 0 : one.volume }));
  const inn = list.filter((one) => one.on);
  const known = inn.flatMap((one) => one.volume ?? []);
  const mean = known.length === 0 ? undefined : Math.round(known.reduce((sum, v) => sum + v, 0) / known.length);
  const most = w ? 4 : 5;
  if (list.length > most) {
    const byName = [...list].sort((a, b) => Number(b.on) - Number(a.on) || a.name.localeCompare(b.name));
    list = [...byName.slice(0, most - 1), { name: "more", on: false, gone: false, volume: undefined, more: true }];
    list[most - 1]!.name = `+${byName.length - most + 1}`;
  }
  const n = list.length;
  const id = artId("cord");
  const m = w ? 4 : 8;
  const cw = (B - 2 * m) / Math.max(1, n);
  const z = w ? 32 : 44;
  const ox = w ? 9 : 14;
  const oy = w ? 8 : 13;
  const jy = H - (w ? 35 : 46);
  const jr = w ? 8.5 : 12;
  const start = (j: number) => ox + z * (n < 2 ? 0.5 : 0.22 + (0.56 * j) / (n - 1));
  const place = (j: number) => m + cw * (j + 0.5);
  const cables = list.map((one, j) => {
    if (!one.on) return "";
    const [x, y, x2, y2] = [start(j), oy + z + 1, place(j), jy - (w ? 17 : 25)];
    const d = `M${f1(x)} ${f1(y)}C${f1(x)} ${f1(y + (w ? 22 : 30) + j * (w ? 1 : 2))} ${f1(x2)} ${f1(y2 - (w ? 30 : 46))} ${f1(x2)} ${f1(y2)}`;
    return `<path d="${d}" stroke="#0006" stroke-width="${w ? 5 : 7}" transform="translate(1.500 3)"/><path d="${d}" stroke="#b97a17" stroke-width="${w ? 4 : 6}"/><path d="${d}" stroke="#ffcf62" stroke-width="${w ? 1.8 : 2.8}"/>`;
  }).reverse().join("");
  const q = w ? 0.7 : 1;
  const jacks = list.map((one, j) => {
    if (one.more) return "";
    const x = place(j);
    const plug = one.on ? `<rect x="${f1(x - 6 * q)}" y="${f1(jy - 26 * q)}" width="${f1(12 * q)}" height="${f1(27 * q)}" rx="${f1(3 * q)}" fill="#17181b"/><rect x="${f1(x - 6 * q)}" y="${f1(jy - 26 * q)}" width="${f1(3.5 * q)}" height="${f1(27 * q)}" rx="1.500" fill="#ffffff30"/><rect x="${f1(x - 6 * q)}" y="${f1(jy - 10 * q)}" width="${f1(12 * q)}" height="${f1(3 * q)}" fill="#f2b33d"/><path d="M${f1(x - 3 * q)} ${f1(jy - 28 * q)}h${f1(6 * q)}v${f1(3 * q)}h${f1(-6 * q)}z" fill="#17181b"/>` : "";
    return `<g${one.gone ? ' opacity=".5"' : ""}><circle cx="${f1(x)}" cy="${f1(jy)}" r="${jr + 2}" fill="#0005"/><circle cx="${f1(x)}" cy="${f1(jy)}" r="${jr}" fill="url(#${id})"/><circle cx="${f1(x)}" cy="${f1(jy)}" r="${f1(jr * 0.55)}" fill="#08090a"/>${plug}</g>`;
  }).join("");
  const names = placed(list.map((one) => (one.more ? "more" : one.name)), cw - 2, w);
  const loud = !w && inn.length > 0 && mean !== undefined;
  const px = B - (ox + z + (w ? 10 : 14)) - (w ? 9 : loud ? 84 : 14);
  const title = inn.length === 0 || (song.title === "" && lead === undefined) ? (n === 0 ? "No speakers" : t.own ?? "Speakers") : song.title || "Playing";
  const under = n === 0 ? fits(px, w ? 11.5 : 12.5, "Pick some in this tile's settings", "Pick your speakers") : list.every((one) => one.gone) ? "Offline" : inn.length === 0 ? "Tap a room to play" : `${plays ? "Plays" : "Paused"} in ${inn.length} room${inn.length === 1 ? "" : "s"}`;
  return {
    vars: `--c:${t.face.color}`,
    cls: plays ? "on" : "",
    body: html`${art(`<svg class="art cb" viewBox="0 0 ${f1(B)} ${f1(H)}" aria-hidden="true"><defs><linearGradient id="${id}" x2=".6" y2="1"><stop stop-color="#e8eaef"/><stop offset=".5" stop-color="#8d919b"/><stop offset="1" stop-color="#5a5d66"/></linearGradient></defs><rect x="${ox - 3}" y="${oy - 3}" width="${z + 6}" height="${z + 8}" rx="${w ? 12 : 14}" fill="#0c0d10" stroke="#ffffff30"/><g fill="none" stroke-linecap="round"${plays ? "" : ' class="q"'}>${cables}</g>${jacks}</svg>`)}
      <div class="cov" style=${`left:${ox}px;top:${oy}px;width:${z}px;height:${z}px`}>${song.cover !== undefined ? drawnCover(song.cover) : coverOf(t, song.picture, z)}</div>
      <div class="col" style=${`position:absolute;left:${ox + z + (w ? 10 : 14)}px;width:${f1(px)}px;top:${oy + (w ? 1 : 4)}px`}>${words(t, "nm", title, px)}${words(t, "sub", under, px)}</div>
      ${loud ? html`<div class="nm" style=${`position:absolute;right:16px;top:${oy + 4}px;display:flex;align-items:center;gap:6px`}><span style="opacity:.65">${t.symbol("speaker.wave.2.fill", 14)}</span>${mean}%</div>` : nothing}
      ${list.map((one, j) => html`${one.gone ? html`<div class="sy" style=${`left:${f1(place(j) - (w ? 6 : 7.5))}px;top:${f1(jy - (w ? 6 : 8))}px`}>${t.symbol("exclamationmark.triangle.fill", w ? 12 : 15)}</div>` : nothing}<div class=${`hc${one.on ? " o" : one.gone ? " x" : ""}`} style=${`left:${f1(m + cw * j)}px;width:${f1(cw)}px;bottom:${one.more ? (w ? 27 : 36) : w ? 6 : 12}px`}><div class="nm" style=${`font-size:${names.size}px${one.more ? ";color:#fff" : ""}`}>${one.more ? one.name : names.names[j]}</div></div>${one.more ? html`<div class="hc" style=${`left:${f1(m + cw * j)}px;width:${f1(cw)}px;bottom:${w ? 6 : 12}px`}><div class="nm" style=${`font-size:${names.size}px`}>more</div></div>` : nothing}`)}`,
  };
};

// ── sounds to sleep to ───────────────────────────────────────────────────

const DROPS = [[8, 12], [30, 4], [52, 18], [70, 8], [18, 34], [41, 30], [62, 40], [78, 29], [5, 56], [27, 52], [50, 60], [69, 66], [14, 78], [36, 74], [58, 84], [76, 90], [22, 94], [45, 97]].map(([x, y], i) => [x!, y!, 8 + ((i * 5) % 7)] as const);
const pine = (x: number, y: number, h: number, fill: string): string => {
  const u = h / 100;
  return `<path d="M${f1(x - 2.2 * u)} ${y}V${f1(y - 16 * u)}h${f1(4.4 * u)}V${y}z" fill="${fill}"/>` + [[14, 24, 30], [34, 20, 28], [54, 15, 26], [74, 9.5, 26]].map(([o, a, e]) => `<path d="M${f1(x - a! * u)} ${f1(y - o! * u)}Q${f1(x - a! * 0.35 * u)} ${f1(y - (o! + e! * 0.35) * u)} ${x} ${f1(y - (o! + e!) * u)}Q${f1(x + a! * 0.35 * u)} ${f1(y - (o! + e! * 0.35) * u)} ${f1(x + a! * u)} ${f1(y - o! * u)}Q${x} ${f1(y - (o! - 5) * u)} ${f1(x - a! * u)} ${f1(y - o! * u)}z" fill="${fill}"/>`).join("");
};

interface Scene { name: string; words: RegExp; sky: readonly [string, string]; draw: (id: string) => string }
const SCENES: readonly Scene[] = [
  { name: "Rain", words: /\b(rain|rainy|rainfall|raindrops|storm|thunder|thunderstorm|shower)\b/i, sky: ["#5d7d9b", "#2f4a63"],
    draw: (i) => `<rect width="80" height="100" fill="url(#${i}a)"/><path d="M0 80Q20 64 44 74T80 68V100H0z" fill="#2b445c"/><path d="M0 88Q26 76 50 84T80 82V100H0z" fill="#1d3145"/>${DROPS.map(([x, y, l]) => `<path d="M${x} ${y}l-1.500 ${l}" stroke="#d5ecff" stroke-width="1.300" stroke-linecap="round" opacity=".8"/>`).join("")}<path d="M-6 -4H86V13a10 10 0 0 1-15 7 13 13 0 0 1-23 2 12 12 0 0 1-20-1 11 11 0 0 1-19-2A9 9 0 0 1-6 14z" fill="#8aa3ba"/><path d="M-6 -4H86V5a10 10 0 0 1-17 5 13 13 0 0 1-22 2 12 12 0 0 1-20-2 11 11 0 0 1-18-1A9 9 0 0 1-6 5z" fill="#a9bdcf"/>` },
  { name: "Waves", words: /\b(waves?|ocean|sea|surf|beach|seaside|shore)\b/i, sky: ["#1d2c5e", "#5f88b5"],
    draw: (i) => `<rect width="80" height="100" fill="url(#${i}a)"/><circle cx="55" cy="24" r="10" fill="#fff3d3"/><path d="M-40 56q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V100H-40z" fill="#2f86a5"/><path d="M-40 68q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V100H-40z" fill="#1f6787"/><path d="M-30 81q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0V100H-30z" fill="#124a68"/>` },
  { name: "Forest", words: /\b(forest|woods|birds|crickets|jungle|nature|rainforest)\b/i, sky: ["#23525c", "#7db795"],
    draw: (i) => `<rect width="80" height="100" fill="url(#${i}a)"/><circle cx="25" cy="19" r="7.500" fill="#f1f7df"/>${pine(4, 92, 58, "#357a68")}${pine(40, 90, 50, "#357a68")}${pine(76, 92, 54, "#357a68")}${pine(60, 98, 84, "#1c5547")}${pine(20, 99, 64, "#1c5547")}<path d="M0 92Q30 84 80 91V100H0z" fill="#0f3129"/><g fill="#eaff9a"><circle cx="35" cy="62" r="1.600"/><circle cx="43" cy="74" r="1.400"/><circle cx="72" cy="70" r="1.600"/><circle cx="8" cy="72" r="1.300"/></g>` },
  { name: "Fire", words: /\b(fire|fireplace|campfire|bonfire|fireside)\b/i, sky: ["#2b0f0e", "#5f2414"],
    draw: (i) => `<defs><radialGradient id="${i}g"><stop stop-color="#ff9a3a" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a2b" stop-opacity="0"/></radialGradient></defs><rect width="80" height="100" fill="url(#${i}a)"/><ellipse cx="40" cy="60" rx="48" ry="46" fill="url(#${i}g)"/><path d="M43 18c3 15 19 21 19 40a22 22 0 0 1-44 0c0-11 7-15 9-25 5 4 7 9 7 13 5-7 10-17 9-28z" fill="#ee5a24"/><path d="M42 36c2 11 13 15 13 27a15 15 0 0 1-30 0c0-8 5-11 7-17 4 3 5 6 5 9 3-5 5-12 5-19z" fill="#ffa02e"/><path d="M41 54c1 6 7 8 7 15a8 8 0 0 1-16 0c0-5 3-6 4-9 2 1 3 3 3 4 1-3 2-6 2-10z" fill="#ffe28a"/><path d="M17 78l45 9" stroke="#4a2312" stroke-width="7" stroke-linecap="round"/><path d="M63 78l-45 9" stroke="#6d3a1f" stroke-width="7" stroke-linecap="round"/>` },
];

/** A choice of a sound machine that is silence. */
const SILENCE = /^(off|none|stop|stopped|silence|no sound|mute)$/i;

/** The first picture a sound's name speaks of. */
const sceneOf = (sound: string): number => SCENES.findIndex((scene) => scene.words.test(sound));

/** The sound behind each of the four windows, and what it is called there. */
export function windowsOf(sounds: readonly string[], picked: boolean): { name: string; sound: string | undefined }[] {
  const windows = SCENES.map((scene, i) => ({ name: scene.name, sound: sounds.find((one) => sceneOf(one) === i) }));
  if (!picked) return windows;
  // One that is none of the four pictures takes the first free one.
  for (const one of sounds) {
    const free = windows.find((window) => window.sound === undefined);
    if (free !== undefined && !windows.some((window) => window.sound === one)) Object.assign(free, { name: one, sound: one });
  }
  return windows;
}

export const sleepsounds: LiveStill = (t) => {
  const { watch: w, w: B } = t.box;
  const machine = /^(input_)?select\./.test(t.entity?.entity_id ?? "");
  const given = t.option("sounds");
  const picked = Array.isArray(given) && given.length > 0;
  const options = listOf(t.entity, "options").filter((one) => !SILENCE.test(one));
  const sounds = t.sample ? ["Rain", "Waves", "Forest", "Fire"] : picked ? given.map(String).filter((one) => !machine || options.includes(one)) : machine ? options : picksOf(t, "sounds", 200);
  // The sounds of a player that lists none are looked for when the phone asks:
  // its windows are not said to be empty.
  const unknown = !picked && !machine && sounds.length === 0;
  const windows = windowsOf(sounds, picked);
  const power = t.role("switch")[0];
  const s = soundOf(t.entity);
  const gone = !t.sample && isGone(t.entity);
  const off = gone || (!t.sample && (machine ? SILENCE.test(t.entity?.state ?? "") || power?.state === "off" : !s.playing));
  const heard = windows.map((one) => one.sound ?? "");
  const now = t.sample ? 1 : off ? -1 : machine ? heard.indexOf(t.entity?.state ?? "") : playingPick(t.entity, heard);
  const word = t.sample ? "40 min left" : gone ? goneWord(t.entity) : off ? "Off" : "Playing";
  const side = w ? 10 : 15;
  const gap = w ? 5 : 8;
  const each = (B - (w ? 14 : 20) - 3 * gap) / 4;
  const px = B - 2 * side - wordsWidth(word, w ? 11.5 : 12.5) - 10;
  // A name of its own goes without "noise", and all four are of one size.
  const full = w ? 11.5 : 14.5;
  const said = windows.map(({ name }) => fits(each, full, name, name.replace(/\s+(noise|sounds?)$/i, "") || name));
  const size = Math.min(...said.map((one) => sizeFor(one, each - 2, full, 9)));
  return {
    cls: gone ? "gone" : now >= 0 ? "on" : "",
    body: html`<div class="pad" style=${`padding:${w ? "7px" : "12px 10px 10px"};gap:${w ? 6 : 9}px`}><div class="row" style=${`padding:0 ${w ? 3 : 5}px`}>${words(t, "nm sp", nameIn(t, "Bedroom", px), px)}<div class="sub" style="flex:none">${word}</div></div>
      <div class="gg" style=${`gap:${gap}px`}>${SCENES.map((scene, k) => {
        const id = artId("sleep");
        return html`<div class=${k === now ? "o" : windows[k]!.sound === undefined && !unknown ? "z" : ""}>${art(`<svg class="art" viewBox="0 0 80 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}a" x2="0" y2="1"><stop stop-color="${scene.sky[0]}"/><stop offset="1" stop-color="${scene.sky[1]}"/></linearGradient></defs>${scene.draw(id)}</svg>`)}<u></u><div class="nm ink" style=${`font-size:${size}px`}>${wholeWords(said[k]!, each, size)}</div></div>`;
      })}</div></div>`,
  };
};

export const HOME_STYLES = `
${ground("vumeter", "linear-gradient(#3a3c43,#1b1c20)")}
.k-vumeter .fc{position:absolute;overflow:hidden;border-radius:14px 14px 9px 9px;background:radial-gradient(90% 120% at 50% 100%,#fff6da,#f7dfa6 60%,#dfb46a);box-shadow:inset 0 2px 6px #5a340080,0 0 0 1.5px #0c0d0f,0 1px 0 2px #ffffff1c}.wx .k-vumeter .fc{border-radius:10px 10px 7px 7px}
.k-vumeter .fc i{position:absolute;inset:0;background:linear-gradient(168deg,#ffffff70,#ffffff08 34%,transparent 35%)}.k-vumeter.hot .fc{filter:saturate(1.25)}.k-vumeter.gone .fc{filter:saturate(.4) brightness(.62)}
.k-vumeter .vl{flex:none}.k-vumeter .vl span{color:#ffffff90}.k-vumeter.hot .vl,.k-vumeter.hot .vl span{color:#ff8f7d}
${ground("rabbit", "linear-gradient(#2c3a72,#1a2350)")}
.k-rabbit .wm{position:absolute;inset:0;background:linear-gradient(#e0705a,#a83d4c)}.root .k-rabbit.gone{background:linear-gradient(#454954,#2a2d36)}.k-rabbit.gone .art{filter:grayscale(1) brightness(.8)}
${ground("dinnerbell", "radial-gradient(110% 80% at 50% 38%,#5d2f2c,#32191b 75%)")}
.k-dinnerbell.gone .art{filter:grayscale(.8)}
${ground("patchcables", "linear-gradient(#33363e,#1c1d22)")}
.k-patchcables .cov{position:absolute;border-radius:11px;overflow:hidden}.k-patchcables:not(.on) .cov,.k-patchcables .q{filter:saturate(.45) brightness(.62)}
.k-patchcables .hc{position:absolute;text-align:center}.k-patchcables .hc .nm{color:#ffffff80}.k-patchcables .hc.o .nm{color:#fff}.k-patchcables .sy{position:absolute;color:#ffcf5c}
.k-sleepsounds .gg{display:flex;flex:1;min-height:0}.k-sleepsounds .gg>div{flex:1 1 0;min-width:0;position:relative;border-radius:16px;overflow:hidden}.wx .k-sleepsounds .gg>div{border-radius:12px}
.k-sleepsounds .gg>.o{box-shadow:0 0 0 2.5px #fff}.k-sleepsounds .gg>.z .art{opacity:.4;filter:saturate(.5)}.k-sleepsounds .gg>.z .nm{opacity:.75}
.k-sleepsounds .gg u{position:absolute;inset:0;background:linear-gradient(#10121b38,#10121b96)}.k-sleepsounds .gg .o u{background:linear-gradient(transparent 55%,#000000a0)}
.k-sleepsounds .gg .nm{position:absolute;left:0;right:0;bottom:8px;text-align:center}.wx .k-sleepsounds .gg .nm{bottom:5px;letter-spacing:-.03em}`;
