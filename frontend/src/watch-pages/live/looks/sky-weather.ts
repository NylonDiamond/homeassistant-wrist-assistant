// An umbrella and a board of small lamps. Boards 17B and 17M of the mock.

import { html, nothing } from "lit";
import { type LiveStill, artId, rail } from "../kit.js";
import { type Kind, N, type Spell, aheadOf, count, dark, dayAir, down, foot, hourAt, kindOf, lerp, isTold, lin, mix, picture, random, spellOf, starry, tile, toldAir } from "./sky-kit.js";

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
.k-pixelsky{background:#08090b!important}.k-pixelsky.gone .art{opacity:.6}.k-pixelsky .nd{position:absolute;right:18px;top:0;bottom:0;display:flex;align-items:center}`;
