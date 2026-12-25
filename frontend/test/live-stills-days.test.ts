// What the stills of days, things and upkeep say of a home: the logic behind
// the drawings, with homes that miss things.

import { describe, expect, it } from "vitest";
import { type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import { bareName, skyAt, spanWords } from "../src/watch-pages/live/around.js";
import { binWhen, binsIn, binsOf, collectionIn, dayIn, daysTo, lightHour, nextBins, sunOf, untilOf } from "../src/watch-pages/live/days-dates.js";
import { timeOfDay } from "../src/watch-pages/live/days.js";
import { liveStillFor } from "../src/watch-pages/live/registry.js";
import { liveDraw } from "../src/watch-pages/live/still.js";
import { leavesOf, plantsOf, poolWords } from "../src/watch-pages/live/things-water.js";
import { bowlOf, mealsOf, parcelsIn, printOf } from "../src/watch-pages/live/things.js";
import { batteriesOf, megabits, speedWords } from "../src/watch-pages/live/upkeep.js";
import { namesThatFit, nurseryOf } from "../src/watch-pages/live/upkeep-nursery.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";
import { newWatchLiveTile } from "../src/watch-pages/tile-new.js";

const NOW = new Date(2026, 0, 14, 21, 40);
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, minutes?: number): LiveEntity =>
  ({ entity_id, state, attributes, ...(minutes === undefined ? {} : { last_changed: ago(minutes) }) }) as LiveEntity;
const nameOf = (entity: LiveEntity) => String(entity.attributes?.friendly_name ?? entity.entity_id);
const named = (id: string, state: string, name: string, more: Record<string, unknown> = {}) => one(id, state, { friendly_name: name, ...more });

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
/** A tile's drawing as text, for the entities of a home. */
function drawn(face: string, live: Record<string, unknown>, states: LiveEntity[] = [], entityId = "live.A", device: "iphone" | "watch" = "iphone", sample?: boolean): string {
  const [cols, rows] = liveFace(face)!.size[device].drawn[0]!;
  const tile = { id: "T", entityId, gridCol: 0, gridRow: 0, colSpan: cols, rowSpan: rows, tileControl: "live", live: { face, ...live } } as unknown as WatchPageTile;
  const draw = liveDraw({ tile, face: liveFace(face)!, device, width: cols * (device === "watch" ? 16 : 30), height: rows * (device === "watch" ? 16 : 30), states: Object.fromEntries(states.map((s) => [s.entity_id, s])), home: {} });
  const picture = liveStillFor(face)(sample === undefined ? draw : { ...draw, sample });
  return `${text(picture.body)} ${picture.cls ?? ""} ${picture.vars ?? ""}`;
}

