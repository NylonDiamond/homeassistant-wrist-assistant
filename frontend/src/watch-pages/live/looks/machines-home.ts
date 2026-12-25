// The stills of the bathroom scale, the clothes line, the zen garden and the
// robot with a face.

import { html, nothing } from "lit";
import { line, wordsWidth } from "../fit.js";
import { listOf, textOf } from "../words.js";
import { type LiveBox, type LiveDraw, type LiveStill, artId, called, markKey, clamp, clockWords, f, goneCls, heard, isGone, lg, lh, machineOf, minutesOf, numberOf, rg, rnd, scene, sensorOf, spell, stars, times, two } from "./machines-kit.js";

// ── the scale ────────────────────────────────────────────────────────────

const stepscale: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const weight = t.sample ? 164.2 : numberOf(t.entity);
  const hidden = t.option("hide") === true && weight !== undefined;
  const v = weight ?? 0;
  const W = f(b.w - (w ? 12 : 18));
  const H = f(b.h - (w ? 31 : 42));
  const px = w ? 7.4 : 9.6;
  let marks = "";
  // The drum is bent: its lines sink and fade to the edges.
  if (!hidden) for (let n = Math.floor(v - W / px / 2) - 3; n < v + W / px / 2 + 3; n++) {
    if (n < 0) continue;
    const x = W / 2 + (n - v) * px;
    const q = (x - W / 2) / (W / 2);
    const y = q * q * 5;
    const big = n % 5 === 0;
    marks += `<path d="M${f(x)} ${f(y)}v${big ? 14 : 8}" stroke="#fff" stroke-width="${big ? 1.8 : 1}" opacity="${f(Math.max(0, 1 - q * q * 0.75))}"/>`;
    if (big && (Math.abs(n) < 1000 || n % 10 === 0)) marks += `<text x="${f(x)}" y="${f(y + (w ? 26 : 31))}" font-size="${w ? 11.5 : 14.5}" opacity="${f(Math.max(0, 1 - q * q * 0.7))}">${n}</text>`;
  }
  const unit = t.sample ? "lb" : textOf(t.entity, "unit_of_measurement") ?? "";
  const said = hidden ? "Tap to see it" : weight !== undefined ? `${weight.toFixed(1)}${unit === "" ? "" : ` ${unit}`}` : !t.sample && t.entity?.state === "unavailable" ? "Offline" : w && b.cols < 9 ? "No weight" : "No weight yet";
  // The weights before are in the history, which a still does not read.
  const change = !t.sample || hidden || (w && b.cols < 9) ? "" : b.cols < 9 ? "Down 1.6" : "Down 1.6 in a week";
  const room = b.w - (w ? 18 : 28);
  const id = artId("sc");
  return {
    cls: goneCls(!t.sample && weight === undefined), vars: "--c:#ff5148",
    body: html`<div class="wn" style=${`height:${H}px`}>${scene({ w: W, h: H }, `<defs>${lh(id, [0, "#111318"], [0.2, "#111318", 0], [0.8, "#111318", 0], [1, "#111318"])}</defs>${marks}<rect width="${W}" height="${H}" fill="url(#${id})"/><path d="M${f(W / 2)} ${w ? 15 : 18}V3" stroke="#ff5148" stroke-width="2.200"/><path d="M${f(W / 2 - 5)} 0h10l-5 7z" fill="#ff5148"/>`)}</div><div class="tx" style=${`bottom:${w ? 5 : 9}px`}>${line("nm", said, room, w ? 13 : 14.5)}${change === "" ? nothing : line("sub", change, room - wordsWidth(said, w ? 13 : 14.5) - 6, w ? 11.5 : 12.5)}</div>`,
  };
};

// ── the clothes line: the wash hangs itself out, piece by piece ──────────

