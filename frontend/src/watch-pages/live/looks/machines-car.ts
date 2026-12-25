// The stills of the car: the old dashboard, the flip key, how far it goes and
// the windshield.

import { type SVGTemplateResult, type TemplateResult, html, nothing, svg } from "lit";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import type { LiveEntity } from "../../live-tiles.js";
import { cabinOf, carOf, inCelsius } from "../car.js";
import { firstFit, line, wordsWidth } from "../fit.js";
import { doorOf } from "../lock.js";
import { digits, minutesSince } from "../words.js";
import { type LiveDraw, type LiveStill, art, artId, called, clamp, degrees, f, given, goneCls, heard, isGone, lg, lh, numberOf, pol, rg, rnd, scene, stars, times, two, whole } from "./machines-kit.js";

const CAR = ["state of charge", "battery level", "battery", "range", "level", "climate", "doors", "door lock", "lock", "location"];
/** The car's own name: "Kona" of "Kona Battery". */
const carName = (t: LiveDraw): string => called(t, t.sample ? "Alex's Car" : "Car", CAR, t.entity ?? t.role("level")[0] ?? t.role("range")[0]);
/** A unit as it stands in a drawing: letters or a %. */
const plainUnit = (unit: string): string => (/^[a-z%]{1,3}$/i.test(unit) ? unit : "");

// ── the old dashboard: two needles in a walnut panel ─────────────────────

const SWING = 122;
const angle = (share: number): number => -SWING + 2 * SWING * clamp(share, 0, 1);
interface Dial { glow: string; steps: number; red?: boolean; v: number; mark?: number | undefined; labels: readonly (readonly [at: number, word: string])[]; under: string }
function gauge(id: string, x: number, y: number, R: number, o: Dial): string {
  const r = R * 0.83;
  const big = R > 50;
  const each = big ? 5 : 4;
  let drawn = "";
  for (let i = 0; i <= o.steps * each; i++) {
    const a = angle(i / (o.steps * each));
    const main = i % each === 0;
    drawn += `<path d="M${pol(x, y, r * 0.95, a).join(" ")}L${pol(x, y, r * (main ? 0.8 : 0.87), a).join(" ")}" stroke="${o.red === true && i <= each ? "#ff6a3d" : "#f6e7c4"}" stroke-width="${(R * (main ? 0.035 : 0.016)).toFixed(2)}" stroke-linecap="round"/>`;
  }
  for (const [at, word] of o.labels) { const [px, py] = pol(x, y, r * 0.6, angle(at)); drawn += `<text x="${px}" y="${f(py + R * 0.075)}" font-size="${big ? 12.5 : 11}">${word}</text>`; }
  const turn = (share: number) => `transform="rotate(${f(angle(share))} ${x} ${y})"`;
  const mark = o.mark === undefined ? "" : `<path ${turn(o.mark)} d="M${x} ${f(y - r * 0.8)}l${f(R * 0.075)} ${f(-R * 0.16)}h${f(-R * 0.15)}z" fill="#fff"/>`;
  return `<circle cx="${x}" cy="${f(y + R * 0.06)}" r="${R}" fill="#000" opacity=".5"/><circle cx="${x}" cy="${y}" r="${R}" fill="url(#${id}c)"/><circle cx="${x}" cy="${y}" r="${f(R * 0.93)}" fill="url(#${id}d)"/><circle cx="${x}" cy="${y}" r="${f(R * 0.885)}" fill="#14120f"/><circle cx="${x}" cy="${y}" r="${f(R * 0.885)}" fill="url(#${id}${o.glow})"/>${drawn}${mark}${o.under}<path ${turn(o.v)} d="M${f(x - R * 0.035)} ${f(y + R * 0.16)}L${f(x - R * 0.008)} ${f(y - r * 0.86)}h${f(R * 0.016)}L${f(x + R * 0.035)} ${f(y + R * 0.16)}z" fill="#ff5a2e"/><circle cx="${x}" cy="${y}" r="${f(R * 0.115)}" fill="url(#${id}h)"/><path d="M${f(x - R * 0.74)} ${f(y - R * 0.3)}A${f(R * 0.8)} ${f(R * 0.8)} 0 0 1 ${f(x + R * 0.3)} ${f(y - R * 0.74)}Q${f(x - R * 0.3)} ${f(y - R * 0.56)} ${f(x - R * 0.74)} ${f(y - R * 0.3)}z" fill="#fff" opacity=".07"/>`;
}
/** The little counter, a drum a digit. */
function drum(id: string, words: string, x: number, y: number, h: number): string {
  const u = h * 0.68;
  const W = u * words.length;
  return `<rect x="${f(x - W / 2 - 2)}" y="${f(y - 2)}" width="${f(W + 4)}" height="${h + 4}" rx="3" fill="#000"/>${[...words].map((c, i) => `<rect x="${f(x - W / 2 + i * u + 0.5)}" y="${y}" width="${f(u - 1)}" height="${h}" rx="1.500" fill="url(#${id}m)"/><text x="${f(x - W / 2 + (i + 0.5) * u)}" y="${f(y + h * 0.79)}" font-size="${f(h * 0.82)}" style="fill:#fff">${c}</text>`).join("")}`;
}
function wood(W: number, H: number, id: string): string {
  let g = "";
  for (let i = 0; i < H / 5 + 3; i++) { const y = i * 5 + rnd(i) * 4, a = (rnd(i + 50) - 0.5) * 16; g += `M0 ${f(y)}C${f(W * 0.3)} ${f(y + a)} ${f(W * 0.6)} ${f(y - a)} ${f(W)} ${f(y + a * 0.6)}`; }
  return `<rect width="${f(W)}" height="${f(H)}" fill="url(#${id}w)"/><path d="${g}" fill="none" stroke="#1d0d05" stroke-width="1.300" opacity=".34"/><path d="${g}" transform="translate(0 2)" fill="none" stroke="#f0b77a" stroke-width=".7" opacity=".16"/>`;
}

