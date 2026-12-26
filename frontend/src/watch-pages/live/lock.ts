// The stills of a lock, a garage door or a gate, and of the alarm. The mock's
// drawings are in 02-lock.js and 60-scenes-alarm-timer.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { art, changedAt, clockWords, fitting, heard, lg, listOf } from "./art.js";
import { type LiveDraw, type LiveStill, clamp, isGone, numberOf } from "./kit.js";

// ── locks, garage doors, gates: opening takes a slide, closing is a tap ──

interface DoorWords { shut: string; open: string; slide: string; tap: string; shutIcon: string; openIcon: string; opening: string; closing: string }
const DOORS: Readonly<Record<string, DoorWords>> = {
  lock: { shut: "Locked", open: "Unlocked", slide: "Slide to unlock", tap: "Tap to lock", shutIcon: "lock.fill", openIcon: "lock.open.fill", opening: "Unlocking", closing: "Locking" },
  garage: { shut: "Closed", open: "Open", slide: "Slide to open", tap: "Tap to close", shutIcon: "door.garage.closed", openIcon: "door.garage.open", opening: "Opening", closing: "Closing" },
  gate: { shut: "Closed", open: "Open", slide: "Slide to open", tap: "Tap to close", shutIcon: "door.french.closed", openIcon: "door.left.hand.open", opening: "Opening", closing: "Closing" },
};
/** Open, or on the way there; and on its way either way. */
const OPEN: ReadonlySet<string> = new Set(["unlocked", "unlocking", "open", "opening"]);
const MOVES: ReadonlySet<string> = new Set(["unlocking", "locking", "opening", "closing"]);

export interface Door {
  open: boolean;
  busy: boolean;
  /** Something is wrong: jammed, or shut with the door standing open. */
  warn: boolean;
  gone: boolean;
  words: string;
  /** The same in less room. */
  short: string[];
}

export function doorOf(state: string | undefined, type: string, standsOpen: boolean): Door {
  const q = DOORS[type] ?? DOORS.lock!;
  const gone = state === undefined || state === "unavailable" || state === "unknown";
  const open = OPEN.has(state ?? "");
  const busy = MOVES.has(state ?? "");
  const jammed = state === "jammed";
  const ajar = !open && !busy && !jammed && !gone && standsOpen;
  const words = gone ? "Offline" : jammed ? "Jammed" : busy ? (open ? q.opening : q.closing) : open ? q.open : ajar ? `${q.shut}, door open` : q.shut;
  return { open, busy, warn: jammed || ajar, gone, words, short: ajar ? ["Door open", "Ajar"] : [] };
}

/** What a finger slides: the knob on its track, and the words beside it. */
const knob = (t: LiveDraw, icon: string, size: number) => html`<div class="run"></div><div class="knob">${t.symbol(icon, size)}</div>`;
const chevrons = (t: LiveDraw, size: number) => html`${t.symbol("chevron.compact.right", size)}${t.symbol("chevron.compact.right", size)}`;

