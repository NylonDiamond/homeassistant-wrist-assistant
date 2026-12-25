// What the demo home has more of for the looks of music, screens and people
// (boards 44 to 46), with the names and values of their mocks. For each kind of
// thing there is one that does not answer.

import type { Row } from "./live-home.js";

const DB = { device_class: "sound_pressure", unit_of_measurement: "dB" };
const MINUTES = { device_class: "duration", unit_of_measurement: "min" };
const CHARGE = { device_class: "battery", unit_of_measurement: "%" };
const JOINS = 4 + 8 + 16 + 32 + 128 + 256 + 16384 + 524288;
/** Volume, on and off, play and pause, sources, sounds of its own to start. */
const PLAYS = 1 + 4 + 8 + 128 + 256 + 4096 + 16384;
const STARTS = PLAYS + 512 + 131072;
const LISTS = STARTS + 8192 + 32768 + 2097152;
/** So long into it, as a player says it. */
const into = (seconds: number, length: number) => ({ media_position: seconds, media_duration: length, media_position_updated_at: new Date().toISOString() });
const zone = (latitude: number, longitude: number, icon: string, persons: readonly string[] = []) => ({ latitude, longitude, radius: 150, passive: false, icon, persons, editable: false });
const trip = (origin: string, destination: string, distance: number) => ({ ...MINUTES, state_class: "measurement", origin, destination, distance, route: "Main Street" });

export const LOOKS_2_AREAS = { hall: { name: "Hall" }, basement: { name: "Basement" }, attic: { name: "Attic" } };
export const LOOKS_2_DEVICES = {
  bedroom_tv: { name: "Bedroom TV" }, film_box: { name: "Film Box" }, projector: { name: "Projector" }, console: { name: "Game Console" }, monitor: { name: "Baby Monitor" },
  sounds: { name: "Bedside Sounds" }, wall_keys: { name: "Wall Keys" }, miso: { name: "Pet Miso" }, flap: { name: "Cat Flap" }, suitcase: { name: "Suitcase" }, keys: { name: "Keys" },
  umbrella: { name: "Umbrella" }, backpack: { name: "Backpack" }, helmet: { name: "Helmet" }, bike: { name: "Bike" }, olive: { name: "Olive" },
  alex_phone: { name: "Alex's Phone" }, sam_phone: { name: "Sam's Phone" }, mia_phone: { name: "Mia's Phone" }, leo_watch: { name: "Leo's Watch" }, tablet: { name: "Kitchen Tablet" },
};

