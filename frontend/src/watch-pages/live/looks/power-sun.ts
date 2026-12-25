// The sun and the meter: a tree that grows with what the roof made, an old meter
// with a disc, and an orange of ten slices. Boards 16A, 16B and 16F of the mock.

import { type TemplateResult, html, nothing } from "lit";
import { shareOut, type Flow } from "../energy.js";
import { type LiveDraw, type LiveStill, clamp, rail } from "../kit.js";
import { GRID, NOW, SUN, at, called, cls, drums, f, foot, frameOf, hourOf, inside, isEnergy, isLow, names, kw, lg, lowRow, middle, mix, nothingWords, pastDays, pastOf, powerNeed, powerOf, random, readingOf, rg, said, slotsOf, sumOf, svg, todayOf } from "./power-kit.js";

/** The mock's day: what the roof makes and what the house uses, by the hour. */
const MADE = [0, 0, 0, 0, 0, 0, 0, 0, 0.3, 1.3, 2.4, 3.2, 3.5, 3.1, 2.1, 1, 0.1, 0, 0, 0, 0, 0, 0, 0];
export const USED = [0.3, 0.3, 0.3, 0.3, 0.3, 0.4, 0.7, 1.5, 1.2, 0.6, 0.5, 0.5, 0.7, 0.6, 0.5, 0.5, 0.8, 1.6, 2.6, 2.2, 1.7, 1.4, 1.4, 1.4];
const upTo = (list: readonly number[], hour: number): number => {
  let sum = 0;
  for (let i = 0; i < Math.floor(hour); i++) sum += (at(list, i) + at(list, i + 1)) / 2;
  const i = Math.floor(hour);
  return sum + (hour - i) * at(list, hour);
};
/** A rail lit where there was a lot. */
const track = (list: readonly (number | undefined)[], color: string): string => {
  const most = Math.max(0.1, ...list.map((v) => v ?? 0));
  return `linear-gradient(90deg,${list.map((v) => `color-mix(in srgb,${color} ${Math.round(((v ?? 0) / most) * 98)}%,#ffffff30)`).join(",")})`;
};

// ── the sun tree ─────────────────────────────────────────────────────────

type Leaf = readonly [x: number, y: number, turn: number, size: number, order: number];
const TREE = (() => {
  const r = random(77);
  const branches: number[][] = [];
  const leaves: Leaf[] = [];
  const grow = (x: number, y: number, lean: number, length: number, deep: number, width: number): void => {
    const bend = (r() - 0.5) * 0.35;
    const [x1, y1] = [x + Math.sin(lean + bend) * length * 0.5, y - Math.cos(lean + bend) * length * 0.5];
    const [x2, y2] = [x + Math.sin(lean) * length, y - Math.cos(lean) * length];
    branches.push([x, y, x1, y1, x2, y2, width]);
    if (deep >= 3) for (let i = 0; i < (deep > 4 ? 4 : deep > 3 ? 2 : 1); i++) {
      const q = r() * 6.283;
      const m = 0.02 + r() * 0.045;
      leaves.push([x2 + Math.cos(q) * m, y2 + Math.sin(q) * m, Math.round(q * 57.3 + (r() - 0.5) * 70), 0.75 + r() * 0.5, r()]);
    }
    if (deep > 4) return;
    const n = deep <= 1 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const spread = deep < 1 ? 0.62 : 0.5;
      const k = n === 3 ? i - 1 : i ? 0.62 : -0.62;
      grow(x2, y2, lean * 0.86 + k * spread + (r() - 0.5) * 0.22, length * (0.7 + r() * 0.12) * (deep < 1 ? 0.86 : 1) * (k === 0 ? 1.05 : 1), deep + 1, width * 0.63);
    }
  };
  grow(0, 0, 0.02, 0.27, 0, 0.052);
  const top = Math.min(...leaves.map((one) => one[1]));
  leaves.sort((a, b) => a[4] + (a[1] / top) * 0.5 - (b[4] + (b[1] / top) * 0.5));
  return { branches, leaves, top };
})();
const SKIES: readonly (readonly [hour: number, high: string, low: string])[] = [
  [0, "#0d1530", "#26305a"], [6.4, "#141f45", "#3c4678"], [7.6, "#3d5288", "#e39b73"], [9.5, "#3d82c4", "#b5d8ec"], [14.5, "#3d82c4", "#b9d9ea"],
  [16.2, "#4a5e9c", "#f0a06a"], [17.5, "#232c5c", "#7a5a80"], [19, "#0f1735", "#2a3460"], [24, "#0d1530", "#26305a"],
];
const skyAt = (hour: number): [string, string] => {
  let i = 0;
  while (i < SKIES.length - 2 && SKIES[i + 1]![0] < hour) i++;
  const [a, b] = [SKIES[i]!, SKIES[i + 1]!];
  const t = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
};
const STARS = [[0.1, 0.1], [0.23, 0.24], [0.83, 0.08], [0.92, 0.27], [0.07, 0.42], [0.68, 0.05], [0.95, 0.5]] as const;
const GREENS = ["#5fae45", "#7cc552", "#4b9440", "#96d160"];

