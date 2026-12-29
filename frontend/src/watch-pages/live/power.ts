// The stills of a plug and of a machine that has to finish. The mock's drawings
// are in 60-scenes-alarm-timer.js.

import { html, nothing } from "lit";
import { humanize } from "../model.js";
import type { LiveEntity } from "../live-tiles.js";
import { art, fitting, clockWords, heard, kilowatts, lg, minutesOf, rg, sentence, wordsOf } from "./art.js";
import { dressFile } from "./dress/load.js";
import { type LiveDraw, type LiveStill, clamp, grown, isGone, numberOf, valueWords } from "./kit.js";
import { isTall, tallAppliance } from "./tall.js";

// ── a plug ───────────────────────────────────────────────────────────────

/** The last hour of a coffee maker, as a shape: minutes ago, from 0 to 1. The
 * panel has no history to draw. */
const wobble = (n: number, k: number): number => Math.sin(n * 1.7 + k) * 0.5 + Math.sin(n * 0.61 + k * 2) * 0.35 + Math.sin(n * 3.1 + k * 0.7) * 0.15;
const PATTERN = {
  brew: (n: number) => { const c = ((n % 46) + 46) % 46; return c < 9 ? 1 : c < 34 ? 0.1 + 0.04 * wobble(n, 3) + (n % 7 < 2 ? 0.22 : 0) : 0.07; },
  heat: (n: number) => { const c = ((n % 22) + 22) % 22; return c < 13 ? 1 + 0.015 * wobble(n, 1) : 0.06; },
  even: (n: number) => 1 + 0.13 * wobble(n, 118),
};

const PLUG_ICONS: readonly (readonly [RegExp, string])[] = [
  [/coffee|kettle|espresso/, "cup.and.saucer.fill"], [/heater|radiator|heating/, "heater.vertical.fill"], [/\btv\b|televis/, "tv.fill"], [/lamp|light/, "lamp.desk.fill"], [/fan/, "fan.fill"],
];
/** The kind's own symbols: a plug that says what is on it is drawn with that. */
const PLAIN_PLUGS: ReadonlySet<string> = new Set(["switch.2", "togglepower", "powerplug.fill"]);

