// New page on a device's page: the form in the right column
// (`watch-pages/new-page-sheet.ts` draws it), what it looks like so far on the
// device in the middle, and making it. The page goes in after the one on show;
// the steps beside "Page 5" move it. An administrator makes a page in the
// home's library, which then goes on the device; anyone else who manages the
// device adds an empty one to the device's own record.

import { type TemplateResult, html, nothing } from "lit";
import { offerUndo, sayDone } from "../delete-later.js";
import { type HassLike, type OwnerSummary } from "../ha-api.js";
import { type HomeMapDocument } from "../home-map/model.js";
import { type DeviceKind, libraryErrorText } from "../library/client.js";
import { type Library, holdsRecord, itemsFor, libraryItem, libraryItems, pageForKind, sameId } from "../library/model.js";
import { renderPageRowPicture } from "../library/row-picture.js";
import type { LibraryStore } from "../library/store.js";
import { newId } from "../model.js";
import { mayAddFirstToAny, mayMakeFirst, renderLibraryWaitOuts } from "../move-wait-out.js";
import { drawnAs, isPad, ownPageKind, pageKindFor } from "../page-kind.js";
import { phoneDrawsLight } from "../phone-frame.js";
import type { IconProvider } from "../renderer.js";
import { picksIO } from "../watch-pages/all-pages-io.js";
import { type PickChange, changeDevicePicks, onRecord, picksDirtyText } from "../watch-pages/all-pages-picks.js";
import { type LinkDevice, type PagesRecordFacts, awaitingMove, devicesWaitText, joinWords, kindWord } from "../watch-pages/devices.js";
import { newWatchPageName } from "../watch-pages/edit.js";
import { keptWatchPagesDraft } from "../watch-pages/kept.js";
import { watchMapPageFloorId, watchMapPageRefusal } from "../watch-pages/map-page.js";
import { checkWatchPages, checkWatchPagesValues, withRequiredTileKeys } from "../watch-pages/merge.js";
import { type WatchPage, type WatchPagesDocument, pageAsKind, watchPageName } from "../watch-pages/model.js";
import {
  type NewPageContext, type NewPageForm, type NewPageStart, newPageAsk, newPageCrossesKind, newPageDocument, newPageForm, newPageFor, newPageKinds, newPageOfKind, newPageReady, newPageRefusal, newPageSource,
  renderNewPageForm, roomAreas, roomEntities, startNewPage, tickNewPageDevice, tickRoomEntity, tickSpeaker,
} from "../watch-pages/new-page-sheet.js";
import type { HassConnectionEvents } from "../watch-pages/page-editor.js";
import { autoPicks, missingEntities, parsePageShare } from "../watch-pages/page-share.js";
import { type ReadyChoices, type ReadyLivePage, type ReadySpeaker, dressReadyPage, fetchReadyChoices, fetchReadyPage } from "../watch-pages/ready-page.js";
import { readyAsk, readyOrder, readyPick, readyPictureWidth } from "../watch-pages/ready-pages.js";
import { watchCommandError } from "../watch-pages/save-note.js";

/** What the flow reads of the page it is on. */
export interface NewPageHost {
  readonly hass: HassLike | undefined;
  readonly store: LibraryStore | undefined;
  readonly owners: readonly OwnerSummary[];
  readonly links: readonly LinkDevice[];
  readonly icons: IconProvider | undefined;
  readonly iconsTick: number;
  readonly homeMap: HomeMapDocument | null | undefined;
  colorOf(ownerId: string): string | undefined;
  redraw(): void;
  /** The page is on the device now. */
  onMade(ownerId: string, pageId: string): void;
  /** Made and taken off again with Undo. */
  onUndone(ownerId: string): void;
}

const shotKey = (kind: DeviceKind, ask: ReturnType<typeof readyAsk>): string => [kind, ask.kind, ask.area_id ?? ask.entity_ids?.join() ?? ""].join("|");

/** The devices that wait for their first setup, so that no page goes on them
 * yet. */
export function waitingLinks(library: Library, owners: readonly OwnerSummary[], links: readonly LinkDevice[], kind: "pages" | "status_pages" | "menus"): Set<string> {
  const facts = new Map<string, PagesRecordFacts>();
  for (const d of links) facts.set(d.ownerId, { held: holdsRecord(library, d.ownerId, kind), free: false });
  return awaitingMove(owners, facts);
}

