// The tile inspector's groups (`renderTileInspector`, tile-settings.ts):
// which section reads as changed from its defaults (the blue dot, Reset, and
// its group's count), what each section's Reset puts back and what it
// leaves, the rows hidden where they cannot do anything, and the light
// pictures of choices that are not about the tile's color.
//
// No DOM: the settings are drawn to their Lit templates and read as text,
// and a button is pressed by calling the handler its template holds.

import { describe, expect, it } from "vitest";

import { SymbolBrowser } from "../src/symbols.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { NO_ICONS, type TileSettingsHost } from "../src/watch-pages/editor-host.js";
import type { WatchPage, WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";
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
  ROW_OFF_WORDS,
  SHORT_ROW,
  shortRowChoices,
  TILE_INSPECTOR_GROUP_WORDS,
  TILE_INSPECTOR_GROUPS,
  TILE_INSPECTOR_PARTS,
  type TileInspectorGroup,
  type TileInspectorPart,
  renderTileInspector,
  renderTileSettings,
  openTileFoldOf,
  TILE_PART_CARD_WORDS,
  TILE_QUICK_MENU_HINT,
  TILE_DOES_TITLE,
  TILE_LOOKS_TITLE,
  TILE_QUICK_MENU_NOW,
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

/** The lead of the Look card: the large parts before its two runs. */
const lookLead = (text: string): string => {
  const at = text.indexOf(`<div class="ts-top ts-look-lead">`);
  if (at < 0) throw new Error("no lead");
  return text.slice(at, text.indexOf(`<section class="ts-run `, at));
};

/** The top card of a markup, to the first card under it. */
const topCard = (text: string): string => text.slice(text.indexOf(`<section class="ts-top" `), text.indexOf(`<div class="ts-cards">`));

/** The cards under the top card. */
const cards = (text: string): string => text.slice(text.indexOf(`<div class="ts-cards">`));

/** The part ids of a markup, in the order they stand. */
const partIds = (text: string): string[] => [...text.matchAll(/<section class="ts-sec[^"]*" data-part=(\w+) /g)].map((m) => m[1]!);

const changed = (t: WatchPageTile, p: TileInspectorPart) => watchTileInspectorPartChanged(tileHost(t).host, p);

// ── the kind's card ──────────────────────────────────────────────────────

describe("the tile's own kind's card", () => {
  /** The kind card of a markup, to the next card. */
  const kindCard = (text: string): string => {
    const at = text.indexOf(`<section class="ts-kind" `);
    if (at < 0) throw new Error("no kind card");
    const end = text.indexOf(`<section class="ts-grp`, at);
    return text.slice(at, end < 0 ? undefined : end);
  };

  it("stands a camera's own card after the Look card, titled Camera and tagged, its iPhone key under a smaller heading of its own", () => {
    const { host } = tileHost(tile("camera.porch"));
    const iphone = Object.create(host, { device: { value: "iphone" } }) as TileSettingsHost;
    const text = flat(renderTileInspector(iphone));
    const group = text.indexOf(`<section class="ts-grp ts-groups" data-group="kind" aria-label=Camera>`);
    expect(group).toBeGreaterThan(-1);
    const card = kindCard(text.slice(group));
    expect(card).toMatch(/^<section class="ts-kind" data-kind=camera aria-label=Camera>\s*<div class="ts-sec-h ts-kind-h"><h4>Camera<\/h4><span class="ts-kind-tag">This tile<\/span>/);
    // The Camera task stands under the card's own heading; the iPhone key
    // keeps a smaller one, with its iPhone tag.
    expect(card).toMatch(/<section class="ts-sec" data-part=special aria-label=Camera>\s*<div class="sec-b ts-sec-b">/);
    expect(card).toMatch(/<section class="ts-sec" data-part=phone aria-label=[^>]+>\s*<div class="ts-sec-h ts-sec-sub"><h5>[^<]+<\/h5><span class="ts-dev-tag"/);
    // What it controls, the tap and its animation stand in the top card, not
    // in the kind's card; the card stands after Look and before Hold and slide.
    for (const id of ["entity", "tap", "tapAnimation"]) {
      expect(topCard(text), id).toContain(`data-part=${id} `);
      expect(card, id).not.toContain(`data-part=${id} `);
    }
    expect(group).toBeGreaterThan(text.indexOf(`data-group="look"`));
    expect(text.indexOf(`data-group="slide"`)).toBeGreaterThan(group);
  });

  it("is left out where the tile's kind holds nothing of its own", () => {
    expect(flat(renderTileInspector(tileHost(tile("group.desk")).host))).not.toContain(`class="ts-kind"`);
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

  it("marks the section or the row with the dot, a section with Reset, and the Look card with the count", () => {
    const { host } = tileHost(tile("light.desk", { iconSizeOverride: 30, borderStyle: "line", iconTapAnimation: "bounce" }));
    const text = flat(renderTileInspector(host));
    // A row of What is on the tile carries the dot after its name.
    expect(onRow(text, "icon")).toContain(`<b>Icon</b><span class="ts-dot" title="Not the default"></span>`);
    expect(onRow(text, "name")).not.toContain("ts-dot");
    expect(part(text, "border")).toContain(`<h4>Border</h4><span class="ts-dot"`);
    expect(part(text, "border")).toContain(`>Reset</button>`);
    // The Look card counts the icon and the border; the top card counts nothing.
    expect(text).toMatch(/data-group="look" [^]*?<div class="ts-grp-h"><h3 class="ts-grp-t">Look<\/h3><span class="ts-grp-n"><i aria-hidden="true"><\/i>2 changed<\/span>/);
    expect(topCard(text)).not.toContain("ts-grp-n");
    // Tap animation stands in the top card, with a Reset of its own.
    expect(part(text, "tapAnimation")).toContain(`class="ts-sec-reset ts-top-reset"`);
    // The border's own Reset at the foot of its rows is the heading's now.
    expect(part(text, "border")).toContain(`class="ts-after ts-reset"`);
  });

  it("marks a part of the top card with a dot that puts it back, and only a changed one", () => {
    const { host } = tileHost(tile("light.desk", { color: "#FF0000" }));
    const text = flat(renderTileInspector(host));
    expect(part(text, "color")).toContain(`class="ts-dot ts-dot-btn" title=Put tile color back to its default`);
    expect(part(text, "icon")).not.toContain("ts-dot");
    fire(renderTileInspector(host), "title=Put tile color back to its default");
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
    fire(renderTileInspector(host), "title=Put border back to its defaults");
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
    const text = flat(renderTileInspector(host));
    const icon = onRow(text, "icon");
    expect(icon).toContain(`<div class="ts-row-off keep">${NO_ICON_NOTE}</div>`);
    for (const row of ["Icon size", "Icon shadow", "Glow icon when on", "data-cell="]) expect(icon, row).not.toContain(row);
    expect(text).not.toContain("Animate while on");
    // Under More only When it is off stays: the glow's own rows are gone too.
    handler(renderTileInspector(host), "More settings of the icon")({});
    const open = onRow(flat(renderTileInspector(host)), "icon");
    expect(open).toContain("aria-label=When off");
    expect(open).not.toContain("Glow color");
    expect(open).not.toContain("Animate while on");
    // A card says it for the glow in a line of its own.
    expect(flat(renderTileSettings(host, { sections: ["icon"] }))).toContain(NO_ICON_GLOW_NOTE);
  });

  it("keeps them while a state has an icon of its own, which the renderer draws first", () => {
    const stateIcon = tile("light.desk", { icon: "", stateIcons: { on: "lightbulb.fill" } });
    expect(watchTileDrawsNoIcon(stateIcon)).toBe(false);
    const icon = onRow(flat(renderTileInspector(tileHost(stateIcon).host)), "icon");
    expect(icon).not.toContain(NO_ICON_NOTE);
    expect(icon).toContain("Icon size");
    expect(icon).toContain("Icon shadow");
    expect(icon).toContain("Glow icon when on");
  });

  it("Show name off greys the name's row, its switch kept and its size, weight, design, shadow and color gone", () => {
    const hidden = tile("light.desk", { showLabel: false });
    expect(watchTileLabelDrawn(hidden)).toBe(false);
    const { host } = tileHost(hidden);
    const text = flat(renderTileInspector(host));
    expect(text).toContain(`<div class="ts-row off" data-row=name `);
    const name = onRow(text, "name");
    expect(name).toContain("Show the name on the tile");
    expect(name).toContain(ROW_OFF_WORDS);
    for (const row of ["Font size", "Weight", "Design", "Name shadow", "Name color", "ts-row-more"]) expect(name, row).not.toContain(row);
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
    let name = onRow(flat(renderTileInspector(host)), "name");
    expect(name).not.toContain("Show the name on the tile");
    expect(name).not.toContain(ROW_OFF_WORDS);
    for (const row of ["Font size", "Weight", "Name color"]) expect(name, row).toContain(row);
    handler(renderTileInspector(host), "More settings of the name")({});
    name = onRow(flat(renderTileInspector(host)), "name");
    expect(name).toContain("Name shadow");
    expect(host.tile.showLabel).toBe(false);
    // Showing its reply elsewhere, the tile's own Show name is back.
    expect(onRow(flat(renderTileInspector(tileHost(tile("http_action.x")).host)), "name")).toContain("Show the name on the tile");
  });

  it("drops Tap animation from a tile that draws no icon, keeping what it holds", () => {
    const parts = (t: WatchPageTile) => tileInspectorParts(tileHost(t).host).flatMap((g) => g.parts);
    const none = tile("light.desk", { icon: "", iconTapAnimation: "replace" });
    expect(parts(none)).not.toContain("tapAnimation");
    expect(flat(renderTileInspector(tileHost(none).host))).not.toContain("Tap animation");
    expect(tileHost(none).host.tile.iconTapAnimation).toBe("replace");
    // The same in a card.
    expect(flat(renderTileSettings(tileHost(none).host, { sections: ["icon"] }))).not.toContain("Tap animation");
    expect(flat(renderTileSettings(tileHost(tile("light.desk")).host, { sections: ["icon"] }))).toContain("Tap animation");
    // An icon of its own, or a state's, brings it back.
    expect(parts(tile("light.desk", { iconTapAnimation: "replace" }))).toContain("tapAnimation");
    expect(parts(tile("light.desk", { icon: "", stateIcons: { on: "lightbulb.fill" } }))).toContain("tapAnimation");
  });

  it("shows the border's Thickness and Glow for Animate as for Line, the app drawing both on a moving border", () => {
    const border = (extra: Record<string, unknown>) => part(flat(renderTileInspector(tileHost(tile("light.desk", extra)).host)), "border");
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
    const text = flat(renderTileInspector(tileHost(tile("light.desk", { stateValueLabelStyle: "Pill" })).host));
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
      const text = part(flat(renderTileInspector(tileHost(tile("light.desk", { color })).host)), "background");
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
    handler(renderTileInspector(host), "More settings of the icon")({});
    const icon = onRow(flat(renderTileInspector(host)), "icon");
    expect(icon).toContain("Glow color");
    expect(icon).not.toContain(`class="pc-tile"`);
    expect(icon).not.toContain("ts-big-pic");
    expect(icon).toContain(`class="field pc-seg-field"`);
    expect(icon).toContain("aria-label=When off");
  });
});

// ── the top card ─────────────────────────────────────────────────────────

describe("the top card", () => {
  it("draws its parts in order, Device, A tap, Tap animation, Ask first and When it shows, and none of them in the cards", () => {
    const text = flat(renderTileInspector(tileHost(tile("light.desk")).host));
    const top = partIds(topCard(text));
    expect(top).toEqual(["entity", "tap", "tapAnimation", "ask", "visibility"]);
    const rest = partIds(cards(text));
    for (const id of top) expect(rest, id).not.toContain(id);
    // Device and A tap are large, a title on the left; the rest keep their rows' own titles.
    for (const [id, title] of [["entity", "Device"], ["tap", "A tap"]] as const) {
      expect(part(text, id)).toMatch(new RegExp(`<section class="ts-sec ts-top-part" data-part=${id} aria-label=${title}>\\s*<div class="ts-top-lab">`));
    }
    for (const [id, title] of [["tapAnimation", "Tap animation"], ["ask", "Ask first"], ["visibility", "When it shows"]] as const) {
      expect(part(text, id)).toMatch(new RegExp(`^<section class="ts-sec ts-top-rows" data-part=${id} aria-label=${title}>\\s*<fieldset class="ts-body"`));
    }
  });

  it("stands Device beside A tap, and leads the Look card with Tile color, Icon and Icon color each on a row, and Layout on its own", () => {
    const text = flat(renderTileInspector(tileHost(tile("light.desk")).host));
    // A row's parts, up to the first part that stands on no row of its own.
    const rows = (from: string) => from.split(`<div class="ts-top-row `).slice(1).map((r) => {
      const off = r.search(/<section class="ts-sec (ts-top-rows"|ts-top-part" data-part=arrange )/);
      return partIds(r.slice(0, off >= 0 ? off : undefined));
    });
    expect(rows(topCard(text))).toEqual([["entity", "tap"]]);
    const lead = lookLead(text);
    expect(rows(lead)).toEqual([["color"], ["icon"], ["iconColor"]]);
    expect(partIds(lead)).toEqual(["color", "icon", "iconColor", "arrange"]);
    for (const [id, title] of [["color", "Tile color"], ["icon", "Icon"], ["iconColor", "Icon color"], ["arrange", "Layout"]] as const) {
      expect(part(text, id)).toMatch(new RegExp(`<section class="ts-sec ts-top-part" data-part=${id} aria-label=${title}>\\s*<div class="ts-top-lab">`));
    }
  });

  it("offers Icon color in the Look card's lead, for a tile with an icon, on One Look only", () => {
    const text = flat(renderTileInspector(tileHost(tile("light.desk")).host));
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
    expect(part(flat(renderTileInspector(host)), "iconColor")).toContain("title=Put icon color back to its default");
    draft.apply(watchTileInspectorPartReset(host, "iconColor")!(draft.document));
    expect("glyphColorHex" in host.tile).toBe(false);
    expect(host.tile.color).toBe("#2A9D8F");
  });

  it("offers strong icon swatches, and the first Icon color turns Icon shadow on, which its switch turns off", () => {
    const { host, draft } = tileHost(tile("light.desk", { color: "#E9C46A", iconShadow: false }));
    const text = part(flat(renderTileInspector(host)), "iconColor");
    for (const hex of ICON_COLOR_SWATCHES) expect(text).toContain(`title=${hex} aria-label=${hex}`);
    expect(text).toContain("Icon shadow");
    fire(renderTileInspector(host), "title=#1C1C1E aria-label=#1C1C1E");
    expect(host.tile.glyphColorHex).toBe("#1C1C1E");
    expect(host.tile.iconShadow).toBe(true);
    // Off by hand, it stays off when the color changes.
    draft.apply(setWatchTileIconShadow(draft.document, PAGE_ID, TILE_ID, false));
    fire(renderTileInspector(host), "title=#FFFFFF aria-label=#FFFFFF");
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
    const shown = (glyph: string, iconShadow: boolean) => part(flat(renderTileInspector(tileHost(tile("light.desk", { color: "#E9C46A", glyphColorHex: glyph, iconShadow })).host)), "iconColor");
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

  it("puts the head first, as the page editor hands it in", () => {
    const text = flat(renderTileInspector(tileHost(tile("light.desk")).host, { head: { strings: [`<div class="the-head"></div>`], values: [] } as never }));
    expect(topCard(text).indexOf(`class="the-head"`)).toBeLessThan(topCard(text).indexOf("data-part=entity"));
  });

  it("holds No icon and Default inside the icon's dropdown, its switch to a photo beside it", () => {
    const { host } = tileHost(tile("light.desk"));
    const closed = part(flat(renderTileInspector(host)), "icon");
    expect(closed).toContain(`<div class="ts-top-src">`);
    expect(closed).not.toContain(">No icon</button>");
    expect(closed).not.toContain(">Default</button>");
    host.symbols.toggle("pe:ts:symbol");
    const open = part(flat(renderTileInspector(host)), "icon");
    const at = open.indexOf(`class="sym-browse sym-menu"`);
    expect(at).toBeGreaterThan(-1);
    const menu = open.slice(at);
    expect(menu.indexOf(">No icon</button>")).toBeGreaterThan(-1);
    expect(menu.indexOf(">Default</button>")).toBeGreaterThan(menu.indexOf(">No icon</button>"));
    expect(open.slice(0, at)).not.toContain(">No icon</button>");
  });

  it("offers the Rainbow swatch only while the tile holds a gradient or the rainbow", () => {
    const color = (extra: Record<string, unknown>) => part(flat(renderTileInspector(tileHost(tile("light.desk", extra)).host)), "color");
    expect(color({ color: "#FF0000" })).not.toContain("aria-label=Rainbow");
    expect(color({ color: "GRADIENT|#FF0000|#0000FF" })).toContain("aria-label=Rainbow");
  });

  it("leads the swatch row with Solid and Gradient, a hairline, then Default", () => {
    const color = part(flat(renderTileInspector(tileHost(tile("light.desk", { color: "#FF0000" })).host)), "color");
    const order = [`class="ts-swatches"`, ">Solid<", ">Gradient<", `class="ts-color-rule"`, ">Default</button>", "title=#"].map((m) => color.indexOf(m));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("names the single tap A tap, the menu's own label kept but hidden by the card", () => {
    const tap = part(flat(renderTileInspector(tileHost(tile("light.desk")).host)), "tap");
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

  it("are the Look card, with its two runs, and Hold and slide, which starts folded", () => {
    const text = cards(flat(renderTileInspector(tileHost(tile("lock.front_door")).host)));
    const drawn = [...text.matchAll(/<section class="ts-grp[^"]*" data-group="(\w+)" aria-label=([^>]+?)(?: \?data-open=\w+)?>\s*<div class="ts-grp-h[^"]*"[^>]*>\s*<h3 class="ts-grp-t">([^<]+)<\/h3>/g)];
    expect(drawn.map((m) => m[3])).toEqual(["Look", "Hold and slide"]);
    for (const m of drawn) expect(TILE_INSPECTOR_GROUP_WORDS[m[1] as "look" | "slide"].title).toBe(m[3]);
    const runs = [...text.matchAll(/<section class="ts-run ts-groups" data-group=(\w+) aria-label=[^>]+>\s*<div class="ts-run-h"><h4 class="ts-run-t">([^<]+)<\/h4>/g)];
    expect(runs.map((m) => m[2])).toEqual(["What is on the tile", "Background and effects"]);
    for (const m of runs) expect(TILE_INSPECTOR_GROUP_WORDS[m[1] as "on" | "back"].title).toBe(m[2]);
    // Hold and slide is folded until asked for: its line says what it does, and its rows are not drawn.
    expect(text).toContain(`<span class="ts-fold-sum">`);
    expect(text).toContain(`aria-expanded=false`);
    expect(text).not.toContain("data-part=action");
  });

  it("draw every part of the groups for a light, in the table's order, What is on the tile as rows", () => {
    const { host } = tileHost(tile("light.desk"));
    const text = flat(renderTileInspector(host));
    const groups = tileInspectorParts(host);
    const of = (id: TileInspectorGroup) => groups.find((g) => g.group === id)?.parts ?? [];
    // The lead and Background and effects stand as sections. Hold and slide
    // starts folded, so its part is not drawn.
    expect(partIds(cards(text))).toEqual([...of("look"), ...of("back"), ...of("kind")]);
    expect(partIds(cards(text))).toEqual(["color", "icon", "iconColor", "arrange", "background", "border", "control", "dress"]);
    // What is on the tile is rows: the icon's (its look, its glow and When it
    // is off), the name's, then a row for each State card.
    expect(of("on")).toEqual(["text", "state", "iconLook", "glow", "whenOff"]);
    const on = text.slice(text.indexOf("data-group=on "), text.indexOf("data-group=back "));
    const rows = [...on.matchAll(/<div class="ts-row [^"]*" data-row=(\S+) data-part=(\w+) /g)].map((m): [string, string] => [m[1]!, m[2]!]);
    expect(rows.slice(0, 2)).toEqual([["icon", "iconLook"], ["name", "text"]]);
    expect(rows.slice(2).length).toBeGreaterThan(0);
    for (const [id, p] of rows.slice(2)) {
      expect(id.startsWith("state:"), id).toBe(true);
      expect(p, id).toBe("state");
    }
    expect(onRow(text, "icon")).toContain("Glow icon when on");
  });

  it("count a changed part on the card, the top card's parts on none", () => {
    const text = flat(renderTileInspector(tileHost(tile("lock.front_door", { borderStyle: "line", color: "#FF0000" })).host));
    expect(topCard(text)).not.toContain("ts-grp-n");
    // The Look card counts every changed part it holds: the border and the color.
    expect(text).toMatch(/<h3 class="ts-grp-t">Look<\/h3><span class="ts-grp-n"><i aria-hidden="true"><\/i>2 changed<\/span>/);
  });
});

// ── the Solid and Gradient switch ────────────────────────────────────────

describe("the Solid and Gradient switch", () => {
  it("writes a gradient on Solid to Gradient, and a solid color on the way back", () => {
    const { host } = tileHost(tile("light.desk", { color: "#FF0000" }));
    const row = () => part(flat(renderTileInspector(host)), "color");
    expect(row()).toContain("Solid");
    expect(row()).toContain("Gradient");
    fire(renderTileInspector(host), ">Gradient</button>");
    const color = host.tile.color as string;
    expect(color).toMatch(/^GRADIENT\|#FF0000\|/);
    fire(renderTileInspector(host), ">Solid</button>");
    expect(host.tile.color).toBe("#FF0000");
  });

  it("is not on a Clear photo tile, unless it holds a gradient so it can be put back", () => {
    const clear = { iconPhotoId: "photo-1", iconPhotoLook: "clear" };
    const color = (extra: Record<string, unknown>) => part(flat(renderTileInspector(tileHost(tile("light.desk", extra)).host)), "color");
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
    return { host, text: flat(renderTileInspector(host, extras)) };
  };

  it("is one switch in the Look card, off for a tile with no state looks, with no strip", () => {
    const { host, text } = draw(tile("light.desk"));
    const m = lookStatesOf(host, extras)!;
    expect(m.on).toBe(false);
    expect(m.own).toBe(0);
    expect(m.picked).toBeUndefined();
    const look = text.slice(text.indexOf(`data-group="look"`));
    expect(look).toContain(`aria-label=${LOOK_STATES_TITLE}`);
    expect(look).toContain(`<span>${LOOK_STATES_SWITCH}</span>`);
    expect(look).not.toContain("ts-states-strip");
    // The switch leads the Look card, before Tile color.
    expect(look.indexOf("ts-states-part")).toBeLessThan(look.indexOf("data-part=color"));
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
    // The lead keeps its parts in the table's order.
    expect(partIds(cards(text)).slice(0, 3)).toEqual(["color", "icon", "iconColor"]);
  });

  it("is not offered where the page editor hands no pictures in, or for a kind with no states", () => {
    const { host } = tileHost(tile("light.desk"));
    expect(lookStatesOf(host, {})).toBeUndefined();
    expect(flat(renderTileInspector(host))).not.toContain("ts-states-part");
    expect(lookStatesOf(tileHost(tile("scene.movie")).host, extras)).toBeUndefined();
  });
});

// ── What is on the tile, as rows ─────────────────────────────────────────

/** One row of What is on the tile, to the next row or the end of its list. */
function onRow(text: string, id: string): string {
  const at = text.indexOf(`data-row=${id} `);
  if (at < 0) throw new Error(`no ${id} row`);
  const next = text.slice(at + 1).search(/<div class="ts-row |<\/fieldset>/);
  return text.slice(at, next < 0 ? undefined : at + 1 + next);
}

describe("What is on the tile, as rows", () => {
  it("draws one row for the icon, the name and each State card, under Style, Color and Size", () => {
    const text = flat(renderTileInspector(tileHost(tile("light.desk")).host));
    const on = text.slice(text.indexOf(`data-group=on`));
    const ids = [...on.matchAll(/class="ts-row [^"]*" data-row=(\S+)/g)].map((m) => m[1]);
    expect(ids.slice(0, 2)).toEqual(["icon", "name"]);
    expect(ids.filter((id) => id!.startsWith("state:")).length).toBeGreaterThan(0);
    expect(on).toContain("<span>Style</span><span>Color</span><span>Size</span>");
    // No part of the run stands as a section of its own.
    for (const gone of ["<h4>Name</h4>", "<h4>State</h4>", "<h4>Glow</h4>", "<h4>When it is off</h4>"]) expect(on).not.toContain(gone);
  });

  it("puts the name's weight, color and size in its row, and its design and shadow under More", () => {
    const { host } = tileHost(tile("light.desk"));
    let name = onRow(flat(renderTileInspector(host)), "name");
    expect(name).toContain("Weight");
    expect(name).toContain("ts-well");
    expect(name).toContain("Font size");
    expect(name).not.toContain("Design");
    expect(name).not.toContain("Name shadow");
    handler(renderTileInspector(host), "More settings of the name")({});
    name = onRow(flat(renderTileInspector(host)), "name");
    expect(name).toContain("Design");
    expect(name).toContain("Name shadow");
    expect(name).toContain("aria-expanded=true");
  });

  it("says Not on the tile for a name that is switched off, and keeps its switch", () => {
    const name = onRow(flat(renderTileInspector(tileHost(tile("light.desk", { showLabel: false })).host)), "name");
    expect(name).toContain(ROW_OFF_WORDS);
    expect(name).toContain("Show the name on the tile");
    expect(name).not.toContain("ts-well");
    expect(name).not.toContain("ts-row-more");
  });

  it("holds Glow and Shadow in the icon's row, and the glow's own settings and When off under More", () => {
    const { host } = tileHost(tile("light.desk"));
    let icon = onRow(flat(renderTileInspector(host)), "icon");
    expect(icon).toContain("Glow icon when on");
    expect(icon).toContain("Icon shadow");
    expect(icon).toContain("Icon size");
    expect(icon).not.toContain("Glow color");
    handler(renderTileInspector(host), "More settings of the icon")({});
    icon = onRow(flat(renderTileInspector(host)), "icon");
    expect(icon).toContain("Glow color");
    expect(icon).toContain("aria-label=When off");
  });

  it("says why for a tile with no icon, in the icon's row", () => {
    const text = flat(renderTileInspector(tileHost(tile("light.desk", { icon: "" })).host));
    expect(onRow(text, "icon")).toContain(NO_ICON_NOTE);
    // A tile with an icon has no such line.
    expect(onRow(flat(renderTileInspector(tileHost(tile("light.desk")).host)), "icon")).not.toContain(NO_ICON_NOTE);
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
    const back = (text: string) => text.slice(text.indexOf(`data-group=back`));
    let text = back(flat(renderTileInspector(host)));
    const count = (t: string, cls: string) => [...t.matchAll(new RegExp(`class="pc-swatch${cls}`, "g"))].length;
    // Five patterns and five effects, each row ending in Show all.
    expect(count(text, `" `)).toBe(SHORT_ROW);
    expect(count(text, ` pc-fx `)).toBe(SHORT_ROW);
    expect([...text.matchAll(/class="pc-opt pc-more" aria-expanded=false/g)]).toHaveLength(2);
    expect(text).toContain("Show all");
    // The thumbs stand on the tile's own color, never on the neutral gray.
    expect(text).not.toContain(PATTERN_GROUND);
    handler(renderTileInspector(host), "Show all 19 choices")({});
    text = back(flat(renderTileInspector(host)));
    expect(count(text, `" `)).toBe(19);
    expect(text).toContain("Show less");
    expect(count(text, ` pc-fx `)).toBe(SHORT_ROW);
  });
});

// ── the side card's one list ─────────────────────────────────────────────

describe("the side card's one list", () => {
  const menu = { strings: [`<div class="the-menu"></div>`], values: [] };
  const listed = (host: TileSettingsHost, head?: unknown, quick = true) => flat(renderTileInspector(host, {
    tabs: true, ...(head === undefined ? {} : { head: head as never }), ...(quick ? { quickMenu: () => menu as never } : {}),
  }));
  /** Under the head: the list of sections, to the foot or the end. */
  const panel = (text: string): string => {
    const at = text.indexOf(`<div class="ts-tab-panel" data-tab="all">`);
    if (at < 0) throw new Error("no panel");
    const end = text.indexOf(`<div class="ts-head-side `, at);
    return text.slice(at, end < 0 ? undefined : end);
  };
  /** Above the list: the head and what the tile controls. */
  const above = (text: string): string => text.slice(text.indexOf(`<section class="ts-top ts-tab-head"`), text.indexOf(`<div class="ts-tab-panel"`));
  /** The sections' keys, in order. */
  const folds = (text: string): string[] => [...text.matchAll(/data-fit=tile-fold:(\w+) /g)].map((m) => m[1]!);
  /** One section, from its own tag to the next section's. */
  const fold = (text: string, key: string): string => {
    const at = text.indexOf(`data-fit=tile-fold:${key} `);
    if (at < 0) throw new Error(`no ${key}`);
    const from = text.lastIndexOf("<section class=ff", at);
    const next = text.indexOf("<section class=ff ", at);
    return text.slice(from, next < 0 ? undefined : next);
  };
  /** The look's cards, as [card, title, changed]. */
  const cards = (text: string): [string, string, boolean][] =>
    [...text.matchAll(/<section class=ts-part(?: full)? data-p=(\w+) [^>]*>\s*<h4 class="ts-part-h">[\s\S]*?<span>([^<]+)<\/span>(<i class="ts-dot")?/g)].map((m) => [m[1]!, m[2]!, m[3] !== undefined]);
  /** One look card, to the next card or the end of the look. */
  const card = (text: string, id: string): string => {
    const at = text.indexOf(`<section class=ts-part`, text.indexOf(`data-p=${id} `) - 40);
    const next = text.indexOf(`<section class=ts-part`, at + 1);
    return text.slice(at, next < 0 ? undefined : next);
  };

  it("opens the section each part stands in, and none for Device", () => {
    const openedBy = (p: TileInspectorPart): string[] => {
      const ui = new Map<string, unknown>();
      openTileFoldOf(ui, p);
      return [...ui.keys()];
    };
    expect(openedBy("entity")).toEqual([]);
    for (const [p, key] of [
      ["tap", "tap"], ["tapAnimation", "tap"], ["ask", "tap"], ["visibility", "tap"], ["size", "tap"],
      ["color", "look"], ["icon", "look"], ["arrange", "look"], ["text", "look"], ["state", "look"], ["border", "look"], ["background", "look"], ["special", "kind"],
    ] as const) {
      expect(openedBy(p), p).toEqual([`tile-fold:${key}`]);
    }
    // Hold and slide's rows open under What it does, so both open.
    expect(openedBy("action")).toEqual(["tile-fold:slide", "tile-fold:tap"]);
  });

  it("draws the head, then Device, above two sections: What it does, with a line each for Quick menu and Hold and slide, then How it looks", () => {
    const { host } = tileHost(tile("group.desk"));
    const head = { strings: [`<div class="the-head"></div>`], values: [] };
    const text = listed(host, head);
    expect(text).not.toContain(`<div class="ts-cards">`);
    expect(text).not.toContain(`class="ts-tabs"`);
    expect(text).not.toContain(`role="tab"`);
    const top = above(text);
    expect(top.indexOf(`class="the-head"`)).toBeGreaterThan(-1);
    expect(top.indexOf(`class="the-head"`)).toBeLessThan(top.indexOf("data-part=entity "));
    expect(partIds(top)).toEqual(["entity"]);
    // Both sections on screen at once, in one list the column opens whole.
    // Two need no row of jumps over them.
    const list = panel(text);
    expect(list).toContain(`<div class="ff-wrap ts-folds" data-fit-ctx=tile:${TILE_ID} data-fit-all=1>`);
    expect(folds(list)).toEqual(["tap", "look"]);
    expect(list).not.toContain("data-j=");
    expect(fold(list, "tap")).toContain(`<span class="ff-t">${TILE_DOES_TITLE}</span>`);
    expect(fold(list, "look")).toContain(`<span class="ff-t">${TILE_LOOKS_TITLE}</span>`);
    expect([TILE_DOES_TITLE, TILE_LOOKS_TITLE]).toEqual(["What it does", "How it looks"]);
    // Hold and slide's own rows wait behind its Edit.
    expect(partIds(list)).toEqual(["tap", "tapAnimation", "ask", "visibility", "color", "background", "border", "icon", "iconColor", "arrange"]);
    // Each is the column's to open, and each has a head to fold it by.
    for (const key of ["tap", "look"]) {
      expect(fold(list, key), key).toMatch(new RegExp(`^<section class=ff wide data-fit=tile-fold:${key} data-folded= [^>]*>\\s*<button type="button" class="ff-h" aria-expanded=false`));
    }
    expect(list).not.toContain("ff-bare");
    // Quick menu and Hold and slide are one line each in What it does, after
    // the tap's card, with Edit; neither is a section of its own.
    const does = fold(list, "tap");
    const order = [`<div class="ts-does-card ts-does-tap">`, `<div class="ts-does-card ts-does-more">`, "data-does=quick>", "data-does=slide>"].map((m) => does.indexOf(m));
    expect(order.every((at) => at >= 0), String(order)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(does).toContain(`<span class="ts-does-n">${TILE_QUICK_MENU_TITLE}</span>`);
    expect(does).toContain(`<span class="ts-does-s">${TILE_QUICK_MENU_NOW}</span>`);
    expect(does).toContain(`<span class="ts-does-n">${TILE_INSPECTOR_GROUP_WORDS.slide.title}</span>`);
    expect([...does.matchAll(/class="ghost ts-does-edit" aria-expanded=false[^>]*>Edit<\/button>/g)]).toHaveLength(2);
    expect(does).not.toContain("ts-does-x");
    expect(does).not.toContain(`class="the-menu"`);
  });

  it("keeps a section as the person left it, opens Hold and slide's rows by its Edit, and a jump to a part opens its section again", () => {
    const { host, updates } = tileHost(tile("light.desk"));
    fire(renderTileInspector(host, { tabs: true }), "data-does=slide>");
    expect(host.uiState.get("tile-fold:slide")).toBe(true);
    expect(updates()).toBe(1);
    const open = fold(panel(listed(host)), "tap");
    expect(open).toMatch(/data-does=slide>[\s\S]*?class="ghost ts-does-edit" aria-expanded=true[^>]*>Done<\/button>/);
    expect(open).toContain(`<section class="ts-run ts-groups ts-tab-slide ts-does-x" data-group="slide"`);
    expect(partIds(open)).toContain("action");
    // Done folds them away again.
    fire(renderTileInspector(host, { tabs: true }), "data-does=slide>");
    expect(host.uiState.get("tile-fold:slide")).toBe(false);
    expect(partIds(fold(panel(listed(host)), "tap"))).not.toContain("action");
    fire(renderTileInspector(host, { tabs: true }), "data-fit=tile-fold:tap ");
    fire(renderTileInspector(host, { tabs: true }), "data-fit=tile-fold:tap ");
    expect(host.uiState.get("tile-fold:tap")).toBe(false);
    expect(fold(listed(host), "tap")).toContain(`aria-expanded=false`);
    // `goToSetting` reveals the part even after the person shut its section.
    openTileFoldOf(host.uiState, "visibility");
    expect(host.uiState.get("tile-fold:tap")).toBe(true);
    expect(fold(listed(host), "tap")).toContain(`aria-expanded=true`);
    // A slide's row opens its rows and the section they stand in.
    host.uiState.set("tile-fold:tap", false);
    openTileFoldOf(host.uiState, "action");
    expect(partIds(fold(panel(listed(host)), "tap"))).toContain("action");
    expect(fold(listed(host), "tap")).toContain(`aria-expanded=true`);
  });

  it("holds the tap's rows and When it shows in What it does, with what a tap does on its line", () => {
    const { host } = tileHost(tile("light.desk"));
    const tap = fold(panel(listed(host)), "tap");
    expect(tap).toContain(`<span class="ff-t">${TILE_DOES_TITLE}</span>`);
    expect(tap).toContain(`<span class="ff-sum">Toggle light</span>`);
    expect(partIds(tap)).toEqual(["tap", "tapAnimation", "ask", "visibility"]);
    expect(tap).toContain(`<section class="ts-run ts-groups ts-tab-shows" aria-label="When it shows">`);
    expect(tap.indexOf("data-part=ask ")).toBeLessThan(tap.indexOf("ts-tab-shows"));
    expect(tap).not.toContain("data-part=entity ");
  });

  it("draws the look as cards by the part of the tile: Tile, Icon, Name, Value, then Layout across", () => {
    const { host } = tileHost(tile("light.desk"));
    const look = fold(panel(listed(host)), "look");
    expect(TILE_PART_CARD_WORDS).toEqual({ tile: "Tile", icon: "Icon", name: "Name", value: "Value", valueBar: "Value and bar", layout: "Layout" });
    expect(look).toContain(`<div class="ts-parts">`);
    expect(cards(look).map(([id, title]) => [id, title])).toEqual([["tile", "Tile"], ["icon", "Icon"], ["name", "Name"], ["value", "Value and bar"], ["layout", "Layout"]]);
    expect(look).toContain(`<section class=ts-part full data-p=layout `);
    expect(partIds(card(look, "tile"))).toEqual(["color", "background", "border"]);
    expect(partIds(card(look, "icon"))).toEqual(["icon", "iconColor"]);
    expect(partIds(card(look, "layout"))).toEqual(["arrange"]);
    // A value with no bar is Value; a tile with no value has no such card.
    expect(cards(listed(tileHost(tile("sensor.temp")).host)).map(([, title]) => title)).toEqual(["Tile", "Icon", "Name", "Value", "Layout"]);
    expect(cards(listed(tileHost(tile("switch.fan")).host)).map(([, title]) => title)).toEqual(["Tile", "Icon", "Name", "Layout"]);
  });

  it("gives the Quick menu its line above Hold and slide's, only when the page editor gives one, and its editor under both by its Edit", () => {
    const { host } = tileHost(tile("light.desk"));
    const none = fold(panel(listed(host, undefined, false)), "tap");
    expect(none).not.toContain("data-does=quick>");
    expect(none).toContain("data-does=slide>");
    const shut = fold(panel(listed(host)), "tap");
    expect(shut.indexOf("data-does=quick>")).toBeGreaterThan(-1);
    expect(shut.indexOf("data-does=quick>")).toBeLessThan(shut.indexOf("data-does=slide>"));
    expect(shut).not.toContain(`class="the-menu"`);
    expect(shut).not.toContain(TILE_QUICK_MENU_HINT);
    // Edit opens its editor in What it does, under the two cards.
    fire(renderTileInspector(host, { tabs: true, quickMenu: () => menu as never }), "data-does=quick>");
    expect(host.uiState.get("tile-fold:quick")).toBe(true);
    const text = panel(listed(host));
    const quick = fold(text, "tap");
    expect(quick).toContain(`<section class="ts-run ts-groups ts-tab-qm ts-does-x" data-group="quick"`);
    expect(quick).toContain(`<h4 class="ts-run-t">${TILE_QUICK_MENU_TITLE}</h4>`);
    expect(quick).toContain(`<p class="ts-tab-hint">${TILE_QUICK_MENU_HINT}</p>`);
    expect(quick.indexOf(`class="the-menu"`)).toBeGreaterThan(quick.indexOf(`data-group="quick"`));
    expect(quick.indexOf(`data-group="quick"`)).toBeGreaterThan(quick.indexOf("data-does=slide>"));
    expect(text.indexOf(`class="the-menu"`)).toBeLessThan(text.indexOf("data-fit=tile-fold:look "));
    // Hold and slide's, open too, stands after the Quick menu's.
    host.uiState.set("tile-fold:slide", true);
    const both = fold(panel(listed(host)), "tap");
    expect(both).toContain(`<p class="ts-tab-hint">${TILE_SLIDE_HINT}</p>`);
    expect(both.indexOf(`class="the-menu"`)).toBeLessThan(both.indexOf(`data-group="slide"`));
  });

  it("leads with the kind's own section, titled by the kind, on a tile that has one", () => {
    const camera = tileHost(tile("camera.porch")).host;
    const iphone = Object.create(camera, { device: { value: "iphone" } }) as TileSettingsHost;
    const text = panel(listed(iphone));
    expect(folds(text)).toEqual(["kind", "tap", "look"]);
    const kind = fold(text, "kind");
    expect(kind).toContain(`<span class="ff-t">Camera</span>`);
    expect(kind).toContain(`data-group="kind"`);
    expect(partIds(kind)).toContain("special");
    expect(partIds(fold(text, "tap"))).not.toContain("special");
    expect(folds(panel(listed(tileHost(tile("group.desk")).host)))).not.toContain("kind");
  });

  it("marks a changed part's card with the dot, and a changed folding section on its head", () => {
    const plain = panel(listed(tileHost(tile("light.desk")).host));
    expect(cards(plain).some(([, , dot]) => dot)).toBe(false);
    expect(plain).not.toContain("ff-dot");
    const border = panel(listed(tileHost(tile("light.desk", { borderStyle: "line" })).host));
    // The border is the Tile card's.
    expect(cards(border).filter(([, , dot]) => dot).map(([id]) => id)).toEqual(["tile"]);
    // And How it looks says so on its head.
    expect(fold(border, "look")).toMatch(new RegExp(`<span class="ff-t">${TILE_LOOKS_TITLE}<i class="ff-dot" title="Not the default" aria-label="changed"></i></span>`));
    expect(fold(border, "tap")).not.toContain("ff-dot");
    const icon = panel(listed(tileHost(tile("light.desk", { iconSizeOverride: 24 })).host));
    expect(cards(icon).filter(([, , dot]) => dot).map(([id]) => id)).toEqual(["icon"]);
    const ask = panel(listed(tileHost(tile("light.desk", { requiresConfirmation: true })).host));
    expect(fold(ask, "tap")).toMatch(new RegExp(`<span class="ff-t">${TILE_DOES_TITLE}<i class="ff-dot" title="Not the default" aria-label="changed"></i></span>`));
    expect(fold(ask, "look")).not.toContain("ff-dot");
    expect(cards(ask).some(([, , dot]) => dot)).toBe(false);
  });

  it("is not drawn without the page editor asking for it", () => {
    const text = flat(renderTileInspector(tileHost(tile("light.desk")).host));
    expect(text).not.toContain("ts-tab-panel");
    expect(text).not.toContain("ts-folds");
    expect(text).toContain(`<div class="ts-cards">`);
  });
});
