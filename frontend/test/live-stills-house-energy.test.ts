// What the stills of energy, media, the house and time read of a home, and the
// words they draw for every state.

import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type LiveEntity, liveFace } from "../src/watch-pages/live-tiles.js";
import { clockWords, fitting, kilowatts, minutesOf } from "../src/watch-pages/live/art.js";
import { cabinOf, carOf, chargeWords, inCelsius } from "../src/watch-pages/live/car.js";
import { flowOf, usersOf } from "../src/watch-pages/live/energy.js";
import type { LiveDraw } from "../src/watch-pages/live/kit.js";
import { alarmOf, doorOf } from "../src/watch-pages/live/lock.js";
import { workOf } from "../src/watch-pages/live/power.js";
import { moodOf, routineLine, sceneOn } from "../src/watch-pages/live/scenes.js";
import { livePicture } from "../src/watch-pages/live/still.js";
import { clockFace, clockOf, rowsOf } from "../src/watch-pages/live/timer.js";
import { appsOf, screenOf } from "../src/watch-pages/live/tv.js";
import { roomsDone } from "../src/watch-pages/live/vacuum.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const at = (seconds: number) => new Date(NOW + seconds * 1000).toISOString();
const is = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, last_changed?: string): LiveEntity =>
  ({ entity_id, state, attributes, last_changed }) as LiveEntity;
/** A drawer's view of a home: its entity, its roles and its options. */
const view = (entity: LiveEntity | undefined, roles: Record<string, LiveEntity[]> = {}, options: Record<string, unknown> = {}, sample = false): LiveDraw =>
  ({ entity, sample, role: (name: string) => roles[name] ?? [], option: (name: string) => options[name] }) as unknown as LiveDraw;

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}

describe("numbers", () => {
  it("reads power in any unit, and nothing from a sensor that is gone", () => {
    expect(kilowatts(is("sensor.a", "1480", { unit_of_measurement: "W" }))).toBeCloseTo(1.48);
    expect(kilowatts(is("sensor.a", "2.1", { unit_of_measurement: "kW" }))).toBeCloseTo(2.1);
    expect(kilowatts(is("sensor.a", "unavailable"))).toBeUndefined();
  });

  it("reads minutes from a number, a clock and a time", () => {
    expect(minutesOf(is("sensor.a", "2", { unit_of_measurement: "h" }), NOW)).toBe(120);
    expect(minutesOf(is("sensor.a", "1:12:30"), NOW)).toBe(72.5);
    expect(minutesOf(is("sensor.a", at(24 * 60)), NOW)).toBe(24);
    expect(minutesOf(is("sensor.a", at(-60)), NOW)).toBe(0);
    expect(minutesOf(is("sensor.a", "unknown"), NOW)).toBeUndefined();
  });

  it("takes the first words that fit, else the last", () => {
    expect(fitting(200, 12, "Locked, door open", "Ajar")).toBe("Locked, door open");
    expect(fitting(20, 12, "Locked, door open", "Door open", "Ajar")).toBe("Ajar");
  });
});

describe("energy", () => {
  it("gives the home the sun first, then the battery, then the grid", () => {
    const f = flowOf(1, 0.5, 0.7);
    expect(f.home).toBeCloseTo(2.2);
    expect([f.sh, f.bh, f.gh].map((v) => Number(v.toFixed(2)))).toEqual([1, 0.5, 0.7]);
  });

  it("sends what is left over to the battery and the grid", () => {
    const f = flowOf(4, -1.5, -1);
    expect(f).toMatchObject({ sh: 1.5, bh: 0, gh: 0, sb: 1.5, sg: 1, home: 1.5 });
  });

  it("lists what uses power, the most first, without the home's sources", () => {
    const users = usersOf([
      is("sensor.fridge_power", "96", { unit_of_measurement: "W" }), is("sensor.grid_power", "3000", { unit_of_measurement: "W" }),
      is("sensor.dryer_power", "2.14", { unit_of_measurement: "kW" }), is("sensor.tv_power", "0", { unit_of_measurement: "W" }),
    ], (one) => ({ "sensor.fridge_power": "Fridge Power", "sensor.dryer_power": "Dryer Power Usage" })[one.entity_id] ?? "Other");
    expect(users.map((one) => [one.name, one.watts])).toEqual([["Dryer", 2140], ["Fridge", 96]]);
  });
});

