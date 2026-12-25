// The Watch settings dialog's look: the panel's own map of icons, tile names,
// detail lines and pictures (`watch-settings-look.ts`), held against the
// catalog it shares with the iPhone app so the two cannot drift, against the
// symbol file the panel ships, and against the dialog as it draws: tiles for
// a choice of up to five, a dropdown past that, an icon beside every title,
// and tiles that edit the form like the buttons they replaced.
//
// No DOM: the dialog's templates are flattened to text, and its tiles' click
// handlers are read out of the templates and called.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { html } from "lit";
import { describe, expect, it } from "vitest";

import type { HassLike, OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import type { IconProvider } from "../src/renderer.js";
import { WatchSettings, watchSettingsStyles } from "../src/watch-settings-view.js";
import {
  type CatalogSetting,
  WATCH_SETTINGS_CATALOG,
  catalogSettings,
  dirtyKeys,
  optionsFor,
  watchBehaviorDefaults,
} from "../src/watch-settings.js";
import {
  MAX_TILES,
  WATCH_SETTING_LOOK,
  optionPreview,
  settingIcon,
  tileChoices,
  usesTiles,
} from "../src/watch-settings-look.js";
import { SETTINGS_GROUPS } from "../src/watch-settings-nav.js";
import { DEMO_LOOP, HOLD_SECONDS, SWIPE_POINTS, demoPicture } from "../src/watch-settings-demo.js";

const settings = catalogSettings();
const byKey = (key: string): CatalogSetting => {
  const s = settings.find((x) => x.key === key);
  if (s === undefined) throw new Error(`no setting ${key}`);
  return s;
};

// ── reading templates ────────────────────────────────────────────────────

interface Tpl {
  strings: readonly string[];
  values: unknown[];
}

function isTpl(node: unknown): node is Tpl {
  return typeof node === "object" && node !== null && "strings" in node && "values" in node;
}

function flatten(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol") return "";
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flatten(node.values[i]) : "")).join("");
  if (typeof node === "function" || typeof node === "object") return "";
  return String(node);
}

/** Every template under `node` whose first string has `marker` in it. */
function templates(node: unknown, marker: string, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, marker, out);
  else if (isTpl(node)) {
    if (node.strings[0]!.includes(marker)) out.push(node);
    for (const v of node.values) templates(v, marker, out);
  }
  return out;
}

/** The function bound to `attr` in a template, such as `@click`. */
function bound(tpl: Tpl, attr: string): (...args: unknown[]) => unknown {
  const at = tpl.strings.findIndex((s) => s.trimEnd().endsWith(`${attr}=`));
  const fn = tpl.values[at];
  if (typeof fn !== "function") throw new Error(`no ${attr} in the template`);
  return fn as (...args: unknown[]) => unknown;
}

// ── the map against the catalog ──────────────────────────────────────────

