// The map editor's real 3D look (three.js), the Model view's and the Both
// view's right side when the dock's look is 3D, and the furniture picker's
// small pictures. This file and three.js load on their own, the first time
// either is asked for (`scene3d-load.ts`), so neither the panel's entry nor
// the editor's own chunk carries them.
//
// The scene is the floor shown, every room of it, in the look the iPhone app
// has (`look/`): each floor laid with its carpet, boards or tiles, walls with
// their skirting, frames, doors and glass, and the things in the rooms as the
// look's own pieces at each thing's real size, all in the home's style
// (`decor`) and each room's and thing's own colours; a thing the look has no
// piece for as the furniture catalog's model (`furniture.ts`) in the same
// cloth and wood, one with no model as a plain box, a hidden thing nowhere;
// a wall between the camera and its room stepped down out of the way, like a
// doll's house (`stepWalls`); the
// picked room's floor or each picked thing's box outlined in the editor's
// blue; and each light on the floor as a real light at its pin, lit as Home
// Assistant says it is. Drag to orbit, middle or right drag to move over the
// floor, scroll or pinch to zoom; a click
// hands the page what it met (`onPick`), a thing, a light or a room, and
// whether Cmd or Ctrl was held. The pointer resting on the view hands the
// page what a click there would meet (`onHover`), and the page has the
// view mark its hover, from here, the plan or a list row, in a paler blue
// than the pick (`setHover`).
//
// The plan's x stays x, the plan's y becomes z, and up is y; a thing's turn
// is a turn about up by the same angle, a model's front its +z. By day a sun
// comes in, where the real sun is (`sun.ts`), by night a faint moon
// (`look/light.ts`); a soft sky all round stands in for the light a room's walls bounce
// about, so a shadow is never pure black. A ceiling light shines down in a
// soft cone, any other light every way. A light a lamp holds has no bulb of
// its own drawn: it shines from inside the lamp, which casts no shadow so
// its shade never closes the light in, and the shade glows while it is on;
// a click on either picks the lamp. Any other device a thing holds has no
// pin of its own here either (no device but a light is drawn in 3D), and a
// TV holding one glows its screen a soft cool white while it is on,
// playing, paused or buffering. The finished picture is shaded in
// its corners and under its things (ambient occlusion) and its bulbs glow
// past their edges. The numbers were tuned by eye on a real scanned room.
//
// All of that is High. Low (`quality.ts`, the View menu's 3D quality, Auto
// picking it on weak hardware) leaves out the occlusion and the glow,
// smooths edges less, draws fewer pixels and fewer shadows; a view switches
// between them as it runs (`setQuality`). When the browser takes the
// drawing context away, a tablet's background tab for one, the view stands
// still and tells the page (`onContextLost`), and when it is given back the
// page makes a new view where this one's camera was (`onContextRestored`).
//
// Nothing here reads `import.meta`: the furniture folder's address is handed
// in (`base`), from the panel's entry.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { CopyShader } from "three/addons/shaders/CopyShader.js";
import { homeMapHeldPins } from "./edit-ops.js";
import { homeMapFrameFit } from "./frame-fit.js";
import { type HomeMapSky } from "./sun.js";
import { type HomeMapFurniturePiece, homeMapLampPiece, homeMapPiece, homeMapPieceIn, homeMapPieceOf } from "./furniture.js";
import { type HomeMapStairShape, homeMapStairBlocks, homeMapStairShape, homeMapStairTop } from "./furniture-rules.js";
import { type HomeSegment, homeDownStairsDrawn, homeOneWallsOf, homeStandingCorners } from "./geometry.js";
import { type LookStanding, type LookThing, lookFurnished, lookInside } from "./look/furnish.js";
import { type LookHour, lookHour, lookSkyPicture } from "./look/light.js";
import { type LookDraw, type LookModel, HOME_MAP_TINTED_MATERIALS, LookSurface, lookDraws, lookModelOf, lookModelPile } from "./look/materials.js";
import { lookBox, lookFace } from "./look/mesh.js";
import { LookPile, lookPieceOf, lookPile, lookTelevisionPicture } from "./look/pieces.js";
import { type LookRoomPlan, type LookWallLine, type LookWallPlan, LOOK_ROOM_HEIGHT, lookRoomPlan, lookRoomShell, lookShortWalls, lookTwiceDrawn } from "./look/rooms.js";
import { LookStyle, lookColoursOf, lookFinishOf, lookFloorPaint, lookPlain, lookTinted } from "./look/style.js";
import { type HomeMapDecor, type HomeMapFloor, type HomeMapObject, type HomeMapPin, type HomeMapRoom, type HomeMapStates, type HomePoint, homeMapPinLook, isHomeMapPartColor, sameHomeMapId } from "./model.js";
import { type HomeMapQuality, type HomeMapQualitySettings, HOME_MAP_SLOW_FRAME_MS, homeMapMedianFrame, homeMapQualitySettings } from "./quality.js";

/** What the 3D look draws. */
export interface HomeMap3DInput {
  floor: HomeMapFloor;
  /** Home Assistant's states, or undefined to draw every light off. */
  states: HomeMapStates | undefined;
  /** The home's style: its walls, floors and fabrics. */
  decor?: HomeMapDecor | undefined;
  /** The picked room, the picked things (one or several, in any rooms), each
   * by its room and its place in that room's list, or the picked wall, door or
   * window. */
  mark: { roomId: string } | { things: readonly { roomId: string; object: number }[] } | { piece: Extract<HomeMap3DPick, { kind: "wall" | "opening" }> } | undefined;
  /** The sun and the sky (`sun.ts`). At night only the lights light the
   * rooms. */
  sky: HomeMapSky;
  /** Which way stairs with no `goes` of their own go on this floor: the
   * map's pick (`homeMapFloorStairsGoDown`), which needs the other floors.
   * Absent: up. Stairs going down go down through a hole cut in the floor. */
  stairsDown?: boolean;
}

// ── models ───────────────────────────────────────────────────────────────

const models = new Map<string, Promise<LookModel | undefined>>();
let loader: GLTFLoader | undefined;

/** A piece's model from the furniture folder at `base`, read once into points
 * and kept; undefined when it cannot be read. */
function loadModel(base: string, id: string): Promise<LookModel | undefined> {
  const url = new URL(`${id}.glb`, base).href;
  let model = models.get(url);
  if (model === undefined) {
    loader ??= new GLTFLoader();
    model = loader.loadAsync(url).then(
      (gltf) => {
        const read = lookModelOf(gltf.scene);
        disposeTree(gltf.scene);
        return read;
      },
      () => undefined,
    );
    models.set(url, model);
  }
  return model;
}

/** A flight of stairs made to a thing's box, width, depth and height, its
 * foot's middle at the origin and its front towards +z: its steps
 * (`homeMapStairBlocks`) rising from the front, each a block from the floor up
 * to its tread, or going down from the floor. */
function flightPile(shape: HomeMapStairShape, [w, d, h]: readonly [number, number, number], down: boolean, style: LookStyle, wood: string | undefined): LookPile {
  const pile = new LookPile(), tread = lookTinted(style.woodPaint, wood);
  const side = { ...tread, tint: tread.tint.map((v) => v * 0.881) as [number, number, number] };
  const blocks = homeMapStairBlocks(shape, w, d);
  blocks.forEach((step, i) => {
    // Up, a block from the floor up to its tread; down, from the floor
    // below (h under this one) up to its tread.
    const top = homeMapStairTop(i, blocks.length, h, down);
    const bottom = down ? -h : 0, tall = Math.max(top - bottom, 0.005), deep = step.back - step.front, wide = step.x1 - step.x0;
    const x = (step.x0 + step.x1) / 2, z = d / 2 - (step.front + step.back) / 2;
    // Its tread stands out a little over the step before it.
    const before = blocks[i - 1], over = 0.015;
    const across = before === undefined ? 0 : Math.sign((before.x0 + before.x1) / 2 - x) * (Math.min(before.x1, step.x1) - Math.max(before.x0, step.x0) < 0.01 ? 1 : 0);
    const along = across !== 0 ? 0 : before !== undefined && before.front >= step.back - 0.001 ? -1 : 1;
    pile.add(lookBox(Math.max(wide - (across === 0 ? 0.02 : 0), 0.01), Math.max(tall - 0.025, 0.004), Math.max(deep - (across === 0 ? 0 : 0.02), 0.01), 0.001), side, x, bottom + Math.max(tall - 0.025, 0.004) / 2, z);
    if (tall > 0.03) pile.add(lookBox(wide + (across === 0 ? 0 : over), 0.025, deep + (across === 0 ? over : 0), 0.006), tread, x + (across * over) / 2, top - 0.0125, z + (along * over) / 2);
  });
  return pile;
}

// ── colours ──────────────────────────────────────────────────────────────

const BLUE = 0x5b8def;
/** The hover's mark, paler than the pick's blue. */
const HOVER = 0xa8c6ff;
/** A thing with no piece and no model: a plain box. */
const BOX = lookPlain("#8a7f72", 0.85);

/** The high sun's strength, and the day sky's, tuned by eye against the app. */
const SUN_LIGHT = 2.6;
const SKY_LIGHT = 1;

/** How fast a lamp's light falls off, less than a bulb's own 2: the light its
 * room's walls bounce about reaches further than the lamp's own. */
const LAMP_DECAY = 1.4;

/** A light's brightest, in candela, as tuned on a real lamp. */
const LAMP_CANDELA = 9;
/** A ceiling light's brightest straight down, in candela: its light goes
 * into a cone rather than every way, so the same bulb is brighter under it,
 * tuned by eye against the lamps. */
const SPOT_CANDELA = 20;
/** A ceiling light's cone, from straight down to its edge, and how much of
 * that is a soft edge: half the light is gone about 34 degrees out, a beam
 * of about 68 degrees as a real downlight's. */
const SPOT_ANGLE = Math.PI / 3;
const SPOT_PENUMBRA = 0.9;
/** A ceiling light's faint glow every way, as a share of a lamp's, for the
 * light a real ceiling and its shade spill round the fitting: without it the
 * walls above the cone are black. */
const SPOT_FILL = 0.35;
// What the lit lights' shadows may cost, in shadow maps drawn, the
// brightest light first, is the quality's (`homeMapQualitySettings`): a
// ceiling light's shadow is one map, a lamp's six (one for each way it
// shines). The maps are drawn again only when the scene changes, a thing
// dragged on the plan for one, never when the view turns, so this is what
// that drag pays each frame; High's 24 is what the four shadowed lamps of
// before cost, now shared so that four ceiling lights and three lamps all
// cast. And only so many lit lights cast, each one more shadow map every lit
// surface reads each frame, and one more of the few textures a material may
// read.
/** How far a lamp's shadow edge spreads, in shadow map texels: a real shade
 * is a hand wide, so its shadows fade over a few centimetres, never a cut. */
const SHADOW_SOFTNESS = 5;
/** How high a wall that is in the way stands, in meters. */
const STUB = 0.1;
/** How high the walls between rooms stand while the whole floor shows. */
const INNER = 1.15;
/** Auto's check of a new view's speed: the frames left out first, while
 * shaders compile and models load, and the frames timed after them. */
const SPEED_SKIP = 6;
const SPEED_FRAMES = 9;

/** A colour temperature as a bulb's colour, close enough for a bulb. */
export function homeMapKelvinColor(kelvin: number): [number, number, number] {
  const t = kelvin / 100;
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  const c = (v: number) => Math.max(0, Math.min(255, v)) / 255;
  return [c(r), c(g), c(b)];
}

/** How a light pin shines: how bright (0 off, 1 full) and its colour, from
 * `rgb_color`, else `color_temp_kelvin`, else a warm 2700 K bulb. */
export function homeMapLampOf(pin: HomeMapPin, states: HomeMapStates | undefined): { level: number; rgb: [number, number, number] } {
  const look = homeMapPinLook(pin.entityId, states);
  const level = look.kind === "light" && look.on ? (look.brightness ?? 1) : 0;
  const attributes = states?.[pin.entityId]?.attributes;
  const rgb = attributes?.rgb_color;
  const kelvin = attributes?.color_temp_kelvin;
  if (Array.isArray(rgb) && rgb.length >= 3 && rgb.slice(0, 3).every((v) => typeof v === "number" && Number.isFinite(v))) {
    return { level, rgb: [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255].map((v) => Math.max(0, Math.min(1, v))) as [number, number, number] };
  }
  if (typeof kelvin === "number" && Number.isFinite(kelvin) && kelvin > 0) return { level, rgb: homeMapKelvinColor(kelvin) };
  return { level, rgb: homeMapKelvinColor(2700) };
}

const isLight = (pin: HomeMapPin) => pin.entityId.startsWith("light.");

// ── the rooms ────────────────────────────────────────────────────────────

/** A wall as it stands now. */
interface WallNow {
  roomId: string;
  /** Its place in the room's walls, and the doors and windows the room
   * recorded in it. */
  wall: number;
  openings: readonly number[];
  /** The way into its room, and its middle. */
  inward: HomePoint;
  middle: HomePoint;
  plan: LookWallPlan;
  height: number;
  /** How high it stands, and should. */
  now: number;
  target: number;
  /** What steps down, and what hangs on it and hides. */
  base: THREE.Group;
  hung: THREE.Group;
}

/** A wall on the same line as a longer one and inside its span adds
 * nothing. */
function covers(big: HomeSegment, small: HomeSegment): boolean {
  const [ax, ay] = big.a;
  const [bx, by] = big.b;
  const len = Math.hypot(bx - ax, by - ay);
  const sLen = Math.hypot(small.b[0] - small.a[0], small.b[1] - small.a[1]);
  if (len <= sLen) return false;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  return [small.a, small.b].every((p) => {
    const along = (p[0] - ax) * ux + (p[1] - ay) * uy;
    const off = Math.abs((p[0] - ax) * uy - (p[1] - ay) * ux);
    return off < 0.03 && along > -0.03 && along < len + 0.03;
  });
}

