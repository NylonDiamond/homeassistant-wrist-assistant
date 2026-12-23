// The Look card (`arrange-card.ts`), what a tile has room for on it
// (`arrange-bench.ts`), and the drags and keys of a part (`arrange-drag.ts`).
// The pointer on the whole editor is in `watch-pages-page-editor.test.ts`.

import { describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import type { HomeLook } from "../src/library/client.js";
import { SymbolBrowser } from "../src/symbols.js";
import { ArrangeBenchTile, partName } from "../src/watch-pages/arrange-bench.js";
import { renderArrangeSection } from "../src/watch-pages/arrange-card.js";
import { arrangeAiming, hidePart, partDrag, partKey, partSizeDrag, showPart } from "../src/watch-pages/arrange-drag.js";
import { type ArrangeStagePart, arrangeFrame, arrangePickedPart, setArrangePickedPart } from "../src/watch-pages/arrange-model.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type PartFocus, type TilePartTools, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { lookKey } from "../src/watch-pages/home-looks.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { normalizeTileArrange } from "../src/watch-pages/one-look/arrange.js";
import { watchTriedTile } from "../src/watch-pages/picture-choice.js";

(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};

const PAGE_ID = "C3A0E000-0000-4000-8000-0000000000AA";
const TILE_ID = "C3A0E000-0000-4000-8000-000000000001";
const STATES = {
  "light.kitchen": { entity_id: "light.kitchen", state: "on", attributes: { brightness: 189 } },
  "script.movie": { entity_id: "script.movie", state: "off", attributes: {} },
  "media_player.den": { entity_id: "media_player.den", state: "playing", attributes: { media_title: "Evening", media_artist: "Trio" } },
} as unknown as Record<string, HassEntityState>;
const KITCHEN = { entityId: "light.kitchen", colSpan: 6, rowSpan: 5, customLabel: "Kitchen", color: "#8F7BEA" };

/** The settings' host for one tile of a page, with the editor's tools for its
 * parts written down in `did`. */
function tileHost(t: Record<string, unknown>, opts: { looks?: HomeLook[]; supported?: boolean; kind?: { count: number; word: string }; pickers?: object[] } = {}) {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE_ID, name: "Living", items: [{ id: TILE_ID, gridCol: 0, gridRow: 0, ...t }] }] } as unknown as WatchPagesDocument, 1);
  const pageNow = () => (draft.document.pages as WatchPage[])[0]!;
  const did: string[] = [];
  const list = opts.looks ?? [];
  const looks = {
    list, supported: opts.supported ?? true, want: () => undefined,
    of: (arrange: unknown) => list.find((l) => lookKey(l.arrange) === lookKey(arrange)),
    save: async (arrange: unknown, name?: string) => { did.push(`save ${name ?? ""}${JSON.stringify(arrange).length > 2 ? "layout" : ""}`); return { id: "n", name: name ?? "My look 1", arrange }; },
    remove: async (look: HomeLook) => { did.push(`remove ${look.name}`); return undefined; },
  };
  const parts = {
    draw: () => {
      const frame = arrangeFrame({ page: pageNow(), pages: [pageNow()], device: "watch", states: STATES, icons: NO_ICONS }, host.tile);
      return frame === undefined ? undefined : { tile: host.tile, cell: frame.cell, input: frame.input, unit: frame.unit };
    },
    press: () => undefined, glide: () => undefined,
    focus: (at: PartFocus) => { did.push(`focus ${at.part ?? at.waiting ?? "tile"}${at.waiting === undefined ? "" : " waiting"}`); },
    toast: (words: string) => { did.push(`says ${words}`); },
    more: (part: string) => { did.push(`more ${part}`); },
    kind: () => opts.kind, useOnKind: () => { did.push("use on kind"); }, looks,
  } as unknown as TilePartTools;
  const host = {
    hass: { states: STATES }, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; }, pageId: PAGE_ID, get page() { return pageNow(); }, otherPages: [],
    catalog: undefined, behavior: undefined, templateRenders: new Map(), busy: false, uiState: new Map<string, unknown>(),
    apply: (next: WatchPagesDocument, o?: { coalesce?: string }) => draft.apply(next, o), endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined, requestUpdate: () => undefined, tileId: TILE_ID,
    get tile() { return (pageNow().items as WatchPageTile[])[0]!; }, oneLook: true, parts,
    ...(opts.pickers === undefined ? {} : { pickers: opts.pickers }),
  } as unknown as TileSettingsHost;
  const bench = () => new ArrangeBenchTile(parts.draw()!);
  const flow = () => normalizeTileArrange(host.tile.arrange)?.flow;
  const picked = () => arrangePickedPart(host.uiState, TILE_ID);
  const pick = (part: ArrangeStagePart) => setArrangePickedPart(host.uiState, TILE_ID, part);
  return { host, draft, did, bench, flow, picked, pick };
}

