// How a room's things stand in the 3D view: which piece each one is and the
// small corrections a scan needs (`LookBuilder.furnish` in the app): a basin on
// its washstand, a chair turned to its table, a machine with its door to the
// room. Nothing here changes the map; a thing with no piece of the look's own is
// left out and keeps its catalog model.

import type { HomeMapObject, HomeMapRoom } from "../model.js";
import { type LookPiece, type LookPieceOptions, type LookSize, LOOK_MACHINES, lookPieceOf } from "./pieces.js";

type P2 = readonly [number, number];

/** One thing as its piece: what it is built from and where it stands, its
 * foot's middle, x and z the plan's x and y. */
export interface LookStanding {
  piece: LookPiece;
  /** Width, height, depth. */
  size: LookSize;
  options: LookPieceOptions;
  at: readonly [number, number, number];
  /** Its turn about up, in radians. */
  yaw: number;
}

/** A thing of a room to stand, by its place in the room's list. */
export interface LookThing {
  index: number;
  object: HomeMapObject;
  /** The catalog piece it draws as (`homeMapPieceOf`). */
  model: string | undefined;
}

/** A box on the floor: its middle, half its size, and its turn. */
interface Foot {
  at: P2;
  half: P2;
  yaw: number;
}

const axes = ({ yaw }: Foot): [P2, P2] => [[Math.cos(yaw), -Math.sin(yaw)], [Math.sin(yaw), Math.cos(yaw)]];

function corners(f: Foot): P2[] {
  const [x, z] = axes(f);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [f.at[0] + x[0] * f.half[0] * i! + z[0] * f.half[1] * j!, f.at[1] + x[1] * f.half[0] * i! + z[1] * f.half[1] * j!]);
}

function meets(a: Foot, b: Foot, gap: number): boolean {
  for (const [one, other] of [[a, b], [b, a]] as const) {
    const [x, z] = axes(one), points = corners(other);
    for (const [axis, half] of [[x, one.half[0]], [z, one.half[1]]] as const) {
      const s = points.map((p) => (p[0] - one.at[0]) * axis[0] + (p[1] - one.at[1]) * axis[1]);
      if (Math.min(...s) > half + gap || Math.max(...s) < -half - gap) return false;
    }
  }
  return true;
}

export function lookInside([x, y]: P2, ring: readonly P2[]): boolean {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!, b = ring[j]!;
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd;
  }
  return odd;
}

/** A thing's box as a shape is built: never flat, width, height, depth. */
const sizeOf = ({ size: [w, d, h] }: HomeMapObject): LookSize => [Math.max(w, 0.01), Math.max(h, 0.01), Math.max(d, 0.01)];
const yawOf = ({ turn }: HomeMapObject) => (turn * Math.PI) / 180;
const footOf = (o: HomeMapObject): Foot => ({ at: o.c, half: [o.size[0] / 2, o.size[1] / 2], yaw: yawOf(o) });

/** The bed of a room with one, the first the room lists. */
export function lookBedOf(things: readonly LookThing[]): LookThing | undefined {
  return things.find(({ object, model }) => lookPieceOf(object.kind, model, sizeOf(object)) === "bed");
}

