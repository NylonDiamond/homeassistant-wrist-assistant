// What a still asks the home beside its states: each question once, all the
// counts in one message, and nothing where nobody drew it.

import { beforeAll, describe, expect, it, vi } from "vitest";
import { answerLive, liveConnection } from "../dev/live-answers.js";
import { LIVE_HOME, LIVE_STATES } from "../dev/live-home.js";
import { NO_ANSWERS, askSaid, askBook, askEvents, askItems, askLiveAnswers, askMark, askPrices, liveAnswersOf, liveCountKey, liveDoneKey, onLiveAnswers } from "../src/watch-pages/live-answers.js";
import { type LiveEntity, LIVE_FACES, LIVE_PAGES, liveFace } from "../src/watch-pages/live-tiles.js";
import { loadAllLooks } from "../src/watch-pages/live/looks/index.js";
import { type LiveStillInput, WaLiveStill, liveStillDrawn } from "../src/watch-pages/live/still.js";
import type { WatchPageTile } from "../src/watch-pages/model.js";

beforeAll(async () => { await loadAllLooks(); });
const settled = () => new Promise((done) => setTimeout(done, 5));

function text(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).join("");
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return "";
  const { strings, values } = value as { strings?: readonly string[]; values?: readonly unknown[] };
  return strings === undefined ? "" : strings.map((part, i) => part + (i < (values?.length ?? 0) ? text(values![i]) : "")).join("");
}

