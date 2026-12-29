// The stills outside the house (board 59) and the tall weather, calendar and
// grill: drawn at every size, with a home, with an empty one and with none, and
// what they say when something is dry, gone, away or out.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GROUNDS_ENTITIES, GROUNDS_ROWS } from "../dev/live-home-grounds.js";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { NO_ANSWERS } from "../src/watch-pages/live-answers.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import type { LiveDraw } from "../src/watch-pages/live/kit.js";
import { clearSky, grillNext, marksOf, probeNames } from "../src/watch-pages/live/looks/grounds-tall.js";
import { bedsOf, groundsLooks, placesOf } from "../src/watch-pages/live/looks/grounds.js";
import { loadAllLooks } from "../src/watch-pages/live/looks/index.js";
import { liveStillFor } from "../src/watch-pages/live/registry.js";
import { type LiveStillInput, liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import { isTall } from "../src/watch-pages/live/tall-grounds.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  // A drawing written as markup is a directive: its values are the text.
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const NOW = new Date(2026, 11, 16, 15);
const one = (entity_id: string, state: string | number, attributes: Record<string, unknown> = {}): LiveEntity =>
  ({ entity_id, state: String(state), attributes, last_changed: new Date(NOW.getTime() - 600_000).toISOString() }) as unknown as LiveEntity;

type Device = "iphone" | "watch";
const area = (device: Device, [cols, rows]: readonly [number, number]): [number, number] => (device === "watch" ? [cols * 16.833 - 4, rows * 16.3 - 4] : [cols * 30.917 - 10, rows * 32.6 - 10]);
interface More { with?: Record<string, string[]>; size?: readonly [number, number]; device?: Device; answers?: Partial<LiveDraw["answers"]>; set?: Record<string, unknown> }
/** The first is the tile's own, unless roles are given. */
function draw(id: string, all: readonly LiveEntity[], { with: roles, size = [12, 8], device = "iphone", answers, set }: More = {}): LiveDraw {
  const tile = { id: "T", entityId: roles === undefined ? all[0]!.entity_id : "live.X", gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live: { face: id, ...(roles === undefined ? {} : { with: roles }), ...(set === undefined ? {} : { set }) } } as unknown as WatchPageTile;
  const [width, height] = area(device, size);
  const input = { tile, face: liveFace(id)!, device, width, height, states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home: { areas: {}, devices: {}, entities: {} } } as unknown as LiveStillInput;
  return { ...liveDraw(input), answers: { ...NO_ANSWERS, ...answers } };
}
const drawn = (...args: Parameters<typeof draw>): string => text(liveStillFor(args[0])(draw(...args)).body);
const said = (...args: Parameters<typeof draw>): string => drawn(...args).replace(/<style[\s\S]*?<\/style>|<[^>]*>/g, "|").replace(/\|[|\s]*/g, "|");

const MINE = LIVE_FACES.filter((face) => face.board === 59);
const TALL = ["weather", "calendar", "grill"].map((id) => liveFace(id)!);
const HOME = { ...LIVE_STATES, ...Object.fromEntries(GROUNDS_ROWS.map(([id, state, name, attributes]) => [id, { entity_id: id, state, attributes: { friendly_name: name, ...attributes }, last_changed: NOW.toISOString(), last_updated: NOW.toISOString() }])) };

beforeAll(() => loadAllLooks());
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); });
afterEach(() => vi.useRealTimers());

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(MINE.map((face) => face.id).sort()).toEqual(["finditem", "plantbeds", "poolnow", "trashnext", "windnow"]);
    expect(Object.keys(groundsLooks.stills).sort()).toEqual(MINE.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table and the least ones, with a home, with an empty one and with none", () => {
    for (const face of [...MINE, ...TALL]) for (const device of ["iphone", "watch"] as const) for (const size of [...face.size[device].drawn, ...face.size[device].least]) for (const states of [HOME, LIVE_STATES, {}, undefined]) for (const entityId of [undefined, ...(GROUNDS_ENTITIES[face.id] ?? [])]) {
      const tile = { ...face.example, id: "T", colSpan: size[0], rowSpan: size[1], ...(entityId === undefined ? {} : { entityId }) } as unknown as WatchPageTile;
      const [width, height] = area(device, size), picture = livePicture({ tile, face, device, width, height, states: states as LiveStillInput["states"], home: LIVE_HOME });
      const markup = text(picture.body), where = `${face.id} ${entityId ?? ""} ${device} ${size.join(" x ")}`;
      expect(markup.length, where).toBeGreaterThan(60);
      expect(/.{0,40}(undefined|NaN|Infinity|\[object|[\u2013\u2014]|<animate|\d\.\d{4}).{0,40}/.exec(markup)?.[0], where).toBeUndefined();
      // Nothing under 12 points on the phone.
      if (MINE.includes(face) && device === "iphone") for (const [, points] of markup.matchAll(/font-size:([\d.]+)px/g)) expect(Number(points), where).toBeGreaterThanOrEqual(12);
    }
  });

  it("gives every gradient and clip a name of its own on the page", () => {
    for (const face of [...MINE, ...TALL]) {
      const [width, height] = area("iphone", [12, 9]);
      const markup = [1, 2].map(() => text(livePicture({ tile: { ...face.example, id: "T" } as unknown as WatchPageTile, face, device: "iphone", width, height, states: undefined, home: LIVE_HOME }).body)).join("");
      const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((found) => found[1]!), own = new Set(ids);
      expect(own.size, face.id).toBe(ids.length);
      for (const [, id] of markup.matchAll(/url\(#([^)]+)\)/g)) expect(own.has(id!), `${face.id} ${id}`).toBe(true);
    }
  });
});

describe("the tall sizes", () => {
  it("are those the table added, and the old ones keep their drawing", () => {
    const tall = { weather: { iphone: [[12, 9]], watch: [[12, 8]] }, calendar: { iphone: [[12, 8]], watch: [[12, 8]] }, grill: { iphone: [[12, 9]], watch: [[12, 9]] } };
    for (const face of TALL) for (const device of ["iphone", "watch"] as const) {
      const found = face.size[device].drawn.filter((size) => { const [w, h] = area(device, size); return isTall(face.id as keyof typeof tall, { watch: device === "watch", w, h }); });
      expect(found, `${face.id} ${device}`).toEqual(tall[face.id as keyof typeof tall][device]);
    }
  });

  it("show the weather of tomorrow as before", () => {
    const sky = [one("weather.home", "sunny", { temperature: 64, temperature_unit: "°F" })];
    expect(said("weather", sky, { size: [12, 9], set: { mode: "day" } })).toContain("Tomorrow");
    expect(said("weather", sky, { size: [12, 9] })).toContain("|64°|");
  });

  it("draw no line of hours that nobody told", () => {
    const sky = [one("weather.home", "sunny", { temperature: 64, temperature_unit: "°F" })];
    const hours = { forecast: (_: string, kind: string) => (kind === "hourly" ? Array.from({ length: 20 }, (_x, i) => ({ at: new Date(NOW.getTime() + i * 3_600_000), condition: "sunny", high: 60 + (i % 9), low: undefined })) : undefined) } as never;
    expect(said("weather", sky, { size: [12, 9] })).not.toMatch(/High|Low/);
    expect(said("weather", sky, { size: [12, 9], answers: hours })).toMatch(/High 68°/);
  });

  it("say that the weather is offline, with no degrees", () => {
    const words = said("weather", [one("weather.home", "unavailable", { friendly_name: "Home" })], { size: [12, 9] });
    expect(words).toContain("Offline");
    expect(words).not.toMatch(/\d°/);
  });

  it("have a sky for each height of the sun", () => {
    expect(clearSky(6)).not.toEqual(clearSky(-6));
    for (let high = -12; high <= 12; high += 0.5) for (const color of clearSky(high)) expect(color, String(high)).toMatch(/^(#[\da-f]{6}|rgb\([\d., ]+\))$/i);
  });

  it("keep the words of high and low apart and on the tile", () => {
    const hours = [60, 61, 60, 59, 58, 57].map((deg, i) => ({ deg, at: new Date(NOW.getTime() + i * 3_600_000) }));
    const marks = marksOf(hours, (i) => 20 + i * 12, 16, 361, 13, 18);
    expect(marks.length).toBeGreaterThan(0);
    for (const mark of marks) { expect(mark.x).toBeGreaterThan(16); expect(mark.x).toBeLessThan(345); }
    if (marks.length > 1) expect(Math.abs(marks[1]!.x - marks[0]!.x)).toBeGreaterThan(60);
  });

  it("say of the grill what is done, and shorten a probe's name to what tells it apart", () => {
    expect(probeNames("Smoker Probe 1")).toContain("Probe 1");
    expect(probeNames("Brisket")[0]).toBe("Brisket");
    expect(grillNext([]).join("")).not.toMatch(/done/i);
  });
});

describe("the plants", () => {
  const soil = (name: string, wet: number | string) => one(`sensor.${name.toLowerCase()}_moisture`, wet, { friendly_name: `${name} Moisture`, device_class: "moisture", unit_of_measurement: "%" });
  const beds = (all: LiveEntity[], more: More = {}) => said("plantbeds", all, { ...more, with: { plants: all.map((e) => e.entity_id) } });

  it("start with the dry one, and say who needs water", () => {
    const words = beds([soil("Fig", 45), soil("Basil", 9)]);
    expect(words).toContain("Basil needs water");
    expect(words.lastIndexOf("|Basil|")).toBeLessThan(words.lastIndexOf("|Fig|"));
    expect(beds([soil("Fig", 45), soil("Basil", 60)])).not.toMatch(/Dry|needs water/);
  });

  it("never call a plant dry that says nothing", () => {
    const words = beds([soil("Palm", "unavailable")], { size: [6, 5] });
    expect(words).toContain("No reading");
    expect(words).not.toMatch(/Dry|water/);
  });

  it("have a place for two and for ten, and count the rest", () => {
    const box = { watch: false, w: 361, h: 251 }, watch = { watch: true, w: 198, h: 126 };
    expect(bedsOf(box, 2).shown).toBe(2);
    expect(bedsOf(box, 10).shown).toBe(10);
    expect(bedsOf(box, 14).shown).toBeLessThan(14);
    expect(bedsOf(watch, 6).shown).toBe(3);
    for (const [b, n] of [[box, 3], [box, 10], [watch, 6], [watch, 9]] as const) { const plan = bedsOf(b, n); expect(plan.columns * plan.rows).toBeGreaterThanOrEqual(plan.shown); }
  });
});

describe("the pool", () => {
  const heat = (state: string, more: Record<string, unknown> = {}) => one("climate.pool", state, { friendly_name: "Pool", current_temperature: 81, temperature: 84, min_temp: 60, max_temp: 104, ...more });

  it("says what it heats to, and only while it does", () => {
    expect(said("poolnow", [heat("heat", { hvac_action: "heating" })])).toContain("Heating to 84°");
    expect(said("poolnow", [heat("off")])).not.toContain("Heating");
  });

  it("says that the pump does not answer, and never that it is off then", () => {
    const words = (state: string) => said("poolnow", [heat("heat"), one("switch.pool_pump", state, { friendly_name: "Pool Pump" })], { with: { heater: ["climate.pool"], pump: ["switch.pool_pump"] } });
    expect(words("on")).toContain("Pump is on");
    expect(words("off")).toContain("Pump is off");
    expect(words("unavailable")).toContain("Pump does not answer");
    expect(words("unavailable")).not.toContain("Pump is off");
  });

  it("never reads the chlorine as how warm the water is", () => {
    const words = said("poolnow", [heat("unavailable"), one("sensor.pool_chlorine", 1.8, { friendly_name: "Pool Chlorine", unit_of_measurement: "ppm" })], { with: { heater: ["climate.pool"], temperature: ["sensor.pool_chlorine"] } });
    expect(words).toContain("|?|");
    expect(words).not.toContain("2°");
  });
});

describe("the wind", () => {
  const wind = (state: string | number) => one("sensor.wind_speed", state, { friendly_name: "Wind Speed", device_class: "wind_speed", unit_of_measurement: "mph" });
  it("is calm without streaks, and says when it is not known", () => {
    expect(said("windnow", [wind(0)], { size: [12, 6] })).toContain("Calm");
    expect(drawn("windnow", [wind(0)], { size: [12, 6] })).not.toContain("<linearGradient");
    expect(drawn("windnow", [wind(20)], { size: [12, 6] })).toContain("<linearGradient");
    expect(said("windnow", [wind("unavailable")], { size: [12, 6] })).toMatch(/\|\?\|.*No data/);
  });
  it("names gusts only where they are more than the wind", () => {
    const sky = (gust: number | undefined) => said("windnow", [one("weather.home", "windy", { wind_speed: 14, wind_speed_unit: "mph", wind_bearing: 270, ...(gust === undefined ? {} : { wind_gust_speed: gust }) })], { size: [12, 6] });
    expect(sky(22)).toContain("West, gusts 22");
    expect(sky(14)).not.toMatch(/gusts/i);
    expect(sky(undefined)).toContain("West");
  });
});

describe("the bins", () => {
  const bin = (days: number) => { const at = new Date(NOW); at.setDate(at.getDate() + days); return one("sensor.recycling_collection", `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`, { friendly_name: "Recycling Collection" }); };
  it("say the day as a person does", () => {
    const words = (days: number) => said("trashnext", [bin(days)], { size: [12, 4] });
    expect(words(1)).toMatch(/Tonight|Tomorrow/);
    expect(words(3)).toContain("Saturday");
    expect(words(1)).toContain("Recycling");
  });
  it("are calm once they are out, with nothing left to press", () => {
    const out = { mark: () => ({ n: 0, on: true, at: NOW.getTime(), times: [] }) } as never;
    const words = said("trashnext", [bin(1)], { size: [12, 4], answers: out });
    expect(words.match(/It is out/g)).toHaveLength(1);
    expect(words).toMatch(/Recycling, (tonight|tomorrow)/);
  });
  it("say that nothing is planned or that the sensor is offline", () => {
    expect(said("trashnext", [one("sensor.recycling_collection", "unavailable", { friendly_name: "Recycling" })], { size: [12, 4] })).toContain("Offline");
  });
});

describe("the things", () => {
  const thing = (id: string, state: string) => one(`device_tracker.${id}`, state, { friendly_name: id.charAt(0).toUpperCase() + id.slice(1) });
  const things = (all: LiveEntity[], more: More = {}) => said("finditem", all, { size: [12, 6], ...more, with: { things: all.map((e) => e.entity_id) } });
  it("say where each is, and when nobody knows", () => {
    const words = things([thing("keys", "home"), thing("wallet", "Office"), thing("bag", "unavailable")]);
    expect(words).toMatch(/\|Home\|/);
    expect(words).toMatch(/Office/);
    expect(words).toMatch(/No place known|Not known|Unknown/);
  });
  it("ask for things when there are none", () => {
    expect(said("finditem", [one("live.x", "on")], { with: { things: [] } })).toContain("Pick your things");
  });
  it("show the ones that are gone first when not all have a place", () => {
    const all = [...["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].map((id) => thing(id, "home")), thing("wallet", "Office")];
    const words = things(all, { size: [6, 5] });
    expect(words).toContain("Wallet");
    expect(words).toContain("more");
    const grid = placesOf({ watch: false, w: 361, h: 186 }, 4);
    expect(grid.columns * grid.rows).toBeGreaterThanOrEqual(4);
  });
});
