// What the Devices tab knows of the home, with nothing drawn: each person and
// their devices, the address of what is on show, and the words and sizes that
// follow from them. The panel makes the people from its owners list
// (`panel.ts`), and `devices-view.ts` draws them.

import type { DevicePlatform } from "../device-platform.js";
import type { PhoneMoves } from "../watch-settings.js";

/** The four lists a device's page has. */
export type DeviceListKind = "pages" | "status_pages" | "menus" | "complications";

export const DEVICE_LISTS: readonly DeviceListKind[] = ["pages", "status_pages", "menus", "complications"];

/** How one device stands, as its row in the home says it. */
export type DeviceState = "synced" | "waiting" | "rejected" | "asleep" | "idle" | "gone";

/** One device. */
export interface FrontDevice {
  id: string;
  name: string;
  kind: "watch" | "iphone";
  pad: boolean;
  /** What it runs, for an Android device. */
  platform?: DevicePlatform;
  /** "watch", "iPhone", "iPad" or "phone". */
  noun: string;
  state: DeviceState;
  /** The line under its name: "Up to date. Seen 2 h ago." */
  status: string;
  /** What it waits for, for the tip of its dot. */
  why?: string;
  /** How long an asleep device was not seen: "15 days". */
  asleepFor?: string;
  /** What exactly it is: "Apple Watch Ultra 3". Not `sure` when only its kind
   * is known. */
  model: { name: string; sure: boolean };
  /** The device's own color, the one it has on every tab. */
  color?: string;
  appVersion?: string | null;
  screenSize?: string | null;
  /** Its app is too old for pages of its own. */
  noPages?: string;
  /** Nothing here has pages: a home that keeps no phone pages. */
  widgetsOnly?: boolean;
  /** Waiting for a first setup. */
  waitsForIphone: boolean;
  phoneMoves: PhoneMoves | undefined;
  seedWaits: boolean;
  seedMayLand: boolean;
}

/** One person with their devices. */
export interface FrontPerson {
  key: string;
  name: string;
  picture?: string;
  /** Said under the name: no Home Assistant user is linked. */
  note?: string;
  devices: FrontDevice[];
}

/** What is on show: every device, or one with a list and a thing in it. */
export interface FrontPlace {
  owner?: string;
  list?: DeviceListKind;
  item?: string;
}

/** A device's name without what only the maker cares for: "iPad Pro 11-inch
 * (M4)" is "iPad Pro". */
export function shortDeviceName(name: string): string {
  return name.replace(/\s*\(.*?\)/g, "").replace(/\s\d+(\.\d+)?-inch/i, "").trim() || name;
}

/** The shortest name that still tells a person's devices apart: "iPhone 15 Pro
 * SAM", in Sam's box, is "15 Pro". `taken` are the person's other names, so
 * two devices never end up the same. */
export function tinyDeviceName(device: Pick<FrontDevice, "name" | "noun">, person: string): string {
  const who = person.trim().split(/\s+/)[0] ?? "";
  let name = shortDeviceName(device.name);
  if (who.length > 1) name = name.replace(new RegExp(`\\s*\\b${who.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(['’]s)?\\b\\s*`, "i"), " ").trim();
  const bare = name.replace(/\b(iPhone|Apple)\b\s*/i, "").trim();
  return bare || name || device.noun;
}

/** A person's devices with the shortest names that stay apart. */
export function tinyNames(person: FrontPerson): Map<string, string> {
  const names = person.devices.map((d) => tinyDeviceName(d, person.name));
  return new Map(person.devices.map((d, i) => {
    const mine = names[i]!;
    const clash = names.some((n, j) => j !== i && n.toLocaleLowerCase() === mine.toLocaleLowerCase());
    return [d.id, clash ? shortDeviceName(d.name) : mine];
  }));
}

export const isQuiet = (d: FrontDevice): boolean => d.state === "asleep";

/** Every device that is up, in the people's order, then the asleep ones. */
export function allDevices(people: readonly FrontPerson[]): FrontDevice[] {
  const all = people.flatMap((p) => p.devices);
  return [...all.filter((d) => !isQuiet(d)), ...all.filter(isQuiet)];
}

export function deviceById(people: readonly FrontPerson[], id: string | undefined): FrontDevice | undefined {
  if (id === undefined) return undefined;
  const up = id.toUpperCase();
  for (const p of people) for (const d of p.devices) if (d.id.toUpperCase() === up) return d;
  return undefined;
}

/** The devices that will get changes the next time they are opened. */
export function waitingDevices(people: readonly FrontPerson[]): FrontDevice[] {
  return people.flatMap((p) => p.devices).filter((d) => d.state === "waiting" || d.state === "rejected");
}

/** What each list is called on a device. */
export function listWords(kind: DeviceListKind, device: Pick<FrontDevice, "kind">): { title: string; one: string } {
  switch (kind) {
    case "pages": return { title: "Pages", one: "page" };
    case "status_pages": return { title: "Status pages", one: "status page" };
    case "menus": return { title: "Menus", one: "menu" };
    case "complications": return device.kind === "watch" ? { title: "Complications", one: "complication" } : { title: "Widgets", one: "widget" };
  }
}

/** "1 page", "16 pages". */
export function pagesWord(n: number): string {
  return `${n} ${n === 1 ? "page" : "pages"}`;
}

/** How wide each device's screen is at size 1, in CSS pixels. */
export const BASE_WIDTH = { watch: 104, phone: 150, pad: 270 } as const;

export function baseWidth(d: Pick<FrontDevice, "kind" | "pad">): number {
  return d.pad ? BASE_WIDTH.pad : d.kind === "watch" ? BASE_WIDTH.watch : BASE_WIDTH.phone;
}

/** The size of every device on the front page, and whether the people stand
 * one above the other. */
export interface FrontFit {
  size: number;
  stacked: boolean;
}

/**
 * The largest size at which everybody fits the window, side by side or one
 * above the other, so the page seldom scrolls. Never smaller than can be read:
 * then it scrolls.
 */
export function frontFit(people: readonly FrontPerson[], width: number, height: number, gap: number): FrontFit {
  const rows = people.map((p) => ({
    devices: p.devices.filter((d) => !isQuiet(d)),
    asleep: p.devices.some(isQuiet),
  }));
  const wide = (d: FrontDevice, u: number) => Math.max(baseWidth(d) * u * (d.kind === "watch" ? 1.12 : 1.045), Math.min(170, shortDeviceName(d.name).length * 7.9), d.model.name.length * 7.9);
  const rowWidth = (p: (typeof rows)[number], u: number) => Math.max(180, p.devices.reduce((a, d) => a + wide(d, u) + gap, -gap)) + 54;
  const rowHeight = (p: (typeof rows)[number], u: number) => {
    const tallest = Math.max(0, ...p.devices.map((d) => d.pad ? 190 : d.kind === "watch" ? 190 : 325));
    return tallest * u + 206 + (p.asleep ? 54 : 0);
  };
  const best = (fits: (u: number) => boolean): number => {
    for (let u = 1.75; u > 0.5; u -= 0.01) if (fits(u)) return u;
    return 0;
  };
  const side = best((u) => rows.reduce((a, p) => a + rowWidth(p, u) + 20, -20) <= width && Math.max(0, ...rows.map((p) => rowHeight(p, u))) <= height);
  const stack = best((u) => rows.every((p) => rowWidth(p, u) <= width) && rows.reduce((a, p) => a + rowHeight(p, u) + 20, -20) <= height);
  return { size: Math.max(0.62, side, stack), stacked: rows.length > 1 && stack >= side };
}
