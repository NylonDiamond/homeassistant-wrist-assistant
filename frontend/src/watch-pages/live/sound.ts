// Other looks of a player and a TV, and every speaker: the stills of the faces in the app's family of that name.
// The mock's drawings are in 3-music-time-home.js, part 6.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { art, listOf, textOf } from "./art.js";
import { keyLines, tightLine } from "./entries.js";
import { line, shorter, sizeFor, wholeWords } from "./fit.js";
import { type LiveDraw, type LiveFamily, type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { pictureOf } from "./words.js";

const RESTS: ReadonlySet<string> = new Set(["off", "standby"]);
/** Bits of a player's supported_features. */
const NEXT_TRACK = 32;
const GROUPING = 524288;
const VOLUME = 4 + 1024;
const can = (entity: LiveEntity | undefined, bit: number): boolean => ((numberOf(entity, "supported_features") ?? 0) & bit) !== 0;

/** What these drawings read of a player. */
export interface Sound {
  on: boolean;
  playing: boolean;
  gone: boolean;
  muted: boolean;
  /** 0 to 100; undefined while the player does not say it. */
  volume: number | undefined;
  title: string;
  artist: string;
  picture: string | undefined;
}

export function soundOf(entity: LiveEntity | undefined): Sound {
  const gone = isGone(entity);
  const on = !gone && !RESTS.has(entity?.state ?? "");
  const volume = on ? numberOf(entity, "volume_level") : undefined;
  const picture = pictureOf(entity);
  return {
    on,
    playing: entity?.state === "playing" || entity?.state === "buffering",
    gone,
    muted: on && entity?.attributes?.is_volume_muted === true,
    volume: volume === undefined ? undefined : clamp(Math.round(volume * 100), 0, 100),
    title: on ? (textOf(entity, "media_title") ?? "") : "",
    artist: on ? (textOf(entity, "media_artist") ?? textOf(entity, "media_album_name") ?? textOf(entity, "app_name") ?? "") : "",
    picture: on && picture !== undefined && /^(\/|https:)/.test(picture) ? picture : undefined,
  };
}

const SAMPLE: Sound = { on: true, playing: true, gone: false, muted: false, volume: 42, title: "Golden Hour", artist: "The Field Day", picture: undefined };

/** What the player is called: without its room "Kitchen Speaker" is only
 * "Speaker", so then it is the room that says which. */
const calledOf = (t: LiveDraw): string => (/^(speaker|player|tv|homepod( mini)?)$/i.test(t.name) && t.entity !== undefined ? (t.roomOf(t.entity) ?? t.name) : t.name);

/** That name in a small tile: "Kitchen Speaker" is "Kitchen". */
const SPEAKER = /\b(speakers?|homepod( mini)?)\b/gi;
const shortOf = (name: string, px: number, size: number): string => {
  const said = shorter(name, px, size, SPEAKER);
  // "Speaker 4" is no "4".
  return /\p{L}{2}/u.test(said) ? said : name;
};

// ── the cover as a record ────────────────────────────────────────────────

const COVER = `<svg viewBox="0 0 80 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="80" height="80" fill="#f5c14e"/><circle cx="40" cy="80" r="46" fill="#e0752d"/><circle cx="40" cy="80" r="32" fill="#a83a28"/><circle cx="40" cy="80" r="18" fill="#47171f"/></svg>`;

const record: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = t.sample ? SAMPLE : soundOf(t.entity);
  const something = s.title !== "";
  const top = w ? 5 : 11;
  // Lower than it is wide: a smaller record, so the words stay off its label.
  const d = Math.min(b.w - (w ? 10 : 22), b.h - (w ? 23 : 32));
  const room = b.w - (w ? 20 : 28);
  const label = t.sample ? art(COVER) : something ? (s.picture === undefined ? html`<u></u>` : html`<img src=${s.picture} alt="">`) : html`<u class="no"></u>`;
  const size = w ? 13 : 14.5;
  const called = shortOf(calledOf(t), room, size);
  const first = something ? s.title : called;
  const second = something ? s.artist || called : s.gone ? "Offline" : !s.on ? "Off" : s.playing ? "Playing" : t.entity?.state === "paused" ? "Paused" : "Nothing plays";
  // At the side of the record, wherever the edge of the tile is.
  const arm = Math.min(b.w * 0.91 - 4, b.w / 2 + d * 0.6);
  return {
    vars: `--c:${t.face.color}`,
    cls: `${s.playing ? "on" : ""}${s.gone ? " gone" : ""}`,
    body: html`<div class="dk" style=${`width:${d}px;height:${d}px;margin-left:${-d / 2}px;top:${top}px`}><div class="lb">${label}</div><div class="sh"></div></div><div class="arm" style=${`left:${arm.toFixed(1)}px`}></div><div class="foot"></div>
      <div class="pad"><div class="end">${tightLine("nm ink", first, room, size)}${tightLine("sub ink", second, room, w ? 11.5 : 12.5)}</div></div>`,
  };
};

