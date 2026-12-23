// The page editor saves every change (`editor-save.ts`): the element is stood
// up on a page of the stand-in home (`library-editor-home.ts`) with the clock
// in the test's hands. Checked: what is sent and when, the words in the bar
// without a connection, typing, the speakers question, Save now, the ways out,
// two people on one page, and Put the page back.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { OwnerSummary } from "../src/ha-api.js";
import { libraryDraftKey } from "../src/library/item-mode.js";
import { newMenuSections } from "../src/watch-menus/all-menus-model.js";
import { type MenusDocument, addWatchMenuOverride, removeWatchMenuOverride, watchMenuOverrideIds, watchMenusDefaults } from "../src/watch-menus/model.js";
import { type TileQuickMenuSet, quickMenuEdits } from "../src/watch-menus/tile-quick-menu.js";
import { AUTOSAVE_AFTER, AUTOSAVE_AGAIN, AUTOSAVE_LOOK } from "../src/watch-pages/autosave.js";
import type { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { setWatchPageName } from "../src/watch-pages/edit.js";
import { type EditorSaves, LEAVE_WAITS, flushPageEdits, forgetSpeakerAsks, pageEditsStuck } from "../src/watch-pages/editor-save.js";
import { dropAllWatchPages, keptWatchPagesDraft } from "../src/watch-pages/kept.js";
import type { JsonObject, WatchPagesDocument } from "../src/watch-pages/model.js";
import { type CopyForm, copyRefusal } from "../src/watch-pages/make-copy.js";
import "../src/watch-pages/page-editor.js";
import type { WatchPagesNote } from "../src/watch-pages/save-note.js";
import { connectLibrary, libraryHome } from "./library-editor-home.js";

const U = (n: number) => `1AB0E000-0000-4000-8000-${n.toString(16).toUpperCase().padStart(12, "0")}`;
const PAGE = U(1), LAMP = U(101), FAN = U(102), SPEAK = U(103);
/** Another menu each time: the panel keeps the menus it read. */
let MENU = U(900), menusMade = 900;
const tile = (id: string, entityId: string, row: number): JsonObject => ({ id, entityId, gridCol: 0, gridRow: row, colSpan: 6, rowSpan: 3 });
const HALL: JsonObject = { id: PAGE, name: "Hall", items: [tile(LAMP, "light.lamp", 0), tile(FAN, "fan.fan", 3)] };

/** `document` with `keys` set on one tile. */
function withTileKeys(document: WatchPagesDocument, id: string, keys: JsonObject): WatchPagesDocument {
  const pages = (document.pages as JsonObject[]).map((page) => ({ ...page, items: (page.items as JsonObject[]).map((t) => (t.id === id ? { ...t, ...keys } : t)) }));
  return { ...document, pages } as WatchPagesDocument;
}

/** Let every answer that is ready land. */
const land = () => vi.advanceTimersByTimeAsync(0);
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

let made = 0;

async function open(page: JsonObject = HALL) {
  const watch = `es-w-${++made}`;
  const ha = libraryHome({ [`${watch}/pages`]: { schemaVersion: 1, pages: [structuredClone(page)] } }, {
    menus: { [MENU]: { name: "Entity menu", kind: "entity", owners: [], sections: newMenuSections("entity", watchMenusDefaults()) as JsonObject } },
  });
  const connection = ha.hass.connection as unknown as { connected: boolean; sendMessagePromise: (msg: JsonObject) => Promise<unknown> };
  connection.connected = true;
  // What the next item saves are refused with, in turn.
  const refusals: unknown[] = [];
  // How many of the next saves land with their answer lost on the way.
  const lost = { answers: 0 };
  const answer = connection.sendMessagePromise;
  connection.sendMessagePromise = (msg) => {
    if ((msg.type as string).endsWith("library/item/save") && refusals.length > 0) return Promise.reject(refusals.shift());
    if ((msg.type as string).endsWith("library/item/save") && lost.answers > 0) {
      lost.answers--;
      connection.connected = false;
      return answer(msg).then(() => Promise.reject({ type: "result", success: false, error: { code: 3, message: "Connection lost" } }));
    }
    return answer(msg);
  };
  const Ctor = customElements.get("wa-page-editor") as unknown as new () => Record<string, unknown>;
  const el = new Ctor();
  const ref = { kind: "pages" as const, id: PAGE };
  Object.assign(el, {
    hass: ha.hass, libraryItem: ref, openedItem: ref, watchId: watch,
    owners: [{ owner_watch_id: watch, device_name: "Jesse's Watch", device_kind: "watch", app_version: "3.0.0", screen_size: null } as unknown as OwnerSummary],
    renderRoot: { activeElement: null, querySelector: () => null },
    leaveTile: () => undefined, endScrub: () => undefined, pollIfWaiting: () => undefined,
  });
  Object.defineProperty(el, "updateComplete", { value: Promise.resolve(true) });
  const key = libraryDraftKey(ref);
  await (el.load as (key: string) => Promise<void>).call(el, key);
  await connectLibrary(el);
  await land();
  const saves = el.saves as EditorSaves;
  saves.follow();
  const draft = (): WatchPagesDraft => keptWatchPagesDraft(key)!;
  const sent = () => ha.of("library/item/save").filter((m) => m.kind === "pages");
  const change = (id: string, keys: JsonObject, options?: { coalesce?: string }) =>
    draft().apply(withTileKeys(draft().document, id, keys), options as never);
  const tileNow = (document: unknown, id: string) => (((document as WatchPagesDocument).pages as JsonObject[])[0]!.items as JsonObject[]).find((t) => t.id === id)!;
  /** A save from somewhere else, over the same item. Not counted as sent. */
  const elsewhere = async (fn: (document: WatchPagesDocument) => WatchPagesDocument) => {
    const entry = ha.summary().pages[PAGE]!;
    const document = fn({ schemaVersion: 1, pages: [structuredClone(entry.item)] } as WatchPagesDocument);
    await answer({ type: "wrist_assistant/library/item/save", kind: "pages", item_id: PAGE, base_revision: entry.revision!, document } as never);
    ha.sent.pop();
  };
  const note = () => el.note as WatchPagesNote | undefined;
  return { ha, el, key, saves, draft, sent, change, tileNow, elsewhere, note, connection, refusals, lost, watch };
}

/** The line is back, as `onReconnect` hears it. */
async function reconnect(e: Awaited<ReturnType<typeof open>>): Promise<void> {
  e.connection.connected = true;
  void (e.el.load as (key: string, quiet: boolean) => Promise<void>).call(e.el, e.key, true);
  e.saves.wake();
  await land();
  await pass(AUTOSAVE_AFTER);
}

/** The focus is in a text field, as while the person types. */
function type(el: Record<string, unknown>, on: boolean): void {
  el.renderRoot = { activeElement: on ? { tagName: "INPUT", type: "text" } : null, querySelector: () => null };
}

beforeEach(() => {
  vi.useFakeTimers();
  MENU = U(++menusMade);
  dropAllWatchPages();
  forgetSpeakerAsks();
});

afterEach(async () => {
  dropAllWatchPages();
  quickMenuEdits.discard();
  await vi.runOnlyPendingTimersAsync();
  vi.useRealTimers();
});

describe("every change of a page is saved", () => {
  it("goes out once, a second after the last change, over the revision that was read", async () => {
    const e = await open();
    expect(e.saves.words.label).toBe("Saved");
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER / 2);
    e.change(FAN, { customLabel: "Fan" });
    await pass(AUTOSAVE_AFTER - 1);
    expect(e.sent()).toHaveLength(0);
    expect(e.saves.words.label).toBe("Saving…");
    await pass(1);
    expect(e.sent()).toHaveLength(1);
    expect(e.sent()[0]!.base_revision).toBe(1);
    expect(e.tileNow(e.sent()[0]!.document, LAMP).customLabel).toBe("Lamp");
    expect(e.tileNow(e.sent()[0]!.document, FAN).customLabel).toBe("Fan");
    expect(e.saves.words.label).toBe("Saved");
    expect(e.draft().dirty).toBe(false);
    expect((e.el.record as { revision: number }).revision).toBe(2);
    // Nobody pressed anything, so nothing is said but the bar's own word.
    expect(e.note()).toBeUndefined();
  });

  it("keeps undo over a save: the undo is a change like any other, and is saved", async () => {
    const e = await open();
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    e.change(FAN, { customLabel: "Fan" });
    await pass(AUTOSAVE_AFTER);
    expect(e.sent()).toHaveLength(2);
    (e.el.undo as () => void).call(e.el);
    (e.el.undo as () => void).call(e.el);
    await pass(AUTOSAVE_AFTER);
    expect(e.sent()).toHaveLength(3);
    expect(e.tileNow(e.sent()[2]!.document, LAMP)).not.toHaveProperty("customLabel");
    expect(e.draft().canUndo).toBe(false);
    (e.el.redo as () => void).call(e.el);
    await pass(AUTOSAVE_AFTER);
    expect(e.tileNow(e.sent()[3]!.document, LAMP).customLabel).toBe("Lamp");
  });

  it("waits for the end of typing, and one run of typing is one save and one undo step", async () => {
    const e = await open();
    type(e.el, true);
    for (const customLabel of ["L", "La", "Lam", "Lamp"]) {
      e.change(LAMP, { customLabel }, { coalesce: "label" });
      await pass(AUTOSAVE_AFTER * 2);
    }
    expect(e.sent()).toHaveLength(0);
    expect(e.saves.words.label).toBe("Not saved yet");
    e.draft().endCoalesce();
    type(e.el, false);
    await pass(AUTOSAVE_LOOK);
    expect(e.sent()).toHaveLength(1);
    expect(e.tileNow(e.sent()[0]!.document, LAMP).customLabel).toBe("Lamp");
    e.draft().undo();
    expect(e.tileNow(e.draft().document, LAMP)).not.toHaveProperty("customLabel");
  });

  it("waits while a tile is dragged", async () => {
    const e = await open();
    e.change(LAMP, { customLabel: "Lamp" });
    e.el.gesture = { kind: "move" };
    await pass(AUTOSAVE_AFTER * 3);
    expect(e.sent()).toHaveLength(0);
    e.el.gesture = undefined;
    await pass(AUTOSAVE_LOOK);
    expect(e.sent()).toHaveLength(1);
  });
});

