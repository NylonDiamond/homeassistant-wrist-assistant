// A print job: the thing on the plate, solid as high as it is printed, and how
// far it is. The app's is LivePrintJob.swift.

import { html, nothing } from "lit";
import { printOf } from "../things.js";
import { type LiveDraw, type LiveStill, asStrip, clamp, isGone } from "../kit.js";
import { called, f, minutesOf, scene, spell } from "./machines-kit.js";
import { CALM, type Pair, digitsHigh, ground, number, round, run, strip, words } from "../deep.js";
import { firstFit } from "../fit.js";

export interface Job {
  name: string;
  gone: boolean;
  /** It prints now. */
  runs: boolean;
  done: boolean;
  /** 0 to 1; undefined where nobody says. */
  part: number | undefined;
  /** "64" with a percent, else a word. */
  number: string;
  percent: boolean;
  line: string;
  /** The button on it. */
  next: "pause.fill" | "play.fill" | undefined;
}

const TAILS = ["print progress", "print status", "current stage", "progress", "status", "percentage", "completion", "state"];

export function jobOf(t: LiveDraw): Job {
  const name = called(t, "3D Printer", TAILS);
  if (t.sample) return { name, gone: false, runs: true, done: false, part: 0.64, number: "64", percent: true, line: "1 h 12 min left", next: "pause.fill" };
  const own = t.entity !== undefined && !t.picked("progress") && (isGone(t.entity) || t.entity.attributes?.unit_of_measurement === "%") ? t.entity : undefined;
  const status = t.role("status")[0] ?? (own === undefined ? t.entity : undefined),
    left = t.role("left")[0],
    said = printOf(own ?? t.role("progress")[0], status, left);
  if (said.gone) return { name, gone: true, runs: false, done: false, part: undefined, number: "No answer", percent: false, line: "", next: undefined };
  const done = said.words === "Done",
    held = said.words === "Paused",
    still = done || held || ["Failed", "Stopped", "Not printing", "Off"].includes(said.words),
    runs = !still,
    minutes = isGone(left) ? undefined : minutesOf(left),
    time = minutes !== undefined && minutes > 0 ? `${spell(minutes)} left` : "";
  const next = runs && t.role("pause").length > 0 ? ("pause.fill" as const) : held && t.role("resume").length > 0 ? ("play.fill" as const) : undefined;
  if (done) return { name, gone: false, runs, done, part: 1, number: "Done", percent: false, line: "", next };
  if (said.part === undefined || said.words === "Failed") return { name, gone: false, runs, done, part: said.part, number: runs ? "Printing" : said.words, percent: false, line: runs ? time : said.part === undefined ? "" : `at ${Math.round(said.part * 100)}%`, next };
  return { name, gone: false, runs, done, part: said.part, number: String(Math.round(said.part * 100)), percent: true, line: held ? "Paused" : time === "" ? "Printing" : time, next };
}

const [TALL, PLATE, RIB, WIDE, DEEP] = [66, 9, 52, 64, 46];
/** Of the bracket: from its left corner to its right one, and from its foot up. */
const SIZE = { w: (WIDE + DEEP) * 0.866, h: TALL + (WIDE + DEEP) * 0.44 };
interface Paint { top: string; left: string; right: string; hot: string; ghost: string }
const ON: Paint = { top: "#ffb27a", left: "#f0813c", right: "#b9541d", hot: "#fff0d8", ghost: "#ffd9b8" },
  REST: Paint = { top: "#aeb6c2", left: "#808a98", right: "#59626f", hot: "#c9d0da", ghost: "#d5dbe4" };

