// Watch settings as the Watch app's Settings page, under the row that owns
// the watch: no tabs of its own, the row's watch followed on every draw, each
// watch's unsaved edits kept while another is shown or the page is left, the
// bar's Discard and Save (⌘S included), and pairing, which moves the page and
// the panel's shared watch to the new watch without asking.
//
// No DOM: the controller is driven over a stand-in Home Assistant and its
// template read by flattening it.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { HassLike, OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import { PairWatchCard } from "../src/watch-pair-view.js";
import { WatchSettings } from "../src/watch-settings-view.js";
import { SETTINGS_GROUPS } from "../src/watch-settings-nav.js";
import { type CatalogSetting, catalogSettings, watchBehaviorDefaults } from "../src/watch-settings.js";
import { SETTINGS_MOVED_TEXT, anyWatchSettingsDirty, dropWatchSettingsDrafts, keptSettingsDraft } from "../src/watch-settings-draft.js";
import { pairedDateText } from "../src/watch-this-device.js";

interface Tpl {
  strings: readonly string[];
  values: unknown[];
}

const isTpl = (node: unknown): node is Tpl => typeof node === "object" && node !== null && "strings" in node && "values" in node;

function flatten(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol") return "";
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flatten(node.values[i]) : "")).join("");
  if (typeof node === "function" || typeof node === "object") return "";
  return String(node);
}

const owner = (id: string, name: string): OwnerSummary => ({
  owner_watch_id: id,
  device_name: name,
  device_kind: "watch",
  paired_iphone_name: null,
  app_version: "3.1.0",
  screen_size: null,
  complication_count: 0,
  token: 1,
  is_orphan: false,
} as OwnerSummary);

const behavior = (revision: number, extra: Record<string, unknown> = {}): WatchConfigRecord => ({
  kind: "behavior", revision, hash: "h", updated_at: null, updated_by: "panel",
  delivered_revision: revision, delivered_at: null, document: { ...watchBehaviorDefaults(), ...extra },
});

const setting = (key: string): CatalogSetting => {
  const s = catalogSettings().find((x) => x.key === key);
  if (s === undefined) throw new Error(`no setting ${key}`);
  return s;
};

/** Answers a settings read with the watch's behavior record (the
 * notification style is refused as an older integration does, so its cards
 * stay out), a save over the revision held, a code lookup with the new watch
 * (`lookup` adds to what it finds), and a confirm with it paired, refused
 * when it lacks a key `confirmWants` names. A QR offer answers with a link,
 * and its state is whatever `offerState` holds. */
function fakeHass(newWatch: string, opts: {
  /** Signed in as a user who is not an administrator. */
  notAdmin?: boolean;
  pickUser?: boolean;
  boundUser?: string;
  lookup?: Record<string, unknown>;
  confirmWants?: "replace" | "allow_remote";
  offerState?: { state: string; device_name?: string; user_id?: string };
} = {}) {
  const sent: Record<string, unknown>[] = [];
  const store = new Map<string, WatchConfigRecord>();
  const subscriptions: { callback: (event: unknown) => void; msg: Record<string, unknown>; open: boolean }[] = [];
  const hass = {
    user: { id: "root", is_admin: opts.notAdmin !== true, name: "Jesse" },
    states: {},
    connection: {
      async sendMessagePromise(msg: Record<string, unknown>): Promise<unknown> {
        sent.push(msg);
        const type = String(msg.type);
        const id = String(msg.owner_watch_id);
        if (type.endsWith("watch_config/get")) {
          if (msg.kind !== "behavior") throw Object.assign(new Error("unknown kind"), { code: "invalid" });
          return structuredClone(store.get(id) ?? behavior(1));
        }
        if (type.endsWith("watch_config/save")) {
          const held = store.get(id) ?? behavior(1);
          if (msg.base_revision !== held.revision) throw Object.assign(new Error(`stored revision is ${held.revision}`), { code: "conflict" });
          const next = { ...held, revision: held.revision + 1, document: msg.document as Record<string, unknown> };
          store.set(id, next);
          return { revision: next.revision };
        }
        if (type.endsWith("/lookup")) {
          // Only an integration whose confirm takes a user sends `bound_user_id`.
          const bound = opts.pickUser ? { bound_user_id: opts.boundUser ?? null } : {};
          return { found: true, watch_id: newWatch, device_name: "New Watch", expires_in: 300, already_paired: false, paired_by_other_user: false, ...bound, ...opts.lookup };
        }
        if (type === "config/auth/list") {
          // Home Assistant's own rule: administrators only.
          if (opts.notAdmin === true) throw Object.assign(new Error("Unauthorized"), { code: "unauthorized" });
          return [
            { id: "sup", name: "Supervisor", is_active: true, system_generated: true, group_ids: ["system-admin"] },
            { id: "chen", name: "Chen", is_active: true, system_generated: false, group_ids: ["system-users"] },
            { id: "root", name: "Jesse", is_active: true, system_generated: false, is_owner: true, group_ids: ["system-admin"] },
          ];
        }
        if (type.endsWith("/confirm")) {
          const wants = opts.confirmWants;
          if (wants !== undefined && msg[wants] !== true) {
            throw Object.assign(new Error(`${wants} required`), { code: wants === "replace" ? "needs_replace" : "needs_allow_remote" });
          }
          return { ok: true, watch_id: newWatch, device_name: "New Watch", result: "new" };
        }
        if (type.endsWith("/pair/offer")) {
          return { offer_id: "off1", url: "wristassistant://pair#v=1&i=abc&t=TOKEN&u=http%3A%2F%2F192.168.1.4%3A8123", expires_in: 300 };
        }
        if (type.endsWith("/pair/offer_status")) return opts.offerState ?? { state: "open" };
        if (type.endsWith("/pair/offer_cancel")) return null;
        if (type.endsWith("/client_certificate/status")) {
          return { present: false, fingerprint: null, updated_at: null, revision: 0, source: null };
        }
        throw Object.assign(new Error("unknown"), { code: "unknown_command" });
      },
      async subscribeMessage(callback: (event: unknown) => void, msg: Record<string, unknown>) {
        const entry = { callback, msg, open: true };
        subscriptions.push(entry);
        return async () => { entry.open = false; };
      },
    },
  } as unknown as HassLike;
  return { hass, sent, store, subscriptions };
}

/** The page shows one group at a time: every group's page it lists, in the
 * side panel's order, or the one page when it has no side panel. */
