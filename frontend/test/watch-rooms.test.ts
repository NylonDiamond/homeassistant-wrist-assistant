// The Rooms editor: the rules against the app's table (`room-rules.json`,
// written by the app's RoomRulesTableTests), the key writes it makes, the
// room list, the save and its merge on a conflict, the draft, the route and
// the cards.

import { describe, expect, it } from "vitest";

import type { HassLike, OwnerSummary, WatchConfigRecord } from "../src/ha-api.js";
import { RoomsDraft, saveRoomsDraft, takeRoomsRecord, forgetRoomsDraft } from "../src/watch-rooms/draft.js";
import {
  WATCH_ROOMS_PATH,
  isWatchRoomsRoute,
  watchRoomsRouteOwner,
  watchRoomsUrl,
} from "../src/watch-rooms/hook.js";
import {
  type BehaviorDocument,
  HOME_ROOMS_MAIN_HOUSE_TEXT,
  aimWrites,
  applyRoomEdits,
  areasFromHass,
  areasFromReply,
  floorsFromReply,
  clearSensorWrites,
  fallbackChoice,
  fallbackWrites,
  historyFromReply,
  mergeRoomList,
  pointSwitchWrites,
  readRooms,
  removeRoomWrites,
  roomDirtyKeys,
  roomIsListed,
  roomPage,
  roomPageChoices,
  roomPageWrites,
  roomSwitchTrigger,
  roomSwitchingOn,
  roomZones,
  roomZonesWrites,
  roomsSaveNote,
  saveRooms,
  sensorWrites,
  switchingWritesFor,
  triggerWrites,
  withRoomWrites,
} from "../src/watch-rooms/model.js";
import {
  type PointRooms,
  type PointZone,
  POINT_CONTROL_DOMAINS,
  ROOM_KEYS,
  ROOM_RULES,
  STAY_ON_CURRENT_PAGE,
  cleanZones,
  compassPoint,
  decodeZones,
  encodeZones,
  isRoomValue,
  normalizedRoomKey,
  roomFromState,
  wrapHeading,
} from "../src/watch-rooms/rules.js";
import { type RoomsViewHost, AIM_LABEL, BERMUDA_PITCH, BERMUDA_URL, HEADING_HELP_DETAIL, NO_SENSOR_TEXT, headingAt, foldedListLine, introShown, introSteps, isBermudaSensor, listUnused, pointSensorLine, listedRooms, offeredAreas, pickedRoom, pointSummary, renderRoomsBody, roomGroups, roomPointLine, roomsViewStyles, rulesOffLine, sensorReading, switchingLine } from "../src/watch-rooms/view.js";
import { phonePagesLayout } from "../src/phone-frame.js";

const flat = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? String(v) : "";
};

const roomsObject = (rooms: PointRooms): Record<string, PointZone[]> => Object.fromEntries(rooms);

const KITCHEN_PAGE = "6F1C2A10-0000-4000-8000-000000000001";
const DEN_PAGE = "6F1C2A10-0000-4000-8000-000000000002";

/** A behavior document as the phone writes one, with keys this editor never
 * touches and its own keys set. */
function behavior(extra: BehaviorDocument = {}): BehaviorDocument {
  return {
    crownSensitivity: "Normal",
    crownSwitchesPages: false,
    doubleTapSpeed: "Fast",
    hapticIntensity: "Medium",
    motionGestureActionsJSON: "{\"Twist Clockwise\":\"Toggle Aimed Entity\"}",
    pendingAnimationDisabledDomains: ["light", "switch"],
    someKeyFromANewerApp: { nested: [1, 2, 3] },
    roomQuickJumpSourceEntityId: "sensor.watch_area",
    roomQuickJumpEnabled: false,
    roomAutoSwitchEnabled: true,
    roomQuickJumpMappings: { kitchen: KITCHEN_PAGE, "Living-Room": DEN_PAGE },
    pointControlRoomMappingsJSON: "{\"kitchen\":[{\"centerHeading\":90,\"entityId\":\"light.kitchen\",\"label\":\"Pendant \\/ Bar\"}]}",
    topSectionDoubleTapAction: "Disabled",
    handGestureAction: "Refresh",
    schemaVersion: 1,
    ...extra,
  };
}

/** The document after some writes, the way a save would send it. */
function after(doc: BehaviorDocument, writes: ReadonlyMap<string, unknown>): BehaviorDocument {
  return applyRoomEdits(doc, withRoomWrites(doc, new Map(), writes));
}

function switchingState(doc: BehaviorDocument): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of ROOM_RULES.switching.keys) if (Object.hasOwn(doc, key)) out[key] = doc[key];
  return out;
}

describe("the rules match the app's table", () => {
  it("normalizes every room name as the watch does", () => {
    expect(ROOM_RULES.normalize.cases.length).toBeGreaterThan(10);
    for (const c of ROOM_RULES.normalize.cases) expect(normalizedRoomKey(c.input), JSON.stringify(c.input)).toBe(c.key);
  });

  it("tells a room from a state that is not one", () => {
    for (const c of ROOM_RULES.roomValue.cases) expect(isRoomValue(c.input), JSON.stringify(c.input)).toBe(c.room);
  });

  it("makes each When to Switch write, the switch and the sensor clear as the phone does", () => {
    expect(ROOM_RULES.switching.cases.length).toBe(36);
    for (const c of ROOM_RULES.switching.cases) {
      const doc = behavior();
      for (const key of ROOM_RULES.switching.keys) delete doc[key];
      Object.assign(doc, c.before);
      const writes = c.op.trigger !== undefined ? triggerWrites(doc, c.op.trigger)
        : c.op.switch !== undefined ? switchingWritesFor(doc, c.op.switch)
          : clearSensorWrites(doc);
      const out = after(doc, writes);
      expect(switchingState(out), JSON.stringify(c)).toEqual(c.after);
      // Nothing outside the five keys moves.
      for (const key of Object.keys(doc)) if (!ROOM_RULES.switching.keys.includes(key)) expect(out[key]).toEqual(doc[key]);
    }
  });

  it("reads Switch pages by room and When as the phone shows them", () => {
    for (const c of ROOM_RULES.switching.readCases) {
      expect(roomSwitchingOn(c.document), JSON.stringify(c)).toBe(c.on);
      expect(roomSwitchTrigger(c.document), JSON.stringify(c)).toBe(c.trigger);
    }
  });

  it("cleans the point control rooms as the phone does", () => {
    for (const c of ROOM_RULES.zones.cleanCases) {
      const cleaned = cleanZones(Object.entries(c.input));
      expect(cleaned === undefined ? null : roomsObject(cleaned), JSON.stringify(c.input)).toEqual(c.output);
    }
  });

  it("encodes rooms to a string that says what the phone's does, slashes and all", () => {
    for (const c of ROOM_RULES.zones.encodeCases) {
      const json = encodeZones(Object.entries(c.rooms));
      expect(JSON.parse(json)).toEqual(c.parsed);
      expect(json.includes("\\/")).toBe(c.slashEscaped);
    }
  });

  it("decodes a stored string as the phone and the watch do", () => {
    for (const c of ROOM_RULES.zones.decodeCases) {
      const read = decodeZones(c.json);
      expect(read.ok ? roomsObject(read.rooms) : {}, c.json).toEqual(c.rooms);
    }
  });

  it("offers the phone's point control domains and keeps the sentinel", () => {
    expect(POINT_CONTROL_DOMAINS).toEqual(["light", "switch", "fan", "cover", "scene", "script", "climate", "media_player", "lock", "input_boolean"]);
    expect(ROOM_RULES.fallback.stay).toBe("__stay__");
    expect(ROOM_RULES.fallback.firstAvailable).toBeNull();
  });
});

