// The windows, doors, locks and garages of a home, each once, how they stand,
// and the words for all of them. The app has the same rules and the same words
// (LiveHouseLook.swift and LiveWaxSeal.swift). See doors.ts.

import type { LiveEntity } from "../../live-tiles.js";
import { changedAt, sentence } from "../art.js";
import { type LiveDraw, isGone } from "../kit.js";
import { doorOf } from "../lock.js";
import { shadeOf } from "../room.js";
import { clockWords } from "../words.js";

/** Only `shut` is sure to be fine. */
export type Stand = "shut" | "open" | "unlocked" | "jammed" | "unknown";
export interface Thing {
  kind: "window" | "shade" | "door" | "garage" | "lock";
  stand: Stand;
  name: string;
  /** The part of its name that tells it from the others. */
  short: string;
  /** Percent a shade is open; undefined when nobody knows. */
  v?: number | undefined;
  entity?: LiveEntity | undefined;
  /** The sensor on the same door: the two count once. */
  sensor?: LiveEntity | undefined;
  /** On its way to shut or locked. */
  closing?: boolean;
}
export interface House {
  /** Windows first, in the order of the role, then locks, garages and doors. */
  things: Thing[];
  /** A lock or a garage was left out because it is in no room. It may stand
   * open, so the words never say that all is locked. */
  others: boolean;
}

const DROP: ReadonlySet<string> = new Set(["door", "window", "sensor", "contact", "opening", "lock"]);
const bare = (name: string): string => {
  const words = name.split(/\s+/).filter((word) => word !== "");
  while (words.length > 1 && DROP.has(words.at(-1)!.toLowerCase())) words.pop();
  return words.join(" ");
};
/** "Kitchen" of "Kitchen window". Two that would read the same keep their whole
 * names. */
export function shortNames(names: readonly string[]): string[] {
  const short = names.map(bare);
  return short.map((one, i) => (one === "" || short.filter((other) => other === one).length > 1 ? names[i]! : one));
}

/** A thing of the mock's house. */
export const sampleThing = (kind: Thing["kind"], name: string, stand: Stand = "shut", v?: number): Thing => ({ kind, name, short: bare(name), stand, v });

const ANY_DOOR: ReadonlySet<string> = new Set(["door", "lock", "smart", "deadbolt", "bolt", "the", "sensor", "contact", "opening", "gate", "garage"]);
/** Which door it is by its name: "front" of "Front Door Lock". */
const distinct = (name: string): string => (name.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !ANY_DOOR.has(word)).join(" ");

export function houseOf(t: LiveDraw): House {
  const full = (one: LiveEntity): string => (typeof one.attributes?.friendly_name === "string" && one.attributes.friendly_name.trim() !== "" ? one.attributes.friendly_name.trim() : sentence((one.entity_id.split(".")[1] ?? one.entity_id).replace(/_/g, " ")));
  const kindOf = (one: LiveEntity): string => String(one.attributes?.device_class ?? "");
  const others = ["locks", "doors", "windows"].some(t.leftOut);
  const seen = new Set<string>();
  const fresh = (one: LiveEntity): boolean => !seen.has(one.entity_id) && seen.add(one.entity_id) !== undefined;
  const things: Thing[] = [];
  const add = (thing: Omit<Thing, "name" | "short"> & { entity: LiveEntity }) => things.push({ ...thing, name: full(thing.entity), short: "" });

  for (const one of t.role("windows").filter(fresh)) {
    if (one.entity_id.startsWith("cover.") && kindOf(one) !== "window") {
      const s = shadeOf(one);
      add({ kind: "shade", stand: "unknown", v: s.gone ? undefined : s.v, entity: one });
    } else add({ kind: "window", stand: isGone(one) ? "unknown" : one.entity_id.startsWith("cover.") ? (one.state === "closed" ? "shut" : "open") : one.state === "on" ? "open" : "shut", entity: one });
  }
  const doors = t.role("doors");
  const sensors = doors.filter((one) => one.entity_id.startsWith("binary_sensor."));
  /** The sensor on the same door: of the same name, else the one garage sensor
   * beside a garage in its room. */
  const sensorOf = (one: LiveEntity, garage: boolean): LiveEntity | undefined => {
    const left = sensors.filter((each) => !seen.has(each.entity_id));
    const name = distinct(full(one));
    const same = name === "" ? undefined : left.find((each) => distinct(full(each)) === name);
    if (same !== undefined || !garage) return same;
    const beside = left.filter((each) => kindOf(each) === "garage_door" && t.roomOf(each) === t.roomOf(one));
    return beside.length === 1 ? beside[0] : undefined;
  };
  const addDoor = (one: LiveEntity, kind: "lock" | "garage" | "door") => {
    const sensor = sensorOf(one, kind === "garage");
    if (sensor !== undefined) seen.add(sensor.entity_id);
    const s = doorOf(one.state, kind === "lock" ? "lock" : "garage", false);
    const closing = one.state === "locking" || one.state === "closing";
    const stand: Stand = sensor?.state === "on" ? "open" : s.gone ? "unknown" : s.words === "Jammed" ? "jammed" : s.open || closing ? (kind === "lock" ? "unlocked" : "open") : sensor !== undefined && isGone(sensor) ? "unknown" : "shut";
    add({ kind, stand, entity: one, sensor, closing });
  };
  for (const one of t.role("locks")) if (one.entity_id.startsWith("lock.") && fresh(one)) addDoor(one, "lock");
  for (const one of doors) if (one.entity_id.startsWith("cover.") && fresh(one)) addDoor(one, kindOf(one) === "garage" ? "garage" : "door");
  for (const one of sensors.filter(fresh)) add({ kind: kindOf(one) === "garage_door" ? "garage" : "door", stand: isGone(one) ? "unknown" : one.state === "on" ? "open" : "shut", entity: one });
  const short = shortNames(things.map((one) => one.name));
  return { things: things.map((one, i) => ({ ...one, short: short[i]! })), others };
}

