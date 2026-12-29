// The stills of the looks of the house's gear (board 57 of the mocks): each is
// drawn at every size, with a home, with an empty one and with none, and says
// only what the home says.

import { beforeAll, describe, expect, it } from "vitest";
import { GEAR_ENTITIES, GEAR_ROWS } from "../dev/live-home-gear.js";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace, liveRoleFound } from "../src/watch-pages/live-tiles.js";
import { adsOf, adsPercent, adsPlain, mothsOf } from "../src/watch-pages/live/looks/gear-ads.js";
import { inkColor, inkPlain, printerHead, printerLine, printerOf } from "../src/watch-pages/live/looks/gear-ink.js";
import { litterOf, litterPlain, litterWords } from "../src/watch-pages/live/looks/gear-litter.js";
import { gearLooks } from "../src/watch-pages/live/looks/gear.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { type LiveStillInput, liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/\|[|\s]*/g, "|");
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes }) as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
type Size = readonly [number, number, number, number];
const WIDE: Size = [12, 5, 361, 153];
const LOW: Size = [12, 2, 361, 55];

interface Setup { with?: Record<string, readonly LiveEntity[]>; set?: Record<string, unknown>; size?: Size; device?: "iphone" | "watch"; label?: string }
/** What a face draws of its own entity and those of its roles. */
function input(face: string, own: LiveEntity, { with: roles = {}, set, size = WIDE, device = "iphone", label }: Setup = {}): LiveStillInput {
  const all = [own, ...Object.values(roles).flat()];
  const picked = Object.fromEntries(liveFace(face)!.with.map(({ role }) => [role, (roles[role] ?? []).map((e) => e.entity_id)]));
  const live = { face, with: picked, ...(set === undefined ? {} : { set }) };
  const tile = { id: "T", entityId: own.entity_id, gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live, ...(label === undefined ? {} : { customLabel: label }) } as unknown as WatchPageTile;
  const home = { areas: {}, devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: null, device_id: null }])) };
  return { tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);
const said = (...args: Parameters<typeof input>): string => words(drawn(...args));
const draw = (...args: Parameters<typeof input>) => liveDraw(input(...args));

