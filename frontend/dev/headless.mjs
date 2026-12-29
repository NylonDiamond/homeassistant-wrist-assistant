// A page of `dev/` in headless Chromium, for the scripts that make pictures of
// it (`shot-live.mjs`, `shot-pages.mjs`). It builds the live tiles' harnesses
// into a folder of its own, so several of these may run at once, serves `dev/`
// for as long as it is needed, and talks to Chromium over its own debugging
// protocol: nothing is added to package.json. Chromium is Playwright's headless
// shell in its own cache, or the program CHROMIUM names.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

export const dev = dirname(fileURLToPath(import.meta.url));

function chromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  for (const cache of [join(homedir(), "Library/Caches/ms-playwright"), join(homedir(), ".cache/ms-playwright")]) {
    if (!existsSync(cache)) continue;
    const shells = readdirSync(cache).filter((name) => name.startsWith("chromium_headless_shell-")).sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
    for (const shell of shells) for (const folder of readdirSync(join(cache, shell))) {
      const program = join(cache, shell, folder, folder.startsWith("chrome-headless-shell") ? "chrome-headless-shell" : "headless_shell");
      if (existsSync(program)) return program;
    }
  }
  throw new Error("No headless Chromium: run `npx playwright install chromium-headless-shell`, or name one in CHROMIUM");
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".gz": "application/gzip", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" };
const pause = (time) => new Promise((done) => setTimeout(done, time));

/** Opens `page` (`live-tiles.html?...`) `width` wide and gives `work` what it
 * needs: `ask` runs a line in the page, `size` makes the window as high, and
 * `picture` is the PNG of a part of it. `built` takes the build in `dev/dist`.
 * Its answer: whether the page threw nothing. */
export async function withPage({ page: address, width, built = false }, work) {
  const dist = built ? join(dev, "dist") : mkdtempSync(join(tmpdir(), "live-build-"));
  if (!built) execFileSync(process.execPath, [join(dev, "build-harness.mjs"), "--live", dist], { stdio: ["ignore", "ignore", "pipe"] });
  const server = createServer((request, response) => {
    const asked = new URL(request.url, "http://x").pathname;
    const root = asked.startsWith("/dist/") ? dist : dev;
    const path = normalize(join(root, asked.startsWith("/dist/") ? asked.slice(5) : asked));
    if (!path.startsWith(root) || !existsSync(path)) { response.writeHead(404).end(); return; }
    response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const profile = mkdtempSync(join(tmpdir(), "live-shot-"));
  const browser = spawn(chromium(), ["--remote-debugging-port=0", `--user-data-dir=${profile}`, "--hide-scrollbars", "--force-device-scale-factor=1", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  let trouble = 0;
  try {
    const endpoint = await new Promise((done, fail) => {
      let said = "";
      browser.stderr.on("data", (chunk) => { said += chunk; const found = /ws:\/\/\S+/.exec(said); if (found) done(found[0]); });
      browser.on("exit", () => fail(new Error(said)));
    });
    const socket = new WebSocket(endpoint);
    await new Promise((done) => socket.addEventListener("open", done, { once: true }));
    let next = 0;
    const waits = new Map();
    socket.addEventListener("message", ({ data }) => {
      const message = JSON.parse(data);
      if (message.id !== undefined) { const wait = waits.get(message.id); waits.delete(message.id); if (message.error) wait.fail(new Error(message.error.message)); else wait.done(message.result); }
      else if (message.method === "Runtime.exceptionThrown") { trouble++; console.log(`error: ${message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text}`); }
      else if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) console.log(`${message.params.type}: ${message.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    });
    const send = (method, params = {}, sessionId) => new Promise((done, fail) => { const id = ++next; waits.set(id, { done, fail }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const page = (method, params) => send(method, params, sessionId);
    await page("Runtime.enable");
    await page("Page.enable");
    const size = (height, dense = 2) => page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: dense, mobile: false });
    await size(900);
    await page("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/${address}` });
    const ask = async (expression) => (await page("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
    // The symbols come a moment after the first drawing, which they make again.
    // So do the newer drawings and the styles.
    for (let i = 0; i < 80 && !(await ask("Number(document.body?.dataset.draws ?? 0) > 1 && !window.__waits()")); i++) await pause(100);
    await pause(300);
    const picture = async (clip) => Buffer.from((await page("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { scale: 1, ...clip } })).data, "base64");
    await work({ ask, size, picture });
  } finally {
    browser.kill();
    server.close();
    await pause(200);
    rmSync(profile, { recursive: true, force: true });
    if (!built) rmSync(dist, { recursive: true, force: true });
  }
  return trouble === 0;
}
