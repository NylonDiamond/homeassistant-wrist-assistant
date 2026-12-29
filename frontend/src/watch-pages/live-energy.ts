// Home Assistant's own Energy settings and the day behind them, for the live
// tiles of energy. The apps read the same by the op `energy_get`
// (`energy_settings.py`) and their `statistics`; the panel asks the websocket.
//
// Asked once for the whole panel, and only by a tile that shows energy
// (`WaLiveStill`). The drawing reads what has come and never waits for it.
// Without any drawing. The app's `LiveEnergyModel.swift` has the same rules.

import type { HassLike } from "../ha-api.js";
import type { LiveEntity } from "./live-tiles.js";

type Row = Readonly<Record<string, unknown>>;
type Connection = HassLike["connection"];

/** The meters of the Energy settings, by what they measure. */
export interface LiveEnergySettings {
  sun: string[];
  fromBattery: string[];
  toBattery: string[];
  bought: string[];
  sold: string[];
  /** The battery's charge in percent, where the settings name it. */
  level: string | undefined;
  /** How much each battery holds in kWh: a number, or since 2026.12 a sensor
   * that says it. */
  sizes: { kwh: number | undefined; sensor: string | undefined }[];
  /** The batteries' live power, also the sensors that count the other way. */
  rates: string[];
  devices: { name: string | undefined; meter: string | undefined; power: string | undefined }[];
}

const rowsOf = (value: unknown): Row[] => (Array.isArray(value) ? value.filter((one): one is Row => typeof one === "object" && one !== null && !Array.isArray(one)) : []);
const textOf = (row: Row, key: string): string | undefined => {
  const value = row[key];
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
};
const some = <T>(...values: (T | undefined)[]): T[] => values.filter((one): one is T => one !== undefined);

const isEntity = (id: string): boolean => /^[a-z0-9_]+\.[a-z0-9_]+$/i.test(id);

/** `energy/get_prefs`, in the forms homes of these two years have: a grid with
 * its meters on the row, or in `flow_from` and `flow_to`, and a battery measured
 * in total or, since 2026.12, per direction. */
export function liveEnergySettings(prefs: Row): LiveEnergySettings {
  const out: LiveEnergySettings = { sun: [], fromBattery: [], toBattery: [], bought: [], sold: [], level: undefined, sizes: [], rates: [], devices: [] };
  for (const row of rowsOf(prefs.energy_sources)) {
    const meters = (key: string, list: string) => [...some(textOf(row, key)), ...rowsOf(row[list]).flatMap((one) => some(textOf(one, key)))];
    const from = () => meters("stat_energy_from", "flow_from");
    const to = () => meters("stat_energy_to", "flow_to");
    if (row.type === "solar") out.sun.push(...from());
    else if (row.type === "battery") {
      const total = { out: from(), into: to() };
      // Per direction the names are the battery's own: "to home" is out of it,
      // where the total "to" is into it.
      const { out: gives, into: takes } = total.out.length + total.into.length > 0 ? total : {
        out: some(textOf(row, "stat_energy_to_home"), textOf(row, "stat_energy_to_grid")),
        into: some(textOf(row, "stat_energy_from_grid"), textOf(row, "stat_energy_from_solar")),
      };
      out.fromBattery.push(...gives);
      out.toBattery.push(...takes);
      out.level ??= textOf(row, "stat_soc");
      const size = typeof row.capacity === "number" && row.capacity > 0 ? row.capacity : undefined;
      out.sizes.push({ kwh: size, sensor: some(textOf(row, "entity_capacity")).find(isEntity) });
      out.rates.push(...some(textOf(row, "stat_rate"), ...rowsOf([row.power_config]).map((one) => textOf(one, "stat_rate_inverted"))));
    } else if (row.type === "grid") {
      out.bought.push(...from());
      out.sold.push(...to());
    }
  }
  out.devices = rowsOf(prefs.device_consumption).map((row) => ({ name: textOf(row, "name"), meter: textOf(row, "stat_consumption"), power: textOf(row, "stat_rate") }));
  return out;
}