interface Dash { gone: boolean; level: number | undefined; limit: number | undefined; drum: string; unit: string; inside: number | undefined; celsius: boolean; to: number | undefined; lamps: readonly (readonly [icon: string, light: string])[]; line: string; warm: boolean }
export function dashOf(t: LiveDraw): Dash {
  const c = carOf(t);
  const count = c.range ?? c.level;
  const base = { gone: c.gone, level: c.level, limit: c.fuel ? undefined : c.limit, drum: count === undefined ? "---" : whole(Math.max(0, count)).padStart(3, "0"), unit: count === undefined ? "" : c.range === undefined ? "%" : plainUnit(c.unit), inside: c.inside };
  if (t.sample) return { ...base, celsius: false, to: undefined, lamps: [["lock.fill", "g"], ["bolt.car.fill", "y"], ["tirepressure", ""], ["fan.fill", ""]], line: "Charging", warm: false };
  const seat = heard(t, "climate");
  const target = numberOf(seat, "temperature");
  const on = seat !== undefined && seat.state !== "off";
  const warm = on && (target === undefined || c.inside === undefined || target > c.inside);
  const charging = heard(t, "charging");
  const tires = t.role("tires").filter((one) => !isGone(one));
  const lamps: (readonly [string, string])[] = [];
  // A lamp the car does not have is left out.
  if (c.locked !== undefined) lamps.push([c.locked ? "lock.fill" : "lock.open.fill", c.locked ? "g" : "r"]);
  if (!c.fuel && charging !== undefined) lamps.push(["bolt.car.fill", c.charging ? "y" : ""]);
  if (tires.length > 0) lamps.push(["tirepressure", tires.some((one) => one.state === "on") ? "r" : ""]);
  if (seat !== undefined) lamps.push(["fan.fill", warm ? "r" : ""]);
  const fills = !c.fuel && c.charging && (c.level === undefined || c.level < (c.limit ?? 100));
  const line = c.gone ? "Not reachable" : on ? (target === undefined ? "Running" : !warm ? `Cooling to ${degrees(target)}` : t.box.watch ? `Warming up to ${degrees(target)}` : `To ${degrees(target)}`)
    : fills ? "Charging" : heard(t, "plug")?.state === "on" ? "Plugged in" : t.entity?.entity_id.startsWith("device_tracker.") === true && t.entity.state === "home" ? "Parked" : "";
  return { ...base, celsius: heard(t, "temperature")?.attributes?.unit_of_measurement === "°C" || (heard(t, "temperature") === undefined && inCelsius(seat)), to: warm ? target : undefined, lamps, line, warm };
}

