// The Add tile dialog's entity list, without any drawing: which entities can
// still be added to a page, ranked by the panel's own entity search, filtered
// by kind, shown a page of rows at a time, and the words the dialog says.
//
// Home Assistant hands the panel a new `hass` several times a second, each
// with new state objects. Nothing in the list depends on a state's value, so
// the pool is rebuilt only when what it is made of changes: the entity ids,
// their friendly names, the registries the area comes from, the entity ids
// on the page and the rows kept after an add (`WatchAddListCache`). A tick
// then hands back the very same arrays, and the rows neither move nor lose
// the highlight.
//
// Plan: app repo docs/pages_in_home_assistant_step3.md ("3c build contract").

import { type EntityChoice, areaLookup, entityChoices, searchEntities } from "../editors.js";
import type { HassEntityState, HassLike } from "../ha-api.js";
import { MIN_WATCH_VERSION_FOR_PHONE_TILES, watchSupportsPhoneTiles } from "../version.js";
import { type SettingDevice, deviceNoun } from "../watch-settings.js";
import {
  type WatchAddRefusal,
  type WatchHassView,
  type WatchPhoneAddKind,
  type WatchTileAdd,
  WATCH_ASSIST_ENTITY_ID,
  WATCH_MUSIC_ASSISTANT_REQUIRED_TEXT,
  WATCH_SPEAK_ENTITY_ID,
  WATCH_HOUSE_ENTITY_IDS,
  WATCH_TILE_APP,
  WATCH_TILE_DEFAULTS,
  watchAddableDomain,
  watchEntityDefaults,
  watchLibraryTileLook,
  watchMediaPlayersFromHass,
} from "./tile-new.js";
import { VIRTUAL_TILE_KINDS, tileKindPlural } from "./model.js";
import { generalCopy } from "../device-platform.js";

/** One row: the panel's search row, plus the plain name of the entity's kind
 * in plural, the panel's own (`tileKindPlural`: "Lights", "People"). */
export interface WatchAddCandidate extends EntityChoice {
  kind: string;
}

/** One choice of the kind filter: its plain name and how many entities of
 * that kind can still be added. */
export interface WatchAddKind {
  name: string;
  count: number;
}

export interface WatchAddPool {
  /** Every entity that can still be added, and the kept rows, by name. */
  candidates: readonly WatchAddCandidate[];
  /** The entities on the page already (not kept), so a search that finds
   * only those can say so. */
  onPage: readonly WatchAddCandidate[];
  /** The kinds among the candidates, by name. */
  kinds: readonly WatchAddKind[];
  /** Entities whose kind the watch has no tile for. */
  leftOut: number;
}

/** What the pool is made of. */
export interface WatchAddPoolInput {
  hass: Pick<HassLike, "entities" | "devices" | "areas"> & {
    states: Readonly<Record<string, HassEntityState | undefined>>;
  };
  /** The entity ids of the page's tiles. */
  onPage: ReadonlySet<string>;
  /** Entities added during this search: they stay in the list, marked added,
   * until the search changes, so the row a person just used does not vanish
   * from under the pointer. */
  keep: ReadonlySet<string>;
  /** Entities left out of the pool: a camera's other streams
   * (`watchHiddenCameraIds`), so each camera is one row. One on the page
   * or kept still shows. */
  hidden?: ReadonlySet<string>;
}

function byName(a: WatchAddKind, b: WatchAddKind): number {
  return a.name.localeCompare(b.name);
}

/**
 * The pool: every entity in `states` whose domain the watch has a tile for
 * (`watchAddableDomain`) and that is not on the page yet, plus the kept
 * ones, as the panel's search builds its rows (`entityChoices`: friendly
 * name, else the id; the area from the registries; sorted by name). The
 * kinds count only what can still be added.
 */
