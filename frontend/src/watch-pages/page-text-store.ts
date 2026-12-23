// What Home Assistant makes of the templates on the pages a list draws small:
// the cards and rows of the Pages tab, and a device's own pages. The page
// editor keeps its page's renders fresh (`editor-context.ts`); a small picture
// asks once per text and keeps the answer, so a tab of many pages costs one
// command and not one every 30 seconds.
//
// Until the answer is in, and for as long as Home Assistant cannot give one, a
// template tile shows the words it always holds (`templateFixedWords`), never
// the "..." the editor's stage shows while its first answer is out.

import { type HassLike, type RenderResult, renderTemplates } from "../ha-api.js";
import { type WatchTemplateRender, isWatchTemplateTile, watchRenderRefused, watchTemplateRequests, watchTemplateText } from "./app-model.js";
import { type WatchPage, watchPageTiles } from "./model.js";

/** How many templates one command takes (`RENDER_VALUES_MAX_KEYS`). */
const TEXTS_AT_ONCE = 256;
/** How long after a refusal, or a command that failed, a text is asked about
 * again, by the next picture drawn that holds it. */
export const PAGE_TEXT_RETRY_MS = 30_000;

/** The words of a template that stand whatever its values are, with the values
 * left out: "Lights on" of "Lights {{ n }} on". Empty for one with a condition
 * or a loop, whose words are not all shown at once. */
export function templateFixedWords(text: string): string {
  const said = text.replace(/\{#[\s\S]*?#\}/g, "");
  if (said.includes("{%")) return "";
  return said.replace(/\{\{[\s\S]*?\}\}/g, " ").replace(/[^\S\n]+/g, " ").replace(/ *\n */g, "\n").trim();
}

type Later = (run: () => void) => void;

export class PageTextStore {
  /** The answers by the template's own text: two pages with the same one share
   * it, and an edited one is asked about afresh. */
  private readonly answers = new Map<string, RenderResult>();
  /** Asked, or not to be asked again yet: until when. */
  private readonly held = new Map<string, number>();
  private waiting = new Set<string>();
  private tick = 0;
  /** Each page's renders as last handed out, the same object until an answer
   * comes in, so a kept picture stays kept. */
  private readonly made = new WeakMap<WatchPage, { tick: number; renders: ReadonlyMap<string, WatchTemplateRender> }>();

  constructor(
    private readonly hass: () => HassLike | undefined,
    private readonly changed: () => void,
    private readonly later: Later = (run) => queueMicrotask(run),
    private readonly now: () => number = () => Date.now(),
  ) {}

  /** A page's renders by the preview's keys (`WatchPagePreviewInput.templates`),
   * and a command on its way for the texts nothing is known of. */
  readonly rendersOf = (page: WatchPage): ReadonlyMap<string, WatchTemplateRender> => {
    const requests = watchTemplateRequests(page);
    for (const text of Object.values(requests)) this.want(text);
    const kept = this.made.get(page);
    if (kept?.tick === this.tick) return kept.renders;
    const renders = new Map<string, WatchTemplateRender>();
    for (const [key, text] of Object.entries(requests)) {
      const result = this.answers.get(text);
      if (result !== undefined) renders.set(key, { text, result });
    }
    for (const tile of watchPageTiles(page)) {
      if (typeof tile.id !== "string" || !isWatchTemplateTile(tile) || renders.has(tile.id)) continue;
      const text = watchTemplateText(tile);
      const name = typeof tile.customLabel === "string" ? tile.customLabel.trim() : "";
      renders.set(tile.id, { text, result: { ok: true, value: templateFixedWords(text) || name } });
    }
    this.made.set(page, { tick: this.tick, renders });
    return renders;
  };

  private want(text: string): void {
    if (this.answers.has(text) || this.waiting.has(text) || (this.held.get(text) ?? 0) > this.now() || this.hass() === undefined) return;
    // Everything one draw asks for goes in one command.
    if (this.waiting.size === 0) this.later(() => void this.ask());
    this.waiting.add(text);
  }

  private async ask(): Promise<void> {
    const texts = [...this.waiting];
    this.waiting = new Set();
    for (const text of texts) this.held.set(text, Infinity);
    for (let i = 0; i < texts.length; i += TEXTS_AT_ONCE) {
      const some = texts.slice(i, i + TEXTS_AT_ONCE);
      const hass = this.hass();
      let reply: Readonly<Record<string, RenderResult>> = {};
      try {
        if (hass !== undefined) reply = await renderTemplates(hass, Object.fromEntries(some.map((text, k) => [`t${k}`, text])));
      } catch {
        // Asked again later: a dropped socket says nothing about a template.
      }
      let news = false;
      some.forEach((text, k) => {
        const result = reply[`t${k}`];
        const said = result !== undefined && !watchRenderRefused(result) && (!result.ok || typeof result.value === "string");
        if (!said) this.held.set(text, this.now() + PAGE_TEXT_RETRY_MS);
        else {
          this.held.delete(text);
          this.answers.set(text, result);
          news = true;
        }
      });
      if (news) {
        this.tick += 1;
        this.changed();
      }
    }
  }
}
