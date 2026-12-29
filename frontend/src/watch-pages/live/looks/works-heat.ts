// How warm the water is, as a level that rises to where it is set. The app's is
// LiveHeatLevel.swift. The minutes come from a sensor of the heater, where it
// has one.

import { liveHasWord } from "../../live-tiles.js";
import { html, nothing } from "lit";
import { type LiveDraw, type LiveStill, asStrip, clamp, isGone, numberOf } from "../kit.js";
import { called, f, minutesOf, scene, spell } from "./machines-kit.js";
import { CALM, type Pair, type Three, digitsHigh, ground, level, number, round, run, stand, strip, words } from "../deep.js";
import { firstFit } from "../fit.js";

export interface Heat {
  name: string;
  gone: boolean;
  off: boolean;
  ready: boolean;
  heats: boolean;
  /** "112", "Off", "No answer". */
  number: string;
  degree: boolean;
  line: string;
  /** 0 to 1 of its own range; undefined where nobody says. */
  water: number | undefined;
  mark: number | undefined;
  markWords: string;
  /** How far it is from cold to what it is set to. */
  way: number | undefined;
}

const WARM: Three = ["#ffa04c", "#e56a2c", "#8f2f16"],
  COOL: Three = ["#7d8a9b", "#5b6675", "#353d49"];
const between = (v: number, from: number, to: number): number => (to > from ? clamp((v - from) / (to - from), 0, 1) : 1);

export function heatOf(t: LiveDraw): Heat {
  const e = t.entity,
    base: Heat = { name: called(t, "Water Heater", ["temperature"]), gone: false, off: false, ready: false, heats: false, number: "", degree: true, line: "", water: undefined, mark: undefined, markWords: "", way: undefined };
  if (t.sample) return { ...base, number: "112", line: "18 min left", heats: true, water: between(112, 60, 140), mark: between(125, 60, 140), markWords: "125°", way: between(112, 60, 125) };
  const lost: Heat = { ...base, gone: true, number: "No answer", degree: false };
  if (isGone(e)) return lost;
  const left = t.role("minutes")[0],
    minutes = isGone(left) ? undefined : minutesOf(left),
    time = minutes === undefined || minutes <= 0 ? undefined : `${spell(minutes)} left`,
    watts = t.role("power")[0],
    unit = watts?.attributes?.unit_of_measurement,
    power = isGone(watts) ? undefined : numberOf(watts),
    burns = power === undefined ? undefined : power * (unit === "kW" ? 1000 : 1) > 20;
  if (!e!.entity_id.startsWith("water_heater.")) {
    const now = numberOf(e);
    if (now === undefined) return lost;
    const celsius = e!.attributes?.unit_of_measurement === "°C",
      kettle = liveHasWord(`${e!.entity_id} ${String(e!.attributes?.friendly_name ?? "")}`.toLowerCase(), ["kettle"]);
    const water = between(now, celsius ? 15 : 60, kettle ? (celsius ? 100 : 212) : celsius ? 60 : 140),
      heats = burns === true;
    return { ...base, number: String(Math.round(now)), heats, line: heats ? time ?? "Heating" : "", water, way: water };
  }
  const now = numberOf(e, "current_temperature"),
    target = numberOf(e, "temperature"),
    off = e!.state === "off",
    celsius = (numberOf(e, "max_temp") ?? target ?? now ?? 140) <= 85,
    cold = celsius ? 15.5 : 60,
    top = Math.max(numberOf(e, "max_temp") ?? (celsius ? 60 : 140), target ?? 0, now ?? 0),
    // A tank rests a few degrees low.
    slack = celsius ? 3 : 6,
    say = (v: number) => (celsius && v % 1 !== 0 ? v.toFixed(1) : String(Math.round(v)));
  const heats = !off && (burns ?? (now !== undefined && target !== undefined && target - now > slack)),
    ready = !off && !heats && now !== undefined && target !== undefined && target - now <= slack;
  const said = now ?? (off ? undefined : target);
  const line = off ? (now === undefined ? "" : "Off") : now === undefined ? (target === undefined ? "" : "Target") : heats && target !== undefined ? time ?? `Heating to ${say(target)}°` : ready ? "Ready" : target === undefined ? "" : `Set to ${say(target)}°`;
  return {
    ...base,
    off,
    heats,
    ready,
    number: said === undefined ? (off ? "Off" : "On") : say(said),
    degree: said !== undefined,
    line,
    water: now === undefined ? undefined : between(now, cold, top),
    mark: off || target === undefined ? undefined : between(target, cold, top),
    markWords: heats && now !== undefined && time !== undefined && target !== undefined ? `${say(target)}°` : "",
    way: now === undefined ? undefined : target === undefined ? 0.5 : between(now, cold, target),
  };
}

