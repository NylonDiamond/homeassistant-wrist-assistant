// What the home of the ready-made pages says and answers, for `live-pages.html`.
// The tests' homes say only what decides the layout; here the lamps are warm and
// not all alike, the washer is halfway and it is a mild day, so that a page looks
// lived in. An entity that is not here is as the tests have it.

import type { HassEntityState, HassLike } from "../src/ha-api.js";
import { answerLive } from "./live-answers.js";

type Row = Record<string, unknown>;

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const ahead = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const tomorrow = () => { const day = new Date(Date.now() + 86_400_000); return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((part) => String(part).padStart(2, "0")).join("-"); };
const lamp = (percent: number, kelvin: number): Row => ({ brightness: Math.round(percent * 2.55), color_temp_kelvin: kelvin, color_mode: "color_temp", min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500 });
const heat = (now: number, to: number, does = "idle"): Row => ({ current_temperature: now, temperature: to, hvac_action: does, hvac_modes: ["off", "heat", "cool", "auto"], min_temp: 50, max_temp: 90, temperature_unit: "°F" });
const song = (title: string, artist: string, volume = 0.35): Row => ({ media_title: title, media_artist: artist, volume_level: volume });
const runs = (minutes: number, of: string): Row => ({ duration: of, finishes_at: ahead(minutes), remaining: of });

