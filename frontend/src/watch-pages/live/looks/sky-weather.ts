// The weather in one sentence, an umbrella, a weather house, a snow globe and a
// board of small lamps. Boards 17A, 17B, 17E, 17K and 17M of the mock.

import { html, nothing } from "lit";
import { sizeFor, wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, rail } from "../kit.js";
import type { LivePlain } from "../dress/plain.js";
import { type Air, type Kind, N, type Spell, aheadOf, airOf, behind, count, dark, dayAir, dayTime, down, foot, hourAt, kindOf, lerp, isTold, lin, mix, picture, rad, random, spellOf, starry, tile, todayWord, toldAir } from "./sky-kit.js";

// ── words only ───────────────────────────────────────────────────────────

/** A piece of the first sentence, one of them in color. */
export interface Piece { text: string; tone?: "wet" | "sun" }
export interface Sentence { first: readonly Piece[]; second: string; parts: readonly string[]; picked: number }

const SAMPLE_SENTENCE: Sentence = { first: [{ text: "Dry until six, then " }, { text: "snow.", tone: "wet" }], second: "Take the warm coat.", parts: ["Tonight", "Tomorrow", "Weekend"], picked: 1 };

/** What is known of today, or of tonight from five on, and what to do about it. */
export function sentenceOf(a: Air, now = new Date(), spell?: Spell | null, told = false): Sentence {
  const today = todayWord(a.hour);
  const night = today === "tonight";
  const icy = a.warm !== undefined && Math.round(a.warm) <= 32;
  const warm = a.warm ?? 50;
  const second = a.kind.snowy || (icy && !night) ? "Take the warm coat." : a.kind.wet ? "Take the umbrella." : icy ? "The car may be icy." : a.wind >= 25 ? "Hold on to your hat."
    : night ? "" : warm >= 86 ? "Drink enough water." : a.kind.clear && warm >= 55 ? "A good day for a walk." : "";
  const word = a.kind.clear ? (night ? "Clear" : "Sunny") : a.kind.word;
  // A word nobody knows is not a dry one: only the hours may say so.
  const start: Piece = a.kind.wet ? { text: a.kind.falls, tone: "wet" } : icy && night ? { text: "Below freezing", tone: "wet" } : a.kind.clear && !night ? { text: word, tone: "sun" } : { text: word !== "" ? word : spell === null && told ? "Dry" : "No forecast" };
  // When it changes says more than how it is.
  const change: Piece[] | undefined = !spell ? undefined
    : spell.from > 0 ? [{ text: `Dry until ${hourAt(spell.start)}, then ` }, { text: `${spell.kind.falls.toLowerCase()}.`, tone: "wet" }]
      : spell.until === undefined ? undefined : [{ text: spell.kind.falls, tone: "wet" }, { text: ` until ${hourAt(spell.until)}.` }];
  const take = spell ? (spell.kind.snowy ? "Take the warm coat." : "Take the umbrella.") : second;
  // From Friday on the third part is the day after tomorrow.
  const weekend = now.getDay() >= 1 && now.getDay() <= 4;
  const third = weekend ? "Weekend" : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 12).toLocaleDateString(undefined, { weekday: "long" });
  return { first: change ?? [start, { text: ` ${today}.` }], second: take, parts: [night ? "Tonight" : "Today", "Tomorrow", third], picked: 0 };
}

/** How many lines these words need. */
function linesOf(words: string, px: number, size: number): number {
  let [lines, at] = [1, 0];
  for (const word of words.trim().split(/\s+/)) {
    const wide = wordsWidth(word, size);
    if (at > 0 && at + size * 0.3 + wide > px) [lines, at] = [lines + 1, wide];
    else at += (at > 0 ? size * 0.3 : 0) + wide;
  }
  return lines;
}

