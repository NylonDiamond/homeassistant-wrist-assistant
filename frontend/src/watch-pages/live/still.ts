// A live tile as a still picture: what the tile says and is with, read from the
// home, drawn by its face's drawer (`registry.ts`) in the kit's look. Used
// wherever the panel draws a tile: the stage, a page's small picture, the cards
// of Add a tile.

import { type CSSResultOrNative, LitElement, type TemplateResult, html, nothing, unsafeCSS } from "lit";
import { TILE_FONT_STACK } from "../../font.js";
import type { HassLike } from "../../ha-api.js";
import type { IconProvider } from "../../renderer.js";
import { type LiveAsk, askLiveAnswers, liveAnswersOf, onLiveAnswers } from "../live-answers.js";
import { type LiveEnergyNeed, askLiveEnergy, askLiveEnergyPast, liveEnergyPast, liveEnergyPrefs, liveEnergySettings, onLiveEnergy } from "../live-energy.js";
import { keptLightColor } from "../light-color.js";
import { liveAreaOf, liveHomeBatteryHolds, liveRoleEntities, liveTileArea } from "../live-home.js";
import { type LiveDevice, type LiveEntity, type LiveFace, isLiveEntityId, liveOption, liveOptionAccepts, liveOptionValue, liveRole, liveSizeFits, readLive } from "../live-tiles.js";
import { type WatchPageTile, tileEntityId, tileLabel } from "../model.js";
import { sentence } from "./art.js";
import { DRESS_KEY, type LiveDressEntry, tileDress } from "./dress/list.js";
import { liveDressBook, liveDressed, onLiveDress } from "./dress/load.js";
import { ENERGY_FACES, isOfEnergy } from "./energy.js";
import { type LiveDraw, type LivePicture, kitSymbol, liveBox, liveKitStyles } from "./kit.js";
import { loadLooks, onLooks } from "./looks/index.js";
import { quietStill } from "./plain.js";
import { LIVE_FAMILY_STYLES, liveFamilyOf, liveStillFor, liveStillIsComing } from "./registry.js";

/** What the drawers may know of the home: its states and its registries, and
 * for the tiles of energy whom to ask. */
export type LiveHomeView = Pick<HassLike, "entities" | "devices" | "areas"> & Partial<Pick<HassLike, "connection">>;

export interface LiveStillInput {
  tile: WatchPageTile;
  face: LiveFace;
  device: LiveDevice;
  /** The tile's size in points. */
  width: number;
  height: number;
  states?: Readonly<Record<string, LiveEntity>> | undefined;
  home?: LiveHomeView | undefined;
  icons?: IconProvider | undefined;
  /** The picture is of the kind and not of a tile of the home (a card of Add a
   * tile), so an example in it is no surprise. */
  kindOnly?: boolean | undefined;
  /** The whole style of the tile's page (its `dress`), as the document has it.
   * A tile's own goes before it. */
  pageDress?: unknown;
}

/** What stands on a tile that shows made-up values in a real home. */
export const LIVE_EXAMPLE_TEXT = "Example";

/** Whether the tile shows made-up values though the home is there: nothing was
 * found for it. */
export function liveIsExample(input: LiveStillInput, draw: LiveDraw): boolean {
  return input.states !== undefined && draw.sample && input.kindOnly !== true;
}

/** Whether the tile has room for its face; a smaller one is drawn as the
 * button of its entity. A tile with no entity has no button to be. */
export function liveStillFits(tile: WatchPageTile, face: LiveFace, device: LiveDevice): boolean {
  if (isLiveEntityId(tileEntityId(tile))) return true;
  return liveSizeFits(face, device, Number(tile.colSpan) || 1, Number(tile.rowSpan) || 1);
}

/** What a drawing asked the home for while it was made. */
export interface LiveWants {
  asks: Map<string, LiveAsk>;
  past: LiveEnergyNeed[];
  /** It says how old something is, so it is drawn again by the minute. */
  ages?: boolean;
}
export const liveWants = (): LiveWants => ({ asks: new Map(), past: [] });

/** Looks that say something with nothing of the home behind them: the time. */
const ALONE: ReadonlySet<string> = new Set(["flipclock", "wordclock", "roundclock", "greeting", "bigclock"]);