// ── the volume as a knob ─────────────────────────────────────────────────

const TICKS = 31;

const knob: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = t.sample ? SAMPLE : soundOf(t.entity);
  const d = Math.min(b.w - (w ? 14 : 34), b.h - (w ? 32 : 58));
  const at = s.muted ? 0 : (s.volume ?? 0) / 100;
  // Offline, or on and silent about its volume: no pointer that would say 0.
  const known = !s.gone && (!s.on || s.muted || s.volume !== undefined);
  const ticks = Array.from({ length: TICKS }, (_, i) => {
    const turn = ((-135 + (270 * i) / (TICKS - 1)) * Math.PI) / 180;
    const x = Math.sin(turn);
    const y = -Math.cos(turn);
    const lit = at > 0 && i / (TICKS - 1) <= at;
    return svg`<path d=${`M${(x * 42).toFixed(2)} ${(y * 42).toFixed(2)}L${(x * 49).toFixed(2)} ${(y * 49).toFixed(2)}`} stroke=${lit ? "var(--c)" : "#ffffff30"} stroke-width="2.4" stroke-linecap="round"/>`;
  });
  const said = (words: string, size: number): SVGTemplateResult => svg`<text y=${(size * 0.35).toFixed(1)} text-anchor="middle" fill="#fff" font-size=${size} font-weight="600">${words}</text>`;
  const loud = s.gone ? said("Offline", 14) : !s.on ? said("Off", 20) : !s.muted && s.volume !== undefined ? said(String(s.volume), 23) : undefined;
  return {
    vars: `--c:${t.face.color}`,
    cls: `${s.playing ? "on" : ""}${s.gone ? " gone" : ""}`,
    body: html`<div class="pad" style=${`padding:${w ? 8 : 14}px 0`}><div class="kb" style=${`width:${d}px;height:${d}px`}><svg class="dl" width=${d} height=${d} viewBox="-50 -50 100 100" aria-hidden="true"><defs><linearGradient id="knb" x2="0" y2="1"><stop stop-color="#5d606a"/><stop offset="1" stop-color="#25272c"/></linearGradient></defs>${ticks}<circle r="35" fill="url(#knb)" stroke="#ffffff40" stroke-width=".8"/>${known ? svg`<g transform=${`rotate(${(-135 + 270 * at).toFixed(1)})`}><path d="M0 -31V-23" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></g>` : nothing}${loud ?? nothing}</svg>${loud === undefined ? html`<div class="md">${t.symbol(s.muted ? "speaker.slash.fill" : "speaker.wave.2.fill", d * 0.22)}</div>` : nothing}</div>${tightLine("end nm", shortOf(calledOf(t), b.w - 16, w ? 13 : 14.5), b.w - 16, w ? 13 : 14.5, "text-align:center;padding:0 8px")}</div>`,
  };
};

