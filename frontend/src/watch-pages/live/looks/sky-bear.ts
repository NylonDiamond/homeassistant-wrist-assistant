// A bear who wears what you should wear at the hour you leave. Board 17F of the
// mock. Each part of what he wears stands by itself.

import { html, nothing } from "lit";
import { type LiveStill, artId } from "../kit.js";
import { hourWords } from "../words.js";
import { type Air, N, airOf, count, down, lin, picture, rad, random, tile } from "./sky-kit.js";

type Part = "knit" | "scarf" | "coat" | "mittens" | "jacket" | "shirt" | "onArm" | "sunHat";
export interface Outfit { wears: readonly Part[]; lines: readonly [string, string?]; short: readonly [string, string?]; scene: "snow" | "rain" | "cool" | "warm" }
export const OUTFITS = {
  snow: { wears: ["knit", "scarf", "coat", "mittens"], lines: ["Coat, hat, scarf", "and mittens"], short: ["Coat, hat", "and scarf"], scene: "snow" },
  rain: { wears: ["jacket"], lines: ["Rain jacket,", "hood up"], short: ["Rain", "jacket"], scene: "rain" },
  cold: { wears: ["knit", "scarf", "coat"], lines: ["Coat, hat", "and scarf"], short: ["Coat, hat", "and scarf"], scene: "cool" },
  cool: { wears: ["coat"], lines: ["A coat"], short: ["A coat"], scene: "cool" },
  mild: { wears: ["shirt", "onArm"], lines: ["A shirt and a", "jacket along"], short: ["Shirt and", "a jacket"], scene: "warm" },
  warm: { wears: ["shirt"], lines: ["A light shirt"], short: ["A light", "shirt"], scene: "warm" },
  sun: { wears: ["shirt", "sunHat"], lines: ["Light shirt", "and sun hat"], short: ["Shirt and", "sun hat"], scene: "warm" },
} as const satisfies Readonly<Record<string, Outfit>>;

/** What to put on, by the air as it is now: the first that is true. */
export function outfitOf(a: Pick<Air, "warm" | "kind">, day = true): keyof typeof OUTFITS {
  const warm = Math.round(a.warm ?? 60);
  if (a.kind.snowy || warm <= 35) return "snow";
  if (a.kind.wet) return "rain";
  if (warm <= 45) return "cold";
  if (warm <= 59) return "cool";
  if (day && warm >= 70 && a.kind.clear) return "sun";
  return warm < 70 ? "mild" : "warm";
}

const BODY = "M-66 122Q-66 58-36 44Q0 34 36 44Q66 58 66 122z";
const EYES = [-16, 16];

