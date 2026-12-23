// The shared fixtures of the flow layout (`fixtures-arrange/flow-*.json`,
// README there): each file holds a tile, its `arrange` key with a `flow`, what
// the tile gives the math (`input`: its room and its parts at scale 1) and
// where each part lands. The iPhone, watch and Android apps copy the files
// byte for byte and check the same math against them.
//
// Two checks per file: the math gives the expected places from the file's own
// `input`, which is what the apps check; and the panel still makes that input
// from the tile and draws the parts there, so a drift in either shows.
//
// To write the computed fields after changing a file's tile, states or key, or
// the math: WA_WRITE_ARRANGE_FIXTURES=1 npx vitest run
// test/arrange-flow-fixtures.test.ts, then read the diff.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import { arrangeFrame, arrangeStageParts } from "../src/watch-pages/arrange-model.js";
import type { WatchPage, WatchPageTile } from "../src/watch-pages/model.js";
import { FLOW_PARTS, type FlowPart, encodeTileArrange, normalizeTileArrange } from "../src/watch-pages/one-look/arrange.js";
import { type FlowInput, type FlowLayout, flowLayout } from "../src/watch-pages/one-look/arrange-flow.js";

const dir = join(__dirname, "fixtures-arrange");
const files = readdirSync(dir).filter((f) => f.startsWith("flow-") && f.endsWith(".json")).sort();
const WRITE = process.env.WA_WRITE_ARRANGE_FIXTURES === "1";

interface Fixture {
  name: string;
  about: string;
  device: "watch" | "iphone";
  tile: WatchPageTile;
  states: Record<string, { state: string; attributes: Record<string, unknown> }>;
  arrange: Record<string, unknown>;
  face?: string;
  zoom?: number;
  input?: FlowInput;
  expected?: FlowLayout;
}

/** Every number in `v` rounded to 4 decimals. */
function rounded<T>(v: T): T {
  if (typeof v === "number") return (Math.round(v * 10000) / 10000) as T;
  if (Array.isArray(v)) return v.map(rounded) as T;
  if (typeof v !== "object" || v === null) return v;
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, rounded(x)])) as T;
}

function frameOf(f: Fixture) {
  const tile: WatchPageTile = { ...f.tile, arrange: f.arrange };
  const page: WatchPage = { id: "A11A0000-0000-4000-8000-0000000000AB", name: "Flow", tileGap: "large", items: [tile] };
  const states: Record<string, HassEntityState> = {};
  for (const [id, s] of Object.entries(f.states)) states[id] = { entity_id: id, state: s.state, attributes: s.attributes, last_changed: "", last_updated: "" };
  const frame = arrangeFrame({ page, pages: [page], device: f.device, states, stateMode: "live" }, tile);
  if (frame?.model?.flow === undefined) throw new Error(`${f.name}: not drawn by its flow`);
  return { ...frame, model: frame.model, flow: frame.model.flow, tile };
}

/** Same keys, same words, numbers within 0.001. */
function close(got: unknown, want: unknown, what: string): void {
  if (typeof want === "number") {
    expect(got, what).toBeTypeOf("number");
    expect(Math.abs((got as number) - want), `${what}: ${String(got)} for ${want}`).toBeLessThan(0.001);
  } else if (typeof want === "object" && want !== null) {
    expect(Object.keys((got ?? {}) as object).sort(), what).toEqual(Object.keys(want).sort());
    for (const [k, v] of Object.entries(want)) close((got as Record<string, unknown>)[k], v, `${what}.${k}`);
  } else expect(got, what).toBe(want);
}

describe("the shared flow fixtures", () => {
  it("has the files the README lists, on both devices and on every kind of face", () => {
    expect(files.length).toBeGreaterThanOrEqual(30);
    const readme = readFileSync(join(dir, "README.md"), "utf8");
    for (const file of files) expect(readme, file).toContain(`\`${file}\``);
    const all = files.map((file) => JSON.parse(readFileSync(join(dir, file), "utf8")) as Fixture);
    expect(all.filter((f) => f.device === "iphone").length).toBeGreaterThanOrEqual(10);
    if (!WRITE) expect([...new Set(all.map((f) => f.face))].sort()).toEqual(["plain", "player", "slider", "steps"]);
  });

  for (const file of files) {
    const path = join(dir, file);
    const f = JSON.parse(readFileSync(path, "utf8")) as Fixture;

    if (WRITE) {
      it(`writes ${file}`, () => {
        const { flow, model } = frameOf(f);
        const input = rounded(flow.input);
        const out = {
          name: f.name, about: f.about, device: f.device, tile: f.tile, states: f.states,
          face: flow.face, zoom: rounded(model.zoom), input, arrange: encodeTileArrange(normalizeTileArrange(f.arrange), f.arrange),
          // From the rounded input, which is all an app has.
          expected: rounded(flowLayout(input, normalizeTileArrange(f.arrange)!.flow!)),
        };
        writeFileSync(path, `${JSON.stringify(out, null, 2)}\n`);
      });
      continue;
    }

    describe(file, () => {
      const key = normalizeTileArrange(f.arrange)!;

      it("is named after its file and holds a key as it is written", () => {
        expect(`${f.name}.json`).toBe(file);
        expect(encodeTileArrange(key)).toEqual(f.arrange);
      });

      it("places every part by the shared math, from the file's own input", () => {
        close(rounded(flowLayout(f.input!, key.flow!)), f.expected, "expected");
      });

      it("matches what the panel gives the math and where it draws the parts", () => {
        const { flow, model, tile, cell, input, unit } = frameOf(f);
        expect(flow.face).toBe(f.face);
        close(rounded(flow.input), f.input, "input");
        close(rounded(flow.layout), f.expected, "drawn");
        const stage = arrangeStageParts(tile, cell, input, unit)!;
        for (const part of FLOW_PARTS) {
          const want = f.expected!.parts[part]?.rect;
          if (want === undefined) expect(stage.parts[part], part).toBeUndefined();
          else for (const k of ["x", "y", "width", "height"] as const) expect(stage.parts[part]![k]).toBeCloseTo(want[k] * model.zoom, 2);
        }
      });

      it("keeps the parts inside the tile, clear of each other and of the button", () => {
        const { tile, button } = f.input!;
        const placed = Object.entries(f.expected!.parts) as [FlowPart, NonNullable<FlowLayout["parts"][FlowPart]>][];
        for (const [part, { rect }] of placed) {
          expect(rect.x, part).toBeGreaterThan(-0.01);
          expect(rect.y, part).toBeGreaterThan(-0.01);
          expect(rect.x + rect.width, part).toBeLessThan(tile.width + 0.01);
          expect(rect.y + rect.height, part).toBeLessThan(tile.height + 0.01);
        }
        const boxes = [...placed.filter(([, p]) => !p.free).map(([part, p]) => [part, p.rect] as const), ...(button === undefined ? [] : [["button", button] as const])];
        for (const [i, [a, r]] of boxes.entries()) {
          for (const [b, q] of boxes.slice(i + 1)) {
            const over = r.x + 0.3 < q.x + q.width && q.x + 0.3 < r.x + r.width && r.y + 0.3 < q.y + q.height && q.y + 0.3 < r.y + r.height;
            expect(over, `${a} over ${b}`).toBe(false);
          }
        }
      });
    });
  }
});
