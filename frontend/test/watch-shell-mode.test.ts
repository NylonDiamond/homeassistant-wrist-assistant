// The two watch screens of a device's own that follow a watch, Voice and
// Rooms, when the panel's device row owns the watch (`shellOwnsWatch`): the
// bar leaves out the screen's own watch picker, the way back to
// complications and the links to sibling screens, and the screen follows the
// watch the panel hands it. Left off, every bar is as it was, which the
// screens' own bar tests hold. HTTP actions is shared by every watch: it
// never has a picker or a way back, and follows no watch. Pages, status
// pages and menus open in the one editor, with no device of their own.

import { html } from "lit";
import { describe, expect, it } from "vitest";

import type { HassLike, OwnerSummary } from "../src/ha-api.js";
import "../src/watch-http-actions/http-actions-editor.js";
import "../src/watch-rooms/rooms-editor.js";
import "../src/watch-voice/voice-editor.js";

const flat = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(flat).join("");
  if (v !== null && typeof v === "object" && "strings" in v && "values" in v) {
    const r = v as { strings: readonly string[]; values: unknown[] };
    return r.strings.map((s, i) => s + (i < r.values.length ? flat(r.values[i]) : "")).join("");
  }
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? String(v) : "";
};

/** The screen's bar, from its opening tag to its own closing one. */
function barOf(text: string): string {
  const at = text.indexOf(`<div class="wa-bar`);
  const tags = /<div\b|<\/div>/g;
  tags.lastIndex = at;
  let depth = 0;
  for (let m = tags.exec(text); m !== null; m = tags.exec(text)) {
    depth += m[0] === "</div>" ? -1 : 1;
    if (depth === 0) return text.slice(at, m.index + m[0].length);
  }
  return text.slice(at);
}

// The page editor is no longer one: it edits one library page, and follows
// no watch.
const TAGS = [
  "wa-voice-editor",
  "wa-rooms-editor",
] as const;

let made = 0;

/** An unconnected editor with two watches, the first shown, an
 * administrator's hass and the panel's Watch settings button handed in. Its
 * `openWatch` is recorded rather than run, so nothing is read. */
function editor(tag: (typeof TAGS)[number], shell: boolean) {
  const n = ++made;
  const owners = [
    { owner_watch_id: `shell-w1-${n}`, device_name: "Jesse's Watch", device_kind: "watch", paired_iphone_name: null, is_orphan: false },
    { owner_watch_id: `shell-w2-${n}`, device_name: "Chen's Watch", device_kind: "watch", paired_iphone_name: null, is_orphan: false },
    { owner_watch_id: `shell-p1-${n}`, device_name: "Jesse's iPhone", device_kind: "iphone", paired_iphone_name: null, is_orphan: false },
  ] as unknown as OwnerSummary[];
  const Ctor = customElements.get(tag) as unknown as new () => Record<string, unknown>;
  const el = new Ctor();
  el.hass = { user: { is_admin: true }, states: {} } as unknown as HassLike;
  el.owners = owners;
  el.watchId = owners[0]!.owner_watch_id;
  el.ownerId = owners[0]!.owner_watch_id;
  el.barActions = html`<button class="tb-btn tb-watch">Watch settings</button>`;
  el.shellOwnsWatch = shell;
  const opened: string[] = [];
  el.openWatch = (id: string) => { opened.push(id); el.watchId = id; };
  const bar = () => barOf(flat((el.render as () => unknown).call(el)));
  /** One update as Lit runs it, with the properties named as changed. */
  const update = (changed: Record<string, unknown> = {}) =>
    (el.willUpdate as (c: Map<string, unknown>) => void).call(el, new Map(Object.entries(changed)));
  return { el, owners, opened, bar, update };
}

describe("a watch screen's bar", () => {
  for (const tag of TAGS) {
    it(`${tag}: keeps its picker and the way back unless the shell owns the watch`, () => {
      const own = editor(tag, false).bar();
      expect(own).toContain(`class="tb-btn tb-back"`);
      expect(own).toMatch(/class="picker \w+-watch-picker"/);
      expect(own).toContain(`class="tb-btn tb-watch"`);

      const shell = editor(tag, true).bar();
      expect(shell).toContain(`class="wa-bar`);
      expect(shell).not.toContain("tb-back");
      expect(shell).not.toContain(">Complications</span>");
      expect(shell).not.toMatch(/-watch-picker/);
    });
  }

  for (const tag of TAGS) {
    it(`${tag}: has no ? of its own, in or out of the shell: the panel's Help is the one help`, () => {
      for (const shell of [false, true]) {
        const bar = editor(tag, shell).bar();
        expect(bar).toContain(`class="wa-bar`);
        expect(bar).not.toContain(`class="help"`);
        expect(bar).not.toContain(">?</button>");
      }
    });
  }
});

