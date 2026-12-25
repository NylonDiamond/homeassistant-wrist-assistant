// What the stills of the looks of screens share: a player as they read it, the
// picture on its screen, and words set into a drawing. The mock's drawings are
// in tiles/screens.js of docs/more-looks-mocks-2026-12 in the app repo.

import { type SVGTemplateResult, type TemplateResult, html, svg } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import type { LiveEntity } from "../../live-tiles.js";
import { sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveBox, type LiveDraw, artId, isGone, numberOf } from "../kit.js";
import { APPS, scene } from "../media-art.js";
import { screenOf } from "../tv.js";
import { clockWords, hourWords, textOf } from "../words.js";

export const f1 = (n: number): string => n.toFixed(1);

// ── drawings ─────────────────────────────────────────────────────────────

type Stop = readonly [at: number, color: string, opacity?: number];
const stops = (list: readonly Stop[]): string => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
export const lg = (id: string, ...list: Stop[]): string => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
export const rg = (id: string, at: string, ...list: Stop[]): string => `<radialGradient id="${id}" ${at}>${stops(list)}</radialGradient>`;

/** The same "random" number for the same place, so a drawing never jumps. */
export const rnd = (i: number): number => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/** A piece of a drawing as markup, whole in itself. Only for numbers and the
 * drawer's own words, never for a name from the home. */
export const raw = (markup: string): SVGTemplateResult => svg`${unsafeSVG(markup)}`;
export type Piece = SVGTemplateResult | TemplateResult | "";

/** A drawing over the whole tile. */
export const drawing = (b: LiveBox, ...pieces: unknown[]): TemplateResult =>
  html`<svg class="art" viewBox=${`0 0 ${f1(b.w)} ${f1(b.h)}`} aria-hidden="true">${pieces}</svg>`;

/** Words from the home in a drawing: smaller where they must be, then with
 * fewer words, never cut. */
export function said(words: string, x: number, y: number, px: number, size: number, fill: string, o: { anchor?: "start" | "middle" | "end"; weight?: number; least?: number; opacity?: number } = {}): SVGTemplateResult {
  const short = wholeWords(words, px, o.least ?? 10);
  return svg`<text x=${f1(x)} y=${f1(y)} text-anchor=${o.anchor ?? "middle"} font-size=${sizeFor(short, px, size, 6)} font-weight=${o.weight ?? 600} fill=${fill} opacity=${o.opacity ?? 1}>${short}</text>`;
}

/** A symbol in a drawing, its corner at a place. */
export const symbolAt = (t: LiveDraw, name: string, x: number, y: number, size: number, color: string): SVGTemplateResult =>
  svg`<g transform=${`translate(${f1(x)} ${f1(y)})`} style=${`color:${color}`}>${t.symbol(name, size)}</g>`;

/** The foot's darkness, under words over a picture. */
export const foot = (high: number, dark: string): TemplateResult => html`<div class="foot" style=${`height:${high}px;background:linear-gradient(transparent,${dark})`}></div>`;

/** Too small for words beside the drawing: 3 by 3. */
export const isSmall = (b: LiveBox): boolean => b.w < (b.watch ? 80 : 110) && b.h < (b.watch ? 84 : 112);

// ── a player ─────────────────────────────────────────────────────────────

export interface Tv {
  phase: "gone" | "off" | "idle" | "playing" | "paused";
  on: boolean;
  gone: boolean;
  /** What plays, else the app or the input; empty where nothing says. */
  title: string;
  app: string;
  music: boolean;
  /** Minutes; undefined where it does not say how long it is. */
  at: number | undefined;
  length: number | undefined;
  /** 0 to 100, with the mute left out; undefined where it says no number. */
  volume: number | undefined;
  muted: boolean;
  picture: string | undefined;
  /** One of the six drawn scenes, for the mock's own example. */
  scene: number | undefined;
}

const SCENE_NAMES = ["The Long Thaw", "Harbor Lights", "Rovers and Athletic", "Slow Trains", "Old Growth", "Orbit Nine"] as const;
const SCENE_LENGTHS = [124, 51, 95, 38, 58, 112] as const;
export const filmAt = (i: number): { name: string; length: number } => ({ name: SCENE_NAMES[i % 6]!, length: SCENE_LENGTHS[i % 6]! });

