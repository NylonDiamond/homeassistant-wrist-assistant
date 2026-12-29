// Two rooms made one: a split taken back, with or without a wall, a wall
// scanned with its two faces, and what cannot be one room.

import { describe, expect, it } from "vitest";
import { homeMapRoomsBeside, joinRooms, splitRoom } from "../src/home-map/edit-ops.js";
import { homeOpenEdges, homePolygonArea } from "../src/home-map/geometry.js";
import { type HomeMapDocument, type HomeMapPin, type HomeMapRoom, type HomePoint, checkHomeMap } from "../src/home-map/model.js";

const id = (n: number) => `C3A0E000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const FLOOR = id(900);
const ring = (n: number, outline: HomePoint[], more: Partial<HomeMapRoom> = {}): HomeMapRoom => ({
  id: id(n), name: `Room ${n}`, outline, height: 2.5, walls: outline.map((a, i) => ({ a, b: outline[(i + 1) % outline.length]!, t: 0.1 })), openings: [], objects: [], ...more,
});
const box = (n: number, x0: number, y0: number, x1: number, y1: number, more: Partial<HomeMapRoom> = {}) => ring(n, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], more);
const home = (rooms: HomeMapRoom[], pins: HomeMapPin[] = []): HomeMapDocument => ({ v: 1, floors: [{ id: FLOOR, name: "Ground", story: 0, rooms, pins }] });
function kept(after: HomeMapDocument | undefined): HomeMapDocument {
  if (after === undefined) throw new Error("no edit");
  const out = checkHomeMap(after);
  if (!out.ok) throw new Error(out.message);
  expect(out.doc).toEqual(after);
  return out.doc;
}
const area = (room: HomeMapRoom) => Math.abs(homePolygonArea(room.outline));
/** Points and walls in any order and any way round. */
const corners = (room: HomeMapRoom) => room.outline.map((p) => p.join()).sort();
const lines = (room: HomeMapRoom) => room.walls.map((w) => [w.a.join(), w.b.join()].sort().join(" ")).sort();

// An L with a door, a window, a sofa and a table.
const L: HomePoint[] = [[0, 0], [8, 0], [8, 4], [5, 4], [5, 7], [0, 7]];
const big = ring(1, L, {
  areaId: "kitchen", finish: "wood",
  openings: [{ kind: "door", a: [1, 0], b: [2, 0], z0: 0, z1: 2 }, { kind: "window", a: [8, 1], b: [8, 2], z0: 1, z1: 2 }],
  objects: [{ kind: "sofa", c: [1, 5], size: [2, 1, 1], turn: 0 }, { kind: "table", c: [7, 2], size: [1, 1, 1], turn: 0 }],
});
const pins: HomeMapPin[] = [{ id: id(50), entityId: "light.a", roomId: id(1), at: [1, 1, 2] }, { id: id(51), entityId: "light.b", roomId: id(1), at: [7, 1, 2] }];

describe("joining two rooms", () => {
  const cuts: [string, HomePoint, HomePoint][] = [["across the top", [5.5, 0], [5.5, 4]], ["along the inner corner", [5, 0], [5, 4]], ["at a slant", [4, 0], [2, 7]]];
  for (const [name, a, b] of cuts) for (const wall of [true, false]) for (const other of [false, true]) {
    it(`takes a split ${name} back, ${wall ? "with a wall" : "open"}, from the ${other ? "new" : "old"} room`, () => {
      const cut = kept(splitRoom(home([big], pins), id(1), a, b, id(2), "Dining", wall));
      const [keep, take] = other ? [2, 1] : [1, 2];
      const out = kept(joinRooms(cut, id(keep), id(take)));
      const floor = out.floors[0]!, room = floor.rooms[0]!;
      expect(floor.rooms).toHaveLength(1);
      expect([room.id, room.name, room.areaId]).toEqual([id(keep), other ? "Dining" : "Room 1", "kitchen"]);
      expect(corners(room)).toEqual(corners(big));
      expect(lines(room)).toEqual(lines(big));
      expect([...room.openings].map((o) => o.kind).sort()).toEqual(["door", "window"]);
      expect(room.objects.map((o) => o.kind).sort()).toEqual(["sofa", "table"]);
      expect(floor.pins.map((p) => p.roomId)).toEqual([id(keep), id(keep)]);
      expect(homeOpenEdges(floor, room)).toEqual([]);
    });
  }

  it("joins three rooms of one space one after the other", () => {
    let doc = kept(splitRoom(home([box(1, 0, 0, 9, 3)]), id(1), [3, 0], [3, 3], id(2), "Two", false));
    const right = doc.floors[0]!.rooms.find((r) => r.outline.some((p) => p[0] === 9))!;
    doc = kept(splitRoom(doc, right.id, [6, 0], [6, 3], id(3), "Three", false));
    const middle = doc.floors[0]!.rooms.find((r) => r.outline.every((p) => p[0] >= 3 && p[0] <= 6))!;
    const ends = homeMapRoomsBeside(doc.floors[0]!, middle);
    expect(ends).toHaveLength(2);
    for (const end of ends) doc = kept(joinRooms(doc, middle.id, end.id));
    expect(corners(doc.floors[0]!.rooms[0]!)).toEqual(corners(box(1, 0, 0, 9, 3)));
    expect(lines(doc.floors[0]!.rooms[0]!)).toEqual(lines(box(1, 0, 0, 9, 3)));
  });

  it("joins two scanned rooms with a wall's width between them, one longer than the other", () => {
    const door = (x: number) => ({ kind: "door" as const, a: [x, 1] as HomePoint, b: [x, 2] as HomePoint, z0: 0, z1: 2 });
    const doc = home([box(1, 0, 0, 4, 5, { openings: [door(4)] }), box(2, 4.12, 0.5, 7, 3, { height: 3, openings: [door(4.12)] })]);
    const room = kept(joinRooms(doc, id(1), id(2))).floors[0]!.rooms[0]!;
    expect(room.openings).toEqual([]);
    expect(room.height).toBe(3);
    // The strip between them is floor now.
    expect(area(room)).toBeCloseTo(20 + 3 * 2.5, 1);
    expect(homeOpenEdges(home([room]).floors[0]!, room)).toEqual([]);
  });

  it("leaves a wall that stands on a part of an open line", () => {
    const stub = { a: [3, 0] as HomePoint, b: [3, 1.5] as HomePoint, t: 0.1 };
    const cut = kept(splitRoom(home([box(1, 0, 0, 6, 4)]), id(1), [3, 0], [3, 4], id(2), undefined, false));
    const doc = { ...cut, floors: [{ ...cut.floors[0]!, rooms: cut.floors[0]!.rooms.map((r) => (r.id === id(1) ? { ...r, walls: [...r.walls, stub] } : r)) }] };
    const room = kept(joinRooms(doc, id(1), id(2))).floors[0]!.rooms[0]!;
    expect(room.walls).toContainEqual(stub);
    expect(room.walls).toHaveLength(5);
  });

  it("keeps a closet the two go round as walls inside the room", () => {
    const u = ring(1, [[0, 0], [2, 0], [2, 1.5], [4, 1.5], [4, 0], [6, 0], [6, 5], [0, 5]]);
    const closet = u.walls.filter((w) => w.a[0] >= 2 && w.a[0] <= 4 && w.b[0] >= 2 && w.b[0] <= 4);
    const room = kept(joinRooms(home([u, box(2, 0, -3, 6, 0)]), id(1), id(2))).floors[0]!.rooms[0]!;
    expect(corners(room)).toEqual(corners(box(1, 0, -3, 6, 5)));
    expect(closet).toHaveLength(3);
    for (const wall of closet) expect(lines(room)).toContain(lines({ ...room, walls: [wall] })[0]);
  });

  it("joins the same two from either side, with corners 1 cm apart", () => {
    const doc = home([ring(1, [[7.62, 6.19], [4.62, 6.19], [4.62, 2.97], [7.62, 2.97]]), box(2, 0, 0.01, 4.61, 3.98)]);
    for (const [a, b] of [[1, 2], [2, 1]]) expect(area(kept(joinRooms(doc, id(a!), id(b!))).floors[0]!.rooms[0]!)).toBeCloseTo(3 * 3.22 + 4.61 * 3.97, 1);
  });

  it("does nothing for rooms that do not touch, or that go round a courtyard", () => {
    const apart = home([box(1, 0, 0, 3, 3), box(2, 5, 0, 8, 3)]);
    expect(homeMapRoomsBeside(apart.floors[0]!, apart.floors[0]!.rooms[0]!)).toEqual([]);
    expect(joinRooms(apart, id(1), id(2))).toBeUndefined();
    expect(joinRooms(apart, id(1), id(1))).toBeUndefined();
    // A U and the room that closes it.
    const u = ring(1, [[0, 0], [2, 0], [2, 3], [4, 3], [4, 0], [6, 0], [6, 5], [0, 5]]);
    expect(joinRooms(home([u, box(2, 0, -3, 6, 0)]), id(1), id(2))).toBeUndefined();
  });
});
