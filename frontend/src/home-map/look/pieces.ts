// The furniture and the machines of the 3D view, ported from the app's
// `HomeLookFurniture.swift`, `HomeLookPieces.swift` and the bodies in
// `HomeLookMachines.swift`, so a thing here is the thing on the iPhone
// (`test/home-map-look.test.ts` holds the two together). Each piece fills the
// box the map gives it: its width (x), height (y) and depth (z), its foot at
// y 0 and its front towards +z.
//
// Which piece a thing is comes from its catalog model (`lookPieceOf`); one
// with none keeps the catalog's own shape, painted in the home's colours
// (`scene3d.ts`). The app's machines run while their device does; here their
// doors are always shut.

import type { HomeMapObject } from "../model.js";
import { type LookMesh, type LookPose, type V2, type V3, LOOK_STILL, lookBall, lookBoth, lookBox, lookDrape, lookFace, lookLoop, lookMove, lookOval, lookPose, lookPost, lookPuff, lookRing, lookSkin, lookTurned, LookMesh as Mesh } from "./mesh.js";
import { type LookPaint, type LookStyle, LOOK_BLACK, LOOK_CHROME, LOOK_WHITE, lookCloth, lookColour, lookPlain, lookTinted } from "./style.js";

export interface LookItem {
  mesh: LookMesh;
  paint: LookPaint;
  casts: boolean;
}

/** Shapes with their paint, on the way into a scene. */
export class LookPile {
  readonly items: LookItem[] = [];

  add(mesh: LookMesh, paint: LookPaint, x = 0, y = 0, z = 0, turn?: V3, casts = true): void {
    this.items.push({ mesh: mesh.placed(lookPose(x, y, z, turn)), paint, casts });
  }

  /** `add` for a shape that casts no shadow: too flat or too small to. */
  flat(mesh: LookMesh, paint: LookPaint, x = 0, y = 0, z = 0, turn?: V3): void {
    this.add(mesh, paint, x, y, z, turn, false);
  }

  at(mesh: LookMesh, paint: LookPaint, pose: LookPose): void {
    this.items.push({ mesh: mesh.placed(pose), paint, casts: true });
  }

  join(other: LookPile, pose: LookPose = LOOK_STILL): void {
    for (const item of other.items) this.items.push({ ...item, mesh: item.mesh.placed(pose) });
  }
}

/** Width, height and depth: a shape's own axes, not the map's order. */
export type LookSize = V3;

const HALF = Math.PI / 2;
const SIDES = [-1, 1] as const;
const FRONT: V3 = [HALF, 0, 0];
const GLASS = lookPlain("#17191d", 0.12);
const SCREEN = lookPlain("#0d0f13", 0.12);
/** Brushed steel: with more metal in it, it would only mirror the dark. */
const STEEL = lookPlain("#d3d6d8", 0.36, 0.18);

/** `from` and up, `count` of them side by side round 0, `each` wide. */
const across = (count: number, each: number) => Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * each);
const lots = (least: number, value: number) => Math.max(least, Math.round(value));

// ── which piece ──────────────────────────────────────────────────────────

export type LookPiece =
  | "bed" | "nightstand" | "dresser" | "rug" | "tableLamp" | "floorLamp"
  | "sofa" | "ottoman" | "table" | "roundTable" | "coffeeTable" | "desk" | "deskChair" | "chair" | "stool" | "bench"
  | "lowCabinet" | "wardrobe" | "shelf" | "speaker" | "television" | "monitor" | "laptop"
  | "bath" | "toilet" | "vanity" | "basin" | "washstand" | "mirror"
  | "counter" | "counterDrawers" | "counterSink" | "upper" | "fridge" | "bar"
  | "chaise" | "cornerSofa" | "cornerDesk" | "bin" | "shower"
  | "nothing" | "stove" | "hob" | "dishwasher" | "washer" | "dryer" | "laundryTower" | "microwave" | "hood" | "coffeeMachine";

const BY_MODEL: Readonly<Record<string, LookPiece>> = {
  bedDouble: "bed", bedSingle: "bed", cabinetBed: "nightstand", cabinetBedDrawer: "nightstand", cabinetBedDrawerTable: "nightstand", sideTableDrawers: "dresser",
  rugRectangle: "rug", rugRounded: "rug", rugSquare: "rug", rugDoormat: "rug", lampRoundTable: "tableLamp", lampSquareTable: "tableLamp", lampRoundFloor: "floorLamp", lampSquareFloor: "floorLamp",
  loungeSofa: "sofa", loungeDesignSofa: "sofa", loungeChair: "sofa", loungeDesignChair: "sofa", loungeChairRelax: "sofa", loungeSofaLong: "chaise", loungeSofaCorner: "cornerSofa", loungeDesignSofaCorner: "cornerSofa",
  deskCorner: "cornerDesk", trashcan: "bin", shower: "shower", showerRound: "shower", kitchenStove: "stove", kitchenStoveElectric: "hob", washer: "washer", dryer: "dryer", washerDryerStacked: "laundryTower",
  kitchenMicrowave: "microwave", kitchenCoffeeMachine: "coffeeMachine", hoodModern: "hood", hoodLarge: "hood", kitchenBar: "bar", kitchenBarEnd: "bar", kitchenCabinetCornerInner: "bar", kitchenCabinetCornerRound: "bar",
  loungeSofaOttoman: "ottoman", tableCoffee: "coffeeTable", tableCoffeeGlass: "coffeeTable", tableCoffeeSquare: "coffeeTable", tableCoffeeGlassSquare: "coffeeTable",
  table: "table", tableCloth: "table", tableGlass: "table", tableCross: "table", tableCrossCloth: "table", sideTable: "table", tableRound: "roundTable", desk: "desk", chairDesk: "deskChair",
  chair: "chair", chairCushion: "chair", chairModernCushion: "chair", chairModernFrameCushion: "chair", chairRounded: "chair", stoolBar: "stool", stoolBarSquare: "stool", bench: "bench", benchCushion: "bench", benchCushionLow: "bench",
  cabinetTelevision: "lowCabinet", cabinetTelevisionDoors: "lowCabinet", bookcaseClosed: "wardrobe", bookcaseClosedDoors: "wardrobe", bookcaseClosedWide: "wardrobe", bookcaseOpen: "shelf", bookcaseOpenLow: "shelf",
  speaker: "speaker", speakerSmall: "speaker", televisionModern: "television", computerScreen: "monitor", laptop: "laptop", bathtub: "bath", toilet: "toilet", toiletSquare: "toilet",
  bathroomCabinetDrawer: "vanity", bathroomCabinet: "vanity", bathroomSink: "washstand", bathroomSinkSquare: "washstand", bathroomMirror: "mirror",
  kitchenCabinet: "counter", kitchenCabinetDrawer: "counterDrawers", kitchenSink: "counterSink", kitchenCabinetUpper: "upper", kitchenCabinetUpperDouble: "upper", kitchenCabinetUpperLow: "upper",
  kitchenFridge: "fridge", kitchenFridgeLarge: "fridge", kitchenFridgeSmall: "fridge", kitchenFridgeBuiltIn: "fridge",
};

/** The piece a thing is drawn as, undefined for one that keeps the catalog's
 * own shape. `model` is the catalog piece it draws as (`homeMapPieceOf`), so a
 * thing the map names no model for is what its kind says; `byBed` is whether it
 * stands beside a bed. A plain cupboard is what its size says it is. */
export function lookPieceOf(kind: string, model: string | undefined, size: LookSize, byBed = false): LookPiece | undefined {
  const [w, h] = size;
  if (kind === "storage" && (model === undefined || model === "bookcaseClosed" || model === "bookcaseClosedWide")) {
    if (w < 0.8 && h < 1 && byBed) return "nightstand";
    if (w >= 0.8 && h < 1.25) return "dresser";
  }
  const piece = model !== undefined && Object.hasOwn(BY_MODEL, model) ? BY_MODEL[model] : undefined;
  if (piece === "table" && h < 0.5) return "coffeeTable";
  return piece === "counter" && kind === "dishwasher" ? "dishwasher" : piece;
}

/** The pieces that open to the front, and so never stand with it to a wall. */
export const LOOK_MACHINES: ReadonlySet<LookPiece> = new Set<LookPiece>(["washer", "dryer", "laundryTower", "dishwasher", "stove", "hob", "fridge", "coffeeMachine"]);

export interface LookPieceOptions extends Pick<HomeMapObject, "model" | "fabric" | "wood"> {
  /** How many basins a vanity has of its own. */
  basins?: number;
  /** A desk with nothing on it: a laptop is. */
  bare?: boolean;
  /** The sink a counter has: how far along it from its middle, and how wide. */
  bowl?: readonly [number, number];
}

