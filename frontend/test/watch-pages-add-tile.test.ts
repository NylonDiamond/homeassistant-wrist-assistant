// The Add tile dialog's list without the dialog: which entities it offers,
// that it ranks with the panel's entity search, that a fresh `hass` with new
// state values hands back the very same rows (so the list neither jumps nor
// loses its highlight while Home Assistant ticks), the paging, the
// highlight, and the words.

import { describe, expect, it } from "vitest";
import type { HassEntityState } from "../src/ha-api.js";
import {
  WATCH_ADD_ADDED_TEXT,
  WATCH_ADD_GROUPS,
  WATCH_ADD_GROUP_TITLES,
  WATCH_ADD_KIND_WORDS,
  WATCH_ADD_ROWS,
  WATCH_ADD_SHELF,
  WATCH_ADD_SHELF_MORE,
  WATCH_ADD_VIEW_WORDS,
  WATCH_APP_ADD_BUTTONS,
  WatchAddListCache,
  type WatchAddPoolInput,
  watchAppAdd,
  watchAppAddBlockedText,
  watchAddEmptyText,
  watchAddHighlightIndex,
  watchAddCardFinds,
  watchAddMoreText,
  watchAddOnPageText,
  watchAddShelfCount,
  watchAddNextOpen,
  watchAddPool,
  watchAddRefusalText,
  watchAddResults,
  watchAddRowCount,
  watchAddStep,
  watchAddedCountText,
  watchLeftOutText,
} from "../src/watch-pages/add-tile-list.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileKindLabel, tileKindPlural, tileLabel } from "../src/watch-pages/model.js";
import { type WatchAddRefusal, WATCH_TILE_APP, addNewWatchTile } from "../src/watch-pages/tile-new.js";

function st(entityId: string, state: string, friendly?: string): HassEntityState {
  return {
    entity_id: entityId,
    state,
    attributes: friendly === undefined ? {} : { friendly_name: friendly },
    last_changed: "2026-10-01T08:00:00Z",
    last_updated: "2026-10-01T08:00:00Z",
  };
}

function states(list: HassEntityState[]): Record<string, HassEntityState> {
  return Object.fromEntries(list.map((s) => [s.entity_id, s]));
}

const HOME = states([
  st("light.kitchen", "on", "Kitchen"),
  st("light.porch", "off", "Porch Lamp"),
  st("switch.kettle", "off", "Kettle"),
  st("sensor.kitchen_temperature", "21.5", "Kitchen Temperature"),
  st("binary_sensor.back_door", "off", "Back Door"),
  st("media_player.lounge", "playing", "Lounge"),
  st("sun.sun", "above_horizon", "Sun"),
  st("group.downstairs", "on", "Downstairs"),
  st("light.no_name", "on"),
]);

const REGISTRIES = {
  entities: {
    "light.kitchen": { area_id: "kitchen", device_id: null },
    "switch.kettle": { area_id: null, device_id: "dev_kettle" },
  },
  devices: { dev_kettle: { area_id: "kitchen", name: "Kettle plug" } },
  areas: { kitchen: { name: "Kitchen" } },
};

function input(over: Partial<WatchAddPoolInput> = {}): WatchAddPoolInput {
  return { hass: { states: HOME, ...REGISTRIES }, onPage: new Set(), keep: new Set(), ...over };
}

/** A new `hass` as Home Assistant hands one over: every state a new object,
 * values moved, ids and names the same. */
function ticked(from: Record<string, HassEntityState>): Record<string, HassEntityState> {
  return Object.fromEntries(
    Object.entries(from).map(([id, s]) => [id, { ...s, state: `${s.state}!`, attributes: { ...s.attributes } }]),
  );
}

const ids = (rows: readonly { entityId: string }[]) => rows.map((r) => r.entityId);

