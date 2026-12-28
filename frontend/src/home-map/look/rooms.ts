// A room's shell in the 3D view, ported from the app's `HomeLookPlan.swift`:
// its floor, its walls with their skirting, tops and corners, a frame round
// every door and window, the doors standing open, and in a bedroom the curtains
// and the pictures over the bed. First as plain numbers (`lookRoomPlan`), which
// also say whether a room must be built again, then as shapes (`lookRoomShell`).
//
// Everything is in the plan's own space: x and z are the plan's x and y, y is
// up. A wall is two shapes: what steps down when it is in the way (`base`), and
// what hangs on it and then hides (`hung`).

import { type HomeDoorSwing, homeDoorSwingsOf, homeRoomsOpenTo } from "../geometry.js";
import type { HomeMapDecor, HomeMapFloor, HomeMapRoom, HomePoint } from "../model.js";
import { lookInside, type LookThing, lookBedOf } from "./furnish.js";
import { LookMesh, type LookPose, lookBall, lookBox, lookCurtain, lookFace, lookMove, lookPose, lookPost } from "./mesh.js";
import { LookPile, lookPicture } from "./pieces.js";
import { LOOK_CAP, type LookStyle, lookFinishOf, lookFloorPaint, lookTinted } from "./style.js";

/** A room with no height of its own stands this tall, in meters. */
export const LOOK_ROOM_HEIGHT = 2.4;
/** The slab under a floor, its edge seen from outside. */
const SLAB = 0.12;
const SKIRTING = 0.09;
/** How far a door stands open, 0 shut to 1 square to its wall. */
const REST_TURN = 0.86;

/** One wall as the 3D view stands it (`homeMapRoomWalls3D`): its middle line
 * from `ax, ay` along `ux, uy`, the way into its room, how thick, and its
 * holes. */
export interface LookWallLine {
  wall: number;
  ax: number;
  ay: number;
  len: number;
  ux: number;
  uy: number;
  nx: number;
  nz: number;
  thick: number;
  /** How thick the whole wall is, of which this is half on a shared line. */
  full: number;
  cuts: readonly { s0: number; s1: number; z0: number; z1: number; window: boolean; opening?: number }[];
}

export interface LookWallPlan {
  wall: number;
  /** The wall's own space: x along it, y up, z into the room, its zero at the
   * plan's `at`. */
  at: HomePoint;
  inward: HomePoint;
  /** Its ends, and as far as it goes on round a corner. */
  first: number;
  last: number;
  from: number;
  to: number;
  /** Its side in the room, which stops at the next wall's. */
  roomFrom: number;
  roomTo: number;
  thick: number;
  /** A room is behind it: another one, or its own for a wall that stands
   * inside the room. */
  inner: boolean;
  /** The rooms of its space: its own, and those with no wall between. */
  space: readonly string[];
  /** Its space is on both sides of it. */
  inSpace: boolean;
  /** The bed stands with its head to it. */
  head?: { at: number; wide: number };
  cuts: { s0: number; s1: number; z0: number; z1: number; window: boolean; opening?: number }[];
  /** The door leaves that hang on it: the hinge along it, how long and high,
   * and how far each is turned from the wall's own way. */
  leaves: { opening: number; at: number; wide: number; high: number; yaw: number }[];
}

export interface LookRoomPlan {
  height: number;
  curtains: boolean;
  walls: LookWallPlan[];
}

/** The outside walls so short that one alone is a post, as where a wall steps
 * in: each with the walls it meets at its ends. */
export function lookShortWalls(walls: readonly Pick<LookWallPlan, "at" | "inward" | "first" | "last" | "inner" | "space">[]): Map<number, number[]> {
  const ends = walls.map(({ at, inward, first, last }) => [first, last].map((x): HomePoint => [at[0] + inward[1] * x, at[1] - inward[0] * x]));
  const found = new Map<number, number[]>();
  walls.forEach((wall, i) => {
    if (wall.inner || wall.last - wall.first >= 1.2) return;
    const met = walls.flatMap((other, j) => {
      if (j === i || other.inner || !wall.space.includes(other.space[0]!) || Math.abs(other.inward[0] * wall.inward[0] + other.inward[1] * wall.inward[1]) >= 0.7) return [];
      return ends[i]!.some((p) => ends[j]!.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.2)) ? [j] : [];
    });
    if (met.length > 0) found.set(i, met);
  });
  return found;
}

