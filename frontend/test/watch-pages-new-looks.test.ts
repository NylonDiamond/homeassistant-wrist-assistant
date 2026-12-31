// The parts around the later looks and the whole styles: what an option is
// picked from, a page's and a tile's style, the looks a search finds, the groups
// of the tiles for no single device and of the ready-made pages, and which apps
// draw all of this.

import { describe, expect, it } from "vitest";
import type { HassLike } from "../src/ha-api.js";
import { SymbolBrowser } from "../src/symbols.js";
import { looksFor, subjectsFor } from "../src/version.js";
import { WATCH_ADD_GROUPS, watchAddLooks, watchLiveGroupOf } from "../src/watch-pages/add-tile-list.js";
import type { LinkDevice } from "../src/watch-pages/devices.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import { livePicksFor } from "../src/watch-pages/live-asks.js";
import { LIVE_FACES, LIVE_PAGES, type LiveEntity, type LiveOption, liveFace, liveFacesWithoutEntity } from "../src/watch-pages/live-tiles.js";
import { LIVE_DRESS_LIST } from "../src/watch-pages/live/dress/list.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import type { ReadyLivePage } from "../src/watch-pages/ready-page.js";
import { READY_GROUPS, deviceDrawsLooks, deviceDrawsSubjects, liveRefusal, looksOffText, readyAsk, readyGroupOf, readyNeedsLooks, readyNeedsSubjects, readyOrder, subjectsOffText } from "../src/watch-pages/ready-pages.js";
import { STYLE_WORDS, renderPageStyle, renderTileStyle, setWatchTileDress, styleName } from "../src/watch-pages/style-cards.js";
import { setWatchPageDress } from "../src/watch-pages/page-settings-model.js";

// ── reading templates, with no DOM ───────────────────────────────────────

interface Tpl { strings: readonly string[]; values: unknown[] }
const isTpl = (node: unknown): node is Tpl => typeof node === "object" && node !== null && "strings" in node && "values" in node;
function flat(node: unknown): string {
  if (Array.isArray(node)) return node.map(flat).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flat(node.values[i]) : "")).join("");
  return typeof node === "string" || typeof node === "number" ? String(node) : "";
}
function templates(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, out);
  else if (isTpl(node)) {
    out.push(node);
    for (const v of node.values) templates(v, out);
  }
  return out;
}
/** Press the card of a style, by what it stores. */
function press(root: unknown, style: string): void {
  const card = templates(root).find((t) => t.strings.join("").startsWith("<button") && flat(t).includes(`data-style=${style} `))!;
  (card.values[card.strings.findIndex((s) => s.trimEnd().endsWith("@click="))] as () => void)();
}
const cardsOf = (root: unknown): string[] => [...flat(root).matchAll(/data-style=(\S+) /g)].map((m) => m[1]!);
const onOf = (root: unknown): string[] => [...flat(root).matchAll(/data-style=(\S+) aria-checked=true/g)].map((m) => m[1]!);

const PAGE = "C3A0E000-0000-4000-8000-0000000000AA", TILE = "C3A0E000-0000-4000-8000-000000000001";
function hostOf(page: Record<string, unknown> = {}, tile: Record<string, unknown> = {}, over: Record<string, unknown> = {}) {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE, name: "Living", ...page, items: [{ id: TILE, entityId: "light.desk", gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4, ...tile }] }] } as WatchPagesDocument, 1);
  const now = () => (draft.document.pages as WatchPage[])[0]!;
  const host = {
    hass: { states: { "light.desk": { entity_id: "light.desk", state: "on", attributes: {} } } }, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; }, pageId: PAGE, get page() { return now(); }, otherPages: [], busy: false, uiState: new Map<string, unknown>(),
    apply: (next: WatchPagesDocument) => draft.apply(next), endCoalesce: () => draft.endCoalesce(), selectTile: () => undefined, requestUpdate: () => undefined,
    tileId: TILE, get tile() { return (now().items as WatchPageTile[])[0]!; }, oneLook: true, ...over,
  } as unknown as TileSettingsHost;
  return { host, draft, page: now, tile: () => host.tile as Record<string, unknown> };
}

