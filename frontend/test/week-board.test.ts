// The week board, a face only an iPad page has: its picture, a color for each
// calendar, which events a day has room for, where it is offered, and what it
// is on an iPhone's page.

import { describe, expect, it } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { SymbolBrowser } from "../src/symbols.js";
import { renderAddTile } from "../src/watch-pages/add-tile.js";
import { pageForOtherKind } from "../src/watch-pages/copy-to-kind.js";
import { type AddTileHost, NO_ICONS } from "../src/watch-pages/editor-host.js";
import { liveFace } from "../src/watch-pages/live-tiles.js";
import { type WeekEvent, WEEK_COLORS, layWeek, weekColors } from "../src/watch-pages/live/week-days.js";
import { weekEvents } from "../src/watch-pages/live/weekboard.js";
import { liveDraw, livePicture } from "../src/watch-pages/live/still.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, watchPageTiles } from "../src/watch-pages/model.js";
import { tileLooksFor } from "../src/watch-pages/tile-looks.js";
import { setWeekColor } from "../src/watch-pages/week-board.js";
import { WatchPagesDraft } from "../src/watch-pages/draft.js";
import { everyPlace } from "./every-place.js";

(globalThis as { document?: unknown }).document ??= { activeElement: null };
(globalThis as { HTMLElement?: unknown }).HTMLElement ??= class {};

function flatten(node: unknown): string {
  if (Array.isArray(node)) return node.map(flatten).join("");
  if (typeof node === "string" || typeof node === "number" || typeof node === "boolean") return String(node);
  if (typeof node !== "object" || node === null) return "";
  const { strings, values } = node as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((s, i) => s + (i < (values?.length ?? 0) ? flatten(values![i]) : "")).join("");
}

const PAGE = "7B1E0C2A-5D3F-4A8B-9C6D-000000000001", TILE = "7B1E0C2A-5D3F-4A8B-9C6D-000000000002";
const face = liveFace("weekboard")!;
const board = (extra: Record<string, unknown> = {}): WatchPageTile =>
  ({ id: TILE, entityId: "calendar.family", gridCol: 0, gridRow: 0, colSpan: 24, rowSpan: 13, tileControl: "live", live: { face: "weekboard" }, ...extra }) as unknown as WatchPageTile;
const day = (title: string, first: number, last = first, more: Partial<WeekEvent> = {}): WeekEvent => ({ title, colors: ["#5aa2ff"], first, last, allDay: last > first, clock: "9:00", isOver: false, ...more });

describe("the days", () => {
  const room = { room: 200, bar: 26, row: 48, more: 18, gap: 5 };

  it("has what lasts all day as bars, two beside each other on one line", () => {
    const laid = layWeek([day("Trip", 1, 3), day("Camp", 4, 9), day("Fair", 2, 2, { allDay: true }), day("Dentist", 1), day("Piano", 5)], 7, room);
    expect(laid.bars.map(({ event, lane }) => [event.title, lane])).toEqual([["Trip", 0], ["Fair", 1], ["Camp", 0]]);
    expect(laid.days.map((one) => one.rows.map((row) => row.title))).toEqual([[], ["Dentist"], [], [], [], ["Piano"], []]);
    expect(laid.days.every((one) => one.more === 0)).toBe(true);
  });

  it("says how many more there are on a full day, and what is over goes first", () => {
    const full = Array.from({ length: 14 }, (_, i) => day(`E${i}`, 2, 2, { isOver: i < 12 }));
    const [, , one] = layWeek(full, 7, room).days;
    expect(one!.rows.map((row) => row.title)).toEqual(["E11", "E12", "E13"]);
    expect(one!.more).toBe(11);
    // A fourth would fit, were it not for the words.
    expect(layWeek(full.slice(0, 3), 7, room).days[2]).toMatchObject({ more: 0 });
  });

  it("gives the bars no more than half of the room", () => {
    const laid = layWeek([...Array.from({ length: 6 }, (_, i) => day(`B${i}`, 0, 6)), day("Dentist", 0)], 7, room);
    expect(laid.lanes).toBe(3);
    expect(laid.days[0]).toMatchObject({ rows: [{ title: "Dentist" }], more: 3 });
    expect(laid.days[1]).toMatchObject({ rows: [], more: 3 });
  });

  it("puts an event on the day it begins, and one of a day and more over its days", () => {
    const at = (words: string) => new Date(words), from = at("2027-03-26T00:00:00");
    const made = weekEvents([
      { title: "Party", start: at("2027-03-26T22:00:00"), end: at("2027-03-27T02:00:00"), allDay: false, color: "#fff000" },
      { title: "Trip", start: at("2027-03-27T00:00:00"), end: at("2027-03-30T00:00:00"), allDay: true, color: "#fff000" },
    ], from, at("2027-03-27T12:00:00"));
    expect(made.map((one) => [one.title, one.first, one.last, one.allDay, one.isOver])).toEqual([["Party", 0, 0, false, true], ["Trip", 1, 3, true, false]]);
  });
});

