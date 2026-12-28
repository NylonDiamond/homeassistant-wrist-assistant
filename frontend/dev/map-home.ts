// The made-up home of `map-harness.html`: ten furnished rooms on one floor, or
// every kind of thing the map knows, one of each on one big floor.

import type { HassEntityState } from "../src/ha-api.js";
import { HOME_MAP_FURNITURE } from "../src/home-map/furniture.js";
import type { HomeMapDocument, HomeMapObject, HomeMapOpening, HomeMapPin, HomeMapRoom, HomePoint } from "../src/home-map/model.js";

const id = (n: number) => `5A3E0C2A-1D3F-4A8B-9C6D-${String(n).padStart(12, "0")}`;
const H = 2.5;

type Thing = [what: string, x: number, y: number, turn?: number, more?: Partial<HomeMapObject>];

/** A thing by its catalog piece, at the piece's own size, or by its kind. */
function thing([what, x, y, turn = 0, more = {}]: Thing): HomeMapObject {
  const piece = HOME_MAP_FURNITURE.pieces.find((p) => p.id === what);
  const lift = (piece as { lift?: number } | undefined)?.lift;
  return {
    kind: piece?.kind ?? what,
    ...(piece === undefined ? {} : { model: piece.id }),
    c: [x, y],
    size: [...(piece?.size ?? [0.6, 0.6, 0.85])] as [number, number, number],
    turn,
    ...(typeof lift === "number" && lift > 0 ? { lift } : {}),
    ...more,
  };
}

const wall = (a: HomePoint, b: HomePoint) => ({ a, b, t: 0.1 });
const door = (a: HomePoint, b: HomePoint, more: Partial<HomeMapOpening> = {}): HomeMapOpening => ({ kind: "door", a, b, z0: 0, z1: 2.05, ...more });
const pane = (a: HomePoint, b: HomePoint, z0 = 0.9): HomeMapOpening => ({ kind: "window", a, b, z0, z1: 2.1 });

