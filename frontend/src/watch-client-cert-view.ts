// The "Client certificate" card on the Watch app's Settings page, beside the
// pairing card: a Home Assistant user's mTLS certificate, which that user's
// watches and iPhone read from the integration. It shows what is held (its
// fingerprint, when, and from where) and uploads, replaces or removes it.
//
// The card is not about the watch on the page: one certificate per Home
// Assistant user. It starts on the signed in person. For an administrator its
// "For" menu, the same list of people as the pairing card's "Whose watch is
// this?", picks someone else, so a watch paired for a household member can
// get one: that watch reads only its own user's certificate. Anyone else
// gets no menu and keeps their own (`mayPairForOthers`). On a paired
// device's page the card is fixed to that device's owner (`fixTo`): "For"
// is their name as plain text, since the certificate goes to their devices,
// and the menu comes back only when the owner is not known. It reads the
// chosen person's status once each time the page is opened or the person
// changes, and never again until something here changes it. No polling.
//
// Its words and rules are `watch-client-cert.ts`, which the tests read without
// a DOM.

import { css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import {
  type ClientCertificateStatus,
  type HassLike,
  deleteClientCertificate,
  fetchClientCertificate,
  listHaUsers,
  putClientCertificate,
} from "./ha-api.js";
import { SECTION_COLOR } from "./kinds.js";
import { uiIcon } from "./ui-icons.js";
import {
  CLIENT_CERT_ACCEPT,
  clientCertForHint,
  CLIENT_CERT_FOR_TITLE,
  CLIENT_CERT_HELP,
  CLIENT_CERT_TITLE,
  CLIENT_CERT_UPDATE_TEXT,
  clientCertCanUpload,
  clientCertErrorText,
  clientCertOtherName,
  clientCertRemoveAsk,
  clientCertSavedNote,
  clientCertSizeProblem,
  clientCertUploadTitle,
  clientCertView,
  readFileAsBase64,
} from "./watch-client-cert.js";
import { PAIR_USER_PLACEHOLDER, type PairUserChoice, errorCode, mayPairForOthers, pairUserChoices, pairUserToSend } from "./watch-settings.js";

/** The card's mark and tint: neutral, it is not a setting of the watch. */
const CERT_LOOK = { icon: "lock", color: SECTION_COLOR.place } as const;

/** A picked file: its name and size at once, its bytes once read. */
interface PickedFile {
  name: string;
  bytes: number;
  data?: string;
}

export class ClientCertCard {
  private hass?: HassLike;
  /** Bumped by every opening and closing, so a reply that lands after the
   * page was left is dropped. */
  private visit = 0;
  private status?: ClientCertificateStatus;
  private reading = false;
  private readError?: string;
  /** The integration does not know the commands. */
  private unsupported = false;
  /** Replace was pressed: the upload form shows under what is held. */
  private replacing = false;
  private file?: PickedFile;
  /** Bumped by every pick, so a slow read of an earlier file is dropped. */
  private fileSeq = 0;
  private passphrase = "";
  private busy?: "upload" | "remove";
  private error?: string;
  private askRemove = false;
  /** An upload or removal just went through. */
  private done = false;
  /** The people the "For" menu offers. Undefined until read, for anyone but
   * an administrator, and when the list cannot be read: then there is no
   * menu and the card is about the signed in person, as before the menu. */
  private users?: readonly PairUserChoice[];
  /** Whose certificate the card shows. Starts on the signed in person. */
  private userId?: string;
  /** The person the card is fixed to (`fixTo`): a paired device's owner on
   * that device's Settings page. Then "For" is their name, not a menu. */
  private fixed?: { id: string; name?: string };

  /** `update` asks the page to draw again. */
  constructor(private readonly update: () => void) {}

  /**
   * Fix the card to one person, the owner of the device on the page, or
   * let go of it with undefined: the menu (or the signed in person) is
   * back. Only a person the one at the card may keep a certificate for: an
   * administrator for anyone, anyone else only for themselves. Safe to call
   * on every draw; it reads again only when the person changes.
   */
  fixTo(person: { id: string; name?: string } | undefined): void {
    const me = this.hass?.user?.id;
    const allowed = this.allowed(person);
    const before = this.fixed;
    this.fixed = allowed;
    const want = allowed?.id ?? (before !== undefined ? me : this.userId);
    if (want === this.userId || this.busy !== undefined) return;
    this.visit++;
    this.reset();
    this.userId = want;
    this.status = undefined;
    this.readError = undefined;
    if (this.hass && !this.unsupported) void this.read();
  }

  /** `person`, when the one at the card may keep a certificate for them. */
  private allowed(person: { id: string; name?: string } | undefined): { id: string; name?: string } | undefined {
    if (person === undefined) return undefined;
    return person.id === this.hass?.user?.id || mayPairForOthers(this.hass?.user) ? person : undefined;
  }

  /** A person's name from the menu's list, when it was read. */
  nameOf(userId: string): string | undefined {
    return this.users?.find((u) => u.id === userId)?.name;
  }

  /** The fixed person's name: the one the page gave, else the menu's. */
  private fixedName(): string | undefined {
    const fixed = this.fixed;
    if (fixed === undefined) return undefined;
    return fixed.name ?? this.users?.find((u) => u.id === fixed.id)?.name;
  }

  /** The page has come on screen: start afresh on the signed in person, or
   * on `person` when the page fixes the card to one (`fixTo`), read the
   * people for the menu, and read the status once. */
  open(hass: HassLike, person?: { id: string; name?: string }): void {
    this.hass = hass;
    this.visit++;
    this.reset();
    this.status = undefined;
    this.readError = undefined;
    this.unsupported = false;
    this.users = undefined;
    this.fixed = this.allowed(person);
    this.userId = this.fixed?.id ?? hass.user?.id;
    void this.readUsers();
    void this.read();
  }

  /** The `user_id` the commands send: none for the person at the card, the
   * server's default. */
  private userToSend(): string | undefined {
    return pairUserToSend(this.userId, this.hass?.user?.id);
  }

  /** The chosen person by name when it is not the person at the card. */
  private otherName(): string | undefined {
    if (this.fixed !== undefined && this.fixedName() !== undefined) {
      return this.fixed.id === this.hass?.user?.id ? undefined : this.fixedName();
    }
    return clientCertOtherName(this.users, this.userId, this.hass?.user?.id);
  }

  /** The people the menu offers, the same list the pairing card's menu
   * shows. Only an administrator reads one; for anyone else, or a list that
   * cannot be read, the menu is left out. */
  private async readUsers(): Promise<void> {
    const hass = this.hass;
    if (!hass || !mayPairForOthers(hass.user)) return;
    const visit = this.visit;
    let users: readonly PairUserChoice[] | undefined;
    try {
      users = pairUserChoices(await listHaUsers(hass), hass.user?.id);
    } catch {
      users = undefined;
    }
    if (visit !== this.visit) return;
    this.users = users;
    this.update();
  }

  /** Another person picked in the menu: drop what was typed for the last
   * one and read the new one's status. */
  private pickUser(userId: string): void {
    if (this.busy !== undefined || userId === this.userId) return;
    this.visit++;
    this.reset();
    this.userId = userId;
    this.status = undefined;
    this.readError = undefined;
    void this.read();
  }

  /** The page has gone: a picked file and a typed passphrase are dropped. */
  close(): void {
    this.visit++;
    this.reset();
    this.reading = false;
  }

  private reset(): void {
    this.fileSeq++;
    this.replacing = false;
    this.file = undefined;
    this.passphrase = "";
    this.busy = undefined;
    this.error = undefined;
    this.askRemove = false;
    this.done = false;
  }

  private async read(): Promise<void> {
    const hass = this.hass;
    if (!hass) return;
    const visit = this.visit;
    this.reading = true;
    this.readError = undefined;
    this.update();
    try {
      const status = await fetchClientCertificate(hass, this.userToSend());
      if (visit !== this.visit) return;
      this.status = status;
    } catch (err) {
      if (visit !== this.visit) return;
      if (errorCode(err) === "unknown_command") this.unsupported = true;
      else this.readError = clientCertErrorText(err, "read");
    } finally {
      if (visit === this.visit) {
        this.reading = false;
        this.update();
      }
    }
  }

  /** A file picked: refused at once when its size is wrong, else read. */
  private async pick(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    // Cleared so picking the same file again still fires a change.
    input.value = "";
    if (file === undefined) return;
    const seq = ++this.fileSeq;
    this.error = undefined;
    this.done = false;
    const problem = clientCertSizeProblem(file.size);
    if (problem !== undefined) {
      this.file = undefined;
      this.error = problem;
      this.update();
      return;
    }
    this.file = { name: file.name, bytes: file.size };
    this.update();
    try {
      const data = await readFileAsBase64(file);
      if (seq !== this.fileSeq) return;
      this.file = { name: file.name, bytes: file.size, data };
    } catch (err) {
      if (seq !== this.fileSeq) return;
      this.file = undefined;
      this.error = `Could not read that file: ${String((err as { message?: string })?.message ?? err)}`;
    }
    this.update();
  }

  private async upload(): Promise<void> {
    const hass = this.hass;
    const file = this.file;
    if (!hass || file?.data === undefined || !clientCertCanUpload(file, this.busy !== undefined)) return;
    const visit = this.visit;
    this.busy = "upload";
    this.error = undefined;
    this.done = false;
    this.askRemove = false;
    this.update();
    try {
      const status = await putClientCertificate(hass, file.data, this.passphrase, this.userToSend());
      if (visit !== this.visit) return;
      this.status = status;
      this.fileSeq++;
      this.file = undefined;
      this.passphrase = "";
      this.replacing = false;
      this.done = true;
    } catch (err) {
      if (visit !== this.visit) return;
      // The file stays picked, so a wrong passphrase is fixed by typing again.
      this.error = clientCertErrorText(err, "upload");
    } finally {
      if (visit === this.visit) {
        this.busy = undefined;
        this.update();
      }
    }
  }

  private async remove(): Promise<void> {
    const hass = this.hass;
    if (!hass || this.busy !== undefined) return;
    const visit = this.visit;
    this.busy = "remove";
    this.error = undefined;
    this.done = false;
    this.update();
    try {
      const status = await deleteClientCertificate(hass, this.userToSend());
      if (visit !== this.visit) return;
      this.status = status;
      this.askRemove = false;
      this.replacing = false;
      this.done = true;
    } catch (err) {
      if (visit !== this.visit) return;
      this.askRemove = false;
      this.error = clientCertErrorText(err, "remove");
    } finally {
      if (visit === this.visit) {
        this.busy = undefined;
        this.update();
      }
    }
  }

  private setReplacing(on: boolean): void {
    this.replacing = on;
    this.askRemove = false;
    this.error = undefined;
    this.done = false;
    if (!on) {
      this.fileSeq++;
      this.file = undefined;
      this.passphrase = "";
    }
    this.update();
  }

  /** The card as the Pairing and security group draws it: a small title
   * over one list (Certificate, For, the file, its passphrase and Upload),
   * and what it is for as a muted note under the list. */
  render(hass?: HassLike) {
    if (hass) this.hass = hass;
    const forRow = this.unsupported ? nothing : this.renderUserMenu();
    const note = forRow === nothing ? CLIENT_CERT_HELP : `${CLIENT_CERT_HELP} ${clientCertForHint()}`;
    return html`<section class="sec ws-cert ws-plain" data-sec="ws-cert" data-open="true" data-help="on" style=${`--c:${CERT_LOOK.color}`}>
      <div class="sec-h pinned">
        <span class="tt"><h4>${CLIENT_CERT_TITLE}</h4></span>
      </div>
      <div class="sec-b">
        ${this.renderBody(forRow)}
        <div class="hint keep ws-plain-note">${note}</div>
      </div>
    </section>`;
  }

  /** "For", for an administrator: whose certificate the card shows, the
   * people the pairing card offers, starting on the administrator at the
   * card. Left out for anyone else, with one person to choose from, or when
   * the list could not be read. Kept apart from the status so a person whose
   * status cannot be read can be swapped for another. Its line is the
   * card's note. */
  private renderUserMenu() {
    const fixedName = this.fixedName();
    if (this.fixed !== undefined && fixedName !== undefined) {
      const you = this.fixed.id === this.hass?.user?.id ? " (you)" : "";
      return html`<div class="field readout ws-cert-user"><span>${CLIENT_CERT_FOR_TITLE}</span>
          <div class="readout-v ws-cert-for">${fixedName}${you}</div>
        </div>`;
    }
    const users = this.users;
    if (users === undefined || users.length < 2) return nothing;
    const picked = this.userId !== undefined && users.some((u) => u.id === this.userId) ? this.userId : undefined;
    return html`<label class="field ws-cert-user"><span>${CLIENT_CERT_FOR_TITLE}</span>
        <select .value=${live(picked ?? "")} ?disabled=${this.busy !== undefined}
          @change=${(e: Event) => this.pickUser((e.target as HTMLSelectElement).value)}>
          ${picked === undefined ? html`<option value="" disabled selected>${PAIR_USER_PLACEHOLDER}</option>` : nothing}
          ${users.map((u) => html`<option value=${u.id} ?selected=${u.id === picked}>${u.label}</option>`)}
        </select></label>`;
  }

  /** The list: what is held, For, then Replace and Remove or the form; what
   * went wrong or through under it. */
  private renderBody(forRow: ReturnType<ClientCertCard["renderUserMenu"]>) {
    if (this.unsupported) return html`<div class="hint warn">${CLIENT_CERT_UPDATE_TEXT}</div>`;
    if (this.readError !== undefined) {
      return html`${forRow === nothing ? nothing : html`<div class="ws-plain-list">${forRow}</div>`}
        <div class="hint err" role="alert">${this.readError}</div>
        <button class="small ws-cert-retry" ?disabled=${this.reading} @click=${() => void this.read()}>Try again</button>`;
    }
    if (this.status === undefined) {
      return html`<div class="ws-plain-list">
        <div class="field readout"><span>Certificate</span><div class="readout-v">${this.reading ? "Reading…" : ""}</div></div>
        ${forRow}
      </div>`;
    }
    const view = clientCertView(this.status);
    const busy = this.busy !== undefined;
    return html`<div class="ws-plain-list">
        <div class="field readout"><span>Certificate</span>
          <div class="readout-v ws-cert-state ${view.installed ? "on" : ""}"><i class="ws-cert-dot" aria-hidden="true"></i>${view.state}</div>
        </div>
        ${view.fingerprint === undefined ? nothing : html`<div class="field readout"><span>Fingerprint</span>
          <div class="readout-v mono ws-cert-fp" title=${view.fingerprint.full}>${view.fingerprint.short}</div>
        </div>`}
        ${view.added === undefined ? nothing : html`<div class="field readout"><span>Added</span>
          <div class="readout-v ws-cert-added">${view.added}</div>
        </div>`}
        ${forRow}
        ${view.installed && this.askRemove
          ? html`<div class="ws-cert-ask" role="alert">
              <span>${clientCertRemoveAsk(this.otherName())}</span>
              <button type="button" class="small danger" ?disabled=${busy} @click=${() => void this.remove()}>${this.busy === "remove" ? "Removing…" : "Remove"}</button>
              <button type="button" class="small" ?disabled=${busy} @click=${() => { this.askRemove = false; this.update(); }}>Keep</button>
            </div>`
          : view.installed && !this.replacing
          ? html`<div class="row-acts ws-cert-acts">
              <button type="button" class="small" ?disabled=${busy} title="Upload another certificate in place of this one"
                @click=${() => this.setReplacing(true)}>Replace</button>
              <button type="button" class="small danger" ?disabled=${busy}
                @click=${() => { this.askRemove = true; this.error = undefined; this.done = false; this.update(); }}>Remove</button>
            </div>`
          : nothing}
        ${!view.installed || this.replacing ? this.renderForm(view.installed) : nothing}
      </div>
      ${this.error === undefined ? nothing : html`<div class="hint err" role="alert">${this.error}</div>`}
      ${this.done ? html`<div class="hint keep ws-cert-done" role="status">${clientCertSavedNote(this.otherName())}</div>` : nothing}`;
  }

  /** The file, its passphrase and Upload, as rows. `replacing`: a
   * certificate is held, so the form can be put away again. */
  private renderForm(replacing: boolean) {
    const file = this.file;
    const busy = this.busy !== undefined;
    const ready = clientCertCanUpload(file, busy);
    return html`<div class="field ws-cert-file"><span>File</span>
        <div class="row-acts">
          <button type="button" class="small" ?disabled=${busy} title="Choose a .p12 or .pfx file from this device"
            @click=${(e: Event) => (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLInputElement>("input[type=file]")?.click()}>${uiIcon("note")}<span>Choose a file</span></button>
          <input type="file" hidden accept=${CLIENT_CERT_ACCEPT} @change=${(e: Event) => void this.pick(e.target as HTMLInputElement)} />
          <span class="readout-v ws-cert-name">${file === undefined ? "No file chosen" : file.name}</span>
        </div>
      </div>
      <label class="field ws-cert-pass"><span>Passphrase</span>
        <input type="password" autocomplete="off" spellcheck="false" placeholder="None" ?disabled=${busy}
          .value=${live(this.passphrase)}
          @input=${(e: Event) => { this.passphrase = (e.target as HTMLInputElement).value; if (this.error !== undefined) { this.error = undefined; this.update(); } }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key !== "Enter" || e.isComposing) return;
            e.preventDefault();
            void this.upload();
          }} />
      </label>
      <div class="row-acts ws-cert-acts ws-cert-send">
        ${replacing ? html`<button type="button" class="small" ?disabled=${busy} @click=${() => this.setReplacing(false)}>Cancel</button>` : nothing}
        <button type="button" class="small primary" ?disabled=${!ready}
          title=${ready ? clientCertUploadTitle(this.otherName()) : "Choose a .p12 file first"}
          @click=${() => void this.upload()}>${this.busy === "upload" ? "Uploading…" : "Upload"}</button>
      </div>`;
  }
}

/** The card's own rules, added to the Settings page's sheet, and the look
 * the Pairing and security group's two cards share (`ws-plain`, This watch
 * is the other): a small title in sentence case over one rounded inner
 * list, a label at the left of each row and its value or control at the
 * right, hairlines between the rows, and the long words as a muted note
 * under the list. */
export const clientCertStyles = css`
  .ws-body > section.sec.ws-plain, section.sec.ws-plain {
    --wa-col: 0px; margin: 0; padding: 0; overflow: visible; background: none; border: 0; border-radius: 0; box-shadow: none;
  }
  .ws-body > section.sec.ws-plain + section.sec.ws-plain { margin-top: 14px; padding-top: 0; border-top: 0; }
  .sec.ws-plain > .sec-h { height: auto; margin: 0; padding: 0 2px 6px; cursor: default; }
  .sec.ws-plain > .sec-h:hover { background: none; }
  .sec.ws-plain > .sec-h h4 { font-size: 12.5px; font-weight: 600; letter-spacing: 0; text-transform: none; color: var(--wa-soft); }
  .sec.ws-plain > .sec-b { padding: 0; }
  .ws-plain-list {
    border-radius: 14px; overflow: clip; background: var(--wa-card);
    border: 1px solid color-mix(in srgb, var(--wa-ink) 9%, transparent);
  }
  .sec.ws-plain .ws-plain-list > * {
    box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 6px 14px;
    min-height: 44px; margin: 0; padding: 8px 14px; font-size: 13.5px;
  }
  .sec.ws-plain .ws-plain-list > * + * { border-top: 1px solid color-mix(in srgb, var(--wa-ink) 9%, transparent); }
  .sec.ws-plain .ws-plain-list > .field > span:first-child { flex: 0 1 auto; padding: 0; font-size: 13.5px; line-height: 1.35; color: var(--wa-ink); }
  .sec.ws-plain .ws-plain-list > .field > .readout-v {
    flex: 0 1 auto; min-width: 0; padding: 0; font-size: 13px; line-height: 1.4; text-align: right; color: var(--wa-ink);
  }
  .sec.ws-plain .sec-b > .hint.ws-plain-note,
  .sec.ws-plain .sec-b > .hint { margin: 6px 2px 0; padding: 0; font-size: 12px; line-height: 1.45; font-style: normal; color: var(--wa-muted); }
  .sec.ws-plain .sec-b > .hint.err { color: var(--error-color, var(--wa-need)); }
  .sec.ws-plain .sec-b > .hint.warn { color: var(--wa-amber); }
  .sec.ws-plain .sec-b > button.ws-cert-retry { margin: 8px 2px 0; }

  .ws-cert .readout-v.ws-cert-state { display: flex; align-items: center; justify-content: flex-end; gap: 7px; color: var(--wa-muted); }
  .ws-cert .readout-v.ws-cert-state.on { color: var(--wa-ink); }
  /* The one spot of colour: a dot, lit while a certificate is held. */
  .ws-cert-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--wa-line-strong); }
  .ws-cert-state.on .ws-cert-dot { background: var(--wa-hue-green); }
  .ws-cert .readout-v.ws-cert-fp { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .02em; cursor: default; }
  .ws-cert .ws-cert-user > select { flex: 0 1 240px; min-width: 0; }
  /* The file: its name, muted, then Choose a file at the right end. */
  .ws-cert .ws-cert-file .row-acts { flex: 0 1 auto; min-width: 0; display: flex; align-items: center; justify-content: flex-end; flex-wrap: nowrap; gap: 10px; margin: 0; }
  .ws-cert .ws-cert-file .row-acts > button { flex: none; display: inline-flex; align-items: center; gap: 6px; }
  .ws-cert .ws-cert-file .row-acts > button svg.ui-icon { width: 13px; height: 13px; }
  .ws-cert .ws-cert-file .ws-cert-name { order: -1; min-width: 0; font-size: 12.5px; color: var(--wa-muted); overflow-wrap: anywhere; }
  .ws-cert .ws-cert-pass input[type=password] {
    flex: 0 1 260px; width: 260px; min-width: 0; box-sizing: border-box; height: 30px; min-height: 30px; padding: 0 10px;
    font: inherit; font-size: 13px; font-weight: 500; color: var(--wa-ink);
    border: 1px solid var(--wa-line-strong); border-radius: 9px; background-color: var(--wa-field);
    transition: border-color .12s ease-out, box-shadow .12s ease-out;
  }
  .ws-cert .ws-cert-pass input[type=password]:hover:not(:disabled) { border-color: color-mix(in srgb, var(--wa-ink) 34%, var(--wa-card)); }
  .ws-cert .ws-cert-pass input[type=password]:focus-visible { outline: none; border-color: var(--wa-accent); box-shadow: var(--wa-ring); }
  .ws-cert .ws-cert-pass input[type=password]::placeholder { color: color-mix(in srgb, var(--wa-muted) 70%, transparent); }
  /* Upload, Replace and Remove sit at the right end of their row. */
  .sec.ws-plain .ws-plain-list > .row-acts.ws-cert-acts { justify-content: flex-end; flex-wrap: wrap; }
  .sec.ws-plain .ws-plain-list > .ws-cert-ask { flex-wrap: wrap; justify-content: flex-end; font-size: 12.5px; color: var(--wa-ink); }
  .ws-cert-ask > span { flex: 1 1 100%; }
  @container (max-width: 440px) {
    .ws-plain-list > :is(.ws-cert-pass, .ws-cert-user) { flex-wrap: wrap; }
    .ws-cert .ws-cert-pass input[type=password], .ws-cert .ws-cert-user > select { flex: 1 1 100%; width: 100%; }
  }
`;