/** The hour of the mock's sky for one of the home: its 7:30 and 17:00 are when
 * the sun rises and sets there. Without a sun 6 AM to 8 PM is day. */
export function skyHour(hour: number, rises = 6, sets = 20): number {
  if (!(sets > rises + 1)) return hour;
  const steps = [[0, 0], [rises, 7.5], [sets, 17], [24, 24]] as const;
  const i = hour < rises ? 0 : hour < sets ? 1 : 2;
  const [a, b] = [steps[i]!, steps[i + 1]!];
  return a[1] + ((hour - a[0]) / Math.max(0.01, b[0] - a[0])) * (b[1] - a[1]);
}
const clockOf = (raw: unknown): number | undefined => {
  const time = new Date(typeof raw === "string" ? raw : "");
  return Number.isFinite(time.getTime()) ? time.getHours() + time.getMinutes() / 60 : undefined;
};

/** What the roof made today, or where nobody can say it what it gives now. */
interface Sun { off: boolean; value: string; unit: string; line: string; words: string; share: number; rail: string | undefined }
function sunOf(t: LiveDraw, hour: number): Sun {
  if (t.sample) return { off: false, value: "17.0", unit: "kWh", line: "From the sun today", words: "Sun today", share: 17 / 26, rail: track(MADE.slice(0, 22), SUN) };
  const past = pastOf(t);
  const slots = slotsOf(past, [...(past?.keys() ?? [])]);
  const meters = t.entity === undefined ? t.role("solar").filter(isEnergy) : [t.entity];
  const days = meters.map((one) => todayOf(one)).filter((one) => one !== undefined);
  const kwh = sumOf(slots) ?? (days.length === 0 ? undefined : days.reduce((a, b) => a + b, 0));
  // A full tree is the best day of the year, as in the app (LiveSunTree.swift);
  // until that is known it has the leaves of a plain good day at this hour.
  const plain = 0.65 * clamp(upTo(MADE, hour) / upTo(MADE, NOW), 0, 1);
  const line = slots === undefined ? undefined : track(slots, SUN);
  const year = kwh === undefined ? [] : (pastDays(t, [...(powerNeed(t)?.ids ?? [])], 365) ?? []).slice(0, -1).filter((v) => v !== undefined);
  const best = Math.max(0, ...year);
  const full = year.length === 0 ? undefined : year.length < 7 ? Math.max(5, best, kwh!) : Math.max(0.1, best);
  const base = { off: false, rail: line };
  if (kwh !== undefined) return { ...base, value: kwh.toFixed(kwh < 99.95 ? 1 : 0), unit: "kWh", line: called(t, "From the sun today"), words: "Sun today", share: kwh <= 0 ? 0 : Math.max(0.04, full === undefined ? plain : clamp(kwh / full, 0, 1)) };
  const power = t.entity === undefined ? powerOf(t, "solar") : undefined;
  if (power !== undefined) return { ...base, value: kw(Math.max(0, power)), unit: "kW", line: called(t, "From the sun now"), words: "Sun now", share: Math.max(0.04, plain) };
  // A meter that counts for ever says nothing of today by itself.
  const reading = readingOf(t.entity);
  if (reading !== undefined) return { ...base, value: "", unit: "", line: called(t, "From the sun today"), words: "Sun today", share: Math.max(0.04, plain) };
  return { ...base, off: true, value: "", unit: "", line: nothingWords(t), words: nothingWords(t), share: 0 };
}