function room(n: number, name: string, areaId: string, outline: HomePoint[], openings: HomeMapOpening[], things: Thing[], more: Partial<HomeMapRoom> = {}): HomeMapRoom {
  return {
    id: id(n), name, areaId, outline, height: H,
    walls: outline.map((p, i) => wall(p, outline[(i + 1) % outline.length]!)),
    openings, objects: things.map(thing), ...more,
  };
}
const box = (x0: number, y0: number, x1: number, y1: number): HomePoint[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function rooms(): HomeMapRoom[] {
  return [
    room(1, "Bedroom", "bedroom", box(0, 0, 4.6, 4), [pane([0, 1.2], [0, 2.8]), pane([3.3, 0], [4.2, 0]), door([3.4, 4], [4.2, 4])], [
      ["bedDouble", 2, 1.05], ["cabinetBedDrawer", 0.85, 0.3], ["cabinetBedDrawer", 3.12, 0.3],
      ["bookcaseClosedWide", 1.2, 3.72, 180, { size: [1.5, 0.45, 0.85] }], ["lampRoundTable", 0.85, 0.3, 0, { lift: 0.49, device: id(101) }], ["pottedPlant", 0.4, 3.6],
    ]),
    room(2, "Bathroom", "bathroom", box(4.6, 0, 7.2, 4), [pane([5.4, 0], [6.2, 0], 1.2), door([5.2, 4], [6, 4])], [
      ["bathtub", 5.95, 0.5], ["toilet", 6.85, 1.8, -90], ["bathroomCabinetDrawer", 4.95, 2.4, 90, { size: [1.2, 0.55, 0.85] }],
      ["bathroomMirror", 4.7, 2.4, 90, { lift: 1.1 }], ["showerRound", 6.7, 3.3, -90],
    ]),
    room(3, "Office", "office", box(7.2, 0, 10.4, 4), [pane([8.1, 0], [9.5, 0]), door([7.6, 4], [8.4, 4])], [
      ["desk", 8.8, 0.7, 0], ["chairDesk", 8.8, 1.4, 180], ["computerScreen", 8.8, 0.6, 0, { lift: 0.73 }], ["loungeChair", 9.8, 3.1, -135],
      ["bookcaseOpen", 7.5, 2.4, 90], ["lampSquareFloor", 9.95, 2.1],
    ]),
    room(4, "Kids room", "kids", box(10.4, 0, 14, 4), [pane([14, 1.2], [14, 2.8]), door([10.4, 2.9], [10.4, 3.7])], [
      ["bedBunk", 13.3, 1, 0], ["rugRound", 12, 2.2], ["bookcaseOpenLow", 10.8, 0.4], ["deskCorner", 11.3, 3.1, 180, { size: [1.2, 1.2, 0.63] }], ["chair", 12.4, 2.6, 180], ["cardboardBoxOpen", 12.1, 0.4],
    ], { finish: "carpet", floorColor: "#93A1A8", wallColor: "#D9BBAE" }),
    room(5, "Hall", "hall", box(0, 4, 11, 5.6), [door([0, 4.4], [0, 5.3]), { kind: "opening", a: [2, 5.6], b: [3.6, 5.6], z0: 0, z1: 2.2 }], [
      ["sideTableDrawers", 1.6, 4.3, 0], ["coatRackStanding", 0.5, 4.3], ["rugDoormat", 0.5, 4.95, 90],
      ["radio", 1.6, 4.3, 0, { lift: 0.72 }], ["purifier", 10.6, 4.4, 0, { size: [0.3, 0.3, 0.6] }],
    ]),
    room(6, "Laundry", "laundry", box(11, 4, 14, 6.2), [door([11, 4.6], [11, 5.4])], [
      ["washer", 12.4, 4.4, 0], ["dryer", 13.1, 4.4, 0], ["bookcaseClosedDoors", 13.6, 5.7, -90], ["trashcan", 11.4, 5.9, 180],
    ]),
    room(7, "Living room", "living_room", box(0, 5.6, 5.6, 10.6), [pane([0, 7], [0, 9.2], 0.4), pane([1.8, 10.6], [3.8, 10.6]), { kind: "opening", a: [5.6, 7.4], b: [5.6, 9], z0: 0, z1: 2.2 }], [
      ["loungeSofaLong", 2.8, 9.4, 180, { size: [2.6, 1.6, 0.85] }], ["loungeChair", 0.8, 6.9, 45], ["tableCoffee", 2.8, 7.9], ["rugRectangle", 2.8, 7.9, 0, { size: [2.8, 1.9, 0.01] }],
      ["cabinetTelevision", 4.4, 5.95, 0], ["televisionModern", 4.4, 5.92, 0, { lift: 0.62, device: id(110) }], ["lampRoundFloor", 5.1, 10.1, 0, { device: id(102) }],
      ["speaker", 5.35, 6.6, -90], ["pottedPlant", 0.45, 10.1], ["loungeSofaOttoman", 1.1, 8.6],
    ]),
    room(8, "Dining room", "dining_room", box(5.6, 5.6, 9, 10.6), [pane([6.4, 10.6], [8.2, 10.6], 0.4), { kind: "opening", a: [9, 7.6], b: [9, 9.2], z0: 0, z1: 2.2 }, door([6.6, 5.6], [7.4, 5.6])], [
      ["table", 7.3, 8, 90, { size: [2, 0.95, 0.75] }], ["chairCushion", 6.6, 7.5, 90], ["chairCushion", 6.6, 8.5, 90], ["chairCushion", 8, 7.5, -90], ["chairCushion", 8, 8.5, -90],
      ["bookcaseClosedWide", 5.95, 6.5, 90], ["lampSquareCeiling", 7.3, 8, 0, { lift: 1.54, device: id(103) }], ["plantSmall2", 5.95, 6.5, 0, { lift: 1.38 }],
    ]),
    room(9, "Kitchen", "kitchen", [[9, 5.6], [11, 5.6], [11, 6.2], [14, 6.2], [14, 10.6], [9, 10.6]], [pane([11.4, 10.6], [12.8, 10.6], 1.1), pane([14, 7.4], [14, 8.4], 1.1), door([9.4, 5.6], [10.2, 5.6])], [
      ["kitchenFridgeLarge", 13.55, 6.65, -90], ["kitchenStove", 13.6, 8.9, -90, { size: [0.75, 0.65, 0.9] }], ["hoodModern", 13.7, 8.9, -90, { lift: 1.5 }],
      ["kitchenSink", 12, 10.27, 180, { size: [0.8, 0.65, 0.9] }], ["dishwasher", 12.75, 10.27, 180, { size: [0.6, 0.62, 0.87] }], ["kitchenCabinetDrawer", 11.3, 10.27, 180, { size: [0.6, 0.63, 0.9] }],
      ["kitchenCabinet", 10.7, 10.27, 180, { size: [0.6, 0.63, 0.9] }], ["kitchenCoffeeMachine", 11.3, 10.3, 180, { lift: 0.9 }], ["toaster", 10.7, 10.3, 180, { lift: 0.9 }],
      ["kitchenBar", 11.6, 8.2, 90, { size: [1.8, 0.8, 0.95] }], ["stoolBar", 10.85, 7.8, 90], ["stoolBar", 10.85, 8.6, 90], ["kitchenCabinetUpperDouble", 10.9, 10.4, 180, { lift: 1.45 }],
      ["oven", 13.6, 9.75, -90, { size: [0.6, 0.6, 0.9] }],
    ]),
    room(10, "Guest room", "guest_room", box(14, 0, 17.4, 4), [pane([15, 0], [16.4, 0]), door([14, 3], [14, 3.8])], [
      ["bedSingle", 16.7, 1.1], ["cabinetBed", 15.85, 0.35], ["lampSquareTable", 15.85, 0.35, 0, { lift: 0.44 }], ["loungeDesignChair", 14.7, 2, 90], ["stairs", 16.4, 3.5, -90, { size: [0.8, 1.7, 1] }],
    ]),
  ];
}

const pin = (n: number, entityId: string, roomN: number, at: [number, number, number], more: Partial<HomeMapPin> = {}): HomeMapPin => ({ id: id(n), entityId, roomId: id(roomN), at, ...more });

/** The ten rooms. */
export function sampleHome(): HomeMapDocument {
  return {
    v: 1,
    floors: [
      {
        id: id(1000), name: "Ground floor", story: 0, rooms: rooms(),
        pins: [
          pin(101, "light.bedside", 1, [0.85, 0.3, 0.9]), pin(102, "light.living_lamp", 7, [5.1, 10.1, 1.6]), pin(103, "light.dining", 8, [7.3, 8, 1.6]),
          pin(104, "light.kitchen", 9, [11.6, 8.2, 2.4], { icon: "ceiling" }), pin(105, "light.hall", 5, [5.4, 4.8, 2.4], { icon: "ceiling" }), pin(106, "light.bathroom", 2, [5.9, 2.2, 2.4], { icon: "ceiling" }),
          pin(107, "light.office", 3, [9.95, 2.1, 1.6]), pin(108, "light.kids", 4, [12.2, 2, 2.4], { icon: "ceiling" }), pin(109, "climate.home", 5, [3.6, 4.1, 1.4]), pin(110, "media_player.tv", 7, [4.4, 5.92, 1]),
        ],
      },
      { id: id(1001), name: "Upper floor", story: 1, rooms: [room(20, "Loft", "loft", box(0, 0, 6, 5), [pane([2, 0], [4, 0])], [["bedDouble", 3, 1.05]])], pins: [] },
    ],
  };
}

const EXTRA_KINDS = ["oven", "dishwasher", "washerDryer", "fireplace", "purifier", "airPurifier", "fan", "printer", "kettle", "heater", "vacuum", "aquarium", "unknownThing"];

/** Every piece of the catalog and the kinds with none, one of each. */
export function kindsHome(): HomeMapDocument {
  const all = [...HOME_MAP_FURNITURE.pieces.map((p) => p.id), ...EXTRA_KINDS];
  const across = 12, step = 2.6;
  const deep = Math.ceil(all.length / across);
  const things: Thing[] = all.map((what, i) => [what, (i % across + 0.5) * step, (Math.floor(i / across) + 0.5) * step, 0, { lift: undefined } as unknown as Partial<HomeMapObject>]);
  for (const t of things) delete t[4];
  const objects = things.map(thing).map(({ lift: _lift, ...rest }) => rest);
  return { v: 1, floors: [{ id: id(1000), name: "Every kind", story: 0, rooms: [{ ...room(1, "Every kind", "all", box(0, 0, across * step, deep * step), [], []), objects }], pins: [] }] };
}

const AT = "2026-10-01T09:00:00Z";
const state = (entity_id: string, value: string, attributes: Record<string, unknown>): HassEntityState => ({ entity_id, state: value, attributes, last_changed: AT, last_updated: AT });

/** What the home's devices say, `lit` for the lamps on. */
export function sampleStates(lit: boolean): Record<string, HassEntityState> {
  const lamps: [string, string, number?][] = [
    ["light.bedside", "Bedside lamp", 180], ["light.living_lamp", "Living room lamp", 255], ["light.dining", "Dining light", 230], ["light.kitchen", "Kitchen light", 255],
    ["light.hall", "Hall light", 160], ["light.bathroom", "Bathroom light"], ["light.office", "Office lamp", 200], ["light.kids", "Kids room light"],
  ];
  return Object.fromEntries([
    ...lamps.map(([entity, name, level]) => state(entity, lit && level !== undefined ? "on" : "off", { friendly_name: name, supported_color_modes: ["color_temp"], ...(lit && level !== undefined ? { brightness: level, color_temp_kelvin: 2700 } : {}) })),
    state("climate.home", "heat", { friendly_name: "Thermostat", current_temperature: 20.5, temperature: 21, unit_of_measurement: "°C" }),
    state("media_player.tv", "playing", { friendly_name: "TV" }),
    state("sun.sun", "above_horizon", { friendly_name: "Sun", elevation: 42, azimuth: 160 }),
  ].map((s) => [s.entity_id, s]));
}
