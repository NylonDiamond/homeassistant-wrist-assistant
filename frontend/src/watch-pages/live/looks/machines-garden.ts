// The stills of the flower bed, the fish tank and the chicken coop.

import { type TemplateResult, html, nothing } from "lit";
import { lampOf, isDay } from "../room.js";
import { firstFit, line } from "../fit.js";
import { digits, plainName } from "../words.js";
import type { LiveEntity } from "../../live-tiles.js";
import { type LiveDraw, type LiveStill, art, artId, called, markKey, clamp, cut, degrees, f, given, goneCls, isGone, lg, mix, numberOf, rnd, scene, sensorOf, stars, times, two, twoBeside } from "./machines-kit.js";

// ── the flower bed: water makes it bloom ─────────────────────────────────

type Flower = "rose" | "lav" | "daisy" | "tulip";
const FLOWERS: readonly Flower[] = ["rose", "lav", "daisy", "tulip"];
const COLORS: Readonly<Record<Flower, string>> = { rose: "#ef5d78", lav: "#a47bf0", daisy: "#ffffff", tulip: "#ff9438" };
/** The stems of a bed: where, how high and how they lean. */
const STEMS: Readonly<Record<Flower, readonly (readonly [x: number, high: number, lean: number])[]>> = {
  tulip: [[-19, 46, -5], [-6, 58, -2], [8, 50, 3], [21, 42, 7]], rose: [[-17, 42, -6], [1, 56, 0], [19, 44, 7]], daisy: [[-21, 40, -7], [-7, 54, -2], [8, 46, 3], [21, 56, 6]], lav: [[-20, 28, -9], [-10, 36, -5], [0, 41, 0], [10, 35, 5], [20, 28, 9]],
};
/** One flower, `m` how fresh it is. */
const HEADS: Readonly<Record<Flower, (c: string, m: number) => string>> = {
  tulip: (c, m) => {
    const d = mix("#7d6a52", c, 0.35 + 0.65 * m), l = mix(d, "#ffffff", 0.25), o = m * 5;
    return `<path d="M0 2C-9 2-11-7-${f(8 + o * 0.6)}-17C-4-13-2-15 0-19 2-15 4-13 ${f(8 + o * 0.6)}-17 11-7 9 2 0 2z" fill="${mix(d, "#000000", 0.18)}"/><path d="M0 2C-7 1-9-8-${f(5 + o)}-18Q0-12 0 2z" fill="${d}"/><path d="M0 2C7 1 9-8 ${f(5 + o)}-18Q0-12 0 2z" fill="${l}"/>`;
  },
  rose: (c, m) => {
    const d = mix("#7d6a52", c, 0.35 + 0.65 * m), l = mix(d, "#ffffff", 0.22), k = mix(d, "#2a0010", 0.3), o = m * 2.5;
    return `<path d="M-6 1Q0 6 6 1L3 5h-6z" fill="${mix("#7d6a52", "#3f8a3f", m)}"/><path d="M${f(-9 - o)}-11Q${f(-7 - o)}-18 0-18T${f(9 + o)}-11Q6 0 0 0T${f(-9 - o)}-11z" fill="${k}"/><ellipse cy="-13" rx="${f(6.4 + o * 0.5)}" ry="4.600" fill="${l}"/><path d="M-3.500-13q.5-2.600 3.500-2.600t3.400 2.200-2.800 2.200-2.200-1.700 2-1" fill="none" stroke="${k}" stroke-width="1.300" stroke-linecap="round"/><path d="M${f(-9 - o)}-12Q${f(-12 - o)}-1-3 2.500 1 3 2 2-4-4-5-11-7-14 ${f(-9 - o)}-12z" fill="${d}"/><path d="M${f(9 + o)}-12Q${f(12 + o)}-1 3 2.500 0 3-2 2 4-4 5-11 7-14 ${f(9 + o)}-12z" fill="${mix(d, "#ffffff", 0.12)}"/><path d="M-6-9.500Q0-5.500 6-9.500 6.500-1 0 2.500-6.500-1-6-9.500z" fill="${mix(d, "#ffffff", 0.06)}"/><path d="M-6-9.500Q0-5.500 6-9.500M${f(-9 - o)}-12Q-7-13.500-5-11M${f(9 + o)}-12Q7-13.500 5-11" stroke="${mix(d, "#ffffff", 0.5)}" stroke-width="1.200" stroke-linecap="round" fill="none"/>`;
  },
  daisy: (c, m) => {
    const d = mix("#8d7f66", c, 0.3 + 0.7 * m);
    return `${times(11, (i) => `<ellipse cy="-7.500" rx="2.700" ry="6.500" transform="translate(0 -6) rotate(${f((i * 360) / 11)})" fill="${i % 2 ? d : mix(d, "#b8b2c8", 0.25)}"/>`).join("")}<circle cy="-6" r="4.200" fill="${mix("#7d6a3a", "#f5b82e", m)}"/><circle cx="-1" cy="-7" r="1.800" fill="#ffe08a" opacity=".7"/>`;
  },
  lav: (c, m) => {
    const d = mix("#77705f", c, 0.25 + 0.75 * m);
    return `${times(7, (i) => { const y = -i * 4.6, q = 1 - i * 0.1; return `<ellipse cx="${f(-3 * q)}" cy="${f(y)}" rx="${f(3.3 * q)}" ry="2.700" transform="rotate(-28 ${f(-3 * q)} ${f(y)})" fill="${d}"/><ellipse cx="${f(3 * q)}" cy="${f(y - 1.5)}" rx="${f(3.3 * q)}" ry="2.700" transform="rotate(28 ${f(3 * q)} ${f(y - 1.5)})" fill="${mix(d, "#ffffff", 0.2)}"/>`; }).join("")}<circle cy="-32" r="2" fill="${mix(d, "#ffffff", 0.25)}"/>`;
  },
};