function everyGroup(inside: { group: string }, draw: () => string): string {
  const pages = SETTINGS_GROUPS.map((g) => {
    inside.group = g.id;
    const page = draw();
    return page.includes(`aria-label=${g.title} settings>`) ? page : "";
  }).join("");
  return pages === "" ? draw() : pages;
}

interface Inside {
  group: string;
  loading: boolean;
  ownerId?: string;
  edits: ReadonlyMap<string, unknown>;
  note?: { kind: string; text: string };
  confirm?: { label: string; run: () => void };
  pairCard: PairInside;
  edit(setting: CatalogSetting, value: unknown): void;
  askDiscard(): void;
}

/** The Settings page's "Pair a device" card (`watch-pair-view.ts`). */
interface PairInside {
  pair: {
    code: string; found?: Record<string, unknown>; users?: readonly { id: string; label: string }[]; userId?: string; done?: string;
    error?: string; asked?: { replace?: boolean; remote?: boolean };
  };
  offer: { usersRead: boolean; users?: readonly { id: string; label: string }[]; userId?: string; open?: { id: string; url: string }; expired?: boolean; done?: string; error?: string };
  setMode(mode: "code" | "qr"): void;
  setPairCode(raw: string): string;
  pickPairUser(userId: string): void;
  tickPair(box: "replace" | "remote", on: boolean): void;
  lookUpPair(): Promise<void>;
  confirmPair(): Promise<void>;
  pickOfferUser(userId: string): void;
  setOfferReplace(on: boolean): void;
  showOffer(): Promise<void>;
  pollOffer(): Promise<void>;
  polling: boolean;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("Watch settings as a page under the Watch app row", () => {
  const realWindow = (globalThis as { window?: unknown }).window;
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = { setTimeout: () => 1, clearTimeout: () => undefined };
  });
  afterEach(() => {
    (globalThis as { window?: unknown }).window = realWindow;
    dropWatchSettingsDrafts();
  });

  const WATCHES = [owner("w1", "Jesse's Watch"), owner("w2", "Chen's Watch")];
  const wrap = setting("wrapPages");

  async function page(current = "w2", list: readonly OwnerSummary[] = WATCHES, hassOpts: Parameters<typeof fakeHass>[1] = {}, phones = false) {
    const ha = fakeHass("w3", hassOpts);
    let owners: OwnerSummary[] = [...list];
    let refreshes = 0;
    const paired: string[] = [];
    const host = {
      addController: () => undefined,
      removeController: () => undefined,
      requestUpdate: () => undefined,
      updateComplete: Promise.resolve(true),
      renderRoot: { querySelector: () => null },
    };
    const ws = new WatchSettings(
      host as unknown as ConstructorParameters<typeof WatchSettings>[0],
      async () => { refreshes++; return owners; },
      undefined,
      (id) => { paired.push(id); },
    );
    const inside = ws as unknown as Inside;
    const show = async (id: string | undefined) => {
      ws.show(ha.hass, owners, id, phones);
      await vi.waitFor(() => expect(inside.loading).toBe(false));
    };
    await show(current);
    return {
      ws, inside, ha, paired, show,
      refreshes: () => refreshes,
      text: () => everyGroup(inside, () => flatten(ws.render(ha.hass, owners))),
      bar: () => flatten(ws.renderBar()),
      addWatch(o: OwnerSummary) { owners = [...owners, o]; },
    };
  }

  it("draws a page with its bar and no watch tabs, on the watch it is handed", async () => {
    const { ws, inside, text } = await page("w2");
    const shown = text();
    expect(shown).toContain(`<div class="ws-page">`);
    expect(shown).toContain(`role="toolbar" aria-label=Watch settings>`);
    expect(shown).toContain(`<span class="ws-title">Watch settings</span>`);
    expect(shown).not.toContain("ws-tabs");
    expect(shown).not.toContain("<dialog");
    // Who saved and when in plain words; the revision only in the tooltip.
    expect(shown).toContain("Chen's Watch · Saved ");
    expect(shown).not.toContain("Chen's Watch · revision");
    expect(shown).toContain("Settings revision 1.");
    expect(shown).toContain(`<div class="ws-split">`);
    expect(shown).toContain(`<nav class="ws-nav" aria-label="Settings groups">`);
    expect(inside.ownerId).toBe("w2");
    expect(ws.shown).toBe(true);
  });

  it("says the settings come from the main house on a home that is not it, and keeps the pairing card", async () => {
    const elsewhere = [owner("w1", "Jesse's Watch"), { ...owner("w2", "Chen's Watch"), main_house: false }];
    const { text, bar } = await page("w2", elsewhere);
    const shown = text();
    expect(shown).toContain("This watch takes its settings from its main home. Change them there.");
    expect(shown).toContain(`<div class="ws-cols one">`);
    expect(shown).not.toContain("ws-nav");
    // A bound attribute flattens without its quotes.
    expect(shown).not.toContain("data-sec=ws-connection");
    expect(shown).not.toContain(`data-sec="ws-notification-style"`);
    expect(shown).toContain(`data-sec="ws-pair"`);
    expect(bar()).toContain("Watch settings");

    // The other watch, whose main house this is, gets the editors.
    const main = await page("w1", elsewhere);
    expect(main.text()).not.toContain("takes its settings from its main home");
    expect(main.text()).toContain("data-sec=ws-connection");
  });

