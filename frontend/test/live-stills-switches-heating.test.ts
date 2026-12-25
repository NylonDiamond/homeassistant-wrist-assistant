// The stills of switches and of heating: what each says of a real home, and
// what it says where the home has less than its drawing.

import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import { heatOf } from "../src/watch-pages/live/climate.js";
import { dayWords, heatingFamily, speedsOf } from "../src/watch-pages/live/heating.js";
import { liveIsExample, liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import { fitWords, lastRan, line, lines, runsNow, symbolOf, widthOf } from "../src/watch-pages/live/switch-parts.js";
import { switchesFamily } from "../src/watch-pages/live/switches.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const entity = (id: string, state: string, attributes: Record<string, unknown> = {}): LiveEntity => ({ entity_id: id, state, attributes: { friendly_name: "Thing", ...attributes } }) as LiveEntity;
type Size = readonly [number, number];
function given(face: string, id: string, [cols, rows]: Size, live: object = {}, more: LiveEntity[] = [], watch = false) {
  const tile = { id: "T", entityId: id, gridCol: 0, gridRow: 0, colSpan: cols, rowSpan: rows, tileControl: "live", live: { face, ...live } } as unknown as WatchPageTile;
  const states = { ...LIVE_STATES, ...Object.fromEntries(more.map((one) => [one.entity_id, one])) } as Record<string, LiveEntity>;
  return { tile, face: liveFace(face)!, device: watch ? "watch" as const : "iphone" as const, width: watch ? cols * 16.8 - 4 : cols * 30.9 - 10, height: watch ? rows * 16.3 - 4 : rows * 32.6 - 10, states, home: LIVE_HOME };
}
const drawn = (...args: Parameters<typeof given>) => { const { body, cls, vars } = livePicture(given(...args)); return { said: text(body), cls: cls ?? "", vars: vars ?? "" }; };
const FACES = [...Object.keys(switchesFamily.stills), ...Object.keys(heatingFamily.stills)];

describe("every one of them", () => {
  it("is drawn at every size with a home, an empty one and none, never with a broken word", () => {
    expect(FACES).toHaveLength(14);
    for (const id of FACES) {
      const face = liveFace(id)!;
      for (const device of ["iphone", "watch"] as const) for (const size of face.size[device].drawn) {
        const input = given(id, String(face.example.entityId), size as unknown as Size, face.example.live as object, [], device === "watch");
        for (const home of [{}, { states: {}, home: {} }, { states: undefined, home: undefined }]) {
          const { body, vars, cls } = livePicture({ ...input, ...home });
          expect(`${text(body)} ${vars ?? ""} ${cls ?? ""}`, `${id} ${device} ${size}`).not.toMatch(/undefined|NaN|\[object|[–—]|Infinity/);
        }
      }
    }
  });

  it("shows the example of the table from the demo home itself, not a sample", () => {
    for (const id of FACES) {
      const face = liveFace(id)!;
      const input = given(id, String(face.example.entityId), face.size.iphone.first as unknown as Size, face.example.live as object);
      expect(liveIsExample(input, liveDraw(input)), id).toBe(false);
      expect(livePicture(input).cls ?? "", id).not.toContain("gone");
    }
  });
});

describe("a name with a space at its end", () => {
  it("is made shorter and never asked for ever", () => {
    expect(fitWords("Upstairs Guest Bedroom Thermostat ", 60, 13)).toBe("Upstairs");
    expect(fitWords("  Bedroomthermostat  ", 20, 13)).toBe("Bedroomthermostat");
    const heat = entity("climate.a", "heat", { friendly_name: "Upstairs Guest Bedroom Thermostat ", current_temperature: 66, temperature: 68 });
    const scene = entity("scene.a", "unknown", { friendly_name: "Goodnight everybody upstairs and downstairs " });
    for (const watch of [false, true]) {
      expect(drawn("heatrooms", "live.A", [12, 6], { with: { rooms: ["climate.a"] } }, [heat], watch).said).toContain("Upstairs");
      expect(drawn("fourkeys", "live.A", [6, 6], { with: { keys: ["scene.a"] } }, [scene], watch).said).toContain("Goodnight");
    }
  });
});

describe("switches", () => {
  it("are on, off or offline", () => {
    expect(drawn("rocker", "switch.lamp_plug", [4, 6]).cls).toBe("on");
    expect(drawn("rocker", "switch.patio", [4, 6]).cls).toBe("");
    const lost = drawn("toggle", "switch.nowhere", [12, 2]);
    expect(lost.cls).toBe("gone");
    expect(lost.said).toContain("Offline");
  });

  it("say when a thing last ran, and that one never did", () => {
    const now = new Date(2026, 11, 25, 16, 0);
    const at = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
    expect(lastRan(entity("button.a", at(0.1)), now)).toMatch(/\d/);
    expect(lastRan(entity("button.a", at(9)), now)).toBe("Last week");
    expect(lastRan(entity("script.a", "off", { last_triggered: at(9) }), now)).toBe("Last week");
    expect(lastRan(entity("button.a", "unknown"), now)).toBeUndefined();
    const never = drawn("push", "button.a", [4, 6], {}, [entity("button.a", "unknown")]);
    expect(never.said).toContain("Not run yet");
    expect(never.cls).toBe("");
    expect(runsNow(entity("script.a", "on"))).toBe(true);
    expect(drawn("push", "script.a", [4, 6], {}, [entity("script.a", "on")]).said).toContain("Running");
  });

  it("an automation is paused when it is off", () => {
    expect(drawn("automation", "automation.a", [12, 2], {}, [entity("automation.a", "off", { last_triggered: "2026-12-01T10:00:00Z" })]).said).toContain("Paused");
    expect(drawn("automation", "automation.a", [12, 2], {}, [entity("automation.a", "on", { current: 1 })]).said).toContain("Running now");
  });

  it("on for a while makes up no minutes, and shows the person's own times", () => {
    const own = drawn("onfor", "switch.towel_heater", [12, 3], { set: { times: ["5 min=5", "Bath=40"] } });
    expect(own.said).toContain("Bath");
    expect(own.said).not.toMatch(/Off in|1 hour/);
    expect(drawn("onfor", "switch.towel_heater", [6, 5]).said).toContain(">On<");
    // The watch has room for three.
    expect(drawn("onfor", "switch.towel_heater", [12, 5], {}, [], true).said).not.toContain("2 hours");
  });

  it("four in one shows the first four, and which are on", () => {
    const keys = ["scene.movie", "switch.patio", "switch.lamp_plug", "script.all_off", "scene.night"];
    const { said } = drawn("fourkeys", "live.A", [6, 5], { with: { keys } });
    expect(said).toContain("Movie");
    expect(said).not.toContain("Night");
    expect(said).toContain("#ffffff90");
    expect(symbolOf(entity("light.night", "on"))).toBe("lightbulb.fill");
  });
});

describe("words that fit", () => {
  it("are whole ones", () => {
    expect(fitWords("Living Room", 60, 14.5)).toBe("Living");
    expect(fitWords("Restart the Living Room Router", 80, 14.5)).toBe("Restart");
    expect(widthOf(fitWords("Upstairs Hallway Christmas Tree", 120, 14.5), 14.5)).toBeLessThanOrEqual(120);
  });
});

describe("words with little room", () => {
  const said = (value: unknown) => text(value).replace(/<br \/>/g, "|").replace(/<[^>]*>/g, "");
  it("end early where they could not be read smaller", () => {
    expect(said(line("Wohnzimmerbeleuchtung", 90, { size: 14.5 }))).toMatch(/^Wohnzimmer.*…$/);
    expect(said(line("Wohnzimmerbeleuchtung", 150, { size: 14.5 }))).toBe("Wohnzimmerbeleuchtung");
    // The size is always told: a button's own is smaller than its style's.
    expect(text(line("Comfort", 38, { size: 8 }))).toContain("font-size:8.0px");
  });
  it("go on two lines about as long, and end on no loose word", () => {
    expect(said(lines("1 hour 30 min", 55, { size: 13 }))).toBe("1 hour|30 min");
    expect(said(lines("Away and vacation", 34, { size: 12 }))).not.toMatch(/and$/);
  });
  it("a percent sign and a W are as wide as they are", () => {
    expect(widthOf("100%", 10)).toBeGreaterThan(29);
    expect(widthOf("É", 10)).toBe(widthOf("E", 10));
  });
});

describe("what is out of reach", () => {
  it("a switch says so at every size, and a slide does not ask for a slide", () => {
    for (const [size, watch] of [[[6, 3], false], [[4, 3], false], [[6, 2], false], [[12, 2], false], [[6, 4], true], [[12, 3], true]] as const) {
      expect(drawn("toggle", "switch.a", size, {}, [entity("switch.a", "unavailable")], watch).said, String(size)).toContain("Offline");
    }
    expect(drawn("sliderun", "button.a", [12, 2], {}, [entity("button.a", "unavailable")]).said).not.toContain("Slide to run");
  });
});

describe("heating", () => {
  const F = { min_temp: 50, max_temp: 90, hvac_modes: ["off", "heat", "cool"] };
  const C = { min_temp: 7, max_temp: 35, hvac_modes: ["off", "heat"], target_temp_step: 0.5, current_temperature: 20.5 };

  it("a thermometer is as high as its target, in the color of what it does", () => {
    const heats = drawn("heatpull", "climate.a", [3, 6], {}, [entity("climate.a", "heat", { ...F, current_temperature: 60, temperature: 70 })]);
    expect(heats.cls).toBe("on");
    expect(heats.said).toContain(`height:${((6 * 32.6 - 10) / 2).toFixed(1)}px`);
    expect(drawn("heatpull", "climate.a", [3, 6], {}, [entity("climate.a", "cool", { ...F, current_temperature: 78, temperature: 70 })]).cls).toBe("on cold");
    expect(drawn("heatpull", "climate.a", [3, 6], {}, [entity("climate.a", "off", { ...F, current_temperature: 60, temperature: 70 })]).said).toContain(">Off<");
  });

  it("puts the room's number on no edge, line or word", () => {
    for (const [now, to] of [[64, 70], [70, 72], [86, 89], [78, 72], [52, 55]] as const) for (const rows of [5, 6]) {
      const { said } = drawn("heatpull", "climate.a", [3, rows], {}, [entity("climate.a", "heat", { ...F, current_temperature: now, temperature: to })]);
      const at = (cls: RegExp) => Number(cls.exec(said)![1]);
      const place = at(/class="mt" style=bottom:([\d.]+)px/);
      const edge = at(/class="fl" style=height:([\d.]+)px/);
      const mark = at(/class=mk[^>]*bottom:([\d.]+)px/);
      for (const y of [edge, mark]) expect(place + 2 >= y || place + 12 <= y, `${now} ${to} ${rows}`).toBe(true);
    }
  });

  it("with two set points shows the one in use", () => {
    expect(drawn("heatsteps", "climate.a", [3, 6], {}, [entity("climate.a", "heat_cool", { ...F, current_temperature: 64, target_temp_low: 66, target_temp_high: 75, hvac_action: "heating" })]).said).toContain("66°");
  });

  it("the temperatures are in the home's own unit until a person sets them", () => {
    const in21 = entity("climate.a", "heat", { ...C, temperature: 21 });
    const usual = drawn("heatpresets", "climate.a", [12, 3], {}, [in21]).said;
    expect(usual).toContain("Home 21°");
    expect(usual).toContain("Away 16°");
    expect(usual.match(/class=o\b/g)).toHaveLength(1);
    expect(drawn("heatpresets", "climate.a", [12, 3], { set: { temps: ["Warm=22.5"] } }, [in21]).said).toContain("Warm 22.5°");
  });

  it("are ones to cool to while it cools, and a person's own stay", () => {
    const said = (one: LiveEntity, live = {}) => drawn("heatpresets", "climate.a", [12, 3], live, [one]).said;
    const shown = (one: LiveEntity, live = {}) => [...said(one, live).matchAll(/(Home|Sleep|Away) ([\d.]+)°/g)].map((m) => Number(m[2]));
    const at = (state: string, unit: object, more: object) => entity("climate.a", state, { ...unit, ...more });
    expect(shown(at("cool", F, { temperature: 74, current_temperature: 78 }))).toEqual([74, 72, 82]);
    expect(shown(at("cool", C, { temperature: 23, current_temperature: 26 }))).toEqual([23, 22, 28]);
    expect(shown(at("heat", F, { temperature: 70, current_temperature: 78 }))).toEqual([70, 65, 60]);
    // Of one target for both, what it does now tells.
    expect(shown(at("auto", F, { temperature: 74, current_temperature: 78 }))).toEqual([74, 72, 82]);
    // With two targets it is the one in use.
    const both = { target_temp_low: 66, target_temp_high: 76 };
    expect(shown(at("heat_cool", F, { ...both, current_temperature: 75 }))).toEqual([74, 72, 82]);
    expect(shown(at("heat_cool", F, { ...both, current_temperature: 67 }))).toEqual([70, 65, 60]);
    expect(shown(at("off", F, { hvac_modes: ["off", "cool"] }))).toEqual([74, 72, 82]);
    // One that is off and does both says no number: it wakes in either.
    const off = at("off", F, { hvac_modes: ["off", "heat", "cool"] });
    expect(shown(off)).toEqual([]);
    expect(said(off)).toMatch(/Home.*Sleep.*Away/s);
    // Never past what the thermostat takes.
    expect(shown(at("cool", { ...F, max_temp: 80 }, { temperature: 74 }))).toEqual([74, 72, 80]);
    expect(shown(at("cool", F, { temperature: 74 }), { set: { temps: ["Home=70", "Sleep=65", "Away=61"] } })).toEqual([70, 65, 61]);
  });

  it("the thermostat's own presets are four at most, without None", () => {
    const own = entity("climate.a", "heat", { ...C, temperature: 21, supported_features: 17, preset_modes: ["none", "eco", "comfort", "sleep", "away", "boost"], preset_mode: "eco" });
    const { said } = drawn("heatpresets", "climate.a", [12, 3], {}, [own]);
    expect(said).toContain("Eco");
    expect(said).not.toMatch(/None|Boost/);
  });

  it("says how many rooms more there are than rows", () => {
    const rooms = Array.from({ length: 6 }, (_, i) => entity(`climate.r${i}`, "heat", { ...F, friendly_name: `Room ${i}`, current_temperature: 66, temperature: 68 }));
    const { said } = drawn("heatrooms", "live.A", [12, 6], { with: { rooms: rooms.map((one) => one.entity_id) } }, rooms);
    expect(said).toContain("Room 3");
    expect(said).not.toContain("Room 4");
    expect(said).toContain("2 more");
  });

  it("the day tells no schedule, which a thermostat does not", () => {
    expect(dayWords(heatOf(entity("climate.a", "heat", { ...F, current_temperature: 66, temperature: 70 })), false)).toBe("Heating to 70°");
    expect(dayWords(heatOf(entity("climate.a", "off", F)), false)).toBe("Off");
    // With no temperature of the room there is no line to draw.
    expect(drawn("heatday", "climate.a", [12, 5], {}, [entity("climate.a", "heat", { ...F, temperature: 70 })]).said).not.toContain("<svg class=\"art\"");
    // The big number is the room's: a target does not stand in for it.
    expect(drawn("heatday", "climate.a", [12, 5], {}, [entity("climate.a", "heat", { ...F, temperature: 70 })]).said.match(/70°/g)).toHaveLength(1);
  });

  it("a fan has a button for each of four speeds, else three", () => {
    expect(speedsOf(entity("fan.a", "on", { percentage_step: 25 })).map((one) => one.v)).toEqual([0, 25, 50, 75, 100]);
    expect(speedsOf(entity("fan.a", "on", { percentage_step: 10 })).map((one) => [one.words, one.v])).toEqual([["Off", 0], ["Low", 30], ["Medium", 70], ["High", 100]]);
    expect(speedsOf(entity("fan.a", "on", { percentage_step: 100 })).map((one) => one.words)).toEqual(["Off", "On"]);
    expect(drawn("fanspeeds", "fan.a", [6, 4], {}, [entity("fan.a", "on", { percentage: 45, percentage_step: 1 })]).said).toContain("45%");
    expect(drawn("fanspeeds", "fan.a", [6, 4], {}, [entity("fan.a", "on", { preset_mode: "breeze" })]).said).toContain("Breeze");
    expect(drawn("fanspeeds", "fan.a", [6, 4], {}, [entity("fan.a", "off", { percentage: 0, percentage_step: 50, supported_features: 1 })]).said).toContain(">Off<");
  });

  it("a fan whose light nobody picked says so", () => {
    expect(drawn("fanlight", "fan.a", [6, 4], {}, [entity("fan.a", "on", { percentage: 40 })]).said).toContain("No light");
    expect(drawn("fanlight", "fan.a", [6, 6], {}, [entity("fan.a", "on", { percentage: 40 })], true).said).toContain("No light");
    expect(drawn("fanlight", "fan.living_room", [6, 4]).said).toContain("60%");
  });
});
