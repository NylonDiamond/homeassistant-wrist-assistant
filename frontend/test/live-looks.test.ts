// A tile picked by its look: the designs a device has (`tile-looks.ts`) and the
// titles they stand under (`look-groups.ts`), what a change of look keeps, the text, password and date
// settings, and a page shared without a guest's password.

import { beforeAll, describe, expect, it } from "vitest";
import type { HassLike } from "../src/ha-api.js";
import { SymbolBrowser } from "../src/symbols.js";
import { WATCH_ADD_GROUPS } from "../src/watch-pages/add-tile-list.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { liveFoundRoles, liveRoleEntities } from "../src/watch-pages/live-home.js";
import { renderLive } from "../src/watch-pages/live-settings.js";
import { liveFace, liveFacesWithoutEntity, liveRole, liveWithoutSecrets } from "../src/watch-pages/live-tiles.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { pageShareText } from "../src/watch-pages/page-share.js";
import { lookStepTo } from "../src/watch-pages/tile-look-cards.js";
import { liveLook, tileInLook, tileLookBig, tileLookFirst, tileLookKey, tileLookSize, tileLookSizesInstead, tileLookWide, tileLooksFor, withTileLook } from "../src/watch-pages/tile-looks.js";
import { renderTileInspector } from "../src/watch-pages/tile-settings.js";
import { loadLiveDresses } from "../src/watch-pages/live/dress/load.js";
import { OWN_DESIGN, onePlain } from "../src/watch-pages/look-does.js";
import { lookGroups, recommended } from "../src/watch-pages/look-groups.js";
import { movePageOf, withSettingMoves } from "../src/watch-pages/page-moving.js";
import { openPane } from "./every-pane.js";

const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}) => ({ entity_id, state, attributes });
const STATES = Object.fromEntries([
  one("light.sofa", "on", { brightness: 120, supported_color_modes: ["color_temp", "hs"] }), one("light.hall", "on", { supported_color_modes: ["onoff"] }),
  one("switch.fan", "on"), one("sensor.words", "hello"), one("group.all", "on"), one("cover.blind", "open", { device_class: "blind", supported_features: 15, current_position: 50 }),
  one("sensor.remote_battery", "8", { device_class: "battery" }), one("sensor.hidden_battery", "8", { device_class: "battery" }), one("update.core", "on"), one("update.addon", "off"),
].map((s) => [s.entity_id, s]));
const HASS = {
  states: STATES, devices: {}, areas: {},
  entities: {
    "sensor.remote_battery": { entity_category: "diagnostic" }, "sensor.hidden_battery": { entity_category: "diagnostic", hidden: true },
    "update.core": { entity_category: "config" }, "update.addon": { entity_category: "config" },
  },
} as unknown as HassLike;

const keys = (id: string) => { const { live, plain } = tileLooksFor(HASS, id); return [live.map((l) => l.key), plain.map((l) => l.key)]; };
const look = (id: string, key: string) => { const { live, plain } = tileLooksFor(HASS, id); return [...live, ...plain].find((l) => l.key === key)!; };
const doc = (...items: Record<string, unknown>[]): WatchPagesDocument => ({ schemaVersion: 1, pages: [{ id: "P", name: "Den", items }] });
const tileOf = (document: WatchPagesDocument, id = "T") => ((document.pages as WatchPage[])[0]!.items as WatchPageTile[]).find((t) => t.id === id)!;
const at = (entityId: string, more: Record<string, unknown> = {}) => ({ id: "T", entityId, gridCol: 0, gridRow: 0, colSpan: 4, rowSpan: 6, tileControl: "live", ...more });

