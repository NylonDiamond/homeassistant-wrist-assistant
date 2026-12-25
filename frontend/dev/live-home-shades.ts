// What the demo home has more of for the stills in live/shades.ts.

import type { Row } from "./live-home.js";

const shade = (current_position: number, device_class = "shade", supported_features = 15) => ({ device_class, current_position, supported_features });

export const SHADES_ROWS: readonly Row[] = [
  ["cover.bedroom_shade", "open", "Bedroom Shade", shade(58), "bedroom"],
  ["cover.kitchen_shade", "open", "Kitchen Shade", shade(58), "kitchen"],
  ["cover.bathroom_shade", "open", "Bathroom Shade", shade(50)],
  ["cover.living_room_curtains", "open", "Living Room Curtains", shade(46, "curtain"), "living"],
  ["cover.patio_awning", "open", "Patio Awning", shade(70, "awning")],
  ["cover.window_left", "open", "Left Window", shade(30), "living_room"],
  ["cover.window_middle", "open", "Middle Window", shade(72), "living_room"],
  ["cover.window_right", "open", "Right Window", shade(30), "living_room"],
];
