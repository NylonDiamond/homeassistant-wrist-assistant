// The page editor's side of the Look card (`arrange-card.ts`): the tile as the
// stage draws it, a press on one of its parts handed to the gestures, the glide
// of parts that move, the focus after an edit, a look given to every tile of a
// kind, and the home's own looks. One per element.

import type { ArrangeDraw } from "./arrange-bench.js";
import type { PartDrag, PartScreen } from "./arrange-drag.js";
import type { ArrangeStagePart } from "./arrange-model.js";
import type { PartFocus, TilePartTools } from "./editor-host.js";
import { styleGroupWord } from "./editor-levels.js";
import { tileIdOf } from "./editor-shared.js";
import { rippleTiles } from "./editor-stage.js";
import { selectedTileInput, selectedTilePicture } from "./editor-tile-pictures.js";
import { HomeLooks, lookKey } from "./home-looks.js";
import { type WatchPage, type WatchPageTile, watchPageId, watchPageTiles } from "./model.js";
import { editPickedTiles } from "./multi-pick.js";
import { normalizeTileArrange } from "./one-look/arrange.js";
import { shownDocument, storeShownEdit, styleTargetIds, tileStyleGroup } from "./page-styles.js";
import type { TileHeadPart } from "./tile-head.js";
import { setWatchTileArrange } from "./tile-settings-model.js";
import type { WaPageEditor } from "./page-editor.js";

/** How long a part takes to its new place, ms. */
const GLIDE_MS = 170;

const GOES_TO: Readonly<Record<ArrangeStagePart, TileHeadPart>> = { icon: "icon", name: "name", state: "state", note: "state", bar: "bar", button: "icon" };

export class EditorParts {
  readonly looks: HomeLooks;
  private gliding = false;

  constructor(private readonly host: WaPageEditor) {
    this.looks = new HomeLooks(() => host.hass, () => host.requestUpdate());
  }

  /** The tools for one tile of a page, read afresh at every call. */
  tools(pageNow: () => WatchPage, tileNow: () => WatchPageTile): TilePartTools {
    return {
      draw: () => this.draw(pageNow(), tileNow()),
      press: (e, make) => this.press(e, tileIdOf(tileNow()), make),
      glide: () => this.glide(),
      focus: (at) => this.focus(at),
      toast: (text, action) => this.host.moves.toast(text, action),
      more: (part) => this.host.goToHeadPart(GOES_TO[part]),
      kind: () => this.kind(pageNow(), tileNow()),
      useOnKind: () => this.useOnKind(pageNow(), tileNow()),
      looks: this.looks,
    };
  }

  private draw(page: WatchPage, tile: WatchPageTile): ArrangeDraw | undefined {
    const picture = selectedTilePicture(this.host, page, tile);
    if (picture === undefined) return undefined;
    const { placed, layout } = picture;
    // The tile as it is stored: what is tried is drawn, never edited.
    const { gridCol, gridRow, colSpan, rowSpan } = placed.tile;
    return {
      tile: { ...tile, gridCol, gridRow, colSpan, rowSpan } as WatchPageTile, cell: { width: placed.width, height: placed.height },
      input: selectedTileInput(this.host, page, picture, 1), unit: layout.unit,
    };
  }

  private faceEl(): HTMLElement | null {
    return this.host.renderRoot?.querySelector<HTMLElement>(".lk-face") ?? null;
  }

  private press(e: PointerEvent, tileId: string, make: (screen: PartScreen) => PartDrag | undefined): void {
    const face = this.faceEl();
    const box = face?.getBoundingClientRect();
    const scale = Number(face?.dataset["scale"] ?? 0);
    const width = Number(face?.dataset["w"] ?? 0);
    if (box === undefined || !(scale > 0) || !(width > 0)) return;
    this.host.gestures.onPartPointerDown(e, tileId, () => make({ left: box.left, top: box.top, scale: box.width > 0 ? box.width / width : scale }));
  }