export function watchAddPool(input: WatchAddPoolInput): WatchAddPool {
  const { hass, onPage, keep, hidden } = input;
  const listed: Record<string, HassEntityState> = {};
  const already: Record<string, HassEntityState> = {};
  const kindOf = new Map<string, string>();
  let leftOut = 0;
  // A frontend between connections can hand out a `hass` with no states yet.
  for (const [id, state] of Object.entries(hass.states ?? {})) {
    if (state === undefined) continue;
    const addable = watchAddableDomain(id);
    if (addable === undefined) {
      leftOut += 1;
      continue;
    }
    if (hidden?.has(id) === true && !onPage.has(id) && !keep.has(id)) continue;
    kindOf.set(id, tileKindPlural(addable.domain));
    if (onPage.has(id) && !keep.has(id)) already[id] = state;
    else listed[id] = state;
  }
  // The lookup reads only the three registries.
  const areaOf = areaLookup(hass as HassLike);
  const withKind = (c: EntityChoice): WatchAddCandidate => ({ ...c, kind: kindOf.get(c.entityId) ?? "" });
  const candidates = entityChoices(listed, undefined, areaOf).map(withKind);
  const counts = new Map<string, number>();
  for (const c of candidates) {
    if (onPage.has(c.entityId)) continue;
    counts.set(c.kind, (counts.get(c.kind) ?? 0) + 1);
  }
  const kinds = [...counts].map(([name, count]) => ({ name, count })).sort(byName);
  return { candidates, onPage: entityChoices(already, undefined, areaOf).map(withKind), kinds, leftOut };
}

/**
 * The rows for a search: the pool narrowed to one kind (`""` for all), then
 * ranked by the panel's entity search (`searchEntities`) with no limit; the
 * dialog pages through them itself. An empty search keeps the pool's order,
 * by name.
 */
export function watchAddResults(
  candidates: readonly WatchAddCandidate[],
  query: string,
  kind: string,
): WatchAddCandidate[] {
  const pool = kind === "" ? candidates : candidates.filter((c) => c.kind === kind);
  return searchEntities(pool, query, Number.POSITIVE_INFINITY) as WatchAddCandidate[];
}

/**
 * The pool and the rows, built again only when what they are made of
 * changed. Keep one per dialog (`uiState`): the arrays it hands back are the
 * same objects for as long as nothing that matters moved.
 */
export class WatchAddListCache {
  private ids: string[] = [];
  private names: unknown[] = [];
  private registries: readonly unknown[] = [];
  private pageKey = "";
  private keepKey = "";
  private hidden: ReadonlySet<string> | undefined;
  private pool: WatchAddPool | undefined;
  private resultsFor: { pool: WatchAddPool; query: string; kind: string } | undefined;
  private results: WatchAddCandidate[] = [];

  /** The pool for this input: the last one when the entity ids, their
   * friendly names, the registry objects, the page's entity ids and the
   * kept rows are as they were. State values never count. */
  poolFor(input: WatchAddPoolInput): WatchAddPool {
    const { hass } = input;
    const ids: string[] = [];
    const names: unknown[] = [];
    for (const id in hass.states) {
      ids.push(id);
      names.push(hass.states[id]?.attributes?.friendly_name);
    }
    const registries = [hass.entities, hass.devices, hass.areas];
    const pageKey = [...input.onPage].sort().join("\n");
    const keepKey = [...input.keep].sort().join("\n");
    const same =
      this.pool !== undefined &&
      pageKey === this.pageKey &&
      keepKey === this.keepKey &&
      input.hidden === this.hidden &&
      sameItems(ids, this.ids) &&
      sameItems(names, this.names) &&
      sameItems(registries, this.registries);
    if (!same) {
      this.pool = watchAddPool(input);
      this.ids = ids;
      this.names = names;
      this.registries = registries;
      this.pageKey = pageKey;
      this.keepKey = keepKey;
      this.hidden = input.hidden;
    }
    return this.pool!;
  }

