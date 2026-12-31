// The stills of the family's looks that go back through today, and of the thin
// line: shoes on a mat, a subway map, a line. A still shows now.
// The mock's drawings are in tiles/people.js (board 14).

import { html, nothing } from "lit";
import { type LiveStill, artId, rail } from "../kit.js";
import { firstFit, wordsWidth } from "../fit.js";
import { R, SHOES, SOLE, chance, times } from "./people-art.js";
import {
  GRAY, type Member, askFor, clockOf, countOf, face, friendly, isHome, nameWords, picture, placeWords, readFamily, signAt, tint, wordOf, words,
} from "./people-kit.js";

const NONE = "Pick who shows";
/** The line of today at the foot, at now. Nobody known has no past. */
const today = (all: readonly Member[]) => (all.some((one) => one.at !== "unknown") ? rail(1) : nothing);

// ── boats ────────────────────────────────────────────────────────────────

/** Where each stands on a line, in their own order: those at home first, nobody
 * over another. */
export function spread(all: readonly Member[], from: number, to: number, gap: number, homeGap = 0): number[] {
  const row = all.map((one, i) => ({ i, home: isHome(one), x: isHome(one) ? 0 : from + (to - from) * one.share })).sort((a, b) => a.x - b.x || a.i - b.i);
  row.forEach((one, i) => {
    const before = row[i - 1];
    one.x = before === undefined ? Math.max(one.x, from) : Math.max(one.x, before.x + gap + (before.home && !one.home ? homeGap : 0));
  });
  for (let i = row.length - 1; i >= 0; i--) row[i]!.x = Math.min(row[i]!.x, i === row.length - 1 ? to : row[i + 1]!.x - gap);
  return row.sort((a, b) => a.i - b.i).map((one) => one.x);
}

// ── thin line ────────────────────────────────────────────────────────────

const homeline: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { all } = readFamily(t);
  const people = all.slice(0, w ? 4 : 6);
  const n = countOf(all);
  const last = Math.max(0, ...all.filter(isHome).map((one) => one.since?.getTime() ?? 0));
  const title = all.length === 0 ? (w ? "Pick" : "Nobody picked") : n.everyone ? (w ? "All in" : "All home") : n.nobody ? (w ? "None" : "Nobody") : n.home + n.out === 0 ? (w ? "?" : "Unknown") : n.title;
  const line = all.length === 0 ? "" : n.nobody && n.coming === undefined ? "is home" : n.everyone ? (last > 0 ? `Since ${clockOf(new Date(last))}` : "") : n.coming ?? n.others;
  const px = w ? 58 : 100;
  // The faces stop where the words begin, however long those are.
  const under = w ? "" : firstFit(px, 11, line, line.replace(/^\S+( \S+)*(?=,)/, (name) => name.split(" ")[0]!), n.others);
  const said = Math.min(px, Math.max(wordsWidth(title, w ? 13 : 14.5), wordsWidth(under, 12.5)));
  const [z, cy, x0, x1] = [w ? 20 : 27, b.h / 2, w ? 42 : 66, b.w - (w ? 73 : Math.max(116, said + 40))];
  const xs = spread(people, x0, x1, Math.min(z + (w ? 5 : 9), (x1 - x0) / Math.max(1, people.length - 1)), w ? 3 : 12);
  const inside = people.flatMap((one, i) => (isHome(one) ? [xs[i]!] : []));
  const from = w ? 28 : 40;
  return { cls: "pe3", body: html`<div class="ln" style=${`left:${from}px;right:${R(b.w - x1 - (w ? 0 : 10))}px;top:${cy - 1}px;background:linear-gradient(90deg,#ffffff4d 70%,#ffffff00)`}></div><div class="ln" style=${`left:${from}px;width:${R(inside.length === 0 ? 0 : Math.max(...inside) - from)}px;top:${cy - 1}px;background:#4fc38b`}></div>${signAt(t, "house.fill", w ? 17 : 24.5, cy, w ? 16 : 21, n.home > 0 ? "#4fc38b" : "#ffffff8c")}${people.map((one, i) => {
    const edge = isHome(one) ? "#4fc38b" : one.at === "way" ? "#fff" : GRAY;
    return face(t, one, z, `position:absolute;left:${R(xs[i]! - z / 2)}px;top:${R(cy - z / 2)}px;box-shadow:0 0 0 ${w ? 1.5 : 2}px ${edge},0 0 0 ${w ? 3 : 4}px #23262c`);
  })}<div class="rt" style=${`right:${w ? 11 : 15}px`}>${words("nm", px, w ? 13 : 14.5, "", title)}${under === "" ? nothing : words("sub", px, 12.5, "", under)}</div>` };
};

// ── doormat ──────────────────────────────────────────────────────────────

/** The weave: short straws by chance, with no pattern that repeats itself to the
 * eye. */
let straw: string | undefined;
const weave = () => (straw ??= times(620, (i) => {
  const a = chance(i, 3) * 6.28;
  return `<path d="M${R(chance(i, 1) * 64)} ${R(chance(i, 2) * 64)}l${R(Math.cos(a) * 3.2)} ${R(Math.sin(a) * 3.2)}" stroke="${i % 2 ? "#e0b87c" : "#6f4d22"}" stroke-opacity="${i % 2 ? ".5" : ".42"}" stroke-width=".9"/>`;
}));

