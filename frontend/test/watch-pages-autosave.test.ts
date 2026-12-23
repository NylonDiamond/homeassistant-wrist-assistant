// Saving by itself (`autosave.ts`): when a save goes out after a change, one
// at a time, what holds it back, and how it tries again. On a clock the test
// moves by hand.

import { describe, expect, it } from "vitest";

import { AUTOSAVE_AFTER, AUTOSAVE_AGAIN, AUTOSAVE_LOOK, Autosave, type AutosaveEnd, type AutosaveState } from "../src/watch-pages/autosave.js";

const settle = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };

/** An `Autosave` over a counter of edits, each send ended by the test. */
function stand() {
  let now = 0;
  let timers: { at: number; fn: () => void }[] = [];
  const clock = {
    set: (fn: () => void, ms: number) => { const timer = { at: now + ms, fn }; timers.push(timer); return timer; },
    clear: (timer: unknown) => { timers = timers.filter((t) => t !== timer); },
  };
  let edits = 0;
  let saved = 0;
  let ready = (): void => undefined;
  const out: { edits: number; end: (how: AutosaveEnd) => Promise<void>; fail: () => Promise<void> }[] = [];
  const states: AutosaveState[] = [];
  const auto = new Autosave({
    dirty: () => edits !== saved,
    send: () => new Promise((resolve, reject) => {
      ready();
      const carries = edits;
      out.push({
        edits: carries,
        end: (how) => { if (how === "saved") saved = carries; resolve(how); return settle(); },
        fail: () => { reject(new Error("no")); return settle(); },
      });
    }),
  }, clock);
  auto.onState = () => states.push(auto.state);
  return {
    auto, out, states,
    edit: () => { edits++; auto.changed(); },
    undoAll: () => { edits = saved; auto.changed(); },
    onSend: (fn: () => void) => { ready = fn; },
    waiting: () => timers.length,
    pass: (ms: number) => {
      now += ms;
      for (;;) {
        const due = timers.filter((t) => t.at <= now).sort((a, b) => a.at - b.at)[0];
        if (due === undefined) return;
        timers = timers.filter((t) => t !== due);
        due.fn();
      }
    },
  };
}

