// A tile's settings: on top the tile, large, its device and what each touch on
// it does; under that four tabs, always the same ones in the same order, each
// with the parts of the tile it is for. A click on a part of the big tile opens
// that part's settings. What few people change waits under a fold.

import { liveDrawsIcon } from "./live/still.js";
import { css, html, nothing, type TemplateResult } from "lit";
import type { IconProvider } from "../renderer.js";
import { uiIcon } from "../ui-icons.js";
import { renderArrangeChoices, renderArrangePart, renderArrangeWell } from "./arrange-card.js";
import { type ArrangeStagePart, arrangePickedPart, setArrangePickedPart } from "./arrange-model.js";
import { readyLookOf } from "./arrange-looks.js";
import type { TileSettingsHost } from "./editor-host.js";
import { buildYourOwn, hostLiveFace, lookDoesNow, lookNameNow } from "./live-settings.js";
import { keptLightColor } from "./light-color.js";
import { isLiveTile } from "./live-tiles.js";
import { DRESS_KEY, tileDress } from "./live/dress/list.js";
import { OWN_DESIGN, SLIDE_KEY, SLIDE_NONE, SLIDE_OWN, type Slide, type SlideSetup, type SlideWay, type Way, canSlide, hostFor, slideFlipped, slideStored, tapWords, tileSlide, wayIcon, withSlideWay } from "./look-does.js";
import { WATCH_TILE_CONTROL_ABSENT, setWatchTileControl, watchTileControl, watchTileControlChoices, watchTileControlFits } from "./tile-control-model.js";
import { sameWatchId } from "./edit.js";
import { type WatchPagesDocument, tileEntityId, tileKind, watchPageTiles } from "./model.js";
import type { StyleLevel } from "./page-styles.js";
import {
  type TileInspectorPart, type TileSettingsExtras, TILE_QUICK_MENU_HINT, TILE_QUICK_MENU_TITLE, TILE_SLIDE_HINT, holdSlideSummary, partTitle, sectionSummary, showTileSummary,
} from "./tile-settings.js";
import { resetLookButton } from "./tile-head.js";
import { REMOVE, setKey, watchTileIconSettings } from "./tile-settings-model.js";
import { newWatchTile } from "./tile-new.js";

/** What the page editor hands in. */
export interface PaneExtras {
  level: StyleLevel;
  choices: readonly { level: StyleLevel; label: string }[];
  word: string | undefined;
  count: number;
  names: string;
  pick: (level: StyleLevel) => void;
  icons: () => IconProvider;
  /** The tiles a change goes to. */
  ids: readonly string[];
  /** Put the whole look back; absent while nothing of it is changed. */
  resetLook?: () => void;
  /** For a tile in a group: what it says of it. */
  group?: Draw;
}

type Draw = TemplateResult | typeof nothing;

/** One tile with nothing around it, for a caller that hands none in. */
const onePane = (host: TileSettingsHost): PaneExtras => ({
  level: "tile", choices: [], word: undefined, count: 1, names: "", pick: () => undefined, icons: () => host.icons, ids: host.picked?.tiles.map((t) => String(t.id)) ?? [host.tileId],
});

/** The tile settings' own ways to draw a part. */
export interface PaneTools {
  extras: TileSettingsExtras;
  own: string | undefined;
  /** The parts at the level now, and those the tile itself has. */
  now: readonly TileInspectorPart[];
  full: readonly TileInspectorPart[];
  changedOf: (p: TileInspectorPart) => boolean;
  large: (p: TileInspectorPart) => Draw;
  small: (p: TileInspectorPart) => Draw;
  top: (p: TileInspectorPart) => Draw;
  plain: (p: TileInspectorPart) => Draw;
  rows: (ps: readonly TileInspectorPart[]) => Draw;
  kind: (ps: readonly TileInspectorPart[]) => Draw;
  kindTitle: (ps: readonly TileInspectorPart[]) => string;
  rest: Draw;
  statesRow: Draw;
  states: { key: string } | undefined;
  statesOff: Draw;
  photo: boolean;
  kindOnly: (p: TileInspectorPart) => boolean;
  levelled: (p: TileInspectorPart) => boolean;
  reset: (ps: readonly TileInspectorPart[]) => (() => void) | undefined;
  tap: string;
  value: string;
  shown: string | undefined;
}

type PaneId = "what" | "design" | "options" | "layout" | "color" | "icon" | "name" | "value" | "device" | "tap" | "hold" | "shows" | "phone";

const PANE_PARTS: Readonly<Record<PaneId, readonly TileInspectorPart[]>> = {
  what: ["special", "target", "opens", "request"],
  design: ["phoneTile", "control", "phone"],
  options: ["live"],
  layout: ["arrange"],
  color: ["removed", "header", "color", "background", "border"],
  icon: ["icon", "iconColor", "iconLook", "glow", "whenOff"],
  name: ["text"],
  value: ["state"],
  device: ["entity"],
  tap: ["tap", "tapAnimation", "ask"],
  hold: ["action"],
  shows: ["visibility"],
  phone: ["phoneExtras"],
};

/** The part of the big tile each stands for. */
const PANE_STAGE: Readonly<Partial<Record<PaneId, ArrangeStagePart>>> = { icon: "icon", name: "name", value: "state" };

/** The tabs, always in this order, and what is in each. */
type TabId = "what" | "design" | "custom" | "taps" | "more";
const TABS: readonly { id: TabId; title: string; panes: readonly PaneId[] }[] = [
  { id: "what", title: "", panes: ["what"] },
  { id: "design", title: "Design", panes: ["design"] },
  { id: "custom", title: "Customize", panes: ["options", "color", "icon", "name", "value", "layout"] },
  { id: "taps", title: "Taps", panes: ["tap"] },
  { id: "more", title: "More", panes: ["shows", "hold", "phone"] },
];

const PANE = "pane:at";
const SEEN = "pane:picked";

type FoldId = "back" | "icon" | "name" | "value" | "hold";
const foldKey = (id: FoldId) => `pane:fold:${id}`;

/** The parts that wait under a line of their own. */
const FOLD_OF: Readonly<Partial<Record<TileInspectorPart, FoldId>>> = {
  background: "back", border: "back", iconLook: "icon", glow: "icon", whenOff: "icon", text: "name", state: "value", action: "hold",
};

/** Open the settings at a part: its tab, and the line it waits under. */
export function openPaneOf(uiState: Map<string, unknown>, part: TileInspectorPart): void {
  const id = (Object.keys(PANE_PARTS) as PaneId[]).find((k) => PANE_PARTS[k].includes(part));
  if (id === undefined) return;
  uiState.set(PANE, id);
  const folded = FOLD_OF[part];
  if (folded !== undefined) uiState.set(foldKey(folded), true);
}

