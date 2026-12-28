// A live tile in a whole style, in one of the three ways of the plan: drawn by
// the style from plain facts, a picture in the style's frame, or the face's own
// drawing on the style's ground, in its ink and letters.

import { type TemplateResult, html, nothing } from "lit";
import type { IconProvider } from "../../../renderer.js";
import type { LiveDraw, LiveFamily, LivePicture, LiveStill } from "../kit.js";
import { seedOf } from "../words.js";
import { plainOf } from "./facts.js";
import type { LiveDressDraw, LiveDressed } from "./index.js";
import { DRESS_KIT_STYLES, DRESS_PICTURE_STYLES, DRESS_STYLES, dressDraw, dressVars, inkedCss } from "./parts.js";
import { liveDressWay } from "./pictures.js";
import type { LivePlain, LiveTone } from "./plain.js";
import { isWholeMachine } from "../power.js";

export interface DressedPicture {
  /** Which of the three ways it is. */
  way: "plain" | "picture" | "own";
  /** Classes and variables for the element round it all. */
  cls: string;
  vars: string;
  body: TemplateResult;
  /** The sheets it needs beside the kit's, by a name of their own. */
  sheets: readonly (readonly [name: string, css: () => string])[];
}

/** A number of the tile's own from 0 to 1, for where its ground is cut. */
export const dressSeed = (of: string): number => (seedOf(of) % 997) / 997;

const groundOf = ({ still }: LiveDressed, d: LiveDressDraw) => html`<div class="dress-ground cast">${still.ground(d)}</div>`;

/** The classes and variables of anything drawn in a style. */
const wear = ({ look }: LiveDressed, d: LiveDressDraw) => ({ cls: `dx dx-${look.id}${look.isLight ? " dx-light" : ""} t-${d.tone}`, vars: dressVars(d) });
const sheetsOf = ({ look, still }: LiveDressed): DressedPicture["sheets"] => [["dress", () => DRESS_STYLES], [`dress-${look.id}`, () => still.styles]];

export function dressedPicture(dressed: LiveDressed, draw: LiveDraw, o: { family: LiveFamily | undefined; still: LiveStill; icons: IconProvider | undefined; radius?: number | undefined; seed: string }): DressedPicture {
  const { look, still } = dressed;
  const at = (tone: LiveTone) => dressDraw(look, draw.box, tone, dressSeed(o.seed), o.icons, o.radius);
  // The whole machine of the Appliance tile stands on the style's ground.
  const way = draw.face.id === "appliance" && isWholeMachine(draw) ? "own" : liveDressWay(draw.face, o.family);
  const isPicture = way === "picture";
  const plain = way !== "plain" ? undefined : plainOf(draw, o.family?.plain?.[draw.face.id]);
  if (plain !== undefined) return { ...dressedPlain(dressed, plain, at(plain.isGone ? "rest" : plain.tone)), way: "plain" };
  const d = at("rest");
  const own: LivePicture = o.still(draw);
  const tile = html`<div class=${`tile k-${draw.face.id}${own.cls ? ` ${own.cls}` : ""}`} style=${own.vars ?? ""}>${own.body}</div>`;
  // A row of modes, a heading: it has no surface, so none of the style's.
  const isClear = / clear /.test(` ${own.cls ?? ""} `);
  const { cls, vars: worn } = wear(dressed, d);
  // Nor does its ink stand on a tile then, but on the page.
  const onPage = isClear && look.isLight !== (look.pageIsLight ?? look.isLight);
  const vars = onPage ? `${worn};--ink:${look.isLight ? "#fff" : "#000"};--soft:${look.isLight ? "#ffffffb8" : "#000000a8"};--plate:color-mix(in srgb, ${look.isLight ? "#fff" : "#000"} 14%, ${d.color("page")});--dx-shadow:none` : worn;
  // Nor a frame: a remote stands on the page as it is.
  if (isPicture) return { way: "picture", cls: `${cls} dx-pic`, vars, body: html`${tile}${isClear ? nothing : html`<div class="dress-frame">${still.frame(d)}</div>`}`, sheets: [...sheetsOf(dressed), ["dress-pic", () => DRESS_PICTURE_STYLES]] };
  return {
    way: "own", cls: `${cls} dx-own`, vars, body: html`${isClear ? nothing : groundOf(dressed, d)}${tile}`,
    // Last, so the style's ink wins over the white of the face's own rules.
    sheets: [...sheetsOf(dressed), ["dress-pic", () => DRESS_PICTURE_STYLES], [`inked-${draw.face.board ?? draw.face.id}`, () => inkedCss(o.family?.styles ?? "")], ["dress-own", () => DRESS_KIT_STYLES]],
  };
}

/** A tile from plain facts alone: what the harness draws, and the samples. */
export function dressedPlain(dressed: LiveDressed, plain: LivePlain, d: LiveDressDraw): DressedPicture {
  return { way: "plain", ...wear(dressed, d), body: html`${groundOf(dressed, d)}<div class=${`dress-tile${plain.isGone ? " gone" : ""}`}>${dressed.still.tile(plain, d)}</div>`, sheets: sheetsOf(dressed) };
}

/** Only the ground, under a plain button tile, or the page behind them all. */
export function dressedGround(dressed: LiveDressed, d: LiveDressDraw, page: boolean): DressedPicture {
  return { way: "own", ...wear(dressed, d), body: page ? html`<div class="dress-ground">${dressed.still.page(d)}</div>` : html`<div class="dress-ground">${dressed.still.ground(d)}</div>`, sheets: sheetsOf(dressed) };
}
