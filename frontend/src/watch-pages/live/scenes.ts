// The stills of scenes, of a routine, and of the house buttons. The mock's
// drawings are in 60-scenes-alarm-timer.js.

import { html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { art, fitting, picture, sentence } from "./art.js";
import { inCelsius } from "./car.js";
import { FILM, type Mood, type Routine, SKIES, glowOf, roomIn } from "./house-art.js";
import { type LiveDraw, type LiveStill, clamp, isGone } from "./kit.js";

// ── scenes ───────────────────────────────────────────────────────────────

const MOODS: readonly (readonly [Mood, RegExp, string])[] = [
  ["movie", /movie|film|cinema/i, "#6d5ce6"], ["dinner", /dinner|evening/i, "#c4533f"], ["night", /night|sleep|\bbed/i, "#4560c4"],
  ["relax", /relax|calm|cozy|cosy/i, "#e07a35"], ["focus", /focus|work|\bread/i, "#5aa3cc"], ["bright", /bright|day|clean/i, "#cdb27a"],
];
const SAMPLES: readonly Scene[] = (["relax", "bright", "dinner", "movie", "focus", "night"] as const).map((mood) => ({ name: sentence(mood), mood }));

interface Scene { name: string; mood: Mood }

/** The picture of a scene, by the words in its name. */
export const moodOf = (name: string): Mood => MOODS.find(([, words]) => words.test(name))?.[0] ?? "plain";
const colorOf = (mood: Mood | undefined): string => MOODS.find(([one]) => one === mood)?.[2] ?? "#8d95a3";

/** Which of these scenes is on: the one used last, unless one of its lights
 * changed since. A scene's state is when it last ran. */
export function sceneOn(scenes: readonly LiveEntity[], state: (id: string) => LiveEntity | undefined): number {
  const ran = (one: LiveEntity): number => {
    const own = one.entity_id.startsWith("script.") ? one.attributes?.last_triggered : one.state;
    const at = typeof own === "string" ? Date.parse(own) : NaN;
    return Number.isFinite(at) ? at : 0;
  };
  const times = scenes.map(ran);
  const last = Math.max(0, ...times);
  if (last === 0) return -1;
  const on = times.indexOf(last);
  const lights = scenes[on]!.attributes?.entity_id;
  // A light takes a while to get there: what changes within the minute is the
  // scene's own doing.
  const moved = (Array.isArray(lights) ? lights : []).some((id) => typeof id === "string" && Date.parse(state(id)?.last_changed ?? "") > last + 60_000);
  return moved ? -1 : on;
}

export const scenes: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const own = t.entity !== undefined && !t.entity.entity_id.startsWith("live.") ? t.entity : undefined;
  const found = t.role("scenes").filter((one) => one.entity_id !== own?.entity_id);
  const all = t.sample ? [] : [...(own === undefined ? [] : [own]), ...found].filter((one) => own === one || !isGone(one) || one.state === "unknown").slice(0, 12);
  const list: Scene[] = t.sample ? [...SAMPLES] : all.map((one) => ({ name: t.nameOf(one), mood: moodOf(t.nameOf(one)) }));
  const on = t.sample ? 0 : sceneOn(all, t.state);
  const area = t.option("area");
  const name = t.name === t.face.name && typeof area === "string" ? t.areaName(area) ?? t.name : t.name;
  if (list.length === 0) list.push({ name: "No scenes", mood: "plain" });
  const lone = b.w < (w ? 150 : 240) || (w && b.h < 62);
  const i = Math.max(0, on);
  const picked = list[i]!;
  const drawn = { vars: `--c:${colorOf(picked.mood)}`, cls: `${lone ? "one" : ""}${own !== undefined && isGone(own) && own.state !== "unknown" ? " gone" : ""}` };
  const check = html`<div class="ck1">${t.symbol("checkmark", w ? 9 : 11)}</div>`;
  if (lone) {
    const lit = on >= 0;
    const dots = list.length < 2 ? nothing : html`<div class="dots">${list.slice(0, 8).map((_, j) => html`<i class=${j === Math.min(i, 7) ? "o" : ""}></i>`)}</div>`;
    const wall = html`<div class="rol"><div class=${lit ? "go" : ""}>${b.low ? html`<div class="glw" style=${glowOf(picked.mood)}></div>` : art(roomIn(picked.mood))}</div></div>`;
    if (b.low) return { ...drawn, body: html`${wall}<div class="pad" style=${`flex-direction:row;align-items:center;gap:10px;padding:0 ${w ? 11 : 15}px`}><div class="col sp"><div class="nm ink">${picked.name}${b.w > (w ? 150 : 240) && name !== picked.name ? html`<span style="font-weight:500;color:#ffffffb0;margin-left:7px">${name}</span>` : nothing}</div><div style=${`margin-top:${w ? 5 : 7}px`}>${dots}</div></div>${lit ? html`<div class="go"><div class="ck1" style="position:static">${t.symbol("checkmark", w ? 9 : 11)}</div></div>` : nothing}</div>` };
    return { ...drawn, body: html`${wall}<div class="dk" style="inset:30% 0 0"></div>${lit ? html`<div class="go" style="position:absolute;inset:0">${check}</div>` : nothing}<div class="pad">${name === picked.name ? nothing : html`<div class="sub ink" style="color:#fffd;margin-right:18px">${name}</div>`}<div class="end"><div class="val ink cut">${picked.name}</div><div style=${`margin-top:${w ? 4 : 7}px;${w ? "" : "padding-bottom:2px"}`}>${dots}</div></div></div>` };
  }
  const glowing = (scene: Scene, j: number, style = "") => html`<div class=${`cell lo${j === on ? " go" : ""}`} style=${style}><div class="glw" style=${glowOf(scene.mood)}></div><div class="nm"><span>${scene.name}</span></div></div>`;
  const N = list.length;
  // Low and wide: a strip of scenes that a finger pulls sideways.
  if (b.low) {
    const g = 6;
    const W = b.w - g * 2;
    const v = Math.min(4, N);
    const cw = (W - (v - 1) * g - (N > v ? 34 : 0)) / v;
    const most = Math.max(0, N * (cw + g) - g - W);
    const a = i * (cw + g);
    const o = clamp(a + cw > W ? a + cw - W + (i < N - 1 ? 34 : 0) : 0, 0, most);
    const mask = `linear-gradient(90deg,${o > 1 ? "transparent,#000 24px" : "#000,#000 24px"},${o < most - 1 ? "#000 calc(100% - 30px),transparent" : "#000"})`;
    return { ...drawn, body: html`<div class="stp0" style=${`left:${g}px;right:${g}px;top:${g}px;bottom:${g}px;-webkit-mask:${mask};mask:${mask}`}><div style=${`gap:${g}px;transform:translateX(${(-o).toFixed(1)}px)`}>${list.map((scene, j) => glowing(scene, j, `width:${cw.toFixed(1)}px`))}</div></div>` };
  }
  const head = b.h > (w ? 90 : 135);
  const g = w ? 4 : 6;
  const H = head ? (w ? 26 : 39) : g;
  const gw = b.w - g * 2;
  const gh = b.h - H - g;
  // The rows whose pictures come closest to a picture's own shape.
  const fits: { off: number; rows: number; cols: number; x: number; y: number }[] = [];
  for (let rows = 1; rows <= N; rows++) {
    const cols = Math.ceil(N / rows);
    const x = (gw - (cols - 1) * g) / cols;
    const y = (gh - (rows - 1) * g) / rows;
    if (x >= (w ? 52 : 50) && y >= (w ? 32 : 42)) fits.push({ off: Math.abs(Math.log(x / y / 1.45)), rows, cols, x, y });
  }
  fits.sort((p, q) => p.off - q.off);
  const { rows, cols, x, y } = fits[0] ?? { rows: 1, cols: 3, x: gw / 3, y: gh };
  const count = Math.min(N, rows * cols);
  const from = on >= 0 ? Math.max(0, on - count + 1) : 0;
  const slim = y < (w ? 42 : 60);
  return { ...drawn, body: html`${head ? html`<div class="top"><div class="nm">${name}</div><div class="sub">${on >= 0 ? picked.name : "No scene"}</div></div>` : nothing}<div class="grid" style=${`top:${H}px;grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${rows},minmax(0,1fr))`}>${list.slice(from, from + count).map((scene, k) => {
    const j = from + k;
    return slim ? glowing(scene, j) : html`<div class=${`cell${j === on ? " go" : ""}`}>${art(roomIn(scene.mood, x / y < 0.95))}<div class="dk"></div>${check}<div class="nm ink">${scene.name}</div></div>`;
  })}</div>` };
};

