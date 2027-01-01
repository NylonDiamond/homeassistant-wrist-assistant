import { describe, expect, it } from "vitest";
import { edgeSpeed, rowShift, rowSpot, type RowBox } from "../src/devices/row-drag.js";

const even = (n: number, gap = 0): RowBox[] => Array.from({ length: n }, (_, i) => ({ top: 100 + i * (70 + gap), height: 70 }));
const middle = (box: RowBox, by = 0) => box.top + box.height / 2 + by;

describe("where a dragged row goes", () => {
  it("stays until it is half a row away, either way", () => {
    const rows = even(5);
    expect(rowSpot(rows, 2, middle(rows[2]!))).toBe(2);
    expect(rowSpot(rows, 2, middle(rows[2]!, 34))).toBe(2);
    expect(rowSpot(rows, 2, middle(rows[2]!, 36))).toBe(3);
    expect(rowSpot(rows, 2, middle(rows[2]!, -34))).toBe(2);
    expect(rowSpot(rows, 2, middle(rows[2]!, -36))).toBe(1);
  });
  it("stops at the ends", () => {
    const rows = even(4);
    expect(rowSpot(rows, 1, -5000)).toBe(0);
    expect(rowSpot(rows, 1, 5000)).toBe(3);
  });
  it("passes a taller row at the middle of the way", () => {
    const rows = [{ top: 0, height: 40 }, { top: 40, height: 100 }, { top: 140, height: 40 }];
    expect(rowSpot(rows, 0, 20 + 49)).toBe(0);
    expect(rowSpot(rows, 0, 20 + 51)).toBe(1);
  });
  it("leaves no hole and no overlap, for every move", () => {
    const rows = [{ top: 0, height: 40 }, { top: 46, height: 100 }, { top: 152, height: 60 }, { top: 218, height: 40 }];
    for (let from = 0; from < rows.length; from++) for (let spot = 0; spot < rows.length; spot++) {
      const placed = rows.map((r, i) => ({ i, top: r.top + rowShift(rows, from, spot, i), height: r.height })).sort((a, b) => a.top - b.top);
      const order = rows.map((_, i) => i).filter((i) => i !== from);
      order.splice(spot, 0, from);
      expect(placed.map((r) => r.i)).toEqual(order);
      expect(placed[0]!.top).toBe(0);
      for (let i = 1; i < placed.length; i++) expect(placed[i]!.top - placed[i - 1]!.top - placed[i - 1]!.height).toBe(6);
    }
  });
});

describe("scrolling at the edge", () => {
  it("is still in the middle and faster toward the edge", () => {
    expect(edgeSpeed(400, 100, 700)).toBe(0);
    expect(edgeSpeed(690, 100, 700)).toBeGreaterThan(edgeSpeed(660, 100, 700));
    expect(edgeSpeed(110, 100, 700)).toBeLessThan(0);
    expect(edgeSpeed(5000, 100, 700)).toBe(900);
  });
});
