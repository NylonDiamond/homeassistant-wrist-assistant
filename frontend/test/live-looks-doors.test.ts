// The stills of the doors, locks, windows and shades board: every face at every
// size and in every state, and the words the pictures say.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { LIVE_FACES, type LiveEntity, type LiveFace, liveFace } from "../src/watch-pages/live-tiles.js";
import { cardLines, doorsLooks } from "../src/watch-pages/live/looks/doors.js";
import { placeWords, readShade } from "../src/watch-pages/live/looks/doors-kit.js";
import { flapWay } from "../src/watch-pages/live/looks/doors-sensors.js";
import { eyesOf, moodOf } from "../src/watch-pages/live/looks/doors-shades.js";
import { type House, brokenOf, frontOf, houseOf, isWhole, lineOf, namesIn, sampleThing, sealWords, shortNames, titleOf } from "../src/watch-pages/live/looks/doors-things.js";
import { loadAllLooks } from "../src/watch-pages/live/looks/index.js";
import { type LiveStillInput, liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

/** A template as text, the drawings made from a string too. */
function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  if (strings === undefined) return (values ?? []).map(text).join("");
  return strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
type States = Record<string, LiveEntity>;
const FACES = LIVE_FACES.filter((face) => face.board === 42);
const MAIN = LIVE_STATES as unknown as States;
const tile = (face: LiveFace, colSpan: number, rowSpan: number, more: Record<string, unknown> = {}): WatchPageTile =>
  ({ id: "T", gridCol: 0, gridRow: 0, tileControl: "live", entityId: String(face.example.entityId), live: { ...(face.example.live as object), face: face.id }, colSpan, rowSpan, ...more }) as WatchPageTile;
const size = (device: "iphone" | "watch", cols: number, rows: number) => (device === "iphone" ? [cols * 30.9 - 10, rows * 32.6 - 10] : [cols * 16.8 - 4, rows * 16.3 - 4]) as [number, number];
const input = (face: LiveFace, device: "iphone" | "watch", cols: number, rows: number, more: Partial<LiveStillInput> = {}, own: Record<string, unknown> = {}): LiveStillInput => {
  const [width, height] = size(device, cols, rows);
  return { tile: tile(face, cols, rows, own), face, device, width, height, states: MAIN as never, home: LIVE_HOME, ...more };
};
const every = (draw: (face: LiveFace, device: "iphone" | "watch", cols: number, rows: number) => void) => {
  for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) draw(face, device, cols, rows);
};
const BROKEN = /undefined|NaN|Infinity|\[object|[\u2013\u2014]/;
const check = (given: LiveStillInput, what: string): string => {
  const { body, vars } = livePicture(given);
  const drawn = text(body);
  expect(drawn, what).not.toMatch(BROKEN);
  expect(vars ?? "", what).not.toMatch(BROKEN);
  return drawn;
};
/** The words of a picture, without its drawing. */
const said = (drawn: string): string => drawn.replace(/<style[\s\S]*?<\/style>|<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes }) as LiveEntity;
const home = (rows: readonly (readonly [LiveEntity, string | null])[]) => ({
  states: Object.fromEntries(rows.map(([entity]) => [entity.entity_id, entity])) as never,
  home: { areas: { hall: { name: "Hall" }, kitchen: { name: "Kitchen" }, garage: { name: "Garage" } }, devices: {}, entities: Object.fromEntries(rows.map(([entity, area]) => [entity.entity_id, { area_id: area, device_id: null }])) } as never,
});

beforeAll(loadAllLooks);