export const lock: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const type = String(t.option("type") ?? "lock");
  const q = DOORS[type] ?? DOORS.lock!;
  const s = t.sample ? doorOf("locked", type, false) : doorOf(t.entity?.state, type, heard(t, "door")?.state === "on");
  const tap = t.option("how") === "tap";
  const icon = s.open ? q.openIcon : q.shutIcon;
  const picture = {
    vars: `--c:${s.gone ? "#8e8e93" : s.open || s.warn ? "#ff9f0a" : "#30c55a"};--k:${s.open ? 1 : 0}`,
    cls: `${s.open ? "open" : ""}${s.busy ? " busy" : ""}${tap ? " plain" : ""}${s.gone ? " gone" : ""}`,
  };
  const words = (room: number) => html`<div class="col"><div class="nm">${t.name}</div><div class=${`sub${s.warn ? " warn" : ""}`}>${fitting(room, w ? 11.5 : 12.5, s.words, ...s.short)}</div></div>`;
  const pad = w ? 20 : 28;
  if (tap) return { ...picture, body: html`<div class="pad" style=${b.low ? `flex-direction:row;align-items:center;gap:${w ? 8 : 11}px;padding:0 ${w ? 8 : 12}px` : ""}><div class="well on">${t.symbol(icon, w ? 15 : 19)}</div>${b.low ? words(b.w - (w ? 53 : 73)) : html`<div class="end">${words(b.w - pad)}</div>`}</div>` };
  const size = w ? 13 : 17;
  // Its name and the track under it need 96 points on an iPhone.
  if (b.low || (!w && b.h < 96)) {
    const hint = b.w > 280 ? html`<div class="hint">${s.open ? q.tap : html`${q.slide}${chevrons(t, size)}`}</div>` : s.open || b.w < (w ? 120 : 150) ? nothing : html`<div class="hint">${chevrons(t, size)}</div>`;
    return { ...picture, body: html`<div class="trk" style=${`--th:${b.h.toFixed(1)}px`}><div class="tx">${words(b.w - b.h - 21 - (b.w > 280 ? 130 : w ? 30 : 38))}${s.gone ? nothing : hint}</div>${knob(t, icon, w ? 17 : 21)}</div>` };
  }
  const h = w ? 36 : 50;
  const m = w ? 7 : 10;
  return { ...picture, body: html`<div class="pad">${b.h < (w ? 84 : 112) ? html`<div class="nm">${t.name}</div>` : words(b.w - pad)}</div><div class="trk cup" style=${`--th:${h}px;left:${m}px;right:${m}px;bottom:${m}px`}>${s.open || s.gone ? nothing : html`<div class="chv">${chevrons(t, size)}</div>`}${knob(t, icon, w ? 16 : 20)}</div>` };
};

// ── the alarm: on in one tap, off by a slide ─────────────────────────────

const WAYS = [
  { mode: "home", name: "Home", icon: "house.fill", feature: 1 },
  { mode: "away", name: "Away", icon: "figure.walk.departure", feature: 2 },
  { mode: "night", name: "Night", icon: "moon.fill", feature: 4 },
] as const;
type Way = (typeof WAYS)[number];

export interface Alarm {
  state: "off" | "wait" | "on" | "ring";
  gone: boolean;
  /** How it is on: Home, Away, Night. */
  way: string;
  icon: string;
  /** Seconds left to leave, of how many, where that is known. */
  left: number | undefined;
  all: number;
  /** What is left of the time to leave, 1 to 0: 0 when it is over and Home
   * Assistant has not said so yet. Undefined where it is not known. */
  share: number | undefined;
  since: Date | undefined;
  /** What set it off. */
  what: string | undefined;
  /** What it can be turned on to. */
  ways: readonly Way[];
}

/** The alarm as Home Assistant has it. `leave` is the option Time to leave, and
 * `names` the sensors that are on now. */
export function alarmOf(entity: LiveEntity | undefined, leave: number | undefined, names: readonly string[], now = Date.now()): Alarm {
  const state = entity?.state ?? "";
  const features = numberOf(entity, "supported_features");
  const can = WAYS.filter((way) => features === undefined || (features & way.feature) !== 0);
  const changed = changedAt(entity);
  const armed = state.startsWith("armed_") ? state.slice(6) : undefined;
  const way = WAYS.find((one) => one.mode === armed);
  const all = numberOf(entity, "delay") ?? numberOf(entity, "arming_time") ?? leave;
  const left = all === undefined || changed === undefined ? undefined : Math.ceil(all - (now - changed.getTime()) / 1000);
  const wait = state === "arming";
  const ring = state === "triggered";
  return {
    state: ring ? "ring" : wait ? "wait" : armed !== undefined || state === "pending" ? "on" : "off",
    gone: isGone(entity),
    way: way?.name ?? (armed === "vacation" ? "Vacation" : state === "pending" ? "Coming in" : "On"),
    icon: way?.icon ?? "shield.fill",
    left: wait && left !== undefined && left > 0 ? Math.min(left, Math.ceil(all!)) : undefined,
    all: Math.max(1, all ?? 30),
    share: wait && left !== undefined ? clamp(left / Math.max(1, all!), 0, 1) : undefined,
    since: changed,
    what: ring ? names[0] : undefined,
    ways: can.length === 0 ? WAYS : can,
  };
}