interface Tpl { strings: readonly string[]; values: unknown[] }
const isTpl = (n: unknown): n is Tpl => typeof n === "object" && n !== null && "strings" in n && "values" in n;
function text(t: unknown): string {
  if (Array.isArray(t)) return t.map(text).join("");
  if (isTpl(t)) return t.strings.map((s, i) => s + (i < t.values.length ? text(t.values[i]) : "")).join("");
  return t === null || t === undefined || typeof t === "symbol" || typeof t === "function" || typeof t === "object" ? "" : String(t);
}
function templates(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, out);
  else if (isTpl(node)) {
    out.push(node);
    for (const v of node.values) templates(v, out);
  }
  return out;
}
/** Run the `@event` of the smallest element whose markup holds `marker`. */
function fire(root: unknown, event: string, marker: string, e: object = {}): void {
  const found = templates(root).flatMap((t) => t.strings.flatMap((s, i) =>
    (s.trimEnd().endsWith(`@${event}=`) && typeof t.values[i] === "function" ? [{ markup: text(t), fn: t.values[i] as (e: unknown) => void }] : [])))
    .filter((c) => c.markup.includes(marker)).sort((a, b) => a.markup.length - b.markup.length);
  if (found.length === 0) throw new Error(`no @${event} near ${marker}`);
  found[0]!.fn({ currentTarget: null, detail: 0, stopPropagation() {}, preventDefault() {}, ...e });
}
const BIG = () => ({ strings: ["<i class=\"big-tile\"></i>"], values: [] }) as never;
const card = (host: TileSettingsHost) => renderArrangeSection(host, BIG);
const looksOf = (markup: string) => [...markup.matchAll(/data-look=(\S+)/g)].map((m) => m[1]);
const lit = (markup: string) => [...markup.matchAll(/class="lk-look on" data-look=(\S+)/g)].map((m) => m[1]);