/** A device the page did not get on, and why. */
interface Missed {
  ownerId: string;
  text: string;
}

/** What was made: this device's page first. */
interface Made {
  id: string;
  all: string[];
  missed: string[];
  /** More to say than that it was added. */
  also?: string;
}

export class NewPageFlow {
  form?: NewPageForm;
  /** The device it is made on. */
  here = "";
  /** Where it goes among the device's pages: 0 is the front. */
  at = 0;
  /** One more for each form opened or left, so a save that ends later knows
   * whether its form is still there. */
  private run = 0;
  private choices?: Promise<ReadyChoices>;
  private choicesForPad = false;
  private ready?: readonly ReadyLivePage[];
  private readyFrom?: Promise<ReadyChoices>;
  private connection?: HassConnectionEvents;
  private readonly shots = new Map<string, WatchPage | null>();
  private reading = false;
  /** The room or music page as Home Assistant lays it out, for the preview. */
  private laid = new Map<string, WatchPage | null>();
  private laying?: ReturnType<typeof setTimeout>;
  private drawn?: { key: string; page: WatchPage | undefined };
  private states?: HassLike["states"];

  constructor(private readonly host: NewPageHost) {}

  get open(): boolean {
    return this.form !== undefined;
  }

  private get device(): LinkDevice | undefined {
    return this.host.links.find((d) => sameId(d.ownerId, this.here));
  }

  private get admin(): boolean {
    return this.host.hass?.user?.is_admin === true;
  }

  /** Whether it goes in the library first, or straight on the device: for who
   * may not add to the library, and for a device that holds no pages yet. */
  private get plain(): boolean {
    const library = this.host.store?.library;
    return !this.admin || library === undefined || waitingLinks(library, this.host.owners, this.host.links, "pages").has(this.device?.ownerId ?? "");
  }

  /** The kind of page this device gets. */
  get kind(): DeviceKind {
    const device = this.device;
    if (device === undefined) return "iphone";
    return isPad(device) && this.form?.forKind === "iphone" ? "iphone" : ownPageKind(device);
  }

  start(ownerId: string, at: number): void {
    this.run += 1;
    this.here = ownerId;
    this.at = at;
    this.form = newPageForm(this.nextName(), [ownerId]);
    this.choices = undefined;
    this.ready = undefined;
    this.readyFrom = undefined;
    this.shots.clear();
    this.laid.clear();
    this.drawn = undefined;
    this.states = this.host.hass?.states;
    this.stopListening();
    if (!this.plain) {
      this.connection = this.host.hass?.connection as unknown as HassConnectionEvents | undefined;
      this.connection?.addEventListener?.("ready", this.askHome);
      this.askHome();
    }
    this.host.redraw();
  }

  /** `left`: another device is on show, so a form being saved goes too, and
   * its page is made all the same. */
  close(left = false): void {
    if (this.form?.busy === true && !left) return;
    this.run += 1;
    this.form = undefined;
    this.stopListening();
    clearTimeout(this.laying);
    this.host.redraw();
  }

  /** The place moved by one, between the front and the end. */
  move(by: number, count: number): void {
    const at = Math.max(0, Math.min(count, this.at + by));
    if (at === this.at || this.form?.busy === true) return;
    this.at = at;
    this.host.redraw();
  }

  private stopListening(): void {
    this.connection?.removeEventListener?.("ready", this.askHome);
    this.connection = undefined;
  }

  private set(form: NewPageForm): void {
    this.form = form;
    this.layOut();
    if ((this.kind === "ipad") === this.choicesForPad) void this.readShots();
    else this.askHome();
    this.host.redraw();
  }

  /** "New Page N", counting the library's pages as the app counts a device's. */
  private nextName(): string {
    const library = this.host.store?.library;
    return newWatchPageName({ schemaVersion: 1, pages: library === undefined ? [] : libraryItems(library, "pages").map((e) => e.item) });
  }

  // ── what the home can fill ─────────────────────────────────────────────

