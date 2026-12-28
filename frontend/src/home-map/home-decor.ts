// What the whole home is made of (`doc.decor`), as the iPhone's Home Style
// edits it: a style, and over it the walls, the floors that are not tiled and
// the seats. The choices, their names and what a pick does are the phone's
// (`HomeMapDecorPanel.swift` in the app's repo); the 3D view draws it
// (`look/style.ts`).
//
// Every edit is a pure function like those of `edit-ops.ts`: a new document,
// or undefined when nothing changes. A key this panel does not know, or a
// newer app's style or floor, stays as it was until its own part is picked
// again.

import type { HomeMapPartPreset } from "./furniture.js";
import { homeFloorGuess } from "./geometry.js";
import {
  type HomeMapDecor,
  type HomeMapDecorFloor,
  type HomeMapDecorStyle,
  type HomeMapDocument,
  type HomeMapRoom,
  HOME_MAP_DECOR_FLOORS,
  HOME_MAP_DECOR_STYLES,
  isHomeMapPartColor,
  orderedDocument,
  orderedRoom,
} from "./model.js";

export const HOME_DECOR_STYLE_NAMES: Readonly<Record<HomeMapDecorStyle, string>> = {
  cozy: "Cozy",
  oak: "Warm Oak",
  light: "Light and Airy",
  dark: "Dark and Moody",
};

export const HOME_DECOR_FLOOR_NAMES: Readonly<Record<HomeMapDecorFloor, string>> = {
  carpet: "Carpet",
  boards: "Boards",
  herringbone: "Herringbone",
};

export const HOME_DECOR_WALLS: readonly HomeMapPartPreset[] = [
  { name: "White", hex: "#F6F4EF" },
  { name: "Cream", hex: "#ECE5D9" },
  { name: "Sand", hex: "#D9C3A9" },
  { name: "Light gray", hex: "#C9C7C2" },
  { name: "Sage", hex: "#A9B5A2" },
  { name: "Blue gray", hex: "#8B9AA6" },
  { name: "Blush", hex: "#D9BBAE" },
  { name: "Charcoal", hex: "#4C5054" },
];

export const HOME_DECOR_FABRICS: readonly HomeMapPartPreset[] = [
  { name: "Cream", hex: "#E3D9C8" },
  { name: "Sage", hex: "#8B9678" },
  { name: "Clay", hex: "#BD7450" },
  { name: "Blue gray", hex: "#93A1A8" },
  { name: "Mustard", hex: "#C9A24D" },
  { name: "Cocoa", hex: "#5A4A44" },
  { name: "Navy", hex: "#3B4A63" },
  { name: "Charcoal", hex: "#4A4C50" },
];

const CARPETS: readonly HomeMapPartPreset[] = [
  { name: "Cream", hex: "#D8CFBF" },
  { name: "Beige", hex: "#B9AB98" },
  { name: "Gray", hex: "#A3A19C" },
  { name: "Slate", hex: "#6D7278" },
  { name: "Brown", hex: "#7D6552" },
];

const BOARDS: readonly HomeMapPartPreset[] = [
  { name: "Pale oak", hex: "#DCC5A2" },
  { name: "Oak", hex: "#C08A55" },
  { name: "Gray oak", hex: "#A08D78" },
  { name: "Walnut", hex: "#7A4F33" },
  { name: "Dark", hex: "#4B362A" },
];

/** The home's style, the first one when it has none this panel knows. */
export function homeDecorStyle(decor: HomeMapDecor | undefined): HomeMapDecorStyle {
  return HOME_MAP_DECOR_STYLES.find((s) => s === decor?.style) ?? "cozy";
}

/** What the home's floors are laid with, or undefined for Auto. */
export function homeDecorFloor(decor: HomeMapDecor | undefined): HomeMapDecorFloor | undefined {
  return HOME_MAP_DECOR_FLOORS.find((f) => f === decor?.floor);
}

/** The colours that suit the floors the home has: the first style's Auto is
 * mostly carpet, the others' boards. */
export function homeDecorFloorColors(decor: HomeMapDecor | undefined): readonly HomeMapPartPreset[] {
  const floor = homeDecorFloor(decor);
  if (floor === undefined) return homeDecorStyle(decor) === "cozy" ? CARPETS : BOARDS;
  return floor === "carpet" ? CARPETS : BOARDS;
}

