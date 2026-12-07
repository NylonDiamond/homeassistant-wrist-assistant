// The starter page a new iPhone gets, pinned for the integration's signed
// `starter_page_make` (app repo docs/magic_setup_2026-11.md, "The page").
// Home Assistant builds that page itself
// (`custom_components/wrist_assistant/starter_page.py`), so each tile must
// stay what the panel's Add tile makes (`newWatchEntityTile`, and a header
// turned to a label with the room's name, each added after the page's last
// tile by `addNewWatchTile` on a `newWatchPage`), and the entities it picks
// must follow the home map's waiting rule (`waiting.ts`). `tests/fixtures/
// starter_page/starter_page.json` holds both, written from the panel's own
// functions; this test fails when they drift from it, and
// `tests/test_starter_page.py` fails when the Python page does. Rebuild it
// with `WA_UPDATE_FIXTURES=1 npx vitest run test/starter-page-fixture.test.ts`,
// then bring `starter_page.py` in step.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { HOME_MAP_MAIN_DOMAINS, homeMapWaitKind, homeMapWaitOrder } from "../src/home-map/waiting.js";
import { newWatchPage } from "../src/watch-pages/edit.js";
import type { WatchPagesDocument } from "../src/watch-pages/model.js";
import { addNewWatchTile, newWatchEntityTile, watchEntityAddFromHass, type WatchHassView } from "../src/watch-pages/tile-new.js";
import { setWatchHeaderLabel, setWatchHeaderStyle } from "../src/watch-pages/tile-settings-model.js";

const FIXTURE = join(__dirname, "..", "..", "tests", "fixtures", "starter_page", "starter_page.json");

/** An entity as the integration's `areas_get` reads it (`home_entities`):
 * `name` is the friendly name, else the entity id. */
interface Row {
  id: string;
  name: string;
  area_id: string | null;
  entity_category: string | null;
  hidden: boolean;
  device_class: string | null;
  device_id?: string | null;
  disabled?: boolean;
}
interface Floor {
  id: string;
  name: string;
  level: number | null;
}
interface Area {
  id: string;
  name: string;
  floor_id: string | null;
}
/** One room of the page: its header's words (none for a page of one
 * section with no room) and its tiles. */
interface Section {
  label: string | null;
  rows: Row[];
}

const SWITCH_DOMAINS = ["switch", "input_boolean"];
const FIRST_PASS = 3;
const MAX_TILES = 48;
const NO_ROOM_LABEL = "Other";

const row = (id: string, name: string, area: string | null, extra: Partial<Row> = {}): Row => ({
  id,
  name,
  area_id: area,
  entity_category: null,
  hidden: false,
  device_class: null,
  ...extra,
});

const domainOf = (id: string) => id.slice(0, id.indexOf(".") < 0 ? id.length : id.indexOf("."));