/** A room's floor and wall colours (sRGB, `#RRGGBB`): its own `floorColor` and
 * `wallColor` when it has them, else what the home's style gives a floor laid
 * as this one is, and its walls. */
export function homeMapRoomColors(room: HomeMapRoom, decor?: HomeMapDecor): { floor: string; wall: string } {
  const style = new LookStyle(lookColoursOf(decor));
  const hex = (tint: readonly number[]) => `#${tint.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
  return {
    floor: isHomeMapPartColor(room.floorColor) ? room.floorColor.toUpperCase() : hex(lookFloorPaint(lookFinishOf(room, decor), undefined, style).tint),
    wall: isHomeMapPartColor(room.wallColor) ? room.wallColor.toUpperCase() : hex(style.wallPaint.tint),
  };
}

/** One wall of a room as the 3D look stands it: its line, which side the room
 * lies, how thick, and the doors and windows cut out of it, whichever room
 * recorded them, along its line and up from the floor. `wall` is its place in
 * the room's walls; a cut's `opening` is its place in this room's openings, for
 * one the room recorded itself. */
export interface HomeMap3DWall extends LookWallLine {
  cuts: { s0: number; s1: number; z0: number; z1: number; window: boolean; opening?: number }[];
}

/**
 * A room's walls as the 3D look stands them. Walls of two rooms a few
 * centimeters apart share one line (`homeOneWallPlaces`), each taking its side
 * of it, so each room shows its own wall's colour. Every door and window on the
 * floor cuts every wall on its line, as the plan does, so a door one room
 * recorded opens the wall its neighbour holds too. Doors that overlap make one
 * opening.
 */
export function homeMapRoomWalls3D(room: HomeMapRoom, floor: Pick<HomeMapFloor, "rooms">): HomeMap3DWall[] {
  const n = Math.max(room.outline.length, 1);
  const cx = room.outline.reduce((s, p) => s + p[0], 0) / n;
  const cy = room.outline.reduce((s, p) => s + p[1], 0) / n;
  const height = room.height > 0 ? room.height : LOOK_ROOM_HEIGHT;
  const all = homeOneWallsOf(floor, room);
  const out: HomeMap3DWall[] = [];
  all.forEach((w, wall) => {
    if (all.some((o, j) => j !== wall && covers(o, w))) return;
    const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    if (len < 0.01) return;
    const ux = (w.b[0] - w.a[0]) / len;
    const uy = (w.b[1] - w.a[1]) / len;
    // The room's side of this wall, so a wall between the camera and the
    // room can fade: the side the room is on just beside the wall's middle.
    // A wall inside its room has it on both, and takes the side of the middle
    // of the outline.
    let nx = -uy;
    let nz = ux;
    const [mx, my] = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
    const ahead = lookInside([mx + nx * 0.1, my + nz * 0.1], room.outline);
    const behind = lookInside([mx - nx * 0.1, my - nz * 0.1], room.outline);
    if (ahead === behind ? (cx - w.a[0]) * nx + (cy - w.a[1]) * nz < 0 : behind) {
      nx = -nx;
      nz = -nz;
    }
    const thick = w.t > 0 ? w.t : 0.1;
    const cuts: HomeMap3DWall["cuts"] = [];
    for (const other of floor.rooms) {
      other.openings.forEach((o, index) => {
        const off = (p: readonly number[]) => Math.abs((p[0]! - w.a[0]) * uy - (p[1]! - w.a[1]) * ux);
        if (off(o.a) > 0.2 || off(o.b) > 0.2) return;
        const sa = (o.a[0] - w.a[0]) * ux + (o.a[1] - w.a[1]) * uy;
        const sb = (o.b[0] - w.a[0]) * ux + (o.b[1] - w.a[1]) * uy;
        const s0 = Math.max(0, Math.min(sa, sb));
        const s1 = Math.min(len, Math.max(sa, sb));
        const z0 = Math.max(0, Math.min(o.z0, height));
        const z1 = Math.max(z0, Math.min(o.z1, height));
        if (s1 - s0 <= 0.05) return;
        cuts.push({ s0, s1, z0, z1, window: o.kind === "window", ...(other === room ? { opening: index } : {}) });
      });
    }
    cuts.sort((p, q) => p.s0 - q.s0);
    // Doors that overlap, as two rooms record one door, make one opening.
    const merged: HomeMap3DWall["cuts"] = [];
    for (const cut of cuts) {
      const last = merged[merged.length - 1];
      if (last !== undefined && !last.window && !cut.window && cut.s0 < last.s1) {
        last.s1 = Math.max(last.s1, cut.s1);
        last.z0 = Math.min(last.z0, cut.z0);
        last.z1 = Math.max(last.z1, cut.z1);
        if (cut.opening !== undefined) last.opening = cut.opening;
      } else merged.push({ ...cut });
    }
    // On a shared line each room's wall stands on its own side of it.
    const own = w.joined ? thick / 2 : thick;
    const shift = w.joined ? thick / 4 : 0;
    out.push({ wall, ax: w.a[0] + nx * shift, ay: w.a[1] + nz * shift, len, ux, uy, nx, nz, thick: own, full: thick, cuts: merged });
  });
  return out;
}

/** A stairwell a flight going down stands in: its drawn box's corners on
 * the plan (`homeDownStairsDrawn`), how deep it goes, the flight's height,
 * and whether the floor has a hole over it. */
export interface HomeMapWell {
  corners: HomePoint[];
  depth: number;
  hole: boolean;
}

/** The wells of a room's stairs that go down (`homeMapStairsGoDown`), the
 * floor's pick `floorDown` for stairs with no `goes`. */
export function homeMapRoomWells(room: HomeMapRoom, floorDown: boolean): HomeMapWell[] {
  return room.objects.filter((o) => o.hidden !== true && objectGoesDown(o, floorDown)).map((o) => {
    const drawn = homeDownStairsDrawn(room, o);
    return {
      corners: homeStandingCorners(drawn.object).map(([x, y]) => [round3(x), round3(y)] as HomePoint),
      depth: round3(Math.max(o.size[2], 0.05)),
      hole: drawn.hole,
    };
  });
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** Whether a thing is stairs going down: its own `goes`, else the floor's
 * pick. */
function objectGoesDown(object: HomeMapObject, floorDown: boolean): boolean {
  if (object.kind !== "stairs") return false;
  return object.goes === undefined ? floorDown : object.goes === "down";
}

/** What one room is built from: its things as pieces of the look know them, its
 * plan, and what cuts its floor. */
interface RoomPlan {
  plan: LookRoomPlan;
  wells: HomeMapWell[];
}

/** What drawing a floor needs of its rooms together, worked out once a floor. */
interface FloorPlan {
  lines: Map<string, HomeMap3DWall[]>;
  twice: Set<string>;
}

function floorPlanOf(floor: Pick<HomeMapFloor, "rooms">): FloorPlan {
  return { lines: new Map(floor.rooms.map((r) => [r.id, homeMapRoomWalls3D(r, floor)])), twice: lookTwiceDrawn(floor) };
}

/** A room's shown things, by their places in its list. */
function thingsOf(room: HomeMapRoom): LookThing[] {
  return room.objects.flatMap((object, index) => (object.hidden === true ? [] : [{ index, object, model: homeMapPieceIn(object, room)?.id }]));
}

function roomPlanOf(room: HomeMapRoom, floor: Pick<HomeMapFloor, "rooms">, { lines, twice }: FloorPlan, floorDown: boolean): RoomPlan {
  const others = floor.rooms.flatMap((r) => (r === room ? [] : lines.get(r.id) ?? []));
  return { plan: lookRoomPlan(room, floor, lines.get(room.id) ?? [], others, thingsOf(room), twice), wells: homeMapRoomWells(room, floorDown) };
}

/** What one drawing context makes shapes with. */
interface Tools {
  surface: LookSurface;
  /** The windows' glass, one for all, lit as the hour has it. */
  glass: THREE.MeshBasicMaterial;
  pane: THREE.BoxGeometry;
  unseen: THREE.MeshBasicMaterial;
}

/** A shape's draws as meshes; what shines gets `lit`. */
function meshesOf(draws: readonly LookDraw[], surface: LookSurface, lit?: (glow: number) => THREE.Material): THREE.Mesh[] {
  return draws.map(({ geometry, casts, thin, glow }) => {
    const mesh = new THREE.Mesh(geometry, (glow > 0 ? lit?.(glow) : undefined) ?? (thin ? surface.cloth : surface.opaque));
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    return mesh;
  });
}

/** One room's floor and walls. A wall picks itself, and each door and window
 * this room recorded has an unseen box in its hole that picks it. Each well
 * (stairs going down) is cut out of the floor when it lies inside the room;
 * only the steps show under it. */
function buildRoom(room: HomeMapRoom, { plan, wells }: RoomPlan, style: LookStyle, decor: HomeMapDecor | undefined, { surface, glass, pane, unseen }: Tools): { group: THREE.Group; walls: WallNow[] } {
  const group = new THREE.Group();
  const triangles: HomePoint[][] = [];
  if (room.outline.length >= 3) {
    const ring = (points: readonly HomePoint[]) => points.map(([x, y]) => new THREE.Vector2(x, y));
    // A hole the floor's outline does not hold would tear the floor; a well
    // too big for its room even cut down is drawn without one.
    const outer = ring(room.outline), holes = wells.filter((w) => w.hole).map((w) => ring(w.corners));
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    for (const hole of holes) if (!THREE.ShapeUtils.isClockWise(hole)) hole.reverse();
    const points = [outer, ...holes].flat();
    for (const face of THREE.ShapeUtils.triangulateShape(outer, holes)) triangles.push(face.map((i) => [points[i]!.x, points[i]!.y] as HomePoint));
  }
  const shell = lookRoomShell(room, plan, triangles, style, decor);
  for (const mesh of meshesOf(lookDraws(shell.floor), surface)) {
    mesh.castShadow = false;
    group.add(mesh);
  }
  const walls = shell.walls.map(({ plan: wall, pose, base, hung, leaves, panes }): WallNow => {
    const now: WallNow = {
      roomId: room.id, wall: wall.wall, openings: wall.cuts.flatMap((c) => c.opening ?? []), inward: wall.inward, plan: wall, height: plan.height, now: plan.height, target: plan.height,
      middle: [wall.at[0] + (wall.inward[1] * (wall.first + wall.last)) / 2, wall.at[1] - (wall.inward[0] * (wall.first + wall.last)) / 2],
      base: new THREE.Group(), hung: new THREE.Group(),
    };
    // Each shape is moved to the plan once, so a wall is one draw and its
    // stepping down one number.
    const placed = (pile: LookPile) => { const out = new LookPile(); out.join(pile, pose); return meshesOf(lookDraws(out), surface); };
    for (const mesh of placed(base)) {
      mesh.userData.pick = { kind: "wall", roomId: room.id, wall: wall.wall } satisfies HomeMap3DPick;
      now.base.add(mesh);
    }
    const hangs = placed(hung);
    if (hangs.length > 0) now.hung.add(...hangs);
    for (const mesh of hangs) mesh.userData.pick = { kind: "wall", roomId: room.id, wall: wall.wall } satisfies HomeMap3DPick;
    for (const { opening, pile } of leaves) for (const mesh of placed(pile)) {
      mesh.userData.pick = { kind: "opening", roomId: room.id, opening } satisfies HomeMap3DPick;
      now.hung.add(mesh);
    }
    const angle = Math.atan2(wall.inward[0], wall.inward[1]);
    const stand = (mesh: THREE.Mesh, x: number, y: number, w: number, h: number, d: number) => {
      mesh.position.set(wall.at[0] + wall.inward[1] * x, y, wall.at[1] - wall.inward[0] * x);
      mesh.rotation.y = angle;
      mesh.scale.set(w, h, d);
      return mesh;
    };
    // One pane for the two halves of a wall two rooms share.
    for (const { x, y, w, h } of panes) if (wall.cuts.some((c) => c.window && c.opening !== undefined && Math.abs((c.s0 + c.s1) / 2 - x) < 0.01)) now.hung.add(stand(new THREE.Mesh(pane, glass), x, y, w, h, 0.012));
    for (const c of wall.cuts) {
      if (c.opening === undefined || c.z1 - c.z0 <= 0.01) continue;
      const hole = stand(new THREE.Mesh(pane, unseen), (c.s0 + c.s1) / 2, (c.z0 + c.z1) / 2, c.s1 - c.s0, c.z1 - c.z0, Math.max(wall.thick * 2, 0.12));
      hole.visible = false;
      hole.userData.pick = { kind: "opening", roomId: room.id, opening: c.opening } satisfies HomeMap3DPick;
      now.base.add(hole);
    }
    now.hung.userData.hides = true;
    group.add(now.base, now.hung);
    return now;
  });
  return { group, walls };
}

/** What a room's structure is built from, as text, its colours too: built
 * again only when it changes, so a colour picked for one room builds that
 * room alone, and a room moving rebuilds only the walls it reaches. */
export function homeMapRoomKey(room: HomeMapRoom, floor: Pick<HomeMapFloor, "rooms"> = { rooms: [room] }, decor?: HomeMapDecor): string {
  return roomKeyOf(room, roomPlanOf(room, floor, floorPlanOf(floor), false), decor);
}

function roomKeyOf(room: HomeMapRoom, plan: RoomPlan, decor: HomeMapDecor | undefined): string {
  const colors = homeMapRoomColors(room, decor);
  return JSON.stringify([room.outline, plan, lookFinishOf(room, decor), colors.floor, colors.wall, room.wallColor === undefined, decor ?? null]);
}

/** Free a group's geometry and materials. */
function disposeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.geometry !== undefined) mesh.geometry.dispose();
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(material)) material.forEach((m) => m.dispose());
    else material?.dispose();
  });
}

// ── the scene ────────────────────────────────────────────────────────────

/** A shape made once for every thing that looks the same, six chairs for one,
 * and freed with the last of them. */
interface Shape {
  key: string;
  draws: LookDraw[];
  uses: number;
}

/** A thing drawn: the group placed at its middle, foot and turn. */
interface Thing {
  /** The catalog piece it draws as, none for a plain box. */
  piece: HomeMapFurniturePiece | undefined;
  group: THREE.Group;
  /** What it is built from, as text. */
  key: string;
  /** Its shape, filled in once its model loads if it needs one. */
  shape?: Shape;
  body?: THREE.Object3D;
  /** The pin of the light this lamp holds, or none. */
  holds?: string;
  /** A lamp holding a light: its shade's own material, which glows while the
   * light is on. */
  shade?: THREE.MeshStandardMaterial;
  /** The entity of the device this thing holds, any kind, or none: a TV's
   * screen glows while it is on. */
  device?: string;
  /** A TV holding a device: its screen's own material. */
  screen?: THREE.MeshStandardMaterial;
  /** Whether its screen glows now, as Home Assistant last said. */
  screenOn: boolean;
}

/** A TV's screen while its device is on: a soft cool white, under the
 * bloom's threshold so it lights the screen rather than flaring. */
const SCREEN_GLOW = 0xd6e4ff;
const SCREEN_GLOW_LEVEL = 0.6;
/** The catalog's kind of a TV. */
const TV = "television";

/** Whether the device a TV holds is on as a screen is: a media player on,
 * playing, paused or buffering, a switch or anything else on; off, idle,
 * standby, unavailable, unknown or no state at all leave it dark. */
export function homeMapScreenOn(entityId: string | undefined, states: HomeMapStates | undefined): boolean {
  const state = entityId === undefined ? undefined : states?.[entityId]?.state;
  return state === "on" || state === "playing" || state === "paused" || state === "buffering";
}

/** A lit shade's brightness for each candela its light gives: it reads as lit
 * through its fabric with a soft glow round it. */
const SHADE_GLOW = 0.6;

/** A TV's screen lit or dark as its `screenOn` says. */
function lightScreen({ screen, screenOn }: Thing): void {
  if (screen === undefined) return;
  screen.emissive.set(SCREEN_GLOW);
  screen.emissiveIntensity = screenOn ? SCREEN_GLOW_LEVEL : 0;
}

/** A wall as high as it stands now; what hangs on it only while it is whole. */
function standWall({ base, hung, now, height }: WallNow): void {
  base.scale.y = Math.max(now / height, 1e-3);
  hung.visible = now > height - 0.05;
}

/** The light of a soft sky all round, for the light a room's walls bounce
 * about, so a shadow is never pure black. */
function skyLight(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const picture = new THREE.DataTexture(lookSkyPicture(64, 32), 64, 32);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.mapping = THREE.EquirectangularReflectionMapping;
  picture.magFilter = picture.minFilter = THREE.LinearFilter;
  picture.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const made = pmrem.fromEquirectangular(picture);
  pmrem.dispose();
  picture.dispose();
  return made;
}

/** What a click on the 3D look found: a thing by its place in its room's
 * list, a room (its floor), a wall, a door or window, or a
 * light's pin. */
export type HomeMap3DPick =
  | { kind: "object"; roomId: string; object: number }
  | { kind: "room"; roomId: string }
  | { kind: "wall"; roomId: string; wall: number }
  | { kind: "opening"; roomId: string; opening: number }
  | { kind: "pin"; pinId: string };

/** A drag on a handle of the picked door, window or wall (`onFaceDrag`): which
 * sides follow (`part`: x -1 its `a` end, 1 its `b` end, z -1 its bottom, 1 its
 * top; both 0 the whole of it), how far along it from `a` to `b` and how far up,
 * in meters from where the drag began, and whether it was let go. */
export interface HomeMapFaceDrag {
  pick: Extract<HomeMap3DPick, { kind: "wall" | "opening" }>;
  part: { x: number; z: number };
  ds: number;
  dz: number;
  done: boolean;
}

/** The handles of a picked piece: a wall's height, a window's four sides, a
 * door's two sides and top, as it stands on the floor. */
export function homeMapFaceHandles(pick: Extract<HomeMap3DPick, { kind: "wall" | "opening" }>, floor: HomeMapFloor): { x: number; z: number }[] {
  if (pick.kind === "wall") return [{ x: 0, z: 1 }];
  const room = floor.rooms.find((r) => sameHomeMapId(r.id, pick.roomId));
  const onFloor = room?.openings[pick.opening]?.kind !== "window";
  return [{ x: -1, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }, ...(onFloor ? [] : [{ x: 0, z: -1 }])];
}

/** A handle's cursor. */
function handleCursor(part: { x: number; z: number }): string {
  if (part.x === 0 && part.z === 0) return "move";
  if (part.z === 0) return "ew-resize";
  return "ns-resize";
}

/** A wall's or a door's or window's upright face: its two ends along the plan
 * and how far up it runs. */
function homeMapPieceFace(floor: HomeMapFloor, pick: HomeMap3DPick | undefined): { a: readonly number[]; b: readonly number[]; z0: number; z1: number } | undefined {
  if (pick?.kind !== "wall" && pick?.kind !== "opening") return undefined;
  const room = floor.rooms.find((r) => sameHomeMapId(r.id, pick.roomId));
  if (room === undefined) return undefined;
  const height = room.height > 0 ? room.height : 2.4;
  if (pick.kind === "wall") {
    const w = homeOneWallsOf(floor, room)[pick.wall];
    return w === undefined ? undefined : { a: w.a, b: w.b, z0: 0, z1: height };
  }
  const o = room.openings[pick.opening];
  return o === undefined ? undefined : { a: o.a, b: o.b, z0: o.z0, z1: Math.min(o.z1, height) };
}

/** A face's four edges as line points, and a pane to wash it. */
function pieceFaceLines(face: NonNullable<ReturnType<typeof homeMapPieceFace>>): number[] {
  const { a, b, z0, z1 } = face;
  return [a[0]!, z0, a[1]!, b[0]!, z0, b[1]!, b[0]!, z1, b[1]!, a[0]!, z1, a[1]!, a[0]!, z0, a[1]!];
}

function pieceFacePane(face: NonNullable<ReturnType<typeof homeMapPieceFace>>, material: THREE.Material): THREE.Mesh {
  const { a, b, z0, z1 } = face;
  const length = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(length, 0.01), Math.max(z1 - z0, 0.01)), material);
  pane.position.set((a[0]! + b[0]!) / 2, (z0 + z1) / 2, (a[1]! + b[1]!) / 2);
  pane.rotation.y = -Math.atan2(b[1]! - a[1]!, b[0]! - a[0]!);
  return pane;
}

/** How far a press may move, in CSS pixels, and still be a click rather
 * than a turn of the view. */
const CLICK_SLOP = 5;
/** A press this near a handle takes it, in CSS pixels. */
const HANDLE_REACH = 13;
/** A light's bulb is small; a click this near its middle still finds it. */
const BULB_REACH = 0.15;

interface Lamp {
  /** A ceiling light shines down in a cone, any other light every way. */
  light: THREE.PointLight | THREE.SpotLight;
  /** A ceiling light's faint glow every way, round its cone. */
  fill?: THREE.PointLight;
  bulb: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
  /** Whether it shines down (a ceiling light), what it was made as. */
  down: boolean;
  /** Held by a lamp: its bulb ball is never drawn, the lamp is. */
  held: boolean;
  /** Its candela when full. */
  peak: number;
  /** The intensity it eases towards. */
  target: number;
}

// ── the finish ───────────────────────────────────────────────────────────

/** How far, in meters, ambient occlusion looks for what shades a point: a
 * room's corners and the floor under a chair darken, a whole wall does not. */
const AO_RADIUS = 0.5;
/** How strongly the occlusion darkens, 1 its full measure. */
const AO_STRENGTH = 0.7;
/** A bulb's glow spreads past it: how much, how far, and how bright a pixel
 * must be (in light before tone mapping, where a lit wall stays under it and
 * a bulb past half its level goes over) to glow. Lower, a room with every
 * light on glowed out into the dark round it. */
const BLOOM_STRENGTH = 0.3;
const BLOOM_RADIUS = 0.45;
const BLOOM_THRESHOLD = 4;
/** A lit bulb's own brightness for each candela its light gives, high
 * enough that a bulb past half its level is over the glow's threshold. */
const BULB_GLOW = 1.5;

/** The scene drawn with its edges smoothed, four samples a pixel, into a
 * target of its own, then copied once into the composer's. Only this draw
 * is smoothed: had the composer's own targets four samples, every full
 * screen pass after it (the occlusion, the glow) would write all four too,
 * which measured more than half the frame. */
class SmoothScenePass extends Pass {
  private readonly target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });

  /** Smooth with `samples` a pixel from the next frame on (`quality.ts`):
   * the target is let go, and three makes it again at its next use, since
   * a target's samples are fixed once it is made. */
  setSamples(samples: number): void {
    if (this.target.samples === samples) return;
    this.target.samples = samples;
    this.target.dispose();
  }
  private readonly copy = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms),
    vertexShader: CopyShader.vertexShader,
    fragmentShader: CopyShader.fragmentShader,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new FullScreenQuad(this.copy);

  constructor(private readonly scene: THREE.Scene, private readonly camera: THREE.Camera) {
    super();
    this.needsSwap = false;
  }

  override render(renderer: THREE.WebGLRenderer, _writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    this.copy.uniforms.tDiffuse!.value = this.target.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    this.quad.render(renderer);
  }

  override setSize(width: number, height: number): void {
    this.target.setSize(width, height);
  }

  override dispose(): void {
    this.target.dispose();
    this.copy.dispose();
    this.quad.dispose();
  }
}

/** The finished light as the page's colours: a paint keeps its own colour, as
 * the app's walls keep theirs, and only what is brighter than white can be is
 * pressed under it, paler the brighter it is (Khronos's neutral curve without
 * the bit it takes off the dark). */
class FinishPass extends Pass {
  private readonly material = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null as THREE.Texture | null } },
    vertexShader: CopyShader.vertexShader,
    fragmentShader: `uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float peak = max(c.r, max(c.g, c.b));
  if (peak > 0.76) {
    float most = 1.0 - 0.0576 / (peak - 0.52);
    c = mix(vec3(most), c * most / peak, 1.0 / (0.15 * (peak - most) + 1.0));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new FullScreenQuad(this.material);

  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    this.material.uniforms.tDiffuse!.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.material.dispose();
    this.quad.dispose();
  }
}

