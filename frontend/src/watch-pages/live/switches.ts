// The stills of switches, buttons, scripts and automations. The mock's drawings
// are in 2-switch-heat-lock.js.

import { type TemplateResult, html, nothing } from "lit";
import { type LiveDraw, type LiveFamily, type LiveStill, clamp } from "./kit.js";
import { isOffline, keyRow, keyStyles, lastRan, line, lines, marksOf, partName, runsNow, symbolOf, tileSymbol, toggleMark, toggleStyles, widthOf } from "./switch-parts.js";

const GREEN = "#34c465";
/** Whether it is on; the sample is. */
const isOn = (t: LiveDraw): boolean => t.sample || t.entity?.state === "on";
const gone = (t: LiveDraw): boolean => !t.sample && isOffline(t.entity);
const nameSize = (t: LiveDraw) => (t.box.watch ? 13 : 14.5);
const stateCls = (t: LiveDraw) => (gone(t) ? "gone" : isOn(t) ? "on" : "");
const OFFLINE = html`<div class="sub">Offline</div>`;

// ── a rocker ─────────────────────────────────────────────────────────────

const rocker: LiveStill = (t) => {
  const w = t.box.watch;
  const p = w ? 7 : 10;
  const px = t.box.w - 2 * p - 4;
  const name = !w && !gone(t) ? lines(t.name, px, { size: nameSize(t) }) : line(t.name, px, { size: nameSize(t) });
  // In a low rocker the two marks are smaller, so they stay apart.
  const high = t.box.h - 2 * p - (w ? 5 : 8) - 10 - nameSize(t) * 1.2 - (gone(t) ? 16 : 0);
  const marks = clamp(high / 62, 0.5, 1).toFixed(2);
  return { vars: `--c:${GREEN}`, cls: stateCls(t), body: html`<div class="pad" style=${`padding:${p}px;gap:${w ? 5 : 8}px`}><div class="pl"><div class="rk" style=${`--m:${marks}`}><i></i><u></u></div></div><div style="text-align:center">${name}${gone(t) ? OFFLINE : nothing}</div></div>` };
};

// ── a plain switch ───────────────────────────────────────────────────────

const toggle: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const on = isOn(t);
  const lost = gone(t);
  const drawn = { vars: `--c:${GREEN}`, cls: stateCls(t) };
  const icon = html`<div style=${`color:${on ? "var(--c)" : "#ffffff90"}`}>${t.symbol(tileSymbol(t, "powerplug.fill"), w ? 18 : 24)}</div>`;
  const size = nameSize(t);
  // A watch's half tile is too narrow for the three side by side.
  if (b.low && (!w || b.w > 130)) {
    const room = b.w - (w ? 18 + 40 + 8 : 24 + 52 + 11);
    const withIcon = room - (w ? 26 : 35);
    const small = widthOf(t.name, size) * 0.82 > withIcon && b.w < 200;
    return { ...drawn, body: html`<div class="pad r">${small ? nothing : icon}<div class="col sp">${line(t.name, small ? room : withIcon, { size })}${lost && b.h > 40 ? OFFLINE : nothing}</div>${toggleMark(on)}</div>` };
  }
  // Where the name has no room for a line over it, the switch gives it up.
  const under = lost && b.h > (w ? 70 : 95);
  return { ...drawn, body: html`<div class="pad"><div class="row" style="justify-content:space-between">${icon}${lost && !under ? OFFLINE : toggleMark(on)}</div><div class="end">${under ? OFFLINE : nothing}${line(t.name, b.w - (w ? 20 : 28), { size })}</div></div>` };
};

// ── a button to push ─────────────────────────────────────────────────────

/** What stands under a thing that runs. */
function ranWords(t: LiveDraw, sample: string, never = "Not run yet"): string {
  if (t.sample) return sample;
  return isOffline(t.entity) ? "Offline" : runsNow(t.entity) ? "Running" : lastRan(t.entity) ?? never;
}

