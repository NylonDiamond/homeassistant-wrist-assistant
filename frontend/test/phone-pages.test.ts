// iPhones in the panel, on a home whose integration keeps phone pages: the
// iPhone app tab's row lists them, its pick is its own, and Pages, Menus,
// Status pages, Rooms and Settings open the phone's own records. An old
// Watch app address that names an iPhone opens the iPhone app. Without
// `phone_pages` everything is as it was.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import type { HassLike, OwnerSummary } from "../src/ha-api.js";
import { moveKindMatches } from "../src/layouts.js";
import { PHONE_PAGES_CAPABILITY, PHONE_PAGES_UPDATE_TEXT, PHONE_PAGES_UPDATE_TITLE, hasPhoneAwaitingUpdate, iphoneAddressFor, iphoneDevices, isPhoneId, phoneAwaitsUpdate, phonePagesOn } from "../src/phone-pages.js";
import { WATCH_SCREENS, WATCH_SETTINGS_SCREEN, screenTakesPhone } from "../src/shell.js";
import { IPHONE_PICK_KEY, WATCH_PICK_KEY, iphoneRouteOwner, loadWatchPick, resolveWatchPick, saveWatchPick } from "../src/watch-pick.js";
import { httpActionsSaveNote } from "../src/watch-http-actions/save-note.js";
import { watchMenusSaveNote } from "../src/watch-menus/save-note.js";
import { notForIphoneText, watchCommandError, watchPagesSaveNote } from "../src/watch-pages/save-note.js";
import { roomsKindFor, roomsSaveNote } from "../src/watch-rooms/model.js";
import "../src/watch-rooms/rooms-editor.js";
import { iphoneRowNoneNote, IPHONE_ROW_UPDATE_NOTE, type WatchRowInput, renderWatchRow, watchRowChoices, watchRowLinks } from "../src/watch-row.js";
import { type CatalogSetting, WATCH_SETTINGS_CATALOG, catalogFor, formValues, isShown, settingsTitle, watchAppDevices } from "../src/watch-settings.js";
import { statusPagesSaveNote } from "../src/watch-status-pages/save-note.js";
import { watchVoiceSaveNote } from "../src/watch-voice/save-note.js";
import "../src/watch-voice/voice-editor.js";

const flat = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? String(v) : "";
};

const owner = (o: Partial<OwnerSummary>): OwnerSummary => ({
  owner_watch_id: "x",
  device_name: "Apple Watch",
  device_kind: "watch",
  paired_iphone_name: null,
  app_version: "3.0.0",
  screen_size: null,
  complication_count: 0,
  token: 3,
  applied_token: 3,
  is_orphan: false,
  ...o,
} as OwnerSummary);

// A phone listed first, as no reply sends it, to show the order is the
// panel's own.
const OWNERS = [
  owner({ owner_watch_id: "p1", device_name: "Jesse's iPhone", device_kind: "iphone", phone_pages: true }),
  owner({ owner_watch_id: "w1", device_name: "Jesse's Watch" }),
  owner({ owner_watch_id: "old-phone", device_kind: null, is_orphan: true }),
  owner({ owner_watch_id: "w2", device_name: "Chen's Watch" }),
  owner({ owner_watch_id: "library", device_kind: "library", device_name: "Library" }),
];

describe("the home's phone pages", () => {
  it("is on only when the owners reply lists phone_pages", () => {
    expect(PHONE_PAGES_CAPABILITY).toBe("phone_pages");
    expect(phonePagesOn(["instant_poll", "phone_pages"])).toBe(true);
    expect(phonePagesOn(["instant_poll"])).toBe(false);
    expect(phonePagesOn([])).toBe(false);
    expect(phonePagesOn(undefined)).toBe(false);
  });

  it("tells a phone id from a watch's, the Library's and an unknown one", () => {
    expect(isPhoneId(OWNERS, "p1")).toBe(true);
    expect(isPhoneId(OWNERS, "w1")).toBe(false);
    expect(isPhoneId(OWNERS, "library")).toBe(false);
    expect(isPhoneId(OWNERS, "nobody")).toBe(false);
    expect(isPhoneId(OWNERS, undefined)).toBe(false);
  });

  it("gives a phone Pages, Menus, Status pages, Rooms and Settings, and nothing else", () => {
    expect(WATCH_SCREENS.filter(screenTakesPhone).map((s) => s.id)).toEqual(["pages", "menus", "status-pages", "rooms", "point"]);
    expect(screenTakesPhone(WATCH_SETTINGS_SCREEN)).toBe(true);
  });
});

