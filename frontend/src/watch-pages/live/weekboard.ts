// The still of the week board, a face only an iPad page has (`pad-faces.json`):
// seven days beside each other, each event in its calendar's color, or the
// whole month. The app's drawing is `LiveWeekBoard.swift`; which events stand
// where is `week-days.ts`.

import { type TemplateResult, html, nothing } from "lit";
import { liveWeekStart } from "../live-energy.js";
import type { LiveEntity } from "../live-tiles.js";
import { type LiveDraw, type LiveFamily, type LiveStill, isGone } from "./kit.js";
import { clockWords } from "./words.js";
import { WEEK_CALENDARS, type WeekEvent, layWeek, weekColors } from "./week-days.js";

const DAY = 86_400_000;
const midnight = (at: Date, more = 0): Date => new Date(at.getFullYear(), at.getMonth(), at.getDate() + more);
/** Whole days between two midnights, also over a change of the clocks. */
const between = (from: Date, to: Date): number => Math.round((midnight(to).getTime() - midnight(from).getTime()) / DAY);
const say = (at: Date, how: Intl.DateTimeFormatOptions): string => at.toLocaleDateString(undefined, how);

interface Said { title: string; start: Date; end: Date; allDay: boolean; color: string }

/** A week of a family of four, for a home with no calendars to show. */
function sample(today: Date): Said[] {
  const at = (day: number, hour: number, long: number, title: string, color: string, allDay = false): Said => {
    const start = new Date(midnight(today, day).getTime() + hour * 3_600_000);
    return { title, start, end: allDay ? midnight(today, day + long) : new Date(start.getTime() + long * 3_600_000), allDay, color };
  };
  const [amber, violet, green, blue] = ["#ff9d42", "#b98aff", "#38c98b", "#5aa2ff"] as const;
  return [
    at(0, 15.5, 1, "Swimming", blue), at(0, 18, 1.5, "Dinner at Grandma's", amber), at(1, 8.5, 1, "Dentist", violet), at(1, 16, 1, "Piano", green),
    at(2, 0, 3, "Trip to the lake", amber, true), at(3, 10, 2, "Boat tour", amber), at(4, 17, 1, "Football", blue), at(5, 9, 1, "Team meeting", violet), at(5, 16, 1, "Piano", green),
    at(6, 0, 1, "Mia's birthday", green, true), at(6, 15, 3, "Party", green),
  ];
}

function eventsOf(t: LiveDraw, calendars: readonly LiveEntity[], days: number): Said[] | undefined {
  const colors = weekColors(calendars.map((one) => one.entity_id), t.calendarColors);
  const live = calendars.filter((one) => !isGone(one)).map((one) => one.entity_id);
  return live.length === 0 ? [] : t.answers.events(live, days)?.map((one) => ({ ...one, color: colors.get(one.calendar) ?? "#9aa7b8" }));
}

/** The events by the days drawn. One that has an hour and is shorter than a day
 * stands on the day it begins; a longer one is a bar over its days. What is in
 * two calendars is one event with both colors. */
export function weekEvents(events: readonly Said[], from: Date, now: Date): WeekEvent[] {
  const together = new Map<string, Said & { colors: string[] }>();
  for (const one of [...events].sort((a, b) => a.start.getTime() - b.start.getTime())) {
    const key = `${one.start.getTime()} ${one.end.getTime()} ${one.title.trim().toLowerCase()}`, same = together.get(key);
    if (same === undefined) together.set(key, { ...one, colors: [one.color] });
    else if (!same.colors.includes(one.color)) same.colors.push(one.color);
  }
  return [...together.values()].map((one) => {
    const long = one.allDay || one.end.getTime() - one.start.getTime() >= DAY, first = between(from, one.start);
    return {
      title: one.title, colors: one.colors, first, last: long ? Math.max(first, between(from, new Date(one.end.getTime() - 1))) : first,
      allDay: long, clock: clockWords(one.start), isOver: one.end <= now,
    };
  });
}

/** The colors of an event one under the other, or beside each other. */
const striped = (colors: readonly string[], way: string): string => `linear-gradient(${way},${colors.map((color, i) => `${color} ${(100 * i) / colors.length}% ${(100 * (i + 1)) / colors.length}%`).join(",")})`;
const chip = (one: WeekEvent, style = "", time = true): TemplateResult =>
  html`<div class=${`ev${one.allDay ? " all" : ""}${one.isOver ? " o" : ""}`} style=${`--q:${one.colors[0]};--qs:${striped(one.colors, one.allDay ? "100deg" : "180deg")};${style}`}><b>${one.title}</b>${one.allDay || !time ? nothing : html`<small>${one.clock}</small>`}</div>`;
const more = (n: number, style = ""): TemplateResult | typeof nothing => (n === 0 ? nothing : html`<div class="mo" style=${style}>${n} more</div>`);

