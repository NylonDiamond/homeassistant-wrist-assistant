// The stills of the looks of the sky (board 17 of the mocks): each is drawn at
// every size, with a home, with an empty one and with none, what the home lacks
// is drawn as the table says, and pollen, tides, warnings, the moon and the
// seasons are read as the app reads them.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { outfitOf } from "../src/watch-pages/live/looks/sky-bear.js";
import { hangs, inches, wayOf } from "../src/watch-pages/live/looks/sky-dials.js";
import { fullWords, moonAt, moonName, monthOf, pollenOf, postOf, seasonOf, tideNow, tideOf, warningsNow, warningsOf } from "../src/watch-pages/live/looks/sky-facts.js";
import { kindOf, knots } from "../src/watch-pages/live/looks/sky-kit.js";
import { headline, isWintry, timesOf } from "../src/watch-pages/live/looks/sky-paper.js";
import { plainWeek, plainYear } from "../src/watch-pages/live/looks/sky-year.js";
import { skyLooks } from "../src/watch-pages/live/looks/sky.js";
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
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes }) as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
/** The colors of the hours on the pixel board. */
const BARS = new Set(["#2f6f9e", "#7a5a16"]);
const FACES = LIVE_FACES.filter((face) => face.board === 49);
const IPHONE = [30.9, 32.6] as const;

/** A face of its example, or of one entity, in a home with these. */
function input(id: string, all: readonly LiveEntity[] = [], own?: string, { size, watch = false }: { size?: readonly [number, number]; watch?: boolean } = {}): LiveStillInput {
  const face = liveFace(id)!;
  const device = watch ? "watch" : "iphone";
  const [cols, rows] = size ?? face.size[device].drawn[0]!;
  const unit = watch ? [16.8, 16.3] : IPHONE;
  const tile = { ...face.example, ...(own === undefined ? {} : { entityId: own }), id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
  return { tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home: { areas: {}, devices: {}, entities: {} }, icons } as unknown as LiveStillInput;
}
const said = (...args: Parameters<typeof input>): string => words(text(livePicture(input(...args)).body));
const weather = (state: string, more: Record<string, unknown> = {}) => one("weather.home", state, { friendly_name: "Home", temperature: 44, temperature_unit: "°F", wind_speed: 11, wind_speed_unit: "mph", ...more });

beforeAll(() => loadLooks(49));
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 16, 12)); });
afterEach(() => vi.useRealTimers());

describe("a year in wool", () => {
  const threads = (more: Record<string, unknown>, kindOnly: boolean) =>
    new Set(text(livePicture({ ...input("woolyear", [one("sensor.out", "50", { device_class: "temperature", unit_of_measurement: "°F", ...more })], "sensor.out"), kindOnly }).body).match(/stroke="#[0-9a-f]{6}"/g)).size;
  it("has its colors on a card of the kind, also of a sensor with no past", () => {
    expect(threads({}, true)).toBe(threads({ state_class: "measurement" }, false));
    expect(threads({}, false)).toBeLessThan(threads({}, true));
  });
});

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(FACES).toHaveLength(16);
    expect(Object.keys(skyLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const month of [0, 3, 6, 9]) {
      vi.setSystemTime(new Date(2027, month, 14, month * 2 + 3));
      for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [LIVE_STATES, {}, undefined]) {
        const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
        const unit = device === "watch" ? [16.8, 16.3] : IPHONE;
        const picture = livePicture({ tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states, home: LIVE_HOME, icons });
        const markup = text(picture.body);
        expect(markup.length, face.id).toBeGreaterThan(100);
        expect(markup, `${face.id} ${device} ${cols} x ${rows}`).not.toMatch(/undefined|NaN|Infinity|\[object|[–—]|data-hit|animation|\d\.\d{4}/);
        expect(picture.cls ?? "", face.id).not.toMatch(/undefined/);
      }
    }
  });

  it("has ids of its own for each tile on the page", () => {
    const ids = (markup: string) => [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!);
    for (const face of FACES) {
      const two = [0, 1].flatMap(() => ids(text(livePicture({ ...input(face.id), states: undefined }).body)));
      expect(new Set(two).size, face.id).toBe(two.length);
    }
  });

  it("gives a style that draws them itself plain facts", () => {
    expect(Object.keys(skyLooks.plain ?? {})).toEqual(["skysentence", "sunclock"]);
    for (const [id, plain] of Object.entries(skyLooks.plain ?? {})) for (const states of [LIVE_STATES, undefined]) {
      const face = liveFace(id)!;
      const facts = plain(liveDraw({ tile: { ...face.example, id: "T" } as unknown as WatchPageTile, face, device: "iphone", width: 361, height: 218, states, home: LIVE_HOME }))!;
      expect(facts.name, id).not.toBe("");
      expect(facts.isGone, id).toBe(false);
      expect(JSON.stringify(facts)).not.toMatch(/undefined|NaN/);
    }
  });
});