describe("the pool", () => {
  it("offers every addable entity not on the page, by name, and counts the rest as left out", () => {
    const pool = watchAddPool(input({ onPage: new Set(["light.kitchen"]) }));
    expect(ids(pool.candidates)).toEqual([
      "binary_sensor.back_door",
      "switch.kettle",
      "sensor.kitchen_temperature",
      "light.no_name",
      "media_player.lounge",
      "light.porch",
    ]);
    // `sun` and `group` have no tile on the watch.
    expect(pool.leftOut).toBe(2);
    expect(ids(pool.onPage)).toEqual(["light.kitchen"]);
  });

  it("names each row's kind in the panel's plural, and takes the area from the registries", () => {
    const pool = watchAddPool(input());
    const byId = new Map(pool.candidates.map((c) => [c.entityId, c]));
    expect(byId.get("light.kitchen")).toMatchObject({ name: "Kitchen", kind: "Lights", area: "Kitchen" });
    // The device's area when the entity has none of its own.
    expect(byId.get("switch.kettle")).toMatchObject({ kind: "Switches", area: "Kitchen" });
    expect(byId.get("binary_sensor.back_door")).toMatchObject({ kind: "Binary sensors" });
    expect(byId.get("binary_sensor.back_door")?.area).toBeUndefined();
    // No friendly name: the search row's name is the id, as in the panel.
    expect(byId.get("light.no_name")?.name).toBe("light.no_name");
  });

  it("lists the kinds by name with how many can still be added", () => {
    const pool = watchAddPool(input({ onPage: new Set(["light.porch"]) }));
    expect(pool.kinds).toEqual([
      { name: "Binary sensors", count: 1 },
      { name: "Lights", count: 2 },
      { name: "Media players", count: 1 },
      { name: "Sensors", count: 1 },
      { name: "Switches", count: 1 },
    ]);
  });

  it("names a kind with the word the Tiles list uses, in plural, and files the voice pieces as one kind", () => {
    const pool = watchAddPool({
      hass: {
        states: states([
          st("person.jesse", "home"),
          st("input_boolean.guest", "off"),
          st("input_datetime.alarm", "07:00:00"),
          st("todo.shopping", "2"),
          st("conversation.home_assistant", "unknown"),
          st("tts.piper", "unknown"),
          st("stt.whisper", "unknown"),
          st("wake_word.openwakeword", "unknown"),
          st("assist_satellite.kitchen", "idle"),
        ]),
      },
      onPage: new Set(),
      keep: new Set(),
    });
    expect(pool.kinds).toEqual([
      { name: "Dates and times", count: 1 },
      { name: "People", count: 1 },
      { name: "To-do lists", count: 1 },
      { name: "Toggles", count: 1 },
      { name: "Voice assistants", count: 5 },
    ]);
    for (const [kind, one, many] of [
      ["person", "Person", "People"],
      ["input_boolean", "Toggle", "Toggles"],
      ["todo", "To-do list", "To-do lists"],
      ["input_datetime", "Date and time", "Dates and times"],
      ["tts", "Voice assistant", "Voice assistants"],
    ]) {
      expect([tileKindLabel(kind!), tileKindPlural(kind!)]).toEqual([one, many]);
    }
    expect(tileKindPlural("water_softener")).toBe("Water softener");
  });

  it("keeps a row added during this search, without counting it", () => {
    const pool = watchAddPool(input({ onPage: new Set(["light.kitchen"]), keep: new Set(["light.kitchen"]) }));
    expect(ids(pool.candidates)).toContain("light.kitchen");
    expect(pool.onPage).toEqual([]);
    expect(pool.kinds.find((k) => k.name === "Lights")?.count).toBe(2);
  });

  it("is empty for a home with nothing", () => {
    const pool = watchAddPool({ hass: { states: {} }, onPage: new Set(), keep: new Set() });
    expect(pool).toEqual({ candidates: [], onPage: [], kinds: [], leftOut: 0 });
  });
});