export function lookPile(piece: LookPiece, size: LookSize, style: LookStyle, { model, fabric, wood, basins = 1, bare = false, bowl }: LookPieceOptions = {}): LookPile {
  const wooden = lookTinted(style.woodPaint, wood), cloth = lookTinted(style.seatPaint, fabric);
  switch (piece) {
    // A part of the piece it is in.
    case "nothing": return new LookPile();
    case "bed": return bed(size, style, lookTinted(style.framePaint, wood), lookTinted(style.throwPaint, fabric));
    case "nightstand": return cabinet(size, wooden, style.metalPaint, 1, 2);
    case "dresser": return cabinet(size, wooden, style.metalPaint, lots(1, size[0] / 0.75), lots(2, size[1] / 0.29));
    case "rug": return rug(size, style, fabric);
    case "tableLamp": return tableLamp(size[1], style, fabric);
    case "floorLamp": return floorLamp(size[1], style, fabric);
    case "sofa": return sofa(size, style, cloth, wooden);
    case "ottoman": return ottoman(size, cloth, wooden);
    case "table": case "roundTable": case "coffeeTable": {
      const glass = model?.includes("Glass") === true;
      return table(size, glass ? style.counterPaint : wooden, glass ? style.metalPaint : wooden, piece === "roundTable", piece === "coffeeTable" && !glass);
    }
    case "desk": return desk(size, style, wooden, bare);
    case "deskChair": return deskChair(size, style, fabric === undefined ? style.softBlack : cloth);
    case "chair": return chair(size, wooden, cloth);
    case "stool": return stool(size, wooden, cloth, size[1] > 0.95);
    case "bench": return bench(size, wooden, cloth);
    case "lowCabinet": return cabinet(size, wooden, style.metalPaint, lots(2, size[0] / 0.6), 1);
    case "wardrobe": return wardrobe(size, style, wooden);
    case "shelf": return shelf(size, style, wooden);
    case "speaker": return speaker(size, style);
    case "television": return television(size, style);
    case "monitor": return monitor(size, style);
    case "laptop": return laptop(size);
    case "bath": return bath(size, style);
    case "toilet": return toilet(size);
    case "vanity": return vanity(size, style, wooden, basins);
    case "basin": return basin(size, style);
    case "washstand": return washstand(size);
    case "mirror": return mirror(size, style);
    case "counter": return counter(size, style, wood, false, bowl);
    case "counterDrawers": return counter(size, style, wood, true, bowl);
    case "counterSink": return counter(size, style, wood, false, [0, 0.56]);
    case "upper": return upper(size, style, wood);
    case "fridge": return fridge(size);
    case "bar": return bar(size, style, wood);
    case "chaise": return longSofa(size, style, cloth, wooden, false);
    case "cornerSofa": return longSofa(size, style, cloth, wooden, true);
    case "cornerDesk": return cornerDesk(size, style, wooden);
    case "bin": return bin(size);
    case "shower": return shower(size, style);
    case "stove": return stove(size, true);
    case "hob": return stove(size, false);
    case "dishwasher": return dishwasher(size, style);
    case "washer": case "dryer": return laundry(size, piece === "dryer");
    case "laundryTower": {
      const pile = new LookPile(), one: LookSize = [size[0], size[1] / 2 - 0.004, size[2]];
      pile.join(laundry(one, false));
      pile.join(laundry(one, true), lookMove(0, size[1] / 2 + 0.004, 0));
      return pile;
    }
    case "microwave": return microwave(size);
    case "hood": return hood(size);
    case "coffeeMachine": return coffeeMachine(size, style);
  }
}

// ── bedroom ──────────────────────────────────────────────────────────────

function bed([sx, sy, sz]: LookSize, style: LookStyle, frame: LookPaint, blanket: LookPaint): LookPile {
  // The headboard stands inside the map's box; the mattress takes the rest.
  const board = 0.13, w = sx - 0.06, l = sz - board - 0.02, h = l / 2;
  const top = Math.max(0.42, Math.min(sy - 0.03, 0.75)), lift = top - 0.585;
  const bedding = style.beddingPaint, pillow = style.pillowPaint;
  const parts = new LookPile();
  parts.add(lookBox(w + 0.05, 0.22, l + 0.03, 0.04), frame, 0, 0.22 + lift / 2, 0);
  for (const x of SIDES) for (const z of SIDES) parts.add(lookPost(0.025, 0.12, 0.018, 12), style.woodPaint, x * (w / 2 - 0.06), 0.06, z * (h - 0.1));
  // The headboard: soft panels before a board.
  const panels = lots(3, w / 0.33), each = (w + 0.06) / panels;
  const panel = lookPuff(each - 0.008, 0.13, 0.84, { full: 0.35, fold: 0 });
  for (const x of across(panels, each)) parts.add(panel, frame, x, 0.72 + lift, -h - 0.035, FRONT);
  parts.add(lookBox(w + 0.08, 1 + lift, 0.05, 0.02), frame, 0, (1 + lift) / 2 + 0.12, -h - 0.095);
  parts.add(lookBox(w, 0.24, l - 0.03, 0.07), pillow, 0, 0.44 + lift, 0);
  // The blanket over the lower part, its top turned back, and a throw.
  parts.add(lookDrape(w + 0.02, l * 0.68, 0.25), bedding, 0, top, l * 0.155);
  parts.add(lookBox(w + 0.03, 0.055, 0.34, 0.026), bedding, 0, top + 0.02, -l * 0.2);
  parts.add(lookDrape(w + 0.05, 0.5, 0.29, { foot: false, swell: 0.008 }), blanket, 0, top + 0.03, l * 0.31);
  for (const side of w > 1.2 ? SIDES : [0]) {
    const off = side * w * 0.242;
    parts.add(lookPuff(0.68, 0.2, 0.46, { full: 0.72 }), pillow, off, top + 0.095, -h + 0.27, [0.5, side * 0.03, 0]);
    parts.add(lookPuff(0.6, 0.17, 0.4, { full: 0.72 }), bedding, off * 0.96, top + 0.115, -h + 0.43, [0.62, -side * 0.05, 0]);
  }
  parts.add(lookPuff(0.42, 0.16, 0.32, { full: 0.75 }), blanket, 0.03, top + 0.125, -h + 0.6, [0.72, 0.12, 0]);
  const pile = new LookPile();
  pile.join(parts, lookMove(0, 0, board / 2));
  return pile;
}

/** A chest on short legs with `columns` by `rows` drawers in its front. */
function cabinet([w, h, sz]: LookSize, wood: LookPaint, metal: LookPaint, columns: number, rows: number): LookPile {
  const pile = new LookPile();
  const d = sz - 0.03, leg = Math.min(0.13, h * 0.24);
  for (const x of SIDES) for (const z of SIDES) pile.add(lookPost(0.018, leg, 0.012, 12), metal, x * (w / 2 - 0.05), leg / 2, z * (d / 2 - 0.05) - 0.015);
  pile.add(lookBox(w, h - leg, d, 0.016), wood, 0, (h + leg) / 2, -0.015);
  const gap = 0.012, wide = (w - 0.045) / columns, tall = (h - leg - 0.05) / rows;
  for (const x of across(columns, wide)) for (let r = 0; r < rows; r++) {
    const y = leg + 0.025 + (r + 0.5) * tall;
    pile.add(lookBox(wide - gap, tall - gap, 0.022, 0.006), wood, x, y, d / 2 - 0.009);
    pile.add(lookBox(Math.min(0.16, wide * 0.3), 0.014, 0.022, 0.006), metal, x, y + tall * 0.2, d / 2 + 0.013);
  }
  return pile;
}

function rug([w, , d]: LookSize, style: LookStyle, fabric: string | undefined): LookPile {
  const pile = new LookPile();
  pile.flat(lookBox(w, 0.02, d, 0.009), lookTinted(style.rugPaint, fabric), 0, 0.011, 0);
  pile.flat(lookBox(w - 0.16, 0.022, d - 0.16, 0.009), lookTinted(style.rugInnerPaint, fabric), 0, 0.0125, 0);
  return pile;
}

// ── lamps ────────────────────────────────────────────────────────────────

const shade = (top: number, foot: number, h: number) => lookTurned([[foot, -h / 2], [(foot + top) / 2, 0], [top, h / 2]], 32);
/** The cloth of a lampshade, which shines while the lamp's light is on. */
export const LOOK_SHADE: LookPaint = { tint: lookColour("#f8ecd6"), texture: "linen", rough: 0.95, metal: 0, bump: 0.3, repeats: 4, glow: 1 };

function tableLamp(h: number, style: LookStyle, fabric: string | undefined): LookPile {
  const pile = new LookPile(), k = h / 0.465;
  const line: V2[] = [[0, 0], [0.07, 0], [0.085, 0.03], [0.09, 0.09], [0.07, 0.15], [0.03, 0.19], [0.018, 0.22]];
  pile.add(lookTurned(line.map(([x, y]): V2 => [x * k, y * k])), style.potteryPaint);
  pile.add(lookPost(0.008 * k, 0.1 * k, 0.008 * k, 8), style.metalPaint, 0, 0.26 * k, 0);
  pile.flat(shade(0.1 * k, 0.15 * k, 0.19 * k), lookTinted(LOOK_SHADE, fabric), 0, 0.37 * k, 0);
  return pile;
}

function floorLamp(h: number, style: LookStyle, fabric: string | undefined): LookPile {
  const pile = new LookPile(), k = h / 1.61;
  pile.add(lookPost(0.14, 0.025, 0.14, 32), style.metalPaint, 0, 0.013, 0);
  pile.add(lookPost(0.011, 1.36 * k, 0.011, 12), style.metalPaint, 0, 0.7 * k, 0);
  pile.flat(shade(0.15, 0.21, 0.28 * k), lookTinted(LOOK_SHADE, fabric), 0, 1.47 * k, 0);
  return pile;
}

// ── what hangs on a wall or stands on a shelf ────────────────────────────

const VASE: readonly V2[] = [[0, 0], [0.2, 0], [0.3, 0.14], [0.36, 0.4], [0.32, 0.64], [0.19, 0.8], [0.17, 0.88], [0.22, 1], [0.19, 0.99], [0.14, 0.88], [0.16, 0.7]];

function vase(h: number, style: LookStyle): LookPile {
  const pile = new LookPile();
  pile.add(lookTurned(VASE.map(([x, y]): V2 => [x * h, y * h])), style.potteryPaint);
  return pile;
}

/** A picture in a frame, its back at z 0: plain shapes in the home's own
 * colours, `sun` a circle over a hill or else two hills. */