/** What the drawer reads. What it asks for beside the states goes to `wants`. */
export function liveDraw(input: LiveStillInput, wants?: LiveWants): LiveDraw {
  const { tile, face, device } = input;
  const states = input.states;
  const hass = states === undefined ? undefined : ({ ...input.home, states } as unknown as HassLike);
  const entityId = tileEntityId(tile);
  const own = isLiveEntityId(entityId);
  const entity: LiveEntity | undefined = states === undefined || own ? undefined
    : Object.hasOwn(states, entityId) ? states[entityId] : { entity_id: entityId, state: "unavailable", attributes: {} };
  const held = new Map<string, LiveEntity[]>();
  const role = (name: string): LiveEntity[] => {
    let found = held.get(name);
    if (found === undefined) {
      const spec = liveRole(face, name);
      // One picked that is gone is offline here, as the tile's own entity is.
      found = spec === undefined || states === undefined ? [] : liveRoleEntities(hass, tile, face, spec).ids.map((id) => (Object.hasOwn(states, id) ? states[id]! : { entity_id: id, state: "unavailable", attributes: {} }));
      held.set(name, found);
    }
    return found;
  };
  const chosen = (key: string) => {
    const option = liveOption(face, key);
    return option === undefined ? undefined : liveOptionAccepts(option, readLive(tile).set[key]);
  };
  const alone = input.kindOnly !== true && (ALONE.has(face.id) || (face.id === "birthdaycake" && chosen("date") !== undefined));
  const none = own && !alone && face.with.some((one) => one.find[0] !== "ask") && face.with.every((one) => role(one.role).length === 0);
  // A tile of energy says itself that the home has no Energy settings; only
  // the picture of the kind keeps its good day then.
  const connection = states === undefined || !isOfEnergy(face) ? undefined : input.home?.connection;
  const prefs = liveEnergyPrefs(connection);
  // Nor does any of them claim an example while the settings are on their way.
  const says = connection !== undefined && !(input.kindOnly === true && none) && (!none || prefs === undefined || ENERGY_FACES.has(face.id));
  const settings = prefs && liveEnergySettings(prefs);
  const areaName = (id: string) => input.home?.areas?.[id]?.name ?? undefined;
  const area = liveTileArea(hass, tile, face);
  const room = area === undefined ? undefined : areaName(area);
  const box = liveBox(device === "watch", input.width, input.height, Number(tile.colSpan) || 1, Number(tile.rowSpan) || 1);
  const label = typeof tile.customLabel === "string" && tile.customLabel.trim() !== "" ? tile.customLabel.trim() : undefined;
  const answers = liveAnswersOf(states === undefined ? undefined : input.home?.connection, (ask) => wants?.asks.set(ask.key, ask));
  return {
    face,
    box,
    name: fitted(label ?? (tileLabel(tile, states as never) || face.name), room, box),
    own: label,
    icon: typeof tile.icon === "string" && tile.icon.trim() !== "" ? tile.icon.trim() : face.icon,
    entity,
    every: (domain) => Object.keys(states ?? {}).filter((id) => id.startsWith(`${domain}.`) && input.home?.entities?.[id]?.hidden !== true).map((id) => states![id]!),
    role,
    option: (key) => liveOptionValue(face, tile, key, entity, role),
    chosen,
    color: typeof tile.color === "string" && /^#[0-9a-f]{6}/i.test(tile.color) ? tile.color.slice(0, 7) : undefined,
    kept: keptLightColor(tile, face.id),
    // A heading, whose devices only a person picks, says what it is without.
    // A typed network is nobody's device, and a card of the kind shows its good
    // example where the kind has no devices at all.
    sample: states === undefined || (none && !says && !(face.id === "guestwifi" && input.kindOnly !== true)) || (input.kindOnly === true && own && face.with.length === 0),
    card: input.kindOnly === true,
    energy: says ? { settings, holds: face.id === "nightcandle" && settings && !own ? liveHomeBatteryHolds(hass, entityId, role("battery").map((one) => one.entity_id), settings) : undefined, past: (need) => { wants?.past.push(need); return liveEnergyPast(connection, need); }, now: new Date() } : undefined,
    answers: { ...answers, ages: () => { if (wants !== undefined) wants.ages = true; } },
    deviceOf: (one) => deviceName(input.home, one.entity_id),
    nameOf: (one) => shortName(String(one.attributes?.friendly_name ?? "").trim() || sentence((one.entity_id.split(".")[1] ?? one.entity_id).replace(/_/g, " ")), room),
    areaName,
    roomOf: (one) => {
      const id = liveAreaOf(hass, one.entity_id);
      return id === undefined ? undefined : areaName(id);
    },
    picked: (name) => readLive(tile).with[name] !== undefined,
    leftOut: (name) => {
      const spec = liveRole(face, name);
      return spec !== undefined && liveRoleEntities(hass, tile, face, spec).leftOut === true;
    },
    state: (id) => (states !== undefined && Object.hasOwn(states, id) ? states[id] : undefined),
    symbol: (name, size) => kitSymbol(input.icons, name, size),
  };
}

function deviceName(home: LiveHomeView | undefined, entityId: string): string | undefined {
  const device = home?.devices?.[home.entities?.[entityId]?.device_id ?? ""] as { name?: string | null; name_by_user?: string | null } | undefined;
  return device?.name_by_user || device?.name || undefined;
}