/** What shades nothing round it: what is seen through rather than seen (the
 * house's shadow on the ground) and a bulb, which gives light rather than
 * blocking it and would otherwise ring itself with a grey halo on the wall
 * behind. */
function shadesNothing(o: THREE.Object3D): boolean {
  if (o.userData.bulb === true) return true;
  const material = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
  return material !== undefined && !Array.isArray(material) && material.transparent;
}

/** Ground truth ambient occlusion (GTAO) that leaves out of its depth and
 * normals what shades nothing (`shadesNothing`); three's own pass leaves out
 * only points and lines. Its two shaders its own dispose
 * forgets are freed too. */
class RoomAO extends GTAOPass {
  private readonly hiddenNow: THREE.Object3D[] = [];

  override overrideVisibility(): void {
    this.scene.traverse((o) => {
      if (o.visible && shadesNothing(o)) {
        o.visible = false;
        this.hiddenNow.push(o);
      }
    });
  }

  override restoreVisibility(): void {
    for (const o of this.hiddenNow) o.visible = true;
    this.hiddenNow.length = 0;
  }

  /** The canvas's pixels for each CSS pixel. */
  ratio = 1;

  /** Worked out at one pixel for each CSS pixel, on a sharp screen a quarter of
   * the canvas's: the shading is soft, so the drawn picture loses nothing a
   * person sees, and it cost three of the frame's ten milliseconds at full
   * size. */
  override setSize(width: number, height: number): void {
    super.setSize(Math.max(Math.round(width / this.ratio), 1), Math.max(Math.round(height / this.ratio), 1));
  }

  override dispose(): void {
    super.dispose();
    this.gtaoMaterial.dispose();
    this.blendMaterial.dispose();
  }
}

/** The 3D view's mouse, as on the plan: the middle button moves the view
 * rather than zooms, and any move stays over the floor, so the view still
 * turns round a point on the floor afterwards. */
export function homeMapSetMouse(controls: Pick<OrbitControls, "mouseButtons" | "screenSpacePanning">): void {
  controls.mouseButtons.MIDDLE = THREE.MOUSE.PAN;
  controls.screenSpacePanning = false;
}

