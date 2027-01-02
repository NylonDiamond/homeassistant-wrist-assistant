// Who uses each iPhone and watch, as `who.py` answers it, for the harness.

import type { WhoDevice } from "../src/devices/who-model.js";
import type { Json } from "./harness-library.js";

const PAGES = ["Home", "Kids", "Cameras", "Garage", "Guests"].map((name, i) => ({ id: `PAGE-${i}`, name, hidden: name === "Garage" }));
const FIRST = { everyone: PAGES.map((p) => p.name), guest: ["Home", "Guests"], kids: ["Kids"] };
const devices = new Map<string, WhoDevice>();
let pin = false;

/** The command's answer, undefined for one that is not its. */
export function whoAnswer(message: Json, owners: readonly { owner_watch_id: string; device_name?: string | null; device_kind?: string | null }[]): unknown {
  const type = String(message.type);
  if (!type.startsWith("wrist_assistant/who_")) return undefined;
  for (const o of owners) {
    if (devices.has(o.owner_watch_id)) continue;
    devices.set(o.owner_watch_id, { id: o.owner_watch_id, name: o.device_name ?? "", kind: o.device_kind === "iphone" ? "iphone" : "watch", way: "everyone", pages: null, open: FIRST.everyone, opens_doors: true, choices: PAGES, knows: o.device_kind !== "iphone" });
  }
  const device = devices.get(String(message.device_id));
  if (type.endsWith("who_set") && device !== undefined) {
    if (message.way !== undefined) Object.assign(device, { way: message.way, pages: null, opens_doors: message.way === "everyone" });
    if (message.pages !== undefined) device.pages = message.pages as string[];
    if (message.opens_doors !== undefined) device.opens_doors = message.opens_doors as boolean;
    device.open = PAGES.filter((p) => device.pages?.includes(p.id) ?? FIRST[device.way].includes(p.name)).map((p) => p.id);
  }
  if (type.endsWith("who_pin_set")) pin = message.pin !== null;
  return structuredClone({ may_set: true, pin, devices: [...devices.values()] });
}