  describe("Pairing and security on a paired watch's page", () => {
    const certReads = (sent: Record<string, unknown>[]) => sent.filter((m) => String(m.type).endsWith("/client_certificate/status"));
    const CHENS = [
      owner("w1", "Jesse's Watch"),
      { ...owner("w2", "Chen's Watch"), user_id: "chen", app_build: "7", last_provision: "2026-10-07T12:00:00Z", last_seen_seconds: 600 } as OwnerSummary,
    ];
    const pairing = (opened: Awaited<ReturnType<typeof page>>) => {
      opened.inside.group = "pairing";
      return flatten(opened.ws.render(opened.ha.hass, CHENS));
    };

    it("shows This watch in place of Pair a device, with what the panel knows of the watch", async () => {
      const opened = await page("w2", CHENS);
      const shown = pairing(opened);
      expect(shown).toContain(`data-sec="ws-device"`);
      expect(shown).toContain("<h4>This watch</h4>");
      expect(shown).not.toContain(`data-sec="ws-pair"`);
      expect(shown).not.toContain("Type the code");
      expect(shown).not.toContain("Show a QR code");
      // The date in the browser's own words ("7 Oct 2026" in en-GB).
      expect(shown).toContain(`<span>Paired</span>`);
      expect(shown).toContain(`>${pairedDateText("2026-10-07T12:00:00Z")}</div>`);
      expect(shown).toMatch(/<span>App<\/span>\s*<div class="readout-v"[^>]*>3\.1\.0 \(7\)</);
      expect(shown).toMatch(/<span>Last reached Home Assistant<\/span>\s*<div class="readout-v"[^>]*>10 min ago</);
      // Chen has no person entity here, so the administrator's list names him.
      expect(shown).toMatch(/<span>Owner<\/span>\s*<div class="readout-v"[^>]*>Chen</);
      expect(shown).toContain("If this watch stops connecting, open Settings on the watch and choose Pair again.");
    });

    it("keeps the certificate, its For fixed to the watch's owner, not a menu of people", async () => {
      const opened = await page("w2", CHENS);
      await vi.waitFor(() => expect(certReads(opened.ha.sent).at(-1)?.user_id).toBe("chen"));
      const shown = pairing(opened);
      expect(shown).toContain(`data-sec="ws-cert"`);
      expect(shown).toMatch(/<span>For<\/span>\s*<div class="readout-v ws-cert-for">Chen</);
      expect(shown).toContain("It goes to the watch and phone paired for them.");
      expect(shown).not.toContain("Jesse (you) · Admin");
      expect(shown).not.toContain("<select");
    });

    it("follows the row to a watch with no known owner, and the menu of people comes back", async () => {
      const opened = await page("w2", CHENS);
      await vi.waitFor(() => expect(certReads(opened.ha.sent).at(-1)?.user_id).toBe("chen"));
      await opened.show("w1");
      // The administrator's own certificate again, read with no user named.
      await vi.waitFor(() => expect(certReads(opened.ha.sent).at(-1)).toEqual({ type: "wrist_assistant/client_certificate/status" }));
      const shown = pairing(opened);
      expect(shown).toContain("Jesse (you) · Admin");
      expect(shown).toContain("<select");
      expect(shown).toMatch(/<span>Owner<\/span>\s*<div class="readout-v"[^>]*>No one yet</);
      // No date known: no Paired row.
      expect(shown).not.toContain("<span>Paired</span>");
    });

    it("names the owner as the person at the card, with (you), from the person entity", async () => {
      const mine = [{ ...owner("w1", "Jesse's Watch"), user_id: "root" } as OwnerSummary];
      const opened = await page("w1", mine);
      (opened.ha.hass as { states: Record<string, unknown> }).states = {
        "person.jesse": { entity_id: "person.jesse", state: "home", attributes: { user_id: "root", friendly_name: "Jesse S" } },
      };
      await opened.show("w1");
      opened.inside.group = "pairing";
      const shown = flatten(opened.ws.render(opened.ha.hass, mine));
      expect(shown).toMatch(/<span>For<\/span>\s*<div class="readout-v ws-cert-for">Jesse S \(you\)</);
      expect(shown).toMatch(/<span>Owner<\/span>\s*<div class="readout-v"[^>]*>Jesse S</);
      expect(certReads(opened.ha.sent).every((m) => !("user_id" in m))).toBe(true);
    });

    it("keeps the person at the card for someone who is not an administrator, on another person's watch", async () => {
      const opened = await page("w2", CHENS, { notAdmin: true });
      await settle();
      expect(certReads(opened.ha.sent).every((m) => !("user_id" in m))).toBe(true);
      expect(pairing(opened)).not.toContain("ws-cert-for");
    });
  });

  describe("on an iPhone, with phone pages", () => {
    const PHONE = { ...owner("p1", "Jesse's iPhone"), device_kind: "iphone", phone_pages: true } as OwnerSummary;
    const DEVICES = [...WATCHES, PHONE];

    it("is iPhone settings, with only the settings the catalog marks for the iPhone and no empty card", async () => {
      const { inside, text, bar } = await page("p1", DEVICES, {}, true);
      expect(inside.ownerId).toBe("p1");
      const shown = text();
      expect(shown).toContain(`<span class="ws-title">iPhone settings</span>`);
      expect(shown).toContain(`role="toolbar" aria-label=iPhone settings>`);
      expect(shown).toContain("Jesse's iPhone · Saved ");
      expect(bar()).toContain("iPhone settings");
      for (const key of ["serverMode", "longPressDuration", "pageTransitionStyle", "wrapPages", "cameraStreamMode"]) {
        expect(shown, key).toContain(`data-key=${key}`);
      }
      for (const key of ["deltaTimeout", "handGestureAction", "sliderCrownSensitivity", "bottomEdgePageSwipeSensitivity", "motionGestureActionsJSON"]) {
        expect(shown, key).not.toContain(`data-key=${key}`);
      }
      // Connection holds Where to connect for the iPhone; the Motion card
      // holds nothing for it.
      expect(shown).toContain("data-sec=ws-connection");
      expect(shown).toContain("data-sec=ws-gestures");
      expect(shown).not.toContain("data-sec=ws-motion");
      // The iPhone's own page says what it knows of the iPhone, not how to
      // pair another device.
      expect(shown).toContain(`data-sec="ws-device"`);
      expect(shown).toContain("<h4>This iPhone</h4>");
      expect(shown).toContain("choose Pair Again.");
      expect(shown).not.toContain(`data-sec="ws-pair"`);
    });

    it("never reads a notification style for the phone, so none of its cards show", async () => {
      const { ha, text } = await page("p1", DEVICES, {}, true);
      const kinds = ha.sent.filter((m) => String(m.type).endsWith("watch_config/get")).map((m) => [m.owner_watch_id, m.kind]);
      expect(kinds).toEqual([["p1", "behavior"]]);
      expect(text()).not.toContain("ws-notification-style");
    });

    it("saves the phone's own record", async () => {
      const { ws, inside, ha } = await page("p1", DEVICES, {}, true);
      inside.edit(setting("wrapPages"), true);
      ws.saveFromKey();
      await vi.waitFor(() => expect(ha.store.get("p1")?.revision).toBe(2));
      expect(ha.store.has("w1")).toBe(false);
      expect(ha.store.has("w2")).toBe(false);
    });

    it("is Watch settings again on a watch", async () => {
      const { show, text } = await page("p1", DEVICES, {}, true);
      await show("w1");
      const shown = text();
      expect(shown).toContain(`<span class="ws-title">Watch settings</span>`);
      expect(shown).toContain("data-key=serverMode");
      expect(shown).toContain("data-sec=ws-motion");
    });

    it("shows a watch, never the phone, without phone pages", async () => {
      const { inside, text } = await page("p1", DEVICES);
      expect(inside.ownerId).toBe("w1");
      expect(text()).toContain(`<span class="ws-title">Watch settings</span>`);
    });
  });