export interface Bed { name: string; flower: Flower; soil: number | undefined; runs: boolean; gone: boolean }
const VALVE = ["water valve", "valve", "irrigation", "sprinklers", "sprinkler", "watering", "drip"];
const DROP = new Set(["valve", "water", "irrigation", "sprinkler", "sprinklers", "watering", "drip", "bed", "beds", "zone", "the", "soil", "moisture", "sensor", "switch"]);
const plainWords = (one: LiveEntity): string[] => String(one.attributes?.friendly_name ?? one.entity_id.split(".")[1]).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word !== "" && !DROP.has(word));

/** The soil sensor of each bed: the one with its name, else the only one of the
 * only bed. No sensor is of two. */
export function soilsOf(beds: readonly LiveEntity[], sensors: readonly LiveEntity[]): Map<string, LiveEntity> {
  const out = new Map<string, LiveEntity>();
  let free = [...sensors];
  for (const bed of beds) {
    const mine = plainWords(bed);
    const fits = mine.length === 0 ? [] : free.filter((one) => { const theirs = new Set(plainWords(one)); return mine.every((word) => theirs.has(word)); });
    if (fits.length !== 1) continue;
    out.set(bed.entity_id, fits[0]!);
    free = free.filter((one) => one !== fits[0]);
  }
  if (beds.length === 1 && out.size === 0 && free.length === 1) out.set(beds[0]!.entity_id, free[0]!);
  return out;
}
/** By its name, else the four by turns. */
export function flowerOf(name: string, place: number): Flower {
  const said = name.toLowerCase();
  return /rose(?!mary)/.test(said) ? "rose" : /lavender/.test(said) ? "lav" : /dais/.test(said) ? "daisy" : /tulip/.test(said) ? "tulip" : FLOWERS[place % 4]!;
}
const upright = (one: Bed, dry: number): number => (one.soil === undefined ? 1 : clamp(one.soil / Math.max(1, 2 * dry), 0, 1));
const isMany = (name: string): boolean => /[^su]s$/i.test(name);

/** What the tile says, the first that is so. */
export function bedWords(beds: readonly Bed[], dry: number, name: string, watch: boolean, more = 0): string {
  const said = (): string => {
    if (beds.length === 0) return "Pick your beds";
    if (beds.every((one) => one.gone)) return "Offline";
    // How long it still runs is in Home Assistant's timers, not in its states.
    const runs = beds.find((one) => one.runs);
    if (runs !== undefined) return watch ? `${runs.name}, on` : "Watering";
    const thirsty = beds.filter((one) => one.soil !== undefined && one.soil < dry).sort((x, y) => x.soil! - y.soil!)[0];
    if (thirsty !== undefined) return `${thirsty.name} ${isMany(thirsty.name) ? "are" : "is"} thirsty`;
    if (!beds.every((one) => one.soil !== undefined)) return watch ? "Tap to water" : name;
    return watch || name === "" ? "All happy" : `${name}, all happy`;
  };
  return more > 0 ? `${said()}, ${more} more` : said();
}

