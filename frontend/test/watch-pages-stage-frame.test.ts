// The page editor's preview frames: each preview stands in a frame of a set
// height and its page scrolls inside it, with a fade at the foot while more
// is below, and Show whole page draws it at its full height, remembered in
// this browser.

import { describe, expect, it } from "vitest";
import { STAGE_WHOLE_KEY, autoScrollStep, cappedScrollStep, frameScrollState, loadStageWhole, pullScrollLimit, saveStageWhole } from "../src/watch-pages/stage.js";

describe("a preview frame's scroll state", () => {
  it("is not cut and has nothing more while the page fits the frame", () => {
    expect(frameScrollState(0, 600, 600)).toEqual({ cut: false, more: false });
    expect(frameScrollState(0, 600, 420)).toEqual({ cut: false, more: false });
    // A pixel of rounding is nothing.
    expect(frameScrollState(0, 600, 601)).toEqual({ cut: false, more: false });
  });

  it("is cut while the page is taller, with more below until scrolled to the foot", () => {
    expect(frameScrollState(0, 600, 1400)).toEqual({ cut: true, more: true });
    expect(frameScrollState(400, 600, 1400)).toEqual({ cut: true, more: true });
    expect(frameScrollState(800, 600, 1400)).toEqual({ cut: true, more: false });
    // A fractional scroll at the foot still reads as the foot.
    expect(frameScrollState(799.4, 600, 1400)).toEqual({ cut: true, more: false });
  });

  it("scrolls a frame while a dragged tile nears its top or its foot, and not in its middle", () => {
    // The frame from 200 to 800 on screen.
    expect(autoScrollStep(500, 200, 800)).toBe(0);
    expect(autoScrollStep(205, 200, 800)).toBeLessThan(0);
    expect(autoScrollStep(795, 200, 800)).toBeGreaterThan(0);
  });
});

describe("a drag's scroll in a frame", () => {
  it("never scrolls down past where the device ends, however long the tile hangs at the foot", () => {
    // The device reaches 500px past the frame's height.
    expect(cappedScrollStep(18, 0, 500)).toBe(18);
    expect(cappedScrollStep(18, 490, 500)).toBe(10);
    expect(cappedScrollStep(18, 500, 500)).toBe(0);
    // Already past it, with the dragged tile hanging below: it stays put.
    expect(cappedScrollStep(18, 640, 500)).toBe(0);
  });

  it("always scrolls up, and leaves no step alone", () => {
    expect(cappedScrollStep(-18, 640, 500)).toBe(-18);
    expect(cappedScrollStep(-9, 0, 0)).toBe(-9);
    expect(cappedScrollStep(0, 200, 500)).toBe(0);
  });

  it("stops a pull a few rows past the foot the page had, however long it is held there", () => {
    // A 600px frame on an 800px page, the pointer held at its foot: every
    // pixel scrolled makes the pulled tile, and the page, a pixel taller.
    let top = 200;
    let page = 800;
    for (let frame = 0; frame < 600; frame++) {
      const step = cappedScrollStep(6, top, pullScrollLimit(page - 600, page - 800, 52));
      top += step;
      page += step;
    }
    expect({ top, page }).toEqual({ top: 252, page: 852 });
    // A page a pull made shorter gives no more room than it has.
    expect(pullScrollLimit(100, -40, 52)).toBe(152);
  });
});

describe("Show whole page's memory", () => {
  const memory = () => {
    const kept = new Map<string, string>();
    return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
  };

  it("is off until pressed, and remembers either way", () => {
    const store = memory();
    expect(loadStageWhole(store)).toBe(false);
    saveStageWhole(true, store);
    expect(store.kept.get(STAGE_WHOLE_KEY)).toBe("1");
    expect(loadStageWhole(store)).toBe(true);
    saveStageWhole(false, store);
    expect(loadStageWhole(store)).toBe(false);
    expect(STAGE_WHOLE_KEY).toBe("wrist-assistant-panel.pages.whole.v1");
  });

  it("is off, and never throws, where the browser keeps nothing", () => {
    const broken = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
    expect(loadStageWhole(broken)).toBe(false);
    expect(() => saveStageWhole(true, broken)).not.toThrow();
    expect(loadStageWhole(undefined)).toBe(false);
  });
});
