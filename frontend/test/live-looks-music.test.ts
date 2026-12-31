// The stills of the looks of music (board 12): what each says of the home, what
// it leaves out where the home does not say it, and that no two share an id.

import { beforeAll, describe, expect, it, vi } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { LIVE_FACES, type LiveDevice, type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks, loadedLooks } from "../src/watch-pages/live/looks/index.js";
import { noiseOf, rungAt, windowsOf } from "../src/watch-pages/live/looks/music-home.js";
import { playingPick, trackOf } from "../src/watch-pages/live/looks/music-kit.js";
import { tellingWord } from "../src/watch-pages/live/looks/music-picks.js";
import { livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

const FACES = LIVE_FACES.filter((face) => face.board === 44).map((face) => face.id);
const PLAYERS = FACES.filter((id) => String(liveFace(id)!.example.entityId).startsWith("media_player."));
const GRID = { iphone: [361, 10, 32.6], watch: [198, 4, 16.3] } as const;
type States = Record<string, LiveEntity>;

const is = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes });
const speaker = (state: string, attributes: Record<string, unknown> = {}, id = "media_player.den") => is(id, state, { friendly_name: "Den Speaker", device_class: "speaker", supported_features: 0x3fffff, ...attributes });
const SONG = { media_title: "Golden Hour", media_artist: "The Field Day", volume_level: 0.62 };