interface Pane {
  id: PaneId;
  group: "look" | "does";
  title: string;
  now: TemplateResult | string;
  body: () => Draw;
  hint?: string;
}

const swatch = (color: string | undefined): TemplateResult => html`<i class="tp-sw" style=${color === undefined ? "" : `background:${color}`}></i>`;

/** Says what a design with its own picture leaves out, with the way to have it. */
function ownNote(alone: TileSettingsHost, host: TileSettingsHost, id: PaneId, text: string): TemplateResult {
  const own = isLiveTile(alone.tile) ? buildYourOwn(alone) : undefined;
  return html`<div class="tp-note tp-go"><span>${text}</span>${own === undefined ? nothing : html`<button type="button" class="tp-reset" title="Keeps the device, the name and all you set before." @click=${() => { host.uiState.set(PANE, id === "tap" ? "tap" : "color"); own(); }}>Switch to ${OWN_DESIGN}</button>`}</div>`;
}

function panesOf(host: TileSettingsHost, t: PaneTools, x: PaneExtras): Pane[] {
  const alone = host.alone ?? host;
  const has = (p: TileInspectorPart) => t.full.includes(p);
  const own = (id: PaneId) => PANE_PARTS[id].filter(has);
  const here = (id: PaneId) => PANE_PARTS[id].filter((p) => t.now.includes(p));
  const say = (text: string, or: string) => (text === "" ? or : text);
  const live = isLiveTile(alone.tile);
  const design = lookNameNow(alone);
  const out: Pane[] = [];
  const add = (id: PaneId, group: Pane["group"], title: string, now: Pane["now"], body: () => Draw, hint?: string) => {
    if (id !== "hold" && own(id).length === 0) return;
    out.push({ id, group, title, now, body, ...(hint === undefined ? {} : { hint }) });
  };
  const kind = (id: PaneId) => () => html`<section class="ts-grp ts-groups ts-tab-kind" data-group="kind">${t.kind(here(id))}</section>`;
  add("what", "does", own("what").length === 0 ? "" : t.kindTitle(own("what")), own("what").map((p) => sectionSummary(alone, p as never)).find((s) => s !== "") ?? "", kind("what"));
  // What a design with its own picture leaves out is kept, and said.
  const fresh = live ? newWatchTile({ kind: "entity", entityId: tileEntityId(alone.tile) } as never, alone.page) as Record<string, unknown> : {};
  // The light's own design shows the color a person picked.
  const keeps = hostLiveFace(alone);
  const waits = live && [...(keeps !== undefined && keptLightColor(alone.tile, keeps.id) !== undefined ? [] : ["color"]), "gradient", "icon", "iconColor", "glyphColor", "arrange", "stateBarStyle", "backgroundPattern", "borderStyle", "tapAction", "rules"].some((k) => k in alone.tile && JSON.stringify(alone.tile[k]) !== JSON.stringify(fresh[k]));
  add("design", "look", has("control") || has("live") ? "Design" : own("design").length === 0 ? "" : partTitle(alone, own("design")[0]!), design ?? "", () => html`${waits ? html`<p class="tp-kept">Your own colors, icon, text and tap are kept. They come back when you pick ${OWN_DESIGN}.</p>` : nothing}${kind("design")()}`);
  const face = hostLiveFace(alone);
  if (face === undefined || face.set.length + face.with.length > 0) add("options", "look", "What it shows", "", kind("options"));
  add("layout", "look", "Layout", readyLookOf(alone.tile.arrange)?.label ?? "Your own", () =>
    html`${t.extras.arrangeNote?.() ?? nothing}<section class="ts-sec" data-part="arrange">${renderArrangeChoices(alone, host.picked === undefined, t.extras.arrangeLookPicture)}</section>`);
  const worn = tileDress(alone.tile, alone.page);
  add("color", "look", has("header") ? "Header" : "Color", swatch(t.shown), () => html`
    ${worn === undefined ? nothing : html`<p class="tp-note">${worn.name} has its own colors, so a color picked here may not show. ${alone.tile[DRESS_KEY] === undefined ? "The whole page is in it: change that in Page settings." : "Pick another design to use yours."}</p>`}
    ${t.rest}
    ${renderFill(alone, x.ids)}
    ${t.statesRow === nothing && !t.now.includes("color") ? nothing : html`<div class="ts-top ts-look-lead">${t.states === undefined ? nothing : t.statesRow}${t.now.includes("color") ? html`<div class="ts-top-row ts-top-alone">${t.large("color")}</div>` : nothing}${t.states === undefined ? t.statesRow : nothing}</div>`}
    ${t.statesOff}
    ${here("color").some((p) => p === "background" || p === "border") ? fold(host, "back", "Pattern, motion and border", here("color").some((p) => (p === "background" || p === "border") && t.changedOf(p)),
      () => html`<section class="ts-run ts-groups" data-group="back">${here("color").filter((p) => p === "background" || p === "border").map(t.small)}</section>`) : nothing}`);
  // An icon the design never draws is not offered.
  if (face === undefined || liveDrawsIcon.get(face.id) !== false) add("icon", "look", "Icon", iconNow(alone, x), () => {
    const rows = here("icon").filter((p) => p === "iconLook" || p === "glow" || p === "whenOff");
    return html`${t.states === undefined ? nothing : html`<div class="ts-top ts-look-lead tp-states">${t.statesRow}</div>`}${partBar(alone, "icon")}<div class="ts-top ts-look-lead">
      ${t.now.includes("icon") ? html`<div class="ts-top-row ts-top-look ${t.photo ? "has-photo" : ""}">${t.large("icon")}</div>` : nothing}
      ${t.now.includes("iconColor") ? html`<div class="ts-top-row ts-top-alone">${t.large("iconColor")}</div>` : nothing}
    </div>${rows.length === 0 ? nothing : fold(host, "icon", "Glow and more", rows.some(t.changedOf), () => t.rows(rows))}${t.statesRow === nothing || t.states !== undefined ? nothing : html`<div class="ts-top ts-look-lead tp-states">${t.statesRow}</div>`}${live ? ownNote(alone, host, "icon", `${design ?? "This design"} draws its own ${own("color").length === 0 ? "colors and text" : "text"}. To set ${own("color").length === 0 ? "those" : "that"} yourself, switch to ${OWN_DESIGN}.`) : nothing}`;
  });
  add("name", "look", "Name", sectionSummary(alone, "text"), () => html`${partBar(alone, "name")}${fold(host, "name", "Font, color and shadow", t.changedOf("text"), () => t.rows(["text"]))}`);
  add("value", "look", "Value", t.value, () => html`${partBar(alone, "state")}${canSlide(alone.hass, tileEntityId(alone.tile)) ? fold(host, "value", "Style, bar and shadow", t.changedOf("state"), () => t.rows(["state"])) : t.rows(["state"])}`);
  add("tap", "does", "Tap", t.tap, () => html`<div class="ts-top ts-tab-top">
      ${t.now.includes("tap") ? html`<div class="ts-top-row ts-top-alone">${t.large("tap")}</div>` : nothing}
      ${here("tap").filter((p) => p !== "tap").map(t.top)}</div>`);
  const quick = t.extras.quickMenu?.() ?? nothing;
  const slideRows = has("action") ? t.plain("action") : nothing;
  if (quick !== nothing || (has("action") && !live)) {
    add("hold", "does", "Watch shortcuts", has("action") ? holdSlideSummary(alone) : "Quick menu", () => html`
      ${!has("action") || live ? nothing : slidesOf(alone)?.setup.on === true ? html`<p class="tp-note">Slide shortcuts wait while <b>Hold and slide</b> is on. Turn it off at the top to use them.</p>` : html`<p class="tp-hint">${TILE_SLIDE_HINT}</p>${slideRows}`}
      ${quick === nothing ? nothing : html`<h5 class="tp-h">${TILE_QUICK_MENU_TITLE}</h5><p class="tp-hint">${TILE_QUICK_MENU_HINT}</p>${quick}`}`);
  }
  add("shows", "does", "When it shows", say(showTileSummary(alone), "Always"), () => html`<div class="ts-top ts-tab-top">${t.top("visibility")}</div>`);
  add("phone", "does", "iPhone extras", "", () => html`<section class="ts-run ts-groups">${t.plain("phoneExtras")}</section>`);
  // Every tile has the same four tabs: one a design leaves empty says why.
  const note = (id: PaneId, group: Pane["group"], text: string) => out.push({ id, group, title: "", now: "", body: () => ownNote(alone, host, id, text) });
  if (live && !out.some((p) => TABS[2]!.panes.includes(p.id))) note("options", "look", `${design ?? "This design"} draws its own colors, icon and text. To set those yourself, switch to ${OWN_DESIGN}. It takes the place of the ${design ?? "design"} picture.`);
  if (live && !out.some((p) => p.id === "tap")) note("tap", "does", `${design ?? "This design"} decides what a tap does. To choose it yourself, switch to ${OWN_DESIGN}.`);
  // What the tile's own kind is about leads: a template's code, a link's page.
  return out;
}