/** One pick. Null is Auto. */
export type HomeDecorChange =
  | { style: HomeMapDecorStyle }
  | { floor: HomeMapDecorFloor | null }
  | { walls: string | null }
  | { floorColor: string | null }
  | { fabric: string | null };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function withDecor(doc: HomeMapDocument, next: Readonly<Record<string, unknown>>): HomeMapDocument | undefined {
  const { decor: _old, ...rest } = doc;
  const { style, walls, floor, floorColor, fabric, ...unknown } = next;
  // In the contract's order, as both checks write it.
  const decor = Object.fromEntries(Object.entries({ style, walls, floor, floorColor, fabric, ...unknown }).filter(([, v]) => v !== undefined));
  if (same(decor, doc.decor ?? {})) return undefined;
  return orderedDocument({ ...rest, decor: decor as HomeMapDecor });
}

/**
 * The home's style with one pick made. A style starts from its own colours,
 * so it takes the walls, floors and seats picked before it away; other floors
 * take the floors' colour away, which was for the old ones; the floors it has
 * already, and a colour it has already, change nothing.
 */
export function setHomeDecor(doc: HomeMapDocument, change: HomeDecorChange): HomeMapDocument | undefined {
  const now: Record<string, unknown> = { ...(doc.decor ?? {}) };
  if ("style" in change) {
    if (!HOME_MAP_DECOR_STYLES.includes(change.style)) return undefined;
    const { style: _s, walls: _w, floor: _f, floorColor: _c, fabric: _b, ...unknown } = now;
    return withDecor(doc, change.style === "cozy" ? unknown : { ...unknown, style: change.style });
  }
  if ("floor" in change) {
    const floor = change.floor ?? undefined;
    if (floor !== undefined && !HOME_MAP_DECOR_FLOORS.includes(floor)) return undefined;
    if (now.floor === floor) return undefined;
    return withDecor(doc, { ...now, floor, floorColor: undefined });
  }
  const [key, color] = Object.entries(change)[0]!;
  if (color !== null && !isHomeMapPartColor(color)) return undefined;
  return withDecor(doc, { ...now, [key]: color?.toUpperCase() });
}

// ── rooms with walls or a floor of their own ─────────────────────────────

/** Whether the room is tiled when nobody chose its floor. */
function tiledByNature(room: HomeMapRoom): boolean {
  const guess = homeFloorGuess(room);
  return guess === "tile" || guess === "stone";
}

/** Whether the room has a floor of its own where the home's would go. A
 * tiled room stays tiled, so its tiles are none. */
function hasOwnFloor(room: HomeMapRoom): boolean {
  switch (room.finish) {
    case "tile": case "stone": return false;
    case "wood": case "carpet": return true;
    case "plain": return !tiledByNature(room);
    default: return room.floorColor !== undefined && !tiledByNature(room);
  }
}

function homeFloorOver(room: HomeMapRoom, floor: HomeMapDecorFloor | undefined): HomeMapRoom {
  if (!hasOwnFloor(room)) return room;
  const { finish, floorColor: _c, ...rest } = room;
  // A kitchen that was given boards would go back to tiles.
  if (!tiledByNature(room)) return rest;
  const kept = floor === undefined ? finish : floor === "carpet" ? "carpet" as const : "wood" as const;
  return kept === undefined ? rest : { ...rest, finish: kept };
}

function homeWallsOver(room: HomeMapRoom): HomeMapRoom {
  if (room.wallColor === undefined) return room;
  const { wallColor: _c, ...rest } = room;
  return rest;
}

const PART = { walls: homeWallsOver, floors: homeFloorOver } as const;

/** How many rooms, on every floor, would change if the home's walls or
 * floors were theirs too. None while the home has no walls or floors of its
 * own to give them. */
export function homeDecorOwnRooms(doc: HomeMapDocument, part: "walls" | "floors"): number {
  const decor = doc.decor;
  const floor = homeDecorFloor(decor);
  if (part === "walls" ? decor?.walls === undefined : floor === undefined && decor?.floorColor === undefined && homeDecorStyle(decor) === "cozy") return 0;
  return doc.floors.reduce((n, f) => n + f.rooms.filter((r) => !same(orderedRoom(PART[part](r, floor)), orderedRoom(r))).length, 0);
}

/** The home's walls or floors in the rooms that have their own too. */
export function homeDecorEverywhere(doc: HomeMapDocument, part: "walls" | "floors"): HomeMapDocument | undefined {
  if (homeDecorOwnRooms(doc, part) === 0) return undefined;
  const floor = homeDecorFloor(doc.decor);
  return { ...doc, floors: doc.floors.map((f) => ({ ...f, rooms: f.rooms.map((r) => orderedRoom(PART[part](r, floor))) })) };
}

/** What the button that does it says. */
export function homeDecorOwnRoomsWords(count: number, part: "walls" | "floors"): string {
  if (part === "walls") return count === 1 ? "Also in the room that has its own walls" : `Also in the ${count} rooms that have their own walls`;
  return count === 1 ? "Also in the room that has its own floor" : `Also in the ${count} rooms that have their own floor`;
}
