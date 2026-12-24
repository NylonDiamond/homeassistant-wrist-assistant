// What a tile is under the finger (`tileControl`): the choices of each kind,
// the setter, how big a tile has to be, and what each one shows. The same
// numbers are checked in the app (`TileSliderTests`, `TileControlTests`).

import { describe, expect, it } from "vitest";
import tileDevicesTable from "../src/watch-pages/tile-devices.json";
import pageKeys from "../src/watch-pages/page-keys.json";
import type { HassEntityState } from "../src/ha-api.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileDevices } from "../src/watch-pages/model.js";
import {
  WATCH_TILE_CONTROL_KINDS,
  setWatchTileControl,
  watchLightDims,
  watchMusicGroup,
  watchPlayerPlaces,
  watchPlayerTarget,
  watchSpeakerIsIn,
  watchSliderTarget,
  watchStepPlaces,
  watchStepTarget,
  watchTileControl,
  watchTileControlChoices,
  watchTileControlFits,
  watchTileHasControl,
  watchTileIsSlider,
  watchTileSliderTarget,
} from "../src/watch-pages/tile-control-model.js";
import { watchTileControlHelp, watchTileControlNote } from "../src/watch-pages/tile-settings-options.js";

const PAGE = "P", TILE = "T1";
const entity = (entity_id: string, state: string, attributes: Record<string, unknown> = {}) => ({ entity_id, state, attributes }) as unknown as HassEntityState;
const statesOf = (...all: HassEntityState[]) => Object.fromEntries(all.map((e) => [e.entity_id, e]));
const values = (kind: string) => watchTileControlChoices(kind).map((c) => c.value);

describe("the choices", () => {
  it("are the app's values, on kinds both devices draw, and the key is no iPhone extra", () => {
    const declared = (pageKeys as unknown as { enums: { TileControl: string[] } }).enums.TileControl;
    // Which entities can be a live tile is the table of faces' to say.
    const used = new Set([...WATCH_TILE_CONTROL_KINDS.flatMap(values), "live"]);
    expect([...used].sort()).toEqual([...declared].sort());
    for (const kind of WATCH_TILE_CONTROL_KINDS) expect(tileDevices(kind), kind).toEqual(["watch", "iphone"]);
    expect(Object.hasOwn((tileDevicesTable as { keys: object }).keys, "tileControl")).toBe(false);
  });

  it("start with Button, and each kind has its own", () => {
    expect(values("light")).toEqual(["button", "slider"]);
    expect(values("cover")).toEqual(["button", "slider", "steps"]);
    expect(values("climate")).toEqual(["button", "steps"]);
    expect(values("media_player")).toEqual(["button", "slider", "player", "speaker"]);
    expect(values("music_hub")).toEqual(["button", "player", "slider", "search", "favorites"]);
    expect(values("switch")).toEqual([]);
    expect(watchTileControlChoices("cover").at(-1)?.label).toBe("Up and down");
    expect(watchTileControlChoices("climate").at(-1)?.label).toBe("− and +");
  });

  it("leave out a TV drawn as a remote", () => {
    expect(watchTileHasControl({ entityId: "media_player.tv" }, { "media_player.tv": { state: "on", attributes: { device_class: "tv" } } })).toBe(false);
    expect(watchTileHasControl({ entityId: "media_player.a" })).toBe(true);
    expect(watchTileHasControl({ entityId: "switch.a" })).toBe(false);
  });
});