describe("the looks of a device", () => {
  it("are its live tiles with the first one in front, then the plain ones", () => {
    expect(keys("light.sofa")[0]).toEqual(expect.arrayContaining(["lamp", "dimmer", "roundlight", "lightlevels", "lightcolors", "rocker", "toggle", "onfor"]));
    expect([keys("light.sofa")[0]![0], keys("light.sofa")[1]]).toEqual(["light", ["plain:button", "plain:slider"]]);
    // An app from before the later looks has the first ones alone.
    expect(tileLooksFor(HASS, "light.sofa", false).live.map((l) => l.key).sort()).toEqual(["light", "lamp", "dimmer", "roundlight", "lightlevels", "lightcolors", "rocker", "toggle", "onfor"].sort());
    // One that cannot be dimmed has no dimmer, and no colors.
    expect(keys("light.hall")[0]).not.toContain("lightcolors");
    expect(keys("switch.fan")[0]![0]).toBe("toggle");
    expect(keys("cover.blind")).toEqual([expect.arrayContaining(["shade", "shadebuttons", "shadeslider", "curtain"]), ["plain:button", "plain:slider", "plain:steps"]]);
    expect(keys("sensor.words")).toEqual([[], []]);
    expect(keys("live.1")).toEqual([[], []]);
  });

  it("start with one of each kind of look, so the first few are unlike", () => {
    const { live } = tileLooksFor(HASS, "light.sofa");
    const feels = new Set(live.map((l) => l.face!.feel));
    expect(new Set(live.slice(0, feels.size).map((l) => l.face!.feel)).size).toBe(feels.size);
    expect(new Set(live.map((l) => l.key)).size).toBe(live.length);
  });

  it("stand under two titles, the one to start with first and Solid after it", async () => {
    await loadLiveDresses();
    const page = { id: "P", name: "Den", items: [] } as unknown as WatchPage;
    const looks = onePlain(HASS, "light.sofa", tileLooksFor(HASS, "light.sofa"));
    const groups = lookGroups(HASS, "light.sofa", looks, page, "iphone");
    expect(groups.map((g) => g.title)).toEqual(["Simple", "Pictures"]);
    expect(groups[0]!.looks[0]).toBe(recommended(HASS, "light.sofa", looks));
    expect(groups[0]!.looks[1]!.name).toBe(OWN_DESIGN);
    // Each once, and every design there is.
    const all = groups.flatMap((g) => g.looks.map((l) => l.key));
    expect(new Set(all).size).toBe(all.length);
    for (const l of [...looks.live, ...looks.plain]) expect(all, l.key).toContain(l.key);
    // The styles are designs as any other, after the pictures.
    const pictures = groups[1]!.looks, styled = pictures.filter((l) => l.dress !== undefined);
    expect(styled.length).toBeGreaterThan(0);
    expect(pictures.slice(-styled.length)).toEqual(styled);
    // A page that wears one has its own titled list first.
    const worn = lookGroups(HASS, "light.sofa", looks, { ...page, dress: "paper" } as unknown as WatchPage, "iphone");
    expect(worn.map((g) => g.title)).toEqual(["Paper, like this page", "Simple", "Pictures"]);
    expect(worn[2]!.looks.some((l) => l.dress === "paper")).toBe(false);
  });

  it("know which one a tile has", () => {
    expect(tileLookKey(at("light.sofa") as WatchPageTile, STATES["light.sofa"])).toBe("light");
    expect(tileLookKey(at("light.sofa", { live: { face: "lamp" } }) as WatchPageTile, STATES["light.sofa"])).toBe("lamp");
    expect(tileLookKey(at("light.sofa", { tileControl: "slider" }) as WatchPageTile)).toBe("plain:slider");
    expect(tileLookKey(at("light.sofa", { tileControl: undefined }) as WatchPageTile)).toBe("plain:button");
  });

  it("change with what was picked kept, and come back to it", () => {
    const start = doc(at("light.sofa", { live: { face: "lamp", set: { low: 5, warm: true }, with: { later: ["light.x"] } } }));
    const levels = withTileLook(HASS, start, "P", "T", look("light.sofa", "lightlevels"));
    expect(tileOf(levels)).toMatchObject({ tileControl: "live", live: { face: "lightlevels", set: { low: 5, warm: true }, with: { later: ["light.x"] } } });
    const button = withTileLook(HASS, levels, "P", "T", look("light.sofa", "plain:button"));
    expect(Object.hasOwn(tileOf(button), "tileControl")).toBe(false);
    expect(tileOf(button).live).toEqual(tileOf(levels).live);
    // The first one needs no name.
    expect(tileOf(withTileLook(HASS, button, "P", "T", look("light.sofa", "light"))).live).toEqual({ set: { low: 5, warm: true }, with: { later: ["light.x"] } });
  });

  it("ask for a size only where the tile's own is too small", () => {
    const small = at("light.sofa", { colSpan: 3, rowSpan: 2 }) as WatchPageTile;
    const levels = look("light.sofa", "lightlevels");
    const { colSpan, rowSpan } = tileLookFirst(levels, "iphone", "light");
    expect(tileLookSize(levels, "iphone", small)).toEqual({ id: "T", cols: colSpan, rows: rowSpan, whole: true });
    expect(tileLookSize(levels, "iphone", { ...small, colSpan: 12, rowSpan: 12 })).toBeUndefined();
    expect(tileLookSize(look("light.sofa", "plain:button"), "iphone", small)).toBeUndefined();
    // The Solid tile slides as a button where its level has no room.
    expect(tileLookSize(onePlain(HASS, "light.sofa", tileLooksFor(HASS, "light.sofa")).plain[0]!, "iphone", small)).toBeUndefined();
    expect(tileInLook(HASS, small, levels, "iphone")).toMatchObject({ colSpan, rowSpan, live: { face: "lightlevels" } });
  });

  it("draw the Solid tile as it is, a button or a slider", () => {
    const simple = onePlain(HASS, "light.sofa", tileLooksFor(HASS, "light.sofa")).plain[0]!;
    expect(simple).toMatchObject({ name: OWN_DESIGN, control: "slider" });
    const button = at("light.sofa", { tileControl: undefined }) as unknown as WatchPageTile;
    expect(tileInLook(HASS, button, simple, "iphone").tileControl).toBeUndefined();
    expect(tileInLook(HASS, { ...button, tileControl: "slider" }, simple, "iphone").tileControl).toBe("slider");
    // From another design it is the one a new tile is.
    expect(tileInLook(HASS, { ...button, tileControl: "live", live: { face: "light" } } as WatchPageTile, simple, "iphone").tileControl).toBe("slider");
  });
});

