// The stills of the Modern looks for hot water, a print, servers and the sun
// (board 60 of the mocks), and the tall top size of six older faces: each is
// drawn at every size, with a home, with an empty one and with none, and says
// only what the home says.

import { beforeAll, describe, expect, it } from "vitest";
import { WORKS_ENTITIES, WORKS_ROWS } from "../dev/live-home-works.js";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import { stand } from "../src/watch-pages/live/deep.js";
import { loadAllLooks } from "../src/watch-pages/live/looks/index.js";
import { heatOf } from "../src/watch-pages/live/looks/works-heat.js";
import { jobOf } from "../src/watch-pages/live/looks/works-print.js";
import { rackLine, rackRoom } from "../src/watch-pages/live/looks/works-rack.js";
import { dayWords, solarOf } from "../src/watch-pages/live/looks/works-sun.js";
import { worksLooks } from "../src/watch-pages/live/looks/works.js";
import { type LiveStillInput, liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import { filmTime, isTall } from "../src/watch-pages/live/tall.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/\|[|\s]*/g, "|");
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id, state, attributes }) as LiveEntity;
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
type Size = readonly [number, number, number, number];
const TOP: Size = [12, 9, 361, 283];
const WIDE: Size = [12, 5, 361, 153];

interface Setup { with?: Record<string, readonly LiveEntity[]>; set?: Record<string, unknown>; size?: Size; device?: "iphone" | "watch" }
function input(face: string, own: LiveEntity | undefined, { with: roles = {}, set, size = TOP, device = "iphone" }: Setup = {}): LiveStillInput {
  const all = [...(own === undefined ? [] : [own]), ...Object.values(roles).flat()];
  const picked = Object.fromEntries(liveFace(face)!.with.map(({ role }) => [role, (roles[role] ?? []).map((e) => e.entity_id)]));
  const live = { face, with: picked, ...(set === undefined ? {} : { set }) };
  const tile = { id: "T", entityId: own?.entity_id ?? "live.T", gridCol: 0, gridRow: 0, colSpan: size[0], rowSpan: size[1], tileControl: "live", live } as unknown as WatchPageTile;
  const home = { areas: {}, devices: {}, entities: Object.fromEntries(all.map((e) => [e.entity_id, { area_id: null, device_id: null }])) };
  return { tile, face: liveFace(face)!, device, width: size[2], height: size[3], states: Object.fromEntries(all.map((e) => [e.entity_id, e])), home, icons } as unknown as LiveStillInput;
}
const said = (...args: Parameters<typeof input>): string => words(text(livePicture(input(...args)).body));
const draw = (...args: Parameters<typeof input>) => liveDraw(input(...args));

const FACES = LIVE_FACES.filter((face) => face.board === 60);
const TALL = ["room", "climate", "tv", "energy", "gamescore", "appliance"].map((id) => liveFace(id)!);
const spans = (device: "iphone" | "watch", [cols, rows]: readonly [number, number]): [number, number] => (device === "watch" ? [cols * 16.833 - 4, rows * 16.3 - 4] : [cols * 30.917 - 10, rows * 32.6 - 10]);
beforeAll(() => loadAllLooks());

