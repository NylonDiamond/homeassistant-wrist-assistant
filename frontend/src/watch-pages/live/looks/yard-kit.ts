// What the stills of the grill, the tanks and the sauna share: the pens of the
// mock (tiles/yard.js of docs/new-subjects-mocks-2026-12 in the app repo), and a
// heat as the app reads it (LiveYardParts.swift).

import type { LiveEntity } from "../../live-tiles.js";
import { lg } from "../art.js";
import { type LiveBox, clamp, isGone, numberOf } from "../kit.js";
import { mix } from "./doors-kit.js";

export { html, nothing } from "lit";
export type { TemplateResult } from "lit";
export { lg, rg } from "../art.js";
export { line } from "../fit.js";
export { artId, asStrip, clamp, growth, isGone, numberOf } from "../kit.js";
export type { LiveBox, LiveDraw, LiveFamily, LivePicture, LiveStill } from "../kit.js";
export { mix } from "./doors-kit.js";
export { called, cut, f, given, lh, rnd, scene, times } from "./machines-kit.js";

/** A drawing: its gradients and clips, and its shapes. */
export interface Drawn {
  d: string;
  s: string;
}

const one = (n: number): number => +n.toFixed(1);

/** A gradient from one place to another. */
export const lu = (id: string, x1: number, y1: number, x2: number, y2: number, ...stops: Parameters<typeof lg>[1][]): string =>
  lg(id, ...stops).replace('x1="0" y1="0" x2="0" y2="1"', `gradientUnits="userSpaceOnUse" x1="${one(x1)}" y1="${one(y1)}" x2="${one(x2)}" y2="${one(y2)}"`);

/** The color at a place of a table of colors. */
export function ramp(table: readonly (readonly [at: number, color: string])[], value: number): string {
  const next = table.findIndex(([at]) => value <= at);
  if (next === 0) return table[0]![1];
  if (next < 0) return table[table.length - 1]![1];
  const [low, from] = table[next - 1]!,
    [high, to] = table[next]!;
  return mix(from, to, (value - low) / (high - low));
}

/** Clockwise from one angle to another, 0 to the right. */
export function arc(x: number, y: number, r: number, from: number, to: number): string {
  const at = (angle: number) => `${one(x + r * Math.cos((angle * Math.PI) / 180))} ${one(y + r * Math.sin((angle * Math.PI) / 180))}`;
  return `M${at(from)}A${one(r)} ${one(r)} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
}

/** The large number, larger on an iPad's page with the thing it is of. */
export const bigger = (k: number): string => (k > 1.02 ? `font-size:${(44 * k).toFixed(1)}px;line-height:1` : "");

export const isWide = (b: LiveBox): boolean => b.w > (b.watch ? 150 : 240);
export const NO_READING = "No reading";

// ── heat ─────────────────────────────────────────────────────────────────

/** The rules are written in °F. The same heat in °C is a whole degree too. */
export const rule = (fahrenheit: number, celsius: boolean): number => (celsius ? Math.round((fahrenheit - 32) / 1.8) : fahrenheit);
export const fahrenheit = (value: number, celsius: boolean): number => (celsius ? value * 1.8 + 32 : value);
export const isCelsius = (entity: LiveEntity | undefined): boolean => entity?.attributes?.unit_of_measurement === "°C";
/** Food is never said to be hotter than it is: 164.6 is 164. */
export const heatWords = (value: number): string => `${Math.floor(value + 0.001)}°`;

/** How long a probe's number counts: one that was pulled out often keeps its
 * last number for ever. */
const GOOD = 15 * 60_000;
/** A probe's heat, undefined for "No reading". */
export function probeHeat(entity: LiveEntity | undefined, now = Date.now()): number | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  if (value === undefined) return undefined;
  const { last_changed, last_updated } = entity as { last_changed?: unknown; last_updated?: unknown };
  const read = Math.max(...[last_changed, last_updated].map((at) => (typeof at === "string" ? Date.parse(at) : NaN)).filter(Number.isFinite), -Infinity);
  return Number.isFinite(read) && now - read > GOOD ? undefined : Math.floor(value + 0.001);
}

/** "40 min", "2 h": to the minute up to 20, then to 5. */
export function timeWords(minutes: number): string {
  const m = Math.max(1, minutes),
    whole = m <= 20 ? Math.ceil(m) : Math.round(m / 5) * 5;
  return whole < 100 ? `${whole} min` : `${Math.round(m / 60)} h`;
}

/** How far something is on its way, 0 to 1. */
export const share = (value: number, from: number, to: number): number => (to > from ? clamp((value - from) / (to - from), 0, 1) : 1);
