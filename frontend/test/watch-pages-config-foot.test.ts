// The foot bar of the page and menu editors (`config-foot.ts`): the stored
// copy's size on the left once it nears the cap, History on the right, the
// History and View as JSON dialogs, and the header's sync pill. Then the page
// editor drawn with a library page open, which has no foot bar, to check its
// page settings sit in the inspector and its top block sticks.

import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { OwnerSummary, WatchConfigHistoryEntry, WatchConfigRecord } from "../src/ha-api.js";
import {
  OVER_LIMIT_TEXT,
  REJECTED_TEXT,
  SAVED_TICK_MS,
  SavedAgoTicker,
  configFootStatus,
  configRawText,
  configSavedText,
  renderConfigFoot,
  renderConfigHistoryDialog,
  renderConfigRawDialog,
  renderConfigSaved,
  renderConfigSyncPill,
  renderViewJsonItem,
  rejectedText,
  restoreQuestionTitle,
  VIEW_JSON_LABEL,
} from "../src/watch-pages/config-foot.js";
import { nothing } from "lit";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { forgetWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import { type WatchPagesDocument, WATCH_CONFIG_LIMIT_BYTES, WATCH_PAGES_LIMIT_BYTES } from "../src/watch-pages/model.js";
import "../src/watch-pages/page-editor.js";
import { takeWatchMenusRecord } from "../src/watch-menus/draft.js";
import type { MenusDocument } from "../src/watch-menus/model.js";
import "../src/watch-menus/menu-editor.js";
import "../src/watch-status-pages/status-pages-editor.js";
import { COLLECTED_PILL_TEXT, WAITING_HELP_TEXT, WAITING_PILL_TEXT } from "../src/watch-settings.js";

/** A template flattened to its markup, values in place (a bound attribute
 * comes out unquoted). */
const flat = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  return typeof v === "string" || typeof v === "number" ? String(v) : "";
};

const NOW = Date.parse("2026-10-03T12:00:00Z");

function record(over: Partial<WatchConfigRecord> = {}): WatchConfigRecord {
  return {
    kind: "pages", revision: 7, hash: null, updated_at: "2026-10-03T11:55:00Z", updated_by: "panel",
    delivered_revision: 7, delivered_at: null, ...over,
  };
}

const noop = () => undefined;

function foot(r: WatchConfigRecord, historyState: "ready" | "unsupported" = "ready", size = 2_048): string {
  const status = configFootStatus({ record: r, size, limit: 10_240, noun: "pages", historyState, now: NOW });
  return flat(renderConfigFoot({ status, historyState, historyOpen: false, onHistory: noop }));
}

