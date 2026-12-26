// The harness's home library (library version 3): every page once, for one
// kind of device, with what each device picks of it. It follows
// `custom_components/wrist_assistant/library.py` and the contract in the app
// repo's docs/page_editor_plan_2026-12.md, sections 3 and 4, closely enough
// to try the panel against: the same keys, refusals and merge rules.
//
// Nothing here knows of the page, the log or the delay. `pages-harness.ts`
// answers the commands from it and writes a device's `pages` record again for
// each owner a write names; `test/dev-harness-library.test.ts` runs it alone.
//
// Not here: a page's `styles` are kept and merged, but a device's record gets
// each tile's own values, not the styles', since that table is the server's.

import type { DeviceKind } from "../src/library/client.js";
import { PAD_COLUMNS, type PageDeviceLike, drawnAs, holdsKind, pageColumns, pageKindFrom, withKindColumns } from "../src/page-kind.js";
import { WATCH_PAGES_LIST_UNITS } from "../src/watch-pages/merge.js";
import { pageForOtherKind } from "../src/watch-pages/copy-to-kind.js";
import { type WatchPage, type WatchPageTile, tileDrawsOn, tileKind, tileLabel, tileTarget } from "../src/watch-pages/model.js";
import { joinedPadPage } from "../src/watch-pages/pad-join.js";

export type Json = Record<string, unknown>;

/** What a refusal rejects with: the `error` part of Home Assistant's result
 * message, as `sendMessagePromise` hands it over. */
export interface WsError {
  code: string;
  message: string;
}

export function fail(code: string, message: string): never {
  throw { code, message } satisfies WsError;
}

export function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

