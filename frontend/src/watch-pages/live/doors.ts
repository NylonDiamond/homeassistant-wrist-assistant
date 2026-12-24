// The stills of a door, window, motion or leak sensor, and of what is still
// open. The mock's drawings are in 30-camera-people-doors.js.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveEntity, liveChoiceFor, liveFace, liveOption } from "../live-tiles.js";
import { type LiveDraw, type LiveStill, clamp, isGone, rail } from "./kit.js";
import { ageWords, andWords, art, minutesSince } from "./words.js";

export type Opening = "door" | "glass" | "slide" | "tilt" | "motion" | "leak";
const DAY = 1440;
const COLORS: Readonly<Record<string, string>> = { motion: "#64d2ff", leak: "#3d9bff" };
const colorOf = (type: Opening) => COLORS[type] ?? "#ff9f0a";

/** Times it was open, in minutes from a day ago to now; no end: still open. */
type Span = readonly [from: number, to?: number];
interface Way { gone: boolean; open: boolean; words: string; log: readonly Span[]; /** Minutes since it changed. */ age: number | undefined }

/** What the home says of the last 24 hours: only when it changed last. When it
 * was opened before that is in the history, which a still does not read. */
export function openingOf(entity: LiveEntity | undefined, type: Opening, now = Date.now()): Way {
  const gone = isGone(entity);
  const open = !gone && entity?.state === "on";
  const age = gone ? undefined : minutesSince(entity, now);
  const some = age === undefined ? undefined : ageWords(age);
  const log: Span[] = gone || age === undefined ? [] : open ? [[Math.max(0, DAY - age)]] : age < DAY ? [[Math.max(0, DAY - age - (type === "motion" ? 2 : 8)), DAY - age]] : [];
  const long = some === undefined || some === "now" ? "" : some;
  const words = gone ? "Offline" : type === "motion" ? (open ? "Motion now" : some === undefined || age! >= DAY ? "No motion" : some === "now" ? "Just now" : `${some} ago`)
    : type === "leak" ? (open ? `Water${long === "" ? "" : `, ${long}`}` : "Dry") : open ? `Open${long === "" ? "" : ` ${long}`}` : "Closed";
  return { gone, open, words, log, age };
}

const at = (h: number, m: number) => (h * 60 + m - (21 * 60 + 41) + DAY) % DAY;
const SAMPLES: Readonly<Record<Opening, Way>> = {
  door: { gone: false, open: false, words: "Closed", age: 120, log: [[at(7, 2), at(7, 4)], [at(8, 1), at(8, 4)], [at(15, 40), at(15, 43)], [at(17, 46), at(17, 50)], [at(19, 41), at(19, 44)]] },
  glass: { gone: false, open: true, words: "Open 12 min", age: 12, log: [[at(7, 5), at(7, 25)], [at(13, 30), at(15, 5)], [at(21, 29)]] },
  slide: { gone: false, open: false, words: "Closed", age: 131, log: [[at(7, 30), at(8, 10)], [at(12, 5), at(13, 20)], [at(18, 20), at(19, 30)]] },
  tilt: { gone: false, open: false, words: "Closed", age: 686, log: [[at(22, 30), at(6, 40)], [at(9, 0), at(10, 15)]] },
  motion: { gone: false, open: true, words: "Motion now", age: 1, log: [[at(6, 45), at(7, 5)], [at(8, 0), at(8, 4)], [at(15, 40), at(15, 48)], [at(17, 48), at(18, 0)], [at(20, 10), at(20, 14)], [DAY - 1]] },
  leak: { gone: false, open: false, words: "Dry", age: undefined, log: [] },
};

/** The last 24 hours as a thin line, colored where it was open. */
export function dayRail(log: readonly Span[], type: Opening): string {
  const p: string[] = [];
  let q = 0;
  for (const [a, z] of log) {
    const from = Math.max(q, a / 14.4);
    const to = Math.min(100, Math.max((z ?? DAY) / 14.4, from + (type === "motion" ? 1 : 0.8)));
    p.push(`#ffffff2e ${q.toFixed(2)}% ${from.toFixed(2)}%`, `${colorOf(type)} ${from.toFixed(2)}% ${to.toFixed(2)}%`);
    q = to;
  }
  p.push(`#ffffff2e ${q.toFixed(2)}% 100%`);
  return `linear-gradient(90deg,${p.join(",")})`;
}