describe("the rows of a search", () => {
  const pool = watchAddPool(input());

  it("an empty search keeps the order by name", () => {
    expect(ids(watchAddResults(pool.candidates, "", ""))).toEqual(ids(pool.candidates));
    expect(watchAddResults(pool.candidates, "  ", "")).not.toBe(pool.candidates);
  });

  it("ranks as the panel's entity search does: the exact id, then ids, then names, then the room", () => {
    expect(ids(watchAddResults(pool.candidates, "light.porch", ""))).toEqual(["light.porch"]);
    expect(ids(watchAddResults(pool.candidates, "kitchen", ""))).toEqual([
      // Name starts with it.
      "light.kitchen",
      "sensor.kitchen_temperature",
      // Only the room matches.
      "switch.kettle",
    ]);
    expect(ids(watchAddResults(pool.candidates, "lamp porch", ""))).toEqual(["light.porch"]);
  });

  it("narrows to one kind", () => {
    expect(ids(watchAddResults(pool.candidates, "", "Sensors"))).toEqual(["sensor.kitchen_temperature"]);
    expect(ids(watchAddResults(pool.candidates, "", "Binary sensors"))).toEqual(["binary_sensor.back_door"]);
    expect(ids(watchAddResults(pool.candidates, "kitchen", "Lights"))).toEqual(["light.kitchen"]);
  });

  it("has no limit: the dialog pages through them itself", () => {
    const many = states(Array.from({ length: 500 }, (_, i) => st(`light.bulk_${String(i).padStart(3, "0")}`, "on")));
    const big = watchAddPool({ hass: { states: many }, onPage: new Set(), keep: new Set() });
    expect(watchAddResults(big.candidates, "bulk", "")).toHaveLength(500);
  });
});

describe("the cache", () => {
  it("hands back the same pool and rows when only state values moved", () => {
    const cache = new WatchAddListCache();
    const onPage = new Set(["light.kitchen"]);
    const pool = cache.poolFor(input({ onPage }));
    const rows = cache.resultsOf(pool, "k", "");
    const next = cache.poolFor(input({ hass: { states: ticked(HOME), ...REGISTRIES }, onPage: new Set(onPage) }));
    expect(next).toBe(pool);
    expect(cache.resultsOf(next, "k", "")).toBe(rows);
  });

  it("builds again when an entity comes or goes, or a name changes", () => {
    const cache = new WatchAddListCache();
    const pool = cache.poolFor(input());
    const more = { ...HOME, "light.attic": st("light.attic", "off", "Attic") };
    const withAttic = cache.poolFor(input({ hass: { states: more, ...REGISTRIES } }));
    expect(withAttic).not.toBe(pool);
    expect(ids(withAttic.candidates)).toContain("light.attic");
    const renamed = { ...more, "light.attic": st("light.attic", "off", "Loft") };
    const withLoft = cache.poolFor(input({ hass: { states: renamed, ...REGISTRIES } }));
    expect(withLoft).not.toBe(withAttic);
    expect(withLoft.candidates.find((c) => c.entityId === "light.attic")?.name).toBe("Loft");
  });

  it("builds again when the page, the kept rows or a registry change", () => {
    const cache = new WatchAddListCache();
    const pool = cache.poolFor(input());
    const added = cache.poolFor(input({ onPage: new Set(["light.porch"]) }));
    expect(added).not.toBe(pool);
    const kept = cache.poolFor(input({ onPage: new Set(["light.porch"]), keep: new Set(["light.porch"]) }));
    expect(kept).not.toBe(added);
    expect(cache.poolFor(input({ onPage: new Set(["light.porch"]), keep: new Set(["light.porch"]) }))).toBe(kept);
    const areas = { kitchen: { name: "Galley" } };
    const moved = cache.poolFor(input({
      hass: { states: HOME, ...REGISTRIES, areas },
      onPage: new Set(["light.porch"]),
      keep: new Set(["light.porch"]),
    }));
    expect(moved).not.toBe(kept);
    expect(moved.candidates.find((c) => c.entityId === "light.kitchen")?.area).toBe("Galley");
  });

  it("ranks again for another search or kind", () => {
    const cache = new WatchAddListCache();
    const pool = cache.poolFor(input());
    const a = cache.resultsOf(pool, "k", "");
    expect(cache.resultsOf(pool, "ki", "")).not.toBe(a);
    const b = cache.resultsOf(pool, "ki", "Lights");
    expect(ids(b)).toEqual(["light.kitchen"]);
    expect(cache.resultsOf(pool, "ki", "Lights")).toBe(b);
  });
});