describe("a style", () => {
  it("is set on a page and on a tile, and one that is unknown is refused", () => {
    const { draft } = hostOf();
    const doc = draft.document;
    const page = (d: WatchPagesDocument) => (d.pages as Record<string, unknown>[])[0]!, tile = (d: WatchPagesDocument) => (page(d).items as Record<string, unknown>[])[0]!;
    expect(page(setWatchPageDress(doc, PAGE, "paper")).dress).toBe("paper");
    expect(setWatchPageDress(doc, PAGE, "glitter")).toEqual(doc);
    expect("dress" in page(setWatchPageDress(setWatchPageDress(doc, PAGE, "paper"), PAGE, undefined))).toBe(false);
    expect(tile(setWatchTileDress(doc, PAGE, TILE, "none")).dress).toBe("none");
    expect(setWatchTileDress(doc, PAGE, TILE, "glitter")).toBe(doc);
    expect("dress" in tile(setWatchTileDress(setWatchTileDress(doc, PAGE, TILE, "ink"), PAGE, TILE, undefined))).toBe(false);
  });

  it("has a name to read", () => {
    expect([undefined, "paper", "glitter"].map((one) => styleName(one))).toEqual([STYLE_WORDS.own, "Paper", "A newer style"]);
    expect([undefined, "none"].map((one) => styleName(one, true))).toEqual([STYLE_WORDS.page, STYLE_WORDS.own]);
  });

  it("of a page is picked from the app's own and four, in one step to undo", () => {
    const { host, draft, page } = hostOf();
    expect(LIVE_DRESS_LIST).toHaveLength(14);
    expect(cardsOf(renderPageStyle(host, false))).toEqual(["page", "paper", "ink", "neon", "lcd"]);
    expect(onOf(renderPageStyle(host, false))).toEqual(["page"]);
    press(renderPageStyle(host, false), "neon");
    expect(page()).toMatchObject({ dress: "neon" });
    expect(onOf(renderPageStyle(host, false))).toEqual(["neon"]);
    draft.undo();
    expect("dress" in page()).toBe(false);
  });

  it("that is no longer offered stays where it is, and in the list there", () => {
    const own = hostOf({ dress: "brass" }, { dress: "toy" });
    expect(cardsOf(renderPageStyle(own.host, false))).toEqual(["page", "paper", "ink", "brass", "neon", "lcd"]);
    expect(onOf(renderPageStyle(own.host, false))).toEqual(["brass"]);
    expect(cardsOf(renderTileStyle(own.host))).toEqual(["page", "none", "paper", "ink", "neon", "toy", "lcd"]);
    expect(onOf(renderTileStyle(own.host))).toEqual(["toy"]);
  });

  it("of a tile is the page's until it has its own", () => {
    const { host, tile } = hostOf({ dress: "paper" });
    expect(cardsOf(renderTileStyle(host)).slice(0, 3)).toEqual(["page", "none", "paper"]);
    expect(flat(renderTileStyle(host))).toContain("As the page (Paper)");
    expect(onOf(renderTileStyle(host))).toEqual(["page"]);
    press(renderTileStyle(host), "none");
    expect(tile().dress).toBe("none");
    press(renderTileStyle(host), "page");
    expect("dress" in tile()).toBe(false);
  });

  it("of a tile on a page without one has the app's own once", () => {
    expect(cardsOf(renderTileStyle(hostOf().host)).slice(0, 2)).toEqual(["page", "paper"]);
    expect(flat(renderTileStyle(hostOf().host))).not.toContain("As the page");
    expect(cardsOf(renderTileStyle(hostOf({}, { dress: "none" }).host)).slice(0, 2)).toEqual(["none", "paper"]);
  });

  it("this panel does not know has no card, and stays", () => {
    const { host, page } = hostOf({ dress: "glitter" });
    expect(onOf(renderPageStyle(host, false))).toEqual([]);
    expect(page()).toMatchObject({ dress: "glitter" });
  });

  it("says which device draws the app's own look instead", () => {
    const off = { styleOff: "Old Watch needs a newer HouseLit for a style." };
    expect(flat(renderPageStyle(hostOf({}, {}, off).host, false))).not.toContain("Old Watch");
    expect(flat(renderPageStyle(hostOf({ dress: "ink" }, {}, off).host, false))).toContain("Old Watch needs a newer HouseLit for a style.");
    expect(flat(renderTileStyle(hostOf({}, { dress: "ink" }, off).host))).toContain("Old Watch");
  });
});

describe("the apps that draw them", () => {
  it("are of the build that came with them, or of a later version", () => {
    expect([["3.3.0", "6"], ["3.3.0", "7"], ["3.3.0", null], ["3.3.1", "1"], ["3.2.9", "40"], [null, null]].map(([v, b]) => looksFor(v, b))).toEqual([false, true, false, true, false, true]);
  });

  it("are read the same from a Wear OS build, which counts from a hundred million", () => {
    expect(["100000006", "100000007", "100000012"].map((build) => looksFor("3.3.0", build))).toEqual([false, true, true]);
  });

  it("are asked for by name where a page needs them", () => {
    const now: LinkDevice = { ownerId: "A", name: "Alex's iPhone", kind: "iphone", appVersion: "3.3.0", appBuild: "7" };
    const before: LinkDevice = { ...now, name: "Old iPhone", appBuild: "6" };
    expect([now, before].map(deviceDrawsLooks)).toEqual([true, false]);
    expect(looksOffText([now])).toBeUndefined();
    expect(looksOffText([now, before], "a style")).toBe("Old iPhone needs a newer HouseLit for a style.");
    expect(liveRefusal([before], "home")).toBeUndefined();
    expect(liveRefusal([before], "bathroom")).toBe("Old iPhone needs a newer HouseLit. Update it, or untick it.");
  });
});

