// The Watch settings page's side panel: the groups it lists, the cards each
// group shows, and the search that looks through every group at once. The
// page shows one group at a time, so a person new to the app meets a short
// list of settings instead of all of them. Every setting the app still uses
// is in one group, and the search finds any of them.
//
// A card is one catalog section (`watch-settings-catalog.json`), one of the
// notification style's sections, or the This watch or client certificate
// card. Pairing another device is Home's, not a device's page.
// The view draws the cards; this file only says which go where, so the tests
// can check that every card is in exactly one group without a DOM.

import { SECTION_COLOR } from "./kinds.js";
import type { UiIconName } from "./ui-icons.js";

/** The page's cards, by the id each one draws under (`data-sec="ws-<id>"`). */
export type SettingsCardId =
  | "connection" | "gestures" | "motion" | "navigation" | "controls" | "camera" | "wall"
  | "notifications" | "sounds"
  | "device" | "cert";

export interface SettingsGroup {
  id: string;
  title: string;
  /** One plain line under the group's name, over its cards. */
  blurb: string;
  /** The same line on an iPhone or a phone, where the watch's words name
   * gestures or a wrist it does not have. */
  phoneBlurb?: string;
  /** A few words for the group's row in a device's column, under its name:
   * what is in it, so the row can be told from its neighbours at a glance. */
  sub: string;
  /** The same on an iPhone or a phone, where the watch's words name a
   * gesture it does not have. */
  phoneSub?: string;
  /** An iPhone has the group too. The notification style is the watch's
   * only, so Notifications and Sounds are not. */
  phone: boolean;
  /** Only an iPad has the group. */
  pad?: true;
  icon: UiIconName;
  color: string;
  cards: readonly SettingsCardId[];
}

/** The side panel's groups, in its order. */
export const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  { id: "gestures", title: "Gestures", blurb: "What happens when you pinch, tap, pull, hold or twist.", phoneBlurb: "What a pull down, a hold and the quick menu gesture do.", sub: "Pinch, tap, pull, hold and twist", phoneSub: "Pull down, hold and the quick menu", phone: true, icon: "tap", color: SECTION_COLOR.tap, cards: ["gestures", "motion"] },
  { id: "pages", title: "Moving between pages", blurb: "How you swipe between pages, and what each page shows at its top and foot.", sub: "Page dots, names and swipes", phone: true, icon: "pages", color: SECTION_COLOR.numbers, cards: ["navigation"] },
  { id: "controls", title: "Lights, locks and sliders", blurb: "How lights, locks and sliders look and respond.", sub: "How they look and respond", phone: true, icon: "radial", color: "var(--wa-hue-blue)", cards: ["controls"] },
  { id: "cameras", title: "Cameras", blurb: "Live video, and how often pictures update.", sub: "Live video and picture updates", phone: true, icon: "image", color: SECTION_COLOR.look, cards: ["camera"] },
  { id: "wall", title: "On the wall", blurb: "A clock when nobody uses the iPad, and the door when somebody rings.", sub: "A clock, and the door when it rings", phone: true, pad: true, icon: "clock", color: SECTION_COLOR.states, cards: ["wall"] },
  { id: "notifications", title: "Notifications", blurb: "How alerts look on your wrist, and how fast they arrive.", phoneBlurb: "How alerts look, and how fast they arrive.", sub: "How alerts look and arrive", phone: false, icon: "note", color: SECTION_COLOR.position, cards: ["notifications"] },
  { id: "sounds", title: "Sounds", blurb: "Volume, and the sound for each action.", sub: "Volume and the sound of each action", phone: false, icon: "states", color: "var(--wa-hue-blue)", cards: ["sounds"] },
  { id: "connection", title: "Connection", blurb: "How your watch reaches Home Assistant.", phoneBlurb: "How this device reaches Home Assistant.", sub: "Home network and internet addresses", phoneSub: "How it reaches Home Assistant", phone: true, icon: "globe", color: SECTION_COLOR.place, cards: ["connection"] },
  { id: "pairing", title: "Pairing and security", blurb: "When this device was paired, and a certificate for special setups.", sub: "When it was paired, and a certificate", phone: true, icon: "lock", color: SECTION_COLOR.states, cards: ["device", "cert"] },
];

/** The groups a device's column lists under "How it behaves", before Rooms,
 * Point control and Voice; the rest are under "Setup". */
export const BEHAVES_GROUPS: ReadonlySet<string> = new Set(["gestures", "pages", "controls", "cameras", "wall", "notifications", "sounds"]);

/** The groups a device of this kind may have, before its page is read. */
export function groupsOfKind(iphone: boolean, pad = false): SettingsGroup[] {
  return SETTINGS_GROUPS.filter((g) => (!iphone || g.phone) && (g.pad !== true || (iphone && pad)));
}

/** The group with this id, or the first. */
export function settingsGroup(id: string | undefined): SettingsGroup {
  return SETTINGS_GROUPS.find((g) => g.id === id) ?? SETTINGS_GROUPS[0]!;
}

/** The group a card is in. */
export function groupOfCard(card: SettingsCardId): SettingsGroup | undefined {
  return SETTINGS_GROUPS.find((g) => g.cards.includes(card));
}

/** The words of a search, lower case, without the spaces round them. Empty
 * means no search. */
export function searchTerms(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter((t) => t !== "");
}

/** Whether every term is somewhere in `words`. No terms match everything. */
export function matchesSearch(terms: readonly string[], words: readonly (string | undefined)[]): boolean {
  if (terms.length === 0) return true;
  const text = words.filter((w): w is string => w !== undefined).join(" ").toLowerCase();
  return terms.every((t) => text.includes(t));
}