const walnutdash: LiveStill = (t) => {
  const s = dashOf(t);
  const b = t.box;
  const w = b.watch;
  const id = artId("da");
  const one = b.w < (w ? 130 : 240) || s.inside === undefined;
  const R = f(one ? Math.min(b.w / 2 - (w ? 5 : 9), (b.h - (w ? 22 : 34)) / 2) : w ? (b.h - 25) / 2 : Math.min((b.h - 20) / 2, 62));
  const y = f(one ? R + (w ? 4 : 9) : w ? R + 4 : b.h / 2);
  const x1 = f(one ? b.w / 2 : w ? R + 8 : R + 13);
  const x2 = f(b.w - x1);
  const warmth = (v: number) => (s.celsius ? (v + 20) / 60 : v / 100);
  const defs = `<defs>${lg(`${id}w`, [0, "#7a4522"], [0.5, "#59301a"], [1, "#331a0d"])}${lg(`${id}c`, [0, "#ffffff"], [0.45, "#a9adb4"], [0.55, "#5d6168"], [1, "#d7dade"])}${lg(`${id}d`, [0, "#4a4d53"], [1, "#c9ccd1"])}${rg(`${id}f`, x1, y, R, [0, "#5a4420", 0.75], [1, "#5a4420", 0])}${rg(`${id}e`, x2, y, R, [0, s.warm ? "#8a3a10" : "#5a4420", 0.8], [1, "#5a4420", 0])}${lg(`${id}h`, [0, "#8d9198"], [1, "#26282c"])}${lg(`${id}m`, [0, "#08080a"], [0.5, "#43464d"], [1, "#08080a"])}</defs>`;
  const share = (v: number | undefined) => (v === undefined ? undefined : v / 100);
  const left = gauge(id, x1, y, R, {
    glow: "f", steps: 4, red: true, v: share(s.level) ?? 0, mark: share(s.limit), labels: w || R < 45 ? [] : [[0, "E"], [1, "F"]],
    under: `${drum(id, s.drum, x1, f(y + R * (w ? 0.2 : 0.27)), w ? 14 : 18)}<text x="${x1}" y="${f(y + R * 0.27 + (w ? 22 : 31.5))}" font-size="${w ? 11 : 12}" opacity=".9">${s.unit}</text>`,
  });
  const name = carName(t);
  if (one) return { cls: goneCls(s.gone), vars: "--c:#ff7a3d", body: html`${scene(b, defs + wood(b.w, b.h, id) + left)}<div class="pad" style=${w ? "padding:6px" : "padding:10px"}><div class="end" style="text-align:center">${line("nm ink", s.gone ? s.line : name, b.w - (w ? 12 : 20), w ? 13 : 14.5)}</div></div>` };
  const marks = s.celsius ? [0, 20] : w ? [20, 80] : [20, 40, 60, 80];
  const right = gauge(id, x2, y, R, {
    glow: "e", steps: s.celsius ? 6 : 5, v: warmth(s.inside!), mark: s.to === undefined ? undefined : warmth(s.to), labels: marks.map((v) => [warmth(v), String(v)] as const),
    under: `<text x="${x2}" y="${f(y + R * 0.27 + (w ? 9 : 17))}" font-size="${w ? 16 : 20}" style="fill:#fff">${degrees(s.inside!)}</text><text x="${x2}" y="${f(y + R * 0.27 + (w ? 20 : 31.5))}" font-size="${w ? 11 : 12}" opacity=".9">inside</text>`,
  });
  const drawn = scene(b, defs + wood(b.w, b.h, id) + left + right);
  if (w) {
    const said = s.warm && s.to !== undefined ? s.line : s.line === "" ? name : firstFit(b.w - 16, 11.5, `${name}, ${s.line.charAt(0).toLowerCase()}${s.line.slice(1)}`, name);
    return { cls: goneCls(s.gone), vars: "--c:#ff7a3d", body: html`${drawn}<div class="pad" style="padding-bottom:5px"><div class="end" style="text-align:center">${line("sub ink", said, b.w - 16, 11.5, "color:#fff")}</div></div>` };
  }
  const side = f(2 * R + 17);
  return { cls: goneCls(s.gone), vars: "--c:#ff7a3d", body: html`${drawn}${s.lamps.length === 0 ? nothing : html`<div class=${`lm${s.lamps.length === 1 ? " one" : ""}`} style=${`left:${f(b.w / 2 - 28)}px;width:56px;top:${f(b.h / 2 - 53)}px`}>${s.lamps.map(([icon, light]) => html`<span class=${light}>${t.symbol(icon, 17)}</span>`)}</div>`}<div style=${`position:absolute;left:${side}px;right:${side}px;bottom:${f(b.h / 2 - 59)}px;text-align:center`}>${two(b, name, s.line, b.w - 2 * side, "color:#fff")}</div>` };
};

// ── the flip key: only the whole blade opens ─────────────────────────────

