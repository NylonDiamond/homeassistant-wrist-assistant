// Every design of a tile in one list, under a few titles. A whole style (Neon,
// Paper) is no setting of its own there: it stands among the pictures as more
// designs. A style draws a tile from what it shows, so Light, Number and Switch
// come out the same in it: each is there once. A design that is a picture gets
// no more than a frame from a style, so it is in none.

import { type HassLike } from "../ha-api.js";
import { DRESS_KEY, DRESS_NONE, liveDressEntry, offeredDresses } from "./live/dress/list.js";
import { liveDressBook, loadLiveDresses } from "./live/dress/load.js";
import { liveDressWay } from "./live/dress/pictures.js";
import type { LivePlainKind } from "./live/dress/plain.js";
import { liveFamilyOf } from "./live/registry.js";
import { liveDraw } from "./live/still.js";
import { OWN_DESIGN, bestLook } from "./look-does.js";
import { liveEntityOf, liveFoundRoles } from "./live-home.js";
import { WATCH_TILE_CONTROL_ABSENT, watchTileControlFits } from "./tile-control-model.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, tileEntityId, tileKind, watchPageTiles } from "./model.js";
import { REMOVE, setKey } from "./tile-settings-model.js";
import { type TileLook, type TileLooks, tileInLook, tileLookFirst } from "./tile-looks.js";
import { type LiveDevice, livePlainSize, liveSizeFits } from "./live-tiles.js";

export interface LookGroup { id: string; title: string; looks: readonly TileLook[] }

const wayOf = (look: TileLook) => (look.face === undefined ? "own" : liveDressWay(look.face, liveFamilyOf(look.face.id)));
const isPicture = (look: TileLook): boolean => wayOf(look) === "picture";
const dressOf = (page: object): string | undefined => liveDressEntry((page as Record<string, unknown>)[DRESS_KEY])?.id;
const inDress = (look: TileLook, dress: string, name?: string): TileLook => ({ ...look, key: `${look.key}@${dress}`, dress, ...(name === undefined ? {} : { name }) });

const KIND_WORDS: Readonly<Record<LivePlainKind["is"], string>> = { level: "level", dial: "dial", chart: "chart", slide: "slider", clock: "clock", player: "player", button: "button", words: "words", list: "list" };

/** One of each kind of thing a style draws, the first design before the rest.
 * None until the styles are there: they come with the first tile that wants
 * one, and the editor then draws again. */
function kindsOf(hass: HassLike, entityId: string, simple: readonly TileLook[], device: LiveDevice): { look: TileLook; is: LivePlainKind["is"] }[] {
  const out: { look: TileLook; is: LivePlainKind["is"] }[] = [];
  const book = liveDressBook();
  if (book === undefined) {
    void loadLiveDresses();
    return out;
  }
  for (const look of simple) {
    if (look.face === undefined || wayOf(look) !== "plain") continue;
    const tile = tileInLook(hass, { entityId } as WatchPageTile, look, device);
    const is = book.plainOf(liveDraw({ tile, face: look.face, device, width: 100, height: 100, states: hass.states as never }), liveFamilyOf(look.face.id)?.plain?.[look.face.id])?.kind.is;
    if (is !== undefined && !out.some((one) => one.is === is)) out.push({ look, is });
  }
  return out.slice(0, 2);
}

/** The design a click on + gives, and the first of the list. */
export const recommended = (hass: HassLike, entityId: string, looks: TileLooks): TileLook | undefined =>
  bestLook(looks, liveEntityOf(hass, entityId), liveFoundRoles(hass, entityId));

/** The size most tiles of the page have, when a design can be that size: a new
 * tile then stands in line with them. */
export function sizeOnPage(page: WatchPage, look: TileLook, device: LiveDevice, kind: string): { colSpan: number; rowSpan: number } {
  const first = look.name === OWN_DESIGN && look.control === WATCH_TILE_CONTROL_ABSENT ? livePlainSize(device) : tileLookFirst(look, device, kind);
  const tiles = watchPageTiles(page).filter((t) => tileKind(tileEntityId(t)) !== "divider");
  const counts = new Map<string, number>();
  for (const t of tiles) { const k = `${t.colSpan}x${t.rowSpan}`; counts.set(k, (counts.get(k) ?? 0) + 1); }
  const [most, n] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const [colSpan, rowSpan] = most.split("x").map(Number) as [number, number];
  if (n < 3 || n * 2 < tiles.length || first.colSpan > 6 || colSpan > 6) return first;
  const fits = look.face === undefined ? watchTileControlFits(look.control, colSpan, rowSpan) : look.face.feel === "clear" ? liveSizeFits(look.face, device, colSpan, rowSpan) : look.face.size[device].drawn.some(([c, r]) => c === colSpan && r === rowSpan);
  return fits ? { colSpan, rowSpan } : first;
}