describe("a machine", () => {
  it("runs, is done or rests by its own words", () => {
    expect(workOf(view(is("sensor.w", "delicate_wash"), { left: [is("sensor.l", "30")] }), NOW)).toEqual({ mode: "run", phase: "Delicate wash", left: 30, part: 0.5 });
    expect(workOf(view(is("sensor.w", "finished")), NOW).mode).toBe("done");
    expect(workOf(view(is("sensor.w", "not_running")), NOW).mode).toBe("off");
  });

  it("runs by its power where it has no words", () => {
    const power = (state: string) => ({ power: [is("sensor.p", state, { unit_of_measurement: "W" })] });
    expect(workOf(view(is("switch.w", "on"), power("400")), NOW)).toMatchObject({ mode: "run", phase: "Running", part: undefined });
    expect(workOf(view(is("switch.w", "on"), power("2")), NOW).mode).toBe("off");
  });
});

describe("the TV and the robot", () => {
  it("counts on from where the TV last said it was, but not while it waits", () => {
    const film = { media_duration: 7200, media_position: 600, media_position_updated_at: at(-300), volume_level: 0.34, app_name: "Glow", entity_picture: "javascript:x" };
    expect(screenOf(is("media_player.tv", "playing", film), NOW)).toMatchObject({ on: true, playing: true, at: 15, length: 120, volume: 34, app: "Glow", picture: undefined });
    expect(screenOf(is("media_player.tv", "paused", film), NOW)).toMatchObject({ playing: false, plays: true, at: 10 });
    expect(screenOf(is("media_player.tv", "standby"), NOW).on).toBe(false);
  });

  it("puts inputs last and keeps the app that plays", () => {
    expect(appsOf([], ["HDMI 1", "Netflix", "YouTube"], undefined, 3)).toEqual(["Netflix", "YouTube", "HDMI 1"]);
    expect(appsOf([], ["Netflix", "YouTube", "Plex"], "Plex", 2)).toEqual(["Netflix", "Plex"]);
    expect(appsOf(["Plex"], ["Netflix", "Plex"], "Netflix", 4)).toEqual(["Plex"]);
  });

  it("does one room after another", () => {
    const line = [[0, 0], [10, 0]] as const;
    expect(roomsDone([line, line], 75)).toEqual([1, 0.5]);
    expect(roomsDone([line, line], 0)).toEqual([0, 0]);
  });
});

describe("the car", () => {
  const level = (state: string) => is("sensor.kona_battery", state, { unit_of_measurement: "%", device_class: "battery" });
  const on = is("binary_sensor.c", "on");

  it("says how it charges, with only what the home has", () => {
    const limit = is("number.l", "80");
    const ready = is("sensor.r", "90", { unit_of_measurement: "min" });
    const words = (roles: Record<string, LiveEntity[]>, short = false) => chargeWords(carOf(view(level("64"), roles), NOW), short);
    expect(words({})).toBe("Charged to 64%");
    expect(words({ charging: [on] })).toBe("Charging, 64%");
    expect(words({ charging: [on], limit: [limit] })).toBe("Charging to 80%");
    expect(words({ charging: [on], limit: [limit], ready: [ready] }, true)).toBe(`80% at ${clockWords(new Date(NOW + 5_400_000))}`);
    expect(chargeWords(carOf(view(level("80"), { charging: [on], limit: [limit] }), NOW), false)).toBe("Full to 80%");
  });

  it("knows fuel by its words, and a car that says nothing", () => {
    expect(chargeWords(carOf(view(is("sensor.wagon_fuel_level", "70")), NOW), false)).toBe("Fuel 70%");
    expect(carOf(view(level("unavailable")), NOW)).toMatchObject({ gone: true, locked: undefined });
  });

  it("sets the cabin's fill by its target in either unit", () => {
    const us = is("climate.c", "off", { temperature: 70, current_temperature: 41, max_temp: 82 });
    const eu = is("climate.c", "heat", { temperature: 21.1, current_temperature: 26, max_temp: 28 });
    expect([inCelsius(us), inCelsius(eu)]).toEqual([false, true]);
    expect(cabinOf(view(us))).toMatchObject({ on: false, fill: 50, up: true });
    expect(cabinOf(view(eu)).fill).toBeCloseTo(50, 0);
    expect(cabinOf(view(eu))).toMatchObject({ on: true, up: false });
    expect(cabinOf(view(is("switch.c", "on")))).toMatchObject({ on: true, fill: 100, up: undefined });
  });
});

