// The look the tabs that list things across devices share: the Pages and
// Status pages tabs (`all-pages.ts`) and the Menus tab
// (`watch-menus/all-menus.ts`). The title and its line, then one outlined
// surface holding the head (the view switch and the search), the board
// or the cards, and the foot; each card its name, its picture, its device
// chips and Devices. What only one tab has (Multi select's bar, New page, a
// page's picture) stays in that tab's own sheet.

import { css } from "lit";

export const listTabStyles = css`
  :host { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; color: var(--wa-ink); }
  * { box-sizing: border-box; }
  svg { display: block; }
  button { font: inherit; color: inherit; }
  /* The page, the Complications list page's (\`list-page.ts\`): the title
     and its line, then one outlined surface holding the head, the device
     tabs, the bar, the cards and the foot. */
  .ap-page {
    --ap-top: 26px;
    flex: 1 1 auto; min-height: 0; overflow: auto; box-sizing: border-box;
    padding: var(--ap-top) 36px 80px; scrollbar-width: thin; scrollbar-color: var(--wa-line-strong) transparent;
    background: var(--wa-bg); color: var(--wa-ink);
  }
  .ap-wrap { min-width: 0; display: flex; flex-direction: column; gap: 20px; }
  .ap-head { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .ap-head h1 { flex: 1; min-width: 0; margin: 0; font-size: 30px; line-height: 1.2; font-weight: 640; letter-spacing: -.03em; }
  .ap-warn { margin: 0; font-size: 12.5px; color: var(--wa-need); }
  .ap-empty { margin: 0; padding: 18px 4px; font-size: 13px; color: var(--wa-muted); }

  /* An icon button after a board row's name. */
  .bd-act {
    display: inline-flex; align-items: center; justify-content: center; flex: none; width: 26px; height: 26px; padding: 0;
    border-radius: 6px; border: 1px solid transparent; background: none; color: var(--wa-muted); cursor: pointer;
  }
  .bd-act svg { width: 14px; height: 14px; }
  .bd-act.danger:hover:not(:disabled) { color: var(--error-color, #b42318); border-color: color-mix(in srgb, var(--error-color, #b42318) 45%, var(--wa-line)); }
  .bd-act:focus-visible { outline: none; box-shadow: var(--wa-ring); opacity: 1; }
  .bd-act:disabled { opacity: .45; cursor: default; }
  /* A delete's question, under the card's devices or across the row. */
  .ap-ask { display: flex; flex-direction: column; gap: 6px; font-size: 12px; line-height: 1.4; color: var(--wa-ink); }
  .ap-ask b { font-weight: 600; }
  .ap-ask-acts { display: flex; flex-wrap: wrap; gap: 6px; }
  .ap-ask-btn {
    display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 999px;
    border: 1px solid var(--wa-line-strong); background: var(--wa-panel, var(--wa-card)); color: var(--wa-ink);
    font: inherit; font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .ap-ask-btn:hover { background: var(--wa-hover); }
  .ap-ask-btn:focus-visible { outline: none; box-shadow: var(--wa-ring); }
  .ap-ask-btn.danger {
    color: var(--error-color, #b42318);
    border-color: color-mix(in srgb, var(--error-color, #b42318) 45%, var(--wa-line));
    background: color-mix(in srgb, var(--error-color, #b42318) 10%, var(--wa-panel, var(--wa-card)));
  }
  @media (max-width: 640px) {
    .ap-page { --ap-top: 18px; padding: var(--ap-top) 16px 48px; }
    .ap-head h1 { font-size: 24px; }
  }
`;
