// The stills of the looks of health (board 55): each is drawn at every size, with
// a home and with none, and its strict rules hold: an old reading says so, no
// number stands where there is none, and nothing is advice.

import { beforeAll, describe, expect, it } from "vitest";
import { HEALTH_ENTITIES, healthBook } from "../dev/live-home-health.js";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { NO_ANSWERS, askLiveAnswers } from "../src/watch-pages/live-answers.js";
import { type LiveEntity, LIVE_FACES, liveFace, liveFacesFor, liveFirstFace } from "../src/watch-pages/live-tiles.js";
import { agoOf, bandOf, sugarOf, sugarPlain, trendOf } from "../src/watch-pages/live/looks/health-sugar.js";
import { deskOf, deskWords } from "../src/watch-pages/live/looks/health-desk.js";
import { drawnPills, pillsOf, soon, wordParts } from "../src/watch-pages/live/looks/health-pills.js";
import { healthLooks } from "../src/watch-pages/live/looks/health.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { type LiveStillInput, liveDraw, livePicture, liveStillDrawn } from "../src/watch-pages/live/still.js";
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
const NOW = Date.now();
const ago = (minutes: number): string => new Date(NOW - minutes * 60_000).toISOString();
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, minutes = 5): LiveEntity => ({ entity_id, state, attributes, last_changed: ago(minutes), last_updated: ago(minutes) }) as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
type Size = readonly [number, number, number, number];
const WIDE: Size = [12, 5, 361, 153];

interface Setup { with?: Record<string, readonly LiveEntity[]>; set?: Record<string, unknown>; size?: Size; device?: "iphone" | "watch"; label?: string }
/** What a face draws of its own entity and those of its roles. */
function input(face: string, own: LiveEntity | undefined, { with: roles = {}, set, size = WIDE, device = "iphone", label }: Setup = {}): LiveStillInput {
  const all = [...(own === undefined ? [] : [own]), ...Object.values(roles).flat()];
  const picked = Object.fromEntries(Object.entries(roles).map(([role, list]) => [role, list.map((e) => e.entity_id)]));
  const live = { face, with: picked, ...(set === undefined ? {} : { set }) };
  const tile = { id: "T", entityId: own?.entity_id ?? "live.X", gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live, ...(label === undefined ? {} : { customLabel: label }) } as unknown as WatchPageTile;
  const home = { areas: {}, devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: null, device_id: e.entity_id }])) };
  return { tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);
const said = (...args: Parameters<typeof input>): string => words(drawn(...args));
const draw = (...args: Parameters<typeof input>) => liveDraw(input(...args));

/** A home where a sensor that is `since` minutes the same said so again `at`
 * minutes ago. */
async function heard(one: LiveStillInput, at: number, since: number): Promise<LiveStillInput> {
  const connection = { sendMessagePromise: (message: { entity_ids: string[] }) => Promise.resolve({ reported: Object.fromEntries(message.entity_ids.map((id) => [id, { at: (NOW - at * 60_000) / 1000, changed: (NOW - since * 60_000) / 1000 }])) }) };
  const input = { ...one, home: { ...one.home, connection } } as unknown as LiveStillInput;
  const { wants } = liveStillDrawn(input, 1);
  expect(wants.ages).toBe(true);
  askLiveAnswers(connection as never, [...wants.asks.values()]);
  await new Promise((done) => setTimeout(done, 5));
  return input;
}

const FACES = LIVE_FACES.filter((face) => face.board === 55);
beforeAll(() => loadLooks(55));

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(Object.keys(healthLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of [...face.size[device].drawn, ...face.size[device].least]) for (const states of [LIVE_STATES, {}, undefined]) for (const entityId of [undefined, ...(HEALTH_ENTITIES[face.id] ?? [])]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows, ...(entityId === undefined ? {} : { entityId }) } as unknown as WatchPageTile;
      const [w, h] = device === "watch" ? [cols * 16.833 - 4, rows * 16.3 - 4] : [cols * 30.917 - 10, rows * 32.6 - 10];
      const picture = livePicture({ tile, face, device, width: w, height: h, states: states as LiveStillInput["states"], home: LIVE_HOME, icons });
      const markup = text(picture.body), where = `${face.id} ${entityId ?? ""} ${device} ${cols} x ${rows}`;
      expect(markup.length, where).toBeGreaterThan(60);
      expect(/.{0,40}(undefined|NaN|Infinity|\[object|[\u2013\u2014]|data-hit|<animate|\d\.\d{4}).{0,40}/.exec(markup)?.[0], where).toBeUndefined();
      expect(`${picture.cls ?? ""} ${picture.vars ?? ""}`, where).not.toMatch(/undefined|NaN/);
      expect(words(markup), where).not.toMatch(/advice|should|call |eat |take insulin/i);
    }
  });
});

