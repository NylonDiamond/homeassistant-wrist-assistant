// The stills of a pool or hot tub and of the plants. The mocks' drawings are in
// 3-music-time-home.js of the second round ("pool", "plants").

import { html, nothing } from "lit";
import { type LiveEntity, liveHasWord } from "../live-tiles.js";
import { bareName, firstNumber, foot } from "./around.js";
import { heatOf, heatWords } from "./climate.js";
import { firstFit, line, sizeFor, wholeWords, wordsWidth } from "./fit.js";
import { type LiveStill, clamp, isGone, numberOf } from "./kit.js";
import { art, digits } from "./words.js";

// ── pool ─────────────────────────────────────────────────────────────────

/** Water in whole degrees Fahrenheit, and in halves of one in Celsius. */
const degrees = (value: number): string => (value > 45 ? String(Math.round(value)) : digits(Math.round(value * 2) / 2));
const HEATS: ReadonlySet<string> = new Set(["climate", "water_heater"]);
const kindOf = (entity: LiveEntity | undefined) => entity?.entity_id.split(".")[0] ?? "";

/** What the heater of the water does. A water heater's state is the way it
 * heats: all but off is on. */
export function poolWords(heater: LiveEntity | undefined, short: boolean): string {
  if (heater === undefined) return "";
  const heat = heatOf(kindOf(heater) === "water_heater" && !isGone(heater) ? { ...heater, state: heater.state === "off" ? "off" : "heat" } : heater);
  // It heats the water: one with no target on is off, or only turns the pump.
  if (heat.target === undefined && !heat.gone) return heat.mode === "Off" ? (short ? "Heater off" : "Heater is off") : "No heat";
  return heatWords(heat.target !== undefined && !Number.isInteger(heat.target) ? { ...heat, step: Math.min(heat.step, 0.5) } : heat, short);
}

const wave = (color: string, opacity: number, height: string, left: string) => `<svg class="wv" style="height:${height};left:${left}" viewBox="0 0 400 100" preserveAspectRatio="none"><path d="M0 14${"q25 -14 50 0t50 0".repeat(4)}V100H0z" fill="${color}" opacity="${opacity}"/></svg>`;

export const pool: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const own = t.entity;
  const heater = HEATS.has(kindOf(own)) ? own : t.role("heater")[0];
  const pump = t.role("pump").find((one) => !isGone(one));
  const sensor = kindOf(own) === "sensor" ? own : undefined;
  const now = t.sample ? 82 : firstNumber(sensor) ?? (isGone(heater) ? undefined : numberOf(heater, "current_temperature")) ?? firstNumber(...t.role("temperature"));
  const gone = !t.sample && (own !== undefined ? isGone(own) : isGone(heater) && now === undefined);
  const short = w && b.w < 130;
  const heat = t.sample ? (short ? "To 84°" : "Heating to 84°") : gone ? "Offline" : poolWords(heater, short);
  const runs = t.sample ? "Pump is on" : pump === undefined || gone ? "" : pump.state === "on" ? "Pump is on" : "Pump is off";
  const name = t.sample && t.own === undefined && own === undefined ? "Pool" : bareName(t.name, /\b(water )?(heater|temperature|thermostat)$/i);
  const px = b.w - (w ? 20 : 28);
  const value = now === undefined || gone ? "" : `${degrees(now)}°`;
  // On a small tile a longer name goes down to the other words.
  const aside = value !== "" && wordsWidth(name, w ? 13 : 14.5) + wordsWidth(value, w ? 20 : 25) + 8 > px;
  const lines = [aside ? name : "", heat, short && (aside || heat !== "") ? "" : runs].filter((one) => one !== "");
  return {
    cls: `ar${gone ? " gone" : ""}`,
    vars: `--c:${t.face.color}`,
    body: html`${art(wave("#1f7fae", 0.7, "60%", "-60%") + wave("#2ca7d3", 0.85, "52%", "-78%"))}${foot(w ? 44 : 64)}<div class="pad"><div class="row" style="align-items:flex-start">${aside ? html`<div class="sp"></div>` : line("nm sp", name, px, w ? 13 : 14.5)}${value === "" ? nothing : html`<div class="val">${value}</div>`}</div>
      <div class="end">${lines.map((one, i) => line(i === 0 ? "nm ink" : "sub ink", one, px, i === 0 ? (w ? 13 : 14.5) : w ? 11.5 : 12.5, i === 0 ? "" : "color:#ffffffe0"))}</div></div>`,
  };
};