describe("reading a room from the sensor", () => {
  it("takes a state, else location_name, and a person's state only", () => {
    expect(roomFromState("sensor.area", { state: "Kitchen", attributes: {} })).toBe("Kitchen");
    expect(roomFromState("device_tracker.watch", { state: "home", attributes: { location_name: "Office" } })).toBe("Office");
    expect(roomFromState("person.jesse", { state: "home", attributes: { location_name: "Office" } })).toBeUndefined();
    expect(roomFromState("person.jesse", { state: "Garden", attributes: {} })).toBe("Garden");
    expect(roomFromState("sensor.area", { state: "unknown", attributes: {} })).toBeUndefined();
    expect(roomFromState("sensor.area", undefined)).toBeUndefined();
  });

  it("says what the sensor reads now", () => {
    const hass = { states: { "sensor.area": { state: "Living Room", attributes: {} }, "sensor.off": { state: "unavailable", attributes: {} } } } as unknown as HassLike;
    expect(sensorReading(hass, "sensor.area")).toEqual({ line: "Now in Living Room.", tone: "ok" });
    expect(sensorReading(hass, "sensor.off").tone).toBe("warn");
    expect(sensorReading(hass, "sensor.gone").line).toContain("no entity");
    expect(sensorReading(hass, "").tone).toBe("none");
  });
});

describe("a load and a save with no edit", () => {
  it("gives the very document that was read", () => {
    const doc = behavior();
    const bytes = JSON.stringify(doc);
    expect(JSON.stringify(applyRoomEdits(doc, new Map()))).toBe(bytes);
    const draft = new RoomsDraft(doc, 4);
    expect(draft.dirty).toBe(false);
    expect(JSON.stringify(draft.effective)).toBe(bytes);
    expect(roomDirtyKeys(doc, new Map())).toEqual([]);
  });

  it("drops an edit set back to what is stored, and never writes null", () => {
    const doc = behavior();
    let edits = withRoomWrites(doc, new Map(), pointSwitchWrites("pointControlTapToToggle", true));
    expect(roomDirtyKeys(doc, edits)).toEqual(["pointControlTapToToggle"]);
    edits = withRoomWrites(doc, edits, pointSwitchWrites("pointControlTapToToggle", false));
    expect(edits.has("pointControlTapToToggle")).toBe(false);
    // An absent switch reads as off; turning it off writes nothing.
    expect(withRoomWrites(doc, new Map(), new Map([["pointControlTapToToggle", undefined]])).size).toBe(0);
    const cleared = after(doc, sensorWrites(doc, ""));
    expect(JSON.stringify(cleared)).not.toContain("null");
    expect(Object.hasOwn(cleared, "roomQuickJumpSourceEntityId")).toBe(false);
  });

  it("reads how point control aims, face when absent or anything else", () => {
    expect(ROOM_KEYS.aim).toBe("pointControlAim");
    expect(ROOM_RULES.pointControl.aim.key).toBe(ROOM_KEYS.aim);
    expect(ROOM_RULES.pointControl.aim.absent).toBe("face");
    expect(ROOM_RULES.pointControl.aim.options.map((o) => [o.value, o.label])).toEqual([["face", "Raise Wrist"], ["point", "Point Finger"]]);
    expect(readRooms(behavior()).aim).toBe("face");
    expect(readRooms(behavior({ pointControlAim: "point" })).aim).toBe("point");
    for (const odd of ["face", "Point", "arm", "", 1, true, null]) expect(readRooms(behavior({ pointControlAim: odd })).aim).toBe("face");
  });

  it("writes Point Finger and removes the key for Raise Wrist", () => {
    expect([...aimWrites("point")]).toEqual([["pointControlAim", "point"]]);
    expect([...aimWrites("face")]).toEqual([["pointControlAim", undefined]]);
    const doc = behavior();
    const pointed = after(doc, aimWrites("point"));
    expect(pointed.pointControlAim).toBe("point");
    expect(Object.hasOwn(after(pointed, aimWrites("face")), "pointControlAim")).toBe(false);
    // Raise Wrist on a document without the key is no edit.
    expect(withRoomWrites(doc, new Map(), aimWrites("face")).size).toBe(0);
    let edits = withRoomWrites(doc, new Map(), aimWrites("point"));
    expect(roomDirtyKeys(doc, edits)).toEqual(["pointControlAim"]);
    edits = withRoomWrites(doc, edits, aimWrites("face"));
    expect(edits.size).toBe(0);
  });

  it("keeps a key it does not know through an edit", () => {
    const doc = behavior();
    const out = after(doc, pointSwitchWrites("pointControlLiveTile", true));
    expect(out.someKeyFromANewerApp).toEqual({ nested: [1, 2, 3] });
    expect(out.motionGestureActionsJSON).toBe(doc.motionGestureActionsJSON);
    expect(out.pointControlLiveTile).toBe(true);
  });
});

