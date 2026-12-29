// The stills of the TV, its arrows and its apps. The mock's drawings are in
// 50-tv-vacuum-car.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { art, listOf, minuteWords, textOf } from "./art.js";
import { type LiveStill, clamp, grown, isGone, numberOf, rail } from "./kit.js";
import { APPS, scene } from "./media-art.js";
import { isTall, tallTV } from "./tall.js";

const RESTS: ReadonlySet<string> = new Set(["off", "standby"]);

/** What the drawing reads of a TV. */
export interface Screen {
  on: boolean;
  playing: boolean;
  /** Whether it says that it plays or waits, so that a button can. */
  plays: boolean;
  title: string;
  app: string;
  /** Minutes: where it is and how long it is, where the TV says so. */
  at: number | undefined;
  length: number | undefined;
  volume: number | undefined;
  picture: string | undefined;
}

const SAMPLE: Screen = { on: true, playing: true, plays: true, title: "The Long Thaw", app: "Glow", at: 82, length: 124, volume: 34, picture: undefined };

export function screenOf(entity: LiveEntity | undefined, now = Date.now()): Screen {
  const state = entity?.state ?? "";
  const on = !isGone(entity) && !RESTS.has(state);
  const length = numberOf(entity, "media_duration");
  const position = numberOf(entity, "media_position");
  const updated = Date.parse(textOf(entity, "media_position_updated_at") ?? "");
  const since = state === "playing" && Number.isFinite(updated) ? Math.max(0, (now - updated) / 1000) : 0;
  const app = textOf(entity, "app_name") ?? textOf(entity, "source") ?? "";
  const volume = entity?.attributes?.is_volume_muted === true ? 0 : numberOf(entity, "volume_level");
  const picture = textOf(entity, "entity_picture");
  return {
    on,
    playing: state === "playing",
    plays: state === "playing" || state === "paused" || state === "buffering",
    title: textOf(entity, "media_title") ?? textOf(entity, "media_series_title") ?? "",
    app,
    at: length === undefined || length <= 0 || position === undefined ? undefined : clamp(position + since, 0, length) / 60,
    length: length === undefined || length <= 0 ? undefined : length / 60,
    volume: volume === undefined ? undefined : clamp(Math.round(volume * 100), 0, 100),
    picture: picture !== undefined && /^(\/|https:)/.test(picture) ? picture : undefined,
  };
}

/** What is on the screen: its own picture over a drawn scene, which stands
 * where there is none. */
const shown = (s: Screen): TemplateResult => html`${art(scene(0))}${s.picture === undefined ? nothing : html`<img class="im" src=${s.picture} alt="">`}`;