  /** The rows of `pool` for a search and a kind: the last ones when all
   * three are as they were. */
  resultsOf(pool: WatchAddPool, query: string, kind: string): WatchAddCandidate[] {
    const last = this.resultsFor;
    if (last === undefined || last.pool !== pool || last.query !== query || last.kind !== kind) {
      this.results = watchAddResults(pool.candidates, query, kind);
      this.resultsFor = { pool, query, kind };
    }
    return this.results;
  }
}

function sameItems(a: readonly unknown[], b: readonly unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

// ── paging and the highlight ─────────────────────────────────────────────

/** How many rows the list draws at first, and how many more each "Show
 * more" adds. A home can hold thousands of entities; drawing them all on
 * every keystroke is what makes a list slow to type in. */
export const WATCH_ADD_ROWS = 60;

/** How many rows to draw: at least one page, at most all, and always far
 * enough to include the highlighted row. */
export function watchAddRowCount(total: number, shown: number, highlight: number): number {
  const wanted = Math.max(shown, WATCH_ADD_ROWS);
  const reach = highlight >= 0 ? Math.ceil((highlight + 1) / WATCH_ADD_ROWS) * WATCH_ADD_ROWS : 0;
  return Math.min(total, Math.max(wanted, reach));
}

/** Where the highlight is: the row of the highlighted entity, else the first
 * row; -1 when there are no rows. The entity, not the place, is what is
 * kept, so a row added or removed above it does not move it to another. */
export function watchAddHighlightIndex(results: readonly EntityChoice[], highlighted: string | undefined): number {
  if (results.length === 0) return -1;
  if (highlighted === undefined) return 0;
  const at = results.findIndex((c) => c.entityId === highlighted);
  return at < 0 ? 0 : at;
}

/** The highlight moved by `delta` rows, held inside the list (no wrap: the
 * last row of a long list is not a step away from the first). */
export function watchAddStep(index: number, delta: number, length: number): number {
  if (length === 0) return -1;
  return Math.max(0, Math.min(length - 1, index + delta));
}

/** The row to highlight after the one at `index` was added: the next one
 * that can still be added, else the one before it, else the same row. */
export function watchAddNextOpen(
  results: readonly EntityChoice[],
  index: number,
  isAdded: (entityId: string) => boolean,
): number {
  for (let i = index + 1; i < results.length; i += 1) if (!isAdded(results[i]!.entityId)) return i;
  for (let i = index - 1; i >= 0; i -= 1) if (!isAdded(results[i]!.entityId)) return i;
  return index;
}

// ── app tiles ────────────────────────────────────────────────────────────

/** The Designer button and its size sheet (app repo
 * docs/designer_tile_plan_2026-12.md): the kind's one name, what it does,
 * what it does. Not one of `WATCH_APP_ADD_BUTTONS`: it adds the tile and
 * closes the dialog, and the tile's settings offer how it starts. */
export const WATCH_DESIGNER_ADD_WORDS = {
  label: appNameOf("designer"),
  hint: "Draw the tile yourself in the complication editor: values, gauges, charts, lists and taps",
} as const;

function appNameOf(kind: string): string {
  return VIRTUAL_TILE_KINDS[kind] ?? kind;
}

/** The app tile buttons the dialog shows. */
export type WatchAppAddKey = "musicHub" | "template" | "assist" | "speak" | "pointControl" | "leaving" | "hush" | "lockup" | "check";

export interface WatchAppAddButton {
  key: WatchAppAddKey;
  /** The button's words: the kind's name in `VIRTUAL_TILE_KINDS`. */
  label: string;
  /** The phone's chip the button sits under. */
  chip: "Media" | "Others";
  /** The SF Symbol a new tile of the kind carries, drawn on the button. */
  icon: string | undefined;
  /** The one line under the button's name: what the tile does. */
  hint: string;
  /** The line after an add. */
  done: string;
}

/** A button's name: its kind's one name (`VIRTUAL_TILE_KINDS`), so the
 * button, the tile list and the settings title cannot drift apart. */
const appName = (kind: string): string => VIRTUAL_TILE_KINDS[kind] ?? kind;

/** The icon an entity add of the app's fixed id gets (Assist, Speak). */
const entityIcon = (entityId: string): string | undefined => watchEntityDefaults({ entityId }, undefined).icon;

/** The app tile buttons in the dialog's order: Music (the phone's Media
 * chip), then Template, Assist, Speak, Point control, Leaving, Hush, Lock Up
 * and Home Check (its Others chip). No Webhook inbox: on the phone that add is
 * Debug only. A new Speak tile has no speakers yet, so its line says where to
 * pick them. Leaving, Hush, Lock Up and Home Check are named by their own tile
 * (`tile-app.json` `house`), not by their kind, and each may be on a page
 * once. */
export const WATCH_APP_ADD_BUTTONS: readonly WatchAppAddButton[] = [
  {
    key: "musicHub", label: appName("music_hub"), chip: "Media", icon: WATCH_TILE_APP.musicHub.add.icon,
    hint: "Now playing, on your Music Assistant speakers", done: `Added a ${appName("music_hub")} tile.`,
  },
  {
    key: "template", label: appName("template"), chip: "Others", icon: WATCH_TILE_APP.template.add.icon,
    hint: "Shows text from a Home Assistant template", done: `Added a ${appName("template")} tile.`,
  },
  {
    key: "assist", label: appName("assist"), chip: "Others", icon: entityIcon(WATCH_ASSIST_ENTITY_ID),
    hint: "Ask Home Assistant's Assist by voice", done: `Added an ${appName("assist")} tile.`,
  },
  {
    key: "speak", label: appName("speak_message"), chip: "Others", icon: entityIcon(WATCH_SPEAK_ENTITY_ID),
    hint: "Says a message out loud on your speakers",
    done: `Added a ${appName("speak_message")} tile. Pick its speakers in the tile's settings before saving.`,
  },
  {
    key: "pointControl", label: appName("point_control"), chip: "Others", icon: WATCH_TILE_APP.pointControl.add.icon,
    hint: "Aim at a device to control it", done: `Added a ${appName("point_control")} tile.`,
  },
  {
    key: "leaving", label: WATCH_TILE_APP.house.add.leaving.customLabel, chip: "Others", icon: WATCH_TILE_APP.house.add.leaving.icon,
    hint: "Turns off lights, fans and players, with Undo",
    done: `Added the ${WATCH_TILE_APP.house.add.leaving.customLabel} tile.`,
  },
  {
    key: "hush", label: WATCH_TILE_APP.house.add.hush.customLabel, chip: "Others", icon: WATCH_TILE_APP.house.add.hush.icon,
    hint: "Quiets the players, and plays them again",
    done: `Added the ${WATCH_TILE_APP.house.add.hush.customLabel} tile.`,
  },
  {
    key: "lockup", label: WATCH_TILE_APP.house.add.lockup.customLabel, chip: "Others", icon: WATCH_TILE_APP.house.add.lockup.icon,
    hint: "Locks up and arms, after a look at what is open",
    done: `Added the ${WATCH_TILE_APP.house.add.lockup.customLabel} tile.`,
  },
  {
    key: "check", label: WATCH_TILE_APP.house.add.check.customLabel, chip: "Others", icon: WATCH_TILE_APP.house.add.check.icon,
    hint: "Low batteries, offline devices, updates, backups",
    done: `Added the ${WATCH_TILE_APP.house.add.check.customLabel} tile.`,
  },
];

/** The dialog's other kinds, each a button in its group under "Other
 * tiles": the layout kinds, the links, and the iPhone's library lists. */
export type WatchAddKindKey = "spacer" | "header" | "pageLink" | "peekLink" | "httpAction" | "statusPage";

/** What a kind's button says and draws: its one name, the SF Symbol a new
 * tile of the kind carries (none for a spacer or a header) and one line. */
export interface WatchAddKindWords {
  label: string;
  icon: string | undefined;
  hint: string;
}

export const WATCH_ADD_KIND_WORDS: Readonly<Record<WatchAddKindKey, WatchAddKindWords>> = {
  spacer: { label: appName("spacer"), icon: undefined, hint: "Empty space between tiles" },
  header: { label: appName("divider"), icon: undefined, hint: "A line across the page, with a title if you like" },
  pageLink: { label: appName("page"), icon: WATCH_TILE_DEFAULTS.pageLink.icon, hint: "Goes to another page" },
  peekLink: { label: appName("show_page"), icon: WATCH_TILE_DEFAULTS.peekLink.icon, hint: "Opens a page over this one for a quick look" },
  httpAction: { label: appName("http_action"), icon: watchLibraryTileLook("httpAction").icon, hint: "Runs one of your HTTP actions" },
  statusPage: { label: appName("status_page"), icon: watchLibraryTileLook("statusPage").icon, hint: "Opens one of your status pages" },
};

/** Every kind with a card under "Other tiles". */
export type WatchAddCardKey = WatchAddKindKey | WatchAppAddKey | WatchPhoneAddKind | "homeMap" | "mapPage" | "designer";

/** The groups of kinds, named for what a tile of the group is for. */
export type WatchAddGroupKey = "go" | "layout" | "house" | "do" | "show";

/** The titles over the other kinds. */
export const WATCH_ADD_OTHER_TITLE = "Other tiles";
export const WATCH_ADD_GROUP_TITLES: Readonly<Record<WatchAddGroupKey, string>> = {
  go: "Go somewhere",
  layout: "Layout",
  house: "For the whole house",
  do: "Do something",
  show: "Show something",
};

/** The groups in the view's order, each with its kinds in theirs. Go
 * somewhere and Layout share the first row: three cards, then Layout's two
 * as small cards one over the other. The kinds only the iPhone draws
 * (`WATCH_PHONE_ADD_BUTTONS`) are a group of their own, last. */
export const WATCH_ADD_GROUPS: readonly { key: WatchAddGroupKey; cards: readonly WatchAddCardKey[] }[] = [
  { key: "go", cards: ["pageLink", "peekLink", "statusPage"] },
  { key: "layout", cards: ["spacer", "header"] },
  { key: "house", cards: ["leaving", "hush", "lockup", "check"] },
  { key: "do", cards: ["assist", "speak", "httpAction", "pointControl"] },
  { key: "show", cards: ["musicHub", "template", "homeMap", "mapPage", "designer"] },
];

/** Every kind the view can offer: the groups' kinds, then the iPhone's. */
export function watchAddCardKeys(): WatchAddCardKey[] {
  return [...WATCH_ADD_GROUPS.flatMap((g) => g.cards), ...WATCH_PHONE_ADD_BUTTONS.map((b) => b.key)];
}

/** Whether the search finds a kind: every word typed is in its name, its
 * line or its group's title. An empty search finds every kind. */
export function watchAddCardFinds(query: string, words: { label: string; hint: string }, group: string): boolean {
  const typed = query.trim().toLowerCase().split(/\s+/).filter((w) => w !== "");
  if (typed.length === 0) return true;
  const text = `${words.label} ${words.hint} ${group}`.toLowerCase();
  return typed.every((w) => text.includes(w));
}

/** What a kind's card says about the page: "On the page" for a kind a page
 * holds once, "2 on the page" for one that may repeat, nothing while the
 * page has none. */
export function watchAddOnPageText(count: number, once: boolean): string {
  if (count <= 0) return "";
  return once ? "On the page" : `${count} on the page`;
}

/** What a device's card says once its tile is on the page. */
export const WATCH_ADD_ADDED_TEXT = "Added";

/** The device cards drawn before "Show more": with the card that says how
 * many are left, two rows of four. Each press shows this many more. */
export const WATCH_ADD_SHELF = 7;
export const WATCH_ADD_SHELF_MORE = 24;

/** How many device cards to draw: the shelf, what Show more asked for, and
 * far enough to hold the highlighted one. One card left over is drawn too,
 * in the place of the card that would say so. */
export function watchAddShelfCount(total: number, shown: number, highlight: number): number {
  const wanted = Math.max(shown, WATCH_ADD_SHELF, highlight + 1);
  return total - wanted <= 1 ? total : wanted;
}

/** The view's own words: the bar, the two cards' titles and the search. */
export const WATCH_ADD_VIEW_WORDS = {
  title: "Add a tile",
  back: "Page",
  backTitle: "Back to the page's settings",
  start: "Click a tile to add it. Add as many as you like.",
  undo: "Undo",
  done: "Done",
  devices: "Your devices",
  others: WATCH_ADD_OTHER_TITLE,
  othersLine: "Each picture shows the tile you get",
  search: "Search your devices by name, room or kind",
  more: "more devices",
  showMore: "Show more",
  noKinds: "No tile of that name.",
} as const;

/**
 * The add a button makes: a template, music hub or point control tile with an
 * id of its own, or an entity add of the fixed assist or speak message id
 * through its picker, or an entity add of the fixed `house.leaving`,
 * `house.hush`, `house.lockup` or `house.check` id. A music hub reads the home's media players from
 * `hass.states`, so it lists the players that can group as the phone does.
 */
export function watchAppAdd(key: WatchAppAddKey, hass: Pick<WatchHassView, "states">): WatchTileAdd {
  switch (key) {
    case "template":
    case "pointControl":
      return { kind: key };
    case "musicHub":
      return { kind: "musicHub", players: watchMediaPlayersFromHass(hass) };
    case "assist":
      return { kind: "entity", entityId: WATCH_ASSIST_ENTITY_ID, picker: WATCH_TILE_APP.assist.add.picker };
    case "speak":
      return { kind: "entity", entityId: WATCH_SPEAK_ENTITY_ID, picker: WATCH_TILE_APP.speak.add.picker };
    case "leaving":
    case "hush":
    case "lockup":
    case "check":
      return { kind: "entity", entityId: WATCH_HOUSE_ENTITY_IDS[key] };
  }
}

/**
 * Why a button cannot add, or undefined when it can. Music Hub needs Music
 * Assistant (any config entry of the domain, the phone's rule, or an entity
 * of its platform): only when it is known to be missing is the button off.
 * While that is not known (still asking, or the call failed, as it can for
 * a user who is no administrator) the button stays on. A tile only the
 * iPhone draws is refused while a watch that picks the page runs an app too
 * old to skip it (`oldWatch`, from `watchPhoneTilesGroup`): that watch would
 * draw it as a grey placeholder.
 */
export function watchAppAddBlockedText(
  key: WatchAppAddKey | WatchPhoneAddKind,
  musicAssistant: boolean | undefined,
  oldWatch?: WatchOldWatch,
): string | undefined {
  if (key === "musicHub" && musicAssistant === false) return WATCH_MUSIC_ASSISTANT_REQUIRED_TEXT;
  if (isPhoneAddKey(key) && oldWatch !== undefined) return watchPhoneTilesBlockedText(oldWatch);
  return undefined;
}

// ── tiles only the iPhone draws ──────────────────────────────────────────

// General copy (`generalCopy`): "phone" in every home.

/** The group's title, last in the dialog. */
export function watchPhoneGroupTitle(): string {
  return generalCopy("iPhone only", "Phone only");
}

/** What each of its rows says on a watch's editor, where it is greyed. */
export function watchPhoneGreyedText(): string {
  return `Shown on the ${generalCopy("iPhone", "phone")} only`;
}

/** What the open group says under its rows: such a tile goes on the
 * iPhone's screen alone, Off on the watch's. */
export function watchPhoneLandsText(): string {
  return `Lands on the ${generalCopy("iPhone", "phone")} only. The watch cannot draw it.`;
}

/** What follows the line after an add of one of them. */
export function watchPhoneAddedText(): string {
  return `It is on the ${generalCopy("iPhone", "phone")} only.`;
}

/** One button of the group: the kind, its words, the SF Symbol its new tile
 * carries, its one line and the line after an add. */
export interface WatchPhoneAddButton {
  key: WatchPhoneAddKind;
  label: string;
  icon: string | undefined;
  hint: string;
  done: string;
}

const phoneIcon = (key: WatchPhoneAddKind): string | undefined => WATCH_TILE_APP.phoneTiles[key]?.add.icon;

/** The group's buttons, in the order of the app's kinds. */
export const WATCH_PHONE_ADD_BUTTONS: readonly WatchPhoneAddButton[] = [
  { key: "map", label: "Map", icon: phoneIcon("map"), hint: "Shows people and places on a map", done: "Added a Map tile." },
  { key: "chart", label: "Chart", icon: phoneIcon("chart"), hint: "Graphs a sensor's history", done: "Added a Chart tile." },
  { key: "textField", label: "Text field", icon: phoneIcon("textField"), hint: "Sends typed text to a Home Assistant entity", done: "Added a Text field tile." },
  { key: "web", label: "Web card", icon: phoneIcon("web"), hint: "Shows a web page", done: "Added a Web card tile." },
];

function isPhoneAddKey(key: string): key is WatchPhoneAddKind {
  return WATCH_PHONE_ADD_BUTTONS.some((b) => b.key === key);
}

/** The add a phone button makes. */
export function watchPhoneAdd(key: WatchPhoneAddKind): WatchTileAdd {
  return { kind: key };
}

/** A watch that picks the page and runs an app too old to skip the iPhone
 * only tiles: its name and the version it reported. */
export interface WatchOldWatch {
  name: string;
  version: string;
}

/** A device that picks the page, as the group reads it. */
export interface WatchPhoneTilesPicker {
  kind: "watch" | "iphone";
  name: string;
  /** The app version it reported; null or absent when none. */
  version?: string | null;
}

/**
 * How the group shows:
 * - `hidden`: no iPhone picks the page and none is previewed, so the kinds
 *   would show nowhere.
 * - `greyed`: listed but off, on a watch's editor (or the watch preview in
 *   library mode), so a person learns the kinds exist.
 * - `open`: on an iPhone's editor or preview. `oldWatch` is set when a watch
 *   that also picks the page runs an app below
 *   `MIN_WATCH_VERSION_FOR_PHONE_TILES`; the buttons then refuse and say so.
 */
export interface WatchPhoneTilesGroup {
  state: "hidden" | "greyed" | "open";
  oldWatch?: WatchOldWatch;
}

/**
 * The group for the device the page is shown on and the devices that pick
 * the page. A watch whose version is not reported is taken as new enough
 * (`watchSupportsPhoneTiles`); of several old ones the first is named.
 */
export function watchPhoneTilesGroup(shown: SettingDevice, pickers: readonly WatchPhoneTilesPicker[]): WatchPhoneTilesGroup {
  const phonePicks = pickers.some((p) => p.kind === "iphone");
  if (shown !== "iphone" && !phonePicks) return { state: "hidden" };
  if (shown !== "iphone") return { state: "greyed" };
  const old = pickers.find((p) => p.kind === "watch" && !watchSupportsPhoneTiles(p.version));
  return old === undefined ? { state: "open" } : { state: "open", oldWatch: { name: old.name, version: old.version ?? "" } };
}

/** The group a host shows: the one the editor worked out, else by the
 * device alone (open on an iPhone, hidden on a watch). */
export function watchPhoneTilesGroupOf(group: WatchPhoneTilesGroup | undefined, shown: SettingDevice): WatchPhoneTilesGroup {
  return group ?? (shown === "iphone" ? { state: "open" } : { state: "hidden" });
}

/** "Jesse's watch runs 3.1.0; iPhone only tiles need 3.2.0." */
export function watchPhoneTilesBlockedText(watch: WatchOldWatch): string {
  return `${watch.name} runs ${watch.version}; ${generalCopy("iPhone", "phone")} only tiles need ${MIN_WATCH_VERSION_FOR_PHONE_TILES}.`;
}

// ── words ────────────────────────────────────────────────────────────────

/** Why an add was refused, in plain words. `name` is what was being added,
 * for the entity already on the page. */
export function watchAddRefusalText(refusal: WatchAddRefusal, name?: string): string {
  switch (refusal) {
    case "onPage":
      return name ? `${name} is already on this page.` : "That entity is already on this page.";
    case "smartPage":
      return "This page fills itself with tiles, so none can be added by hand.";
    case "mapPage":
      return "This is a map page: it holds its Home map tile alone, so no tiles can be added. Press Make it a normal page in its settings to add some.";
    case "systemPage":
      return "This page belongs to the app, so no tiles can be added to it.";
    case "noPage":
      return "This page is gone. It may have been deleted somewhere else.";
    case "badItems":
      return "The tiles on this page could not be read, so adding one would lose them.";
  }
}

/** The words while the editor refuses every edit (a save is out). */
export const WATCH_ADD_BUSY_TEXT = "Wait a moment: the page is being saved.";

/** The foot line: how many tiles this visit added. Empty before the first
 * add, so the foot is only the Done button until there is something to
 * count. */
export function watchAddedCountText(count: number): string {
  if (count <= 0) return "";
  return count === 1 ? "1 tile added." : `${count} tiles added.`;
}

/** The line under the list about entities the device showing the page
 * (`device`) has no tile for, or undefined when there are none. */
export function watchLeftOutText(count: number, device: SettingDevice = "watch"): string | undefined {
  if (count <= 0) return undefined;
  const noun = deviceNoun(device);
  return count === 1
    ? `1 entity is left out: the ${noun} has no tile for its kind.`
    : `${count} entities are left out: the ${noun} has no tile for their kind.`;
}

/** The "Show more" row: how many the next press adds, of how many left. */
export function watchAddMoreText(left: number): string {
  const next = Math.min(left, WATCH_ADD_ROWS);
  return next === left ? `Show ${left} more` : `Show ${next} more (${left} left)`;
}

/** The words when the list has no rows. `onPage` is what the same search
 * finds among the page's own entities: a person looking for a light that is
 * on the page already learns that it is, rather than that it does not
 * exist. `onPageCount` is how many addable entities the page holds, so an
 * empty pool can tell a full page from a home with nothing to add.
 * `device` is the device showing the page. */
export function watchAddEmptyText(
  query: string,
  kind: string,
  poolSize: number,
  onPage: readonly { name: string }[] = [],
  onPageCount?: number,
  device: SettingDevice = "watch",
): string {
  if (poolSize === 0) {
    // `onPageCount`, the entities of the pool on the page already: none at
    // all means Home Assistant has nothing the watch has a tile for.
    return onPageCount === 0
      ? `Home Assistant has no entity the ${deviceNoun(device)} has a tile for.`
      : `Every entity the ${deviceNoun(device)} has a tile for is on this page already.`;
  }
  if (query.trim() !== "" && onPage.length > 0) {
    return onPage.length === 1
      ? `${onPage[0]!.name} is already on this page.`
      : `The ${onPage.length} entities that match are already on this page.`;
  }
  // The kind's plain name is a plural ("Lights") for most kinds and not for
  // some ("Climate", "Weather"), so the words never put it in a sentence.
  if (query.trim() !== "") return kind === "" ? "Nothing matches that search." : "Nothing of that kind matches the search.";
  return kind === "" ? "Nothing left to add." : "Nothing of that kind is left to add.";
}
