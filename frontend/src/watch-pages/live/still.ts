// A live tile as a still picture: what the tile says and is with, read from the
// home, drawn by its face's drawer (`registry.ts`) in the kit's look. Used
// wherever the panel draws a tile: the stage, a page's small picture, the cards
// of Add a tile.

import { LitElement, type TemplateResult, html, nothing, unsafeCSS } from "lit";
import { TILE_FONT_STACK } from "../../font.js";
import type { HassLike } from "../../ha-api.js";
import type { IconProvider } from "../../renderer.js";
import { askLiveEnergy, askLiveEnergyPast, liveEnergyPast, liveEnergyPrefs, liveEnergySettings, onLiveEnergy } from "../live-energy.js";
import { liveAreaOf, liveRoleEntities, liveTileArea } from "../live-home.js";
import { type LiveDevice, type LiveEntity, type LiveFace, isLiveEntityId, liveOptionValue, liveRole, liveSizeFits, readLive } from "../live-tiles.js";
import { type WatchPageTile, tileEntityId, tileLabel } from "../model.js";
import { ENERGY_FACES, energyNeed } from "./energy.js";
import { type LiveDraw, type LivePicture, kitSymbol, liveBox, liveKitStyles } from "./kit.js";
import { LIVE_FAMILY_STYLES, liveStillFor } from "./registry.js";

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

/** What the drawer reads. */
export function liveDraw(input: LiveStillInput): LiveDraw {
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
  const none = own && face.with.some((one) => one.find[0] !== "ask") && face.with.every((one) => role(one.role).length === 0);
  // A tile of energy says itself that the home has no Energy settings; only
  // the picture of the kind keeps its good day then.
  const connection = states === undefined || !ENERGY_FACES.has(face.id) ? undefined : input.home?.connection;
  const prefs = liveEnergyPrefs(connection);
  const says = connection !== undefined && !(input.kindOnly === true && none);
  const areaName = (id: string) => input.home?.areas?.[id]?.name ?? undefined;
  const area = liveTileArea(hass, tile, face);
  const room = area === undefined ? undefined : areaName(area);
  const box = liveBox(device === "watch", input.width, input.height, Number(tile.colSpan) || 1, Number(tile.rowSpan) || 1);
  const label = typeof tile.customLabel === "string" && tile.customLabel.trim() !== "" ? tile.customLabel.trim() : undefined;
  return {
    face,
    box,
    name: fitted(label ?? (tileLabel(tile, states as never) || face.name), room, box),
    own: label,
    icon: typeof tile.icon === "string" && tile.icon.trim() !== "" ? tile.icon.trim() : face.icon,
    entity,
    every: (domain) => Object.keys(states ?? {}).filter((id) => id.startsWith(`${domain}.`) && input.home?.entities?.[id]?.hidden !== true).map((id) => states![id]!),
    role,
    option: (key) => liveOptionValue(face, tile, key, entity),
    // A heading, whose devices only a person picks, says what it is without.
    // A typed network is nobody's device, and a card of the kind shows its good
    // example where the kind has no devices at all.
    sample: states === undefined || (none && !says && !(face.id === "guestwifi" && input.kindOnly !== true)) || (input.kindOnly === true && own && face.with.length === 0),
    energy: says ? { settings: prefs && liveEnergySettings(prefs), past: (need) => liveEnergyPast(connection, need), now: new Date() } : undefined,
    nameOf: (one) => shortName(typeof one.attributes?.friendly_name === "string" ? one.attributes.friendly_name : one.entity_id, room),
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

/** The picture in its frame, as the element draws it: `scale` CSS pixels a
 * point, corners of `radius` points, on graphite where the page is light. One
 * at less than half its size (a page's small picture) stands still. */
export function liveStillBody(input: LiveStillInput, scale: number, radius?: number, solid = false): TemplateResult {
  const draw = liveDraw(input);
  const picture = liveStillFor(input.face.id)(draw);
  const example = liveIsExample(input, draw);
  const root = `width:${input.width}px;height:${input.height}px;transform:scale(${scale})${radius === undefined ? "" : `;--r:${radius}px`}`;
  return html`<div class=${`root ${input.device === "watch" ? "wx" : "ph"}${solid ? " solid" : ""}${scale < 0.5 ? " calm" : ""}${example ? " made" : ""}`} style=${root}>
    <div class=${`tile k-${input.face.id}${picture.cls ? ` ${picture.cls}` : ""}`} style=${picture.vars ?? ""}>${picture.body}</div>
    ${example ? html`<div class="ex">${LIVE_EXAMPLE_TEXT}</div>` : nothing}
  </div>`;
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

  protected override updated(): void {
    this.#askEnergy();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#heard?.();
    this.#heard = undefined;
  }

  /** Only a tile of energy asks for the Energy settings, and for no more of the
   * past than it draws. */
  #askEnergy(): void {
    const input = this.input;
    const connection = input?.states === undefined ? undefined : input.home?.connection;
    if (input === undefined || connection === undefined || !this.isConnected || !ENERGY_FACES.has(input.face.id)) return;
    this.#heard ??= onLiveEnergy(connection, () => this.requestUpdate());
    askLiveEnergy(connection);
    const need = energyNeed(liveDraw(input));
    if (need !== undefined) askLiveEnergyPast(connection, need);
  }

  protected override render(): TemplateResult | typeof nothing {
    return this.input === undefined ? nothing : liveStillBody(this.input, this.scale ?? 1, this.radius, this.solid === true);
  }
}

if (typeof customElements !== "undefined" && !customElements.get("wa-live-still")) customElements.define("wa-live-still", WaLiveStill);
