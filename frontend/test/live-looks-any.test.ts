// The stills of the looks of any thing (board 20 of the mocks): each is drawn at
// every size, with a home, with an empty one and with none, and what the home
// lacks is drawn as the table says.

import { NO_ANSWERS } from "../src/watch-pages/live-answers.js";
import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { choicesOf, ringsOf, sixPlaces } from "../src/watch-pages/live/looks/any-choices.js";
import { leversIn, moonAt, signOff, wordRows } from "../src/watch-pages/live/looks/any-keys.js";
import { moment, shortName } from "../src/watch-pages/live/looks/any-kit.js";
import { dotsOf, rulerSteps, tubesFor } from "../src/watch-pages/live/looks/any-numbers.js";
import { lastOf } from "../src/watch-pages/live/looks/any-scenes.js";
import { anyLooks } from "../src/watch-pages/live/looks/any.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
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
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, more: object = {}): LiveEntity => ({ entity_id, state, attributes, ...more }) as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;

interface Given { options?: Record<string, unknown>; picked?: Record<string, string[]>; size?: readonly [number, number, number, number]; watch?: boolean; none?: boolean }
/** What a face draws of these entities: the first is the tile's own, unless the
 * tile has none. */
function input(face: string, all: readonly LiveEntity[], { options = {}, picked, size = [6, 6, 178, 188], watch = false, none = false }: Given = {}): LiveStillInput {
  const live = { face, set: options, ...(picked === undefined ? {} : { with: picked }) };
  const tile = { id: "T", entityId: none ? "live.X" : all[0]!.entity_id, gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live } as unknown as WatchPageTile;
  const home = { areas: {}, devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: null, device_id: null }])) };
  return { tile, face: liveFace(face)!, device: watch ? "watch" : "iphone", width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);
const said = (...args: Parameters<typeof input>): string => words(drawn(...args));

const WIDE = [12, 5, 361, 153] as const;
const FACES = LIVE_FACES.filter((face) => face.board === 52);
beforeAll(() => loadLooks(52));

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(FACES).toHaveLength(16);
    expect(Object.keys(anyLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [LIVE_STATES, {}, undefined]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
      const unit = device === "watch" ? [16.8, 16.3] : [30.9, 32.6];
      const picture = livePicture({ tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states, home: LIVE_HOME, icons });
      const markup = text(picture.body);
      const where = `${face.id} ${device} ${cols} x ${rows}`;
      expect(markup.length, where).toBeGreaterThan(100);
      expect(markup, where).not.toMatch(/undefined|NaN|Infinity|\[object|[–—]|data-hit|animation|\d\.\d{4}/);
      expect(picture.cls ?? "", where).not.toMatch(/undefined/);
    }
  });

  it("stands on a dark ground of its own in a whole style", () => {
    for (const id of ["wordrings", "cardhand", "marblejar", "telegraph", "scenedice", "woodruler"]) expect(anyLooks.styles.slice(anyLooks.styles.lastIndexOf("dx-pic")), id).toContain(`.k-${id}`);
  });

  it("never puts a name of the home into a drawing", () => {
    const evil = "<b>x</b>";
    for (const face of FACES) {
      const picture = drawn(face.id, [one("switch.a", "on", { friendly_name: evil, options: [evil, "b"] })], { size: WIDE });
      for (const svg of picture.match(/<svg[\s\S]*?<\/svg>/g) ?? []) expect(svg, face.id).not.toContain(evil);
    }
  });
});

describe("one that does not answer", () => {
  it("is quiet and says so, where there are words", () => {
    for (const [face, entity, says] of [["eclipse", "light.a", "No answer"], ["knifeswitch", "switch.a", "No answer"], ["litsign", "binary_sensor.a", "No answer"], ["telegraph", "select.a", "No answer"], ["wordrings", "script.a", "No answer"], ["datestamp", "script.a", "No answer"],
      ["marblejar", "counter.a", "No answer"], ["glowtubes", "sensor.a", "No number"], ["spiritlevel", "sensor.a", "No number"], ["hundreddots", "number.a", "No number"], ["woodruler", "number.a", "No number"]] as const) {
      const gone = input(face, [one(entity, "unavailable", { friendly_name: "Desk" })], { size: WIDE });
      expect(livePicture(gone).cls ?? "", face).toMatch(/\bna\b/);
      expect(words(text(livePicture(gone).body)), face).toContain(`|${says}|`);
    }
  });
});