export const suntree: LiveStill = (t) => {
  const real = hourOf(t);
  const sun = t.state("sun.sun");
  const hour = t.sample ? NOW : skyHour(real, clockOf(sun?.attributes?.next_rising), clockOf(sun?.attributes?.next_setting));
  const s = sunOf(t, hour);
  const value = s.off ? s.words : s.value === "" ? "" : `${s.value} ${s.unit}`;
  if (isLow(t)) return lowRow(t, "tree.fill", value === "" ? t.name : names(t, s.off ? "Sun today" : s.words), value === "" ? s.words : value, s.off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const [c1, c2] = skyAt(hour);
  const day = clamp(at(MADE, hour) / 1.7, 0, 1);
  const gy = H - (w ? 36 : 73);
  const S = Math.min((gy - (w ? 12 : 16)) / -(TREE.top - 0.02), W * 0.98);
  const cx = W * (W > H * 1.4 ? 0.66 : 0.5);
  const trunk = TREE.branches[0]!;
  const tx = (y: number) => { const q = y / -trunk[5]!; return (2 * q * (1 - q) * trunk[2]! + q * q * trunk[4]!) * S; };
  const size = S * (w ? 0.05 : 0.038);
  const leaves = TREE.leaves.filter((_, i) => i % (w ? 2 : 1) === 0);
  const n = Math.round(leaves.length * clamp(s.share, 0, 1));
  const sx = (hour - 7.4) / 9.2;
  const sunY = gy - Math.sin(clamp(sx, 0, 1) * Math.PI) * (gy - 26) * 0.92 - 6;
  const bark = mix("#33292a", "#5b4131", day * 0.8 + 0.2);
  const dark = f(0.75 * (1 - clamp(day * 3 + (hour > 17 || hour < 7 ? 0 : 1), 0, 1)), 2);
  const wide = w && !b.small && W > 150;
  const sub = (style: string) => (s.line === "" ? nothing : said("sub", s.line, wide ? W * 0.5 : inside(b) * (W > H * 1.4 ? 0.5 : 1), b, style, " ink"));
  const number = html`${s.value}<small> ${s.unit}</small>`;
  const words: TemplateResult = s.off ? foot(b, s.words, "", w ? "" : "padding-bottom:14px")
    : s.value === "" ? foot(b, [s.line, s.words], "", `padding-bottom:${w ? 14 : 21}px`)
    : wide ? html`<div class="pad" style="padding-bottom:15px"><div class="end val ink">${number}</div>${said("sub", s.words, W * 0.5, b, "", " ink")}</div>`
    : w ? foot(b, `${s.value} ${s.unit}`, "", "padding-bottom:14px")
    : html`<div class="pad" style="padding-bottom:21px"><div class="end val ink">${number}</div>${W < 150 ? nothing : sub("margin-top:2px")}</div>`;
  return { cls: cls(b, s.off), body: html`${svg(b, `<defs>${lg(id + "s", [[0, c1], [1, c2]])}${lg(id + "g", [[0, mix("#1f4030", "#6da04c", day)], [1, mix("#0d1c17", "#2f5a30", day)]])}${rg(id + "u", [[0, "#fff6d8", 1], [0.24, "#ffd978", 1], [0.3, "#ffcf62", 0.45], [1, "#ffcf62", 0]])}</defs><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}s)"/>
<g fill="#fff" opacity="${dark}">${STARS.map(([x, y], i) => `<circle cx="${f(x * W)}" cy="${f(y * H)}" r="${i % 3 ? 0.8 : 1.2}"/>`).join("")}</g>${sx > 0 && sx < 1 ? `<circle cx="${f(W * (0.06 + 0.88 * sx))}" cy="${f(sunY)}" r="${w ? 24 : 38}" fill="url(#${id}u)"/>` : ""}
<path d="M0 ${f(gy + 4)}Q${f(W * 0.5)} ${f(gy - 9)} ${f(W)} ${f(gy + 6)}V${f(H)}H0Z" fill="url(#${id}g)"/>
<g fill="none" stroke="${bark}" stroke-linecap="round" transform="translate(${f(cx)} ${f(gy + 1)})">${TREE.branches.map((q, j) => `<path d="M${f(q[0]! * S)} ${f(q[1]! * S)}Q${f(q[2]! * S)} ${f(q[3]! * S)} ${f(q[4]! * S)} ${f(q[5]! * S)}" stroke-width="${f(Math.max(0.7, q[6]! * S))}"${j ? "" : ' stroke-linecap="butt"'}/>`).join("")}
<path d="M${f(-S * 0.085)} ${f(S * 0.016)}C${f(-S * 0.04)} ${f(S * 0.004)} ${f(tx(0.045) - S * 0.029)} ${f(-S * 0.03)} ${f(tx(0.13) - S * 0.026)} ${f(-S * 0.13)}H${f(tx(0.13) + S * 0.026)}C${f(tx(0.045) + S * 0.03)} ${f(-S * 0.03)} ${f(S * 0.045)} ${f(S * 0.004)} ${f(S * 0.095)} ${f(S * 0.016)}Q0 ${f(S * 0.034)} ${f(-S * 0.085)} ${f(S * 0.016)}Z" fill="${bark}" stroke="none"/></g>
<g transform="translate(${f(cx)} ${f(gy + 1)})">${leaves.slice(0, n).map((leaf, i) => `<path d="M0 0Q.5 -.5 1.25 0Q.5 .5 0 0" fill="${mix("#1c3a38", GREENS[i % 4]!, 0.68 + 0.32 * day)}" transform="translate(${f(leaf[0] * S)} ${f(leaf[1] * S)}) rotate(${leaf[2]}) scale(${f(leaf[3] * size * (i === n - 1 ? 1 : 1.25), 2)})"/>`).join("")}</g>`)}${s.off ? nothing : rail(1, s.rail)}${words}` };
};