describe("the setter", () => {
  const doc: WatchPagesDocument = { schemaVersion: 1, pages: [{ id: PAGE, name: "Living", items: [
    { id: TILE, entityId: "light.desk" },
    { id: "T2", entityId: "switch.desk" },
  ] }] };
  const tileOf = (d: WatchPagesDocument) => ((d.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!;

  it("writes the choice, removes the key for button, and refuses what the kind has not", () => {
    const slider = setWatchTileControl(doc, PAGE, TILE, "slider");
    expect(tileOf(slider).tileControl).toBe("slider");
    expect(Object.hasOwn(tileOf(setWatchTileControl(slider, PAGE, TILE, "button")), "tileControl")).toBe(false);
    expect(setWatchTileControl(doc, PAGE, TILE, "dial")).toBe(doc);
    expect(setWatchTileControl(doc, PAGE, TILE, "steps")).toBe(doc);
    expect(setWatchTileControl(doc, PAGE, "T2", "slider")).toBe(doc);
  });

  it("reads as button without the key or with a value the kind has not", () => {
    expect(watchTileControl({ entityId: "light.desk" })).toBe("button");
    expect(watchTileControl({ entityId: "light.desk", tileControl: "steps" })).toBe("button");
    expect(watchTileControl({ entityId: "cover.a", tileControl: "steps" })).toBe("steps");
  });
});

describe("the size a tile needs", () => {
  it("is 3 by 3 for a slider and a speaker", () => {
    const light = { entityId: "light.desk", tileControl: "slider" };
    expect(watchTileIsSlider(light, 3, 3)).toBe(true);
    expect(watchTileIsSlider(light, 2, 6)).toBe(false);
    expect(watchTileIsSlider(light, 6, 2)).toBe(false);
    expect(watchTileIsSlider({ entityId: "light.desk" }, 6, 6)).toBe(false);
    expect(watchTileIsSlider({ entityId: "media_player.a", tileControl: "speaker" }, 3, 4)).toBe(true);
  });

  it("is the app's for two buttons and for a player", () => {
    const steps: [number, number, boolean][] = [[5, 2, true], [4, 2, false], [4, 3, true], [3, 3, false], [3, 4, true], [2, 6, false], [12, 1, false]];
    for (const [c, r, fits] of steps) expect(watchTileControlFits("steps", c, r), `${c} by ${r}`).toBe(fits);
    const player: [number, number, boolean][] = [[6, 2, true], [5, 2, false], [8, 3, true], [7, 3, false], [6, 4, true], [4, 5, true], [3, 5, false], [12, 1, false]];
    for (const [c, r, fits] of player) expect(watchTileControlFits("player", c, r), `${c} by ${r}`).toBe(fits);
  });

  it("says why a tile stays a button, and not while it cannot be reached", () => {
    const big = (entityId: string, tileControl = "slider") => ({ entityId, tileControl, colSpan: 6, rowSpan: 6 });
    expect(watchTileControlNote({ ...big("light.a"), rowSpan: 2 }, undefined)).toContain("too small");
    expect(watchTileControlNote({ ...big("climate.a", "steps"), rowSpan: 1 }, undefined)).toContain("5 columns by 2 rows");
    expect(watchTileControlNote(big("light.a"), { state: "on", attributes: { supported_color_modes: ["onoff"] } })).toContain("only turns on and off");
    expect(watchTileControlNote(big("light.a"), { state: "on", attributes: { supported_color_modes: ["hs"] } })).toBeUndefined();
    expect(watchTileControlNote(big("cover.a"), { state: "open", attributes: { supported_features: 3 } })).toContain("only opens and closes");
    expect(watchTileControlNote(big("cover.a", "steps"), { state: "open", attributes: { supported_features: 3 } })).toBeUndefined();
    expect(watchTileControlNote(big("media_player.a"), { state: "on", attributes: { supported_features: 1 } })).toContain("volume");
    expect(watchTileControlNote(big("media_player.a"), { state: "unavailable", attributes: {} })).toBeUndefined();
    expect(watchTileControlNote(big("music_hub.a"), undefined)).toBeUndefined();
    expect(watchTileControlHelp("fan", "slider")).toContain("set the speed");
    expect(watchTileControlHelp("light", "button")).toBe("A tap runs the tile's own tap.");
  });
});

describe("where the parts stand", () => {
  it("puts two buttons beside, under or around the words, and minus first", () => {
    expect(watchStepPlaces(180, 40, true).arrange).toBe("side");
    expect(watchStepPlaces(90, 60, false).arrange).toBe("foot");
    expect(watchStepPlaces(40, 90, false).arrange).toBe("stack");
    const number = watchStepPlaces(180, 40, true), shade = watchStepPlaces(180, 40, false);
    expect(number.down.x).toBeLessThan(number.up.x);
    expect(shade.up.x).toBeLessThan(shade.down.x);
  });

  it("gives a player the buttons its shape has room for", () => {
    const buttons = (w: number, h: number) => watchPlayerPlaces(w, h).slots.map((p) => p.button);
    expect(buttons(100, 40)).toEqual(["playPause"]);
    expect(buttons(180, 40)).toEqual(["playPause", "next"]);
    expect(buttons(180, 22)).toEqual(["previous", "playPause", "next"]);
    expect(watchPlayerPlaces(90, 90).arrange).toBe("big");
    expect(buttons(90, 90)).toEqual(["previous", "playPause", "next"]);
  });
});

describe("what each kind sets (TileSliderTarget)", () => {
  it("reads as the app does", () => {
    const words = (kind: string, state: string, attributes: Record<string, unknown> = {}) => watchSliderTarget(kind, state, attributes)?.words;
    expect(watchSliderTarget("light", "on", { brightness: 128 })).toEqual({ level: 50, words: "50%", quiet: false });
    expect(words("light", "off")).toBe("Off");
    expect(words("light", "on", { supported_color_modes: ["onoff"] })).toBeUndefined();
    expect(watchLightDims({ supported_color_modes: ["color_temp"] })).toBe(true);
    expect(watchLightDims({ color_mode: "onoff" })).toBe(false);
    expect(watchLightDims(undefined)).toBe(true);
    expect(words("fan", "on", { percentage: 66, supported_features: 1 })).toBe("66%");
    expect(words("fan", "off", { percentage: 66 })).toBe("Off");
    expect(watchSliderTarget("fan", "on", { percentage: null, percentage_step: 25 })).toEqual({ level: 25, words: "On", quiet: false });
    expect(words("fan", "on", { supported_features: 8 })).toBeUndefined();
    expect(words("cover", "open", { current_position: 40, supported_features: 15 })).toBe("40%");
    expect(words("cover", "closed", { current_position: 0 })).toBe("Closed");
    expect(words("cover", "open", { current_position: 100 })).toBe("Open");
    expect(words("cover", "opening", { current_position: 40 })).toBe("Opening");
    expect(words("cover", "open", { supported_features: 3 })).toBeUndefined();
    expect(words("valve", "open", { current_position: 60 })).toBe("60%");
    expect(watchSliderTarget("media_player", "playing", { volume_level: 0.35, supported_features: 4 })).toEqual({ level: 35, words: "35%", quiet: false, playing: true });
    expect(watchSliderTarget("media_player", "paused", { volume_level: 0.35 })?.quiet).toBe(true);
    expect(watchSliderTarget("media_player", "playing", { volume_level: 0.35, is_volume_muted: true })).toEqual({ level: 0, words: "Muted", quiet: false, playing: true });
    expect(words("media_player", "off", { supported_features: 4 })).toBe("Off");
    expect(words("media_player", "playing", { supported_features: 1 })).toBeUndefined();
    expect(words("switch", "on")).toBeUndefined();
  });

  it("gives a hub the middle volume of the speakers that play, and a speaker out of the music nothing", () => {
    const hub = { entityId: "music_hub.x", tileControl: "slider", musicHubSpeakerIds: ["media_player.a", "media_player.b", "media_player.c"] };
    const group = ["media_player.b", "media_player.a"];
    const states = statesOf(
      entity("media_player.a", "playing", { volume_level: 0.2, group_members: group }),
      entity("media_player.b", "playing", { volume_level: 0.6, group_members: group }),
      entity("media_player.c", "idle", { volume_level: 1 }),
    );
    expect(watchMusicGroup(hub, states).leader?.entity_id).toBe("media_player.b");
    expect(watchTileSliderTarget(hub, states)?.level).toBe(40);
    const speaker = (id: string) => watchTileSliderTarget({ entityId: id, tileControl: "speaker" }, states);
    expect(speaker("media_player.a")).toEqual({ level: 20, words: "20%", quiet: false });
    expect(speaker("media_player.c")?.words).toBe("Off");
  });

  it("counts a speaker paused by itself out of the music, quiet with its volume", () => {
    const states = statesOf(entity("media_player.d", "paused", { volume_level: 0.4, supported_features: 4 }));
    expect(watchSpeakerIsIn(states["media_player.d"])).toBe(false);
    expect(watchTileSliderTarget({ entityId: "media_player.d", tileControl: "speaker" }, states)).toEqual({ level: 40, words: "40%", quiet: true });
  });
});

describe("what two buttons do now (TileStepTarget)", () => {
  it("stops a shade that moves, and is faint at the end", () => {
    const shade = (state: string, position: number) => watchStepTarget("cover", entity("cover.a", state, { current_position: position, supported_features: 15 }))!;
    expect(shade("opening", 40).up).toEqual({ symbol: "stop.fill", on: true });
    expect(shade("closing", 40).down).toEqual({ symbol: "stop.fill", on: true });
    expect(shade("open", 100).up.on).toBe(false);
    expect(shade("closed", 0).down.on).toBe(false);
    expect(shade("open", 40).value).toBe("40%");
  });

  it("steps a thermostat and a number, and is faint while off", () => {
    const heat = watchStepTarget("climate", entity("climate.a", "heat", { temperature: 70, current_temperature: 68, min_temp: 45, max_temp: 90 }))!;
    expect(heat).toMatchObject({ value: "70°", note: "Now 68°", up: { on: true }, down: { on: true } });
    expect(watchStepTarget("climate", entity("climate.a", "heat_cool", { target_temp_low: 68, target_temp_high: 74 }))!.value).toBe("68–74°");
    expect(watchStepTarget("climate", entity("climate.a", "off", {}))!.up.on).toBe(false);
    const top = watchStepTarget("number", entity("number.a", "10", { min: 0, max: 10, step: 1, unit_of_measurement: "min" }))!;
    expect(top).toMatchObject({ value: "10 min", up: { on: false }, down: { on: true } });
    expect(watchStepTarget("light", entity("light.a", "on"))).toBeUndefined();
  });
});

describe("what a player says (TilePlayerTile)", () => {
  it("names what plays, and how many speakers", () => {
    const states = statesOf(
      entity("media_player.a", "playing", { media_title: "Harvest Moon", media_artist: "Neil Young", entity_picture: "/a.jpg" }),
      entity("media_player.b", "playing", {}),
    );
    const hub = { entityId: "music_hub.x", musicHubSpeakerIds: ["media_player.a", "media_player.b"] };
    expect(watchPlayerTarget(hub, states, "Music")).toEqual({ title: "Harvest Moon", line: "Neil Young · 2 speakers", playing: true, hasMusic: true, art: "/a.jpg" });
    expect(watchPlayerTarget({ entityId: "media_player.b" }, states, "Den")).toMatchObject({ title: "Den", line: "Playing" });
    expect(watchPlayerTarget({ entityId: "media_player.x" }, states, "Den")).toMatchObject({ title: "Den", line: "Nothing playing", hasMusic: false });
  });
});
