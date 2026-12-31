// The tile inspector's groups (`renderTileInspector`, tile-settings.ts):
// which section reads as changed from its defaults (the blue dot, Reset, and
// its group's count), what each section's Reset puts back and what it
// leaves, the rows hidden where they cannot do anything, and the light
// pictures of choices that are not about the tile's color.
//
// No DOM: the settings are drawn to their Lit templates and read as text,
// and a button is pressed by calling the handler its template holds.

import { describe, expect, it } from "vitest";

import { everyPane, openPane } from "./every-pane.js";
import { SymbolBrowser } from "../src/symbols.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
import { openPaneOf } from "../src/watch-pages/tile-panes.js";
import { PATTERN_GROUND } from "../src/watch-pages/picture-choice.js";
import { setWatchTileGlyphColor, setWatchTileIconShadow } from "../src/watch-pages/tile-settings-model.js";
import {
  ICON_COLOR_DEFAULT_TITLE,
  ICON_COLOR_HARD_TO_SEE_NOTE,
  ICON_COLOR_HARD_TO_SEE_SHADOW_NOTE,
  ICON_COLOR_NOTE,
  ICON_COLOR_SWATCHES,
  iconColorHardToSee,
  LABEL_HIDDEN_NOTE,
  LOOK_STATES_EVERY,
  LOOK_STATES_SWITCH,
  LOOK_STATES_TITLE,
  lookStatesOf,
  setLookState,
  NO_ICON_GLOW_NOTE,
  NO_ICON_NOTE,
  SHORT_ROW,
  shortRowChoices,
  TILE_INSPECTOR_GROUP_WORDS,
  TILE_INSPECTOR_GROUPS,
  TILE_INSPECTOR_PARTS,
  type TileInspectorGroup,
  type TileInspectorPart,
  renderTileInspector,
  renderTileSettings,
  TILE_QUICK_MENU_HINT,
  TILE_QUICK_MENU_TITLE,
  TILE_SLIDE_HINT,
  tileInspectorParts,
  watchTileDrawsNoIcon,
  watchTileInspectorPartChanged,
  watchTileInspectorPartReset,
  watchTileLabelDrawn,
} from "../src/watch-pages/tile-settings.js";

(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};
(globalThis as { HTMLInputElement?: unknown }).HTMLInputElement ??= class {};

// ── reading templates ────────────────────────────────────────────────────

interface Tpl {
  strings: readonly string[];
  values: unknown[];
}

function isTpl(node: unknown): node is Tpl {
  return typeof node === "object" && node !== null && "strings" in node && "values" in node;
}

function flat(node: unknown): string {
  if (node === undefined || node === null || typeof node === "symbol") return "";
  if (Array.isArray(node)) return node.map(flat).join("");
  if (isTpl(node)) return node.strings.map((s, i) => s + (i < node.values.length ? flat(node.values[i]) : "")).join("");
  if (typeof node === "function" || typeof node === "object") return "";
  return String(node);
}

function templates(node: unknown, out: Tpl[] = []): Tpl[] {
  if (Array.isArray(node)) for (const n of node) templates(n, out);
  else if (isTpl(node)) {
    out.push(node);
    for (const v of node.values) templates(v, out);
  }
  return out;
}

/** The `event` handler (`@click=`, `@pointerenter=`...) of the smallest
 * template whose text holds `marker` and binds that event itself. */
function handler(root: unknown, marker: string, event = "@click="): (e: unknown) => void {
  const found = templates(root)
    .map((t) => {
      let text = "";
      let fn: unknown;
      t.strings.forEach((s, i) => {
        text += s;
        if (i >= t.values.length) return;
        const v = t.values[i];
        if (typeof v === "function" && s.trimEnd().endsWith(event)) fn ??= v;
        text += flat(v);
      });
      return { text, fn };
    })
    .filter((c) => c.text.includes(marker) && c.fn !== undefined)
    .sort((a, b) => a.text.length - b.text.length);
  if (found.length === 0) throw new Error(`no ${event} handler near ${marker}`);
  return found[0]!.fn as (e: unknown) => void;
}

const fire = (root: unknown, marker: string, event = "@click=") => handler(root, marker, event)({ currentTarget: null, stopPropagation() {}, preventDefault() {} });

// ── a tile host ──────────────────────────────────────────────────────────

const PAGE_ID = "C3A0E000-0000-4000-8000-0000000000AA";
const TILE_ID = "C3A0E000-0000-4000-8000-000000000001";

const tile = (entityId: string, extra: Record<string, unknown> = {}): WatchPageTile => ({
  id: TILE_ID, entityId, gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4, ...extra,
});

const STATES = {
  "light.desk": { entity_id: "light.desk", state: "on", attributes: { friendly_name: "Desk", brightness: 128 } },
  "switch.fan": { entity_id: "switch.fan", state: "on", attributes: { friendly_name: "Fan" } },
  "camera.porch": { entity_id: "camera.porch", state: "idle", attributes: { friendly_name: "Porch" } },
};

/** A tile host as the page editor builds one, One Look on. */
function tileHost(t: WatchPageTile): { host: TileSettingsHost; draft: WatchPagesDraft; updates: () => number } {
  const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE_ID, name: "Living", items: [t] }] }, 1);
  const pageNow = () => (draft.document.pages as WatchPage[])[0]!;
  let updates = 0;
  const host = {
    hass: { states: STATES },
    icons: NO_ICONS,
    symbols: new SymbolBrowser(() => undefined),
    get document() { return draft.document; },
    pageId: PAGE_ID,
    get page() { return pageNow(); },
    otherPages: [],
    catalog: undefined,
    cameraRefreshDefaults: { on: true, debounce: "5" },
    behavior: undefined,
    musicAssistant: undefined,
    cloudTTS: undefined,
    templateRenders: new Map(),
    deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }),
    smartRuleId: undefined,
    busy: false,
    uiState: new Map<string, unknown>(),
    apply: (next: WatchPagesDocument) => draft.apply(next),
    endCoalesce: () => draft.endCoalesce(),
    selectTile: () => undefined,
    requestUpdate: () => { updates += 1; },
    tileId: TILE_ID,
    get tile() { return ((pageNow().items as WatchPageTile[] | undefined) ?? []).find((x) => x.id === TILE_ID) ?? ({} as WatchPageTile); },
    oneLook: true,
  } as unknown as TileSettingsHost;
  return { host, draft, updates: () => updates };
}

/** One section of the settings, in the top card or in a card, from its heading
 * to the next section, run or card. */