export function lookPicture(w: number, h: number, style: LookStyle, sun: boolean): LookPile {
  const pile = new LookPile(), iw = w - 0.05, ih = h - 0.05, c = style.colours;
  pile.add(lookBox(w, h, 0.025, 0.006), style.woodPaint, 0, 0, 0.0125);
  pile.flat(lookFace([-iw / 2, -ih / 2, 0.0265], [iw, 0, 0], [0, ih, 0]), lookPlain("#f6efe1", 0.6));
  /** `shape` from the picture's lower left, 0 to 1 both ways. */
  const flat = (shape: readonly V2[], hex: string, z: number) => {
    const mesh = new Mesh(), n = shape.length;
    const mx = shape.reduce((s, p) => s + p[0], 0) / n, my = shape.reduce((s, p) => s + p[1], 0) / n;
    for (const [x, y] of [[mx, my] as V2, ...shape]) mesh.point((x - 0.5) * iw, (y - 0.5) * ih, z, 0, 0, 1);
    shape.forEach((a, i) => {
      const b = shape[(i + 1) % n]!, p = i + 1, q = ((i + 1) % n) + 1;
      mesh.i.push(0, ...((a[0] - mx) * (b[1] - my) - (a[1] - my) * (b[0] - mx) > 0 ? [p, q] : [q, p]));
    });
    pile.flat(mesh.laid(), lookPlain(hex, 0.65));
  };
  const round = (x: number, y: number, rx: number, ry: number) => Array.from({ length: 28 }, (_, i): V2 => [x + Math.cos((i / 28) * 2 * Math.PI) * rx, y + Math.sin((i / 28) * 2 * Math.PI) * ry]);
  const hill = (low: number, bend: V2, high: number): V2[] => [
    ...Array.from({ length: 15 }, (_, i): V2 => {
      const t = i / 14, [p, q, r] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
      return [0.1 * p + bend[0] * q + 0.9 * r, low * p + bend[1] * q + high * r];
    }),
    [0.9, low],
  ];
  if (sun) {
    flat(round(0.5, 0.62, 0.23, 0.185), c.throwColour, 0.0275);
    flat([[0.14, 0.14], [0.86, 0.14], [0.86, 0.45], [0.14, 0.45]], c.chair, 0.0282);
    flat(round(0.5, 0.445, 0.36, 0.095), c.wood, 0.0289);
  } else {
    flat(hill(0.09, [0.35, 0.72], 0.81), c.chair, 0.0275);
    flat(hill(0.09, [0.5, 0.4], 0.38), c.throwColour, 0.0282);
    flat(round(0.32, 0.74, 0.1, 0.08), c.wood, 0.0289);
  }
  return pile;
}

// ── soft seats ───────────────────────────────────────────────────────────

/** A sofa, or an armchair when it is narrow: a seat and a back cushion for
 * each place, between two arms. */
function sofa([w, sy, d]: LookSize, style: LookStyle, cloth: LookPaint, wood: LookPaint): LookPile {
  const pile = new LookPile(), h = Math.max(0.62, Math.min(sy, 0.92)), leg = 0.12;
  const arm = Math.min(0.17, w * 0.17), places = lots(1, (w - arm * 2) / 0.68), each = (w - arm * 2) / places;
  for (const x of SIDES) for (const z of SIDES) pile.add(lookPost(0.022, leg + 0.03, 0.014, 10), wood, x * (w / 2 - 0.07), leg / 2, z * (d / 2 - 0.07));
  const seat = Math.min(0.44, h * 0.52), deep = d - 0.24;
  pile.add(lookBox(w - 0.03, seat - leg - 0.12, d - 0.05, 0.034), cloth, 0, (seat + leg - 0.12) / 2, -0.01);
  pile.add(lookBox(w - 0.04, h - leg - 0.02, 0.17, 0.07), cloth, 0, (h + leg) / 2 - 0.02, -d / 2 + 0.12, [-0.1, 0, 0]);
  for (const x of across(places, each)) {
    pile.add(lookPuff(each - 0.006, 0.19, deep, { full: 0.22, across: 10 }), cloth, x, seat - 0.045, d / 2 - deep / 2 - 0.015);
    pile.add(lookPuff(each - 0.02, 0.18, Math.max(0.36, h - seat + 0.02), { full: 0.38, across: 10 }), cloth, x, seat + (h - seat) / 2 + 0.015, -d / 2 + 0.265, [HALF - 0.2, 0, 0]);
  }
  const armTop = Math.min(seat + 0.19, h - 0.1);
  for (const x of SIDES) pile.add(lookBox(arm, armTop - leg, d - 0.04, 0.065), cloth, (x * (w - arm)) / 2, (armTop + leg) / 2, 0);
  // A cushion in the home's second colour, on a longer sofa one at each end.
  for (const x of places > 1 ? SIDES : [0.18]) {
    const at = places > 1 ? x * (w / 2 - arm - 0.2) : x * w * 0.3;
    pile.add(lookPuff(0.4, 0.15, 0.38, { full: 0.75, across: 10 }), style.throwPaint, at, seat + 0.2, -d / 2 + 0.41, [HALF - 0.4, 0, x * 0.2]);
  }
  return pile;
}

/** A sofa with a long seat at its right end, or a corner sofa whose right side
 * runs to the front with a back of its own. */
function longSofa([w, sy, d]: LookSize, style: LookStyle, cloth: LookPaint, wood: LookPaint, corner: boolean): LookPile {
  const pile = new LookPile(), h = Math.max(0.62, Math.min(sy, 0.92)), leg = 0.12, seat = Math.min(0.44, h * 0.52);
  const deep = Math.min(0.95, d * 0.62), arm = 0.16, right = Math.min(0.95, w * 0.44), back = 0.17;
  const mid = seat - leg - 0.12, low = (seat + leg - 0.12) / 2, z0 = -d / 2;
  for (const [x, z] of [[-w / 2 + 0.07, z0 + 0.07], [-w / 2 + 0.07, z0 + deep - 0.07], [w / 2 - 0.07, z0 + 0.07], [w / 2 - (corner ? 0.07 : arm + 0.07), d / 2 - 0.07], [w / 2 - right + 0.07, d / 2 - 0.07]] as const) {
    pile.add(lookPost(0.022, leg + 0.03, 0.014, 10), wood, x, leg / 2, z);
  }
  pile.add(lookBox(w - 0.03, mid, deep - 0.05, 0.034), cloth, 0, low, z0 + deep / 2);
  // The long seat is as wide as its cushion, clear of the arm beside it.
  const long0 = corner ? right - 0.03 : right - arm;
  pile.add(lookBox(long0, mid, d - 0.05, 0.034), cloth, w / 2 - right + long0 / 2 + (corner ? 0.01 : 0), low, 0);
  pile.add(lookBox(w - 0.04, h - leg - 0.02, back, 0.07), cloth, 0, (h + leg) / 2 - 0.02, z0 + 0.12, [-0.1, 0, 0]);
  const armTop = Math.min(seat + 0.19, h - 0.1), side = corner ? back + 0.03 : arm;
  pile.add(lookBox(arm, armTop - leg, deep - 0.04, 0.065), cloth, -(w - arm) / 2, (armTop + leg) / 2, z0 + deep / 2);
  // Its right side: the corner's back, or an arm as deep as the sofa.
  if (corner) {
    pile.add(lookBox(back, h - leg - 0.02, d - 0.04, 0.07), cloth, w / 2 - 0.12, (h + leg) / 2 - 0.02, 0, [0, 0, -0.1]);
    pile.add(lookBox(right - 0.02, armTop - leg, arm, 0.065), cloth, (w - right) / 2, (armTop + leg) / 2, (d - arm) / 2);
  } else {
    pile.add(lookBox(arm, armTop - leg, deep - 0.04, 0.065), cloth, (w - arm) / 2, (armTop + leg) / 2, z0 + deep / 2);
  }
  const cushion = (wide: number, long: number, x: number, z: number) => pile.add(lookPuff(wide - 0.006, 0.19, long - 0.006, { full: 0.22, across: 10 }), cloth, x, seat - 0.045, z);
  const rest = (wide: number, x: number, z: number, turned = false) => {
    const tall = Math.max(0.36, h - seat + 0.02), y = seat + (h - seat) / 2 + 0.015;
    pile.at(lookPuff(wide - 0.02, 0.18, tall, { full: 0.38, across: 10 }), cloth, lookBoth(lookPose(x, y, z, [0, turned ? -HALF : 0, 0]), lookPose(0, 0, 0, [HALF - 0.2, 0, 0])));
  };
  // The seats along the back, then the long one.
  const from = -w / 2 + arm, to = w / 2 - right, places = lots(1, (to - from) / 0.68), each = (to - from) / places, long = deep - 0.21;
  for (let i = 0; i < places; i++) {
    const x = from + (i + 0.5) * each;
    cushion(each, long, x, z0 + 0.2 + long / 2);
    rest(each, x, z0 + 0.265);
  }
  const wide = right - side, x = to + wide / 2, end = d / 2 - (corner ? arm : 0.015), start = z0 + 0.2;
  rest(wide, x, z0 + 0.265);
  if (corner) {
    cushion(wide, long, x, start + long / 2);
    const rest0 = start + long, count = lots(1, (end - rest0) / 0.68), one = (end - rest0) / count;
    for (let i = 0; i < count; i++) {
      const z = rest0 + (i + 0.5) * one;
      cushion(wide, one, x, z);
      rest(one, w / 2 - 0.265, z, true);
    }
  } else {
    cushion(wide, end - start, x, (start + end) / 2);
  }
  for (const [at, tilt] of [[from + 0.2, -0.2], [w / 2 - side - 0.24, 0.2]] as const) {
    pile.add(lookPuff(0.4, 0.15, 0.38, { full: 0.75, across: 10 }), style.throwPaint, at, seat + 0.2, z0 + 0.41, [HALF - 0.4, 0, tilt]);
  }
  return pile;
}

function legs(pile: LookPile, w: number, h: number, d: number, paint: LookPaint, r: number, inset: number): void {
  const leg = lookPost(r, h, r * 0.68, 10);
  for (const x of SIDES) for (const z of SIDES) pile.add(leg, paint, x * (w / 2 - inset), h / 2, z * (d / 2 - inset));
}