describe("the writes", () => {
  it("picks a sensor by writing its id only", () => {
    const doc = behavior();
    expect([...sensorWrites(doc, " sensor.bermuda_area ")]).toEqual([["roomQuickJumpSourceEntityId", "sensor.bermuda_area"]]);
  });

  it("clears the sensor, turning off auto switch and any Room Jump gesture", () => {
    const doc = behavior({ handGestureAction: "Room Jump", topSectionDoubleTapAction: "Room Jump", roomAutoSwitchEnabled: true });
    const out = after(doc, sensorWrites(doc, ""));
    expect(out.roomAutoSwitchEnabled).toBe(false);
    expect(out.roomQuickJumpEnabled).toBe(false);
    expect(out.handGestureAction).toBe("Refresh");
    expect(out.topSectionDoubleTapAction).toBe("Disabled");
    expect(readRooms(out).switching).toBe(false);
  });

  it("writes each When as the phone does, the old quick jump always off", () => {
    const doc = behavior({ roomQuickJumpEnabled: true, roomAutoSwitchEnabled: false });
    const auto = after(doc, triggerWrites(doc, "Automatic"));
    expect([auto.roomAutoSwitchEnabled, auto.roomQuickJumpEnabled, auto.handGestureAction]).toEqual([true, false, "Refresh"]);
    const top = after(doc, triggerWrites(doc, "Double-Tap Top"));
    expect([top.roomAutoSwitchEnabled, top.topSectionDoubleTapAction, top.handGestureAction]).toEqual([false, "Room Jump", "Refresh"]);
    const pinch = after(top, triggerWrites(top, "Double Pinch"));
    expect([pinch.roomAutoSwitchEnabled, pinch.topSectionDoubleTapAction, pinch.handGestureAction]).toEqual([false, "Disabled", "Room Jump"]);
    expect(readRooms(pinch).trigger).toBe("Double Pinch");
  });

  it("stores each fallback", () => {
    const doc = behavior({ roomQuickJumpFallbackPageId: DEN_PAGE });
    expect(after(doc, fallbackWrites("__stay__")).roomQuickJumpFallbackPageId).toBe("__stay__");
    expect(Object.hasOwn(after(doc, fallbackWrites("")), "roomQuickJumpFallbackPageId")).toBe(false);
    expect(after(behavior(), fallbackWrites(KITCHEN_PAGE)).roomQuickJumpFallbackPageId).toBe(KITCHEN_PAGE);
    expect(fallbackChoice("")).toBe("first");
    expect(fallbackChoice("__stay__")).toBe("stay");
    expect(fallbackChoice(DEN_PAGE)).toBe("page");
    expect(readRooms(behavior({ roomQuickJumpFallbackPageId: " __stay__ " })).fallback).toBe("__stay__");
  });

  it("adds, changes and removes a room's page under its normalized name", () => {
    const doc = behavior();
    const view = readRooms(doc);
    expect(roomPage(view, "living room")).toBe(DEN_PAGE);
    // Changing a room stored under another spelling moves it to the normalized name.
    const changed = after(doc, roomPageWrites(doc, "living room", KITCHEN_PAGE));
    expect(changed.roomQuickJumpMappings).toEqual({ kitchen: KITCHEN_PAGE, "living room": KITCHEN_PAGE });
    const added = after(doc, roomPageWrites(doc, "office", DEN_PAGE));
    expect((added.roomQuickJumpMappings as Record<string, string>).office).toBe(DEN_PAGE);
    const removed = after(doc, roomPageWrites(doc, "kitchen", ""));
    expect(removed.roomQuickJumpMappings).toEqual({ "Living-Room": DEN_PAGE });
    const none = after(removed, roomPageWrites(removed, "living room", ""));
    expect(Object.hasOwn(none, "roomQuickJumpMappings")).toBe(false);
  });

  it("changes a room's targets and writes the string again only when it says something new", () => {
    const doc = behavior();
    const view = readRooms(doc);
    expect(view.zones.ok).toBe(true);
    if (!view.zones.ok) return;
    const zones = roomZones(view.zones.rooms, "kitchen");
    expect(zones).toEqual([{ entityId: "light.kitchen", centerHeading: 90, label: "Pendant / Bar" }]);
    // The same targets: nothing to write, the stored bytes stay.
    expect(roomZonesWrites(doc, "kitchen", zones)?.size).toBe(0);
    const turned = after(doc, roomZonesWrites(doc, "kitchen", [{ ...zones[0]!, centerHeading: 270 }])!);
    expect(turned.pointControlRoomMappingsJSON).toBe("{\"kitchen\":[{\"entityId\":\"light.kitchen\",\"centerHeading\":270,\"label\":\"Pendant \\/ Bar\"}]}");
    const two = after(doc, roomZonesWrites(doc, "den", [{ entityId: "fan.den", centerHeading: 10 }])!);
    expect(decodeZones(two.pointControlRoomMappingsJSON)).toEqual({ ok: true, rooms: [
      ["kitchen", zones],
      ["den", [{ entityId: "fan.den", centerHeading: 10 }]],
    ] });
    // The last target out of one of two rooms keeps that room, as the phone does.
    const emptied = decodeZones(after(two, roomZonesWrites(two, "den", [])!).pointControlRoomMappingsJSON);
    expect(emptied.ok && roomsObject(emptied.rooms)).toEqual({ kitchen: zones, den: [] });
    // No target left anywhere: no key at all.
    const gone = after(doc, roomZonesWrites(doc, "kitchen", [])!);
    expect(Object.hasOwn(gone, "pointControlRoomMappingsJSON")).toBe(false);
  });

  it("folds a room stored under another spelling into its normalized name", () => {
    const doc = behavior({ pointControlRoomMappingsJSON: "{\"living-room\":[{\"entityId\":\"light.a\",\"centerHeading\":0}]}" });
    const read = readRooms(doc).zones;
    expect(read.ok && roomZones(read.rooms, "living room")).toEqual([{ entityId: "light.a", centerHeading: 0 }]);
    const out = after(doc, roomZonesWrites(doc, "living room", [{ entityId: "light.a", centerHeading: 45 }])!);
    expect(out.pointControlRoomMappingsJSON).toBe("{\"living room\":[{\"entityId\":\"light.a\",\"centerHeading\":45}]}");
  });

  it("writes nothing over targets it cannot read", () => {
    const doc = behavior({ pointControlRoomMappingsJSON: "{\"den\":[{\"entityId\":\"light.a\"}]}" });
    expect(readRooms(doc).zones.ok).toBe(false);
    expect(roomZonesWrites(doc, "den", [])).toBeUndefined();
  });

  it("keeps headings whole degrees from 0 to 359", () => {
    expect(wrapHeading(360)).toBe(0);
    expect(wrapHeading(-1)).toBe(359);
    expect(wrapHeading(89.6)).toBe(90);
    expect(compassPoint(0)).toBe("N");
    expect(compassPoint(100)).toBe("E");
    expect(compassPoint(350)).toBe("N");
    expect(headingAt(32, 0, 32, 32)).toBe(0);
    expect(headingAt(64, 32, 32, 32)).toBe(90);
    expect(headingAt(32, 64, 32, 32)).toBe(180);
    expect(headingAt(0, 32, 32, 32)).toBe(270);
  });
});

describe("the pages and the room list", () => {
  it("offers the pages that are neither system nor hidden", () => {
    const pages = { pages: [
      { id: "A", name: "Home" },
      { id: "B", name: "Status", isSystemPage: true },
      { id: "C", name: "Secret", isHidden: true },
      { id: "D", name: " " },
    ] };
    expect(roomPageChoices(pages)).toEqual([{ id: "A", name: "Home" }, { id: "D", name: "Untitled page" }]);
    expect(roomPageChoices(undefined)).toEqual([]);
  });

  it("merges areas, aliases, stored rooms, the sensor's states and added names by normalized name", () => {
    const now = Date.parse("2026-10-05T12:00:00Z");
    const list = mergeRoomList({
      areas: [{ name: "Living Room", aliases: ["Lounge"] }, { name: "Kitchen" }, { name: "living_room" }],
      mappingKeys: ["kitchen", "Office"],
      zoneKeys: ["garage"],
      history: [
        { state: "Kitchen", at: now - 3_600_000 },
        { state: "kitchen", at: now - 60_000 },
        { state: "Bathroom", at: now - 7_200_000 },
        { state: "unavailable", at: now },
        { state: "42", at: now },
      ],
      added: ["Attic", "  "],
    });
    expect(list.map((r) => r.key)).toEqual(["kitchen", "bathroom", "attic", "garage", "living room", "lounge", "office"]);
    expect(list[0]).toEqual({ key: "kitchen", name: "Kitchen", area: true, lastSeen: now - 60_000 });
    expect(list.find((r) => r.key === "bathroom")?.name).toBe("Bathroom");
    expect(list.find((r) => r.key === "living room")).toEqual({ key: "living room", name: "Living Room", area: true });
    expect(list.find((r) => r.key === "office")?.name).toBe("Office");
  });

  it("carries each area's floor onto its rooms, aliases and all", () => {
    const list = mergeRoomList({
      areas: [{ name: "Kitchen", aliases: ["Cook"], floorId: "main" }, { name: "Attic" }],
      mappingKeys: ["office"],
    });
    expect(list.find((r) => r.key === "kitchen")?.floorId).toBe("main");
    expect(list.find((r) => r.key === "cook")?.floorId).toBe("main");
    expect(list.find((r) => r.key === "attic")).toEqual({ key: "attic", name: "Attic", area: true });
    expect(list.find((r) => r.key === "office")?.floorId).toBeUndefined();
  });

  it("reads the floors from the registry's reply or from hass", () => {
    expect(areasFromReply([{ area_id: "k", name: "Kitchen", floor_id: "main" }, { area_id: "g", name: "Garage", floor_id: null }]))
      .toEqual([{ name: "Kitchen", aliases: [], floorId: "main" }, { name: "Garage", aliases: [] }]);
    expect(areasFromHass({ k: { name: "Kitchen", floor_id: "main" }, x: { name: " " }, g: { name: "Garage" } }))
      .toEqual([{ name: "Kitchen", floorId: "main" }, { name: "Garage" }]);
    expect(areasFromHass(undefined)).toEqual([]);
    expect(floorsFromReply([{ floor_id: "up", name: "Upstairs", level: 1 }, { floor_id: "main", name: "Main floor" }, { name: "No id" }, { floor_id: "up", name: "Again" }]))
      .toEqual([{ id: "up", name: "Upstairs" }, { id: "main", name: "Main floor" }]);
    expect(floorsFromReply({ main: { floor_id: "main", name: "Main floor" }, base: { floor_id: "base", name: "" } }))
      .toEqual([{ id: "main", name: "Main floor" }, { id: "base", name: "base" }]);
    expect(floorsFromReply(undefined)).toEqual([]);
  });

  it("reads Home Assistant's replies", () => {
    expect(areasFromReply([{ area_id: "k", name: "Kitchen", aliases: ["Cook", 3] }, { area_id: "x" }])).toEqual([{ name: "Kitchen", aliases: ["Cook"] }]);
    expect(areasFromReply(null)).toEqual([]);
    expect(historyFromReply({ "sensor.a": [{ s: "Kitchen", lu: 1700000000 }, { s: "Den", lu: 1700000100, lc: 1700000050 }] }, "sensor.a"))
      .toEqual([{ state: "Kitchen", at: 1700000000000 }, { state: "Den", at: 1700000050000 }]);
    expect(historyFromReply({ "sensor.a": [{ state: "Hall", last_changed: "2026-10-05T10:00:00Z" }] }, "sensor.a"))
      .toEqual([{ state: "Hall", at: Date.parse("2026-10-05T10:00:00Z") }]);
    expect(historyFromReply({}, "sensor.a")).toEqual([]);
  });
});

