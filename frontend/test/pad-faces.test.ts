// Every face there is on an iPad page: an iPad draws an iPhone's faces at an
// iPhone's sizes, so a face added later needs nothing of its own for it. A copy
// to an iPad and from one keeps each big enough. Home Assistant has the same
// test in `tests/test_ipad_faces.py`.

import { describe, expect, it } from "vitest";

import type { DeviceKind } from "../src/library/client.js";
import { pageColumns } from "../src/page-kind.js";
import { pageForOtherKind } from "../src/watch-pages/copy-to-kind.js";
import { LIVE_FACES, type LiveFace, liveSizeFits } from "../src/watch-pages/live-tiles.js";
import { type WatchPage, tileGeometry, watchPageTiles } from "../src/watch-pages/model.js";

const drawn = (kind: DeviceKind) => (kind === "watch" ? "watch" : "iphone");

function twoOf(face: LiveFace, kind: DeviceKind): WatchPage {
  const [colSpan, rowSpan] = face.size[drawn(kind)].first;
  const domain = face.fits.find((fit) => fit.domains !== undefined)?.domains?.[0];
  const items = [0, 1].map((n) => ({
    id: `t${n}`, entityId: domain === undefined ? `live.${n}` : `${domain}.thing_${n}`, tileControl: "live", live: { face: face.id },
    gridCol: 0, gridRow: n * rowSpan, colSpan, rowSpan,
  }));
  return { id: "P", name: "P", items, ...(kind === "ipad" ? { columns: 36 } : {}) } as unknown as WatchPage;
}

describe("every face", () => {
  it.each<[DeviceKind, DeviceKind]>([["iphone", "ipad"], ["watch", "ipad"], ["ipad", "iphone"], ["ipad", "watch"]])("is big enough in a copy from %s to %s", (source, target) => {
    const wrong: string[] = [];
    for (const face of LIVE_FACES) {
      const made = pageForOtherKind(twoOf(face, source), target).page;
      const places = watchPageTiles(made).map((tile) => tileGeometry(tile));
      if (pageColumns(made) !== (target === "ipad" ? 36 : 12) || places.length !== 2) wrong.push(`${face.id}: ${places.length} tiles`);
      for (const p of places) {
        if (!liveSizeFits(face, drawn(target), p.colSpan, p.rowSpan) || p.col + p.colSpan > pageColumns(made)) wrong.push(`${face.id} ${p.colSpan}x${p.rowSpan}`);
      }
      const [a, b] = places;
      if (a !== undefined && b !== undefined && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan && a.col < b.col + b.colSpan && b.col < a.col + a.colSpan) wrong.push(`${face.id} overlap`);
    }
    expect(wrong).toEqual([]);
  });
});
