// The stills of the pie, the fridge and the dishwasher's sign.

import { html, nothing } from "lit";
import { line, sizeFor } from "../fit.js";
import { hourWords, minutesSince } from "../words.js";
import { clockOf, rowsOf } from "../timer.js";
import { type LiveDraw, type LiveStill, art, artId, called, markKey, changedAt, clamp, degrees, f, goneCls, heard, isGone, isOn, lg, lh, machineOf, moment, numberOf, rg, scene, sensorOf, spell, steam, times, two, twoBeside } from "./machines-kit.js";

// ── pie: the baked part of the crust is the time that has passed ─────────

function pie([c1, c2, c3, sh]: readonly [string, string, string, string]): string {
  const id = artId("pi");
  const R = 60;
  let rim = "", lat = "", x = "";
  for (let i = 0; i < 30; i++) {
    const a = (i * 12 * Math.PI) / 180;
    const [px, py] = [f(R + 48.5 * Math.cos(a)), f(R + 48.5 * Math.sin(a))];
    rim += `<ellipse cx="${px}" cy="${py}" rx="7.200" ry="5.200" transform="rotate(${i * 12 + 62} ${px} ${py})" fill="${i % 2 ? c1 : c2}" stroke="${c3}" stroke-width=".8"/>`;
  }
  for (let i = 0; i < 6; i++) lat += `<rect x="10" y="${22 + i * 16}" width="100" height="10" fill="${sh}" opacity=".5"/><rect x="10" y="${20 + i * 16}" width="100" height="10" fill="url(#${id}h)"/>`;
  for (let i = 0; i < 6; i++) lat += `<rect x="${22 + i * 16}" y="10" width="10" height="100" fill="${sh}" opacity=".4"/><rect x="${20 + i * 16}" y="10" width="10" height="100" fill="url(#${id}v)"/>`;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2 === 1) x += `<rect x="${18 + i * 16}" y="${20 + j * 16}" width="14" height="10" fill="url(#${id}h)"/><path d="M${18 + i * 16} ${20 + j * 16}v10M${32 + i * 16} ${20 + j * 16}v10" stroke="${sh}" stroke-width="1" opacity=".45"/>`;
  return `<svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true"><defs>${lg(`${id}h`, [0, c1], [0.45, c2], [1, c3])}${lh(`${id}v`, [0, c1], [0.45, c2], [1, c3])}${rg(`${id}b`, 50, 46, 52, [0, "#a02c3f"], [1, "#4b0f22"])}<clipPath id="${id}c"><circle cx="60" cy="60" r="46"/></clipPath></defs><g clip-path="url(#${id}c)"><circle cx="60" cy="60" r="46" fill="url(#${id}b)"/>${lat}${x}</g><circle cx="60" cy="60" r="45" fill="none" stroke="${sh}" stroke-width="3" opacity=".4"/>${rim}</svg>`;
}
function tin(): string {
  const id = artId("tn");
  const s = times(44, (i) => { const a = (i * 2 * Math.PI) / 44; return `M${f(60 + 45 * Math.cos(a))} ${f(60 + 45 * Math.sin(a))}L${f(60 + 56 * Math.cos(a))} ${f(60 + 56 * Math.sin(a))}`; }).join("");
  return `<svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true"><defs>${rg(`${id}t`, 46, 38, 60, [0, "#6d727b"], [0.7, "#42464e"], [1, "#33363d"])}${lg(`${id}u`, [0, "#17181c"], [1, "#6a6f78"])}</defs><path d="${s}" stroke="#15161a" stroke-width="2.600" stroke-linecap="round" opacity=".55"/><path d="${s}" transform="rotate(3 60 60)" stroke="#fff" stroke-width="1.200" stroke-linecap="round" opacity=".28"/><circle cx="60" cy="60" r="44" fill="url(#${id}u)"/><circle cx="60" cy="61.500" r="41" fill="url(#${id}t)"/><circle cx="60" cy="61" r="29" fill="none" stroke="#fff" stroke-opacity=".09"/><circle cx="60" cy="61" r="17" fill="none" stroke="#fff" stroke-opacity=".07"/></svg>`;
}