const doormat: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const people = readFamily(t).all.slice(0, 4);
  const [m, mb, W, H] = [w ? 5 : 9, w ? 13 : 20, b.w, b.h];
  const cw = (W - m * 2 - (w ? 8 : 20)) / Math.max(1, people.length);
  const timed = people.some((one) => one.minutes !== undefined);
  const k = Math.min((w ? 0.6 : 1.06) * Math.min(1, (H - (w ? 48 : 73)) / (w ? 44 : 85)), (cw - 6) / 56);
  const id = artId("mat");
  const mat = (dy: number, fill: string) => `<rect x="${m}" y="${m + dy}" width="${R(W - 2 * m)}" height="${R(H - m - mb)}" rx="${w ? 8 : 11}" ${fill}/>`;
  const edge = w ? 4 : 7;
  const boards = times(6, (i) => `<path d="M0 ${R((i * H) / 5)}H${R(W)}M${R(chance(i, 3) * W)} ${R((i * H) / 5)}v${R(H / 5)}M${R(chance(i, 9) * W)} ${R((i * H) / 5)}v${R(H / 5)}" stroke="#000" stroke-opacity=".45" stroke-width="1.500"/>`);
  const shoes = people.map((one, i) => {
    const kk = k * (one.kid ? 0.74 : 1);
    const h = 66 * kk;
    const x = m + (w ? 4 : 10) + cw * (i + 0.5);
    const y = H - mb - (w ? (timed ? 33 : 22) : 46) - h;
    const pair = [-1, 1].map((d) => `<g transform="translate(${d < 0 ? 0 : 56} ${i === 3 && d > 0 ? 3 : 0})${d < 0 ? "" : " scale(-1 1)"}"><path d="${SOLE}" fill="#3a250c" opacity="${isHome(one) ? ".45" : ".26"}"${isHome(one) ? ' transform="translate(2 3)"' : ""}/>${isHome(one) ? SHOES[i]! : ""}</g>`).join("");
    return `<g transform="rotate(${[-3, 2, -4, 9][i]} ${R(x)} ${R(y + h / 2)}) translate(${R(x - 28 * kk)} ${R(y)}) scale(${kk.toFixed(3)})">${pair}</g>`;
  }).join("");
  const px = cw - 6;
  return { cls: "pe3", body: html`${picture(b, `<defs><pattern id="${id}p" width="64" height="64" patternUnits="userSpaceOnUse">${weave()}</pattern><linearGradient id="${id}f" x2="1" y2="1"><stop stop-color="#5a4534"/><stop offset="1" stop-color="#33271e"/></linearGradient><linearGradient id="${id}c" x2=".3" y2="1"><stop stop-color="#cda06a"/><stop offset="1" stop-color="#a87d49"/></linearGradient></defs><rect width="${R(W)}" height="${R(H)}" fill="url(#${id}f)"/>${boards}${mat(3, 'fill="#000" opacity=".4"')}${mat(0, `fill="url(#${id}c)"`)}${mat(0, `fill="url(#${id}p)"`)}<rect x="${m + edge}" y="${m + edge}" width="${R(W - 2 * m - 2 * edge)}" height="${R(H - m - mb - 2 * edge)}" rx="${w ? 5 : 6}" fill="none" stroke="#33220f" stroke-opacity=".75" stroke-width="${w ? 1.5 : 2.5}"/>${shoes}`)}${people.map((one, i) => html`<div class="abs lb" style=${`left:${R(m + (w ? 4 : 10) + cw * i)}px;width:${R(cw)}px;bottom:${mb + (w ? 6 : 10)}px`}>${nameWords("", one.name, px, w ? 12 : 14.5)}${w && !timed ? nothing : w && one.minutes === undefined ? html`<div style="font-size:11px">&nbsp;</div>` : placeWords("", wordOf(one, true, w), px, w ? 11 : 12, "font-weight:600;opacity:.82")}</div>`)}${people.length === 0 ? askFor(t, NONE) : today(people)}` };
};