// The drawings, 100 by 100.
const doorway = (glass: boolean) => `<div class="opdoor"><div class="sill"></div><div class="hole"><i class="lt"></i></div><div class="leaf${glass ? " gl" : ""}"><i class="pn a"></i><i class="pn b"></i>${glass ? '<i class="pn c"></i>' : ""}<i class="kb"></i><i class="sd"></i></div><div class="frm"></div></div>`;
const PANE = '<i class="sky"></i><i class="gl1"></i>';
const sash = (tilts: boolean) => (tilts ? `<div class="opwin tl"><div class="out">${PANE}</div><div class="sash"><div class="gs">${PANE}</div><i class="hd"></i></div><div class="frm"></div></div>`
  : `<div class="opwin sl"><div class="out">${PANE}</div><div class="top"><div class="gs">${PANE}</div></div><div class="sash"><div class="gs">${PANE}</div><i class="hd"></i></div><div class="frm"></div></div>`);
const ripple = (k: number, z: number) => {
  const u = 100 / z;
  const on = k > 0.05;
  return `<svg viewBox="0 0 100 100" class="oprip${k > 0.97 ? " go" : ""}">${[19, 32.5, 46].map((r, i) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${on ? "var(--c)" : "#fff"}" stroke-width="${(1.5 * u).toFixed(2)}" class="q${i}" style="opacity:${on ? clamp([0.7, 0.4, 0.18][i]! * (0.45 + 0.55 * k), 0, 1).toFixed(2) : [0.26, 0.17, 0.1][i]}"/>`).join("")}<circle cx="50" cy="50" r="${((z < 45 ? 3 : 4) * u).toFixed(2)}" fill="${on ? "var(--c)" : "#ffffff70"}" style="opacity:${on ? (0.6 + 0.4 * k).toFixed(2) : 1}"/></svg>`;
};
const drop = (wet: boolean) => `<svg viewBox="0 0 100 100" class="opdrop"><defs><linearGradient id="dr1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ccbff"/><stop offset="1" stop-color="#1f74e0"/></linearGradient><clipPath id="dcl"><path d="M50 10C62 28 77 44 77 61a27 27 0 0 1-54 0C23 44 38 28 50 10z"/></clipPath></defs><path d="M50 10C62 28 77 44 77 61a27 27 0 0 1-54 0C23 44 38 28 50 10z" fill="#ffffff12" stroke="#ffffff${wet ? "90" : "66"}" stroke-width="2.600"/><g clip-path="url(#dcl)"><rect class="lv2" x="15" y="${wet ? 34 : 84}" width="70" height="70" fill="${wet ? "url(#dr1)" : "#ffffff1c"}"/></g><path d="M34 60c0 9 5 15 12 17" fill="none" stroke="#fff" stroke-opacity="${wet ? 0.75 : 0.35}" stroke-width="3.600" stroke-linecap="round"/></svg>`;

const drawn = (type: Opening, open: boolean, z: number, age?: number): TemplateResult => {
  const k = type !== "motion" ? 0 : open ? 1 : age === undefined ? 0 : clamp(0.82 - age / 70, 0, 0.82);
  return art(`<div class="opart" style="--z:${(z / 100).toFixed(4)};width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;--o:${open ? 1 : 0}"><div class="in">${type === "motion" ? ripple(k, z) : type === "leak" ? drop(open) : type === "door" || type === "glass" ? doorway(type === "glass") : sash(type === "tilt")}</div></div>`);
};

