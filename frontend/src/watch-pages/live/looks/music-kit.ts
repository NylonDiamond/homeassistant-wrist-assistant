// What the stills of the new looks of music share: a player as they read it,
// what it can start, the covers, and the lines of words. The mock's drawings are
// in tiles/music.js of docs/more-looks-mocks-2026-12 in the app repo.

import { type TemplateResult, html } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { sizeFor as closeSize, wholeWords, wordsWidth } from "../fit.js";
import { type LiveBox, type LiveDraw, clamp, isGone, numberOf } from "../kit.js";
import { wholeName } from "../shades.js";
import { soundOf } from "../sound.js";
import { art, listOf, seedOf, textOf } from "../words.js";

/** A number of a drawing, with one digit after the point. */
export const f1 = (n: number): string => n.toFixed(1);
export const RAD = Math.PI / 180;

// ── covers ───────────────────────────────────────────────────────────────

const umbrella = Array.from({ length: 12 }, (_, i) => {
  const [a, c] = [i * 30 * RAD, (i + 1) * 30 * RAD];
  return `<path d="M44 42L${f1(44 + Math.sin(a) * 27)} ${f1(42 - Math.cos(a) * 27)}A27 27 0 0 1 ${f1(44 + Math.sin(c) * 27)} ${f1(42 - Math.cos(c) * 27)}z" fill="${i % 2 ? "#fbf4e4" : "#e2513f"}"/>`;
}).join("");

/** The mock's covers: five songs, then five playlists. */
const COVERS: readonly string[] = [
  '<rect width="80" height="80" fill="#0d3b4a"/><circle cx="46" cy="27" r="16" fill="#f6d59a"/><path d="M0 46Q20 36 40 46T80 44V80H0z" fill="#1d7f88"/><path d="M0 58Q20 48 40 58T80 55V80H0z" fill="#36b3a8"/>',
  '<rect width="80" height="80" fill="#f5c14e"/><circle cx="40" cy="80" r="46" fill="#e0752d"/><circle cx="40" cy="80" r="32" fill="#a83a28"/><circle cx="40" cy="80" r="18" fill="#47171f"/>',
  '<rect width="80" height="80" fill="#eadfce"/><circle cx="40" cy="40" r="26" fill="#fff"/><circle cx="40" cy="40" r="19" fill="#5a3324"/><path d="M28 42q6-9 12 0t12 0" fill="none" stroke="#c99a6b" stroke-width="5" stroke-linecap="round"/>',
  '<rect width="80" height="80" fill="#5b2148"/><path d="M10 0h12v80H10z" fill="#d8456a"/><path d="M34 0h7v80h-7z" fill="#f08a6d"/><path d="M58 0h12v80H58z" fill="#85305c"/><circle cx="42" cy="42" r="15" fill="#fbe3d6"/>',
  '<rect width="80" height="80" fill="#12301f"/><path d="M40 8C64 24 64 54 40 72C16 54 16 24 40 8z" fill="#4fa765"/><path d="M40 16v52M40 34l12-9M40 46l14-10M40 34 28 25M40 46 26 36" stroke="#bfe6b4" stroke-width="2.500" fill="none"/>',
  `<rect width="80" height="80" fill="#16386b"/><circle cx="56" cy="25" r="17" fill="#f0a03c"/><g transform="rotate(-18 40 60)"><path d="M-14 46H96V96H-14z" fill="#f6efe0"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path d="M${-12 + i * 12} 46V96" stroke="#16386b" stroke-width="1.200"/>${i % 7 === 2 || i % 7 === 6 ? "" : `<path d="M${-4 + i * 12} 46h7v23h-7z" fill="#0d1a30"/>`}`).join("")}</g>`,
  `<rect width="80" height="80" fill="#ecd3a2"/><path d="M0 0H80V13Q66 21 52 14T24 15 0 12z" fill="#3fb6bd"/><path d="M0 12Q12 19 24 15T52 14 80 13" fill="none" stroke="#fff" stroke-width="3"/><circle cx="48" cy="47" r="27" fill="#a5803f" opacity=".4"/>${umbrella}<circle cx="44" cy="42" r="2.500" fill="#8a2a1e"/>`,
  '<rect width="80" height="80" fill="#c8367e"/><path d="M0 80A80 80 0 0 1 80 0V22A58 58 0 0 0 22 80z" fill="#ff9a3d"/><path d="M34 80A46 46 0 0 1 80 34V54A26 26 0 0 0 54 80z" fill="#ffe08a"/><circle cx="18" cy="20" r="8" fill="#ffe08a"/>',
  '<rect width="80" height="80" fill="#4f6f8c"/><path d="M0 52L20 30 34 46 52 22 80 54V80H0z" fill="#2c4660"/><path d="M0 66L24 48 46 64 62 52 80 64V80H0z" fill="#1a2c40"/><circle cx="22" cy="17" r="7" fill="#dfe9f2"/>',
  '<rect width="80" height="80" fill="#f2b8a2"/><path d="M14 80V44a26 26 0 0 1 52 0V80z" fill="#7a2f3b"/><path d="M27 80V48a13 13 0 0 1 26 0V80z" fill="#f7e2c0"/><circle cx="40" cy="48" r="6" fill="#e2653f"/>',
];
export const drawnCover = (i: number): TemplateResult => art(`<svg class="cvr" viewBox="0 0 80 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${COVERS[i % COVERS.length]}</svg>`);

