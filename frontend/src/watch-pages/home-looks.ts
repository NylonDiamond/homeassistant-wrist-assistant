// The home's own looks for a tile ("My look 1"), as the Look card shows them:
// read from the library once the card is drawn, kept while the editor is open,
// read again now and then since another person or an iPhone may add one.
// Deleting one changes no tile.

import type { HassLike } from "../ha-api.js";
import { type HomeLook, deleteHomeLook, fetchHomeLooks, libraryErrorCode, libraryErrorText, saveHomeLook } from "../library/client.js";
import { encodeTileArrange, normalizeTileArrange } from "./one-look/arrange.js";

/** How old a reading may be before the card asks again, ms. */
const READ_AGAIN_MS = 60_000;

/** A layout as one string, so two that read the same are the same. */
export const lookKey = (arrange: unknown): string | undefined => JSON.stringify(encodeTileArrange(normalizeTileArrange(arrange)));

export class HomeLooks {
  /** Oldest first. Empty while unread. */
  list: readonly HomeLook[] = [];
  /** False with an integration that keeps none: the card then offers none. */
  supported = true;
  private readAt?: number;
  private reading = false;

  constructor(private readonly hass: () => HassLike | undefined, private readonly changed: () => void) {}

  /** Read them if it is time to. Called on every draw of the card. */
  want(now = Date.now()): void {
    if (!this.supported || this.reading || (this.readAt !== undefined && now - this.readAt < READ_AGAIN_MS)) return;
    void this.read(now);
  }

  async read(now = Date.now()): Promise<void> {
    const hass = this.hass();
    if (hass === undefined) return;
    this.reading = true;
    this.readAt = now;
    try {
      this.take((await fetchHomeLooks(hass)).looks);
    } catch (err) {
      // Any other failure keeps the ones read before, and asks again later.
      if (libraryErrorCode(err) === "unknown_command") {
        this.supported = false;
        this.changed();
      }
    } finally {
      this.reading = false;
    }
  }

  /** The look a layout is, if it is one of the home's. */
  of(arrange: unknown): HomeLook | undefined {
    const key = lookKey(arrange);
    return key === undefined ? undefined : this.list.find((look) => lookKey(look.arrange) === key);
  }

  /** Keep a layout: the look made, or why not in plain words. */
  async save(arrange: Record<string, unknown>, name?: string): Promise<HomeLook | string> {
    return this.write(async (hass) => {
      const { look, looks } = await saveHomeLook(hass, arrange, name);
      this.take(looks);
      return look;
    });
  }

  /** Take one away: undefined once it is gone, else why not. */
  async remove(look: HomeLook): Promise<string | undefined> {
    return this.write(async (hass) => {
      this.take((await deleteHomeLook(hass, look.id)).looks);
      return undefined;
    });
  }

  private async write<T>(call: (hass: HassLike) => Promise<T>): Promise<T | string> {
    const hass = this.hass();
    if (hass === undefined) return "Home Assistant is not connected.";
    try {
      return await call(hass);
    } catch (err) {
      return libraryErrorText(err);
    }
  }

  private take(looks: unknown): void {
    this.list = Array.isArray(looks) ? looks : [];
    this.readAt = Date.now();
    this.changed();
  }
}