  describe("a save made somewhere else", () => {
    /** Another writer saves the watch's settings: the store moves on and the
     * live line says so. */
    function savedElsewhere(ha: ReturnType<typeof fakeHass>, id: string, extra: Record<string, unknown>) {
      const held = ha.store.get(id) ?? behavior(1);
      ha.store.set(id, behavior(held.revision + 1, extra));
      for (const sub of ha.subscriptions) {
        if (sub.open && sub.msg.owner_watch_id === id) sub.callback({ kind: "behavior", revision: held.revision + 1 });
      }
    }

    it("follows the watch on the page over the live line, and lets go when the page goes", async () => {
      const { ws, ha } = await page("w2");
      const live = ha.subscriptions.filter((sub) => sub.open);
      expect(live.map((sub) => sub.msg)).toEqual([{ type: "wrist_assistant/watch_config/subscribe", owner_watch_id: "w2" }]);
      ws.leave();
      expect(ha.subscriptions.some((sub) => sub.open)).toBe(false);
    });

    it("is shown at once when the form holds no edits", async () => {
      const { ha, text } = await page("w2");
      expect(text()).toContain("Settings revision 1.");
      savedElsewhere(ha, "w2", { wrapPages: !wrap.default });
      await vi.waitFor(() => expect(text()).toContain("Settings revision 2."));
    });

    it("keeps the form's edits, and the save then says the settings changed somewhere else", async () => {
      const { inside, ha, text } = await page("w2");
      inside.edit(wrap, !wrap.default);
      savedElsewhere(ha, "w2", { longPressDuration: "Long" });
      await settle();
      await settle();
      expect(text()).toContain("Settings revision 1.");
      expect(inside.edits.get("wrapPages")).toBe(!wrap.default);
    });
  });

  it("reads nothing again while it stays on one watch", async () => {
    const { ws, ha, show } = await page("w2");
    const reads = ha.sent.length;
    await show("w2");
    ws.show(ha.hass, WATCHES, "w2");
    expect(ha.sent).toHaveLength(reads);
  });

  it("follows the row to another watch without asking, and keeps each watch's edits for it", async () => {
    const { inside, show, bar } = await page("w2");
    inside.edit(wrap, !wrap.default);
    expect(bar()).toContain("1 unsaved change");
    expect(anyWatchSettingsDirty()).toBe(true);
    await show("w1");
    expect(inside.confirm).toBeUndefined();
    expect(inside.ownerId).toBe("w1");
    expect(inside.edits.size).toBe(0);
    expect(keptSettingsDraft("w2")?.edits.get("wrapPages")).toBe(!wrap.default);
    await show("w2");
    expect(inside.edits.get("wrapPages")).toBe(!wrap.default);
    expect(inside.note).toBeUndefined();
  });

  it("reads again on the way back, and keeps the edits on top of a copy saved meanwhile", async () => {
    const { ws, inside, ha, show, text } = await page("w2");
    inside.edit(wrap, !wrap.default);
    ws.leave();
    expect(ws.shown).toBe(false);
    // Rooms (or the iPhone) saved the same record meanwhile.
    ha.store.set("w2", behavior(4, { crownSwitchesPages: true }));
    const reads = ha.sent.length;
    await show("w2");
    expect(ha.sent.length).toBeGreaterThan(reads);
    expect(inside.edits.get("wrapPages")).toBe(!wrap.default);
    expect(inside.note).toEqual({ kind: "warn", text: SETTINGS_MOVED_TEXT });
    expect(text()).toContain("revision 4");
  });

  it("asks before Discard throws the edits away", async () => {
    const { inside, bar } = await page();
    inside.edit(wrap, !wrap.default);
    expect(bar()).toContain(">Discard</button>");
    inside.askDiscard();
    expect(inside.confirm?.label).toBe("Discard");
    expect(bar()).toContain("Throw away 1 unsaved change?");
    inside.confirm!.run();
    expect(inside.edits.size).toBe(0);
    expect(anyWatchSettingsDirty()).toBe(false);
    expect(bar()).not.toContain(">Discard</button>");
  });

  it("saves from the keyboard as Save would, and does nothing with nothing to save", async () => {
    const { ws, inside, ha } = await page();
    const saves = () => ha.sent.filter((m) => String(m.type).endsWith("watch_config/save"));
    ws.saveFromKey();
    expect(saves()).toHaveLength(0);
    inside.edit(wrap, !wrap.default);
    ws.saveFromKey();
    await vi.waitFor(() => expect(saves()).toHaveLength(1));
    await vi.waitFor(() => expect(inside.edits.size).toBe(0));
    expect(anyWatchSettingsDirty()).toBe(false);
  });

  it("drops every watch's kept edits when the person agrees to leave the panel", async () => {
    const { ws, inside, show } = await page("w2");
    inside.edit(wrap, !wrap.default);
    await show("w1");
    inside.edit(wrap, !wrap.default);
    ws.dropKept();
    expect(anyWatchSettingsDirty()).toBe(false);
    expect(inside.edits.size).toBe(0);
  });

  it("moves to a watch just paired and hands it to the panel, keeping the edits on the watch shown before", async () => {
    const opened = await page();
    opened.addWatch(owner("w3", "New Watch"));
    opened.inside.edit(wrap, !wrap.default);
    opened.inside.pairCard.pair = { code: "ABCDEF", found: { found: true, watch_id: "w3", device_name: "New Watch", code: "ABCDEF" } };
    await opened.inside.pairCard.confirmPair();
    await settle();
    expect(opened.inside.confirm).toBeUndefined();
    expect(opened.paired).toEqual(["w3"]);
    expect(opened.inside.ownerId).toBe("w3");
    expect(opened.ha.sent.some((m) => String(m.type).endsWith("/confirm"))).toBe(true);
    expect(keptSettingsDraft("w2")?.edits.get("wrapPages")).toBe(!wrap.default);
  });

