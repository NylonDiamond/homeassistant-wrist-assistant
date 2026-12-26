// The week as mountains and a year as a knitted scarf. Boards 17C and 17G of the
// mock.

import { html } from "lit";
import { type LiveDraw, type LiveStill, artId, isGone, numberOf } from "../kit.js";
import { textOf } from "../words.js";
import { type Kind, N, type Ramp, aheadOf, airOf, count, down, hourAt, isSouth, kindOf, lerp, lin, mix, picture, rad, ramp, random, room, said, spellOf, tile } from "./sky-kit.js";

// ── the week ─────────────────────────────────────────────────────────────

type Shape = "snow" | "sun" | "rain" | "part";
export interface Peak { name: string; high: number; low: number; shape: Shape }
const SAMPLE_WEEK: readonly Peak[] = ([["Thu", 36, 22, "snow"], ["Fri", 29, 18, "snow"], ["Sat", 33, 15, "sun"], ["Sun", 38, 21, "sun"], ["Mon", 41, 26, "part"], ["Tue", 44, 33, "rain"], ["Wed", 39, 28, "part"]] as const).map(([name, high, low, shape]) => ({ name, high, low, shape }));
const shapeOf = (is: Kind["is"]): Shape => (is === "sun" || is === "snow" || is === "rain" ? is : is === "storm" ? "rain" : "part");

/** The week as the forecast has it; nothing under three days, which are no range
 * of mountains. */
function realWeek(t: LiveDraw): Peak[] | undefined {
  const days = aheadOf(t, "daily")?.filter((one) => one.high !== undefined);
  if (days === undefined || days.length < 3) return undefined;
  return days.slice(0, 7).map((one) => ({ name: one.at.toLocaleDateString(undefined, { weekday: "short" }), high: Math.round(one.high!), low: Math.round(one.low ?? one.high!), shape: shapeOf(kindOf(one.condition).is) }));
}
/** Without a forecast it is a plain week around the air of now, as the still of
 * the face weather has it. */
export function plainWeek(kind: Kind, deg: number, celsius: boolean, hour: number, now = new Date()): Peak[] {
  const swing = celsius ? 4 : 7;
  const mean = deg - swing * Math.cos(((hour - 15) / 12) * Math.PI);
  const cold = (celsius ? mean : (mean - 32) / 1.8) < 1;
  const shapes: Shape[] = [shapeOf(kind.is), "part", "sun", "sun", "part", cold ? "snow" : "rain", "part"];
  return shapes.map((shape, i) => {
    const off = [0, -2, 1, 4, 3, -1, -3][i]! * (celsius ? 0.6 : 1);
    const name = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12).toLocaleDateString(undefined, { weekday: "short" });
    return { name, high: Math.round(mean + swing + off), low: Math.round(mean - swing + off * 0.6), shape };
  });
}

type P = readonly [number, number];
/** A rough edge from one point to another. */
const jag = (r: () => number, x0: number, y0: number, x1: number, y1: number, n: number, rough: number): P[] => [
  ...count(n - 1, (i): P => { const f = (i + 1) / n; return [N(lerp(x0, x1, f)), N(lerp(y0, y1, f) + (r() - 0.5) * rough * Math.sin(f * Math.PI) * 2)]; }), [N(x1), N(y1)],
];
const line = (points: readonly P[]) => points.map((p) => p.join(" ")).join("L");