interface Pie { mode: "run" | "done" | "off"; line: string; short: string; share: number; deg: string; lamp: boolean; gone: boolean }
export function pieOf(t: LiveDraw, now = Date.now()): Pie {
  if (t.sample) return { mode: "run", line: "18 min left", short: "18 min", share: 0.6, deg: "375°", lamp: true, gone: false };
  const timer = [t.entity, ...t.role("left")].find((one) => one?.entity_id.startsWith("timer.") === true && !isGone(one));
  const clock = timer === undefined ? undefined : clockOf(timer, now);
  const own = sensorOf(t, "sensor", "binary_sensor");
  // A timer that rests says nothing of the oven, and is no time left.
  const oven = machineOf({ role: (name) => (name === "left" ? t.role(name).filter((one) => !one.entity_id.startsWith("timer.")) : t.role(name)) }, own, now);
  const hasOven = own !== undefined || t.role("state").length > 0;
  const heat = numberOf(heard(t, "target")) ?? numberOf(heard(t, "temperature"));
  const base = { lamp: isOn(t, "light"), gone: isGone(t.entity) && t.entity !== undefined && clock === undefined, deg: heat === undefined ? "" : degrees(heat) };
  const bakes = (word: string, left: number | undefined, share: number | undefined): Pie =>
    ({ ...base, mode: "run", line: word === "Paused" || left === undefined ? word : `${spell(left)} left`, short: word === "Paused" || left === undefined ? word : spell(left), share: share ?? 0.5 });
  if (clock !== undefined && clock.mode !== "idle") {
    if (clock.mode === "done") return { ...base, mode: "done", line: "Done", short: "Done", share: 1 };
    return bakes(clock.mode === "pause" ? "Paused" : "Baking", clock.left / 60, clock.length > 0 ? clamp(1 - clock.left / clock.length, 0, 1) : undefined);
  }
  if (oven.mode === "run" || oven.mode === "paused") return bakes(oven.mode === "run" ? "Baking" : "Paused", oven.left, oven.share);
  if (oven.mode === "done") return { ...base, mode: "done", line: "Done", short: "Done", share: 1 };
  const word = base.gone ? "Offline" : hasOven ? "Off" : "Not set";
  return { ...base, mode: "off", line: word, short: word, share: 0, deg: "" };
}

const latticepie: LiveStill = (t) => {
  const s = pieOf(t);
  const b = t.box;
  const w = b.watch;
  const tx = w ? 38 : 48;
  const d = f(Math.min(b.w - (w ? 14 : 24), b.h - tx - (w ? 8 : 16)));
  const top = f((b.h - tx - d) / 2 + (w ? 1 : 4));
  const a = 360 * s.share;
  const mask = a >= 360 ? "" : `-webkit-mask:conic-gradient(#000 ${f(Math.max(0, a - 6))}deg,transparent ${f(a + 6)}deg);mask:conic-gradient(#000 ${f(Math.max(0, a - 6))}deg,transparent ${f(a + 6)}deg)`;
  const inside = s.mode === "off" ? html`<div>${art(tin())}</div>` : html`<div>${art(pie(["#fbeecb", "#f1dcae", "#d9bd86", "#8b6a45"]))}</div><div style=${mask}>${art(pie(["#e9a24a", "#c9762a", "#8f4614", "#4a1d08"]))}</div>`;
  const deg = s.deg === "" ? nothing : html`<div class=${`${w ? "nm" : "val"} ink`}>${s.deg}</div>`;
  const room = b.w - (w ? 20 : 28) - (s.deg === "" ? 0 : (s.deg.length * (w ? 8 : 15)) + 4);
  return {
    cls: goneCls(s.gone, `${s.mode}${s.lamp && s.mode !== "off" ? " lamp" : ""}`), vars: "--c:#ff7a35",
    body: html`<div class="gl"></div><div class="rk" style=${`height:${f(b.h - tx + 6)}px`}></div><div class="ds" style=${`width:${d}px;height:${d}px;margin-left:${-d / 2}px;top:${top}px`}>${inside}</div>${s.mode === "done" ? scene(b, steam(b.w / 2, top + d * 0.5, 30, 1.2)) : nothing}<div class="foot" style=${`height:${tx + 16}px`}></div><div class="pad">${w ? html`<div class="end">${twoBeside(b, called(t, "Oven"), s.short, deg, b.w - 20 - room, b.w - 20)}</div>` : html`<div class="end row" style="align-items:flex-end;gap:6px"><div class="col sp">${two(b, called(t, "Oven"), s.line, room)}</div>${deg}</div>`}</div>`,
  };
};

// ── fridge: the door you walk past, with its magnets ─────────────────────