describe("paging and the highlight", () => {
  it("draws a page of rows at first, all of a short list, and always the highlighted row", () => {
    expect(WATCH_ADD_ROWS).toBe(60);
    expect(watchAddRowCount(3000, WATCH_ADD_ROWS, 0)).toBe(60);
    expect(watchAddRowCount(25, WATCH_ADD_ROWS, 0)).toBe(25);
    expect(watchAddRowCount(3000, 120, 5)).toBe(120);
    expect(watchAddRowCount(3000, 60, 60)).toBe(120);
    expect(watchAddRowCount(3000, 60, 250)).toBe(300);
    expect(watchAddRowCount(130, 60, 125)).toBe(130);
    expect(watchAddRowCount(0, 60, -1)).toBe(0);
  });

  it("keeps the highlight on its entity, else the first row", () => {
    const rows = [{ entityId: "a.a" }, { entityId: "b.b" }, { entityId: "c.c" }] as never[];
    expect(watchAddHighlightIndex(rows, undefined)).toBe(0);
    expect(watchAddHighlightIndex(rows, "c.c")).toBe(2);
    expect(watchAddHighlightIndex(rows, "gone.gone")).toBe(0);
    expect(watchAddHighlightIndex([], "a.a")).toBe(-1);
  });

  it("moves the highlight inside the list, without wrapping", () => {
    expect(watchAddStep(0, 1, 3)).toBe(1);
    expect(watchAddStep(2, 1, 3)).toBe(2);
    expect(watchAddStep(0, -1, 3)).toBe(0);
    expect(watchAddStep(1, 10, 3)).toBe(2);
    expect(watchAddStep(-1, 1, 0)).toBe(-1);
  });

  it("goes on to the next row that can still be added after an add", () => {
    const rows = ["a.a", "b.b", "c.c", "d.d"].map((entityId) => ({ entityId })) as never[];
    const added = new Set(["c.c"]);
    expect(watchAddNextOpen(rows, 1, (id) => id === "b.b" || added.has(id))).toBe(3);
    expect(watchAddNextOpen(rows, 3, (id) => id === "d.d" || added.has(id))).toBe(1);
    expect(watchAddNextOpen(rows.slice(0, 1), 0, () => true)).toBe(0);
  });
});

describe("words", () => {
  it("says why an add was refused, for every reason", () => {
    const all: Record<WatchAddRefusal, string> = {
      onPage: "Kitchen is already on this page.",
      smartPage: "This page fills itself with tiles, so none can be added by hand.",
      mapPage: "This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.",
      systemPage: "This page belongs to the app, so no tiles can be added to it.",
      noPage: "This page is gone. It may have been deleted somewhere else.",
      badItems: "The tiles on this page could not be read, so adding one would lose them.",
    };
    for (const [code, text] of Object.entries(all)) {
      expect(watchAddRefusalText(code as WatchAddRefusal, "Kitchen")).toBe(text);
    }
    expect(watchAddRefusalText("onPage")).toBe("That entity is already on this page.");
  });

  it("counts the visit and the left out entities", () => {
    // Nothing before the first add: the foot is only the Done button.
    expect(watchAddedCountText(0)).toBe("");
    expect(watchAddedCountText(1)).toBe("1 tile added.");
    expect(watchAddedCountText(3)).toBe("3 tiles added.");
    expect(watchLeftOutText(0)).toBeUndefined();
    expect(watchLeftOutText(1)).toBe("1 entity is left out: the watch has no tile for its kind.");
    expect(watchLeftOutText(12)).toBe("12 entities are left out: the watch has no tile for their kind.");
  });

  it("says how many more rows a press shows", () => {
    expect(watchAddMoreText(12)).toBe("Show 12 more");
    expect(watchAddMoreText(60)).toBe("Show 60 more");
    expect(watchAddMoreText(240)).toBe("Show 60 more (240 left)");
  });

  it("says why the list is empty, naming an entity that is on the page already", () => {
    expect(watchAddEmptyText("", "", 0)).toBe("Every entity the watch has a tile for is on this page already.");
    expect(watchAddEmptyText("zz", "", 5)).toBe("Nothing matches that search.");
    expect(watchAddEmptyText("zz", "Lights", 5)).toBe("Nothing of that kind matches the search.");
    expect(watchAddEmptyText("", "Lights", 5)).toBe("Nothing of that kind is left to add.");
    expect(watchAddEmptyText("kitch", "", 5, [{ name: "Kitchen" }])).toBe("Kitchen is already on this page.");
    expect(watchAddEmptyText("kitch", "", 5, [{ name: "A" }, { name: "B" }])).toBe(
      "The 2 entities that match are already on this page.",
    );
  });

  it("never breaks a sentence with a dash", () => {
    const texts = [
      ...(["onPage", "smartPage", "systemPage", "noPage", "badItems"] as const).map((c) => watchAddRefusalText(c, "X")),
      watchAddedCountText(2),
      watchLeftOutText(2)!,
      watchAddMoreText(200),
      watchAddEmptyText("q", "Lights", 3),
    ];
    for (const t of texts) expect(t).not.toMatch(/[–—]| - /);
  });
});