export const peakweek: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const a = airOf(t);
  const gone = !t.sample && (a.gone || a.deg === undefined);
  const week = (t.sample || gone ? SAMPLE_WEEK : realWeek(t) ?? plainWeek(a.kind, a.deg!, a.celsius, a.hour)).slice(0, w ? 5 : 7);
  const u = artId("week");
  const cw = W / week.length;
  const [low, high] = [Math.min(...week.map((d) => d.high)), Math.max(...week.map((d) => d.high))];
  const [top, foot] = [w ? 52 : 70, H - (w ? 20 : 47)];
  const Y = (v: number) => lerp(lerp(foot, top, 0.42), top, (v - low) / Math.max(1, high - low));
  const r = random(4711);
  const rows = ["", ""];
  let [over, suns, text] = ["", "", ""];
  week.forEach((d, i) => {
    const [x, y, base] = [cw * (i + 0.5), Y(d.high), foot + (w ? 10 : 26)];
    const hw = cw * (0.98 + r() * 0.16);
    const rough = w ? 5 : 9;
    const left = jag(r, x - hw, base, x, y, 9, rough);
    const right = jag(r, x, y, x + hw, base, 9, rough);
    const ridge = jag(r, x, y, x + cw * (r() - 0.4) * 0.5, base, 9, w ? 7 : 13);
    const h = base - y;
    const above = (points: readonly P[], part: number) => points.filter((p) => p[1] < y + h * part);
    let m = `<path d="M${N(x - hw)} ${base}L${line(left)}L${line(right)}z" fill="url(#${u}${d.shape === "sun" ? "s" : "l"})"/><path d="M${N(x)} ${N(y)}L${line(right)}L${line([...ridge].reverse())}z" fill="#10163c" opacity=".5"/>`;
    for (const [part, side] of [[0.3, -0.34], [0.52, -0.5]] as const) {
      const z = ridge[Math.floor(part * 8)]!;
      const e = y + h * (part + 0.3);
      m += `<path d="M${z.join(" ")}L${N(z[0] + cw * side * 0.5)} ${N(e)}L${N(z[0] + cw * side)} ${N(e + h * 0.05)}L${N(z[0] + cw * side * 0.3)} ${N(z[1] + h * 0.14)}z" fill="#10163c" opacity=".2"/>`;
    }
    if (d.shape === "snow") {
      const [one, two] = [above(left, 0.5), above(right, 0.5)];
      const [from, to] = [one[0] ?? [x - 5, y + 8], two.at(-1) ?? [x + 5, y + 8]];
      const n = w ? 5 : 7;
      const hem = count(n - 1, (j) => { const f = (j + 1) / n; return `L${N(lerp(to[0], from[0], f))} ${N(lerp(to[1], from[1], f) + ((j + 1) % 2 !== 0 ? h * (0.1 + r() * 0.09) : -h * (0.02 + r() * 0.05)))}`; }).join("");
      const mid = above(ridge, 0.53);
      m += `<path d="M${line([...one, ...two])}${hem}z" fill="#f4f8ff"/><path d="M${N(x)} ${N(y)}L${two.length > 0 ? line(two) : `${N(x)} ${N(y)}`}L${N(lerp(to[0], mid.at(-1)?.[0] ?? x, 0.5))} ${N(to[1] + h * 0.09)}${mid.length > 0 ? `L${line([...mid].reverse())}` : ""}z" fill="#8ea3d2" opacity=".75"/>`;
      over += count(w ? 8 : 15, () => `<circle cx="${N(x + (r() - 0.5) * cw * 1.05)}" cy="${N(y + 2 + r() * h * 0.72)}" r="${N(0.8 + r() * (w ? 0.6 : 1))}" fill="#fff" opacity="${N(0.5 + r() * 0.5)}"/>`).join("");
    }
    rows[i % 2] += m;
    if (d.shape === "sun") suns += `<circle cx="${N(x - cw * 0.27)}" cy="${N(y + h * 0.16)}" r="${w ? 17 : 32}" fill="url(#${u}g)"/><circle cx="${N(x - cw * 0.27)}" cy="${N(y + h * 0.16)}" r="${w ? 6.5 : 10}" fill="#fff0bd"/>`;
    if (d.shape === "rain" || d.shape === "part") {
      const rain = d.shape === "rain";
      const [z, cy] = [(cw / 52) * (rain ? 1 : 0.72), y + h * (rain ? 0.36 : 0.44)];
      if (rain) over += `<path d="${count(8, (j) => `M${N(x - cw * 0.38 + j * cw * 0.105)} ${N(cy + 4 * z + (j % 3) * 7)}l-1.7 9`).join("")}" stroke="#b9dcff" stroke-width="1.4" stroke-linecap="round"/>`;
      over += `<g transform="translate(${N(x + (rain ? 0 : cw * (i === week.length - 1 ? -0.12 : 0.1)))} ${N(cy)}) scale(${N(z)})"><path d="M-24 8Q-31 7-30 0Q-28-7-20-6Q-15-17-4-13Q5-21 13-12Q25-13 26-3Q33 0 29 7Q27 9 23 9z" fill="url(#${u}c)"/></g>`;
    }
    const on = i === 0;
    text += `<text x="${N(x)}" y="${N(y - (w ? 4 : 8))}" opacity="${on ? 1 : 0.8}">${d.high}°</text>${w ? `<text class="d" x="${N(x)}" y="${N(H - 6)}" opacity="${on ? 1 : 0.75}">${d.name}</text>` : `<text class="d" x="${N(x)}" y="${N(H - 27)}" opacity="${on ? 1 : 0.8}" style="font-weight:600">${d.name}</text><text class="d" x="${N(x)}" y="${N(H - 11)}" opacity="${on ? 0.95 : 0.72}">${d.low}°</text>`}`;
  });
  const far = `M0 ${H}V${N(lerp(foot, top, 0.4))}${count(31, (i) => `L${N((W * i) / 30)} ${N(lerp(foot, top, 0.4 + 0.2 * Math.sin(i * 0.8) + 0.13 * r()))}`).join("")}V${H}z`;
  const ground = foot - (w ? 8 : 14);
  const drawn = `<defs>${lin(`${u}l`, [[0, "#98a3d0"], [0.55, "#5a659f"], [1, "#2b3465"]])}${lin(`${u}s`, [[0, "#f0c0a4"], [0.45, "#a186a8"], [1, "#343a6c"]])}${lin(`${u}c`, [[0, "#fff"], [1, "#b3c0dc"]])}${rad(`${u}g`, [[0, "#ffe3a0", 0.9], [1, "#ffe3a0", 0]])}${lin(`${u}f`, [[0, "#10163a", 0], [0.42, "#10163a", 0.94], [0.6, "#10163a", 1], [1, "#10163a", 1]])}</defs><path d="${far}" fill="#6d73a8" opacity=".5"/>${suns}${rows[0]}${rows[1]}${over}<rect y="${N(ground)}" width="${W}" height="${N(H - ground)}" fill="url(#${u}f)"/>${gone ? "" : `<rect x="${w ? 2 : 5}" y="${N(H - (w ? 19 : 42))}" width="${N(cw - (w ? 4 : 10))}" height="${w ? 17 : 37}" rx="${w ? 7 : 11}" fill="#fff" opacity=".16"/>${text}`}`;
  const spell = spellOf(t);
  const today = spell !== undefined && spell !== null && (spell.from === 0 || spell.start.getDate() === new Date().getDate()) ? spell : undefined;
  const word = t.sample ? "Snow from 6 PM" : today !== undefined ? `${today.kind.falls} ${today.from > 0 ? `from ${hourAt(today.start)}` : today.until === undefined ? "all day" : `until ${hourAt(today.until)}`}` : a.word === "" ? "Dry" : a.word;
  const day = t.sample ? "Thursday" : new Date().toLocaleDateString(undefined, { weekday: "long" });
  return tile(t, gone, html`${down("#1d2958", "#5a5c98 45%", "#e0a08a 82%")}${picture(t.box, drawn)}`, html`<div class="pad" style=${w ? "" : "padding-top:12px"}>${said("nm ink", w ? word : `${day}, ${word.charAt(0).toLowerCase()}${word.slice(1)}`, room(t.box), w ? 13 : 14.5)}</div>`);
};