/** The door of a picture: by its name, else the first lock, else a door sensor
 * whose name says front. */
export function frontOf(things: readonly Thing[]): Thing | undefined {
  const isFront = (one: Thing) => /\b(front|entrance|entry|main)\b/i.test(one.name);
  const locks = things.filter((one) => one.kind === "lock");
  return locks.find(isFront) ?? locks[0] ?? things.find((one) => one.kind === "door" && isFront(one));
}

// ── what is known of all of them ─────────────────────────────────────────

/** A shade is no way into the house: it does not count. */
const counted = (house: House): Thing[] => house.things.filter((one) => one.kind !== "shade");
export const those = (house: House, stand: Stand): Thing[] => counted(house).filter((one) => one.stand === stand);
export const isWhole = (house: House): boolean => counted(house).length > 0 && counted(house).every((one) => one.stand === "shut");
/** What is not as it should be, the open ones first. */
export const brokenOf = (house: House): Thing[] => [...those(house, "open"), ...those(house, "unlocked"), ...those(house, "jammed"), ...those(house, "unknown")];
const hasLock = (house: House): boolean => house.things.some((one) => one.kind === "lock");

/** From the longest words to the shortest. "All shut and locked" only when every
 * one is known and there is a lock. */
export function titleOf(house: House): string[] {
  const all = counted(house).length;
  const [open, unlocked, jammed, unknown] = (["open", "unlocked", "jammed", "unknown"] as const).map((stand) => those(house, stand).length) as [number, number, number, number];
  if (all === 0) return ["No windows or doors", "Nothing here"];
  if (unknown === all) return ["Not known"];
  const wrong = [...(unlocked > 0 ? [`${unlocked} unlocked`] : []), ...(jammed > 0 ? [`${jammed} jammed`] : []), ...(unknown > 0 ? [`${unknown} not known`] : [])];
  const rest = wrong.join(", ");
  if (open > 0) return rest === "" ? [`${open} open`] : [`${open} open, ${rest}`, `${open} open, ${wrong[0]}`, `${open} open`];
  if (wrong.length === 0) return hasLock(house) && !house.others ? ["All shut and locked", "All locked"] : ["All shut"];
  return [`All shut, ${rest}`, rest, wrong[0]!];
}

/** "Kitchen, Garage and 2 more": whole names, as many as have room. */
export function namesIn(names: readonly string[], room: number): string {
  if (names.length < 2) return names[0] ?? "";
  const all = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  if (all.length <= room) return all;
  for (let shown = names.length - 1; shown > 1; shown--) {
    const some = `${names.slice(0, shown).join(", ")} and ${names.length - shown} more`;
    if (some.length <= room) return some;
  }
  return `${names[0]} and ${names.length - 1} more`;
}

/** The names under the title: what is open, else what is not locked, else what
 * does not answer. Undefined when all is well. */
export function lineOf(house: House, room: number): string | undefined {
  const open = those(house, "open");
  if (open.length > 0) return namesIn(open.map((one) => one.short), room);
  for (const [stand, one, many] of [["unlocked", "is unlocked", "are unlocked"], ["jammed", "is jammed", "are jammed"], ["unknown", "is not known", "are not known"]] as const) {
    const found = those(house, stand);
    if (found.length > 0) return found.length === 1 ? `${found[0]!.name} ${one}` : `${namesIn(found.map((each) => each.short), room)} ${many}`;
  }
  return undefined;
}

// ── the words on the seal ────────────────────────────────────────────────

/** From the longest to the shortest. */
export function sealWords(house: House, now = new Date()): string[] {
  const all = counted(house);
  if (all.length === 0) return ["No doors here", "No doors"];
  const locks = hasLock(house);
  if (isWhole(house)) {
    // With a lock left out nobody says that all is locked.
    const word = locks && !house.others ? "Sealed" : "Shut";
    // The last of them to be shut or locked.
    const at = Math.max(...all.flatMap((one) => [one.entity, one.sensor]).map((one) => changedAt(one)?.getTime() ?? -Infinity));
    const when = new Date(at);
    const days = Number.isFinite(at) ? Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86_400_000) : 99;
    if (days > 6) return [word];
    if (days <= 0) return [`${word} at ${clockWords(when)}`, word];
    const day = days === 1 ? "yesterday" : when.toLocaleDateString(undefined, { weekday: "long" });
    return [`${word} ${day} at ${clockWords(when)}`, `${word} ${day}`, word];
  }
  const ones = brokenOf(house);
  if (ones.every((one) => one.closing === true)) return [ones.some((one) => one.kind === "lock") ? "Locking" : "Closing"];
  const count = ones.length;
  const first = ones[0]!;
  if (count === 1) return [first.stand === "open" ? `${first.short} is open` : first.stand === "jammed" ? `${first.short} jammed` : first.stand === "unlocked" ? `${first.short} unlocked` : first.entity?.state === "unknown" ? `${first.short} not known` : `${first.short}: no answer`];
  if (ones.every((one) => one.stand === "open")) return [`${count} doors open`, `${count} open`];
  if (ones.every((one) => one.stand === "unknown")) return [`${count} doors not known`, `${count} not known`];
  return locks ? [`${count} doors not locked`, `${count} not locked`] : [`${count} doors not shut`, `${count} not shut`];
}