  private askHome = (): void => {
    if (this.form === undefined) return this.stopListening();
    const forPad = this.kind === "ipad";
    if (forPad !== this.choicesForPad) {
      this.choicesForPad = forPad;
      this.choices = undefined;
      this.ready = undefined;
    }
    for (const [key, shot] of this.shots) if (shot === null) this.shots.delete(key);
    const asked = this.askChoices();
    if (asked === undefined || asked === this.readyFrom) {
      void this.readShots();
      return;
    }
    asked.then((answer) => {
      if (this.form === undefined || this.choices !== asked) return;
      this.readyFrom = asked;
      this.ready = answer.pages ?? [];
      // One that only an iPad has, picked before the page was for an iPhone.
      const { ready, ...others } = this.form;
      if (ready !== undefined && !this.ready.some((page) => page.kind === ready)) this.form = { ...others, start: "empty" };
      if (this.form.start === "music" && this.form.speakers === undefined) {
        const { note: _note, ...form } = this.form;
        this.form = { ...form, speakers: answer.speakers };
        this.layOut();
      }
      this.host.redraw();
      void this.readShots();
    }, () => {
      if (this.choices === undefined) this.ready ??= [];
      this.host.redraw();
    });
  };

  /** Asked once while the form is open. A failed answer is not kept. */
  private askChoices(): Promise<ReadyChoices> | undefined {
    const hass = this.host.hass;
    if (this.choices === undefined && hass !== undefined) {
      const asked = fetchReadyChoices(hass, this.choicesForPad);
      this.choices = asked;
      asked.catch(() => { if (this.choices === asked) this.choices = undefined; });
    }
    return this.choices;
  }

  /** The ready-made pages laid out for their pictures, one after the other,
   * the one picked first. */
  private async readShots(): Promise<void> {
    if (this.reading) return;
    this.reading = true;
    try {
      for (;;) {
        const form = this.form;
        const hass = this.host.hass;
        if (form === undefined || hass === undefined) return;
        const pages = readyOrder(this.ready ?? []).filter((page) => page.ready);
        const kind = this.kind;
        const next = [...pages.filter((page) => page.kind === form.ready), ...pages]
          .map((page) => ({ ask: readyAsk(page, form.readyPicks), name: page.name }))
          .find(({ ask }) => !this.shots.has(shotKey(kind, ask)));
        if (next === undefined) return;
        let page: WatchPage | null = null;
        const choices = this.choices;
        try {
          page = this.dress(await fetchReadyPage(hass, { ...next.ask, name: next.name, page_id: newId(), device_kind: kind }));
        } catch {
          // No picture; making the page says what is wrong.
        }
        if (this.choices !== choices) continue;
        this.shots.set(shotKey(kind, next.ask), page);
        this.host.redraw();
      }
    } finally {
      this.reading = false;
    }
  }

  private dress(page: WatchPage): WatchPage {
    const hass = this.host.hass;
    return dressReadyPage(page, { states: hass?.states ?? {}, ...(hass?.entities === undefined ? {} : { entities: hass.entities }) });
  }

  private context(): NewPageContext {
    const library = this.host.store?.library;
    const doc = this.host.homeMap;
    const floorId = watchMapPageFloorId(doc);
    const refusal = watchMapPageRefusal(doc);
    return {
      ...(this.host.hass === undefined ? {} : { hass: this.host.hass }),
      pages: library === undefined ? [] : libraryItems(library, "pages"),
      devices: this.host.links,
      ...(this.ready === undefined ? {} : { ready: this.ready }),
      ...(floorId === undefined ? {} : { mapFloorId: floorId }),
      ...(refusal === undefined ? {} : { mapRefusal: refusal }),
    };
  }

  // ── how it looks so far ────────────────────────────────────────────────

  /** What the room or music page is asked with, as the key it is kept under. */
  private layKey(): { key: string; ask: NonNullable<ReturnType<typeof newPageAsk>> } | undefined {
    const form = this.form;
    if (form === undefined || (form.start !== "room" && form.start !== "music")) return undefined;
    const ask = newPageAsk({ ...form, name: form.name.trim() || "New page" }, this.context(), "PREVIEW", this.kind);
    return ask === undefined ? undefined : { key: JSON.stringify({ ...ask, name: "" }), ask };
  }

