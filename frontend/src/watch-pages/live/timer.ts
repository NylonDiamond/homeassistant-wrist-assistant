// The stills of a timer and of a to-do list. The mock's drawings are in
// 60-scenes-alarm-timer.js.

import { type TemplateResult, html, nothing } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { art, clockWords, minutesOf, textOf, wordsOf } from "./art.js";
import { type LiveStill, clamp, isGone, numberOf } from "./kit.js";

export interface Clock {
  mode: "idle" | "run" | "pause" | "done";
  /** Seconds left, and of how many. */
  left: number;
  length: number;
}

/** 8:24, and 1:40:00 from a hundred minutes on. */
export function clockFace(seconds: number): string {
  const t = Math.max(0, Math.ceil(seconds));
  const hours = t >= 6000 ? Math.floor(t / 3600) : 0;
  const minutes = Math.floor((t - hours * 3600) / 60);
  const rest = String(t % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/** Seconds of a duration, as a timer writes one: 0:12:00, or 720. */
function secondsOf(entity: LiveEntity | undefined, attribute: string): number | undefined {
  const words = textOf(entity, attribute);
  if (words === undefined) return numberOf(entity, attribute);
  const days = /^(\d+) days?, /.exec(words);
  const minutes = minutesOf({ entity_id: "", state: days === null ? words : words.slice(days[0].length) });
  return minutes === undefined ? undefined : Math.round(minutes * 60) + (days === null ? 0 : Number(days[1]) * 86_400);
}

/** A finished timer is idle in Home Assistant: one that says it runs with its
 * end behind it is done. */
export function clockOf(entity: LiveEntity | undefined, now = Date.now()): Clock {
  const length = secondsOf(entity, "duration") ?? 0;
  const remaining = secondsOf(entity, "remaining") ?? length;
  if (entity?.state === "active") {
    const end = Date.parse(textOf(entity, "finishes_at") ?? "");
    const left = Number.isFinite(end) ? (end - now) / 1000 : remaining;
    return left <= 0 ? { mode: "done", left: 0, length } : { mode: "run", left, length: Math.max(length, left) };
  }
  return entity?.state === "paused" ? { mode: "pause", left: remaining, length: Math.max(length, remaining) } : { mode: "idle", left: length, length };
}

const QUICK = [5, 10, 15, 30, 60];

export const timer: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const s: Clock = t.sample ? { mode: "run", left: 504, length: 660 } : clockOf(t.entity);
  const { mode } = s;
  const [idle, run] = [mode === "idle", mode === "run"];
  const sm = b.w < (w ? 150 : 250);
  const part = s.length > 0 ? clamp((s.left / s.length) * 100, 0, 100) : 0;
  const off = (100 - part).toFixed(2);
  const face = gone ? "0:00" : clockFace(s.left);
  /** Hours need more room than the mock's minutes. */
  const long = face.length > 5;
  const picture = { vars: "--c:#ff9500", cls: `${mode}${gone ? " gone" : ""}` };
  const ends = t.sample ? new Date(2026, 0, 1, 21, 49) : new Date(Date.now() + s.left * 1000);
  const end = gone ? "Offline" : run ? `${w && b.low ? "Ends" : "Ends at"} ${clockWords(ends)}` : mode === "pause" ? "Paused" : "Tap to start";
  const icon = run ? "pause.fill" : "play.fill";
  const arrows = (n: number) => (gone ? nothing : html`<div class="ud">${t.symbol("chevron.compact.up", n)}${t.symbol("chevron.compact.down", n)}</div>`);
  const quick = html`<div class="sc">${QUICK.map((q) => html`<b class=${s.length === q * 60 ? "o" : ""}>${q}</b>`)}</div>`;
  const ring = (d: number, inside: TemplateResult, sw: number) => {
    const circle = (cls: string, rest: string) => `<circle class="${cls}" cx="${d / 2}" cy="${d / 2}" r="${d / 2 - sw / 2}" stroke-width="${sw}" ${rest}/>`;
    return html`<div class="rg" style=${`width:${d}px;height:${d}px`}>${art(`<svg class="ri0" viewBox="0 0 ${d} ${d}" width="${d}" height="${d}" aria-hidden="true">${circle("", "")}${circle("arc", `pathLength="100" stroke-dasharray="100 200" stroke-dashoffset="${off}"`)}</svg>`)}${inside}</div>`;
  };
  if (mode === "done") {
    const stop = html`<div class="btn stp1" style=${`padding:0 ${w ? 13 : 18}px`}>Stop</div>`;
    const bell = html`<span class="bl">${t.symbol("bell.fill", b.low ? (w ? 19 : 23) : w ? 22 : 30)}</span>`;
    if (b.low) return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:${w ? 8 : 12}px;padding:0 ${w ? 6 : 8}px 0 ${w ? (sm ? 9 : 11) : 15}px`}>${w && sm ? nothing : bell}<div class="col sp"><div class="nm ink">${t.name} is done</div><div class="sub ink" style="color:#ffffffe0">${sm ? "Tap to stop" : "Just now"}</div></div>${sm ? nothing : stop}</div>` };
    const narrow = b.w < (w ? 90 : 150);
    const words = sm && (w || b.h < 150 || b.w < 150) ? html`<div class="nm ink">${t.name} is done</div>` : sm ? html`<div class="val ink" style="white-space:normal">${t.name}<br>is done</div>` : html`<div class="val ink">${t.name} is done</div>`;
    return { ...picture, body: html`<div class="pad"><div class="row" style="justify-content:space-between;align-items:flex-start">${bell}${narrow ? nothing : stop}</div><div class="end">${words}<div class="sub ink" style="color:#ffffffe0">${narrow ? "Tap to stop" : "Just now"}</div></div></div>` };
  }
  if (b.low) return { ...picture, body: html`<div class="fill side" style=${`--v:${part.toFixed(1)}%`}></div><div class="pad" style=${`flex-direction:row;align-items:center;gap:${sm ? 4 : w ? 9 : 12}px;padding:0 ${w ? 11 : 15}px`}>${sm || gone ? nothing : html`<span class="ink">${t.symbol(icon, w ? 17 : 20)}</span>`}<div class="col sp"><div class="nm ink">${t.name}</div>${sm ? nothing : html`<div class="sub ink" style="color:#fffc">${end}</div>`}</div><div class="row" style=${`gap:${w ? 6 : 9}px`}><div class="val ink" style=${w && (sm || long) ? "font-size:17px" : long && sm ? "font-size:20px" : ""}>${gone ? "" : face}</div>${sm || (w && long) ? nothing : arrows(w ? 11 : 14)}</div></div>` };
  // Small and not running: plain glass, no ring round a timer that does nothing.
  if (sm && b.h < (w ? 90 : 170) && idle) return { ...picture, body: html`<div class="pad"><div class="row" style="justify-content:space-between;align-items:flex-start"><span>${t.symbol("play.fill", w ? 17 : 22)}</span>${arrows(w ? 11 : 14)}</div><div class="end">${gone ? html`<div class="nm">${t.name}</div><div class="sub">Offline</div>` : html`<div class="val" style=${`font-size:${w ? (long ? 20 : 26) : long ? 28 : 34}px`}>${face}</div><div class="nm" style=${`margin-top:${w ? 1 : 3}px`}>${t.name}</div>${!w && b.h > 140 ? html`<div style="margin:8px -4px -4px">${quick}</div>` : nothing}`}</div></div>` };
  if (sm && b.h < (w ? 90 : 170)) {
    const E = 5.5;
    const [W, H] = [b.w - E * 2, b.h - E * 2];
    const q = w ? 10.5 : 16.5;
    const path = (cls: string, rest: string) => `<path class="${cls}" d="M${b.w / 2} ${E}H${E + W - q}a${q} ${q} 0 0 1 ${q} ${q}V${E + H - q}a${q} ${q} 0 0 1 -${q} ${q}H${E + q}a${q} ${q} 0 0 1 -${q} -${q}V${E + q}a${q} ${q} 0 0 1 ${q} -${q}z" pathLength="100"${rest}/>`;
    return { ...picture, body: html`${art(`<svg class="tmedge" viewBox="0 0 ${b.w} ${b.h}" width="${b.w}" height="${b.h}" aria-hidden="true">${path("", "")}${path("arc", ` stroke-dasharray="100 200" stroke-dashoffset="${off}"`)}</svg>`)}<div class="pad" style=${`align-items:center;justify-content:center;gap:${w ? 2 : 4}px;padding:6px`}><div class="val" style=${`font-size:${w ? (long ? 19 : 24) : long ? 28 : 36}px`}>${face}</div><div class="nm" style="max-width:92%">${t.name}</div></div>` };
  }
  if (sm) {
    const foot = idle && !gone && b.w > (w ? 90 : 150);
    const d = Math.round(Math.min(b.w - (w ? 20 : 30), b.h - (w ? 32 : foot ? 72 : 62)));
    const size = d < (w ? 66 : 92) ? (w ? (long ? 14 : 17) : long ? 18 : 22) : !w && d > 110 ? (long ? 25 : 32) : long ? (w ? 16 : 20) : undefined;
    return { ...picture, body: html`<div class="pad" style=${`align-items:center;padding:${w ? "8px 7px 7px" : "14px 14px 12px"}`}>${ring(d, gone ? html`${t.symbol("timer", d * 0.3)}` : html`<div class="val" style=${size === undefined ? "" : `font-size:${size}px`}>${face}</div>`, w ? 5 : 8)}<div class="nm" style="margin-top:auto;max-width:100%">${t.name}</div>${w ? nothing : foot ? html`<div style="align-self:stretch;margin:5px 2px -2px">${quick}</div>` : b.h > 150 ? html`<div class="sub">${end}</div>` : nothing}</div>` };
  }
  const d = Math.round(Math.min(b.h - (w ? 20 : 28), w ? 62 : 118));
  return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;justify-content:space-between;gap:${w ? 8 : 20}px;padding:0 ${w ? 10 : 15}px 0 ${w ? 11 : 16}px`}><div class="col sp" style=${`max-width:${w ? 110 : 210}px`}><div class="nm">${t.name}</div>${gone ? nothing : html`<div class="row" style=${`gap:${w ? 6 : 11}px;margin:${w ? 2 : 3}px 0 ${idle ? (w ? 5 : 9) : w ? 2 : 4}px`}><div class="big" style=${long ? `font-size:${w ? 24 : 36}px` : ""}>${face}</div>${arrows(w ? 13 : 18)}</div>`}${idle && !gone ? quick : html`<div class="sub">${end}</div>`}</div>${ring(d, t.symbol(gone ? "timer" : icon, d * 0.28), w ? 6 : 8)}</div>` };
};