/** A list that opens below the edge comes into view. */
function showMenu(e: Event): void {
  const box = (e.composedPath()[0] as HTMLElement | undefined)?.closest?.(".sym-field");
  if (box == null) return;
  requestAnimationFrame(() => requestAnimationFrame(() => box.querySelector(".sym-menu")?.scrollIntoView({ block: "nearest" })));
}

/** What few people change, under one line. */
function fold(host: TileSettingsHost, id: FoldId, title: string, changed: boolean, body: () => Draw): TemplateResult {
  const key = foldKey(id);
  const open = host.uiState.get(key) === true;
  return html`<div class="tp-fold ${open ? "open" : ""}"><button type="button" aria-expanded=${open ? "true" : "false"} @click=${() => { host.uiState.set(key, !open); host.requestUpdate(); }}>
    <span>${title}</span>${changed ? html`<i class="tp-dot" title="Changed"></i>` : nothing}${uiIcon("right")}</button>${open ? body() : nothing}</div>`;
}

const partBar = (host: TileSettingsHost, part: ArrangeStagePart): Draw => renderArrangePart(host, part);

function iconNow(host: TileSettingsHost, x: PaneExtras): TemplateResult | string {
  const { icon, glyphColor } = watchTileIconSettings(host.tile);
  const color = typeof glyphColor === "string" && glyphColor.startsWith("#") ? glyphColor : "#e8eaf0";
  const drawn = icon === undefined || icon === "" ? undefined : x.icons().render(icon, 18, color);
  return drawn === undefined ? (icon === "" ? "None" : "Default") : html`<span class="tp-ic">${drawn}</span>`;
}

