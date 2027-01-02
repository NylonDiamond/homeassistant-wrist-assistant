// Who uses a device, on its page (`who-model.ts`, `who.ts`).

import { afterEach, describe, expect, it, vi } from "vitest";
import type { HassLike } from "../src/ha-api.js";
import { type WhoDevice, isPin, maySetWho, noteWho, pagesAfter, pinProblem, setWho, withChange } from "../src/devices/who-model.js";

const choices = [{ id: "A", name: "Home", hidden: false }, { id: "B", name: "Kids", hidden: false }, { id: "C", name: "Garage", hidden: true }];
const device = (more: Partial<WhoDevice> = {}): WhoDevice => ({ id: "w", name: "Watch", kind: "watch", way: "kids", pages: null, open: ["B"], opens_doors: false, choices, knows: true, ...more });
const person = (is_admin: boolean) => ({ user: { is_admin } }) as unknown as HassLike;

afterEach(() => noteWho(undefined));

describe("who may set it", () => {
  it("is an administrator, in a home that knows ways", () => {
    expect(maySetWho(person(true))).toBe(false);
    noteWho(["phone_pages"]);
    expect(maySetWho(person(true))).toBe(false);
    noteWho(["phone_pages", "who"]);
    expect([maySetWho(person(true)), maySetWho(person(false)), maySetWho(undefined)]).toEqual([true, false, false]);
  });
});

describe("the pages that are ticked", () => {
  it("adds to the pages it began with", () => {
    expect(pagesAfter(device(), "A")).toEqual(["B", "A"]);
  });

  it("keeps the last one in the bar", () => {
    expect(pagesAfter(device(), "B")).toBeUndefined();
    expect(pagesAfter(device({ open: ["B", "C"] }), "B")).toBeUndefined();
    expect(pagesAfter(device({ open: ["A", "B"] }), "B")).toEqual(["A"]);
    expect(pagesAfter(device({ open: ["A", "C"] }), "C")).toEqual(["A"]);
  });

  it("keeps a picked page that is gone, which may come back", () => {
    const gone = device({ pages: ["A", "B", "OLD"], open: ["A", "B"] });
    expect(pagesAfter(gone, "B")).toEqual(["A", "OLD"]);
    expect(pagesAfter(gone, "C")).toEqual(["A", "B", "OLD", "C"]);
  });

  it("tells two pages of one name apart", () => {
    const twins = device({ choices: [{ id: "1", name: "Kids", hidden: false }, { id: "2", name: "Kids", hidden: false }], open: ["1", "2"] });
    expect(pagesAfter(twins, "2")).toEqual(["1"]);
  });
});

describe("a change", () => {
  it("shows before the answer is there, and sends only what was touched", async () => {
    expect(withChange(device(), { pages: ["A", "OLD"] })).toMatchObject({ pages: ["A", "OLD"], open: ["A"], opens_doors: false });
    const sendMessagePromise = vi.fn(async () => ({}));
    expect(withChange(device(), { opens_doors: true, for_way: "kids" })).toEqual(device({ opens_doors: true }));
    await setWho({ connection: { sendMessagePromise } } as unknown as HassLike, "w", { opens_doors: true, for_way: "kids" });
    expect(sendMessagePromise).toHaveBeenCalledWith({ type: "wrist_assistant/who_set", device_id: "w", opens_doors: true, for_way: "kids" });
  });
});

describe("a PIN", () => {
  it("is 4 to 6 digits, twice the same", () => {
    expect(["1234", "123456"].every(isPin)).toBe(true);
    expect(["123", "1234567", "12a4", "١٢٣٤", ""].some(isPin)).toBe(false);
    expect([pinProblem("12", "12"), pinProblem("1234", "1235"), pinProblem("1234", "1234")]).toEqual(["4 to 6 digits.", "Those are not the same.", undefined]);
  });
});
