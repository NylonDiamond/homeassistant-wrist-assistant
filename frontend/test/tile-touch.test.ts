// What a tap, a slide and a hold of a tile say, offer and write. The apps have
// the same cases (app repo docs/tile_touch_contract_2026-12.md).

import { describe, expect, it } from "vitest";

import type { HassLike } from "../src/ha-api.js";
import { touchFor } from "../src/version.js";
import { liveFace } from "../src/watch-pages/live-tiles.js";
import { tileSlide, withSlideWay } from "../src/watch-pages/look-does.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { setWatchTileEntity } from "../src/watch-pages/tile-entity.js";
import {
  DEVICE, NOTHING, QUICK_MENU, TOUCH_WORDS, USUAL, asksByItself, clearTouches, deviceDoes, deviceModes, keepTap, pressRow, pressStored, pressTakes, setPress, sharedRow, slideRow,
  slideTakes, touchNeeds, touchOldNote, touchRows, touchWords, touchable, usualTap,
} from "../src/watch-pages/tile-touch.js";

const state = (entity_id: string, value: string, attributes: Record<string, unknown> = {}) => [entity_id, { entity_id, state: value, attributes }] as const;
const HASS = {
  states: Object.fromEntries([
    state("light.full", "on", { supported_color_modes: ["color_temp", "xy"] }), state("light.onoff", "on", { supported_color_modes: ["onoff"] }),
    state("switch.tv", "on"), state("lock.front", "locked"), state("sensor.outside", "12"), state("camera.porch", "idle"), state("scene.film", "2026-01-01"),
    state("cover.shade", "open", { supported_features: 15, device_class: "shade" }), state("cover.garage", "closed", { supported_features: 15, device_class: "garage" }),
    state("media_player.tv", "playing", { supported_features: 4 }), state("climate.den", "heat", { supported_features: 1 }), state("alarm_control_panel.home", "disarmed"),
  ]),
  devices: {}, areas: {}, entities: {},
} as unknown as HassLike;
const tile = (entityId: string, more: Record<string, unknown> = {}): WatchPageTile => ({ id: "T", entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 6, ...more }) as unknown as WatchPageTile;
const live = (entityId: string, more: Record<string, unknown> = {}) => tile(entityId, { tileControl: "live", ...more });
const rows = (one: WatchPageTile) => touchRows(HASS, one)!;
const doc = (one: WatchPageTile): WatchPagesDocument => ({ schemaVersion: 1, pages: [{ id: "P", name: "Den", items: [one] }] }) as unknown as WatchPagesDocument;
const first = (document: WatchPagesDocument): Record<string, unknown> => ((document.pages as WatchPage[])[0]!.items as unknown[])[0] as Record<string, unknown>;
const menu = (options: readonly { value: string; label: string; usual?: boolean }[]) => options.map((o) => `${o.label}${o.usual ? " *" : ""}`);

it("only a tile of a device has the rows", () => {
  for (const id of ["light.full", "sensor.outside", "camera.porch", "music_hub.main", "live.clock"]) expect(touchable(tile(id)), id).toBe(true);
  for (const id of ["divider.a", "spacer.a", "designer.a", "page.a", "point_control.a", "assist.a", "speak_message.a", "http_action.a", "macro.a", "house.a", "home_map.a", "map.a", "chart.a", "template.a", "text_field.a", "web.a", "multicam.a"]) {
    expect(touchable(tile(id)), id).toBe(false);
    expect(touchRows(HASS, tile(id)), id).toBeUndefined();
  }
});

describe("the words", () => {
  it("say toggle by the kind", () => {
    for (const [id, words] of [["light.a", "Turn on or off"], ["automation.a", "Turn on or off"], ["cover.a", "Open or close"], ["valve.a", "Open or close"], ["lock.a", "Lock or unlock"], ["media_player.a", "Play or pause"], ["vacuum.a", "Start or stop"], ["lawn_mower.a", "Start or stop"], ["timer.a", "Start or pause"]] as const) {
      expect(touchWords(id, "toggle"), id).toBe(words);
    }
  });
  it("are the same for the rest on every kind", () => {
    for (const id of ["light.a", "camera.a", "sensor.a"]) expect(["openControl", NOTHING, DEVICE, QUICK_MENU, USUAL].map((one) => touchWords(id, one)), id).toEqual(["Open controls", "Nothing", "Another device…", "Quick menu", "Usual"]);
  });
});

