// The stills of the looks of people, places and things: what they say of a home
// that has less than the mock, and that nothing of them is made up.

import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveDevice, type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { handAngles, sectorsOf, spread } from "../src/watch-pages/live/looks/people-family.js";
import { countOf, minuteWords, tagIcon } from "../src/watch-pages/live/looks/people-kit.js";
import { placeColors } from "../src/watch-pages/live/looks/people-more.js";
import { peopleLooks } from "../src/watch-pages/live/looks/people.js";
import { type LiveStillInput, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

await loadLooks(46);

/** What is drawn as one string, the drawings in it too. */
function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/&nbsp;/g, " ").replace(/\|[|\s]*/g, "|");

const faces = LIVE_FACES.filter((face) => face.board === 46);
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
type States = Record<string, LiveEntity>;
const one = (entity_id: string, state: string, name: string, attributes: Record<string, unknown> = {}, minutes = 30): States => ({
  [entity_id]: { entity_id, state, attributes: { friendly_name: name, ...attributes }, last_changed: new Date(Date.now() - minutes * 60_000).toISOString() } as LiveEntity,
});
const tileOf = (id: string, more: Record<string, unknown> = {}, live: Record<string, unknown> = {}): WatchPageTile =>
  ({ ...liveFace(id)!.example, id: "T", ...more, live: { ...(liveFace(id)!.example.live as object), ...live } }) as unknown as WatchPageTile;
/** What a face draws of these states. */
function drawn(id: string, states: States | undefined, more: Record<string, unknown> = {}, live: Record<string, unknown> = { with: undefined }, device: LiveDevice = "iphone"): string {
  const face = liveFace(id)!;
  const [cols, rows] = face.size[device].drawn[0]!;
  const width = device === "watch" ? (cols * 202) / 12 - 4 : (cols * 371) / 12 - 10;
  const height = device === "watch" ? rows * 16.3 - 4 : rows * 32.6 - 10;
  return text(livePicture({ tile: tileOf(id, { colSpan: cols, rowSpan: rows, ...more }, live), face, device, width, height, icons, ...(states === undefined ? {} : { states, home: {} }) } as LiveStillInput).body);
}

const FAMILY: States = { ...one("zone.home", "1", "Home", { latitude: 42, longitude: -83 }), ...one("person.ann", "home", "Ann"), ...one("person.ben", "not_home", "Ben"), ...one("person.cat", "Gym", "Cat") };
const COMING: States = { ...FAMILY, ...one("sensor.ben_direction_of_travel", "towards", "Ben Direction of travel"), ...one("sensor.ben_travel_time_home", "20", "Ben Travel Time Home", { unit_of_measurement: "min", device_class: "duration" }) };

describe("every look of people", () => {
  it("has a still", () => {
    expect(faces).toHaveLength(19);
    expect(Object.keys(peopleLooks.stills).sort()).toEqual(faces.map((face) => face.id).sort());
  });

  const gone = Object.fromEntries(Object.entries(LIVE_STATES).map(([id, state]) => [id, { ...state, state: "unavailable", attributes: { friendly_name: state.attributes.friendly_name } }]));
  const homes = { "its good sample": undefined, "the demo home": LIVE_STATES, "an empty home": {}, "a home that does not answer": gone };
  for (const [what, states] of Object.entries(homes)) it(`draws ${what} at every size, on both devices`, () => {
    for (const face of faces) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) {
      const tile = tileOf(face.id, { colSpan: cols, rowSpan: rows });
      const [width, height] = device === "watch" ? [(cols * 202) / 12 - 4, rows * 16.3 - 4] : [(cols * 371) / 12 - 10, rows * 32.6 - 10];
      const live = text(livePicture({ tile, face, device, width, height, icons, ...(states === undefined ? {} : { states, home: LIVE_HOME }) } as LiveStillInput).body);
      expect(live.length, face.id).toBeGreaterThan(200);
      expect(live, `${face.id} ${device}`).not.toMatch(/undefined|NaN|Infinity|\[object|[\u2013\u2014]|…/);
    }
  });

  it("asks who shows where the home has places but nobody", () => {
    // With nothing found at all the frame shows the good sample, marked Example.
    for (const id of ["famclock", "citylines"]) expect(words(drawn(id, one("zone.home", "0", "Home"))), id).toContain("|Pick who shows|");
  });

  it("gives two drawings on a page ids of their own", () => {
    for (const face of faces) {
      const ids = (markup: string) => [...markup.matchAll(/\sid="?([\w-]+)"?/g)].map((found) => found[1]!);
      const [first, second] = [ids(drawn(face.id, LIVE_STATES as States)), ids(drawn(face.id, LIVE_STATES as States))];
      expect(first.filter((id) => second.includes(id)), face.id).toEqual([]);
    }
  });
});