describe("saving", () => {
  function record(revision: number, document: BehaviorDocument): WatchConfigRecord {
    return { kind: "behavior", revision, hash: null, updated_at: null, updated_by: "W1", delivered_revision: revision, delivered_at: null, document };
  }

  it("sends the edits over the base revision", async () => {
    const doc = behavior();
    const sent: { base: number; doc: BehaviorDocument }[] = [];
    const result = await saveRooms({
      save: async (base, d) => { sent.push({ base, doc: d }); return { revision: base + 1 }; },
      fetch: async () => record(4, doc),
    }, { revision: 4, document: doc }, withRoomWrites(doc, new Map(), fallbackWrites("__stay__")));
    expect(result).toMatchObject({ ok: true, revision: 5, merged: false });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.base).toBe(4);
    expect(sent[0]!.doc.roomQuickJumpFallbackPageId).toBe("__stay__");
  });

  it("merges by key on a conflict: the newer copy's other keys stay, the edits go on top", async () => {
    const doc = behavior();
    const fresh = { ...behavior(), hapticIntensity: "Strong", roomQuickJumpSourceEntityId: "sensor.other" };
    const edits = withRoomWrites(doc, new Map(), pointSwitchWrites("pointControlLiveTile", true));
    const sent: { base: number; doc: BehaviorDocument }[] = [];
    let first = true;
    const result = await saveRooms({
      save: async (base, d) => {
        sent.push({ base, doc: d });
        if (first) { first = false; throw { code: "conflict", message: "stored revision is 7" }; }
        return { revision: base + 1 };
      },
      fetch: async () => record(7, fresh),
    }, { revision: 4, document: doc }, edits);
    expect(result).toMatchObject({ ok: true, revision: 8, merged: true, alreadySaved: false });
    expect(sent[1]!.base).toBe(7);
    expect(sent[1]!.doc).toEqual({ ...fresh, pointControlLiveTile: true });
    expect(roomsSaveNote(result)?.text).toContain("changed elsewhere");
  });

  it("keeps a room page and a target added elsewhere when its own room edits go on top", async () => {
    const doc = behavior();
    // The iPhone added Office, with a page and a target, while the panel
    // gave the kitchen the den's page and a second target.
    const officeZones = "{\"kitchen\":[{\"centerHeading\":90,\"entityId\":\"light.kitchen\",\"label\":\"Pendant \\/ Bar\"}],\"office\":[{\"centerHeading\":10,\"entityId\":\"light.desk\"}]}";
    const fresh = { ...doc, roomQuickJumpMappings: { kitchen: KITCHEN_PAGE, "Living-Room": DEN_PAGE, office: KITCHEN_PAGE }, pointControlRoomMappingsJSON: officeZones };
    let edits = withRoomWrites(doc, new Map(), roomPageWrites(doc, "kitchen", DEN_PAGE));
    const read = decodeZones(doc.pointControlRoomMappingsJSON);
    const kitchenZones = [...(read.ok ? roomZones(read.rooms, "kitchen") : []), { entityId: "switch.kettle", centerHeading: 200 }];
    edits = withRoomWrites(doc, edits, roomZonesWrites(applyRoomEdits(doc, edits), "kitchen", kitchenZones)!);
    const sent: BehaviorDocument[] = [];
    let first = true;
    const result = await saveRooms({
      save: async (base, d) => {
        sent.push(d);
        if (first) { first = false; throw { code: "conflict", message: "stored revision is 7" }; }
        return { revision: base + 1 };
      },
      fetch: async () => record(7, fresh),
    }, { revision: 4, document: doc }, edits);
    expect(result).toMatchObject({ ok: true, merged: true });
    expect(sent[1]!.roomQuickJumpMappings).toEqual({ kitchen: DEN_PAGE, "Living-Room": DEN_PAGE, office: KITCHEN_PAGE });
    const zones = decodeZones(sent[1]!.pointControlRoomMappingsJSON);
    expect(zones.ok && roomsObject(zones.rooms)).toEqual({
      kitchen: [{ entityId: "light.kitchen", centerHeading: 90, label: "Pendant / Bar" }, { entityId: "switch.kettle", centerHeading: 200 }],
      office: [{ entityId: "light.desk", centerHeading: 10 }],
    });
  });

  it("does not turn off a gesture action set elsewhere when its own write only turned Room Jump off", async () => {
    const doc = behavior({ topSectionDoubleTapAction: "Room Jump", handGestureAction: "Room Jump", roomAutoSwitchEnabled: false });
    const edits = withRoomWrites(doc, new Map(), clearSensorWrites(doc));
    // Watch settings gave both gestures other actions meanwhile.
    const fresh = { ...doc, topSectionDoubleTapAction: "Activate Scene", handGestureAction: "Toggle Aimed Entity" };
    const sent: BehaviorDocument[] = [];
    let first = true;
    const result = await saveRooms({
      save: async (base, d) => {
        sent.push(d);
        if (first) { first = false; throw { code: "conflict", message: "stored revision is 7" }; }
        return { revision: base + 1 };
      },
      fetch: async () => record(7, fresh),
    }, { revision: 4, document: doc }, edits);
    expect(result).toMatchObject({ ok: true, merged: true });
    expect(sent[1]!.topSectionDoubleTapAction).toBe("Activate Scene");
    expect(sent[1]!.handGestureAction).toBe("Toggle Aimed Entity");
    expect(Object.hasOwn(sent[1]!, "roomQuickJumpSourceEntityId")).toBe(false);
  });

  it("finds nothing left to save when the newer copy already has the edits", async () => {
    const doc = behavior();
    const edits = withRoomWrites(doc, new Map(), pointSwitchWrites("pointControlLiveTile", true));
    const result = await saveRooms({
      save: async () => { throw { code: "conflict", message: "stored revision is 9" }; },
      fetch: async () => record(9, { ...doc, pointControlLiveTile: true }),
    }, { revision: 4, document: doc }, edits);
    expect(result).toMatchObject({ ok: true, revision: 9, alreadySaved: true });
  });

  it("ends on any other refusal", async () => {
    const doc = behavior();
    const result = await saveRooms({
      save: async () => { throw { code: "unavailable", message: "busy" }; },
      fetch: async () => record(4, doc),
    }, { revision: 4, document: doc }, withRoomWrites(doc, new Map(), fallbackWrites("")));
    expect(result).toMatchObject({ ok: false, code: "unavailable" });
    expect(roomsSaveNote(result)?.kind).toBe("warn");
  });
});