const round = (v: number) => Math.round(v * 1e4) / 1e4;

/** The doors not to draw a leaf for, as `room id|opening`: a scan keeps a door
 * between two rooms in both. The one that stays is the one with a style, else
 * the one of the room with fewer doors, as a door opens into a room and not the
 * hall. */
export function lookTwiceDrawn(floor: Pick<HomeMapFloor, "rooms">): Set<string> {
  const doors = floor.rooms.flatMap((room) => {
    const own = room.openings.flatMap((door, index) => (door.kind === "door" ? [{ room, door, index }] : []));
    return own.map((d) => ({ ...d, rank: d.door.style === undefined ? own.length : 0, key: `${room.id}|${d.index}` }));
  });
  const near = (p: HomePoint, q: HomePoint) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= 0.15;
  const out = new Set<string>();
  for (const one of [...doors].sort((a, b) => a.rank - b.rank)) {
    if (out.has(one.key)) continue;
    for (const other of doors) {
      if (other.room === one.room) continue;
      const [a, b] = [one.door, other.door];
      if ((near(a.a, b.a) && near(a.b, b.b)) || (near(a.a, b.b) && near(a.b, b.a))) out.add(other.key);
    }
  }
  return out;
}

/** A leaf's turn about up, standing open. */
function leafYaw({ hinge, shut, open }: HomeDoorSwing): number {
  const from = -Math.atan2(shut[1] - hinge[1], shut[0] - hinge[0]), to = -Math.atan2(open[1] - hinge[1], open[0] - hinge[0]);
  let delta = to - from;
  if (delta > Math.PI) delta -= 2 * Math.PI;
  if (delta < -Math.PI) delta += 2 * Math.PI;
  return from + delta * REST_TURN;
}

/** `room` as it stands, its walls `lines` and those of every other room
 * `others`. */
