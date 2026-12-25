// What the demo home has more of for the looks of safety, power and the sky
// (boards 47 to 49), with the names and values of their mocks. What is called
// old does not answer. It is hidden, so no look for the whole home takes it.

import type { Row } from "./live-home.js";

const IN = { state_class: "measurement" };
const CHARGE = { ...IN, device_class: "battery", unit_of_measurement: "%" };
const WATT = { ...IN, device_class: "power", unit_of_measurement: "W" };
const TEMP = { ...IN, device_class: "temperature", unit_of_measurement: "°F" };
const WIND = { ...IN, device_class: "wind_speed", unit_of_measurement: "mph" };
const PPM = { ...IN, device_class: "carbon_monoxide", unit_of_measurement: "ppm" };
const PRICE = { ...IN, unit_of_measurement: "USD/kWh", icon: "mdi:cash-clock" };
const counts = (device_class: string, unit_of_measurement: string) => ({ state_class: "total_increasing", device_class, unit_of_measurement });
const MONEY = { state_class: "total", device_class: "monetary", unit_of_measurement: "USD" };
/** At home, away and at night, each with a code. */
const ARMS = { supported_features: 7, code_format: "number", code_arm_required: false };
/** On, off, a tone, how loud, how long. */
const SOUNDS = { supported_features: 31, available_tones: ["Rising", "Steady", "Bell"] };
/** Opens, shuts, goes to a place, stops. */
const TURNS = { device_class: "water", supported_features: 15 };

/** That hour, so many days from today. */
const at = (days: number, hour: number, minute = 0) => {
  const time = new Date();
  time.setDate(time.getDate() + days);
  time.setHours(hour, minute, 0, 0);
  return time;
};
const two = (n: number) => String(n).padStart(2, "0");
/** A time as NOAA Tides writes it: the clock there, with no zone. */
const clock = (time: Date) => `${time.getFullYear()}-${two(time.getMonth() + 1)}-${two(time.getDate())}T${two(time.getHours())}:${two(time.getMinutes())}`;
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

/** Cents for a kilowatt hour, by the hour of the day. The hour it is now costs 33. */
const CENTS = [16, 12.4, 11, 11.6, 15, 23, 33, 37, 31, 24, 20, 17.5, 17, 20, 28, 39, 45, 43, 36, 31, 27, 33, 27, 21];
const hours = (days: number) => CENTS.map((cents, hour) => ({ start: at(days, hour).toISOString(), end: at(days, hour + 1).toISOString(), value: (days === 0 && hour === new Date().getHours() ? 33 : cents) / 100 }));

/** A computer: how hard it works, how warm it is, for how many days it runs. */
const server = (key: string, id: string, name: string, percent: number, degrees: number, days: number, area: string): Row[] => [
  [`sensor.${id}`, String(percent), `${name} ${id.endsWith("use") ? "Processor Use" : "CPU Usage"}`, { ...IN, unit_of_measurement: "%", icon: "mdi:cpu-64-bit" }, area, key],
  [`sensor.${key}_cpu_temperature`, String(degrees), `${name} CPU Temperature`, TEMP, area, key],
  [`sensor.${key}_last_boot`, ago(days * 1440), `${name} Last Boot`, { device_class: "timestamp" }, area, key],
  [`binary_sensor.${key}_running`, "on", `${name} Running`, { device_class: "running" }, area, key],
  [`button.${key}_restart`, "unknown", `${name} Restart`, { device_class: "restart" }, area, key],
];

export const LOOKS_3_AREAS = { hall: { name: "Hall" }, basement: { name: "Basement" }, yard: { name: "Yard" }, porch: { name: "Porch" }, stairs: { name: "Stairs" }, laundry: { name: "Laundry Room" } };
export const LOOKS_3_DEVICES = {
  smoke_alarm: { name: "Kitchen Smoke Alarm" }, gas_alarm: { name: "Hall Gas Alarm" }, sink_leak: { name: "Kitchen Sink Leak" }, home_battery: { name: "Helio Box" },
  water: { name: "Water" }, charger: { name: "Car Charger" }, home_server: { name: "Home Server" }, storage: { name: "Storage" }, cameras: { name: "Cameras" }, media: { name: "Media" },
  station: { name: "Weather Station" },
};

