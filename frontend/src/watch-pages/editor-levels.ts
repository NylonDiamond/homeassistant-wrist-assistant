// The Change row of a tile's settings: whether what is changed is for this tile
// (or the picked ones), for every tile of its kind on the page, or for the whole
// page. The rules are `page-styles.ts`; here is what the editor does with them:
// which level is on, the host the settings are drawn with on it, the dots that
// say what is set there, Reset, and the offer to keep what a wider change took.
//
// The settings themselves know no levels. On a wider one they get every tile
// the change reaches as if all were picked (`multi-pick.ts`), so they say Mixed
// where the tiles differ, and what they make is stored once for all of them.

import { css, html, nothing, type TemplateResult } from "lit";
import type { WatchPagesApplyOptions } from "./draft.js";
import { sameWatchId } from "./edit.js";
import { type TilePick, type TileSettingsHost, type TileStylesHost, extendHost } from "./editor-host.js";
import { rippleTiles } from "./editor-stage.js";
import { type WatchPage, type WatchPageTile, type WatchPagesDocument, isMapWatchPage, isSmartWatchPage, tileKindPlural, watchPageId, watchPageTiles } from "./model.js";
import { acrossPicked, editPickedTiles } from "./multi-pick.js";
import {
  type LostStyles,
  PAGE_STYLE_KEYS,
  RESET_STYLE_KEYS,
  type StoreOptions,
  type StyleLevel,
  followStyles,
  forgetStyles,
  keepLostStyles,
  lostStyles,
  shownDocument,
  storeShownEdit,
  styleTargetIds,
  stylesFollow,
  stylesSetHere,
  tileStyleGroup,
} from "./page-styles.js";
import { forgetTileTry } from "./picture-choice.js";
import { editTile, withOptional } from "./tile-settings-model.js";
import { kindStyleFallback, tileLooksChanged, watchTileResetEdit } from "./tile-settings.js";
import type { WaPageEditor } from "./page-editor.js";

/** What it reads and sets on `<wa-page-editor>`. */
export type EditorLevelsHost = Pick<WaPageEditor,
  | "currentPage" | "draft" | "edit" | "editableTilePage" | "busy" | "moves" | "pickedIds" | "renderRoot" | "requestUpdate"
  | "selectedTileId" | "storedPage" | "tileOn" | "tileSettingsHost" | "tileShownName" | "uiState" | "updateComplete">;

/** What a kind's tiles are called where the kind's own word says it badly. */
const GROUP_WORDS: Readonly<Record<string, string>> = { shade: "shades", player: "players", speaker: "speakers", climate: "thermostats" };

/** The tiles of a style group in a sentence: "lights", "shades". */
export function styleGroupWord(group: string): string {
  const word = GROUP_WORDS[group] ?? tileKindPlural(group);
  // An acronym keeps its capitals ("HTTP actions").
  return /^[A-Z][A-Z]/.test(word) ? word : word.charAt(0).toLowerCase() + word.slice(1);
}

/** What a change was about, for the line that says it is done. */
const CHANGE_WORDS: readonly (readonly [RegExp, string])[] = [
  [/^color/, "Color"], [/^arrange$/, "Look"], [/^glyphColor/, "Icon color"], [/^iconGlow$/, "Glow"], [/^icon/, "Icon"],
  [/pattern/i, "Pattern"], [/^(tileAnimation|animation|effect)/, "Effect"], [/^overlay/, "Overlay"], [/^border/, "Border"],
  [/^(label|showLabel)/, "Name"], [/^(state|badge|status|decimal|show)/, "Value"], [/^tileControl$/, "Button or slider"], [/^singleTapAction$/, "Tap"], [/^requiresConfirmation$/, "Ask first"],
];

function changeWord(keys: Iterable<string>): string {
  const words = new Set([...keys].map((key) => CHANGE_WORDS.find(([is]) => is.test(key))?.[1] ?? "Look"));
  return words.size === 1 ? [...words][0]! : "Look";
}

