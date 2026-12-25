// What the demo home has more of for the looks of time, machines and anything
// else (boards 50 to 52), with the names and values of their mocks. What is
// called old does not answer. It is hidden, so no look for the whole home
// takes it.

import type { Row } from "./live-home.js";

const IN = { state_class: "measurement" };
const TEMP = { ...IN, device_class: "temperature", unit_of_measurement: "°F" };
const WET = { ...IN, device_class: "moisture", unit_of_measurement: "%" };
const POUNDS = { ...IN, device_class: "weight", unit_of_measurement: "lb" };
const STEPS = { state_class: "total_increasing", unit_of_measurement: "steps", icon: "mdi:walk" };
const MACHINE = { device_class: "enum", options: ["off", "running", "paused", "done"] };
const SLEEP = { device_class: "enum", options: ["awake", "light", "rem", "deep"], icon: "mdi:sleep" };
/** Opens and shuts, no place between. */
const TAP = { device_class: "water", supported_features: 3 };
const COOP = { supported_features: 15, icon: "mdi:barn" };
/** Starts, pauses, stops, goes back, is found, cleans rooms. */
const ROBOT = { supported_features: 12860, fan_speed_list: ["Quiet", "Normal", "Max"] };
const CABIN = { hvac_modes: ["heat_cool", "off"], min_temp: 59, max_temp: 86, target_temp_step: 1, supported_features: 385 };

const two = (n: number) => String(n).padStart(2, "0");
/** So many days from today, at that hour, as Home Assistant writes it with no zone. */
const day = (days: number, hour = 0, minute = 0) => {
  const time = new Date();
  time.setDate(time.getDate() + days);
  return `${time.getFullYear()}-${two(time.getMonth() + 1)}-${two(time.getDate())} ${two(hour)}:${two(minute)}:00`;
};
const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
/** The next event of a calendar, the way its state gives it. */
const next = (message: string, days: number, from: number, to: number, location = "") =>
  ({ message, all_day: false, start_time: day(days, from), end_time: day(days, to), location, description: "", supported_features: 7 });
const runs = (duration: string, remaining: string, minutes: number) => ({ duration, remaining, finishes_at: inMinutes(minutes) });
const spot = (latitude: number, longitude: number, icon: string) => ({ latitude, longitude, radius: 150, passive: false, icon, persons: [], editable: false });

export const LOOKS_4_AREAS = { bathroom: { name: "Bathroom" }, basement: { name: "Basement" }, yard: { name: "Yard" }, laundry: { name: "Laundry Room" } };
export const LOOKS_4_DEVICES = {
  coffee_machine: { name: "Coffee Machine" }, office_coffee: { name: "Office Coffee Maker" }, oven: { name: "Oven" }, dishwasher: { name: "Dishwasher" }, fridge: { name: "Fridge" },
  office_robot: { name: "Office Robot" }, scale: { name: "Bathroom Scale" }, alex_ring: { name: "Alex's Ring" }, aquarium: { name: "Aquarium" }, oak_street: { name: "Oak Street" },
  roses: { name: "Roses" }, lavender: { name: "Lavender" }, daisies: { name: "Daisies" }, tulips: { name: "Tulips" },
};

/** A bed: its valve and how wet its soil is. */
const bed = (id: string, name: string, percent: number, open = false): Row[] => [
  [`valve.${id}`, open ? "open" : "closed", name, TAP, "yard", id],
  [`sensor.${id}_moisture`, String(percent), `${name} Moisture`, WET, "yard", id],
];

