// The panel's way into the Devices tab, kept out of `panel.ts`: the one
// `import()` that loads its element (`devices-view.ts`), what stands in until
// it is there, and the settings drawn into it. Only this file is in the
// panel's first download.

import { css, html, nothing, type TemplateResult } from "lit";
import type { HassLike, OwnerSummary } from "../ha-api.js";
import type { IconProvider } from "../renderer.js";
import type { CompLine, DevicesActs } from "./devices-view.js";
import type { FrontPerson, FrontPlace } from "./model.js";

let loading: Promise<void> | undefined;
let loadFailed = false;

/** Load the element's chunk once. A failure is remembered: only a reload
 * fetches chunk names that moved. */
function loadDevices(): Promise<void> {
  loading ??= import("./devices-view.js").then(
    () => undefined,
    (err: unknown) => {
      loadFailed = true;
      throw err;
    },
  );
  return loading;
}

export interface DevicesViewInput {
  hass: HassLike;
  people: readonly FrontPerson[];
  owners: readonly OwnerSummary[];
  /** The home keeps phone pages. */
  phones: boolean;
  /** What the address names. */
  place: FrontPlace;
  icons: IconProvider;
  iconsTick: number;
  comps: (ownerId: string) => readonly CompLine[];
  behaviorOf: (ownerId: string) => Readonly<Record<string, unknown>> | undefined;
  acts: DevicesActs;
  /** The device's page gives way to its notes: it is being removed, or its
   * user is gone. */
  stopped: boolean;
  /** Who sees which devices, for a person who does not see them all. */
  scope?: string;
  /** Escape on a device's page, before it goes back to every device. */
  onEscape: (e: Event) => void;
  settings: TemplateResult | typeof nothing;
  notes: TemplateResult | typeof nothing;
  onLoaded: () => void;
}

/** The tab's body. Until the chunk is in, a line stands in. */
export function renderDevicesView(input: DevicesViewInput): TemplateResult {
  const ready = customElements.get("wa-devices") !== undefined;
  if (!ready && !loadFailed) void loadDevices().then(input.onLoaded, input.onLoaded);
  if (!ready) return html`<div class="dv-loading">${loadFailed ? "Your devices did not load. Reload the page to try again." : "Loading…"}</div>`;
  return html`<wa-devices .people=${input.people} .owners=${input.owners} .phones=${input.phones} .place=${input.place} .icons=${input.icons} .iconsTick=${input.iconsTick}
    .comps=${input.comps} .behaviorOf=${input.behaviorOf} .acts=${input.acts} .stopped=${input.stopped} .scope=${input.scope} .hass=${input.hass} @wa-devices-escape=${input.onEscape}>
    <div slot="settings" class="dvs">${input.settings}</div><div slot="notes" class="dvn">${input.notes}</div></wa-devices>`;
}

/** The stand-in line's look, added to the panel's sheet. */
export const devicesHookStyles = css`
  .dv-loading { flex: 1 1 auto; padding: 24px 40px; color: var(--wa-muted); }
`;
