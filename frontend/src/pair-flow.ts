// The Pair a device dialog's steps, as words and rules a test can read
// without a DOM: the choice it opens on ("What are you pairing?"), the steps
// each device shows, and what next once a watch is paired. The drawing is in
// `watch-pair-view.ts`; the panel decides where each next step goes.
//
// Most people pair a watch first, so the dialog no longer opens on the QR
// code: it asks first, and each answer opens the way that device pairs. The
// card on the Watch app's Settings page still opens on Type a code, with no
// choice to go back to.

import { type DevicePlatform, platformModel, platformNoun, platformOf, generalCopy } from "./device-platform.js";
import { type HomeDeviceRow, homeDeviceLabel } from "./home.js";
import { ipadPagesHere } from "./page-kind.js";
import { type PairMode, pairCodeStepsForAny } from "./watch-settings.js";

/** The two answers to "What are you pairing?". */
export type PairChoice = "watch" | "iphone";

/** How the card opens: on the choice, or straight on one way to pair. */
export type PairStart = PairMode | "choose";

/** The card's first step. `choosing` shows the choice. `autoQr` makes a
 * QR code without waiting for Show QR code. `asks` says the card opened on
 * the choice, so its other steps offer Back to it. */
export interface PairOpening {
  choosing: boolean;
  asks: boolean;
  mode: PairMode;
  autoQr: boolean;
}

/** Where the card starts. Asked for the choice, it shows it, with Type a
 * code under it so nothing is made until a device is picked. Otherwise it
 * opens on the mode asked for, Type a code when none is. */
export function pairOpening(start: { mode?: PairStart; showQr?: boolean } = {}): PairOpening {
  if (start.mode === "choose") return { choosing: true, asks: true, mode: "code", autoQr: false };
  const mode = start.mode ?? "code";
  return { choosing: false, asks: false, mode, autoQr: mode === "qr" && start.showQr === true };
}

/** The mode each answer opens: a watch shows a code to type here, an iPhone
 * scans a QR code the card makes at once. */
export function pairChoiceMode(choice: PairChoice): PairMode {
  return choice === "iphone" ? "qr" : "code";
}

/** The question and its two answers, each with one short line. General copy
 * (`generalCopy`): words that name no make, in every home, since a watch is
 * an Apple Watch or a Wear OS watch, and a phone an iPhone or an Android
 * phone, and each pairs the same way. */
export const PAIR_CHOICE_TITLE = "What are you pairing?";
export const PAIR_CHOICES: readonly { choice: PairChoice; label: string; line: string }[] = [
  {
    choice: "watch",
    get label() { return generalCopy("Apple Watch", "Watch"); },
    get line() { return generalCopy("The watch shows a code. You type it here. No iPhone needed.", "The watch shows a code. You type it here. No phone needed."); },
  },
  {
    choice: "iphone",
    // An iPad pairs as a phone, which nobody can guess from "Phone".
    get label() { return ipadPagesHere() ? "Phone or iPad" : generalCopy("iPhone", "Phone"); },
    get line() { return ipadPagesHere() ? "The panel shows a QR code. You scan it with the phone or iPad." : generalCopy("The panel shows a QR code. You scan it with the iPhone.", "The panel shows a QR code. You scan it with the phone."); },
  },
];

/** The welcome's easy way, over Pick one: one sign in on the iPhone pairs
 * it, and an Apple Watch then sets itself up from that iPhone over their
 * setup link, with nothing to pick or type in the panel. The pairing card
 * below stays for a watch on its own, or a phone with no way to sign in. */
export const WELCOME_EASY_TITLE = "The easy way";
export function welcomeEasyText(): string {
  return generalCopy(
    "Open HouseLit on your iPhone and sign in. The iPhone pairs, and your Apple Watch sets itself up from it. Nothing to type here.",
    "Open HouseLit on your phone and sign in. The phone pairs, and an Apple Watch sets itself up from its iPhone. Nothing to type here.",
  );
}
/** Step 2's line under the easy way: the panel's own ways, for one device. */
export const WELCOME_PICK_LINE = "Or pair one here. Which device is it? You can pair the other one later.";

/** The line under the choice: whose a paired device is. Only an
 * administrator gets "Whose watch is this?" (`mayPairForOthers`). */
export function pairChoiceNote(isAdmin: boolean): string {
  return isAdmin
    ? "A device you pair belongs to you, unless you choose someone else."
    : "A device you pair belongs to you. An administrator can pair one for someone else.";
}

