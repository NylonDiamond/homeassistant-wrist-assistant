// A photo you can control (`photo_scene.<id>`) as the devices draw it: its
// room lit as the lamps are now, with a small dot on each thing. Only the
// drawing; a photo is made and changed in the app.

import { LitElement, type TemplateResult, css, html, nothing } from "lit";

import type { HassEntityState, HassLike } from "../ha-api.js";
import { PhotoPainter, type PhotoScene, photoFrame, photoLamps, photoMatrices, photoPageFrame, photoPart } from "./photo-light.js";

type Connection = HassLike["connection"];

/** How old a read may get before the next look reads again. */
const STALE_MS = 60_000;

interface Held {
  scenes: Map<string, PhotoScene> | undefined;
  at: number;
  loading: boolean;
  waiting: Set<() => void>;
  /** By scene and name. A name is its bytes, so it is never another picture. */
  pictures: Map<string, Promise<ImageBitmap | undefined>>;
}

const homes = new WeakMap<Connection, Held>();

function readScene(raw: unknown): PhotoScene | undefined {
  const scene = raw as Partial<PhotoScene> | undefined;
  if (typeof scene?.id !== "string" || typeof scene.lit !== "string" || !Array.isArray(scene.spots)) return undefined;
  if (!Array.isArray(scene.size) || !(scene.size[0] > 0) || !(scene.size[1] > 0)) return undefined;
  return scene as PhotoScene;
}

/** The home's photos this person may see, by id; undefined while unread.
 * `onLoad` is called once a read is in. */
export function photoScenes(connection: Connection, onLoad: () => void): Map<string, PhotoScene> | undefined {
  let held = homes.get(connection);
  if (held === undefined) homes.set(connection, held = { scenes: undefined, at: 0, loading: false, waiting: new Set(), pictures: new Map() });
  const home = held;
  if (!home.loading && Date.now() - home.at > STALE_MS) {
    home.loading = true;
    const done = (scenes?: Map<string, PhotoScene>) => {
      home.loading = false;
      home.at = Date.now();
      // A failed read leaves what was there, and is tried again at a later look.
      home.scenes = scenes ?? home.scenes;
      const waiting = [...home.waiting];
      home.waiting.clear();
      for (const tell of waiting) tell();
    };
    connection.sendMessagePromise<{ scenes?: { scene: unknown }[] }>({ type: "wrist_assistant/photo_scenes/get" }).then(
      (reply) => done(new Map((reply?.scenes ?? []).flatMap((row) => {
        const scene = readScene(row.scene);
        return scene === undefined ? [] : [[scene.id.toUpperCase(), scene] as const];
      }))),
      () => done(),
    );
  }
  if (home.loading) home.waiting.add(onLoad);
  return home.scenes;
}

/** Every photo that is drawn now, to draw again when one is removed. */
const stills = new Set<WaPhotoStill>();

/** Removes a photo from Home Assistant. Undefined when it went, else why not. */
export async function removePhoto(connection: Connection, sceneId: string): Promise<string | undefined> {
  try {
    await connection.sendMessagePromise({ type: "wrist_assistant/photo_scenes/remove", scene_id: sceneId });
  } catch (error) {
    // One that somebody else removed meanwhile is gone too.
    if ((error as { code?: string } | undefined)?.code !== "not_found") return (error as { message?: string } | undefined)?.message || "Home Assistant did not remove it.";
  }
  homes.get(connection)?.scenes?.delete(sceneId.toUpperCase());
  for (const still of stills) still.requestUpdate();
  return undefined;
}

function picture(connection: Connection, scene: PhotoScene, name: string): Promise<ImageBitmap | undefined> {
  const pictures = homes.get(connection)!.pictures;
  const key = `${scene.id}:${name}`;
  const had = pictures.get(key);
  if (had !== undefined) return had;
  const coming = connection.sendMessagePromise<{ data: string }>({ type: "wrist_assistant/photo_scenes/picture", scene_id: scene.id, picture: name })
    .then(async (reply) => createImageBitmap(await (await fetch(`data:image/jpeg;base64,${reply.data}`)).blob()))
    .catch(() => {
      // Asked again at the next look.
      pictures.delete(key);
      return undefined;
    });
  pictures.set(key, coming);
  return coming;
}

/** `<wa-photo-still>`: fills the positioned box it is put in, `width` by
 * `height` CSS pixels. */