describe("a watch screen following the panel's watch", () => {
  for (const tag of TAGS) {
    it(`${tag}: in the shell, opens whatever listed watch it is handed, on any update`, () => {
      const { el, owners, opened, update } = editor(tag, true);
      update();
      expect(opened).toEqual([]);
      el.ownerId = owners[1]!.owner_watch_id;
      update();
      expect(opened).toEqual([owners[1]!.owner_watch_id]);
      // A phone is no watch to show: the shown one stays.
      el.ownerId = owners[2]!.owner_watch_id;
      update({ ownerId: owners[1]!.owner_watch_id });
      expect(opened).toEqual([owners[1]!.owner_watch_id]);
    });

    it(`${tag}: with its own picker, follows a new ownerId but keeps a watch picked in it`, () => {
      const { el, owners, opened, update } = editor(tag, false);
      // Picked in its own picker: the panel's ownerId is still the first.
      el.watchId = owners[1]!.owner_watch_id;
      update({ hass: undefined });
      expect(opened).toEqual([]);
      update({ ownerId: owners[1]!.owner_watch_id });
      expect(opened).toEqual([owners[0]!.owner_watch_id]);
    });
  }
});

describe("the HTTP actions screen, shared by every watch", () => {
  function shared() {
    const Ctor = customElements.get("wa-http-actions-editor") as unknown as new () => Record<string, unknown>;
    const el = new Ctor();
    el.owners = [
      { owner_watch_id: "shared-w1", device_name: "Jesse's Watch", device_kind: "watch", paired_iphone_name: null, is_orphan: false },
      { owner_watch_id: "shared-w2", device_name: "Chen's Watch", device_kind: "watch", paired_iphone_name: null, is_orphan: false },
    ] as unknown as OwnerSummary[];
    return { el, bar: barOf(flat((el.render as () => unknown).call(el))) };
  }

  it("has no watch picker, goes back to Shared, and says in ··· that it is shared, with the way to Camera framing", () => {
    const { el, bar } = shared();
    expect(bar).toContain(`class="wa-bar`);
    expect(bar).toContain("tb-back");
    expect(bar).toContain("<span>Shared</span>");
    expect(bar).toContain(">HTTP actions</h2>");
    expect(bar).not.toContain(">Complications</span>");
    expect(bar).not.toMatch(/watch-picker/);
    expect(bar).not.toContain(`class="help"`);
    el.topMenuOpen = true;
    const open = barOf(flat((el.render as () => unknown).call(el)));
    expect(open).toContain("Shared by every watch and phone.");
    expect(open).toContain(">Camera framing</button>");
  });

  it("says the count and the size in the bar, the waiting state as a tag, and when it was saved and who has it in ···", () => {
    const { el } = shared();
    const meta = flat((el.renderBarMeta as (d: unknown) => unknown).call(el, { document: { actions: [] } }));
    expect(meta).toContain("0 actions · ");
    expect(meta).toMatch(/of \d/);
    const saved = { revision: 3, hash: null, updated_at: new Date(Date.now() - 5 * 60_000).toISOString(), updated_by: "panel", handed_over: [], delivered: { "shared-w1": 3 } };
    el.record = saved;
    const tag = flat((el.renderWaitTag as () => unknown).call(el));
    expect(tag).toContain("Waiting for the watch");
    expect(tag).toContain("Chen's Watch");
    el.topMenuOpen = true;
    const menu = (record: Record<string, unknown>) => {
      el.record = record;
      return flat((el.renderTopMenu as (d: unknown, c: boolean) => unknown).call(el, undefined, false));
    };
    const text = menu(saved);
    expect(text).toContain("Saved ");
    expect(text).toContain("saved here");
    expect(text).toContain("Synced: Jesse's Watch.");
    expect(menu({ ...saved, revision: 0 })).toContain("Not saved yet. The first save makes the library.");
    // Every watch has it: no tag.
    el.record = { ...saved, delivered: { "shared-w1": 3, "shared-w2": 3 } };
    expect(flat((el.renderWaitTag as () => unknown).call(el))).toBe("");
  });

  it("takes no watch from the panel", () => {
    const { el } = shared();
    expect("ownerId" in el).toBe(false);
    expect("shellOwnsWatch" in el).toBe(false);
    expect(typeof el.openWatch).toBe("undefined");
  });
});