/** Every size a face can have, on both devices. */
function everySize(id: string): (Setup & { where: string })[] {
  const face = liveFace(id)!;
  return (["iphone", "watch"] as const).flatMap((device) => [...face.size[device].drawn, ...face.size[device].least].map(([cols, rows]) => ({
    device, where: `${id} ${device} ${cols} x ${rows}`,
    size: (device === "watch" ? [cols, rows, cols * 16.833 - 4, rows * 16.3 - 4] : [cols, rows, cols * 30.917 - 10, rows * 32.6 - 10]) as Size,
  })));
}

describe("what must always be said", () => {
  it("is on a tile of every size: Low and High, no reading, and no answer", () => {
    const mg = { unit_of_measurement: "mg/dL", friendly_name: "Konstantin-Maximilian" };
    for (const face of ["glucose", "steadyriver"]) for (const { where, ...how } of everySize(face)) {
      expect(said(face, one("sensor.s", "52", mg), how), where).toContain("Low");
      expect(said(face, one("sensor.s", "251", mg), how), where).toContain("High");
      expect(said(face, one("sensor.s", "unavailable", mg), how), where).toContain("No reading");
    }
    for (const face of ["standdesk", "deskside"]) for (const { where, ...how } of everySize(face)) expect(said(face, one("number.d", "unavailable", { unit_of_measurement: "in", min: 25, max: 51, friendly_name: "Desk" }), how), where).toMatch(/Not answering|No answer/);
  });
});

// ── blood sugar ──────────────────────────────────────────────────────────

const sugar = (state: string, attributes: Record<string, unknown> = {}, minutes = 2) => one("sensor.sugar", state, { unit_of_measurement: "mg/dL", friendly_name: "Mia", ...attributes }, minutes);
const LOOKS = ["glucose", "steadyriver"] as const;