export function lookRoomPlan(room: HomeMapRoom, floor: Pick<HomeMapFloor, "rooms">, lines: readonly LookWallLine[], others: readonly LookWallLine[], things: readonly LookThing[], twice: ReadonlySet<string>): LookRoomPlan {
  const height = room.height > 0 ? room.height : LOOK_ROOM_HEIGHT;
  const bed = lookBedOf(things)?.object;
  const open = [room];
  for (const one of open) for (const next of homeRoomsOpenTo(floor, one)) if (!open.includes(next)) open.push(next);
  const space = open.map((r) => r.id);
  const walls = lines.map((line): LookWallPlan & { off: number } => {
    const inward: HomePoint = [line.nx, line.nz];
    // The wall's own x runs so that x, up and inward are a right hand.
    const along: HomePoint = [inward[1], -inward[0]];
    const same = along[0] * line.ux + along[1] * line.uy > 0;
    const s = (v: number) => (same ? v : -v);
    const at: HomePoint = [line.ax, line.ay];
    const [first, last] = same ? [0, line.len] : [-line.len, 0];
    const spot = (x: number, z: number): HomePoint => [at[0] + along[0] * x + inward[0] * z, at[1] + along[1] * x + inward[1] * z];
    const { thick } = line, half = line.full / 2;
    // The corners of two walls meet full, not in a notch, and a wall goes on
    // to the next room's in one line with it.
    const past = (x: number, way: number) => {
      let gap = Number.POSITIVE_INFINITY;
      for (const other of others) {
        if (other.nx * inward[0] + other.nz * inward[1] <= 0.99) continue;
        if (Math.abs((other.ax - at[0]) * inward[0] + (other.ay - at[1]) * inward[1]) >= 0.2) continue;
        for (const d of [0, other.len]) {
          const g = ((other.ax + other.ux * d - at[0]) * along[0] + (other.ay + other.uy * d - at[1]) * along[1] - x) * way;
          if (g > -0.03 && g < 0.5) gap = Math.min(gap, g);
        }
      }
      return x + way * (gap === Number.POSITIVE_INFINITY ? half : Math.max(gap / 2, 0));
    };
    const turn = (x: number, way: number) => (lookInside(spot(x + way * 0.05, thick / 2 + 0.02), room.outline) ? half : -half);
    const middle = spot((first + last) / 2, -thick / 2 - 0.12);
    const behind = floor.rooms.filter((r) => lookInside(middle, r.outline));
    const cuts = line.cuts.map((c) => {
      const ends = [s(c.s0), s(c.s1)];
      return { ...c, s0: round(Math.min(...ends)), s1: round(Math.max(...ends)) };
    }).sort((a, b) => a.s0 - b.s0);
    const leaves = room.openings.flatMap((door, index) => {
      if (door.kind !== "door" || twice.has(`${room.id}|${index}`)) return [];
      return homeDoorSwingsOf(door, room).flatMap((swing) => {
        const h = swing.hinge, x = (h[0] - at[0]) * along[0] + (h[1] - at[1]) * along[1], off = (h[0] - at[0]) * inward[0] + (h[1] - at[1]) * inward[1];
        const opens = (swing.open[0] - h[0]) * inward[0] + (swing.open[1] - h[1]) * inward[1];
        const wide = Math.hypot(swing.shut[0] - h[0], swing.shut[1] - h[1]) - 0.05, high = Math.min(door.z1, height) - 0.03;
        if (Math.abs(off) >= 0.2 || x <= first - 0.1 || x >= last + 0.1 || opens <= 0 || wide <= 0.3 || high <= 1) return [];
        return [{ opening: index, at: round(x), wide: round(wide), high: round(high), yaw: round(leafYaw(swing) - Math.atan2(inward[0], inward[1])) }];
      });
    });
    return {
      wall: line.wall, at, inward, first, last, from: round(past(first, -1)), to: round(past(last, 1)), roomFrom: round(first - turn(first, -1)), roomTo: round(last + turn(last, 1)),
      thick, inner: behind.length > 0, space, inSpace: behind.some((r) => space.includes(r.id)), cuts, leaves, off: 0,
    };
  });
  if (bed !== undefined) {
    const yaw = (bed.turn * Math.PI) / 180, back: HomePoint = [-Math.sin(yaw), -Math.cos(yaw)];
    const head: HomePoint = [bed.c[0] + (back[0] * bed.size[1]) / 2, bed.c[1] + (back[1] * bed.size[1]) / 2];
    let best: { wall: LookWallPlan; d: number } | undefined;
    for (const wall of walls) {
      if (wall.inward[0] * back[0] + wall.inward[1] * back[1] >= -0.9) continue;
      const d = Math.abs((head[0] - wall.at[0]) * wall.inward[0] + (head[1] - wall.at[1]) * wall.inward[1]);
      if (best === undefined || d < best.d) best = { wall, d };
    }
    if (best !== undefined) {
      const { at, inward } = best.wall;
      best.wall.head = { at: round((bed.c[0] - at[0]) * inward[1] - (bed.c[1] - at[1]) * inward[0]), wide: bed.size[0] };
    }
  }
  return { height, curtains: bed !== undefined, walls: walls.map(({ off: _, ...wall }) => wall) };
}

export interface LookWallShell {
  plan: LookWallPlan;
  /** Where the wall's own space is in the plan's. */
  pose: LookPose;
  base: LookPile;
  hung: LookPile;
  /** The doors' leaves, by the opening each is of. */
  leaves: { opening: number; pile: LookPile }[];
  /** Each window's glass: its middle in the wall's space, and its size. */
  panes: { x: number; y: number; w: number; h: number }[];
}

export interface LookRoomShell {
  floor: LookPile;
  walls: LookWallShell[];
}

const wallPose = ([x, z]: HomePoint, [ix, iz]: HomePoint): LookPose => ({ r: [iz, 0, -ix, 0, 1, 0, ix, 0, iz], t: [x, 0, z] });

