// The home's style edited in the panel (`home-decor.ts`): what each pick
// writes, by the iPhone's rules (`HomeMapDecorPanel.swift`), and what a newer
// app wrote staying as it was.

import { describe, expect, it } from "vitest";
import {
  HOME_DECOR_FABRICS,
  HOME_DECOR_WALLS,
  homeDecorEverywhere,
  homeDecorFloor,
  homeDecorFloorColors,
  homeDecorOwnRooms,
  homeDecorOwnRoomsWords,
  homeDecorStyle,
  setHomeDecor,
} from "../src/home-map/home-decor.js";
import { lookColoursOf } from "../src/home-map/look/style.js";
import { type HomeMapDocument, type HomeMapRoom, checkHomeMap, isHomeMapPartColor } from "../src/home-map/model.js";

const id = (n: number) => `C3A0E000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const room = (n: number, name: string, extra: Partial<HomeMapRoom> = {}): HomeMapRoom => ({
  id: id(n), name, ...extra, outline: [[n * 5, 0], [n * 5 + 4, 0], [n * 5 + 4, 4], [n * 5, 4]], height: 2.5, walls: [], openings: [], objects: [],
} as HomeMapRoom);
const home = (decor?: Record<string, unknown>, ...rooms: HomeMapRoom[]): HomeMapDocument => ({
  v: 1, ...(decor === undefined ? {} : { decor }), floors: [{ id: id(900), name: "Ground", story: 0, rooms: rooms.length > 0 ? rooms : [room(1, "Living room")], pins: [] }],
} as HomeMapDocument);

function kept(after: HomeMapDocument | undefined): HomeMapDocument {
  if (after === undefined) throw new Error("no edit");
  const out = checkHomeMap(after);
  if (!out.ok) throw new Error(out.message);
  expect(JSON.stringify(out.doc)).toBe(JSON.stringify(after));
  return out.doc;
}

describe("a pick of the home's style", () => {
  it("writes the phone's keys, in the contract's order", () => {
    let doc = kept(setHomeDecor(home(), { fabric: "#8b9678" }));
    doc = kept(setHomeDecor(doc, { floor: "herringbone" }));
    doc = kept(setHomeDecor(doc, { floorColor: "#C08A55" }));
    doc = kept(setHomeDecor(doc, { walls: "#A9B5A2" }));
    expect(JSON.stringify(doc.decor)).toBe('{"walls":"#A9B5A2","floor":"herringbone","floorColor":"#C08A55","fabric":"#8B9678"}');
    // Auto takes a key away, and the last one the whole of it.
    doc = kept(setHomeDecor(doc, { walls: null }));
    doc = kept(setHomeDecor(doc, { fabric: null }));
    expect(doc.decor).toEqual({ floor: "herringbone", floorColor: "#C08A55" });
    doc = kept(setHomeDecor(doc, { floor: null }));
    expect(doc).not.toHaveProperty("decor");
  });

  it("starts a style from its own colours", () => {
    const doc = home({ style: "oak", walls: "#A9B5A2", floor: "carpet", floorColor: "#A3A19C", fabric: "#3B4A63" });
    expect(kept(setHomeDecor(doc, { style: "dark" })).decor).toEqual({ style: "dark" });
    expect(kept(setHomeDecor(doc, { style: "oak" })).decor).toEqual({ style: "oak" });
    expect(kept(setHomeDecor(doc, { style: "cozy" }))).not.toHaveProperty("decor");
  });

  it("drops the floors' colour with other floors only, and changes nothing for what is there", () => {
    const doc = home({ floor: "boards", floorColor: "#7A4F33" });
    expect(kept(setHomeDecor(doc, { floor: "carpet" })).decor).toEqual({ floor: "carpet" });
    expect(setHomeDecor(doc, { floor: "boards" })).toBeUndefined();
    expect(setHomeDecor(doc, { floorColor: "#7a4f33" })).toBeUndefined();
    expect(setHomeDecor(doc, { fabric: "blue" })).toBeUndefined();
    expect(setHomeDecor(doc, { style: "pink" as never })).toBeUndefined();
  });

  it("keeps what only a newer app knows until its own part is picked", () => {
    const doc = kept(home({ style: "coastal", floor: "slate", ceiling: "#FFFFFF", gloss: 0.4, plants: true }));
    expect(kept(setHomeDecor(doc, { walls: "#D9C3A9" })).decor).toEqual({ style: "coastal", walls: "#D9C3A9", floor: "slate", ceiling: "#FFFFFF", gloss: 0.4, plants: true });
    expect(kept(setHomeDecor(doc, { style: "light" })).decor).toEqual({ style: "light", ceiling: "#FFFFFF", gloss: 0.4, plants: true });
    // Until then the view reads them as absent.
    expect(homeDecorStyle(doc.decor)).toBe("cozy");
    expect(homeDecorFloor(doc.decor)).toBeUndefined();
    expect(lookColoursOf(doc.decor)).toEqual(lookColoursOf(undefined));
  });

  it("offers carpets for carpet and boards for boards", () => {
    const first = (decor?: Record<string, string>) => homeDecorFloorColors(decor)[0]!.name;
    expect([first(), first({ style: "oak" }), first({ style: "oak", floor: "carpet" }), first({ floor: "herringbone" })]).toEqual(["Cream", "Pale oak", "Cream", "Pale oak"]);
    for (const p of [...HOME_DECOR_WALLS, ...HOME_DECOR_FABRICS, ...homeDecorFloorColors({}), ...homeDecorFloorColors({ floor: "boards" })]) {
      expect(isHomeMapPartColor(p.hex) && p.hex === p.hex.toUpperCase(), p.name).toBe(true);
    }
  });
});

describe("rooms with walls or a floor of their own", () => {
  const rooms = [
    room(1, "Living room", { finish: "wood", floorColor: "#7A4F33", wallColor: "#8B9AA6" }),
    room(2, "Kitchen", { finish: "wood", floorColor: "#7A4F33" }),
    room(3, "Bathroom", { finish: "stone", floorColor: "#FFFFFF" }),
    room(4, "Bedroom", { floorColor: "#6D7278" }),
    room(5, "Office", { wallColor: "#4C5054" }),
  ];

  it("counts them only once the home has something to give", () => {
    expect(homeDecorOwnRooms(home(undefined, ...rooms), "walls")).toBe(0);
    expect(homeDecorOwnRooms(home(undefined, ...rooms), "floors")).toBe(0);
    expect(homeDecorOwnRooms(home({ walls: "#A9B5A2" }, ...rooms), "walls")).toBe(2);
    expect(homeDecorOwnRooms(home({ style: "oak" }, ...rooms), "floors")).toBe(3);
    expect(homeDecorOwnRoomsWords(1, "walls")).toBe("Also in the room that has its own walls");
    expect(homeDecorOwnRoomsWords(3, "floors")).toBe("Also in the 3 rooms that have their own floor");
  });

  it("gives them the home's walls", () => {
    const out = kept(homeDecorEverywhere(home({ walls: "#A9B5A2" }, ...rooms), "walls"));
    expect(out.floors[0]!.rooms.every((r) => r.wallColor === undefined)).toBe(true);
    expect(out.floors[0]!.rooms[0]!.finish).toBe("wood");
    expect(homeDecorEverywhere(out, "walls")).toBeUndefined();
  });

  it("gives them the home's floors, tiled rooms staying tiled and a kitchen given boards kept from going back to tiles", () => {
    const of = (doc: HomeMapDocument) => doc.floors[0]!.rooms.map((r) => [r.finish, r.floorColor]);
    const out = kept(homeDecorEverywhere(home({ floor: "carpet" }, ...rooms), "floors"));
    expect(of(out)).toEqual([[undefined, undefined], ["carpet", undefined], ["stone", "#FFFFFF"], [undefined, undefined], [undefined, undefined]]);
    expect(homeDecorOwnRooms(out, "floors")).toBe(0);
    // With no floors picked the kitchen keeps its boards and loses their colour.
    expect(of(kept(homeDecorEverywhere(home({ style: "oak" }, ...rooms), "floors")))[1]).toEqual(["wood", undefined]);
  });
});
