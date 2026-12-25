// The stills of the new looks of climate (11). They come when a tile first wants
// one (`looks/index.ts`), so nothing in the first load may import this file. The
// drawings are in the `climate-*.ts` beside it.

import type { LiveFamily } from "../kit.js";
import { airStills, airStyles } from "./climate-air.js";
import { partStyles } from "./climate-parts.js";
import { roomPlain, roomStills, roomStyles } from "./climate-room.js";
import { sceneStills, sceneStyles } from "./climate-scenes.js";

const stills = { ...roomStills, ...airStills, ...sceneStills };

// These have white words and no ground of their own. In a light whole style they
// would be white on paper, so there they stand on a dark one.
const NO_GROUND = ["galileo", "cozycat", "glasskettle", "heatclothes", "teststrip"];
const dressedGround = `:is(.root.dx-pic,.dx-pic.dx) .tile:is(${NO_GROUND.map((id) => `.k-${id}`).join(",")}){background:linear-gradient(155deg,#35353b,#212125)}`;

export const climateLooks: LiveFamily = {
  stills,
  plain: roomPlain,
  styles: `${partStyles(`:is(${Object.keys(stills).map((id) => `.k-${id}`).join(",")})`)}${roomStyles}${airStyles}${sceneStyles}${dressedGround}`,
};