/** Under the choice, for a device still on the 3.0 app: it has neither the
 * watch's code nor the iPhone's QR code, only the iPhone app's own sign in
 * (`/v2/register_secret`, still served). True before and after 3.2 ships. */
export const OLD_APP_PAIR_NOTE = "On the old 3.0 app (then called Wrist Assistant), sign in to Home Assistant from the iPhone app instead.";

/** The line under the dialog's title, for the step on screen. */
export function pairSubtitle(choosing: boolean, mode: PairMode, device: PairChoice | undefined): string {
  if (choosing && ipadPagesHere()) return "A watch, a phone or an iPad, to this Home Assistant";
  if (choosing) return generalCopy("A watch or an iPhone, to this Home Assistant", "A watch or a phone, to this Home Assistant");
  if (mode === "qr") return generalCopy("iPhone, by a QR code", "Phone, by a QR code");
  if (device === "watch") return generalCopy("Apple Watch, by its code", "Watch, by its code");
  if (device === "iphone") return generalCopy("iPhone, by its code", "Phone, by its code");
  return generalCopy("A watch or an iPhone, by its code", "A watch or a phone, by its code");
}

/** The title over the code box: whose code it is, when the person said. */
export function pairCodeTitle(device: PairChoice | undefined): string {
  if (device === "watch") return "Type the watch's code";
  if (device === "iphone") return generalCopy("Type the iPhone's code", "Type the phone's code");
  return "Type the code";
}

/** The steps on the device before its code shows. A watch asks for this
 * Home Assistant's address after Pair with Home Assistant. A new iPhone opens
 * on Connect your home, where Show a code is under Other ways to connect; an
 * iPhone already set up reaches it from Settings, Homes, Add Another Home,
 * whose Pair with Home Assistant screen offers Show a code instead (the app's
 * `ConnectHomeView`, `OtherWaysSheet` and `PhonePairingViews`). A phone's
 * steps name the Android app's screens too. Without an answer, the steps
 * cover both kinds. */
export function pairCodeSteps(device: PairChoice | undefined): readonly string[] {
  if (device === "watch") {
    return [
      "On the watch, open HouseLit and choose Pair with Home Assistant.",
      "Pick this Home Assistant, or type its address.",
      "The watch shows a 6-character code. Type it here.",
    ];
  }
  if (device === "iphone") {
    // Every home reads the phone words (`generalCopy`), and the panel cannot
    // tell an iPhone from an Android phone before it pairs, so both apps'
    // screens are named. The Android app opens on Welcome: Get Started, then
    // Pair with Home Assistant, whose Show a code instead shows the code
    // (`strings_onboarding.xml` in the Android repo).
    return generalCopy(
      [
        "On the iPhone, open HouseLit. On Connect your home, tap Other ways to connect, then Show a code.",
        "Already set up? In Settings, tap Homes, then Add Another Home, then Show a code instead.",
        "Pick this Home Assistant if it asks. The iPhone shows a 6-character code. Type it here.",
      ],
      [
        "On an iPhone, open HouseLit. On Connect your home, tap Other ways to connect, then Show a code.",
        "iPhone already set up? In Settings, tap Homes, then Add Another Home, then Show a code instead.",
        "On an Android phone, open HouseLit, tap Get Started, then Show a code instead.",
        "Pick this Home Assistant if it asks. The phone shows a 6-character code. Type it here.",
      ],
    );
  }
  return pairCodeStepsForAny();
}

/** The title over a device found by its code: "Is this your iPhone?", "Is
 * this your phone?" for an Android phone, "Is this your watch?". */
export function pairFoundTitle(kind: PairChoice, platform?: DevicePlatform | null): string {
  return `Is this your ${platformNoun(platformOf({ device_kind: kind, platform: platform ?? null }))}?`;
}

/** A found device as its box draws it: its name, large, then its app
 * version and build when it reported them. A device with no name is named
 * by its kind. */
export function pairFoundLines(found: {
  kind?: string | null; platform?: string | null; device_name?: string | null; app_version?: string | null; app_build?: string | null;
}): { name: string; app?: string } {
  const kind: PairChoice = found.kind === "iphone" ? "iphone" : "watch";
  const name = found.device_name?.trim() || platformModel(platformOf({ device_kind: kind, platform: found.platform ?? null }));
  const version = found.app_version?.trim();
  if (!version) return { name };
  const build = found.app_build?.trim();
  return { name, app: `App ${version}${build ? ` (${build})` : ""}` };
}