const OLD: readonly Row[] = [
  ["alarm_control_panel.old_alarm", "unavailable", "Old Alarm", ARMS, "garage"],
  ["siren.old_siren", "unavailable", "Old Siren", SOUNDS, "garage"],
  ["button.old_help", "unavailable", "Old Help Button", {}, "hall"],
  ["binary_sensor.old_carbon_monoxide", "unavailable", "Old Gas Alarm", { device_class: "carbon_monoxide" }, "garage"],
  ["binary_sensor.old_smoke", "unavailable", "Old Smoke Alarm", { device_class: "smoke" }, "garage"],
  ["camera.old_camera", "unavailable", "Old Camera", {}, "garage"],
  ["binary_sensor.old_leak", "unavailable", "Old Leak Sensor", { device_class: "moisture" }, "basement"],
  ["binary_sensor.old_motion", "unavailable", "Old Motion Sensor", { device_class: "motion" }, "garage"],
  ["binary_sensor.old_window", "unavailable", "Old Window Sensor", { device_class: "window" }, "garage"],
  ["sensor.old_solar", "unavailable", "Old Solar Energy", counts("energy", "kWh"), "yard"],
  ["sensor.old_power", "unavailable", "Old Power Meter", WATT, "basement"],
  ["sensor.old_price", "unavailable", "Old Power Price", PRICE, "basement"],
  ["sensor.old_battery", "unavailable", "Old Home Battery", CHARGE, "basement"],
  ["valve.old_water", "unavailable", "Old Water Valve", { device_class: "water", supported_features: 3 }, "basement"],
  ["sensor.old_water_meter", "unavailable", "Old Water Meter", counts("water", "gal"), "basement"],
  ["sensor.old_cost", "unavailable", "Old Energy Cost", MONEY, "basement"],
  ["switch.old_charger", "unavailable", "Old Car Charger", {}, "garage"],
  ["binary_sensor.old_good_time", "unavailable", "Old Good Time", {}, "laundry"],
  ["sensor.old_data", "unavailable", "Old Internet Data", counts("data_size", "GB"), "office"],
  ["sensor.old_server", "unavailable", "Old Server CPU Usage", { ...IN, unit_of_measurement: "%" }, "office"],
  ["weather.old_weather", "unavailable", "Old Weather", {}, "yard"],
  ["sensor.old_pressure", "unavailable", "Old Barometer", { ...IN, device_class: "atmospheric_pressure", unit_of_measurement: "inHg" }, "yard"],
  ["sensor.old_thermometer", "unavailable", "Old Thermometer", TEMP, "yard"],
  ["sensor.old_pollen", "unavailable", "Old Pollen", {}, "yard"],
  ["sensor.old_tide", "unavailable", "Old Tide", {}, "yard"],
  ["sensor.old_moon", "unavailable", "Old Moon Phase", { device_class: "enum" }, "yard"],
  ["sensor.old_alerts", "unavailable", "Old Weather Alerts", {}, "yard"],
  ["sensor.old_wind", "unavailable", "Old Wind Meter", WIND, "yard"],
  ["sensor.old_season", "unavailable", "Old Season", { device_class: "enum" }, "yard"],
];

