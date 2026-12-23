// What the page editor keeps between visits (one draft per watch, and the
// selection), how a record read from Home Assistant goes into it, what the
// panel's leave guards learn through `hook.ts`, and the words after a save.

import { beforeEach, describe, expect, it } from "vitest";

import { dropWatchPagesDrafts, registerWatchPagesDrafts, watchPagesDirty, watchPagesUnsent } from "../src/watch-pages/hook.js";
import { saveWatchPagesDraft } from "../src/watch-pages/draft.js";
import {
  anyWatchPagesDirty,
  dropAllWatchPages,
  forgetWatchPagesDraft,
  keepWatchPagesSelection,
  keptWatchPagesDraft,
  keptWatchPagesSelection,
  takeWatchPagesRecord,
} from "../src/watch-pages/kept.js";
import { flushPageEdits, pageEditsStuck } from "../src/watch-pages/editor-save.js";
import { setWatchPageName } from "../src/watch-pages/edit.js";
import type { WatchPagesDocument } from "../src/watch-pages/model.js";
import type { WatchPagesClash } from "../src/watch-pages/merge.js";
import { mergeNewsText, pageSaveWords, watchCommandError, watchPagesSaveNote } from "../src/watch-pages/save-note.js";

function doc(...names: string[]): WatchPagesDocument {
  return { schemaVersion: 1, pages: names.map((name, i) => ({ id: `P${i + 1}`, name, items: [] })) };
}

beforeEach(() => dropAllWatchPages());

