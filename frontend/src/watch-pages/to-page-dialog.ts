// Which page: the dialog of Copy to page and Move to page (`to-page.ts`), and
// the menu that holds them with Copy to the other kind of device. The dialog
// has the look of `copy-to-kind-dialog.ts`. It closes when the tiles are
// there; the stage's line says the rest.

import { type ReactiveController, type ReactiveControllerHost, type TemplateResult, css, html, nothing } from "lit";
import type { DeviceKind } from "../library/client.js";
import type { Library } from "../library/model.js";
import type { LibraryStore } from "../library/store.js";
import { kindIcon } from "../page-kind.js";
import { uiIcon } from "../ui-icons.js";
import { pickedTiles } from "./copy-to-kind.js";
import { offLine, tilesOffLines } from "./copy-to-kind-dialog.js";
import { type LinkDevice, kindWord } from "./devices.js";
import type { WatchPage } from "./model.js";
import { type TilesGone, type ToPageAct, type ToPageOptions, TilesTrip, toPageHint, toPageSaid, toPageTargets, toPageTitle } from "./to-page.js";

/** What the dialog reads from its host, at each drawing. */
export interface ToPageInput extends ToPageOptions {
  store: LibraryStore | undefined;
  library: Library | undefined;
  devices: readonly LinkDevice[];
  /** An administrator may change every page; anybody else's are asked for. */
  admin: boolean;
  /** This page's id in the library. */
  hereId: string;
  /** Send what another page's editor has not sent yet. */
  flush: () => Promise<unknown> | undefined;
  /** The tiles are there. */
  done: (act: ToPageAct, trip: TilesTrip, gone: TilesGone) => void;
}

interface Form {
  act: ToPageAct;
  page: WatchPage;
  tileIds: readonly string[];
  kind: DeviceKind;
  /** The pages this person may not change; undefined until that is known. */
  notMine: ReadonlySet<string> | undefined;
  /** The page they are on their way to. */
  busy?: string;
  problem?: string;
}

export const TO_PAGE_DIALOG = "dialog.lib-to-page";

export class ToPageDialog implements ReactiveController {
  private form: Form | undefined;

  constructor(private readonly host: ReactiveControllerHost & { renderRoot?: unknown }, private readonly input: () => ToPageInput) {
    host.addController(this);
  }

  hostUpdated(): void {
    if (this.form === undefined) return;
    const root = this.host.renderRoot as { querySelector?: (s: string) => Element | null } | undefined;
    const dialog = root?.querySelector?.(TO_PAGE_DIALOG) as HTMLDialogElement | null | undefined;
    if (dialog && !dialog.open && typeof dialog.showModal === "function") dialog.showModal();
  }

  /** The editor is on the screen. */
  private isHere = true;
  /** The last trip when no answer came to it, and what it was. */
  private unsure: { trip: TilesTrip; itemId: string; act: ToPageAct; page: WatchPage; tileIds: readonly string[] } | undefined;

  hostConnected(): void {
    this.isHere = true;
  }

  hostDisconnected(): void {
    this.isHere = false;
    this.form = undefined;
  }

  get open(): boolean {
    return this.form !== undefined;
  }

  async openTiles(act: ToPageAct, page: WatchPage, kind: DeviceKind, tileIds: readonly string[]): Promise<void> {
    const { admin, library, store, devices, hereId } = this.input();
    if (tileIds.length === 0) return;
    const form: Form = { act, page, tileIds: [...tileIds], kind, notMine: admin ? new Set() : undefined };
    this.set(form);
    if (admin || library === undefined || store === undefined) return;
    // The library does not say whose a page is: each one does.
    const ids = toPageTargets(library, kind, [], devices, hereId).map((t) => t.itemId);
    const may = await Promise.all(ids.map((id) => store.readItem("pages", id).then((r) => r.editable !== false, () => false)));
    if (this.form === form) this.set({ ...form, notMine: new Set(ids.filter((_, i) => !may[i])) });
  }

  close(): void {
    if (this.form === undefined || this.form.busy !== undefined) return;
    this.shut();
  }

  private async send(form: Form, itemId: string): Promise<void> {
    const input = this.input();
    if (input.store === undefined || form.busy !== undefined) return;
    const { problem: _problem, ...rest } = form;
    const busy: Form = { ...rest, busy: itemId };
    this.set(busy);
    await input.flush();
    // The same tiles to the same page again, after no answer came: the trip
    // knows what it sent, so they never get there twice.
    const { unsure } = this;
    const again = unsure !== undefined && unsure.itemId === itemId && unsure.act === form.act && unsure.page === form.page && unsure.tileIds.join() === form.tileIds.join();
    const trip = again ? unsure.trip : new TilesTrip(input.store, form.page, form.tileIds, itemId, form.kind, form.act, input);
    const gone = await trip.go();
    this.unsure = trip.unsure ? { trip, itemId, act: form.act, page: form.page, tileIds: form.tileIds } : undefined;
    // A browser can close a dialog that will not (a second Escape): the tiles
    // are there all the same, and leave this page if it is the one still open.
    if (this.form !== busy) {
      if (typeof gone !== "string" && gone.went.length > 0 && this.isHere && this.input().hereId === input.hereId) input.done(form.act, trip, gone);
      return;
    }
    if (trip.unsure) return this.set({ ...rest, problem: `Home Assistant did not answer, so ${form.tileIds.length === 1 ? "it" : "they"} may be there already. Pick that page again to find out.` });
    if (typeof gone === "string") return this.set({ ...rest, problem: `${form.act === "move" ? "Not moved" : "Not copied"}. ${gone}` });
    if (gone.went.length === 0) return this.set({ ...rest, problem: toPageSaid(form.act, gone) });
    this.shut();
    input.done(form.act, trip, gone);
  }

