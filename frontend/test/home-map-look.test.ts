// The realistic look of the 3D view (`look/`): the pieces are the app's, built
// from its numbers, so each is held to what the app's own code made of the
// same thing (`fixtures-home-look/pieces.json`, written from `HomeLook/`); how
// a room's things stand; its floors, walls and doors; and which catalog pieces
// still need their model file.

import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HOME_MAP_FURNITURE } from "../src/home-map/furniture.js";
import { lookFurnished, type LookThing } from "../src/home-map/look/furnish.js";
import { lookPieceOf, lookPile } from "../src/home-map/look/pieces.js";
import { lookRoomPlan, lookShortWalls, lookTwiceDrawn } from "../src/home-map/look/rooms.js";
import { homeMapRoomWalls3D } from "../src/home-map/scene3d.js";
import { LOOK_STYLES, LOOK_TEXTURES, LookStyle, lookColoursOf, lookFinishOf, lookFloorPaint } from "../src/home-map/look/style.js";
import type { HomeMapObject, HomeMapOpening, HomeMapRoom, HomePoint } from "../src/home-map/model.js";

interface Case {
  model: string;
  kind: string;
  size: [number, number, number];
  byBed?: boolean;
  style?: "oak" | "light" | "dark";
  fabric?: string;
  wood?: string;
  piece: string;
  parts?: number;
  low?: number[];
  high?: number[];
  area?: Record<string, number>;
  tint?: number[];
}
const CASES = JSON.parse(readFileSync(join(__dirname, "fixtures-home-look", "pieces.json"), "utf8")) as Case[];

/** What a pile is made of, as the fixture says it. */
function sum(pile: ReturnType<typeof lookPile>) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], area: Record<string, number> = {}, tint = [0, 0, 0];
  let all = 0;
  for (const { mesh, paint } of pile.items) {
    mesh.p.forEach((v, k) => { low[k % 3] = Math.min(low[k % 3]!, v); high[k % 3] = Math.max(high[k % 3]!, v); });
    let own = 0;
    for (let k = 0; k < mesh.i.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => mesh.p.slice(mesh.i[k + j]! * 3, mesh.i[k + j]! * 3 + 3)) as [number[], number[], number[]];
      const u = b.map((x, j) => x - a[j]!), w = c.map((x, j) => x - a[j]!);
      own += Math.hypot(u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!) / 2;
    }
    area[paint.texture] = (area[paint.texture] ?? 0) + own;
    paint.tint.forEach((t, k) => { tint[k]! += t * own; });
    all += own;
  }
  return { parts: pile.items.length, low, high, area, tint: tint.map((t) => t / all) };
}

describe("the look's pieces", () => {
  it("are the app's: the same piece for each thing, as big, of the same materials and colours", () => {
    expect(CASES.length).toBeGreaterThan(140);
    for (const c of CASES) {
      const name = `${c.kind} ${c.model} ${c.size.join("x")} ${c.style ?? ""}`;
      const piece = lookPieceOf(c.kind, c.model, c.size, c.byBed);
      expect(piece ?? "none", name).toBe(c.piece);
      if (piece === undefined) continue;
      const got = sum(lookPile(piece, c.size, new LookStyle(LOOK_STYLES[c.style ?? "cozy"]), c));
      expect(got.parts, name).toBe(c.parts);
      for (let k = 0; k < 3; k += 1) {
        expect(got.low[k]!, `${name} low ${k}`).toBeCloseTo(c.low![k]!, 2);
        expect(got.high[k]!, `${name} high ${k}`).toBeCloseTo(c.high![k]!, 2);
        // A lamp's shade takes its fabric here, and only here.
        expect(got.tint[k]!, `${name} tint ${k}`).toBeCloseTo(c.tint![k]!, 1);
      }
      expect(Object.keys(got.area).sort(), name).toEqual(Object.keys(c.area!));
      for (const [texture, area] of Object.entries(c.area!)) expect(Math.abs(got.area[texture]! - area), `${name} ${texture}`).toBeLessThan(0.01 + area * 0.002);
    }
  });

  it("are built to the size the map gives them", () => {
    for (const p of HOME_MAP_FURNITURE.pieces) {
      const size: [number, number, number] = [p.size[0] * 1.3, p.size[2], p.size[1] * 1.3];
      const piece = lookPieceOf(p.kind, p.id, size);
      if (piece === undefined) continue;
      const { low, high } = sum(lookPile(piece, size, new LookStyle(), { model: p.id }));
      expect(high[0]! - low[0]!, `${p.id} width`).toBeLessThan(size[0] + 0.35);
      expect(low[1]!, `${p.id} foot`).toBeGreaterThan(-0.06);
    }
  });

  it("leave a catalog piece with no shape of its own its model, so nothing vanishes", () => {
    const models = join(__dirname, "..", "..", "custom_components", "wrist_assistant", "frontend", "furniture");
    const kept = HOME_MAP_FURNITURE.pieces.filter((p) => p.built === undefined && lookPieceOf(p.kind, p.id, [p.size[0], p.size[2], p.size[1]]) === undefined);
    expect(kept.map((p) => p.id).sort()).toEqual([
      "bedBunk", "books", "cardboardBoxClosed", "cardboardBoxOpen", "ceilingFan", "coatRack", "coatRackStanding", "kitchenCabinetUpperCorner", "lampSquareCeiling", "lampWall",
      "plantSmall1", "plantSmall2", "plantSmall3", "pottedPlant", "radio", "rugRound", "stairs", "stairsCorner", "stairsOpen", "stairsOpenSingle", "televisionVintage", "toaster",
    ]);
    for (const p of kept) expect(existsSync(join(models, `${p.id}.glb`)), p.id).toBe(true);
  });

  it("have their pictures in one small file, with a picture of each style and the licence", () => {
    const files = join(__dirname, "..", "src", "home-map", "look", "files");
    expect(statSync(join(files, "materials.webp")).size).toBeLessThan(260_000);
    for (const style of Object.keys(LOOK_STYLES)) expect(statSync(join(files, `style-${style}.jpg`)).size, style).toBeLessThan(30_000);
    expect(readFileSync(join(files, "LICENSE-polyhaven.txt"), "utf8")).toContain("CC0");
    expect(LOOK_TEXTURES[0]).toBe("plain");
  });
});