/** The level on now, and what it reaches. */
export interface LevelNow {
  level: StyleLevel;
  /** The tiles in hand: the selected one or the picked ones. */
  hand: readonly string[];
  /** The tiles a change reaches, those in hand on This tile. */
  ids: readonly string[];
  /** The levels to choose from; This tile alone where a wider one would say
   * nothing more. */
  choices: readonly { level: StyleLevel; label: string }[];
  /** The kind of the tiles in hand ("lights"), when they are of one. */
  word: string | undefined;
}

export class EditorLevels {
  private level: StyleLevel = "tile";
  /** The tiles in hand and their kind when the level was looked at last. */
  private hand = "";
  private group = "";
  /** The level read last: every tile of the stage asks. */
  private seen?: { page: WatchPage | undefined; key: string; now: LevelNow };

  constructor(private readonly host: EditorLevelsHost) {}

  // ── which level ────────────────────────────────────────────────────────

  now(page: WatchPage | undefined = this.host.currentPage()): LevelNow {
    const hand = page === undefined ? [] : this.host.pickedIds(page);
    const stored = this.host.storedPage();
    const key = `${this.level}:${page !== undefined && this.host.editableTilePage(page)}:${hand.join()}`;
    if (this.seen === undefined || this.seen.page !== stored || this.seen.key !== key) this.seen = { page: stored, key, now: this.read(page, stored, hand) };
    return this.seen.now;
  }

  private read(page: WatchPage | undefined, stored: WatchPage | undefined, hand: readonly string[]): LevelNow {
    const alone: LevelNow = {
      level: "tile", hand, ids: hand, word: undefined,
      choices: [{ level: "tile", label: hand.length > 1 ? `${hand.length} picked` : "This tile" }],
    };
    if (page === undefined || stored === undefined || hand.length === 0 || !this.host.editableTilePage(page)) return alone;
    const groups = this.groups(stored, hand);
    if (groups.length === 0) return alone;
    const one = groups.length === 1 && hand.every((id) => this.groups(stored, [id]).length === 1) ? groups[0] : undefined;
    const kind = one === undefined ? [] : styleTargetIds(stored, { level: "kind", ids: hand });
    const whole = styleTargetIds(stored, { level: "page", ids: hand });
    const word = one === undefined ? undefined : styleGroupWord(one);
    const choices = [
      ...alone.choices,
      ...(kind.length > 1 && word !== undefined ? [{ level: "kind" as const, label: `All ${kind.length} ${word}` }] : []),
      ...(whole.length > 1 ? [{ level: "page" as const, label: "Whole page" }] : []),
    ];
    const level = choices.some((c) => c.level === this.level) ? this.level : "tile";
    return { level, hand, ids: level === "kind" ? kind : level === "page" ? whole : hand, choices, word };
  }

  private groups(page: WatchPage, ids: readonly string[]): string[] {
    const tiles = watchPageTiles(page).filter((t) => ids.some((id) => sameWatchId(id, t.id)));
    return [...new Set(tiles.flatMap((t) => tileStyleGroup(t) ?? []))];
  }

  /** Whether a change reaches past the tiles in hand. */
  wide(page?: WatchPage): boolean {
    return this.now(page).level !== "tile";
  }

  pick(level: StyleLevel): void {
    if (level === this.level) return;
    this.host.draft?.endCoalesce();
    forgetTileTry(this.host.uiState);
    this.level = level;
    this.settle();
    this.host.requestUpdate();
  }