const OLD: readonly Row[] = [
  // time
  ["timer.old_kitchen_timer", "unavailable", "Old Kitchen Timer", {}, "basement"],
  ["sensor.sam_next_alarm", "unavailable", "Sam's Next Alarm", { device_class: "timestamp", icon: "mdi:alarm" }, "bedroom"],
  ["input_datetime.old_trip", "unavailable", "Old Trip", { has_date: true, has_time: false }, "basement"],
  ["calendar.old_family", "unavailable", "Old Family Calendar", { supported_features: 3 }],
  ["calendar.old_birthdays", "unavailable", "Old Birthdays", { supported_features: 3 }],
  ["sensor.oak_street_next_tram", "unavailable", "Oak Street Next Tram", { device_class: "timestamp", icon: "mdi:tram" }, "yard"],
  ["todo.old_list", "unavailable", "Old List", {}, "basement"],
  ["select.meal_plan", "unavailable", "Meal Plan", { options: ["Soup", "Pizza"] }, "kitchen"],
  ["counter.old_counter", "unavailable", "Old Counter", {}, "basement"],
  // machines
  ["sensor.cellar_coffee_machine_status", "unavailable", "Cellar Coffee Machine", MACHINE, "basement"],
  ["sensor.cellar_oven_status", "unavailable", "Cellar Oven", MACHINE, "basement"],
  ["sensor.cellar_fridge_temperature", "unavailable", "Cellar Fridge Temperature", TEMP, "basement"],
  ["sensor.cellar_dishwasher_status", "unavailable", "Cellar Dishwasher", MACHINE, "basement"],
  ["sensor.sam_weight", "unavailable", "Sam's Weight", POUNDS, "bathroom"],
  ["sensor.cellar_washer_status", "unavailable", "Cellar Washer", MACHINE, "basement"],
  ["vacuum.old_robot", "unavailable", "Old Robot", ROBOT, "basement"],
  ["sensor.old_van_battery", "unavailable", "Old Van Battery", { ...IN, device_class: "battery", unit_of_measurement: "%" }, "garage"],
  ["lock.old_van", "unavailable", "Old Van Doors", {}, "garage"],
  ["climate.old_van", "unavailable", "Old Van Cabin", CABIN, "garage"],
  ["valve.herbs", "unavailable", "Herbs", TAP, "yard"],
  ["light.old_aquarium", "unavailable", "Old Aquarium Light", { supported_color_modes: ["brightness"] }, "basement"],
  ["cover.old_coop", "unavailable", "Old Chicken Coop", COOP, "yard"],
  ["input_boolean.old_pills", "unavailable", "Old Pills", {}, "basement"],
  ["sensor.sam_sleep_stage", "unavailable", "Sam's Sleep Stage", SLEEP, "bedroom"],
  // anything
  ["switch.old_lamp", "unavailable", "Old Lamp", { device_class: "switch" }, "basement"],
  ["script.old_evening", "unavailable", "Old Evening", {}, "basement"],
  ["scene.cellar_party", "unavailable", "Cellar Party", {}, "basement"],
  ["sensor.sam_steps", "unavailable", "Sam's Steps", STEPS, "bedroom"],
  ["sensor.oil_tank", "unavailable", "Oil Tank", { ...IN, unit_of_measurement: "%", icon: "mdi:storage-tank" }, "basement"],
  ["select.old_pump_speed", "unavailable", "Old Pump Speed", { options: ["Stop", "Slow", "Half", "Full"] }, "basement"],
  ["input_button.old_bell", "unavailable", "Old Bell", {}, "basement"],
  ["number.old_desk", "unavailable", "Old Desk", { min: 28, max: 50, step: 1, unit_of_measurement: "in" }, "basement"],
];