describe("the draft", () => {
  it("undoes, redoes, and keeps its edits on top of a newer copy", () => {
    const doc = behavior();
    const draft = new RoomsDraft(doc, 3);
    expect(draft.apply(fallbackWrites("__stay__"))).toBe(true);
    expect(draft.apply(pointSwitchWrites("pointControlTapToToggle", true))).toBe(true);
    expect(draft.dirty).toBe(true);
    expect(draft.undo()).toBe(true);
    expect(draft.effective.pointControlTapToToggle).toBeUndefined();
    expect(draft.redo()).toBe(true);
    expect(draft.rebase({ ...doc, hapticIntensity: "Strong" }, 4)).toBe(true);
    expect(draft.effective).toMatchObject({ hapticIntensity: "Strong", roomQuickJumpFallbackPageId: "__stay__", pointControlTapToToggle: true });
    // A newer copy that already says the same leaves nothing to save.
    expect(draft.rebase({ ...doc, roomQuickJumpFallbackPageId: "__stay__", pointControlTapToToggle: true }, 5)).toBe(false);
    expect(draft.dirty).toBe(false);
  });

  it("keeps a room page set elsewhere and a gesture action set elsewhere when a newer copy comes in under its edits", () => {
    const doc = behavior({ topSectionDoubleTapAction: "Room Jump" });
    const draft = new RoomsDraft(doc, 3);
    draft.apply(roomPageWrites(draft.effective, "kitchen", DEN_PAGE));
    draft.apply(clearSensorWrites(draft.effective));
    const newer = { ...doc, roomQuickJumpMappings: { kitchen: KITCHEN_PAGE, "Living-Room": DEN_PAGE, office: KITCHEN_PAGE }, topSectionDoubleTapAction: "Activate Scene" };
    expect(draft.rebase(newer, 4)).toBe(true);
    expect(draft.effective.roomQuickJumpMappings).toEqual({ kitchen: DEN_PAGE, "Living-Room": DEN_PAGE, office: KITCHEN_PAGE });
    expect(draft.effective.topSectionDoubleTapAction).toBe("Activate Scene");
    expect(Object.hasOwn(draft.effective, "roomQuickJumpSourceEntityId")).toBe(false);
  });

  it("keeps its undo and redo steps when asked for them during a save", () => {
    const draft = new RoomsDraft(behavior(), 3);
    draft.apply(fallbackWrites("__stay__"));
    draft.apply(pointSwitchWrites("pointControlTapToToggle", true));
    draft.undo();
    draft.saving = true;
    expect(draft.undo()).toBe(false);
    expect(draft.redo()).toBe(false);
    draft.saving = false;
    // A save that failed with no fresh copy leaves both steps where they were.
    expect(draft.undo()).toBe(true);
    expect(draft.dirty).toBe(false);
    expect(draft.redo()).toBe(true);
    expect(draft.redo()).toBe(true);
    expect(draft.effective.pointControlTapToToggle).toBe(true);
  });

  it("makes one undo step of a dial dragged round", () => {
    const doc = behavior();
    const draft = new RoomsDraft(doc, 3);
    for (const h of [10, 20, 30]) draft.apply(roomZonesWrites(draft.effective, "kitchen", [{ entityId: "light.kitchen", centerHeading: h, label: "Pendant / Bar" }])!, "dial");
    draft.endCoalesce();
    expect(draft.undo()).toBe(true);
    expect(draft.dirty).toBe(false);
  });

  it("is kept per watch and takes the saved copy as its base", async () => {
    forgetRoomsDraft("W9");
    const doc = behavior();
    const { draft } = takeRoomsRecord("W9", doc, 2);
    draft.apply(fallbackWrites("__stay__"));
    expect(takeRoomsRecord("W9", doc, 2).draft).toBe(draft);
    const result = await saveRoomsDraft(draft, {
      save: async (base) => ({ revision: base + 1 }),
      fetch: async () => { throw new Error("not asked"); },
    });
    expect(result.ok).toBe(true);
    expect(draft.revision).toBe(3);
    expect(draft.dirty).toBe(false);
    expect(draft.document.roomQuickJumpFallbackPageId).toBe("__stay__");
    forgetRoomsDraft("W9");
  });
});

describe("the route and the button", () => {
  it("answers /rooms and /rooms/<owner>", () => {
    expect(WATCH_ROOMS_PATH).toBe("/rooms");
    expect(isWatchRoomsRoute({ prefix: "/wrist-assistant", path: "/rooms" })).toBe(true);
    expect(isWatchRoomsRoute({ prefix: "/wrist-assistant", path: "/rooms/ABC" })).toBe(true);
    expect(isWatchRoomsRoute({ prefix: "/wrist-assistant", path: "/roomsx" })).toBe(false);
    expect(watchRoomsRouteOwner({ prefix: "/wrist-assistant", path: "/rooms/A%20B" })).toBe("A B");
    expect(watchRoomsRouteOwner({ prefix: "/wrist-assistant", path: "/rooms/%E0" })).toBeUndefined();
    expect(watchRoomsUrl(undefined, false, "/wrist-assistant/rooms/X")).toBe("/wrist-assistant");
    expect(watchRoomsUrl({ prefix: "/wa", path: "" }, true)).toBe("/wa/rooms");
  });
});