it("shows what is in two calendars once, with both colors", () => {
  const start = new Date("2027-03-26T10:00:00"), end = new Date("2027-03-26T11:00:00"), one = { start, end, allDay: false };
  const made = weekEvents([{ ...one, title: "Skating", color: "#ff9d42" }, { ...one, title: "skating ", color: "#5aa2ff" }, { ...one, title: "Skating", end: new Date("2027-03-26T12:00:00"), color: "#38c98b" }], start, start);
  expect(made.map((event) => event.colors)).toEqual([["#ff9d42", "#5aa2ff"], ["#38c98b"]]);
});

describe("the colors", () => {
  it("are the calendar tile's in its order, and each one's own first", () => {
    expect([...weekColors(["a", "b", "c"]).values()]).toEqual(WEEK_COLORS.slice(0, 3));
    expect([...weekColors(["a", "b"], { b: "#FF9D42" }).values()]).toEqual([WEEK_COLORS[1], "#ff9d42"]);
    expect([...weekColors(["a", "b"], { a: "no color" }).values()]).toEqual(WEEK_COLORS.slice(0, 2));
  });
  it("are twelve different ones for twelve calendars", () => {
    expect(new Set(weekColors(Array.from({ length: 12 }, (_, i) => `c${i}`)).values()).size).toBe(12);
  });
  it("are kept on the tile, also for a calendar it found by itself", () => {
    const document = { schemaVersion: 1, pages: [{ id: PAGE, name: "P", columns: 36, items: [board()] }] } as unknown as WatchPagesDocument;
    const colorsOf = (doc: WatchPagesDocument) => ((doc.pages as WatchPage[])[0]!.items as WatchPageTile[])[0]!.calendarSourceColors;
    const one = setWeekColor(document, PAGE, TILE, "calendar.work", "#112233");
    expect(colorsOf(one)).toEqual({ "calendar.work": "#112233" });
    expect(colorsOf(setWeekColor(one, PAGE, TILE, "calendar.work", null))).toBeUndefined();
    expect(setWeekColor(document, PAGE, TILE, "calendar.work", "red")).toBe(document);
  });
});

