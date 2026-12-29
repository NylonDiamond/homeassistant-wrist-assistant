// What a live tile's option can be picked from when Home Assistant has to be
// asked: what a player can start (`media_picks`), what a script asks for
// (`script_fields_get`), who is in the family book and which folders hold
// pictures. Asked once for the whole panel and kept a while, and
// only while such an option is open. An integration without an ask fails it, and
// the option then has the player's own list. Without any drawing.

import type { HassLike } from "../ha-api.js";
import { type LiveBookKey, type LiveEntity, type LiveFace, type LiveOption, liveIsLook } from "./live-tiles.js";
import { tileKind } from "./model.js";

type Connection = HassLike["connection"];

/** One thing to tick: what is stored, its name, and its kind of thing. */
export interface LivePick {
  value: string;
  name: string;
  /** "radio", "app", as `media_picks` says it. */
  kind?: string;
  /** How many pictures a folder has. */
  count?: number;
}

/** Where the list comes from. `asking`: nothing has come yet. */
export interface LivePicks {
  picks: readonly LivePick[];
  asking: boolean;
}

interface Held { picks: LivePick[] | undefined; at: number; asking: boolean; listeners: Set<() => void> }

const GOOD_FOR = 60_000;
const held = new WeakMap<object, Map<string, Held>>();

const rows = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((one): one is Record<string, unknown> => typeof one === "object" && one !== null) : []);
const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** The picks of an answer, each once by what is stored. */
function picksOf(type: string, answer: Record<string, unknown>): LivePick[] {
  // A pick is stored by its name, which a person reads and which stays when
  // the player's own ids change. A script's field goes by its key.
  if (type === FOLDERS) return rows(answer.folders).map((one) => ({ value: text(one.id), name: text(one.name) || "Pictures", ...(typeof one.count === "number" ? { count: one.count } : {}) })).filter((one) => one.value !== "");
  const book = Object.values(BOOK).find((one) => one.type === type);
  const found: LivePick[] = book !== undefined ? rows(answer[book.list]).map((one) => ({ value: text(one.id), name: text(one.name) || text(one.id) }))
    : type === SCRIPT
    ? rows(answer.fields).filter((field) => rows(field.choices).length > 0).map((field) => ({ value: text(field.key), name: text(field.name) || text(field.key) }))
    : rows(answer.picks).map((pick) => ({ value: text(pick.name), name: text(pick.name), kind: text(pick.kind) }));
  return found.filter((pick, i) => pick.value !== "" && found.findIndex((other) => other.value === pick.value) === i);
}

const PLAYER = "wrist_assistant/media_picks";
const SCRIPT = "wrist_assistant/script_fields_get";
const FOLDERS = "wrist_assistant/frame_folders";
/** The page of the family book each list is on. */
const BOOK: Readonly<Record<LiveBookKey, { type: string; list: string; more?: Record<string, unknown> }>> = {
  kid: { type: "wrist_assistant/chores_get", list: "kids" },
  baby: { type: "wrist_assistant/baby_get", list: "babies", more: { hours: 1 } },
  who: { type: "wrist_assistant/medicines_get", list: "people" },
};

/** The answer that is here, and asks for it when there is none or it is old.
 * `done` is told once when it came. Undefined picks: the ask failed. */
function ask(connection: Connection, type: string, more: Record<string, unknown>, done: () => void, now: number): Held {
  let store = held.get(connection);
  if (store === undefined) held.set(connection, (store = new Map()));
  const key = `${type} ${JSON.stringify(more)}`;
  let one = store.get(key);
  if (one === undefined) store.set(key, (one = { picks: undefined, at: 0, asking: false, listeners: new Set() }));
  const mine = one;
  if (!mine.asking && (mine.at === 0 || now - mine.at > GOOD_FOR)) {
    mine.asking = true;
    mine.at = now;
    connection.sendMessagePromise<Record<string, unknown>>({ type, ...more }).then(
      (answer) => { mine.picks = picksOf(type, answer ?? {}); },
      () => { mine.picks = undefined; },
    ).finally(() => {
      mine.asking = false;
      const waiting = [...mine.listeners];
      mine.listeners.clear();
      for (const tell of waiting) tell();
    });
  }
  if (mine.asking) mine.listeners.add(done);
  return mine;
}

const listOf = (entity: LiveEntity, key: string): LivePick[] => {
  const list = entity.attributes?.[key];
  // Two favorites may have one name, and only the first can be picked by it.
  return [...new Set((Array.isArray(list) ? list : []).filter((one): one is string => typeof one === "string" && one !== ""))].map((one) => ({ value: one, name: one }));
};

/** What an option of kind `sources` is picked from. The two older looks (the
 * inputs and the apps of a TV) read the TV's own list, as the tile does. */
export function livePicksFor(host: { hass: HassLike; requestUpdate(): void }, face: LiveFace, option: LiveOption, entity: LiveEntity, now = Date.now()): LivePicks {
  const kind = tileKind(entity.entity_id);
  if (kind === "select" || kind === "input_select") return { picks: listOf(entity, "options"), asking: false };
  const own = listOf(entity, "source_list");
  const type = kind === "script" ? SCRIPT : kind === "media_player" && liveIsLook(face) ? PLAYER : undefined;
  if (type === undefined || typeof host.hass.connection?.sendMessagePromise !== "function") return { picks: own, asking: false };
  const answer = ask(host.hass.connection, type, { entity_id: entity.entity_id }, () => host.requestUpdate(), now);
  if (answer.picks === undefined) return { picks: own, asking: answer.asking && own.length === 0 };
  // Films are one of the look's own lists: only what it starts by name here.
  const picks = option.key === "apps" ? answer.picks.filter((pick) => pick.kind === "app" || pick.kind === "input" || pick.kind === "channel") : answer.picks;
  return { picks: picks.length > 0 || type === SCRIPT ? picks : own, asking: false };
}

/** The folders of pictures an option of kind `folder` is picked from.
 * Undefined picks: Home Assistant does not say. */
export function liveFolderPicks(host: { hass: HassLike; requestUpdate(): void }, now = Date.now()): { picks: readonly LivePick[] | undefined; asking: boolean } {
  if (typeof host.hass.connection?.sendMessagePromise !== "function") return { picks: undefined, asking: false };
  const answer = ask(host.hass.connection, FOLDERS, {}, () => host.requestUpdate(), now);
  return { picks: answer.picks, asking: answer.asking && answer.picks === undefined };
}

/** Who an option of kind `book` is picked from, as the family book has them.
 * Undefined picks: the book cannot be read. */
export function liveBookPicks(host: { hass: HassLike; requestUpdate(): void }, key: LiveBookKey, now = Date.now()): { picks: readonly LivePick[] | undefined; asking: boolean } {
  if (typeof host.hass.connection?.sendMessagePromise !== "function") return { picks: undefined, asking: false };
  const answer = ask(host.hass.connection, BOOK[key].type, BOOK[key].more ?? {}, () => host.requestUpdate(), now);
  return { picks: answer.picks, asking: answer.asking && answer.picks === undefined };
}