/** In a tile too narrow for the whole name it goes without its room: "Bedroom
 * Blinds" is "Blinds". */
function fitted(name: string, room: string | undefined, box: LiveDraw["box"]): string {
  return name.length * (box.watch ? 7.3 : 7.6) > box.w - (box.low ? (box.watch ? 90 : 120) : box.watch ? 20 : 28) ? shortName(name, room) : name;
}

/** A name without the room in front: "Kitchen Ceiling" is "Ceiling" on the
 * kitchen's tile. */
function shortName(full: string, room: string | undefined): string {
  const name = full.trim();
  if (room === undefined || !name.toLowerCase().startsWith(`${room.toLowerCase()} `)) return name;
  const rest = name.slice(room.length + 1).trim();
  return rest === "" ? name : rest.charAt(0).toUpperCase() + rest.slice(1);
}

export function livePicture(input: LiveStillInput): LivePicture {
  return liveStillFor(input.face.id)(liveDraw(input));
}

/** The style a still wears; undefined for the app's own look. */
export const liveStillDress = (input: Pick<LiveStillInput, "tile" | "pageDress">): LiveDressEntry | undefined => tileDress(input.tile, { [DRESS_KEY]: input.pageDress });

/** Whether the drawing, or the style it wears, has yet to come. Asks for what
 * is missing. */
export function liveStillWaits(input: LiveStillInput): boolean {
  const entry = liveStillDress(input);
  const noStyle = entry !== undefined && liveDressed(entry.id) === undefined;
  if (!liveStillIsComing(input.face.id)) return noStyle;
  void loadLooks(input.face.board!);
  return true;
}

/** A picture with the sheets it needs beside the kit's and the first
 * families'. */
export interface LiveStillDrawn { body: TemplateResult; sheets: readonly (readonly [name: string, css: () => string])[]; wants: LiveWants }

/** Which designs draw the icon a person picks: learned as each is drawn. */
export const liveDrawsIcon = new Map<string, boolean>();
function noteIcon(id: string, draw: LiveDraw): void {
  const icon = draw.icon;
  if (!liveDrawsIcon.has(id)) liveDrawsIcon.set(id, false);
  Object.defineProperty(draw, "icon", { enumerable: true, configurable: true, get: () => { liveDrawsIcon.set(id, true); return icon; } });
}

/** The picture in its frame, as the element draws it: `scale` CSS pixels a
 * point, corners of `radius` points, on graphite where the page is light. One
 * at less than half its size (a page's small picture) stands still. */
export function liveStillDrawn(input: LiveStillInput, scale: number, radius?: number, solid = false): LiveStillDrawn {
  const waits = liveStillWaits(input);
  const wants = liveWants();
  const draw = liveDraw(input, wants);
  const entry = liveStillDress(input);
  if (entry === undefined && !waits) noteIcon(input.face.id, draw);
  const example = liveIsExample(input, draw);
  const dressed = entry === undefined || waits ? undefined : liveDressed(entry.id);
  const family = liveFamilyOf(input.face.id);
  const looks: LiveStillDrawn["sheets"] = (input.face.board ?? 0) >= 41 && family !== undefined ? [[`looks-${input.face.board}`, () => family.styles]] : [];
  const corner = entry === undefined ? radius : entry.radius[input.device === "watch" ? 1 : 0];
  const root = (cls: string, vars: string, inside: unknown) => html`<div class=${`root ${input.device === "watch" ? "wx" : "ph"}${solid && entry === undefined ? " solid" : ""}${scale < 0.5 ? " calm" : ""}${example ? " made" : ""}${cls}`} style=${`width:${input.width}px;height:${input.height}px;transform:scale(${scale})${corner === undefined ? "" : `;--r:${corner}px`}${vars}`}>
    ${inside}
    ${example ? html`<div class="ex">${LIVE_EXAMPLE_TEXT}</div>` : nothing}
  </div>`;
  if (dressed !== undefined) {
    const picture = liveDressBook()!.dressedPicture(dressed, draw, { family, still: liveStillFor(input.face.id), icons: input.icons, radius: corner, seed: String(input.tile.id ?? "") });
    return { body: root(` ${picture.cls}`, `;${picture.vars}`, picture.body), sheets: [...looks, ...picture.sheets], wants };
  }
  const picture = (waits ? quietStill : liveStillFor(input.face.id))(draw);
  // While its style is on the way it stands on that style's color.
  const ground = entry === undefined ? "" : `;background:${entry.colors.ground};color:${entry.colors.ink};box-shadow:none`;
  return {
    body: root("", "", html`<div class=${`tile k-${input.face.id}${picture.cls ? ` ${picture.cls}` : ""}`} style=${`${picture.vars ?? ""}${ground}`}>${picture.body}</div>`),
    sheets: looks,
    wants,
  };
}

