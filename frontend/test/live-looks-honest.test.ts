// What the later looks may not say: a value that nobody told, a unit read as
// another, a name that is another's. One rule each, as in the app.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_ANSWERS } from "../src/watch-pages/live-answers.js";
import { livePicksFor } from "../src/watch-pages/live-asks.js";
import { type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import type { LiveDraw } from "../src/watch-pages/live/kit.js";
import { opensHouse } from "../src/watch-pages/live/looks/any-kit.js";
import { loadAllLooks } from "../src/watch-pages/live/looks/index.js";
import { amountOf } from "../src/watch-pages/live/looks/power-kit.js";
import { waterRuns } from "../src/watch-pages/live/looks/power-water.js";
import { guardOf } from "../src/watch-pages/live/looks/safety-kit.js";
import { screenDown } from "../src/watch-pages/live/looks/screens-tv.js";
import { amountIn,  } from "../src/watch-pages/live/looks/time-notes.js";
import { liveStillFor } from "../src/watch-pages/live/registry.js";
import { type LiveStillInput, liveDraw } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  // A drawing written as markup is a directive: its values are the text.
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const NOW = new Date(2026, 11, 16, 12);
const one = (entity_id: string, state: string | number, attributes: Record<string, unknown> = {}): LiveEntity =>
  ({ entity_id, state: String(state), attributes, last_changed: new Date(NOW.getTime() - 600_000).toISOString() }) as unknown as LiveEntity;

interface More { with?: Record<string, string[]>; set?: Record<string, unknown>; answers?: Partial<LiveDraw["answers"]>; size?: readonly [number, number]; rooms?: Record<string, string> }
/** A look in a home with these: the first is the tile's own, unless roles are given. */
function draw(id: string, all: readonly LiveEntity[], { with: roles, set, answers, size = [6, 7], rooms = {} }: More = {}): LiveDraw {
  const tile = { id: "T", entityId: roles === undefined ? all[0]!.entity_id : "live.X", gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live: { face: id, ...(roles === undefined ? {} : { with: roles }), ...(set === undefined ? {} : { set }) } } as unknown as WatchPageTile;
  const areas = Object.fromEntries(Object.values(rooms).map((room) => [room, { area_id: room, name: room }]));
  const entities = Object.fromEntries(Object.entries(rooms).map(([entity_id, area_id]) => [entity_id, { entity_id, area_id }]));
  const input = { tile, face: liveFace(id)!, device: "iphone", width: size[0] * 30.9 - 10, height: size[1] * 32.6 - 10, states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home: { areas, devices: {}, entities } } as unknown as LiveStillInput;
  return { ...liveDraw(input), answers: { ...NO_ANSWERS, ...answers } };
}
const drawn = (...args: Parameters<typeof draw>): string => text(liveStillFor(args[0])(draw(...args)).body);
const said = (...args: Parameters<typeof draw>): string => drawn(...args).replace(/<style[\s\S]*?<\/style>|<[^>]*>/g, "|").replace(/\|[|\s]*/g, "|");

beforeAll(() => loadAllLooks());
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); });
afterEach(() => vi.useRealTimers());

describe("the sky", () => {
  const weather = (state: string, more: Record<string, unknown> = {}) => one("weather.home", state, { friendly_name: "Home", temperature: 44, temperature_unit: "°F", ...more });

  it("asks today's forecast where the word of now is not known", () => {
    const today = { forecast: (_: string, kind: string) => (kind === "daily" ? [0, 1].map((day) => ({ at: new Date(2026, 11, 16 + day), condition: "rainy", high: 50, low: 40 })) : undefined) } as never;
    expect(said("umbrella", [weather("something new")])).toMatch(/No data/);
    expect(said("umbrella", [weather("something new")], { answers: today })).not.toMatch(/No data/);
  });

  it("gives a wind without a unit no unit", () => {
    const wind = (unit?: string) => said("windsock", [one("sensor.wind", 12, { device_class: "wind_speed", ...(unit === undefined ? {} : { unit_of_measurement: unit }) })]);
    expect(wind("km/h")).toContain("km/h");
    expect(wind()).toContain("12");
    expect(wind()).not.toMatch(/mph|km\/h|kn|m\/s/);
  });
});

describe("lists", () => {
  it("keep a time or a length in the words of a line", () => {
    for (const line of ["2 hours nap", "5 pm call", "3 km run", "4 people"]) expect(amountIn(line).count, line).toBe(1);
    expect(amountIn("2 milk")).toEqual({ name: "Milk", count: 2 });
  });
});

