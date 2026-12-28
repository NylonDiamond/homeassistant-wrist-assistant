// The map editor's Home style panel (mock board C), opened from the bar's
// Home style button: the home style, the look every Home map tile starts
// with when it has none of its own (`doc.style`, the tile rule in
// `edit-ops.ts`).
//
// It floats over the page under the bar and closes with ✕, Escape or a
// click outside it. It holds the Looks: seven pictures of this floor, each
// drawn by the tiles' own art (`tile-art.ts`) in its look, the picked one
// ringed; what the tiles show (room names, devices, furniture, light glow)
// and the model's turn; the floor as a watch tile 2 × 2 and an iPhone tile
// 4 × 2 in the picked look; and the Home map tiles of the library's pages,
// each following the home style or with a look of its own, Edit opening its
// page, and Use the home style on all of them taking their own looks away
// and saving each page through the library, as the page editor saves it. A
// room's floor finish is in that room's own card on the page.
//
// It has two sides, picked at its top. "The home" is what the home is made of
// (`doc.decor`, `home-decor.ts`), with the iPhone's Home Style's choices: a
// style, the walls, the floors that are not tiled, the seats. It stands in the
// side panel's place, so the 3D view shows each pick as it is made. "Map tiles" is
// everything above.
//
// Every edit of the map is an `edit-ops.ts` function, saved through the
// shell (`editor-mode.ts` has the rules); the words and the tile list are
// `style-model.ts`.