function ottoman([w, h, d]: LookSize, cloth: LookPaint, wood: LookPaint): LookPile {
  const pile = new LookPile(), leg = 0.1;
  legs(pile, w, leg, d, wood, 0.02, 0.07);
  pile.add(lookBox(w, h - leg - 0.1, d, 0.05), cloth, 0, (h - 0.1 + leg) / 2, 0);
  pile.add(lookPuff(w - 0.01, 0.16, d - 0.01, { full: 0.25 }), cloth, 0, h - 0.08, 0);
  return pile;
}

// ── tables and chairs ────────────────────────────────────────────────────

function table([w, h, d]: LookSize, top: LookPaint, paint: LookPaint, round: boolean, low: boolean): LookPile {
  const pile = new LookPile(), thick = Math.min(0.04, h * 0.1);
  if (round) {
    pile.add(lookSkin([
      lookOval(w * 0.5, d * 0.5, h - thick),
      ...([[0.98, h - thick], [1, h - thick * 0.75], [1, h - thick * 0.25], [0.985, h]] as const).map(([k, y]) => lookOval(w * k, d * k, y)),
      lookOval(w * 0.6, d * 0.6, h), lookOval(w * 0.25, d * 0.25, h),
    ]), top);
    const line: V2[] = [[0.24, 0], [0.24, 0.02], [0.08, 0.05], [0.05, h * 0.3], [0.05, h * 0.75], [0.13, h - thick]];
    pile.add(lookTurned(line.map(([x, y]): V2 => [x * Math.min(1, w), y]), 24), paint);
    return pile;
  }
  pile.add(lookBox(w, thick, d, 0.012), top, 0, h - thick / 2, 0);
  const short = h < 0.55;
  legs(pile, w, h - thick, d, paint, short ? 0.02 : 0.03, short ? 0.06 : 0.075);
  // The rail under the top, or a shelf near the floor.
  if (low) {
    pile.add(lookBox(w - 0.16, 0.018, d - 0.14, 0.006), top, 0, h * 0.32, 0);
  } else {
    for (const z of SIDES) pile.add(lookBox(w - 0.16, 0.07, 0.02, 0.004), paint, 0, h - thick - 0.035, z * (d / 2 - 0.075));
    for (const x of SIDES) pile.add(lookBox(0.02, 0.07, d - 0.16, 0.004), paint, x * (w / 2 - 0.075), h - thick - 0.035, 0);
  }
  return pile;
}

/** A desk on two metal frames, with a mat, a keyboard and a mouse unless
 * `bare`. */
function desk([w, h, d]: LookSize, style: LookStyle, wood: LookPaint, bare: boolean): LookPile {
  const pile = new LookPile(), metal = style.metalPaint;
  pile.add(lookBox(w, 0.035, d, 0.012), wood, 0, h - 0.018, 0);
  for (const x of SIDES) {
    const at = x * (w / 2 - 0.09);
    pile.add(lookBox(0.045, 0.03, d - 0.1, 0.008), metal, at, h - 0.05, 0);
    pile.add(lookBox(0.045, 0.03, d - 0.06, 0.008), metal, at, 0.015, 0);
    pile.add(lookBox(0.05, h - 0.06, 0.07, 0.01), metal, at, h / 2 - 0.02, 0);
  }
  pile.add(lookBox(w - 0.2, 0.05, 0.02, 0.005), metal, 0, h - 0.07, -d / 2 + 0.12);
  if (bare || d <= 0.5 || w <= 0.9) return pile;
  const z = d / 2 - 0.24;
  pile.flat(lookBox(0.7, 0.008, 0.32, 0.003), style.softBlack, 0, h + 0.004, z);
  pile.add(lookBox(0.4, 0.018, 0.13, 0.006), style.trimPaint, -0.05, h + 0.017, z);
  pile.add(lookBox(0.06, 0.024, 0.1, 0.011), style.trimPaint, 0.24, h + 0.019, z);
  return pile;
}

/** A desk whose right side runs to the front. */
function cornerDesk([w, h, d]: LookSize, style: LookStyle, wood: LookPaint): LookPile {
  const pile = new LookPile(), deep = Math.min(0.7, d * 0.55), wide = Math.min(0.65, w * 0.45), top = h - 0.018;
  pile.add(lookBox(w, 0.035, deep, 0.012), wood, 0, top, -(d - deep) / 2);
  pile.add(lookBox(wide, 0.035, d - deep + 0.012, 0.012), wood, (w - wide) / 2, top, deep / 2 - 0.006);
  for (const [x, z] of [[-w / 2 + 0.06, -d / 2 + 0.06], [-w / 2 + 0.06, -d / 2 + deep - 0.06], [w / 2 - 0.06, -d / 2 + 0.06], [w / 2 - 0.06, d / 2 - 0.06], [w / 2 - wide + 0.06, d / 2 - 0.06]] as const) {
    pile.add(lookBox(0.045, h - 0.035, 0.045, 0.008), style.metalPaint, x, (h - 0.035) / 2, z);
  }
  return pile;
}

function deskChair([sx, sy]: LookSize, style: LookStyle, cloth: LookPaint): LookPile {
  const pile = new LookPile(), metal = style.metalPaint, h = Math.max(0.85, Math.min(sy, 1.2)), seat = Math.min(0.48, h * 0.45), wide = Math.min(0.52, sx - 0.08);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * Math.PI + 0.3;
    pile.add(lookBox(0.29, 0.024, 0.036, 0.01), metal, Math.cos(a) * 0.15, 0.085, -Math.sin(a) * 0.15, [0, a, 0]);
    pile.add(lookBall(0.03, 10), LOOK_BLACK, Math.cos(a) * 0.29, 0.032, -Math.sin(a) * 0.29);
  }
  pile.add(lookPost(0.024, seat - 0.12, 0.024, 12), metal, 0, (seat + 0.06) / 2, 0);
  pile.add(lookBox(0.26, 0.03, 0.26, 0.01), metal, 0, seat - 0.06, 0);
  pile.add(lookPuff(wide, 0.11, 0.5, { full: 0.3 }), cloth, 0, seat, 0.02);
  const back = h - seat - 0.08;
  pile.add(lookPuff(wide - 0.04, 0.1, back, { full: 0.32 }), cloth, 0, seat + 0.1 + back / 2, -0.24, [HALF - 0.12, 0, 0]);
  pile.add(lookBox(0.06, 0.42, 0.022, 0.008), metal, 0, seat + 0.1, -0.29, [-0.08, 0, 0]);
  for (const x of SIDES) {
    pile.add(lookBox(0.05, 0.026, 0.27, 0.012), LOOK_BLACK, x * (wide / 2 + 0.02), seat + 0.19, 0);
    pile.add(lookBox(0.026, 0.22, 0.034, 0.008), metal, x * (wide / 2 + 0.02), seat + 0.08, -0.02);
  }
  return pile;
}

/** A dining chair: a cushion on a wooden frame, and a curved back rest. */
function chair([sx, sy, sz]: LookSize, wood: LookPaint, cloth: LookPaint): LookPile {
  const pile = new LookPile(), w = Math.min(sx, 0.56), d = Math.min(sz, 0.58), h = Math.max(0.7, Math.min(sy, 1.05)), seat = Math.min(0.46, h * 0.52);
  const lean: V3 = [-0.05, 0, 0];
  for (const x of SIDES) {
    pile.add(lookPost(0.018, seat - 0.02, 0.012, 10), wood, x * (w / 2 - 0.035), (seat - 0.02) / 2, d / 2 - 0.04);
    pile.add(lookPost(0.014, h - 0.02, 0.016, 10), wood, x * (w / 2 - 0.035), h / 2, -d / 2 + 0.035, lean);
  }
  pile.add(lookBox(w - 0.01, 0.03, d - 0.02, 0.012), wood, 0, seat - 0.025, 0);
  pile.add(lookPuff(w - 0.03, 0.075, d - 0.06, { full: 0.4 }), cloth, 0, seat + 0.015, 0.01);
  pile.add(lookBox(w - 0.02, 0.17, 0.022, 0.01), wood, 0, h - 0.1, -d / 2 + 0.015, lean);
  pile.add(lookBox(w - 0.05, 0.05, 0.018, 0.008), wood, 0, seat + (h - seat) * 0.42, -d / 2 + 0.032, lean);
  return pile;
}

function stool([sx, sy, sz]: LookSize, wood: LookPaint, cloth: LookPaint, back: boolean): LookPile {
  const pile = new LookPile(), w = Math.min(sx, 0.45), d = Math.min(sz, 0.45), seat = back ? Math.min(0.74, sy * 0.68) : sy;
  for (const x of SIDES) for (const z of SIDES) pile.add(lookPost(0.016, seat, 0.014, 10), wood, x * (w / 2 - 0.05), seat / 2 - 0.01, z * (d / 2 - 0.05), [-z * 0.05, 0, x * 0.05]);
  for (const z of SIDES) pile.add(lookBox(w - 0.06, 0.022, 0.016, 0.005), wood, 0, seat * 0.3, z * (d / 2 - 0.03));
  pile.add(lookBox(w, 0.03, d, 0.014), wood, 0, seat - 0.05, 0);
  pile.add(lookPuff(w - 0.01, 0.07, d - 0.01, { full: 0.35 }), cloth, 0, seat - 0.02, 0);
  if (back) pile.add(lookPuff(w - 0.02, 0.06, sy - seat - 0.02, { full: 0.3 }), cloth, 0, (sy + seat) / 2 + 0.01, -d / 2 + 0.03, [HALF - 0.06, 0, 0]);
  return pile;
}