/** The rule of "The page", written out over the panel's waiting rule. */
function sections(floors: Floor[], areas: Area[], entities: Row[]): Section[] {
  const usable = (e: Row) =>
    e.disabled !== true &&
    homeMapWaitKind({ entityId: e.id, name: e.name, category: e.entity_category, hidden: e.hidden }) !== undefined;
  const isMain = (e: Row) => usable(e) && HOME_MAP_MAIN_DOMAINS.includes(domainOf(e.id));
  const mains = entities.filter(isMain).length;
  const small = mains < 2;
  // A plug: a switch that is an outlet, or the one switch of a device
  // with no main device of its own.
  const deviceOf = (e: Row) => (typeof e.device_id === "string" && e.device_id !== "" ? e.device_id : undefined);
  const isPlug = (e: Row) => {
    if (!usable(e) || domainOf(e.id) !== "switch") return false;
    if (e.device_class === "outlet") return true;
    const device = deviceOf(e);
    if (device === undefined) return false;
    const same = entities.filter((o) => deviceOf(o) === device);
    return !same.some(isMain) && same.filter((o) => usable(o) && domainOf(o.id) === "switch").length === 1;
  };
  const domains = small ? [...HOME_MAP_MAIN_DOMAINS, ...SWITCH_DOMAINS] : [...HOME_MAP_MAIN_DOMAINS, "switch"];
  const takes = (e: Row) => (small ? usable(e) && domains.includes(domainOf(e.id)) : isMain(e) || isPlug(e));
  const byCode = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const floorOrder = floors
    .slice()
    .sort(
      (a, b) =>
        Number(a.level === null) - Number(b.level === null) ||
        (a.level ?? 0) - (b.level ?? 0) ||
        byCode(a.name.toLowerCase(), b.name.toLowerCase()) ||
        byCode(a.id, b.id),
    )
    .map((f) => f.id);
  const floorRank = (id: string | null) => (id !== null && floorOrder.includes(id) ? floorOrder.indexOf(id) : floorOrder.length);
  const areaOrder = areas
    .slice()
    .sort(
      (a, b) =>
        floorRank(a.floor_id) - floorRank(b.floor_id) ||
        byCode(a.name.toLowerCase(), b.name.toLowerCase()) ||
        byCode(a.id, b.id),
    );
  const keys: (string | null)[] = [...areaOrder.map((a) => a.id), null];
  const groups = new Map<string | null, Row[]>(keys.map((k) => [k, []]));
  const listed = new Set(areaOrder.map((a) => a.id));
  for (const e of entities) {
    if (!takes(e)) continue;
    groups.get(e.area_id !== null && listed.has(e.area_id) ? e.area_id : null)!.push(e);
  }
  const rank = (id: string) => domains.indexOf(domainOf(id));
  for (const list of groups.values()) {
    list.sort(
      (a, b) =>
        rank(a.id) - rank(b.id) || homeMapWaitOrder({ entityId: a.id, name: a.name }, { entityId: b.id, name: b.name }),
    );
  }
  const taken = new Map<string | null, number>();
  let total = 0;
  for (const k of keys) {
    const n = Math.min(FIRST_PASS, groups.get(k)!.length, MAX_TILES - total);
    taken.set(k, n);
    total += n;
  }
  for (const k of keys) {
    const n = Math.min(groups.get(k)!.length - taken.get(k)!, MAX_TILES - total);
    taken.set(k, taken.get(k)! + n);
    total += n;
  }
  const shown = keys.filter((k) => taken.get(k)! > 0);
  const named = shown.some((k) => k !== null);
  return shown.map((k) => ({
    label: k === null ? (named ? NO_ROOM_LABEL : null) : areaOrder.find((a) => a.id === k)!.name,
    rows: groups.get(k)!.slice(0, taken.get(k)!),
  }));
}

/** The frontend's `hass` for these rows: every state id, each row's
 * friendly name (none when it is the id) and device class. */
function hassOf(entities: Row[], stateIds: string[]): WatchHassView {
  const states: Record<string, { state: string; attributes: Record<string, unknown> }> = {};
  for (const id of stateIds) states[id] = { state: "on", attributes: {} };
  for (const e of entities) {
    const attributes: Record<string, unknown> = {};
    if (e.name !== e.id) attributes.friendly_name = e.name;
    if (e.device_class !== null) attributes.device_class = e.device_class;
    states[e.id] = { state: "on", attributes };
  }
  return { states };
}

/** The page as the panel builds it: a new page named Home, then for each
 * room a header turned to a label with its name, and its entities through
 * Add tile, each after the last tile, ids handed out in order. */
function panelPage(pageId: string, tileIds: string[], parts: Section[], hass: WatchHassView): unknown {
  const id = pageId.toUpperCase();
  let document: WatchPagesDocument = { schemaVersion: 1, pages: [newWatchPage(id, "Home")] };
  const ids = tileIds.slice();
  const options = { newId: () => ids.shift()!, last: true };
  for (const part of parts) {
    if (part.label !== null) {
      const result = addNewWatchTile(document, id, { kind: "header" }, options);
      expect(result.refusal).toBeUndefined();
      const headerId = String(result.tile!.id);
      document = setWatchHeaderLabel(setWatchHeaderStyle(result.document, id, headerId, "label"), id, headerId, part.label);
    }
    for (const r of part.rows) {
      const result = addNewWatchTile(document, id, { kind: "entity", ...watchEntityAddFromHass(hass, r.id) }, options);
      expect(result.refusal).toBeUndefined();
      document = result.document;
    }
  }
  return (document.pages as unknown[])[0];
}

