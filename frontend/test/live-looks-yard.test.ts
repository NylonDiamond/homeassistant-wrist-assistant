// The stills of the yard (board 56): a grill, a cut of meat, two looks of a tank
// and two of a sauna. Each is drawn at every size, with a home, with an empty
// one and with none. What is said of food, of a tank and of a sauna is never
// more than the home knows, and nothing here offers a start with a tap.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { YARD_ENTITIES, YARD_ROWS } from "../dev/live-home-yard.js";
import { askLiveAnswers, liveCountKey } from "../src/watch-pages/live-answers.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { MEATS, cutOf, meatWord } from "../src/watch-pages/live/looks/yard-cut.js";
import { belongs, farOf, grillOf, grillPlain, isDone, probeName, probeOf, probeWords } from "../src/watch-pages/live/looks/yard-grill.js";
import { heatWords, probeHeat, rule, timeWords } from "../src/watch-pages/live/looks/yard-kit.js";
import { saunaOf, saunaPlain } from "../src/watch-pages/live/looks/yard-sauna.js";
import { tankOf, tankPlan } from "../src/watch-pages/live/looks/yard-tank.js";
import { yardLooks } from "../src/watch-pages/live/looks/yard.js";
import { type LiveStillInput, liveDraw, livePicture, liveStillDrawn } from "../src/watch-pages/live/still.js";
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

const FACES = LIVE_FACES.filter((face) => face.board === 56);
const HOME = { ...LIVE_STATES, ...Object.fromEntries(YARD_ROWS.map(([id, state, name, attributes]) => [id, { entity_id: id, state, attributes: { friendly_name: name, ...attributes }, last_changed: ago(12), last_updated: ago(12) }])) };
const F = { device_class: "temperature", unit_of_measurement: "°F" };
const C = { device_class: "temperature", unit_of_measurement: "°C" };
beforeAll(() => loadLooks(56));

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    const ids = FACES.map((face) => face.id).sort();
    expect(ids).toEqual(["grill", "realtank", "sauna", "saunaglass", "steakcut", "tank"]);
    expect(Object.keys(yardLooks.stills).sort()).toEqual(ids);
    expect(new Set([...Object.keys(yardLooks.plain ?? {}), ...(yardLooks.pictures ?? [])])).toEqual(new Set(ids));
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [HOME, LIVE_STATES, {}, undefined]) for (const entityId of [undefined, ...(YARD_ENTITIES[face.id] ?? [])]) {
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
      const body = livePicture({ tile, face, device: "iphone", width: 361, height: 153, states: HOME as LiveStillInput["states"], home: LIVE_HOME, icons }).body;
      // What a directive is given is markup; a plain value is words to lit.
      const raw = (value: unknown): string => Array.isArray(value) ? value.map(raw).join("") : typeof value !== "object" || value === null ? "" : (() => { const { strings, values } = value as { strings?: unknown; values?: readonly unknown[] }; return strings === undefined ? (values ?? []).map(String).join("") : (values ?? []).map(raw).join(""); })();
      expect(raw(body), face.id).not.toContain("<b>x</b>");
    }
  });

  it("says No reading, and no number, of a thing that does not answer", () => {
    for (const [face, id] of [["grill", "sensor.a"], ["steakcut", "sensor.a"], ["tank", "sensor.a"], ["realtank", "sensor.a"], ["sauna", "climate.a"], ["saunaglass", "climate.a"]] as const) for (const state of ["unavailable", "unknown"]) {
      const shown = said(face, one(id, state, { friendly_name: "Thing" }));
      expect(shown, face).toContain("No reading");
      expect(shown, face).not.toMatch(/\d+\s*[°%]/);
    }
  });
});

/** A home where a sensor that is `since` minutes the same said so again `at`
 * minutes ago. */
