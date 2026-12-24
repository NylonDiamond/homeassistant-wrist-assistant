// The stills of cameras, who is at the door, people, doors, what is still open. The mock's drawings are in 30-camera-people-doors.js.

import type { LiveFamily } from "./kit.js";
import { plainStill } from "./plain.js";

export const cameraFamily: LiveFamily = {
  stills: {
    camera: plainStill,
    camact: plainStill,
    camlog: plainStill,
    person: plainStill,
    map: plainStill,
    opening: plainStill,
    still: plainStill,
  },
  styles: "",
};
