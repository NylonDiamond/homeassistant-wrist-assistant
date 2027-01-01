// Dragging a row of a list (`devices-view.ts`): the row comes off the list and
// follows the pointer, the others slide aside, and the order is asked for once,
// when it is let go. Nothing is drawn again in between: a list of live pages
// takes longer to draw than a frame lasts, and the browser's own drag and drop
// shows a picture that lags behind the pointer. So all of it is done here on
// the elements that are there, and the caller holds its drawing back until
// `onEnd`.

/** How far the pointer goes before a press is a drag. */
const LIFT_PX = 5;
/** How near the list's edge it scrolls, and how fast at most, per second. */
const EDGE_PX = 52;
const EDGE_SPEED = 900;
const SETTLE_MS = 170;
const EASE = "cubic-bezier(.2, .8, .2, 1)";

export interface RowBox {
  top: number;
  height: number;
}

/** Where the held row goes: how many of the others stand before it when its
 * middle is at `middle`. Worked out from where the rows were when it was
 * picked up, so a row that slides aside never changes the answer. */
export function rowSpot(boxes: readonly RowBox[], from: number, middle: number): number {
  const held = boxes[from]!;
  const step = rowStep(boxes, from);
  let spot = 0;
  boxes.forEach((box, i) => {
    if (i === from) return;
    const top = i > from ? box.top - step : box.top;
    if (middle > top + (box.height + held.height) / 2) spot += 1;
  });
  return spot;
}

/** How far the rest close up when the row at `from` leaves. */
export function rowStep(boxes: readonly RowBox[], from: number): number {
  const held = boxes[from]!;
  const next = boxes[from + 1];
  const before = boxes[from - 1];
  return next !== undefined ? next.top - held.top : before !== undefined ? held.top + held.height - before.top - before.height : held.height;
}

/** How far the row at `i` slides while the one at `from` is to go to `spot`. */
export function rowShift(boxes: readonly RowBox[], from: number, spot: number, i: number): number {
  const step = rowStep(boxes, from);
  if (i === from) {
    const between = spot > from ? boxes.slice(from + 1, spot + 1) : boxes.slice(spot, from);
    const way = between.reduce((sum, box) => sum + box.height + (step - boxes[from]!.height), 0);
    return spot > from ? way : -way;
  }
  if (i > from && i <= spot) return -step;
  if (i < from && i >= spot) return step;
  return 0;
}

/** How fast the list scrolls with the pointer at `y`, in px per second: faster
 * nearer its edge, still in the middle of it. */
export function edgeSpeed(y: number, top: number, bottom: number): number {
  const edge = Math.min(EDGE_PX, (bottom - top) / 4);
  if (edge <= 0) return 0;
  const into = y < top + edge ? y - top - edge : y > bottom - edge ? y - bottom + edge : 0;
  return Math.max(-1, Math.min(1, into / edge)) * EDGE_SPEED;
}

export interface RowDragOptions {
  /** The rows of the list, in the order they show. */
  rows: readonly HTMLElement[];
  row: HTMLElement;
  /** Where the row in hand is put, over everything. */
  layer: HTMLElement;
  still: boolean;
  /** The press became a drag: draw nothing until `onEnd`. */
  onLift: () => void;
  /** The element under the pointer that takes the row itself (a device), or
   * `"none"` where neither it nor the list does. */
  target: (x: number, y: number) => HTMLElement | "none" | undefined;
  /** It is over, and the elements are as they were. `spot` is the new place in
   * the list, `target` what it was let go on; neither when it was called off. */
  onEnd: (done: { spot?: number; target?: HTMLElement }) => void;
}