const tvIn: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = t.sample ? SAMPLE : screenOf(t.entity);
  const gone = !t.sample && isGone(t.entity);
  const picture = { vars: "--c:#8fa3c4", cls: `${s.on ? "on" : "off"}${gone ? " gone" : ""}` };
  const left = s.at === undefined || s.length === undefined ? "" : `${minuteWords(s.length - s.at)} left`;
  const title = s.title !== "" ? s.title : s.app !== "" ? s.app : "On";
  const app = title === s.app ? "" : s.app;
  const from = [app, left].filter((one) => one !== "").join(", ");
  const resting = gone ? "Offline" : "Off";
  const power = html`<div class="btn" style=${b.low ? "" : "margin-left:auto"}>${t.symbol("power", w ? 16 : 19)}</div>`;
  const play = s.plays ? html`<div class="btn">${t.symbol(s.playing ? "pause.fill" : "play.fill", w ? 15 : 18)}</div>` : nothing;
  if (isTall(b)) return { ...picture, body: tallTV(t, { ...s, gone, title }, html`<div class="scn">${shown(s)}</div>`) };
  if (b.low) {
    const narrow = b.w < (w ? 150 : 250);
    if (narrow && w && s.on) return { ...picture, body: html`<div class="scn">${shown(s)}</div><div class="shd2"></div><div class="pad" style="justify-content:center;padding:0 10px"><div class="nm ink">${s.app || title}</div>${left === "" ? nothing : html`<div class="sub ink" style="color:#ffffffd9">${left}</div>`}</div>` };
    if (!s.on) return { ...picture, body: html`<div class="gl"></div><div class=${`pad r${narrow ? " na" : ""}`}><div class="th"></div><div class="col sp"><div class="nm">${t.name}</div><div class="sub">${resting}</div></div>${narrow || gone ? nothing : power}</div>` };
    const sub = narrow ? left || s.app || "On" : w ? left || app : from;
    return { ...picture, body: html`<div class=${`pad r${narrow ? " na" : ""}`}><div class="th">${shown(s)}</div><div class="col sp"><div class="nm">${narrow ? t.name : title}</div><div class="sub">${sub || t.name}</div></div>${narrow ? nothing : play}</div>` };
  }
  if (!s.on) return { ...picture, body: html`<div class="gl"></div><div class="pad">${gone ? nothing : power}<div class="end col"><div class="nm">${t.name}</div><div class="sub">${resting}</div></div></div>` };
  const big = b.w > (w ? 150 : 250);
  const thin = b.w < 150;
  const column = clamp(b.h - (w ? (thin ? 54 : 62) : big ? 120 : thin ? 120 : 86), w ? 22 : 34, w ? 60 : 120);
  const volume = s.volume === undefined ? nothing
    : html`<div class="vr" style=${`right:${w ? 10 : big ? 22 : 15}px;top:${w ? 11 : 16}px`}><div style=${`height:${column}px;--y:${s.volume}%`}><i></i></div>${b.h < (w ? 84 : 100) ? nothing : t.symbol(s.volume === 0 ? "speaker.slash.fill" : "speaker.wave.2.fill", w ? 11 : 14)}</div>`;
  const track = s.at !== undefined && s.length !== undefined;
  const words = big ? from : left || app;
  return { ...picture, body: html`<div class="scn">${shown(s)}</div><div class="shd2"></div>${volume}
    <div class=${`pad${track ? " b" : ""}`}>${thin ? nothing : html`<div class="sub ink" style=${`color:#ffffffd9;padding-right:${w ? 20 : 26}px`}>${t.name}</div>`}<div class="end row"><div class="col sp"><div class="nm ink" style=${big ? `font-size:${w ? 16 : 20}px` : thin ? `white-space:normal;margin-right:${w ? 10 : 0}px` : ""}>${title}</div>${words === "" ? nothing : html`<div class="sub ink" style="color:#ffffffd0">${words}</div>`}</div>${big && !w ? play : nothing}</div></div>${track ? rail(s.at! / s.length!) : nothing}` };
};

// ── its arrows ───────────────────────────────────────────────────────────

const WAYS = [["up", -Math.PI / 2, 50, 15.5], ["right", 0, 84.5, 50], ["down", Math.PI / 2, 50, 84.5], ["left", Math.PI, 15.5, 50]] as const;
/** A quarter of the ring, with a gap of the same width all along it. */
function quarter(a: number, R: number, r: number): string {
  const g = 0.034;
  const p = (q: number, o: number) => `${(80 + Math.cos(q) * o).toFixed(2)} ${(80 + Math.sin(q) * o).toFixed(2)}`;
  const [A, B] = [a - Math.PI / 4 + g, a + Math.PI / 4 - g];
  const [A2, B2] = [a - Math.PI / 4 + (g * R) / r, a + Math.PI / 4 - (g * R) / r];
  return `M${p(A, R)}A${R} ${R} 0 0 1 ${p(B, R)}L${p(B2, r)}A${r} ${r} 0 0 0 ${p(A2, r)}z`;
}

/** Larger than its tall size it is drawn as there and made larger as a whole. */
export const tv = grown(361, 252, tvIn);