describe("the weather", () => {
  it("is gray and says No data when it does not answer", () => {
    for (const id of ["skysentence", "umbrella", "peakweek", "barometer", "alpinehouse", "dressedbear", "snowglobe", "pixelsky", "windsock"]) {
      for (const watch of [false, true]) {
        const picture = livePicture(input(id, [weather("unavailable")], "weather.home", { watch }));
        expect(picture.cls ?? "", id).toContain("gone");
        if (id !== "pixelsky" && id !== "barometer") expect(words(text(picture.body)), id).toContain("No data");
      }
    }
  });

  it("opens the umbrella for rain and rolls it when dry, with no hour and no slide", () => {
    expect(said("umbrella", [weather("rainy")], "weather.home")).toContain("|Rain today|Take it with you|");
    expect(said("umbrella", [weather("sunny")], "weather.home")).toContain("|Dry today|Leave it at home|");
    expect(text(livePicture(input("umbrella", [weather("rainy")], "weather.home")).body)).not.toContain("rail");
    expect(said("umbrella", [weather("snowy")], "weather.home")).toContain("|Snow today|");
  });

  it("says the day in one sentence, and what to do about it", () => {
    expect(said("skysentence", [weather("snowy", { temperature: 28 })], "weather.home")).toContain("Take the warm coat.");
    expect(said("skysentence", [weather("pouring")], "weather.home")).toMatch(/\|Rain\|\s*today\. Take the umbrella\./);
    expect(said("skysentence", [weather("cloudy")], "weather.home")).toContain("Cloudy today.");
  });

  it("dresses the bear by the air", () => {
    const air = (state: string, warm: number) => outfitOf({ kind: kindOf(state), warm });
    expect(new Set([air("snowy", 22), air("rainy", 55), air("sunny", 85), air("cloudy", 60)]).size).toBe(4);
  });

  it("has no bars on the pixel board, which would need hours", () => {
    const colors = (markup: string) => new Set([...markup.matchAll(/fill="(#[0-9a-f]{3,6})"/gi)].map((m) => m[1]!.toLowerCase()));
    const home = colors(text(livePicture(input("pixelsky", [weather("sunny")], "weather.home")).body));
    const sample = colors(text(livePicture({ ...input("pixelsky"), height: 88, states: undefined }).body));
    expect([...sample].filter((one) => BARS.has(one)).length).toBeGreaterThan(0);
    expect([...home].filter((one) => BARS.has(one))).toEqual([]);
  });

  it("draws seven days that start with the sky of now", () => {
    const week = plainWeek(kindOf("rainy"), 44, false, 12);
    expect(week).toHaveLength(7);
    expect(week.every((day) => day.high > day.low)).toBe(true);
    const wool = plainYear(28, false);
    // The newest week comes first.
    expect(wool[0]).toBeCloseTo(28, 0);
    expect(Math.max(...wool)).toBeGreaterThan(50);
  });
});

describe("the dials", () => {
  it("reads air pressure in every unit", () => {
    expect(inches(29.62, "inHg")).toBeCloseTo(29.62);
    expect(inches(1013.25, "hPa")).toBeCloseTo(29.92, 1);
    expect(inches(101.325, "kPa")).toBeCloseTo(29.92, 1);
    expect(inches(760, "mmHg")).toBeCloseTo(29.92, 1);
    expect(inches(3, "bananas")).toBeUndefined();
  });

  it("reads wind in every unit, and where it comes from", () => {
    expect(knots(18.52, "km/h")).toBeCloseTo(10);
    expect(knots(10, "kn")).toBe(10);
    expect([wayOf(0), wayOf(315), wayOf("NW"), wayOf("nonsense")]).toEqual(["north", "northwest", "northwest", undefined]);
    // A band stands up when the wind is strong enough for it.
    expect(hangs(4, 0)).toBeGreaterThan(80);
    expect(hangs(1, 15)).toBeLessThan(5);
  });

  it("says where the wind is from only when the home knows", () => {
    expect(said("windsock", [weather("windy", { wind_bearing: 315 })], "weather.home")).toMatch(/\|11\s*\|?\s*mph.*From the northwest/);
    expect(said("windsock", [weather("windy")], "weather.home")).not.toContain("From");
  });
});