// ── a year in wool ───────────────────────────────────────────────────────

/** The color of a week by its mean in °F. */
const WOOL: Ramp = [[5, "#6a5aa8"], [20, "#3f63ae"], [32, "#4d9bc4"], [42, "#7cc3b8"], [52, "#cfdca4"], [62, "#f2d272"], [70, "#eda047"], [78, "#dd6540"], [90, "#a92f3d"]];
const GRAY = "#8d8984";
const SAMPLE_YEAR = (() => {
  const r = random(88);
  return count(52, (i) => (i === 0 ? (r(), 28) : Math.round(52 - 27 * Math.cos(((52 - i + 48) / 52) * 2 * Math.PI) + (r() - 0.5) * 15)));
})();

/** The past is not asked for here: a plain year that ends with the number of
 * now, in °F, the newest week first. */
export function plainYear(warm: number, south: boolean, now = new Date()): number[] {
  const r = random(88);
  // The coldest week is about the third one of January.
  const at = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 18 + (south ? 182 : 0))) / 604_800_000;
  const season = (back: number) => -Math.cos(((at - back) / 52.18) * 2 * Math.PI);
  return count(52, (i) => {
    const spread = i === 0 ? 0 : (r() - 0.5) * 12;
    return Math.max(5, Math.min(88, warm + 21 * (season(i) - season(0)) + spread));
  });
}