describe("kept drafts", () => {
  it("makes a draft for a watch the first time a record is read", () => {
    const first = takeWatchPagesRecord("w1", doc("Home"), 3);
    expect(first.mergedIntoEdits).toBe(false);
    expect(first.draft.revision).toBe(3);
    expect(keptWatchPagesDraft("w1")).toBe(first.draft);
    expect(keptWatchPagesDraft("w2")).toBeUndefined();
  });

  it("keeps the same draft for the same revision, edits and all", () => {
    const { draft } = takeWatchPagesRecord("w1", doc("Home"), 3);
    draft.apply(setWatchPageName(draft.document, "P1", "Kitchen"));
    const again = takeWatchPagesRecord("w1", doc("Home"), 3);
    expect(again.draft).toBe(draft);
    expect(again.mergedIntoEdits).toBe(false);
    expect(draft.dirty).toBe(true);
  });

  it("rebases a dirty draft onto a newer record and says the edits were kept", () => {
    const { draft } = takeWatchPagesRecord("w1", doc("Home", "Lights"), 3);
    draft.apply(setWatchPageName(draft.document, "P1", "Kitchen"));
    const taken = takeWatchPagesRecord("w1", doc("Home", "All lights"), 4);
    expect(taken.draft).toBe(draft);
    expect(taken.mergedIntoEdits).toBe(true);
    expect(draft.revision).toBe(4);
    const names = (draft.document.pages as { name: string }[]).map((p) => p.name);
    expect(names).toEqual(["Kitchen", "All lights"]);
    // An undo keeps the other side's change.
    draft.undo();
    expect((draft.document.pages as { name: string }[]).map((p) => p.name)).toEqual(["Home", "All lights"]);
  });

  it("says nothing when a clean draft takes a newer record", () => {
    takeWatchPagesRecord("w1", doc("Home"), 3);
    const taken = takeWatchPagesRecord("w1", doc("Away"), 4);
    expect(taken.mergedIntoEdits).toBe(false);
    expect(taken.draft.dirty).toBe(false);
  });

  it("restarts a dirty draft on a record whose revision went back, so it can be saved again", () => {
    // The store started over: the draft is at revision 5, the iPhone then
    // uploads its first copy again as revision 1.
    const { draft } = takeWatchPagesRecord("w1", doc("Home", "Lights"), 5);
    draft.apply(setWatchPageName(draft.document, "P1", "Kitchen"));
    const version = draft.baseVersion;
    const taken = takeWatchPagesRecord("w1", doc("Home", "All lights"), 1);
    expect(taken.draft).toBe(draft);
    expect(taken.mergedIntoEdits).toBe(true);
    expect(draft.revision).toBe(1);
    expect(draft.baseVersion).toBe(version + 1);
    expect((draft.document.pages as { name: string }[]).map((p) => p.name)).toEqual(["Kitchen", "All lights"]);
    expect(draft.dirty).toBe(true);
    // The same record again is the same revision: nothing more happens.
    expect(takeWatchPagesRecord("w1", doc("Home", "All lights"), 1).mergedIntoEdits).toBe(false);
    expect(draft.baseVersion).toBe(version + 1);
  });

  it("leaves a kept draft alone while there is no record (revision 0)", () => {
    const { draft } = takeWatchPagesRecord("w1", doc("Home"), 4);
    draft.apply(setWatchPageName(draft.document, "P1", "Kitchen"));
    const taken = takeWatchPagesRecord("w1", doc(), 0);
    expect(taken.draft).toBe(draft);
    expect(draft.revision).toBe(4);
    expect(draft.dirty).toBe(true);
    expect(anyWatchPagesDirty()).toBe(true);
  });

  it("starts over when a clean draft meets an older revision, and keeps a dirty one", () => {
    const { draft } = takeWatchPagesRecord("w1", doc("Home"), 9);
    const restarted = takeWatchPagesRecord("w1", doc("New"), 1);
    expect(restarted.draft).not.toBe(draft);
    expect(restarted.draft.revision).toBe(1);
    restarted.draft.apply(setWatchPageName(restarted.draft.document, "P1", "Edited"));
    const kept = takeWatchPagesRecord("w1", doc("Other"), 1);
    expect(kept.draft).toBe(restarted.draft);
    const older = takeWatchPagesRecord("w1", doc("Older"), 0);
    expect(older.draft).toBe(restarted.draft);
    expect(older.draft.dirty).toBe(true);
  });

  it("knows when any watch holds edits, and forgets and drops", () => {
    const a = takeWatchPagesRecord("w1", doc("Home"), 1).draft;
    takeWatchPagesRecord("w2", doc("Home"), 1);
    expect(anyWatchPagesDirty()).toBe(false);
    a.apply(setWatchPageName(a.document, "P1", "Kitchen"));
    expect(anyWatchPagesDirty()).toBe(true);
    forgetWatchPagesDraft("w1");
    expect(keptWatchPagesDraft("w1")).toBeUndefined();
    expect(anyWatchPagesDirty()).toBe(false);
    keepWatchPagesSelection("w2", { pageId: "P1", tileId: "T" });
    expect(keptWatchPagesSelection("w2")).toEqual({ pageId: "P1", tileId: "T" });
    dropAllWatchPages();
    expect(keptWatchPagesDraft("w2")).toBeUndefined();
    expect(keptWatchPagesSelection("w2")).toEqual({});
  });
});

describe("the leave guard's probe", () => {
  it("asks the editor's chunk once it has said how", () => {
    let dropped = 0;
    let dirty = true;
    registerWatchPagesDrafts({ dirty: () => dirty, unsent: () => dirty, savesDone: () => undefined, drop: () => { dropped++; } });
    expect(watchPagesDirty()).toBe(true);
    dirty = false;
    expect(watchPagesDirty()).toBe(false);
    dropWatchPagesDrafts();
    expect(dropped).toBe(1);
  });

  it("reaches the kept drafts the way the editor registers them", () => {
    registerWatchPagesDrafts({ dirty: anyWatchPagesDirty, unsent: pageEditsStuck, savesDone: flushPageEdits, drop: dropAllWatchPages });
    const draft = takeWatchPagesRecord("w1", doc("Home"), 1).draft;
    draft.apply(setWatchPageName(draft.document, "P1", "Kitchen"));
    expect(watchPagesDirty()).toBe(true);
    dropWatchPagesDrafts();
    expect(watchPagesDirty()).toBe(false);
    expect(keptWatchPagesDraft("w1")).toBeUndefined();
  });
});

