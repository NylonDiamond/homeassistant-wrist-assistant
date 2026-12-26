// Seven whole styles made by hand (paper, ink, brass, porcelain, linen, marble,
// lacquer): every kind of facts in every size, and what must not be drawn.

import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { KINDS, STATES } from "../dev/live-kinds.js";
import type { LiveDressed } from "../src/watch-pages/live/dress/index.js";
import { liveDressBook, liveDressed, loadLiveDresses } from "../src/watch-pages/live/dress/load.js";
import type { LivePlain, LivePlainKind } from "../src/watch-pages/live/dress/plain.js";
import { liveBox } from "../src/watch-pages/live/kit.js";

const IDS = ["paper", "ink", "brass", "porcelain", "linen", "marble", "lacquer"] as const;
const IS = Object.keys(KINDS) as LivePlainKind["is"][];

/** A template as text, its values in place. */
function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const styles = new Map<string, LiveDressed>();
beforeAll(async () => {
  await loadLiveDresses();
  for (const id of IDS) {
    await vi.waitFor(() => expect(liveDressed(id)).toBeDefined());
    styles.set(id, liveDressed(id)!);
  }
});
/** One tile of so many cells, as text. */
function draw(id: string, plain: LivePlain, cols = 6, rows = 6, watch = false): string {
  const box = watch ? liveBox(true, cols * 16.83 - 4, rows * 16.3 - 4, cols, rows) : liveBox(false, cols * 30.9 - 10, rows * 32.6 - 10, cols, rows);
  const book = liveDressBook()!;
  const dressed = styles.get(id)!;
  return text(book.dressedPlain(dressed, plain, book.dressDraw(dressed.look, box, plain.tone, 0.37, undefined)).body);
}
/** The words of a tile, without its tags. */
const words = (drawn: string): string => [...drawn.matchAll(/<div class="?w-[a-z]+"?[^>]*>([^<]*)/g)].map((one) => one[1]).join(" ");
const sizes = (step = 1): [number, number][] => {
  const all: [number, number][] = [];
  for (let cols = 3; cols <= 12; cols += step) for (let rows = 2; rows <= 9; rows += step) all.push([cols, rows]);
  return all;
};

describe("the glaze of a flat porcelain tile", () => {
  it("does not run through the words", () => {
    const light = STATES.on?.(KINDS.level) ?? KINDS.level;
    for (const cols of [5, 6, 9, 12]) for (const share of [0.1, 0.29, 0.46, 0.5, 0.71, 0.9]) {
      const plain = { ...light, kind: { ...light.kind, share } } as LivePlain;
      const drawn = draw("porcelain", plain, cols, 3);
      const H = Number(/height:([\d.]+)px;border-radius/.exec(drawn)?.[1] ?? /height:([\d.]+)px;background:linear/.exec(drawn)![1]);
      const line = H * (1 - share);
      const inner = drawn.slice(drawn.indexOf("background:linear-gradient(#5d83d6"));
      const blocks = [...inner.slice(0, inner.indexOf("#12307ecc")).matchAll(/top:([\d.]+)px;width:[\d.]+px;height:([\d.]+)px/g)].map((one) => [Number(one[1]), Number(one[1]) + Number(one[2])]);
      expect(blocks.length, `${cols} ${share}`).toBeGreaterThan(0);
      for (const [top, end] of blocks) expect(top! >= line - 0.5 || end! <= line + 0.5, `${cols} x 3 at ${share}: ${top} to ${end}, edge ${line}`).toBe(true);
    }
  });
});

