// The one-line letters of the neon sign: a to z, 0 to 9, a space and an
// apostrophe. Each is its width and its path; a small letter stands from 8 to 20,
// a tall one from 1, and a tail goes down to 27.

const RING = "a6 6 0 1 0 12 0a6 6 0 1 0-12 0";
const LETTERS: Readonly<Record<string, readonly [wide: number, path: string]>> = {
  a: [12, `M0 14${RING}M12 8V20`], b: [12, `M0 1V20M0 14${RING}`], c: [11, "M10.5 10A6 6 0 1 0 10.5 18"], d: [12, `M12 1V20M0 14${RING}`], e: [12, "M0 14H12A6 6 0 1 0 10.3 18.2"],
  f: [7, "M8 1.5C4.5 .6 3 2.5 3 5.5V20M0 8H7.5"], g: [12, `M0 14${RING}M12 8V21a5.8 5.8 0 0 1-11 2.5`], h: [11, "M0 1V20M0 13.5a5.5 5.5 0 0 1 11 0V20"], i: [0, "M0 8V20M0 2.5v.2"],
  j: [3, "M3 8V22.5a3.7 3.7 0 0 1-4 3.7M3 2.5v.2"], k: [10, "M0 1V20M9.5 8L0 15.5M3.8 12.5L10 20"], l: [0, "M0 1V20"], m: [18, "M0 8V20M0 12.5a4.5 4.5 0 0 1 9 0V20M9 12.5a4.5 4.5 0 0 1 9 0V20"],
  n: [11, "M0 8V20M0 13.5a5.5 5.5 0 0 1 11 0V20"], o: [12, `M0 14${RING}`], p: [12, `M0 8V27M0 14${RING}`], q: [12, `M12 8V27M0 14${RING}`], r: [7, "M0 8V20M0 14a6 6 0 0 1 7-5.8"],
  s: [9, "M8.6 10C7.8 8.6 6.3 8 4.7 8 2.3 8 .6 9.3 .6 11c0 4 8.4 1.8 8.4 6C9 18.9 7.2 20 4.8 20 2.7 20 .9 19.2 0 17.7"], t: [7, "M3 2.5V16.5c0 2.7 1.7 3.9 4.3 3.3M0 8H7.5"],
  u: [11, "M0 8V14.5a5.5 5.5 0 0 0 11 0M11 8V20"], v: [11, "M0 8L5.5 20 11 8"], w: [17, "M0 8L4 20 8.5 9 13 20 17 8"], x: [10, "M0 8L10 20M10 8L0 20"],
  y: [11, "M0 8L5.6 20M11 8L5 22.5c-1 2.7-2.5 3.9-5 3.6"], z: [10, "M0 8H9.5L0 20H10"], " ": [6, ""], 0: [12, "M0 10.5C0 4.5 2.5 1 6 1S12 4.5 12 10.5 9.5 20 6 20 0 16.5 0 10.5"],
  1: [5, "M0 4.5L5 1V20"], 2: [11, "M.5 6A5.3 5.3 0 0 1 11 6.3C11 10 4 14.5 0 20H11.5"], 3: [11, "M.8 4.5A5 4.7 0 1 1 5 10.2A5.5 5 0 1 1 .2 16"], 4: [12, "M9 20V1L0 14H12"],
  5: [11, "M10 1H2L1 9.3A5.6 5.6 0 1 1 .3 17"], 6: [12, "M9.5 1.5C4 3 0 8 0 14A6 6 0 1 0 12 14A6 6 0 0 0 .5 12"], 7: [10, "M0 1H10L3.5 20"],
  8: [11, "M5.5 10A4.5 4.5 0 1 0 5.5 1A4.5 4.5 0 1 0 5.5 10A5.2 5 0 1 0 5.5 20A5.2 5 0 1 0 5.5 10"], 9: [12, "M2.5 19.5C8 18 12 13 12 7A6 6 0 1 0 0 7A6 6 0 0 0 11.5 9"], "'": [0, "M0 1V4.5"],
};
/** Between two letters, and from one line to the next. */
const GAP = 5;
const STEP = 27;