describe("the cards", () => {
  function host(doc: BehaviorDocument): RoomsViewHost & { writes: ReadonlyMap<string, unknown>[] } {
    const writes: ReadonlyMap<string, unknown>[] = [];
    const view = readRooms(doc);
    const uiState = new Map<string, unknown>([["sensorOpen", true], ["pointOpen", true]]);
    return {
      hass: { states: { "sensor.watch_area": { state: "Kitchen", attributes: { friendly_name: "Watch area" } } } } as unknown as HassLike,
      document: doc,
      view,
      dirty: new Set(),
      pages: [{ id: KITCHEN_PAGE, name: "Kitchen page" }],
      rooms: mergeRoomList({ mappingKeys: Object.keys(view.mappings), zoneKeys: ["kitchen"] }),
      roomsState: "ready",
      busy: false,
      uiState,
      writes,
      write: (w) => { writes.push(w); },
      endCoalesce: () => undefined,
      addRoom: () => undefined,
      requestUpdate: () => undefined,
    };
  }

  it("draw the four cards with what the document says", () => {
    const h = host(behavior());
    const text = flat(renderRoomsBody(h)) + flat(renderRoomsBody({ ...h, mode: "point" }));
    for (const title of ["Room sensor", "Switch pages by room", "Point control", "When I walk into", "the watch opens", "Anywhere else"]) expect(text).toContain(title);
    expect(text).toContain("The watch opens a room's page when the room sensor says you walked in.");
    expect(text).toContain("Automatic");
    expect(text).toContain("Stay on current page");
    expect(text).toContain("First available page");
    expect(text).toContain("Kitchen page");
    expect(text).toContain("Tap to Toggle");
    expect(text).toContain("Live Point Control Tile");
    expect(text).toContain("Things to point at");
  });

  it("name the double-tap the way Watch settings does, and link Bermuda", () => {
    const text = flat(renderRoomsBody(host(behavior({ roomQuickJumpSourceEntityId: "", roomAutoSwitchEnabled: false, topSectionDoubleTapAction: "Room Jump" }))));
    expect(text).toContain("Double-tap the page title");
    expect(text).not.toContain("Double-Tap Top");
    expect(text).toContain(`<a href=${BERMUDA_URL}`);
    expect(BERMUDA_URL).toBe("https://github.com/agittins/bermuda");
  });

  it("say so when the targets cannot be read", () => {
    const text = flat(renderRoomsBody({ ...host(behavior({ pointControlRoomMappingsJSON: "not json" })), mode: "point" }));
    expect(text).toContain("cannot be read");
  });
});

