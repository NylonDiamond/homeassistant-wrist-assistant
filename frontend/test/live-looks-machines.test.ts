// The stills of the looks of machines, cars, garden and health (board 19 of the
// mocks): each is drawn at every size, with a home, with an empty one and with
// none, and what the home lacks is drawn as the table says.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { LOOKS_4_ENTITIES, LOOKS_4_ROWS } from "../dev/live-home-looks-4.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { dashOf, frostOf, placesShown, wayTo } from "../src/watch-pages/live/looks/machines-car.js";
import { bedWords, coopOf, flowerOf, soilsOf, tankOf } from "../src/watch-pages/live/looks/machines-garden.js";
import { isStage, pillsOf } from "../src/watch-pages/live/looks/machines-health.js";
import { moodWords, rakeWords, washOf } from "../src/watch-pages/live/looks/machines-home.js";
import { beansOf, drinksShown, glassOf } from "../src/watch-pages/live/looks/machines-kitchen.js";
import { machineOf, moment, spell } from "../src/watch-pages/live/looks/machines-kit.js";
import { machinesLooks } from "../src/watch-pages/live/looks/machines.js";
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
const SMALL: Size = [6, 7, 97, 110];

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

const FACES = LIVE_FACES.filter((face) => face.board === 51);
const HOME_4 = { ...LIVE_STATES, ...Object.fromEntries(LOOKS_4_ROWS.map(([id, state, name, attributes]) => [id, { entity_id: id, state, attributes: { friendly_name: name, ...attributes }, last_changed: ago(12), last_updated: ago(12) }])) };
beforeAll(() => loadLooks(51));