// ── to-do ────────────────────────────────────────────────────────────────

const SHOPPING = ["Milk", "Eggs", "Coffee beans", "Lemons", "Dish soap", "Spinach", "Paper towels", "Butter", "Bananas", "Olive oil", "Rice"];
const TASKS = ["Call the plumber", "Fix porch light", "Wrap gifts", "Book dentist", "Water the plants", "Take out recycling", "Change the filter"];

/** The rows of a list: the panel knows how many are open but not what they
 * say, so it stands in words of the list's kind, never more than there are. */
export function rowsOf(entity: LiveEntity | undefined, count: number): string[] {
  const rows = /shop|grocer|store|market|costco/.test(wordsOf(entity)) || entity === undefined ? SHOPPING : TASKS;
  return Array.from({ length: Math.min(count, 14) }, (_, i) => rows[i % rows.length]!);
}

export const todo: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const gone = !t.sample && isGone(t.entity);
  const n = t.sample ? 7 : gone ? 0 : Math.max(0, Math.round(numberOf(t.entity) ?? 0));
  const list = rowsOf(t.sample ? undefined : t.entity, n);
  const picture = { vars: `--c:${rowsOf(t.sample ? undefined : t.entity, 1)[0] === TASKS[0] ? "#a886ff" : "#4f94ff"}`, cls: gone ? "gone" : "" };
  const row = (words: string) => html`<div class="rw"><div class="ri"><div class="cb"></div><div class="wd">${words}</div></div></div>`;
  const none = gone ? "Offline" : "All done";
  if (b.low) return { ...picture, body: html`<div class="pad" style=${`flex-direction:row;align-items:center;gap:10px;padding:0 ${w ? 11 : 15}px`}><div class="rows sp" style=${`--r:${b.h}px;height:${b.h}px`}>${n > 0 ? list.slice(0, 1).map(row) : html`<div class="ri"><div class="nm">${t.name}</div></div>`}</div>${n > 0 ? html`<div class="col" style=${`align-items:flex-end;max-width:52%${b.w > (w ? 150 : 250) ? "" : ";flex:none"}`}>${b.w > (w ? 150 : 250) ? html`<div class="nm" style="max-width:100%">${t.name}</div>` : nothing}<div class="sub">${n} left</div></div>` : html`<div class="sub">${none}</div>`}</div>` };
  const px = w ? 10 : 14;
  const head = w ? (b.h < 100 ? 25 : 30) : b.h < 140 ? 36 : 42;
  const R = w ? 34 : 40;
  const add = !gone && b.h - head - R * 2 >= (w ? 34 : 40);
  const room = b.h - head - (add ? (w ? 38 : 44) : w ? 0 : 3);
  const k = Math.max(1, Math.floor(room / R));
  const r = Math.max(R, Math.min(room / k, R * 1.18));
  return { ...picture, body: html`<div class="pad" style=${`padding:0 ${px}px`}><div class="hd" style=${`height:${head}px;padding-top:${w ? 2 : 4}px`}><div class="nm sp">${t.name}</div><div class=${b.w < (w ? 150 : 250) || w ? "nm" : "val"} style="color:color-mix(in srgb,var(--c) 62%,#fff)">${n > 0 ? n : ""}</div></div><div class="rows" style=${`--r:${r.toFixed(1)}px;height:${(r * k).toFixed(1)}px`}>${list.slice(0, k + 1).map(row)}${n > 0 ? nothing : html`<div class="sub" style=${`line-height:${r}px`}>${none}</div>`}</div>${add ? html`<div class="ad" style=${`height:${w ? 34 : 44}px;margin:${w ? "auto -5px 5px" : "auto 0 0"}`}><span>${t.symbol(w ? "microphone.fill" : "plus", w ? 14 : 16)}</span>Add</div>` : nothing}</div>` };
};