describe("the tap", () => {
  it("lists the usual first, and nothing twice", () => {
    expect(menu(rows(tile("light.full")).tap.options)).toEqual(["Turn on or off *", "Open controls", "Quick menu", "Another device…", "Nothing"]);
    for (const id of Object.keys(HASS.states)) {
      const { options, usual } = rows(tile(id)).tap;
      expect(options[0]!.value, id).toBe(usual);
      expect(new Set(options.map((o) => o.value)).size, id).toBe(options.length);
    }
  });

  it("of a design is its sentence, or a plain toggle", () => {
    const says = (tap: string) => usualTap(live("light.full"), { ...liveFace("light")!, tap });
    expect(says("Turns it on or off.")).toEqual({ value: "toggle" });
    expect(says("A lamp: that lamp. Elsewhere: Turns it on or off.")).toEqual({ value: "toggle" });
    expect(says("Opens the list.")).toEqual({ value: USUAL, says: "Opens the list." });
  });

  it("reads the new key, then the old one where the tile has no design", () => {
    expect(rows(tile("light.full", { singleTapAction: "openControl" })).tap.value).toBe("openControl");
    expect(rows(tile("light.full", { singleTapAction: "openControl", tapDoes: { do: "none" } })).tap.value).toBe("none");
    expect(rows(live("light.full", { singleTapAction: "openControl" })).tap.value).toBe("toggle");
    expect(rows(live("light.full", { tapDoes: { do: "openControl" } })).tap.value).toBe("openControl");
  });

  it("passes over what it cannot read", () => {
    for (const odd of ["none", 3, null, {}, { do: 4 }, { do: "dance" }, { do: "openCover" }, { do: "device" }, { do: "device", entityId: "" }, { do: "device", entityId: "lock.front", mode: "dance" }]) {
      expect(pressStored(tile("light.full", { tapDoes: odd }), "tap"), JSON.stringify(odd)).toBeUndefined();
    }
    expect(pressStored(tile("light.full", { tapDoes: { do: "device", entityId: "lock.front" } }), "tap")).toEqual({ do: "device", entityId: "lock.front", mode: "toggle" });
  });

  it("writes the old key beside it where an older app knows the action", () => {
    const write = (does: Parameters<typeof setPress>[4], one = tile("light.full", { singleTapAction: "none" })) => first(setPress(doc(one), "P", "T", "tap", does));
    expect(write({ do: "openControl" })).toMatchObject({ tapDoes: { do: "openControl" }, singleTapAction: "openControl" });
    expect(write({ do: QUICK_MENU })).toMatchObject({ tapDoes: { do: QUICK_MENU } });
    for (const does of [{ do: QUICK_MENU }, deviceDoes("lock.front", "Front"), undefined]) expect(write(does)).not.toHaveProperty("singleTapAction");
    expect(write(undefined)).not.toHaveProperty("tapDoes");
  });

  it("goes along into a design, once", () => {
    const old = tile("light.full", { singleTapAction: "openControl" });
    expect(first(keepTap(doc(old), "P", "T", old))).toMatchObject({ tapDoes: { do: "openControl" } });
    for (const one of [tile("light.full"), live("light.full", { singleTapAction: "openControl" })]) expect(first(keepTap(doc(one), "P", "T", one))).not.toHaveProperty("tapDoes");
  });
});