// ── every speaker side by side ───────────────────────────────────────────

interface Speaker { name: string; on: boolean; gone: boolean; muted: boolean; volume: number | undefined; joins: boolean }
const SAMPLES: readonly Speaker[] = [["Living", 42, true], ["Kitchen", 28, true], ["Bedroom", 20, false], ["Patio", 35, false]]
  .map(([name, volume, on]) => ({ name: String(name), volume: Number(volume), on: on === true, gone: false, muted: false, joins: true }));

const MAKERS: readonly (readonly [string, readonly string[]])[] = [["sonos", ["sonos"]], ["cast", ["nest", "chromecast", "google"]], ["airplay", ["airplay", "homepod"]], ["echo", ["echo", "alexa"]]];
/** Who made a speaker, where its id says it: two makers never play together. */
function makerOf(entity: LiveEntity): string | undefined {
  if (entity.attributes?.mass_player_type !== undefined) return "music assistant";
  const words = entity.entity_id.toLowerCase().split(/[._]/);
  return MAKERS.find(([, known]) => known.some((word) => words.includes(word)))?.[0];
}

/** The speakers of the tile, each by the room it is in, or by its own name where
 * two share one. One of a group plays when its leader does. */
export function speakersOf(all: readonly LiveEntity[], roomOf: LiveDraw["roomOf"], nameOf: LiveDraw["nameOf"]): Speaker[] {
  const rooms = all.map(roomOf);
  const plays = all.filter((one) => soundOf(one).playing);
  const leaders = plays.filter((one) => can(one, GROUPING));
  const lead = leaders.find((one) => listOf(one, "group_members").length > 1) ?? leaders[0];
  const maker = lead === undefined ? undefined : makerOf(lead);
  return all.map((one, i) => {
    const s = soundOf(one);
    const room = rooms[i];
    return {
      name: room !== undefined && rooms.filter((other) => other === room).length === 1 ? room : nameOf(one),
      on: s.playing || (s.on && plays.some((other) => listOf(other, "group_members").includes(one.entity_id))),
      gone: s.gone,
      muted: s.muted,
      volume: s.volume,
      joins: lead !== undefined && can(one, GROUPING) && (maker === undefined || (makerOf(one) ?? maker) === maker),
    };
  });
}

const speakers: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const all = t.sample ? SAMPLES : speakersOf(t.role("speakers"), t.roomOf, t.nameOf);
  const picture = { vars: `--c:${t.face.color}` };
  const pad = w ? "padding:8px 9px" : "";
  if (all.length === 0) return { ...picture, body: html`<div class="pad" style=${pad}><div class="nm">No speakers yet</div><div class="sub">Pick your speakers</div></div>` };
  const most = w ? 3 : 4;
  // The home's sample has one more than the watch holds: there it is left out.
  const few = all.length <= most;
  const shown = few ? all : t.sample ? all.slice(0, most) : [...all.filter((one) => one.on), ...all.filter((one) => !one.on)].slice(0, most - 1);
  const more = t.sample ? 0 : all.length - shown.length;
  const count = shown.length + (more > 0 ? 1 : 0);
  const playing = all.filter((one) => one.on).length;
  const room = (b.w - (w ? 18 : 28) - (count - 1) * (w ? 5 : 8)) / count;
  const full = w ? 11.5 : 12.5;
  const title = playing > 0 ? `Playing in ${playing} room${playing === 1 ? "" : "s"}` : all.every((one) => one.gone) ? "Offline" : "Tap a room to play";
  const joins = playing > 0 && all.some((one) => !one.on && one.joins);
  const inside = (one: Speaker): TemplateResult => {
    const icon = (name: string) => html`<b>${t.symbol(name, w ? 12 : 15)}</b>`;
    if (one.gone) return html`<b class="q">Offline</b>`;
    if (!one.on) return icon(one.joins ? "plus" : "play.fill");
    if (one.muted) return icon("speaker.slash.fill");
    return html`<i style=${`height:${one.volume ?? 0}%`}></i>${one.volume === undefined ? icon("speaker.wave.2.fill") : html`<b>${one.volume}</b>`}`;
  };
  return {
    ...picture,
    body: html`<div class="pad" style=${pad}><div class="row"><div class="nm sp">${title}</div>${joins && !w ? html`<div class="sub">Tap to join</div>` : nothing}</div>
      <div class="cs">${shown.map((one) => {
        const short = shorter(one.name, room, full, /\b(speakers?|room|homepod|sonos)\b/gi);
        const name = /\p{L}{2}/u.test(short) ? short : one.name;
        const size = sizeFor(name, room, full, w ? 9 : 10);
        return html`<div class=${`cc${one.on ? " o" : ""}`}><div class="cb">${inside(one)}</div><div class="sub" style=${`color:#fff;font-size:${size}px`}>${wholeWords(name, room, size)}</div></div>`;
      })}${more > 0 ? html`<div class="cc o"><div class="cb"><b>+${more}</b></div><div class="sub" style="color:#fff">more</div></div>` : nothing}</div></div>`,
  };
};

