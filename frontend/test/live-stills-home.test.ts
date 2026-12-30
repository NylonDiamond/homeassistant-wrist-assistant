// What the stills of the room, climate, camera and weather families say of a
// home: the logic behind the drawings, with homes that miss things.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { LiveEntity } from "../src/watch-pages/live-tiles.js";
import { agendaOf, alongDay, planWhen, plansOf, ticksThatFit } from "../src/watch-pages/live/agenda.js";
import { motionWords, rings, seenBy } from "../src/watch-pages/live/camera.js";
import { dayOf, readingWords, roomHeats, scaleOf, stepAt } from "../src/watch-pages/live/chart.js";
import { amountOf, chipsThatFit, choiceWords, heatOf, heatWords, rulerMarks } from "../src/watch-pages/live/climate.js";
import { calmWords, dayRail, looseOf, openingOf } from "../src/watch-pages/live/doors.js";
import { placeAll, somebody } from "../src/watch-pages/live/people.js";
import { airOf, gripOnWords, isDay, roomOf, sceneNow, shadeOf, slatsOpen } from "../src/watch-pages/live/room.js";
import { isElsewhere, sunHours, weatherOf } from "../src/watch-pages/live/sky.js";
import { ageWords, andWords, cssUrl, digits, minutesOf, minutesSince, stepDigits } from "../src/watch-pages/live/words.js";

const NOW = new Date(2026, 0, 14, 21, 40).getTime();
const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
const one = (entity_id: string, state: string, attributes: Record<string, unknown> = {}, minutes?: number): LiveEntity =>
  ({ entity_id, state, attributes, ...(minutes === undefined ? {} : { last_changed: ago(minutes) }) }) as LiveEntity;
const nameOf = (entity: LiveEntity) => String(entity.attributes?.friendly_name ?? entity.entity_id);

describe("words", () => {
  it("say how long, how much and which", () => {
    expect([0.4, 12.9, 61, 1500, 4000].map(ageWords)).toEqual(["now", "12 min", "1 h", "a day", "2 days"]);
    expect(andWords(["Doors", "windows", "locks"])).toBe("Doors, windows and locks");
    expect(digits(21.04)).toBe("21");
    expect([1, 0.5, 0.25].map(stepDigits)).toEqual([0, 1, 2]);
  });

  it("read the time of a sensor in its own unit, and nothing of an unknown one", () => {
    expect(minutesOf(one("sensor.a", "2", { unit_of_measurement: "h" }))).toBe(120);
    expect(minutesOf(one("sensor.a", new Date(NOW + 600_000).toISOString()), NOW)).toBe(10);
    expect(minutesOf(one("sensor.a", "unknown"))).toBeUndefined();
    expect(minutesSince(one("sensor.a", "on"), NOW)).toBeUndefined();
  });

  it("keep an address inside its quotes", () => {
    expect(cssUrl('/a")b\\')).toBe('url("/a%22)b%5C")');
  });
});