// ── plants ───────────────────────────────────────────────────────────────

/** Tall leaves, small ones, or broad ones: by the plant's name, else by turns. */
type Leaves = 0 | 1 | 2;
export interface Plant { name: string; wet: number | undefined; dry: boolean; gone: boolean; leaves: Leaves }
const SMALL = ["basil", "herb", "herbs", "mint", "parsley", "thyme", "oregano", "rosemary", "chives", "cilantro", "succulent", "cactus", "aloe", "violet", "orchid", "strawberry", "lettuce"];
const LARGE = ["fig", "ficus", "tree", "olive", "lemon", "citrus", "palm", "banana", "avocado", "rubber"];
const TALL = ["monstera", "philodendron", "fern", "lily", "snake", "yucca", "dracaena", "pothos", "ivy", "calathea"];
export const leavesOf = (name: string, turn: number): Leaves => (liveHasWord(name, SMALL) ? 1 : liveHasWord(name, LARGE) ? 2 : liveHasWord(name, TALL) ? 0 : ((turn % 3) as Leaves));

const SOIL = /\b(soil|plant sensor)?\s*(moisture|humidity)( level)?\b/gi;

/** The plants of the tile, and how many are left out: the driest come first
 * where there is no room for all. */
export function plantsOf(list: readonly LiveEntity[], under: number, most: number, nameOf: (one: LiveEntity) => string): { shown: Plant[]; more: number } {
  const all = list.map((one, i): Plant => {
    const gone = isGone(one);
    const wet = gone ? undefined : one.entity_id.startsWith("plant.") ? numberOf(one, "moisture") : numberOf(one);
    const said = one.attributes?.problem;
    const thirsty = one.entity_id.startsWith("plant.") && one.state === "problem" && typeof said === "string" && /moisture low/i.test(said);
    const name = bareName(nameOf(one), SOIL);
    return { name, wet, dry: thirsty || (wet !== undefined && wet < under), gone, leaves: leavesOf(name, i) };
  });
  if (all.length <= most) return { shown: all, more: 0 };
  const rank = (one: Plant) => (one.wet ?? 101) - (one.dry ? 200 : 0);
  return { shown: [...all].sort((a, b) => rank(a) - rank(b)).slice(0, most), more: all.length - most };
}

const LEAVES: readonly (readonly [turn: number, length: number])[] = [[-62, 34], [-34, 44], [-10, 50], [16, 47], [40, 42], [66, 33]];
const POT = "M22 62h38l-5 34q-.5 3-3 3H30q-2.500 0-3-3z";
function potted(one: Plant, i: number, h: number): string {
  const green = one.dry ? ["#a8a04a", "#8d8640"] : ["#58b368", "#3c8f50"];
  const size = [1, 0.72, 1.05][one.leaves]!;
  const leaf = ([turn, length]: readonly [number, number], j: number) => {
    const l = length * size;
    return `<path d="M41 64q${(l * 0.18).toFixed(1)} ${(-l * 0.62).toFixed(1)} 0 ${(-l).toFixed(1)}q${(-l * 0.52).toFixed(1)} ${(l * 0.4).toFixed(1)} 0 ${l.toFixed(1)}z" transform="rotate(${turn * (one.dry ? 1.5 : 1)} 41 64)" fill="${green[j % 2]}"/>`;
  };
  const water = one.wet === undefined ? "" : `<clipPath id="pc${i}"><path d="${POT}"/></clipPath><rect x="20" y="${(99 - 0.36 * clamp(one.wet, 0, 100)).toFixed(1)}" width="42" height="40" fill="${one.dry ? "#e2694c" : "#3f9be0"}" opacity=".9" clip-path="url(#pc${i})"/>`;
  return `<svg height="${h}" width="${(h * 0.82).toFixed(1)}" viewBox="0 0 82 100">${LEAVES.map(leaf).join("")}<path d="${POT}" fill="#c9714a"/>${water}<path d="M19 60h44v6H19z" fill="#df8a62"/></svg>`;
}