describe("the apps that draw the tiles for new subjects", () => {
  it("are of another build on Android, and of any later version", () => {
    expect([["3.3.0", "9"], ["3.3.0", "10"], ["3.3.0", null], ["3.3.1", "1"], ["3.2.9", "40"], [null, null]].map(([v, b]) => subjectsFor(v, b))).toEqual([false, true, false, true, false, true]);
    expect(["7", "8", "100000007", "100000008"].map((build) => subjectsFor("3.3.0", build, true))).toEqual([false, true, false, true]);
  });

  it("are asked for by name, and only where a page needs them", () => {
    const now: LinkDevice = { ownerId: "A", name: "Alex's iPhone", kind: "iphone", appVersion: "3.3.0", appBuild: "10" };
    const before: LinkDevice = { ...now, name: "Old iPhone", appBuild: "9" };
    const pixel: LinkDevice = { ...now, name: "Pixel", platform: "android", appBuild: "8" };
    expect([now, before, pixel].map(deviceDrawsSubjects)).toEqual([true, false, true]);
    expect(subjectsOffText([now, pixel])).toBeUndefined();
    expect(subjectsOffText([now, before])).toBe("Old iPhone needs a newer HouseLit for the newest tiles.");
    expect(LIVE_PAGES.map((page) => page.id).filter(readyNeedsSubjects)).toEqual(["gameday", "cookout", "chores", "health", "baby", "lab"]);
    expect(liveRefusal([before, pixel], "chores")).toBe("Old iPhone needs a newer HouseLit. Update it, or untick it.");
    const storm = LIVE_PAGES.find((page) => page.id === "storm")!, board = storm.board;
    expect(readyNeedsSubjects("storm")).toBe(false);
    expect(liveRefusal([before], "storm")).toBeUndefined();
    storm.board = 80;
    try {
      expect(readyNeedsSubjects("storm")).toBe(true);
      expect(liveRefusal([before, pixel], "storm")).toBe("Old iPhone needs a newer HouseLit. Update it, or untick it.");
    } finally {
      storm.board = board;
    }
  });
});

describe("the ready-made pages", () => {
  const all = LIVE_PAGES.map((page): ReadyLivePage => ({ kind: page.id, name: page.name, icon: page.icon, line: page.line, ready: true }));

  it("stand in four groups, each in Home Assistant's order", () => {
    const by = (key: string) => all.filter((page) => readyGroupOf(page) === key).map((page) => page.kind);
    expect(all).toHaveLength(48);
    expect(READY_GROUPS.map(({ key }) => by(key).length)).toEqual([27, 6, 8, 7]);
    expect(by("rooms")).toEqual(["bathroom", "bedroom", "living", "laundry", "garage", "hallway"]);
    expect(by("glance")).toEqual(["nightstand", "big", "kids", "trip", "storm", "sunpower", "style"]);
    expect(by("home").slice(-4)).toEqual(["chores", "health", "baby", "lab"]);
    expect(by("moments").slice(-2)).toEqual(["gameday", "cookout"]);
    // In a group they stay as Home Assistant sorts them: a filled family book
    // puts its page right after Home.
    const chores = all.find((page) => page.kind === "chores")!;
    expect(readyOrder([all[0]!, chores, ...all.slice(1).filter((page) => page !== chores)]).slice(0, 3).map((page) => page.kind)).toEqual(["home", "chores", "security"]);
    expect(readyOrder([...all].reverse()).slice(0, 27).every((page) => !readyNeedsLooks(page.kind) || readyNeedsSubjects(page.kind))).toBe(true);
  });

  it("send the style that was picked where a TV would go", () => {
    const style: ReadyLivePage = { ...all.find((page) => page.kind === "style")!, ask: { what: "style", words: "Which style", send: "entity_ids", options: [{ id: "paper", name: "Paper" }, { id: "ink", name: "Ink" }] } };
    expect(readyAsk(style, undefined)).toEqual({ kind: "style", live: true, entity_ids: ["paper"] });
    expect(readyAsk(style, { style: "ink" })).toEqual({ kind: "style", live: true, entity_ids: ["ink"] });
  });
});

describe("the tiles for no single device", () => {
  it("each have a group, and no group is empty", () => {
    const groups = WATCH_ADD_GROUPS.map((group) => ({ key: group.key as string, live: group.cards.filter((card) => card.startsWith("live:")) }));
    for (const face of liveFacesWithoutEntity()) expect(groups.filter((group) => group.live.includes(`live:${face.id}`)).map((group) => group.key), face.id).toEqual([watchLiveGroupOf(face)]);
    for (const group of WATCH_ADD_GROUPS) expect(group.cards, group.key).not.toEqual([]);
  });
});