describe("the foot bar", () => {
  it("says only History, and the size only near the cap: when it was saved and whether it synced are the header's", () => {
    const text = foot(record());
    // The header says "Saved 5 min ago" and the sync pill "Synced"; the
    // foot does not say them again.
    for (const said of ["Saved here", "5 min ago", "Revision 7", COLLECTED_PILL_TEXT, "cf-dot", "cf-rev", "cf-state"]) expect(text).not.toContain(said);
    expect(foot(record({ updated_by: "W1" }))).not.toContain("Saved from the watch");
    expect(foot(record({ delivered_revision: 6 }))).not.toContain("Waiting");
    expect(text).toContain(">History</button>");
    expect(text).not.toContain("Raw configuration");
    expect(text).not.toContain("cf-size");
    expect(text).not.toContain("2 KB used of 10 KB");
    expect(foot(record(), "ready", 9_000)).toContain("8.7 KB used of 10 KB. Close to the limit.");
  });

  it("keeps every fact of the old Stored copy card: waiting, rejected, near the limit", () => {
    const waiting = configFootStatus({ record: record({ delivered_revision: 6 }), size: 9_000, limit: 10_000, noun: "pages", historyState: "ready", now: NOW });
    expect(waiting).toMatchObject({ tone: "warn", state: WAITING_PILL_TEXT, help: WAITING_HELP_TEXT, near: true });
    expect(waiting.size).toContain("Close to the limit.");
    // A save the watch could not read: the header's pill says so, and the
    // foot says what to do beside History, which it lights.
    const rejected = foot(record({ rejected_revision: 7 }));
    expect(rejected).not.toContain(REJECTED_TEXT);
    expect(rejected).toContain(`<span class="cf-help">Restore an earlier save from History.</span>`);
    expect(rejected).toContain("cf-history-btn lit");
    const old = configFootStatus({ record: record({ rejected_revision: 7, kind: "menus" }), size: 1, limit: 10, noun: "menus", historyState: "unsupported" });
    expect(old.help).toBe("Change the menus and save them again.");
  });

  it("names an iPhone in its help lines when the record is a phone's", () => {
    const waiting = configFootStatus({ record: record({ delivered_revision: 6 }), size: 1, limit: 10, noun: "pages", historyState: "ready", device: "iphone", now: NOW });
    expect(waiting.help).toBe("Open HouseLit on the iPhone to get it.");
    expect(waiting.state).toBe("Waiting for the iPhone");
    const collected = configFootStatus({ record: record(), size: 1, limit: 10, noun: "pages", historyState: "ready", device: "iphone", now: NOW });
    expect(collected.help).toBe("The iPhone has the latest save.");
    const watch = configFootStatus({ record: record(), size: 1, limit: 10, noun: "pages", historyState: "ready", now: NOW });
    expect(watch.help).toBe("The watch has the latest save.");
    // The revision line names the phone that saved its own record.
    const byPhone = configFootStatus({ record: record({ updated_by: "P1" }), size: 1, limit: 10, noun: "pages", historyState: "ready", device: "iphone", now: NOW });
    expect(byPhone.revision).toBe("Saved from the iPhone 5 min ago");
    const byWatch = configFootStatus({ record: record({ updated_by: "W1" }), size: 1, limit: 10, noun: "pages", historyState: "ready", now: NOW });
    expect(byWatch.revision).toBe("Saved from the watch 5 min ago");
    expect(flat(renderConfigSaved(record({ updated_by: "P1" }), NOW, "iphone"))).toContain("Revision 7, from the iPhone");
  });

  it("says the watch's reason when it gave one, and the plain words when it did not", () => {
    const why = configFootStatus({ record: record({ rejected_revision: 7, rejected_reason: "too large for the watch" }), size: 1, limit: 10, noun: "pages", historyState: "ready", now: NOW });
    expect(why).toMatchObject({ tone: "err", state: "The watch could not use this save: too large for the watch" });
    expect(foot(record({ rejected_revision: 7, rejected_reason: "too large for the watch" }))).not.toContain("too large for the watch");
    // An older watch app sends none; an integration older than the field sends nothing at all.
    for (const rejected_reason of [null, undefined, "", "   "]) {
      expect(rejectedText({ rejected_reason })).toBe(REJECTED_TEXT);
      expect(configFootStatus({ record: record({ rejected_revision: 7, rejected_reason }), size: 1, limit: 10, noun: "pages", historyState: "ready" }).state).toBe(REJECTED_TEXT);
    }
    // A reason left from a report a later save replaced says nothing.
    const stale = configFootStatus({ record: record({ rejected_revision: 6, rejected_reason: "too large for the watch" }), size: 1, limit: 10, noun: "pages", historyState: "ready", now: NOW });
    expect(stale.state).toBe(COLLECTED_PILL_TEXT);
  });

  it("measures against the cap Home Assistant enforces, says over past it, and never calls 189 % close", () => {
    // The test bed's 40 pages: 472,375 bytes, inside the 700 KB pages cap.
    const big = configFootStatus({ record: record(), size: 472_375, limit: WATCH_PAGES_LIMIT_BYTES, noun: "pages", historyState: "ready", now: NOW });
    expect(big.size).toBe("461.3 KB used of 700 KB");
    expect(big).toMatchObject({ near: false, over: false });
    const close = configFootStatus({ record: record(), size: 650_000, limit: WATCH_PAGES_LIMIT_BYTES, noun: "pages", historyState: "ready", now: NOW });
    expect(close).toMatchObject({ near: true, over: false });
    expect(close.size).toContain("Close to the limit.");
    const past = configFootStatus({ record: record(), size: 300 * 1024, limit: WATCH_CONFIG_LIMIT_BYTES, noun: "menus", historyState: "ready", now: NOW });
    expect(past).toMatchObject({ near: false, over: true });
    expect(past.size).toBe(`300 KB used of 256 KB. ${OVER_LIMIT_TEXT}`);
    expect(past.size).not.toContain("Close to the limit.");
    const drawn = flat(renderConfigFoot({ status: past, historyState: "ready", historyOpen: false, onHistory: noop }));
    expect(drawn).toContain("cf-size over");
  });

  it("says over only past the cap, and never shows a size over or under it as the cap", () => {
    const at = (size: number) => configFootStatus({ record: record(), size, limit: WATCH_PAGES_LIMIT_BYTES, noun: "pages", historyState: "ready", now: NOW });
    // Exactly at the cap: Home Assistant keeps it, so not over.
    const exact = at(WATCH_PAGES_LIMIT_BYTES);
    expect(exact).toMatchObject({ near: true, over: false });
    expect(exact.size).toBe("700 KB used of 700 KB. At the limit.");
    expect(exact.size).not.toContain(OVER_LIMIT_TEXT);
    // A few bytes under rounds down, so it does not read as the cap.
    const under = at(WATCH_PAGES_LIMIT_BYTES - 50);
    expect(under).toMatchObject({ near: true, over: false });
    expect(under.size).toBe("699.9 KB used of 700 KB. Close to the limit.");
    // A few bytes over (the verify run's 142 bytes) rounds up, so it reads as more than the cap.
    const past = at(WATCH_PAGES_LIMIT_BYTES + 142);
    expect(past).toMatchObject({ near: false, over: true });
    expect(past.size).toBe(`700.2 KB used of 700 KB. ${OVER_LIMIT_TEXT}`);
    const byte = at(WATCH_PAGES_LIMIT_BYTES + 1);
    expect(byte.size).toBe(`700.1 KB used of 700 KB. ${OVER_LIMIT_TEXT}`);
  });

  it("uses the same caps as the integration", () => {
    // 716,800 bytes, the watch's own pages budget (`WatchDefaultsBudgetRules`).
    expect(WATCH_PAGES_LIMIT_BYTES).toBe(700 * 1024);
    expect(WATCH_PAGES_LIMIT_BYTES).toBe(716_800);
    expect(WATCH_CONFIG_LIMIT_BYTES).toBe(256 * 1024);
  });

  it("leaves History out on an integration that keeps no earlier saves", () => {
    const text = foot(record(), "unsupported");
    expect(text).not.toContain(">History<");
  });
});