describe("music and screens", () => {
  it("offers a favorite with the same name once", () => {
    const player = one("media_player.a", "idle", { source_list: ["Jazz", "Jazz", "Rock"] });
    const option = liveFace("inputs")!.set!.find((o) => o.key === "inputs")!;
    expect(livePicksFor({ hass: { states: {} } as never, requestUpdate: () => undefined }, liveFace("inputs")!, option, player).picks.map((pick) => pick.value)).toEqual(["Jazz", "Rock"]);
  });

  it("puts a long channel number in the room of a short one", () => {
    const digits = (channel: string) => drawn("channelpad", [one("media_player.tv", "playing", { media_channel: channel, media_content_type: "channel", device_class: "tv" })], { size: [6, 8] });
    const right = (markup: string) => Math.max(...[...markup.matchAll(/<svg width="78"[\s\S]*?<\/svg>/g)].flatMap((svg) => [...svg[0].matchAll(/M([\d.]+) /g)].map((x) => Number(x[1]))));
    expect(right(digits("1234"))).toBeLessThanOrEqual(78);
  });

  it("draws a projector screen on its way at the end it goes to", () => {
    const screen = (state: string, more = {}) => one("cover.s", state, { device_class: "shade", ...more });
    const down = (state: string, more = {}) => screenDown(draw("projector", [one("media_player.p", "on"), screen(state, more)]), screen(state, more));
    expect(down("closing")).toBe(down("closed"));
    expect(down("opening")).toBe(down("open"));
    expect(down("closing", { current_position: 40 })).toBe(down("open", { current_position: 40 }));
  });
});

describe("power and water", () => {
  it("knows a drip from a tap in every unit", () => {
    expect([waterRuns(0.01, "gal/min"), waterRuns(0.04, "gal/min"), waterRuns(0.02, "m³/h"), waterRuns(0.002, "m³/h"), waterRuns(0.04, "L/min")]).toEqual([false, true, true, false, false]);
  });

  it("writes a small amount with its first digits, never as nothing", () => {
    expect([0, 0.0123, 0.35, 2.34, 12.4].map(amountOf)).toEqual(["0", "0.012", "0.35", "2.3", "12"]);
  });

  it("calls a bath over only when it is more than a little over", () => {
    const tub = (today: number, unit: string, usual: number) => said("bathtub", [one("sensor.w", today, { device_class: "water", unit_of_measurement: unit, friendly_name: "Water today" })], { with: { water: ["sensor.w"] }, set: { usual } });
    expect(tub(3.1, "m³", 3)).toContain("a usual day");
    expect(tub(3.4, "m³", 3)).toContain("0.4 more than usual");
    expect(tub(90.4, "gal", 90)).toContain("a usual day");
    expect(tub(95, "gal", 90)).toContain("5 more than usual");
  });

  it("adds up the house only when every source says its power, but for a roof at night", () => {
    const W = { device_class: "power", unit_of_measurement: "W" };
    const house = (grid: string, solar: string, battery: string) => said("inkchart", [one("sensor.g", grid, W), one("sensor.s", solar, W), one("sensor.b", battery, W)], { with: { grid: ["sensor.g"], solar: ["sensor.s"], battery: ["sensor.b"] }, size: [12, 4] });
    expect(house("1500", "unavailable", "200")).toMatch(/1\.7/);
    expect(house("1500", "300", "unavailable")).not.toMatch(/1\.8|1\.5/);
    expect(house("unavailable", "300", "200")).not.toMatch(/0\.5|500/);
  });
});

describe("safety and what opens", () => {
  it("has no time left once the time to leave is over", () => {
    const alarm = (seconds: number, delay?: number) => guardOf(draw("alarm", [{ ...one("alarm_control_panel.a", "arming", { friendly_name: "Alarm", ...(delay === undefined ? {} : { delay }) }), last_changed: new Date(NOW.getTime() - seconds * 1000).toISOString() } as LiveEntity]), { mode: "off", way: "" }, NOW.getTime());
    expect(alarm(15, 60).share).toBeCloseTo(0.75);
    expect(alarm(90, 60)).toMatchObject({ left: undefined, share: 0 });
  });

  it("takes a scene that sets a lock or a door for one that opens the house", () => {
    const opens = (...ids: string[]) => { const scene = one("scene.evening", "unknown", { friendly_name: "Evening", entity_id: ids }); return opensHouse(draw("wordrings", [scene, one("cover.blind", "open", { device_class: "blind" }), one("cover.gate", "closed", { device_class: "gate" })]), scene); };
    expect([opens("light.a"), opens("light.a", "cover.blind"), opens("lock.front"), opens("cover.gate"), opens("alarm_control_panel.a")]).toEqual([false, false, true, true, true]);
  });
});
