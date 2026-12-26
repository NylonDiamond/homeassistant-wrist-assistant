// Seven whole styles made of light, print and parts (neon, pixel, glass, big
// type, toy, LCD, blueprint): every kind of facts in every size, and what must
// not be drawn.

import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { KINDS, STATES } from "../dev/live-kinds.js";
import type { LiveDressed } from "../src/watch-pages/live/dress/index.js";
import { liveDressBook, liveDressed, loadLiveDresses } from "../src/watch-pages/live/dress/load.js";
import type { LivePlain, LivePlainKind } from "../src/watch-pages/live/dress/plain.js";
import { liveBox } from "../src/watch-pages/live/kit.js";

const IDS = ["neon", "pixel", "glass", "bigtype", "toy", "lcd", "blueprint"] as const;
/** Every height, and the widths where a drawing changes its plan. */
const ROWS = [2, 3, 4, 5, 6, 7, 8, 9], COLS = [3, 4, 5, 6, 8, 12];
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
/** The words a tile says, without its tags. */
const words = (drawn: string): string =>
  [...drawn.matchAll(/<(text|div) class="?(?:w-[a-z]+|print)"?[^>]*>(.*?)<\/\1>/gs)].map((one) => one[2]!.replace(/<[^>]*>/g, " ").trim()).join(" ");