function part(text: string, id: string): string {
  const at = text.search(new RegExp(`<section class="ts-sec( ts-top-part| ts-top-rows)?" data-part=${id} `));
  if (at < 0) throw new Error(`no ${id} section`);
  const next = text.slice(at + 1).search(/<section class="ts-(sec|grp|run|kind)|<div class="ts-head-side /);
  return text.slice(at, next < 0 ? undefined : at + 1 + next);
}

/** The part ids of a markup, in the order they stand. */
const partIds = (text: string): string[] => [...text.matchAll(/<section class="ts-sec[^"]*" data-part=(\w+) /g)].map((m) => m[1]!);

const changed = (t: WatchPageTile, p: TileInspectorPart) => watchTileInspectorPartChanged(tileHost(t).host, p);

// ── the kind's card ──────────────────────────────────────────────────────

describe("the tile's own kind's card", () => {
  /** The kind card of a markup, to the next card. */
  const kindCard = (text: string): string => {
    const at = text.indexOf(`<section class="ts-kind" `);
    if (at < 0) throw new Error("no kind card");
    const end = text.indexOf(`<div class="tp-in"`, at);
    return text.slice(at, end < 0 ? undefined : end);
  };

  it("shows a camera's own settings in a tab named Camera, before the others, with its iPhone key among them", () => {
    const { host } = tileHost(tile("camera.porch"));
    const iphone = Object.create(host, { device: { value: "iphone" } }) as TileSettingsHost;
    const text = flat(everyPane(iphone));
    const tabs = [...text.matchAll(/role="tab"[\s\S]*?>([A-Z][\w ]*)(?:<i|<\/button>)/g)].map((m) => m[1]);
    expect(tabs.slice(0, 5)).toEqual(["Camera", "Design", "Customize", "Interactions", "More"]);
    const card = kindCard(text);
    expect(card).toMatch(/^<section class="ts-kind" data-kind=camera aria-label=Camera>/);
    expect(card).toMatch(/<section class="ts-sec" data-part=special aria-label=Camera>\s*<div class="sec-b ts-sec-b">/);
    expect(text).toMatch(/<section class="ts-sec" data-part=phone aria-label=[^>]+>/);
    // What it controls and the tap are not the kind's.
    for (const id of ["entity", "tapAnimation"]) {
      expect(text, id).toContain(`data-part=${id} `);
      expect(card, id).not.toContain(`data-part=${id} `);
    }
  });

  it("is left out where the tile's kind holds nothing of its own", () => {
    expect(flat(everyPane(tileHost(tile("group.desk")).host))).not.toContain(`class="ts-kind"`);
  });
});

// ── what reads as changed ────────────────────────────────────────────────

describe("a section that differs from its defaults", () => {
  it("is none on a light as the iPhone app saves one", () => {
    const light = tile("light.desk", { showLabel: true, labelShadow: true, labelFontWeight: "light", iconShadow: false, iconTapAnimation: "replace" });
    for (const p of ["color", "icon", "glow", "whenOff", "tapAnimation", "text", "state", "border", "background", "action", "visibility", "size"] as const) {
      expect(changed(light, p), p).toBe(false);
    }
  });

  it("splits Icon and color: Color, Icon, Icon look, Glow, When it is off and Tap animation each count only their own keys", () => {
    expect(changed(tile("light.desk", { color: "#FF0000" }), "color")).toBe(true);
    expect(changed(tile("light.desk", { color: "#FF0000" }), "icon")).toBe(false);
    expect(changed(tile("light.desk", { icon: "star.circle" }), "icon")).toBe(true);
    expect(changed(tile("light.desk", { icon: "star.circle" }), "color")).toBe(false);
    expect(changed(tile("light.desk", { icon: "star.circle" }), "iconLook")).toBe(false);
    expect(changed(tile("light.desk", { iconPhotoId: "photo-1" }), "icon")).toBe(true);
    expect(changed(tile("light.desk", { iconPhotoId: "photo-1" }), "iconLook")).toBe(false);
    expect(changed(tile("light.desk", { iconSizeOverride: 24 }), "iconLook")).toBe(true);
    expect(changed(tile("light.desk", { iconSizeOverride: 24 }), "icon")).toBe(false);
    expect(changed(tile("light.desk", { stateColors: { on: "#FF0000" } }), "iconLook")).toBe(true);
    expect(changed(tile("light.desk", { stateColors: { on: "#FF0000" } }), "icon")).toBe(false);
    expect(changed(tile("light.desk", { iconGlow: { mode: "off" } }), "glow")).toBe(true);
    expect(changed(tile("light.desk", { dimWhenOff: false }), "whenOff")).toBe(true);
    expect(changed(tile("light.desk", { dimWhenOff: true }), "whenOff")).toBe(false);
    expect(changed(tile("light.desk", { iconTapAnimation: "bounce" }), "tapAnimation")).toBe(true);
    expect(changed(tile("light.desk", { iconTapAnimation: "bounce" }), "glow")).toBe(false);
  });

  it("splits the tap: the single tap counts for A tap, Ask before running for Ask first, the hold and slide keys for Hold and slide", () => {
    const tap = tile("light.desk", { singleTapAction: "openControl" });
    const ask = tile("light.desk", { requiresConfirmation: true });
    const slide = tile("light.desk", { holdSlideActions: { up: "toggle" } });
    expect([changed(tap, "tap"), changed(tap, "ask"), changed(tap, "action")]).toEqual([true, false, false]);
    expect([changed(ask, "tap"), changed(ask, "ask"), changed(ask, "action")]).toEqual([false, true, false]);
    expect([changed(slide, "tap"), changed(slide, "ask"), changed(slide, "action")]).toEqual([false, false, true]);
  });

  it("counts a State, Border or Background key only when the rows read other than they would after Reset", () => {
    // Plain is what an absent value reads already: no change.
    expect(changed(tile("light.desk", { stateValueLabelStyle: "Plain" }), "state")).toBe(false);
    expect(changed(tile("light.desk", { stateValueLabelStyle: "Pill" }), "state")).toBe(true);
    expect(changed(tile("light.desk", { borderStyle: "line" }), "border")).toBe(true);
    expect(changed(tile("light.desk", { backgroundPattern: "dots" }), "background")).toBe(true);
  });

  it("marks the tab, the part and the section with the dot, and gives each a way back", () => {
    const { host } = tileHost(tile("light.desk", { iconSizeOverride: 30, borderStyle: "line", iconTapAnimation: "bounce" }));
    const text = flat(everyPane(host));
    const dotted = (name: string) => new RegExp(`>${name}<i class="tp-dot" title="Changed"></i>`).test(text);
    for (const name of ["Customize", "Interactions", "Color", "Icon"]) expect(dotted(name), name).toBe(true);
    for (const name of ["Design", "More", "Name", "Value", "Layout"]) expect(dotted(name), name).toBe(false);
    expect(part(text, "border")).toContain(`<h4>Border</h4><span class="ts-dot"`);
    expect(part(text, "border")).toContain(`>Reset</button>`);
    // The line a changed part waits under says so too.
    expect(text).toMatch(/<span>Pattern, motion and border<\/span><i class="tp-dot"/);
    expect(text).toMatch(/<span>Glow and more<\/span><i class="tp-dot"/);
    expect(part(text, "tapAnimation")).toContain(`class="ts-sec-reset ts-top-reset"`);
    // The Reset of a part of the look puts back all of that part, and no other.
    openPane(host.uiState, "color");
    fire(renderTileInspector(host), "Put this tile's color back");
    expect(host.tile.borderStyle ?? "none").toBe("none");
    expect(host.tile.iconSizeOverride).toBe(30);
  });

  it("marks a part of the top card with a dot that puts it back, and only a changed one", () => {
    const { host } = tileHost(tile("light.desk", { color: "#FF0000" }));
    const text = flat(everyPane(host));
    expect(part(text, "color")).toContain(`class="ts-dot ts-dot-btn" title=Put tile color back to its default`);
    expect(part(text, "icon")).not.toContain("ts-dot");
    fire(everyPane(host), "title=Put tile color back to its default");
    expect(host.tile.color).not.toBe("#FF0000");
  });
});

// ── Reset puts back that section only ────────────────────────────────────

describe("a section's Reset", () => {
  const busy = { color: "#FF0000", icon: "star.circle", iconPhotoId: "photo-1", iconSizeOverride: 30, iconShadow: true, iconGlow: { mode: "off" }, dimWhenOff: false,
    iconTapAnimation: "bounce", labelFontWeight: "bold", labelShadow: false, borderStyle: "line", backgroundPattern: "dots",
    singleTapAction: "openControl", requiresConfirmation: true, holdSlideActions: { up: "toggle" }, hideWhenInactive: true, stateIcons: { on: "bolt" }, stateColors: { on: "#00FF00" } };

  it("puts each section back and leaves the others as they are, required keys at their defaults", () => {
    const cases: [TileInspectorPart, (t: WatchPageTile) => void][] = [
      ["color", (t) => { expect(t.color).not.toBe("#FF0000"); expect(t.iconSizeOverride).toBe(30); }],
      ["icon", (t) => { expect(t.icon).not.toBe("star.circle"); expect(t.iconPhotoId).toBeUndefined(); expect(t.iconSizeOverride).toBe(30); expect(t.iconShadow).toBe(true); expect(t.color).toBe("#FF0000"); }],
      ["iconLook", (t) => { expect(t.iconSizeOverride).toBeUndefined(); expect(t.iconShadow).toBe(false); expect(t.stateIcons).toBeUndefined(); expect(t.stateColors).toBeUndefined(); expect(t.icon).toBe("star.circle"); expect(t.iconPhotoId).toBe("photo-1"); expect(t.color).toBe("#FF0000"); }],
      ["glow",(t) => { expect(t.iconGlow).toBeUndefined(); expect(t.dimWhenOff).toBe(false); }],
      ["whenOff", (t) => { expect(t.dimWhenOff).toBeUndefined(); expect(t.iconGlow).toEqual({ mode: "off" }); }],
      ["tapAnimation", (t) => { expect(t.iconTapAnimation).toBe("replace"); expect(t.iconShadow).toBe(true); }],
      ["text", (t) => { expect(t.labelFontWeight).toBeUndefined(); expect(t.labelShadow).toBe(true); expect(t.borderStyle).toBe("line"); }],
      ["border", (t) => { expect(t.borderStyle ?? "none").toBe("none"); expect(t.backgroundPattern).toBe("dots"); }],
      ["background", (t) => { expect(t.backgroundPattern ?? "none").toBe("none"); expect(t.borderStyle).toBe("line"); }],
      ["tap", (t) => { expect(t.singleTapAction).toBeUndefined(); expect(t.requiresConfirmation).toBe(true); expect(t.holdSlideActions).toEqual({ up: "toggle" }); expect(t.hideWhenInactive).toBe(true); }],
      ["ask", (t) => { expect(t.requiresConfirmation).toBeUndefined(); expect(t.singleTapAction).toBe("openControl"); expect(t.holdSlideActions).toEqual({ up: "toggle" }); expect(t.hideWhenInactive).toBe(true); }],
      ["action", (t) => { expect(t.holdSlideActions).toBeUndefined(); expect(t.requiresConfirmation).toBe(true); expect(t.singleTapAction).toBe("openControl"); expect(t.hideWhenInactive).toBe(true); }],
      ["visibility", (t) => { expect(t.hideWhenInactive ?? false).toBe(false); expect(t.singleTapAction).toBe("openControl"); }],
    ];
    for (const [p, check] of cases) {
      const { host, draft } = tileHost(tile("light.desk", busy));
      expect(watchTileInspectorPartChanged(host, p), p).toBe(true);
      const edit = watchTileInspectorPartReset(host, p)!;
      draft.apply(edit(draft.document));
      check(host.tile);
      expect(watchTileInspectorPartChanged(host, p), p).toBe(false);
    }
  });

  it("is offered nowhere a section has no way back", () => {
    const { host } = tileHost(tile("light.desk"));
    for (const p of ["size", "opens", "target", "special", "header", "phone", "phoneTile", "phoneExtras", "removed"] as const) {
      expect(watchTileInspectorPartReset(host, p), p).toBeUndefined();
    }
  });

  it("is one undo step from the heading", () => {
    const { host, draft } = tileHost(tile("light.desk", busy));
    fire(everyPane(host), "title=Put border back to its defaults");
    expect(host.tile.borderStyle ?? "none").toBe("none");
    draft.undo();
    expect(host.tile.borderStyle).toBe("line");
  });
});

// ── rows that do nothing ─────────────────────────────────────────────────

describe("rows that cannot do anything", () => {
  it("No icon hides the icon's size, shadow, glow and animation, with one line in the icon's row saying why", () => {
    const none = tile("light.desk", { icon: "" });
    expect(watchTileDrawsNoIcon(none)).toBe(true);
    const { host } = tileHost(none);
    const text = flat(everyPane(host));
    const icon = onRow(text, "icon");
    expect(icon).toContain(`<p class="hint keep">${NO_ICON_NOTE}</p>`);
    for (const row of ["Icon size", "Icon shadow", "Glow icon when on", "Glow color", "data-cell="]) expect(icon, row).not.toContain(row);
    expect(text).not.toContain("Animate while on");
    // Only When it is off stays.
    expect(icon).toContain("aria-label=When off");
    // A card says it for the glow in a line of its own.
    expect(flat(renderTileSettings(host, { sections: ["icon"] }))).toContain(NO_ICON_GLOW_NOTE);
  });

  it("keeps them while a state has an icon of its own, which the renderer draws first", () => {
    const stateIcon = tile("light.desk", { icon: "", stateIcons: { on: "lightbulb.fill" } });
    expect(watchTileDrawsNoIcon(stateIcon)).toBe(false);
    const icon = onRow(flat(everyPane(tileHost(stateIcon).host)), "icon");
    expect(icon).not.toContain(NO_ICON_NOTE);
    expect(icon).toContain("Icon size");
    expect(icon).toContain("Glow icon when on");
    expect(flat(everyPane(tileHost(stateIcon).host)).match(/Icon shadow/g)).toHaveLength(1);
    // A photo in the icon's place has no Icon color for the switch to stand beside.
    const photo = tileHost(tile("light.desk", { iconPhotoId: "photo-1" })).host;
    expect(flat(everyPane(photo)).match(/Icon shadow/g)).toHaveLength(1);
    expect(flat(everyPane(tileHost(tile("light.desk")).host)).match(/<span>Icon shadow<\/span>/g)).toHaveLength(1);
  });

  it("Show name off keeps the name's switch alone, its size, weight, design, shadow and color gone", () => {
    const hidden = tile("light.desk", { showLabel: false });
    expect(watchTileLabelDrawn(hidden)).toBe(false);
    const { host } = tileHost(hidden);
    const text = flat(everyPane(host));
    const name = onRow(text, "name");
    expect(name).toContain("Show the name on the tile");
    for (const row of ["Font size", "Weight", "Design", "Name shadow", "Name color", "data-cell=style"]) expect(name, row).not.toContain(row);
    // A card says it in one line.
    expect(flat(renderTileSettings(host, { sections: ["text"] }))).toContain(LABEL_HIDDEN_NOTE);
  });

  it("keeps the label's rows for an HTTP action showing its reply, which names itself by Show Name", () => {
    expect(watchTileLabelDrawn(tile("http_action.x", { showLabel: false, httpResponseDisplay: "tileValue" }))).toBe(true);
    expect(watchTileLabelDrawn(tile("http_action.x", { showLabel: false }))).toBe(false);
  });

  it("hides Show name on an HTTP action showing its reply, whose own Show name the tile reads, keeping the name's look", () => {
    const value = tile("http_action.x", { showLabel: false, httpResponseDisplay: "tileValue" });
    const { host } = tileHost(value);
    const name = onRow(flat(everyPane(host)), "name");
    expect(name).not.toContain("Show the name on the tile");
    for (const row of ["Font size", "Weight", "Name color", "Name shadow"]) expect(name, row).toContain(row);
    expect(host.tile.showLabel).toBe(false);
    // Showing its reply elsewhere, the tile's own Show name is back.
    expect(onRow(flat(everyPane(tileHost(tile("http_action.x")).host)), "name")).toContain("Show the name on the tile");
  });

  it("drops Tap animation from a tile that draws no icon, keeping what it holds", () => {
    const parts = (t: WatchPageTile) => tileInspectorParts(tileHost(t).host).flatMap((g) => g.parts);
    const none = tile("light.desk", { icon: "", iconTapAnimation: "replace" });
    expect(parts(none)).not.toContain("tapAnimation");
    expect(flat(everyPane(tileHost(none).host))).not.toContain("Tap animation");
    expect(tileHost(none).host.tile.iconTapAnimation).toBe("replace");
    // The same in a card.
    expect(flat(renderTileSettings(tileHost(none).host, { sections: ["icon"] }))).not.toContain("Tap animation");
    expect(flat(renderTileSettings(tileHost(tile("light.desk")).host, { sections: ["icon"] }))).toContain("Tap animation");
    // An icon of its own, or a state's, brings it back.
    expect(parts(tile("light.desk", { iconTapAnimation: "replace" }))).toContain("tapAnimation");
    expect(parts(tile("light.desk", { icon: "", stateIcons: { on: "lightbulb.fill" } }))).toContain("tapAnimation");
  });

  it("shows the border's Thickness and Glow for Animate as for Line, the app drawing both on a moving border", () => {
    const border = (extra: Record<string, unknown>) => part(flat(everyPane(tileHost(tile("light.desk", extra)).host)), "border");
    for (const extra of [{ borderStyle: "line" }, { borderStyle: "animate", borderAnimation: "chase" }, { borderStyle: "animate", borderAnimation: "none" }]) {
      const text = border(extra);
      expect(text, JSON.stringify(extra)).toContain("aria-label=Thickness");
      expect(text, JSON.stringify(extra)).toMatch(/>Glow</);
    }
    // Line style stays the Line's.
    expect(border({ borderStyle: "animate", borderAnimation: "chase" })).not.toContain("Line style");
    const off = border({ borderStyle: "none", borderGlow: 0.4 });
    expect(off).not.toContain("aria-label=Thickness");
    expect(off).not.toMatch(/>Glow</);
  });
});

// ── light pictures ───────────────────────────────────────────────────────

describe("the pictures of a choice that is not about color", () => {
  it("draw a state value, a state bar and a border style as small neutral samples, not as the tile", () => {
    const text = flat(everyPane(tileHost(tile("light.desk", { stateValueLabelStyle: "Pill" })).host));
    // The State rows of What is on the tile.
    const state = text.slice(text.indexOf("data-row=state:"), text.indexOf("data-group=back "));
    const value = state.slice(state.indexOf("aria-label=Value"), state.indexOf(`data-cell="color"`, state.indexOf("aria-label=Value")));
    expect(value).not.toContain("pc-tile");
    expect(value).toContain(`<span class="pc-mini"><span class="pc-val ">80%</span></span>`);
    expect(value).toContain(`<span class="pc-mini"><span class="pc-val pill">80%</span></span>`);
    expect(state).toContain(`<span class="pc-bar top"></span>`);
    expect(state).toContain(`<span class="pc-bar fill"></span>`);
    expect(state).toContain(`class="field pc-field pc-size-mini"`);
    const border = part(text, "border");
    expect(border).not.toContain("pc-tile");
    expect(border).toContain(`class="pc-mini pc-anim"`);
    expect(border).toMatch(/<span class="pc-mini" style=outline:\d+(\.\d+)?px solid/);
  });

  it("draw the pattern row on the tile's own color, and on one neutral gray for a rainbow tile, which has no one color", () => {
    /** The ground every pattern swatch stands on: the None swatch's. */
    const ground = (color: string): string => {
      const text = part(flat(everyPane(tileHost(tile("light.desk", { color })).host)), "background");
      const swatches = [...text.matchAll(/class="pc-swatch" style=background:([^>]+)>/g)].map((m) => m[1]!.trim());
      expect(swatches, color).toHaveLength(SHORT_ROW);
      for (const s of swatches) expect(s.endsWith(swatches[0]!), color).toBe(true);
      return swatches[0]!;
    };
    expect(ground("#FF0000")).toMatch(/^#[0-9A-F]{6}$/i);
    expect(ground("#FF0000")).not.toBe(PATTERN_GROUND);
    expect(ground("#0000FF")).not.toBe(ground("#FF0000"));
    expect(ground("#RAINBOW")).toBe(PATTERN_GROUND);
  });

  it("leave Glow and When it is off no picture of the tile: the selected tile on the stage is the preview", () => {
    const { host } = tileHost(tile("light.desk"));
    const icon = onRow(flat(everyPane(host)), "icon");
    expect(icon).toContain("Glow color");
    expect(icon).not.toContain(`class="pc-tile"`);
    expect(icon).not.toContain("ts-big-pic");
    expect(icon).toContain(`class="field pc-seg-field"`);
    expect(icon).toContain("aria-label=When off");
  });
});

// ── the top card ─────────────────────────────────────────────────────────

describe("the top card", () => {
  it("shows the device over every tab, how a tap moves and asks under Interactions and when it shows under More", () => {
    const { host } = tileHost(tile("light.desk"));
    const at = (id: Parameters<typeof openPane>[1]) => { openPane(host.uiState, id); return partIds(flat(renderTileInspector(host))); };
    everyPane(host);
    expect(at("tap")).toEqual(["entity", "tapAnimation", "ask"]);
    expect(at("shows")).toEqual(["entity", "visibility", "action"]);
    expect(at("color")).toEqual(["entity", "color", "background", "border"]);
    expect(at("icon")).toEqual(["entity", "icon", "iconColor", "iconLook"]);
    expect(at("name")).toEqual(["entity", "text"]);
    expect(at("design")[0]).toBe("entity");
    const text = flat(everyPane(host));
    for (const [id, title] of [["entity", "Device"], ["color", "Tile color"], ["icon", "Icon"], ["iconColor", "Icon color"]] as const) {
      expect(part(text, id)).toMatch(new RegExp(`<section class="ts-sec ts-top-part" data-part=${id} aria-label=${title}>\\s*<div class="ts-top-lab">`));
    }
    for (const [id, title] of [["tapAnimation", "Tap animation"], ["ask", "Ask first"], ["visibility", "When it shows"]] as const) {
      expect(part(text, id)).toMatch(new RegExp(`^<section class="ts-sec ts-top-rows" data-part=${id} aria-label=${title}>\\s*<fieldset class="ts-body"`));
    }
  });

  it("offers Icon color for a tile with an icon, on One Look only", () => {
    const text = flat(everyPane(tileHost(tile("light.desk")).host));
    expect(part(text, "iconColor")).toContain(ICON_COLOR_NOTE);
    expect(part(text, "iconColor")).toContain(`title=${ICON_COLOR_DEFAULT_TITLE}`);
    // No icon, a photo in the icon's place, or the old look: nothing to color.
    const off = (t: WatchPageTile, oneLook = true) => {
      const { host } = tileHost(t);
      (host as { oneLook: boolean }).oneLook = oneLook;
      return tileInspectorParts(host).find((g) => g.group === "look")?.parts.includes("iconColor");
    };
    expect(off(tile("light.desk"))).toBe(true);
    expect(off(tile("light.desk", { icon: "" }))).toBe(false);
    expect(off(tile("light.desk", { iconPhotoId: "AAAAAAAA-0000-4000-8000-000000000001" }))).toBe(false);
    expect(off(tile("light.desk"), false)).toBe(false);
  });

  it("writes Icon color as glyphColorHex, marks it changed, and its Reset puts it back to Default", () => {
    const { host, draft } = tileHost(tile("light.desk", { color: "#2A9D8F" }));
    expect(watchTileInspectorPartChanged(host, "iconColor")).toBe(false);
    draft.apply(setWatchTileGlyphColor(draft.document, PAGE_ID, TILE_ID, "#ff1800"));
    expect(host.tile.glyphColorHex).toBe("#FF1800");
    expect(host.tile.color).toBe("#2A9D8F");
    expect(watchTileInspectorPartChanged(host, "iconColor")).toBe(true);
    // Solid only: a gradient or the rainbow changes nothing.
    expect(setWatchTileGlyphColor(draft.document, PAGE_ID, TILE_ID, "GRADIENT|#00FF00|#000000")).toBe(draft.document);
    expect(setWatchTileGlyphColor(draft.document, PAGE_ID, TILE_ID, "#RAINBOW")).toBe(draft.document);
    // The dot beside Icon color puts back Default: no key.
    expect(part(flat(everyPane(host)), "iconColor")).toContain("title=Put icon color back to its default");
    draft.apply(watchTileInspectorPartReset(host, "iconColor")!(draft.document));
    expect("glyphColorHex" in host.tile).toBe(false);
    expect(host.tile.color).toBe("#2A9D8F");
  });

  it("offers strong icon swatches, and the first Icon color turns Icon shadow on, which its switch turns off", () => {
    const { host, draft } = tileHost(tile("light.desk", { color: "#E9C46A", iconShadow: false }));
    const text = part(flat(everyPane(host)), "iconColor");
    for (const hex of ICON_COLOR_SWATCHES) expect(text).toContain(`title=${hex} aria-label=${hex}`);
    expect(text).toContain("Icon shadow");
    fire(everyPane(host), "title=#1C1C1E aria-label=#1C1C1E");
    expect(host.tile.glyphColorHex).toBe("#1C1C1E");
    expect(host.tile.iconShadow).toBe(true);
    // Off by hand, it stays off when the color changes.
    draft.apply(setWatchTileIconShadow(draft.document, PAGE_ID, TILE_ID, false));
    fire(everyPane(host), "title=#FFFFFF aria-label=#FFFFFF");
    expect(host.tile.glyphColorHex).toBe("#FFFFFF");
    expect(host.tile.iconShadow).toBe(false);
  });

  it("says an Icon color is hard to see on the tile's drawn fill", () => {
    // On a gold tile: salmon and red wash out, white, yellow and near black read.
    expect(iconColorHardToSee("#E29682", "#E9C46A")).toBe(true);
    expect(iconColorHardToSee("#FF3B30", "#E9C46A")).toBe(true);
    expect(iconColorHardToSee("#FFFFFF", "#E9C46A")).toBe(false);
    expect(iconColorHardToSee("#FFD60A", "#E9C46A")).toBe(false);
    expect(iconColorHardToSee("#1C1C1E", "#E9C46A")).toBe(false);
    // A gradient tile by its first color; no Icon color, or no plain tile color, says nothing.
    expect(iconColorHardToSee("#E29682", "GRADIENT|#E9C46A|#264653")).toBe(true);
    expect(iconColorHardToSee(undefined, "#E9C46A")).toBe(false);
    expect(iconColorHardToSee("#E29682", "#RAINBOW")).toBe(false);
    expect(iconColorHardToSee("#E29682", undefined)).toBe(false);
    const shown = (glyph: string, iconShadow: boolean) => part(flat(everyPane(tileHost(tile("light.desk", { color: "#E9C46A", glyphColorHex: glyph, iconShadow })).host)), "iconColor");
    // With Icon shadow off, the warning points at the switch beside it too.
    expect(shown("#E29682", false)).toContain(ICON_COLOR_HARD_TO_SEE_SHADOW_NOTE);
    expect(shown("#E29682", true)).toContain(ICON_COLOR_HARD_TO_SEE_NOTE);
    expect(shown("#E29682", true)).not.toContain(ICON_COLOR_HARD_TO_SEE_SHADOW_NOTE);
    expect(shown("#FFFFFF", false)).not.toContain("Hard to see");
  });

  it("gives each state a Tile color and an Icon color in the Icon card under One Look, and opens the icon colors from its chip", () => {
    // The inspector holds the states in the Look card (a different look for
    // each state, below); the Icon card keeps a row per state.
    const card = (h: TileSettingsHost) => renderTileSettings(h, { sections: ["icon"] });
    const { host } = tileHost(tile("light.desk", { stateGlyphColors: { on: "#FF3B30" }, usesStateIcons: true }));
    const text = flat(card(host));
    expect(text).toContain("aria-label=On tile color");
    expect(text).toContain("aria-label=On icon color");
    expect(text).toContain("title=On: icon #FF3B30");
    expect(text).not.toContain("title=The tile's icon color");
    fire(card(host), "aria-label=Off icon color");
    const open = flat(card(host));
    for (const hex of ICON_COLOR_SWATCHES) expect(open).toContain(`title=${hex} aria-label=${hex}`);
    expect(open).toContain("title=The tile's icon color");
    // The old look has one Color per state, as before.
    const old = tileHost(tile("light.desk", { usesStateIcons: true }));
    (old.host as { oneLook: boolean }).oneLook = false;
    const plain = flat(card(old.host));
    expect(plain).toContain("aria-label=On color");
    expect(plain).not.toContain("aria-label=On icon color");
    expect(plain).not.toContain("aria-label=On tile color");
  });

  it("holds No icon and Default inside the icon's dropdown, its switch to a photo beside it", () => {
    const { host } = tileHost(tile("light.desk"));
    const closed = part(flat(everyPane(host)), "icon");
    expect(closed).toContain(`<div class="ts-top-src">`);
    expect(closed).not.toContain(">No icon</button>");
    expect(closed).not.toContain(">Default</button>");
    host.symbols.toggle("pe:ts:symbol");
    const open = part(flat(everyPane(host)), "icon");
    const at = open.indexOf(`class="sym-browse sym-menu"`);
    expect(at).toBeGreaterThan(-1);
    const menu = open.slice(at);
    expect(menu.indexOf(">No icon</button>")).toBeGreaterThan(-1);
    expect(menu.indexOf(">Default</button>")).toBeGreaterThan(menu.indexOf(">No icon</button>"));
    expect(open.slice(0, at)).not.toContain(">No icon</button>");
  });

  it("offers the Rainbow swatch only while the tile holds a gradient or the rainbow", () => {
    const color = (extra: Record<string, unknown>) => part(flat(everyPane(tileHost(tile("light.desk", extra)).host)), "color");
    expect(color({ color: "#FF0000" })).not.toContain("aria-label=Rainbow");
    expect(color({ color: "GRADIENT|#FF0000|#0000FF" })).toContain("aria-label=Rainbow");
  });

  it("leads the swatch row with Solid and Gradient, a hairline, then Default", () => {
    const color = part(flat(everyPane(tileHost(tile("light.desk", { color: "#FF0000" })).host)), "color");
    const order = [`class="ts-swatches"`, ">Solid<", ">Gradient<", `class="ts-color-rule"`, ">Default</button>", "title=#"].map((m) => color.indexOf(m));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("names the single tap A tap, the menu's own label kept but hidden by the card", () => {
    const tap = part(flat(everyPane(tileHost(tile("http_action.bell")).host)), "tap");
    expect(tap).toContain(`<div class="ts-top-lab"><span>A tap</span></div>`);
    expect(tap).toContain("<span>Single tap</span>");
  });
});

// ── the cards under it ───────────────────────────────────────────────────

describe("the cards under the top card", () => {
  const GROUP_OF: Readonly<Record<string, TileInspectorGroup>> = {
    entity: "top", tap: "top", tapAnimation: "top", ask: "top", visibility: "top", size: "top",
    removed: "look", header: "look", color: "look", icon: "look", iconColor: "look", arrange: "look",
    text: "on", state: "on", iconLook: "on", glow: "on", whenOff: "on",
    background: "back", border: "back",
    phoneTile: "kind", special: "kind", control: "kind", dress: "kind", live: "kind", phone: "kind", target: "kind", opens: "kind", request: "kind", phoneExtras: "kind",
    action: "slide",
  };

  it("hold each part in one group, by the table", () => {
    expect(Object.fromEntries(TILE_INSPECTOR_PARTS)).toEqual(GROUP_OF);
    expect(TILE_INSPECTOR_PARTS).toHaveLength(Object.keys(GROUP_OF).length);
    // Tap animation stands right after the tap it belongs to.
    const ids = TILE_INSPECTOR_PARTS.map(([p]) => p);
    expect(ids.indexOf("tapAnimation")).toBe(ids.indexOf("tap") + 1);
    expect(TILE_INSPECTOR_GROUPS).toEqual(["top", "look", "on", "back", "kind", "slide"]);
  });

  it("draw every part of the groups, each once", () => {
    for (const id of ["light.desk", "lock.front_door", "camera.porch", "switch.fan"]) {
      const { host } = tileHost(tile(id));
      const drawn = [...flat(everyPane(host)).matchAll(/<section class="ts-sec[^"]*" data-part="?(\w+)/g)].map((m) => m[1]!);
      const all = tileInspectorParts(host).flatMap((g) => g.parts);
      // The glow and When it is off stand in the icon's lines; a style is a
      // design of its own.
      const inside: Partial<Record<TileInspectorPart, TileInspectorPart>> = { glow: "iconLook", whenOff: "iconLook" };
      for (const p of all.filter((one) => one !== "dress" && one !== "size")) expect(drawn, `${id} ${p}`).toContain(inside[p] ?? p);
      for (const p of new Set(drawn.filter((one) => one !== "entity" && one !== "state"))) expect(drawn.filter((one) => one === p), `${id} ${p}`).toHaveLength(1);
    }
  });
});

// ── the Solid and Gradient switch ────────────────────────────────────────

describe("the Solid and Gradient switch", () => {
  it("writes a gradient on Solid to Gradient, and a solid color on the way back", () => {
    const { host } = tileHost(tile("light.desk", { color: "#FF0000" }));
    const row = () => part(flat(everyPane(host)), "color");
    expect(row()).toContain("Solid");
    expect(row()).toContain("Gradient");
    fire(everyPane(host), ">Gradient</button>");
    const color = host.tile.color as string;
    expect(color).toMatch(/^GRADIENT\|#FF0000\|/);
    fire(everyPane(host), ">Solid</button>");
    expect(host.tile.color).toBe("#FF0000");
  });

  it("is not on a Clear photo tile, unless it holds a gradient so it can be put back", () => {
    const clear = { iconPhotoId: "photo-1", iconPhotoLook: "clear" };
    const color = (extra: Record<string, unknown>) => part(flat(everyPane(tileHost(tile("light.desk", extra)).host)), "color");
    expect(color({ ...clear, color: "#FF0000" })).not.toContain("ts-color-form");
    expect(color({ ...clear, color: "GRADIENT|#FF0000|#0000FF" })).toContain("ts-color-form");
    // Any other photo look, and a tile with no photo, keep it.
    expect(color({ iconPhotoId: "photo-1", color: "#FF0000" })).toContain("ts-color-form");
    expect(color({ color: "#FF0000" })).toContain("ts-color-form");
  });
});

// ── a different look for each state ──────────────────────────────────────

describe("a different look for each state", () => {
  // The page editor's pictures: a mark that names the state drawn.
  const shown: (string | undefined)[] = [];
  const extras = {
    lookStates: {
      face: (state: string | undefined) => `[face ${state ?? "own"}]` as unknown as ReturnType<typeof renderTileInspector>,
      show: (state: string | undefined) => { shown.push(state); },
    },
  } as NonNullable<Parameters<typeof renderTileInspector>[1]>;
  const draw = (t: WatchPageTile, pick?: string) => {
    const { host } = tileHost(t);
    if (pick !== undefined) setLookState(host, pick);
    return { host, text: flat(everyPane(host, extras)) };
  };

  it("is one switch under Color and under Icon, off for a tile with no state looks, with no strip", () => {
    const { host, text } = draw(tile("light.desk"));
    const m = lookStatesOf(host, extras)!;
    expect(m.on).toBe(false);
    expect(m.own).toBe(0);
    expect(m.picked).toBeUndefined();
    expect(text).toContain(`aria-label=${LOOK_STATES_TITLE}`);
    expect(text).toContain(`<span>${LOOK_STATES_SWITCH}</span>`);
    expect(text).not.toContain("ts-states-strip");
    // The states have no rows of their own under What is on the tile.
    expect(text).not.toContain("State icons and colors");
  });

  it("reads on while a state holds a look, and draws one tile per state after the tile's own", () => {
    const { host, text } = draw(tile("light.desk", { stateColors: { off: "#FF0000" }, usesStateIcons: true }));
    const m = lookStatesOf(host, extras)!;
    expect(m.on).toBe(true);
    expect(m.own).toBe(1);
    expect(text).toContain("ts-states-strip");
    expect(text).toContain(`[face own]`);
    expect(text).toContain(LOOK_STATES_EVERY);
    for (const row of m.rows) expect(text, row.key).toContain(`[face ${row.key}]`);
    // With no state picked the rows are the tile's own.
    expect(text).not.toContain("ts-state-part");
    expect(text).not.toContain("ts-state-tag");
  });

  it("gives the color and the icon rows to the picked state, under a tag that names it", () => {
    const { host, text } = draw(tile("light.desk", { stateColors: { off: "#FF0000" }, usesStateIcons: true }), "off");
    expect(lookStatesOf(host, extras)!.picked?.key).toBe("off");
    const parts = [...text.matchAll(/<section class="ts-sec ts-top-part ts-state-part" data-part=(\w+) data-state=off /g)].map((x) => x[1]);
    expect(parts).toEqual(expect.arrayContaining(["color", "icon"]));
    expect(text).toContain(`<span class="ts-state-tag">While Off</span>`);
    expect(text).toContain("Off has a look of its own.");
  });

  it("is not offered where the page editor hands no pictures in, or for a kind with no states", () => {
    const { host } = tileHost(tile("light.desk"));
    expect(lookStatesOf(host, {})).toBeUndefined();
    expect(flat(everyPane(host))).not.toContain("ts-states-part");
    expect(lookStatesOf(tileHost(tile("scene.movie")).host, extras)).toBeUndefined();
  });
});

// ── What is on the tile, as rows ─────────────────────────────────────────

/** One row of What is on the tile, to the next row or the end of its list. */
function onRow(text: string, id: string): string {
  const at = text.indexOf(`data-row=${id} `);
  if (at < 0) throw new Error(`no ${id} row`);
  const next = text.slice(at + 1).search(/<section class="ts-sec tp-lines|<\/fieldset>/);
  return text.slice(at, next < 0 ? undefined : at + 1 + next);
}

describe("What is on the tile, as rows", () => {
  it("gives the icon, the name and each part of the value a list of lines, each with its name", () => {
    const text = flat(everyPane(tileHost(tile("light.desk")).host));
    const ids = [...text.matchAll(/class="ts-sec tp-lines" data-part=\w+ data-row=(\S+)/g)].map((m) => m[1]!);
    expect(ids.slice(0, 2)).toEqual(["icon", "name"]);
    expect(ids.slice(2).length).toBeGreaterThan(0);
    expect(ids.slice(2).every((id) => id.startsWith("state:"))).toBe(true);
    const name = onRow(text, "name");
    for (const row of ["Weight", "Color", "Font size", "Name shadow"]) expect(name, row).toContain(row);
    const icon = onRow(text, "icon");
    for (const row of ["Fixed size", "Glow icon when on", "Glow color", "aria-label=When off"]) expect(icon, row).toContain(row);
  });

  it("folds what few change under one line, closed at first and kept as it was left", () => {
    const { host } = tileHost(tile("light.desk"));
    const at = (id: Parameters<typeof openPane>[1]) => { openPane(host.uiState, id); return renderTileInspector(host); };
    for (const [id, title, inside] of [["color", "Pattern, motion and border", "data-part=border "], ["icon", "Glow and more", "data-row=icon "], ["name", "Font, color and shadow", "data-row=name "], ["value", "Style, bar and shadow", "data-row=state:"]] as const) {
      expect(flat(at(id)), id).toContain(`<span>${title}</span>`);
      expect(flat(at(id)), id).not.toContain(inside);
      fire(at(id), `<span>${title}</span>`);
      expect(flat(at(id)), id).toContain(inside);
      fire(at(id), `<span>${title}</span>`);
      expect(flat(at(id)), id).not.toContain(inside);
    }
  });

  it("says why for a tile with no icon, in the icon's row", () => {
    const text = flat(everyPane(tileHost(tile("light.desk", { icon: "" })).host));
    expect(onRow(text, "icon")).toContain(NO_ICON_NOTE);
    // A tile with an icon has no such line.
    expect(onRow(flat(everyPane(tileHost(tile("light.desk")).host)), "icon")).not.toContain(NO_ICON_NOTE);
  });
});

describe("a short row of pictures", () => {
  const choices = ["none", "a", "b", "c", "d", "e", "f"].map((value) => ({ value }));
  const values = (picked: string | undefined) => shortRowChoices(choices, picked).map((c) => c.value);

  it("shows the first choices, and a picked choice from the rest in the last place every width shows", () => {
    expect(values("none")).toEqual(["none", "a", "b", "c", "d"]);
    expect(values("b")).toEqual(["none", "a", "b", "c", "d"]);
    expect(values("f")).toEqual(["none", "a", "b", "f", "d"]);
    // The last one shown is dropped first where the row is narrow: picked, it moves in.
    expect(values("d")).toEqual(["none", "a", "b", "d", "c"]);
    expect(values(undefined)).toHaveLength(SHORT_ROW);
  });

  it("draws Pattern and Motion as one row each with Show all last, which opens the rest in place", () => {
    const { host } = tileHost(tile("light.desk", { color: "#FF0000" }));
    const back = (text: string) => text.slice(text.indexOf(`data-group="back"`));
    let text = back(flat(everyPane(host)));
    const count = (t: string, cls: string) => [...t.matchAll(new RegExp(`class="pc-swatch${cls}`, "g"))].length;
    // Five patterns and five effects, each row ending in Show all.
    expect(count(text, `" `)).toBe(SHORT_ROW);
    expect(count(text, ` pc-fx `)).toBe(SHORT_ROW);
    expect([...text.matchAll(/class="pc-opt pc-more" aria-expanded=false/g)]).toHaveLength(2);
    expect(text).toContain("Show all");
    // The thumbs stand on the tile's own color, never on the neutral gray.
    expect(text).not.toContain(PATTERN_GROUND);
    handler(everyPane(host), "Show all 19 choices")({});
    text = back(flat(everyPane(host)));
    expect(count(text, `" `)).toBe(19);
    expect(text).toContain("Show less");
    expect(count(text, ` pc-fx `)).toBe(SHORT_ROW);
  });
});

// ── the tabs ─────────────────────────────────────────────────────────────

describe("the tabs", () => {
  const tabsOf = (text: string) => [...text.matchAll(/role="tab" class=(on|) [\s\S]*?@click=>([^<]*)/g)].map((m) => [m[2]!, m[1] === "on"]);
  const menu = { strings: [`<div class="the-menu"></div>`], values: [] };

  it("are Design, Customize, Interactions and More, on Design at first", () => {
    const { host } = tileHost(tile("light.desk"));
    expect(tabsOf(flat(renderTileInspector(host)))).toEqual([["Design", true], ["Customize", false], ["Interactions", false], ["More", false]]);
    // The kind's own settings lead where it has some.
    expect(tabsOf(flat(renderTileInspector(tileHost(tile("camera.porch")).host)))[0]).toEqual(["Camera", true]);
  });

  it("open at the part a jump asks for, and the line it waits under", () => {
    const opened = (p: TileInspectorPart) => {
      const { host } = tileHost(tile("light.desk"));
      openPaneOf(host.uiState, p);
      return partIds(flat(renderTileInspector(host)));
    };
    for (const p of ["tapAnimation", "ask", "visibility", "color", "icon", "iconColor", "text", "state", "border", "background", "iconLook", "action"] as const) expect(opened(p), p).toContain(p);
  });

  it("hold the four slides and the Quick menu under Watch shortcuts, at the foot of More", () => {
    const { host } = tileHost(tile("light.desk"));
    const extras = { quickMenu: () => menu as never };
    openPane(host.uiState, "shows");
    const shut = flat(renderTileInspector(host, extras));
    expect(shut.indexOf("data-part=visibility ")).toBeGreaterThan(-1);
    expect(shut.indexOf("<span>Watch shortcuts</span>")).toBeGreaterThan(shut.indexOf("data-part=visibility "));
    expect(shut).not.toContain("the-menu");
    fire(renderTileInspector(host, extras), "<span>Watch shortcuts</span>");
    const open = flat(renderTileInspector(host, extras));
    expect(open).toContain(TILE_SLIDE_HINT);
    expect(partIds(open)).toContain("action");
    expect(open).toContain(`>${TILE_QUICK_MENU_TITLE}</h5>`);
    expect(open).toContain(TILE_QUICK_MENU_HINT);
    expect(open).toContain("the-menu");
    expect(flat(everyPane(tileHost(tile("light.desk")).host))).not.toContain(TILE_QUICK_MENU_HINT);
  });
});