function bench([w, h, d]: LookSize, wood: LookPaint, cloth: LookPaint): LookPile {
  const pile = new LookPile(), seat = Math.min(0.45, h);
  legs(pile, w, seat - 0.05, d, wood, 0.022, 0.06);
  pile.add(lookBox(w, 0.035, d, 0.012), wood, 0, seat - 0.06, 0);
  pile.add(lookPuff(w - 0.01, 0.075, d - 0.01, { full: 0.25 }), cloth, 0, seat - 0.02, 0);
  if (h > 0.7) {
    for (const x of SIDES) pile.add(lookPost(0.016, h - seat, 0.016, 10), wood, x * (w / 2 - 0.05), (h + seat) / 2 - 0.02, -d / 2 + 0.03);
    pile.add(lookBox(w, 0.16, 0.024, 0.01), wood, 0, h - 0.1, -d / 2 + 0.03);
  }
  return pile;
}

// ── cupboards and shelves ────────────────────────────────────────────────

/** A tall cupboard with doors. */
function wardrobe([w, h, sz]: LookSize, style: LookStyle, wood: LookPaint): LookPile {
  const pile = new LookPile(), d = sz - 0.03, plinth = Math.min(0.07, h * 0.08);
  pile.add(lookBox(w - 0.04, plinth, d - 0.06, 0.004), style.softBlack, 0, plinth / 2, -0.02);
  pile.add(lookBox(w, h - plinth, d, 0.012), wood, 0, (h + plinth) / 2, -0.015);
  const doors = lots(1, w / 0.5), wide = (w - 0.03) / doors, tall = h - plinth - 0.04, y = plinth + 0.02 + tall / 2;
  across(doors, wide).forEach((x, i) => {
    pile.add(lookBox(wide - 0.008, tall, 0.022, 0.006), wood, x, y, d / 2 - 0.009);
    // A handle at the edge where two doors meet.
    const side = doors === 1 || i % 2 === 0 ? 1 : -1;
    pile.add(lookBox(0.014, Math.min(0.24, tall * 0.25), 0.022, 0.006), style.metalPaint, x + side * (wide / 2 - 0.045), y, d / 2 + 0.013);
  });
  return pile;
}

/** Open shelves with books and a few things on them. */
function shelf([w, h, sz]: LookSize, style: LookStyle, wood: LookPaint): LookPile {
  const pile = new LookPile(), d = Math.min(sz, 0.42), z = -(sz - d) / 2;
  for (const x of SIDES) pile.add(lookBox(0.026, h, d, 0.005), wood, x * (w / 2 - 0.013), h / 2, z);
  pile.add(lookBox(w - 0.04, h - 0.04, 0.012, 0.003), wood, 0, h / 2, z - d / 2 + 0.008);
  const rows = lots(2, h / 0.38), gap = (h - 0.08) / rows;
  const colours = ["#a8512f", "#e4d6bd", "#50665a", "#2f3e4c", "#c79a4b", "#8c8478", "#d8cfc0", style.colours.throwColour];
  // The same books each time: a house must not change between two looks.
  let seed = 3;
  const next = () => (seed = (seed * 16807) % 2_147_483_647) / 2_147_483_647;
  for (let r = 0; r <= rows; r++) {
    const y = 0.05 + r * gap;
    pile.add(lookBox(w - 0.04, 0.024, d - 0.01, 0.005), wood, 0, y, z);
    if (r === rows) break;
    let x = -w / 2 + 0.045;
    const end = r % 2 === 0 ? w * 0.1 : w * 0.34;
    while (x < end) {
      const thick = 0.026 + next() * 0.03, tall = Math.min(gap - 0.06, 0.18 + next() * 0.09), deep = 0.15 + next() * 0.04;
      pile.add(lookBox(thick, tall, deep, 0.002), lookPlain(colours[Math.floor(next() * 7.99)]!, 0.8), x + thick / 2, y + 0.012 + tall / 2, z + 0.02);
      x += thick + 0.002;
    }
    if (r % 2 === 0) pile.join(vase(Math.min(gap - 0.08, 0.22), style), lookMove(w * 0.3, y + 0.012, z));
  }
  return pile;
}

function speaker([w, h, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile();
  pile.add(lookBox(w, h, d - 0.012, 0.014), LOOK_BLACK, 0, h / 2, -0.006);
  pile.add(lookBox(w - 0.02, h - 0.03, 0.016, 0.006), style.softBlack, 0, h / 2, d / 2 - 0.01);
  return pile;
}

// ── screens ──────────────────────────────────────────────────────────────

const televisionStand = (d: number) => (d > 0.14 ? { stands: true, foot: 0.06, z: 0 } : { stands: false, foot: 0, z: -d / 2 + 0.03 });

/** The picture of a TV `size` big: its middle, just before the glass, and its
 * width and height. */
export function lookTelevisionPicture([w, sy, d]: LookSize): { at: V3; wide: number; high: number } {
  const { foot, z } = televisionStand(d), h = sy - foot;
  return { at: [0, foot + h / 2 + 0.002, z + 0.0225], wide: w - 0.018, high: h - 0.022 };
}

/** A flat TV: on a foot when it stands, close to its back when it hangs (a
 * thin box). */
function television([w, sy, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), { stands, foot, z } = televisionStand(d), h = sy - foot;
  pile.add(lookBox(w, h, 0.035, 0.008), LOOK_BLACK, 0, foot + h / 2, z);
  pile.add(lookBox(w - 0.018, h - 0.022, 0.004, 0.001), SCREEN, 0, foot + h / 2 + 0.002, z + 0.0185);
  if (stands) for (const x of SIDES) {
    pile.add(lookBox(0.03, 0.012, d - 0.02, 0.005), style.metalPaint, x * w * 0.33, 0.006, 0);
    pile.add(lookBox(0.022, foot, 0.022, 0.005), style.metalPaint, x * w * 0.33, foot / 2, 0);
  }
  return pile;
}

function monitor([w, sy, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), foot = sy * 0.24, h = sy - foot;
  pile.add(lookBox(w, h, 0.024, 0.008), LOOK_BLACK, 0, foot + h / 2, 0.01);
  pile.add(lookBox(w - 0.016, h - 0.016, 0.004, 0.001), SCREEN, 0, foot + h / 2, 0.0215);
  pile.add(lookBox(0.045, foot + 0.1, 0.02, 0.006), style.metalPaint, 0, (foot + 0.1) / 2, -0.012);
  pile.add(lookBox(Math.min(0.26, w * 0.45), 0.012, d, 0.005), style.metalPaint, 0, 0.006, 0);
  return pile;
}

function laptop([w, sy, sz]: LookSize): LookPile {
  const pile = new LookPile(), grey = lookPlain("#b9bcc0", 0.35, 0.5), d = sz * 0.72, h = Math.min(sy, 0.24);
  pile.add(lookBox(w, 0.014, d, 0.005), grey, 0, 0.007, sz / 2 - d / 2);
  pile.flat(lookBox(w - 0.05, 0.003, d * 0.5, 0.001), LOOK_BLACK, 0, 0.0145, sz / 2 - d * 0.62);
  const back = lookPose(0, h / 2, sz / 2 - d - 0.025, [-0.24, 0, 0]);
  pile.at(lookBox(w, h, 0.009, 0.004), grey, back);
  pile.at(lookBox(w - 0.014, h - 0.016, 0.003, 0.001), SCREEN, lookBoth(back, lookMove(0, 0, 0.005)));
  return pile;
}

// ── bathroom ─────────────────────────────────────────────────────────────

function bath([w, sy, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), h = Math.max(0.5, Math.min(sy, 0.62)), rim = 0.075, r = 0.05;
  // Up the outside, over the rim and down into it, one end sloped to lie on.
  const inside = (share: number, y: number, corner: number) => lookLoop((w - rim * 2) * share, (d - rim * 2) * (0.5 + share * 0.5), corner, y).map(([x, at, z]): V3 => [x - (1 - share) * w * 0.12, at, z]);
  pile.add(lookSkin([
    lookLoop(w, d, r, 0), lookLoop(w, d, r, h * 0.33), lookLoop(w, d, r, h * 0.66), lookLoop(w, d, r, h - 0.02),
    lookLoop(w - 0.012, d - 0.012, r, h - 0.005), lookLoop(w - 0.036, d - 0.036, r, h),
    inside(1.012, h, 0.21), inside(1, h - 0.006, 0.2), inside(0.985, h - 0.024, 0.2), inside(0.94, h * 0.6, 0.2), inside(0.89, h * 0.36, 0.2),
    inside(0.84, 0.17, 0.18), inside(0.77, 0.14, 0.16), inside(0.4, 0.135, 0.1),
  ]), LOOK_WHITE);
  const end = -w / 2 + 0.035;
  pile.add(lookPost(0.017, 0.15, 0.017, 12), LOOK_CHROME, end, h + 0.075, 0);
  pile.add(lookBox(0.15, 0.024, 0.032, 0.01), LOOK_CHROME, end + 0.06, h + 0.145, 0);
  for (const z of SIDES) pile.add(lookPost(0.02, 0.05, 0.02, 12), LOOK_CHROME, end, h + 0.025, z * 0.1);
  pile.flat(lookPost(0.028, 0.006, 0.028, 16), LOOK_CHROME, -w * 0.24, 0.139, 0);
  // A towel over the side.
  const towel = new LookPile(), tw = 0.36, drop = 0.3;
  towel.add(lookBox(tw, 0.018, 0.1, 0.008), style.towelPaint, 0, 0.006, 0);
  towel.add(lookBox(tw, drop, 0.018, 0.008), style.towelPaint, 0, -drop / 2 + 0.008, 0.048);
  towel.add(lookBox(tw - 0.002, 0.03, 0.02, 0.006), style.pillowPaint, 0, -drop + 0.07, 0.0485);
  pile.join(towel, lookMove(w * 0.24, h + 0.004, d / 2 - rim / 2));
  return pile;
}

function toilet([sx, sy, sz]: LookSize): LookPile {
  const pile = new LookPile(), white = LOOK_WHITE, w = Math.min(sx, 0.44), d = Math.min(sz, 0.74), back = -sz / 2;
  const seat = 0.42, tank = 0.17, long = d - tank - 0.02, z = back + tank + 0.03 + long / 2;
  pile.add(lookSkin([
    lookOval(w * 0.56, long * 0.8, 0, z - 0.04), lookOval(w * 0.54, long * 0.78, 0.05, z - 0.04), lookOval(w * 0.5, long * 0.74, 0.14, z - 0.04),
    lookOval(w * 0.62, long * 0.82, 0.24, z - 0.03), lookOval(w * 0.82, long * 0.93, 0.32, z - 0.015), lookOval(w * 0.9, long * 0.98, 0.37, z), lookOval(w * 0.9, long * 0.98, seat - 0.02, z),
    lookOval(w * 0.7, long * 0.8, seat - 0.018, z),
  ]), white);
  // The seat and its lid, shut.
  pile.add(lookSkin([
    lookOval(w * 0.86, long * 0.95, seat - 0.018, z), lookOval(w * 0.93, long, seat - 0.01, z), lookOval(w * 0.93, long, seat + 0.01, z),
    lookOval(w * 0.9, long * 0.975, seat + 0.02, z), lookOval(w * 0.6, long * 0.65, seat + 0.025, z), lookOval(w * 0.25, long * 0.3, seat + 0.026, z),
  ]), lookPlain("#faf8f3", 0.3));
  const top = Math.max(0.7, Math.min(sy, 0.82));
  pile.add(lookBox(w * 0.46, seat - 0.04, tank + 0.12, 0.05), white, 0, (seat - 0.04) / 2, back + (tank + 0.12) / 2 + 0.01);
  pile.add(lookBox(w * 0.94, top - seat + 0.03, tank, 0.036), white, 0, (top + seat) / 2 - 0.035, back + tank / 2 + 0.008);
  pile.add(lookBox(w * 0.99, 0.034, tank + 0.02, 0.013), white, 0, top - 0.017, back + tank / 2 + 0.012);
  pile.add(lookPost(0.02, 0.008, 0.02, 16), LOOK_CHROME, 0, top + 0.003, back + tank / 2 + 0.01);
  return pile;
}

/** A tap `h` high that reaches 0.13 m forward. */
function tap(metal: LookPaint, h: number): LookPile {
  const pile = new LookPile();
  pile.add(lookPost(0.024, 0.01, 0.024, 16), metal, 0, 0.005, 0);
  pile.add(lookPost(0.012, h, 0.012, 12), metal, 0, h / 2, 0);
  pile.add(lookBox(0.022, 0.018, 0.14, 0.008), metal, 0, h - 0.006, 0.06);
  pile.add(lookBox(0.014, 0.05, 0.014, 0.005), metal, 0, h + 0.02, -0.004);
  return pile;
}

/** A round basin on a counter whose top is at y 0, with its tap behind. */
function basin([sx, , sz]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), w = Math.min(Math.max(sx, 0.34), 0.46), d = Math.min(Math.max(sz, 0.28), 0.36), h = 0.105, z = 0.03;
  pile.add(lookSkin(([[0.72, 0], [0.86, h * 0.4], [0.97, h * 0.85], [1, h - 0.004], [0.985, h], [0.95, h - 0.002], [0.9, h * 0.7], [0.76, h * 0.34], [0.5, h * 0.18], [0.2, h * 0.15]] as const).map(([k, y]) => lookOval(w * k, d * k, y, z))), LOOK_WHITE);
  pile.join(tap(style.metalPaint, 0.2), lookMove(0, 0, -d / 2 - 0.005));
  return pile;
}

