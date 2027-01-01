// The pure rules of the week board's picture: the color of each calendar, and
// which events a day has room for. The app's are in `LiveWeekRules.swift`
// and go further (the night, the change of the clocks).

/** What the app draws at most on one board. */
export const WEEK_CALENDARS = 12;

/** The calendar tile's seven colors in its own order, and five more that are far
 * from them (`LiveWeekColors` in the app). */
export const WEEK_COLORS = ["#ff9d42", "#5aa2ff", "#b98aff", "#38c98b", "#ff6f91", "#46c8d8", "#e8c547", "#e86ad0", "#9bd14b", "#8f9bff", "#c99a6b", "#9aa7b8"] as const;

const rgbOf = (hex: string): readonly number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
/** How unlike two colors are, 0 to 765. */
const apart = (a: string, b: string): number => { const [x, y] = [rgbOf(a), rgbOf(b)]; return x.reduce((sum, one, i) => sum + Math.abs(one - y[i]!), 0); };
/** Under it two calendars look the same from across the room. */
const ALIKE = 90;

/** Each calendar's color: the one a person gave it, else the next of the list
 * that is not too like one somebody has already. */
export function weekColors(ids: readonly string[], given: Readonly<Record<string, unknown>> = {}): Map<string, string> {
  const out = new Map<string, string>();
  const own = (id: string) => { const hex = Object.hasOwn(given, id) ? given[id] : undefined; return typeof hex === "string" && /^#[0-9a-f]{6}/i.test(hex) ? hex.slice(0, 7).toLowerCase() : undefined; };
  const taken = ids.flatMap((id) => own(id) ?? []);
  for (const id of ids) {
    const hex = own(id) ?? WEEK_COLORS.find((one) => taken.every((other) => apart(one, other) >= ALIKE)) ?? WEEK_COLORS.find((one) => !taken.includes(one)) ?? WEEK_COLORS[out.size % WEEK_COLORS.length]!;
    out.set(id, hex);
    taken.push(hex);
  }
  return out;
}

/** One event among the days drawn: from which to which (the last one in it). */
export interface WeekEvent { title: string; colors: readonly string[]; first: number; last: number; allDay: boolean; clock: string; isOver: boolean }
export interface WeekLaid { bars: { event: WeekEvent; lane: number }[]; lanes: number; days: { rows: WeekEvent[]; more: number }[] }

/** Lays the days out: what lasts all day is a bar over its days, the longest
 * first; the others stand under the bars by their hour. `room` is how high the
 * part under the day's number is, in points. A day with more than fits says how
 * many more, on a line that has its own room. */
export function layWeek(events: readonly WeekEvent[], days: number, o: { room: number; bar: number; row: number; more: number; gap: number }): WeekLaid {
  const whole = events.filter((one) => one.allDay && one.last >= 0 && one.first < days)
    .sort((a, b) => Math.max(a.first, 0) - Math.max(b.first, 0) || b.last - a.last || a.title.localeCompare(b.title));
  const timed = (day: number) => events.filter((one) => !one.allDay && one.first <= day && one.last >= day);
  // Bars have at most half of the room, so what has an hour is never pushed out.
  const most = Math.max(1, Math.floor((o.room / 2 + o.gap) / (o.bar + o.gap)));
  const ends: number[] = [], bars: WeekLaid["bars"] = [], left = Array.from({ length: days }, () => 0);
  for (const event of whole) {
    const first = Math.max(event.first, 0), last = Math.min(event.last, days - 1);
    let lane = ends.findIndex((end) => end < first);
    if (lane < 0) lane = ends.length;
    if (lane >= most) { for (let day = first; day <= last; day += 1) left[day]! += 1; continue; }
    ends[lane] = last;
    bars.push({ event, lane });
  }
  return {
    bars, lanes: ends.length,
    days: left.map((hidden, day) => {
      // Under the lowest bar of its own day, not of the whole week.
      const under = Math.max(0, ...bars.filter((bar) => bar.event.first <= day && bar.event.last >= day).map((bar) => bar.lane + 1));
      const room = o.room - under * (o.bar + o.gap), all = timed(day);
      const fits = (height: number) => Math.max(0, Math.floor((height + o.gap) / (o.row + o.gap)));
      if (hidden === 0 && all.length <= fits(room)) return { rows: all, more: 0 };
      // What is over gives way first.
      const keep = fits(room - o.more - o.gap), go = all.length - keep;
      const rows = all.filter((one, i) => !(one.isOver && all.slice(0, i).filter((other) => other.isOver).length < go)).slice(0, keep);
      return { rows, more: hidden + all.length - rows.length };
    }),
  };
}
