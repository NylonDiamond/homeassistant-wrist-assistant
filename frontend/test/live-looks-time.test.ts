// The stills of the looks of time (board 18 of the mocks): each is drawn at
// every size, with a home, with an empty one and with none, and what the home
// lacks is drawn as the table says.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { LOOKS_4_ENTITIES, LOOKS_4_ROWS } from "../dev/live-home-looks-4.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { departsAt, onFlaps, stopName } from "../src/watch-pages/live/looks/time-boards.js";
import { wallClock } from "../src/watch-pages/live/looks/time-clocks.js";
import { birthdayOn, cakeWords, whoseIn } from "../src/watch-pages/live/looks/time-days.js";
import { momentIn } from "../src/watch-pages/live/looks/time-kit.js";
import { digitsOf, eggWords } from "../src/watch-pages/live/looks/time-timers.js";
import { timeLooks } from "../src/watch-pages/live/looks/time.js";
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

type Size = readonly [cols: number, rows: number, width: number, height: number];
const PHONE: Size = [12, 6, 361, 186];
/** What a face draws of these entities. `own` is the tile's; `picks` are what
 * its roles take; `set` are its options. */
function input(face: string, all: readonly LiveEntity[], { own, picks, set, size = PHONE, device = "iphone" }: { own?: string; picks?: Record<string, string[]>; set?: Record<string, unknown>; size?: Size; device?: "iphone" | "watch" } = {}): LiveStillInput {
  const live = { face, ...(picks === undefined ? {} : { with: picks }), ...(set === undefined ? {} : { set }) };
  const tile = { id: "T", entityId: own ?? "live.X", gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live } as unknown as WatchPageTile;
  const home = { areas: {}, devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: null, device_id: "d" }])) };
  return { tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);

const FACES = LIVE_FACES.filter((face) => face.board === 50);
const HOME: Record<string, unknown> = { ...LIVE_STATES, ...Object.fromEntries(LOOKS_4_ROWS.map(([id, state, name, attributes]) => [id, one(id, state, { friendly_name: name, ...attributes })])) };
const NOW = new Date(2026, 11, 23, 21, 41);
beforeAll(() => loadLooks(50));
beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ["Date"] }); });
afterEach(() => { vi.useRealTimers(); });

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(FACES).toHaveLength(10);
    expect(Object.keys(timeLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of [...face.size[device].drawn, ...face.size[device].least]) for (const states of [HOME, {}, undefined]) for (const entity of [undefined, ...(LOOKS_4_ENTITIES[face.id] ?? [])]) {
      const tile = { ...face.example, ...(entity === undefined || entity.startsWith("live.") ? {} : { entityId: entity, live: {} }), id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
      const unit = device === "watch" ? [16.8, 16.3] : [30.9, 32.6];
      const picture = livePicture({ tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states: states as never, home: LIVE_HOME, icons });
      const markup = text(picture.body);
      expect(markup.length, face.id).toBeGreaterThan(100);
      expect(markup, `${face.id} ${entity} ${device} ${cols} x ${rows}`).not.toMatch(/undefined|NaN|Infinity|\[object|[–—]|data-hit|animation|\d\.\d{4}/);
      expect(picture.cls ?? "", face.id).not.toMatch(/undefined/);
    }
  });

  it("gives a style that draws them itself plain facts", () => {
    expect(Object.keys(timeLooks.plain ?? {}).sort()).toEqual(["familylines"]);
    for (const [id, plain] of Object.entries(timeLooks.plain ?? {})) for (const states of [HOME, undefined]) {
      const face = liveFace(id)!;
      const said = plain(liveDraw({ tile: { ...face.example, id: "T" } as unknown as WatchPageTile, face, device: "iphone", width: 361, height: 186, states: states as never, home: LIVE_HOME }))!;
      expect(said.name, id).not.toBe("");
      expect(said.isGone, id).toBe(false);
      expect(JSON.stringify(said)).not.toMatch(/undefined|NaN/);
    }
  });

  it("is quiet when its thing does not answer", () => {
    const things: Record<string, string> = { flipclock: "input_datetime.a", eggtimer: "timer.a", familylines: "calendar.a", horizondays: "input_datetime.a", stationboard: "sensor.a", receiptlist: "todo.a", birthdaycake: "input_datetime.a", handtally: "counter.a" };
    for (const [face, own] of Object.entries(things)) for (const device of ["iphone", "watch"] as const) {
      const size = liveFace(face)!.size[device].first;
      const picture = livePicture(input(face, [one(own, "unavailable", { friendly_name: "Old Thing" })], { own, device, size: [...size, size[0] * (device === "watch" ? 16.8 : 30.9), size[1] * (device === "watch" ? 16.3 : 32.6)] }));
      expect(picture.cls, face).toContain("gone");
      expect(words(text(picture.body)).replace(/\|/g, " "), face).toMatch(/Offline|O F F L I N E/);
    }
  });

  it("has ids of its own for each drawing", () => {
    const ids = [1, 2].map(() => /id="([^"]+)"/.exec(drawn("birthdaycake", []))![1]);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("clocks", () => {
  it("know the time of a place, and nothing for a wrong one", () => {
    const at = new Date(Date.UTC(2026, 11, 23, 12, 0));
    expect([wallClock(at, "Asia/Tokyo")?.getHours(), wallClock(at, "Asia/Kolkata")?.getMinutes(), wallClock(at, "No/Where")]).toEqual([21, 30, undefined]);
  });

  it("show a time of the home with its name on it", () => {
    const flip = words(drawn("flipclock", [one("input_datetime.wake", "06:45:00", { friendly_name: "Wake up", has_time: true, has_date: false })], { own: "input_datetime.wake" }));
    expect(flip).toContain("|6|");
    expect(flip).toContain("|45|");
    expect(flip).toContain("|Wake up|");
    expect(words(drawn("flipclock", [one("input_datetime.day", "2027-01-04", { friendly_name: "Trip", has_time: false })], { own: "input_datetime.day" }))).toContain("No time set");
    expect(momentIn(one("sensor.a", "06:45"), NOW)?.getDate()).toBe(24);
  });
});

