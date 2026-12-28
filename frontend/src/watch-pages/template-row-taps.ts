// What a row action marker (`[tap:ACTION VALUE]`) does, in plain words, for
// the code box's tap gutter and the tile picture's row highlight. The reading
// follows the app's `TemplateRowTap` (`Shared/TemplateRichText.swift`) and
// rounds 4 and 6 of the app repo's `docs/template_tile_links_2026-11.md`:
// ACTION is the first word after `tap:` (any case), VALUE the rest, trimmed.
// A line that names one action runs it from the whole row, and a line that
// names several gives each to the cell it is written in, the first that reads
// in a cell.
//
// A value written with `{{ }}` is only known once Home Assistant renders it,
// so it is taken as it is and never judged.
//
// No DOM here.

import { templateRows } from "./template-rows.js";
import type { AlignedRow, SourceRow, SourceScan } from "./template-source.js";
import type { TemplateTapAction, TemplateTapNames } from "./template-taps.js";

/** A marker read: whether it makes a row action, and what it does or what
 * is wrong with it, in one short sentence. */
export interface RowTapReading {
  ok: boolean;
  action?: TemplateTapAction;
  text: string;
}

const ENTITY_ID = /^[a-z_]+\.[a-z0-9_]+$/;
const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const TEMPLATED = /\{\{|\{%/;

/** `LAT,LON` or `LAT,LON,NAME`, as `TemplateTileLink.parse(kind: "map")`. */
export function templateTapPlace(value: string): { lat: number; lon: number; name?: string } | undefined {
  const parts = value.trim().split(",");
  if (parts.length < 2) return undefined;
  const lat = parts[0]!.trim(), lon = parts[1]!.trim();
  if (!NUMBER.test(lat) || !NUMBER.test(lon)) return undefined;
  const la = Number(lat), lo = Number(lon);
  if (Math.abs(la) > 90 || Math.abs(lo) > 180) return undefined;
  const name = parts.slice(2).join(",").trim();
  return name === "" ? { lat: la, lon: lo } : { lat: la, lon: lo, name };
}

/** Schemes a link never opens, as `TemplateTileLink.refusedSchemes`. */
const REFUSED_LINK_SCHEMES = new Set(["javascript:", "data:", "file:"]);

/** A link the iPhone opens, as `TemplateTileLink.parse(kind: "link")`: an
 * http or https address with a host, or another app's URL scheme, like
 * `shortcuts://run-shortcut?name=Radar`, which may hold spaces. Never
 * javascript, data or file. */
export function templateTapWebAddress(value: string): boolean {
  const trimmed = value.trim();
  try {
    // Another app's link may hold spaces, as a shortcut's name does; the
    // iPhone sends them as %20.
    const url = new URL(trimmed);
    if (REFUSED_LINK_SCHEMES.has(url.protocol)) return false;
    if (url.protocol === "http:" || url.protocol === "https:") return url.hostname !== "" && !/\s/.test(trimmed);
    return true;
  } catch {
    return false;
  }
}

const bad = (text: string, action?: TemplateTapAction): RowTapReading => (action === undefined ? { ok: false, text } : { ok: false, action, text });

/** The page or HTTP action a value names: by id, else by name, any case.
 * Undefined when the list is empty (not loaded) or nothing matches. */
function named<T extends { id: string; name: string }>(value: string, items: readonly T[], plain: (item: T) => string): T | null | undefined {
  if (items.length === 0) return undefined;
  const lower = value.toLowerCase();
  return items.find((i) => i.id.toLowerCase() === lower) ?? items.find((i) => plain(i).trim().toLowerCase() === lower) ?? null;
}

/**
 * What a marker's body (the text after `tap:`, before `]`) does. `names`,
 * when given, says whether a page or HTTP action of that name exists, and
 * `place` what a tap has to land on.
 */
export function describeTemplateTap(body: string, names?: TemplateTapNames, place: "row" | "cell" = "row"): RowTapReading {
  const ok = (action: TemplateTapAction, does: string): RowTapReading => ({ ok: true, action, text: `A tap on this ${place} ${does}.` });
  const trimmed = body.trim();
  const written = trimmed.match(/^\S*/)![0];
  const word = written.toLowerCase();
  const value = trimmed.slice(written.length).trim();
  const templated = TEMPLATED.test(value);
  if (word === "") return bad("This tap has no action.");
  if (TEMPLATED.test(written)) return { ok: true, text: `A tap on this ${place} runs the action the template writes.` };
  switch (word) {
    case "refresh": return ok("refresh", "refreshes the tile");
    case "maps": {
      if (value === "") return bad("This tap has no place.", "maps");
      if (templated) return ok("maps", `opens Maps at ${value}`);
      if (ENTITY_ID.test(value)) return ok("maps", `opens ${value} in Maps`);
      const spot = templateTapPlace(value);
      if (spot === undefined) return bad("This place does not read. Write LAT,LON or an entity id.", "maps");
      const at = `${spot.lat},${spot.lon}`;
      return ok("maps", spot.name === undefined ? `opens Maps at ${at}` : `opens Maps at ${spot.name} (${at})`);
    }
    case "link": {
      if (value === "") return bad("This tap has no link.", "link");
      if (!templated && !templateTapWebAddress(value)) return bad("This link does not read. Write an https address or an app link, like shortcuts://.", "link");
      return ok("link", `opens ${value} on iPhone`);
    }
    case "service": {
      const words = value.split(/\s+/).filter((w) => w !== "");
      const service = words[0];
      if (service === undefined) return bad("This tap has no service.", "service");
      if (!templated && !service.includes(".")) return bad("Write the service as domain.service, like light.turn_on.", "service");
      return ok("service", words.length > 1 ? `calls ${service} on ${words[1]}` : `calls ${service}`);
    }
    case "page": {
      if (value === "") return bad("This tap has no page.", "page");
      const page = templated ? undefined : named(value, names?.pages ?? [], (p) => p.name);
      if (page === null) return bad(`No page is called ${value}.`, "page");
      return ok("page", `opens the page ${page?.name.trim() || value}`);
    }
    case "http": {
      if (value === "") return bad("This tap has no HTTP action.", "http");
      const action = templated ? undefined : named(value, names?.httpActions ?? [], (a) => a.plain ?? a.name);
      if (action === null) return bad(`No HTTP action is called ${value}.`, "http");
      return ok("http", `runs the HTTP action ${(action?.plain ?? action?.name)?.trim() || value}`);
    }
    case "toggle": return value === "" ? bad("This tap has no entity.", "toggle") : ok("toggle", `toggles ${value}`);
    case "script": return value === "" ? bad("This tap has no script.", "script") : ok("script", `runs ${value}`);
    case "scene": return value === "" ? bad("This tap has no scene.", "scene") : ok("scene", `turns on ${value}`);
    case "control": return value === "" ? bad("This tap has no entity.", "control") : ok("control", `opens the controls for ${value}`);
    default: return bad(`Unknown tap action: ${written}`);
  }
}

/** The action a marker's body names, the same words for the same action, or
 * undefined when it does not read. */
function actionKey(body: string): string | undefined {
  if (!describeTemplateTap(body).ok) return undefined;
  const [word = "", ...rest] = body.trim().split(/\s+/);
  const action = word.toLowerCase();
  if (action === "refresh") return action;
  return [action, ...(action === "service" ? rest.slice(0, 2) : rest)].join(" ");
}

/** A line cut into what draws, what starts a cell, and its `[tap:` markers. */
type LinePiece = { tap: string } | { src: string };

/** What a line's markers run. */
interface LineTaps {
  /** Each marker's cell, in order. */
  cells: number[];
  /** The line names several actions, so each belongs to its cell. */
  split: boolean;
}

/**
 * Which cell each of a line's markers is in, as the app's
 * `TemplateRowTap.rowTaps`: the one its place in the line falls in, or, right
 * before an icon with white space or nothing before it, that icon's.
 */
function lineTaps(pieces: readonly LinePiece[]): LineTaps {
  const drawn = (list: readonly LinePiece[]): string => list.map((p) => ("src" in p ? p.src : "")).join("").replace(/\[color:[^\]]*\]|\[\/color\]/g, "");
  const count = templateRows(drawn(pieces))[0]?.length ?? 0;
  const keys = new Set<string>(), cells: number[] = [];
  pieces.forEach((piece, i) => {
    if (!("tap" in piece)) return;
    const key = actionKey(piece.tap);
    if (key !== undefined) keys.add(key);
    const before = drawn(pieces.slice(0, i)), after = drawn(pieces.slice(i + 1));
    // `[icon:]` names no icon: it is words, and starts no cell.
    const icon = after.startsWith("[icon:") && templateRows(after)[0]?.[0]?.icon !== undefined && /(^|\s)$/.test(before);
    cells.push((templateRows(before + (icon ? "[icon:x]" : "x"))[0]?.length ?? 1) - 1);
  });
  return { cells, split: count > 1 && keys.size > 1 };
}

/** One branch of an `{% if %}` or a `{% for %}`: its block, and which of the
 * block's branches it is. */
interface Branch {
  block: number;
  branch: number;
  loop: boolean;
}

/** A piece of a source row, with the branches it is in, outermost first. */
type SourcePiece = LinePiece & { path: readonly Branch[] };

/** The branches after a logic token. */
function branchesAfter(src: string, path: readonly Branch[], block: number): readonly Branch[] {
  const word = /^\{%[-+]?\s*(\w+)/.exec(src)?.[1];
  const last = path.at(-1);
  if (word === "if" || word === "for") return [...path, { block, branch: 0, loop: word === "for" }];
  if (last === undefined) return path;
  if (word === "elif" || word === "else") return [...path.slice(0, -1), { ...last, branch: last.branch + 1 }];
  return word === (last.loop ? "endfor" : "endif") ? path.slice(0, -1) : path;
}

/** Two pieces in different branches of one block are never drawn together. */
const apart = (a: readonly Branch[], b: readonly Branch[]): boolean =>
  a.some((x) => b.some((y) => x.block === y.block && x.branch !== y.branch));

/** Whether a piece in `outer` is drawn whenever one in `inner` is. */
const within = (outer: readonly Branch[], inner: readonly Branch[]): boolean =>
  outer.every((x) => inner.some((y) => x.block === y.block && x.branch === y.branch));

/**
 * What can be told of one of a source row's markers. Only what can be drawn
 * with it counts, so the markers of an `{% if %}` and its `{% else %}` do not
 * see each other. It is a later one in its cell only when an earlier one that
 * reads is there every time: with and without what an `{% if %}` may leave
 * out, and not in a loop the earlier one is outside of, which can make cells
 * and rows of its own.
 */
function sourceTap(pieces: readonly SourcePiece[], marker: SourcePiece): { split: boolean; later: boolean } {
  const together = pieces.filter((p) => !apart(p.path, marker.path));
  const line = lineTaps(together);
  const before = (list: readonly SourcePiece[], cells: readonly number[]): SourcePiece[] => {
    const taps: SourcePiece[] = list.filter((p) => "tap" in p);
    const at = taps.indexOf(marker);
    return taps.filter((p, i) => i < at && cells[i] === cells[at] && "tap" in p && actionKey(p.tap) !== undefined);
  };
  const sure = together.filter((p) => within(p.path, marker.path));
  const always = before(sure, lineTaps(sure).cells);
  const later = before(together, line.cells).some((p) =>
    always.includes(p) && !marker.path.some((b) => b.loop && !p.path.some((x) => x.block === b.block)));
  return { split: line.split, later };
}

/** One `[tap:` marker in the source. */
export interface SourceTap {
  from: number;
  to: number;
  /** Its row in the scan. */
  row: number;
  reading: RowTapReading;
  /** Inside a `{% for %}`: every row or cell the loop makes gets it. */
  loop: false | "row" | "cell";
  /** An earlier marker in its cell reads, so this one does nothing. */
  later: boolean;
}

const isIcon = (token: SourceRow["tokens"][number]): boolean => token.kind === "icon" && (token.symbol ?? "").trim() !== "";

/** The markers in a loop that starts and ends on their own line and makes
 * cells there, by their place in the row's tokens. */
function cellLoopTaps(row: SourceRow): Set<number> {
  const out = new Set<number>();
  const starts: number[] = [];
  row.tokens.forEach((token, i) => {
    if (LOOP.test(token.src)) starts.push(i);
    if (!LOOP_END.test(token.src)) return;
    const from = starts.pop();
    if (from === undefined) return;
    const body = row.tokens.slice(from, i);
    if (!body.some((t) => isIcon(t) || t.column === true)) return;
    body.forEach((t, n) => { if (t.src.startsWith("[tap:")) out.add(from + n); });
  });
  return out;
}

const LOOP = /^\{%-?\s*for\b/;
const LOOP_END = /^\{%-?\s*endfor\b/;

/** Every `[tap:` marker in the scan, in order. */
export function templateSourceTaps(scan: SourceScan, names?: TemplateTapNames): SourceTap[] {
  const out: SourceTap[] = [];
  let path: readonly Branch[] = [];
  let blocks = 0;
  scan.rows.forEach((row, index) => {
    // The row as pieces: the white space between its parts kept as one space,
    // an expression as a word, and logic left out, since it draws nothing.
    const pieces: SourcePiece[] = [];
    const markers: { at: number; piece: SourcePiece }[] = [];
    let end = row.from;
    row.tokens.forEach((token, i) => {
      if (token.from > end) pieces.push({ src: " ", path });
      end = token.to;
      if (token.kind === "icon") pieces.push({ src: isIcon(token) ? "[icon:x]" : token.src, path });
      else if (token.kind === "text") pieces.push({ src: token.src, path });
      else if (token.kind === "expr") pieces.push({ src: "x", path });
      else if (token.column === true) pieces.push({ src: "[col]", path });
      else if (token.src.startsWith("[tap:")) {
        const piece = { tap: token.src.slice(5, -1), path };
        pieces.push(piece);
        markers.push({ at: i, piece });
      } else path = branchesAfter(token.src, path, blocks++);
    });
    const looped = cellLoopTaps(row);
    for (const { at, piece } of markers) {
      const token = row.tokens[at]!;
      const { split, later } = sourceTap(pieces, piece);
      // A loop's cells each name their own action only when the template
      // writes it; one action written out is the whole row's.
      const cell = split || (looped.has(at) && TEMPLATED.test(token.src));
      const reading = describeTemplateTap(token.src.slice(5, -1), names, cell ? "cell" : "row");
      out.push({ from: token.from, to: token.to, row: index, reading, loop: piece.path.some((b) => b.loop) && (looped.has(at) ? "cell" : "row"), later });
    }
  });
  return out;
}

/** The lines of a marker's tooltip: what it does, then its notes. */
export function templateTapNotes(tap: SourceTap): string[] {
  return [
    tap.reading.text,
    ...(tap.later ? ["Only the first tap in a cell counts."] : []),
    ...(tap.loop === false ? [] : [`Each ${tap.loop} the loop makes gets this tap.`]),
  ];
}

/**
 * The cells of a rendered row (an index of `templateRows`) that each run an
 * action of their own. Undefined when the whole row runs one, or none.
 */
export function templateTapDrawnCells(rendered: string, row: number): number[] | undefined {
  const line = rendered.split("\n").filter((text) => templateRows(text).length > 0)[row];
  if (line === undefined) return undefined;
  const pieces = line.split(/(\[tap:[^\]]*\])/).map((src): LinePiece => (/^\[tap:/.test(src) ? { tap: src.slice(5, -1) } : { src }));
  const taps = lineTaps(pieces);
  if (!taps.split) return undefined;
  const reads = pieces.flatMap((piece) => ("tap" in piece ? [actionKey(piece.tap) !== undefined] : []));
  return [...new Set(taps.cells.filter((_, i) => reads[i] === true))];
}

/** A marker as written, as a test of a rendered marker: the words it
 * writes stay, and each `{{ }}` or `{% %}` can be anything without a `]`. */
function markerPattern(src: string): RegExp {
  const pieces = src.split(/(\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|\{#[\s\S]*?#\})/);
  const body = pieces.map((piece, i) => {
    if (i % 2 === 1) return piece.startsWith("{#") ? "" : "[^\\]]*?";
    return piece.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*");
  }).join("");
  return new RegExp(`^${body}$`);
}

/**
 * Which rendered rows (indexes of `templateRows`) a source row's marker
 * lands on. Exact when the source and the tile line up (`aligned`). Else
 * each rendered row's markers are matched to the source's: a row counts when
 * it matches this source row's markers and no other row's. Empty when it
 * cannot be told.
 */
export function templateTapDrawnRows(scan: SourceScan, sourceRow: number, rendered: string, aligned: readonly AlignedRow[] | undefined): number[] {
  if (aligned !== undefined) {
    const at = aligned.findIndex((r) => r.row === sourceRow);
    return at < 0 ? [] : [at];
  }
  const patterns = new Map<number, RegExp[]>();
  scan.rows.forEach((row, index) => {
    const own = row.tokens.filter((t) => t.kind === "logic" && t.src.startsWith("[tap:")).map((t) => markerPattern(t.src));
    if (own.length > 0) patterns.set(index, own);
  });
  if (!patterns.has(sourceRow)) return [];
  const lines = rendered.split("\n").filter((line) => templateRows(line).length > 0);
  const out: number[] = [];
  lines.forEach((line, index) => {
    const markers = line.match(/\[tap:[^\]]*\]/g) ?? [];
    if (markers.length === 0) return;
    const hits = [...patterns].filter(([, list]) => list.some((p) => markers.some((m) => p.test(m)))).map(([row]) => row);
    if (hits.length === 1 && hits[0] === sourceRow) out.push(index);
  });
  return out;
}