const opening: LiveStill = (t) => {
  const type = (t.option("type") as Opening | undefined) ?? "door";
  const s = t.sample ? SAMPLES[type] : openingOf(t.entity, type);
  const b = t.box;
  const w = b.watch;
  const line = s.gone ? nothing : rail(1, dayRail(s.log, type));
  const name = html`<div class="nm">${t.name}</div>`;
  const state = (style = "", words = s.words) => html`<div class="sub st" style=${style}>${words}</div>`;
  const cls = `${s.open ? "open " : ""}${s.gone ? "gone " : ""}o-${type}`;
  const vars = `--c:${colorOf(type)}`;
  const picture = (z: number) => drawn(type, s.open, z, s.age);
  if (b.low) {
    const narrow = b.w < (w ? 130 : 260);
    // The color says it is open: a long name is worth more than the word.
    const short = w && !narrow && t.name.length > 10 ? s.words.replace(/^Open (?=\d)/, "") : s.words;
    return { cls, vars, body: html`<div class="pad r">${w && b.w < 130 ? nothing : picture(w ? 29 : 38)}<div class="col sp">${name}${narrow ? state() : nothing}</div>${narrow ? nothing : state(`font-size:${w ? 12.5 : 14.5}px`, short)}</div>${line}` };
  }
  if (b.w < (w ? 96 : 150) || b.tall) {
    const z = Math.min(b.w - (w ? 20 : 16), b.h - (w ? 60 : 74));
    return { cls, vars, body: html`<div class="pad t"><div style="flex:1;display:grid;place-items:center;margin-top:-4px">${picture(z)}</div><div class="nm" style="max-width:100%">${t.name}</div>${state()}</div>${line}` };
  }
  if (type === "motion") {
    const q = w ? 44 : 61;
    const m = w ? 28 : 38;
    return { cls, vars, body: html`<div style=${`position:absolute;right:${m - q / 2}px;top:${m - q / 2}px`}>${picture(q)}</div><div class="pad m"><div class="end">${name}${state()}</div></div>${line}` };
  }
  const most = w ? (b.w < 130 ? Math.min(b.h - 46, 46) : b.h - 26) : b.h - (b.w < 230 ? 38 : 46);
  const right = w ? (b.w < 130 ? 6 : 12) : b.w < 230 ? 8 : 16;
  // As large as it is beside the words, or ends above them.
  const long = Math.max(t.name.length * (w ? 7.2 : 7.8), s.words.length * (w ? 6.4 : 7));
  const above = b.h - (w ? 7 : 12) - (w ? 46 : 60);
  const z = Math.min(most, Math.max(above, (b.w - (w ? 14 : 20) - right - long) / 0.84));
  return { cls, vars, body: html`<div style=${`position:absolute;right:${right}px;top:${w ? 7 : b.w < 230 ? 12 : 14}px`}>${picture(z)}</div><div class="pad m"><div class="end">${name}${state()}</div></div>${line}` };
};

// ── what is still open ───────────────────────────────────────────────────

export interface Loose { name: string; words: string; button: string; color: string; icon: string | undefined; type: Opening; many?: boolean }
const OPEN = "#ff9f0a";

/** What the picked kinds have open or on, in the order of the kinds. */
export function looseOf(t: Pick<LiveDraw, "role" | "nameOf" | "option">, now = Date.now()): { rows: Loose[]; watched: string[]; lost: number } {
  const picked = t.option("watch");
  const kinds = Array.isArray(picked) ? picked : ["doors", "windows", "locks"];
  const skipped = t.option("skip");
  const skip = new Set(Array.isArray(skipped) ? skipped : []);
  const option = liveOption(liveFace("opening")!, "type")!;
  const rows: Loose[] = [];
  const watched: string[] = [];
  let lost = 0;
  const since = (word: string, entity: LiveEntity, comma = "") => {
    const minutes = minutesSince(entity, now);
    return minutes === undefined || minutes < 1 ? word : `${word}${comma} ${ageWords(minutes)}`;
  };
  for (const kind of ["doors", "windows", "leaks", "locks", "lights"]) {
    if (!kinds.includes(kind)) continue;
    const all = t.role(kind).filter((one) => !skip.has(one.entity_id));
    if (all.length === 0) continue;
    watched.push(kind);
    lost += all.filter(isGone).length;
    const loose = all.filter((one) => !isGone(one) && (one.entity_id.startsWith("lock.") ? !/^(locked|locking)$/.test(one.state ?? "") : one.entity_id.startsWith("cover.") ? !/^(closed|closing)$/.test(one.state ?? "") : one.state === "on"));
    if (kind === "lights" && loose.length > 2) {
      rows.push({ name: `${loose.length} lights on`, words: loose.slice(0, 3).map(t.nameOf).join(", ") + (loose.length > 3 ? "..." : ""), button: "All off", color: "#ffb35c", icon: "lightbulb.fill", type: "door", many: true });
      continue;
    }
    for (const one of loose) {
      const type = (liveChoiceFor(option, one) ?? "door") as Opening;
      const row = { name: t.nameOf(one), color: OPEN, icon: undefined, type };
      if (kind === "lights") rows.push({ ...row, words: "On", button: "Off", color: "#ffb35c", icon: "lightbulb.fill" });
      else if (kind === "locks") rows.push({ ...row, words: one.state === "jammed" ? "Jammed" : "Unlocked", button: "Lock", icon: "lock.open.fill" });
      else if (kind === "leaks") rows.push({ ...row, words: since("Water", one, ","), button: "", color: "#3d9bff", type: "leak" });
      else if (one.entity_id.startsWith("cover.")) rows.push({ ...row, words: since("Open", one), button: "Close", icon: "door.garage.open" });
      else rows.push({ ...row, words: since("Open", one), button: "Skip" });
    }
  }
  return { rows, watched, lost };
}