describe("the list, the stage and the inspector", () => {
  function host(doc: BehaviorDocument, extra: Partial<RoomsViewHost> = {}): RoomsViewHost & { writes: ReadonlyMap<string, unknown>[] } {
    const writes: ReadonlyMap<string, unknown>[] = [];
    const view = readRooms(doc);
    const added = extra.added ?? [];
    return {
      hass: { states: { "sensor.watch_area": { state: "Kitchen", attributes: { friendly_name: "Watch area" } } } } as unknown as HassLike,
      document: doc,
      view,
      dirty: new Set(),
      pages: [{ id: KITCHEN_PAGE, name: "Kitchen page" }],
      rooms: mergeRoomList({
        areas: [{ name: "Kitchen" }, { name: "Garage" }, { name: "Office" }],
        mappingKeys: Object.keys(view.mappings),
        zoneKeys: view.zones.ok ? view.zones.rooms.map(([k]) => k) : [],
        added,
      }),
      roomsState: "ready",
      busy: false,
      uiState: new Map(),
      writes,
      write: (w) => { writes.push(w); },
      endCoalesce: () => undefined,
      addRoom: () => undefined,
      requestUpdate: () => undefined,
      ...extra,
    };
  }

  it("list the rooms with a page, targets or a name added here, and offer the other areas", () => {
    const h = host(behavior(), { added: ["Office"] });
    expect(listedRooms(h).map((r) => r.key)).toEqual(["kitchen", "living room", "office"]);
    expect(offeredAreas(h).map((r) => r.name)).toEqual(["Garage"]);
    const folded = flat(renderRoomsBody(h));
    expect(folded).toContain("1 more area in Home Assistant");
    expect(folded).not.toContain("+ Garage");
    expect(folded).not.toContain("Add a room by name");
    h.uiState.set("moreOpen", true);
    const text = flat(renderRoomsBody(h));
    expect(text).toContain("+ Garage");
    expect(text).not.toContain("+ Kitchen");
    expect(text).toContain("Add a room by name");
  });

  it("group the rooms by Home Assistant's floors, the rest last", () => {
    const rooms = mergeRoomList({ areas: [{ name: "Kitchen", floorId: "main" }, { name: "Bedroom", floorId: "up" }, { name: "Shed", floorId: "gone" }], mappingKeys: ["office"] });
    const floors = [{ id: "up", name: "Upstairs" }, { id: "main", name: "Main floor" }, { id: "base", name: "Basement" }];
    expect(roomGroups(rooms, floors).map((g) => [g.name, g.rooms.map((r) => r.key)])).toEqual([
      ["Upstairs", ["bedroom"]],
      ["Main floor", ["kitchen"]],
      ["Other", ["office", "shed"]],
    ]);
    expect(roomGroups(rooms, []).map((g) => [g.name, g.rooms.length])).toEqual([["", 4]]);
    expect(roomGroups([], floors)).toEqual([]);
    const h = host(behavior());
    h.rooms = mergeRoomList({ areas: [{ name: "Kitchen", floorId: "main" }], mappingKeys: Object.keys(h.view.mappings) });
    const text = flat(renderRoomsBody({ ...h, floors }));
    expect(text).toContain("Main floor");
    expect(text).toContain("Other");
    expect(text).not.toContain("Upstairs");
  });

  it("list a room the sensor reported even with nothing set", () => {
    const view = readRooms({});
    expect(roomIsListed(view, { key: "garage", name: "Garage", area: true, lastSeen: 1 }, [])).toBe(true);
    expect(roomIsListed(view, { key: "garage", name: "Garage", area: true }, [])).toBe(false);
    expect(roomIsListed(view, { key: "garage", name: "Garage", area: true }, ["GARAGE"])).toBe(true);
  });

  it("say what each room opens and how many things to point at", () => {
    const h = host(behavior(), { added: ["Office"] });
    const [kitchen, den, office] = listedRooms(h);
    expect(roomPointLine(h, kitchen!)).toBe("1 thing to point at");
    expect(roomPointLine(h, den!)).toBe("");
    expect(roomPointLine(h, office!)).toBe("");
    const text = flat(renderRoomsBody(h));
    for (const s of ["Page for Kitchen", "Page for Living Room", "Page for Office", "A page not on this watch", "Kitchen page"]) expect(text).toContain(s);
    expect(pointSummary(h.view)).toBe("1 thing in 1 room.");
    expect(pointSummary(readRooms({}))).toBe("Off in every room.");
    expect(pointSummary(readRooms(behavior({ pointControlRoomMappingsJSON: "{\"a\":[{\"centerHeading\":1,\"entityId\":\"light.a\"},{\"centerHeading\":2,\"entityId\":\"light.b\"}],\"b\":[{\"centerHeading\":3,\"entityId\":\"light.c\"}]}" })))).toBe("3 things in 2 rooms.");
  });

  it("never show the room the sensor names now, which moves as you walk", () => {
    const text = flat(renderRoomsBody(host(behavior())));
    for (const s of ["You are here", "You are in", "rm-here", "Now in Kitchen."]) expect(text).not.toContain(s);
  });

  it("read the sensor only when Change is open, or when it is broken", () => {
    const h = host(behavior());
    h.uiState.set("sensorOpen", true);
    expect(flat(renderRoomsBody(h))).toContain("Now in Kitchen.");
    const gone = host(behavior());
    gone.hass = { states: {} } as unknown as HassLike;
    expect(flat(renderRoomsBody(gone))).toContain("Home Assistant has no entity with this id now.");
  });

  it("show the picked room, else the first", () => {
    const h = host(behavior());
    const listed = listedRooms(h);
    expect(pickedRoom(h, listed)?.key).toBe("kitchen");
    h.uiState.set("pick", "living room");
    expect(pickedRoom(h, listed)?.key).toBe("living room");
    h.uiState.set("pick", "gone");
    expect(pickedRoom(h, listed)?.key).toBe("kitchen");
    // Never the room the sensor names now: the first, so the page holds still.
    const den = host(behavior());
    den.hass = { states: { "sensor.watch_area": { state: "Living Room", attributes: {} } } } as unknown as HassLike;
    expect(pickedRoom(den, listedRooms(den))?.key).toBe("kitchen");
  });

  it("draw the picked room on the stage, and its targets only in the open point control", () => {
    const h = host(behavior());
    const folded = flat(renderRoomsBody(h));
    // The preview opens under the picked room's row, not as a card of its own.
    for (const s of ["What the watch opens in Kitchen", "rm-pv", "Click a room to see what the watch opens there.", "Remove Kitchen"]) {
      expect(folded).toContain(s);
    }
    // Point control is its own tab now: nothing of it on Rooms.
    for (const s of ["Pendant / Bar", "Point control", "Room for point control"]) expect(folded).not.toContain(s);
    const text = flat(renderRoomsBody({ ...h, mode: "point" }));
    for (const s of ["Room for point control", "Pendant / Bar", "° E", "+ Add a thing", "Tap to Toggle", "Live Point Control Tile", "1 thing in 1 room.", "Kitchen, 1 thing to point at"]) expect(text).toContain(s);
    expect(text).toContain(`title=${HEADING_HELP_DETAIL}`);
    expect(HEADING_HELP_DETAIL).toContain("hold the iPhone flat with its top edge toward the device and choose Set Direction.");
    expect(HEADING_HELP_DETAIL).not.toContain("Connection Health");
    h.uiState.set("pick", "living room");
    expect(flat(renderRoomsBody(h))).toContain("What the watch opens in Living Room");
    expect(flat(renderRoomsBody({ ...h, mode: "point" }))).not.toContain("Pendant / Bar");
  });

  it("offer How you aim beside the switches on the main home, with the picked one's detail", () => {
    const [face, point] = ROOM_RULES.pointControl.aim.options;
    const h = host(behavior());
    expect(flat(renderRoomsBody(h))).not.toContain(AIM_LABEL);
    const text = flat(renderRoomsBody({ ...h, mode: "point" }));
    for (const s of [AIM_LABEL, "Raise Wrist", "Point Finger", face!.detail]) expect(text).toContain(s);
    expect(text).not.toContain(point!.detail);
    expect(text.indexOf(AIM_LABEL)).toBeLessThan(text.indexOf("Tap to Toggle"));
    const pointed = host(behavior({ pointControlAim: "point" }));
    const ptext = flat(renderRoomsBody({ ...pointed, mode: "point" }));
    expect(ptext).toContain(point!.detail);
    expect(ptext).not.toContain(face!.detail);
  });

  it("show Anywhere else's page on the watch for a room with none", () => {
    const pagesDocument = { schemaVersion: 1, pages: [{ id: KITCHEN_PAGE, name: "Kitchen page", items: [] }] };
    const h = host(behavior({ roomQuickJumpFallbackPageId: KITCHEN_PAGE }), { added: ["Office"], pagesDocument });
    h.uiState.set("pick", "office");
    const text = flat(renderRoomsBody(h));
    expect(text).toContain("No page for this room, so the watch opens Anywhere else.");
    const blank = host(behavior(), { added: ["Office"] });
    blank.uiState.set("pick", "office");
    expect(flat(renderRoomsBody(blank))).toContain("No page for this room. The watch uses Anywhere else.");
  });

  it("keep the other home's own switch and say the rest is the main home's", () => {
    const h = host(behavior(), { home: true });
    const text = flat(renderRoomsBody(h)) + flat(renderRoomsBody({ ...h, mode: "point" }));
    expect(text).toContain("Switch automatically");
    expect(text.split(HOME_ROOMS_MAIN_HOUSE_TEXT)).toHaveLength(2);
    expect(text).toContain("Things to point at");
    expect(text).not.toContain("Tap to Toggle");
    expect(text).not.toContain("Double-tap the page title");
  });

  it("draw the page itself on the watch when the watch's pages are at hand", () => {
    const pagesDocument = { schemaVersion: 1, pages: [{ id: KITCHEN_PAGE, name: "Kitchen page", items: [] }] };
    const text = flat(renderRoomsBody(host(behavior(), { pagesDocument })));
    expect(text).toContain("Preview of Kitchen page");
    expect(flat(renderRoomsBody(host(behavior())))).not.toContain("Preview of");
  });

  it("open the way to add a room while there are none", () => {
    const h = host({});
    h.rooms = [];
    const text = flat(renderRoomsBody(h));
    for (const s of ["No rooms yet", "Add a room and give it a page", "Add a room by name", "Anywhere else"]) expect(text).toContain(s);
    expect(text).not.toContain("Page for ");
    expect(text).toContain(NO_SENSOR_TEXT.slice(0, NO_SENSOR_TEXT.indexOf("Bermuda")));
  });

  it("speak of the iPhone on an iPhone's Rooms", () => {
    const phone = { ...host({}), phone: true };
    const text = flat(renderRoomsBody(phone));
    for (const s of ["Tell the iPhone which room you are in", "which room your iPhone is in", "The iPhone looks for one", "the iPhone opens"]) expect(text).toContain(s);
    for (const s of ["Tell the watch", "your watch is in", "the watch opens"]) expect(text).not.toContain(s);
    expect(sensorReading({ states: { "sensor.area": { state: "x".repeat(0) } } } as unknown as HassLike, "", "iPhone").line).toContain("The iPhone looks");
  });

  it("put Bermuda and the sensor field first while no sensor is picked", () => {
    const text = flat(renderRoomsBody(host({})));
    expect(text).toContain("Start here");
    expect(text).toContain("Tell the watch which room you are in");
    expect(text).toContain(BERMUDA_PITCH);
    expect(text).toContain(`href=${BERMUDA_URL}`);
    expect(text).toContain("Get Bermuda");
    expect(text.indexOf("rm-sensor-field")).toBeLessThan(text.indexOf("When I walk into"));
    // A sensor picked: the sentence first, the field behind Change.
    const picked = flat(renderRoomsBody(host(behavior())));
    expect(picked).not.toContain("Start here");
    expect(picked).not.toContain("rm-sensor-field");
    expect(picked).toContain("Change");
    for (const line of [NO_SENSOR_TEXT, BERMUDA_PITCH]) expect(line).not.toMatch(/[–—]| - /);
  });

  it("know a Bermuda sensor by its device class or its name", () => {
    const hass = { states: {
      "sensor.watch_ble_area": { entity_id: "sensor.watch_ble_area", state: "Kitchen", attributes: { device_class: "bermuda__custom_device_class" } },
      "sensor.bermuda_phone": { entity_id: "sensor.bermuda_phone", state: "Kitchen", attributes: {} },
      "sensor.other_room": { entity_id: "sensor.other_room", state: "Kitchen", attributes: {} },
    } } as unknown as Parameters<typeof isBermudaSensor>[0];
    expect(isBermudaSensor(hass, "sensor.watch_ble_area")).toBe(true);
    expect(isBermudaSensor(hass, "sensor.bermuda_phone")).toBe(true);
    expect(isBermudaSensor(hass, "sensor.other_room")).toBe(false);
    expect(isBermudaSensor(hass, "")).toBe(false);
  });

  it("pick each room's page right in its row, the option bound as a property", () => {
    const text = flat(renderRoomsBody(host(behavior())));
    expect(text).toContain("Page for Kitchen");
    expect(text).toContain("No page");
    expect(text).toContain("Page anywhere else");
    expect(text).toContain(".selected=");
    expect(text).not.toContain("?selected=");
  });

  it("take a room off in one set of writes, its page and its targets", () => {
    const doc = behavior({ pointControlRoomMappingsJSON: "{\"kitchen\":[{\"centerHeading\":90,\"entityId\":\"light.kitchen\"}],\"den\":[{\"centerHeading\":10,\"entityId\":\"light.den\"}]}" });
    const writes = removeRoomWrites(doc, "kitchen");
    expect(writes.get(ROOM_KEYS.mappings)).toEqual({ "Living-Room": DEN_PAGE });
    expect(writes.get(ROOM_KEYS.zones)).toBe("{\"den\":[{\"entityId\":\"light.den\",\"centerHeading\":10}]}");
    const last = removeRoomWrites(behavior(), "kitchen");
    expect(last.has(ROOM_KEYS.zones)).toBe(true);
    expect(last.get(ROOM_KEYS.zones)).toBeUndefined();
    expect(removeRoomWrites(behavior(), "garage").size).toBe(0);
    expect(removeRoomWrites(behavior({ pointControlRoomMappingsJSON: "not json" }), "kitchen").has(ROOM_KEYS.zones)).toBe(false);
  });

  it("help in plain words: no italics, no dashes, no cut text", () => {
    const sheet = roomsViewStyles.cssText;
    expect(sheet).not.toMatch(/font-style:\s*italic/);
    expect(sheet).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(sheet).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    const text = flat(renderRoomsBody(host(behavior())));
    expect(text).not.toMatch(/[\u2013\u2014]| - /);
  });
});