describe("days", () => {
  it("read the time of a wake up helper", () => {
    expect(timeOfDay(one("input_datetime.a", "06:45:00"))).toBe(405);
    expect(timeOfDay(one("input_datetime.a", "2026-01-15 22:05:00"))).toBe(1325);
    expect(timeOfDay(one("input_datetime.a", "2026-01-15"))).toBeUndefined();
    expect(timeOfDay(one("time.a", "unknown"))).toBeUndefined();
  });

  it("draw the switch of a wake up time only where it has one", () => {
    const wake = named("input_datetime.wake", "06:45:00", "Wake up");
    expect(drawn("wakeup", {}, [wake], "input_datetime.wake")).not.toContain('class=tg');
    const off = drawn("wakeup", { with: { switch: ["input_boolean.a"] } }, [wake, one("input_boolean.a", "off")], "input_datetime.wake");
    expect(off).toContain('class=tg>');
    expect(off).toContain(">Off<");
  });

  it("say the goal of a count nobody told, and the number of a counter", () => {
    const own = drawn("count", { set: { name: "Water" } });
    expect(own).toContain("8 a day");
    expect(own).not.toContain('class=gs o');
    const counter = drawn("count", { set: { of: 6 } }, [named("counter.a", "4", "Walks")], "counter.a");
    expect(counter.match(/class=gs o/g)).toHaveLength(4);
    expect(counter).toContain(" of 6");
    expect(drawn("count", {}, [named("counter.a", "unavailable", "Walks")], "counter.a")).toMatch(/Walks.*Offline/);
  });

  it("call a counter by the name a person gave, not by its kind's", () => {
    const fresh = newWatchLiveTile({ face: "count", device: "iphone" });
    const said = (customLabel: string, name?: string) => {
      const tile = { ...fresh, customLabel, live: { face: "count", ...(name === undefined ? {} : { set: { name } }) } } as WatchPageTile;
      return text(liveStillFor("count")(liveDraw({ tile, face: liveFace("count")!, device: "iphone", width: 180, height: 150, states: {}, home: {} })).body);
    };
    const label = fresh.customLabel as string;
    expect(said(label)).toContain(">Counter<");
    expect(said(label, "Water")).toContain(">Water<");
    expect(said("Walks of Rex", "Walks")).toContain(">Walks of Rex<");
  });

  it("count whole days, also for a date that comes every year", () => {
    expect(dayIn("2026-02-30")).toBeUndefined();
    expect(daysTo(dayIn("2026-01-15")!, NOW)).toBe(1);
    expect(daysTo(dayIn("2026-01-13 23:59:00")!, NOW)).toBe(-1);
    const until = (set: Record<string, unknown>, entity?: LiveEntity) => untilOf({ entity, option: (key) => set[key] as never }, NOW);
    expect(daysTo(until({ date: "2020-01-13", yearly: true }).day!, NOW)).toBe(364);
    expect(daysTo(until({ date: "2020-01-14", yearly: true }).day!, NOW)).toBe(0);
    expect(until({}).day).toBeUndefined();
    expect(until({}, one("calendar.a", "off", { message: "Concert", start_time: "2026-01-20 19:00:00" })).what).toBe("Concert");
    expect(drawn("daysuntil", {})).toContain("Pick a date");
  });

  it("name the bin and its color, and Trash in gray where nothing says", () => {
    expect(binsIn("Garden waste and Recycling").map((bin) => bin.name)).toEqual(["Garden", "Recycling"]);
    expect(binsIn("Collection")).toEqual([]);
    const calendar = (id: string, message: string, day: string) => one(id, "off", { message, start_time: `${day} 00:00:00` });
    expect(nextBins([calendar("calendar.a", "Pickup", "2026-01-15"), calendar("calendar.b", "Glass", "2026-01-20")], () => true, NOW)).toEqual({ bins: [{ name: "Trash", color: "#6d7380" }], days: 1 });
    expect(nextBins([calendar("calendar.a", "Paper", "2026-01-15"), named("sensor.b", "1", "Recycling")], () => true, NOW)?.bins.map((bin) => bin.name)).toEqual(["Paper", "Recycling"]);
    expect(nextBins([one("calendar.a", "unavailable"), calendar("calendar.b", "Glass", "2026-01-02")], () => true, NOW)).toBeUndefined();
  });

  it("take every event of a calendar all about bins, and of another only what sounds like one", () => {
    const names = (title: string, trusted: boolean) => binsOf(title, trusted).map((bin) => bin.name);
    expect(["Restmüll", "Gelber Sack", "Black bin collection", "Pickup", "Recycling"].map((title) => names(title, true))).toEqual([["Restmüll"], ["Gelber Sack"], ["Black bin"], ["Trash"], ["Recycling"]]);
    for (const title of ["Restmüll", "Dentist", "Garden party", "Food shopping", "Green Day concert", "Kids pickup", "Biotonne"]) expect(names(title, false), title).toEqual([]);
    expect(["Garden waste", "Garden", "Paper and Glass", "Black bin", "Recycling Main Street"].map((title) => names(title, false))).toEqual([["Garden"], ["Garden"], ["Paper", "Glass"], ["Black bin"], ["Recycling"]]);
  });

  it("trust the calendar a person picked and the tile's own, whatever they are called", () => {
    const calendar = named("calendar.abfuhr", "on", "Abfuhr", { message: "Restmüll", start_time: "2026-01-15 00:00:00" });
    expect(drawn("trashday", { with: { days: ["calendar.abfuhr"] } }, [calendar])).toContain("Restmüll");
    expect(drawn("trashday", {}, [calendar], "calendar.abfuhr")).toContain("Restmüll");
    const other = { ...calendar, entity_id: "calendar.b" };
    expect(nextBins([other], (one) => one.entity_id !== "calendar.b", NOW)).toBeUndefined();
  });

  it("read a collection's day in every way a sensor writes it", () => {
    const days = (state: string, more = {}) => collectionIn(one("sensor.a", state, more), NOW);
    expect([days("2026-01-16"), days("3"), days("Tomorrow"), days("Recycling in 5 days"), days("16.01.2026"), days("Friday"), days("Paper", { daysTo: 7 })]).toEqual([2, 3, 1, 5, 2, 2, 7]);
    expect(days("soon")).toBeUndefined();
  });

  it("say Tonight only from noon of the day before", () => {
    expect(binWhen(1, NOW)).toBe("Tonight");
    expect(binWhen(1, new Date(2026, 0, 14, 9))).toBe("Tomorrow");
    expect(binWhen(0, NOW)).toBe("Today");
  });

  it("know the light of a day, and one with no sunset", () => {
    const sun = (state: string, rise: string, set: string) => sunOf(one("sun.sun", state, { next_rising: rise, next_setting: set }), NOW);
    const at = (day: number, h: number, m = 0) => new Date(2026, 0, day, h, m).toISOString();
    const night = sun("below_horizon", at(15, 7, 15), at(15, 16, 38))!;
    expect(night.up).toBe(false);
    expect(night.left).toBeCloseTo(9.58, 1);
    expect(night.light).toBeCloseTo(9.38, 1);
    expect(lightHour(night)).toBeCloseTo(21.66, 1);
    expect(lightHour(night, 12)).toBeGreaterThan(11);
    const polar = sun("above_horizon", at(80, 2), at(79, 23))!;
    expect(polar).toMatchObject({ light: 24, up: true, left: undefined });
    expect(sunOf(undefined)).toBeUndefined();
    expect(drawn("sunpath", {})).toContain("Not set up");
    expect(skyAt(24)).toHaveLength(2);
  });
});