  describe("whose watch it is", () => {
    const confirms = (sent: Record<string, unknown>[]) => sent.filter((m) => String(m.type).endsWith("/confirm"));

    // The pairing card is on the page of a home with no watch yet: a paired
    // watch's own page has This watch in its place.
    async function lookedUp(hassOpts: Parameters<typeof fakeHass>[1]) {
      const opened = await page(undefined, [], hassOpts);
      opened.inside.pairCard.setPairCode("ABCDEF");
      await opened.inside.pairCard.lookUpPair();
      return opened;
    }

    it("asks, with nobody picked and Pair held until someone is, and pairs for the person picked", async () => {
      const { inside, ha, text } = await lookedUp({ pickUser: true });
      const shown = text();
      expect(shown).toContain("Pair a device");
      expect(shown).toContain("Whose watch is this?");
      expect(shown).toContain("Choose a person");
      expect(shown).toContain(">Jesse (you) · Admin</option>");
      expect(shown).toContain(">Chen · User</option>");
      expect(shown).not.toContain("Supervisor");
      expect(shown).toContain("their iPhone gets its Fast alerts");
      expect(shown.indexOf("Jesse (you)")).toBeLessThan(shown.indexOf(">Chen · User<"));
      expect(inside.pairCard.pair.userId).toBeUndefined();
      expect(shown).toContain(`ws-pair-go" ?disabled=true`);

      // Pair does nothing while nobody is picked.
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)).toHaveLength(0);

      inside.pairCard.pickPairUser("chen");
      expect(text()).toContain(`ws-pair-go" ?disabled=false`);
      expect(text()).not.toContain("Choose a person");
      await inside.pairCard.confirmPair();
      const confirm = confirms(ha.sent)[0]!;
      expect(confirm.user_id).toBe("chen");
      expect(inside.pairCard.pair.done).toBe("Paired New Watch for Chen.");
    });

    it("sends no user when the administrator picks themself", async () => {
      const { inside, ha } = await lookedUp({ pickUser: true });
      inside.pairCard.pickPairUser("root");
      await inside.pairCard.confirmPair();
      const confirm = confirms(ha.sent)[0]!;
      expect("user_id" in confirm).toBe(false);
      expect("replace" in confirm).toBe(false);
      expect("allow_remote" in confirm).toBe(false);
      expect(inside.pairCard.pair.done).toBe("Paired New Watch for Jesse.");
    });

    it("never asks, nor reads the people, for someone who is not an administrator: they pair for themselves", async () => {
      const { inside, ha, text } = await lookedUp({ pickUser: true, notAdmin: true });
      expect(ha.sent.filter((m) => m.type === "config/auth/list")).toEqual([]);
      expect(text()).not.toContain("Whose watch is this?");
      expect(text()).not.toContain("Chen · User");
      expect(text()).toContain(`ws-pair-go" ?disabled=false`);
      await inside.pairCard.confirmPair();
      expect("user_id" in confirms(ha.sent)[0]!).toBe(false);
      expect(inside.pairCard.pair.done).toBe("Paired New Watch.");
    });