export class HomeMapScene3D {
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  /** What is drawn over the finished scene, after the occlusion and before
   * the glow: the picked outline, which neither shades nor glows. */
  private readonly overlay = new THREE.Scene();
  /** The handles of the picked door, window or wall, and what they hold. */
  private handles: { part: { x: number; z: number }; at: THREE.Vector3; sprite: THREE.Sprite }[] = [];
  private markPiece?: Extract<HomeMap3DPick, { kind: "wall" | "opening" }>;
  private handleTexture?: THREE.Texture;
  /** A handle being dragged. */
  private faceDrag?: { id: number; pick: Extract<HomeMap3DPick, { kind: "wall" | "opening" }>; part: { x: number; z: number }; plane: THREE.Plane; ax: number; ay: number; ux: number; uy: number; s0: number; z0: number };
  /** The scene drawn, then shaded in its corners (`ao`), the outline laid
   * over it, its bulbs glowing (`bloom`), and last brought into the page's
   * colours (`FinishPass`). */
  private readonly composer: EffectComposer;
  private readonly smooth: SmoothScenePass;
  private readonly ao: RoomAO;
  private readonly bloom: UnrealBloomPass;
  /** What the quality turns on (`quality.ts`). */
  private quality: HomeMapQuality;
  private settings: HomeMapQualitySettings;
  /** The first frames' times, while Auto asks whether this hardware keeps
   * up with High: frames to skip first (shaders compiling, models loading),
   * the times gathered, and when the last frame that asked for the next one
   * began. */
  private speed?: { skip: number; times: number[]; last?: number };
  /** The browser took the drawing context away (a tab in the background on
   * a tablet, the graphics chip reset): nothing draws until it is back. */
  private lost = false;
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
  private readonly controls: OrbitControls;
  private readonly environment: THREE.WebGLRenderTarget;
  private readonly sun = new THREE.DirectionalLight(0xfff1dc, 0);
  /** What the shapes are painted with, this context's own. */
  private readonly tools: Tools;
  /** The home's style now, and as text. */
  private style = new LookStyle();
  private decorKey = "";
  private hour: LookHour = lookHour({ dir: [0, 1, 0], sun: 1, sky: 1, warm: 0 });
  /** The house's soft shadow on the ground under it, and for which outlines. */
  private footing?: { key: string; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> };
  private readonly shapes = new Map<string, Shape>();
  /** The rooms' outlines, for which one the camera looks into. */
  private outlines: { id: string; outline: readonly HomePoint[] }[] = [];
  /** When the walls last stepped, while any moves, and whether they next stand
   * as they should at once: a floor just framed does not build itself up. */
  private stepped?: number;
  private wallsJump = true;
  /** The walls each short one goes with, in the order of `rooms`. */
  private shortWalls: Map<number, number[]> | undefined;
  /** The sky last set, with the floor's bounds. */
  private skyKey = "";
  private readonly rooms = new Map<string, { key: string; group: THREE.Group; walls: WallNow[] }>();
  private readonly things = new Map<string, Thing>();
  private readonly lamps = new Map<string, Lamp>();
  /** Each pin a shown thing holds, by its pin's id. */
  private held = new Map<string, HeldPin>();
  private readonly lines: LineMaterial[] = [];
  private mark?: THREE.Object3D;
  private markKey = "";
  private host?: HTMLElement;
  private observer?: ResizeObserver;
  private frame = 0;
  private awakeUntil = 0;
  private floorId?: string;
  private framedTurn = 0;
  /** Where the last framing put the camera, and whether the person pressed
   * on the view since; undefined once the view is theirs or another's. */
  private framed?: { position: THREE.Vector3; target: THREE.Vector3; touched: boolean };
  /** How far off the whole floor is seen from. */
  private framedFar = 0;
  private input?: HomeMapInputSeen;
  private disposed = false;
  private press?: { id: number; x: number; y: number };
  private readonly raycaster = new THREE.Raycaster();
  /** The hover's soft mark (`setHover`), its lines, and what it marks. */
  private hoverMark?: THREE.Object3D;
  private readonly hoverLines: LineMaterial[] = [];
  private hoverKey = "";
  /** Where the pointer rests with no button down, for the next frame's
   * hover; undefined once it left, pressed or is a finger. */
  private hoverAt?: { x: number; y: number };
  private hoverFrame = 0;
  /** What the hover last told the page, as a key. */
  private hoverSent = "";

  /** A click (a press let go where it started) on the view: what is under
   * it, or undefined for empty space, and whether Cmd or Ctrl was held
   * (`add`), to add it to the pick or take it out. */
  onPick?: (pick: HomeMap3DPick | undefined, keys: { add: boolean }) => void;
  /** The pointer resting on the view with no button down: what a click
   * there would pick, or undefined for empty space, after the pointer left,
   * or while a press orbits the view. Found at most once a frame, and told
   * only when it changes. */
  onHover?: (pick: HomeMap3DPick | undefined) => void;
  /** A handle of the picked door, window or wall dragged. */
  onFaceDrag?: (drag: HomeMapFaceDrag) => void;
  /** The browser took the drawing context away: the view stands still,
   * and the page says so. */
  onContextLost?: () => void;
  /** The browser gave the drawing context back. Everything the chip held is
   * gone with the old one (the environment's light, every model's buffers),
   * so the page makes a new view from the map and this one's camera
   * (`view`) rather than this one drawing again. */
  onContextRestored?: () => void;
  /** Auto's check found this hardware too slow for High: its first frames
   * came under 20 a second. Told once. */
  onSlow?: () => void;