// ── routines: one house, four moments ────────────────────────────────────

interface Step {
  key: string;
  role: string;
  /** Its part of the line, and what it is called where the line has no part. */
  part: string;
  name: string;
}
interface Plan { icon: string; color: string; back: string; name: string; short: string; heat: number; steps: readonly Step[] }
const step = (key: string, role: string, part: string, name = part): Step => ({ key, role, part, name });
const PLANS: Readonly<Record<Routine, Plan>> = {
  night: { icon: "moon.fill", color: "#7d86e8", back: "#141b48", name: "Good Night", short: "Lights off, lock up", heat: 65, steps: [step("lock", "locks", "lock up"), step("garage", "garages", "", "garage closed"), step("lights", "lights", "lights off"), step("heat", "heat", "heat to")] },
  morning: { icon: "sun.max.fill", color: "#f0a35e", back: "#8a5f6c", name: "Good Morning", short: "Shades up, coffee on", heat: 70, steps: [step("shades", "shades", "shades up"), step("lights", "lights", "", "kitchen lights on"), step("plugs", "plugs", "coffee on"), step("heat", "heat", "heat to")] },
  leaving: { icon: "figure.walk.departure", color: "#5fa3a6", back: "#28505c", name: "Leaving", short: "Lights off, lock up", heat: 62, steps: [step("lights", "lights", "lights off"), step("tvs", "tvs", "", "TV and heater off"), step("heat", "heat", "heat to"), step("lock", "locks", "lock up")] },
  movie: { icon: "popcorn.fill", color: "#8a74f0", back: "#1c153f", name: "Movie Time", short: "Shades down, TV on", heat: 0, steps: [step("shades", "shades", "shades down"), step("lights", "lights", "lights low"), step("tvs", "tvs", "TV on")] },
};