describe("things", () => {
  const percent = (n: string) => one("sensor.p", n, { unit_of_measurement: "%" });
  it("say what a printer does, and never a time it was not told", () => {
    expect(printOf(percent("62"), one("sensor.s", "running"), one("sensor.l", "48", { unit_of_measurement: "min" }))).toEqual({ gone: false, part: 0.62, words: "48 min left" });
    expect(printOf(percent("62"), undefined, undefined).words).toBe("");
    expect(printOf(percent("40"), one("sensor.s", "Paused"), undefined)).toMatchObject({ part: 0.4, words: "Paused" });
    expect(printOf(percent("0"), one("sensor.s", "standby"), undefined)).toMatchObject({ part: undefined, words: "Not printing" });
    expect(printOf(percent("100"), one("sensor.s", "finish"), undefined).words).toBe("Done");
    expect(printOf(percent("71"), one("sensor.s", "failed"), undefined)).toMatchObject({ part: 0.71, words: "Failed" });
    expect(printOf(percent("unavailable"), undefined, undefined).gone).toBe(true);
    expect(spanWords(725)).toBe("12 h");
  });

  it("count packages once where one sensor has them all", () => {
    expect(parcelsIn([named("sensor.all", "3", "Packages delivered"), named("sensor.ups", "2", "UPS delivered"), named("sensor.dhl", "1", "DHL delivered")]).n).toBe(3);
    expect(parcelsIn([named("sensor.ups", "2", "UPS delivered"), named("sensor.dhl", "1", "DHL delivered")]).n).toBe(3);
    expect(parcelsIn([named("binary_sensor.a", "on", "Package detected")])).toEqual({ n: 1, counted: false });
    expect(drawn("packages", { with: { today: ["sensor.a"] } }, [named("sensor.a", "0", "Today")])).toContain("No packages");
    const mail = (id: string, state: string, more: Record<string, unknown> = {}) => ({ ...named(id, state, id, more), last_changed: new Date().toISOString() }) as LiveEntity;
    // Nothing says whether one comes today, so the tile does not either.
    expect(drawn("packages", { with: { coming: ["sensor.c"] } }, [mail("sensor.c", "2")])).not.toContain("None today");
    // A count of what came is not something at the door.
    expect(drawn("packages", { with: { door: ["sensor.d"] } }, [mail("sensor.d", "2")])).toContain("2 delivered");
    expect(drawn("packages", { with: { door: ["binary_sensor.d"], today: ["sensor.t"] } }, [mail("binary_sensor.d", "on"), mail("sensor.t", "1")])).toContain("At the door");
  });

  it("take no grams for meals", () => {
    expect(mealsOf(one("sensor.a", "2"), undefined, 3).words).toBe("2 of 3 meals");
    expect(mealsOf(one("sensor.a", "5"), undefined, 3).words).toBe("5 meals");
    expect(mealsOf(named("sensor.a", "45", "Dispensed today", { unit_of_measurement: "g" }), undefined, 3).words).toBe("45 g today");
    expect(mealsOf(named("sensor.a", "45", "Last feed amount", { unit_of_measurement: "g" }), undefined, 3).words).toBe("3 meals a day");
    expect(bowlOf(undefined)).toBe(0.31);
    expect(bowlOf(one("binary_sensor.low", "on"))).toBeLessThan(0.1);
  });

  it("say what the water does", () => {
    expect(poolWords(one("climate.a", "heat", { current_temperature: 99, temperature: 102, hvac_action: "heating" }), false)).toBe("Heating to 102°");
    expect(poolWords(one("water_heater.a", "eco", { current_temperature: 101, temperature: 101 }), true)).toBe("At 101°");
    expect(poolWords(one("climate.a", "off", {}), false)).toBe("Heater is off");
    expect(poolWords(undefined, false)).toBe("");
  });

  it("put the driest plants first where there are too many", () => {
    const soil = ["Fig", "Basil", "Fern", "Lily", "Mint"].map((name, i) => named(`sensor.${i}`, String(60 - i * 12), `${name} Soil Moisture`));
    const { shown, more } = plantsOf(soil, 25, 3, nameOf);
    expect(shown.map((plant) => plant.name)).toEqual(["Mint", "Lily", "Fern"]);
    expect(shown.map((plant) => plant.dry)).toEqual([true, true, false]);
    expect(more).toBe(2);
    expect(plantsOf(soil.slice(0, 2), 25, 3, nameOf).shown.map((plant) => plant.name)).toEqual(["Fig", "Basil"]);
    expect([leavesOf("Basil", 0), leavesOf("Fig", 0), leavesOf("Office", 4)]).toEqual([1, 2, 1]);
    expect(plantsOf([one("plant.a", "problem", { moisture: 40, problem: "moisture low" })], 25, 3, nameOf).shown[0]?.dry).toBe(true);
  });
});