import { type TemplateResult, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { rangeFill } from "../form-styles.js";
import { fetchLibraryItem, fetchLibrarySummary, saveLibraryItem, type LibraryObject, type LibrarySummary } from "../library/client.js";
import type { WatchPagesDocument } from "../watch-pages/model.js";
import { type HomeMapStyleChange, homeStyleOf, setHomeStyle } from "./edit-ops.js";
import type { HomeMapEditorContext } from "./editor-mode.js";
import { hmeCard, hmeColourChoice } from "./editor-parts.js";
import { homeMapCount } from "./editor-view.js";
import { type HomeMapFloor, type HomeMapStyle, HOME_MAP_DECOR_FLOORS, HOME_MAP_DECOR_STYLES, HOME_MAP_LOOKS, homeMapLightsOn, homeMapLightsOnWords } from "./model.js";
import type { HomeMapPartPreset } from "./furniture.js";
import {
  type HomeDecorChange,
  HOME_DECOR_FABRICS,
  HOME_DECOR_FLOOR_NAMES,
  HOME_DECOR_STYLE_NAMES,
  HOME_DECOR_WALLS,
  homeDecorEverywhere,
  homeDecorFloor,
  homeDecorFloorColors,
  homeDecorOwnRooms,
  homeDecorOwnRoomsWords,
  homeDecorStyle,
  setHomeDecor,
} from "./home-decor.js";
import { lookFile } from "./look/files.js";
import { HOME_MAP_LOOK_WORDS, type HomeMapTileUse, homeMapPagesWithoutTileStyle, homeMapTileUses } from "./style-model.js";
import { HOME_TILE_MODEL_LOOKS, homeTileArt, homeTileGround, homeTileLightsColor, homeTilePlanRect, homeTileTitleColor } from "./tile-art.js";
import { generalCopy } from "../device-platform.js";

/** The looks' pictures, in CSS pixels. */
const THUMB = { width: 112, height: 68 };

/** The tile previews, in the devices' points, and the pixels per point they
 * are drawn at. */
const WATCH_TILE = { width: 94, height: 94, radius: 34 };
const PHONE_TILE = { width: 188, height: 94, radius: 22 };
const PREVIEW_UNIT = 0.9;

/** Where the Used on card stands. */
type UsesState = "idle" | "loading" | "done" | "error";

export class HomeStylePanel {
  /** The side picked; until one is, the home, or the tiles where there is no
   * 3D view for the home to show in. */
  private side: "home" | "tiles" | undefined;
  /** The turn while its slider is dragged, before it is saved. */
  turnLive: number | undefined;
  private summary: LibrarySummary | undefined;
  private usesState: UsesState = "idle";
  private busy = false;
  private message: string | undefined;

  /** The home style as it shows now: the map's, with a turn being dragged. */
  private style(ctx: HomeMapEditorContext): Required<HomeMapStyle> {
    const style = homeStyleOf(ctx.doc);
    return this.turnLive === undefined ? style : { ...style, turn: this.turnLive };
  }

  private set(ctx: HomeMapEditorContext, change: HomeMapStyleChange): void {
    ctx.apply((d) => setHomeStyle(d, change));
  }

  /** Whether the open panel stands in the side panel's place, leaving the
   * stage clear: the home's side. The tiles' floats over the page. */
  docked(ctx: Pick<HomeMapEditorContext, "furnitureBase">): boolean {
    return this.shown(ctx) === "home";
  }

  private shown(ctx: Pick<HomeMapEditorContext, "furnitureBase">): "home" | "tiles" {
    return this.side ?? (ctx.furnitureBase === undefined ? "tiles" : "home");
  }

  /** The panel, `close` putting it away. */
  panel(ctx: HomeMapEditorContext, close: () => void): TemplateResult {
    const side = this.shown(ctx);
    const tab = (value: "home" | "tiles", label: string) => html`<button type="button" class=${side === value ? "on" : ""} aria-pressed=${side === value ? "true" : "false"}
      @click=${() => { this.side = value; ctx.redraw(); }}>${label}</button>`;
    const head = html`<header class="hme-style-head">
          <strong>Home style</strong>
          <div class="hme-seg" role="group" aria-label="What to style">${tab("home", "The home")}${tab("tiles", "Map tiles")}</div>
          <button type="button" class="hme-x hme-style-close" aria-label="Close" title="Close (Esc)" @click=${close}>✕</button>
        </header>`;
    if (side === "home") return html`<section class="hme-style-dock" aria-label="Home style">${head}${this.homeSide(ctx)}</section>`;
    return html`<div class="hme-style-scrim" @pointerdown=${(e: Event) => { if (e.target === e.currentTarget) close(); }}></div>
      <div class="hme-style-pop" role="dialog" aria-label="Home style">
        ${head}
        ${this.tileSide(ctx)}
      </div>`;
  }

  // ── the home ─────────────────────────────────────────────────────────────

  /** What the home is made of: a style, and over it its walls, floors and
   * seats, each pick showing in the 3D view and saved at once. */
  private homeSide(ctx: HomeMapEditorContext): TemplateResult {
    // With a colour being picked in it, so its field holds what it shows.
    const decor = ctx.decor;
    const base = ctx.furnitureBase;
    const style = homeDecorStyle(decor), floor = homeDecorFloor(decor);
    const set = (change: HomeDecorChange) => ctx.apply((d) => setHomeDecor(d, change));
    const colours = (part: "walls" | "floorColor" | "fabric", word: string, presets: readonly HomeMapPartPreset[]) => hmeColourChoice({
      word,
      autoWord: "Auto",
      presets,
      now: decor?.[part],
      defaultTitle: "The style's own colour",
      customTitle: "Any colour",
      customLabel: `Pick a colour: ${word}`,
      set: (color) => set({ [part]: color ?? null } as HomeDecorChange),
      preview: (color) => ctx.preview(color === undefined ? undefined : (d) => setHomeDecor(d, { [part]: color } as HomeDecorChange) ?? d),
    });
    const everywhere = (part: "walls" | "floors") => {
      const count = homeDecorOwnRooms(ctx.doc, part);
      return count === 0 ? nothing : html`<button type="button" class="hme-tb hme-decor-all" @click=${() => ctx.apply((d) => homeDecorEverywhere(d, part))}>${homeDecorOwnRoomsWords(count, part)}</button>`;
    };
    const kind = (value: typeof floor, label: string) => html`<button type="button" class="hme-chip sel ${floor === value ? "on" : ""}" aria-pressed=${floor === value ? "true" : "false"}
      @click=${() => set({ floor: value ?? null })}>${label}</button>`;
    return html`<div class="hme-looks hme-decors">
        ${HOME_MAP_DECOR_STYLES.map((s) => html`<button type="button" class="hme-look ${s === style ? "on" : ""}" aria-pressed=${s === style ? "true" : "false"} @click=${() => set({ style: s })}>
          ${base === undefined ? nothing : html`<img src=${lookFile(base, `style-${s}.jpg`)} alt="" width="360" height="325" draggable="false" />`}
          <span>${HOME_DECOR_STYLE_NAMES[s]}</span></button>`)}
      </div>
      ${ctx.showModel === undefined ? nothing : html`<div class="hme-r"><span class="hme-text dim">The style shows in 3D.</span><button type="button" class="hme-tb" @click=${() => ctx.showModel?.()}>Show the model</button></div>`}
      ${hmeCard("Walls", html`${colours("walls", "Colour", HOME_DECOR_WALLS)}${everywhere("walls")}`)}
      ${hmeCard("Floors", html`
        <div class="hme-r top"><span class="hme-l">Made of</span><div class="hme-chips" role="group" aria-label="What the floors are made of">
          ${kind(undefined, "Auto")}${HOME_MAP_DECOR_FLOORS.map((f) => kind(f, HOME_DECOR_FLOOR_NAMES[f]))}</div></div>
        ${colours("floorColor", "Colour", homeDecorFloorColors(decor))}
        <p class="hme-foot">Tiled rooms, like kitchens and baths, stay tiled.</p>
        ${everywhere("floors")}`)}
      ${hmeCard("Sofas and Chairs", colours("fabric", "Colour", HOME_DECOR_FABRICS))}
      <p class="hme-foot">Everyone in your home sees this style. A room or a piece with colours of its own keeps them.</p>`;
  }

  // ── the map tiles ────────────────────────────────────────────────────────

  private tileSide(ctx: HomeMapEditorContext): TemplateResult {
    const style = this.style(ctx);
    const states = ctx.hass?.states;
    const model = HOME_TILE_MODEL_LOOKS.includes(style.look);
    const chip = (label: string, on: boolean, click: () => void) => html`<button type="button" class="hme-chip sel ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} @click=${click}>${label}</button>`;
    return html`<p class="hme-foot">How every map tile looks, unless a tile picks its own.</p>
        ${hmeCard("Look", html`<div class="hme-looks four">
          ${HOME_MAP_LOOKS.map((look) => {
            const on = look === style.look;
            const art = homeTileArt({ floor: ctx.floor, states, ...style, look, names: false, width: THUMB.width, height: THUMB.height });
            return html`<button type="button" class="hme-look ${on ? "on" : ""}" aria-pressed=${on ? "true" : "false"} title=${HOME_MAP_LOOK_WORDS[look].hint}
              @click=${() => this.set(ctx, { look })}>
              <svg viewBox=${`0 0 ${THUMB.width} ${THUMB.height}`} style=${`background:${homeTileGround(look, 0.5)}`} aria-hidden="true">${art}</svg>
              <span>${HOME_MAP_LOOK_WORDS[look].title}</span></button>`;
          })}
        </div>
        <p class="hme-foot">Plan and Dots draw the floor from above. The other five draw it as a small model you can turn.</p>`)}

        <div class="hme-style-row">
          ${hmeCard("Show", html`
            <div class="hme-r"><span class="hme-l">Room names</span>${chip(style.names ? "Shown" : "Hidden", style.names, () => this.set(ctx, { names: !style.names }))}</div>
            <div class="hme-r"><span class="hme-l">Devices</span><div class="hme-chips">
              ${chip("Lights", style.devices === "lights", () => this.set(ctx, { devices: "lights" }))}
              ${chip("All", style.devices === "all", () => this.set(ctx, { devices: "all" }))}
              ${chip("None", style.devices === "none", () => this.set(ctx, { devices: "none" }))}</div></div>
            <div class="hme-r"><span class="hme-l">Furniture</span>${chip(style.furniture ? "Shown" : "Hidden", style.furniture, () => this.set(ctx, { furniture: !style.furniture }))}</div>
            <div class="hme-r"><span class="hme-l">Light glow</span>${chip(style.glow ? "On" : "Off", style.glow, () => this.set(ctx, { glow: !style.glow }))}</div>
            <div class="hme-r"><span class="hme-l">Turn</span>
              <input class="hme-range" type="range" min="-180" max="180" step="1" .value=${live(String(style.turn))} ?disabled=${!model} aria-label="Turn the model"
                style=${rangeFill(style.turn, -180, 180)}
                @input=${(e: Event) => { this.turnLive = Number((e.target as HTMLInputElement).value); ctx.redraw(); }}
                @change=${(e: Event) => { this.turnLive = undefined; this.set(ctx, { turn: Number((e.target as HTMLInputElement).value) }); }} />
              <span class="hme-val mono hme-w48">${model ? `${style.turn}°` : "flat"}</span></div>`, undefined, "hme-grow-card")}
          ${hmeCard("Preview", html`<div class="hme-style-tiles">
            ${this.face(ctx, style, WATCH_TILE, "Watch tile 2 × 2")}
            ${this.face(ctx, style, PHONE_TILE, "iPhone tile 4 × 2")}
          </div>`, HOME_MAP_LOOK_WORDS[style.look].title, "hme-grow-card")}
        </div>

        ${this.usesCard(ctx)}`;
  }

  /** The floor as a tile, laid out as the apps lay it (`homeMapFace` in the
   * page editor): the picture inset, the title on a tile taller than 90
   * points, and how many lights are on. */
  private face(ctx: HomeMapEditorContext, style: Required<HomeMapStyle>, box: { width: number; height: number; radius: number }, label: string): TemplateResult {
    const s = PREVIEW_UNIT;
    const states = ctx.hass?.states;
    const rect = homeTilePlanRect(box.width, box.height);
    const art = homeTileArt({ floor: ctx.floor, states, ...style, width: rect.width, height: rect.height, tileHeight: box.height, icons: ctx.icons });
    const lit = homeMapLightsOn(ctx.floor, states);
    const inset = 6 * s;
    return html`<figure class="hme-fr">
      <div class="hme-face" style=${`width:${box.width * s}px;height:${box.height * s}px;border-radius:${box.radius * s}px;background:${homeTileGround(style.look, s)}`}>
        <svg viewBox=${`0 0 ${rect.width} ${rect.height}`} aria-hidden="true"
          style=${`left:${rect.x * s}px;top:${rect.y * s}px;width:${rect.width * s}px;height:${rect.height * s}px`}>${art}</svg>
        ${box.height > 90 ? html`<span class="hme-face-title" style=${`left:${inset}px;top:${inset}px;font-size:${11 * s}px;color:${homeTileTitleColor(style.look)}`}>${floorTitle(ctx.floor)}</span>` : nothing}
        <span class="hme-face-words" style=${`left:${inset}px;bottom:${inset}px;font-size:${10 * s}px;color:${homeTileLightsColor(style.look, lit > 0)}`}>${homeMapLightsOnWords(lit)}</span>
      </div>
      <figcaption>${label}</figcaption>
    </figure>`;
  }

  /** The panel put away: a turn half dragged dropped, the pages read again
   * next time. */
  leave(): void {
    this.turnLive = undefined;
    this.usesState = "idle";
    this.message = undefined;
  }

  /** The home style's look, for the bar's swatch. */
  look(ctx: Pick<HomeMapEditorContext, "doc">): Required<HomeMapStyle>["look"] {
    return homeStyleOf(ctx.doc).look;
  }

  /** Read the library's pages once for the Used on card. */
  private loadUses(ctx: HomeMapEditorContext): void {
    const hass = ctx.hass;
    if (this.usesState !== "idle" || hass === undefined) return;
    this.usesState = "loading";
    fetchLibrarySummary(hass).then(
      (summary) => {
        this.summary = summary;
        this.usesState = "done";
        ctx.redraw();
      },
      () => {
        this.usesState = "error";
        ctx.redraw();
      },
    );
  }

  private usesCard(ctx: HomeMapEditorContext): TemplateResult {
    this.loadUses(ctx);
    if (this.usesState !== "done") {
      return hmeCard("Used on", html`<p class="hme-text dim">${this.usesState === "error" ? "Could not read your pages." : "Reading your pages…"}</p>`);
    }
    const uses = homeMapTileUses(this.summary, ctx.doc);
    const own = uses.filter((u) => u.own);
    return hmeCard(`Used on ${homeMapCount(uses.length, "tile")}`, html`
      ${uses.length === 0 ? html`<p class="hme-text dim">No page has a Home map tile yet. Add one from a page's Add tile.</p>` : nothing}
      ${uses.map((u) => this.useRow(ctx, u))}
      ${own.length === 0 ? nothing : html`<button type="button" class="hme-tb hme-wide" ?disabled=${this.busy}
        @click=${() => void this.useHomeStyleOnAll(ctx, own)}>${this.busy ? "Saving…" : `Use the home style on all ${own.length}`}</button>`}
      ${this.message === undefined ? nothing : html`<p class="hme-text dim" role="status">${this.message}</p>`}`);
  }

  private useRow(ctx: HomeMapEditorContext, u: HomeMapTileUse): TemplateResult {
    return html`<div class="hme-use">
      <i style=${`background:${homeTileGround(u.look, 0.2)}`}></i>
      <div><span>${u.pageName} · ${u.what} ${u.size}</span><small>${u.words}</small></div>
      ${ctx.openPage === undefined ? nothing : html`<button type="button" class="hme-tb" @click=${() => ctx.openPage?.(u.itemId)}>Edit</button>`}
    </div>`;
  }

  /** Use the home style on every tile with a look of its own: each page
   * read, its tiles' look keys taken away and saved through the library
   * from the revision just read. */
  private async useHomeStyleOnAll(ctx: HomeMapEditorContext, own: readonly HomeMapTileUse[]): Promise<void> {
    const hass = ctx.hass;
    if (hass === undefined || this.busy) return;
    const pages = [...new Set(own.map((u) => u.itemId))];
    const sure = await ctx.confirm({
      title: `Use the home style on ${homeMapCount(own.length, "tile")}?`,
      text: `Their own looks come off, so each draws the home style. ${pages.length === 1 ? "The page is" : `The ${pages.length} pages are`} saved for every watch and ${generalCopy("iPhone", "phone")} that shows ${pages.length === 1 ? "it" : "them"}. This cannot be undone here.`,
      ok: "Use the home style",
      danger: true,
    });
    if (!sure) return;
    this.busy = true;
    this.message = undefined;
    ctx.redraw();
    let failed = 0;
    for (const itemId of pages) {
      try {
        const reply = await fetchLibraryItem(hass, "pages", itemId);
        const next = homeMapPagesWithoutTileStyle(reply.document as WatchPagesDocument);
        if (next !== undefined) await saveLibraryItem(hass, "pages", itemId, reply.revision, next as LibraryObject);
      } catch {
        failed += 1;
      }
    }
    this.busy = false;
    this.message = failed === 0 ? "Done: those tiles follow the home style now." : `${homeMapCount(failed, "page")} could not be saved. Try again, or open ${failed === 1 ? "it" : "them"} to see why.`;
    this.usesState = "idle";
    ctx.redraw();
  }
}

/** A tile's title over the floor: its name, else Home map. */
function floorTitle(floor: HomeMapFloor): string {
  return floor.name.trim() === "" ? "Home map" : floor.name.trim();
}