export const skysentence: LiveStill = (t) => {
  const a = dayAir(t);
  const s = t.sample || a.gone ? SAMPLE_SENTENCE : sentenceOf(a, new Date(), spellOf(t), isTold(t, a));
  const { watch: w, w: W, h: H } = t.box;
  const [side, top, most, high] = w ? [10, 9, 18.5, 1.16] : [18, 15, 27, 1.2];
  const px = W - 2 * side;
  const left = H - 2 * top - (w ? 15 : 17);
  const first = s.first.map((one) => one.text).join("");
  // Smaller down to 80%, then without what to do about it.
  let [size, second] = [most, s.second];
  const fits = () => linesOf(`${first} ${second}`, px, size) * size * high <= left + 3;
  while (!fits() && size > most * 0.8) size -= 0.5;
  if (!fits()) [size, second] = [most, ""];
  const row = sizeFor(s.parts.join("  "), px - (w ? 14 : 28), w ? 12 : 13);
  return tile(t, !t.sample && a.gone, nothing, html`<div class="pad" style=${w ? "" : `padding:15px ${side}px 14px`}><p style=${size < most ? `font-size:${N(size)}px` : ""}>${s.first.map((one) => (one.tone === undefined ? one.text : html`<b class=${one.tone}>${one.text}</b>`))}${second === "" ? nothing : ` ${second}`}</p>
    <div class="dy end" style=${`font-size:${row}px`}>${s.parts.map((one, i) => html`<span class=${i === s.picked ? "o" : ""}>${one}</span>`)}</div></div>`);
};

export const sentencePlain = (t: LiveDraw): LivePlain => {
  const a = dayAir(t);
  const about = { icon: t.icon, unit: "", kind: { is: "words" }, buttons: [] } as const;
  if (!t.sample && a.gone) return { ...about, name: t.name, value: "?", line: "No data", tone: "rest", isGone: true };
  const s = t.sample ? SAMPLE_SENTENCE : sentenceOf(a, new Date(), spellOf(t), isTold(t, a));
  return { ...about, name: s.parts[s.picked]!, value: s.first.map((one) => one.text).join("").replace(/\.$/, "").replace(/(\d) ([AP]M)/g, t.box.watch ? "$1" : "$1\u00a0$2"), line: s.second, tone: s.first.some((one) => one.tone === "wet") ? "cool" : "rest", isGone: false };
};

// ── an umbrella ──────────────────────────────────────────────────────────

/** The words of the app (LiveUmbrella.swift). */
function umbrellaWords(spell: Spell | null, short: boolean): string {
  if (spell === null) return "Dry all day";
  if (spell.from > 3) return `Dry until ${hourAt(spell.start)}`;
  if (spell.from > 0) return `${spell.kind.falls} at ${hourAt(spell.start)}`;
  return spell.until === undefined ? `${spell.kind.falls} all day` : `${short ? "Until" : `${spell.kind.falls} until`} ${hourAt(spell.until)}`;
}