  /** Ask for the room or music page, once the ticks have rested. */
  private layOut(): void {
    clearTimeout(this.laying);
    const want = this.layKey();
    if (want === undefined || this.laid.has(want.key)) return;
    this.laying = setTimeout(() => {
      const hass = this.host.hass;
      if (hass === undefined) return;
      fetchReadyPage(hass, { ...want.ask, page_id: newId() }).then((page) => this.laid.set(want.key, this.dress(page)), () => this.laid.set(want.key, null))
        .then(() => this.host.redraw());
    }, 200);
  }

  /** The page as picked so far, or undefined while it is empty. */
  get preview(): WatchPage | undefined {
    const form = this.form;
    if (form === undefined) return undefined;
    const ctx = this.context();
    if (form.start === "ready") {
      const page = newPageReady(form, ctx);
      return page === undefined ? undefined : this.shots.get(shotKey(this.kind, readyAsk(page, form.readyPicks))) ?? undefined;
    }
    const lay = this.layKey();
    if (lay !== undefined) return this.laid.get(lay.key) ?? undefined;
    if (form.start === "empty" || form.start === "room" || form.start === "music") return undefined;
    const key = JSON.stringify([form.start, this.kind, form.fromPage, form.shared, form.sharedPicks, ctx.mapFloorId]);
    if (this.drawn?.key === key) return this.drawn.page;
    let page: WatchPage | undefined;
    if (form.start === "page") {
      const from = newPageSource(form, ctx)?.item as WatchPage | undefined;
      page = from === undefined ? undefined : pageAsKind(from, this.kind);
    } else {
      const pages = newPageDocument({ ...form, name: form.name.trim() || "New page" }, ctx, newId(), this.kind)?.pages as WatchPage[] | undefined;
      page = pages?.[0];
    }
    this.drawn = { key, page };
    return page;
  }

  /** What an empty device says while there is no page to show. */
  get emptyText(): string {
    const start = this.form?.start;
    if (start === "room" && this.form?.areaId === undefined) return "Pick a room.";
    if (start === "page") return "Pick a page to copy.";
    if (start === "shared") return "Paste a page somebody shared.";
    if (start === "room" || start === "music" || start === "ready") {
      const lay = this.layKey();
      return lay !== undefined && this.laid.get(lay.key) === null ? "No picture of this one." : "Looking at your home…";
    }
    return this.plain ? "An empty page. Add tiles in the editor." : "An empty page. Pick a start, or a ready-made page.";
  }

  // ── picking ────────────────────────────────────────────────────────────

  /** What a ready-made page is called: its own name, and the page in one style
   * by that style. */
  private readyName(page: ReadyLivePage, picks: NewPageForm["readyPicks"]): string {
    const pick = page.ask?.what === "style" ? readyPick(page, picks) : undefined;
    return page.ask?.options.find((option) => option.id === pick)?.name ?? page.name;
  }

  /** The form named `name` while its name is one the form made up. */
  private namedAs(form: NewPageForm, name: string): NewPageForm {
    const now = form.name.trim();
    const library = this.host.store?.library;
    const made = now === "" || now === this.nextName() || now === "Music" || this.ready?.some((page) => page.name === now || this.readyName(page, form.readyPicks) === now) === true
      || roomAreas(this.host.hass).some((a) => a.name === now) || (library !== undefined && form.fromPage !== undefined && `${libraryItem(library, "pages", form.fromPage)?.name ?? ""} copy` === now);
    return made ? { ...form, name } : form;
  }

  private pasted(form: NewPageForm, text: string): NewPageForm {
    const parsed = parsePageShare(text);
    if (!parsed.ok) return { ...form, shared: text };
    const picks = { ...autoPicks(missingEntities(parsed.share, this.host.hass?.states ?? {})), ...(form.sharedPicks ?? {}) };
    return { ...this.namedAs(form, watchPageName(parsed.share.page)), shared: text, sharedPicks: picks };
  }

  private async startWith(form: NewPageForm, start: NewPageStart): Promise<void> {
    const { ready: _ready, note: _note, ticksBeforePaste: _before, ...next } = startNewPage(form, start);
    // A page pasted here is for this device.
    const mine = { ...next, owners: form.owners };
    this.set(start === "music" ? this.namedAs(mine, "Music") : start === "empty" || start === "auto" ? this.namedAs(mine, this.nextName()) : mine);
    if (start !== "music" || next.speakers !== undefined || this.host.hass === undefined) return;
    this.askHome();
    let speakers: readonly ReadySpeaker[] | undefined;
    let failed: string | undefined;
    try {
      speakers = (await this.askChoices())?.speakers ?? [];
    } catch (err) {
      failed = libraryErrorText(err);
    }
    if (this.form !== undefined) this.set({ ...this.form, ...(speakers === undefined ? {} : { speakers }), ...(failed === undefined ? {} : { note: { kind: "err", text: failed } }) });
  }

