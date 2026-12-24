// The still of a vacuum and a mower: on its floor plan, or on the floor. The
// mock's drawings are in 50-tv-vacuum-car.js.

import { type TemplateResult, html, nothing } from "lit";
import { art, heard, listOf, minuteWords, minutesOf, textOf } from "./art.js";
import { type LiveBox, type LiveStill, clamp, isGone, numberOf, rail } from "./kit.js";
import { FLOOR, GARDEN, LAWN, type Point, robot } from "./media-art.js";

type Mode = "run" | "pause" | "home" | "dock";

/** What the drawing reads of a robot. */
interface Robot {
  mower: boolean;
  mode: Mode;
  /** Stuck, or with something wrong. */
  help: boolean;
  gone: boolean;
  battery: number | undefined;
  left: number | undefined;
  /** How much is done, in percent. */
  part: number | undefined;
}

const MODES: Readonly<Record<string, Mode>> = { cleaning: "run", mowing: "run", returning: "home", docked: "dock", paused: "pause", idle: "pause", error: "pause" };

// ── the floor plan ───────────────────────────────────────────────────────

const lengthOf = (path: readonly Point[]): number => path.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - path[i]![0], q[1] - path[i]![1]), 0);
/** Where the robot is on a path, which way it looks, and its step. */
function along(path: readonly Point[], part: number): { x: number; y: number; turn: number; i: number } {
  let d = lengthOf(path) * clamp(part, 0, 1);
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l) return { x: a[0] + ((b[0] - a[0]) * d) / (l || 1), y: a[1] + ((b[1] - a[1]) * d) / (l || 1), turn: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, i };
    d -= l;
  }
  const end = path[path.length - 1]!;
  return { x: end[0], y: end[1], turn: 0, i: path.length - 1 };
}

/** How far each room is when so much of the whole is done, one after another. */
export function roomsDone(paths: readonly (readonly Point[])[], percent: number): number[] {
  let d = (paths.reduce((a, path) => a + lengthOf(path), 0) * clamp(percent, 0, 100)) / 100;
  return paths.map((path) => {
    const l = lengthOf(path);
    const part = clamp(d / l, 0, 1);
    d -= l;
    return part;
  });
}

/** Only a robot's own rooms could say more; the plan is the mock's, with as
 * much of it done as the robot says. */
function progress(s: Robot): { on: boolean; part: number }[] {
  const plan = s.mower ? LAWN : FLOOR;
  if (s.mode === "dock") return plan.rooms.map(() => ({ on: true, part: 0 }));
  if (s.part !== undefined && s.part !== SAMPLE_PART) return roomsDone(plan.rooms.map((room) => room.path), s.part).map((part) => ({ on: true, part }));
  return s.mower ? [{ on: true, part: 0.55 }, { on: true, part: 0 }, { on: false, part: 0 }] : [{ on: true, part: 1 }, { on: true, part: 0.52 }, { on: true, part: 0 }, { on: false, part: 0 }];
}
const SAMPLE_PART = 62;