// ── city lines ───────────────────────────────────────────────────────────

interface Lane { d: string; y0: number; end: number; y: number }
interface Plan { w: number; h: number; home: number; lanes: readonly Lane[] }
const PLANS: Readonly<Record<"phone" | "watch", Plan>> = {
  phone: { w: 361, h: 186, home: 88, lanes: [{ d: "M88 79H132L166 45H280", y0: 79, end: 280, y: 45 }, { d: "M88 87H270", y0: 87, end: 270, y: 87 }, { d: "M88 95H106L141 130H262", y0: 95, end: 262, y: 130 }, { d: "M88 103H104L139 138H230", y0: 103, end: 230, y: 138 }] },
  watch: { w: 198, h: 126, home: 38, lanes: [{ d: "M38 46H58L82 22H136", y0: 46, end: 136, y: 22 }, { d: "M38 52H132", y0: 52, end: 132, y: 52 }, { d: "M38 58H46L72 84H124", y0: 58, end: 124, y: 84 }, { d: "M38 64H44L70 90H106", y0: 64, end: 106, y: 90 }] },
};
/** The y of a lane at an x. */
function laneAt({ d }: Lane, x: number): number {
  const points: [number, number][] = [];
  for (const [, op, rest] of d.matchAll(/([MHL])([^MHL]*)/g)) {
    const v = rest!.trim().split(/\s+/).map(Number);
    points.push(op === "H" ? [v[0]!, points.at(-1)![1]] : [v[0]!, v[1]!]);
  }
  for (let i = 1; i < points.length; i++) {
    const [a, c] = [points[i - 1]!, points[i]!];
    if (x <= c[0]) return a[1] + ((c[1] - a[1]) * (x - a[0])) / (c[0] - a[0]);
  }
  return points.at(-1)![1];
}

interface Stop { name: string; lanes: number[]; x: number; y: number; isEnd: boolean }

