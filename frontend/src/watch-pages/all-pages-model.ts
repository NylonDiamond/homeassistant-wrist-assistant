// The Pages tab and the Status pages tab: every page, or every status page,
// of the library, one card each, with a tick per device on the card.
//
// The library holds each page and status page once, and each device picks
// from it (`library/model.ts`, read from one `library/summary`). So a card
// is a library item, and its ticks are the devices that pick it: nothing is
// folded from the devices' records.
//
// This module is the pure part both tabs draw from: the words, the search,
// and which device a row opens on. The element is
// `all-pages.ts`, told by its `kind` which of the two it lists.
// Plan: app repo docs/one_library_plan_2026-10.md, step 2.

import type { DeviceKind, LibraryListKind } from "../library/client.js";
import { type Library, type LibraryItem, type LibraryPick, itemFitsKind, libraryItems, sameId } from "../library/model.js";
import { ALL_PAGE_KINDS, atStart, holdsKind, ownPageKind } from "../page-kind.js";
import { type LinkDevice, joinWords, kindWord } from "./devices.js";
import { generalCopy } from "../device-platform.js";

/** What a card is: a page, or a status page. */
export type CardKind = LibraryListKind;

/** "page" or "status page", as the tab's lines name a card of `kind`. */
export function cardNoun(kind: CardKind, n = 1): string {
  const one = kind === "status_pages" ? "status page" : "page";
  return n === 1 ? one : `${one}s`;
}

/** "a page" or "a status page". */
export function aCard(kind: CardKind): string {
  return kind === "status_pages" ? "a status page" : "a page";
}

/** The tab's title: Pages, or Status pages. */
export function cardsTitle(kind: CardKind): string {
  return kind === "status_pages" ? "Status pages" : "Pages";
}

/** The All tab's block when the library holds none of the kind: how a page
 * works, for whoever may make one, or who to ask. Someone who is not an
 * administrator may still make one on a device they manage: `onDevice`
 * names the picked one. */
export function emptyLibraryText(kind: CardKind, admin: boolean, onDevice?: string): string {
  if (!admin && onDevice !== undefined) return `Make ${aCard(kind)} on ${onDevice}. You can tick your other devices on it later.`;
  if (!admin) return `Pick your own watch or ${generalCopy("iPhone", "phone")} to make its first ${cardNoun(kind)}, or ask a Home Assistant administrator to make one.`;
  return `Make ${aCard(kind)} once, then tick each watch or ${generalCopy("iPhone", "phone")} that should show it.`;
}

/** The line under the list while picking several. */
export function footText(kind: CardKind): string {
  return `Click ${cardNoun(kind, 2)} to pick them. Shift+click picks every ${cardNoun(kind)} between two.`;
}

/** The line under a card's name: "11 tiles", "Smart page", "1 row · starter". */
export function cardDetail(entry: LibraryItem): string {
  return entry.starter ? `${entry.detail} · starter` : entry.detail;
}

/** Whether a name matches the search, in any case. An empty search
 * matches everything. */
export function matchesSearch(name: string, search: string): boolean {
  const words = search.trim().toLowerCase();
  return words === "" || name.toLowerCase().includes(words);
}

/** The rows the board shows: the library's items of the kind, in its
 * order, under the search. Pages are those for `deviceKind`, when it is given. */
export function shownItems(library: Library, kind: CardKind, search = "", deviceKind?: DeviceKind): LibraryItem[] {
  return libraryItems(library, kind).filter((e) => itemFitsKind(e, deviceKind) && matchesSearch(e.name, search));
}

// ── iPhone or Watch ──────────────────────────────────────────────────────

/** The kinds of page the Pages tab has something to show for: a device, or a
 * page. None for a library whose pages have no kind yet (an integration older
 * than pages for one kind), which is one list as it was. */
export function pageKindsHere(library: Library, devices: readonly LinkDevice[]): DeviceKind[] {
  if (library.pages.length > 0 && library.pages.every((p) => p.deviceKind === undefined)) return [];
  return ALL_PAGE_KINDS.filter((kind) => devices.some((d) => holdsKind(d, kind)) || library.pages.some((p) => p.deviceKind === kind));
}

/** The kind of page on screen: the focused device's (an iPad's own, though its
 * list has its iPhone pages too), else the one picked last, else the first that
 * has a page. Undefined for one list of them all. */
export function pageKindShown(library: Library, devices: readonly LinkDevice[], picked: DeviceKind | undefined, focused?: LinkDevice): DeviceKind | undefined {
  const here = pageKindsHere(library, devices);
  if (here.length === 0) return undefined;
  if (focused !== undefined && here.includes(ownPageKind(focused))) return ownPageKind(focused);
  if (picked !== undefined && here.includes(picked)) return picked;
  return here.find((kind) => library.pages.some((p) => p.deviceKind === kind)) ?? here[0];
}

/** "iPhone", "iPad" or "Watch", on the switch. */
export function pageKindTitle(kind: DeviceKind, devices: readonly LinkDevice[]): string {
  return atStart(kindWord(kind, devices));
}