const FACES = LIVE_FACES.filter((face) => face.board === 57);
beforeAll(() => loadLooks(57));

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    const ids = FACES.map((face) => face.id).sort();
    expect(ids).toHaveLength(6);
    expect(Object.keys(gearLooks.stills).sort()).toEqual(ids);
    // Each is a picture, or a fact a style can draw.
    expect([...gearLooks.pictures!, ...Object.keys(gearLooks.plain!)].sort()).toEqual(ids);
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [LIVE_STATES, {}, undefined]) for (const entityId of [undefined, ...GEAR_ENTITIES[face.id as keyof typeof GEAR_ENTITIES]]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows, ...(entityId === undefined ? {} : { entityId }) } as unknown as WatchPageTile;
      const [w, h] = device === "watch" ? [cols * 16.833 - 4, rows * 16.3 - 4] : [cols * 30.917 - 10, rows * 32.6 - 10];
      const picture = livePicture({ tile, face, device, width: w, height: h, states: states as LiveStillInput["states"], home: LIVE_HOME, icons });
      const markup = text(picture.body), where = `${face.id} ${entityId ?? ""} ${device} ${cols} x ${rows}`;
      expect(markup.length, where).toBeGreaterThan(60);
      expect(/.{0,40}(undefined|NaN|Infinity|\[object|[\u2013\u2014]|data-hit|<animate|\d\.\d{4}).{0,40}/.exec(markup)?.[0], where).toBeUndefined();
      expect(`${picture.cls ?? ""} ${picture.vars ?? ""}`, where).not.toMatch(/undefined|NaN/);
    }
  });

  it("gives every gradient and clip a name of its own on the page", () => {
    for (const face of FACES) {
      const tile = { ...face.example, id: "T" } as unknown as WatchPageTile;
      const markup = [1, 2].map(() => text(livePicture({ tile, face, device: "iphone", width: 361, height: 185, states: undefined, home: LIVE_HOME, icons }).body)).join("");
      const ids = [...markup.matchAll(/ id="([^"]+)"/g)].map((found) => found[1]!);
      expect(new Set(ids).size, face.id).toBe(ids.length);
      const own = new Set(ids);
      for (const [, id] of markup.matchAll(/url\(#([^)]+)\)/g)) expect(own.has(id!), `${face.id} ${id}`).toBe(true);
    }
  });

  it("has nothing in the demo home that another one has", () => {
    const ids = GEAR_ROWS.map(([id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("a litter robot", () => {
  const robot = (code: string | undefined, drawer = "64", state = "docked", more: Record<string, readonly LiveEntity[]> = {}): Parameters<typeof input> => ["litterbox", one("vacuum.a", state, { friendly_name: "Litter Box" }), {
    with: { drawer: [one("sensor.a_waste_drawer", drawer, { unit_of_measurement: "%" })], ...(code === undefined ? {} : { status: [one("sensor.a_status_code", code)] }), ...more },
  }];
  const state = (...args: Parameters<typeof robot>) => litterOf(draw(...robot(...args))).st;

  it("reads the codes, and a word it does not know as a reason to look", () => {
    expect([state("rdy"), state("df1"), state("cd"), state("csi"), state("cst"), state("ccp"), state("dfs"), state("otf"), state("offline")]).toEqual(["ready", "ready", "cat", "cat", "wait", "clean", "full", "fault", "none"]);
    expect(state("drawer_removed")).toBe("fault");
    expect(said(...robot("drawer_removed"))).toContain("Drawer removed");
  });

  it("offers to clean only when it says it is ready", () => {
    expect(said(...robot("rdy"))).toContain("Clean now");
    for (const code of ["cd", "csi", "cst", "ccp", "dfs", "otf", "unavailable", "unknown", "drawer_removed", undefined]) expect(said(...robot(code)), code).not.toMatch(/Clean now|\|Clean\|/);
    expect(litterPlain(draw(...robot(undefined))).buttons).toEqual([]);
    expect(litterPlain(draw(...robot("cd"))).buttons).toEqual([]);
    expect(litterPlain(draw(...robot("rdy"))).buttons).toHaveLength(1);
  });

  it("says a cat is inside, whatever else it says, and names none", () => {
    const inside = robot("rdy", "64", "docked", { inside: [one("binary_sensor.a_cat", "on")], cats: [one("sensor.luna_visits", "4", { friendly_name: "Luna Visits today" })] });
    expect(litterOf(draw(...inside)).st).toBe("cat");
    expect(said(...inside)).toContain("A cat is inside");
    expect(said(...inside)).not.toContain("Luna");
    expect(state("cd", "64", "cleaning")).toBe("cat");
  });

  it("is full at 95 percent, and gives no number when it is away", () => {
    expect([state("rdy", "94"), state("rdy", "95")]).toEqual(["ready", "full"]);
    expect(said(...robot("offline", "64", "unavailable"))).toContain("Not answering");
    expect(said(...robot("offline", "64", "unavailable"))).not.toContain("64");
  });

  it("turns a ring while it cleans, with the word once and no button", () => {
    const own = robot("ccp", "52", "cleaning"), markup = drawn(own[0], own[1], { ...own[2], size: LOW });
    expect(markup).toContain("ge4rg");
    expect(markup).not.toContain("btn");
    expect(words(markup).match(/Cleaning/g)).toHaveLength(1);
  });

  it("finds the button that sets the drawer back, and a plain Reset only for a Litter-Robot", () => {
    const button = (id: string, name: string) => ({ emptied: [one(`button.${id}`, "unknown", { friendly_name: name })] });
    const reset = button("a_reset", "Litter-Robot 4 Reset"), role = liveFace("litterbox")!.with.find((one) => one.role === "emptied")!;
    const found = (...names: string[]) => liveRoleFound(role, { device: names.map((name) => one(`button.a_${name.toLowerCase().replace(/ /g, "_")}`, "unknown", { friendly_name: name })) });
    expect(found("Reset")).toEqual(["button.a_reset"]);
    expect(found("Reset waste drawer")).toEqual(["button.a_reset_waste_drawer"]);
    expect(found("Reset filter", "Factory reset", "Reset N50 deodorizer", "Change filter")).toEqual([]);
    expect(said(...robot("dfs", "97", "docked", reset))).toContain("I emptied it");
    for (const code of ["drawer_full", "cd", "cst", "ccp", "otf", "unavailable", undefined]) expect(said(...robot(code, "97", "docked", reset)), code).not.toContain("mptied");
    expect(said(...robot("drawer_full", "97", "docked", button("a_reset_waste_drawer", "Reset waste drawer")))).toContain("I emptied it");
  });

  it("tells of low litter", () => {
    const t = draw(...robot("rdy", "64", "docked", { litter: [one("sensor.a_litter", "18", { unit_of_measurement: "%" })] }));
    expect(litterWords(t, litterOf(t))).toBe("Litter is low");
  });
});

describe("an ad blocker", () => {
  const blocker = (state: string, roles: Record<string, string> = {}, tail = "_today"): Parameters<typeof input> => ["adblock", one("switch.pi", state, { friendly_name: "Pi-hole" }), { with: Object.fromEntries(Object.entries(roles).map(([role, value]) => [role, [one(`sensor.pi_${role}${tail}`, value)]])) }];
  const full = { share: "18.4", blocked: "4212", asked: "22914" };

  it("says how many it stopped, and today only where the sensor counts a day", () => {
    expect(said(...blocker("on", full))).toContain("Ads stopped today");
    expect(said(...blocker("on", full))).toContain("4,212 of 22,914");
    expect(said(...blocker("on", full, ""))).not.toContain("today");
  });

  it("works out the share when there is no sensor for it", () => {
    expect(adsOf(draw(...blocker("on", { blocked: "50", asked: "200" }))).share).toBe(25);
    expect(adsOf(draw(...blocker("on", { blocked: "0", asked: "0" }))).share).toBeUndefined();
    expect([adsPercent(18.4), adsPercent(6.2), adsPercent(6), adsPercent(0), adsPercent(9.97)]).toEqual(["18%", "6.2%", "6%", "0%", "10%"]);
  });

  it("offers a pause when it is on, and to turn it on when it is off", () => {
    expect(said(...blocker("on", full))).toContain("Pause 5 min");
    const own = blocker("on", full);
    expect(said(own[0], own[1], { ...own[2], set: { pause: "30" } })).toContain("Pause 30 min");
    expect(said(...blocker("off", full))).toContain("Turn on");
    expect(said(...blocker("off", full))).toContain("Ads get in");
    expect(adsPlain(draw(...blocker("unavailable"))).buttons).toEqual([]);
    expect(said(...blocker("unavailable"))).toContain("Not answering");
  });

  it("draws no day it does not know", () => {
    expect(drawn(...blocker("on", full))).not.toContain("url(#ad");
  });

  it("has more moths the more it stops", () => {
    expect([mothsOf(0, 14), mothsOf(1, 14), mothsOf(31, 14), mothsOf(100, 14)]).toEqual([2, 3, 13, 14]);
  });
});

describe("a printer", () => {
  const printer = (levels: Record<string, string>, kind = "ink", set?: Record<string, unknown>): Parameters<typeof input> => {
    const [own, ...rest] = Object.entries(levels).map(([color, level]) => one(`sensor.p_${color.toLowerCase().replace(/\W/g, "_")}`, level, { friendly_name: `Desk ${color} ${kind}`, unit_of_measurement: "%" }));
    return ["inklevels", own!, { with: { inks: rest }, ...(set === undefined ? {} : { set }) }];
  };
  const of = (...args: Parameters<typeof printer>) => printerOf(draw(...printer(...args)));

  it("knows the colors by their words", () => {
    expect(["Desk Black", "Photo Black", "Tri-color", "Light Cyan", "Color Cartridge", "BK"].map((name) => inkColor(name)?.name)).toEqual(["Black", "Photo black", "Color", "Light cyan", "Color", "Black"]);
    expect(inkColor("Blackbird")).toBeUndefined();
  });

  it("puts them in the order printers have, and leaves out what is no ink", () => {
    expect(of({ Black: "73", Yellow: "8", Cyan: "62", Magenta: "41", "Black drum": "90" }).inks.map((ink) => ink.name)).toEqual(["Cyan", "Magenta", "Yellow", "Black"]);
  });

  it("takes no color from the printer's own name", () => {
    const named = (name: string, levels: Record<string, string>) => {
      const [own, ...rest] = Object.entries(levels).map(([color, level]) => one(`sensor.${name}_${color}`.toLowerCase().replace(/\W/g, "_").replace("sensor_", "sensor."), level, { friendly_name: `${name} ${color}`, unit_of_measurement: "%" }));
      return printerOf(draw("inklevels", own!, { with: { inks: rest } })).inks.map((ink) => ink.name);
    };
    expect(named("Photo Printer", { "Black Ink": "73", "Cyan Ink": "62", "Light Cyan Ink": "50" })).toEqual(["Cyan", "Black", "Light cyan"]);
    expect(named("Laser Printer", { "Black Toner": "60", "Laser Unit": "90" })).toEqual(["Black"]);
    expect(named("Laser Printer", { "Black Toner": "60" })).toEqual(["Black"]);
  });

  it("names the one that runs out", () => {
    const low = of({ Cyan: "62", Yellow: "8" }), fine = of({ Cyan: "62", Yellow: "51" });
    expect([printerHead(low), printerLine(low)]).toEqual(["Yellow is almost empty", "8% left"]);
    expect([printerHead(fine), printerLine(fine)]).toEqual(["Enough ink", "Yellow is lowest, 51%"]);
    expect(printerHead(of({ Black: "18" }, "toner"))).toBe("Black is low");
    expect(printerHead(of({ Black: "62" }, "toner"))).toBe("Enough toner");
    expect(printerLine(of({ Black: "0" }))).toBe("Buy a new one");
    expect(printerHead(of({ Cyan: "28" }, "ink", { warn: "30" }))).toBe("Cyan is low");
  });

  it("has the printer's name, not that of its first ink", () => {
    const own = printer({ Cyan: "62", Yellow: "8" });
    expect(of({ Cyan: "62", Yellow: "8" }).name).toBe("Desk");
    expect(printerOf(draw(own[0], own[1], { ...own[2], label: "Desk Cyan ink" })).name).toBe("Desk");
    expect(printerOf(draw(own[0], own[1], { ...own[2], label: "Study" })).name).toBe("Study");
  });

  it("gives no level a printer does not know, and none when it sleeps", () => {
    expect(of({ Cyan: "-1", Yellow: "8" }).inks).toHaveLength(1);
    const asleep = printer({ Cyan: "unavailable", Yellow: "unavailable" });
    expect(said(...asleep)).toContain("Not answering");
    expect(said(...asleep)).not.toMatch(/\d%/);
    expect(inkPlain(draw(...asleep)).isGone).toBe(true);
  });
});
