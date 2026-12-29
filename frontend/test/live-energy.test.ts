// The Energy settings and the day behind them, as the live tiles of energy read
// them: which meter is what, the bars by the clock, one question for the whole
// panel, and what a tile says while it waits and where nothing is set up.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  askLiveEnergy, askLiveEnergyPast, liveBatteryHolds, liveEnergyPast, liveEnergyPrefs, liveEnergyRole, liveEnergySettings, liveSlots, liveSpanStart, liveWeekStart, onLiveEnergy,
} from "../src/watch-pages/live-energy.js";
import { liveRoleEntities } from "../src/watch-pages/live-home.js";
import { liveFace, liveRole } from "../src/watch-pages/live-tiles.js";
import { flowOf, shareOut } from "../src/watch-pages/live/energy.js";
import { type LiveStillInput, liveDraw, livePicture, liveStillDrawn } from "../src/watch-pages/live/still.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

const PREFS = {
  energy_sources: [
    { type: "solar", stat_energy_from: "sensor.sun_e", stat_rate: "sensor.sun_p" },
    { type: "battery", stat_energy_from: "sensor.bat_out", stat_energy_to: "sensor.bat_in", power: [{ stat_rate: "sensor.bat_p" }] },
    { type: "grid", flow_from: [{ stat_energy_from: "sensor.grid_e" }], flow_to: [{ stat_energy_to: "sensor.grid_back" }] },
    { type: "gas", stat_energy_from: "sensor.gas" },
  ],
  device_consumption: [
    { stat_consumption: "sensor.dryer_e", stat_rate: "sensor.dryer_p", name: "Tumble Dryer" },
    { stat_consumption: "sensor.house_fan_e", stat_rate: "sensor.house_fan_p" },
    { stat_consumption: "outside:thing" },
  ],
};
const NOW = new Date(2026, 11, 24, 15, 20);
const at = (hour: number, minute = 0) => new Date(2026, 11, 24, hour, minute).getTime();

const state = (entity_id: string, value: string, unit = "W", device_class = "power", friendly_name = entity_id) => ({ entity_id, state: value, attributes: { unit_of_measurement: unit, device_class, friendly_name } });
const STATES = Object.fromEntries([
  state("sensor.sun_p", "3000"), state("sensor.bat_p", "-1", "kW"), state("sensor.grid_p", "-500"), state("sensor.bat_level", "52", "%", "battery"),
  state("sensor.dryer_p", "1800"), state("sensor.house_fan_p", "40", "W", "power", "House Fan Power"),
].map((one) => [one.entity_id, one]));
const ENTITIES = { "sensor.grid_e": { device_id: "meter" }, "sensor.grid_p": { device_id: "meter" }, "sensor.bat_p": { device_id: "bat" }, "sensor.bat_level": { device_id: "bat" } };

