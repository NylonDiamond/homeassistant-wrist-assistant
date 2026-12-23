/**
 * The page editor's settings sections (Jesse's pick A, 2026-12-19,
 * `docs/panel-page-editor-mocks-2026-12` in the app repo): one grouped list
 * of sections, each with a filled icon square in its own color, what it
 * holds now on its line, and a tinted body when open.
 *
 * Open what fits: a section nobody opened or shut opens while the settings
 * column has room for it, in order, and the first one always opens. Once
 * one would make the column scroll, it and every one after it stay folded.
 * A section the person opened or shut keeps that (`uiState`, by its key),
 * whatever the room. A row of the sections' names sticks to the top: it
 * lights the section in view and goes to one in a click.
 */
import { css, html, nothing, type TemplateResult } from "lit";
import { type UiIconName, uiIcon } from "../ui-icons.js";

/** One section of a fold list. */
export interface FoldSpec {
  /** Its `uiState` key: true or false once the person opened or shut it. */
  key: string;
  title: string;
  /** The jump row's word, when the title is long. */
  short?: string;
  icon: UiIconName;
  /** Its color: the icon square and the open body's tint. */
  hue: string;
  /** What it holds now, on its line while folded. */
  summary?: TemplateResult | string;
  /** Something in it is not the default: the blue dot. */
  changed?: boolean;
  /** Takes the whole width where the list runs in columns. */
  wide?: boolean;
  /** Never opened by the fit: only the person opens it. */
  folded?: boolean;
  /** No head to fold it by: its body always shows (the tile's look cards). */
  bare?: boolean;
  body: TemplateResult | typeof nothing;
}

/** Where the column's fit keeps the sections it opened. */
const AUTO_KEY = "fit-folds:auto";

function autoSet(uiState: ReadonlyMap<string, unknown>): ReadonlySet<string> {
  const v = uiState.get(AUTO_KEY);
  return v instanceof Set ? (v as Set<string>) : new Set();
}

/** Whether a section is open: as the person left it, else as the fit has it. */
export function foldOpen(uiState: ReadonlyMap<string, unknown>, key: string): boolean {
  const own = uiState.get(key);
  return typeof own === "boolean" ? own : autoSet(uiState).has(key);
}

/** Open a section as if the person had (a jump to one of its settings). */
export function openFold(uiState: Map<string, unknown>, key: string): void {
  uiState.set(key, true);
}

/** A section's color square, for a row drawn outside a list. */
export function foldIcon(icon: UiIconName): TemplateResult {
  return html`<span class="ff-ic" aria-hidden="true">${uiIcon(icon)}</span>`;
}

/** A small color dot before a summary. */
export function foldSwatch(color: string): TemplateResult {
  return html`<i class="ff-sw" style=${`background:${color}`}></i>`;
}

/**
 * The sections as one grouped list, with the jump row above them when there
 * are three or more (never for a list that opens every section by itself). `context` names what they belong to (the page or the
 * tile and its tab): a new context is fitted again.
 */
export function renderFoldList(
  uiState: Map<string, unknown>,
  specs: readonly (FoldSpec | typeof nothing)[],
  context: string,
  requestUpdate: () => void,
  extraClass = "",
  /** Open every section the person did not set, room or not (the tile's
   * settings, Jesse 2026-12-19: everything on screen). */
  openAll = false,
): TemplateResult | typeof nothing {
  const shown = specs.filter((s): s is FoldSpec => s !== nothing && s.body !== nothing);
  if (shown.length === 0) return nothing;
  const jump = (e: Event, key: string) => {
    const wrap = (e.currentTarget as HTMLElement).closest<HTMLElement>(".ff-wrap");
    if (!foldOpen(uiState, key)) {
      uiState.set(key, true);
      requestUpdate();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      wrap?.querySelector<HTMLElement>(`.ff[data-fit="${CSS.escape(key)}"]`)?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }));
  };
  return html`<div class="ff-wrap ${extraClass}" data-fit-ctx=${context} data-fit-all=${openAll ? "1" : nothing}>
    ${shown.length < 3 || openAll ? nothing : html`<nav class="ff-jump" aria-label="Go to a section">
      ${shown.map((s, i) => html`<button type="button" class=${i === 0 ? "ff-j on" : "ff-j"} data-j=${s.key} style=${`--h:${s.hue}`}
        @click=${(e: Event) => jump(e, s.key)}><i aria-hidden="true"></i>${s.short ?? s.title}</button>`)}
    </nav>`}
    <div class="ff-list">${shown.map((s) => renderFold(uiState, s, requestUpdate))}</div>
  </div>`;
}