describe("a move away while a save is out", () => {
  const PAGE = "11111111-1111-4111-8111-111111111111";
  const valid = (): WatchPagesDocument => ({ schemaVersion: 1, pages: [{ id: PAGE, name: "Home", items: [] }] });

  function savingDraft(result: () => Promise<{ revision: number }>) {
    registerWatchPagesDrafts({ dirty: anyWatchPagesDirty, unsent: pageEditsStuck, savesDone: flushPageEdits, drop: dropAllWatchPages });
    const draft = takeWatchPagesRecord("w1", valid(), 1).draft;
    draft.apply(setWatchPageName(draft.document, PAGE, "Kitchen"));
    const running = saveWatchPagesDraft(draft, { save: result, fetch: async () => ({ revision: 1, document: doc("Home") }) });
    return { draft, running };
  }

  it("is not asked about edits on their way, and waits for them to land", async () => {
    const { draft } = savingDraft(async () => ({ revision: 2 }));
    expect(watchPagesDirty()).toBe(true);
    expect(watchPagesUnsent()).toBe(false);
    await flushPageEdits();
    expect(draft.dirty).toBe(false);
    expect(flushPageEdits()).toBeUndefined();
  });

  it("is asked as usual once the save has failed", async () => {
    savingDraft(async () => { throw { code: "unknown", message: "no" }; });
    await flushPageEdits();
    expect(flushPageEdits()).toBeUndefined();
    expect(watchPagesUnsent()).toBe(true);
  });

  it("has nothing to wait for with no save out, and asks about plain edits", () => {
    const draft = takeWatchPagesRecord("w1", doc("Home"), 1).draft;
    draft.apply(setWatchPageName(draft.document, "P1", "Kitchen"));
    expect(flushPageEdits()).toBeUndefined();
    expect(pageEditsStuck()).toBe(true);
  });
});

describe("the words after a save", () => {
  const base = { revision: 5, merged: false };

  it("says nothing after a plain save (the toolbar's Saved just now does), and says when the iPhone's changes were merged in", () => {
    expect(watchPagesSaveNote({ ...base, ok: true })).toBeUndefined();
    expect(watchPagesSaveNote({ ...base, ok: true, merged: true })?.text).toBe("Saved. Changes made somewhere else were merged in.");
  });

  it("names every way a save can fail in plain words", () => {
    expect(watchPagesSaveNote({ ...base, ok: false, code: "conflict" })?.text).toMatch(/kept changing somewhere else/);
    expect(watchPagesSaveNote({ ...base, ok: false, code: "no_record" })?.text).toBe(
      "Not saved. Home Assistant no longer holds pages for this watch.",
    );
    expect(watchPagesSaveNote({ ...base, ok: false, code: "unavailable" })?.kind).toBe("warn");
    expect(watchPagesSaveNote({ ...base, ok: false, code: "invalid", problems: ["Page 1 has no id."] })?.text)
      .toBe("Not saved. Something in the pages is not right: Page 1 has no id.");
    expect(watchPagesSaveNote({ ...base, ok: false, code: "invalid", message: "bad shape" })?.text)
      .toBe("Not saved. Home Assistant refused the pages: bad shape");
    expect(watchPagesSaveNote({ ...base, ok: false, code: "unknown", message: "socket closed" })?.text).toBe("Not saved: socket closed");
    expect(watchPagesSaveNote({ ...base, ok: false, code: "unknown" })?.text).toBe("Not saved.");
    expect(watchPagesSaveNote({ ...base, ok: false, code: "busy" })?.text).toMatch(/Already saving/);
  });

  it("says when the iPhone had saved the same changes, so nothing was sent", () => {
    expect(watchPagesSaveNote({ ...base, ok: true, merged: true, alreadySaved: true })?.text).toBe(
      "Nothing left to save. The same changes were already saved somewhere else.",
    );
  });

  it("never breaks a sentence with a dash", () => {
    const codes = ["conflict", "no_record", "invalid", "unavailable", "busy", "offline", "not_found", "other"];
    for (const code of codes) {
      const text = watchPagesSaveNote({ ...base, ok: false, code, message: "x" })?.text;
      expect(text).toBeDefined();
      expect(text).not.toMatch(/ - |–|—/);
    }
  });
});

