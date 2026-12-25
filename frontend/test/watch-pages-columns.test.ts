// The page key `columns` (app repo docs/ipad_plan_2026-12.md): 36 on an iPad
// page, absent on every other. It comes from the kind of the page, so a
// change to the page's settings keeps it, and a 12 is never written.

import { describe, expect, it } from "vitest";

import { type WatchPage, type WatchPagesDocument } from "../src/watch-pages/model.js";
import { encodeWatchPageKeys, setWatchPageFullScreen } from "../src/watch-pages/page-settings-model.js";
import pageKeys from "../src/watch-pages/page-keys.json";

const PAGE = "C3A0E000-0000-4000-8000-0000000000A1";
const page = (extra: Record<string, unknown> = {}) => ({ id: PAGE, name: "Home", items: [], groups: [], ...extra }) as unknown as WatchPage;

describe("a page's columns", () => {
  it("are a key of the page, 12 when it says nothing", () => {
    expect(pageKeys.types.page.keys.columns).toEqual({ type: "int", required: false, default: 12, writeWhen: { key: "columns", not: 12 } });
  });

  it("are written only when they are not 12", () => {
    expect(encodeWatchPageKeys(page({ columns: 36 }))["columns"]).toBe(36);
    expect(encodeWatchPageKeys(page({ columns: 12 }))).not.toHaveProperty("columns");
    expect(encodeWatchPageKeys(page())).not.toHaveProperty("columns");
  });

  it("stay when another setting of the page changes", () => {
    const document = { schemaVersion: 1, pages: [page({ columns: 36 })] } as unknown as WatchPagesDocument;
    const changed = setWatchPageFullScreen(document, PAGE, true) as { pages: Record<string, unknown>[] };
    expect(changed.pages[0]!["fullScreen"]).toBe(true);
    expect(changed.pages[0]!["columns"]).toBe(36);
  });
});