const SHIRT = "M-15 1L-6 -1Q0 5 6 -1L15 1L23 14L16 19L13 15V42H-13V15L-16 19L-23 14z";
const TOWEL = "M-15 0H15V46H-15z";
/** Its color, how wide it hangs, its shape and its folds. */
const CLOTHES: readonly (readonly [color: string, wide: number, shape: string, folds: string])[] = [
  ["#e9e2d2", 44, SHIRT, "M-6 14v26M5 20v20"],
  ["#c9603f", 30, TOWEL, "M-15 34h30M-15 38h30M-8 2v28M4 2v28"],
  ["#3f5c8f", 28, "M-13 0H13L15 50H3.500L0 16L-3.500 50H-15z", "M-13 5h26M0 5v10M-8 14v32M8 14v32"],
  ["#d9a441", 30, "M-12 0h9v20q0 4 5 7 4 3 1 6-4 3-8 0-7-5-7-12zM6 0h9v20q0 4 5 7 4 3 1 6-4 3-8 0-7-5-7-12z", "M-12 5h9M6 5h9M-12 8h9M6 8h9"],
  ["#8fae9b", 36, "M-8 -1L-6 -1Q0 9 6 -1L8 -1L9 16L20 46Q0 53 -20 46L-9 16z", "M-9 16h18M-6 20l-6 26M0 20v29M6 20l6 26"],
  ["#efe9df", 44, "M-17 0H17V34H-17z", "M-17 28h34M-9 2v24M7 2v24"],
  ["#5b4a7a", 44, SHIRT, "M-6 14v26M5 20v20"],
  ["#e8b9a0", 30, TOWEL, "M-15 6h30M-15 40h30M-7 8v30M6 8v30"],
];

interface Wash { mode: "run" | "done" | "off"; hung: number; line: string; big: string; gone: boolean }
export function washOf(t: LiveDraw, now = Date.now()): Wash {
  const w = t.box.watch;
  const n = w ? 5 : 8;
  // A piece hangs a little before its share is full, so the last one is up at the end.
  const hung = (share: number | undefined) => Math.min(n, Math.floor((share ?? 0.5) * n + 0.35));
  const run = (word: string, left: number | undefined, share: number | undefined): Wash => {
    const end = left === undefined ? undefined : `${word}, done at ${clockWords(t.sample ? new Date(2026, 0, 1, 22, 5) : new Date(now + left * 60_000))}`;
    const line = w ? (left === undefined ? word : `${spell(left)} left`) : word === "Paused" ? word : end ?? (share === undefined ? word : `${word}, ${Math.round(share * 100)}%`);
    return { mode: "run", hung: hung(share), line, big: w || left === undefined ? "" : spell(left), gone: false };
  };
  if (t.sample) return run("Rinsing", 24, 0.613);
  const machine = machineOf(t, sensorOf(t, "sensor", "binary_sensor", "switch"), now);
  if (machine.gone) return { mode: "off", hung: 0, line: "Offline", big: "", gone: true };
  if (machine.mode === "run" || machine.mode === "paused") return run(machine.word, machine.left, machine.share);
  const empty = { mode: "off", hung: 0, line: "Empty", big: "", gone: false } as const;
  // Somebody took it down after the end of the wash.
  const mark = machine.mode === "done" ? t.answers.mark(markKey(t, "emptied")) : undefined;
  if (mark?.at !== undefined && mark.n > 0 && mark.at >= (machine.since?.getTime() ?? 0) - 60_000) return empty;
  return machine.mode === "done" ? { mode: "done", hung: n, line: w ? "Done. Tap when empty" : "Done. Tap when you emptied it", big: "", gone: false } : { mode: "off", hung: 0, line: "Empty", big: "", gone: false };
}

