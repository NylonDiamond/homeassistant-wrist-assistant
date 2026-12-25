// The stills of the new looks of a sensor: a crack of light, the fridge that
// nobody shuts, and the cat's own door. See doors.ts.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import type { LiveEntity } from "../../live-tiles.js";
import { spanWords } from "../around.js";
import { fitting, sentence, textOf } from "../art.js";
import { wordsWidth } from "../fit.js";
import { type LiveDraw, type LiveStill, artId, isGone } from "../kit.js";
import { ageWords, listOf, plainName, sinceWords } from "../words.js";
import { BAD, NO_ANSWER, OPEN, SOFT, ajarIn, called, ci, dk, drawing, el, f, glyph, goneCls, gr, hinge, ln, lt, mix, pan, po, rad, rc, rg, sizes, words } from "./doors-kit.js";

// ── a crack of light ─────────────────────────────────────────────────────

const lightcrack: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = ajarIn(t, 4);
  const i = artId("cr");
  const k = s.open ? 1 : 0;
  const cx = b.w / 2;
  // The door ends over the words.
  const Dw = Math.min(b.w * 0.42, w ? 20 : 33, (b.h - (w ? 46 : 57)) / (w ? 1.55 : 1.85));
  const Dh = Dw * (w ? 1.65 : 1.85);
  const x = cx - Dw / 2;
  const y = w ? 8 : 12;
  const fy = y + Dh;
  const P = hinge(x + Dw, y, Dw, Dh, rad(k * 66), -1, 0.4);
  const e = P(1, 1)[0];
  let d = rc(0, fy, b.w, b.h - fy, "#ffffff06") + rc(x, y, Dw, Dh, `url(#${i}h)`, 0, `opacity="${k}"`);
  if (s.open) d += po([[x, fy], [e, fy], [e - Dw * 0.5, b.h], [x - Dw * 1.5, b.h]], `url(#${i}l)`) + ci(x + Dw * 0.2, y + Dh / 2, Dw * 1.7, `url(#${i}g)`);
  d += pan(P, 0, 0, 1, 1, mix("#2c2f37", "#3a3026", k)) + pan(P, 0.14, 0.07, 0.86, 0.46, "#ffffff0a") + pan(P, 0.14, 0.54, 0.86, 0.93, "#ffffff0a") + ci(...P(0.88, 0.52), w ? 1.3 : 1.8, mix("#8b8f99", "#ffd58a", k));
  d += `<path d="M${f(x - 2)} ${f(fy)}V${f(y - 2)}H${f(x + Dw + 2)}V${f(fy)}" fill="none" stroke="${mix("#4a4e59", "#ffcf82", k)}" stroke-width="1.6"/>`;
  // Shut, a thin warm line stays under it.
  if (!s.open && !s.gone) d += ln(x, fy, x + Dw, fy, "#ffcf82", 1.2, 'opacity=".55"');
  const defs = gr(`${i}h`, [[0, "#fff0cb"], [1, "#ffbe5c"]]) + gr(`${i}l`, [[0, "#ffd083", 0.75], [1, "#ffd083", 0]]) + rg(`${i}g`, [[0, "#ffca75", 0.4], [1, "#ffca75", 0]]);
  const px = b.w - (w ? 10 : 12);
  const said = s.gone ? NO_ANSWER : !s.open ? "Shut" : s.minutes === undefined ? "Open" : s.minutes < 1 ? "Just now" : ageWords(s.minutes);
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d)}<div class="pad" style=${`padding:${w ? "5px" : "9px 6px"};text-align:center`}><div class="end">${words(w, called(t.name, px, sizes(w)[0]), b.h < 60 ? "" : said, px, s.open ? `color:${OPEN};font-weight:600` : "color:#ffffffa8")}</div></div>` };
};

// ── the fridge ───────────────────────────────────────────────────────────

/** "2:14" for the first hour, then "1 h 5 min". */
const counted = (minutes: number): string => (minutes < 60 ? `${Math.floor(minutes)}:${String(Math.floor((minutes % 1) * 60)).padStart(2, "0")}` : spanWords(minutes));
const FRIDGES: Readonly<Record<string, string>> = { mint: "#a8d5c8", white: "#e8ebee", red: "#c4483d", steel: "#9aa3ad" };

const fridgeajar: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const s = ajarIn(t, 2 + 14.5 / 60);
  const i = artId("fr");
  const k = s.open ? 1 : 0;
  const c = FRIDGES[String(t.option("color"))] ?? FRIDGES.mint!;
  const y = w ? 10 : 14;
  const fh = b.h - y - (w ? 37 : 58);
  // In a short tile all of it is smaller, what is inside too.
  const z = Math.min(w ? 0.66 : 1, fh / 112);
  const fw = (w ? 68 : 62) * z;
  const x = w ? b.w / 2 - fw / 2 - 6 * k : (b.w - fw) / 2 - k * Math.max(0, Math.min((b.w - fw) / 2 - 11, 24 * z));
  const fy = y + fh;
  const sp = y + fh * 0.31;
  const ih = fy - sp - 6 * z;
  const P = hinge(x + fw, sp + 2 * z, fw, ih, rad(-k * 112), -1, 0.26, 0.35);
  let d = rc(0, 0, b.w, b.h, `url(#${i}w)`) + rc(0, fy + 4 * z, b.w, b.h, "#1b1e25") + el(b.w / 2, fy + 5 * z, fw * 0.62, 4 * z, "#000", 'opacity=".4"') + rc(x + 6 * z, fy - 2 * z, 8 * z, 7 * z, "#14161b", 1) + rc(x + fw - 14 * z, fy - 2 * z, 8 * z, 7 * z, "#14161b", 1);
  d += rc(x, y, fw, fh, `url(#${i}b)`, 13 * z);
  if (s.open) {
    const sy = (q: number) => sp + 4 * z + ih * q;
    d += ci(x + fw * 0.3, sp + ih * 0.4, fw * 1.2, `url(#${i}g)`) + rc(x + 4 * z, sp + 4 * z, fw - 8 * z, ih - 5 * z, `url(#${i}i)`, 5 * z) + [0.3, 0.58, 0.8].map((q) => rc(x + 4 * z, sy(q), fw - 8 * z, 1.6 * z, "#9cc3d8")).join("");
    // What is inside is a drawing, always the same.
    d += rc(x + 10 * z, sy(0.3) - 17 * z, 8 * z, 17 * z, "#ffffff", 1.5 * z) + rc(x + 10 * z, sy(0.3) - 10 * z, 8 * z, 5 * z, "#5a9be0") + rc(x + 11.5 * z, sy(0.3) - 19 * z, 5 * z, 3 * z, "#5a9be0", 1) + rc(x + 22 * z, sy(0.3) - 9 * z, 11 * z, 9 * z, "#e2574c", 2 * z) + rc(x + 22 * z, sy(0.3) - 10 * z, 11 * z, 2.5 * z, "#fff", 1) + rc(x + 37 * z, sy(0.3) - 14 * z, 6 * z, 14 * z, "#7fae4a", 2.5 * z);
    d += [0, 1, 2, 3].map((j) => el(x + (13 + j * 6) * z, sy(0.58) - 3.5 * z, 2.7 * z, 3.5 * z, j % 2 === 1 ? "#f4e3cd" : "#e7c9a6")).join("") + `<path d="M${f(x + 38 * z)} ${f(sy(0.58))}v${f(-5 * z)}l${f(14 * z)} ${f(-4 * z)}v${f(9 * z)}z" fill="#f7c948"/>` + ci(x + 14 * z, sy(0.8) - 4.5 * z, 4.5 * z, "#e2574c") + ci(x + 24 * z, sy(0.8) - 4.5 * z, 4.5 * z, "#f08a3c") + ci(x + 34 * z, sy(0.8) - 4.5 * z, 4.5 * z, "#8fbf4d");
    // The big door, seen from inside.
    d += pan(P, 0, 0, 1, 1, "#dbe8ec", `stroke="#dbe8ec" stroke-width="${f(3 * z)}" stroke-linejoin="round"`);
    for (const [q, fill] of [[0.3, "#5a9be0"], [0.56, "#7fae4a"], [0.84, "#f08a3c"]] as const) d += pan(P, 0.1, q - 0.13, 0.5, q, fill) + pan(P, 0.04, q - 0.05, 0.96, q, "#a9c0ca");
    d += pan(P, 0.96, -0.01, 1.05, 1.01, c);
  } else {
    d += rc(x, sp - z, fw, 2.2 * z, dk(c, 0.45));
    const [h1, h2] = [P(0.86, 0.08), P(0.86, 0.36)];
    d += ln(h1[0], h1[1], h2[0], h2[1], "#ffffff", 3.6 * z, 'stroke-linecap="round"') + ln(h1[0] + 1.4 * z, h1[1], h2[0] + 1.4 * z, h2[1], "#7a8c88", z, 'stroke-linecap="round"');
  }
  d += ln(x + fw * 0.14, sp - 17 * z, x + fw * 0.14, sp - 8 * z, "#fff", 3.6 * z, 'stroke-linecap="round"') + rc(x + fw * 0.36, y + 9 * z, fw * 0.28, 2.6 * z, "#ffffff90", 1.3 * z);
  if (s.open) d += rc(x + 2 * z, sp - 1.5 * z, fw - 4 * z, 2.5 * z, dk(c, 0.5)) + po([[x, fy], [x + fw * 0.8, fy], [x + fw * 1.15, b.h], [x - fw * 0.25, b.h]], `url(#${i}l)`);
  const defs = gr(`${i}w`, [[0, "#3a4150"], [1, "#2b303b"]]) + gr(`${i}b`, [[0, lt(c, 0.35)], [0.35, c], [1, dk(c, 0.28)]], 'x2="1" y2=".25"') + gr(`${i}i`, [[0, "#ffffff"], [1, "#cfe9f7"]]) + rg(`${i}g`, [[0, "#dff3ff", 0.55], [1, "#dff3ff", 0]]) + gr(`${i}l`, [[0, "#e3f5ff", 0.42], [1, "#e3f5ff", 0]]);
  const px = b.w - (w ? 18 : 26);
  const clock = s.open && s.minutes !== undefined ? counted(s.minutes) : undefined;
  const line = s.gone ? NO_ANSWER : !s.open ? "Shut" : clock === undefined ? "Open" : `Open ${clock}`;
  // The watch has one line: the clock while it is open, else the name.
  const body = w ? words(w, s.gone ? line : s.open ? clock ?? line : t.name, "", px) : words(w, t.name, line, px, s.open ? `color:${OPEN};font-weight:600` : "");
  return { cls: goneCls(s.gone, "dr3"), body: html`${drawing(b, defs, d)}<div class="pad" style=${`padding:${w ? "7px 9px" : "11px 13px"}`}><div class="end">${body}</div></div>` };
};

