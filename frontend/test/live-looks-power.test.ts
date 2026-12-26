// The stills of the looks of power and water (board 16 of the mocks): each is
// drawn at every size, with a home, with an empty one and with none, and what
// the home lacks is drawn as the table says.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import type { LiveDraw } from "../src/watch-pages/live/kit.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { cheapestStart, meanPrice } from "../src/watch-pages/live/looks/power-kit.js";
import { monthPlace, planOf } from "../src/watch-pages/live/looks/power-price.js";
import { powerLooks, powerNeed } from "../src/watch-pages/live/looks/power.js";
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
const one = (entity_id: string, state: string | number, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state: String(state), attributes, last_changed: new Date().toISOString() }) as unknown as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
const W = { device_class: "power", unit_of_measurement: "W" };
const K = { device_class: "energy", unit_of_measurement: "kWh", state_class: "total_increasing" };
const P = { device_class: "battery", unit_of_measurement: "%" };

type Live = { with?: Record<string, string[]>; set?: Record<string, unknown> };
/** A face over these entities: the first is the tile's own, unless roles are
 * given. */
function input(face: string, all: readonly LiveEntity[], live: Live = {}, size: readonly [number, number, number, number] = [6, 7, 175, 218], device: "iphone" | "watch" = "iphone"): LiveStillInput {
  const tile = { id: "T", entityId: live.with === undefined ? all[0]!.entity_id : "live.X", gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live: { face, ...live } } as unknown as WatchPageTile;
  return { tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home: { areas: {}, devices: {}, entities: {} }, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);
const said = (...args: Parameters<typeof input>): string => words(drawn(...args));

const FACES = LIVE_FACES.filter((face) => face.board === 48);
beforeAll(() => loadLooks(48));

describe("the paper with an ink line", () => {
  const paper = (watts: number | undefined, kindOnly: boolean) =>
    words(text(livePicture({ ...input("inkchart", watts === undefined ? [one("sensor.a", "1", P)] : [one("sensor.g", watts, W)], { with: watts === undefined ? { devices: ["sensor.a"] } : { grid: ["sensor.g"] } }), kindOnly }).body));
  it("has a good hour on a card of the kind where the home has none to show", () => {
    expect(paper(undefined, true)).toContain("1.4");
    expect(paper(0, true)).toContain("1.4");
    expect(paper(900, true)).not.toContain("1.4");
    expect(paper(0, false)).not.toContain("1.4");
  });
});

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(Object.keys(powerLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [LIVE_STATES, {}, undefined]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
      const unit = device === "watch" ? [16.8, 16.3] : [30.9, 32.6];
      const picture = livePicture({ tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states, home: LIVE_HOME, icons });
      const markup = text(picture.body);
      expect(markup.length, face.id).toBeGreaterThan(100);
      expect(markup, `${face.id} ${device} ${cols} x ${rows}`).not.toMatch(/undefined|NaN|Infinity|\[object|[\u2013\u2014]|data-hit|animation|\d\.\d{4}/);
      expect(picture.cls ?? "", face.id).not.toMatch(/undefined/);
    }
  });

  it("gives a style that draws them itself plain facts", () => {
    for (const [id, plain] of Object.entries(powerLooks.plain ?? {})) for (const states of [LIVE_STATES, undefined]) {
      const face = liveFace(id)!;
      const facts = plain(liveDraw({ tile: { ...face.example, id: "T" } as unknown as WatchPageTile, face, device: "iphone", width: 361, height: 218, states, home: LIVE_HOME }))!;
      expect(facts.name, id).not.toBe("");
      expect(facts.isGone, id).toBe(false);
      expect(JSON.stringify(facts)).not.toMatch(/undefined|NaN/);
    }
  });

  it("is quiet when its thing does not answer", () => {
    const gone: [string, LiveEntity][] = [["suntree", one("sensor.a", "unavailable", K)], ["spinningmeter", one("sensor.a", "unavailable", W)], ["glowjar", one("sensor.a", "unknown", P)], ["nightcandle", one("sensor.a", "unavailable", P)], ["watermain", one("valve.a", "unavailable")], ["bathtub", one("sensor.a", "unavailable", { device_class: "water" })], ["inkchart", one("sensor.a", "unavailable", W)], ["chargepump", one("switch.a", "unavailable")], ["tapelimit", one("sensor.a", "unavailable")]];
    for (const [face, entity] of gone) {
      const picture = livePicture(input(face, [entity]));
      expect(picture.cls, face).toContain("gone");
      expect(words(text(picture.body)), face).toMatch(/No reading|Offline/);
    }
  });

  it("escapes the names of the home", () => {
    for (const face of FACES) {
      const all = [one("sensor.a", 5, { ...K, friendly_name: "<b>x</b>&" }), one("sensor.p", 0.3, { friendly_name: "<b>x</b>&", unit_of_measurement: "EUR/kWh" }), one("switch.a", "on", { friendly_name: "<b>x</b>&" })];
      const roles = Object.fromEntries(face.with.map((role) => [role.role, ["sensor.a"]]));
      // Names in a template are escaped by it; those in markup must be already.
      const markup = drawn(face.id, all, { with: roles });
      for (const svg of markup.match(/<svg[\s\S]*?<\/svg>/g) ?? []) expect(svg, face.id).not.toContain("<b>");
    }
  });
});

