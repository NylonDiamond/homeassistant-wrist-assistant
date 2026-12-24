// A picture of the live tiles' stills, in headless Chromium.
//
//   node dev/shot-live.mjs light                      one face, both devices
//   node dev/shot-live.mjs light,room --device watch  some faces, one device
//   node dev/shot-live.mjs all --out /tmp/all.png     every face
//   --sample   with no home   --zoom 2   --width 1500
//
// It builds the harness, serves `dev/` for as long as it needs, writes the
// picture (`dev/dist/live-<faces>.png` unless told) and says which words are
// cut or run out of their tile. Chromium is Playwright's headless shell in its
// own cache, or the program CHROMIUM names; nothing is added to package.json.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dev = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const take = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
const device = take("--device"), out = take("--out"), zoom = take("--zoom") ?? "1.5", width = Number(take("--width") ?? 1500), sample = flag("--sample"), built = flag("--built");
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

if (!built) execFileSync(process.execPath, [join(dev, "build-harness.mjs")], { stdio: ["ignore", "ignore", "inherit"] });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".gz": "application/gzip" };
const server = createServer((request, response) => {
  const path = normalize(join(dev, new URL(request.url, "http://x").pathname));
  if (!path.startsWith(dev) || !existsSync(path)) { response.writeHead(404).end(); return; }
  response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const query = new URLSearchParams({ zoom, ...(faces === "all" ? {} : { face: faces }), ...(device ? { device } : {}), ...(sample ? { sample: "" } : {}) });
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
  for (let i = 0; i < 60 && !(await ask("Number(document.body?.dataset.draws ?? 0) > 1")); i++) await new Promise((done) => setTimeout(done, 100));
  await new Promise((done) => setTimeout(done, 300));
  const height = await ask("document.documentElement.scrollHeight");
  await size(height);
  for (const line of await ask("window.__cut()")) console.log(line);
  const { data } = await page("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width, height, scale: 1 } });
  const file = resolve(out ?? join(dev, "dist", `live-${faces.replaceAll(",", "-")}.png`));
  writeFileSync(file, Buffer.from(data, "base64"));
  console.log(file);
  if (trouble > 0) process.exitCode = 1;
} finally {
  quit();
  await new Promise((done) => setTimeout(done, 200));
  rmSync(profile, { recursive: true, force: true });
}
process.exit();