export const woolyear: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const deg = t.sample ? 28 : numberOf(t.entity);
  const gone = !t.sample && (isGone(t.entity) || deg === undefined);
  // Home Assistant keeps the weeks only of a sensor with a state class.
  const kept = t.sample || t.card === true || textOf(t.entity, "state_class") !== undefined;
  const warm = textOf(t.entity, "unit_of_measurement") === "°C" ? (deg ?? 0) * 1.8 + 32 : deg ?? 50;
  const year = t.sample || gone ? SAMPLE_YEAR : plainYear(warm, isSouth(t));
  const u = artId("wool");
  const n = w ? 26 : 52;
  const colors = count(n, (i) => (kept ? ramp(WOOL, w ? (t.sample ? year[i * 2]! : (year[i * 2]! + year[i * 2 + 1]!) / 2) : year[i]!) : GRAY));
  const sw = Math.min(W * 0.62, w ? 64 : 112);
  const [x0, y0, y1] = [(W - sw) / 2, w ? 18 : 29, H - (w ? 51 : 66)];
  const rh = (y1 - y0) / n;
  const st = Math.round(sw / (w ? 5.4 : 5.9));
  const z = sw / st;
  let [under, knit] = ["", ""];
  for (let k = n - 1; k >= 0; k--) {
    const y = y0 + k * rh + rh * 0.4;
    const leg = (from: number, to: number) => count(st, (j) => `M${N(x0 + j * z + z * from)} ${N(y - rh * 0.95)}L${N(x0 + j * z + z * to)} ${N(y + rh * 0.95)}`).join("");
    under += `<path d="M${N(x0)} ${N(y - rh * 0.5)}h${N(sw)}v${N(rh * 2)}h-${N(sw)}z" fill="${mix(colors[k]!, "#15101c", 0.5)}"/>`;
    knit += `<path d="${leg(0.13, 0.44)}" stroke="${mix(colors[k]!, "#ffffff", 0.1)}"/><path d="${leg(0.87, 0.56)}" stroke="${mix(colors[k]!, "#000000", 0.1)}"/>`;
  }
  const last = colors.at(-1)!;
  const fringe = count(st, (j) => `<path d="M${N(x0 + (j + 0.5) * z)} ${N(y1)}q${j % 2 !== 0 ? 1.5 : -1.5} ${w ? 4 : 6} 0 ${w ? 8 : 13}" stroke="${j % 2 !== 0 ? last : mix(last, "#000000", 0.18)}" stroke-width="${w ? 1.6 : 2.4}" fill="none" stroke-linecap="round"/>`).join("");
  const loops = count(st, (j) => `<path d="M${N(x0 + j * z + z * 0.2)} ${y0 + 1}V${y0 - (w ? 5 : 8)}q0-${w ? 2 : 3} ${N(z * 0.3)}-${w ? 2 : 3}t${N(z * 0.3)} ${w ? 2 : 3}V${y0 + 1}"/>`).join("");
  const [out, hang] = [w ? 7 : 12, y0 - (w ? 5 : 8)];
  const drawn = `<defs>${lin(`${u}n`, [[0, "#f0d2a0"], [1, "#a9793f"]])}${lin(`${u}s`, [[0, "#000", 0.35], [0.12, "#000", 0], [0.3, "#fff", 0.08], [0.55, "#000", 0], [0.8, "#000", 0.1], [1, "#000", 0.42]], 1, 0)}</defs>${[1, 2.5, 4].map((e) => `<rect x="${N(x0 + e * 0.6)}" y="${y0}" width="${N(sw + e * 0.6)}" height="${N(y1 - y0 + e)}" rx="2" fill="#000" opacity=".2"/>`).join("")}${fringe}${under}<g stroke-width="${N(z * 0.33)}" stroke-linecap="round" fill="none">${knit}</g><rect x="${N(x0)}" y="${N(y0 - 1)}" width="${N(sw)}" height="${N(y1 - y0 + 2)}" fill="url(#${u}s)"/>
    <g transform="rotate(-3 ${N(W / 2)} ${hang})"><rect x="${N(x0 - out)}" y="${N(y0 - (w ? 6.5 : 10.5))}" width="${N(sw + out * 2)}" height="${w ? 3 : 5}" rx="2.5" fill="url(#${u}n)"/><circle cx="${N(x0 + sw + out)}" cy="${hang}" r="${w ? 3 : 5}" fill="#b3392f"/></g><g stroke="${colors[0]!}" stroke-width="${w ? 1.5 : 2.2}" fill="none">${loops}</g>`;
  const words = html`<div class="pad" style=${`padding-left:0;padding-right:0;${w ? "" : "padding-bottom:12px"}`}><div class="end" style="text-align:center"><div class="nm">${deg === undefined ? "" : `${Math.round(deg)}°`}</div>${said("sub", !kept ? "No history" : w ? "Now" : "This week", W - 8, w ? 11.5 : 12.5)}</div></div>`;
  return tile(t, gone, html`${down("#3a3532", "#211e1d")}${picture(t.box, drawn)}`, words);
};

export const YEAR_STYLES = `
.k-peakweek text{font-size:14.5px;font-weight:600;fill:#fff;text-anchor:middle}.wx .k-peakweek text{font-size:12px}.k-peakweek .d{font-size:12.5px;font-weight:500}.wx .k-peakweek .d{font-size:11px}`;
