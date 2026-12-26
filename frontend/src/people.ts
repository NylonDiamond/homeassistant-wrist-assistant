// A household read as people rather than as a pile of devices.
//
// The store knows only owners: four ids, each with a name the device reported.
// A list of them reads "Apple Watch, Apple Watch, iPhone, iPhone" in a home
// with two of each, which is no help at all when the question is which boxes to
// tick. People are what the owner actually has: Jesse with a phone and a watch,
// Chen with a phone and a watch, and a checkbox row that says so.
//
// The join is `paired_iphone_id`: the watch app tells the integration which
// phone provisioned it, and the owners reply passes the id along. Matching on
// `paired_iphone_name` is the fallback for an integration older than that
// field, and only the fallback, because two phones in one home are very often
// called the same thing.
//
// Everything here is pure, so the checkbox row can be read in a test without a
// browser. Plan: app repo docs/complication_one_shape_per_document.md.

import { formWords, platformNounTitle, platformOf } from "./device-platform.js";
import type { HassEntityState, OwnerSummary } from "./ha-api.js";
import { deviceKindOf, isLibraryOwner } from "./version.js";

/** One member of the household, with the devices that are theirs. The phone
 * comes first in `owners`, then the watches paired to it. */
export interface Person {
  /** The phone's owner id, or a lone watch's own. Stable across re-renders and
   * unique in the home, so it keys a checkbox row. */
  key: string;
  /** What to call this person in a list: their watch's name with the words
   * about the watch taken off it, or the phone's name when that leaves
   * nothing. See `personNameFrom`. No "(iPhone)" suffix; the group is a
   * person, and the devices under it say what they are. */
  label: string;
  owners: OwnerSummary[];
  /** The Home Assistant user the group's devices are bound to, when they are
   * (`OwnerSummary.user_id`). */
  userId?: string;
  /** That user's `person` entity's picture, when it has one. */
  picture?: string;
}

/** A Home Assistant `person`, as the panel names a household's people. */
export interface HaPerson {
  entityId: string;
  name: string;
  picture?: string;
}

/** Every `person` entity bound to a Home Assistant user, by that user's id.
 * The name is the entity's friendly name, or its id's tail without one; the
 * picture is its `entity_picture`, which Home Assistant serves without a
 * login. A person bound to no user is left out: no device can name it. */
export function haPeople(states: Readonly<Record<string, HassEntityState>>): Map<string, HaPerson> {
  const out = new Map<string, HaPerson>();
  for (const [entityId, state] of Object.entries(states)) {
    if (!entityId.startsWith("person.")) continue;
    const user = state.attributes.user_id;
    if (typeof user !== "string" || user === "" || out.has(user)) continue;
    const friendly = state.attributes.friendly_name;
    const picture = state.attributes.entity_picture;
    out.set(user, {
      entityId,
      name: typeof friendly === "string" && friendly.trim() !== "" ? friendly.trim() : entityId.slice("person.".length),
      ...(typeof picture === "string" && picture !== "" ? { picture } : {}),
    });
  }
  return out;
}

/** Watches before phones, each block left in the order the server gave it.
 *
 * The same order as the panel's `ownersByKind`, spelled again here rather than
 * imported: panel.ts is the whole editor, and a pure module that the editor
 * imports cannot import it back. The server sorts its reply this way too, so
 * this only has to hold a mixed reply together. */
function byKind(owners: readonly OwnerSummary[]): OwnerSummary[] {
  return [
    ...owners.filter((o) => deviceKindOf(o) !== "iphone"),
    ...owners.filter((o) => deviceKindOf(o) === "iphone"),
  ];
}

function nameOf(owner: OwnerSummary): string {
  return owner.device_name ?? owner.owner_watch_id;
}

