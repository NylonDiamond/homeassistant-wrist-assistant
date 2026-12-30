// The stills of a room, a light, a shade and a fan. The mock's drawings are in
// 01-light.js and 10-room-shade-fan.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveBox, type LiveFamily, type LiveStill, type Rgb, WARMTH_TRACK, clamp, fillColor, grip, grown, isGone, kelvinRgb, level, numberOf, rail, rgbCss } from "./kit.js";
import { TALL_STYLES, isTall, tallRoom } from "./tall.js";
import { art, hourNow, seedOf } from "./words.js";

/** What a light's drawing reads of it. */
interface Lamp {
  on: boolean;
  gone: boolean;
  /** Brightness in percent; a light with none is at 100 while on. */
  v: number;
  /** Whether it has brightness to slide, and warmth. */
  slides: boolean;
  warm: boolean;
  kelvin: number;
  color: Rgb;
}

const SAMPLE_LAMP: Lamp = { on: true, gone: false, v: 70, slides: true, warm: true, kelvin: 2800, color: kelvinRgb(2800) };
const COLOR_MODES: ReadonlySet<string> = new Set(["hs", "rgb", "rgbw", "rgbww", "xy"]);

export function lampOf(entity: LiveEntity | undefined): Lamp {
  const modes = Array.isArray(entity?.attributes?.supported_color_modes) ? (entity.attributes.supported_color_modes as unknown[]) : [];
  const slides = modes.length === 0 ? numberOf(entity, "brightness") !== undefined : modes.some((m) => m !== "onoff");
  const brightness = numberOf(entity, "brightness");
  const kelvin = numberOf(entity, "color_temp_kelvin") ?? 2700;
  const rgb = entity?.attributes?.rgb_color;
  const colored = COLOR_MODES.has(String(entity?.attributes?.color_mode ?? "")) && Array.isArray(rgb) && rgb.length === 3 && rgb.every((c) => typeof c === "number");
  return {
    on: entity?.state === "on",
    gone: isGone(entity),
    v: brightness === undefined ? 100 : Math.max(1, Math.round(brightness / 2.55)),
    slides,
    warm: modes.includes("color_temp"),
    kelvin,
    color: colored ? (rgb as unknown as Rgb) : kelvinRgb(kelvin),
  };
}

const light: LiveStill = (t) => {
  const s = t.sample ? SAMPLE_LAMP : lampOf(t.entity);
  const { watch: w, h, w: width, low, tall } = t.box;
  const v = s.on ? s.v : 0;
  const line = s.warm && s.on;
  const icon = html`<span class="ic0 ink">${t.symbol(t.icon, low ? (w ? 18 : 23) : w ? 20 : 27)}</span>`;
  const value = s.gone ? "Offline" : !s.on ? "Off" : s.slides ? html`${s.v}<small>%</small>` : "On";
  const dim = s.on ? "" : " off";
  const track = line ? rail((s.kelvin - 2200) / (6500 - 2200), WARMTH_TRACK) : nothing;
  const x = line ? " x" : "";
  // The grip stands between the symbol and the words, never on them. On the
  // watch the value reaches the middle of a small tile: it stays under it.
  const fill = (from: number, to: number) => {
    const top = h * (1 - v / 100);
    const at = clamp(top + (w ? 5 : 7), from, to);
    return html`<div class="fill" style=${`--v:${v}%`}>${s.on && s.slides && to >= from ? html`<i class="grip" style=${`top:${(at - top).toFixed(1)}px`}></i>` : nothing}</div>`;
  };
  const body = low
    ? html`${s.slides || !s.on ? level(v) : html`<div class="lvt" style="--v:100%"></div>`}<div class=${`pad r${x}${width < (w ? 130 : 210) ? " sm" : ""}`}>${icon}<div class="nm ink sp">${t.name}</div><div class=${`val ink${dim}`} style=${`font-size:${w ? 15 : 19}px`}>${value}</div></div>${track}`
    : width < (w ? 96 : 150) || tall
      ? html`${fill(w ? 37 : 51, h - (line ? (w ? 15 : 25) : w ? 10 : 20) - (w ? 49 : 60))}<div class=${`pad t${x}`}>${icon}<div class=${`end val ink${dim}`}>${value}</div><div class="nm ink" style="max-width:100%;margin-top:3px">${t.name}</div></div>${track}`
      : html`${fill(w ? (width < 130 ? 32 : 6) : 8, h - (line ? (w ? 14 : 22) : w ? 9 : 14) - (w ? 24 : 30))}<div class="pad" style=${line ? `padding-bottom:${w ? 14 : 22}px` : ""}><div class="row" style="justify-content:space-between;align-items:flex-start">${icon}<div class=${`val ink${dim}`}>${value}</div></div><div class="end nm ink">${t.name}</div></div>${track}`;
  const shown = t.kept ?? s.color;
  const color = rgbCss(shown);
  return { body, cls: s.on ? "on" : s.gone ? "gone" : "", vars: `--c:${color};--mix:${color};--f1:${fillColor(shown)};--f2:${fillColor(shown, 4.8)}` };
};

// ── a line with a mark for every stop ────────────────────────────────────

/** A rail with `count` marks and the dot on one of them; no dot for -1. */
function stops(count: number, at: number): TemplateResult {
  const place = (i: number) => (count > 1 ? (i / (count - 1)) * 100 : 50);
  return html`<div class="rail" style=${`--x:${place(Math.max(0, at)).toFixed(1)}%`}>${Array.from({ length: count }, (_, i) => html`<b style=${`left:${place(i).toFixed(1)}%`}></b>`)}${at < 0 ? nothing : html`<i></i>`}</div>`;
}