describe("the family", () => {
  it("has a drawing for each look of the board, and no other, and each is a picture", () => {
    const ids = FACES.map((face) => face.id).sort();
    expect(ids).toHaveLength(17);
    expect(Object.keys(machinesLooks.stills).sort()).toEqual(ids);
    expect([...machinesLooks.pictures!].sort()).toEqual(ids);
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [HOME_4, LIVE_STATES, {}, undefined]) for (const entityId of [undefined, ...(LOOKS_4_ENTITIES[face.id] ?? [])]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows, ...(entityId === undefined ? {} : { entityId }) } as unknown as WatchPageTile;
      const [w, h] = device === "watch" ? [cols * 16.833 - 4, rows * 16.3 - 4] : [cols * 30.917 - 10, rows * 32.6 - 10];
      const picture = livePicture({ tile, face, device, width: w, height: h, states: states as LiveStillInput["states"], home: LIVE_HOME, icons });
      const markup = text(picture.body);
      const where = `${face.id} ${entityId ?? ""} ${device} ${cols} x ${rows}`;
      expect(markup.length, where).toBeGreaterThan(60);
      expect(/.{0,40}(undefined|NaN|Infinity|\[object|[\u2013\u2014]|data-hit|<animate|\d\.\d{4}).{0,40}/.exec(markup)?.[0], where).toBeUndefined();
      expect(`${picture.cls ?? ""} ${picture.vars ?? ""}`, where).not.toMatch(/undefined|NaN/);
    }
  });

  it("gives every gradient and clip a name of its own on the page", () => {
    for (const face of FACES) {
      const tile = { ...face.example, id: "T" } as unknown as WatchPageTile;
      const markup = [1, 2].map(() => text(livePicture({ tile, face, device: "iphone", width: 361, height: 153, states: undefined, home: LIVE_HOME, icons }).body)).join("");
      const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((found) => found[1]!);
      expect(new Set(ids).size, face.id).toBe(ids.length);
      const own = new Set(ids);
      for (const [, id] of markup.matchAll(/url\(#([^)]+)\)/g)) expect(own.has(id!), `${face.id} ${id}`).toBe(true);
    }
  });

  it("keeps a name with markup in it as words", () => {
    for (const face of FACES) {
      const tile = { ...face.example, id: "T", customLabel: "<b>x</b>" } as unknown as WatchPageTile;
      const body = livePicture({ tile, face, device: "iphone", width: 361, height: 153, states: HOME_4 as LiveStillInput["states"], home: LIVE_HOME, icons }).body;
      // What a directive is given is markup; a plain value is words to lit.
      const raw = (value: unknown): string => Array.isArray(value) ? value.map(raw).join("") : typeof value !== "object" || value === null ? "" : (() => { const { strings, values } = value as { strings?: unknown; values?: readonly unknown[] }; return strings === undefined ? (values ?? []).map(String).join("") : (values ?? []).map(raw).join(""); })();
      expect(raw(body), face.id).not.toContain("<b>x</b>");
    }
  });

  it("is quiet and says Offline when it does not answer", () => {
    const gone: readonly [string, string][] = [["cutglass", "sensor.a"], ["latticepie", "sensor.a"], ["dishsign", "sensor.a"], ["stepscale", "sensor.a"], ["washline", "sensor.a"], ["sandrake", "vacuum.a"], ["robotmood", "vacuum.a"], ["flipkey", "lock.a"], ["frostglass", "climate.a"], ["thirstbeds", "valve.a"], ["aquaglass", "light.a"], ["hencoop", "cover.a"], ["weeklids", "input_boolean.a"], ["nightdive", "sensor.a"]];
    for (const [face, id] of gone) {
      const picture = livePicture(input(face, one(id, "unavailable", { friendly_name: "Thing" })));
      expect(picture.cls, face).toContain("gone");
      expect(words(text(picture.body)), face).toContain("Offline");
    }
  });
});

describe("a machine", () => {
  const of = (state: string, roles: Record<string, readonly LiveEntity[]> = {}, minutes = 5) => { const own = one("sensor.m", state, {}, minutes); return machineOf(draw("washline", own, { with: roles }), own, NOW); };
  it("reads the words of the makers", () => {
    expect([of("run").word, of("mainWash").word, of("Rinse").word, of("not_running").mode, of("Finished").mode, of("pause").mode, of("delayed start").mode, of("off").mode]).toEqual(["Running", "Washing", "Rinsing", "off", "done", "paused", "off", "off"]);
  });
  it("knows how far it is by a percent, else by the time since it began", () => {
    expect(of("rinse", { done: [one("sensor.d", "63")] }).share).toBe(0.63);
    const timed = of("rinse", { left: [one("sensor.l", "24", { device_class: "duration", unit_of_measurement: "min" })] }, 36);
    expect([timed.left, Math.round(timed.share! * 100)]).toEqual([24, 60]);
    expect(of("rinse").share).toBeUndefined();
  });
  it("says a time as a person does", () => {
    expect([spell(24), spell(60), spell(65), spell(0.2)]).toEqual(["24 min", "1 h", "1 h 5 min", "1 min"]);
    const now = new Date(2026, 11, 23, 21, 0);
    expect(moment(new Date(2026, 11, 23, 20, 50), now)).toMatch(/^at 8:50/);
    expect(moment(new Date(2026, 11, 21, 20, 50), now)).toMatch(/^Monday, /);
    expect(moment(new Date(2026, 11, 3, 20, 50), now)).toMatch(/^on /);
  });
  it("hangs out the wash by how far it is, and all of it at the end", () => {
    const wash = (state: string, roles: Record<string, readonly LiveEntity[]> = {}, device: "iphone" | "watch" = "iphone") => washOf(draw("washline", one("sensor.w", state), { with: roles, device }), NOW);
    expect(wash("off")).toMatchObject({ hung: 0, line: "Empty" });
    expect(wash("done")).toMatchObject({ hung: 8, line: "Done. Tap when you emptied it" });
    expect(wash("done", {}, "watch")).toMatchObject({ hung: 5, line: "Done. Tap when empty" });
    expect(wash("rinse", { done: [one("sensor.d", "63")] })).toMatchObject({ hung: 5, line: "Rinsing, 63%", big: "" });
    expect(wash("rinse", { left: [one("sensor.l", "24", { device_class: "duration", unit_of_measurement: "min" })] })).toMatchObject({ big: "24 min", line: expect.stringMatching(/^Rinsing, done at /) });
  });
});

describe("the kitchen", () => {
  it("draws the glass of a drink, and shows the last one in the middle of a watch", () => {
    expect(glassOf("Latte Macchiato")).toBe(glassOf("Latte"));
    const all = ["Espresso", "Cortado", "Cappuccino", "Latte"].map((name) => ({ id: name, name, glass: glassOf(name) }));
    expect(drinksShown(all, undefined, false)).toHaveLength(4);
    expect(drinksShown(all, "Latte", true).map((drink) => drink.id)).toEqual(["Espresso", "Latte", "Cappuccino"]);
    expect(drinksShown(all, "Espresso", true).map((drink) => drink.id)).toEqual(["Espresso", "Cortado", "Cappuccino"]);
  });
  it("reads five beans from a list or a number", () => {
    expect(beansOf(one("select.b", "Strong", { options: ["Mild", "Normal", "Strong", "Extra Strong"] }))).toBe(4);
    expect(beansOf(one("number.b", "3", { min: 1, max: 5, step: 1 }))).toBe(3);
    expect(beansOf(one("select.b", "unavailable", {}))).toBeUndefined();
  });
});

describe("the scale", () => {
  it("shows one digit after the point, no change it does not know, and can hide it", () => {
    const weight = one("sensor.w", "164.24", { device_class: "weight", unit_of_measurement: "lb" });
    expect(said("stepscale", weight)).toContain("|164.2 lb|");
    expect(said("stepscale", weight)).not.toMatch(/Down|Up/);
    expect(said("stepscale", weight, { set: { hide: true } })).toContain("|Tap to see it|");
    expect(said("stepscale", weight, { set: { hide: true } })).not.toMatch(/1[56][05]/);
    expect(said("stepscale", one("sensor.w", "unknown"))).toContain("No weight yet");
    expect(said("stepscale", one("sensor.w", "unknown"), { size: [6, 4, 97, 61], device: "watch" })).toContain("|No weight|");
  });
});

describe("the robot", () => {
  const s = { mower: false, mode: "run" as const, idle: false, left: undefined, share: 0.7, room: undefined, battery: 41 };
  it("says what it does with what it knows", () => {
    expect(rakeWords({ ...s, left: 13, room: "Living Room" }, { watch: false, cols: 12 })).toBe("Living Room, 13 min left");
    expect(rakeWords({ ...s, left: 13 }, { watch: true, cols: 12 })).toBe("70% clean");
    expect(rakeWords({ ...s, mower: true, share: undefined }, { watch: false, cols: 12 })).toBe("Mowing");
    expect(rakeWords({ ...s, mode: "pause" }, { watch: false, cols: 12 })).toBe("Paused, 70% clean");
    expect(moodWords({ ...s, mode: "dock" })).toEqual(["Asleep", "41% charged"]);
    expect(moodWords({ ...s, mode: "stuck", room: "Office" })).toEqual(["I am stuck", "Office"]);
  });
  it("puts no robot on the sand when it is in its dock", () => {
    expect(drawn("sandrake", one("vacuum.r", "docked"))).not.toContain('fill="#5ff0a0"');
    expect(drawn("sandrake", one("vacuum.r", "cleaning"))).toContain('fill="#5ff0a0"');
    expect(drawn("sandrake", one("vacuum.r", "error"))).toContain('fill="#ffb84d"');
  });
});

describe("the car", () => {
  it("lights only the lamps it has, and shows no range it does not know", () => {
    const own = one("sensor.car_battery", "64", { device_class: "battery", unit_of_measurement: "%" });
    const bare = dashOf(draw("walnutdash", undefined, { with: { level: [own] } }));
    expect(bare).toMatchObject({ drum: "064", unit: "%", inside: undefined, lamps: [], line: "" });
    const full = dashOf(draw("walnutdash", undefined, { with: { level: [own], range: [one("sensor.r", "211", { unit_of_measurement: "mi" })], lock: [one("lock.c", "unlocked")], tires: [one("binary_sensor.t", "on")] } }));
    expect(full).toMatchObject({ drum: "211", unit: "mi", lamps: [["lock.open.fill", "r"], ["tirepressure", "r"]] });
  });
  it("knows the way and the distance on the globe", () => {
    const north = wayTo([42, -83], [43, -83]);
    expect([Math.round(north.meters / 1000), Math.round(north.way)]).toEqual([111, 0]);
    expect(Math.round(wayTo([0, 0], [0, 1]).way)).toBe(90);
    expect(Math.round(wayTo([0, 179.5], [0, -179.5]).meters / 1000)).toBe(111);
  });
  it("keeps the farthest place it can reach and the nearest it cannot", () => {
    const all = [10, 20, 30, 40, 90].map((far) => ({ name: String(far), far, way: 0 }));
    expect(placesShown(all, 2, 60, 25).map((place) => place.far)).toEqual([20, 30]);
    expect(placesShown(all, 6, 60, 25).map((place) => place.far)).toEqual([10, 20, 30, 40]);
  });
  it("asks for places, and says no range where there is none", () => {
    const level = [one("sensor.b", "71", { device_class: "battery", unit_of_measurement: "%" })];
    expect(said("reachring", undefined, { with: { level, range: [one("sensor.r", "211", { unit_of_measurement: "mi" })] } })).toContain("Add places in Home Assistant");
    expect(said("reachring", undefined, { with: { level } })).toContain("|?|");
  });
  it("has frost only when it freezes, and says how warm it gets", () => {
    const climate = (state: string, attributes: Record<string, unknown>) => one("climate.car", state, { hvac_modes: ["off", "heat_cool"], ...attributes });
    const cold = one("sensor.out", "24", { device_class: "temperature", unit_of_measurement: "°F" });
    const mild = one("sensor.out", "60", { device_class: "temperature", unit_of_measurement: "°F" });
    const frost = (entity: LiveEntity, outside: LiveEntity) => frostOf(draw("frostglass", entity, { with: { outside: [outside] } }), NOW);
    expect(frost(climate("off", { current_temperature: 24, temperature: 70 }), cold)).toMatchObject({ frosty: true, line: "24° outside, frost on the glass" });
    expect(frost(climate("off", { current_temperature: 60, temperature: 70 }), mild)).toMatchObject({ frosty: false, line: "60° outside" });
    expect(frost(climate("heat_cool", { current_temperature: 43, temperature: 70 }), cold)).toMatchObject({ phase: "warming", word: "Warming up", line: "To 70°", melted: 0.5 });
    expect(frost(climate("heat_cool", { current_temperature: 70, temperature: 70 }), cold)).toMatchObject({ phase: "clear", melted: 1 });
  });
  it("swings the key out only when it is open", () => {
    expect(said("flipkey", one("lock.c", "locked", { friendly_name: "Kona Lock" }))).toContain("|Locked|");
    expect(said("flipkey", one("lock.c", "unlocked", { friendly_name: "Kona Lock" }))).toContain("|Unlocked|");
    expect(drawn("flipkey", one("lock.c", "locked"))).toContain("rotate(-180)");
    expect(drawn("flipkey", one("lock.c", "unlocked"))).toContain("rotate(0)");
    expect(drawn("flipkey", one("lock.c", "locked"))).not.toContain("8.500 3.500L2 5");
  });
});

describe("the garden", () => {
  const valve = (id: string, name: string) => one(`valve.${id}`, "closed", { friendly_name: name });
  const soil = (id: string, name: string, state: string) => one(`sensor.${id}`, state, { friendly_name: name, device_class: "moisture", unit_of_measurement: "%" });
  it("gives a bed the sensor with its name, and no other", () => {
    const beds = [valve("a", "Roses"), valve("b", "Lavender")];
    const found = soilsOf(beds, [soil("x", "Lavender Moisture", "13"), soil("y", "Lawn Moisture", "50")]);
    expect([found.get("valve.a"), found.get("valve.b")?.entity_id]).toEqual([undefined, "sensor.x"]);
    expect(soilsOf([beds[0]!], [soil("y", "Soil", "50")]).get("valve.a")?.entity_id).toBe("sensor.y");
  });
  it("picks a flower by the name, else by turns", () => {
    expect([flowerOf("Rose Garden", 1), flowerOf("Rosemary", 1), flowerOf("Tulips", 0)]).toEqual(["rose", "lav", "tulip"]);
  });
  it("says who is thirsty, one or many", () => {
    const bed = (name: string, percent: number | undefined, runs = false) => ({ name, flower: "rose" as const, soil: percent, runs, gone: false });
    expect(bedWords([], 30, "Garden", false)).toBe("Pick your beds");
    expect(bedWords([bed("Lavender", 13), bed("Roses", 72)], 30, "Garden", false)).toBe("Lavender is thirsty");
    expect(bedWords([bed("Roses", 13)], 30, "Garden", false, 2)).toBe("Roses are thirsty, 2 more");
    expect(bedWords([bed("Roses", 50)], 30, "Garden", false)).toBe("Garden, all happy");
    expect(bedWords([bed("Roses", 13, true)], 30, "Garden", true)).toBe("Roses, on");
  });
  it("is night in the tank when the lamp is off, and says what it cannot reach", () => {
    const lamp = (state: string) => one("light.a", state, { supported_color_modes: ["brightness"], brightness: state === "on" ? 217 : null });
    expect(tankOf(draw("aquaglass", lamp("on")))).toMatchObject({ on: true, line: "Light 85%", number: "" });
    expect(tankOf(draw("aquaglass", lamp("off")))).toMatchObject({ on: false, light: 0, line: "Night" });
    expect(tankOf(draw("aquaglass", lamp("on"), { with: { temperature: [one("sensor.t", "unavailable")] } }))).toMatchObject({ number: "?", line: "Not reachable" });
  });
  it("says how the coop stands, and warns when it is open at night", () => {
    const coop = (state: string, position?: number, device: "iphone" | "watch" = "iphone", sun?: string) => {
      const made = input("hencoop", one("cover.c", state, position === undefined ? {} : { current_position: position }), { device });
      if (sun !== undefined) Object.assign(made.states as object, { "sun.sun": one("sun.sun", sun) });
      return coopOf(liveDraw(made));
    };
    expect([coop("closed", 0).word, coop("open", 100).word, coop("open", 50).word, coop("open", 70).word, coop("open", 50, "watch").word, coop("opening").word, coop("unknown").word]).toEqual(["Shut", "Door open", "Half open", "70% open", "50%", "Opening", "Not known"]);
    expect([coop("open", 100, "iphone", "below_horizon").late, coop("closed", 0, "iphone", "below_horizon").late, coop("open", 100, "iphone", "above_horizon").late]).toEqual([true, false, false]);
    expect(coop("closed", 0).eggs).toBeUndefined();
  });
});

describe("health", () => {
  const evening = new Date(2026, 11, 23, 20, 0);
  const pills = (state: string, at: Date, now: Date, when = "evening") => pillsOf(draw("weeklids", { ...one("input_boolean.p", state), last_changed: at.toISOString() } as LiveEntity, { set: { when } }), now);
  it("lifts only the lid of today, and only for today", () => {
    const taken = pills("on", new Date(2026, 11, 23, 19, 5), evening);
    expect([taken.today, taken.done, taken.taken.filter((day) => day === true).length]).toEqual([2, true, 1]);
    expect(taken.words).toMatch(/^Taken at 7:05/);
    expect(pills("on", new Date(2026, 11, 22, 19, 5), evening)).toMatchObject({ done: false, words: "Take them now" });
  });
  it("shows a week of lids on a card of the kind, not on a tile", () => {
    const card = (own?: LiveEntity) => pillsOf(liveDraw({ ...input("weeklids", own), kindOnly: true }), evening);
    expect(card().taken.filter((day) => day === true)).toHaveLength(2);
    expect(card(one("input_boolean.p", "off", {}, 9_999)).taken.slice(0, 3)).toEqual([true, true, false]);
    expect(pillsOf(draw("weeklids", undefined), evening).taken.some((day) => day === true)).toBe(false);
  });
  it("knows the words of a sleep tracker", () => {
    expect(["deep", "REM", "light", "awake", "AsleepCore", "on_leave", "7.5"].map(isStage)).toEqual([true, true, true, true, true, false, false]);
    expect(said("nightdive", one("sensor.s", "7.5"))).toContain("No stages here");
    expect(said("nightdive", one("sensor.s", "unknown"))).toContain("No sleep yet");
    // The panel does not read the night, so it says no number of it.
    expect(said("nightdive", one("sensor.s", "deep"))).not.toMatch(/\d+ (h|min)/);
  });
});