const push: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const p = w ? 8 : 12;
  const d = Math.min(b.w - (w ? 24 : 28), b.h - (w ? 40 : 62));
  const go = !t.sample && runsNow(t.entity);
  const px = b.w - 2 * p;
  const name = b.h > 170 ? lines(t.name, px, { size: nameSize(t) }) : line(t.name, px, { size: nameSize(t) });
  return {
    vars: "--c:#ff6b57", cls: gone(t) ? "gone" : go ? "go" : "",
    body: html`<div class="pad" style=${`padding:${p}px`}><div class="bt0" style=${`width:${d.toFixed(1)}px;height:${d.toFixed(1)}px`}><b>${t.symbol(tileSymbol(t, "bell.fill"), Math.round(d * 0.3))}</b></div><div class="end" style="text-align:center">${name}${w ? nothing : line(ranWords(t, "2:14 PM"), px, { size: 12.5, cls: "sub" })}</div></div>`,
  };
};

// ── a slide that runs it ─────────────────────────────────────────────────

const sliderun: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const hint = "Slide to run";
  const room = b.w - b.h - 22;
  // The hint gives way to the name.
  const hinted = !w && !gone(t) && widthOf(t.name, 14.5) + widthOf(hint, 13) + 10 < room;
  const px = hinted ? room - widthOf(hint, 13) - 8 : room;
  return {
    vars: "--c:#4b8dff", cls: gone(t) ? "gone" : "",
    body: html`<div class="tx" style=${`left:${(b.h + 6).toFixed(1)}px`}><div class="col">${line(t.name, px, { size: nameSize(t) })}${line(ranWords(t, "Last week"), px, { size: w ? 11.5 : 12.5, cls: "sub" })}</div>${hinted ? html`<div class="hn">${hint}</div>` : nothing}</div><div class="kb" style="left:5px">${t.symbol(tileSymbol(t, "wifi"), w ? 17 : 21)}</div>`,
  };
};

// ── on for a while ───────────────────────────────────────────────────────

/** When it turns off is in Home Assistant's own timers, which the panel does
 * not read: only the sample says how long is left. */
const onfor: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const on = isOn(t);
  const lost = gone(t);
  const drawn = { vars: "--c:#ff7a3d", cls: stateCls(t) };
  const size = nameSize(t);
  const left = t.sample ? { min: 22, part: 72, of: 30 } : undefined;
  const state = lost ? "Offline" : !on ? "Off" : left === undefined ? "On" : `Off in ${left.min} min`;
  if (b.cols >= 12) {
    const px = b.w - (w ? 20 : 24);
    const small = b.h < 70;
    const keys = marksOf(t.option("times"), w ? 3 : 4).map((one) => ({ name: one.name, cls: left?.of === one.value ? "c" : "" }));
    const pad = w ? (small ? "5px 10px" : "8px 10px") : "12px";
    const room = px - (w ? 22 : 28) - widthOf(state, w ? 11.5 : 12.5) - (w ? 8 : 12);
    return { ...drawn, body: html`<div class="pad" style=${`padding:${pad}`}><div class="row"><div style=${`color:${on ? "var(--c)" : "#ffffff90"}`}>${t.symbol(tileSymbol(t, "heater.vertical.fill"), w ? 15 : 18)}</div>${line(t.name, room, { size, cls: "nm sp" })}<div class="sub" style="flex:none">${state}</div></div>${keyRow(keys, px, { gap: w ? 5 : 7, size: w ? 12 : 13, high: w ? (small ? 30 : 34) : 40 })}</div>` };
  }
  const p = w ? 8 : 13;
  const d = Math.min(b.w - p * 2, b.h - (w ? 36 : 52));
  const inside = d - (w ? 9 : 13);
  const said = left === undefined ? (lost ? "Offline" : on ? "On" : "Off") : String(left.min);
  const big = Math.min(w ? 18 : 25, (inside - 6) / (widthOf(said, 1) || 1));
  return { ...drawn, body: html`<div class="pad" style=${`padding:${p}px`}><div class="rg" style=${`width:${d.toFixed(1)}px;height:${d.toFixed(1)}px;--a:${on ? left?.part ?? 100 : 0}%`}><div style=${`width:${inside.toFixed(1)}px;height:${inside.toFixed(1)}px`}><div class="val" style=${`font-size:${big.toFixed(1)}px`}>${said}</div>${left === undefined ? nothing : html`<div class="sub" style="line-height:1.1">min</div>`}</div></div><div class="end">${line(t.name, b.w - 2 * p, { size, style: "text-align:center" })}</div></div>` };
};