const STOP_STYLES = (k: string) => `.k-${k} .rail{background:#ffffff4d}.k-${k} .rail b{position:absolute;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff;opacity:.8}.wx .k-${k} .rail b{width:5px;height:5px;margin:-2.5px}.k-${k} .rail i{width:12px;height:12px;margin:-6px}.wx .k-${k} .rail i{width:9px;height:9px;margin:-4.5px}
.k-${k} .lrail{position:relative;height:10px;margin-top:4px;width:96px;max-width:100%}.k-${k} .lrail .rail{left:5px;right:5px;bottom:2px}.wx .k-${k} .lrail{height:8px;margin-top:2px;width:72px}.wx .k-${k} .lrail .rail{left:4px;right:4px;bottom:2px}`;

/** The fill of a room and a fan. Its grip stands beside the words and never on
 * them: right of the middle in a narrow tile, and under the number when the
 * fill is high. Where the words are too long for that there is none: the edge
 * of the fill shows enough. */
function sideFill(b: LiveBox, v: number, show: boolean, at: number, isOverWords: (top: number) => boolean = () => false): TemplateResult {
  const h = (v * b.h) / 100;
  const w = b.watch;
  const y = Math.max(w ? 5 : 7, (w ? 33 : 46) - (b.h - h));
  const top = h < (w ? 20 : 30) ? (w ? -7 : -10) : y;
  return html`<div class="fill" style=${`--v:${v}%`}>${show && h >= (w ? 10 : 14) && !isOverWords(b.h - h + top) ? html`<i class="grip" style=${`left:${at}%;top:${top.toFixed(0)}px`}></i>` : nothing}</div>`;
}

/** Whether a grip at `top`, its middle at `at` percent, lies on the end of the
 * room's name or of the line under it. `foot` is what stands under the words. */
export function gripOnWords(b: Pick<LiveBox, "w" | "h" | "watch">, at: number, top: number, name: string, line: string, foot: number): boolean {
  const w = b.watch;
  const from = (b.w * at) / 100 - (w ? 15 : 22);
  const lineTop = b.h - foot - (line === "" ? 0 : w ? 15 : 18);
  const on = (y0: number, y1: number, words: string, each: number) => (w ? 10 : 14) + words.length * each > from && top < y1 && top + (w ? 3 : 4) > y0;
  return on(lineTop - (w ? 18 : 22), lineTop, name, w ? 6.9 : 7.8) || (line !== "" && on(lineTop, b.h - foot, line, w ? 5.2 : 5.9));
}

const offline = (watch: boolean) => html`<span style=${`font-size:${watch ? 13 : 17}px;letter-spacing:-.01em`}>Offline</span>`;

// ── room: the fill is the light in it ────────────────────────────────────

interface Room {
  lamps: { v: number; tint: string }[];
  lights: number;
  gone: boolean;
  scenes: string[];
  /** The scene the lamps are still as it left them; -1 for none. */
  scene: number;
  temp: string | undefined;
  motion: boolean;
  music: boolean;
  tv: boolean;
}

const SAMPLE_ROOM: Room = {
  lamps: [{ v: 71, tint: fillColor(kelvinRgb(3100), 2.5) }, { v: 46, tint: fillColor(kelvinRgb(2500), 2.5) }],
  lights: 3, gone: false, scenes: ["Relax", "Bright", "Dinner", "Movie", "Focus", "Night"], scene: 0, temp: "71", motion: true, music: true, tv: false,
};
const RESTS: ReadonlySet<string> = new Set(["off", "idle", "standby", "paused", "unavailable", "unknown"]);

/** The scene used last, while no lamp changed since: Home Assistant says of a
 * scene only when it last ran. Its own change comes within some seconds. */
export function sceneNow(scenes: readonly LiveEntity[], lights: readonly LiveEntity[]): number {
  let best = -1;
  let ran = 0;
  scenes.forEach((scene, i) => {
    const at = Date.parse(scene.state ?? "");
    if (at > ran) [best, ran] = [i, at];
  });
  return best >= 0 && lights.every((light) => !(Date.parse(light.last_changed ?? "") > ran + 15_000)) ? best : -1;
}

export function roomOf(role: (name: string) => LiveEntity[], nameOf: (entity: LiveEntity) => string): Room {
  const lights = role("lights");
  const scenes = role("scenes").slice(0, 8);
  const heat = role("temperature")[0];
  const temp = heat === undefined ? undefined : heat.entity_id.startsWith("climate.") ? numberOf(heat, "current_temperature") : numberOf(heat);
  const plays = (name: string) => role(name).some((one) => !RESTS.has(one.state ?? "unknown"));
  return {
    lamps: lights.map(lampOf).filter((lamp) => lamp.on).map((lamp) => ({ v: lamp.v, tint: fillColor(lamp.color, 2.5) })),
    lights: lights.length,
    gone: lights.length > 0 && lights.every(isGone),
    scenes: scenes.map(nameOf),
    scene: scenes.length === 0 ? -1 : sceneNow(role("scenes"), lights) < 8 ? sceneNow(role("scenes"), lights) : -1,
    temp: temp === undefined ? undefined : String(Math.round(temp)),
    motion: role("motion").some((one) => one.state === "on"),
    music: plays("music"),
    tv: plays("tv"),
  };
}

