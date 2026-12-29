// What a live tile's still reads beside the states of the home: the days of a
// calendar, the lines of a list, a count the integration keeps, what a player
// can start. Asked over the panel's own socket, once for the whole panel, and
// only for a tile that is drawn and reads it (`WaLiveStill`). A drawing never
// waits: what has not come is undefined, and so is what a home does not know.
// Without any drawing. The apps ask the same by signed ops (docs/
// many_more_looks_plan_2026-12.md in the app repo, "Answers the new looks need").

import type { HassLike } from "../ha-api.js";
import type { LiveEntity } from "./live-tiles.js";

type Connection = HassLike["connection"];
type Row = Readonly<Record<string, unknown>>;

/** One question. The same key is the same question. */
export interface LiveAsk {
  key: string;
  message: Record<string, unknown>;
  /** How long its answer is good, in milliseconds. */
  good: number;
  /** A count of the integration: all that are asked at once go in one message. */
  mark?: string;
  /** A page of the family book: old as soon as the book says it changed. */
  isBook?: boolean;
  /** When a sensor last said anything: as with counts, all in one message. */
  said?: string;
}

export interface LiveEvent { calendar: string; title: string; start: Date; end: Date; allDay: boolean; place: string; details: string }
export interface LiveItem { id: string; name: string; done: boolean; due: string | undefined; note: string }
/** A count or a done mark; `at` in milliseconds, undefined for one never set. */
export interface LiveMarkNow { n: number; on: boolean; at: number | undefined; times: readonly number[] }
export interface LiveField { key: string; name: string; default: unknown; choices: readonly { value: unknown; name: string }[] }
export interface LivePickRow { id: string; name: string; kind: string; list: string | undefined }
export interface LivePickAnswer { picks: readonly LivePickRow[]; now: string | undefined; started: number | undefined }
export interface LivePriceRows { unit: string; rows: readonly { at: number; price: number }[] }
/** Today and a usual day in the meter's own unit; `days` 0: too new to say. */
export interface LiveUsual { today: number; byNow: number; day: number; days: number }
export interface LiveAhead { at: Date; condition: string | undefined; high: number | undefined; low: number | undefined; rain: number | undefined; chance: number | undefined; wind: number | undefined; gust: number | undefined; from: number | undefined; uv: number | undefined; humidity: number | undefined; night: boolean }

/** What a drawing may read; each undefined until it came. */
export interface LiveAnswers {
  /** The events of calendars from today's midnight on, for so many days, the
   * first one first. */
  events: (calendars: readonly string[], days: number) => readonly LiveEvent[] | undefined;
  items: (list: string) => readonly LiveItem[] | undefined;
  /** A count of the integration by its key (`liveCountKey`). */
  mark: (key: string) => LiveMarkNow | undefined;
  /** What a script asks for; none is an empty list. */
  fields: (script: string) => readonly LiveField[] | undefined;
  picks: (player: string) => LivePickAnswer | undefined;
  prices: (sensor: string) => LivePriceRows | undefined;
  usual: (meter: string) => LiveUsual | undefined;
  forecast: (weather: string, kind: "daily" | "hourly") => readonly LiveAhead[] | undefined;
  /** A page of the family book as the integration says it (`chores_get` and so
   * on, docs/new_subjects_plan_2026-12.md in the app repo). null: this home's
   * integration has no book. A page is read again when the book changes, and
   * the old one stays until the new one is here. */
  book: (page: LiveBookPage, more?: Readonly<Record<string, unknown>>) => Readonly<Record<string, unknown>> | null | undefined;
  /** The pictures of a folder of Home Assistant's media, the newest first. */
  frames: (folder: string) => readonly LiveFrameRow[] | undefined;
  /** One of them as an address, and when it was taken where it says so. */
  framePicture: (id: string) => { url: string; taken: Date | undefined } | undefined;
  /** When a sensor last said what it says now, in milliseconds. The home tells
   * of a change and not of the same number said again, so once the change is
   * some minutes old it is asked for. Where nobody can say it, the change. */
  said: (entity: LiveEntity | undefined) => number | undefined;
  /** The drawing says how old something is: it is drawn again by the minute. */
  ages: () => void;
}
export interface LiveFrameRow { id: string; name: string }
export type LiveBookPage = "chores" | "meals" | "baby" | "medicines";