/** The settings: the tile and what each touch on it does, then four tabs. */
export function renderPanes(host: TileSettingsHost, t: PaneTools): TemplateResult {
  const x = t.extras.pane ?? onePane(host);
  const alone = host.alone ?? host;
  const panes = panesOf(host, t, x);
  const ui = host.uiState;
  const picked = arrangePickedPart(ui, host.tileId);
  const seen = `${host.tileId}:${picked ?? ""}`;
  // A click on a part of the big tile opens that part.
  if (ui.get(SEEN) !== seen) {
    ui.set(SEEN, seen);
    const to = (Object.keys(PANE_STAGE) as PaneId[]).find((k) => PANE_STAGE[k] === picked);
    if (picked !== undefined && to !== undefined && panes.some((p) => p.id === to)) ui.set(PANE, to);
  }
  const wide = x.level !== "tile";
  const several = host.picked !== undefined && !wide;
  const levelled = (id: PaneId) => PANE_PARTS[id].some((p) => t.full.includes(p) && t.levelled(p));
  const kindOnly = (id: PaneId) => PANE_PARTS[id].filter((p) => t.full.includes(p) && t.levelled(p)).every(t.kindOnly);
  const fits = (id: PaneId, level: StyleLevel) => level === "tile" || (levelled(id) && (level === "kind" || !kindOnly(id)));
  const off = (p: Pane) => several && !PANE_PARTS[p.id].some((q) => t.now.includes(q));
  const tabs = TABS.map((tab) => ({ ...tab, of: tab.panes.flatMap((id) => panes.find((p) => p.id === id) ?? []) })).filter((tab) => tab.of.length > 0);
  const at = tabs.flatMap((one) => one.of).find((p) => p.id === ui.get(PANE)) ?? tabs[0]?.of[0];
  const tab = tabs.find((one) => at !== undefined && one.of.includes(at));
  const go = (p: Pane) => {
    ui.set(PANE, p.id);
    const part = PANE_STAGE[p.id];
    if (host.picked === undefined) setArrangePickedPart(ui, host.tileId, part);
    ui.set(SEEN, `${host.tileId}:${host.picked === undefined ? part ?? "" : picked ?? ""}`);
    // A part that is one tile's never changes the others.
    if (wide && !fits(p.id, x.level)) x.pick("tile");
    host.requestUpdate();
  };
  const part = at !== undefined && PANE_STAGE[at.id];
  if (part && host.picked === undefined && picked === undefined) {
    setArrangePickedPart(ui, host.tileId, part);
    ui.set(SEEN, `${host.tileId}:${part}`);
  }
  const changed = (id: PaneId) => PANE_PARTS[id].some((p) => t.now.includes(p) && t.changedOf(p));
  const dot = (ids: readonly Pane[]) => (ids.some((p) => changed(p.id)) ? html`<i class="tp-dot" title="Changed"></i>` : nothing);
  // The parts of the look one at a time: icon, name, color. A live design has few, so all of them.
  const single = tab?.id === "custom" && tab.of.length > 3;
  const open = tab === undefined || at === undefined ? [] : single ? [at] : tab.of.filter((p) => !off(p) && (!wide || fits(p.id, x.level)));
  const lead = open.find((p) => levelled(p.id));
  const choices = lead === undefined || tab?.id === "more" ? [] : x.choices.filter((c) => fits(lead.id, c.level));
  const resetOf = (p: Pane) => t.reset(PANE_PARTS[p.id].filter((q) => t.now.includes(q)));
  const resetOne = single ? resetOf(at!) : undefined;
  const block = (p: Pane, alone1: boolean): TemplateResult => {
    if (p.id === "hold") return html`<section class="tp-block tp-block-fold" data-p="hold">${fold(host, "hold", p.title, changed("hold"), () => html`<div class="tp-b ts-part">${p.body()}</div>`)}</section>`;
    const reset = single ? undefined : resetOf(p);
    return html`<section class="tp-block" data-p=${p.id}>
      ${p.id === "design" || (alone1 && reset === undefined) ? nothing : html`<div class="tp-h1">${alone1 ? nothing : html`<h3>${p.title}</h3>`}${reset === undefined ? nothing : html`<button type="button" class="tp-reset" ?disabled=${host.busy} @click=${reset}>Reset</button>`}</div>`}
      ${p.hint === undefined ? nothing : html`<p class="tp-hint">${p.hint}</p>`}
      <div class="tp-b ts-part" data-p=${p.id === "color" ? "tile" : p.id}>${p.body()}</div></section>`;
  };
  const level = choices.length < 2 || several ? nothing : html`<label class="tp-lvl ${wide ? "wide" : ""}"><span>Apply to</span><select aria-label="Apply to" @change=${(e: Event) => x.pick((e.target as HTMLSelectElement).value as StyleLevel)}>${choices.map((c) => html`<option value=${c.level} ?selected=${c.level === x.level}>${c.level === "tile" ? "this tile" : c.level === "page" ? "every tile on the page" : c.label.replace(/^All/, "all")}</option>`)}</select></label>`;
  return html`<div class="ts-root ts-insp ts-tabbed tp" data-tab=${tab?.id ?? ""} style=${t.own === undefined ? "" : `--ts-tile:${t.own}`}>
    <div class="tp-in">
      <section class="tp-top" aria-label="This tile">
        ${renderArrangeWell(alone, t.extras.arrangePicture, t.extras.arrangeStates, t.extras.benchThumb ?? nothing, t.extras.arrangePair?.())}
        ${several || wide ? renderDoesMany(host, alone, x.ids) : renderDoes(alone, t, panes, go)}
        ${x.group ?? nothing}
      </section>
      <section class="tp-part ts-tab-panel ${wide ? "wide" : ""}" @click=${showMenu} data-p=${at?.id ?? ""}>
        <div class="tp-tabs-h"><div class="tp-tabs" role="tablist" aria-label="What to change">${tabs.map((one) => html`<button type="button" role="tab" class=${one === tab ? "on" : ""} aria-selected=${one === tab ? "true" : "false"} ?disabled=${one.of.every(off)}
            title=${one.of.every(off) ? "Pick one tile to change this" : nothing} @click=${() => { if (one !== tab) go(one.of.find((p) => !off(p)) ?? one.of[0]!); }}>${one.title || one.of[0]!.title}${dot(one.of)}</button>`)}</div>${level}</div>
        ${!wide ? nothing : html`<p class="tp-wide">Changes ${x.level === "page" ? `every tile on this page (${x.count})` : `all ${x.count} ${x.word}`}: <span>${x.names}</span></p>`}
        ${!single ? nothing : html`<div class="tp-subs" role="group" aria-label="Which part">${tab!.of.map((p) => html`<button type="button" class=${p === at ? "on" : ""} aria-pressed=${p === at ? "true" : "false"} ?disabled=${off(p)} @click=${() => go(p)}>${p.title}${dot([p])}</button>`)}${resetOne === undefined ? nothing : html`<button type="button" class="tp-reset" ?disabled=${host.busy} title=${`Put this tile's ${at!.title.toLowerCase()} back`} @click=${resetOne}>Reset</button>`}</div>`}
        ${open.map((p) => block(p, single || open.length === 1))}
        ${x.resetLook === undefined || (!wide && t.extras.foot !== undefined) ? nothing : html`<div class="tp-all">${resetLookButton(host.busy, x.resetLook, "tp-reset")}</div>`}
      </section>
    </div>
    ${wide ? nothing : t.extras.foot ?? nothing}
  </div>`;
}

type Slides = { host: TileSettingsHost; setup: SlideSetup; plain: boolean };

/** Hold and slide on one tile; undefined where there is nothing to slide. */
function slidesOf(host: TileSettingsHost): Slides | undefined {
  const setup = tileSlide(host.hass, host.tile);
  return setup === undefined ? undefined : { host, setup, plain: !isLiveTile(host.tile) };
}

/** Whether a plain tile can fill up to its level (`tileControl`). */
const fills = (host: TileSettingsHost): boolean => !isLiveTile(host.tile) && canSlide(host.hass, tileEntityId(host.tile))
  && [WATCH_TILE_CONTROL_ABSENT, "slider"].includes(watchTileControl(host.tile)) && watchTileControlChoices(tileKind(tileEntityId(host.tile))).some((c) => c.value === "slider");

/** On a device whose app has no hold and slide of a tile's own only a plain
 * tile has the switch, and there it is the slider as it was before. */
const switches = (one: Slides): boolean => !one.setup.fixed && (one.host.slidesOff === undefined || fills(one.host));

/** Only the gesture: how the tile looks never changes with it. An older app
 * reads the slider alone, so what a newer one stored goes: nothing would show
 * or change it here. */
function writeSlide(document: WatchPagesDocument, one: Slides, value: Slide): WatchPagesDocument {
  const { pageId, tileId } = one.host;
  if (one.host.slidesOff !== undefined) return setKey(setWatchTileControl(document, pageId, tileId, value.on ? "slider" : WATCH_TILE_CONTROL_ABSENT), pageId, tileId, SLIDE_KEY, () => REMOVE);
  return setKey(document, pageId, tileId, SLIDE_KEY, () => ({ on: value.on, up: value.up, side: value.side }));
}

/** A design that sets one thing both ways has it twice: each way lists its own. */
const optionsOf = (id: "up" | "side", options: readonly SlideWay[], now: string | undefined): readonly SlideWay[] =>
  [...options.filter((o) => o.id === now || !options.some((other) => other !== o && other.label === o.label && (o.id === SLIDE_OWN.side) === (id === "up"))), SLIDE_NONE];
function waySelect(id: "up" | "side", options: readonly SlideWay[], now: string | undefined, off: boolean, set: (id: string) => void): TemplateResult {
  const label = id === "up" ? "Up and down" : "Left and right";
  return html`<label class="tp-do tp-way">${wayIcon(id)}<span class="tp-w">${label}</span>
    <select aria-label=${label} ?disabled=${off} @change=${(e: Event) => set((e.target as HTMLSelectElement).value)}>${now === undefined ? html`<option value="" disabled selected>Mixed</option>` : nothing}${optionsOf(id, options, now).map((o) => html`<option value=${o.id} ?selected=${o.id === now} .selected=${o.id === now}>${o.label}</option>`)}</select></label>`;
}
const slideSwitch = (on: boolean, says: string, off: boolean, flip: () => void): TemplateResult => html`<label class="tp-do">${wayIcon("slide")}<span class="tp-w">Hold and slide</span><span class="tp-s">${says}</span>
  <input type="checkbox" role="switch" aria-label="Hold and slide" .checked=${on} ?disabled=${off} @change=${flip} /></label>`;

/** Each tile has got its own value: a light that is a slider is no reason for
 * the switch beside it to become one. */
const applyEach = (host: TileSettingsHost, next: WatchPagesDocument): boolean => (host.applyEach ?? host.apply)(next);

/** The tiles of the page a change is for, each with a host of its own. */
function hostsOf(alone: TileSettingsHost, ids: readonly string[]): TileSettingsHost[] {
  return watchPageTiles(alone.page).filter((t) => ids.some((id) => sameWatchId(t.id, id))).map((tile) => hostFor(alone, tile));
}

/** The same for several tiles at once. */
function renderDoesMany(host: TileSettingsHost, alone: TileSettingsHost, ids: readonly string[]): Draw {
  const each = hostsOf(alone, ids).flatMap((h) => slidesOf(h) ?? []).filter(switches);
  if (each.length === 0) return nothing;
  const on = each.filter((e) => e.setup.on).length;
  const options = each[0]!.setup.options.filter((o) => each.every((e) => e.setup.options.some((other) => other.id === o.id)));
  const same = (id: "up" | "side") => (each.every((e) => e.setup[id] === each[0]!.setup[id]) ? each[0]!.setup[id] : undefined);
  const write = (value: (e: Slides) => Slide) => {
    alone.endCoalesce();
    applyEach(alone, each.reduce((d, e) => writeSlide(d, e, value(e)), alone.document));
  };
  return html`<div class="tp-does"><h4>${ids.length} tiles</h4>
    ${slideSwitch(on === each.length, on > 0 && on < each.length ? `On for ${on} of ${each.length}` : each.length < ids.length ? `For the ${each.length} that can` : "", host.busy,
      () => write((e) => (e.setup.on === (on < each.length) ? e.setup : slideFlipped(e.setup))))}
    ${on === 0 || options.length === 0 || alone.slidesOff !== undefined ? nothing : (["up", "side"] as const).map((way) => waySelect(way, options, same(way), host.busy, (id) => write((e) => withSlideWay(e.setup, way, id))))}
  </div>`;
}

/** The device, and what each touch on the tile does: always in sight. */
function renderDoes(host: TileSettingsHost, t: PaneTools, panes: readonly Pane[], go: (p: Pane) => void): Draw {
  const now = lookDoesNow(host);
  const entityId = tileEntityId(host.tile);
  const tap = panes.find((p) => p.id === "tap" && p.title !== "");
  const line = (way: Way, label: string, says: string, pane?: Pane) => {
    const body = html`${wayIcon(way)}<span class="tp-w">${label}</span><span class="tp-s" title=${says}>${says}</span>`;
    return pane === undefined ? html`<div class="tp-do">${body}${way === "tap" ? html`<span class="tp-set" title="This design decides what a tap does. Pick ${OWN_DESIGN} to choose it yourself.">Set by the design</span>` : nothing}</div>` : html`<button type="button" class="tp-do" @click=${() => go(pane)}>${body}<em>Change</em></button>`;
  };
  const device = !t.full.includes("entity") ? nothing : html`<div class="tp-device">${t.large("entity")}</div>`;
  const plain = now === undefined || now.look.face === undefined;
  const says = plain && tap !== undefined ? tapWords(entityId, t.tap) : now?.does.tap.replace(/\.$/, "");
  const tapLine = says === undefined || says === "" ? nothing : line("tap", "Tap", says, tap);
  if (now === undefined) return device === nothing && tapLine === nothing ? nothing : html`<div class="tp-does">${device}${tapLine}</div>`;
  const slides = slidesOf(host);
  const setup = slides?.setup;
  const small = slides?.plain === true && !watchTileControlFits("slider", Number(host.tile.colSpan) || 1, Number(host.tile.rowSpan) || 1);
  const word = (id: string) => setup?.options.find((o) => o.id === id)?.label ?? "";
  const write = (value: Slide) => { host.endCoalesce(); host.apply(writeSlide(host.document, slides!, value)); };
  const own = (way: "up" | "side", label: string) => (setup === undefined || !setup.on || setup[way] === SLIDE_NONE.id ? nothing : line(way, label, word(setup[way])));
  return html`<div class="tp-does">${device}
    ${tapLine}
    ${slides === undefined || setup === undefined ? nothing : !switches(slides) ? html`${own("up", "Hold, slide up")}${own("side", "Hold, slide across")}`
      : html`${slideSwitch(setup.on, small ? "Make the tile bigger to use this" : setup.on && host.slidesOff === undefined ? "" : `${setup.on ? "Sets" : "Slide to set"} ${setup.options.slice(0, host.slidesOff === undefined ? 2 : 1).map((o) => o.label).join(" or ").toLowerCase()}`, host.busy, () => write(slideFlipped(setup)))}
      ${!setup.on || host.slidesOff !== undefined ? nothing : (["up", "side"] as const).map((way) => waySelect(way, setup.options, setup[way], host.busy, (id) => write(withSlideWay(setup, way, id))))}
      ${host.slidesOff === undefined ? nothing : html`<p class="tp-tip tp-old">${host.slidesOff}</p>`}`}
    ${line("hold", setup?.on === true ? "Keep holding" : "Hold", "Opens its controls")}
  </div>`;
}

/** Whether a plain tile's color rises with its level. The slide stays as it is,
 * so it is written down where the tile does not say it yet. */
function renderFill(host: TileSettingsHost, ids: readonly string[]): Draw {
  const each = host.slidesOff !== undefined ? [] : hostsOf(host, ids).filter(fills);
  if (each.length === 0) return nothing;
  const on = each.every((h) => watchTileControl(h.tile) === "slider");
  const flip = () => {
    host.endCoalesce();
    applyEach(host, each.reduce((d, h) => {
      const next = setWatchTileControl(d, host.pageId, h.tileId, on ? WATCH_TILE_CONTROL_ABSENT : "slider");
      const slides = slidesOf(h);
      return slides === undefined || slideStored(h.tile) !== undefined ? next : writeSlide(next, slides, slides.setup);
    }, host.document));
  };
  return html`<label class="tp-fill"><span>Fill up to its level<small>The color shows how far up it is</small></span><input type="checkbox" role="switch" .checked=${on} ?disabled=${host.busy} @change=${flip} /></label>`;
}

export const tilePanesStyles = css`
  .pe-layout .ts-insp.ts-tabbed.tp { display: flex; container: tp / inline-size; gap: 0; }
  .tp-in { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; min-width: 0; }
  .tp-body { display: flex; flex-direction: column; min-height: 100%; box-sizing: border-box; }
  .tp-body > .pe-tile-insp { flex: 1 0 auto; display: flex; flex-direction: column; }
  .pe-layout .tp-body .ts-insp.ts-tabbed.tp { flex: 1 0 auto; }
  .tp .tp-b .ts-sec, .tp .tp-b .ts-sec-b, .tp .tp-b .ts-kind > * { padding-inline: 0 !important; }
  .tp-part.ts-tab-panel { display: block; min-width: 0; padding: 16px 18px 20px; border: 1px solid var(--edge); border-radius: 18px; background: var(--sheet); animation: none; flex: none; }
  .pe-layout .ts-tabbed .tp-part.ts-tab-panel { padding: 16px 18px 20px; }
  .tp-well { margin-bottom: 4px; }
  .tp-well .lk-grid { gap: 8px; }
  .tp-well-h:not(:has(*)) { display: none; }
  .tp-well-h { display: flex; justify-content: center; }
  .tp-well .lk-well, .tp-well .lk-well.still { min-height: 150px; padding: 8px; }
  .tp-well .lk-face, .tp-well .lk-well > .pe-head-tile { zoom: .9; }
  .tp-body .pe-tile-pic { display: none; }
  @media (max-height: 940px) { button.tp-row { min-height: 31px; } .tp-tip { display: none; } }
  .tp-tip { margin: 0; text-align: center; font-size: 12px; line-height: 1.35; color: var(--wa-muted); }
  h4.tp-g { margin: 8px 8px 2px; font: 600 12px/1.3 var(--wa-font); color: var(--wa-muted); }
  button.tp-row { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 32px; margin: 0; padding: 0 8px; border: 0; border-radius: 10px; background: none; color: var(--wa-ink); font: 540 14px/1.2 var(--wa-font); text-align: left; cursor: pointer; }
  button.tp-row:hover:not(:disabled) { background: var(--wa-hover); }
  button.tp-row.on { background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4); }
  button.tp-row:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.tp-row:disabled { opacity: .5; cursor: default; }
  .tp-n { flex: none; display: inline-flex; align-items: center; gap: 7px; }
  .tp-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ts-blue, #4c8dff); }
  .tp-v { flex: 1 1 auto; min-width: 0; display: flex; justify-content: flex-end; align-items: center; overflow: hidden; white-space: nowrap; font-size: 13px; font-weight: 450; color: var(--wa-muted); }
  span.tp-v { display: block; text-overflow: ellipsis; text-align: right; }
  button.tp-row.on .tp-v { color: inherit; opacity: .8; }
  .tp-row > svg.ui-icon { flex: none; width: 12px; height: 12px; opacity: .45; }
  .tp-sw { display: inline-block; width: 26px; height: 16px; border-radius: 5px; vertical-align: -3px; background: var(--wa-line-strong); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .12); }
  .tp-ic { display: inline-flex; vertical-align: middle; }
  .tp-h1 { display: flex; align-items: center; gap: 12px; min-height: 30px; margin-bottom: 8px; }
  .tp-h1 h3 { margin: 0; text-transform: none; font: 620 19px/1.2 var(--wa-font); letter-spacing: -.015em; color: var(--wa-ink); }
  button.tp-reset { margin: 0 0 0 auto; padding: 5px 10px; border: 1px solid var(--edge); border-radius: 9px; background: none; color: var(--wa-ink); font: 550 12.5px var(--wa-font); cursor: pointer; }
  button.tp-reset:hover { background: var(--wa-hover); }
  .tp-hint { margin: 0 0 12px; font-size: 13px; line-height: 1.45; color: var(--wa-muted); }
  h5.tp-h { margin: 18px 0 4px; font: 620 14px/1.3 var(--wa-font); color: var(--wa-ink); }
  h5.tp-h:first-child { margin-top: 0; }
  .tp-wide { margin: -2px 0 14px; padding: 9px 12px; border-radius: 11px; font-size: 13px; line-height: 1.45; background: color-mix(in srgb, #f0b14a 15%, transparent); color: light-dark(#6b4300, #ffd796); }
  .tp-wide > span { opacity: .75; }
  .tp-b.ts-part { padding: 0; border-radius: 0; background: none; box-shadow: none; gap: 10px; }
  .tp-b .ts-kind-h { display: none; }
  .tp-b .ts-sec[data-part=control] > .ts-sec-h { display: none; }
  .ts-insp.ts-tabbed.tp .tp-b :is(.ts-top, .ts-grp, .ts-run, .ts-kind) { margin: 0; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; }
  .ts-insp.ts-tabbed.tp .tp-b .ts-tab-top { display: flex; flex-direction: column; gap: 4px; }
  .ts-insp.ts-tabbed.tp .ts-tab-panel .tp-b .ts-tab-top > section.ts-top-rows, .ts-insp.ts-tabbed.tp .tp-b .ts-tab-top > * { padding: 4px 0 !important; background: none !important; box-shadow: none !important; }
  .tp-fields { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; border: 0; min-width: 0; }
  .ts-insp.ts-tabbed.tp .tp-b .tp-lines { margin: 0; padding: 0 !important; background: none !important; box-shadow: none !important; }
  .tp-lines + .tp-lines { margin-top: 10px !important; padding-top: 14px !important; border-top: 1px solid color-mix(in srgb, var(--wa-line) 70%, transparent); border-radius: 0; }
  .tp-line { display: grid; grid-template-columns: 104px minmax(0, 1fr); align-items: center; gap: 10px; min-height: 40px; padding: 4px 0; }
  .tp-line > span { font-size: 13.5px; font-weight: 520; color: var(--wa-ink); }
  .ts-insp.ts-tabbed.tp .tp-line .ts-row-c[data-cell] { grid-area: auto; }
  .tp-looks .lk-grid > .lk-looks { grid-area: auto; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 10px; }
  .tp-looks .lk-grid > .lk-tools { grid-area: auto; justify-self: start; }
  .tp-line [data-cell=style] .ts-row-switch b, .tp-line [data-cell=panel] .ts-sub-h { display: none; }
  .ts-insp.ts-tabbed.tp .tp-b .ts-tab-top > section.ts-top-rows { padding: 4px 0 !important; }
  .tp-line .ts-row-c[data-cell=size], .tp-line .ts-row-c[data-cell=color] { max-width: 190px; }
  .tp-line .ts-row-c[data-cell=panel] { display: block; }
  .tp-line .pe-tile-namef { min-width: 0; }
  .tp-more { --wa-lab: 104px; --ts-lab: 104px; }
  .tp-b .lk-part-tools { margin: 0 0 6px; }
  .tp-lines h5.tp-h { display: flex; align-items: center; gap: 8px; }
  .tp-b .ts-tab-kind { padding: 0; }
  .tp-top { display: grid; gap: 10px 18px; min-width: 0; padding: 12px; border: 1px solid var(--edge); border-radius: 18px; background: var(--sheet); }
  .tp-does { display: flex; flex-direction: column; min-width: 0; }
  .tp-does h4 { margin: 2px 8px 4px; text-transform: none; font: 620 15px/1.3 var(--wa-font); letter-spacing: 0; color: var(--wa-ink); }
  .tp-does svg[width="0"] { display: none; }
  .tp-do, button.tp-do { display: grid; grid-template-columns: 16px 112px minmax(0, 1fr) auto; align-items: center; gap: 9px; width: 100%; min-height: 32px; margin: 0; padding: 3px 8px; border: 0; border-radius: 10px; background: none; text-align: left; font: 450 13.5px/1.35 var(--wa-font); color: var(--wa-ink); box-sizing: border-box; }
  button.tp-do, label.tp-do { cursor: pointer; }
  button.tp-do:hover, label.tp-do:hover { background: var(--wa-hover); }
  button.tp-do:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .tp-w { font-weight: 560; }
  .tp-set { font-size: 12.5px; color: var(--wa-faint, var(--wa-muted)); white-space: nowrap; }
  .tp-way { padding-left: 33px !important; grid-template-columns: 16px 104px minmax(0, 1fr) !important; }
  .tp-way select { height: 30px; padding: 0 26px 0 10px; border: 1px solid var(--edge); border-radius: 9px; font: 540 13px var(--wa-font); max-width: 200px; }
  .tp-note { margin: 0 0 12px; padding: 9px 12px; border-radius: 11px; background: color-mix(in srgb, var(--wa-ink) 6%, transparent); font-size: 13px; line-height: 1.45; color: var(--wa-muted); }
  .tp .ts-top-row:has(.sym-field) { position: relative; }
  .tp .ts-top .sym-field { position: static; }
  .tp .ts-top .sym-field > .sym-menu { left: 0; width: min(420px, 100%); box-sizing: border-box; }
  .tp:not([data-tab="custom"]) .tp-tip { display: none; }
  .tp-kept { margin: 0 2px 10px; font-size: 12.5px; color: var(--wa-muted); }
  .tp-go { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
  .tp-go .tp-reset { flex: none; margin-left: auto; }
  .tp-device .ent-state { display: none; }
  .tp-device .ent-pick::after { content: "Change"; margin-left: auto; padding-left: 8px; font: 560 12.5px var(--wa-font); color: var(--mint); }
  .tp-block-fold { margin-top: 12px !important; padding-top: 0 !important; border-top: 0 !important; }
  .tp-well-h { align-items: center; gap: 8px; font-size: 12.5px; color: var(--wa-muted); }
  .tp-well { container: well / inline-size; }
  .tp-pair { display: flex; justify-content: center; align-items: flex-end; gap: 14px; min-width: 0; }
  /* Any other state to see it in: a small button in the corner. */
  .tp-other { position: absolute; top: 5px; right: 5px; width: 28px; height: 24px; border-radius: 8px; display: grid; place-items: center; color: rgb(255 255 255 / .6); }
  .tp-other:hover, .tp-other:has(select:focus-visible) { background: rgb(255 255 255 / .12); color: #fff; }
  .tp-other.on { background: rgb(255 255 255 / .16); color: #fff; }
  .tp-other svg.ui-icon { width: 14px; height: 14px; }
  .tp-other select { position: absolute; inset: 0; width: 100%; height: 100%; min-width: 0; margin: 0; padding: 0; opacity: 0; cursor: pointer; }
  .tp-pair.wide { flex-direction: column; align-items: center; gap: 10px; }
  .tp-pair figure { display: grid; justify-items: center; gap: 7px; margin: 0; }
  .tp-pair figcaption { font: 560 12.5px/1.2 var(--wa-font); color: rgb(255 255 255 / .72); }
  .tp-well .tp-pair .pe-head-tile { zoom: 1; }
  .tp-well .lk-well:has(.tp-pair) { min-height: 0; padding: 12px 8px 14px; }
  @container tp (width < 560px) { .tp-well .tp-pair .pe-head-tile { zoom: .72; } .tp-well .lk-well:has(.tp-pair) { padding: 8px 8px 10px; } }
  @container well (width < 366px) { .tp-well .tp-pair .pe-head-tile { zoom: .84; } }
  @container well (width < 312px) { .tp-well .tp-pair .pe-head-tile { zoom: .7; } }
  @container well (width < 266px) { .tp-well .tp-pair .pe-head-tile { zoom: .58; } }
  .tp-device { position: relative; margin-bottom: 6px; padding: 0 8px 8px; border-bottom: 1px solid var(--wa-line); }
  .tp-device .ts-sec { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 14px; margin: 0 !important; padding: 0 !important; border: 0 !important; }
  .tp-device .ts-top-lab { margin: 0 !important; padding: 0 !important; }
  .tp-device .ts-top-b, .tp-device .ts-entity-pick, .tp-device .entity-field { margin: 0 !important; padding: 0 !important; min-width: 0; }
  .tp-device .ent-area { display: none; }
  .tp-device .ts-sec:has(input) { align-items: start; }
  .tp-top:has(.tp-device input) { align-items: start !important; }
  .tp-fold { margin-top: 8px; border-top: 1px solid var(--wa-line); }
  .tp-fold > button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; margin: 0; padding: 0; border: 0; background: none; color: var(--wa-ink); font: 560 13.5px var(--wa-font); cursor: pointer; }
  .tp-fold > button svg.ui-icon { width: 12px; height: 12px; margin-left: auto; opacity: .55; transition: rotate .15s; }
  .tp-fold.open > button svg.ui-icon { rotate: 90deg; }
  .tp-s { color: var(--wa-muted); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .tp-do em { font-style: normal; font-size: 12.5px; font-weight: 560; color: var(--mint); }
  .tp-tabs-h { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-bottom: 16px; }
  .tp-tabs { flex: 1 1 300px; display: flex; gap: 2px; padding: 3px; border-radius: 13px; background: color-mix(in srgb, var(--wa-ink) 7%, transparent); }
  .tp-tabs button { flex: 1 1 auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 36px; margin: 0; padding: 0 12px; border: 0; border-radius: 10px; background: none; color: var(--wa-muted); font: 580 14px var(--wa-font); cursor: pointer; white-space: nowrap; }
  .tp-tabs button:hover:not(:disabled) { color: var(--wa-ink); }
  .tp-tabs button.on { background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4); }
  .tp-tabs button:disabled { opacity: .45; cursor: default; }
  .tp-lvl { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; color: var(--wa-muted); }
  .tp-lvl select { width: auto; max-width: 190px; height: 32px; padding: 0 26px 0 10px; border: 1px solid var(--edge); border-radius: 10px; font: 540 13px var(--wa-font); }
  .tp-lvl.wide select { border-color: #f0b14a; }
  .tp-subs { display: flex; flex-wrap: wrap; gap: 6px; margin: -2px 0 14px; }
  .tp-subs button.tp-reset { margin: 0 0 0 auto; border-radius: 9px; padding: 0 12px; font-size: 12.5px; }
  .tp-subs button { display: inline-flex; align-items: center; gap: 6px; height: 32px; margin: 0; padding: 0 13px; border: 1px solid var(--edge); border-radius: 999px; background: none; color: var(--wa-ink); font: 540 13px var(--wa-font); cursor: pointer; }
  .tp-subs button:hover:not(:disabled):not(.on) { background: var(--wa-hover); }
  .tp-subs button.on { border-color: var(--wa-ink); background: var(--wa-ink); color: var(--wa-card); }
  .tp-block + .tp-block { margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--wa-line); }
  .tp-block .tp-h1 { margin-bottom: 6px; }
  .tp-block .tp-h1 h3 { font-size: 16px; }
  .tp-block .lv-looks > .ts-sub-h { display: none; }
  .tp-block .tl-grid { grid-template-columns: repeat(auto-fill, minmax(min(146px, 100%), 1fr)); }
  @container tp (width < 560px) {
    .tp-tabs button { padding: 0 6px; font-size: 13px; }
    .tp-part.ts-tab-panel { padding: 12px !important; }
    .tp-well .lk-well, .tp-well .lk-well.still { min-height: 88px; }
    .tp-well .lk-face, .tp-well .lk-well > .pe-head-tile { zoom: .52; }
    .tp-tip { display: none; }
    /* The page beside it already shows the tile; only the parts need it big. */
    .tp:not([data-tab="custom"]) .tp-top > .tp-well:not(:has(.tp-pair)), .tp[data-tab="custom"] .tp-do { display: none; }
    .tp[data-tab="custom"] .tp-device { margin: 0; padding-bottom: 0; border: 0; }
    .tp-tabs-h { margin-bottom: 10px; gap: 8px; }
    .tp-top { gap: 4px; padding: 10px; }
    .tp-do, button.tp-do { min-height: 32px; padding: 3px 8px; }
  }
  /* The page's own settings, on the right as a tile's are. */
  .pgp-head { padding: 4px 6px 2px; }
  .pgp-head h3 { margin: 0; text-transform: none; font: 640 20px/1.25 var(--wa-font); letter-spacing: -.015em; color: var(--wa-ink); }
  .pgp-head p { margin: 4px 0 0; font-size: 13.5px; line-height: 1.45; color: var(--wa-muted); }
  .pgp .tl-gt { margin: 4px 2px 10px; }
  .pgp .pb-looks { display: grid; grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); gap: 10px; }
  .pgp .pb-looks + .tl-gt { margin-top: 24px; }
  .pgp button.pb-look { max-width: none; padding: 12px 8px 9px; border-color: var(--wa-line); background: var(--wa-raised, var(--wa-card)); }
  .pgp button.pb-look .tl-name { width: 100%; box-sizing: border-box; }
  .pgp button.pb-look.on { border-color: var(--wa-hue-green, #1d8455); box-shadow: inset 0 0 0 1px var(--wa-hue-green, #1d8455); }
  .pgp-line { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 44px; font: 540 14px/1.35 var(--wa-font); color: var(--wa-ink); }
  .pgp-line small { display: block; margin-top: 2px; font-size: 12.5px; font-weight: 450; color: var(--wa-muted); }
  .pgp-line .tp-reset { margin: 0; padding: 7px 13px; }
  .pgp-slide { margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--wa-line); }
  .pgp .pb-end { margin-top: 22px; padding-top: 16px; border-top: 1px solid var(--wa-line); flex-wrap: wrap; justify-content: flex-start; }
  .pgp .pb-end .pe-del-page { margin-left: auto; }
  .pgp .pgp-tight { margin-top: 0 !important; padding-top: 4px !important; border-top: 0 !important; }
  .pgp .pe-pg-devs > .ts-top-lab, .pgp .pgp-tight .tp-h1 { display: none; }
  .pgp-bar { flex: none; min-width: 0; margin: 0 0 10px; }
  button.pgp-open { display: flex; align-items: center; gap: 9px; width: 100%; height: 44px; margin: 0; padding: 0 14px; border: 1px solid var(--edge); border-radius: 14px; background: var(--sheet); color: var(--wa-ink); font: 580 14px var(--wa-font); cursor: pointer; }
  button.pgp-open svg.ui-icon { width: 15px; height: 15px; color: var(--wa-muted); }
  button.pgp-open svg.ui-icon:last-child { margin-left: auto; width: 12px; height: 12px; }
  button.pgp-open[aria-expanded="true"] svg.ui-icon:last-child { rotate: 180deg; }
  .pgp-tray { max-height: 60vh; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; padding: 8px 0 0; }
  .tp-top .pe-group-line { margin: 0; }
  .tp-tip.tp-old { margin: 4px 2px 0; }
  .tp-all { display: flex; justify-content: flex-end; margin-top: 16px; }
  label.tp-fill { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 6px 2px; cursor: pointer; font: 520 14px/1.3 var(--wa-font); color: var(--wa-ink); }
  label.tp-fill > span { flex: 1; min-width: 0; }
  label.tp-fill small { display: block; font-size: 12px; font-weight: 450; color: var(--wa-muted); }
  button.tb-btn.pgp-btn { display: inline-flex; align-items: center; gap: 7px; padding: 0 13px; border: 1px solid var(--wa-line-strong); border-radius: 999px; font-weight: 540; }
  button.tb-btn.pgp-btn svg.ui-icon { width: 14px; height: 14px; }
  button.tb-btn.pgp-btn.on { border-color: transparent; background: light-dark(#d2eee7, #28443f); color: light-dark(#14594a, #b7f6e4); }
  @container tp (min-width: 560px) {
    .tp-top { grid-template-columns: minmax(200px, 40%) minmax(0, 1fr); align-items: center; }
    .tp-top:not(:has(.tp-does)) { grid-template-columns: minmax(0, 1fr); }
  }
`;