describe("the looks on the card", () => {
  it("offers up to eight, Standard lit, with no tabs, no list of parts and no grid of places", () => {
    const { host } = tileHost(KITCHEN);
    const markup = text(card(host));
    expect(looksOf(markup)).toEqual(["standard", "left", "big", "corners", "top", "bigicon", "icon", "text"]);
    expect(lit(markup)).toEqual(["standard"]);
    expect(markup).toContain("big-tile");
    for (const gone of ["Move the parts", "ts-arr", "role=\"tab\"", "Spot"]) expect(markup).not.toContain(gone);
  });

  it("leaves out what a tile has nothing for", () => {
    expect(looksOf(text(card(tileHost({ entityId: "script.movie", colSpan: 6, rowSpan: 5, customLabel: "Movie" }).host)))).not.toContain("big");
  });

  it("shows a look on the page while it is pointed at, and writes it with a click, one undo step", () => {
    const { host, draft, flow, pick, picked } = tileHost(KITCHEN);
    pick("name");
    const before = draft.document;
    fire(card(host), "pointerenter", "data-look=big", { pointerType: "mouse" });
    expect(draft.document).toBe(before);
    expect(normalizeTileArrange(watchTriedTile(host.uiState, TILE_ID)?.arrange)?.flow?.parts.state).toMatchObject({ spot: "mc", scale: 1.9 });
    fire(card(host), "pointerleave", "data-look=big");
    expect(watchTriedTile(host.uiState, TILE_ID)).toBeUndefined();
    fire(card(host), "click", "data-look=big");
    expect(flow()!.parts.state).toMatchObject({ spot: "mc", scale: 1.9 });
    expect(lit(text(card(host)))).toEqual(["big"]);
    expect(picked()).toBeUndefined();
    fire(card(host), "click", "data-look=standard");
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
    draft.undo();
    expect(lit(text(card(host)))).toEqual(["big"]);
    draft.undo();
    expect(draft.document).toEqual(before);
  });

  it("shows a layout of its own first, one from before under its name", () => {
    const own = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { spot: "br" } } } });
    expect(looksOf(text(card(own.host)))[0]).toBe("now");
    expect(text(card(own.host))).toContain(">Yours<");
    const old = tileHost({ ...KITCHEN, arrange: { v: 1, parts: { icon: { spot: "tr", scale: 0.8 }, name: { spot: "bl" } } } });
    expect(lit(text(card(old.host)))).toEqual(["now"]);
    expect(text(card(old.host))).toContain("as it was before");
    expect(old.host.tile.arrange).not.toHaveProperty("flow");
  });

  it("keeps a layout for the home, shows the home's own, and gives a removed one back", async () => {
    const mine = { v: 1, parts: { icon: { spot: "br" } }, flow: { parts: { icon: { spot: "br" } } } };
    const fresh = tileHost({ ...KITCHEN, arrange: mine });
    fire(card(fresh.host), "click", ">Save this look<");
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    expect(fresh.did).toEqual(["save layout", "says Saved. My look 1 is there for every tile."]);
    // Neither a ready look nor Standard is offered to save.
    expect(text(card(tileHost(KITCHEN).host))).not.toContain("Save this look");
    const kept = tileHost({ ...KITCHEN, arrange: mine }, { looks: [{ id: "h1", name: "My look 1", arrange: mine }] });
    const markup = text(card(kept.host));
    expect(lit(markup)).toEqual(["home:h1"]);
    expect(markup).not.toContain("Save this look");
    fire(card(kept.host), "click", ">Remove My look 1<");
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    expect(kept.did).toEqual(["remove My look 1", "says My look 1 is removed. Tiles that have it stay as they are."]);
    expect(kept.host.tile.arrange).toEqual(mine);
    expect(text(card(tileHost({ ...KITCHEN, arrange: mine }, { supported: false }).host))).not.toContain("Save this look");
  });

  it("offers the look to every tile of the kind while they differ", () => {
    const { host, did } = tileHost(KITCHEN, { kind: { count: 4, word: "lights" } });
    fire(card(host), "click", ">Use on all 4 lights<");
    expect(did).toEqual(["use on kind"]);
    expect(text(card(tileHost(KITCHEN).host))).not.toContain("Use on all");
  });
});