export function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** JSON with every object's keys sorted, so equal content reads equal. */
export function sortedJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(sortedJson).join(",")}]`;
  if (isObject(value)) {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${sortedJson(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** The objects of a document's `pages`. */
export function pagesOf(document: Json | undefined): Json[] {
  const pages = document?.pages;
  return Array.isArray(pages) ? (pages.filter(isObject) as Json[]) : [];
}

const up = (id: unknown): string => String(id).toUpperCase();
const same = (a: unknown, b: unknown): boolean => sortedJson(a ?? null) === sortedJson(b ?? null);
const tilesOf = (page: Json): Json[] => (Array.isArray(page.items) ? (page.items.filter(isObject) as Json[]) : []);

const KIND_WORDS: Record<DeviceKind, string> = { watch: "watch", iphone: "iPhone", ipad: "iPad" };
const PAGE_TILE_KINDS = ["page", "show_page"];
const PLACE_KEYS = ["gridCol", "gridRow", "colSpan", "rowSpan"] as const;
/** What an edit may never set on a page. */
const FIXED_PAGE_KEYS = ["id", "columns", "items", "screens", "styles", "isSystemPage"];

export interface HarnessPage {
  /** The library's own key: what the panel's commands and addresses name. */
  itemId: string;
  /** What devices, menus, links and complications know the page by. */
  pageId: string;
  deviceKind: DeviceKind;
  revision: number;
  /** The page without `isHidden`, which is each device's own. */
  page: Json;
  /** The page at each revision before, for "changed since". */
  before: Map<number, Json>;
}

/** A page as it was before an editing session (`page_versions.py`). */
interface HarnessVersion {
  id: string;
  until: number;
  /** The device's name, null for the panel. */
  by: string | null;
  page: Json;
}

/** One of a device's picks: a library page, or a system page of its own. */
type Pick = { itemId: string; isHidden: boolean; system?: undefined } | { itemId: string; system: Json };

/** A write's answer, and the devices whose record it changes. */
export interface Written<T> {
  reply: T;
  owners: string[];
}

export interface EditClash {
  /** The tile's id, or null for a key of the page or its styles, which are
   * named `styles.page.color` and `styles.kinds.light.color`. */
  tile: string | null;
  keys: string[];
  theirs: Json;
}

export interface EditReply {
  ok: true;
  revision: number;
  page: Json;
  clashes: EditClash[];
  gone: string[];
  kept: string[];
  /** A device's record; null for the panel, which edits on no device. */
  pages_revision: number | null;
}

/** A home's own look for a tile. */
export interface HarnessLook {
  id: string;
  name: string;
  arrange: Json;
}

export class HarnessLibrary {
  private readonly items = new Map<string, HarnessPage>();
  private readonly picks = new Map<string, Pick[]>();
  private readonly edits = new Set<string>();
  private looks: HarnessLook[] = [];
  /** Each page's earlier versions, newest first. */
  private readonly versions = new Map<string, HarnessVersion[]>();
  /** The pages the panel changed since they last were gone back. */
  private readonly sessions = new Set<string>();

  constructor(
    /** The kind of a paired device, undefined for one that is not paired. */
    private readonly deviceOf: (owner: string) => PageDeviceLike | undefined,
    private readonly newId: () => string,
  ) {}

  clear(): void {
    this.items.clear();
    this.picks.clear();
    this.edits.clear();
    this.looks = [];
    this.versions.clear();
    this.sessions.clear();
  }

  /** Every page, in the order it came to the library. */
  all(): HarnessPage[] {
    return [...this.items.values()];
  }

  /** The devices that pick an item. */
  ownersOf(itemId: string): string[] {
    return [...this.picks].filter(([, picks]) => picks.some((p) => p.itemId === itemId)).map(([owner]) => owner).sort();
  }

  /** The page a device of `kind` knows by `pageId`. */
  find(kind: DeviceKind, pageId: unknown): HarnessPage | undefined {
    return this.all().find((p) => p.deviceKind === kind && up(p.pageId) === up(pageId));
  }

  private held(itemId: unknown): HarnessPage {
    const found = this.all().find((p) => up(p.itemId) === up(itemId));
    return found ?? fail("not_found", `the library has no page ${String(itemId)}`);
  }

  private holds(owner: string, kind: DeviceKind): boolean {
    return holdsKind(this.deviceOf(owner) ?? fail("unknown_device", `${owner} is not paired`), kind);
  }

  private put(page: Json, deviceKind: DeviceKind): HarnessPage {
    const { isHidden: _hidden, ...item } = clone(page);
    const pageId = String(item.id);
    const taken = this.all().some((p) => up(p.itemId) === up(pageId));
    const itemId = taken ? this.newId() : pageId;
    const made: HarnessPage = { itemId, pageId, deviceKind, revision: 1, page: item, before: new Map() };
    this.items.set(itemId, made);
    return made;
  }

  private replace(item: HarnessPage, page: Json): void {
    item.before.set(item.revision, item.page);
    if (!this.sessions.has(item.itemId)) {
      this.sessions.add(item.itemId);
      this.file(item, Date.now() / 1000, null);
    }
    item.page = page;
    item.revision += 1;
  }

  /** A device's page as its record holds it: no library only keys. */
  private stamped(page: Json): Json {
    const { styles: _styles, ...rest } = clone(page);
    if (!Array.isArray(rest.items)) return rest;
    return { ...rest, items: rest.items.map((tile) => {
      if (!isObject(tile)) return tile;
      const { own: _own, ...raw } = tile;
      return raw;
    }) };
  }

  /** A device's own save or upload of its pages, sorted into the library: a
   * page it knows is that page of its kind, another a new one. Answers the
   * other devices whose record changes with it. */
  absorb(owner: string, document: Json): string[] {
    const device = this.deviceOf(owner)?.kind ?? "watch";
    const others = new Set<string>();
    const picks: Pick[] = [];
    for (const page of pagesOf(document)) {
      if (page.isSystemPage === true) {
        picks.push({ itemId: String(page.id), system: clone(page) });
        continue;
      }
      const { isHidden, ...item } = page;
      const kind = pageColumns(page) === PAD_COLUMNS ? "ipad" : device;
      let held = this.find(kind, page.id);
      if (held === undefined) held = this.put(page, kind);
      else if (!same(this.stamped(held.page), item)) {
        this.replace(held, withLibraryKeys(held.page, clone(item)));
        for (const other of this.ownersOf(held.itemId)) if (other !== owner) others.add(other);
      }
      picks.push({ itemId: held.itemId, isHidden: isHidden === true });
    }
    this.picks.set(owner, picks);
    return [...others].sort();
  }

  /** A device's `pages` record made from its picks, keeping what else its
   * record holds. */
  documentFor(owner: string, stored: Json | undefined): Json {
    const pages = (this.picks.get(owner) ?? []).map((pick) => (pick.system !== undefined
      ? clone(pick.system)
      : { ...this.stamped(this.items.get(pick.itemId)!.page), isHidden: pick.isHidden }));
    return { schemaVersion: 1, ...clone(stored ?? {}), pages };
  }

  // ── the panel's commands ───────────────────────────────────────────────

  summary(): Json {
    const pages: Json = {};
    for (const p of this.items.values()) {
      pages[p.itemId] = {
        item: clone(p.page), owners: this.ownersOf(p.itemId), revision: p.revision, device_kind: p.deviceKind, page_id: p.pageId,
      };
    }
    const picks: Json = {};
    for (const [owner, held] of this.picks) {
      picks[owner] = { pages: held.map((pick) => (pick.system !== undefined
        ? { id: pick.itemId, page: clone(pick.system) }
        : { id: pick.itemId, ...(pick.isHidden ? { isHidden: true } : {}) })) };
    }
    return { pages, status_pages: {}, menus: {}, picks };
  }

  item(itemId: unknown): Json {
    const p = this.held(itemId);
    return { document: { schemaVersion: 1, pages: [clone(p.page)] }, revision: p.revision, device_kind: p.deviceKind, page_id: p.pageId };
  }

  /** `library/item/save`: over the revision the panel read. */
  save(itemId: unknown, baseRevision: number, document: Json, knows: { kinds: boolean; styles: boolean }): Written<{ revision: number }> {
    const p = this.held(itemId);
    if (baseRevision !== p.revision) fail("conflict", `stored revision is ${p.revision}, save was based on ${baseRevision}`);
    const [page, more] = pagesOf(document);
    if (page === undefined || more !== undefined) fail("invalid", `the document must hold exactly one page, ${p.itemId}`);
    if (up(page.id) !== up(p.pageId)) fail("invalid", `the page is ${p.pageId}, not ${String(page.id)}`);
    if (!knows.kinds) fail("invalid", "this page is for one kind of device; reload the panel");
    if (!knows.styles && (p.page.styles !== undefined || tilesOf(p.page).some((t) => t.own !== undefined))) fail("invalid", "this page has styles; reload the panel");
    if ("screens" in page) fail("invalid", "a page is for one kind of device and never holds screens; reload the panel");
    const { isHidden: _hidden, ...item } = page;
    if (same(item, p.page)) return { reply: { revision: p.revision }, owners: [] };
    this.replace(p, clone(item));
    return { reply: { revision: p.revision }, owners: this.ownersOf(p.itemId) };
  }

  create(document: Json, deviceKind: unknown): { id: string; revision: number } {
    const kind = checkedKind(deviceKind);
    const [page, more] = pagesOf(document);
    if (page === undefined || more !== undefined || page.isSystemPage === true) fail("invalid", "the document must hold exactly one page");
    if ("screens" in page) fail("invalid", "a page is for one kind of device and never holds screens");
    if (this.all().some((p) => up(p.itemId) === up(page.id)) || this.find(kind, page.id) !== undefined) {
      fail("invalid", `the library already has a page ${String(page.id)}`);
    }
    return { id: this.put(page, kind).itemId, revision: 1 };
  }

  pick(owner: string, itemId: unknown, on: boolean): string[] {
    const p = this.held(itemId);
    const picks = this.picks.get(owner) ?? [];
    const has = picks.some((pick) => pick.itemId === p.itemId);
    if (on === has) return [];
    if (on && !this.holds(owner, p.deviceKind)) fail("wrong_kind", `page ${p.itemId} is for the ${KIND_WORDS[p.deviceKind]}`);
    this.picks.set(owner, on ? [...picks, { itemId: p.itemId, isHidden: false }] : picks.filter((pick) => pick.itemId !== p.itemId));
    return [owner];
  }

  /** `library/delete`: off every device, with each tile of that kind's pages
   * that opened it. */
  delete(itemId: unknown): string[] {
    const p = this.held(itemId);
    const touched = new Set(this.ownersOf(p.itemId));
    this.items.delete(p.itemId);
    for (const [owner, picks] of this.picks) this.picks.set(owner, picks.filter((pick) => pick.itemId !== p.itemId));
    for (const other of this.all()) {
      const opens = (tile: unknown) => isObject(tile) && opensPage(tile) === up(p.pageId);
      if (other.deviceKind !== p.deviceKind || !tilesOf(other.page).some(opens)) continue;
      this.replace(other, { ...other.page, items: (other.page.items as unknown[]).filter((tile) => !opens(tile)) });
      for (const owner of this.ownersOf(other.itemId)) touched.add(owner);
    }
    return [...touched].sort();
  }

  /** `library/copy_to_kind`: a page of the other kind, made once. */
  copyToKind(itemId: unknown, deviceKind: unknown, name: string | undefined, owners: readonly string[], withIds?: readonly string[]): Written<{ id: string; page_id: string; revision: number; left_out: { name: string; reason: string }[] }> {
    const kind = checkedKind(deviceKind);
    const from = this.held(itemId);
    if (from.deviceKind === kind) fail("wrong_kind", `page ${from.itemId} is for the ${KIND_WORDS[kind]} already`);
    if (name !== undefined && name.trim() === "") fail("invalid", "name must not be empty");
    for (const owner of owners) if (!this.holds(owner, kind)) fail("wrong_kind", `${owner} is not a device of that kind`);
    if (withIds !== undefined) return this.joined([from, ...withIds.map((id) => this.held(id))], kind, name, owners);
    const left: { name: string; reason: string }[] = [];
    const tiles = tilesOf(from.page).filter((tile) => {
      const target = opensPage(tile);
      const reason = !tileDrawsOn(tile, drawnAs(kind)) ? `The ${KIND_WORDS[kind]} cannot show this tile`
        : target !== undefined && target !== up(from.pageId) && this.find(kind, target) === undefined ? `The ${KIND_WORDS[kind]} does not have the page it opens`
          : undefined;
      if (reason !== undefined) left.push({ name: tileLabel(tile as WatchPageTile), reason });
      return reason === undefined;
    });
    const pageId = this.newId();
    let page = this.copied(from, pageId, tiles);
    // An iPad's page fills its screen, and one of its own gets 12 columns.
    if (kind === "ipad" || from.deviceKind === "ipad") page = pageForOtherKind(page as unknown as WatchPage, kind).page as unknown as Json;
    else if (Array.isArray(page.items)) page.items = closeRows(settled(page.items as Json[], new Set(), pageColumns(page)));
    if (name !== undefined) page.name = name.trim();
    const made = this.put(withKindColumns(page, kind), kind);
    for (const owner of owners) this.pick(owner, made.itemId, true);
    return { reply: { id: made.itemId, page_id: made.pageId, revision: made.revision, left_out: left }, owners: [...owners] };
  }

  /** `join_pages`: two or three pages as the columns of one iPad page. */
  private joined(from: readonly HarnessPage[], kind: DeviceKind, name: string | undefined, owners: readonly string[]): ReturnType<HarnessLibrary["copyToKind"]> {
    if (kind !== "ipad" || from.length < 2 || from.length > 3 || new Set(from.map((p) => p.itemId)).size < from.length) fail("invalid", "an iPad page is made of two or three different pages");
    for (const one of from) {
      if (one.deviceKind === "ipad") fail("wrong_kind", `${String(one.page.name)} is an iPad page already`);
      if (isObject(one.page.dynamicConfig)) fail("invalid", `${String(one.page.name)} makes its own tiles, so it cannot be joined`);
    }
    const { page, leftOut } = joinedPadPage(from.map((one) => clone(one.page) as unknown as WatchPage), { hasPage: (id) => this.find("ipad", up(id)) !== undefined, ...(name === undefined ? {} : { name }) });
    const reasons = { tile: "The iPad cannot show this tile", page: "The iPad does not have the page it opens", joined: "The page it opens is on this one", twice: "It is on this page already" };
    const made = this.put({ ...(page as unknown as Json), id: this.newId(), ...(name === undefined ? {} : { name: name.trim() }) }, kind);
    for (const owner of owners) this.pick(owner, made.itemId, true);
    return { reply: { id: made.itemId, page_id: made.pageId, revision: made.revision, left_out: leftOut.map((t) => ({ name: t.name, reason: reasons[t.why] })) }, owners: [...owners] };
  }

  /** `library/fork_page` ("Make a copy"): the same kind, in the original's
   * place on `owners`. */
  fork(itemId: unknown, owners: readonly string[], name: string | undefined): Written<{ item_id: string; rewritten: never[]; kept: never[] }> {
    const from = this.held(itemId);
    const has = this.ownersOf(from.itemId);
    if (owners.length === 0 || owners.some((owner) => !has.includes(owner))) fail("invalid", "owner_ids must name devices that use the page");
    const page = this.copied(from, this.newId(), tilesOf(from.page));
    if (name !== undefined) page.name = name;
    const made = this.put(page, from.deviceKind);
    for (const owner of owners) {
      this.picks.set(owner, this.picks.get(owner)!.map((pick) => (pick.itemId === from.itemId ? { ...pick, itemId: made.itemId } as Pick : pick)));
    }
    return { reply: { item_id: made.itemId, rewritten: [], kept: [] }, owners: [...owners] };
  }

  /** A page's content under a new page id, its tiles with new ids, what
   * opened the page on itself opening the copy. */
  private copied(from: HarnessPage, pageId: string, tiles: readonly Json[]): Json {
    const page: Json = { ...clone(from.page), id: pageId };
    if (!Array.isArray(page.items)) return page;
    page.items = tiles.map((tile) => ({
      ...clone(tile), id: this.newId(), ...(opensPage(tile) === up(from.pageId) ? { entityId: `${tileKind(String(tile.entityId))}.${pageId}` } : {}),
    }));
    return page;
  }

  /** `library/page/edit`: what changed, over the page as it is now. */
  edit(itemId: unknown, body: Json): Written<EditReply> {
    const p = this.held(itemId);
    const editId = `${p.itemId} ${String(body.edit_id)}`;
    const clashes: EditClash[] = [];
    const gone: string[] = [];
    const kept: string[] = [];
    const answer = (owners: string[]): Written<EditReply> => ({
      reply: { ok: true, revision: p.revision, page: clone(p.page), clashes, gone, kept, pages_revision: null }, owners,
    });
    if (this.edits.has(editId)) return answer([]);
    const started = body.base_revision === p.revision ? p.page : p.before.get(body.base_revision as number);
    const page = clone(p.page);

    const { set = {}, was = {} } = part(body.page);
    for (const key of Object.keys(set)) {
      if (FIXED_PAGE_KEYS.includes(key)) fail("invalid", `an edit cannot set the page's ${key}`);
    }
    if ("name" in set && typeof set.name !== "string") fail("invalid", "a page has a name");
    const pageClash = patch(page, set, was, []);
    if (pageClash !== undefined) clashes.push({ tile: null, ...pageClash });
    if (isObject(body.styles)) editStyles(page, body.styles, clashes);

    const items = tilesOf(page);
    const mine = new Set<string>();
    for (const change of list(body.tiles)) {
      const tile = items.find((t) => up(t.id) === up(change.id));
      if (tile === undefined) {
        gone.push(String(change.id));
        continue;
      }
      const values = isObject(change.set) ? change.set : {};
      if ("id" in values || values.entityId === null) fail("invalid", "a tile keeps its id and has an entityId");
      const clash = patch(tile, values, isObject(change.was) ? change.was : {}, TILE_UNITS);
      if (clash !== undefined) clashes.push({ tile: String(tile.id), ...clash });
      const follow = strings(change.follow);
      const own = [...new Set([...strings(tile.own), ...strings(change.own)])].filter((key) => !follow.includes(key));
      if (own.length > 0) tile.own = own;
      else delete tile.own;
      if (PLACE_KEYS.some((key) => key in values)) mine.add(up(tile.id));
    }
    for (const tile of list(body.add)) {
      if (typeof tile.id !== "string" || typeof tile.entityId !== "string") fail("invalid", "a new tile needs an id and an entityId");
      if (items.some((t) => up(t.id) === up(tile.id))) fail("invalid", `the page already has a tile ${tile.id}`);
      items.push(clone(tile));
      mine.add(up(tile.id));
    }
    for (const { id } of list(body.remove)) {
      const at = items.findIndex((t) => up(t.id) === up(id));
      if (at < 0) continue;
      const then = started === undefined ? undefined : tilesOf(started).find((t) => up(t.id) === up(id));
      if (then !== undefined && !same(then, tilesOf(p.page).find((t) => up(t.id) === up(id)))) kept.push(String(id));
      else items.splice(at, 1);
    }
    if (Array.isArray(page.items) || items.length > 0) page.items = settled(items, mine, pageColumns(page));

    this.edits.add(editId);
    if (same(page, p.page)) return answer([]);
    this.replace(p, page);
    return answer(this.ownersOf(p.itemId));
  }

  /** The page as it is now becomes the newest of its versions. */
  private file(item: HarnessPage, until: number, by: string | null, page: Json = item.page): string {
    const held = this.versions.get(item.itemId) ?? [];
    const id = held.find((v) => same(v.page, page))?.id ?? this.newId();
    this.versions.set(item.itemId, [{ id, until, by, page: clone(page) }, ...held.filter((v) => v.id !== id)].slice(0, 10));
    return id;
  }

  /** An older version, for the harness to start with. */
  seedVersion(itemId: string, until: number, by: string | null, page: Json): void {
    this.file(this.held(itemId), until, by, page);
  }

  /** `library/page/versions`: newest first, less the page as it is now. */
  listVersions(itemId: unknown): { versions: { id: string; until: number; by: string | null }[] } {
    const p = this.held(itemId);
    return { versions: (this.versions.get(p.itemId) ?? []).filter((v) => !same(v.page, p.page)).map(({ id, until, by }) => ({ id, until, by })) };
  }

  version(itemId: unknown, versionId: unknown): { page: Json } {
    const found = this.versions.get(this.held(itemId).itemId)?.find((v) => up(v.id) === up(versionId));
    return { page: clone((found ?? fail("not_found", "that version of the page is not kept any more")).page) };
  }

  /** `library/page/restore`: the page it was, the page as it is now filed
   * first, so going back can be undone. */
  restoreVersion(itemId: unknown, versionId: unknown): Written<{ revision: number; page: Json; undo: string | null }> {
    const p = this.held(itemId);
    const { page } = this.version(itemId, versionId);
    if (same(page, p.page)) return { reply: { revision: p.revision, page, undo: null }, owners: [] };
    this.sessions.add(p.itemId);
    const undo = this.file(p, Date.now() / 1000, null);
    this.replace(p, page);
    this.sessions.delete(p.itemId);
    return { reply: { revision: p.revision, page: clone(page), undo }, owners: this.ownersOf(p.itemId) };
  }

  listLooks(): { looks: HarnessLook[] } {
    return { looks: clone(this.looks) };
  }

  /** A layout kept under a name nobody took, or without one the next "My look 1". */
  saveLook(name: string | undefined, arrange: Json): { look: HarnessLook; looks: HarnessLook[] } {
    let called = name?.trim();
    if (called === "") fail("invalid", "name must not be empty");
    for (let n = 1; called === undefined; n += 1) if (!this.looks.some((look) => look.name === `My look ${n}`)) called = `My look ${n}`;
    if (this.looks.some((look) => look.name === called)) fail("invalid", `there is a look called ${called} already`);
    const look = { id: this.newId(), name: called, arrange: clone(arrange) };
    this.looks.push(look);
    return { look: clone(look), ...this.listLooks() };
  }

  deleteLook(id: string): { looks: HarnessLook[] } {
    if (!this.looks.some((look) => look.id === id)) fail("not_found", `there is no look ${id}`);
    this.looks = this.looks.filter((look) => look.id !== id);
    return this.listLooks();
  }
}

