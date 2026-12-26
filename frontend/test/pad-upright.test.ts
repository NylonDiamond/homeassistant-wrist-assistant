// The iPad page's other way on the stage: held upright, turned as the iPad
// turns it, to look at and not to change.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "../src/watch-pages/page-editor.js";
import type { OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import { noteIpadPages, pageColumns } from "../src/page-kind.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { type WatchPage, type WatchPagesDocument, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";
import { sheetOn } from "../src/watch-pages/editor-sheet.js";
import { uprightPage } from "../src/watch-pages/pad-upright.js";
import { flat } from "./library-editor-home.js";
import livePages from "../../tests/fixtures/live_pages/pages.json" with { type: "json" };

const PAGE = "AB0E0000-0000-4000-8000-000000000001";
const tile = (n: number, gridCol: number, gridRow: number, colSpan: number, rowSpan: number) =>
  ({ id: `AB0E0000-0000-4000-8000-0000000001${n}0`, entityId: `light.l${n}`, gridCol, gridRow, colSpan, rowSpan });
const THREE = { id: PAGE, name: "Hall", columns: 36, fitToScreen: true, items: [tile(1, 0, 0, 12, 21), tile(2, 12, 0, 12, 21), tile(3, 24, 0, 12, 21)], groups: [] } as unknown as WatchPage;

describe("an iPad page upright", () => {
  it("has 24 columns, every tile inside them and none over another", () => {
    const made = uprightPage(THREE);
    expect(pageColumns(made)).toBe(24);
    expect(uprightPage(THREE)).toBe(made);
    const places = watchPageTiles(made).map(tileGeometry);
    expect(places.every((g) => g.col + g.colSpan <= 24)).toBe(true);
    for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) {
      expect(a.col < b.col + b.colSpan && b.col < a.col + a.colSpan && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan).toBe(false);
    }
    // The stored page is as it was.
    expect(watchPageTiles(THREE).map((t) => tileGeometry(t).col)).toEqual([0, 12, 24]);
  });

  it("keeps a live heading over what is under it, as the iPad does", () => {
    const page = (livePages as unknown as { pages: { energy: { ipad: WatchPage } } }).pages.energy.ipad;
    const now = watchPageTiles(uprightPage(page)).map((t) => ({ face: (t.live as { face?: string } | undefined)?.face, ...tileGeometry(t) }));
    const at = now.findIndex((t) => t.face === "head"), head = now[at]!, plug = now[at + 1]!;
    expect([head.col, head.row + 1]).toEqual([plug.col, plug.row]);
  });
});

type Editor = Record<string, unknown> & {
  upright: boolean; editingOff(): boolean; currentPage(): WatchPage | undefined; viewName: string;
  draft: { document: WatchPagesDocument }; stageScale: number;
};

describe("the stage", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
    noteIpadPages(["ipad_pages"]);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    noteIpadPages(undefined);
  });

  function editor(form: string | undefined): Editor {
    const el = new (customElements.get("wa-page-editor") as unknown as new () => Editor)();
    const ownerId = `upright-${form}`;
    const { columns: _columns, ...phone } = THREE;
    const document = { schemaVersion: 1, pages: [form === undefined ? phone : THREE] } as unknown as WatchPagesDocument;
    const ref = { kind: "pages" as const, id: PAGE };
    Object.assign(el, {
      owners: [{ owner_watch_id: ownerId, device_name: "Pad", device_kind: "iphone", form, app_version: "3.4.0", phone_pages: true, screen_size: form === undefined ? "402x874" : "1180x820" } as unknown as OwnerSummary],
      libraryItem: ref, openedItem: ref, watchId: ownerId,
      record: { kind: "pages", revision: 7, hash: null, updated_at: null, updated_by: "panel", delivered_revision: 7, delivered_at: null, document } as unknown as WatchConfigRecord,
      hass: { states: {}, entities: {} }, selectedPageId: PAGE, previewKind: form ?? "iphone", tileButton: () => null,
      renderRoot: { activeElement: null, querySelector: () => null, querySelectorAll: () => [] },
    });
    forgetWatchPagesDraft(libraryDraftKey(ref));
    takeWatchPagesRecord(libraryDraftKey(ref), document, 7);
    return el;
  }
  const drawn = (el: Editor) => flat((el as unknown as { render(): unknown }).render());

  it("draws an iPad page upright, with every change off, and gives the page back as it was", () => {
    const el = editor("ipad");
    const side = drawn(el);
    expect(side).toContain("On its side");
    expect(side).not.toContain("Held upright");
    const stored = JSON.stringify(el.draft.document);
    el.upright = true;
    expect(el.editingOff()).toBe(true);
    expect(sheetOn({ stacked: true, addTileOpen: true, uprightOn: (el as { uprightOn?: boolean }).uprightOn } as never, THREE)).toBe(false);
    expect(el.viewName).toBe("Upright");
    expect(drawn(el)).toContain("Held upright, the iPad arranges the page by itself.");
    expect(JSON.stringify(el.draft.document)).toBe(stored);
    el.upright = false;
    expect(el.editingOff()).toBe(false);
  });

  it("has no such switch on an iPhone page", () => {
    const el = editor(undefined);
    el.upright = true;
    expect(drawn(el)).not.toContain("On its side");
    expect(el.editingOff()).toBe(false);
  });
});