const washline: LiveStill = (t) => {
  const s = washOf(t);
  const b = t.box;
  const w = b.watch;
  const [W, H] = [b.w, b.h];
  const k = w ? 0.76 : H > 140 ? 1.09 : 0.95;
  const n = w ? 5 : 8;
  const id = artId("li");
  const y0 = w ? 15 : 19;
  const rope = (x: number) => y0 + 4 * (w ? 7 : 11) * (x / W) * (1 - x / W);
  const clothes = CLOTHES.slice(0, n).map(([color, wide, shape, folds], i) => {
    const x = f((W * (i + 0.62)) / (n + 0.24));
    const h = wide * k * 0.33;
    const on = i < s.hung;
    const piece = on ? `<g transform="rotate(${s.mode === "run" ? f(rnd(i + 5) * 5 - 2.5) : 0}) scale(${k})"><path d="${shape}" fill="${color}"/><path d="${shape}" fill="url(#${id}s)"/><path d="${folds}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.400"/></g>` : "";
    return `<g transform="translate(${x} ${f(rope(x))})">${piece}<path d="M${f(-h)} -5v9M${f(h)} -5v9" stroke="#e7c691" stroke-width="${w ? 2.4 : 3.2}" stroke-linecap="round" opacity="${on ? 1 : 0.5}"/></g>`;
  }).join("");
  let line2 = "";
  for (let x = 0; x <= W + 8; x += 12) line2 += `${x === 0 ? "M" : "L"}${x} ${f(rope(Math.min(x, W)))}`;
  const sky = `<path d="M0 ${f(H * 0.78)}Q${f(W * 0.2)} ${f(H * 0.62)} ${f(W * 0.45)} ${f(H * 0.76)}T${f(W)} ${f(H * 0.7)}V${f(H)}H0z" fill="#4a4a70" opacity=".55"/>`;
  const dark = w ? 46 : 60;
  const room = W - (w ? 20 : 28) - (s.big === "" ? 0 : s.big.length * 11 + 6);
  return {
    cls: goneCls(s.gone), vars: "--c:#4aa8ff",
    body: html`${scene(b, `<defs>${lh(`${id}s`, [0, "#fff", 0.16], [0.45, "#fff", 0], [1, "#000", 0.26])}${lg(`${id}f`, [0, "#1a2233", 0], [0.55, "#131a2a", 0.92], [1, "#0e1422"])}</defs>${stars(w ? 12 : 26, (i) => rnd(i + 31) * W, (i) => rnd(i + 77) * H * 0.5, 0.6)}${sky}<path d="${line2}" fill="none" stroke="#f3ead8" stroke-width="${w ? 1.3 : 1.7}"/>${clothes}<rect y="${f(H - dark)}" width="${f(W)}" height="${dark}" fill="url(#${id}f)"/>`)}<div class="pad"><div class="end row" style="align-items:flex-end"><div class="col sp">${two(b, called(t, t.option("type") === "dryer" ? "Dryer" : "Washer"), s.line, room)}</div>${s.big === "" ? nothing : html`<div class="val ink">${s.big.split(" ").map((one, i) => (i % 2 === 0 ? one : html`<small> ${one} </small>`))}</div>`}</div></div>`,
  };
};

// ── the robot, as both of its looks read it ──────────────────────────────

interface Robot { mower: boolean; mode: "run" | "home" | "dock" | "pause" | "stuck" | "gone"; idle: boolean; battery: number | undefined; room: string | undefined; left: number | undefined; share: number | undefined; depth: number }
const MODES: Readonly<Record<string, Robot["mode"]>> = { cleaning: "run", mowing: "run", on: "run", returning: "home", docked: "dock", paused: "pause", idle: "pause", error: "stuck" };
const NO_ROOM = /^(none|ok|null|unknown|)$/i;

function robotOf(t: LiveDraw, sample: Partial<Robot>): Robot {
  if (t.sample) return { mower: false, mode: "run", idle: false, battery: 41, room: undefined, left: undefined, share: undefined, depth: 1, ...sample };
  const e = t.entity;
  const battery = numberOf(heard(t, "battery")) ?? numberOf(e, "battery_level");
  const room = heard(t, "room")?.state?.trim();
  const share = numberOf(heard(t, "done"));
  const speeds = listOf(e, "fan_speed_list");
  const grass = heard(t, "grass");
  const at = speeds.length > 0 ? speeds.indexOf(String(e?.attributes?.fan_speed ?? "")) : listOf(grass, "options").indexOf(grass?.state ?? "");
  const count = speeds.length > 0 ? speeds.length : listOf(grass, "options").length;
  return {
    mower: e?.entity_id.startsWith("lawn_mower.") === true, mode: isGone(e) ? "gone" : MODES[e!.state!] ?? "dock", idle: e?.state === "idle",
    battery: battery === undefined ? undefined : Math.round(clamp(battery, 0, 100)), room: room === undefined || NO_ROOM.test(room) ? undefined : room,
    left: minutesOf(heard(t, "minutes")), share: share === undefined ? undefined : clamp(share / 100, 0, 1), depth: at < 0 || count < 2 ? 1 : Math.round((at / (count - 1)) * 2),
  };
}