describe("the price of power", () => {
  const list = [40, 40, 20, 10, 10, 30];
  it("finds the cheapest hours and their mean", () => {
    expect(cheapestStart(list, 2)).toBe(3);
    expect(meanPrice(list, 3, 2)).toBe(10);
    expect(meanPrice(list, 2, 2)).toBe(15);
  });

  it("says no more than the price now when no list is known", () => {
    const now = said("cheaphills", [one("sensor.p", 0.33, { unit_of_measurement: "EUR/kWh" })], { with: { price: ["sensor.p"] } }, [12, 6, 361, 186]);
    expect(now).toContain("Washer now");
    expect(now).not.toContain("Cheapest");
    expect(said("cheaphills", [one("sensor.p", "unavailable")], { with: { price: ["sensor.p"] } }, [12, 6, 361, 186])).toContain("|No prices yet|");
    expect(said("yesno", [one("sensor.p", 0.33)], { with: { price: ["sensor.p"] } })).toContain("|No prices yet|");
  });

  it("rolls what is started", () => {
    const with_ = (id: string, name: string) => said("cheaphills", [one("sensor.p", 0.33, { unit_of_measurement: "EUR/kWh" }), one(id, "off", { friendly_name: name })], { with: { price: ["sensor.p"], start: [id] } }, [12, 2, 361, 55]);
    expect(with_("switch.dishwasher", "Dishwasher")).toContain("[dishwasher.fill]");
    expect(with_("switch.car", "Car")).toContain("[car.fill]");
    expect(with_("switch.washer", "Washer")).toContain("[washer.fill]");
  });

  it("answers yes or no by a sensor", () => {
    expect(said("yesno", [one("binary_sensor.a", "on", { friendly_name: "Laundry out" })])).toContain("|Yes|");
    expect(said("yesno", [one("binary_sensor.a", "off", { friendly_name: "Laundry out" })])).toContain("|No|");
  });
});

describe("the receipt", () => {
  const costs = one("sensor.cost", 9, { unit_of_measurement: "EUR", device_class: "monetary" });
  const lines = [one("sensor.car", 1, { ...K, friendly_name: "Car Energy" }), one("sensor.heat", 1, { ...K, friendly_name: "Heating Energy" })];
  const grid = one("sensor.grid", 1, K);
  const bill = (car: number, bought: number): string => {
    const past: Record<string, number[]> = { "sensor.cost": [2, 1], "sensor.car": [car], "sensor.heat": [2], "sensor.grid": [bought] };
    const draw = { ...liveDraw(input("daybill", [costs, ...lines, grid], { with: { cost: ["sensor.cost"], lines: ["sensor.car", "sensor.heat"], meter: ["sensor.grid"] } }, [6, 8, 175, 250])), sample: false, energy: { settings: null, now: new Date(), past: (need: { ids: readonly string[] }) => new Map(need.ids.map((id) => [id, past[id] ?? []])) } } as unknown as LiveDraw;
    return words(text(powerLooks.stills["daybill"]!(draw).body));
  };
  it("adds up to the total, also when the sun fed the devices", () => {
    for (const [car, bought] of [[4, 12], [6, 3]] as const) {
      const all = bill(car, bought);
      const parts = [...all.matchAll(/\|(\d+\.\d\d)(?=\|)/g)].map((m) => Number(m[1]));
      expect(parts.length).toBeGreaterThanOrEqual(2);
      expect(parts.reduce((a, v) => a + v, 0), all).toBeCloseTo(3, 1);
    }
  });
  it("says so when there is no cost", () => {
    expect(said("daybill", [one("sensor.cost", "unavailable", { unit_of_measurement: "EUR" })])).toContain("|No prices yet|");
  });
});

describe("the month", () => {
  it("starts on the day of the bill", () => {
    expect(monthPlace(new Date(2026, 11, 25), 1)).toEqual({ day: 25, days: 31 });
    expect(monthPlace(new Date(2026, 11, 25), 28)).toEqual({ day: 28, days: 30 });
  });
  it("is over the plan only past two parts in a hundred", () => {
    expect(planOf({ v: 84, goal: 120, day: 23, days: 31 })?.over).toBe(false);
    expect(planOf({ v: 100, goal: 120, day: 23, days: 31 })?.over).toBe(true);
    expect(planOf({ v: 90, goal: 120, day: 23, days: 31 })?.on).toBe(true);
    expect(planOf({ v: 90, goal: undefined, day: 23, days: 31 })).toBeUndefined();
  });
  it("has no limit and no day without one", () => {
    const tape = said("tapelimit", [one("sensor.gas", 84, { unit_of_measurement: "EUR", friendly_name: "Gas" })], {}, [12, 4, 361, 120]);
    expect(tape).toContain("|So far|");
    expect(tape).not.toContain("Day ");
  });
});

describe("what a home lacks", () => {
  it("makes no claim of a usual day", () => {
    const water = { device_class: "water", unit_of_measurement: "gal", friendly_name: "Water today" };
    expect(said("bathtub", [one("sensor.water_today", 140, water)], { set: { usual: 90 } })).toContain("50 more than usual");
    expect(said("bathtub", [one("sensor.water_today", 40, water)])).not.toContain("full tub");
    expect(said("oddoneout", [one("sensor.w", 5, water)], { with: { water: ["sensor.w"] } }, [12, 4, 361, 120])).toContain("Not known yet");
  });
  it("marks a server that is off", () => {
    expect(said("serverrack", [one("sensor.nas_cpu_usage", 12, { friendly_name: "NAS CPU usage" }), one("sensor.pi_cpu_usage", "unavailable", { friendly_name: "Pi CPU usage" })], { with: { servers: ["sensor.nas_cpu_usage", "sensor.pi_cpu_usage"] } }, [12, 5, 361, 153])).toContain("|Off|");
  });
  it("asks the past only of the meters a look needs", () => {
    const draw = liveDraw(input("bathtub", [one("sensor.tub", 5, { device_class: "water" })]));
    expect(powerNeed(draw)?.ids).toEqual(["sensor.tub"]);
  });
});