describe("the stills of the doors", () => {
  it("are one for each face of the board", () => {
    expect(Object.keys(doorsLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
    expect(FACES).toHaveLength(16);
  });

  it("draw at every size with a home, with an empty one and with none", () => {
    every((face, device, cols, rows) => {
      for (const more of [{}, { states: undefined, home: undefined }, { states: {}, home: {} }]) check(input(face, device, cols, rows, more as never), `${face.id} ${device} ${cols} x ${rows}`);
    });
  });

  it("draw every state of what they show, and long names", () => {
    const words = ["unavailable", "unknown", "on", "off", "locked", "unlocked", "jammed", "locking", "unlocking", "open", "closed", "opening", "closing"];
    every((face, device, cols, rows) => {
      for (const state of words) {
        const states = Object.fromEntries(Object.entries(MAIN).map(([id, entity]) => [id, /^(lock|cover|binary_sensor|select)\./.test(id) ? { ...entity, state, attributes: { ...entity.attributes, current_position: undefined } } : entity]));
        check(input(face, device, cols, rows, { states: states as never }), `${face.id} ${device} ${cols} x ${rows} ${state}`);
      }
      check(input(face, device, cols, rows, {}, { customLabel: "Grandmother's Upstairs Guest Bathroom" }), `${face.id} long`);
    });
  });

  it("use an id of a gradient once on a page", () => {
    const ids = FACES.flatMap((face) => [0, 1].flatMap(() => [...check(input(face, "iphone", ...(face.size.iphone.drawn[0] as [number, number])), face.id).matchAll(/ id="([^"]+)"/g)].map((found) => found[1]!)));
    expect(ids.length).toBeGreaterThan(40);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("are gray and quiet where nobody answers", () => {
    for (const face of FACES.filter((each) => !String(each.example.entityId).startsWith("live."))) {
      const id = String(face.example.entityId);
      const states = { ...MAIN, [id]: { ...MAIN[id]!, state: "unavailable" } };
      const given = input(face, "iphone", ...(face.size.iphone.drawn[0] as [number, number]), { states: states as never });
      expect(livePicture(given).cls, face.id).toContain("na");
      expect(said(check(given, face.id)), face.id).toContain("No answer");
    }
  });

  it("offer no slide where a lock takes a tap, or is not locked", () => {
    const face = liveFace("streetdoor")!;
    const drawn = (state: string, live: object = {}) => check(input(face, "iphone", 6, 7, { states: { ...MAIN, "lock.front_door": { ...MAIN["lock.front_door"]!, state } } as never }, { live: { face: "streetdoor", ...live } }), state);
    expect(drawn("locked")).toContain("dr3h right");
    expect(drawn("unlocked")).not.toContain("dr3h right");
    expect(drawn("unavailable")).not.toContain("dr3h right");
  });
});

describe("the words", () => {
  it("say where a shade is, and never guess", () => {
    expect([0, 1, 2, 52.4, 98, 99].map(placeWords)).toEqual(["Closed", "Closed", "2% open", "52% open", "98% open", "Open"]);
    expect(readShade(one("cover.a", "unavailable"))).toMatchObject({ gone: true, words: "No answer", slides: false });
    expect(readShade(one("cover.a", "unknown")).words).toBe("Position unknown");
    // It can be set to a place and says none: not drawn as wide open.
    expect(readShade(one("cover.a", "open", { supported_features: 15 }))).toMatchObject({ gone: true, words: "Position unknown" });
    expect(readShade(one("cover.a", "open", { supported_features: 15, current_position: 40 }))).toMatchObject({ gone: false, v: 40, words: "40% open" });
  });

  it("keep a state whole in the smallest tiles", () => {
    const crack = liveFace("lightcrack")!;
    const id = String(crack.example.entityId);
    const gone = { ...MAIN, [id]: { ...MAIN[id]!, state: "unavailable" } } as never;
    expect(said(check(input(crack, "watch", 4, 5, { states: gone }), "crack"))).toContain("No answer");
    const zip = liveFace("zipper")!;
    const lost = { ...MAIN, "cover.porch_screen": one("cover.porch_screen", "open", { friendly_name: "Porch Screen", supported_features: 15 }) } as never;
    expect(said(check(input(zip, "watch", 6, 6, { states: lost }), "zip"))).toContain("Not known");
  });

  it("break the hanger's words where the lines are most alike", () => {
    expect(cardLines("Do not disturb")).toEqual(["Do not", "disturb"]);
    expect(cardLines("Come in")).toEqual(["Come", "in"]);
    expect(cardLines("Busy")).toEqual(["Busy"]);
  });

  it("say how awake the sleepy house is, and share the shades between its eyes", () => {
    expect([0, 20, 50, 80, 100].map(moodOf)).toEqual(["Fast asleep", "Dozing off", "Half awake", "Awake", "Wide awake"]);
    const shades = ["a", "b", "c"].map((name) => one(`cover.${name}`, "open"));
    const [left, right] = eyesOf(shades);
    expect(new Set([...left, ...right].map((each) => each.entity_id)).size).toBe(3);
    expect(eyesOf(shades.slice(0, 1)).every((own) => own.length === 1)).toBe(true);
  });

  it("know the ways of a cat flap", () => {
    expect(["Locked", "in only", "Out only", "unlocked"].map(flapWay)).toEqual(["shut", "in", "out", "both"]);
    expect(flapWay("banana")).toBeUndefined();
  });
});

describe("all doors and windows of a home", () => {
  const front = one("lock.front", "locked", { friendly_name: "Front Door Lock" });
  const sensor = one("binary_sensor.front", "on", { friendly_name: "Front Door", device_class: "door" });
  const window = one("binary_sensor.kitchen", "off", { friendly_name: "Kitchen Window", device_class: "window" });
  const read = (rows: Parameters<typeof home>[0]) => houseOf(liveDraw(input(liveFace("housefront")!, "iphone", 12, 7, home(rows), { live: { face: "housefront" } })));

  it("count a door and its sensor once, and open wins over locked", () => {
    const house = read([[front, "hall"], [sensor, "hall"], [window, "kitchen"]]);
    expect(house.things.map((thing) => [thing.kind, thing.stand])).toEqual([["window", "shut"], ["lock", "open"]]);
    expect(titleOf(house)[0]).toBe("1 open");
    expect(lineOf(house, 38)).toBe("Front");
    expect(isWhole(house)).toBe(false);
  });

  it("never say all is locked while a lock was left out or does not answer", () => {
    const fine = read([[front, "hall"], [window, "kitchen"]]);
    expect(titleOf(fine)[0]).toBe("All shut and locked");
    expect(titleOf(read([[front, "hall"], [one("lock.model_y", "unlocked", { friendly_name: "Model Y" }), null]]))[0]).toBe("All shut");
    const quiet = read([[{ ...front, state: "unavailable" }, "hall"], [window, "kitchen"]]);
    expect(titleOf(quiet)[0]).toBe("All shut, 1 not known");
    expect(isWhole(quiet)).toBe(false);
    expect(sealWords(quiet)[0]).toMatch(/no answer$/);
  });

  const house = (...things: House["things"]): House => ({ things, others: false });
  it("say what is wrong on the seal", () => {
    expect(sealWords(house())[0]).toBe("No doors here");
    expect(sealWords(house(sampleThing("lock", "Shed", "unlocked")))[0]).toBe("Shed unlocked");
    expect(sealWords(house(sampleThing("lock", "Shed", "unlocked"), sampleThing("door", "Patio Door", "open")))[0]).toBe("2 doors not locked");
    expect(sealWords(house({ ...sampleThing("lock", "Shed", "unlocked"), closing: true }))).toEqual(["Locking"]);
    const now = new Date(2026, 11, 25, 22, 0);
    const at = (date: Date) => ({ ...sampleThing("lock", "Shed"), entity: { ...front, last_changed: date.toISOString() } as LiveEntity });
    expect(sealWords(house(at(new Date(2026, 11, 25, 21, 12))), now)[0]).toMatch(/^Sealed at .*9:12|^Sealed at 21:12/);
    expect(sealWords(house(at(new Date(2026, 11, 24, 21, 12))), now)[1]).toBe("Sealed yesterday");
    expect(sealWords(house(at(new Date(2026, 10, 1))), now)).toEqual(["Sealed"]);
  });

  it("put the open ones first, and a shade is no way in", () => {
    const all = house(sampleThing("lock", "A", "unlocked"), sampleThing("window", "B", "open"), sampleThing("shade", "C", "unknown", 50));
    expect(brokenOf(all).map((thing) => thing.name)).toEqual(["B", "A"]);
    expect(titleOf(all)).toEqual(["1 open, 1 unlocked", "1 open, 1 unlocked", "1 open"]);
  });

  it("find the front door, and shorten names only while they differ", () => {
    expect(frontOf([sampleThing("lock", "Back Door"), sampleThing("lock", "Front Door")])?.name).toBe("Front Door");
    expect(frontOf([sampleThing("window", "Front")])).toBeUndefined();
    expect(shortNames(["Kitchen window", "Patio Door"])).toEqual(["Kitchen", "Patio"]);
    expect(shortNames(["Kitchen window", "Kitchen door"])).toEqual(["Kitchen window", "Kitchen door"]);
    expect(namesIn(["Kitchen", "Garage", "Patio"], 38)).toBe("Kitchen, Garage and Patio");
    expect(namesIn(["Kitchen", "Garage", "Patio"], 10)).toBe("Kitchen and 2 more");
  });
});
