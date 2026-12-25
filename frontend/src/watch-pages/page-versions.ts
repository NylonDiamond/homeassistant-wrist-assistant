// Earlier versions of a page. Home Assistant keeps how a page was before each
// time somebody changed it (`page_versions.py`), so a change can be taken back
// after the editor closed. The page editor's ··· menu and a card's in the
// Pages tab open the same dialog: a card for each version, its picture, when
// it was changed into another and where. One pressed shows large, with Use
// this version, and the toast after that has Undo.
//
// `PageVersionsDialog` is one object a host holds, as `CopyToKindDialogs` is.
// What waits to be saved goes first, so what is on screen is one of the
// versions to come back to, and after going back every editor of the page
// holds the page of the reply, with undo steps of its own.
// Plan: app repo docs/page_editor_plan_2026-12.md, section 10.

import { type ReactiveController, type ReactiveControllerHost, type TemplateResult, css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { HassLike } from "../ha-api.js";
import { offerUndo, sayDone } from "../delete-later.js";
import { type DeviceKind, type LibraryPageVersion, type LibraryRestoreReply, fetchPageVersion, fetchPageVersions, libraryErrorText } from "../library/client.js";
import { libraryDraftKey } from "../library/item-mode.js";
import { type LibraryStore, notUndoneText } from "../library/store.js";
import { uiIcon } from "../ui-icons.js";
import { flushPageEdits } from "./editor-save.js";
import { keptWatchPagesDraft, replaceWatchPagesDraft } from "./kept.js";
import { type WatchPage, type WatchPagesDocument, pagesAsKind } from "./model.js";

export const PAGE_VERSIONS_WORDS = {
  title: "Earlier versions",
  hint: "How this page was before each time it was changed",
  none: "No earlier versions yet. They appear here after you change the page.",
  use: "Use this version",
  back: "The page is back to how it was.",
  unsaved: "Your last change is not saved yet. Try again when it is.",
  gone: "This version is not kept any more.",
} as const;

/** What a version came before: "Before today, 4:10 PM". */
export function versionBeforeText(until: number, now: number = Date.now(), locale?: string): string {
  const at = new Date(until * 1000);
  const dayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  // Rounded, since a day the clocks change has 23 or 25 hours.
  const days = Math.round((dayOf(new Date(now)) - dayOf(at)) / 86_400_000);
  const thisYear = at.getFullYear() === new Date(now).getFullYear();
  const day = days === 0 ? "today" : days === 1 ? "yesterday"
    : at.toLocaleDateString(locale, { month: "short", day: "numeric", ...(thisYear ? {} : { year: "numeric" }) });
  // The time stays together where a card is narrow.
  return `Before ${day}, ${at.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "\u00a0")}`;
}

/** Where it was changed: a device by its name, or the panel. */
export function versionByText(by: string | null): string {
  return by === null || by === "" ? "Changed in Home Assistant" : `Changed on ${by}`;
}

/** What the dialog reads from its host, at each drawing. */
export interface PageVersionsInput {
  hass: HassLike | undefined;
  store: LibraryStore | undefined;
  /** A page drawn on a device of `kind`, cut at `maxHeight` CSS pixels. */
  picture: (page: WatchPage, kind: DeviceKind, width: number, maxHeight: number) => TemplateResult;
  /** The page went back: an editor that shows it takes the reply's. */
  wentBack?: (itemId: string, document: WatchPagesDocument, revision: number) => void;
}

/** The page whose versions are shown. */
export interface VersionedPage {
  id: string;
  name: string;
  kind: DeviceKind;
}

interface Open {
  page: VersionedPage;
  /** Undefined until Home Assistant said which. */
  versions?: readonly LibraryPageVersion[];
  /** Each version's page once it is in, null for one that is gone. */
  pages: ReadonlyMap<string, WatchPage | null>;
  /** The version shown large. */
  large?: string;
  busy: boolean;
  problem?: string;
}

export const PAGE_VERSIONS_DIALOG = "dialog.lib-versions";

/** A card's picture, and the large one: width and the tallest, in CSS px. */
const CARD: Record<DeviceKind, readonly [number, number]> = { watch: [112, 136], iphone: [84, 176], ipad: [172, 124] };
const LARGE: Record<DeviceKind, readonly [number, number]> = { watch: [220, 268], iphone: [188, 380], ipad: [440, 310] };
/** How many cards stand in while the list is read. */
const WAITING = 3;

export class PageVersionsDialog implements ReactiveController {
  private at: Open | undefined;
  /** What gets the focus after the next draw. */
  private focusNext: string | undefined;

  constructor(private readonly host: ReactiveControllerHost & { renderRoot?: unknown }, private readonly input: () => PageVersionsInput) {
    host.addController(this);
  }

  hostUpdated(): void {
    if (this.at === undefined) return;
    const root = this.host.renderRoot as { querySelector?: (s: string) => Element | null } | undefined;
    const dialog = root?.querySelector?.(PAGE_VERSIONS_DIALOG) as HTMLDialogElement | null | undefined;
    if (dialog && !dialog.open && typeof dialog.showModal === "function") dialog.showModal();
    if (this.focusNext === undefined) return;
    dialog?.querySelector<HTMLElement>(this.focusNext)?.focus();
    this.focusNext = undefined;
  }

  hostDisconnected(): void {
    this.at = undefined;
  }

  get open(): boolean {
    return this.at !== undefined;
  }

  /** Show a page's versions. What waits to be saved goes first. */
  async openPage(page: VersionedPage): Promise<void> {
    const mine: Open = { page, pages: new Map(), busy: false };
    this.set(mine);
    if (!(await saved(page.id))) return this.fail(mine, PAGE_VERSIONS_WORDS.unsaved);
    const { hass } = this.input();
    if (hass === undefined) return;
    try {
      const { versions } = await fetchPageVersions(hass, page.id);
      if (this.at?.page !== page) return;
      this.set({ ...this.at, versions });
      // The pictures one by one as they come: each version is a whole page.
      await Promise.all(versions.map((v) => this.read(hass, page, v.id)));
    } catch (err) {
      this.fail(mine, libraryErrorText(err));
    }
  }

  private async read(hass: HassLike, page: VersionedPage, versionId: string): Promise<void> {
    let held: WatchPage | null = null;
    try {
      const reply = await fetchPageVersion(hass, page.id, versionId);
      held = (documentOf(reply.page as WatchPage, page.kind).pages as WatchPage[])[0] ?? null;
    } catch {
      // Gone since the list was read, or no answer: its card says so.
    }
    if (this.at?.page === page) this.set({ ...this.at, pages: new Map(this.at.pages).set(versionId, held) });
  }

  private fail(mine: Open, problem: string): void {
    if (this.at?.page === mine.page) this.set({ ...this.at, busy: false, problem });
  }

  close(): void {
    if (this.at === undefined || this.at.busy) return;
    this.at = undefined;
    this.host.requestUpdate();
  }

  private show(large: string | undefined): void {
    const at = this.at;
    if (at === undefined || at.busy) return;
    this.focusNext = large !== undefined ? ".pv-use" : at.large === undefined ? undefined : `[data-version="${at.large}"]`;
    const { large: _was, problem: _problem, ...rest } = at;
    this.set(large === undefined ? rest : { ...rest, large });
  }

  private async use(): Promise<void> {
    const at = this.at;
    const { store } = this.input();
    if (at === undefined || at.busy || at.large === undefined || store === undefined) return;
    const { problem: _problem, ...rest } = at;
    this.set({ ...rest, busy: true });
    const { page, large } = at;
    const made = await this.goBack(store, page, large);
    if (typeof made === "string") return this.fail(at, made);
    this.at = undefined;
    this.host.requestUpdate();
    const { undo } = made;
    if (undo === null) return sayDone(PAGE_VERSIONS_WORDS.back);
    offerUndo({
      text: PAGE_VERSIONS_WORDS.back,
      undo: async () => {
        if (!(await saved(page.id))) return notUndoneText(PAGE_VERSIONS_WORDS.unsaved);
        const back = await this.goBack(store, page, undo);
        return typeof back === "string" ? notUndoneText(back) : undefined;
      },
    });
  }

  /** The page made what it was in a version, here too. Its answer, or why not. */
  private async goBack(store: LibraryStore, page: VersionedPage, versionId: string): Promise<LibraryRestoreReply | string> {
    const key = libraryDraftKey({ kind: "pages", id: page.id });
    const asked = keptWatchPagesDraft(key)?.base;
    const made = await store.restorePage(page.id, versionId);
    if (!made.ok) return made.code === "not_found" ? PAGE_VERSIONS_WORDS.gone : made.text;
    const document = documentOf(made.reply.page as WatchPage, page.kind);
    const edits = replaceWatchPagesDraft(key, document, made.reply.revision, asked);
    this.input().wentBack?.(page.id, document, made.reply.revision);
    // What the person changed while it was on its way: Undo has no dialog up.
    if (edits !== undefined) keptWatchPagesDraft(key)?.apply(edits);
    this.host.requestUpdate();
    return made.reply;
  }

  // ── drawing ────────────────────────────────────────────────────────────

  render(): TemplateResult | typeof nothing {
    const at = this.at;
    if (at === undefined) return nothing;
    const { title } = PAGE_VERSIONS_WORDS;
    const large = at.versions?.find((v) => v.id === at.large);
    return html`<dialog class="new-dialog lib-new lib-versions" aria-label=${`${title} of ${at.page.name}`} @close=${() => this.shut()}
      @cancel=${(e: Event) => { e.preventDefault(); if (large === undefined) this.close(); else this.show(undefined); }}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${title}</h2><span class="pv-name">${at.page.name}</span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${at.busy} @click=${() => this.close()}>${uiIcon("close")}</button></div>
        ${large === undefined ? this.renderList(at) : this.renderLarge(at, large)}
      </div>
    </dialog>`;
  }

  private renderList(at: Open): TemplateResult {
    const { versions } = at;
    const size = cardSize(at.page.kind);
    if (at.problem !== undefined && versions === undefined) return html`<div class="new-body pv-body pv-empty"><p role="alert">${at.problem}</p></div>`;
    if (versions?.length === 0) return html`<div class="new-body pv-body pv-empty"><span class="pv-none" aria-hidden="true">${uiIcon("undo")}</span><p>${PAGE_VERSIONS_WORDS.none}</p></div>`;
    return html`<div class="new-body pv-body" aria-busy=${versions === undefined ? "true" : "false"}>
      <p class="pv-hint">${PAGE_VERSIONS_WORDS.hint}. Pick one to see it large.</p>
      <div class="pv-grid" style=${size}>${versions === undefined
        ? Array.from({ length: WAITING }, () => html`<div class="pv-card waiting" aria-hidden="true"><span class="pv-pic"></span><span class="pv-when"></span><span class="pv-by"></span></div>`)
        : repeat(versions, (v) => v.id, (v) => {
          const page = at.pages.get(v.id);
          return html`<button type="button" class="pv-card" data-version=${v.id} ?disabled=${page === null} title=${page === null ? PAGE_VERSIONS_WORDS.gone : nothing} @click=${() => this.show(v.id)}>
            <span class="pv-pic ${page === undefined ? "waiting" : ""}" aria-hidden="true">${page === undefined ? nothing : page === null ? uiIcon("close") : this.picture(at, page, CARD)}</span>
            <span class="pv-when">${versionBeforeText(v.until)}</span><span class="pv-by">${versionByText(v.by)}</span>
          </button>`;
        })}</div>
    </div>`;
  }

  private renderLarge(at: Open, version: LibraryPageVersion): TemplateResult {
    const page = at.pages.get(version.id);
    return html`<div class="new-body pv-body pv-one">
        <span class="pv-large">${page === undefined || page === null ? nothing : this.picture(at, page, LARGE)}</span>
        <div class="pv-words">
          <h3>${versionBeforeText(version.until)}</h3>
          <p>${versionByText(version.by)}</p>
          <p class="pv-hint">The page as it is now is kept as an earlier version too, so you can always come back to it.</p>
          ${at.problem === undefined ? nothing : html`<p class="lt-line err" role="alert">${at.problem}</p>`}
        </div>
      </div>
      <div class="new-foot">
        <button type="button" class="lib-new-btn pv-all" ?disabled=${at.busy} @click=${() => this.show(undefined)}>${uiIcon("left")}<span>All versions</span></button>
        <span class="new-count"></span>
        <button type="button" class="lib-new-btn primary pv-use" ?disabled=${at.busy || !page} @click=${() => void this.use()}>${at.busy ? "Putting it back…" : PAGE_VERSIONS_WORDS.use}</button>
      </div>`;
  }

  private picture(at: Open, page: WatchPage, size: typeof CARD): TemplateResult {
    const { kind } = at.page;
    const picture = this.input().picture(page, kind, ...size[kind]);
    return html`<span class="pv-screen ${kind}">${picture}</span>`;
  }

  private set(at: Open): void {
    this.at = at;
    this.host.requestUpdate();
  }

  /** The browser shut the dialog itself. */
  private shut(): void {
    if (this.at === undefined) return;
    this.at = undefined;
    this.host.requestUpdate();
  }
}

function cardSize(kind: DeviceKind): string {
  return `--pv-h:${CARD[kind][1]}px`;
}

function documentOf(page: WatchPage, kind: DeviceKind): WatchPagesDocument {
  return pagesAsKind({ schemaVersion: 1, pages: [page] }, kind);
}

/** Send what an editor of the page has not sent. Whether all of it landed. */
async function saved(itemId: string): Promise<boolean> {
  const dirty = () => keptWatchPagesDraft(libraryDraftKey({ kind: "pages", id: itemId }))?.dirty === true;
  if (dirty()) await flushPageEdits();
  return !dirty();
}

/** On top of the New dialog's look (`newItemDialogStyles`). */
export const pageVersionsStyles = css`
  dialog.lib-new.lib-versions { width: min(660px, calc(100vw - 32px)); }
  .lib-versions .lib-new-form { height: min(560px, calc(100dvh - 34px)); }
  .lib-versions p, .lib-versions h3 { margin: 0; font-size: 13.5px; font-weight: 400; line-height: 1.45; }
  .lib-versions .new-head h2 { flex: none; }
  .pv-name { flex: 1; min-width: 0; font-size: 12px; color: var(--wa-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lib-versions .pv-hint { font-size: 12.5px; color: var(--wa-muted); }
  .lib-new .new-body.pv-empty { align-items: center; justify-content: center; gap: 12px; text-align: center; color: var(--wa-muted); }
  .pv-none { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--wa-hover); }
  .pv-none svg { width: 20px; height: 20px; }
  .pv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(182px, 100%), 1fr)); gap: 10px; }
  .pv-card {
    display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; box-sizing: border-box; padding: 14px 10px 12px;
    border: 1px solid var(--wa-line); border-radius: 14px; background: var(--wa-raised, var(--wa-card)); color: var(--wa-ink);
    font: inherit; text-align: center; cursor: pointer; transition: border-color .12s ease-out, background-color .12s ease-out;
  }
  .pv-card:hover:not(:disabled, .waiting) { border-color: var(--wa-line-strong); background: var(--wa-hover); }
  .pv-card:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pv-card:disabled { cursor: default; color: var(--wa-muted); }
  .pv-card.waiting { cursor: default; }
  .pv-pic { display: flex; align-items: center; justify-content: center; height: calc(var(--pv-h) + 10px); margin-bottom: 8px; color: var(--wa-muted); }
  .pv-pic > svg { width: 18px; height: 18px; }
  .pv-pic.waiting, .waiting > .pv-pic { width: 104px; border-radius: 22px; background: var(--wa-hover); }
  .pv-when { font-size: 13px; font-weight: 600; line-height: 1.35; }
  .pv-by { max-width: 100%; font-size: 12px; line-height: 1.35; color: var(--wa-muted); overflow-wrap: anywhere; }
  .waiting > .pv-when, .waiting > .pv-by { height: 1.35em; }
  /* A watch is drawn in its case, an iPhone's page as the screen it is. */
  .pv-screen { display: flex; }
  .pv-screen.watch { padding: 5px; border-radius: 28px; background: #000; box-shadow: 0 0 0 2px var(--wa-line-strong); overflow: hidden; }
  .pv-screen.watch .lr-pic { border: 0; box-shadow: none; }
  .pv-large .pv-screen.watch { padding: 9px; border-radius: 52px; box-shadow: 0 0 0 3px var(--wa-line-strong); }
  .lib-new .new-body.pv-one { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 26px; padding: 18px 26px; }
  .pv-words { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .lib-versions .pv-words h3 { font-size: 17px; font-weight: 600; line-height: 1.3; letter-spacing: normal; text-transform: none; color: var(--wa-ink); }
  .lib-versions .pv-words .pv-hint { margin-top: 6px; }
  .pv-all svg { width: 13px; height: 13px; }
  @media (max-width: 560px) {
    .lib-versions .lib-new-form { height: calc(100dvh - 34px); }
    .pv-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .lib-new .new-body.pv-one { grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 16px; padding: 16px; }
    .pv-words { text-align: center; }
  }
`;