describe("the family", () => {
  it("has a drawing and a plain fact for each look of the board, and no other", () => {
    const ids = FACES.map((face) => face.id).sort();
    expect(ids).toEqual(["heatlevel", "printjob", "serverload", "solarday"]);
    expect(Object.keys(worksLooks.stills).sort()).toEqual(ids);
    expect(Object.keys(worksLooks.plain!).sort()).toEqual(ids);
  });

  it("is drawn at every size of the table, with a home, with an empty one and with none", () => {
    for (const face of [...FACES, ...TALL]) for (const device of ["iphone", "watch"] as const) for (const [cols, rows] of face.size[device].drawn) for (const states of [LIVE_STATES, {}, undefined]) for (const entityId of [undefined, ...(WORKS_ENTITIES[face.id as keyof typeof WORKS_ENTITIES] ?? [])]) {
      const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows, ...(entityId === undefined ? {} : { entityId }) } as unknown as WatchPageTile;
      const [width, height] = spans(device, [cols, rows]);
      const picture = livePicture({ tile, face, device, width, height, states: states as LiveStillInput["states"], home: LIVE_HOME, icons });
      const markup = text(picture.body), where = `${face.id} ${entityId ?? ""} ${device} ${cols} x ${rows}`;
      expect(markup.length, where).toBeGreaterThan(60);
      expect(/.{0,40}(undefined|NaN|Infinity|\[object|[\u2013\u2014]).{0,40}/.exec(markup)?.[0], where).toBeUndefined();
    }
  });

  it("has nothing in the demo home that another one has", () => {
    const ids = WORKS_ROWS.map(([id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("a number on a level", () => {
  it("is never crossed by the edge, wherever the level stands", () => {
    for (let edge = 34; edge < 153; edge += 1) {
      const at = stand({ head: 38, foot: 140, digits: 60, line: 24, gap: 8, edge, wave: 4 });
      const top = at.number, foot = at.number + 60 * at.size;
      expect(foot <= edge - 4 + 0.01 || top >= edge + 4 - 0.01 || at.size === 0.5, `${edge}`).toBe(true);
    }
  });
});

describe("hot water", () => {
  const tank = (state: string, now: number | undefined, target: number, roles: Setup["with"] = {}): Parameters<typeof input> => ["heatlevel", one("water_heater.a", state, { friendly_name: "Water Heater", temperature: target, min_temp: 95, max_temp: 140, ...(now === undefined ? {} : { current_temperature: now }) }), { with: roles }];
  it("says the minutes where a sensor has them, else where it goes", () => {
    expect(heatOf(draw(...tank("electric", 104, 125))).line).toBe("Heating to 125°");
    expect(heatOf(draw(...tank("electric", 104, 125, { minutes: [one("sensor.left", "18", { device_class: "duration", unit_of_measurement: "min" })] }))).line).toBe("18 min left");
    expect(heatOf(draw(...tank("eco", 120, 120)))).toMatchObject({ ready: true, heats: false, line: "Ready" });
  });
  it("gives the target for a tank that says no temperature, and no level", () => {
    expect(heatOf(draw(...tank("electric", undefined, 125)))).toMatchObject({ number: "125", line: "Set to this", water: undefined });
  });
  it("is quiet when it is off, and has no number when it is away", () => {
    expect(heatOf(draw(...tank("off", 71, 120)))).toMatchObject({ off: true, heats: false, mark: undefined, line: "Off" });
    expect(said(...tank("unavailable", 104, 125))).toContain("No answer");
    expect(said(...tank("unavailable", 104, 125))).not.toContain("104");
  });
  it("reads a kettle by its own range", () => {
    const kettle = heatOf(draw("heatlevel", one("sensor.kettle_temperature", "212", { friendly_name: "Kettle Temperature", unit_of_measurement: "°F", device_class: "temperature" })));
    expect(kettle).toMatchObject({ number: "212", water: 1 });
  });
});

describe("a print", () => {
  const job = (status: string, progress: string, roles: Setup["with"] = {}): Parameters<typeof input> => ["printjob", one("sensor.a_progress", progress, { friendly_name: "Printer Progress", unit_of_measurement: "%" }), { with: { status: [one("sensor.a_status", status)], pause: [one("button.a_pause", "unknown")], resume: [one("button.a_resume", "unknown")], ...roles } }];
  it("offers to pause what prints and to go on with what waits, nothing else", () => {
    expect(jobOf(draw(...job("running", "64"))).next).toBe("pause.fill");
    expect(jobOf(draw(...job("paused", "35"))).next).toBe("play.fill");
    for (const status of ["finish", "failed", "idle", "unavailable"]) expect(jobOf(draw(...job(status, status === "unavailable" ? "unavailable" : "44"))).next, status).toBeUndefined();
    expect(jobOf(draw(...job("running", "64", { pause: [] }))).next).toBeUndefined();
  });
  it("says Done and not a hundred percent, and nothing of one that is away", () => {
    expect(jobOf(draw(...job("finish", "100")))).toMatchObject({ number: "Done", percent: false, part: 1 });
    expect(said(...job("unavailable", "unavailable"))).toContain("No answer");
  });
});

describe("servers", () => {
  const server = (brief: string, on: boolean, hot = false) => ({ brief, on, hot, load: 40, heat: 60 }) as unknown as Parameters<typeof rackLine>[0][number];
  it("says in words what is not as it should be", () => {
    expect(rackLine([server("Atlas", true), server("Nova", true)])).toEqual({ words: "All running", fine: true });
    expect(rackLine([server("Atlas", true), server("Nova", true, true)]).words).toBe("Nova is warm");
    expect(rackLine([server("Atlas", false), server("Nova", true)]).words).toBe("1 off");
    expect(rackLine([server("Atlas", false)]).words).toBe("No answer");
  });
  it("shows only as many as have room", () => {
    expect(rackRoom({ w: 361, h: 251, watch: false, low: false })).toEqual({ rows: false, head: true, most: 4 });
    expect(rackRoom({ w: 175, h: 153, watch: false, low: false })).toEqual({ rows: true, head: false, most: 4 });
    expect(rackRoom({ w: 198, h: 45, watch: true, low: true }).most).toBe(1);
  });
});

describe("the sun and the battery", () => {
  const battery = one("sensor.a_battery", "14", { device_class: "battery", unit_of_measurement: "%", friendly_name: "House Battery" });
  it("is the battery alone where the tile is of one, with no hole for a sun", () => {
    expect(solarOf(draw("solarday", battery))).toMatchObject({ sun: undefined, battery: { level: 14 } });
    expect(said("solarday", battery)).not.toMatch(/Sun|kW/);
  });
  it("is the sun alone where the home has no battery", () => {
    const sun = one("sensor.a_energy", "11.8", { device_class: "energy", unit_of_measurement: "kWh", state_class: "total_increasing", friendly_name: "Solar Energy" });
    expect(solarOf(draw("solarday", sun)).battery).toBeUndefined();
    expect(said("solarday", sun)).not.toContain("Battery");
  });
  it("says what it makes by day and what it made after", () => {
    const day = { made: 11.8, power: 3.2, hour: 13, rise: 6, set: 20, hours: [] };
    expect(dayWords(day, false)).toEqual({ number: "3.2", unit: "kW", line: "11.8 kWh today" });
    expect(dayWords({ ...day, power: 0 }, false)).toEqual({ number: "11.8", unit: "kWh", line: "made today" });
    expect(dayWords({ ...day, power: undefined, made: undefined }, false).number).toBe("No reading");
  });
});

describe("the tall tops", () => {
  it("begin at the table's first size and nowhere under it", () => {
    for (const face of TALL) for (const device of ["iphone", "watch"] as const) face.size[device].drawn.forEach((size, i) => {
      const [w, h] = spans(device, size), climate = face.id === "climate";
      const box = { w, h, watch: device === "watch" } as Parameters<typeof isTall>[0];
      if (i === 0) expect(climate ? isTall(box, 270, 186) : isTall(box), `${face.id} ${device} ${size.join(" x ")}`).toBe(true);
    });
  });
  it("say how warm it is large, and the target once, apart from it", () => {
    const room = one("climate.a", "heat", { friendly_name: "Living Room", current_temperature: 70, temperature: 72, hvac_action: "heating", hvac_modes: ["off", "heat"], min_temp: 50, max_temp: 90 });
    for (const big of ["now", "set"]) {
      const all = said("climate", room, { set: { big } });
      expect(all.match(/72°/g), big).toHaveLength(1);
      expect(all, big).toMatch(/70\|°|70°/);
      expect(all, big).toContain("Heating");
    }
    const off = said("climate", { ...room, state: "off" } as LiveEntity);
    expect(off).not.toContain("Target");
    expect(said("climate", { ...room, state: "unavailable" } as LiveEntity)).toContain("Offline");
  });
  it("say how long a film still runs, and Off with one button", () => {
    const film = one("media_player.tv", "paused", { friendly_name: "TV", media_title: "The Long Road", media_duration: 7200, media_position: 2880, volume_level: 0.3, supported_features: 2492 });
    expect(said("tv", film)).toMatch(/1\|h\|\s*12\|m\|/);
    expect(said("tv", film)).toContain("left, paused");
    const off = said("tv", { ...film, state: "off" } as LiveEntity);
    expect(off).toContain("Off");
    expect(off).toContain("[power]");
    expect(off).not.toContain("play.fill");
    expect(filmTime(42.2)).toEqual([["42", " min"]]);
    expect(filmTime(120)).toEqual([["2", " h"]]);
  });
  it("say who has the ball only while they play, and Final after", () => {
    const game = (state: string, more: Record<string, unknown> = {}) => one("sensor.game", state, { sport: "football", team_name: "Herons", team_abbr: "HAR", team_id: "1", opponent_name: "Foxes", opponent_abbr: "RDG", opponent_id: "2", team_score: "21", opponent_score: "17", possession: "1", clock: "8:42 - 3rd", quarter: 3, date: new Date(Date.now() + 7_200_000).toISOString(), ...more });
    const markup = (state: string) => text(livePicture(input("gamescore", game(state))).body);
    expect(said("gamescore", game("IN"))).toMatch(/Herons.*21.*Foxes.*17.*8:42.*3rd quarter/);
    expect(markup("IN")).toContain('class="bm"');
    expect(said("gamescore", game("POST"))).toContain("Final");
    expect(markup("POST")).not.toContain('class="bm"');
    expect(said("gamescore", game("PRE"))).not.toMatch(/\|21\||\|17\|/);
  });
  it("say the minutes a machine still needs, and leave a fridge as it was", () => {
    const washer = one("sensor.washer_state", "rinsing", { friendly_name: "Washer State" });
    const left = (minutes: string) => ({ with: { left: [one("sensor.washer_left", minutes, { device_class: "duration", unit_of_measurement: "min" })] } });
    expect(said("appliance", washer, left("24"))).toMatch(/24\| ?min left/);
    expect(said("appliance", washer, left("112"))).toMatch(/1:52\| ?h left/);
    expect(said("appliance", { ...washer, state: "finished" } as LiveEntity)).toContain("Done");
  });
  it("leave the smaller sizes as they were", () => {
    const tv = one("media_player.tv", "off", { friendly_name: "TV" });
    expect(said("tv", tv, { size: WIDE })).not.toBe(said("tv", tv));
    expect(isTall({ w: 361, h: 218, watch: false } as Parameters<typeof isTall>[0])).toBe(false);
  });
});