describe("the other kinds' words", () => {
  it("names each kind as the tile list does, with its tile's icon and one short line", () => {
    const kindOf = { spacer: "spacer", header: "divider", pageLink: "page", peekLink: "show_page", httpAction: "http_action", statusPage: "status_page" } as const;
    for (const [key, words] of Object.entries(WATCH_ADD_KIND_WORDS)) {
      expect(words.label, key).toBe(tileKindLabel(kindOf[key as keyof typeof kindOf]));
      expect(words.hint.length, key).toBeLessThanOrEqual(48);
    }
    expect(WATCH_ADD_KIND_WORDS.peekLink.hint).toBe("Opens a page over this one for a quick look");
    // A spacer and a header carry no symbol; the others carry their tile's.
    expect(Object.values(WATCH_ADD_KIND_WORDS).map((w) => w.icon)).toEqual([
      undefined, undefined, "rectangle.on.rectangle", "rectangle.stack.fill", "network", "list.bullet.rectangle.portrait",
    ]);
  });
});

describe("an empty list and an empty home", () => {
  it("tells a full page from a home with nothing the watch has a tile for", () => {
    expect(watchAddEmptyText("", "", 0, [], 0)).toBe("Home Assistant has no entity the watch has a tile for.");
    expect(watchAddEmptyText("", "", 0, [], 3)).toBe("Every entity the watch has a tile for is on this page already.");
    expect(watchAddEmptyText("", "", 0)).toBe("Every entity the watch has a tile for is on this page already.");
  });

  it("builds an empty pool from a hass with no states yet", () => {
    const pool = watchAddPool({ hass: { states: undefined } as never, onPage: new Set(), keep: new Set() });
    expect(pool).toEqual({ candidates: [], onPage: [], kinds: [], leftOut: 0 });
  });
});

