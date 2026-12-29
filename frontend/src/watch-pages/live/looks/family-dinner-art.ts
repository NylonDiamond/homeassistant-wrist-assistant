// Drawn dinners for the stills of the dinners of the week and the chalkboard: the
// dishes from above, the letters and the pictures in chalk. The mock's own, from
// tiles/family.js of docs/new-subjects-mocks-2026-12 in the app repo.

import type { Food } from "./family-book.js";

/** Seven little dishes from above, 60 wide round 60 58. */
export const DISH_ART: Readonly<Record<Food, string>> = {
  fish: '<ellipse cx="50" cy="69" rx="21" ry="12" fill="#fffdf6"/><path d="M34 69q3-8 9-8t8 5q4-5 10-2t6 8q-4 9-17 9t-16-12z" fill="#fbf4e2"/><path d="M39 66l3-2M46 71l3-1M55 69l3-2M44 76l3-1M52 75l3 0" stroke="#d9cbab" stroke-width="1.6" stroke-linecap="round"/><path d="M41 51q14-15 37-9 7 2 8 7 0 6-6 9-14 6-31 5-9-2-8-12z" fill="#e87a4d"/><path d="M41 51q14-15 37-9 7 2 8 7-12-7-24-4T41 51z" fill="#f9a277"/><path d="M52 45q4 7 1 16M61 42q5 8 2 19M70 41q5 8 3 18" stroke="#ffd0b0" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M71 68a9 9 0 0 1 16-3z" fill="#f7d443" stroke="#e8b81f" stroke-width="1.5"/><path d="M36 48q3-6 9-7M34 53q-3-5 0-9" stroke="#4f8a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  taco: '<path d="M36 70q1-29 26-31 24 2 25 31-2 3-6 3H42q-5 0-6-3z" fill="#d99a34"/><path d="M40 56q3-7 8-6 1-7 8-5 4-6 10-1 7-2 9 5 6 1 8 9l-6 6H44z" fill="#5fa03c"/><path d="M46 55q4-5 8-1M62 50q5-3 8 2M74 58q4-3 6 2" stroke="#8fce5c" stroke-width="2" fill="none"/><circle cx="55" cy="52" r="3.6" fill="#dd4a33"/><circle cx="72" cy="54" r="3.6" fill="#dd4a33"/><path d="M33 74q0-24 23-26 23 1 25 26-1 4-5 4H38q-4 0-5-4z" fill="#f3bf58"/><path d="M36 72q1-20 20-21" stroke="#ffe0a0" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M48 64h.1M58 60h.1M66 68h.1M55 71h.1M44 73h.1M70 62h.1" stroke="#c98a2c" stroke-width="2.6" stroke-linecap="round"/>',
  pizza: '<circle cx="60" cy="58" r="28" fill="#c97f35"/><circle cx="60" cy="58" r="27" fill="none" stroke="#e9ab5c" stroke-width="3"/><circle cx="60" cy="58" r="23" fill="#d5492c"/><circle cx="60" cy="58" r="21.5" fill="#f6c95e"/><g fill="#c93f2c"><circle cx="52" cy="48" r="4.6"/><circle cx="69" cy="51" r="4.6"/><circle cx="49" cy="64" r="4.6"/><circle cx="64" cy="69" r="4.6"/></g><path d="M58 57q4-4 7 0-3 4-7 0zM74 62q1 4-3 6-1-4 3-6zM60 42q4-1 5 2-4 2-5-2z" fill="#4f8f3a"/><path d="M60 30v56M36 44l48 28M84 44L36 72" stroke="#a9652a" stroke-width="1.1" opacity=".6"/>',
  bowl: '<circle cx="60" cy="58" r="28" fill="#7a3a28"/><circle cx="60" cy="58" r="26" fill="#d9532f"/><path d="M36 50a26 26 0 0 1 44-9" stroke="#f08a5c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M52 60q7-9 14-2t-4 8-6-4 5-3" stroke="#fff3dd" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M70 45q5-3 7 1-4 4-7-1zM46 70q4-4 7 0-3 4-7 0zM70 70q4-1 5 3-4 1-5-3z" fill="#5c9a3e"/>',
  pasta: '<circle cx="60" cy="58" r="25" fill="#efc765"/><path d="M37 58q10-20 28-19t17 18M40 66q3-20 22-20t18 18M44 73q0-19 17-19t14 17M52 79q-3-17 9-17t8 15M40 50q12 24 38 20M46 42q6 26 34 22" stroke="#fbe3a0" stroke-width="2.3" fill="none" stroke-linecap="round"/><path d="M47 54q2-10 13-10t14 10-8 13-19-13z" fill="#cf432a"/><circle cx="55" cy="54" r="5" fill="#8a4a2c"/><circle cx="66" cy="57" r="5" fill="#8a4a2c"/><path d="M58 46q4-5 9-1-4 5-9 1z" fill="#4f9a3c"/>',
  burger: '<circle cx="60" cy="59" r="26" fill="#7fb24a"/><circle cx="60" cy="58" r="23.5" fill="#5b3420"/><circle cx="60" cy="57" r="22" fill="#d98d3d"/><path d="M43 48a21 21 0 0 1 27-9" stroke="#f6bf78" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M52 52l2 1M62 46l2 1M68 56l2 1M57 63l2 1M66 67l2 0M48 62l2 1" stroke="#fff0cf" stroke-width="2.6" stroke-linecap="round"/>',
  cloche: '<circle cx="60" cy="58" r="29" fill="#8d95a0"/><circle cx="60" cy="58" r="28" fill="#c9ced6"/><path d="M36 50a26 26 0 0 1 25-18" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/><path d="M83 66a25 25 0 0 1-16 15" stroke="#6d7581" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/><circle cx="60" cy="58" r="7" fill="#7b838f"/><circle cx="59" cy="56.5" r="5.5" fill="#e9ecf0"/>',
};

