// The stills of the family book (board 54): each is drawn at every size, and
// what a day, a child and a baby's log mean is the same as in the app.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { NO_ANSWERS } from "../src/watch-pages/live-answers.js";
import { renderLive } from "../src/watch-pages/live-settings.js";
import { LIVE_FACES, liveFace } from "../src/watch-pages/live-tiles.js";
import type { LiveDraw } from "../src/watch-pages/live/kit.js";
import { babyToday,  } from "../src/watch-pages/live/looks/family-baby.js";
import { type BookRow, babyOf, choresOf, clockIn, dayAfter, drunkOf, longSpan, onPaper, runningOf, sampleBaby, sampleChores, spanOf, weekdayOf } from "../src/watch-pages/live/looks/family-book.js";
import { starRows } from "../src/watch-pages/live/looks/family-chores.js";
import { familyLooks } from "../src/watch-pages/live/looks/family.js";
import { loadLooks } from "../src/watch-pages/live/looks/index.js";
import { type LiveStillInput, liveDraw } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? (values ?? []).map(text).join("") : strings.map((s, i) => s + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}
const icons = { render: (name: string) => `[${name}]` } as unknown as NonNullable<LiveStillInput["icons"]>;
const words = (markup: string): string => markup.replace(/<[^>]*>/g, "|").replace(/[|\s]+/g, " ").trim();

type Pages = Partial<Record<"chores" | "meals" | "baby", BookRow | null>>;
interface More { set?: Record<string, unknown>; device?: "iphone" | "watch"; size?: readonly [number, number]; calendar?: string }
function draw(id: string, pages: Pages | "none", { set, device = "iphone", size, calendar }: More = {}): LiveDraw & { asked: unknown[] } {
  const face = liveFace(id)!, [cols, rows] = size ?? face.size[device].first, unit = device === "watch" ? [16.8, 16.3] : [30.9, 32.6];
  const tile = { ...face.example, id: "T", colSpan: cols, rowSpan: rows, live: { face: id, ...(set === undefined ? {} : { set }), ...(calendar === undefined ? {} : { with: { calendar: [calendar] } }) } } as unknown as WatchPageTile;
  const states = pages === "none" ? undefined : { ...LIVE_STATES };
  const asked: unknown[] = [];
  const own = liveDraw({ tile, face, device, width: cols * unit[0]!, height: rows * unit[1]!, states: states as never, home: LIVE_HOME, icons });
  return { ...own, asked, answers: { ...NO_ANSWERS, book: (page: string, more?: unknown) => { asked.push([page, more]); return pages === "none" ? undefined : pages[page as "chores"]; } } as LiveDraw["answers"] };
}
const drawn = (t: LiveDraw): string => { const picture = familyLooks.stills[t.face.id]!(t); return `${picture.vars ?? ""} ${picture.cls ?? ""} ${text(picture.body)}`; };
const says = (t: LiveDraw): string => words(drawn(t));

const NOW = new Date(2026, 11, 23, 21, 41);
const TODAY = "2026-12-23";
const FACES = LIVE_FACES.filter((face) => face.board === 54);
const full = (): Pages => ({ chores: sampleChores(NOW), baby: sampleBaby(NOW) });
const chores = (more: BookRow): BookRow => ({ ...sampleChores(NOW), ...more });
beforeAll(() => loadLooks(54));
beforeEach(() => { vi.useFakeTimers({ now: NOW, toFake: ["Date"] }); });
afterEach(() => { vi.useRealTimers(); });

