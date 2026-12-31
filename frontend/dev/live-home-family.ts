// The family book of the made-up home (board 54): the mocks' three children
// and their baby, as if it were 9:41 in the evening.

import { sampleBaby, sampleChores } from "../src/watch-pages/live/looks/family-book.js";

/** What the integration answers to a page of the book; undefined for another
 * question. */
export function familyAnswer(message: Readonly<Record<string, unknown>>): unknown {
  switch (message.type) {
    case "wrist_assistant/chores_get": return sampleChores(new Date());
    case "wrist_assistant/baby_get": return sampleBaby(new Date());
    default: return undefined;
  }
}