describe("a save that does not land", () => {
  it("says there is no connection, keeps the edits, and sends them by itself when it is back", async () => {
    const e = await open();
    e.connection.connected = false;
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    expect(e.saves.words).toMatchObject({ label: "Not saved yet, no connection", tone: "warn" });
    expect(e.sent()).toHaveLength(0);
    e.change(FAN, { customLabel: "Fan" });
    expect(e.saves.words.label).toBe("Not saved yet, no connection");
    e.connection.connected = true;
    e.saves.wake();
    await land();
    expect(e.sent()).toHaveLength(1);
    expect(e.tileNow(e.sent()[0]!.document, FAN).customLabel).toBe("Fan");
    expect(e.saves.words.label).toBe("Saved");
  });

  it("does the same for a connection lost under the save, with no wake", async () => {
    const e = await open();
    e.refusals.push(3);
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    expect(e.saves.words.label).toBe("Not saved yet, no connection");
    await pass(AUTOSAVE_AGAIN[0]!);
    expect(e.sent()).toHaveLength(1);
    expect(e.draft().dirty).toBe(false);
  });

  it("says what Home Assistant refused, and does not send it again until the next change", async () => {
    const e = await open();
    e.refusals.push({ code: "invalid", message: "a tile is too wide" });
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER * 60);
    expect(e.sent()).toHaveLength(0);
    expect(e.saves.words).toMatchObject({ label: "Not saved", tone: "err" });
    expect(e.saves.words.title).toContain("a tile is too wide");
    expect(e.note()).toMatchObject({ kind: "err" });
    expect(pageEditsStuck()).toBe(true);
    e.change(LAMP, { customLabel: "L" });
    await pass(AUTOSAVE_AFTER);
    expect(e.sent()).toHaveLength(1);
    // The refusal is over, and its note with it.
    expect(e.note()).toBeUndefined();
    expect(pageEditsStuck()).toBe(false);
  });
});

