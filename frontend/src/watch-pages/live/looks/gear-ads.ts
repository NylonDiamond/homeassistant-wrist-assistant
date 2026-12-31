// The still of the ad blocker: its numbers. The app draws the same
// (`LiveAdBlock`).

import { html, nothing, type TemplateResult } from "lit";
import { firstFit, line } from "../fit.js";
import { type LiveBox, type LiveDraw, type LivePlain, type LiveStill, artId, called, count, f, goneCls, heard, isGone, isLow, isTiny, lg, numberOf, scene, grown } from "./gear-kit.js";

export interface Ads {
  st: "on" | "off" | "none";
  /** Percent of all that was asked. */
  share: number | undefined;
  blocked: number | undefined;
  asked: number | undefined;
  /** The count is of today: only a sensor with the word in its name says so. */
  today: boolean;
}

/** A pause is a timer of the integration, which a still does not read: it is
 * drawn as off. */
export function adsOf(t: LiveDraw): Ads {
  if (t.sample) return { st: "on", share: 18.4, blocked: 4212, asked: 22914, today: true };
  const number = (role: string) => { const n = numberOf(heard(t, role)); return n === undefined || n < 0 ? undefined : n; };
  const counter = t.role("blocked")[0], blocked = number("blocked"), asked = number("asked");
  const share = number("share") ?? (blocked !== undefined && asked !== undefined && asked > 0 ? Math.min(100, (blocked / asked) * 100) : undefined);
  const today = counter !== undefined && `${counter.entity_id} ${String(counter.attributes?.friendly_name ?? "")}`.toLowerCase().split(/[^a-z]+/).includes("today");
  return { st: isGone(t.entity) ? "none" : t.entity!.state === "on" ? "on" : "off", share, blocked, asked, today };
}
/** "18%", and "6.2%" where a whole number says too little. */
export const adsPercent = (share: number): string => { const one = Math.round(share * 10) / 10; return `${share >= 9.95 || Number.isInteger(one) ? Math.round(share) : one}%`; };
const minutesOf = (t: LiveDraw): string => String(t.option("pause") ?? "5");
const nameOf = (t: LiveDraw, sample: string): string => { const name = called(t, sample, ["protection", "switch"]); return /^(protection|switch|)$/i.test(name) ? "Ad blocker" : name; };
const two = (b: LiveBox, name: string, sub: string, px: number, ink = true): TemplateResult =>
  html`${name === "" ? nothing : line(ink ? "nm ink" : "nm", name, px, b.watch ? 13 : 14.5)}${sub === "" ? nothing : line(ink ? "sub ink" : "sub", sub, px, b.watch ? 11.5 : 12.5, ink ? "color:#ffffffc4" : "")}`;

export const adsPlain = (t: LiveDraw): LivePlain => {
  const s = adsOf(t);
  return {
    kind: { is: "button" }, icon: t.icon, name: nameOf(t, "Ad blocker"), value: s.st === "none" ? "?" : s.st === "off" ? "Off" : s.share === undefined ? "On" : adsPercent(s.share), unit: "",
    line: s.st === "none" ? "Not answering" : s.st === "off" ? "Off, ads get in" : s.blocked === undefined ? "Stopping ads" : `${count(s.blocked)} ads stopped${s.today ? " today" : ""}`, tone: s.st === "on" ? "good" : "rest",
    buttons: s.st === "none" ? [] : [s.st === "on" ? { id: "go", icon: "pause.fill", word: `${minutesOf(t)} min` } : { id: "go", icon: "play.fill", word: "Turn on", isMain: true }], isGone: s.st === "none",
  };
};