/** The state, when it is another one, and what is known beside it. */
const SAYS: Readonly<Record<string, readonly [state: string | undefined, attributes?: Row]>> = {
  "weather.home": ["partlycloudy", { temperature: 64, temperature_unit: "°F", humidity: 52, wind_speed: 9, wind_gust_speed: 17, wind_bearing: 225, wind_speed_unit: "mph", supported_features: 3 }],
  "sun.sun": ["above_horizon", { elevation: 24, next_setting: ahead(210), next_rising: ahead(1020), next_dawn: ahead(990), next_dusk: ahead(240) }],
  "sensor.outside_temperature": ["64"],
  "light.living_room_ceiling": [undefined, lamp(72, 3000)], "light.living_room_sofa": [undefined, lamp(38, 2500)], "light.living_room_shelf": ["off"],
  "light.living_room": [undefined, lamp(55, 2700)], "light.kitchen_ceiling": [undefined, lamp(84, 3600)], "light.kitchen_island": [undefined, lamp(60, 3200)],
  "light.bedroom_lamp": [undefined, lamp(24, 2300)], "light.bed_right": ["off"], "light.bedroom_ceiling": ["off"],
  "light.office_desk": [undefined, lamp(90, 5000)], "light.hall": ["off"], "light.garden": ["off"], "light.porch": [undefined, lamp(50, 2700)],
  "light.bathroom": [undefined, lamp(65, 3400)], "light.mirror": [undefined, lamp(80, 4000)], "light.nursery_night": [undefined, { brightness: 40, color_mode: "hs", hs_color: [28, 70], rgb_color: [255, 160, 77] }],
  "light.nursery_ceiling": ["off"], "light.kids_night": [undefined, lamp(20, 2300)], "light.workbench": [undefined, lamp(100, 5000)], "light.laundry": [undefined, lamp(100, 4000)],
  "light.gym": [undefined, lamp(95, 4600)], "light.guest_room": [undefined, lamp(50, 2700)], "light.dining_1": [undefined, lamp(45, 2500)], "light.dining_2": [undefined, lamp(45, 2500)],
  "light.party": [undefined, { brightness: 200, color_mode: "hs", hs_color: [290, 80], rgb_color: [220, 60, 255] }], "light.pool": [undefined, { brightness: 160, color_mode: "hs", hs_color: [195, 85], rgb_color: [40, 200, 255] }],
  "cover.bedroom": [undefined, { current_position: 62, current_tilt_position: 40 }], "cover.bedroom_curtain": [undefined, { current_position: 80 }], "cover.kitchen": [undefined, { current_position: 100 }],
  "cover.kitchen_door": [undefined, { current_position: 55 }], "cover.kitchen_roof": [undefined, { current_position: 30 }], "cover.left": [undefined, { current_position: 70 }], "cover.right": [undefined, { current_position: 70 }],
  "cover.guest_room": [undefined, { current_position: 40 }], "cover.kids": [undefined, { current_position: 65 }], "cover.office": [undefined, { current_position: 45 }], "cover.nursery": [undefined, { current_position: 0 }],
  "cover.terrace": [undefined, { current_position: 0 }],
  "climate.home": [undefined, heat(69, 71, "heating")], "climate.bedroom": [undefined, heat(66, 67)], "climate.office": [undefined, heat(70, 70)], "climate.bathroom": [undefined, heat(72, 74, "heating")],
  "climate.gym": [undefined, heat(71, 66, "cooling")], "climate.guest_room": [undefined, heat(66, 68, "heating")], "climate.hot_tub": [undefined, { ...heat(99, 102, "heating"), max_temp: 104, min_temp: 60 }],
  "climate.car": [undefined, heat(48, 70)], "climate.crib": [undefined, heat(70, 70)],
  "water_heater.garage": [undefined, { temperature: 122, current_temperature: 118, min_temp: 95, max_temp: 140, operation_list: ["eco", "electric", "off"] }],
  "sensor.living_room_temperature": ["69"], "sensor.kitchen_temperature": ["72"], "sensor.bedroom_temperature": ["66"], "sensor.office_temperature": ["70"], "sensor.hall_temperature": ["67"],
  "fan.bedroom": ["on", { percentage: 33, percentage_step: 33.33 }], "fan.gym": [undefined, { percentage_step: 33.33 }], "fan.purifier": [undefined, { percentage: 40, percentage_step: 20 }],
  "humidifier.bedroom": [undefined, { humidity: 45, current_humidity: 38, min_humidity: 30, max_humidity: 70 }],
  "media_player.living_room": [undefined, song("Slow Tide", "Marlow Bay")], "media_player.living_room_2": [undefined, song("Slow Tide", "Marlow Bay")], "media_player.bathroom": [undefined, song("Morning Jazz", "Ella Trio")],
  "media_player.dining": [undefined, song("Night Table", "The Small Hours", 0.25)], "media_player.gym": [undefined, song("Uphill", "Kites", 0.7)], "media_player.kids": [undefined, song("The Fox Who Read", "Bedtime Tales", 0.2)],
  "media_player.patio": [undefined, song("Long Weekend", "Sunny Side", 0.5)], "media_player.living_room_tv": [undefined, { media_title: "The Long Road", source: "Netflix", volume_level: 0.32 }], "media_player.ps5": [undefined, { media_title: "Star Racer" }],
  "media_player.kitchen": [undefined, { volume_level: 0.3 }], "media_player.office": [undefined, { volume_level: 0.3 }], "media_player.bedroom": [undefined, { volume_level: 0.2 }], "media_player.crib": [undefined, { volume_level: 0.2 }],
  "sensor.washer_status": ["Rinsing"], "sensor.washer_time_remaining": ["24"], "sensor.dryer_status": ["Drying"], "sensor.dryer_time_remaining": ["51"], "sensor.dishwasher_status": ["Washing"], "sensor.dishwasher_time_remaining": ["68"],
  "sensor.oven_status": ["Baking"], "sensor.oven_time_remaining": ["12"],
  "sensor.coffee_maker_power": ["1180"], "sensor.heater_plug_power": ["640"],
  "timer.pasta": [undefined, runs(7.5, "0:12:00")], "timer.focus": [undefined, runs(18, "0:25:00")], "timer.workout": [undefined, runs(12, "0:30:00")], "timer.turn": [undefined, runs(1.2, "0:02:00")],
  "timer.grill": [undefined, runs(9, "0:15:00")], "timer.teeth": [undefined, runs(1.4, "0:02:00")], "timer.tea": [undefined, { duration: "0:04:00" }],
  "calendar.family": ["on", { message: "Dentist", start_time: ahead(35), end_time: ahead(95), location: "Main Street 4" }], "calendar.mia": [undefined, { message: "Skating", start_time: ahead(1300), end_time: ahead(1360) }],
  "person.alex": [undefined, { latitude: 40.713, longitude: -74.006 }], "person.sam": [undefined, { latitude: 40.75, longitude: -73.98 }], "person.mia": [undefined, { latitude: 40.72, longitude: -74.01 }],
  "input_datetime.wake_up": [undefined, { hour: 6, minute: 45, timestamp: 24300 }],
  "alarm_control_panel.home": [undefined, { code_format: "number" }],
  "calendar.trash": ["off", { message: "Recycling", start_time: `${tomorrow()} 00:00:00`, all_day: true }],
  "sensor.weather_alerts": ["1", { title: "Wind Advisory", severity: "Moderate" }],
};