describe("a page somebody else has too", () => {
  const refuse = { code: "unauthorized", message: "not a device paired to this user" };

  it("says so when it opens, and offers a copy", async () => {
    const e = await open();
    const send = e.connection.sendMessagePromise;
    e.connection.sendMessagePromise = async (msg) => {
      const reply = await send(msg);
      return (msg.type as string).endsWith("library/item") ? { ...(reply as object), editable: false } : reply;
    };
    dropAllWatchPages();
    await (e.el.load as (key: string) => Promise<void>).call(e.el, e.key);
    expect(e.note()).toMatchObject({ kind: "warn", text: "Other people have this page too, so only an administrator can change it. Make a copy for your own watch.", action: { label: "Make a copy" } });
    expect(e.el.canCopyPage).toBe(true);
    e.el.selectedPageId = PAGE;
    e.note()!.action!.run();
    // It stays on theirs, so the one device here may have the copy.
    const form = { ...(e.el.copyForm as CopyForm), owners: [e.watch] };
    expect(copyRefusal(form, [{ ownerId: e.watch } as never])).toBeUndefined();
  });

  it("a change is refused in plain words, which go when it is undone", async () => {
    const e = await open();
    e.refusals.push(refuse);
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    expect(e.note()).toMatchObject({ kind: "err", text: "Not saved. Other people have this page too, so only an administrator can change it. Make a copy for your own watch.", action: { label: "Make a copy" } });
    e.draft().undo();
    expect(e.saves.words.label).toBe("Saved");
    expect(e.note()).toBeUndefined();
  });
});