const LIGHTS = `<svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true"><path d="M12 2h2q8 1 8 8t-8 8h-2q-2-8 0-16z" fill="currentColor"/><path d="M8.500 3.500L2 5M8 8L1.500 8.700M8 12.300l-6.500.500M8.500 16.500L2 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

const flipkey: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const d = doorOf(t.sample ? "locked" : t.entity?.state, "lock", t.role("door").some((one) => one.state === "on"));
  const flash = !w && (t.sample || t.role("flash").some((one) => one.state !== "unavailable"));
  const id = artId("fo");
  const cx = f(b.w / 2);
  const pv = w ? 46 : 72;
  const bw = w ? 46 : 66;
  const bh = b.h - pv - (w ? 26 : 47);
  // Half way out where nobody knows how it is.
  const turn = (d.gone ? 0.5 : d.open ? 1 : 0) * 180;
  const L = w ? 37 : 64;
  // Shut it is inside the key, also in a short one.
  const z = Math.min(1, (bh - 9) / L).toFixed(2);
  const teeth = w ? "M-5 4V-31L0-37 5-31l-2 2.500v3l2 2.500v2.500l-2.500 2.500 2.500 3v2.500l-2 2.500 2 2V4z" : "M-7.500 4V-55L0-64 7.500-55l-3 4v5l3 4v4l-4 4 4 5v4l-3 4 3 4V4z";
  const cut = `<g transform="translate(${cx} ${pv + 6}) scale(${z})"><path d="${teeth}" fill="#0000004d" stroke="#ffffff2e" stroke-width="1"/><path d="${w ? "M-2.800-20l2.800-2.800 2.800 2.800" : `M-4 ${f(-L * 0.42)}l4-4 4 4M-4 ${f(-L * 0.42 - 6)}l4-4 4 4`}" fill="none" stroke="#fff" stroke-width="${w ? 1.6 : 2}" stroke-linecap="round" stroke-linejoin="round" opacity="${turn === 0 ? 0.8 : 0}"/></g>`;
  const blade = `<g transform="translate(${cx} ${pv + 6}) rotate(${f(turn - 180)}) scale(${z})"><path d="${teeth}" fill="url(#${id}m)" stroke="#0004" stroke-width=".7"/><path d="M0 2V${-L + (w ? 10 : 15)}" stroke="#4f545c" stroke-width="${w ? 1.4 : 2}" opacity=".55"/></g>`;
  const [cy, rx, up] = [pv + (w ? 1 : 2), w ? 15 : 22, w ? 8 : 12];
  const box = `<rect x="${f(cx - bw / 2 + 2)}" y="${pv - 3}" width="${bw}" height="${f(bh + 8)}" rx="${rx}" fill="#000" opacity=".4"/><rect x="${f(cx - bw / 2)}" y="${pv - up}" width="${bw}" height="${f(bh + up)}" rx="${rx}" fill="url(#${id}b)" stroke="#ffffff30"/><circle cx="${cx}" cy="${cy}" r="${w ? 4 : 6}" fill="url(#${id}m)"/><circle cx="${cx}" cy="${cy}" r="${w ? 1.5 : 2.2}" fill="#33363c"/>`;
  const key = (top: number, high: number, cls: string, inside: unknown) => html`<div class=${`bt3 ${cls}`} style=${`left:${f(cx - bw / 2 + 5)}px;width:${bw - 10}px;top:${f(top)}px;height:${f(high)}px`}>${inside}</div>`;
  const half = (bh - 19) / 2;
  const icon = d.gone ? "questionmark" : d.open ? "lock.open.fill" : "lock.fill";
  const name = carName(t);
  const px = b.w - (w ? 10 : 12);
  const said = firstFit(px, w ? 13 : 12.5, d.words, ...d.short);
  const amber = d.open || d.warn ? "color:#ffb469" : "";
  return {
    cls: goneCls(d.gone, d.open ? "un" : ""), vars: `--c:${d.gone ? "#9a9ea8" : d.open || d.warn ? "#ff9a3d" : "#38c172"}`,
    body: html`${scene(b, `<defs>${lh(`${id}m`, [0, "#f4f6f8"], [0.5, "#a4a9b1"], [1, "#6b7078"])}${lg(`${id}b`, [0, "#4a4d56"], [0.12, "#2b2d33"], [1, "#141519"])}</defs>${cut}${blade}${box}`)}${key(pv + (w ? 8 : 11), w ? bh - 13 : flash ? half : bh - 16, "o", t.symbol(icon, w ? 18 : flash ? 21 : 27))}${flash ? key(pv + 14 + half, half, "", art(LIGHTS)) : nothing}<div class="pad" style=${w ? "padding:5px" : "padding:10px 6px"}><div class="end" style="text-align:center">${w ? line("nm", said, px, 13) : two(b, name, said, px, amber)}</div></div>`,
  };
};

// ── how far: the places you can reach ────────────────────────────────────

interface Place { name: string; far: number; way: number }
const SAMPLE_PLACES: readonly Place[] = [{ name: "Work", far: 14, way: 62 }, { name: "Airport", far: 36, way: 318 }, { name: "Grandma", far: 92, way: 168 }, { name: "Lake", far: 150, way: 258 }, { name: "Coast", far: 238, way: 97 }, { name: "Cabin", far: 275, way: 22 }];
const RAD = Math.PI / 180;

/** How far it is on the globe, in meters, and the way there: degrees from
 * north, clockwise. */
export function wayTo(from: readonly [number, number], to: readonly [number, number]): { meters: number; way: number } {
  const [a, b, d] = [from[0] * RAD, to[0] * RAD, (to[1] - from[1]) * RAD];
  const h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(d / 2) ** 2;
  const way = Math.atan2(Math.sin(d) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d)) / RAD;
  return { meters: 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h))), way: (way + 360) % 360 };
}

/** The farthest it can reach, the nearest it cannot, then the near ones. None
 * past the edge. */
export function placesShown(all: readonly Place[], most: number, edge: number, reach: number): Place[] {
  const near = all.filter((one) => one.far <= edge).sort((x, y) => x.far - y.far);
  if (near.length <= most) return near;
  const first = near.filter((one) => one.far <= reach).at(-1);
  const next = near.find((one) => one.far > reach);
  const picked = new Set([first, next].filter((one) => one !== undefined));
  for (const one of near) if (picked.size < most) picked.add(one);
  return near.filter((one) => picked.has(one));
}

const spot = (entity: LiveEntity | undefined): readonly [number, number] | undefined => {
  const [a, b] = [numberOf(entity, "latitude"), numberOf(entity, "longitude")];
  return a === undefined || b === undefined ? undefined : [a, b];
};

const reachring: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const c = carOf(t);
  const { w: W, h: H } = b;
  const half = !t.sample && t.option("back") === true ? 2 : 1;
  const now = c.range === undefined ? undefined : Math.max(0, c.range) / half;
  const known = c.level !== undefined && c.level > 0 && now !== undefined && now > 0;
  const limit = c.fuel || !known ? undefined : c.limit;
  const to = limit === undefined ? undefined : (now! / c.level!) * limit;
  const edge = known ? (now! / c.level!) * 100 : now;
  const unit = plainUnit(c.unit);
  const car = t.role("place").find((one) => !isGone(one) && one.state !== "home" && spot(one) !== undefined);
  const home = t.state("zone.home");
  const middle = spot(car ?? home);
  const zones = t.sample ? [] : [...(car !== undefined && home !== undefined ? [home] : []), ...t.role("places").filter((one) => one.entity_id !== "zone.home")];
  const all: Place[] = t.sample ? (w ? [{ name: "Lake", far: 150, way: 218 }, { name: "Coast", far: 238, way: 42 }] : [...SAMPLE_PLACES])
    : middle === undefined ? [] : zones.flatMap((one) => { const at = spot(one); if (at === undefined) return []; const { meters, way } = wayTo(middle, at); return [{ name: t.nameOf(one), far: meters / (unit.toLowerCase() === "km" ? 1000 : 1609.344), way }]; });
  const cx = f(w ? W * 0.68 : W * 0.605);
  const cy = f(H * 0.5);
  const M = Math.min(w ? H * 0.46 : W * 0.365, H * (w ? 0.46 : 0.45));
  const ring = (far: number) => f(M * Math.sqrt(clamp(far / Math.max(1, edge ?? 1), 0, 1)));
  const name = given(t) === "" ? "How far" : given(t);
  const line2 = c.gone ? "Offline" : limit !== undefined && to !== undefined ? `${whole(to)}${w ? "" : ` ${unit}`} at ${whole(limit)}%` : c.level === undefined ? "" : `${c.fuel ? "Fuel" : "Battery"} ${whole(c.level)}%`;
  const size = w ? 11.5 : 12.5;
  const pad = w ? 10 : 14;
  // A name is left out where it would touch the middle, the words or another.
  type Box = readonly [x1: number, y1: number, x2: number, y2: number];
  interface Spot { x: number; y: number; anchor: string; box: Box }
  const number = now === undefined ? "?" : whole(now);
  const hub = w ? 9 : 13;
  const taken: Box[] = [[cx - hub, cy - hub, cx + hub, cy + hub], [0, 0, pad + number.length * (w ? 12 : 15) + 26, w ? 32 : 42], [0, H - (w ? 41 : 48), pad + Math.max(wordsWidth(name, w ? 13 : 14.5), wordsWidth(line2, size)), H]];
  const hits = (one: Box) => one[0] < 3 || one[2] > W - 3 || one[1] < 2 || one[3] > H - 2 || taken.some((two2) => one[0] < two2[2] && one[2] > two2[0] && one[1] < two2[3] && one[3] > two2[1]);
  const shown = edge === undefined ? [] : placesShown(all, w ? 2 : 6, edge, to ?? now!);
  const dots = shown.map((one) => ({ one, at: pol(cx, cy, ring(one.far), one.way) }));
  for (const { at: [x, y] } of dots) taken.push([x - 5, y - 5, x + 5, y + 5]);
  const marks: SVGTemplateResult[] = dots.map(({ one, at: [x, y] }) => {
    const inside = one.far <= now!;
    const seen = inside ? 1 : to !== undefined && one.far <= to ? 0.9 : 0.62;
    const gap = w ? 7 : 9;
    const wide = wordsWidth(one.name, size);
    const beside = (dx: number, dy: number, anchor: string, x0: number): Spot => ({ x: f(x + dx), y: f(y + dy + 4.3), anchor, box: [x + x0, y + dy - 8, x + x0 + wide + 2, y + dy + 7] });
    // At its right, else left, else over or under it.
    const place = [beside(gap, 0, "start", gap - 2), beside(-gap, 0, "end", -gap - wide), beside(0, -14, "middle", -wide / 2), beside(0, 14, "middle", -wide / 2)].find((spot) => !hits(spot.box));
    if (place !== undefined) taken.push(place.box);
    return svg`<circle opacity=${seen} cx=${x} cy=${y} r=${w ? 3.6 : 4.5} fill=${inside ? "#fff" : "none"} stroke="#fff" stroke-width=${inside ? 0 : 2} />${place === undefined ? nothing : svg`<text fill="#fff" x=${place.x} y=${place.y} text-anchor=${place.anchor} fill-opacity=${seen}>${one.name}</text>`}`;
  });
  const id = artId("re");
  const green = c.fuel ? "#f0a13a" : "#3ddc84";
  const circles = now === undefined ? "" : `${[25, 100].filter((far) => far < edge! * 0.9).concat(edge!).map((far) => `<circle cx="${cx}" cy="${cy}" r="${ring(far)}" fill="none" stroke="#fff" stroke-opacity=".1"/>`).join("")}${to === undefined ? "" : `<circle cx="${cx}" cy="${cy}" r="${ring(to)}" fill="${green}" fill-opacity=".07" stroke="#8ff0b8" stroke-width="1.600" stroke-dasharray="3 5" stroke-linecap="round"/>`}<circle cx="${cx}" cy="${cy}" r="${ring(now)}" fill="url(#${id})" stroke="${green}" stroke-width="2.200"/>`;
  const drawn = html`<svg class="art" viewBox=${`0 0 ${f(W)} ${f(H)}`} aria-hidden="true">${unsafeSVG(`<defs>${rg(id, cx, cy, Math.max(1, ring(now ?? 0)), [0, green, 0.05], [0.7, green, 0.14], [1, green, 0.4])}</defs>${circles}`)}${marks}<circle cx=${cx} cy=${cy} r=${w ? 9 : 12} fill=${c.gone ? "#8b909a" : green} /></svg>`;
  const mark = w ? 11 : 15;
  const none = all.length === 0 && !c.gone && !t.sample;
  const room = W * (w ? 0.42 : 0.5);
  const sub: TemplateResult = none ? html`<div class="sub ink ask" style=${`width:${w ? 78 : 104}px`}>Add places in Home Assistant</div>` : line("sub ink", line2, room, size, "color:#ffffffd0");
  return {
    cls: goneCls(c.gone), vars: `--c:${green}`,
    body: html`${drawn}<div class="mid" style=${`left:${f(cx - 12)}px;top:${f(cy - 12)}px`}>${t.symbol(car === undefined ? "house.fill" : "car.fill", mark)}</div><div class="pad"><div class="val ink">${number}${now === undefined ? nothing : html`<small> ${unit}</small>`}</div><div class="end">${line("nm ink", name, room, w ? 13 : 14.5)}${sub}</div></div>`,
  };
};

// ── the windshield: the frost melts while the car warms up ───────────────

interface Frost { phase: "off" | "warming" | "clear" | "cooling" | "running" | "gone"; frosty: boolean; melted: number; big: string; isOut: boolean; word: string | undefined; line: string }
export function frostOf(t: LiveDraw, now = Date.now()): Frost {
  const w = t.box.watch;
  if (t.sample) return { phase: "warming", frosty: true, melted: 0.42, big: "43°", isOut: false, word: "Warming up", line: w ? "To 70°" : "To 70°, about 6 min" };
  const c = cabinOf(t);
  const entity = t.entity;
  const weather = heard(t, "outside");
  const outside = weather?.entity_id.startsWith("weather.") === true ? numberOf(weather, "temperature") : numberOf(weather);
  const celsius = inCelsius(entity) || [heard(t, "temperature")?.attributes?.unit_of_measurement, weather?.attributes?.unit_of_measurement, weather?.attributes?.temperature_unit].includes("°C");
  const frosty = outside !== undefined && outside <= (celsius ? 0 : 32);
  const target = entity?.entity_id.startsWith("climate.") === true ? c.target : undefined;
  const big = c.now ?? outside;
  const base = { frosty, big: big === undefined ? "" : degrees(big), isOut: c.now === undefined && outside !== undefined };
  // How warm it was at the start is not known: the frost goes in ten minutes.
  const gone10 = clamp((minutesSince(entity, now) ?? 0) / 10, 0, 1);
  if (c.gone) return { ...base, phase: "gone", melted: 0, word: undefined, line: "Offline" };
  if (!c.on) {
    const melted = c.now !== undefined && outside !== undefined && target !== undefined && target > outside ? clamp((c.now - outside) / (target - outside), 0, 1) : 0;
    const said = outside === undefined ? "Off" : `${degrees(outside)} outside`;
    return { ...base, phase: "off", melted, word: undefined, line: frosty && melted < 0.95 && !w ? `${said}, frost on the glass` : said };
  }
  if (target === undefined) return { ...base, phase: "running", melted: gone10, word: "Running", line: w ? "" : "Tap to stop" };
  const to = `To ${digits(target)}°`;
  if (entity?.state === "cool" || (c.now !== undefined && c.now > target + (celsius ? 1 : 2))) return { ...base, phase: "cooling", melted: 1, word: "Cooling down", line: to };
  if (c.now !== undefined && c.now >= target - 1) return { ...base, phase: "clear", melted: 1, word: "Warm and clear", line: w ? "Ready to go" : "Ready to go, tap to stop" };
  return { ...base, phase: "warming", melted: gone10, word: "Warming up", line: to };
}

/** A leaf of frost that grows from the edge of the glass. */
function fern(x0: number, y0: number, a0: number, long: number, n: number, bend: number): string {
  let s = "", x = x0, y = y0, a = a0;
  const step = long / n;
  for (let i = 0; i < n; i++) {
    const [x2, y2] = [x + step * Math.cos(a), y + step * Math.sin(a)];
    s += `M${f(x)} ${f(y)}L${f(x2)} ${f(y2)}`;
    const q = long * 0.4 * (1 - i / n) ** 0.8;
    if (i > 0) for (const d of [-1, 1]) {
      const c = a + d * 1.02;
      s += `M${f(x)} ${f(y)}L${f(x + q * Math.cos(c))} ${f(y + q * Math.sin(c))}`;
      if (q > 5) for (const u of [0.35, 0.62]) s += `M${f(x + q * u * Math.cos(c))} ${f(y + q * u * Math.sin(c))}l${f(q * 0.3 * Math.cos(a))} ${f(q * 0.3 * Math.sin(a))}`;
    }
    [x, y, a] = [x2, y2, a + bend];
  }
  return s;
}
const ferns = new Map<string, string>();
/** All of them, made once for each size. */
function frostPath(W: number, g: number, w: boolean): string {
  const key = `${f(W)} ${f(g)} ${w}`;
  let made = ferns.get(key);
  if (made === undefined) {
    const [I, n] = w ? [12, 6] : [22, 9];
    made = times(w ? 22 : 40, (i) => {
      const q = ((i >> 2) + 0.5 + (rnd(i + 3) - 0.5) * 0.7) / (w ? 5.5 : 10);
      const z = g * (0.2 + 0.3 * rnd(i + 17)), v = (rnd(i + 31) - 0.5) * 0.9, u = (rnd(i + 53) - 0.5) * 0.16;
      const e = i % 4;
      return e === 0 ? fern(I + (W - 2 * I) * q, 3, 1.57 + v, z, n, u) : e === 1 ? fern(I - 6 + rnd(i) * 8, g * q, -0.1 + v, z * 1.35, n, u) : e === 2 ? fern(W - I + 6 - rnd(i) * 8, g * q, 3.24 + v, z * 1.35, n, u) : fern(I + (W - 2 * I) * q, g + 4, -1.57 + v, z * 0.9, n, u);
    }).join("");
    if (ferns.size > 24) ferns.clear();
    ferns.set(key, made);
  }
  return made;
}

const frostglass: LiveStill = (t) => {
  const s = frostOf(t);
  const b = t.box;
  const w = b.watch;
  const id = artId("wi");
  const { w: W, h: H } = b;
  const g = H - (w ? 52 : 60) + 8;
  const hx = W * 0.7, hy = g * 0.86, u = w ? Math.min(0.62, g / 82) : Math.min(1.3, Math.max(0.6, g / 101));
  const hot = s.phase === "warming" || s.phase === "running" || (t.sample && s.phase !== "off");
  const k = s.melted;
  const tree = (x: number, y: number, z: number) => `<g transform="translate(${f(x)} ${f(y)}) scale(${z.toFixed(2)})"><path d="M0-52L17-22H9L23 0H-23L-9-22H-17z" fill="#1c2c49"/><path d="M0-52L17-22Q8-27 1-21T-17-22zM-9-22Q0-14 9-22L23 0Q12-6 4 1-10-7-23 0z" fill="#c9d8f0" opacity=".85"/></g>`;
  const house = `<g transform="translate(${f(hx)} ${f(hy)}) scale(${u.toFixed(2)})"><path d="M-46 0V-34H46V0z" fill="#2b2f45"/><path d="M-54-32L0-66 54-32z" fill="#dbe6f7"/><path d="M-46-33L0-61 46-33z" fill="#38405e"/><path d="M-34-24h18v14h-18z" fill="#ffd47e"/><path d="M-25-24v14M-34-17h18" stroke="#6b4a1f" stroke-width="1.500"/><path d="M-4-26H12V0H-4z" fill="#7a4a2e"/><path d="M22-24h16v14H22z" fill="#ffd47e"/><path d="M30-24v14" stroke="#6b4a1f" stroke-width="1.500"/><circle cx="17" cy="-22" r="20" fill="url(#${id}p)"/><circle cx="17" cy="-22" r="2.200" fill="#fff2cc"/></g>`;
  const hole = (x: number) => `<ellipse cx="${f(x)}" cy="${f(g + 2)}" rx="${f(k * W * 0.62)}" ry="${f(k * g * 1.75)}" fill="url(#${id}k)"/>`;
  const glow = (name: string, color: string, more: number, mid = 0) => `<radialGradient id="${id}${name}"><stop offset="${mid}" stop-color="${color}" stop-opacity="${more}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  const ice = !s.frosty || k >= 1 ? "" : `<g mask="url(#${id}m)"><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}i)"/><rect width="${f(W)}" height="${f(g + 8)}" fill="url(#${id}j)"/><path d="${frostPath(W, g, w)}" fill="none" stroke="#fff" stroke-width="${w ? 0.6 : 0.75}" stroke-linecap="round" opacity=".8"/></g>`;
  const [e1, e2, e3, e4] = w ? [9, 12, 26, 7] : [16, 20, 44, 9];
  const frame = `<path d="M0 0H${f(W)}V${f(H)}H0zM${e1} ${f(g + 10)}Q${e2} 34 ${e3} ${e4}Q${f(W / 2)} ${w ? 2 : 3} ${f(W - e3)} ${e4}Q${f(W - e2)} 34 ${f(W - e1)} ${f(g + 10)}z" fill="#0c0d11" fill-rule="evenodd"/><rect x="${f(W / 2 - (w ? 17 : 27))}" y="${w ? -3 : -4}" width="${w ? 34 : 54}" height="${w ? 13 : 21}" rx="${w ? 5 : 8}" fill="#1c1e24" stroke="#ffffff24"/>`;
  const vents = [0.27, 0.73].map((q) => `${hot ? `<ellipse cx="${f(W * q)}" cy="${f(g)}" rx="${f(W * 0.15)}" ry="${w ? 9 : 14}" fill="url(#${id}h)"/>` : ""}`).join("");
  const slots = [0.27, 0.73].map((q) => `<path d="M${f(W * q - (w ? 17 : 30))} ${f(g + (w ? 2 : 3))}q${w ? 17 : 30} -4 ${w ? 34 : 60} 0" stroke="${hot ? "#ffa468" : "#4a4d56"}" stroke-width="2.500" stroke-linecap="round" fill="none"/>`).join("");
  const drawn = `<defs>${lg(`${id}s`, [0, "#101b3c"], [0.7, "#33477c"], [1, "#5d6d9c"])}${glow("k", "#000", 1, 0.62)}<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${f(W)}" height="${f(H)}"><rect width="${f(W)}" height="${f(H)}" fill="#fff"/>${k > 0 ? hole(W * 0.27) + hole(W * 0.73) : ""}</mask>${lg(`${id}d`, [0, "#2f3138"], [0.16, "#191a1f"], [1, "#0b0c0f"])}${lg(`${id}i`, [0, "#e6f1ff", 0.72], [0.5, "#a9c2e6", 0.5], [1, "#dcecff", 0.7])}<radialGradient id="${id}j" cx="50%" cy="46%" r="62%"><stop offset=".35" stop-color="#eef6ff" stop-opacity="0"/><stop offset="1" stop-color="#f3f9ff" stop-opacity=".75"/></radialGradient>${glow("h", "#ff7a35", 0.8)}${glow("p", "#ffe0a0", 0.75)}</defs><rect width="${f(W)}" height="${f(H)}" fill="url(#${id}s)"/>${stars(w ? 14 : 26, (i) => rnd(i + 80) * W, (i) => rnd(i + 140) * g * 0.55, 0.7)}<circle cx="${f(W * 0.36)}" cy="${f(g * 0.27)}" r="${w ? 6 : 9}" fill="#f4f0dc"/>${tree(W * 0.12, hy, u * 1.05)}${tree(W * 0.24, hy + 2, u * 0.75)}${tree(W * 0.92, hy, u * 1.15)}${house}<path d="M0 ${f(hy)}Q${f(W * 0.3)} ${f(hy - 7 * u)} ${f(W * 0.55)} ${f(hy)}T${f(W)} ${f(hy - 2)}V${f(H)}H0z" fill="#a9bbdc"/><path d="M${f(hx - 2 * u)} ${f(hy)}L${f(W * 0.34)} ${f(H)}H${f(W * 0.74)}L${f(hx + 14 * u)} ${f(hy)}z" fill="#7d8fb4"/>${ice}${frame}${vents}<path d="M0 ${f(g + 3)}Q${f(W / 2)} ${f(g - 9)} ${f(W)} ${f(g + 3)}V${f(H)}H0z" fill="url(#${id}d)"/>${slots}`;
  const side = w ? 14 : 17;
  const room = W - 2 * side - (s.big === "" ? 0 : Math.max(s.big.length * (w ? 12 : 15), s.isOut ? 44 : 0) + 8);
  const name = s.word ?? called(t, "Warm up", ["climate", "climate control", "heating", "cabin"]);
  // The number is the one outside then, and the line does not say it again.
  const line2 = s.isOut && s.phase === "off" ? (s.frosty && !w ? "Frost on the glass" : "Off") : s.line;
  return {
    cls: goneCls(s.phase === "gone", hot ? "on" : ""), vars: "--c:#ff7a35",
    body: html`${scene(b, drawn)}<div class="pad" style=${w ? "padding:0 14px 6px" : "padding:0 17px 12px"}><div class="end row" style="align-items:flex-end"><div class="col sp">${two(b, name, line2, room)}</div>${s.big === "" ? nothing : html`<div style="text-align:right;flex:none"><div class="val ink">${s.big}</div>${s.isOut ? html`<div class="sub ink">outside</div>` : nothing}</div>`}</div></div>`,
  };
};

