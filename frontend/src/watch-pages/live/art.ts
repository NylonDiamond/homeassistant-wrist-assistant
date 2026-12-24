// What the pictures of several families are made of: drawn SVG from the mocks
// as text, its gradients, the moon, and the clock.

import type { TemplateResult } from "lit";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveDraw, isGone, numberOf } from "./kit.js";
import { art } from "./words.js";

export { art, clockWords, hourWords, listOf, minutesOf, plainName as wordsOf, textOf } from "./words.js";

/** Offset, color, and opacity where it is not whole. */
type Stop = readonly [offset: number, color: string, opacity?: number];
const stops = (list: readonly Stop[]): string => list.map(([o, k, a]) => `<stop offset="${o}" stop-color="${k}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");

/** A gradient from the top down, and one from a point out. */
export const lg = (id: string, ...c: Stop[]): string => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(c)}</linearGradient>`;
export const rg = (id: string, cx: number, cy: number, r: number, ...c: Stop[]): string => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops(c)}</radialGradient>`;

/** One moon for every night: full, cool white, the same as on the weather tile. */
export const moonDef = (id: string): string => `<radialGradient id="${id}" cx=".42" cy=".36" r=".7"><stop stop-color="#fffdf6"/><stop offset=".6" stop-color="#efeef0"/><stop offset="1" stop-color="#b9c0d6"/></radialGradient>`;
export const moon = (id: string, x: number, y: number, r: number): string => `<g transform="translate(${x - r} ${y - r}) scale(${r / 20})"><circle cx="20" cy="20" r="20" fill="url(#${id})"/><g fill="#8d97b4"><ellipse opacity=".3" cx="13" cy="13" rx="6.500" ry="5"/><ellipse opacity=".24" cx="21.500" cy="10.500" rx="4.500" ry="3"/><ellipse opacity=".26" cx="24" cy="17" rx="5" ry="4"/><ellipse opacity=".2" cx="10" cy="22" rx="4" ry="5.500"/><ellipse opacity=".16" cx="17" cy="28" rx="3.500" ry="2.500"/><ellipse opacity=".22" cx="31" cy="15" rx="2.200" ry="3"/></g></g>`;

/** A drawn picture that fills its box, cut to its shape. */
export const picture = (viewBox: string, inner: string, fit = "xMidYMid slice"): TemplateResult => art(`<svg class="rmart" viewBox="${viewBox}" preserveAspectRatio="${fit}" aria-hidden="true">${inner}</svg>`);

/** When Home Assistant last saw the state change. */
export function changedAt(entity: LiveEntity | undefined): Date | undefined {
  const raw = (entity as { last_changed?: unknown } | undefined)?.last_changed;
  const at = typeof raw === "string" ? Date.parse(raw) : NaN;
  return Number.isFinite(at) ? new Date(at) : undefined;
}

/** The first entity of a role that has something to say. */
export const heard = (t: LiveDraw, role: string): LiveEntity | undefined => t.role(role).find((one) => !isGone(one));

/** 24 min, 1 hr 12 min. */
export function minuteWords(minutes: number, hour = "hr"): string {
  const m = Math.max(1, Math.round(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} ${hour}${m % 60 === 0 ? "" : ` ${m % 60} min`}`;
}

/** The longest of these words that fits in `px`, as Inter sets them. */
export const fitting = (px: number, size: number, ...words: string[]): string => words.find((one) => one.length * size * 0.55 <= px) ?? words[words.length - 1]!;

export const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;
export const sentence = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

/** A power sensor in kilowatts. */
export function kilowatts(entity: LiveEntity | undefined): number | undefined {
  const value = isGone(entity) ? undefined : numberOf(entity);
  if (value === undefined) return undefined;
  const unit = String(entity?.attributes?.unit_of_measurement ?? "W").trim();
  return unit === "kW" ? value : unit === "MW" ? value * 1000 : value / 1000;
}
