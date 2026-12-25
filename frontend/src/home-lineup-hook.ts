// The panel's way to Home's lineup element (`home-lineup.ts`), kept out of
// `panel.ts` so the library store and its pictures stay out of the panel's
// first download: the one `import()` that loads it, and a line until it
// has.

import type { DevicePlatform } from "./device-platform.js";
import { html, type TemplateResult } from "lit";
import type { HassLike } from "./ha-api.js";
import type { LibraryKind } from "./library/client.js";
import type { LineupLook } from "./home-lineup-look.js";
import type { IconProvider } from "./renderer.js";
import type { PhoneMoves } from "./watch-settings.js";

let loading: Promise<void> | undefined;
let loadFailed = false;

function loadLineup(): Promise<void> {
  loading ??= import("./home-lineup.js").then(
    () => undefined,
    (err: unknown) => {
      loadFailed = true;
      throw err;
    },
  );
  return loading;
}

export interface HomeLineupInput {
  hass: HassLike;
  ownerId: string;
  /** The device's name, for what a move or a remove says. */
  deviceName: string;
  kind: "watch" | "iphone";
  /** What the device runs, for its noun. Absent: the kind's Apple one. */
  platform?: DevicePlatform;
  /** The device is an iPad. */
  pad?: boolean;
  /** The app version the device reported, which decides whether its page
   * pictures draw One Look. */
  appVersion?: string | null;
  phones: boolean;
  /** The watch's iPhone may still move its setup here: an empty kind says
   * it waits for that iPhone. */
  waitsForIphone: boolean;
  /** What the wait lines know of that iPhone (`phoneMovesOf`). */
  phoneMoves: PhoneMoves | undefined;
  /** The watch's own setup may still come here (`waitsForWatchSeed`). */
  seedWaits: boolean;
  /** Its seed may still be landing, so an empty kind makes no flat claim about
   * the watch (`seedMayLand`). */
  seedMayLand: boolean;
  /** A first record on this watch asks first (`firstSaveAskText`). */
  asksFirst: boolean;
  icons: IconProvider;
  iconsTick: number;
  onEdit: (kind: LibraryKind, id: string) => void;
  onChange: (kind: LibraryKind) => void;
  /** New page and New status page (`LineupDraw.onNew`). */
  onNew?: (kind: "pages" | "status_pages") => void;
  /** Only this kind's group (`WaHomeLineup.only`). */
  only?: LibraryKind;
  initialGroup?: string;
  /** Only these kinds' groups (`WaHomeLineup.kinds`). */
  kinds?: readonly LibraryKind[];
  /** How each group is drawn (`WaHomeLineup.look`). */
  look?: LineupLook;
  /** Called once the chunk has loaded or failed, to draw again. */
  onLoaded: () => void;
}

export function renderHomeLineup(input: HomeLineupInput): TemplateResult {
  const ready = customElements.get("wa-home-lineup") !== undefined;
  if (!ready && !loadFailed) void loadLineup().then(input.onLoaded, input.onLoaded);
  if (!ready) return html`<p class="hl-empty">${loadFailed ? "This part of the page did not load. Reload the page to try again." : "Loading…"}</p>`;
  return html`<wa-home-lineup .hass=${input.hass} .ownerId=${input.ownerId} .deviceName=${input.deviceName} .kind=${input.kind} .platform=${input.platform} .pad=${input.pad === true} .phones=${input.phones}
    .waitsForIphone=${input.waitsForIphone} .phoneMoves=${input.phoneMoves} .seedWaits=${input.seedWaits} .seedMayLand=${input.seedMayLand} .asksFirst=${input.asksFirst} .appVersion=${input.appVersion} .icons=${input.icons} .iconsTick=${input.iconsTick} .onEdit=${input.onEdit} .onChange=${input.onChange} .onNew=${input.onNew} .only=${input.only} .kinds=${input.kinds} .look=${input.look} .initialGroup=${input.initialGroup}></wa-home-lineup>`;
}