/** The cover of what plays: the home's picture, else a plain one in the look's
 * color with a note. */
export const coverOf = (t: LiveDraw, picture: string | undefined, size: number): TemplateResult =>
  picture !== undefined ? html`<img class="cvr" src=${picture} alt="">` : html`<div class="cvr plain" style=${`--k:${t.face.color}`}>${t.symbol("music.note", size * 0.42)}</div>`;

/** A color of its own for a thing with no picture. */
export const hueFor = (name: string): number => Math.floor(((seedOf(name) % 9973) * 137.508) % 360);
export const ownColor = (name: string): string => `linear-gradient(150deg,hsl(${hueFor(name)} 52% 56%),hsl(${(hueFor(name) + 28) % 360} 56% 34%))`;

// ── a player ─────────────────────────────────────────────────────────────

/** "Offline", and "Unknown" for one that has not said anything. */
export const goneWord = (entity: LiveEntity | undefined): string => (entity?.state === "unknown" ? "Unknown" : "Offline");

export interface Track {
  gone: boolean;
  playing: boolean;
  /** Something is on: it plays, or it waits in the middle. */
  something: boolean;
  /** 0 when muted; undefined while the player does not say it. */
  volume: number | undefined;
  /** What is on, "" for nothing. */
  title: string;
  artist: string;
  picture: string | undefined;
  /** Seconds. Both are there or neither. */
  at: number | undefined;
  length: number | undefined;
  /** Why nothing plays: "Paused", "Off", "Nothing playing", "Offline". "" while it plays. */
  word: string;
  /** The mock's cover, in a sample. */
  cover: number | undefined;
}

export function trackOf(entity: LiveEntity | undefined, now = Date.now()): Track {
  const s = soundOf(entity);
  const paused = entity?.state === "paused";
  const something = s.playing || paused;
  // One that rests with its last song still on it has nothing on.
  const title = something ? (textOf(entity, "media_title") ?? textOf(entity, "app_name") ?? textOf(entity, "source") ?? "") : "";
  const length = numberOf(entity, "media_duration");
  const start = numberOf(entity, "media_position");
  const said = Date.parse(textOf(entity, "media_position_updated_at") ?? "");
  const known = title !== "" && length !== undefined && length > 0 && start !== undefined;
  const at = known ? clamp(start + (s.playing && Number.isFinite(said) ? Math.max(0, now - said) / 1000 : 0), 0, length) : undefined;
  return {
    gone: s.gone, playing: s.playing, something, volume: s.muted ? 0 : s.volume, title, artist: something ? (textOf(entity, "media_artist") ?? textOf(entity, "media_album_name") ?? "") : "", picture: something ? s.picture : undefined,
    at, length: known ? length : undefined, cover: undefined,
    word: s.gone ? goneWord(entity) : !s.on ? "Off" : s.playing ? "" : paused ? "Paused" : "Nothing playing",
  };
}

const SONGS = [["Slow Tide", "Marlow Bay"], ["Golden Hour", "The Field Day"], ["Morning Coffee", "Ida North"], ["Late Night Drive", "Neon Harbor"]] as const;
/** A song of the mock's house. */
export const sampleTrack = (song: 0 | 1 | 2 | 3, volume: number, at: number): Track =>
  ({ gone: false, playing: true, something: true, volume, title: SONGS[song][0], artist: SONGS[song][1], picture: undefined, at, length: 222, word: "", cover: song });

/** The player of the tile, or the mock's. */
export const trackIn = (t: LiveDraw, example: Track): Track => (t.sample ? example : trackOf(t.entity));
export const trackCls = (s: Track): string => (s.gone ? "gone" : s.playing ? "on" : "");

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
export const leftWords = (s: Track): string => (s.at === undefined || s.length === undefined ? "" : `${clock(s.length - s.at)} left`);

// ── names ────────────────────────────────────────────────────────────────

