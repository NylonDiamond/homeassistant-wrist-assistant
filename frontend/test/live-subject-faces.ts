// The faces of the new subjects (boards 53 and on) come into the table one
// lane after another, and the six pages made of them (boards 80 to 85) name
// them all from the start. A page that names a face the table does not have yet
// is in `PAGES_THAT_WAIT`, and the tests of all pages leave it out; it is empty
// once they are all there. `live-pages-subjects-after-merge.test.ts` says which.

import raw from "../src/watch-pages/live-tiles.json";
import { LIVE_PAGES, liveFace } from "../src/watch-pages/live-tiles.js";

export const FACES_THAT_WAIT: readonly string[] = [...new Set(LIVE_PAGES.filter((page) => page.board >= 80)
  .flatMap((page) => [...page.faces.iphone, ...page.faces.watch])
  .filter((id) => liveFace(id) === undefined && !(id in raw.plain)))];

export const PAGES_THAT_WAIT: ReadonlySet<string> = new Set(LIVE_PAGES
  .filter((page) => [...page.faces.iphone, ...page.faces.watch].some((id) => FACES_THAT_WAIT.includes(id)))
  .map((page) => page.id));
