// What exactly a device is, in words: "Apple Watch Ultra 3", "iPhone 17 Pro".
// The apps report the machine ("Watch7,12", `OwnerSummary.model`) and the
// names are here, so a new device needs a line in `MODELS` and nothing in the
// apps. A device whose app has not said yet is known by its screen (a watch),
// or by a model in its own name, else only as what kind it is. An Android
// device's reported name is its maker and model already.

import type { OwnerSummary } from "../ha-api.js";

/** Each model and its machines, less the word in front, as Xcode lists them
 * (`device_traits.db`). Only what the apps can run on. */
const MODELS: readonly (readonly [name: string, machines: string])[] = [
  ["Apple Watch Ultra 4", "8,1"],
  ["Apple Watch Series 12", "8,2 8,3 8,4 8,5"],
  ["Apple Watch Series 9", "7,1 7,2 7,3 7,4"],
  ["Apple Watch Ultra 2", "7,5"],
  ["Apple Watch Series 10", "7,8 7,9 7,10 7,11"],
  ["Apple Watch Ultra 3", "7,12"],
  ["Apple Watch SE 3", "7,13 7,14 7,15 7,16"],
  ["Apple Watch Series 11", "7,17 7,18 7,19 7,20"],
  ["Apple Watch Series 6", "6,1 6,2 6,3 6,4"],
  ["Apple Watch Series 7", "6,6 6,7 6,8 6,9"],
  ["Apple Watch SE 2", "6,10 6,11 6,12 6,13"],
  ["Apple Watch Series 8", "6,14 6,15 6,16 6,17"],
  ["Apple Watch Ultra", "6,18"],
  ["Apple Watch Series 5", "5,1 5,2 5,3 5,4"],
  ["Apple Watch SE", "5,9 5,10 5,11 5,12"],
  ["Apple Watch Series 4", "4,1 4,2 4,3 4,4"],
  ["iPhone 18 Pro", "19,2"],
  ["iPhone 18 Pro Max", "19,3 19,7"],
  ["iPhone Duo", "19,4"],
  ["iPhone 17 Pro", "18,1"],
  ["iPhone 17 Pro Max", "18,2"],
  ["iPhone 17", "18,3"],
  ["iPhone Air", "18,4"],
  ["iPhone 17e", "18,5"],
  ["iPhone 16 Pro", "17,1"],
  ["iPhone 16 Pro Max", "17,2"],
  ["iPhone 16", "17,3"],
  ["iPhone 16 Plus", "17,4"],
  ["iPhone 16e", "17,5"],
  ["iPhone 15 Pro", "16,1"],
  ["iPhone 15 Pro Max", "16,2"],
  ["iPhone 14 Pro", "15,2"],
  ["iPhone 14 Pro Max", "15,3"],
  ["iPhone 15", "15,4"],
  ["iPhone 15 Plus", "15,5"],
  ["iPhone 13 Pro", "14,2"],
  ["iPhone 13 Pro Max", "14,3"],
  ["iPhone 13 mini", "14,4"],
  ["iPhone 13", "14,5"],
  ["iPhone SE (3rd gen)", "14,6"],
  ["iPhone 14", "14,7"],
  ["iPhone 14 Plus", "14,8"],
  ["iPhone 12 mini", "13,1"],
  ["iPhone 12", "13,2"],
  ["iPhone 12 Pro", "13,3"],
  ["iPhone 12 Pro Max", "13,4"],
  ["iPhone 11", "12,1"],
  ["iPhone 11 Pro", "12,3"],
  ["iPhone 11 Pro Max", "12,5"],
  ["iPhone SE (2nd gen)", "12,8"],
  ["iPhone XS", "11,2"],
  ["iPhone XS Max", "11,4 11,6"],
  ["iPhone XR", "11,8"],
  ["iPad mini (A20 Pro)", "19,1 19,2"],
  ["iPad Pro 11-inch (M5)", "17,1 17,2"],
  ["iPad Pro 13-inch (M5)", "17,3 17,4"],
  ["iPad mini (A17 Pro)", "16,1 16,2"],
  ["iPad Pro 11-inch (M4)", "16,3 16,4"],
  ["iPad Pro 13-inch (M4)", "16,5 16,6"],
  ["iPad Air 11-inch (M4)", "16,8 16,9"],
  ["iPad Air 13-inch (M4)", "16,10 16,11"],
  ["iPad Air 11-inch (M3)", "15,3 15,4"],
  ["iPad Air 13-inch (M3)", "15,5 15,6"],
  ["iPad (A16)", "15,7 15,8"],
  ["iPad mini (6th gen)", "14,1 14,2"],
  ["iPad Pro 11-inch (4th gen)", "14,3 14,4"],
  ["iPad Pro 12.9-inch (6th gen)", "14,5 14,6"],
  ["iPad Air 11-inch (M2)", "14,8 14,9"],
  ["iPad Air 13-inch (M2)", "14,10 14,11"],
  ["iPad Air (4th gen)", "13,1 13,2"],
  ["iPad Pro 11-inch (3rd gen)", "13,4 13,5 13,6 13,7"],
  ["iPad Pro 12.9-inch (5th gen)", "13,8 13,9 13,10 13,11"],
  ["iPad Air (5th gen)", "13,16 13,17"],
  ["iPad (10th gen)", "13,18 13,19"],
  ["iPad (9th gen)", "12,1 12,2"],
  ["iPad mini (5th gen)", "11,1 11,2"],
  ["iPad Air (3rd gen)", "11,3 11,4"],
  ["iPad (8th gen)", "11,6 11,7"],
  ["iPad Pro 11-inch", "8,1 8,2 8,3 8,4"],
  ["iPad Pro 12.9-inch (3rd gen)", "8,5 8,6 8,7 8,8"],
  ["iPad Pro 11-inch (2nd gen)", "8,9 8,10"],
  ["iPad Pro 12.9-inch (4th gen)", "8,11 8,12"],
  ["iPad Pro 12.9-inch (2nd gen)", "7,1 7,2"],
  ["iPad Pro 10.5-inch", "7,3 7,4"],
  ["iPad (6th gen)", "7,5 7,6"],
  ["iPad (7th gen)", "7,11 7,12"],
];