const roomIn: LiveStill = (t) => {
  const s = t.sample ? SAMPLE_ROOM : roomOf(t.role, t.nameOf);
  const b = t.box;
  const w = b.watch;
  const lit = s.lamps.length;
  const mean = lit === 0 ? 0 : Math.round(s.lamps.reduce((sum, lamp) => sum + lamp.v, 0) / lit);
  const line = s.gone ? "Lights offline" : lit > 0 ? `${lit} light${lit > 1 ? "s" : ""} on` : s.lights === 0 ? "No lights" : "Lights off";
  const z = w ? 13 : 16;
  const temp = s.temp === undefined ? nothing : html`<div class="val ink" style=${b.low ? `font-size:${w ? 15 : 19}px` : ""}>${s.temp}°</div>`;
  const life = html`<div class="life">${s.motion ? t.symbol("person.fill", z) : nothing}${s.music ? t.symbol("music.note", z) : nothing}${s.tv ? t.symbol("tv.fill", z + 1) : nothing}</div>`;
  const n = s.scenes.length;
  const line2 = n > 0 ? stops(n, s.scene) : undefined;
  // Every scene by its name where they all fit side by side, else only the one
  // that is on.
  const roomy = s.scenes.reduce((sum, name) => sum + name.length * 6.6 + 12, 0) <= b.w - 32;
  const full = n > 1 && b.wide && b.h > (w ? 999 : 140) && (roomy || s.scene >= 0);
  const icon = (size: number) => html`<span class="ic0 ink">${t.symbol(t.icon, size)}</span>`;
  const vars = `--c:${s.lamps[0]?.tint ?? "#fff"};--mix:${lit > 1 ? `linear-gradient(90deg,${s.lamps.map((lamp, i) => `${lamp.tint} ${Math.round(((i + 0.5) / lit) * 100)}%`).join(",")})` : "linear-gradient(var(--c),var(--c))"}`;
  const cls = lit > 0 ? "on" : s.gone ? "gone" : "";
  if (isTall(b)) return { cls, vars, body: tallRoom(t, { ...s, mean, tints: s.lamps.map((lamp) => lamp.tint), line }, line2) };
  if (b.low) {
    return { cls, vars, body: html`${level(mean)}<div class="pad r">${icon(w ? 20 : 26)}<div class="col sp"><div class="nm ink">${t.name}</div>${line2 === undefined ? html`<div class="sub ink">${line}</div>` : html`<div class="lrail">${line2}</div>`}</div>${life}${temp}</div>` };
  }
  const under = w && b.w < 120 && b.h < 80 ? "" : line;
  const foot = full ? 46 : line2 === undefined ? (w ? 9 : 14) : w ? 15 : 23;
  const at = b.w > (w ? 150 : 260) ? (w ? 68 : 50) : 74;
  const fill = sideFill(b, mean, !(full && (mean * b.h) / 100 < 52), at, (top) => gripOnWords(b, at, top, t.name, under, foot));
  const top = html`<div class="row">${icon(w ? 22 : 28)}<div class="sp"></div>${b.w < (w ? 110 : 140) ? nothing : life}${temp}</div>`;
  return { cls, vars, body: html`${fill}<div class="pad" style=${`padding-bottom:${foot}px`}>${top}<div class="end row" style="align-items:flex-end"><div class="col sp"><div class="nm ink">${t.name}</div>${under === "" ? nothing : html`<div class="sub ink">${under}</div>`}</div></div></div>${full
    ? html`<div class="scn">${s.scenes.map((name, i) => (roomy || i === s.scene ? html`<span class=${`ink${i === 0 ? " a" : i === n - 1 ? " z" : ""}${s.scene === i ? " on" : ""}`} style=${`left:${((i / (n - 1)) * 100).toFixed(1)}%`}>${name}</span>` : nothing))}</div>` : nothing}${line2 ?? nothing}` };
};

// ── shade: the tile is the window ────────────────────────────────────────

const hill = (x: number, a: number, b: number, c: number) => a * Math.sin(x / 61 + b) + c * Math.sin(x / 27 + b * 2.3);
const STARS = [[14, 88, 1], [38, 32, 0.7], [61, 78, 0.8], [86, 44, 1.1], [108, 24, 0.7], [112, 92, 0.7], [290, 96, 0.8], [250, 84, 0.7], [158, 38, 1], [199, 52, 0.7], [222, 84, 1], [246, 30, 0.8], [262, 62, 0.7], [291, 40, 1], [318, 72, 0.8], [345, 28, 0.7], [402, 58, 1], [428, 34, 0.8], [455, 76, 0.7], [481, 46, 1.1], [506, 26, 0.7], [533, 64, 1], [612, 40, 0.8], [640, 70, 1], [668, 30, 0.7], [699, 54, 1], [726, 82, 0.7], [760, 42, 0.9]] as const;
const PINES = [[18, 34], [33, 24], [236, 30], [326, 38], [343, 26], [438, 34], [520, 26], [642, 36], [656, 24]] as const;

/** What is outside the window: hills, trees, a moon or clouds. `pan` is how far
 * along the view this window looks. */
