// `pages-harness.html?panel`: the whole panel on the page editor's home, for a
// look at the tabs, the devices and their settings beside the pages. `?ipad`
// gives the home its iPad, and `?panel=/pages` opens on that address of the
// panel (`#` on its own stays the harness's dark switch).
//
// The page harness's own server answers what it knows; the few commands only
// the whole panel sends are answered here, as for a home with no complication.

import "../src/panel.js";
import type { HassLike } from "../src/ha-api.js";
import type { Json } from "./harness-library.js";

const D = "wrist_assistant/complications";

/** What only the panel asks. Undefined leaves the command to the harness. */
function panelAnswer(message: Json): unknown {
  switch (message.type) {
    case `${D}/list`:
      return {
        owner_watch_id: message.owner_watch_id, token: 0, max_schema_version: 99, presets: [], occupied: [], applied_token: 0, pending_changes: 0,
        polling: true, last_poll_seconds: 5, push_available: true, last_push_seconds: null, pages: [], records: [], previews: {},
      };
    case `${D}/watch_status`:
      return { polling: true, last_poll_seconds: 5, push_available: true, last_push_seconds: null };
    case `${D}/parts_list`:
      return { parts: [] };
    case "wrist_assistant/watch_config/summary":
      return { owners: {} };
    // A phone or a watch at the pairing card: `PAD234` is an iPad's code.
    case "wrist_assistant/pair/lookup":
      return message.code === "PAD234"
        ? { found: true, watch_id: "new-pad", kind: "iphone", platform: "ios", form: "ipad", device_name: "Kitchen iPad", app_version: "3.4.0", app_build: "1", expires_in: 480, remote: "192.168.1.40", age_seconds: 9, already_paired: false, paired_by_other_user: false }
        : { found: false };
    default:
      return undefined;
  }
}

const wrapped = new WeakMap<object, HassLike["connection"]>();

/** `hass` with the panel's own commands answered too, over one connection. */
export function forPanel(hass: HassLike): HassLike {
  const from = hass.connection;
  let connection = wrapped.get(from);
  if (connection === undefined) {
    connection = {
      ...from,
      subscribeMessage: from.subscribeMessage?.bind(from),
      async sendMessagePromise<T>(message: Json): Promise<T> {
        const own = panelAnswer(message);
        return own === undefined ? from.sendMessagePromise<T>(message) : own as T;
      },
    } as HassLike["connection"];
    wrapped.set(from, connection);
  }
  return { ...hass, connection };
}

/** The panel on `hass`, with the address it opens on. */
export function mountPanel(frame: HTMLElement, hass: () => HassLike, path: string): HTMLElement & { hass: HassLike | undefined; narrow: boolean } {
  const panel = document.createElement("wrist-assistant-panel") as HTMLElement & { hass: HassLike | undefined; narrow: boolean };
  let shown = path;
  panel.hass = hass();
  panel.narrow = window.innerWidth < 870;
  const prefix = location.pathname;
  const go = () => { (panel as unknown as { route: unknown }).route = { prefix, path: shown }; };
  go();
  // The panel writes its address after the page's own; read back what follows it.
  window.addEventListener("location-changed", () => {
    shown = location.pathname.startsWith(prefix) ? location.pathname.slice(prefix.length) : location.pathname;
    go();
  });
  frame.append(panel);
  return panel;
}
