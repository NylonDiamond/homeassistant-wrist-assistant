"""A person at the page editor's local harness, in headless Chromium.

`serve()` builds the harness and serves `dev/`, `Editor` opens one page of it
and moves a real pointer and real keys. After each step `check` holds what must
always be true: no two tiles on one place, on the page and in the picture,
nothing past the page's edge or, on a page of one screen, past its foot, and no
exception. `quiet` runs a step that must save nothing, such as pointing.

Needs Playwright and its Chromium, outside `package.json`:
    uv run --with playwright python3 dev/walk/page_walk.py
"""

from __future__ import annotations

import functools
import glob
import http.server
import os
import subprocess
import threading
import time
from contextlib import contextmanager
from pathlib import Path

DEV = Path(__file__).resolve().parents[1]

HELPERS = """
window.w = {
  ed: () => document.querySelector("wa-page-editor"),
  r: () => window.w.ed().renderRoot,
  page: () => window.w.ed().currentPage(),
  stored: () => { const e = window.w.ed(); return JSON.stringify(e.draft.document.pages.find((p) => p.id === e.currentPage().id)); },
  saved: () => { const e = window.w.ed(); const p = window.__harness.pages().find((x) => x.itemId === e.libraryItem.id); return { revision: p.revision, page: JSON.stringify(p.page) }; },
  saves: () => window.__harness.log.filter((l) => /library\\/(page\\/edit|item\\/save)/.test(l.type ?? "")).length,
  tiles: () => window.w.page().items.map((t) => ({ id: t.id, entity: t.entityId, col: t.gridCol, row: t.gridRow, cols: t.colSpan, rows: t.rowSpan })),
  button: (entity) => { const t = window.w.page().items.find((x) => x.entityId === entity || x.id === entity); return t && [...window.w.r().querySelectorAll(".pe-tile")].find((b) => (b.dataset.tile ?? "").toUpperCase() === t.id.toUpperCase()); },
  box: (entity) => { const b = window.w.button(entity)?.getBoundingClientRect(); return b && { x: b.x, y: b.y, w: b.width, h: b.height }; },
  wrong: () => {
    const e = window.w.ed(), page = window.w.page(), out = [];
    if (!page) return ["no page"];
    const t = window.w.tiles(), over = (a, b) => a.col < b.col + b.cols && b.col < a.col + a.cols && a.row < b.row + b.rows && b.row < a.row + a.rows;
    t.forEach((a, i) => { t.slice(i + 1).forEach((b) => { if (over(a, b)) out.push(`${a.entity} lies on ${b.entity}`); }); if (a.col < 0 || a.row < 0 || a.col + a.cols > 12) out.push(`${a.entity} is off the page`); });
    const on = e.moves.movePage(page);
    const foot = Math.max(0, ...t.map((a) => a.row + a.rows));
    if (on.one && foot > on.rows) out.push(`one screen of ${on.rows} rows, the tiles end at ${foot}`);
    const seen = [...window.w.r().querySelectorAll(".pe-screen .pe-tile")].map((b) => [b.getAttribute("aria-label"), b.getBoundingClientRect()]);
    seen.forEach(([an, a], i) => seen.slice(i + 1).forEach(([bn, b]) => { if (a.left < b.right - 1.5 && b.left < a.right - 1.5 && a.top < b.bottom - 1.5 && b.top < a.bottom - 1.5) out.push(`drawn on each other: ${an} and ${bn}`); }));
    return out;
  },
};
"""


def serve(port: int = 0, *, build: bool = True) -> str:
    """Build the harness, unless it is built already, and serve it. Its address."""
    if build:
        subprocess.run(["node", str(DEV / "build-harness.mjs")], check=True, cwd=DEV.parent, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args: object) -> None:
            pass

    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=str(DEV)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_address[1]}/pages-harness.html"