describe("the dialogs", () => {
  const entries: WatchConfigHistoryEntry[] = [
    { revision: 7, hash: null, updated_at: "2026-10-03T11:55:00Z", updated_by: "panel", size: 2_000 },
    { revision: 6, hash: null, updated_at: "2026-10-03T10:00:00Z", updated_by: "w1", size: 1_500 },
  ];
  const history = (r: WatchConfigRecord, dirty = false) => flat(renderConfigHistoryDialog({
    noun: "pages", record: r, entries, historyState: "ready", dirty, restoring: false,
    onRetry: noop, onRestore: noop, onClosed: noop, now: NOW,
  }));

  it("History lists the earlier saves with Restore, the current one marked", () => {
    const text = history(record());
    expect(text).toContain("History of the pages");
    // Each row leads with who saved it and when; the number is a tooltip.
    expect(text).toContain("<b>Saved here 5 min ago</b>");
    expect(text).toContain("<b>Saved from the watch 2 h ago</b>");
    expect(text).not.toContain("<b>Revision");
    expect(text).toContain(">Current</span>");
    expect(text).toContain(">Restore</button>");
    expect(text).not.toContain("Save or discard your edits first.</p>");
    expect(history(record(), true)).toContain("Save or discard your edits first.</p>");
    const phone = flat(renderConfigHistoryDialog({
      noun: "pages", record: record(), entries, historyState: "ready", dirty: false, restoring: false,
      onRetry: noop, onRestore: noop, onClosed: noop, device: "iphone", now: NOW,
    }));
    expect(phone).toContain("Saved from the iPhone");
    expect(phone).not.toContain("from the watch");
  });

  it("History offers the save before one a device could not read", () => {
    const text = history(record({ revision: 8, rejected_revision: 8 }));
    expect(text).toContain(`<li class=offer>`);
    expect(text).toContain("pe-btn pe-primary");
    expect(text).toContain(`${REJECTED_TEXT}. Restore the save before it.`);
    expect(history(record({ revision: 8, rejected_revision: 8, rejected_reason: "too large for the watch" })))
      .toContain("The watch could not use this save: too large for the watch. Restore the save before it.");
  });

  it("View as JSON shows the open document as JSON, read only, with Copy", () => {
    const document = { pages: [{ id: "A", name: "Home" }] };
    const text = flat(renderConfigRawDialog({ noun: "pages", document, revision: 7, dirty: true, copied: false, onCopy: noop, onClosed: noop }));
    expect(text).toContain(configRawText(document));
    expect(text).toContain("with your unsaved edits");
    expect(text).toContain(">Copy</button>");
    expect(text).toContain(">Pages as JSON</h3>");
    expect(text).not.toContain("<textarea");
  });

  it("the restore question names the save by its time, not its number", () => {
    expect(restoreQuestionTitle({ updated_at: "2026-10-03T09:00:00Z" }, NOW)).toBe("Put back the save from 3 h ago?");
    expect(restoreQuestionTitle({ updated_at: "2026-10-03T11:59:30Z" }, NOW)).toBe("Put back the save from just now?");
    expect(restoreQuestionTitle({ updated_at: null }, NOW)).toBe("Put back this earlier save?");
  });
});