  /** After the selection: a level is for the tile it was picked on. Another tile
   * of the same kind keeps it, and Whole page goes with the page, until several
   * tiles are picked or none is. */
  settle(): void {
    const page = this.host.currentPage();
    const stored = this.host.storedPage();
    const ids = page === undefined ? [] : this.host.pickedIds(page);
    const hand = ids.join();
    const group = stored === undefined ? "" : this.groups(stored, ids).join();
    if (hand === this.hand && group === this.group) return;
    const many = ids.length > 1 && !this.hand.includes(",");
    if (this.hand !== "" && (ids.length === 0 || many || (this.level === "kind" && group !== this.group))) this.level = "tile";
    if (ids.length === 0) this.level = "tile";
    this.hand = hand;
    this.group = group;
  }

  /** The level as it was with a step the history went back to. */
  get held(): StyleLevel {
    return this.level;
  }

  restore(level: StyleLevel): void {
    this.hand = "";
    this.group = "";
    this.level = level;
    this.settle();
  }

  /** The tiles the stage outlines: those a change would reach beside the ones in
   * hand. */
  reaches(tileId: string): boolean {
    const now = this.now();
    return now.level !== "tile" && now.ids.some((id) => sameWatchId(id, tileId)) && !now.hand.some((id) => sameWatchId(id, tileId));
  }

  /** What is being changed on a wider level ("All 4 lights"), else undefined. */
  title(page?: WatchPage): string | undefined {
    const now = this.now(page);
    return now.level === "tile" ? undefined : now.level === "page" ? "Every tile" : now.choices.find((c) => c.level === "kind")?.label;
  }

  // ── the settings' host ─────────────────────────────────────────────────

  /** The host the tile settings are drawn with: the tiles a change reaches, as
   * a pick when they are several, and every edit stored at the level. */
  settings(page: WatchPage): TileSettingsHost | undefined {
    const id = this.host.selectedTileId;
    const tile = id === undefined ? undefined : this.host.tileOn(page, id);
    if (id === undefined || tile === undefined) return undefined;
    const { level } = this.now(page);
    const base = this.host.tileSettingsHost(page, tile, { level, from: id });
    if (base === undefined) return undefined;
    // Read again only when the page moved: every row asks.
    let seen: { page: WatchPage; ids: readonly string[]; tiles: WatchPageTile[] } | undefined;
    const reached = () => {
      const p = base.page;
      if (seen?.page !== p) {
        const now = this.now(p);
        const ids = (now.level === level ? now.ids : now.hand).filter((i) => this.host.tileOn(p, i) !== undefined);
        seen = { page: p, ids, tiles: ids.map((i) => this.host.tileOn(p, i)!) };
      }
      return seen;
    };
    if (reached().ids.length < 2) {
      const styles = this.styles(base, base, reached, level);
      return extendHost(base, { styles: () => styles });
    }
    let at: string | undefined;
    const pick: TilePick = {
      get ids() { return reached().ids; },
      get tiles() { return reached().tiles; },
      as: (i, run) => {
        const was = at;
        at = i;
        try {
          return run();
        } finally {
          at = was;
        }
      },
    };
    const host: TileSettingsHost = extendHost(base, {
      tileId: () => at ?? id,
      tile: () => this.host.tileOn(base.page, at ?? id) ?? tile,
      picked: () => pick,
      styles: () => styles,
      alone: () => alone,
    });
    const styles = this.styles(base, host, reached, level);
    // One tile's part of the settings (its layout), for all of them: a wider
    // level takes this tile's value, picked tiles each get a copy.
    const spread = (next: WatchPagesDocument) => (level === "tile" ? this.spread(next, base.pageId, id, reached().ids) : next);
    const apply = (next: WatchPagesDocument, options?: WatchPagesApplyOptions) => base.apply(spread(next), options);
    const aloneStyles: TileStylesHost = extendHost(styles, { tried: () => (next: WatchPagesDocument) => styles.tried(spread(next)) });
    const alone: TileSettingsHost = extendHost(base, { styles: () => aloneStyles, apply: () => apply, peers: () => reached().tiles });
    return host;
  }

  /** The host for what is made on the tile in hand itself (its layout), at the
   * level a change is for. */
  hands(page: WatchPage): TileSettingsHost | undefined {
    const host = this.settings(page);
    return host?.alone ?? host;
  }