/** Letter magnets with a sign each, and a ring for the degree. */
function magnets(words: string, x: number, y: number, z: number, colors: readonly string[]): string {
  return [...words].map((c, i) => {
    const color = colors[i % colors.length]!;
    const x0 = x + i * z * 0.73;
    if (c === "°") {
      const q = z * 0.13, x1 = x0 + z * 0.2, y1 = y - z * 0.58;
      return `<g fill="none"><circle cx="${f(x1)}" cy="${f(y1 + 1.8)}" r="${f(q)}" stroke="#0007" stroke-width="${f(z * 0.15)}"/><circle cx="${f(x1)}" cy="${f(y1)}" r="${f(q)}" stroke="${color}" stroke-width="${f(z * 0.13)}"/><path d="M${f(x1 - q * 1.15)} ${f(y1 - q * 0.2)}a${f(q * 1.15)} ${f(q * 1.15)} 0 0 1 ${f(q)} ${f(-q * 0.9)}" stroke="#fff" stroke-opacity=".6" stroke-width="${f(z * 0.035)}" stroke-linecap="round"/></g>`;
    }
    const text = (dy: number, look: string) => `<text x="${f(x0)}" y="${f(y + dy)}" class="mg" font-size="${z}" ${look}>${c}</text>`;
    return `<g transform="rotate(${[-7, 5, -4, 8][i % 4]} ${f(x0 + z * 0.3)} ${f(y)})">${text(1.8, `fill="#0008" stroke="#0006" stroke-width="${f(z * 0.12)}"`)}${text(0, `fill="${color}" stroke="${color}" stroke-width="${f(z * 0.11)}"`)}${text(-0.8, `fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${f(z * 0.035)}"`)}</g>`;
  }).join("");
}
/** A question mark where the number is not known. */
const sign = (v: number | undefined): string => (v === undefined ? "?" : `${Math.round(v)}°`.replace("-", "\u2212"));

const FOOD = `<path d="M0 38h400M0 74h400" stroke="#7fa1a8" stroke-width="2.500"/><path d="M10 37V17l5-7h8l5 7v20z" fill="#fff" stroke="#9fb7bd"/><path d="M10 24h18v7H10z" fill="#3f7fc4"/><path d="M34 37V20q0-3 3-4v-7h6v7q3 1 3 4v17z" fill="#d98a2b"/><path d="M52 37q-2-15 9-15t9 15z" fill="#d8483b"/><path d="M8 73q0-13 12-13t12 13z" fill="#7fae4a"/><path d="M38 73V58h22v15z" fill="#f0c454"/><path d="M38 58h22v4H38z" fill="#d9a634"/>`;

const magnetdoor: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const freezer = t.sample ? undefined : t.role("freezer").find((one) => one.entity_id !== t.entity?.entity_id) ?? (t.role("temperature").length > 0 ? t.role("freezer")[0] : undefined);
  const own = sensorOf(t, "sensor");
  const fridge = own ?? t.role("temperature")[0];
  const open = t.sample ? undefined : [sensorOf(t, "binary_sensor"), ...t.role("door")].filter((one) => one?.state === "on").map((one) => minutesSince(one) ?? 0).sort((x, y) => y - x)[0];
  const temp = t.sample ? 37 : numberOf(fridge);
  const cold = t.sample ? 0 : numberOf(freezer);
  const two2 = t.sample || freezer !== undefined;
  const list = t.sample ? undefined : t.role("list")[0];
  const count = numberOf(list);
  const note = t.sample ? ["Milk", "Eggs", "Lemons"] : list === undefined || isGone(list) ? [] : count === undefined ? ["Shopping list"] : count === 0 ? ["Nothing", "to buy"] : rowsOf(list, Math.min(3, count));
  const gone = !t.sample && t.entity !== undefined && isGone(t.entity) && temp === undefined && cold === undefined;
  const k = w ? 0.72 : 1;
  const h1 = two2 ? Math.round(b.h * (w ? 0.36 : 0.34)) : 0;
  const top2 = two2 ? h1 + 3 : 0;
  const h2 = b.h - top2;
  const z = w ? 25 : 36;
  const ox = w ? 17 : 25;
  const isOpen = open !== undefined;
  const id = artId("fr");
  const ins = isOpen ? html`<div style=${`position:absolute;left:0;right:0;top:${top2}px;bottom:0`}>${scene({ w: b.w, h: h2 }, `<defs>${lg(id, [0, "#fffbe9"], [1, "#c9dce0"])}</defs><rect width="${f(b.w)}" height="${f(h2)}" fill="url(#${id})"/><g transform="scale(${k})">${FOOD}</g>`)}</div>` : nothing;
  const coldWords = sign(cold);
  const notes = w || note.length === 0 ? nothing : html`<div class="nt" style="right:12px;top:39px">${note.map((one) => html`<div style=${`font-size:${sizeFor(one, 66, 12.5, 7)}px`}>${one}</div>`)}</div>`;
  const chip = `Open${isOpen && open >= 1 ? ` ${spell(Math.floor(open))}` : ""}`;
  return {
    cls: goneCls(gone, isOpen ? "op" : ""), vars: `--c:${isOpen ? "#ff9f43" : "#8fc0b0"}`,
    body: html`${ins}${two2 ? html`<div class="dr" style=${`top:0;height:${h1}px`}>${scene({ w: b.w, h: h1 }, magnets(coldWords, ox, h1 / 2 + z * 0.33, z, ["#e0463b", "#f0b429", "#2f6fd0"]))}<i class="hd" style=${`left:${w ? 6 : 9}px;bottom:${w ? 5 : 9}px;height:${w ? 20 : 34}px`}></i>${w || coldWords.length > 3 ? nothing : html`<div class="sub ld" style=${`position:absolute;right:14px;top:${f(h1 / 2 - 8)}px`}>Freezer</div>`}</div>` : nothing}<div class="dr lo" style=${`top:${top2}px;bottom:0`}>${scene({ w: b.w, h: h2 }, magnets(sign(temp), ox, z * 1.12 + (w ? 0 : 6), w ? z : 42, ["#2f6fd0", "#e0463b", "#f0b429"]))}<i class="hd" style=${`left:${w ? 6 : 9}px;top:${w ? 7 : 11}px;height:${w ? 30 : 52}px`}></i>${notes}${isOpen ? nothing : html`<div class="sub ld" style=${`position:absolute;left:${w ? 17 : 26}px;bottom:${w ? 7 : 14}px`}>${gone ? "Offline" : "Fridge"}</div>`}</div>${isOpen ? html`<div class="chip on al" style=${w ? "height:24px;padding:0 8px;left:6px;bottom:6px" : ""}>${chip}</div>` : nothing}`,
  };
};