function checkedKind(kind: unknown): DeviceKind {
  return pageKindFrom(kind) ?? fail("invalid", "device_kind must be one of watch, iphone, ipad");
}

/** The page a Go to page or Peek page tile opens, in upper case. */
function opensPage(tile: Json): string | undefined {
  const entityId = String(tile.entityId ?? "");
  return PAGE_TILE_KINDS.includes(tileKind(entityId)) ? up(tileTarget(entityId)) : undefined;
}

/** A page a device saved, with what only the library holds put back: its
 * `styles`, and each tile's `own` with the keys the device changed. */
function withLibraryKeys(held: Json, saved: Json): Json {
  const page: Json = held.styles === undefined ? saved : { ...saved, styles: clone(held.styles) };
  if (!Array.isArray(page.items)) return page;
  page.items = page.items.map((raw) => {
    const was = isObject(raw) ? tilesOf(held).find((t) => up(t.id) === up(raw.id)) : undefined;
    if (was === undefined || (was.own === undefined && held.styles === undefined)) return raw;
    const tile = raw as Json;
    const changed = [...new Set([...Object.keys(was), ...Object.keys(tile)])]
      .filter((key) => key !== "own" && !(PLACE_KEYS as readonly string[]).includes(key) && !same(was[key], tile[key]));
    const own = [...new Set([...strings(was.own), ...changed])];
    return own.length > 0 ? { ...tile, own } : tile;
  });
  return page;
}