describe("the tiles for no single device", () => {
  it("each stand in one group of Add a tile", () => {
    const cards = WATCH_ADD_GROUPS.flatMap((g) => g.cards).filter((key) => key.startsWith("live:"));
    expect([...cards].sort()).toEqual([...liveFacesWithoutEntity().map((f) => `live:${f.id}`), "live:weekboard"].sort());
  });

  it("take in what Home Assistant calls a setting or a reading, but nothing hidden", () => {
    const ids = (face: string, role: string) => liveRoleEntities(HASS, at("live.1", { live: { face } }) as WatchPageTile, liveFace(face)!, liveRole(liveFace(face)!, role)!).ids;
    expect(ids("batteries", "batteries")).toEqual(["sensor.remote_battery"]);
    expect(ids("updates", "updates").sort()).toEqual(["update.addon", "update.core"]);
    expect(liveFoundRoles(HASS, "light.sofa")).toEqual(expect.any(Array));
  });
});

// ── drawn from a host ────────────────────────────────────────────────────

interface Tpl { strings: readonly string[]; values: readonly unknown[] }
const isTpl = (v: unknown): v is Tpl => typeof v === "object" && v !== null && Array.isArray((v as Tpl).strings) && Array.isArray((v as Tpl).values);
const given = (v: unknown): unknown[] => ((v as { values?: unknown[] } | null)?.values ?? []).map((g) => (typeof g === "function" && g.length === 0 ? (g as () => unknown)() : g));
function flat(v: unknown): string {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (isTpl(v)) return v.strings.map((s, i) => s + (i < v.values.length ? flat(v.values[i]) : "")).join("");
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return String(v);
  return given(v).map(flat).join("");
}
function templates(v: unknown): Tpl[] {
  if (Array.isArray(v)) return v.flatMap(templates);
  if (isTpl(v)) return [v, ...v.values.flatMap(templates)];
  return given(v).flatMap(templates);
}
function bound(root: unknown, marker: string, attr: string): (v?: unknown) => void {
  const found = templates(root).flatMap((t) => {
    const i = t.strings.findIndex((s, n) => s.trimEnd().endsWith(attr) && typeof t.values[n] === "function");
    return i < 0 ? [] : [{ text: flat(t), fn: t.values[i] as (v?: unknown) => void }];
  }).filter((f) => f.text.includes(marker)).sort((a, b) => a.text.length - b.text.length);
  if (found.length === 0) throw new Error(`no ${attr} near ${marker}`);
  return found[0]!.fn;
}
beforeAll(() => {
  const g = globalThis as Record<string, unknown>;
  g.document ??= { activeElement: null };
  for (const name of ["HTMLElement", "HTMLInputElement", "Node"]) g[name] ??= class {};
});

function hostOf(...items: Record<string, unknown>[]) {
  const draft = new WatchPagesDraft(doc(...items), 1);
  const page = () => (draft.document.pages as WatchPage[])[0]!;
  const host = {
    hass: HASS, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; }, get page() { return page(); }, get tile() { return tileOf(draft.document); },
    tileId: "T", device: "iphone", pageId: "P", otherPages: [], cameraRefreshDefaults: { on: true, debounce: "5" }, templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }), loadImageSize: async () => undefined, selectSmartRule: () => undefined,
    busy: false, uiState: new Map<string, unknown>(), apply: (next: WatchPagesDocument) => draft.apply(next), endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined, requestUpdate: () => undefined, close: () => undefined,
  } as unknown as TileSettingsHost;
  return { host, tiles: () => page().items as WatchPageTile[] };
}

