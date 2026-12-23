// The home's own looks as the Look card holds them: read, kept, found again
// from a tile's layout, removed, and a home whose integration keeps none.

import { describe, expect, it } from "vitest";

import type { HassLike } from "../src/ha-api.js";
import { HomeLooks, lookKey } from "../src/watch-pages/home-looks.js";

const TL = { v: 1, parts: { icon: { spot: "tl" } }, flow: { parts: { icon: { spot: "tl" } } } };

/** A home that answers as `answer` says, and what it was sent. */
function home(answer: (message: Record<string, unknown>) => unknown) {
  const sent: Record<string, unknown>[] = [];
  let draws = 0;
  const hass = { connection: { sendMessagePromise: (m: Record<string, unknown>) => { sent.push(m); return Promise.resolve().then(() => answer(m)); } } } as unknown as HassLike;
  const looks = new HomeLooks(() => hass, () => { draws += 1; });
  return { looks, sent, draws: () => draws };
}
const refuse = (code: string, message = "no") => { throw Object.assign(new Error(message), { code }); };

describe("the home's own looks", () => {
  it("are read once a minute at most, and drawn when they are in", async () => {
    const { looks, sent, draws } = home(() => ({ looks: [{ id: "a", name: "My look 1", arrange: TL }] }));
    looks.want(1_000);
    looks.want(1_001);
    await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    expect(sent.map((m) => String(m.type).split("/").pop())).toEqual(["looks"]);
    expect(looks.list).toHaveLength(1);
    expect(draws()).toBe(1);
    looks.want(Date.now() + 30_000);
    expect(sent).toHaveLength(1);
    looks.want(Date.now() + 61_000);
    expect(sent).toHaveLength(2);
  });

  it("find the one a tile has, however its keys are ordered", async () => {
    const { looks } = home(() => ({ looks: [{ id: "a", name: "My look 1", arrange: TL }] }));
    await looks.read();
    expect(looks.of({ flow: { parts: { icon: { spot: "tl" } } }, parts: { icon: { spot: "tl" } }, v: 1 })?.id).toBe("a");
    expect(looks.of({ v: 1, parts: { icon: { spot: "tr" } } })).toBeUndefined();
    expect(looks.of(undefined)).toBeUndefined();
    expect(lookKey(undefined)).toBeUndefined();
  });

  it("are kept and removed, and say why not in plain words", async () => {
    let full = false;
    const { looks, sent } = home((m) => {
      if (String(m.type).endsWith("/save")) return full ? refuse("invalid", "one look too many") : { look: { id: "b", name: "My look 1", arrange: m.arrange }, looks: [{ id: "b", name: "My look 1", arrange: m.arrange }] };
      return { looks: [] };
    });
    const made = await looks.save(TL);
    expect(made).toMatchObject({ name: "My look 1" });
    expect(looks.of(TL)?.id).toBe("b");
    expect(await looks.remove(looks.list[0]!)).toBeUndefined();
    expect(sent[sent.length - 1]).toMatchObject({ look_id: "b" });
    expect(looks.list).toEqual([]);
    full = true;
    expect(typeof await looks.save(TL)).toBe("string");
  });

  it("are not offered by an integration that keeps none, and any other failure keeps those read", async () => {
    const none = home(() => refuse("unknown_command"));
    await none.looks.read();
    expect(none.looks.supported).toBe(false);
    none.looks.want(Date.now() + 1e9);
    expect(none.sent).toHaveLength(1);
    let down = false;
    const flaky = home(() => (down ? refuse("timeout") : { looks: [{ id: "a", name: "My look 1", arrange: TL }] }));
    await flaky.looks.read();
    down = true;
    await flaky.looks.read();
    expect(flaky.looks.supported).toBe(true);
    expect(flaky.looks.list).toHaveLength(1);
  });
});
