// The page editor's own rules, over the shared ones it draws with: the panel's
// form rows and chrome, the stage's previews and the parts' own styles.
// `<wa-page-editor>` has a shadow root of its own, so none of the panel's rules
// reach it and these reach nothing else.

import { editorLevelStyles } from "./editor-levels.js";
import { arrangeCardStyles } from "./arrange-card-styles.js";
import { editorStackStyles } from "./editor-stacks.js";
import { fitFoldStyles } from "./fit-folds.js";
import { type CSSResult, css } from "lit";
import { libraryTicksStyles } from "../library/ticks.js";
import { libraryModeStyles } from "../library/item-mode.js";
import { onEachDeviceStyles } from "../library/on-each-device.js";
import { appSettingsStyles } from "./app-settings.js";
import { designerSettingsStyles } from "./designer-settings.js";
import { templateEditorStyles } from "./template-editor.js";
import { canvasStyles, chromeTokens, columnStyles, inspectorStyles, leftCardStyles, rowListStyles, topBarStyles } from "../editor-chrome.js";
import { formStyles } from "../form-styles.js";
import { headBarStyles } from "../head-bar.js";
import { sharePageDialogStyles } from "./share-page-dialog.js";
import { copyDialogStyles } from "./make-copy.js";
import { rowPictureStyles } from "../library/row-picture.js";
import { toPageStyles } from "./to-page-dialog.js";
import { goneTilesStyles } from "./gone-tiles.js";
import { pageVersionsStyles } from "./page-versions.js";
import { copyToKindStyles } from "./copy-to-kind-dialog.js";
import { newItemDialogStyles } from "../library/new-dialog.js";
import { addTileStyles } from "./add-tile.js";
import { watchPagePreviewStyles } from "./preview.js";
import { watchFrameStyles } from "../watch-frame.js";
import { phoneFrameStyles } from "../phone-frame.js";
import { tileSettingsStyles } from "./tile-settings.js";
import { tileHeadStyles } from "./tile-head.js";
import { pageSettingsStyles } from "./page-settings.js";
import { pageFrameStyles } from "./page-frame.js";
import { specialSettingsStyles } from "./special-settings.js";
import { liveSettingsStyles } from "./live-settings.js";
import { styleCardStyles } from "./style-cards.js";
import { tileLookStyles } from "./tile-look-cards.js";
import { smartSettingsStyles } from "./smart-settings.js";
import { FIND_FLASH_MS } from "./editor-shared.js";

/** The picked tile's states in a pill over the stage's bar, where the bar has
 * no room for them. */
const statesOverBar = (area: CSSResult) => css`
    ${area} > .stage-tools.pe-dock.pe-fbar { flex-wrap: wrap; justify-content: center; margin-top: 42px; }
    :where(${area}) .pe-fbar > .pe-try {
      position: absolute; left: 50%; bottom: calc(100% + 6px); transform: translateX(-50%);
      width: max-content; max-width: calc(100cqw - 16px); padding: 4px 10px 4px 12px; border-radius: 16px;
      border: 1px solid var(--wa-line-strong); background: color-mix(in srgb, var(--wa-card) 94%, transparent);
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: 0 12px 30px -16px rgba(0, 0, 0, .5);
    }
    :where(${area}) .pe-fbar > .pe-try + .tb-sep { display: none; }
`;