// ── the old meter ────────────────────────────────────────────────────────

/** What comes from the grid now, less than nothing while the home sells; the
 * last whole hour where nobody says the power. */
interface Meter { off: boolean; net: number; hour: boolean; count: number | undefined; quiet: string }
function meterOf(t: LiveDraw): Meter {
  if (t.sample) return { off: false, net: 1.4, hour: false, count: 4817.36, quiet: "" };
  const own = t.entity === undefined ? undefined : powerOf({ ...t, role: () => [t.entity!] }, "grid");
  const power = t.entity === undefined ? powerOf(t, "grid") : own;
  const count = t.role("meter").map(readingOf).filter((one) => one !== undefined);
  const s = t.energy?.settings;
  const past = pastOf(t);
  const [bought, sold] = [slotsOf(past, s?.bought ?? []), slotsOf(past, s?.sold ?? [])];
  const last = Math.max(bought?.length ?? 0, sold?.length ?? 0) - 2;
  const hour = power !== undefined || last < 0 || (bought?.[last] === undefined && sold?.[last] === undefined) ? undefined : (bought?.[last] ?? 0) - (sold?.[last] ?? 0);
  const net = power ?? hour;
  return { off: net === undefined, net: net ?? 0, hour: hour !== undefined, count: count.length === 0 ? undefined : count.reduce((a, v) => a + v, 0), quiet: nothingWords(t) };
}

