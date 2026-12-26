// The live tiles' stills: every face has a drawer, what a drawer is given of
// the home, and the light, the pattern for the rest.

import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { LIVE_FACES, type LiveFace, PAD_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { fillColor, kelvinRgb } from "../src/watch-pages/live/kit.js";
import { LOOKS_BOARDS, isLooksBoard, loadAllLooks, loadedLooks } from "../src/watch-pages/live/looks/index.js";
import { LIVE_FAMILIES } from "../src/watch-pages/live/registry.js";
import { lampOf } from "../src/watch-pages/live/room.js";
import { LIVE_EXAMPLE_TEXT, type LiveStillInput, liveDraw, livePicture, liveStillBody, liveStillFits } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";
import { phonePagesLayout } from "../src/phone-frame.js";
import { renderWatchTileFace } from "../src/watch-pages/preview.js";

/** A template as text, its values in place. */
function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const tile = (entityId: string, colSpan: number, rowSpan: number, extra: Record<string, unknown> = {}): WatchPageTile =>
  ({ id: "T", entityId, gridCol: 0, gridRow: 0, colSpan, rowSpan, tileControl: "live", ...extra }) as WatchPageTile;
const input = (face: LiveFace, t: WatchPageTile, width: number, height: number, more: Partial<LiveStillInput> = {}): LiveStillInput =>
  ({ tile: t, face, device: "iphone", width, height, states: LIVE_STATES, home: LIVE_HOME, ...more });
const light = liveFace("light")!;

describe("the drawers", () => {
  it("are one for every face of the table, each in one family", () => {
    const drawn = Object.values(LIVE_FAMILIES).flatMap((family) => Object.keys(family.stills));
    expect([...drawn].sort()).toEqual([...LIVE_FACES, ...PAD_FACES].filter((face) => !isLooksBoard(face.board)).map((face) => face.id).sort());
  });

  it("are the newer looks' in the file of their board, which comes later", async () => {
    await loadAllLooks();
    const missing: string[] = [];
    for (const board of Object.keys(LOOKS_BOARDS).map(Number)) {
      const faces = LIVE_FACES.filter((face) => face.board === board).map((face) => face.id);
      const drawn = Object.keys(loadedLooks(board)!.stills);
      expect(drawn.filter((id) => !faces.includes(id)), `board ${board}`).toEqual([]);
      missing.push(...faces.filter((id) => !drawn.includes(id)));
    }
    expect(missing).toEqual([]);
  });

  it("draw every face at every size, with a home and with none", async () => {
    await loadAllLooks();
    for (const face of LIVE_FACES) {
      for (const device of ["iphone", "watch"] as const) {
        for (const [cols, rows] of face.size[device].drawn) {
          const t = tile(String(face.example.entityId), cols, rows, { live: face.example.live });
          for (const more of [{ device }, { device, states: undefined, home: undefined }, { device, states: {}, home: {} }]) {
            const { body, vars } = livePicture(input(face, t, cols * 16, rows * 16, more));
            const drawn = text(body);
            expect(drawn, `${face.id} ${device} ${cols} x ${rows}`).not.toMatch(/undefined|NaN|\[object|[–—]/);
            expect(vars ?? "").not.toMatch(/undefined|NaN/);
          }
        }
      }
    }
  });
});

describe("what a drawer is given", () => {
  it("names a tile without its room where the whole name does not fit", () => {
    const wide = liveDraw(input(light, tile("light.ceiling", 6, 4), 175, 120));
    expect(wide.name).toBe("Living Room Ceiling");
    expect(liveDraw(input(light, tile("light.ceiling", 4, 6), 113, 185)).name).toBe("Ceiling");
    expect(liveDraw(input(light, tile("light.ceiling", 4, 6, { customLabel: "My very own name" }), 113, 185)).name).toBe("My very own name");
  });

  it("is what the home has, and samples only with nothing behind it", () => {
    const map = liveFace("map")!;
    const own = tile("live.A", 12, 7, { live: { face: "map" } });
    const draw = liveDraw(input(map, own, 361, 218));
    expect(draw.role("who").map((one) => one.entity_id).filter((id) => id.startsWith("person."))).toEqual(["person.alex", "person.grandpa", "person.leo", "person.mia", "person.sam"]);
    expect(draw.sample).toBe(false);
    expect(liveDraw(input(map, own, 361, 218, { states: {} })).sample).toBe(true);
    // A tile whose entity is gone says so: no sample of a light that is not there.
    const gone = liveDraw(input(light, tile("light.nowhere", 4, 6), 113, 185));
    expect(gone.sample).toBe(false);
    expect(gone.entity?.state).toBe("unavailable");
  });

  it("says Example where a real home is drawn with made-up values", () => {
    const energy = tile("live.A", 12, 7, { live: { face: "energy" } });
    const drawn = (t: WatchPageTile, more: Partial<LiveStillInput> = {}) => text(liveStillBody(input(liveFace(String((t.live as { face: string }).face))!, t, 361, 218, more), 1));
    const word = `<div class="ex">${LIVE_EXAMPLE_TEXT}</div>`;
    // Only the Energy settings say what it shows, and here is nobody to ask.
    expect(drawn(energy)).toContain(word);
    expect(drawn(tile("live.A", 12, 7, { live: { face: "energy", with: { grid: [Object.keys(LIVE_STATES).find((id) => id.startsWith("sensor."))!] } } }))).not.toContain(word);
    // A card of Add a tile is a picture of the kind, and one with no home is one too.
    expect(drawn(energy, { kindOnly: true })).not.toContain(word);
    expect(drawn(energy, { states: undefined, home: undefined })).not.toContain(word);
    // A heading counts what a person picks, and needs nothing.
    expect(drawn(tile("live.A", 12, 2, { live: { face: "head" } }))).not.toContain(word);
  });

  it("draws picked devices that are gone as offline, never as made up ones that work", () => {
    for (const face of LIVE_FACES.filter((one) => String(one.example.entityId).startsWith("live."))) {
      const live = { face: face.id, ...(face.example.live as object), with: Object.fromEntries(face.with.map((role) => [role.role, role.many ? [`${role.domains[0]}.gone`] : `${role.domains[0]}.gone`])) };
      for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) {
        const given = input(face, tile("live.A", cols, rows, { live }), cols * 16, rows * 16, { device });
        expect(liveDraw(given).sample, face.id).toBe(false);
        expect(text(livePicture(given).body), `${face.id} ${device} ${cols} x ${rows}`).not.toMatch(/undefined|NaN|\[object|[–—]/);
      }
    }
  });
});

describe("a light", () => {
  it("is as high as it is bright, in its own color", () => {
    expect(lampOf(LIVE_STATES["light.ceiling"])).toMatchObject({ on: true, v: 71, warm: true, slides: true });
    expect(lampOf(LIVE_STATES["light.strip"])).toMatchObject({ warm: false, color: [170, 60, 255] });
    expect(lampOf(LIVE_STATES["light.pantry"])).toMatchObject({ v: 100, slides: false });
    const drawn = text(livePicture(input(light, tile("light.ceiling", 4, 6), 113, 185)).body);
    expect(drawn).toContain("--v:71%");
    expect(drawn).toContain('class="rail"');
    expect(text(livePicture(input(light, tile("light.shelf", 4, 6), 113, 185)).body)).toContain("Off");
    expect(text(livePicture(input(light, tile("light.gone", 4, 6), 113, 185)).body)).toContain("Offline");
  });

  it("has a fill deep enough for white words, and the warmth of the mock", () => {
    expect(kelvinRgb(2700)).toEqual([255, 166, 64]);
    const deep = fillColor(kelvinRgb(2700), 4.8).match(/\d+/g)!.map(Number);
    expect(deep[0]!).toBeLessThan(200);
  });
});

describe("on a page", () => {
  const draw = (t: WatchPageTile) => text(renderWatchTileFace(t, { width: 113, height: 185 }, { page: { id: "P", items: [t] } as never, pages: [], screen: { width: 208, height: 248 }, states: LIVE_STATES as never, home: LIVE_HOME }, 16));
  it("is the still, and the button of its entity where it is too small", () => {
    expect(draw(tile("light.ceiling", 6, 7))).toContain("wa-live-still");
    const small = tile("light.ceiling", 3, 3);
    expect(liveStillFits(small, light, "watch")).toBe(false);
    expect(draw(small)).not.toContain("wa-live-still");
    expect(draw({ ...tile("light.ceiling", 6, 7), tileControl: undefined } as WatchPageTile)).not.toContain("wa-live-still");
    // One with no entity has no button to be.
    expect(draw(tile("live.A", 3, 3, { live: { face: "room" } }))).toContain("wa-live-still");
  });

  it("stands on graphite on a bright page, in light and in dark", () => {
    const solid = (backgroundColor: string, light: boolean) => {
      const t = tile("light.ceiling", 6, 7);
      const page = { id: "P", items: [t], backgroundColor, backgroundBrightness: 1 };
      const drawn = renderWatchTileFace(t, { width: 113, height: 185 }, { page: page as never, pages: [], screen: { width: 402, height: 700 }, phone: phonePagesLayout(undefined, { look: "iphone", light }), states: LIVE_STATES as never, home: LIVE_HOME }, 16);
      const found: unknown[] = [];
      const walk = (value: unknown): void => {
        if (Array.isArray(value)) return value.forEach(walk);
        const { strings, values } = (value ?? {}) as { strings?: readonly string[]; values?: readonly unknown[] };
        strings?.forEach((part, at) => { if (part.endsWith(".solid=")) found.push(values?.[at]); });
        values?.forEach(walk);
      };
      walk(drawn);
      return found;
    };
    for (const light of [true, false]) {
      expect(solid("#F4E9D8", light)).toEqual([true]);
      expect(solid("#101828", light)).toEqual([false]);
    }
  });
});