export const liveStillBody = (input: LiveStillInput, scale: number, radius?: number, solid = false): TemplateResult => liveStillDrawn(input, scale, radius, solid).body;

const sheets = new Map<string, CSSResultOrNative>();
/** One sheet for all the stills that need it. */
function sheetOf(name: string, css: () => string): CSSStyleSheet | undefined {
  let one = sheets.get(name);
  if (one === undefined) sheets.set(name, (one = unsafeCSS(css())));
  return one instanceof CSSStyleSheet ? one : one.styleSheet;
}

/** Puts sheets on a shadow root after its own, and says which a browser that
 * cannot must have as text. */
export function wearSheets(root: DocumentFragment, own: readonly CSSStyleSheet[], needed: LiveStillDrawn["sheets"]): string {
  const made = needed.map(([name, css]) => sheetOf(name, css));
  if (made.some((one) => one === undefined)) return needed.map(([, css]) => css()).join("\n");
  const all = [...own, ...(made as CSSStyleSheet[])];
  const had = (root as ShadowRoot).adoptedStyleSheets;
  if (had.length !== all.length || had.some((one, i) => one !== all[i])) (root as ShadowRoot).adoptedStyleSheets = all;
  return "";
}

/** `<wa-live-still>`: the picture in a shadow root of its own. It fills the
 * positioned box it is put in. */
export class WaLiveStill extends LitElement {
  static override properties = {
    input: { attribute: false }, scale: { attribute: false }, radius: { attribute: false }, solid: { attribute: false },
  };
  static override styles = [liveKitStyles, unsafeCSS(LIVE_FAMILY_STYLES), unsafeCSS(`.root{font-family:${TILE_FONT_STACK}}`)];

  declare input: LiveStillInput | undefined;
  declare scale: number;
  declare radius: number | undefined;
  declare solid: boolean;

  #heard: (() => void) | undefined;
  #answered: (() => void) | undefined;
  #wants: LiveWants | undefined;
  #coming: (() => void) | undefined;
  #own: readonly CSSStyleSheet[] | undefined;
  #minute: ReturnType<typeof setTimeout> | undefined;

  protected override updated(): void {
    this.#askHome();
    // An age goes on where nothing in the home changes. Out of sight a browser
    // slows this down by itself.
    clearTimeout(this.#minute);
    this.#minute = this.#wants?.ages === true && this.isConnected ? setTimeout(() => this.requestUpdate(), 60_000) : undefined;
    // Only one that waits is drawn again when a drawing or a style has come.
    const waits = this.input !== undefined && this.isConnected && liveStillWaits(this.input);
    if (waits && this.#coming === undefined) {
      const stops = [onLiveDress(() => this.requestUpdate()), onLooks(() => this.requestUpdate())];
      this.#coming = () => stops.forEach((stop) => stop());
    } else if (!waits) this.#hearNoMore();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.#minute);
    this.#heard?.();
    this.#heard = undefined;
    this.#answered?.();
    this.#answered = undefined;
    this.#hearNoMore();
  }

  #hearNoMore(): void {
    this.#coming?.();
    this.#coming = undefined;
  }

  /** Only a tile of energy asks for the Energy settings, and every tile only
   * for what its drawing read. */
  #askHome(): void {
    const input = this.input;
    const connection = input?.states === undefined ? undefined : input.home?.connection;
    if (input === undefined || connection === undefined || !this.isConnected) return;
    if (isOfEnergy(input.face)) {
      this.#heard ??= onLiveEnergy(connection, () => this.requestUpdate());
      askLiveEnergy(connection);
      for (const need of this.#wants?.past ?? []) askLiveEnergyPast(connection, need);
    }
    const asks = [...(this.#wants?.asks.values() ?? [])];
    if (asks.length === 0) return;
    this.#answered ??= onLiveAnswers(connection, () => this.requestUpdate());
    askLiveAnswers(connection, asks);
  }

  protected override render(): TemplateResult | typeof nothing {
    if (this.input === undefined) return nothing;
    const { body, sheets, wants } = liveStillDrawn(this.input, this.scale ?? 1, this.radius, this.solid === true);
    this.#wants = wants;
    const root = this.renderRoot as ShadowRoot;
    this.#own ??= [...(root.adoptedStyleSheets ?? [])];
    const text = wearSheets(root, this.#own, sheets);
    return text === "" ? body : html`<style>${text}</style>${body}`;
  }
}

if (typeof customElements !== "undefined" && !customElements.get("wa-live-still")) customElements.define("wa-live-still", WaLiveStill);