const weekboard: LiveStill = (t) => {
  const now = new Date(), b = t.box, isMonth = t.option("weekView") === "month";
  const start = liveWeekStart(), toFirst = (day: Date) => midnight(day, -((day.getDay() - start + 7) % 7));
  const from = isMonth ? toFirst(new Date(now.getFullYear(), now.getMonth(), 1)) : t.option("weekFrom") === "first" ? toFirst(now) : midnight(now);
  const rows = isMonth ? Math.ceil((between(from, new Date(now.getFullYear(), now.getMonth() + 1, 1))) / 7) : 1;
  const today = between(from, now), days = rows * 7;
  const calendars = t.sample ? [] : [...(t.entity === undefined ? [] : [t.entity]), ...t.role("calendars").filter((one) => one.entity_id !== t.entity?.entity_id)].slice(0, WEEK_CALENDARS);
  const gone = !t.sample && calendars.every(isGone);
  const said = t.sample ? sample(now) : eventsOf(t, calendars, days - today);
  const events = weekEvents(said ?? [], from, now), day = (i: number) => midnight(from, i);
  const small = b.w < 560, pad = b.w < 420 ? 14 : 18, head = small ? 40 : 52;
  const title = isMonth ? say(now, { month: "long" }) : "This week";
  const sub = gone ? "Offline" : isMonth ? say(now, { year: "numeric" }) : `${say(from, { month: "long", day: "numeric" })} to ${say(day(6), { month: "long", day: "numeric" })}`;
  const top = html`<div class="hd" style=${`height:${head}px`}><div class="col sp"><div class="ti" style=${`font-size:${small ? 20 : 26}px`}>${title}</div><div class="sub">${sub}</div></div>
    <i class="go">${t.symbol("chevron.left", 15)}</i><i class="go">${t.symbol("chevron.right", 15)}</i><i class="go pl">${t.symbol("plus", 17)}</i></div>`;
  const wide = b.w - 2 * pad, high = b.h - 2 * pad - head - 10;
  const wrap = (body: unknown) => ({ cls: gone ? "gone" : "", body: html`<div class="bd" style=${`inset:${pad}px`}>${top}<div class="in" style=${`top:${head + 10}px`}>${body}</div></div>` });
  if (isMonth) {
    const names = 20, h = (high - names) / rows, w = wide / 7, line = small ? 15 : 19, room = h - (small ? 22 : 28);
    return wrap(html`${Array.from({ length: 7 }, (_, i) => html`<div class="wd" style=${`left:${i * w}px;width:${w}px`}>${say(day(i), { weekday: "short" })}</div>`)}
      ${Array.from({ length: days }, (_, i) => {
        const at = `left:${(i % 7) * w}px;top:${names + Math.floor(i / 7) * h}px;width:${w}px;height:${h}px`;
        const all = events.filter((one) => one.first <= i && one.last >= i), fits = Math.max(0, Math.floor(room / (line + 2))), shown = all.slice(0, fits);
        const cls = `mc${day(i).getMonth() === now.getMonth() ? "" : " out"}${i === today ? " to" : ""}`;
        return html`<div class=${cls} style=${at}><div class="mh"><u>${day(i).getDate()}</u>${all.length > shown.length ? html`<small>+${all.length - shown.length}</small>` : nothing}</div>${shown.map((one) => chip(one, `height:${line}px;font-size:${small ? 9.5 : 11.5}px`, false))}</div>`;
      })}`);
  }
  if (small) {
    // Too narrow for seven columns: a line for each day.
    const h = high / 7, lines = Math.max(1, Math.floor((h - 4) / 24));
    return wrap(Array.from({ length: 7 }, (_, i) => {
      const all = events.filter((one) => one.first <= i && one.last >= i), shown = all.slice(0, all.length <= lines * 2 ? all.length : lines * 2 - 1);
      return html`<div class=${`rw${i === today ? " to" : ""}`} style=${`top:${i * h}px;height:${h - 3}px`}><div class="dn"><small>${say(day(i), { weekday: "short" })}</small><u>${day(i).getDate()}</u></div>
        <div class="rs">${shown.map((one) => chip(one, "", false))}${more(all.length - shown.length)}</div></div>`;
    }));
  }
  // A day with room to spare gives a long title a second line.
  const roomy = (rows: readonly WeekEvent[], height: number) => rows.length * (TALL + 5) - 5 <= height;
  const TALL = 64, gap = 6, w = (wide - 6 * gap) / 7, names = 58, size = { bar: 26, row: 48, more: 18, gap: 5 };
  const room = high - names - 6, laid = layWeek(events, 7, { room, ...size });
  return wrap(html`${laid.days.map((one, i) => {
    const under = Math.max(0, ...laid.bars.filter((bar) => bar.event.first <= i && bar.event.last >= i).map((bar) => bar.lane + 1));
    const tall = one.more === 0 && roomy(one.rows, room - under * (size.bar + size.gap));
    return html`<div class=${`dy${i === today ? " to" : ""}${i < today ? " past" : ""}`} style=${`left:${i * (w + gap)}px;width:${w}px`}><div class="dh"><small>${i === today ? "Today" : say(day(i), { weekday: "short" })}</small><u>${day(i).getDate()}</u></div>
      <div class="rs" style=${`top:${names + under * (size.bar + size.gap)}px`}>${one.rows.map((event) => chip(event, tall && event.title.length * 7.4 > w - 27 ? `height:${TALL}px;--lines:2` : `height:${size.row}px`))}${more(one.more)}</div></div>`;
  })}${laid.bars.map(({ event, lane }) => {
    const first = Math.max(event.first, 0), last = Math.min(event.last, 6);
    return chip(event, `position:absolute;left:${first * (w + gap) + 5}px;width:${(last - first + 1) * (w + gap) - gap - 10}px;top:${names + lane * (size.bar + size.gap)}px;height:${size.bar}px`);
  })}`);
};