describe("the app tile buttons", () => {
  function player(entityId: string, features: unknown): HassEntityState {
    return { ...st(entityId, "idle"), attributes: { supported_features: features } };
  }

  const MUSIC_HOME = states([
    player("media_player.living_room", 524292),
    player("media_player.den_tv", 4),
    player("media_player.kitchen", 524288),
    player("media_player.bedroom", 1572864),
    // Past 2^32: the grouping bit is read without JavaScript's 32 bit `&`.
    player("media_player.big", 2 ** 33 + 524288),
    player("media_player.odd", "524288"),
    st("light.kitchen", "on", "Kitchen"),
  ]);

  function document(): WatchPagesDocument {
    return { schemaVersion: 1, pages: [{ id: "P1", name: "Main", themeOverride: "neonLagoon", items: [] }] };
  }

  function tilesOf(doc: WatchPagesDocument): WatchPageTile[] {
    return (doc.pages as WatchPage[])[0]!.items as WatchPageTile[];
  }

  it("lists Music, then Template, Assist, Speak, Point control, Leaving, Hush, Lock Up and Home Check, and no Webhook inbox", () => {
    expect(WATCH_APP_ADD_BUTTONS.map((b) => b.label)).toEqual(["Music", "Template", "Assist", "Speak", "Point control", "Leaving", "Hush", "Lock Up", "Home Check"]);
    // The kind's one name, the one the tile list shows; Leaving and Hush are
    // named by their own tile, as the tile list names them.
    const kindOf = { musicHub: "music_hub", template: "template", assist: "assist", speak: "speak_message", pointControl: "point_control" } as const;
    for (const btn of WATCH_APP_ADD_BUTTONS) {
      if (btn.key === "leaving" || btn.key === "hush" || btn.key === "lockup" || btn.key === "check") expect(btn.label).toBe(tileLabel({ entityId: `house.${btn.key}` }));
      else expect(btn.label).toBe(tileKindLabel(kindOf[btn.key]));
    }
    expect(WATCH_APP_ADD_BUTTONS.find((x) => x.key === "speak")?.done).toBe("Added a Speak tile. Pick its speakers in the tile's settings before saving.");
    expect(WATCH_APP_ADD_BUTTONS.map((b) => b.chip)).toEqual(["Media", "Others", "Others", "Others", "Others", "Others", "Others", "Others", "Others"]);
    expect(WATCH_APP_ADD_BUTTONS.some((b) => /inbox|webhook/i.test(b.label))).toBe(false);
  });

  it("makes the adds the case files pin", () => {
    const hass = { states: MUSIC_HOME };
    expect(watchAppAdd("template", hass)).toEqual({ kind: "template" });
    expect(watchAppAdd("pointControl", hass)).toEqual({ kind: "pointControl" });
    expect(watchAppAdd("assist", hass)).toEqual({ kind: "entity", entityId: "assist.voice_hub", picker: "assist" });
    expect(watchAppAdd("speak", hass)).toEqual({ kind: "entity", entityId: "speak_message.voice_hub", picker: "speakMessage" });
    expect(watchAppAdd("leaving", hass)).toEqual({ kind: "entity", entityId: "house.leaving" });
    expect(watchAppAdd("hush", hass)).toEqual({ kind: "entity", entityId: "house.hush" });
    expect(watchAppAdd("lockup", hass)).toEqual({ kind: "entity", entityId: "house.lockup" });
    expect(watchAppAdd("check", hass)).toEqual({ kind: "entity", entityId: "house.check" });
  });

  it("adds Leaving, Hush, Lock Up and Home Check once each per page, with their own name, icon and color", () => {
    let doc = document();
    let n = 0;
    const add = (key: "leaving" | "hush" | "lockup" | "check") => addNewWatchTile(doc, "P1", watchAppAdd(key, { states: MUSIC_HOME }), { newId: () => `h-${n++}` });
    for (const key of ["leaving", "hush", "lockup", "check"] as const) {
      const first = add(key);
      expect(first.refusal, key).toBeUndefined();
      doc = first.document;
      // A second of the same tile is refused, and the page stays as it was.
      const again = add(key);
      expect(again.refusal, key).toBe("onPage");
      expect(again.document, key).toBe(doc);
    }
    expect(tilesOf(doc).map((t) => [t.entityId, t.customLabel, t.icon, t.color])).toEqual([
      ["house.leaving", "Leaving", "figure.walk.departure", "#5E5CE6"],
      ["house.hush", "Hush", "speaker.slash.fill", "#12B5AD"],
      ["house.lockup", "Lock Up", "lock.fill", "#30D158"],
      ["house.check", "Home Check", "exclamationmark.shield.fill", "#FF453A"],
    ]);
    // A tap runs it; no hold slide of its own.
    expect(tilesOf(doc).every((t) => t.singleTapAction === undefined && t.holdSlideActions === undefined)).toBe(true);
    expect(watchAddRefusalText("onPage", "The Hush tile")).toBe("The Hush tile is already on this page.");
  });

  it("gives a music hub the home's media players and lists the ones that can group, by id", () => {
    const add = watchAppAdd("musicHub", { states: MUSIC_HOME });
    expect(add).toEqual({
      kind: "musicHub",
      players: [
        { entityId: "media_player.living_room", supportedFeatures: 524292 },
        { entityId: "media_player.den_tv", supportedFeatures: 4 },
        { entityId: "media_player.kitchen", supportedFeatures: 524288 },
        { entityId: "media_player.bedroom", supportedFeatures: 1572864 },
        { entityId: "media_player.big", supportedFeatures: 2 ** 33 + 524288 },
        { entityId: "media_player.odd", supportedFeatures: 0 },
      ],
    });
    let n = 0;
    const result = addNewWatchTile(document(), "P1", add, { newId: () => `id-${n++}` });
    expect(result.tile?.entityId).toBe("music_hub.ID-0");
    expect(result.tile?.id).toBe("ID-1");
    expect(result.tile?.musicHubSpeakerIds).toEqual([
      "media_player.bedroom",
      "media_player.big",
      "media_player.kitchen",
      "media_player.living_room",
    ]);
    expect(result.tile?.showAlbumArt).toBe(true);
  });

  it("lists the grouping sample as the app does", () => {
    const sample = WATCH_TILE_APP as unknown as {
      musicHub: { groupingSample: { players: { entityId: string; supportedFeatures: number }[]; speakers: string[] } };
    };
    const { players, speakers } = sample.musicHub.groupingSample;
    const result = addNewWatchTile(document(), "P1", { kind: "musicHub", players }, { newId: () => "x" });
    expect(result.tile?.musicHubSpeakerIds).toEqual(speakers);
  });

  it("writes [] for a home with no player that can group, or no states yet", () => {
    for (const hass of [{ states: states([player("media_player.tv", 4)]) }, { states: undefined as never }]) {
      const result = addNewWatchTile(document(), "P1", watchAppAdd("musicHub", hass), { newId: () => "x" });
      expect(result.tile?.musicHubSpeakerIds).toEqual([]);
    }
  });

  it("adds every app tile but Leaving, Hush, Lock Up and Home Check more than once to the same page", () => {
    let doc = document();
    let n = 0;
    for (const b of WATCH_APP_ADD_BUTTONS.filter((x) => x.key !== "leaving" && x.key !== "hush" && x.key !== "lockup" && x.key !== "check")) {
      for (let i = 0; i < 2; i += 1) {
        const result = addNewWatchTile(doc, "P1", watchAppAdd(b.key, { states: MUSIC_HOME }), { newId: () => `n-${n++}` });
        expect(result.refusal, b.key).toBeUndefined();
        doc = result.document;
      }
    }
    expect(tilesOf(doc).map((t) => String(t.entityId).split(".")[0])).toEqual([
      "music_hub", "music_hub", "template", "template", "assist", "assist",
      "speak_message", "speak_message", "point_control", "point_control",
    ]);
    expect(tilesOf(doc)[6]!.speakMessageOutputMode).toBe("configuredSpeakers");
    expect(tilesOf(doc)[4]!.speakMessageOutputMode).toBeUndefined();
  });

  it("turns Music Hub off only when Music Assistant is known to be missing", () => {
    const words = "The Music tile needs the Music Assistant integration in Home Assistant.";
    expect(watchAppAddBlockedText("musicHub", undefined)).toBeUndefined();
    expect(watchAppAddBlockedText("musicHub", false)).toBe(words);
    expect(watchAppAddBlockedText("musicHub", true)).toBeUndefined();
    for (const b of WATCH_APP_ADD_BUTTONS.filter((x) => x.key !== "musicHub")) {
      for (const music of [undefined, false, true]) expect(watchAppAddBlockedText(b.key, music)).toBeUndefined();
    }
  });

  it("gives each button its tile's icon and one short line", () => {
    expect(WATCH_APP_ADD_BUTTONS.map((b) => b.icon)).toEqual([
      "music.note.house", "chevron.left.forwardslash.chevron.right", "waveform.and.mic", "message.and.waveform", "hand.point.up.left",
      "figure.walk.departure", "speaker.slash.fill", "lock.fill", "exclamationmark.shield.fill",
    ]);
    for (const b of WATCH_APP_ADD_BUTTONS) expect(b.hint.length, b.key).toBeLessThanOrEqual(48);
  });

  it("never breaks a sentence with a dash", () => {
    const texts = [
      ...WATCH_APP_ADD_BUTTONS.flatMap((b) => [b.done, b.hint]),
      ...Object.values(WATCH_ADD_KIND_WORDS).map((w) => w.hint),
      watchAppAddBlockedText("musicHub", false)!,
    ];
    for (const t of texts) expect(t).not.toMatch(/[–—]| - /);
  });
});