/** Watch a press on a row. Returns a way to call it off. */
export function startRowDrag(press: PointerEvent, o: RowDragOptions): () => void {
  const from = o.rows.indexOf(o.row);
  const startX = press.clientX;
  const startY = press.clientY;
  let x = startX;
  let y = startY;
  let lifted: Lifted | undefined;
  let over = false;

  const move = (e: PointerEvent): void => {
    if (e.pointerId !== press.pointerId) return;
    // The button came up where the page could not see it.
    if (e.pointerType === "mouse" && e.buttons === 0) return finish(false);
    x = e.clientX;
    y = e.clientY;
    if (lifted === undefined && Math.hypot(x - startX, y - startY) >= LIFT_PX) {
      lifted = lift(o, from, press);
      o.onLift();
    }
    if (lifted !== undefined) e.preventDefault();
  };
  const up = (e: PointerEvent): void => { if (e.pointerId === press.pointerId) finish(true); };
  const cancel = (e: PointerEvent): void => { if (e.pointerId === press.pointerId) finish(false); };
  const key = (e: KeyboardEvent): void => {
    if (lifted === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") finish(false);
  };
  const away = (): void => finish(false);
  // A drag is no press on what it ends over.
  const click = (e: Event): void => { e.preventDefault(); e.stopPropagation(); };

  const finish = (drop: boolean): void => {
    if (over) return;
    over = true;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("blur", away);
    if (lifted === undefined) return;
    window.addEventListener("click", click, true);
    setTimeout(() => window.removeEventListener("click", click, true));
    lifted.drop(drop, x, y);
  };

  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("keydown", key, true);
  window.addEventListener("blur", away);
  return () => {
    finish(false);
    lifted?.end();
  };

  interface Lifted { drop: (keep: boolean, x: number, y: number) => void; end: () => void }

  function lift(opts: RowDragOptions, at: number, down: PointerEvent): Lifted {
    const { rows, row, layer } = opts;
    const scroller = scrollerOf(row);
    const scrollAt = scroller.scrollTop;
    const rects = rows.map((r) => r.getBoundingClientRect());
    const boxes: RowBox[] = rects.map((r) => ({ top: r.top, height: r.height }));
    const home = rects[at]!;

    const fly = document.createElement("div");
    fly.className = "fly";
    fly.setAttribute("aria-hidden", "true");
    fly.style.cssText = `left:${home.left}px;top:${home.top}px;width:${home.width}px;height:${home.height}px`;
    const copy = row.cloneNode(true) as HTMLElement;
    copy.classList.add("up");
    // Shrinks toward the pointer over a device.
    copy.style.transformOrigin = `${down.clientX - home.left}px ${down.clientY - home.top}px`;
    fly.append(copy);
    layer.append(fly);
    for (const r of rows) r.classList.add("slides");
    row.classList.add("slot");
    try { row.setPointerCapture(down.pointerId); } catch { /* the pointer is gone already */ }

    // The numbers count along. In the text that is there, and put back at the
    // end, so what draws the rows finds them as it left them.
    const numbers = rows.map((r) => numberOf(r));
    const asDrawn = numbers.map((n) => n?.data ?? "");
    const held = numberOf(copy);
    const count = (): void => {
      const order = rows.map((_, i) => i).filter((i) => i !== at);
      order.splice(spot, 0, at);
      order.forEach((i, place) => {
        const text = asDrawn[place]!;
        for (const n of i === at ? [numbers[i], held] : [numbers[i]]) if (n !== undefined && n.data !== text) n.data = text;
      });
    };

    let spot = at;
    let target: HTMLElement | undefined;
    let frame = 0;
    let last = 0;
    let ended = false;

    const scrolled = (): number => scroller.scrollTop - scrollAt;
    const put = (next: number): void => {
      if (next === spot) return;
      spot = next;
      rows.forEach((r, i) => {
        const dy = rowShift(boxes, at, spot, i);
        r.style.transform = dy === 0 ? "" : `translateY(${dy}px)`;
      });
      count();
    };
    const aim = (next: HTMLElement | undefined): void => {
      if (next === target) return;
      target?.classList.remove("over");
      next?.classList.add("over");
      target = next;
    };
    const look = (): void => {
      fly.style.transform = `translate3d(${x - startX}px, ${y - startY}px, 0)`;
      const on = opts.target(x, y);
      copy.classList.toggle("small", on !== undefined);
      aim(on === "none" ? undefined : on);
      put(on === undefined ? rowSpot(boxes, at, home.top + home.height / 2 + y - startY + scrolled()) : at);
    };
    const tick = (now: number): void => {
      const passed = last === 0 ? 0 : Math.min(40, now - last) / 1000;
      last = now;
      if (!copy.classList.contains("small")) {
        const view = scroller.getBoundingClientRect();
        const by = edgeSpeed(y, Math.max(0, view.top), Math.min(innerHeight, view.bottom)) * passed;
        if (by !== 0) scroller.scrollTop += by;
      }
      look();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const end = (done: { spot?: number; target?: HTMLElement } = {}): void => {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(frame);
      fly.remove();
      target?.classList.remove("over");
      row.classList.remove("slot");
      for (const r of rows) {
        r.classList.remove("slides");
        r.style.transform = "";
      }
      numbers.forEach((n, i) => { if (n !== undefined) n.data = asDrawn[i]!; });
      opts.onEnd(done);
    };

    return {
      end,
      drop: (keep) => {
        cancelAnimationFrame(frame);
        look();
        const to = keep ? target : undefined;
        if (!keep) { aim(undefined); put(at); }
        const done = to !== undefined ? { target: to } : keep && spot !== at ? { spot } : {};
        // To where it goes: into the device, or its place in the list.
        const goal = to?.getBoundingClientRect();
        const shift = rowShift(boxes, at, spot, at) - scrolled();
        const way = goal === undefined ? `translate3d(0, ${shift}px, 0)`
          : `translate3d(${goal.left + goal.width / 2 - home.left - home.width / 2}px, ${goal.top + goal.height / 2 - home.top - home.height / 2}px, 0) scale(.1)`;
        copy.classList.remove("small");
        copy.classList.add("down");
        if (opts.still || typeof fly.animate !== "function") return end(done);
        const run = fly.animate([{ transform: fly.style.transform, opacity: 1 }, { transform: way, opacity: goal === undefined ? 1 : 0 }], { duration: SETTLE_MS, easing: EASE, fill: "forwards" });
        run.onfinish = () => end(done);
        // A page in the background plays nothing to its end.
        setTimeout(() => end(done), SETTLE_MS + 120);
      },
    };
  }
}

function numberOf(row: HTMLElement): Text | undefined {
  return [...row.querySelector(".no")?.childNodes ?? []].find((n): n is Text => n.nodeType === Node.TEXT_NODE && (n as Text).data.trim() !== "");
}

/** What scrolls the row: the list, or the whole page where it is narrow. */
function scrollerOf(row: HTMLElement): HTMLElement {
  let at: HTMLElement | null = row.parentElement;
  while (at !== null) {
    if (at.scrollHeight > at.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
    const root = at.getRootNode();
    at = at.parentElement ?? (root instanceof ShadowRoot ? root.host as HTMLElement : null);
  }
  return document.scrollingElement as HTMLElement | null ?? document.documentElement;
}