describe("the Watch app's devices", () => {
  it("lists the watches, then the phones, with phone pages", () => {
    expect(watchAppDevices(OWNERS, true).map((o) => o.owner_watch_id)).toEqual(["w1", "w2", "p1"]);
  });

  it("lists the watches alone without", () => {
    expect(watchAppDevices(OWNERS, false).map((o) => o.owner_watch_id)).toEqual(["w1", "w2"]);
  });
});

describe("iPhone settings", () => {
  it("are the settings the catalog marks for the iPhone, in the catalog's cards, with no card left empty", () => {
    const sections = catalogFor("iphone");
    expect(sections.map((s) => s.id)).toEqual(["connection", "gestures", "navigation", "controls", "camera"]);
    const settings = sections.flatMap((s) => s.settings);
    expect(settings).toHaveLength(38);
    expect(settings.every((s) => s.devices?.includes("iphone"))).toBe(true);
    // The Page look leads the iPhone's Pages card.
    expect(sections.find((s) => s.id === "navigation")!.settings[0]!.key).toBe("phonePageLook");
    // The Tile look follows it, and shows only in the iPhone's own page look.
    const tileLook = sections.find((s) => s.id === "navigation")!.settings[1]!;
    expect(tileLook.key).toBe("phoneTileLook");
    expect(tileLook.showIf).toEqual({ key: "phonePageLook", equals: "iphone" });
  });

  it("leave a watch's page as it was, without the iPhone's Page look and choices", () => {
    const watchOnly = (x: CatalogSetting): CatalogSetting =>
      x.options?.some((o) => o.devices !== undefined) ? { ...x, options: x.options.filter((o) => o.devices?.includes("watch") ?? true) } : x;
    const withoutLook = WATCH_SETTINGS_CATALOG.sections.map((s) => ({ ...s, settings: s.settings.filter((x) => x.key !== "phonePageLook" && x.key !== "phoneTileLook").map(watchOnly) }));
    expect(catalogFor("watch")).toEqual(withoutLook);
  });

  it("give the iPhone the title double-tap with every choice, Where to connect and the point control label", () => {
    const settings = catalogFor("iphone").flatMap((s) => s.settings);
    const keys = settings.map((s) => s.key);
    for (const key of ["topSectionDoubleTapAction", "topSectionDoubleTapSceneTargetId", "topSectionDoubleTapScriptTargetId", "serverMode", "pointControlShowHUD"]) {
      expect(keys).toContain(key);
    }
    const tap = settings.find((s) => s.key === "topSectionDoubleTapAction")!;
    expect(tap.options!.map((o) => o.value)).toEqual([
      "Disabled",
      "Toggle Aimed Entity (Point Control)",
      "Room Jump",
      "Activate Scene",
      "Run Script",
      "Refresh",
      "Next Page",
      "Previous Page",
      "Toggle First Tile",
      "Switch Instance",
    ]);
    expect(tap.help).toBe(
      "Tap the top of the screen twice: the page's name, or the strip under the clock when the name is hidden. Switch home needs two or more homes on this iPhone.",
    );
  });

  it("show the dots' look and the popup background only with the Watch look", () => {
    const rows = catalogFor("iphone").flatMap((s) => s.settings);
    const watchLookOnly = ["pageIndicatorStyle", "pageIndicatorOpacity", "pageIndicatorPosition", "pageIndicatorSize", "pageIndicatorColorHex", "popupBackgroundMaterial"];
    for (const key of watchLookOnly) {
      const row = rows.find((s) => s.key === key)!;
      expect(isShown(row, formValues({}))).toBe(false);
      expect(isShown(row, formValues({ phonePageLook: "watch" }))).toBe(true);
    }
    // A watch draws them whatever the phone's look.
    const watchRows = catalogFor("watch").flatMap((s) => s.settings);
    for (const key of watchLookOnly) {
      expect(isShown(watchRows.find((s) => s.key === key)!, formValues({}))).toBe(true);
    }
  });

  it("count a setting that names no device as the watch's alone", () => {
    const catalog = { version: 1, sections: [{ id: "x", title: "X", settings: [{ key: "k", type: "bool" as const, label: "K", default: false }] }] };
    expect(catalogFor("iphone", catalog)).toEqual([]);
    expect(catalogFor("watch", catalog)).toHaveLength(1);
  });

  it("are titled for the device", () => {
    expect(settingsTitle("iphone")).toBe("iPhone settings");
    expect(settingsTitle("watch")).toBe("Watch settings");
  });
});

