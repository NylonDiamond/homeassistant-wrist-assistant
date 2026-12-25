// The stills of the looks of safety (board 15 of the mocks): each is drawn at
// every size, with a home, with an empty one and with none, and none says that
// all is well when it does not know.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { ppmOf } from "../src/watch-pages/live/looks/safety-air.js";
import { beamsOf } from "../src/watch-pages/live/looks/safety-beams.js";
import { printsOf } from "../src/watch-pages/live/looks/safety-cameras.js";
import { bellsOf, calmOf, lampsOf } from "../src/watch-pages/live/looks/safety-house.js";
import { safetyLooks } from "../src/watch-pages/live/looks/safety.js";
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
const ago = (seconds: number): string => new Date(Date.now() - seconds * 1000).toISOString();
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, seconds = 600): LiveEntity => ({ entity_id, state, attributes, last_changed: ago(seconds) }) as LiveEntity;
const sensor = (id: string, state: string, device_class = "door", seconds = 600): LiveEntity =>
  one(`binary_sensor.${id}`, state, { device_class, friendly_name: id.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) }, seconds);
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;

type Roles = Record<string, readonly LiveEntity[]>;
interface More { set?: Record<string, unknown>; cells?: readonly [number, number]; watch?: boolean; areas?: Record<string, string> }
/** A tile of a face for one entity, or for none, and what its roles are given.
 * The home has at least the sun: with nothing at all the picture is the sample. */