// ── four buttons in one ──────────────────────────────────────────────────

interface Pad { name: string; icon: string; color: string; gone?: boolean }
const PAD_SAMPLE: readonly Pad[] = [
  { name: "Bright", icon: "sun.max.fill", color: "#ffc94d" }, { name: "Night", icon: "moon.fill", color: "#9db0ff" }, { name: "Movie", icon: "film.fill", color: "#c08bff" }, { name: "All off", icon: "power", color: "#ff7466" },
];
/** The mock's own colors, by the symbol, so two buttons side by side differ. */
const PAD_COLORS: Readonly<Record<string, string>> = {
  "sun.max.fill": "#ffc94d", "sunrise.fill": "#ffb066", "sunset.fill": "#ff9f3d", "moon.fill": "#9db0ff", "film.fill": "#c08bff", power: "#ff7466", "lightbulb.fill": "#ffc94d", "lamp.desk.fill": "#ffc94d",
  "fan.fill": "#5cc4e6", "drop.fill": "#5cb8ff", "sofa.fill": "#ffb27a", "fork.knife": "#ff9f6b", "party.popper.fill": "#ff8bd0", "heater.vertical.fill": "#ff8a5c", "cup.and.saucer.fill": "#d9a066",
};
/** What is only run has no state to show; the rest is dim while it is off. */
const HAS_STATE = /^(switch|input_boolean|light|fan|automation|media_player)\./;

function padsOf(t: LiveDraw): readonly Pad[] {
  if (t.sample) return PAD_SAMPLE;
  return t.role("keys").slice(0, 4).map((one) => {
    const icon = symbolOf(one);
    const lost = isOffline(one);
    const off = lost || (HAS_STATE.test(one.entity_id) && /^(off|idle|standby|paused|unknown)$/.test(one.state ?? ""));
    // A switch that is on is green: red is for what turns things off.
    const color = HAS_STATE.test(one.entity_id) && icon === "power" ? GREEN : PAD_COLORS[icon] ?? "#9db0ff";
    return { name: partName(t, one), icon, color: off ? "#ffffff90" : color, gone: lost };
  });
}

const fourkeys: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const pads = padsOf(t);
  if (pads.length === 0) return { cls: "gone", body: html`<div class="pad"><div class="end">${line(t.name, b.w - 28, { size: nameSize(t) })}<div class="sub">No buttons yet</div></div></div>` };
  const wide = (last: boolean) => (last && pads.length % 2 === 1 ? b.w : b.w / 2) - (w ? 8 : 12);
  const px = wide(false);
  const size = w ? 11.5 : 12.5;
  // Two lines of words in a low cell leave less for the symbol.
  const tight = pads.length > 2 && b.h < (w ? 110 : 130) && pads.some((one) => /\s/.test(one.name) && widthOf(one.name, size * 0.92) > px);
  const cell = (one: Pad, last: boolean): TemplateResult => html`<div class=${one.gone ? "out" : ""} style=${last && pads.length % 2 === 1 ? "grid-column:1/-1" : ""}><span style=${`color:${one.color}`}>${t.symbol(one.icon, w ? (tight ? 15 : 17) : tight ? 20 : 25)}</span>${lines(one.name, wide(last), { size, cls: "sub", style: "color:#fff;font-weight:600" })}</div>`;
  return { body: html`<div class="gd">${pads.map((one, i) => cell(one, i === pads.length - 1))}</div>` };
};

// ── an automation ────────────────────────────────────────────────────────