describe("the iPhone app's pick", () => {
  const phones = iphoneDevices([...OWNERS, owner({ owner_watch_id: "p2", device_name: "Chen's iPhone", device_kind: "iphone", phone_pages: true })]);

  it("lists the home's iPhones alone, never an orphan, a watch or the Library", () => {
    expect(phones.map((o) => o.owner_watch_id)).toEqual(["p1", "p2"]);
  });

  it("leaves out an iPhone whose app has not polled as itself, and says it needs an update", () => {
    const old = owner({ owner_watch_id: "p3", device_name: "Old iPhone", device_kind: "iphone" });
    expect(iphoneDevices([...OWNERS, old]).map((o) => o.owner_watch_id)).toEqual(["p1"]);
    expect(watchAppDevices([...OWNERS, old], true).map((o) => o.owner_watch_id)).toEqual(["w1", "w2", "p1"]);
    expect(hasPhoneAwaitingUpdate([...OWNERS, old])).toBe(true);
    expect(hasPhoneAwaitingUpdate(OWNERS)).toBe(false);
    expect(phoneAwaitsUpdate(old)).toBe(true);
    expect(OWNERS.map(phoneAwaitsUpdate)).toEqual(OWNERS.map(() => false));
    expect(phoneAwaitsUpdate(undefined)).toBe(false);
  });

  // A 3.0.1 iPhone's overview offered "Add pages" while its Settings tab said
  // it needed a newer app (R5-074): the overview reads the same check.
  it("the device overview says an old iPhone needs a newer app, as its tab does", () => {
    const source = readFileSync(join(__dirname, "..", "src", "panel.ts"), "utf8");
    const at = source.indexOf("  private renderHomeLineup(row: HomeDeviceRow)");
    const overview = source.slice(at, source.indexOf("\n  }\n", at));
    expect(overview).toContain("phoneAwaitsUpdate(this.ownerOf(ownerId))");
    expect(overview).toContain("${PHONE_PAGES_UPDATE_TEXT}");
  });

  // The integration ships weeks before the app release with phone pages, so
  // the update screen names that release, which stays true before and after
  // it reaches the App Store. No TestFlight (the public has none) and no
  // Pages tab (the iPhone app has had one screen since 2026-10-20).
  it("names the release the iPhone needs, with no TestFlight and no Pages tab", () => {
    const source = readFileSync(join(__dirname, "..", "src", "panel.ts"), "utf8");
    const at = source.indexOf("  private renderIphoneScreen()");
    const screen = source.slice(at, source.indexOf("\n  }\n", at));
    expect(screen).toContain("<h2>${PHONE_PAGES_UPDATE_TITLE}</h2>");
    expect(screen).toContain("<p>${PHONE_PAGES_UPDATE_TEXT}</p>");
    expect(PHONE_PAGES_UPDATE_TEXT).toContain("iPhone pages need HouseLit 3.2 or later.");
    for (const words of [PHONE_PAGES_UPDATE_TITLE, PHONE_PAGES_UPDATE_TEXT, IPHONE_ROW_UPDATE_NOTE]) {
      expect(words).not.toMatch(/TestFlight|Pages tab|latest version/);
      expect(words).not.toMatch(new RegExp(" - |\\u2013|\\u2014"));
    }
    expect(IPHONE_ROW_UPDATE_NOTE).toBe("Needs HouseLit 3.2 or later on your iPhone to set up its pages, menus and the rest.");
  });

  it("takes the iPhone the address names, else the one remembered, else the first", () => {
    expect(resolveWatchPick(phones, { route: "p2", saved: "p1", fallback: undefined })).toBe("p2");
    expect(resolveWatchPick(phones, { route: undefined, saved: "p2", fallback: undefined })).toBe("p2");
    expect(resolveWatchPick(phones, { route: "w1", saved: "gone", fallback: undefined })).toBe("p1");
  });

  it("reads the iPhone out of an iPhone app address, and none out of a watch's", () => {
    const at = (path: string) => ({ prefix: "/wrist-assistant", path });
    expect(iphoneRouteOwner(at("/iphone/pages/p1"))).toBe("p1");
    expect(iphoneRouteOwner(at("/iphone/settings/a%2Fb"))).toBe("a/b");
    expect(iphoneRouteOwner(at("/iphone"))).toBeUndefined();
    expect(iphoneRouteOwner(at("/pages/p1"))).toBeUndefined();
  });

  it("is remembered apart from the watch, so neither moves the other", () => {
    const store = new Map<string, string>();
    const storage = () => ({ getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } });
    saveWatchPick(storage, "w2");
    saveWatchPick(storage, "p1", "iphone");
    expect(store.get(WATCH_PICK_KEY)).toBe(`{"watch":"w2"}`);
    expect(store.get(IPHONE_PICK_KEY)).toBe(`{"iphone":"p1"}`);
    expect(loadWatchPick(storage)).toBe("w2");
    expect(loadWatchPick(storage, "iphone")).toBe("p1");
  });
});