    it("keeps Replace on a code confirm for someone who is not an administrator", async () => {
      const { inside, ha, text } = await lookedUp({ notAdmin: true, lookup: { already_paired: true } });
      expect(text()).toContain("Replace its pairing");
      inside.pairCard.tickPair("replace", true);
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)[0]!.replace).toBe(true);
    });

    it("offers no Replace and no Pair to someone who is not an administrator for another person's watch", async () => {
      const { inside, ha, text } = await lookedUp({
        notAdmin: true, lookup: { already_paired: true, paired_by_other_user: true, needs_replace: true },
      });
      const shown = text();
      expect(shown).toContain("This watch is paired to another person. Only an administrator can replace that pairing.");
      expect(shown).not.toContain("Replace its pairing");
      expect(shown).not.toContain("ws-pair-go");
      expect(shown).not.toContain("Tick");
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)).toHaveLength(0);
    });

    it("keeps Replace for an administrator on another person's watch", async () => {
      const { text } = await lookedUp({ lookup: { already_paired: true, paired_by_other_user: true } });
      expect(text()).toContain("Replace its pairing");
      expect(text()).toContain("This watch was paired by another user.");
    });

    it("starts on the person a known watch already belongs to", async () => {
      const { inside, ha } = await lookedUp({ pickUser: true, boundUser: "chen" });
      expect(inside.pairCard.pair.userId).toBe("chen");
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)[0]!.user_id).toBe("chen");
    });

    it("leaves the question out for an integration whose confirm takes no user", async () => {
      const opened = await page(undefined, [], {});
      // The client certificate card reads the people on opening; the lookup
      // must not read them again.
      const listed = () => opened.ha.sent.filter((m) => m.type === "config/auth/list").length;
      const before = listed();
      opened.inside.pairCard.setPairCode("ABCDEF");
      await opened.inside.pairCard.lookUpPair();
      const { inside, ha, text } = opened;
      expect(text()).not.toContain("Whose watch is this?");
      expect(listed()).toBe(before);
      await inside.pairCard.confirmPair();
      expect("user_id" in confirms(ha.sent)[0]!).toBe(false);
    });

    it("holds Pair for a paired watch until Replace is ticked, then sends replace", async () => {
      const { inside, ha, text } = await lookedUp({ lookup: { already_paired: true } });
      expect(text()).toContain("This watch is already paired.");
      expect(text()).toContain("Replace its pairing");
      expect(text()).not.toContain("I expect this watch");
      expect(text()).toContain(`ws-pair-go" ?disabled=true`);
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)).toHaveLength(0);
      inside.pairCard.tickPair("replace", true);
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)[0]!.replace).toBe(true);
      expect("allow_remote" in confirms(ha.sent)[0]!).toBe(false);
    });

    it("holds Pair for a request from outside until I expect this watch is ticked, then sends allow_remote", async () => {
      const { inside, ha, text } = await lookedUp({ lookup: { remote: "203.0.113.7", age_seconds: 4 } });
      expect(text()).toContain("The request came from outside your network.");
      expect(text()).toContain("I expect this watch");
      expect(text()).not.toContain("Replace its pairing");
      inside.pairCard.tickPair("remote", true);
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)[0]!.allow_remote).toBe(true);
      expect("replace" in confirms(ha.sent)[0]!).toBe(false);
    });

    it("shows the box the server asks for when the lookup did not call for it", async () => {
      const { inside, ha, text } = await lookedUp({ confirmWants: "allow_remote" });
      expect(text()).not.toContain("I expect this watch");
      await inside.pairCard.confirmPair();
      expect(inside.pairCard.pair.error).toBe("The request came from outside your network. Tick I expect this watch to pair it.");
      expect(inside.pairCard.pair.asked?.remote).toBe(true);
      expect(text()).toContain("I expect this watch");
      expect(text()).toContain(`ws-pair-go" ?disabled=true`);
      inside.pairCard.tickPair("remote", true);
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)).toHaveLength(2);
      expect(inside.pairCard.pair.done).toBe("Paired New Watch.");
    });

    it("names an iPhone that shows a code as an iPhone", async () => {
      const { inside, ha, text, paired } = await lookedUp({ pickUser: true, boundUser: "chen", lookup: { kind: "iphone", device_name: null } });
      const shown = text();
      expect(shown).toContain("Is this your iPhone?");
      expect(shown).toContain(">iPhone</b>");
      expect(shown).toContain(">Pair this iPhone</button>");
      expect(shown).toContain("Whose iPhone is this?");
      expect(shown).toContain("The iPhone runs with this person's rights.");
      await inside.pairCard.confirmPair();
      expect(confirms(ha.sent)[0]!.user_id).toBe("chen");
      expect(inside.pairCard.pair.done).toBe("Paired New Watch for Chen.");
      // An iPhone is not a watch the page could move to.
      await settle();
      expect(paired).toEqual([]);
    });
  });

  describe("showing a QR code", () => {
    const offers = (sent: Record<string, unknown>[]) => sent.filter((m) => String(m.type).endsWith("/pair/offer"));
    const cancels = (sent: Record<string, unknown>[]) => sent.filter((m) => String(m.type).endsWith("/pair/offer_cancel"));
    const polls = (sent: Record<string, unknown>[]) => sent.filter((m) => String(m.type).endsWith("/pair/offer_status"));

    afterEach(() => {
      vi.useRealTimers();
    });

    async function qrMode(hassOpts: Parameters<typeof fakeHass>[1] = {}) {
      const opened = await page(undefined, [], hassOpts);
      opened.inside.pairCard.setMode("qr");
      await vi.waitFor(() => expect(opened.inside.pairCard.offer.usersRead).toBe(true));
      return opened;
    }

    it("asks whose iPhone it is, each with its account type, and holds Show QR code until someone is picked", async () => {
      const { inside, ha, text, ws } = await qrMode();
      const shown = text();
      expect(shown).toContain("Scan with the phone");
      expect(shown).toContain("camera at this code.");
      // The Settings page opened on Type a code, not on the choice: no Back,
      // only the way across.
      expect(shown).toContain("No camera? Type a code");
      expect(shown).not.toContain("ws-pair-back");
      expect(shown).toContain("Whose phone is this?");
      expect(shown).toContain("Choose a person");
      expect(shown).toContain(">Jesse (you) · Admin</option>");
      expect(shown).toContain(">Chen · User</option>");
      expect(shown).toContain(`ws-qr-show" ?disabled=true`);
      await inside.pairCard.showOffer();
      expect(offers(ha.sent)).toHaveLength(0);
      inside.pairCard.pickOfferUser("chen");
      expect(text()).toContain(`ws-qr-show" ?disabled=false`);
      ws.leave();
    });

    it("makes the code for the person at the card, with no question, when they are not an administrator", async () => {
      const { inside, ha, text, ws } = await qrMode({ notAdmin: true });
      expect(ha.sent.filter((m) => m.type === "config/auth/list")).toEqual([]);
      expect(text()).not.toMatch(/Whose (iPhone|phone) is this\?/);
      expect(text()).toContain(`ws-qr-show" ?disabled=false`);
      // Replace on an offer is an administrator's: no box, and no More options
      // that would only hold it.
      expect(text()).not.toContain("Replace a phone paired for someone else");
      expect(text()).not.toContain("More options");
      // Even a Replace left set by some other way is never sent.
      inside.pairCard.setOfferReplace(true);
      expect(text()).not.toContain("Replace a phone paired for someone else");
      await inside.pairCard.showOffer();
      const offer = offers(ha.sent).at(-1)!;
      expect("user_id" in offer).toBe(false);
      expect("replace" in offer).toBe(false);
      ws.leave();
    });

    it("keeps Replace behind More options for an administrator", async () => {
      const { text, ws } = await qrMode();
      expect(text()).toContain("More options");
      ws.leave();
    });

    it("shows the code, its link and a countdown, asks every two seconds, and says who was paired", async () => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
      const opened = await qrMode();
      const { inside, ha, text } = opened;
      inside.pairCard.pickOfferUser("chen");
      inside.pairCard.setOfferReplace(true);
      await inside.pairCard.showOffer();
      const offer = offers(ha.sent)[0]!;
      expect(offer.user_id).toBe("chen");
      expect(offer.replace).toBe(true);
      expect("kind" in offer).toBe(false);
      const shown = text();
      expect(shown).toContain(`aria-label="QR code for pairing a phone"`);
      expect(shown).toMatch(/<path d=M4 4h7v1h-7z/);
      // The link into the app is only for the panel open on an iPhone.
      expect(shown).not.toContain("Pair this iPhone instead");
      vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)" });
      try {
        expect(text()).toContain(`href=wristassistant://pair#v=1&i=abc&t=TOKEN`);
        expect(text()).toContain("Pair this iPhone instead");
      } finally {
        vi.unstubAllGlobals();
      }
      expect(shown).toContain("Runs out in 5:00");
      // While it is open, the person and the box stay as they were.
      expect(shown).not.toContain("ws-qr-show");

      vi.advanceTimersByTime(1000);
      expect(text()).toContain("Runs out in 4:59");
      expect(polls(ha.sent)).toHaveLength(0);
      vi.advanceTimersByTime(1000);
      expect(polls(ha.sent)).toHaveLength(1);
      expect(polls(ha.sent)[0]!.offer_id).toBe("off1");
      await vi.waitFor(() => expect(inside.pairCard.polling).toBe(false));
      expect(inside.pairCard.offer.open).toBeDefined();

      opened.addWatch({ ...owner("p1", "Chen's iPhone"), device_kind: "iphone", phone_pages: true } as OwnerSummary);
      const reads = opened.refreshes();
      // The phone scans it: the next question finds it redeemed.
      const hass = ha.hass as unknown as { connection: { sendMessagePromise(msg: Record<string, unknown>): Promise<unknown> } };
      const real = hass.connection.sendMessagePromise.bind(hass.connection);
      hass.connection.sendMessagePromise = async (msg) => String(msg.type).endsWith("/offer_status")
        ? (ha.sent.push(msg), { state: "redeemed", device_name: "Chen's iPhone", user_id: "chen", device_id: "p1" })
        : real(msg);
      vi.advanceTimersByTime(2000);
      await vi.waitFor(() => expect(inside.pairCard.offer.done).toBe("Paired Chen's iPhone for Chen."));
      expect(inside.pairCard.offer.open).toBeUndefined();
      expect(text()).toContain("Paired Chen's iPhone for Chen.");
      // The device list is read again, as after a code.
      await vi.waitFor(() => expect(opened.refreshes()).toBe(reads + 1));
      // Ticking has stopped: no more questions, and nothing to cancel.
      const asked = polls(ha.sent).length;
      vi.advanceTimersByTime(10_000);
      expect(polls(ha.sent)).toHaveLength(asked);
      opened.ws.leave();
      expect(cancels(ha.sent)).toHaveLength(0);
      // The panel is not moved to an iPhone.
      expect(opened.paired).toEqual([]);
    });

    it("says the code ran out, and offers a new one", async () => {
      const { inside, text, ws } = await qrMode({ offerState: { state: "expired" } });
      inside.pairCard.pickOfferUser("root");
      await inside.pairCard.showOffer();
      await inside.pairCard.pollOffer();
      expect(inside.pairCard.offer.open).toBeUndefined();
      expect(inside.pairCard.offer.expired).toBe(true);
      expect(text()).toContain("This code ran out. Show a new one.");
      expect(text()).toContain(`ws-qr-show" ?disabled=false`);
      ws.leave();
    });

    it("sends no user for the administrator at the card", async () => {
      const { inside, ha, ws } = await qrMode();
      inside.pairCard.pickOfferUser("root");
      await inside.pairCard.showOffer();
      const offer = offers(ha.sent)[0]!;
      expect("user_id" in offer).toBe(false);
      expect("replace" in offer).toBe(false);
      ws.leave();
    });

    it("withdraws an open code when the mode changes, and when the page is left", async () => {
      const { inside, ha, ws } = await qrMode();
      inside.pairCard.pickOfferUser("chen");
      await inside.pairCard.showOffer();
      inside.pairCard.setMode("code");
      expect(cancels(ha.sent)).toEqual([{ type: "wrist_assistant/pair/offer_cancel", offer_id: "off1" }]);
      expect(inside.pairCard.offer.open).toBeUndefined();

      inside.pairCard.setMode("qr");
      // The people are read once a visit; nobody is picked again.
      expect(inside.pairCard.offer.usersRead).toBe(true);
      expect(inside.pairCard.offer.userId).toBeUndefined();
      inside.pairCard.pickOfferUser("chen");
      await inside.pairCard.showOffer();
      ws.leave();
      expect(cancels(ha.sent)).toHaveLength(2);
    });

    it("asks for a newer integration when it knows no QR codes", async () => {
      const { inside, ha, ws } = await qrMode();
      const hass = ha.hass as unknown as { connection: { sendMessagePromise(msg: Record<string, unknown>): Promise<unknown> } };
      const real = hass.connection.sendMessagePromise.bind(hass.connection);
      hass.connection.sendMessagePromise = async (msg) => String(msg.type).endsWith("/pair/offer")
        ? Promise.reject(Object.assign(new Error("Unknown command."), { code: "unknown_command" }))
        : real(msg);
      inside.pairCard.pickOfferUser("chen");
      await inside.pairCard.showOffer();
      expect(inside.pairCard.offer.error).toBe("Update the HouseLit integration to pair a phone with a QR code.");
      expect(inside.pairCard.offer.open).toBeUndefined();
      ws.leave();
    });
  });

  it("pairs the first watch of a home with none, which then becomes the panel's watch", async () => {
    const ha = fakeHass("w9");
    let owners: OwnerSummary[] = [];
    const paired: string[] = [];
    const host = {
      addController: () => undefined, removeController: () => undefined, requestUpdate: () => undefined,
      updateComplete: Promise.resolve(true), renderRoot: { querySelector: () => null },
    };
    const ws = new WatchSettings(host as unknown as ConstructorParameters<typeof WatchSettings>[0], async () => owners, undefined, (id) => { paired.push(id); });
    ws.show(ha.hass, owners, undefined);
    const inside = ws as unknown as Inside;
    expect(inside.ownerId).toBeUndefined();
    const first = flatten(ws.render(ha.hass, owners));
    expect(first).toContain("No watch has connected to this Home Assistant yet.");
    expect(first).toContain(`<div class="ws-cols one">`);
    expect(first).toContain(`data-sec="ws-pair"`);
    expect(first).toContain("No watch paired yet");
    // No Save while there is no watch to save for.
    expect(first).not.toContain(`class="primary save`);
    owners = [owner("w9", "First Watch")];
    inside.pairCard.pair = { code: "ABCDEF", found: { found: true, watch_id: "w9", device_name: "First Watch", code: "ABCDEF" } };
    await inside.pairCard.confirmPair();
    await settle();
    expect(paired).toEqual(["w9"]);
    expect(inside.ownerId).toBe("w9");
    // The panel then hands the page the new watch, which it already shows.
    const reads = ha.sent.length;
    ws.show(ha.hass, owners, "w9");
    expect(ha.sent).toHaveLength(reads);
  });
});