describe("the styles made by hand", () => {
  for (const id of IDS) {
    it(`${id} draws every kind and state from 3 x 2 to 12 x 9`, () => {
      for (const is of IS) {
        for (const [state, change] of Object.entries(STATES)) {
          const plain = change(KINDS[is]);
          for (const watch of [false, true]) {
            for (const [cols, rows] of sizes()) {
              const drawn = draw(id, plain, cols, rows, watch);
              const where = `${id} ${is} ${state} ${cols}x${rows}${watch ? " watch" : ""}`;
              expect(drawn, where).not.toMatch(/undefined|NaN|Infinity|\[object|[\u2013\u2014]/);
              expect(drawn, where).not.toMatch(/(width|height)[:=]"?-\d/);
              expect(words(drawn).trim(), where).not.toBe("");
              // Only what is there is pointed at.
              const ids = [...drawn.matchAll(/ id="?([\w-]+)/g)].map((one) => one[1]);
              expect(new Set(ids).size, where).toBe(ids.length);
              for (const [, used] of drawn.matchAll(/url\(#([\w-]+)\)/g)) expect(ids, where).toContain(used);
            }
          }
        }
      }
    });
  }

  it("say the name and the value of a tile with room", () => {
    for (const id of IDS) {
      for (const is of IS) {
        const plain = KINDS[is];
        const said = words(draw(id, plain, 12, 6));
        // A player says the song in place of its name.
        expect(said, `${id} ${is}`).toContain(is === "player" ? "The Field Day" : plain.name);
        expect(said, `${id} ${is}`).toContain(plain.value);
      }
    }
  });

  it("give every tile ids of its own", () => {
    for (const id of IDS) {
      for (const is of IS) {
        const of = () => [...draw(id, KINDS[is], 12, 6).matchAll(/ id="?([\w-]+)/g)].map((one) => one[1]!);
        const [one, two] = [of(), of()];
        expect(one.filter((each) => two.includes(each)), `${id} ${is}`).toEqual([]);
      }
    }
  });

  it("show no place, time or target that is not known", () => {
    for (const id of IDS) {
      const gone = (is: LivePlainKind["is"]) => STATES["gone"]!(KINDS[is]);
      // The same as with facts that are old: they are not shown.
      const old = { ...gone("dial"), kind: KINDS.dial.kind };
      expect(draw(id, old, 6, 6), id).not.toMatch(/>\s*67/);
      expect(words(draw(id, gone("words"), 12, 6)), id).toContain("Offline");
      expect(words(draw(id, gone("chart"), 12, 6)), id).toContain("Offline");
    }
  });

  it("draw a past with holes, one value, and bars", () => {
    for (const id of IDS) {
      const kinds: LivePlainKind[] = [
        { is: "chart", values: [undefined, 0.2, 0.5, undefined, undefined, 0.9, 0.4, undefined], marks: [] },
        { is: "chart", values: [0.5], marks: ["Now"] },
        { is: "chart", values: [0.1, undefined, 0.7, 0, 1], marks: ["Mon", "Fri"], isBars: true },
        { is: "chart", values: [undefined, undefined], marks: [] },
      ];
      for (const kind of kinds) for (const [cols, rows] of sizes(3)) for (const watch of [false, true]) expect(draw(id, { ...KINDS.chart, kind }, cols, rows, watch), id).not.toMatch(/undefined|NaN|Infinity/);
    }
  });

  it("draw a range of two targets, and the ends of a scale", () => {
    for (const id of IDS) for (const tone of ["cool", "warm", "good", "rest"] as const) for (const now of [0, 0.45, 1]) {
      const plain: LivePlain = { ...KINDS.dial, tone, kind: { is: "dial", now, target: 0.4, high: 0.6, ends: ["55°", "85°"] } };
      expect(draw(id, plain, 6, 7), `${id} ${tone} ${now}`).not.toMatch(/undefined|NaN|Infinity/);
    }
    for (const id of IDS) for (const share of [0, 0.01, 0.99, 1, undefined]) expect(draw(id, { ...KINDS.level, kind: { is: "level", share } }, 6, 6), id).not.toMatch(/undefined|NaN|Infinity/);
    for (const id of IDS) for (const left of [0, 0.5, 1, undefined]) expect(draw(id, { ...KINDS.clock, kind: { is: "clock", left, isRunning: true } }, 6, 6), id).not.toMatch(/undefined|NaN|Infinity/);
  });

  it("marble keeps the edge of the onyx off its words", () => {
    let struck = 0, all = 0;
    for (const watch of [false, true]) for (const [cols, rows] of sizes()) for (let share = 0.02; share < 1; share += 0.02) {
      const h = watch ? rows * 16.3 - 4 : rows * 32.6 - 10;
      if (h < (watch ? 62 : 84)) continue;
      const drawn = draw("marble", { ...KINDS.level, kind: { is: "level", share } }, cols, rows, watch);
      const places = [...drawn.matchAll(/<div class=d  style=left:[\d.]+px;top:([\d.]+)px;width:[\d.]+px;height:([\d.]+)px;><div class=so/g)].map((one) => [Number(one[1]), Number(one[2])] as const);
      expect(places.length).toBe(4);
      all++;
      // The first and the last tenth of a line hold no letters.
      if (places.some(([top, high]) => h - h * share > top + high * 0.12 && h - h * share < top + high * 0.88)) struck++;
      for (const [top] of places) expect(top).toBeGreaterThan(0);
    }
    expect(struck / all).toBeLessThan(0.02);
  });

  it("write what a home says as words, never as markup", () => {
    for (const id of IDS) {
      const dressed = styles.get(id)!;
      expect(dressed.still.styles).not.toMatch(/undefined|NaN/);
      const file = readFileSync(new URL(`../src/watch-pages/live/dress/${id}.ts`, import.meta.url), "utf8");
      expect(file, id).not.toMatch(/unsafeHTML|unsafeSVG|innerHTML|[\u2013\u2014]/);
      // Every rule stays in its style.
      for (const [, rule] of dressed.still.styles.matchAll(/^\s*([^{}\n]+?)\s*\{/gm)) for (const one of rule!.replace(/\([^)]*\)/g, "").split(",")) expect(one, id).toContain(`.dx-${id}`);
    }
  });

  it("set the words on their own parts with enough contrast", () => {
    const light = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
    const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
    // Only a value, which is large, reaches the light top of the glaze.
    const large = "#5d83d6";
    // White in the glaze, words on a tape, on log paper, on enamel, on white
    // marble, on the darkest and the lightest onyx, on gold and on the red.
    const pairs: [string, string][] = [["#ffffff", "#5d83d6"], ["#ffffff", "#2f58b8"], ["#1a2948", "#d9d2c0"], ["#44506e", "#d9d2c0"], ["#a02d18", "#d9d2c0"], ["#221a10", "#f3ead2"], ["#5a4d38", "#f3ead2"], ["#221a10", "#dcd2ba"], ["#17382c", "#d0d0ca"], ["#3b1c08", "#cf9d45"], ["#ffe3a8", "#b22a17"]];
    for (const [ink, ground] of pairs) expect(contrast(ink, ground), `${ink} on ${ground}`).toBeGreaterThan(ground === large ? 3 : 4.5);
  });
});

describe("a bolt that is half way", () => {
  // Jammed, its knob stands where a low tile keeps its words.
  it("still says what it is and how it is, at every size that says it at rest", () => {
    const plain = (text: string) => text.toUpperCase().replace(/[^A-Z]/g, "");
    const bolt = STATES.half!(KINDS.slide), lost: string[] = [];
    for (const id of IDS) for (const watch of [false, true]) for (const [cols, rows] of sizes()) {
      const where = `${id} ${watch ? "watch" : "iphone"} ${cols}x${rows}`;
      const rest = plain(words(draw(id, KINDS.slide, cols, rows, watch))), now = plain(words(draw(id, bolt, cols, rows, watch)));
      for (const [before, after] of [["LOCKED", "JAMMED"], ["FRONT", "FRONT"]] as const) if (rest.includes(before) && !now.includes(after)) lost.push(`${where} ${after}`);
    }
    expect(lost).toEqual([]);
  });

  it("has both keys of a pair or neither", () => {
    const keys = [{ id: "less", icon: "minus" }, { id: "more", icon: "plus" }];
    let whole = 0;
    for (const id of IDS) for (const watch of [false, true]) for (const [cols, rows] of sizes(2)) {
      const [none, both, ...halves] = [[], keys, [keys[0]!], [keys[1]!]].map((buttons) => draw(id, { ...KINDS.dial, buttons }, cols, rows, watch).replace(/\b[a-z]+-?\d+[a-z]*(?=[")])/g, "id"));
      if (both !== none) { whole++; expect(halves, `${id} ${cols}x${rows}`).not.toContain(both); }
    }
    expect(whole).toBeGreaterThan(50);
  });
});