/** Letters as strokes on a height of 10: how wide, and the lines. */
export const CHALK_LETTERS: Readonly<Record<string, readonly [width: number, d: string]>> = {
  "0": [6, "M3 0Q0 .1 0 5Q0 10 3 10Q6 10 6 5Q6 .1 3 0"],
  "1": [2.6, "M0 2L2.2 0V10"],
  "2": [5.5, "M.2 2.2Q.6 0 2.8 0Q5.3.1 5.3 2.7Q5.2 4.8 0 10H5.5"],
  "3": [5.4, "M.2 1Q1.2 0 2.7 0Q5 .1 5 2.4Q5 4.7 2.2 4.8Q5.4 4.9 5.4 7.4Q5.3 10 2.5 10Q.8 10 0 8.7"],
  "4": [6, "M4.5 10V0L0 7H6"],
  "5": [5.4, "M4.9 0H.8L.4 4.5Q1.5 3.8 2.7 3.8Q5.4 4 5.4 6.9Q5.3 10 2.5 10Q.8 10 0 8.7"],
  "6": [5.6, "M4.8.8Q0 1.5 0 6.7Q.1 10 2.8 10Q5.6 9.9 5.6 6.9Q5.5 4.2 2.9 4.2Q.8 4.3 0 6.5"],
  "7": [5.3, "M0 0H5.3L1.8 10"],
  "8": [5.4, "M2.7 4.7Q.3 4.3.3 2.3Q.4 0 2.7 0Q5 0 5.1 2.3Q5.1 4.3 2.7 4.7Q0 5.2 0 7.5Q.1 10 2.7 10Q5.3 10 5.4 7.5Q5.4 5.2 2.7 4.7"],
  "9": [5.6, "M5.3 3.5Q4.7 5.8 2.7 5.8Q0 5.7 0 3Q.1 0 2.8 0Q5.6.1 5.5 3.5Q5.4 8.8 1.2 10"],
  "A": [7, "M0 10L3.5 0L7 10M1.3 6.7H5.7"],
  "B": [5.9, "M0 0V10M0 0H2.7Q5.3.2 5.3 2.4Q5.2 4.7 2.6 4.8H0M2.6 4.8Q6 5 5.9 7.4Q5.8 10 2.8 10H0"],
  "C": [6.3, "M6.2 1.9Q5.1-.1 3.4 0Q0 .2 0 5Q0 9.9 3.4 10Q5.3 10 6.3 8.1"],
  "D": [6.4, "M0 0V10M0 0H2.2Q6.4.4 6.4 5Q6.4 9.7 2.2 10H0"],
  "E": [5, "M5 0H0V10H5.1M0 4.8H4.2"],
  "F": [4.9, "M4.9 0H0V10M0 4.9H4"],
  "G": [6.7, "M6.3 1.8Q5.2-.1 3.5 0Q0 .2 0 5Q0 9.9 3.6 10Q6.7 10 6.7 5.7H4"],
  "H": [6.2, "M0 0V10M6.2 0V10M0 4.9H6.2"],
  "I": [0.8, "M.4 0V10"],
  "J": [4.3, "M4.2 0V7.2Q4.2 10 2.1 10Q.3 10 0 8"],
  "K": [6, "M0 0V10M5.7 0L0 6M2 4.2L6 10"],
  "L": [4.7, "M0 0V10H4.7"],
  "M": [8, "M0 10L.8 0L4 6.8L7.2 0L8 10"],
  "N": [6.4, "M0 10V0L6.4 10V0"],
  "O": [7.1, "M3.7 0Q0 .1 0 5Q0 9.9 3.550 10Q7.1 10 7.1 5Q7.1.1 3.3 0"],
  "P": [5.5, "M0 10V0H2.5Q5.5.2 5.5 2.8Q5.4 5.5 2.5 5.6H0"],
  "Q": [7.3, "M3.7 0Q0 .1 0 5Q0 9.9 3.550 10Q7.1 10 7.1 5Q7.1.1 3.3 0M4.6 7.3L7.5 10.8"],
  "R": [5.9, "M0 10V0H2.5Q5.5.2 5.5 2.7Q5.4 5.3 2.5 5.4H0M2.7 5.4L5.9 10"],
  "S": [5.5, "M5.3 1.6Q4.3 0 2.8 0Q.3.1.3 2.4Q.3 4.2 2.8 4.8Q5.6 5.5 5.5 7.5Q5.4 10 2.8 10Q.8 10 0 8.2"],
  "T": [6.2, "M0 0H6.2M3.1 0V10"],
  "U": [6.2, "M0 0V6.6Q0 10 3.1 10Q6.2 10 6.2 6.6V0"],
  "V": [6.6, "M0 0L3.3 10L6.6 0"],
  "W": [9, "M0 0L2.2 10L4.5 2.6L6.8 10L9 0"],
  "X": [6, "M0 0L6 10M6 0L0 10"],
  "Y": [6.2, "M0 0L3.1 5L6.2 0M3.1 5V10"],
  "Z": [5.8, "M0 0H5.8L0 10H5.9"],
  "&": [6.7, "M6.7 10L1.7 3Q.7 1.5 1.5.6Q2.4-.3 3.6.5Q4.6 1.6 3.4 3L1.2 5Q-.4 6.6.5 8.6Q1.6 10.4 3.8 9.8Q5.8 9 6.4 5.8"],
  "'": [0.8, "M.6 0L.3 2.3"],
  "-": [3, "M0 5.3H3"],
  ".": [0.8, "M.4 9.7V10"],
  ",": [1, "M.7 9.5L.2 11.3"],
  "!": [0.8, "M.4 0V7M.4 9.7V10"],
  "?": [5, "M0 2Q.4 0 2.5 0Q5 .1 5 2.4Q4.9 4 2.5 5.3V7M2.5 9.7V10"],
  "+": [4, "M2 3.3V7.3M0 5.3H4"],
  "/": [4, "M4 0L0 10"],
  " ": [2.8, ""],
  ":": [0.8, "M.4 3V3.3M.4 8V8.3"],
  "(": [2.2, "M2.2-.6Q0 1.8 0 5Q0 8.2 2.2 10.6"],
  ")": [2.2, "M0-.6Q2.2 1.8 2.2 5Q2.2 8.2 0 10.6"],
  "\"": [2.4, "M.5 0L.3 2.3M2.2 0L2 2.3"],
  "%": [7, "M6 0L1 10M1.5 0Q0 .1 0 1.7Q0 3.3 1.5 3.3Q3 3.3 3 1.7Q3 .1 1.5 0M5.5 6.7Q4 6.8 4 8.4Q4 10 5.5 10Q7 10 7 8.4Q7 6.8 5.5 6.7"],
};
/** The signs over and under a letter. */
export const CHALK_ACCENTS: Readonly<Record<string, string>> = {
  "\u0301": "M3-1.4L4.3-3",
  "\u0300": "M3.4-1.4L2-3",
  "\u0308": "M1.8-1.9V-1.7M4.3-1.9V-1.7",
  "\u0303": "M1.4-1.5Q2.4-2.8 3.2-2Q4-1.3 4.8-2.5",
  "\u0302": "M1.7-1.4L3-2.9L4.3-1.4",
  "\u030a": "M3-3Q2-2.9 2-2Q2.1-1.2 3-1.2Q3.9-1.3 3.9-2.1Q3.9-3 2.9-3",
  "\u0327": "M3 10.2Q4.3 11 2.5 12.2",
};

