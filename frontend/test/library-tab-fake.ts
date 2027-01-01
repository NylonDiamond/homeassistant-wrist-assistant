// A stand-in Home Assistant for the Pages, Status pages and Menus tabs: the
// library summary of `library-fixture.ts`, the picks and menu ops on it, each
// device's records as Home Assistant materialises them (no link marks), and
// each device's complications.

import type { HassLike, OwnerSummary } from "../src/ha-api.js";
import type { DeviceKind, LibrarySummary, MenuUnit } from "../src/library/client.js";
import { newWatchPage } from "../src/watch-pages/edit.js";
import type { JsonObject } from "../src/watch-pages/model.js";
import { CHEN, JESSE, PAGE1, PHONE, summary } from "./library-fixture.js";

/** The library's key of the iPhone's half of New Page 1 (`kindSummary`). */
export const PAGE1_PHONE = "DDDD0000-0000-4000-8000-000000000003";

export type Msg = Record<string, unknown>;

export interface HeldRecord {
  revision: number;
  document: JsonObject;
  multiple_pages?: boolean;
}

let made = 0;

/** The flat text of a Lit template, for matching. */
export const flat = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  if (v !== null && typeof v === "object" && "_$litDirective$" in v && "values" in v) {
    const { values } = v as { values: unknown[] };
    // `repeat`: a list and, last, what draws one of it.
    const draw = values.at(-1);
    return Array.isArray(values[0]) && typeof draw === "function" ? values[0].map((one, i) => flat((draw as (o: unknown, i: number) => unknown)(one, i))).join("") : flat(values[0]);
  }
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? String(v) : "";
};

/** Press the button a word is on, its label or its title: the last handler
 * before the button's words end. */
export function press(v: unknown, word: string): void {
  const seen: { text: string; fn?: (e: unknown) => void; deep: number }[] = [];
  const walk = (x: unknown, deep: number): void => {
    if (Array.isArray(x)) return x.forEach((y) => walk(y, deep));
    if (x === null || typeof x !== "object") return;
    if ("_$litDirective$" in x && "values" in x) {
      const { values } = x as { values: unknown[] };
      const draw = values.at(-1);
      if (Array.isArray(values[0]) && typeof draw === "function") values[0].forEach((one, i) => walk((draw as (o: unknown, i: number) => unknown)(one, i), deep));
      else walk(values[0], deep);
      return;
    }
    if (!("strings" in x) || !("values" in x)) return;
    const { strings, values } = x as { strings: readonly string[]; values: unknown[] };
    const at = values.findIndex((_, i) => /@click=$/.test(strings[i]!.trimEnd()));
    if (at >= 0) seen.push({ text: flat(x), fn: values[at] as (e: unknown) => void, deep });
    values.forEach((y) => walk(y, deep + 1));
  };
  walk(v, 0);
  const hit = seen.filter((s) => s.text.includes(word)).sort((a, b) => b.deep - a.deep)[0];
  if (hit?.fn === undefined) throw new Error(`No button says ${word}`);
  hit.fn({ stopPropagation: () => undefined, preventDefault: () => undefined });
}

/** The fixture's three devices as the panel lists them. */
export const OWNERS = [
  { owner_watch_id: CHEN, device_name: "Chen Watch", device_kind: "watch" },
  { owner_watch_id: JESSE, device_name: "Jesse Apple Watch", device_kind: "watch" },
  { owner_watch_id: PHONE, device_name: "iPhone 15 Pro", device_kind: "iphone", phone_pages: true },
] as unknown as OwnerSummary[];

const up = (id: string) => id.toUpperCase();

/** The fixture's library after the update: each page for one kind, New Page 1
 * split into the watch's, under its old key, and the iPhone's
 * (`PAGE1_PHONE`), which both keep the page's id. */
export function kindSummary(): LibrarySummary {
  const s = summary();
  for (const [id, entry] of Object.entries(s.pages)) Object.assign(entry, { page_id: id, device_kind: "watch" });
  const both = s.pages[PAGE1]!;
  s.pages[PAGE1_PHONE] = { item: structuredClone(both.item), owners: [PHONE], page_id: PAGE1, device_kind: "iphone" };
  both.owners = [JESSE];
  s.picks[PHONE]!.pages = [{ id: PAGE1_PHONE }];
  return s;
}