  // ── making it ──────────────────────────────────────────────────────────

  get refusal(): string | undefined {
    const form = this.form;
    return form === undefined ? undefined : newPageRefusal({ ...form, name: form.name.trim() || this.nextName() }, this.context());
  }

  async make(): Promise<void> {
    const form0 = this.form;
    const store = this.host.store;
    const hass = this.host.hass;
    const device = this.device;
    if (form0 === undefined || form0.busy || store === undefined || hass === undefined || device === undefined || this.refusal !== undefined) return;
    const { note: _note, ...rest } = form0;
    const form: NewPageForm = { ...rest, name: form0.name.trim() || this.nextName() };
    const run = ++this.run;
    const fail = (text: string, kind: "warn" | "err" = "err") => {
      if (this.run !== run) {
        if (text !== "") sayDone(`${form.name}: ${text}`);
        return;
      }
      this.form = { ...form, busy: false, note: { kind, text } };
      this.host.redraw();
    };
    if (keptWatchPagesDraft(device.ownerId)?.dirty === true) return fail(picksDirtyText("pages", device.name), "warn");
    const before = store.library === undefined ? [] : itemsFor(store.library, device.ownerId, "pages").map((p) => p.id);
    const had = new Map(form.owners.map((o) => [o, store.library === undefined ? [] : itemsFor(store.library, o, "status_pages").map((p) => p.id)]));
    const plain = this.plain;
    const at = this.at;
    this.form = { ...form, busy: true };
    this.host.redraw();
    const made = plain ? await this.makeHere(store, hass, form, device) : await this.makeInLibrary(store, form, device);
    if ("text" in made) return made.text === "" ? fail("", "warn") : fail(made.text);
    const missed = made.missed.some((o) => sameId(o, device.ownerId));
    if (!missed && at < before.length && before[at] !== undefined) {
      try {
        await changeDevicePicks(picksIO(hass), device.ownerId, "pages", onRecord(store.library, "pages", { id: made.id, before: before[at]! }));
      } catch {
        // It is on the device, at the end.
      }
      await store.refresh();
    }
    if (this.run === run) {
      this.form = undefined;
      this.stopListening();
    }
    const library = store.library;
    // The status pages its tiles open came along.
    const came = library === undefined ? [] : form.owners.flatMap((ownerId) => itemsFor(library, ownerId, "status_pages")
      .filter((p) => !(had.get(ownerId) ?? []).some((id) => sameId(id, p.id))).map((p) => ({ ownerId, id: p.id })));
    const now = library === undefined ? -1 : itemsFor(library, device.ownerId, "pages").findIndex((p) => sameId(p.id, made.id));
    this.host.onMade(device.ownerId, made.id);
    this.host.redraw();
    const text = `${missed ? "Made" : "Added"} ${form.name}${now < 0 ? "" : ` as page ${now + 1}`}.${made.also === undefined ? "" : ` ${made.also}`}`;
    if (!this.admin) return;
    offerUndo({
      text,
      undo: async () => {
        for (const id of made.all) {
          const gone = await store.deleteItem("pages", id);
          if (!gone.ok) return gone.text;
        }
        for (const { ownerId, id } of came) {
          const off = await store.pick(ownerId, "status_pages", id, false);
          if (!off.ok) return off.text;
        }
        this.host.onUndone(device.ownerId);
        return undefined;
      },
    });
  }

  /** An empty page added to the device's own record. */
  private async makeHere(store: LibraryStore, hass: HassLike, form: NewPageForm, device: LinkDevice): Promise<Made | { text: string }> {
    // Its first record may replace what the watch runs, so that asks first.
    const may = mayMakeFirst(this.host.owners, store.library, device.ownerId, "pages");
    if (!may.go) return { text: may.note === undefined ? "" : `Not made on ${device.name}. ${may.note}` };
    const id = newId();
    const kind = this.kind;
    try {
      const result = await changeDevicePicks(picksIO(hass), device.ownerId, "pages", { add: newPageOfKind(id, form.name, kind) as unknown as Extract<PickChange, { add: unknown }>["add"] });
      if (!result.ok) return { text: `Not made on ${device.name}. ${result.message}` };
    } catch (err) {
      return { text: watchCommandError(err).message };
    }
    await store.refresh();
    const made = store.library === undefined ? undefined : pageForKind(store.library, kind, id)?.id;
    return { id: made ?? id, all: [made ?? id], missed: [] };
  }