// ── the zen garden: the robot rakes the sand ─────────────────────────────

/** Under the tray. */
export function rakeWords(s: Pick<Robot, "mower" | "mode" | "idle" | "left" | "share" | "room">, b: Pick<LiveBox, "watch" | "cols">): string {
  const left = s.left === undefined ? undefined : `${spell(s.left)} left`;
  const part = s.share === undefined ? undefined : `${Math.round(s.share * 100)}% ${s.mower ? "cut" : "clean"}`;
  const does = s.mower ? "Mowing" : "Cleaning";
  switch (s.mode) {
    case "run": return b.watch ? part ?? left ?? s.room ?? does : b.cols >= 7 && s.room !== undefined ? [s.room, left ?? part].filter((one) => one !== undefined).join(", ") : left ?? part ?? s.room ?? does;
    case "pause": return [s.idle ? "Stopped" : "Paused", part].filter((one) => one !== undefined).join(", ");
    case "home": return "Going home";
    case "stuck": return "Needs help";
    // Whether it ran today is in the history, which a still does not read.
    case "dock": return "Ready";
    default: return "Offline";
  }
}

type Rock = readonly [x: number, y: number, r: number];
/** A line that goes round the rocks. */
function flow(x: number, y0: number, rocks: readonly Rock[]): number {
  let y = y0;
  for (const [cx, cy, r] of rocks) {
    const dx = x - cx, d0 = y - cy;
    let d = Math.max(Math.abs(d0), r * 0.9);
    for (let i = 0; i < 9; i++) d = (d + Math.abs(d0) + (r * r * d) / (dx * dx + d * d)) / 2;
    y = cy + (d0 < 0 ? -d : d);
  }
  return y;
}