describe("the Rooms tab explains itself", () => {
  function host(doc: BehaviorDocument, extra: Partial<RoomsViewHost> = {}): RoomsViewHost {
    const view = readRooms(doc);
    return {
      hass: { states: {} } as unknown as HassLike,
      document: doc,
      view,
      dirty: new Set(),
      pages: [{ id: KITCHEN_PAGE, name: "Kitchen page" }],
      rooms: mergeRoomList({ mappingKeys: Object.keys(view.mappings), zoneKeys: [] }),
      roomsState: "ready",
      busy: false,
      uiState: new Map(),
      write: () => undefined,
      endCoalesce: () => undefined,
      addRoom: () => undefined,
      requestUpdate: () => undefined,
      ...extra,
    };
  }

  it("never says the device switches while the switch is off", () => {
    const off = host(behavior({ roomAutoSwitchEnabled: false, roomQuickJumpEnabled: false, topSectionDoubleTapAction: "Disabled", handGestureAction: "Refresh" }));
    expect(off.view.switching).toBe(false);
    expect(switchingLine(off)).toBe("Off: the pages below wait until it is on.");
    // Nothing reads the list, so it folds to one line; opened, it says why.
    const text = flat(renderRoomsBody(off));
    expect(text).toContain(foldedListLine(off, listedRooms(off)));
    expect(text).not.toContain("Page for Kitchen");
    expect(text).not.toContain("opens a room's page when the room sensor says");
    off.uiState.set("listOpen", true);
    const opened = flat(renderRoomsBody(off));
    expect(opened).toContain(rulesOffLine(off));
    expect(rulesOffLine(off)).toBe("Nothing opens these pages until you turn on Switch pages by room at the top.");
    expect(opened).toContain("Page for Kitchen");
    const phoneOff = host({ schemaVersion: 1 }, { home: true, phone: true });
    expect(switchingLine(phoneOff)).toBe("Switch automatically is off, so the iPhone does not change pages when you walk in.");
    expect(rulesOffLine(phoneOff)).toBe("Nothing opens these pages until you turn on Switch automatically at the top.");
    expect(listUnused(phoneOff)).toBe(true);
    // A watch on another home may still Room Jump with its main home's gesture.
    const watchOff = host({ schemaVersion: 1 }, { home: true });
    expect(listUnused(watchOff)).toBe(false);
    expect(rulesOffLine(watchOff)).toBe("Switch automatically is off. These pages still open with Room Jump.");
    const phoneOn = host({ schemaVersion: 1, roomAutoSwitchEnabled: true }, { home: true, phone: true });
    expect(switchingLine(phoneOn)).toBe("The iPhone opens a room's page when the room sensor says you walked in.");
    expect(flat(renderRoomsBody(phoneOn))).not.toContain(rulesOffLine(phoneOn));
  });

  // The Android phone has the title double-tap too (2026-11-27), so a Room
  // Jump set there opens its room pages with Switch automatically off, in
  // its own word.
  it("counts an Android phone's title double-tap as the iPhone's", () => {
    for (const [extra, word] of [[{}, "iPhone"], [{ android: true }, "phone"]] as const) {
      const jump = host({ schemaVersion: 1 }, { home: true, phone: true, titleJump: true, ...extra });
      expect(listUnused(jump)).toBe(false);
      expect(switchingLine(jump)).toBe(`Switch automatically is off, so the ${word} changes pages only when you double-tap the page title.`);
      expect(rulesOffLine(jump)).toBe("Switch automatically is off. These pages open when you double-tap the page title.");
      const plain = host({ schemaVersion: 1 }, { home: true, phone: true, titleJump: false, ...extra });
      expect(listUnused(plain)).toBe(true);
      expect(flat(renderRoomsBody(plain))).toContain("set Double-tap the page title to Jump to a room in Settings");
    }
  });

  it("does not call a Room Jump switch automatic", () => {
    const tap = host(behavior({ roomAutoSwitchEnabled: false, roomQuickJumpEnabled: false, topSectionDoubleTapAction: "Room Jump" }));
    expect(tap.view.switching).toBe(true);
    expect(switchingLine(tap)).toBe("The watch opens the page of the room you are in when you ask it to.");
  });

  it("shows three steps in the device's word until Got it", () => {
    const h = host(behavior(), { phone: true, home: true });
    expect(introSteps(h)[2]).toBe("You walk in, and the iPhone opens that room's page.");
    expect(introShown(h)).toBe(true);
    const text = flat(renderRoomsBody(h));
    expect(text).toContain("How it works");
    for (const step of introSteps(h)) expect(text).toContain(step);
    h.uiState.set("introHidden", true);
    expect(introShown(h)).toBe(false);
    expect(flat(renderRoomsBody(h))).not.toContain("How it works");
  });

  it("draws an iPhone's pages in the iPhone, never a watch", () => {
    const h = host(behavior(), { phone: true, home: true, phoneLayout: phonePagesLayout(undefined, { look: "iphone" }) });
    const text = flat(renderRoomsBody(h));
    expect(text).toContain("wa-phone");
    expect(text).not.toContain("wa-watch");
    const point = flat(renderRoomsBody({ ...h, mode: "point" }));
    expect(point).toContain("Point the iPhone at a lamp");
    expect(point).toContain("Open Rooms");
    expect(point).toContain(pointSensorLine(h));
    expect(pointSensorLine(h)).toMatch(/^The iPhone knows the room from the room sensor in Rooms: /);
    expect(pointSensorLine({ ...h, view: { ...h.view, sensor: "" } })).toBe("Pick a room sensor in Rooms first, so the iPhone knows which room you are in.");
  });

  it("writes every new line without a dash", () => {
    const h = host(behavior(), { phone: true, home: true });
    for (const line of [switchingLine(h), rulesOffLine(h), ...introSteps(h)]) expect(line).not.toMatch(/[\u2013\u2014]| - /);
  });
});