describe("the lock and the alarm", () => {
  it("warns of a door that is locked but stands open", () => {
    expect(doorOf("locked", "lock", true)).toMatchObject({ open: false, warn: true, words: "Locked, door open" });
    expect(doorOf("unlocked", "lock", true)).toMatchObject({ open: true, warn: false, words: "Unlocked" });
    expect(doorOf("jammed", "lock", false)).toMatchObject({ warn: true, words: "Jammed" });
    expect(doorOf("closing", "garage", false)).toMatchObject({ open: false, busy: true, words: "Closing" });
    expect(doorOf(undefined, "gate", true)).toMatchObject({ gone: true, warn: false, words: "Offline" });
  });

  it("counts the time to leave only where it is known", () => {
    const leaving = (more: Record<string, unknown>) => is("alarm_control_panel.a", "arming", more, at(-12));
    expect(alarmOf(leaving({ delay: 30 }), undefined, [], NOW)).toMatchObject({ state: "wait", left: 18, all: 30 });
    expect(alarmOf(leaving({}), 60, [], NOW).left).toBe(48);
    expect(alarmOf(leaving({}), undefined, [], NOW).left).toBeUndefined();
    expect(alarmOf(leaving({ delay: 5 }), undefined, [], NOW).left).toBeUndefined();
  });

  it("offers only the ways the alarm has, and names what set it off", () => {
    expect(alarmOf(is("alarm_control_panel.a", "disarmed", { supported_features: 3 }), undefined, [], NOW).ways.map((way) => way.name)).toEqual(["Home", "Away"]);
    expect(alarmOf(is("alarm_control_panel.a", "triggered"), undefined, ["Side door"], NOW)).toMatchObject({ state: "ring", what: "Side door" });
    expect(alarmOf(is("alarm_control_panel.a", "armed_night"), undefined, ["Side door"], NOW)).toMatchObject({ state: "on", way: "Night", what: undefined });
  });
});

describe("scenes and routines", () => {
  it("draws a scene by the words in its name", () => {
    expect(["Movie Night", "Bedtime", "Cozy", "Dinner Party", "Homework", "Bright", "Party"].map(moodOf)).toEqual(["movie", "night", "relax", "dinner", "focus", "bright", "plain"]);
  });

  it("has the scene used last on, until one of its lights is changed", () => {
    const list = [is("scene.a", at(-600), { entity_id: ["light.a"] }), is("scene.b", at(-900)), is("script.c", "off", { last_triggered: at(-1200) })];
    const light = (when: number) => () => is("light.a", "on", {}, at(when));
    expect(sceneOn(list, light(-598))).toBe(0);
    expect(sceneOn(list, light(-300))).toBe(-1);
    expect(sceneOn([is("scene.a", "unknown")], () => undefined)).toBe(-1);
  });

  it("says only the steps that a routine has something for", () => {
    const roles = { locks: [is("lock.a", "locked")], lights: [is("light.a", "on")] };
    expect(routineLine(view(undefined, roles, { type: "night" }), false)).toBe("Lock up, lights off");
    expect(routineLine(view(undefined, roles, { type: "night", skip: ["lock"] }), false)).toBe("Lights off");
    const heat = { heat: [is("climate.a", "heat", { temperature: 20, max_temp: 30 })] };
    expect(routineLine(view(undefined, heat, { type: "morning" }), false)).toBe("Heat to 21°");
    expect(routineLine(view(undefined, {}, { type: "leaving" }), false)).toBe("Nothing to do");
  });
});