/** What a routine does, in one line: a step with nothing in its role, or one
 * left out, is not in it. */
export function routineLine(t: Pick<LiveDraw, "option" | "role" | "sample">, short: boolean): string {
  const type = routineType(t);
  const plan = PLANS[type];
  const skip = t.option("skip");
  const out = Array.isArray(skip) ? skip : [];
  const heating = t.role("heat")[0];
  const picked = t.option("heat");
  const heat = typeof picked === "number" ? picked : inCelsius(heating) ? Math.round((plan.heat - 32) / 0.9) / 2 : plan.heat;
  const steps = plan.steps.filter((one) => !out.includes(one.key) && (t.sample || t.role(one.role).length > 0));
  if (short && steps.length === plan.steps.length) return plan.short;
  const named = (one: Step, words: string) => (one.key === "heat" ? `heat to ${heat}°` : words);
  const parts = steps.map((one) => named(one, one.part)).filter((one) => one !== "");
  const words = short ? parts.slice(0, 2) : parts.length > 0 ? parts : steps.map((one) => named(one, one.name));
  return sentence((words.length > 0 ? words : steps.map((one) => one.name)).join(", ")) || "Nothing to do";
}
const routineType = (t: Pick<LiveDraw, "option">): Routine => {
  const type = t.option("type");
  return type === "morning" || type === "leaving" || type === "movie" ? type : "night";
};