describe("a save that landed with its answer lost", () => {
  const stored = (e: Awaited<ReturnType<typeof open>>) => ({ schemaVersion: 1, pages: [e.ha.summary().pages[PAGE]!.item] });
  const without = (document: WatchPagesDocument, id: string): WatchPagesDocument =>
    ({ ...document, pages: (document.pages as JsonObject[]).map((page) => ({ ...page, items: (page.items as JsonObject[]).filter((t) => t.id !== id) })) }) as WatchPagesDocument;

  it("an undo made meanwhile stays, and is saved", async () => {
    const e = await open();
    e.lost.answers = 1;
    e.draft().apply(without(e.draft().document, LAMP));
    await pass(AUTOSAVE_AFTER);
    expect(e.tileNow(stored(e), LAMP)).toBeUndefined();
    e.draft().undo();
    // Only Home Assistant knows whether it holds the delete.
    expect(e.saves.words.label).toBe("Not saved yet, no connection");
    await reconnect(e);
    expect(e.tileNow(e.draft().document, LAMP)).toBeDefined();
    expect(e.tileNow(stored(e), LAMP)).toBeDefined();
    expect(e.draft().canRedo).toBe(true);
    expect(e.saves.words.label).toBe("Saved");
    expect(e.note()).toBeUndefined();
  });

  it("is no change by somebody else, and undo still goes back to the start", async () => {
    const e = await open();
    e.lost.answers = 1;
    e.change(LAMP, { color: "#ff0000" });
    await pass(AUTOSAVE_AFTER);
    e.change(LAMP, { color: "#0000ff" });
    await reconnect(e);
    expect(e.note()).toBeUndefined();
    expect(e.tileNow(stored(e), LAMP).color).toBe("#0000ff");
    e.draft().undo();
    e.draft().undo();
    expect(e.tileNow(e.draft().document, LAMP)).not.toHaveProperty("color");
    e.draft().redo();
    e.draft().redo();
    e.saves.putBack();
    expect(e.tileNow(e.draft().document, LAMP)).not.toHaveProperty("color");
  });

  it("with somebody's change on top, takes only that change in", async () => {
    const e = await open();
    e.lost.answers = 1;
    e.draft().apply(without(e.draft().document, LAMP));
    await pass(AUTOSAVE_AFTER);
    await e.elsewhere((d) => withTileKeys(d, FAN, { customLabel: "Theirs" }));
    e.draft().undo();
    await reconnect(e);
    expect(e.tileNow(stored(e), LAMP)).toBeDefined();
    expect(e.tileNow(stored(e), FAN).customLabel).toBe("Theirs");
  });

  it("that did not land after all is sent again, and one undone needs nothing", async () => {
    const e = await open();
    e.refusals.push(3);
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    e.draft().undo();
    expect(e.draft().dirty).toBe(true);
    await (e.el.load as (key: string, quiet: boolean) => Promise<void>).call(e.el, e.key, true);
    expect(e.draft().dirty).toBe(false);
    expect(e.saves.words.label).toBe("Saved");
    expect(e.sent()).toHaveLength(0);
  });

  it("read back before its answer came, by a page opened again, leaves the undo alone", async () => {
    const e = await open();
    let answer!: () => void;
    const send = e.connection.sendMessagePromise;
    e.connection.sendMessagePromise = async (msg) => {
      const reply = await send(msg);
      if ((msg.type as string).endsWith("library/item/save")) await new Promise<void>((go) => { answer = go; });
      return reply;
    };
    e.draft().apply(without(e.draft().document, LAMP));
    await pass(AUTOSAVE_AFTER);
    e.draft().undo();
    await (e.el.load as (key: string) => Promise<void>).call(e.el, e.key);
    expect(e.tileNow(e.draft().document, LAMP)).toBeDefined();
    e.connection.sendMessagePromise = send;
    answer();
    await pass(AUTOSAVE_AFTER);
    expect(e.tileNow(stored(e), LAMP)).toBeDefined();
  });
});

