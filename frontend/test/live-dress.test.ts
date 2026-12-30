// Whole styles in the panel: what comes when, the table, the facts a style
// draws, the three ways, and a dressed page.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import table from "../src/watch-pages/dresses.json";
import { phonePagesLayout } from "../src/phone-frame.js";
import { LIVE_FACES, type LiveFace, liveFace } from "../src/watch-pages/live-tiles.js";
import { LIVE_DRESS_LIST, tileDress } from "../src/watch-pages/live/dress/list.js";
import { dressFile, dressFontFace, dressFontFiles, liveDressBook, liveDressed, loadLiveDresses } from "../src/watch-pages/live/dress/load.js";
import { inkedCss } from "../src/watch-pages/live/dress/parts.js";
import { LIVE_PLAIN_KINDS, type LivePlain, isHalfWay, wholeKeys } from "../src/watch-pages/live/dress/plain.js";
import { liveDressWay } from "../src/watch-pages/live/dress/pictures.js";
import { liveFamilyOf, liveStillFor, liveStillIsComing } from "../src/watch-pages/live/registry.js";
import { type LiveStillInput, liveDraw, liveStillDrawn, liveStillWaits } from "../src/watch-pages/live/still.js";
import { LOOKS_BOARDS, loadAllLooks, loadedLooks } from "../src/watch-pages/live/looks/index.js";
import type { WatchPage, WatchPageTile } from "../src/watch-pages/model.js";
import { previewBrightPage, previewScreenLayers, renderWatchTileFace, watchPageHasBrightBackground, watchTileOneLookModel } from "../src/watch-pages/preview.js";

