// The stills of the other looks of locks, garages, players and TVs: what each
// says of the home, and what it leaves out where the home does not say it.

import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveDevice, type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import { doorsWords, garageWords, liftOf, shortDoors } from "../src/watch-pages/live/entries.js";
import { inKey, sizeFor, wholeWords, wordsWidth } from "../src/watch-pages/live/fit.js";
import { doorOf } from "../src/watch-pages/live/lock.js";
import { inputIcon, soundOf, speakersOf } from "../src/watch-pages/live/sound.js";
import { livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

const FACES = ["garagedoor", "bolt", "letin", "alldoors", "record", "knob", "speakers", "tvrockers", "inputs"];
const GRID = { iphone: [361, 10, 32.6], watch: [198, 4, 16.3] } as const;
type States = Record<string, LiveEntity>;

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const is = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes });

/** What a face draws for an entity, or for picked ones, in a home of these. */
function drawn(id: string, given: { entity?: string; states?: States; live?: Record<string, unknown>; device?: LiveDevice; size?: readonly [number, number]; rooms?: Record<string, string>; devices?: Record<string, string> } = {}) {
  const face = liveFace(id)!;
  const device = given.device ?? "iphone";
  const [cols, rows] = given.size ?? face.size[device].drawn[0]!;
  const [width, gap, row] = GRID[device];
  const tile = { ...face.example, id: "T", entityId: given.entity ?? face.example.entityId, colSpan: cols, rowSpan: rows, gridCol: 0, gridRow: 0, tileControl: "live", live: { face: id, ...given.live } } as WatchPageTile;
  const states = given.states ?? (LIVE_STATES as States);
  const home = given.states === undefined ? LIVE_HOME : { areas: Object.fromEntries(Object.values(given.rooms ?? {}).map((name) => [name, { name }])), devices: {}, entities: Object.fromEntries(Object.keys(states).map((one) => [one, { area_id: given.rooms?.[one] ?? null, device_id: given.devices?.[one] ?? null }])) };
  const picture = livePicture({ tile, face, device, width: (cols * (width + gap)) / 12 - gap, height: rows * row - gap, states, home });
  return { ...picture, words: text(picture.body) };
}
const one = (id: string, entity: LiveEntity, more: Parameters<typeof drawn>[1] = {}) => drawn(id, { entity: entity.entity_id, states: { [entity.entity_id]: entity }, ...more });