export function shadeView(w: number, h: number, pan: number, day: boolean): string {
  const id = `shd-${day ? "d" : "n"}`;
  const z = h < 60 ? 0.42 : 1;
  const ridge = (base: number, a: number, o: number, c: number, color: string) => {
    let d = `M0 ${h.toFixed(1)}`;
    for (let x = 0; x <= w + 6; x += 6) d += `L${x} ${(base - hill(x / z + pan, a * z, o, c * z)).toFixed(1)}`;
    return `<path d="${d}L${(w + 6).toFixed(1)} ${h.toFixed(1)}z" fill="${color}"/>`;
  };
  const pine = (x: number, H: number) => {
    const X = (x - pan) * z;
    const y = h * 0.86 - hill(x, 5 * z, 2, 2 * z) + 3;
    const n = (v: number) => (v * z).toFixed(2);
    return X < -12 || X > w + 12 ? "" : `<path d="M${X.toFixed(1)} ${(y - H * z).toFixed(1)}l${n(H * 0.2)} ${n(H * 0.4)}h${n(-H * 0.08)}l${n(H * 0.14)} ${n(H * 0.32)}h${n(-H * 0.08)}l${n(H * 0.12)} ${n(H * 0.34)}h${n(-H * 0.6)}l${n(H * 0.12)} ${n(-H * 0.34)}h${n(-H * 0.08)}l${n(H * 0.14)} ${n(-H * 0.32)}h${n(-H * 0.08)}z" fill="${day ? "#33564f" : "#0a1129"}"/>`;
  };
  const mx = (138 - pan) * z;
  const my = h * 0.58;
  const R = 11 * z;
  const far = pan > 300 ? 430 : 0;
  const above = day
    ? `<g fill="#fff"><ellipse cx="${(70 - pan * 0.9 + far) * z}" cy="${h * 0.42}" rx="${34 * z}" ry="${6 * z}" opacity=".75"/><ellipse cx="${(88 - pan * 0.9 + far) * z}" cy="${h * 0.42 - 5 * z}" rx="${19 * z}" ry="${7 * z}" opacity=".75"/><ellipse cx="${(270 - pan) * z}" cy="${h * 0.3}" rx="${30 * z}" ry="${4.5 * z}" opacity=".6"/></g>`
    : STARS.map(([x, y, r]) => {
      const X = (x - pan) * z;
      return X < 0 || X > w ? "" : `<circle cx="${X.toFixed(1)}" cy="${((y / 150) * h).toFixed(1)}" r="${(r * (z < 1 ? 0.7 : 1)).toFixed(2)}" fill="#fff" opacity="${(0.45 + r * 0.35).toFixed(2)}"/>`;
    }).join("") + (mx > -40 && mx < w + 40 ? `<circle cx="${mx}" cy="${my}" r="${R * 4.2}" fill="url(#${id}-m)"/><path d="M${mx - R * 0.2} ${my - R}a${R} ${R} 0 1 0 ${R * 1.2} ${R * 1.2}a${R * 0.92} ${R * 0.92} 0 0 1 ${-R * 1.2} ${-R * 1.2}z" fill="#fdf6e3"/>` : "");
  return `<svg class="sky" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none"><defs><linearGradient id="${id}" x2="0" y2="1">${day ? '<stop stop-color="#4b93d6"/><stop offset=".55" stop-color="#8fc3ea"/><stop offset=".85" stop-color="#f3dfc2"/>' : '<stop stop-color="#0c1534"/><stop offset=".5" stop-color="#1c2b5c"/><stop offset=".85" stop-color="#46568f"/>'}</linearGradient><radialGradient id="${id}-m"><stop offset=".1" stop-color="#e9ecff" stop-opacity=".42"/><stop offset="1" stop-color="#b9c4ff" stop-opacity="0"/></radialGradient></defs><rect width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="url(#${id})"/>${above}${ridge(h * 0.76, 9, 0.6, 3, day ? "#8fb3bd" : "#263566")}${PINES.map(([x, H]) => pine(x, H)).join("")}${ridge(h * 0.86, 5, 2, 2, day ? "#4b7368" : "#10183a")}</svg>`;
}

/** How open slats are at a tilt, 0 shut to 100 flat. Home Assistant 2026.12
 * says which tilt is open and which ends, 0 or 100, are closed: many blinds are
 * closed at both and open between. Without that, or with values that make no
 * sense, 100 is open and 0 closed. The apps' `SlatTilt` is the same rule. */
export function slatsOpen(entity: LiveEntity | undefined, tilt: number): number {
  const said = entity?.attributes?.closed_tilt_positions;
  let open = entity?.attributes?.open_tilt_position;
  let closed: readonly unknown[] = Array.isArray(said) ? said : [];
  if (typeof open !== "number" || !Number.isInteger(open) || open < 0 || open > 100 || closed.length === 0 || closed.some((end) => (end !== 0 && end !== 100) || end === open)) {
    open = 100;
    closed = [0];
  }
  const flat = open as number;
  if (tilt === flat) return 100;
  const end = tilt < flat ? 0 : 100;
  if (closed.includes(end)) return (100 * (tilt - end)) / (flat - end);
  // Past the open place toward an end that is not closed: they turn on at the
  // same pace, and never look shut.
  return Math.max(25, 100 - (100 * Math.abs(tilt - flat)) / Math.abs(100 - end - flat));
}

interface Shade {
  gone: boolean;
  /** How far open, in percent. */
  v: number;
  /** The slats' own number, for the line under the words. */
  tilt: number;
  /** How open they are at it, for the picture. */
  flat: number;
  /** Whether it goes to a place of its own, and its slats turn. */
  slides: boolean;
  tilts: boolean;
  words: string;
}