  /** `next` with the looks changed on tile `from` on the other tiles too. */
  private spread(next: WatchPagesDocument, pageId: string, from: string, ids: readonly string[]): WatchPagesDocument {
    const page = this.host.currentPage();
    const find = (p: WatchPage | undefined) => (p === undefined ? undefined : this.host.tileOn(p, from));
    const was = find(page);
    const now = find((next.pages as WatchPage[]).find((p) => sameWatchId(p.id, pageId)));
    if (was === undefined || now === undefined || was === now) return next;
    const keys = Object.keys(PAGE_STYLE_KEYS).filter((key) => JSON.stringify(was[key]) !== JSON.stringify(now[key]));
    if (keys.length === 0) return next;
    return editPickedTiles(next, pageId, ids.filter((id) => !sameWatchId(id, from)), (d, id) =>
      editTile(d, pageId, id, (tile) => keys.reduce((t, key) => withOptional(t, key, structuredClone(now[key])), tile)));
  }

  private styles(base: TileSettingsHost, host: TileSettingsHost, reached: () => { ids: readonly string[] }, level: StyleLevel): TileStylesHost {
    const target = () => ({ level, ids: this.now(base.page).hand });
    const stored = () => this.host.storedPage() ?? base.page;
    const inHand = () => watchPageTiles(stored()).filter((t) => target().ids.some((id) => sameWatchId(id, t.id)));
    const from = (keys: readonly string[]) => {
      const tiles = inHand();
      const near = level === "page" ? undefined : tiles.map((t) => stylesFollow(stored(), t, keys)).find((l) => l !== undefined);
      if (level === "tile" || near !== "kind") return near;
      return tiles.some((t) => stylesFollow({ ...stored(), styles: { page: pageLayer(stored()) } } as WatchPage, t, keys) !== undefined) ? "page" as const : undefined;
    };
    const over = (keys: readonly string[]) => {
      const at = from(keys);
      return at === undefined ? undefined : at === "page" ? "the whole page" : `all ${this.now(base.page).word ?? "of them"}`;
    };
    const store = (next: WatchPagesDocument) => {
      this.host.draft?.endCoalesce();
      return !base.busy && this.host.edit(next);
    };
    /** The tiles' own values at their defaults, none of them named as set. */
    const cleared = (document: WatchPagesDocument, keys: readonly string[], make: (d: WatchPagesDocument) => WatchPagesDocument) =>
      forgetStyles(storeShownEdit(document, acrossPicked(host, make)(shownDocument(document)), { level: "tile" }), base.pageId, target(), keys);
    return {
      level,
      get ids() { return reached().ids; },
      here: (keys) => stylesSetHere(stored(), target(), keys).length > 0,
      follows: (keys) => level !== "page" && from(keys) !== undefined,
      over,
      back: (keys, make) => {
        const document = this.host.draft?.document;
        if (document === undefined) return;
        const to = over(keys);
        const here = stylesSetHere(stored(), target(), keys).length > 0;
        const next = level !== "tile" && here ? followStyles(document, base.pageId, target(), keys, (tile) => kindStyleFallback(host, tile))
          : cleared(document, keys, make);
        if (store(next)) this.host.moves.toast(to === undefined ? "Back to its default" : `Follows ${to} again`);
      },
      tried: (next) => {
        const document = this.host.draft?.document;
        return document === undefined ? next : shownDocument(storeShownEdit(document, next, { level, from: base.tileId }));
      },
      reset: () => {
        const document = this.host.draft?.document;
        if (document === undefined) return;
        if (store(cleared(document, RESET_STYLE_KEYS, (d) => watchTileResetEdit(host)(d))) && level !== "tile") this.ripple(reached().ids);
      },
    };
  }

  // ── after a wider change ───────────────────────────────────────────────