describe("a room", () => {
  const scenes = [one("scene.relax", ago(300)), one("scene.movie", ago(20)), one("scene.new", "unknown")];
  it("has the scene used last on, until a lamp changes after it", () => {
    expect(sceneNow(scenes, [one("light.a", "on", {}, 20)])).toBe(1);
    expect(sceneNow(scenes, [one("light.a", "on", {}, 5)])).toBe(-1);
    expect(sceneNow([one("scene.new", "unknown")], [])).toBe(-1);
  });

  it("takes only what the home has", () => {
    const home: Record<string, LiveEntity[]> = { lights: [one("light.a", "unavailable")], temperature: [one("climate.a", "heat", { current_temperature: 20.6 })], music: [one("media_player.a", "paused")] };
    const room = roomOf((name) => home[name] ?? [], nameOf);
    expect(room).toMatchObject({ gone: true, lamps: [], scene: -1, temp: "21", music: false, tv: false });
    expect(roomOf(() => [], nameOf)).toMatchObject({ gone: false, lights: 0, temp: undefined });
  });

  it("has shades with and without a place, and a day by the sun or the clock", () => {
    expect(shadeOf(one("cover.a", "open", { current_position: 62, supported_features: 15 }))).toMatchObject({ v: 62, slides: true, words: "62% open" });
    expect(shadeOf(one("cover.a", "closed"))).toMatchObject({ v: 0, slides: false, words: "Closed" });
    expect(shadeOf(one("cover.a", "unavailable"))).toMatchObject({ gone: true, slides: false, words: "Offline" });
    expect(isDay(one("sun.sun", "below_horizon"), new Date(2026, 0, 1, 12))).toBe(false);
    expect(isDay(undefined, new Date(2026, 0, 1, 12))).toBe(true);
  });

  it("turns slats as the cover says its tilt goes, and as always when it says nothing or nonsense", () => {
    const { cases } = JSON.parse(readFileSync(new URL("fixtures-parity/slats.json", import.meta.url), "utf8")) as { cases: { name: string; attributes: Record<string, unknown>; tilts: { at: number; open: number }[] }[] };
    for (const { name, attributes, tilts } of cases) {
      for (const { at, open } of tilts) {
        const blinds = one("cover.a", "open", { current_position: 0, current_tilt_position: at, supported_features: 255, ...attributes });
        expect(slatsOpen(blinds, at), `${name}, ${at}`).toBeCloseTo(open, 9);
        // The line under the words keeps the slats' own number.
        expect(shadeOf(blinds), `${name}, ${at}`).toMatchObject({ tilt: at, flat: slatsOpen(blinds, at) });
      }
    }
  });

  it("names the air by what the sensor measures", () => {
    expect(airOf(one("sensor.a", "20", { device_class: "pm25" }))?.[1]).toBe("Fair air");
    expect(airOf(one("sensor.a", "20", { device_class: "aqi" }))?.[1]).toBe("Clean air");
    expect(airOf(one("sensor.a", "unknown"))).toBeUndefined();
  });
});

describe("a thermostat", () => {
  it("says what it does, from its action or from the numbers", () => {
    const heat = one("climate.a", "heat", { temperature: 70, current_temperature: 67, hvac_modes: ["off", "heat"] });
    expect(heatOf(heat)).toMatchObject({ act: 1, target: 70, now: 67, modes: ["Off", "Heat"] });
    expect(heatWords(heatOf(heat))).toBe("Heating to 70°");
    expect(heatWords(heatOf(one("climate.a", "heat", { ...heat.attributes, hvac_action: "idle" })))).toBe("Set to 70°");
  });

  it("uses the end of a range that is in use", () => {
    const range = { target_temp_low: 66, target_temp_high: 76, current_temperature: 75 };
    expect(heatOf(one("climate.a", "heat_cool", range)).target).toBe(76);
    expect(heatOf(one("climate.a", "heat_cool", { ...range, hvac_action: "heating" })).target).toBe(66);
  });

  it("has no target while off or gone, and halves in Celsius", () => {
    expect(heatWords(heatOf(one("climate.a", "off", { temperature: 70 })))).toBe("Off");
    expect(heatWords(heatOf(one("climate.a", "unavailable")))).toBe("Offline");
    expect(heatWords(heatOf(one("climate.a", "heat", { temperature: 21.5, current_temperature: 21.5, target_temp_step: 0.5 })))).toBe("Set to 21.5°");
  });

  it("reads the room's own sensor before its own", () => {
    expect(heatOf(one("climate.a", "heat", { current_temperature: 67 }), one("sensor.r", "64")).now).toBe(64);
    expect(heatOf(one("climate.a", "heat", { current_temperature: 67 }), one("sensor.r", "unknown")).now).toBe(67);
  });
});

describe("a number and a choice", () => {
  it("has its range, and a player its volume", () => {
    expect(amountOf(one("number.a", "104", { min: 65, max: 130, step: 1, unit_of_measurement: "cm" }))).toMatchObject({ v: 104, min: 65, max: 130, unit: "cm", gone: false });
    expect(amountOf(one("media_player.a", "playing", { volume_level: 0.35 }))).toMatchObject({ v: 35, unit: "%" });
    expect(amountOf(one("media_player.a", "off")).gone).toBe(true);
    expect(amountOf(one("number.a", "5", { min: 5, max: 5 })).max).toBe(6);
  });

  it("has a ruler that fits any range", () => {
    for (const [min, max, step] of [[0, 5, 1], [0, 100, 1], [0, 1, 0.01], [-20000, 90000, 1]] as const) {
      const marks = rulerMarks({ gone: false, v: min, min, max, step, unit: "" }, 150);
      expect(marks.length, `${min} to ${max}`).toBeGreaterThan(2);
      expect(marks.length, `${min} to ${max}`).toBeLessThan(26);
      expect(marks.every((mark) => mark.at > 0 && mark.at < 100)).toBe(true);
    }
  });

  it("shows the next choices that fit, round the end", () => {
    expect(chipsThatFit(["Cotton", "Wool", "Quick", "Eco"], 2, 60, 7, 0)).toEqual([3]);
    expect(chipsThatFit(["Cotton", "Wool", "Quick", "Eco"], 2, 500, 7, 10)).toEqual([0, 1, 3]);
    expect(chipsThatFit(["Only"], 0, 500, 7, 10)).toEqual([]);
    expect(choiceWords("eco_mode")).toBe("Eco mode");
  });
});

