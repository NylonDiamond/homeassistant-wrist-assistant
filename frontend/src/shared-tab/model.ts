// What the Shared tab's rows say: one short line of facts for each thing the
// whole home keeps, worked out from what Home Assistant answers, with no
// drawing in it so a test can read it.

import type { CameraFraming, HttpActionsRecord, OwnerSummary } from "../ha-api.js";
import { ASLEEP_AFTER_DAYS, seenDays } from "../sync-pill.js";
import { HTTP_ACTIONS_LIMIT_BYTES, httpActionsSize } from "../watch-http-actions/model.js";
import { settingsWatches } from "../watch-settings.js";

/** "812 bytes", "2.4 KB". */
function kb(bytes: number): string {
  return bytes < 1000 ? `${bytes} bytes` : `${Number((bytes / 1000).toFixed(1))} KB`;
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** One action as its open row lists it. `method` and `url` are absent in
 * the list a person who is not an administrator is told. */
export interface HttpCardRow {
  method?: string;
  name: string;
  /** Its address without the scheme ("192.168.1.5/api/status"), or "" when
   * it has none yet. */
  url?: string;
}

/** Whether every awake watch has collected the library. */
export interface HttpCardSync {
  synced: boolean;
  /** "Synced", "2 waiting". */
  text: string;
}

/** The HTTP actions row. */
export interface HttpCardFacts {
  /** "5 actions · 2.4 KB of 262 KB". */
  words: string;
  /** Absent for the public list, which says nothing of who has it. */
  sync?: HttpCardSync;
  /** The actions listed when the row is open. */
  rows: HttpCardRow[];
  /** The actions past `rows`, which only the screen lists. */
  more: number;
  /** False for the public list: a person who is not an administrator can
   * read the actions, not add one. */
  canEdit: boolean;
}

/** How many actions the open row lists. */
export const HTTP_CARD_ROWS = 8;

/** The row's facts. An administrator's answer holds the whole library, and
 * says its size and whether every awake device has collected it; anyone
 * else's holds only the public list. */
export function httpCardFacts(record: HttpActionsRecord | undefined, owners: readonly OwnerSummary[]): HttpCardFacts {
  const publicOnly = record !== undefined && !isObject(record.document) && isObject(record.public);
  if (record === undefined || record.revision <= 0) return { words: "No actions yet", rows: [], more: 0, canEdit: !publicOnly };
  const full = isObject(record.document) ? record.document : undefined;
  const source = full ?? (isObject(record.public) ? record.public : undefined);
  const list = Array.isArray(source?.actions) ? source.actions.filter(isObject) : [];
  const rows = list.slice(0, HTTP_CARD_ROWS).map((a): HttpCardRow => {
    const name = typeof a.name === "string" && a.name.trim() !== "" ? a.name.trim() : "Unnamed action";
    if (full === undefined) return { name };
    const url = typeof a.url === "string" ? a.url.trim().replace(/^https?:\/\//i, "") : "";
    return { name, method: (typeof a.method === "string" ? a.method : "POST").trim().toUpperCase(), url };
  });
  const parts = [plural(list.length, "action")];
  let sync: HttpCardSync | undefined;
  if (full !== undefined) {
    parts.push(`${kb(httpActionsSize(full))} of ${Math.round(HTTP_ACTIONS_LIMIT_BYTES / 1000)} KB`);
    const waiting = watchesAwake(owners).filter((o) => (record.delivered?.[o.owner_watch_id] ?? 0) < record.revision).length;
    sync = waiting === 0 ? { synced: true, text: "Synced" } : { synced: false, text: `${waiting} waiting` };
  }
  return { words: parts.join(" · "), sync, rows, more: list.length - rows.length, canEdit: full !== undefined };
}

/** The devices that count for "Synced": the watches the HTTP actions screen
 * reports the pulls of (`settingsWatches`, as `httpActionsDelivery` reads
 * them), less any asleep (`ASLEEP_AFTER_DAYS`). */
function watchesAwake(owners: readonly OwnerSummary[]): OwnerSummary[] {
  return settingsWatches(owners).filter((o) => {
    if (o.polling === true) return true;
    const days = seenDays(typeof o.last_seen_seconds === "number" ? o.last_seen_seconds : undefined);
    return days === undefined || days < ASLEEP_AFTER_DAYS;
  });
}

/** The Camera framing row. */
export interface CameraCardFacts {
  /** "2 of 13 cameras framed · how each picture is cut in alerts". */
  words: string;
  /** The framed ones, shown small at the row's end. */
  thumbs: { entityId: string; name: string }[];
}

/** How many pictures its row shows. */
export const CAMERA_CARD_THUMBS = 3;

export function cameraCardFacts(cameras: readonly CameraFraming[] | undefined): CameraCardFacts {
  if (cameras === undefined || cameras.length === 0) return { words: "No cameras in Home Assistant yet", thumbs: [] };
  const framed = cameras.filter((c) => c.viewport !== null);
  const thumbs = framed.slice(0, CAMERA_CARD_THUMBS).map((c) => ({ entityId: c.entity_id, name: c.name }));
  return { words: `${framed.length} of ${plural(cameras.length, "camera")} framed · how each picture is cut in alerts`, thumbs };
}