  private ripple(ids: readonly string[]): void {
    const from = this.host.selectedTileId;
    void this.host.updateComplete.then(() => rippleTiles(this.host, ids, from));
  }

  /** An edit was stored: on a wider level it runs over the tiles it reached, and
   * says what had its own, which one press gives back. */
  stored(before: WatchPagesDocument, page: WatchPage, options: StoreOptions): void {
    if (options.level !== "kind" && options.level !== "page") return;
    const draft = this.host.draft;
    if (draft === undefined) return;
    const { ids } = this.now();
    // A drag of a slider or typing goes on: only its words are kept up.
    if (!draft.inRun) this.ripple(ids);
    // The whole run is one change, so what it took is read from its start.
    this.offerKeep(draft.inRun ? draft.beforeStep ?? before : before, watchPageId(page), ids);
  }

  offerKeep(before: WatchPagesDocument, pageId: string, ids: readonly string[]): void {
    const after = this.host.draft?.document;
    const lost = after === undefined ? undefined : lostStyles(before, after, pageId);
    if (after === undefined || lost === undefined) return;
    const { text, label } = this.lostWords(before, after, pageId, ids.length, lost);
    this.host.moves.toast(text, {
      label,
      run: () => { if (this.host.draft?.document === after) this.host.edit(keepLostStyles(after, before, pageId, lost)); },
    });
  }

  private lostWords(before: WatchPagesDocument, after: WatchPagesDocument, pageId: string, count: number, lost: LostStyles): { text: string; label: string } {
    const tiles = (document: WatchPagesDocument) => watchPageTiles((shownDocument(document).pages as WatchPage[]).find((p) => sameWatchId(p.id, pageId)) ?? {} as WatchPage);
    const was = tiles(before);
    const keys = tiles(after).flatMap((tile) => {
      const old = was.find((t) => sameWatchId(t.id, tile.id));
      return old === undefined ? [] : Object.keys(PAGE_STYLE_KEYS).filter((key) => JSON.stringify(old[key]) !== JSON.stringify(tile[key]));
    });
    const named = lost.tiles.flatMap(({ id }) => was.filter((t) => sameWatchId(t.id, id)));
    const who = [
      ...lost.kinds.map(({ group }) => `All ${styleGroupWord(group)}`),
      ...(named.length > 1 ? [`${named.length} tiles`] : named.map((t) => this.host.tileShownName(t))),
    ];
    const one = who.length === 1 && lost.kinds.length === 0 && named.length === 1;
    const said = who.length > 2 ? `${who.length} groups` : who.join(" and ");
    return { text: `${changeWord(keys)} changed on ${count} tiles. ${said} had ${one ? "its" : "their"} own`, label: one ? "Keep it" : "Keep them" };
  }

  // ── the row ────────────────────────────────────────────────────────────

  /** The Change row under the tile's name: the levels, a line that says what the
   * one on means, and its Reset. `size` stands on that line, at its end. */
  render(page: WatchPage, size: TemplateResult | typeof nothing = nothing): TemplateResult | typeof nothing {
    const host = this.host.editableTilePage(page) ? this.settings(page) : undefined;
    const styles = host?.styles;
    if (host === undefined || styles === undefined) return size;
    const now = this.now(page);
    const changed = styles.here(RESET_STYLE_KEYS) || tileLooksChanged(host);
    const all = now.level !== "tile" || now.hand.length > 1;
    const what = all ? "Reset all" : "Reset tile";
    return html`<div class="pe-chg">
      ${now.choices.length < 2 ? nothing : html`<div class="pe-chg-row"><span class="pe-chg-l">Change</span>
        <div class="pb-seg pe-chg-seg" role="radiogroup" aria-label="What a change is for">${now.choices.map(({ level, label }) => html`<button type="button" role="radio"
          class=${level === now.level ? "on" : ""} aria-checked=${level === now.level ? "true" : "false"} data-level=${level} @click=${() => this.pick(level)}>${label}</button>`)}</div></div>`}
      <div class="pe-chg-tip"><span>${this.tip(now, styles, page)}</span>${!changed ? nothing : html`<button type="button" class="link pe-chg-reset" ?disabled=${host.busy}
        title="Put the icon, color, text, state, border, background and layout back. The name, size, tap and when it shows stay. Undo brings them back."
        @click=${() => styles.reset()}>${what}</button>`}${size}</div>
    </div>`;
  }