def chromium() -> str | None:
    """The newest Chromium Playwright has on this computer, whatever its version."""
    found = glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/*headless*shell*"))
    return sorted(found)[-1] if found else None


class Editor:
    def __init__(self, playwright, base: str, query: str, *, width: int = 1440, height: int = 900, dark: bool = True, shots: Path | None = None, name: str = "", touch: bool = False, until: str = "wa-page-editor .pe-screen"):
        self.browser = playwright.chromium.launch(executable_path=chromium())
        self.page = self.browser.new_context(viewport={"width": width, "height": height}, color_scheme="dark" if dark else "light", has_touch=touch).new_page()
        # A thing that is not there says so soon, not after half a minute.
        self.page.set_default_timeout(10000)
        self.shots, self.name = shots, name
        self.errors: list[str] = []
        self.failed: list[str] = []
        self.count = 0
        self.page.on("pageerror", lambda e: self.errors.append(f"exception: {e}"))
        self.page.on("console", lambda m: self.errors.append(f"console: {m.text[:300]}") if m.type == "error" else None)
        self.page.add_init_script(HELPERS)
        self.page.goto(f"{base}?{query}{'#dark' if dark else ''}")
        self.page.wait_for_selector(until)
        self.page.add_style_tag(content="#strip{display:none!important}")
        if width <= 600 and self.js("w.ed() !== null"):
            self.js("w.ed().narrow = true")
        self.wait(700)

    # reading

    def js(self, code: str, arg=None):
        return self.page.evaluate(f"(a) => ({code})", arg)

    def at(self, selector: str, n: int = 0):
        return self.page.locator(f"wa-page-editor {selector}").nth(n)

    def there(self, selector: str) -> bool:
        return self.page.locator(f"wa-page-editor {selector}").count() > 0

    def box(self, entity: str) -> dict:
        box = self.js("w.box(a)", entity)
        assert box is not None, f"{entity} is not on the page"
        return box

    def place(self, entity: str) -> tuple[int, int, int, int]:
        t = next(t for t in self.js("w.tiles()") if entity in (t["entity"], t["id"]))
        return t["col"], t["row"], t["cols"], t["rows"]

    def entities(self) -> list[str]:
        return [t["entity"] for t in self.js("w.tiles()")]

    def stored(self) -> str:
        return self.js("w.stored()")

    def toast(self) -> str:
        return self.js("[...w.r().querySelectorAll('.pe-stage-toast')].map((t) => t.textContent.replace(/\\s+/g, ' ').trim()).join()")

    # doing

    def wait(self, ms: int = 350) -> None:
        self.page.wait_for_timeout(ms)

    def pick(self, entity: str, *, add: bool = False) -> None:
        self.js("w.button(a)?.scrollIntoView({ block: 'nearest' })", entity)
        b = self.box(entity)
        self.page.mouse.move(b["x"] + b["w"] / 2, b["y"] + b["h"] / 2)
        if add:
            self.page.keyboard.down("Shift" if add == "run" else "Meta")
        self.page.mouse.down()
        self.page.mouse.up()
        if add:
            self.page.keyboard.up("Shift" if add == "run" else "Meta")
        self.wait()

    def drag(self, start: tuple[float, float], end: tuple[float, float], *, option: bool = False, shot: str | None = None, steps: int = 14, up: bool = True) -> None:
        mouse = self.page.mouse
        mouse.move(*start)
        mouse.down()
        if option:
            self.page.keyboard.down("Alt")
        mouse.move(*end, steps=steps)
        self.wait(380)
        if shot is not None:
            self.shot(shot)
        if up:
            mouse.up()
            if option:
                self.page.keyboard.up("Alt")
            self.wait(450)

    def carry(self, entity: str, x: float, y: float, **how) -> None:
        """Take a tile by its middle to a point of the window."""
        b = self.box(entity)
        self.drag((b["x"] + b["w"] / 2, b["y"] + b["h"] / 2), (x, y), **how)

    def pull(self, entity: str, handle: str, cols: float = 0, rows: float = 0, **how) -> None:
        """Pull a side or the corner of a tile, in cells of the page."""
        self.pick(entity)
        b = self.at(f".pe-handle.{handle}").bounding_box()
        assert b is not None, f"no {handle} handle"
        t = self.box(entity)
        c, r = self.place(entity)[2:]
        x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
        self.drag((x, y), (x + cols * t["w"] / c, y + rows * t["h"] / r), **how)

    def key(self, *keys: str) -> None:
        for k in keys:
            self.page.keyboard.press(k)
            self.wait(120)

    def undo_all(self) -> int:
        """Undo until there is nothing left. How many steps it took."""
        n = 0
        while self.js("w.ed().draft.canUndo") and n < 400:
            self.js("w.ed().undo()")
            n += 1
        self.wait(200)
        return n

    def saved_up(self) -> None:
        """Wait until everything is saved."""
        for _ in range(60):
            if self.js("!w.ed().draft.dirty && w.ed().saves.state === 'saved'"):
                return
            self.wait(100)
        self.failed.append("never saved")

    # checking

    def shot(self, name: str) -> None:
        if self.shots is not None:
            self.count += 1
            self.page.screenshot(path=self.shots / f"{self.name}-{self.count:02d}-{name}.png")

    def say(self, ok: bool, what: str) -> bool:
        if not ok:
            self.failed.append(what)
            print(f"  WRONG  {self.name}: {what}")
            self.shot("WRONG")
        return ok

    def settled(self) -> None:
        """Wait until the tiles have come to rest: they glide to their places."""
        last = None
        for _ in range(20):
            here = self.js("JSON.stringify(w.tiles().map((t) => w.box(t.id)))")
            if here == last:
                return
            last = here
            self.wait(90)
        self.failed.append("the tiles never came to rest")

    def check(self, what: str, shot: bool = True) -> None:
        self.settled()
        for line in self.js("w.wrong()"):
            self.say(False, f"{what}: {line}")
        for line in self.errors:
            self.say(False, f"{what}: {line}")
        self.errors.clear()
        if shot:
            self.shot(what.replace(" ", "-").replace(",", ""))

    @contextmanager
    def quiet(self, what: str, rest: int = 1500):
        """What happens inside must change nothing and save nothing, also a
        while after it."""
        self.saved_up()
        was, saves = self.stored(), self.js("w.saves()")
        yield
        self.wait(rest)
        self.say(self.stored() == was, f"{what} changed the page")
        self.say(self.js("w.saves()") == saves, f"{what} saved the page")

    @contextmanager
    def one_step(self, what: str):
        """What happens inside is one undo step, and undo puts back every byte."""
        was = self.stored()
        steps = self.js("w.ed().draft.undoDepth")
        yield
        now = self.stored()
        if self.say(now != was, f"{what} did nothing. {self.toast()}"):
            self.say(self.js("w.ed().draft.undoDepth") == steps + 1, f"{what} is not one undo step")
            self.js("w.ed().undo()")
            self.wait(80)
            self.say(self.stored() == was, f"{what}: one undo did not put it back")
            self.js("w.ed().redo()")
            self.wait(80)
            self.say(self.stored() == now, f"{what}: redo did not bring it back")

    def close(self) -> None:
        self.browser.close()


def now() -> float:
    return time.perf_counter()