// ── the keys of the integration's counts ─────────────────────────────────

const SLUG_LETTERS = 60;
/** A name as a key has it: small letters and digits, a line between, cut at 60.
 * The app writes it the same (`LiveMark.slug`), or the two count apart. */
export function liveSlug(name: string): string {
  const words = name.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}\u200c\u200d]*/gu) ?? [];
  return [...words.join("-").normalize("NFC")].slice(0, SLUG_LETTERS).join("") || "tile";
}
export const liveCountKey = (name: string, every: "day" | "week" | "never"): string => `count:${every}:${liveSlug(name)}`;
const two = (n: number): string => String(n).padStart(2, "0");
export const liveDateText = (day: Date): string => `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
export const liveDoneKey = (name: string, day: Date): string => `done:${liveDateText(day)}:${liveSlug(name)}`;

// ── the questions ────────────────────────────────────────────────────────

const MINUTE = 60_000;
const WA = "wrist_assistant";
const one = (type: string, entityId: string, good: number): LiveAsk => ({ key: `${type} ${entityId}`, message: { type, entity_id: entityId }, good });
const service = (domain: string, name: string, ids: readonly string[], data: object, good: number, key: string): LiveAsk =>
  ({ key: `${domain}.${name} ${key} ${[...ids].sort().join(" ")}`, message: { type: "call_service", domain, service: name, service_data: data, target: { entity_id: [...ids] }, return_response: true }, good });

export const askPicks = (player: string): LiveAsk => one(`${WA}/media_picks`, player, MINUTE);
export const askFields = (script: string): LiveAsk => one(`${WA}/script_fields_get`, script, MINUTE);
export const askPrices = (sensor: string): LiveAsk => one(`${WA}/prices_get`, sensor, 10 * MINUTE);
export const askUsual = (meter: string): LiveAsk => one(`${WA}/usual_get`, meter, 5 * MINUTE);
export const askItems = (list: string): LiveAsk => one("todo/item/list", list, MINUTE);
export const askMark = (key: string): LiveAsk => ({ key: `mark ${key}`, message: {}, good: MINUTE, mark: key });
export function askEvents(calendars: readonly string[], days: number, now: Date): LiveAsk {
  const [from, to] = [0, days].map((day) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + day));
  return service("calendar", "get_events", calendars, { start_date_time: from!.toISOString(), end_date_time: to!.toISOString() }, 5 * MINUTE, `${liveDateText(from!)} ${days}`);
}
export const askForecast = (weather: string, kind: "daily" | "hourly"): LiveAsk => service("weather", "get_forecasts", [weather], { type: kind }, 15 * MINUTE, kind);

export const askBook = (page: LiveBookPage, more: Readonly<Record<string, unknown>> = {}): LiveAsk =>
  ({ key: `book ${page} ${JSON.stringify(more)}`, message: { ...more, type: `${WA}/${page}_get` }, good: MINUTE, isBook: true });
export const askFrames = (folder: string): LiveAsk => ({ key: `${WA}/frame_list ${folder}`, message: { type: `${WA}/frame_list`, source: folder }, good: 10 * MINUTE });
/** Its id on the socket is `entry`: `id` is the message's own. */
export const askFramePicture = (id: string): LiveAsk => ({ key: `${WA}/frame_picture ${id}`, message: { type: `${WA}/frame_picture`, entry: id, width: FRAME_WIDTH }, good: 24 * 60 * MINUTE });
const FRAME_WIDTH = 600;
/** A little under the minute after which a still that says an age is drawn
 * again (`WaLiveStill`), so that it asks each time. */
export const askSaid = (entityId: string): LiveAsk => ({ key: `said ${entityId}`, message: {}, good: 55_000, said: entityId });
/** A sign of it so new needs no question: no age it says is wrong by more. */
export const SAID_NEW = 3 * MINUTE;

// ── what was asked ───────────────────────────────────────────────────────

interface Held { answer: unknown; at: number; asking: boolean; ask: LiveAsk; old?: boolean }
interface Store { held: Map<string, Held>; missing: Set<string>; listeners: Set<() => void>; rev?: number; hears?: boolean }

/** A question that failed is asked again after a while, one this home's
 * integration does not know not before the panel is loaded again. */
const FAILED_FOR = 5 * MINUTE;
/** Pictures of many tiles ask for many things; the oldest go. */
const MOST = 300;
const MARKS_AT_ONCE = 100;
const SAID_AT_ONCE = 20;

const stores = new WeakMap<object, Store>();
function storeOf(connection: Connection): Store {
  let store = stores.get(connection);
  if (store === undefined) stores.set(connection, (store = { held: new Map(), missing: new Set(), listeners: new Set() }));
  return store;
}

/** The raw answer; undefined until it came, and when the ask failed. */
export function liveAnswer(connection: Connection | undefined, ask: LiveAsk): unknown {
  return connection === undefined ? undefined : stores.get(connection)?.held.get(ask.key)?.answer;
}

/** Tells when an answer came. Gives back how to stop. */
export function onLiveAnswers(connection: Connection, listener: () => void): () => void {
  const { listeners } = storeOf(connection);
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Whether this home's integration does not know the question. */
const isMissing = (connection: Connection | undefined, ask: LiveAsk): boolean => connection !== undefined && stores.get(connection)?.missing.has(typeOf(ask)) === true;

/** Hears the book's number once for the whole panel, from the first tile that
 * reads the book on. Another number makes its pages old: whoever draws them
 * then asks again. Without it (an older integration) a page is read by the
 * minute, as everything else. */
function hearBook(store: Store, connection: Connection): void {
  if (store.hears === true || typeof connection.subscribeMessage !== "function") return;
  store.hears = true;
  connection.subscribeMessage<{ rev?: unknown }>((event) => {
    const rev = number(event?.rev);
    if (rev === undefined || rev === store.rev) return;
    // The first one is no change: the pages were asked for with it.
    const isNews = store.rev !== undefined;
    store.rev = rev;
    if (!isNews) return;
    // One on its way may have been read before the change.
    for (const held of store.held.values()) if (held.ask.isBook === true) held.old = true;
    for (const listener of [...store.listeners]) listener();
  }, { type: `${WA}/family_book_subscribe` }).catch(() => { store.hears = undefined; });
}

/** Asks for what is not here or is old, each once. */
export function askLiveAnswers(connection: Connection, asks: readonly LiveAsk[], now = Date.now()): void {
  if (typeof connection.sendMessagePromise !== "function") return;
  const store = storeOf(connection);
  if (asks.some((ask) => ask.isBook === true && !store.missing.has(typeOf(ask)))) hearBook(store, connection);
  const due = asks.flatMap((ask) => {
    if (store.missing.has(typeOf(ask))) return [];
    let held = store.held.get(ask.key);
    if (held === undefined) store.held.set(ask.key, (held = { answer: undefined, at: 0, asking: false, ask }));
    if (held.asking || (held.old !== true && held.at > 0 && now - held.at < (held.answer === undefined ? FAILED_FOR : ask.good))) return [];
    Object.assign(held, { asking: true, at: now, old: false });
    return [held];
  });
  for (const [key, held] of store.held) if (store.held.size > MOST && !held.asking) store.held.delete(key);
  const together = (type: string, field: string, most: number, idOf: (ask: LiveAsk) => string | undefined): void => {
    const all = due.filter((held) => idOf(held.ask) !== undefined);
    for (let i = 0; i < all.length; i += most) {
      const some = all.slice(i, i + most);
      send(store, connection, type, { type, entity_ids: some.map((held) => idOf(held.ask)) }, some, (reply, held) => (reply[field] as Row | undefined)?.[idOf(held.ask)!]);
    }
  };
  together(MARKS, "marks", MARKS_AT_ONCE, (ask) => ask.mark);
  together(SAID, "reported", SAID_AT_ONCE, (ask) => ask.said);
  for (const held of due) if (held.ask.mark === undefined && held.ask.said === undefined) send(store, connection, typeOf(held.ask), held.ask.message, [held], (reply) => reply.response ?? reply);
}

const MARKS = `${WA}/tile_marks_get`;
const SAID = `${WA}/reported_get`;
const typeOf = (ask: LiveAsk): string => (ask.mark !== undefined ? MARKS : ask.said !== undefined ? SAID : String(ask.message.type));

function send(store: Store, connection: Connection, type: string, message: Record<string, unknown>, all: readonly Held[], read: (reply: Row, held: Held) => unknown): void {
  connection.sendMessagePromise<Row | undefined>(message).then(
    (reply) => { for (const held of all) held.answer = read(reply ?? {}, held); },
    (error: unknown) => {
      // An old answer is better than none; what never came stays unknown.
      if ((error as { code?: unknown } | undefined)?.code === "unknown_command") store.missing.add(type);
    },
  ).finally(() => {
    for (const held of all) held.asking = false;
    for (const listener of [...store.listeners]) listener();
  });
}

// ── reading them ─────────────────────────────────────────────────────────

const rowsOf = (value: unknown): Row[] => (Array.isArray(value) ? value.filter((row): row is Row => typeof row === "object" && row !== null) : []);
const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const number = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const of = (value: unknown, key: string): unknown => (typeof value === "object" && value !== null ? (value as Row)[key] : undefined);
/** A day alone begins at the person's own midnight. */
const dateOf = (value: unknown): Date | undefined => {
  const words = text(value);
  const at = new Date(/^\d{4}-\d\d-\d\d$/.test(words) ? `${words}T00:00:00` : words);
  return Number.isFinite(at.getTime()) ? at : undefined;
};

function eventsOf(answer: unknown, calendars: readonly string[]): LiveEvent[] {
  return calendars.flatMap((calendar) => rowsOf(of(of(answer, calendar), "events")).flatMap((row) => {
    const start = dateOf(row.start);
    if (start === undefined) return [];
    const allDay = /^\d{4}-\d\d-\d\d$/.test(text(row.start));
    return [{ calendar, title: text(row.summary) || "Busy", start, end: dateOf(row.end) ?? start, allDay, place: text(row.location), details: text(row.description) }];
  })).sort((a, b) => a.start.getTime() - b.start.getTime());
}

const aheadOf = (row: Row): LiveAhead[] => {
  const at = dateOf(row.datetime);
  return at === undefined ? [] : [{
    at, condition: text(row.condition) || undefined, high: number(row.temperature), low: number(row.templow), rain: number(row.precipitation), chance: number(row.precipitation_probability),
    wind: number(row.wind_speed), gust: number(row.wind_gust_speed), from: number(row.wind_bearing), uv: number(row.uv_index), humidity: number(row.humidity), night: row.is_daytime === false,
  }];
};

/** When an entity last changed or was updated, as the home's states have it. */
export function changedOf(entity: LiveEntity | undefined): number | undefined {
  const { last_changed, last_updated } = (entity ?? {}) as { last_changed?: unknown; last_updated?: unknown };
  const all = [last_changed, last_updated].map((at) => (typeof at === "string" ? Date.parse(at) : NaN)).filter(Number.isFinite);
  return all.length === 0 ? undefined : Math.max(...all);
}

/** What the drawings of a home may read. Each question it is asked goes to
 * `asked`, for whoever draws to send. */
export function liveAnswersOf(connection: Connection | undefined, asked: (ask: LiveAsk) => void, now = new Date()): LiveAnswers {
  const read = (ask: LiveAsk): unknown => {
    if (connection === undefined) return undefined;
    asked(ask);
    return liveAnswer(connection, ask);
  };
  const when = <T>(answer: unknown, make: (answer: unknown) => T): T | undefined => (answer === undefined ? undefined : make(answer));
  return {
    events: (calendars, days) => (calendars.length === 0 ? [] : when(read(askEvents(calendars, days, now)), (answer) => eventsOf(answer, calendars))),
    items: (list) => when(read(askItems(list)), (answer) => rowsOf(of(answer, "items")).map((row) => ({ id: text(row.uid), name: text(row.summary), done: row.status === "completed", due: text(row.due) || undefined, note: text(row.description) }))),
    mark: (key) => when(read(askMark(key)), (answer) => {
      const at = number(of(answer, "at"));
      const times = of(answer, "times");
      return { n: number(of(answer, "n")) ?? 0, on: of(answer, "on") === true, at: at === undefined ? undefined : at * 1000, times: (Array.isArray(times) ? times : []).flatMap((time) => (number(time) === undefined ? [] : [Number(time) * 1000])) };
    }),
    fields: (script) => when(read(askFields(script)), (answer) => rowsOf(of(answer, "fields")).map((row) => ({ key: text(row.key), name: text(row.name) || text(row.key), default: row.default, choices: rowsOf(row.choices).map((choice) => ({ value: choice.value, name: text(choice.name) || String(choice.value) })) }))),
    picks: (player) => when(read(askPicks(player)), (answer) => {
      const started = number(of(answer, "started"));
      return { picks: rowsOf(of(answer, "picks")).map((row) => ({ id: text(row.id), name: text(row.name), kind: text(row.kind), list: text(row.list) || undefined })), now: text(of(answer, "now")) || undefined, started: started === undefined ? undefined : started * 1000 };
    }),
    prices: (sensor) => when(read(askPrices(sensor)), (answer) => {
      const list = of(answer, "prices");
      return { unit: text(of(answer, "unit")), rows: (Array.isArray(list) ? list : []).flatMap((row: unknown) => (Array.isArray(row) && number(row[0]) !== undefined && number(row[1]) !== undefined ? [{ at: Number(row[0]) * 1000, price: Number(row[1]) }] : [])) };
    }),
    usual: (meter) => when(read(askUsual(meter)), (answer) => ({ today: number(of(answer, "today")) ?? 0, byNow: number(of(answer, "by_now")) ?? 0, day: number(of(answer, "day")) ?? 0, days: number(of(answer, "days")) ?? 0 })),
    forecast: (weather, kind) => when(read(askForecast(weather, kind)), (answer) => rowsOf(of(of(answer, weather), "forecast")).flatMap(aheadOf)),
    book: (page, more) => {
      const ask = askBook(page, more), answer = read(ask);
      if (answer === undefined) return isMissing(connection, ask) ? null : undefined;
      return typeof answer === "object" && answer !== null ? (answer as Row) : undefined;
    },
    frames: (folder) => when(read(askFrames(folder)), (answer) => rowsOf(of(answer, "pictures")).flatMap((row) => (text(row.id) === "" ? [] : [{ id: text(row.id), name: text(row.name) }]))),
    framePicture: (id) => when<{ url: string; taken: Date | undefined } | undefined>(read(askFramePicture(id)), (answer) => {
      const [jpeg, at] = [text(of(answer, "jpeg")), number(of(answer, "at"))];
      return jpeg === "" ? undefined : { url: `data:image/jpeg;base64,${jpeg}`, taken: at === undefined ? undefined : new Date(at * 1000) };
    }),
    said: (entity) => {
      const changed = changedOf(entity);
      if (entity === undefined || changed === undefined) return undefined;
      const ask = askSaid(entity.entity_id), answer = liveAnswer(connection, ask);
      const [at, since] = [number(of(answer, "at")), number(of(answer, "changed"))];
      // The report counts for the number it was made of. After another one the
      // states of the home are a moment behind it, or it is behind them.
      const own = Date.parse(String((entity as { last_changed?: unknown }).last_changed));
      const last = at === undefined || since === undefined || !(Math.abs(since * 1000 - own) < 1000) ? changed : Math.max(changed, at * 1000);
      if (connection !== undefined && now.getTime() - last >= SAID_NEW) asked(ask);
      return last;
    },
    ages: () => undefined,
  };
}

/** Where nobody can be asked. */
export const NO_ANSWERS: LiveAnswers = liveAnswersOf(undefined, () => undefined);