function vanity([w, h, d]: LookSize, style: LookStyle, wood: LookPaint, basins: number): LookPile {
  const pile = new LookPile(), body = h - 0.13;
  pile.add(lookBox(w - 0.1, 0.1, d - 0.1, 0.006), style.softBlack, 0, 0.05, -0.02);
  pile.add(lookBox(w - 0.02, body, d - 0.04, 0.01), wood, 0, 0.1 + body / 2, -0.015);
  const columns = lots(1, w / 0.5), wide = (w - 0.05) / columns, tall = (body - 0.04) / 2;
  for (const x of across(columns, wide)) for (let r = 0; r < 2; r++) {
    const y = 0.12 + (r + 0.5) * tall;
    pile.add(lookBox(wide - 0.01, tall - 0.01, 0.022, 0.006), wood, x, y, d / 2 - 0.028);
    pile.add(lookBox(Math.min(0.16, wide * 0.36), 0.014, 0.022, 0.006), style.metalPaint, x, y + tall * 0.24, d / 2 - 0.006);
  }
  pile.add(lookBox(w, 0.032, d, 0.008), style.counterPaint, 0, h - 0.016, 0);
  for (const x of across(basins, w * 0.5)) pile.join(basin([0.42, 0.1, d - 0.18], style), lookMove(x, h, 0));
  return pile;
}

/** A basin on a foot of its own. */
function washstand([sx, sy, sz]: LookSize): LookPile {
  const pile = new LookPile(), w = Math.min(sx, 0.62), d = Math.min(sz, 0.5), h = Math.max(0.78, Math.min(sy, 0.9)), r = Math.min(w, d) * 0.3, z = d * 0.07;
  pile.add(lookTurned([[0.13, 0], [0.13, 0.02], [0.085, 0.1], [0.07, h * 0.45], [0.1, h - 0.17]], 24), LOOK_WHITE, 0, 0, -d * 0.1);
  pile.add(lookSkin([
    lookLoop(w * 0.4, d * 0.45, r * 0.5, h - 0.19), lookLoop(w * 0.8, d * 0.8, r * 0.9, h - 0.12), lookLoop(w * 0.98, d * 0.98, r, h - 0.05),
    lookLoop(w, d, r, h - 0.008), lookLoop(w - 0.014, d - 0.014, r, h),
    lookLoop(w * 0.8, d * 0.62, r, h, z), lookLoop(w * 0.77, d * 0.58, r, h - 0.02, z), lookLoop(w * 0.62, d * 0.46, r * 0.8, h - 0.09, z), lookLoop(w * 0.3, d * 0.22, r * 0.4, h - 0.115, z),
  ]), LOOK_WHITE);
  pile.join(tap(LOOK_CHROME, 0.16), lookMove(0, h, -d * 0.36));
  return pile;
}

/** A mirror flat on the wall behind it. */
function mirror([w, h, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), back = -d / 2, r = Math.min(w, h) * 0.16;
  const flat = (inset: number, z: number) => lookLoop(w - inset * 2, h - inset * 2, Math.max(0.01, r - inset), 0).map(([x, , y]): V3 => [x, h / 2 - y, back + z]);
  pile.add(lookSkin([flat(0, 0), flat(0, 0.02), flat(0.004, 0.026), flat(0.018, 0.026), flat(0.02, 0.018)], false), style.metalPaint);
  pile.add(lookSkin([flat(0.019, 0.0185), flat(0.12, 0.0186), flat(w * 0.35, 0.0187)]), lookPlain("#d3dfe3", 0.12));
  return pile;
}

/** A tray and a rain shower in a metal frame; its glass is left out. */
function shower([w, sy, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), h = Math.max(1.9, Math.min(sy, 2.1)), metal = style.metalPaint, chrome = LOOK_CHROME;
  pile.add(lookSkin([
    lookLoop(w, d, 0.04, 0), lookLoop(w, d, 0.04, 0.07), lookLoop(w - 0.014, d - 0.014, 0.04, 0.08), lookLoop(w - 0.08, d - 0.08, 0.04, 0.08),
    lookLoop(w - 0.1, d - 0.1, 0.04, 0.05), lookLoop(w * 0.5, d * 0.5, 0.04, 0.046), lookLoop(0.12, 0.12, 0.05, 0.045),
  ]), LOOK_WHITE);
  pile.flat(lookPost(0.045, 0.006), chrome, 0, 0.049, 0);
  // The frame round the glass, on the two sides away from the corner.
  const rail = 0.022, x = w / 2 - 0.02, z = d / 2 - 0.02;
  for (const [px, pz] of [[-x, z], [x, z], [x, -z]] as const) pile.add(lookBox(rail, h - 0.08, rail, 0.004), metal, px, (h + 0.08) / 2, pz);
  for (const y of [h - 0.011, 0.091]) {
    pile.add(lookBox(w - 0.04, rail, rail, 0.004), metal, 0, y, z);
    pile.add(lookBox(rail, rail, d - 0.04, 0.004), metal, x, y, 0);
  }
  pile.add(lookBox(0.016, 0.3, 0.03, 0.006), metal, -x + 0.14, 1.05, z + 0.02);
  const wall = -d / 2 + 0.05;
  pile.add(lookPost(0.012, h - 1, 0.012, 12), chrome, -w * 0.1, 1 + (h - 1) / 2, wall);
  pile.add(lookBox(0.022, 0.02, 0.3, 0.008), chrome, -w * 0.1, h - 0.03, wall + 0.14);
  pile.add(lookPost(0.11, 0.014, 0.11, 28), chrome, -w * 0.1, h - 0.055, wall + 0.28);
  pile.add(lookBox(0.24, 0.035, 0.05, 0.015), chrome, -w * 0.1, 1.05, wall);
  return pile;
}

function bin([w, h, d]: LookSize): LookPile {
  const pile = new LookPile(), r = Math.min(w, d) / 2;
  pile.add(lookTurned([[0, 0], [r * 0.86, 0], [r * 0.88, 0.01], [r * 0.96, h * 0.5], [r, h - 0.05]]), STEEL);
  pile.add(lookTurned([[r, h - 0.052], [r * 1.01, h - 0.04], [r * 0.96, h - 0.015], [r * 0.6, h - 0.002], [0, h]]), LOOK_BLACK);
  return pile;
}

