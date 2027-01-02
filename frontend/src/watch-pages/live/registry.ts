// Every face's drawer, by its id. A family is one file. The first 91 faces are
// here; the drawings of the newer ones come when a tile first wants one
// (`looks/index.ts`), and until then it stands as `quietStill`. A face nobody
// draws yet stands as `plainStill`.

import { cameraFamily } from "./camera.js";
import { climateFamily } from "./climate.js";
import { energyFamily } from "./energy.js";
import { houseFamily } from "./house.js";
import type { LiveFamily, LiveStill } from "./kit.js";
import { mediaFamily } from "./media.js";
import { liveFace } from "../live-tiles.js";
import { isLooksBoard, loadedLooks } from "./looks/index.js";
import { plainStill, quietStill } from "./plain.js";
import { roomFamily } from "./room.js";
import { roompaneFamily } from "./roompane.js";
import { weekboardFamily } from "./weekboard.js";
import { timeFamily } from "./time.js";
import { weatherFamily } from "./weather.js";
import { shadesFamily } from "./shades.js";
import { lightsFamily } from "./lights.js";
import { switchesFamily } from "./switches.js";
import { heatingFamily } from "./heating.js";
import { entriesFamily } from "./entries.js";
import { soundFamily } from "./sound.js";
import { daysFamily } from "./days.js";
import { thingsFamily } from "./things.js";
import { upkeepFamily } from "./upkeep.js";

export const LIVE_FAMILIES: Readonly<Record<string, LiveFamily>> = {
  room: roomFamily,
  roompane: roompaneFamily,
  weekboard: weekboardFamily,
  climate: climateFamily,
  camera: cameraFamily,
  weather: weatherFamily,
  energy: energyFamily,
  media: mediaFamily,
  house: houseFamily,
  time: timeFamily,
  shades: shadesFamily,
  lights: lightsFamily,
  switches: switchesFamily,
  heating: heatingFamily,
  entries: entriesFamily,
  sound: soundFamily,
  days: daysFamily,
  things: thingsFamily,
  upkeep: upkeepFamily,
};

const FAMILIES: ReadonlyMap<string, LiveFamily> = new Map(Object.values(LIVE_FAMILIES).flatMap((family) => Object.keys(family.stills).map((id) => [id, family] as const)));

/** Whose drawing a face is: one of the first load, or of the looks that have
 * come. Undefined while they have not. */
export function liveFamilyOf(face: string): LiveFamily | undefined {
  return FAMILIES.get(face) ?? loadedLooks(liveFace(face)?.board);
}

/** Whether a face's drawing has yet to come. */
export function liveStillIsComing(face: string): boolean {
  return !FAMILIES.has(face) && loadedLooks(liveFace(face)?.board) === undefined && isLooksBoard(liveFace(face)?.board);
}

export function liveStillFor(face: string): LiveStill {
  return liveFamilyOf(face)?.stills[face] ?? (liveStillIsComing(face) ? quietStill : plainStill);
}

export const LIVE_FAMILY_STYLES: string = Object.values(LIVE_FAMILIES).map((family) => family.styles).join("\n");
