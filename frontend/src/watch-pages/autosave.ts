// When an edit is saved by itself: about a second after the last change, one
// save at a time, and again until it lands when Home Assistant is away.
//
// This knows nothing of pages. `AutosaveTarget` says whether there is anything
// to save and saves it; the page editor puts its draft behind one
// (`editor-save.ts`). It lives on after the element that made it, so an edit
// made just before the person leaves is still sent.

/** How long after the last change a save goes out, ms. */
export const AUTOSAVE_AFTER = 1000;
/** How often an edit still going on is looked at again, ms. */
export const AUTOSAVE_LOOK = 400;
/** How long after a save that did not land the next one goes, ms. The last
 * stands for every one after. */
export const AUTOSAVE_AGAIN: readonly number[] = [2000, 5000, 10000, 20000, 30000];

/**
 * How a send ended. `saved`: Home Assistant has it. `offline` and `trouble`:
 * it does not, and the same send may land later. `refused`: it never will as
 * it is, so the next change is waited for.
 */
export type AutosaveEnd = "saved" | "offline" | "trouble" | "refused";

export interface AutosaveTarget {
  /** Whether there is anything to save. */
  dirty(): boolean;
  /** Save it all. Never rejects. */
  send(): Promise<AutosaveEnd>;
}

/**
 * Where the saving stands: `saved`; `soon`, a change waits for its second;
 * `editing`, it waits for the end of the typing or the drag it is part of;
 * `saving`; `asking`, a question comes first; and the ends that did not save.
 */
export type AutosaveState = "saved" | "soon" | "editing" | "saving" | "asking" | "offline" | "trouble" | "refused";

export interface AutosaveClock {
  set(fn: () => void, ms: number): unknown;
  clear(timer: unknown): void;
}

const REAL_CLOCK: AutosaveClock = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
};

export class Autosave {
  /** Whether an edit is still going on, which a save by itself waits for: a
   * half typed text or a half made drag is never sent. */
  hold?: () => boolean;
  /** Whether something has to be asked before this can be saved. Called just
   * before a send; true stops it until `changed`, `now` or `wake`. */
  ask?: () => boolean;
  /** Told whenever `state` moves. */
  onState?: () => void;

  private at: AutosaveState = "saved";
  private timer: unknown;
  private running?: Promise<AutosaveEnd>;
  /** Saves in a row that did not land. */
  private misses = 0;

  constructor(private readonly target: AutosaveTarget, private readonly clock: AutosaveClock = REAL_CLOCK) {}

  get state(): AutosaveState {
    return this.at;
  }

  /** Whether what is not saved goes out by itself, with nobody's help. */
  get onItsWay(): boolean {
    return this.at === "soon" || this.at === "editing" || this.at === "saving";
  }

  /** Something changed. */
  changed(): void {
    if (this.running !== undefined) return;
    if (!this.target.dirty()) {
      this.stop();
      this.misses = 0;
      this.go("saved");
      return;
    }
    // Home Assistant is away: the words stay, and the next try is this one.
    if (this.at !== "offline") this.go("soon");
    this.later(AUTOSAVE_AFTER);
  }

  /** Home Assistant is back: try at once what did not land. */
  wake(): void {
    if (this.running !== undefined || (this.at !== "offline" && this.at !== "trouble")) return;
    this.misses = 0;
    this.later(0);
  }

  /**
   * Save now, without waiting for the second, for the end of an edit or for a
   * question. A save that is out is waited for, and what changed since goes
   * after it. Whether everything is saved.
   */
  async now(): Promise<boolean> {
    for (let tries = 0; tries < 3; tries++) {
      if (this.running !== undefined) await this.running;
      else if (!this.target.dirty()) {
        this.changed();
        return true;
      } else if (await this.send() !== "saved") return false;
    }
    return !this.target.dirty();
  }

  private stop(): void {
    if (this.timer !== undefined) this.clock.clear(this.timer);
    this.timer = undefined;
  }

  private later(ms: number): void {
    this.stop();
    this.timer = this.clock.set(() => {
      this.timer = undefined;
      this.due();
    }, ms);
  }

  private due(): void {
    if (this.running !== undefined) return;
    if (!this.target.dirty()) {
      this.changed();
      return;
    }
    if (this.hold?.() === true) {
      this.go("editing");
      this.later(AUTOSAVE_LOOK);
      return;
    }
    if (this.ask?.() === true) {
      this.go("asking");
      return;
    }
    void this.send();
  }

  private send(): Promise<AutosaveEnd> {
    this.stop();
    // Out before it is sent: getting it ready may change what is saved, and
    // that is part of this save.
    let over!: (end: AutosaveEnd) => void;
    const running = new Promise<AutosaveEnd>((resolve) => { over = resolve; });
    this.running = running;
    this.go("saving");
    void this.target.send().catch((): AutosaveEnd => "trouble").then((end) => {
      this.running = undefined;
      this.ended(end);
      over(end);
    });
    return running;
  }

  private ended(end: AutosaveEnd): void {
    if (end === "saved") {
      this.misses = 0;
      // What changed while it was out has its own second.
      this.at = "saved";
      if (this.target.dirty()) this.changed();
      else this.onState?.();
      return;
    }
    if (!this.target.dirty()) {
      this.changed();
      return;
    }
    if (end !== "refused") {
      this.later(AUTOSAVE_AGAIN[Math.min(this.misses, AUTOSAVE_AGAIN.length - 1)]!);
      this.misses++;
    }
    this.go(end);
  }

  private go(state: AutosaveState): void {
    if (state === this.at) return;
    this.at = state;
    this.onState?.();
  }
}