describe("what is flipped", () => {
  it("has as many levers as there is room for", () => {
    expect([[true, 6], [true, 12], [false, 4], [false, 6], [false, 8], [false, 12]].map(([w, cols]) => leversIn(w as boolean, cols as number))).toEqual([1, 3, 1, 2, 3, 4]);
  });

  it("shows exactly the part of the sun that the light is at", () => {
    expect(moonAt(0)).toBeCloseTo(0, 3);
    expect(moonAt(1)).toBeCloseTo(2, 2);
    const x = moonAt(0.5);
    expect(1 - (2 * Math.acos(x / 2) - (x / 2) * Math.sqrt(4 - x * x)) / Math.PI).toBeCloseTo(0.5, 3);
    expect(said("eclipse", [one("light.a", "on", { brightness: 128, supported_color_modes: ["brightness"] })])).toContain("|50%|");
    expect(said("eclipse", [one("switch.a", "on")])).toContain("|On|");
  });

  it("says on a dark sign what the sensor says", () => {
    expect([signOff(one("binary_sensor.a", "off", { device_class: "door" })), signOff(one("calendar.a", "off")), signOff(one("switch.a", "off"))]).toEqual(["Closed", "No event", "Off"]);
    expect(said("litsign", [one("switch.a", "on", { friendly_name: "Studio" })], { size: WIDE, options: { words: "On air" } })).toContain("|ON AIR|");
    expect(said("litsign", [one("switch.a", "on", { friendly_name: "Studio" })], { size: WIDE })).toContain("|STUDIO|");
  });

  it("leaves whole names out and counts them", () => {
    const names = ["Coffee", "Heater", "Tree", "Fountain"].map((name) => ({ name }));
    const wide = (words: string) => words.length * 10;
    expect(wordRows(names, 400, 1, wide)).toEqual({ rows: [names], more: 0 });
    const few = wordRows(names, 160, 1, wide);
    expect([few.more, few.rows[0]!.map((one) => one.name)]).toEqual([2, ["Coffee", "Heater", "+2"]]);
  });

  it("puts nothing that opens the house there by itself", () => {
    const all = [one("switch.gate", "off", { friendly_name: "Front Gate" }), one("switch.lamp", "off", { friendly_name: "Lamp" })];
    const keys = said("litwords", all, { none: true, size: WIDE, picked: { keys: ["switch.gate", "switch.lamp"] } });
    expect(keys).toContain("Front Gate");
    expect(said("litwords", all, { none: true, size: WIDE })).not.toContain("Gate");
  });
});

describe("a number", () => {
  it("goes without its decimals, then in thousands, before a tube is missing", () => {
    expect([tubesFor(21.5, 1, 5), tubesFor(12345.6, 1, 5), tubesFor(1234567.8, 1, 5), tubesFor(-13.2, 1, 5)]).toEqual([
      { text: "21.5", scale: "" }, { text: "12346", scale: "" }, { text: "1234.6", scale: "thousand" }, { text: "-13.2", scale: "" },
    ]);
  });

  it("lights one dot for a little and never all for less than all", () => {
    expect([0, 0.001, 0.63, 0.999, 1, 2].map(dotsOf)).toEqual([0, 1, 63, 99, 100, 100]);
  });

  it("is level only where what is good is known", () => {
    const of = (state: string, options = {}, unit = "kW") => said("spiritlevel", [one("sensor.a", state, { friendly_name: "Use", unit_of_measurement: unit })], { size: [6, 6, 178, 188], options });
    expect(of("3")).toContain("|Say what is good|");
    expect(of("3", { low: 2, high: 4 })).toContain("|Just right|");
    expect(of("5", { low: 2, high: 4 })).toContain("|Too high|");
    expect(of("1", { low: 2, high: 4 })).toContain("|Too low|");
  });

  it("fills the jar to its goal, and is never over it", () => {
    const jar = (state: string, options = {}) => said("marblejar", [one("counter.a", state, { friendly_name: "Chores", maximum: 20 })], { options });
    expect(jar("14")).toContain("|6 to go|");
    expect(jar("20")).toContain("|Full, well done|");
    expect(jar("45")).toContain("|Full, well done|");
    expect(jar("3", { of: 5 })).toContain("|2 to go|");
    // The tile's own count is not known here: the goal, and no number.
    expect(said("marblejar", [], { none: true, options: { name: "Mia" } })).toContain("|Goal 20|");
  });

  it("has numbers on the ruler that do not touch", () => {
    for (const span of [1, 22, 100, 11000]) {
      const px = 305 / span;
      const steps = rulerSteps(px, 30);
      expect(steps.number * px).toBeGreaterThanOrEqual(29.99);
      expect(steps.number / steps.line).toBeCloseTo(Math.round(steps.number / steps.line), 6);
    }
  });
});