// ── clean or dirty: the sign that ends the question ──────────────────────

export interface Sign { side: "clean" | "dirty" | "wash"; word: string; sub: string; share: number | undefined; gone: boolean }
export function signOf(t: LiveDraw, now = Date.now()): Sign {
  const w = t.box.watch;
  const clean = (end: Date | undefined, at = end === undefined ? "" : moment(end, new Date(now))): Sign => {
    return { side: "clean", word: "Clean", sub: at === "" ? "" : w ? at.charAt(0).toUpperCase() + at.slice(1) : `Done ${at}`, share: undefined, gone: false };
  };
  if (t.sample) return clean(undefined, `at ${hourWords(20 + 5 / 6)}`);
  const machine = machineOf(t, sensorOf(t, "sensor", "binary_sensor", "switch"), now);
  if (machine.mode === "run" || machine.mode === "paused") return { side: "wash", word: machine.mode === "paused" ? "Paused" : "Washing", sub: machine.left === undefined ? "" : `${spell(machine.left)} left`, share: machine.share, gone: false };
  const flip = sensorOf(t, "input_boolean") ?? heard(t, "flip");
  if (machine.gone || (isGone(flip) && flip !== undefined && !machine.told)) return { side: "dirty", word: "?", sub: "Offline", share: undefined, gone: true };
  const end = machine.mode === "done" ? machine.since : undefined;
  const turned = isGone(flip) ? undefined : changedAt(flip);
  // The newest wins: the end of the wash, or the sign as somebody turned it.
  const mark = flip === undefined ? t.answers.mark(markKey(t, "sign")) : undefined;
  if (mark?.at !== undefined && mark.n > 0 && (machine.mode !== "done" || mark.at >= (end?.getTime() ?? 0))) {
    if (mark.n !== 2) return clean(end);
    return { side: "dirty", word: "Dirty", sub: w ? "Not run yet" : "Put yours in too", share: undefined, gone: false };
  }
  const byHand = flip !== undefined && !isGone(flip) && (machine.mode !== "done" || (turned?.getTime() ?? 0) >= (end?.getTime() ?? 0));
  if (byHand ? flip.state === "on" : machine.mode === "done") return clean(end);
  return { side: "dirty", word: "Dirty", sub: w ? "Not run yet" : "Put yours in too", share: undefined, gone: false };
}

