// Two made-up pages for looking at the editor, each on Alex's iPhone and on
// his watch: "Lounge", a room as people have one (a thermostat, six lights,
// two shades, a player, a TV, a fan and a window), and "Everything", forty
// tiles, to see that a drag stays smooth on a long page.
//
// Every tile is what Add a tile makes for its entity, with a place and what it
// is under the finger.

import type { HassEntityState } from "../src/ha-api.js";
import { newWatchEntityTile, watchEntityAddFromHass } from "../src/watch-pages/tile-new.js";
import type { DeviceKind } from "../src/library/client.js";
import type { Json } from "./harness-library.js";

const AT = "2026-12-01T08:00:00.000Z";

function thing(entityId: string, state: string, name: string, attributes: Json = {}): HassEntityState {
  return { entity_id: entityId, state, attributes: { friendly_name: name, ...attributes }, last_changed: AT, last_updated: AT };
}

const light = (id: string, name: string, percent: number): HassEntityState =>
  thing(`light.${id}`, percent > 0 ? "on" : "off", name, { supported_color_modes: ["brightness"], ...(percent > 0 ? { color_mode: "brightness", brightness: Math.round(percent * 2.55) } : {}) });

const MORE = Array.from({ length: 40 }, (_, i) => `light.lounge_spot_${String(i + 1).padStart(2, "0")}`);

export const SHOW_STATES: readonly HassEntityState[] = [
  thing("climate.lounge", "heat", "Thermostat", { current_temperature: 21.5, temperature: 22, hvac_modes: ["off", "heat", "cool", "auto"], supported_features: 1 }),
  light("lounge_ceiling", "Ceiling", 71),
  light("lounge_sofa_lamp", "Sofa Lamp", 45),
  light("lounge_shelf", "Shelf", 0),
  light("lounge_floor_lamp", "Floor Lamp", 85),
  light("lounge_reading", "Reading", 30),
  light("lounge_window_lights", "Window Lights", 55),
  thing("cover.lounge_left_shade", "open", "Left Shade", { current_position: 70, supported_features: 15, device_class: "shade" }),
  thing("cover.lounge_right_shade", "open", "Right Shade", { current_position: 40, supported_features: 15, device_class: "shade" }),
  thing("media_player.lounge", "playing", "Lounge Speaker", { media_title: "Slow Tide", media_artist: "Marlow Bay", volume_level: 0.4, supported_features: 0x4f3f }),
  thing("switch.lounge_tv", "on", "TV"),
  thing("fan.lounge", "off", "Fan", { percentage: 0 }),
  thing("binary_sensor.lounge_window", "off", "Window", { device_class: "window" }),
  // Not on the page yet: what a walk through the editor adds.
  light("lounge_desk", "Desk Lamp", 60),
  thing("switch.lounge_heater", "off", "Heater"),
  thing("lock.lounge_balcony", "locked", "Balcony Door"),
  ...MORE.map((id, i) => light(id.slice("light.".length), `Spot ${i + 1}`, (i * 13) % 100)),
];

type Placed = [entityId: string, col: number, row: number, cols: number, rows: number, control?: string];

const LOUNGE: Record<DeviceKind, Placed[]> = {
  iphone: [
    ["climate.lounge", 0, 0, 12, 3, "steps"],
    ["light.lounge_ceiling", 0, 3, 4, 5, "slider"], ["light.lounge_sofa_lamp", 4, 3, 4, 5, "slider"], ["light.lounge_shelf", 8, 3, 4, 5, "slider"],
    ["light.lounge_floor_lamp", 0, 8, 4, 5, "slider"], ["light.lounge_reading", 4, 8, 4, 5, "slider"], ["light.lounge_window_lights", 8, 8, 4, 5, "slider"],
    ["cover.lounge_left_shade", 0, 13, 6, 3, "steps"], ["cover.lounge_right_shade", 6, 13, 6, 3, "steps"],
    ["media_player.lounge", 0, 16, 12, 3, "player"],
    ["switch.lounge_tv", 0, 19, 4, 3], ["fan.lounge", 4, 19, 4, 3], ["binary_sensor.lounge_window", 8, 19, 4, 3],
  ],
  watch: [
    ["climate.lounge", 0, 0, 12, 3, "steps"],
    ["light.lounge_ceiling", 0, 3, 4, 4, "slider"], ["light.lounge_sofa_lamp", 4, 3, 4, 4, "slider"], ["light.lounge_shelf", 8, 3, 4, 4, "slider"],
    ["media_player.lounge", 0, 7, 12, 3, "player"],
    ["switch.lounge_tv", 0, 10, 4, 3], ["fan.lounge", 4, 10, 4, 3], ["binary_sensor.lounge_window", 8, 10, 4, 3],
  ],
};

const EVERYTHING: Placed[] = MORE.map((id, i) => [id, (i % 3) * 4, Math.floor(i / 3) * 4, 4, 4, i % 2 === 0 ? "slider" : undefined]);

/** The pages for one kind of device, as the phone would have written them. */
export function showPages(kind: DeviceKind): Json[] {
  const states = Object.fromEntries(SHOW_STATES.map((s) => [s.entity_id, s]));
  const page = (n: number, name: string, placed: readonly Placed[], more: Json = {}): Json => {
    const id = (i: number) => `5C0E${String(n).padStart(4, "0")}-0000-4000-8000-${String(i).padStart(12, "0")}`;
    const base = { id: id(0), name, isHidden: false, items: [] as unknown[], ...more };
    base.items = placed.map(([entityId, gridCol, gridRow, colSpan, rowSpan, control], i) => ({
      ...newWatchEntityTile(watchEntityAddFromHass({ states }, entityId), undefined),
      id: id(i + 1), gridCol, gridRow, colSpan, rowSpan, ...(control === undefined ? {} : { tileControl: control }),
    }));
    return base;
  };
  const phone = kind === "iphone";
  return [
    page(phone ? 1 : 2, "Lounge", LOUNGE[kind], phone ? { fitToScreen: true, tileGap: "small" } : {}),
    page(phone ? 3 : 4, "Everything", EVERYTHING),
  ];
}