const kindWord = (name: string): string => name.startsWith("Apple Watch") ? "Watch" : name.startsWith("iPad") ? "iPad" : "iPhone";

const BY_MACHINE: ReadonlyMap<string, string> = new Map(MODELS.flatMap(([name, machines]) => machines.split(" ").map((m) => [`${kindWord(name)}${m}`, name] as const)));

/** Names to look for in a device's own name, the longest first: "iPhone 17
 * Pro" before "iPhone 17". */
const NAMES: readonly string[] = [...MODELS.map(([name]) => name)].sort((a, b) => b.length - a.length);

/** What a watch's screen says of it. Later models share a size, so these say
 * no more than is sure. */
const BY_SCREEN: Readonly<Record<string, string>> = {
  "162x197": "Apple Watch 40 mm", "184x224": "Apple Watch 44 mm",
  "176x215": "Apple Watch 41 mm", "198x242": "Apple Watch 45 mm",
  "187x223": "Apple Watch Series 10 to 12", "208x248": "Apple Watch Series 10 to 12",
  "205x251": "Apple Watch Ultra 1 or 2", "211x257": "Apple Watch Ultra 3 or 4",
};

export type ModelOwner = Pick<OwnerSummary, "device_name" | "screen_size" | "model" | "platform" | "form" | "device_kind">;

/** The model of a device. `sure` is false when only its kind is known. */
export function deviceModel(owner: ModelOwner): { name: string; sure: boolean } {
  const said = (owner.device_name ?? "").trim();
  if (owner.platform === "android" || owner.platform === "wearos") {
    return said === "" ? { name: owner.platform === "android" ? "Android phone" : "Wear OS watch", sure: false } : { name: androidName(said), sure: true };
  }
  const machine = (owner.model ?? "").trim();
  const known = BY_MACHINE.get(machine);
  if (known !== undefined) return { name: known, sure: true };
  const watch = (owner.device_kind ?? "watch") === "watch";
  // A machine newer than this panel: its own name says nothing surer.
  const screen = watch ? BY_SCREEN[owner.screen_size ?? ""] : undefined;
  if (screen !== undefined) return { name: screen, sure: true };
  const lower = said.toLowerCase();
  const named = machine !== "" ? undefined : NAMES.find((name) => kindWord(name) === (watch ? "Watch" : owner.form === "ipad" ? "iPad" : "iPhone") && new RegExp(`(^|\\W)${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\w)`).test(lower));
  return named !== undefined ? { name: named, sure: true } : { name: watch ? "Apple Watch" : owner.form === "ipad" ? "iPad" : "iPhone", sure: false };
}

/** "samsung SM-S921B" as its maker writes itself, and "Google Pixel 9" as
 * everybody does. */
function androidName(said: string): string {
  const words = said.split(/\s+/);
  if (words.length > 1 && words[0]!.toLowerCase() === words[1]!.toLowerCase()) words.shift();
  const name = words.join(" ").replace(/^google (?=pixel)/i, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}
