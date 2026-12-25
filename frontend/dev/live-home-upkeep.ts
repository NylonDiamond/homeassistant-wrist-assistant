// What the demo home has more of for the stills in live/upkeep.ts.

import type { Row } from "./live-home.js";

const battery = (id: string, name: string, percent: number): Row => [`sensor.${id}_battery`, String(percent), `${name} Battery`, { device_class: "battery", unit_of_measurement: "%" }];
const RATE = { device_class: "data_rate", unit_of_measurement: "Mbit/s" };
const INSTALLS = { supported_features: 1, in_progress: false };

export const UPKEEP_ROWS: readonly Row[] = [
  battery("front_door_lock", "Front Door Lock", 8), battery("hall_motion", "Hall Motion", 14), battery("bath_leak", "Bath Leak", 21),
  battery("bedroom_window", "Bedroom Window", 64), battery("patio_door", "Patio Door", 71), battery("thermostat", "Thermostat", 88), battery("remote", "Remote", 47),
  ["sensor.router_download_speed", "412.4", "Router Download Speed", RATE, undefined, "router"], ["sensor.router_upload_speed", "38.2", "Router Upload Speed", RATE, undefined, "router"],
  ["binary_sensor.router_wan_status", "on", "Router WAN Status", { device_class: "connectivity" }, undefined, "router"], ["sensor.router_connected_devices", "31", "Router Connected Devices", {}, undefined, "router"],
  ["update.home_assistant_core", "on", "Home Assistant Core Update", { ...INSTALLS, title: "Home Assistant", installed_version: "2026.12.1", latest_version: "2026.12.3" }],
  ["update.front_door_lock_firmware", "on", "Front Door Lock Firmware Update", { ...INSTALLS, installed_version: "1.4.0", latest_version: "1.5.2" }],
  ["update.hall_motion_firmware", "off", "Hall Motion Firmware Update", INSTALLS],
  ["binary_sensor.nursery_crying", "off", "Nursery Crying", { device_class: "sound" }, "nursery", "monitor"],
  ["binary_sensor.nursery_motion", "off", "Nursery Motion", { device_class: "motion" }, "nursery"],
];