  private tip(now: LevelNow, styles: TileStylesHost, page: WatchPage): TemplateResult | string {
    const keys = Object.keys(PAGE_STYLE_KEYS);
    if (now.level === "kind") return `All ${now.word} on this page change, and any you add later.`;
    if (now.level === "page") return "Every tile on this page changes, and any you add later.";
    if (now.hand.length > 1) return "A change goes to every picked tile.";
    if (styles.here(keys)) {
      const to = styles.over(keys) ?? (now.choices.some((c) => c.level === "kind") ? `all ${now.word}` : undefined);
      return html`<i class="ts-dot own" aria-hidden="true"></i>${to === undefined ? "Set only here. Click a dot to put it back." : `Set only here. Click a dot to follow ${to}.`}`;
    }
    const stored = this.host.storedPage() ?? page;
    const tile = watchPageTiles(stored).find((t) => sameWatchId(t.id, now.hand[0]));
    const held = tile === undefined || isSmartWatchPage(stored) || isMapWatchPage(stored) ? undefined : stylesFollow(stored, tile, keys);
    const whole = Object.keys(pageLayer(stored)).length > 0;
    if (held === "kind") return `Follows what you set for all ${now.word}${whole ? " and for the whole page" : ""}.`;
    if (held === "page") return "Follows what you set for the whole page.";
    if (now.choices.length < 2) return "";
    return now.choices.some((c) => c.level === "kind") ? "Only this tile changes." : "The only one of its kind here.";
  }

  /** The line under the title on a wider level: the tiles by name. */
  names(page: WatchPage): string {
    return this.now(page).ids.flatMap((id) => {
      const tile = this.host.tileOn(page, id);
      return tile === undefined ? [] : [this.host.tileShownName(tile)];
    }).join(", ");
  }
}

function pageLayer(page: WatchPage): Readonly<Record<string, unknown>> {
  const styles = page["styles"] as { page?: Record<string, unknown> } | undefined;
  return styles?.page ?? {};
}

export const editorLevelStyles = css`
  .pe-chg { display: flex; flex-direction: column; gap: 7px; padding: 0 2px 12px; min-width: 0; }
  .pe-chg-row { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .pe-chg-l { flex: none; font-size: 13px; color: var(--wa-muted); }
  .pe-chg-seg { flex: 1 1 auto; min-width: 0; max-width: 460px; }
  .pe-chg-seg > button { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .pe-chg-tip { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; min-height: 18px; font-size: 12.5px; line-height: 1.4; color: var(--wa-muted); }
  .pe-chg-tip > span { flex: 1 1 130px; min-width: 0; }
  .pe-chg-tip .ts-dot { display: inline-block; margin-right: 6px; vertical-align: 1px; }
  button.pe-chg-reset { flex: none; margin: 0; padding: 2px 4px; border: 0; background: none; color: var(--wa-accent); font: inherit; white-space: nowrap; cursor: pointer; }
  button.pe-chg-reset:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 3px; }
  button.pe-chg-reset:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 6px; }
  .ts-dot.own { background: var(--wa-hue-green); }
  /* The gap under it is a margin: a third line would show through a padding. */
  .pe-chg-names { margin: 0 0 8px; padding: 0 2px; font-size: 13px; line-height: 1.45; color: var(--wa-muted); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .pe-tile.aff:not(.sel) { box-shadow: 0 0 0 2px var(--pe-ground), 0 0 0 4px var(--wa-hue-green); }
`;