describe("the iPhone app's row", () => {
  const route = { prefix: "/wrist-assistant", path: "/iphone/menus/p1" };
  const PHONES = [...OWNERS, owner({ owner_watch_id: "p2", device_name: "Chen's iPhone", device_kind: "iphone", phone_pages: true })];
  function row(over: Partial<WatchRowInput> = {}) {
    const input: WatchRowInput = {
      route, owners: PHONES, watch: "p1", iphone: true, loaded: true, menuOpen: false,
      onMenu: () => undefined, onPick: () => undefined, onGo: () => undefined,
      ...over,
    };
    return flat(renderWatchRow(input));
  }

  it("lists the iPhones alone, each as an iPhone", () => {
    const choices = watchRowChoices(PHONES, "p1", "iphone");
    expect(choices.map((c) => [c.id, c.kind, c.on])).toEqual([["p1", "iphone", true], ["p2", "iphone", false]]);
    expect(watchRowChoices(PHONES, "w1").map((c) => c.id)).toEqual(["w1", "w2"]);
  });

  it("names the picked iPhone, and offers the other iPhones under the watches in one switcher", () => {
    const text = row({ menuOpen: true });
    expect(text).toContain(`aria-label=This iPhone's own`);
    expect(text).toContain(`<b class="wa-wr-name">Jesse's iPhone</b>`);
    expect(text).toContain("aria-label=iPhone: Jesse's iPhone. Pick another device");
    expect(text).toContain(`title="Pick the device to set up"`);
    expect(text).toContain("How the iPhone app behaves");
    const menu = text.slice(text.indexOf(`class="wa-wr-menu"`));
    expect(menu).toContain(`aria-label="Devices"`);
    expect(menu).toMatch(/data-watch=p2 data-kind=iphone/);
    expect(menu).toMatch(/data-watch=w1 data-kind=watch/);
    expect(menu.indexOf(">Watches</div>")).toBeLessThan(menu.indexOf(">Phones</div>"));
    expect(menu).not.toContain("wa-wr-menu-note");
  });

  it("lists an iPhone's own screens, Settings first, at their iPhone app addresses, then the Pages link", () => {
    const at = { prefix: "/wrist-assistant", path: "/iphone/rooms/p1" };
    const links = watchRowLinks(at, "p1", "iphone");
    expect(links.map((l) => l.path)).toEqual(["/iphone/settings/p1", "/iphone/rooms/p1", "/iphone/point/p1"]);
    expect(links.filter((l) => l.on).map((l) => l.screen.id)).toEqual(["rooms"]);
    const text = row({ route: at });
    for (const gone of [">Voice</a>", ">HTTP actions</a>", ">Cameras</a>", ">Widgets</a>", ">Menus</a>"]) expect(text, gone).not.toContain(gone);
    const order = [">Settings</a>", ">Rooms</a>", `class="wa-wr-link to-board"`].map((part) => text.indexOf(part));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(text).toContain("href=/wrist-assistant/iphone/settings/p1");
    expect(text).toContain("href=/wrist-assistant/all-pages/p1");
    expect(text).toContain("title=This iPhone's pages, on the Pages board");
    expect(row({ route: { prefix: "/wrist-assistant", path: "/iphone/settings/p1" } }))
      .toMatch(/class="wa-wr-link on"\s+href=\/wrist-assistant\/iphone\/settings\/p1 aria-current=page/);
  });

  it("offers Pair an iPhone and nothing else in a home with no iPhone", () => {
    let paired = 0;
    const input: WatchRowInput = {
      route: { prefix: "/wrist-assistant", path: "/iphone/pages" }, owners: [OWNERS[1]!], watch: undefined, iphone: true, loaded: true, menuOpen: false,
      onMenu: () => undefined, onPick: () => undefined, onGo: () => undefined, onPair: () => { paired++; },
    };
    const tpl = renderWatchRow(input);
    const text = flat(tpl);
    expect(text).toContain(">Pair a phone</span>");
    expect(text).toContain(iphoneRowNoneNote());
    expect(text).not.toContain("wa-wr-links");
    expect(text).not.toContain("Pair a watch");
    const click = (v: unknown): void => {
      const r = v as { strings: readonly string[]; values: unknown[] };
      r.values.forEach((value, i) => {
        if (typeof value === "function" && r.strings[i]!.trimEnd().endsWith("@click=")) (value as () => void)();
        else if (value !== null && typeof value === "object" && "strings" in value) click(value);
      });
    };
    click(tpl);
    expect(paired).toBe(1);
  });

  it("says Loading with an iPhone chip while the devices are not in", () => {
    const text = row({ owners: [], watch: undefined, loaded: false });
    expect(text).toContain(`<span class="wa-wr-wait">Loading…</span>`);
    expect(text).not.toContain("Pair a phone");
  });
});