describe("blood sugar", () => {
  it("is for a sensor of blood sugar and for no other", () => {
    const faces = (entity: LiveEntity) => liveFacesFor(entity).map((face) => face.id).filter((id) => (LOOKS as readonly string[]).includes(id));
    expect(faces(sugar("112", { device_class: "blood_glucose_concentration" }))).toEqual([...LOOKS]);
    expect(liveFirstFace(sugar("112", { device_class: "blood_glucose_concentration" }))?.id).toBe("glucose");
    expect(faces(one("sensor.dexcom_mia", "112", { unit_of_measurement: "mg/dL" }))).toEqual([...LOOKS]);
    expect(faces(one("sensor.cholesterol", "112", { unit_of_measurement: "mg/dL" }))).toEqual([]);
    expect(faces(one("sensor.glucose_battery", "80", { unit_of_measurement: "%" }))).toEqual([]);
  });

  it("says Low and High in words, at the limits and past them", () => {
    for (const face of LOOKS) {
      expect(said(face, sugar("69"))).toContain("Low");
      expect(said(face, sugar("70"))).toContain("In range");
      expect(said(face, sugar("180"))).toContain("In range");
      expect(said(face, sugar("181"))).toMatch(/High(?! 180)/);
    }
  });

  it("shows an old one gray, with its age and with no arrow", () => {
    for (const face of LOOKS) {
      const now = sugar("131", { trend_description: "falling" }, 14), old = sugar("131", { trend_description: "falling" }, 16);
      expect(drawn(face, now)).toContain("rotate(90)");
      expect(drawn(face, old)).not.toContain("rotate(90)");
      expect(said(face, old)).toMatch(/16 min old/);
      expect(said(face, old)).not.toMatch(/In range|ago/);
    }
  });

  it("has no number where there is no reading", () => {
    for (const face of LOOKS) for (const state of ["unknown", "unavailable", "0", "-3", "none", "error"]) {
      expect(said(face, sugar(state)), state).toContain("No reading");
      expect(said(face, sugar(state)), state).not.toMatch(new RegExp(`\\|${state}\\|`));
    }
  });

  it("goes by the maker's own time before Home Assistant's", () => {
    expect(agoOf(sugar("112", { timestamp: ago(31) }, 1), NOW)).toBeCloseTo(31, 3);
    expect(agoOf(sugar("112", { date: NOW - 7 * 60_000 }, 1), NOW)).toBeCloseTo(7, 3);
    // A day alone and a time still to come are none.
    expect(agoOf(sugar("112", { date: "2026-12-16" }, 3), NOW)).toBeCloseTo(3, 3);
    expect(agoOf(sugar("112", { timestamp: new Date(NOW + 3_600_000).toISOString() }, 3), NOW)).toBeCloseTo(3, 3);
  });

  it("goes by the time sensor beside the reading before what Home Assistant heard", () => {
    const time = (state: string) => ({ taken: [one("sensor.time", state, { device_class: "timestamp" })] });
    for (const face of LOOKS) {
      expect(said(face, sugar("112", {}, 1), { with: time(ago(31)) })).toContain("31 min old");
      expect(said(face, sugar("112", {}, 28), { with: time(ago(4)) })).toMatch(/4 min/);
      expect(said(face, sugar("112", {}, 28), { with: time("unavailable") })).toContain("28 min old");
    }
  });

  it("is new when the same number came again, and old once nothing comes", async () => {
    for (const face of LOOKS) {
      const same = input(face, sugar("112", { trend_description: "steady" }, 28));
      expect(words(text(livePicture(same).body))).toContain("28 min old");
      const fresh = words(text(livePicture(await heard(same, 3, 28)).body));
      expect(fresh).toMatch(/In range|3 min ago/);
      expect(fresh).not.toContain("old");
      expect(words(text(livePicture(await heard(same, 16, 28)).body))).toContain("16 min old");
      // What was heard of another number says nothing of this one.
      expect(words(text(livePicture(await heard(same, 1, 4)).body))).toContain("28 min old");
    }
  });

  it("reads an arrow from words alone", () => {
    expect(trendOf("rising slightly")).toEqual([-45]);
    expect(trendOf("DoubleDown")).toEqual([90, true]);
    expect(trendOf("FortyFiveUp")).toEqual([-45]);
    expect(trendOf("SingleUp")).toEqual([-90]);
    expect(trendOf("Flat")).toEqual([0]);
    for (const none of [1, "1", "4", "NOT COMPUTABLE", "None", "unknown", "", undefined]) expect(trendOf(none), String(none)).toBeUndefined();
  });

  it("keeps the person's limits in either unit, and the usual ones for nonsense", () => {
    expect(bandOf(undefined, undefined, "mg/dL")).toEqual([70, 180]);
    expect(bandOf(undefined, null, "mmol/L")).toEqual([3.9, 10]);
    const [low, high] = bandOf(80, 160, "mmol/L");
    expect(low).toBeCloseTo(4.44, 2);
    expect(high).toBeCloseTo(8.88, 2);
    expect(bandOf(180, 70, "mg/dL")).toEqual([70, 180]);
  });

  it("shows the unit a person picked, mmol/L with one place", () => {
    expect(sugarOf(draw("glucose", sugar("108"), { set: { unit: "mmol" } }))).toMatchObject({ figure: "6.0", unit: "mmol/L", zone: "in" });
    expect(sugarOf(draw("glucose", sugar("13.0", { unit_of_measurement: "mmol/L" })))).toMatchObject({ figure: "13.0", zone: "high" });
    expect(sugarOf(draw("glucose", sugar("10", { unit_of_measurement: "mmol/L" }), { set: { unit: "mgdl" } }))).toMatchObject({ figure: "180", zone: "in" });
  });

  it("draws no past it did not read", () => {
    expect(sugarOf(draw("glucose", sugar("112"))).past).toEqual([]);
    expect(sugarPlain(draw("glucose", sugar("unavailable")))).toMatchObject({ value: "?", line: "No reading", isGone: true });
    expect(sugarPlain(draw("glucose", sugar("131", {}, 40)))).toMatchObject({ value: "131", line: "40 min old", tone: "rest" });
  });

  it("says the sensor's own Low and High as words", () => {
    expect(sugarOf(draw("glucose", sugar("LOW")))).toMatchObject({ figure: "Low", zone: "low" });
    expect(sugarOf(draw("glucose", sugar("High")))).toMatchObject({ figure: "High", zone: "high" });
  });
});