describe("saving by itself", () => {
  it("goes out about a second after the last change, not the first", async () => {
    const s = stand();
    s.edit();
    s.pass(AUTOSAVE_AFTER - 100);
    s.edit();
    s.pass(AUTOSAVE_AFTER - 100);
    expect(s.out).toHaveLength(0);
    expect(s.auto.state).toBe("soon");
    s.pass(100);
    expect(s.out).toHaveLength(1);
    expect(s.auto.state).toBe("saving");
    await s.out[0]!.end("saved");
    expect(s.states).toEqual(["soon", "saving", "saved"]);
    expect(s.waiting()).toBe(0);
  });

  it("has one save out at a time, and gives what changed meanwhile its own second", async () => {
    const s = stand();
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    s.edit();
    s.pass(AUTOSAVE_AFTER * 5);
    expect(s.out).toHaveLength(1);
    await s.out[0]!.end("saved");
    expect(s.auto.state).toBe("soon");
    expect(s.out).toHaveLength(1);
    s.pass(AUTOSAVE_AFTER);
    expect(s.out.map((o) => o.edits)).toEqual([1, 2]);
    await s.out[1]!.end("saved");
    expect(s.auto.state).toBe("saved");
  });

  it("sends nothing when the change was taken back in time", () => {
    const s = stand();
    s.edit();
    s.undoAll();
    s.pass(AUTOSAVE_AFTER * 3);
    expect(s.out).toHaveLength(0);
    expect(s.auto.state).toBe("saved");
  });

  it("waits while an edit is still going on, and goes once it ends", () => {
    const s = stand();
    let typing = true;
    s.auto.hold = () => typing;
    s.edit();
    s.pass(AUTOSAVE_AFTER * 4);
    expect(s.out).toHaveLength(0);
    expect(s.auto.state).toBe("editing");
    typing = false;
    s.pass(AUTOSAVE_LOOK);
    expect(s.out).toHaveLength(1);
  });

  it("asks first when it must, and then sends nothing until the next change", () => {
    const s = stand();
    let asks = 0;
    s.auto.ask = () => ++asks === 1;
    s.edit();
    s.pass(AUTOSAVE_AFTER * 60);
    expect(asks).toBe(1);
    expect(s.auto.state).toBe("asking");
    expect(s.auto.onItsWay).toBe(false);
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    expect(s.out).toHaveLength(1);
  });

  it("tries again until it lands, further apart each time, and says no connection all the while", async () => {
    const s = stand();
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    const again = [...AUTOSAVE_AGAIN, AUTOSAVE_AGAIN[AUTOSAVE_AGAIN.length - 1]!];
    for (const [i, ms] of again.entries()) {
      await s.out[i]!.end("offline");
      expect(s.auto.state).toBe("offline");
      s.pass(ms - 1);
      expect(s.out, `after ${ms}`).toHaveLength(i + 1);
      s.pass(1);
      expect(s.out, `after ${ms}`).toHaveLength(i + 2);
    }
    await s.out[again.length]!.end("saved");
    expect(s.auto.state).toBe("saved");
  });

  it("keeps the no connection words over a new edit, and that edit goes along", async () => {
    const s = stand();
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    await s.out[0]!.end("offline");
    s.edit();
    expect(s.auto.state).toBe("offline");
    s.pass(AUTOSAVE_AFTER);
    expect(s.out[1]!.edits).toBe(2);
  });

  it("goes at once when the connection is back, and only then", async () => {
    const s = stand();
    s.edit();
    s.auto.wake();
    s.pass(0);
    expect(s.out).toHaveLength(0);
    s.pass(AUTOSAVE_AFTER);
    await s.out[0]!.end("offline");
    s.auto.wake();
    s.pass(0);
    expect(s.out).toHaveLength(2);
  });

  it("does not send a refused change again by itself, only with the next one", async () => {
    const s = stand();
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    await s.out[0]!.end("refused");
    s.pass(AUTOSAVE_AFTER * 120);
    expect(s.out).toHaveLength(1);
    expect(s.auto.state).toBe("refused");
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    expect(s.out).toHaveLength(2);
  });

  it("takes a change made while it gets a save ready as part of that save", async () => {
    const s = stand();
    s.onSend(() => s.auto.changed());
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    expect(s.auto.state).toBe("saving");
    await s.out[0]!.end("refused");
    expect(s.waiting()).toBe(0);
    expect(s.auto.state).toBe("refused");
  });

  it("takes a send that broke as one to try again", async () => {
    const s = stand();
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    await s.out[0]!.fail();
    expect(s.auto.state).toBe("trouble");
    s.pass(AUTOSAVE_AGAIN[0]!);
    expect(s.out).toHaveLength(2);
  });
});

describe("saving now", () => {
  it("does not wait, whatever holds it, and says whether everything is saved", async () => {
    const s = stand();
    s.auto.hold = () => true;
    s.auto.ask = () => true;
    s.edit();
    const done = s.auto.now();
    expect(s.out).toHaveLength(1);
    await s.out[0]!.end("saved");
    expect(await done).toBe(true);
    expect(s.waiting()).toBe(0);
    expect(await s.auto.now()).toBe(true);
    expect(s.out).toHaveLength(1);
  });

  it("waits for the save that is out, then sends what changed since", async () => {
    const s = stand();
    s.edit();
    s.pass(AUTOSAVE_AFTER);
    s.edit();
    const done = s.auto.now();
    expect(s.out).toHaveLength(1);
    await s.out[0]!.end("saved");
    expect(s.out.map((o) => o.edits)).toEqual([1, 2]);
    await s.out[1]!.end("saved");
    expect(await done).toBe(true);
  });

  it("says so when it did not land", async () => {
    const s = stand();
    s.edit();
    const done = s.auto.now();
    await s.out[0]!.end("offline");
    expect(await done).toBe(false);
  });
});
