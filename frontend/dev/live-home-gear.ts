// What the demo home has more of for the looks of the house's gear (board 57),
// with the names and values of their mock. What is called old does not answer.
// It is hidden, so no look for the whole home takes it.

import type { Row } from "./live-home.js";

const PERCENT = { unit_of_measurement: "%" };
const TODAY = { state_class: "total_increasing" };

const robot = (id: string, name: string, code: string, drawer: string, litter = "72", vacuum = "docked"): Row[] => [
  [`vacuum.${id}`, vacuum, name, { supported_features: 12292, icon: "mdi:robot-vacuum" }, "laundry", id],
  [`sensor.${id}_waste_drawer`, drawer, `${name} Waste drawer`, { ...PERCENT, icon: "mdi:delete-variant" }, "laundry", id],
  [`sensor.${id}_litter_level`, litter, `${name} Litter level`, PERCENT, "laundry", id],
  [`sensor.${id}_status_code`, code, `${name} Status code`, { device_class: "enum", options: ["rdy", "cd", "cst", "ccp", "dfs", "otf"] }, "laundry", id],
];
const blocker = (id: string, name: string, state: string, share: string, blocked: string, asked: string): Row[] => [
  [`switch.${id}`, state, name, { icon: "mdi:shield-check" }, "office", id],
  [`sensor.${id}_ads_percentage_blocked_today`, share, `${name} Ads percentage blocked today`, PERCENT, "office", id],
  [`sensor.${id}_ads_blocked_today`, blocked, `${name} Ads blocked today`, { ...TODAY, unit_of_measurement: "ads" }, "office", id],
  [`sensor.${id}_dns_queries_today`, asked, `${name} DNS queries today`, { ...TODAY, unit_of_measurement: "queries" }, "office", id],
];
const printer = (id: string, name: string, levels: Record<string, string>, kind = "ink"): Row[] =>
  Object.entries(levels).map(([color, level]): Row => [`sensor.${id}_${color.toLowerCase()}_${kind}`, level, `${name} ${color} ${kind}`, { ...PERCENT, state_class: "measurement", marker_type: kind, icon: "mdi:water" }, "office", id]);
const four = (cyan: string, magenta: string, yellow: string, black: string) => ({ Cyan: cyan, Magenta: magenta, Yellow: yellow, Black: black });

const OLD: readonly Row[] = [
  ...robot("old_litter_box", "Old Litter Box", "unavailable", "unavailable", "unavailable", "unavailable"),
  ...blocker("old_ad_blocker", "Old Ad Blocker", "unavailable", "unavailable", "unavailable", "unavailable"),
  ...printer("old_printer", "Old Printer", four("unavailable", "unavailable", "unavailable", "unavailable")),
];

export const GEAR_DEVICES = {
  litter_box: { name: "Litter Box" }, cat_robot: { name: "Cat Robot" }, full_litter_box: { name: "Cellar Litter Box" }, busy_litter_box: { name: "Attic Litter Box" }, old_litter_box: { name: "Old Litter Box" },
  ad_blocker: { name: "Ad Blocker" }, open_ad_blocker: { name: "Guest Ad Blocker" }, old_ad_blocker: { name: "Old Ad Blocker" },
  printer: { name: "Printer" }, office_printer: { name: "Office Printer" }, old_printer: { name: "Old Printer" },
};
export const GEAR_ROWS: readonly Row[] = [
  ...robot("litter_box", "Litter Box", "rdy", "64"), ...robot("cat_robot", "Cat Robot", "cd", "38"), ...robot("full_litter_box", "Cellar Litter Box", "dfs", "97"), ...robot("busy_litter_box", "Attic Litter Box", "ccp", "52", "72", "cleaning"),
  ...blocker("ad_blocker", "Ad Blocker", "on", "18.4", "4212", "22914"), ...blocker("open_ad_blocker", "Guest Ad Blocker", "off", "18.4", "4212", "22914"),
  ...printer("printer", "Printer", four("62", "41", "8", "73")), ...printer("office_printer", "Office Printer", { Black: "18" }, "toner"),
  ...OLD,
];
export const GEAR_HIDDEN = Object.fromEntries(OLD.map(([id, , , , area, device]) => [id, { area_id: area ?? null, device_id: device ?? null, hidden: true }]));

const ROBOTS = ["vacuum.litter_box", "vacuum.cat_robot", "vacuum.full_litter_box", "vacuum.busy_litter_box", "vacuum.old_litter_box"];
const BLOCKERS = ["switch.ad_blocker", "switch.open_ad_blocker", "switch.old_ad_blocker"];
const PRINTERS = ["sensor.printer_cyan_ink", "sensor.office_printer_black_toner", "sensor.old_printer_cyan_ink"];
export const GEAR_ENTITIES = { litterbox: ROBOTS, litterglobe: ROBOTS, adblock: BLOCKERS, mothlamp: BLOCKERS, inklevels: PRINTERS, inkbottles: PRINTERS };
