// The stills of the Modern looks for the night, the body, the air, the clock and
// sounds (board 58), and the tall sizes of blood sugar and the baby's log. Each
// is drawn at every size, with a home, with an empty one and with none. What
// only the history knows is never said as a number.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { CALM_ENTITIES, CALM_ROWS } from "../dev/live-home-calm.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { airNow, fillOf, fillPlan, weightOf } from "../src/watch-pages/live/looks/calm-day.js";
import { bigTime, nightOf, nightTitle, noiseOf, sleepSeconds } from "../src/watch-pages/live/looks/calm-night.js";
import { calmLooks } from "../src/watch-pages/live/looks/calm.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { type LiveStillInput, liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  // A drawing written as markup is a directive: its values are the text.
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/\|[|\s]*/g, "|");
const NOW = Date.now();
const ago = (minutes: number): string => new Date(NOW - minutes * 60_000).toISOString();
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, minutes = 5): LiveEntity => ({ entity_id, state, attributes, last_changed: ago(minutes), last_updated: ago(minutes) }) as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
type Size = readonly [number, number, number, number];
const WIDE: Size = [12, 5, 361, 153];

interface Setup { with?: Record<string, readonly LiveEntity[]>; set?: Record<string, unknown>; size?: Size; device?: "iphone" | "watch"; label?: string }
/** What a face draws of its own entity and those of its roles. */
function input(face: string, own: LiveEntity | undefined, { with: roles = {}, set, size = WIDE, device = "iphone", label }: Setup = {}): LiveStillInput {
  const all = [...(own === undefined ? [] : [own]), ...Object.values(roles).flat()];
  const picked = Object.fromEntries(Object.entries(roles).map(([role, list]) => [role, list.map((e) => e.entity_id)]));
  const live = { face, with: picked, ...(set === undefined ? {} : { set }) };
  const tile = { id: "T", entityId: own?.entity_id ?? "live.X", gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live, ...(label === undefined ? {} : { customLabel: label }) } as unknown as WatchPageTile;
  const home = { areas: {}, devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: null, device_id: e.entity_id }])) };
  return { tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);
const said = (...args: Parameters<typeof input>): string => words(drawn(...args));
const draw = (...args: Parameters<typeof input>) => liveDraw(input(...args));