// ── kitchen ──────────────────────────────────────────────────────────────

/** A block with a stone top and plain sides, to sit at or for a corner. */
function bar([w, h, d]: LookSize, style: LookStyle, wood: string | undefined): LookPile {
  const pile = new LookPile(), body = h - 0.135;
  pile.add(lookBox(w - 0.1, 0.1, d - 0.1, 0.004), style.softBlack, 0, 0.05, 0);
  pile.add(lookBox(w - 0.04, body, d - 0.04, 0.006), lookTinted(style.unitPaint, wood), 0, 0.1 + body / 2, 0);
  pile.add(lookBox(w, 0.035, d, 0.007), style.counterPaint, 0, h - 0.0175, 0);
  return pile;
}

/** A row of knobs along x, facing the front. */
function knobs(pile: LookPile, count: number, w: number, y: number, z: number, paint: LookPaint, r = 0.018): void {
  for (let i = 0; i < count; i++) pile.add(lookPost(r, 0.024, r, 16), paint, count === 1 ? 0 : (i / (count - 1) - 0.5) * w, y, z, FRONT);
}

/** An oven with gas rings or a glass hob on it. */
function stove([w, h, d]: LookSize, gas: boolean): LookPile {
  const pile = new LookPile(), z = d / 2 - 0.035, black = LOOK_BLACK;
  pile.add(lookBox(w - 0.04, 0.09, d - 0.1, 0.004), black, 0, 0.045, -0.03);
  pile.add(lookBox(w - 0.006, h - 0.12, d - 0.06, 0.006), STEEL, 0, 0.09 + (h - 0.12) / 2, -0.03);
  pile.add(lookBox(w - 0.002, 0.03, d - 0.01, 0.008), gas ? STEEL : GLASS, 0, h - 0.016, -0.005);
  pile.add(lookBox(w - 0.008, 0.095, 0.04, 0.01), STEEL, 0, h - 0.085, z);
  knobs(pile, 5, w * 0.72, h - 0.085, z + 0.03, black);
  // The door with its window, over a drawer.
  const low = 0.26, high = h - 0.14, tall = high - low;
  pile.add(lookBox(w - 0.008, tall - 0.008, 0.045, 0.01), STEEL, 0, (low + high) / 2, z);
  pile.add(lookBox(w * 0.8, 0.018, 0.018, 0.008), LOOK_CHROME, 0, high - 0.05, z + 0.055);
  for (const x of SIDES) pile.add(lookBox(0.016, 0.014, 0.04, 0.004), LOOK_CHROME, x * w * 0.36, high - 0.05, z + 0.035);
  pile.add(lookBox(w - 0.008, low - 0.1, 0.045, 0.01), STEEL, 0, (low + 0.092) / 2, z);
  for (const x of SIDES) for (const back of SIDES) {
    const r = x * back > 0 ? 0.09 : 0.075, px = x * w * 0.24, pz = back * d * 0.2 - 0.01;
    if (gas) {
      pile.add(lookPost(r * 0.5, 0.014), black, px, h + 0.006, pz);
      for (const turn of [0, HALF]) pile.add(lookBox(w * 0.4, 0.012, 0.012, 0.003), black, px, h + 0.022, pz, [0, turn, 0]);
    } else {
      pile.flat(lookRing(r, 0.002), lookPlain("#6b6e73", 0.4), px, h - 0.001, pz);
    }
  }
  pile.add(lookBox(w * 0.74, tall * 0.58, 0.006, 0.002), GLASS, 0, low + tall * 0.42, d / 2 - 0.035 + 0.023);
  return pile;
}

function dishwasher([w, h, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), z = d / 2 - 0.034, high = h - 0.04;
  pile.add(lookBox(w - 0.02, 0.1, d - 0.12, 0.004), style.softBlack, 0, 0.05, -0.04);
  pile.add(lookBox(w - 0.006, h - 0.135, d - 0.06, 0.004), STEEL, 0, 0.1 + (h - 0.135) / 2, -0.03);
  pile.add(lookBox(w - 0.01, 0.085, 0.03, 0.006), GLASS, 0, high - 0.046, z);
  pile.add(lookBox(w * 0.8, 0.018, 0.018, 0.008), LOOK_CHROME, 0, high - 0.15, z + 0.045);
  for (const x of SIDES) pile.add(lookBox(0.016, 0.014, 0.04, 0.004), LOOK_CHROME, x * w * 0.36, high - 0.15, z + 0.025);
  pile.add(lookBox(w, 0.035, d, 0.007), style.counterPaint, 0, h - 0.0175, 0);
  pile.add(lookBox(w - 0.01, high - 0.2, 0.03, 0.008), STEEL, 0, high / 2, z);
  return pile;
}

/** A front loader: a washer's door is dark glass in a chrome ring, a dryer's
 * white with a smaller window. */
function laundry([w, h, d]: LookSize, dryer: boolean): LookPile {
  const pile = new LookPile(), body = lookPlain("#f6f6f4", 0.32), y = h * 0.44, z = d / 2 - 0.03, r = Math.min(w * 0.35, h * 0.27);
  pile.add(lookBox(w - 0.03, 0.03, d - 0.06, 0.004), LOOK_BLACK, 0, 0.015, -0.02);
  pile.add(lookBox(w - 0.006, h - 0.025, d - 0.03, 0.016), body, 0, (h + 0.025) / 2, -0.015);
  pile.add(lookTurned([[r * 1.02, 0], [r * 1.02, 0.02], [r * 0.98, 0.034], [r * 0.86, 0.036], [r * 0.8, 0.024]], 40), dryer ? body : LOOK_CHROME, 0, y, z, FRONT);
  pile.add(lookBox(0.03, 0.1, 0.02, 0.008), dryer ? LOOK_CHROME : body, r * 0.93, y, z + 0.035);
  // The panel: a drawer, a dial and a small screen.
  const top = h - 0.085;
  pile.add(lookBox(w * 0.26, 0.085, 0.012, 0.004), body, -w * 0.32, top, z + 0.016);
  pile.add(lookPost(0.032, 0.03, 0.032, 24), LOOK_CHROME, 0, top, z + 0.026, FRONT);
  pile.add(lookBox(w * 0.26, 0.05, 0.006, 0.002), GLASS, w * 0.28, top, z + 0.016);
  pile.add(lookTurned([[r * 0.81, 0.022], [r * 0.72, 0.034], [r * 0.4, 0.046], [0, 0.05]], 40), dryer ? lookPlain("#3b4046", 0.15) : GLASS, 0, y, z, FRONT);
  return pile;
}

function microwave([w, h, d]: LookSize): LookPile {
  const pile = new LookPile(), z = d / 2 - 0.02;
  pile.add(lookBox(w, h, d - 0.02, 0.01), STEEL, 0, h / 2, -0.01);
  pile.add(lookBox(w * 0.72, h - 0.03, 0.02, 0.006), GLASS, -w * 0.12, h / 2, z);
  pile.add(lookBox(0.014, h * 0.7, 0.02, 0.006), LOOK_CHROME, w * 0.215, h / 2, z + 0.022);
  pile.add(lookBox(w * 0.2, h * 0.2, 0.006, 0.002), GLASS, w * 0.37, h * 0.76, z + 0.004);
  knobs(pile, 1, 0, h * 0.34, z + 0.012, LOOK_CHROME, Math.min(0.03, h * 0.12));
  return pile;
}

/** A hood over a stove, its duct going up. */
function hood([w, h, d]: LookSize): LookPile {
  const pile = new LookPile(), lip = Math.min(0.06, h * 0.12), neck = Math.min(0.3, w * 0.42), back = -d / 2 + neck * 0.42;
  pile.add(lookSkin([
    lookLoop(w - 0.03, d - 0.03, 0.01, 0.002), lookLoop(w, d, 0.012, 0), lookLoop(w, d, 0.012, lip), lookLoop(w - 0.01, d - 0.01, 0.012, lip + 0.006),
    lookLoop(neck, neck * 0.84, 0.01, h * 0.34, back), lookLoop(neck, neck * 0.84, 0.01, h * 0.66, back), lookLoop(neck, neck * 0.84, 0.01, h, back),
  ]), STEEL);
  pile.flat(lookBox(w - 0.04, 0.01, d - 0.04, 0.002), LOOK_BLACK, 0, 0.004, 0);
  return pile;
}