export const keys: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const player = t.entity?.entity_id.startsWith("media_player.") === true;
  const s: Screen = t.sample ? SAMPLE : player ? screenOf(t.entity) : { ...SAMPLE, on: t.entity?.state !== "off" && !gone };
  const picture = { vars: "--c:#8fa3c4", cls: gone ? "gone" : "" };
  const key = (icon: string, size: number, words = "", style = "") => html`<div class=${`btn${words === "" ? "" : " tx"}`} style=${style}>${t.symbol(icon, size)}${words}</div>`;
  const n0 = w ? 15 : 18;
  const play = s.on && s.playing ? "pause.fill" : "play.fill";
  if (b.low) return { ...picture, body: html`<div class="lowr">${key("chevron.left", n0)}${key("chevron.up", n0)}<div class="btn wh">OK</div>${key("chevron.down", n0)}${key("chevron.right", n0)}${w ? nothing : html`${key("arrow.uturn.backward", n0)}${key("house.fill", 19)}`}</div>` };
  const ring = (n: number) => html`<div class="rg" style=${`width:${n}px;height:${n}px`}>${art(`<svg viewBox="0 0 160 160" width="${n}" height="${n}" aria-hidden="true">${WAYS.map((way) => `<path class="q" d="${quarter(way[1], 79, 28)}"/>`).join("")}<circle cx="80" cy="80" r="25.700"/></svg>`)}${WAYS.map((way) => html`<i style=${`left:${way[2]}%;top:${way[3]}%`}>${t.symbol(`chevron.${way[0]}`, w ? 15 : 19)}</i>`)}<i class="ok">OK</i></div>`;
  if (b.w > b.h * 1.35) {
    const m = w ? 7 : 11;
    const n = Math.min(b.h - m * 2, b.w * 0.6);
    return { ...picture, body: html`<div style=${`position:absolute;inset:${m}px;display:flex;gap:${w ? 9 : 14}px;align-items:center`}>${ring(n)}<div class="col sp" style=${`height:100%;gap:${w ? 6 : 10}px`}>${w
      ? html`<div class="col" style="flex:1;justify-content:space-evenly;align-items:stretch">${key("arrow.uturn.backward", 15)}${key("house.fill", 16)}${key(play, 15)}</div>`
      : html`<div class=${`tvv${s.on ? "" : " dark"}`}>${s.on ? shown(s) : html`<u></u>`}</div><div class="kr">${key("arrow.uturn.backward", 15, "Back")}${key("house.fill", 16, "Home")}${key(play, 17, "", "flex:none")}</div>`}</div></div>` };
  }
  // The ring as large as it goes, Back and Home in the two corners it leaves.
  const B = w ? 34 : 40;
  const m = w ? 5 : 10;
  const cy = (n: number) => (w ? 4 : 9) + n / 2;
  const free = (n: number) => Math.hypot(b.w / 2 - m - B / 2, b.h - m - B / 2 - cy(n)) >= n * 0.494 + B / 2 + (w ? 2 : 3);
  let n = Math.min(b.w - m * 2, b.h - m * 2);
  while (n > 60 && !free(n)) n--;
  const roomy = b.h - n > (w ? 52 : 64);
  const corner = (icon: string, edge: string) => key(icon, n0, "", `position:absolute;${edge}:${m}px;bottom:${m}px;width:${B}px;height:${B}px`);
  return { ...picture, body: html`<div style=${`position:absolute;left:50%;top:${roomy ? m + 2 : cy(n) - n / 2}px;transform:translateX(-50%)`}>${ring(n)}</div>${corner("arrow.uturn.backward", "left")}${corner("house.fill", "right")}` };
};

// ── its apps ─────────────────────────────────────────────────────────────

/** Colors people know some apps by; every other gets one of the drawn six. */
const KNOWN: readonly (readonly [RegExp, string, string])[] = [
  [/netflix/i, "#e5202b", "#8f0c14"], [/youtube/i, "#f04040", "#b01616"], [/disney/i, "#2a5fd0", "#101f66"], [/prime|amazon/i, "#27a4dd", "#0f5a8f"], [/hulu/i, "#2ccf7c", "#0f7a4a"],
  [/\bmax\b|hbo/i, "#5a46e8", "#251a86"], [/plex/i, "#e8a920", "#a86a08"], [/spotify/i, "#2fc765", "#127038"], [/apple/i, "#5b6069", "#26292f"], [/twitch/i, "#9a5cff", "#5420b8"],
];
/** A plug on the back of the TV, or its tuner. */
const INPUT = /^(hdmi|av|tv|live tv|antenna|tuner|usb|component|composite|input|display ?port|dtv|atv)\b/i;