  render(): TemplateResult | typeof nothing {
    const form = this.form;
    if (form === undefined) return nothing;
    const input = this.input();
    const tiles = pickedTiles(form.page, form.tileIds);
    const title = toPageTitle(form.act, tiles, input);
    const targets = input.library === undefined || form.notMine === undefined ? undefined
      : toPageTargets(input.library, form.kind, tiles, input.devices, input.hereId, form.notMine);
    const busy = form.busy !== undefined;
    return html`<dialog class="new-dialog lib-new lib-copy-kind lib-to-page" aria-label=${title} @close=${() => this.shut()}
      @cancel=${(e: Event) => { e.preventDefault(); this.close(); }}>
      <div class="lib-new-form">
        <div class="new-head"><h2>${title}</h2><span class="spacer"></span>
          <button type="button" class="icon lib-new-x" title="Close" aria-label="Close" ?disabled=${busy} @click=${() => this.close()}>${uiIcon("close")}</button></div>
        <div class="new-body" aria-busy=${targets === undefined || busy ? "true" : "false"}>
          <p class="ck-left">${toPageHint(form.act, tiles.length)}</p>
          ${targets === undefined ? html`<div class="ck-list" aria-hidden="true">${[0, 1, 2].map(() => html`<span class="ck-to ck-wait"></span>`)}</div>`
            : targets.length === 0 ? html`<p class="ck-left">There is no other ${kindWord(form.kind, input.devices)} page they can go to. Make one with New page.</p>`
            : html`<div class="ck-list">${targets.map((t) => html`<button type="button" class="ck-to" data-to=${t.itemId} ?disabled=${t.off || busy} @click=${() => void this.send(form, t.itemId)}>
                ${uiIcon(kindIcon(form.kind))}<span>${t.name}</span><small>${form.busy === t.itemId ? (form.act === "move" ? "Moving…" : "Copying…") : t.where}</small></button>`)}</div>
              ${tilesOffLines(form.page, form.tileIds, input.library, targets, input.devices).map(offLine)}`}
          ${form.problem === undefined ? nothing : html`<p class="lt-line err" role="alert">${form.problem}</p>`}
        </div>
      </div>
    </dialog>`;
  }

  private set(form: Form): void {
    this.form = form;
    this.host.requestUpdate();
  }

  private shut(): void {
    if (this.form === undefined) return;
    this.form = undefined;
    this.host.requestUpdate();
  }
}

/** The one menu of a tile's foot, and of several picked, for everywhere else
 * the tiles can go. */
export function renderGoMenu(input: {
  open: boolean;
  /** The button's look: the foot's, or the picked card's. */
  look: string;
  /** "Copy to iPhone", "Copy to iPad": the other kinds the home has. */
  others: readonly { kind: DeviceKind; word: string }[];
  /** Why the tiles cannot leave this page, or undefined. */
  moveRefusal: string | undefined;
  toggle: (open: boolean) => void;
  toPage: (act: ToPageAct) => void;
  toOther: (kind: DeviceKind) => void;
}): TemplateResult {
  const { open, toggle } = input;
  const run = (go: () => void) => () => { toggle(false); go(); };
  const onKey = (e: KeyboardEvent) => {
    const wrap = e.currentTarget as HTMLElement;
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      toggle(false);
      wrap.querySelector<HTMLElement>(".pe-go-btn")?.focus();
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    e.stopPropagation();
    if (!open) toggle(true);
    const by = e.key === "ArrowDown" ? 1 : -1;
    requestAnimationFrame(() => {
      const rows = [...wrap.querySelectorAll<HTMLButtonElement>(".pop-menu .row:not(:disabled)")];
      const root = wrap.getRootNode() as ShadowRoot;
      const at = rows.indexOf(root.activeElement as HTMLButtonElement);
      rows[at < 0 ? (by > 0 ? 0 : rows.length - 1) : (at + by + rows.length) % rows.length]?.focus();
    });
  };
  return html`<span class="pe-go-menu" @keydown=${onKey}>
    <button type="button" class="${input.look} pe-go-btn" aria-haspopup="menu" aria-expanded=${open ? "true" : "false"} title="To another page" @click=${() => toggle(!open)}>Copy or move…</button>
    ${open ? html`<div class="pop-menu pe-go-pop" role="menu" aria-label="Copy or move">
      <button type="button" class="row pe-go-copy" role="menuitem" title="A copy at the bottom of another page" @click=${run(() => input.toPage("copy"))}>Copy to page…</button>
      <button type="button" class="row pe-go-move" role="menuitem" ?disabled=${input.moveRefusal !== undefined} title=${input.moveRefusal ?? "To the bottom of another page, off this one"} @click=${run(() => input.toPage("move"))}>Move to page…</button>
      ${input.others.map(({ kind, word }) => html`<button type="button" class="row pe-strip-to" role="menuitem" title="A copy on a page there" @click=${run(() => input.toOther(kind))}>${word}…</button>`)}
    </div>` : nothing}
  </span>`;
}

/** On top of the copy dialog's look (`copyToKindStyles`). */
export const toPageStyles = css`
  .lib-to-page .new-head h2 { flex: 1; min-width: 0; }
  .lib-to-page .ck-wait { border-color: transparent; background: var(--wa-hover); cursor: default; }
  .pe-go-menu { position: relative; display: inline-flex; }
  /* The foot is at the bottom of the window: its menu goes up. */
  .pop-menu.pe-go-pop { top: auto; bottom: calc(100% + 8px); left: 0; right: auto; min-width: 180px; }
  .pe-go-pop .row { min-height: 34px; font-weight: 500; font-size: 13px; }
  .pe-go-pop .row:disabled { opacity: .45; cursor: default; background: transparent; }
`;