/** A flat floor of triangles over the plan. */
function ground(triangles: readonly (readonly HomePoint[])[]): LookMesh {
  const mesh = new LookMesh();
  for (const [a, b, c] of triangles as readonly (readonly [HomePoint, HomePoint, HomePoint])[]) {
    const at = mesh.count, up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
    for (const [x, z] of [a, b, c]) mesh.point(x, 0, z, 0, 1, 0);
    mesh.i.push(at, ...(up ? [at + 1, at + 2] : [at + 2, at + 1]));
  }
  return mesh.laid();
}

/** The shapes of a room as planned: `triangles` are its floor's, less the holes
 * for stairs. */
export function lookRoomShell(room: HomeMapRoom, { height, curtains, walls }: LookRoomPlan, triangles: readonly (readonly HomePoint[])[], style: LookStyle, decor: HomeMapDecor | undefined): LookRoomShell {
  const floor = new LookPile();
  const floorPaint = lookFloorPaint(lookFinishOf(room, decor), room.floorColor, style);
  floor.flat(ground(triangles), floorPaint);
  // The slab's edge, seen from outside.
  room.outline.forEach((a, i) => {
    let [p, q] = [a, room.outline[(i + 1) % room.outline.length]!];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l <= 0.02) return;
    if (lookInside([(p[0] + q[0]) / 2 + ((q[1] - p[1]) / l) * 0.03, (p[1] + q[1]) / 2 + ((p[0] - q[0]) / l) * 0.03], room.outline)) [p, q] = [q, p];
    floor.flat(lookFace([q[0], -SLAB, q[1]], [p[0] - q[0], 0, p[1] - q[1]], [0, SLAB, 0]), LOOK_CAP);
  });
  const trim = style.trimPaint, plain = lookTinted(style.wallPaint, room.wallColor);
  const shells = walls.map((plan): LookWallShell => {
    const { thick, cuts, first, last, inner } = plan, pose = wallPose(plan.at, plan.inward), z = thick / 2;
    const face = plan.head !== undefined && room.wallColor === undefined ? style.accentPaint : plain;
    const base = new LookPile(), hung = new LookPile(), panes: LookWallShell["panes"] = [];
    const block = (a: number, b: number, y0: number, y1: number) => {
      const s0 = Math.abs(a - first) < 0.01 ? plan.from : a, s1 = Math.abs(b - last) < 0.01 ? plan.to : b, w = s1 - s0, h = y1 - y0;
      if (w < 0.005 || h < 0.005) return;
      base.add(lookFace([s0, y0, z], [w, 0, 0], [0, h, 0]), face);
      base.add(lookFace([s1, y0, -z], [-w, 0, 0], [0, h, 0]), plain);
      base.add(lookFace([s0, y1, z], [w, 0, 0], [0, 0, -thick]), y1 > height - 0.02 ? LOOK_CAP : trim);
      if (y0 > 0.02) base.add(lookFace([s0, y0, -z], [w, 0, 0], [0, 0, thick]), trim);
      base.add(lookFace([s1, y0, z], [0, 0, -thick], [0, h, 0]), plain);
      base.add(lookFace([s0, y0, -z], [0, 0, thick], [0, h, 0]), plain);
      if (y0 >= 0.02 || y1 <= 0.3) return;
      const b0 = s0 === plan.from ? plan.roomFrom : s0, b1 = s1 === plan.to ? plan.roomTo : s1;
      if (b1 - b0 <= 0.05) return;
      const skirting = new LookPile();
      skirting.flat(lookFace([b0, 0, z + 0.013], [b1 - b0, 0, 0], [0, SKIRTING, 0]), trim);
      skirting.flat(lookFace([b0, SKIRTING, z + 0.013], [b1 - b0, 0, 0], [0, 0, -0.013]), trim);
      floor.join(skirting, pose);
    };
    let s = first;
    for (const c of cuts) {
      block(s, c.s0, 0, height);
      block(c.s0, c.s1, 0, c.z0);
      block(c.s0, c.s1, c.z1, height);
      s = Math.max(s, c.s1);
      const w = c.s1 - c.s0, h = c.z1 - c.z0, x = (c.s0 + c.s1) / 2;
      if (c.window) {
        if (w <= 0.1 || h <= 0.1) continue;
        panes.push({ x, y: (c.z0 + c.z1) / 2, w, h });
        const deep = thick + 0.02;
        for (const [fw, fh, fx, fy] of [[w + 0.1, 0.055, x, c.z0], [w + 0.1, 0.055, x, c.z1], [0.055, h, c.s0, c.z0 + h / 2], [0.055, h, c.s1, c.z0 + h / 2], [0.03, h, x, c.z0 + h / 2]] as const) hung.add(lookBox(fw, fh, deep, 0.008), trim, fx, fy, 0);
        hung.add(lookBox(w + 0.2, 0.035, 0.13, 0.01), trim, x, c.z0 - 0.03, z + 0.05);
        if (!curtains || inner || h <= 0.5) continue;
        // Curtains to the floor, on a rod, where there is room for both.
        const rod = c.z1 + 0.17, sides = [-1, 1].map((side) => x + side * (w / 2 + 0.2));
        if (rod > height || sides[0]! - 0.24 <= first || sides[1]! + 0.24 >= last) continue;
        hung.add(lookPost(0.013, w + 1, 0.013, 12), style.metalPaint, x, rod, z + 0.13, [0, 0, Math.PI / 2]);
        sides.forEach((at, i) => hung.add(lookCurtain(0.42, rod - 0.03, i === 0 ? -1 : 1), style.curtainPaint, at, rod - 0.01, z + 0.13));
        continue;
      }
      if (c.z0 >= 0.02) continue;
      // The floor goes on under a door, over the gap between two rooms.
      const sill = new LookPile();
      sill.flat(lookFace([c.s0, 0.002, z + 0.01], [w, 0, 0], [0, 0, -thick - 0.01]), floorPaint);
      floor.join(sill, pose);
      if (w > 0.4 && c.z1 < height - 0.02) {
        for (const at of [c.s0, c.s1]) hung.add(lookBox(0.07, c.z1, thick + 0.03, 0.008), trim, at, c.z1 / 2, 0);
        hung.add(lookBox(w + 0.14, 0.07, thick + 0.03, 0.008), trim, x, c.z1 + 0.01, 0);
      }
    }
    block(s, last, 0, height);
    if (plan.head !== undefined) {
      const { at, wide } = plan.head;
      const clear = (x: number) => !cuts.some((c) => c.s0 < x + 0.27 && c.s1 > x - 0.27 && c.z1 > 1.28) && x - 0.27 > first && x + 0.27 < last;
      const spots = wide > 1.2 ? [[at - 0.36, false], [at + 0.36, true]] as const : [[at, true]] as const;
      if (height > 2 && spots.every(([x]) => clear(x))) for (const [x, sun] of spots) hung.join(lookPicture(0.5, 0.64, style, sun), lookMove(x, 1.62, z));
    }
    const leaves = plan.leaves.map((leaf) => {
      const pile = new LookPile();
      pile.join(door(leaf.wide, leaf.high, style), lookPose(leaf.at, 0, 0, [0, leaf.yaw, 0]));
      return { opening: leaf.opening, pile };
    });
    return { plan, pose, base, hung, leaves, panes };
  });
  return { floor, walls: shells };
}

/** A door's leaf from its hinge along x: two panels a side, and a knob. */
function door(l: number, h: number, style: LookStyle): LookPile {
  const pile = new LookPile(), x = l / 2 + 0.03;
  pile.add(lookBox(l, h, 0.038, 0.006), style.trimPaint, x, h / 2 + 0.01, 0);
  for (const side of [-1, 1]) {
    for (const [y, tall] of [[0.27, 0.35], [0.71, 0.4]] as const) pile.add(lookBox(l - 0.22, h * tall, 0.012, 0.004), style.trimPaint, x, h * y + 0.01, side * 0.02);
    pile.add(lookBall(0.026, 14), style.metalPaint, l - 0.04, 1, side * 0.05);
  }
  return pile;
}