/** What one of a unit is in kWh, the app's `LiveEnergyUnit.energy`. */
const KWH: Readonly<Record<string, number>> = {
  Wh: 0.001, kWh: 1, MWh: 1000, GWh: 1e6, TWh: 1e9, J: 1 / 3.6e6, kJ: 1 / 3600, MJ: 1 / 3.6, GJ: 1000 / 3.6,
  cal: 4.184 / 3.6e6, kcal: 4.184 / 3600, Mcal: 4.184 / 3.6, Gcal: 4184 / 3.6,
};

/** kWh the batteries hold. What sensors say counts only when the size of every
 * battery is known; else it is the numbers alone. The app has the same
 * (`LiveEnergySettings.holds` in LiveEnergyModel.swift). */
export function liveBatteryHolds(sizes: LiveEnergySettings["sizes"], state: (id: string) => LiveEntity | undefined): number | undefined {
  const sum = (all: readonly number[]) => (all.length === 0 ? undefined : all.reduce((a, b) => a + b, 0));
  const plain = sum(some(...sizes.map((one) => one.kwh)));
  const all = some(...sizes.map(({ kwh, sensor }) => {
    if (kwh !== undefined || sensor === undefined) return kwh;
    const said = state(sensor);
    const value = Number.parseFloat(said?.state ?? "") * (KWH[String(said?.attributes?.unit_of_measurement ?? "")] ?? Number.NaN);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }));
  return all.length === sizes.length ? sum(all) : plain;
}

/** The roles filled with a meter, and the kind of source each is the meter of. */
const METERS: Readonly<Record<string, string>> = { meter: "grid", water: "water", gas: "gas" };

/** What of the Energy settings fills a role: the live power of what it names;
 * for `meter`, `water` and `gas` the meters of the grid, the water and the gas;
 * for `cost` what these cost; for `lines` the meters of the single devices that
 * are in no other; for `price` what the grid's power costs now. A row without a
 * power sensor has the one on its meter's own device (`beside`). An outside
 * statistic ("energy:grid") is no entity. The app has the same
 * (`LiveSetup.energy` in LiveTable.swift). */
export function liveEnergyRole(role: string, prefs: Row, beside: (meter: string) => string | undefined): string[] {
  const sources = rowsOf(prefs.energy_sources), single = rowsOf(prefs.device_consumption);
  // An older home lists the grid's meters under `flow_from`.
  const inside = (row: Row): Row[] => [row, ...rowsOf(row.flow_from)];
  const of = METERS[role];
  const meters = (row: Row) => [...some(textOf(row, "stat_energy_from") ?? textOf(row, "stat_consumption")), ...rowsOf(row.flow_from).flatMap((one) => some(textOf(one, "stat_energy_from")))];
  const power = (row: Row): string[] => {
    // Beside the row's meters, or in a list of its own (homes of 2025.12).
    const rates = [...some(textOf(row, "stat_rate")), ...rowsOf(row.power).flatMap((one) => some(textOf(one, "stat_rate")))];
    return rates.length > 0 ? rates : meters(row).slice(0, 1).flatMap((meter) => some(beside(meter)));
  };
  const ids = role === "cost" ? sources.flatMap(inside).flatMap((row) => some(textOf(row, "stat_cost")))
    : role === "price" ? sources.filter((row) => row.type === "grid").flatMap(inside).flatMap((row) => some(textOf(row, "entity_energy_price")))
    : role === "lines" ? single.filter((row) => textOf(row, "included_in_stat") === undefined).flatMap((row) => some(textOf(row, "stat_consumption")))
    : (role === "devices" ? single : sources.filter((row) => row.type === (of ?? role))).flatMap(of === undefined ? power : meters);
  return [...new Set(ids.filter(isEntity))];
}

// ── the day ──────────────────────────────────────────────────────────────

/** Today by the hour, this week by the day, or so many days with today last. */
export type LiveSpan = "today" | "week" | number;