// ── the Add a tile view's cards ──────────────────────────────────────────

describe("the view's groups", () => {
  it("are Go somewhere with Layout beside it, the whole house, Do something and Show something", () => {
    expect(WATCH_ADD_GROUPS.map((g) => WATCH_ADD_GROUP_TITLES[g.key])).toEqual([
      "Go somewhere",
      "Layout",
      "For the whole house",
      "Do something",
      "Show something",
    ]);
    expect(WATCH_ADD_GROUPS.find((g) => g.key === "go")?.cards).toEqual(["pageLink", "peekLink", "statusPage"]);
    expect(WATCH_ADD_GROUPS.find((g) => g.key === "layout")?.cards).toEqual(["spacer", "header"]);
    expect(WATCH_ADD_GROUPS.find((g) => g.key === "house")?.cards).toEqual(["leaving", "hush", "lockup", "check"]);
  });

  it("say plain words, with no dash", () => {
    for (const text of [...Object.values(WATCH_ADD_GROUP_TITLES), ...Object.values(WATCH_ADD_VIEW_WORDS), WATCH_ADD_ADDED_TEXT]) {
      expect(text).not.toMatch(/[–—]| - /);
    }
    expect(WATCH_ADD_VIEW_WORDS.title).toBe("Add a tile");
    expect(WATCH_ADD_VIEW_WORDS.back).toBe("Page");
  });
});