export const umbrella: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const a = dayAir(t);
  const gone = !t.sample && (a.gone || !isTold(t, a));
  const spell = spellOf(t);
  // It opens when rain is near, two hours before it.
  const wet = t.sample || gone || a.kind.wet || (spell !== undefined && spell !== null && spell.from < 2);
  const falls = spell?.kind ?? a.kind;
  const [snow, night] = [!t.sample && falls.snowy, t.sample || !a.up];
  /** How far it is open. */
  const o = wet ? 1 : 0;
  const id = artId("umb");
  const cx = W / 2;
  const R0 = Math.min(W * 0.43, w ? (H - 34) * 0.55 : (H - 62) * 0.61);
  const y0 = H * (w ? 0.1 : 0.085);
  const hw = lerp(6.5, R0, o);
  const dr = lerp(R0 * 1.12, R0 * 0.6, o);
  const K = 8;
  type P = readonly [number, number];
  const tip = (i: number): P => {
    const at = -Math.PI / 2 + (i * Math.PI) / K;
    return [cx + hw * Math.sin(at), y0 + dr + Math.cos(at) * R0 * 0.13 * o];
  };
  const bend = (i: number): P => [cx + (tip(i)[0] - cx) * lerp(1.15, 0.86, o), y0 + dr * lerp(0.4, 0.02, o)];
  const at = (p: P) => p.map(N).join(" ");
  const cloth = count(K, (i) => {
    const [p, q] = [tip(i), tip(i + 1)];
    const light = [0.05, 0.34, 0.2, 0.02, -0.1, -0.2, -0.32, -0.44][i]!;
    const color = light > 0 ? mix("#f3b32b", "#fff0b8", light) : mix("#f3b32b", "#7a3d05", -light);
    return `<path d="M${cx} ${N(y0)}Q${at(bend(i))} ${at(p)}Q${N((p[0] + q[0]) / 2)} ${N((p[1] + q[1]) / 2 - R0 * 0.13 * o - 1)} ${at(q)}Q${at(bend(i + 1))} ${cx} ${N(y0)}z" fill="${color}" stroke="${mix(color, "#5a2c00", 0.25)}" stroke-width=".6" stroke-linejoin="round"/>`;
  }).join("");
  const r = random(41);
  const drops = count(w ? 34 : 60, () => {
    const [x, y, l] = [r() * (W + 20), r() * (H + 60) - 60, 7 + r() * 8];
    return snow ? `<circle cx="${N(x)}" cy="${N(y)}" r="${N(l * (w ? 0.1 : 0.13))}"/>` : `<path d="M${N(x)} ${N(y)}l${N(-l * 0.15)} ${N(l)}"/>`;
  }).join("");
  const [T1, T2] = [tip(0), tip(K)];
  const end = y0 + R0 * (w ? 1.28 : 1.24);
  // Nothing falls under the cloth.
  const clip = `M0 0H${W}V${H}H${N(T2[0] - 10)}L${at(T2)}Q${at(bend(K))} ${cx} ${N(y0)}Q${at(bend(0))} ${at(T1)}L${N(T1[0] - 10)} ${H}H0z`;
  const strap = w ? 3 : 5;
  const drawn = `<defs>${lin(id, [[0, "#fff7"], [0.5, "#fff0"], [1, "#0005"]], 1, 0)}<clipPath id="${id}c"><path d="${clip}"/></clipPath></defs>${!wet && night ? starry(26, W, H * 0.6, 9) : ""}${wet ? `<g clip-path="url(#${id}c)" opacity=".92">${snow ? `<g fill="#fff">${drops}</g>` : `<g stroke="#cfe3ff" stroke-width="1.1" stroke-linecap="round" fill="none">${drops}</g>`}</g>` : ""}
    <path d="M${cx} ${N(y0 - 6)}V${N(end)}q0 ${N(R0 * 0.13)} ${N(-R0 * 0.11)} ${N(R0 * 0.13)}t${N(-R0 * 0.11)} ${N(-R0 * 0.12)}" fill="none" stroke="#2a1a10" stroke-width="${w ? 3 : 4.4}" stroke-linecap="round"/><path d="M${N(cx - 0.8)} ${N(y0 + dr)}V${N(end - R0 * 0.14)}" stroke="#d9dde6" stroke-width="${w ? 1.4 : 2}"/>
    <path d="M${at(T1)}Q${N(cx)} ${N(T1[1] + R0 * 0.32 * o)} ${at(T2)}Q${N(cx)} ${N(T1[1] - R0 * 0.12 * o)} ${at(T1)}z" fill="#6b3904"/>${cloth}${o > 0 ? "" : `<path d="M${N(cx - hw - 0.6)} ${N(y0 + dr * 0.6)}Q${cx} ${N(y0 + dr * 0.63)} ${N(cx + hw + 0.6)} ${N(y0 + dr * 0.6)}V${N(y0 + dr * 0.6 + strap)}Q${cx} ${N(y0 + dr * 0.63 + strap)} ${N(cx - hw - 0.6)} ${N(y0 + dr * 0.6 + strap)}z" fill="#8a4c08"/><circle cx="${N(cx + hw * 0.35)}" cy="${N(y0 + dr * 0.625 + strap / 2)}" r="${w ? 1 : 1.7}" fill="#ffe9ae"/>`}<circle cx="${cx}" cy="${N(y0 - 1)}" r="${w ? 1.6 : 2.4}" fill="#ffe9ae"/>`;
  const sky = wet ? ["#46566b", "#1d2633"] : night ? ["#36508c", "#1a2548"] : ["#2f62a8", "#7fa9d6"];
  const words = t.sample ? foot(t.box, w ? "Until 2 AM" : "Rain until 2 AM", w ? "" : "Take it with you", rail(0)) : foot(t.box, spell === undefined ? `${wet ? a.kind.falls : "Dry"} today` : umbrellaWords(spell, w), w ? "" : wet || (spell !== undefined && spell !== null && spell.from <= 3) ? "Take it with you" : "Leave it at home");
  return tile(t, gone, html`${down(...sky)}${picture(t.box, drawn)}${dark}`, words);
};