describe("the answers of a home", () => {
  it("are asked for once, and all counts in one message", async () => {
    const sent: Record<string, unknown>[] = [];
    const connection = liveConnection(0, (message) => sent.push(message));
    let told = 0;
    const stop = onLiveAnswers(connection, () => told++);
    const asks = [askItems("todo.shopping"), askItems("todo.shopping"), askMark(liveCountKey("Coffee", "day")), askMark(liveCountKey("Eggs", "day"))];
    askLiveAnswers(connection, asks);
    askLiveAnswers(connection, asks);
    await settled();
    askLiveAnswers(connection, asks);
    expect(sent.map((one) => one.type).sort()).toEqual(["todo/item/list", "wrist_assistant/tile_marks_get"]);
    expect(sent.find((one) => one.type === "wrist_assistant/tile_marks_get")!.entity_ids).toEqual(["count:day:coffee", "count:day:eggs"]);
    expect(told).toBeGreaterThan(0);
    stop();
  });

  it("are asked again only when they are old, and an old one stays until the new one comes", async () => {
    const sent: unknown[] = [];
    const connection = liveConnection(0, (message) => sent.push(message));
    const now = Date.now();
    askLiveAnswers(connection, [askItems("todo.shopping")], now);
    await settled();
    askLiveAnswers(connection, [askItems("todo.shopping")], now + 30_000);
    expect(sent.length).toBe(1);
    askLiveAnswers(connection, [askItems("todo.shopping")], now + 61_000);
    expect(sent.length).toBe(2);
    expect(liveAnswersOf(connection, () => undefined).items("todo.shopping")).toHaveLength(6);
  });

  it("are not asked twice of an integration that does not know them", async () => {
    let asked = 0;
    const connection = { sendMessagePromise: async () => { asked++; throw { code: "unknown_command" }; } } as never;
    askLiveAnswers(connection, [askPrices("sensor.a")]);
    await settled();
    askLiveAnswers(connection, [askPrices("sensor.a"), askPrices("sensor.b")], Date.now() + 86_400_000);
    expect(asked).toBe(1);
    expect(liveAnswersOf(connection, () => undefined).prices("sensor.a")).toBeUndefined();
  });

  it("of the family book are read again once it changed, and the old page stays until then", async () => {
    let rev = 5, say: ((event: { rev: number }) => void) | undefined, told = 0, subscribed = 0;
    const sent: Record<string, unknown>[] = [];
    const connection = {
      sendMessagePromise: async (message: Record<string, unknown>) => { sent.push(message); const at = rev; await settled(); return { rev: at, today: "2026-12-23" }; },
      subscribeMessage: async (listener: typeof say) => { subscribed++; say = listener; listener!({ rev }); return async () => undefined; },
    } as never;
    onLiveAnswers(connection, () => told++);
    const now = Date.now(), ask = askBook("meals", { days: 7 });
    const page = () => liveAnswersOf(connection, () => undefined).book("meals", { days: 7 });
    expect(page()).toBeUndefined();
    askLiveAnswers(connection, [ask, askBook("chores")], now);
    await settled(); await settled();
    expect(sent.map((one) => one.type)).toEqual(["wrist_assistant/meals_get", "wrist_assistant/chores_get"]);
    expect(sent[0]).toEqual({ type: "wrist_assistant/meals_get", days: 7 });
    askLiveAnswers(connection, [ask], now + 1000);
    expect(sent).toHaveLength(2);
    // The same number again is no news.
    const before = told;
    say!({ rev });
    expect(told).toBe(before);
    say!({ rev: ++rev });
    expect(told).toBe(before + 1);
    expect(page()!.rev).toBe(5);
    askLiveAnswers(connection, [ask], now + 2000);
    // And once more while that one is on its way: it may be older than that.
    say!({ rev: ++rev });
    askLiveAnswers(connection, [ask], now + 2001);
    expect(sent).toHaveLength(3);
    expect(page()!.rev).toBe(5);
    await settled(); await settled();
    askLiveAnswers(connection, [ask], now + 2002);
    expect(sent).toHaveLength(4);
    await settled(); await settled();
    expect(page()!.rev).toBe(7);
    expect(subscribed).toBe(1);
  });

  it("of the family book say when the integration has none", async () => {
    const connection = { sendMessagePromise: async () => { throw { code: "unknown_command" }; }, subscribeMessage: async () => { throw { code: "unknown_command" }; } } as never;
    const page = () => liveAnswersOf(connection, () => undefined).book("chores");
    askLiveAnswers(connection, [askBook("chores")]);
    expect(page()).toBeUndefined();
    await settled();
    expect(page()).toBeNull();
    expect(NO_ANSWERS.book("chores")).toBeUndefined();
  });

  it("are read as the drawings want them", async () => {
    const connection = liveConnection();
    const asked: Parameters<typeof askLiveAnswers>[1][number][] = [];
    const read = () => liveAnswersOf(connection, (ask) => asked.push(ask));
    const all = () => {
      const a = read();
      return { events: a.events(["calendar.trash", "calendar.family"], 7), items: a.items("todo.shopping"), mark: a.mark(liveCountKey("x eggs", "day")), prices: a.prices("sensor.electricity_price"), usual: a.usual("sensor.day_energy"), days: a.forecast("weather.home", "daily"), hours: a.forecast("weather.home", "hourly"), picks: a.picks("media_player.tv"), fields: a.fields("script.set_the_evening") };
    };
    expect(Object.values(all()).every((one) => one === undefined)).toBe(true);
    askLiveAnswers(connection, asked);
    await settled();
    const got = all();
    expect(got.events!.map((one) => one.start.getTime())).toEqual([...got.events!.map((one) => one.start.getTime())].sort((a, b) => a - b));
    expect(got.events!.find((one) => one.title === "Recycling")).toMatchObject({ allDay: true, calendar: "calendar.trash" });
    // A day alone begins at the person's own midnight.
    expect(got.events!.find((one) => one.title === "Recycling")!.start.getHours()).toBe(0);
    expect(got.items!.filter((one) => one.done).map((one) => one.name)).toEqual(["Butter"]);
    expect(got.mark).toMatchObject({ n: 4, on: true });
    expect(got.prices!.rows).toHaveLength(48);
    expect(got.usual!.days).toBe(28);
    expect([got.days!.length, got.hours!.length]).toEqual([7, 30]);
    expect(got.picks!.now).toBe("Morning Jazz");
    expect(got.fields!.map((one) => one.key)).toEqual(["mood", "music"]);
  });

  describe("when a sensor last said the same again", () => {
    const NOW = new Date();
    const at = (minutes: number) => NOW.getTime() - minutes * 60_000;
    const sensor = (id: string, minutes: number) => ({ entity_id: id, state: "112", attributes: {}, last_changed: new Date(at(minutes)).toISOString(), last_updated: new Date(at(minutes)).toISOString() }) as unknown as LiveEntity;
    /** A home where each sensor said so at a time of its own, since another. */
    const home = (said: Record<string, readonly [at: number, since: number]>) => {
      const sent: string[][] = [];
      return { sent, connection: { sendMessagePromise: (message: { type: string; entity_ids: string[] }) => {
        expect(message.type).toBe("wrist_assistant/reported_get");
        sent.push(message.entity_ids);
        return Promise.resolve({ reported: Object.fromEntries(message.entity_ids.flatMap((id) => (said[id] === undefined ? [] : [[id, { at: said[id]![0] / 1000, changed: said[id]![1] / 1000 }]]))) });
      } } as never };
    };
    const said = (connection: never, one: LiveEntity, asks: Parameters<typeof askLiveAnswers>[1][number][] = []) => liveAnswersOf(connection, (ask) => asks.push(ask), NOW).said(one);

    it("is asked for only once its change is some minutes old", () => {
      const { connection } = home({});
      const asks: Parameters<typeof askLiveAnswers>[1][number][] = [];
      expect(said(connection, sensor("sensor.a", 2.9), asks)).toBe(at(2.9));
      expect(asks).toEqual([]);
      expect(said(connection, sensor("sensor.a", 3.1), asks)).toBe(at(3.1));
      expect(asks.map((ask) => ask.key)).toEqual([askSaid("sensor.a").key]);
      expect(NO_ANSWERS.said(undefined)).toBeUndefined();
    });

    it("counts for the number it was said of, and for no other", async () => {
      const { connection } = home({ "sensor.a": [at(1), at(28)], "sensor.b": [at(1), at(6)] });
      askLiveAnswers(connection, [askSaid("sensor.a"), askSaid("sensor.b"), askSaid("sensor.c")], NOW.getTime());
      await settled();
      const asks: Parameters<typeof askLiveAnswers>[1][number][] = [];
      expect(said(connection, sensor("sensor.a", 28), asks)).toBe(at(1));
      // Heard of a minute ago: that is new enough.
      expect(asks).toEqual([]);
      // Another number came since, that these states do not have yet.
      expect(said(connection, sensor("sensor.b", 28))).toBe(at(28));
      expect(said(connection, sensor("sensor.c", 28))).toBe(at(28));
    });

    it("goes in one message of at most 20, about once a minute", async () => {
      const { connection, sent } = home({});
      const asks = Array.from({ length: 23 }, (_, i) => askSaid(`sensor.s${i}`));
      askLiveAnswers(connection, asks, 1_000_000);
      await settled();
      expect(sent.map((ids) => ids.length)).toEqual([20, 3]);
      const some = home({ "sensor.a": [at(1), at(28)] });
      for (const now of [0, 30, 54, 60, 90, 120]) { askLiveAnswers(some.connection, [askSaid("sensor.a")], 1_000_000 + now * 1000); await settled(); }
      expect(some.sent.length).toBe(3);
    });

    it("stays the last change where the integration does not know the question", async () => {
      let sent = 0;
      const connection = { sendMessagePromise: () => { sent++; return Promise.reject({ code: "unknown_command" }); } } as never;
      for (const now of [1, 2, 3]) { askLiveAnswers(connection, [askSaid("sensor.a")], now * 600_000); await settled(); }
      expect(sent).toBe(1);
      expect(said(connection, sensor("sensor.a", 28))).toBe(at(28));
    });
  });

  it("have the keys the app counts under", () => {
    expect(liveCountKey("Clara's Coffee", "week")).toBe("count:week:clara-s-coffee");
    expect(liveCountKey("  ", "never")).toBe("count:never:tile");
    expect(liveDoneKey("Fed the cat", new Date(2026, 11, 5))).toBe("done:2026-12-05:fed-the-cat");
    expect(liveCountKey("a".repeat(90), "day")).toHaveLength("count:day:".length + 60);
  });

  it("ask for whole days in the person's own time", () => {
    const data = askEvents(["calendar.b", "calendar.a"], 2, new Date(2026, 11, 25, 15)).message.service_data as { start_date_time: string; end_date_time: string };
    expect([new Date(data.start_date_time), new Date(data.end_date_time)]).toEqual([new Date(2026, 11, 25), new Date(2026, 11, 27)]);
  });

  it("are none where nobody can be asked", () => {
    expect([NO_ANSWERS.items("todo.a"), NO_ANSWERS.events(["calendar.a"], 1), NO_ANSWERS.mark("count:day:a")]).toEqual([undefined, undefined, undefined]);
  });
});