/** A bracket for a shelf, seen from over it: a plate, a wall and a rib. */
export function bracket(room: { x: number; y: number; w: number; h: number }, share: number, on: boolean, runs: boolean): string {
  const one = Math.max(0.01, Math.min(room.w / SIZE.w, room.h / SIZE.h)),
    ox = room.x + room.w - WIDE * 0.866 * one,
    oy = room.y + room.h / 2 - (SIZE.h * one) / 2 + TALL * one,
    c = on ? ON : REST,
    z = TALL * clamp(share, 0, 1);
  const p = (x: number, y: number, h: number): string => `${f(ox + (x - y) * 0.866 * one)} ${f(oy + (x + y) * 0.44 * one - h * one)}`;
  const face = (points: string[], color: string, o = 1): string => `<path d="M${points.join("L")}z" fill="${color}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
  const block = (x0: number, x1: number, y0: number, y1: number, a: number, h: number, paint: readonly [string, string, string], o: readonly [number, number, number] = [1, 1, 1]): string =>
    face([p(x0, y1, a), p(x1, y1, a), p(x1, y1, h), p(x0, y1, h)], paint[0], o[0]) + face([p(x1, y0, a), p(x1, y1, a), p(x1, y1, h), p(x1, y0, h)], paint[1], o[1]) + face([p(x0, y0, h), p(x1, y0, h), p(x1, y1, h), p(x0, y1, h)], paint[2], o[2]);
  const ghost = [c.ghost, c.ghost, c.ghost] as const,
    pale = [0.1, 0.17, 0.24] as const,
    plate = Math.min(z, PLATE);
  let out = "";
  if (plate < PLATE) out += block(0, WIDE, 0, DEEP, plate, PLATE, ghost, pale);
  if (plate > 0.2) out += block(0, WIDE, 0, DEEP, 0, plate, [c.left, c.right, runs && plate < PLATE ? c.hot : c.top]);
  if (z < TALL) out += block(0, WIDE, 0, 9, Math.max(PLATE, z), TALL, ghost, pale);
  if (z > PLATE) out += block(0, WIDE, 0, 9, PLATE, z, [c.left, c.right, runs ? c.hot : c.top]);
  const edge = (h: number): number => 9 + ((RIB - h) / (RIB - PLATE)) * 31;
  const slope = (a: number, h: number, paint: readonly [string, string, string], o: readonly [number, number, number]): string =>
    face([p(28, edge(a), a), p(36, edge(a), a), p(36, edge(h), h), p(28, edge(h), h)], paint[0], o[0]) + face([p(36, 9, a), p(36, edge(a), a), p(36, edge(h), h), p(36, 9, h)], paint[1], o[1]) + (h < RIB && o[2] > 0 ? face([p(28, 9, h), p(36, 9, h), p(36, edge(h), h), p(28, edge(h), h)], paint[2], o[2]) : "");
  const ribbed = clamp(z, PLATE, RIB);
  if (ribbed < RIB) out += slope(ribbed, RIB, ghost, [0.12, 0.17, 0]);
  if (ribbed > PLATE) out += slope(PLATE, ribbed, [c.top, c.right, runs ? c.hot : c.top], [1, 1, 1]);
  return out;
}

export const printjob: LiveStill = (own) => {
  const t = asStrip(own),
    s = jobOf(t),
    b = t.box,
    { w: W, h: H, watch: w } = b,
    base: Pair = s.runs ? ["#4e2d1e", "#26160f"] : CALM,
    unit = s.percent ? "%" : "";
  if (b.low) {
    const button = s.next !== undefined && W >= (w ? 150 : 230),
      px = (s.percent ? (s.number.length * 0.6 + 0.5) * (w ? 21 : 30) : 0) + (button ? (w ? 35 : 46) : 0);
    return {
      cls: s.gone ? "na" : "",
      body: html`${ground(base)}${s.part === undefined || s.done || s.gone ? nothing : run(b, s.part, s.runs ? ["#9c4517", "#e87b34"] : ["#46505d", "#5b6675"])}
      ${strip(b, s.name, s.percent ? s.line : s.number, s.percent ? html`${s.number}<small>%</small>` : undefined, px, button ? round(t, s.next!, w ? 28 : 36, "") : nothing)}`,
    };
  }
  const wide = W >= (w ? 150 : 300),
    high = H >= (w ? 110 : 200),
    pad = w ? (wide ? 11 : 9) : wide ? 18 : 14,
    side = w ? 30 : wide ? 46 : 38,
    // A small tile of a watch has the thing in its place; a tap says the rest.
    key = wide || !w ? s.next : undefined,
    small = w ? (wide ? 15 : 12.5) : wide ? 20 : 15,
    big = !s.percent ? Math.min(w ? (wide ? 24 : 16) : wide ? 38 : 22, (W - pad * 1.8) / (s.number.length * 0.56)) : w ? (wide && high ? 50 : wide ? 40 : 29) : wide && high ? 88 : wide ? 74 : 46;
  const top = wide ? (w ? 8 : 14) : pad + (s.name === "" ? 0 : w ? 15 : 18),
    foot = wide ? (w ? 8 : 14) : key !== undefined ? pad * 0.8 + side * 0.7 : pad + (w ? 10 : 12),
    right = pad * 0.7 + (key !== undefined && wide ? side * 0.55 : 0),
    left = W * (wide ? (high ? 0.49 : 0.46) : 0.36);
  const line = H - pad * 0.85 - Math.ceil(small * 1.2),
    under = s.line !== "" ? line - (w ? 5 : wide ? 9 : 6) : H - pad * 1.1,
    at = wide || !s.percent ? under - digitsHigh(big) : pad + (s.name === "" ? 0 : w ? 20 : 26);
  return {
    cls: s.gone ? "na" : "",
    body: html`${ground(base)}${scene(b, bracket({ x: left, y: top, w: Math.max(1, W - left - right), h: Math.max(1, H - top - foot) }, s.part ?? 0, s.runs || s.done, s.runs))}
    ${words(s.name, w ? 13 : wide ? 17 : 14.5, pad, pad - 1, wide ? W * 0.55 : W - pad * 1.6)}${number(s.number, unit, big, at, pad, 0.55)}${words(firstFit(W - pad * 1.6 - (key === undefined ? 0 : side), small, s.line, s.line.replace(" left", "")), small, pad, line, W - pad * 1.6 - (key === undefined ? 0 : side))}
    ${key === undefined ? nothing : round(t, key, side, `position:absolute;right:${f(pad * 0.8)}px;bottom:${f(pad * 0.8)}px`)}`,
  };
};