function renderFold(uiState: Map<string, unknown>, s: FoldSpec, requestUpdate: () => void): TemplateResult {
  if (s.bare === true) {
    return html`<section class=${`ff open bare${s.wide === true ? " wide" : ""}`} data-fit=${s.key} data-folded="1" style=${`--h:${s.hue}`} aria-label=${s.title}>
      <div class="ff-bare">${s.body}</div>
    </section>`;
  }
  const open = foldOpen(uiState, s.key);
  const toggle = () => { uiState.set(s.key, !open); requestUpdate(); };
  return html`<section class=${`ff${open ? " open" : ""}${s.wide === true ? " wide" : ""}`} data-fit=${s.key} data-folded=${s.folded === true ? "1" : nothing} style=${`--h:${s.hue}`}>
    <button type="button" class="ff-h" aria-expanded=${open ? "true" : "false"} @click=${toggle}>
      ${foldIcon(s.icon)}
      <span class="ff-t">${s.title}${s.changed === true ? html`<i class="ff-dot" title="Not the default" aria-label="changed"></i>` : nothing}</span>
      <span class="ff-sum">${s.summary ?? nothing}</span>
      <span class="ff-ch" aria-hidden="true">${uiIcon("right")}</span>
    </button>
    <div class="ff-b" ?hidden=${!open}>${s.body}</div>
  </section>`;
}

/** What each scroller was last fitted for. */
const fitted = new WeakMap<HTMLElement, string>();
/** The scrollers whose size and scroll are watched already. */
const watched = new WeakSet<HTMLElement>();

/**
 * Fit the sections in `scroller` to its height, when what it shows or its
 * height changed since the last fit. Call after every draw; it measures
 * only then. Calls `requestUpdate` when the sections it opens changed.
 */