export function shadeOf(entity: LiveEntity | undefined): Shade {
  const state = entity?.state ?? "";
  const gone = isGone(entity);
  const place = numberOf(entity, "current_position");
  const features = numberOf(entity, "supported_features");
  const v = clamp(place ?? (state === "closed" ? 0 : state === "closing" || state === "opening" ? 50 : 100), 0, 100);
  const tilt = clamp(numberOf(entity, "current_tilt_position") ?? 30, 0, 100);
  return {
    gone, v, tilt,
    flat: slatsOpen(entity, tilt),
    slides: !gone && (features === undefined ? place !== undefined : (features & 4) !== 0),
    tilts: !gone && (features === undefined ? numberOf(entity, "current_tilt_position") !== undefined : (features & 128) !== 0),
    words: gone ? "Offline" : state === "opening" ? "Opening" : state === "closing" ? "Closing" : v < 2 ? "Closed" : v > 98 ? "Open" : `${Math.round(v)}% open`,
  };
}

/** Whether it is day outside: the sun of the home, else the clock. */
export function isDay(sun: LiveEntity | undefined, now = new Date()): boolean {
  return sun?.state === "above_horizon" || (sun?.state !== "below_horizon" && hourNow(now) >= 7 && hourNow(now) < 19);
}

const PANS = [0, 185, 390, 600] as const;

const shade: LiveStill = (t) => {
  const s: Shade = t.sample ? { gone: false, v: 62, tilt: 55, flat: 55, slides: true, tilts: true, words: "62% open" } : shadeOf(t.entity);
  const b = t.box;
  const w = b.watch;
  const day = !t.sample && isDay(t.state("sun.sun"));
  const blinds = t.option("type") === "blinds";
  const pan = PANS[t.sample || t.entity === undefined ? 0 : seedOf(t.entity.entity_id) % PANS.length]!;
  // In a short tile on the watch the window ends above the words: they have one
  // row of their own under it.
  const oneRow = w && b.h >= 62 && (b.h < 90 || (blinds && b.h < 110));
  const floor = oneRow ? b.h - (blinds ? 35 : 30) : b.h;
  const cloth = (h: number, top: number, small: boolean) => {
    const H = top + ((h - top) * (100 - s.v)) / 100;
    const hem = html`<div class="hem">${small || !s.slides || (blinds && h === b.h && H > h - 14) || (h === b.h && H > h - (w ? 42 : 60) && H < h - 8) ? nothing : grip}</div>`;
    if (!blinds) return html`<div class="drop" style=${`height:${H.toFixed(1)}px`}><div class="linen"></div><div class="stitch"></div>${hem}</div>`;
    const p = small ? 6 : w ? 9 : 12;
    return html`<div class="drop bl" style=${`height:${H.toFixed(1)}px;--p:${p}px;--sh:${(p + 1.5 - ((p - 1.5) * s.flat) / 100).toFixed(2)}px`}><div class="slats">${art("<i></i>".repeat(Math.ceil(h / p)))}</div><u style="left:22%"></u><u style="left:78%"></u>${hem}</div>`;
  };
  const deep = !oneRow && ((b.h - (w ? 15 : 21)) * s.v) / 100 < (w ? 44 : 62);
  const cls = `${blinds ? "blinds" : "roller"}${deep ? " deep" : ""}${day ? " day" : ""}${s.gone ? " gone" : ""}`;
  const vars = "--c:#d8c7a6";
  if (b.low) {
    const W = w ? 46 : 64;
    const H = b.h - (w ? 12 : 16);
    return { cls, vars, body: html`<div class="pad r"><div class="win" style=${`width:${W}px;height:${H.toFixed(1)}px`}>${art(shadeView(W, H, pan, day))}${cloth(H, 7, true)}<div class="box"></div></div><div class="col sp"><div class="nm">${t.name}</div><div class="sub">${s.words}</div></div>${b.w > 280 && !s.gone ? html`<div class="btn">${t.symbol("chevron.up", 16)}</div><div class="btn">${t.symbol("chevron.down", 16)}</div>` : nothing}</div>` };
  }
  const slats = blinds && s.tilts;
  // The fabric says how far it is open: in a row too short for both words the
  // name stays.
  const short = b.w < 120 ? t.name.split(" ").pop()! : t.name;
  const state = b.w < 120 ? s.words.replace(" open", "") : s.words;
  const words = oneRow
    ? html`<div class="end row" style="justify-content:space-between;align-items:baseline"><div class="nm ink">${short}</div>${b.w < 120 && short.length * 7.3 + state.length * 6.4 + 7 > b.w - 20 ? nothing : html`<div class="sub ink" style="flex:none;color:#fff;font-weight:600">${state}</div>`}</div>`
    : html`<div class="end"><div class="nm ink">${t.name}</div><div class="sub ink">${s.words}</div></div>`;
  return { cls, vars, body: html`<div class="pane" style=${`height:${floor.toFixed(1)}px`}>${art(shadeView(Math.ceil(b.w), Math.ceil(floor), pan, day))}${b.w > b.h * 1.05 ? html`<div class="bar"></div>` : nothing}</div>${cloth(floor, w ? 15 : 21, false)}<div class="box"></div>${oneRow ? nothing : html`<div class="dim"></div>`}<div class="pad" style=${slats ? `padding-bottom:${w ? 14 : 22}px` : ""}>${words}</div>${slats ? rail(s.tilt / 100) : nothing}` };
};

// ── fan: its own blades ──────────────────────────────────────────────────