export const LOOKS_2_ROWS: readonly Row[] = [
  // music
  ["media_player.radio", "playing", "Kitchen Radio", { device_class: "speaker", volume_level: 0.36, source: "Harbor radio", source_list: ["City news", "Classics", "Jazz all day", "Harbor radio", "Talk radio", "Kids songs", "Line-in"], media_channel: "Harbor radio", media_title: "Late Night Drive", supported_features: PLAYS + 2048 }, "kitchen"],
  ["media_player.records", "playing", "Records", { device_class: "speaker", volume_level: 0.34, media_title: "Slow Tide", media_artist: "Marlow Bay", media_album_name: "Slow morning", media_playlist: "Slow morning", shuffle: false, queue_position: 2, queue_size: 5, ...into(61, 222), supported_features: LISTS }, "office"],
  ["media_player.nursery", "playing", "Nursery Speaker", { device_class: "speaker", volume_level: 0.18, media_title: "Lullabies", media_playlist: "Lullabies", supported_features: STARTS + 262144 }, "nursery"],
  ["media_player.patio", "playing", "Patio Speaker", { device_class: "speaker", volume_level: 0.62, media_title: "Golden Hour", media_artist: "The Field Day", ...into(51, 198), supported_features: JOINS, group_members: ["media_player.patio"] }],
  ["select.bedside_sounds", "Ocean waves", "Bedside Sounds", { options: ["Off", "Rain on the roof", "Ocean waves", "Forest at night", "Fireplace"], icon: "mdi:waves" }, "bedroom", "sounds"],
  ["number.bedside_volume", "32", "Bedside Sounds Volume", { min: 0, max: 100, step: 1, unit_of_measurement: "%" }, "bedroom", "sounds"],
  ["switch.bedside_sounds", "on", "Bedside Sounds Power", { device_class: "switch" }, "bedroom", "sounds"],
  ["sensor.hall_sound_level", "58", "Hall Sound Level", DB, "hall"],
  ["sensor.nursery_sound_level", "33", "Nursery Sound Level", DB, "nursery", "monitor"],
  ["tts.house_voice", "unknown", "House Voice"],
  ["media_player.attic", "unavailable", "Attic Speaker", { device_class: "speaker", supported_features: LISTS + 2048 }, "attic"],
  ["sensor.attic_sound_level", "unavailable", "Attic Sound Level", DB, "attic"],
  ["binary_sensor.attic_noise", "unavailable", "Attic Noise", { device_class: "sound" }, "attic"],
  ["select.attic_sounds", "unavailable", "Attic Sounds", { options: ["Off", "Rain", "Waves"] }, "attic"],
  // screens
  ["media_player.bedroom_tv", "playing", "Bedroom TV", { device_class: "tv", source: "Live TV", source_list: ["Live TV", "HDMI 1", "Streaming"], media_content_type: "channel", media_channel: "4", media_title: "Orbit Nine", volume_level: 0.3, supported_features: PLAYS + 16 + 32 + 512 + 2048 }, "bedroom", "bedroom_tv"],
  ["remote.bedroom_tv", "on", "Bedroom TV Remote", { supported_features: 4 }, "bedroom", "bedroom_tv"],
  ["media_player.plex_living_room", "playing", "Film Box", { media_content_type: "movie", media_title: "The Long Thaw", ...into(82 * 60, 124 * 60), volume_level: 0.4, supported_features: STARTS + 2 }, "living", "film_box"],
  ["media_player.soundbar", "on", "Sound Bar", { device_class: "receiver", volume_level: 0.38, sound_mode: "Movie", sound_mode_list: ["Standard", "Movie", "Music", "Night", "Speech"], source: "TV", source_list: ["TV", "HDMI 1", "Bluetooth"], supported_features: 4 + 8 + 128 + 256 + 2048 + 65536 }, "living"],
  ["media_player.projector", "playing", "Projector", { device_class: "projector", source: "Streaming", source_list: ["Streaming", "HDMI 1"], media_title: "Harbor Lights", ...into(12 * 60, 51 * 60), volume_level: 0.4, supported_features: PLAYS + 2048 }, "basement", "projector"],
  ["cover.projector_screen", "closed", "Projector Screen", { device_class: "shade", current_position: 0, supported_features: 15 }, "basement"],
  ["sensor.projector_lamp_hours", "1240", "Projector Lamp Hours", { device_class: "duration", unit_of_measurement: "h" }, "basement", "projector"],
  ["media_player.xbox", "playing", "Console", { media_content_type: "game", media_title: "Orbit Nine", app_name: "Orbit Nine", source: "Orbit Nine", source_list: ["Orbit Nine", "Harbor Kart", "Block Garden"], volume_level: 0.5, supported_features: PLAYS + 2048 }, undefined, "console"],
  ["remote.xbox", "on", "Console Remote", { supported_features: 4 }, undefined, "console"],
  ["sensor.xbox_controller_battery", "70", "Console Controller Battery", CHARGE, undefined, "console"],
  ["sensor.xbox_used_today", "45", "Console Used Today", MINUTES, undefined, "console"],
  ["input_number.screen_time_limit", "120", "Screen Time Limit", { min: 0, max: 300, step: 15, unit_of_measurement: "min" }],
  ["remote.living_room_ir", "on", "Infrared Remote", { supported_features: 3 }, "living"],
  ["scene.evening", "2026-12-20T19:00:00Z", "Evening", {}, "living"],
  ...([["Movie", "18:12"], ["Dinner", "17:20"], ["Bright", "16:45"], ["Off", "07:50"]] as const).map(([, at], i): Row => [`event.wall_key_${i + 1}`, `2026-12-25T${at}:00Z`, `Wall Key ${i + 1}`, { device_class: "button", event_types: ["press", "hold"], event_type: "press" }, "living", "wall_keys"]),
  ["media_player.attic_tv", "unavailable", "Attic TV", { device_class: "tv", source_list: ["Live TV", "HDMI 1"], supported_features: STARTS + 2048 }, "attic"],
  ["remote.attic_tv", "unavailable", "Attic TV Remote", { supported_features: 4 }, "attic"],
  ["cover.attic_screen", "unavailable", "Attic Projector Screen", { device_class: "shade", supported_features: 15 }, "attic"],
  ["light.attic_strip", "unavailable", "Attic Strip", { supported_color_modes: ["hs"] }, "attic"],
  // people and places
  ["person.mia", "Grandma", "Mia", { latitude: 42.285, longitude: -83.785, device_trackers: ["device_tracker.mia_phone"] }],
  ["person.leo", "home", "Leo", { latitude: 42.2637, longitude: -83.729, device_trackers: ["device_tracker.leo_watch"] }],
  // his phone does not answer, so nobody knows where he is
  ["person.grandpa", "unknown", "Grandpa", { device_trackers: ["device_tracker.grandpa_phone"] }],
  ["device_tracker.mia_phone", "Grandma", "Mia's Phone", { source_type: "gps", latitude: 42.285, longitude: -83.785 }, undefined, "mia_phone"],
  ["device_tracker.leo_watch", "home", "Leo's Watch", { source_type: "gps", latitude: 42.2637, longitude: -83.729 }, undefined, "leo_watch"],
  ["device_tracker.grandpa_phone", "unavailable", "Grandpa's Phone", { source_type: "gps" }],
  ["zone.home", "2", "Home", zone(42.2637, -83.729, "mdi:home", ["person.alex", "person.leo"])],
  ["zone.work", "0", "Office", zone(42.2982, -83.7196, "mdi:briefcase")],
  ["zone.studio", "0", "Studio", zone(42.219, -83.705, "mdi:palette")],
  ["zone.school", "0", "School", zone(42.2551, -83.7416, "mdi:school")],
  ["zone.grandma", "1", "Grandma", zone(42.285, -83.785, "mdi:flower", ["person.mia"])],
  ["sensor.sam_direction_of_travel", "towards", "Sam Direction of Travel", {}, undefined, "sam_phone"],
  ["sensor.sam_travel_time", "21", "Sam Travel Time Home", trip("person.sam", "zone.home", 8.4), undefined, "sam_phone"],
  ["sensor.drive_to_work", "24", "Drive to Work", trip("zone.home", "zone.work", 9.1)],
  ["sensor.drive_to_school", "17", "Drive to School", trip("zone.home", "zone.school", 1.4)],
  ["sensor.drive_to_grandma", "16", "Drive to Grandma", trip("zone.home", "zone.grandma", 5.2)],
  ["sensor.drive_to_airport", "unavailable", "Drive to Airport", MINUTES],
  // pets and things
  ["binary_sensor.miso", "on", "Miso", { device_class: "presence" }, undefined, "miso"],
  ["device_tracker.miso", "home", "Miso", { source_type: "bluetooth_le" }, undefined, "miso"],
  ["binary_sensor.juno", "off", "Juno", { device_class: "presence" }],
  ["binary_sensor.old_collar", "unavailable", "Old Collar", { device_class: "presence" }],
  ["lock.cat_flap", "locked", "Cat Flap", {}, "kitchen", "flap"],
  ["device_tracker.olive", "not_home", "Olive", { source_type: "gps", latitude: 42.2676, longitude: -83.7255 }, undefined, "olive"],
  ["input_boolean.dog_walk", "on", "Dog Walk", { icon: "mdi:dog-side" }],
  ["device_tracker.suitcase", "Airport", "Suitcase", { source_type: "gps", latitude: 42.2162, longitude: -83.3554 }, undefined, "suitcase"],
  ["button.suitcase_play_sound", "unknown", "Suitcase Play Sound", { device_class: "identify" }, undefined, "suitcase"],
  ["device_tracker.keys", "home", "Keys", { source_type: "bluetooth_le" }, undefined, "keys"],
  ["button.keys_ring", "unknown", "Keys Ring", { device_class: "identify" }, undefined, "keys"],
  ["sensor.keys_room", "Hall", "Keys Room", {}, undefined, "keys"],
  ["device_tracker.umbrella", "home", "Umbrella", { source_type: "bluetooth_le" }, undefined, "umbrella"],
  ["button.umbrella_ring", "unknown", "Umbrella Ring", { device_class: "identify" }, undefined, "umbrella"],
  ["device_tracker.backpack", "Grandma", "Backpack", { source_type: "gps", latitude: 42.285, longitude: -83.785 }, undefined, "backpack"],
  ["device_tracker.helmet", "home", "Helmet", { source_type: "bluetooth_le" }, undefined, "helmet"],
  ["button.helmet_ring", "unknown", "Helmet Ring", { device_class: "identify" }, undefined, "helmet"],
  ["device_tracker.bike", "not_home", "Bike", { source_type: "bluetooth_le" }, undefined, "bike"],
  ["device_tracker.wallet", "unavailable", "Wallet", { source_type: "bluetooth_le" }],
  // phones, watches and tablets
  ["sensor.alex_phone_battery_level", "82", "Alex's Phone Battery", CHARGE, undefined, "alex_phone"],
  ["sensor.sam_phone_battery_level", "57", "Sam's Phone Battery", CHARGE, undefined, "sam_phone"],
  ["sensor.mia_phone_battery_level", "12", "Mia's Phone Battery", CHARGE, undefined, "mia_phone"],
  ["sensor.leo_watch_battery_level", "64", "Leo's Watch Battery", CHARGE, undefined, "leo_watch"],
  ["sensor.kitchen_tablet_battery_level", "91", "Kitchen Tablet Battery", CHARGE, "kitchen", "tablet"],
  ["binary_sensor.kitchen_tablet_charging", "on", "Kitchen Tablet Charging", { device_class: "battery_charging" }, "kitchen", "tablet"],
  ["sensor.attic_tablet_battery_level", "unavailable", "Attic Tablet Battery", CHARGE, "attic"],
  // the way through the house
  ["binary_sensor.bedroom_motion", "off", "Bedroom Motion", { device_class: "motion" }, "bedroom"],
  ["binary_sensor.living_motion", "off", "Living Room Motion", { device_class: "motion" }, "living"],
  ["binary_sensor.kitchen_motion", "on", "Kitchen Motion", { device_class: "motion" }, "kitchen"],
  ["binary_sensor.attic_motion", "unavailable", "Attic Motion", { device_class: "motion" }, "attic"],
];

/** Where the mocks show one look with several things. */
export const LOOKS_2_ENTITIES: Readonly<Record<string, readonly string[]>> = {
  tunerdial: ["media_player.radio"],
  setlist: ["media_player.records"],
  recordcrate: ["media_player.records"],
  coverframe: ["media_player.living_room", "media_player.bedroom", "media_player.office"],
  cinemaseats: ["media_player.bedroom_tv", "media_player.living_room_tv"],
  catbasket: ["binary_sensor.miso", "binary_sensor.juno"],
};
