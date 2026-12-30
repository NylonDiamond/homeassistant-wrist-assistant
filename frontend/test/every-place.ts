// Add a tile shows one place at a time: a room, a kind, or a group of the
// special tiles. A test that looks for one tile walks there first.
import { ADD_VIEW_KEY, type AddTileView } from "../src/watch-pages/add-tile-visit.js";

type Tab = "rooms" | "kinds" | "other";

/** A template and what its guards hold, flattened to its markup. */
export function placeText(v: unknown): string {
  if (Array.isArray(v)) return v.map(placeText).join("");
  if (v === null || v === undefined || typeof v === "symbol" || typeof v === "function") return "";
  if (typeof v === "object") {
    if ("strings" in v && "values" in v) {
      const { strings, values } = v as { strings: readonly string[]; values: readonly unknown[] };
      return strings.map((s, i) => s + (i < values.length ? placeText(values[i]) : "")).join("");
    }
    if ("_$litDirective$" in v) {
      const draw = (v as unknown as { values: readonly unknown[] }).values[1];
      return typeof draw === "function" ? placeText((draw as () => unknown)()) : "";
    }
    return "";
  }
  return String(v);
}

const viewOf = (uiState: ReadonlyMap<string, unknown>) => uiState.get(ADD_VIEW_KEY) as AddTileView;
const places = (text: string) => [...text.matchAll(/data-place=(.*?) aria-current/g)].map((m) => m[1]!);

/** What each place shows, one after the other. The view is left where `until`
 * said yes, or where it was. */
export function walkPlaces(uiState: ReadonlyMap<string, unknown>, draw: () => unknown, until: (text: string) => boolean = () => false, tabs: readonly Tab[] = ["other", "rooms", "kinds"]): string | undefined {
  const first = placeText(draw());
  const view = viewOf(uiState);
  if (view === undefined || until(first)) return first;
  const was = { tab: view.tab, place: view.place, chip: view.chip, inside: view.inside };
  const seen: string[] = [];
  for (const tab of tabs) {
    Object.assign(view, { tab, place: undefined, chip: undefined });
    for (const place of places(placeText(draw()))) {
      for (const chip of tab === "rooms" ? [undefined, "Everything"] : [undefined]) {
        Object.assign(view, { tab, place, chip, inside: true });
        const text = placeText(draw());
        if (until(text)) return text;
        seen.push(text);
      }
    }
  }
  Object.assign(view, was);
  return until === undefined || seen.length === 0 ? undefined : seen.join("\n");
}

/** The view at the first place that shows `marker`; it throws where none does. */
export function goToPlace(uiState: ReadonlyMap<string, unknown>, draw: () => unknown, marker: string | RegExp, tabs?: readonly Tab[]): string {
  const has = (text: string) => (typeof marker === "string" ? text.includes(marker) : marker.test(text));
  const text = walkPlaces(uiState, draw, has, tabs);
  if (text === undefined || !has(text)) throw new Error(`no place in Add a tile shows ${String(marker)}`);
  return text;
}

/** All that Add a tile offers, place by place, as text. */
export const everyPlace = (uiState: ReadonlyMap<string, unknown>, draw: () => unknown, tabs?: readonly Tab[]): string => walkPlaces(uiState, draw, () => false, tabs) ?? "";