async function heard(one: LiveStillInput, at: number, since: number): Promise<LiveStillInput> {
  const connection = { sendMessagePromise: (message: { entity_ids: string[] }) => Promise.resolve({ reported: Object.fromEntries(message.entity_ids.map((id) => [id, { at: (NOW - at * 60_000) / 1000, changed: (NOW - since * 60_000) / 1000 }])) }) };
  const input = { ...one, home: { ...one.home, connection } } as unknown as LiveStillInput;
  const { wants } = liveStillDrawn(input, 1);
  expect(wants.ages).toBe(true);
  askLiveAnswers(connection as never, [...wants.asks.values()]);
  await new Promise((done) => setTimeout(done, 5));
  return input;
}

describe("a probe", () => {
  it("counts at a steady heat for as long as it is said again", async () => {
    const at = (minutes: number) => ({ ...one("sensor.p", "188", F, minutes) }) as LiveEntity;
    for (const face of ["grill", "steakcut"]) {
      const same = input(face, at(40));
      expect(words(text(livePicture(same).body)), face).toContain("No reading");
      expect(words(text(livePicture(await heard(same, 4, 40)).body)), face).toContain("188°");
      expect(words(text(livePicture(await heard(same, 16, 40)).body)), face).toContain("No reading");
    }
  });
  const probe = (state: string, minutes = 1, attributes: Record<string, unknown> = F) => one("sensor.p", state, attributes, minutes);
  it("does not count once it is 15 minutes old", () => {
    expect(probeHeat(probe("188", 14), NOW)).toBe(188);
    expect(probeHeat(probe("188", 16), NOW)).toBeUndefined();
    // Read again with the same number: it still counts.
    expect(probeHeat({ ...probe("188", 90), last_updated: ago(2) } as LiveEntity, NOW)).toBe(188);
  });
  it("is never said to be hotter than it is", () => {
    expect(heatWords(164.6)).toBe("164°");
    const near = probeOf(probe("164.6"), "Chicken", undefined, 165, undefined, NOW);
    expect([near.heat, isDone(near), probeWords(near)]).toEqual([164, false, "to 165°"]);
    expect(probeWords(probeOf(probe("165"), "Chicken", undefined, 165, undefined, NOW))).toBe("Done");
  });
  it("is never done with no target, and has no time once it has no reading", () => {
    const bare = probeOf(probe("210"), "Food", undefined, undefined, undefined, NOW);
    expect([isDone(bare), farOf(bare), probeWords(bare)]).toEqual([false, 0, "No target"]);
    const left = one("sensor.l", "40", { device_class: "duration", unit_of_measurement: "min" });
    expect(probeWords(probeOf(probe("188"), "Brisket", undefined, 203, left, NOW))).toBe("about 40 min");
    expect(probeWords(probeOf(probe("188", 30), "Brisket", undefined, 203, left, NOW))).toBe("No reading");
  });
  it("finds its own target: by name, by number, then by place", () => {
    const name = (e: LiveEntity) => probeName(String(e.attributes?.friendly_name), "Smoker").toLowerCase();
    const aim = (friendly_name: string) => one(`number.${friendly_name}`, "200", { friendly_name });
    const two = aim("Smoker Probe 2 Target"), first = aim("Smoker Probe 1 Target");
    expect(belongs("probe 1", 0, 2, [two, first], name)).toBe(first);
    expect(belongs("meat 2", 0, 2, [first, two], name)).toBe(two);
    // One target for two probes belongs to nobody that has another number.
    expect(belongs("probe 1", 0, 2, [two], name)).toBeUndefined();
  });
  it("says a time to the minute, then to five, then in hours", () => {
    expect([0.2, 6.2, 20, 42, 74, 118].map(timeWords)).toEqual(["1 min", "7 min", "20 min", "40 min", "75 min", "2 h"]);
  });
});

