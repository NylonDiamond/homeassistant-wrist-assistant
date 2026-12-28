// A picture of the live tiles' stills, in headless Chromium.
//
//   node dev/shot-live.mjs light                      one face, both devices
//   node dev/shot-live.mjs light,room --device watch  some faces, one device
//   node dev/shot-live.mjs all --out /tmp/all.png     every face
//   --sample   with no home   --zoom 2   --width 1500   --sizes 12x9,3x2
//   node dev/shot-live.mjs --dress paper light,lock   some faces in a style
//   node dev/shot-live.mjs --dress paper --kinds      the nine kinds of plain
//                       facts in it, at five sizes; --state rest, half, gone or long
//                       (--dress takes several, or all; slide,dial --kinds
//                       draws only those)
//   node dev/shot-live.mjs --dress paper --page       one whole page in it, on
//                       both devices; --light for an iPhone in light mode
//   --words  only says which words are cut, with no picture
//   --set look:machine  with an option of the tile chosen
//   --quiet  a home that answers no question of a tile
//
// A sheet taller than one picture can hold is written as several.
//
// It builds the harness for itself (`--built` takes the one in `dev/dist`), serves `dev/` for as long as it needs, writes the
// picture (`dev/dist/live-<faces>.png` unless told) and says which words are
// cut or run out of their tile. Chromium is Playwright's headless shell in its
// own cache, or the program CHROMIUM names; nothing is added to package.json.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dev = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const take = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const device = take("--device"), out = take("--out"), zoom = take("--zoom") ?? "1.5", width = Number(take("--width") ?? 1500), sample = flag("--sample"), built = flag("--built");
const dress = take("--dress"), state = take("--state"), sizes = take("--sizes"), chosen = take("--set"), kinds = flag("--kinds"), whole = flag("--page"), light = flag("--light"), quiet = flag("--quiet"), onlyWords = flag("--words");
if (kinds && !dress) throw new Error("--kinds needs --dress: which style");
const faces = args[0] ?? "all";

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

// Built into a folder of its own: several of these may run at once.
const dist = built ? join(dev, "dist") : mkdtempSync(join(tmpdir(), "live-build-"));
if (!built) execFileSync(process.execPath, [join(dev, "build-harness.mjs"), "--live", dist], { stdio: ["ignore", "ignore", "pipe"] });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".gz": "application/gzip", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp" };
const server = createServer((request, response) => {
  const asked = new URL(request.url, "http://x").pathname;
  const root = asked.startsWith("/dist/") ? dist : dev;
  const path = normalize(join(root, asked.startsWith("/dist/") ? asked.slice(5) : asked));
  if (!path.startsWith(root) || !existsSync(path)) { response.writeHead(404).end(); return; }
  response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const query = new URLSearchParams({ zoom, ...(faces === "all" ? {} : { face: faces }), ...(device ? { device } : {}), ...(sample ? { sample: "" } : {}), ...(dress ? { dress } : {}), ...(kinds ? { kinds: "" } : {}), ...(whole ? { page: "" } : {}), ...(light ? { light: "" } : {}), ...(state ? { state } : {}), ...(sizes ? { sizes } : {}), ...(chosen ? { set: chosen } : {}), ...(quiet ? { quiet: "" } : {}) });
const url = `http://127.0.0.1:${server.address().port}/live-tiles.html?${query}`;

// Chromium over its own debugging protocol, so no package is needed.
const profile = mkdtempSync(join(tmpdir(), "live-shot-"));
const browser = spawn(chromium(), ["--remote-debugging-port=0", `--user-data-dir=${profile}`, "--hide-scrollbars", "--force-device-scale-factor=1", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const quit = () => { browser.kill(); server.close(); };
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
  let trouble = 0;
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
  const size = (height) => page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
  await size(900);
  await page("Page.navigate", { url });
  const ask = async (expression) => (await page("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  // The symbols come a moment after the first drawing, which they make again.
  // So do the newer drawings and the styles.
  for (let i = 0; i < 80 && !(await ask("Number(document.body?.dataset.draws ?? 0) > 1 && !window.__waits()")); i++) await new Promise((done) => setTimeout(done, 100));
  await new Promise((done) => setTimeout(done, 300));
  const height = await ask("document.documentElement.scrollHeight");
  // One picture holds 16384 pixels a side, at two for a point.
  const TALL = 7600;
  await size(Math.min(height, TALL));
  for (const line of await ask("window.__cut()")) console.log(line);
  const file = resolve(out ?? join(dev, "dist", `live-${[...(dress ? [dress] : []), whole ? "page" : kinds ? "kinds" : faces].join("-").replaceAll(",", "-").slice(0, 80)}.png`));
  mkdirSync(dirname(file), { recursive: true });
  // Cut between two faces, not through one.
  const tops = height <= TALL ? [] : await ask("[...document.querySelectorAll('section')].map((one) => Math.floor(one.getBoundingClientRect().top + scrollY))");
  for (let y = 0, part = 1; !onlyWords && y < height; part++) {
    const end = height - y <= TALL ? height : tops.filter((top) => top > y && top <= y + TALL).at(-1) ?? y + TALL;
    const { data } = await page("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y, width, height: end - y, scale: 1 } });
    const name = height <= TALL ? file : file.replace(/(\.\w+)?$/, `-${part}$1`);
    writeFileSync(name, Buffer.from(data, "base64"));
    console.log(name);
    y = end;
  }
  if (trouble > 0) process.exitCode = 1;
} finally {
  quit();
  await new Promise((done) => setTimeout(done, 200));
  rmSync(profile, { recursive: true, force: true });
  if (!built) rmSync(dist, { recursive: true, force: true });
}
process.exit();
