// What the Shared tab's rows say, worked out from what Home Assistant
// answers: the HTTP actions' count, size and whether every awake device has
// them, and the actions listed when the row is open; how many cameras are
// framed, and which to show small.

import { describe, expect, it } from "vitest";

import type { CameraFraming, HttpActionsRecord, OwnerSummary } from "../src/ha-api.js";
import { CAMERA_CARD_THUMBS, HTTP_CARD_ROWS, cameraCardFacts, httpCardFacts } from "../src/shared-tab/model.js";

const DAY = 86_400;

const owner = (id: string, over: Partial<OwnerSummary> = {}): OwnerSummary => ({
  owner_watch_id: id, device_name: id, device_kind: "watch", is_orphan: false, last_seen_seconds: 60, ...over,
}) as OwnerSummary;

const record = (over: Partial<HttpActionsRecord> = {}): HttpActionsRecord => ({
  revision: 3, delivered: { w1: 3 }, hash: null, updated_at: null, updated_by: null, handed_over: [],
  document: { schemaVersion: 1, actions: [
    { id: "a", name: "Status", method: "get", url: "https://example.com/api/status" }, { id: "b", name: "Ping", method: "GET", url: "http://10.0.0.2/ping" },
    { id: "c", name: " ", method: "POST", url: " " }, { id: "d", name: "Say" },
  ] },
  ...over,
});

describe("the HTTP actions row", () => {
  it("says how many and how big, says Synced on its own, and lists every action with its method and address", () => {
    const facts = httpCardFacts(record(), [owner("w1")]);
    expect(facts.words).toMatch(/^4 actions · \d+ bytes of 262 KB$/);
    expect(facts.sync).toEqual({ synced: true, text: "Synced" });
    expect(facts.canEdit).toBe(true);
    expect(facts.more).toBe(0);
    expect(facts.rows).toEqual([
      { method: "GET", name: "Status", url: "example.com/api/status" }, { method: "GET", name: "Ping", url: "10.0.0.2/ping" },
      { method: "POST", name: "Unnamed action", url: "" }, { method: "POST", name: "Say", url: "" },
    ]);
  });

  it("lists the first few of a long library and counts the rest", () => {
    const actions = Array.from({ length: HTTP_CARD_ROWS + 3 }, (_, i) => ({ id: `a${i}`, name: `Action ${i}`, method: "GET", url: "https://x/y" }));
    const facts = httpCardFacts(record({ document: { actions } }), []);
    expect(facts.rows).toHaveLength(HTTP_CARD_ROWS);
    expect(facts.more).toBe(3);
  });

  it("counts the watches that have not collected it, as its screen does, leaving out the asleep and the gone", () => {
    const owners = [
      owner("w1"), owner("w2"), owner("w3", { last_seen_seconds: 8 * DAY }), owner("w4", { is_orphan: true }),
      owner("lib", { device_kind: "library" }), owner("p1", { device_kind: "iphone" }), owner("w5", { polling: true, last_seen_seconds: 9 * DAY }),
    ];
    expect(httpCardFacts(record(), owners).sync).toEqual({ synced: false, text: "2 waiting" });
    expect(httpCardFacts(record(), [owner("w1"), owner("p1", { device_kind: "iphone" })]).sync).toEqual({ synced: true, text: "Synced" });
  });

  it("says one action in the singular, and the empty library plainly", () => {
    expect(httpCardFacts(record({ document: { actions: [{ id: "a", name: "One" }] } }), []).words).toMatch(/^1 action · /);
    expect(httpCardFacts(record({ revision: 0 }), []).rows).toEqual([]);
    expect(httpCardFacts(record({ revision: 0 }), []).words).toBe("No actions yet");
    expect(httpCardFacts(undefined, []).words).toBe("No actions yet");
  });

  it("reads the public list for a person who is not an administrator, with no method, address, size or sync, and no adding", () => {
    const { document: _left, ...rest } = record();
    const facts = httpCardFacts({ ...rest, public: { actions: [{ id: "a", name: "Status" }] } }, [owner("w1")]);
    expect(facts.words).toBe("1 action");
    expect(facts.sync).toBeUndefined();
    expect(facts.canEdit).toBe(false);
    expect(facts.rows).toEqual([{ name: "Status" }]);
  });
});

describe("the Camera framing row", () => {
  const camera = (id: string, framed: boolean): CameraFraming => ({
    entity_id: `camera.${id}`, name: id, all_entity_ids: [], viewport: framed ? { x: 0, y: 0, w: 1, h: 1 } : null,
    open_zoomed: false, stream: { override: null, auto: null }, stream_choices: [],
  });

  it("says how many are framed, and shows only the framed ones small", () => {
    const facts = cameraCardFacts([camera("a", false), camera("b", true), camera("c", false), camera("d", true), camera("e", false)]);
    expect(facts.words).toBe("2 of 5 cameras framed · how each picture is cut in alerts");
    expect(facts.thumbs.map((t) => t.entityId)).toEqual(["camera.b", "camera.d"]);
  });

  it("shows no more pictures than fit on the row", () => {
    const many = Array.from({ length: CAMERA_CARD_THUMBS + 2 }, (_, i) => camera(`c${i}`, true));
    expect(cameraCardFacts(many).thumbs).toHaveLength(CAMERA_CARD_THUMBS);
  });

  it("speaks of one camera in the singular, and of none plainly", () => {
    expect(cameraCardFacts([camera("a", true)]).words).toBe("1 of 1 camera framed · how each picture is cut in alerts");
    expect(cameraCardFacts([]).words).toBe("No cameras in Home Assistant yet");
    expect(cameraCardFacts(undefined).thumbs).toEqual([]);
  });
});
