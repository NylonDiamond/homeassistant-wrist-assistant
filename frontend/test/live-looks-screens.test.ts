// The stills of the looks of TVs, remotes and games: what each says of a real
// home, and what it says where the home has less than its drawing.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { channelNow, mins } from "../src/watch-pages/live/looks/screens-kit.js";
import { cardKey, ranAt } from "../src/watch-pages/live/looks/screens-keys.js";
import { perHeart } from "../src/watch-pages/live/looks/screens-show.js";
import { boardWords, soundMode } from "../src/watch-pages/live/looks/screens-tv.js";
import { screensLooks } from "../src/watch-pages/live/looks/screens.js";
import { liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

/** A template as text, its values and its raw drawings in place. */
function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
/** Only the words a person reads. */
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/[|\s]+/g, " ").trim();
const entity = (id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id: id, state, attributes: { friendly_name: "Thing", ...attributes } }) as LiveEntity;
type Size = readonly [number, number];
const roomy = ([cols, rows]: Size, watch: boolean) => ({ width: watch ? (cols * 202) / 12 - 4 : (cols * 371) / 12 - 10, height: watch ? rows * 16.3 - 4 : rows * 32.6 - 10 });
function given(face: string, id: string, size: Size, live: object = {}, more: LiveEntity[] = [], watch = false) {
  const tile = { id: "T", entityId: id, gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live: { ...live, face } } as unknown as WatchPageTile;
  const states = { ...LIVE_STATES, ...Object.fromEntries(more.map((one) => [one.entity_id, one])) } as Record<string, LiveEntity>;
  return { tile, face: liveFace(face)!, device: watch ? "watch" as const : "iphone" as const, ...roomy(size, watch), states, home: LIVE_HOME };
}
const drawn = (...args: Parameters<typeof given>) => {
  const { body, cls } = livePicture(given(...args));
  const all = text(body);
  return { all, said: words(all), cls: cls ?? "" };
};
const tv = (state: string, attributes: Record<string, unknown> = {}) => entity("media_player.a", state, { device_class: "tv", supported_features: 4 + 8 + 128 + 256, ...attributes });
const FACES = LIVE_FACES.filter((face) => face.board === 45).map((face) => face.id);

beforeAll(() => loadLooks(45));