// ── volume and channel, as on the remote ─────────────────────────────────

const tvrockers: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const z = w ? 14 : 19;
  const loud = t.role("speaker")[0] ?? t.entity;
  const s = t.sample ? { ...SAMPLE, volume: 34 } : soundOf(loud);
  const gone = !t.sample && isGone(t.entity);
  const channels = t.sample || t.entity?.entity_id.startsWith("remote.") === true || t.role("remote").length > 0 || can(t.entity, NEXT_TRACK);
  // A player that is on and takes no volume has the channel alone.
  const loudness = !channels || !s.on || t.entity?.entity_id.startsWith("remote.") === true || t.role("speaker").length > 0 || t.role("remote").length > 0 || (numberOf(loud, "supported_features") ?? VOLUME) & VOLUME;
  const volume = gone ? "Offline" : s.muted ? "Mute" : s.on && s.volume !== undefined ? String(s.volume) : "Vol";
  const room = (b.w - (w ? 16 : 22) - (channels && loudness ? (w ? 7 : 9) : 0)) / (channels && loudness ? 2 : 1) - 5;
  const awake = s.on || (t.entity?.entity_id.startsWith("remote.") === true ? t.entity.state === "on" : soundOf(t.entity).on);
  const rocker = (up: string, words: string, down: string) => html`<div><div>${t.symbol(up, z)}</div><em style=${`font-size:${sizeFor(words, room, 12, 6)}px`}>${words}</em><div>${t.symbol(down, z)}</div></div>`;
  return {
    vars: `--c:${t.face.color}`,
    cls: gone ? "gone" : !t.sample && !awake ? "rest" : "",
    body: html`<div class="pad" style=${`padding:${w ? 8 : 11}px`}><div class="rr">${loudness ? rocker("plus", volume, "minus") : nothing}${channels ? rocker("chevron.up", "Ch", "chevron.down") : nothing}</div></div>`,
  };
};

// ── what the TV shows ────────────────────────────────────────────────────

/** The words of an input's name, in the order they count: an Apple TV is no antenna. */
const INPUTS: readonly (readonly [RegExp, string])[] = [
  [/\b(streaming|stream|(apple|google|android|fire) ?tv|chromecast|roku|shield|netflix|youtube|plex|disney|hulu)\b/i, "play.fill"],
  [/\b(games?|gaming|console|playstation|ps ?[345]|xbox|nintendo|switch|wii|steam)\b/i, "gamecontroller.fill"],
  [/\b(pc|computer|laptop|desktop|mac|macbook|notebook)\b/i, "desktopcomputer"],
  [/\b(music|spotify|bluetooth|airplay|phono|turntable|aux|cd|radio|tidal)\b/i, "music.note"],
  [/\b(blu[- ]?ray|dvd|bd)\b/i, "opticaldisc.fill"],
  [/\b(hdmi|usb|component|composite|av|display ?port|vga|optical|line in|input) ?\d*\b/i, "cable.connector"],
  [/\b(tv|antenna|tuner|dtv|atv|cable|satellite)\b/i, "dot.radiowaves.left.and.right"],
];
/** An input's symbol, by the words of its name; every other one is an app. */
export const inputIcon = (name: string): string => INPUTS.find(([word]) => word.test(name))?.[1] ?? "play.rectangle.fill";