describe("the Design tab", () => {
  it("shows every design at once, the one in use marked", () => {
    const { host } = hostOf(at("light.sofa", { live: { face: "dimmer" } }));
    openPane(host.uiState, "design");
    const text = flat(renderTileInspector(host));
    const shown = [...text.matchAll(/role="radio" data-look=([^\s]+)[^>]*aria-checked=(true|false)/g)].map((m) => [m[1], m[2]]);
    const looks = onePlain(HASS, "light.sofa", tileLooksFor(HASS, "light.sofa"));
    expect(shown.map(([key]) => key)).toEqual(lookGroups(HASS, "light.sofa", looks, host.page, "iphone", host.tile, "dimmer").flatMap((g) => g.looks.map((l) => l.key)));
    expect(shown.filter(([, on]) => on === "true")).toEqual([["dimmer", "true"]]);
    expect(text.match(/>Recommended</g)).toHaveLength(1);
    expect(text).not.toContain("Customizable");
  });

  it("gives a wide look a row of its own where its row has no room", () => {
    const items = [{ ...at("light.sofa"), colSpan: 4, rowSpan: 2 }, { id: "U", entityId: "light.hall", gridCol: 4, gridRow: 0, colSpan: 4, rowSpan: 2 }];
    const { host, tiles } = hostOf(...items);
    openPane(host.uiState, "design");
    bound(renderTileInspector(host), "data-look=lightlevels", "@click=")();
    expect(tiles().map((t) => [t.colSpan, t.gridRow])).toEqual([[12, 0], [6, 3]]);
    // A small one after it starts from the page as it was: one row again.
    bound(renderTileInspector(host), "data-look=roundlight", "@click=")();
    expect(tiles()[1]).toMatchObject({ gridRow: 0 });
  });

  it("gives several lamps of one size one new size", () => {
    const lights = (count: number, cols: number, rows: number) => Array.from({ length: count }, (_, i) => ({ id: `L${i}`, entityId: "light.sofa", gridCol: (i * cols) % 12, gridRow: Math.floor((i * cols) / 12) * rows, colSpan: cols, rowSpan: rows }));
    for (const items of [lights(4, 3, 3), lights(3, 4, 3), lights(4, 6, 2), lights(8, 3, 3)]) {
      const page = doc(...items), before = (page.pages as WatchPage[])[0]!;
      for (const key of ["lamp", "toggle", "pullcord", "lampdots", "litnumber", "neonname", "eclipse"]) {
        const one = liveLook(liveFace(key)!), sizes = items.flatMap((t) => tileLookSize(one, "iphone", t as unknown as WatchPageTile) ?? []);
        const { document } = withSettingMoves(before, page, "P", (p) => ({ ...movePageOf(p, "iphone", 12, {}), one: false }), { sizes, instead: tileLookSizesInstead(one, "iphone", items as unknown as WatchPageTile[]) }, {});
        const made = (document!.pages as WatchPage[])[0]!.items as WatchPageTile[];
        expect(new Set(made.map((t) => `${t.colSpan}x${t.rowSpan}`)).size, `${items.length} of ${items[0]!.colSpan} by ${items[0]!.rowSpan} as ${key}`).toBe(1);
      }
    }
    // Tiles that differ to begin with have no size they all go to.
    expect(tileLookSizesInstead(look("light.sofa", "lamp"), "iphone", [...lights(1, 3, 3), ...lights(1, 6, 2)] as unknown as WatchPageTile[])).toEqual([]);
  });

  it("gives the tile the room a look needs, and lies on no other", () => {
    const { host, tiles } = hostOf(at("light.sofa"), { id: "U", entityId: "light.hall", gridCol: 4, gridRow: 0, colSpan: 8, rowSpan: 6 }, { id: "V", entityId: "switch.fan", gridCol: 0, gridRow: 6, colSpan: 12, rowSpan: 4 });
    openPane(host.uiState, "design");
    bound(renderTileInspector(host), "data-look=lightlevels", "@click=")();
    const made = tiles().find((t) => t.id === "T")!;
    expect(made.live).toEqual({ face: "lightlevels" });
    expect([made.colSpan, made.rowSpan]).toEqual([...liveFace("lightlevels")!.size.iphone.first]);
    const box = (t: WatchPageTile) => ({ x: Number(t.gridCol), y: Number(t.gridRow), r: Number(t.gridCol) + Number(t.colSpan), b: Number(t.gridRow) + Number(t.rowSpan) });
    const boxes = tiles().map(box);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b).toBe(false)));
    expect(tiles()).toHaveLength(3);
  });
});