// ── the cat's own door ───────────────────────────────────────────────────

export type FlapWay = "both" | "in" | "out" | "shut";
/** Which way a word of a flap lets the cat go; undefined for any other word. */
export function flapWay(words: string): FlapWay | undefined {
  const said = words.toLowerCase().replace(/[_-]+/g, " ").trim();
  if (/\b(locked in|only in|in only|keep in|entry only|inside only)\b/.test(said)) return "in";
  if (/\b(locked out|only out|out only|keep out|exit only)\b/.test(said)) return "out";
  if (/\b(in and out|in out|unlocked|open|both|two way)\b/.test(said)) return "both";
  if (/\b(locked all|locked|closed|shut)\b/.test(said)) return "shut";
  return undefined;
}
const FLAP: Readonly<Record<FlapWay, { icon: string; line: string }>> = {
  both: { icon: "arrow.left.and.right", line: "" }, in: { icon: "chevron.left", line: "Flap: only in" },
  out: { icon: "chevron.right", line: "Flap: only out" }, shut: { icon: "lock.fill", line: "Flap: shut" },
};
/** The stops of the slide, in this order. */
const STOPS = ["both", "in", "shut"] as const;

interface Flap { way: FlapWay; stops: FlapWay[] }
/** The flap, by its list of ways, else by its locks. Undefined when the home
 * cannot say how it is set. */