export function lookGroups(hass: HassLike, entityId: string, looks: TileLooks, page: WatchPage, device: LiveDevice, tile?: WatchPageTile, nowKey?: string): LookGroup[] {
  const own = looks.plain.filter((l) => l.name === OWN_DESIGN);
  const plain = looks.plain.filter((l) => l.name !== OWN_DESIGN);
  // The one a new tile starts as goes first, whichever kind it is.
  const first = recommended(hass, entityId, looks);
  const showy = (l: TileLook) => isPicture(l) || ["fun", "scenic"].includes(String(l.face?.feel));
  const simple = looks.live.filter((l) => l !== first && !showy(l));
  const pictures = looks.live.filter((l) => l !== first && showy(l));
  const base = [...(first === undefined ? [] : [first]), ...own.filter((l) => l !== first), ...simple, ...plain.filter((l) => l !== first)];
  const worn = dressOf(page);
  const now = tile === undefined ? undefined : (tile as Record<string, unknown>)[DRESS_KEY] ?? worn;
  const kinds = kindsOf(hass, entityId, [...(first === undefined ? [] : [first]), ...simple], device);
  const offered = offeredDresses(now);
  const styled = kinds.flatMap(({ look, is }, i) => offered.filter((one) => one.id !== worn).map((one) => inDress(look, one.id, i === 0 ? one.name : `${one.name} ${KIND_WORDS[is]}`)));
  const groups: LookGroup[] = [
    ...(worn === undefined ? [] : [{ id: "page", title: `${liveDressEntry(worn)!.name}, like this page`, looks: base.filter((l) => l.face === undefined || wayOf(l) !== "plain" || l.key === nowKey || kinds.some((k) => k.look === l)) }]),
    { id: "simple", title: "Simple", looks: worn === undefined ? base : base.map((l) => (isPicture(l) ? l : inDress(l, DRESS_NONE))) },
    // One tile in Paper or Neon is a design as any other: "style" is a word for a whole page.
    { id: "pictures", title: "Pictures", looks: [...pictures, ...styled] },
  ];
  // What the tile has now is always there to see.
  if (tile !== undefined && nowKey !== undefined && !groups.some((g) => g.looks.some((l) => bareKey(l) === nowKey && wearsLook(l, tile, page)))) {
    const has = base.find((l) => l.key === nowKey), entry = liveDressEntry(now);
    if (has !== undefined && entry !== undefined) groups[groups.length - 1] = { ...groups.at(-1)!, looks: [inDress(has, entry.id, `${has.name}, ${entry.name}`), ...groups.at(-1)!.looks] };
  }
  return groups.filter((g) => g.looks.length > 0);
}

/** The key without the style. */
export const bareKey = (look: TileLook): string => look.key.split("@")[0]!;

/** Whether a tile that is in this design wears it so. */
export function wearsLook(look: TileLook, tile: WatchPageTile, page: WatchPage): boolean {
  if (isPicture(look)) return true;
  const own = (tile as Record<string, unknown>)[DRESS_KEY];
  const now = own === undefined ? dressOf(page) : own === DRESS_NONE ? undefined : liveDressEntry(own)?.id;
  return (look.dress === undefined ? dressOf(page) : look.dress === DRESS_NONE ? undefined : look.dress) === now;
}

/** What the tile keeps for it: nothing where the page has the same. */
export function dressFor(look: TileLook, page: WatchPage): string | undefined {
  const worn = dressOf(page) ?? DRESS_NONE;
  return look.dress === undefined || look.dress === worn ? undefined : look.dress;
}

export const withLookDress = (document: WatchPagesDocument, pageId: string, tileId: string, look: TileLook, page: WatchPage): WatchPagesDocument =>
  setKey(document, pageId, tileId, DRESS_KEY, () => dressFor(look, page) ?? REMOVE);