const SAMPLE_BEDS: readonly Bed[] = ([["Roses", 72], ["Lavender", 13], ["Daisies", 58], ["Tulips", 86]] as const).map(([name, soil], i) => ({ name, flower: FLOWERS[i]!, soil, runs: false, gone: false }));

const thirstbeds: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const dry = typeof t.option("dry") === "number" ? (t.option("dry") as number) : 30;
  const own = sensorOf(t, "valve", "switch");
  const valves = [...(own === undefined ? [] : [own]), ...t.role("zones").filter((one) => one.entity_id !== own?.entity_id)];
  const soils = soilsOf(valves, t.role("moisture"));
  const all: Bed[] = t.sample ? [...SAMPLE_BEDS] : valves.map((one, i) => {
    const name = cut(one === t.entity && given(t) === "" ? t.name : t.nameOf(one), VALVE);
    return { name: name.charAt(0).toUpperCase() + name.slice(1), flower: flowerOf(plainName(one), i), soil: numberOf(soils.get(one.entity_id)), runs: /^(open|opening|on)$/.test(one.state ?? ""), gone: isGone(one) };
  });
  // The one that is watered, then the driest, where four have no room for all.
  const order = all.length <= 4 ? all : [...all].sort((x, y) => Number(y.runs) - Number(x.runs) || upright(x, dry) - upright(y, dry));
  const beds = order.slice(0, 4);
  const name = given(t) !== "" ? given(t) : t.sample ? "Front bed" : all.length === 1 ? all[0]!.name : "Garden";
  const words = bedWords(beds, dry, name, w, all.length - beds.length);
  const gone = all.length > 0 && all.every((one) => one.gone);
  const { w: W, h: H } = b;
  const id = artId("be");
  const gy = f(H - (w ? 33 : 52));
  const k = clamp((gy - (w ? 14 : 36)) / 74, 0.5, w ? 0.78 : 1.35);
  const drawnBeds: readonly Bed[] = beds.length > 0 ? beds : [{ name: "", flower: "rose", soil: 0, runs: false, gone: true }];
  const sw = W / drawnBeds.length;
  const hedge = times(Math.ceil(W / 13) + 1, (i) => `<circle cx="${i * 13}" cy="${f(gy - (w ? 22 : 34) + rnd(i + 7) * 9)}" r="${f(11 + rnd(i) * 6)}"/>`).join("");
  const plant = (one: Bed, i: number, x: number): string => {
    const q = beds.length === 0 ? 0 : upright(one, dry);
    const green = mix("#8a7a4a", "#4f9a4b", q), dark = mix(green, "#0d1f10", 0.45);
    const stems = beds.length === 0 ? "" : STEMS[one.flower].map(([dx, h, a], j) => {
      const h1 = h * (0.78 + 0.22 * q);
      const lean = a * (1 + (1 - q) * 2.2) + (1 - q) * (j % 2 ? 16 : -18) * 0.55;
      const leaf = one.flower === "lav" ? "" : `<path d="M0 ${f(-h1 * 0.3)}q${j % 2 ? 11 : -11}-3 ${j % 2 ? 13 : -13}-14q${j % 2 ? -11 : 11} 2 ${j % 2 ? -13 : 13} 14z" fill="${j % 2 ? green : mix(green, "#ffffff", 0.12)}"/>`;
      return `<g transform="translate(${f(dx * 0.55)} 0) rotate(${f(lean)})"><path d="M0 2Q${f(dx * 0.05)} ${f(-h1 / 2)} 0 ${f(-h1)}" stroke="${green}" stroke-width="2.300" fill="none" stroke-linecap="round"/>${leaf}<g transform="translate(0 ${f(-h1 + (one.flower === "lav" ? 14 : 2))}) rotate(${f((1 - q) * (j % 2 ? 62 : -62))}) scale(${(0.58 + 0.42 * q).toFixed(2)})">${HEADS[one.flower](COLORS[one.flower], q)}</g></g>`;
    }).join("");
    const grass = times(9, (j) => `<path d="M${f((j - 4) * 5.4)} 4q${f((j - 4) * 1.6)}-${f(8 + rnd(i * 9 + j) * 8)} ${f((j - 4) * 2.6)}-${f(13 + rnd(i * 9 + j) * 10)}" stroke="${j % 2 ? green : dark}" stroke-width="3" fill="none" stroke-linecap="round"/>`).join("");
    return `<g transform="translate(${f(x)} ${f(gy + 2)}) scale(${k.toFixed(2)})">${stems}${beds.length === 0 ? "" : grass}</g>`;
  };
  // A bed with much room has its flowers more than once.
  const each = Math.max(1, Math.round(sw / (w ? 56 : 95)));
  const drawn = drawnBeds.map((one, i) => {
    const x = sw * (i + 0.5);
    const earth = `<ellipse cx="${f(x)}" cy="${f(gy + 4)}" rx="${f(sw * 0.44)}" ry="${w ? 6 : 9}" fill="${mix("#7a5a3a", "#22140c", one.soil === undefined ? 0.6 : clamp((one.soil / 100) * 1.2, 0, 1))}"/>`;
    const rain = one.runs ? `<g stroke="#c9ecff" stroke-width="${w ? 1.5 : 1.9}" stroke-linecap="round" stroke-dasharray="6 20" fill="none">${[-0.38, -0.23, -0.08, 0.08, 0.23, 0.38].map((o, j) => `<path stroke-dashoffset="${j * 9}" d="M${f(x + o * sw * 0.5)} ${f(gy - (w ? 62 : 92))}q${f(o * sw * 0.45)} ${w ? 26 : 38} ${f(o * sw * 0.55)} ${w ? 62 : 94}"/>`).join("")}</g>` : "";
    return earth + times(each, (j) => plant(one, i * 3 + j, x + (j - (each - 1) / 2) * (sw / each) * 0.86)).join("") + rain;
  }).join("");
  const labels = w || beds.length === 0 ? nothing : beds.map((one, i) => {
    const amber = one.soil !== undefined && one.soil < dry && !one.runs;
    const value = one.gone ? "Offline" : one.soil === undefined ? (one.runs ? "On" : "") : `${Math.round(one.soil)}%`;
    return html`<div class="lb" style=${`left:${f(sw * i)}px;width:${f(sw)}px;bottom:9px`}>${line("sub ink", one.name, sw - 8, 12.5, `color:${amber ? "#ffc07a" : "#ffffffc8"}`)}${value === "" ? nothing : line("nm ink", value, sw - 8, 14.5, amber ? "color:#ffc07a" : "")}</div>`;
  });
  const body = `<defs>${lg(`${id}e`, [0, "#4a3424"], [1, "#1c120b"])}${lg(`${id}h`, [0, "#000", 0.5], [1, "#000", 0])}</defs><g fill="#24433c">${hedge}<rect y="${f(gy - (w ? 22 : 32))}" width="${f(W)}" height="60"/></g><path d="M0 ${gy}Q${f(W / 4)} ${f(gy - 6)} ${f(W / 2)} ${gy}T${f(W)} ${gy}V${f(H)}H0z" fill="url(#${id}e)"/>${drawn}<rect width="${f(W)}" height="${w ? 34 : 52}" fill="url(#${id}h)"/>`;
  return { cls: goneCls(gone), vars: "--c:#4ab8ff", body: html`${scene(b, body)}${labels}<div class="pad"><div class=${w ? "end" : ""} style=${w ? "text-align:center" : ""}>${line("nm ink", words, W - (w ? 20 : 28), w ? 13 : 14.5)}</div></div>` };
};