const sandrake: LiveStill = (t) => {
  const s = robotOf(t, { share: 0.7, left: 13, room: t.box.cols >= 12 ? "Living Room" : undefined });
  const b = t.box;
  const w = b.watch;
  const id = artId("ze");
  const mg = w ? 6 : 9;
  const W = f(b.w - 2 * mg);
  const H = f(b.h - mg - (w ? 41 : 54));
  const per = w ? 4 : 5;
  const rows = Math.max(2, Math.round(H / (w ? 16 : 20)));
  const rh = H / rows;
  const q = (rh / per) * 1.02;
  const small = Math.min(1, H / 66);
  const rocks: readonly Rock[] = w ? [[W * 0.25, H * 0.45, 12 * small], [W * 0.72, H * 0.52, 9 * small]] : [[W * 0.27, H * 0.44, 15 * small], [W * 0.72, H * 0.56, 11 * small]];
  // With nobody to say how far it is, all the sand is raked and it goes over it.
  const raked = s.mode === "dock" ? 1 : s.share ?? 1;
  const p = clamp(s.share ?? 0.7, 0, 1) * rows;
  const r0 = Math.min(rows - 1, Math.floor(p));
  const fr = p - r0;
  const back = r0 % 2 === 1;
  const rings = w ? 2 : 3;
  const sand = times(w ? 60 : 140, (i) => `M${f(rnd(i) * W)} ${f(rnd(i + 300) * H)}h.01`).join("");
  let lines = "", ring = "", hole = "";
  for (let r = 0; r < rows; r++) for (let j = 0; j < per; j++) lines += `M0 ${f((r + (j + 0.42) / per) * rh)}H${W}`;
  for (const [cx, cy, r] of rocks) {
    hole += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r + rings * q + q * 0.5)}"/>`;
    for (let i = 1; i <= rings; i++) { const o = f(r + i * q); ring += `M${f(cx - r - i * q)} ${f(cy)}a${o} ${o} 0 1 0 ${f(2 * (r + i * q))} 0a${o} ${o} 0 1 0 ${f(-2 * (r + i * q))} 0`; }
  }
  const done = raked >= 1 ? `M0 0H${W}V${H}H0z` : `M0 0H${W}V${f(r0 * rh)}H0zM${f(back ? W * (1 - fr) : 0)} ${f(r0 * rh)}H${f(back ? W : W * fr)}V${f((r0 + 1) * rh)}H${f(back ? W * (1 - fr) : 0)}z`;
  const z = w ? 7.5 : 9.5;
  const rx = f(clamp(back ? W * (1 - fr) : W * fr, z + 2, W - z - 2));
  const ry = f(clamp(flow(rx, (r0 + 0.5) * rh, rocks.map(([x, y, r]) => [x, y, r + z + 2] as const)), z + 3, H - z - 3));
  const rock = ([cx, cy, r]: Rock, i: number) => `<g transform="translate(${f(cx)} ${f(cy)})"><ellipse cx="${f(r * 0.16)}" cy="${f(r * 0.2)}" rx="${f(r * 1.02)}" ry="${f(r * 0.88)}" fill="#3b3123" opacity=".5"/><path d="M${f(-r * 0.9)} ${f(r * 0.12)}Q${f(-r * 0.95)} ${f(-r * 0.55)} ${f(-r * 0.35)} ${f(-r * 0.75)}T${f(r * 0.62)} ${f(-r * 0.5)}Q${f(r)} ${f(-r * 0.05)} ${f(r * 0.7)} ${f(r * 0.45)}T${f(-r * 0.3)} ${f(r * 0.72)}Q${f(-r * 0.86)} ${f(r * 0.6)} ${f(-r * 0.9)} ${f(r * 0.12)}z" fill="url(#${id}r)"/><path d="M${f(-r * 0.35)} ${f(-r * 0.75)}Q0 ${f(-r * 0.35)} ${f(r * 0.62)} ${f(-r * 0.5)}M${f(-r * 0.6)} ${f(r * 0.1)}Q${f(-r * 0.1)} ${f(r * 0.05)} 0 ${f(-r * 0.45)}" stroke="#fff" stroke-opacity=".22" stroke-width="1" fill="none"/>${i === 1 ? "" : `<path d="M${f(-r * 0.86)} ${f(r * 0.3)}q${f(r * 0.2)} ${f(-r * 0.35)} ${f(r * 0.6)} ${f(-r * 0.02)}q${f(r * 0.32)} ${f(r * 0.24)} ${f(r * 0.06)} ${f(r * 0.4)}q${f(-r * 0.5)} ${f(r * 0.05)} ${f(-r * 0.66)} ${f(-r * 0.38)}z" fill="#6f8a45"/>`}</g>`;
  const [deep, dim, low] = [f(1.1 + s.depth * 0.45), (0.42 + s.depth * 0.08).toFixed(2), f(1.2 + s.depth * 0.4)];
  const furrow = (d: string) => `<path d="${d}" stroke="#6b5c42" opacity="${dim}"/><path d="${d}" stroke="#fffaf0" opacity=".5" transform="translate(0 ${low})"/>`;
  const light = s.mode === "run" ? "#5ff0a0" : "#ffb84d";
  const bot = s.mode === "dock" || s.mode === "gone" ? "" : `<g transform="translate(${rx} ${ry})"><ellipse cx="2" cy="3" rx="${z + 1}" ry="${z}" fill="#000" opacity=".4"/><circle r="${z}" fill="#f2f3f5"/><circle r="${f(z - 1.6)}" fill="#26282e"/><circle r="${f(z * 0.42)}" fill="#3d4048"/><circle r="${w ? 1.8 : 2.4}" fill="${light}"/></g>`;
  const drawn = `<defs>${lg(`${id}r`, [0, "#8b8f93"], [0.6, "#54585c"], [1, "#33363a"])}<linearGradient id="${id}q" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop stop-color="#d1c7b1"/><stop offset="1" stop-color="#afa38b"/></linearGradient>${rg(`${id}v`, f(W * 0.35), f(H * 0.2), f(W * 0.9), [0, "#fff", 0.1], [0.5, "#fff", 0], [1, "#1b140a", 0.2])}<clipPath id="${id}k"><path d="${done}"/></clipPath></defs><path d="${sand}" stroke="#4d412d" stroke-width="1.300" stroke-linecap="round" opacity=".45"/><g clip-path="url(#${id}k)"><rect width="${W}" height="${H}" fill="#fff" opacity=".07"/><g fill="none" stroke-width="${deep}">${furrow(lines)}</g><g fill="url(#${id}q)">${hole}</g><g fill="none" stroke-width="${deep}">${furrow(ring)}</g></g>${rocks.map(rock).join("")}<rect width="${W}" height="${H}" fill="url(#${id}v)"/>${bot}`;
  return {
    cls: goneCls(s.mode === "gone"), vars: "--c:#d9c7a2",
    body: html`<div class="tr3" style=${`left:${mg}px;top:${mg}px;width:${W}px;height:${H}px;border-radius:${w ? 10 : 13}px`}>${scene({ w: W, h: H }, drawn)}</div><div class="pad"><div class="end">${two(b, called(t, "Vacuum"), rakeWords(s, b), b.w - (w ? 20 : 28))}</div></div>`,
  };
};