export const carStills = { walnutdash, flipkey, reachring, frostglass };

export const CAR_LOOK_STYLES = `
.root .k-walnutdash{background:#59301a}.k-walnutdash .art text{font-family:inherit;font-weight:600;fill:#f6e7c4;text-anchor:middle}.k-walnutdash .lm{position:absolute;display:grid;grid-template-columns:1fr 1fr;gap:9px 12px;justify-items:center}.k-walnutdash .lm.one{grid-template-columns:1fr}.k-walnutdash .lm span{color:#ffffff2e}.k-walnutdash .lm .g{color:#58e08a}.k-walnutdash .lm .y{color:#ffc53d}.k-walnutdash .lm .r{color:#ff7a3d}
.k-flipkey .bt3{position:absolute;display:grid;place-items:center;border-radius:14px;background:linear-gradient(#3a3d45,#24262c);box-shadow:inset 0 1px 0 #ffffff38,inset 0 -2px 3px #0008,0 1px 2px #000a;color:#ffffffc8}.k-flipkey .bt3.o{color:var(--c)}.k-flipkey .bt3 svg{display:block}
.root .k-reachring{background:radial-gradient(90% 80% at 55% 52%,#1f3a35,#101a1c 75%)}.k-reachring .art text{font-family:inherit;font-weight:600;font-size:12.5px;paint-order:stroke;stroke:#17332c;stroke-width:4px;stroke-linejoin:round}.wx .k-reachring .art text{font-size:11.5px}.k-reachring .mid{position:absolute;width:24px;height:24px;display:grid;place-items:center;color:#0c1f16}.root .k-reachring .ask{white-space:normal;color:#ffffffd0;overflow:visible}
.root .k-frostglass{background:#0a0d14}
`;