export const LOOKS_4_ROWS: readonly Row[] = [
  // time
  ["timer.bedtime", "active", "Bedtime", { ...runs("1:00:00", "0:42:00", 42), icon: "mdi:candle" }, "bedroom"],
  ["timer.pie", "active", "Apple Pie", { ...runs("0:45:00", "0:18:00", 18), icon: "mdi:pie" }, "kitchen"],
  ["timer.eggs", "idle", "Eggs", { duration: "0:06:00", icon: "mdi:egg" }, "kitchen"],
  ["input_datetime.lisbon", day(12).slice(0, 10), "Lisbon", { has_date: true, has_time: false, icon: "mdi:airplane" }, "living_room"],
  ["calendar.alex", "off", "Alex", next("Skating", 1, 10, 11, "Ice Rink")],
  ["calendar.sam", "off", "Sam", next("Wrap the gifts", 1, 9, 10)],
  ["calendar.mia", "off", "Mia", next("Skating", 1, 10, 11, "Ice Rink")],
  ["calendar.birthdays", "on", "Birthdays", { message: "Mia's birthday", all_day: true, start_time: day(0), end_time: day(1), location: "", description: "Born 2017", supported_features: 7 }],
  ["input_datetime.sam_birthday", "1986-01-11", "Sam's Birthday", { has_date: true, has_time: false, icon: "mdi:cake-variant" }, "living_room"],
  // each maker says a departure its own way: a time, minutes, or the clock
  ["sensor.oak_street_next_bus", inMinutes(7), "Oak Street Next Bus", { device_class: "timestamp", route: "20", destination: "Harbor", icon: "mdi:bus" }, "yard", "oak_street"],
  ["sensor.oak_street_next_bus_center", "14", "Oak Street Next Bus to Center", { unit_of_measurement: "min", route: "4", headsign: "Center", icon: "mdi:bus" }, "yard", "oak_street"],
  ["sensor.oak_street_night_bus", "22:04", "Oak Street Night Bus Departure", { line: "N1", direction: "Station", icon: "mdi:bus-clock" }, "yard", "oak_street"],
  ["input_select.dinner", "Tacos", "Dinner", { options: ["Tacos", "Pizza", "Soup", "Curry", "Pasta"], icon: "mdi:silverware-fork-knife" }, "kitchen"],
  ["input_text.fridge_note", "Back at 10. Keep me a plate!", "Fridge Note", { mode: "text", min: 0, max: 100, icon: "mdi:note-text" }, "kitchen"],
  ["counter.coffee", "638", "Cups of Coffee", { step: 1, minimum: 0, icon: "mdi:coffee" }, "kitchen"],
  ["scene.candlelight", inMinutes(-1440), "Candlelight", { icon: "mdi:candle" }, "living_room"],
  ["script.christmas_song", "off", "Christmas Song", { mode: "single", current: 0, last_triggered: null, icon: "mdi:music-note" }, "living_room"],
  // machines
  ["sensor.coffee_machine_status", "ready", "Coffee Machine Status", { device_class: "enum", options: ["off", "ready", "running", "done"], icon: "mdi:coffee-maker" }, "kitchen", "coffee_machine"],
  ["select.coffee_machine_program", "Cappuccino", "Coffee Machine Program", { options: ["Espresso", "Cortado", "Cappuccino", "Latte", "Flat White", "Americano"], icon: "mdi:coffee" }, "kitchen", "coffee_machine"],
  ["select.coffee_machine_bean_amount", "Strong", "Coffee Machine Bean Amount", { options: ["Mild", "Normal", "Strong", "Extra Strong"], icon: "mdi:seed" }, "kitchen", "coffee_machine"],
  ["button.coffee_machine_stop", "unknown", "Coffee Machine Stop", {}, "kitchen", "coffee_machine"],
  ...["Espresso", "Cortado", "Cappuccino", "Latte"].map((drink): Row => [`button.office_coffee_${drink.toLowerCase()}`, "unknown", `Office Coffee Maker ${drink}`, { icon: "mdi:coffee" }, "office", "office_coffee"]),
  ["sensor.oven_status", "running", "Oven Status", MACHINE, "kitchen", "oven"],
  ["timer.oven", "active", "Oven", { ...runs("0:45:00", "0:18:00", 18), icon: "mdi:stove" }, "kitchen"],
  ["number.oven_temperature", "375", "Oven Set Temperature", { device_class: "temperature", min: 170, max: 500, step: 5, unit_of_measurement: "°F" }, "kitchen", "oven"],
  ["light.oven", "on", "Oven Light", { color_mode: "onoff", supported_color_modes: ["onoff"] }, "kitchen", "oven"],
  ["sensor.fridge_temperature", "37", "Fridge Temperature", TEMP, "kitchen", "fridge"],
  ["sensor.freezer_temperature", "0", "Freezer Temperature", TEMP, "kitchen", "fridge"],
  ["sensor.dishwasher_status", "done", "Dishwasher Status", MACHINE, "kitchen", "dishwasher"],
  ["binary_sensor.dishwasher_door", "off", "Dishwasher Door", { device_class: "door" }, "kitchen", "dishwasher"],
  ["input_boolean.dishes_clean", "on", "Dishes Clean", { icon: "mdi:dishwasher" }, "kitchen"],
  ["sensor.weight", "164.2", "Weight", POUNDS, "bathroom", "scale"],
  ["sensor.washer_time_remaining", "24", "Washer Time Remaining", { device_class: "duration", unit_of_measurement: "min" }, "garage", "washer"],
  ["vacuum.office_robot", "error", "Office Robot", { ...ROBOT, fan_speed: "Normal" }, "office", "office_robot"],
  ["sensor.office_robot_battery", "41", "Office Robot Battery", { ...IN, device_class: "battery", unit_of_measurement: "%" }, "office", "office_robot"],
  ["sensor.office_robot_error", "Wheel stuck", "Office Robot Error", { icon: "mdi:alert-circle" }, "office", "office_robot"],
  ["sensor.office_robot_current_room", "Office", "Office Robot Current Room", { icon: "mdi:map-marker" }, "office", "office_robot"],
  ["button.car_flash_lights", "unknown", "Kona Flash Lights", { icon: "mdi:car-light-high" }, "garage", "car"],
  ["sensor.car_outside_temperature", "24", "Kona Outside Temperature", TEMP, "garage", "car"],
  ["zone.airport", "0", "Airport", spot(42.2162, -83.3554, "mdi:airplane")],
  ["zone.lake", "0", "Lake", spot(42.45, -84.05, "mdi:waves")],
  ["zone.cabin", "0", "Cabin", spot(44.31, -84.76, "mdi:pine-tree")],
  ...bed("roses", "Roses", 72), ...bed("lavender", "Lavender", 13), ...bed("daisies", "Daisies", 58), ...bed("tulips", "Tulips", 86),
  ["light.aquarium", "on", "Aquarium Light", { brightness: 217, color_mode: "brightness", supported_color_modes: ["brightness"], icon: "mdi:fishbowl" }, "living_room", "aquarium"],
  ["sensor.aquarium_temperature", "78", "Aquarium Temperature", TEMP, "living_room", "aquarium"],
  ["sensor.aquarium_ph", "7.1", "Aquarium pH", { ...IN, device_class: "ph" }, "living_room", "aquarium"],
  ["switch.aquarium_filter", "on", "Aquarium Filter", { device_class: "switch", icon: "mdi:filter" }, "living_room", "aquarium"],
  ["cover.chicken_coop", "closed", "Chicken Coop", { ...COOP, current_position: 0 }, "yard"],
  ["counter.eggs_today", "4", "Eggs Today", { step: 1, minimum: 0, icon: "mdi:egg" }, "yard"],
  ["input_boolean.evening_pills", "off", "Evening Pills", { icon: "mdi:pill" }, "bedroom"],
  ["sensor.alex_sleep_stage", "awake", "Alex's Sleep Stage", SLEEP, "bedroom", "alex_ring"],
  // anything
  ["switch.tree_lights", "on", "Tree Lights", { device_class: "switch", icon: "mdi:pine-tree" }, "living_room"],
  ["switch.porch_fan", "off", "Porch Fan", { device_class: "switch", icon: "mdi:fan" }, "yard"],
  ["light.reading", "on", "Reading", { brightness: 140, color_temp_kelvin: 2700, color_mode: "color_temp", supported_color_modes: ["color_temp"], min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500 }, "living_room"],
  ["light.night_light", "off", "Night Light", { supported_color_modes: ["brightness"] }, "nursery"],
  ["switch.floor_heat", "on", "Floor Heat", { device_class: "switch", icon: "mdi:heating-coil" }, "bathroom"],
  ["switch.workshop_power", "on", "Workshop Power", { device_class: "outlet", icon: "mdi:power" }, "garage"],
  ["script.set_the_evening", "off", "Set the Evening", { mode: "single", current: 0, last_triggered: null, icon: "mdi:weather-sunset" }, "living_room"],
  ...(["Reading", "Party", "Dim", "Music"] as const).map((name): Row => [`scene.${name.toLowerCase()}`, inMinutes(-2880), name, {}, "living_room"]),
  ["sensor.alex_steps", "12846", "Alex's Steps", STEPS, "bedroom", "alex_ring"],
  ["sensor.cellar_humidity", "53", "Cellar Humidity", { ...IN, device_class: "humidity", unit_of_measurement: "%" }, "basement"],
  ["counter.mias_chores", "14", "Mia's Chores", { step: 1, minimum: 0, maximum: 20, icon: "mdi:broom" }, "nursery"],
  ["input_boolean.studio", "on", "Studio", { icon: "mdi:microphone" }, "office"],
  ["switch.heater", "on", "Heater", { device_class: "switch", icon: "mdi:radiator" }, "bedroom"],
  ["switch.fountain", "off", "Fountain", { device_class: "switch", icon: "mdi:fountain" }, "yard"],
  ["light.patio", "on", "Patio", { brightness: 178, color_mode: "brightness", supported_color_modes: ["brightness"] }, "yard"],
  ["switch.iron", "off", "Iron", { device_class: "outlet", icon: "mdi:iron" }, "laundry"],
  ["media_player.speakers", "playing", "Speakers", { device_class: "speaker", volume_level: 0.4, supported_features: 20533 }, "living_room"],
  ["switch.router", "on", "Router", { device_class: "outlet", icon: "mdi:router-wireless" }, "office"],
  ["sensor.rain_barrel_level", "63", "Rain Barrel", { ...IN, unit_of_measurement: "%", icon: "mdi:barrel" }, "yard"],
  ["select.pool_pump_speed", "Half", "Pool Pump Speed", { options: ["Stop", "Slow", "Half", "Full"], icon: "mdi:pump" }, "yard"],
  ["input_button.cat_fed", new Date(day(0, 7, 2).replace(" ", "T")).toISOString(), "Cat Fed", { icon: "mdi:cat" }, "kitchen"],
  // in inches, as the marks of the ruler's example are
  ["number.office_desk", "42", "Desk", { device_class: "distance", min: 28, max: 50, step: 1, unit_of_measurement: "in", icon: "mdi:desk" }, "office"],
  ...OLD,
];