describe("pollen", () => {
  const read = (state: string, name: string, more: Record<string, unknown> = {}) => pollenOf(one("sensor.a", state, { friendly_name: name, ...more }), name);
  it("knows levels, indexes and grains", () => {
    expect(read("high", "Grass pollen")).toMatchObject({ name: "Grass pollen", short: "Grass", word: "High", share: 0.78 });
    expect(read("4", "Birch pollen")).toMatchObject({ word: "High" });
    expect(read("3", "Grass pollen", { unit_of_measurement: "p/m³" })).toMatchObject({ word: "Low" });
    expect(read("250", "Grass pollen", { unit_of_measurement: "p/m³" })).toMatchObject({ word: "Very high", share: 1 });
    expect(read("8.4", "Allergy index")).toMatchObject({ name: "Allergy index", word: "8.4", share: 0 });
    expect(read("unavailable", "Grass pollen")).toBeUndefined();
  });
  it("shows the highest, and says when there is no sensor or no answer", () => {
    const [grass, birch] = [one("sensor.grass_pollen", "low", { friendly_name: "Grass pollen" }), one("sensor.tree_pollen", "high", { friendly_name: "Tree pollen" })];
    expect(said("dandelion", [grass, birch])).toContain("|High|Tree pollen|");
    const gone = livePicture(input("dandelion", [{ ...grass, state: "unavailable" }]));
    expect(gone.cls).toContain("gone");
    expect(words(text(gone.body))).toContain("No data");
  });
});

describe("the tide", () => {
  const now = new Date(2026, 11, 16, 21, 41);
  const noaa = one("sensor.tide", "High tide at 1:12 AM", { friendly_name: "Tide", high_tide_time: "2026-12-17T01:12:00", high_tide_height: 8.6, low_tide_time: "2026-12-17T07:30:00", low_tide_height: 0.4 });
  it("rises to the next high water as a smooth wave", () => {
    const tide = tideOf(noaa, now, false)!;
    const at = tideNow(tide, now.getTime());
    expect([at.move, at.next.high]).toEqual(["rising", true]);
    expect(at.height).toBeGreaterThan(3);
    expect(at.height).toBeLessThan(6);
    expect(postOf(tide)).toEqual({ from: 0, step: 2 });
    vi.setSystemTime(now);
    expect(said("tideboat", [noaa], "sensor.tide")).toMatch(/\|\d\.\d ft, rising\|High 1:12\s?AM\|/);
  });
  it("says a sensor's own words when it has no heights", () => {
    expect(tideOf(one("sensor.tide", "High tide at 1:12 AM"), now, false)).toBeUndefined();
    expect(said("tideboat", [one("sensor.tide", "High tide at 1:12 AM", { friendly_name: "Tide" })], "sensor.tide")).toContain("|High tide|at 1:12 AM|");
  });
});