/** Alarmo names what set it off, by entity id; else what stands open now. */
function culprits(t: LiveDraw): string[] {
  const raw = t.entity?.attributes?.open_sensors;
  const ids = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? Object.keys(raw) : listOf(t.entity, "open_sensors");
  const named = ids.map((id) => t.state(id)).filter((one) => one !== undefined);
  return (named.length > 0 ? named : t.role("sensors").filter((one) => one.state === "on")).map(t.nameOf);
}

const SHIELD = "M50 4c12 9 25 13 40 13v32c0 25-17 40-40 49C27 89 10 74 10 49V17c15 0 28-4 40-13z";
const shield = (size: number): TemplateResult => html`<div class="shd0" style=${`width:${size}px;height:${size}px`}>${art(`<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><defs>${lg("ash1", [0, "#fff", 0.34], [1, "#fff", 0.1])}</defs><path d="${SHIELD}" class="s1"/><path d="${SHIELD}" class="s2" transform="translate(50 50) scale(.8) translate(-50 -50)"/></svg>`)}</div>`;

const PLAIN: Alarm = { state: "off", gone: false, way: "", icon: "shield.fill", left: undefined, all: 30, share: undefined, since: undefined, what: undefined, ways: WAYS };

export const alarm: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const leave = t.option("leave");
  const s = t.sample ? PLAIN : alarmOf(t.entity, typeof leave === "number" ? leave : undefined, culprits(t));
  const tap = t.option("how") === "tap";
  const ring = s.state === "ring";
  const sm = b.w < (w ? 150 : 250);
  const size = w ? 13 : 17;
  const picture = {
    vars: `--c:${ring ? "#e0231f" : s.state === "wait" ? "#ffb340" : "#3f66dd"};--k:0`,
    cls: `${ring ? "ring" : s.state === "on" ? "arm" : s.state}${s.gone ? " gone" : ""}`,
  };
  const bright = ring ? "color:#fff" : "color:#fffc";
  if (ring || s.state === "on") {
    const icon = ring ? "bell.fill" : s.icon;
    const called = ring && t.name === t.face.name ? "It is ringing" : t.name;
    const opened = s.what === undefined ? called : `${s.what} opened`;
    const off = html`<div class="btn w" style=${`padding:0 ${w ? 12 : 16}px`}>${ring ? "Stop" : "Turn off"}</div>`;
    if (b.low) {
      const words = html`<div class="col sp"><div class="nm">${ring ? "Alarm!" : t.name}</div><div class="sub" style=${bright}>${ring ? (b.w > 280 && s.what !== undefined ? fitting(b.w - 194, 12.5, `${opened}, ${t.name}`, opened) : s.what ?? called) : s.way}</div></div>`;
      if (tap) return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 12}px;padding:0 ${w ? 7 : 9}px 0 ${w ? 10 : 15}px`}>${t.symbol(icon, w ? 18 : 23)}${words}${b.w < (w ? 120 : 200) ? nothing : off}</div>` };
      const hint = b.w > 280 ? html`<div class="hint">${ring ? "Slide to stop" : "Slide to turn off"}${chevrons(t, size)}</div>` : b.w < (w ? 120 : 150) ? nothing : html`<div class="hint">${chevrons(t, size)}</div>`;
      return { ...picture, body: html`<div class="trk" style=${`--th:${b.h.toFixed(1)}px`}><div class="tx">${words}${hint}</div>${knob(t, icon, w ? 16 : 21)}</div>` };
    }
    const h = w ? 36 : 50;
    const m = w ? 6 : 10;
    const roomy = b.h > (w ? 100 : 140);
    const head = roomy
      ? html`<div class="val ink" style=${ring && !w ? "font-size:28px" : ""}>${ring ? "Alarm!" : s.way}</div><div class="sub ink" style=${`${bright};margin-top:2px`}>${ring ? (sm || s.what === undefined ? opened : `${opened}, ${t.name}`) : `${t.name}${s.since === undefined ? " is on" : `, on since ${clockWords(s.since)}`}`}</div>${ring && sm && !w && s.what !== undefined ? html`<div class="sub ink" style="color:#fffc">${t.name}</div>` : nothing}`
      : html`<div class="nm ink">${ring ? "Alarm!" : t.name}</div>${b.h < (w ? 70 : 112) ? nothing : html`<div class="sub ink" style=${bright}>${ring ? s.what ?? called : s.way === "On" ? "On" : s.way === "Coming in" ? s.way : `${s.way} is on`}</div>`}`;
    const slide = tap
      ? html`<div class="btn w" style=${`position:absolute;left:${m}px;right:${m}px;bottom:${m}px`}>${ring ? "Stop" : "Turn off"}</div>`
      : html`<div class="trk cup" style=${`--th:${h}px;left:${m}px;right:${m}px;bottom:${m}px`}><div class="tx" style=${`left:calc(var(--th) + ${sm && !w ? 0 : 4}px);right:${sm && !w ? 10 : 14}px`}><div class="hint" style=${w && sm ? "" : "margin-left:4px;flex:1;justify-content:space-between"}>${w && sm ? chevrons(t, size) : html`<span>${ring ? "Slide to stop" : sm ? "Turn off" : "Slide to turn off"}</span><span style="display:flex">${sm && ring && !w ? t.symbol("chevron.compact.right", 14) : chevrons(t, size)}</span>`}</div></div>${knob(t, icon, w ? 16 : 20)}</div>`;
    return { ...picture, body: html`${roomy ? html`<div class="bgs">${shield(w ? 90 : 126)}</div>` : nothing}<div class="pad" style=${w && !roomy ? "padding-top:5px" : ""}>${head}</div>${slide}` };
  }
  if (s.state === "wait") {
    const part = (s.share ?? 1) * 100;
    const circle = (d: number, inside: unknown) => html`<div class="cr" style=${`width:${d}px;height:${d}px`}>${art(`<svg viewBox="0 0 100 100" width="${d}" height="${d}" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="100 200" stroke-dashoffset="${(100 - part).toFixed(1)}"/></svg>`)}${inside}</div>`;
    const leaving = s.left === undefined ? "Leaving" : `Leaving in ${s.left} s`;
    const walk = (n: number) => t.symbol("figure.walk.departure", n);
    if (b.low) return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 12}px;padding:0 ${w ? 7 : 9}px`}>${circle(w ? 32 : 40, walk(w ? 13 : 17))}<div class="col sp"><div class="nm">${w ? "Leaving" : leaving}</div><div class="sub">${w && s.left !== undefined ? `in ${s.left} s` : t.name}</div></div>${b.w < (w ? 150 : 200) ? nothing : html`<div class="btn" style=${`padding:0 ${w ? 11 : 16}px`}>Cancel</div>`}</div>` };
    if (sm) return { ...picture, body: html`<div class="pad" style=${`align-items:center;justify-content:center;gap:${w ? 5 : 9}px;padding:6px`}>${circle(Math.min(b.h - (w ? 32 : 44), w ? 56 : 92), s.left === undefined ? walk(w ? 22 : 34) : html`<div class="val">${s.left}</div>`)}<div class="sub" style="color:#fffc">Tap to cancel</div></div>` };
    return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 11 : 18}px;padding:0 ${w ? 10 : 16}px`}>${circle(Math.min(b.h - (w ? 22 : 32), w ? 88 : 122), s.left === undefined ? walk(w ? 34 : 46) : html`<div class=${w ? "val" : "big"}>${s.left}</div>`)}<div class="col sp"><div class="nm">${leaving}</div>${w ? nothing : html`<div class="sub">Then Away turns on</div>`}<div class="btn" style=${`margin-top:${w ? 8 : 14}px;align-self:flex-start;padding:0 ${w ? 14 : 20}px`}>Cancel</div></div></div>` };
  }
  const head = (words = "Off") => html`<div class="col sp"><div class="nm">${t.name}</div><div class="sub">${s.gone ? "Offline" : words}</div></div>`;
  const keys = (height: string, icon: number, name: string) => html`${s.ways.map((way) => html`<div class="mb" style=${height}>${t.symbol(way.icon, icon)}<div class="nm" style=${name}>${way.name}</div></div>`)}`;
  // Low: the words Home, Away, Night on the iPhone; one button on the watch,
  // that asks which.
  if (b.low) {
    const mark = b.w < (w ? 90 : 120) ? nothing : shield(w ? 28 : 36);
    const rest = s.gone || sm ? head()
      : w ? html`${head()}<div class="btn" style="padding:0 13px">Turn on</div>`
        : html`<div class="col sp"><div class="nm">${t.name} <span class="sub" style="font-size:12.5px;margin-left:2px">Off</span></div><div class="sub">Tap to turn on</div></div><div class="pls">${s.ways.map((way) => html`<div class="btn">${way.name}</div>`)}</div>`;
    return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 10}px;padding:0 ${w ? 6 : 8}px 0 ${w ? 8 : 9}px`}>${mark}${rest}</div>` };
  }
  const columns = `grid-template-columns:repeat(${s.ways.length},1fr)`;
  if (sm) {
    return { ...picture, body: w
      ? html`<div class="pad">${shield(30)}<div class="end">${head("Tap to turn on")}</div></div>`
      : html`<div class="pad">${head("Off, tap to turn on")}${s.gone ? nothing : html`<div class="end md" style=${`margin:0 -5px -4px;gap:6px;${columns}`}>${keys("height:58px;gap:4px", 20, "font-size:13px")}</div>`}</div>` };
  }
  return { ...picture, body: html`<div class="pad"><div class="row">${b.h > (w ? 100 : 130) ? shield(w ? 28 : 36) : nothing}${w && b.h < 100 ? html`<div class="nm sp">${t.name}</div><div class="sub">${s.gone ? "Offline" : "Off"}</div>` : head("Off, tap one to turn it on")}</div>${s.gone ? nothing : html`<div class="end md" style=${`margin-left:${w ? -3 : -4}px;margin-right:${w ? -3 : -4}px;${columns}`}>${keys("", w ? 18 : 23, "")}</div>`}</div>` };
};