describe("the settings a person types", () => {
  const set = (t: WatchPageTile) => (t.live as { set?: Record<string, unknown> }).set;

  it("keep a password in dots until Show, say where it is kept, and hold it to its length", () => {
    const { host, tiles } = hostOf(at("live.1", { live: { face: "guestwifi" } }));
    const why = liveFace("guestwifi")!.set.find((o) => o.key === "password")!.why!;
    const field = () => flat(renderLive(host));
    expect(field()).toMatch(/id=lv-password type=password[^>]*maxlength=63/);
    expect(field()).toContain(why);
    bound(renderLive(host), "id=lv-password", "@input=")({ target: { value: "come in" } });
    expect(set(tiles()[0]!)).toEqual({ password: "come in" });
    bound(renderLive(host), 'class="lv-show"', "@click=")();
    expect(field()).toMatch(/id=lv-password type=text/);
    expect(field()).toContain("Hide the password");
  });

  it("take a whole date, and none", () => {
    const { host, tiles } = hostOf(at("live.1", { live: { face: "daysuntil" } }));
    const change = (value: string) => bound(renderLive(host), 'type="date"', "@change=")({ target: { value } });
    change("0002-01-01");
    expect(set(tiles()[0]!)).toBeUndefined();
    change("2027-07-04");
    expect(set(tiles()[0]!)).toEqual({ date: "2027-07-04" });
    change("");
    expect((tiles()[0]!.live as { set?: unknown }).set).toBeUndefined();
  });
});

describe("a page that leaves the home", () => {
  it("goes without the password of the guests", () => {
    const wifi = at("live.1", { live: { face: "guestwifi", set: { network: "Guests", password: "come in" } } }) as WatchPageTile;
    expect(liveWithoutSecrets(wifi).live).toEqual({ face: "guestwifi", set: { network: "Guests" } });
    // Kept after the tile was given another look, and under one this panel does not know.
    for (const face of ["count", "later"]) expect(JSON.stringify(liveWithoutSecrets({ ...wifi, live: { face, set: { password: "come in" } } }))).not.toContain("come in");
    const plain = at("light.sofa") as WatchPageTile;
    expect(liveWithoutSecrets(plain)).toBe(plain);
    const text = pageShareText({ id: "P", name: "Guests", items: [wifi, { ...wifi, id: "U", tileControl: undefined }] } as unknown as WatchPage, STATES, "iphone");
    expect(text).toContain("Guests");
    expect(text).not.toContain("come in");
  });
});

describe("the pictures of the looks", () => {
  it("give a look as wide as the iPhone and high more room, and none on a watch", () => {
    const plan = { key: "vacuum", name: "", hint: "", control: "live", face: liveFace("vacuum")! };
    expect(tileLookWide(plan, "iphone", "vacuum")).toBe(false);
    expect(tileLookBig(plan, "iphone", "vacuum")).toBe(true);
    expect(tileLookBig(plan, "watch", "vacuum")).toBe(false);
    expect(tileLookBig(look("light.sofa", "light"), "iphone", "light")).toBe(false);
  });

  it("are gone through as they stand, also where a small one filled a gap", () => {
    // 0 1 3 / 2 2 4: the third one is wide, so the fourth stands beside the second.
    const boxes = [[0, 0, 1], [1, 0, 1], [0, 1, 2], [2, 0.5, 1], [2, 1, 1]].map(([left, top, width]) => ({ left: left! * 100, top: Math.floor(top!) * 100, width: width! * 100 }));
    const right = (at: number) => lookStepTo("ArrowRight", at, boxes);
    expect([right(0), right(1), right(3), right(2), right(4)]).toEqual([1, 3, 2, 4, 5]);
    expect(lookStepTo("ArrowLeft", 2, boxes)).toBe(3);
    expect(lookStepTo("ArrowLeft", 0, boxes)).toBe(-1);
    expect(lookStepTo("ArrowDown", 3, boxes)).toBe(4);
    expect(lookStepTo("ArrowUp", 1, boxes)).toBe(-1);
    expect(lookStepTo("ArrowDown", 4, boxes)).toBe(5);
  });
});