describe("the grill", () => {
  it("only reads whether it is on, and says Off with no heat of a probe", () => {
    const pit = one("sensor.pit", "71", { ...F, friendly_name: "Smoker Temperature" });
    const off = grillOf(draw("grill", undefined, { with: { pit: [pit], power: [one("switch.smoker", "off")] } }), NOW);
    expect([off.on, off.pit]).toEqual([false, 71]);
    expect(said("grill", undefined, { with: { pit: [pit], power: [one("switch.smoker", "off")] } })).toContain("Off");
    expect(said("grill", undefined, { with: { pit: [one("sensor.pit", "250", { ...F, friendly_name: "Smoker Temperature" })] } })).toContain("No probes in");
  });
  it("names each probe and its heat as the person wrote them", () => {
    const probes = [one("sensor.a", "188", { ...F, friendly_name: "Probe 1" }), one("sensor.b", "165", { ...F, friendly_name: "Probe 2" })];
    const all = grillOf(draw("grill", undefined, { with: { probes }, set: { foods: ["Brisket=203", "Chicken=165"] } }), NOW).probes;
    expect(all.map((p) => [p.name, p.target, isDone(p)])).toEqual([["Brisket", 203, false], ["Chicken", 165, true]]);
  });
  it("says its own heat beside its name in a plain style", () => {
    const now = new Date().toISOString();
    const probes = ["188", "165"].map((heat, i) => ({ ...one(`sensor.p${i}`, heat, { ...F, friendly_name: `Probe ${i + 1}` }), last_updated: now, last_changed: now }));
    const pit = one("sensor.pit", "250", { ...F, friendly_name: "Smoker Temperature" });
    expect(grillPlain(draw("grill", undefined, { with: { probes, pit: [pit] } }))).toMatchObject({ kind: { is: "list" }, value: "250°" });
    expect(grillPlain(draw("grill", undefined, { with: { probes } })).value).toBe("On");
  });
});

describe("the cut", () => {
  it("says rare and medium of beef alone, at the same heat in °C", () => {
    expect([119, 125, 131, 145, 155, 165].map((heat) => meatWord("beef", heat, false))).toEqual(["Raw inside", "Rare", "Medium rare", "Medium", "Medium well", "Well done"]);
    expect(meatWord("beef", rule(131, true), true)).toBe("Medium rare");
    expect(Object.values(MEATS.chicken.words).map(([, word]) => word)).toEqual(["Raw inside", "Not yet done", "Done"]);
    expect(MEATS.other.words).toHaveLength(0);
  });
  it("says Done of chicken from 165° (74°C) on and not a degree before", () => {
    expect([meatWord("chicken", 164, false), meatWord("chicken", 165, false), meatWord("chicken", 73, true), meatWord("chicken", 74, true)]).toEqual(["Not yet done", "Done", "Not yet done", "Done"]);
    const aim = (attributes: Record<string, unknown>) => cutOf(draw("steakcut", one("sensor.p", "60", { ...attributes, friendly_name: "Chicken Probe" }), { set: { meat: "chicken" } }), NOW).probe.target;
    expect([aim(F), aim(C)]).toEqual([165, 74]);
  });
  it("has no meat and no word for how done it is when the probe is old", () => {
    const shown = said("steakcut", one("sensor.p", "131", { ...F, friendly_name: "Ribeye" }, 40));
    expect(shown).toContain("No reading");
    expect(shown).not.toMatch(/131|Medium rare/);
  });
});

