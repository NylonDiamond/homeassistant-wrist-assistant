// The stills of the new looks of machines, cars, garden and health (19). They
// come when a tile first wants one (`looks/index.ts`), so nothing in the first
// load may import this file.

import type { LiveFamily } from "../kit.js";
import { CAR_LOOK_STYLES, carStills } from "./machines-car.js";
import { GARDEN_STYLES, gardenStills } from "./machines-garden.js";
import { HEALTH_STYLES, healthStills } from "./machines-health.js";
import { HOME_STYLES, homeStills } from "./machines-home.js";
import { KITCHEN_STYLES, kitchenStills } from "./machines-kitchen.js";

const stills = { ...kitchenStills, ...homeStills, ...carStills, ...gardenStills, ...healthStills };
const faces = Object.keys(stills);
const k = `:is(${faces.map((face) => `.k-${face}`).join(",")})`;

export const machinesLooks: LiveFamily = {
  stills,
  // Each fills its tile with a thing or a place, so a style keeps it. The app
  // says the same (`LiveMachinesLook.isPicture`).
  pictures: faces,
  // The three on the plain dark tile bring its dark along into a light style.
  styles: `
${k} .art{position:absolute;left:0;top:0;width:calc(100% + 1px);height:calc(100% + 1px);display:block}
${k} .foot{position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(transparent,#000000a8)}.wx ${k} .foot{height:44px}
${k}.na>.art,${k}.na>:not(.pad,.lb) .art{filter:grayscale(1) brightness(.8)}
.dx-pic :is(.k-robotmood,.k-flipkey,.k-weeklids){background:linear-gradient(155deg,#35353b,#212125)}
${KITCHEN_STYLES}${HOME_STYLES}${CAR_LOOK_STYLES}${GARDEN_STYLES}${HEALTH_STYLES}`,
};