// ── a weather house: she when it stays dry, he when it is wet ────────────

const FACE = (u: string) => `fill="url(#${u}f)"`;
const EYES = '<circle cx="-2.6" cy="-29.5" r=".9" fill="#3d2a1a"/><circle cx="2.6" cy="-29.5" r=".9" fill="#3d2a1a"/>';
const man = (u: string) => `<path d="M-9 0Q-11-16-6-23h12Q11-16 9 0z" fill="url(#${u}m)"/><path d="M-9 0h18v-3h-18z" fill="#2b3a2c"/><path d="M0-22V-3" stroke="#22402f" stroke-width=".8"/><circle cx="0" cy="-16" r="1" fill="#e9c469"/><circle cx="0" cy="-10" r="1" fill="#e9c469"/><circle cy="-29" r="7" ${FACE(u)}/><path d="M-8.5-32Q0-36 8.5-32L5.5-37Q0-43-5.5-37z" fill="#33553f"/><path d="M4-39l4-4" stroke="#d9d2c0" stroke-width="1.3" stroke-linecap="round"/>${EYES}<path d="M10-10V-46" stroke="#5e3f24" stroke-width="1.3"/><path d="M-7-44Q10-64 27-44Q22.7-47 18.5-44Q14.2-47 10-44Q5.7-47 1.5-44Q-2.7-47-7-44z" fill="url(#${u}u)"/><circle cx="9" cy="-14" r="2.2" ${FACE(u)}/>`;
const woman = (u: string) => `<path d="M-12 0Q-10-12-5-23h10Q10-12 12 0z" fill="url(#${u}w)"/><path d="M-6 0Q-5-10-2-15h4Q5-10 6 0z" fill="#fbf4e6"/><path d="M-5-23h10l1 7h-12z" fill="#f7efe0"/><path d="M-2-23h4v7h-4z" fill="#2c4a7c"/><circle cy="-29" r="7" ${FACE(u)}/><path d="M-7.3-28Q-8-37 0-37.5Q8-37 7.3-28Q5-33 0-33.5Q-5-33-7.3-28z" fill="#c98a3a"/><circle cx="-7" cy="-27" r="2" fill="#c98a3a"/><circle cx="7" cy="-27" r="2" fill="#c98a3a"/>${EYES}<circle cx="-4.5" cy="-27" r="1.3" fill="#e98f78" opacity=".6"/><circle cx="4.5" cy="-27" r="1.3" fill="#e98f78" opacity=".6"/><path d="M11-14q-6-1-7-4" stroke="#f0c79d" stroke-width="2.4" stroke-linecap="round"/><g transform="translate(12 -17)"><path d="M0 3V14" stroke="#4f8a4d" stroke-width="1.2"/>${[0, 72, 144, 216, 288].map((r) => `<ellipse cy="-3" rx="1.9" ry="2.7" transform="rotate(${r})" fill="#ffd34e"/>`).join("")}<circle r="1.7" fill="#c77a1e"/></g>`;

/** How it is, until when and what then. The words of the app
 * (LiveAlpineHouse.swift). */
