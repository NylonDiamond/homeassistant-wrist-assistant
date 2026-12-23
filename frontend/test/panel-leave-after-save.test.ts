// A move off the page editor waits for the last save once (`goToAfterSave` in
// panel.ts). The panel is stood up without a DOM and moved while a save ends
// each way it can. A save that cannot land once made the panel wait again for
// ever: it froze the tab without a connection, and flooded Home Assistant with
// saves it refused.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { registerWatchPagesDrafts } from "../src/watch-pages/hook.js";

interface Panel {
  route: { prefix: string; path: string };
  goTo(path: string, replace?: boolean): void;
  willUpdate(changed: Map<string, unknown>): void;
}

let dirty = false;
let sends = 0;
let end: () => void = () => undefined;
let confirm: ReturnType<typeof vi.fn>;

async function panel(): Promise<Panel> {
  await import("../src/panel.js");
  const Ctor = customElements.get("wrist-assistant-panel") as unknown as new () => Panel;
  const el = new Ctor();
  Object.defineProperty(el, "isConnected", { value: true });
  el.route = { prefix: "/wrist-assistant", path: "/library/pages/p1" };
  return el;
}

/** Every microtask there is. A loop with no pause in it would never end, so
 * this gives up. */
async function settle(): Promise<void> {
  for (let i = 0; i < 200; i++) await Promise.resolve();
}

beforeEach(() => {
  confirm = vi.fn(() => true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("window", Object.assign(Object.create(globalThis), {
    location: { pathname: "/wrist-assistant/library/pages/p1", hash: "", search: "" },
    dispatchEvent: () => true, addEventListener: () => undefined, removeEventListener: () => undefined, confirm,
  }));
  vi.stubGlobal("history", { state: null, pushState: vi.fn(), replaceState: vi.fn() });
  dirty = true;
  sends = 0;
  registerWatchPagesDrafts({
    dirty: () => dirty, unsent: () => dirty,
    // Each call is a save sent, as `flushPageEdits` makes one.
    savesDone: () => { sends++; return new Promise<void>((done) => { end = () => done(); }).then(() => undefined); },
    drop: () => { dirty = false; },
  });
});

afterEach(() => { vi.unstubAllGlobals(); });

describe("leaving the page editor", () => {
  it("goes without a question once the save landed", async () => {
    const el = await panel();
    el.goTo("/all-pages");
    expect(el.route.path).toBe("/library/pages/p1");
    dirty = false;
    end();
    await settle();
    expect(el.route.path).toBe("/all-pages");
    expect(confirm).not.toHaveBeenCalled();
  });

  it("asks once after a save that did not land, and goes on a yes", async () => {
    const el = await panel();
    el.goTo("/all-pages");
    end();
    await settle();
    expect(sends).toBe(1);
    expect(confirm).toHaveBeenCalledOnce();
    expect(el.route.path).toBe("/all-pages");
    expect(dirty).toBe(false);
  });

  it("stays on a no, with the edit", async () => {
    confirm.mockReturnValue(false);
    const el = await panel();
    el.goTo("/all-pages");
    end();
    await settle();
    expect(sends).toBe(1);
    expect(confirm).toHaveBeenCalledOnce();
    expect(el.route.path).toBe("/library/pages/p1");
    expect(dirty).toBe(true);
  });
});