const citylines: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { all, sample } = readFamily(t);
  const people = all.slice(0, 4);
  const plan = PLANS[w ? "watch" : "phone"];
  const k = Math.min(1, b.w / plan.w, b.h / plan.h);
  const [ox, oy] = [(b.w - plan.w * k) / 2, (b.h - plan.h * k) / 2];
  const n = people.length;
  const lanes = plan.lanes.slice(0, n);
  const picked = t.picked("places") ? t.role("places").map((zone) => friendly(zone).toLowerCase()) : undefined;
  // Where somebody was this week is not known here: a line ends where they are.
  const ends = sample ? ["Office", "Studio", "Grandma", "Piano"] : people.map((one) => (one.at === "place" && (picked === undefined || picked.includes(one.place.toLowerCase())) ? one.place : undefined));
  const stops: Stop[] = [];
  ends.forEach((name, i) => {
    if (name === undefined || i >= n) return;
    const lane = lanes[i]!;
    const before = stops.find((one) => one.name === name && one.lanes.includes(i - 1));
    if (before === undefined) stops.push({ name, lanes: [i], x: lane.end, y: lane.y, isEnd: i < 3 });
    else {
      before.lanes.push(i);
      before.x = Math.min(...before.lanes.map((one) => plan.lanes[one]!.end));
      before.y = (plan.lanes[before.lanes[0]!]!.y + lane.y) / 2;
    }
  });
  if (sample) stops.push({ name: "School", lanes: [2, 3], x: w ? 86 : 174, y: w ? 87 : 134, isEnd: false });
  const stopOf = (i: number) => stops.find((one) => one.isEnd && one.lanes.includes(i) && people[i]!.at === "place" && one.name === people[i]!.place) ?? stops.find((one) => one.lanes.includes(i) && one.name === people[i]!.place);
  const z = (w ? 21 : 30) * k;
  const inside = people.filter(isHome);
  const mid = n === 0 ? plan.lanes[1]!.y0 : (lanes[0]!.y0 + lanes[n - 1]!.y0) / 2;
  const X = (x: number) => ox + x * k;
  const Y = (y: number) => oy + y * k;
  const zz = w ? 21 : 30;
  const at = people.map((one, i): readonly [number, number] => {
    const c = inside.length;
    if (isHome(one)) {
      const j = inside.indexOf(one);
      // On the phone they stay under the two lines of words.
      const step = c < 3 ? zz + (w ? 4 : 9) : c < 4 ? zz : 17;
      const top = mid - ((c - 1) / 2) * step;
      return c < 3 || w ? [plan.home - (w ? 21 : 34), (w ? top : Math.max(top, 71)) + j * step] : [plan.home - 31 - (j % 2) * 34, mid + (Math.floor(j / 2) - 0.5) * (zz + 7)];
    }
    const stop = stopOf(i);
    if (stop !== undefined) {
      const mates = people.filter((each, j) => stop.lanes.includes(j) && each.at === "place" && each.place === one.place);
      return [stop.x + (mates.indexOf(one) - (mates.length - 1) / 2) * (zz + (w ? 3 : 5)), stop.y];
    }
    const lane = lanes[i]!;
    // Between home and the end: as far as is known, else in the middle.
    const share = one.at === "way" ? (one.along ?? 0.5) : one.at === "out" ? 1 : one.at === "place" ? 0.75 : 0.45;
    const x = one.at === "way" && one.along !== undefined ? lane.end + (plan.home - lane.end) * share : plan.home + (lane.end - plan.home) * share;
    return [x, laneAt(lane, x)];
  });
  // The two lines at the foot run side by side: neither face hides the other.
  const [third, fourth] = [people[2], people[3]];
  if (third !== undefined && fourth !== undefined && !isHome(third) && !isHome(fourth) && (stopOf(2) === undefined || stopOf(2) !== stopOf(3))) {
    const need = zz + (w ? 4 : 6);
    const [a, c] = [at[2]![0], at[3]![0]];
    if (Math.abs(a - c) < need) {
      const x = c + need <= lanes[2]!.end + 6 ? c + need : c - need;
      at[2] = [x, laneAt(lanes[2]!, x)];
    }
  }
  const ring = (stop: Stop) => {
    const [y0, y1] = [plan.lanes[stop.lanes[0]!]!.y, plan.lanes[stop.lanes.at(-1)!]!.y];
    return stop.lanes.length < 2 ? `<circle cx="${stop.x}" cy="${stop.y}" r="${w ? 5 : 7}" fill="#15181e" stroke="#fff" stroke-width="${w ? 2.2 : 3}"/>` : `<rect x="${stop.x - (w ? 5 : 7)}" y="${y0 - (w ? 4 : 7)}" width="${w ? 10 : 14}" height="${y1 - y0 + (w ? 8 : 14)}" rx="${w ? 5 : 7}" fill="#15181e" stroke="#fff" stroke-width="${w ? 2.2 : 3}"/>`;
  };
  const size = w ? 11.5 : 13;
  const label = (name: string, x: number, y: number, beside: boolean, bright: boolean) => {
    const px = beside ? b.w - X(x) - (w ? 4 : 10) : w ? 52 : 72;
    return html`<div class="abs st" style=${`${beside ? `left:${R(X(x))}px;width:${R(px)}px` : `left:${R(X(x) - px / 2)}px;width:${px}px;text-align:center`};top:${R(Y(y) - 8)}px;opacity:${bright ? 1 : 0.62}`}>${placeWords("nm o", name, px, size, "line-height:16px")}</div>`;
  };
  const names = [
    ...stops.filter((stop) => !(w && sample && stop.name === "Piano")).map((stop) => {
      const here = people.filter((one, i) => stopOf(i) === stop && one.at === "place").length;
      const low = Math.max(...stop.lanes.map((i) => plan.lanes[i]!.y));
      // On the watch there is no room under a face: the name goes left of it, under the line.
      if (w && here > 0 && !stop.isEnd) return html`<div class="abs st" style=${`left:${R(X(stop.x - (here * 24) / 2 - 5) - 54)}px;width:54px;text-align:right;top:${R(Y(low + 3))}px`}>${placeWords("nm o", stop.name, 54, size, "line-height:16px")}</div>`;
      return stop.isEnd ? label(stop.name, stop.x + (here > 0 ? (w ? 15 : 22) + (here - 1) * (w ? 12 : 17) : w ? 9 : 14), stop.y, true, here > 0) : label(stop.name, stop.x, low + (w ? 16 : 23) + (here > 0 && !w ? 2 : 0), false, here > 0);
    }),
    // A line with no stop ends in Out. The two at the foot share the word.
    ...people.flatMap((one, i) => (ends[i] !== undefined || (i === 3 && ends[2] === undefined) ? [] : [label("Out", lanes[i]!.end + (one.at === "out" ? (w ? 14 : 20) : w ? 6 : 9), lanes[i]!.y, true, one.at === "out")])),
  ];
  const count = countOf(all);
  const line = count.soonest !== undefined ? `${count.soonest.name} is on the way` : count.others;
  const map = `<g transform="translate(${R(ox)} ${R(oy)}) scale(${k.toFixed(3)})">${lanes.map((lane, i) => `<path d="${lane.d}" fill="none" stroke="${tint(people[i]!)}" stroke-width="${w ? 4 : 6}" stroke-linejoin="round" stroke-linecap="round"/>`).join("")}${stops.map(ring).join("")}${n === 0 ? "" : `<rect x="${plan.home - (w ? 7 : 10)}" y="${lanes[0]!.y0 - (w ? 7 : 11)}" width="${w ? 14 : 20}" height="${lanes[n - 1]!.y0 - lanes[0]!.y0 + (w ? 14 : 22)}" rx="${w ? 7 : 10}" fill="#fff"/>`}</g>`;
  return { cls: "pe3", body: html`${picture(b, map)}${n === 0 ? nothing : signAt(t, "house.fill", X(plan.home), Y(mid), (w ? 10 : 14) * k, "#15181e")}${names}${w || n === 0 ? nothing : html`<div class="abs" style="left:16px;top:17px">${words("nm", b.w * 0.42, 14.5, "", count.title)}${line === "" ? nothing : words("sub", b.w * 0.42, 12.5, "", line, count.soonest === undefined ? line : `${count.soonest.name.split(" ")[0]} is coming`)}</div>`}${people.map((one, i) => {
    const [x, y] = [X(at[i]![0]), Y(at[i]![1])];
    return html`${face(t, one, z, `position:absolute;left:${R(x - z / 2)}px;top:${R(y - z / 2)}px;z-index:${one.at === "way" ? 3 : 2};box-shadow:0 0 0 2.5px ${tint(one)},0 0 0 4.5px #15181e`)}${one.minutes === undefined ? nothing : html`<div class="abs sub" style=${`color:#fff;font-weight:600;overflow:visible;left:${R(x + z / 2 + 7)}px;top:${R(y - (w ? 22 : 23))}px`}>${wordOf(one)}</div>`}`;
  })}${n === 0 ? askFor(t, NONE) : today(people)}` };
};

export const FAMILY_STILLS = { homeline, doormat, citylines };
export const FAMILY_STYLES = `
.k-citylines .o{overflow:visible}
.k-homeline .ln{position:absolute;height:2px;border-radius:1px}.k-homeline .rt{position:absolute;text-align:right;top:50%;transform:translateY(-50%)}.k-homeline .rt>*{overflow:visible}
.k-doormat{background:#23262c!important}.k-doormat .lb{text-align:center;color:#26190a;font-weight:700;line-height:1.2;white-space:nowrap}
.k-citylines{background:linear-gradient(160deg,#1b1e25,#121419)!important}
`;
