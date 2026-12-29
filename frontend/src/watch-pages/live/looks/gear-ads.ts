// The stills of the ad blocker: its numbers, and a lantern in a net with the ads
// as moths. The app draws the same (`LiveAdBlock`, `LiveMothLamp`).

import { html, nothing, type TemplateResult } from "lit";
import { firstFit, line } from "../fit.js";
import { type LiveBox, type LiveDraw, type LivePlain, type LiveStill, artId, called, clamp, count, f, goneCls, heard, isGone, isLow, isTiny, lg, lh, numberOf, rg, rnd, scene, growth, grown } from "./gear-kit.js";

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
  if (t.sample) return t.face.id === "mothlamp" ? { st: "on", share: 31, blocked: 7140, asked: 23030, today: true } : { st: "on", share: 18.4, blocked: 4212, asked: 22914, today: true };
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

// ── the moth lamp ────────────────────────────────────────────────────────

const wing = (id: string): string => `<path d="M.4 .8C4.500 1.200 9 3.600 8.600 6.800C8 9.600 3 8.600 .4 5.200z" fill="url(#${id}v)"/><path d="M.4 -3.400C3.600 -5.600 9.500 -3.800 13 1.200C14.200 3 13 4.500 10.800 4.300C7 3.900 3 3.300 .4 2.400z" fill="url(#${id}u)"/><path d="M5.200 -3.500Q6.800 -.4 5.200 3.200M9 -1.600Q9.800 1 8.600 3.900" fill="none" stroke="#6b4a2a" stroke-opacity=".4" stroke-width=".9" stroke-linecap="round"/><path d="M1 -3.700C4 -5.300 9.300 -3.500 12.700 .9" fill="none" stroke="#fff7e2" stroke-opacity=".75" stroke-width=".7" stroke-linecap="round"/>`;
const moth = (id: string, z: number, r = 0): string => {const st="transform:scaleX(.72)";return `<g transform="rotate(${r}) scale(${z})"><g class="ge4w" style="${st}">${wing(id)}</g><g transform="scale(-1 1)"><g class="ge4w" style="${st}">${wing(id)}</g></g><path d="M-.6 -4.400Q-2.400 -5.600 -3.400 -8M.6 -4.400Q2.400 -5.600 3.400 -8" fill="none" stroke="#f0dcb4" stroke-width=".8" stroke-linecap="round"/><path d="M-1.500 -1Q-1.700 6.500 0 7.600Q1.700 6.500 1.500 -1z" fill="#a98458"/><ellipse cy="-2" rx="2.300" ry="2.900" fill="#f3e2bf"/><circle cy="-4.600" r="1.300" fill="#c9a877"/></g>`};
const lampArt = (id: string, on: boolean): string => `<path d="M0 -200V-37" stroke="#1a1512" stroke-width="2.400"/><path d="M-.6 -200V-37" stroke="#c98d4d" stroke-opacity=".5" stroke-width=".7"/><circle cy="-38" r="3.300" fill="none" stroke="#3b2b1e" stroke-width="2"/><path d="M-5 -35H5L8 -30Q17 -28 20 -21H-20Q-17 -28 -8 -30z" fill="url(#${id}c)"/><path d="M-20 -21H20" stroke="#ffcf87" stroke-opacity="${on?.9:.2}" stroke-width="1.200"/><path d="M-15 -20H15L12.500 20H-12.500z" fill="url(#${id}g)"/>${on?`<path d="M-3 -20v7M3 -20v7" stroke="#7a5328" stroke-width="1"/><path d="M-4 -13H4V-9H-4z" fill="#8b6434"/><path d="M-4 -9C-5 -5 -9 -3 -9 4A9 9 0 0 0 9 4C9 -3 5 -5 4 -9z" fill="url(#${id}b)"/><path d="M-3.500 6L-2.500 -3L0 4L2.500 -3L3.500 6" fill="none" stroke="#fff" stroke-width="1.300" stroke-linejoin="round" stroke-linecap="round"/>`:`<path d="M-4 -20H4V-9H-4z" fill="#3a3026"/><path d="M-4 -9C-5 -5 -9 -3 -9 4A9 9 0 0 0 9 4C9 -3 5 -5 4 -9z" fill="#ffffff14" stroke="#ffffff30" stroke-width=".7"/>`}<path d="M-15 -20L-12.500 20M15 -20L12.500 20M-5.500 -20L-4.600 20M5.500 -20L4.600 20" stroke="#2a1d13" stroke-width="1.500"/><path d="M-11.800 -17L-10.500 14" stroke="#fff" stroke-opacity=".5" stroke-width="1.200" stroke-linecap="round"/><path d="M-15 20H15L12 25.500H-12z" fill="url(#${id}c)"/><path d="M-3 25.500H3L0 31z" fill="#2c2018"/>`;
/** A bell round the lamp in two halves; `o` is how far it is open. */
const net = (id: string, k: number, T: number, B: number, W: number, o: number): string => {type P = [number, number];const h=B-T,g=(y: number): number=>W*Math.sqrt(Math.max(0,1-Math.pow(1-(y-T)/h,2.300)))*.98+2;let s='';
 for(const m of[-1,1]){const out: P[]=[],inn: P[]=[];for(let i=0;i<=22;i++){const t=(i/22)**1.6,y=T+h*t,q=g(y),tie=1-o*.34*Math.exp(-Math.pow((t-.62)/.17,2));out.push([m*q*(1+o*.1),y]);inn.push([m*q*(o*.8*(.55+.45*Math.min(1,t*1.900)))*(o?1/tie*.98:1),y])}
  const p=(a: P[]): string=>a.map(([x,y])=>`${f(x)} ${f(y)}`).join('L'),d=`M${p(out)}Q${f(m*g(B)*.5+m*o*W*.45)} ${f(B+(1-o)*7*k)} ${f(inn[22]![0])} ${f(B+(1-o)*6*k)}L${p([...inn].reverse())}z`;
  s+=`<path d="${d}" fill="url(#${id}n)"/><path d="${d}" fill="url(#${id}m)" opacity="${f(.75+o*.25)}"/><path d="M${p(out)}" fill="none" stroke="#fff1d6" stroke-opacity=".6" stroke-width="1"/>`;
  const F=o?3:4;for(let j=1;j<=F;j++){const u=j/(F+1);let l='';out.forEach(([x,y],i)=>{const xi=inn[i]![0];l+=(i?'L':'M')+f(x+(xi-x)*u)+' '+f(y)});s+=`<path d="${l}" fill="none" stroke="#ffe9c4" stroke-opacity="${f(.09+o*.16)}" stroke-width="${1+o}"/>`}
  if(o>.05){s+=`<path d="M${p(inn)}" fill="none" stroke="#fff1d6" stroke-opacity="${f(.5*o)}" stroke-width="1"/>`;const yt=T+h*.62;s+=`<path d="M${f(m*g(yt)*1.120)} ${f(yt-1)}Q${f(m*g(yt)*.9)} ${f(yt+4*k)} ${f(m*g(yt)*.74)} ${f(yt)}" fill="none" stroke="#e2a55a" stroke-width="${f(2.600*k)}" stroke-linecap="round" opacity="${f(o)}"/>`}}
 if(o<.98)s+=`<path d="M${f(-g(B))} ${f(B)}Q0 ${f(B+13*k)} ${f(g(B))} ${f(B)}" fill="none" stroke="#fff1d6" stroke-opacity="${f(.75*(1-o))}" stroke-width="1.800"/>`;
 return s+`<ellipse cy="${f(T+1)}" rx="${f(7*k)}" ry="${f(2.400*k)}" fill="#e9c48d" opacity=".9"/>`};