export const LOCK_STYLES = `
.k-lock.open{background:linear-gradient(155deg,#ff9f0a5e,#ff9f0a2e)}.wx .k-lock.open,.solid .k-lock.open{background:linear-gradient(155deg,#6b4614,#3a2a13)}
.k-lock .trk{position:absolute;left:0;right:0;bottom:0;height:var(--th)}
.k-lock .knob{position:absolute;top:5px;bottom:5px;aspect-ratio:1;left:calc(5px + var(--k)*(100% - var(--th)));border-radius:50%;background:#fff;color:color-mix(in srgb,var(--c) 82%,#000);display:grid;place-items:center;box-shadow:0 2px 8px #0006}
.k-lock .run{position:absolute;left:5px;top:5px;bottom:5px;width:calc(var(--k)*(100% - var(--th)) + var(--th) - 10px);border-radius:99px;background:linear-gradient(90deg,transparent,#ffffff30);opacity:min(1,calc(var(--k)*3))}
.k-lock .tx{position:absolute;top:0;bottom:0;left:calc(var(--th) + 5px);right:16px;display:flex;align-items:center;gap:8px}.k-lock.open .tx{left:20px;right:calc(var(--th) + 8px)}
.k-lock .hint{margin-left:auto;font-size:13px;font-weight:600;white-space:nowrap;display:flex;align-items:center;gap:1px;color:#ffffffb0}.k-lock .hint svg{animation:lk 1.8s infinite}.k-lock .hint svg+svg{animation-delay:.18s;margin-left:-4px}@keyframes lk{0%,60%,100%{opacity:.35}25%{opacity:1}}
.k-lock .cup{background:#00000045;border-radius:99px;box-shadow:inset 0 0 0 1px #ffffff14}
.k-lock .chv{position:absolute;right:14px;top:0;bottom:0;display:flex;align-items:center;color:#ffffffa0}.k-lock .chv svg{animation:lk 1.8s infinite}.k-lock .chv svg+svg{animation-delay:.18s;margin-left:-5px}
.k-lock.busy .knob svg{animation:lkb .5s infinite alternate}@keyframes lkb{to{opacity:.25}}.k-lock .warn{color:#ffb340}
.k-alarm.arm,.wx .k-alarm.arm{background:linear-gradient(160deg,#3c5fc9,#1c2c6e)}.k-alarm.ring,.wx .k-alarm.ring{background:linear-gradient(160deg,#ff4a3d,#b80f1f)}
.k-alarm .shd0{position:relative;display:grid;place-items:center;flex:none}.k-alarm .shd0 svg{position:absolute;inset:0}.k-alarm .s1{fill:url(#ash1);stroke:#ffffff8c;stroke-width:3}.k-alarm .s2{fill:none;stroke:#ffffff2b;stroke-width:2}
.k-alarm .bgs{position:absolute;right:-26px;top:-22px;opacity:.32}.k-alarm .bgs .s1{stroke-width:1.2}.k-alarm .bgs .s2{stroke-width:1.2;stroke:#ffffff38}
.k-alarm .md{display:grid;gap:8px}.wx .k-alarm .md{gap:4px}.k-alarm .mb{height:66px;border-radius:16px;background:#ffffff1a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}.wx .k-alarm .mb{height:52px;border-radius:12px;gap:3px}
.k-alarm .pls{display:flex;gap:6px;flex:none}.k-alarm .pls .btn{padding:0 13px}
.k-alarm .trk{position:absolute;left:0;right:0;bottom:0;height:var(--th)}.k-alarm .cup{background:#0000003d;border-radius:99px;box-shadow:inset 0 0 0 1px #ffffff1c}
.k-alarm .knob{position:absolute;top:5px;bottom:5px;aspect-ratio:1;left:calc(5px + var(--k)*(100% - var(--th)));border-radius:50%;background:#fff;color:color-mix(in srgb,var(--c) 86%,#000);display:grid;place-items:center;box-shadow:0 2px 8px #0006}
.k-alarm .run{position:absolute;left:5px;top:5px;bottom:5px;width:calc(var(--k)*(100% - var(--th)) + var(--th) - 10px);border-radius:99px;background:linear-gradient(90deg,transparent,#ffffff3a);opacity:min(1,calc(var(--k)*3))}
.k-alarm .tx{position:absolute;top:0;bottom:0;left:calc(var(--th) + 5px);right:15px;display:flex;align-items:center;gap:8px}.k-alarm .hint{margin-left:auto;font-size:13px;font-weight:600;white-space:nowrap;display:flex;align-items:center;gap:1px;color:#ffffffc8}.k-alarm .hint svg{animation:alk 1.8s infinite}.k-alarm .hint svg+svg{animation-delay:.18s;margin-left:-4px}@keyframes alk{0%,60%,100%{opacity:.35}25%{opacity:1}}
.k-alarm .cr{position:relative;flex:none;display:grid;place-items:center}.k-alarm .cr>svg:not(.ic){position:absolute;inset:0;transform:rotate(-90deg)}.k-alarm .cr circle{fill:none;stroke-width:7;stroke:#ffffff24}.k-alarm .cr circle+circle{stroke:var(--c);stroke-linecap:round}.k-alarm .cr>:not(svg:first-child){position:relative}
@keyframes awv{0%{transform:scale(.7);opacity:.55}100%{transform:scale(1.55);opacity:0}}
.k-alarm.ring .knob:before{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 2px #fff;animation:awv 1.8s ease-out infinite}.k-alarm.ring .knob .ic{transform-origin:50% 10%;animation:altb 1.4s ease-in-out infinite}@keyframes altb{0%,60%,100%{transform:none}10%,30%,50%{transform:rotate(11deg)}20%,40%{transform:rotate(-11deg)}}`;