describe("a still that asks", () => {
  const input = (id: string, more: Partial<LiveStillInput> = {}): LiveStillInput => {
    const face = liveFace(id)!;
    const tile = { ...face.example, id: "T", live: face.example.live ?? { face: id } } as unknown as WatchPageTile;
    return { tile, face, device: "iphone", width: 361, height: 218, states: LIVE_STATES, home: LIVE_HOME, ...more };
  };
  it("says what it wants, asks nobody by itself, and draws what came", async () => {
    let sent = 0;
    const home = { ...LIVE_HOME, connection: liveConnection(0, () => sent++) };
    const before = liveStillDrawn(input("receiptlist", { home }), 1);
    expect(sent).toBe(0);
    expect([...before.wants.asks.values()].map((one) => one.message.type)).toContain("todo/item/list");
    expect(text(before.body)).not.toContain("2 lb potatoes");
    askLiveAnswers(home.connection, [...before.wants.asks.values()]);
    await settled();
    expect(text(liveStillDrawn(input("receiptlist", { home }), 1).body)).toContain("2 lb potatoes");
  });

  it("goes on with an age by the minute in a home where nothing changes, for as long as it is on the page", () => {
    vi.useFakeTimers();
    vi.stubGlobal("CSSStyleSheet", class {});
    try {
      const drawnAgain = (face: string, minutes: number) => {
        const still = new WaLiveStill() as unknown as { render(): unknown; updated(): void; disconnectedCallback(): void; requestUpdate(): void };
        let times = 0;
        still.requestUpdate = () => { times++; still.render(); still.updated(); };
        Object.defineProperties(still, { isConnected: { value: true }, renderRoot: { value: { adoptedStyleSheets: [] } }, input: { value: input(face, { home: LIVE_HOME }) } });
        still.requestUpdate();
        vi.advanceTimersByTime(minutes * 60_000 + 1);
        still.disconnectedCallback();
        vi.advanceTimersByTime(600_000);
        return times - 1;
      };
      expect(["glucose", "steadyriver", "grill", "steakcut"].map((face) => drawnAgain(face, 5))).toEqual([5, 5, 5, 5]);
      expect(drawnAgain("tank", 5)).toBe(0);
    } finally {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it("wants nothing with no home behind it", () => {
    for (const face of LIVE_FACES) {
      const { wants } = liveStillDrawn(input(face.id, { states: undefined, home: undefined }), 1);
      expect([wants.asks.size, wants.past.length], face.id).toEqual([0, 0]);
    }
  });

  it("asks only what this home was made to answer", () => {
    const home = { ...LIVE_HOME, connection: liveConnection() };
    for (const face of LIVE_FACES) for (const ask of liveStillDrawn(input(face.id, { home }), 1).wants.asks.values()) {
      if (ask.said !== undefined) expect(LIVE_STATES[ask.said], face.id).toBeDefined();
      else if (ask.mark === undefined) expect(answerLive(ask.message), `${face.id} ${ask.key}`).toBeDefined();
      else expect(ask.mark, face.id).toMatch(/^(count:(day|week|never)|done:\d{4}-\d\d-\d\d):[\p{L}\p{N}\p{M}-]+$/u);
    }
  });
});

describe("the table", () => {
  it("has 332 faces and 48 pages", () => {
    expect([LIVE_FACES.length, LIVE_PAGES.length]).toEqual([332, 48]);
  });
});