// ── a room ───────────────────────────────────────────────────────────────

const square: HomePoint[] = [[0, 0], [5, 0], [5, 4], [0, 4]];
const thing = (index: number, kind: string, model: string, c: HomePoint, size: [number, number, number], more: Partial<HomeMapObject> = {}): LookThing => ({ index, model, object: { kind, c, size, turn: 0, ...more } as HomeMapObject });
const stand = (...things: LookThing[]) => lookFurnished({ outline: square }, things);

describe("how a room's things stand", () => {
  it("a seat faces its table, and a desk its chair", () => {
    const at = stand(thing(0, "table", "table", [2.5, 2], [1.4, 0.8, 0.75]), thing(1, "chair", "chair", [2.5, 2.7], [0.5, 0.5, 0.9]), thing(2, "chair", "chair", [2.5, 1.3], [0.5, 0.5, 0.9]));
    // Turn 0 faces down the plan: right for the seat above, wrong for the one below.
    expect(at.get(1)!.yaw).toBeCloseTo(Math.PI);
    expect(at.get(2)!.yaw).toBe(0);
  });

  it("a machine never stands with its door to the wall", () => {
    const at = stand(thing(0, "washerDryer", "washer", [1, 3.7], [0.6, 0.6, 0.85]), thing(1, "washerDryer", "washer", [1, 0.3], [0.6, 0.6, 0.85]));
    expect(at.get(0)!.yaw).toBeCloseTo(Math.PI);
    expect(at.get(1)!.yaw).toBe(0);
  });

  it("a small cupboard by a bed is a nightstand no higher than it, and a laptop clears its desk", () => {
    const at = stand(thing(0, "bed", "bedDouble", [2.5, 1.1], [1.6, 2, 0.6]), thing(1, "storage", "bookcaseClosed", [1.4, 0.3], [0.5, 0.4, 0.95]), thing(2, "table", "desk", [4, 3], [1.4, 0.7, 0.75]), thing(3, "laptop", "laptop", [4, 3], [0.35, 0.25, 0.02], { lift: 0.75 }));
    expect(at.get(1)!.piece).toBe("nightstand");
    expect(at.get(1)!.size[1]).toBeLessThanOrEqual(0.58);
    expect(at.get(2)!.options.bare).toBe(true);
  });

  // RoomPlan gives a kitchen's sink a box in its counter, and the hob a thin
  // one on the oven, both in the counter's own box.
  it("a sink is a bowl in its counter, and a hob on an oven one stove", () => {
    const counter = thing(0, "storage", "kitchenCabinet", [2, 2], [1.7, 0.7, 0.87], { turn: 90 }), sink = thing(1, "sink", "kitchenSink", [2, 1.65], [0.66, 0.47, 0.25], { lift: 0.6, turn: 90 });
    const at = stand(counter, sink);
    expect(at.get(1)!.piece).toBe("nothing");
    expect(at.get(0)!.options.bowl![0]).toBeCloseTo(0.35);
    expect(at.get(0)!.options.bowl![1]).toBe(0.66);
    // One with a device keeps its own shape, for the light on it.
    expect(stand(counter, { ...sink, object: { ...sink.object, device: "a" } as HomeMapObject }).get(1)!.piece).not.toBe("nothing");

    const oven = thing(1, "oven", "kitchenStove", [2, 2.4], [0.76, 0.7, 0.82], { turn: 90 }), hob = thing(2, "stove", "kitchenStove", [2, 2.4], [0.76, 0.7, 0.05], { lift: 0.87, turn: 90 });
    const stove = stand(counter, oven, hob);
    expect(stove.get(2)!.piece).toBe("nothing");
    expect(stove.get(1)!.size[1]).toBeCloseTo(0.92);
    expect(stove.get(1)!.at[0]).toBeCloseTo(2.03);
  });

  it("leaves a thing the look has no piece for out, to keep its model", () => {
    expect(stand(thing(0, "stairs", "stairs", [1, 1], [1, 2, 2.4])).size).toBe(0);
  });
});