export const routine: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const type = routineType(t);
  const plan = PLANS[type];
  const name = t.name === t.face.name ? plan.name : t.name;
  const wide = b.w > (w ? 150 : 250);
  const drawn = { vars: `--c:${plan.color};--g:${plan.back}`, cls: b.low ? "lw" : wide ? "" : "sm" };
  if (b.low) {
    const view = type === "movie" ? "0 0 270 60" : type === "leaving" && !w ? "92 88 260 64" : w ? "165 22 140 122" : "84 78 270 67";
    // The picture lies behind the words and comes up slowly to the right.
    const behind = wide ? html`<div class="lwp">${picture(view, type === "movie" ? FILM : SKIES[type](false), type !== "movie" && w ? "xMaxYMid meet" : "xMaxYMid slice")}</div>` : nothing;
    return { ...drawn, body: html`${behind}<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 9 : 12}px;padding:0 ${w ? 11 : 15}px`}>${t.symbol(plan.icon, w ? 19 : 23)}<div class="col sp"><div class="nm ink">${name}</div>${b.w < (w ? 120 : 200) ? nothing : html`<div class="sub ink" style="color:#fffc">${routineLine(t, true)}</div>`}</div></div>` };
  }
  const sky = picture(wide ? (w ? "0 14 360 200" : "0 0 360 190") : type === "movie" ? "150 6 214 147" : "104 50 214 147", SKIES[type](!wide), wide ? "xMaxYMid slice" : "xMidYMid slice");
  const line = routineLine(t, false);
  const wrap = w ? "white-space:normal;line-height:1.12" : "";
  return { ...drawn, body: html`${sky}<div class="dim"></div><div class="pad"><div class="end">${wide ? html`<div class=${`${w && b.h < 90 ? "nm" : "val"} ink`}>${name}</div>` : html`<div class="nm ink" style=${wrap}>${name}</div>`}${w && !wide ? nothing : html`<div class="sub ink" style="color:#fffc">${wide && (!w || line.length < 33) ? line : routineLine(t, true)}</div>`}</div></div>` };
};

// ── the house buttons ────────────────────────────────────────────────────

/** What each does. What it finds to do is for the device to say: the panel
 * asks nothing of the integration's own actions. */
const HOUSE: Readonly<Record<string, { icon: string; color: string; lines: readonly string[] }>> = {
  leaving: { icon: "figure.walk.departure", color: "#4f9dff", lines: ["Lights off, lock up", "Off and lock up", "Lights off"] },
  lockup: { icon: "lock.fill", color: "#ff9f0a", lines: ["Lock every door", "Lock the doors", "Lock doors"] },
  hush: { icon: "speaker.slash.fill", color: "#a886ff", lines: ["Stop the music", "Music off"] },
  check: { icon: "checklist", color: "#ff453a", lines: ["See what is still open", "What is open", "Look over"] },
};

export const house: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const type = t.entity?.entity_id.slice("house.".length) ?? "leaving";
  const h = HOUSE[type] ?? HOUSE.leaving!;
  const icon = t.icon === "" || t.icon === t.face.icon ? h.icon : t.icon;
  const flat = b.h < (w ? 84 : 100);
  const row = flat && b.w > 150;
  const words = html`<div class="col"><div class="nm">${t.name}</div><div class="sub">${fitting(b.w - (row ? (w ? 53 : 71) : w ? 20 : b.w < 120 ? 24 : 28), w ? 11.5 : 12.5, ...h.lines)}</div></div>`;
  const well = html`<div class="well">${t.symbol(icon, w ? 15 : 19)}</div>`;
  const drawn = { vars: `--c:${h.color}`, cls: "due" };
  if (row) return { ...drawn, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 11}px;padding:0 ${w ? 8 : 11}px`}>${well}${words}</div>` };
  if (flat) return { ...drawn, body: html`<div class="pad" style=${`padding:${w ? "8px 8px" : "11px 12px"}`}><span style="color:var(--c)">${t.symbol(icon, w ? 18 : 23)}</span><div class="end">${words}</div></div>` };
  return { ...drawn, body: html`<div class="pad" style=${b.w < 120 ? "padding:12px" : ""}>${well}<div class="end">${words}</div></div>` };
};

export const SCENES_STYLES = `
.k-scenes .rmart,.k-routine .rmart{position:absolute;inset:0;width:100%;height:100%;display:block}
.k-scenes .top{position:absolute;left:14px;right:14px;top:12px;display:flex;align-items:baseline;gap:7px}.k-scenes .top .nm{flex:none;max-width:70%}.wx .k-scenes .top{left:10px;right:10px;top:7px}
.k-scenes .grid{position:absolute;left:6px;right:6px;bottom:6px;display:grid;gap:6px}.wx .k-scenes .grid{left:4px;right:4px;bottom:4px;gap:4px}
.k-scenes .cell{position:relative;background:#08090c;overflow:hidden;border-radius:16px;min-width:0}.wx .k-scenes .cell{border-radius:12px}
.k-scenes .cell .rmart{opacity:.7;filter:saturate(.9)}.k-scenes .cell.go .rmart{opacity:1;filter:none}
.k-scenes .cell:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff1c}.k-scenes .cell.go:after{box-shadow:inset 0 0 0 2.5px #fff}
.k-scenes .dk{position:absolute;inset:38% 0 0;background:linear-gradient(transparent,#0009)}.k-scenes .cell .nm{position:absolute;left:11px;right:6px;bottom:8px}.wx .k-scenes .cell .nm{left:8px;right:2px;bottom:6px}
.k-scenes .ck1{position:absolute;right:8px;top:8px;width:20px;height:20px;border-radius:50%;background:#fff;color:#16181c;display:grid;place-items:center;transform:scale(0)}.wx .k-scenes .ck1{width:16px;height:16px;right:6px;top:6px}.k-scenes .go .ck1{transform:none}
.k-scenes .glw{position:absolute;inset:0;opacity:.82}.k-scenes .go .glw{opacity:1}.k-scenes .cell.lo{border-radius:15px}.wx .k-scenes .cell.lo{border-radius:12px}.k-scenes .cell.lo .nm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 5px;text-align:center;font-size:13.5px;text-shadow:0 1px 3px #0009}.k-scenes .cell.lo .nm span{overflow:hidden;text-overflow:ellipsis}.wx .k-scenes .cell.lo .nm{font-size:13px}.k-scenes .stp0{position:absolute;overflow:hidden;border-radius:16px}.k-scenes .stp0>div{position:absolute;inset:0;display:flex}.k-scenes .stp0 .cell{flex:none}
.k-scenes .rol{position:absolute;inset:0}.k-scenes .rol>div{position:absolute;inset:0;background:#08090c;overflow:hidden}.k-scenes.one .rol .rmart{opacity:.7}.k-scenes.one .rol .go .rmart{opacity:1}.k-scenes .val.cut{padding-bottom:4px;margin-bottom:-4px;overflow:hidden;text-overflow:ellipsis}
.k-scenes .dots{display:flex;gap:5px;align-items:center}.k-scenes .dots i{width:5px;height:5px;border-radius:3px;background:#ffffff70}.k-scenes .dots i.o{width:14px;background:#fff}.wx .k-scenes .dots{gap:4px}.wx .k-scenes .dots i{width:4px;height:4px}.wx .k-scenes .dots i.o{width:11px}
.k-routine .dim{position:absolute;inset:0;background:linear-gradient(transparent 46%,#06081480 84%)}.k-routine.sm .dim{background:linear-gradient(transparent 38%,#060814b8 72%)}.k-routine.lw,.wx .k-routine.lw{background:var(--g)}.k-routine .lwp{position:absolute;top:0;bottom:0;right:0;width:70%;-webkit-mask:linear-gradient(90deg,transparent 14%,#000 71%);mask:linear-gradient(90deg,transparent 14%,#000 71%)}.k-routine .lwp .car0{display:none}
.k-house .well{color:#fffc;background:#ffffff1c}.k-house.due .well{background:var(--c);color:#fff}`;