describe("timers and lists", () => {
  it("writes the time left as a clock", () => {
    expect([504, 0, 3600, 7500].map(clockFace)).toEqual(["8:24", "0:00", "60:00", "2:05:00"]);
  });

  it("runs to its end, and is done after it", () => {
    const run = (end: number) => clockOf(is("timer.a", "active", { duration: "0:12:00", finishes_at: at(end) }), NOW);
    expect(run(504)).toEqual({ mode: "run", left: 504, length: 720 });
    expect(run(-3)).toEqual({ mode: "done", left: 0, length: 720 });
    expect(clockOf(is("timer.a", "paused", { duration: "0:12:00", remaining: "0:08:24" }), NOW)).toEqual({ mode: "pause", left: 504, length: 720 });
    expect(clockOf(is("timer.a", "idle", { duration: "1 day, 0:00:10" }), NOW).left).toBe(86_410);
  });

  it("never has more rows than are open", () => {
    expect(rowsOf(is("todo.home", "2"), 2)).toHaveLength(2);
    expect(rowsOf(is("todo.shopping", "1"), 1)).toEqual(["Milk"]);
    expect(rowsOf(is("todo.home", "0"), 0)).toEqual([]);
  });
});

describe("the whole machine of an Appliance tile", () => {
  const still = (state: string, set: Record<string, unknown>) => {
    const entity = is("sensor.a", state), face = liveFace("appliance")!;
    const tile = { id: "T", entityId: "sensor.a", gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 4, tileControl: "live", live: { face: "appliance", set } } as unknown as WatchPageTile;
    return text(livePicture({ tile, face, device: "iphone", width: 361, height: 120, states: { "sensor.a": entity } as never, home: {} as never }).body);
  };

  it("is drawn only when it is asked for", () => {
    expect(still("running", { type: "dryer" })).not.toContain("machine-");
    expect(still("running", { type: "dryer", look: "door" })).not.toContain("machine-");
    expect(still("running", { type: "dryer", look: "machine" })).toContain("dress/machine-dryer-run.webp");
  });

  it("has a picture for every machine and state", () => {
    for (const type of ["washer", "dryer", "dish", "oven"]) for (const [state, name] of [["running", "run"], ["finished", "done"], ["off", "off"]] as const) {
      const file = /machine-[\w-]+\.webp/.exec(still(state, { type, look: "machine" }))?.[0];
      expect(file).toBe(`machine-${type}-${name}.webp`);
      expect(existsSync(new URL(`../src/watch-pages/dress/files/${file}`, import.meta.url))).toBe(true);
    }
  });

  it("is always drawn for a coffee maker and a fridge", () => {
    expect(still("brewing", { type: "coffee" })).toContain("machine-coffee-run.webp");
    expect(still("finished", { type: "coffee" })).toContain("I poured it");
    expect(still("37.4", { type: "fridge" })).toContain("machine-fridge-off.webp");
    for (const name of ["coffee-off", "coffee-run", "coffee-done", "fridge-off", "fridge-run"]) expect(existsSync(new URL(`../src/watch-pages/dress/files/machine-${name}.webp`, import.meta.url))).toBe(true);
  });

  it("says how cold a fridge is, and that its door is open", () => {
    const words = (state: string, minutes: number) => {
      const door = is("binary_sensor.fridge_door", state, { device_class: "door" }), cold = is("sensor.fridge", "36.7", { unit_of_measurement: "°F", device_class: "temperature" });
      const face = liveFace("appliance")!;
      const tile = { id: "T", entityId: door.entity_id, gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 4, tileControl: "live", live: { face: "appliance", with: { temperature: cold.entity_id } } } as unknown as WatchPageTile;
      const states = { [door.entity_id]: { ...door, last_changed: new Date(Date.now() - minutes * 60_000 + 5_000).toISOString() }, [cold.entity_id]: cold };
      return text(livePicture({ tile, face, device: "iphone", width: 361, height: 120, states: states as never, home: {} as never }).body);
    };
    expect(words("off", 9)).toContain("37°");
    expect(words("off", 9)).toContain("Closed");
    expect(words("on", 3)).toContain("Door open");
    expect(words("on", 3)).toContain("For 3 min, 37°");
  });

  it("runs by the power of a coffee maker, or by its plain switch", () => {
    const words = (state: string, watts?: string) => {
      const plug = is("switch.coffee_maker", state), meter = is("sensor.coffee_power", watts ?? "0", { unit_of_measurement: "W", device_class: "power" });
      const face = liveFace("appliance")!;
      const tile = { id: "T", entityId: plug.entity_id, gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 4, tileControl: "live", live: { face: "appliance", with: watts === undefined ? {} : { power: meter.entity_id } } } as unknown as WatchPageTile;
      return text(livePicture({ tile, face, device: "iphone", width: 361, height: 120, states: { [plug.entity_id]: plug, [meter.entity_id]: meter } as never, home: {} as never }).body);
    };
    expect(words("on", "900")).toContain("Brewing");
    expect(words("on", "40")).toContain("Not brewing");
    expect(words("off")).toContain("Tap to start");
    expect(words("on")).toContain("machine-coffee-run.webp");
  });
});

