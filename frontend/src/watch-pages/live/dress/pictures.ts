// Which of the three ways a face is drawn in a whole style. A picture of its
// own, a scene or an object that fills the tile, is kept in the style's frame.
// Most others are drawn by the style from plain facts. A few are only their own
// drawing, on the style's ground. The app says it with `isPicture` and `plain`,
// and this must say the same: `node dev/live-ways.mjs` holds one to the other.

import type { LiveFace } from "../../live-tiles.js";
import type { LiveFamily } from "../kit.js";

export type LiveDressWay = "picture" | "plain" | "own";

/** The rule: a face that is real, fun or scenic is a picture, and one that is
 * clear or shows numbers says it in plain facts. The lists are what it misses. */
const PICTURED: ReadonlySet<unknown> = new Set(["real", "fun", "scenic"]);
const set = (ids: string): ReadonlySet<string> => new Set(ids.split(" "));

/** Pictures the rule does not say. */
const PICTURES = set("scenes shaderow camera weather nursery routine cabin lightcrack doorplan teststrip filmleader soundbar roadsign daybill pixelsky reachring glowtubes");
/** Faces the rule calls pictures that are plain facts. */
const PLAIN = set("dimmer garagedoor bolt room heatpull shade shadebuttons fan heater rocker push printer plants knob trashday car keypins moonshade cheaphills monthquilt familylines");
/** Only their own drawing says it. */
const OWN = set("roundlight lightlevels lightcolors roomlights letin alldoors climode heatpresets heatrooms shadestops fanspeeds fanlight camact energy onfor fourkeys guestwifi tvrockers inputs keys apps still head litwords");

/** The family's own word first: `pictures`, or an entry in `plain`. */
export function liveDressWay(face: LiveFace, family?: LiveFamily): LiveDressWay {
  if (family?.pictures?.includes(face.id) === true) return "picture";
  if (family?.plain !== undefined && Object.hasOwn(family.plain, face.id)) return "plain";
  if (OWN.has(face.id)) return "own";
  if (PLAIN.has(face.id)) return "plain";
  return PICTURES.has(face.id) || PICTURED.has((face as { feel?: unknown }).feel) ? "picture" : "plain";
}