describe("a camera", () => {
  it("says when it saw something last, or nothing", () => {
    expect(motionWords([one("binary_sensor.m", "on", {}, 3)], NOW)).toBe("Motion now");
    expect(motionWords([one("binary_sensor.m", "off", {}, 12), one("binary_sensor.n", "unavailable", {}, 1)], NOW)).toBe("Motion 12 min ago");
    expect(motionWords([], NOW)).toBe("");
  });

  it("rings while its sensor is on, or a minute after its event", () => {
    expect(rings(one("binary_sensor.bell", "on"), NOW)).toBe(true);
    expect(rings(one("event.bell", ago(0.5)), NOW)).toBe(true);
    expect(rings(one("event.bell", ago(5)), NOW)).toBe(false);
    expect(rings(undefined, NOW)).toBe(false);
  });

  it("lists each kind once, the newest first", () => {
    const seen = seenBy([one("binary_sensor.door_person", "off", {}, 90), one("binary_sensor.yard_person", "off", {}, 20), one("binary_sensor.door_package", "off", {}, 5), one("binary_sensor.door_motion", "unavailable", {}, 1)]);
    expect(seen.map((row) => row.words)).toEqual(["Package", "Person"]);
  });
});

describe("people", () => {
  it("come home only while something says so", () => {
    const sam = one("person.sam", "Work", {}, 60);
    expect(somebody(sam, "Sam")).toMatchObject({ at: "Work", eta: 0, home: false });
    expect(somebody(sam, "Sam", { eta: one("sensor.eta", "20", { unit_of_measurement: "min" }) }).eta).toBe(20);
    expect(somebody(sam, "Sam", { eta: one("sensor.eta", "20"), heading: "away_from" }).eta).toBe(0);
    expect(somebody(one("person.sam", "home"), "Sam", { eta: one("sensor.eta", "20") }).eta).toBe(0);
    expect(somebody(one("person.sam", "unknown"), "Sam")).toMatchObject({ gone: true, at: "Unknown", since: undefined });
  });

  it("stand on the map as they stand to each other", () => {
    const zone = one("zone.home", "1", { latitude: 40, longitude: -105 });
    const at = (id: string, state: string, more: Record<string, unknown> = {}) => { const entity = one(id, state, more); return { entity, s: somebody(entity, id) }; };
    const { home, people } = placeAll([at("person.a", "home"), at("person.b", "Work", { latitude: 40.05, longitude: -104.9 }), at("person.c", "not_home")], zone);
    expect(people[0]!.at).toEqual(home);
    expect(people[1]!.at![0]).toBeGreaterThan(home[0]);
    expect(people[1]!.at![1]).toBeLessThan(home[1]);
    expect(people[2]!.at).toBeUndefined();
  });
});