describe("Home's Pair a device dialog card", () => {
  const offers = (sent: Record<string, unknown>[]) => sent.filter((m) => String(m.type).endsWith("/pair/offer"));
  const cancels = (sent: Record<string, unknown>[]) => sent.filter((m) => String(m.type).endsWith("/pair/offer_cancel"));
  type Card = PairInside & {
    open(hass: HassLike, start?: { mode?: "code" | "qr" | "choose"; showQr?: boolean }): void;
    close(): void;
    render(options?: { bare?: boolean }): unknown;
  };

  /** The administrator says whose iPhone it is, which makes the code. */
  const whose = async (card: Card, userId = "root") => {
    await vi.waitFor(() => expect(card.offer.usersRead).toBe(true));
    card.pickOfferUser(userId);
    await vi.waitFor(() => expect(card.offer.open).toBeDefined());
  };

  it("opens on the QR code, and makes it only once the administrator says whose iPhone it is", async () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Card;
    card.open(ha.hass, { mode: "qr", showQr: true });
    await vi.waitFor(() => expect(card.offer.usersRead).toBe(true));
    // Nobody is picked yet, so no code a phone could scan for the wrong person.
    expect(card.offer.userId).toBeUndefined();
    expect(offers(ha.sent)).toHaveLength(0);
    const before = flatten(card.render({ bare: true }));
    expect(before).toContain("Choose whose phone it is.");
    // Whose iPhone it is comes first, as step 1, lit; the iPhone's steps
    // follow as 2 to 4, faint until someone is picked.
    expect(before).toContain(`<li class="ws-qr-who next"><b aria-hidden="true">1</b>`);
    expect(before.indexOf("Whose phone is this?")).toBeLessThan(before.indexOf("camera at this code."));
    expect(before).toMatch(/<li class=later><b aria-hidden="true">2<\/b><span>Point the phone/);
    await whose(card);
    const after = flatten(card.render({ bare: true }));
    expect(after).toContain(`<li class="ws-qr-who "><b aria-hidden="true">1</b>`);
    expect(after).not.toContain("class=later");
    expect(offers(ha.sent)).toHaveLength(1);
    expect("user_id" in offers(ha.sent)[0]!).toBe(false);
    expect(card.offer.userId).toBe("root");
    const shown = flatten(card.render({ bare: true }));
    expect(shown).toContain(`aria-label="QR code for pairing a phone"`);
    expect(shown).not.toContain("sec-h");
    expect(shown).toContain("No camera? Type a code");
    card.close();
    expect(cancels(ha.sent)).toHaveLength(1);
  });

  it("makes a new code when another person is picked, withdrawing the old one", async () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Card;
    card.open(ha.hass, { mode: "qr", showQr: true });
    await whose(card);
    card.pickOfferUser("chen");
    await vi.waitFor(() => expect(offers(ha.sent)).toHaveLength(2));
    expect(offers(ha.sent)[1]!.user_id).toBe("chen");
    expect(cancels(ha.sent)).toEqual([{ type: "wrist_assistant/pair/offer_cancel", offer_id: "off1" }]);
    card.close();
  });

  it("keeps Replace folded under More options until asked for, or until it is on", async () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Card & { qrMore: boolean };
    card.open(ha.hass, { mode: "qr", showQr: true });
    await whose(card);
    let shown = flatten(card.render({ bare: true }));
    expect(shown).toContain("More options");
    expect(shown).not.toContain("Replace a phone paired for someone else");
    card.qrMore = true;
    shown = flatten(card.render({ bare: true }));
    expect(shown).toContain("Replace a phone paired for someone else");
    expect(shown).toContain("such as one handed on");
    expect(shown).not.toContain("More options");
    // A new opening folds it again.
    card.close();
    card.open(ha.hass, { mode: "qr", showQr: true });
    expect(card.qrMore).toBe(false);
    card.close();
  });

  it("puts the cursor in the code box when Type a code is picked", async () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Card & { focusCode: boolean };
    card.open(ha.hass, { mode: "qr", showQr: true });
    await whose(card);
    expect(card.focusCode).toBe(false);
    card.setMode("code");
    expect(card.focusCode).toBe(true);
    card.close();
  });

  type Chooser = Card & {
    focusCode: boolean; choosing: boolean; mode: "code" | "qr"; subtitle: string;
    choose(device: "watch" | "iphone", mode?: "code" | "qr"): void;
    backToChoice(): void;
    notThisOne(): void;
  };

  it("asks what is being paired first, and makes nothing until it is told", () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Chooser;
    card.open(ha.hass, { mode: "choose" });
    expect(card.choosing).toBe(true);
    const shown = flatten(card.render({ bare: true }));
    expect(shown).toContain("What are you pairing?");
    // The question is the dialog head's to say: kept for a screen reader only.
    expect(shown).toContain(`class="ws-pair-title ws-pair-ask"`);
    expect(shown).toContain(`class="ws-pair-ic"`);
    expect(shown).toContain("<b>Watch</b>");
    expect(shown).toContain("<b>Phone</b>");
    expect(shown).not.toContain("ws-pair-code");
    expect(offers(ha.sent)).toHaveLength(0);
    expect(card.subtitle).toBe("A watch or a phone, to this Home Assistant");
    card.close();
  });

  it("opens Type a code for a watch, with the cursor in the box and Back to the choice", () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Chooser;
    card.open(ha.hass, { mode: "choose" });
    card.choose("watch");
    expect(card.mode).toBe("code");
    expect(card.focusCode).toBe(true);
    const shown = flatten(card.render({ bare: true }));
    expect(shown).toContain("Type the watch's code");
    expect(shown).toContain("ws-pair-code");
    expect(shown).toContain("ws-pair-back");
    expect(shown).toContain("Pairing a phone? Show a QR code");
    expect(offers(ha.sent)).toHaveLength(0);
    card.backToChoice();
    expect(card.choosing).toBe(true);
    card.close();
  });

  it("opens the QR code for an iPhone, made as soon as it is picked whose, and withdraws it on Back", async () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Chooser;
    card.open(ha.hass, { mode: "choose" });
    card.choose("iphone");
    await whose(card);
    expect(card.subtitle).toBe("Phone, by a QR code");
    expect(flatten(card.render({ bare: true }))).toContain("No camera? Type a code");
    card.backToChoice();
    expect(cancels(ha.sent)).toHaveLength(1);
    expect(card.offer.open).toBeUndefined();
    expect(card.choosing).toBe(true);
    card.close();
  });

  it("goes from the QR code to an iPhone's code, withdrawing the code", async () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Chooser;
    card.open(ha.hass, { mode: "choose" });
    card.choose("iphone");
    await whose(card);
    card.choose("iphone", "code");
    expect(card.mode).toBe("code");
    expect(cancels(ha.sent)).toHaveLength(1);
    expect(flatten(card.render({ bare: true }))).toContain("Type the phone's code");
    card.close();
  });

  it("asks Is this your watch?, and Not this one clears the code for another", async () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Chooser;
    card.open(ha.hass, { mode: "choose" });
    card.choose("watch");
    card.setPairCode("ABC234");
    await card.lookUpPair();
    expect(card.pair.found).toBeDefined();
    const shown = flatten(card.render({ bare: true }));
    expect(shown).toContain("Is this your watch?");
    expect(shown).toContain(">Pair this watch</button>");
    expect(shown).not.toContain("ws-pair-code");
    card.notThisOne();
    expect(card.pair.code).toBe("");
    expect(card.focusCode).toBe(true);
    card.close();
  });

  it("still opens on Type a code, with no code made, where nothing asks for one", () => {
    const ha = fakeHass("w9");
    const card = new PairWatchCard(() => undefined) as unknown as Card;
    card.open(ha.hass);
    expect(card.offer.usersRead).toBe(false);
    expect(offers(ha.sent)).toHaveLength(0);
    expect(flatten(card.render())).toContain("ws-pair-code");
  });
});