/** The words when nothing is open. */
export function calmWords(watched: readonly string[], night: boolean, lost: number, small = false): { words: string; short: string; sub: string } {
  const only = watched.length === 1 ? watched[0]! : "";
  const [words, short] = night ? ["Ready for the night", "Ready"] : only === "lights" ? ["All off", "All off"] : only === "locks" ? ["All locked", "Locked"] : only === "leaks" ? ["All dry", "Dry"] : ["All closed", "Closed"];
  const list = small && watched.length > 2 ? watched.join(", ") : andWords(watched);
  return { words, short, sub: lost > 0 ? `${lost} offline` : list === "" ? "Pick what to watch" : list[0]!.toUpperCase() + list.slice(1) };
}

const still: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { rows, watched, lost } = t.sample
    ? { rows: [{ name: "Patio Door", words: "Open 12 min", button: "Skip", color: OPEN, icon: undefined, type: "glass" }, { name: "Shed", words: "Unlocked", button: "Lock", color: OPEN, icon: "lock.open.fill", type: "door" }] satisfies Loose[] as Loose[], watched: ["doors", "windows", "locks"], lost: 0 }
    : looseOf(t);
  const low = b.low;
  const sm = b.w < (w ? 130 : 230);
  const vars = `--c:${OPEN}`;
  const cls = `${rows.length > 0 ? "some" : "calm0"}${low ? " low" : ""}`;
  if (rows.length === 0) {
    const calm = calmWords(watched, t.option("calm") === "night", lost, w);
    return { cls, vars, body: html`<div class=${`big1${sm && !low ? " v" : ""}`}><div class="ck2" style=${low ? `width:${w ? 30 : 36}px;height:${w ? 30 : 36}px` : ""}>${t.symbol("checkmark", low ? (w ? 13 : 16) : w ? 17 : 24)}</div><div class="col"><div class="nm" style=${low || sm ? "" : `font-size:${w ? 13.5 : 20}px`}>${w && sm ? calm.short : calm.words}</div>${sm && (w || low) ? nothing : html`<div class="sub">${calm.sub}</div>`}</div></div>` };
  }
  if (sm) {
    return { cls, vars, body: low ? html`<div class="big1"><div class="num" style=${`font-size:${w ? 26 : 32}px`}>${rows.length}</div><div class="nm">${w ? "to check" : t.name}</div></div>`
      : html`<div class="big1 v"><div class="num">${rows.length}</div><div style="max-width:100%"><div class="nm">${t.name}</div>${w && b.h < 90 ? nothing : html`<div class="sub">${rows.map((r) => r.name).join(", ")}</div>`}</div></div>` };
  }
  const per = w ? 38 : 50;
  const fit = Math.max(1, Math.floor((b.h - 6) / per));
  const cut = rows.length > fit;
  const show = cut ? Math.max(1, Math.floor((b.h - 6 - (w ? 24 : 34)) / per)) : rows.length;
  return { cls, vars, body: html`<div class="ls">${rows.slice(0, show).map((r) => html`<div class="rw" style=${`--c:${r.color}`}><div class="lead2">${r.icon === undefined ? drawn(r.type, true, w ? 28 : 36) : html`<span class="wl">${t.symbol(r.icon, w ? 15 : 19)}</span>`}</div><div class="col sp"><div class="nm">${r.name}</div><div class="sub st">${r.words}</div></div>${r.button === "" ? nothing : html`<div class="btn">${w && r.many ? "Off" : r.button}</div>`}</div>`)}${cut && !low ? html`<div class="more">${rows.length - show} more${t.symbol("chevron.right", w ? 9 : 11)}</div>` : nothing}</div>` };
};