describe("the speakers question", () => {
  const speaks: JsonObject = { ...HALL, items: [...(HALL.items as JsonObject[]), { ...tile(SPEAK, "speak_message.voice_hub", 6) }] };
  const noSpeakers = { speakMessageOutputMode: "configuredSpeakers" };

  it("comes once for a page, and Save Anyway saves", async () => {
    const e = await open(speaks);
    e.change(SPEAK, noSpeakers);
    await pass(AUTOSAVE_AFTER);
    expect(e.el.saveAsk).toBe(true);
    expect(e.saves.state).toBe("asking");
    expect(e.sent()).toHaveLength(0);
    e.saves.answered(true);
    await land();
    expect(e.el.saveAsk).toBe(false);
    expect(e.sent()).toHaveLength(1);
    e.change(SPEAK, { customLabel: "Say" });
    await pass(AUTOSAVE_AFTER);
    expect(e.el.saveAsk).toBe(false);
    expect(e.sent()).toHaveLength(2);
  });

  it("closed without a yes, it leaves the edit for the next change, and does not come again", async () => {
    const e = await open(speaks);
    e.change(SPEAK, noSpeakers);
    await pass(AUTOSAVE_AFTER);
    e.saves.answered(false);
    await pass(AUTOSAVE_AFTER * 5);
    expect(e.sent()).toHaveLength(0);
    expect(e.saves.words.label).toBe("Not saved yet");
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    expect(e.el.saveAsk).toBe(false);
    expect(e.sent()).toHaveLength(1);
  });

  it("does not come while that tile is picked, where its speakers are set next", async () => {
    const e = await open(speaks);
    e.el.selectedTileId = SPEAK;
    e.change(SPEAK, noSpeakers);
    await pass(AUTOSAVE_AFTER * 3);
    expect(e.el.saveAsk).not.toBe(true);
    expect(e.saves.state).toBe("editing");
    e.change(SPEAK, { speakMessageTargetSpeakerIds: ["media_player.kitchen"] });
    await pass(AUTOSAVE_AFTER);
    expect(e.el.saveAsk).not.toBe(true);
    expect(e.sent()).toHaveLength(1);
  });

  it("comes before a way out, which goes on after the yes", async () => {
    const e = await open(speaks);
    e.change(SPEAK, noSpeakers);
    const gone = vi.fn();
    e.saves.go(gone);
    expect(e.el.saveAsk).toBe(true);
    expect(gone).not.toHaveBeenCalled();
    e.saves.answered(true);
    await land();
    expect(e.sent()).toHaveLength(1);
    expect(gone).toHaveBeenCalledOnce();
  });
});