/**
 * A person's name, taken out of the name they gave one of their devices.
 *
 * There is no person in the data at all: an owner is an id and the name the
 * device reported, and nothing anywhere says whose device it is. So the name
 * of the group has to be read out of one of the device names, and the watch is
 * the one worth reading. A watch is named by the person who wears it, "Jesse
 * Apple Watch" or "Chen" or "Jesse's Apple Watch"; a phone very often keeps
 * the model it shipped as, and a household headed "iPhone 15 Pro" is a
 * household whose groups are named after nobody.
 *
 * So: the watch's name with the words that are about the watch taken off the
 * end, and what is left is the person. Nothing is left when the watch kept its
 * own default name, and the phone's name is the answer then, which is what
 * this always used to be.
 *
 * It is a reading, not a fact, and it can read a watch named for a room as a
 * person of that name. That is the cost of a household having no people in it.
 */
function personNameFrom(watch: OwnerSummary | undefined, phone: OwnerSummary | undefined): string | undefined {
  if (!watch) return undefined;
  const raw = (watch.device_name ?? "").trim();
  if (raw === "") return undefined;
  // "Jesse's Apple Watch" and "Jesse Apple Watch" and "Jesse Watch" all end in
  // words about the watch; "Chen" ends in none and is already the answer.
  // Other languages put the watch first: "Apple Watch van Roel" is the Dutch
  // default, "Apple Watch de", "di" and "von" the French, Spanish, Italian and
  // German ones, and "Watch Roel" is the same thing shortened. Left in, the
  // person was called "Watch Roel" and the header read as a device.
  const cut = raw
    .replace(/\s*(?:apple\s+)?watch(?:\s+(?:ultra|se))?\s*\d*$/i, "")
    .replace(/^(?:apple\s+)?watch(?:\s+(?:ultra|se))?(?:\s+\d+)?(?:\s+(?:van|von|de|di|du|del|da))?\s+/i, "")
    .replace(/['\u2019]s$/i, "")
    .trim();
  if (cut === "") return undefined;
  // A watch named after the phone it is paired to names nobody either.
  if (phone && cut.toLocaleLowerCase() === nameOf(phone).trim().toLocaleLowerCase()) return undefined;
  return cut;
}

/** The start of a group key that is a Home Assistant user's rather than a
 * phone's or a watch's. */
const USER_KEY = "user:";

/**
 * Which person a watch belongs to, as a group key.
 *
 * A phone heads its own group. A watch joins the phone it names, by id where
 * the integration sends one and by name only where it does not: an old
 * integration sends no id at all, and a watch whose id names a phone this home
 * no longer has is on its own rather than quietly attached to whichever phone
 * happens to share the missing one's name.
 */
function groupKey(owner: OwnerSummary, phones: readonly OwnerSummary[]): string {
  // A device bound to a Home Assistant user is that user's, whatever it is
  // paired with: one person can carry several phones and watches.
  if (owner.user_id) return `${USER_KEY}${owner.user_id}`;
  if (deviceKindOf(owner) === "iphone") return owner.owner_watch_id;
  const pairedId = owner.paired_iphone_id;
  // An unbound watch joins its phone's group, which is that phone's user's
  // when the phone is bound.
  const phoneKey = (p: OwnerSummary) => p.user_id ? `${USER_KEY}${p.user_id}` : p.owner_watch_id;
  if (pairedId !== undefined && pairedId !== null && pairedId !== "") {
    const paired = phones.find((p) => p.owner_watch_id === pairedId);
    return paired ? phoneKey(paired) : owner.owner_watch_id;
  }
  const named = owner.paired_iphone_name;
  if (named) {
    const match = phones.find((p) => p.device_name === named);
    if (match) return phoneKey(match);
  }
  return owner.owner_watch_id;
}

/**
 * The household, in the order a list draws it.
 *
 * A device bound to a Home Assistant user (`user_id`) is grouped with every
 * other device of that user, and the group takes that user's person's name
 * and picture from `persons` (`haPeople`) where there is one. A device bound
 * to nobody is grouped the old way, by the phone it is paired with, and named
 * from its watch's name.
 *
 * Orphans are left out entirely. They belong to nobody by definition (the
 * entry that would have said which phone is the one that went missing) and
 * nothing can be saved to one, so an orphan in a list of devices to tick is a
 * box that cannot be ticked.
 *
 * The Library is left out for the opposite reason. It belongs to nobody
 * because it belongs to the whole home: it is the one place a design can sit
 * that is not somebody's device, so filing it under a person would say the
 * wrong thing about every other person in the house. The panel draws it as its
 * own row beside the people, which is what `libraryOwner` is for.
 *
 * A group takes the position of its first member, which with watches sorted
 * first means a person is listed where their watch is. Inside the group the
 * phone comes first anyway, because that is the order a person reads their own
 * devices in.
 */
export function peopleOf(owners: readonly OwnerSummary[], persons: ReadonlyMap<string, HaPerson> = new Map()): Person[] {
  const real = byKind(owners).filter((o) => !o.is_orphan && !isLibraryOwner(o));
  const phones = real.filter((o) => deviceKindOf(o) === "iphone");
  const groups = new Map<string, OwnerSummary[]>();
  for (const owner of real) {
    const key = groupKey(owner, phones);
    const group = groups.get(key) ?? [];
    group.push(owner);
    groups.set(key, group);
  }
  return [...groups].map(([key, group]) => {
    const phoneList = group.filter((o) => deviceKindOf(o) === "iphone");
    const phone = phoneList[0];
    const watches = group.filter((o) => deviceKindOf(o) !== "iphone");
    const head = phone ?? watches[0]!;
    const userId = key.startsWith(USER_KEY) ? key.slice(USER_KEY.length) : undefined;
    const person = userId === undefined ? undefined : persons.get(userId);
    return {
      key,
      label: person?.name ?? personNameFrom(watches[0], phone) ?? nameOf(head),
      owners: [...phoneList, ...watches],
      ...(userId === undefined ? {} : { userId }),
      ...(person?.picture === undefined ? {} : { picture: person.picture }),
    };
  });
}

/** Whose device this is, or nobody's: an id that is not in the home, an
 * orphan's, or the Library's, all of which `peopleOf` left out. */
export function personOf(people: readonly Person[], ownerId: string): Person | undefined {
  return people.find((p) => p.owners.some((o) => o.owner_watch_id === ownerId));
}

/** The home's Library row, when the integration sends one.
 *
 * Undefined against an integration older than the Library, which is the
 * panel's cue to draw no shelf at all rather than to invent one: the owner
 * only exists if the server knows the reserved id.
 */
export function libraryOwner(owners: readonly OwnerSummary[]): OwnerSummary | undefined {
  return owners.find((o) => isLibraryOwner(o));
}

/**
 * The people these devices belong to, each named once, in the order the list
 * draws them.
 *
 * What a summary line under a ticked checkbox row reads: two devices of one
 * person are that person, not two entries of the same name. An id nobody owns
 * is ignored rather than named as unknown, because the only thing that
 * produces one is a device that has just left the home.
 */
export function peopleNames(people: readonly Person[], ownerIds: readonly string[]): string[] {
  const want = new Set(ownerIds);
  return people.filter((p) => p.owners.some((o) => want.has(o.owner_watch_id))).map((p) => p.label);
}

/**
 * What to call one device inside its person's group.
 *
 * A group headed "Jesse's iPhone" listing "Jesse's iPhone" and "Apple Watch"
 * says the name twice and the useful word once. So a phone whose name is
 * already the heading is simply "iPhone" there. Only when the group has a
 * watch to list beside it: a person with a phone and nothing else needs the
 * real name, since there is no heading above it doing the work.
 */
export function deviceShortName(owner: OwnerSummary, person: Person): string {
  const name = nameOf(owner);
  if (deviceKindOf(owner) !== "iphone") return name;
  const hasWatch = person.owners.some((o) => deviceKindOf(o) !== "iphone");
  return hasWatch && name === person.label ? formWords(platformNounTitle(platformOf(owner)), owner.form) : name;
}