describe("a room's floor and walls", () => {
  const room = (more: Partial<HomeMapRoom>): HomeMapRoom => ({ id: "R", name: "Office", outline: square, height: 2.5, walls: [], openings: [], objects: [], ...more } as HomeMapRoom);

  it("are laid as the room says, else tiles where they are guessed, else what the home has", () => {
    expect(lookFinishOf(room({ name: "Kitchen" }), { floor: "carpet" })).toBe("tile");
    expect(lookFinishOf(room({ name: "Bedroom" }), undefined)).toBe("carpet");
    expect(lookFinishOf(room({ name: "Bedroom" }), { style: "oak" })).toBe("wood");
    expect(lookFinishOf(room({ name: "Bedroom" }), { style: "oak", floor: "carpet" })).toBe("carpet");
    expect(lookFinishOf(room({ name: "Bedroom", finish: "wood" }), { floor: "carpet" })).toBe("wood");
    const style = new LookStyle(lookColoursOf({ floor: "herringbone", floorColor: "#4B362A" }));
    expect(lookFloorPaint("wood", undefined, style).texture).toBe("herringbone");
    expect(lookFloorPaint("wood", "#FFFFFF", style).tint).toEqual([1, 1, 1]);
  });

  it("the home's own walls leave no other colour in the room, and other seats are no leather", () => {
    const dark = lookColoursOf({ style: "dark", walls: "#F6F4EF", fabric: "#3B4A63" });
    expect([dark.wall, dark.accent, dark.chair, dark.chairCloth]).toEqual(["#F6F4EF", "#F6F4EF", "#3B4A63", "linen"]);
    expect(lookColoursOf({ style: "dark" }).chairCloth).toBe("leather");
  });

  it("draws a door both rooms hold once, from the room with fewer doors", () => {
    const door = (x: number, y: number, more: Partial<HomeMapOpening> = {}): HomeMapOpening => ({ kind: "door", a: [x, y], b: [x + 0.8, y], z0: 0, z1: 2, ...more });
    const hall = room({ id: "HALL", openings: [door(1, 0), door(3, 0)] }), bath = room({ id: "BATH", openings: [door(1.05, -0.1)] });
    expect([...lookTwiceDrawn({ rooms: [hall, bath] })]).toEqual(["HALL|0"]);
  });
});

describe("which walls step down", () => {
  // A room with a corner cut out, a wall standing in it, and open to a hall.
  const wall = (a: HomePoint, b: HomePoint) => ({ a, b, t: 0.1 });
  const room = (id: string, outline: HomePoint[], walls: ReturnType<typeof wall>[]): HomeMapRoom => ({ id, outline, height: 2.4, walls, openings: [], objects: [] });
  const den = room("den", [[4.4, 0], [4.4, 1.7], [3.7, 1.7], [3.7, 4.9], [0, 4.9], [0, 0]], [
    wall([4.4, 0], [4.4, 1.7]), wall([4.4, 1.7], [3.7, 1.7]), wall([3.7, 1.7], [3.7, 4.9]), wall([3.7, 4.9], [0, 4.9]), wall([0, 4.9], [0, 0]), wall([1, 3], [3, 3]),
  ]);
  const hall = room("hall", [[0, 0], [4.4, 0], [4.4, -2], [0, -2]], [wall([4.4, 0], [4.4, -2]), wall([4.4, -2], [0, -2]), wall([0, -2], [0, 0])]);
  const floor = { rooms: [den, hall] };
  const planOf = (r: HomeMapRoom) => lookRoomPlan(r, floor, homeMapRoomWalls3D(r, floor), [], [], new Set()).walls;

  it("faces the wall of a notch to the room beside it", () => {
    const [x, y] = planOf(den)[1]!.inward;
    expect(Math.abs(x)).toBeLessThan(1e-9);
    expect(y).toBeCloseTo(-1);
  });

  it("tells a wall inside its room from an outside one, and the rooms of one space", () => {
    const walls = planOf(den);
    expect(walls.map((w) => w.inner)).toEqual([false, false, false, false, false, true]);
    expect(walls[5]!.inSpace).toBe(true);
    for (const w of [...walls, ...planOf(hall)]) expect([...w.space].sort()).toEqual(["den", "hall"]);
  });

  it("puts a short outside wall with the two it meets", () => {
    expect([...lookShortWalls([...planOf(den), ...planOf(hall)])]).toEqual([[1, [0, 2]]]);
  });
});
