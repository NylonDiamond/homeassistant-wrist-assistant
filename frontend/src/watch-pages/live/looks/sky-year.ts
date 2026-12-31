// The week as mountains. Board 17C of the mock.

import { html } from "lit";
import { type LiveDraw, type LiveStill, artId } from "../kit.js";
import { type Kind, N, aheadOf, airOf, count, down, hourAt, kindOf, lerp, lin, picture, rad, random, room, said, spellOf, tile } from "./sky-kit.js";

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

export const YEAR_STYLES = `
.k-peakweek text{font-size:14.5px;font-weight:600;fill:#fff;text-anchor:middle}.wx .k-peakweek text{font-size:12px}.k-peakweek .d{font-size:12.5px;font-weight:500}.wx .k-peakweek .d{font-size:11px}`;