/** What the registry hides: only a tile that names it shows it. */
export const LOOKS_4_HIDDEN = Object.fromEntries(OLD.map(([id, , , , area]) => [id, { area_id: area ?? null, device_id: null, hidden: true }]));

/** One look with several things: first the one of its example, then others of
 * the mocks, then one that does not answer. */
export const LOOKS_4_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  flipclock: ["live.clock", "input_datetime.wake_up", "sensor.sam_next_alarm"],
  eggtimer: ["timer.pasta", "timer.eggs", "timer.old_kitchen_timer"],
  familylines: ["live.family", "calendar.old_family"],
  candletimer: ["timer.bedtime", "timer.eggs", "timer.old_kitchen_timer"],
  horizondays: ["live.days", "input_datetime.lisbon", "input_datetime.old_trip"],
  stationboard: ["live.board", "sensor.oak_street_night_bus", "sensor.oak_street_next_tram"],
  receiptlist: ["todo.shopping", "todo.old_list"],
  fridgedoor: ["live.fridge", "input_select.dinner", "select.meal_plan"],
  birthdaycake: ["live.birthday", "input_datetime.sam_birthday", "calendar.old_birthdays"],
  handtally: ["counter.coffee", "counter.eggs_today", "counter.old_counter"],
  cutglass: ["sensor.coffee_machine_status", "button.office_coffee_espresso", "sensor.cellar_coffee_machine_status"],
  latticepie: ["sensor.oven_status", "timer.pie", "sensor.cellar_oven_status"],
  magnetdoor: ["sensor.fridge_temperature", "sensor.cellar_fridge_temperature"],
  dishsign: ["sensor.dishwasher_status", "input_boolean.dishes_clean", "sensor.cellar_dishwasher_status"],
  stepscale: ["sensor.weight", "sensor.sam_weight"],
  washline: ["sensor.washer_status", "sensor.cellar_washer_status"],
  sandrake: ["vacuum.downstairs", "lawn_mower.yard", "vacuum.old_robot"],
  robotmood: ["vacuum.downstairs", "vacuum.office_robot", "vacuum.old_robot"],
  walnutdash: ["live.dash", "sensor.old_van_battery"],
  flipkey: ["lock.car", "lock.old_van"],
  reachring: ["live.reach", "sensor.old_van_battery"],
  frostglass: ["climate.car", "climate.old_van"],
  thirstbeds: ["live.beds", "valve.lavender", "valve.herbs"],
  aquaglass: ["light.aquarium", "light.old_aquarium"],
  hencoop: ["cover.chicken_coop", "cover.old_coop"],
  weeklids: ["live.pills", "input_boolean.evening_pills", "input_boolean.old_pills"],
  nightdive: ["sensor.alex_sleep_stage", "sensor.sam_sleep_stage"],
  brassplate: ["switch.tree_lights", "switch.patio", "switch.old_lamp"],
  wordrings: ["script.set_the_evening", "script.old_evening"],
  eclipse: ["light.reading", "light.night_light", "switch.floor_heat", "light.gone"],
  knifeswitch: ["switch.workshop_power", "switch.old_lamp"],
  cardhand: ["live.cards", "scene.cellar_party"],
  glowtubes: ["sensor.alex_steps", "counter.coffee", "sensor.sam_steps"],
  spiritlevel: ["sensor.cellar_humidity", "sensor.oil_tank"],
  marblejar: ["live.jar", "counter.mias_chores", "counter.old_counter"],
  litsign: ["input_boolean.studio", "switch.old_lamp"],
  hundreddots: ["sensor.rain_barrel_level", "sensor.lavender_moisture", "sensor.oil_tank"],
  telegraph: ["select.pool_pump_speed", "select.old_pump_speed"],
  datestamp: ["input_button.cat_fed", "input_button.old_bell"],
  woodruler: ["number.office_desk", "number.old_desk"],
};