/** The mock's living room TV, and others by what differs. */
export const tvSample = (more: Partial<Tv> = {}): Tv => {
  const i = more.scene ?? 0;
  return { phase: "playing", on: true, gone: false, title: filmAt(i).name, app: "Glow", music: false, at: 82, length: filmAt(i).length, volume: 34, muted: false, picture: undefined, scene: i, ...more };
};
/** The mock's bedroom TV: football, live. */
export const LIVE_SAMPLE = tvSample({ scene: 2, at: undefined, length: undefined, volume: 62 });

/** A player, with its volume from the one that makes the sound. */
export function tvOf(entity: LiveEntity | undefined, speaker?: LiveEntity): Tv {
  const s = screenOf(entity);
  const loud = speaker !== undefined && !isGone(speaker) ? speaker : entity;
  const level = numberOf(loud, "volume_level");
  const gone = isGone(entity);
  const phase = gone ? "gone" : !s.on ? "off" : s.playing || entity?.state === "buffering" ? "playing" : entity?.state === "paused" ? "paused" : "idle";
  return {
    phase, gone, on: s.on, app: s.app, title: s.title !== "" ? s.title : s.app, music: entity?.attributes?.media_content_type === "music",
    at: phase === "idle" ? undefined : s.at, length: s.at === undefined || phase === "idle" ? undefined : s.length,
    volume: level === undefined ? undefined : Math.max(0, Math.min(100, Math.round(level * 100))), muted: loud?.attributes?.is_volume_muted === true,
    picture: s.on ? s.picture : undefined, scene: undefined,
  };
}

/** The tile's player, or the mock's. */
export const tvIn = (t: LiveDraw, sample: Tv): Tv => (t.sample ? sample : tvOf(t.entity, t.role("speaker")[0]));

/** How far it is, 0 to 1; undefined without a length. */
export const shareOf = (s: Tv): number | undefined => (s.at === undefined || s.length === undefined ? undefined : Math.min(1, Math.max(0, s.at / s.length)));
/** Whole minutes left, never under 1. */
export const leftOf = (s: Tv): number | undefined => (s.at === undefined || s.length === undefined ? undefined : Math.max(1, Math.round(s.length - s.at)));

/** "42 min", "1 hr 15 min". */
export function mins(minutes: number): string {
  const m = Math.max(1, Math.round(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 === 0 ? "" : ` ${m % 60} min`}`;
}
/** The time of day in so many minutes. The mock's evening is at 9:41 PM. */
export const endWords = (t: LiveDraw, minutes: number): string => (t.sample ? hourWords((21 * 60 + 41 + minutes) / 60, true) : clockWords(new Date(Date.now() + minutes * 60_000)));

/** What a player can do, as Home Assistant counts it. */
export const can = (entity: LiveEntity | undefined, feature: number): boolean => (Number(entity?.attributes?.supported_features ?? 0) & feature) !== 0;

// ── the picture on a screen ──────────────────────────────────────────────

/** Two colors for an app: one of the six drawn apps' by its name, quiet blue
 * for one that says none. */
export function appColors(app: string): readonly [string, string] {
  if (app === "") return ["#4a5b7d", "#141a28"];
  const one = APPS[[...app].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % APPS.length]!;
  return [one[1], one[2]];
}
/** A plug on the back of a TV, or its tuner, has no letter of its own. */
export const isPlug = (name: string): boolean => name === "" || /^(hdmi|av|tv|live tv|antenna|tuner|usb|component|composite|input|display ?port|dtv|atv)\b/i.test(name);

/** What a screen shows, cropped to fill: the mock's scene, the player's own
 * picture, else the colors of the app with its first letter, bright and `sign`
 * points high where only the middle is seen. */
export function pictureAt(t: LiveDraw, s: Tv, x: number, y: number, w: number, h: number, sign?: number): Piece {
  if (s.scene !== undefined) {
    const id = artId("scn");
    return raw(scene(s.scene).replace('<svg class="scene"', `<svg x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"`).replace(/\btv([a-f]\d)\b/g, `${id}$1`));
  }
  const id = artId("app");
  const [top, bottom] = appColors(s.app);
  const side = sign ?? Math.min(h * 0.62, w * 0.42);
  const [mx, my] = [x + w / 2, y + h / 2];
  const ground = raw(`<defs>${lg(id, [0, top], [1, bottom])}${rg(`${id}l`, 'cx=".72" cy=".1" r=".75"', [0, "#fff", 0.24], [1, "#fff", 0])}</defs><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#${id})"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#000" opacity=".2"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#${id}l)"/>`);
  const color = sign !== undefined ? "#ffffffd0" : "#ffffff52";
  const speaker = t.entity?.attributes?.device_class === "speaker";
  const mark = speaker || isPlug(s.app)
    ? symbolAt(t, speaker ? "hifispeaker.fill" : "tv.fill", mx - side / 2, my - side / 2, side, color)
    : svg`<text x=${f1(mx)} y=${f1(my + side * 0.36)} text-anchor="middle" font-size=${f1(side)} font-weight="700" fill=${color}>${[...s.app][0]!.toUpperCase()}</text>`;
  // Its own picture lies over that, so one that does not load leaves no hole.
  const own = s.picture === undefined ? "" : svg`<image x=${f1(x)} y=${f1(y)} width=${f1(w)} height=${f1(h)} preserveAspectRatio="xMidYMid slice" href=${s.picture}></image>`;
  return svg`${ground}${mark}${own}`;
}