describe("the bar for the picked part", () => {
  it("sizes it no bigger than there is room for, and says so", () => {
    const { host, flow, pick } = tileHost({ ...KITCHEN, colSpan: 12 });
    expect(text(card(host))).toContain("Drag a part to move it.");
    pick("icon");
    const field = { value: "120" };
    fire(card(host), "input", "Size of the icon", { target: field });
    expect(flow()!.parts.icon!.scale).toBe(1.2);
    field.value = "240";
    fire(card(host), "input", "Size of the icon", { target: field });
    const got = Math.round(flow()!.parts.icon!.scale! * 100);
    expect(got).toBeGreaterThan(120);
    expect(got).toBeLessThan(200);
    expect(field.value).toBe(String(got));
    expect(text(card(host))).toContain(`There is only room for ${got}% here.`);
  });

  it("changes nothing when there is no room for any more, but says so", () => {
    const { host, draft, pick } = tileHost(KITCHEN);
    pick("icon");
    const before = draft.document;
    const field = { value: "130" };
    fire(card(host), "input", "Size of the icon", { target: field });
    expect(draft.document).toBe(before);
    expect(field.value).toBe("100");
    expect(text(card(host))).toContain("There is only room for 100% here.");
  });

  it("makes a slide of the size one undo step", () => {
    const { host, draft, pick } = tileHost(KITCHEN);
    pick("name");
    for (const value of ["90", "80", "70"]) fire(card(host), "input", "Size of the name", { target: { value } });
    draft.undo();
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
  });

  it("makes a text bold, moves it in its stack, hides it and opens its own settings", () => {
    const { host, flow, pick, did, bench } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: {}, flow: { parts: { icon: { spot: "tl" }, name: { spot: "bl" }, state: { spot: "bl" } } } } });
    pick("name");
    const was = bench().bold("name")!.on;
    fire(card(host), "click", "aria-label=Bold");
    expect(flow()!.parts.name!.bold).toBe(!was);
    const stack = bench().stage!.parts;
    const above = stack.name!.y < stack.state!.y;
    fire(card(host), "click", above ? "aria-label=Move down" : "aria-label=Move up");
    const next = bench().stage!.parts;
    expect(next.name!.y < next.state!.y).toBe(!above);
    fire(card(host), "click", "aria-label=More for the name");
    expect(did).toContain("more name");
    fire(card(host), "click", "aria-label=Hide the name");
    expect(flow()!.parts.name).toMatchObject({ hidden: true });
    expect(text(card(host))).toMatch(/class="lk-gone" data-p=name/);
    fire(card(host), "click", "data-p=name");
    expect(flow()!.parts.name!.hidden).not.toBe(true);
    expect(bench().shown).toContain("name");
    // The icon has no weight.
    pick("icon");
    expect(text(card(host))).not.toContain("aria-label=Bold");
  });

  it("pins every part with Place freely and lets them go back to places", () => {
    const { host, flow, bench } = tileHost(KITCHEN);
    const before = bench().stage!.parts;
    fire(card(host), "click", "Place freely");
    expect(bench().loose).toBe(true);
    for (const part of ["icon", "name"] as const) {
      expect(bench().stage!.parts[part]!.x + bench().stage!.parts[part]!.width / 2).toBeCloseTo(before[part]!.x + before[part]!.width / 2, 0);
      expect(bench().stage!.parts[part]!.y + bench().stage!.parts[part]!.height / 2).toBeCloseTo(before[part]!.y + before[part]!.height / 2, 0);
    }
    fire(card(host), "click", "Place freely");
    expect(bench().loose).toBe(false);
    expect(flow()!.parts.icon).not.toHaveProperty("dx");
  });

  it("says when a part placed freely covers another, and Fix it puts them back at places", () => {
    const { host, bench } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: {}, flow: { parts: { icon: { spot: "tl" }, name: { spot: "mc" }, state: { spot: "mc", dx: 0.01, dy: 0.02 } } } } });
    expect(text(card(host))).toMatch(/The icon covers the value/);
    fire(card(host), "click", ">Fix it<");
    expect(bench().stage!.flow.covers).toBeUndefined();
    expect(text(card(host))).not.toContain("Fix it");
  });
});

describe("the parts of a tile", () => {
  it("are named by what they say, a player's by its own words", () => {
    const player = { id: "p", entityId: "media_player.den" } as WatchPageTile;
    expect((["icon", "name", "state"] as const).map((p) => partName(player, p))).toEqual(["Cover", "Title", "Artist"]);
    expect((["icon", "name", "state", "note"] as const).map((p) => partName({ id: "l", entityId: "light.a" } as WatchPageTile, p))).toEqual(["Icon", "Name", "Value", "Detail"]);
  });

  it("keep the last one, and come back when asked", () => {
    const { host, bench, did, draft } = tileHost({ ...KITCHEN, arrange: { v: 1, parts: {}, flow: { parts: { name: { hidden: true }, state: { hidden: true } } } } });
    expect(bench().shown).toEqual(["icon", "bar"]);
    const before = draft.document;
    expect(hidePart(host, bench(), "icon")).toBe(false);
    expect(draft.document).toBe(before);
    showPart(host, bench(), "state");
    expect(bench().shown).toContain("state");
    expect(did).toContain("focus state");
  });

  it("start from what the tile draws, so a first change moves nothing else", () => {
    const { bench } = tileHost(KITCHEN);
    const was = bench().stage!.parts;
    const next = bench().with(bench().start)!.parts;
    for (const part of ["icon", "name"] as const) {
      expect(next[part]!.x).toBeCloseTo(was[part]!.x, 0);
      expect(next[part]!.y).toBeCloseTo(was[part]!.y, 0);
    }
  });
});