export const TIMER_STYLES = `
.k-timer.done,.wx .k-timer.done{background:linear-gradient(160deg,#ffab2e,#e27400)}
.k-timer .stp1{background:#fff;color:#8a4500}.k-timer .rg{position:relative;flex:none;display:grid;place-items:center}.k-timer .rg>.ri0{position:absolute;inset:0;transform:rotate(-90deg)}.k-timer .tmedge{position:absolute;inset:0}.k-timer .tmedge path{fill:none;stroke:#ffffff24;stroke-width:3}.k-timer .ri0 circle{fill:none;stroke:#ffffff1f}.k-timer .ri0 .arc,.k-timer .tmedge .arc{stroke:var(--c);stroke-linecap:round}.k-timer.idle .ri0 .arc{stroke:#ffffff30}.k-timer.pause .ri0 .arc,.k-timer.pause .tmedge .arc{stroke:#ff95008c}
.k-timer.pause .fill{opacity:.55}.k-timer.idle .fill{opacity:0}
.k-timer .sc{display:flex;justify-content:space-between;align-items:center;position:relative}.k-timer .sc b{font-size:12.5px;font-weight:600;color:#ffffff80;width:22px;text-align:center;border-radius:11px;height:22px;line-height:22px}.k-timer .sc b.o{background:#fff;color:#17181b}.wx .k-timer .sc b{font-size:11.5px;width:19px;height:19px;line-height:19px}
.k-timer .ud{display:flex;flex-direction:column;align-items:center;gap:1px;color:#ffffff9c}.k-timer .bl{transform-origin:50% 10%;animation:tbl 1.4s ease-in-out infinite}@keyframes tbl{0%,60%,100%{transform:none}10%,30%,50%{transform:rotate(11deg)}20%,40%{transform:rotate(-11deg)}}
.k-todo .hd{display:flex;align-items:center;gap:9px;flex:none}.k-todo .rows{overflow:hidden;position:relative;flex:none}.k-todo .rows.sp{flex:1}
.k-todo .rw{height:var(--r);overflow:hidden}.k-todo .ri{height:var(--r);display:flex;align-items:center;gap:11px}.wx .k-todo .ri{gap:8px}
.k-todo .cb{width:23px;height:23px;border-radius:50%;flex:none;display:grid;place-items:center;box-shadow:inset 0 0 0 1.8px #ffffff70;color:#fff}.wx .k-todo .cb{width:20px;height:20px}
.k-todo .wd{font-size:14.5px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wx .k-todo .wd{font-size:13px}
.k-todo .rw+.rw .ri{box-shadow:inset 0 1px 0 #ffffff12}
.k-todo .ad{display:flex;align-items:center;gap:11px;color:color-mix(in srgb,var(--c) 62%,#fff);font-size:14.5px;font-weight:600;flex:none}.wx .k-todo .ad{gap:7px;font-size:13px;justify-content:center;background:#ffffff14;border-radius:12px}.k-todo .ad span{width:23px;display:grid;place-items:center}.wx .k-todo .ad span{width:auto}`;