describe("the search of the kinds", () => {
  const spacer = WATCH_ADD_KIND_WORDS.spacer;

  it("finds every kind while nothing is typed", () => {
    expect(watchAddCardFinds("", spacer, "Layout")).toBe(true);
    expect(watchAddCardFinds("   ", spacer, "Layout")).toBe(true);
  });

  it("finds a kind by its name, its line or its group, whatever the case, every word", () => {
    expect(watchAddCardFinds("SPACER", spacer, "Layout")).toBe(true);
    expect(watchAddCardFinds("empty space", spacer, "Layout")).toBe(true);
    expect(watchAddCardFinds("layout", spacer, "Layout")).toBe(true);
    expect(watchAddCardFinds("spacer kitchen", spacer, "Layout")).toBe(false);
    expect(watchAddCardFinds("lamp", spacer, "Layout")).toBe(false);
  });
});

describe("what a card says about the page", () => {
  it("is nothing while the page has none", () => {
    expect(watchAddOnPageText(0, true)).toBe("");
    expect(watchAddOnPageText(0, false)).toBe("");
  });

  it("is On the page for a kind a page holds once, and a count for the others", () => {
    expect(watchAddOnPageText(1, true)).toBe("On the page");
    expect(watchAddOnPageText(1, false)).toBe("1 on the page");
    expect(watchAddOnPageText(2, false)).toBe("2 on the page");
    expect(WATCH_ADD_ADDED_TEXT).toBe("Added");
  });
});

describe("the shelf of device cards", () => {
  it("is seven cards and the card that says how many are left", () => {
    expect(WATCH_ADD_SHELF).toBe(7);
    expect(watchAddShelfCount(98, WATCH_ADD_SHELF, -1)).toBe(7);
    expect(watchAddShelfCount(5, WATCH_ADD_SHELF, -1)).toBe(5);
  });

  it("draws one card left over, never a card that says 1 more", () => {
    expect(watchAddShelfCount(8, WATCH_ADD_SHELF, -1)).toBe(8);
    expect(watchAddShelfCount(9, WATCH_ADD_SHELF, -1)).toBe(7);
  });

  it("grows by Show more, and far enough to hold the highlighted card", () => {
    expect(watchAddShelfCount(98, WATCH_ADD_SHELF + WATCH_ADD_SHELF_MORE, -1)).toBe(31);
    expect(watchAddShelfCount(98, WATCH_ADD_SHELF, 40)).toBe(41);
    expect(watchAddShelfCount(98, WATCH_ADD_SHELF, 96)).toBe(98);
  });
});