export const spinningmeter: LiveStill = (t) => {
  const s = meterOf(t);
  const sells = s.net < -0.05;
  const unit = s.hour ? "kWh" : "kW";
  const much = `${kw(Math.abs(s.net))} ${unit}`;
  if (isLow(t)) return lowRow(t, "bolt.fill", s.hour ? (sells ? "Sold last hour" : "Last hour") : names(t, sells ? "House sells" : "House uses"), s.off ? s.quiet : much, s.off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const R = Math.min((W - (w ? 14 : 24)) / 2, (H - (w ? 31 : 53) - (w ? 9 : 14)) / 2);
  const [cx, cy, k] = [W / 2, (w ? 6 : 11) + R, R / 76];
  const [dw, dh, z] = [Math.round(17 * k), Math.round(24 * k), Math.max(w ? 11 : 13, Math.round(16 * k))];
  const rolls = w ? 5 : 6;
  // With no total the disc stands in the middle.
  const has = s.count !== undefined || s.off;
  const sy = has ? cy + R * 0.3 : cy;
  const rx = R * 0.6;
  const ticks = Array.from({ length: 48 }, (_, i) => `<path d="M${f(rx * 0.955)} 0H${f(rx)}" transform="rotate(${i * 7.5})" stroke="#40444c" stroke-width="${i % 4 ? 1 : 2}"/>`).join("");
  const window = `x="${f(cx - R * 0.69)}" y="${f(sy - R * 0.235)}" width="${f(R * 1.38)}" height="${f(R * 0.47)}" rx="${f(5 * k)}"`;
  const digits = (s.count ?? 0).toFixed(w ? 1 : 2).replace(/\D/g, "").padStart(rolls, "0").slice(-rolls);
  const alone = w || W < 150;
  return { cls: cls(b, s.off), body: html`${svg(b, `<defs>${lg(id + "z", [[0, "#d5d8dd"], [0.45, "#7c8088"], [1, "#3b3e45"]], 'x2=".7" y2="1"')}${rg(id + "p", [[0, "#eeeadf"], [0.75, "#d9d4c6"], [1, "#a49f92"]], 'cx=".5" cy=".38" r=".68"')}${lg(id + "d", [[0, "#8d939d"], [0.35, "#f3f5f8"], [0.6, "#b3b8c1"], [1, "#777d88"]], 'x2="1" y2=".25"')}<clipPath id="${id}c"><rect ${window}/></clipPath></defs>
<circle cx="${f(cx)}" cy="${f(cy + 2)}" r="${f(R + 1)}" fill="#000" opacity=".4"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="url(#${id}z)"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.93)}" fill="#25272c"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R * 0.905)}" fill="url(#${id}p)"/>
<g clip-path="url(#${id}c)"><rect x="0" y="${f(sy - R * 0.3)}" width="${f(W)}" height="${f(R * 0.7)}" fill="#16171b"/><g transform="translate(${f(cx)} ${f(sy + R * 0.045)}) scale(1 .2)"><circle r="${f(rx)}" fill="#5d626c"/></g><g transform="translate(${f(cx)} ${f(sy)}) scale(1 .2)"><circle r="${f(rx)}" fill="url(#${id}d)"/>${ticks}<path d="M${f(rx * 0.6)} 0A${f(rx * 0.6)} ${f(rx * 0.6)} 0 0 1 ${f(rx * 0.6 * Math.cos(0.4))} ${f(rx * 0.6 * Math.sin(0.4))}L${f(rx * Math.cos(0.4))} ${f(rx * Math.sin(0.4))}A${f(rx)} ${f(rx)} 0 0 0 ${f(rx)} 0Z" fill="#c23a2c" transform="rotate(${s.off ? 0 : 38})"/><circle r="${f(rx * 0.09)}" fill="#3a3d44"/></g><path d="M${f(cx)} ${f(sy - R * 0.3)}V${f(sy)}" stroke="#a6abb4" stroke-width="${f(4 * k)}"/></g>
<rect ${window} fill="none" stroke="#8d8878" stroke-width="1.2"/>${w || !has ? "" : `<text x="${f(cx)}" y="${f(cy + R * 0.755)}" text-anchor="middle" font-size="12" font-weight="600" fill="#5d584b">kWh</text>`}`)}${has ? html`<div style=${s.off ? "opacity:.4" : ""}>${drums(digits, cx - (rolls * (dw + 1) + 3) / 2, cy - R * 0.56, dw, dh, z, w ? 1 : 2)}</div>` : nothing}${svg(b, `<defs>${lg(id + "g", [[0, "#fff", 0.42], [1, "#fff", 0]], 'x2=".45" y2="1"')}</defs><path d="M${f(cx - R * 0.8)} ${f(cy - R * 0.1)}A${f(R * 0.81)} ${f(R * 0.81)} 0 0 1 ${f(cx + R * 0.3)} ${f(cy - R * 0.75)}A${f(R * 1.1)} ${f(R * 1.1)} 0 0 0 ${f(cx - R * 0.8)} ${f(cy - R * 0.1)}Z" fill="url(#${id}g)"/>`)}
    ${s.off ? nothing : rail(1, t.sample ? `linear-gradient(90deg,${USED.slice(0, 22).map((v, i) => (MADE[i]! > v ? `color-mix(in srgb,${SUN} 85%,#ffffff30)` : `color-mix(in srgb,${GRID} ${Math.round(20 + v * 28)}%,#ffffff20)`)).join(",")})` : undefined)}
    ${alone || s.off ? middle(b, s.off ? s.quiet : `${sells ? "Sells " : ""}${much}`, "", `padding-bottom:${s.off && w ? 9 : 14}px`, "")
      : html`<div class="pad" style="padding-bottom:20px"><div class="end row" style="justify-content:space-between;align-items:baseline;gap:6px">${said("nm", s.hour ? "Last hour" : sells ? "Selling" : "Now", W * 0.4, b)}<div class="val">${kw(Math.abs(s.net))}<small> ${unit}</small></div></div></div>`}` };
};