const FLOORS: Floor[] = [
  { id: "upstairs", name: "Upstairs", level: 1 },
  { id: "loft", name: "Loft", level: null },
  { id: "ground", name: "Ground floor", level: 0 },
];
const AREAS: Area[] = [
  { id: "bedroom", name: "Bedroom", floor_id: "upstairs" },
  { id: "garage", name: "Garage", floor_id: null },
  { id: "living", name: "living room", floor_id: "ground" },
  { id: "kitchen", name: "Kitchen", floor_id: "ground" },
  { id: "attic", name: "Attic", floor_id: "upstairs" },
  { id: "studio", name: "Studio", floor_id: "loft" },
];
const HOME: Row[] = [
  // Kitchen: five main, a relay of a light's own device left out.
  row("light.kitchen_ceiling", "Kitchen Ceiling", "kitchen", { device_id: "ceiling" }),
  row("light.counter", "counter lights", "kitchen"),
  row("light.pendant", "Pendant", "kitchen"),
  row("cover.kitchen_blind", "Kitchen Blind", "kitchen"),
  row("climate.kitchen", "Kitchen Heat", "kitchen"),
  row("light.kitchen_hidden", "Hidden Light", "kitchen", { hidden: true }),
  row("light.kitchen_status", "Status Light", "kitchen", { entity_category: "diagnostic" }),
  row("light.kitchen_old", "Old Light", "kitchen", { disabled: true }),
  row("sensor.kitchen_temp", "Kitchen Temperature", "kitchen"),
  row("switch.kettle", "Kettle", "kitchen"),
  row("switch.ceiling_relay", "Ceiling Relay", "kitchen", { device_id: "ceiling" }),
  // Living room: a TV that stands in for its remote, an Apple TV, a plug
  // (the one switch of its device; its power sensor does not count).
  row("media_player.living_room_tv", "Living Room TV", "living", { device_class: "tv" }),
  row("media_player.apple_tv_den", "Den Apple TV", "living", { device_class: "tv" }),
  row("light.floor_lamp", "Floor Lamp", "living"),
  row("fan.ceiling", "Ceiling Fan", "living"),
  row("lock.front_door", "Front Door", "living"),
  row("switch.lamp_plug", "Lamp Plug", "living", { device_id: "plug" }),
  row("sensor.lamp_plug_power", "Lamp Plug Power", "living", { device_id: "plug" }),
  row("switch.lamp_plug_led", "Lamp Plug LED", "living", { device_id: "plug", entity_category: "config" }),
  // Bedroom: a TV with a remote of its own, a light with no name, a power
  // strip's outlets, and a device of two plain switches left out.
  row("media_player.bedroom_tv", "Bedroom TV", "bedroom", { device_class: "tv" }),
  row("remote.bedroom_tv", "Bedroom TV Remote", "bedroom"),
  row("light.bedside_lamp", "light.bedside_lamp", "bedroom"),
  row("switch.strip_1", "Strip 1", "bedroom", { device_class: "outlet", device_id: "strip" }),
  row("switch.strip_2", "Strip 2", "bedroom", { device_class: "outlet", device_id: "strip" }),
  row("switch.sleep_mode", "Sleep Mode", "bedroom", { device_id: "modes" }),
  row("switch.wake_mode", "Wake Mode", "bedroom", { device_id: "modes" }),
  row("cover.garage_door", "Garage Door", "garage"),
  // No area, and an area Home Assistant does not list.
  row("light.shed", "Shed", "gone"),
  row("vacuum.robot", "Robot", null),
];

const SMALL: Row[] = [
  row("light.only", "Only Light", "office"),
  row("switch.desk_fan", "Desk Fan", "office"),
  row("input_boolean.guest_mode", "Guest Mode", "office"),
  row("switch.heater", "Heater", null),
  row("switch.hidden_plug", "Hidden Plug", null, { hidden: true }),
  row("camera.door", "Door", null),
  row("sensor.power", "Power", "office"),
];