export const heatlevel: LiveStill = (own) => {
  const t = asStrip(own),
    s = heatOf(t),
    b = t.box,
    { w: W, h: H, watch: w } = b,
    base: Pair = s.gone || s.off || s.water === undefined ? CALM : ["#43271f", "#22130f"];
  if (b.low) {
    const line = s.gone ? s.number : s.line,
      px = s.gone ? 0 : (s.number.length * 0.62 + 0.4) * (w ? 21 : 30);
    return {
      cls: s.gone ? "na" : "",
      body: html`${ground(base)}${s.way === undefined ? nothing : run(b, s.ready ? 1 : s.way, s.off ? ["#46505d", "#5b6675"] : ["#a23a1a", "#e8742f"])}${strip(b, s.name, line, s.gone ? undefined : html`${s.number}${s.degree ? "°" : ""}`, px)}`,
    };
  }
  const wide = W >= (w ? 150 : 300),
    high = H >= (w ? 110 : 200),
    pad = w ? (wide ? 11 : 9) : wide ? 18 : 14,
    name = w ? 13 : wide ? 17 : 14.5,
    big = w ? (wide && high ? 62 : wide ? 46 : 31) : wide && high ? 112 : wide ? 84 : W >= 150 ? 56 : 42,
    small = w ? (wide ? 15 : 12.5) : wide ? 20 : W >= 150 ? 15.5 : 14;
  const head = s.name === "" ? pad * 0.7 : pad + name * 1.2 + (w ? 2 : 5),
    low = H * 0.07,
    place = (share: number) => low + (H - head - low) * share;
  const full = s.water === undefined ? 0 : place(s.water),
    mark = s.mark === undefined ? undefined : H - place(s.mark),
    stands = (line: string) => stand({ head, foot: H - pad * 0.85, digits: digitsHigh(big), line: line === "" ? 0 : Math.ceil(small * 1.2), gap: line === "" ? 0 : w ? (wide ? 5 : 3) : wide ? 8 : 5, edge: full > 0 ? H - full : undefined, wave: w ? 2.5 : 4 }),
    // Where the two of them leave the number small, it stands there alone.
    alone = stands(""),
    both = stands(s.line),
    line = both.size < 0.7 && alone.size > both.size ? "" : s.line,
    at = line === "" ? alone : both;
  const long = w ? (wide ? 18 : 11) : wide ? 34 : 18,
    thick = w ? 3 : 4,
    px = W - pad * 1.6;
  if (s.gone) return { cls: "na", body: html`${ground(base)}${words(s.name, name, pad, pad - 1, px)}${words(s.number, w ? 20 : 25, pad, H - pad - 27, px)}` };
  const side = w ? 26 : W >= 300 ? 48 : 30;
  return {
    body: html`${ground(base)}${level(b, full, s.off ? COOL : WARM)}
    ${mark === undefined ? nothing : scene(b, `<rect x="${f(W - long)}" y="${f(mark - thick / 2)}" width="${long + thick}" height="${thick}" rx="${thick / 2}" fill="#fff"/>`)}
    ${mark === undefined || !wide || s.markWords === "" ? nothing : words(s.markWords, w ? 14 : 20, long + (w ? 5 : 8), mark - (w ? 8.4 : 12), 90, "", true)}
    ${words(s.name, name, pad, pad - 1, px)}${number(s.number, s.degree ? "°" : "", big * at.size, at.number, pad, 0.9)}${words(firstFit(px, small, line, line.replace("Heating to", "To"), line.replace(" left", "")), small, pad, at.line, px - (s.ready && W >= 150 ? side : 0))}
    ${s.ready && W >= 150 ? round(t, "checkmark", side, `position:absolute;right:${pad}px;bottom:${pad}px;color:#b04a20`) : nothing}`,
  };
};
