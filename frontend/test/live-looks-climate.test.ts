// The stills of the newer looks of heating, fans and air: what each says of a
// real home, and what it says where the home has less than its drawing.

import { beforeAll, describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { LIVE_FACES, type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { airOf, blowOf } from "../src/watch-pages/live/looks/climate-air.js";
import { contrast, inkOn, spread, warmColor, warmStops } from "../src/watch-pages/live/looks/climate-parts.js";
import { airRow, feltWords, sideOf } from "../src/watch-pages/live/looks/climate-scenes.js";
import { climateLooks } from "../src/watch-pages/live/looks/climate.js";
import { liveDraw, liveIsExample, livePicture } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const entity = (id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id: id, state, attributes: { friendly_name: "Thing", ...attributes } }) as LiveEntity;
type Size = readonly [number, number];
function given(face: string, id: string, [cols, rows]: Size, live: object = {}, more: LiveEntity[] = [], watch = false) {
  const tile = { id: "T", entityId: id, gridCol: 0, gridRow: 0, colSpan: cols, rowSpan: rows, tileControl: "live", live: { face, ...live } } as unknown as WatchPageTile;
  const states = { ...LIVE_STATES, ...Object.fromEntries(more.map((one) => [one.entity_id, one])) } as Record<string, LiveEntity>;
  return { tile, face: liveFace(face)!, device: watch ? "watch" as const : "iphone" as const, width: watch ? cols * 16.8 - 4 : cols * 30.9 - 10, height: watch ? rows * 16.3 - 4 : rows * 32.6 - 10, states, home: LIVE_HOME };
}
/** The words alone, without markup, for the things of `more`. */
const seen = (...args: Parameters<typeof given>) => {
  const { body, cls, vars } = livePicture(given(...args));
  const all = text(body);
  return { all, words: all.replace(/<defs>[\s\S]*?<\/defs>/g, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(), cls: cls ?? "", vars: vars ?? "" };
};
/** One face at its first size, over one thing. */
const says = (face: string, one: LiveEntity, live: object = {}, more: LiveEntity[] = [], watch = false) => seen(face, one.entity_id, liveFace(face)!.size[watch ? "watch" : "iphone"].first as unknown as Size, live, [one, ...more], watch);

const FACES = LIVE_FACES.filter((face) => face.board === 43);
const F = { min_temp: 45, max_temp: 95, target_temp_step: 1, supported_features: 3, hvac_modes: ["off", "heat", "cool", "heat_cool", "dry", "fan_only"] };
const C = { min_temp: 7, max_temp: 35, target_temp_step: 0.5, supported_features: 1, hvac_modes: ["off", "heat"] };
const heat = (now: number, to: number, more: Record<string, unknown> = {}) => entity("climate.t", "heat", { ...F, current_temperature: now, temperature: to, hvac_action: to > now ? "heating" : "idle", ...more });
const GONE = entity("climate.t", "unavailable", { friendly_name: "Office" });
const HEATS = ["radiator", "galileo", "warmwords", "cozycat", "acribbons", "paintcard", "heatroller", "colorchip", "knitblanket", "twoneedles", "heatclothes"];

beforeAll(() => loadLooks(43));

describe("every one of them", () => {
  it("has a drawing", () => {
    expect(Object.keys(climateLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size with a home, an empty one and none", () => {
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const size of face.size[device].drawn) {
      const input = given(face.id, String(face.example.entityId), size as unknown as Size, face.example.live as object, [], device === "watch");
      for (const home of [{}, { states: {}, home: {} }, { states: undefined, home: undefined }]) {
        const { body, vars, cls } = livePicture({ ...input, ...home });
        expect(`${text(body)} ${vars ?? ""} ${cls ?? ""}`, `${face.id} ${device} ${size}`).not.toMatch(/undefined|NaN|\[object|[\u2013\u2014]|Infinity/);
        // An id in a home that lost its things may be cut, a name never.
        if (!("states" in home)) expect(text(body), `${face.id} ${device} ${size}`).not.toContain("…");
      }
    }
  });

  it("shows the example of the table from the demo home itself", () => {
    for (const face of FACES) {
      const input = given(face.id, String(face.example.entityId), face.size.iphone.first as unknown as Size, face.example.live as object);
      expect(liveIsExample(input, liveDraw(input)), face.id).toBe(false);
      expect(livePicture(input).cls ?? "", face.id).not.toContain("clna");
    }
  });

  it("gives its gradients ids no other drawing on the page has", () => {
    for (const face of FACES) {
      const ids = [0, 1].flatMap(() => [...seen(face.id, String(face.example.entityId), face.size.iphone.first as unknown as Size, face.example.live as object).all.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
      expect(new Set(ids).size, face.id).toBe(ids.length);
    }
  });

  it("says that nobody answers, with no number, no sign to slide and no color", () => {
    for (const id of HEATS) {
      const { words, all, cls } = says(id, GONE);
      expect(words, id).toMatch(/No answer|Offline/);
      expect(all, id).not.toContain("clud");
      if (id !== "colorchip" && id !== "warmwords") expect(cls, id).toBe("clna");
      if (!["galileo", "heatroller", "knitblanket", "twoneedles"].includes(id)) expect(words, id).not.toMatch(/\d/);
    }
    for (const [id, one] of [["paperfan", "fan.t"], ["hazeview", "fan.t"], ["glasskettle", "water_heater.t"], ["fogwindow", "humidifier.t"]] as const) {
      const { words, cls } = says(id, entity(one, "unavailable"));
      expect([words, cls], id).toEqual([expect.stringMatching(/No answer|Offline/), "clna"]);
      expect(words, id).not.toMatch(/\d/);
    }
  });
});

describe("a thermostat", () => {
  it("says what it does", () => {
    expect(says("radiator", heat(67, 71)).words).toBe("Thing Heating to 71° 67°");
    expect(says("radiator", heat(71, 71)).words).toBe("Thing Set to 71° 71°");
    expect(says("radiator", entity("climate.t", "off", { ...F, current_temperature: 66 })).words).toBe("Thing Off 66°");
    expect(says("radiator", entity("climate.t", "dry", { ...F, current_temperature: 72, hvac_action: "drying" })).words).toBe("Thing Drying 72°");
    expect(says("radiator", entity("climate.t", "fan_only", { ...F, hvac_action: "fan" })).words).toBe("Thing Fan on");
    expect(says("radiator", entity("climate.t", "heat_cool", { ...F, current_temperature: 71, target_temp_low: 68, target_temp_high: 74, hvac_action: "idle" })).words).toBe("Thing 68° to 74° 71°");
    // One that tells no action heats while the room is under the target.
    expect(says("radiator", heat(64, 70, { hvac_action: undefined })).words).toContain("Heating to 70°");
  });

  it("lights the radiator's ribs for heat alone", () => {
    const lit = (one: LiveEntity) => (says("radiator", one).all.match(/fill="url\(#clrad-\d+h\)"/g) ?? []).length;
    const ember = (one: LiveEntity) => (says("radiator", one).all.match(/fill="url\(#clrad-\d+e\)"/g) ?? []).length;
    expect([lit(heat(60, 62)), lit(heat(60, 71)), lit(heat(60, 90))]).toEqual([2, 5, 7]);
    expect(lit(heat(15, 21.5, C))).toBe(5);
    expect([lit(heat(71, 71)), ember(heat(71, 71))]).toEqual([0, 5]);
    const cools = entity("climate.t", "cool", { ...F, current_temperature: 76, temperature: 72, hvac_action: "cooling" });
    expect([lit(cools), ember(cools)]).toEqual([0, 0]);
  });

  it("puts its balls around the target, and around the room with no ring while it is off", () => {
    const balls = (one: LiveEntity, watch = false) => [...says("galileo", one, {}, [], watch).all.matchAll(/font-weight="700"[^>]*>([\d.]+)</g)].map((m) => Number(m[1]));
    expect(balls(heat(67, 70))).toEqual([66, 68, 70, 72, 74]);
    expect(balls(heat(67, 70), true)).toEqual([68, 70, 72, 74]);
    expect(balls(heat(19, 21, C))).toEqual([19, 20, 21, 22, 23]);
    const off = entity("climate.t", "off", { ...F, current_temperature: 61 });
    expect(balls(off)).toEqual([57, 59, 61, 63, 65]);
    expect(says("galileo", off).all).not.toContain('r="15.1"');
    expect(says("galileo", heat(67, 70)).all).toContain('r="15.1"');
  });

  it("tells it in words, by how far the room is from the target", () => {
    const word = (one: LiveEntity) => says("warmwords", one).words.split(".")[0];
    expect([60, 64, 69, 73, 76].map((now) => word(heat(now, 70, { hvac_action: "idle" })))).toEqual(["Cold", "Cold", "Warm enough", "A bit warm", "Too warm"]);
    expect(word(heat(67, 70))).toBe("A bit cold");
    expect(word(entity("climate.t", "cool", { ...F, current_temperature: 72, temperature: 72 }))).toBe("Cool enough");
    expect(word(entity("climate.t", "heat_cool", { ...F, current_temperature: 73, target_temp_low: 66, target_temp_high: 74 }))).toBe("Warm enough");
    expect([60, 70, 80].map((now) => word(entity("climate.t", "off", { ...F, current_temperature: now })))).toEqual(["Chilly", "Fine as it is", "Hot in here"]);
    expect(word(heat(20, 21, C))).toBe("A bit cold");
    expect(word(entity("climate.t", "heat", { ...F, temperature: 60, hvac_action: "heating" }))).toBe("Heating");
    expect(says("warmwords", heat(64, 66)).words).toContain("64°, heating to 66°");
    expect(says("warmwords", entity("climate.t", "heat", { ...F, temperature: 60 }), {}, [], true).words).toContain("Thing set to 60°");
  });

  it("opens the nearest paint card with the real target on it", () => {
    const open = (one: LiveEntity) => /class=o[^>]*>/.exec(says("paintcard", one).all)?.[0];
    expect(says("paintcard", heat(66, 67)).words).toMatch(/67° ?Linen/);
    expect(says("paintcard", heat(66, 80)).words).toMatch(/80° ?Paprika/);
    expect(says("paintcard", heat(19, 21, C)).words).toMatch(/21° ?Honey/);
    expect(open(entity("climate.t", "off", { ...F, current_temperature: 66 }))).toBeUndefined();
    // One it cannot reach is left out.
    expect((says("paintcard", heat(66, 68, { max_temp: 72 })).all.match(/<i /g) ?? []).length).toBe(6);
  });

  it("rolls by its own steps and ends where it ends", () => {
    const wheel = (one: LiveEntity) => [...says("heatroller", one).all.matchAll(/letter-spacing="-.8"[^>]*>([\d.]+)</g)].map((m) => Number(m[1]));
    expect(wheel(heat(68, 72))).toEqual([69, 70, 71, 72, 73, 74, 75]);
    expect(wheel(heat(19, 21, C))).toEqual([19.5, 20, 20.5, 21, 21.5, 22, 22.5]);
    expect(wheel(heat(68, 95))).toEqual([92, 93, 94, 95]);
  });

  it("wears what the person set, else what suits a home in °C", () => {
    const wears = (one: LiveEntity, set?: string[]) => says("heatclothes", one, set === undefined ? {} : { set: { clothes: set } }).words;
    expect(wears(heat(64, 66))).toMatch(/Sweater weather$/);
    expect(wears(heat(64, 64))).toMatch(/Coat weather$/);
    expect(wears(heat(18, 21, C))).toMatch(/Shirt weather$/);
    expect(wears(heat(64, 66), ["Robe=60", "Hoodie=67"])).toMatch(/Hoodie weather$/);
    expect(wears(entity("climate.t", "off", { ...F, current_temperature: 64 }))).toBe("Thing Off, 64°");
  });
});

describe("a room's own warmth", () => {
  it("is one scale of color, and other ends for what is no room", () => {
    expect([40, 58, 70, 100].map((v) => warmColor(v, warmStops(false)))).toEqual(["#3f6fc4", "#3f6fc4", "#f2b159", "#cb3f33"]);
    expect(warmColor(21, warmStops(true))).toBe("#f2b159");
    expect([warmColor(-5, spread(-5, 5)), warmColor(5, spread(-5, 5))]).toEqual(["#3f6fc4", "#cb3f33"]);
  });

  it("has words that can be read on every color of it", () => {
    for (let v = 55; v < 80; v += 0.5) {
      const ground = warmColor(v, warmStops(false));
      expect(contrast(inkOn(ground), ground), String(v)).toBeGreaterThan(4.5);
    }
  });

  it("makes the cat curl up, sit or stretch, and a sensor's cat has no slide", () => {
    const cat = (now: number, set = {}) => says("cozycat", entity("sensor.t", String(now), { device_class: "temperature", unit_of_measurement: "°F" }), { set });
    expect([cat(65).words, cat(68).words, cat(71).words]).toEqual(["65° Thing Curled up, it is cold", "68° Thing Cozy, just right", "71° Thing All stretched out"]);
    expect(cat(65, { low: 60 }).words).toContain("Cozy, just right");
    expect(cat(65).all).not.toContain("clud");
    expect(says("cozycat", heat(64, 65)).all).toContain("clud");
    expect(says("cozycat", heat(64, 65)).words).toContain("Cold, heating to 65°");
  });

  it("shows a chip's arrow only while it heats or cools", () => {
    const bare = (one: LiveEntity) => livePicture({ ...given("colorchip", one.entity_id, [3, 2], {}, [one]) });
    expect(text(bare(heat(64, 70)).body)).toContain("opacity:.75");
    expect(text(bare(heat(70, 70)).body)).not.toContain("opacity:.75");
    expect(says("colorchip", entity("climate.t", "heat", { ...F, temperature: 60 })).words).toBe("Heat Thing");
  });

  it("is a blanket of the last week, gray where nobody knows", () => {
    expect(says("knitblanket", heat(67, 70)).words).toContain("The last 7 days");
    const none = says("knitblanket", entity("climate.t", "heat", { ...F, temperature: 60 }));
    expect(none.words).toContain("No history");
    expect(new Set([...none.all.matchAll(/% ?" stop-color="(#\w+)"/g)].map((m) => m[1]))).toEqual(new Set(["#4a4c54"]));
  });
});

describe("air", () => {
  it("feels as its warmth and its humidity say together", () => {
    expect([[60, 30], [60, 65], [60, 50], [80, 60], [80, 40], [70, 30], [70, 65], [70, 48]].map(([t, h]) => feltWords(t, h, 67, 74)))
      .toEqual(["Cold and dry", "Cold and damp", "A bit cold", "Muggy", "Too warm", "Too dry", "Too humid", "Comfortable"]);
    expect([feltWords(60, undefined, 67, 74), feltWords(undefined, 70, 67, 74)]).toEqual(["A bit cold", "Too humid"]);
    const dry = says("twoneedles", heat(70, 70), {}, [], true);
    expect(dry.words).toMatch(/70°/);
  });

  it("blows the ribbons by the place of the speed in the list", () => {
    const fan = (fan_mode: string | undefined, fan_modes = ["auto", "quiet", "low", "high"]) => blowOf(entity("climate.t", "cool", { fan_mode, fan_modes }));
    expect([fan("quiet").hard, fan("high").hard, fan("auto").hard, fan("on", ["auto", "on"]).hard]).toEqual([0.34, 1, 0.62, 1]);
    expect(fan("low")).toEqual({ hard: expect.closeTo(0.67), words: "Fan low" });
    expect(fan(undefined)).toEqual({ hard: 0.62, words: "" });
  });

  it("writes a word of the home as text and never as markup", () => {
    const one = entity("climate.t", "cool", { ...F, friendly_name: "<b>x</b>", current_temperature: 76, temperature: 72, fan_mode: "<i>", fan_modes: ["<i>"] });
    const markup: string[] = [];
    const walk = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (typeof value === "object" && value !== null) {
        const { strings, values } = value as { strings?: unknown; values?: unknown[] };
        if (strings === undefined) markup.push(...(values ?? []).filter((v): v is string => typeof v === "string"));
        else values?.forEach(walk);
      }
    };
    walk(livePicture(given("acribbons", one.entity_id, [12, 6], {}, [one])).body);
    expect(markup.length).toBeGreaterThan(0);
    expect(markup.join("")).not.toMatch(/<b>x|<i>/);
  });

  it("opens the fan as far as it blows, or half way in a preset", () => {
    expect(says("paperfan", entity("fan.t", "on", { percentage: 66, supported_features: 1 })).words).toBe("66 % Thing");
    expect(says("paperfan", entity("fan.t", "on", { percentage: null, preset_mode: "night_wind", supported_features: 9 })).words).toBe("Night wind Thing");
    expect(says("paperfan", entity("fan.t", "off", { percentage: 0, supported_features: 1 })).words).toBe("Off Thing");
  });

  it("says what the water heater does, and draws no number nobody tells", () => {
    const water = (state: string, attributes: Record<string, unknown>) => says("glasskettle", entity("water_heater.t", state, { max_temp: 140, ...attributes })).words;
    expect(water("eco", { temperature: 125, current_temperature: 100 })).toMatch(/100° Thing Heating to 125°$/);
    expect(water("eco", { temperature: 125, current_temperature: 122 })).toMatch(/Hot and ready$/);
    expect(water("eco", { temperature: 125 })).toBe("Thing Set to 125°");
    expect(water("off", { temperature: 125, current_temperature: 100 })).toMatch(/Off$/);
    expect(says("glasskettle", entity("sensor.kettle_t", "168", { device_class: "temperature", unit_of_measurement: "°F" })).words).toMatch(/168° Thing$/);
  });

  it("says what a humidifier does", () => {
    const damp = (state: string, attributes: Record<string, unknown>) => says("fogwindow", entity("humidifier.t", state, { humidity: 48, ...attributes })).words;
    expect(damp("on", { device_class: "dehumidifier", current_humidity: 60 })).toBe("Thing Drying to 48%");
    expect(damp("on", { device_class: "humidifier", current_humidity: 40 })).toMatch(/^Thing (Adding water, to|To) 48%$/);
    expect(damp("on", { current_humidity: 48 })).toBe("Thing Holds 48%");
    expect(damp("on", {})).toBe("Thing To 48%");
    expect([damp("off", { current_humidity: 64 }), damp("off", { current_humidity: 30 }), damp("off", { current_humidity: 50 }), damp("off", {})]).toEqual(["Thing Humid", "Thing Dry", "Thing Fine", "Thing Off"]);
  });

  it("reads coarse dust and an index on the scale of fine dust", () => {
    const dust = (value: number, device_class: string) => airOf(entity("sensor.t", String(value), { device_class }))?.dust;
    expect([dust(12, "pm25"), dust(54, "pm10"), dust(50, "aqi"), dust(125, "aqi"), dust(0, "aqi")]).toEqual([12, 12, 12, 45, 0]);
    expect(says("hazeview", entity("sensor.t", "20", { device_class: "pm25" })).words).toBe("A little hazy Thing 20 PM2.5");
    const alone = says("hazeview", entity("fan.t", "on", { percentage: 40, supported_features: 1 }), {}, []);
    expect(alone.words).toBe("Thing On at 40%");
  });

  it("reads each side of a bed as four levels", () => {
    const side = (id: string, state: string, attributes = {}) => { const { heat: level, words } = sideOf(entity(id, state, attributes)); return [level, words]; };
    expect([0, 1, 2, 3].map((v) => side("number.t", String(v), { min: 0, max: 3 })[1])).toEqual(["Off", "Low", "Medium", "High"]);
    // Only its lowest number is Off: a little warm is Low, and one that cools says its number.
    expect([side("number.t", "10", { min: 0, max: 100 }), side("number.t", "0", { min: 0, max: 100 })]).toEqual([[1, "Low"], [0, "Off"]]);
    expect(side("number.t", "-3", { min: -10, max: 10 })).toEqual([0, "-3"]);
    expect(side("select.t", "Cozy", { options: ["Off", "Mild", "Cozy", "Hot"] })).toEqual([2, "Cozy"]);
    expect(side("climate.t", "heat", { min_temp: 60, max_temp: 110, temperature: 100 })).toEqual([3, "High"]);
    expect(side("climate.t", "off", { min_temp: 60, max_temp: 110 })).toEqual([0, "Off"]);
    expect(sideOf(entity("number.t", "unavailable"))).toEqual({ gone: true, heat: 0, words: "Offline" });
  });

  it("says one word for what is wrong with the air", () => {
    const of = (cls: string, value: string, unit = "") => { const row = airRow(entity("sensor.t", value, { device_class: cls, unit_of_measurement: unit })); return [row?.level, row?.wrong]; };
    expect([of("carbon_dioxide", "899")[0], of("carbon_dioxide", "2000")[0], of("pm25", "12")[0]]).toEqual([0, 3, 1]);
    expect([of("humidity", "36"), of("humidity", "75")]).toEqual([[1, "Too dry"], [2, "Too damp"]]);
    expect([of("volatile_organic_compounds", "0.8", "mg/m³")[0], of("volatile_organic_compounds_parts", "0.8", "ppm")[0], of("temperature", "20")[0]]).toEqual([1, 2, undefined]);
    const strip = says("teststrip", entity("sensor.t", "unavailable", { device_class: "pm25" }), { with: { values: ["sensor.t"] } });
    expect(strip.words).toMatch(/^No answer/);
    expect(strip.cls).toBe("clna");
  });
});