describe("the hold", () => {
  it("opens the controls, or what was picked", () => {
    expect(menu(rows(tile("light.full")).hold.options)).toEqual(["Open controls *", "Turn on or off", "Quick menu", "Another device…", "Nothing"]);
    expect(rows(live("light.full", { holdDoes: { do: QUICK_MENU } })).hold.value).toBe(QUICK_MENU);
    const one = first(setPress(doc(tile("light.full")), "P", "T", "hold", { do: "none" }));
    expect(one).toMatchObject({ holdDoes: { do: "none" } });
    expect(one).not.toHaveProperty("singleTapAction");
  });

  it("and the tap of a tile with no device are its own, another device or nothing", () => {
    const row = pressRow(live("live.clock", { holdDoes: { do: QUICK_MENU } }), "hold", undefined);
    expect([menu(row.options), row.value]).toEqual([["Usual *", "Another device…", "Nothing"], USUAL]);
    expect(menu(pressRow(live("live.clock"), "tap", undefined).options)).toEqual(["Usual *", "Another device…", "Nothing"]);
  });
});

describe("another device", () => {
  it("does what makes sense, the first by itself", () => {
    const modes = (id: string) => deviceModes(id).map((m) => m.value);
    expect(modes("scene.a")).toEqual(["activate"]);
    expect(modes("script.a")).toEqual(["run"]);
    expect(modes("automation.a")).toEqual(["trigger"]);
    expect(modes("button.a")).toEqual(["press"]);
    expect(modes("lock.a")).toEqual(["toggle", "lock", "unlock"]);
    expect(modes("cover.a")).toEqual(["toggle", "open", "close", "stop"]);
    expect(modes("media_player.a")).toEqual(["playPause", "nextTrack", "previousTrack", "mute"]);
    expect(modes("vacuum.a")).toEqual(["start", "pause", "returnToBase"]);
    expect(modes("lawn_mower.a")).toEqual(["start", "pause", "dock"]);
    expect(modes("light.a")).toEqual(["toggle", "turnOn", "turnOff"]);
    expect(deviceDoes("media_player.a", "TV")).toEqual({ do: DEVICE, entityId: "media_player.a", mode: "playPause", name: "TV" });
    expect(pressTakes("sensor.a")).toBe(false);
  });

  it("slides only what a slide can set, and never a door", () => {
    expect(["light.full", "cover.shade", "media_player.tv", "climate.den"].map((id) => slideTakes(HASS, id))).toEqual([true, true, true, true]);
    expect(["cover.garage", "lock.front", "switch.tv", "light.onoff"].map((id) => slideTakes(HASS, id))).toEqual([false, false, false, false]);
  });

  it("is a way of a slide on any tile", () => {
    const on = { entityId: "light.full", sets: "brightness" };
    const read = (slide: unknown) => { const s = tileSlide(HASS, tile("switch.tv", { slide }))!; return [s.on, s.up, s.side]; };
    expect(read({ on: true, up: DEVICE, side: "none", upOn: on })).toEqual([true, DEVICE, "none"]);
    // The same twice is fine: they are two devices.
    expect(read({ on: true, up: DEVICE, side: DEVICE, upOn: on, sideOn: { entityId: "cover.shade", sets: "open" } })).toEqual([true, DEVICE, DEVICE]);
    // The colors have no design of their own, and slide all the same.
    expect(read({ on: true, up: DEVICE, side: "none", upOn: { entityId: "light.full", sets: "color" } })).toEqual([true, DEVICE, "none"]);
    for (const odd of [undefined, {}, { entityId: "light.full" }, { entityId: "light.full", sets: "volume" }, { entityId: "cover.garage", sets: "open" }]) {
      expect(read({ on: true, up: DEVICE, side: "none", upOn: odd }), JSON.stringify(odd)).toEqual([false, "none", "none"]);
    }
    expect(withSlideWay({ on: true, up: "brightness", side: "warmth" }, "side", DEVICE, on)).toEqual({ on: true, up: "brightness", side: DEVICE, sideOn: on });
    expect(withSlideWay({ on: true, up: "brightness", side: DEVICE, sideOn: on }, "side", "brightness")).toEqual({ on: true, up: DEVICE, upOn: on, side: "brightness" });
  });
});