describe("where somebody is", () => {
  it("is on the way only when a sensor says so", () => {
    const row = (states: States) => words(drawn("inorout", states));
    expect(row(FAMILY)).toMatch(/\|Ben\|Out\|/);
    expect(row(COMING)).toMatch(/\|Ben\|20 min\|/);
    // The minutes of a drive home say nothing of whether it was begun.
    const { "sensor.ben_direction_of_travel": _way, ...still } = COMING;
    expect(row(still)).toMatch(/\|Ben\|Out\|/);
  });

  it("is the name of the place, or unknown, never home by guess", () => {
    const said = words(drawn("inorout", { ...FAMILY, ...one("person.ben", "unknown", "Ben") }));
    expect(said).toMatch(/\|Cat\|Gym\|/);
    expect(said).toMatch(/\|Ben\|Unknown\|/);
    expect(words(drawn("homeline", { ...FAMILY, ...one("person.ben", "unknown", "Ben") }))).toContain("|1 home|1 out, 1 unknown|");
  });

  it("is counted, and the soonest is named", () => {
    expect(words(drawn("littlehouse", FAMILY))).toMatch(/\|1 home\|2 out\|/);
    expect(words(drawn("homeline", COMING))).toMatch(/\|1 home\|Ben, 20 min\|/);
    expect(words(drawn("dinnertable", COMING))).toContain("|2 for dinner|");
    expect(words(drawn("dinnertable", { ...one("person.ben", "not_home", "Ben") }))).toContain("|Nobody for dinner|");
    expect(countOf([]).everyone).toBe(false);
  });

  it("is of the tile's own person only, when it has one", () => {
    const own = words(drawn("initials", FAMILY, { entityId: "person.cat" }));
    expect(own).toContain("Gym");
    expect(own).not.toContain("|Home|");
  });

  it("is told in hours past an hour", () => {
    expect([0.2, 20, 60, 135].map(minuteWords)).toEqual(["1 min", "20 min", "1 h", "2 h 15 min"]);
  });
});

describe("the family clock", () => {
  it("has Home on top and Out at the bottom, and the way only where a sensor knows it", () => {
    const places = [{ name: "Work", icon: "" }, { name: "School", icon: "" }];
    expect(sectorsOf(places, false, false).map((s) => [s.key, s.angle])).toEqual([["home", 0], ["at work", 90], ["out", 180], ["at school", 270]]);
    expect(sectorsOf(places, true, false).map((s) => s.name)).toContain("On the way");
    expect(sectorsOf(places, true, true).map((s) => s.name)).not.toContain("On the way");
  });

  it("keeps hands at the same place apart", () => {
    const at = handAngles([0, 0, 0], 30).sort((a, b) => a - b);
    expect(at[1]! - at[0]!).toBeGreaterThan(28);
    expect(at[2]! - at[1]!).toBeGreaterThan(28);
  });
});

describe("boats and faces on a line", () => {
  it("stand apart, those at home first, inside the tile", () => {
    const member = (at: "home" | "out", share: number) => ({ at, share }) as Parameters<typeof spread>[0][number];
    const xs = spread([member("out", 1), member("home", 0), member("home", 0), member("out", 1)], 100, 320, 60);
    expect(xs[1]!).toBeLessThan(xs[0]!);
    expect(Math.max(...xs)).toBeLessThanOrEqual(320);
    const row = [...xs].sort((a, b) => a - b);
    for (let i = 1; i < row.length; i++) expect(row[i]! - row[i - 1]!).toBeGreaterThanOrEqual(60);
  });
});

describe("the day", () => {
  it("gives a place the same color in every row", () => {
    const color = placeColors(["Gym", "Work", "Gym"]);
    expect(color("place", "Gym")).toBe(color("place", "Gym"));
    expect(color("home", "")).not.toBe(color("place", "Gym"));
  });
});

describe("things", () => {
  it("hang by the door only when they are home", () => {
    const pick = { with: { things: ["device_tracker.keys"] } };
    expect(words(drawn("doorhooks", one("device_tracker.keys", "home", "Keys"), {}, pick))).toMatch(/\|Keys\|Home\|/);
    expect(words(drawn("doorhooks", one("device_tracker.keys", "Gym", "Keys"), {}, pick))).toMatch(/\|Keys\|At Gym\|/);
    expect(words(drawn("doorhooks", one("device_tracker.keys", "unavailable", "Keys"), {}, pick))).toMatch(/\|Keys\|Unknown\|/);
  });

  it("have a sign of their name", () => {
    expect(["House Keys", "Bike", "Monkey"].map((name) => tagIcon(name))).toEqual(["key.fill", "bicycle", "tag.fill"]);
  });

  it("say no time where nobody knows", () => {
    const tag = (state: string) => words(drawn("luggage", one("device_tracker.bag", state, "Bag"), { entityId: "device_tracker.bag" }));
    expect(tag("Airport")).toMatch(/Airport.*Since/);
    expect(tag("unavailable")).toContain("Unknown");
    expect(tag("unavailable")).not.toContain("Since");
  });

  it("have a dash for minutes that no sensor gives", () => {
    const sign = (state: string) => words(drawn("roadsign", one("sensor.drive_to_work", state, "Drive to Work", { unit_of_measurement: "min" }), {}, { with: { drives: ["sensor.drive_to_work"] } }));
    expect(sign("24")).toMatch(/\|Work\|.*24/);
    expect(sign("unavailable")).not.toMatch(/\d/);
  });

  it("show the cat only while its sensor says where it is", () => {
    const cat = (state: string) => words(drawn("catbasket", one("binary_sensor.miso", state, "Miso"), { entityId: "binary_sensor.miso" }));
    expect(cat("on")).toContain("In since");
    expect(cat("off")).toContain("Out 30 min");
    expect(cat("unavailable")).toContain("Unknown");
  });
});