/** The apps to show: the picked ones, else the TV's own list with its inputs
 * last. The one that plays is always there. */
export function appsOf(picked: readonly string[], sources: readonly string[], now: string | undefined, count: number): string[] {
  const all = picked.length > 0 ? [...picked] : [...sources.filter((one) => !INPUT.test(one)), ...sources.filter((one) => INPUT.test(one))];
  const list = all.slice(0, count);
  if (now !== undefined && all.includes(now) && !list.includes(now)) list[list.length - 1] = now;
  return list;
}

export const apps: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const wide = b.w > (w ? 150 : 250);
  const most = wide ? (w ? 4 : b.h > 150 ? 3 : 6) : b.low ? (w ? 2 : 3) : w ? 2 : 3;
  const rows = wide ? (!w && b.h > 150 ? 2 : 1) : b.low ? 1 : 2;
  const picked = t.option("apps");
  const drawn = APPS.map(([name]) => name);
  const sources = listOf(t.entity, "source_list");
  const now = t.sample ? drawn[0] : t.entity !== undefined && !RESTS.has(t.entity.state ?? "") ? textOf(t.entity, "source") : undefined;
  const own = t.sample || (sources.length === 0 && !(Array.isArray(picked) && picked.length > 0));
  const list = appsOf(own ? drawn : Array.isArray(picked) ? picked : [], sources, now, most * rows);
  const cols = Math.min(most, Math.ceil(list.length / rows)) || 1;
  const roomy = !w && !b.low && wide;
  const cell = (b.h - (roomy ? 20 : 10) - (rows - 1) * (roomy ? 8 : 5)) / rows;
  const mark = Math.round(Math.min(((b.w - 10) / cols) * 0.62 / 1.2, Math.max(16, (cell - (w ? 13 : 15)) * 0.6), w ? 28 : 40));
  const card = (name: string) => {
    const i = drawn.indexOf(name);
    const app = own && i >= 0 ? APPS[i] : undefined;
    const known = KNOWN.find(([word]) => word.test(name));
    const some = APPS[[...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) % APPS.length]!;
    const [top, bottom] = INPUT.test(name) ? ["#4a4f59", "#2a2d34"] : app !== undefined ? [app[1], app[2]] : known !== undefined ? [known[1], known[2]] : [some[1], some[2]];
    return html`<div class="it"><div class=${`tqlg${name === now ? " on" : ""}`}><div class="tqcd" style=${`background:linear-gradient(${top},${bottom})`}>${app !== undefined
      ? art(`<svg viewBox="12 5 36 30" height="${mark}" width="${mark * 1.2}" aria-hidden="true">${app[3]}</svg>`)
      : INPUT.test(name) ? html`<div class="lt" style=${`height:${mark}px`}>${t.symbol("tv.fill", mark * 0.8)}</div>` : html`<div class="lt" style=${`height:${mark}px;font-size:${(mark * 0.92).toFixed(1)}px`}>${name.charAt(0).toUpperCase()}</div>`}<span>${name}</span></div></div></div>`;
  };
  return { vars: "--c:#8fa3c4", cls: !t.sample && isGone(t.entity) ? "gone" : "", body: html`<div class=${`g${roomy ? " rm" : ""}`} style=${`grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${rows},minmax(0,1fr))`}>${list.map(card)}</div>` };
};