/** Accents, round 0: over a small letter, or under its foot. */
const MARKS: Readonly<Record<string, string>> = {
  "\u0300": "M-3 1L1.5 4.5", "\u0301": "M3 1L-1.5 4.5", "\u0302": "M-3.5 4.5L0 1 3.5 4.5", "\u030c": "M-3.5 1L0 4.5 3.5 1",
  "\u0303": "M-4 4C-2.5 .5 -1 2 0 2.8S2.5 5 4 1.5", "\u0304": "M-3.5 2.8H3.5", "\u0306": "M-3.5 1C-3 5.3 3 5.3 3.5 1", "\u0307": "M0 2.5v.2",
  "\u0308": "M-3 2.5v.2M3 2.5v.2", "\u030a": "M-2.2 2.8a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0", "\u030b": "M-.5 1L-3 4.5M4 1L1.5 4.5",
  "\u0327": "M0 21.5v1.2c2.6.4 2.4 3.3-1.2 3.1", "\u0328": "M3 20.5c-2.6 2.4-2.4 5 1 5",
};
const UNDER = /[\u0327\u0328]/;
/** Under an accent the dot goes away. */
const DOTLESS: Readonly<Record<string, string>> = { i: "M0 8V20", j: "M3 8V22.5a3.7 3.7 0 0 1-4 3.7" };
const OTHERS: Readonly<Record<string, string>> = { "ß": "ss", "æ": "ae", "œ": "oe", "ø": "o", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" };

/** The letters of a line, each with its accents. */
const lettersOf = (line: string): string[] => line.match(/[^\u0300-\u036f][\u0300-\u036f]*/g) ?? [];

/** As the sign writes it: small, with the accents it has a tube for, and
 * without the marks that are no letters. */
const plainly = (name: string): string => name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, (mark) => (mark in MARKS ? mark : "")).replace(/[ßæœøłđðþı]/g, (letter) => OTHERS[letter]!).replace(/[\u2018\u2019]/g, "'").replace(/[-\u2010-\u2015_.,:/()]+/g, " ").replace(/\s+/g, " ").trim();

/** Whether the sign has every letter of a name. */
export const hasLetters = (name: string): boolean => plainly(name) !== "" && lettersOf(plainly(name)).every((letter) => Object.hasOwn(LETTERS, letter[0]!));

export interface NeonSign { drawn: string; wide: number; top: number; tall: number }

/** A name in the sign's letters, in the units they are drawn in. Over 16 letters
 * it stands on two lines, as even as its words allow. */
export function signOf(name: string): NeonSign {
  const text = plainly(name);
  const wideOf = (line: string) => lettersOf(line).reduce((sum, letter) => sum + LETTERS[letter[0]!]![0] + GAP, -GAP);
  const words = text.split(" ");
  let lines = [text];
  if (lettersOf(text).length > 16) for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    if (Math.max(...two.map(wideOf)) < Math.max(...lines.map(wideOf))) lines = two;
  }
  const wide = Math.max(...lines.map(wideOf));
  const drawn = lines.map((line, row) => {
    let x = (wide - wideOf(line)) / 2;
    return lettersOf(line).map((letter) => {
      const own = LETTERS[letter[0]!]!, marks = [...letter.slice(1)];
      const at = (left: number, d: string) => `<path transform="translate(${+left.toFixed(1)} ${row * STEP})" d="${d}"/>`;
      const path = at(x, marks.some((mark) => !UNDER.test(mark)) ? DOTLESS[letter[0]!] ?? own[1] : own[1]) + marks.map((mark) => at(x + own[0] / 2, MARKS[mark]!)).join("");
      x += own[0] + GAP;
      return path;
    }).join("");
  }).join("");
  const top = /[bdfhijklt\d'\u0300-\u0326\u0329-\u036f]/.test(lines[0]!) ? 1 : 8;
  const foot = (/[gjpqy\u0327\u0328]/.test(lines[lines.length - 1]!) ? 27 : 20) + (lines.length - 1) * STEP;
  return { drawn, wide, top, tall: foot - top };
}