describe("every look of screens", () => {
  it("has a drawing, and no other face has one here", () => {
    expect(Object.keys(screensLooks.stills).sort()).toEqual([...FACES].sort());
    for (const id of FACES) expect(screensLooks.styles, id).toContain(`.k-${id}`);
  });

  it("is drawn at every size with a home, an empty one and none, never with a broken word or number", () => {
    for (const id of FACES) {
      const face = liveFace(id)!;
      for (const device of ["iphone", "watch"] as const) for (const size of face.size[device].drawn) {
        const input = given(id, String(face.example.entityId), size as unknown as Size, face.example.live as object, [], device === "watch");
        const gone = { states: { [String(face.example.entityId)]: entity(String(face.example.entityId), "unavailable") } };
        for (const home of [{}, { states: {}, home: {} }, { states: undefined, home: undefined }, gone]) {
          const { body, vars, cls } = livePicture({ ...input, ...home });
          expect(`${text(body)} ${vars ?? ""} ${cls ?? ""}`, `${id} ${device} ${size}`).not.toMatch(/undefined|NaN|\[object|[\u2013\u2014]|Infinity/);
        }
      }
    }
  });

  it("has ids of its own, so two on one page do not share a gradient", () => {
    for (const id of FACES) {
      const face = liveFace(id)!;
      const ids = [0, 1].flatMap(() => [...text(livePicture({ ...given(id, String(face.example.entityId), face.size.iphone.first as unknown as Size), states: undefined }).body).matchAll(/\bid="([^"]+)"/g)].map((one) => one[1]!));
      expect(new Set(ids).size, id).toBe(ids.length);
    }
  });

  it("puts a name of the home in as words, never as markup", () => {
    const bad = "<b>Hi</b>";
    const all = drawn("cinemaseats", "media_player.a", [6, 5], {}, [tv("playing", { friendly_name: bad, media_title: bad, volume_level: 0.5 })]);
    expect(all.all).toContain(bad);
    // `raw` takes the drawer's own markup only: nothing of the home is in it.
    const directives = (value: unknown): string => (Array.isArray(value) ? value.map(directives).join("") : typeof value !== "object" || value === null ? "" : "_$litDirective$" in value ? text(value) : ((value as { values?: unknown[] }).values ?? []).map(directives).join(""));
    for (const id of FACES.filter((one) => one !== "velvetnight" && one !== "bronzekeys")) {
      const { body } = livePicture(given(id, "media_player.a", liveFace(id)!.size.iphone.first as unknown as Size, {}, [tv("playing", { friendly_name: bad, media_title: bad, app_name: bad, source: bad, source_list: [bad], sound_mode: bad })]));
      expect(directives(body), id).not.toContain("Hi");
    }
  });
});

describe("a TV", () => {
  it("shows what plays, how far it is and when it ends", () => {
    const film = tv("playing", { media_title: "Harbor Lights", media_duration: 6000, media_position: 3000, media_position_updated_at: new Date().toISOString(), volume_level: 0.5 });
    const front = drawn("marquee", "media_player.a", [12, 5], {}, [film]).said.replace(/ /g, "");
    expect(front).toContain("HARBORLIGHTS");
    expect(front).toContain("NOWSHOWING");
    expect(front).toContain("ENDS");
    expect(drawn("filmleader", "media_player.a", [6, 6], {}, [film]).said).toBe("50 Harbor Lights Minutes left");
    expect(drawn("filmleader", "media_player.a", [6, 6], {}, [{ ...film, state: "paused" } as LiveEntity]).said).toContain("Paused, minutes left");
  });

  it("without a length is live, and off or offline says so", () => {
    const live = tv("playing", { media_title: "News" });
    expect(drawn("marquee", "media_player.a", [12, 5], {}, [live]).said.replace(/ /g, "")).toBe("LIVENOWNEWSNOENDTIME");
    expect(drawn("filmleader", "media_player.a", [6, 6], {}, [live]).said).toBe("Live News No end time");
    expect(drawn("filmleader", "media_player.a", [6, 6], {}, [tv("idle", { app_name: "Glow" })]).said).toContain("Glow");
    expect(drawn("filmleader", "media_player.a", [6, 6], {}, [tv("off")]).said).toBe("Off Thing Tap to start");
    expect(drawn("filmleader", "media_player.a", [6, 6], {}, [tv("unavailable")]).cls).toContain("gone");
  });

  it("presses a long title together, makes it smaller, then takes whole words away", () => {
    expect(boardWords("Up", 58, 300)).toEqual({ text: "UP", size: 58 });
    const small = boardWords("The Long Thaw", 41, 158);
    expect(small.text).toBe("THE LONG THAW");
    expect(small.size).toBeLessThan(41);
    expect(boardWords("The Extraordinary Adventures of a Lighthouse Keeper", 41, 158).text).toMatch(/^THE( [A-Z]+)*\.\.\.$/);
  });

  it("has the channel by its number, by its name, or none", () => {
    const list = [{ name: "News", number: 2 }, { name: "Sports", number: 9 }];
    expect(channelNow(tv("on", { media_channel: "9" }), list)).toMatchObject({ number: 9, name: "Sports", place: 1 });
    expect(channelNow(tv("on", { media_channel: "BBC One" }), list)).toMatchObject({ number: undefined, name: "BBC One" });
    expect(channelNow(tv("on", { source: "news" }), list)).toMatchObject({ number: 2, place: 0 });
    const set = { set: { channels: ["News=2", "Sports=9"] } };
    expect(drawn("tubetv", "media_player.a", [6, 6], set, [tv("on", { media_channel: "9" })]).said).toBe("9 Thing Channel 9, Sports");
    expect(drawn("tubetv", "media_player.a", [6, 6], {}, [tv("on", { source: "HDMI 1" })]).said).toBe("Thing HDMI 1");
    expect(drawn("channelpad", "media_player.a", [6, 8], {}, [tv("on")]).said).toContain("None yet");
  });

  it("is off, muted and at nothing in three ways", () => {
    const seats = (state: string, attributes = {}) => drawn("cinemaseats", "media_player.a", [6, 5], {}, [tv(state, attributes)]).said;
    expect(seats("off")).toBe("Off Thing");
    expect(seats("on", { volume_level: 0.4, is_volume_muted: true })).toBe("Muted Thing");
    expect(seats("on", { volume_level: 0 })).toBe("0% Thing");
    expect(seats("on")).toBe("On Thing");
    const bar = (state: string, attributes = {}) => drawn("soundbar", "media_player.a", [12, 2], {}, [tv(state, attributes)]);
    expect(bar("off").said).toContain("Tap to turn on");
    expect(bar("on", { volume_level: 0.4, is_volume_muted: true }).said).toContain("Tap to hear it again");
    expect(bar("on").all).not.toContain('class="ds"');
    expect(soundMode("MOVIE")).toBe("Movie sound");
    expect(soundMode("DTS")).toBe("DTS sound");
  });

  it("goes off after what a tap starts, for no timer is known", () => {
    const said = drawn("sleepcircle", "media_player.a", [6, 6], { set: { minutes: 60 } }, [tv("on")]).said;
    expect(said).toContain("A tap starts 1 hr");
    expect(drawn("sleepcircle", "media_player.a", [6, 6], {}, [tv("off")]).said).toContain("Off");
  });
});

describe("a projector and its screen", () => {
  const screen = (at: number) => entity("cover.s", at === 0 ? "closed" : "open", { device_class: "shade", current_position: at });
  const said = (state: string, at: number, set = {}) => drawn("projector", "media_player.a", [6, 5], { with: { screen: "cover.s" }, set }, [tv(state, { media_title: "" }), screen(at)]).said;
  it("shows its picture only on a screen that is down", () => {
    expect(said("on", 0)).toBe("Thing On");
    expect(said("on", 100)).toBe("Thing Screen is up");
    expect(said("on", 100, { reverse: true })).toBe("Thing On");
    expect(said("off", 0)).toBe("Thing Off");
  });
});

describe("the keys", () => {
  it("of a card ring what a light shows, and nothing for a remote that only sends", () => {
    const light = (attributes: Record<string, unknown>, state = "on") => entity("light.a", state, { supported_color_modes: ["hs"], color_mode: "hs", brightness: 204, ...attributes });
    expect(cardKey(light({ hs_color: [256, 90] }))).toBe("Violet");
    expect(cardKey(light({ hs_color: [256, 5] }))).toBe("White");
    expect(cardKey(light({ hs_color: [256, 90], effect: "Strobe" }))).toBe("Flash");
    expect(cardKey(light({ hs_color: [256, 90] }, "off"))).toBeUndefined();
    expect(drawn("colorcard", "light.a", [6, 8], {}, [light({ hs_color: [256, 90] })]).said).toContain("Violet, 80%");
    const card = drawn("colorcard", "remote.living_room_ir", [6, 8], { set: { device: "Shelf strip" } });
    expect(card.said).toContain("Shelf strip Tap a color");
    expect(card.all).not.toContain('"ky o"');
  });

  it("of a pad are letters only where the box has them", () => {
    expect(drawn("gamepad", "media_player.xbox", [12, 6]).said).toContain("Battery 70%");
    expect(drawn("gamepad", "media_player.xbox", [12, 6]).all).toContain(">Y</text>");
    expect(drawn("gamepad", "media_player.a", [12, 6], {}, [tv("off")]).all).not.toContain(">Y</text>");
    expect(drawn("gamepad", "media_player.a", [12, 6], {}, [tv("off")]).said).toContain("Off, tap to turn on");
  });

  it("on the wall light at the one that ran last", () => {
    expect(ranAt(entity("scene.a", "2026-12-20T19:00:00Z"))).toBe(Date.parse("2026-12-20T19:00:00Z"));
    expect(ranAt(entity("scene.a", "unknown"))).toBeUndefined();
    expect(ranAt({ ...entity("switch.a", "off"), last_changed: "2026-12-20T19:00:00Z" } as LiveEntity)).toBeUndefined();
    const keys = [entity("scene.a", "2026-12-20T19:00:00Z", { friendly_name: "Movie" }), entity("script.b", "off", { friendly_name: "Dinner", last_triggered: "2026-12-21T19:00:00Z" })];
    const plate = drawn("bronzekeys", "live.A", [6, 6], { with: { keys: ["scene.a", "script.b"] } }, keys);
    expect(plate.said).toBe("Movie Dinner");
    expect([...plate.all.matchAll(/class=ky( o)?/g)].map((one) => one[1] !== undefined)).toEqual([false, true]);
  });
});

describe("an evening", () => {
  it("names only what takes part", () => {
    expect(drawn("velvetnight", "live.A", [12, 5], { with: { start: "scene.a", tvs: ["media_player.a"], lights: [], shades: [] } }, [tv("off"), entity("scene.a", "unknown", { entity_id: ["light.x"] })]).said).toBe("Movie night TV and lights");
  });

  it("knows no film before the player was asked, and says which list", () => {
    const ticket = drawn("filmticket", "media_player.a", [12, 4], { set: { list: "Favorites" } }, [tv("idle", { supported_features: 131584 })]).said;
    expect(ticket).toContain("Favorites");
    expect(ticket).not.toContain("Harbor");
    const pick = (attributes: Record<string, unknown>, set = {}) => drawn("reelpick", "media_player.a", [8, 9], { set }, [tv("on", attributes)]).said;
    expect(pick({ supported_features: 131584 })).toContain("From your list");
    expect(pick({ supported_features: 2048, source_list: ["Glow", "HDMI 1"], source: "Glow" })).toContain("Glow One of your apps");
    expect(pick({ supported_features: 2048 })).toContain("The list is empty");
  });

  it("counts the hearts that are left, never more than eight", () => {
    const said = (used: string, set: Record<string, unknown> = {}) => drawn("screenhearts", "media_player.a", [12, 3], { with: { used: "sensor.used" }, set: { name: "Mia", ...set } }, [tv("on"), entity("sensor.used", used, { unit_of_measurement: "min" })]).said;
    expect(said("45")).toBe("Mia 1 hr 15 min left today +15");
    expect(said("300")).toBe("Mia Time is up +15");
    expect(said("unknown")).toContain("Not known now");
    expect(drawn("screenhearts", "media_player.a", [12, 3], { set: { name: "Mia" } }, [tv("on")]).said).toBe("Mia 2 hr a day +15");
    for (const whole of [30, 120, 135, 180, 240]) expect(Math.ceil(whole / perHeart(whole))).toBeLessThanOrEqual(8);
    expect([mins(42), mins(60), mins(75)]).toEqual(["42 min", "1 hr", "1 hr 15 min"]);
  });
});
