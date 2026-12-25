// The stills of the family's looks that go back through today, and of the thin
// line: a clock, boats, shoes on a mat, a subway map, a line. A still shows now.
// The mock's drawings are in tiles/people.js (board 14).

import { html, nothing, svg } from "lit";
import { type LiveDraw, type LiveStill, artId, clamp, rail } from "../kit.js";
import { firstFit, wordsWidth } from "../fit.js";
import { R, SHOES, SOLE, boat, chance, mix, times } from "./people-art.js";
import {
  GRAY, type Member, askFor, clockOf, countOf, face, friendly, isHome, nameWords, picture, placeSign, placeWords, readFamily, shortPlace, signAt, skyNow, tint, wordOf, words,
} from "./people-kit.js";

const NONE = "Pick who shows";
/** The line of today at the foot, at now. Nobody known has no past. */
const today = (all: readonly Member[]) => (all.some((one) => one.at !== "unknown") ? rail(1) : nothing);

// ── family clock ─────────────────────────────────────────────────────────

interface Sector { key: string; name: string; icon: string; angle: number }

/** Home on top, then the way, the places down the right side, Out at the bottom,
 * and the other places down the left side. */
export function sectorsOf(places: readonly { name: string; icon: string }[], hasWay: boolean, narrow: boolean): Sector[] {
  const way = hasWay ? 1 : 0;
  const shown = places.slice(0, 4 - way);
  const right = Math.min(shown.length, Math.max(0, Math.floor((shown.length + 2 + way) / 2) - 1 - way));
  const spot = (one: { name: string; icon: string }) => ({ key: `at ${one.name.toLowerCase()}`, name: one.name, icon: one.icon });
  const ring = [
    { key: "home", name: "Home", icon: "house.fill" }, ...(hasWay ? [{ key: "way", name: narrow ? "Moving" : "On the way", icon: "car.fill" }] : []),
    ...shown.slice(0, right).map(spot), { key: "out", name: "Out", icon: "location.fill" }, ...shown.slice(right).reverse().map(spot),
  ];
  return ring.map((one, i) => ({ ...one, angle: (360 / ring.length) * i }));
}

/** Where the hands stand so that no face hides another. */
export function handAngles(middles: readonly number[], apart: number): number[] {
  const group = middles.map((middle) => middles.flatMap((one, i) => (one === middle ? [i] : [])));
  const most = group.map((one) => (one.length > 2 ? 54 : 27));
  const at = middles.map((middle, i) => middle + (group[i]!.indexOf(i) - (group[i]!.length - 1) / 2) * 36);
  const push = (i: number, by: number) => { at[i] = clamp(at[i]! + by, middles[i]! - most[i]!, middles[i]! + most[i]!); };
  for (let n = 0; n < 40; n++) for (let a = 0; a < at.length; a++) for (let b = 0; b < at.length; b++) {
    if (a === b) continue;
    let between = ((at[b]! - at[a]! + 540) % 360) - 180;
    if (between === 0) between = b > a ? 0.1 : -0.1;
    if (Math.abs(between) >= apart) continue;
    const by = ((apart - Math.abs(between)) / 4) * Math.sign(between);
    push(b, by);
    push(a, -by);
  }
  return at;
}

function clockPlaces(t: LiveDraw): { name: string; icon: string }[] {
  if (t.sample) return [["Work", "briefcase"], ["School", "school"], ["Grandma", "heart"]].map(([name, icon]) => ({ name: name!, icon: placeSign("place", name, icon) }));
  const picked = t.picked("places");
  const zones = t.role("places").filter((zone) => zone.entity_id !== "zone.home" && (picked || zone.attributes?.passive !== true));
  return (picked ? zones : zones.sort((a, b) => friendly(a).localeCompare(friendly(b)))).map((zone) => ({ name: friendly(zone), icon: placeSign("place", friendly(zone), zone.attributes?.icon) }));
}

