// The shared fixtures of the plain strip (`fixtures-arrange/strip-*.json`,
// README there): a tile under 4 rows without a layout of its own, its icon on
// the left and its text beside it, and what it gives up before its name is
// cut. Each file holds what goes into the layout and where all lands. A
// letter's width is in the file too (`letters`, in ems), so every app has the
// same numbers whatever it measures text with.
//
// To write `expected` after changing a file's input or the math:
// WA_WRITE_ARRANGE_FIXTURES=1 npx vitest run
// test/arrange-strip-fixtures.test.ts, then read the diff.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  type OneLookAccessory,
  type OneLookLayout,
  type OneLookLayoutInputInit,
  type OneLookSize,
  ONE_LOOK_DEFAULT_STYLE,
  oneLookLayoutMetrics,
  resolveOneLookLayout,
} from "../src/watch-pages/one-look/layout.js";
import type { OneLookDevice } from "../src/watch-pages/one-look/metrics.js";
import { type StateLine, type TextMeasurer, graphemes, oneLookStateWidth, stateFitText } from "../src/watch-pages/one-look/text.js";

const dir = join(__dirname, "fixtures-arrange");
const files = readdirSync(dir).filter((f) => f.startsWith("strip-") && f.endsWith(".json")).sort();
const WRITE = process.env.WA_WRITE_ARRANGE_FIXTURES === "1";

interface Fixture {
  name: string;
  about: string;
  input: {
    device: OneLookDevice; size: OneLookSize; colSpan: number; rowSpan: number; name: string; state: StateLine;
    hasIcon: boolean; centred: boolean; accessory: OneLookAccessory; keepsGlyph: boolean; textScale: number; nameSize: number;
  };
  letters: Record<string, number>;
  expected?: ReturnType<typeof said>;
}

const r4 = (v: number) => Math.round(v * 10000) / 10000;

function measurerOf(f: Fixture): TextMeasurer {
  return { width: (text, size, _weight, _rounded, tracking) => graphemes(text).reduce((sum, c) => sum + ((f.letters[c] ?? f.letters.default!) + tracking) * size, 0) };
}

function layoutOf(f: Fixture, givesWay = true): OneLookLayout {
  const { nameSize, ...rest } = f.input;
  const init: OneLookLayoutInputInit = { ...rest, givesWay, style: { ...ONE_LOOK_DEFAULT_STYLE, nameSize } };
  return resolveOneLookLayout(init, measurerOf(f));
}

function said(l: OneLookLayout) {
  return {
    mode: l.mode,
    icon: { x: r4(l.discRect.x), y: r4(l.discRect.y), width: r4(l.discRect.width), height: r4(l.discRect.height) },
    glyphSize: r4(l.glyphSize), drawsDisc: l.drawsDisc,
    text: { x: r4(l.textOrigin.x), y: r4(l.textOrigin.y), width: r4(l.textWidth), height: r4(l.textHeight) },
    nameSize: r4(l.name.size), nameLines: l.name.lines,
    ...(l.state === undefined ? {} : { state: stateFitText(l.state), stateSize: r4(l.state.size) }),
    ...(l.accessoryRect === undefined ? {} : { button: { x: r4(l.accessoryRect.x), y: r4(l.accessoryRect.y), width: r4(l.accessoryRect.width), height: r4(l.accessoryRect.height) } }),
  };
}

