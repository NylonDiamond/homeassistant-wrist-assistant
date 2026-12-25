// A weather warning as the headline of the paper, All calm when there is none.
// Board 17L of the mock.

import { html } from "lit";
import { firstFit, sizeFor, wholeWords, wordsWidth } from "../fit.js";
import { type LiveBox, type LiveStill, artId, clamp, isGone } from "../kit.js";
import { hourWords } from "../words.js";
import { type Warning, daysBetween, warningsNow, warningsOf } from "./sky-facts.js";
import { N, count, down, mix, picture, random, smooth, tile } from "./sky-kit.js";

const STRIPS = { 1: "#f5c62f", 2: "#f08a28", 3: "#d8382f" } as const;
const [INK, PAPER] = ["#1d1a16", "#f3ecdc"];
const WINTER = new Set("snow ice icy cold storm wind winds windy blizzard frost freeze freezing gale hurricane tornado thunderstorm winter chill sleet hail squall avalanche sturm schnee schneefall glätte glatteis gewitter orkan böen windböen sturmböen schneeverwehung".split(" "));
/** Snow on a house for snow, ice, cold, storm and wind; another kind has no
 * picture. */
export const isWintry = (title: string): boolean => title.toLowerCase().split(/[^\p{L}]+/u).some((word) => WINTER.has(word));

const when = (at: Date) => `${at.toLocaleDateString(undefined, { weekday: "short" })} ${hourWords(at.getHours() + at.getMinutes() / 60)}`;
/** "Thu 6 PM to Fri 6 AM", then in fewer words. */
export function timesOf({ start, end }: Pick<Warning, "start" | "end">): string[] {
  if (start !== undefined && end !== undefined) return [`${when(start)} to ${daysBetween(start, end) === 0 ? hourWords(end.getHours() + end.getMinutes() / 60) : when(end)}`, when(start)];
  return [start !== undefined ? `From ${when(start)}` : end !== undefined ? `Until ${when(end)}` : "Now"];
}

/** The largest headline of these words in a room, on at most `most` lines; one
 * that is far too long is cut at a whole word. */
export function headline(words: string, px: number, high: number, full: number, most: number): { lines: string[]; size: number } {
  const all = words.split(/\s+/);
  // Heavy serifs run wider than the letters `wordsWidth` knows.
  const wide = (line: string) => wordsWidth(line, 1) * 1.1;
  let best: { lines: string[]; size: number } = { lines: [words], size: 0 };
  for (let n = 1; n <= Math.min(most, all.length); n++) {
    // The narrowest column these words stand in on n lines.
    let column = Math.max(...all.map(wide));
    let lines: string[] = [];
    for (const limit = wide(words) + 1; column < limit; column += 0.1) {
      lines = [];
      for (const word of all) {
        const last = lines.at(-1);
        if (last !== undefined && wide(`${last} ${word}`) <= column) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
      }
      if (lines.length <= n) break;
    }
    const size = Math.min(full, px / Math.max(...lines.map(wide)), high / (lines.length * 0.98));
    if (lines.length <= n && size > best.size + 0.01) best = { lines, size };
  }
  const least = full * 0.5;
  if (best.size >= least) return { ...best, size: Math.floor(best.size * 10) / 10 };
  // Too long: whole words until the lines are full.
  const lines: string[] = [];
  const rows = Math.max(1, Math.min(most, Math.floor(high / (least * 0.98))));
  let rest = all;
  while (rest.length > 0 && lines.length < rows) {
    let n = 1;
    while (n < rest.length && wide(rest.slice(0, n + 1).join(" ")) * least <= px) n++;
    if (lines.length === rows - 1 && n < rest.length) {
      lines.push(wholeWords(`${rest.slice(0, n).join(" ")} ${rest[n]}`, px / 1.1, least));
      break;
    }
    lines.push(rest.slice(0, n).join(" "));
    rest = rest.slice(n);
  }
  return { lines, size: Math.min(least, ...lines.map((one) => sizeFor(one, px / 1.1, least))) };
}

