// What the top bar's search finds in the library: pages by name, then status
// pages and menus. Loaded with the first search, so none of it is in the
// panel's first download.

import type { HassLike } from "../ha-api.js";
import { joinWords } from "../watch-pages/devices.js";
import { type LibraryItem, libraryItems, libraryMenus, sameId } from "./model.js";
import { libraryStore } from "./store.js";

/** One page, status page or menu a word found. */
export interface FoundItem {
  kind: "pages" | "status_pages" | "menus";
  id: string;
  name: string;
  /** The devices it is on, or what it is. */
  detail: string;
  /** The device whose page shows it: the one on screen when it has it. */
  owner?: string;
}

/** Hear the library's changes from now on. */
export function followLibrary(hass: HassLike, onChange: () => void): void {
  libraryStore(hass).listen(onChange);
}

/** "iPhone 15 and Watch", "iPhone 15, Watch and 2 more". */
function onText(owners: readonly string[], nameOf: (ownerId: string) => string | undefined): string {
  const names = owners.map(nameOf).filter((n): n is string => n !== undefined);
  if (names.length === 0) return "Not on a device";
  return names.length <= 2 ? joinWords(names) : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}

export function findItems(hass: HassLike, text: string, here: string | undefined, nameOf: (ownerId: string) => string | undefined): FoundItem[] {
  const library = libraryStore(hass).library;
  if (library === undefined) return [];
  const hit = (x: { name: string }) => x.name.toLocaleLowerCase().includes(text);
  const seenOn = (x: { owners: readonly string[] }) => x.owners.find((o) => sameId(o, here)) ?? x.owners.find((o) => nameOf(o) !== undefined);
  const found = (kind: FoundItem["kind"], x: Pick<LibraryItem, "id" | "name" | "owners">): FoundItem => {
    const owner = seenOn(x);
    return { kind, id: x.id, name: x.name, detail: onText(x.owners, nameOf), ...(owner === undefined ? {} : { owner }) };
  };
  return [
    ...libraryItems(library, "pages").filter(hit).slice(0, 6).map((x) => found("pages", x)),
    ...[
      ...libraryItems(library, "status_pages").filter(hit).map((x) => found("status_pages", x)),
      ...libraryMenus(library).filter(hit).map((x) => found("menus", x)),
    ].slice(0, 4),
  ];
}