/** Whether the home had pages for both kinds that were made into two: only
 * those have one page id in both. */
export function hasSplitPages(library: Library): boolean {
  const watch = new Set(library.pages.filter((p) => p.deviceKind === "watch").map((p) => p.pageId.toUpperCase()));
  return library.pages.some((p) => p.deviceKind === "iphone" && watch.has(p.pageId.toUpperCase()));
}

/** What the tab says once, over the list, in a home whose pages were split. */
export function splitPagesText(devices: readonly LinkDevice[]): string {
  const word = pageKindTitle("iphone", devices);
  return `${word} and watch pages are now separate. Nothing changed on your devices.`;
}

/** The kind with no page yet: how to get one. `others` are the other kinds of
 * which the home has pages, to copy one of. */
export function noPagesOfKindText(kind: DeviceKind, devices: readonly LinkDevice[], others: readonly DeviceKind[]): string {
  const word = kindWord(kind, devices);
  const copy = others.length === 0 ? "" : `, or copy one of your ${kindWord(others[0]!, devices)} pages`;
  return `No ${word} page yet. Make one with New page${copy}.`;
}

/** A device's picks in the order a drag asked for while its save is out:
 * `order` first (those still picked), then any pick it does not name. */
export function inOrder(picks: readonly LibraryPick[], order: readonly string[] | undefined): LibraryPick[] {
  if (order === undefined) return [...picks];
  const placed = order.flatMap((id) => picks.filter((p) => sameId(p.id, id)));
  return [...placed, ...picks.filter((p) => !placed.includes(p))];
}

/** `order` with `id` moved before `before` (null: to the end). */
export function movedOrder(order: readonly string[], id: string, before: string | null): string[] {
  const rest = order.filter((o) => !sameId(o, id));
  const at = before === null ? -1 : rest.findIndex((o) => sameId(o, before));
  const held = order.find((o) => sameId(o, id)) ?? id;
  if (at < 0) return [...rest, held];
  return [...rest.slice(0, at), held, ...rest.slice(at)];
}

/** The device a card's picture is drawn for: the first watch that has the
 * item, else the first device that has it. Undefined for an item no listed
 * device has. */
export function openDevice(entry: { owners: readonly string[] }, devices: readonly LinkDevice[]): LinkDevice | undefined {
  const holders = devices.filter((d) => entry.owners.some((o) => sameId(o, d.ownerId)));
  return holders.find((d) => d.kind === "watch") ?? holders[0];
}

/** The kind of device a page is for, over its icon on a card. */
export function forKindText(kind: DeviceKind): string {
  return kind === "watch" ? "A page for the watch" : kind === "ipad" ? "A page that fills the iPad" : `A page for the ${generalCopy("iPhone", "phone")}`;
}

/** Why a device of the other kind has no box for a page. */
export function otherKindText(name: string, kind: DeviceKind): string {
  return kind === "watch" ? `${name} is for the watch` : kind === "ipad" ? `${name} is for the iPad` : `${name} is for the ${generalCopy("iPhone", "phone")}`;
}

/** The title of a card or a row: a click opens it in the one editor, the
 * library's (`library/item-mode.ts`), whichever devices have it. */
export function libraryEditTitle(name: string): string {
  return `Edit ${name}`;
}

/** 1st, 2nd, 3rd, 4th... 11th, 21st. */
export function ordinalText(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th"}`;
}

/** Where a thing is, under a Compact row's big picture: "3rd on Apple Watch,
 * also on iPhone 15 Pro JESSE", or with no device focused "On Apple Watch and
 * Sim". Three names at most, then how many more. */
export function peekWhereText(entry: Pick<LibraryItem, "owners">, devices: readonly LinkDevice[], focus?: { device: LinkDevice; at: number }): string {
  const names = (list: readonly LinkDevice[]): string => list.length <= 3 ? joinWords(list.map((d) => d.name)) : `${list.slice(0, 2).map((d) => d.name).join(", ")} and ${list.length - 2} more`;
  const on = devices.filter((d) => entry.owners.some((o) => sameId(o, d.ownerId)));
  if (focus !== undefined) {
    const lead = `${ordinalText(focus.at + 1)} on ${focus.device.name}`;
    const others = on.filter((d) => !sameId(d.ownerId, focus.device.ownerId));
    return others.length === 0 ? lead : `${lead}, also on ${names(others)}`;
  }
  return on.length === 0 ? "On no device yet" : `On ${names(on)}`;
}

/** What the board says with no row to show. */
export function emptyText(devices: readonly LinkDevice[], search: string, cardKind: CardKind = "pages"): string {
  if (devices.length === 0) return `No watch or ${generalCopy("iPhone", "phone")} has connected yet. Pair one on the Devices tab.`;
  if (search.trim() !== "") return `No ${cardNoun(cardKind)} has that name.`;
  return cardKind === "status_pages"
    ? "Your home has no status pages yet. Use New status page to make one."
    : "Your home has no pages yet. Use New page to make one.";
}