const automation: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const on = isOn(t);
  const lost = gone(t);
  const ran = t.sample ? "4:38 PM" : lastRan(t.entity);
  const said = lost ? "Offline" : !t.sample && runsNow(t.entity) ? "Running now" : !on ? "Paused" : ran === undefined ? "Not run yet" : `Ran ${ran.replace(/^L/, "l")}`;
  const px = clamp(b.w - (w ? 18 + 18 + 40 + 16 : 24 + 25 + 40 + 52 + 33), 20, 999);
  return {
    vars: "--c:#ff9f3d", cls: stateCls(t),
    body: html`<div class="pad r"><div style=${`color:${on ? "var(--c)" : "#ffffff80"}`}>${t.symbol(tileSymbol(t, "sunset.fill"), w ? 18 : 25)}</div><div class="col sp">${line(t.name, px, { size: nameSize(t) })}${line(said, px, { size: w ? 11.5 : 12.5, cls: "sub" })}</div>${w ? nothing : html`<div class="btn">${t.symbol("play.fill", 16)}</div>`}${toggleMark(on)}</div>`,
  };
};

export const switchesFamily: LiveFamily = {
  stills: { rocker, toggle, push, onfor, fourkeys, sliderun, automation },
  styles: `
.k-rocker .pl{flex:1;min-height:0;border-radius:16px;background:#0f1013;padding:5px;box-shadow:inset 0 2px 6px #000a}
.k-rocker .rk{height:100%;border-radius:12px;position:relative;background:linear-gradient(#5c5f68,#41444c 48%,#2b2d33 52%,#1c1d22);box-shadow:inset 0 1.5px 0 #ffffff55}.k-rocker.on .rk{background:linear-gradient(#1f2126,#2d2f36 48%,#44474f 52%,#5f626b);box-shadow:inset 0 -1.5px 0 #ffffff55}
.k-rocker .rk i{position:absolute;left:50%;top:16%;width:4px;height:calc(17px*var(--m));margin-left:-2px;border-radius:2px;background:#ffffff38}.k-rocker.on .rk i{background:var(--c);box-shadow:0 0 10px var(--c)}.k-rocker .rk u{position:absolute;left:50%;bottom:15%;width:calc(13px*var(--m));height:calc(13px*var(--m));margin-left:calc(-6.5px*var(--m));border-radius:50%;box-shadow:inset 0 0 0 calc(2.5px*var(--m)) #ffffff48}
.k-push .bt0{position:relative;flex:none;margin:0 auto;border-radius:50%;display:grid;place-items:center;background:#ffffff14}.k-push .bt0:before{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 3px #ffffff1f}
.k-push .bt0 b{width:76%;height:76%;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 22%,color-mix(in srgb,var(--c) 72%,#fff),var(--c) 58%,color-mix(in srgb,var(--c) 68%,#000));box-shadow:0 6px 14px #0008,inset 0 1.5px 0 #ffffff70}
.k-push.go .bt0:after{content:"";position:absolute;inset:0;border-radius:50%;border:3px solid transparent;border-top-color:#fff}
.k-sliderun .kb{position:absolute;top:5px;bottom:5px;aspect-ratio:1;border-radius:50%;background:#fff;color:color-mix(in srgb,var(--c) 85%,#000);display:grid;place-items:center;box-shadow:0 2px 8px #0006}.k-sliderun .tx{position:absolute;top:0;bottom:0;right:16px;display:flex;align-items:center;gap:8px}.k-sliderun .hn{margin-left:auto;font-size:13px;font-weight:600;color:#ffffffb0;white-space:nowrap}
.k-onfor .rg{flex:none;border-radius:50%;display:grid;place-items:center;margin:0 auto;background:conic-gradient(var(--c) var(--a),#ffffff20 0)}.k-onfor .rg>div{border-radius:50%;background:#26282e;display:grid;place-items:center;align-content:center}
.k-fourkeys .gd{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:1.5px;background:#0009}.k-fourkeys .gd>div{min-width:0;background:#34363d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px}.wx .k-fourkeys .gd>div{gap:2px;background:#2b2c31}.k-fourkeys .gd .sub{text-align:center}.k-fourkeys .out .sub{opacity:.6}
${keyStyles("onfor")}${toggleStyles("toggle", "automation")}`,
};
