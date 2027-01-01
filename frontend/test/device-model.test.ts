// What a device is called over its picture: by the machine its app reports,
// else by what its screen or its own name gives away.

import { describe, expect, it } from "vitest";
import { type ModelOwner, deviceModel } from "../src/devices/device-model.js";

const name = (more: Partial<ModelOwner>) => deviceModel({ device_name: null, screen_size: null, device_kind: "iphone", ...more });

describe("a device's model", () => {
  it("is the machine its app reports, whatever its name says", () => {
    expect(name({ device_kind: "watch", model: "Watch7,12", screen_size: "211x257" })).toEqual({ name: "Apple Watch Ultra 3", sure: true });
    expect(name({ model: "iPhone18,1", device_name: "iPhone 15 Pro SAM" }).name).toBe("iPhone 17 Pro");
    expect(name({ model: "iPad16,3", form: "ipad" }).name).toBe("iPad Pro 11-inch (M4)");
  });

  it("is what a watch's screen gives away until its app has said", () => {
    expect(name({ device_kind: "watch", screen_size: "187x223" })).toEqual({ name: "Apple Watch Series 10 to 12", sure: true });
    expect(name({ device_kind: "watch", screen_size: "1x1" })).toEqual({ name: "Apple Watch", sure: false });
  });

  it("is read from a phone's own name, the longest model in it", () => {
    expect(name({ device_name: "iPhone 17 Pro Max" }).name).toBe("iPhone 17 Pro Max");
    expect(name({ device_name: "iPhone 15 Pro SAM" }).name).toBe("iPhone 15 Pro");
    expect(name({ device_name: "iPad Pro 11-inch (M4)", form: "ipad" }).name).toBe("iPad Pro 11-inch (M4)");
    expect(name({ device_name: "Sam's Phone" })).toEqual({ name: "iPhone", sure: false });
    // A machine newer than the panel: an old name would be wrong.
    expect(name({ device_name: "iPhone 15", model: "iPhone99,1" })).toEqual({ name: "iPhone", sure: false });
  });

  it("is what an Android device calls itself", () => {
    expect(name({ platform: "android", device_name: "Google Pixel 9" }).name).toBe("Pixel 9");
    expect(name({ platform: "android", device_name: "samsung SM-S921B" }).name).toBe("Samsung SM-S921B");
    expect(name({ platform: "wearos", device_kind: "watch" })).toEqual({ name: "Wear OS watch", sure: false });
  });
});
