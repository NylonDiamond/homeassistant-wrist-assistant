// A local page for the Home map editor alone, over a made-up home, without
// Home Assistant. Saves land in the page's own memory and are checked as the
// panel checks them; `window.__map` is there for a script to drive it.
//
//   map-harness.html             ten furnished rooms
//   map-harness.html?kinds       every kind of thing, one of each
//   ?style=oak                   the home starts in that home style
//   ?dark                        the panel's dark skin
//   ?off                         every light off
//   ?quality=high                or low, whatever this Mac is
import type { HassLike } from "../src/ha-api.js";
import "../src/home-map/home-map-editor.js";
import { type HomeMapDocument, checkHomeMap } from "../src/home-map/model.js";
import { HOME_MAP_QUALITY_KEY } from "../src/home-map/quality.js";
import { kindsHome, sampleHome, sampleStates } from "./map-home.js";

const query = new URLSearchParams(location.search);
let doc: HomeMapDocument = query.has("kinds") ? kindsHome() : sampleHome();
const style = query.get("style");
if (style !== null) doc = { v: 1, decor: { style: style as "oak" }, floors: doc.floors };
let rev = 1;
const quality = query.get("quality");
try {
  if (quality === null) localStorage.removeItem(HOME_MAP_QUALITY_KEY);
  else localStorage.setItem(HOME_MAP_QUALITY_KEY, quality);
} catch {
  // No storage: Auto.
}

const heard = new Set<(message: unknown) => void>();
async function answer(message: Record<string, unknown>): Promise<unknown> {
  switch (message.type) {
    case "wrist_assistant/home_map/get":
      return message.rev === rev ? { not_modified: true } : { doc: structuredClone(doc), rev };
    case "wrist_assistant/home_map/save": {
      const check = checkHomeMap(message.doc);
      if (!check.ok) throw { code: check.code, message: check.message };
      doc = structuredClone(message.doc) as HomeMapDocument;
      rev += 1;
      for (const each of heard) each({ rev });
      return { rev };
    }
    case "wrist_assistant/home_map/scans":
      return { scans: {}, rev };
    default:
      throw { code: "unknown_command", message: `Unknown command ${String(message.type)}` };
  }
}

const hass = {
  connection: {
    sendMessagePromise: (message: Record<string, unknown>) => answer(message),
    subscribeMessage: async (callback: (message: unknown) => void, message: Record<string, unknown>) => {
      if (message.type !== "wrist_assistant/home_map/subscribe") return async () => undefined;
      heard.add(callback);
      callback({ rev });
      return async () => { heard.delete(callback); };
    },
  },
  states: sampleStates(!query.has("off")),
  user: { id: "harness-user", name: "Harness admin", is_admin: true },
  language: "en",
  themes: { darkMode: query.has("dark") },
} as unknown as HassLike;

document.body.classList.toggle("dark", query.has("dark"));
const editor = document.createElement("wa-home-map-editor") as HTMLElement & { hass: HassLike; narrow: boolean; capable: boolean; bundleUrl: string };
editor.hass = hass;
editor.narrow = innerWidth < 870;
editor.capable = true;
editor.bundleUrl = new URL("dist/map-harness.js", location.href).href;
document.getElementById("frame")!.append(editor);
addEventListener("resize", () => { editor.narrow = innerWidth < 870; });
(window as unknown as { __map: unknown }).__map = { editor, doc: () => doc, setStates: (lit: boolean) => { editor.hass = { ...hass, states: sampleStates(lit) }; } };