/** What a tile needs the past of. */
export interface LiveEnergyNeed {
  ids: readonly string[];
  span: LiveSpan;
}

/** A meter's kWh by hour of today or by the day, the one that runs last; undefined where nothing is known. */
export type LiveSlots = readonly (number | undefined)[];

interface StatRow { start: number | string; change?: number | null }
type Stats = Readonly<Record<string, readonly StatRow[]>>;

const HOUR = 3_600_000;
const midnight = (at: Date): Date => new Date(at.getFullYear(), at.getMonth(), at.getDate());

/** The first day of the week in the person's own country: 0 is Sunday. */
export function liveWeekStart(language = typeof navigator === "undefined" ? "en-US" : navigator.language): number {
  try {
    const locale = new Intl.Locale(language) as Intl.Locale & { weekInfo?: { firstDay: number }; getWeekInfo?: () => { firstDay: number } };
    return (locale.getWeekInfo?.() ?? locale.weekInfo ?? { firstDay: 1 }).firstDay % 7;
  } catch {
    return 1;
  }
}

/** When the span began, at the person's own midnight. */
export function liveSpanStart(span: LiveSpan, now: Date): Date {
  const day = midnight(now);
  if (typeof span === "number") return new Date(day.getFullYear(), day.getMonth(), day.getDate() - Math.max(0, span - 1));
  return span === "today" ? day : new Date(day.getFullYear(), day.getMonth(), day.getDate() - ((day.getDay() - liveWeekStart() + 7) % 7));
}

const daysBetween = (from: Date, to: Date): number => Math.round((midnight(to).getTime() - midnight(from).getTime()) / 86_400_000);
const startOf = (row: StatRow): number => (typeof row.start === "number" ? row.start : Date.parse(row.start));

/** The slots of one meter. Home Assistant writes an hour some minutes after it
 * ends, so the one that runs is the sum of its five minutes, and so is the one
 * before while its own row is not here. */
export function liveSlots(hours: readonly StatRow[], minutes: readonly StatRow[], days: readonly StatRow[] | undefined, now: Date, span: LiveSpan = "week"): LiveSlots {
  const start = midnight(now).getTime();
  const hourOf = (row: StatRow) => Math.floor((startOf(row) - start) / HOUR);
  const running = Math.floor((now.getTime() - start) / HOUR);
  const today: (number | undefined)[] = Array.from({ length: running + 1 }, () => undefined);
  for (const row of hours) {
    const slot = hourOf(row);
    if (slot >= 0 && slot <= running && typeof row.change === "number") today[slot] = row.change;
  }
  for (const slot of [running - 1, running]) {
    if (slot < 0 || today[slot] !== undefined) continue;
    const parts = minutes.filter((row) => hourOf(row) === slot && typeof row.change === "number");
    if (parts.length > 0 && (slot === running || parts.length === 12)) today[slot] = parts.reduce((sum, row) => sum + row.change!, 0);
  }
  if (days === undefined) return today;
  const first = liveSpanStart(span, now);
  const all: (number | undefined)[] = Array.from({ length: daysBetween(first, now) + 1 }, () => undefined);
  for (const row of days) {
    // The home may keep another time zone: a day is where most of it is.
    const slot = daysBetween(first, new Date(startOf(row) + 12 * HOUR));
    if (slot >= 0 && slot < all.length && typeof row.change === "number") all[slot] = row.change;
  }
  const known = today.filter((one) => one !== undefined);
  if (known.length > 0) all[all.length - 1] = known.reduce((sum, one) => sum + one, 0);
  return all;
}

// ── what was asked ───────────────────────────────────────────────────────

interface Held<T> { value: T | undefined; at: number; asking: boolean }
interface Store {
  /** The raw answer; null: the home has none. */
  prefs: Held<Row | null>;
  past: Map<string, Held<{ hours: Stats; minutes: Stats; days: Stats | undefined }>>;
  listeners: Set<() => void>;
}

/** How long an answer is good. The settings hardly ever change, the statistics
 * every five minutes; a question that failed is asked again after a while. */