export const weekboardFamily: LiveFamily = {
  stills: { weekboard },
  styles: `.k-weekboard .bd,.k-weekboard .in{position:absolute}.k-weekboard .in{left:0;right:0;bottom:0}.k-weekboard.gone .in{opacity:.45}
.k-weekboard .hd{display:flex;align-items:center;gap:8px}.k-weekboard .ti{font-weight:650;letter-spacing:-.02em;line-height:1.15;white-space:nowrap}
.k-weekboard .go{width:36px;height:36px;border-radius:50%;background:#ffffff1c;display:grid;place-items:center;flex:none}.k-weekboard .pl{background:#fff;color:#14161b}
.k-weekboard .dy{position:absolute;top:0;bottom:0;border-radius:14px;background:#ffffff0b;overflow:hidden}.k-weekboard .dy.to{background:#ffffff21}.k-weekboard .past{opacity:.6}
.k-weekboard .dh{padding:8px 10px;display:flex;flex-direction:column;line-height:1.1}.k-weekboard .dh small,.k-weekboard .wd{font-size:12.5px;font-weight:600;color:#ffffffa8}.k-weekboard .dh u{font-size:26px;font-weight:650;text-decoration:none;letter-spacing:-.02em}
.k-weekboard .to .dh small,.k-weekboard .to .dn small{color:#fff}.k-weekboard .to .dh u{align-self:flex-start;margin:2px 0 0 -3px;min-width:34px;padding:0 6px;box-sizing:border-box;text-align:center;border-radius:17px;line-height:32px;font-size:23px;background:#fff;color:#14161b}.k-weekboard .to .dn u{background:#fff;color:#14161b;border-radius:13px;min-width:26px;text-align:center;line-height:26px;font-size:16px}
.k-weekboard .dy .rs{position:absolute;left:5px;right:5px;display:grid;gap:5px}
.k-weekboard .ev{box-sizing:border-box;min-width:0;border-radius:7px;padding:5px 7px 5px 10px;background:color-mix(in srgb,var(--q) 27%,transparent);position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:1px;line-height:1.2}
.k-weekboard .ev:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3.5px;background:var(--qs)}.k-weekboard .ev.all:before{display:none}
.k-weekboard .ev b{flex:none;font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--lines,1);overflow-wrap:anywhere}.k-weekboard .ev small{font-size:11.5px;font-weight:500;color:#ffffffc4}
.k-weekboard .ev.all{background:var(--qs);color:#14161b;padding:0 9px}.k-weekboard .ev.o{opacity:.45}.k-weekboard .mo{font-size:12px;font-weight:600;color:#ffffffb0;padding-left:7px;white-space:nowrap}
.k-weekboard .rw{position:absolute;left:0;right:0;display:flex;align-items:center;gap:10px;border-radius:10px;padding:0 8px;box-sizing:border-box;background:#ffffff0b}.k-weekboard .rw.to{background:#ffffff21}
.k-weekboard .dn{width:58px;flex:none;display:flex;align-items:baseline;gap:6px}.k-weekboard .dn small{font-size:12px;font-weight:600;color:#ffffffa8;width:28px}.k-weekboard .dn u{font-size:18px;font-weight:650;text-decoration:none}
.k-weekboard .rw .rs{flex:1;min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:3px 5px;align-items:center}.k-weekboard .rw .ev{height:21px;padding:0 6px 0 9px}.k-weekboard .rw .ev b{font-size:12px}
.k-weekboard .wd{position:absolute;top:0;padding-left:5px;box-sizing:border-box}
.k-weekboard .mc{position:absolute;box-sizing:border-box;padding:3px;display:flex;flex-direction:column;gap:2px;border-top:1px solid #ffffff1c;overflow:hidden}.k-weekboard .mc u{text-decoration:none;font-size:14px;font-weight:650;padding-left:2px;line-height:20px}.k-weekboard .mh{display:flex;align-items:center;justify-content:space-between;padding-right:3px}.k-weekboard .mh small{font-size:11.5px;font-weight:600;color:#ffffffb0}.k-weekboard .mc.to{background:#ffffff21;border-radius:8px}.k-weekboard .mc.to u{background:#fff;color:#14161b;border-radius:10px;min-width:20px;padding:0 3px;text-align:center;box-sizing:border-box}.k-weekboard .mc.out{opacity:.4}
.k-weekboard .mc .ev{flex:none;border-radius:4px;padding:0 4px 0 7px}.k-weekboard .mc .ev.all{padding:0 5px}.k-weekboard .mc .ev b{font-size:inherit}.k-weekboard .mc .mo{font-size:11px;padding-left:3px}`,
};