// The panel's form rules first, so the field rows of `editors.ts` look as
// they do in the panel; then the complication editor's chrome
// (`editor-chrome.ts`: the top bar, the columns, the left cards and their
// rows, the canvas card, the inspector); this element's own rules come
// after and win the ties. The two modules' rules come last, so a module can
// size its own parts of this element (its dialog, say) without outranking
// anything.
export const pageEditorStyles = [formStyles, chromeTokens, topBarStyles, columnStyles, leftCardStyles, rowListStyles, canvasStyles, inspectorStyles, watchPagePreviewStyles, watchFrameStyles, phoneFrameStyles, libraryTicksStyles, pageFrameStyles, newItemDialogStyles, copyDialogStyles, copyToKindStyles, toPageStyles, pageVersionsStyles, goneTilesStyles, rowPictureStyles, sharePageDialogStyles, arrangeCardStyles, css`
  /* A column; --cf-pad is the padding the sticky top reaches through to
     sit edge to edge. */
  :host {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    container-type: inline-size;
    --cf-pad: 16px;
    padding: var(--cf-pad);
    /* A tile or field brought into view lands under the sticky top. */
    scroll-padding-top: var(--pe-top-h, 0px);
    color: var(--wa-ink);
    background: var(--wa-bg);
    font-size: 14px;
  }
  * { box-sizing: border-box; }
  svg.ui-icon { width: 14px; height: 14px; display: block; flex: none; }
  h2, h3, p { margin: 0; }

  /* The top bar, and a note under it while there is one, stay at the top
     of the editor: one block, sticky to the host's top edge and edge to
     edge, on the host's own background so the editor scrolls under it. Above the cards and their menus; the
     dialogs are modal, in the top layer, above it. Its measured height is
     --pe-top-h on the host (measureTop). */
  .pe-top {
    flex: none; display: flex; flex-direction: column;
    position: sticky; top: calc(-1 * var(--cf-pad, 16px)); z-index: 7;
    margin: calc(-1 * var(--cf-pad, 16px)) calc(-1 * var(--cf-pad, 16px)) 0;
    padding: 0 0 10px;
    background: var(--wa-bg);
  }
  h2 { font-size: 20px; font-weight: 650; }
  h3 { font-size: 13px; font-weight: 650; text-transform: uppercase; letter-spacing: .04em; color: var(--wa-muted); }
  /* The browser's own monospace, not the shared sheet's family. */
  code { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; }
  .pe-muted { color: var(--wa-muted); font-size: 13px; }
  .pe-warn { color: var(--wa-amber); font-size: 13px; font-weight: 600; }

  .pe-top > .pe-note { margin: 10px var(--cf-pad, 16px) 0; }

  .pe-note {
    display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding: 10px 12px;
    border-radius: var(--wa-r-md, 12px); border: 1px solid var(--wa-line); background: var(--wa-card); font-size: 13px;
  }
  .pe-note > span { flex: 1; min-width: 0; }
  .pe-note.ok { border-color: color-mix(in srgb, var(--wa-green) 40%, transparent); }
  .pe-note.warn { border-color: var(--wa-amber-line); background: var(--wa-amber-bg); }
  .pe-note.err { border-color: color-mix(in srgb, var(--wa-need) 45%, transparent); }
  .pe-link { border: 0; background: none; padding: 0; color: var(--wa-accent); font: inherit; font-size: 13px; cursor: pointer; }
  .pe-link:focus-visible { outline: none; box-shadow: var(--wa-ring); border-radius: 4px; }

  .pe-empty {
    display: flex; flex-direction: column; align-items: flex-start; gap: 8px; max-width: 560px;
    padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px); background: var(--wa-card);
  }

  /* Two columns, the canvas card and the inspector, under the page's head:
     the editor is one viewport tall and never scrolls as a whole. Each
     column scrolls in its own box, so every card stays on screen (Jesse,
     2026-10-23: two scroll bars, one inside the other, read as broken).
     No gutter: neither column is dragged wider. The inspector takes up to
     62% of the editor (at most 2200px) while the stage keeps at least
     640px, and keeps that width whether it shows a tile or the page, so
     picking a tile never moves the stage; its cards stand in as many
     columns as that width holds, by container queries on the column. On
     a screen about 3800px wide that is 2200px, room for a tile's four
     groups side by side (1560px and up), and the stage, which fits the
     device to its height, keeps about 1500px. That is only the first
     draw's width: --pe-insp-col on the layout gives the settings one side
     card's width (PAGE_INSPECTOR_WIDTH), and a dragged width wins. */
  /* Its own layer under the sticky top (.pe-top, z-index 7): the stage's
     dock (z-index 8) and the stage's floating bits scrolled over the top
     bar on a phone, where the editor scrolls as one page. */
  .layout.pe-layout { padding: 0; align-items: stretch; isolation: isolate; }
  .layout.pe-layout.pe-wide {
    grid-template-columns: minmax(0, 1fr) 8px var(--pe-insp-col, clamp(340px, max(38%, min(62%, 100% - 640px)), 2200px)); column-gap: 0;
    grid-template-rows: auto minmax(0, 1fr); row-gap: 0;
    flex: 1 1 0; min-height: 0; overflow: hidden;
  }
  /* The page bar is over both, the columns under it. */
  .layout.pe-layout.pe-wide > .pe-pbar-w { grid-column: 1 / -1; grid-row: 1; }
  .layout.pe-layout.pe-wide > .column, .layout.pe-layout.pe-wide > .gutter { grid-row: 2; }
  .layout.pe-layout.cols-1 { flex: none; min-height: auto; overflow: visible; }
  .pe-layout.pe-wide > .column.inspector { overflow-y: auto; overscroll-behavior: contain; }
  /* The canvas card fills its column: the dock stays put, and only the
     devices scroll above it, each page in its own frame, or the stage with
     Full page, so a long page can still be dragged down its length.
     The column itself
     scrolls only on a screen too short for the card. The stage's body is
     as tall as the column leaves it whatever it holds (a basis of 0), so
     Fit can fill it without the drawing ever growing the box it fits. */
  .pe-layout.pe-wide > .column.canvas { overflow-y: auto; overflow-x: hidden; scrollbar-width: thin; overscroll-behavior: contain; }
  .pe-layout.pe-wide > .column.canvas > .card.canvas-card.pe-canvas { flex: 1 1 0; min-height: 420px; }
  .pe-layout.pe-wide .pe-canvas > :not(.pe-stage-area) { flex: none; }
  .pe-layout.pe-wide .pe-stage-area { flex: 1 1 0; min-height: 0; }
  .pe-layout.pe-wide .pe-stage-body { flex: 1 1 0; min-height: 0; overflow-y: auto; scrollbar-width: thin; overscroll-behavior: contain; }
  .pe-layout.pe-wide .pe-stage-area > :not(.pe-stage-body) { flex: none; }
  /* Beside the settings Fit shrinks the picture to the stage's width. Its
     side narrows to the device at the least, and the words under it wrap. */
  .pe-layout.pe-wide .lib-duo { flex-wrap: nowrap; justify-content: safe center; }
  .pe-layout.pe-wide .lib-duo-side { min-width: min-content; }
  /* The Screen 1 mark stands outside its device, 49px past its outer edge.
     A side holds that room, so the stage's edge never cuts the mark. */
  .pe-layout.pe-wide .lib-duo-side { padding-inline: 49px; }
  .pe-layout.pe-wide .pe-screen-title { white-space: normal; }
  /* The picture stands in a frame (.pe-frame) and its page scrolls inside
     it. Beside the settings the frame is as tall as the stage leaves it:
     the picture's row fills the stage's height, its side is held to it,
     and the frame gives way to the lines under it, which keep their
     height. Fit sizes one screen of the device to that frame
     (STAGE_LINES_ROOM), and a zoom changes the drawing, never the frame.
     The frame reaches into its side's room for the Screen 1 mark, so its
     sideways clip never cuts the mark. With Full page the picture
     is as tall as its page and the stage scrolls. */
  .pe-layout.pe-wide .lib-duo.pe-framed { align-self: stretch; align-items: flex-start; }
  .pe-layout.pe-wide .lib-duo.pe-framed > .lib-duo-side { max-height: 100%; min-height: 0; }
  .pe-layout.pe-wide .lib-duo-side > * { flex: none; }
  .pe-layout.pe-wide .lib-duo.pe-framed .pe-frame {
    position: relative; flex: 0 1 auto; min-height: 160px; overflow: hidden auto; overscroll-behavior: contain;
    scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent;
  }
  .pe-layout.pe-wide .lib-duo-side > .pe-frame { margin-inline: -64px; padding: 4px 64px 14px; }
  /* The frame clips at its foot, so the device stands on a short shadow. */
  .pe-layout.pe-wide .pe-frame :is(.wa-phone, .wa-watch) { box-shadow:
    inset 0 0 0 1px rgb(255 255 255 / .05), 0 0 0 var(--pf-rim, var(--wf-rim, 3px)) var(--wa-art-case, #2b2f3d),
    0 0 0 calc(var(--pf-rim, var(--wf-rim, 3px)) + 1px) rgb(255 255 255 / .1), 0 5px 9px 1px rgb(0 0 0 / .28); }
  /* While more of the page is below the frame's foot, the foot fades out. */
  .pe-frame[data-more] {
    -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 64px), transparent);
    mask-image: linear-gradient(to bottom, #000 calc(100% - 64px), transparent);
  }
  /* Full page applies to all visible previews. */
  .pe-whole-btn {
    display: inline-flex; align-items: center; gap: 6px; height: 30px; margin: 0; padding: 0 12px;
    border: 0; border-radius: 999px; background: transparent; color: var(--wa-muted);
    font: inherit; font-size: 13.5px; font-weight: 500; white-space: nowrap; cursor: pointer;
  }
  .pe-whole-btn:hover { background: var(--wa-hover); color: var(--wa-ink); }
  .pe-whole-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  /* A device on the stage. The watch has band stubs that fade out, and each
     device a quiet mark on its outer side where its first screen ends, in
     place of the dashed line across the tiles. */
  .pe-device { position: relative; display: flex; flex: none; isolation: isolate; }
  .pe-device.watch { padding-block: var(--pe-band, 0px); }
  .pe-device > .wa-watch, .pe-device > .wa-phone { z-index: 1; }
  .pe-device.watch::before, .pe-device.watch::after {
    content: ""; position: absolute; z-index: 0; left: 20%; right: calc(20% + var(--pe-crown, 0px));
    height: calc(var(--pe-band, 0px) + 14px); pointer-events: none;
  }
  .pe-device.watch::before { top: 0; border-radius: 6px 6px 0 0; background: linear-gradient(to top, var(--wa-art-case, #2b2f3d) 45%, transparent); }
  .pe-device.watch::after { bottom: 0; border-radius: 0 0 6px 6px; background: linear-gradient(to bottom, var(--wa-art-case, #2b2f3d) 45%, transparent); }
  .pe-device .wp-fold { visibility: hidden; }
  .pe-screen-end {
    position: absolute; z-index: 2; display: flex; align-items: center; gap: 4px; transform: translateY(-50%);
    font-size: 10.5px; line-height: 1; white-space: nowrap; color: var(--wa-muted);
  }
  .pe-screen-end[hidden] { display: none; }
  .pe-screen-end > b { font-weight: 500; }
  .pe-screen-end > i { display: block; width: 10px; height: 1px; background: currentColor; }
  .pe-device.watch > .pe-screen-end { right: calc(100% - 7px); flex-direction: row-reverse; }
  .pe-device.iphone > .pe-screen-end { left: calc(100% - 7px); }
  .pe-screen-title > svg.ui-icon { width: 13px; height: 13px; margin-right: 4px; vertical-align: -2px; }
  .lib-duo-side.watch .pe-screen-title > svg.ui-icon { color: var(--wa-hue-purple); }
  .lib-duo-side.iphone .pe-screen-title > svg.ui-icon { color: var(--wa-hue-pink); }
  /* One column under 800px (PE_STACK_WIDTH): the stage, then the
     settings, and the editor scrolls as one page. Beside each other there
     the stage and four groups of settings were both too narrow. Nothing
     sticks there: a sticky inspector slid over what was under it and took
     its clicks. The selectors are as strong as the wide rules, so they win;
     .cols-1 is the same width as the element measures it. */
  @container (max-width: 800px) {
    .layout.pe-layout { grid-template-columns: minmax(0, 1fr); }
    .pe-layout > .column.canvas, .pe-layout > .column.inspector {
      grid-column: auto; position: static; max-height: none; overflow: visible;
    }
    .pe-layout > .column.canvas { order: 1; }
    .pe-layout > .column.inspector { order: 2; }
    .pe-layout > .gutter { display: none; }
  }
  .layout.pe-layout.cols-1 { grid-template-columns: minmax(0, 1fr); }
  .layout.pe-layout.cols-1 > .column.canvas, .layout.pe-layout.cols-1 > .column.inspector {
    grid-column: auto; position: static; max-height: none; overflow: visible;
  }

  /* A page's picture: one screen of the device, in its corners. */
  .pe-pic {
    position: relative; display: block; flex: none; overflow: hidden;
    box-shadow: 0 0 0 1px var(--wa-line-strong);
  }
  .pe-pic.pe-pic-smart { display: grid; place-items: center; color: rgba(255, 255, 255, .7); }
  .pe-pic-smart svg.ui-icon { width: 16px; height: 16px; }
  .pe-thumb-tile { position: absolute; overflow: hidden; pointer-events: none; }
  /* A live tile is glass: off the page it stands on the page's dark. */
  :is(.pe-head-tile, .pe-thumb-tile) .wp-live-face { background: #0d0e11; }
  /* A picked tile's thumb is the tile alone, in its own shape and corners. */
  .layer .thumb.pe-thumb { position: relative; }
  .layer .thumb.pe-tile-thumb:not(.empty) { background: none; border-radius: 0; overflow: visible; }
  .pe-icon-btn {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 28px; height: 28px; padding: 0;
    border: 0; border-radius: 999px; background: none; color: var(--wa-muted); cursor: pointer;
  }
  .pe-icon-btn:hover { background: var(--wa-panel); color: var(--wa-ink); }
  .pe-icon-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-icon-btn.off { color: var(--wa-amber); }
  .pe-icon-btn svg.ui-icon { width: 16px; height: 16px; }

  /* The canvas card: the complication editor's head, dotted stage, tool
     strip and values bar. Its stage is not the fitted box of a face but
     the watch at a set scale, as tall as the page: the stage grows with
     it and the editor scrolls. */
  .column.canvas > .card.canvas-card.pe-canvas { min-height: 0; flex: none; }
  /* The lit stage's edge in Pages' hue, Home's Pages door. */
  .canvas-card.pe-canvas { --wa-stage-hue: var(--wa-hue-green); }
  .card.canvas-card.pe-no-page { min-height: 0; padding: 24px; }

  /* An instant hint under a switch (the stage tools' Live preview), from
     its data-tip, shown the moment the pointer is on it or it holds focus. */
  .pe-tip { position: relative; }
  .pe-tip::after {
    content: attr(data-tip); position: absolute; top: calc(100% + 6px); left: 0; z-index: 30;
    width: max-content; max-width: 280px; white-space: normal; padding: 6px 9px; border-radius: 7px;
    font-size: 11.5px; font-weight: 400; line-height: 1.35; color: var(--wa-ink); background: var(--wa-card);
    border: 1px solid var(--wa-line-strong); box-shadow: var(--wa-shadow-pop);
    opacity: 0; visibility: hidden; pointer-events: none; transition: opacity .08s ease-out;
  }
  /* Under the pointer, or reached by keyboard. Not after a click: the
     switch keeps focus then, and the hint stayed up until a click away. */
  .pe-tip:hover::after, .pe-tip:has(:focus-visible)::after { opacity: 1; visibility: visible; }
  /* The stage, top to bottom: the help while Help is on, the device in
     the middle at the size Fit gives it (filling the box, stage-fit.ts),
     in its frame, then at the foot the dock, one bar that holds the
     device, the picked tile's states, the zoom and Live. */
  .canvas-card.lit .stage-area.pe-stage-area { position: relative; padding: 12px 10px 10px; gap: 4px; }
  /* A phone: the watch at its fit size needs every pixel of the width. */
  @container (max-width: 460px) {
    .canvas-card.lit .stage-area.pe-stage-area { padding-inline: 4px; }
  }
  /* What a choice pointed at in the inspector tries, at the stage's top:
     over the stage, out of the flow and the pointer's way. */
  .pe-try-pill {
    position: absolute; top: calc(100% + 8px); left: 50%; z-index: 9; transform: translateX(-50%);
    display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 12px; max-width: calc(100% - 16px);
    border-radius: 14px; background: var(--wa-accent); color: var(--wa-accent-ink); box-shadow: var(--wa-shadow-float, var(--wa-shadow-pop));
    font-size: 12px; font-weight: 500; white-space: nowrap; pointer-events: none;
  }
  .pe-try-pill > span { overflow: hidden; text-overflow: ellipsis; }
  .pe-try-pill > svg { flex: none; width: 13px; height: 13px; }
  /* The device's settings under More: its title, then Fit to screen and
     Tile gap, or what a map page is there. */
  .pe-screen-lines { display: flex; flex-direction: column; align-items: center; gap: 8px; max-width: 420px; text-align: center; }
  .pe-screen-title { font-size: 14px; font-weight: 600; color: var(--wa-ink); }
  .pe-screen-status { font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  .pe-screen-fit { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; line-height: 1.4; cursor: pointer; }
  /* A device's options on one centred line, wrapping only where they must:
     each a muted label, then its control. */
  .pe-dopts {
    display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 8px 16px;
    font-size: 13.5px; line-height: 1.35; color: var(--wa-muted);
  }
  .pe-dopts .pe-screen-status, .pe-dopts .pe-screen-fit { font-size: 13.5px; color: var(--wa-muted); }
  .pe-dopts .pe-screen-fit:hover { color: var(--wa-ink); }
  .pe-dopts > .seg-field { display: inline-flex; flex-direction: row; align-items: center; gap: 8px; margin: 0; padding: 0; min-width: 0; }
  .pe-dopts > .seg-field > :not(.seg) { margin: 0; font-size: 13.5px; font-weight: 400; color: var(--wa-muted); }
  .pe-dopts > .seg-field > .seg { width: auto; flex: none; }
  .pe-dopts > .seg-field > .seg > button { font-size: 13px; white-space: nowrap; }
  .pe-dopts > .seg-field > .seg > button:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-fit-note { margin: 0 0 10px; padding: 7px 10px; border-radius: 8px; font-size: 12px; line-height: 1.4; color: var(--wa-muted); background: color-mix(in srgb, var(--wa-accent) 12%, transparent); }
  button.link.pe-add-kind { margin-top: 2px; padding: 0; border: 0; background: none; font: inherit; font-size: 12px; font-weight: 600; color: var(--wa-accent); cursor: pointer; }
  .pe-screen-toast {
    position: absolute; left: 50%; bottom: 72px; z-index: 12; transform: translateX(-50%);
    display: inline-flex; align-items: center; gap: 8px; max-width: calc(100% - 24px); padding: 8px 8px 8px 14px;
    border-radius: 12px; background: var(--wa-ink); color: var(--wa-card); box-shadow: var(--wa-shadow-float, var(--wa-shadow-pop));
    font-size: 12.5px; line-height: 1.35;
  }
  .pe-screen-toast-x { flex: none; display: inline-grid; place-items: center; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: inherit; cursor: pointer; }
  .pe-screen-toast-x svg.ui-icon { width: 13px; height: 13px; }
  /* A resize's line, at the foot of the settings in view. No height of its
     own: its card hangs upward over the settings, so nothing moves. */
  .pe-insp-toast { position: sticky; bottom: 12px; z-index: 12; flex: none; display: flex; justify-content: flex-end; height: 0; padding-right: 12px; }
  .pe-insp-toast > .pe-screen-toast { position: static; transform: none; align-self: flex-end; max-width: min(380px, 100%); }
  /* The inspector's foot: Remove tile from every device. */
  /* The picture keeps its size and the stage scrolls under it when it is
     bigger than the stage (a step past Fit, or a long page). "safe": a
     watch wider or taller than the stage starts at its top left edge, so
     all of it can be scrolled to, instead of hanging off both sides. The
     foot's padding keeps the lines under each device off the dock; Fit
     counts it out (stage-fit.ts). */
  .pe-stage-body {
    display: flex; justify-content: safe center; align-items: safe center; padding: 0 4px 4px; overflow-x: auto; overflow-y: hidden;
  }
  .canvas-card.lit .stage-area > .pe-stage-body { padding-bottom: 4px; margin-bottom: 0; }
  .pe-stage-area > .under.pe-under {
    display: flex; flex-direction: column; align-items: center; gap: 4px; flex: none; align-self: center; max-width: 520px;
    font-size: 12px; font-weight: 400; line-height: 16px; text-align: center; color: var(--wa-hint, var(--wa-muted));
  }
  /* The Live preview switch, sized as the strip's button words. */
  .stage-tools .pe-switch.pe-live { gap: 7px; height: 26px; padding: 0 8px; font-size: 11.5px; font-weight: 500; white-space: nowrap; }
  /* In the lit stage's pill: a 30px control with its own outline, a small
     switch in it, and its hint rising above the pill rather than under
     it, since the pill sits at the stage's foot. */
  .canvas-card.lit .stage-tools .pe-switch.pe-live {
    height: 30px; padding: 0 10px; border: 1px solid var(--wa-line-strong); border-radius: 8px;
    font-size: 12px; color: var(--wa-label, var(--wa-ink));
  }
  .canvas-card.lit .stage-tools .pe-switch.pe-live:hover { background: var(--wa-hover); color: var(--wa-ink); }
  .canvas-card.lit .stage-tools .pe-switch.pe-live > input { width: 26px; height: 16px; }
  .canvas-card.lit .stage-tools .pe-switch.pe-live > input::after { width: 12px; height: 12px; }
  .canvas-card.lit .stage-tools .pe-switch.pe-live > input:checked::after { transform: translateX(10px); }
  .canvas-card.lit .stage-tools .pe-tip::after { top: auto; bottom: calc(100% + 8px); }
  /* The dock: one floating bar at the stage's foot, in glass. First the
     picked tile's states, then the zoom, Watch view and Live
     preview, a thin line between each group. It stays on one line:
     its words never wrap, a long tile name is cut short, and the states
     give way first, scrolling sideways (.pe-state-chips). It sticks to
     the foot of the window on a stacked editor, which scrolls as one
     page. */
  .pe-stage-area > .pe-dock-area { position: sticky; bottom: 10px; z-index: 8; container: pe-dock / inline-size; }
  .pe-dock-area > .stage-tools.pe-dock.pe-fbar {
    flex-wrap: nowrap; justify-content: flex-start; gap: 10px; min-height: 0; max-width: calc(100% - 16px);
    padding: 7px 8px 7px 12px; border-radius: 18px; border: 1px solid var(--wa-line-strong);
    background: color-mix(in srgb, var(--wa-card) 94%, transparent);
    -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
    box-shadow: 0 18px 40px -18px rgba(0, 0, 0, .55);
  }
  .pe-fbar, .pe-fbar * { white-space: nowrap; }
  .pe-fbar > * { flex: none; }
  .pe-fbar > .pe-try { display: flex; flex: 0 1 auto; min-width: 0; }
  .canvas-card.lit .pe-fbar .tb-sep { flex: none; width: 1px; height: 24px; margin: 0; background: var(--wa-line-strong); }
  .pe-fbar > .pe-try > .vchip.vpill {
    flex: 0 1 auto; min-width: 0; height: 30px; padding: 0; gap: 8px; border: 0; border-radius: 0;
    background: transparent; box-shadow: none; font-size: 14px;
  }
  .pe-fbar > .pe-try > .vchip.vpill.testing { box-shadow: none; }
  .pe-fbar .vchip.vpill b { flex: 0 1 auto; max-width: 180px; font-weight: 600; color: var(--wa-ink); }
  .pe-fbar .vchip.vpill .test-ctl { width: 180px; }
  .pe-fbar button.pe-state-chip { height: 26px; padding: 0 9px; font-size: 13px; background: transparent; }
  .pe-fbar button.pe-state-chip:hover { background: var(--wa-hover); }
  .canvas-card.lit .pe-fbar button.tb { font-size: 13.5px; }
  .canvas-card.lit .pe-fbar button.tb.icon { font-size: 16px; }
  .pe-fbar .pe-zoom-pct { min-width: 46px; font-size: 13.5px; }
  .canvas-card.lit .pe-fbar .pe-switch.pe-live { height: 30px; padding: 0 6px; border-color: transparent; font-size: 13.5px; color: var(--wa-muted); }
  .canvas-card.lit .pe-fbar .pe-switch.pe-live:hover { color: var(--wa-ink); }
  .pe-fbar .tb-ways { display: inline-flex; align-items: center; gap: 2px; }
  .pe-fbar .pe-seg-btn { padding: 6px 12px; font-size: 13.5px; }
  .pe-fbar button:focus-visible, .pe-fbar input:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .canvas-card.lit .pe-fbar .pe-tip::after { font-size: 13px; }
  /* A stage too narrow for the whole bar floats the states in a pill of
     their own just over it, in a row the bar keeps whether a tile is
     picked or not, so picking one never refits the device; the tile's
     name and its chips keep their room there. Narrower still, the tools
     wrap between their groups, never inside a word. */
  @container pe-dock (max-width: 960px) {
    ${statesOverBar(css`.pe-dock-area`)}
  }
  /* An iPad's bar also holds how the iPad is held. */
  @container pe-dock (max-width: 1160px) {
    ${statesOverBar(css`.pe-dock-area.pad`)}
  }
  .vchip.vpill .val {
    flex: none; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-weight: 700; font-variant-numeric: tabular-nums; color: var(--wa-ink);
  }
  .vchip.vpill b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .vpill .vp-icon > svg { width: 13px; height: 13px; }
  /* The test state's control at the end of the Live strip's chip, as the
     complication editor's values row lays it out (editor-chrome sizes it). */
  .vchip.vpill .test-ctl { display: flex; align-items: center; min-width: 0; }
  .vchip.vpill .test-ctl input[type=range] { margin: 0; accent-color: var(--wa-testing); cursor: pointer; }
  .vchip.vpill button.val { background: none; border: 0; padding: 0; cursor: text; }
  /* A state with a known set of words: the name, then every state as a
     chip in one line. The pill is as tall as its row under the device, and
     chips past its width scroll sideways (a mouse wheel scrolls them too,
     \`renderStateChips\`) rather than wrap to a line over the device. */
  .vchip.vpill.pe-states { height: 32px; padding-top: 4px; padding-bottom: 4px; }
  .vchip.vpill.pe-states b { flex: 0 1 auto; max-width: 180px; }
  .pe-state-chips {
    display: flex; flex: 1 1 auto; flex-wrap: nowrap; align-items: center; gap: 6px; min-width: 0;
    overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain;
  }
  .pe-state-chips::-webkit-scrollbar { display: none; }
  button.pe-state-chip {
    display: inline-flex; flex: none; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
    background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 11.5px; white-space: nowrap; cursor: pointer;
  }
  button.pe-state-chip:hover { background: var(--wa-panel); }
  button.pe-state-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  button.pe-state-chip.on {
    background: color-mix(in srgb, var(--wa-testing) 18%, transparent); border-color: var(--wa-testing); color: var(--wa-testing); font-weight: 600;
  }
  /* Home Assistant's state now. */
  .pe-state-live { display: block; flex: none; width: 5px; height: 5px; border-radius: 50%; background: var(--wa-live, #2f9e6a); }
  .pe-screen { overflow: visible; user-select: none; -webkit-user-select: none; }
  .pe-screen:focus { outline: none; }
  /* The cells stay inside the screen's round bottom corners, and show only
     while a tile is moved or resized. */
  .pe-cells {
    position: absolute; left: 0; pointer-events: none; clip-path: inset(0 round 0 0 var(--wf-radius, 28px) var(--wf-radius, 28px));
    opacity: 0; transition: opacity .12s;
  }
  .pe-screen.moving .pe-cells { opacity: 1; }
  .pe-cells > path { fill: rgba(255, 255, 255, 0.07); }
  /* The marks drawn on the device's screen (the ring, the handles, the dashes)
     are white: the screen is black in both skins. */
  .pe-screen { --pe-mark: #fff; --pe-ground: #0b0e13; --pe-dash: rgba(255, 255, 255, .4); --pe-edge: rgba(255, 255, 255, 0.16); }
  /* The iPhone look puts the page on the grouped background, light in the
     light skin, so when the page has no color of its own (the ink class)
     or a bright one (the bright class)
     its marks and cells are the phone's label ink instead. */
  .wa-phone.ios:is(.ink, .bright) .pe-screen {
    --pe-mark: var(--wa-phone-ink, #14161a); --pe-ground: var(--wa-phone-grouped, #f1f2f5);
    --pe-dash: color-mix(in srgb, var(--wa-phone-ink, #14161a) 40%, transparent);
  }
  .wa-phone.ios:is(.ink, .bright) .pe-cells > path { fill: color-mix(in srgb, var(--wa-phone-ink, #14161a) 7%, transparent); }
  /* A tile has no ground of its own: the screen draws the page's
     background (color, brightness, pattern) under it, as the watch does,
     and the face draws the tile, with no edge of the editor's own, so an
     unlit tile reads as faintly as it does on the watch. */
  .pe-tile {
    position: absolute; display: block; margin: 0; padding: 0; border: 0; border-radius: 6px;
    background: transparent;
    color: inherit; font: inherit; text-align: left; cursor: grab;
    touch-action: manipulation;
  }
  .pe-tile:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--pe-ground), 0 0 0 4px var(--pe-mark); }
  .pe-tile.sel { touch-action: none; box-shadow: 0 0 0 2px var(--pe-ground), 0 0 0 4px var(--pe-mark); z-index: 2; }
  .pe-tile.sel:focus-visible { box-shadow: 0 0 0 2px var(--pe-ground), 0 0 0 4.5px var(--pe-mark); }
  /* Quiet but there to pick: a spacer, which draws next to nothing, and a
     tile the watch hides now, faded, both inside a dashed edge. A tile
     with no id is picked with a click, which gives it one, and never drags. */
  .pe-tile.spacer::before, .pe-tile.faded::before {
    content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; pointer-events: none;
    border: 1.5px dashed var(--pe-dash);
  }
  .pe-tile.faded > :not(.pe-hid-tag):not(.pe-spacer-word) { opacity: .38; }
  /* A stage tile's look fades from one to the next (its color, glow,
     state, edge, pattern, a state being tried) over a quarter second
     rather than jumping. Only on its face, never on the tile's own box,
     whose ring and drag shift answer the pointer at once; and only while
     the screen says so (pe-fades: nothing dragged, the scale unchanged).
     Not at all for a reader who asks the system for less motion. A part
     of the face drawn new (another kind of look) still appears at once. */
  @media (prefers-reduced-motion: no-preference) {
    .pe-screen.pe-fades .pe-tile > *,
    .pe-screen.pe-fades .pe-tile > * * {
      transition: background-color .25s ease, color .25s ease, border-color .25s ease, fill .25s ease, stroke .25s ease,
        opacity .25s ease, filter .25s ease, box-shadow .25s ease, text-shadow .25s ease, transform .25s ease;
    }
  }
  .pe-tile.noid { cursor: pointer; }
  .pe-spacer-word {
    position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; pointer-events: none;
    font-size: 10.5px; font-weight: 500; color: var(--pe-dash); white-space: nowrap;
  }
  .pe-hid-tag {
    position: absolute; left: 50%; bottom: 4px; z-index: 1; transform: translateX(-50%);
    max-width: calc(100% - 6px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; pointer-events: none;
    padding: 1px 7px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, .22);
    background: rgba(0, 0, 0, .78); color: #fff; font-size: 10px; font-weight: 600; line-height: 14px;
  }
  /* Add a tile in the editor bar: always in reach, however long the page. */
  button.tb-btn.pe-bar-add {
    display: inline-flex; align-items: center; gap: 5px; padding: 0 12px; border-radius: 999px;
    color: var(--wa-primary-ink); background: var(--wa-primary-bg); border-color: transparent; font-weight: 500;
  }
  button.tb-btn.pe-bar-add:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.08); }
  button.tb-btn.pe-bar-add svg.ui-icon { width: 13px; height: 13px; }
  /* Copy to my watch, or to my iPhone: in the bar where there is room, always
     in the menu beside it. */
  button.tb-btn.pe-bar-copy { display: inline-flex; align-items: center; gap: 6px; padding: 0 11px; border-radius: 999px; border: 1px solid var(--wa-line-strong); font-weight: 500; }
  button.tb-btn.pe-bar-copy svg.ui-icon { width: 14px; height: 14px; }
  @media (max-width: 1379px) { .pe-bar button.tb-btn.pe-bar-copy:has(> svg.ui-icon) { display: none; } }
  /* What the page is for. */
  .pe-bar-kind { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px 0 8px; border-radius: 999px; background: color-mix(in srgb, var(--mint) 15%, transparent); color: light-dark(#0b6a4b, #8fe3c2); font: 560 12.5px/1 var(--wa-font); white-space: nowrap; }
  .pe-bar-kind svg.ui-icon { width: 14px; height: 14px; }
  @container (max-width: 960px) { .pe-bar-kind > span { display: none; } .pe-bar-kind { padding: 0 6px; } }
  /* On a laptop held upright the bar is full: Add a tile keeps its place as a round +. */
  @media (max-width: 1099px) {
    button.tb-btn.pe-bar-add span { display: none; }
    button.tb-btn.pe-bar-add { padding: 0; width: 32px; justify-content: center; }
    button.tb-btn.pe-bar-add svg.ui-icon { width: 15px; height: 15px; }
  }
  /* The dashed spots to add a tile in: every gap between the tiles, and the
     end of a page that scrolls. Under the tiles, quiet until pointed at. A
     press on one is its own, never a tile's. */
  .pe-add-slot {
    position: absolute; z-index: 0; display: flex; align-items: center; justify-content: center; gap: 8px;
    margin: 0; padding: 0; overflow: hidden; box-sizing: border-box;
    border: 1.5px dashed color-mix(in srgb, var(--pe-mark) 26%, transparent); background: transparent;
    color: color-mix(in srgb, var(--pe-mark) 72%, transparent); font: 500 14px/1.1 var(--wa-font); white-space: nowrap; cursor: pointer;
    touch-action: manipulation; transition: border-color .15s, background-color .15s, color .15s;
  }
  .pe-add-slot svg.ui-icon { flex: none; width: 17px; height: 17px; }
  .pe-add-slot:hover { background: color-mix(in srgb, var(--pe-mark) 8%, transparent); border-color: color-mix(in srgb, var(--pe-mark) 70%, transparent); color: var(--pe-mark); }
  .pe-add-slot:focus-visible { outline: none; border-style: solid; border-color: var(--pe-mark); color: var(--pe-mark); }
  .pe-screen.moving .pe-add-slot { visibility: hidden; }
  /* The minus of an empty place: at a dashed spot's corner, or in the middle of
     a place too small for a tile. */
  .pe-close-spot {
    position: absolute; z-index: 1; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; margin: -10px 0 0 -10px; padding: 0;
    box-sizing: border-box; border: 0; background: transparent; cursor: pointer; touch-action: manipulation;
  }
  .pe-close-spot.strip { margin: 0; border: 1.5px dashed color-mix(in srgb, var(--pe-mark) 26%, transparent); }
  .pe-close-spot i {
    display: flex; align-items: center; justify-content: center; flex: none; width: 20px; height: 20px; max-height: 100%; border-radius: 50%;
    background: #dedede; color: #1a1a1a; box-shadow: 0 1px 4px rgb(0 0 0 / .35); opacity: .75; transition: opacity .15s, transform .15s;
  }
  .pe-close-spot svg.ui-icon { width: 12px; height: 12px; }
  .pe-close-spot:hover i, .pe-close-spot:focus-visible i { opacity: 1; transform: scale(1.1); }
  .pe-close-spot:focus-visible { outline: none; }
  .pe-close-spot:focus-visible i { box-shadow: 0 0 0 2px var(--pe-mark); }
  button.pe-close-spot:hover:not(:disabled) { background: transparent; }
  button.pe-close-spot.strip:hover:not(:disabled) { background: color-mix(in srgb, var(--pe-mark) 8%, transparent); border-color: color-mix(in srgb, var(--pe-mark) 70%, transparent); }
  /* The inspector's card for a pick of several: the picked tiles as rows
     (no buttons of their own), then Duplicate and Delete for all. */
  .pe-picked-list { display: flex; flex-direction: column; gap: 2px; margin-bottom: 10px; }
  .pe-picked-list > .layer { cursor: default; }
  .pe-picked-acts { display: flex; flex-wrap: wrap; gap: 6px; }
  /* A tile group: its card under the picked tiles, and the line under a
     grouped tile's name (group-settings.ts). */
  .pe-group .ts-body { border: 0; margin: 0 0 8px; padding: 0; min-width: 0; }
  .pe-group-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 0 0 8px; padding: 6px 10px; border-radius: 10px; background: var(--wa-panel); font-size: 12px; color: var(--wa-muted); }
  .pe-group-words { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; }
  .pe-group-words .ui-icon { width: 14px; height: 14px; }
  /* The tile under the pointer: a thin ring. No tint, which would change the
     colors the page is being judged by. */
  .pe-tile.hov::after {
    content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
    box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--pe-mark) 75%, transparent);
  }
  /* A tile held by the pointer is drawn over the editor (pe-carry); on the page
     its place is a dashed edge. The others stand as the drop would leave
     them, and glide there. */
  .pe-tile.lifted { opacity: 0; box-shadow: none; }
  .pe-tile.pulled { z-index: 3; }
  .pe-ghost { position: absolute; z-index: 0; border-radius: 6px; pointer-events: none; border: 2px dashed color-mix(in srgb, var(--pe-mark) 55%, transparent); background: color-mix(in srgb, var(--pe-mark) 7%, transparent); }
  .pe-tile.pe-gone { z-index: 4; pointer-events: none; }
  .pe-sel { position: absolute; z-index: 3; border-radius: 6px; pointer-events: none; }
  @media (prefers-reduced-motion: no-preference) {
    .pe-screen.pe-glide .pe-tile:not(.pulled), .pe-screen.pe-glide .pe-sel:not(.pulled), .pe-screen.pe-glide .pe-ghost {
      transition: left .28s cubic-bezier(.2, .8, .3, 1), top .28s cubic-bezier(.2, .8, .3, 1), width .28s cubic-bezier(.2, .8, .3, 1), height .28s cubic-bezier(.2, .8, .3, 1);
    }
  }
  .pe-fold-text { font-size: 12px; }
  /* The carried tile and the words beside the pointer, over the whole editor,
     where nothing cuts them off (EditorGestures.placeOver sets the places). */
  .pe-over { position: fixed; inset: 0; z-index: 90; pointer-events: none; cursor: grabbing; }
  .pe-carry {
    position: absolute; left: 0; top: 0; overflow: visible; transform-origin: 0 0; opacity: .96;
    transform: translate(var(--pe-cx, -999px), var(--pe-cy, -999px)) scale(1.03);
    box-shadow: 0 0 0 2px #fff, 0 18px 38px rgb(0 0 0 / .55);
  }
  .pe-carry-n {
    position: absolute; right: -9px; top: -9px; display: grid; place-items: center; min-width: 24px; height: 24px; padding: 0 6px; border-radius: 12px;
    background: #fff; color: #10141a; font: 650 13px/1 var(--wa-font); box-shadow: 0 2px 8px rgb(0 0 0 / .4);
  }
  .pe-tag, .pe-stage-toast { background: light-dark(#10141a, #f4f6f9); color: light-dark(#f4f6f9, #10141a); box-shadow: 0 14px 32px -12px rgb(0 0 0 / .7); }
  .pe-tag {
    position: absolute; left: 0; top: 0; padding: 7px 11px; border-radius: 10px; font: 560 13px/1.2 var(--wa-font); white-space: nowrap;
    transform: translate(var(--pe-tx, -999px), var(--pe-ty, -999px));
  }
  /* What just happened, at the stage's foot, with what to do about it. */
  .pe-stage-toast {
    position: absolute; z-index: 7; left: 50%; bottom: 112px; transform: translateX(-50%); display: flex; align-items: center; gap: 10px;
    width: max-content; max-width: calc(100% - 24px); min-height: 38px; padding: 5px 14px; border-radius: 12px; font: 520 13.5px/1.3 var(--wa-font);
  }
  .pe-stage-toast:has(> button) { padding-right: 6px; }
  .pe-stage-toast > button {
    flex: none; height: 28px; margin: 0; padding: 0 11px; border: 0; border-radius: 8px; background: light-dark(#ffffff26, #0000001a); color: inherit;
    font: 620 13px/1 var(--wa-font); white-space: nowrap; cursor: pointer;
  }
  .pe-stage-toast > button:hover { background: light-dark(#ffffff3d, #0000002b); }
  .pe-stage-toast > button:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
  /* With the settings sheet up, over the sheet's top edge instead. */
  .pe-sheeted .pe-stage-toast { position: fixed; z-index: 60; bottom: auto; top: calc(var(--pe-top-h, 0px) + 12px); }
  @media (prefers-reduced-motion: no-preference) {
    .pe-stage-toast { animation: pe-toast-in .22s cubic-bezier(.2, .8, .3, 1); }
    @keyframes pe-toast-in { from { opacity: 0; transform: translate(-50%, 8px); } }
  }
  /* Filled grab points straddling the outline, half in and half out, so
     they cover as little of the tile as they can. */
  .pe-handle {
    position: absolute; pointer-events: auto; touch-action: none; border-radius: 3px;
    background: var(--pe-mark); box-shadow: 0 0 0 2px var(--pe-ground), 0 1px 3px rgba(0, 0, 0, .6);
  }
  /* Each handle catches the pointer beyond what it draws. */
  .pe-handle::before { content: ""; position: absolute; inset: -7px; }
  .pe-handle.left, .pe-handle.right { top: 50%; width: 6px; height: var(--pe-hv, 18px); margin-top: calc(var(--pe-hv, 18px) / -2); cursor: ew-resize; }
  .pe-handle.left { left: -6px; }
  .pe-handle.right { right: -6px; }
  .pe-handle.top, .pe-handle.bottom { left: 50%; width: var(--pe-hh, 18px); height: 6px; margin-left: calc(var(--pe-hh, 18px) / -2); cursor: ns-resize; }
  .pe-handle.top { top: -6px; }
  .pe-handle.bottom { bottom: -6px; }
  .pe-handle.bottomRight { right: -8px; bottom: -8px; width: 13px; height: 13px; border-radius: 50%; cursor: nwse-resize; }

  .pe-switch { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; }
  .pe-switch > input {
    appearance: none; position: relative; flex: none; width: 34px; height: 20px; margin: 0; border-radius: 999px;
    background: var(--wa-line-strong); cursor: pointer; transition: background .15s;
  }
  .pe-switch > input::after {
    content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
    background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, .3); transition: transform .15s;
  }
  .pe-switch > input:checked { background: var(--wa-accent); }
  .pe-switch > input:checked::after { transform: translateX(14px); }
  .pe-switch > input:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* The side cards. */
  .pe-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .pe-field { display: flex; flex-direction: column; gap: 3px; min-width: 0; font-size: 12px; color: var(--wa-muted); }
  .pe-field > input {
    width: 100%; min-height: 32px; padding: 0 8px; border: 1px solid var(--wa-line-strong); border-radius: var(--wa-r-sm, 8px);
    background: var(--wa-input, var(--wa-card)); color: var(--wa-ink); font: inherit; font-size: 14px;
    transition: all 0s;
  }
  /* The shared sheet's input rules tie with these or outrank them: no
     hover tint, and the focus ring still wins while hovered. */
  .pe-field > input:hover:not(:disabled) { border-color: var(--wa-line-strong); }
  .pe-field > input:focus:not(:disabled) { outline: none; box-shadow: var(--wa-ring); border-color: var(--wa-sel-ring); }
  .pe-field > input:disabled { opacity: .55; }
  .pe-presets { display: flex; flex-direction: column; }
  /* A tile's inspector: the head strip (\`renderTileStrip\`, its own rules
     in \`tileHeadStyles\`, tile-head.ts), then the four groups, which lay
     themselves out by the inspector's width. */
  .pe-tile-insp { container: pe-tile / inline-size; display: flex; flex-direction: column; min-width: 0; }
  /* Several tiles picked: what a change does and the Name they share, over
     the groups; the list of them and their actions under. */
  .pe-picked-head { display: flex; flex-direction: column; gap: 8px; padding: 4px 2px 12px; max-width: 440px; }
  .pe-picked-head .hint { margin: 0; }
  .pe-picked-name input[readonly] { color: var(--wa-muted); cursor: default; }
  .pe-picked-insp > .sec.pe-picked { margin-top: 12px; }
  /* The strip spans the inspector over the group columns
     (\`renderTileCard\`). */
  .pe-strip { position: relative; min-width: 0; }
  /* Delete in red. */
  .ts-head-acts > button.pe-strip-del:not(:disabled) { color: var(--wa-need); }
  .ts-insp .ts-sec { scroll-margin-top: 12px; }
  /* The way back to the page's settings, over the top card's rows. */
  .pe-path-back {
    display: inline-flex; align-items: center; gap: 3px; flex: none; padding: 2px 6px 2px 2px; border: 0; border-radius: 6px; background: none;
    font: inherit; font-size: 12px; color: var(--wa-muted); cursor: pointer;
  }
  .pe-path-back:hover { color: var(--wa-ink); background: var(--wa-hover); }
  .pe-path-back:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-path-sep { display: inline-flex; flex: none; opacity: .7; }
  .pe-path-sep svg.ui-icon { width: 12px; height: 12px; }
  /* The selected tile's parts on the stage (\`renderStageHeadParts\`): the
     part a settings row under the pointer stands for wears an amber ring
     (\`data-lit\`, set by \`lightHeadPart\`), the whole tile an amber edge. */
  .pe-tile > .pe-hp { position: absolute; border-radius: 4px; pointer-events: none; transition: box-shadow .15s ease-out, background-color .15s ease-out; }
  .pe-tile[data-lit="icon"] > .pe-hp[data-head-part="icon"],
  .pe-tile[data-lit="name"] > .pe-hp[data-head-part="name"],
  .pe-tile[data-lit="state"] > .pe-hp[data-head-part="state"],
  .pe-tile[data-lit="bar"] > .pe-hp[data-head-part="bar"] {
    box-shadow: 0 0 0 2px rgb(255, 179, 64); background-color: rgba(255, 179, 64, .18);
  }
  .pe-tile[data-lit="tile"] { outline: 2px solid rgb(255, 179, 64); outline-offset: 1px; }
  @media (prefers-reduced-motion: reduce) { .pe-tile > .pe-hp { transition: none; } }
  /* The section the head went to: an amber wash that fades. None with
     reduced motion (the script does not add it then either). */
  .ts-insp .pe-found { animation: pe-found ${FIND_FLASH_MS}ms ease-out; }
  @keyframes pe-found {
    0%, 55% { background-color: rgba(255, 179, 64, .22); }
    100% { background-color: transparent; }
  }
  @media (prefers-reduced-motion: reduce) { .ts-insp .pe-found { animation: none; } }
  .pe-head-tile { position: relative; display: block; flex: none; pointer-events: none; }
  /* The line under the presets that opens the four boxes: where the tile
     is, behind a chevron that turns, so it reads as a disclosure. The
     text arrow it had read as a list bullet. */
  .pe-size-more {
    display: inline-flex; align-items: center; gap: 5px; align-self: flex-start; margin-top: 6px; padding: 3px 8px 3px 4px;
    border: 0; border-radius: 6px; background: transparent; color: var(--wa-muted); font: inherit; font-size: 12px; cursor: pointer;
  }
  .pe-size-more:hover { color: var(--wa-ink); background: var(--wa-hover); }
  .pe-size-more:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-size-more[aria-expanded="true"] { color: var(--wa-ink); }
  .pe-size-chev { display: inline-flex; width: 14px; height: 14px; transform: rotate(-90deg); transition: transform .15s ease-out; }
  .pe-size-chev svg { width: 14px; height: 14px; }
  .pe-size-more[aria-expanded="true"] .pe-size-chev { transform: none; }
  /* The names in the inspector head wrap rather than being cut. */
  .insp-head .crumbs { white-space: normal; }
  .insp-head .crumbs .nm { overflow: visible; text-overflow: clip; overflow-wrap: anywhere; }
  /* Page, at the head's start with a tile or several picked: back to the
     page's own cards. */
  .insp-head button.pe-back {
    flex: none; display: inline-flex; align-items: center; gap: 2px; min-height: 24px; padding: 0 8px 0 4px;
    font: inherit; font-size: 12px; color: var(--wa-soft); cursor: pointer;
    background: transparent; border: 1px solid var(--wa-line-strong); border-radius: 999px;
  }
  .insp-head button.pe-back:hover { background: var(--wa-panel); color: var(--wa-ink); }
  .insp-head button.pe-back:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .insp-head button.pe-back svg.ui-icon { width: 13px; height: 13px; }
  /* The On the watch card's rows: the name over a line saying what it does,
     the switch at the row's end. */
  .pe-ow { display: flex; flex-direction: column; gap: 10px; padding: 4px 0 2px; }
  .pe-ow > fieldset.ts-body { margin-top: -2px; }
  .pe-switch.pe-ow-row { display: flex; align-items: center; gap: 10px; }
  .pe-ow-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .pe-ow-l { font-size: 12.5px; color: var(--wa-ink); }
  .pe-ow-d { font-size: 11.5px; line-height: 1.35; color: var(--wa-muted); overflow-wrap: anywhere; }
  .pe-ow-row > input { flex: none; }
  /* A map page's Map card: the tile's floor and room, then its look keys
     under a small "On the watch" label. */
  .pe-map-card .pe-map-sub {
    margin-top: 6px; padding-top: 10px; border-top: 1px solid var(--wa-line);
    font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--wa-muted);
  }
  .pe-chip {
    min-height: 28px; padding: 0 10px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
    background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 12px; cursor: pointer;
  }
  .pe-chip:hover:not(:disabled) { background: var(--wa-panel); }
  .pe-chip:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-chip.on { background: var(--wa-sel-bg); border-color: var(--wa-sel-ring); font-weight: 600; }
  .pe-chip:disabled { opacity: .55; cursor: default; }

  .pe-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    flex: none; min-height: 32px; padding: 0 12px; border: 1px solid var(--wa-line-strong); border-radius: 999px;
    background: var(--wa-card); color: var(--wa-ink); font: inherit; font-size: 13px; cursor: pointer;
  }
  .pe-btn:hover:not(:disabled) { background: var(--wa-panel); }
  .pe-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .pe-btn:disabled { opacity: .55; cursor: default; }
  /* Not "primary" and "danger": the shared sheet's button.primary and
     button.danger outrank .pe-btn and would restyle these. */
  .pe-btn.pe-primary { border-color: transparent; background: var(--wa-primary-bg); color: var(--wa-primary-ink); }
  .pe-btn.pe-primary:hover:not(:disabled) { background: var(--wa-primary-bg); filter: brightness(1.1); }
  .pe-btn.pe-danger { color: var(--wa-need); align-self: flex-start; }
  .pe-btn.pe-primary.pe-danger { color: #fff; background: var(--wa-need); align-self: auto; }
  .pe-btn.pe-primary.pe-danger:hover:not(:disabled) { background: var(--wa-need); }

  dialog.pe-ask {
    width: min(460px, calc(100vw - 32px)); padding: 20px; border: 1px solid var(--wa-line); border-radius: var(--wa-r-lg, 16px);
    background: var(--wa-card); color: var(--wa-ink); box-shadow: var(--wa-shadow-pop);
  }
  dialog.pe-ask::backdrop { background: rgba(0, 0, 0, .45); }
  dialog.pe-ask > * + * { margin-top: 10px; }
  dialog.pe-ask h3 { font-size: 17px; text-transform: none; letter-spacing: 0; color: var(--wa-ink); overflow-wrap: anywhere; }
  dialog.pe-ask p { font-size: 14px; line-height: 1.4; }
  dialog.pe-ask p.pe-muted { font-size: 13px; }
  .pe-ask-list { margin-top: 4px; padding-left: 20px; font-size: 14px; line-height: 1.45; }
  .pe-ask-foot { display: flex; justify-content: flex-end; gap: 8px; padding-top: 6px; }

  /* The page's tick row, over the stage (renderPageTicks): a chip per
     device, the library's ticks (libraryTicksStyles). */
  .pe-lib-hint { margin: 0; font-size: 12px; line-height: 1.4; color: var(--wa-muted); }
  /* The delete question's two long answers wrap under each other. */
  .pe-ask-foot:has(.pe-del-all) { flex-wrap: wrap; }
  /* The Add tile dialog (dialog.pe-add-dialog): its title and a close
     button, then the module's body. */
  .pe-ask-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
  .pe-ask-head > .pe-icon-btn { margin: -4px -6px 0 0; }

  :host([narrow]) { --cf-pad: 12px; }
  @container (max-width: 820px) {
    .pe-hint { display: none; }
  }
`, tileSettingsStyles, tileHeadStyles, specialSettingsStyles, liveSettingsStyles, appSettingsStyles, designerSettingsStyles, templateEditorStyles, pageSettingsStyles, addTileStyles, tileLookStyles, styleCardStyles, smartSettingsStyles, libraryModeStyles, onEachDeviceStyles, headBarStyles, editorStackStyles, editorLevelStyles, fitFoldStyles];