/** A picture cut in lines: each is thick where it is dark. */
function cut(W: number, H: number, step: number, light: (x: number, y: number) => number): string {
  const n = Math.ceil(W / 2.2);
  let drawn = "";
  for (let y = step / 2; y < H; y += step) {
    const edge = count(n + 1, (i) => ({ x: (W * i) / n, half: clamp(1 - light(i / n, y / H), 0.04, 1) * step * 0.5 }));
    drawn += `M${edge.map(({ x, half }) => `${N(x)} ${N(y - half)}`).join("L")}L${edge.reverse().map(({ x, half }) => `${N(x)} ${N(y + half)}`).join("L")}z`;
  }
  return drawn;
}
const pine = (x: number, y: number, k: number) => {
  const m = (...all: number[]) => all.map((one) => N(one * k)).join(" ");
  return `<path d="M${N(x)} ${N(y)}l${m(-11, 0)} ${m(6, -9)}h${N(-3 * k)}l${m(5, -8)}h${N(-2 * k)}l${m(5, -9)} ${m(5, 9)}h${N(-2 * k)}l${m(5, 8)}h${N(-3 * k)}l${m(6, 9)}z" fill="${INK}"/><path d="M${N(x)} ${N(y - 26 * k)}l${m(3.4, 6)}q-3 1.5-6.8 0zM${N(x - 4 * k)} ${N(y - 13 * k)}l4-3 5 3.5q-4 2-9-.5z" fill="${PAPER}"/>`;
};

function woodcut(b: LiveBox, W: number, H: number, u: string, level: 1 | 2 | 3 | undefined): string {
  const near = (x: number, y: number, cx: number, cy: number, r: number) => smooth(r, r * 0.55, Math.hypot(((x - cx) * W) / H, y - cy));
  const CLOUDS = [[0.08, 0.1, 0.3], [0.27, 0.02, 0.36], [0.47, 0.12, 0.3], [0.66, 0, 0.36], [0.86, 0.08, 0.34], [1, 0, 0.3]] as const;
  const snow = (x: number, y: number) => (y > 0.8 + 0.05 * Math.sin(x * 6) ? 0.97 : 0.42 - 0.22 * y + Math.max(...CLOUDS.map(([cx, cy, r]) => near(x, y, cx, cy, r) * (0.55 + 0.45 * smooth(0.35, -0.1, y - cy)))) * 0.42);
  const calm = (x: number, y: number) => clamp(0.72 + 0.42 * Math.cos(Math.atan2(y - 0.5, ((x - 0.62) * W) / H) * 18) * smooth(2.6, 0.5, Math.hypot(((x - 0.62) * W) / H, y - 0.5)), 0.3, 0.97);
  const r = random(33);
  const [gy, z] = [H * 0.86, H / 62];
  const flakes = level === undefined ? "" : count(b.watch ? 26 : 52, () => `<circle cx="${N(r() * W)}" cy="${N(H * (0.24 + r() * 0.62))}" r="${N((b.watch ? 0.6 : 0.84) + r() * 0.55)}"/>`).join("");
  const front = level !== undefined
    ? `${pine(W * 0.2, gy + 3 * z, 1.05 * z)}${pine(W * 0.33, gy + 5 * z, 0.8 * z)}${pine(W * 0.88, gy + 4 * z, z)}<g transform="translate(${N(W * 0.6)} ${N(gy)}) scale(${N(z)})"><path d="M-17 5V-12L0-25 17-12V5z" fill="${INK}"/><path d="M9-28h6v11H9z" fill="${INK}"/><path d="M8-30h8v3H8z" fill="${PAPER}"/><path d="M0-30L23-11Q22-7 18-9L0-23-18-9Q-22-7-23-11z" fill="${PAPER}" stroke="${INK}" stroke-width=".9"/><path d="M-11-9h7v7h-7zM4-9h7v7H4z" fill="${mix(STRIPS[level], "#ffffff", 0.25)}"/><path d="M-7.5-9v7M-11-5.5h7M7.5-9v7M4-5.5h7" stroke="${INK}" stroke-width=".9"/></g>`
    : `<circle cx="${N(W * 0.62)}" cy="${N(H * 0.5)}" r="${N(H * 0.24)}" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/><path d="M0 ${N(H * 0.7)}Q${N(W * 0.3)} ${N(H * 0.5)} ${N(W * 0.62)} ${N(H * 0.66)}T${N(W)} ${N(H * 0.6)}V${N(H)}H0z" fill="url(#${u}h)" stroke="${INK}" stroke-width="1.2"/>${pine(W * 0.12, gy + 2 * z, 0.95 * z)}${pine(W * 0.24, gy + 4 * z, 0.7 * z)}`;
  return `<g clip-path="url(#${u}c)"><path d="${cut(W, H, b.watch ? 2.4 : 2.7, level === undefined ? calm : snow)}" fill="${INK}"/><g fill="${PAPER}">${flakes}</g>${front}</g><rect width="${N(W)}" height="${N(H)}" fill="none" stroke="${INK}" stroke-width=".9"/>`;
}