const polar = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
const power = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** n;
function blade(r0: number, r1: number, half: number, sweep: number, n = 0.7): string {
  let d = "";
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * Math.PI;
    const q = power(Math.cos(a), n);
    d += (i > 0 ? "L" : "M") + polar((r0 + r1) / 2 + ((r1 - r0) / 2) * q, ((half * power(Math.sin(a), n) + sweep * q) * Math.PI) / 180);
  }
  return `${d}z`;
}
const BLADES = { fan: [4, blade(7, 43, 35, 14)], ceiling: [5, blade(8, 50, 9.5, 0, 0.5)], purifier: [15, blade(17, 41, 7, 24)] } as const;
type FanKind = keyof typeof BLADES;
const spin = (kind: FanKind) => {
  const [n, d] = BLADES[kind];
  return `<svg viewBox="-50 -50 100 100">${Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${(i * 360) / n})" fill="url(#fan-b-${kind})"/>`).join("")}</svg>`;
};
const CAGE = `<svg viewBox="-50 -50 100 100" fill="none" stroke="#fff"><g stroke-width=".55" opacity=".32">${Array.from({ length: 30 }, (_, i) => `<path d="M${polar(11, (i * Math.PI) / 15)}Q${polar(30, (i * Math.PI) / 15 + 0.06)} ${polar(47.5, (i * Math.PI) / 15 + 0.2)}"/>`).join("")}<circle r="22"/><circle r="35"/></g><circle r="48" stroke-width="2.200" opacity=".92"/></svg>`;
const BLADE_INK = `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="fan-b-fan" gradientUnits="userSpaceOnUse" x1="-26" y1="-20" x2="26" y2="-26"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".38"/></linearGradient><linearGradient id="fan-b-ceiling" gradientUnits="userSpaceOnUse" x1="-6" x2="6"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".62"/></linearGradient><linearGradient id="fan-b-purifier" gradientUnits="userSpaceOnUse" x1="-12" y1="-30" x2="14" y2="-30"><stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient></defs></svg>`;
const fanDisc = (kind: FanKind, n: number, air: string | undefined) => art(`${BLADE_INK}<div class="disc ${kind}" style="--n:${n.toFixed(1)}px"><div class="head"><div class="rot">${spin(kind)}</div>${kind === "fan" ? CAGE : kind === "purifier" ? `<svg viewBox="-50 -50 100 100" fill="none"><circle r="47" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>${air === undefined ? "" : `<circle r="47" stroke="${air}" stroke-width="3" class="aq"/>`}</svg>` : ""}<span class="hub"></span></div></div>`);

/** Where fair air and bad air begin, by what the sensor measures. */
const AIR_STEPS: Readonly<Record<string, readonly [number, number]>> = { aqi: [51, 101], pm25: [12, 35], pm10: [54, 154] };
export function airOf(sensor: LiveEntity | undefined): readonly [color: string, words: string] | undefined {
  const value = numberOf(sensor);
  if (value === undefined) return undefined;
  const [fair, bad] = AIR_STEPS[String(sensor?.attributes?.device_class ?? "aqi")] ?? AIR_STEPS.aqi!;
  return value < fair ? ["#34d05e", "Clean air"] : value < bad ? ["#ffcc33", "Fair air"] : ["#ff7a3d", "Bad air"];
}

const fan: LiveStill = (t) => {
  const e = t.entity;
  const b = t.box;
  const w = b.watch;
  const kind = (["fan", "ceiling", "purifier"] as const).find((one) => one === t.option("type")) ?? "fan";
  const gone = !t.sample && isGone(e);
  const on = t.sample || e?.state === "on";
  const speed = t.sample ? 45 : numberOf(e, "percentage");
  const features = numberOf(e, "supported_features");
  const slides = t.sample || (features === undefined ? speed !== undefined : (features & 1) !== 0);
  const swings = kind === "fan" && on && (t.sample || (features === undefined ? typeof e?.attributes?.oscillating === "boolean" : (features & 2) !== 0));
  const swing = t.sample || e?.attributes?.oscillating === true;
  const airNow = kind !== "purifier" ? undefined : t.sample ? (["#34d05e", "Clean air"] as const) : airOf(t.role("air")[0]);
  const v = Math.round(speed ?? 100);
  const V = on ? v : 0;
  const low = b.h < (w ? 62 : 100) && b.w > (w ? 120 : 150);
  // Narrow and high on the watch: the light's own order, drawing and number at
  // the top, name at the bottom, so the edge of the fill moves in the middle.
  const slim = w && b.w < 120;
  const tall = !slim && (b.w < 150 || b.tall) && !low;
  const words = gone ? (slim ? html`<span style="font-size:11.5px;letter-spacing:-.02em">Offline</span>` : offline(w)) : !on ? "Off" : !slides ? "On" : slim && V === 100 ? "100" : html`${v}<small>%</small>`;
  const value = (style: string) => html`<div class=${`val ink${on || gone ? "" : " off"}`} style=${style}>${words}</div>`;
  const x = swings ? " x" : "";
  const line = swings ? stops(2, swing ? 1 : 0) : nothing;
  const air = airNow === undefined ? nothing : html`<div class="sub ink">${airNow[1]}</div>`;
  const grips = on && slides;
  const H = (V * b.h) / 100;
  const cls = on ? "on" : gone ? "gone" : "";
  const vars = `--c:#35a4c9;--fan-a:${swings && swing ? 24 : 0}deg;--turn:${(1 / ((v / 100) * 1.9 + 0.1)).toFixed(2)}s`;
  if (low) {
    const big = !w && b.h >= 84;
    return { cls, vars, body: html`${level(V)}<div class="pad r">${fanDisc(kind, b.h - (big ? 30 : w ? 17 : 20), airNow?.[0])}<div class="col sp">${big ? value("") : nothing}<div class="nm ink" style=${big ? "margin-top:2px" : ""}>${t.name}</div>${swings ? html`<div class="lrail">${line}</div>` : w || big ? nothing : air}</div>${big ? nothing : value(`font-size:${w ? 15 : 19}px`)}</div>` };
  }
  if (tall) {
    const n = Math.min(b.w - 34, b.h - (swings ? 112 : 102));
    const edge = b.h - H;
    const free = edge > 16 + n + 3 && edge < b.h - (swings ? 94 : 88);
    return { cls, vars, body: html`${sideFill(b, V, grips && free, 50)}<div class=${`pad t${x}`}>${fanDisc(kind, n, airNow?.[0])}<div class="end">${value("")}</div><div class="nm ink" style="max-width:100%;margin-top:3px">${t.name}</div></div>${line}` };
  }
  const n = slim ? Math.min(34, b.h - 46) : w ? Math.min(b.h - 42, 60) : Math.min(b.h - (airNow === undefined ? 62 : 72), b.w - 102);
  return { cls, vars, body: html`${sideFill(b, V, grips && !(slim && H < (swings ? 42 : 36)), 74)}<div class="pad" style=${swings ? `padding-bottom:${w ? 14 : 22}px` : ""}><div class="row" style="justify-content:space-between;align-items:flex-start">${fanDisc(kind, n, airNow?.[0])}${value("")}</div><div class="end col"><div class="nm ink">${t.name}</div>${w ? nothing : air}</div></div>${line}` };
};