export const LOOKS_3_ROWS: readonly Row[] = [
  // safety
  ["alarm_control_panel.house", "armed_away", "House Alarm", ARMS, "hall"],
  ["alarm_control_panel.studio", "armed_night", "Studio Alarm", ARMS, "office"],
  ["alarm_control_panel.cabin", "armed_night", "Cabin Alarm", ARMS, "yard"],
  ["alarm_control_panel.workshop", "disarmed", "Workshop Alarm", ARMS, "garage"],
  ["binary_sensor.front_door", "off", "Front Door", { device_class: "door" }, "hall"],
  ["binary_sensor.back_door", "off", "Back Door", { device_class: "door" }, "laundry"],
  // outside: the big door of the garage stands open
  ["binary_sensor.garage_door", "off", "Garage Side Door", { device_class: "garage_door" }, "yard"],
  ["binary_sensor.cellar_window", "off", "Cellar Window", { device_class: "window" }, "basement"],
  ["binary_sensor.porch_motion", "off", "Porch Motion", { device_class: "motion" }, "porch"],
  ["binary_sensor.stairs_motion", "off", "Stairs Motion", { device_class: "motion" }, "stairs"],
  ["siren.house", "off", "House Siren", SOUNDS, "hall"],
  ["siren.yard", "on", "Yard Siren", SOUNDS, "yard"],
  ["script.call_family", "off", "Call Family", { last_triggered: ago(9 * 1440), current: 0, mode: "single", icon: "mdi:phone-alert" }, "hall"],
  ["script.all_is_well", "off", "All Is Well", { last_triggered: ago(9 * 1440), current: 0, mode: "single", icon: "mdi:check-circle" }, "hall"],
  ["script.panic_alarm", "off", "Panic Alarm", { last_triggered: null, current: 0, mode: "single", icon: "mdi:alarm-light" }, "hall"],
  ["input_button.ask_for_help", "unknown", "Ask for Help", { icon: "mdi:hand-wave" }, "hall"],
  ["binary_sensor.hall_carbon_monoxide", "off", "Hall Carbon Monoxide", { device_class: "carbon_monoxide" }, "hall", "gas_alarm"],
  ["sensor.hall_carbon_monoxide", "0", "Hall Carbon Monoxide Level", PPM, "hall", "gas_alarm"],
  ["binary_sensor.kitchen_smoke", "off", "Kitchen Smoke", { device_class: "smoke" }, "kitchen", "smoke_alarm"],
  ["sensor.kitchen_smoke_battery", "74", "Kitchen Smoke Alarm Battery", CHARGE, "kitchen", "smoke_alarm"],
  ["button.kitchen_smoke_test", "unknown", "Kitchen Smoke Alarm Self Test", {}, "kitchen", "smoke_alarm"],
  ["button.kitchen_smoke_hush", "unknown", "Kitchen Smoke Alarm Hush", {}, "kitchen", "smoke_alarm"],
  ["binary_sensor.front_door_visitor", "off", "Front Door Visitor", { device_class: "occupancy" }, "porch", "bell"],
  ["binary_sensor.front_door_package", "off", "Front Door Package", { device_class: "occupancy" }, "porch", "bell"],
  ["image.front_door_visitor", ago(53), "Front Door Last Visitor", {}, "porch", "bell"],
  ["image.front_door_package", ago(324), "Front Door Last Package", {}, "porch", "bell"],
  ["camera.back_yard", "idle", "Back Yard", {}, "yard"],
  ["camera.living_room", "idle", "Living Room", {}, "living"],
  ["binary_sensor.kitchen_sink_leak", "on", "Kitchen Sink Leak", { device_class: "moisture" }, "kitchen", "sink_leak"],
  ["sensor.kitchen_sink_leak_battery", "96", "Kitchen Sink Leak Battery", CHARGE, "kitchen", "sink_leak"],
  ["valve.main_water", "open", "Main Water", { ...TURNS, current_position: 100 }, "kitchen"],
  ["binary_sensor.stove_gas", "off", "Stove Gas", { device_class: "gas" }, "kitchen"],
  ["binary_sensor.pipes_frost", "off", "Pipes Frost", { device_class: "cold" }, "basement"],
  ["binary_sensor.mains_power", "on", "Mains Power", { device_class: "power" }, "basement"],
  ["binary_sensor.boiler_problem", "off", "Boiler Problem", { device_class: "problem" }, "basement"],
  // power, water and what is counted
  ["sensor.house_power", "1400", "House Power", WATT, "basement"],
  ["sensor.house_energy", "4817", "House Energy", counts("energy", "kWh"), "basement"],
  ["sensor.electricity_price", "0.33", "Electricity Price", { ...PRICE, raw_today: hours(0), raw_tomorrow: hours(1) }, "basement"],
  ["switch.washer", "off", "Washer", { icon: "mdi:washing-machine" }, "laundry"],
  ["switch.dryer", "off", "Dryer", { icon: "mdi:tumble-dryer" }, "laundry"],
  ["input_boolean.good_time_to_wash", "on", "Good Time to Wash", { icon: "mdi:washing-machine" }, "laundry"],
  ["sensor.home_battery_level", "68", "Home Battery Level", CHARGE, "basement", "home_battery"],
  ["sensor.home_battery_power", "1000", "Home Battery Power", WATT, "basement", "home_battery"],
  ["sensor.home_battery_energy_left", "9.2", "Home Battery Energy Left", { ...IN, device_class: "energy_storage", unit_of_measurement: "kWh" }, "basement", "home_battery"],
  ["number.home_battery_backup_reserve", "20", "Home Battery Backup Reserve", { min: 0, max: 80, step: 5, unit_of_measurement: "%", device_class: "battery" }, "basement", "home_battery"],
  ["valve.water_main", "open", "Water Main", { ...TURNS, current_position: 100 }, "basement", "water"],
  ["sensor.water_flow", "1.8", "Water Flow", { ...IN, device_class: "volume_flow_rate", unit_of_measurement: "gal/min" }, "basement", "water"],
  ["sensor.water_meter", "93762", "Water", counts("water", "gal"), "basement", "water"],
  ["sensor.gas_meter", "54002", "Gas", counts("gas", "ft³"), "basement"],
  ["sensor.internet_data_used", "912", "Internet Data Used", counts("data_size", "GB"), "office"],
  ["input_number.internet_limit", "1200", "Internet Limit", { min: 200, max: 2000, step: 50, unit_of_measurement: "GB", icon: "mdi:flag" }, "office"],
  ["sensor.power_bill", "84", "Power Bill", MONEY, "basement"],
  ["input_number.power_bill_limit", "120", "Power Bill Limit", { min: 40, max: 240, step: 5, unit_of_measurement: "USD", icon: "mdi:flag" }, "basement"],
  ["switch.car_charger", "on", "Car Charger", { icon: "mdi:ev-station" }, "garage", "charger"],
  ["sensor.car_charger_power", "7200", "Car Charger Power", WATT, "garage", "charger"],
  ["sensor.car_charger_session", "18.4", "Car Charger Session Energy", counts("energy", "kWh"), "garage", "charger"],
  ["sensor.car_charger_time_to_full", "72", "Car Charger Time to Full", { ...IN, device_class: "duration", unit_of_measurement: "min" }, "garage", "charger"],
  ["binary_sensor.car_charger_plug", "on", "Car Charger Plug", { device_class: "plug" }, "garage", "charger"],
  ["number.car_charge_limit", "80", "Car Charge Limit", { min: 50, max: 100, step: 5, unit_of_measurement: "%" }, "garage", "charger"],
  ...server("home_server", "home_server_processor_use", "Home Server", 18, 115, 12, "office"),
  ...server("storage", "storage_cpu_usage", "Storage", 42, 124, 47, "office"),
  ...server("cameras", "cameras_cpu_usage", "Cameras", 71, 154, 47, "office"),
  ...server("media", "media_cpu_usage", "Media", 6, 102, 3, "living"),
  // the sky
  ["weather.harbor", "pouring", "Harbor", { temperature: 41, apparent_temperature: 33, temperature_unit: "°F", humidity: 93, pressure: 29.62, pressure_unit: "inHg", wind_speed: 24, wind_gust_speed: 38, wind_bearing: "NW", wind_speed_unit: "mph", cloud_coverage: 100, precipitation_unit: "in", supported_features: 3 }, "yard"],
  ["weather.mountain", "snowy", "Mountain", { temperature: 24, temperature_unit: "°F", humidity: 88, wind_speed: 5, wind_bearing: 40, wind_speed_unit: "mph", precipitation_unit: "in", supported_features: 4 }, "yard"],
  ["sensor.outside_temperature", "63", "Outside Temperature", TEMP, "yard", "station"],
  ["sensor.outside_pressure", "29.62", "Outside Pressure", { ...IN, device_class: "atmospheric_pressure", unit_of_measurement: "inHg" }, "yard", "station"],
  ["sensor.outside_wind_speed", "11", "Outside Wind Speed", WIND, "yard", "station"],
  ["sensor.outside_wind_gusts", "19", "Outside Wind Gusts", WIND, "yard", "station"],
  ["sensor.outside_wind_direction", "315", "Outside Wind Direction", { state_class: "measurement_angle", device_class: "wind_direction", unit_of_measurement: "°" }, "yard", "station"],
  // a word, a number with a word beside it, a word
  ["sensor.grass_pollen", "high", "Grass Pollen", { icon: "mdi:grass" }, "yard"],
  ["sensor.tree_pollen", "42", "Tree Pollen", { ...IN, unit_of_measurement: "p/m³", level: "Moderate", icon: "mdi:tree" }, "yard"],
  ["sensor.weed_pollen", "low", "Weed Pollen", { icon: "mdi:sprout" }, "yard"],
  // its state says the next turn, its attributes the two after it
  ["sensor.noaa_tides", "High tide at 1:12 AM", "Harbor Tides", { low_tide_time: clock(at(1, 7, 25)), low_tide_height: 0.8, high_tide_time: clock(at(1, 13, 37)), high_tide_height: 7.6, icon: "mdi:waves" }, "yard"],
  ["sensor.moon_phase", "waxing_gibbous", "Moon Phase", { device_class: "enum", options: ["new_moon", "waxing_crescent", "first_quarter", "waxing_gibbous", "full_moon", "waning_gibbous", "last_quarter", "waning_crescent"] }, "yard"],
  ["sensor.season", "winter", "Season", { device_class: "enum", options: ["spring", "summer", "autumn", "winter"] }, "yard"],
  ["sensor.nws_alerts", "1", "Weather Alerts", { ...IN, unit_of_measurement: "Alerts", icon: "mdi:alert", Alerts: [{
    Event: "Winter Storm Warning", Severity: "Severe", Certainty: "Likely", Status: "Actual", Type: "Alert",
    Sent: ago(340), Onset: at(1, 18).toISOString(), Ends: at(2, 6).toISOString(), Expires: at(2, 6).toISOString(),
    AreasAffected: "Harbor County", Headline: "Winter Storm Warning from 6 PM until 6 AM",
    Description: "Up to 8 inches of snow and wind up to 40 mph. Roads will be slippery.", Instruction: "Stay home if you can." }] }, "yard"],
  // a good day: no warning
  ["sensor.harbor_warning_level", "0", "Harbor Warning Level", { ...IN, region_name: "Harbor", warning_count: 0, icon: "mdi:close-octagon-outline" }, "yard"],
  ...OLD,
];

/** What the registry hides: only a tile that names it shows it. */
export const LOOKS_3_HIDDEN = Object.fromEntries(OLD.map(([id, , , , area]) => [id, { area_id: area ?? null, device_id: null, hidden: true }]));

/** Where the mocks show one look with several things. */
export const LOOKS_3_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  steelsafe: ["alarm_control_panel.house", "alarm_control_panel.studio"],
  keyswitch: ["alarm_control_panel.cabin", "alarm_control_panel.house"],
  guarddog: ["alarm_control_panel.studio", "alarm_control_panel.workshop"],
  laserbeams: ["alarm_control_panel.house", "alarm_control_panel.workshop"],
  umbrella: ["weather.harbor", "weather.home"],
  snowglobe: ["weather.mountain", "weather.home"],
  windsock: ["sensor.outside_wind_speed", "weather.harbor"],
};