describe("the Watch app's row on a home with phone pages", () => {
  const input = (over: Partial<WatchRowInput> = {}): WatchRowInput => ({
    route: { prefix: "/wrist-assistant", path: "/pages/w1" }, owners: OWNERS, watch: "w1", phones: true, loaded: true, menuOpen: true,
    onMenu: () => undefined, onPick: () => undefined, onGo: () => undefined,
    ...over,
  });

  it("lists the watches, then the iPhones, in one switcher", () => {
    const text = flat(renderWatchRow(input()));
    expect(text).toMatch(/data-watch=p1 data-kind=iphone/);
    expect(text.indexOf("data-watch=w1")).toBeLessThan(text.indexOf("data-watch=p1"));
    expect(text).not.toContain("wa-wr-menu-note");
    expect(text).toContain(`title="Pick the device to set up"`);
  });

  it("keeps a watch's own screens on the watch", () => {
    expect(watchRowLinks({ prefix: "/wrist-assistant", path: "/rooms/w1" }, "w1").map((l) => l.path))
      .toEqual(["/settings/w1", "/rooms/w1", "/point/w1", "/voice/w1"]);
  });

  it("offers Pair a watch in a home with an iPhone and no watch, with no iPhone in the slot", () => {
    const text = flat(renderWatchRow(input({ owners: [OWNERS[0]!], watch: undefined, menuOpen: false })));
    expect(text).toContain(">Pair a watch</span>");
    expect(text).not.toContain("Jesse's iPhone");
    expect(text).not.toContain(">Rooms</a>");
    expect(text).not.toContain("to-board");
  });
});