/** The button that pairs a found device. */
export function pairGoLabel(kind: PairChoice, platform?: DevicePlatform | null): string {
  return `Pair this ${platformNoun(platformOf({ device_kind: kind, platform: platform ?? null }))}`;
}

/** The QR mode's title. */
export function pairQrTitle(): string {
  return generalCopy("Scan with the iPhone", "Scan with the phone");
}

/** The web address a pairing QR code holds, in place of the app's own link.
 * Scanned with the iPhone's Camera, it opens Wrist Assistant straight away
 * (a universal link). An iPhone without the app gets the page at this
 * address, which links to the App Store, and an older app is opened from
 * there by its own link. Everything after the `#` stays on the iPhone: a
 * browser never sends it to the website. */
export const PAIR_WEB_LINK = "https://houselit.app/pair";

/** The QR code's address for the app's link `wristassistant://pair#...`:
 * the same `#` part on `PAIR_WEB_LINK`. Undefined for any other link. */
export function pairQrLink(appLink: string): string | undefined {
  const prefix = "wristassistant://pair";
  if (!appLink.startsWith(`${prefix}#`)) return undefined;
  return PAIR_WEB_LINK + appLink.slice(prefix.length);
}

/** The link from one way to the other, in each step's foot. */
export function pairToQrText(): string {
  return generalCopy("Pairing an iPhone? Show a QR code", "Pairing a phone? Show a QR code");
}
export const PAIR_TO_QR_IPHONE_TEXT = "Show a QR code instead";
export const PAIR_TO_CODE_TEXT = "No camera? Type a code";
export const PAIR_NOT_THIS_TEXT = "Not this one";
export const PAIR_BACK_TEXT = "Back";

// ── what next, once a watch is paired ────────────────────────────────────

/** The docs' setup guide, from the foot of What next. */
export const PAIR_SETUP_GUIDE_URL = "https://docs.houselit.app/getting-started/setup/";

/** The headline once a watch is paired. */
export function pairedHeadline(name: string): string {
  return `${name.trim() || "Apple Watch"} is paired.`;
}

/** The line under the headline: what Home says about the device (its kind,
 * app version and paired iPhone), then whose it is when Home knows. */
export function pairedFactsLine(facts: readonly string[], whose: string | undefined): string {
  const owner = whose?.trim();
  return [...facts, ...(owner ? [`Belongs to ${owner}`] : [])].join(" · ");
}

export const PAIR_NEXT_TITLE = "What next";

/** The two next steps, in order. */
export const PAIR_NEXT_PAGE = {
  title: "Make your first page",
  line: "A page is a screen of tiles on the watch: lights, scenes, locks, cameras. You swipe between pages.",
  action: "New page",
} as const;
export const PAIR_NEXT_OPEN = {
  title: "Open HouseLit on the watch",
  line: "The watch gets your changes when the app opens.",
} as const;
/** A third step, once the watch's addresses are in: the two the watch will
 * use, with Change to fix them here (`device-addresses.ts`). */
export const PAIR_NEXT_ADDRESSES = {
  title: "Check its addresses",
  local: "Home network",
  remote: "Internet",
  action: "Change",
} as const;

/** The foot's links and buttons. */
export const PAIR_NEXT_GUIDE_TEXT = "Setup guide";
export const PAIR_NEXT_COMPLICATION_TEXT = "Make a complication";
export const PAIR_NEXT_ANOTHER_TEXT = "Pair another device";
export const PAIR_NEXT_DONE_TEXT = "Done";

/** The state beside "Open Wrist Assistant on the watch": Home's own word
 * for the device, kept current by Home's own reads. Left out when Home has
 * no row for it, and when there is nothing for it to pick up (a watch
 * paired a moment ago with nothing made yet). */
export function pairNextStatus(
  row: Pick<HomeDeviceRow, "sync" | "rejected"> | undefined,
): { state: "synced" | "waiting" | "rejected"; label: string } | undefined {
  if (row === undefined) return undefined;
  const rejected = (row.rejected?.length ?? 0) > 0;
  if (!rejected && row.sync === "idle") return undefined;
  return { state: rejected ? "rejected" : row.sync === "waiting" ? "waiting" : "synced", label: homeDeviceLabel(row) };
}