const famclock: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { all, knowsWay } = readFamily(t);
  const people = all.slice(0, w ? 4 : 6);
  const Q = Math.min(b.w - (w ? 8 : 14), b.h - (w ? 18 : 27)) / 2;
  const [cx, cy] = [b.w / 2, Q + (w ? 4 : 8)];
  const few = people.length > 4 ? 0.86 : 1;
  const sm = Q < 60;
  const rt = Q - (sm ? 11 : w ? 14 : 18);
  const z = (sm ? 20 : w ? 25 : Math.min(35, Q * 0.33)) * few;
  const tip = rt - (sm ? 9 : w ? 9 : 12);
  const rf = tip - z / 2 - (sm ? 3 : w ? 4 : 11 * few);
  const ring = sectorsOf(clockPlaces(t), knowsWay, w);
  const out = ring.find((one) => one.key === "out")!;
  const at = people.map((one) => (one.at === "unknown" ? out : ring.find((sector) => sector.key === (one.at === "place" ? `at ${one.place.toLowerCase()}` : one.at)) ?? out));
  // Nobody knows where the unknown ones are: no word is bright for them.
  const busy = new Set(at.filter((_, i) => people[i]!.at !== "unknown"));
  const angles = handAngles(at.map((one) => one.angle), (2 * Math.asin(clamp((z + (w ? 3 : 5)) / 2 / rf, 0, 1)) * 180) / Math.PI);
  const id = artId("fam");
  const spot = (angle: number, r: number): readonly [number, number] => [cx + r * Math.sin((angle * Math.PI) / 180), cy - r * Math.cos((angle * Math.PI) / 180)];
  const xy = (angle: number, r: number) => spot(angle, r).map(R).join(" ");
  const half = 180 / ring.length;
  const room = ((rt * (2 * half) * Math.PI) / 180) * 0.86;
  const marks = ring.map((one) => one.angle + half);
  const ticks = times(60, (i) => {
    if (marks.some((mark) => Math.abs(((i * 6 - mark + 540) % 360) - 180) < 3.1)) return "";
    return `<path d="M${xy(i * 6, tip - 1)}L${xy(i * 6, tip - 4)}" stroke="#c9a35f" stroke-opacity=".45" stroke-width="1"/>`;
  }) + marks.map((mark) => `<path d="M0 -3.200L2.200 0L0 3.200L-2.200 0z" transform="translate(${xy(mark, rt)}) rotate(${R(mark)})" fill="#c9a35f"/>`).join("");
  const dial = picture(b, `<defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fbe6b4"/><stop offset=".35" stop-color="#b98c48"/><stop offset=".6" stop-color="#7c5a2a"/><stop offset="1" stop-color="#e9c988"/></linearGradient><radialGradient id="${id}d" cx=".42" cy=".34" r=".8"><stop stop-color="#2b3b63"/><stop offset=".6" stop-color="#152038"/><stop offset="1" stop-color="#0b1122"/></radialGradient></defs><circle cx="${cx}" cy="${cy + 3}" r="${Q}" fill="#000" opacity=".35"/><circle cx="${cx}" cy="${cy}" r="${Q}" fill="url(#${id}b)"/><circle cx="${cx}" cy="${cy}" r="${Q - (w ? 3 : 4.5)}" fill="#0a0f1d"/><circle cx="${cx}" cy="${cy}" r="${Q - (w ? 3.6 : 5.5)}" fill="url(#${id}d)"/><circle cx="${cx}" cy="${cy}" r="${tip + 2}" fill="none" stroke="#c9a35f" stroke-opacity=".5" stroke-width="1"/>${ticks}`);
  const most = w ? 11.5 : 14;
  const letters = ring.map((one, i) => {
    const here = busy.has(one);
    if (sm) return nothing;
    const said = wordsWidth(one.name, most * 0.86) <= room ? one.name : shortPlace(one.name);
    const size = Math.max(7, Math.min(most, room / wordsWidth(said, 1)));
    const flip = one.angle > 90 && one.angle < 270;
    const r = rt + (flip ? 0.36 : -0.36) * size;
    const d = flip ? `M${xy(one.angle + half * 1.2, r)}A${R(r)} ${R(r)} 0 0 0 ${xy(one.angle - half * 1.2, r)}` : `M${xy(one.angle - half * 1.2, r)}A${R(r)} ${R(r)} 0 0 1 ${xy(one.angle + half * 1.2, r)}`;
    return svg`<path id=${`${id}${i}`} d=${d} fill="none"/><text font-size=${size.toFixed(1)} text-anchor="middle" fill=${here ? "#ffe9b8" : "#c9b27f"} fill-opacity=${here ? 1 : 0.62} letter-spacing=".02em"><textPath href=${`#${id}${i}`} startOffset="50%">${said}</textPath></text>`;
  });
  const signs = sm ? ring.map((one) => signAt(t, one.icon, ...spot(one.angle, rt), 12, busy.has(one) ? "#ffe9b8" : "#c9b27f80")) : nothing;
  const wide = sm ? 2.2 : w ? 3 : 4;
  const back = sm ? 6 : 12;
  const hands = people.map((one, i) => `<g transform="translate(${R(cx)} ${R(cy)}) rotate(${R(angles[i]!)})"><path d="M${-wide * 0.55} ${back}L${-wide} ${R(-rf)}Q${-wide * 0.6} ${R(-tip + 8)} 0 ${R(-tip + 1)}Q${wide * 0.6} ${R(-tip + 8)} ${wide} ${R(-rf)}L${wide * 0.55} ${back}z" fill="${tint(one)}"/><path d="M0 ${back}V${R(-tip + 4)}" stroke="#fff" stroke-opacity=".35" stroke-width="1"/></g>`).join("");
  const hub = `<circle cx="${cx}" cy="${cy}" r="${sm ? 4 : w ? 6 : 9}" fill="url(#${id}b)"/><circle cx="${cx}" cy="${cy}" r="${sm ? 1.5 : w ? 2.5 : 3.5}" fill="#6b4c22"/>`;
  return { cls: "pe3", body: html`${dial}<svg class="art" viewBox=${`0 0 ${R(b.w)} ${R(b.h)}`}>${letters}</svg>${signs}${picture(b, hands)}${people.map((one, i) => {
    const [x, y] = spot(angles[i]!, rf);
    return face(t, one, z, `position:absolute;left:${R(x - z / 2)}px;top:${R(y - z / 2)}px;box-shadow:0 0 0 2px ${tint(one)},0 3px 7px #000a`);
  })}${picture(b, hub)}${people.length === 0 ? askFor(t, NONE) : today(people)}` };
};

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

const harbor: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const { all } = readFamily(t);
  const people = all.slice(0, 4);
  const { top, low, dark: dk } = skyNow(t);
  const [k, H] = [w ? 0.76 : 1.06, b.h];
  const [x0, x1, gap] = [w ? 35 : 112, b.w - (w ? 25 : 38), w ? 46 : 62];
  const [hz, wl] = [H * (w ? 0.35 : 0.36), H * (w ? 0.53 : 0.535)];
  const xs = spread(people, x0, x1, gap);
  const inside = people.flatMap((one, i) => (isHome(one) ? [xs[i]!] : []));
  const lit = inside.length > 0;
  const [pe, ps, g, mx] = [lit ? Math.max(...inside) + (w ? 15 : 23) : x0 - (w ? 22 : 30), w ? 26 : 46, w ? 0.6 : 1, b.w * 0.56];
  const id = artId("sea");
  const stars = times(w ? 12 : 26, (i) => `<circle cx="${R(chance(i, 1) * b.w)}" cy="${R(chance(i, 2) * hz * 0.9)}" r="${R(0.5 + chance(i, 3) * 0.6)}" fill="#fff" opacity="${R(dk * (0.35 + 0.6 * chance(i, 4)))}"/>`);
  const glints = times(w ? 9 : 17, (i) => {
    const y = hz + 5 + chance(i, 6) * (wl - hz + (w ? 1 : 4));
    return `<path d="M${R(chance(i, 8) * b.w)} ${R(y)}h${R((w ? 6 : 9) + chance(i, 7) * (w ? 10 : 18) * (y / H))}"/>`;
  });
  const sea = `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient></defs>${stars}<circle cx="${R(mx)}" cy="${R(hz * 0.45)}" r="${w ? 5 : 8}" fill="#fdf2cf" opacity="${R(dk)}"/><path d="M${R(b.w * 0.6)} ${R(hz + 1)}Q${R(b.w * 0.74)} ${R(hz - (w ? 6 : 11))} ${R(b.w * 0.86)} ${R(hz - (w ? 3 : 5))}T${R(b.w)} ${R(hz - (w ? 5 : 8))}V${R(hz + 1)}z" fill="${mix("#6f9bb5", "#1a2350", dk)}"/><rect y="${R(hz)}" width="${R(b.w)}" height="${R(H - hz)}" fill="${mix("#2f7ba6", "#1a2f63", dk)}"/><rect y="${R(hz)}" width="${R(b.w)}" height="${R(H - hz)}" fill="url(#${id})"/><g stroke="#fff" stroke-opacity=".2" stroke-width="1.200" stroke-linecap="round">${glints}</g><g stroke="#fdf2cf" stroke-opacity="${R(0.5 * dk)}" stroke-width="1.500" stroke-linecap="round">${[2, 6, 11].map((y, i) => `<path d="M${R(mx - (7 - i * 1.5) * g)} ${R(hz + y * g + 2)}h${R((14 - i * 3) * g)}"/>`).join("")}</g>
    <g transform="translate(0 ${R(hz)}) scale(${g})"><path d="M-4 40V-9Q28-20 54-3Q74 6 78 20Q70 34 40 40z" fill="${mix("#6fa565", "#20383a", dk)}"/><path d="M-4 40V26Q40 32 78 20Q72 36 40 42z" fill="${mix("#d8c391", "#4a4a5a", dk)}"/><g transform="translate(35 5)"><path d="M-17 0V-17H17V0z" fill="${mix("#f6efe0", "#8c90b0", dk)}"/><path d="M-22-15L-12-29H12L22-15z" fill="${mix("#c25a42", "#6d3b46", dk)}"/><path d="M7-28v-6h5v7z" fill="${mix("#a3452f", "#5a2f3b", dk)}"/><path d="M-12-12h8v7h-8zM5-12h8v7H5z" fill="${lit ? "#ffd27d" : "#2c3860"}"/><path d="M-2.500 0v-11h5V0z" fill="#3d5f7c"/></g></g>
    <svg x="${ps}" y="${R(wl - (w ? 3 : 4))}" width="${R(Math.max(0, pe - ps))}" height="${w ? 12 : 18}">${times(16, (i) => `<path d="M${(w ? 5 : 8) + i * (w ? 15 : 23)} 0v${w ? 11 : 17}" stroke="${mix("#6f4a2c", "#3a2a2c", dk)}" stroke-width="${w ? 2 : 3}"/>`)}<rect width="${R(b.w)}" height="${w ? 4 : 6}" fill="${mix("#c4925c", "#80604a", dk)}"/><rect width="${R(b.w)}" height="1.200" fill="#fff" opacity=".3"/></svg>
    ${people.map((one, i) => {
      const f = (one.kid ? 0.8 : 1) * k;
      const y = wl + (isHome(one) ? (w ? 4 : 7) : w ? 6 : 10);
      // Its keel stays on the water, however large it is.
      return `<g transform="translate(${R(xs[i]! - 28 * f)} ${R(y - 54 * f)}) scale(${f.toFixed(3)})">${boat(tint(one), !isHome(one), one.at === "way")}</g>`;
    }).join("")}`;
  const wide = gap - 4;
  return { cls: "pe3", body: html`<div class="abs" style=${`inset:0;background:linear-gradient(${top},${low} ${R(hz)}px)`}></div>${picture(b, sea)}${people.map((one, i) => html`<div class="abs" style=${`left:${R(xs[i]! - gap / 2)}px;width:${gap}px;bottom:${w ? 14 : 20}px;text-align:center`}>${nameWords("nm ink o", one.name, wide, w ? 12 : 14.5)}${w && isHome(one) ? html`<div class="sub" style="font-size:11px">&nbsp;</div>` : placeWords("sub ink o", wordOf(one, true, w), wide, w ? 11 : 12.5, "color:#ffffffe0")}</div>`)}${people.length === 0 ? askFor(t, NONE) : today(people)}` };
};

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

export const FAMILY_STILLS = { famclock, harbor, homeline, doormat, citylines };
export const FAMILY_STYLES = `
.k-harbor .o,.k-citylines .o{overflow:visible}
.k-homeline .ln{position:absolute;height:2px;border-radius:1px}.k-homeline .rt{position:absolute;text-align:right;top:50%;transform:translateY(-50%)}.k-homeline .rt>*{overflow:visible}
.k-doormat{background:#23262c!important}.k-doormat .lb{text-align:center;color:#26190a;font-weight:700;line-height:1.2;white-space:nowrap}
.k-citylines{background:linear-gradient(160deg,#1b1e25,#121419)!important}
`;