  /**
   * `base` is the furniture folder's address, ending in a slash; `quality`
   * what to draw at (`setQuality` changes it); `checkSpeed` asks the view
   * to time its first frames and say when they come slowly (`onSlow`), for
   * Auto. Throws when the browser cannot make a WebGL context.
   */
  constructor(private readonly base: string, quality: HomeMapQuality = "high", checkSpeed = false) {
    this.quality = quality;
    this.settings = homeMapQualitySettings(quality, window.devicePixelRatio || 1);
    if (checkSpeed && quality === "high") this.speed = { skip: SPEED_SKIP, times: [] };
    // No antialiasing of the canvas itself: the scene is drawn smoothed into
    // a target of its own (`SmoothScenePass`), and the canvas only takes the
    // finished picture.
    this.renderer = new THREE.WebGLRenderer({ antialias: false });
    this.renderer.setPixelRatio(this.settings.pixelRatio);
    this.renderer.shadowMap.enabled = true;
    // Plain PCF rather than PCFSoft: PCFSoft ignores a shadow's radius for
    // the sun and the downlights, and its fixed edge left a plant's shadow
    // as sharp as a cut-out. PCF spreads every edge over the light's radius.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Shadows only move when the scene does (`redrawShadows`), never with the
    // camera.
    this.renderer.shadowMap.autoUpdate = false;
    this.canvas = this.renderer.domElement;
    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.canvas.style.touchAction = "none";
    // A tablet takes a background tab's context away, and a graphics chip
    // that resets takes every page's. Kept from the default (the canvas
    // left black for good) by asking for it back, as three does too.
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (this.disposed) return;
      this.lost = true;
      if (this.frame !== 0) cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.speed = undefined;
      this.onContextLost?.();
    });
    this.canvas.addEventListener("webglcontextrestored", () => {
      if (this.disposed) return;
      this.onContextRestored?.();
    });
    this.scene.background = new THREE.Color(0x000000);
    this.environment = skyLight(this.renderer);
    this.scene.environment = this.environment.texture;
    this.tools = {
      surface: new LookSurface(base, this.renderer.capabilities.getMaxAnisotropy(), () => this.wake(0)),
      glass: new THREE.MeshBasicMaterial(),
      pane: new THREE.BoxGeometry(1, 1, 1),
      unseen: new THREE.MeshBasicMaterial(),
    };
    this.sun.castShadow = true;
    this.sun.shadow.autoUpdate = false;
    this.sun.shadow.mapSize.set(this.settings.sunShadow, this.settings.sunShadow);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target);
    // Half floats keep a bulb's light brighter than white until the end, so
    // the glow finds it and the tone mapping rolls it off as before.
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
    this.smooth = new SmoothScenePass(this.scene, this.camera);
    this.smooth.setSamples(this.settings.samples);
    this.composer.addPass(this.smooth);
    this.ao = new RoomAO(this.scene, this.camera, 1, 1);
    this.ao.enabled = this.settings.ao;
    this.ao.ratio = this.settings.pixelRatio;
    // Twice three's own scale and thickness: at its own the corners of a lit
    // room barely darkened, tuned by eye on a real scanned room.
    this.ao.updateGtaoMaterial({ radius: AO_RADIUS, distanceExponent: 1, thickness: 2, scale: 2, samples: 16 });
    this.ao.blendIntensity = AO_STRENGTH;
    this.composer.addPass(this.ao);
    const overlay = new RenderPass(this.overlay, this.camera);
    overlay.clear = false;
    this.composer.addPass(overlay);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), BLOOM_STRENGTH, BLOOM_RADIUS, BLOOM_THRESHOLD);
    this.bloom.enabled = this.settings.bloom;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new FinishPass());
    this.controls = new OrbitControls(this.camera, this.canvas);
    // Damped enough to settle softly, not so much that the view trails the
    // pointer: three's own 0.05 felt like lag.
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.3;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 60;
    homeMapSetMouse(this.controls);
    // The browser's own autoscroll must not take a middle press.
    this.canvas.addEventListener("mousedown", (e) => { if (e.button === 1) e.preventDefault(); });
    this.controls.addEventListener("change", () => this.wake());
    // An orbit, pan or zoom of the person's own starts here; whether it
    // moved the camera is read when the pane next changes shape.
    this.controls.addEventListener("start", () => { if (this.framed !== undefined) this.framed.touched = true; });
    this.canvas.addEventListener("pointerdown", (e) => {
      this.wake(1500);
      this.press = e.isPrimary && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : undefined;
      // A press orbits or clicks: no hover until the pointer moves again
      // with no button down.
      this.hoverAt = undefined;
      this.sendHover(undefined);
    });
    // Before the orbit's own press, which a handle's drag keeps out.
    this.canvas.addEventListener("pointerdown", (e) => this.handleDown(e), { capture: true });
    this.canvas.addEventListener("pointermove", (e) => this.handleMove(e));
    this.canvas.addEventListener("pointerup", (e) => this.handleUp(e, true), { capture: true });
    this.canvas.addEventListener("pointercancel", (e) => this.handleUp(e, false), { capture: true });
    this.canvas.addEventListener("pointermove", (e) => this.hoverMove(e));
    this.canvas.addEventListener("pointerleave", () => this.hoverMove(undefined));
    this.canvas.addEventListener("pointerup", (e) => {
      const press = this.press;
      this.press = undefined;
      if (press === undefined || press.id !== e.pointerId || Math.hypot(e.clientX - press.x, e.clientY - press.y) > CLICK_SLOP) return;
      this.onPick?.(this.pickAt(e.clientX, e.clientY), { add: e.metaKey || e.ctrlKey });
    });
    this.canvas.addEventListener("pointercancel", () => { this.press = undefined; });
    // On a Mac a Ctrl click adds to the pick; it must not also open the
    // browser's menu.
    this.canvas.addEventListener("contextmenu", (e) => { if (e.ctrlKey) e.preventDefault(); });
  }

  /** The handle of the picked piece under a point of the page, or the piece's
   * own face for a door or window, which drags it along its wall. */
  private handleAt(clientX: number, clientY: number): { x: number; z: number } | undefined {
    if (this.markPiece === undefined) return undefined;
    const box = this.canvas.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return undefined;
    let best: { part: { x: number; z: number }; d: number } | undefined;
    for (const handle of this.handles) {
      const p = handle.at.clone().project(this.camera);
      const d = Math.hypot(box.left + ((p.x + 1) / 2) * box.width - clientX, box.top + ((1 - p.y) / 2) * box.height - clientY);
      if (d <= HANDLE_REACH && (best === undefined || d < best.d)) best = { part: handle.part, d };
    }
    if (best !== undefined) return best.part;
    if (this.markPiece.kind !== "opening") return undefined;
    const under = this.pickAt(clientX, clientY);
    return JSON.stringify(under) === JSON.stringify(this.markPiece) ? { x: 0, z: 0 } : undefined;
  }

  /** Where the pointer's ray meets a plane, along the piece and up. */
  private facePoint(clientX: number, clientY: number, plane: THREE.Plane): THREE.Vector3 | undefined {
    const box = this.canvas.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return undefined;
    this.raycaster.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, -((clientY - box.top) / box.height) * 2 + 1), this.camera);
    return this.raycaster.ray.intersectPlane(plane, new THREE.Vector3()) ?? undefined;
  }

  private handleDown(e: PointerEvent): void {
    const pick = this.markPiece;
    const floor = this.input?.floor;
    if (pick === undefined || floor === undefined || !e.isPrimary || e.button !== 0 || e.pointerType === "touch") return;
    const part = this.handleAt(e.clientX, e.clientY);
    const face = homeMapPieceFace(floor, pick);
    if (part === undefined || face === undefined) return;
    const length = Math.max(Math.hypot(face.b[0]! - face.a[0]!, face.b[1]! - face.a[1]!), 1e-6);
    const ux = (face.b[0]! - face.a[0]!) / length;
    const uy = (face.b[1]! - face.a[1]!) / length;
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(-uy, 0, ux), new THREE.Vector3(face.a[0]!, 0, face.a[1]!));
    const hit = this.facePoint(e.clientX, e.clientY, plane);
    if (hit === undefined) return;
    this.controls.enabled = false;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* a synthetic press */ }
    this.faceDrag = { id: e.pointerId, pick, part, plane, ax: face.a[0]!, ay: face.a[1]!, ux, uy, s0: (hit.x - face.a[0]!) * ux + (hit.z - face.a[1]!) * uy, z0: hit.y };
  }

  private faceDragNow(e: PointerEvent, done: boolean): void {
    const drag = this.faceDrag;
    if (drag === undefined) return;
    const hit = this.facePoint(e.clientX, e.clientY, drag.plane);
    if (hit === undefined) return;
    const s = (hit.x - drag.ax) * drag.ux + (hit.z - drag.ay) * drag.uy;
    this.onFaceDrag?.({ pick: drag.pick, part: drag.part, ds: s - drag.s0, dz: hit.y - drag.z0, done });
    this.wake(200);
  }

  private handleMove(e: PointerEvent): void {
    if (this.faceDrag !== undefined && e.pointerId === this.faceDrag.id) this.faceDragNow(e, false);
  }

  private handleUp(e: PointerEvent, drop: boolean): void {
    const drag = this.faceDrag;
    if (drag === undefined || e.pointerId !== drag.id) return;
    if (drop) this.faceDragNow(e, true);
    else this.onFaceDrag?.({ pick: drag.pick, part: drag.part, ds: 0, dz: 0, done: true });
    this.faceDrag = undefined;
    this.controls.enabled = true;
    // The drag is no click.
    this.press = undefined;
  }

  /** What is under a point of the page: the nearest thing, light, wall
   * or room the eye meets, but what hangs on a wall that stepped down. */
  pickAt(clientX: number, clientY: number): HomeMap3DPick | undefined {
    const box = this.canvas.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return undefined;
    const at = new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, -((clientY - box.top) / box.height) * 2 + 1);
    this.raycaster.setFromCamera(at, this.camera);
    const targets: THREE.Object3D[] = [
      ...[...this.rooms.values()].map((r) => r.group),
      ...[...this.things.values()].map((t) => t.group),
      ...[...this.lamps.values()].map((l) => l.bulb),
    ];
    for (const hit of this.raycaster.intersectObjects(targets, true)) {
      let pick: HomeMap3DPick | undefined, hidden = false;
      for (let o: THREE.Object3D | null = hit.object; o !== null; o = o.parent) {
        pick ??= o.userData.pick as HomeMap3DPick | undefined;
        hidden ||= o.userData.hides === true && !o.visible;
      }
      if (pick !== undefined && !hidden) return pick;
    }
    return undefined;
  }

  // ── the hover ──────────────────────────────────────────────────────────

  /** The pointer moved over the view, or left it (undefined): looked at on
   * the next frame, once however many moves come before it. A finger has
   * no hover, and a button down is an orbit. */
  private hoverMove(e: PointerEvent | undefined): void {
    this.hoverAt = e === undefined || e.pointerType === "touch" || e.buttons !== 0 ? undefined : { x: e.clientX, y: e.clientY };
    if (this.hoverFrame === 0 && !this.disposed && typeof requestAnimationFrame === "function") this.hoverFrame = requestAnimationFrame(this.hoverTick);
  }

  private readonly hoverTick = (): void => {
    this.hoverFrame = 0;
    if (this.disposed) return;
    const at = this.hoverAt;
    const part = at === undefined || this.press !== undefined ? undefined : this.handleAt(at.x, at.y);
    this.canvas.style.cursor = part === undefined ? "" : handleCursor(part);
    this.sendHover(at === undefined || this.press !== undefined ? undefined : this.pickAt(at.x, at.y));
  };

  /** Tell the page the hover, when it changed. */
  private sendHover(pick: HomeMap3DPick | undefined): void {
    const key = pick === undefined ? "" : JSON.stringify(pick);
    if (key === this.hoverSent) return;
    this.hoverSent = key;
    this.onHover?.(pick);
  }

  /** Mark a room, a thing or a light softly, lighter than the pick's
   * outline: a faint wash over it and a thin pale line round it, drawn
   * with the outline over the finished scene, so it costs no pass of its
   * own. The page sets it, from this view's hover or from the plan's or a
   * list row's; undefined takes it away. One frame is drawn for a change. */
  setHover(pick: HomeMap3DPick | undefined): void {
    if (this.disposed) return;
    const floor = this.input?.floor;
    const room = pick === undefined || pick.kind === "pin" || floor === undefined ? undefined : floor.rooms.find((r) => sameHomeMapId(r.id, pick.roomId));
    const object = pick?.kind === "object" ? room?.objects[pick.object] : undefined;
    const face = floor === undefined ? undefined : homeMapPieceFace(floor, pick);
    const lamp = pick?.kind === "pin" ? this.lamps.get(pick.pinId) : undefined;
    const bulb = lamp?.bulb.position;
    const key = object !== undefined ? JSON.stringify(["thing", object.c, object.size, object.turn, object.lift ?? 0])
      : bulb !== undefined ? JSON.stringify(["light", bulb.x, bulb.y, bulb.z])
      : room !== undefined && pick?.kind === "room" ? JSON.stringify(["room", room.outline])
      : face !== undefined ? JSON.stringify(["face", face])
      : "";
    if (key === this.hoverKey) return;
    this.hoverKey = key;
    if (this.hoverMark !== undefined) {
      this.overlay.remove(this.hoverMark);
      disposeTree(this.hoverMark);
      this.hoverMark = undefined;
      this.hoverLines.length = 0;
    }
    // Seen through everything, as the outline is: a box's faces towards the
    // camera only, so the wash is as faint from any side.
    const wash = (opacity: number, side: THREE.Side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color: HOVER, transparent: true, opacity, depthTest: false, depthWrite: false, side });
    const line = () => {
      const m = new LineMaterial({ color: HOVER, linewidth: 1.5, depthTest: false, transparent: true, opacity: 0.7 });
      m.resolution.set(Math.max(this.host?.clientWidth ?? 1, 1), Math.max(this.host?.clientHeight ?? 1, 1));
      this.hoverLines.push(m);
      return m;
    };
    let mark: THREE.Object3D | undefined;
    if (object !== undefined) {
      const [w, d, h] = object.size;
      const y0 = Math.max(object.lift ?? 0, 0);
      const group = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.01), Math.max(h, 0.01), Math.max(d, 0.01)), wash(0.07));
      box.position.y = y0 + h / 2;
      const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const;
      const positions: number[] = [];
      for (let i = 0; i < 4; i += 1) {
        const [x0, z0] = corners[i]!;
        const [x1, z1] = corners[(i + 1) % 4]!;
        positions.push(x0, y0, z0, x1, y0, z1, x0, y0 + h, z0, x1, y0 + h, z1, x0, y0, z0, x0, y0 + h, z0);
      }
      const geometry = new LineSegmentsGeometry();
      geometry.setPositions(positions);
      group.add(box, new LineSegments2(geometry, line()));
      group.position.set(object.c[0], 0, object.c[1]);
      group.rotation.y = (object.turn * Math.PI) / 180;
      mark = group;
    } else if (bulb !== undefined) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), wash(0.3));
      ball.position.copy(bulb);
      mark = ball;
    } else if (room !== undefined && pick?.kind === "room" && room.outline.length >= 3) {
      const group = new THREE.Group();
      const floorWash = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(room.outline.map(([x, y]) => new THREE.Vector2(x, -y)))), wash(0.06, THREE.DoubleSide));
      floorWash.rotation.x = -Math.PI / 2;
      floorWash.position.y = 0.02;
      const edge = new LineGeometry();
      edge.setPositions([...room.outline, room.outline[0]!].flatMap(([x, y]) => [x, 0.02, y]));
      group.add(floorWash, new Line2(edge, line()));
      mark = group;
    } else if (face !== undefined) {
      const group = new THREE.Group();
      const edge = new LineGeometry();
      edge.setPositions(pieceFaceLines(face));
      group.add(pieceFacePane(face, wash(0.28, THREE.DoubleSide)), new Line2(edge, line()));
      mark = group;
    }
    if (mark !== undefined) {
      // Under the pick's outline, which draws at 10.
      mark.traverse((o) => { o.renderOrder = 9; });
      this.hoverMark = mark;
      this.overlay.add(mark);
    }
    this.wake(0);
  }

  /** Draw into `host`, filling it; the canvas moves there from wherever it
   * was, and the floor is framed whole again for the new shape. */
  attach(host: HTMLElement): void {
    if (this.disposed || host === this.host) return;
    const moved = this.host !== undefined;
    this.host = host;
    host.append(this.canvas);
    this.observer?.disconnect();
    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(host);
    }
    this.resize();
    if (moved) this.frameFloor(this.framedTurn);
    // Long enough for Auto's check to time its frames on a slow chip too.
    if (this.speed !== undefined) this.wake(1500);
  }

  private resize(): void {
    const host = this.host;
    if (host === undefined) return;
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
    const reshaped = Math.abs(this.camera.aspect - width / height) > 1e-6;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    for (const m of this.lines) m.resolution.set(width, height);
    for (const m of this.hoverLines) m.resolution.set(width, height);
    // A new shape is framed for again, unless the view is the person's now.
    if (reshaped && this.stillFramed()) this.frameFloor(this.framedTurn);
    this.wake();
  }

  /** Draw `input`, building again only what changed; the lights follow the
   * states without anything being built. A new floor is framed whole, from
   * `turn` degrees round, as the model looks turn. Nothing new to draw
   * (the page drawn again for a hover, say) draws no frame. */
  update(input: HomeMap3DInput, turn: number): void {
    if (this.disposed) return;
    const seen = this.input;
    this.input = { ...input, turn };
    let moved = false;
    let changed = false;
    const decorKey = JSON.stringify(input.decor ?? null);
    if (seen === undefined || seen.floor !== input.floor || seen.stairsDown !== input.stairsDown || decorKey !== this.decorKey) {
      if (decorKey !== this.decorKey) this.style = new LookStyle(lookColoursOf(input.decor));
      this.decorKey = decorKey;
      this.held = heldPinsOf(input.floor);
      moved = this.build(input.floor, input.stairsDown === true, input.decor);
      changed = true;
    }
    const newSky = this.setSky(input.sky, input.floor);
    if (newSky || seen === undefined || seen.floor !== input.floor || seen.states !== input.states) {
      this.light(input.floor, input.states);
      this.lightScreens(input.states);
      changed = true;
    }
    if (this.setMark(input.floor, input.mark)) changed = true;
    if (!sameHomeMapId(this.floorId, input.floor.id)) {
      this.floorId = input.floor.id;
      this.wallsJump = true;
      this.frameFloor(turn);
    } else if (turn !== this.framedTurn) {
      this.frameFloor(turn);
    }
    if (moved) this.redrawShadows();
    if (changed) this.wake();
  }

  /** Draw at `quality` from the next frame on, nothing loaded again: the
   * effects turned on or off, the canvas's pixels, the edge smoothing, the
   * sun's shadow map and which lights cast. */
  setQuality(quality: HomeMapQuality): void {
    if (this.disposed || quality === this.quality) return;
    this.quality = quality;
    const s = homeMapQualitySettings(quality, window.devicePixelRatio || 1);
    this.settings = s;
    // Asked for High again by hand: no more timing, the person chose.
    this.speed = undefined;
    this.renderer.setPixelRatio(s.pixelRatio);
    this.composer.setPixelRatio(s.pixelRatio);
    this.smooth.setSamples(s.samples);
    this.ao.enabled = s.ao;
    this.ao.ratio = s.pixelRatio;
    this.bloom.enabled = s.bloom;
    if (this.sun.shadow.mapSize.x !== s.sunShadow) {
      // A shadow map's size is fixed once made: let it go, to be made again
      // at the new size on the next shadow draw.
      this.sun.shadow.mapSize.set(s.sunShadow, s.sunShadow);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    const input = this.input;
    if (input !== undefined) this.light(input.floor, input.states);
    this.redrawShadows();
    this.resize();
  }

  /** Where the camera is and what it looks at, for a new view to take
   * over (`setView`) after the context came back. */
  view(): { position: [number, number, number]; target: [number, number, number] } {
    const p = this.camera.position;
    const t = this.controls.target;
    return { position: [p.x, p.y, p.z], target: [t.x, t.y, t.z] };
  }

  /** Put the camera where `view` says, after the first `update` has framed
   * the floor. */
  setView(view: { position: readonly number[]; target: readonly number[] }): void {
    if (this.disposed || view.position.length !== 3 || view.target.length !== 3) return;
    this.camera.position.set(view.position[0]!, view.position[1]!, view.position[2]!);
    this.controls.target.set(view.target[0]!, view.target[1]!, view.target[2]!);
    this.controls.update();
    this.framed = undefined;
    this.wake();
  }

  /** Show the whole floor again from `turn` degrees round, as near as keeps
   * the floor's box in view (`homeMapFrameFit`). */
  frameFloor(turn: number): void {
    const floor = this.input?.floor;
    if (floor === undefined) return;
    this.framedTurn = turn;
    const b = floorBounds(floor);
    const tall = Math.max(...floor.rooms.map((r) => r.height), 2.4);
    // Seen from the plan's foot turned by `turn`, as the model looks are,
    // tipped about 40 degrees down.
    const { distance, target, direction } = homeMapFrameFit(
      { minX: b.minX, maxX: b.maxX, minZ: b.minY, maxZ: b.maxY, top: tall },
      { turn, polar: (50 * Math.PI) / 180, vfov: (this.camera.fov * Math.PI) / 180, aspect: this.camera.aspect },
    );
    this.controls.target.set(target[0], target[1], target[2]);
    this.camera.position.set(
      target[0] + direction[0] * distance,
      target[1] + direction[1] * distance,
      target[2] + direction[2] * distance,
    );
    this.controls.maxDistance = Math.max(distance * 3, 20);
    this.framedFar = distance;
    this.controls.update();
    this.framed = { position: this.camera.position.clone(), target: this.controls.target.clone(), touched: false };
    this.wake();
  }

  /** Whether the camera still stands where the last framing put it: no
   * orbit, pan or zoom since, no Look at it, no view handed over. */
  private stillFramed(): boolean {
    const framed = this.framed;
    if (framed === undefined) return false;
    if (!framed.touched) return true;
    if (this.camera.position.distanceTo(framed.position) < 1e-3 && this.controls.target.distanceTo(framed.target) < 1e-3) return true;
    this.framed = undefined;
    return false;
  }

  /** The rooms' structure and the things in them, each built again only
   * when it changed. True when anything moved, for the shadows. */
  private build(floor: HomeMapFloor, floorDown: boolean, decor: HomeMapDecor | undefined): boolean {
    let moved = false;
    const roomIds = new Set<string>();
    const together = floorPlanOf(floor);
    this.outlines = floor.rooms.map(({ id, outline }) => ({ id, outline }));
    this.setFooting(floor);
    for (const room of floor.rooms) {
      roomIds.add(room.id);
      const plan = roomPlanOf(room, floor, together, floorDown);
      const key = roomKeyOf(room, plan, decor);
      const had = this.rooms.get(room.id);
      if (had?.key === key) continue;
      const built = buildRoom(room, plan, this.style, decor, this.tools);
      for (const wall of built.walls) {
        // A wall made again stands as high as it did.
        const old = had?.walls.find((w) => w.wall === wall.wall);
        if (old !== undefined) wall.now = old.now >= old.height - 0.01 ? wall.height : Math.min(old.now, wall.height);
        standWall(wall);
        for (const child of wall.base.children) this.castWhole(child as THREE.Mesh);
      }
      if (had !== undefined) this.dropRoom(had.group);
      built.group.userData.pick = { kind: "room", roomId: room.id } satisfies HomeMap3DPick;
      this.scene.add(built.group);
      this.rooms.set(room.id, { key, ...built });
      this.shortWalls = undefined;
      moved = true;
    }
    for (const [id, had] of this.rooms) {
      if (roomIds.has(id)) continue;
      this.dropRoom(had.group);
      this.rooms.delete(id);
      this.shortWalls = undefined;
      moved = true;
    }
    const thingIds = new Set<string>();
    const holders = new Map([...this.held.values()].map((h) => [`${h.roomId}|${h.object}`, h.pin]));
    for (const room of floor.rooms) {
      const standing = lookFurnished(room, thingsOf(room));
      room.objects.forEach((object, index) => {
        if (object.hidden === true) return;
        const down = objectGoesDown(object, floorDown);
        // Stairs going down are a built flight going down, in the box their
        // well fits (`homeDownStairsDrawn`).
        const drawn = down ? homeDownStairsDrawn(room, object).object : object;
        const id = `${room.id}|${index}`;
        thingIds.add(id);
        const pin = holders.get(id);
        // The lamp rules are a held light's alone; any device lights a TV.
        moved = this.place(id, drawn, standing.get(index), pin !== undefined && isLight(pin) ? pin.id : undefined, pin?.entityId, down) || moved;
        this.things.get(id)!.group.userData.pick = { kind: "object", roomId: room.id, object: index } satisfies HomeMap3DPick;
      });
    }
    for (const [id, thing] of this.things) {
      if (thingIds.has(id)) continue;
      this.scene.remove(thing.group);
      this.strip(thing);
      this.things.delete(id);
      moved = true;
    }
    return moved;
  }

  /** A room's own shapes freed; its materials are everyone's. */
  private dropRoom(group: THREE.Group): void {
    this.scene.remove(group);
    group.traverse((o) => {
      const geometry = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (geometry !== this.tools.pane) geometry?.dispose();
    });
  }

  /** A lamp's shadows are those of whole walls, however low one stands for
   * the eye, or a room's light would run out over it; the sun's follow the
   * walls as they stand. */
  private castWhole(mesh: THREE.Mesh): void {
    // Never left out for standing too low to reach a lamp's view.
    mesh.frustumCulled = false;
    const kept = new THREE.Matrix4();
    mesh.onBeforeShadow = (_renderer, _scene, _camera, eye) => {
      kept.copy(mesh.matrixWorld);
      if (eye === this.sun.shadow.camera) return;
      mesh.matrixWorld.copy(mesh.matrix);
      mesh.modelViewMatrix.multiplyMatrices(eye.matrixWorldInverse, mesh.matrixWorld);
    };
    mesh.onAfterShadow = () => { mesh.matrixWorld.copy(kept); };
  }

  /** Every light's shadows drawn again on the next frame, or only the sun's. */
  redrawShadows(sunOnly = false): void {
    this.sun.shadow.needsUpdate = true;
    if (!sunOnly) for (const lamp of this.lamps.values()) if (lamp.light.castShadow) lamp.light.shadow.needsUpdate = true;
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** The house's soft shadow on the ground it stands on: its outlines,
   * blurred once, on a plane under the floor. */
  private setFooting(floor: HomeMapFloor): void {
    const rings = floor.rooms.map((r) => r.outline).filter((o) => o.length >= 3), key = JSON.stringify(rings);
    if (this.footing?.key === key) return;
    if (this.footing !== undefined) {
      this.scene.remove(this.footing.mesh);
      disposeTree(this.footing.mesh);
      this.footing.mesh.material.map?.dispose();
      this.footing = undefined;
    }
    const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
    if (rings.length === 0 || context === null) return;
    const b = floorBounds(floor), margin = 2.2, wide = b.maxX - b.minX + margin * 2, deep = b.maxY - b.minY + margin * 2, scale = 256 / Math.max(wide, deep);
    canvas.width = Math.max(Math.round(wide * scale), 8);
    canvas.height = Math.max(Math.round(deep * scale), 8);
    // Drawn far off to the side, so only the shadow lands in the picture.
    const away = canvas.width * 3;
    context.beginPath();
    for (const ring of rings) {
      ring.forEach(([x, y], i) => context[i === 0 ? "moveTo" : "lineTo"]((x - b.minX + margin) * scale - away, (y - b.minY + margin) * scale));
      context.closePath();
    }
    context.shadowOffsetX = away;
    for (const [blur, strength] of [[1.5, 0.3], [0.5, 0.35]] as const) {
      context.shadowBlur = blur * scale;
      context.shadowColor = `rgba(0, 0, 0, ${strength})`;
      context.fill("nonzero");
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((b.minX + b.maxX) / 2, -0.13, (b.minY + b.maxY) / 2);
    this.scene.add(mesh);
    this.footing = { key, mesh };
  }

  /** One thing placed at its middle, foot and turn, built again only when its
   * piece, size or colours change. `standing` is the look's own piece of it,
   * none for one that keeps its catalog model; `holds` is the pin of the light
   * it holds, if it holds one, and `device` the entity of whatever device it
   * holds. True when it moved or its shadow changed. */
  private place(id: string, object: HomeMapObject, standing: LookStanding | undefined, holds: string | undefined, device: string | undefined, down: boolean): boolean {
    const piece = homeMapPieceOf(object);
    const size: [number, number, number] = [Math.max(object.size[0], 0.01), Math.max(object.size[1], 0.01), Math.max(object.size[2], 0.01)];
    const { fabric, wood } = object;
    const glows = holds !== undefined, screen = device !== undefined && piece?.kind === TV;
    let thing = this.things.get(id);
    if (thing === undefined) {
      thing = { piece, group: new THREE.Group(), key: "", screenOn: false };
      this.things.set(id, thing);
      this.scene.add(thing.group);
    }
    thing.piece = piece;
    thing.holds = holds;
    thing.device = device;
    const made = thing;
    const flight = down || piece?.built !== undefined, shape = homeMapStairShape(piece?.id) ?? "stairsFlight";
    const key = JSON.stringify([
      flight ? ["flight", shape, size, wood, down] : standing !== undefined ? [standing.piece, standing.size, standing.options] : [piece?.id ?? "box", size, fabric, wood],
      glows, screen, this.decorKey,
    ]);
    let changed = false;
    if (thing.key !== key) {
      thing.key = key;
      const pile = (build: () => LookPile) => {
        this.dress(made, key, build);
        changed = true;
      };
      if (flight) pile(() => flightPile(shape, size, down, this.style, wood));
      else if (standing !== undefined) {
        pile(() => {
          const shape = lookPile(standing.piece, standing.size, this.style, standing.options);
          if (screen && standing.piece === "television") {
            const { at, wide, high } = lookTelevisionPicture(standing.size);
            shape.flat(lookFace([at[0] - wide / 2, at[1] - high / 2, at[2]], [wide, 0, 0], [0, high, 0]), { ...lookPlain("#0d0f13", 0.12), glow: 2 });
          }
          return shape;
        });
      } else if (piece === undefined) {
        pile(() => {
          const shape = new LookPile();
          shape.add(lookBox(size[0], size[2], size[1], 0.01), BOX, 0, size[2] / 2, 0);
          return shape;
        });
      } else {
        void loadModel(this.base, piece.id).then((model) => {
          if (model === undefined || this.disposed || this.things.get(id) !== made || made.key !== key) return;
          this.dress(made, key, () => lookModelPile(new LookPile(), model, size, this.style, { fabric, wood }, glows, screen));
          this.redrawShadows();
          this.wake();
        });
      }
    }
    const at = standing?.at ?? [object.c[0], down ? 0 : Math.max(object.lift ?? 0, 0), object.c[1]];
    const yaw = standing?.yaw ?? (object.turn * Math.PI) / 180;
    const { position, rotation } = thing.group;
    if (position.x === at[0] && position.y === at[1] && position.z === at[2] && rotation.y === yaw) return changed;
    position.set(at[0], at[1], at[2]);
    rotation.y = yaw;
    return true;
  }

  /** A thing in the shape `key` names, made by `build` the first time any
   * thing has it. A lamp holding a light casts nothing: its shade stands
   * round the bulb and would close it in. */
  private dress(thing: Thing, key: string, build: () => LookPile): void {
    this.strip(thing);
    let shape = this.shapes.get(key);
    if (shape === undefined) {
      shape = { key, draws: lookDraws(build()), uses: 0 };
      this.shapes.set(key, shape);
    }
    shape.uses += 1;
    thing.shape = shape;
    const body = new THREE.Group();
    const meshes = meshesOf(shape.draws, this.tools.surface, (glow) => {
      if (glow === 2 && thing.device !== undefined) return (thing.screen ??= this.tools.surface.lit());
      return thing.holds === undefined ? this.tools.surface.cloth : (thing.shade ??= this.tools.surface.lit());
    });
    if (thing.holds !== undefined) for (const mesh of meshes) mesh.castShadow = false;
    if (meshes.length > 0) body.add(...meshes);
    thing.body = body;
    thing.group.add(body);
    lightScreen(thing);
  }

  /** A thing with no shape, its last one freed when no other thing has it. */
  private strip(thing: Thing): void {
    if (thing.body !== undefined) thing.group.remove(thing.body);
    thing.body = undefined;
    thing.shade?.dispose();
    thing.screen?.dispose();
    thing.shade = thing.screen = undefined;
    const shape = thing.shape;
    thing.shape = undefined;
    if (shape === undefined) return;
    shape.uses -= 1;
    if (shape.uses > 0) return;
    for (const { geometry } of shape.draws) geometry.dispose();
    this.shapes.delete(shape.key);
  }

  /** A light at each light pin, lit as `states` says: a ceiling light (its
   * icon `ceiling`) shining down in a soft cone with a faint glow round it,
   * any other light every way; the brightest cast shadows as far as the
   * shadow budget goes. */
  private light(floor: HomeMapFloor, states: HomeMapStates | undefined): void {
    const seen = new Set<string>();
    const lit: { lamp: Lamp; level: number }[] = [];
    let moved = false;
    for (const pin of floor.pins) {
      if (!isLight(pin)) continue;
      seen.add(pin.id);
      // A light a lamp holds shines as the lamp's piece says, whatever its
      // pin's icon; any other light down when its icon is a ceiling light.
      const holder = this.held.get(pin.id);
      const cast = holder === undefined ? undefined : homeMapLampPiece(holder.thing.model)?.cast;
      const down = cast !== undefined ? cast === "down" : pin.icon === "ceiling";
      let lamp = this.lamps.get(pin.id);
      if (lamp !== undefined && lamp.down !== down) {
        // Its icon or its lamp changed between shining down and not: made
        // again as the other.
        this.dropLamp(lamp);
        this.lamps.delete(pin.id);
        lamp = undefined;
      }
      if (lamp === undefined) {
        lamp = this.makeLamp(pin.id, down);
        this.lamps.set(pin.id, lamp);
        moved = true;
      }
      // Held, its ball is never drawn, the lamp's shade glowing instead, and
      // a click at the bulb picks the lamp, as a click on the lamp does.
      lamp.held = holder !== undefined;
      lamp.bulb.userData.pick = (holder === undefined ? { kind: "pin", pinId: pin.id } : { kind: "object", roomId: holder.roomId, object: holder.object }) satisfies HomeMap3DPick;
      const x = pin.at[0];
      const y = Math.max(pin.at[2] ?? 1.2, 0.05);
      const z = pin.at[1];
      if (lamp.light.position.x !== x || lamp.light.position.y !== y || lamp.light.position.z !== z) moved = true;
      lamp.light.position.set(x, y, z);
      lamp.fill?.position.set(x, y, z);
      lamp.bulb.position.set(x, y, z);
      if (lamp.light instanceof THREE.SpotLight) {
        lamp.light.target.position.set(x, 0, z);
        lamp.light.target.updateMatrixWorld();
      }
      const { level, rgb } = homeMapLampOf(pin, states);
      // A bulb's own colour looks too strong on a wall, so it lights a little
      // paler, and its lowest levels still show.
      lamp.light.color.setRGB(rgb[0] * rgb[0] * 0.7 + 0.3, rgb[1] * rgb[1] * 0.7 + 0.3, rgb[2] * rgb[2] * 0.7 + 0.3, THREE.LinearSRGBColorSpace);
      lamp.fill?.color.copy(lamp.light.color);
      lamp.bulb.material.emissive.copy(lamp.light.color);
      lamp.target = level > 0 ? (0.06 + 0.94 * level) * lamp.peak * this.hour.lamps : 0;
      if (level > 0) lit.push({ lamp, level });
    }
    for (const [id, lamp] of this.lamps) {
      if (seen.has(id)) continue;
      this.dropLamp(lamp);
      this.lamps.delete(id);
      moved = true;
    }
    lit.sort((a, b) => b.level - a.level);
    const casting = new Set<Lamp>();
    let budget = this.settings.shadowBudget;
    for (const { lamp } of lit) {
      const cost = lamp.down ? 1 : 6;
      if (casting.size >= this.settings.shadowLights || cost > budget) continue;
      casting.add(lamp);
      budget -= cost;
    }
    for (const lamp of this.lamps.values()) {
      const cast = casting.has(lamp);
      if (lamp.light.castShadow !== cast) moved = true;
      lamp.light.castShadow = cast;
    }
    if (moved) this.redrawShadows();
  }

  /** Each TV holding a device lit or dark as `states` says its device is
   * (`homeMapScreenOn`); one frame is drawn for a change. */
  private lightScreens(states: HomeMapStates | undefined): void {
    for (const thing of this.things.values()) {
      const on = thing.device !== undefined && thing.piece?.kind === TV && homeMapScreenOn(thing.device, states);
      if (on === thing.screenOn) continue;
      thing.screenOn = on;
      lightScreen(thing);
    }
  }

  /** A light pin's light, its bulb and, for a ceiling light, its glow,
   * added to the scene unlit. */
  private makeLamp(pinId: string, down: boolean): Lamp {
    let light: THREE.PointLight | THREE.SpotLight;
    let fill: THREE.PointLight | undefined;
    if (down) {
      const spot = new THREE.SpotLight(0xffc98a, 0, 0, SPOT_ANGLE, SPOT_PENUMBRA, LAMP_DECAY);
      spot.shadow.mapSize.set(1024, 1024);
      spot.shadow.bias = -0.0008;
      spot.shadow.camera.near = 0.05;
      spot.shadow.camera.far = 15;
      // Its target is in the scene so it is placed with everything else.
      this.scene.add(spot.target);
      light = spot;
      // The glow casts nothing: its light is faint, and a shadow of it
      // would cost six maps.
      fill = new THREE.PointLight(0xffc98a, 0, 0, LAMP_DECAY);
      this.scene.add(fill);
    } else {
      light = new THREE.PointLight(0xffc98a, 0, 0, LAMP_DECAY);
      // A smaller map with a wider radius: a lamp's shade is no point, so
      // its shadows have soft edges, and six faces at 512 cost a quarter of
      // six at 1024.
      light.shadow.mapSize.set(512, 512);
      light.shadow.bias = -0.002;
      light.shadow.camera.near = 0.05;
    }
    light.shadow.radius = SHADOW_SOFTNESS;
    light.shadow.autoUpdate = false;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffc98a, emissiveIntensity: 0 }));
    // A larger ball round the bulb, never drawn, for clicks to find.
    const reach = new THREE.Mesh(new THREE.SphereGeometry(BULB_REACH, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    bulb.add(reach);
    bulb.userData.pick = { kind: "pin", pinId } satisfies HomeMap3DPick;
    bulb.userData.bulb = true;
    this.scene.add(light, bulb);
    return { light, fill, bulb, down, held: false, peak: down ? SPOT_CANDELA : LAMP_CANDELA, target: 0 };
  }

  /** A light pin's light taken out of the scene and freed. */
  private dropLamp(lamp: Lamp): void {
    this.scene.remove(lamp.light, lamp.bulb);
    if (lamp.light instanceof THREE.SpotLight) this.scene.remove(lamp.light.target);
    lamp.light.dispose();
    if (lamp.fill !== undefined) {
      this.scene.remove(lamp.fill);
      lamp.fill.dispose();
    }
    disposeTree(lamp.bulb);
  }

  /** The sun and the sky as `sky` says, the sun's shadow round `floor`.
   * True when anything changed: the sun's shadow is drawn again only then. */
  private setSky(sky: HomeMapSky, floor: HomeMapFloor): boolean {
    const b = floorBounds(floor);
    const key = JSON.stringify([sky, b]);
    if (key === this.skyKey) return false;
    this.skyKey = key;
    const mid = new THREE.Vector3((b.minX + b.maxX) / 2, 0.8, (b.minY + b.maxY) / 2);
    const half = Math.max(b.maxX - b.minX, b.maxY - b.minY) / 2 + 1.5;
    const reach = half * 3 + 10;
    const hour = (this.hour = lookHour(sky));
    this.sun.intensity = SUN_LIGHT * hour.sun;
    this.sun.color.setRGB(...hour.colour, THREE.SRGBColorSpace);
    this.sun.position.set(mid.x + hour.from[0] * reach, mid.y + hour.from[1] * reach, mid.z + hour.from[2] * reach);
    this.sun.target.position.copy(mid);
    this.sun.target.updateMatrixWorld();
    Object.assign(this.sun.shadow.camera, { left: -half * 1.4, right: half * 1.4, top: half * 1.4, bottom: -half * 1.4, near: 0.5, far: reach * 2 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.scene.environmentIntensity = SKY_LIGHT * hour.sky;
    (this.scene.background as THREE.Color).setRGB(...hour.ground, THREE.SRGBColorSpace);
    this.tools.glass.color.setRGB(...hour.glass, THREE.SRGBColorSpace);
    this.redrawShadows(true);
    return true;
  }

  /** The picked room's floor, each picked thing's box, or the picked wall,
   * door or window, outlined in blue. True when the outline changed. */
  private setMark(floor: HomeMapFloor, mark: HomeMap3DInput["mark"]): boolean {
    const roomOf = (id: string) => floor.rooms.find((r) => sameHomeMapId(r.id, id));
    const room = mark === undefined || !("roomId" in mark) ? undefined : roomOf(mark.roomId);
    const objects = mark === undefined || !("things" in mark) ? [] : mark.things.flatMap((t) => roomOf(t.roomId)?.objects[t.object] ?? []);
    const face = mark === undefined || !("piece" in mark) ? undefined : homeMapPieceFace(floor, mark.piece);
    const key = objects.length > 0 ? JSON.stringify(["things", objects.map((o) => [o.c, o.size, o.turn, o.lift ?? 0, objectGoesDown(o, this.input?.stairsDown === true)])])
      : face !== undefined ? JSON.stringify(["face", face])
      : room !== undefined ? JSON.stringify(["room", room.outline]) : "";
    this.markPiece = face === undefined || mark === undefined || !("piece" in mark) ? undefined : mark.piece;
    if (key === this.markKey) return false;
    this.markKey = key;
    if (this.mark !== undefined) {
      this.overlay.remove(this.mark);
      disposeTree(this.mark);
      this.lines.length = 0;
      this.mark = undefined;
    }
    for (const handle of this.handles) {
      this.overlay.remove(handle.sprite);
      handle.sprite.material.dispose();
    }
    this.handles = [];
    const material = () => {
      const m = new LineMaterial({ color: BLUE, linewidth: 2.5, depthTest: false, transparent: true, opacity: 0.95 });
      m.resolution.set(Math.max(this.host?.clientWidth ?? 1, 1), Math.max(this.host?.clientHeight ?? 1, 1));
      this.lines.push(m);
      return m;
    };
    if (objects.length > 0) {
      const marks = new THREE.Group();
      for (const object of objects) {
        const [w, d, h] = object.size;
        // Stairs going down are marked down their well.
        const y0 = objectGoesDown(object, this.input?.stairsDown === true) ? -h : Math.max(object.lift ?? 0, 0);
        const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const;
        const positions: number[] = [];
        for (let i = 0; i < 4; i += 1) {
          const [x0, z0] = corners[i]!;
          const [x1, z1] = corners[(i + 1) % 4]!;
          positions.push(x0, y0, z0, x1, y0, z1, x0, y0 + h, z0, x1, y0 + h, z1, x0, y0, z0, x0, y0 + h, z0);
        }
        const geometry = new LineSegmentsGeometry();
        geometry.setPositions(positions);
        const lines = new LineSegments2(geometry, material());
        lines.renderOrder = 10;
        const group = new THREE.Group();
        group.add(lines);
        group.position.set(object.c[0], 0, object.c[1]);
        group.rotation.y = (object.turn * Math.PI) / 180;
        marks.add(group);
      }
      this.mark = marks;
    } else if (room !== undefined && room.outline.length >= 3) {
      const points = [...room.outline, room.outline[0]!].flatMap(([x, y]) => [x, 0.02, y]);
      const geometry = new LineGeometry();
      geometry.setPositions(points);
      const line = new Line2(geometry, material());
      line.computeLineDistances();
      line.renderOrder = 10;
      this.mark = line;
    } else if (face !== undefined) {
      const group = new THREE.Group();
      const geometry = new LineGeometry();
      geometry.setPositions(pieceFaceLines(face));
      const line = new Line2(geometry, material());
      line.computeLineDistances();
      const pane = pieceFacePane(face, new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.2, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
      group.add(pane, line);
      group.traverse((o) => { o.renderOrder = 10; });
      this.mark = group;
      if (this.markPiece !== undefined) this.addHandles(this.markPiece, floor, face);
    }
    if (this.mark !== undefined) this.overlay.add(this.mark);
    return true;
  }

  /** The camera in front of the picked wall, door or window, on its room's
   * side and a little above, near enough to see it well. Turn back goes back. */
  lookAtPiece(): void {
    const pick = this.markPiece;
    const floor = this.input?.floor;
    const face = floor === undefined || pick === undefined ? undefined : homeMapPieceFace(floor, pick);
    const room = floor?.rooms.find((r) => pick !== undefined && sameHomeMapId(r.id, pick.roomId));
    if (face === undefined || room === undefined) return;
    const length = Math.max(Math.hypot(face.b[0]! - face.a[0]!, face.b[1]! - face.a[1]!), 0.01);
    const ux = (face.b[0]! - face.a[0]!) / length;
    const uy = (face.b[1]! - face.a[1]!) / length;
    const mid = [(face.a[0]! + face.b[0]!) / 2, (face.a[1]! + face.b[1]!) / 2] as const;
    const n = Math.max(room.outline.length, 1);
    const cx = room.outline.reduce((s, p) => s + p[0], 0) / n;
    const cy = room.outline.reduce((s, p) => s + p[1], 0) / n;
    let nx = -uy;
    let ny = ux;
    if ((cx - mid[0]) * nx + (cy - mid[1]) * ny < 0) {
      nx = -nx;
      ny = -ny;
    }
    const tall = face.z1 - face.z0;
    // The whole height of the room, so it reads against its wall.
    const wide = Math.max(length * 3, 3);
    const high = Math.max(tall * 1.5, (room.height > 0 ? room.height : 2.4) * 1.25);
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    const distance = Math.max(high / (2 * half), wide / (2 * half * this.camera.aspect));
    const target = new THREE.Vector3(mid[0], (room.height > 0 ? room.height : 2.4) / 2, mid[1]);
    this.controls.target.copy(target);
    this.camera.position.set(mid[0] + nx * distance, target.y + distance * 0.12, mid[1] + ny * distance);
    this.controls.update();
    this.framed = undefined;
    this.wake();
  }

  /** A round white handle at each place a picked piece drags from, the same
   * size on screen however near the camera is. */
  private addHandles(pick: Extract<HomeMap3DPick, { kind: "wall" | "opening" }>, floor: HomeMapFloor, face: NonNullable<ReturnType<typeof homeMapPieceFace>>): void {
    if (this.handleTexture === undefined && typeof document !== "undefined") {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      if (g !== null) {
        g.beginPath();
        g.arc(32, 32, 26, 0, Math.PI * 2);
        g.fillStyle = "#fff";
        g.fill();
        g.lineWidth = 9;
        g.strokeStyle = "#5b8def";
        g.stroke();
      }
      this.handleTexture = new THREE.CanvasTexture(c);
    }
    const tall = Math.max(this.host?.clientHeight ?? 600, 1);
    const size = (20 / tall) * 2 * Math.tan((this.camera.fov * Math.PI) / 360);
    for (const part of homeMapFaceHandles(pick, floor)) {
      const k = (part.x + 1) / 2;
      const at = new THREE.Vector3(
        face.a[0]! + (face.b[0]! - face.a[0]!) * k,
        part.z < 0 ? face.z0 : part.z > 0 ? face.z1 : (face.z0 + face.z1) / 2,
        face.a[1]! + (face.b[1]! - face.a[1]!) * k,
      );
      const material = new THREE.SpriteMaterial({ map: this.handleTexture ?? null, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false });
      const sprite = new THREE.Sprite(material);
      sprite.position.copy(at);
      sprite.scale.set(size, size, 1);
      sprite.renderOrder = 11;
      this.overlay.add(sprite);
      this.handles.push({ part, at, sprite });
    }
  }

  /** Keep drawing for a moment: the camera easing to rest, a light easing
   * to its new brightness. */
  wake(ms = 400): void {
    if (this.disposed || this.lost) return;
    this.awakeUntil = Math.max(this.awakeUntil, performance.now() + ms);
    if (this.frame === 0 && typeof requestAnimationFrame === "function") this.frame = requestAnimationFrame(this.tick);
  }

  /** One more frame's time for Auto's check: the time since the last
   * frame, when that one asked for this one, so a view at rest is never
   * timed. The middle of `SPEED_FRAMES` of them over
   * `HOME_MAP_SLOW_FRAME_MS` is slow, told once. */
  private timeFrame(now: number): void {
    const speed = this.speed;
    if (speed === undefined) return;
    const last = speed.last;
    speed.last = undefined;
    if (last === undefined) return;
    if (speed.skip > 0) {
      speed.skip -= 1;
      return;
    }
    speed.times.push(now - last);
    if (speed.times.length < SPEED_FRAMES) return;
    this.speed = undefined;
    if (homeMapMedianFrame(speed.times) > HOME_MAP_SLOW_FRAME_MS) this.onSlow?.();
  }

  private readonly tick = (): void => {
    this.frame = 0;
    if (this.disposed || this.lost) return;
    const started = performance.now();
    this.timeFrame(started);
    const moving = this.controls.update();
    let easing = false;
    for (const lamp of this.lamps.values()) {
      const gap = lamp.target - lamp.light.intensity;
      if (Math.abs(gap) > 0.01) {
        lamp.light.intensity += gap * 0.15;
        easing = true;
      } else {
        lamp.light.intensity = lamp.target;
      }
      // The bulb and a ceiling light's glow follow its level, whatever its
      // candela: a ceiling light's bulb looks as a lamp's at the same level.
      const share = lamp.light.intensity / lamp.peak;
      if (lamp.fill !== undefined) lamp.fill.intensity = share * LAMP_CANDELA * SPOT_FILL;
      lamp.bulb.material.emissiveIntensity = share * LAMP_CANDELA * BULB_GLOW;
      lamp.bulb.visible = !lamp.held && share > 0.01 / LAMP_CANDELA;
    }
    // A lamp's shade glows in its light's colour as its light is lit, easing
    // with it.
    for (const { holds, shade } of this.things.values()) {
      if (holds === undefined || shade === undefined) continue;
      const lamp = this.lamps.get(holds);
      if (lamp !== undefined) shade.emissive.copy(lamp.light.color);
      shade.emissiveIntensity = lamp === undefined ? 0 : (lamp.light.intensity / lamp.peak) * LAMP_CANDELA * SHADE_GLOW;
    }
    if (this.stepWalls(started)) easing = true;
    this.composer.render();
    // The controls' change while they ease after a drag wakes the view from
    // inside this tick, which may have asked for the next frame already;
    // asking again would draw the view twice a frame, then four times, and
    // so on for as long as the easing lasts.
    if (this.frame === 0 && (moving || easing || performance.now() < this.awakeUntil)) {
      this.frame = requestAnimationFrame(this.tick);
      if (this.speed !== undefined) this.speed.last = started;
    }
  };

  /** One frame drawn now, for timing it. */
  drawNow(): void {
    this.stepWalls(performance.now());
    this.composer.render();
  }

  /** The room the camera looks into: near enough to see a room rather than
   * the floor, the one under the point it turns round; the picked wall's,
   * door's or window's while it is looked at. */
  private focus(): string | undefined {
    const { target } = this.controls, far = this.camera.position.distanceTo(target);
    if (far > this.framedFar * 0.7) return undefined;
    const pick = this.markPiece;
    if (pick !== undefined && this.framed === undefined) return this.outlines.find((r) => sameHomeMapId(r.id, pick.roomId))?.id;
    return this.outlines.find((r) => lookInside([target.x, target.z], r.outline))?.id;
  }

  /** Step the walls that are in the way down, and back up when they are not: a
   * wall before the room looked into, and with the whole floor in view the
   * outside walls before it and, half way, those between its rooms. Rooms with
   * no wall between are looked into as one, and a wall that stands inside them
   * is half way down from near and far, so it does not come and go. A short
   * wall does not stand alone where those it goes with are down. The picked
   * wall, or a picked door's or window's, stands whole. True while any still
   * moves, a frame nearer each time. */
  private stepWalls(now: number): boolean {
    const eye = this.camera.position, { target } = this.controls, focus = this.focus(), pick = this.markPiece;
    const wx = eye.x - target.x, wz = eye.z - target.z, l = Math.hypot(wx, wz);
    const way = l > 0.01 ? [wx / l, wz / l] as const : [0, 1] as const;
    const share = this.wallsJump ? 1 : 1 - Math.exp((-Math.min(this.stepped === undefined ? 16 : now - this.stepped, 100) / 1000) * 9);
    this.wallsJump = false;
    const isPicked = (wall: WallNow) => pick !== undefined && sameHomeMapId(pick.roomId, wall.roomId) && (pick.kind === "wall" ? pick.wall === wall.wall : wall.openings.includes(pick.opening));
    const walls = [...this.rooms.values()].flatMap((r) => r.walls);
    this.shortWalls ??= lookShortWalls(walls.map((w) => w.plan));
    const heights = walls.map((wall) => {
      const { inner, space, inSpace } = wall.plan;
      const facing = wall.inward[0] * way[0] + wall.inward[1] * way[1];
      const ahead = (wall.middle[0] - target.x) * way[0] + (wall.middle[1] - target.z) * way[1] > 0.2;
      let height = wall.height;
      if (isPicked(wall)) return height;
      if (focus === undefined) height = inner ? INNER : facing < -0.12 ? STUB : wall.height;
      else if (space.includes(focus)) height = inSpace ? INNER : facing < -0.12 ? STUB : wall.height;
      // The other side of a wall of the room, or any wall between it and the
      // eye.
      else if (ahead) height = STUB;
      else if (inSpace || (Math.abs(facing) < 0.12 && inner)) height = INNER;
      else if (facing < -0.12 && !inner) height = STUB;
      return Math.min(height, wall.height);
    });
    let moves = false, moved = false;
    walls.forEach((wall, i) => {
      const met = this.shortWalls!.get(i);
      wall.target = met === undefined || isPicked(wall) ? heights[i]! : Math.min(heights[i]!, Math.max(...met.map((j) => heights[j]!)));
      if (wall.now === wall.target) return;
      moved = true;
      wall.now += (wall.target - wall.now) * share;
      if (Math.abs(wall.now - wall.target) < 0.004) wall.now = wall.target;
      else moves = true;
      standWall(wall);
    });
    this.stepped = moves ? now : undefined;
    if (moved) this.redrawShadows(true);
    return moves;
  }

  /** Free everything the GPU holds for this view and take the canvas off
   * the page. Models stay loaded for the next view. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.frame !== 0) cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (this.hoverFrame !== 0) cancelAnimationFrame(this.hoverFrame);
    this.hoverFrame = 0;
    this.observer?.disconnect();
    this.controls.dispose();
    for (const lamp of this.lamps.values()) {
      lamp.light.dispose();
      lamp.fill?.dispose();
    }
    this.sun.dispose();
    // The composer frees its two targets; each pass its own targets and
    // shaders (the scene passes hold none).
    for (const pass of this.composer.passes) pass.dispose();
    this.composer.dispose();
    for (const { group } of this.rooms.values()) this.dropRoom(group);
    for (const thing of this.things.values()) this.strip(thing);
    for (const lamp of this.lamps.values()) disposeTree(lamp.bulb);
    if (this.footing !== undefined) {
      disposeTree(this.footing.mesh);
      this.footing.mesh.material.map?.dispose();
    }
    this.handleTexture?.dispose();
    disposeTree(this.overlay);
    this.tools.surface.dispose();
    this.tools.glass.dispose();
    this.tools.unseen.dispose();
    this.tools.pane.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    // A context the browser took already cannot be let go again.
    if (!this.renderer.getContext().isContextLost()) this.renderer.forceContextLoss();
    this.canvas.remove();
    this.rooms.clear();
    this.things.clear();
    this.lamps.clear();
  }
}

interface HomeMapInputSeen extends HomeMap3DInput {
  turn: number;
}

/** A pin held by a thing: the thing, by its room and place in that room's
 * list, the thing itself, and the pin. */
interface HeldPin {
  roomId: string;
  object: number;
  thing: HomeMapObject;
  pin: HomeMapPin;
}

/** Each pin a thing of the floor holds, by its pin's id, as a reader takes
 * the links (`homeMapHeldPins`), a hidden thing holding nothing here: its
 * light is drawn as a plain bulb, so it can still be seen and clicked. */
function heldPinsOf(floor: HomeMapFloor): Map<string, HeldPin> {
  const links = homeMapHeldPins(floor);
  const out = new Map<string, HeldPin>();
  for (const pin of floor.pins) {
    const ref = links.get(pin.id.toUpperCase());
    if (ref === undefined) continue;
    const thing = floor.rooms.find((r) => sameHomeMapId(r.id, ref.roomId))?.objects[ref.object];
    if (thing === undefined || thing.hidden === true) continue;
    out.set(pin.id, { roomId: ref.roomId, object: ref.object, thing, pin });
  }
  return out;
}

function floorBounds(floor: HomeMapFloor): { minX: number; minY: number; maxX: number; maxY: number } {
  const points = floor.rooms.flatMap((r) => r.outline);
  if (points.length === 0) return { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

// ── the picker's pictures ────────────────────────────────────────────────

const THUMB_W = 176;
const THUMB_H = 132;
const MOST_THUMBS = 600;
const thumbs = new Map<string, string>();
const waiting = new Map<string, Promise<string | undefined>>();
/** What the pictures are drawn with, let go a few seconds after the last. */
let thumbSet: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; surface: LookSurface; sky: THREE.WebGLRenderTarget } | undefined;
let thumbRest: ReturnType<typeof setTimeout> | undefined;
let thumbQueue: Promise<unknown> = Promise.resolve();
/** Set once this device has given no 3D graphics to draw them with: it is
 * asked once, not once for every piece. */
let thumbsOff = false;

const thumbKey = (pieceId: string, decor: HomeMapDecor | undefined) => `${pieceId}|${JSON.stringify(decor ?? null)}`;

/** A piece's small picture, a PNG data URL: the piece at its own size and in
 * the home's style, as the 3D look draws it, seen from the front and a little
 * to one side, drawn once offscreen by the same three.js and kept. One at a
 * time; the drawing set is let go a few seconds after the last. */
export function homeMapPieceThumb(base: string, pieceId: string, decor?: HomeMapDecor): Promise<string | undefined> {
  const key = thumbKey(pieceId, decor), done = thumbs.get(key);
  if (done !== undefined) return Promise.resolve(done);
  if (thumbsOff) return Promise.resolve(undefined);
  let made = waiting.get(key);
  if (made === undefined) {
    const piece = homeMapPiece(pieceId), draw = () => (piece === undefined ? undefined : drawThumb(base, piece, decor, key));
    made = piece === undefined ? Promise.resolve(undefined) : (thumbQueue = thumbQueue.then(draw, draw)) as Promise<string | undefined>;
    waiting.set(key, made);
    void made.finally(() => waiting.delete(key)).catch(() => undefined);
  }
  return made;
}

/** A catalog piece at its own size. */
async function piecePile(base: string, piece: HomeMapFurniturePiece, style: LookStyle): Promise<LookPile | undefined> {
  const [w, d, h] = piece.size;
  if (piece.built !== undefined) return flightPile(homeMapStairShape(piece.id) ?? "stairsFlight", piece.size, false, style, undefined);
  const own = lookPieceOf(piece.kind, piece.id, [w, h, d]);
  if (own !== undefined) return lookPile(own, [w, h, d], style, { model: piece.id });
  const model = await loadModel(base, piece.id);
  return model === undefined ? undefined : lookModelPile(new LookPile(), model, piece.size, style, {}, false, false);
}

async function drawThumb(base: string, piece: HomeMapFurniturePiece, decor: HomeMapDecor | undefined, key: string): Promise<string | undefined> {
  if (thumbsOff) return undefined;
  if (thumbRest !== undefined) clearTimeout(thumbRest);
  thumbRest = undefined;
  if (thumbSet === undefined) {
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch {
      thumbsOff = true;
      return undefined;
    }
    renderer.setPixelRatio(2);
    renderer.setSize(THUMB_W, THUMB_H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    const scene = new THREE.Scene(), sky = skyLight(renderer), surface = new LookSurface(base, renderer.capabilities.getMaxAnisotropy(), () => undefined);
    scene.environment = sky.texture;
    // Less light than a room, as nothing here presses down what is too bright.
    scene.environmentIntensity = 0.62;
    const light = new THREE.DirectionalLight(0xfff1dc, 1.7);
    light.position.set(2, 4, 3);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.normalBias = 0.01;
    light.shadow.radius = 3;
    Object.assign(light.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 12 });
    scene.add(light);
    thumbSet = { renderer, scene, surface, sky };
  }
  try {
    return await drawnThumb(thumbSet, base, piece, decor, key);
  } finally {
    thumbRest = setTimeout(() => {
      thumbRest = undefined;
      thumbSet?.surface.dispose();
      thumbSet?.sky.dispose();
      thumbSet?.renderer.dispose();
      thumbSet?.renderer.forceContextLoss();
      thumbSet = undefined;
    }, 4000);
  }
}

async function drawnThumb({ renderer, scene, surface }: NonNullable<typeof thumbSet>, base: string, piece: HomeMapFurniturePiece, decor: HomeMapDecor | undefined, key: string): Promise<string | undefined> {
  const [pile] = await Promise.all([piecePile(base, piece, new LookStyle(lookColoursOf(decor))), LookSurface.loaded(base)]);
  if (pile === undefined) return undefined;
  const draws = lookDraws(pile), body = new THREE.Group();
  body.add(...meshesOf(draws, surface));
  scene.add(body);
  const [w, d, h] = piece.size;
  const camera = new THREE.PerspectiveCamera(28, THUMB_W / THUMB_H, 0.01, 50);
  const target = new THREE.Vector3(0, h / 2, 0);
  const radius = Math.max(Math.hypot(w, d, h) / 2, 0.05);
  const distance = (radius * 1.08) / Math.tan((14 * Math.PI) / 180);
  // From the front (+z) and a little to the right and above.
  const az = (32 * Math.PI) / 180;
  const el = (24 * Math.PI) / 180;
  camera.position.set(target.x + Math.sin(az) * Math.cos(el) * distance, target.y + Math.sin(el) * distance, target.z + Math.cos(az) * Math.cos(el) * distance);
  camera.lookAt(target);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL("image/png");
  scene.remove(body);
  for (const { geometry } of draws) geometry.dispose();
  thumbs.set(key, url);
  // Enough for every piece in a few styles; the oldest go first.
  for (const old of thumbs.keys()) {
    if (thumbs.size <= MOST_THUMBS) break;
    thumbs.delete(old);
  }
  return url;
}