describe("the sync pill", () => {
  const status = (r: WatchConfigRecord) => configFootStatus({ record: r, size: 1, limit: 10, noun: "pages", historyState: "ready", now: NOW });

  it("shows green, amber or red, and steps aside while there are unsaved changes", () => {
    expect(flat(renderConfigSyncPill(status(record()), false))).toContain(`class="tb-sync ok"`);
    expect(flat(renderConfigSyncPill(status(record({ delivered_revision: 6 })), false))).toContain(`class="tb-sync warn"`);
    const rejected = status(record({ revision: 8, delivered_revision: 7, rejected_revision: 8 }));
    expect(rejected.tone).toBe("err");
    expect(flat(renderConfigSyncPill(rejected, false))).toContain(`class="tb-sync err"`);
    // A device page's tab row keeps only what needs reading.
    expect(renderConfigSyncPill(status(record()), false, true)).toBe(nothing);
    expect(flat(renderConfigSyncPill(status(record({ delivered_revision: 6 })), false, true))).toContain(`class="tb-sync warn"`);
    expect(flat(renderConfigSyncPill(rejected, false, true))).toContain(`class="tb-sync err"`);
    // Unsaved edits: "Synced" would be about a copy that is about to change.
    expect(renderConfigSyncPill(status(record()), true)).toBe(nothing);
    expect(renderConfigSyncPill(status(record({ delivered_revision: 6 })), true)).toBe(nothing);
    // A save a device could not read still shows.
    expect(flat(renderConfigSyncPill(rejected, true))).toContain(`class="tb-sync err"`);
  });

  it("View as JSON is a row of the ··· menu", () => {
    expect(flat(renderViewJsonItem(noop))).toContain(`role="menuitem"`);
    expect(flat(renderViewJsonItem(noop))).toContain(`>${VIEW_JSON_LABEL}</button>`);
    expect(VIEW_JSON_LABEL).toBe("View as JSON");
  });
});