const SIGN = { play: '<path d="M-3.200 -5q0 -1 .9 -.6l7.500 4.800q.9 .8 0 1.600l-7.500 4.800q-.9 .4 -.9 -.6z"/>', pause: '<rect x="-4.200" y="-5" width="3" height="10" rx="1"/><rect x="1.200" y="-5" width="3" height="10" rx="1"/>' };
/** A ring with its sign, and a word or none. */
function pill(s: Ads, b: LiveBox, word: string): TemplateResult | typeof nothing {
  if (s.st === "none") return nothing;
  const z = word !== "" ? (b.watch ? 20 : 24) : b.watch ? 34 : 40, wide = word !== "" ? 2.5 : 3;
  return html`<div class=${`btn ge4p ${word === "" ? "rd" : ""}`}>${scene({ w: z, h: z }, `<circle cx="${z / 2}" cy="${z / 2}" r="${(z - wide) / 2}" fill="none" stroke="#ffffff26" stroke-width="${wide}"/><g transform="translate(${z / 2} ${z / 2}) scale(${f(z / 30)})" fill="#fff">${SIGN[s.st === "on" ? "pause" : "play"]}</g>`)}${word === "" ? nothing : html`<span>${word}</span>`}</div>`;
}

// ── the numbers ──────────────────────────────────────────────────────────

/** The mock's day. What was stopped in each hour is in the history, which a
 * still does not read. */
const DAY = [0.2, 0.12, 0.08, 0.06, 0.06, 0.1, 0.3, 0.62, 0.7, 0.48, 0.44, 0.52, 0.66, 0.5, 0.42, 0.46, 0.6, 0.78, 0.84, 0.92, 1, 0.86];
const curve = (P: readonly (readonly [number, number])[]): string => {let d=`M${f(P[0]![0])} ${f(P[0]![1])}`;for(let i=1;i<P.length;i++){const[a,y]=P[i-1]!,[c,z]=P[i]!,m=(a+c)/2;d+=`C${f(m)} ${f(y)} ${f(m)} ${f(z)} ${f(c)} ${f(z)}`}return d};
function day(id: string, y: number, w: number, h: number, s: Ads, known: boolean): string {
  const base = y + h, ground = (x: number) => `<path d="M${f(x)} ${f(base)}H${f(w)}" stroke="#fff" stroke-opacity=".22" stroke-width="1.500" stroke-dasharray="1 5" stroke-linecap="round"/>`;
  if (!known) return ground(0);
  const points = DAY.map((v, i): readonly [number, number] => [(w * i) / 23.3, base - 3 - v * (h - 5)]), last = points.at(-1)!, d = curve(points), on = s.st === "on";
  return `<defs>${lg(`${id}a`, [0, "#3ecf94", 0.5], [1, "#3ecf94", 0])}</defs>${ground(last[0])}${on ? `<path d="${d}V${f(base)}H0z" fill="url(#${id}a)"/>` : ""}<path d="${d}" fill="none" stroke="${on ? "#3ecf94" : "#ffffff30"}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>${on ? `<circle cx="${f(last[0])}" cy="${f(last[1])}" r="7" fill="#3ecf94" opacity=".25"/><circle cx="${f(last[0])}" cy="${f(last[1])}" r="3.600" fill="#fff"/>` : ""}`;
}