describe("an old Watch app address that names an iPhone", () => {
  const at = (path: string) => ({ prefix: "/wrist-assistant", path });

  it("opens the same screen in the iPhone app, the rest of the address kept", () => {
    expect(iphoneAddressFor(at("/pages/p1"), OWNERS, true)).toBe("/iphone/pages/p1");
    expect(iphoneAddressFor(at("/menus/p1"), OWNERS, true)).toBe("/iphone/menus/p1");
    expect(iphoneAddressFor(at("/status-pages/p1"), OWNERS, true)).toBe("/iphone/status-pages/p1");
    expect(iphoneAddressFor(at("/rooms/p1"), OWNERS, true)).toBe("/iphone/rooms/p1");
    expect(iphoneAddressFor(at("/settings/p1"), OWNERS, true)).toBe("/iphone/settings/p1");
    expect(iphoneAddressFor(at("/pages/p1/extra"), OWNERS, true)).toBe("/iphone/pages/p1/extra");
  });

  it("stays on a watch only screen, which then shows a watch", () => {
    expect(iphoneAddressFor(at("/control-center/p1"), OWNERS, true)).toBeUndefined();
    expect(iphoneAddressFor(at("/voice/p1"), OWNERS, true)).toBeUndefined();
    expect(resolveWatchPick(watchAppDevices(OWNERS, false), { route: "p1", saved: undefined, fallback: "p1" })).toBe("w1");
  });

  it("stays on a watch's address, an unknown id, one with no device, and a home without phone pages", () => {
    expect(iphoneAddressFor(at("/pages/w1"), OWNERS, true)).toBeUndefined();
    expect(iphoneAddressFor(at("/pages/nobody"), OWNERS, true)).toBeUndefined();
    expect(iphoneAddressFor(at("/pages"), OWNERS, true)).toBeUndefined();
    expect(iphoneAddressFor(at("/iphone/pages/p1"), OWNERS, true)).toBeUndefined();
    expect(iphoneAddressFor(at("/pages/p1"), OWNERS, false)).toBeUndefined();
    expect(iphoneAddressFor(undefined, OWNERS, true)).toBeUndefined();
  });
});

describe("moving a lost device's designs", () => {
  it("offers the Move list only the devices moveKindMatches lets through", () => {
    const source = readFileSync(join(__dirname, "..", "src", "panel.ts"), "utf8");
    const at = source.indexOf("  private renderOrphanBanner()");
    const banner = source.slice(at, source.indexOf("\n  }\n", at));
    expect(banner).toContain("const targets = this.owners.filter((o) => !o.is_orphan && !isLibraryOwner(o) && moveKindMatches(sourceKind, o.device_kind));");
  });

  it("never lists an iPhone for a lost watch, or for designs that cannot say", () => {
    const targets = (sourceKind: string | undefined) => OWNERS
      .filter((o) => !o.is_orphan && o.device_kind !== "library" && moveKindMatches(sourceKind, o.device_kind))
      .map((o) => o.owner_watch_id);
    expect(targets("watch")).toEqual(["w1", "w2"]);
    expect(targets(undefined)).toEqual(["w1", "w2"]);
    expect(targets("iphone")).toEqual(["p1"]);
  });
});