// ── one edit ─────────────────────────────────────────────────────────────

/** Keys that change hands together: a tile's place, and each of the merge's
 * lists with what goes with it. */
const TILE_UNITS: readonly (readonly string[])[] = [
  PLACE_KEYS,
  ...WATCH_PAGES_LIST_UNITS.map((u) => [u.ids, ...u.parallel.map(([key]) => key), ...u.keyed, ...u.with]),
];

function part(value: unknown): { set?: Json; was?: Json } {
  if (!isObject(value)) return {};
  return { ...(isObject(value.set) ? { set: value.set } : {}), ...(isObject(value.was) ? { was: value.was } : {}) };
}

const list = (value: unknown): Json[] => (Array.isArray(value) ? value.filter(isObject) : []);
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

/** `set` put on `target`, null taking a key out. A key somebody else changed
 * since `was` still takes the new value, and is named with what it replaced. */
function patch(target: Json, set: Json, was: Json, units: readonly (readonly string[])[]): { keys: string[]; theirs: Json } | undefined {
  const theirs: Json = {};
  // A unit is the editor's as a whole: what it left alone goes back to the
  // value it started from.
  const values: Json = { ...set };
  for (const unit of units) {
    if (!unit.some((key) => key in set)) continue;
    for (const key of unit) if (key in was && !(key in set)) values[key] = was[key];
  }
  for (const [key, value] of Object.entries(values)) {
    const now = target[key] ?? null;
    if (!same(now, was[key]) && !same(now, value)) theirs[key] = clone(now);
    if (value === null) delete target[key];
    else target[key] = clone(value);
  }
  const keys = Object.keys(theirs);
  return keys.length === 0 ? undefined : { keys, theirs };
}