describe("Save now and the ways out", () => {
  it("⌘S sends at once, a name still being typed too", async () => {
    const e = await open();
    e.el.renaming = { pageId: PAGE, value: "Hallway" };
    type(e.el, true);
    const result = await (e.el.save as () => Promise<{ ok: boolean }>).call(e.el);
    expect(result).toMatchObject({ ok: true });
    expect((e.sent()[0]!.document as { pages: JsonObject[] }).pages[0]!.name).toBe("Hallway");
    // Nothing left: nothing goes.
    expect(await (e.el.save as () => Promise<unknown>).call(e.el)).toBeUndefined();
    expect(e.sent()).toHaveLength(1);
  });

  it("a name still being typed is not called saved, and goes with every way out", async () => {
    const e = await open();
    Object.defineProperty(e.el, "isConnected", { value: true, configurable: true });
    e.saves.follow();
    const name = () => (e.sent().at(-1)?.document as { pages: JsonObject[] } | undefined)?.pages[0]!.name;
    e.el.renaming = { pageId: PAGE, value: "Hall" };
    expect(e.saves.words.label).toBe("Saved");
    e.el.renaming = { pageId: PAGE, value: "Movie" };
    expect(e.saves.words.label).toBe("Not saved yet");
    // The tab goes to the background, or is about to close.
    expect(flushPageEdits()).toBeDefined();
    await land();
    expect(name()).toBe("Movie");
    e.el.renaming = { pageId: PAGE, value: "Movie night" };
    e.saves.detach();
    await pass(AUTOSAVE_AFTER);
    expect(name()).toBe("Movie night");
  });

  it("All pages waits for the last save", async () => {
    const e = await open();
    const back = vi.fn(() => expect(e.draft().dirty).toBe(false));
    e.el.onBack = back;
    e.change(LAMP, { customLabel: "Lamp" });
    (e.el.leave as () => void).call(e.el);
    expect(back).not.toHaveBeenCalled();
    await land();
    expect(e.sent()).toHaveLength(1);
    expect(back).toHaveBeenCalledOnce();
    // With nothing to save it goes at once.
    (e.el.leave as () => void).call(e.el);
    expect(back).toHaveBeenCalledTimes(2);
  });

  it("does not wait for a save that cannot land, and does not send a refused page again", async () => {
    const e = await open();
    e.connection.connected = false;
    e.change(LAMP, { customLabel: "Lamp" });
    expect(flushPageEdits()).toBeUndefined();
    e.connection.connected = true;
    await pass(AUTOSAVE_AFTER);
    expect(e.sent()).toHaveLength(1);
    e.refusals.push({ code: "not_found", message: "no such item" });
    e.change(LAMP, { customLabel: "Lam" });
    await pass(AUTOSAVE_AFTER);
    const gone = vi.fn();
    e.saves.go(gone);
    expect(gone).toHaveBeenCalledOnce();
    expect(pageEditsStuck()).toBe(true);
    await land();
    expect(e.sent()).toHaveLength(1);
    // One more change is worth a try.
    e.change(LAMP, { customLabel: "La" });
    expect(flushPageEdits()).toBeDefined();
    await land();
    expect(e.sent()).toHaveLength(2);
  });

  it("does not wait forever for one that never ends", async () => {
    const e = await open();
    e.connection.sendMessagePromise = () => new Promise(() => undefined);
    e.change(LAMP, { customLabel: "Lamp" });
    const gone = vi.fn();
    e.saves.go(gone);
    await pass(LEAVE_WAITS - 1);
    expect(gone).not.toHaveBeenCalled();
    await pass(1);
    expect(gone).toHaveBeenCalledOnce();
  });

  it("goes on saving after the element is gone, and the panel has nothing to ask", async () => {
    const e = await open();
    type(e.el, true);
    e.change(LAMP, { customLabel: "Lamp" }, { coalesce: "label" });
    await pass(AUTOSAVE_AFTER);
    expect(e.sent()).toHaveLength(0);
    e.saves.detach();
    expect(pageEditsStuck()).toBe(false);
    await pass(AUTOSAVE_LOOK);
    expect(e.sent()).toHaveLength(1);
    expect(flushPageEdits()).toBeUndefined();
  });

  it("never sends a draft that was dropped, as after a delete", async () => {
    const e = await open();
    e.change(LAMP, { customLabel: "Lamp" });
    dropAllWatchPages();
    await pass(AUTOSAVE_AFTER * 5);
    expect(e.sent()).toHaveLength(0);
  });
});