describe("the front page", () => {
  const now = new Date(2026, 11, 16, 12);
  const storm = one("sensor.nws_alerts", "1", { friendly_name: "NWS Alerts", Alerts: [{ Event: "Winter Storm Warning", Severity: "Severe", Onset: "2026-12-17T18:00:00", Ends: "2026-12-18T06:00:00" }] });
  it("reads the warnings of the integrations people have", () => {
    expect(warningsOf(storm)).toMatchObject([{ title: "Winter storm warning", level: 2 }]);
    expect(warningsOf(one("sensor.dwd_warning_level", "3", { friendly_name: "Harbor warning level", warning_count: 1, warning_1_name: "STURMBÖEN", warning_1_level: 3 }))).toMatchObject([{ title: "Sturmböen", level: 3 }]);
    expect(warningsOf(one("binary_sensor.meteoalarm", "on", { friendly_name: "Meteoalarm", event: "Yellow wind warning", awareness_level: "2; yellow; Moderate" }))).toMatchObject([{ level: 1 }]);
    expect(warningsOf(one("sensor.warnings", "1", { friendly_name: "Warnings", alert_1: "Blizzard warning", alert_time_1: "2026-12-16T10:00:00" }))).toMatchObject([{ title: "Blizzard warning" }]);
    expect(warningsOf(one("binary_sensor.meteoalarm", "off"))).toEqual([]);
    expect(warningsOf(one("binary_sensor.meteoalarm", "unavailable"))).toBeUndefined();
  });
  it("puts the worst first and leaves out what is over", () => {
    const level = (title: string, l: 1 | 2 | 3, end?: Date) => ({ title, level: l, start: undefined, end });
    expect(warningsNow([level("Fog", 1), level("Flood", 3), level("Old", 3, new Date(2026, 11, 15)), level("Fog", 1)], now).map((w) => w.title)).toEqual(["Flood", "Fog"]);
    expect(timesOf(warningsOf(storm)![0]!)[0]).toMatch(/^Thu 6\s?PM to Fri 6\s?AM$/);
  });
  it("never says All calm for a sensor that does not answer", () => {
    expect(said("frontpage", [{ ...storm, state: "0", attributes: { friendly_name: "NWS Alerts" } }], "sensor.nws_alerts")).toContain("|All|calm|No warnings|");
    const gone = said("frontpage", [{ ...storm, state: "unavailable", attributes: { friendly_name: "NWS Alerts" } }], "sensor.nws_alerts");
    expect(gone).toContain("No data");
    expect(gone).not.toMatch(/All\|?\s*calm/);
  });
  it("fits any headline, and cuts none in the middle of a word", () => {
    for (const title of ["Fog", "Winter storm warning", "Red flag warning for low humidity and strong wind in the whole valley", "Schneeverwehungen"]) {
      const { lines, size } = headline(title, 147, 69, 35, 2);
      expect(lines.length).toBeLessThanOrEqual(2);
      expect(size).toBeGreaterThan(6);
      const all = title.split(" ");
      for (const word of lines.join(" ").replace("…", "").split(" ")) expect(all).toContain(word);
    }
    expect([isWintry("Winter storm warning"), isWintry("Heat advisory"), isWintry("Sturmböen")]).toEqual([true, false, true]);
  });
});

describe("the moon and the seasons", () => {
  it("knows the moon of a night", () => {
    // Full on Dec 24 2026 at 01:28 UTC, new on Dec 9 at 00:52 UTC.
    const [full, dark] = [Date.UTC(2026, 11, 24, 1, 28), Date.UTC(2026, 11, 9, 0, 52)];
    expect(moonAt(full).angle).toBeCloseTo(180, 0);
    expect(moonAt(full).lit).toBeGreaterThan(0.99);
    expect([moonName(full), moonName(dark), moonName(dark + 3 * 86_400_000), moonName(full - 3 * 86_400_000)]).toEqual(["Full moon", "New moon", "Waxing crescent", "Waxing moon"]);
    expect(fullWords(new Date(full))).toBe("Full tonight");
    expect(fullWords(new Date(full - 7 * 86_400_000))).toBe("Full in 7 days");
  });
  it("turns the moon and the year in the south", () => {
    const south = one("zone.home", "0", { latitude: -33.9 });
    expect(text(livePicture(input("moonphase", [south])).body)).toContain("rotate(180)");
    expect(text(livePicture(input("moonphase", [{ ...south, attributes: { latitude: 42 } }])).body)).not.toContain('rotate(180)">');
    expect(said("yeartree", [south])).toContain("|Late spring|");
    expect(monthOf(new Date(2026, 0, 1), true)).toBeCloseTo(6);
  });
  it("names the season by the date", () => {
    expect([seasonOf(new Date(2026, 11, 16), false), seasonOf(new Date(2026, 11, 25), false), seasonOf(new Date(2026, 3, 18), false), seasonOf(new Date(2026, 9, 2), false)]).toEqual(["Late fall", "Winter", "Spring", "Fall"]);
    expect(said("yeartree", [one("sensor.season", "autumn")], "sensor.season")).toContain("|Fall|Dec 16|");
  });
});