/** A template as text, its values in place. */
function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const BAD = /undefined|NaN|\[object|[–—]/;
const tile = (entityId: string, extra: Record<string, unknown> = {}): WatchPageTile =>
  ({ id: "T", entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 6, tileControl: "live", ...extra }) as WatchPageTile;
const example = (face: LiveFace, extra: Record<string, unknown> = {}) => tile(String(face.example.entityId ?? "live.A"), { live: face.example.live ?? { face: face.id }, ...extra });
const input = (face: LiveFace, more: Partial<LiveStillInput> = {}): LiveStillInput =>
  ({ tile: example(face), face, device: "iphone", width: 175, height: 185, states: LIVE_STATES, home: LIVE_HOME, ...more });
const FIRST = LIVE_FACES.filter((face) => (face.board ?? 0) < 41);
const NEW = LIVE_FACES.filter((face) => (face.board ?? 0) >= 41);

// First in the file: nothing has been asked for yet.
describe("before a style has come", () => {
  it("draws a tile quiet, on the style's color, and asks for it", async () => {
    const lamp = input(liveFace("light")!, { pageDress: "paper" });
    expect(liveDressBook()).toBeUndefined();
    expect(liveStillWaits(lamp)).toBe(true);
    const drawn = text(liveStillDrawn(lamp, 1).body);
    expect(drawn).toContain(LIVE_DRESS_LIST[0]!.colors.ground);
    expect(drawn).not.toContain("dress-ground");
    liveDressed("paper");
    await loadLiveDresses();
    await expect.poll(() => liveDressed("paper")).toBeDefined();
    expect(liveStillWaits(lamp)).toBe(false);
    expect(text(liveStillDrawn(lamp, 1).body)).toContain("dress-ground");
  });

  it("draws a new look quiet until its board has come, and only that board", async () => {
    const face = NEW[0]!;
    expect(loadedLooks(face.board)).toBeUndefined();
    expect(liveStillIsComing(face.id)).toBe(true);
    expect(text(liveStillDrawn(input(face), 1).body)).not.toMatch(BAD);
    await loadAllLooks();
    expect(liveStillIsComing(face.id)).toBe(false);
    expect(Object.keys(LOOKS_BOARDS).map(Number)).toEqual([...new Set(NEW.map((one) => one.board!))].sort((a, b) => a - b));
    for (const board of Object.keys(LOOKS_BOARDS)) expect(loadedLooks(Number(board)), board).toBeDefined();
  });
});

describe("the first load", () => {
  /** Every file an entry brings by itself: its imports that are not types. */
  const bring = (entry: string): Set<string> => {
    const seen = new Set<string>();
    const walk = (file: string): void => {
      if (seen.has(file)) return;
      seen.add(file);
      if (!file.endsWith(".ts")) return;
      for (const [, what, from] of readFileSync(file, "utf8").matchAll(/^(?:import|export)\b([^;"']*?)["'](\.[^"']+)["']/gm)) {
        // A name of its own that only has an `import()` in it brings nothing.
        if (!/^\s*$|\bfrom\s*$/.test(what!)) continue;
        const names = /\{([^}]*)\}/.exec(what!)?.[1];
        const isType = /^\s*type\b/.test(what!) || (names !== undefined && !/^\s*\w+\s*,/.test(what!) && names.split(",").map((one) => one.trim()).filter(Boolean).every((one) => one.startsWith("type ")));
        if (isType) continue;
        const path = resolve(dirname(file), from!.replace(/\.js$/, ".ts"));
        if (existsSync(path) && statSync(path).isFile()) walk(path);
      }
    };
    walk(resolve(entry));
    return seen;
  };
  it("has no style, no table of them and no new look in it", () => {
    const all = [...bring("src/panel.ts"), ...bring("src/watch-pages/page-editor.ts"), ...bring("src/watch-pages/preview.ts")];
    expect(all.some((file) => file.endsWith("live/dress/list.ts"))).toBe(true);
    const late = all.filter((file) => file.endsWith("dresses.json") || (/live\/(dress|looks)\//.test(file) && !/(dress\/(list|load|pictures)|looks\/index)\.ts$/.test(file)));
    expect([...new Set(late)]).toEqual([]);
  });
  it("reads import.meta only in the entry", () => {
    for (const folder of ["src/watch-pages/live", "src/watch-pages/live/dress", "src/watch-pages/live/looks"]) {
      for (const name of readdirSync(folder).filter((one) => one.endsWith(".ts"))) {
        expect(readFileSync(join(folder, name), "utf8").replace(/^\s*(\/\/|\*|\/\*).*$/gm, ""), name).not.toContain("import.meta");
      }
    }
  });
});

describe("the styles", () => {
  it("are the table's, in short", () => {
    expect(LIVE_DRESS_LIST.map((one) => one.id)).toEqual(table.dresses.map((one) => one.id));
    for (const look of table.dresses) {
      const entry = LIVE_DRESS_LIST.find((one) => one.id === look.id)!;
      const colors = look.colors as unknown as Record<string, string | readonly string[] | undefined>;
      expect({ ...entry, colors: undefined }, look.id).toEqual({
        id: look.id, name: look.name, offered: (look as { offered?: boolean }).offered === true, isLight: look.isLight, pageIsLight: (look as { pageIsLight?: boolean }).pageIsLight ?? look.isLight, radius: [look.radius, look.radiusWatch], colors: undefined,
      });
      for (const [part, color] of Object.entries(entry.colors)) if (colors[part] !== undefined) expect(color.toLowerCase(), `${look.id} ${part}`).toBe([colors[part]!].flat()[0]!.toLowerCase());
    }
  });

  it("have a drawing each, and their files", () => {
    const files = readdirSync("src/watch-pages/dress/files");
    for (const { id } of LIVE_DRESS_LIST) {
      const dressed = liveDressBook()!.LIVE_DRESSES.get(id);
      expect(dressed?.still.id, id).toBe(id);
      for (const font of dressFontFiles(dressed!.look)) expect(files, id).toContain(`${font}.woff2`);
      for (const picture of Object.values(dressed!.look.pictures ?? {})) expect(files, id).toContain(picture.file);
    }
  });

  it("have their files asked for beside the bundle", () => {
    expect(dressFile("dress-paper.woff2")).toBe("dress/dress-paper.woff2");
    expect(dressFontFace("dress-paper")).toContain("dress/dress-paper.woff2");
  });

  it("are a tile's own, else its page's, and one this build does not know is none", () => {
    const page = { id: "P", items: [], dress: "paper" } as unknown as WatchPage;
    const of = (dress?: unknown) => tileDress(tile("light.a", dress === undefined ? {} : { dress }), page)?.id;
    expect([of(), of("neon"), of("none"), of("velvet")]).toEqual(["paper", "neon", undefined, "paper"]);
    expect(tileDress(tile("light.a"), { id: "P", items: [], dress: "velvet" } as unknown as WatchPage)).toBeUndefined();
  });
});

describe("plain facts", () => {
  const check = (plain: LivePlain | undefined, of: string) => {
    if (plain === undefined) return;
    expect(LIVE_PLAIN_KINDS, of).toContain(plain.kind.is);
    expect(JSON.stringify(plain), of).not.toMatch(/undefined|[–—]/);
    // JSON writes a number that is none as null.
    expect(JSON.stringify(plain), of).not.toContain("null");
    expect(plain.icon, of).not.toBe("");
  };
  it("are there for every face a style draws itself, with a home, an empty one and none", () => {
    for (const face of LIVE_FACES) {
      for (const more of [{}, { states: {}, home: {} }, { states: undefined, home: undefined }] as Partial<LiveStillInput>[]) {
        const draw = liveDraw(input(face, more));
        const own = liveFamilyOf(face.id)?.plain?.[face.id];
        const plain = liveDressBook()!.plainOf(draw, own);
        check(plain, `${face.id} ${JSON.stringify(Object.keys(more))}`);
      }
    }
    for (const face of FIRST.filter((one) => liveDressWay(one) === "plain")) expect(liveDressBook()!.plainOf(liveDraw(input(face, { states: undefined, home: undefined }))), face.id).toBeDefined();
  });

  it("say what a light, a lock and a sensor are", () => {
    const of = (id: string, entityId: string) => liveDressBook()!.plainOf(liveDraw(input(liveFace(id)!, { tile: tile(entityId, { live: { face: id } }) })))!;
    expect(of("light", "light.ceiling")).toMatchObject({ kind: { is: "level" }, value: "71", unit: "%", tone: "on" });
    expect(of("lock", "lock.back_door")).toMatchObject({ kind: { is: "slide", isOpen: true }, value: "Unlocked", tone: "open" });
    expect(of("light", "light.gone")).toMatchObject({ isGone: true, tone: "rest" });
  });

  it("say what a finger does to a door: up, down, to the side, or a tap", () => {
    const of = (id: string, state: string, more: Record<string, unknown> = {}, set?: object) => liveDressBook()!.plainOf(liveDraw(input(liveFace(id)!, {
      tile: tile("cover.x", { live: { face: id, ...(set === undefined ? {} : { set }) } }), states: { "cover.x": { entity_id: "cover.x", state, attributes: { device_class: "garage", supported_features: 15, ...more } } as never },
    })))!;
    expect(of("garagedoor", "closed")).toMatchObject({ kind: { is: "level", share: 0 }, line: "Slide up to open" });
    expect(of("drawbridge", "closed")).toMatchObject({ kind: { is: "level" }, line: "Pull down to open" });
    expect(of("garagedoor", "open")).toMatchObject({ kind: { is: "level", share: 1 }, line: "Tap to close" });
    expect(of("garagedoor", "opening", { current_position: 30 })).toMatchObject({ kind: { share: 0.3 }, line: "", buttons: [{ id: "stop", word: "Stop" }] });
    // One that cannot stop on its way has no key for it.
    expect(of("garagedoor", "opening", { supported_features: 3 }).buttons).toEqual([]);
    expect(of("garagedoor", "closed", {}, { how: "tap" }).line).toBe("");
  });

  it("keep a pair of keys whole", () => {
    const key = (icon: string) => ({ id: icon, icon });
    const pair = [key("minus"), key("plus")], three = [key("minus"), key("plus"), key("power")], play = [key("play.fill"), key("forward.fill")];
    expect([wholeKeys(pair, pair.slice(0, 1)), wholeKeys(pair, pair), wholeKeys(play, play.slice(0, 1)), wholeKeys(three, three.slice(0, 1))].map((keys) => keys.length)).toEqual([0, 2, 1, 1]);
    const slide = (share: number) => isHalfWay({ is: "slide", share, isOpen: false, hint: "" });
    expect([slide(0), slide(0.5), slide(1), isHalfWay({ is: "level", share: 0.5 })]).toEqual([false, true, false, false]);
  });
});

describe("the three ways", () => {
  const drawn = (id: string, dress: string, more: Partial<LiveStillInput> = {}) => {
    liveDressed(dress);
    const picture = liveStillDrawn(input(liveFace(id)!, { pageDress: dress, ...more }), 1);
    return { text: text(picture.body), sheets: picture.sheets.map(([name]) => name) };
  };
  it("are plain facts on the style's ground, a picture in its frame, and the drawing on its ground", async () => {
    for (const { id } of LIVE_DRESS_LIST) { liveDressed(id); await expect.poll(() => liveDressed(id)).toBeDefined(); }
    const lock = drawn("lock", "brass");
    expect(lock.text).toContain("dress-tile");
    expect(lock.text).not.toContain("k-lock");
    const camera = drawn("camera", "brass");
    expect(camera.text).toContain("dress-frame");
    expect(camera.text).toContain("k-camera");
    expect(camera.text).not.toContain("dress-ground");
    const keys = drawn("keys", "brass");
    expect(keys.text).toContain("dress-ground");
    expect(keys.text).toContain("k-keys");
    expect(keys.sheets.at(-1)).toBe("dress-own");
    // A heading has no surface, so none of the style's.
    expect(drawn("head", "brass").text).not.toContain("dress-ground");
    expect(drawn("lock", "brass", { tile: tile("lock.front_door", { live: { face: "lock" }, dress: "none" }) }).text).toContain("k-lock");
  });

  it("draw every face in every style with no word that is not one", () => {
    for (const { id } of LIVE_DRESS_LIST) {
      for (const face of LIVE_FACES) {
        for (const device of ["iphone", "watch"] as const) {
          const [cols, rows] = face.size[device].drawn[0]!;
          const picture = liveStillDrawn(input(face, { pageDress: id, device, width: cols * 16, height: rows * 16 }), 1);
          expect(text(picture.body), `${id} ${face.id} ${device}`).not.toMatch(BAD);
        }
      }
      for (const [name, css] of liveStillDrawn(input(liveFace("keys")!, { pageDress: id }), 1).sheets) expect(css(), `${id} ${name}`).not.toMatch(/undefined|NaN/);
    }
  });

  it("put a family's white in the style's ink, its keys in the style's, and leave a code to be read", () => {
    expect(inkedCss(".a{color:#fff;background:#ffffff24}")).toBe(".a{color:var(--ink);background:color-mix(in srgb, var(--ink) 14%, transparent)}");
    expect(inkedCss(".a{background:#26282e}")).toBe(".a{background:var(--plate)}");
    expect(inkedCss(".a .o{background:#fff;color:#15171b}")).toContain("background:var(--btn);color:var(--on-btn)");
    expect(inkedCss(".a .on{background:var(--c);color:#fff}")).toContain("color:#fff");
    expect(inkedCss(".k .qr{background:#fff;padding:9px}")).toBe(".k .qr{background:#fff;padding:9px}");
  });
});

describe("a dressed page", () => {
  const page = (more: Record<string, unknown> = {}) => ({ id: "P", name: "Home", items: [], backgroundColor: "#000000", dress: "paper", ...more }) as unknown as WatchPage;
  const screen = { width: 208, height: 248 };
  const phone = phonePagesLayout(undefined, { look: "iphone" });
  const back = (of: WatchPage, on?: typeof phone) => previewScreenLayers(on === undefined ? {} : { phone: on }, of, 1, screen, undefined);

  it("has the style behind its tiles where it has no background of its own", () => {
    for (const on of [undefined, phone]) {
      expect(back(page(), on).background).toBe(LIVE_DRESS_LIST[0]!.colors.page);
      expect(text(back(page(), on).layers)).toContain("wa-live-ground");
      expect(text(back(page({ backgroundColor: undefined }), on).layers)).toContain("wa-live-ground");
      // Also a page with no color keeps the photo, the pattern or the motion it has.
      for (const own of [{ backgroundImageId: "I1" }, { backgroundPattern: "dots" }, { backgroundOverlay: "snow" }]) expect(text(back(page({ backgroundColor: undefined, ...own }), on).layers)).not.toContain("wa-live-ground");
      for (const own of [{ backgroundColor: "#335577" }, { backgroundPattern: "dots" }, { dress: "velvet" }]) expect(text(back(page(own), on).layers)).not.toContain("wa-live-ground");
    }
  });

  it("is bright as the style's page is", () => {
    const bright = (dress: string, more: Record<string, unknown> = {}) => watchPageHasBrightBackground(page({ dress, ...more }));
    expect([bright("paper"), bright("neon"), bright("glass"), bright("neon", { backgroundColor: "#FFFFFF", backgroundBrightness: 1 })]).toEqual([true, false, false, true]);
    expect(previewBrightPage({ page: page(), phone })).toBe(true);
  });

  it("draws a plain button on the style's ground in its ink, its size and place as before", () => {
    const button = { ...tile("light.ceiling"), tileControl: undefined, color: "#F2A33C" } as WatchPageTile;
    for (const on of [undefined, phone]) {
      const of = (more: Record<string, unknown>, own: Record<string, unknown> = {}) => {
        const t = { ...button, ...own } as WatchPageTile;
        const given = { page: page({ items: [t], ...more }), pages: [], screen, states: LIVE_STATES as never, home: LIVE_HOME, ...(on === undefined ? {} : { phone: on }) };
        return { text: text(renderWatchTileFace(t, { width: 104, height: 80 }, given, 16)), model: watchTileOneLookModel(t, { width: 104, height: 80 }, given, 16)! };
      };
      const plain = of({ dress: undefined }), dressed = of({});
      expect(plain.text).not.toContain("wa-live-ground");
      expect(dressed.text).toContain("wa-live-ground");
      expect(dressed.model.layout).toEqual(plain.model.layout);
      expect(dressed.model.palette).toMatchObject({ ink: { rgb: [0x22, 0x2c, 0x3f], opacity: 1 }, darkInk: true, glow: undefined });
      expect(of({}, { dress: "none" }).text).toBe(plain.text);
      expect(of({ dress: undefined }, { dress: "neon" }).model.dress?.id).toBe("neon");
    }
  });

  it("hands a live tile its page's style", () => {
    const t = tile("light.ceiling");
    const found: LiveStillInput[] = [];
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) return value.forEach(walk);
      const { strings, values } = (value ?? {}) as { strings?: readonly string[]; values?: readonly unknown[] };
      strings?.forEach((part, at) => { if (part.endsWith(".input=")) found.push(values?.[at] as LiveStillInput); });
      values?.forEach(walk);
    };
    walk(renderWatchTileFace(t, { width: 104, height: 120 }, { page: page({ items: [t] }), pages: [], screen, states: LIVE_STATES as never, home: LIVE_HOME }, 16));
    expect(found.map((one) => one.pageDress)).toEqual(["paper"]);
  });
});