function houseWords(t: LiveDraw, a: Air, short: boolean): [string, string] {
  const now = `${a.kind.wet ? a.kind.falls : "Dry"} ${todayWord(a.hour)}`;
  const spell = spellOf(t);
  if (!spell) return [now, ""];
  const wet = spell.from === 0;
  const at = wet ? spell.until : spell.start;
  if (at === undefined) return [now, ""];
  const days = Math.round((new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  // Before the morning is still this night.
  const soon = days === 0 || at.getHours() < 6;
  if (short) return [soon ? `${wet ? "Until" : "Dry until"} ${hourAt(at)}` : now, ""];
  const next = wet ? "dry" : spell.kind.falls.toLowerCase();
  return [`${wet ? spell.kind.falls : "Dry"} until ${soon ? hourAt(at) : "tomorrow"}`, `Then ${next}${soon ? "" : ` from ${hourAt(at)}`}`];
}

export const alpinehouse: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const a = toldAir(t);
  const gone = !t.sample && (a.gone || !isTold(t, a));
  const wet = !t.sample && !gone && a.kind.wet;
  const u = artId("hut");
  const k = Math.min((H - (w ? 30 : 66)) / 141, W / 176);
  // The one who is out stands in front, larger and lit.
  const doll = (out: boolean, x: number, who: string) => `<g transform="translate(${x + (out ? (x < 0 ? -9 : 9) : 0)} ${out ? 4 : -3}) scale(${out ? 1.12 : 0.74})" ${out ? "" : 'style="filter:brightness(.58)"'}><g transform="translate(0 41)">${who}</g></g>`;
  const door = (x: number) => `<path d="M${x - 19} 40V-2Q${x - 19}-23 ${x}-23Q${x + 19}-23 ${x + 19}-2V40z" fill="url(#${u}d)" stroke="#e9cf9f" stroke-width="2.6"/>`;
  const drawn = `<defs>${lin(`${u}d`, [[0, "#150c06"], [1, "#3b2412"]])}${lin(`${u}m`, [[0, "#3f7a58"], [1, "#2a573e"]])}${lin(`${u}w`, [[0, "#d8545a"], [1, "#a93440"]])}${lin(`${u}u`, [[0, "#e05a50"], [1, "#a8353a"]])}${rad(`${u}f`, [[0, "#fbdcb8"], [1, "#e6b487"]], 'cx=".4" cy=".35"')}${lin(`${u}b`, [[0, "#a9713f"], [1, "#7d4d27"]])}${lin(`${u}r`, [[0, "#fff"], [1, "#cfdcec"]])}${lin(`${u}g`, [[0, "#8b5a30"], [1, "#5c3719"]])}${lin(`${u}k`, [[0, "#a86b43"], [1, "#744527"]], 1, 0)}</defs>
    <g transform="translate(${N(W / 2)} ${N((w ? 7 : 12) + 91 * k)}) scale(${N(k)})"><ellipse cy="50" rx="82" ry="8" fill="#0005"/><path d="M34-34h13v-50h-13z" fill="url(#${u}k)"/><path d="M31-88h19v6H31z" fill="url(#${u}r)"/>
    <path d="M-54 44V-28L0-74 54-28V44z" fill="url(#${u}b)"/>${[-14, 2, 18, 34].map((y) => `<path d="M-54 ${y}H54" stroke="#5e381a" stroke-opacity=".55" stroke-width="1"/>`).join("")}<path d="M-54-28L0-74 54-28V-18L0-64-54-18z" fill="#0004"/>
    <path d="M0-52m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0" fill="#ffd98a" stroke="#e9cf9f" stroke-width="2"/><path d="M0-59v14M-7-52h14" stroke="#e9cf9f" stroke-width="1.3"/>
    ${door(-27)}${door(27)}<path d="M-3-24h6V42h-6z" fill="#d9b27c"/><path d="M-70 42H70V51H-70z" fill="url(#${u}g)"/><path d="M-70 42H70v2.5H-70z" fill="#c99257"/>${doll(wet, -27, man(u))}${doll(!wet, 27, woman(u))}
    <path d="M0-88L78-22 70-13 0-72-70-13-78-22z" fill="#6e4423"/><path d="M0-94L80-26Q80-18 73-21Q66-16 60-26Q50-24 46-37Q30-42 24-56Q8-62 0-73Q-10-64-20-59Q-26-44-42-40Q-48-26-58-28Q-66-16-73-21Q-80-18-80-26z" fill="url(#${u}r)"/></g>`;
  const words = t.sample ? foot(t.box, w ? "Dry tonight" : "Dry until tomorrow", w ? "" : "Then snow from 6 PM") : foot(t.box, ...houseWords(t, a, w));
  return tile(t, gone, html`${down("#4b6a86", "#26384c")}${picture(t.box, drawn)}<div class="foot" style=${`height:${w ? 34 : 52}px`}></div>`, words);
};

// ── a snow globe ─────────────────────────────────────────────────────────

const pine = (x: number, y: number, z: number, color: string) => `<g transform="translate(${x} ${y}) scale(${z})"><path d="M-2 0h4v7h-4z" fill="#4a3020"/>${([[0, 17, 18], [-11, 14, 17], [-21, 10, 16]] as const).map(([v, a, h]) => `<path d="M0 ${v - h}L${a} ${v}Q0 ${v + 4}-${a} ${v}z" fill="${color}"/><path d="M0 ${v - h}L${N(a * 0.62)} ${N(v - h * 0.36)}Q${N(a * 0.3)} ${N(v - h * 0.2)} 0 ${N(v - h * 0.34)}Q-${N(a * 0.3)} ${N(v - h * 0.18)}-${N(a * 0.6)} ${N(v - h * 0.38)}z" fill="#f4f9ff"/>`).join("")}</g>`;

export const snowglobe: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const a = airOf(t);
  const lamp = t.role("light")[0];
  const snow = t.sample || a.kind.snowy;
  const lit = t.sample || (lamp === undefined ? !dayTime(t).up : lamp.state === "on");
  const u = artId("globe");
  const k = Math.min(H / 186, W / 160);
  const r = random(77);
  const flakes = snow ? count(34, () => `<circle cx="${N(r() * 116 - 58)}" cy="${N(r() * 118 - 62)}" r="${N(0.9 + r() * 1.4)}" fill="#fff"/>`).join("") : "";
  const drawn = `<defs>${rad(`${u}s`, [[0, "#3d5f9e"], [0.65, "#22386e"], [1, "#101c40"]], 'cx=".5" cy=".55" r=".6"')}${rad(`${u}e`, [[0.78, "#fff", 0], [0.95, "#cfe2ff", 0.28], [1, "#fff", 0.7]])}${lin(`${u}n`, [[0, "#fff"], [1, "#b7cbea"]])}${lin(`${u}w`, [[0, "#5d2f1f"], [0.35, "#a4603c"], [1, "#3d1d12"]], 1, 0)}${lin(`${u}p`, [[0, "#f8dd9c"], [1, "#b48638"]])}${lin(`${u}h`, [[0, "#b8483f"], [1, "#8c2f2b"]])}${rad(`${u}l`, [[0, "#ffd276", 0.55], [1, "#ffd276", 0]])}<clipPath id="${u}c"><circle r="64"/></clipPath></defs>
    <g transform="translate(${N(W / 2)} ${N(H / 2 - 19 * k)}) scale(${N(k)})"><ellipse cy="96" rx="62" ry="6" fill="#0007"/><circle r="66" fill="url(#${u}s)"/><g clip-path="url(#${u}c)"><path d="M34-41.5A7.5 7.5 0 1 1 26.5-31A7 7 0 0 0 34-41.5z" fill="#f6f1df"/><path d="M-70 22Q-34-2-6 16T70 8V70H-70z" fill="#7f9bcb"/>${pine(-46, 24, 0.8, "#2f5a58")}${pine(48, 22, 0.95, "#2f5a58")}${pine(34, 28, 0.7, "#386a62")}
    <path d="M-70 34Q-30 20 6 30T70 28V70H-70z" fill="url(#${u}n)"/>${lit ? `<ellipse cx="-4" cy="40" rx="42" ry="16" fill="url(#${u}l)"/>` : ""}<path d="M-24 6V36H20V6L-2-14z" fill="url(#${u}h)"/><path d="M8-22h7v16H8z" fill="#7a4a35"/><path d="M6-25h11v4H6z" fill="#fff"/><path d="M-2-21L28 7Q28 13 23 11L-2-11-27 11Q-32 13-32 7z" fill="#fff"/><path d="M-17 12h10v10h-10zM4 12h10v10H4z" fill="${lit ? "#ffd276" : "#3b4660"}"/><path d="M-12 12v10M-17 17h10M9 12v10M4 17h10" stroke="#fff" stroke-width="1.2"/><path d="M-6 36V25q0-4 4-4t4 4V36z" fill="#5a2a1c"/><path d="M-6 36Q-14 46-22 64H8Q4 46 2 36z" fill="#dbe7f7"/>${pine(-36, 40, 1, "#24504a")}
    ${flakes}</g><circle r="66" fill="url(#${u}e)"/><path d="M-51-27A58 58 0 0 1-14-56Q-34-42-51-27z" fill="#fff" opacity=".6"/><path d="M50 30A58 58 0 0 1 30 50" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>
    <path d="M-47 58Q0 74 47 58L58 94Q0 104-58 94z" fill="url(#${u}w)"/><path d="M-48 56Q0 73 48 56L50 62Q0 79-50 62z" fill="url(#${u}p)"/></g>`;
  const deg = t.sample ? 28 : a.deg;
  const word = t.sample ? "Snow" : a.word;
  const words = deg === undefined ? word || "No reading" : w || word === "" ? `${Math.round(deg)}°` : `${Math.round(deg)}°, ${word.toLowerCase()}`;
  // The words stand on the wooden foot.
  const most = w ? 13 : 14.5;
  return tile(t, !t.sample && a.gone, html`${behind("radial-gradient(90% 70% at 50% 38%,#4a3f66,#231d35 75%)")}${picture(t.box, drawn)}`, html`<div class="pad"><div class="end" style=${`text-align:center;margin-bottom:${w ? -1 : 2}px`}><div class="nm ink" style=${`font-size:${sizeFor(words, 98 * k, most)}px;line-height:${most * 1.2}px`}>${words}</div></div></div>`);
};

