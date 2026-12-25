// A picture drawn only once it is on the screen, and again only when what it
// shows changed: Add a tile and Works as hold up to a hundred of them. The ones
// that come into view together are drawn a few at a time, so a scroll never
// waits for them. Where the browser cannot tell what is on the screen, each is
// drawn at once.
//
// Used as the only child of the element that is watched, which has a size of
// its own while it is empty: `<span class="well">${whenSeen(deps, draw)}</span>`.

import { noChange } from "lit";
import { AsyncDirective, type ChildPart, directive } from "lit/async-directive.js";

/** How far off the screen a picture is drawn already, so a slow scroll finds
 * it there. */
const NEAR = "240px";
/** How long one frame goes on drawing, ms. */
const FRAME_MS = 7;

type Seen = (on: boolean) => void;

const watched = new WeakMap<Element, Seen>();
let observer: IntersectionObserver | undefined;

function watch(el: Element, tell: Seen): boolean {
  if (typeof IntersectionObserver === "undefined") return false;
  // `scrollMargin` is the same room inside a list that scrolls by itself.
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) watched.get(entry.target)?.(entry.isIntersecting);
  }, { rootMargin: NEAR, scrollMargin: NEAR } as IntersectionObserverInit);
  watched.set(el, tell);
  observer.observe(el);
  return true;
}

function unwatch(el: Element): void {
  watched.delete(el);
  observer?.unobserve(el);
}

const waiting = new Set<() => void>();
let frame = 0;

function drawSoon(job: () => void): void {
  waiting.add(job);
  if (frame !== 0) return;
  const run = () => {
    const until = performance.now() + FRAME_MS;
    for (const one of waiting) {
      waiting.delete(one);
      one();
      if (performance.now() >= until) break;
    }
    frame = waiting.size > 0 ? requestAnimationFrame(run) : 0;
  };
  frame = requestAnimationFrame(run);
}

class WhenSeen extends AsyncDirective {
  private deps: readonly unknown[] | undefined;
  private draw: (() => unknown) | undefined;
  private el: Element | undefined;
  private seen = false;
  /** What is drawn is older than `deps`, or nothing is drawn yet. */
  private stale = true;

  render(_deps: readonly unknown[], draw: () => unknown): unknown {
    return draw();
  }

  override update(part: ChildPart, [deps, draw]: [readonly unknown[], () => unknown]): unknown {
    const held = this.deps;
    const same = held !== undefined && held.length === deps.length && deps.every((one, i) => Object.is(one, held[i]));
    this.deps = deps;
    this.draw = draw;
    if (!same) this.stale = true;
    if (this.el === undefined && part.parentNode instanceof Element) this.look(part.parentNode);
    // One that is on the screen changes with the rest of the draw.
    if (!this.stale || (!this.seen && this.el !== undefined)) return noChange;
    this.stale = false;
    return draw();
  }

  private readonly job = (): void => {
    if (!this.isConnected || !this.seen || !this.stale || this.draw === undefined) return;
    this.stale = false;
    this.setValue(this.draw());
  };

  private look(el: Element): void {
    const is = watch(el, (on) => {
      this.seen = on;
      if (on && this.stale) drawSoon(this.job);
    });
    if (is) this.el = el;
  }

  protected override disconnected(): void {
    if (this.el !== undefined) unwatch(this.el);
    this.seen = false;
    waiting.delete(this.job);
  }

  protected override reconnected(): void {
    if (this.el !== undefined) this.look(this.el);
  }
}

export const whenSeen = directive(WhenSeen);