describe("the words of every state", () => {
  const STATES: Readonly<Record<string, readonly LiveEntity[]>> = {
    plug: ["on", "off"].map((s) => is("switch.a", s)),
    appliance: ["running", "delicate_wash", "finished", "off"].map((s) => is("sensor.a", s)),
    tv: ["playing", "paused", "idle", "off"].map((s) => is("media_player.a", s)),
    keys: ["playing", "off"].map((s) => is("media_player.a", s)),
    apps: ["playing", "off"].map((s) => is("media_player.a", s, { source_list: ["Netflix", "HDMI 1"], source: "Netflix" })),
    vacuum: ["cleaning", "paused", "returning", "docked", "error"].map((s) => is("vacuum.a", s)),
    car: ["64"].map((s) => is("sensor.a_battery", s, { unit_of_measurement: "%", device_class: "battery" })),
    cabin: ["off", "heat"].map((s) => is("climate.a", s, { temperature: 70, current_temperature: 41 })),
    lock: ["locked", "unlocked", "locking", "unlocking", "jammed"].map((s) => is("lock.a", s)),
    alarm: ["disarmed", "arming", "pending", "armed_home", "armed_vacation", "armed_custom_bypass", "triggered"].map((s) => is("alarm_control_panel.a", s)),
    timer: ["idle", "active", "paused"].map((s) => is("timer.a", s, { duration: "0:12:00" })),
    todo: ["0", "1", "40"].map((s) => is("todo.a", s)),
  };

  it("are whole at every size, and none is a dash", () => {
    for (const [id, list] of Object.entries(STATES)) {
      const face = liveFace(id as Parameters<typeof liveFace>[0])!;
      expect(face, id).toBeDefined();
      for (const entity of [...list, { ...list[0]!, state: "unavailable" }, { ...list[0]!, state: "unknown", attributes: {} }]) {
        for (const device of ["iphone", "watch"] as const) {
          for (const [colSpan, rowSpan] of face.size[device].drawn) {
            const tile = { id: "T", entityId: entity.entity_id, gridCol: 0, gridRow: 0, colSpan, rowSpan, tileControl: "live", live: { face: id } } as unknown as WatchPageTile;
            const { body, vars, cls } = livePicture({ tile, face, device, width: colSpan * 16, height: rowSpan * 16, states: { [entity.entity_id]: entity } as never, home: {} as never });
            const where = `${id} ${entity.state} ${device} ${colSpan} x ${rowSpan}`;
            expect(text(body), where).not.toMatch(/undefined|NaN|Infinity|\[object|[–—]/);
            expect(vars ?? "", where).not.toMatch(/undefined|NaN/);
            if (entity.state === "unavailable") expect(cls ?? "", where).toMatch(/gone|off/);
          }
        }
      }
    }
  });
});