const inputs: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = soundOf(t.entity);
  const picked = t.option("inputs");
  const names = Array.isArray(picked) && picked.length > 0 ? picked.map(String) : listOf(t.entity, "source_list");
  const list = (t.sample ? ["Streaming", "Console", "Computer", "Live TV"] : [...new Set(names)]).slice(0, 4);
  const now = t.sample ? "Streaming" : s.on ? [textOf(t.entity, "source"), textOf(t.entity, "app_name")].find((one) => one !== undefined && list.includes(one)) : undefined;
  const picture = { vars: `--c:${t.face.color}`, cls: !t.sample && s.gone ? "gone" : "" };
  if (list.length === 0) {
    // Home Assistant has the list only while the TV is on.
    const words = s.gone ? "Offline" : s.on ? "It has no inputs" : w ? "Turn it on first" : "Turn it on to see its inputs";
    return { ...picture, body: html`<div class="pad"><div class="well">${t.symbol("tv.fill", w ? 15 : 19)}</div><div class="end">${tightLine("nm", t.name, b.w - (w ? 20 : 28), w ? 13 : 14.5)}${w ? line("sub", words, b.w - 20, 11.5) : html`<div class="sub" style="white-space:normal">${words}</div>`}</div></div>` };
  }
  const pad = w ? 7 : 10;
  const gap = w ? 5 : 8;
  const cols = list.length === 1 ? 1 : 2;
  const small = b.h < (w ? 100 : 130);
  // The third of three has the whole of its row.
  const roomOf = (i: number) => (list.length === 3 && i === 2 ? b.w - pad * 2 : (b.w - pad * 2 - gap * (cols - 1)) / cols) - (w ? (small ? 4 : 6) : 10);
  const keys = list.map((name, i) => ({ name, ...keyLines(name, roomOf(i), w ? 11.5 : 12.5, w ? (small ? 8.4 : 10) : 11, w && small ? 9 : 11, w ? 6.05 : 8) }));
  // One size for all, but for a name that needs a smaller one still.
  const size = Math.max(9, Math.min(...keys.map((key) => key.size)));
  return {
    ...picture,
    body: html`<div class="pad" style=${`padding:${pad}px`}><div class="g4" style=${`grid-template-columns:repeat(${cols},minmax(0,1fr))`}>${keys.map((key) => html`<div class=${key.name === now ? "o" : ""}>${t.symbol(inputIcon(key.name), w ? (small ? (key.lines.length > 1 ? 12 : 14) : 16) : small && key.lines.length > 1 ? 18 : 23)}<div>${key.lines.map((one) => html`<div class="sub" style=${`font-size:${Math.min(size, key.size).toFixed(1)}px;line-height:1.12`}>${one}</div>`)}</div></div>`)}</div></div>`,
  };
};