const MINE = ["airnow", "bigclock", "fill", "sleepnight", "weight", "whitenoise"];
const FACES = LIVE_FACES.filter((face) => [...MINE, "glucose", "babylog"].includes(face.id));
const HOME = { ...LIVE_STATES, ...Object.fromEntries(CALM_ROWS.map(([id, state, name, attributes]) => [id, { entity_id: id, state, attributes: { friendly_name: name, ...attributes }, last_changed: ago(12), last_updated: ago(12) }])) };
const HOURS = { unit_of_measurement: "h" };
const TALL: Size = [12, 8, 361, 251];
beforeAll(async () => { await loadLooks(58); for (const id of ["glucose", "babylog"]) await loadLooks(liveFace(id)!.board!); });

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(Object.keys(calmLooks.stills).sort()).toEqual(MINE);
    expect(LIVE_FACES.filter((face) => MINE.includes(face.id)).every((face) => face.board === 58)).toBe(true);
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [HOME, LIVE_STATES, {}, undefined]) for (const entityId of [undefined, ...(CALM_ENTITIES[face.id] ?? [])]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows, ...(entityId === undefined ? {} : { entityId }) } as unknown as WatchPageTile;
      const [w, h] = device === "watch" ? [cols * 16.833 - 4, rows * 16.3 - 4] : [cols * 30.917 - 10, rows * 32.6 - 10];
      const picture = livePicture({ tile, face, device, width: w, height: h, states: states as LiveStillInput["states"], home: LIVE_HOME, icons });
      const markup = text(picture.body), where = `${face.id} ${entityId ?? ""} ${device} ${cols} x ${rows}`;
      expect(markup.length, where).toBeGreaterThan(20);
      expect(/.{0,40}(undefined|NaN|Infinity|\[object|[\u2013\u2014]|data-hit|<animate|\d\.\d{4}).{0,40}/.exec(markup)?.[0], where).toBeUndefined();
      expect(`${picture.cls ?? ""} ${picture.vars ?? ""}`, where).not.toMatch(/undefined|NaN/);
    }
  });

  it("gives every gradient and clip a name of its own on the page", () => {
    for (const face of FACES) for (const height of [153, 251]) {
      const tile = { ...face.example, id: "T" } as unknown as WatchPageTile;
      const markup = [1, 2].map(() => text(livePicture({ tile, face, device: "iphone", width: 361, height, states: undefined, home: LIVE_HOME, icons }).body)).join("");
      const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((found) => found[1]!);
      expect(new Set(ids).size, face.id).toBe(ids.length);
      const own = new Set(ids);
      for (const [, id] of markup.matchAll(/url\(#([^)]+)\)/g)) expect(own.has(id!), `${face.id} ${id}`).toBe(true);
    }
  });

  it("keeps a name with markup in it as words", () => {
    for (const face of FACES) for (const height of [153, 251]) {
      const tile = { ...face.example, id: "T", customLabel: "<b>x</b>" } as unknown as WatchPageTile;
      const body = livePicture({ tile, face, device: "iphone", width: 361, height, states: HOME as LiveStillInput["states"], home: LIVE_HOME, icons }).body;
      const raw = (value: unknown): string => Array.isArray(value) ? value.map(raw).join("") : typeof value !== "object" || value === null ? "" : (() => { const { strings, values } = value as { strings?: unknown; values?: readonly unknown[] }; return strings === undefined ? (values ?? []).map(String).join("") : (values ?? []).map(raw).join(""); })();
      expect(raw(body), face.id).not.toContain("<b>x</b>");
    }
  });

  it("says so where a thing does not answer, and says no number", () => {
    const gone: readonly [string, string, string][] = [["sleepnight", "sensor.a", "No sleep yet"], ["weight", "sensor.a", "No weight yet"], ["airnow", "fan.a", "No answer"], ["bigclock", "input_datetime.a", "No time set"], ["whitenoise", "select.a", "No answer"], ["glucose", "sensor.a", "No reading"]];
    for (const [face, id, words] of gone) for (const state of ["unavailable", "unknown"]) for (const size of face === "glucose" ? [TALL] : [WIDE]) {
      const shown = said(face, one(id, state, { friendly_name: "Thing" }), { size });
      expect(shown, face).toContain(words);
      if (face !== "glucose") expect(shown, face).not.toMatch(/\d/);
    }
  });
});

describe("last night", () => {
  it("reads hours, minutes and a clock, and takes a score for no time", () => {
    expect(sleepSeconds(one("sensor.a", "7.5", HOURS))).toBe(27_000);
    expect(sleepSeconds(one("sensor.a", "472", { unit_of_measurement: "min" }))).toBe(28_320);
    expect(sleepSeconds(one("sensor.a", "7:52"))).toBe(28_320);
    expect(sleepSeconds(one("sensor.a", "82"))).toBeUndefined();
    expect(sleepSeconds(one("sensor.a", "82", { unit_of_measurement: "%" }))).toBeUndefined();
  });

  it("takes no wake-up time and no count for a part of the night", () => {
    for (const state of ["2026-12-29T07:10:00+00:00", "07:10", "3"]) expect(sleepSeconds(one("sensor.wake", state), true), state).toBeUndefined();
    expect(sleepSeconds(one("sensor.a", "2026-12-29T07:10:00+00:00"))).toBeUndefined();
    expect(sleepSeconds(one("sensor.a", "21", { unit_of_measurement: "min" }), true)).toBe(1260);
    expect(sleepSeconds(one("sensor.a", "0:21", { device_class: "duration" }), true)).toBe(1260);
  });

  it("draws a bar only from totals, and says no number of a night only the history knows", () => {
    const deep = one("sensor.deep", "102", { unit_of_measurement: "min" });
    expect(nightOf(draw("sleepnight", one("sensor.a", "7.87", HOURS), { with: { deep: [deep] } }))).toMatchObject({ picture: "totals", second: "Deep 1 h 42 min" });
    const stages = nightOf(draw("sleepnight", one("sensor.a", "deep")));
    expect([stages.picture, stages.asleep, stages.ends]).toEqual(["stages", undefined, undefined]);
    expect(said("sleepnight", one("sensor.a", "deep"))).not.toMatch(/\d/);
    expect(nightOf(draw("sleepnight", one("sensor.a", "82", { unit_of_measurement: "%" }))).empty).toBe("No hours here");
  });

  it("is last night until 6 PM, and then has its day", () => {
    const morning = new Date(2026, 11, 23, 7, 40);
    expect(nightTitle(morning, new Date(2026, 11, 23, 12))).toBe("Last night");
    expect(nightTitle(morning, new Date(2026, 11, 23, 21))).toBe("Tuesday night");
  });
});

describe("the day's numbers", () => {
  it("fills up to the goal of the person, else the most of the counter, else not at all", () => {
    const count = (state: string, attributes = {}) => one("counter.a", state, attributes);
    expect(fillOf(draw("fill", count("5", { maximum: 8 })))).toMatchObject({ goal: 8, share: 0.625, text: "5" });
    expect(fillOf(draw("fill", count("5", { maximum: 8 }), { set: { of: 10 } }))).toMatchObject({ goal: 10, share: 0.5 });
    expect(fillOf(draw("fill", count("5")))).toMatchObject({ goal: undefined, share: undefined, known: true });
    expect(fillOf(draw("fill", count("11", { maximum: 8 })))).toMatchObject({ share: 1, text: "11" });
    expect(fillOf(draw("fill", count("unavailable")))).toMatchObject({ known: false, text: "", missing: "No answer" });
  });

  it("never lets the edge of the water go through the name or the number", () => {
    for (const height of [77.5, 94, 120, 153, 186]) for (let i = 1; i < 40; i++) {
      const plan = fillPlan(height, i / 40, 14, 18, 34, 3), edge = height * (1 - i / 40);
      expect(plan.name + 18 <= edge - 3 || plan.name >= edge + 3, `${height} ${i}`).toBe(true);
      if (plan.number !== 14) expect(height - plan.number <= edge || height - plan.number - 34 >= edge, `${height} ${i}`).toBe(true);
    }
  });

  it("hides a weight that is to be hidden", () => {
    const scale = one("sensor.a", "164.2", { unit_of_measurement: "lb" });
    expect(weightOf(draw("weight", scale))).toMatchObject({ value: 164.2, said: "" });
    expect(said("weight", scale, { set: { hide: true } })).not.toContain("164");
  });

  it("says the air in one word, and nothing of it where nobody measures", () => {
    const fan = one("fan.a", "on", { percentage: 40 }), dust = (state: string) => one("sensor.dust", state, { device_class: "pm25", unit_of_measurement: "\u00b5g/m\u00b3" });
    for (const [value, word] of [["5", "Clean"], ["22", "Fair"], ["46", "Hazy"], ["168", "Bad"]] as const) expect(airNow(draw("airnow", fan, { with: { air: [dust(value)] } })).word).toBe(word);
    expect(airNow(draw("airnow", fan, { with: { air: [] } }))).toMatchObject({ word: "40%", level: undefined, number: "" });
  });

  it("says of a gas alarm that the air is safe or to go outside, and never that it is safe when nobody knows", () => {
    const co = (state: string, unit = "ppm") => airNow(draw("airnow", one("sensor.co", state, { device_class: "carbon_monoxide", unit_of_measurement: unit })));
    for (const [value, word, level] of [["0", "Safe", 0], ["9", "Safe", 0], ["14", "Careful", 2], ["30", "Go outside", 3], ["85", "Go outside", 3]] as const) expect(co(value)).toMatchObject({ word, level, number: value });
    expect(co("500", "\u00b5g/m\u00b3")).toMatchObject({ word: "Safe", number: "0" });
    expect(co("unavailable")).toMatchObject({ word: "No answer", level: undefined, gone: true });
    expect(co("unknown")).toMatchObject({ word: "Not sure", level: undefined, gone: true });
    const alarm = (state: string, kind = "gas") => airNow(draw("airnow", one("binary_sensor.g", state, { device_class: kind })));
    expect(alarm("off")).toMatchObject({ word: "Safe", note: "No gas found", number: "" });
    expect(alarm("on")).toMatchObject({ word: "Go outside", note: "Gas", level: 3 });
    expect(alarm("on", "carbon_monoxide").note).toBe("Carbon monoxide");
  });
});

describe("the night table", () => {
  it("shows a time of the home with its half of the day, dim at night", () => {
    const at = (state: string) => bigTime(draw("bigclock", one("input_datetime.a", state, { has_time: true, has_date: false })))!;
    expect(at("06:45:00").night).toBe(false);
    expect(at("22:30:00").night).toBe(true);
    expect(bigTime(draw("bigclock", one("input_datetime.a", "unknown", { has_time: true, has_date: false })))).toBeUndefined();
  });

  it("does not draw white noise as rain, and never offers Off as a sound", () => {
    const machine = (state: string) => one("select.a", state, { options: ["Off", "White noise", "Rain on the roof"] });
    const noise = noiseOf(draw("whitenoise", machine("White noise"))), rain = noiseOf(draw("whitenoise", machine("Rain on the roof"))), off = noiseOf(draw("whitenoise", machine("Off")));
    expect([noise.scene, noise.on]).toEqual([-1, true]);
    expect([rain.scene, rain.on]).toEqual([0, true]);
    expect([off.on, off.line]).toEqual([false, "Off"]);
    expect(off.picks.map((pick) => pick.name)).not.toContain("Off");
    expect(noiseOf(draw("whitenoise", machine("unavailable")))).toMatchObject({ gone: true, word: "No answer" });
  });
});

describe("the tall sizes", () => {
  const sugar = (state: string, minutes: number, more = {}) => one("sensor.a", state, { unit_of_measurement: "mg/dL", device_class: "blood_glucose_concentration", friendly_name: "Mia", ...more }, minutes);
  it("has no line and no usual day of a home: a still does not read the past", () => {
    const body = drawn("glucose", sugar("122", 4, { trend_description: "rising" }), { size: TALL });
    expect(body).toContain(">In range");
    expect(body).not.toContain('filter="url(');
    expect(body).toContain("4 min ago");
  });
  it("is gray after 15 minutes, with its age and no arrow", () => {
    const old = drawn("glucose", sugar("122", 47, { trend_description: "rising" }), { size: TALL });
    expect(old).toContain("47 min old");
    expect(old).not.toContain("In range");
    expect(old).not.toContain("M-41 0H35");
  });
  it("leaves the sizes there were as they were", () => {
    for (const size of [WIDE, [12, 7, 361, 218], [6, 5, 175, 153]] as Size[]) expect(drawn("glucose", sugar("122", 4), { size })).not.toContain("stroke-dasharray=\".1 6\"");
  });
});