/** Two of them, and one more for each 3%. */
export const mothsOf = (share: number, most: number): number => clamp(Math.round(2 + share * 0.36), share > 0 ? 3 : 0, most);

const mothlamp: LiveStill = (t) => {
  const b = t.box, w = b.watch, s = adsOf(t), id = artId("mo"), name = nameOf(t, "Moth lamp"), low = isLow(b), wide = b.w > (w ? 150 : 240), lit = s.st !== "none", on = s.st === "on", o = on ? 0 : 1, tight = b.w < (w ? 90 : 150);
  const k = low ? (w ? 0.42 : 0.52) : Math.min(w ? 0.88 : Math.max(1.45, Math.min(3.6, b.w / 170, b.w > 370 ? 3.6 : 1.45 + (b.h - 250) / 60)), (b.h - (w ? 0 : 20)) / 128, b.w / (w ? 146 : 150)) * (wide ? 1 : w ? 0.86 : 0.92);
  const cx = low ? (w ? 26 : 36) : wide ? b.w * (w ? 0.6 : 0.5) : b.w / 2, cy = low ? b.h / 2 + 2 : wide ? b.h * 0.47 : (b.h - (w ? 22 : 34)) * (w ? 0.43 : 0.48);
  // The number and the moths grow with the lamp.
  const g = low ? 1 : growth(b, 361, 185), wings = low || w ? 1 : clamp(Math.sqrt(k / 1.45), 1, 1.6);
  const W = 42 * k, T = cy - 55 * k, B = cy + 42 * k, R = Math.max(b.w * 0.62, b.h * 0.75), share = s.share ?? 0;
  const n = lit ? mothsOf(share, low ? 3 : w ? (wide ? 8 : 5) : tight ? 5 : wide ? 14 : 8) : 0;
  let moths = "", resting = "", left = 0, right = 0;
  for (let i = 0; i < n; i++) {
    const inn = o > 0.5, z = (low ? 0.42 : w ? 0.5 : 0.68) + rnd(i + 3) * (low ? 0.1 : w ? 0.22 : 0.42), zoom = z * wings, isLeft = wide && !low ? i % 3 === 1 : i % 2 === 1, j = isLeft ? left++ : right++, M = isLeft ? -1 : 1;
    const ax = low ? 2 : (w ? 3 : 6) + rnd(i + 9) * (w ? 3 : 7), u = (j * 0.618 + (isLeft ? 0.35 : 0.12)) % 1, v = (j * 0.755 + 0.2) % 1;
    const room = Math.max(2, (isLeft ? cx : low && wide ? cx + 30 : b.w - cx) - W - 2 * ax - (w ? 4 : 9));
    const y0 = wide && isLeft && !low ? -0.1 * b.h : -cy + (low ? 8 : w ? 12 : 20), y1 = low ? b.h - cy - 8 : wide ? (w ? 0.12 : 0.22) * b.h : b.h - (w ? 42 : 76) - cy;
    const x = inn ? (rnd(i + 5) - 0.5) * (M > 0 ? 44 : -44) * k : low && !isLeft ? b.w * (w ? (wide ? 0.74 + 0.03 * v : 0.93 + 0.03 * v) : wide ? 0.6 + 0.16 * v : 0.76 + 0.16 * v) - cx : M * (W + ax + (w ? 3 : 5) + v * room), y = inn ? (u - 0.55) * 58 * k : y0 + u * (y1 - y0);
    moths += `<g transform="translate(${f(x)} ${f(y)})" opacity="${f(inn ? 1 : 1 - 0.35 * v)}">${moth(id, f(zoom), f(rnd(i + 13) * 110 - 55))}</g>`;
  }
  if (on && !low && share > 5) for (const [x, y, r] of ([[-0.93, 0.2, 30], [0.88, -0.12, -24]] as const).slice(0, w ? 1 : 2)) resting += `<g transform="translate(${f(x * W)} ${f(y * 50 * k)}) rotate(${r})">${moth(id, w ? 0.55 : 0.85 * wings)}</g>`;
  let boards = "";
  const step = w ? 11 : 17;
  for (let y = step; y < b.h + step; y += step) boards += `<path d="M0 ${f(y)}H${f(b.w)}" stroke="#04070c" stroke-opacity=".55" stroke-width="1.600"/><path d="M0 ${f(y + 1.4)}H${f(b.w)}" stroke="#a7b9d8" stroke-opacity=".1" stroke-width="1"/>`;
  const mesh = w ? 3 : 3.6;
  const defs = `${lg(`${id}w`, [0, "#26334a"], [1, "#141b29"])}${rg(`${id}l`, f(cx), f(cy), f(R), [0, "#ffd588", 0.95], [0.13, "#f3a64a", 0.62], [0.34, "#a85f28", 0.34], [0.66, "#4c2f1f", 0.16], [1, "#1a1a22", 0])}${rg(`${id}h`, 0, 3, 30, [0, "#fff3cf", 1], [0.3, "#ffd27a", 0.75], [1, "#ffb648", 0])}${lg(`${id}c`, [0, "#6a4c33"], [0.5, "#39281b"], [1, "#1c130d"])}${rg(`${id}g`, 0, 3, 26, [0, lit ? "#fff0c0" : "#2b3140", lit ? 0.95 : 0.7], [0.6, lit ? "#ffc664" : "#1f2430", 0.7], [1, lit ? "#c97a2c" : "#171b24", 0.6])}${rg(`${id}b`, 0, 3, 13, [0, "#ffffff"], [0.5, "#fff0bd"], [1, "#ffcb66"])}${rg(`${id}n`, 0, 0, f(W * 1.3), [0, "#ffe7b8", 0.02], [0.6, "#ffe2b0", 0.07], [1, "#ffe9c6", 0.2])}${lh(`${id}u`, [0, "#fff4da"], [0.45, "#e6cda3"], [1, "#a98a63"])}${lh(`${id}v`, [0, "#e8cfa4"], [1, "#94744f"])}<pattern id="${id}m" width="${mesh}" height="${mesh}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H4M0 0V4" stroke="#fff3da" stroke-opacity=".42" stroke-width=".75"/></pattern>`;
  const picture = scene(b, `<defs>${defs}</defs><rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}w)"/>${boards}${lit ? `<rect width="${f(b.w)}" height="${f(b.h)}" fill="url(#${id}l)"/>` : ""}<g transform="translate(${f(cx)} ${f(cy)})"><g transform="scale(${Math.round(k * 100) / 100})">${lampArt(id, lit)}${lit ? `<circle cy="3" r="30" fill="url(#${id}h)"/>` : ""}</g>${o > 0.5 ? moths : ""}${net(id, k, T - cy, B - cy, W, o)}${resting}${o > 0.5 ? "" : moths}</g>`);
  const cls = goneCls(false, `s-${s.st}`), vars = `--c:${on ? "#3ecf94" : "#8b9099"}`, side = w ? 10 : 14;
  const big = on ? (s.share === undefined ? "On" : adsPercent(s.share)) : s.st === "off" ? "Off" : "?", blocked = s.blocked === undefined ? undefined : count(s.blocked);
  if (low) {
    const long = b.w > (w ? 150 : 240), room = b.w - (w ? 56 : 78) - (long ? (w ? 50 : 60) : 10);
    const said = on ? (blocked === undefined ? "Stopping ads" : long ? `${blocked} ads${s.today ? " today" : ""}` : blocked) : s.st === "off" ? (long ? "Off, ads get in" : "Ads get in") : "Not answering";
    return { cls, vars, body: html`${picture}<div class="pad r" style=${`padding-left:${isTiny(b) ? (w ? 56 : 70) : w ? 56 : 78}px${isTiny(b) ? ";padding-right:4px" : ""}`}><div class="col sp">${isTiny(b) ? html`<div class="nm ink">${big}</div>` : two(b, on && s.share !== undefined ? `${big}${long ? " kept out" : ""}` : name || "Ad blocker", said, room)}</div>${long ? pill(s, b, "") : nothing}</div>` };
  }
  const first = on && s.share === undefined ? "The net is shut" : on ? (tight || !wide ? "kept out" : "of ads kept out") : s.st === "none" ? name : tight || (w && !wide) ? "Net is open" : "The net is open";
  const second = on ? (blocked === undefined ? name : tight || w ? `${blocked}${s.today ? " today" : " ads"}` : `${blocked} ads${s.today ? " today" : ""}`) : s.st === "off" ? "Ads get in" : b.w < (w ? 110 : 150) ? "No answer" : "Not answering";
  if (wide) return { cls, vars, body: html`${picture}<div class="foot"></div><div class="pad"><div class="big ink" style=${g > 1 ? `font-size:${f(44 * g)}px;line-height:1` : ""}>${big}</div><div class="end row" style="align-items:flex-end"><div class="col sp">${two(b, first, second, b.w - side * 2 - (w ? 44 : 140))}</div>${pill(s, b, w ? "" : on ? `Pause ${minutesOf(t)} min` : "Turn on")}</div></div>` };
  return { cls, vars, body: html`${picture}<div class="foot up"></div><div class="pad"><div class="end row" style="align-items:flex-end;gap:6px"><div class="col sp"><div class="val ink" style="margin-bottom:2px">${big}</div>${two(b, first, second, b.w - side * 2 - (tight || w ? 0 : 46))}</div>${tight || w ? nothing : pill(s, b, "")}</div></div>` };
};