describe("the slides", () => {
  const slides = (one: WatchPageTile) => (["up", "side"] as const).map((side) => { const row = slideRow(rows(one).slide!, side); return [row.value, menu(row.options)]; });
  it("list what the device has, another device and nothing, the usual marked", () => {
    expect(slides(live("light.full"))).toEqual([["brightness", ["Brightness *", "Warmth", "Color", "Another device…", "Nothing"]], ["warmth", ["Brightness", "Warmth *", "Color", "Another device…", "Nothing"]]]);
    expect(slides(tile("switch.tv"))).toEqual([["none", ["Another device…", "Nothing *"]], ["none", ["Another device…", "Nothing *"]]]);
    // Stored off is nothing both ways.
    expect(slides(live("light.full", { slide: { on: false, up: "brightness", side: "warmth" } })).map(([value]) => value)).toEqual(["none", "none"]);
  });

  it("are not on steps, and stay as they are on a lock or a door", () => {
    expect(rows(tile("climate.den", { tileControl: "steps" })).slide).toBeUndefined();
    for (const id of ["lock.front", "cover.garage", "alarm_control_panel.home"]) expect([rows(tile(id)).slide?.fixed, rows(tile(id)).guarded], id).toEqual([true, true]);
    expect(rows(tile("light.full")).guarded).toBe(false);
  });

  it("need room on a tile with no design", () => {
    expect(rows(tile("light.full", { colSpan: 3, rowSpan: 2 })).small).toBe(true);
    expect([rows(tile("light.full")).small, rows(live("light.full", { colSpan: 3, rowSpan: 2 })).small, rows(tile("lock.front", { colSpan: 2, rowSpan: 2 })).small]).toEqual([false, false, false]);
  });
});

describe("back to the usual", () => {
  const changed = (one: WatchPageTile) => rows(one).changed;
  it("is there while something differs", () => {
    for (const more of [{}, { tapDoes: { do: "toggle" } }, { slide: { on: true, up: "brightness", side: "warmth" } }]) expect(changed(live("light.full", more)), JSON.stringify(more)).toBe(false);
    for (const more of [{ tapDoes: { do: "none" } }, { holdDoes: { do: "toggle" } }, { slide: { on: true, up: "color", side: "warmth" } }, { slide: { on: false } }]) expect(changed(live("light.full", more)), JSON.stringify(more)).toBe(true);
    expect(changed(tile("light.full", { singleTapAction: "openControl" }))).toBe(true);
    // A slider slides one way by itself, and a new one starts with a second.
    expect([changed(tile("light.full", { tileControl: "slider" })), changed(tile("light.full", { tileControl: "slider", slide: { on: true, up: "brightness", side: "warmth" } })), changed(tile("light.full", { tileControl: "slider", slide: { on: true, up: "brightness", side: "color" } }))]).toEqual([false, false, true]);
  });

  it("clears all four", () => {
    const one = tile("light.full", { tapDoes: { do: "none" }, singleTapAction: "none", holdDoes: { do: "none" }, slide: { on: false }, color: "#FF0000" });
    expect(first(clearTouches(doc(one), "P", "T"))).toEqual(tile("light.full", { color: "#FF0000" }));
  });
});

it("another device in the tile keeps them for its own kind alone", () => {
  const one = tile("light.full", { tapDoes: { do: "none" }, holdDoes: { do: "none" }, slide: { on: true, up: "color", side: "none" } });
  const swapped = (entityId: string) => first(setWatchTileEntity(doc(one), "P", "T", { entityId }, { entityId: "light.full" }));
  expect(swapped("light.onoff")).toMatchObject({ tapDoes: { do: "none" }, holdDoes: { do: "none" }, slide: { up: "color" } });
  for (const key of ["tapDoes", "holdDoes", "slide"]) expect(swapped("switch.tv")).not.toHaveProperty(key);
});

it("asks first by itself where a pick opens a lock or a door", () => {
  const asks = (one: WatchPageTile) => asksByItself(HASS, one);
  const far = (entityId: string, mode: string) => ({ do: DEVICE, entityId, mode });
  expect(asks(tile("light.full", { tapDoes: far("lock.front", "unlock") }))).toBe(true);
  expect(asks(tile("light.full", { holdDoes: far("cover.garage", "toggle") }))).toBe(true);
  expect(asks(tile("light.full", { tapDoes: far("lock.front", "lock") }))).toBe(false);
  expect(asks(tile("light.full", { tapDoes: far("cover.shade", "open") }))).toBe(false);
  expect(asks(live("lock.front", { tapDoes: { do: "toggle" } }))).toBe(true);
  expect(asks(live("cover.garage", { holdDoes: { do: "toggle" } }))).toBe(true);
  expect(asks(tile("light.full"))).toBe(false);
  // A plain tile's own tap too, and a design's own where the design wants it.
  expect(["toggle", "openCover", "closeCover", "openControl", undefined].map((singleTapAction) => asks(tile("cover.garage", { singleTapAction })))).toEqual([true, true, false, false, false]);
  expect([asks(tile("cover.shade", { singleTapAction: "toggle" })), asks(live("cover.garage", { singleTapAction: "toggle" }))]).toEqual([false, false]);
});