/** Where a player stands, by its name: "Kitchen" of "Kitchen Speaker". */
export function called(t: LiveDraw, sample: string, plain: RegExp = /\s+speaker$/i): string {
  if (t.sample) return sample;
  const name = wholeName(t);
  const bare = name.replace(plain, "").trim();
  // "Speaker 4" is no "4".
  return /\p{L}{2}/u.test(bare) ? bare : name;
}
/** Its whole name where it fits. */
export const nameIn = (t: LiveDraw, sample: string, px: number, plain?: RegExp): string => (t.sample ? sample : fits(px, t.box.watch ? 13 : 14.5, wholeName(t), called(t, sample, plain)));
/** The room of the home it is in. */
export const roomIn = (t: LiveDraw): string | undefined => (t.entity === undefined ? undefined : t.roomOf(t.entity));

/** The size that sets these words in `px`, with a hair to spare: bold letters
 * run a little wider than counted, and then the last one goes. */
export const sizeFor = (said: string, px: number, most: number, least = 7): number => closeSize(said, px * 0.96, most, least);

/** A line in the tile's letters: whole and a little smaller, else with fewer
 * words, and never cut in the middle of one. */
export function words(t: LiveDraw, cls: string, said: string, px: number, style = ""): TemplateResult {
  const most = cls.startsWith("nm") ? (t.box.watch ? 13 : 14.5) : t.box.watch ? 11.5 : 12.5;
  const shown = wordsWidth(said, 9) <= px ? said : wholeWords(said, px, 10.5);
  const size = sizeFor(shown, px, most);
  return html`<div class=${cls} style=${`${size < most ? `font-size:${size}px;` : ""}${style}`}>${shown}</div>`;
}

/** The first of these that fits whole, at no less than 85% of its size. */
export const fits = (px: number, size: number, ...said: string[]): string => said.find((one) => wordsWidth(one, size * 0.85) <= px) ?? said[said.length - 1]!;
export { wordsWidth };

// ── what a player can start ──────────────────────────────────────────────

/** Inputs of a player that are nothing to listen to by name. */
const INPUT = /^(line[- ]?in|tv|hdmi.*|aux.*|optical.*|bluetooth|airplay|usb.*|phono|analog.*|digital.*|spdif|arc|earc)( \d+)?$/i;

/** The picked ones, else the player's own list, else what Home Assistant finds
 * for it (its favorites, the media library). */
export function picksOf(t: LiveDraw, key: string, most: number): string[] {
  const picked = t.option(key);
  let list = Array.isArray(picked) && picked.length > 0 ? picked.map(String) : listOf(t.entity, "source_list").filter((one) => !INPUT.test(one.trim()));
  if (list.length === 0 && !t.sample && !isGone(t.entity) && t.entity!.entity_id.startsWith("media_player.")) list = t.answers.picks(t.entity!.entity_id)?.picks.filter((one) => one.kind !== "input").map((one) => one.name) ?? [];
  return [...new Set(list)].slice(0, most);
}

/** Whether the player's own answer is here and knows nothing of this name. */
export function isUnknownPick(t: LiveDraw, name: string): boolean {
  if (t.entity === undefined || listOf(t.entity, "source_list").includes(name)) return false;
  const answer = t.answers.picks(t.entity.entity_id);
  return answer !== undefined && !answer.picks.some((one) => one.name === name || one.id === name);
}

/** Which of them plays: the one whose name the player says. */
export function playingPick(entity: LiveEntity | undefined, list: readonly string[]): number {
  if (!soundOf(entity).on) return -1;
  const said = ["source", "media_channel", "media_playlist", "media_title"].flatMap((key) => textOf(entity, key)?.toLowerCase() ?? []);
  for (const one of said) {
    const i = list.findIndex((name) => name.toLowerCase() === one);
    if (i >= 0) return i;
  }
  return -1;
}

// ── drawings ─────────────────────────────────────────────────────────────

/** A drawing over the whole tile, a hair larger so no edge shows. */
export const picture = (b: LiveBox, markup: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${f1(b.w)} ${f1(b.h)}" preserveAspectRatio="none" aria-hidden="true">${markup}</svg>`);
/** One in a part of the tile, in that part's own points. */
export const partPicture = (w: number, h: number, markup: string): TemplateResult => art(`<svg class="art" viewBox="0 0 ${f1(w)} ${f1(h)}" style="width:${f1(w)}px;height:${f1(h)}px" aria-hidden="true">${markup}</svg>`);

/** A ground of its own for a face, on every device. */
export const ground = (face: string, css: string): string => `.root .k-${face}{background:${css}}`;

export const SHARED = (faces: readonly string[]): string => {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block;overflow:hidden}
${k} .cvr{display:block;width:100%;height:100%;object-fit:cover}
${k} .cvr.plain{display:grid;place-items:center;color:#ffffffd8;background:linear-gradient(150deg,color-mix(in srgb,var(--k) 86%,#fff),color-mix(in srgb,var(--k) 58%,#000))}
${k} .wt{color:#ffffffdc}`;
};