export function flapOf(all: readonly LiveEntity[]): Flap | undefined {
  for (const one of all.filter((each) => each.entity_id.startsWith("select."))) {
    const way = isGone(one) ? undefined : flapWay(one.state ?? "");
    const has = new Set(listOf(one, "options").map(flapWay));
    if (way !== undefined && has.size > 1) return { way, stops: STOPS.filter((stop) => has.has(stop)) };
  }
  const locks = all.filter((one) => one.entity_id.startsWith("lock.") && !isGone(one));
  if (locks.length === 0) return undefined;
  const kinds = locks.map((one) => [flapWay(plainName(one).replace(/\bunlocked\b/g, "")) ?? "shut", one.state === "locked"] as const);
  const has = new Set<FlapWay>(["both", ...kinds.map(([kind]) => kind)]);
  return { way: kinds.find(([kind, on]) => on && kind === "shut")?.[0] ?? kinds.find(([, on]) => on)?.[0] ?? "both", stops: STOPS.filter((stop) => has.has(stop)) };
}

const PET = /\b(pet|cat|dog|kitty|puppy|presence|location|inside|outside|tracker|sensor)\b/gi;
function petOf(t: LiveDraw): { name: string; out: boolean | undefined; since: string | undefined } {
  const own = String(t.option("name") ?? "").trim();
  if (t.sample) return { name: own || t.own || "Miso", out: true, since: "8:20 PM" };
  const entity = t.entity ?? t.role("pet")[0];
  const full = textOf(entity, "friendly_name") ?? "";
  const bare = full.replace(PET, " ").replace(/\s+/g, " ").trim();
  const state = (entity?.state ?? "").toLowerCase().replace(/_/g, " ");
  const out = isGone(entity) ? undefined : /^(on|home|in|inside|indoors?|true)$/.test(state) ? false : /^(off|not home|away|out|outside|outdoors?|false)$/.test(state) ? true : undefined;
  return { name: own || (bare === "" ? full || t.name : sentence(bare)), out, since: sinceWords(entity) };
}