const adblockIn: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = adsOf(t), on = s.st === "on", known = t.sample || t.card === true, id = artId("ad"), name = nameOf(t, "Ad blocker"), small = b.w < (w ? 150 : 230), side = w ? 10 : 14;
  const big = on ? (s.share === undefined ? "On" : adsPercent(s.share)) : s.st === "off" ? "Off" : "?";
  const blocked = s.blocked === undefined ? undefined : count(s.blocked), of = blocked === undefined || s.asked === undefined ? undefined : `${blocked} of ${count(s.asked)}`, today = s.today ? " today" : "";
  const calm = s.st === "off" ? "Ads get in" : on ? "Stopping ads" : small && (w || b.w < 140) ? "No answer" : "Not answering";
  const cls = goneCls(s.st === "none", `s-${s.st}`), vars = `--c:${on ? "#3ecf94" : "#8b9099"}`;
  if (isTiny(b)) return { cls, vars, body: html`<div class="pad r"><div class="col sp"><div class="nm">${big}</div><div class="sub">${on ? (blocked === undefined ? "Stops ads" : "stopped") : s.st === "off" ? "Ads get in" : "No answer"}</div></div></div>` };
  if (isLow(b)) {
    const narrow = b.w < (w ? 150 : 240), room = b.w - side * 2 - (narrow ? 50 : w ? 92 : 116);
    const said = on ? (blocked === undefined ? "Stopping ads" : narrow || w ? `${blocked}${s.today ? " today" : " ads"}` : `${blocked} stopped${today}`) : s.st === "off" ? (narrow ? "Off" : "Off, ads get in") : narrow ? "No answer" : "Not answering";
    return { cls, vars, body: html`<div class="pad r"><div class="col sp">${two(b, narrow && on && s.share !== undefined ? `${big} stopped` : name || "Ad blocker", said, room, false)}</div>${narrow || !on ? nothing : html`<div class="val">${big}</div>`}${pill(s, b, "")}</div>` };
  }
  if (small) {
    const tight = b.w < (w ? 90 : 140), plain = tight || w, high = w ? (b.h > 90 ? 26 : 0) : b.h - 100, room = b.w - side * 2;
    const first = on && blocked !== undefined ? (plain ? "Stopped" : firstFit(room, 14.5, `Ads stopped${today}`, "Ads stopped")) : name;
    const second = !on || blocked === undefined ? calm : firstFit(room, w ? 11.5 : 12.5, ...(of !== undefined && !plain ? [of] : []), `${blocked}${today}`, blocked);
    return { cls, vars, body: html`${high > 12 ? scene(b, day(id, w ? 34 : 50, b.w, high, s, known)) : nothing}<div class="pad" style=${w ? "padding:8px 10px" : "padding:13px 14px 12px"}><div class="row" style="align-items:flex-start"><div class=${`${plain ? "val" : "big"} sp`}>${big}</div>${plain ? nothing : pill(s, b, "")}</div><div class="end">${two(b, first, second, room)}</div></div>` };
  }
  const y = w ? 42 : 62, right = on && blocked !== undefined ? (w ? blocked : of ?? `${blocked}${today}`) : calm;
  return {
    cls, vars,
    body: html`${scene(b, day(id, y, b.w, b.h - y - (w ? 30 : 38), s, known))}<div class="pad"><div class="row" style="align-items:flex-start"><div class="big sp">${big}</div>${pill(s, b, w ? (on ? `${minutesOf(t)} min` : "Turn on") : on ? `Pause ${minutesOf(t)} min` : "Turn on")}</div><div class="end row"><div class="nm sp ink">${on && blocked !== undefined ? (w ? "Ads stopped" : `Ads stopped${today}`) : name}</div><div class="sub ink" style="color:#ffffffc4">${right}</div></div></div>`,
  };
};

/** On an iPad it is the tile the mock drew, larger. */
const adblock: LiveStill = grown(361, 153, adblockIn);

export const adsStills = { adblock };
export const ADS_STYLES = `
.k-adblock.s-on{background-image:linear-gradient(155deg,#2a5a4adb,#17261fdb)}.k-adblock.gone .big,.k-adblock.gone .val,.k-adblock.s-off .big,.k-adblock.s-off .val{color:#ffffff8c}
.k-adblock .ge4p{display:flex;align-items:center;justify-content:center;gap:8px;padding:0 15px 0 8px;white-space:nowrap}.wx .k-adblock .ge4p{padding:0 11px 0 7px;gap:6px}.k-adblock .ge4p.rd{padding:0}
.k-adblock .ge4p .art{position:static;flex:none}.k-adblock .ge4p .art{width:40px;height:40px}.wx .k-adblock .ge4p .art{width:34px;height:34px}.k-adblock .ge4p:not(.rd) .art{width:24px;height:24px}.wx .k-adblock .ge4p:not(.rd) .art{width:20px;height:20px}`;