function input(face: string, own: LiveEntity | undefined, roles: Roles = {}, more: More = {}): LiveStillInput {
  const all = [...(own === undefined ? [] : [own]), ...Object.values(roles).flat()];
  const [cols, rows] = more.cells ?? liveFace(face)!.size[more.watch ? "watch" : "iphone"].drawn[0]!;
  const live = { face, with: Object.fromEntries(Object.entries(roles).map(([role, list]) => [role, list.map((e) => e.entity_id)])), set: more.set ?? {} };
  const tile = { id: "T", entityId: own?.entity_id ?? "live.X", gridCol: 0, gridRow: 0, colSpan: cols, rowSpan: rows, tileControl: "live", live } as unknown as WatchPageTile;
  const areas = more.areas ?? {};
  const home = { areas: Object.fromEntries(Object.values(areas).map((name) => [name, { name }])), devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: areas[e.entity_id] ?? null }])) };
  const [cw, ch] = more.watch ? [16.8, 16.3] : [30.9, 32.6];
  return { tile, face: liveFace(face)!, device: more.watch ? "watch" : "iphone", width: cols * cw!, height: rows * ch!, states: Object.fromEntries([one("sun.sun", "up"), ...all].map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);
const said = (...args: Parameters<typeof input>): string => words(drawn(...args));
const look = (...args: Parameters<typeof input>): string[] => (livePicture(input(...args)).cls ?? "").split(" ");
const draw = (...args: Parameters<typeof input>) => liveDraw(input(...args));

const FACES = LIVE_FACES.filter((face) => face.board === 47);
beforeAll(() => loadLooks(47));

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(FACES).toHaveLength(16);
    expect(Object.keys(safetyLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [LIVE_STATES, {}, undefined]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
      const unit = device === "watch" ? [16.8, 16.3] : [30.9, 32.6];
      const picture = livePicture({ tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states, home: LIVE_HOME, icons });
      const markup = text(picture.body);
      expect(markup.length, face.id).toBeGreaterThan(60);
      // A picture from a camera is a long word of its own.
      expect(markup.replace(/data:image[^"')]*/g, ""), `${face.id} ${device} ${cols} x ${rows}`).not.toMatch(/undefined|NaN|Infinity|\[object|[\u2013\u2014]|data-hit|animation|\d\.\d{4}/);
      expect(picture.cls ?? "", face.id).not.toMatch(/undefined/);
    }
  });

  it("gives a style that draws them itself plain facts", () => {
    expect(Object.keys(safetyLooks.plain ?? {}).sort()).toEqual(["allquiet", "cockpit"]);
    for (const [id, plain] of Object.entries(safetyLooks.plain ?? {})) for (const states of [LIVE_STATES, {}, undefined]) {
      const face = liveFace(id)!;
      const facts = plain(liveDraw({ tile: { ...face.example, id: "T" } as unknown as WatchPageTile, face, device: "iphone", width: 361, height: 218, states, home: LIVE_HOME }))!;
      expect(facts.name, id).not.toBe("");
      expect(facts.value, id).not.toBe("");
      expect(JSON.stringify(facts)).not.toMatch(/undefined|NaN/);
    }
  });

  it("is gray and says so when its thing does not answer", () => {
    for (const [face, id] of [["steelsafe", "alarm_control_panel.a"], ["keyswitch", "alarm_control_panel.a"], ["guarddog", "alarm_control_panel.a"], ["laserbeams", "alarm_control_panel.a"], ["underglass", "siren.a"], ["beacon", "siren.a"], ["canary", "binary_sensor.a"], ["smokelamp", "binary_sensor.a"], ["puddle", "binary_sensor.a"], ["snapprints", "camera.a"]] as const) for (const watch of [false, true]) {
      const args = [face, one(id, "unavailable", { friendly_name: "Hall" }), {}, { watch }] as const;
      expect(look(...args), face).toContain("na");
      expect(said(...args), face).toMatch(/\|(No answer|Offline)\|/);
      expect(said(...args), `${face} is never cut`).not.toContain("No\u2026");
    }
    expect(said("peephole", one("camera.a", "unavailable"))).toContain("|No picture|");
  });
});

describe("the alarm", () => {
  const alarm = (state: string, more: Record<string, unknown> = {}, seconds = 10) => one("alarm_control_panel.a", state, { friendly_name: "House Alarm", supported_features: 7, ...more }, seconds);
  it("says how it is on, and slides only when there is something to turn off", () => {
    expect(said("steelsafe", alarm("disarmed"))).toContain("|Off, tap to turn on|");
    expect(said("keyswitch", alarm("armed_vacation"))).toContain("|Vacation|");
    expect(said("guarddog", alarm("disarmed"))).toContain("the dog sleeps");
    for (const face of ["steelsafe", "keyswitch", "guarddog", "laserbeams"]) {
      expect(drawn(face, alarm("disarmed")), face).not.toContain("chevron.compact.right");
      expect(drawn(face, alarm("armed_away")), face).toContain("chevron.compact.right");
    }
  });

  it("counts the seconds only where the alarm tells them", () => {
    expect(said("steelsafe", alarm("arming", { delay: 30 }))).toContain("|20 s to leave|");
    expect(said("steelsafe", alarm("arming"))).toContain("|Leaving|");
    expect(said("steelsafe", alarm("pending", { delay: 30 }))).toContain("|Turn it off, 20 s|");
    expect(said("steelsafe", alarm("pending"))).toContain("|Turn it off|");
  });

  it("names what set it off, and only says Alarm where it does not know or has no room", () => {
    const door = sensor("side_door", "on", "door", 40);
    expect(said("steelsafe", alarm("triggered", {}, 30), { sensors: [door] })).toContain("|Side door opened|");
    expect(said("steelsafe", alarm("triggered", {}, 30))).toContain("|Alarm!|");
    expect(said("steelsafe", alarm("triggered", {}, 30), { sensors: [door] }, { watch: true })).not.toContain("\u2026");
    expect(look("steelsafe", alarm("triggered"))).toContain("ring");
  });

  it("has only the ways the alarm has", () => {
    expect(said("keyswitch", alarm("disarmed"))).toContain("|Night|");
    expect(said("keyswitch", alarm("disarmed", { supported_features: 3 }))).not.toContain("|Night|");
  });

  it("has a beam for each door, and one for each room when there are many", () => {
    const list = [sensor("a", "on"), sensor("b", "off"), sensor("c", "unavailable")];
    expect(beamsOf(list, () => undefined)).toEqual([{ open: true, gone: false }, { open: false, gone: false }, { open: false, gone: true }]);
    const many = Array.from({ length: 12 }, (_, i) => sensor(`w${i}`, i === 5 ? "on" : "off"));
    const beams = beamsOf(many, (e) => `Room ${Number(e.entity_id.slice(15)) % 3}`);
    expect(beams).toHaveLength(3);
    expect(beams.filter((beam) => beam.open)).toHaveLength(1);
    expect(said("laserbeams", alarm("armed_away"), { sensors: list })).toContain("1 does not answer");
    expect(said("laserbeams", alarm("disarmed"))).toContain("|Add your doors and windows|");
  });
});

describe("sirens and the cord", () => {
  it("has Stop only for a siren that can be turned off", () => {
    expect(said("beacon", one("siren.a", "on", {}, 13), {}, { cells: [12, 2] })).toContain("|Stop|");
    expect(said("beacon", one("siren.a", "on", { supported_features: 1 }, 13), {}, { cells: [12, 2] })).not.toContain("|Stop|");
    expect(said("underglass", one("siren.a", "on", {}, 13))).toMatch(/\|On for 1\d s, tap to stop\|/);
  });

  it("never calls a siren it does not know of quiet", () => {
    for (const face of ["underglass", "beacon"]) expect(said(face, one("siren.a", "unknown"))).toContain("|Not known|");
  });

  it("says who it calls, and never that somebody heard it", () => {
    const run = one("script.help", "on", {}, 5);
    expect(said("helpcord", undefined)).toMatch(/\|(Not set up|Choose what it starts)\|/);
    expect(said("helpcord", undefined, { run: [one("script.help", "off")] })).toContain("|Pull down|");
    expect(said("helpcord", undefined, { run: [run] }, { set: { who: "Kim and Sam" } })).toMatch(/\|Calling\|Kim and Sam\|/);
    expect(said("helpcord", undefined, { run: [run] }, { set: { who: "Kim and Sam" }, watch: true, cells: [4, 8] })).not.toContain("\u2026");
    expect(said("helpcord", undefined, { run: [one("script.help", "unavailable")] })).toContain("|No answer|");
  });
});

describe("the air and the water", () => {
  const co = (state: string, unit: string) => one("sensor.co", state, { device_class: "carbon_monoxide", unit_of_measurement: unit });
  it("reads carbon monoxide in any unit", () => {
    expect(ppmOf(co("40", "ppm"))).toBe(40);
    expect(ppmOf(co("40000", "ppb"))).toBe(40);
    expect(ppmOf(co("46", "mg/m³"))).toBeCloseTo(40);
    expect(ppmOf(co("unknown", "ppm"))).toBeUndefined();
  });

  it("sings only while the air is safe", () => {
    expect(drawn("canary", co("2", "ppm"))).toContain("[music.note]");
    expect(drawn("canary", co("14", "ppm"))).not.toContain("[music.note]");
    expect(said("canary", co("14", "ppm"))).toContain("|CO 14 ppm|");
    expect(said("canary", co("14", "ppm"), {}, { watch: true, cells: [4, 8] })).toContain("|14 ppm|");
    expect(said("canary", co("44", "ppm"))).toContain("|Go outside|");
    expect(said("canary", co("44", "ppm"), {}, { set: { high: 70 } })).not.toContain("|Go outside|");
    expect(look("canary", sensor("hall", "on", "gas"))).toContain("bad");
  });

  it("tells smoke, heat, a weak battery and no answer apart", () => {
    const own = (state: string, kind = "smoke") => sensor("kitchen_smoke_alarm", state, kind);
    expect(said("smokelamp", own("on"))).toMatch(/\|Smoke!\|Kitchen\|/);
    expect(said("smokelamp", own("on", "heat"))).toContain("|Too hot!|");
    expect(said("smokelamp", own("off"))).toMatch(/\|Kitchen\|No smoke\|/);
    expect(said("smokelamp", own("off"), { battery: [one("sensor.b", "9", { device_class: "battery" })] })).toContain("|Battery low|");
    expect(said("smokelamp", own("on"), { battery: [one("sensor.b", "9", { device_class: "battery" })] })).toContain("|Smoke!|");
  });

  it("has Shut off only with a valve that is open, and slides only when it is shut", () => {
    const leak = (state: string) => sensor("sink_leak", state, "moisture", 700);
    const valve = (state: string) => ({ water: [one("valve.main", state)] });
    expect(said("puddle", leak("on"))).not.toContain("Shut off");
    expect(said("puddle", leak("on"), valve("open"))).toContain("|Shut off|");
    expect(said("puddle", leak("off"), valve("open"))).toMatch(/\|Dry\|/);
    expect(said("puddle", leak("off"), valve("open"))).not.toContain("Shut off");
    expect(said("puddle", leak("on"), valve("closed"))).toContain("|The water is off|");
    expect(drawn("puddle", leak("on"), valve("closed"))).toContain("chevron.compact.right");
    expect(said("puddle", leak("unavailable"), valve("open"))).not.toMatch(/Dry|Wet|Shut off/);
  });
});

describe("the cameras", () => {
  const camera = (id: string, state = "idle", picture?: string) => one(`camera.${id}`, state, { friendly_name: id.replace(/_/g, " "), ...(picture === undefined ? {} : { entity_picture: picture }) });
  const noon = new Date(2026, 11, 25, 12, 0, 0);
  const at = (id: string, minutes: number, kind = "motion", state = "off"): LiveEntity => ({ entity_id: `binary_sensor.${id}`, state, attributes: { device_class: kind, friendly_name: id.replace(/_/g, " ") }, last_changed: new Date(noon.getTime() - minutes * 60_000).toISOString() }) as LiveEntity;
  const name = (e: LiveEntity) => String(e.attributes?.["friendly_name"]);

  it("piles what was seen today, the newest first, and one for one visit", () => {
    const cameras = [camera("porch"), camera("drive")];
    const prints = printsOf(cameras, [at("porch_motion", 30), at("porch_person", 30, "occupancy"), at("drive_vehicle", 10), at("drive_motion", 3000)], [], name, noon);
    expect(prints.map((one) => [one.words, one.camera])).toEqual([["Vehicle", "drive"], ["Person", "porch"]]);
    expect(prints.every((one) => one.picture === undefined)).toBe(true);
  });

  it("says that a camera tells nothing, which is not the same as nobody", () => {
    expect(said("snapprints", camera("porch"))).toMatch(/Tells (of no visitors|nothing)|tells nothing about visitors/);
    expect(said("snapprints", camera("porch"), { events: [sensor("porch_motion", "off", "motion", 200_000)] })).toContain("|Nothing today|");
  });

  it("tells who is at the door from sensors, and never from the picture", () => {
    expect(said("peephole", camera("porch", "idle", "/p.jpg"))).toContain("|Picture shown|");
    expect(said("peephole", camera("porch", "idle", "/p.jpg"), { motion: [sensor("porch_person", "on", "occupancy", 5)] })).toContain("|Someone is here now|");
  });

  it("has a screen for each camera, and marks one that is off", () => {
    expect((drawn("videowall", camera("porch")).match(/porch/g) ?? []).length).toBeGreaterThan(0);
    const wall = drawn("videowall", camera("porch"), { cameras: [camera("drive"), camera("yard", "unavailable")] });
    for (const id of ["porch", "drive", "yard"]) expect(wall).toContain(id);
    expect(wall).toMatch(/class=mo old/);
    expect(drawn("videowall", camera("porch"), { cameras: [camera("drive")] })).not.toMatch(/class=mo old/);
  });
});

describe("the whole house", () => {
  const lamps = (roles: Roles, set = {}) => Object.fromEntries(lampsOf(draw("cockpit", undefined, roles, { set })).map((lamp) => [lamp.role, lamp.lit ? "lit" : lamp.gone ? "gone" : "dark"]));
  it("lights a lamp for what is wrong, and has none for what the home lacks", () => {
    expect(lamps({ windows: [sensor("w", "off", "window")], leaks: [sensor("l", "on", "moisture")], online: [sensor("wan", "off", "connectivity")], power: [sensor("mains", "on", "power")] })).toEqual({ windows: "dark", leaks: "lit", online: "lit", power: "dark" });
    expect(lamps({ smoke: [sensor("s", "unavailable", "smoke")] })).toEqual({ smoke: "gone" });
    // Gas that is only a number of its meter tells no danger.
    expect(said("cockpit", undefined, { gas: [one("sensor.meter", "812", { device_class: "gas", unit_of_measurement: "m³" })] })).toMatch(/Choose/);
  });

  it("has its own limits for gas and frost", () => {
    const gas = { gas: [one("sensor.co", "44", { device_class: "carbon_monoxide", unit_of_measurement: "ppm" })] };
    expect([lamps(gas), lamps(gas, { high: 50 })]).toEqual([{ gas: "lit" }, { gas: "dark" }]);
    const cold = (state: string, unit: string) => ({ cold: [one("sensor.pipe", state, { device_class: "temperature", unit_of_measurement: unit })] });
    expect([lamps(cold("2", "°C")), lamps(cold("4", "°C")), lamps(cold("36", "°F")), lamps(cold("40", "°F"))].map((one) => one["cold"])).toEqual(["lit", "dark", "lit", "dark"]);
  });

  it("keeps the lit lamps when there are too many", () => {
    const all = { smoke: [sensor("a", "off", "smoke")], gas: [sensor("b", "off", "gas")], leaks: [sensor("c", "off", "moisture")], cold: [sensor("d", "off", "cold")], windows: [sensor("e", "off", "window")], power: [sensor("f", "on", "power")], online: [sensor("g", "on", "connectivity")], problems: [sensor("h", "on", "problem")] };
    expect(Object.keys(lamps(all))).toHaveLength(7);
    expect(lamps(all)["problems"]).toBe("lit");
  });

  it("has a bell for each room, with all the sensors of the room together", () => {
    const list = [sensor("hall_motion", "off", "motion", 900), sensor("hall_presence", "on", "occupancy", 60), sensor("attic_motion", "unavailable", "motion")];
    const bells = bellsOf(draw("bellboard", undefined, { motion: list }, { areas: { "binary_sensor.hall_motion": "Hall", "binary_sensor.hall_presence": "Hall", "binary_sensor.attic_motion": "Attic" } }));
    expect(bells.map((bell) => [bell.name, bell.now, bell.gone])).toEqual([["Hall", true, false], ["Attic", false, true]]);
  });

  it("never says All quiet under an alarm in a style of plain words, and puts what is wrong first", () => {
    const water = safetyLooks.plain!["allquiet"]!(draw("allquiet", undefined, { leaks: [sensor("sink", "on", "moisture")] }))!;
    expect([water.value, water.name]).toEqual(["Water in the sink", "House"]);
    const list = safetyLooks.plain!["cockpit"]!(draw("cockpit", undefined, { smoke: [sensor("s", "off", "smoke")], problems: [sensor("p", "on", "problem")] }))!;
    expect(JSON.stringify(list.kind)).toMatch(/Problem.*Smoke/);
  });

  it("is quiet only when somebody told it so", () => {
    const calm = (roles: Roles) => calmOf(draw("allquiet", undefined, roles));
    expect(calm({ doors: [sensor("d", "off")] }).title).toBe("All quiet");
    expect(calm({ doors: [sensor("d", "unavailable")] }).title).toBe("Not sure");
    expect(calm({ doors: [sensor("d", "off"), sensor("e", "unavailable")] })).toMatchObject({ title: "All quiet", lines: ["1 does not answer"] });
    expect(calm({ doors: [sensor("d", "off")], smoke: [sensor("kitchen_smoke", "unavailable", "smoke")] })).toMatchObject({ title: "Not sure", tone: "mute", lines: expect.arrayContaining(["The kitchen detector does not answer"]) });
    expect(calm({ motion: [sensor("m", "off", "motion")] }).lines).toEqual([]);
    expect(calm({ doors: [sensor("front_door", "on")] }).title).toBe("Front door is open");
    expect(calm({ doors: [sensor("d", "on")], smoke: [sensor("kitchen_smoke", "on", "smoke")] })).toMatchObject({ title: "Smoke in the kitchen", tone: "bad" });
  });
});