describe("the tank", () => {
  const level = (state: string, unit = "%", setup: Setup = {}) => tankOf(draw("tank", one("sensor.t", state, { unit_of_measurement: unit, friendly_name: "Rain Tank" }), setup));
  it("knows a level from a percent, or from an amount and how much is full", () => {
    expect(level("62")).toMatchObject({ share: 0.62, number: "62", unit: "%", low: false });
    expect(level("310", "gal", { set: { full: 500 } })).toMatchObject({ share: 0.62, number: "62", amount: "310 gal" });
    expect(level("310", "gal")).toMatchObject({ share: undefined, number: "310", unit: "gal", low: false });
    expect(level("140").share).toBe(1);
  });
  it("is low at the number the person chose, and says no days it cannot know", () => {
    expect([level("15").low, level("16").low, level("20", "%", { set: { low: 20 } }).low]).toEqual([true, false, true]);
    expect(said("tank", one("sensor.t", "62", { unit_of_measurement: "%" }))).not.toMatch(/days/);
  });
  it("never lets the edge of what is in it cross the amount", () => {
    for (const [height, watch] of [[186, false], [153, false], [120, false], [94, true], [80, true]] as const) for (let at = 0; at <= 100; at++) for (const lines of [1, 2]) {
      const { amount, foot } = tankPlan(height, at / 100, watch, true, lines);
      const edge = height * (1 - at / 100), small = watch ? 15 : 16, wave = watch ? 2 : 3;
      const where = `${height} ${at}% ${lines}`;
      if (amount !== undefined) {
        expect(edge + wave <= amount || edge - wave >= amount + small, where).toBe(true);
        expect(amount + small, where).toBeLessThanOrEqual(height - foot);
      }
    }
  });
});

describe("the sauna", () => {
  const HEAT = { min_temp: 104, max_temp: 230, current_temperature: 142, temperature: 176, hvac_modes: ["off", "heat"], friendly_name: "Sauna" };
  const room = (state: string, more: Record<string, unknown> = {}) => one("climate.s", state, { ...HEAT, ...more });
  it("tells off, heating and ready apart, in °F and in °C", () => {
    const mode = (entity: LiveEntity) => saunaOf(draw("sauna", entity), NOW).mode;
    expect([mode(room("off")), mode(room("heat")), mode(room("heat", { current_temperature: 174 })), mode(room("heat", { max_temp: 110, temperature: 80, current_temperature: 78 })), mode(room("heat", { max_temp: 110, temperature: 80, current_temperature: 79 }))]).toEqual(["off", "heats", "ready", "heats", "ready"]);
  });
  it("offers only a slide while it is off, on every size and in every style", () => {
    for (const face of ["sauna", "saunaglass"]) {
      for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of liveFace(face)!.size[device].drawn) {
        const size: Size = device === "watch" ? [cols, rows, cols * 16.833 - 4, rows * 16.3 - 4] : [cols, rows, cols * 30.917 - 10, rows * 32.6 - 10];
        const shown = said(face, room("off", { current_temperature: 64 }), { size, device });
        expect(shown, `${face} ${device} ${cols} x ${rows}`).toMatch(/Slide to heat|Heat\|/);
        expect(shown, face).not.toMatch(/[Tt]ap|\[power\]/);
      }
      const plain = saunaPlain(draw(face, room("off", { current_temperature: 64 })));
      expect(plain.kind).toMatchObject({ is: "slide", share: 0 });
      expect(plain.buttons).toEqual([]);
    }
  });
  it("offers no slide without a reading, and off as soon as it is on", () => {
    expect(said("sauna", room("off", { current_temperature: undefined }))).not.toMatch(/Slide|Heat\|/);
    expect(saunaPlain(draw("sauna", room("unavailable"))).buttons).toEqual([]);
    expect(saunaPlain(draw("sauna", room("heat"))).buttons.map((button) => button.id)).toEqual(["off"]);
  });
  it("counts a round that was started, and no other", () => {
    const at = (n: number, minutes: number, state = "heat") => {
      const t = draw("saunaglass", room(state, { current_temperature: 176 }));
      const key = liveCountKey("sauna-round climate.s", "never");
      return saunaOf({ ...t, answers: { ...t.answers, mark: (asked: string) => (asked === key ? { n, at: NOW - minutes * 60_000 } : undefined) } } as unknown as typeof t, NOW);
    };
    expect(at(15, 5)).toMatchObject({ mode: "round", left: 600, round: 15 });
    expect(at(15, 20).mode).toBe("over");
    expect(at(15, 50).mode).toBe("ready");
    expect(at(0, 5).mode).toBe("ready");
    expect(at(15, 5, "off").mode).toBe("off");
  });
});