export class WaPhotoStill extends LitElement {
  static override properties = {
    connection: { attribute: false }, sceneId: { attribute: false }, crop: { attribute: false }, states: { attribute: false },
    page: { attribute: false }, width: { attribute: false }, height: { attribute: false }, scale: { attribute: false },
  };
  static override styles = css`
    :host { position: absolute; inset: 0; display: block; overflow: hidden; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    i { position: absolute; box-sizing: border-box; border-radius: 50%; transform: translate(-50%, -50%); background: rgba(255, 255, 255, 0.22); border: 1px solid rgba(255, 255, 255, 0.82); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.6); }
    i.on { background: #fff; border-color: #fff; }
    i.on.light { background: #ffbd45; }
    p { position: absolute; inset: 0; margin: 0; background: #101010; display: flex; align-items: center; justify-content: center; text-align: center; padding: 6%; color: rgba(255, 255, 255, 0.65); }
  `;

  declare connection: Connection | undefined;
  declare sceneId: string;
  declare crop: unknown;
  /** An iPhone's or iPad's whole page, which keeps every thing in sight. */
  declare page: boolean;
  /** Undefined draws every lamp full on. */
  declare states: Record<string, HassEntityState> | undefined;
  declare width: number;
  declare height: number;
  declare scale: number;

  #painter: PhotoPainter | undefined;
  #made = "";
  #drawn = "";

  override connectedCallback(): void {
    super.connectedCallback();
    stills.add(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    stills.delete(this);
  }

  #scenes(): Map<string, PhotoScene> | undefined {
    return this.connection === undefined ? undefined : photoScenes(this.connection, () => this.requestUpdate());
  }