describe("the screens a phone has", () => {
  let made = 0;
  /** An unconnected editor in the shell, handed `ownerId`, with `phones` on
   * or off. Its `openWatch` is recorded rather than run. */
  function editor(tag: string, phones: boolean) {
    const n = ++made;
    const owners = [
      owner({ owner_watch_id: `pp-w1-${n}`, device_name: "Jesse's Watch" }),
      owner({ owner_watch_id: `pp-p1-${n}`, device_name: "Jesse's iPhone", device_kind: "iphone", phone_pages: true }),
    ];
    const Ctor = customElements.get(tag) as unknown as new () => Record<string, unknown>;
    const el = new Ctor();
    el.hass = { user: { is_admin: true }, states: {} } as unknown as HassLike;
    el.owners = owners;
    el.watchId = owners[0]!.owner_watch_id;
    el.ownerId = owners[1]!.owner_watch_id;
    el.shellOwnsWatch = true;
    el.phones = phones;
    const opened: string[] = [];
    el.openWatch = (id: string) => { opened.push(id); el.watchId = id; };
    (el.willUpdate as (c: Map<string, unknown>) => void).call(el, new Map([["ownerId", owners[0]!.owner_watch_id]]));
    return { opened, phone: owners[1]!.owner_watch_id };
  }

  // The page editor edits one library page and follows no device.
  for (const tag of ["wa-rooms-editor"]) {
    it(`${tag}: opens the phone it is handed with phone pages, and stays on the watch without`, () => {
      const on = editor(tag, true);
      expect(on.opened).toEqual([on.phone]);
      expect(editor(tag, false).opened).toEqual([]);
    });
  }

  it("wa-voice-editor: takes no phone at all", () => {
    const el = new (customElements.get("wa-voice-editor") as unknown as new () => Record<string, unknown>)();
    expect("phones" in el).toBe(false);
  });

  it("keeps a phone's rooms in its own rooms record, on every home", () => {
    expect(roomsKindFor({ device_kind: "iphone" })).toBe("rooms");
    expect(roomsKindFor({ device_kind: "iphone", main_house: true })).toBe("rooms");
    expect(roomsKindFor({ device_kind: "watch" })).toBe("behavior");
    expect(roomsKindFor({ device_kind: "watch", main_house: false })).toBe("rooms");
  });
});

describe("a refusal as not_for_iphone", () => {
  const refused = { code: "not_for_iphone", message: "kind 'control_center' is not for an iPhone" };

  it("reads in plain words, at the top or inside a lost connection's result", () => {
    expect(watchCommandError(refused)).toEqual({ code: "not_for_iphone", message: notForIphoneText() });
    expect(watchCommandError({ error: refused }).message).toBe(notForIphoneText());
    expect(watchCommandError(Object.assign(new Error(refused.message), { code: refused.code })).message).toBe(notForIphoneText());
    expect(notForIphoneText()).not.toMatch(/not_for_iphone| - |\u2013|\u2014/);
  });

  it("leaves every other refusal in Home Assistant's own words", () => {
    expect(watchCommandError({ code: "invalid", message: "bad page" })).toEqual({ code: "invalid", message: "bad page" });
  });

  it("is said the same way after a save on every screen", () => {
    const failed = { ok: false, revision: 3, merged: false, ...refused };
    const notes = [
      watchPagesSaveNote(failed),
      watchMenusSaveNote(failed),
      statusPagesSaveNote(failed),
      watchVoiceSaveNote(failed),
      httpActionsSaveNote(failed),
      roomsSaveNote({ ok: false, ...refused }, "rooms"),
      roomsSaveNote({ ok: false, ...refused }, "behavior"),
    ];
    for (const note of notes) expect(note).toEqual({ kind: "err", text: `Not saved. ${notForIphoneText()}` });
  });

  it("is said in plain words by the panel and the Settings page too", () => {
    for (const file of ["panel.ts", "watch-settings-view.ts"]) {
      const source = readFileSync(join(__dirname, "..", "src", file), "utf8");
      expect(source).toMatch(/function errText\(err: unknown\): string \{\n  if \(watchCommandError\(err\)\.code === "not_for_iphone"\) return notForIphoneText\(\);/);
    }
  });
});