// ── words ────────────────────────────────────────────────────────────────

const KIND = /\b(tv|television|remote|media player)\b/gi;
/** "Bedroom TV" is "Bedroom" where the drawing says the rest. */
export function bare(name: string): string {
  const short = name.replace(KIND, " ").replace(/\s+/g, " ").trim();
  return short === "" ? name : short;
}
export const isTv = (entity: LiveEntity | undefined): boolean => entity?.attributes?.device_class === "tv" || /\b(tv|television)\b/i.test(textOf(entity, "friendly_name") ?? "");

/** The channels a person wrote down: "News=2". Only whole numbers are one. */
export interface Channel { name: string; number: number }
export interface ChannelNow { list: Channel[]; number: number | undefined; name: string | undefined; place: number | undefined }

/** Which channel is on, as the TV says it: by its number, or by the name of one
 * of the list. */
export function channelNow(entity: LiveEntity | undefined, list: Channel[]): ChannelNow {
  const named = (name: string | undefined) => (name === undefined ? undefined : list.find((one) => one.name.toLowerCase() === name.toLowerCase()));
  const own = entity?.attributes?.media_channel;
  const word = typeof own === "number" ? String(own) : textOf(entity, "media_channel");
  const at = (number: number | undefined, name: string | undefined): ChannelNow => {
    const place = list.findIndex((one) => one.number === number);
    return { list, number, name, place: number === undefined || place < 0 ? undefined : place };
  };
  if (word !== undefined) {
    if (/^\d{1,3}$/.test(word) && Number(word) > 0) return at(Number(word), list.find((one) => one.number === Number(word))?.name);
    return at(named(word)?.number, word);
  }
  const one = named(textOf(entity, "source")) ?? named(textOf(entity, "media_title")) ?? named(textOf(entity, "app_name"));
  return at(one?.number, one?.name);
}
export const channelsIn = (marks: readonly { name: string; value: number }[]): Channel[] =>
  marks.filter((one, i) => Number.isInteger(one.value) && one.value >= 1 && one.value <= 999 && marks.findIndex((other) => other.value === one.value) === i).map((one) => ({ name: one.name, number: one.value }));

/** The films a player has, of the list a person typed, else of the first one of
 * `usual`, else all; undefined until it said so. As in the app
 * (LiveFilmList.swift). */
export function filmsOf(t: LiveDraw, usual: readonly string[]): { list: string | undefined; names: string[] } | undefined {
  if (t.sample || isGone(t.entity) || !t.entity!.entity_id.startsWith("media_player.")) return undefined;
  const all = t.answers.picks(t.entity!.entity_id)?.picks.filter((one) => one.kind === "film");
  if (all === undefined) return undefined;
  const typed = t.option("list");
  const wanted = [...(typeof typed === "string" && typed.trim() !== "" ? [typed.trim()] : []), ...usual];
  const list = wanted.map((name) => all.find((one) => one.list?.toLowerCase() === name.toLowerCase())?.list).find((one) => one !== undefined);
  return { list, names: (list === undefined ? all : all.filter((one) => one.list === list)).map((one) => one.name) };
}

/** The largest size, up to `most`, at which words fit in `px` in a drawing. */
export const sizeIn = (words: string, px: number, most: number): number => Math.min(most, (px / Math.max(1, wordsWidth(words, 100))) * 100);

/** What every look here has in CSS. */
export const sharedStyles = (faces: readonly string[]): string => {
  const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;
  return `
${k} .art{position:absolute;left:0;top:0;width:100%;height:100%;display:block}${k}.gone .art{opacity:.75}
${k} .foot{position:absolute;left:0;right:0;bottom:0}`;
};