/** Larger than its tall size it is drawn as there and made larger as a whole. */
const room = grown(361, 252, roomIn);

export const roomFamily: LiveFamily = {
  stills: { light, room, shade, fan },
  styles: `${TALL_STYLES}
.k-light .fill{background:linear-gradient(var(--f1),var(--f2));box-shadow:inset 0 1.5px 0 var(--c)}.k-light:not(.on) .fill{height:0;box-shadow:none}
.k-light .ic0{color:#ffffff86;height:27px;display:grid;place-items:center}.wx .k-light .ic0{height:20px}.k-light.on .ic0{color:#fff}.k-light.on .val small{opacity:1}
.k-light .pad.t{align-items:center;padding:16px 6px 20px}.k-light .pad.t.x{padding-bottom:25px}.wx .k-light .pad.t{padding:11px 4px 10px}.wx .k-light .pad.t.x{padding-bottom:15px}
.k-light .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 15px 0 8px}.wx .k-light .pad.r{padding:0 11px 0 6px;gap:8px}
.k-light .pad.r .ic0{width:40px;flex:none}.wx .k-light .pad.r .ic0{width:28px}
.k-light .pad.r.sm{gap:6px;padding-left:6px}.k-light .pad.r.sm .ic0{width:34px}.wx .k-light .pad.r.sm .ic0{width:22px}
.k-light .pad.r.x{padding-bottom:9px}.wx .k-light .pad.r.x{padding-bottom:6px}
.k-light .off{opacity:.62}
.k-room .fill{background:none}.k-room .fill:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(#ffffff24,#0000 45%,#00000059),var(--mix);-webkit-mask:linear-gradient(#000000d9,#000 16px);mask:linear-gradient(#000000d9,#000 16px)}.k-room .fill{z-index:0}.k-room .pad,.k-room .scn,.k-room .rail{z-index:1}.k-room .fill:before{content:"";position:absolute;left:0;right:0;bottom:100%;height:64px;background:var(--mix);-webkit-mask:linear-gradient(transparent,#000);mask:linear-gradient(transparent,#000);opacity:.34}.wx .k-room .fill:before{height:34px;opacity:.36}.k-room:not(.on) .fill{height:0;opacity:0}
.k-room .ic0{color:#ffffff9c}.k-room.on .ic0{color:#fff}.k-room .sub{color:#ffffffb8}.k-room.on .sub{color:#ffffffe6}
.k-room .life{display:flex;gap:9px;align-items:center;flex:none;color:#ffffffd9}.wx .k-room .life{gap:6px}.k-room .life svg{filter:drop-shadow(0 1px 2px #0006)}
.k-room .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 15px 9px}.wx .k-room .pad.r{gap:8px;padding:0 11px 6px}
.k-room .scn{position:absolute;left:16px;right:16px;bottom:20px;height:16px}.k-room .scn span{position:absolute;opacity:.92;transform:translateX(-50%);font-size:12.5px;line-height:16px;font-weight:600;color:#ffffffc8;white-space:nowrap}.k-room .scn span.a{transform:none}.k-room .scn span.z{transform:translateX(-100%)}.k-room .scn span.on{color:#fff}
${STOP_STYLES("room")}
.k-shade .sky{position:absolute;inset:0;width:100%;height:100%;display:block}
.k-shade .pane{position:absolute;left:0;right:0;top:0;overflow:hidden}
.k-shade .drop{position:absolute;left:0;right:0;top:0;filter:drop-shadow(0 5px 7px #0007)}
.k-shade .linen{position:absolute;inset:0;background:repeating-linear-gradient(0deg,#0000000d 0 1px,transparent 1px 2px),repeating-linear-gradient(90deg,#ffffff0d 0 1px,transparent 1px 3px),linear-gradient(90deg,#0000002b,transparent 9%,transparent 91%,#0000002b),linear-gradient(0deg,#a39887,#8d8374 90px,#6d655a);background-position:0 100%}
.k-shade.day .linen{background:repeating-linear-gradient(0deg,#0000000b 0 1px,transparent 1px 2px),repeating-linear-gradient(90deg,#ffffff16 0 1px,transparent 1px 3px),linear-gradient(90deg,#0000001f,transparent 9%,transparent 91%,#0000001f),linear-gradient(0deg,#d3c4a8,#c7b89d 90px,#a5987f)}
.k-shade .stitch{position:absolute;left:0;right:0;bottom:17px;height:0;border-top:1px dashed #00000030}.wx .k-shade .stitch{bottom:12px}
.k-shade .hem{position:absolute;left:0;right:0;bottom:0;height:13px;background:linear-gradient(#cfc4b1,#b3a793 40%,#81776a);box-shadow:0 -1px 0 #00000038,inset 0 1px 0 #ffffff4d}.wx .k-shade .hem{height:9px}.k-shade .hem .grip{top:4.500px}.wx .k-shade .hem .grip{top:3px}
.k-shade .slats{position:absolute;inset:0;overflow:hidden;display:flex;flex-direction:column}.k-shade .slats i{flex:none;height:var(--p);position:relative}.k-shade .slats i:after{content:"";position:absolute;left:0;right:0;top:50%;height:var(--sh);transform:translateY(-50%);border-radius:1px;background:linear-gradient(#c9bda9,#a89c88 45%,#7d7365);box-shadow:0 1px 1.500px #0007}
.k-shade.day .slats i:after{background:linear-gradient(#efe4cf,#cfc1a8 45%,#9e917b)}
.k-shade .drop u{position:absolute;top:0;bottom:0;width:1px;background:#00000050;box-shadow:1px 0 0 #ffffff26}
.k-shade .box{position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(#4b4c54,#24252b);box-shadow:0 2px 5px #0007}.wx .k-shade .box{height:6px}
.k-shade .bar{position:absolute;top:0;bottom:0;left:50%;width:5px;margin-left:-2.5px;background:linear-gradient(90deg,#34353c,#1a1b20)}.wx .k-shade .bar{width:4px}
.k-shade .dim{position:absolute;left:0;right:0;bottom:0;height:74px;background:linear-gradient(transparent,#0000008c)}.wx .k-shade .dim{height:46px}.k-shade.day .dim{height:88px;background:linear-gradient(transparent,#10202a8c 55%,#0c1a22c0)}.wx .k-shade.day .dim{height:56px}
.k-shade.day.deep.roller .dim{background:linear-gradient(transparent,#3d2f1a70 50%,#2a1f10ab)}.k-shade.blinds.deep .dim{height:104px;background:linear-gradient(transparent,#00000080 45%,#000000b0)}.wx .k-shade.day.deep.roller .dim{background:linear-gradient(transparent,#3d2f1a70 50%,#2a1f10ab)}.k-shade.blinds.deep .dim{height:62px}.k-shade .sub{color:#ffffffe0}.k-shade .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 14px 0 8px}.wx .k-shade .pad.r{gap:9px;padding:0 10px 0 6px}.k-shade .pad.r .sub{color:#ffffffa8}
.k-shade .win{position:relative;overflow:hidden;flex:none;border-radius:15px;box-shadow:inset 0 0 0 1px #fff3}.wx .k-shade .win{border-radius:11px}.k-shade .win .hem{height:4px}.k-shade .win .box{height:3px}.k-shade .win .stitch{display:none}
.k-fan:not(.on) .fill{height:0}
.k-fan .disc{width:var(--n);height:var(--n);flex:none;position:relative;perspective:calc(var(--n)*2.6);opacity:.5}.k-fan.on .disc{opacity:1}
.k-fan .head{position:absolute;inset:0;animation:fansw 7s ease-in-out infinite}@keyframes fansw{0%,100%{transform:rotateY(calc(var(--fan-a)*-1))}50%{transform:rotateY(var(--fan-a))}}
.k-fan.on .rot{animation:fanrt var(--turn) linear infinite}@keyframes fanrt{to{transform:rotate(360deg)}}
.k-fan .disc svg,.k-fan .rot{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.k-fan .hub{position:absolute;left:50%;top:50%;width:22%;height:22%;margin:-11%;border-radius:50%;background:radial-gradient(circle at 35% 28%,#fff,#d5dde3 55%,#9fadb8);box-shadow:0 1px 4px #0005}.k-fan .ceiling .hub{width:20%;height:20%;margin:-10%}.k-fan .purifier .hub{width:26%;height:26%;margin:-13%}
.k-fan:not(.on) .aq{opacity:0}
.k-fan .off{opacity:.62}.k-fan .sub{color:#ffffffd9}
.k-fan .pad.t{align-items:center;padding:16px 6px 20px}.k-fan .pad.t.x{padding-bottom:25px}.wx .k-fan .pad.t{padding:10px 4px 9px}.wx .k-fan .pad.t.x{padding-bottom:15px}
.k-fan .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 15px 0 11px}.k-fan .pad.r.x{padding-bottom:9px}.wx .k-fan .pad.r{gap:8px;padding:0 11px 0 7px}.wx .k-fan .pad.r.x{padding-bottom:6px}
${STOP_STYLES("fan")}
`,
};