// ── the robot with a face: it says how it is ─────────────────────────────

const FACE: Readonly<Record<Robot["mode"], string>> = { run: "#59f0dc", home: "#6fe08a", dock: "#7fb2ff", pause: "#7fb2ff", stuck: "#ffa23f", gone: "#5a6070" };
export function moodWords(s: Pick<Robot, "mode" | "mower" | "room" | "battery">): readonly [string, string] {
  const left = s.battery === undefined ? "" : `${s.battery}% left`;
  switch (s.mode) {
    case "run": return [s.mower ? "Mowing" : "Cleaning", s.room ?? left];
    case "home": return ["Going home", left];
    case "dock": return ["Asleep", s.battery === undefined ? "" : `${s.battery}% charged`];
    case "stuck": return ["I am stuck", s.room ?? left];
    case "pause": return ["Waiting", left];
    default: return ["Offline", ""];
  }
}

const robotmood: LiveStill = (t) => {
  const s = robotOf(t, { mode: "stuck", room: "Office" });
  const b = t.box;
  const w = b.watch;
  const id = artId("bo");
  const low = b.h < (w ? 62 : 84);
  const c = FACE[s.mode];
  const S = Math.max(0.3, low ? Math.min(w ? 0.42 : 0.5, (b.h - 6) / 98) : Math.min((b.w - (w ? 6 : 14)) / 128, (b.h - (w ? 38 : 50)) / 98));
  const cx = low ? (w ? 32 : 40) : b.w / 2;
  const y = low ? (b.h - 88 * S) / 2 - 2 : w ? 4 : 8;
  const arc = (d: string, wide = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye = (x: number): string => {
    if (s.mode === "run") return `<rect x="${x - 6}" y="35" width="12" height="21" rx="6"/>`;
    // It looks up and waits.
    if (s.mode === "pause") return `<rect x="${x - 6}" y="28" width="12" height="17" rx="6"/>`;
    if (s.mode === "home") return arc(`M${x - 9} 50q9-14 18 0`);
    if (s.mode === "dock") return arc(`M${x - 9} 46q9 8 18 0`, 4.5);
    return s.mode === "gone" ? "" : arc(x < 64 ? `M${x - 7} 37l13 9-13 9` : `M${x + 7} 37l-13 9 13 9`);
  };
  const body = "M6 56Q6 90 64 90T122 56V46H6z";
  const drawn = `<defs>${lg(`${id}b`, [0, "#fdfdfe"], [0.5, "#d5d8de"], [1, "#8d929c"])}${lg(`${id}s`, [0, "#eceef1"], [1, "#767b86"])}${lg(`${id}f`, [0, "#23262e"], [1, "#0b0c10"])}${rg(`${id}g`, 64, 46, 48, [0, c, s.mode === "gone" ? 0 : 0.3], [1, c, 0])}<clipPath id="${id}c"><path d="${body}"/></clipPath></defs><g transform="translate(${f(cx - 64 * S)} ${f(y)}) scale(${S.toFixed(3)})"><ellipse cx="64" cy="91" rx="55" ry="7" fill="#000" opacity=".5"/><path d="M42 88a8 5 0 0 0 16 0M70 88a8 5 0 0 0 16 0" fill="#1b1d22"/><path d="${body}" fill="url(#${id}s)"/><path clip-path="url(#${id}c)" d="M4 69Q26 84.500 64 84.500T124 69" fill="none" stroke="#3b3f48" stroke-width="3.600" opacity=".7"/><ellipse cx="64" cy="44" rx="59" ry="40" fill="url(#${id}b)"/><ellipse cx="64" cy="43" rx="54" ry="35.500" fill="none" stroke="#fff" stroke-width="1.500" opacity=".8"/><rect x="21" y="22" width="86" height="46" rx="23" fill="url(#${id}f)"/><rect x="21" y="22" width="86" height="46" rx="23" fill="url(#${id}g)"/><path d="M34 27q12-4 34-3" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25" fill="none"/><g fill="${c}">${eye(47)}${eye(81)}</g></g>${s.mode === "dock" ? `<path transform="translate(${f(cx + 43 * S)} ${f(y + 8 * S)}) scale(${S.toFixed(3)})" d="M0 0h14v3L6 12h8v4H-1v-3L7 4H0z" fill="${c}"/>` : ""}`;
  const [word, sub] = moodWords(s);
  const aside = w ? 64 : 84;
  const cls = goneCls(s.mode === "gone", "lk3");
  if (low) return { cls, vars: `--c:${c}`, body: html`${scene(b, drawn)}<div class="pad" style=${`flex-direction:row;align-items:center;padding:0 ${w ? 9 : 12}px 0 ${aside}px`}><div class="col sp">${two(b, word, sub, b.w - aside - (w ? 9 : 12))}</div></div>` };
  return { cls, vars: `--c:${c}`, body: html`${scene(b, drawn)}<div class="pad" style=${w ? "padding:7px 6px" : ""}><div class="end" style="text-align:center">${two(b, word, sub, b.w - (w ? 12 : 28))}</div></div>` };
};

export const homeStills = { stepscale, washline, sandrake, robotmood };

export const HOME_STYLES = `
.root .k-stepscale{background:linear-gradient(#f4f2ec,#cfccc4)}.k-stepscale .wn{position:absolute;left:9px;right:9px;top:9px;border-radius:13px;overflow:hidden;background:linear-gradient(90deg,#111318,#2b2e36 50%,#111318);box-shadow:inset 0 3px 8px #000c,0 1px 0 #fff,0 0 0 1px #0000002e}.wx .k-stepscale .wn{left:6px;right:6px;top:6px;border-radius:10px}
.k-stepscale .wn .art text{font-family:inherit;font-weight:600;fill:#fff;text-anchor:middle}.k-stepscale .tx{position:absolute;left:14px;right:14px;display:flex;align-items:baseline;justify-content:space-between;color:#1d1f24}.wx .k-stepscale .tx{left:9px;right:9px}.root .k-stepscale .tx .sub{color:#4c4f57}
.root .k-washline{background:linear-gradient(#16224a,#3c4a80 46%,#b0727a 74%,#e0a075)}.root .k-washline.na{background:linear-gradient(#1d2027,#4a4d55)}
.root .k-sandrake{background:linear-gradient(160deg,#3b3431,#211d1c 55%,#171413)}.k-sandrake .tr3{position:absolute;overflow:hidden;background:linear-gradient(#cdc2ab,#aa9d84);box-shadow:0 0 0 1px #0009,0 1px 0 1px #ffffff2b}.k-sandrake .tr3:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 5px 8px -2px #000a,inset 3px 0 5px -2px #0007,inset -2px 0 4px -2px #0004}
`;