describe("an older app", () => {
  it("reads them from its build", () => {
    expect([touchFor("3.3.0", "12"), touchFor("3.3.0", "11"), touchFor("3.4.0", "1"), touchFor("3.3.0", "9", true), touchFor("3.3.0", "8", true)]).toEqual([true, false, true, true, false]);
  });

  it("is named only for what it does not do", () => {
    const needs = (one: WatchPageTile) => { const { touch, slides } = touchNeeds(one, rows(one)); return [touch, slides]; };
    expect(needs(tile("light.full"))).toEqual([false, false]);
    expect(needs(tile("light.full", { tapDoes: { do: "openControl" }, singleTapAction: "openControl" }))).toEqual([false, false]);
    expect(needs(live("light.full", { tapDoes: { do: "openControl" }, singleTapAction: "openControl" }))).toEqual([true, false]);
    expect(needs(tile("light.full", { holdDoes: { do: "none" } }))).toEqual([true, false]);
    expect(needs(tile("light.full", { slide: { on: true, up: "color", side: "none" } }))).toEqual([false, true]);
    expect(needs(tile("light.full", { slide: { on: true, up: DEVICE, side: "none", upOn: { entityId: "cover.shade", sets: "open" } } }))).toEqual([true, true]);
  });

  it("has one line", () => {
    expect(touchOldNote([])).toBeUndefined();
    expect(touchOldNote(["Phone", "Phone"])).toBe("Phone needs a newer HouseLit for this. Until then the tile works the old way there.");
    expect(touchOldNote(["Phone", "Watch"])).toBe("Phone and Watch need a newer HouseLit for this. Until then the tile works the old way there.");
  });
});

describe("several tiles", () => {
  const tap = (...tiles: WatchPageTile[]) => sharedRow(tiles.map((one) => rows(one).tap));
  it("offer what all can do, and are Mixed where they differ", () => {
    expect(tap(tile("light.full"), tile("switch.tv")).value).toBe("toggle");
    expect(tap(tile("light.full"), tile("light.onoff", { tapDoes: { do: "none" } })).value).toBeUndefined();
    const both = tap(tile("light.full"), tile("cover.shade"));
    expect(menu(both.options)).toContain(rows(tile("cover.shade")).tap.usual === "toggle" ? "Toggle *" : "Usual");
    expect(menu(both.options)).not.toContain("Open");
  });

  it("have one device only where all have it", () => {
    const far = { tapDoes: { do: DEVICE, entityId: "scene.film", mode: "activate" } };
    expect(tap(tile("light.full", far), tile("switch.tv", far)).device).toMatchObject({ entityId: "scene.film", mode: "activate" });
    expect(tap(tile("light.full", far), tile("switch.tv")).device).toBeUndefined();
  });

  it("keep the slides of two designs apart", () => {
    const up = (...tiles: WatchPageTile[]) => menu(sharedRow(tiles.map((one) => slideRow(rows(one).slide!, "up"))).options);
    // Their usual ones differ too, so "Usual" gives each its own.
    expect(up(live("light.full"), tile("switch.tv"))).toEqual(["Usual", "Another device…", "Nothing"]);
  });
});

it("the lines are the ones of the apps", () => {
  expect(TOUCH_WORDS).toMatchObject({ tap: "Tap", up: "Slide up or down", side: "Slide left or right", hold: "Keep holding", back: "Back to the usual", small: "Make the tile bigger to slide on it.", either: "Left or right does the same while it is set to Nothing." });
});