export const TV_STYLES = `
.scene{display:block;width:100%;height:100%}.im{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.k-tv .scn{position:absolute;inset:0}.k-tv .shd2{position:absolute;inset:0;background:linear-gradient(270deg,#00000073,#0000 26%),linear-gradient(#0008,#0000 38%),linear-gradient(transparent 34%,#000000c4 88%)}
.k-tv.off{background:linear-gradient(155deg,#1b1c21,#0a0a0c 55%,#050506)!important;box-shadow:inset 0 0 0 1px #ffffff1c,inset 0 1px 0 #ffffff1f}.k-tv .gl{position:absolute;inset:0;background:linear-gradient(112deg,transparent 34%,#ffffff0b 34.3%,#ffffff05 52%,transparent 52.3%,transparent 58%,#ffffff07 58.3%,#ffffff03 64%,transparent 64.3%)}
.k-tv .rail{background:linear-gradient(90deg,#fff var(--x),#ffffff4a var(--x))}
.k-tv .pad.b{padding-bottom:23px}.wx .k-tv .pad.b{padding-bottom:15px}
.k-tv .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 9px 0 6px}.wx .k-tv .pad.r{gap:8px;padding:0 6px 0 5px}
.k-tv .th{width:76px;height:43px;border-radius:14px;overflow:hidden;flex:none;position:relative;box-shadow:0 0 0 1px #ffffff1c}.k-tv .na .th{width:52px}.k-tv .pad.na{gap:10px}.wx .k-tv .th{width:41px;height:35px;border-radius:11px}.k-tv.off .th{background:linear-gradient(140deg,#2a2b31,#0b0b0d 60%)}
.k-tv .btn{backdrop-filter:blur(10px)}
.k-tv .vr{position:absolute;display:grid;justify-items:center;gap:7px;filter:drop-shadow(0 1px 2px #0008)}.wx .k-tv .vr{gap:4px}.k-tv .vr div{width:4px;border-radius:2px;background:linear-gradient(0deg,#fff var(--y),#ffffff4a var(--y));position:relative}.wx .k-tv .vr div{width:3px}.k-tv .vr i{position:absolute;left:50%;bottom:var(--y);width:10px;height:10px;margin:-5px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #0009}.wx .k-tv .vr i{width:8px;height:8px;margin:-4px}
.k-keys .rg{position:relative;flex:none}.k-keys .btn.wh,.k-cabin .btn.wh{background:#fff;color:#111}.k-keys .rg .q{fill:#ffffff24}.k-keys .rg circle{fill:#fff}.k-keys .rg i{position:absolute;transform:translate(-50%,-50%);font-style:normal}.k-keys .rg .ok{left:50%;top:50%;color:#111;font-weight:700;font-size:16px}.wx .k-keys .rg .ok{font-size:13px}
.k-keys .tvv{position:relative;overflow:hidden;background:#000;border-radius:13px;flex:1;min-height:0;box-shadow:0 0 0 1px #ffffff26}.k-keys .tvv>.scene{position:absolute;inset:0}.k-keys .tvv.dark{background:linear-gradient(150deg,#1d1e23,#08080a 60%)}.k-keys .tvv.dark u{position:absolute;inset:0;background:linear-gradient(112deg,transparent 40%,#ffffff0d 40.5%,#ffffff05 60%,transparent 60.5%)}
.k-keys .kr{display:flex;gap:7px}.k-keys .kr .btn{flex:1}.k-keys .btn.tx{display:flex;align-items:center;justify-content:center;gap:6px}.k-keys .lowr{display:flex;align-items:center;gap:6px;position:absolute;inset:0;padding:0 8px}.k-keys .lowr .btn{flex:1;min-width:0;border-radius:14px}.wx .k-keys .lowr{gap:4px;padding:0 5px}.wx .k-keys .lowr .btn{border-radius:11px}
.tqcd{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#fff}.tqcd svg{display:block}.tqcd span{font-size:12px;line-height:15px;font-weight:600;letter-spacing:-.02em;white-space:nowrap;text-shadow:0 1px 2px #0005;max-width:calc(100% - 6px);overflow:hidden;text-overflow:ellipsis}.wx .tqcd span{font-size:11px;line-height:13px}.tqcd .lt{display:grid;place-items:center;line-height:1;font-weight:700;letter-spacing:-.03em}
.k-apps .g{position:absolute;inset:0;padding:5px;display:grid;gap:5px}.k-apps .g.rm{padding:10px;gap:8px}.wx .k-apps .g{padding:5px;gap:4px}.k-apps .it{min-width:0;min-height:0;position:relative}.k-apps .tqlg{height:100%;border-radius:17px;overflow:hidden;position:relative}.k-apps .g.rm .tqlg{border-radius:14px}.wx .k-apps .tqlg{border-radius:12px}.k-apps .tqlg:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff26}.k-apps .tqlg.on:after{box-shadow:inset 0 0 0 2.5px #fff}`;
