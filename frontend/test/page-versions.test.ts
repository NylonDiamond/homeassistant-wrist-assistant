// Earlier versions of a page: the words on a card, and the dialog from the
// list to a page that went back and came back again with Undo.

import { afterEach, describe, expect, it, vi } from "vitest";

import { dismissLater, laterToast, undoLater } from "../src/delete-later.js";
import type { HassLike } from "../src/ha-api.js";
import { keepsPageVersions, notePageVersions } from "../src/library/client.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import type { LibraryStore } from "../src/library/store.js";
import { forgetWatchPagesDraft, keptWatchPagesDraft, takeWatchPagesRecord } from "../src/watch-pages/kept.js";
import type { WatchPage, WatchPagesDocument } from "../src/watch-pages/model.js";
import { PAGE_VERSIONS_WORDS, PageVersionsDialog, versionBeforeText, versionByText } from "../src/watch-pages/page-versions.js";
import { flat } from "./library-tab-fake.js";

const plain = (s: string) => s.replace(/\s+/g, " ");
const seconds = (y: number, m: number, d: number, h: number, min: number) => new Date(y, m - 1, d, h, min).getTime() / 1000;

describe("a version's words", () => {
  const now = new Date(2026, 11, 23, 18, 0).getTime();
  const before = (until: number) => plain(versionBeforeText(until, now, "en-US"));
  it("say the day and the time it was changed", () => {
    expect(before(seconds(2026, 12, 23, 16, 10))).toBe("Before today, 4:10 PM");
    expect(before(seconds(2026, 12, 23, 0, 0))).toBe("Before today, 12:00 AM");
    expect(before(seconds(2026, 12, 22, 23, 59))).toBe("Before yesterday, 11:59 PM");
    expect(before(seconds(2026, 12, 21, 16, 10))).toBe("Before Dec 21, 4:10 PM");
    expect(before(seconds(2025, 12, 21, 16, 10))).toBe("Before Dec 21, 2025, 4:10 PM");
  });
  it("say where", () => {
    expect(versionByText("Alex's iPhone")).toBe("Changed on Alex's iPhone");
    expect(versionByText(null)).toBe("Changed in Home Assistant");
  });
});

it("an older Home Assistant keeps none", () => {
  notePageVersions(undefined);
  expect(keepsPageVersions()).toBe(false);
  notePageVersions(["page_versions"]);
  expect(keepsPageVersions()).toBe(true);
  notePageVersions([]);
  expect(keepsPageVersions()).toBe(false);
});

const page = (name: string): WatchPage => ({ id: "P", name, items: [] }) as unknown as WatchPage;
const KEY = libraryDraftKey({ kind: "pages", id: "K" });
const settle = () => new Promise((r) => setTimeout(r, 0));

function click(v: unknown, cls: string, nth = 0): void {
  const found: (() => void)[] = [];
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x === null || typeof x !== "object") return;
    if ("_$litDirective$" in x) {
      // `repeat(items, key, template)`.
      const [items, , draw] = (x as unknown as { values: [unknown[], unknown, (i: unknown) => unknown] }).values;
      return items.forEach((i) => walk(draw(i)));
    }
    if (!("strings" in x)) return;
    const r = x as unknown as { strings: readonly string[]; values: unknown[] };
    r.values.forEach((value, i) => {
      const lead = r.strings.slice(0, i + 1).join("");
      const tag = lead.slice(lead.lastIndexOf("<"));
      if (tag.includes(cls) && tag.endsWith("@click=")) found.push(value as () => void);
      walk(value);
    });
  };
  walk(v);
  found[nth]!();
}