const NO_ROOMS: Row[] = [row("light.porch", "Porch", null), row("lock.back_door", "Back Door", null)];

const NOTHING: Row[] = [
  row("sensor.temp", "Temperature", null),
  row("light.hidden", "Hidden", null, { hidden: true }),
  row("switch.config", "Config", null, { entity_category: "config" }),
  row("camera.porch", "Porch", null),
];

/** A home past the cap: 4 rooms of 15 lights. */
const BIG_AREAS: Area[] = ["a", "b", "c", "d"].map((id) => ({ id, name: `Room ${id.toUpperCase()}`, floor_id: null }));
const BIG: Row[] = BIG_AREAS.flatMap((a) =>
  Array.from({ length: 15 }, (_, n) => row(`light.${a.id}${String(n).padStart(2, "0")}`, `${a.id}${String(n).padStart(2, "0")}`, a.id)),
);

/** `n` tile ids of one case: the case number, then the tile's, lower case on purpose (both sides write ids upper case). */
const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(11, "0")}`);

const CASES = [
  { name: "home", floors: FLOORS, areas: AREAS, entities: HOME, state_ids: [] as string[] },
  { name: "small home", floors: [] as Floor[], areas: [{ id: "office", name: "Office", floor_id: null }], entities: SMALL, state_ids: [] as string[] },
  { name: "no rooms", floors: [] as Floor[], areas: [] as Area[], entities: NO_ROOMS, state_ids: [] as string[] },
  { name: "nothing to show", floors: [] as Floor[], areas: [] as Area[], entities: NOTHING, state_ids: [] as string[] },
  { name: "big home", floors: [] as Floor[], areas: BIG_AREAS, entities: BIG, state_ids: [] as string[] },
];

/** One tile per look the table has, built alone at the first spot. */
const LOOKS: Row[] = [
  ...[
    "light",
    "cover",
    "fan",
    "climate",
    "media_player",
    "lock",
    "vacuum",
    "humidifier",
    "water_heater",
    "alarm_control_panel",
    "valve",
    "switch",
    "input_boolean",
  ].map((d) => row(`${d}.sample_thing`, `${d}.sample_thing`, null)),
  row("media_player.tv", "TV", null, { device_class: "tv" }),
  row("media_player.Apple_Lounge", "Apple Lounge", null, { device_class: "tv" }),
  row("media_player.apple_speaker", "Apple Speaker", null, { device_class: "speaker" }),
  row("media_player.has_remote", "Has Remote", null, { device_class: "tv" }),
  row("light.tv2go_strip", "light.tv2go_strip", null),
  row("light.o'brien_reading", "", null),
  row("switch.café_plug", "switch.café_plug", null),
  row("light.ünïcode_ßensor", "light.ünïcode_ßensor", null),
];
const LOOK_STATE_IDS = ["remote.has_remote"];

/** Sorted keys at every level, two space indent, one newline at the end. */
function fixtureText(value: unknown): string {
  const sorted = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sorted);
    if (typeof v === "object" && v !== null) {
      const out: Record<string, unknown> = {};
      for (const key of Object.keys(v).sort()) out[key] = sorted((v as Record<string, unknown>)[key]);
      return out;
    }
    return v;
  };
  return `${JSON.stringify(sorted(value), null, 2)}\n`;
}

function built(): unknown {
  const cases = CASES.map((c, n) => {
    const pageId = `5a1d2e3f-4a5b-4c6d-8e7f-00000000000${n + 1}`;
    const parts = sections(c.floors, c.areas, c.entities);
    const count = parts.reduce((sum, p) => sum + p.rows.length + (p.label === null ? 0 : 1), 0);
    const tileIds = ids(`5a1d2e3f-4a5b-4c6d-8e7f-${n + 1}`, count);
    const hass = hassOf(c.entities, c.state_ids);
    return {
      ...c,
      page_id: pageId,
      tile_ids: tileIds,
      picked: parts.flatMap((p) => p.rows.map((r) => r.id)),
      sections: parts.map((p) => ({ label: p.label, picked: p.rows.map((r) => r.id) })),
      page: parts.length === 0 ? null : panelPage(pageId, tileIds, parts, hass),
    };
  });
  const hass = hassOf(LOOKS, LOOK_STATE_IDS);
  const tiles = LOOKS.map((r, n) => {
    const tileId = `5a1d2e3f-4a5b-4c6d-8e7f-9${String(n + 1).padStart(11, "0")}`;
    return { row: r, tile_id: tileId, tile: newWatchEntityTile(watchEntityAddFromHass(hass, r.id), newWatchPage("P", "Home"), { newId: () => tileId }) };
  });
  return { cases, tiles, tile_state_ids: LOOK_STATE_IDS };
}

type FixtureCase = {
  name: string;
  picked: string[];
  sections: { label: string | null; picked: string[] }[];
  page: { name: string; pageTitleIcon: string; items: { entityId: string; customLabel?: string; gridCol: number; gridRow: number; colSpan: number; rowSpan: number; icon?: string }[] } | null;
};
const fixtureCases = () => (JSON.parse(readFileSync(FIXTURE, "utf8")) as { cases: FixtureCase[] }).cases;

describe("the starter page starter_page_make builds", () => {
  it("is the panel's Add tile on a new page named Home, byte for byte", () => {
    const text = fixtureText(built());
    if (process.env.WA_UPDATE_FIXTURES === "1") writeFileSync(FIXTURE, text);
    expect(readFileSync(FIXTURE, "utf8")).toBe(text);
  });

  it("shows every room in floor order, with plugs and no other switches", () => {
    const [home, small, noRooms, nothing] = fixtureCases();
    expect(home!.sections).toEqual([
      { label: "Kitchen", picked: ["light.counter", "light.kitchen_ceiling", "light.pendant", "cover.kitchen_blind", "climate.kitchen"] },
      {
        label: "living room",
        picked: ["light.floor_lamp", "fan.ceiling", "media_player.apple_tv_den", "media_player.living_room_tv", "lock.front_door", "switch.lamp_plug"],
      },
      { label: "Bedroom", picked: ["light.bedside_lamp", "media_player.bedroom_tv", "switch.strip_1", "switch.strip_2"] },
      { label: "Garage", picked: ["cover.garage_door"] },
      { label: "Other", picked: ["light.shed", "vacuum.robot"] },
    ]);
    expect(small!.sections).toEqual([
      { label: "Office", picked: ["light.only", "switch.desk_fan", "input_boolean.guest_mode"] },
      { label: "Other", picked: ["switch.heater"] },
    ]);
    expect(noRooms!.sections).toEqual([{ label: null, picked: ["light.porch", "lock.back_door"] }]);
    expect(nothing!.picked).toEqual([]);
  });

  it("stops at 48 tiles, three a room first", () => {
    const big = fixtureCases()[4]!;
    expect(big.picked).toHaveLength(48);
    expect(big.sections.map((s) => s.picked.length)).toEqual([15, 15, 15, 3]);
  });

  it("puts a label header over each room and two tiles a row under it", () => {
    const page = fixtureCases()[0]!.page!;
    expect(page.name).toBe("Home");
    expect(page.pageTitleIcon).toBe("house");
    const expected: [string, number, number, number, number][] = [];
    let row = 0;
    for (const part of fixtureCases()[0]!.sections) {
      expected.push([`divider.label.custom:${part.label}`, 0, row, 12, 1]);
      row += 1;
      part.picked.forEach((id, i) => expected.push([id, (i % 2) * 6, row + Math.floor(i / 2) * 4, 6, 4]));
      row += Math.ceil(part.picked.length / 2) * 4;
    }
    expect(
      page.items.map((t) => [t.entityId.startsWith("divider.") ? `${t.entityId}:${t.customLabel}` : t.entityId, t.gridCol, t.gridRow, t.colSpan, t.rowSpan]),
    ).toEqual(expected);
    const tv = page.items.find((t) => t.entityId === "media_player.apple_tv_den")!;
    expect(tv.icon).toBe("appletv");
    expect(page.items.find((t) => t.entityId === "media_player.bedroom_tv")!.icon).toBe("play.circle");
  });
});