/** The page's styles: `set` writes a key in a layer, null among them (the
 * built in default there), and `clear` takes it out. */
function editStyles(page: Json, change: Json, clashes: EditClash[]): void {
  const styles: Json = isObject(page.styles) ? page.styles : {};
  const layer = (root: unknown, path: readonly string[]): unknown => path.reduce<unknown>((at, key) => (isObject(at) ? at[key] : undefined), root);
  const paths: string[][] = [["page"]];
  const kinds = new Set([change.set, change.was, change.clear].flatMap((side) => {
    const of = layer(side, ["kinds"]);
    return isObject(of) ? Object.keys(of) : [];
  }));
  for (const kind of kinds) paths.push(["kinds", kind]);
  const theirs: Json = {};
  for (const path of paths) {
    const set = layer(change.set, path);
    const was = layer(change.was, path);
    const values: [string, unknown][] = [
      ...(isObject(set) ? Object.entries(set) : []),
      ...strings(layer(change.clear, path)).map((key): [string, unknown] => [key, undefined]),
    ];
    if (values.length === 0) continue;
    const held = layer(styles, path);
    const now: Json = isObject(held) ? held : {};
    for (const [key, value] of values) {
      // Here null is a value of its own, so an absent key reads as absent.
      const differs = (other: unknown) => sortedJson({ v: now[key] }) !== sortedJson({ v: other });
      if (differs(isObject(was) ? was[key] : undefined) && differs(value)) theirs[["styles", ...path, key].join(".")] = clone(now[key] ?? null);
      if (value === undefined) delete now[key];
      else now[key] = clone(value);
    }
    if (path.length === 1) {
      if (Object.keys(now).length > 0) styles.page = now;
      else delete styles.page;
    } else {
      const groups: Json = isObject(styles.kinds) ? styles.kinds : {};
      if (Object.keys(now).length > 0) groups[path[1]!] = now;
      else delete groups[path[1]!];
      if (Object.keys(groups).length > 0) styles.kinds = groups;
      else delete styles.kinds;
    }
  }
  if (Object.keys(styles).length > 0) page.styles = styles;
  else delete page.styles;
  const keys = Object.keys(theirs);
  if (keys.length > 0) clashes.push({ tile: null, keys, theirs });
}