function bear(u: string, wears: readonly Part[]): string {
  const has = (part: Part) => wears.includes(part);
  const [coat, jacket, shirt] = [has("coat"), has("jacket"), has("shirt")];
  const fur = `url(#${u}f)`;
  const ears = [-1, 1].map((x) => `<g transform="translate(${x * 34} -25)"><circle r="14" fill="${fur}"/><circle cx="${-x * 1.5}" cy="2" r="8" fill="#e9bf92"/></g>`).join("");
  const body = `<path d="${BODY}" fill="url(#${u}${coat ? "c" : jacket ? "y" : "t"})"/>${coat ? `<path d="M0 50V122" stroke="#1d3158" stroke-width="1.6"/><path d="M-66 96Q0 106 66 96M-62 74Q0 84 62 74" stroke="#1d3158" stroke-width="1" fill="none" opacity=".45"/>${[80, 100].map((y) => `<path d="M-10 ${y}h20" stroke="#e8d3ae" stroke-width="1.8"/><rect x="-10" y="${y - 3}" width="9" height="6" rx="3" fill="#b27a42"/><circle cx="9" cy="${y}" r="2.6" fill="#e8d3ae"/>`).join("")}`
    : jacket ? `<path d="M0 50V122" stroke="#a87408" stroke-width="1.6"/><path d="M-5 50V122" stroke="#a87408" stroke-width="1" stroke-dasharray="2.5 2.5" fill="none" opacity=".5"/>${[72, 90, 108].map((y) => `<circle cy="${y}" r="3" fill="#fff3c4" stroke="#a87408" stroke-width=".8"/>`).join("")}<path d="M-46 92h24v7h-24z" fill="#dd9d14" stroke="#a87408" stroke-width=".7"/>`
      : `<clipPath id="${u}q"><path d="${BODY}"/></clipPath><g clip-path="url(#${u}q)">${[62, 78, 94, 110].map((y) => `<path d="M-70 ${y + 4}Q0 ${y + 12} 70 ${y + 4}" stroke="#2f8f9b" stroke-width="6" fill="none"/>`).join("")}</g><path d="M-26 42Q0 58 26 42" stroke="#2f8f9b" stroke-width="4" fill="none"/>`}`;
  // The jacket he takes along hangs over his other arm.
  const along = !has("onArm") ? "" : `<path d="M-60 76Q-45 65-23 72Q-14 76-15 86L-20 122H-72Q-72 90-60 76z" fill="url(#${u}c)"/><path d="M-58 82Q-40 74-20 82M-52 122Q-50 98-47 86M-34 122Q-32 98-32 86" stroke="#1d3158" stroke-width="1.4" fill="none" opacity=".6"/><path d="M-66 92Q-58 70-36 70" stroke="${fur}" stroke-width="13" stroke-linecap="round" fill="none"/>`;
  const paw = `<circle cx="76" cy="28" r="14" fill="${fur}"/><ellipse cx="76" cy="30" rx="6" ry="5" fill="#8f5a33" opacity=".55"/>${[-7, 0, 7].map((x) => `<circle cx="${76 + x}" cy="${20 + Math.abs(x) * 0.25}" r="2.4" fill="#8f5a33" opacity=".55"/>`).join("")}${shirt ? "" : `<path d="M64 42Q76 48 88.5 41" stroke="${jacket ? "#a87408" : "#1d3158"}" stroke-width="2" fill="none"/>`}`;
  const mitten = '<path d="M64 36Q58 6 76 4Q94 6 89 36z" fill="#c8434b"/><path d="M66 27Q54 24 56 14Q61 7 67 15z" fill="#c8434b"/><path d="M72 18l4-4 4 4-4 4z" fill="#fff" opacity=".9"/><rect x="61" y="32" width="31" height="11" rx="5.5" fill="#f4ede0"/>';
  const arm = `${jacket ? '<path d="M66.8 73.2Q77.3 60.8 76 40" stroke="#b9810c" stroke-width="27.5" fill="none" opacity=".55"/>' : coat ? '<path d="M66.8 73.2Q77.3 60.8 76 40" stroke="#1d3158" stroke-width="27" fill="none" opacity=".5"/>' : ""}<path d="${shirt ? "M66.8 73.2Q77.3 60.8 76 40" : "M52 84Q78 72 76 40"}" stroke="${shirt ? "#c98d58" : coat ? "#33538f" : "#efb422"}" stroke-width="25" stroke-linecap="${shirt ? "butt" : "round"}" fill="none"/>${shirt ? '<path d="M50 85Q63.7 78.6 69.7 69.2" stroke="#eef1f6" stroke-width="31" fill="none"/><path d="M55.3 63.5L81 79.9" stroke="#2f8f9b" stroke-width="4"/>' : ""}${has("mittens") ? mitten : paw}`;
  const face = `<ellipse rx="42" ry="38" fill="${fur}"/><ellipse cy="15" rx="19" ry="15" fill="#f0cfa6"/><path d="M-7 5Q0 1 7 5Q8 11 0 14.5Q-8 11-7 5z" fill="#3a2417"/><ellipse cx="-2" cy="6" rx="2.2" ry="1.2" fill="#fff" opacity=".5"/><path d="M0 14V18M-7 19.5Q-3.5 23.5 0 18Q3.5 23.5 7 19.5" stroke="#3a2417" stroke-width="1.7" stroke-linecap="round" fill="none"/><ellipse cx="-27" cy="11" rx="6.5" ry="4.5" fill="#e8826a" opacity=".45"/><ellipse cx="27" cy="11" rx="6.5" ry="4.5" fill="#e8826a" opacity=".45"/>${has("sunHat") ? "" : EYES.map((x) => `<circle cx="${x}" cy="-3" r="4.3" fill="#2b1a10"/><circle cx="${x + 1.4}" cy="-4.6" r="1.5" fill="#fff"/>`).join("")}`;
  if (jacket) return `<path d="M-54 30Q-62-58 0-60Q62-58 54 30Q44 60 0 60Q-44 60-54 30z" fill="url(#${u}y)"/><path d="M-46 22Q-52-48 0-49Q52-48 46 22Q30 50 0 50Q-30 50-46 22z" fill="#8a5a05"/>${body}<g transform="translate(0 3) scale(.96)">${face}</g><path d="M-37 41Q-60 12-47-19Q-34-51 0-51Q34-51 47-19Q60 12 37 41Q55 6 40-17Q27-38 0-38Q-27-38-40-17Q-55 6-37 41z" fill="url(#${u}y)"/><path d="M-38 32Q-50 4-38-16Q-26-36.5 0-36.5Q26-36.5 38-16Q50 4 38 32" stroke="#a87408" stroke-width="1.2" fill="none" opacity=".7"/><path d="M-37 40Q0 60 37 40Q30 58 0 60Q-30 58-37 40z" fill="#ffd34e"/><path d="M-13 53v20M13 53v16" stroke="#fff8dc" stroke-width="2.6" stroke-linecap="round"/><circle cx="-13" cy="75" r="3" fill="#fff8dc"/><circle cx="13" cy="71" r="3" fill="#fff8dc"/>${[[-30, -44], [-12, -54], [17, -52], [36, -36], [-48, 62], [30, 74], [-40, 80]].map(([x, y]) => `<path d="M${x} ${y! - 4}q4 5 0 7q-4-2 0-7z" fill="#e8f4ff" opacity=".9"/>`).join("")}${arm}`;
  const scarf = !has("scarf") ? "" : `<path d="M-28 50L-29 102H-8L-7 52z" fill="#a8323c"/><path d="M-28.6 84h20.3v5h-20.3zM-28.9 93h20.5v5h-20.5z" fill="#f4ede0"/>${count(6, (i) => `<path d="M${N(-27 + i * 3.4)} 101l-.8 8" stroke="#c8434b" stroke-width="2.2" stroke-linecap="round"/>`).join("")}<path d="M-45 26Q-49 50-31 58Q0 70 31 58Q49 50 45 26z" fill="url(#${u}s)"/><path d="M-46 38Q0 70 46 38" stroke="#f4ede0" stroke-width="4" fill="none"/><path d="M-41 50Q0 75 41 50" stroke="#7d1f28" stroke-width="1.2" fill="none" opacity=".45"/>`;
  const ribs = count(9, (i) => i - 4).map((i) => `<path d="M${N(i * 8.6)} ${N(-27 + Math.abs(i) ** 1.7 * 0.55)}Q${N(i * 8.2)} -46 ${N(i * 2.4)} -57" stroke="#8c2731" stroke-width="1.3" fill="none" opacity=".7"/>`).join("");
  const cuff = count(13, (i) => i - 6).map((i) => `<path d="M${N(i * 5.7)} ${N(-29 + i * i * 0.27)}l${N(i * 0.12)} 10" stroke="#cbbda8" stroke-width="1.5" stroke-linecap="round"/>`).join("");
  const tuft = count(26, (i) => { const at = (i / 13) * Math.PI; const [x, y] = [Math.cos(at), Math.sin(at)]; return `M${N(x * 6)} ${N(-63 + y * 6)}L${N(x * (11 + (i % 3)))} ${N(-63 + y * (11 + (i % 3)))}`; }).join("");
  const knit = !has("knit") ? "" : `<path d="M-38-20Q-37-58 0-58Q37-58 38-20Q0-38-38-20z" fill="url(#${u}s)"/>${ribs}<path d="M-41-19Q0-41 41-19Q43-13 39-8Q0-29-39-8Q-43-13-41-19z" fill="#f4ede0"/>${cuff}<circle cy="-63" r="10" fill="#f4ede0"/><path d="${tuft}" stroke="#f4ede0" stroke-width="2" stroke-linecap="round"/><path d="M-4-66l3 3M4-68l-2 4M-3-57l3-2M5-60l-3-1" stroke="#cbbda8" stroke-width="1.3" stroke-linecap="round"/>`;
  const sunHat = !has("sunHat") ? "" : `${EYES.map((x) => `<path d="M${x - 13}-10h26q1 18-13 18t-13-18z" fill="#1b2230"/><path d="M${x - 9}-8l7 0-6 11q-3-4-1-11z" fill="#fff" opacity=".28"/>`).join("")}<path d="M-5-8Q0-11 5-8M-29-9L-41-12M29-9L41-12" stroke="#1b2230" stroke-width="2.6" fill="none"/><ellipse cy="-24" rx="62" ry="13" fill="url(#${u}h)"/><path d="M-60-22Q0-4 60-22Q50-11 0-11Q-50-11-60-22z" fill="#a97a34" opacity=".55"/><path d="M-32-26Q-34-62 0-62Q34-62 32-26Q0-18-32-26z" fill="url(#${u}h)"/><path d="M-32.5-37Q0-28 32.5-37L32.5-26Q0-17-32.5-26z" fill="#d95a4a"/>${[0, 1, 2].map((i) => `<path d="M${-27 + i * 3} ${-46 - i * 6}Q0 ${-38 - i * 7} ${27 - i * 3} ${-46 - i * 6}" stroke="#a97a34" stroke-width=".9" fill="none" opacity=".55"/>`).join("")}<path d="M-54-25Q0-9 54-25" stroke="#a97a34" stroke-width=".8" fill="none" opacity=".5"/>`;
  return `${ears}${body}${along}${scarf}${face}${knit}${sunHat}${arm}`;
}