type Ask = Record<string, unknown> & { type: string; period?: string; statistic_ids?: string[] };
/** A socket that answers like a home. */
function home(prefs: unknown, rows: Record<string, number[]> = {}) {
  const asked: Ask[] = [];
  const connection = {
    sendMessagePromise: async (ask: Ask) => {
      asked.push(ask);
      if (ask.type === "energy/get_prefs") {
        if (prefs instanceof Error || prefs === null) throw prefs ?? { code: "not_found", message: "No prefs" };
        return prefs;
      }
      if (ask.period !== "hour") return {};
      return Object.fromEntries(ask.statistic_ids!.filter((id) => rows[id]).map((id) => [id, rows[id]!.map((change, hour) => ({ start: at(hour), end: at(hour + 1), change }))]));
    },
    subscribeMessage: async () => async () => undefined,
  };
  return { asked, connection: connection as never, view: { entities: ENTITIES, devices: {}, areas: {}, connection: connection as never } };
}
const arrived = () => vi.advanceTimersByTimeAsync(0);

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const words = (value: unknown) => text(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
const tile = (face: string, more: object = {}, entityId = "live.A") => ({ id: "T", entityId, gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 6, tileControl: "live", live: { face, ...more } }) as unknown as WatchPageTile;
const input = (box: ReturnType<typeof home>, one: WatchPageTile, more: Partial<LiveStillInput> = {}): LiveStillInput =>
  ({ tile: one, face: liveFace((one.live as { face: string }).face)!, device: "iphone", width: 361, height: 185, states: STATES as never, home: box.view as never, ...more });

beforeEach(() => { vi.useFakeTimers({ now: NOW }); });
afterEach(() => { vi.useRealTimers(); });

describe("the settings", () => {
  it("reads the meters of both forms of a grid", () => {
    expect(liveEnergySettings(PREFS)).toMatchObject({ sun: ["sensor.sun_e"], fromBattery: ["sensor.bat_out"], toBattery: ["sensor.bat_in"], bought: ["sensor.grid_e"], sold: ["sensor.grid_back"] });
    expect(liveEnergySettings({ energy_sources: "x", device_consumption: [null, 3] }).devices).toEqual([]);
  });

  // Since 2026.12, named from the battery's side: from the grid and the sun is
  // into it, to the home and the grid out of it.
  it("reads a battery measured in total or per direction", () => {
    const read = (row: object) => { const { fromBattery, toBattery } = liveEnergySettings({ energy_sources: [{ type: "battery", ...row }] }); return { fromBattery, toBattery }; };
    expect(read({ stat_energy_from_grid: "sensor.grid_in", stat_energy_from_solar: "sensor.sun_in", stat_energy_to_home: "sensor.home_out", stat_energy_to_grid: "sensor.grid_out" }))
      .toEqual({ fromBattery: ["sensor.home_out", "sensor.grid_out"], toBattery: ["sensor.grid_in", "sensor.sun_in"] });
    expect(read({ stat_energy_from_solar: "sensor.sun_in", stat_energy_to_home: "sensor.home_out" })).toEqual({ fromBattery: ["sensor.home_out"], toBattery: ["sensor.sun_in"] });
    expect(read({ stat_energy_from: "sensor.out", stat_energy_to: "sensor.in" })).toEqual({ fromBattery: ["sensor.out"], toBattery: ["sensor.in"] });
  });

  // A battery's size is a number in the settings, or since 2026.12 a sensor.
  it("knows how much the batteries hold", () => {
    const holds = (batteries: object[], value?: string, unit?: string) =>
      liveBatteryHolds(liveEnergySettings({ energy_sources: batteries.map((one) => ({ type: "battery", ...one })) }).sizes, (id) => (id === "sensor.size" && value !== undefined ? state(id, value, unit) : undefined) as never);
    const sensor = { entity_capacity: "sensor.size" }, five = { capacity: 5 };
    expect([holds([]), holds([{}]), holds([five]), holds([sensor])]).toEqual([undefined, undefined, 5, undefined]);
    for (const [value, unit] of [["13500", "Wh"], ["13.5", "kWh"], ["0.0135", "MWh"]] as const) expect(holds([sensor], value, unit)).toBeCloseTo(13.5);
    // Together only when every one is known; else what it was before: the numbers.
    expect([holds([sensor, five], "13.5", "kWh"), holds([sensor, {}], "13.5", "kWh"), holds([sensor, five, {}], "13.5", "kWh")]).toEqual([18.5, undefined, 5]);
    for (const [value, unit] of [["unavailable", "kWh"], ["unknown", "kWh"], ["0", "kWh"], ["-3", "kWh"], ["13.5", "Ah"], ["13.5", ""]] as const) {
      expect([holds([sensor], value, unit), holds([sensor, five], value, unit)], `${value} ${unit}`).toEqual([undefined, 5]);
    }
  });

  // The candle, and what a person typed goes before it. Another battery of the
  // home is not the one in the settings.
  it("says until when the battery lasts by the size in the settings", async () => {
    const said = async (size: object, set: object = {}, own = "sensor.bat_level") => {
      const box = home({ energy_sources: [{ type: "battery", stat_energy_from: "sensor.bat_out", stat_energy_to: "sensor.bat_in", stat_rate: "sensor.bat_p", ...size }] });
      askLiveEnergy(box.connection);
      await arrived();
      const states = { ...STATES, "sensor.bat_p": state("sensor.bat_p", "1000"), "sensor.size": state("sensor.size", "10000", "Wh", "energy_storage"), "sensor.other": state("sensor.other", "52", "%", "battery") };
      await loadLooks(48);
      return words(livePicture({ ...input(box, tile("nightcandle", { with: { battery: ["sensor.bat_p"] }, set }, own)), states: states as never }).body);
    };
    const number = await said({ capacity: 10 });
    expect(number).toContain("Until");
    expect(await said({ entity_capacity: "sensor.size" })).toBe(number);
    expect(await said({})).not.toContain("Until");
    expect(await said({ capacity: 10 }, {}, "sensor.other")).not.toContain("Until");
    const typed = await said({ entity_capacity: "sensor.size" }, { holds: 5 });
    expect(typed).toContain("Until");
    expect(typed).not.toBe(number);
    expect(await said({}, { holds: 5 })).toBe(typed);
  });

  // It may have a power sensor for each direction: one on its device is no guess
  // at the whole.
  it("takes only the live power the settings name for a battery per direction", () => {
    const battery = (more: object) => liveEnergyRole("battery", { energy_sources: [{ type: "battery", stat_energy_from_solar: "sensor.sun_in", stat_energy_to_home: "sensor.home_out", ...more }] }, () => "sensor.one_way");
    expect([battery({}), battery({ stat_rate: "sensor.net" })]).toEqual([[], ["sensor.net"]]);
  });

  it("fills a role with live power, from the meter's own device where none is named", () => {
    const beside = (meter: string) => (meter === "sensor.grid_e" ? "sensor.grid_p" : undefined);
    expect(["solar", "battery", "grid", "meter", "devices"].map((role) => liveEnergyRole(role, PREFS, beside))).toEqual([
      ["sensor.sun_p"], ["sensor.bat_p"], ["sensor.grid_p"], ["sensor.grid_e"], ["sensor.dryer_p", "sensor.house_fan_p"],
    ]);
  });
});

describe("the meters of water, gas and money", () => {
  const prefs = {
    energy_sources: [
      { type: "grid", flow_from: [{ stat_energy_from: "sensor.grid_e", stat_cost: "sensor.grid_cost", entity_energy_price: "sensor.price" }] },
      { type: "gas", stat_energy_from: "sensor.gas", stat_cost: "sensor.gas_cost" },
      { type: "water", stat_energy_from: "sensor.water" },
    ],
    device_consumption: [{ stat_consumption: "sensor.kitchen_e" }, { stat_consumption: "sensor.oven_e", included_in_stat: "sensor.kitchen_e" }],
  };

  it("fill their roles, a line of the board without what hangs on it", () => {
    expect(["water", "gas", "cost", "price", "lines"].map((role) => liveEnergyRole(role, prefs, () => undefined))).toEqual([
      ["sensor.water"], ["sensor.gas"], ["sensor.grid_cost", "sensor.gas_cost"], ["sensor.price"], ["sensor.kitchen_e"],
    ]);
    expect(["water", "cost", "price"].map((role) => liveEnergyRole(role, PREFS, () => undefined))).toEqual([[], [], []]);
  });
});

describe("the flows", () => {
  it("fills the battery from the grid past the use of the home, and sells from the battery", () => {
    expect(shareOut(0, 0, 2, 3, 0)).toMatchObject({ gb: 2, gh: 1, home: 1 });
    expect(flowOf(0, 3, -1)).toMatchObject({ bg: 1, bh: 2, home: 2 });
  });
});

describe("the bars by the clock", () => {
  const row = (start: number, change: number) => ({ start, change });
  const five = (hour: number, count: number) => Array.from({ length: count }, (_, i) => row(at(hour, i * 5), 0.1));

  it("sums the hour that runs, and the one before only when it is whole", () => {
    const hours = Array.from({ length: 14 }, (_, hour) => row(at(hour), hour));
    const slots = liveSlots(hours, [...five(14, 12), ...five(15, 4)], undefined, NOW);
    expect(slots).toHaveLength(16);
    expect(slots[13]).toBe(13);
    expect(slots[14]).toBeCloseTo(1.2);
    expect(slots[15]).toBeCloseTo(0.4);
    expect(liveSlots(hours, five(14, 9), undefined, NOW)[14]).toBeUndefined();
  });

  it("puts a day where it belongs, today by its hours", () => {
    const start = liveSpanStart("week", NOW);
    const week = liveSlots([row(at(0), 2), row(at(1), 3)], [], [row(start.getTime(), 9)], NOW);
    expect(week).toHaveLength(1 + Math.round((at(0) - start.getTime()) / 86_400_000));
    expect([week[0], week.at(-1)]).toEqual([9, 5]);
  });

  it("knows on what day a week starts", () => {
    expect([liveWeekStart("en-US"), liveWeekStart("de-DE"), liveWeekStart("no such")]).toEqual([0, 1, 1]);
  });
});

describe("what is asked", () => {
  it("is asked once, and again after an hour", async () => {
    const box = home(PREFS);
    const told = vi.fn();
    const stop = onLiveEnergy(box.connection, told);
    expect(liveEnergyPrefs(box.connection)).toBeUndefined();
    for (let i = 0; i < 5; i++) askLiveEnergy(box.connection);
    await arrived();
    askLiveEnergy(box.connection);
    expect([box.asked.length, told.mock.calls.length]).toEqual([1, 1]);
    expect(liveEnergyPrefs(box.connection)).toBe(PREFS);
    stop();
    vi.advanceTimersByTime(3_600_001);
    askLiveEnergy(box.connection);
    await arrived();
    expect([box.asked.length, told.mock.calls.length]).toEqual([2, 1]);
  });

  it("knows a home without the settings from a question that failed", async () => {
    const [none, broken] = [home(null), home(new Error("gone"))];
    for (const { connection } of [none, broken]) askLiveEnergy(connection);
    await arrived();
    expect([liveEnergyPrefs(none.connection), liveEnergyPrefs(broken.connection)]).toEqual([null, undefined]);
    askLiveEnergy(broken.connection);
    expect(broken.asked).toHaveLength(1);
    vi.advanceTimersByTime(60_001);
    askLiveEnergy(broken.connection);
    expect(broken.asked).toHaveLength(2);
  });

  it("asks for the past of the same meters once in five minutes, and by day only for a week", async () => {
    const box = home(PREFS, { "sensor.a": [1, 2] });
    const need = { ids: ["sensor.a"], span: "today" } as const;
    askLiveEnergyPast(box.connection, need);
    askLiveEnergyPast(box.connection, need);
    expect(box.asked.map((one) => one.period)).toEqual(["hour", "5minute"]);
    expect(liveEnergyPast(box.connection, need)).toBeUndefined();
    await arrived();
    expect(liveEnergyPast(box.connection, need)!.get("sensor.a")!.slice(0, 3)).toEqual([1, 2, undefined]);
    askLiveEnergyPast(box.connection, { ids: ["sensor.a"], span: "week" });
    expect(box.asked.slice(2).map((one) => one.period)).toEqual(["hour", "5minute", "day"]);
    askLiveEnergyPast(box.connection, { ids: [], span: "today" });
    expect(box.asked).toHaveLength(5);
  });
});

describe("the tiles", () => {
  /** The words on the tile after all that it asks has come. */
  async function drawn(box: ReturnType<typeof home>, one: WatchPageTile, more: Partial<LiveStillInput> = {}): Promise<string> {
    const given = input(box, one, more);
    askLiveEnergy(box.connection);
    await arrived();
    // Drawing it says what of the past it needs.
    const { past } = liveStillDrawn(given, 1).wants;
    for (const need of past) askLiveEnergyPast(box.connection, need);
    await arrived();
    return words(livePicture(given).body);
  }

  it("shows what the home uses now, by the settings", async () => {
    const box = home(PREFS);
    // 3 kW from the sun, 1 into the battery, half a one sold.
    const said = await drawn(box, tile("energy"));
    expect(said).toContain("1.5 kW");
    expect(said).toContain("+1.0 kW");
    expect(said).toContain("sold 0.5 kW");
    expect(liveDraw(input(box, tile("energy")))).toMatchObject({ sample: false });
    const face = liveFace("energy")!;
    const hass = { ...box.view, states: STATES } as never;
    expect(liveRoleEntities(hass, tile("energy"), face, liveRole(face, "level")!).ids).toEqual(["sensor.bat_level"]);
  });

  it("shows the last whole hour where a source has no live power", async () => {
    const box = home({ energy_sources: [{ type: "grid", stat_energy_from: "sensor.other_e" }] }, { "sensor.other_e": Array.from({ length: 15 }, (_, i) => i / 10) });
    const said = await drawn(box, tile("energy"));
    expect(said).toContain("1.4 kWh");
    expect(said).toContain("Last hour");
  });

  it("waits without a number, and says when Energy is not set up", async () => {
    const box = home(null);
    for (const face of ["energy", "daychart"]) expect(words(livePicture(input(box, tile(face))).body)).not.toMatch(/\d|not set up/);
    expect(await drawn(box, tile("energy"))).toContain("Set up Energy in Home Assistant");
    expect(await drawn(box, tile("daychart"), { width: 175 })).toContain("Energy is not set up");
    // The picture of the kind keeps its good day.
    expect(await drawn(box, tile("energy"), { kindOnly: true })).toContain("1.4 kW");
    expect(box.asked).toHaveLength(1);
  });

  it("lists the devices of the settings by their own names, also one named for the house", async () => {
    const said = await drawn(home(PREFS), tile("usebar"));
    expect(said).toMatch(/Tumble Dryer .*1\.8 kW.*House Fan .*40 W/);
  });

  it("adds up the day by what the home used, made or bought, and one meter by itself", async () => {
    const box = home(PREFS, { "sensor.sun_e": [2, 4], "sensor.grid_e": [1, 0], "sensor.grid_back": [0, 3], "sensor.own": [5, 6.5] });
    expect(await drawn(box, tile("daychart"))).toContain("4.0 kWh");
    expect(await drawn(box, tile("daychart", { set: { show: "made" } }))).toContain("6.0 kWh");
    expect(await drawn(box, tile("daychart", { set: { show: "grid" } }))).toContain("1.0 kWh");
    expect(await drawn(box, tile("daychart", { with: { meter: ["sensor.own"] } }))).toContain("11.5 kWh");
    expect(await drawn(box, tile("daychart", {}, "sensor.lone"))).toContain("No data");
  });
});
