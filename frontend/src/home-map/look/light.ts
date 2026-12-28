// The 3D view's light by the hour, ported from the app's `HomeLookLight.swift`:
// a soft sun and a warm sky by day, amber when the sun is low, and a faint blue
// moon at night so the shapes still read. Pure numbers; `scene3d.ts` turns them
// into lights.

import type { HomeMapSky } from "../sun.js";
import type { V3 } from "./mesh.js";

export interface LookHour {
  /** The way to the sun or the moon, one unit long. */
  from: V3;
  /** Its colour, sRGB, and how strong it is, 1 a high sun. */
  colour: V3;
  sun: number;
  /** The sky's light, 1 by day. */
  sky: number;
  /** How strong a lamp at full is: less by day, as an eye sees it. */
  lamps: number;
  /** The window glass, sRGB. */
  glass: V3;
  /** Behind the house, sRGB. */
  ground: V3;
}

interface Hour {
  sun: V3;
  glass: V3;
  ground: V3;
  strength: number;
  /** A power of 2. */
  sky: number;
  lamps: number;
}

const DAY: Hour = { sun: [1, 0.94, 0.85], glass: [0.84, 0.92, 0.95], ground: [0.906, 0.867, 0.804], strength: 3600, sky: 0.45, lamps: 0.35 };
const LOW: Hour = { sun: [1, 0.7, 0.48], glass: [1, 0.8, 0.66], ground: [0.294, 0.251, 0.224], strength: 1900, sky: -0.45, lamps: 0.85 };
const NIGHT: Hour = { sun: [0.56, 0.64, 0.85], glass: [0.06, 0.1, 0.18], ground: [0.106, 0.114, 0.137], strength: 520, sky: -1.7, lamps: 1 };
const MOON: V3 = [6 / Math.hypot(6, 9, 6), 9 / Math.hypot(6, 9, 6), 6 / Math.hypot(6, 9, 6)];

const unit = (v: number) => Math.max(0, Math.min(1, v));

/** The light under `sky`. */
export function lookHour(sky: HomeMapSky): LookHour {
  const warm = unit(sky.warm), dark = 1 - unit(sky.sky), sun = unit(sky.sun);
  const mix = (a: number, b: number, c: number) => {
    const lit = a + (b - a) * warm;
    return lit + (c - lit) * dark;
  };
  const one = (of: (h: Hour) => number) => mix(of(DAY), of(LOW), of(NIGHT));
  const three = (of: (h: Hour) => V3): V3 => [one((h) => of(h)[0]), one((h) => of(h)[1]), one((h) => of(h)[2])];
  const direct = DAY.strength + (LOW.strength - DAY.strength) * warm;
  // The moon takes over as the sun goes, so a room is never flat.
  const moon = sun * direct < NIGHT.strength * dark;
  const [x, y, z] = [sky.dir[0], Math.max(sky.dir[1], 0.3), sky.dir[2]], l = Math.hypot(x, y, z);
  return {
    from: moon ? MOON : [x / l, y / l, z / l],
    colour: moon ? NIGHT.sun : [mixed(0, warm), mixed(1, warm), mixed(2, warm)],
    sun: (moon ? NIGHT.strength * dark : sun * direct) / DAY.strength,
    sky: 2 ** (one((h) => h.sky) - DAY.sky),
    lamps: one((h) => h.lamps),
    glass: three((h) => h.glass),
    ground: three((h) => h.ground),
  };
}

/** The sun's own colour is paler here than the app's numbers, whose light a
 * camera's curve pales after. */
const mixed = (i: 0 | 1 | 2, warm: number) => (DAY.sun[i] + (LOW.sun[i] - DAY.sun[i]) * warm) ** 0.35;

/** The sky as a small picture all round, sRGB with alpha, its foot first:
 * bright and warm overhead, dimmer at the sides, a brown floor under it. */
export function lookSkyPicture(width: number, height: number): Uint8Array<ArrayBuffer> {
  const stops: readonly V3[] = [[0.42, 0.36, 0.31], [0.72, 0.66, 0.6], [1, 0.97, 0.93]];
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const t = ((y + 0.5) / height) * 2, i = t < 1 ? 0 : 1, k = t - i;
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      for (const c of [0, 1, 2] as const) out[at + c] = Math.round((stops[i]![c] + (stops[i + 1]![c] - stops[i]![c]) * k) * 255);
      out[at + 3] = 255;
    }
  }
  return out;
}