describe("the family", () => {
  it("has a drawing for each look of the board, and no other", () => {
    expect(Object.keys(familyLooks.stills).sort()).toEqual(FACES.map((face) => face.id).sort());
    expect([...Object.keys(familyLooks.plain ?? {}), ...(familyLooks.pictures ?? [])].sort()).toEqual(FACES.map((face) => face.id).sort());
  });

  it("is drawn at every size, with a book, with an empty one, with none and on its way", () => {
    const empty: Pages = { chores: { today: TODAY, kids: [], jobs: [], done: {} }, meals: { today: TODAY, meals: {}, often: [] }, baby: { babies: [], log: [] } };
    for (const face of FACES) for (const device of ["iphone", "watch"] as const) for (const size of [...face.size[device].drawn, ...face.size[device].least]) for (const pages of [full(), empty, { chores: null, meals: null, baby: null }, {}, "none"] as const) {
      const markup = drawn(draw(face.id, pages, { device, size }));
      expect(markup.length, face.id).toBeGreaterThan(100);
      expect(markup, `${face.id} ${device} ${size.join(" x ")}`).not.toMatch(/undefined|NaN|Infinity|\[object|[–—]|data-hit|animation/);
    }
  });

  it("says why there is nothing, and nothing while it is on its way", () => {
    const old = { chores: null, baby: null };
    for (const face of FACES) {
      expect(says(draw(face.id, old)), face.id).toContain("Needs an update");
      expect(says(draw(face.id, {})), face.id).not.toMatch(/Needs an update|Nothing|No jobs|Not yet/);
    }
    expect(choresOf(draw("chores", { chores: null })).missing).toBe("old");
    expect(choresOf(draw("chores", {})).missing).toBe("waiting");
  });

  it("gives a style that draws them itself plain facts", () => {
    for (const [id, plain] of Object.entries(familyLooks.plain ?? {})) for (const pages of [full(), {}, "none"] as const) {
      const said = plain(draw(id, pages))!;
      expect([said.name, said.value], id).not.toContain("");
      expect(said.isGone, id).toBe(pages !== "none" && Object.keys(pages).length === 0);
      expect(JSON.stringify(said)).not.toMatch(/undefined|NaN/);
    }
  });

  it("says in its options where the lists are edited", () => {
    const host = (id: string) => ({ tile: { ...liveFace(id)!.example, id: "T", live: { face: id } }, tileId: "T", device: "iphone", otherPages: [], cameraRefreshDefaults: { on: true, debounce: "5" }, templateRenders: new Map(), pageId: "P", document: { pages: [] }, hass: { states: {} }, commit: () => undefined, endCoalesce: () => undefined, coalesce: () => undefined, note: () => undefined, uiState: new Map() }) as never;
    for (const face of FACES) expect(text(renderLive(host(face.id))), face.id).toContain("in the iPhone app");
  });
});

describe("a day of the book", () => {
  it("is the home's own, wherever the browser is", () => {
    const late = new Date("2026-12-24T02:30:00Z");
    expect(clockIn(late, "America/New_York")).toEqual({ day: "2026-12-23", minute: 21 * 60 + 30 });
    expect(clockIn(late, "Asia/Tokyo").day).toBe("2026-12-24");
    expect(clockIn(NOW, "No/Where").day).toBe(TODAY);
    vi.setSystemTime(late);
    expect(choresOf(draw("chores", { chores: chores({ today: "2026-12-20", time_zone: "America/New_York" }) })).today).toBe("2026-12-23");
    // With no zone it is the day the home said last.
    expect(choresOf(draw("chores", { chores: chores({ today: "2026-12-20" }) })).today).toBe("2026-12-20");
  });

  it("counts on over a month and a year", () => {
    expect([dayAfter("2026-12-31", 1), dayAfter("2027-03-01", -1), dayAfter("2028-02-28", 1)]).toEqual(["2027-01-01", "2027-02-28", "2028-02-29"]);
    expect([weekdayOf("2026-12-21"), weekdayOf("2026-12-27")]).toEqual([0, 6]);
  });
});

describe("the jobs", () => {
  it("are of everybody with nobody picked, and of nobody for a child who left", () => {
    expect(choresOf(draw("chores", full())).isAll).toBe(true);
    const gone = draw("chores", full(), { set: { kid: "max" } });
    expect(choresOf(gone).missing).toBe("gone");
    expect(says(gone)).toContain("Nobody picked");
    expect(says(gone)).not.toContain("Mia");
    expect(says(draw("starchart", full(), { set: { kid: "max" } }))).toContain("Nobody picked");
  });

  it("say what is left, what waits, and what is done", () => {
    expect(says(draw("chores", full(), { set: { kid: "mia" } }))).toMatch(/Mia .*2 left.*Waiting for a look/);
    expect(says(draw("chores", full(), { set: { kid: "leo" } }))).toMatch(/Leo All done/);
    expect(says(draw("chores", full(), { set: { kid: "mia" }, size: [12, 2] }))).toContain("Set the table Mia, 2 left");
    // One left who has something to do goes before one who is done.
    expect(choresOf(draw("chores", { chores: chores({ done: { [TODAY]: Object.fromEntries(["m1", "m2", "m3", "m4", "m5"].map((id) => [id, { ok: true }])) } }) })).child!.id).toBe("leo");
  });

  it("offer the first job to a parent alone", () => {
    const empty = (is_parent: boolean) => says(draw("chores", { chores: chores({ kids: [], jobs: [], is_parent }) }));
    expect(empty(true)).toContain("Add the first");
    expect(empty(false)).toContain("A parent adds the jobs");
    expect(empty(false)).not.toContain("Add the first");
  });

  it("show no points where the tile leaves them out", () => {
    expect(drawn(draw("chores", full(), { set: { kid: "mia" } }))).toContain('class="coin"');
    expect(drawn(draw("chores", full(), { set: { kid: "mia", points: false } }))).not.toContain('class="coin"');
  });
});

describe("the star chart", () => {
  const cells = (page: BookRow, kid = "mia") => starRows(choresOf(draw("starchart", { chores: page }, { set: { kid } })), 7, 9);

  it("has a star for what was done, and says nothing of a day before the job", () => {
    const page = { today: TODAY, is_parent: true, kids: [{ id: "mia", name: "Mia" }], jobs: [{ id: "a", kid: "mia", name: "A", days: [], since: "2026-12-21" }, { id: "b", kid: "mia", name: "B", days: [2] }, { id: "c", kid: "mia", name: "C", once: "2026-12-22" }],
      done: { "2026-12-21": { a: { ok: true } }, [TODAY]: { b: { ok: false } }, "2026-12-22": { c: { ok: true } } } };
    expect(cells(page).map((row) => row.cells)).toEqual([
      ["empty", "empty", "empty", "empty", "star", "empty", "open"], ["none", "none", "none", "none", "none", "none", "waits"], ["none", "none", "none", "none", "none", "star", "none"],
    ]);
  });

  it("has a row for each child: a star for a whole day, today in numbers", () => {
    const all = starRows(choresOf(draw("starchart", full())), 7, 9);
    expect(all.map((row) => row.name)).toEqual(["Mia", "Leo", "Ava"]);
    expect(all.map((row) => row.cells.at(-1))).toEqual([[2, 5], "star", [1, 4]]);
  });

  it("hangs on the fridge the person has, with words that can be read on paper", () => {
    expect(drawn(draw("starchart", full(), { set: { fridge: "red" } }))).toContain("#a5342c");
    expect(drawn(draw("starchart", full()))).toContain("#3d7c80");
    expect(onPaper("#ffc94d")).not.toBe("#ffc94d");
    expect(onPaper("#2f5fa0")).toBe("#2f5fa0");
  });

  it("writes a name as it is, also one that looks like markup", () => {
    expect(drawn(draw("starchart", { chores: chores({ kids: [{ id: "mia", name: "<b>Al" }] }) }, { set: { kid: "mia" } }))).not.toContain("<b>Al");
  });
});

describe("the baby", () => {
  const minute = (m: number) => Math.round(NOW.getTime() / 1000) - m * 60;
  const page = (log: BookRow[], babies = [{ id: "noah", name: "Noah" }]): Pages => ({ baby: { babies, log } });

  it("is the first with nobody picked, and never another for one who left", () => {
    const two = page([{ kind: "wet", baby: "eva", at: minute(5) }, { kind: "bottle", baby: "noah", at: minute(60), amount: 4, unit: "oz" }], [{ id: "noah", name: "Noah" }, { id: "eva", name: "Eva" }]);
    expect(babyOf(draw("babylog", two)).log.map((one) => one.kind)).toEqual(["bottle"]);
    expect(babyOf(draw("babylog", two, { set: { baby: "eva" } })).name).toBe("Eva");
    const gone = draw("babylog", two, { set: { baby: "max" } });
    expect(babyOf(gone)).toMatchObject({ missing: "gone", log: [] });
    expect(says(gone)).toContain("Nobody picked");
    // Every baby is asked for: only so one who left is known.
    expect(gone.asked[0]).toEqual(["baby", { hours: 48 }]);
  });

  it("says how long ago, in words that are never too exact", () => {
    expect([0.4, 17, 141, 1500, 3000].map((m) => spanOf(m).map((one) => one.join("")).join(""))).toEqual(["Now", "17 min", "2h 21m", "1 day", "2 days"]);
    expect([runningOf(72 + 8 / 60), longSpan(667), longSpan(120), longSpan(9)]).toEqual(["1:12:08", "11 h 7 min", "2 h", "9 min"]);
  });

  it("counts today from the home's midnight, and only what there is", () => {
    const own = babyOf(draw("babylog", full()));
    expect(babyToday(own)).toEqual(["Today", "28 oz", "6 diapers", "11 h 7 min asleep"]);
    expect(babyToday(babyOf(draw("babylog", page([{ kind: "breast", side: "left", at: minute(30) }]))))).toEqual(["Today", "1 feeding"]);
    expect(babyToday(babyOf(draw("babylog", page([]))))).toEqual(["Nothing logged today"]);
  });

  it("makes no sum of two units", () => {
    const line = (amount: number, unit: string) => ({ kind: "bottle" as const, at: 0, amount, unit });
    expect(drunkOf([line(4, "oz"), line(5, "oz")])).toEqual({ amount: 9, unit: "oz" });
    expect(drunkOf([line(4, "oz"), line(120, "ml")])).toBeUndefined();
    expect(drunkOf([])).toBeUndefined();
  });
});