export function fakeHome(admin = true, lib: LibrarySummary = summary()) {
  // A connection of its own, so each test has its own library store.
  const n = ++made;
  const held = new Map<string, HeldRecord>();
  const complications = new Map<string, { id: string; revision: number; document: JsonObject; deleted?: boolean }[]>();
  const sent: Msg[] = [];
  const refuse = new Map<string, { code: string; message: string }>();

  /** A device's records, materialised from the library as Home Assistant
   * does: the picked items in the device's order, with its Hide here. */
  const materialise = (owner: string) => {
    const picks = lib.picks[owner];
    if (picks?.pages !== undefined) {
      const pages = picks.pages.map((p) => {
        if (p.page !== undefined) return p.page;
        const entry = Object.entries(lib.pages).find(([id]) => up(id) === up(p.id))?.[1];
        const item: JsonObject = { ...(entry?.item ?? { id: p.id }) };
        if (p.isHidden === true) item.isHidden = true;
        return item;
      });
      const now = held.get(`${owner}/pages`);
      held.set(`${owner}/pages`, { ...now, revision: (now?.revision ?? 0) + 1, document: { schemaVersion: 1, pages } });
    }
    if (picks?.status_pages !== undefined) {
      const statusPages = picks.status_pages.map((p) => ({ ...(lib.status_pages[p.id]?.item ?? { id: p.id }) }));
      const now = held.get(`${owner}/status_pages`);
      held.set(`${owner}/status_pages`, { revision: (now?.revision ?? 0) + 1, document: { schemaVersion: 1, statusPages } });
    }
    if (picks?.menus !== undefined) {
      const doc: JsonObject = { schemaVersion: 1 };
      for (const id of Object.values(picks.menus)) {
        const menu = lib.menus[id!];
        if (menu === undefined) continue;
        Object.assign(doc, structuredClone(menu.sections));
      }
      const now = held.get(`${owner}/menus`);
      held.set(`${owner}/menus`, { revision: (now?.revision ?? 0) + 1, document: doc });
    }
  };
  for (const owner of Object.keys(lib.picks)) materialise(owner);

  const sortOwners = (owners: string[]) => [...new Set(owners)].sort();

  /** Each item's own revision, by kind then upper-cased id: 1 until a
   * library item save changes it. */
  const itemRevisions = new Map<string, number>();
  const revisionOf = (kind: string, id: string) => itemRevisions.get(`${kind}/${up(id)}`) ?? 1;
  const itemKeyOf = (kind: "pages" | "status_pages" | "menus", id: string) =>
    Object.keys(lib[kind]).find((k) => (kind === "menus" ? k === id : up(k) === up(id)));

  const reply = (msg: Msg): unknown => {
    const type = msg.type as string;
    const why = refuse.get(type);
    if (why !== undefined) throw why;
    if (type === "wrist_assistant/library/summary") {
      const read = structuredClone(lib);
      for (const kind of ["pages", "status_pages", "menus"] as const) {
        for (const [id, entry] of Object.entries(read[kind])) entry.revision = revisionOf(kind, id);
      }
      return read;
    }
    if (type === "wrist_assistant/library/item" || type === "wrist_assistant/library/item/save") {
      const kind = msg.kind as "pages" | "status_pages" | "menus";
      if (kind !== "pages" && kind !== "status_pages" && kind !== "menus") throw { code: "invalid", message: "unknown kind" };
      const key = itemKeyOf(kind, msg.item_id as string);
      if (key === undefined) throw { code: "not_found", message: "no such item" };
      const revision = revisionOf(kind, key);
      if (type === "wrist_assistant/library/item") {
        if (kind === "menus") {
          const menu = lib.menus[key]!;
          return { document: { schemaVersion: 1, quickAction: {}, entityRadial: {}, pageSwitcher: {}, ...structuredClone(menu.sections) }, revision, name: menu.name };
        }
        const list = kind === "pages" ? "pages" : "statusPages";
        return { document: { schemaVersion: 1, [list]: [structuredClone(lib[kind][key]!.item)] }, revision, ...(kind === "pages" ? { name: String((lib.pages[key]!.item as JsonObject).name ?? "") } : {}) };
      }
      const document = msg.document as JsonObject;
      if (msg.base_revision !== revision) {
        throw { code: "conflict", message: `stored revision is ${revision}, save was based on ${msg.base_revision as number}` };
      }
      if (kind === "menus") {
        const menu = lib.menus[key]!;
        const keys = menu.kind === "entity" ? ["entityRadial"] : ["quickAction", "pageSwitcher"];
        const sections = Object.fromEntries(keys.map((k) => [k, structuredClone(document[k])]));
        if (JSON.stringify(sections) === JSON.stringify(menu.sections)) return { revision };
        menu.sections = sections as JsonObject;
      } else {
        const pages = document[kind === "pages" ? "pages" : "statusPages"];
        if (!Array.isArray(pages) || pages.length !== 1 || up(String((pages[0] as JsonObject).id)) !== up(lib[kind][key]!.page_id ?? key)) {
          throw { code: "invalid", message: "the document must hold this item alone" };
        }
        const { isHidden: _hidden, ...item } = structuredClone(pages[0] as JsonObject);
        const id = lib[kind][key]!.page_id ?? key;
        if (JSON.stringify({ ...item, id }) === JSON.stringify(lib[kind][key]!.item)) return { revision };
        lib[kind][key]!.item = { ...item, id };
      }
      itemRevisions.set(`${kind}/${up(key)}`, revision + 1);
      // Every device that picks it is written again, as Home Assistant does.
      for (const o of Object.keys(lib.picks)) materialise(o);
      return { revision: revision + 1 };
    }
    if (type === "wrist_assistant/library/pick") {
      const owner = msg.owner_id as string;
      const kind = msg.kind as "pages" | "status_pages" | "menus";
      const id = msg.item_id as string;
      if ("id" in msg) throw { code: "invalid_format", message: "extra keys not allowed @ data['id']" };
      if (kind === "menus" && lib.picks[owner]?.menus === undefined) {
        // A first menus record: with nobody with menus on the menu, Home
        // Assistant starts the device from `start`, and its other menu
        // becomes a new one of its own; with no `start` it refuses.
        const used = (lib.menus[id]?.owners ?? []).some((o) => lib.picks[o]?.menus !== undefined && o !== owner);
        if (!used) {
          const start = msg.start as JsonObject | undefined;
          if (start === undefined) throw { code: "no_record", message: "no device uses this menu" };
          const other: MenuUnit = msg.unit === "entity" ? "anywhere" : "entity";
          const keys = other === "entity" ? ["entityRadial"] : ["quickAction", "pageSwitcher"];
          const fresh = `FFFF0000-0000-4000-8000-${String(n).padStart(6, "0")}${String(Object.keys(lib.menus).length).padStart(6, "0")}`;
          lib.menus[fresh] = { name: `${owner}'s menu`, kind: other, sections: Object.fromEntries(keys.map((k) => [k, structuredClone(start[k])])), owners: [owner] };
          (lib.picks[owner] ??= {}).menus = { [other]: fresh };
        }
      }
      const picks = (lib.picks[owner] ??= {});
      if (kind === "menus") {
        const unit = msg.unit as MenuUnit;
        const old = picks.menus?.[unit];
        if (old !== undefined) lib.menus[old]!.owners = lib.menus[old]!.owners.filter((o) => o !== owner);
        lib.menus[id]!.owners = sortOwners([...lib.menus[id]!.owners, owner]);
        picks.menus = { ...picks.menus, [unit]: id };
        for (const o of Object.keys(lib.picks)) materialise(o);
        return { revisions: { [owner]: { menus: held.get(`${owner}/menus`)!.revision } } };
      }
      const entry = Object.entries(lib[kind]).find(([k]) => up(k) === up(id));
      if (entry === undefined) throw { code: "not_found", message: "no such item" };
      const list = (picks[kind] ??= []) as { id: string; isHidden?: boolean }[];
      if (msg.on === true) {
        entry[1].owners = sortOwners([...entry[1].owners, owner]);
        if (!list.some((p) => up(p.id) === up(id))) list.push({ id: entry[0] });
      } else {
        entry[1].owners = entry[1].owners.filter((o) => o !== owner);
        picks[kind] = list.filter((p) => up(p.id) !== up(id)) as never;
      }
      for (const o of Object.keys(lib.picks)) materialise(o);
      return { revisions: {} };
    }
    if (type === "wrist_assistant/library/menus/copy") {
      const owner = msg.owner_id as string;
      const unit = msg.unit as MenuUnit;
      const from = lib.picks[owner]?.menus?.[unit];
      if (from === undefined) throw { code: "not_found", message: "no menu" };
      const id = `DDDD0000-0000-4000-8000-${String(n).padStart(6, "0")}${String(Object.keys(lib.menus).length).padStart(6, "0")}`;
      lib.menus[from]!.owners = lib.menus[from]!.owners.filter((o) => o !== owner);
      lib.menus[id] = { name: (msg.name as string).trim(), kind: unit, sections: structuredClone(lib.menus[from]!.sections), owners: [owner] };
      lib.picks[owner]!.menus = { ...lib.picks[owner]!.menus, [unit]: id };
      for (const o of Object.keys(lib.picks)) materialise(o);
      return { id, revisions: { [owner]: { menus: held.get(`${owner}/menus`)!.revision } } };
    }
    if (type === "wrist_assistant/ready_page/choices") {
      return { rooms: [], speakers: [
        { entity_id: "media_player.den", name: "Den", on: true },
        { entity_id: "media_player.kitchen", name: "Kitchen", on: false },
      ], pages: [
        { kind: "car", name: "Car", icon: "car.fill", line: "Before you go out.", ready: false, why: "No car yet" },
        { kind: "tv", name: "TV", icon: "tv.fill", line: "Everything for the sofa.", ready: true, ask: { what: "tv", words: "Which TV", send: "entity_ids",
          options: [{ id: "media_player.den", name: "Den TV" }, { id: "media_player.bedroom", name: "Bedroom TV" }] } },
        { kind: "energy", name: "Energy", icon: "bolt.fill", line: "What the house uses now.", ready: true },
      ] };
    }
    if (type === "wrist_assistant/ready_page/build") {
      // One small tile per thing; the real layout is `ready_page.py`'s.
      const things = (msg.entity_ids as string[] | undefined) ?? ["live.energy"];
      if (things.length === 0) throw { code: "empty", message: "Pick at least one speaker" };
      const items = things.map((entityId, at) => ({ id: `r${at}`, entityId, customLabel: `Thing ${at}`, gridCol: at * 4, gridRow: 0, colSpan: 4, rowSpan: 2 }));
      return { page: { ...newWatchPage(msg.page_id as string, msg.name as string), items } };
    }
    if (type === "wrist_assistant/library/item/create") {
      // Administrators only, as Home Assistant's `require_admin`.
      if (!admin) throw { code: "unauthorized", message: "Unauthorized" };
      const kind = msg.kind as "pages" | "status_pages";
      if (kind !== "pages" && kind !== "status_pages") throw { code: "invalid", message: "kind must be pages or status_pages" };
      const document = msg.document as JsonObject;
      const pages = document[kind === "pages" ? "pages" : "statusPages"];
      const page = Array.isArray(pages) && pages.length === 1 ? (pages[0] as JsonObject) : undefined;
      const id = typeof page?.id === "string" ? page.id : "";
      if (page === undefined || id === "" || itemKeyOf(kind, id) !== undefined) throw { code: "invalid", message: "the document must hold one new page" };
      lib[kind][id] = { item: structuredClone(page), owners: [], ...(msg.device_kind === undefined ? {} : { device_kind: msg.device_kind as DeviceKind, page_id: id }) };
      return { id, revision: 1 };
    }
    if (type === "wrist_assistant/library/copy_to_kind") {
      // The tiles go as they are; the real rules are `library.py`'s.
      const key = itemKeyOf("pages", msg.item_id as string);
      if (key === undefined) throw { code: "not_found", message: "no such item" };
      const kind = msg.device_kind as DeviceKind;
      const from = lib.pages[key]!;
      if (from.device_kind === kind) throw { code: "wrong_kind", message: "the page is for that kind already" };
      const id = `C0DE0000-0000-4000-8000-${String(n).padStart(6, "0")}${String(Object.keys(lib.pages).length).padStart(6, "0")}`;
      const tiles = ((from.item as JsonObject).items ?? []) as JsonObject[];
      const out = (t: JsonObject) => kind === "watch" && String(t.entityId).startsWith("map.");
      const owners = sortOwners((msg.owner_ids as string[] | undefined) ?? []);
      lib.pages[id] = {
        item: { ...structuredClone(from.item), id, items: structuredClone(tiles.filter((t) => !out(t))), ...(typeof msg.name === "string" ? { name: msg.name } : {}) },
        owners, device_kind: kind, page_id: id,
      };
      for (const o of owners) ((lib.picks[o] ??= {}).pages ??= []).push({ id });
      for (const o of Object.keys(lib.picks)) materialise(o);
      return { id, page_id: id, revision: 1, left_out: tiles.filter(out).map(() => ({ name: "Map", reason: "The watch cannot show this tile" })) };
    }
    if (type === "wrist_assistant/library/menus/create") {
      // A menu on no device is an administrator's. A person's own device may
      // make its first, which the fake only lists as owned.
      const owner = msg.owner_id as string | undefined;
      if (!admin && owner === undefined) throw { code: "unauthorized", message: "Unauthorized" };
      const unit = msg.unit as MenuUnit;
      const name = (msg.name as string).trim();
      const sections = msg.sections as JsonObject;
      const keys = unit === "entity" ? ["entityRadial"] : unit === "anywhere" ? ["pageSwitcher", "quickAction"] : undefined;
      if (keys === undefined || name === "" || Object.keys(sections).sort().join() !== keys.join()) throw { code: "invalid", message: "invalid menu" };
      const id = `EEEE0000-0000-4000-8000-${String(n).padStart(6, "0")}${String(Object.keys(lib.menus).length).padStart(6, "0")}`;
      lib.menus[id] = { name, kind: unit, sections: structuredClone(sections), owners: owner === undefined ? [] : [owner] };
      return { id, revisions: owner === undefined ? {} : { [owner]: { menus: 1 } } };
    }
    if (type === "wrist_assistant/library/menus/delete" || (type === "wrist_assistant/library/delete" && msg.kind === "menus")) {
      const id = msg.item_id as string;
      if ((lib.menus[id]?.owners.length ?? 0) > 0) throw { code: "in_use", message: "in use" };
      delete lib.menus[id];
      return { revisions: {}, link_failures: [] };
    }
    if (type === "wrist_assistant/library/delete") {
      const kind = msg.kind as "pages" | "status_pages";
      const id = msg.item_id as string;
      const key = Object.keys(lib[kind]).find((k) => up(k) === up(id));
      if (key === undefined) throw { code: "not_found", message: "no such item" };
      delete lib[kind][key];
      for (const picks of Object.values(lib.picks)) {
        const list = picks[kind] as { id: string }[] | undefined;
        if (list !== undefined) picks[kind] = list.filter((p) => up(p.id) !== up(id)) as never;
      }
      for (const o of Object.keys(lib.picks)) materialise(o);
      return { revisions: {}, link_failures: [] };
    }
    if (type === "wrist_assistant/watch_config/get") {
      const r = held.get(`${msg.owner_watch_id as string}/${msg.kind as string}`) ?? { revision: 0, document: null };
      return { kind: msg.kind, revision: r.revision, document: r.document, multiple_pages: "multiple_pages" in r ? r.multiple_pages : null };
    }
    if (type === "wrist_assistant/watch_config/save") {
      const at = `${msg.owner_watch_id as string}/${msg.kind as string}`;
      const now = held.get(at);
      if (msg.base_revision !== (now?.revision ?? 0)) throw { code: "conflict", message: "conflict" };
      held.set(at, { ...now, revision: (now?.revision ?? 0) + 1, document: msg.document as JsonObject });
      // The order saved is the device's order in the library too.
      const list = msg.kind === "pages" ? lib.picks[msg.owner_watch_id as string]?.pages : undefined;
      const order = ((msg.document as { pages?: { id: string }[] }).pages ?? []).map((p) => up(p.id));
      const placeOf = (id: string) => order.indexOf(up(lib.pages[itemKeyOf("pages", id) ?? id]?.page_id ?? id));
      list?.sort((a, b) => placeOf(a.id) - placeOf(b.id));
      return { revision: (now?.revision ?? 0) + 1 };
    }
    if (type === "wrist_assistant/library/fork_page") {
      // Make a copy: the copy takes the page's place on each device named,
      // and one line says what on each now opens it.
      const key = itemKeyOf("pages", msg.item_id as string);
      if (key === undefined) throw { code: "not_found", message: "no such item" };
      const owners = msg.owner_ids as string[];
      if (!Array.isArray(owners) || owners.length === 0) throw { code: "invalid", message: "name at least one device for the copy" };
      const id = `FACE0000-0000-4000-8000-${String(n).padStart(6, "0")}${String(Object.keys(lib.pages).length).padStart(6, "0")}`;
      const from = lib.pages[key]!;
      lib.pages[id] = { item: { ...structuredClone(from.item), id, ...(typeof msg.name === "string" ? { name: msg.name } : {}) }, owners: sortOwners(owners) };
      from.owners = from.owners.filter((o) => !owners.includes(o));
      for (const owner of owners) {
        const list = lib.picks[owner]?.pages ?? [];
        for (const p of list) if (p.page === undefined && up(p.id) === up(key)) p.id = id;
      }
      for (const o of Object.keys(lib.picks)) materialise(o);
      return { item_id: id, rewritten: owners.map((o) => ({ owner_id: o, what: "menu slot Up in Anywhere menu" })), kept: [], revisions: {}, link_failures: [] };
    }
    if (type === "wrist_assistant/complications/list") return { records: complications.get(msg.owner_watch_id as string) ?? [] };
    if (type === "wrist_assistant/complications/save") {
      const list = complications.get(msg.owner_watch_id as string) ?? [];
      const doc = msg.document as JsonObject;
      const at = list.findIndex((r) => r.id === doc.id);
      if (at >= 0) list[at] = { ...list[at]!, revision: list[at]!.revision + 1, document: doc };
      return { revision: 1 };
    }
    throw { code: "unknown_command", message: type };
  };

  const hass = {
    states: {},
    user: { is_admin: admin },
    connection: {
      n,
      sendMessagePromise: (msg: Msg) => {
        sent.push(msg);
        try {
          return Promise.resolve(reply(msg));
        } catch (err) {
          return Promise.reject(err);
        }
      },
      subscribeMessage: () => Promise.resolve(() => Promise.resolve()),
    },
  } as unknown as HassLike;

  return { hass, lib, held, complications, sent, refuse, materialise, PAGE1 };
}

/** Let every promise in flight settle. */
export async function settle(times = 6): Promise<void> {
  for (let i = 0; i < times; i++) await new Promise((r) => setTimeout(r, 0));
}

/** One of the tab elements, stood up without a page: its library hooked to
 * the fake home, its private parts reachable by name. */
export function standUp(tag: "wa-all-pages" | "wa-all-menus", home: ReturnType<typeof fakeHome>, props: Record<string, unknown> = {}) {
  const Ctor = customElements.get(tag) as unknown as new () => Record<string, unknown>;
  const el = new Ctor();
  el.hass = home.hass;
  el.owners = OWNERS;
  el.phones = true;
  el.ownersReady = true;
  el.renderRoot = { querySelector: () => null };
  Object.assign(el, props);
  const call = <T>(name: string, ...args: unknown[]): T => (el[name] as (...a: unknown[]) => T).apply(el, args);
  const lib = el.lib as { hostConnected(): void; store?: { refresh(): Promise<void> } };
  lib.hostConnected();
  return {
    el,
    call,
    lib,
    whole: () => flat(call("render")),
    ready: async () => {
      await lib.store?.refresh();
      await settle();
    },
  };
}