  /** The page made in the library, one for each kind of device ticked, and put
   * on them. This device's comes first. */
  private async makeInLibrary(store: LibraryStore, form: NewPageForm, device: LinkDevice): Promise<Made | { text: string }> {
    const ctx = this.context();
    const links = this.host.links;
    const mine = this.kind;
    const kinds = newPageKinds(form, ctx, links).filter((kind) => kind !== mine);
    const all = [mine, ...kinds];
    const ownersOf = (kind: DeviceKind) => form.owners.filter((o) => links.some((d) => sameId(o, d.ownerId) && (sameId(d.ownerId, device.ownerId) ? kind === mine : pageKindFor(d, all) === kind)));
    if (!mayAddFirstToAny(this.host.owners, store.library, form.owners, "pages")) return { text: "" };
    const ids: string[] = [];
    const missed: string[] = [];
    const words: string[] = [];
    for (const kind of all) {
      const one = await this.makeFor(store, form, ctx, kind, ownersOf(kind));
      if ("text" in one) {
        if (ids.length === 0) return { text: `Not made. ${one.text}` };
        words.push(`The ${kindWord(kind, links)}'s page is not made: ${one.text}`);
        return { id: ids[0]!, all: ids, missed, also: words.join(" ") };
      }
      ids.push(one.id);
      for (const miss of one.missed) {
        missed.push(miss.ownerId);
        words.push(`It is in the library, not on ${links.find((d) => sameId(d.ownerId, miss.ownerId))?.name ?? "the device"}. ${miss.text}`);
      }
    }
    if (kinds.length > 0 && missed.length === 0) words.push(`The ${joinWords(kinds.map((kind) => kindWord(kind, links)))} got ${kinds.length === 1 ? "one" : "their own"} too.`);
    return { id: ids[0]!, all: ids, missed, ...(words.length === 0 ? {} : { also: words.join(" ") }) };
  }

  private async makeFor(store: LibraryStore, form: NewPageForm, ctx: NewPageContext, kind: DeviceKind, owners: readonly string[]): Promise<{ id: string; missed: Missed[] } | { text: string }> {
    // From a page of another kind: Home Assistant copies it across.
    if (newPageCrossesKind(form, ctx, kind)) {
      const copied = await store.copyToKind(form.fromPage!, kind, { name: form.name, ownerIds: owners });
      return copied.ok ? { id: copied.reply.id, missed: [] } : { text: copied.text };
    }
    const id = newId();
    const ask = newPageAsk(form, ctx, id, kind);
    let laid: WatchPage | undefined;
    if (ask !== undefined && this.host.hass !== undefined) {
      try {
        laid = await fetchReadyPage(this.host.hass, ask);
      } catch (err) {
        return { text: libraryErrorText(err) };
      }
    }
    const document: WatchPagesDocument | undefined = newPageDocument(form, ctx, id, kind, laid);
    if (document === undefined) return { text: "Home Assistant is not connected." };
    // A pasted page can come from anywhere: a value the apps cannot read would
    // stop every page of the device it is put on.
    const whole = withRequiredTileKeys(document);
    const problems = laid === undefined ? checkWatchPages(whole) : [];
    if (laid === undefined && problems.length === 0) problems.push(...checkWatchPagesValues(whole));
    if (problems.length > 0) return { text: `Something in the page is not right: ${problems.join(" ")}` };
    const made = await store.createItem("pages", whole, kind);
    if (!made.ok) return { text: made.text };
    const missed: Missed[] = [];
    for (const ownerId of owners) {
      const put = await store.pick(ownerId, "pages", made.reply.id, true);
      if (!put.ok) missed.push({ ownerId, text: put.text });
    }
    return { id: made.reply.id, missed };
  }

  // ── drawing ────────────────────────────────────────────────────────────