describe("doors", () => {
  it("say what they are in the words of their kind", () => {
    expect(openingOf(one("binary_sensor.a", "on", {}, 12), "door", NOW).words).toBe("Open 12 min");
    expect(openingOf(one("binary_sensor.a", "off", {}, 12), "motion", NOW).words).toBe("12 min ago");
    expect(openingOf(one("binary_sensor.a", "off"), "motion", NOW).words).toBe("No motion");
    expect(openingOf(one("binary_sensor.a", "on"), "leak", NOW).words).toBe("Water");
    expect(openingOf(one("binary_sensor.a", "unknown"), "glass", NOW)).toMatchObject({ gone: true, words: "Offline", log: [] });
  });

  it("color the day only where the home says they were open", () => {
    expect(dayRail([], "door")).toBe("linear-gradient(90deg,#ffffff2e 0.00% 100%)");
    expect(dayRail([[1296]], "door")).toContain("#ff9f0a 90.00% 100.00%");
  });

  const home: Record<string, LiveEntity[]> = {
    doors: [one("binary_sensor.patio", "on", { friendly_name: "Patio", device_class: "door" }, 12), one("cover.garage", "closing")],
    windows: [one("binary_sensor.w", "unavailable")],
    locks: [one("lock.shed", "unlocked", { friendly_name: "Shed" })],
    lights: ["a", "b", "c", "d"].map((id) => one(`light.${id}`, "on", { friendly_name: id })),
  };
  const loose = (set: Record<string, unknown>) => looseOf({ role: (name) => home[name] ?? [], nameOf, option: (key) => set[key] as never }, NOW);
  it("list what is open of the picked kinds, without the skipped", () => {
    expect(loose({}).rows.map((row) => `${row.name}: ${row.words}, ${row.button}`)).toEqual(["Patio: Open 12 min, Skip", "Shed: Unlocked, Lock"]);
    expect(loose({}).lost).toBe(1);
    expect(loose({ watch: ["doors", "lights"], skip: ["binary_sensor.patio"] }).rows.map((row) => row.name)).toEqual(["4 lights on"]);
  });

  it("are calm in words that fit what is watched", () => {
    expect(calmWords(["doors", "windows"], false, 0)).toMatchObject({ words: "All closed", sub: "Doors and windows" });
    expect(calmWords(["locks"], false, 2)).toMatchObject({ words: "All locked", sub: "2 offline" });
    expect(calmWords([], true, 0)).toMatchObject({ words: "Ready for the night", sub: "Pick what to watch" });
  });
});

describe("the grip of a room's fill", () => {
  it("never lies on the name or the line under it", () => {
    const half = { w: 96, h: 80, watch: true };
    // At 60% it is at the height of the name, at 90% beside the number.
    expect(gripOnWords(half, 74, 37, "Living Room", "2 lights on", 15)).toBe(true);
    expect(gripOnWords(half, 74, 37, "Den", "2 lights on", 15)).toBe(false);
    expect(gripOnWords(half, 74, 24, "Living Room", "2 lights on", 15)).toBe(false);
    expect(gripOnWords(half, 74, 56, "Den", "2 lights on", 15)).toBe(true);
    expect(gripOnWords(half, 74, 56, "Den", "", 15)).toBe(false);
  });
});

describe("the weather", () => {
  const night = new Date(NOW);
  it("says one more true thing, or none", () => {
    const w = (attributes: Record<string, unknown>, state = "sunny") => weatherOf(one("weather.home", state, attributes), undefined, undefined, night);
    expect(w({ temperature: 28, apparent_temperature: 23 })).toMatchObject({ words: "Clear", deg: 28, fact: "Feels like 23°" });
    expect(w({ temperature: 11, wind_speed: 14, wind_speed_unit: "km/h", temperature_unit: "°C" })).toMatchObject({ fact: "Wind 14 km/h", celsius: true });
    expect(w({ temperature: 11 }).fact).toBe("");
    expect(w({}, "unavailable")).toMatchObject({ gone: true, words: "Offline", deg: undefined, fact: "" });
  });

  it("says where it is only when it is not the home's own", () => {
    const home = one("weather.forecast_home", "sunny", { friendly_name: "Forecast Home" });
    const lake = one("weather.lake", "sunny", { friendly_name: "Tahoe" });
    const is = (entity: LiveEntity, own?: string, all = [entity]) => isElsewhere({ own, entity, every: () => all });
    expect([is(home), is(lake), is(home, "Weather"), is(home, "Home"), is(home, "Forecast Home"), is(home, undefined, [home, lake])]).toEqual([false, false, false, false, false, false]);
    expect([is(lake, undefined, [home, lake]), is(home, "The coast")]).toEqual([true, true]);
  });

  it("starts its line at the temperature of now", () => {
    const { sky } = weatherOf(one("weather.home", "rainy", { temperature: 50 }), one("sensor.porch", "47", { unit_of_measurement: "°F" }), undefined, night);
    expect(sky.at(0).deg).toBe(47);
  });

  it("has hours for the sun, whatever the home gives", () => {
    expect(sunHours(undefined)).toEqual({ sr: 6.75, ss: 18.5 });
    const local = (h: number) => new Date(2026, 0, 15, h).toISOString();
    expect(sunHours(one("sun.sun", "below_horizon", { next_rising: local(7), next_setting: local(17) }))).toEqual({ sr: 7, ss: 17 });
  });
});

