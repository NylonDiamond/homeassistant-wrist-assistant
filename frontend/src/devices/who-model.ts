// Who uses an iPhone or a watch: Everyone, Guest or Kids, with nothing drawn
// (`custom_components/wrist_assistant/who.py`). An administrator sets it on the
// device's page (`who.ts`). Home Assistant keeps the rules and says which pages
// are open, so they are not worked out here again.

import type { HassLike } from "../ha-api.js";

export type Way = "everyone" | "guest" | "kids";

export const WAYS: readonly { way: Way; name: string }[] = [
  { way: "everyone", name: "Everyone" },
  { way: "guest", name: "Guest" },
  { way: "kids", name: "Kids" },
];

/** One device, as `who_get` has it. */
export interface WhoDevice {
  id: string;
  name: string;
  kind: "iphone" | "watch";
  way: Way;
  /** The pages somebody picked; null until then. */
  pages: string[] | null;
  /** The pages that are open now. */
  open: string[];
  opens_doors: boolean;
  choices: { id: string; name: string; hidden: boolean }[];
  /** Its app knows ways. One that does not still shows every page. */
  knows: boolean;
}

export interface WhoReply {
  may_set: boolean;
  /** The home has a PIN. */
  pin: boolean;
  devices: WhoDevice[];
}

/** `for_way`: the way that pages or doors were picked for. Home Assistant refuses
 * them when somebody set another one meanwhile. */
export type WhoChange = { way?: Way; pages?: string[]; opens_doors?: boolean; for_way?: Way };

let known = false;

/** Note what an owners reply says. Called with each of them. */
export function noteWho(capabilities: readonly string[] | undefined): void {
  known = capabilities?.includes("who") === true;
}

/** Whether this person may set who uses a device here. */
export function maySetWho(hass: HassLike | undefined): boolean {
  return known && hass?.user?.is_admin === true;
}

export const fetchWho = (hass: HassLike): Promise<WhoReply> => hass.connection.sendMessagePromise<WhoReply>({ type: "wrist_assistant/who_get" });

export const setWho = (hass: HassLike, deviceId: string, change: WhoChange): Promise<WhoReply> =>
  hass.connection.sendMessagePromise<WhoReply>({ type: "wrist_assistant/who_set", device_id: deviceId, ...change });

export const setWhoPin = (hass: HassLike, pin: string | null): Promise<WhoReply> =>
  hass.connection.sendMessagePromise<WhoReply>({ type: "wrist_assistant/who_pin_set", pin });

/** The picked pages after one was ticked or not. Undefined when it is the last
 * one in the bar, which stays. A picked page that is gone stays picked: it may
 * come back. */
export function pagesAfter(device: WhoDevice, pageId: string): string[] | undefined {
  const picked = device.pages ?? device.open;
  if (!device.open.includes(pageId)) return [...new Set([...picked, ...device.open, pageId])];
  const inBar = device.choices.filter((c) => !c.hidden && device.open.includes(c.id));
  if (inBar.length === 1 && inBar[0]!.id === pageId) return undefined;
  const gone = picked.filter((id) => !device.choices.some((c) => c.id === id));
  return [...device.open.filter((id) => id !== pageId), ...gone];
}

/** `device` as it will be, until Home Assistant has answered. */
export function withChange(device: WhoDevice, { for_way: _, ...change }: WhoChange): WhoDevice {
  return { ...device, ...change, ...(change.pages === undefined ? {} : { open: change.pages.filter((id) => device.choices.some((c) => c.id === id)) }) };
}

export function isPin(text: string): boolean {
  return /^[0-9]{4,6}$/.test(text);
}

/** What stands in the way of a new PIN, if anything. */
export function pinProblem(pin: string, again: string): string | undefined {
  if (!isPin(pin)) return "4 to 6 digits.";
  return pin === again ? undefined : "Those are not the same.";
}