  private picture(form: NewPageForm, page: ReadyLivePage, kind: DeviceKind): TemplateResult | undefined {
    const shot = this.shots.get(shotKey(kind, readyAsk(page, form.readyPicks)));
    if (shot === undefined || shot === null) return undefined;
    const hass = this.host.hass;
    return renderPageRowPicture({
      page: shot, width: kind === "ipad" ? readyPictureWidth(kind, false) : 109, maxHeight: kind === "watch" ? 130 : kind === "ipad" ? 110 : 200, tick: this.host.iconsTick, iphone: drawnAs(kind) === "iphone", light: phoneDrawsLight(hass),
      ...(this.states === undefined ? {} : { states: this.states }),
      ...(hass === undefined ? {} : { home: hass }),
      ...(this.host.icons === undefined ? {} : { icons: this.host.icons }),
    });
  }

  renderForm(): TemplateResult {
    const form = this.form!;
    const { hass, links, owners, icons } = this.host;
    const library = this.host.store?.library;
    const waiting = library === undefined ? new Set<string>() : waitingLinks(library, owners, links, "pages");
    const ctx = this.context();
    return html`<div class="np-col">${renderNewPageForm(form, {
      ...ctx, devices: links, here: this.here, plain: this.plain, pictureKind: this.kind,
      colorOf: (id) => this.host.colorOf(id),
      ...(icons === undefined ? {} : { icons }),
      readyPicture: (page, kind) => this.picture(form, page, kind),
      readyPictureKey: (page) => `${this.host.iconsTick} ${phoneDrawsLight(hass)} ${this.kind} ${this.shots.has(shotKey(this.kind, readyAsk(page, form.readyPicks)))}`,
      locked: (ownerId) => {
        if (!waiting.has(ownerId)) return undefined;
        const device = links.find((d) => d.ownerId === ownerId);
        return devicesWaitText(device?.appVersion, device?.phoneMoves);
      },
    }, {
      onName: (name) => this.set({ ...form, name }),
      onFor: (kind) => this.set(newPageFor({ ...form, owners: [this.here] }, kind)),
      onDevice: (ownerId, on) => this.set(tickNewPageDevice(form, links, ownerId, on)),
      onStart: (start) => void this.startWith(form, start),
      onArea: (areaId) => {
        const { picked: _picked, ...rest } = form;
        const room = roomAreas(ctx.hass).find((a) => a.id === areaId)?.name;
        this.set(room === undefined ? { ...rest, areaId } : this.namedAs({ ...rest, areaId }, room));
      },
      onEntity: (entityId, on) => this.set(tickRoomEntity(form, roomEntities(ctx.hass, form.areaId), entityId, on)),
      onSpeaker: (entityId, on) => this.set(tickSpeaker(form, entityId, on)),
      onReady: (kind) => {
        const { note: _note, ...rest } = startNewPage(form, "ready");
        const page = this.ready?.find((one) => one.kind === kind);
        this.set(this.namedAs({ ...rest, ready: kind }, page === undefined ? form.name : this.readyName(page, form.readyPicks)));
        // A picture that could not be made is tried again.
        this.askHome();
      },
      onReadyPick: (kind, id) => {
        const readyPicks = { ...form.readyPicks, [kind]: id };
        const page = form.ready === kind ? this.ready?.find((one) => one.kind === kind) : undefined;
        const name = page?.ask?.what === "style" ? this.namedAs(form, this.readyName(page, readyPicks)).name : form.name;
        this.set({ ...form, name, readyPicks });
      },
      onFromPage: (pageId) => {
        const from = ctx.pages.find((p) => sameId(p.id, pageId))?.name;
        this.set({ ...(from === undefined ? form : this.namedAs(form, `${from} copy`)), fromPage: pageId });
      },
      onShared: (text) => this.set(this.pasted(form, text)),
      onSharedPick: (entityId, picked) => this.set({ ...form, sharedPicks: { ...(form.sharedPicks ?? {}), [entityId]: picked } }),
    })}
    ${library === undefined ? nothing : renderLibraryWaitOuts(hass, owners.filter((o) => sameId(o.owner_watch_id, this.here)), library, "pages")}
    ${form.note === undefined || form.note.text === "" ? nothing : html`<p class="np-line ${form.note.kind}" role="alert">${form.note.text}</p>`}</div>`;
  }
}