describe("the keys of a picked part", () => {
  it("are nobody's while no part is picked", () => {
    const { host, bench } = tileHost(KITCHEN);
    for (const key of ["ArrowLeft", "Delete", "Escape"]) expect(partKey(host, bench(), key, false)).toBe(false);
  });

  it("move it a place at a time, hide it, and let it go", () => {
    const { host, bench, flow, pick, picked, did } = tileHost(KITCHEN);
    pick("icon");
    expect(partKey(host, bench(), "ArrowLeft", false)).toBe(true);
    expect(flow()!.parts.icon!.spot![1]).toBe("l");
    expect(partKey(host, bench(), "Delete", false)).toBe(true);
    expect(flow()!.parts.icon).toMatchObject({ hidden: true });
    expect(picked()).toBeUndefined();
    expect(did).toContain("focus icon waiting");
    pick("name");
    expect(partKey(host, bench(), "Escape", false)).toBe(true);
    expect(picked()).toBeUndefined();
    expect(partKey(host, bench(), "x", false)).toBe(false);
  });
});

describe("a drag of a part", () => {
  const SCREEN = { left: 0, top: 0, scale: 2 };
  const at = (bench: ArrangeBenchTile, x: number, y: number) => ({ x: (bench.stage!.inset + x * bench.stage!.size.width) * 2, y: (bench.stage!.inset + y * bench.stage!.size.height) * 2 });
  const middle = (bench: ArrangeBenchTile, part: ArrangeStagePart) => {
    const r = bench.stage!.parts[part]!;
    return { x: (bench.stage!.inset + r.x + r.width / 2) * 2, y: (bench.stage!.inset + r.y + r.height / 2) * 2 };
  };

  it("tries where it would land and leaves nothing behind when it is cancelled", () => {
    const { host, bench, draft } = tileHost(KITCHEN);
    const before = draft.document;
    const drag = partDrag(host, bench(), "icon", SCREEN, middle(bench(), "icon"))!;
    const words = drag.to(at(bench(), 0.95, 0.05), false);
    expect(words).toBe("Put it in the top right");
    expect(arrangeAiming(host.uiState)).toMatchObject({ part: "icon", zones: true, spot: "tr" });
    expect(normalizeTileArrange(watchTriedTile(host.uiState, TILE_ID)?.arrange)?.flow?.parts.icon).toMatchObject({ spot: "tr" });
    drag.cancel();
    expect(arrangeAiming(host.uiState)).toBeUndefined();
    expect(watchTriedTile(host.uiState, TILE_ID)).toBeUndefined();
    expect(draft.document).toBe(before);
  });

  it("puts a waiting part where it is let go, and back where it was with a press", () => {
    const { host, bench, flow, pick } = tileHost(KITCHEN);
    pick("icon");
    hidePart(host, bench(), "icon");
    const drag = partDrag(host, bench(), "icon", SCREEN, { x: -80, y: 40 })!;
    expect(drag.to({ x: -80, y: 40 }, false)).toBe("Drop it on the tile");
    drag.to(at(bench(), 0.95, 0.05), false);
    drag.drop();
    expect(flow()!.parts.icon).toMatchObject({ spot: "tr" });
    expect(bench().shown).toContain("icon");
    hidePart(host, bench(), "icon");
    partDrag(host, bench(), "icon", SCREEN, { x: -80, y: 40 })!.tap();
    expect(bench().shown).toContain("icon");
  });

  it("sizes a part by its corner, one step to undo", () => {
    const { host, bench, flow, draft } = tileHost(KITCHEN);
    const from = middle(bench(), "icon");
    const drag = partSizeDrag(host, bench(), "icon", SCREEN, from)!;
    drag.to({ x: from.x - 8, y: from.y - 8 }, false);
    const words = drag.to({ x: from.x - 12, y: from.y - 12 }, false);
    drag.drop();
    const scale = flow()!.parts.icon!.scale!;
    expect(scale).toBeLessThan(1);
    expect(words).toBe(`${Math.round(scale * 100)}%`);
    draft.undo();
    expect(Object.hasOwn(host.tile, "arrange")).toBe(false);
  });
});
