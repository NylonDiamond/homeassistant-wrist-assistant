// The Add a tile view's devices as a list, without any drawing: which can still
// be added to a page, ranked by the panel's own entity search, filtered by
// kind, and the words the view says. The rooms they stand in while nothing is
// searched are `add-tile-rooms.ts`.
//
// Home Assistant hands the panel a new `hass` several times a second, each
// with new state objects. Nothing in the list depends on a state's value, so
// the pool is rebuilt only when what it is made of changes: the entity ids,
// their friendly names and the registries the area comes from
// (`WatchAddListCache`). A tick then hands back the very same arrays, and the
// rows neither move nor lose the highlight. An add changes nothing either: a
// device may be on a page more than once, so it stays in the list.
//
// Contract: app repo docs/page_editor_plan_2026-12.md ("Add tile").

import { type EntityChoice, areaLookup, entityChoices, searchEntities } from "../editors.js";
import { productName, type HassEntityState, type HassLike } from "../ha-api.js";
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
import { liveEntityOf, liveFoundRoles, liveInSeasonOf } from "./live-home.js";
import { LIVE_FACES, type LiveFace, liveFace, liveFaceFits, liveFacesWithoutEntity, liveIsLook, liveIsSubject } from "./live-tiles.js";
import { VIRTUAL_TILE_KINDS, tileKindPlural } from "./model.js";
import { generalCopy } from "../device-platform.js";

/** One row: the panel's search row, plus the plain name of the entity's kind
 * in plural, the panel's own (`tileKindPlural`: "Lights", "People"). */
export interface WatchAddCandidate extends EntityChoice {
  kind: string;
}

/** One choice of the kind filter: its plain name and how many entities of
 * that kind the home has. */
export interface WatchAddKind {
  name: string;
  count: number;
}

export interface WatchAddPool {
  /** Every entity that can be added, by name. */
  candidates: readonly WatchAddCandidate[];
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
  /** Entities left out of the pool: a camera's other streams
   * (`watchHiddenCameraIds`), so each camera is one row. One on the page
   * still shows. */
  hidden?: ReadonlySet<string>;
}

function byName(a: WatchAddKind, b: WatchAddKind): number {
  return a.name.localeCompare(b.name);
}

/**
 * The pool: every entity in `states` whose domain the watch has a tile for
 * (`watchAddableDomain`), on the page or not, as the panel's search builds its
 * rows (`entityChoices`: friendly name, else the id; the area from the
 * registries; sorted by name).
 */
export function watchAddPool(input: WatchAddPoolInput): WatchAddPool {
  const { hass, onPage, hidden } = input;
  const listed: Record<string, HassEntityState> = {};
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
    if (hidden?.has(id) === true && !onPage.has(id)) continue;
    kindOf.set(id, tileKindPlural(addable.domain));
    listed[id] = state;
  }
  // The lookup reads only the three registries.
  const areaOf = areaLookup(hass as HassLike);
  const withKind = (c: EntityChoice): WatchAddCandidate => ({ ...c, kind: kindOf.get(c.entityId) ?? "" });
  const candidates = entityChoices(listed, undefined, areaOf, (id, name) => productName(hass, id, name)).map(withKind);
  const counts = new Map<string, number>();
  for (const c of candidates) counts.set(c.kind, (counts.get(c.kind) ?? 0) + 1);
  const kinds = [...counts].map(([name, count]) => ({ name, count })).sort(byName);
  return { candidates, kinds, leftOut };
}

/**
 * The rows for a search: the pool narrowed to one kind (`""` for all), then
 * ranked by the panel's entity search (`searchEntities`) with no limit; the
 * view pages through them itself. Of two that match as well, the one in `room`
 * (the page's, by name) comes first. An empty search keeps the pool's order,
 * by name.
 */
