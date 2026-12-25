// Every face's drawer, by its id. A family is one file; a face it does not draw
// yet stands as `plainStill`.

import { cameraFamily } from "./camera.js";
import { climateFamily } from "./climate.js";
import { energyFamily } from "./energy.js";
import { houseFamily } from "./house.js";
import type { LiveFamily, LiveStill } from "./kit.js";
import { mediaFamily } from "./media.js";
import { plainStill } from "./plain.js";
import { roomFamily } from "./room.js";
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

const STILLS: ReadonlyMap<string, LiveStill> = new Map(Object.values(LIVE_FAMILIES).flatMap((family) => Object.entries(family.stills)));

export function liveStillFor(face: string): LiveStill {
  return STILLS.get(face) ?? plainStill;
}

export const LIVE_FAMILY_STYLES: string = Object.values(LIVE_FAMILIES).map((family) => family.styles).join("\n");