// ── a board of small lamps ───────────────────────────────────────────────

/** Digits, a minus and a degree sign, seven lamps high. */
const DIGITS: Readonly<Record<string, readonly string[]>> = {
  "0": ["0110", "1001", "1001", "1001", "1001", "1001", "0110"], "1": ["010", "110", "010", "010", "010", "010", "111"], "2": ["0110", "1001", "0001", "0010", "0100", "1000", "1111"],
  "3": ["1110", "0001", "0001", "0110", "0001", "0001", "1110"], "4": ["1001", "1001", "1001", "1111", "0001", "0001", "0001"], "5": ["1111", "1000", "1110", "0001", "0001", "1001", "0110"],
  "6": ["0110", "1000", "1000", "1110", "1001", "1001", "0110"], "7": ["1111", "0001", "0001", "0010", "0010", "0100", "0100"], "8": ["0110", "1001", "1001", "0110", "1001", "1001", "0110"],
  "9": ["0110", "1001", "1001", "0111", "0001", "0001", "0110"], "-": ["000", "000", "000", "111"], "°": ["11", "11"],
};
const CLOUD = ["...ww...", ".wwwwww.", "wwwwwwww", "gggggggg"];
const LAMPS = {
  moon: ["..yydd..", ".yydddd.", "yyyddddd", "yyyddddd", "yyyydddd", "yyyyyddy", ".yyyyyy.", "..yyyy.."],
  sun: ["...yy...", ".y....y.", "..oyyo..", "y.yyyy.y", "y.yyyy.y", "..oyyo..", ".y....y.", "...yy..."],
  snow: [...CLOUD, "........", ".c..c..c", "...c..c.", ".c..c..c"],
  rain: [...CLOUD, "........", ".b.b.b.b", "b.b.b.b.", ".b.b.b.."],
  cloud: ["........", "........", ...CLOUD, "........", "........"],
  part: ["....yy.y", "y..yyyy.", "..yyyyyy", "..wwyyyy", ".wwwwwy.", "wwwwwwww", "gggggggg", "........"],
  storm: [...CLOUD, "...yy...", "..yyy...", "...yy...", "..y....."],
  wind: ["........", "wwwww.ww", "........", ".ggg.ggg", "........", "ww.wwwww", "........", "........"],
} as const;
const COLORS: Readonly<Record<string, string>> = { y: "#ffc93a", o: "#d99a1c", d: "#453713", w: "#f3f6ff", g: "#8fa3c4", c: "#8fd6ff", b: "#3f9bff" };
export const lampPicture = (is: Kind["is"], up: boolean): keyof typeof LAMPS => (is === "sun" && !up ? "moon" : is);
/** The mock's next 12 hours, wet from the tenth on. */
const HOURS = [28, 26, 24, 22, 22, 25, 30, 34, 36, 35, 33, 31];

