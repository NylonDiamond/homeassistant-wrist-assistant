// How the app draws each live tile in a whole style, against the panel's
// `live/dress/pictures.ts`, which must say the same.
//
//   node dev/live-ways.mjs /path/to/wrist-assistant-app
//
// It reads the app's Swift: a face with `isPicture` is a picture in a frame,
// one with a `plain` is drawn from plain facts, and one with neither is its own
// drawing on the style's ground. It says what the panel has wrong, and prints
// the three lists as they should be, to paste there.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const frontend = dirname(dirname(fileURLToPath(import.meta.url)));
const live = join(process.argv[2] ?? join(frontend, "../../wrist-assistant-app"), "WristAssistant Watch App/Views/Live");
/** Each type's source, its extensions' too, and the protocols it is said to be. */
const types = new Map();
const kin = new Map();
const ids = new Map();
for (const file of readdirSync(live).filter((name) => name.endsWith(".swift"))) {
  for (const part of readFileSync(join(live, file), "utf8").split(/^(?=(?:(?:private|fileprivate|final|@MainActor) +)*(?:struct|class|enum|extension|protocol) )/m)) {
    const [, word, name, of = ""] = /(struct|class|enum|extension|protocol) (\w+)[^:{]*(?::([^{]*))?/.exec(part.split("\n")[0]) ?? [];
    if (name === undefined) continue;
    kin.set(name, [...(kin.get(name) ?? []), ...(of.match(/\w+/g) ?? [])]);
    // What a protocol only asks for (`{ get }`) is not an answer.
    if (word !== "protocol") types.set(name, `${types.get(name) ?? ""}\n${part}`);
    const id = word === "extension" ? undefined : /static let id = "([a-z0-9]+)"/.exec(part)?.[1];
    if (id !== undefined) ids.set(id, name);
  }
}
/** The nearest of a type and the protocols it is said to be that answers: its
 * own word goes before that of its family. */
function nearest(name, answer) {
  const seen = new Set();
  for (let row = [name]; row.length > 0; row = row.flatMap((one) => kin.get(one) ?? [])) {
    row = row.filter((one) => one !== "LiveFace" && !seen.has(one) && seen.add(one));
    for (const one of row) {
      const found = answer(types.get(one) ?? "");
      if (found !== undefined) return found;
    }
  }
  return undefined;
}
const said = new Map();
for (const [id, name] of ids) {
  // A face that is one only for some of its tiles is one here.
  const picture = nearest(name, (source) => /var isPicture: Bool \{([^}]*)\}/.exec(source)?.[1].trim());
  const clear = nearest(name, (source) => /var isClear: Bool \{([^}]*)\}/.exec(source)?.[1].trim()) === "true";
  // One that answers nothing, or nothing for a clear face, has none.
  const plain = nearest(name, (source) => {
    const body = /func plain\([^{]*\{([\s\S]*)/.exec(source)?.[1].trim();
    return body === undefined ? undefined : !(body.startsWith("nil") || (clear && body.startsWith("isClear ? nil")));
  });
  said.set(id, picture !== undefined && picture !== "false" ? "picture" : plain ? "plain" : "own");
}

const bundle = await build({
  stdin: { contents: 'export { liveDressWay } from "./src/watch-pages/live/dress/pictures.ts"; export { liveFamilyOf } from "./src/watch-pages/live/registry.ts"; export { loadAllLooks } from "./src/watch-pages/live/looks/index.ts"; export { LIVE_FACES } from "./src/watch-pages/live-tiles.ts";', resolveDir: frontend, loader: "ts" },
  bundle: true, format: "esm", write: false, platform: "node", logLevel: "error",
});
const { LIVE_FACES, liveDressWay, liveFamilyOf, loadAllLooks } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString("base64")}`);
await loadAllLooks();
const missing = LIVE_FACES.filter((face) => !said.has(face.id)).map((face) => face.id);
if (missing.length > 0) console.log(`Not in the app yet: ${missing.join(" ")}`);
let wrong = 0;
for (const face of LIVE_FACES) {
  const app = said.get(face.id), here = liveDressWay(face, liveFamilyOf(face.id));
  if (app !== undefined && app !== here) { wrong++; console.log(`${face.id}: ${app} in the app, ${here} here`); }
}
const PICTURED = ["real", "fun", "scenic"];
const list = (test) => LIVE_FACES.filter((face) => said.has(face.id) && test(face, said.get(face.id), PICTURED.includes(face.feel))).map((face) => face.id).join(" ");
console.log(`\nconst PICTURES = set("${list((_, way, ruled) => way === "picture" && !ruled)}");`);
console.log(`const PLAIN = set("${list((_, way, ruled) => way === "plain" && ruled)}");`);
console.log(`const OWN = set("${list((_, way) => way === "own")}");`);
console.log(wrong === 0 ? "\nThe same in both." : `\n${wrong} differ.`);
if (wrong > 0) process.exitCode = 1;