/** A base unit: doors or drawers under a stone top, `sink` with a bowl in it. */
function counter([w, h, d]: LookSize, style: LookStyle, wood: string | undefined, drawers: boolean, sink: readonly [number, number] | undefined): LookPile {
  const pile = new LookPile(), body = h - 0.135, front = lookTinted(style.unitPaint, wood);
  pile.add(lookBox(w - 0.02, 0.1, d - 0.12, 0.004), style.softBlack, 0, 0.05, -0.04);
  fronts(pile, w, body, 0.1, d / 2 - 0.034, front, style.metalPaint, lots(1, w / 0.5), drawers ? 3 : 1);
  if (sink === undefined) {
    pile.add(lookBox(w - 0.004, body, d - 0.05, 0.004), front, 0, 0.1 + body / 2, -0.02);
    pile.add(lookBox(w, 0.035, d, 0.007), style.counterPaint, 0, h - 0.0175, 0);
    return pile;
  }
  // The top in four pieces round the bowl.
  const bw = Math.min(Math.max(sink[1], 0.35), 0.9, w - 0.14), bd = Math.min(0.4, d - 0.18), z = 0.03, most = (w - bw) / 2 - 0.05, at = Math.max(-most, Math.min(most, sink[0])), behind = d / 2 + z - bd / 2, before = d / 2 - z - bd / 2;
  for (const x of SIDES) {
    const side = (w - bw) / 2 + x * at;
    pile.add(lookBox(side - 0.002, body, d - 0.05, 0.004), front, (-x * (w - side)) / 2 + x * 0.001, 0.1 + body / 2, -0.02);
    pile.add(lookBox(side, 0.035, d, 0.003), style.counterPaint, (-x * (w - side)) / 2, h - 0.0175, 0);
  }
  pile.add(lookBox(bw, 0.035, behind, 0.003), style.counterPaint, at, h - 0.0175, -d / 2 + behind / 2);
  pile.add(lookBox(bw, 0.035, before, 0.003), style.counterPaint, at, h - 0.0175, d / 2 - before / 2);
  // The cupboard under the bowl, and what stands before and behind it.
  const low = body - 0.18, rear = -d / 2 + 0.005, face = d / 2 - 0.045;
  pile.add(lookBox(bw + 0.004, low, d - 0.05, 0.003), front, at, 0.1 + low / 2, -0.02);
  for (const [from, to] of [[rear, z - bd / 2], [z + bd / 2, face]] as const) pile.add(lookBox(bw + 0.004, 0.182, to - from, 0.002), front, at, 0.1 + body - 0.09, (from + to) / 2);
  pile.add(lookSkin([
    lookLoop(bw + 0.01, bd + 0.01, 0.03, h - 0.002, z), lookLoop(bw + 0.006, bd + 0.006, 0.03, h + 0.002, z), lookLoop(bw - 0.02, bd - 0.02, 0.05, h, z),
    lookLoop(bw - 0.026, bd - 0.026, 0.05, h - 0.05, z), lookLoop(bw - 0.04, bd - 0.04, 0.05, h - 0.15, z), lookLoop(bw - 0.09, bd - 0.09, 0.05, h - 0.17, z), lookLoop(bw * 0.3, bd * 0.3, 0.04, h - 0.172, z),
  ]), lookPlain("#cdd1d3", 0.3, 0.25), at);
  pile.join(tap(style.metalPaint, 0.3), lookMove(at, h, -d / 2 + 0.07));
  return pile;
}

/** Doors or drawers over a front `w` wide and `h` high from `y` up. */
function fronts(pile: LookPile, w: number, h: number, y: number, z: number, paint: LookPaint, metal: LookPaint, columns: number, rows: number): void {
  const wide = (w - 0.006) / columns, tall = (h - 0.006) / rows;
  across(columns, wide).forEach((x, c) => {
    for (let r = 0; r < rows; r++) {
      const at = y + 0.003 + (r + 0.5) * tall;
      pile.add(lookBox(wide - 0.006, tall - 0.006, 0.02, 0.005), paint, x, at, z);
      if (rows > 1) {
        pile.add(lookBox(Math.min(0.2, wide * 0.45), 0.012, 0.022, 0.005), metal, x, at + tall * 0.26, z + 0.02);
      } else {
        const side = columns === 1 || c % 2 === 0 ? 1 : -1;
        pile.add(lookBox(0.012, Math.min(0.16, tall * 0.4), 0.022, 0.005), metal, x + side * (wide / 2 - 0.04), at + (y > 0 ? tall * 0.22 : -tall * 0.22), z + 0.02);
      }
    }
  });
}

function upper([w, h, d]: LookSize, style: LookStyle, wood: string | undefined): LookPile {
  const pile = new LookPile(), front = lookTinted(style.unitPaint, wood);
  if (h > 1.5) {
    // A larder: a door over a door, on the foot the counters have.
    const low = 0.1, split = Math.min(1.35, h * 0.62), columns = lots(1, w / 0.6);
    pile.add(lookBox(w - 0.02, low, d - 0.12, 0.004), style.softBlack, 0, low / 2, -0.04);
    pile.add(lookBox(w - 0.004, h - low, d - 0.03, 0.004), front, 0, (h + low) / 2, -0.015);
    fronts(pile, w, split - low, low, d / 2 - 0.018, front, style.metalPaint, columns, 1);
    const over = new LookPile();
    fronts(over, w, h - split, 0, d / 2 - 0.018, front, style.metalPaint, columns, 1);
    pile.join(over, lookMove(0, split, 0));
    return pile;
  }
  pile.add(lookBox(w - 0.004, h, d - 0.03, 0.004), front, 0, h / 2, -0.015);
  fronts(pile, w, h, 0, d / 2 - 0.018, front, style.metalPaint, lots(1, w / 0.45), 1);
  return pile;
}

interface FridgeDoor {
  x: number;
  low: number;
  high: number;
  wide: number;
  hingesRight?: boolean;
  drawer?: boolean;
  /** The freezer's: it stays shut in the app too. */
  freezer?: boolean;
}

/** The freezer is a drawer under a wide one and a door over a narrow one. */
function fridgeDoors(w: number, h: number): FridgeDoor[] {
  if (h < 1) return [{ x: 0, low: 0.05, high: h, wide: w }];
  if (w > 0.82) {
    const split = h * 0.36;
    return [{ x: -w / 4, low: split, high: h, wide: w / 2 }, { x: w / 4, low: split, high: h, wide: w / 2, hingesRight: true }, { x: 0, low: 0.05, high: split, wide: w, drawer: true, freezer: true }];
  }
  const split = h * 0.68;
  return [{ x: 0, low: 0.05, high: split, wide: w }, { x: 0, low: split, high: h, wide: w, freezer: true }];
}

function fridge([w, h, d]: LookSize): LookPile {
  const pile = new LookPile();
  pile.add(lookBox(w - 0.06, 0.05, d - 0.08, 0.004), LOOK_BLACK, 0, 0.025, -0.02);
  pile.add(lookBox(w - 0.006, h - 0.04, d - 0.06, 0.01), lookPlain("#a5a9ac", 0.5, 0.1), 0, h / 2 + 0.02, -0.03);
  const doors = fridgeDoors(w, h);
  // The freezer's first, as the app has them.
  for (const door of [...doors.filter((one) => one.freezer), ...doors.filter((one) => !one.freezer)]) {
    const tall = door.high - door.low, drawer = door.drawer === true, way = door.hingesRight ? -1 : 1;
    const y = (door.low + door.high) / 2, z = d / 2 - 0.03, x = door.x;
    pile.add(lookBox(door.wide - 0.008, tall - 0.008, 0.055, 0.014), STEEL, x, y, z);
    const long = drawer ? door.wide * 0.7 : Math.min(0.5, tall * 0.6), hx = drawer ? x : x + way * (door.wide / 2 - 0.05), hy = drawer ? y + tall / 2 - 0.07 : y;
    pile.add(lookBox(drawer ? long : 0.018, drawer ? 0.018 : long, 0.018, 0.007), LOOK_CHROME, hx, hy, z + 0.052);
    for (const s of SIDES) pile.add(lookBox(0.014, 0.014, 0.034, 0.004), LOOK_CHROME, hx + (drawer ? s * long * 0.42 : 0), hy + (drawer ? 0 : s * long * 0.42), z + 0.034);
  }
  return pile;
}

/** An espresso maker: a head over its cup, beans on top. */
function coffeeMachine([w, sy, d]: LookSize, style: LookStyle): LookPile {
  const pile = new LookPile(), h = sy * 0.86, z = d * 0.16, headDeep = d * 0.92;
  const low = h * 0.66 - 0.055 * Math.min(1, sy / 0.42), k = Math.min(1.25, Math.max(0.5, (low - 0.05) / 0.17));
  pile.add(lookBox(w, 0.036, d, 0.012), LOOK_BLACK, 0, 0.018, 0);
  pile.add(lookBox(w - 0.004, h - 0.06, d * 0.36, 0.018), STEEL, 0, h / 2 - 0.01, -d * 0.31);
  pile.add(lookBox(w, h * 0.32, headDeep, 0.022), STEEL, 0, h * 0.84, 0);
  // The tray under the cup.
  pile.add(lookBox(w * 0.82, 0.008, d * 0.56, 0.003), LOOK_CHROME, 0, 0.039, d * 0.17);
  for (let i = 0; i < 8; i++) pile.flat(lookBox(w * 0.74, 0.003, 0.006, 0.001), LOOK_BLACK, 0, 0.0445, d * (0.17 + (i / 7 - 0.5) * 0.46));
  const under = h * 0.68, front = headDeep / 2;
  pile.add(lookPost(0.036 * k, under - low - 0.012 * k, 0.036 * k, 26), LOOK_BLACK, 0, (under + low + 0.012 * k) / 2, z);
  pile.add(lookPost(0.011 * k, 0.03 * k, 0.008 * k, 14), LOOK_CHROME, 0, low + 0.012 * k, z);
  pile.add(lookBox(0.018 * k, 0.02 * k, d * 0.36, 0.008), style.woodPaint, 0, under - 0.024 * k, z + d * 0.24, [0.06, -0.5, 0]);
  const dial = 0.024 * Math.min(1.1, w / 0.24);
  pile.add(lookPost(dial, 0.018, dial, 26), LOOK_CHROME, -w * 0.3, h * 0.86, front + 0.006, FRONT);
  pile.add(lookBox(w * 0.42, 0.034, 0.004, 0.0015), GLASS, w * 0.2, h * 0.86, front);
  // The beans in their glass.
  const r = Math.min(0.058, w * 0.22), top = sy - h;
  pile.add(lookPost(r * 0.94, top * 0.62, r * 0.84, 28), lookPlain("#4a2d1a", 0.55), -w * 0.16, h + top * 0.3, -d * 0.16);
  pile.add(lookPost(r, top * 0.36, r * 0.95, 28), lookPlain("#b9c4c6", 0.12), -w * 0.16, h + top * 0.76, -d * 0.16);
  pile.add(lookPost(r * 1.06, 0.008, r * 1.06, 28), LOOK_BLACK, -w * 0.16, sy - 0.004, -d * 0.16);
  // A light that is out.
  pile.flat(lookPost(0.004, 0.004, 0.004, 10), lookPlain("#3a3d42", 0.4), w * 0.2, h * 0.86, front + 0.002, FRONT);
  return pile;
}