const SKIES = { snow: ["#2f4d7e", "#7f9fcb"], rain: ["#33424f", "#66798a"], cool: ["#3a5f8c", "#8fb0cc"], warm: ["#1f6fb0", "#6db4dd"] } as const;

export const dressedbear: LiveStill = (t) => {
  const { watch: w, w: W, h: H } = t.box;
  const a = airOf(t);
  const gone = !t.sample && a.gone;
  const set = t.option("hour");
  const leave = typeof set === "number" ? set : 7;
  // By the air of now: the hours to come are not asked for here.
  const name = t.sample || gone ? "snow" : outfitOf(a, leave > 5 && leave < 20);
  const wears: Outfit = OUTFITS[name];
  const u = artId("bear");
  const [k, bx] = [H / (w ? 172 : 181), W - (w ? 53 : 104)];
  const r = random(812);
  const { scene } = wears;
  const flakes = scene !== "snow" ? "" : count(w ? 18 : 34, () => `<circle cx="${N(r() * W)}" cy="${N(r() * H)}" r="${N(0.8 + r() * 1.5)}" fill="#fff" opacity="${N(0.4 + r() * 0.5)}"/>`).join("");
  const drops = scene !== "rain" ? "" : count(w ? 26 : 52, () => { const [x, y, l] = [r() * (W + 20), r() * (H + 60) - 60, 8 + r() * 8]; return `M${N(x)} ${N(y)}l${N(-l * 0.15)} ${N(l)}`; }).join("");
  const back = scene === "snow" ? `<path d="M0 ${N(H * 0.72)}Q${N(W * 0.3)} ${N(H * 0.58)} ${N(W * 0.6)} ${N(H * 0.7)}T${W} ${N(H * 0.62)}V${H}H0z" fill="#dfe9f6" opacity=".38"/><path d="M0 ${N(H * 0.86)}Q${N(W * 0.4)} ${N(H * 0.74)} ${W} ${N(H * 0.82)}V${H}H0z" fill="#eef4fc" opacity=".5"/>${flakes}`
    : scene === "rain" ? `<path d="${drops}" stroke="#d5e6f7" stroke-opacity=".55" stroke-width="1.2" stroke-linecap="round"/>`
      : `<path d="M0 ${N(H * 0.8)}Q${N(W * 0.35)} ${N(H * 0.68)} ${N(W * 0.7)} ${N(H * 0.78)}T${W} ${N(H * 0.74)}V${H}H0z" fill="${scene === "warm" ? "#e6cd96" : "#b9c4a2"}" opacity=".55"/>`;
  const sun = !(scene === "warm" ? a.kind.is === "sun" || a.kind.is === "part" : scene === "cool" && a.kind.clear) ? "" : `<circle cx="${N(bx - (w ? 42 : 78))}" cy="${N(H * 0.24)}" r="${w ? 30 : 60}" fill="url(#${u}o)"/><circle cx="${N(bx - (w ? 42 : 78))}" cy="${N(H * 0.24)}" r="${w ? 8 : 15}" fill="#fff3c4"/>`;
  const drawn = `<defs>${rad(`${u}f`, [[0, "#d9a06a"], [0.7, "#c1854f"], [1, "#a16a3a"]], 'cx=".42" cy=".34" r=".72"')}${lin(`${u}c`, [[0, "#3f63a6"], [1, "#2a4478"]])}${lin(`${u}s`, [[0, "#d14f56"], [1, "#a8323c"]])}${lin(`${u}y`, [[0, "#ffcb35"], [1, "#e2a012"]])}${lin(`${u}t`, [[0, "#fff"], [1, "#d9dfe8"]])}${lin(`${u}h`, [[0, "#f6dc9f"], [1, "#d6a857"]])}${rad(`${u}o`, [[0, "#fff0b8", 0.9], [1, "#fff0b8", 0]])}${lin(`${u}l`, [[0, "#081426", 0.55], [1, "#081426", 0]], 1, 0)}</defs>${back}<rect width="${N(W * 0.66)}" height="${H}" fill="url(#${u}l)"/>${sun}<g transform="translate(${N(bx)} ${N(H * (w ? 0.47 : 0.455))}) scale(${N(k)})">${bear(u, wears.wears)}</g>`;
  const [first, second] = w ? wears.short : wears.lines;
  // Today until an hour after you leave, then tomorrow.
  const title = t.sample ? "Tomorrow" : a.hour < leave + 1 ? "Today" : "Tomorrow";
  const words = html`<div class="pad"><div class="nm ink">${title}</div><div class="sub ink">${t.sample ? "22° at 7 AM" : `At ${hourWords(leave)}`}</div><div class="end val ink">${first}${second === undefined ? nothing : html`<br>${second}`}</div></div>`;
  return tile(t, gone, html`${down(...SKIES[scene])}${picture(t.box, drawn)}`, words);
};

export const BEAR_STYLES = `
.k-dressedbear .val{white-space:normal;line-height:1.14}.wx .k-dressedbear .val{font-size:15.5px}`;
