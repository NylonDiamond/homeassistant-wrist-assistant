// The stills of the Modern looks for hot water, a print, servers and the sun (60).
// They come when a tile first wants one (`looks/index.ts`), so nothing in the
// first load may import this file.

import type { LivePlain } from "../dress/plain.js";
import { type LiveDraw, type LiveFamily, grown } from "../kit.js";
import { heatOf, heatlevel } from "./works-heat.js";
import { worksKit } from "../deep.js";
import { jobOf, printjob } from "./works-print.js";
import { rackLine, serverload } from "./works-rack.js";
import { dayWords, solarOf, solarday } from "./works-sun.js";
import { serversOf } from "./power-water.js";
import { called } from "./machines-kit.js";

/** Larger than these sizes each is made larger as a whole, as in the app. */
const stills = { heatlevel: grown(361, 185, heatlevel), printjob: grown(361, 185, printjob), serverload: grown(361, 252, serverload), solarday: grown(361, 252, solarday) };

/** For a whole style, which has a picture of its own for each kind of fact. */
const plain: Readonly<Record<string, (t: LiveDraw) => LivePlain>> = {
  heatlevel: (t) => {
    const s = heatOf(t);
    return { kind: { is: "level", share: s.gone ? undefined : s.water }, icon: t.icon, name: s.name, value: s.gone ? "?" : s.number, unit: s.degree ? "°" : "", line: s.gone ? s.number : s.line, tone: s.heats ? "warm" : "rest", buttons: [], isGone: s.gone };
  },
  printjob: (t) => {
    const s = jobOf(t);
    return {
      kind: s.part === undefined ? { is: "words" } : { is: "level", share: s.part }, icon: t.icon, name: s.name, value: s.gone ? "?" : s.number, unit: s.percent ? "%" : "", line: s.gone ? s.number : s.line, tone: s.done ? "good" : s.runs ? "on" : "rest", isGone: s.gone,
      buttons: s.next === undefined ? [] : [{ id: "next", icon: s.next, isMain: true }],
    };
  },
  serverload: (t) => {
    const all = serversOf(t, 4),
      line = rackLine(all);
    return {
      kind: { is: "list", rows: all.map((one, i) => ({ id: String(i), name: one.brief, value: one.on ? `${Math.round(one.load)}%` : "Off", tone: !one.on ? ("rest" as const) : one.hot ? ("warm" as const) : ("on" as const) })) },
      icon: t.icon, name: called(t, "Servers"), value: all.length === 0 ? "No servers" : line.words, unit: "", line: "", tone: line.fine ? "good" : "rest", buttons: [], isGone: false,
    };
  },
  solarday: (t) => {
    const s = solarOf(t),
      share = s.battery?.level,
      name = s.name ?? t.name;
    if (s.sun === undefined) return { kind: { is: "level", share: share === undefined ? undefined : share / 100 }, icon: t.icon, name, value: share === undefined ? "No reading" : String(Math.round(share)), unit: share === undefined ? "" : "%", line: s.battery?.words ?? "", tone: share !== undefined && share < 20 ? "warm" : "good", buttons: [], isGone: share === undefined };
    const day = dayWords(s.sun, false),
      isGone = day.unit === "";
    return { kind: share === undefined ? { is: "words" } : { is: "level", share: share / 100 }, icon: t.icon, name, value: day.number, unit: day.unit, line: [day.line, share === undefined ? "" : `Battery ${Math.round(share)}%`].filter((one) => one !== "").join(", "), tone: isGone || (s.sun.made ?? s.sun.power ?? 0) <= 0.05 ? "rest" : "warm", buttons: [], isGone };
  },
};

export const worksLooks: LiveFamily = { stills, styles: worksKit(Object.keys(stills)), plain };
