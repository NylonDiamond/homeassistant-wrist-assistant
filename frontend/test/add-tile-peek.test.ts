import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type AddTileView, addTileView, dropPeek, leavePeek, peekPlace } from "../src/watch-pages/add-tile-visit.js";
import type { AddTileHost } from "../src/watch-pages/editor-host.js";

const setup = () => {
  const host = { uiState: new Map(), pageId: "p", requestUpdate: vi.fn() } as unknown as AddTileHost;
  const view = Object.assign(addTileView(host), { tab: "rooms", place: "kitchen" }) as AddTileView;
  const back = vi.fn();
  return { host, view, back, on: (place: string) => peekPlace(host, view, place, () => back) };
};

describe("a place under the pointer", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("shows while the pointer is on it, and the one picked stays picked", () => {
    const { host, view, back, on } = setup();
    on("garage");
    expect(view.peek).toBeUndefined();
    vi.advanceTimersByTime(80);
    expect(view.peek).toBe("garage");
    expect(view.place).toBe("kitchen");
    leavePeek(host, view);
    vi.advanceTimersByTime(150);
    expect(view.peek).toBeUndefined();
    expect(view.place).toBe("kitchen");
    expect(back).toHaveBeenCalledOnce();
  });
  it("shows while the pointer keeps moving on the row", () => {
    const { view, on } = setup();
    for (let i = 0; i < 10; i++) { on("garage"); vi.advanceTimersByTime(10); }
    expect(view.peek).toBe("garage");
  });
  it("stays through the gap between two rows", () => {
    const { host, view, on } = setup();
    on("garage");
    vi.advanceTimersByTime(80);
    leavePeek(host, view);
    vi.advanceTimersByTime(40);
    on("");
    vi.advanceTimersByTime(40);
    expect(view.peek).toBe("");
  });
  it("is nothing on the one picked, and on a row only passed", () => {
    const { host, view, on } = setup();
    on("garage");
    vi.advanceTimersByTime(80);
    on("kitchen");
    vi.advanceTimersByTime(80);
    expect(view.peek).toBeUndefined();
    on("garage");
    leavePeek(host, view);
    vi.advanceTimersByTime(500);
    expect(view.peek).toBeUndefined();
  });
  it("leaves the column where it is once a place is picked", () => {
    const { view, back, on } = setup();
    on("garage");
    vi.advanceTimersByTime(80);
    dropPeek(view);
    vi.advanceTimersByTime(500);
    expect(back).not.toHaveBeenCalled();
  });
});