describe("two people on one page", () => {
  it("merges both, and offers theirs for what both changed", async () => {
    const e = await open();
    await e.elsewhere((d) => withTileKeys(setWatchPageName(d, PAGE, "Hallway"), LAMP, { customLabel: "Theirs" }));
    e.change(LAMP, { customLabel: "Mine" });
    await pass(AUTOSAVE_AFTER);
    const document = e.sent().at(-1)!.document as WatchPagesDocument;
    expect((document.pages as JsonObject[])[0]!.name).toBe("Hallway");
    expect(e.tileNow(document, LAMP).customLabel).toBe("Mine");
    expect(e.note()).toMatchObject({ kind: "warn", text: "Mine was changed somewhere else too. Yours is kept.", action: { label: "Use theirs" } });
    e.note()!.action!.run();
    expect(e.tileNow(e.draft().document, LAMP).customLabel).toBe("Theirs");
    expect(e.note()).toMatchObject({ text: "Theirs is used now.", action: { label: "Undo" } });
    await pass(AUTOSAVE_AFTER);
    expect(e.tileNow(e.sent().at(-1)!.document, LAMP).customLabel).toBe("Theirs");
    // And back, as any edit.
    e.draft().undo();
    expect(e.tileNow(e.draft().document, LAMP).customLabel).toBe("Mine");
  });

  it("says in few words that something else came in", async () => {
    const e = await open();
    await e.elsewhere((d) => withTileKeys(d, FAN, { customLabel: "Fan" }));
    e.change(LAMP, { customLabel: "Mine" });
    await pass(AUTOSAVE_AFTER);
    expect(e.note()).toMatchObject({ kind: "ok", text: "Saved. Changes made somewhere else were merged in." });
    expect(e.note()).not.toHaveProperty("action");
  });
});

describe("Put the page back", () => {
  it("goes back over every save since the page was opened, as one step, and saves that", async () => {
    const e = await open();
    expect(e.draft().canPutBack).toBe(false);
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    e.change(FAN, { customLabel: "Fan" });
    await pass(AUTOSAVE_AFTER);
    expect(e.draft().canPutBack).toBe(true);
    e.saves.putBack();
    expect(e.tileNow(e.draft().document, LAMP)).not.toHaveProperty("customLabel");
    expect(e.tileNow(e.draft().document, FAN)).not.toHaveProperty("customLabel");
    await pass(AUTOSAVE_AFTER);
    expect(e.sent()).toHaveLength(3);
    // The note stays over its own save, with its Undo.
    expect(e.note()).toMatchObject({ text: "Back to how it was when you opened it.", action: { label: "Undo" } });
    e.note()!.action!.run();
    expect(e.tileNow(e.draft().document, FAN).customLabel).toBe("Fan");
    expect(e.tileNow(e.draft().document, LAMP).customLabel).toBe("Lamp");
    await pass(AUTOSAVE_AFTER);
    expect(e.sent()).toHaveLength(4);
  });
});

