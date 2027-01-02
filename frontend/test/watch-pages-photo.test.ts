// A photo you can control in the panel: the light it draws (the same numbers
// as the app's `PhotoSceneTests`), where its picture stands, and a photo page.

import { photoRemoveAsk, photoScenes, removePhoto } from "../src/watch-pages/photo-still.js";
import { describe, expect, it } from "vitest";

import type { HassEntityState } from "../src/ha-api.js";
import { type WatchPage, isPhotoWatchPage, isPictureWatchPage } from "../src/watch-pages/model.js";
import { PhotoPainter, type PhotoScene, lightMatrix, linearLight, photoFrame, photoMatrices, photoPageFrame, photoPart } from "../src/watch-pages/photo-light.js";
import { leavePhotoPage } from "../src/watch-pages/photo-page.js";
import { watchAddRefusal } from "../src/watch-pages/tile-new.js";

const px = (...v: number[]) => Uint8ClampedArray.from([...v, 255]);
const scene: PhotoScene = {
  id: "A", name: "Bedroom", kind: "room", size: [300, 200], dark: "d", lit: "l",
  spots: [
    { id: "1", x: 0.2, y: 0.5, w: 0.1, h: 0.1, entity: "light.a", light: { picture: "a", gain: 1 } },
    { id: "2", x: 0.8, y: 0.5, w: 0.1, h: 0.1, entity: "switch.b" },
  ],
};
const state = (value: string, attributes: Record<string, unknown> = {}) => ({ state: value, attributes }) as HassEntityState;

describe("the light", () => {
  it("is the picture that was taken with every lamp full on, and the dark one with none", () => {
    const painter = new PhotoPainter(px(10, 12, 20), px(200, 150, 90), [{ pixels: px(120, 90, 50), gain: 1 }, { pixels: px(90, 80, 40), gain: 1 }]);
    const out = new Uint8ClampedArray(4);
    painter.paint([lightMatrix(1), lightMatrix(1)], out);
    [200, 150, 90].forEach((v, i) => expect(Math.abs(out[i]! - v)).toBeLessThanOrEqual(1));
    painter.paint([undefined, undefined], out);
    [10, 12, 20].forEach((v, i) => expect(Math.abs(out[i]! - v)).toBeLessThanOrEqual(1));
  });

  it("gives about a third at half its level, and nothing while off or away", () => {
    expect(lightMatrix(0.5)![0]).toBeCloseTo(0.5 ** 1.7, 6);
    expect(lightMatrix(0)).toBeUndefined();
    expect(photoMatrices(scene, { "light.a": state("off", { brightness: 200 }) })).toEqual([undefined]);
    expect(photoMatrices(scene, { "light.a": state("unavailable") })).toEqual([undefined]);
    expect(photoMatrices(scene, {})).toEqual([undefined]);
  });

  it("stays as it was with the lamp's color as it was, and turns blue where no blue was", () => {
    const warm = linearLight([1, 0.66, 0.34]);
    const same = lightMatrix(1, warm, warm)!;
    [1, 0, 0, 0, 1, 0, 0, 0, 1].forEach((v, i) => expect(same[i]).toBeCloseTo(v, 5));
    const blue = lightMatrix(1, linearLight([0, 0, 1]), warm)!;
    expect(blue[6]! + blue[7]! + blue[8]!).toBeGreaterThan(5 * (blue[0]! + blue[1]! + blue[2]!));
  });
});

describe("the picture", () => {
  it("fills its box and keeps its part in sight", () => {
    expect(photoFrame(1.5, photoPart(undefined), 100, 100)).toEqual({ left: -25, top: 0, width: 150, height: 100 });
    const held = photoFrame(1.5, photoPart([0.8, 0, 0.2, 0.3]), 100, 100);
    expect(held.left + held.width).toBeCloseTo(100);
    expect(held.top).toBeCloseTo(0);
  });

  it("keeps every thing of a page in sight, as the app does", () => {
    const at = (x: number, y: number) => ({ id: "s", x, y, w: 0.1, h: 0.1 });
    expect(photoPageFrame(1.5, [at(0.5, 0.5)], 390, 700, 18).height).toBe(700);
    const moved = photoPageFrame(1.5, [at(0.1, 0.5), at(0.2, 0.5)], 390, 700, 18);
    expect(moved.left + 0.1 * moved.width).toBeCloseTo(18);
    const both = photoPageFrame(1.5, [at(0.15, 0.5), at(0.85, 0.5)], 390, 700, 18);
    expect([both.left + 0.15 * both.width, both.left + 0.85 * both.width].map(Math.round)).toEqual([18, 372]);
    expect(photoPageFrame(1.5, [at(0, 0), at(1, 1)], 390, 700, 18).width).toBeCloseTo(390);
  });

  it("reads a part that makes no sense as all of it", () => {
    const whole = { x: 0, y: 0, w: 1, h: 1 };
    for (const raw of [undefined, [1, 2], [0, 0, 0, 0], [2, 2, 1, 1], ["a", 0, 1, 1], [0, 0, NaN, 1]]) expect(photoPart(raw)).toEqual(whole);
  });
});

describe("a photo page", () => {
  const page = { id: "P", name: "Bedroom", photoPage: true, later: 1, items: [{ id: "T", entityId: "photo_scene.A", photoCrop: [0, 0, 0.5, 0.5] }] } as unknown as WatchPage;

  it("is one only with its photo on it, and takes no other tile", () => {
    expect(isPhotoWatchPage(page)).toBe(true);
    expect(isPictureWatchPage({ ...page, items: [] } as WatchPage)).toBe(false);
    expect(watchAddRefusal({ pages: [page] } as never, "P", "light.a")).toBe("mapPage");
  });

  it("becomes a page of tiles and keeps everything else", () => {
    const { photoPage: _gone, ...rest } = page;
    expect(leavePhotoPage({ pages: [page] } as never, "p").pages).toEqual([rest]);
  });
});

describe("removing a photo", () => {
  const scene = { id: "AB", name: "Bedroom", kind: "room", size: [3, 2], lit: "x", spots: [] };
  const home = (remove: () => Promise<unknown>) => {
    const asked: string[] = [];
    const sendMessagePromise = async (message: { type: string; scene_id?: string }) => {
      asked.push(`${message.type.split("/").pop()} ${message.scene_id ?? ""}`.trim());
      return message.type.endsWith("/get") ? { scenes: [{ scene }] } : remove();
    };
    return { asked, connection: { sendMessagePromise } as never };
  };
  const read = (connection: never) => new Promise<void>((done) => { if (photoScenes(connection, done) !== undefined) done(); });

  it("takes it out of what is drawn once Home Assistant did it", async () => {
    const { asked, connection } = home(async () => ({}));
    await read(connection);
    expect(await removePhoto(connection, "AB")).toBeUndefined();
    expect(asked).toEqual(["get", "remove AB"]);
    expect(photoScenes(connection, () => undefined)?.size).toBe(0);
  });

  it("keeps it and says why when that failed", async () => {
    const { connection } = home(async () => { throw { code: "unavailable", message: "Not now." }; });
    await read(connection);
    expect(await removePhoto(connection, "AB")).toBe("Not now.");
    expect(photoScenes(connection, () => undefined)?.size).toBe(1);
  });

  it("asks with its name", () => expect(photoRemoveAsk(scene as never)).toContain("Remove Bedroom from Home Assistant"));
});