export function watchAddResults(
  candidates: readonly WatchAddCandidate[],
  query: string,
  kind: string,
  room?: string,
): WatchAddCandidate[] {
  const pool = kind === "" ? candidates : candidates.filter((c) => c.kind === kind);
  return searchEntities(pool, query, Number.POSITIVE_INFINITY, room === undefined ? undefined : (c) => c.area === room) as WatchAddCandidate[];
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
  private shownKey = "";
  private hidden: ReadonlySet<string> | undefined;
  private pool: WatchAddPool | undefined;

  /** The pool for this input: the last one when the entity ids, their
   * friendly names, the registry objects and the hidden ones the page shows
   * are as they were. State values never count. */
  poolFor(input: WatchAddPoolInput): WatchAddPool {
    const { hass } = input;
    const ids: string[] = [];
    const names: unknown[] = [];
    for (const id in hass.states) {
      ids.push(id);
      names.push(hass.states[id]?.attributes?.friendly_name);
    }
    const registries = [hass.entities, hass.devices, hass.areas];
    const shownKey = [...input.onPage].filter((id) => input.hidden?.has(id) === true).sort().join("\n");
    const same =
      this.pool !== undefined &&
      shownKey === this.shownKey &&
      input.hidden === this.hidden &&
      sameItems(ids, this.ids) &&
      sameItems(names, this.names) &&
      sameItems(registries, this.registries);
    if (!same) {
      this.pool = watchAddPool(input);
      this.ids = ids;
      this.names = names;
      this.registries = registries;
      this.shownKey = shownKey;
      this.hidden = input.hidden;
    }
    return this.pool!;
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

/** The highlight moved by `delta` rows, held inside the list (no wrap: the
 * last row of a long list is not a step away from the first). */
export function watchAddStep(index: number, delta: number, length: number): number {
  if (length === 0) return -1;
  return Math.max(0, Math.min(length - 1, index + delta));
}

/** Which of `boxes`, the options as they stand in their columns, an arrow key
 * goes to from the one at `at`: left and right to the one before or after, up
 * and down to the nearest in the row above or below. */
export function watchAddStepTo(key: string, at: number, boxes: readonly { left: number; top: number; width: number }[]): number {
  if (boxes.length === 0) return -1;
  const from = boxes[at];
  if (from === undefined) return 0;
  if (key === "ArrowLeft" || key === "ArrowRight") return watchAddStep(at, key === "ArrowLeft" ? -1 : 1, boxes.length);
  const down = key === "ArrowDown";
  // Half a pixel off is the same row: a box measured on a zoomed page.
  const past = (top: number) => (down ? top > from.top + 1 : top < from.top - 1);
  const rows = boxes.map((b, i) => ({ b, i })).filter(({ b }) => past(b.top));
  if (rows.length === 0) return at;
  const next = rows.reduce((a, x) => (down ? Math.min(a, x.b.top) : Math.max(a, x.b.top)), down ? Infinity : -Infinity);
  const middle = (b: { left: number; width: number }) => b.left + b.width / 2;
  const off = (b: { left: number; width: number }) => Math.abs(middle(b) - middle(from));
  return rows.filter(({ b }) => Math.abs(b.top - next) <= 1).reduce((a, x) => (off(x.b) < off(a.b) ? x : a)).i;
}

/** The device a plain Enter in the search adds: the first this visit has not
 * added. Enter never takes one out unless the arrow keys are on it. */
export function watchAddFirstOpen(results: readonly EntityChoice[], added: ReadonlySet<string>): number {
  return results.findIndex((c) => !added.has(c.entityId));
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
  /** Another word the search finds it by: what it was called before. */
  also?: string;
}

export const WATCH_ADD_KIND_WORDS: Readonly<Record<WatchAddKindKey, WatchAddKindWords>> = {
  spacer: { label: appName("spacer"), icon: undefined, hint: "Empty space between tiles", also: "spacer" },
  header: { label: appName("divider"), icon: undefined, hint: "A line across the page, with a title if you like" },
  pageLink: { label: appName("page"), icon: WATCH_TILE_DEFAULTS.pageLink.icon, hint: "Goes to another page" },
  peekLink: { label: appName("show_page"), icon: WATCH_TILE_DEFAULTS.peekLink.icon, hint: "Opens a page over this one for a quick look" },
  httpAction: { label: appName("http_action"), icon: watchLibraryTileLook("httpAction").icon, hint: "Runs one of your HTTP actions" },
  statusPage: { label: appName("status_page"), icon: watchLibraryTileLook("statusPage").icon, hint: "Opens one of your status pages" },
};

/** Every kind with a card under "Other tiles". */
export type WatchAddCardKey = `look:${string}` | WatchAddKindKey | WatchAppAddKey | WatchPhoneAddKind | "homeMap" | "mapPage" | "designer" | WatchLiveCardKey;

/** A live tile with no single entity, by its face: `live:energy`. */
export type WatchLiveCardKey = `live:${string}`;

/** The face of a live tile's card; undefined for any other card. */
export function watchLiveCardFace(key: WatchAddCardKey): LiveFace | undefined {
  return key.startsWith("live:") ? liveFace(key.slice(5)) : undefined;
}

/** The groups of the live tiles that are for no single device, by subject. */
export type WatchLiveGroupKey = "rooms" | "lights" | "doors" | "warm" | "music" | "people" | "safety" | "energy" | "sky" | "time" | "things" | "any";

/** The groups of kinds, named for what a tile of the group is for. */
export type WatchAddGroupKey = WatchLiveGroupKey | "go" | "layout" | "house" | "do" | "show";

/** The titles over the other kinds. */
export const WATCH_ADD_OTHER_TITLE = "Other tiles";
export const WATCH_ADD_GROUP_TITLES: Readonly<Record<WatchAddGroupKey, string>> = {
  rooms: "Rooms and scenes",
  lights: "Lights and shades",
  doors: "Doors and locks",
  warm: "Warm and cool",
  music: "Music and TV",
  people: "People",
  safety: "Cameras and safety",
  energy: "Energy and water",
  sky: "Sky and weather",
  time: "Days and time",
  things: "Things you have",
  any: "For anything",
  go: "Go somewhere",
  layout: "Layout",
  house: "House buttons",
  do: "Do something",
  show: "Show something",
};

/** Those groups by the boards their tiles are drawn on, and the few that stand
 * apart from the rest of their board. One the table gains later stands with the
 * things. */
const LIVE_GROUPS: readonly { key: WatchLiveGroupKey; boards: readonly number[]; faces?: readonly string[] }[] = [
  { key: "rooms", boards: [1, 10, 23], faces: ["nursery", "roompane"] },
  { key: "lights", boards: [31, 32, 41] },
  { key: "doors", boards: [35, 42] },
  { key: "warm", boards: [9, 34, 43] },
  { key: "music", boards: [36, 44, 45] },
  { key: "people", boards: [15, 46] },
  { key: "safety", boards: [7, 18, 47] },
  { key: "energy", boards: [21, 48] },
  { key: "sky", boards: [49], faces: ["sunpath"] },
  { key: "time", boards: [37, 50] },
  { key: "things", boards: [22, 33, 38, 51] },
  { key: "any", boards: [52], faces: ["count", "head"] },
];

export const WATCH_LIVE_GROUP_KEYS: readonly WatchLiveGroupKey[] = LIVE_GROUPS.map((group) => group.key);

/** The group of a live tile that is for no single device. */
export function watchLiveGroupOf(face: Pick<LiveFace, "id" | "board">): WatchLiveGroupKey {
  return (LIVE_GROUPS.find((group) => group.faces?.includes(face.id)) ?? LIVE_GROUPS.find((group) => face.board !== null && group.boards.includes(face.board)))?.key ?? "things";
}

/** How many cards of such a group show before Show more. */
export const WATCH_LIVE_GROUP_FEW = 4;

function liveGroups(): { key: WatchAddGroupKey; cards: readonly WatchAddCardKey[] }[] {
  const all = liveFacesWithoutEntity();
  return LIVE_GROUPS.map(({ key }) => ({ key, cards: all.filter((face) => watchLiveGroupOf(face) === key).map((face): WatchLiveCardKey => `live:${face.id}`) }));
}

/** How many looks a search shows, and how many devices one of them lists. */
export const WATCH_ADD_LOOKS = 12;

/** The looks a search finds by name, each with the devices it is for, the ones
 * in `room` first. Every word typed is in the name. A name of one or two
 * letters typed finds too much to help. */
export function watchAddLooks(
  query: string,
  candidates: readonly WatchAddCandidate[],
  hass: HassLike,
  o: { room?: string | undefined; later: boolean; subjects?: boolean },
): { face: LiveFace; devices: WatchAddCandidate[] }[] {
  const typed = query.trim().toLowerCase().split(/\s+/).filter((word) => word !== "");
  if (typed.join("").length < 3) return [];
  const faces = LIVE_FACES.filter((face) => {
    const name = face.name.toLowerCase();
    return typed.every((word) => name.includes(word)) && !face.fits.some((fit) => fit.none) && (o.later || !liveIsLook(face)) && (o.subjects !== false || !liveIsSubject(face)) && liveInSeasonOf(hass, face);
  });
  return faces.slice(0, WATCH_ADD_LOOKS).flatMap((face) => {
    const byRole = face.fits.some((fit) => fit.roles !== undefined);
    const fits = candidates.filter((c) => liveFaceFits(face, liveEntityOf(hass, c.entityId), byRole ? liveFoundRoles(hass, c.entityId) : []));
    const devices = [...fits.filter((c) => c.area === o.room), ...fits.filter((c) => c.area !== o.room)].slice(0, WATCH_ADD_LOOKS);
    return devices.length === 0 ? [] : [{ face, devices }];
  });
}

/** The groups in the view's order, each with its kinds in theirs. First the
 * live tiles that are for no single device. Go
 * somewhere and Layout share the first row: three cards, then Layout's two
 * as small cards one over the other. The kinds only the iPhone draws
 * (`WATCH_PHONE_ADD_BUTTONS`) are a group of their own, last. */
export const WATCH_ADD_GROUPS: readonly { key: WatchAddGroupKey; cards: readonly WatchAddCardKey[] }[] = [
  ...liveGroups(),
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
export function watchAddCardFinds(query: string, words: { label: string; hint: string; also?: string }, group: string): boolean {
  const typed = query.trim().toLowerCase().split(/\s+/).filter((w) => w !== "");
  if (typed.length === 0) return true;
  const text = `${words.label} ${words.hint} ${words.also ?? ""} ${group}`.toLowerCase();
  return typed.every((w) => text.includes(w));
}

/** What a kind's card says about the page: "On the page" for a kind a page
 * holds once, "2 on the page" for one that may repeat, nothing while the
 * page has none. */
export function watchAddOnPageText(count: number, once: boolean): string {
  if (count <= 0) return "";
  return once ? "On the page" : `${count} on the page`;
}

/** What a device's row says while the page holds a tile for it from before: its
 * plus adds another. */
export const WATCH_ADD_ON_PAGE_TEXT = "On this page";

/** What a row this visit added says to a screen reader. */
export const WATCH_ADD_ADDED_TEXT = "Added";

/** Whether a kind comes before the devices in a search: its name starts with
 * what is typed, and no device's does ("spac" is a space). */
export function watchAddKindFirst(query: string, labels: readonly string[], results: readonly EntityChoice[]): boolean {
  const q = query.trim().toLowerCase();
  if (q === "" || !labels.some((l) => l.toLowerCase().startsWith(q))) return false;
  return !results.some((c) => c.name.toLowerCase().startsWith(q));
}

/** How many tiles Add all adds, or shows, without asking first. */
export const WATCH_ADD_MANY = 24;

/** The tiles Add a tile only shows for now: what the row or the Add all under
 * the pointer or the keys would add. A set of ids in the editor's `uiState`. */
export const WATCH_ADD_MAYBE_KEY = "addTile:maybe";

/** The view's own words: the bar, the search and the two parts' titles. */
export const WATCH_ADD_VIEW_WORDS = {
  title: "Add a tile",
  back: "Page",
  backTitle: "Back to the page's settings",
  start: "Click a device to see its looks, or drag it onto the page",
  startTouch: "Tap a device to see its looks",
  pickLook: "pick a look",
  looksOpen: "looks open",
  addFirst: "Add it",
  takeOut: "Take it out again",
  undo: "Undo",
  done: "Done",
  devices: "Your devices",
  all: "Add all",
  add: "Add",
  cancel: "Cancel",
  suggested: "Suggested for this page",
  others: WATCH_ADD_OTHER_TITLE,
  othersLine: "Rooms, energy, links, house actions and more",
  looks: "Looks",
  whichDevice: "Which device should it be for?",
  whichRoom: "Which room is the tile for?",
  whichCar: "Which car is the tile for?",
  search: "Search your home",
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
 * a user who is no administrator) the button stays on.
 */
export function watchAppAddBlockedText(
  key: WatchAppAddKey | WatchPhoneAddKind,
  musicAssistant: boolean | undefined,
): string | undefined {
  if (key === "musicHub" && musicAssistant === false) return WATCH_MUSIC_ASSISTANT_REQUIRED_TEXT;
  return undefined;
}

// ── tiles only the iPhone draws ──────────────────────────────────────────

// General copy (`generalCopy`): "phone" in every home.

/** The group's title, last in the dialog. */
export function watchPhoneGroupTitle(): string {
  return generalCopy("iPhone only", "Phone only");
}

/** What the group says under its cards, which only an iPhone's page offers. */
export function watchPhoneLandsText(): string {
  return `Only the ${generalCopy("iPhone", "phone")} draws these. A watch's page cannot have them.`;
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

/** The add a phone button makes. */
export function watchPhoneAdd(key: WatchPhoneAddKind): WatchTileAdd {
  return { kind: key };
}

// ── words ────────────────────────────────────────────────────────────────

/** Why an add was refused, in plain words. `name` is what was being added,
 * for a tile a page holds once. */
export function watchAddRefusalText(refusal: WatchAddRefusal, name?: string): string {
  switch (refusal) {
    case "onPage":
      return name ? `${name} is already on this page.` : "That tile is already on this page.";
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

/** The words while the editor refuses every edit: a tile is held. */
export const WATCH_ADD_BUSY_TEXT = "Not added: a tile is being moved. Try it again.";

/** The words when the page's one screen has no room for the tile. The line at
 * the stage's foot offers to let the page scroll. */
export const WATCH_ADD_FULL_TEXT = "This screen is full, so it was not added.";

/** The same of several devices added at once. */
export const WATCH_ADD_MANY_FULL_TEXT = "This screen has no room for all of them, so none were added.";

/** The question before more than `WATCH_ADD_MANY` are added. */
export function watchAddManyQuestion(count: number): string {
  return `Add ${count} tiles?`;
}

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
export function watchAddMoreText(left: number, step = WATCH_ADD_ROWS): string {
  const next = Math.min(left, step);
  return next === left ? `Show ${left} more` : `Show ${next} more (${left} left)`;
}

/** The words when the list has no rows. `device` is the device showing the
 * page. */
export function watchAddEmptyText(query: string, kind: string, poolSize: number, device: SettingDevice = "watch"): string {
  if (poolSize === 0) return `Home Assistant has no entity the ${deviceNoun(device)} has a tile for.`;
  // The kind's plain name is a plural ("Lights") for most kinds and not for
  // some ("Climate", "Weather"), so the words never put it in a sentence.
  if (query.trim() !== "") return kind === "" ? "Nothing matches that search." : "Nothing of that kind matches the search.";
  return kind === "" ? "Nothing to add." : "There is nothing of that kind.";
}
