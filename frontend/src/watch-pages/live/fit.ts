// Words that must fit where they stand: a door's name in a small key, a song on
// a record. First in fewer words, then smaller, and never cut. Shared by the
// stills in entries.ts and sound.ts.

import { type TemplateResult, html } from "lit";
import { clamp } from "./kit.js";

const THIN = /[ijlIftr.,:;'!|()\s]/;
const BROAD = /[mwMW@%\u2026]/;
const LARGE = /[A-Z0-9&]/;
/** The letters differ by the font of the browser: a little room for it. */
const SPARE = 1.06;
/** How wide a letter is for its size, about, in the tiles' semibold face. */
const letter = (c: string): number => (THIN.test(c) ? 0.33 : BROAD.test(c) ? 0.88 : LARGE.test(c) ? 0.69 : 0.58);

export const wordsWidth = (words: string, size: number): number => [...words].reduce((sum, c) => sum + letter(c), 0) * size * SPARE;

/** The size, at most `most`, that sets these words in `px`; no smaller than `least`. */
export const sizeFor = (words: string, px: number, most: number, least = 7): number => clamp(Math.floor((px / Math.max(1, wordsWidth(words, 1))) * 10) / 10, least, most);

/** The words without the last ones that do not fit, at a whole word. */
export function wholeWords(words: string, px: number, size: number): string {
  if (wordsWidth(words, size) <= px) return words;
  const parts = words.split(/\s+/);
  while (parts.length > 1) {
    parts.pop();
    const rest = `${parts.join(" ").replace(/[\s,.:;(&-]+$/, "")}\u2026`;
    if (wordsWidth(rest, size) <= px) return rest;
  }
  return parts[0]!;
}

/** A line of words in `px`: a little smaller where it must be, then with fewer
 * words. */
export function line(cls: string, words: string, px: number, most: number, style = ""): TemplateResult {
  const said = wholeWords(words, px, 10.5);
  const size = sizeFor(said, px, most);
  return html`<div class=${cls} style=${`${size < most ? `font-size:${size}px;` : ""}${style}`}>${said}</div>`;
}

/** A name in a key: on two lines where the whole would be smaller than `least`. */
export function inKey(name: string, px: number, most: number, least: number, two = most): { lines: string[]; size: number } {
  const whole = sizeFor(name, px, most, 6);
  const words = name.split(/\s+/);
  if (whole >= least || words.length < 2) return { lines: [name], size: whole };
  // The two halves that leave the longer one shortest.
  const wide = (lines: readonly string[]) => Math.max(...lines.map((one) => wordsWidth(one, 1)));
  const lines = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]).sort((x, y) => wide(x) - wide(y))[0]!;
  return { lines, size: clamp(Math.floor((px / wide(lines)) * 10) / 10, 6, two) };
}

/** The first of these words that fits at full size, else the last of them. */
export const firstFit = (px: number, size: number, ...words: string[]): string => words.find((one) => wordsWidth(one, size) <= px) ?? words[words.length - 1]!;

/** A name in a narrow place: whole, else without the words that say what it is. */
export function shorter(name: string, px: number, size: number, plain: RegExp): string {
  const bare = name.replace(plain, " ").replace(/\s+/g, " ").trim();
  return firstFit(px, size, name, ...(bare === "" ? [] : [bare]));
}
