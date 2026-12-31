// A page that names a design this panel does not know, as one an older or a
// newer version made: it opens, and an ordinary tile stands in its place.

import { describe, expect, it } from "vitest";
import type { HassEntityState } from "../src/ha-api.js";
import { DEFAULT_PHONE, phonePagesLayout, phonePagesScreen } from "../src/phone-frame.js";
import { liveFace } from "../src/watch-pages/live-tiles.js";
import type { WatchPage } from "../src/watch-pages/model.js";
import { renderWatchPagePreview } from "../src/watch-pages/preview.js";

/** A template as text, its values in place. */
function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((part, i) => part + text(values?.[i])).join("");
}

const states = {
  "binary_sensor.hall_gas": { entity_id: "binary_sensor.hall_gas", state: "off", attributes: { friendly_name: "Hall Gas", device_class: "gas" } },
  "light.desk": { entity_id: "light.desk", state: "on", attributes: { friendly_name: "Desk", supported_color_modes: ["brightness"], brightness: 128 } },
} as unknown as Record<string, HassEntityState>;
const at = (gridRow: number) => ({ gridCol: 0, gridRow, colSpan: 12, rowSpan: 6, tileControl: "live" });
const page = {
  id: "P", name: "Home",
  items: [
    { id: "A", entityId: "binary_sensor.hall_gas", ...at(0), live: { face: "canary" } },
    { id: "B", entityId: "live.B", customLabel: "The time", ...at(6), live: { face: "wordclock" } },
    { id: "C", entityId: "light.desk", ...at(12), live: { face: "light" } },
  ],
} as unknown as WatchPage;

describe("a design nobody knows", () => {
  const layout = phonePagesLayout(DEFAULT_PHONE);
  for (const [name, more] of [["a watch", { screen: { width: 208, height: 248 } }], ["an iPhone", { phone: layout, screen: phonePagesScreen(layout) }]] as const) {
    it(`is an ordinary tile on ${name}`, () => {
      expect([liveFace("canary"), liveFace("wordclock")]).toEqual([undefined, undefined]);
      const drawn = text(renderWatchPagePreview({ page, pages: [page], states, ...more } as unknown as Parameters<typeof renderWatchPagePreview>[0]));
      // The one it knows is the only live one.
      expect(drawn.match(/data-live=\w*/g)).toEqual(["data-live=light"]);
      expect(drawn).toContain(">Hall Gas</span>");
      expect(drawn).toContain(">The time</span>");
      expect(drawn).not.toContain("Favorites");
      expect(drawn.match(/class="ol-name"/g)).toHaveLength(2);
    });
  }
});