describe("the tile card's Quick menu", () => {
  const set = (owners: string[]): TileQuickMenuSet => ({ menuId: MENU, name: "Entity menu", owners });
  const own = (d: MenusDocument, entityId: string): MenusDocument => addWatchMenuOverride(d, entityId);
  const menuSaves = (e: Awaited<ReturnType<typeof open>>) => e.ha.of("library/item/save").filter((m) => m.kind === "menus");

  it("is saved by itself too, and an edit made during its save goes after it", async () => {
    const e = await open();
    Object.defineProperty(e.el, "isConnected", { value: true, configurable: true });
    e.saves.follow();
    quickMenuEdits.follow(e.ha.hass, MENU, undefined, (text) => { throw new Error(text); });
    await land();
    const sets = [set([e.watch])];
    const edit = (entityId: string) => quickMenuEdits.editEvery(sets, sets[0]!, entityId, (d) => own(d, entityId));
    expect(edit("light.lamp")).toBe(true);
    expect(e.saves.words.label).toBe("Saving…");
    vi.advanceTimersByTime(AUTOSAVE_AFTER);
    expect(menuSaves(e)).toHaveLength(1);
    // Its save is out now.
    expect(quickMenuEdits.saving).toBe(true);
    expect(edit("fan.fan")).toBe(true);
    await pass(AUTOSAVE_AFTER);
    expect(menuSaves(e)).toHaveLength(2);
    expect(watchMenuOverrideIds(menuSaves(e)[1]!.document as MenusDocument).sort()).toEqual(["fan.fan", "light.lamp"]);
    expect(quickMenuEdits.dirty).toBe(false);
    expect(e.saves.words.label).toBe("Saved");
    e.saves.detach();
  });

  /** The editor with the menu read, and the light given a menu of its own. */
  async function ready() {
    const e = await open();
    Object.defineProperty(e.el, "isConnected", { value: true, configurable: true });
    e.saves.follow();
    quickMenuEdits.follow(e.ha.hass, MENU, undefined, (text) => { throw new Error(text); });
    await land();
    const sets = [set([e.watch])];
    const edit = (change: (d: MenusDocument) => MenusDocument, coalesce?: string) =>
      quickMenuEdits.editEvery(sets, sets[0]!, "light.lamp", change, false, coalesce);
    const stored = () => watchMenuOverrideIds(menuSaves(e).at(-1)!.document as MenusDocument);
    return { e, edit, stored };
  }

  it("is taken back by Undo among the page's own steps, also once it is saved", async () => {
    const { e, edit, stored } = await ready();
    edit((d) => own(d, "light.lamp"));
    await pass(AUTOSAVE_AFTER);
    e.change(LAMP, { customLabel: "Lamp" });
    edit((d) => removeWatchMenuOverride(d, "light.lamp"));
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual([]);
    e.draft().undo();
    expect(e.tileNow(e.draft().document, LAMP).customLabel).toBe("Lamp");
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual(["light.lamp"]);
    e.draft().undo();
    expect(e.tileNow(e.draft().document, LAMP)).not.toHaveProperty("customLabel");
    e.draft().undo();
    expect(e.draft().canUndo).toBe(false);
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual([]);
    e.draft().redo();
    e.draft().redo();
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual(["light.lamp"]);
    expect(e.tileNow(e.draft().document, LAMP).customLabel).toBe("Lamp");
    e.draft().redo();
    expect(e.draft().canRedo).toBe(false);
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual([]);
    e.saves.detach();
  });

  it("goes back with Put the page back, and one undo brings both again", async () => {
    const { e, edit, stored } = await ready();
    edit((d) => own(d, "light.lamp"));
    await pass(AUTOSAVE_AFTER);
    expect(e.draft().canPutBack).toBe(true);
    e.change(LAMP, { customLabel: "Lamp" });
    await pass(AUTOSAVE_AFTER);
    e.saves.putBack();
    expect(e.draft().canPutBack).toBe(false);
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual([]);
    expect(e.tileNow(e.draft().document, LAMP)).not.toHaveProperty("customLabel");
    e.draft().undo();
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual(["light.lamp"]);
    expect(e.tileNow(e.draft().document, LAMP).customLabel).toBe("Lamp");
    e.draft().redo();
    await pass(AUTOSAVE_AFTER);
    expect(stored()).toEqual([]);
    expect(e.tileNow(e.draft().document, LAMP)).not.toHaveProperty("customLabel");
    e.saves.detach();
  });

  it("made for a device that had none, it is taken back in the menu that was made", async () => {
    const { e, stored } = await ready();
    const none = [{ menuId: undefined, name: "The app's own menu", owners: [e.watch] }];
    quickMenuEdits.editEvery(none, none[0]!, "fan.fan", (d) => own(d, "fan.fan"));
    await pass(AUTOSAVE_AFTER);
    expect(e.ha.of("library/menus/create")).toHaveLength(1);
    e.draft().undo();
    await pass(AUTOSAVE_AFTER);
    expect(menuSaves(e)).toHaveLength(1);
    expect(stored()).not.toContain("fan.fan");
    e.saves.detach();
  });

  it("undone before it is sent, it sends nothing; typing is one step", async () => {
    const { e, edit } = await ready();
    edit((d) => own(d, "light.lamp"), "a");
    edit((d) => own(own(d, "light.lamp"), "light.lamp"), "a");
    e.draft().undo();
    expect(e.draft().canUndo).toBe(false);
    expect(quickMenuEdits.dirty).toBe(false);
    await pass(AUTOSAVE_AFTER * 2);
    expect(menuSaves(e)).toHaveLength(0);
    e.saves.detach();
  });
});