export const plug: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const wide = b.w > (w ? 150 : 250);
  const meter = heard(t, "power");
  const e = t.entity;
  const gone = !t.sample && isGone(e);
  const on = t.sample || e?.state === "on";
  const watts = t.sample ? 940 : kilowatts(meter) === undefined ? undefined : kilowatts(meter)! * 1000;
  const value = gone ? "" : !on ? "Off" : watts === undefined ? "On" : watts >= 1000 ? valueWords((watts / 1000).toFixed(1), "kW") : valueWords(String(Math.round(watts)), "W");
  // A meter that never starts again is not what it used today.
  const energy = heard(t, "energy");
  const day = energy !== undefined && /\b(today|daily|day)\b/.test(wordsOf(energy)) ? numberOf(energy) : undefined;
  const used = t.sample ? "0.6 kWh" : day === undefined || day < 0.05 ? "" : `${day.toFixed(1)} kWh`;
  const words = `${wordsOf(e)} ${t.name.toLowerCase()}`;
  const symbol = PLAIN_PLUGS.has(t.icon) ? (PLUG_ICONS.find(([word]) => word.test(words))?.[1] ?? "powerplug.fill") : t.icon;
  const icon = html`<span class="ic0">${t.symbol(symbol, b.low ? (w ? 18 : 23) : w ? 20 : 27)}</span>`;
  const sub = gone ? "Offline" : used !== "" ? `${used}${w && !wide ? "" : " today"}` : !on ? "Tap to turn on" : watts === undefined ? "" : "On";
  const quiet = !on || watts === undefined;
  const shape = /heater|radiator|heating|boiler|iron/.test(words) ? { of: PATTERN.heat, from: -12 } : t.sample || /coffee|kettle|espresso|toaster/.test(words) ? { of: PATTERN.brew, from: -8 } : { of: PATTERN.even, from: 0 };
  const P = Array.from({ length: 61 }, (_, i) => `${i ? "L" : "M"}${i * 2} ${(38 - (shape.of(i + shape.from) / 1.18) * 34).toFixed(1)}`).join("");
  const line = (style: string) => (quiet ? nothing : art(`<svg class="ln" viewBox="0 0 120 40" preserveAspectRatio="none" style="${style}" aria-hidden="true"><defs>${lg("plg1", [0, "#ffcf33", 0.42], [1, "#ffcf33", 0.02])}</defs><path d="${P}V40H0z" fill="url(#plg1)"/><path d="${P}" fill="none" stroke="#ffcf33" stroke-width="${w ? 1.6 : 2}" stroke-linejoin="round"/></svg>`));
  const steps = on ? html`<div class="stp" style=${`${b.low && !w ? "left:24px;right:24px;" : ""}--x:0%`}><b></b><b></b><b></b><b></b><b></b><i></i></div>` : nothing;
  const pb = w ? 14 : 22;
  const picture = { vars: "--c:#ffcf33", cls: gone ? "gone" : on ? "on" : "" };
  if (b.low) {
    // The line stands between the name and the number, or not at all.
    const nameEnd = (w ? 38 : 53) + t.name.length * (w ? 7 : 7.6);
    return { ...picture, body: html`${wide && nameEnd < b.w * (w ? 0.46 : 0.44) ? line(`left:${w ? 46 : 44}%;width:${w ? 25 : 33}%;top:${w ? 10 : 12}px;height:${b.h - (w ? 22 : 28)}px`) : nothing}<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 11}px;padding:0 ${w ? 10 : 15}px ${on ? (w ? 5 : 9) : 0}px`}>${icon}<div class="col sp"><div class="nm">${t.name}</div>${!gone && (!wide || w || sub === "") ? nothing : html`<div class="sub">${sub}</div>`}</div><div class="val" style=${`font-size:${w ? 16 : 19}px`}>${value}</div></div>${steps}` };
  }
  if (wide) {
    const top = w ? 34 : 48;
    return { ...picture, body: html`${line(`top:${top}px;height:${b.h - top - pb - (w ? 0 : 2)}px;width:100%`)}<div class="pad"><div class="row" style="align-items:flex-start">${icon}<div class="col sp"><div class="nm">${t.name}</div><div class="sub">${sub}</div></div><div class="val">${value}</div></div></div>${steps}` };
  }
  const one = !w && b.h < 140 && !quiet;
  const top = w ? 31 : 46;
  const bottom = pb + (w ? 32 : one ? 25 : 42);
  return { ...picture, body: html`${!w && b.h - top - bottom > 14 ? line(`top:${top}px;height:${b.h - top - bottom}px;width:100%`) : nothing}<div class="pad" style=${`padding-bottom:${on ? pb : w ? 9 : 14}px`}><div class="row" style="justify-content:space-between;align-items:flex-start">${icon}<div class="val">${value}</div></div><div class="end">${one
    ? html`<div class="row" style="justify-content:space-between;align-items:baseline"><div class="nm">${t.name}</div>${t.name.length * 8 + 54 > b.w - 30 ? nothing : html`<div class="sub">${used}</div>`}</div>`
    : html`<div class="nm">${t.name}</div>${sub === "" ? nothing : html`<div class="sub">${sub}</div>`}`}</div></div>${steps}` };
};

export const PLUG_STYLES = `
.k-plug .val small{margin-left:3px}.k-plug .ln{position:absolute;left:0;right:0}.k-plug .ln path{vector-effect:non-scaling-stroke}.k-plug .ic0{color:#ffffffb8}.k-plug.on .ic0{color:var(--c)}.k-plug:not(.on) .val{opacity:.62}
.k-plug .stp{position:absolute;left:16px;right:16px;bottom:10px;height:4px;border-radius:2px;background:#ffffff2e;display:flex;justify-content:space-between;align-items:center}.wx .k-plug .stp{left:13px;right:13px;bottom:7px;height:3px}.k-plug .stp b{width:4px;height:4px;border-radius:50%;background:#ffffff9c}.wx .k-plug .stp b{width:3px;height:3px}.k-plug .stp i{position:absolute;top:50%;left:var(--x);width:10px;height:10px;margin:-5px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #0009}.wx .k-plug .stp i{width:8px;height:8px;margin:-4px}`;

// ── an appliance ─────────────────────────────────────────────────────────

type Machine = "washer" | "dryer" | "dish" | "oven" | "coffee" | "fridge";
const MACHINES: Readonly<Record<Machine, { color: string; name: string; phase: string }>> = {
  washer: { color: "#3aa0ff", name: "Washer", phase: "Washing" },
  dryer: { color: "#ffab3d", name: "Dryer", phase: "Drying" },
  dish: { color: "#2cc3c0", name: "Dishwasher", phase: "Washing" },
  oven: { color: "#ff6a35", name: "Oven", phase: "Baking" },
  coffee: { color: "#b8763f", name: "Coffee maker", phase: "Brewing" },
  fridge: { color: "#5c9ed1", name: "Fridge", phase: "Door open" },
};
const machineOf = (t: Pick<LiveDraw, "option">): Machine => {
  const picked = String(t.option("type"));
  return Object.hasOwn(MACHINES, picked) ? (picked as Machine) : "washer";
};
/** A coffee maker and a fridge have no door to look through: they are always
 * drawn whole. */
const isAlwaysWhole = (type: Machine): boolean => type === "coffee" || type === "fridge";
export const isWholeMachine = (t: Pick<LiveDraw, "option">): boolean => t.option("look") === "machine" || isAlwaysWhole(machineOf(t));

/** What the drawing reads of a machine. */
export interface Work {
  mode: "run" | "done" | "off";
  /** What it does now, in its own words. */
  phase: string;
  /** Minutes left, where a sensor says so. */
  left: number | undefined;
  /** How far it is, from 0 to 1. */
  part: number | undefined;
}

const RUNS = /run|wash|brew|grind|rins|spin|dry|heat|cool|bak|steam|soak|drain|cook|\bon\b|active|start|in ?use|progress/;
const RESTS = /^(off|idle|ready|standby|not |no |paused|unplugged)/;
const DONE = /finish|complete|\bend(ed)?\b|\bdone\b|emptied/;

export function workOf(t: Pick<LiveDraw, "entity" | "role">, now = Date.now()): Work {
  const role = (name: string) => t.role(name).find((one) => !isGone(one));
  const kind = (e: LiveEntity | undefined) => String(e?.attributes?.device_class ?? "");
  const own = isGone(t.entity) ? undefined : t.entity;
  const ownIsTime = kind(own) === "duration" || kind(own) === "timestamp";
  const said = own?.entity_id.startsWith("switch.") || ownIsTime ? role("state") : own ?? role("state");
  const words = (said?.state ?? "").toLowerCase().replaceAll("_", " ");
  const left = minutesOf(role("left") ?? (ownIsTime ? own : undefined), now);
  const progress = numberOf(role("done"));
  const watts = kilowatts(role("power"));
  const mode: Work["mode"] = said !== undefined ? (DONE.test(words) ? "done" : !RESTS.test(words) && RUNS.test(words) ? "run" : "off")
    : watts !== undefined ? (watts > 0.01 ? "run" : "off") : left !== undefined && left > 0 ? "run" : "off";
  // Without a sensor for how far it is, the ring is the last hour of it.
  const part = progress !== undefined ? clamp(progress / 100, 0, 1) : left !== undefined ? clamp(1 - left / 60, 0.04, 1) : undefined;
  return { mode, phase: /^(on|run(ning)?|active|started|in progress)$/.test(words) || said === undefined ? "Running" : sentence(humanize(words)), left: left === 0 ? undefined : left, part };
}

/** A coffee maker, which may be a plain switch. A pot is done in minutes: one
 * that is on for longer is only on. */
function coffeeWork(t: LiveDraw): Work & { word?: string } {
  const own = isGone(t.entity) ? undefined : t.entity;
  const watts = kilowatts(heard(t, "power"));
  const said = heard(t, "state");
  if (own?.entity_id.startsWith("switch.") && said === undefined) {
    const on = own.state === "on";
    if (watts === undefined) return { mode: on ? "run" : "off", phase: "On", left: undefined, part: undefined };
    return { mode: on && watts > 0.1 ? "run" : "off", phase: "Brewing", left: undefined, part: undefined, ...(on ? { word: "On" } : {}) };
  }
  const work = workOf(t);
  return { ...work, phase: work.phase === "Running" ? "Brewing" : work.phase };
}

/** How cold a fridge is and how its door stands. */
function fridgeOf(t: LiveDraw): { open: boolean | undefined; cold: string | undefined; since: Date | undefined } {
  if (t.sample) return { open: false, cold: "37°", since: undefined };
  const own = isGone(t.entity) ? undefined : t.entity;
  const door = own?.entity_id.startsWith("binary_sensor.") ? own : heard(t, "door");
  const degrees = numberOf(own?.entity_id.startsWith("sensor.") && kilowatts(own) === undefined && numberOf(own) !== undefined ? own : heard(t, "temperature"));
  const since = door?.last_changed === undefined ? undefined : new Date(door.last_changed);
  return { open: door === undefined ? undefined : door.state === "on", cold: degrees === undefined ? undefined : `${Math.round(degrees)}°`, since: since !== undefined && Number.isFinite(since.getTime()) ? since : undefined };
}

const HOLES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<circle cx="${(50 + 25 * Math.cos((i * Math.PI) / 6)).toFixed(1)}" cy="${(50 + 25 * Math.sin((i * Math.PI) / 6)).toFixed(1)}" r="1.500"/>`).join("");
const FINS = '<path d="M50 19v7M23.200 65.500l6-3.500M76.800 65.500l-6-3.500" stroke="#ffffff40" stroke-width="3.500" stroke-linecap="round"/>';
const FRONT: Readonly<Record<Exclude<Machine, "coffee" | "fridge">, (run: boolean, fast: boolean) => string>> = {
  washer: (run, fast) => `<circle cx="50" cy="50" r="31" fill="url(#ap3)"/><g fill="#0000002e">${HOLES}</g><g clip-path="url(#apc)"><g class="drum ${run ? (fast ? "fast" : "slow") : ""}">${FINS}<path d="M27 60q6-15 18-9 8-10 17 0 10-1 11 11-7 15-23 15T27 60z" fill="#d95f4d"/><path d="M33 66q2-12 13-8 9-6 14 5-3 12-14 12t-13-9z" fill="#f2e6d2"/><path d="M54 60q10-7 17 3-3 11-14 12-7-7-3-15z" fill="#3f5f9e"/><path d="M37 56q6-6 12 0" stroke="#b34738" stroke-width="1.500" fill="none"/></g>${run ? '<path class="wat" d="M10 58q10-4 20 0t20 0 20 0 20 0 20 0v30H10z" fill="#5fc0ff" opacity=".5"/>' : ""}</g>`,
  dryer: (run) => `<circle cx="50" cy="50" r="31" fill="url(#ap4)"/><g fill="#00000033">${HOLES}</g><g clip-path="url(#apc)"><g class="drum ${run ? "slow" : ""}">${FINS}<path d="M25 64q3-13 15-9 9-9 18-1 12-3 17 9-4 18-25 18T25 64z" fill="#7fa6a0"/><path d="M30 69q4-11 15-7 9-5 14 4-2 13-15 13t-14-10z" fill="#f0e3cd"/><path d="M53 66q9-8 18 0-3 12-15 12-6-5-3-12z" fill="#d98b4e"/></g></g>`,
  dish: (run) => `<rect x="19" y="19" width="62" height="62" rx="9" fill="url(#ap5)"/><g fill="none" stroke="#dff6f6" stroke-width="1.300" opacity=".65"><path d="M23 44h54M23 70h54"/></g><g fill="#cfeeee" fill-opacity=".34" stroke="#eafafa" stroke-width="1.400">${[27, 41, 55].map((x) => `<path d="M${x} 28h9l-1.500 15h-6z"/>`).join("")}<path d="M68 31h7v11q0 1-1 1h-6z" fill="#f0a45c" fill-opacity=".9" stroke="none"/></g>${[70, 58, 46, 34].map((x, i) => `<circle cx="${x}" cy="58.500" r="11" fill="${["#b9cfd0", "#cfe0e0", "#e2edec", "#f7faf9"][i]}"/><circle cx="${x}" cy="58.500" r="7" fill="none" stroke="#7fa3a5" stroke-width=".9" opacity=".7"/>`).join("")}${run ? '<g class="arm"><path d="M34 75.500h32" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/></g><g class="spr" stroke="#aef4f2" stroke-width="1.200" stroke-linecap="round" fill="none"><path d="M40 73L33 50M50 73V46M60 73l7-23M45 73l-4-24M55 73l4-24" stroke-dasharray="4 5"/></g>' : '<path d="M34 75.500h32" stroke="#ffffff80" stroke-width="2.400" stroke-linecap="round"/>'}`,
  oven: (run) => `<rect x="19" y="19" width="62" height="62" rx="9" fill="${run ? "url(#ap6)" : "#191a1e"}"/><path d="M24 26h52M24 74h52" stroke="${run ? "#ffd08a" : "#55585f"}" stroke-width="2" stroke-linecap="round" stroke-dasharray="7 3"/><path d="M21 60h58" stroke="#00000070" stroke-width="1.500"/><path d="M31 49q19-17 38 0z" fill="${run ? "#d98a3f" : "#565a62"}"/><path d="M38 45q3-3 6-3M48 41q4-1 7 1" stroke="#fff6" stroke-width="1.400" stroke-linecap="round" fill="none"/><path d="M28 49h44l-4 9q-1 1-2 1H34q-1 0-2-1z" fill="${run ? "#5a2516" : "#3a3d43"}"/>`,
};
const FRONT_DEFS = `<defs><clipPath id="apc"><circle cx="50" cy="50" r="31"/></clipPath>${lg("ap1", [0, "#f0f2f5"], [0.5, "#9aa0aa"], [1, "#5c616a"])}${lg("ap2", [0, "#5f646d"], [1, "#c9ced6"])}${lg("ap3", [0, "#1f3550"], [1, "#345a80"])}${lg("ap4", [0, "#4a3420"], [1, "#7a5228"])}${lg("ap5", [0, "#123f45"], [1, "#1e6a6e"])}${rg("ap6", 50, 74, 52, [0, "#ffb04a"], [0.5, "#e0561f"], [1, "#5a1a10"])}</defs>`;

/** How wide the picture of the whole machine is for its height: the app's own
 * pictures (`Machines/` there), kept small in `dress/files`. */
const WHOLE: Readonly<Record<Machine, number>> = { washer: 0.758, dryer: 0.758, dish: 0.8, oven: 0.78, coffee: 0.667, fridge: 0.506 };
const OPEN_FRIDGE = 0.758;
/** The words of one that is done. */
const FULL = { done: "Done", all: "Done, still full", sub: "Still full", short: "Still full", line: "Done, tap when empty", tap: "Tap when empty", small: "Emptied? Tap", button: "I emptied it" };
const POURED: typeof FULL = { done: "Ready", all: "Coffee is ready", sub: "Coffee is ready", short: "Ready", line: "Ready, tap when poured", tap: "Tap when poured", small: "Poured? Tap", button: "I poured it" };

const SAMPLE_WORK: Work = { mode: "run", phase: "Rinsing", left: 24, part: 0.633 };

const applianceIn: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const wide = b.w > (w ? 150 : 250);
  const type = machineOf(t);
  const says = type === "coffee" ? POURED : FULL;
  const machine = MACHINES[type];
  const gone = !t.sample && isGone(t.entity);
  const fridge = type === "fridge" ? fridgeOf(t) : undefined;
  const s: Work & { word?: string } = fridge ? { mode: fridge.open ? "run" : "off", phase: "Door open", left: undefined, part: undefined }
    : t.sample ? { ...SAMPLE_WORK, phase: type === "washer" ? SAMPLE_WORK.phase : machine.phase } : type === "coffee" ? coffeeWork(t) : workOf(t);
  const run = s.mode === "run";
  const done = s.mode === "done";
  const minutes = s.left === undefined ? undefined : Math.max(1, Math.ceil(s.left));
  const left = minutes === undefined ? "" : minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min left` : `${minutes} min left`;
  const open = fridge?.open && fridge.since ? Math.max(1, Math.ceil((Date.now() - fridge.since.getTime()) / 60_000)) : undefined;
  const openFor = open === undefined ? undefined : open >= 60 ? `${Math.floor(open / 60)} h${open % 60 ? ` ${open % 60} min` : ""}` : `${open} min`;
  const rest = fridge ? fridge.cold ?? (fridge.open === undefined ? "No reading" : "Closed") : s.word ?? "Off";
  const what = gone ? "Offline" : run ? s.phase : done ? says.done : rest;
  // The name of the sensor is not the name of the machine.
  const name = t.name === t.face.name ? machine.name : t.name.replace(/\s+(status|state|job state|machine state|operation state|remaining time|time (left|remaining))$/i, "").replace(type === "fridge" ? /\s+(door|temperature)$/i : type === "coffee" ? /\s+(plug|switch)$/i : /$^/, "") || t.name;
  const round = type === "washer" || type === "dryer";
  const whole = isWholeMachine(t);
  const aspect = fridge?.open ? OPEN_FRIDGE : WHOLE[type];
  const door = (d: number) => {
    if (whole || type === "coffee" || type === "fridge") return html`<div class="whole" style=${`height:${d}px;width:${(d * aspect).toFixed(1)}px`}><img alt="" src=${dressFile(`machine-${type}-${s.mode}.webp`)} />${done ? html`<div class="tick">${t.symbol("checkmark", Math.max(9, d * 0.12))}</div>` : nothing}</div>`;
    const f = run ? (s.part ?? 0) * 100 : done ? 100 : 0;
    const shape = round ? '<circle cx="50" cy="50" r="46.500"' : '<rect x="3.500" y="3.500" width="93" height="93" rx="21"';
    const ring = f <= 0 ? "" : `${shape} class="pr0" pathLength="100" stroke-dasharray="100 200" stroke-dashoffset="${(100 - f).toFixed(1)}"${round ? ' transform="rotate(-90 50 50)"' : ""}/>`;
    return html`<div class=${`door ${s.mode}`} style=${`width:${d}px;height:${d}px`}>${art(`<svg viewBox="0 0 100 100" width="${d}" height="${d}" aria-hidden="true">${FRONT_DEFS}${shape} class="tr0"/>${ring}${round ? '<circle cx="50" cy="50" r="40" fill="url(#ap1)"/><circle cx="50" cy="50" r="34" fill="url(#ap2)"/>' : '<rect x="10" y="10" width="80" height="80" rx="15" fill="url(#ap1)"/><rect x="16" y="16" width="68" height="68" rx="11" fill="url(#ap2)"/>'}${FRONT[type](run, /spin/i.test(s.phase))}${round ? '<path d="M27 41q6-14 20-17" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".45"/>' : '<path d="M24 22h20L22 50V26q0-3 2-4z" fill="#fff" opacity=".13"/>'}</svg>`)}${done ? html`<div class="tick">${t.symbol("checkmark", d * 0.24)}</div>` : nothing}</div>`;
  };
  // How far it is, where no ring says it.
  const bar = whole && run && s.part !== undefined ? html`<div class="far"><i style=${`width:${(s.part * 100).toFixed(1)}%`}></i></div>` : nothing;
  const picture = { vars: `--c:${done ? "#30c55a" : machine.color}`, cls: `${s.mode}${gone ? " gone" : ""}` };
  const button = wide && done ? html`<div class="btn" style=${`padding:0 ${w ? 12 : 16}px`}>${says.button}</div>` : nothing;
  // A fridge has nothing that comes to an end: it stays as it was.
  if (isTall(b) && !fridge) {
    const word = gone ? "Offline" : done ? says.done : rest;
    return { ...picture, body: tallAppliance(t, { mode: gone ? "off" : s.mode, word, phase: s.phase, minutes, part: s.part, name, color: machine.color, still: says.sub, button: says.button }) };
  }
  if (b.low) {
    const sub = fridge && !gone ? (run ? (openFor === undefined ? what : wide ? `Door open for ${openFor}` : `Open ${openFor}`) : wide && fridge.cold !== undefined && fridge.open === false ? `${what}, closed` : what)
      : done ? (w ? (wide ? says.line : says.short) : says.all) : wide ? (run && left !== "" ? fitting(b.w - (w ? 57 : 71), w ? 11.5 : 12.5, `${what}, ${left}`, left) : what) : run && left !== "" ? left : what;
    return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 12}px;padding:0 ${w ? 8 : 9}px 0 ${w ? 5 : 7}px`}>${door(whole ? b.h - (w ? 8 : 10) : w ? 36 : 43)}<div class="col sp"><div class="nm">${name}</div><div class="sub">${sub}</div>${bar}</div>${w ? nothing : button}</div>` };
  }
  if (wide) {
    const d = whole ? Math.min(b.h - (w ? 14 : 20), b.w * (w ? (done ? 0.4 : 0.5) : 0.44)) : Math.min(b.h - (w ? 16 : 24), w ? (done ? 72 : 92) : 128);
    const until = w || s.left === undefined || s.left >= 1440 ? "" : `, done at ${clockWords(new Date(Date.now() + s.left * 60_000))}`;
    const sub = gone ? "" : fridge ? (run ? [openFor === undefined ? undefined : `For ${openFor}`, fridge.cold].filter(Boolean).join(", ") : fridge.cold === undefined ? "" : fridge.open === undefined ? "Inside" : "Closed")
      : run ? (left === "" ? "" : `${left}${until}`) : done ? says.sub : type === "coffee" ? (s.word === undefined && t.entity?.entity_id.startsWith("switch.") ? "Tap to start" : "Not brewing") : "Ready";
    return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 11 : 18}px;padding:0 ${w ? 9 : 16}px 0 ${w ? 8 : 12}px`}>${door(d)}<div class="col sp"><div class="nm">${name}</div><div class="val" style=${`margin:${w ? 2 : 4}px 0 ${w ? 2 : 3}px;overflow:hidden;text-overflow:ellipsis;padding-bottom:3px;margin-bottom:${w ? -1 : 0}px;${what.length > 12 || (w && what.length > 8) ? `font-size:${w ? (what.length > 11 ? 13.5 : 16) : 20}px` : ""}`}>${what}</div>${w && done || sub === "" ? nothing : html`<div class="sub">${sub}</div>`}${w && done ? html`<div style="display:flex;margin-top:6px">${button}</div>` : nothing}${bar}</div>${w ? nothing : button}</div>` };
  }
  const words = b.tall || b.h > (w ? 90 : 140);
  const small = b.h < (w ? 84 : 130);
  // On the watch's smallest the picture says which one it is.
  const oneLine = whole && w && small;
  const d = whole ? Math.floor(Math.min((b.w - (w ? 16 : 20)) / aspect, b.h - (w ? (oneLine ? 31 : 46) : 58) - (run ? 6 : 0))) : Math.floor(Math.min(b.w - (w ? 20 : 22), b.h - (words ? (w ? 48 : b.h > 170 ? 82 : 62) : w ? 42 : 58)));
  const first = small && run && minutes !== undefined ? `${minutes} min` : name;
  const second = done ? (w && small ? says.small : says.tap) : fridge && run && !gone && openFor !== undefined ? `Open ${openFor}` : first !== name ? name : run && left !== "" ? left : what;
  return { ...picture, body: html`${!whole && !w && b.h > 170 ? html`<div class="panel"><b></b><i></i></div>` : nothing}<div class="pad" style=${`align-items:center;padding:${w ? "7px 3px 8px" : b.h > 170 ? `${whole ? 10 : 28}px 8px 13px` : "10px 4px 11px"}`}>${door(d)}<div class="end" style="text-align:center;max-width:100%"><div class="nm">${oneLine && (done || fridge) ? second : first}</div>${oneLine ? nothing : html`<div class="sub">${second}</div>`}${bar}</div></div>` };
};

/** Larger than its tall size it is drawn as there and made larger as a whole. */
const applianceLarge = grown(361, 252, applianceIn);
export const appliance: LiveStill = (t) => (machineOf(t) === "fridge" ? applianceIn : applianceLarge)(t);

export const APPLIANCE_STYLES = `
.k-appliance .door{position:relative;flex:none}.k-appliance .door>svg{display:block}.k-appliance .tr0,.k-appliance .pr0{fill:none;stroke-width:6;stroke:#ffffff1c}.k-appliance .pr0{stroke:var(--c);stroke-linecap:round}.k-appliance.off .door>svg{opacity:.7;filter:saturate(.35)}
.k-appliance .drum{transform-origin:50px 50px}.k-appliance .slow{animation:apr 3.4s cubic-bezier(.45,.1,.55,.9) infinite}.k-appliance .fast{animation:apr .7s linear infinite}@keyframes apr{to{transform:rotate(360deg)}}.k-appliance .wat{animation:apw 2.4s linear infinite}@keyframes apw{to{transform:translateX(-20px)}}.k-appliance .spr{animation:aps 1s linear infinite}@keyframes aps{to{stroke-dashoffset:-18}}.k-appliance .arm{transform-origin:50px 75px;animation:apa 1.3s ease-in-out infinite alternate}@keyframes apa{to{transform:scaleX(.25)}}
.k-appliance .tick{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23%;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;box-shadow:0 2px 10px #0007}
.k-appliance .whole{position:relative;flex:none}.k-appliance .whole img{display:block;width:100%;height:100%;filter:drop-shadow(0 3px 4px #0005)}.k-appliance .whole .tick{left:auto;top:auto;right:-4%;bottom:0;margin:0;width:auto;height:24%;min-height:17px;aspect-ratio:1}
.k-appliance .far{height:4px;margin-top:6px;border-radius:2px;background:var(--plate,#ffffff33);overflow:hidden}.wx .k-appliance .far{height:3px;margin-top:4px}.k-appliance .far i{display:block;height:100%;border-radius:2px;background:var(--c)}
.k-appliance .panel{position:absolute;left:14px;right:14px;top:12px;height:8px;display:flex;justify-content:space-between;align-items:center}.k-appliance .panel b{width:26px;height:7px;border-radius:3px;box-shadow:inset 0 0 0 1px #ffffff2e}.k-appliance .panel i{width:7px;height:7px;border-radius:50%;background:#ffffff38}.k-appliance.run .panel i{background:var(--c)}`;
