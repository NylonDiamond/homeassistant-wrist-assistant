// The template texts of the small page pictures (`page-text-store.ts`): asked
// for once, all that one draw needs in one command, kept, and words in place
// of "..." for as long as there is no answer.

import { describe, expect, it } from "vitest";

import type { HassLike, RenderResult } from "../src/ha-api.js";
import { renderPageRowPicture } from "../src/library/row-picture.js";
import type { WatchPage } from "../src/watch-pages/model.js";
import { PAGE_TEXT_RETRY_MS, PageTextStore, templateFixedWords } from "../src/watch-pages/page-text-store.js";

const COUNT = "Lights {{ states.light | selectattr('state', 'eq', 'on') | list | count }} on";
const CHOICE = "{% if is_state('light.a', 'on') %}On{% else %}Off{% endif %}";

const template = (id: string, templateString: string, more: object = {}) =>
  ({ id, entityId: `template.${id}`, templateString, gridCol: 0, gridRow: 0, colSpan: 12, rowSpan: 4, ...more });
const pageOf = (...items: object[]): WatchPage => ({ id: "P", name: "Hall", items }) as unknown as WatchPage;

type Answer = (text: string) => RenderResult | undefined;

/** A store on a Home Assistant that answers as told; `settle` waits for what
 * is on its way. */
function store(answer: Answer | "down") {
  const asked: string[][] = [];
  let state = answer;
  let clock = 1000;
  let changes = 0;
  const hass = {
    connection: {
      sendMessagePromise: ({ templates }: { templates: Record<string, string> }) => {
        asked.push(Object.values(templates));
        if (state === "down") return Promise.reject(new Error("no socket"));
        const say = state;
        return Promise.resolve({ results: Object.fromEntries(Object.entries(templates).flatMap(([k, text]) => { const r = say(text); return r === undefined ? [] : [[k, r]]; })) });
      },
    },
  } as unknown as HassLike;
  const texts = new PageTextStore(() => hass, () => { changes += 1; }, undefined, () => clock);
  return {
    texts, asked,
    answer: (next: Answer | "down") => { state = next; },
    pass: (ms: number) => { clock += ms; },
    changes: () => changes,
    settle: () => new Promise((resolve) => setTimeout(resolve, 0)),
    shown: (page: WatchPage, id: string) => { const r = texts.rendersOf(page).get(id)?.result; return r?.ok === true ? r.value : r; },
  };
}

const two = (): Answer => () => ({ ok: true, value: "2 on" });

describe("the texts of the small page pictures", () => {
  it("are asked for in one command for all a draw needs, once, and kept", async () => {
    const s = store(two());
    const a = pageOf(template("A", COUNT), template("B", CHOICE));
    const b = pageOf(template("C", COUNT));
    s.texts.rendersOf(a);
    s.texts.rendersOf(b);
    s.texts.rendersOf(a);
    await s.settle();
    expect(s.asked).toEqual([[COUNT, CHOICE]]);
    expect(s.changes()).toBe(1);
    expect(s.shown(a, "A")).toBe("2 on");
    expect(s.shown(b, "C")).toBe("2 on");
    s.pass(PAGE_TEXT_RETRY_MS * 100);
    const held = s.texts.rendersOf(a);
    expect(s.texts.rendersOf(a)).toBe(held);
    await s.settle();
    expect(s.asked).toHaveLength(1);
  });

  it("ask again for a text that was edited", async () => {
    const s = store(two());
    s.texts.rendersOf(pageOf(template("A", COUNT)));
    await s.settle();
    s.texts.rendersOf(pageOf(template("A", CHOICE)));
    await s.settle();
    expect(s.asked).toEqual([[COUNT], [CHOICE]]);
  });

  it("are the words the template always holds, or the tile's name, while there is no answer", async () => {
    const s = store("down");
    const page = pageOf(template("A", COUNT), template("B", CHOICE, { customLabel: "Hall lamp" }), template("C", CHOICE));
    expect([s.shown(page, "A"), s.shown(page, "B"), s.shown(page, "C")]).toEqual(["Lights on", "Hall lamp", ""]);
    await s.settle();
    expect(s.shown(page, "A")).toBe("Lights on");
    // Not at every draw, but again after a while.
    await s.settle();
    expect(s.asked).toHaveLength(1);
    s.answer(two());
    s.pass(PAGE_TEXT_RETRY_MS);
    s.texts.rendersOf(page);
    await s.settle();
    expect(s.asked).toHaveLength(2);
    expect(s.shown(page, "A")).toBe("2 on");
  });

  it("keep a template's own error, and ask again after a refusal", async () => {
    const s = store((text) => (text === COUNT ? { ok: false, error: "bad" } : { ok: false, error: "busy", refused: true } as unknown as RenderResult));
    const page = pageOf(template("A", COUNT), template("B", CHOICE));
    s.texts.rendersOf(page);
    await s.settle();
    expect(s.shown(page, "A")).toEqual({ ok: false, error: "bad" });
    expect(s.shown(page, "B")).toBe("");
    s.pass(PAGE_TEXT_RETRY_MS);
    s.texts.rendersOf(page);
    await s.settle();
    expect(s.asked).toEqual([[COUNT, CHOICE], [CHOICE]]);
  });

  it("ask nothing for a page with no template", async () => {
    const s = store(two());
    expect(s.texts.rendersOf(pageOf({ id: "L", entityId: "light.a", gridCol: 0, gridRow: 0, colSpan: 6, rowSpan: 4 })).size).toBe(0);
    await s.settle();
    expect(s.asked).toEqual([]);
  });

  it("are drawn on the picture, and drawn again once they are in", async () => {
    const s = store(two());
    const page = pageOf(template("A", COUNT));
    const picture = () => JSON.stringify(renderPageRowPicture({ page, states: undefined, templates: s.texts.rendersOf(page) }));
    expect(picture()).toContain('"Lights"');
    expect(picture()).not.toContain('"..."');
    await s.settle();
    expect(picture()).toContain('"2 on"');
  });
});

describe("the words a template always holds", () => {
  it("leave out the values, and are none for one that chooses", () => {
    expect(templateFixedWords(COUNT)).toBe("Lights on");
    expect(templateFixedWords("All off")).toBe("All off");
    expect(templateFixedWords("{# note #}Sun {{ a }}\n{{ b }} up")).toBe("Sun\nup");
    expect(templateFixedWords("{{ a }}")).toBe("");
    expect(templateFixedWords(CHOICE)).toBe("");
  });
});
