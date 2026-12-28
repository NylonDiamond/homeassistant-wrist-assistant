// Two rooms with no wall between them: a room split without a wall, and the
// wall two rooms share taken away. The map says it with no key of its own: the
// outlines share the edge and neither room has a wall or an opening on it. So
// nothing that checks or tidies the map may read it as a fault, or put a wall
// or a door there.

import { describe, expect, it } from "vitest";
import { addCorner, fitAllIssues, homeMapBehindWall, homeMapCutAcross, homeMapFitIssues, homeMapFitOf, meetDoors, moveCorner, openBetweenRooms, removeWall, scanIssues, splitRoom, squareCorners } from "../src/home-map/edit-ops.js";
import { homeAlong, homeOpenEdges, homeRoomsOpenTo, homeWallsOf, segmentLength } from "../src/home-map/geometry.js";
import { type HomeMapDocument, type HomeMapOpening, type HomeMapRoom, type HomePoint, checkHomeMap } from "../src/home-map/model.js";
import { addOpenEdgeWalls } from "../src/home-map/open-edges.js";

const id = (n: number) => `C3A0E000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const FLOOR = id(900);

function box(n: number, x0: number, y0: number, x1: number, y1: number, openings: HomeMapOpening[] = [], walls = true): HomeMapRoom {
  const outline: HomePoint[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return { id: id(n), name: `Room ${n}`, outline, height: 2.5, walls: walls ? outline.map((a, i) => ({ a, b: outline[(i + 1) % 4]!, t: 0.1 })) : [], openings, objects: [] };
}
const home = (...rooms: HomeMapRoom[]): HomeMapDocument => ({ v: 1, floors: [{ id: FLOOR, name: "Ground", story: 0, rooms, pins: [] }] });
const door = (a: HomePoint, b: HomePoint): HomeMapOpening => ({ kind: "door", a, b, z0: 0, z1: 2 });

/** The edit made, in the form the store keeps. */
function kept(after: HomeMapDocument | undefined): HomeMapDocument {
  if (after === undefined) throw new Error("no edit");
  const out = checkHomeMap(after);
  if (!out.ok) throw new Error(out.message);
  expect(out.doc).toEqual(after);
  return out.doc;
}
const roomOf = (doc: HomeMapDocument, n: number) => doc.floors[0]!.rooms.find((r) => r.id === id(n))!;
/** Walls or openings of any room along the line from `a` to `b`. */
const onLine = (doc: HomeMapDocument, a: HomePoint, b: HomePoint) => doc.floors[0]!.rooms.flatMap((r) => [...homeWallsOf(r), ...r.openings.map((o) => ({ a: o.a, b: o.b, t: 0.1 }))])
  .filter((s) => homeAlong({ a, b }, s, 0.2) !== undefined);

/** Open to each other, and nothing takes it for a fault or closes it. */
function staysOpen(doc: HomeMapDocument, one: number, two: number, a: HomePoint, b: HomePoint): void {
  const floor = doc.floors[0]!;
  expect(onLine(doc, a, b)).toEqual([]);
  expect(homeRoomsOpenTo(floor, roomOf(doc, one)).map((r) => r.id)).toContain(id(two));
  expect(homeRoomsOpenTo(floor, roomOf(doc, two)).map((r) => r.id)).toContain(id(one));
  for (const room of floor.rooms) expect(homeOpenEdges(floor, room)).toEqual([]);
  const between = [...scanIssues(floor), ...homeMapFitIssues(floor)].filter((issue) => issue.roomIds.includes(id(one)) || issue.roomIds.includes(id(two)));
  expect(between.map((issue) => issue.title)).toEqual([]);
  // Everything that tidies the map: nothing goes on the shared edge.
  for (const tidy of [
    (d: HomeMapDocument) => fitAllIssues(d, FLOOR),
    (d: HomeMapDocument) => addOpenEdgeWalls(d, FLOOR),
    (d: HomeMapDocument) => addOpenEdgeWalls(d, FLOOR, id(one)),
    (d: HomeMapDocument) => meetDoors(d, [id(one), id(two)]),
    (d: HomeMapDocument) => squareCorners(d, id(one)),
  ]) expect(onLine(tidy(doc) ?? doc, a, b)).toEqual([]);
}

describe("splitting a room without a wall", () => {
  for (const walls of [true, false]) {
    it(`shares the edge with nothing on it, a room ${walls ? "with walls" : "drawn from its outline"}`, () => {
      const doc = home(box(1, 0, 0, 6, 4, [door([1, 0], [2, 0]), door([4, 4], [5, 4])], walls));
      const out = kept(splitRoom(doc, id(1), [3, 0], [3, 4], id(2), "Dining", false));
      const [one, two] = [roomOf(out, 1), roomOf(out, 2)];
      expect(Object.keys(two).sort()).toEqual(["height", "id", "name", "objects", "openings", "outline", "walls"]);
      expect(one.walls).toHaveLength(3);
      expect(two.walls).toHaveLength(3);
      expect(one.openings.length + two.openings.length).toBe(2);
      staysOpen(out, 1, 2, [3, 0], [3, 4]);
      // The same cut with a wall is as it always was.
      const walled = kept(splitRoom(doc, id(1), [3, 0], [3, 4], id(2), "Dining"));
      expect(roomOf(walled, 1).walls).toHaveLength(4);
      expect(onLine(walled, [3, 0], [3, 4])).toHaveLength(2);
    });
  }

  it("leaves a piece open on every side open, though a room with no walls is drawn with all of them", () => {
    // A room open to its left and right, its top and bottom walls gone too.
    let doc = home({ ...box(1, 0, 0, 9, 3), walls: [{ a: [0, 0], b: [0, 3], t: 0.1 }, { a: [9, 0], b: [9, 3], t: 0.1 }] });
    doc = kept(splitRoom(doc, id(1), [3, 0], [3, 3], id(2), "Middle", false));
    const middle = doc.floors[0]!.rooms.find((r) => r.outline.some((p) => p[0] === 9))!;
    doc = kept(splitRoom(doc, middle.id, [6, 0], [6, 3], id(3), "Last", false));
    const open = doc.floors[0]!.rooms.find((r) => r.outline.every((p) => p[0] >= 3 && p[0] <= 6))!;
    expect(open.walls).toHaveLength(1);
    expect(segmentLength(open.walls[0]!)).toBeLessThan(0.02);
    expect(homeRoomsOpenTo(doc.floors[0]!, open)).toHaveLength(2);
  });

  it("asks for no door to a neighbour, and a fit moves the open rooms together", () => {
    // Room 3 has a door 0.8 m from the one it was scanned to meet in room 2.
    const doc = home(box(1, 0, 0, 6, 4, [door([6, 1], [6, 1.9])]), box(3, 6, 0.8, 9, 4.8, [door([6, 1.8], [6, 2.7]), door([9, 3], [9, 4])]), box(4, 9.6, 0.8, 12, 4.8, [door([9.6, 3], [9.6, 4])]));
    const out = kept(splitRoom(doc, id(1), [3, 0], [3, 4], id(2), undefined, false));
    const moves = homeMapFitOf(out.floors[0]!)?.moves.map((m) => m.roomId) ?? [];
    expect(moves.includes(id(1))).toBe(moves.includes(id(2)));
  });
});

/** A room of any outline with a wall on every side, and more walls. */
function shape(n: number, outline: HomePoint[], more: [HomePoint, HomePoint][] = []): HomeMapRoom {
  return { ...box(n, 0, 0, 1, 1), outline, walls: [...outline.map((a, i): [HomePoint, HomePoint] => [a, outline[(i + 1) % outline.length]!]), ...more].map(([a, b]) => ({ a, b, t: 0.1 })) };
}
const U: HomePoint[] = [[0, 0], [9, 0], [9, 4], [6, 4], [6, 2], [3, 2], [3, 4], [0, 4]];
const L: HomePoint[] = [[0, 0], [6, 0], [6, 2], [3, 2], [3, 4], [0, 4]];
const lengths = (room: HomeMapRoom) => room.outline.map((a, i) => segmentLength({ a, b: room.outline[(i + 1) % room.outline.length]! }));
/** Every wall of the room on its outline: none across empty space. */
const wallsOnOutline = (room: HomeMapRoom) => room.walls.every((w) => room.outline.some((a, i) => {
  const on = homeAlong({ a, b: room.outline[(i + 1) % room.outline.length]! }, w, 0.02);
  return on !== undefined && on[1] - on[0] > segmentLength(w) - 0.02;
}));

describe("a line across a room that is no box", () => {
  for (const wall of [true, false]) {
    it(`cuts the part of a U it is drawn over, ${wall ? "with a wall" : "no wall"}`, () => {
      const doc = home(shape(1, U));
      for (const [a, b] of [[[9, 3], [6, 3]], [[8, 3], [7, 3]], [[9.4, 3], [5.8, 3]]] as [HomePoint, HomePoint][]) {
        const out = kept(splitRoom(doc, id(1), a, b, id(2), "Arm", wall));
        expect(roomOf(out, 2).outline).toEqual([[9, 3], [9, 4], [6, 4], [6, 3]]);
        // The other arm is whole, and nothing crosses the space between.
        expect(roomOf(out, 1).outline).toEqual(expect.arrayContaining([[3, 4], [0, 4], [3, 2]]));
        for (const n of [1, 2]) {
          expect(wallsOnOutline(roomOf(out, n))).toBe(true);
          expect(homeOpenEdges(out.floors[0]!, roomOf(out, n))).toEqual([]);
        }
        if (!wall) staysOpen(out, 1, 2, [6, 3], [9, 3]);
        expect(addOpenEdgeWalls(out, FLOOR) ?? out).toEqual(out);
      }
    });

    it(`refuses a line across both arms, ${wall ? "with a wall" : "no wall"}`, () => {
      const doc = home(shape(1, U));
      expect(splitRoom(doc, id(1), [0, 3], [9, 3], id(2), "Arm", wall)).toBeUndefined();
      expect(homeMapCutAcross(roomOf(doc, 1), [0, 3], [9, 3])).toBe("twice");
      expect(homeMapCutAcross(roomOf(doc, 1), [0, 5], [9, 5])).toBeUndefined();
      expect(homeMapCutAcross(roomOf(doc, 1), [1, 3], [2, 3])).toEqual({ a: [0, 3], b: [3, 3] });
    });

    it(`leaves no spike where the line runs on along a wall, ${wall ? "with a wall" : "no wall"}`, () => {
      for (const [a, b] of [[[3, 0], [3, 2]], [[0, 2], [6, 2]], [[6, 2], [0, 2]], [[3, 4], [3, 0]]] as [HomePoint, HomePoint][]) {
        const out = kept(splitRoom(home(shape(1, L)), id(1), a, b, id(2), "Part", wall));
        const parts = [roomOf(out, 1), roomOf(out, 2)];
        // One is a plain box, and together they are the room.
        expect(parts.some((room) => room.outline.length === 4)).toBe(true);
        for (const room of parts) {
          expect(Math.min(...lengths(room))).toBeGreaterThan(1);
          expect(wallsOnOutline(room)).toBe(true);
          expect(homeOpenEdges(out.floors[0]!, room)).toEqual([]);
        }
        expect(onLine(out, a[0] === b[0] ? [3, 0] : [0, 2], a[0] === b[0] ? [3, 2] : [3, 2])).toHaveLength(wall ? 2 : 0);
      }
    });
  }

  it("takes an inner wall on the cut away with its door when there is to be none, and never puts two there", () => {
    const doc = home({ ...shape(1, [[0, 0], [6, 0], [6, 4], [0, 4]], [[[3, 0], [3, 4]], [[4.5, 0], [4.5, 2]]]), openings: [door([3, 1], [3, 1.9]), door([1, 0], [1.9, 0])] });
    const out = kept(splitRoom(doc, id(1), [3, 0], [3, 4], id(2), "Half", false));
    staysOpen(out, 1, 2, [3, 0], [3, 4]);
    // The other inner wall and the outer door stay.
    expect(onLine(out, [4.5, 0], [4.5, 2])).toHaveLength(1);
    expect(out.floors[0]!.rooms.flatMap((r) => r.openings)).toHaveLength(1);
    const walled = kept(splitRoom(doc, id(1), [3, 0], [3, 4], id(2), "Half", true));
    for (const n of [1, 2]) expect(roomOf(walled, n).walls.filter((w) => w.a[0] === 3 && w.b[0] === 3)).toHaveLength(1);
  });

  it("reads no overlap into two rooms that share a slanted side", () => {
    for (let k = -30; k <= 30; k += 1) {
      const c = k / 10;
      for (const [a, b] of [[[0, c], [6, c + 6]], [[0, c + 3], [6, c - 3]]] as [HomePoint, HomePoint][]) {
        const out = splitRoom(home(shape(1, L)), id(1), a, b, id(2), "Part", false);
        if (out !== undefined) expect(scanIssues(out.floors[0]!).filter((i) => i.kind === "overlap").map((i) => i.title)).toEqual([]);
      }
    }
    // A real one still reads.
    expect(scanIssues(home(box(1, 0, 0, 3, 4), box(2, 2.97, 0, 6, 4)).floors[0]!).find((i) => i.kind === "overlap")?.amount).toBeCloseTo(0.03, 2);
  });
});

describe("the wall two rooms share taken away", () => {
  it("leaves an inner wall close to it, with its door", () => {
    const inner = shape(1, [[0, 0], [3, 0], [3, 4], [0, 4]], [[[2.7, 0], [2.7, 4]]]);
    const doc = home({ ...inner, openings: [door([2.7, 1], [2.7, 1.9]), door([3, 2.5], [3, 3.4])] }, box(2, 3.12, 0, 6, 4, [door([3.12, 2.5], [3.12, 3.4])]));
    for (const [from, to, wall] of [[1, 2, 1], [2, 1, 3]] as const) {
      const out = kept(openBetweenRooms(doc, id(from), id(to), wall));
      expect(roomOf(out, 1).walls.filter((w) => w.a[0] === 2.7 && w.b[0] === 2.7)).toHaveLength(1);
      expect(roomOf(out, 1).openings.map((o) => o.a)).toEqual([[2.7, 1]]);
      expect(roomOf(out, 2).openings).toEqual([]);
      expect([roomOf(out, 1).walls.length, roomOf(out, 2).walls.length]).toEqual([4, 3]);
      expect(homeRoomsOpenTo(out.floors[0]!, roomOf(out, 1)).map((r) => r.id)).toEqual([id(2)]);
    }
  });

  it("moves only the part opened of a side made of two walls, scanned so or split in the editor", () => {
    const side = (n: number): HomeMapRoom => ({ ...box(n, 0, 0, 3, 4), walls: ([[[0, 0], [3, 0]], [[3, 0], [3, 2]], [[3, 2], [3, 4]], [[3, 4], [0, 4]], [[0, 4], [0, 0]]] as [HomePoint, HomePoint][]).map(([a, b]) => ({ a, b, t: 0.1 })) });
    const scanned = home(side(1), box(2, 3.2, 0, 6, 4));
    const split = kept(addCorner(home(box(1, 0, 0, 3, 4), box(2, 3.2, 0, 6, 4)), id(1), 1));
    for (const doc of [scanned, split]) {
      const out = kept(openBetweenRooms(doc, id(1), id(2), 1));
      const one = roomOf(out, 1);
      expect(one.outline).toEqual([[0, 0], [3.2, 0], [3.2, 2], [3, 2], [3, 4], [0, 4]]);
      expect(one.walls.some((w) => w.a[0] === 3 && w.a[1] === 2 && w.b[0] === 3 && w.b[1] === 4)).toBe(true);
      expect(wallsOnOutline(one)).toBe(true);
      expect(roomOf(out, 2).walls.some((w) => w.a[0] === 3.2 && w.b[0] === 3.2 && segmentLength(w) === 2)).toBe(true);
      // Nothing is asked for that would push the rooms into each other.
      expect(scanIssues(out.floors[0]!).map((i) => i.title)).toEqual([]);
      // Then the rest of it.
      const rest = one.walls.findIndex((w) => w.a[0] === 3 && w.b[0] === 3);
      const both = kept(openBetweenRooms(out, id(1), id(2), rest));
      staysOpen(both, 1, 2, [3.2, 0], [3.2, 4]);
      expect(Math.min(...lengths(roomOf(both, 1)))).toBeGreaterThan(1);
      staysOpen(kept(openBetweenRooms(doc, id(1), id(2))), 1, 2, [3.2, 0], [3.2, 4]);
    }
  });

  it("goes from both rooms with its door, and leaves the rest", () => {
    const doc = home(box(1, 0, 0, 3, 4, [door([3, 1], [3, 2]), door([1, 0], [2, 0])]), box(2, 3, 0, 6, 4, [door([3, 1], [3, 2])]));
    expect(homeMapBehindWall(doc.floors[0]!, roomOf(doc, 1), 1).map((r) => r.id)).toEqual([id(2)]);
    expect(homeMapBehindWall(doc.floors[0]!, roomOf(doc, 1), 0)).toEqual([]);
    const out = kept(openBetweenRooms(doc, id(1), id(2), 1));
    expect(roomOf(out, 1).walls).toHaveLength(3);
    expect(roomOf(out, 2).walls).toHaveLength(3);
    expect(roomOf(out, 1).openings.map((o) => o.a)).toEqual([[1, 0]]);
    expect(roomOf(out, 2).openings).toEqual([]);
    expect(roomOf(out, 1).outline).toEqual(roomOf(doc, 1).outline);
    staysOpen(out, 1, 2, [3, 0], [3, 4]);
    expect(openBetweenRooms(doc, id(1), id(2), 0)).toBeUndefined();
    expect(openBetweenRooms(doc, id(1), id(1), 1)).toBeUndefined();
  });

  it("brings two scanned rooms a wall's thickness apart together, so they share the edge", () => {
    const doc = home(box(1, 0, 0, 3, 4), box(2, 3.12, 0, 6, 4, [], false));
    const out = kept(openBetweenRooms(doc, id(1), id(2)));
    const xs = [roomOf(out, 1), roomOf(out, 2)].flatMap((r) => r.outline.map((p) => p[0]));
    expect([...new Set(xs)].sort((a, b) => a - b)).toHaveLength(3);
    // The side walls come along, so no gap is left in them.
    for (const n of [1, 2]) {
      const room = roomOf(out, n);
      expect(room.walls).toHaveLength(3);
      for (const w of room.walls) for (const end of [w.a, w.b]) expect(room.outline.some((c) => Math.hypot(c[0] - end[0], c[1] - end[1]) < 0.01)).toBe(true);
    }
    const line = xs.sort((a, b) => a - b)[3]!;
    staysOpen(out, 1, 2, [line, 0], [line, 4]);
  });

  it("opens only the stretch beside that room, and the rest of a longer wall stays", () => {
    // A hall along two rooms.
    const doc = home(box(1, 0, 0, 8, 2, [door([1, 2], [2, 2]), door([5, 2], [6, 2])]), box(2, 0, 2.1, 4, 5), box(3, 4, 2.1, 8, 5));
    expect(homeMapBehindWall(doc.floors[0]!, roomOf(doc, 1), 2).map((r) => r.id)).toEqual([id(2), id(3)]);
    const out = kept(openBetweenRooms(doc, id(1), id(2), 2));
    const hall = roomOf(out, 1);
    expect(hall.walls).toHaveLength(4);
    expect(hall.walls.some((w) => Math.min(w.a[0], w.b[0]) === 4 && Math.max(w.a[0], w.b[0]) === 8 && w.a[1] === 2 && w.b[1] === 2)).toBe(true);
    expect(hall.openings.map((o) => o.a[0])).toEqual([5]);
    expect(roomOf(out, 3)).toEqual(roomOf(doc, 3));
    expect(Math.min(...roomOf(out, 2).outline.map((p) => p[1]))).toBe(2);
    expect(homeRoomsOpenTo(out.floors[0]!, hall).map((r) => r.id)).toEqual([id(2)]);
  });

  it("steps the outline out where two rooms only partly run beside each other", () => {
    const doc = home(box(1, 0, 0, 3, 4), box(2, 3.2, 2, 6, 7));
    const out = kept(openBetweenRooms(doc, id(1), id(2)));
    const [one, two] = [roomOf(out, 1), roomOf(out, 2)];
    expect(one.outline.length + two.outline.length).toBe(10);
    expect(homeRoomsOpenTo(out.floors[0]!, one).map((r) => r.id)).toEqual([id(2)]);
    // Each keeps the wall of its own past the other.
    expect(one.walls.some((w) => w.a[0] === 3 && w.b[0] === 3 && segmentLength(w) === 2)).toBe(true);
    expect(two.walls.some((w) => w.a[0] === 3.2 && w.b[0] === 3.2 && segmentLength(w) === 3)).toBe(true);
  });

  it("the last wall of a room taken away does not bring them all back", () => {
    let doc = home(box(1, 0, 0, 3, 3));
    for (let i = 0; i < 4; i += 1) doc = kept(removeWall(doc, id(1), 0));
    expect(homeWallsOf(roomOf(doc, 1)).every((w) => segmentLength(w) < 0.02)).toBe(true);
  });

  it("a room with no walls grows none when its corner is dragged", () => {
    let doc = home(box(1, 0, 0, 3, 3));
    for (let i = 0; i < 4; i += 1) doc = kept(removeWall(doc, id(1), 0));
    doc = kept(moveCorner(doc, id(1), 0, [-1, -1]));
    doc = kept(moveCorner(doc, id(1), 0, [-0.5, 0.4]));
    expect(roomOf(doc, 1).outline[0]).toEqual([-0.5, 0.4]);
    expect(roomOf(doc, 1).walls).toEqual([{ a: [-0.5, 0.4], b: [-0.49, 0.4], t: 0.01 }]);
  });
});