const catflap: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const pet = petOf(t);
  const flap: Flap | undefined = t.sample ? { way: "both", stops: [...STOPS] } : flapOf(t.role("flap"));
  const i = artId("ct");
  const H = b.h;
  const Z = Math.min(b.w / 175, H / (w ? 118 : 186));
  const fy = H - (w ? 40 : 62);
  const mx = b.w / 2;
  const wt = 13 * Z;
  const fh = 50 * Z;
  const cx = mx + (pet.out === true ? 50 : -47) * Z;
  const cz = 62 * Z;
  let d = rc(0, 0, mx, H, `url(#${i}n)`) + rc(mx, 0, b.w - mx, H, `url(#${i}o)`);
  // Inside a lamp; outside the moon, hills and grass.
  const lx = mx - 54 * Z;
  d += ln(lx, 0, lx, 18 * Z, "#4d3621", 1.5 * Z) + ci(lx, 30 * Z, 52 * Z, `url(#${i}l)`) + `<path d="M${f(lx - 15 * Z)} ${f(31 * Z)}a${f(15 * Z)} ${f(14 * Z)} 0 0 1 ${f(30 * Z)} 0z" fill="#f0b456"/>` + rc(lx - 15 * Z, 31 * Z, 30 * Z, 2 * Z, "#fff0c9");
  for (const [x, y, r] of [[104, 16, 0.8], [122, 38, 0.6], [166, 20, 0.8], [112, 62, 0.6], [160, 58, 0.7]] as const) d += ci(mx + (x - 87.5) * Z, y * Z, r, "#fff", 'opacity=".8"');
  const wide = b.w - mx;
  d += ci(mx + 53 * Z, 34 * Z, 26 * Z, `url(#${i}m)`) + ci(mx + 53 * Z, 34 * Z, 9.5 * Z, "#fbf3dc") + `<path d="M${f(mx)} ${f(fy - 20 * Z)}q${f(wide * 0.27)} ${f(-22 * Z)} ${f(wide * 0.52)} ${f(-6 * Z)}t${f(wide * 0.5)} ${f(-8 * Z)}V${f(fy)}H${f(mx)}z" fill="#223a55"/>`;
  d += rc(0, fy, mx, H - fy, `url(#${i}f)`) + rc(mx, fy, b.w - mx, H - fy, `url(#${i}g)`);
  const blades = Math.max(12, Math.round((wide - wt) / (6.2 * Z)));
  for (let q = 0; q <= blades; q++) {
    const l = (7 + ((q * 5) % 7)) * Z;
    d += `<path d="M${f(mx + wt + (q * (wide - wt)) / blades)} ${f(fy + 1)}q${f(Z)} ${f(-l * 0.6)} ${f((q % 2 === 1 ? 3 : -3) * Z)} ${f(-l)}" stroke="#3d6a5a" stroke-width="${f(1.5 * Z)}" fill="none"/>`;
  }
  // The cat, before the lamp or before the moonlight. None where nobody knows.
  const animal = /\b(dog|puppy)\b/.test(plainName(t.entity ?? t.role("pet")[0])) ? "dog.fill" : "cat.fill";
  const cat = pet.out === undefined ? [] : [
    el(cx, fy + 1.5 * Z, 21 * Z, 3 * Z, "#000", 'opacity=".35"'),
    ...([[1.2 * Z, -Z, pet.out ? "#dfe8ff" : "#ffd58c"], [0, 0, pet.out ? "#11162b" : "#33200f"]] as const).map(([dx, dy, fill]) => facing(cx, pet.out === true, glyph(t, animal, cx + dx, fy - cz * 0.42 + dy, cz, fill))),
  ];
  // The wall, its way through and the flap.
  const shut = flap?.way === "shut";
  const wall = rc(mx - wt / 2, 0, wt, fy - fh, `url(#${i}w)`) + rc(mx - wt / 2 - 3 * Z, fy - fh - 4 * Z, wt + 6 * Z, 5 * Z, "#f4efe4", 2 * Z) + rc(mx - wt / 2 - 1.5 * Z, fy - 2 * Z, wt + 3 * Z, 3 * Z, "#cfc7b6") + rc(mx - 2.2 * Z, fy - fh + 1, 4.4 * Z, fh - 4 * Z, shut ? "#ff7a6b" : "#a9dcee", 2.2 * Z, 'opacity=".92"') + rc(mx - 2.2 * Z, fy - 12 * Z, 4.4 * Z, 8 * Z, "#3b4a58", 2 * Z);
  const yy = (fy - fh) * 0.56;
  const pr = Math.min(w ? 12 : 15, (fy - fh) * 0.5);
  const sign = flap === undefined ? [] : [ci(mx, yy, pr, "#23262d") + ci(mx, yy, pr, "none", 'stroke="#ffffff" stroke-opacity=".35"'), glyph(t, FLAP[flap.way].icon, mx, yy, pr * 1.05, shut ? BAD : "#fff")];
  const defs = gr(`${i}n`, [[0, "#8a5a34"], [1, "#b9824c"]]) + gr(`${i}o`, [[0, "#0f1a38"], [1, "#36507c"]]) + rg(`${i}l`, [[0, "#ffe0a0", 0.75], [1, "#ffd58c", 0]]) + rg(`${i}m`, [[0, "#dce8ff", 0.45], [1, "#dce8ff", 0]]) + gr(`${i}f`, [[0, "#6b4022"], [1, "#33200f"]]) + gr(`${i}g`, [[0, "#1f3f3a"], [1, "#0e1b20"]]) + gr(`${i}w`, [[0, "#e9e2d3"], [1, "#c9c0ad"]], 'x2="1" y2="0"');
  const px = b.w - (w ? 18 : 26);
  const [size] = sizes(w);
  const lost = `Not known where ${pet.name} is`;
  const roomy = wordsWidth(lost, size * 0.9) <= px;
  const title = pet.out === undefined ? (roomy ? lost : "Not known") : fitting(px, size, `${pet.name} is ${pet.out ? "out" : "in"}`, pet.out ? "Out" : "In");
  const since = pet.out === undefined ? (roomy ? "" : `where ${pet.name} is`) : pet.since === undefined ? "" : `Since ${pet.since}`;
  // How the flap is set goes before since when, where it is not open both ways.
  const under = flap !== undefined && flap.way !== "both" && pet.out !== undefined ? FLAP[flap.way].line : since;
  const slides = flap !== undefined && flap.stops.length > 1;
  return {
    cls: "dr3",
    body: html`${drawing(b, defs, d, ...cat, wall, ...sign)}<div class="foot"></div><div class="pad" style=${`padding:${w ? "6px 9px" : "11px 13px"} ${slides ? (w ? 13 : 19) : w ? 7 : 12}px`}><div class="end">${words(w, title, w && pet.out !== undefined ? "" : under, px, `color:${SOFT}`)}</div></div>${slides ? flapRail(flap) : nothing}`,
  };
};
/** The symbol looks to the right: inside, it looks at the lamp. */
const facing = (cx: number, out: boolean, inside: SVGTemplateResult): SVGTemplateResult => (out ? inside : svg`<g transform=${`translate(${f(2 * cx)} 0) scale(-1 1)`}>${inside}</g>`);
/** The line the flap is set on, with a dot for each stop. One set to only out
 * stands at none of them. */
function flapRail(flap: Flap): TemplateResult {
  const last = flap.stops.length - 1;
  const at = flap.stops.indexOf(flap.way);
  return html`<div class="rail">${flap.stops.map((_, j) => html`<b style=${`left:${((j / last) * 100).toFixed(0)}%`}></b>`)}${at < 0 ? nothing : html`<i style=${`left:${((at / last) * 100).toFixed(0)}%`}></i>`}</div>`;
}

export { catflap, fridgeajar, lightcrack };

export const DOORS_SENSOR_STYLES = `
.k-lightcrack,.wx .k-lightcrack,.solid .k-lightcrack{background:linear-gradient(#17181d,#0c0d10)}
.k-catflap .rail b{position:absolute;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#ffffffb0}`;
