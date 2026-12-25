// The cases the integration's own tests run too (tests/live_home), so that the
// server, the panel and the apps fill a tile with the same entities.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { HassLike } from "../src/ha-api.js";
import { askLiveEnergy, liveEnergyPrefs } from "../src/watch-pages/live-energy.js";
import { liveRoleEntities } from "../src/watch-pages/live-home.js";
import { type LiveEntity, liveFace, liveFacesFor, liveFirstFace } from "../src/watch-pages/live-tiles.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

interface RoleCase { face: string; entity?: string; area?: string; with?: Record<string, string[]>; found: Record<string, string[]> }
interface HomeEntity { id: string; name: string; state: string; attributes?: Record<string, unknown>; device_class?: string; device_id?: string; area_id?: string; entity_category?: string; hidden?: boolean }

const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(`./fixtures-pages/live/${name}.json`, import.meta.url), "utf8")) as T;
const LOOKS = read<{ cases: { entity: LiveEntity; found?: string[]; first: string; faces: string[] }[] }>("looks");
const ROLES = read<{ energy: unknown; areas: { id: string; name: string; floor_id?: string }[]; entities: HomeEntity[]; cases: RoleCase[] }>("roles");

const connection = {
  sendMessagePromise: async (message: { type: string }) => (message.type === "energy/get_prefs" ? ROLES.energy : {}),
  subscribeEvents: async () => () => {},
  addEventListener() {}, removeEventListener() {},
};
const hass = {
  connection,
  states: Object.fromEntries(ROLES.entities.map((one) => [one.id, {
    entity_id: one.id, state: one.state, attributes: { ...one.attributes, friendly_name: one.name, ...(one.device_class ? { device_class: one.device_class } : {}) },
  }])),
  entities: Object.fromEntries(ROLES.entities.map(({ id, device_id, area_id, entity_category, hidden }) => [id, { entity_id: id, device_id, area_id, entity_category, hidden }])),
  devices: Object.fromEntries(ROLES.entities.flatMap((one) => (one.device_id ? [[one.device_id, { id: one.device_id }]] : []))),
  areas: Object.fromEntries(ROLES.areas.map((area) => [area.id, { area_id: area.id, name: area.name, floor_id: area.floor_id }])),
} as unknown as HassLike;

describe("the looks an entity has", () => {
  it.each(LOOKS.cases.map((one) => ({ id: one.entity.entity_id, one })))("$id", ({ one }) => {
    expect(liveFirstFace(one.entity, one.found ?? [])?.id ?? "").toBe(one.first);
    expect(new Set(liveFacesFor(one.entity, one.found ?? []).map((face) => face.id))).toEqual(new Set(one.faces));
  });
});

describe("what a tile finds by itself", () => {
  beforeAll(async () => {
    askLiveEnergy(connection as never);
    await vi.waitFor(() => expect(liveEnergyPrefs(connection as never)).toBeTruthy());
  });
  it.each(ROLES.cases.map((one) => ({ name: `${one.face} ${one.entity ?? one.area ?? "home"}`, one })))("$name", ({ one }) => {
    const face = liveFace(one.face)!;
    const tile = {
      id: "t", entityId: one.entity ?? "live.x", tileControl: "live",
      live: { face: one.face, ...(one.with ? { with: one.with } : {}), ...(one.area ? { set: { area: one.area } } : {}) },
    } as unknown as WatchPageTile;
    const got: Record<string, string[]> = {};
    for (const role of face.with) {
      if (one.with?.[role.role] || role.find.every((place) => place === "ask")) continue;
      const { ids } = liveRoleEntities(hass, tile, face, role);
      if (ids.length > 0) got[role.role] = [...ids].sort();
    }
    expect(got).toEqual(Object.fromEntries(Object.entries(one.found).map(([role, ids]) => [role, [...ids].sort()])));
  });
});