export const pixelsky: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const a = toldAir(t);
  const gone = !t.sample && a.gone;
  const id = artId("led");
  const g = Math.floor(((H - (w ? 10 : 12)) / 8) * 4) / 4;
  const n = Math.floor((W - (w ? 12 : 16)) / g);
  const [x0, y0, k] = [(W - n * g) / 2, (H - 8 * g) / 2, g * 0.8];
  const deg = t.sample ? 28 : a.deg;
  const words = gone ? "--°" : deg === undefined ? "" : `${Math.round(deg)}°`;
  const shape = gone ? [] : LAMPS[t.sample ? "moon" : lampPicture(a.kind.is, a.up)];
  let lamps = "";
  const lamp = (x: number, y: number, color: string) => {
    if (x >= 0 && x < n && y >= 0 && y < 8) lamps += `<rect x="${N(x0 + x * g + (g - k) / 2)}" y="${N(y0 + y * g + (g - k) / 2)}" width="${N(k)}" height="${N(k)}" rx="${N(k * 0.22)}" fill="${color}"/>`;
  };
  const wide = [...words].reduce((sum, c) => sum + DIGITS[c]![0]!.length + 1, -1);
  // The hours to come: how warm, and whether it is wet.
  const hours = t.sample ? HOURS.map((v, i) => ({ v, wet: i > 8 })) : (aheadOf(t, "hourly") ?? []).filter((one) => one.high !== undefined).slice(0, 12).map((one) => ({ v: one.high!, wet: kindOf(one.condition).wet }));
  const bars = !gone && hours.length >= 9 && n - 8 - wide - 5 >= 9;
  // With no hours the picture and the degrees stand in the middle.
  const from = bars || gone ? 0 : Math.max(0, Math.floor((n - 10 - wide) / 2));
  shape.forEach((row, y) => [...row].forEach((c, x) => COLORS[c] !== undefined && lamp(from + x, y, COLORS[c]!)));
  let x1 = from + (gone ? 1 : 10);
  for (const c of words) {
    DIGITS[c]!.forEach((row, y) => [...row].forEach((v, x) => v === "1" && lamp(x1 + x, y, "#ffffff")));
    x1 += DIGITS[c]![0]!.length + 1;
  }
  if (bars) {
    const m = Math.min(hours.length, n - x1 - 1);
    const [low, high] = [Math.min(...hours.map((one) => one.v)), Math.max(...hours.map((one) => one.v))];
    for (let i = 0; i < m; i++) {
      const h = 1 + Math.round(((hours[i]!.v - low) / Math.max(1, high - low)) * 5);
      for (let y = 0; y < h; y++) lamp(n - m + i, 7 - y, hours[i]!.wet ? (y === h - 1 ? "#8fd6ff" : "#2f6f9e") : y === h - 1 ? "#ffc93a" : "#7a5a16");
    }
  }
  const drawn = `<defs><pattern id="${id}" width="${g}" height="${g}" x="${N(x0)}" y="${N(y0)}" patternUnits="userSpaceOnUse"><rect x="${N((g - k) / 2)}" y="${N((g - k) / 2)}" width="${N(k)}" height="${N(k)}" rx="${N(k * 0.22)}" fill="#fff" opacity=".07"/></pattern></defs><rect x="${N(x0)}" y="${N(y0)}" width="${N(n * g)}" height="${N(8 * g)}" fill="url(#${id})"/>${lamps}`;
  return { cls: gone ? "gone" : "", body: html`${picture(t.box, drawn)}${gone ? html`<div class="nd sub ink">No data</div>` : nothing}` };
};

export const WEATHER_STYLES = `
.k-skysentence p{margin:0;font:500 27px/1.2 "New York",ui-serif,"Iowan Old Style",Georgia,serif;letter-spacing:-.012em;color:#ffffffe6;text-wrap:pretty}.k-skysentence p b{font-weight:600;color:#a9d3ff}.k-skysentence p b.sun{color:#ffd469}.wx .k-skysentence p{font-size:18.5px;line-height:1.16}
.k-skysentence .dy{display:flex;gap:16px;font-size:13px;font-weight:600;color:#ffffff8c;white-space:nowrap}.wx .k-skysentence .dy{gap:9px}.k-skysentence .dy .o{color:#fff}
.k-pixelsky{background:#08090b!important}.k-pixelsky.gone .art{opacity:.6}.k-pixelsky .nd{position:absolute;right:18px;top:0;bottom:0;display:flex;align-items:center}`;