describe("its picture", () => {
  const draw = (tile: WatchPageTile, width: number, height: number, isHome = true) => flatten(livePicture({ tile, face, device: "iphone", width, height, states: isHome ? LIVE_STATES : undefined, home: isHome ? LIVE_HOME : undefined }).body);

  it("is seven days, a month, or a line for each day where it is narrow", () => {
    for (const [width, height] of [[775, 500], [1160, 800], [775, 800], [390, 500], [390, 300], [580, 800]] as const) {
      for (const set of [{}, { weekFrom: "first" }, { weekView: "month" }]) {
        for (const isHome of [true, false]) {
          const text = draw(board({ live: { face: "weekboard", set } }), width, height, isHome);
          expect(text, `${width} x ${height} ${JSON.stringify(set)}`).not.toMatch(/undefined|NaN|\[object|[–—]|Invalid/);
        }
      }
    }
    expect(draw(board(), 775, 500, false)).toContain("Trip to the lake");
    expect(draw(board(), 775, 500)).toContain("This week");
  });

  it("knows the colors its tile has", () => {
    expect(liveDraw({ tile: board({ calendarSourceColors: { "calendar.family": "#112233" } }), face, device: "iphone", width: 775, height: 500, states: LIVE_STATES, home: LIVE_HOME }).calendarColors).toEqual({ "calendar.family": "#112233" });
  });
});

describe("where it is offered", () => {
  function hostOf(form: "ipad" | undefined, states: Record<string, unknown> = LIVE_STATES) {
    const draft = new WatchPagesDraft({ schemaVersion: 1, pages: [{ id: PAGE, name: "House", items: [], ...(form === "ipad" ? { columns: 36 } : {}) }] }, 1);
    return {
      hass: { ...LIVE_HOME, states }, icons: NO_ICONS, symbols: new SymbolBrowser(() => undefined), get document() { return draft.document; }, pageId: PAGE, get page() { return (draft.document.pages as WatchPage[])[0]!; },
      otherPages: [], catalog: undefined, cameraRefreshDefaults: { on: true, debounce: "5" }, templateRenders: new Map(), deviceSiblings: () => ({ selects: [], switches: [], sensors: [], all: [] }),
      loadImageSize: async () => undefined, selectSmartRule: () => undefined, busy: false, uiState: new Map<string, unknown>(), apply: (next: WatchPagesDocument) => draft.apply(next), endCoalesce: () => draft.endCoalesce(),
      selectTile: () => undefined, requestUpdate: () => undefined, close: () => undefined, device: "iphone", form,
    } as unknown as AddTileHost;
  }
  const names = (host: AddTileHost) => everyPlace((host as unknown as { uiState: Map<string, unknown> }).uiState, () => renderAddTile(host));

  it("is a card of an iPad page with a calendar, and of no other", () => {
    expect(names(hostOf("ipad"))).toContain(`>${face.name}<`);
    expect(names(hostOf(undefined))).not.toContain(face.name);
    expect(names(hostOf("ipad", Object.fromEntries(Object.entries(LIVE_STATES).filter(([id]) => !id.startsWith("calendar.")))))).not.toContain(`>${face.name}<`);
  });

  it("is a look of a calendar there, behind its first", () => {
    const of = (pad: boolean) => tileLooksFor({ ...LIVE_HOME, states: LIVE_STATES } as never, "calendar.family", true, true, pad).live.map((look) => look.key);
    expect(of(true)[1]).toBe("weekboard");
    expect(of(false)).not.toContain("weekboard");
    expect(of(true).filter((key) => key !== "weekboard")).toEqual(of(false));
    expect(tileLooksFor({ ...LIVE_HOME, states: LIVE_STATES } as never, "light.sofa", true, true, true).live.map((look) => look.key)).not.toContain("weekboard");
  });
});

it("is the calendar tile on an iPhone's page, with its calendars in their colors", () => {
  const live = { face: "weekboard", with: { calendars: ["calendar.work"] }, set: { weekView: "month", weekFrom: "first" } };
  const page = { id: PAGE, name: "P", columns: 36, items: [board({ live, calendarSourceColors: { "calendar.work": "#112233" } })] } as unknown as WatchPage;
  const [made] = watchPageTiles(pageForOtherKind(page, "iphone").page);
  expect(made).toMatchObject({ entityId: "calendar.family", rowSpan: 5, calendarSourceColors: { "calendar.work": "#112233" } });
  expect(made!.live).toEqual({ face: "calendar", with: { calendars: ["calendar.work"] } });
});
