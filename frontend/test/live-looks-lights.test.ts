// The stills of the looks of lights (board 9 of the mocks): each is drawn at
// every size, with a home, with an empty one and with none, and what the home
// lacks is drawn as the table says.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { roomIn,  } from "../src/watch-pages/live/looks/lights-kit.js";
import { hasLetters, signOf } from "../src/watch-pages/live/looks/lights-neon.js";
import { lightsLooks } from "../src/watch-pages/live/looks/lights.js";
import { type LiveStillInput, liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  // A drawing written as markup is a directive: its values are the text.
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/\|[|\s]*/g, "|");
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes }) as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
const WHITE = { supported_color_modes: ["color_temp"], color_mode: "color_temp", color_temp_kelvin: 2700, brightness: 128 };
const COLOR = { supported_color_modes: ["color_temp", "hs"], color_mode: "hs", hs_color: [200, 90], rgb_color: [25, 178, 255], brightness: 255 };

/** What a face draws of these entities: the first is the tile's own, or for a
 * tile with none (`many`) all of them are picked. */
function input(face: string, all: readonly LiveEntity[], many: boolean, size: readonly [number, number, number, number] = [12, 7, 361, 218], device: "iphone" | "watch" = "iphone", areas: Record<string, string> = {}): LiveStillInput {
  const live = { face, ...(many ? { with: { lights: all.map((e) => e.entity_id) } } : {}) };
  const tile = { id: "T", entityId: many ? "live.X" : all[0]!.entity_id, gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live } as unknown as WatchPageTile;
  const home = { areas: Object.fromEntries(Object.values(areas).map((name) => [name, { name }])), devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: areas[e.entity_id] ?? null, device_id: "d" }])) };
  return { tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const drawn = (...args: Parameters<typeof input>): string => text(livePicture(input(...args)).body);

const FACES = LIVE_FACES.filter((face) => face.board === 41);
beforeAll(() => loadLooks(41));

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(Object.keys(lightsLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [LIVE_STATES, {}, undefined]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows } as unknown as WatchPageTile;
      const unit = device === "watch" ? [16.8, 16.3] : [30.9, 32.6];
      const picture = livePicture({ tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states, home: LIVE_HOME, icons });
      const markup = text(picture.body);
      expect(markup.length, face.id).toBeGreaterThan(100);
      expect(markup, `${face.id} ${device} ${cols} x ${rows}`).not.toMatch(/undefined|NaN|Infinity|\[object|[–—]|data-hit|animation|\d\.\d{4}/);
      expect(picture.cls ?? "", face.id).not.toMatch(/undefined/);
    }
  });

  it("gives a style that draws them itself plain facts", () => {
    for (const [id, plain] of Object.entries(lightsLooks.plain ?? {})) for (const states of [LIVE_STATES, undefined]) {
      const face = liveFace(id)!;
      const said = plain(liveDraw({ tile: { ...face.example, id: "T" } as unknown as WatchPageTile, face, device: "iphone", width: 361, height: 218, states, home: LIVE_HOME }))!;
      expect(said.name, id).not.toBe("");
      expect(said.isGone, id).toBe(false);
      expect(JSON.stringify(said)).not.toMatch(/undefined|NaN/);
    }
  });
});