const STYLES = `
.k-record,.wx .k-record,.solid .k-record{background:linear-gradient(#2b2320,#171314)}
.k-record .dk{position:absolute;left:50%;border-radius:50%;background:repeating-radial-gradient(circle,#101012 0 1.5px,#1d1d20 1.5px 3px);box-shadow:0 10px 24px #000a}
.k-record .lb{position:absolute;inset:31%;border-radius:50%;overflow:hidden}.k-record .lb>*:not(.ic){display:block;width:100%;height:100%;object-fit:cover}
.k-record .lb u{background:radial-gradient(circle,transparent 0 62%,#00000038 63% 66%,transparent 67%),linear-gradient(145deg,color-mix(in srgb,var(--c) 88%,#fff),color-mix(in srgb,var(--c) 70%,#000))}
.k-record .lb u.no{background:radial-gradient(circle,transparent 0 62%,#00000038 63% 66%,transparent 67%),#4a423d}
.k-record .lb:after{content:"";position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px;border-radius:50%;background:#151316}
.k-record .sh{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 20deg,transparent 0 8%,#ffffff24 14%,transparent 21% 55%,#ffffff1c 62%,transparent 70%)}
.k-record .arm{position:absolute;top:7px;width:4px;height:47%;border-radius:3px;background:linear-gradient(#e6e6ea,#90939c);transform-origin:50% 5px;transform:rotate(4deg);box-shadow:0 3px 6px #0009}.k-record.on .arm{transform:rotate(24deg)}
.k-record .arm:after{content:"";position:absolute;left:-4px;top:-3px;width:12px;height:12px;border-radius:50%;background:#c9cbd2}
.k-record .foot{position:absolute;left:0;right:0;bottom:0;height:80px;background:linear-gradient(transparent,#000000a8)}
.k-knob .kb{position:relative;margin:0 auto;flex:none}.k-knob .dl{display:block;overflow:visible}.k-knob .md{position:absolute;inset:0;display:grid;place-items:center}
.k-speakers .cs{flex:1;display:flex;gap:8px;min-height:0;margin-top:10px}.wx .k-speakers .cs{gap:5px;margin-top:6px}
.k-speakers .cc{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:5px;text-align:center}.wx .k-speakers .cc{gap:3px}.k-speakers .cc .sub{flex:none;line-height:16px}.wx .k-speakers .cc .sub{line-height:15px}.k-speakers .cc:not(.o){opacity:.6}
.k-speakers .cb{flex:1;position:relative;border-radius:14px;overflow:hidden;background:#ffffff14}.k-speakers .cb i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#3fc0b2,#1f7a72)}
.k-speakers .cb b{position:absolute;left:0;right:0;bottom:9px;font-size:13px;font-weight:600;display:grid;place-items:center}.wx .k-speakers .cb b{bottom:6px;font-size:12px}.k-speakers .cb b.q,.wx .k-speakers .cb b.q{font-size:11.5px}
.k-tvrockers .rr{flex:1;display:flex;gap:9px;min-height:0}.wx .k-tvrockers .rr{gap:7px}.k-tvrockers.rest .rr{opacity:.6}
.k-tvrockers .rr>div{flex:1;border-radius:99px;background:linear-gradient(#4b4e57,#2a2c32);box-shadow:0 3px 8px #0006,inset 0 1px 0 #ffffff45;display:flex;flex-direction:column;overflow:hidden}
.k-tvrockers .rr>div>div{flex:1;display:grid;place-items:center}.k-tvrockers em{font-style:normal;font-size:12px;font-weight:600;color:#ffffffa0;text-align:center}
.k-inputs .g4{flex:1;min-height:0;display:grid;grid-auto-rows:minmax(0,1fr);gap:8px}.wx .k-inputs .g4{gap:5px}
.k-inputs .g4>div{border-radius:15px;background:#ffffff17;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;min-width:0}.wx .k-inputs .g4>div{gap:3px;border-radius:11px}
.k-inputs .g4>div>div{max-width:100%;padding:0 2px}.wx .k-inputs .g4>div>div{padding:0 .5px}.k-inputs .g4>:last-child:nth-child(3){grid-column:span 2}.k-inputs .g4 .sub{color:#fff;font-weight:600}.k-inputs .g4>.o{background:#fff;color:#15171b}.k-inputs .g4>.o .sub{color:#15171b}`;

export const soundFamily: LiveFamily = { stills: { record, knob, speakers, tvrockers, inputs }, styles: STYLES };
