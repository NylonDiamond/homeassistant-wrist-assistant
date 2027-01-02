// The light of a photo you can control (app repo docs/night_plan_2027-01.md,
// section 5): the dark room plus each lamp's own light, as strong and as
// colored as the lamp is now, added in linear light.
//
// The same sum as the app's `PhotoRoomLight.swift` and `PhotoRoomLight.metal`. Keep
// the three the same: their tests share the numbers.

import type { HassEntityState } from "../ha-api.js";

export type Light3 = readonly [number, number, number];
/** Three rows of three. */
export type LightMatrix = readonly number[];

export interface PhotoSpot {
  id: string;
  /** Its middle and its size, shares of the picture. */
  x: number;
  y: number;
  w: number;
  h: number;
  entity?: string;
  name?: string;
  light?: { picture: string; gain: number; color?: number[] };
}

export interface PhotoScene {
  id: string;
  name: string;
  kind: string;
  size: [number, number];
  dark?: string;
  lit: string;
  spots: PhotoSpot[];
}

const CURVE = 1.7;
const SHARPEST = 4;
const LEAST = 0.004;

const linearOf = (v: number): number => (v <= 0.04045 ? Math.max(0, v) / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const displayOf = (v: number): number => (v <= 0.0031308 ? Math.max(0, v) * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);

/** A color of 0 to 1 as linear light. */
export const linearLight = (c: readonly number[]): Light3 => [linearOf(c[0]!), linearOf(c[1]!), linearOf(c[2]!)];
const luminance = (c: Light3): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** A lamp of a photo that was not measured. */
const WARM = linearLight([1, 0.66, 0.34]);

const diagonal = (a: number, b: number, c: number): LightMatrix => [a, 0, 0, 0, b, 0, 0, 0, c];

/** What a lamp's light is multiplied with. `level` is 0 to 1; `color` and
 * `was` are linear, now and when the light was measured. Undefined while the
 * lamp is off. */
export function lightMatrix(level: number, color?: Light3, measured?: Light3): LightMatrix | undefined {
  const strength = Math.min(1, Math.max(0, level)) ** CURVE;
  if (!(strength > 0)) return undefined;
  if (color === undefined || luminance(color) <= 0.0001) return diagonal(strength, strength, strength);
  const was = measured !== undefined && luminance(measured) > 0.0001 ? measured : WARM;
  const ratio = color.map((c, i) => Math.min(16, Math.max(0, c / luminance(color) / Math.max(was[i]! / luminance(was), 0.02))));
  const strange = 0.5 * (1 - Math.min(1, Math.min(...ratio) / 0.3));
  const full = 0.5 * luminance(color) + 0.5 * Math.max(...color);
  const share = [0.2126, 0.7152, 0.0722];
  return [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) =>
    strength * ((row === col ? Math.sqrt(ratio[row]!) * (1 - strange) : 0) + strange * (color[row]! / full) * share[col]!)));
}

function kelvinLight(kelvin: number): Light3 {
  const t = kelvin / 100;
  const part = (v: number) => (Number.isFinite(v) ? Math.min(255, Math.max(0, v)) / 255 : 0);
  return linearLight([
    part(t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592),
    part(t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492),
    part(t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307),
  ]);
}

/** The spots with a light of their own, in the order their pictures are drawn. */
export const photoLamps = (scene: PhotoScene): PhotoSpot[] => scene.spots.filter((spot) => spot.entity !== undefined && spot.light !== undefined);

/** Every lamp as it is now; with no states, each one full on. */
export function photoMatrices(scene: PhotoScene, states: Record<string, HassEntityState> | undefined): (LightMatrix | undefined)[] {
  return photoLamps(scene).map((spot) => {
    if (states === undefined) return lightMatrix(1);
    const state = Object.hasOwn(states, spot.entity!) ? states[spot.entity!] : undefined;
    if (state?.state !== "on") return undefined;
    const { brightness, rgb_color: rgb, color_temp_kelvin: kelvin } = state.attributes as Record<string, unknown>;
    const color = Array.isArray(rgb) && rgb.length === 3 && rgb.every((c) => typeof c === "number")
      ? linearLight(rgb.map((c: number) => c / 255))
      : typeof kelvin === "number" && kelvin > 0 ? kelvinLight(kelvin) : undefined;
    const was = spot.light!.color;
    return lightMatrix(typeof brightness === "number" ? brightness / 255 : 1, color, was?.length === 3 ? linearLight(was) : undefined);
  });
}

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => linearOf(i / 255));
const DISPLAY = Uint8ClampedArray.from({ length: 4096 }, (_, i) => Math.round(displayOf(i / 4095) * 255));

/** A scene at one size: its pictures' pixels (four bytes each), with each
 * lamp's light as sharp as the two big pictures. */
export class PhotoPainter {
  readonly #dark: Float32Array;
  readonly #lights: Float32Array[];