describe("upkeep", () => {
  it("never draws a network or its password", () => {
    const secret = { set: { network: "Our House", password: "hunter22" } };
    for (const sample of [true, false]) {
      const tile = drawn("guestwifi", secret, [], "live.A", "iphone", sample);
      expect(tile).not.toMatch(/Our House|hunter22|WIFI:/);
      // The same pattern whatever the network is.
      expect(tile).toBe(drawn("guestwifi", { set: { network: "Other" } }, [], "live.A", "iphone", sample));
    }
    expect(drawn("guestwifi", {}, [], "live.A", "iphone", false)).toContain("Add your guest Wi-Fi");
  });

  it("shows every speed in Mbit", () => {
    const speed = (n: string, unit_of_measurement: string) => megabits(one("sensor.a", n, { unit_of_measurement }));
    expect([speed("412.4", "Mbit/s"), speed("125", "kB/s"), speed("1.2", "Gbit/s"), speed("1", "MiB/s")]).toEqual([412.4, 1, 1200, 8.388608]);
    expect(speed("12", "GB")).toBeUndefined();
    expect([412.4, 1.04, 0].map(speedWords)).toEqual(["412", "1", "0"]);
  });

  it("draws no past of the internet it does not know", () => {
    const home = [one("sensor.d", "412", { unit_of_measurement: "Mbit/s" }), one("binary_sensor.o", "off", {}, 30)];
    expect(drawn("internet", { with: { down: ["sensor.d"] } }, home)).not.toContain('class="bars"');
    expect(drawn("internet", { with: { down: ["sensor.d"] } }, home, "live.A", "watch")).not.toContain("Online");
    expect(drawn("internet", { with: { online: ["binary_sensor.o"] } }, home)).toContain("No internet");
  });

  it("lists low batteries lowest first, each once", () => {
    const cell = (id: string, state: string, name: string) => named(id, state, name, { device_class: "battery" });
    const all = batteriesOf([cell("sensor.a", "21", "Bath Leak Battery"), cell("sensor.b", "8", "Front Door Battery level"), cell("binary_sensor.b", "on", "Front Door Battery low"), cell("binary_sensor.c", "on", "Smoke Battery"), cell("sensor.d", "90", "Hall Battery"), cell("sensor.e", "unavailable", "Gone Battery")], 25, nameOf);
    expect(all.map((battery) => [battery.name, battery.percent, battery.low])).toEqual([["Smoke", undefined, true], ["Front Door", 8, true], ["Bath Leak", 21, true], ["Hall", 90, false]]);
    expect(drawn("batteries", { with: { batteries: ["sensor.d"] } }, [cell("sensor.d", "90", "Hall Battery")])).toContain("All good");
  });

  it("offers Update only for what can be installed from here", () => {
    const update = (features: number) => named("update.a", "on", "Lock Firmware Update", { supported_features: features, latest_version: "1.5" });
    expect(drawn("updates", { with: { updates: ["update.a"] } }, [update(1)])).toContain(">Update<");
    const other = drawn("updates", { with: { updates: ["update.a"] } }, [update(0)]);
    expect(other).not.toContain(">Update<");
    expect(other).toContain("Lock 1.5");
    expect(namesThatFit(["Home Assistant", "Front Door Lock", "Thermostat"], 200, 12.5)).toBe("Home Assistant and 2 more");
  });

  it("says asleep only where something knows it", () => {
    const at = NOW.getTime();
    expect(nurseryOf(one("binary_sensor.baby_asleep", "on", {}, 80), undefined, undefined, 60, at)).toMatchObject({ words: "Asleep", minutes: 80 });
    expect(nurseryOf(undefined, one("binary_sensor.cry", "off", {}, 90), one("binary_sensor.m", "off", {}, 80), 60, at)).toMatchObject({ words: "Quiet", minutes: 80, loud: false });
    expect(nurseryOf(undefined, one("sensor.db", "72", {}, 1), undefined, 60, at)).toMatchObject({ words: "Loud now", baby: "up", loud: true });
    // Who is in the crib is drawn only where something says it.
    expect(nurseryOf(undefined, one("binary_sensor.cry", "off", {}, 1), undefined, 60, at).baby).toBeUndefined();
    expect(nurseryOf(one("binary_sensor.baby_asleep", "off", {}, 5), undefined, undefined, 60, at)).toMatchObject({ words: "Awake", baby: "up" });
    expect(nurseryOf(one("binary_sensor.baby_asleep", "on", {}, 5), one("binary_sensor.cry", "on", {}, 1), undefined, 60, at).words).toBe("Crying now");
    expect(nurseryOf(undefined, one("sensor.db", "35", {}, 1), undefined, 60, at)).toMatchObject({ words: "Quiet", minutes: undefined });
    expect(nurseryOf(undefined, undefined, undefined, 60, at).words).toBe("");
    const camera = drawn("nursery", { with: { camera: ["camera.a"] } }, [named("camera.a", "idle", "Nursery", { entity_picture: "/api/a" })]);
    expect(camera).toContain("/api/a");
    expect(camera).not.toMatch(/Asleep|Quiet|<circle cx="118"/);
  });

  it("leaves a name whole that is only the word it would lose", () => {
    expect(bareName("Battery", /battery/gi)).toBe("Battery");
    expect(bareName("Hall Battery", /battery/gi)).toBe("Hall");
  });
});