const PREFS_FOR = 3_600_000;
const NONE_FOR = 300_000;
const PAST_FOR = 300_000;
const FAILED_FOR = 60_000;

const stores = new WeakMap<object, Store>();

function storeOf(connection: Connection): Store {
  let store = stores.get(connection);
  if (store === undefined) stores.set(connection, (store = { prefs: { value: undefined, at: 0, asking: false }, past: new Map(), listeners: new Set() }));
  return store;
}

function tell(store: Store): void {
  for (const listener of [...store.listeners]) listener();
}

const pastKey = (need: LiveEnergyNeed, now: Date): string => `${need.span} ${midnight(now).getTime()} ${[...need.ids].sort().join(" ")}`;

/** The Energy settings as they came: null when the home has none, undefined
 * while nobody knows. */
export function liveEnergyPrefs(connection: Connection | undefined): Row | null | undefined {
  return connection === undefined ? undefined : stores.get(connection)?.prefs.value;
}

/** The slots of each meter, by its id; undefined until they came. */
export function liveEnergyPast(connection: Connection | undefined, need: LiveEnergyNeed, now = new Date()): ReadonlyMap<string, LiveSlots> | undefined {
  const past = connection === undefined ? undefined : stores.get(connection)?.past.get(pastKey(need, now))?.value;
  return past && new Map(need.ids.map((id) => [id, liveSlots(past.hours[id] ?? [], past.minutes[id] ?? [], past.days === undefined ? undefined : past.days[id] ?? [], now, need.span)]));
}

/** Tells when an answer came. Gives back how to stop. */
export function onLiveEnergy(connection: Connection, listener: () => void): () => void {
  const { listeners } = storeOf(connection);
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Asks for the Energy settings, unless they are here or on their way. */
export function askLiveEnergy(connection: Connection, now = Date.now()): void {
  const store = storeOf(connection);
  const held = store.prefs;
  const good = held.value === undefined ? FAILED_FOR : held.value === null ? NONE_FOR : PREFS_FOR;
  if (held.asking || (held.at > 0 && now - held.at < good)) return;
  Object.assign(held, { asking: true, at: now });
  connection.sendMessagePromise<Row>({ type: "energy/get_prefs" }).then(
    (answer) => { held.value = answer; },
    (error: unknown) => {
      // A home that never set it up, or has no energy integration at all.
      const code = (error as { code?: unknown } | undefined)?.code;
      if (code === "not_found" || code === "unknown_command") held.value = null;
    },
  ).finally(() => { held.asking = false; tell(store); });
}

/** Asks for the past of the meters, unless it is here or on its way. */
export function askLiveEnergyPast(connection: Connection, need: LiveEnergyNeed, now = new Date()): void {
  if (need.ids.length === 0) return;
  const store = storeOf(connection);
  const key = pastKey(need, now);
  let held = store.past.get(key);
  if (held === undefined) {
    if (store.past.size > 20) store.past.clear();
    store.past.set(key, (held = { value: undefined, at: 0, asking: false }));
  }
  if (held.asking || (held.at > 0 && now.getTime() - held.at < (held.value === undefined ? FAILED_FOR : PAST_FOR))) return;
  Object.assign(held, { asking: true, at: now.getTime() });
  const one = held;
  const ask = (period: string, start: Date) => connection.sendMessagePromise<Stats>({
    type: "recorder/statistics_during_period", start_time: start.toISOString(), statistic_ids: [...need.ids], period, types: ["change"], units: { energy: "kWh" },
  });
  void Promise.all([
    ask("hour", midnight(now)),
    ask("5minute", new Date(Math.max(midnight(now).getTime(), Math.floor(now.getTime() / HOUR - 1) * HOUR))),
    need.span === "today" ? undefined : ask("day", liveSpanStart(need.span, now)),
  ]).then(([hours, minutes, days]) => { one.value = { hours, minutes, days }; }, () => undefined)
    .finally(() => { one.asking = false; tell(store); });
}