export const frontpage: LiveStill = (t) => {
  const b = t.box;
  const { watch: w, w: W, h: H } = b;
  const own = t.entity;
  const sensors = own === undefined ? t.role("alerts") : [own, ...t.role("alerts").filter((one) => one.entity_id !== own.entity_id)];
  const all = warningsNow(sensors.flatMap((one) => warningsOf(one) ?? []), new Date());
  const first: (Pick<Warning, "title" | "level"> & { times: string[] }) | undefined = t.sample ? { title: "Winter storm", level: 2, times: ["Thu 6 PM to Fri 6 AM", "Thu 6 PM"] } : all[0] && { ...all[0], times: timesOf(all[0]) };
  const none = !t.sample && sensors.length === 0;
  // One that does not answer may have a warning: then all is not calm.
  const gone = first === undefined && !none && sensors.some(isGone);
  const u = artId("paper");
  const [m, mast] = [w ? 10 : 14, w ? 23 : 30];
  const top = mast + (w ? 56 : 80);
  const [pw, ph] = [W - 2 * m, H - top - (w ? 28 : 34)];
  const pictured = ph >= 26 && !none && (first === undefined || isWintry(first.title));
  const color = first === undefined ? undefined : STRIPS[first.level];
  const edge = color === undefined ? m : 0;
  const drawn = `<defs><pattern id="${u}h" width="8" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)"><rect width="8" height="3.2" fill="${PAPER}"/><rect width="8" height="1.5" fill="${INK}"/></pattern><clipPath id="${u}c"><rect width="${N(pw)}" height="${N(Math.max(0, ph))}"/></clipPath></defs><path d="M${edge} ${mast}H${N(W - edge)}" stroke="${INK}" stroke-width="${w ? 1.2 : 1.6}"/><path d="M${edge} ${N(mast + (w ? 2.4 : 3.2))}H${N(W - edge)}" stroke="${INK}" stroke-width=".6"/>${pictured ? `<g transform="translate(${m} ${N(top)})">${woodcut(b, pw, ph, u, first?.level)}</g>` : gone ? "" : `<path d="M${m} ${N(H - 30)}H${N(W - m)}" stroke="${INK}" stroke-width=".8"/>`}`;
  const title = first?.title ?? (none ? "No weather alerts" : "All calm");
  const room = (pictured ? top : H - (w ? 31 : 34)) - mast - (w ? 8 : 11);
  const full = w ? 24 : 35;
  const said = headline(title, pw - 1, Math.max(room, full * 1.96), pictured || w || title.length < 9 ? full : 40, pictured ? 2 : 4);
  const more = all.length > 1 && !w && !t.sample ? `, and ${all.length - 1} more` : "";
  const small = w ? 12 : 12.5;
  const line = first === undefined ? (none ? "" : "No warnings") : w ? first.times.at(-1)! : firstFit(pw, 10.8, ...first.times.map((one) => `${one}${more}`), first.times.at(-1)!);
  const words = html`<p class="hd" style=${`top:${mast + (w ? 7 : 9)}px;font-size:${said.size}px`}>${said.lines.map((one, i) => (i === 0 ? one : html`<br>${one}`))}</p><p class="cp" style=${`font-size:${sizeFor(line, pw * 1.06, small)}px`}>${line}</p>`;
  return tile(t, gone, html`${down("#f8f2e4", "#ece2cc")}<p class="mh" style=${`line-height:${mast}px;background:${color ?? "transparent"};${first?.level === 3 ? "color:#fff" : ""}`}>The Weather</p>${picture(b, drawn)}`, words);
};

export const PAPER_STYLES = `
.k-frontpage p{position:absolute;margin:0;font-family:"New York",ui-serif,"Iowan Old Style",Georgia,serif;color:${INK};white-space:nowrap}.k-frontpage .mh{left:0;right:0;top:0;text-align:center;font-weight:700;font-size:15px;letter-spacing:.005em}.wx .k-frontpage .mh{font-size:12px}.k-frontpage.gone .mh{opacity:.4}
.k-frontpage .hd{left:14px;right:14px;font-weight:800;line-height:.98;letter-spacing:-.032em}.wx .k-frontpage .hd{left:10px;right:8px}
.k-frontpage .cp{left:14px;right:14px;bottom:12px;font-family:inherit;font-weight:600;line-height:1.2}.wx .k-frontpage .cp{left:10px;right:8px;bottom:9px}`;