describe("one lamp", () => {
  const SOLO = ["pullcord", "brickfire", "moonlamp", "nightowl", "litnumber", "neonname"];
  it("says Off, On and Offline, and is quiet when it does not answer", () => {
    for (const face of SOLO) {
      expect(words(drawn(face, [one("light.a", "off", { friendly_name: "Desk", ...WHITE })], false)), face).toContain("|Off|");
      const gone = input(face, [one("light.a", "unavailable", { friendly_name: "Desk" })], false);
      expect([livePicture(gone).cls, words(text(livePicture(gone).body))], face).toEqual([expect.stringContaining("gone"), expect.stringContaining("Offline")]);
    }
    for (const face of ["pullcord", "brickfire", "neonname"]) {
      const plain = drawn(face, [one("light.a", "on", { friendly_name: "Desk", supported_color_modes: ["onoff"] })], false);
      expect(words(plain), face).toContain("|On|");
      expect(plain, face).not.toContain('class="rail"');
      expect(words(drawn(face, [one("switch.a", "on", { friendly_name: "Desk lamp" })], false)), face).toContain("|On|");
    }
  });

  it("has a small sign in place of Offline where there is no room for it", () => {
    const narrow = drawn("pullcord", [one("light.a", "unavailable", { friendly_name: "Reading Lamp" })], false, [6, 6, 97, 94], "watch");
    expect(narrow).toContain("[exclamationmark.triangle.fill]");
    expect(narrow).not.toContain("Offline");
  });

  it("has the line of colors only for a light with colors", () => {
    expect(drawn("nightowl", [one("light.a", "on", WHITE)], false)).not.toContain("rail");
    expect(drawn("nightowl", [one("light.a", "on", COLOR)], false)).toContain("--x:58.8%");
  });
});

describe("the neon name", () => {
  it("has small letters without accents, and none for other alphabets", () => {
    expect([hasLetters("Café Bar 2"), hasLetters("Kid's Room"), hasLetters("Σαλόνι"), hasLetters("Bar Σ"), hasLetters("")]).toEqual([true, true, false, false, false]);
    expect(drawn("neonname", [one("light.a", "on", { ...WHITE, friendly_name: "Σαλόνι" })], false)).toContain("<span>Σαλόνι</span>");
  });
  it("goes on two lines over 16 letters", () => {
    // Accents stand over their letters, and i loses its dot under one.
    expect(signOf("Küche").tall).toBe(19);
    expect(signOf("Café").drawn.match(/<path/g)).toHaveLength(5);
    expect(signOf("Dîner").drawn).not.toContain("v.2");
    expect(hasLetters("Größe") && hasLetters("Phở")).toBe(true);
    expect(signOf("Living Room Sign").tall).toBeLessThan(30);
    expect(signOf("Living Room Neon Sign").tall).toBeGreaterThan(40);
    expect(signOf("Living Room Neon Sign").wide).toBeLessThan(signOf("Living Room Sign").wide);
  });
});

describe("several lamps", () => {
  const lamps = [one("light.a", "on", WHITE), one("light.b", "off", WHITE), one("light.c", "unavailable", {})];
  it("do not count one that does not answer, and mark it", () => {
    const markup = drawn("lampdots", lamps, true);
    expect(words(markup)).toContain("|1 on|");
    expect(markup.match(/\[exclamationmark\.triangle\.fill\]/g)).toHaveLength(1);
    expect(words(drawn("lampdots", [lamps[2]!], true))).toContain("|Offline|");
  });

  it("are the lamps of a group, none of them twice", () => {
    const group = one("light.all", "on", { ...WHITE, entity_id: ["light.a", "light.b"] });
    const all = [group, lamps[0]!, lamps[1]!];
    expect(words(drawn("lampdots", all, true))).toContain("|1 on|");
  });

  it("shorten a room at a whole word", () => {
    expect([roomIn("Living Room", 50, 12.5), roomIn("Living Room", 90, 12.5), roomIn("Kitchen and Dining", 60, 12.5)]).toEqual(["Living", "Living Room", "Kitchen"]);
  });

  it("make the shelf one color for a strip that is one light", () => {
    const strip = drawn("shelfstrip", [one("light.a", "on", COLOR)], false);
    expect(new Set(strip.match(/stop-color="rgb\(25,178,255\)"/g))).toEqual(new Set(['stop-color="rgb(25,178,255)"']));
    expect(words(strip)).toContain("|100%|");
  });

  it("leave the main light of a strip out when it has others", () => {
    const strip = [one("light.shelf_main", "on", { ...COLOR, friendly_name: "Shelf Main" }), one("light.shelf_10", "off", { ...COLOR, friendly_name: "Shelf 10" }), one("light.shelf_2", "on", { ...COLOR, brightness: 128, friendly_name: "Shelf 2" })];
    expect(words(drawn("shelfstrip", strip, false))).toContain("|50%|");
  });
});
