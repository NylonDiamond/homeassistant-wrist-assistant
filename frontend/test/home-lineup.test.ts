// Home's lineup for one device (plan step 6): what is on it, in its order,
// a group per kind, Edit on each line and "Open in Pages" and the like on each
// group; and the Devices tab's Overview, the boards as one table.

import { describe, expect, it } from "vitest";
import { html } from "lit";
import { readFileSync } from "node:fs";

import { libraryOf } from "../src/library/model.js";
import { lineupGroups } from "../src/home-lineup.js";
import { LINEUP_HIDDEN_TAG, LINEUP_OWN_TAG, renderLineupGroup } from "../src/home-lineup-look.js";
import type { LibraryKind } from "../src/library/client.js";
import { SEED_MAY_LAND_EMPTY_TEXT, WAIT_FOR_IPHONE_TEXT, WAIT_WATCH_UPDATE_TEXT } from "../src/watch-settings.js";
import { CAMERA, CHEN, CHEN_MENU, JESSE, LIGHTS, PAGE1, SMART, summary } from "./library-fixture.js";
import { flat } from "./library-editor-home.js";

const PANEL = readFileSync(new URL("../src/panel.ts", import.meta.url), "utf8");

function groups(ownerId: string, kind: "watch" | "iphone" = "watch") {
  const calls: string[] = [];
  const out = lineupGroups(libraryOf(summary()), ownerId, kind, {
    onEdit: (k: LibraryKind, id: string) => calls.push(`edit:${k}:${id}`),
    onChange: (k: LibraryKind) => calls.push(`change:${k}`),
  });
  return { out, calls };
}

