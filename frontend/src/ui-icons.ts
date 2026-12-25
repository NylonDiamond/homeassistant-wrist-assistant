// The editor's own button icons. Not the watch face: those are SF Symbols and
// live in icons.ts. These are drawn here rather than pulled from Home
// Assistant's icon set so the panel keeps working whatever the frontend
// renames, and they are stroked in `currentColor` so a button's own color and
// its disabled opacity carry into the glyph.
//
// Everything is one 24x24 box with the same stroke weight, so a row of them
// reads as one set instead of five borrowed pictures.

import { type TemplateResult, html, svg } from "lit";

export type UiIconName =
  | "up" | "down" | "show" | "hide" | "duplicate" | "delete" | "close" | "reset"
  | "text" | "icon" | "gauge" | "chart" | "timeline" | "list" | "shape" | "image" | "tap" | "chartTimes" | "chartDots" | "chartGrid" | "imageTime"
  | "grip" | "chevron" | "content" | "look" | "clock" | "states" | "place" | "layers" | "pages" | "radial" | "plus" | "minus"
  | "lock" | "unlock" | "folder" | "ungroup" | "watch" | "phone" | "ipad" | "qr" | "keyboard"
  | "compact" | "expanded" | "foldAll" | "unfoldAll" | "grid" | "search" | "undo" | "redo" | "expand" | "left" | "right"
  | "braces" | "link" | "info" | "globe" | "download" | "check" | "arrow" | "paste" | "guides"
  | "checklist" | "home" | "more" | "mic" | "sliders" | "thumbSmall" | "thumbMedium" | "thumbLarge" | "menu" | "note" | "pencil"
  | "alignLeft" | "alignCenterX" | "alignRight" | "alignTop" | "alignCenterY" | "alignBottom" | "alignCenter" | "share" | "music";