describe("the shared strip fixtures", () => {
  it("has the files the README lists", () => {
    expect(files.length).toBeGreaterThanOrEqual(15);
    const readme = readFileSync(join(dir, "README.md"), "utf8");
    for (const file of files) expect(readme, file).toContain(`\`${file}\``);
  });

  for (const file of files) {
    const path = join(dir, file);
    const f = JSON.parse(readFileSync(path, "utf8")) as Fixture;
    if (WRITE) {
      it(`writes ${file}`, () => writeFileSync(path, `${JSON.stringify({ name: f.name, about: f.about, input: f.input, letters: f.letters, expected: said(layoutOf(f)) }, null, 2)}\n`));
      continue;
    }

    describe(file, () => {
      const now = layoutOf(f), was = layoutOf(f, false);
      const isWhole = (l: OneLookLayout) => l.name.lines.join(" ") === f.input.name;

      it("lands where the file says", () => {
        expect(`${f.name}.json`).toBe(file);
        expect(said(now)).toEqual(f.expected);
      });

      it("moves nothing on a tile whose name was whole", () => {
        if (isWhole(was)) expect(now).toEqual(was);
        else expect(now.textWidth).toBeGreaterThanOrEqual(was.textWidth);
      });

      it("keeps the icon, the texts and the button inside the tile and clear of each other", () => {
        const { width: w, height: h } = f.input.size;
        const { discRect: icon, textOrigin: at } = now;
        const least = f.input.device === "phone" ? 6 : 3;
        if (f.input.hasIcon) {
          expect(icon.x).toBeGreaterThanOrEqual(least - 1e-9);
          expect(at.x - icon.x - icon.width).toBeGreaterThanOrEqual(least - 1e-9);
          expect(icon.width).toBeLessThanOrEqual(was.discRect.width);
          expect(now.glyphSize).toBeGreaterThanOrEqual(Math.min(was.glyphSize, (f.input.device === "phone" ? 20 : 14) * (now.drawsDisc ? 0.58 : 0.85)) - 1e-9);
        }
        expect(at.x + now.textWidth).toBeLessThanOrEqual((now.accessoryRect?.x ?? w - least) + 1e-9);
        expect(at.y).toBeGreaterThanOrEqual(-1e-9);
        expect(at.y + now.textHeight).toBeLessThanOrEqual(h + 1e-9);
      });

      it("keeps the value it had, as big or bigger, inside the text's room", () => {
        if (was.state !== undefined) {
          expect(stateFitText(now.state!)).toBe(stateFitText(was.state));
          expect(now.state!.size).toBeGreaterThanOrEqual(was.state.size);
        }
        if (now.state !== undefined) expect(oneLookStateWidth(now.state, oneLookLayoutMetrics(now, f.input.device), measurerOf(f))).toBeLessThanOrEqual(now.textWidth + 0.5);
      });
    });
  }

  // Every size of low tile, each with names of every length.
  it("cuts a name only once all is given up, and moves nothing where it was whole", () => {
    const base = JSON.parse(readFileSync(join(dir, files[0]!), "utf8")) as Fixture;
    const states: StateLine[] = [{ kind: "none" }, { kind: "number", figure: "100", unit: "%" }, { kind: "word", word: "Unlocked" }];
    let saved = 0, cut = 0;
    for (const rows of [1, 2, 3]) for (let w = 36; w <= 140; w += 9.7) for (const name of ["Entrance", "Bad", "Waschmaschinenraum", "Hall Lamp", "Living Room Lamp"]) {
      for (const state of states) for (const nameSize of [8, 12]) for (const centred of [true, false]) for (const textScale of [1, 1.3]) {
        const f: Fixture = { ...base, letters: { default: 0.58 }, input: { ...base.input, name, state, nameSize, centred, textScale, rowSpan: rows, size: { width: w, height: 17.25 * rows - 3 } } };
        const now = layoutOf(f), was = layoutOf(f, false);
        const whole = (l: OneLookLayout) => l.name.lines.join(" ") === name;
        const wrong = (what: string) => new Error(`${what}: ${name} ${w}x${rows} ${JSON.stringify(state)} ${nameSize} ${centred} ${textScale}`);
        const same = JSON.stringify(now) === JSON.stringify(was);
        if (was.mode !== "strip" || whole(was)) {
          if (!same) throw wrong("moved");
          continue;
        }
        if (now.mode !== "strip") throw wrong("no strip");
        if (was.state !== undefined && now.state === undefined) throw wrong("lost its value");
        if (whole(now)) {
          saved += 1;
          continue;
        }
        cut += 1;
        const gaveAll = now.insetH < 3 + 1e-9 && (rows === 1 || now.glyphSize < 14 * (centred ? 0.85 : 0.64) + 1e-9);
        const heldToOne = now.name.lines.length === 1 && name.includes(" ");
        if (!gaveAll && !(heldToOne && same)) throw wrong("cut with room to spare");
      }
    }
    expect(saved).toBeGreaterThan(200);
    expect(cut).toBeGreaterThan(200);
  });
});