describe("the page editor", () => {
  const document = JSON.parse(readFileSync(join(__dirname, "fixtures-pages", "05-pages.json"), "utf8")) as WatchPagesDocument;
  const owner = {
    owner_watch_id: "foot-test-watch", device_name: "Apple Watch", device_kind: "watch", paired_iphone_name: null,
  } as unknown as OwnerSummary;

  /** The element's body with the fixture's first page open in the library,
   * previewed on the watch, as markup; with `hass`, Home Assistant is there
   * to edit through. */
  function body(hass?: Record<string, unknown>, tray?: "theme" | "background" | "title" | "more"): string {
    const Ctor = customElements.get("wa-page-editor") as unknown as new () => Record<string, unknown>;
    const el = new Ctor();
    if (hass !== undefined) el.hass = hass;
    if (tray !== undefined) el.pageTray = tray;
    el.owners = [owner];
    const id = (document.pages as { id: string }[])[0]!.id;
    const ref = { kind: "pages" as const, id };
    el.libraryItem = ref;
    el.openedItem = ref;
    el.watchId = owner.owner_watch_id;
    el.record = record({ document: document as unknown as Record<string, unknown> });
    forgetWatchPagesDraft(libraryDraftKey(ref));
    takeWatchPagesRecord(libraryDraftKey(ref), document, 7);
    el.selectedPageId = id;
    const draw = el.renderBody as (watches: readonly OwnerSummary[]) => unknown;
    return flat(draw.call(el, [owner]));
  }

  it("draws the page's own settings in the bar over the stage and the inspector, and none in the inspector, which says to click a tile", () => {
    // The page's fields ask for the focused one; Node has no document.
    vi.stubGlobal("document", { activeElement: null });
    vi.stubGlobal("HTMLElement", (globalThis as { HTMLElement?: unknown }).HTMLElement ?? class {});
    let shut: string;
    let more: string;
    let theme: string;
    try {
      shut = body({ states: {}, entities: {} });
      more = body({ states: {}, entities: {} }, "more");
      theme = body({ states: {}, entities: {} }, "theme");
    } finally {
      vi.unstubAllGlobals();
    }
    const canvas = shut.indexOf(`<div class="column canvas">`);
    const inspector = shut.indexOf(`<div class="column inspector card">`);
    expect(canvas).toBeGreaterThan(-1);
    expect(inspector).toBeGreaterThan(canvas);
    // Over both columns the page bar, then the stage, with no head (the
    // editor bar over both columns holds the page's name, devices and edit
    // buttons) and no page strip.
    const card = shut.slice(shut.indexOf(`<div class="pe-pbar-w">`), inspector);
    expect(shut.indexOf(`<div class="pe-pbar-w">`)).toBeLessThan(canvas);
    expect(card).not.toContain(`<div class="cv-head">`);
    expect(card).not.toContain("pe-pstrip");
    expect(card).not.toContain(`class="sec name-sec"`);
    const order = [`<div class="pe-pbar-w">`, "data-tray=look", "data-tray=theme", ">One screen</button>", ">Scrolls</button>", "<span>Tidy up</span>", "data-tray=more", `<div class="stage-area pe-stage-area">`].map((p) => card.indexOf(p));
    expect(order.every((i) => i > -1), String(order)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    // Shut, the bar holds no tray.
    expect(card).not.toContain(`id="pb-tray"`);
    expect(card).not.toContain("Delete page");
    // The inspector: no head, no page settings, the words to click a tile.
    const side = shut.slice(inspector);
    expect(side).not.toContain(`<div class="insp-head">`);
    expect(side).toContain(`<div class="pe-page-insp">`);
    expect(side).toContain("pe-pick");
    for (const gone of [`class="sec name-sec"`, "pe-page-row:", "studio-heading", "pe-start-add", "sw-line", "Delete page", "tile-list", "above the watch", "pe-page-card"]) {
      expect(side, gone).not.toContain(gone);
    }
    // More, open: the switcher's one line, then Delete page last, in the
    // page bar. A page of tiles has no card for its kind.
    const moreCard = more.slice(more.indexOf(`<div class="pe-pbar-w">`), more.indexOf(`<div class="column inspector card">`));
    const inMore = [`id="pb-tray" data-tray=more`, `<div class="sw-line"`, "Delete page", `<div class="stage-area pe-stage-area">`].map((p) => moreCard.indexOf(p));
    expect(inMore.every((i) => i > -1), String(inMore)).toBe(true);
    expect([...inMore].sort((x, y) => x - y)).toEqual(inMore);
    for (const gone of ["pb-kind", "On the watch", "Smart Page", "Auto page"]) expect(moreCard, gone).not.toContain(gone);
    // Theme, open: its own rows alone.
    const themeCard = theme.slice(theme.indexOf(`<div class="pe-pbar-w">`), theme.indexOf(`<div class="column inspector card">`));
    expect(themeCard).toMatch(/id="pb-tray" data-tray=theme[\s\S]*?class="ps-part" data-section=theme/);
    expect(themeCard).not.toContain("Delete page");
  });

  it("wears the complication editor's chrome, with no settings left under the watch", () => {
    const element = customElements.get("wa-page-editor") as unknown as { styles: unknown };
    const sheet = (s: unknown): string => (Array.isArray(s) ? s.map(sheet).join("\n") : String((s as { cssText?: string } | undefined)?.cssText ?? ""));
    const css = sheet(element.styles);
    for (const selector of [".wa-bar", ".layout {", ".card.lc", ".layer {", ".canvas-card", ".stage-tools", ".values-bar"]) {
      expect(css, selector).toContain(selector);
    }
    expect(css).not.toContain(".pe-stage-settings");
    const text = body();
    expect(text).toContain(`<div class="layout pe-layout`);
    expect(text).not.toContain("pe-stage-settings");
  });
});

describe("the toolbar's saved fact", () => {
  afterEach(() => { vi.useRealTimers(); });

  it("reads the stored copy's time", () => {
    expect(configSavedText(record(), NOW)).toBe("Saved 5 min ago");
    expect(configSavedText(record({ updated_at: "2026-10-03T11:59:30Z" }), NOW)).toBe("Saved just now");
    expect(configSavedText(record({ updated_at: null }), NOW)).toBe("Saved");
    expect(configSavedText(record({ revision: 0 }), NOW)).toBe("");
    expect(configSavedText(undefined, NOW)).toBe("");
    const span = flat(renderConfigSaved(record(), NOW));
    expect(span).toContain(`<span class="cf-saved"`);
    expect(span).toContain(">Saved 5 min ago</span>");
    expect(flat(renderConfigSaved(undefined, NOW))).toBe("");
  });

  it("draws its host again while shown and connected, and stops otherwise", () => {
    vi.useFakeTimers();
    const host = { addController: vi.fn(), requestUpdate: vi.fn(), removeController: vi.fn(), updateComplete: Promise.resolve(true) };
    const ticker = new SavedAgoTicker(host);
    expect(host.addController).toHaveBeenCalledWith(ticker);
    ticker.show(true);
    expect(ticker.running).toBe(false);
    ticker.hostConnected();
    expect(ticker.running).toBe(true);
    vi.advanceTimersByTime(SAVED_TICK_MS);
    expect(host.requestUpdate).toHaveBeenCalledTimes(1);
    expect(SAVED_TICK_MS).toBeLessThanOrEqual(60_000);
    ticker.show(false);
    expect(ticker.running).toBe(false);
    vi.advanceTimersByTime(SAVED_TICK_MS * 3);
    expect(host.requestUpdate).toHaveBeenCalledTimes(1);
    ticker.show(true);
    ticker.hostDisconnected();
    expect(ticker.running).toBe(false);
    // Back in the tree with the fact still shown: it runs again.
    ticker.hostConnected();
    expect(ticker.running).toBe(true);
    ticker.hostDisconnected();
  });
});

describe("the sticky top block", () => {
  const pagesDocument = JSON.parse(readFileSync(join(__dirname, "fixtures-pages", "05-pages.json"), "utf8")) as WatchPagesDocument;
  const menusDocument = JSON.parse(readFileSync(join(__dirname, "fixtures-menus", "01-defaults.json"), "utf8")) as MenusDocument;
  const fiveMinutesAgo = () => new Date(Date.now() - 5 * 60_000).toISOString();

  function styles(tag: "wa-page-editor" | "wa-status-pages-editor" | "wa-menu-editor"): string {
    const element = customElements.get(tag) as unknown as { styles: unknown };
    const sheet = (s: unknown): string => (Array.isArray(s) ? s.map(sheet).join("\n") : String((s as { cssText?: string } | undefined)?.cssText ?? ""));
    return sheet(element.styles);
  }

  /** The declarations of the first rule whose selector is exactly `selector`. */
  function rule(css: string, selector: string): string {
    const at = css.search(new RegExp(`(^|[}\\s])${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{`));
    if (at < 0) return "";
    const open = css.indexOf("{", at);
    return css.slice(open + 1, css.indexOf("}", open));
  }

  /** The whole element drawn with a stored copy open, as markup. With no
   * owners passed the body is the short "no watch" line, so the markup is
   * the top block and little else. */
  function drawn(tag: "wa-page-editor" | "wa-menu-editor", watchId: string, dirty: boolean): string {
    const Ctor = customElements.get(tag) as unknown as new () => Record<string, unknown>;
    const el = new Ctor();
    el.watchId = watchId;
    if (tag === "wa-page-editor") {
      // A library page, still loading: the body is the short Loading line.
      const ref = { kind: "pages" as const, id: watchId };
      el.libraryItem = ref;
      el.loading = true;
      el.record = record({ updated_at: fiveMinutesAgo() });
      forgetWatchPagesDraft(libraryDraftKey(ref));
      const { draft } = takeWatchPagesRecord(libraryDraftKey(ref), pagesDocument, 7);
      if (dirty) draft.apply({ ...pagesDocument, pages: [...(pagesDocument.pages as unknown[]), { id: "added", name: "Added" }] } as WatchPagesDocument);
    } else {
      el.record = record({ kind: "menus", updated_at: fiveMinutesAgo() });
      const { draft } = takeWatchMenusRecord(watchId, menusDocument, 7);
      if (dirty) draft.apply({ ...menusDocument, extraForTest: true });
    }
    return flat((el.render as () => unknown).call(el));
  }

  /** The sticky block's rule and the host's, which both editors keep. The
   * page editor has no foot bar, so no foot bar's layer to stand above. */
  function expectStickyBlock(tag: "wa-page-editor" | "wa-menu-editor"): void {
    const css = styles(tag);
    const block = rule(css, ".pe-top");
    expect(block).toMatch(/position:\s*sticky/);
    expect(block).toMatch(/top:\s*calc\(-1 \* var\(--cf-pad, 16px\)\)/);
    expect(block).toMatch(/z-index:\s*7/);
    expect(block).toMatch(/background:\s*var\(--wa-bg\)/);
    expect(block).toMatch(/margin:\s*calc\(-1 \* var\(--cf-pad, 16px\)\) calc\(-1 \* var\(--cf-pad, 16px\)\) 0/);
    expect(rule(css, ".cf-bar")).toBe("");
    expect(rule(css, ":host")).toMatch(/scroll-padding-top:\s*var\(--pe-top-h, 0px\)/);
  }

  it("wa-page-editor: draws its own top bar, the complication editor's, as the sticky block, edge to edge", () => {
    const text = drawn("wa-page-editor", "wa-page-editor-sticky", false);
    const top = text.indexOf(`<div class="pe-top">`);
    expect(top).toBe(text.search(/\S/));
    const bar = text.indexOf(`<div class="wa-bar `);
    expect(bar).toBeGreaterThan(top);
    // The old title line and toolbar are gone.
    expect(text).not.toContain("Watch pages</h2>");
    expect(text).not.toContain(`class="pe-tools"`);
    // The bar closes inside the block: the body comes after it.
    expect(text.indexOf(`class="pe-empty"`)).toBeGreaterThan(bar);
    expectStickyBlock("wa-page-editor");
  });

  it("wa-menu-editor: draws its own top bar, the complication editor's, as the sticky block, edge to edge", () => {
    const text = drawn("wa-menu-editor", "wa-menu-editor-sticky", false);
    const top = text.indexOf(`<div class="pe-top">`);
    expect(top).toBe(text.search(/\S/));
    const bar = text.indexOf(`<div class="wa-bar `);
    expect(bar).toBeGreaterThan(top);
    // The old title line and toolbar are gone.
    expect(text).not.toContain("Watch menus</h2>");
    expect(text).not.toContain(`class="pe-tools"`);
    expect(text).not.toContain(`class="pe-head"`);
    // The bar closes inside the block: the body comes after it.
    expect(text.indexOf(`class="pe-empty"`)).toBeGreaterThan(bar);
    // The sticky block's rule and the host's. The menu editor has no foot
    // bar, so no foot bar's layer to stand above.
    const css = styles("wa-menu-editor");
    const block = rule(css, ".pe-top");
    expect(block).toMatch(/position:\s*sticky/);
    expect(block).toMatch(/top:\s*calc\(-1 \* var\(--cf-pad, 16px\)\)/);
    expect(block).toMatch(/z-index:\s*7/);
    expect(block).toMatch(/background:\s*var\(--wa-bg\)/);
    expect(block).toMatch(/margin:\s*calc\(-1 \* var\(--cf-pad, 16px\)\) calc\(-1 \* var\(--cf-pad, 16px\)\) 0/);
    expect(rule(css, ".cf-bar")).toBe("");
    expect(rule(css, ":host")).toMatch(/scroll-padding-top:\s*var\(--pe-top-h, 0px\)/);
  });

  it("keeps every editor one screen tall beside the lists, each part scrolling in its own box", () => {
    for (const tag of ["wa-page-editor", "wa-status-pages-editor", "wa-menu-editor"] as const) {
      const css = styles(tag);
      // The page and status page editors have no lists beside the stage: two columns.
      const wide = tag === "wa-page-editor" ? "pe-wide" : tag === "wa-status-pages-editor" ? "sp-wide" : "cols-3";
      expect(rule(css, `.layout.pe-layout.${wide}`), tag).toMatch(/flex:\s*1 1 0;\s*min-height:\s*0;\s*overflow:\s*hidden/);
      expect(rule(css, `.pe-layout.${wide} > .column.inspector`), tag).toMatch(/overflow-y:\s*auto/);
      expect(rule(css, `.pe-layout.${wide} > .column.canvas`), tag).toMatch(/overflow-y:\s*auto/);
      // No column sticks under the top block any more: none needs to.
      expect(css, tag).not.toContain("--pe-under-top");
      // Stacked, the editor scrolls as one page again.
      expect(rule(css, ".layout.pe-layout.cols-1"), tag).toMatch(/overflow:\s*visible/);
    }
  });
});