export function fitFolds(scroller: HTMLElement | null, uiState: Map<string, unknown>, requestUpdate: () => void): void {
  if (scroller === null) return;
  if (!watched.has(scroller)) {
    watched.add(scroller);
    if (typeof ResizeObserver !== "undefined") {
      let last = scroller.clientHeight;
      new ResizeObserver(() => {
        if (Math.abs(scroller.clientHeight - last) < 2) return;
        last = scroller.clientHeight;
        fitFolds(scroller, uiState, requestUpdate);
      }).observe(scroller);
    }
    scroller.addEventListener("scroll", () => lightJump(scroller), { passive: true });
  }
  const wrap = scroller.querySelector<HTMLElement>(".ff-wrap");
  if (wrap === null) return;
  const secs = [...wrap.querySelectorAll<HTMLElement>(":scope > .ff-list > .ff")];
  const sig = `${wrap.dataset.fitCtx ?? ""}|${secs.map((s) => s.dataset.fit).join(",")}|${scroller.clientHeight}`;
  if (fitted.get(scroller) === sig) return;
  fitted.set(scroller, sig);
  // Some sections draw their content a moment later (the round quick menu,
  // a picture): look once more then, and fit again if the column now scrolls.
  setTimeout(() => {
    if (fitted.get(scroller) !== sig || scroller.scrollHeight <= scroller.clientHeight + 1) return;
    fitted.delete(scroller);
    fitFolds(scroller, uiState, requestUpdate);
  }, 600);
  // A column that does not scroll on its own (one column on a narrow
  // screen) has no room to fit: the first section opens.
  const scrolls = getComputedStyle(scroller).overflowY;
  const own = (s: HTMLElement) => uiState.get(s.dataset.fit ?? "");
  const next = new Set<string>();
  if (wrap.dataset.fitAll === "1") {
    for (const s of secs) if (s.dataset.folded !== "1" && own(s) === undefined) next.add(s.dataset.fit ?? "");
  } else if (scrolls !== "auto" && scrolls !== "scroll") {
    const first = secs[0];
    if (first !== undefined && own(first) === undefined) next.add(first.dataset.fit ?? "");
  } else {
    // Measure in place: fold every section the person did not set, then
    // open them in order while the column has room. Each is put back as
    // drawn after, so the next draw sets them from the result.
    const was = secs.map((s) => ({ s, open: s.classList.contains("open"), body: s.querySelector<HTMLElement>(":scope > .ff-b") }));
    const set = (s: HTMLElement, body: HTMLElement | null, open: boolean) => {
      s.classList.toggle("open", open);
      if (body !== null) body.hidden = !open;
    };
    for (const w of was) set(w.s, w.body, own(w.s) === true);
    const top = scroller.scrollTop;
    let full = false;
    for (const w of was) {
      if (own(w.s) !== undefined || full || w.s.dataset.folded === "1") continue;
      set(w.s, w.body, true);
      if (scroller.scrollHeight > scroller.clientHeight + 1 && w !== was[0]) {
        set(w.s, w.body, false);
        full = true;
        continue;
      }
      next.add(w.s.dataset.fit ?? "");
    }
    for (const w of was) set(w.s, w.body, w.open);
    scroller.scrollTop = top;
  }
  const before = autoSet(uiState);
  if (before.size === next.size && [...next].every((k) => before.has(k))) return;
  uiState.set(AUTO_KEY, next);
  requestUpdate();
}

/** Light the jump row's name of the section at the top of the column. */
function lightJump(scroller: HTMLElement): void {
  const wrap = scroller.querySelector<HTMLElement>(".ff-wrap");
  const jump = wrap?.querySelector<HTMLElement>(":scope > .ff-jump");
  if (wrap == null || jump == null) return;
  const line = jump.getBoundingClientRect().bottom + 12;
  const secs = [...wrap.querySelectorAll<HTMLElement>(":scope > .ff-list > .ff")];
  let at = secs[0]?.dataset.fit;
  for (const s of secs) if (s.getBoundingClientRect().top <= line) at = s.dataset.fit;
  // At the very end, the last section is the one being read.
  if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) at = secs[secs.length - 1]?.dataset.fit ?? at;
  for (const b of jump.querySelectorAll<HTMLElement>(".ff-j")) b.classList.toggle("on", b.dataset.j === at);
}

