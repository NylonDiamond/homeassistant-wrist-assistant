import { describe, expect, it } from "vitest";
import { areaLookup } from "../src/editors.js";
import { homeMapAreaDiff, homeMapEntityAreaId } from "../src/home-map/devices-model.js";

// A pin's room and its device in Home Assistant can name different areas,
// as on the real Upstairs: "All bedroom lights" stands in the Bedroom but is
// kept in the area Light groups.
const hass = {
  entities: {
    "light.all_bedroom_lights": { entity_id: "light.all_bedroom_lights", area_id: "light_groups" },
    "light.lamp": { entity_id: "light.lamp", device_id: "dev1" },
    "light.loose": { entity_id: "light.loose" },
  },
  devices: { dev1: { id: "dev1", area_id: "bedroom" } },
} as never;

describe("a pin's area against its device's", () => {
  it("says nothing when they agree, the device's own area read through its device", () => {
    expect(homeMapAreaDiff(hass, "light.lamp", "bedroom")).toBeUndefined();
  });

  it("names both when they differ", () => {
    expect(homeMapAreaDiff(hass, "light.all_bedroom_lights", "bedroom")).toEqual({ roomAreaId: "bedroom", deviceAreaId: "light_groups", movable: true });
  });

  it("names a device with no area", () => {
    expect(homeMapAreaDiff(hass, "light.loose", "bedroom")).toEqual({ roomAreaId: "bedroom", deviceAreaId: undefined, movable: true });
  });

  it("offers no move for an entity Home Assistant keeps no registry entry for", () => {
    expect(homeMapAreaDiff(hass, "light.yaml_only", "bedroom")?.movable).toBe(false);
  });

  it("says nothing for a room with no area", () => {
    expect(homeMapAreaDiff(hass, "light.all_bedroom_lights", undefined)).toBeUndefined();
  });
});

// The parts of one product are child devices since Home Assistant 2026.9. One
// with no area of its own is in its parent's.
describe("the area of a child device", () => {
  const strip = {
    entities: {
      "switch.inherits": { device_id: "outlet1" },
      "switch.own": { device_id: "outlet2" },
      "switch.nowhere": { device_id: "loose1" },
      "switch.lost": { device_id: "orphan" },
      "switch.entity_own": { device_id: "outlet1", area_id: "porch" },
    },
    devices: {
      strip: { area_id: "garage", parent_device_id: null },
      outlet1: { area_id: null, parent_device_id: "strip" },
      outlet2: { area_id: "porch", parent_device_id: "strip" },
      loose: { area_id: null, parent_device_id: null },
      loose1: { area_id: null, parent_device_id: "loose" },
      orphan: { area_id: null, parent_device_id: "gone" },
    },
    areas: { garage: { name: "Garage" }, porch: { name: "Porch" } },
  } as never;
  const wanted: [string, string | undefined, string | undefined][] = [
    ["switch.inherits", "garage", "Garage"],
    ["switch.own", "porch", "Porch"],
    ["switch.nowhere", undefined, undefined],
    ["switch.lost", undefined, undefined],
    ["switch.entity_own", "porch", "Porch"],
  ];

  it.each(wanted)("%s is in %s, on the map and in the searches", (entityId, id, name) => {
    expect(homeMapEntityAreaId(strip, entityId)).toBe(id);
    expect(areaLookup(strip)?.(entityId)).toBe(name);
  });
});