export function pagesStates(given: Readonly<Record<string, HassEntityState>>): Record<string, HassEntityState> {
  return Object.fromEntries(Object.entries(given).map(([id, state], i) => {
    const [now, more] = SAYS[id] ?? [undefined];
    const since = ago(4 + ((i * 37) % 170));
    return [id, { last_changed: since, last_updated: since, ...state, ...(now === undefined ? {} : { state: now }), attributes: { ...state.attributes, ...more }, entity_id: id } as HassEntityState];
  }));
}

/** What this home calls otherwise than that of the live tiles does. */
const SAME: Readonly<Record<string, string>> = { "calendar.leo": "calendar.sam", "calendar.holidays": "calendar.birthdays" };

export function pagesConnection(states: Readonly<Record<string, HassEntityState>>): NonNullable<HassLike["connection"]> {
  const answer = (message: Row): unknown => {
    if (message.type === "wrist_assistant/reported_get") return { reported: Object.fromEntries((message.entity_ids as string[]).flatMap((id) => (states[id] === undefined ? [] : [[id, { at: Date.now() / 1000 - 20, changed: Date.parse(states[id]!.last_changed as string) / 1000 }]]))) };
    // Set up as the tests' Energy settings are, with a price.
    if (message.type === "energy/get_prefs") return {
      energy_sources: [{ type: "solar", stat_energy_from: "sensor.solar_energy", stat_rate: "sensor.solar_power" }, { type: "grid", stat_energy_from: "sensor.house_energy", stat_rate: "sensor.grid_power", entity_energy_price: "sensor.price" }],
      device_consumption: ["tv", "desk", "coffee_maker", "heater"].map((one) => ({ stat_consumption: `sensor.${one}${one === "coffee_maker" ? "" : "_plug"}_energy`, stat_rate: `sensor.${one}${one === "coffee_maker" ? "" : "_plug"}_power`, name: one === "tv" ? "TV" : one === "coffee_maker" ? "Coffee" : one === "desk" ? "Desk" : "Heater" })),
    };
    if (message.type === "wrist_assistant/usual_get") { const now = Number(states[String(message.entity_id)]?.state) || 0; return { today: now, by_now: now / 1.3, day: (now / 1.3) * 1.6, days: 28 }; }
    const target = message.target as Row | undefined;
    if (message.domain !== "calendar" || target === undefined) return answerLive(message);
    const ids = [target.entity_id].flat() as string[];
    const found = answerLive({ ...message, target: { entity_id: ids.map((id) => SAME[id] ?? id) } }) as { response: Row } | undefined;
    return found === undefined ? undefined : { ...found, response: Object.fromEntries(ids.map((id) => [id, found.response[SAME[id] ?? id]])) };
  };
  return {
    sendMessagePromise: async (message: Row) => {
      const said = answer(message);
      if (said === undefined) throw { code: "unknown_command", message: "Unknown command." };
      return said;
    },
  } as unknown as NonNullable<HassLike["connection"]>;
}