export const fitFoldStyles = css`
  .ff-wrap { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  /* The jump row: one line of names that sticks to the column's top. */
  .ff-jump {
    position: sticky; top: 0; z-index: 4; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
    margin: -4px -4px 0; padding: 6px 4px 8px; background: var(--ff-bg, var(--wa-bg));
  }
  .ff-jump::-webkit-scrollbar { display: none; }
  .ff-j {
    flex: none; display: inline-flex; align-items: center; gap: 7px; height: 30px; padding: 0 12px 0 10px;
    border: 1px solid var(--edge, var(--wa-line)); border-radius: 999px; background: var(--sheet, var(--wa-card));
    color: var(--sub, var(--wa-muted)); font: 520 12.5px var(--wa-font); cursor: pointer; white-space: nowrap;
    transition: background .15s, color .15s, border-color .15s;
  }
  .ff-j > i { width: 8px; height: 8px; border-radius: 50%; background: var(--h); }
  .ff-j:hover { color: var(--wa-ink); }
  .ff-j.on { color: var(--wa-ink); border-color: color-mix(in srgb, var(--h) 55%, transparent); background: color-mix(in srgb, var(--h) 18%, var(--sheet, var(--wa-card))); }
  .ff-j:focus-visible { outline: none; box-shadow: var(--wa-ring); }

  /* The list: one card, its sections split by hairlines. */
  .ff-list {
    display: flex; flex-direction: column; min-width: 0; overflow: clip;
    background: var(--sheet, var(--wa-card)); border: 1px solid var(--edge, var(--wa-line)); border-radius: 18px;
  }
  .ff { position: relative; min-width: 0; scroll-margin-top: 46px; }
  .ff + .ff { border-top: 1px solid var(--edge, var(--wa-line)); }
  /* Open: the head keeps the section's color, the body only a hint of it. */
  .ff.open { background: color-mix(in srgb, var(--h) 2.5%, var(--sheet, var(--wa-card))); }
  .ff.open > button.ff-h { background: color-mix(in srgb, var(--h) 11%, var(--sheet, var(--wa-card))); }
  .ff.open > button.ff-h:hover { background: color-mix(in srgb, var(--h) 14%, var(--sheet, var(--wa-card))); }
  .ff.open + .ff, .ff + .ff.open { border-top-color: color-mix(in srgb, var(--h) 22%, var(--edge, var(--wa-line))); }
  button.ff-h {
    display: flex; align-items: center; gap: 13px; width: 100%; min-height: 56px; padding: 10px 16px 10px 14px;
    border: 0; background: none; color: var(--wa-ink); text-align: left; cursor: pointer; font: inherit;
  }
  button.ff-h:hover { background: color-mix(in srgb, var(--h) 7%, transparent); }
  button.ff-h:focus-visible { outline: none; box-shadow: inset var(--wa-ring); border-radius: 18px; }
  .ff-ic {
    flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px;
    background: var(--h); color: #fff;
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .22), 0 1px 2px rgb(0 0 0 / .18);
  }
  .ff-ic svg { width: 17px; height: 17px; }
  .ff-t { display: inline-flex; align-items: center; gap: 7px; flex: none; font: 580 14.5px/1.2 var(--wa-font); letter-spacing: -.012em; }
  .ff-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--ts-blue, var(--wa-hue-blue, #4c8dff)); }
  .ff-sum {
    flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: flex-end; gap: 7px;
    color: var(--sub, var(--wa-muted)); font: 450 13px var(--wa-font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .ff.open .ff-sum { visibility: hidden; }
  .ff-sw { flex: none; width: 12px; height: 12px; border-radius: 4px; box-shadow: inset 0 0 0 1px rgb(255 255 255 / .18); }
  .ff-ch { flex: none; display: inline-flex; color: var(--sub, var(--wa-muted)); transition: transform .2s ease-out; }
  .ff-ch svg { width: 15px; height: 15px; }
  .ff.open .ff-ch { transform: rotate(90deg); color: color-mix(in srgb, var(--h) 70%, var(--wa-ink)); }
  .ff-b { padding: 10px 14px 16px; min-width: 0; animation: ts-reveal .18s ease-out; }
  .ff-b[hidden] { display: none; }
  /* A section with no head: its body on the list's own ground. */
  .ff.bare, .ff.bare.open { background: none; }
  .ff-bare { padding: 12px; min-width: 0; }
  /* What a section holds stands on its tint: no card of its own. */
  .ff-b :is(.ts-top, .ts-sec, .ts-top-row, .ts-grp, .ts-run) { background: transparent !important; box-shadow: none !important; border-color: transparent !important; }
  .ff-b .ts-run-h, .ff-b > .ts-grp > .ts-grp-h, .ff-b > .pe-pg-devs > .ts-top-lab { display: none; }
  .ff-b :is(.ts-top-row, .ts-sec) + :is(.ts-top-row, .ts-sec) { border-top: 1px solid var(--edge, var(--wa-line)) !important; border-radius: 0; }
  /* The page's Layout: one well per screen, in the section's tint. */
  .ff-b .settings-devices .pe-screen-lines { background: color-mix(in srgb, var(--h) 3%, light-dark(#fff, #12151a)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--h) 10%, var(--edge, var(--wa-line))); }
  @media (prefers-reduced-motion: reduce) { .ff-b { animation: none; } .ff-ch, .ff-j { transition: none; } }
`;