function stand(refuse?: { code: string; text: string }) {
  const pages: Record<string, WatchPage> = { a: page("Yesterday"), b: page("Monday") };
  let now = page("Now");
  let revision = 4;
  const asked: string[] = [];
  const hass = { connection: { sendMessagePromise: async (msg: Record<string, unknown>) => {
    asked.push(String(msg.type).split("/").pop()!);
    if (msg.type === "wrist_assistant/library/page/versions") return { versions: [{ id: "a", until: 200, by: null }, { id: "b", until: 100, by: "Alex's iPhone" }] };
    const held = pages[msg.version_id as string];
    if (held === undefined) throw { code: "not_found", message: "no such version" };
    return { page: held };
  } } } as unknown as HassLike;
  const store = { restorePage: async (_id: string, version: string) => {
    if (refuse !== undefined) return { ok: false, ...refuse };
    pages[`before-${version}`] = now;
    now = pages[version]!;
    return { ok: true, reply: { revision: ++revision, page: now, undo: `before-${version}` } };
  } } as unknown as LibraryStore;
  const back: string[] = [];
  const dialog = new PageVersionsDialog({ addController: () => {}, removeController: () => {}, requestUpdate: () => {}, updateComplete: Promise.resolve(true) }, () => ({
    hass, store, picture: () => ({}) as never,
    wentBack: (_id, document, rev) => back.push(`${(document.pages as WatchPage[])[0]!.name} ${rev}`),
  }));
  return { dialog, asked, back, pages };
}

describe("the dialog", () => {
  afterEach(() => { dismissLater(); forgetWatchPagesDraft(KEY); vi.restoreAllMocks(); });

  it("goes back to a version, and Undo takes that back", async () => {
    const s = stand();
    takeWatchPagesRecord(KEY, { schemaVersion: 1, pages: [page("Now")] } as unknown as WatchPagesDocument, 4);
    await s.dialog.openPage({ id: "K", name: "Now", kind: "watch" });
    expect(s.asked).toEqual(["versions", "version", "version"]);
    click(s.dialog.render(), "pv-card", 1);
    expect(flat(s.dialog.render())).toContain("Changed on Alex's iPhone");
    click(s.dialog.render(), "pv-use");
    await settle();
    expect(s.dialog.open).toBe(false);
    expect(s.back).toEqual(["Monday 5"]);
    const draft = keptWatchPagesDraft(KEY)!;
    expect([(draft.document.pages as WatchPage[])[0]!.name, draft.revision, draft.undoDepth, draft.dirty]).toEqual(["Monday", 5, 0, false]);
    expect(laterToast()).toMatchObject({ text: PAGE_VERSIONS_WORDS.back, undo: true });
    undoLater();
    await settle();
    expect(s.back).toEqual(["Monday 5", "Now 6"]);
  });

  it("keeps what was changed while Undo was on its way", async () => {
    const s = stand();
    takeWatchPagesRecord(KEY, { schemaVersion: 1, pages: [page("Now")] } as unknown as WatchPagesDocument, 4);
    await s.dialog.openPage({ id: "K", name: "Now", kind: "watch" });
    click(s.dialog.render(), "pv-card", 1);
    click(s.dialog.render(), "pv-use");
    await settle();
    undoLater();
    const held = keptWatchPagesDraft(KEY)!.document;
    keptWatchPagesDraft(KEY)!.apply({ ...held, pages: [{ ...(held.pages as WatchPage[])[0]!, backgroundColor: "#112233" }] } as WatchPagesDocument);
    await settle();
    const draft = keptWatchPagesDraft(KEY)!;
    expect((draft.document.pages as WatchPage[])[0]).toMatchObject({ name: "Now", backgroundColor: "#112233" });
    expect([draft.revision, draft.dirty, draft.undoDepth]).toEqual([6, true, 1]);
  });

  it("says why when it cannot, and stays open", async () => {
    const s = stand({ code: "not_found", text: "no" });
    await s.dialog.openPage({ id: "K", name: "Now", kind: "iphone" });
    click(s.dialog.render(), "pv-card");
    click(s.dialog.render(), "pv-use");
    await settle();
    expect(flat(s.dialog.render())).toContain(PAGE_VERSIONS_WORDS.gone);
    expect(s.dialog.open).toBe(true);
    expect(laterToast()).toBeUndefined();
  });

  it("drops what comes in after it closed", async () => {
    const s = stand();
    const opening = s.dialog.openPage({ id: "K", name: "Now", kind: "watch" });
    s.dialog.close();
    await opening;
    expect(s.dialog.open).toBe(false);
    expect(s.asked).toEqual(["versions"]);
  });
});
