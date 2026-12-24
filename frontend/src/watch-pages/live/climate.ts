// The stills of climate, heating modes, numbers, choices, humidifier, water heater, watering. The mock's drawings are in 20-climate-number.js, 10-room-shade-fan.js.

import type { LiveFamily } from "./kit.js";
import { plainStill } from "./plain.js";

export const climateFamily: LiveFamily = {
  stills: {
    climate: plainStill,
    climode: plainStill,
    number: plainStill,
    select: plainStill,
    humid: plainStill,
    heater: plainStill,
    valve: plainStill,
  },
  styles: "",
};