describe("a sensor's scale", () => {
  it("is the table's, in the home's unit, and moves with the person's band", () => {
    const good = scaleOf("temp", false).good!;
    expect(scaleOf("temp", true).good![0]).toBeCloseTo((good[0] - 32) / 1.8, 0);
    expect(scaleOf("temp", false, 60, 65).good).toEqual([60, 65]);
    expect(stepAt(scaleOf("temp", false, 60, 65), 62)?.color).toBe(stepAt(scaleOf("temp", false), (good[0] + good[1]) / 2)?.color);
    expect(scaleOf("other", false)).toMatchObject({ good: undefined, steps: [] });
    expect(["Low", "Good", "High"].map((_, i) => stepAt(scaleOf("other", false, 10, 20), [5, 15, 25][i]!)?.words)).toEqual(["Low", "Good", "High"]);
  });

  it("ends its day at the value, and never goes below what is possible", () => {
    const past = dayOf("other", 0.4, false, 3, 0);
    expect(past(0)).toBeCloseTo(0.4);
    for (let at = -24; at <= 0; at++) expect(past(at)).toBeGreaterThanOrEqual(0);
  });

  it("writes numbers as they read best", () => {
    expect(readingWords(21.46, "temp", true)).toBe("21.5");
    expect(readingWords(70.4, "temp", false)).toBe("70");
    expect([1234567, 312.4, 42.34, 0.123].map((v) => readingWords(v, "other", false))).toEqual(["1235k", "312", "42.3", "0.12"]);
  });

  it("takes one temperature for each room, and no fridge", () => {
    const rooms = [one("sensor.kitchen_fridge_temperature", "38"), one("sensor.kitchen_temperature", "72"), one("climate.kitchen", "heat", { current_temperature: 70 }), one("sensor.hall_temperature", "unknown"), one("sensor.attic", "80")];
    const roomOfIt = (entity: LiveEntity) => (entity.entity_id.includes("kitchen") ? "Kitchen" : undefined);
    expect(roomHeats({ role: () => rooms, picked: () => false, roomOf: roomOfIt, nameOf })).toEqual([{ name: "Kitchen", v: 72 }]);
    expect(roomHeats({ role: () => rooms, picked: () => true, roomOf: roomOfIt, nameOf })).toHaveLength(4);
  });
});

describe("a calendar", () => {
  const event = (id: string, message: string, start: string, end: string, more: Record<string, unknown> = {}) => one(`calendar.${id}`, "off", { message, start_time: start, end_time: end, ...more });
  const now = new Date(NOW);
  const hour = now.getHours() + now.getMinutes() / 60;
  it("has each calendar's next plan, the first first", () => {
    const plans = plansOf([
      event("a", "Dentist", "2026-01-15 09:30:00", "2026-01-15 10:15:00", { location: "Dr. Lane, 4 Main Street" }),
      event("b", "Pick up Mia", "2026-01-14 22:05:00", "2026-01-14 22:30:00"),
      event("c", "Over", "2026-01-14 08:00:00", "2026-01-14 09:00:00"),
      event("d", "Birthday", "2026-01-14", "2026-01-15", { all_day: true }),
      one("calendar.e", "unavailable"), one("calendar.f", "off"),
    ], now);
    expect(plans.map((plan) => plan.name)).toEqual(["Pick up Mia", "Birthday", "Dentist"]);
    expect(plans.map((plan) => planWhen(plan, hour))).toEqual(["in 25 min", "All day", expect.stringMatching(/9/)]);
    expect(plans[2]!.place).toBe("Dr. Lane");
  });

  it("draws today, and tomorrow beside it only when something is planned", () => {
    const later = plansOf([event("a", "Dentist", "2026-01-15 09:30:00", "2026-01-15 10:15:00")], now);
    expect(agendaOf([], hour).seg).toHaveLength(1);
    const { seg, ticks } = agendaOf(later, hour);
    expect(seg).toHaveLength(2);
    expect(alongDay(seg, hour)).toBeLessThan(alongDay(seg, 33.5));
    const placed = ticksThatFit(ticks, seg, 150, 6.4).sort((a, b) => a.at - b.at);
    expect(placed.some((tick) => tick.words === "Tomorrow")).toBe(true);
    expect(placed.length).toBeLessThanOrEqual(ticks.length);
  });
});