// ── places ───────────────────────────────────────────────────────────────

const cell = (tile: Json, key: (typeof PLACE_KEYS)[number]): number =>
  (typeof tile[key] === "number" ? tile[key] as number : key === "colSpan" || key === "rowSpan" ? 1 : 0);

function overlap(a: Json, b: Json): boolean {
  return cell(a, "gridRow") < cell(b, "gridRow") + cell(b, "rowSpan") && cell(b, "gridRow") < cell(a, "gridRow") + cell(a, "rowSpan")
    && cell(a, "gridCol") < cell(b, "gridCol") + cell(b, "colSpan") && cell(b, "gridCol") < cell(a, "gridCol") + cell(a, "colSpan");
}

const inOrder = (a: Json, b: Json): number => cell(a, "gridRow") - cell(b, "gridRow") || cell(a, "gridCol") - cell(b, "gridCol");

/** The tiles with none on another: those of `mine` stay where they are, the
 * others go down until they are free. The list keeps its order. */
function settled(tiles: Json[], mine: ReadonlySet<string>, columns: number): Json[] {
  if (tiles.some((tile) => typeof tile.gridCol !== "number" || typeof tile.gridRow !== "number")) return tiles;
  const placed: Json[] = [];
  const stays = (tile: Json) => mine.has(up(tile.id));
  const out = new Map<Json, Json>();
  for (const tile of [...tiles.filter(stays).sort(inOrder), ...tiles.filter((t) => !stays(t)).sort(inOrder)]) {
    let at = { ...tile, gridCol: Math.max(0, Math.min(cell(tile, "gridCol"), columns - cell(tile, "colSpan"))) } as Json;
    for (let under = placed.filter((p) => overlap(p, at)); under.length > 0; under = placed.filter((p) => overlap(p, at))) {
      at = { ...at, gridRow: Math.min(...under.map((p) => cell(p, "gridRow") + cell(p, "rowSpan"))) };
    }
    placed.push(at);
    out.set(tile, at);
  }
  return tiles.map((tile) => out.get(tile)!);
}

/** The rows no tile is on taken out, and the tiles in reading order. */
function closeRows(tiles: Json[]): Json[] {
  const used = new Set(tiles.flatMap((t) => Array.from({ length: cell(t, "rowSpan") }, (_, i) => cell(t, "gridRow") + i)));
  const row = new Map([...used].sort((a, b) => a - b).map((r, i) => [r, i]));
  return [...tiles].sort(inOrder).map((t) => ({ ...t, gridRow: row.get(cell(t, "gridRow")) ?? 0 }));
}