// ── the orange ───────────────────────────────────────────────────────────

/** How much of what the house used came from the sun, straight or through the
 * battery, 0 to 1. */
export function sunShare(flows: readonly Flow[]): number {
  const sum = (key: keyof Flow) => flows.reduce((all, one) => all + one[key], 0);
  const into = sum("sb") + sum("gb");
  const used = sum("home");
  // What was in the battery before is counted as the sun's.
  return used <= 0 ? 0 : clamp((sum("sh") + sum("bh") * (into <= 0 ? 1 : sum("sb") / into)) / used, 0, 1);
}

interface Slices { off: boolean; share: number; words: string; line: string; short: string }
function orangeOf(t: LiveDraw): Slices {
  const good = (share: number, line: string) => ({ off: false, share, words: `${Math.round(share * 100)}%`, line, short: `${Math.round(share * 100)}% sun` });
  if (t.sample) return good(0.63, "from the sun");
  const quiet = (words: string) => ({ off: true, share: 0, words, line: "", short: words });
  const s = t.energy?.settings;
  if (s && s.sun.length === 0 && !t.picked("solar") && t.role("solar").length === 0) return quiet("Needs solar");
  const past = pastOf(t);
  if (s && past !== undefined) {
    const lists = [s.sun, s.fromBattery, s.toBattery, s.bought, s.sold].map((ids) => slotsOf(past, ids));
    const count = Math.max(0, ...lists.map((one) => one?.length ?? 0));
    if (count > 0) {
      const flows = Array.from({ length: count }, (_, i) => shareOut(...(lists.map((one) => one?.[i] ?? 0) as [number, number, number, number, number])));
      return good(sunShare(flows), "from the sun");
    }
  }
  // Sensors of power say how it is now, not the day.
  const [sun, battery, grid] = [powerOf(t, "solar"), powerOf(t, "battery"), powerOf(t, "grid")];
  if (sun === undefined || (grid === undefined && battery === undefined)) return quiet(nothingWords(t));
  return good(sunShare([shareOut(sun, battery ?? 0, -(battery ?? 0), grid ?? 0, -(grid ?? 0))]), "sun now");
}