function shape(name: UiIconName) {
  switch (name) {
    // Layer kinds, for the add buttons and the Layers list.
    case "text":
      return svg`<path d="M5 6H19M12 6V19M9 19H15" />`;
    case "music":
      return svg`<path d="M9 17.5V6.5L18.5 4.5V15.5" /><circle cx="6.8" cy="17.5" r="2.2" /><circle cx="16.3" cy="15.5" r="2.2" />`;
    case "icon":
      return svg`<path d="M12 3.5L14.6 9L20.5 9.7L16.1 13.8L17.3 19.7L12 16.8L6.7 19.7L7.9 13.8L3.5 9.7L9.4 9Z" />`;
    case "gauge":
      return svg`<path d="M5 17A8 8 0 1 1 19 17" /><path d="M12 13L15.5 9.5" /><circle cx="12" cy="13" r="1.4" />`;
    case "chart":
      return svg`<path d="M5 19V13" /><path d="M9.7 19V9" /><path d="M14.3 19V15" /><path d="M19 19V5" />`;
    // A bar cut into three stretches: the one glyph that says "the same thing,
    // in different states, over time" without drawing a clock.
    case "timeline":
      return svg`<rect x="3" y="9" width="6" height="6" rx="1.5" /><rect x="10.5" y="9" width="3.5" height="6" rx="1.5" /><rect x="15.5" y="9" width="5.5" height="6" rx="1.5" />`;
    case "shape":
      return svg`<rect x="4" y="5" width="16" height="14" rx="3" />`;
    case "image":
      return svg`<rect x="3.5" y="5" width="17" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="M20.5 15.5L15.5 11L7 19" />`;
    case "tap":
      return svg`<path d="M10 12V5.5a1.8 1.8 0 0 1 3.6 0V12" /><path d="M13.6 10.5a1.8 1.8 0 0 1 3.6 0V13" /><path d="M10 11.5a1.8 1.8 0 0 0-3.6 0v3.5a6.6 6.6 0 0 0 13.2 0v-1.5" />`;
    // Inspector card icons.
    case "content":
      return svg`<rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="M7 9.5H17M7 13H13" />`;
    case "look":
      return svg`<circle cx="12" cy="12" r="8.5" /><circle cx="8.5" cy="10.5" r="1.1" /><circle cx="12" cy="8" r="1.1" /><circle cx="15.5" cy="10.5" r="1.1" /><path d="M12 20.5a2.5 2.5 0 0 0 0-5h-1a1.8 1.8 0 0 1 0-3.6" />`;
    // A list: three rows, each a bullet and a line, which is what a row
    // template draws once per item.
    case "list":
      return svg`<circle cx="5.5" cy="7" r="1.6" /><circle cx="5.5" cy="12" r="1.6" /><circle cx="5.5" cy="17" r="1.6" /><path d="M10 7H19M10 12H19M10 17H19" />`;
    // A chart's reading dots as a layer: a short line with a dot on each reading.
    case "chartDots":
      return svg`<path d="M4 16L10 10L14 13L20 7" /><circle cx="4" cy="16" r="1.8" /><circle cx="10" cy="10" r="1.8" /><circle cx="14" cy="13" r="1.8" /><circle cx="20" cy="7" r="1.8" />`;
    // A chart's grid lines as a layer: three even rules.
    // Home Assistant's own menu: the same three rules.
    case "chartGrid":
    case "menu":
      return svg`<path d="M4 7H20M4 12H20M4 17H20" />`;
    // A pencil: open a card to change it, on hover over the card.
    case "pencil":
      return svg`<path d="M15.5 4.5L19.5 8.5L9 19H5V15Z" /><path d="M13 7L17 11" />`;
    // A page with its corner folded and two lines: the author's notes.
    case "note":
      return svg`<path d="M14 3.5H7A2 2 0 0 0 5 5.5V18.5A2 2 0 0 0 7 20.5H17A2 2 0 0 0 19 18.5V8.5Z" /><path d="M14 3.5V8.5H19" /><path d="M8.5 13H15.5M8.5 16.5H13" />`;
    // Clock times, and a picture's timestamp, as layers: the clock is the whole
    // of what either draws.
    case "chartTimes":
    case "imageTime":
    case "clock":
      return svg`<circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12L15 14" />`;
    case "states":
      return svg`<path d="M6 4V9.5A2.5 2.5 0 0 0 8.5 12H15.5A2.5 2.5 0 0 1 18 14.5V20" /><circle cx="6" cy="4" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M6 20V14" />`;
    case "place":
      return svg`<path d="M12 3V6.5M12 17.5V21M3 12H6.5M17.5 12H21" /><circle cx="12" cy="12" r="4.5" />`;
    case "layers":
      return svg`<path d="M12 4L20 8.5L12 13L4 8.5Z" /><path d="M4 12.5L12 17L20 12.5" /><path d="M4 16.5L12 21L20 16.5" />`;
    // Menus: a ring of small circles around a center, the way the watch's
    // radial menus open around the finger.
    case "radial":
      return svg`<circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="4.5" r="1.8" /><circle cx="19.5" cy="12" r="1.8" /><circle cx="12" cy="19.5" r="1.8" /><circle cx="4.5" cy="12" r="1.8" /><circle cx="17.3" cy="6.7" r="1.4" /><circle cx="6.7" cy="17.3" r="1.4" />`;
    // Pages: one face in front and the next one behind it, offset, so the
    // glyph says "several of the same thing, one showing" rather than the
    // stacked sheets of the Layers icon.
    case "pages":
      return svg`<rect x="3" y="7" width="12" height="13" rx="2" /><path d="M8 4h11a2 2 0 0 1 2 2v11" />`;
    case "grip":
      return svg`<circle cx="9" cy="6" r="1.3" /><circle cx="15" cy="6" r="1.3" /><circle cx="9" cy="12" r="1.3" /><circle cx="15" cy="12" r="1.3" /><circle cx="9" cy="18" r="1.3" /><circle cx="15" cy="18" r="1.3" />`;
    case "chevron":
      return svg`<path d="M6 9L12 15L18 9" />`;
    case "plus":
      return svg`<path d="M12 5V19M5 12H19" />`;
    case "minus":
      return svg`<path d="M5 12H19" />`;
    // A live value, the way a template writes one: the Parts row's "Add a
    // value" beside its "T" for typed text.
    case "braces":
      return svg`<path d="M9 4.5C6.9 4.5 6.3 5.55 6.3 7.5v2.4c0 1.2-.75 2.1-2.1 2.1 1.35 0 2.1.9 2.1 2.1v2.4c0 1.95.6 3 2.7 3" /><path d="M15 4.5c2.1 0 2.7 1.05 2.7 3v2.4c0 1.2.75 2.1 2.1 2.1-1.35 0-2.1.9-2.1 2.1v2.4c0 1.95-.6 3-2.7 3" />`;
    // A setting that follows another one until it is given its own value.
    case "link":
      return svg`<path d="M10.2 13.8L13.8 10.2" /><path d="M10.8 6.9l1.35-1.35a3.6 3.6 0 0 1 5.1 5.1l-1.35 1.35" /><path d="M13.2 17.1l-1.35 1.35a3.6 3.6 0 0 1-5.1-5.1l1.35-1.35" />`;
    // A note to read first, for the callouts in the Share and Import dialogs.
    case "info":
      return svg`<circle cx="12" cy="12" r="8.5" /><path d="M12 11V16.5" /><path d="M12 7.6V7.8" />`;
    // The public gallery on the web.
    case "globe":
      return svg`<circle cx="12" cy="12" r="8.5" /><path d="M3.5 12H20.5" /><path d="M12 3.5c2.5 3 2.5 14 0 17M12 3.5c-2.5 3-2.5 14 0 17" />`;
    // Save as a file.
    case "download":
      return svg`<path d="M12 4V15" /><path d="M7 10L12 15L17 10" /><path d="M5 20H19" />`;
    // Done: a copy that landed, a step that is finished.
    case "check":
      return svg`<path d="M5 12.5L9.5 17L19 7.5" />`;
    // Onwards: the next step, a link that leaves the panel.
    case "arrow":
      return svg`<path d="M5 12H19" /><path d="M13 6L19 12L13 18" />`;
    // Two boxes meeting on one line: what snapping to a layer leaves behind.
    case "guides":
      return svg`<path d="M12 3V21" /><rect x="4" y="6" width="8" height="4.5" rx="1.3" /><rect x="12" y="13.5" width="8" height="4.5" rx="1.3" />`;
    // A clipboard, for pasting a share in.
    case "paste":
      return svg`<rect x="6" y="4.5" width="12" height="16" rx="2" /><path d="M9 4.5V3.5H15V4.5" /><path d="M9 11H15M9 15H13" />`;
    // The app mark in the header: a watch case with its band stubs.
    case "watch":
      return svg`<rect x="6" y="6.5" width="12" height="11" rx="3" /><path d="M9 6.5L9.6 3H14.4L15 6.5M9 17.5L9.6 21H14.4L15 17.5" />`;
    // An iPad on its side, the bar of the Home gesture at its foot, for the
    // kinds of page.
    case "ipad":
      return svg`<rect x="2.5" y="5" width="19" height="14" rx="2.8" /><path d="M9.5 16H14.5" />`;
    // The watch's partner in the device list: a phone body with its speaker
    // slot, drawn at the same weight so the two rows read as one set.
    case "phone":
      return svg`<rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 5.5H13.5" />`;
    // Pair a device's two ways: a QR code's three corner marks and a few
    // cells, and a keyboard for typing the code.
    case "qr":
      return svg`<rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14H16.5V16.5M20 14V14.01M14 20H14.01M17.5 20H20V17.5" />`;
    case "keyboard":
      return svg`<rect x="2.5" y="6" width="19" height="12" rx="2.5" /><path d="M6.5 10H6.51M10 10H10.01M14 10H14.01M17.5 10H17.51M8 14.5H16" />`;
    // The Layers list's row-detail switch: tight lines against taller cards.
    // The Layers list's fold switch: arrows that close on a line, and arrows
    // that leave it.
    case "foldAll":
      return svg`<path d="M4 12H20M8.5 3.5L12 7L15.5 3.5M8.5 20.5L12 17L15.5 20.5" />`;
    case "unfoldAll":
      return svg`<path d="M4 12H20M8.5 7L12 3.5L15.5 7M8.5 17L12 20.5L15.5 17" />`;
    case "compact":
      return svg`<path d="M4 6.5H20M4 12H20M4 17.5H20" />`;
    case "expanded":
      return svg`<rect x="3.5" y="4" width="17" height="7" rx="1.8" /><rect x="3.5" y="13" width="17" height="7" rx="1.8" /><path d="M6.5 8H13M6.5 17H13" />`;
    // The size between the two: small cards, several across. Four boxes at the
    // weight the other two are drawn at, so the three read as one switch.
    case "grid":
      return svg`<rect x="3.5" y="4" width="7.5" height="7" rx="1.6" /><rect x="13" y="4" width="7.5" height="7" rx="1.6" /><rect x="3.5" y="13" width="7.5" height="7" rx="1.6" /><rect x="13" y="13" width="7.5" height="7" rx="1.6" />`;
    case "lock":
      return svg`<rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" />`;
    case "unlock":
      return svg`<rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7" />`;
    case "folder":
      return svg`<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H9.5L11.5 7.5H18.5A2 2 0 0 1 20.5 9.5V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17Z" />`;
    case "ungroup":
      return svg`<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H9.5L11.5 7.5H18.5A2 2 0 0 1 20.5 9.5V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17Z" /><path d="M9 13.5H15" />`;
    case "up":
      return svg`<path d="M6 14L12 8L18 14" />`;
    case "down":
      return svg`<path d="M6 10L12 16L18 10" />`;
    case "left":
      return svg`<path d="M14 6L8 12L14 18" />`;
    case "right":
      return svg`<path d="M10 6L16 12L10 18" />`;
    case "show":
      return svg`<path d="M2.5 12C5.5 7 8.7 5.5 12 5.5C15.3 5.5 18.5 7 21.5 12C18.5 17 15.3 18.5 12 18.5C8.7 18.5 5.5 17 2.5 12Z" />
        <circle cx="12" cy="12" r="2.8" />`;
    case "hide":
      return svg`<path d="M2.5 12C5.5 7 8.7 5.5 12 5.5C15.3 5.5 18.5 7 21.5 12C18.5 17 15.3 18.5 12 18.5C8.7 18.5 5.5 17 2.5 12Z" />
        <circle cx="12" cy="12" r="2.8" />
        <path d="M4 20L20 4" />`;
    case "duplicate":
      return svg`<rect x="9" y="9" width="12" height="12" rx="2.5" />
        <path d="M15 9V5.5A2.5 2.5 0 0 0 12.5 3H5.5A2.5 2.5 0 0 0 3 5.5V12.5A2.5 2.5 0 0 0 5.5 15H9" />`;
    case "delete":
      return svg`<path d="M4.5 7H19.5" />
        <path d="M9.5 7V4.5H14.5V7" />
        <path d="M6.5 7L7.4 19.6A1.5 1.5 0 0 0 8.9 21H15.1A1.5 1.5 0 0 0 16.6 19.6L17.5 7" />
        <path d="M10.2 11V17M13.8 11V17" />`;
    case "close":
      return svg`<path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" />`;
    case "reset":
      return svg`<path d="M4.5 12A7.5 7.5 0 1 0 7 6.4" />
        <path d="M4 3.5V7H7.5" />`;
    case "search":
      return svg`<circle cx="10.8" cy="10.8" r="6.3" /><path d="M15.4 15.4L20 20" />`;
    // A step back and a step forward: an arrow that turns around, so the pair
    // reads as one control mirrored rather than two unrelated glyphs.
    case "undo":
      return svg`<path d="M9 14L4 9L9 4" /><path d="M4 9H15A5 5 0 0 1 15 19H12" />`;
    case "redo":
      return svg`<path d="M15 14L20 9L15 4" /><path d="M20 9H9A5 5 0 0 0 9 19H12" />`;
    case "expand":
      return svg`<path d="M15 3H21V9M9 21H3V15M21 3L14 10M3 21L10 14" />`;
    // Picking several at once: two rows, each a ticked box with its line
    // beside it. A lone tick says "done"; the rows are what say "these ones,
    // out of a list".
    case "checklist":
      return svg`<rect x="3" y="4" width="7" height="7" rx="1.8" /><path d="M4.9 7.4L6.3 8.8L8.4 6.4" />
        <rect x="3" y="13" width="7" height="7" rx="1.8" /><path d="M4.9 16.4L6.3 17.8L8.4 15.4" />
        <path d="M13.5 7.5H21M13.5 16.5H21" />`;
    // A Home Assistant entity: a house, the one picture every HA user reads
    // as "something in my home".
    case "home":
      return svg`<path d="M4 11.5L12 4.5L20 11.5" /><path d="M6.5 9.5V19.5H17.5V9.5" /><path d="M10.2 19.5V14.8H13.8V19.5" />`;
    // The Layers list's picture size: a row whose picture grows from a
    // small square to most of the row, with its line of text beside it.
    case "thumbSmall":
      return svg`<rect x="3" y="9" width="6" height="6" rx="1.5" /><path d="M12.5 12H21" />`;
    case "thumbMedium":
      return svg`<rect x="3" y="6.5" width="10" height="11" rx="2" /><path d="M16.5 12H21" />`;
    case "thumbLarge":
      return svg`<rect x="3" y="4" width="14" height="16" rx="2.5" /><path d="M19.5 12H21" />`;
    // The Position card's align buttons: a rule for the edge or the middle
    // being lined up to, and two bars of different lengths lined up on it.
    case "alignLeft":
      return svg`<path d="M4 3V21" /><rect x="8" y="6" width="11" height="4" rx="1" /><rect x="8" y="14" width="6" height="4" rx="1" />`;
    case "alignCenterX":
      return svg`<path d="M12 3V6M12 10V14M12 18V21" /><rect x="5" y="6" width="14" height="4" rx="1" /><rect x="8" y="14" width="8" height="4" rx="1" />`;
    case "alignRight":
      return svg`<path d="M20 3V21" /><rect x="5" y="6" width="11" height="4" rx="1" /><rect x="10" y="14" width="6" height="4" rx="1" />`;
    case "alignTop":
      return svg`<path d="M3 4H21" /><rect x="6" y="8" width="4" height="11" rx="1" /><rect x="14" y="8" width="4" height="6" rx="1" />`;
    case "alignCenterY":
      return svg`<path d="M3 12H6M10 12H14M18 12H21" /><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="8" width="4" height="8" rx="1" />`;
    case "alignBottom":
      return svg`<path d="M3 20H21" /><rect x="6" y="5" width="4" height="11" rx="1" /><rect x="14" y="10" width="4" height="6" rx="1" />`;
    // The middle both ways: a box with the two middle lines poking out of it.
    case "alignCenter":
      return svg`<rect x="7" y="7" width="10" height="10" rx="1.5" /><path d="M12 3V7M12 17V21M3 12H7M17 12H21" />`;
    // The watch's Voice screen: a microphone on its stand.
    case "mic":
      return svg`<rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" /><path d="M12 18V20.5" />`;
    // Settings: two sliders, each with its knob somewhere along it.
    case "sliders":
      return svg`<path d="M4 8H11M15 8H20M4 16H7M11 16H20" /><circle cx="13" cy="8" r="2" /><circle cx="9" cy="16" r="2" />`;
    // Sending a design out: an arrow leaving its tray.
    case "share":
      return svg`<path d="M12 15V3M7.5 7.5L12 3L16.5 7.5" /><path d="M5 12V19.5H19V12" />`;
    // More choices behind a menu.
    case "more":
      return svg`<circle cx="6" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="18" cy="12" r="1.3" />`;
  }
}

/** One button glyph, sized by the `svg.ui-icon` rule in the panel's styles. */
export function uiIcon(name: UiIconName): TemplateResult {
  return html`<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape(name)}</svg>`;
}