describe("every one of them", () => {
  it("draws at every size with a home, an empty one, a gone entity and none", () => {
    for (const id of FACES) {
      const face = liveFace(id)!;
      for (const device of ["iphone", "watch"] as const) for (const size of face.size[device].drawn) {
        for (const given of [{}, { states: {} }, { states: { [String(face.example.entityId)]: is(String(face.example.entityId), "unavailable") } }]) {
          const { words, vars } = drawn(id, { ...given, device, size });
          expect(words, `${id} ${device} ${size}`).not.toMatch(/undefined|NaN|\[object|[–—]/);
          expect(vars, id).toMatch(/^--c:#/);
          expect(words, id).not.toMatch(/data-hit/);
        }
      }
    }
  });

  it("says Offline of one that is gone, on both devices", () => {
    for (const id of ["garagedoor", "bolt", "letin", "record", "knob", "inputs"]) for (const device of ["iphone", "watch"] as const) {
      const domain = String(liveFace(id)!.example.entityId).split(".")[0];
      const { words, cls } = one(id, is(`${domain}.x`, "unavailable"), { device });
      expect(words, `${id} ${device}`).toContain("Offline");
      expect(cls).toContain("gone");
    }
  });
});

describe("the doors", () => {
  it("roll up as far as the garage is open, and need no number for it", () => {
    expect(liftOf(is("cover.g", "open", { current_position: 40 }))).toBe(0.4);
    expect(liftOf(is("cover.g", "opening"))).toBe(1);
    expect(liftOf(is("cover.g", "closed"))).toBe(0);
    expect(liftOf(is("cover.g", "unavailable", { current_position: 40 }))).toBe(0);
    expect(one("garagedoor", is("cover.g", "open", { current_position: 40 })).words).toContain("translateY(-36.0%)");
    // No car stands in it: the tile knows of none.
    expect(one("garagedoor", is("cover.g", "open")).words).not.toContain("car");
  });

  it("turn the bolt when it is open, and warn of a door that stands open", () => {
    expect(one("bolt", is("lock.a", "locked")).words).toContain("rotate(0deg)");
    expect(one("bolt", is("lock.a", "unlocked")).words).toContain("rotate(90deg)");
    const states = { "lock.a": is("lock.a", "locked"), "binary_sensor.a": is("binary_sensor.a", "on", { device_class: "door" }) };
    const ajar = drawn("bolt", { entity: "lock.a", states, devices: { "lock.a": "d", "binary_sensor.a": "d" } });
    expect(ajar.words).toContain("Locked, door open");
    expect(ajar.vars).toContain("#ff9f0a");
  });

  it("say Closed only of a door a sensor watches, and never when it locks again", () => {
    expect(one("letin", is("lock.a", "locked")).words).not.toContain("Closed");
    const states = { "lock.a": is("lock.a", "locked"), "binary_sensor.a": is("binary_sensor.a", "off", { device_class: "door" }) };
    expect(drawn("letin", { entity: "lock.a", states, devices: { "lock.a": "d", "binary_sensor.a": "d" } }).words).toContain("Closed, locked");
    const open = one("letin", is("lock.a", "unlocked")).words;
    expect(open).toContain("Lock now");
    expect(open).not.toMatch(/Locks in|Open for/);
    expect(one("letin", is("lock.a", "locked"), { live: { set: { minutes: 25 } } }).words).toContain("Open for 25 min");
    expect(one("letin", is("lock.a", "locked"), { device: "watch" }).words).not.toContain("<div>Unlock</div>");
  });

  it("are all there: placed ones by themselves, picked ones always, the open ones first", () => {
    const states: States = Object.fromEntries(["a", "b", "c", "d", "e", "f"].map((n) => [`lock.${n}`, is(`lock.${n}`, n === "f" ? "unlocked" : "locked", { friendly_name: `Door ${n.toUpperCase()}` })]));
    // None has a room, so none is a door of the house: it shows the example.
    expect(drawn("alldoors", { states }).words).not.toContain("Door A");
    const rooms = { "lock.a": "Hall", "lock.b": "Hall" };
    expect(drawn("alldoors", { states: { "lock.a": states["lock.a"]!, "lock.b": states["lock.b"]! }, rooms }).words).toContain("Everything is locked");
    // One in no room may stand open: it is not on the tile, and not "everything".
    const some = drawn("alldoors", { states, rooms }).words;
    expect(some).toContain("2 locked");
    expect(some).not.toMatch(/Everything|Door F/);
    // A car's lock is no door of the house.
    const car = { "lock.a": states["lock.a"]!, "lock.kona": is("lock.kona", "unlocked"), "device_tracker.kona": is("device_tracker.kona", "home") };
    expect(drawn("alldoors", { states: car, rooms, devices: { "lock.kona": "ev", "device_tracker.kona": "ev" } }).words).toContain("Everything is locked");
    const all = drawn("alldoors", { states, live: { with: { locks: Object.keys(states) } } }).words;
    expect(all).toContain("1 still open");
    expect(all).toContain("+2");
    expect(all.indexOf("Door F")).toBeGreaterThan(0);
    expect(all.indexOf("Door F")).toBeLessThan(all.indexOf("Door A"));
    expect(drawn("alldoors", { states, live: { with: { locks: Object.keys(states) } }, device: "watch" }).words).toContain("+3");
  });

  it("say which is jammed, and that one does not answer", () => {
    const door = (name: string, state: string) => ({ name, door: doorOf(state, "lock", false) });
    expect(doorsWords([door("Back", "jammed"), door("Front", "locked")])[0]).toBe("Back is jammed");
    expect(doorsWords([door("Back", "unavailable"), door("Front", "locked")])[0]).toBe("1 offline, the rest locked");
    expect(doorsWords([door("Back", "unavailable")])[0]).toBe("Offline");
    expect(doorsWords([door("Back", "locked")])).toEqual(["Everything is locked", "All locked"]);
    expect(doorsWords([door("Back", "jammed"), door("Front", "unlocked")])).toEqual(["Back is jammed, 1 open", "1 open"]);
    expect(doorsWords([door("Back", "locking"), door("Front", "locked")])[0]).toBe("Locking");
    // A garage has no lock to speak of.
    expect(doorsWords([{ ...door("Left", "closed"), lock: false }])).toEqual(["Everything is closed", "All closed"]);
  });

  it("go by the part of the name that tells them apart", () => {
    expect(shortDoors(["Front Door Lock", "Back Door", "Shed", "Door"])).toEqual(["Front", "Back", "Shed", "Door"]);
    expect(shortDoors(["Side Door", "Side Lock"])).toEqual(["Side Door", "Side Lock"]);
  });

  it("say how far the garage is open, and never draw one that is offline as shut", () => {
    expect(garageWords(is("cover.g", "open", { current_position: 40 }), "Open")).toBe("Open 40%");
    expect(garageWords(is("cover.g", "open", { current_position: 100 }), "Open")).toBe("Open");
    expect(garageWords(is("cover.g", "closing", { current_position: 40 }), "Closing")).toBe("Closing");
    expect(one("garagedoor", is("cover.g", "unavailable")).words).toContain('class="q"');
    expect(one("garagedoor", is("cover.g", "closed")).words).not.toContain('class="q"');
    const long = (state: string, live = {}) => one("garagedoor", is("cover.g", state), { size: [12, 2], live }).words;
    expect(long("closed")).toContain("Slide up to open");
    expect(long("open")).toContain("Tap to close");
    expect(long("closed", { set: { how: "tap" } })).not.toContain("Slide");
  });

  it("offer to lock one that is jammed", () => {
    expect(one("letin", is("lock.a", "jammed"), { device: "watch" }).words).toMatch(/Jammed[\s\S]*Lock now/);
  });
});

describe("the sound", () => {
  const player = (state: string, more: Record<string, unknown> = {}) => is("media_player.a", state, { friendly_name: "Den", volume_level: 0.42, ...more });

  it("reads a player, and nothing of one that is off", () => {
    expect(soundOf(player("playing", { media_title: "Tide", media_artist: "Bay" }))).toMatchObject({ playing: true, volume: 42, title: "Tide", artist: "Bay" });
    expect(soundOf(player("off", { media_title: "Tide" }))).toMatchObject({ on: false, volume: undefined, title: "" });
    expect(soundOf(player("playing", { entity_picture: "javascript:x" })).picture).toBeUndefined();
  });

  it("is a record with the cover, a label with none, and a plain one when nothing plays", () => {
    expect(one("record", player("playing", { media_title: "Tide", entity_picture: "/api/x" })).words).toContain("/api/x");
    const bare = one("record", player("playing", { media_title: "Tide" }));
    expect(bare.words).not.toContain("<img");
    expect(bare.cls).toContain("on");
    const idle = one("record", player("idle"));
    expect(idle.words).toMatch(/class="no"[\s\S]*Den[\s\S]*Nothing plays/);
    expect(idle.cls).not.toContain("on");
    // A song with nobody's name says where it plays.
    expect(bare.words).toMatch(/Tide[\s\S]*Den/);
  });

  it("is a knob at its volume, at 0 with Off, and with no number it does not know", () => {
    expect(one("knob", player("playing")).words).toMatch(/rotate\(-21\.6\)[\s\S]*>42</);
    expect(one("knob", player("off")).words).toMatch(/rotate\(-135\.0\)[\s\S]*>Off</);
    const silent = one("knob", player("playing", { volume_level: undefined })).words;
    expect(silent).not.toContain("rotate(");
    expect(silent).not.toContain("<text");
    expect(one("knob", player("unavailable")).words).not.toContain("rotate(");
    expect(one("knob", player("playing", { friendly_name: "Kitchen Speaker" }), { device: "watch" }).words).toMatch(/>Kitchen</);
  });

  it("lists the speakers by room, those that play first, and joins only what can", () => {
    const speaker = (id: string, state: string, more: Record<string, unknown> = {}) => is(`media_player.${id}`, state, { friendly_name: id, device_class: "speaker", volume_level: 0.3, ...more });
    const list = [speaker("a", "playing", { supported_features: 524288, group_members: ["media_player.a", "media_player.b"] }), speaker("b", "idle", { supported_features: 524288 }), speaker("c", "idle", { supported_features: 524288 }), speaker("d", "idle")];
    const read = speakersOf(list, (at) => (at.entity_id.endsWith("d") ? "Den" : "Hall"), (at) => at.entity_id.slice(-1));
    expect(read.map((s) => [s.name, s.on, s.joins])).toEqual([["a", true, true], ["b", true, true], ["c", false, true], ["Den", false, false]]);
    // Two makers never play together.
    const two = speakersOf([{ ...list[0]!, entity_id: "media_player.sonos_den" }, { ...list[2]!, entity_id: "media_player.nest_hall" }, { ...list[2]!, entity_id: "media_player.sonos_bath" }], () => undefined, (at) => at.entity_id);
    expect(two.map((s) => s.joins)).toEqual([true, false, true]);
    const states = Object.fromEntries([...list.slice(1), speaker("e", "off"), speaker("z", "playing")].map((s) => [s.entity_id, s]));
    const words = drawn("speakers", { states }).words;
    expect(words).toContain("Playing in 1 room");
    expect(words.indexOf(">z<")).toBeLessThan(words.indexOf("+2"));
    expect(drawn("speakers", { states: { "light.x": is("light.x", "on") } }).words).toContain("Playing in 2 rooms");
  });

  it("has the channel rocker only where there is a key for it, and the soundbar's volume", () => {
    const tv = (features: number) => is("media_player.tv", "on", { device_class: "tv", volume_level: 0.34, supported_features: features });
    expect(one("tvrockers", tv(4)).words).not.toContain(">Ch<");
    expect(one("tvrockers", tv(4 + 32)).words).toContain(">Ch<");
    expect(one("tvrockers", tv(32)).words).not.toContain("plus");
    expect(one("tvrockers", is("media_player.tv", "off", { supported_features: 36 })).cls).toBe("rest");
    expect(one("tvrockers", is("remote.den", "on")).words).toMatch(/>Vol<[\s\S]*>Ch</);
    const states = { "media_player.tv": tv(4), "media_player.bar": is("media_player.bar", "on", { volume_level: 0.6 }) };
    expect(drawn("tvrockers", { states, live: { with: { speaker: "media_player.bar" } } }).words).toContain(">60<");
    expect(one("tvrockers", is("media_player.tv", "on", { volume_level: 0.3, is_volume_muted: true })).words).toContain(">Mute<");
  });

  it("shows the first four inputs or the picked ones, and says where they are while the TV is off", () => {
    const tv = (state: string, more: Record<string, unknown> = {}) => is("media_player.tv", state, { supported_features: 2048, ...more });
    const list = ["HDMI 1", "Xbox", "PC", "TV", "Spotify"];
    const words = one("inputs", tv("on", { source: "Xbox", source_list: list })).words;
    expect(words.match(/class=o>/g)).toHaveLength(1);
    expect(words.indexOf("Xbox")).toBeGreaterThan(words.indexOf("class=o>"));
    expect(words).not.toContain("Spotify");
    const off = one("inputs", tv("off"));
    expect(off.words).toContain("Turn it on to see its inputs");
    expect(one("inputs", tv("off"), { live: { set: { inputs: ["Spotify", "PC"] } } }).words).toMatch(/Spotify[\s\S]*PC/);
    expect(list.map(inputIcon)).toEqual(["cable.connector", "gamecontroller.fill", "desktopcomputer", "dot.radiowaves.left.and.right", "music.note"]);
    // As the app names them; an app nobody knows has a symbol of its own.
    expect(["HDMI1", "Blu-ray", "Cooking Channel"].map(inputIcon)).toEqual(["cable.connector", "opticaldisc.fill", "play.rectangle.fill"]);
    // One the list has twice is there once.
    expect(one("inputs", tv("on", { source: "PC", source_list: ["PC", "PC", "TV"] })).words.match(/PC/g)).toHaveLength(1);
    expect(["Netflix", "Live TV", "HDMI 2 (Game)", "Apple TV"].map(inputIcon)).toEqual(["play.fill", "dot.radiowaves.left.and.right", "gamecontroller.fill", "play.fill"]);
  });
});

describe("words that must fit", () => {
  it("get smaller, then fewer, and are never cut", () => {
    expect(sizeFor("Den", 80, 13)).toBe(13);
    expect(sizeFor("Golden Hour", 77, 13)).toBeLessThan(13);
    expect(wholeWords("A Very Long Name for One Song", 80, 10.5)).toMatch(/^A Very( Long)?…$/);
    expect(wholeWords("Den", 80, 10.5)).toBe("Den");
    const key = inKey("Workshop Double", 52, 12.5, 10.5, 11);
    expect(key.lines).toEqual(["Workshop", "Double"]);
    for (const line of key.lines) expect(wordsWidth(line, key.size)).toBeLessThanOrEqual(52);
  });
});