describe("a search for a look", () => {
  const states = Object.fromEntries([["light.sofa", { supported_color_modes: ["brightness"], brightness: 120 }], ["light.hall", { supported_color_modes: ["brightness"], brightness: 120 }], ["lock.door", {}]].map(([id, attributes]) => [id, { entity_id: id, state: "on", attributes }]));
  const hass = { states } as unknown as HassLike;
  const candidates = [["light.sofa", "Living Room"], ["light.hall", "Hall"], ["lock.door", "Hall"]].map(([entityId, area]) => ({ entityId, name: entityId, area, kind: "Light" })) as never;
  const candle = LIVE_FACES.find((face) => face.name.toLowerCase().includes("night owl"))!;

  it("finds it by its name, with the devices it is for, those of the room first", () => {
    const found = watchAddLooks(candle.name.toUpperCase(), candidates, hass, { room: "Hall", later: true }).find((one) => one.face.id === candle.id)!;
    expect(found.devices.map((one) => one.entityId)).toEqual(["light.hall", "light.sofa"]);
  });

  it("does not find a newer one for an app that cannot draw it, nor by two letters", () => {
    expect(watchAddLooks(candle.name, candidates, hass, { later: false }).map((one) => one.face.id)).not.toContain(candle.id);
    expect(watchAddLooks("ow", candidates, hass, { later: true })).toEqual([]);
  });
});

describe("what an option is picked from", () => {
  const option = (key: string) => ({ key, kind: "sources" }) as unknown as LiveOption;
  const player: LiveEntity = { entity_id: "media_player.den", state: "on", attributes: { source_list: ["HDMI 1", "Radio"] } };
  const later = liveFace("tunerdial")!, older = liveFace("inputs")!;
  const answers = (answer: (type: string) => unknown) => {
    const asked: string[] = [];
    let drawn = 0;
    const connection = { sendMessagePromise: async (message: { type: string }) => { asked.push(message.type); return answer(message.type); } };
    return { asked, drawn: () => drawn, host: { hass: { states: {}, connection } as unknown as HassLike, requestUpdate: () => { drawn += 1; } } };
  };
  const settle = () => new Promise((done) => { setTimeout(done, 0); });

  it("is what Home Assistant can start on a player, stored by name and asked once", async () => {
    const home = answers(() => ({ picks: [{ id: "a", name: "Jazz FM", kind: "radio" }, { id: "b", name: "Jazz FM", kind: "radio" }, { id: "c", name: "Kitchen mix", kind: "playlist" }] }));
    livePicksFor(home.host, later, option("records"), player);
    livePicksFor(home.host, later, option("records"), player);
    await settle();
    expect(home.asked).toEqual(["wrist_assistant/media_picks"]);
    expect(home.drawn()).toBeGreaterThan(0);
    expect(livePicksFor(home.host, later, option("records"), player)).toEqual({ asking: false, picks: [{ value: "Jazz FM", name: "Jazz FM", kind: "radio" }, { value: "Kitchen mix", name: "Kitchen mix", kind: "playlist" }] });
  });

  it("is the player's own list for an older look, and where the ask fails", async () => {
    const own = ["HDMI 1", "Radio"];
    const home = answers(() => { throw new Error("unknown command"); });
    expect(livePicksFor(home.host, older, option("inputs"), player).picks.map((one) => one.value)).toEqual(own);
    expect(home.asked).toEqual([]);
    livePicksFor(home.host, later, option("records"), player);
    await settle();
    expect(livePicksFor(home.host, later, option("records"), player)).toMatchObject({ asking: false });
    expect(livePicksFor(home.host, later, option("records"), player).picks.map((one) => one.value)).toEqual(own);
  });

  it("is the fields with choices of a script, by their keys, and a list's own options", async () => {
    const home = answers(() => ({ fields: [{ key: "size", name: "Cup size", choices: [{ value: "s", name: "Small" }] }, { key: "note", name: "Note", choices: [] }] }));
    const script: LiveEntity = { entity_id: "script.coffee", state: "off", attributes: {} };
    livePicksFor(home.host, later, option("fields"), script);
    await settle();
    expect(livePicksFor(home.host, later, option("fields"), script).picks).toEqual([{ value: "size", name: "Cup size" }]);
    expect(home.asked).toEqual(["wrist_assistant/script_fields_get"]);
    expect(livePicksFor(home.host, later, option("list"), { entity_id: "input_select.mood", state: "Calm", attributes: { options: ["Calm", "Party"] } }).picks.map((one) => one.name)).toEqual(["Calm", "Party"]);
  });
});