const SAMPLE: Plant[] = [
  { name: "Monstera", wet: 62, dry: false, gone: false, leaves: 0 }, { name: "Basil", wet: 16, dry: true, gone: false, leaves: 1 }, { name: "Fig", wet: 45, dry: false, gone: false, leaves: 2 },
];

export const plants: LiveStill = (t) => {
  const b = t.box;
  const w = b.watch;
  const list = [...(t.entity === undefined ? [] : [t.entity]), ...t.role("plants").filter((one) => one.entity_id !== t.entity?.entity_id)];
  const { shown, more } = t.sample ? { shown: SAMPLE, more: 0 } : plantsOf(list, Number(t.option("dry")) || 25, w ? 3 : 4, t.nameOf);
  const px = b.w / Math.max(1, shown.length) - (w ? 4 : 8);
  const h = Math.round(Math.min(b.h - (w ? 32 : 52), (px + (w ? 4 : 8)) * 1.15, w ? 90 : 150));
  // One size for all the names, but for a word too long for its place.
  const most = w ? 13 : 14.5;
  const size = Math.max(10.5, Math.min(most, ...shown.map((one) => sizeFor(one.name, px, most))));
  // The last one says how many there are beside those here.
  const rest = (i: number) => (i === shown.length - 1 ? more : 0);
  const name = (one: Plant, i: number) => {
    const said = w && rest(i) > 0 ? firstFit(px, 10.5, `${one.name} +${more}`, `+${more}`) : one.name;
    return line("nm", said, px, size, `font-size:${Math.min(size, sizeFor(wholeWords(said, px, 10.5), px, size))}px;line-height:${w ? 16 : 17.5}px`);
  };
  const says = (one: Plant, i: number) => {
    const state = one.gone ? "Offline" : one.dry ? "Needs water" : one.wet === undefined ? "Fine" : `${Math.round(one.wet)}%`;
    return rest(i) === 0 ? state : firstFit(px, 11, `${state}, ${more} more`, `${one.dry ? "Dry" : state}, ${more} more`, `${more} more`);
  };
  return {
    cls: "ar",
    body: html`<div class="pr">${shown.map((one, i) => html`<div class=${one.gone ? "off" : ""}>${art(potted(one, i, h))}<div class="tt">${name(one, i)}${w ? nothing : line("sub", says(one, i), px, 12.5, `line-height:16px${one.dry ? ";color:#ff9d80" : ""}`)}</div></div>`)}</div>`,
  };
};

export const WATER_STYLES = `
.k-pool,.wx .k-pool,.solid .k-pool{background:linear-gradient(#173049,#122235)}.k-pool .wv{position:absolute;width:220%;bottom:0}
.k-plants .pr{position:absolute;inset:0;display:flex}.k-plants .pr>div{flex:1;min-width:0;position:relative;text-align:center}.k-plants .pr .off{opacity:.5}.k-plants svg{position:absolute;left:50%;transform:translateX(-50%);bottom:42px}.wx .k-plants svg{bottom:22px}.k-plants .tt{position:absolute;left:0;right:0;bottom:10px}.wx .k-plants .tt{bottom:5px}`;