describe("the desk", () => {
  const inch = { min: 26, max: 50, step: 0.1, unit_of_measurement: "in" }, up = one("number.desk", "42.5", inch), low = one("number.desk", "29", inch);
  const cover = (state: string, supported_features = 15) => one("cover.desk", state, { current_position: 50, supported_features });
  const height = one("sensor.desk_height", "36", { unit_of_measurement: "in" });

  it("says its height with one decimal and its own unit", () => {
    for (const face of ["standdesk", "deskside"]) {
      expect(said(face, up)).toContain("42.5|in");
      expect(said(face, one("number.desk", "108", { min: 66, max: 127, unit_of_measurement: "cm" }))).toContain("108.0|cm");
      expect(said(face, one("number.desk", "740", { min: 660, max: 1270, unit_of_measurement: "mm" }))).toContain("74.0|cm");
      expect(said(face, one("number.desk", "0.74", { min: 0.66, max: 1.27, unit_of_measurement: "m" }))).toContain("74.0|cm");
    }
  });

  it("is up from half way between Sit and Stand, which a person can write in either unit", () => {
    expect(deskWords(deskOf(draw("standdesk", up)), "word")).toBe("Standing");
    expect(deskWords(deskOf(draw("standdesk", low)), "word")).toBe("Sitting");
    const asked = deskOf(draw("standdesk", low, { set: { sit: 76.2, stand: 100 } }));
    expect(asked.sit).toBeCloseTo(30);
    expect(asked.stand).toBeCloseTo(39.37, 1);
    // The other way round is no reason to stand when it is down.
    expect(deskOf(draw("standdesk", low, { set: { sit: 44, stand: 28 } }))).toMatchObject({ sit: 28, stand: 44 });
  });

  it("shows no stop where it cannot stop", () => {
    for (const face of ["standdesk", "deskside"]) {
      const can = said(face, cover("opening"), { with: { height: [height] } }), not = said(face, cover("opening", 7), { with: { height: [height] } });
      expect(can).toContain("Stop");
      if (face === "standdesk") expect(can).toContain("Going up");
      expect(not).toContain("Moving");
      expect(not).not.toContain("Stop");
      expect(drawn(face, cover("opening", 7), { with: { height: [height] } })).not.toContain("[stop.fill]");
    }
    expect(deskOf(draw("standdesk", up)).canStop).toBe(false);
    expect(deskOf(draw("standdesk", up, { set: { holds: true } })).canStop).toBe(true);
    expect(deskOf(draw("standdesk", up, { with: { stopkey: [one("button.stop", "unknown")] } })).canStop).toBe(true);
  });

  it("has no number and nobody at it when it does not answer", () => {
    for (const face of ["standdesk", "deskside"]) for (const gone of [one("number.desk", "unavailable", inch), one("number.desk", "unknown", inch), one("number.desk", "400", inch)]) {
      expect(said(face, gone), face).toMatch(/Not answering|No answer/);
      expect(said(face, gone), face).not.toMatch(/\d\|in/);
    }
    expect(drawn("deskside", one("number.desk", "unavailable", inch))).not.toContain("#3b2419");
    expect(drawn("deskside", up)).toContain("#3b2419");
  });

  it("knows a height in percent only between two heights a person wrote", () => {
    expect(deskOf(draw("standdesk", cover("open"))).height).toBeUndefined();
    expect(deskOf(draw("standdesk", cover("open"), { set: { low: 26, high: 50 } })).height).toBeCloseTo(38);
    expect(deskOf(draw("standdesk", cover("open"), { with: { height: [height] } })).height).toBe(36);
  });

  it("invents no past: no bar and no time on a real desk", () => {
    expect(said("standdesk", up, { size: [12, 7, 361, 218] })).not.toMatch(/Stood|Aim|for \d/);
    expect(said("standdesk", undefined, { size: [12, 7, 361, 218] })).toContain("Stood 2 h 10 min");
  });

  it("lights the lamp only when its own light is on", () => {
    const light = (state: string) => drawn("deskside", up, { with: { lamp: [one("light.lamp", state)] } });
    expect(light("on")).toContain("#fffbe6");
    expect(light("off")).not.toContain("#fffbe6");
    expect(drawn("deskside", up)).toContain("#fffbe6");
  });

  it("is offered for a desk and not for its lamp", () => {
    const ids = (e: LiveEntity) => liveFacesFor(e).map((face) => face.id);
    expect(ids(one("number.desk", "42", { ...inch, friendly_name: "Desk" }))).toEqual(expect.arrayContaining(["standdesk", "deskside"]));
    expect(ids(one("number.desk_lamp", "42", { min: 0, max: 100, unit_of_measurement: "%", friendly_name: "Desk lamp brightness" }))).not.toContain("standdesk");
    expect(liveFirstFace(one("number.desk", "42", { ...inch, friendly_name: "Desk" }))?.id).not.toBe("standdesk");
  });
});