export const sunorange: LiveStill = (t) => {
  const s = orangeOf(t);
  if (isLow(t)) return lowRow(t, "sun.max.fill", names(t, s.line === "sun now" ? "Sun now" : "From the sun"), s.words === "" ? "" : s.words, s.off);
  const b = frameOf(t);
  const { W, H, w, id } = b;
  const R = Math.min(W / 2 - (w ? 9 : 12), (H - (w ? 30 : 56)) / 2 - (w ? 4 : 6));
  const [cx, cy, n, r1, r0] = [W / 2, Math.max((w ? 7 : 12) + R, (H - (w ? 27 : 50)) / 2 + (w ? 1 : 3)), 10, R * 0.8, R * 0.1];
  const a = Math.PI / n - (R * 0.028) / r1;
  const P = (q: number, turn: number) => `${f(q * Math.sin(turn), 2)} ${f(-q * Math.cos(turn), 2)}`;
  const c = R * 0.075;
  const slice = `M${P(r0 + 1, 0)}L${P(r1 - c * 1.6, -a * 0.93)}Q${P(r1, -a)} ${P(r1, -a * 0.72)}A${f(r1)} ${f(r1)} 0 0 1 ${P(r1, a * 0.72)}Q${P(r1, a)} ${P(r1 - c * 1.6, a * 0.93)}Z`;
  const seeds = `<path d="M0 ${f(-r1 * 0.4)}V${f(-r1 * 0.62)}M${f(-r1 * 0.1)} ${f(-r1 * 0.6)}L${f(-r1 * 0.15)} ${f(-r1 * 0.84)}M${f(r1 * 0.1)} ${f(-r1 * 0.58)}L${f(r1 * 0.15)} ${f(-r1 * 0.8)}M0 ${f(-r1 * 0.74)}V${f(-r1 * 0.9)}" stroke="#fff0c0" stroke-width="${w ? 0.7 : 1}" stroke-linecap="round" opacity=".5"/>`;
  let slices = "";
  for (let i = 0; i < n; i++) {
    const full = clamp(s.share * n - i, 0, 1);
    slices += `<g transform="rotate(${(i + 0.5) * 36})"><path d="${slice}" fill="#0d0b0a" opacity=".62"/>${full > 0.03 ? `<g clip-path="url(#${id}q)"><circle r="${f(r1 + 2)}" fill="url(#${id}j)" opacity="${full < 1 ? f(0.12 + full * 0.6, 2) : 1}"/>${full < 1 ? "" : seeds}</g>` : ""}</g>`;
  }
  return { cls: cls(b, false), body: html`${svg(b, `<defs>${rg(id + "j", [[0, "#ffd36b"], [0.45, "#ffab33"], [1, "#f77f14"]], `cx="0" cy="0" r="${f(r1)}" gradientUnits="userSpaceOnUse"`)}${rg(id + "r", [[0, "#ffb347"], [0.86, "#f58a1c"], [1, "#c95f0a"]], 'cx=".42" cy=".38" r=".66"')}<clipPath id="${id}q"><path d="${slice}"/></clipPath></defs><ellipse cx="${f(cx)}" cy="${f(cy + R * 0.98)}" rx="${f(R * 0.7)}" ry="${f(R * 0.07)}" fill="#000" opacity=".35"/>
<g transform="translate(${f(cx)} ${f(cy)})" opacity="${s.off ? 0.35 : 1}"><circle r="${f(R)}" fill="url(#${id}r)"/><circle r="${f(R * 0.915)}" fill="#fbe6c0"/>${slices}<circle r="${f(R * 0.07)}" fill="#fbe6c0"/></g>`)}${w ? middle(b, [s.short, s.words], "", "padding-bottom:7px", "") : middle(b, s.words, s.line, "", "")}` };
};

