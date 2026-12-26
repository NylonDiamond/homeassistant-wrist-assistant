// The nine kinds of plain facts (`src/watch-pages/live/dress/plain.ts`) with
// good samples, and an element that draws one in a style: for `live-tiles.html`
// with `?kinds`, where the styles are looked at without a tile.

import { LitElement, html, nothing } from "lit";
import type { IconProvider } from "../src/renderer.js";
import { liveDressBook, liveDressed, onLiveDress } from "../src/watch-pages/live/dress/load.js";
import type { LivePlain, LivePlainKind } from "../src/watch-pages/live/dress/plain.js";
import { liveBox, liveKitStyles } from "../src/watch-pages/live/kit.js";
import { wearSheets } from "../src/watch-pages/live/still.js";

const base = { unit: "", line: "", buttons: [], isGone: false };
const day = Array.from({ length: 49 }, (_, i) => 0.5 + 0.42 * Math.sin(i / 7.5 - 1) + 0.06 * Math.sin(i * 1.9));

/** A kind as it looks while it is on. */
export const KINDS: Readonly<Record<LivePlainKind["is"], LivePlain>> = {
  level: { ...base, kind: { is: "level", share: 0.71 }, icon: "lightbulb.fill", name: "Sofa Lamp", value: "71", unit: "%", tone: "on", light: [255, 188, 99] },
  dial: { ...base, kind: { is: "dial", now: 0.4, target: 0.5, ends: ["55°", "85°"] }, icon: "thermometer.medium", name: "Living Room", value: "67", unit: "°", line: "Heating to 70°", tone: "warm", buttons: [{ id: "less", icon: "minus" }, { id: "more", icon: "plus" }] },
  chart: { ...base, kind: { is: "chart", values: day, marks: ["9 PM", "9 AM", "Now"] }, icon: "chart.xyaxis.line", name: "Office CO2", value: "912", unit: "ppm", line: "A bit stuffy", tone: "on" },
  slide: { ...base, kind: { is: "slide", share: 0, isOpen: false, hint: "Slide to unlock" }, icon: "lock.fill", name: "Front Door", value: "Locked", tone: "good" },
  clock: { ...base, kind: { is: "clock", left: 0.76, isRunning: true }, icon: "timer", name: "Pasta", value: "8:24", line: "Ends at 9:49 PM", tone: "warm", buttons: [{ id: "pause", icon: "pause.fill", isMain: true }, { id: "stop", icon: "xmark" }] },
  player: { ...base, kind: { is: "player", share: 0.38, past: "1:24", length: "3:41", volume: 0.42, isPlaying: true }, icon: "hifispeaker.fill", name: "Kitchen Speaker", value: "Golden Hour", line: "The Field Day", tone: "on", buttons: [{ id: "play", icon: "pause.fill", isMain: true }, { id: "next", icon: "forward.fill" }] },
  button: { ...base, kind: { is: "button" }, icon: "cup.and.saucer.fill", name: "Coffee Maker", value: "On", line: "1180 W", tone: "on" },
  words: { ...base, kind: { is: "words" }, icon: "person.fill", name: "Alex", value: "Home", line: "Since 5:48 PM", tone: "good" },
  list: { ...base, kind: { is: "list", rows: [
    { id: "0", icon: "lock.fill", name: "Front Door", value: "Locked", tone: "good" }, { id: "1", icon: "lock.open.fill", name: "Back Door", value: "Unlocked", tone: "open" },
    { id: "2", icon: "lock.fill", name: "Garage Side Door", value: "Locked", tone: "good" }, { id: "3", icon: "battery.25percent", name: "Hall Motion", value: "9%", tone: "bad" },
    { id: "4", icon: "lightbulb.fill", name: "Desk", value: "80%", tone: "on" }, { id: "5", icon: "fan.fill", name: "Bedroom Fan", value: "Off", tone: "rest" },
  ] }, icon: "lock.shield.fill", name: "All Doors", value: "1", tone: "open" },
};
/** The same at rest, out of reach, half way (a jammed lock, a shade, a heater
 * that says no temperature), and with words as long as people have. */