  constructor(dark: Uint8ClampedArray | undefined, lit: Uint8ClampedArray, lights: readonly { pixels: Uint8ClampedArray; gain: number }[]) {
    const light = (pixels: Uint8ClampedArray, gain = 1) => {
      const out = new Float32Array((pixels.length / 4) * 3);
      for (let i = 0, o = 0; i < pixels.length; i += 4) for (let c = 0; c < 3; c++) out[o++] = LINEAR[pixels[i + c]!]! * gain;
      return out;
    };
    const all = light(lit);
    this.#dark = dark === undefined ? all : light(dark);
    this.#lights = dark === undefined ? [] : lights.map((one) => light(one.pixels, one.gain));
    for (let i = 0; i < this.#dark.length && this.#lights.length > 0; i++) {
      const sum = this.#lights.reduce((total, one) => total + one[i]!, 0);
      const sharp = Math.min(Math.max(all[i]! - this.#dark[i]!, 0) / Math.max(sum, LEAST), SHARPEST);
      for (const one of this.#lights) one[i]! *= sharp;
    }
  }

  paint(matrices: readonly (LightMatrix | undefined)[], out: Uint8ClampedArray): void {
    const on = this.#lights.flatMap((light, i) => (matrices[i] === undefined ? [] : [{ light, m: matrices[i]! }]));
    for (let i = 0, o = 0; i < this.#dark.length; i += 3, o += 4) {
      let r = this.#dark[i]!, g = this.#dark[i + 1]!, b = this.#dark[i + 2]!;
      for (const { light, m } of on) {
        const x = light[i]!, y = light[i + 1]!, z = light[i + 2]!;
        r += m[0]! * x + m[1]! * y + m[2]! * z;
        g += m[3]! * x + m[4]! * y + m[5]! * z;
        b += m[6]! * x + m[7]! * y + m[8]! * z;
      }
      out[o] = DISPLAY[Math.min(4095, Math.max(0, r * 4095 + 0.5)) | 0]!;
      out[o + 1] = DISPLAY[Math.min(4095, Math.max(0, g * 4095 + 0.5)) | 0]!;
      out[o + 2] = DISPLAY[Math.min(4095, Math.max(0, b * 4095 + 0.5)) | 0]!;
      out[o + 3] = 255;
    }
  }
}

/** The part of the picture a tile names, kept inside it; all of it for none
 * (`photoCrop`). */
export function photoPart(raw: unknown): { x: number; y: number; w: number; h: number } {
  const whole = { x: 0, y: 0, w: 1, h: 1 };
  if (!Array.isArray(raw) || raw.length !== 4 || !raw.every((v) => typeof v === "number" && Number.isFinite(v))) return whole;
  const [x, y, w, h] = raw as [number, number, number, number];
  const left = Math.max(0, x), top = Math.max(0, y);
  const part = { x: left, y: top, w: Math.min(1, x + w) - left, h: Math.min(1, y + h) - top };
  return part.w >= 0.02 && part.h >= 0.02 ? part : whole;
}

/** The whole picture's place in a box that `part` of it fills, with no edge
 * empty (the app's `PhotoFrame`). */
export function photoFrame(aspect: number, part: ReturnType<typeof photoPart>, width: number, height: number): { left: number; top: number; width: number; height: number } {
  const scale = Math.max(width / (part.w * aspect), height / part.h);
  const w = aspect * scale;
  const held = (at: number, room: number, size: number) => Math.min(0, Math.max(room - size, at));
  return {
    left: held(width / 2 - (part.x + part.w / 2) * w, width, w),
    top: held(height / 2 - (part.y + part.h / 2) * scale, height, scale),
    width: w, height: scale,
  };
}

/** The same on a page with no part picked: filled, unless that would leave a
 * thing outside. Then as large as it can be with all of them in sight. */
export function photoPageFrame(aspect: number, spots: readonly PhotoSpot[], width: number, height: number, margin: number): ReturnType<typeof photoFrame> {
  const ends = (of: (spot: PhotoSpot) => number): [number, number] => (spots.length === 0 ? [0.5, 0.5] : [Math.min(...spots.map(of)), Math.max(...spots.map(of))]);
  const [left, right] = ends((spot) => spot.x);
  const [top, bottom] = ends((spot) => spot.y);
  const scale = Math.max(Math.min(width / aspect, height), Math.min(
    Math.max(width / aspect, height),
    (width - margin * 2) / Math.max(0.001, (right - left) * aspect),
    (height - margin * 2) / Math.max(0.001, bottom - top),
  ));
  const start = (low: number, high: number, room: number, size: number): number => {
    const middle = (room - size) / 2;
    return size <= room ? middle : Math.min(0, Math.max(room - size, Math.min(Math.max(middle, margin - low * size), room - margin - high * size)));
  };
  return { left: start(left, right, width, aspect * scale), top: start(top, bottom, height, scale), width: aspect * scale, height: scale };
}
