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
const group = method("  private renderHomeGroup(");
const row = method("  private renderHomeRow(");
const detail = method("  private renderHomeDetail(");
const hero = method("  private renderDeviceHero(");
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

  it("is a device browser: the side bar of devices, and the picked device beside it", () => {
    expect(home).toContain(`<aside class="hb-side" aria-label="Devices">`);
    expect(home).toContain("const pick = own?.owner ?? homePickOf(devices, this.homePick, (id) => this.ownerOf(id));");
    expect(home).toContain("${all ? this.renderHomeAll() : this.renderHomeDetail(row, column ?? [], own, this.renderDeviceHero(row, groups, elapsed))}");
    expect(method("  private renderHomeAllRow(")).toContain(`<span class="hb-row-name">All devices</span>`);
    // All devices leads the side bar, under the title and + Pair (plan step 6).
    expect(home.indexOf("${this.renderHomeAllRow(devices.length)}")).toBeLessThan(home.indexOf("${groups.map("));
    expect(home.indexOf("<span>Pair</span>")).toBeLessThan(home.indexOf("${this.renderHomeAllRow(devices.length)}"));
    expect(home.indexOf("<span>Pair</span>")).toBeLessThan(home.indexOf("groups.map((g) => this.renderHomeGroup("));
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

  it("has no New complication button, only a small + Pair by the title", () => {
    expect(home).not.toContain("openNewDialog");
    expect(home).not.toContain("New complication");
    expect(home).toContain("<h1>Devices</h1>");
    expect(home).not.toContain("<h1>Home</h1>");
    expect(home).toContain(`aria-label="Pair a device"`);
    expect(home).toContain("@click=${() => this.openPairDialog()}>${uiIcon(\"plus\")}<span>Pair</span></button>");
    expect(home).not.toContain("hb-pair");
  });

  it("says on the sync chip's tooltip what the states cover: the watch app too", () => {
    expect(home).not.toContain("HOME_SYNC_NOTE");
    expect(hero).toContain("pending === undefined ? HOME_SYNC_NOTE");
  });

  it("judges each watch on its watch app records too, for everyone", () => {
    expect(home).toContain("homeDeviceRows(this.homeDevices(), this.watchAppSyncs)");
    // Only the note under the lead reads the person's role; the devices are
    // judged the same for everyone.
    expect(home.replace(/const scope = this\.hass\?\.user\?\.is_admin === false \? html`<p class="home-scope">[^`]*`/, "")).not.toContain("admin");
  });
});

describe("Home's household state", () => {
  it("is no card of its own: each person's box says how their devices stand", () => {
    expect(SOURCE).not.toContain("renderHomeStatus");
    expect(SOURCE).not.toContain("hb-sum");
    expect(group).toContain("const shown = syncPillDevices(g.rows, (id) => this.ownerOf(id), elapsed);");
    expect(group).toContain("const sum = homeGroupSummary(shown.map(syncStateOf), ");
  });
});

describe("Home's device rows", () => {
  it("groups the rows by person, the person in grey and each device in its own color, with their picture where Home Assistant has one", () => {
    expect(home).toContain("const groups = homeGroups(this.people(), devices);");
    expect(group).toContain(`const color = "var(--wa-hue-grey)";`);
    expect(row).toContain("const color = this.deviceColorOf(d.id);");
    expect(group).toContain("<img src=${g.person.picture}");
    expect(group).toContain("this.renderHomeRow(d, d.id === pick, elapsed)");
    expect(method("  private people(): Person[] {")).toContain("peopleOf(this.owners, this.haPersonsFor.persons)");
    expect(SOURCE).not.toContain("peopleOf(this.owners)");
  });

  it("reads the counts from the same summary as the watch app's state, an iPhone's pages too", () => {
    const load = method("  private async loadWatchAppSync(again: boolean) {");
    expect(load).toContain("const phones = this.rowPhones.map((p) => p.owner_watch_id);");
    expect(load).toContain("const key = watchAppSyncKey([...watches, ...phones]);");
    expect(load).toContain("counts = summaryCounts(summary, [...watches, ...phones]);");
    expect(load).toContain("this.watchCounts = counts;");
  });

  it("picks its device, saying what it holds and when it was heard from", () => {
    expect(row).toContain(`aria-pressed=\${on ? "true" : "false"}`);
    expect(row).toContain("@click=${() => this.openHomeDevice(d.id, gone)}");
    expect(row).toContain("homeRowSub(d.kind, held, heard, this.homePageCount(d))");
    // Its outline says watch or phone, and its kind is under its name (mock D1).
    expect(row).toContain("${deviceShape(d.kind, isPadOwner(owner))}");
    expect(row).toContain(`<span class="hb-row-kind">\${formWords(platformModel(platformOf(owner ?? { device_kind: d.kind })), owner?.form)}</span>`);
  });

  it("marks a watch that could not use the last save in red, and an asleep one in grey with how long", () => {
    expect(row).toContain(`const state = gone ? "" : asleep ? "asleep" : rejected ? "rejected" : d.sync;`);
    expect(row).toContain("syncRowWords(device)");
    // One line a row: the asleep words go in its tip, with what it holds.
    expect(row).toContain("asleep ? `${homeRowSub(d.kind, held, undefined, this.homePageCount(d))}, ${asleepRowWords(device)}`");
    expect(row).toContain(`<span class="hb-row-word \${word.tone}">\${word.text}</span>`);
  });
});

describe("Home's picked device", () => {
  it("draws the device on its stage with its own complications on its face", () => {
    expect(hero).toContain("const face = gone ? undefined : this.homeFace(ownerId, row.kind);");
    expect(hero).toContain("homeWatchArt(`pick-${row.id}`, held, row.sync, face)");
    expect(hero).toContain("(isPadOwner(owner) ? homePadArt : homePhoneArt)(`pick-${row.id}`, held, row.sync, face)");
    expect(hero).toContain("const held = owner?.complication_count ?? 0;");
    const face = method("  private homeFace(ownerId: string, kind: \"watch\" | \"iphone\"): HomeFace | undefined {");
    expect(face).toContain("this.previewIsCurrent(preview, record)");
    expect(face).toContain("this.cardPictures.urlFor(key, cardPreviewAddress(ownerId, record.id, record.revision))");
    // Only as many pictures as the face has room for are asked for, and only
    // an iPhone stands Home Screen widgets on its face.
    expect(face.indexOf("if (!room) continue;")).toBeLessThan(face.indexOf("this.cardPictures.urlFor("));
    expect(face).toContain("circles.length + corners.length < 3");
    expect(face).toContain(`const widget = kind === "iphone" &&`);
    expect(face).toContain("widgets.length < 4");
  });

  it("names the device, its owner and its sync state at the top of its column, with no count buttons", () => {
    expect(hero).toContain(`<div class="hb-dstage"><div class="hb-device" aria-hidden="true">\${art}</div></div>`);
    expect(hero).toContain("<h2>${row.name}</h2>");
    expect(hero).toContain("${[whose, ...facts].map((f) => html`<span>${f}</span>`)}");
    expect(hero).not.toContain("hb-call");
    expect(home).toContain("this.renderDeviceHero(row, groups, elapsed))}");
  });

  it("slides a newly picked device in, unless the person asks for less motion", () => {
    const slide = method("  private animateHomePick() {");
    expect(slide).toContain(`(prefers-reduced-motion: reduce)`);
    expect(slide).toContain("before === undefined || before === shown");
    expect(detail).toContain("data-pick=${ownerId}");
    expect(SOURCE).toContain(`if (tabOfRoute(this.route) === "home") this.animateHomePick();`);
  });

  it("reads an iPhone's pages count on a home with phone pages", () => {
    const load = method("  private async loadDeviceCounts(ownerId: string) {");
    expect(load).toContain(`: device === "iphone" && this.phonePages ? ["pages", "status_pages"] : [];`);
  });

  it("has no previous and next arrows: the list of devices stays in view beside the column", () => {
    expect(detail).not.toContain(`aria-label="Previous device"`);
    expect(hero).not.toContain(`aria-label="Next device"`);
  });

  it("says Not synced, in red, for a watch that could not use the last save, and Asleep in grey", () => {
    expect(hero).toContain(`const state = asleep ? "asleep" : rejected ? "rejected" : row.sync;`);
    expect(hero).toContain(`<span class="hb-dstate \${state}" title=\${chipTitle}>`);
    expect(hero).toContain(`const words = asleep ? "Asleep" : syncShortWords(device)?.text ?? syncRowWords(device);`);
    expect(hero).toContain("const syncSub = rejected && !asleep ? attentionText(row, undefined) : undefined;");
  });

  it("shows the device's page beside the list of devices, with no tabs (mock A5, 2026-12-19)", () => {
    expect(detail).not.toContain("renderDeviceOwnRow(");
    expect(home).toContain("const column = all ? undefined : this.deviceColumnFor(row, own);");
    expect(home).not.toContain("hb-col");
    expect(home.indexOf(`<aside class="hb-side"`)).toBeLessThan(home.indexOf(`<section class="hb-main"`));
    // A phone shows one pane at a time: the list, or the device. The way
    // back shows the list without a move of address: the bare Devices
    // address always names the picked device.
    expect(home).toContain(`const at = this.homeListShown ? "at-list" : all || named ? "at-main" : "at-list";`);
    expect(detail).toContain("this.homeListShown = true;");
    expect(detail).toContain("const onGo = (path: string) => { this.pickWatch(ownerId); this.goTo(path); };");
    expect(SOURCE).not.toContain("renderDevicePageTabs(");
    // A Settings group opens inside the Settings card, on the device's page.
    expect(detail).not.toContain("db-back");
    expect(detail).toContain("closePath: overviewPath,");
    expect(column).toContain("settingsGroups: groups,");
    expect(SOURCE).not.toContain("private homeOwnGroup(");
  });

  it("lists Settings and Setup as one card with one search and a persistent save bar", () => {
    expect(detail).toContain("renderDeviceSettingsCard(deviceSettingsGroups(settingsRows), href, onGo, this.watchSettings.renderSearch(), {");
    expect(detail).toContain("const settingsRows = deviceSettingsRows(column);");
    expect(detail).toContain(`const settingsPath = settingsGroupPath(ownerId, "overview", row.kind === "iphone");`);
    expect(detail).toContain("this.watchSettings.renderSearch()");
    expect(detail).toContain("this.watchSettings.renderNotice()");
    expect(detail).toContain("end: ownEnd,");
    expect(detail).toContain(`<h3 class="hb-ask-h">Remove “\${row.name}”?</h3>`);
  });

  it("copies the device's own address, saying so in the toast", () => {
    expect(hero).toContain("void this.copyDeviceAddress(ownerId, row.name)");
    const copy = method("  private async copyDeviceAddress(");
    expect(copy).toContain("panelUrl(this.route, devicePath(ownerId),");
    expect(copy).toContain("await copyPlainText(url)");
  });

  it("lists what is on the device in its order, each line with Edit and each group with Open in (plan step 6)", () => {
    // The Overview shows all of it: the column has no row for one part alone.
    expect(detail).toContain("${this.renderDeviceBoard(row, settingsCard)}");
    expect(detail).not.toContain("hb-doors");
    // Pages first on their stage, Settings under them, then the
    // complications or widgets, then Status pages and Menus, each a card of
    // pictures (mock A6).
    const board = method("  private renderDeviceBoard(");
    expect(board).toContain(`this.renderHomeLineup(row, { kinds: ["pages"], look: "shelf" })`);
    expect(board).toContain(`this.renderHomeLineup(row, { kinds: ["status_pages"], look: "shelf" })`);
    expect(board).toContain(`this.renderHomeLineup(row, { kinds: ["menus"], look: "shelf" })`);
    expect(board).toContain(`renderLineupGroup(this.homeCompGroup(row), true, "shelf")`);
    expect(board.indexOf("db-stage")).toBeLessThan(board.indexOf("${settings}"));
    expect(board.indexOf("${settings}")).toBeLessThan(board.indexOf("db-comps"));
    expect(board.indexOf("db-comps")).toBeLessThan(board.indexOf("${status}"));
    expect(board.indexOf("${status}")).toBeLessThan(board.indexOf("${menus}"));
    const lineup = method("  private renderHomeLineup(row: HomeDeviceRow, part?: {");
    expect(lineup).toContain("this.goTo(libraryItemPath(kind, id, ownerId));");
    // The editor's way back comes to this part again, by the device's name.
    expect(lineup).toContain(`this.editBack = { key: \`\${kind}:\${id}:\${ownerId}\`, path: devicePartPath(ownerId, kind === "status_pages" ? "status-pages" : kind), label: row.name };`);
    expect(lineup).toContain("onChange: (kind) => { noteBoardFocus(kind, ownerId); this.goTo(listFocusPath(listOf(kind), ownerId)); },");
    const comps = method("  private homeCompGroup(row: HomeDeviceRow): LineupGroup {");
    expect(comps).toContain(`onClick: () => void this.openDeviceList(ownerId, "all")`);
    expect(comps).toContain(`label: "Open in Complications"`);
    expect(comps).toContain(`label: row.kind === "watch" ? "New complication" : "New widget"`);
    expect(comps).toContain("onClick: () => void this.newComplicationOn(ownerId)");
    // The board focused on the device (plan step 5), after closing a design
    // open in the editor; Cards, if picked, opens on that device's tab.
    const list = method("  private async openDeviceList(");
    expect(list).toContain("this.pickerFilter = filter;");
    expect(list).toContain("this.pickPickerTab(ownerId);");
    expect(list).toContain("if (this.draft?.dirty && !this.confirmDiscard()) return;");
    expect(list).toContain("this.goTo(listFocusPath(COMPLICATIONS_PATH, ownerId));");
    const count = method("  private homeTileCount(");
    expect(count).toContain("this.watchCounts.get(d.id)?.[t.count]");
  });

  it("has no New complication button", () => {
    expect(detail).not.toContain("openNewDialog");
  });

  it("reads a watch's counts when it is picked, when the summary has none, dropping a late reply", () => {
    expect(open).toContain("void this.loadDeviceCounts(ownerId);");
    const load = method("  private async loadDeviceCounts(ownerId: string) {");
    expect(load).toContain("watchConfigCount(kind, record.document)");
    expect(load).toContain("this.watchCounts.has(ownerId)");
    expect(load).toContain("if (this.homePick !== ownerId) return;");
  });

  it("opens on its Remove step when asked, never with the browser's own confirm", () => {
    expect(open).toContain("this.deviceForgetAsk = forget;");
    expect(home).not.toContain("confirm(");
    expect(detail).not.toContain("confirm(");
  });

  it("offers Remove to everyone, last in the ··· menu, behind a second step", () => {
    expect(detail).not.toContain("is_admin");
    expect(detail).toContain("const askRemove = () => { this.deviceForgetAsk = true; this.deviceForgetError = undefined; stopRename(); this.stopAddressEdit(); };");
    expect(hero).toContain("@click=${moreRun(askRemove)}>${uiIcon(\"delete\")}<span>Remove device…</span></button>");
    expect(hero.indexOf("Copy device address")).toBeLessThan(hero.indexOf("Remove device…</span></button>`}"));
    expect(detail).toContain("@click=${() => void this.forgetDeviceNow(ownerId)}");
    expect(detail).toContain(`\${this.deviceForgetAsk ? html\`<h3 class="hb-ask-h">Remove “\${row.name}”?</h3>\${ask}\` : gone ? goneNote : nothing}`);
  });

  it("renames the device through the integration, from its ··· menu, for everyone", () => {
    expect(detail).not.toContain("mayRename");
    expect(hero).toContain("${!this.deviceForgetAsk && !renaming && !gone");
    expect(hero).toContain("@click=${moreRun(() => this.startDeviceRename(ownerId))}>${uiIcon(\"note\")}<span>Rename…</span></button>");
    expect(detail).toContain("void this.renameDeviceNow(ownerId);");
    expect(method("  private startDeviceRename(ownerId: string) {")).toContain(`".hb-detail input.dev-rename-in"`);
    const save = method("  private async renameDeviceNow(ownerId: string) {");
    expect(save).toContain("await renameDevice(this.hass, ownerId, name === \"\" ? null : name);");
    expect(save).toContain("await this.loadOwners();");
  });

  it("lets Escape leave the name field", () => {
    expect(detail).toContain(`if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); stopRename(); }`);
  });

  it("reads the devices and lists again after a Remove, picks the device heard from last, and another complications device when it was the open one", () => {
    const forget = method("  private async forgetDeviceNow(ownerId: string) {");
    expect(forget).toContain("await forgetDevice(this.hass, ownerId);");
    expect(forget).toContain("if (this.ownerId === ownerId && this.draft?.dirty && !this.confirmDiscard()) return;");
    expect(forget).toContain("this.homePick = undefined;");
    expect(forget).toContain("this.ownerId = undefined;");
    expect(forget).toContain("await this.loadOtherLists();");
  });

  it("offers only Remove for a device whose Home Assistant user was deleted", () => {
    expect(row).toContain("const gone = userGone(owner);");
    expect(row).toContain("this.openHomeDevice(d.id, gone)");
    expect(detail).toContain("const gone = userGone(owner);");
    const note = between(detail, "const goneNote = html`", "</div>`;");
    expect(note).toContain("${USER_GONE_TEXT}.");
    expect(note).toContain("@click=${askRemove}");
    expect(hero).toContain("${!this.deviceForgetAsk && !renaming && !gone");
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

  it("pushes the address on a press on the tab, and never when it came from the address", () => {
    expect(open).toContain(`if (move && tabOfRoute(this.route) === "home") this.goTo(devicePath(ownerId));`);
    expect(settle).toContain("this.openHomeDevice(next.pick, false, false);");
    expect(method("  private openHomeAll() {")).toContain("this.goTo(devicePath(DEVICES_ALL));");
  });
});

describe("coming back to Home", () => {
  it("reads the other devices' lists again, so its count is current", () => {
    const will = method("  protected override willUpdate(changed");
    const back = between(will, `if (changed.has("route") && tabOfRoute(this.route) === "home"`, "}");
    expect(back).toContain(`tabOfRoute(changed.get("route") as PanelRoute | undefined) !== "home"`);
    expect(back).toContain("void this.loadOtherLists();");
  });

  it("reads the watch app records on the way into Home, and when the watches change", () => {
    const will = method("  protected override willUpdate(changed");
    const back = between(will, `if (changed.has("route") && tabOfRoute(this.route) === "home"`, "}");
    expect(back).toContain("void this.loadWatchAppSync(true);");
    // On every tab: the top bar's sync pill gives the verdict everywhere.
    expect(will).toContain(`if (changed.has("owners")) void this.loadWatchAppSync(false);`);
    const load = method("  private async loadWatchAppSync(again: boolean) {");
    expect(load).not.toContain("is_admin");
    expect(load).toContain("const summary = await fetchWatchConfigSummary(hass);");
    expect(load).toContain("next = summaryWatchAppSyncs(summary, watches, phones);");
    expect(load).toContain("if (!summaryUnknown(err)) {");
    expect(load.indexOf("fetchWatchConfigSummary")).toBeLessThan(load.indexOf("readWatchAppSync((kind) => fetchWatchConfig(hass, id, kind))"));
    expect(load).toContain("if (run !== this.watchAppSyncRun) return;");
    expect(load).toContain("if (!again && key === this.watchAppSyncFor) return;");
    expect(load).toContain("counts = summaryCounts(summary, [...watches, ...phones]);");
    expect(load).toContain("this.watchCounts = counts;");
  });
});

describe("Home's Pair a device dialog", () => {
  it("opens from the side bar's button for everyone; a home with no devices pairs in its welcome", () => {
    expect(home).not.toContain("home-device-add");
    expect(home).toContain("@click=${() => this.openPairDialog()}>${uiIcon(\"plus\")}<span>Pair</span></button>");
    expect(home).toContain("const pair = this.pairOpen ? this.renderPairDialog() : nothing;");
  });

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

  it("closes on a new iPhone, picked on Home with Paired in green", () => {
    const at = SOURCE.indexOf("private homePair = new PairWatchCard(");
    const made = SOURCE.slice(at, SOURCE.indexOf("});", at));
    expect(made).toContain("if (stale() || !this.pairOpen || this.ownerOf(watchId) === undefined) return;");
    const order = ["this.closePairDialog();", "this.openHomeDevice(watchId);", "this.devicePaired = watchId;"]
      .map((line) => made.indexOf(line));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // Picking any device drops the line.
    expect(open).toContain("this.devicePaired = undefined;");
    expect(detail).toContain(`\${this.devicePaired === ownerId ? html\`<div class="dev-paired" role="status">`);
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