describe("words to choose from", () => {
  it("keeps the one in use among six places", () => {
    expect(sixPlaces(4, 2)).toEqual([0, 1, 2, 3]);
    expect(sixPlaces(9, 2)).toEqual([0, 1, 2, 3, 4, -1]);
    expect(sixPlaces(9, 7)).toEqual([0, 1, 2, 3, 7, -1]);
  });

  it("reads lists, fans and thermostats", () => {
    expect(choicesOf(one("climate.a", "heat_cool", { hvac_modes: ["off", "heat_cool", "auto"] })).words).toEqual(["Off", "Range", "Auto"]);
    expect(choicesOf(one("climate.a", "heat_cool", { hvac_modes: ["off", "heat_cool"] })).words).toEqual(["Off", "Auto"]);
    expect(choicesOf(one("select.a", "b", { options: ["a", "b"] })).at).toBe(1);
    expect(choicesOf(one("select.a", "unavailable", { options: ["a", "b"] }))).toMatchObject({ at: -1, gone: true });
  });

  it("does not say Mode for Mode 7", () => {
    const list = one("select.a", "mode_7", { friendly_name: "Washer", options: ["mode_1", "mode_2", "mode_3", "mode_4", "mode_5", "mode_6", "mode_7"] });
    const all = said("telegraph", [list], { size: WIDE });
    expect(all).toContain("|Mode 7|");
    expect(all).not.toContain("|Mode|");
    expect(said("telegraph", [one("select.a", "x", { options: ["x"] })], { size: WIDE })).toContain("|No choices|");
  });

  it("turns the picked rings of a script in their order, at their defaults", () => {
    const list = (key: string, names: string[], more = {}) => ({ key, choices: names.map((name) => ({ value: name, name })), ...more });
    const fields = [list("scene", ["Movie", "Dinner", "Music"], { default: "Dinner" }), { key: "text" }, list("room", ["Kitchen", "Hall"])];
    expect(ringsOf(fields, [], 4).map((ring) => ring.words)).toEqual([["Movie", "Dinner", "Music"], ["Hall", "Kitchen", "Hall"]]);
    expect(ringsOf(fields, ["room", "scene", "text"], 4).map((ring) => ring.words[1])).toEqual(["Kitchen", "Dinner"]);
    expect(ringsOf(fields, [], 1)).toHaveLength(1);
  });

  it("is a plain button for a script that asks nothing, and quiet labels until that is known", () => {
    const given = input("wordrings", [one("script.a", "off", { friendly_name: "Evening" })], { size: WIDE, options: { rings: ["scene"] } });
    expect(words(text(anyLooks.stills.wordrings!(liveDraw(given)).body))).toContain("|Scene|");
    const push = anyLooks.stills.wordrings!({ ...liveDraw(given), answers: { ...NO_ANSWERS, fields: () => [] } } as ReturnType<typeof liveDraw>);
    expect(push.cls).toContain("k-push");
  });
});

describe("what was done", () => {
  const now = new Date(2026, 11, 25, 13, 0);
  it("has the last stamp of a script or a button, and none that never ran", () => {
    expect(said("datestamp", [one("script.a", "off", { friendly_name: "Cat Fed", last_triggered: null })], { size: WIDE })).toContain("|Not stamped yet|");
    const card = said("datestamp", [one("input_button.a", now.toISOString(), { friendly_name: "Cat Fed" })], { size: WIDE });
    expect(card).toMatch(/\|DEC 25\s+1:00 PM\|/);
    expect(card).not.toContain("today");
  });

  it("knows the scene that ran last", () => {
    const at = (hour: number) => new Date(2026, 11, 25, hour).toISOString();
    expect(lastOf([one("scene.a", at(8)), one("scene.b", at(12)), one("scene.c", "unknown")])).toBe(1);
    expect(lastOf([one("scene.a", "unknown")])).toBe(-1);
  });

  it("says when in few words", () => {
    expect([moment(new Date(2026, 11, 24, 23, 59), now), moment(new Date(2026, 11, 22), now), moment(new Date(2026, 11, 3), now)]).toEqual(["yesterday", "Tuesday", "Dec 3"]);
  });
});

it("gives up the word for the kind of thing before the name", () => {
  expect([shortName("Coffee Maker", 60, 14.5), shortName("Coffee Maker", 200, 14.5), shortName("Lights", 10, 14.5)]).toEqual(["Coffee", "Coffee Maker", "Lights"]);
});
