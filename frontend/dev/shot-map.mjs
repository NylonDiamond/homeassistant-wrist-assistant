// Pictures and frame times of the Home map editor (`map-harness.html`), in
// headless Chromium.
//
//   node dev/shot-map.mjs --out /tmp/map.png                the ten rooms
//   node dev/shot-map.mjs "kinds&dark" --out /tmp/kinds.png  the page's options
//   --width 1440 --height 900   --scale 2
//   --do "js; js"     what to run in the page first; `map` is the editor,
//                     `tap(text or selector)` clicks, `rest(ms)` waits
//   --time            says what a frame of the 3D view costs, on High and Low
//   --only3d          a picture of the 3D view alone
//   --built           takes the harness in `dev/dist` as it is
//
// It serves `dev/` on a port of its own for as long as it needs. Chromium is
// Playwright's in its own cache, or the program CHROMIUM names; nothing is
// added to package.json.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dev = dirname(fileURLToPath(import.meta.url));

export function chromium() {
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

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".gz": "application/gzip", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp", ".glb": "model/gltf-binary" };

/** The harness open in a browser: `ask` runs an expression in the page,
 * `shot` writes a picture, `said` is what the console said, `close` stops it. */
export async function openMap(query = "", { width = 1440, height = 900, scale = 1, root = dev } = {}) {
  const server = createServer((request, response) => {
    const path = normalize(join(root, decodeURIComponent(new URL(request.url, "http://x").pathname)));
    if (!path.startsWith(root) || !existsSync(path)) { response.writeHead(404).end(); return; }
    response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const profile = mkdtempSync(join(tmpdir(), "map-shot-"));
  const graphics = process.platform === "darwin" ? ["--use-angle=metal"] : [];
  const browser = spawn(chromium(), ["--remote-debugging-port=0", `--user-data-dir=${profile}`, "--hide-scrollbars", "--enable-gpu", "--ignore-gpu-blocklist", ...graphics, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const said = [];
  const close = async () => {
    const gone = new Promise((done) => browser.once("exit", done));
    browser.kill();
    server.close();
    await gone;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  };
  try {
    const endpoint = await new Promise((done, fail) => {
      let text = "";
      browser.stderr.on("data", (chunk) => { text += chunk; const found = /ws:\/\/\S+/.exec(text); if (found) done(found[0]); });
      browser.on("exit", () => fail(new Error(text)));
    });
    const socket = new WebSocket(endpoint);
    await new Promise((done) => socket.addEventListener("open", done, { once: true }));
    let next = 0;
    const waits = new Map();
    socket.addEventListener("message", ({ data }) => {
      const message = JSON.parse(data);
      if (message.id !== undefined) { const wait = waits.get(message.id); waits.delete(message.id); if (message.error) wait.fail(new Error(message.error.message)); else wait.done(message.result); }
      else if (message.method === "Runtime.exceptionThrown") said.push(`error: ${message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text}`);
      else if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) said.push(`${message.params.type}: ${message.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    });
    const send = (method, params = {}, sessionId) => new Promise((done, fail) => { const id = ++next; waits.set(id, { done, fail }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const page = (method, params) => send(method, params, sessionId);
    await page("Runtime.enable");
    await page("Page.enable");
    await page("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
    await page("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/map-harness.html?${query}` });
    const ask = async (expression) => {
      const { result, exceptionDetails } = await page("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const rest = (ms) => new Promise((done) => setTimeout(done, ms));
    /** What is on the page once the 3D view and every model are in. */
    const settle = async () => {
      for (let i = 0; i < 150 && !(await ask("window.__map?.editor.scene3d !== undefined")); i++) await rest(100);
      for (let i = 0; i < 100 && !(await ask("[...window.__map.editor.scene3d?.things.values() ?? []].every((t) => t.body !== undefined)")); i++) await rest(100);
      await rest(900);
    };
    await settle();
    await ask(`(() => {
      const root = window.__map.editor.shadowRoot ?? window.__map.editor;
      window.map = window.__map.editor;
      window.rest = (ms) => new Promise((done) => setTimeout(done, ms));
      window.find = (what) => { try { const one = root.querySelector(what); if (one) return one; } catch {} return [...root.querySelectorAll("button, summary, label, [role=button], a")].filter((b) => b.getClientRects().length > 0).find((b) => b.textContent.trim() === what || b.getAttribute("aria-label") === what || b.title === what) ?? [...root.querySelectorAll("button, summary, label")].find((b) => b.getClientRects().length > 0 && b.textContent.trim().startsWith(what)); };
      window.tap = async (what) => { const one = window.find(what); if (!one) throw new Error("nothing to click: " + what); one.click(); await window.rest(150); };
    })()`);
    const mouse = (type, x, y, more = {}) => page("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, ...more });
    const click = async (x, y, more = {}) => { await mouse("mouseMoved", x, y, { buttons: 0, button: "none" }); await mouse("mousePressed", x, y, more); await mouse("mouseReleased", x, y, more); await rest(200); };
    const drag = async (from, to) => {
      await mouse("mouseMoved", from[0], from[1], { buttons: 0, button: "none" });
      await mouse("mousePressed", from[0], from[1]);
      for (let i = 1; i <= 8; i++) { await mouse("mouseMoved", from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8); await rest(20); }
      await mouse("mouseReleased", to[0], to[1]);
      await rest(300);
    };
    const key = async (name, more = {}) => { for (const type of ["keyDown", "keyUp"]) await page("Input.dispatchKeyEvent", { type, key: name, ...(name.length === 1 && type === "keyDown" && !more.modifiers ? { text: name } : {}), ...more }); await rest(150); };
    const shot = async (file, only3d = false) => {
      const clip = only3d ? await ask("(() => { const b = window.__map.editor.scene3d.canvas.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height, scale: 1 }; })()") : undefined;
      const jpeg = /\.jpe?g$/.test(file);
      const { data } = await page("Page.captureScreenshot", { format: jpeg ? "jpeg" : "png", ...(jpeg ? { quality: 88 } : {}), ...(clip ? { clip } : {}) });
      mkdirSync(dirname(resolve(file)), { recursive: true });
      writeFileSync(file, Buffer.from(data, "base64"));
    };
    return { ask, shot, settle, rest, click, drag, key, mouse, page, said, close };
  } catch (error) {
    await close();
    throw error;
  }
}

/** What a frame of the 3D view costs, each drawn to its end on the graphics
 * chip: standing still, the view turning, and with every shadow drawn again
 * as a drag does. Milliseconds, the middle of many. */
export const TIME = `(async () => {
  const s = window.__map.editor.scene3d, gl = s.renderer.getContext(), px = new Uint8Array(4), out = {};
  const mid = (a) => { a.sort((x, y) => x - y); return Math.round(a[a.length >> 1] * 100) / 100; };
  for (const quality of ["high", "low"]) {
    s.setQuality(quality);
    await new Promise((done) => setTimeout(done, 1200));
    const run = (n, before) => { const all = []; for (let i = 0; i < n; i++) { before?.(i); const t = performance.now(); s.camera.updateMatrixWorld(); if (s.drawNow) s.drawNow(); else { s.fadeWalls(); s.composer.render(); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); all.push(performance.now() - t); } return mid(all.slice(5)); };
    const view = s.view();
    const turning = run(65, (i) => { const [x, y, z] = view.position, [a, , c] = view.target, k = i * 0.02; s.camera.position.set(a + (x - a) * Math.cos(k) - (z - c) * Math.sin(k), y, c + (x - a) * Math.sin(k) + (z - c) * Math.cos(k)); s.camera.lookAt(...view.target); });
    s.setView(view);
    const still = run(65);
    const shadows = run(45, () => { s.renderer.shadowMap.needsUpdate = true; s.redrawShadows?.(); });
    s.renderer.info.autoReset = false; s.renderer.info.reset(); s.renderer.shadowMap.needsUpdate = false; (s.drawNow ? s.drawNow() : s.composer.render());
    const { calls, triangles } = s.renderer.info.render; s.renderer.info.autoReset = true;
    out[quality] = { still, turning, shadows, calls, triangles, geometries: s.renderer.info.memory.geometries, textures: s.renderer.info.memory.textures, canvas: s.canvas.width + "x" + s.canvas.height };
  }
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  return { chip: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : "?", ...out };
})()`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const take = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const [, value] = args.splice(i, 2); return value; };
  const flag = (name) => { const i = args.indexOf(name); if (i >= 0) args.splice(i, 1); return i >= 0; };
  const out = take("--out"), width = Number(take("--width") ?? 1440), height = Number(take("--height") ?? 900), scale = Number(take("--scale") ?? 1), first = take("--do");
  const time = flag("--time"), only3d = flag("--only3d"), built = flag("--built");
  if (!built) execFileSync(process.execPath, [join(dev, "build-harness.mjs")], { stdio: ["ignore", "ignore", "inherit"] });
  const map = await openMap(args[0] ?? "", { width, height, scale });
  try {
    if (first) { const said = await map.ask(`(async () => { ${first} })()`); if (said !== undefined) console.log(typeof said === "string" ? said : JSON.stringify(said, null, 1)); await map.rest(700); }
    if (out) { await map.shot(resolve(out), only3d); console.log(resolve(out)); }
    if (time) console.log(JSON.stringify(await map.ask(TIME), null, 1));
    for (const line of map.said) console.log(line);
    if (map.said.some((line) => line.startsWith("error"))) process.exitCode = 1;
  } finally {
    await map.close();
  }
}
