// The panel's wiring of the Watch app's shared watch and its row, and of the
// iPhone app's shared iPhone and its row, read from its source, since no test
// mounts the panel. The rules themselves are tested in watch-pick,
// watch-row, phone-pages, watch-shell-mode and watch-settings-shell.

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

const count = (text: string, part: string) => text.split(part).length - 1;

describe("the panel's shared watch", () => {
  it("works it out from the address, the remembered pick and today's choice, never storing the complications device", () => {
    const get = method("  private get sharedWatch()");
    expect(get).toContain("resolveWatchPick(this.rowWatches, {");
    expect(get).toContain("route: watchRouteOwner(this.route),");
    expect(get).toContain("saved: this.watchPick,");
    expect(get).toContain("fallback: this.ownerId,");
    expect(SOURCE).not.toMatch(/watchPick = this\.ownerId/);
    expect(SOURCE).not.toMatch(/rememberWatch\(this\.ownerId/);
  });

  it("offers the watches alone in the Watch app, and the iPhones in the iPhone app only on a home with phone pages", () => {
    expect(method("  private get rowWatches()")).toContain("return settingsWatches(this.owners);");
    expect(method("  private get rowPhones()")).toContain("return this.phonePages ? iphoneDevices(this.owners) : [];");
    const phone = method("  private get sharedPhone()");
    expect(phone).toContain("if (phones.length === 0 && (this.linkReady || this.owners.length > 0)) return undefined;");
    expect(phone).toContain("resolveWatchPick(phones, { route: iphoneRouteOwner(this.route), saved: this.phonePick, fallback: undefined });");
    const load = method("  private async loadOwners() {");
    expect(load).toContain("this.phonePages = phonePagesOn(reply.capabilities);");
    expect(load.indexOf("this.phonePages =")).toBeLessThan(load.indexOf("this.owners = reply.owners;"));
  });

  it("remembers it per browser, read once on connect", () => {
    expect(method("  override connectedCallback() {")).toContain("this.watchPick = loadWatchPick(() => window.localStorage);");
    expect(method("  private rememberWatch(")).toContain("saveWatchPick(() => window.localStorage, watchId);");
    expect(method("  override connectedCallback() {")).toContain(`this.phonePick = loadWatchPick(() => window.localStorage, "iphone");`);
    expect(method("  private rememberPhone(")).toContain(`saveWatchPick(() => window.localStorage, phoneId, "iphone");`);
  });

  it("makes a watch the address names the remembered one", () => {
    const will = method("  protected override willUpdate(changed");
    expect(will).toContain(`if (changed.has("route") || changed.has("owners") || changed.has("phonePages")) {`);
    expect(will).toContain("adoptRouteWatch(this.watchPick, watchRouteOwner(this.route), this.rowWatches)");
    expect(will).toContain("this.rememberWatch(next)");
    expect(will).toContain("adoptRouteWatch(this.phonePick, iphoneRouteOwner(this.route), this.rowPhones)");
    expect(will).toContain("this.rememberPhone(phone)");
  });

  it("moves an old Watch app address that names an iPhone to the iPhone app, in place, before anything reads the route", () => {
    const will = method("  protected override willUpdate(changed");
    const at = will.indexOf("const to = iphoneAddressFor(this.route, this.owners, this.phonePages);");
    expect(at).toBeGreaterThan(0);
    expect(will.slice(at, at + 160)).toContain("if (to !== undefined) this.goTo(to, true);");
    expect(at).toBeLessThan(will.indexOf("this.watchSettings.show("));
    expect(at).toBeLessThan(will.indexOf("adoptRouteWatch("));
  });

  it("moves the address with a pick on a watch screen, in place, and hands an iPhone to the iPhone app's pick", () => {
    const pick = method("  private pickWatch(");
    expect(pick).toContain("this.rememberWatch(watchId);");
    expect(pick).toContain("this.goTo(watchScreenPath(screen, watchId), true)");
    expect(pick.indexOf("this.pickPhone(watchId);")).toBeLessThan(pick.indexOf("this.rememberWatch(watchId);"));
    const phone = method("  private pickPhone(");
    expect(phone).toContain("this.rememberPhone(phoneId);");
    expect(phone).toContain("this.goTo(iphoneScreenPath(screen, phoneId), true)");
  });
});

describe("the watch screens under the row", () => {
  const tab = method("  private renderTab() {");
  const screens = method("  private renderWatchScreen(");
  const call = (view: string) => {
    const at = screens.indexOf(`return ${view}({`);
    expect(at, view).toBeGreaterThan(0);
    return screens.slice(at, screens.indexOf("});", at));
  };

  it("puts every watch screen under the Watch app row, handed the shared watch, and every iPhone app screen under its own row, handed the shared iPhone", () => {
    expect(tab).toContain("if (screen !== undefined) return this.withWatchRow(this.renderWatchScreen(screen.id, this.sharedWatch));");
    // The Home map has its own tab and draws its own bar: no row over it.
    // HTTP actions and Camera framing draw their own bar too.
    const homeMap = 'if (screen?.id === "home-map" || screen?.id === "http-actions" || screen?.id === "cameras") return this.renderWatchScreen(screen.id, this.sharedWatch);';
    expect(tab).toContain(homeMap);
    expect(tab.indexOf(homeMap)).toBeLessThan(tab.indexOf("if (screen !== undefined) return this.withWatchRow("));
    expect(tab).toContain(`if (tab === "iphone") return this.withIphoneRow(this.renderIphoneScreen());`);
    const iphone = method("  private renderIphoneScreen() {");
    expect(iphone).toContain("return this.renderWatchScreen(screen.id, phone);");
    expect(iphone).toContain("const phone = this.sharedPhone;");
    expect(iphone).toContain("const screen = iphoneScreenOf(this.route);");
  });

  it("hands each of the two that follow a device the device it is drawn for, in the shell's mode, with no Watch settings button of their own", () => {
    for (const view of ["renderWatchVoiceView", "renderWatchRoomsView"]) {
      const body = call(view);
      expect(body, view).toContain("ownerId: owner,");
      expect(body, view).toContain("shell: true,");
      expect(body, view).toContain("actions: nothing,");
      expect(body, view).toContain("dialogs: nothing,");
    }
    expect(count(screens, "ownerId: owner,")).toBe(2);
    // A device's Pages, Status pages and Menus are its column on the board
    // (plan step 4), and the old Control Center and Complications screens
    // are its column on the Complications board: their addresses move
    // there, and draw no editor.
    for (const id of ["pages", "menus", "status-pages", "watch-complications", "control-center"]) expect(screens).toContain(`case "${id}":`);
    expect(screens).not.toContain("renderWatchPagesView");
    expect(method("  private boardAddressFor(")).toContain("deviceListPath(screen.id, watch !== undefined ? this.sharedWatch : this.sharedPhone)");
    expect(screens).not.toContain("watchSettings.renderButton");
    expect(screens).not.toContain("watchSettings.render(");
    expect(SOURCE).not.toContain("watchOnlyOwner");
    expect(SOURCE).not.toContain("watchOnlyFallback");
    expect(tab).not.toMatch(/RouteOwner\(this\.route\) \?\? this\.ownerId/);
  });

  it("lets Rooms open an iPhone on a home with phone pages, and no other screen that follows a device", () => {
    expect(call("renderWatchRoomsView")).toContain("phones: this.phonePages,");
    // Rooms, and the Home map's checklist, which lists the iPhones it can
    // put a map page on; neither follows a device.
    expect(count(screens, "phones: this.phonePages,")).toBe(2);
    expect(call("renderHomeMapView")).toContain("phones: this.phonePages,");
    expect(method("  private withWatchRow(")).toContain("phones: this.phonePages,");
  });

  it("draws the iPhone app's row for the iPhones, with Pair an iPhone opening Home's Pair a device", () => {
    const row = method("  private withIphoneRow(");
    expect(row).toContain("watch: this.sharedPhone,");
    expect(row).toContain("iphone: true,");
    expect(row).toContain("onPick: (deviceId) => this.pickRowDevice(deviceId),");
    expect(row).toContain("onPair: () => this.openPairDialog(),");
    expect(row).toContain("${this.pairOpen ? this.renderPairDialog() : nothing}");
  });

  it("moves a pick of the other kind to the same screen on it, else its Settings, in place", () => {
    const pick = method("  private pickRowDevice(");
    expect(pick).toContain("if (iphone) this.pickPhone(deviceId);");
    expect(pick).toContain("else this.pickWatch(deviceId);");
    expect(pick).toContain("this.goTo(deviceScreenPath(kind, rowHasScreen(shown, kind) ? shown : WATCH_SETTINGS_SCREEN, deviceId), true);");
    expect(method("  private withWatchRow(")).not.toContain("onList");
    expect(method("  private withIphoneRow(")).toContain("phones: this.phonePages,");
  });

  it("waits for the device list on the iPhone app, then says how to pair an iPhone in a home with none", () => {
    const iphone = method("  private renderIphoneScreen() {");
    expect(iphone.indexOf("if (!this.linkReady && this.owners.length === 0) {")).toBeLessThan(iphone.indexOf("const phone = this.sharedPhone;"));
    expect(iphone).toContain("if (phone === undefined || screen === undefined) {");
    expect(iphone).toContain('<h2>${generalCopy("No iPhone yet", "No phone yet")}</h2>');
    expect(iphone).toContain("@click=${() => this.openPairDialog()}");
    expect(iphone).not.toMatch(/ - |\u2013|\u2014/);
  });

  it("puts HTTP actions under the row too, handed no watch, as every watch shares it", () => {
    const body = call("renderWatchHttpActionsView");
    expect(body).toContain("hass: this.hass, owners: this.owners, narrow: this.narrow, icons: this.icons, iconsTick: this.iconsTick,");
    expect(body).not.toContain("ownerId");
    expect(body).not.toMatch(/\bwatch\b/);
    expect(body).not.toContain("shell:");
  });

  it("puts Cameras under the row too, handed no watch and no owners, as the framing is the camera's", () => {
    const body = call("renderWatchCamerasView");
    expect(body).toContain("hass: this.hass, narrow: this.narrow,");
    expect(body).not.toContain("ownerId");
    expect(body).not.toMatch(/\bwatch\b/);
    expect(body).not.toContain("shell:");
    expect(body).not.toContain("menu:");
    expect(body).not.toContain("onBack");
  });

  it("counts HTTP action and camera edits in both leave guards, and drops them on a yes", () => {
    const unload = SOURCE.slice(SOURCE.indexOf("  private beforeUnload = "), SOURCE.indexOf("  private leaveGuard = "));
    expect(unload).toContain("!watchHttpActionsDirty()");
    expect(unload).toContain("!watchCamerasDirty()");
    const guard = SOURCE.slice(SOURCE.indexOf("  private leaveGuard = "), SOURCE.indexOf("\n  };\n", SOURCE.indexOf("  private leaveGuard = ")));
    expect(guard).toContain("!watchHttpActionsDirty()");
    expect(guard).toContain("dropWatchHttpActionsDrafts();");
    expect(guard).toContain("!watchCamerasDirty()");
    expect(guard).toContain("dropWatchCamerasDrafts();");
  });

  it("asks before a move inside the panel leaves a screen with unsaved work, and drops only that screen's edits on a yes", () => {
    const go = method("  private goTo(path: string");
    expect(go.indexOf("if (!this.leaveScreenFor(to)) return;")).toBeGreaterThan(0);
    expect(go.indexOf("leaveScreenFor(")).toBeLessThan(go.indexOf("navigatePanel("));
    const leave = method("  private leaveScreenFor(");
    expect(leave).toContain("if (screenIdOf(from) === screenIdOf(to)) return true;");
    expect(leave).toContain("if (kept === undefined || !kept.dirty) return true;");
    expect(leave).toContain("if (!this.confirmDiscard()) return false;");
    expect(leave.indexOf("confirmDiscard")).toBeLessThan(leave.indexOf("kept.drop();"));
    const kept = method("  private screenDraft(");
    for (const line of [
      // A Designer tile open from a page counts with the page's drafts, and a
      // yes drops both, so the question comes once.
      `return { dirty: watchPagesDirty() || design, drop, saves: watchPagesSavesDone };`,
      `dropWatchPagesDrafts();\n          if (this.designer !== undefined) this.leaveDesigner();`,
      `case "menus": return { dirty: watchMenusDirty(), drop: dropWatchMenusDrafts };`,
      `case "status-pages": return { dirty: watchStatusPagesDirty(), drop: dropWatchStatusPagesDrafts, saves: watchStatusPagesSavesDone };`,
      `case "point": return { dirty: watchRoomsDirty(), drop: dropWatchRoomsDrafts };`,
      `case "voice": return { dirty: watchVoiceDirty(), drop: dropWatchVoiceDrafts };`,
      `case "http-actions": return { dirty: watchHttpActionsDirty(), drop: dropWatchHttpActionsDrafts };`,
      `case "cameras": return { dirty: watchCamerasDirty(), drop: dropWatchCamerasDrafts };`,
      `case "settings": return { dirty: anyWatchSettingsDirty(), drop: () => this.watchSettings.dropKept() };`,
      `case "complications": return { dirty: this.draft?.dirty === true, drop: () => this.dropDesign() };`,
    ]) expect(kept).toContain(line);
    // The browser's Back and a link from inside an editor do not go through
    // goTo: the route change asks, and a no puts the address back.
    const will = method("  protected override willUpdate(");
    expect(will).toContain("} else if (!this.leaveScreenFor(this.route, from)) {");
    expect(will).toContain("this.route = navigatePanel(this.route, from.path, true) ?? from;");
  });

  it("waits for a save on its way before leaving a screen, and asks only if it fails", () => {
    // A press blurs the name field, which starts the save, and then lands while
    // the draft is still dirty. Every way off the screen waits the same way.
    const wait = method("  private saveToWaitFor(");
    expect(wait).toContain("if (screenIdOf(from) === screenIdOf(to)) return undefined;");
    expect(wait).toContain("return kept?.dirty === true ? kept.saves?.() : undefined;");
    const go = method("  private goTo(path: string");
    expect(go.indexOf("this.saveToWaitFor(to)")).toBeLessThan(go.indexOf("this.leaveScreenFor(to)"));
    expect(go).toContain("this.goToAfterSave(path, running);");
    const will = method("  protected override willUpdate(");
    expect(will).toContain("this.saveToWaitFor(this.route, from)");
    expect(will).toContain("this.goToAfterSave(to, running);");
    // The move comes back through goTo, which asks if the draft is still dirty.
    expect(method("  private goToAfterSave(")).toContain("this.goTo(to, false, true);");
    // A link out of the panel cannot wait, so it does not ask about those saves.
    const guard = method("  private leaveGuard = ");
    expect(guard).toContain("!watchPagesUnsent()");
    expect(guard).toContain("!watchStatusPagesUnsent()");
  });

  it("leaves Settings to the row as a link like the six, on the shared watch", () => {
    expect(SOURCE).not.toContain("openWatchSettings");
    const row = method("  private withWatchRow(");
    expect(row).not.toContain("onSettings");
    expect(row).not.toContain("settingsOpen");
    expect(row).toContain("onGo: (path) => { this.toggleWatchRowMenu(false); this.goTo(path); },");
    expect(row).toContain("onPick: (deviceId) => this.pickRowDevice(deviceId),");
    expect(row).toContain("watch: this.sharedWatch,");
    expect(row).not.toContain("admin");
  });

  it("makes a watch paired in Watch settings the shared one", () => {
    expect(SOURCE).toContain("}, () => this.icons, (watchId) => this.pickWatch(watchId), (watchId, record) => this.keepAddresses(watchId, { record }));");
  });

  it("closes the row's watch menu on a press outside it, and lets go of the listener when the panel goes", () => {
    expect(method("  private toggleWatchRowMenu(")).toContain(`window.addEventListener("pointerdown", this.watchRowOutside, { capture: true })`);
    expect(method("  override disconnectedCallback() {")).toContain(`window.removeEventListener("pointerdown", this.watchRowOutside, { capture: true });`);
  });

  it("closes the row's watch menu on any move, Back and Forward included, which bring no press", () => {
    expect(method("  protected override willUpdate(changed")).toContain(`if (changed.has("route")) this.toggleWatchRowMenu(false);`);
  });
});

describe("links into the Watch app carry the shared watch", () => {
  it("not in the tab bar, which has no Watch app or iPhone app tab to carry one", () => {
    const render = method("  override render() {");
    expect(render).not.toContain("watch: this.sharedWatch,");
    expect(render).not.toContain("iphone: this.sharedPhone,");
    expect(method("  private openTab(")).toContain("this.goTo(tabPath(tab));");
  });

  it("the Shared tab opens the whole home's screens, and Home's side bar no longer lists them", () => {
    expect(method("  private renderHome(own?: DevicePageTab) {")).not.toContain("renderHomeShared");
    expect(SOURCE).not.toContain("private renderHomeShared");
    const tab = method("  private renderTab() {");
    expect(tab).toContain(`if (tab === "shared") {`);
    expect(tab).toContain("renderSharedTabView({");
    expect(tab).toContain("onOpen: (path) => this.goTo(path),");
    // The Library is HTTP actions and Cameras only: no Photos or Parts screen.
    // The panel takes only five sheets from `./library/`: the device tabs its
    // list shares with the library's tabs, the complication editor's device
    // strip over the preview, which draws the same tick chips a page's editor
    // does, the board the Complications tab draws (plan step 5), and the words
    // a tick's Undo toast says.
    expect(SOURCE.match(/from "\.\/library\/[^"]+"/g) ?? []).toEqual(['from "./library/device-tabs.js"', 'from "./library/item-mode.js"', 'from "./library/ticks.js"', 'from "./library/board.js"', 'from "./library/store.js"']);
    expect(SOURCE).not.toContain(`case "photos":`);
    expect(SOURCE).not.toContain(`case "parts":`);
  });

  it("on Home's picked device, whose own screens open on that device's own watch or iPhone", () => {
    expect(method("  private deviceColumnFor(")).toContain("ownerId, kind: row.kind, phones: this.phonePages, word, pick,");
    expect(method("  private renderHome(own?: DevicePageTab) {")).not.toContain("watchSettings.");
  });
});

describe("the Settings page", () => {
  it("is a watch screen under the row, drawn by the panel", () => {
    expect(method("  private renderWatchScreen(")).toContain(`case "settings": return this.renderSettingsPage();`);
    const page = method("  private renderSettingsPage(columnOwner?: string, iphone = false) {");
    expect(page).not.toContain("is_admin");
    expect(page).toContain("if (!this.linkReady && this.owners.length === 0) {");
    expect(page).toContain("narrow: this.narrow, inHead: true,");
    // The group on show is in the address; a pick in the device column goes
    // to that group's address.
    expect(page).toContain("const group = settingsGroupOf(this.route);");
    expect(page).toContain("onPickGroup: (id: string) => this.goTo(settingsGroupPath(columnOwner, id, iphone))");
  });

  it("puts its save controls at the right end of the row, and gives every editor the row's box for its own", () => {
    const row = method("  private withWatchRow(");
    expect(row).toContain("isWatchSettingsRoute(this.route) && (this.linkReady || this.owners.length > 0)");
    expect(row).toContain("this.watchSettings.renderHeadBar(this.owners)");
    expect(row).toContain("end: html`${settings}${this.watchBarHost}`");
    // The editors are drawn by one switch, for the Watch app and the iPhone
    // app alike (`renderWatchScreen`).
    const screens = method("  private renderWatchScreen(");
    // HTTP actions and Camera framing draw their own bar, so only two.
    expect(screens.match(/barHost: this\.watchBarHost,/g)).toHaveLength(2);
  });

  it("follows the shared watch on every draw, once the devices are in, and leaves on any other route", () => {
    const will = method("  protected override willUpdate(changed");
    expect(will).toContain("if (isWatchSettingsRoute(this.route)) {");
    expect(will).toContain("if (listed) this.watchSettings.show(this.hass, this.owners, this.sharedWatch, false);");
    expect(will).toContain("this.watchSettings.leave();");
  });

  it("shows the iPhone app's Settings only on an iPhone, as iPhone settings", () => {
    const will = method("  protected override willUpdate(changed");
    expect(will).toContain("} else if (iphoneScreenOf(this.route) === WATCH_SETTINGS_SCREEN && listed && this.sharedPhone !== undefined) {");
    expect(will).toContain("this.watchSettings.show(this.hass, this.owners, this.sharedPhone, true);");
  });

  it("is drawn nowhere else: no Watch settings dialog over Home, the list, the editor or a watch screen", () => {
    expect(count(SOURCE, "this.watchSettings.render(")).toBe(1);
    expect(SOURCE).not.toContain("this.watchSettings.show(this.hass, this.owners, undefined)");
  });

  it("saves on ⌘S or Ctrl+S, which the panel takes before its other keys", () => {
    const keys = SOURCE.slice(SOURCE.indexOf("  private keyHandler = (e: KeyboardEvent) => {"));
    const save = keys.indexOf("if (settingsPageSavesOnKey(iphoneInnerRoute(this.route) ?? this.route, e)) {");
    expect(save).toBeGreaterThan(0);
    expect(save).toBeLessThan(keys.indexOf("if (!editorKeysLive("));
    expect(keys.slice(save, save + 200)).toContain("this.watchSettings.saveFromKey();");
  });

  it("counts its kept edits in both leave guards, and drops them on a yes", () => {
    const unload = SOURCE.slice(SOURCE.indexOf("  private beforeUnload = "), SOURCE.indexOf("  private leaveGuard = "));
    expect(unload).toContain("!anyWatchSettingsDirty()");
    const guard = SOURCE.slice(SOURCE.indexOf("  private leaveGuard = "), SOURCE.indexOf("\n  };\n", SOURCE.indexOf("  private leaveGuard = ")));
    expect(guard).toContain("!anyWatchSettingsDirty()");
    expect(guard).toContain("this.watchSettings.dropKept();");
  });
});