const idsOf = (drawn: string): string[] => [...drawn.matchAll(/ id="?([\w-]+)/g)].map((one) => one[1]!);

describe("the styles of light, print and parts", () => {
  for (const id of IDS) {
    it(`${id} draws every kind and state from 3 x 2 to 12 x 9`, () => {
      for (const is of IS) {
        for (const [state, change] of Object.entries(STATES)) {
          const plain = change(KINDS[is]);
          for (const watch of [false, true]) {
            for (const cols of COLS) for (const rows of ROWS) {
              const drawn = draw(id, plain, cols, rows, watch);
              const where = `${id} ${is} ${state} ${cols}x${rows}${watch ? " watch" : ""}`;
              expect(drawn, where).not.toMatch(/undefined|NaN|Infinity|\[object|[\u2013\u2014]/);
              expect(drawn, where).not.toMatch(/ (width|height|r|rx|ry|font-size)="?-\d/);
              expect(words(drawn), where).not.toBe("");
              // Only what is there is pointed at, and once.
              const ids = idsOf(drawn);
              expect(new Set(ids).size, where).toBe(ids.length);
              for (const [, used] of drawn.matchAll(/url\(#([\w-]+)\)/g)) expect(ids, where).toContain(used);
            }
          }
        }
      }
    }, 90_000);
  }

  it("say the name and the value of a tile with room", () => {
    for (const id of IDS) {
      for (const is of IS) {
        const plain = KINDS[is], said = words(draw(id, plain, 12, 6));
        expect(said, `${id} ${is}`).toContain(is === "player" ? "Golden Hour" : plain.name);
        // Big figures stand on two lines, eight over twenty four.
        if (is !== "clock") expect(said, `${id} ${is}`).toContain(plain.value);
      }
    }
  });

  it("keep a name whole beside a drawing", () => {
    for (const id of ["neon", "glass", "toy", "blueprint"]) {
      const said = words(draw(id, { ...KINDS.level, name: "Living Room Sofa" }, 6, 3));
      expect(said, id).toContain("Room Sofa");
      expect(said, id).not.toContain("\u2026");
    }
  });

  it("draw a past as bars, with a gap where nothing is known", () => {
    const kind: LivePlainKind = { is: "chart", values: [0.2, undefined, 0.6, 1], marks: [], isBars: true };
    for (const id of IDS) {
      const plain = { ...KINDS.chart, kind };
      expect(draw(id, plain, 12, 6), id).not.toMatch(/undefined|NaN/);
      if (id !== "pixel") expect(draw(id, plain, 12, 6), id).not.toBe(draw(id, KINDS.chart, 12, 6));
    }
  });

  it("give every tile ids of its own", () => {
    for (const id of IDS) for (const is of IS) {
      const [one, two] = [idsOf(draw(id, KINDS[is], 12, 6)), idsOf(draw(id, KINDS[is], 12, 6))];
      expect(one.filter((each) => two.includes(each)), `${id} ${is}`).toEqual([]);
    }
  });

  it("keep their rules to themselves, and have no long dash", () => {
    for (const id of IDS) {
      const { still } = styles.get(id)!;
      expect(still.id).toBe(id);
      for (const [, head] of still.styles.replace(/\/\*.*?\*\//gs, "").replace(/@keyframes [^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, "").matchAll(/(?:^|\})\s*([^@{}]+)\{/g)) {
        for (const one of head!.split(",")) expect(one.trim(), id).toMatch(new RegExp(`^\\.dx-${id}\\b`));
      }
      expect(readFileSync(`src/watch-pages/live/dress/${id}.ts`, "utf8"), id).not.toMatch(/[\u2013\u2014]/);
    }
  });

  it("print big type in two colors that can be read on each other", () => {
    const light = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
    const colors = styles.get("bigtype")!.look.colors as unknown as Record<string, string | readonly string[]>;
    const of = (part: string) => light([colors[part]!].flat()[0]!);
    const moods = Object.keys(colors).filter((part) => part.startsWith("ground.")).map((part) => part.slice(7));
    expect(moods.length).toBeGreaterThan(5);
    for (const mood of moods) {
      const [less, more] = [of(`ground.${mood}`), of(`ink.${mood}`)].sort((a, b) => a - b);
      expect((more! + 0.05) / (less! + 0.05), mood).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("a bolt that is half way", () => {
  // Jammed, its knob stands where a low tile keeps its words.
  it("still says what it is and how it is, at every size that says it at rest", () => {
    const plain = (text: string) => text.toUpperCase().replace(/[^A-Z]/g, "");
    const bolt = STATES.half!(KINDS.slide), lost: string[] = [];
    for (const id of IDS) for (const watch of [false, true]) for (const [cols, rows] of ROWS.flatMap((rows) => COLS.map((cols) => [cols, rows] as const))) {
      const where = `${id} ${watch ? "watch" : "iphone"} ${cols}x${rows}`;
      const rest = plain(words(draw(id, KINDS.slide, cols, rows, watch))), now = plain(words(draw(id, bolt, cols, rows, watch)));
      for (const [before, after] of [["LOCKED", "JAMMED"], ["FRONT", "FRONT"]] as const) if (rest.includes(before) && !now.includes(after)) lost.push(`${where} ${after}`);
    }
    // The narrowest line of big type has only the state, as for every kind.
    expect(lost).toEqual(["bigtype watch 5x2 FRONT"]);
  });

  it("has both keys of a pair or neither", () => {
    const keys = [{ id: "less", icon: "minus" }, { id: "more", icon: "plus" }];
    let whole = 0;
    // The keys of pixel are painted on a canvas, which is not here.
    for (const id of IDS.filter((one) => one !== "pixel")) for (const watch of [false, true]) for (const [cols, rows] of ROWS.flatMap((rows) => COLS.map((cols) => [cols, rows] as const))) {
      const [none, both, ...halves] = [[], keys, [keys[0]!], [keys[1]!]].map((buttons) => draw(id, { ...KINDS.dial, buttons }, cols, rows, watch).replace(/\b[a-z]+-?\d+[a-z]*(?=[")])/g, "id"));
      if (both !== none) { whole++; expect(halves, `${id} ${cols}x${rows}`).not.toContain(both); }
    }
    expect(whole).toBeGreaterThan(50);
  });
});

it("big type keeps a letter that hangs off the words under it", () => {
  const foot = (value: string, line: string) => Number(/class="?print"? transform="?translate\([\d.-]+ ([\d.]+)\)/.exec(draw("bigtype", { ...KINDS.level, value, unit: "", line, light: undefined }, 6, 5))![1]);
  expect(foot("Open", "Tap to close")).toBeLessThan(foot("Shut", "Tap to close") - 8);
  expect(foot("Open", "")).toBe(foot("Shut", ""));
});