export const adsStills = { adblock, mothlamp };
export const ADS_STYLES = `
.k-adblock.s-on{background-image:linear-gradient(155deg,#2a5a4adb,#17261fdb)}.k-adblock.gone .big,.k-adblock.gone .val,.k-adblock.s-off .big,.k-adblock.s-off .val{color:#ffffff8c}
:is(.k-adblock,.k-mothlamp) .ge4p{display:flex;align-items:center;justify-content:center;gap:8px;padding:0 15px 0 8px;white-space:nowrap}.wx :is(.k-adblock,.k-mothlamp) .ge4p{padding:0 11px 0 7px;gap:6px}:is(.k-adblock,.k-mothlamp) .ge4p.rd{padding:0}
:is(.k-adblock,.k-mothlamp) .ge4p .art{position:static;flex:none}.k-adblock .ge4p .art,.k-mothlamp .ge4p .art{width:40px;height:40px}.wx :is(.k-adblock,.k-mothlamp) .ge4p .art{width:34px;height:34px}:is(.k-adblock,.k-mothlamp) .ge4p:not(.rd) .art{width:24px;height:24px}.wx :is(.k-adblock,.k-mothlamp) .ge4p:not(.rd) .art{width:20px;height:20px}
.root .k-mothlamp{background:#0d1420}.k-mothlamp:is(.s-off,.s-none)>.art{filter:saturate(.35) brightness(.82)}.k-mothlamp .ge4p{background:#15100bb8;box-shadow:inset 0 0 0 1px #ffdca035}
.k-mothlamp .foot{height:78px;background:linear-gradient(transparent,#070a10d9)}.wx .k-mothlamp .foot{height:52px}.k-mothlamp .foot.up{height:116px;background:linear-gradient(transparent,#070a108c 24%,#070a10d4 52%,#070a10f2)}.wx .k-mothlamp .foot.up{height:80px}`;
