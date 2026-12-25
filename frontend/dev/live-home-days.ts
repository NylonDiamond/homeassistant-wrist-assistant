// What the demo home has more of for the stills in live/days.ts.

import type { Row } from "./live-home.js";

/** A day from today on, as Home Assistant writes one. */
const day = (days: number) => {
  const at = new Date();
  at.setDate(at.getDate() + days);
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
};
/** The next time it is that hour. */
const next = (hour: number, minute: number) => {
  const at = new Date();
  at.setHours(hour, minute, 0, 0);
  if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
  return at;
};
const [rise, set] = [next(7, 15), next(16, 38)];

export const DAYS_ROWS: readonly Row[] = [
  ["input_datetime.wake_up", "06:45:00", "Wake up", { has_time: true, has_date: false }, "bedroom", "alarm"],
  ["input_boolean.wake_up", "on", "Wake up alarm", {}, "bedroom", "alarm"],
  ["input_datetime.anniversary", day(41), "Anniversary", { has_time: false, has_date: true }],
  ["counter.walks", "3", "Dog Walks", { step: 1, minimum: 0 }],
  ["calendar.trash", "off", "Trash", { message: "Recycling", start_time: `${day(1)} 00:00:00`, end_time: `${day(2)} 00:00:00`, all_day: true }],
  ["sun.sun", set.getTime() < rise.getTime() ? "above_horizon" : "below_horizon", "Sun", { next_rising: rise.toISOString(), next_setting: set.toISOString(), next_noon: next(11, 56).toISOString(), elevation: -12 }],
];
