// Home's drawing and its doors, read from the panel's source, since no test
// mounts the panel. What Home lists and how it looks is tested in home.test.ts;
// the links' shared watch in panel-watch-source.test.ts.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE = readFileSync(join(__dirname, "..", "src", "panel.ts"), "utf8");

/** The body of a method, from its signature to the next method at the same
 * indent. */
function method(signature: string): string {
  const at = SOURCE.indexOf(signature);
  if (at < 0) throw new Error(`no ${signature}`);
  const end = SOURCE.indexOf("\n  }\n", at);
  return SOURCE.slice(at, end);
}

/** The part of `text` from `from` up to the next `to` after it. */
function between(text: string, from: string, to: string): string {
  const at = text.indexOf(from);
  if (at < 0) throw new Error(`no ${from}`);
  const end = text.indexOf(to, at + from.length);
  if (end < 0) throw new Error(`no ${to} after ${from}`);
  return text.slice(at, end);
}

const home = method("  private renderHome(own?: DevicePageTab) {");
const column = method("  private deviceColumnFor(");
const open = method("  private openHomeDevice(ownerId: string, forget = false, move = true) {");

describe("Home's page", () => {
  it("is the devices alone: no Watch app card, no complications card, no recent designs", () => {
    expect(SOURCE).not.toContain("renderHomeWatch");
    expect(home).not.toContain("home-recent");
    expect(home).not.toContain("renderStartCard(");
    expect(home).not.toContain("home-screens");
    expect(SOURCE).not.toContain("private startRecent(");
  });

  it("tells a person who is not an administrator that the list shows only their devices", () => {
    expect(home).toContain(`const scope = this.hass?.user?.is_admin === false ? html\`<p class="home-scope">You see the devices paired to you. Ask an administrator if yours is missing.</p>\` : nothing;`);
    expect(home).toContain("${lead}${scope}");
  });

  it("says Loading… while the devices load, so the welcome never flashes up", () => {
    expect(home).toContain("const loading = !this.linkReady && this.owners.length === 0;");
    expect(home).toContain("if (!failed && !loading && devices.length === 0) return html`${error}${this.renderHomeWelcome(scope)}${pair}`;");
    expect(home).toContain("${failed ? this.renderNotReady() : html`<p class=\"home-empty\">Loading…</p>`}");
  });
});

describe("Home's picked device", () => {
  it("opens on its Remove step when asked, never with the browser's own confirm", () => {
    expect(open).toContain("this.deviceForgetAsk = forget;");
    expect(home).not.toContain("confirm(");
  });

  it("reads the devices and lists again after a Remove, picks the device heard from last, and another complications device when it was the open one", () => {
    const forget = method("  private async forgetDeviceNow(ownerId: string) {");
    expect(forget).toContain("await forgetDevice(this.hass, ownerId);");
    expect(forget).toContain("if (this.ownerId === ownerId && this.draft?.dirty && !this.confirmDiscard()) return;");
    expect(forget).toContain("this.homePick = undefined;");
    expect(forget).toContain("this.ownerId = undefined;");
    expect(forget).toContain("await this.loadOtherLists();");
  });
});

describe("each device's own address", () => {
  const settle = method("  private settleHomeAddress() {");

  it("reads the address on every move and once the device list is in", () => {
    const will = method("  protected override willUpdate(changed");
    expect(will).toContain(`if ((changed.has("route") || changed.has("owners")) && listed) this.settleHomeAddress();`);
    // After the leave question, which may put the address back.
    expect(will.indexOf("this.settleHomeAddress()")).toBeGreaterThan(will.indexOf("this.leaveScreenFor(this.route, from)"));
    // Never from a hidden panel, whose address is another page's now.
    expect(settle).toContain("if (!this.isConnected || this.route === undefined) return;");
    expect(settle).toContain(`if (tabOfRoute(this.route) !== "home") return;`);
    expect(settle).toContain("if (next.rewrite !== undefined) this.goTo(next.rewrite, true);");
  });
});

describe("coming back to Home", () => {
  it("reads the other devices' lists again, so its count is current", () => {
    const will = method("  protected override willUpdate(changed");
    const back = between(will, `if (changed.has("route") && tabOfRoute(this.route) === "home"`, "}");
    expect(back).toContain(`tabOfRoute(changed.get("route") as PanelRoute | undefined) !== "home"`);
    expect(back).toContain("void this.loadOtherLists();");
  });
});