/** A room's things as their pieces, by their place in the room's list. */
export function lookFurnished(room: Pick<HomeMapRoom, "outline">, things: readonly LookThing[]): Map<number, LookStanding> {
  const out = new Map<number, LookStanding>();
  const known = things.map((t) => ({ ...t, piece: lookPieceOf(t.object.kind, t.model, sizeOf(t.object)), foot: footOf(t.object) }));
  const beds = known.filter((t) => t.piece === "bed"), vanities = known.filter((t) => t.piece === "vanity");
  const laptops = known.filter((t) => t.model === "laptop"), tables = known.filter((t) => t.object.kind === "table"), seats = known.filter((t) => t.object.kind === "chair");
  // A scan gives a washstand's cupboard and the basins in it each a box.
  const holds = (thing: (typeof known)[number], other: (typeof known)[number]) => meets({ at: thing.object.c, half: [0.02, 0.02], yaw: 0 }, other.foot, 0);
  const isIn = (sink: (typeof known)[number], vanity: (typeof known)[number]) => sink.object.kind === "sink" && holds(sink, vanity);
  // A kitchen's sink is a box in its counter, and the hob a thin one on the
  // oven: each is a part of what it is in.
  const counters = known.filter((t) => t.piece === "counter" || t.piece === "counterDrawers");
  const counterOf = (thing: (typeof known)[number]) => counters.find((c) => c !== thing && holds(thing, c));
  const isHob = (t: (typeof known)[number]) => t.object.kind === "stove" && t.object.size[2] < 0.2 && (t.object.lift ?? 0) > 0.5;
  const ovens = known.filter((t) => (t.object.kind === "oven" || t.object.kind === "stove") && !isHob(t) && (t.object.lift ?? 0) < 0.2);
  const isPart = (t: (typeof known)[number]) => t.object.hidden !== true && t.object.device === undefined;
  for (const thing of known) {
    const { object, model, foot, index } = thing;
    let piece = lookPieceOf(object.kind, model, sizeOf(object), beds.some((bed) => meets(bed.foot, foot, 0.35)));
    if (piece === undefined) continue;
    const size: [number, number, number] = [...sizeOf(object)];
    const options: LookPieceOptions = { model, fabric: object.fabric, wood: object.wood };
    let y = Math.max(object.lift ?? 0, 0), yaw = foot.yaw, before = 0;
    if (isPart(thing) && ((object.kind === "sink" && y > 0.2 && counterOf(thing) !== undefined) || (isHob(thing) && ovens.some((o) => holds(thing, o))))) {
      out.set(index, { piece: "nothing", size, options, at: [object.c[0], y, object.c[1]], yaw });
      continue;
    }
    const vanity = object.kind === "sink" ? vanities.find((v) => isIn(thing, v)) : undefined;
    if (vanity !== undefined) {
      piece = "basin";
      y = Math.max(vanity.object.lift ?? 0, 0) + vanity.object.size[2];
      yaw = vanity.foot.yaw;
    } else if (piece === "vanity") {
      options.basins = known.some((s) => isIn(s, thing)) ? 0 : size[0] > 1.3 ? 2 : 1;
    } else if ((piece === "washstand" || piece === "counterSink") && y > 0.2) {
      // A basin alone, its box hung where its bowl is.
      y += size[1] - 0.1;
      piece = "basin";
    }
    if (piece === "counter" || piece === "counterDrawers") {
      const bowl = known.find((s) => isPart(s) && (s.object.lift ?? 0) > 0.2 && s.object.kind === "sink" && counterOf(s) === thing);
      if (bowl !== undefined) options.bowl = [(bowl.object.c[0] - object.c[0]) * Math.cos(yaw) - (bowl.object.c[1] - object.c[1]) * Math.sin(yaw), bowl.object.size[0]];
    }
    if (ovens.includes(thing)) {
      const hob = known.find((h) => isPart(h) && isHob(h) && holds(h, thing)), counter = counterOf(thing);
      if (hob !== undefined) size[1] = Math.max(size[1], hob.object.lift! + hob.object.size[2]);
      // Its door stands before the cupboards' own, and its top over theirs.
      if (counter !== undefined) {
        before = 0.03;
        size[1] = Math.max(size[1], (counter.object.lift ?? 0) + counter.object.size[2] + 0.004);
      }
    }
    // A scan takes a nightstand and its lamp as one tall box.
    if (piece === "nightstand" && beds[0] !== undefined) size[1] = Math.min(size[1], Math.max(0.48, Math.min(beds[0].object.size[2] - 0.06, 0.58)));
    if (piece === "desk") options.bare = laptops.some((l) => meets(l.foot, foot, 0));
    // A scan can take a seat's or a desk's back for its front. A seat at a
    // table faces it, and a desk's front is where its chair is.
    const front: P2 = [Math.sin(yaw), Math.cos(yaw)], [x, z] = object.c;
    const behind = (o: HomeMapObject | undefined) => o !== undefined && front[0] * (o.c[0] - x) + front[1] * (o.c[1] - z) < 0;
    if (piece === "chair" || piece === "deskChair" || piece === "stool") {
      if (behind(tables.find((t) => meets(t.foot, foot, 0.12))?.object)) yaw += Math.PI;
    } else if (piece === "desk") {
      if (behind(seats.find((s) => meets(s.foot, foot, 0.3))?.object)) yaw += Math.PI;
    } else if (LOOK_MACHINES.has(piece) && room.outline.length >= 3) {
      // Nor does a machine stand with its door to the wall.
      const reach = size[2] / 2 + 0.3;
      const at = (way: number): P2 => [x + front[0] * reach * way, z + front[1] * reach * way];
      if (!lookInside(at(1), room.outline) && lookInside(at(-1), room.outline)) yaw += Math.PI;
    }
    out.set(index, { piece, size, options, at: [x + Math.sin(yaw) * before, y, z + Math.cos(yaw) * before], yaw });
  }
  return out;
}