interface Given { entity?: string; states?: States | undefined; live?: Record<string, unknown>; device?: LiveDevice; size?: readonly [number, number]; rooms?: Record<string, string>; alone?: boolean }
/** A template as the markup it becomes. */
function markup(value: unknown): string {
  if (Array.isArray(value)) return value.map(markup).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values: readonly unknown[] };
  // A drawing written as markup is the one value of its directive.
  if (strings === undefined) return markup(values);
  return strings.map((part, i) => { const held = i < values.length ? markup(values[i]) : ""; return part + (part.endsWith("=") ? `"${held}"` : held); }).join("");
}
const said = (html: string): string => html.replace(/<defs>.*?<\/defs>/gs, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
/** How many elements have this class. */
const count = (html: string, name: string): number => [...html.matchAll(/class="([^"]*)"/g)].filter(([, list]) => list!.split(" ").includes(name)).length;
/** The words right inside the elements of a class. */
const inside = (html: string, name: string): string[] => [...html.matchAll(/class="([^"]*)"[^>]*>([^<]*)/g)].filter(([, list]) => list!.split(" ").includes(name)).map(([, , words]) => words!.trim());

/** What a face draws, as a person reads it, and its markup. */
function drawn(id: string, given: Given = {}) {
  const face = liveFace(id)!;
  const device = given.device ?? "iphone";
  const [cols, rows] = given.size ?? face.size[device].first;
  const [width, gap, row] = GRID[device];
  const tile = { ...face.example, id: "T", entityId: given.entity ?? face.example.entityId, colSpan: cols, rowSpan: rows, gridCol: 0, gridRow: 0, tileControl: "live", live: { face: id, ...given.live } } as WatchPageTile;
  const states = given.alone ? undefined : given.states ?? (LIVE_STATES as States);
  const rooms = given.rooms ?? {};
  const home = given.states === undefined ? LIVE_HOME : { areas: Object.fromEntries(Object.values(rooms).map((name) => [name, { name }])), devices: {}, entities: Object.fromEntries(Object.keys(given.states).map((one) => [one, { area_id: rooms[one] ?? null }])) };
  const picture = livePicture({ tile, face, device, width: (cols * (width + gap)) / 12 - gap, height: rows * row - gap, states, home } as never);
  const html = markup(picture.body);
  return { cls: (picture.cls ?? "").trim(), words: said(html), html };
}
const one = (id: string, entity: LiveEntity, more: Given = {}) => drawn(id, { entity: entity.entity_id, states: { [entity.entity_id]: entity }, ...more });

beforeAll(() => loadLooks(44));

describe("every look of music", () => {
  it("has a drawing", () => {
    expect(FACES).toHaveLength(8);
    expect(Object.keys(loadedLooks(44)!.stills).sort()).toEqual([...FACES].sort());
  });

  it("draws at every size with a home, an empty one, one that is gone, and none", () => {
    for (const id of FACES) {
      const face = liveFace(id)!;
      const own = String(face.example.entityId);
      for (const device of ["iphone", "watch"] as const) for (const size of [...face.size[device].least, ...face.size[device].drawn]) {
        for (const given of [{}, { alone: true }, { states: {} }, { states: { [own]: is(own, "unavailable") } }, { states: { [own]: is(own, "unknown") } }] as Given[]) {
          const { words, html } = drawn(id, { ...given, device, size: size as [number, number] });
          expect(words, `${id} ${device} ${size}`).not.toMatch(/undefined|NaN|\[object|[–—]/);
          expect(html, `${id} ${device} ${size}`).not.toMatch(/NaN|undefined|Infinity|data-hit/);
        }
      }
    }
  });

  it("has ids of its own in every drawing", () => {
    for (const id of FACES) {
      const twice = [drawn(id).html, drawn(id).html];
      const ids = twice.map((html) => [...html.matchAll(/ id="([^"]+)"/g)].map((found) => found[1]!));
      expect(new Set(ids.flat()).size, id).toBe(ids.flat().length);
      for (const [, ref] of twice[0]!.matchAll(/url\(#([^)]+)\)/g)) expect(ids[0], id).toContain(ref);
    }
  });

  it("says Offline of one that is gone, on both devices, and fades", () => {
    for (const id of PLAYERS) for (const device of ["iphone", "watch"] as const) {
      const { words, cls } = one(id, speaker("unavailable"), { device });
      expect(words, `${id} ${device}`).toContain("Offline");
      expect(cls, id).toContain("gone");
      expect(words, id).not.toMatch(/Playing|%/);
    }
  });
});

describe("a player", () => {
  it("is read with its place in the song at this moment", () => {
    vi.useFakeTimers({ now: new Date("2026-12-25T20:00:30Z") });
    const at = { ...SONG, media_position: 100, media_duration: 222, media_position_updated_at: "2026-12-25T20:00:00Z" };
    expect(trackOf(speaker("playing", at))).toMatchObject({ at: 130, length: 222, volume: 62, word: "" });
    expect(trackOf(speaker("paused", at))).toMatchObject({ at: 100, word: "Paused" });
    expect(one("cassette", speaker("playing", at)).words).toContain("1:32 left");
    expect(one("bigtitle", speaker("playing", at)).words).toContain("1:32 left");
    vi.useRealTimers();
    expect(trackOf(speaker("idle", SONG))).toMatchObject({ title: "", something: false, word: "Nothing playing" });
    expect(trackOf(speaker("playing", { ...SONG, is_volume_muted: true })).volume).toBe(0);
  });

  it("shows no time where nobody knows how long the song is", () => {
    for (const id of ["cassette", "bigtitle"]) expect(one(id, speaker("playing", SONG)).words, id).not.toContain("left");
    expect(inside(one("bigtitle", speaker("playing", SONG)).html, "ti")).toEqual(["Golden Hour"]);
  });
});

describe("what a player can start", () => {
  const LIST = ["City news", "Jazz all day", "Harbor radio", "Line-in", "TV"];

  it("is on the dial by the word that tells it apart, without its inputs", () => {
    expect(["Radio One", "Radio Two", "The Harbor radio"].map((_, i, all) => tellingWord(all, i))).toEqual(["One", "Two", "Harbor"]);
    const { html, words } = one("tunerdial", speaker("playing", { ...SONG, source: "Harbor radio", source_list: LIST }), { live: {} });
    expect(inside(html, "st")).toEqual(["City", "Jazz", "Harbor"]);
    expect(inside(html, "o")).toEqual(["Harbor"]);
    expect(words).toContain("Harbor radio");
  });

  it("is only marked when the player says its name", () => {
    expect(playingPick(speaker("playing", { media_playlist: "harbor RADIO" }), LIST)).toBe(2);
    expect(playingPick(speaker("playing", SONG), LIST)).toBe(-1);
    expect(playingPick(speaker("off", { source: "City news" }), LIST)).toBe(-1);
    expect(count(one("tunerdial", speaker("playing", { ...SONG, source_list: LIST })).html, "o")).toBe(0);
  });

  it("is asked for when there is none", () => {
    expect(one("tunerdial", speaker("off")).words).toContain("Pick stations");
  });
});

describe("the sound in the house", () => {
  const DB = (value: string) => is("sensor.x", value, { friendly_name: "Hall Sound Level", unit_of_measurement: "dBA" });

  it("is red from where the person says", () => {
    expect(one("vumeter", DB("68")).cls).toBe("");
    expect(one("vumeter", DB("68"), { live: { set: { loud: 65 } } }).cls).toBe("hot");
    expect(one("vumeter", DB("112.4")).words).toMatch(/Hall.* 112 dBA$/);
    expect(one("vumeter", DB("unavailable")).words).toMatch(/Offline$/);
  });

  it("wakes the rabbit 14 dB before, and only half where nobody says how loud", () => {
    expect([37, 38, 52, 66].map((db) => noiseOf(DB(String(db)), 52).word)).toEqual(["Quiet", "A little noise", "Noisy", "Very loud"]);
    expect(["on", "off", "unavailable"].map((state) => noiseOf(is("binary_sensor.x", state), 52).word)).toEqual(["Noisy", "Quiet", "Offline"]);
    expect(one("rabbit", is("binary_sensor.x", "unavailable", { friendly_name: "Crib Noise" })).words).not.toContain("Quiet");
  });

  it("rings with a voice and speakers, or as a script", () => {
    const voice = is("tts.house", "unknown");
    const bell = (states: LiveEntity[], live = {}) => drawn("dinnerbell", { states: Object.fromEntries(states.map((s) => [s.entity_id, s])), live }).words;
    expect(bell([speaker("idle")])).toBe("Dinner bell Pick a voice");
    expect(bell([voice])).toBe("Dinner bell Pick speakers");
    expect(bell([voice, speaker("idle")], { set: { name: "Supper" } })).toBe("Supper Tap to ring");
    const now = new Date();
    expect(rungAt(is("script.x", "off", { last_triggered: now.toISOString() }), now)).toBeDefined();
    expect(rungAt(is("input_button.x", "2024-01-01T10:00:00+00:00"), now)).toBeUndefined();
    expect(rungAt(is("script.x", "off"), now)).toBeUndefined();
  });
});

describe("sleep sounds", () => {
  it("find their picture by their words, and another takes the first free one", () => {
    expect(windowsOf(["Ocean waves", "Rain forest", "White noise"], false).map((one) => one.sound)).toEqual(["Rain forest", "Ocean waves", undefined, undefined]);
    expect(windowsOf(["White noise", "Fireplace"], true)).toEqual([
      { name: "White noise", sound: "White noise" }, { name: "Waves", sound: undefined }, { name: "Forest", sound: undefined }, { name: "Fire", sound: "Fireplace" },
    ]);
  });

  it("mark the one a sound machine plays, and none when it is off", () => {
    const machine = (state: string) => one("sleepsounds", is("select.x", state, { friendly_name: "Machine", options: ["Off", "Rain", "Ocean"] }));
    expect(said(machine("Ocean").html.split('class="o"')[1]!.split("</div></div>")[0]!)).toContain("Waves");
    expect(count(machine("Ocean").html, "z")).toBe(2);
    expect([count(machine("Off").html, "o"), machine("Off").words.includes("Off")]).toEqual([0, true]);
  });
});