describe("Home's Pair a device dialog", () => {
  it("closes, withdrawing an open QR code, when the panel leaves the page", () => {
    expect(method("  override disconnectedCallback() {")).toContain("this.closePairDialog();");
    expect(method("  private renderPairDialog() {")).toContain(`aria-label="Pair a device"`);
  });

  it("draws the Settings page's own pairing card, starting afresh on each opening", () => {
    expect(SOURCE).toContain(`import { PairWatchCard, renderPairNext } from "./watch-pair-view.js";`);
    expect(method("  private openPairDialog() {")).toContain(`this.homePair.open(this.hass, { mode: "choose" });`);
    expect(method("  private closePairDialog() {")).toContain("this.homePair.close();");
    const dialog = method("  private renderPairDialog() {");
    expect(dialog).toContain(`<dialog class="xf pair-dialog"`);
    expect(dialog).toContain("const close = () => this.closePairDialog();");
    expect(dialog).toContain(`aria-label="Pair a device" @close=\${close}>`);
    expect(dialog).toContain("this.homePair.render({ bare: true })");
  });

  it("adds a device paired there to the device list, and makes a watch the shared watch", () => {
    const at = SOURCE.indexOf("private homePair = new PairWatchCard(");
    const made = SOURCE.slice(at, SOURCE.indexOf("});", at));
    expect(made).toContain("await this.loadOwners();");
    expect(made).toContain(`if (kind === "watch") this.pickWatch(watchId);`);
    expect(made).toContain(`else if (isPhoneId(this.owners, watchId)) this.pickPhone(watchId);`);
    // Opened from the iPhone app, the dialog closes and no sheet opens.
    expect(made.indexOf(`if (tabOfRoute(this.route) !== "home") return;`)).toBeGreaterThan(made.indexOf("this.closePairDialog();"));
    expect(made.indexOf(`if (tabOfRoute(this.route) !== "home") return;`)).toBeLessThan(made.indexOf("this.openHomeDevice(watchId);"));
  });

  it("keeps a watch just paired in the dialog, saying what next, until it closes", () => {
    const at = SOURCE.indexOf("private homePair = new PairWatchCard(");
    const made = SOURCE.slice(at, SOURCE.indexOf("});", at));
    const watch = made.indexOf(`if (kind === "watch") {\n      this.pairNext = watchId;\n      // Its addresses, for the what next's third step.\n      void this.loadDeviceAddresses(watchId);\n      return;\n    }`);
    expect(watch).toBeGreaterThan(made.indexOf("if (stale() || !this.pairOpen"));
    expect(watch).toBeLessThan(made.indexOf("this.closePairDialog();"));
    expect(method("  private openPairDialog() {")).toContain("this.pairNext = undefined;");
    expect(method("  private closePairDialog() {")).toContain("this.pairNext = undefined;");
    const dialog = method("  private renderPairDialog() {");
    expect(dialog).toContain("this.renderPairNextBody(this.pairNext)");
    expect(dialog).toContain("<span>${this.homePair.subtitle}</span>");
    const next = method("  private renderPairNextBody(watchId: string) {");
    // New page: the Pages board focused on this watch, the way Home's doors go.
    expect(next).toContain(`const path = deviceListPath("pages", watchId)!;`);
    expect(next).toContain("this.pickWatch(watchId);\n        this.goTo(path);");
    expect(next).toContain("this.goTo(COMPLICATIONS_PATH);");
    expect(next).toContain(`this.homePair.open(this.hass, { mode: "choose" });`);
    // The sync word is Home's own row, which Home keeps current.
    expect(next).toContain("homeDeviceRows(this.homeDevices(), this.watchAppSyncs)");
    expect(next).toContain("status: pairNextStatus(row),");
  });
});

describe("the doors to a device's complications", () => {
  it("opens the Complications tab on every complication, closing a design with nothing unsaved", () => {
    expect(method("  private openTab(tab: PanelTab) {")).toContain(`if (tab === "complications") this.showAllComplications();`);
    const all = method("  private showAllComplications() {");
    expect(all).toContain("this.setTabMemory(pickTab(this.tabMemory, ALL_DEVICES));");
    expect(all).toContain(`this.pickerFilter = "all";`);
    expect(all).toContain("if (d !== undefined && !d.dirty && d.baseRevision !== null) void this.closeToList();");
  });
});

describe("the Devices tab's wiring", () => {
  const facts = between(SOURCE, "const gone = userGone(owner);", "\n  }\n");
  const notes = method("  private renderFrontNotes(row: HomeDeviceRow) {");
  const settings = method("  private renderFrontSettings(");

  it("hands the page what each device's buttons do", () => {
    for (const act of ["onRename: (ownerId, name) => this.renameDeviceNow(ownerId, name),", "this.deviceForgetAsk = true;", "void this.copyDeviceAddress(ownerId,", "onPair: () => this.openPairDialog(),", "void this.newComplicationOn(ownerId)"]) {
      expect(SOURCE, act).toContain(act);
    }
  });

  it("says how a device stands: its user gone, asleep, a save it could not use, or up to date", () => {
    for (const words of ["`${USER_GONE_TEXT}.`", "`Asleep. Not seen for ${days}.`", "`${attentionText(row, undefined)}.`", "`Up to date."]) expect(facts, words).toContain(words);
  });

  it("asks before it removes a device, and offers only that once its user is gone", () => {
    expect(notes).toContain("if (this.deviceForgetAsk) {");
    expect(notes).toContain("This cannot be undone.");
    expect(notes).toContain("if (userGone(owner)) {");
    expect(notes).toContain("<b>Paired successfully.</b>");
  });

  it("keeps a phone's addresses in Connection, or on the page of one with no such setting", () => {
    expect(settings).toContain(`const showAddresses = iphone && (hasConnection ? open && group === "connection" : !open || group === "pairing");`);
  });
});