// ── the fish tank: the lamp is the day down there ────────────────────────

const fish = (c1: string, c2: string, k: number): string => `<g transform="scale(${f(k * 100) / 100})"><path d="M-13 0L-25-9Q-22 0-25 9z" fill="${c2}"/><path d="M-3-8Q4-17 11-7zM-2 8Q2 14 7 7z" fill="${c2}"/><path d="M-15 0Q-4-11 9-8 18-5 19 0 18 5 9 8-4 11-15 0z" fill="${c1}"/><path d="M-13-1Q-2-9 9-7 15-5 18-1-2-3-13-1z" fill="#fff" opacity=".3"/><circle cx="12.500" cy="-1.800" r="2.400" fill="#fff"/><circle cx="13" cy="-1.800" r="1.400" fill="#111"/><path d="M4-1q-5 3-2 6" stroke="${c2}" stroke-width="1.500" fill="none"/></g>`;

interface Tank { gone: boolean; on: boolean; light: number; number: string; line: string }
export function tankOf(t: LiveDraw): Tank {
  const w = t.box.watch;
  if (t.sample) return { gone: false, on: true, light: 0.25 + 0.85 * 0.75, number: "78°", line: w ? "Light on" : "Light 85%, pH 7.1" };
  const lamp = sensorOf(t, "light", "switch") ?? t.role("light")[0];
  const heat = sensorOf(t, "sensor") ?? t.role("temperature")[0];
  const s = lampOf(lamp);
  const lost = lamp !== undefined && s.gone;
  // With no light it is always day.
  const on = lamp === undefined || (!lost && s.on);
  const acid = numberOf(t.role("water").find((one) => one.attributes?.device_class === "ph" || /\bph\b/.test(plainName(one))));
  const temp = numberOf(heat);
  const words = lamp === undefined ? [] : [lost ? (w ? "Not known" : "Light not known") : !on ? "Night" : s.slides && !w ? `Light ${s.v}%` : "Light on"];
  if (acid !== undefined && !w) words.push(`pH ${digits(acid)}`);
  const known = [lamp, heat].filter((one) => one !== undefined);
  const gone = known.length > 0 && known.every(isGone);
  return { gone, on, light: on ? 0.25 + 0.75 * (lamp !== undefined && s.slides ? s.v / 100 : 1) : 0, number: heat === undefined ? "" : temp === undefined ? "?" : degrees(temp), line: gone ? "Offline" : heat !== undefined && temp === undefined ? "Not reachable" : words.join(", ") };
}