describe("the words for a page that saves itself", () => {
  it("has a short word and a sentence for each state, with no dash", () => {
    const states = ["saved", "soon", "editing", "saving", "asking", "offline", "trouble", "refused"] as const;
    expect(states.map((state) => pageSaveWords(state).label)).toEqual([
      "Saved", "Saving…", "Not saved yet", "Saving…", "Not saved yet", "Not saved yet, no connection", "Not saved yet", "Not saved",
    ]);
    for (const state of states) expect(pageSaveWords(state).title).toMatch(/^[A-Z][^–—]*\.$/);
    expect(pageSaveWords("refused", "Not saved: too wide.").title).toBe("Not saved: too wide.");
    expect(states.filter((state) => pageSaveWords(state).tone === "ok")).toEqual(["saved"]);
  });

  const names: Record<string, string> = { T1: "Sofa lamp", T2: "Fan" };
  const nameOf = (id: string) => names[id] ?? "A tile";
  const clash = (tile: string | null, ...keys: string[]): WatchPagesClash => ({ page: "P1", tile, keys, theirs: {} }) as WatchPagesClash;
  const say = (clashes: WatchPagesClash[], kept: { tile: string; goneOn: "local" | "server" }[] = []) =>
    mergeNewsText({ clashes, kept: kept.map((k) => ({ page: "P1", ...k })) }, nameOf);

  it("names one tile, counts more, and says moved when only places met", () => {
    expect(say([])).toBeUndefined();
    expect(say([clash("T1", "gridCol", "gridRow")])).toBe("Sofa lamp was moved somewhere else too. Yours is kept.");
    expect(say([clash("T1", "gridCol"), clash("T2", "gridCol")])).toBe("2 tiles were moved somewhere else too. Yours are kept.");
    expect(say([clash("T1", "gridCol"), clash("T1", "customLabel")])).toBe("Sofa lamp was changed somewhere else too. Yours is kept.");
    expect(say([clash(null, "name")])).toBe("This page's settings were changed somewhere else too. Yours are kept.");
    expect(say([clash(null, "name"), clash("T2", "color")])).toBe("This page's settings and Fan were changed somewhere else too. Yours are kept.");
  });

  it("says why a tile taken off on one side is still there", () => {
    expect(say([], [{ tile: "T1", goneOn: "local" }])).toBe("Sofa lamp was changed somewhere else, so it is still here.");
    expect(say([], [{ tile: "T1", goneOn: "server" }, { tile: "T2", goneOn: "server" }])).toBe("2 tiles were taken off somewhere else. Your change keeps them.");
  });
});

describe("a refused command's words", () => {
  it("reads a code and a message at the top, as Home Assistant refuses", () => {
    expect(watchCommandError({ code: "conflict", message: "stored revision is 4" })).toEqual({ code: "conflict", message: "stored revision is 4" });
    expect(watchCommandError(Object.assign(new Error("boom"), { code: "invalid" }))).toEqual({ code: "invalid", message: "boom" });
  });

  it("digs into a dropped connection's nested result, whose code is a number", () => {
    const lost = { type: "result", success: false, error: { code: 3, message: "Connection lost" } };
    expect(watchCommandError(lost)).toEqual({ message: "Connection lost" });
    expect(watchCommandError({ error: { code: "unavailable" } })).toEqual({ code: "unavailable", message: "unavailable" });
  });

  it("says there is no connection when nothing names the fault", () => {
    expect(watchCommandError({}).message).toBe("No connection to Home Assistant.");
    expect(watchCommandError(undefined).message).toBe("No connection to Home Assistant.");
    expect(watchCommandError({ error: { code: 3 } }).message).toBe("No connection to Home Assistant.");
    expect(watchCommandError("socket closed")).toEqual({ message: "socket closed" });
  });
});