const dishsign: LiveStill = (t) => {
  const s = signOf(t);
  const b = t.box;
  const w = b.watch;
  const px = b.w - (w ? 12 : 18) - (w ? 8 : 16);
  const most = s.side === "wash" ? (w ? 20 : 32) : w ? 27 : 44;
  return {
    cls: goneCls(s.gone), vars: "--c:#19a9a2",
    body: html`<div class="sg3"><div class=${`fc ${s.side}`}>${line("big", s.word, px, most)}${s.sub === "" ? nothing : line("sub", s.sub, px, w ? 11.5 : 12.5, "color:#ffffffe0")}${s.share === undefined ? nothing : html`<i class="bar" style=${`width:${f(s.share * 100)}%`}></i>`}</div></div>`,
  };
};

export const kitchenStills = { latticepie, magnetdoor, dishsign };

export const KITCHEN_STYLES = `
.root .k-latticepie{background:linear-gradient(#2a1a14,#120d0c)}.k-latticepie .gl{position:absolute;inset:0;background:radial-gradient(85% 60% at 50% 42%,#ff8a3a,#a63d14 48%,transparent 82%);opacity:.34}.k-latticepie.lamp .gl{opacity:.8}.k-latticepie.off .gl{opacity:0}
.k-latticepie .rk{position:absolute;left:0;right:0;top:0;background:repeating-linear-gradient(90deg,#0000 0 13px,#ffe0c01c 13px 14.5px)}.k-latticepie .ds{position:absolute;left:50%;border-radius:50%;background:radial-gradient(circle at 36% 28%,#8f949c,#3a3d44 60%,#22242a);box-shadow:0 8px 16px #000a,inset 0 0 0 1.5px #ffffff45}.k-latticepie .ds>div{position:absolute;inset:4%}.k-latticepie .ds svg{display:block}
.root .k-magnetdoor{background:#0e1412}.k-magnetdoor .mg{font-family:inherit;font-weight:700;stroke-linejoin:round;paint-order:stroke}.k-magnetdoor .dr{position:absolute;left:0;right:0;transform-origin:100% 50%;background:linear-gradient(100deg,#a9cdbf,#86b0a1 45%,#658f81);box-shadow:inset 0 2px 1px #ffffff80,inset 0 -3px 5px #1c3a3155}.k-magnetdoor .dr .art{overflow:visible}.k-magnetdoor.op .lo{transform:perspective(420px) rotateY(66deg)}
.k-magnetdoor .nt{position:absolute;padding:15px 11px 7px;background:linear-gradient(#fffdf4,#f3ecd8);color:#33302a;font-size:12.5px;font-weight:600;line-height:17px;transform:rotate(3deg);box-shadow:0 3px 6px #0005;border-radius:2px;white-space:nowrap}.k-magnetdoor .nt:before{content:"";position:absolute;left:50%;top:-5px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a8c,#d23c33 60%);box-shadow:0 2px 3px #0006}
.root .k-magnetdoor .ld{color:#17332b;font-weight:600}.k-magnetdoor .hd{position:absolute;width:7px;border-radius:4px;background:linear-gradient(90deg,#fff,#a9b0b2 60%,#6c7476);box-shadow:2px 2px 4px #0006}.root .k-magnetdoor .al{position:absolute;left:10px;bottom:10px;background:#c4530c;color:#fff;box-shadow:0 2px 6px #0004}.k-magnetdoor.na .dr{filter:grayscale(1) brightness(.8)}
.root .k-dishsign{background:repeating-linear-gradient(90deg,#ffffff0a 0 1px,transparent 1px 3px),linear-gradient(100deg,#a7abb1,#d5d8dc 30%,#9a9ea5 62%,#74787f)}.k-dishsign .sg3{position:absolute;inset:9px}.wx .k-dishsign .sg3{inset:6px}.k-dishsign .fc{position:absolute;inset:0;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:0 5px 10px #0007,inset 0 0 0 1.5px #ffffff5c,inset 0 0 0 4px #00000014;overflow:hidden}.wx .k-dishsign .fc{border-radius:11px}
.k-dishsign .clean{background:linear-gradient(#16a299,#076d6a)}.k-dishsign .dirty{gap:5px;padding-bottom:4px;background:linear-gradient(#5a4038,#37251f)}.k-dishsign .wash{gap:5px;padding-bottom:4px;background:linear-gradient(#2f7fe0,#1c55a8)}.k-dishsign.na .fc{background:linear-gradient(#5c6068,#3b3e45)}.root .k-dishsign .fc .big{font-weight:700}.wx .k-dishsign .fc .big{font-size:27px}.wx .k-dishsign .fc.wash .big{font-size:20px;letter-spacing:-.03em}.ph .k-dishsign .fc.wash .big{font-size:32px}.k-dishsign .bar{position:absolute;left:0;bottom:0;height:5px;background:#fff}.wx .k-dishsign .bar{height:3px}
`;