const aquaglass: LiveStill = (t) => {
  const s = tankOf(t);
  const b = t.box;
  const w = b.watch;
  const { w: W, h: H } = b;
  const id = artId("ta");
  const l = s.light;
  const k = w ? 0.62 : 1;
  const gy = f(H - (w ? 20 : 30));
  const weed = (x: number, h: number, c: string, n: number) => times(n, (i) => {
    const o = (i - (n - 1) / 2) * 7 * k;
    return `<path d="M${f(x + o * 0.4)} ${f(gy + 6)}Q${f(x + o * 1.4 - 5 * k)} ${f(gy - h * k * 0.45)} ${f(x + o * 1.7)} ${f(gy - h * k * (1 - (Math.abs(o) * 0.02) / k))}Q${f(x + o * 1.4 + 5 * k)} ${f(gy - h * k * 0.4)} ${f(x + o * 0.4 + 3 * k)} ${f(gy + 6)}z" fill="${i % 2 ? c : mix(c, "#0b2a1a", 0.35)}"/>`;
  }).join("");
  const gravel = times(Math.ceil(W / 5), (i) => `<ellipse cx="${f(i * 5 + rnd(i) * 4)}" cy="${f(gy + 4 + rnd(i + 20) * (H - gy) * 0.5)}" rx="${f(3 + rnd(i + 9) * 2)}" ry="${f(2.2 + rnd(i + 5))}" fill="${["#d9c08d", "#bfa06c", "#e8d6ac", "#a5875a"][i % 4]}"/>`).join("");
  const swims = (x: number, y: number, inside: string) => `<g transform="translate(${f(W * x)} ${f(H * y * deep)})">${inside}</g>`;
  const school = ([[0, 0], [-15, 8], [-12, -9], [-27, 1]] as const).map(([x, y]) => `<g transform="translate(${f(x * k)} ${f(y * k)})">${fish("#3f9dff", "#ff4f4f", 0.42 * k)}</g>`).join("");
  const rays = `<g opacity="${(l * 0.8).toFixed(2)}" fill="url(#${id}r)"><path d="M${f(W * 0.18)} 0h${f(W * 0.12)}L${f(W * 0.2)} ${f(H)}H${f(-W * 0.1)}zM${f(W * 0.42)} 0h${f(W * 0.16)}L${f(W * 0.62)} ${f(H)}H${f(W * 0.34)}zM${f(W * 0.72)} 0h${f(W * 0.1)}L${f(W * 1.08)} ${f(H)}H${f(W * 0.84)}z" opacity=".55"/></g>`;
  const stone = `<path d="M${f(W * 0.52)} ${f(gy + 8)}q${f(3 * k)} ${f(-34 * k)} ${f(26 * k)} ${f(-36 * k)}t${f(34 * k)} ${f(18 * k)}q${f(10 * k)} ${f(6 * k)} ${f(8 * k)} ${f(18 * k)}z" fill="#4e5a66"/><path d="M${f(W * 0.52 + 7 * k)} ${f(gy - 18 * k)}q${f(10 * k)} ${f(-10 * k)} ${f(22 * k)} ${f(-9 * k)}" stroke="#a9b8c4" stroke-width="2" fill="none" opacity=".6"/>`;
  const whole2 = `width="${f(W)}" height="${f(H)}"`;
  const tall = Math.min(1, H / 186);
  // They swim over the words, also in a low tank.
  const deep = Math.min(1, (H - (w ? 44 : 50) - 10 * k) / (H * 0.575));
  const drawn = `<defs>${lg(`${id}n`, [0, "#0d2c58"], [1, "#061226"])}${lg(`${id}d`, [0, "#6fe0ee"], [0.45, "#1f9cc4"], [1, "#0b4f7e"])}${lg(`${id}r`, [0, "#fff", 0.4], [1, "#fff", 0])}${lg(`${id}t`, [0, "#04263f", 0.55], [1, "#04263f", 0])}</defs><rect ${whole2} fill="url(#${id}n)"/><rect ${whole2} fill="url(#${id}d)" opacity="${l.toFixed(2)}"/>${rays}${weed(W * 0.12, (w ? 92 : 104) * (w ? 1 : tall), "#3fae5c", 5)}${weed(W * 0.9, (w ? 74 : 82) * (w ? 1 : tall), "#d0584f", 5)}${stone}${weed(W * 0.5, w ? 34 : 40, "#78c85a", 4)}<rect y="${gy}" width="${f(W)}" height="${f(H - gy)}" fill="#8f7347"/>${gravel}<g fill="#fff" fill-opacity=".5">${times(4, (i) => `<circle cx="${f(W * 0.74 + (i % 2) * 6)}" cy="${f(gy - 20 * k - i * 24 * k)}" r="${f((1.6 + (i % 3) * 0.8) * k)}"/>`).join("")}</g><g opacity="${s.on ? 1 : 0.72}">${swims(0.2, 0.33, fish("#ff8a2b", "#e0551a", 1.05 * k))}${swims(0.27, 0.575, fish("#ffd34d", "#e79a1e", 0.8 * k))}${swims(0.46, 0.49, school)}</g><rect ${whole2} fill="#040c1e" opacity="${((1 - l) * 0.42).toFixed(2)}"/><rect width="${f(W)}" height="${w ? 42 : 56}" fill="url(#${id}t)"/><rect width="${f(W)}" height="${w ? 4 : 6}" fill="#15181d"/><rect x="${f(W * 0.2)}" y="${w ? 4 : 6}" width="${f(W * 0.6)}" height="${w ? 1.6 : 2.4}" rx="1" fill="${s.on ? "#fff" : "#ffffff30"}"/>`;
  const name = called(t, t.sample ? "Fish tank" : "Aquarium", ["water temperature", "temperature", "light", "lights"], t.entity ?? t.role("light")[0] ?? t.role("temperature")[0]);
  return {
    cls: goneCls(s.gone, s.on ? "on" : ""), vars: "--c:#2fb6d6",
    body: html`${scene(b, drawn)}<div class="foot" style=${`height:${w ? 50 : 70}px;background:linear-gradient(transparent,#00101ca8 50%,#000c1699)`}></div><div class="pad"><div class="row" style=${`justify-content:flex-end;margin-top:${w ? 2 : 4}px`}>${s.number === "" ? nothing : html`<div class="val ink">${s.number}</div>`}</div><div class="end">${two(b, name, s.line, W - (w ? 20 : 28))}</div></div>`,
  };
};

// ── the coop: is the little door shut, and how many eggs ─────────────────

const hen = (x: number, y: number, k: number, c: string, left = false): string => `<g transform="translate(${f(x)} ${f(y)}) scale(${left ? -k : k} ${k})"><path d="M-6 7v7M1 7v7M-8 14h4M-1 14h4" stroke="#e0922e" stroke-width="1.800" stroke-linecap="round"/><path d="M-17-9Q-15 9-2 9T12-4Q15-9 12-14 7-18 4-12 1-5-6-6-13-6-17-9z" fill="${c}"/><path d="M-10-1q6 7 13 0" fill="none" stroke="#0003" stroke-width="2" stroke-linecap="round"/><path d="M4-15q0-5 3-3 1-4 3-1 3-2 3 3z" fill="#e2453c"/><path d="M13-12l5 2-5 2z" fill="#f0a92e"/><circle cx="9.500" cy="-11.500" r="1.300" fill="#1a1412"/><path d="M12-8q2 2 0 4-2-1-1-4z" fill="#e2453c"/></g>`;
const egg = (x: number, y: number, c: string): string => `<path d="M${x} ${y - 6.5}c4 0 5.500 5 5.500 7.500s-2.300 5-5.500 5-5.500-2.500-5.500-5S${x - 4} ${y - 6.5} ${x} ${y - 6.5}z" fill="${c}"/><path d="M${x - 2.5} ${y - 1.5}q0-2.500 1.800-3" stroke="#fff" stroke-width="1.100" stroke-linecap="round" fill="none" opacity=".8"/>`;
const NEST = [[95, 87], [102.5, 85], [109, 88], [99, 80], [106, 79.5]] as const;
const SHELLS = ["#f7ead6", "#e5bf95", "#fff7ea", "#dcae82", "#f4e0c4"] as const;

interface Coop { open: number | undefined; word: string; late: boolean; day: boolean; eggs: number | undefined }
export function coopOf(t: LiveDraw): Coop {
  const w = t.box.watch;
  if (t.sample) return { open: 0, word: "Shut", late: false, day: false, eggs: 4 };
  const e = t.entity;
  const state = e?.state ?? "";
  const sun = t.state("sun.sun");
  const day = isDay(sun);
  const eggs = t.role("eggs").length > 0 ? numberOf(t.role("eggs")[0]) : t.answers.mark(markKey(t, "eggs", "day"))?.n;
  const base = { day, eggs: eggs === undefined ? undefined : Math.max(0, Math.round(eggs)) };
  if (isGone(e)) return { ...base, open: undefined, word: state === "unavailable" ? "Offline" : "Not known", late: false };
  const moves = state === "opening" || state === "closing";
  const open = clamp(numberOf(e, "current_position") ?? (moves ? 50 : state === "open" ? 100 : 0), 0, 100);
  const word = moves ? (state === "opening" ? "Opening" : "Shutting") : open <= 2 ? "Shut" : open >= 98 ? (w ? "Open" : "Door open") : w || Math.abs(open - 50) > 15 ? `${Math.round(open)}%${w ? "" : " open"}` : "Half open";
  return { ...base, open, word, late: open > 2 && sun?.state === "below_horizon" };
}

const hencoop: LiveStill = (t) => {
  const s = coopOf(t);
  const b = t.box;
  const w = b.watch;
  const { w: W, h: H } = b;
  const id = artId("cp");
  const tx = w ? 35 : 46;
  const k = Math.min((W - 6) / 138, (H - tx - (w ? 2 : 4)) / 118);
  const ox = W / 2 - 69 * k, oy = H - tx - 116 * k;
  const o = (s.open ?? 0) / 100;
  const boards = times(8, (i) => `M24 ${46 + i * 7}h90`).join("");
  const sky = s.day ? `<circle cx="${f(W * 0.16)}" cy="${f(H * 0.15)}" r="${w ? 7 : 10}" fill="#fff3c4"/>` : stars(20, (i) => rnd(i + 40) * W, (i) => rnd(i + 90) * H * 0.42, 0.7);
  const door = `<path d="M48 103V74q0-14 15-14t15 14v29z" fill="#f2e6d0"/><g clip-path="url(#${id}d)"><rect x="50" y="60" width="26" height="44" fill="url(#${id}g)"/>${o < 0.96 ? hen(62, 90, 0.72, "#7a3e1c") : ""}<g transform="translate(0 ${f(-o * 42)})"><rect x="49" y="60" width="28" height="44" fill="#7a5a3c"/><path d="M58 60v44M67 60v44" stroke="#3d2a19" stroke-width="1.500"/><path d="M50 72h26M50 94h26" stroke="#a98660" stroke-width="3.500"/><circle cx="63" cy="83" r="2.600" fill="#e8d3b0"/></g></g><path d="M50 104h26l7 13H43z" fill="#8a5f3a"/><path d="M48 108h30M45 113h36" stroke="#4a2f1a" stroke-width="1.500"/>`;
  const nest = `<path d="M86 66h31v4H86z" fill="#f2e6d0"/><path d="M87 70h29v27H87z" fill="#3a1a0c"/><path d="M87 97q-1-13 14.500-13T116 97z" fill="#c99b4a"/>${NEST.slice(0, Math.min(5, s.eggs ?? 0)).map(([x, y], i) => egg(x, y, SHELLS[i]!)).reverse().join("")}<path d="M85 97h33v6H85z" fill="#f2e6d0"/><path d="M88 96l6-4M96 97l5-5M105 97l4-5M112 97l3-4" stroke="#e8c67a" stroke-width="1.500" stroke-linecap="round"/>`;
  const drawn = `<defs>${lg(`${id}w`, [0, "#a5562f"], [1, "#6f3319"])}${lg(`${id}g`, [0, "#ffe2a0"], [1, "#e89a3a"])}${lg(`${id}r`, [0, "#5b6070"], [1, "#363a48"])}${s.day ? lg(`${id}h`, [0, "#6f9c55"], [1, "#2c4526"]) : lg(`${id}h`, [0, "#3a5136"], [1, "#121c14"])}<clipPath id="${id}d"><path d="M50 103V74q0-12 13-12t13 12v29z"/></clipPath></defs>${sky}<path d="M0 ${f(oy + 108 * k)}Q${f(W * 0.4)} ${f(oy + 101 * k)} ${f(W)} ${f(oy + 109 * k)}V${f(H)}H0z" fill="url(#${id}h)"/><g transform="translate(${f(ox)} ${f(oy)}) scale(${k.toFixed(3)})"><path d="M30 100v13M108 100v13" stroke="#4a2413" stroke-width="6"/><path d="M20 38L69 6l49 32v65H20z" fill="url(#${id}w)"/><path d="${boards}" stroke="#4a2010" stroke-opacity=".5" stroke-width="1.300"/><path d="M8 43L69 2l61 41-5 6L69 12 13 49z" fill="url(#${id}r)"/><path d="M8 43L69 2l61 41" fill="none" stroke="#aab2c8" stroke-width="1.600"/><circle cx="69" cy="31" r="8" fill="#ffe2a0"/><path d="M69 23v16M61 31h16" stroke="#6f3319" stroke-width="2"/>${door}${nest}${o >= 0.6 ? hen(22, 104, 0.82, "#f1ebe0", true) : ""}${o >= 0.85 ? hen(112, 106, 0.74, "#c56a35") : ""}</g>`;
  const count = s.eggs === undefined ? "" : w ? String(s.eggs) : `${s.eggs} ${s.eggs === 1 ? "egg" : "eggs"}`;
  const right: TemplateResult | typeof nothing = count === "" ? nothing : html`<div class="nm ink" style="flex:none;display:flex;align-items:center;gap:4px">${count}${w ? art(`<svg width="10" height="13" viewBox="0 0 12 15" aria-hidden="true"><path d="M6 0c4 0 6 5.500 6 9s-2.500 6-6 6-6-2.500-6-6 2-9 6-9z" fill="#f7ead6"/></svg>`) : nothing}</div>`;
  const side = w ? 20 : 26;
  const full = W - side;
  const room = full - (count === "" ? 0 : (w ? count.length * 8 + 14 : count.length * 7.6) + 6);
  // "Chicken Coop" is "Coop" where the whole has no room.
  const whole3 = called(t, "Coop");
  const name = firstFit(full, w ? 13 : 14.5, whole3, whole3.replace(/(^|\s)(the )?(chicken|hen)s? /i, "$1").replace(/^./, (c) => c.toUpperCase()));
  return {
    cls: goneCls(s.open === undefined, `${s.day ? "day" : ""}${s.late ? " late" : ""}`.trim()), vars: `--c:${s.late ? "#ffb03d" : "#e9c98a"}`,
    body: html`${scene(b, drawn)}<div class="foot"></div><div class="pad" style=${w ? "" : "padding:12px 13px"}><div class="end">${twoBeside(b, name, s.word, right, full - room, full, s.late ? "color:#ffc07a" : "color:#ffffffd0")}</div></div>`,
  };
};

export const gardenStills = { thirstbeds, aquaglass, hencoop };

export const GARDEN_STYLES = `
.root .k-thirstbeds{background:linear-gradient(#22405a,#4f7280 50%,#87927a)}.root .k-thirstbeds.na{background:linear-gradient(#23262e,#4a4d55)}.k-thirstbeds .lb{position:absolute;text-align:center}
.root .k-aquaglass{background:#04101c}
.root .k-hencoop{background:linear-gradient(#0f1838,#2c3a6c 58%,#50507e)}.root .k-hencoop.day{background:linear-gradient(#3f8fd0,#8cc4e6 58%,#d7e8dc)}.root .k-hencoop.na{background:linear-gradient(#1d2027,#3a3d45)}.root .k-hencoop.late{box-shadow:inset 0 0 0 2px #ffb03d}
`;
