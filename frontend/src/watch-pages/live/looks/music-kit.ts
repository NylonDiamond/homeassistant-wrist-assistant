// What the stills of the new looks of music share: a player as they read it,
// what it can start, and the lines of words. The mock's drawings are
// in tiles/music.js of docs/more-looks-mocks-2026-12 in the app repo.

import { type TemplateResult, html } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { sizeFor as closeSize, wholeWords, wordsWidth } from "../fit.js";
import { type LiveBox, type LiveDraw, clamp, isGone, numberOf } from "../kit.js";
import { wholeName } from "../shades.js";
import { soundOf } from "../sound.js";
import { art, listOf, textOf } from "../words.js";

/** A number of a drawing, with one digit after the point. */
export const f1 = (n: number): string => n.toFixed(1);
export const RAD = Math.PI / 180;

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
  /** Seconds. Both are there or neither. */
  at: number | undefined;
  length: number | undefined;
  /** Why nothing plays: "Paused", "Off", "Nothing playing", "Offline". "" while it plays. */
  word: string;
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
    gone: s.gone, playing: s.playing, something, volume: s.muted ? 0 : s.volume, title, artist: something ? (textOf(entity, "media_artist") ?? textOf(entity, "media_album_name") ?? "") : "",
    at, length: known ? length : undefined,
    word: s.gone ? goneWord(entity) : !s.on ? "Off" : s.playing ? "" : paused ? "Paused" : "Nothing playing",
  };
}

const SONGS = [["Slow Tide", "Marlow Bay"], ["Golden Hour", "The Field Day"], ["Morning Coffee", "Ida North"], ["Late Night Drive", "Neon Harbor"]] as const;
/** A song of the mock's house. */
export const sampleTrack = (song: 0 | 1 | 2 | 3, volume: number, at: number): Track =>
  ({ gone: false, playing: true, something: true, volume, title: SONGS[song][0], artist: SONGS[song][1], at, length: 222, word: "" });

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
${k} .wt{color:#ffffffdc}`;
};
