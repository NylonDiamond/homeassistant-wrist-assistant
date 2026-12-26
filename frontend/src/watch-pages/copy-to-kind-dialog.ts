// The dialogs of Copy to the other kind of device (`copy-to-kind.ts`): a page
// to a watch or an iPhone, and tiles to a page there. The mock is
// page-editor-panel-src.html (`copyPage`, `copyTile`), in the app repo.
//
// `CopyToKindDialogs` is one object a host holds: it opens a dialog, keeps
// its form, runs it, and draws it from the host's own render. The Pages tab
// and the page editor each have one:
//
//   private copyKind = new CopyToKindDialogs(this, () => ({ store, library, devices, ... }));
//   this.copyKind.openPage(entry);              // "Copy to my watch"
//   this.copyKind.openTiles(page, "iphone", ids); // a tile's "Copy to watch"
//   render: ${this.copyKind.render()}  styles: copyToKindStyles, newItemDialogStyles, libraryTicksStyles

import { type ReactiveController, type ReactiveControllerHost, type TemplateResult, css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import type { DeviceKind } from "../library/client.js";
import { type Library, type LibraryItem, libraryItem, pageKindOf, sameId } from "../library/model.js";
import type { LibraryStore } from "../library/store.js";
import { deviceCheckChips, renderTickChip } from "../library/ticks.js";
import { kindIcon, withArticle } from "../page-kind.js";
import { uiIcon } from "../ui-icons.js";
import {
  type CopyKindDone, type CopyPageForm, type OtherKindOptions, type TileTarget, copiedTilesText, copyKindDevices, copyPageRefusal, copyTilesToKind, kindHasPage,
  copyTargets, joinedName, leftOutLines, nameJoined, newCopyPageForm, pageForOtherKind, pickedTiles, runCopyPage, setCopyBeside, tickCopyPageForm, tileTargets, tilesWord,
} from "./copy-to-kind.js";
import { type LinkDevice, kindWord } from "./devices.js";
import type { WatchPage } from "./model.js";
import { MOST_JOINED, joinChoices, joinedPadPage } from "./pad-join.js";
import { copyOffLines } from "./ready-pages.js";
import type { WatchPagesNote } from "./save-note.js";

/** What the dialogs read from their host, at each drawing. */
export interface CopyToKindInput {
  store: LibraryStore | undefined;
  library: Library | undefined;
  devices: readonly LinkDevice[];
  admin: boolean;
  /** Whether a device waits for its iPhone's move, and cannot take a page. */
  locked?: (ownerId: string) => boolean;
  colorOf?: (ownerId: string) => string | undefined;
  /** A tile's name (`tileLabel` with the home's states). */
  nameOf?: OtherKindOptions["nameOf"];
  /** A page drawn on a device of `kind`, `width` CSS pixels wide. */
  picture?: (page: WatchPage, kind: DeviceKind, width: number) => TemplateResult;
  /** Open a page in the editor, by the library's id. */
  onOpen: (itemId: string) => void;
}

/** Tiles on their way to a page of the other kind. */
interface CopyTilesForm {
  what: "tiles";
  page: WatchPage;
  tileIds: readonly string[];
  /** The kind they go to. */
  kind: DeviceKind;
  busy: boolean;
  note?: WatchPagesNote;
  done?: CopyKindDone;
}

/** How wide an iPad page is drawn, as an iPhone's of the same height is. */
const PAD_PICTURE = 210;

export const COPY_TO_KIND_DIALOG = "dialog.lib-copy-kind";

export const offLine = (line: string) => html`<p class="lt-line warn" role="status">${line}</p>`;

/** What the devices of the pages the tiles can go to do not draw of them. */
export function tilesOffLines(page: WatchPage, tileIds: readonly string[], library: Library | undefined, targets: readonly TileTarget[], devices: readonly LinkDevice[]): string[] {
  const owners = targets.flatMap((t) => (t.off ? [] : library?.pages.find((p) => sameId(p.id, t.itemId))?.owners ?? []));
  return copyOffLines({ ...page, items: pickedTiles(page, tileIds) }, devices.filter((d) => owners.some((o) => sameId(o, d.ownerId))));
}

export class CopyToKindDialogs implements ReactiveController {
  private form: CopyPageForm | CopyTilesForm | undefined;
  /** The page that is copied. */
  private from: LibraryItem | undefined;
  /** The page's copy as the dialog draws it, made when it opens and when what
   * stands beside it changes. */
  private seen: { page: WatchPage; leftOut: string[] } | undefined;

  constructor(private readonly host: ReactiveControllerHost & { renderRoot?: unknown }, private readonly input: () => CopyToKindInput) {
    host.addController(this);
  }

  /** The dialog shows itself once it is in the tree. */
  hostUpdated(): void {
    if (this.form === undefined) return;
    const root = this.host.renderRoot as { querySelector?: (s: string) => Element | null } | undefined;
    const dialog = root?.querySelector?.(COPY_TO_KIND_DIALOG) as HTMLDialogElement | null | undefined;
    if (dialog && !dialog.open && typeof dialog.showModal === "function") dialog.showModal();
  }

  hostDisconnected(): void {
    this.form = undefined;
  }

  get open(): boolean {
    return this.form !== undefined;
  }

  /** Copy a page of the library for another kind of device: `kind`, or the
   * only one there is. */
  openPage(entry: LibraryItem, kind = copyTargets(pageKindOf(entry, this.input().devices), this.input().devices)[0]): void {
    if (kind === undefined) return;
    const input = this.input();
    this.form = newCopyPageForm(entry, kind, copyKindDevices(kind, input.devices, input.locked));
    this.from = entry;
    this.look(this.form, input);
    this.host.requestUpdate();
  }

  /** Make the picture of what the form would make. */
  private look(form: CopyPageForm, input: CopyToKindInput): void {
    const page = this.from?.item as WatchPage | undefined;
    if (page === undefined) return;
    const beside = (form.beside ?? []).flatMap((id): WatchPage[] => {
      const item = input.library === undefined ? undefined : libraryItem(input.library, "pages", id)?.item;
      return item === undefined ? [] : [item as WatchPage];
    });
    const options = this.options(input, form.kind);
    const made = beside.length === 0 ? pageForOtherKind(page, form.kind, options) : joinedPadPage([page, ...beside], { ...options, name: form.joinName ?? this.prefilledName(form, input) });
    this.seen = { page: made.page, leftOut: leftOutLines(made.leftOut, form.kind, input.devices) };
  }

  /** The name of a page made of several until one is typed. */
  private prefilledName(form: CopyPageForm, input: CopyToKindInput): string {
    const others = (form.beside ?? []).map((id) => (input.library === undefined ? undefined : libraryItem(input.library, "pages", id)?.name) ?? "");
    return joinedName([form.name, ...others]);
  }

  private setBeside(form: CopyPageForm, beside: readonly string[] | undefined): void {
    const next = setCopyBeside(form, beside);
    this.look(next, this.input());
    this.set(next);
  }

  /** Copy tiles of `page`, a page for `from`, to a page of another kind. */
  openTiles(page: WatchPage, from: DeviceKind, tileIds: readonly string[], kind = copyTargets(from, this.input().devices)[0]): void {
    if (tileIds.length === 0 || kind === undefined) return;
    this.form = { what: "tiles", page, tileIds: [...tileIds], kind, busy: false };
    this.seen = undefined;
    this.host.requestUpdate();
  }

  close(): void {
    if (this.form === undefined || this.form.busy) return;
    this.form = undefined;
    this.seen = undefined;
    this.host.requestUpdate();
  }

  render(): TemplateResult | typeof nothing {
    const form = this.form;
    if (form === undefined) return nothing;
    const input = this.input();
    const title = form.what === "page"
      ? `Copy ${form.name} to ${withArticle(kindWord(form.kind, input.devices))}`
      : `Copy ${this.tilesName(form, input)} to which ${kindWord(form.kind, input.devices)} page?`;
    return html`<dialog class="new-dialog lib-new lib-copy-kind" aria-label=${title} @close=${() => this.shut()}
      @cancel=${(e: Event) => { e.preventDefault(); this.close(); }}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${title}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${form.busy} @click=${() => this.close()}>${uiIcon("close")}</button></div>
        ${form.done !== undefined ? this.renderDone(form.done, input) : form.what === "page" ? this.renderPage(form, input) : this.renderTiles(form, input)}
      </div>
    </dialog>`;
  }

  // ── a page ─────────────────────────────────────────────────────────────

  private renderPage(form: CopyPageForm, input: CopyToKindInput): TemplateResult {
    const on = copyKindDevices(form.kind, input.devices, input.locked);
    const word = kindWord(form.kind, input.devices);
    const refusal = copyPageRefusal(form, on, input.admin);
    const watch = form.kind === "watch";
    const pad = form.kind === "ipad";
    // An iPhone is the bigger screen for a watch's page and the smaller one for an iPad's.
    const fromPad = input.library?.pages.some((p) => sameId(p.id, form.itemId) && p.deviceKind === "ipad") === true;
    const picture = this.seen === undefined ? undefined : input.picture?.(this.seen.page, form.kind, watch ? 132 : pad ? PAD_PICTURE : 112);
    return html`<div class="new-body ck-page ${pad ? "pad" : ""}">
        ${picture === undefined ? nothing : html`<div class="ck-pic ${watch ? "watch" : ""}">${picture}</div>`}
        <div class="ck-words">
          ${pad ? this.renderBeside(form, input) : nothing}
          ${form.beside === undefined
            ? html`<p>You get a new ${word} page with the same tiles, arranged for the ${watch ? "small" : fromPad ? "smaller" : "bigger"} screen.</p>
              <p>After that they are two pages. A change to one never touches the other.</p>`
            : html`<p>You get a new ${word} page with ${form.beside.length > 1 ? "the three pages" : "both pages"} side by side, each under its name.</p>
              <label class="ck-name"><span>Name</span><input type="text" .value=${live(form.joinName ?? this.prefilledName(form, input))} maxlength="80" ?disabled=${form.busy}
                @input=${(e: Event) => this.set(nameJoined(form, (e.target as HTMLInputElement).value))} /></label>
              <p>After that it is a page of its own. A change to it never touches the others.</p>`}
          ${(this.seen?.leftOut ?? []).map((line) => html`<p class="ck-left">${line}</p>`)}
          ${on.length === 0
            ? html`<p class="ck-left">Your home has no ${word} that can take it yet. The copy waits in your pages.</p>`
            : html`<div class="ck-devs" role="group" aria-label="Show it on">${deviceCheckChips(on.map((d) => ({
              ownerId: d.ownerId, name: d.name, kind: d.kind, color: input.colorOf?.(d.ownerId),
              on: form.owners.some((o) => sameId(o, d.ownerId)), title: `Show the copy on ${d.name}`, busy: form.busy,
            }))).map((chip) => renderTickChip(chip, (ownerId, tick) => this.set(tickCopyPageForm(form, on, ownerId, tick))))}</div>`}
          ${this.pageOff(form, input).map(offLine)}
          ${form.note === undefined ? nothing : html`<p class="lt-line ${form.note.kind}" role="alert">${form.note.text}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <span class="new-count">${refusal ?? nothing}</span>
        <button type="button" class="lib-new-btn" ?disabled=${form.busy} @click=${() => this.close()}>Cancel</button>
        <button type="button" class="lib-new-btn primary ck-make" ?disabled=${form.busy || refusal !== undefined || input.store === undefined}
          title=${refusal ?? "Make the copy"} @click=${() => void this.makePage(form)}>${form.busy ? "Copying…" : "Make the copy"}</button>
      </div>`;
  }

  /** For an iPad: the page over the whole screen, or beside one or two more. */
  private renderBeside(form: CopyPageForm, input: CopyToKindInput): TemplateResult | typeof nothing {
    const choices = input.library === undefined ? [] : joinChoices(input.library, form.itemId, input.devices);
    if (choices.length === 0) return nothing;
    const beside = form.beside;
    const way = (on: boolean, title: string, to: readonly string[] | undefined) => html`<button type="button" role="radio" class=${on ? "on" : ""}
      aria-checked=${on ? "true" : "false"} ?disabled=${form.busy} @click=${() => { if (!on) this.setBeside(form, to); }}>${title}</button>`;
    const full = (beside?.length ?? 0) >= MOST_JOINED - 1;
    const chips = deviceCheckChips(choices.map((p) => {
      const on = beside?.some((id) => sameId(id, p.id)) === true;
      return {
        ownerId: p.id, name: p.name, kind: "iphone", color: undefined, on, busy: form.busy, title: on ? `Take ${p.name} away` : `Put ${p.name} beside it`,
        ...(full && !on ? { stuck: "Three pages fill the screen." } : {}),
      };
    }));
    return html`<div class="ck-ways" role="radiogroup" aria-label="How it fills the iPad">
        ${way(beside === undefined, "Fill the screen", undefined)}${way(beside !== undefined, "Beside other pages", [])}</div>
      ${beside === undefined ? nothing : html`<div class="ck-devs ck-beside" role="group" aria-label="Beside it">${chips.map((chip) =>
        renderTickChip(chip, (id, tick) => this.setBeside(form, tick ? [...beside, id] : beside.filter((b) => !sameId(b, id)))))}</div>`}`;
  }

  /** What the devices ticked do not draw of the copy. */
  private pageOff(form: CopyPageForm, input: CopyToKindInput): string[] {
    return this.seen === undefined ? [] : copyOffLines(this.seen.page, input.devices.filter((d) => form.owners.some((o) => sameId(o, d.ownerId))));
  }

  private async makePage(form: CopyPageForm): Promise<void> {
    const input = this.input();
    if (input.store === undefined || form.busy) return;
    const busy: CopyPageForm = { ...form, busy: true };
    this.set(busy);
    const after = await runCopyPage(input.store, form, input.devices, input.admin, this.prefilledName(form, input));
    const off = this.pageOff(form, input);
    if (this.form === busy) this.set(after.done === undefined ? after : { ...after, done: { ...after.done, leftOut: [...after.done.leftOut, ...off] } });
  }

  // ── tiles ──────────────────────────────────────────────────────────────

  private renderTiles(form: CopyTilesForm, input: CopyToKindInput): TemplateResult {
    const word = kindWord(form.kind, input.devices);
    const tiles = pickedTiles(form.page, form.tileIds);
    const { leftOut } = pageForOtherKind({ ...form.page, id: "", items: tiles }, form.kind, this.options(input, form.kind));
    const none = leftOut.length === tiles.length;
    const targets = input.library === undefined || none ? [] : tileTargets(input.library, form.kind, tiles, input.devices);
    return html`<div class="new-body">
        ${leftOutLines(leftOut, form.kind, input.devices).map((line) => html`<p class="ck-left">${line}</p>`)}
        ${none ? nothing : targets.length === 0
          ? html`<p class="ck-left">Your home has no ${word} page these can go on yet. Make one with New page, or copy the whole page.</p>`
          : html`<div class="ck-list">${targets.map((t) => html`<button type="button" class="ck-to" ?disabled=${t.off || form.busy} @click=${() => void this.makeTiles(form, t.itemId)}>
              ${uiIcon(kindIcon(form.kind))}<span>${t.name}</span><small>${t.where}</small></button>`)}</div>
            ${tilesOffLines(form.page, form.tileIds, input.library, targets, input.devices).map(offLine)}`}
        ${form.note === undefined ? nothing : html`<p class="lt-line ${form.note.kind}" role="alert">${form.note.text}</p>`}
      </div>`;
  }

  private async makeTiles(form: CopyTilesForm, itemId: string): Promise<void> {
    const input = this.input();
    if (input.store === undefined || form.busy) return;
    const { note: _note, ...rest } = form;
    const busy: CopyTilesForm = { ...rest, busy: true };
    this.set(busy);
    const made = await copyTilesToKind(input.store, form.page, form.tileIds, itemId, form.kind, this.options(input, form.kind));
    if (this.form !== busy) return;
    this.set(!made.ok
      ? { ...rest, note: { kind: "err", text: `Not copied. ${made.text}` } }
      : { ...rest, done: { itemId, said: copiedTilesText(made, this.tilesName(form, input)), leftOut: leftOutLines(made.leftOut, form.kind, input.devices) } });
  }

  // ── both ───────────────────────────────────────────────────────────────

  private renderDone(done: CopyKindDone, input: CopyToKindInput): TemplateResult {
    return html`<div class="new-body ck-done" role="status">
        <p>${done.said}</p>
        ${done.leftOut.map((line) => html`<p class="ck-left">${line}</p>`)}
      </div>
      <div class="new-foot">
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn" @click=${() => this.close()}>Done</button>
        <button type="button" class="lib-new-btn primary ck-open" @click=${() => { this.close(); input.onOpen(done.itemId); }}>Open it</button>
      </div>`;
  }

  private tilesName(form: CopyTilesForm, input: CopyToKindInput): string {
    return tilesWord(pickedTiles(form.page, form.tileIds), this.options(input, form.kind));
  }

  private options(input: CopyToKindInput, kind: DeviceKind): OtherKindOptions {
    return {
      ...(input.library === undefined ? {} : { hasPage: kindHasPage(input.library, kind) }),
      ...(input.nameOf === undefined ? {} : { nameOf: input.nameOf }),
    };
  }

  private set(form: CopyPageForm | CopyTilesForm): void {
    this.form = form;
    this.host.requestUpdate();
  }

  /** The browser shut the dialog itself. */
  private shut(): void {
    if (this.form === undefined) return;
    this.form = undefined;
    this.seen = undefined;
    this.host.requestUpdate();
  }
}

/** On top of the New dialog's look (`newItemDialogStyles`) and the chips'
 * (`libraryTicksStyles`). */
export const copyToKindStyles = css`
  dialog.lib-new.lib-copy-kind { width: min(520px, calc(100vw - 32px)); }
  .lib-copy-kind .lib-new-form { width: 100%; }
  .lib-copy-kind p { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-copy-kind p.ck-left { color: var(--wa-muted); font-size: 12.5px; }
  .lib-new .new-body.ck-page { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 18px; }
  /* An iPad's picture is as wide as the dialog, so the words are under it. */
  .lib-new .new-body.ck-page.pad { grid-template-columns: minmax(0, 1fr); }
  .ck-page.pad .ck-pic { justify-content: center; }
  .ck-ways { display: flex; gap: 2px; padding: 3px; border-radius: 11px; background: var(--wa-field); box-shadow: inset 0 0 0 1px var(--wa-line-strong); }
  .ck-ways button {
    flex: 1; min-height: 32px; padding: 4px 12px; border: 0; border-radius: 8px; background: transparent; color: var(--wa-muted);
    font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  }
  .ck-ways button:hover:not(:disabled) { color: var(--wa-ink); }
  .ck-ways button.on { background: var(--wa-card); color: var(--wa-ink); font-weight: 600; box-shadow: 0 1px 3px rgb(0 0 0 / .22), inset 0 0 0 1px var(--wa-line); }
  .ck-ways button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-ways button:disabled { cursor: default; }
  .ck-name { display: flex; align-items: center; gap: 10px; font-size: 13.5px; font-weight: 600; }
  .ck-name input {
    flex: 1; min-width: 0; min-height: 36px; box-sizing: border-box; padding: 6px 11px; border: 1px solid var(--wa-line-strong); border-radius: 9px;
    background: var(--wa-field); color: var(--wa-ink); font: inherit; font-weight: 500;
  }
  .ck-name input:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-beside { max-height: 132px; overflow-y: auto; padding: 1px; }
  .ck-words { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
  .ck-devs { display: flex; flex-wrap: wrap; gap: 8px; }
  /* A watch is drawn in its case, an iPhone's page as the screen it is. */
  .ck-pic { display: flex; }
  .ck-pic.watch { padding: 7px; border-radius: 34px; background: #000; box-shadow: 0 0 0 3px var(--wa-line-strong); overflow: hidden; }
  .ck-list { display: flex; flex-direction: column; gap: 6px; }
  .ck-to {
    display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 12px; text-align: left;
    border: 1px solid var(--wa-line); border-radius: 10px; background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink);
    font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer;
  }
  .ck-to svg { flex: none; width: 16px; height: 16px; color: var(--wa-muted); }
  .ck-to span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ck-to small { flex: none; font-size: 12px; font-weight: 500; color: var(--wa-muted); }
  .ck-to:hover:not(:disabled) { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .ck-to:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ck-to:disabled { opacity: .5; cursor: default; }
  @media (max-width: 480px) {
    .lib-new .new-body.ck-page { grid-template-columns: minmax(0, 1fr); justify-items: center; }
    .ck-words { width: 100%; }
  }
`;