describe("a device's lineup on Home", () => {
  it("lists its pages in its swipe order, its status pages, then the two menus it uses", () => {
    const { out } = groups(CHEN);
    expect(out.map((g) => g.title)).toEqual(["Pages", "Status pages", "Menus"]);
    expect(out[0]!.lines.map((l) => l.name)).toEqual(["Camera", "Lights"]);
    expect(out[1]!.lines.map((l) => l.name)).toEqual(["Lights"]);
    expect(out[2]!.lines.map((l) => l.name)).toEqual(["Chen's menu", "Entity quick menu"]);
    // A menu named for its kind says the kind only once.
    expect(out[2]!.lines.map((l) => l.detail)).toEqual(["Anywhere menu", undefined]);
    expect(out[2]!.strip).toBe(true);
  });

  it("fades a page hidden on the device, and leaves out the watch's own system pages", () => {
    const pages = groups(JESSE).out[0]!.lines;
    expect(pages.map((l) => [l.name, l.hidden === true])).toEqual([["Smart", false], ["New Page 1", true]]);
  });

  it("opens a line in its tab's editor and a group's Open in on its board", () => {
    const { out, calls } = groups(CHEN);
    out[0]!.lines[0]!.action!.onClick();
    out[2]!.lines[0]!.action!.onClick();
    out[1]!.change!.onClick();
    expect(calls).toEqual(["edit:pages:AAAA0000-0000-4000-8000-000000000002", `edit:menus:${CHEN_MENU}`, "change:status_pages"]);
    expect(out[2]!.lines[1]!.action!.title).toBe("Edit Entity quick menu");
    expect(out[2]!.lines.map((l) => l.key)).toEqual(["anywhere", "entity"]);
  });

  it("says a too old watch waits for its update, not that it uses no menu, once its iPhone is done", () => {
    const out = lineupGroups(libraryOf({ ...summary(), picks: {} }), "w", "watch", {
      waitsForIphone: true,
      phoneMoves: true,
      appVersion: "3.0.1",
      onEdit: () => {}, onChange: () => {},
    });
    const menus = out.find((g) => g.key === "menus")!;
    expect(menus.empty).toContain(WAIT_WATCH_UPDATE_TEXT);
    expect(menus.empty).not.toContain("uses no menu");
    expect(menus.add).toBeUndefined();
  });

  it("draws its page pictures at the width it is handed, an iPhone's narrower", () => {
    const width = (kind: "watch" | "iphone", pageWidth: number | undefined) => {
      const out = lineupGroups(libraryOf(summary()), CHEN, kind, {
        ...(pageWidth === undefined ? {} : { pageWidth }),
        onEdit: () => {}, onChange: () => {},
      });
      const match = /width:(\d+)px/.exec(flat(out[0]!.lines[0]!.picture));
      return match === null ? undefined : Number(match[1]);
    };
    expect(width("watch", undefined)).toBe(56);
    expect(width("watch", 140)).toBe(140);
    expect(width("iphone", 140)).toBe(100);
  });

  it("hands each page and status page its drag and its remove, the remove knowing the one after it", () => {
    const seen: string[] = [];
    const drag = { on: true, dragging: false, over: false, after: false, onStart: () => {}, onOver: () => {}, onDrop: () => {}, onEnd: () => {}, onKey: () => {} };
    const out = lineupGroups(libraryOf(summary()), CHEN, "watch", {
      arrange: {
        // An asked order shows first: Lights before Camera.
        order: (kind) => (kind === "pages" ? [LIGHTS] : undefined),
        drag: (kind, pick, index) => { seen.push(`drag:${kind}:${index}:${pick.entry.name}`); return drag; },
        remove: (kind, pick, next) => { seen.push(`rm:${kind}:${pick.entry.name}:${next?.toUpperCase() ?? "end"}`); return { title: `Take ${pick.entry.name} off`, onClick: () => {} }; },
        under: (kind) => (kind === "pages" ? html`<p>said</p>` : undefined),
      },
      onEdit: () => {}, onChange: () => {},
    });
    expect(out[0]!.lines.map((l) => l.name)).toEqual(["Lights", "Camera"]);
    expect(seen).toContain("drag:pages:0:Lights");
    expect(seen).toContain(`rm:pages:Lights:${CAMERA}`);
    expect(seen).toContain("rm:pages:Camera:end");
    expect(seen.some((s) => s.startsWith("rm:status_pages:"))).toBe(true);
    // Menus are used, not kept: no drag, no remove.
    expect(out[2]!.lines.every((l) => l.drag === undefined && l.remove === undefined)).toBe(true);
    expect(out[0]!.under).toBeDefined();
    expect(out[1]!.under).toBeUndefined();
    const text = flat(renderLineupGroup(out[0]!));
    expect(text).toContain(`class="hl-grip"`);
    expect(text).toContain(`class="hl-rm"`);
    expect(text).toContain("Take Lights off");
    expect(text).toContain("<p>said</p>");
  });

  it("wears the preview's own styles, so a camera's snapshot is drawn", () => {
    const source = readFileSync(new URL("../src/home-lineup.ts", import.meta.url), "utf8");
    expect(source).toMatch(/static override styles = \[watchPagePreviewStyles, watchFrameStyles, statusPagesViewStyles,/);
  });

  it("names the device kind in its empty lines and its sub line", () => {
    const { out } = groups("nobody", "iphone");
    expect(out.map((g) => g.lines.length)).toEqual([0, 0, 0]);
    expect(out.map((g) => g.empty)).toEqual(["No pages on this iPhone yet.", "No status pages on this iPhone yet.", "This iPhone uses no menu yet."]);
    expect(out[0]!.sub).toBe("What you swipe through on the iPhone, in this order.");
  });

  it("says where each group's button goes, and gives each empty box one button to the same board", () => {
    const { out, calls } = groups("nobody", "iphone");
    expect(out.map((g) => g.change!.label)).toEqual(["Open in Pages", "Open in Status pages", "Open in Menus"]);
    expect(out.map((g) => g.add!.label)).toEqual(["Add pages", "Add status pages", "Pick a menu"]);
    for (const g of out) g.add!.onClick();
    expect(calls).toEqual(["change:pages", "change:status_pages", "change:menus"]);
    const text = flat(renderLineupGroup(out[2]!));
    expect(text).toContain("This iPhone uses no menu yet.");
    expect(text).toContain(`class="hl-new-btn"`);
    expect(text).toContain("Pick a menu");
    expect(text).not.toContain("Open in Menus");
    expect(text).not.toContain(">Change");
  });

  it("makes New page and New status page on the device when the host can, and leaves menus to their board", () => {
    const made: string[] = [];
    const out = lineupGroups(libraryOf(summary()), "nobody", "watch", { onEdit: () => undefined, onChange: (k) => made.push(`change:${k}`), onNew: (k) => made.push(`new:${k}`) });
    expect(out.map((g) => g.add!.label)).toEqual(["New page", "New status page", "Pick a menu"]);
    for (const g of out) g.add!.onClick();
    expect(made).toEqual(["new:pages", "new:status_pages", "change:menus"]);
  });

  it("says a watch waits for its iPhone where Home Assistant holds none of a kind and its iPhone may still move it", () => {
    const draw = { waitsForIphone: true, onEdit: () => undefined, onChange: () => undefined };
    const waiting = lineupGroups(libraryOf(summary()), "nobody", "watch", draw);
    expect(waiting.map((g) => g.empty)).toEqual([
      `No pages from this watch yet. ${WAIT_FOR_IPHONE_TEXT}`,
      `No status pages from this watch yet. ${WAIT_FOR_IPHONE_TEXT}`,
      `No menus from this watch yet. ${WAIT_FOR_IPHONE_TEXT}`,
    ]);
    for (const g of waiting) {
      expect(g.empty).not.toMatch(/[–—]| - /);
      // Open in still opens the board, but the box offers no button to start
      // over while the iPhone's move may still come.
      expect(g.change).toBeDefined();
      expect(g.add).toBeUndefined();
    }
    // A watch whose records are here keeps its own empty lines.
    const held = lineupGroups(libraryOf(summary()), CHEN, "watch", draw);
    expect(held.map((g) => g.empty)).toEqual(groups(CHEN).out.map((g) => g.empty));
    // A new watch with nothing to wait for still says there is none yet.
    expect(groups("nobody").out.map((g) => g.empty)).toEqual(["No pages on this watch yet.", "No status pages on this watch yet.", "This watch uses no menu yet."]);
    expect(PANEL).toContain(`waitsForIphone: row.kind === "watch" && noRecordStart(this.ownerOf(ownerId)) === "wait"`);
  });

  it("makes no flat claim about the watch while its seed may still be landing", () => {
    const draw = { seedMayLand: true, onEdit: () => undefined, onChange: () => undefined };
    expect(SEED_MAY_LAND_EMPTY_TEXT).toBe("Nothing here from this watch yet. Open HouseLit on it.");
    const landing = lineupGroups(libraryOf(summary()), "nobody", "watch", draw);
    expect(landing.map((g) => g.empty)).toEqual([SEED_MAY_LAND_EMPTY_TEXT, SEED_MAY_LAND_EMPTY_TEXT, SEED_MAY_LAND_EMPTY_TEXT]);
    // It may still start one, as nothing waits.
    expect(landing.every((g) => g.add !== undefined)).toBe(true);
    // A kind with a record keeps its own line.
    const held = lineupGroups(libraryOf(summary()), CHEN, "watch", draw);
    expect(held.map((g) => g.empty)).toEqual(groups(CHEN).out.map((g) => g.empty));
    // After those minutes the words are the plain ones again.
    const over = lineupGroups(libraryOf(summary()), "nobody", "watch", { ...draw, seedMayLand: false });
    expect(over.map((g) => g.empty)).toEqual(groups("nobody").out.map((g) => g.empty));
    expect(PANEL).toContain("seedMayLand: seedMayLand(this.ownerOf(ownerId))");
  });

  it("draws a group as a shelf: its count, every card, a New page card last, and a tag on a hidden line", () => {
    const text = flat(renderLineupGroup(groups(JESSE).out[0]!));
    expect(text).toContain(`<details class=collection data-kind=pages data-count=2`);
    expect(text).toContain(`<span class="hl-title" role="heading" aria-level="3">Pages`);
    expect(text.indexOf("</summary>")).toBeLessThan(text.indexOf(`data-line=${SMART}`));
    expect(text).toContain(`<span class="hl-n">2</span>`);
    expect(text).toContain(`<li class="hl-line hl-new">`);
    expect(text).not.toContain("Open in Pages");
    expect(text).not.toContain("See all");
    expect(text).toContain(`<em class="hl-tag">${LINEUP_HIDDEN_TAG}</em>`);
    expect(text).toContain(`data-line=${SMART}`);
    expect(text).toContain(`data-line=${PAGE1}`);
  });

  it("tags a device's own screens Not shared", () => {
    const text = flat(renderLineupGroup({
      key: "own", title: "This watch's own", icon: "sliders", hue: "grey", noCount: true, empty: "",
      lines: [{ key: "settings", name: "Settings", tag: LINEUP_OWN_TAG, action: { label: "Open", title: "Settings", href: "/x", onClick: () => undefined } }],
    }));
    expect(text).toContain(`<em class="hl-tag own">Not shared</em>`);
    expect(text).not.toContain(`class="hl-n"`);
    expect(text).toContain(`<a class="hl-edit" href=/x`);
    // A screen opens on the whole card; a list's lines are not folded.
    expect(text).toContain(`aria-label=Settings`);
    expect(text).not.toContain("See all");
  });
});

describe("Home's All devices", () => {
  it("stacks the tabs' own boards, embedded under one search, then complications, every-device and own parts", () => {
    const all = PANEL.slice(PANEL.indexOf("  private renderHomeAll() {"), PANEL.indexOf("  private renderHomeAllTable("));
    const order = [`board("pages"`, `board("status_pages"`, `board("menus"`, `part("Complications and widgets"`, "part(HOME_LIBRARY_TITLE", `part("Each device's own"`];
    const at = order.map((p) => all.indexOf(p));
    for (const [i, n] of at.entries()) expect(n, order[i]).toBeGreaterThan(-1);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(all).toContain("embedded: true, searchText: q,");
    expect(all).toContain(`placeholder="Find a thing"`);
  });

  it("shows Pages, Status pages or Menus one at a time, picked in the head, with a way to each tab", () => {
    const all = PANEL.slice(PANEL.indexOf("  private renderHomeAll() {"), PANEL.indexOf("  private renderHomeAllTable("));
    expect(all).toContain("<h2>All devices</h2>");
    expect(all).toContain(`<div class="ha-seg" role="group" aria-label="Show">`);
    expect(all).toContain(`aria-pressed=\${show === b.key ? "true" : "false"}`);
    expect(all).toContain("?hidden=${show !== key}");
    expect(all).toContain("Open in ${label}");
    for (const tab of ["ALL_PAGES_PATH", "ALL_STATUS_PAGES_PATH", "ALL_MENUS_PATH"]) expect(all).toContain(`tab: ${tab} }`);
  });

  it("puts a lock in every box of what is on every device, and watch only for an iPhone's Voice", () => {
    expect(PANEL).toContain(`title="Shared by every device. Nothing to pick.">\${uiIcon("lock")}</span>`);
    expect(PANEL).toContain(`this.renderHomeAllTable("Shared", "Thing", rows,`);
    expect(PANEL).toContain(`const why = id === "voice" ? "watch only" : "in the app";`);
  });
});