describe("medicines", () => {
  const at = new Date(2026, 11, 16, 21, 41), zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const pills = (who = "", now = at, more: Record<string, unknown> = {}) => pillsOf({ ...healthBook(now), ...more }, who, now);
  const withBook = (face: string, book: unknown, set?: Record<string, unknown>, size: Size = [12, 7, 361, 218]): string => {
    const told = { ...draw(face, undefined, { set, size }), sample: false, answers: { ...NO_ANSWERS, book: () => book } } as unknown as Parameters<(typeof healthLooks.stills)[string]>[0];
    return words(text(healthLooks.stills[face]!(told).body));
  };

  it("are next by their time, and what is taken only when needed is never next", () => {
    const all = pills();
    expect(all.doses.map((d) => d.medicine.id)).toEqual(["d", "heart", "iron", "evening", "heart", "magnesium", "blood"]);
    expect(all.doses.find((d) => d.taken === undefined)?.medicine.id).toBe("evening");
    expect(all.doses.some((d) => d.medicine.id === "pain")).toBe(false);
  });

  it("are not taken yet once their time is past, with no advice", () => {
    const late = pills("", new Date(2026, 11, 16, 23, 10)), dose = late.doses.find((d) => d.taken === undefined)!;
    expect(soon(late, dose)).toBe("not taken yet");
    for (const face of ["medicines", "pillbottles"]) expect(withBook(face, healthBook(at))).not.toMatch(/missed|overdue|late\b|skip|should|refill/i);
  });

  it("are of one person where one is picked, and of nobody once they left the book", () => {
    expect(pills("rose").medicines.map((one) => one.id)).toEqual(["heart"]);
    expect(pills("kim").medicines).toEqual([]);
    expect(withBook("medicines", healthBook(at), { who: "kim" })).toContain("No medicines yet");
    expect(withBook("pillbottles", { ...healthBook(at), people: [], medicines: [] })).toContain("No medicines yet");
  });

  it("show what else one person takes today under what is next, with its time", () => {
    const sam = withBook("medicines", healthBook(), { who: "sam" });
    expect(sam).toContain("Magnesium");
    expect(sam).toMatch(/Iron.*Taken/);
    expect(withBook("medicines", healthBook())).not.toContain("Taken ");
  });

  it("have the day of the home, not of the browser", () => {
    const book = { ...healthBook(at), time_zone: "Pacific/Kiritimati" };
    expect(pillsOf(book, "", new Date(Date.UTC(2026, 11, 16, 12, 0))).minute).toBe(120);
    expect(pillsOf(book, "", new Date(Date.UTC(2026, 11, 16, 12, 0))).weekday).toBe(3);
    expect(zone).not.toBe("");
  });

  it("say when the integration has no book, and show nobody's until it came", () => {
    for (const face of ["medicines", "pillbottles"]) {
      expect(withBook(face, null)).toContain("Needs a newer integration");
      expect(withBook(face, undefined)).toContain("Loading");
    }
  });

  it("have their whole name on a label, in two where one line is too short", () => {
    const upTo = (most: number) => (part: string) => part.length <= most;
    expect(wordParts("Iron", upTo(3))).toEqual(["Iron"]);
    expect(wordParts("Magnesium", upTo(9))).toEqual(["Magnesium"]);
    expect(wordParts("Magnesium", upTo(7))).toEqual(["Magne-", "sium"]);
    expect(wordParts("Kopfschmerztablette", upTo(12))).toEqual(["Kopfschmerz-", "tablette"]);
    expect(wordParts("Augentropfen", upTo(10))).toEqual(["Augentrop-", "fen"]);
  });

  it("are as many in a bottle as are left, and one that is left is always seen", () => {
    expect(drawnPills(0, 30, false)[0]).toBe(0);
    expect(drawnPills(1, 90, false)[0]).toBe(1);
    expect(drawnPills(30, 30, false)).toEqual([30, 30]);
    expect(drawnPills(112, 120, true)[0]).toBeLessThanOrEqual(26);
    expect(withBook("pillbottles", healthBook(at))).toContain("38 left");
  });
});