describe("the look map", () => {
  it("has an entry for every catalog setting, and none for a setting the catalog does not have", () => {
    expect(Object.keys(WATCH_SETTING_LOOK).sort()).toEqual(settings.map((s) => s.key).sort());
  });

  it("has an entry for every choice of every enum setting, and none for a choice the catalog does not have", () => {
    for (const setting of settings) {
      const look = WATCH_SETTING_LOOK[setting.key]!;
      if (setting.type === "motionGestures") {
        expect(look.options, setting.key).toBeUndefined();
        expect(Object.keys(look.gestures ?? {}).sort(), setting.key).toEqual((setting.gestures ?? []).map((g) => g.value).sort());
        continue;
      }
      expect(look.gestures, setting.key).toBeUndefined();
      if (setting.type !== "enum" && setting.type !== "domains") {
        expect(look.options, setting.key).toBeUndefined();
        continue;
      }
      expect(Object.keys(look.options ?? {}).sort(), setting.key).toEqual((setting.options ?? []).map((o) => o.value).sort());
    }
  });

  it("names only symbols the panel ships", () => {
    const file = join(__dirname, "..", "..", "custom_components", "wrist_assistant", "frontend", "symbol-icons.json.gz");
    const shipped = new Set(Object.keys(JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")) as Record<string, unknown>));
    const named = Object.values(WATCH_SETTING_LOOK).flatMap((l) => [
      l.icon, ...Object.values(l.options ?? {}).map((o) => o.icon), ...Object.values(l.gestures ?? {}).map((o) => o.icon),
    ]);
    const missing = [...new Set(named)].filter((n) => !shipped.has(n));
    expect(missing).toEqual([]);
  });

  it("keeps tile names short: no parenthesis, which the detail line is for", () => {
    for (const setting of settings.filter(usesTiles)) {
      for (const tile of tileChoices(setting, setting.options!, String(setting.default))) {
        expect(tile.name, `${setting.key} ${tile.value}`).not.toMatch(/[()]/);
      }
    }
  });

  it("copies the app's detail lines", () => {
    const details = (key: string) => tileChoices(byKey(key), byKey(key).options!, "").map((t) => t.detail);
    expect(details("longPressDuration")).toEqual(["75ms", "150ms", "200ms", "300ms", "1s"]);
    expect(details("entityRadialVerticalQuickRadialGestureSpeed")).toEqual(["0.35s", "0.45s", "0.60s", "0.80s"]);
    expect(details("entityRadialVerticalQuickRadialGestureTrigger")).toEqual([
      "Up, down, up, down", "Past the middle and back", "Around the middle",
    ]);
    expect(details("popupBackgroundMaterial")).toEqual(["Most see-through", "See-through", "Balanced", "More solid", "Most solid"]);
  });
});

// ── tiles or a dropdown ──────────────────────────────────────────────────

describe("tiles", () => {
  it("draws a choice of up to five as tiles and a longer one as a dropdown", () => {
    for (const setting of settings) {
      const n = setting.options?.length ?? 0;
      expect(usesTiles(setting), setting.key).toBe(setting.type === "enum" && n <= MAX_TILES);
    }
    expect(usesTiles(byKey("longPressDuration"))).toBe(true);
    expect(usesTiles(byKey("popupBackgroundMaterial"))).toBe(true);
    expect(usesTiles(byKey("topSectionDoubleTapAction"))).toBe(false);
    expect(usesTiles(byKey("pullDownAction"))).toBe(false);
  });

  it("names a tile shortly and keeps the catalog's whole label for its tooltip", () => {
    const setting = byKey("longPressDuration");
    const tiles = tileChoices(setting, setting.options!, "Short");
    expect(tiles.map((t) => t.name)).toEqual(["Very short", "Short", "Normal", "Long", "Very long"]);
    expect(tiles[1]).toMatchObject({ value: "Short", title: "Short (150 ms)", icon: "hare.fill", on: true });
    expect(tiles.filter((t) => t.on)).toHaveLength(1);
  });

  it("gives a stored value the catalog does not list a tile of its own, picked, with the row's icon", () => {
    const setting = byKey("pageIndicatorStyle");
    const tiles = tileChoices(setting, optionsFor(setting, "Bars"), "Bars");
    expect(tiles.at(-1)).toEqual({ value: "Bars", name: "Bars", icon: settingIcon(setting), on: true });
    expect(tiles.slice(0, -1).every((t) => t.preview === "indicatorStyle" && !t.on)).toBe(true);
  });

  it("draws a different picture for each choice of a setting that has pictures", () => {
    for (const setting of settings.filter((s) => WATCH_SETTING_LOOK[s.key]!.preview !== undefined)) {
      const kind = WATCH_SETTING_LOOK[setting.key]!.preview!;
      const drawn = setting.options!.map((o) => flatten(optionPreview(kind, o.value)));
      expect(new Set(drawn).size, setting.key).toBe(drawn.length);
      // In the tile's own color, nothing literal.
      for (const d of drawn) expect(d).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    }
  });
});

// ── the dialog as it draws ───────────────────────────────────────────────

/** A provider that draws every name as a marked path, and remembers what
 * it was asked for. */
function fakeIcons() {
  const asked: string[] = [];
  const provider: IconProvider = {
    render: (name) => { asked.push(name); return html`<svg data-sf=${name}><path d="M0 0" /></svg>`; },
    available: () => true,
    names: () => [],
  };
  return { provider, asked };
}

const owner = (id: string): OwnerSummary => ({
  owner_watch_id: id,
  device_name: "Apple Watch",
  device_kind: "watch",
  paired_iphone_name: null,
  app_version: "3.1.0",
  screen_size: null,
  complication_count: 0,
  token: 1,
  is_orphan: false,
} as OwnerSummary);

interface Inside {
  open: boolean;
  ownerId?: string;
  record?: WatchConfigRecord;
  edits: ReadonlyMap<string, unknown>;
  helpOff: ReadonlySet<string>;
  group: string;
}

function dialog(document: Record<string, unknown> = watchBehaviorDefaults(), icons?: IconProvider) {
  const host = {
    addController: () => undefined,
    removeController: () => undefined,
    requestUpdate: () => undefined,
    updateComplete: Promise.resolve(true),
    renderRoot: { querySelector: () => null },
  };
  const ws = new WatchSettings(host as unknown as ConstructorParameters<typeof WatchSettings>[0], undefined, icons ? () => icons : undefined);
  const inside = ws as unknown as Inside;
  inside.open = true;
  inside.ownerId = "w1";
  inside.record = {
    kind: "behavior", revision: 3, hash: null, updated_at: null, updated_by: "panel",
    delivered_revision: 3, delivered_at: null, document,
  };
  const hass = { states: {}, user: { is_admin: true } } as unknown as HassLike;
  const owners = [owner("w1")];
  // The page shows one group at a time: the tree is the page of every group
  // it lists. With no notification style record, its two groups are not.
  const tree = () => SETTINGS_GROUPS.flatMap((g) => {
    inside.group = g.id;
    const page = ws.render(hass, owners);
    return flatten(page).includes(`aria-label=${g.title} settings>`) ? [page] : [];
  });
  return { ws, inside, tree, text: () => flatten(tree()), page: () => ws.render(hass, owners) };
}

function tilesOf(tree: unknown, key: string): Tpl[] {
  const row = templates(tree, "ws-tile-row").find((t) => t.values.includes(key));
  if (row === undefined) throw new Error(`no tile row for ${key}`);
  return templates(row, `class="ws-tile `);
}

describe("the dialog", () => {
  it("draws every enum of up to five as a row of tile buttons, the rest as menus", () => {
    const { tree, text } = dialog({ ...watchBehaviorDefaults(), cameraRefreshOnOpen: true, showPageIndicator: true, cameraStreamMode: "Polling" });
    const shown = text();
    // A watch's dialog: the iPhone's own Page look is not on it.
    const tiled = settings.filter(usesTiles).filter((s) => s.devices?.includes("watch") !== false).map((s) => s.key);
    // The bounce domains' strip is a tile row too, of switches rather than choices.
    const rows = templates(tree(), "ws-tile-row")
      .filter((t) => !t.values.includes("pendingAnimationDisabledDomains"))
      .map((t) => t.values.find((v) => typeof v === "string" && tiled.includes(v)));
    expect(rows.sort()).toEqual([...tiled].sort());
    // Three menus are left: the double-tap, double pinch and pull down
    // actions. The twists' menus are hidden while twists are off.
    expect(shown.match(/<select\b/g)).toHaveLength(3);
    expect(shown).not.toContain('class="seg wide"');
    const longPress = tilesOf(tree(), "longPressDuration").map(flatten);
    expect(longPress).toHaveLength(5);
    expect(longPress.every((t) => t.startsWith('<button type="button" class="ws-tile'))).toBe(true);
    expect(longPress.filter((t) => t.includes("aria-pressed=true"))).toHaveLength(1);
    // Very short is the default on both devices (R5-044).
    expect(longPress[0]).toContain("aria-pressed=true");
    expect(longPress[0]).toContain('<span class="ws-tile-name">Very short</span>');
    expect(longPress[0]).toContain('<span class="ws-tile-detail">75ms</span>');
    expect(longPress[1]).toContain('<span class="ws-tile-name">Short</span>');
    expect(longPress[1]).toContain('<span class="ws-tile-detail">150ms</span>');
    expect(shown).toContain('role="group" aria-label=Hold time');
  });

  it("puts a fixed icon box in front of every title, filled once the symbols can draw", () => {
    const bare = dialog().text();
    const boxes = bare.match(/<span class=ws-ic aria-hidden="true">/g) ?? [];
    expect(boxes.length).toBeGreaterThan(0);
    const icons = fakeIcons();
    const drawn = dialog(watchBehaviorDefaults(), icons.provider).text();
    // The same boxes, now holding a symbol each: nothing moves when the
    // symbol file arrives.
    expect(drawn.match(/<span class=ws-ic aria-hidden="true">/g)).toHaveLength(boxes.length);
    for (const key of ["longPressDuration", "showPendingAnimation", "topSectionDoubleTapAction", "pageIndicatorColorHex"]) {
      expect(icons.asked).toContain(WATCH_SETTING_LOOK[key]!.icon);
    }
    expect(drawn).toContain("data-sf=hand.tap.fill");
  });

  it("draws a picture instead of an icon on the page indicator's tiles", () => {
    const { tree } = dialog({ ...watchBehaviorDefaults(), showPageIndicator: true });
    for (const key of ["pageIndicatorStyle", "pageIndicatorOpacity", "pageIndicatorPosition", "pageIndicatorSize", "popupBackgroundMaterial"]) {
      for (const tile of tilesOf(tree(), key)) expect(flatten(tile), key).toContain('<svg class="ws-pv"');
    }
  });

  it("keeps the page indicator's rows in their box under Page dots", () => {
    const shown = dialog({ ...watchBehaviorDefaults(), showPageIndicator: true }).text();
    const parent = shown.indexOf("data-key=showPageIndicator");
    const open = shown.indexOf('<div class="fgroup">', parent);
    const next = shown.indexOf("data-key=bottomEdgePageSwipeSensitivity", parent);
    expect(parent).toBeGreaterThan(0);
    expect(open).toBeGreaterThan(parent);
    for (const key of ["pageIndicatorStyle", "pageIndicatorOpacity", "pageIndicatorPosition", "pageIndicatorSize", "pageIndicatorColorHex"]) {
      const at = shown.indexOf(`data-key=${key}`);
      expect(at > open && at < next, key).toBe(true);
    }
  });

  it("edits the form when a tile is pressed, and undoes it when the saved choice is pressed again", () => {
    const { inside, tree } = dialog();
    const press = (key: string, value: string) => {
      const tile = tilesOf(tree(), key).find((t) => flatten(t).includes(`>${value}</span>`));
      if (tile === undefined) throw new Error(`no tile ${value}`);
      bound(tile, "@click")();
    };
    press("longPressDuration", "Long");
    expect(inside.edits.get("longPressDuration")).toBe("Long");
    expect(dirtyKeys(inside.record!.document, inside.edits as ReadonlyMap<string, string>)).toEqual(["longPressDuration"]);
    expect(flatten(tilesOf(tree(), "longPressDuration")[3])).toContain("aria-pressed=true");
    // The reset dot is offered while the row is away from its default.
    const row = flatten(templates(tree(), "ws-tile-row").find((t) => t.values.includes("longPressDuration")));
    expect(row).toContain("reset-dot");
    expect(row).toContain("Back to Very short (75 ms)");
    press("longPressDuration", "Very short");
    expect(inside.edits.size).toBe(0);
  });

  it("draws the bounce domains as tiles that each turn on and off, lit while they bounce", () => {
    const { inside, tree } = dialog({ ...watchBehaviorDefaults(), pendingAnimationDisabledDomains: ["fan", "scene"] });
    const row = templates(tree(), "ws-tile-row").find((t) => t.values.includes("pendingAnimationDisabledDomains"))!;
    const tiles = templates(row, `class="ws-tile `);
    // The catalog's fifteen, and a stored domain it does not list, unlit.
    expect(tiles).toHaveLength(16);
    const tile = (name: string) => tiles.find((t) => flatten(t).includes(`>${name}</span>`))!;
    expect(flatten(tile("Lights"))).toContain("aria-pressed=true");
    expect(flatten(tile("Fans"))).toContain("aria-pressed=false");
    expect(flatten(tile("scene"))).toContain("aria-pressed=false");
    bound(tile("Lights"), "@click")();
    expect(inside.edits.get("pendingAnimationDisabledDomains")).toEqual(["fan", "light", "scene"]);
    const again = templates(templates(tree(), "ws-tile-row").find((t) => t.values.includes("pendingAnimationDisabledDomains"))!, `class="ws-tile `);
    bound(again.find((t) => flatten(t).includes(">Lights</span>"))!, "@click")();
    expect(inside.edits.size).toBe(0);
    // Off with Pending animation.
    expect(dialog({ ...watchBehaviorDefaults(), showPendingAnimation: false }).text()).not.toContain("data-key=pendingAnimationDisabledDomains");
  });

  it("draws the wrist twists only while they are on: the fine tune, then a menu per twist and its scene", () => {
    expect(dialog().text()).not.toContain("data-key=motionGestureActionsJSON");
    const shown = dialog({
      ...watchBehaviorDefaults(),
      motionGestureSensitivity: "Medium",
      motionGestureSensitivityLevel: 6,
      motionGestureActionsJSON: '{"Twist Clockwise":"Activate Scene"}',
      motionGestureSceneTargetsJSON: '{"Twist Clockwise":"scene.evening"}',
    }).text();
    const parent = shown.indexOf("data-key=motionGestureSensitivity>");
    const open = shown.indexOf('<div class="fgroup">', parent);
    expect(parent).toBeGreaterThan(0);
    expect(open).toBeGreaterThan(parent);
    for (const key of ["motionGestureSensitivityLevel", "motionGestureActionsJSON:Twist Clockwise", "motionGestureActionsJSON:Twist Clockwise:scene", "motionGestureActionsJSON:Twist Counter-Clockwise"]) {
      expect(shown.indexOf(`data-key=${key}`), key).toBeGreaterThan(open);
    }
    expect(shown).not.toContain("data-key=motionGestureActionsJSON:Twist Counter-Clockwise:scene");
    expect(shown).toContain('type="range" min=1 max=10 step=0.5');
  });

  it("hides the tiles' help with the rest of the card's help, keeping it in the tile row", () => {
    const { inside, text } = dialog();
    inside.helpOff = new Set(["gestures"]);
    const shown = text();
    expect(shown).toContain('data-sec=ws-gestures data-open="true" data-help=off');
    const row = shown.slice(shown.indexOf("data-key=longPressDuration"));
    expect(row.indexOf('<div class="hint">How long you press a tile before its extra options open.</div>')).toBeLessThan(row.indexOf('class="ws-tiles"'));
  });
});

// ── the moving pictures ──────────────────────────────────────────────────

describe("the moving pictures", () => {
  const demoKeys = settings.filter((s) => WATCH_SETTING_LOOK[s.key]!.demo !== undefined).map((s) => s.key);

  it("show the movements the words cannot: the hand gestures, the page animation, the edge swipes and the bounce", () => {
    expect(demoKeys.sort()).toEqual([
      "bottomEdgePageSwipeSensitivity", "cameraSwipeSensitivity", "entityRadialVerticalQuickRadialGestureTrigger",
      "handGestureAction", "longPressDuration", "motionGestureActionsJSON", "pageTransitionStyle", "pullDownAction",
      "showPendingAnimation", "topSectionDoubleTapAction",
    ]);
  });

  it("move on a loop, and stand still while the system asks for less motion", () => {
    for (const key of demoKeys) {
      const look = WATCH_SETTING_LOOK[key]!;
      const values = byKey(key).gestures?.map((g) => g.value) ?? byKey(key).options?.map((o) => o.value) ?? [""];
      for (const value of values) {
        const moving = flatten(demoPicture(look.demo!, value, false));
        const still = flatten(demoPicture(look.demo!, value, true));
        // An edge swipe that is off does nothing, so nothing moves.
        if (value === "Off") expect(moving, key).not.toMatch(/<animate/);
        else expect(moving, `${key} ${value}`).toContain('repeatCount="indefinite"');
        expect(still, `${key} ${value}`).not.toMatch(/<animate/);
        // In the tile's own color, nothing literal.
        expect(moving).not.toMatch(/#[0-9a-f]{3,8}\b/i);
      }
    }
  });

  it("draw a different movement for each quick menu gesture, each hold time and each twist", () => {
    for (const [kind, values] of [
      ["quickGesture", byKey("entityRadialVerticalQuickRadialGestureTrigger").options!.map((o) => o.value)],
      ["holdTime", byKey("longPressDuration").options!.map((o) => o.value)],
      ["twist", byKey("motionGestureActionsJSON").gestures!.map((g) => g.value)],
      ["pageTransition", byKey("pageTransitionStyle").options!.map((o) => o.value)],
      ["pageSwipe", byKey("bottomEdgePageSwipeSensitivity").options!.map((o) => o.value)],
      ["cameraSwipe", byKey("cameraSwipeSensitivity").options!.map((o) => o.value)],
    ] as const) {
      for (const still of [false, true]) {
        const drawn = values.map((v) => flatten(demoPicture(kind, v, still)));
        expect(new Set(drawn).size, `${kind} still=${still}`).toBe(drawn.length);
      }
    }
  });

  it("fill the hold ring in the choice's own time", () => {
    for (const [value, seconds] of Object.entries(HOLD_SECONDS)) {
      const drawn = flatten(demoPicture("holdTime", value, false));
      const fill = /attributeName=stroke-dashoffset[^>]*keyTimes=([\d.;]+)/.exec(drawn.replace(/\s+/g, " "));
      expect(fill, value).not.toBeNull();
      const [, press, done] = fill![1]!.split(";").map(Number);
      expect((done! - press!) * DEMO_LOOP, value).toBeCloseTo(seconds, 3);
    }
    expect(Object.keys(HOLD_SECONDS).sort()).toEqual(byKey("longPressDuration").options!.map((o) => o.value).sort());
  });

  it("turn one page or camera per swipe length, so a higher level turns more on the same slide", () => {
    const turns = (kind: "pageSwipe" | "cameraSwipe", value: string) => {
      const drawn = flatten(demoPicture(kind, value, false)).replace(/\s+/g, " ");
      const notches = drawn.match(/V28\.4/g)?.length ?? 0;
      const flips = /calcMode=discrete keyTimes=([\d.;]+)/.exec(drawn)![1]!.split(";").length - 2;
      expect(flips, `${kind} ${value}`).toBe(notches);
      return notches;
    };
    expect(["Low", "Medium", "High", "Max"].map((v) => turns("pageSwipe", v))).toEqual([2, 3, 5, 8]);
    expect(["Low", "Medium", "High"].map((v) => turns("cameraSwipe", v))).toEqual([2, 3, 5]);
    expect(Object.keys(SWIPE_POINTS).sort()).toEqual(byKey("bottomEdgePageSwipeSensitivity").options!.map((o) => o.value).sort());
  });

  it("play on each tile of the quick menu gesture and the hold time, and beside the menus of the rest", () => {
    const { tree, text } = dialog({ ...watchBehaviorDefaults(), motionGestureSensitivity: "Medium" });
    for (const key of ["entityRadialVerticalQuickRadialGestureTrigger", "longPressDuration", "pageTransitionStyle", "bottomEdgePageSwipeSensitivity", "cameraSwipeSensitivity"]) {
      const tiles = tilesOf(tree(), key).map(flatten);
      expect(tiles.length, key).toBeGreaterThan(0);
      for (const tile of tiles) expect(tile, key).toContain('<span class="ws-tile-glyph demo" aria-hidden="true"><svg class="ws-demo"');
    }
    const shown = text();
    for (const [key, kind] of [
      ["handGestureAction", "doublePinch"], ["topSectionDoubleTapAction", "doubleTap"], ["pullDownAction", "pullDown"],
      ["motionGestureActionsJSON:Twist Clockwise", "twist"], ["motionGestureActionsJSON:Twist Counter-Clockwise", "twist"],
      ["showPendingAnimation", "bounce"],
    ]) {
      const row = shown.slice(shown.indexOf(`data-key=${key}>`));
      expect(shown.slice(0, shown.indexOf(`data-key=${key}>`)).endsWith('<div class="ws-row has-demo" '), key).toBe(true);
      expect(row.slice(0, row.indexOf("</div>")), key).toContain(`data-demo=${kind}`);
    }
    // A plain choice keeps its icons.
    expect(tilesOf(tree(), "sliderCrownSensitivity").map(flatten).join("")).not.toContain("ws-demo");
    // Tiles: 3 quick menu gestures, 5 hold times, 4 page animations, 5 page
    // swipes and 4 camera swipes. Rows: the pinch, the tap, the pull, the two
    // twists and the bounce.
    expect(shown.match(/<svg class="ws-demo"/g)).toHaveLength(3 + 5 + 4 + 5 + 4 + 3 + 2 + 1);
  });
});

// ── the side panel ───────────────────────────────────────────────────────

describe("the side panel", () => {
  const navItem = (page: unknown, group: string) => {
    const item = templates(page, `class="ws-nav-item`).find((t) => t.values.includes(group));
    if (item === undefined) throw new Error(`no group ${group} in the side panel`);
    return item;
  };
  const searchFor = (page: unknown, words: string) => {
    const box = templates(page, `<label class="ws-search">`)[0]!;
    bound(box, "@input")({ target: { value: words } });
  };

  it("lists the groups that have cards, and shows the first group's alone", () => {
    const shown = flatten(dialog().page());
    // No notification style record here: Notifications and Sounds are left out.
    const listed = templates(dialog().page(), `class="ws-nav-item`).map((t) => t.values.find((v) => typeof v === "string" && SETTINGS_GROUPS.some((g) => g.id === v)));
    expect(listed).toEqual(["gestures", "pages", "controls", "cameras", "connection", "pairing"]);
    expect(shown).toContain('aria-current=page');
    // Gestures is first since the device column (2026-12-17): what most
    // people come to change, with Connection and Pairing last.
    expect(shown).toContain('<p class="ws-blurb">What happens when you pinch, tap, pull, hold or twist.</p>');
    expect(shown).toContain("data-sec=ws-gestures");
    for (const id of ["connection", "navigation", "camera"]) expect(shown).not.toContain(`data-sec=ws-${id}`);
    expect(shown).not.toContain(`data-sec="ws-device"`);
  });

  it("shows a group's cards when it is picked, both of them for Gestures", () => {
    const { page } = dialog();
    bound(navItem(page(), "gestures"), "@click")();
    const shown = flatten(page());
    expect(shown).toContain("data-sec=ws-gestures");
    expect(shown).toContain("data-sec=ws-motion");
    expect(shown).not.toContain("data-sec=ws-connection");
    bound(navItem(page(), "pairing"), "@click")();
    // A paired watch's page: This watch and the certificate, and no card to
    // pair another device, which is Home's.
    expect(flatten(page())).toContain(`data-sec="ws-device"`);
    expect(flatten(page())).toContain(`data-sec="ws-cert"`);
    expect(flatten(page())).not.toContain(`data-sec="ws-pair"`);
  });

  it("finds This watch when the search says pair", () => {
    const { page } = dialog();
    searchFor(page(), "pair");
    const shown = flatten(page());
    expect(shown).toMatch(/class="ws-found"[^>]*>Pairing and security<\/button>/);
    expect(shown).toContain(`data-sec="ws-device"`);
    expect(shown).not.toContain(`data-sec="ws-pair"`);
  });

  it("finds settings in every group, only the matching rows, under each group's name", () => {
    const { page } = dialog();
    searchFor(page(), "dots");
    const shown = flatten(page());
    expect(shown).toContain("data-key=showPageIndicator");
    expect(shown).toContain("data-key=cameraShowLoadingDots");
    expect(shown).not.toContain("data-key=wrapPages");
    expect(shown).not.toContain("data-key=serverMode");
    expect(shown).toMatch(/class="ws-found"[^>]*>Moving between pages<\/button>/);
    expect(shown).toMatch(/class="ws-found"[^>]*>Cameras<\/button>/);
    // While it searches, no group is the current one, and the panel keeps
    // every group, not only the ones with a match.
    expect(shown).not.toContain("aria-current=page");
    expect(templates(page(), `class="ws-nav-item`)).toHaveLength(6);
    // A group's name opens it, and the search ends.
    const name = templates(page(), `<button type="button" class="ws-found"`).find((t) => flatten(t).includes(">Cameras<"))!;
    bound(name, "@click")();
    const after = flatten(page());
    expect(after).toContain("data-key=cameraStreamMode");
    expect(after).not.toContain("data-key=showPageIndicator");
  });

  it("finds a setting by one of its choices, and says so when nothing matches", () => {
    const { page } = dialog();
    searchFor(page(), "jump to a room");
    const shown = flatten(page());
    expect(shown).toContain("data-key=handGestureAction");
    expect(shown).toContain("data-key=pullDownAction");
    expect(shown).not.toContain("data-key=longPressDuration");
    searchFor(page(), "zzzz");
    expect(flatten(page())).toContain("No setting matches “zzzz”.");
  });

  it("counts each group's unsaved changes", () => {
    const { ws, page } = dialog();
    expect(flatten(page())).not.toContain('class="ws-nav-n"');
    (ws as unknown as { edit(s: CatalogSetting, v: unknown): void }).edit(byKey("longPressDuration"), "Long");
    (ws as unknown as { edit(s: CatalogSetting, v: unknown): void }).edit(byKey("wrapPages"), true);
    const gestures = flatten(navItem(page(), "gestures"));
    expect(gestures).toContain('<span class="ws-nav-n" title=1 unsaved change>1</span>');
    expect(flatten(navItem(page(), "pages"))).toContain(">1</span>");
    expect(flatten(navItem(page(), "connection"))).not.toContain("ws-nav-n");
  });
});

// ── the sheet ────────────────────────────────────────────────────────────

describe("the tiles' look", () => {
  const sheet = (watchSettingsStyles as unknown as { cssText: string }).cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1]!.trim(), body: m[2]! }));
  const tileRules = rules.filter((r) => /ws-(tile|tiles|head|ic|row)/.test(r.selector));

  it("is neutral: tokens only, no accent and no literal color", () => {
    expect(tileRules.length).toBeGreaterThan(5);
    for (const r of tileRules) {
      expect(r.body, r.selector).not.toMatch(/accent|teal|#[0-9a-f]{3,8}\b|rgba?\(/i);
    }
  });

  it("draws the choices as soft tiles apart and lifts the picked one to white with the green line of a picked thing", () => {
    const strip = tileRules.find((r) => r.selector === ".ws-tiles")!.body;
    expect(strip).toContain("gap: 6px");
    expect(strip).not.toContain("border:");
    const tile = tileRules.find((r) => r.selector === "button.ws-tile")!.body;
    expect(tile).toContain("--ws-tile-bg: var(--wa-field)");
    expect(tile).toContain("border-radius: 10px");
    const on = tileRules.find((r) => r.selector === "button.ws-tile.on")!.body;
    expect(on).toContain("--ws-tile-bg: var(--wa-seg-on)");
    expect(on).toContain("color: var(--wa-ink)");
    expect(on).toContain("box-shadow: inset 0 0 0 1.5px var(--wa-pick-line)");
  });

  it("keeps the card's hue off the controls: the tiles, the row icons and the open group are grey", () => {
    for (const r of tileRules) expect(r.body, r.selector).not.toContain("--ws-hue");
    const icon = tileRules.find((r) => r.selector === ".ws-body .ws-ic")!.body;
    expect(icon).toContain("color: var(--wa-muted)");
    expect(icon).not.toContain("background");
    const open = rules.find((r) => r.selector === "button.ws-nav-item.on")!.body;
    expect(open).not.toContain("--ws-hue");
  });
});

// The catalog is the shared one, untouched in shape.
it("leaves the shared catalog's shape alone", () => {
  for (const section of WATCH_SETTINGS_CATALOG.sections) {
    for (const s of section.settings) {
      expect(Object.keys(s).every((k) => [
        "key", "devices", "type", "label", "help", "default", "initial", "options", "domain", "min", "max", "step", "gestures", "sceneKey", "scriptKey", "showIf", "phoneShowIf", "phoneHelp",
        // A Wear OS watch's own words for a crown row, and an Android
        // phone's for a row whose iPhone words name iOS.
        "wearLabel", "wearHelp", "androidHelp",
        // An iPhone's own default (the pull menu, 2026-11-22), and an
        // Android phone's (2026-11-27).
        "iphoneDefault", "androidDefault",
        // The wall's sensors by their class, and its light in percent.
        "classes", "unit",
      ].includes(k)), s.key).toBe(true);
    }
  }
});
