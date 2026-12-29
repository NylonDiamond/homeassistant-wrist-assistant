// The stills of the looks of games, pictures and talking: what each says of a
// real home, and what it says where the home has less than its drawing.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { FOXES, HERONS, game } from "../dev/live-home-play.js";
import { type LiveEntity, LIVE_FACES, liveFace, liveFacesFor, liveFirstFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { bulbColumns, bulbSign } from "../src/watch-pages/live/looks/play-board.js";
import { NO_COLOR, clockOf, colorsOf, deep, gameOf, paintOf, until, whiteOn } from "../src/watch-pages/live/looks/play-game.js";
import { playLooks } from "../src/watch-pages/live/looks/play.js";
import { phraseIcon, phrasesOf } from "../src/watch-pages/live/looks/play-talk.js";
import { liveDraw, livePicture, liveWants } from "../src/watch-pages/live/still.js";
import { askLiveAnswers } from "../src/watch-pages/live-answers.js";
import { liveConnection } from "../dev/live-answers.js";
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
const drawn = (...args: Parameters<typeof given>) => words(text(livePicture(given(...args)).body));
const FACES = LIVE_FACES.filter((face) => face.board === 53).map((face) => face.id);

beforeAll(() => loadLooks(53));

describe("every look of games, pictures and talking", () => {
  it("has a drawing, and no other face has one here", () => {
    expect(Object.keys(playLooks.stills).sort()).toEqual([...FACES].sort());
    for (const id of FACES) expect(playLooks.styles, id).toContain(`.k-${id}`);
  });

  it("is drawn at every size with a home, an empty one and none, never with a broken word or number", () => {
    for (const id of FACES) {
      const face = liveFace(id)!;
      for (const device of ["iphone", "watch"] as const) for (const size of [...face.size[device].drawn, ...face.size[device].least]) {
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
});

describe("a game", () => {
  const NOW = new Date(2026, 11, 16, 21, 41);
  const at = (days: number, hour: number, minute = 0) => `${new Date(2026, 11, 16 + days, hour, minute).toISOString().slice(0, 16)}Z`;
  const read = (state: string, sport: string, more: Record<string, unknown> = {}, where = "left", scores: [string | number | null, string | number | null] = ["21", "17"]) =>
    gameOf(entity("sensor.team_tracker_a", state, game(sport, HERONS, FOXES, scores, true, more)), "Game", where, true, NOW);

  it("is offered for a team's sensor only, and is no new tile's first look", () => {
    const own = LIVE_STATES["sensor.team_tracker_herons"] as LiveEntity;
    expect(liveFacesFor(own).map((face) => face.id)).toEqual(expect.arrayContaining(["gamescore", "stadiumboard"]));
    expect(liveFirstFace(own)).toBeUndefined();
    for (const other of [entity("sensor.a", "IN"), entity("sensor.a", "21", { date: at(0, 1) }), entity("sensor.a", "x", { team_abbr: "HAR" }), entity("binary_sensor.team_tracker", "on")]) expect(liveFacesFor(other).map((face) => face.id)).not.toContain("gamescore");
    // One that does not answer has none of its attributes.
    expect(liveFacesFor(entity("sensor.team_tracker_a", "unavailable")).map((face) => face.id)).toContain("gamescore");
  });

  it("splits only a clock with a period, and shows any other text as it is", () => {
    expect(clockOf("8:42 - 3rd")).toEqual({ text: "8:42", seconds: 522, period: 3, overtime: false });
    expect(clockOf("11:58 - 2th")?.period).toBe(2);
    expect(clockOf("2:10 - OT")).toMatchObject({ text: "2:10", overtime: true });
    for (const said of ["Halftime", "69'", "Top 6th", "2nd Set", "R1, 2:27", "Round 4 - In Progress", "Live"]) expect(clockOf(said)).toEqual({ text: said, overtime: false });
    expect(read("IN", "football", { clock: "8:42 - 3rd" })).toMatchObject({ big: "8:42", line: "3rd quarter", lineShort: "Q3", whole: "Q3, 8:42" });
    expect(read("IN", "hockey", { clock: "4:00 - OT" }).line).toBe("Overtime");
    expect(read("IN", "soccer", { clock: "69'", quarter: 2 })).toMatchObject({ big: "69'", line: "2nd half" });
  });

  it("fills its line only by a length it knows", () => {
    expect(read("IN", "football", { clock: "7:30 - 3rd" }).pieces).toEqual([1, 1, 0.5, 0]);
    expect(read("IN", "hockey", { clock: "5:00 - 2nd" }).pieces).toEqual([1, 0.75, 0]);
    expect(read("IN", "soccer", { clock: "69'", quarter: 2 }).pieces.map((one) => Number(one.toFixed(2)))).toEqual([1, 0.53]);
    // Longer than a period is: another league. Full while it runs.
    expect(read("IN", "basketball", { clock: "18:00 - 1st" }).pieces).toEqual([1, 0, 0, 0]);
    expect(read("IN", "basketball", { clock: "2:10 - OT", quarter: 5 }).pieces).toEqual([1, 1, 1, 1, 1]);
    for (const sport of ["baseball", "tennis", "rugby"]) expect(read("IN", sport, { clock: "Top 6th", quarter: 6 }).pieces).toEqual([]);
    expect(read("POST", "football").pieces).toEqual([]);
  });

  it("counts to the start from its date, never from the clock's words", () => {
    const pre = (date: string | null) => read("PRE", "basketball", { date, clock: "Sat, October 1st at 1:00 PM" }, "left", [null, null]);
    expect(pre(at(1, 19, 30))).toMatchObject({ big: "21 h 49 min", line: "Tomorrow, 7:30 PM", lineShort: "Thu 7:30", whole: "In 21 h 49 min" });
    expect(pre(at(0, 22, 30))).toMatchObject({ big: "49 min", line: "Today, 10:30 PM" });
    expect(pre(at(4, 15)).big).toBe("4 days");
    expect(pre(at(0, 21, 30)).big).toBe("Starts now");
    expect(pre(null)).toMatchObject({ big: "Still to come", line: "" });
    expect(until(0, 0)).toBeUndefined();
  });

  it("dims who lost, and nobody in a draw", () => {
    const post = (scores: [string, string], more = {}) => read("POST", "football", { date: at(-3, 19), ...more }, "left", scores);
    expect(post(["3", "2"], { team_winner: false, opponent_winner: true })).toMatchObject({ left: { lost: true }, right: { lost: false }, whole: "Final, Sunday" });
    expect(post(["3", "2"])).toMatchObject({ left: { won: true, lost: false }, right: { lost: true } });
    expect(post(["2", "2"])).toMatchObject({ left: { lost: false }, right: { lost: false } });
  });

  it("gives the ball only to one of the two, only in football", () => {
    expect(read("IN", "football", { possession: "2" })).toMatchObject({ left: { ball: false }, right: { ball: true } });
    expect(read("IN", "football", { possession: "77" })).toMatchObject({ left: { ball: false }, right: { ball: false } });
    expect(read("IN", "baseball", { possession: "1" })).toMatchObject({ left: { ball: false, turn: true } });
  });

  it("puts my team where the person wants it", () => {
    expect(read("IN", "football", {}, "right")).toMatchObject({ left: { short: "RDG" }, right: { short: "HAR", score: "21" } });
    expect(read("IN", "football", {}, "home").right?.short).toBe("HAR");
    expect(read("IN", "football", {}, "left").left.short).toBe("HAR");
  });

  it("reads colors that are none, and tells two alike apart", () => {
    expect([colorsOf(["#", "#"]), colorsOf(["##137dd2", "137DD2"]), colorsOf(["#12", "red"])]).toEqual([[], ["#137dd2"], []]);
    const [none, alsoNone] = paintOf([], []);
    expect(none.ground).toBe(NO_COLOR);
    expect(alsoNone.ground).not.toBe(NO_COLOR);
    for (const [a, b] of [[["#0c2c56"], ["#0c2c56"]], [["#ffffff"], ["#fefefe", "#c4ced4"]], [["#dc052d", "#0066b2"], ["#d00027", "#ffffff"]]] as [string[], string[]][]) {
      const [one, two] = paintOf(a, b);
      expect(one.ground).not.toBe(two.ground);
      for (const side of [one, two]) expect(whiteOn(side.ground)).toBeGreaterThanOrEqual(4.5);
    }
    expect(whiteOn(deep("#ffd166"))).toBeGreaterThanOrEqual(4.5);
  });

  it("has people on one ground, and nobody of them at home", () => {
    const race = drawn("gamescore", "sensor.team_tracker_race", [12, 5]);
    expect(race).toContain("Harbor City Grand Prix");
    expect(race).toContain("M. Verhoeven 1 L. Hartmann 2 In Progress");
    expect(race).not.toContain("Home");
  });

  it("says what is so on the tile", () => {
    expect(drawn("gamescore", "sensor.team_tracker_herons", [12, 5])).toBe("Herons Home, 9-4 Foxes Away, 8-5 21 17 8:42 3rd quarter Bell runs for 12 yards");
    expect(drawn("gamescore", "sensor.team_tracker_herons", [12, 5], { set: { play: "hide" } })).not.toContain("Bell");
    expect(drawn("gamescore", "sensor.team_tracker_free", [12, 5])).toBe("Herons No game this week");
    expect(drawn("gamescore", "sensor.team_tracker_free", [4, 2])).toBe("Herons No game");
    expect(drawn("gamescore", "sensor.team_tracker_gulls", [12, 5])).toContain("No answer");
  });
});

describe("the photo frame and the whole picture", () => {
  const FAMILY = "media-source://media_source/local/family";
  /** A tile with an answer for each message the home knows. */
  const seen = async (face: string, live: object, size: Size, watch = false) => {
    const input = { ...given(face, "live.photos", size, live, [], watch), home: { ...LIVE_HOME, connection: liveConnection() } };
    for (let i = 0; i < 4; i++) {
      const wants = liveWants();
      playLooks.stills[face]!(liveDraw(input, wants));
      askLiveAnswers(input.home.connection, [...wants.asks.values()]);
      await new Promise((done) => setTimeout(done));
      await new Promise((done) => setTimeout(done));
    }
    return text(livePicture(input).body);
  };

  it("shows a folder's own pictures, with the date the picture says", async () => {
    const one = await seen("photoframe", { set: { folder: FAMILY } }, [7, 6]);
    expect(one.match(/data:image\/jpeg/g)).toHaveLength(1);
    expect(words(one)).toBe("Aug 2019");
    expect((await seen("photoframe", { set: { folder: FAMILY } }, [12, 6])).match(/data:image\/jpeg/g)).toHaveLength(3);
    expect(words(await seen("photofull", { set: { folder: FAMILY } }, [8, 5]))).toBe("August 14, 2019");
    expect(words(await seen("photofull", { set: { folder: FAMILY, date: false } }, [8, 5]))).toBe("");
  });

  it("says in words why there is no picture, and never draws another in its place", async () => {
    expect(drawn("photoframe", "live.photos", [7, 6])).toBe("No pictures yet Pick a folder");
    expect(drawn("photoframe", "live.photos", [4, 4])).toBe("Add pictures");
    expect(drawn("photofull", "live.photos", [4, 3])).toBe("Add pictures");
    expect(drawn("photoframe", "image.old_webcam", [7, 6])).toBe("No answer");
    const empty = await seen("photoframe", { set: { folder: "media-source://media_source/local/heic" } }, [7, 6]);
    expect(words(empty)).toBe("No pictures in here JPG, PNG and WebP can be shown");
    for (const live of [{}, { set: { folder: "media-source://media_source/local/heic" } }]) expect(await seen("photofull", live, [8, 5])).not.toContain("data:image");
  });

  it("shows an image of the home without a date nobody said", () => {
    const { body } = livePicture(given("photoframe", "image.lake_webcam", [7, 6]));
    expect(text(body)).toContain("data:image");
    expect(words(text(body))).toBe("");
  });
});

describe("the stadium board", () => {
  it("writes what its bulbs have room for", () => {
    const sign = (said: string) => [bulbSign(clockOf(said), 7, 29), bulbSign(clockOf(said), 5, 33)];
    expect(sign("8:42 - 3rd")).toEqual(["8:42", "8:42"]);
    expect(sign("Top 6th")[0]).toBe("TOP 6");
    expect(sign("2nd Set")[0]).toBe("SET 2");
    expect(sign("R1, 2:27")[0]).toBe("2:27");
    expect(sign("Halftime")[0]).toBe("HALF");
    expect(sign("Round 4 - In Progress")[0]).toBe("LIVE");
    expect(bulbSign(undefined, 7, 29)).toBe("LIVE");
    for (const rows of [5, 7] as const) for (const word of ["FINAL", "LIVE", "12:42"]) expect(bulbColumns(word, rows).length).toBeLessThanOrEqual(rows === 7 ? 29 : 23);
    expect(bulbColumns("Köln", 7)).toEqual(bulbColumns("KOLN", 7));
  });

  it("is dark with a plate when there is no game", () => {
    const off = text(livePicture(given("stadiumboard", "sensor.team_tracker_free", [12, 5])).body);
    expect(words(off)).toContain("No game this week");
    expect(off).not.toMatch(/<use href="#sb-\d+[abc]"/);
    expect(drawn("stadiumboard", "sensor.team_tracker_free", [6, 4])).toContain("No game");
  });

  it("writes home over the team that is at home", () => {
    const title = (id: string, live = {}) => drawn("stadiumboard", id, [12, 5], live).replace(/ (?=[A-Z]\b)/g, "");
    expect(title("sensor.team_tracker_herons")).toMatch(/^HOMEGUESTTIME/);
    expect(title("sensor.team_tracker_owls")).toMatch(/^GUESTHOMESTARTS/);
    expect(title("sensor.team_tracker_race")).toMatch(/^VERHAR/);
  });
});

describe("announce and the intercom", () => {
  const speaker = (id: string, name: string, state = "idle", more = {}) => entity(`media_player.t_${id}`, state, { friendly_name: name, device_class: "speaker", ...more });
  const said = (face: string, all: LiveEntity[], size: Size = [12, 8], set = {}, watch = false) => drawn(face, "live.announce", size, { with: { rooms: all.map((one) => one.entity_id) }, set }, all, watch);
  const kitchen = speaker("kitchen", "Kitchen Speaker"), den = speaker("den", "Den HomePod"), off = speaker("office", "Office", "unavailable");

  it("says where the words go, without a room that does not answer", () => {
    expect(said("announce", [kitchen, den, off])).toContain("To Kitchen, Den");
    expect(said("announce", [kitchen, den])).toContain("To every room");
    expect(said("announce", [kitchen, off])).toContain("To Kitchen");
    for (const face of ["announce", "intercom"]) for (const watch of [false, true]) expect(said(face, [off], [12, 8], {}, watch), face).toContain("Pick a room");
    expect(said("intercom", [kitchen, den])).toContain("Hold to talk");
  });

  it("has the rooms that answer first where not all of them have room", () => {
    const all = [off, kitchen, den, speaker("hall", "Hall"), speaker("bath", "Bath")];
    expect(said("intercom", all)).toMatch(/Kitchen Den Hall Bath$/);
    expect(said("announce", all, [12, 12], {}, true)).toMatch(/Kitchen Den Hall$/);
    expect(said("intercom", all.slice(0, 4))).toMatch(/Office off Kitchen Den Hall$/);
  });

  it("calls a room by its own name where two of them begin alike", () => {
    const [left, right] = [speaker("a", "Den Speaker"), speaker("b", "Den HomePod")];
    expect(said("announce", [left, right, off])).toContain("Den Speaker, Den HomePod");
  });

  it("has the phrases of the person, also those after the first four", () => {
    const all = said("announce", [kitchen], [12, 9], { say1: "Shoes on", say2: "" });
    expect(all).toContain("Shoes on");
    expect(all).not.toContain("Time to go");
    const t = liveDraw(given("announce", "live.announce", [12, 8], { set: { more: "Lights out / Come here/ /The dog" } }), liveWants());
    expect(phrasesOf(t)).toEqual(["Dinner is ready", "Time to go", "Come down", "Bedtime", "Lights out", "Come here", "The dog"]);
    expect(["Dinner is ready", "Bedtime", "Hello"].map(phraseIcon)).toEqual(["fork.knife", "moon.fill", "text.bubble.fill"]);
  });

  it("never says that somebody heard it", () => {
    for (const face of ["announce", "intercom"]) for (const size of [[12, 8], [6, 6], [6, 4]] as const) expect(said(face, [kitchen, den, off], size)).not.toMatch(/heard/i);
  });
});