describe("timers", () => {
  const run = { mode: "run", left: 724, length: 900, gone: false, name: "Pasta" } as const;
  it("say how long, paused, done, off and offline", () => {
    expect([digitsOf(724), digitsOf(59.2), digitsOf(4324)]).toEqual(["12:04", "1:00", "1:12:04"]);
    expect(eggWords(run)).toEqual({ line: "Pasta", time: "12:04", short: "12:04" });
    expect(eggWords({ ...run, mode: "done", left: 0 }).line).toBe("Pasta is ready");
    expect(eggWords({ ...run, mode: "pause" }).line).toBe("Paused");
    expect(eggWords({ ...run, mode: "idle", left: 0 })).toEqual({ line: "Off", time: "", short: "Off" });
    expect(eggWords({ ...run, gone: true }).short).toBe("Offline");
  });
});

describe("days", () => {
  const big = (date: string, more: Record<string, unknown> = {}) => words(drawn("horizondays", [one("light.x", "on")], { set: { name: "Lisbon", date, ...more } }));
  it("count to a day, from it, and say today", () => {
    expect(big("2027-01-04")).toContain("|12|");
    expect(big("2027-01-04")).toContain("|days until Lisbon|Monday, January 4|");
    expect(big("2026-12-24")).toContain("|day until Lisbon|");
    expect(big("2026-12-21")).toContain("|days ago, Lisbon|");
    expect(big("2026-12-23")).toContain("|Today|");
    expect(big("2020-12-25", { yearly: true })).toContain("|days until Lisbon|");
  });

  it("see in the number what the name says, or what was picked", () => {
    const number = (name: string, more = {}) => drawn("horizondays", [one("light.x", "on")], { set: { name, date: "2027-01-04", ...more } });
    expect(number("Ski trip")).toContain("#c9d6f4");
    expect(number("Paris")).toContain("#ffd27a");
    expect(number("Sam's wedding")).toContain("#7a2f6e");
    expect(number("Lisbon")).toContain("#24358c");
    expect(number("Lisbon", { look: "snow" })).toContain("#c9d6f4");
  });

  it("find whose birthday it is, and how old", () => {
    expect([whoseIn("Mia's birthday (2017)", "x"), whoseIn("Birthday", "Family"), whoseIn("Grandma\u2019s 80th Birthday", "x")]).toEqual(["Mia", "Family", "Grandma"]);
    const mia = birthdayOn("Mia", new Date(2017, 11, 23), NOW);
    expect(cakeWords(mia, NOW)).toEqual({ title: "Mia is 9 today", line: "Tap to blow them out", short: ["Mia is 9", "Today"] });
    expect(cakeWords(birthdayOn("Sam", new Date(1986, 0, 11), NOW), NOW)).toEqual({ title: "Sam turns 41", line: "January 11, in 19 days", short: ["Sam", "in 19 days"] });
    expect(birthdayOn("Leap", new Date(2016, 1, 29), NOW).day).toEqual(new Date(2027, 1, 28));
  });

  it("have as many candles as years, and numbers over twelve", () => {
    const cake = (state: string) => drawn("birthdaycake", [one("input_datetime.mia", state, { friendly_name: "Mia's birthday", has_date: true, has_time: false })], { own: "input_datetime.mia" });
    // A candle has its two stripes.
    expect(cake("2017-12-23").match(/#00000030/g)).toHaveLength(9);
    expect(cake("1986-12-23")).toContain(">40</text>");
    expect(words(drawn("birthdaycake", [one("light.x", "on")], {}))).not.toContain("undefined");
  });
});

describe("what comes next", () => {
  const event = (id: string, name: string, message: string, start: string, end: string) => one(id, "off", { friendly_name: name, message, start_time: `2026-12-24 ${start}:00`, end_time: `2026-12-24 ${end}:00`, all_day: false });
  const family = [event("calendar.alex", "Alex", "Skating", "10:00", "11:00"), event("calendar.sam", "Sam", "Wrap the gifts", "09:00", "10:00"), event("calendar.mia", "Mia", "Skating", "10:00", "11:00")];
  const picks = { calendars: family.map((e) => e.entity_id) };

  it("brings the lines of a family together", () => {
    const markup = drawn("familylines", family, { picks });
    expect(words(markup)).toContain("|Wrap the gifts|9:00 AM, Sam|");
    expect(words(markup)).toContain("|Tomorrow|");
    expect(markup.match(/stroke-linejoin="round"/g)).toHaveLength(3);
    expect(words(drawn("familylines", [one("calendar.a", "off", { friendly_name: "Alex" })], { picks: { calendars: ["calendar.a"] } }))).toContain("Nothing planned");
  });

  it("puts the calendars on a board", () => {
    const letters = words(drawn("stationboard", family, { picks: { shows: picks.calendars, calendars: picks.calendars } })).replace(/\|/g, "");
    expect(letters).toMatch(/What is next.*9:00WRAP.*SAM.*10:00SKATING.*ALEX/);
  });

  it("reads each way a sensor says when a bus goes", () => {
    expect(departsAt(one("sensor.a", "14", { unit_of_measurement: "min" }), NOW)).toEqual(new Date(2026, 11, 23, 21, 55));
    expect(departsAt(one("sensor.a", "22:04"), NOW)).toEqual(new Date(2026, 11, 23, 22, 4));
    expect(departsAt(one("sensor.a", "05:10"), NOW)).toEqual(new Date(2026, 11, 24, 5, 10));
    expect(departsAt(one("sensor.a", "2026-12-23T21:48:00"), NOW)).toEqual(new Date(2026, 11, 23, 21, 48));
    expect(departsAt(one("sensor.a", "14"), NOW)).toBeUndefined();
  });

  it("names the stop, and keeps whole words on the flaps", () => {
    expect(stopName(["Oak Street Next Bus", "Oak Street Night Bus Departure"])).toBe("Oak Street");
    expect(stopName(["Next Bus"])).toBeUndefined();
    expect([onFlaps("GROCERIES", 11), onFlaps("WRAP THE GIFTS", 11), onFlaps("DINNER AT GRANDMA'S", 11)]).toEqual(["GROCERIES", "WRAP", "DINNER"]);
  });
});

describe("lists and words", () => {
  it("count what is open on a receipt", () => {
    const list = (state: string, name = "Shopping") => words(drawn("receiptlist", [one("todo.a", state, { friendly_name: name })], { own: "todo.a", size: [6, 10, 176, 316] }));
    expect(list("3")).toContain("|3 to buy|");
    expect(list("3", "Chores")).toContain("|3 left|");
    expect(list("0")).toContain("Nothing to buy");
    expect(list("9")).toMatch(/\|\d more\|/);
  });

  it("show the number of a counter on its wheels, and none for its own count", () => {
    const wheels = (own: string | undefined, all: LiveEntity[]) => (drawn("handtally", all, own === undefined ? {} : { own }).match(/class="wh"[^>]*>[^<]?<\/div>/g) ?? []).map((one) => /.*>(.?)<\/div>/.exec(one)![1]).join("");
    expect(wheels("counter.a", [one("counter.a", "638", { friendly_name: "Coffee" })])).toBe("0638");
    expect(wheels("counter.a", [one("counter.a", "12045", { friendly_name: "Coffee" })])).toBe("12045");
    expect(wheels(undefined, [one("light.x", "on")])).toBe("");
    expect(words(drawn("handtally", [one("counter.a", "20", { friendly_name: "Chores", maximum: 20 })], { own: "counter.a", size: [6, 6, 176, 186] }))).toContain("|Full|");
  });
});
