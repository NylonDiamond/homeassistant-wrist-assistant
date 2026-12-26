// What a tile shows, in plain facts and with no drawing: a whole style draws it
// in its own way (`LiveDressStill.tile`). The same kinds and names as the app's
// `Dress/LivePlain.swift`. The facts themselves are in `facts.ts`.

import type { Rgb } from "../kit.js";

/** What a tile's state means, for the color of its one mark. */
export type LiveTone = "rest" | "on" | "warm" | "cool" | "good" | "bad" | "open";

/** How much of something: a lamp, a volume, a shade, a tank. `share` is 0 to 1;
 * undefined is only on or off, or not known. */
export interface LivePlainLevel { is: "level"; share: number | undefined }

/** A temperature, or anything with a place it is and a place it goes to. Each
 * is 0 to 1 on the scale; undefined is not known. */
export interface LivePlainDial {
  is: "dial";
  now: number | undefined;
  target: number | undefined;
  /** A second target, the upper one. */
  high?: number | undefined;
  /** The words at the scale's two ends. */
  ends?: readonly [string, string] | undefined;
}

export interface LivePlainChart {
  is: "chart";
  /** 0 to 1, oldest first, undefined for a gap. Empty: no past is known. */
  values: readonly (number | undefined)[];
  /** The words under it, from left to right. */
  marks: readonly string[];
  /** Bars and not a line. */
  isBars?: boolean | undefined;
}

/** A knob that goes to the other end: a lock, a garage, slide to run. */
export interface LivePlainSlide {
  is: "slide";
  /** Where the knob is, 0 shut to 1 open. */
  share: number;
  isOpen: boolean;
  /** "Slide to unlock". */
  hint: string;
}

/** Neither at one end nor at the other: a jammed lock, a garage on its way. The
 * knob then stands where a line keeps its words, so a line without room for
 * both shows only the words. */
export const isHalfWay = (kind: LivePlainKind): boolean => kind.is === "slide" && kind.share > 0.02 && kind.share < 0.98;

/** What is left of a time, 1 to 0. Undefined has no end. */
export interface LivePlainClock { is: "clock"; left: number | undefined; isRunning: boolean }

export interface LivePlainPlayer {
  is: "player";
  /** The address of the cover. */
  picture?: string | undefined;
  /** How far the song is, 0 to 1, and the two times. */
  share?: number | undefined;
  past?: string | undefined;
  length?: string | undefined;
  volume?: number | undefined;
  isPlaying: boolean;
}

/** One thing a tap does. */
export interface LivePlainButtonKind { is: "button" }
/** Only words: a person, a door, a number with no past. */
export interface LivePlainWords { is: "words" }
export interface LivePlainList { is: "list"; rows: readonly LivePlainRow[] }

export type LivePlainKind = LivePlainLevel | LivePlainDial | LivePlainChart | LivePlainSlide | LivePlainClock | LivePlainPlayer | LivePlainButtonKind | LivePlainWords | LivePlainList;

/** The nine, in the order the harness draws them. */
export const LIVE_PLAIN_KINDS = ["level", "dial", "chart", "slide", "clock", "player", "button", "words", "list"] as const satisfies readonly LivePlainKind["is"][];

/** Something a finger taps. */
export interface LivePlainButton {
  id: string;
  icon?: string | undefined;
  word?: string | undefined;
  isOn?: boolean | undefined;
  /** The one that matters, drawn larger. */
  isMain?: boolean | undefined;
}

const PAIRS = /^(minus|plus|chevron\.(up|down))$/;
/** Of the buttons that have room, those that are drawn. Less without more, and
 * up without down, is half a control: a pair stands whole or not at all. */
export const wholeKeys = (all: readonly LivePlainButton[], shown: readonly LivePlainButton[]): LivePlainButton[] =>
  (all.length === 2 && shown.length < 2 && all.every((one) => PAIRS.test(one.icon ?? "")) ? [] : [...shown]);

export interface LivePlainRow {
  id: string;
  icon?: string | undefined;
  name: string;
  value: string;
  tone: LiveTone;
}

export interface LivePlain {
  kind: LivePlainKind;
  /** An SF Symbol. */
  icon: string;
  name: string;
  /** The one fact, short: "62", "Locked", "8:24". */
  value: string;
  /** "%", "°", "kWh", or nothing. */
  unit: string;
  /** The second line, "Heating to 70°", or nothing. */
  line: string;
  tone: LiveTone;
  /** A lamp's own color. */
  light?: Rgb | undefined;
  buttons: readonly LivePlainButton[];
  /** Nothing is known of it: no marks, no color, "?" and the line. */
  isGone: boolean;
}

/** Whether it stands out at all. */
export const plainIsOn = (plain: LivePlain): boolean => plain.tone !== "rest";