/** A line of a chalk drawing: the path, its color, its width and how clear. */
export type ChalkLine = readonly [d: string, color: string, width: number, opacity: number];
/** 100 by 64. Nothing planned is an empty plate with its fork and knife. */
export const CHALK_DISHES: Readonly<Record<Food | "none", readonly ChalkLine[]>> = {
  fish: [
    ["M24 42.6L30 24.8M27.8 40L33.8 24.1M31.6 41.1L37.6 24.9M35.5 42.5L41.5 23.3M39.3 42.6L45.3 25.2M43.1 41.2L49.1 24M46.9 41.9L52.9 24.5M50.7 41.1L56.7 24.3M54.5 42.7L60.5 24.3M58.4 40.8L64.4 23.6M62.2 42L68.2 25.2", "#ff9b86", 3, 0.72],
    ["M12 33Q30 8 58 18Q70 23 77 32Q68 46 52 49Q28 53 12 33z", "#f6f3ea", 2.2, 1],
    ["M76 32Q84 22 94 17Q89 32 95 47Q84 42 76 32", "#f6f3ea", 2.2, 1],
    ["M29 19Q36 32 29 47", "#f6f3ea", 2, 1],
    ["M20 29V29.5", "#f6f3ea", 4, 1],
    ["M40 27Q44 31 40 35M50 25Q54 30 50 36M59 27Q63 31 59 37", "#f6f3ea", 1.7, 0.8],
    ["M40 16Q50 5 60 18", "#93cdf0", 2, 1],
    ["M10 12Q13 8 10 4M17 14Q20 10 17 6", "#93cdf0", 1.8, 0.8],
  ],
  taco: [
    ["M22 49.6L28 29.8M26.2 47L32.2 29.1M30.3 48.1L36.3 29.9M34.5 49.5L40.5 28.3M38.6 49.6L44.6 30.2M42.8 48.2L48.8 29M46.9 48.9L52.9 29.5M51.1 48.1L57.1 29.3M55.2 49.7L61.2 29.3M59.4 47.8L65.4 28.6M63.5 49L69.5 30.2M67.7 48.5L73.7 29.3M71.8 48.7L77.8 30.6", "#ffd978", 3, 0.72],
    ["M12 54Q14 18 48 16Q82 18 86 54z", "#f6f3ea", 2.2, 1],
    ["M20 32Q22 22 30 24Q32 12 42 16Q50 6 58 15Q68 11 71 22Q80 22 82 34", "#a5dca0", 2.6, 1],
    ["M38 17Q41 12 45 16M60 17Q64 13 67 19", "#ff9b86", 3, 1],
    ["M34 40V40.5M50 34V34.5M62 44V44.5M44 48V48.5M70 38V38.5", "#f6f3ea", 2.6, 0.8],
  ],
  pizza: [
    ["M28 41.6L34 17.8M32 39L38 17.1M36 40.1L42 17.9M40 41.5L46 16.3M44 41.6L50 18.2M48 40.2L54 17M52 40.9L58 17.5M56 40.1L62 17.3M60 41.7L66 17.3M64 39.8L70 16.6", "#ffd978", 3, 0.72],
    ["M14 14Q48-4 88 14L50 62z", "#f6f3ea", 2.2, 1],
    ["M18 21Q50 5 83 21", "#f6f3ea", 2.2, 1],
    ["M41 24Q36 24 36 28Q37 33 42 32Q46 30 41 24M61 23Q56 24 57 29Q60 33 64 30Q66 25 61 23M51 40Q46 41 47 45Q50 49 54 46Q56 41 51 40", "#ff9b86", 2.6, 1],
    ["M50 62V68M44 53V58", "#ffd978", 2.4, 1],
  ],
  bowl: [
    ["M20 51.6L26 35.8M24.5 49L30.5 35.1M29 50.1L35 35.9M33.5 51.5L39.5 34.3M38 51.6L44 36.2M42.5 50.2L48.5 35M47 50.9L53 35.5M51.5 50.1L57.5 35.3M56 51.7L62 35.3M60.5 49.8L66.5 34.6M65 51L71 36.2M69.5 50.5L75.5 35.3", "#ff9b86", 3, 0.72],
    ["M10 30H90Q88 56 62 60H38Q12 56 10 30z", "#f6f3ea", 2.2, 1],
    ["M30 60L28 65H72L70 60", "#f6f3ea", 2.2, 1],
    ["M34 22Q28 16 34 10Q39 5 34 0M50 22Q44 16 50 10Q55 5 50 0M66 22Q60 16 66 10Q71 5 66 0", "#93cdf0", 2, 0.85],
  ],
  pasta: [
    ["M8 40H92Q88 62 62 63H38Q12 62 8 40z", "#f6f3ea", 2.2, 1],
    ["M18 39Q20 20 36 24Q34 10 50 13Q66 10 66 24Q82 20 83 39M28 39Q30 27 42 29Q50 30 48 39M54 39Q53 26 64 28Q73 29 72 39M38 26Q46 17 58 22", "#ffd978", 2.3, 1],
    ["M46 14Q50 6 56 12", "#a5dca0", 2.6, 1],
    ["M42 20Q38 21 40 25M60 18Q64 19 62 24", "#ff9b86", 3, 1],
  ],
  burger: [
    ["M24 21.6L30 11.8M28.6 19L34.6 11.1M33.2 20.1L39.2 11.9M37.8 21.5L43.8 10.3M42.4 21.6L48.4 12.2M47 20.2L53 11M51.6 20.9L57.6 11.5M56.2 20.1L62.2 11.3M60.8 21.7L66.8 11.3M65.4 19.8L71.4 10.6", "#ffd978", 3, 0.72],
    ["M14 28Q16 4 50 4Q84 4 86 28z", "#f6f3ea", 2.2, 1],
    ["M12 34Q20 42 28 34Q36 42 44 34Q52 42 60 34Q68 42 76 34Q82 40 88 34", "#a5dca0", 2.5, 1],
    ["M14 45H86", "#ff9b86", 5, 1],
    ["M14 52H86Q86 62 76 62H24Q14 62 14 52z", "#f6f3ea", 2.2, 1],
    ["M36 13L38 14M50 10L52 11M62 14L64 15", "#f6f3ea", 2.2, 1],
  ],
  cloche: [
    ["M14 48Q16 14 50 13Q84 14 86 48z", "#f6f3ea", 2.2, 1],
    ["M6 52H94Q92 59 84 59H16Q8 59 6 52z", "#f6f3ea", 2.2, 1],
    ["M50 13V9M46 6Q50 1 54 6Q54 10 50 10Q46 10 46 6", "#f6f3ea", 2.2, 1],
    ["M24 40Q27 26 39 21", "#f6f3ea", 2, 0.7],
  ],
  none: [
    ["M50 8Q22 9 22 34Q22 59 50 60Q78 59 78 34Q78 9 49 8", "#f6f3ea", 2.2, 1],
    ["M50 17Q32 18 32 34Q32 51 50 52Q68 51 68 34Q68 18 49 17", "#f6f3ea", 1.7, 0.65],
    ["M10 8V60M5 8V20Q5 26 10 26Q15 26 15 20V8M10 8V20", "#f6f3ea", 2.2, 1],
    ["M90 60V8Q83 12 84 30H90", "#f6f3ea", 2.2, 1],
  ],
};