function planOf(s: Robot, b: LiveBox, W: number, symbol: (name: string, size: number) => TemplateResult): TemplateResult {
  const P = s.mower ? LAWN : FLOOR;
  const w = b.watch;
  const k = W / 330;
  const H = 166 * k;
  const done = progress(s);
  const home = s.mode === "home";
  const now = home || s.mode === "dock" ? -1 : done.findIndex((room) => room.on && room.part < 1);
  const fill = P.rooms.map((r, i) => `<rect class="rm${done[i]!.on ? " on" : ""}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${s.mower ? 14 : 0}"/>`).join("");
  const track = P.rooms.map((r, i) => {
    const { on, part } = done[i]!;
    if (!on || part <= 0) return "";
    const end = along(r.path, part);
    const d = part >= 1 ? `M${r.path.map((q) => q.join(" ")).join("L")}` : `M${r.path.slice(0, end.i).map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
    const last = part >= 1 ? 1e3 : end.i - 1;
    const stripes = r.path.reduce((a, q, j) => (j % 4 === 0 && j + 1 <= last && r.path[j + 1] !== undefined ? `${a}M${q.join(" ")}L${r.path[j + 1]!.join(" ")}` : a), "");
    return `<path class="tr" d="${d}"/>${s.mower ? (stripes === "" ? "" : `<path class="ts" d="${stripes}"/>`) : `<path class="tl" d="${d}"/>`}`;
  }).join("");
  const at = now >= 0 ? along(P.rooms[now]!.path, done[now]!.part) : { x: P.dock[0] + (s.mower ? 0 : 4), y: P.dock[1] + 4, turn: 0 };
  const size = w ? 17 : s.mower ? 23 : 21;
  const walls = [["wl", P.walls], ["wi", P.windows], ["do", P.door]].map(([name, d]) => (d === "" ? "" : `<path class="${name}" d="${d}"/>`)).join("");
  return html`<div class=${`plan${s.mower ? " lawn" : ""}`} style=${`width:${W.toFixed(1)}px;height:${H.toFixed(1)}px`}>${art(`<svg viewBox="0 0 330 166" width="${W.toFixed(1)}" height="${H.toFixed(1)}" aria-hidden="true">${fill}${track}<g class="fu">${P.furniture}</g>${s.mower ? GARDEN : ""}${walls}<rect class="dk" x="${P.dock[0] - 2}" y="${P.dock[1] - 6}" width="5" height="20" rx="2"/></svg>`)}${P.rooms.map((r, i) => {
    const ready = done[i]!.on && done[i]!.part >= 1;
    const place = `left:${(r.x * k).toFixed(1)}px;top:${(r.y * k).toFixed(1)}px;width:${(r.w * k).toFixed(1)}px;height:${(r.h * k).toFixed(1)}px`;
    return html`<div class=${`tg${done[i]!.on ? " on" : ""}`} style=${place}><span style=${`transform:translate(${(r.at[0] * k).toFixed(1)}px,${(r.at[1] * k).toFixed(1)}px)`}>${w ? symbol(ready ? "checkmark" : r.icon, 14) : html`${ready ? symbol("checkmark", 11) : nothing}${r.name}`}</span></div>`;
  })}<div class="pb" style=${`transform:translate(${(at.x * k - size * 0.54).toFixed(1)}px,${(at.y * k - size * 0.54).toFixed(1)}px)`}><div style=${`transform:rotate(${at.turn}deg)`}>${art(robot(s.mower, size, s.mode === "run" || home))}</div></div></div>`;
}

// ── the tile ─────────────────────────────────────────────────────────────

const charge = (percent: number, n: number): TemplateResult => art(`<svg class="bt" viewBox="0 0 26 13" width="${n}" height="${n / 2}" aria-hidden="true"><rect x=".7" y=".7" width="21.600" height="11.600" rx="3.600" fill="none" stroke="currentColor" stroke-width="1.300" opacity=".55"/><rect x="2.600" y="2.600" width="${((17.8 * percent) / 100).toFixed(1)}" height="7.800" rx="1.900" fill="${percent < 20 ? "#ff6b5e" : "currentColor"}"/><path d="M24 4.300v4.400q1.500-.8 1.500-2.200T24 4.300z" fill="currentColor" opacity=".55"/></svg>`);

export const vacuum: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const e = t.entity;
  const wide = b.w > (w ? 150 : 250);
  const battery = numberOf(heard(t, "battery")) ?? numberOf(e, "battery_level");
  const s: Robot = t.sample
    ? { mower: false, mode: "run", help: false, gone: false, battery: 78, left: 18, part: SAMPLE_PART }
    : {
      mower: e?.entity_id.startsWith("lawn_mower.") === true,
      mode: MODES[e?.state ?? ""] ?? "dock",
      help: e?.state === "error",
      gone: isGone(e),
      battery: battery === undefined ? undefined : clamp(Math.round(battery), 0, 100),
      left: minutesOf(heard(t, "minutes")),
      part: numberOf(heard(t, "done")) === undefined ? undefined : clamp(Math.round(numberOf(heard(t, "done"))!), 0, 100),
    };
  const { mower, battery: bat } = s;
  const [run, dock, home] = [s.mode === "run", s.mode === "dock", s.mode === "home"];
  const does = mower ? "Mowing" : "Cleaning";
  const part = s.part === undefined ? "" : `${s.part}% ${mower ? "cut" : "clean"}`;
  const left = s.left === undefined ? "" : minuteWords(s.left);
  /** The state in words: whole, short or shortest. */
  const line = (size: "whole" | "short" | "least" | "charge"): string | TemplateResult => {
    if (s.gone) return "Offline";
    if (s.help) return "Needs help";
    if (home) return size === "least" ? "Going home" : "Going to its dock";
    if (dock) {
      if (bat !== undefined && bat < 100) return size === "charge" ? html`Charging ${charge(bat, 20)} ${bat}%` : `Charging, ${bat}%`;
      return size === "whole" || size === "charge" ? "On its dock, ready" : "Ready";
    }
    if (!run) return size === "whole" && part !== "" ? `Paused, ${part}` : "Paused";
    return left === "" ? part || does : size === "least" ? left : `${left} left`;
  };
  const charged = bat !== undefined && bat < 100 ? "charge" : "whole";
  const bot = (n: number) => art(robot(mower, n, run || home));
  const button = (icon: string, size: number, name = "") => html`<div class=${`btn${name}`}>${t.symbol(icon, size)}</div>`;
  const toDock = dock || home || s.gone ? nothing : button("house.fill", w ? 16 : 19);
  const play = s.gone ? nothing : button(run ? "pause.fill" : "play.fill", w ? 15 : 18, " go");
  const speeds = mower ? listOf(t.role("grass")[0], "options") : listOf(e, "fan_speed_list");
  const speed = mower ? t.role("grass")[0]?.state : textOf(e, "fan_speed");
  const grass = numberOf(t.role("grass")[0]);
  const [low, high] = [numberOf(t.role("grass")[0], "min") ?? 0, numberOf(t.role("grass")[0], "max") ?? 100];
  const pace = t.sample ? 0.5 : speeds.length > 1 ? Math.max(0, speeds.indexOf(speed ?? "")) / (speeds.length - 1) : mower && grass !== undefined ? (grass - low) / (high - low || 1) : undefined;
  const slides = pace !== undefined && !s.gone && b.h >= (w ? 84 : 112) && (run || s.mode === "pause");
  const track = slides ? rail(pace) : nothing;
  const x = slides || home ? " x" : "";
  const picture = {
    vars: `--c:${mower ? "#5cb85a" : "#35b8b0"};--sp:${mower ? 9 : [13, 9, 6][Math.round((pace ?? 0.5) * 2)]}s`,
    cls: `m-${s.mode}${mower ? " mow" : ""}${s.gone ? " gone" : ""}`,
  };
  if (b.low) {
    const words = s.gone || s.help ? line("whole") : dock ? (wide ? line(charged) : bat !== undefined && bat < 100 ? html`${charge(bat, 20)} ${bat}%` : "Ready") : home ? line(wide ? "whole" : "least") : !wide ? line(w ? "least" : "short") : run ? (w || part === "" || left === "" ? line("whole") : `${left} left, ${part}`) : w ? "Paused" : line("whole");
    return { ...picture, body: html`<div class="pad r"><div style=${`flex:none;margin:0 ${mower ? 0 : -2}px 0 ${mower ? -3 : -2}px`}>${bot(mower ? (w ? 27 : 33) : w ? 32 : 38)}</div><div class="col sp"><div class="nm">${t.name}</div><div class="sub">${words}</div></div>${wide ? html`${w ? nothing : toDock}${play}` : nothing}</div>` };
  }
  const level = bat === undefined ? nothing : html`<div class="sub bi">${charge(bat, w ? 20 : 23)}${bat}%</div>`;
  if (t.option("look") !== "robot" && wide && b.h >= (w ? 140 : 215)) {
    const W = Math.min(b.w - (w ? 20 : 28), ((b.h - (w ? 70 : 84)) * 330) / 166);
    const words = dock ? line(charged) : run && !w && left !== "" && part !== "" ? `${left} left, ${part}` : line(w ? "short" : "whole");
    return { ...picture, body: html`<div class=${`pad${x}`} style=${`padding-top:${w ? 10 : 14}px`}><div style="display:flex;justify-content:center">${planOf(s, b, W, t.symbol)}</div><div class="end row" style=${`gap:${w ? 6 : 9}px`}><div class="col sp"><div class="nm">${t.name}</div><div class="sub">${words}</div></div>${w || dock ? nothing : level}${toDock}${play}</div></div>${track}` };
  }
  // The robot on the floor.
  const narrow = !w && b.w < 150 && b.h >= 130;
  const chips = wide && !w && b.h >= 170;
  const foot = (x !== "" ? (w ? 15 : 25) : w ? 9 : 14) + (w ? 32 : 36) + (chips ? 50 : 0);
  const floorHeight = b.h - foot + (w ? 6 : 14);
  const n = Math.min(clamp(floorHeight - (w ? 18 : 30), w ? 36 : 48, w ? 62 : 118), wide && !dock ? 999 : b.h - (w ? 22 : 78), narrow ? Math.min(64, b.h - foot - 48) : 999);
  const top = narrow ? 44 : Math.max(w ? 7 : 12, (floorHeight - n) / 2 - (w ? 2 : 4));
  const end = b.w - n - (w ? 10 : 14);
  const rx = home || dock ? end : wide ? b.w * 0.62 : narrow ? b.w - n - 18 : b.w - n - (w ? 10 : 16);
  const board = Math.round(n / 3.2);
  const px = (v: number) => `${v.toFixed(1)}px`;
  const bay = html`<div class="bay" style=${`right:0;top:${px(top + n * 0.18)};width:${w ? 14 : 20}px;height:${px(n * 0.64)}`}></div>`;
  const body = html`<div class="rb0" style=${`left:${px(rx)};top:${px(top)}`}>${bot(n)}</div>`;
  const floor = dock ? html`${bay}${body}` : html`<div class="flr" style=${`height:${px(floorHeight + (w ? 8 : 16))};--pl:${board}px`}><div class="w0"></div>${mower ? html`<div class="w1" style=${`height:${px(top + n * 0.1)}`}></div>` : nothing}<div class="trk" style=${`top:${px(top + n * (mower ? 0.1 : 0.04))};height:${px(n * (mower ? 0.8 : 0.96))};width:${px(rx + n * 0.5)};--pl:${board}px`}></div>${mower ? html`<div class="lmp" style=${`left:${px(rx + n * 0.72)};top:${px(top - n * 0.12)};width:${px(n * 1.7)};height:${px(n * 1.24)}`}></div><div class="sh"></div>` : nothing}</div>${home ? bay : nothing}${body}`;
  // The big fact: how long it still takes, or how full it is.
  const minutes = s.left === undefined ? undefined : Math.max(1, Math.round(s.left));
  const fact = s.gone || s.help || home || (dock && w && !wide) ? nothing
    : dock ? (bat === undefined ? nothing : wide || w ? html`<div class="val ink">${bat}<small>%</small></div>${charge(bat, w ? 22 : 27)}` : html`<div class="col" style="gap:5px"><div class="val ink">${bat}<small>%</small></div>${charge(bat, 27)}</div>`)
      : minutes !== undefined && minutes < 100 ? html`<div class="val ink">${minutes}<small>min</small></div>` : s.part !== undefined ? html`<div class="val ink">${s.part}<small>%</small></div>` : nothing;
  const words = s.gone || s.help ? line("whole") : dock ? (bat !== undefined && bat < 100 ? (w && !wide ? html`${charge(bat, 20)} ${bat}%` : "Charging") : line(wide ? "whole" : "short")) : home ? line(wide ? "whole" : "least") : run ? (minutes === undefined ? does : part || does) : "Paused";
  const done = progress(s);
  return { ...picture, body: html`${floor}<div class=${`pad${x}`}><div class="row" style="justify-content:space-between;align-items:flex-start"><div class="row" style=${`gap:${w ? 6 : 9}px`}>${fact}</div></div><div class="end">${chips
    ? html`<div class="chips" style="margin-bottom:10px">${(mower ? LAWN : FLOOR).rooms.map((r, i) => { const { on, part: p } = done[i]!; return html`<div class=${`chip${on ? (p >= 1 ? " dn" : " on") : ""}`}>${p >= 1 ? t.symbol("checkmark", 11) : nothing}${r.name.replace(/ (Room|Lawn|Strip)$/, "")}</div>`; })}</div>` : nothing}<div class="row"><div class="col sp"><div class="nm ink">${t.name}</div><div class="sub ink" style=${dock ? "" : "color:#ffffffd0"}>${words}</div></div>${wide && !w && !dock ? level : nothing}${wide ? html`${toDock}${play}` : w || narrow ? nothing : dock ? play : toDock}</div></div></div>${track}` };
};

export const VACUUM_STYLES = `
.k-vacuum .flr{position:absolute;left:0;right:0;top:0;overflow:hidden;-webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}
.k-vacuum .flr .w0,.k-vacuum .trk{background-image:linear-gradient(90deg,#0000 calc(50% - .6px),#00000059 calc(50% - .6px) calc(50% + .6px),#0000 0),linear-gradient(90deg,#00000059 1.2px,#0000 0),repeating-linear-gradient(#ffffff0f 0 1px,#0000 1px calc(var(--pl) - 1px),#00000066 calc(var(--pl) - 1px) var(--pl)),repeating-linear-gradient(#ffffff0b 0 var(--pl),#0000 var(--pl) calc(2*var(--pl)),#00000014 calc(2*var(--pl)) calc(3*var(--pl)));background-size:180px calc(2*var(--pl)),180px calc(2*var(--pl)),auto,auto;background-position:0 0,0 0,0 0,0 0}
.k-vacuum .flr .w0{position:absolute;inset:0;background-color:#4a3a2e}.k-vacuum .flr .w0:after{content:"";position:absolute;inset:0;background:radial-gradient(circle,#e6dccb8c .9px,#0000 1.3px) 0 0/37px 29px,radial-gradient(circle,#e6dccb66 .7px,#0000 1.1px) 11px 7px/23px 31px,radial-gradient(circle,#e6dccb80 1.1px,#0000 1.5px) 5px 19px/53px 43px,linear-gradient(#d8cbb814,#d8cbb814)}
.k-vacuum .trk{position:absolute;left:0;border-radius:0 999px 999px 0;background-color:#8a6a4e;box-shadow:0 0 0 1px #0000002e,inset 0 6px 14px #ffffff17}.k-vacuum .trk:after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(100deg,transparent 18%,#ffffff24 34%,transparent 46%,transparent 60%,#ffffff1a 74%,transparent 86%)}
.k-vacuum.m-run .flr .w0,.k-vacuum.m-run .trk{animation:vfl var(--sp) linear infinite}@keyframes vfl{to{background-position:-180px 0,-180px 0,0 0,0 0}}.k-vacuum.m-run .flr .w0:after{animation:vdu var(--sp) linear infinite}@keyframes vdu{to{background-position:-185px 0,-173px 7px,-207px 19px,0 0}}
.k-vacuum.mow .flr .w0{background:repeating-linear-gradient(90deg,#1a3521 0 2px,#22422a 2px 5px,#1d3924 5px 7px,#25472d 7px 9px) 0 0/45px 100%,#1f3d26}.k-vacuum.mow .flr .w0:after{background:repeating-linear-gradient(90deg,#ffffff12 0 1px,#0000 1px 6px) 0 0/30px 7px,linear-gradient(#0000,#0000)}.k-vacuum.mow .flr .w1{position:absolute;left:0;right:0;top:0;background:#2b4d2f}.k-vacuum.mow .trk{background:linear-gradient(#47744300,#0000),linear-gradient(#42703f,#3b6538);box-shadow:none;border-radius:0 12px 12px 0}.k-vacuum.mow .trk:after{background:repeating-linear-gradient(90deg,#ffffff0a 0 2px,#0000 2px 9px);border-radius:0}.k-vacuum .flr .sh{position:absolute;left:0;top:0;bottom:0;width:62%;background:linear-gradient(90deg,#000000a0,#00000070 45%,#0000)}.k-vacuum .flr .lmp{position:absolute;border-radius:50%;background:radial-gradient(closest-side,#ffe9b84d,#ffe0a01f 52%,#0000)}.k-vacuum.mow.m-run .flr .w0{animation:vmw 6s linear infinite}@keyframes vmw{to{background-position:-90px 0,0 0}}.k-vacuum.mow.m-run .flr .w0:after{animation:none}.k-vacuum.mow.m-run .trk{animation:none}
.k-vacuum .val small{margin-left:3px}.k-vacuum.m-dock .val small{margin-left:1px}.k-vacuum .sub .bt{display:inline-block;vertical-align:-1px;margin:0 1px}.k-vacuum .rb0{position:absolute;filter:drop-shadow(0 3px 5px #0006)}.k-vacuum .bot{display:block;overflow:visible}.k-vacuum .bot.run .br{transform-origin:86px 88px;animation:vbr .9s linear infinite}.k-vacuum .bot.run .ld{transform-origin:46px 53px;animation:vbr 2.2s linear infinite}@keyframes vbr{to{transform:rotate(360deg)}}
.k-vacuum.m-run .rb0{animation:vsw 5s ease-in-out infinite alternate}@keyframes vsw{from{transform:translateY(-1.5px) rotate(-1.5deg)}to{transform:translateY(1.5px) rotate(1.5deg)}}
.k-vacuum .bay{position:absolute;border-radius:9px 0 0 9px;background:linear-gradient(90deg,#4b4f58,#26282d);box-shadow:inset 1px 1px 0 #ffffff30}.k-vacuum .bay:after{content:"";position:absolute;left:5px;top:50%;width:4px;height:4px;margin-top:-2px;border-radius:50%;background:#4be08a}
.k-vacuum .pad.x{padding-bottom:25px}.wx .k-vacuum .pad.x{padding-bottom:15px}.k-vacuum .pad.r{flex-direction:row;align-items:center;gap:10px;padding:0 8px 0 9px}.wx .k-vacuum .pad.r{padding:0 6px;gap:7px}
.k-vacuum .rail{background:radial-gradient(circle at 2px 2px,#fff 1.6px,#0000 2px) 0 0/calc(50% - 2px) 100%,#ffffff3d}.k-vacuum .bi{display:flex;align-items:center;gap:5px;color:#ffffffc4;flex:none}.k-vacuum .btn.go{background:#fff;color:#111}
.k-vacuum .chips{display:flex;gap:7px}.k-vacuum .chips .chip{flex:1 1 auto;justify-content:center;height:40px;border-radius:20px;padding:0 6px}.k-vacuum .chip.dn{background:color-mix(in srgb,var(--c) 34%,#ffffff14);color:#fff}
.k-vacuum .plan{position:relative;flex:none}.k-vacuum .plan svg{display:block;overflow:visible}.k-vacuum .rm{fill:#ffffff08}.k-vacuum .rm.on{fill:color-mix(in srgb,var(--c) 15%,#ffffff0d)}.k-vacuum .wl{fill:none;stroke:#c5cad3;stroke-width:3.4;stroke-linecap:square;stroke-linejoin:miter}.k-vacuum .wi{stroke:#26282d;stroke-width:1.6;fill:none}.k-vacuum .do{fill:#ffffff0a;stroke:#d9dde4;stroke-width:1;opacity:.6}.k-vacuum .fu>*{fill:#ffffff0f;stroke:#ffffff52;stroke-width:1}
.k-vacuum .tr{fill:none;stroke:var(--c);stroke-width:12.5;stroke-linejoin:round;stroke-linecap:round;opacity:.42}.k-vacuum .tl{fill:none;stroke:#fff;stroke-width:1;stroke-linejoin:round;opacity:.28}.k-vacuum .dk{fill:#4be08a}.k-vacuum .pb{position:absolute;left:0;top:0;filter:drop-shadow(0 2px 3px #0008)}
.k-vacuum .lawn .rm{fill:#1f3d26}.k-vacuum .lawn .rm:not(.on){fill:#1f3d2680}.k-vacuum .lawn .tr{stroke:#33573a;opacity:1;stroke-linecap:square;stroke-linejoin:miter;stroke-width:13.2}.k-vacuum .ts{fill:none;stroke:#467343;stroke-width:13.2;stroke-linecap:square}.k-vacuum .st{stroke:#8d8a84;stroke-width:9;stroke-dasharray:7 3;fill:none}
.k-vacuum .tg{position:absolute;display:grid;place-items:center;border-radius:8px}.k-vacuum .tg span{display:flex;align-items:center;gap:4px;font-size:12.5px;font-weight:600;color:#ffffff7a;text-shadow:0 1px 3px #000a}.k-vacuum .tg.on span{color:#fff}`;