  // ── motion and focus ───────────────────────────────────────────────────

  /** Measure the parts where they are; once drawn again they glide from there,
   * on the big tile and on the page's. */
  private glide(): void {
    if (this.gliding || !this.host.isConnected || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this.gliding = true;
    const was = this.partEls();
    void this.host.updateComplete.then(() => {
      this.gliding = false;
      for (const [key, { el }] of this.partEls()) {
        const from = was.get(key)?.box;
        if (from === undefined) continue;
        for (const running of el.getAnimations()) if (running.id === "lk-glide") running.cancel();
        const to = el.getBoundingClientRect();
        const dx = from.left - to.left, dy = from.top - to.top;
        if (!(to.width > 0) || (Math.abs(dx) < 1 && Math.abs(dy) < 1)) continue;
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { id: "lk-glide", duration: GLIDE_MS, easing: "cubic-bezier(.2, .8, .3, 1)" });
      }
    });
  }

  private partEls(): Map<string, { el: HTMLElement; box: DOMRect }> {
    const out = new Map<string, { el: HTMLElement; box: DOMRect }>();
    const id = this.host.selectedTileId;
    for (const [where, root] of [["big", this.faceEl()], ["page", id === undefined ? null : this.host.tileButton(id)]] as const) {
      root?.querySelectorAll<HTMLElement>(".wp-tile [data-part]").forEach((el, i) => out.set(`${where}:${el.dataset["part"]}:${i}`, { el, box: el.getBoundingClientRect() }));
    }
    return out;
  }

  private focus({ part, waiting }: PartFocus): void {
    const find = part !== undefined ? `.lk-part[data-p="${part}"]` : waiting !== undefined ? `.lk-gone[data-p="${waiting}"]` : ".lk-well";
    void this.host.updateComplete.then(() => (this.host.renderRoot?.querySelector<HTMLElement>(find) ?? this.host.renderRoot?.querySelector<HTMLElement>(".lk-well"))?.focus({ preventScroll: true }));
  }

  // ── every tile of its kind ─────────────────────────────────────────────

  private kindIds(page: WatchPage, tile: WatchPageTile): string[] {
    return styleTargetIds(page, { level: "kind", ids: [tileIdOf(tile)] });
  }

  private kind(page: WatchPage, tile: WatchPageTile): { count: number; word: string } | undefined {
    const group = tileStyleGroup(tile);
    if (group === undefined || this.host.multiPicked || this.host.levels.wide(page) || this.host.editingOff(page)) return undefined;
    const ids = new Set(this.kindIds(page, tile));
    const own = lookKey(tile.arrange);
    if (ids.size < 2 || watchPageTiles(page).every((t) => !ids.has(tileIdOf(t)) || lookKey(t.arrange) === own)) return undefined;
    return { count: ids.size, word: styleGroupWord(group) };
  }

  /** One edit, stored for the kind, so a tile added later has the look too. */
  private useOnKind(page: WatchPage, tile: WatchPageTile): void {
    const document = this.host.draft?.document;
    const said = this.kind(page, tile);
    if (document === undefined || said === undefined) return;
    const pageId = watchPageId(page);
    const ids = this.kindIds(page, tile);
    const arrange = normalizeTileArrange(tile.arrange);
    const next = editPickedTiles(shownDocument(document), pageId, ids, (d, id) => setWatchTileArrange(d, pageId, id, arrange));
    this.host.draft?.endCoalesce();
    if (!this.host.edit(storeShownEdit(document, next, { level: "kind", from: tileIdOf(tile) }))) return;
    this.host.moves.toast(`All ${said.count} ${said.word} have this look now`);
    // One that had its own can have it back.
    this.host.levels.offerKeep(document, pageId, ids);
    void this.host.updateComplete.then(() => rippleTiles(this.host, ids, tileIdOf(tile)));
  }
}