  #frame(scene: PhotoScene, width: number, height: number): ReturnType<typeof photoFrame> {
    const aspect = scene.size[0] / scene.size[1];
    if (this.page !== true || this.crop !== undefined) return photoFrame(aspect, photoPart(this.crop), width, height);
    // A remote is always whole.
    const spots = scene.kind === "room" ? scene.spots : [{ x: 0, y: 0 }, { x: 1, y: 1 }] as PhotoScene["spots"];
    return photoPageFrame(aspect, spots, width, height, 18 * this.scale * (width / this.width));
  }

  protected override render(): TemplateResult {
    const scenes = this.#scenes();
    const scene = scenes?.get(this.sceneId.toUpperCase());
    if (scene === undefined) {
      const words = this.connection === undefined ? "Photo" : scenes === undefined ? "Getting the photo" : "This photo is gone";
      return html`<p style=${`font-size:${12 * this.scale}px`}>${words}</p>`;
    }
    const frame = this.#frame(scene, this.width, this.height);
    const size = Math.min(13, Math.max(6, this.width / this.scale / 16)) * this.scale;
    // Of a page it is the picture alone, with round corners.
    const [x, y] = [Math.max(0, frame.left), Math.max(0, frame.top)];
    const cut = this.page === true && this.crop === undefined ? `clip-path:inset(${y}px ${x}px round ${18 * this.scale}px)` : "";
    return html`<canvas style=${cut}></canvas>${scene.kind !== "room" ? nothing : scene.spots.map((spot) => {
      const state = spot.entity === undefined ? undefined : this.states?.[spot.entity]?.state;
      const light = spot.light !== undefined || spot.entity?.startsWith("light.") === true;
      const on = this.states === undefined ? light : ["on", "open", "opening", "playing", "unlocked", "unlocking", "heat", "cool", "heat_cool", "auto", "dry", "fan_only"].includes(state ?? "");
      return html`<i class=${`${on ? "on" : ""} ${light ? "light" : ""}`} style=${`left:${frame.left + spot.x * frame.width}px;top:${frame.top + spot.y * frame.height}px;width:${size}px;height:${size}px`}></i>`;
    })}`;
  }

  protected override updated(): void {
    const scene = this.#scenes()?.get(this.sceneId.toUpperCase());
    const canvas = this.renderRoot.querySelector("canvas");
    if (scene === undefined || canvas === null || !(this.width > 0) || !(this.height > 0)) return;
    const sharp = Math.min(window.devicePixelRatio || 1, 900 / Math.max(this.width, this.height));
    const [width, height] = [Math.max(1, Math.round(this.width * sharp)), Math.max(1, Math.round(this.height * sharp))];
    const lamps = photoLamps(scene);
    const made = JSON.stringify([scene.id, scene.dark, scene.lit, lamps.map((l) => l.light), this.page === true && scene.spots.map((l) => [l.x, l.y]), this.crop, width, height]);
    if (made !== this.#made) {
      this.#made = made;
      this.#painter = undefined;
      void this.#make(scene, width, height, made);
    }
    if (this.#painter === undefined) return;
    const matrices = photoMatrices(scene, this.states);
    const drawn = made + JSON.stringify(matrices);
    if (drawn === this.#drawn && canvas.width === width) return;
    this.#drawn = drawn;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) return;
    const image = context.createImageData(width, height);
    this.#painter.paint(matrices, image.data);
    context.putImageData(image, 0, 0);
  }

  async #make(scene: PhotoScene, width: number, height: number, made: string): Promise<void> {
    const connection = this.connection!;
    const lamps = photoLamps(scene).map((spot) => spot.light!);
    const of = (name: string | undefined) => (name === undefined ? Promise.resolve(undefined) : picture(connection, scene, name));
    const [dark, lit, ...lights] = await Promise.all([of(scene.dark), of(scene.lit), ...lamps.map((light) => of(light.picture))]);
    if (this.#made !== made) return;
    const missing = lit === undefined || (scene.dark !== undefined && dark === undefined) || lights.includes(undefined);
    const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
    if (missing || context === null) {
      // The next change asks for what did not come.
      this.#made = "";
      return;
    }
    const frame = this.#frame(scene, width, height);
    const pixels = (image: ImageBitmap) => {
      context.drawImage(image, frame.left, frame.top, frame.width, frame.height);
      return context.getImageData(0, 0, width, height).data;
    };
    this.#painter = new PhotoPainter(dark === undefined ? undefined : pixels(dark), pixels(lit), lights.map((image, i) => ({ pixels: pixels(image!), gain: lamps[i]!.gain })));
    this.requestUpdate();
  }
}

if (typeof customElements !== "undefined" && !customElements.get("wa-photo-still")) customElements.define("wa-photo-still", WaPhotoStill);

/** `<wa-photo-remove>`: takes a photo out of Home Assistant, after a question.
 * Nothing while there is no such photo. In the page's own styles. */
export class WaPhotoRemove extends LitElement {
  static override properties = { connection: { attribute: false }, sceneId: { attribute: false }, asks: { state: true }, problem: { state: true } };

  declare connection: Connection | undefined;
  declare sceneId: string;
  declare asks: "" | "asking" | "removing";
  declare problem: string;

  constructor() {
    super();
    this.asks = "";
    this.problem = "";
  }

  protected override createRenderRoot(): this {
    return this;
  }

  protected override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("sceneId")) (this.asks = "", this.problem = "");
  }

  protected override render(): TemplateResult | typeof nothing {
    const scene = this.connection === undefined ? undefined : photoScenes(this.connection, () => this.requestUpdate())?.get(this.sceneId.toUpperCase());
    if (scene === undefined) return nothing;
    const busy = this.asks === "removing";
    return html`${this.asks === ""
      ? html`<button type="button" class="ghost ts-reset-btn" @click=${() => { this.asks = "asking"; }}>Remove this photo</button>`
      : html`<div class="ts-ph-ask" role="alert">
        <span>${photoRemoveAsk(scene)}</span>
        <button type="button" class="small danger" ?disabled=${busy} @click=${() => void this.#remove()}>Remove</button>
        <button type="button" class="small" ?disabled=${busy} @click=${() => { this.asks = ""; }}>Keep</button>
      </div>`}${this.problem === "" ? nothing : html`<div class="hint warn" role="status">${this.problem}</div>`}`;
  }

  async #remove(): Promise<void> {
    this.asks = "removing";
    this.problem = await removePhoto(this.connection!, this.sceneId) ?? "";
    this.asks = "";
  }
}

/** The question before a photo goes. */
export function photoRemoveAsk(scene: PhotoScene): string {
  return `Remove ${scene.name || "this photo"} from Home Assistant, whoever made it? A page that shows it then says the photo is gone. This cannot be undone.`;
}

if (typeof customElements !== "undefined" && !customElements.get("wa-photo-remove")) customElements.define("wa-photo-remove", WaPhotoRemove);