export const STATES: Readonly<Record<string, (plain: LivePlain) => LivePlain>> = {
  on: (plain) => plain,
  rest: (plain) => {
    const { kind } = plain;
    if (kind.is === "level") return { ...plain, kind: { is: "level", share: 0 }, value: "Off", unit: "", tone: "rest" };
    if (kind.is === "dial") return { ...plain, kind: { ...kind, target: undefined }, line: "Off", tone: "rest", buttons: [] };
    if (kind.is === "slide") return { ...plain, kind: { is: "slide", share: 1, isOpen: true, hint: "Tap to lock" }, icon: "lock.open.fill", value: "Unlocked", tone: "open" };
    if (kind.is === "clock") return { ...plain, kind: { is: "clock", left: 1, isRunning: false }, value: "10:00", line: "Tap to start", tone: "rest", buttons: [{ id: "start", icon: "play.fill", isMain: true }] };
    if (kind.is === "player") return { ...plain, kind: { is: "player", isPlaying: false }, value: "Off", line: "", tone: "rest", buttons: [{ id: "on", icon: "power", isMain: true }] };
    return { ...plain, value: kind.is === "button" ? "Off" : kind.is === "words" ? "Away" : plain.value, line: "", tone: "rest" };
  },
  half: (plain) => {
    const { kind } = plain;
    if (kind.is === "slide") return { ...plain, kind: { ...kind, share: 0.5 }, value: "Jammed", tone: "bad" };
    if (kind.is === "level") return { ...plain, kind: { is: "level", share: 0.45 }, icon: "blinds.horizontal.open", name: "Bay Shade", value: "45", line: "Open", light: undefined, buttons: [{ id: "up", icon: "chevron.up" }, { id: "down", icon: "chevron.down" }] };
    if (kind.is === "dial") return { ...plain, kind: { ...kind, now: undefined, target: 0.6 }, value: "72" };
    return plain;
  },
  gone: (plain) => {
    const { kind } = plain;
    const none: LivePlainKind = kind.is === "level" ? { is: "level", share: undefined } : kind.is === "dial" ? { is: "dial", now: undefined, target: undefined } : kind.is === "chart" ? { is: "chart", values: [], marks: [] }
      : kind.is === "slide" ? { is: "slide", share: 0, isOpen: false, hint: "" } : kind.is === "clock" ? { is: "clock", left: undefined, isRunning: false } : kind.is === "player" ? { is: "player", isPlaying: false } : kind;
    return { ...plain, kind: none, value: "?", unit: "", line: "Offline", tone: "rest", buttons: [], isGone: true, light: undefined };
  },
  long: (plain) => ({ ...plain, name: "Grandmother's Guest Bedroom Reading Lamp", value: plain.kind.is === "words" || plain.kind.is === "player" ? "Everything Is Not What It Seems" : plain.value, line: plain.line === "" ? "" : "Somewhere over the rainbow with friends" }),
};

/** One tile from plain facts, in the box it is put in. */
export class DevPlain extends LitElement {
  static override properties = { plain: { attribute: false }, look: {}, wide: { type: Number }, high: { type: Number }, scale: { type: Number }, watch: { type: Boolean }, icons: { attribute: false }, seed: {}, tick: {} };
  static override styles = liveKitStyles;
  declare plain: LivePlain;
  declare look: string;
  declare wide: number;
  declare high: number;
  declare scale: number;
  declare watch: boolean;
  declare seed: string;
  declare icons: IconProvider | undefined;
  /** Another number draws it again: the symbols have come. */
  declare tick: number;
  #own: readonly CSSStyleSheet[] | undefined;
  #stop: (() => void) | undefined;

  protected override render() {
    this.#stop ??= onLiveDress(() => this.requestUpdate());
    const dressed = liveDressed(this.look);
    if (dressed === undefined) return nothing;
    const book = liveDressBook()!;
    const draw = book.dressDraw(dressed.look, liveBox(this.watch, this.wide, this.high, 6, 6), this.plain.tone, book.dressSeed(this.seed), this.icons);
    const { cls, vars, body, sheets } = book.dressedPlain(dressed, this.plain, draw);
    const root = this.renderRoot as ShadowRoot;
    this.#own ??= [...root.adoptedStyleSheets];
    wearSheets(root, this.#own, sheets);
    return html`<div class=${`root ${this.watch ? "wx" : "ph"} ${cls}`} style=${`width:${this.wide}px;height:${this.high}px;transform:scale(${this.scale});${vars}`}>${body}</div>`;
  }
}
customElements.define("dev-plain", DevPlain);