export { opening, still };

export const DOOR_STYLES = `
.k-opening.open:not(.o-motion){background:linear-gradient(155deg,color-mix(in srgb,var(--c) 40%,#ffffff0c),color-mix(in srgb,var(--c) 17%,#ffffff0a))}.wx .k-opening.open:not(.o-motion){background:linear-gradient(155deg,color-mix(in srgb,var(--c) 44%,#1c1c20),color-mix(in srgb,var(--c) 20%,#1c1c20))}
.k-opening.open.o-motion{background:color-mix(in srgb,var(--c) 14%,#ffffff12)}.wx .k-opening.open.o-motion{background:color-mix(in srgb,var(--c) 14%,#26262b)}
.k-opening .st{color:#ffffffa8;position:static;height:auto;font-weight:500}.k-opening.open .st{color:color-mix(in srgb,var(--c) 62%,#fff);font-weight:600}
.k-opening .pad.r{flex-direction:row;align-items:center;gap:12px;padding:0 14px 7px 11px}.wx .k-opening .pad.r{gap:9px;padding:0 10px 5px 8px}.k-opening .pad.t{align-items:center;padding:13px 6px 21px}.wx .k-opening .pad.t{padding:9px 6px 15px}.k-opening .pad.m{padding-bottom:21px}.wx .k-opening .pad.m{padding-bottom:14px}
.opart{flex:none;position:relative}.opart .in{position:absolute;left:0;top:0;width:100px;height:100px;transform:scale(var(--z));transform-origin:0 0}.opart .in *{position:absolute}.opart .in svg,.opart .in svg *{position:static}.opart svg{display:block;width:100px;height:100px}
.opdoor{left:21px;top:3px;width:60px;height:94px}.opdoor .frm{inset:0 0 2px;border:4px solid #b9bfc9;border-bottom:0;border-radius:3px 3px 0 0;box-shadow:inset 0 0 0 1px #0004,0 1px 0 #fff3}.opdoor .hole{inset:4px 4px 2px;overflow:hidden;background:linear-gradient(#0a1020,#1a2740 62%,#0d1118 63%,#161a20)}.opdoor .lt{inset:0;background:radial-gradient(90% 60% at 60% 78%,color-mix(in srgb,var(--c) 85%,#fff),color-mix(in srgb,var(--c) 45%,transparent) 55%,transparent);opacity:var(--o)}.opdoor .sill{left:-3px;right:-3px;bottom:0;height:3px;border-radius:1px;background:#8d939e}
.opdoor .leaf{left:4px;top:4px;width:52px;height:88px;transform-origin:0 50%;transform:perspective(210px) rotateY(calc(var(--o)*-58deg));background:linear-gradient(100deg,#e9ecf1,#c3c9d3);box-shadow:inset 0 0 0 1px #ffffff80}.opdoor .leaf .sd{inset:0;background:linear-gradient(90deg,#0006,#0001);opacity:var(--o)}
.opdoor .pn{left:8px;right:8px;border-radius:1.5px;background:linear-gradient(160deg,#aab1bd,#cfd4dc);box-shadow:inset 1px 1px 1.5px #0006,inset -1px -1px 0 #fff9}.opdoor .pn.a{top:9px;height:28px}.opdoor .pn.b{bottom:9px;height:31px}.opdoor .kb{right:4px;top:44px;width:5px;height:5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#6b727e);box-shadow:0 1px 1.5px #0008}
.opdoor .leaf.gl{background:linear-gradient(100deg,#e4e8ee,#c0c6d0)}.opdoor .gl .pn{background:linear-gradient(150deg,#6f90b8,#2b4060 45%,#1b2a42);left:6px;right:6px}.opdoor .gl .pn.a{top:6px;height:23px}.opdoor .gl .pn.b{top:32px;bottom:auto;height:23px}.opdoor .gl .pn.c{top:58px;height:24px}.opdoor .gl .kb{right:1px;top:42px;width:3px;height:9px;border-radius:2px}
.opwin{left:12px;top:9px;width:76px;height:82px}.opwin .frm{inset:0;border:4px solid #c3c8d1;border-radius:3px;box-shadow:inset 0 0 0 1px #0004,0 1px 0 #fff3}.opwin .frm:after{content:"";position:absolute;left:-9px;right:-9px;bottom:-9px;height:5px;border-radius:1.5px;background:linear-gradient(#e6e9ee,#a4abb7)}.opwin .out{inset:4px;overflow:hidden}.opwin .sky{inset:0;background:radial-gradient(circle at 72% 22%,#eaf1ff 0 3px,#9db8e455 4px,transparent 16px),linear-gradient(#1a2c4e,#30466d 70%,#1c2634 71%)}.opwin .gl1{left:-20%;top:-30%;width:26%;height:170%;transform:rotate(28deg);background:#ffffff12;box-shadow:16px 0 0 #ffffff0c}
.opwin .out:after{content:"";position:absolute;inset:0;background:radial-gradient(80% 80% at 50% 100%,color-mix(in srgb,var(--c) 90%,#fff),color-mix(in srgb,var(--c) 40%,transparent) 60%,transparent);opacity:calc(var(--o)*.92)}.opwin .gs{inset:4px;overflow:hidden}.opwin .top,.opwin .sash{background:linear-gradient(#dfe3e9,#b9bfc9)}.opwin .top{left:4px;right:4px;top:4px;height:38px}.opwin.sl .sash{left:4px;right:4px;top:38px;height:40px;transform:translateY(calc(var(--o)*-29px));box-shadow:0 1px 3px #0007}.opwin.sl .sash .sky{background:linear-gradient(#2b4066,#30466d 40%,#1c2634 42%)}.opwin .hd{left:50%;bottom:.8px;width:14px;margin-left:-7px;height:2.4px;border-radius:2px;background:#7b8390}
.opwin.tl .sash{left:4px;top:4px;right:4px;bottom:4px;transform-origin:50% 100%;transform:perspective(170px) rotateX(calc(var(--o)*-17deg));box-shadow:0 -1px 5px #0008}.opwin.tl .hd{left:1px;bottom:32px;width:2.4px;height:13px;margin:0}
.oprip circle{transform-origin:50% 50%}.oprip.go .q2{animation:oprip 2.4s ease-out infinite}@keyframes oprip{0%{transform:scale(.72);opacity:.55}100%{transform:scale(1);opacity:.1}}
.k-still .ls{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:5px 12px 5px 13px}.wx .k-still .ls{padding:3px 7px 3px 9px}.k-still .rw{flex:1 1 0;max-height:62px;min-height:0;display:flex;align-items:center;gap:12px;overflow:hidden}.wx .k-still .rw{gap:8px;max-height:48px}.k-still .rw+.rw{box-shadow:0 -1px 0 #ffffff17}
.k-still .lead2{width:38px;display:grid;place-items:center;flex:none}.wx .k-still .lead2{width:29px}.k-still .wl{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 24%,#ffffff08);color:color-mix(in srgb,var(--c) 80%,#fff)}.wx .k-still .wl{width:28px;height:28px}
.k-still .st{position:static;height:auto;font-weight:500;color:color-mix(in srgb,var(--c) 58%,#fff)}.k-still .btn{padding:0 16px;background:#ffffff26}.wx .k-still .btn{padding:0 12px;font-size:12.5px}
.k-still .big1{position:absolute;inset:0;display:flex;align-items:center;gap:15px;padding:0 18px}.k-still .ck2{width:54px;height:54px;border-radius:50%;flex:none;display:grid;place-items:center;color:#5fdd86;background:#30c55a26;box-shadow:inset 0 0 0 2px #30c55a}.wx .k-still .ck2{width:38px;height:38px}.k-still.low .ck2{width:36px;height:36px}.wx .k-still .big1{padding:0 10px;gap:7px}.k-still .big1.v{flex-direction:column;align-items:flex-start;justify-content:space-between;padding:14px}.wx .k-still .big1.v{padding:9px 10px}.k-still .num{font-size:44px;font-weight:600;letter-spacing:-.04em;line-height:1;color:#ffb340}.wx .k-still .num{font-size:33px}
.k-still .more{display:flex;align-items:center;justify-content:space-between;height:34px;font-size:13px;font-weight:600;color:#ffffffb0;padding:0 4px 0 1px;flex:none}.wx .k-still .more{height:24px;font-size:11.5px}
`;
