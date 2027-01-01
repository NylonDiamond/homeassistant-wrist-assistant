// The panel's way into the Library's left side (`library-nav.ts`) and into
// what the search finds there (`find-items.ts`): the `import()`s that load
// them, kept out of the panel's first download.

import { html, type TemplateResult } from "lit";
import type { HassLike } from "../ha-api.js";
import type { LibrarySection } from "./library-nav.js";

export type { LibrarySection } from "./library-nav.js";

export interface LibraryNavInput {
  hass: HassLike;
  current: LibrarySection;
  /** How many complications the search leaves. */
  complications: number;
  text: string;
  nameOf: (ownerId: string) => string | undefined;
  unsaved: ReadonlySet<string>;
  hrefOf: (path: string) => string;
  onGo: (section: LibrarySection, path: string) => void;
}

let loading: Promise<unknown> | undefined;

/** The left side. Empty, at its own width, until its code is in. */
export function renderLibraryNav(input: LibraryNavInput): TemplateResult {
  loading ??= import("./library-nav.js").catch(() => undefined);
  return html`<wa-library-nav .hass=${input.hass} .current=${input.current} .complications=${input.complications} .text=${input.text} .nameOf=${input.nameOf}
    .unsaved=${input.unsaved} .hrefOf=${input.hrefOf} .onGo=${input.onGo}></wa-library-nav>`;
}

type FindItems = typeof import("./find-items.js");
let finder: FindItems | undefined;
let finding: Promise<void> | undefined;

/** The library's search once it is loaded. The first ask loads it and then
 * calls `onReady`, as does every later change of the library. */
export function libraryFinder(hass: HassLike, onReady: () => void): FindItems | undefined {
  finding ??= import("./find-items.js").then((m) => {
    finder = m;
    m.followLibrary(hass, onReady);
    onReady();
  }, () => undefined);
  return finder;
}
