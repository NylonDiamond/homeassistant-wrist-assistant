import { describe, expect, it } from "vitest";
import { describeTemplateTap, templateSourceTaps, templateTapDrawnCells, templateTapDrawnRows, templateTapNotes, templateTapPlace, templateTapWebAddress } from "../src/watch-pages/template-row-taps.js";
import { alignTemplate, scanTemplateSource } from "../src/watch-pages/template-source.js";
import { templateRows } from "../src/watch-pages/template-rows.js";

const names = {
  pages: [{ id: "p_home", name: "Home map" }, { id: "p2", name: "Kitchen" }],
  httpActions: [{ id: "GARAGE", name: "Garage (iPhone)", plain: "Garage" }],
};
const say = (body: string) => describeTemplateTap(body, names);

describe("describeTemplateTap: the app's TemplateRowTap.parse in words", () => {
  it("says what each action does", () => {
    expect(say("page Home map")).toEqual({ ok: true, action: "page", text: "A tap on this row opens the page Home map." });
    expect(say("page p_home").text).toBe("A tap on this row opens the page Home map.");
    expect(say("page home MAP").ok).toBe(true);
    expect(say("toggle light.desk").text).toBe("A tap on this row toggles light.desk.");
    expect(say("maps 52.37,4.89").text).toBe("A tap on this row opens Maps at 52.37,4.89.");
    expect(say("maps 52.37, 4.89, Dam").text).toBe("A tap on this row opens Maps at Dam (52.37,4.89).");
    expect(say("maps person.jesse").text).toBe("A tap on this row opens person.jesse in Maps.");
    expect(say("script script.night").text).toBe("A tap on this row runs script.night.");
    expect(say("scene scene.evening").text).toBe("A tap on this row turns on scene.evening.");
    expect(say("control light.desk").text).toBe("A tap on this row opens the controls for light.desk.");
    expect(say("service light.turn_on light.desk").text).toBe("A tap on this row calls light.turn_on on light.desk.");
    expect(say("service light.turn_on").text).toBe("A tap on this row calls light.turn_on.");
    expect(say("refresh").text).toBe("A tap on this row refreshes the tile.");
    expect(say("refresh anything").ok).toBe(true);
    expect(say("http garage").text).toBe("A tap on this row runs the HTTP action Garage.");
    expect(say("link https://example.com/a").text).toBe("A tap on this row opens https://example.com/a on iPhone.");
  });

  it("reads the action in any case, with space around it", () => {
    expect(say("  TOGGLE   light.desk  ")).toMatchObject({ ok: true, action: "toggle", text: "A tap on this row toggles light.desk." });
  });

  it("says what is wrong when a marker does not read", () => {
    expect(say("dance")).toEqual({ ok: false, text: "Unknown tap action: dance" });
    expect(say("")).toEqual({ ok: false, text: "This tap has no action." });
    expect(say("page")).toEqual({ ok: false, action: "page", text: "This tap has no page." });
    expect(say("page Attic").text).toBe("No page is called Attic.");
    expect(say("toggle").text).toBe("This tap has no entity.");
    expect(say("script").ok).toBe(false);
    expect(say("http").ok).toBe(false);
    expect(say("http Gate").text).toBe("No HTTP action is called Gate.");
    expect(say("service").text).toBe("This tap has no service.");
    expect(say("service turn_on").text).toBe("Write the service as domain.service, like light.turn_on.");
    expect(say("maps").text).toBe("This tap has no place.");
    expect(say("maps 91,4").ok).toBe(false);
    expect(say("maps home").ok).toBe(false);
    expect(say("link example.com").ok).toBe(false);
    expect(say("link javascript:alert(1)").ok).toBe(false);
    expect(say("link shortcuts://run-shortcut?name=Radar").ok).toBe(true);
  });

  it("takes a value the template writes as it is", () => {
    expect(say("maps {{ lat }},{{ lon }}").ok).toBe(true);
    expect(say("page {{ p }}").ok).toBe(true);
    expect(say("link {{ url }}").ok).toBe(true);
    expect(say("service {{ s }}").ok).toBe(true);
    expect(say("{{ what }} light.desk")).toEqual({ ok: true, text: "A tap on this row runs the action the template writes." });
  });

  it("does not judge names while the lists are empty", () => {
    expect(describeTemplateTap("page Attic").ok).toBe(true);
    expect(describeTemplateTap("http Gate").ok).toBe(true);
  });

  it("reads places and web addresses as the app does", () => {
    expect(templateTapPlace("52.37,4.89")).toEqual({ lat: 52.37, lon: 4.89 });
    expect(templateTapPlace("-90,180,A, B")).toEqual({ lat: -90, lon: 180, name: "A, B" });
    expect(templateTapPlace("52.37")).toBeUndefined();
    expect(templateTapPlace("x,1")).toBeUndefined();
    expect(templateTapPlace(",1")).toBeUndefined();
    expect(templateTapWebAddress("http://a.b")).toBe(true);
    expect(templateTapWebAddress("https://a b")).toBe(false);
    expect(templateTapWebAddress("mailto:a@b.c")).toBe(true);
    expect(templateTapWebAddress("shortcuts://run-shortcut?name=WeerRadarPro")).toBe(true);
    expect(templateTapWebAddress("JavaScript:alert(1)")).toBe(false);
    expect(templateTapWebAddress("data:text/html,hi")).toBe(false);
    expect(templateTapWebAddress("file:///etc/hosts")).toBe(false);
    expect(templateTapWebAddress("https://")).toBe(false);
    expect(templateTapWebAddress("example.com")).toBe(false);
    expect(templateTapWebAddress("shortcuts://run-shortcut?name=Open Mailbox")).toBe(true);
    expect(templateTapWebAddress("https://a.b/x y")).toBe(false);
  });
});

describe("templateSourceTaps", () => {
  it("finds each marker with its row, and marks the ones that do nothing", () => {
    const taps = templateSourceTaps(scanTemplateSource("tests[tap:page Home map]\nLights[tap:toggle light.desk][tap:refresh]\nBad[tap:dance][tap:refresh]"), names);
    expect(taps.map((t) => [t.row, t.reading.ok, t.later])).toEqual([[0, true, false], [1, true, false], [1, true, true], [2, false, false], [2, true, false]]);
    expect(templateTapNotes(taps[2]!)).toEqual(["A tap on this row refreshes the tile.", "Only the first tap in a cell counts."]);
    expect(taps[0]!.from).toBe(5);
    expect(taps[0]!.to).toBe(24);
  });

  it("gives each cell its own tap when a line names several, as the app's severalActionsOnARowAreItsCells", () => {
    const ta = "[tap:toggle light.a]", tb = "[tap:control light.b]";
    const read = (line: string) => templateSourceTaps(scanTemplateSource(line)).map((t) => [/on this (\w+)/.exec(t.reading.text)?.[1], t.later]);
    const both = [["cell", false], ["cell", false]];
    for (const line of [`A${ta}[col]B${tb}`, `${ta}A[col]${tb}B`, `[icon:star] A ${ta} [icon:moon] B ${tb}`, `${ta}[icon:star] A ${tb}[icon:moon] B`, `{{ a }}${ta} [icon:{{ b }}] {{ c }}${tb}`]) {
      expect(read(line), line).toEqual(both);
    }
    // One action, or one said twice, is the whole row's; so is a row of one cell's first.
    expect(read(`A[col]B${tb}[col]C`)).toEqual([["row", false]]);
    expect(read(`A${ta}[col]B${ta}`)).toEqual([["row", false], ["row", false]]);
    expect(read(`A${ta}${tb}`)).toEqual([["row", false], ["row", true]]);
    // The second in a cell does nothing, whatever the other cells have.
    expect(read(`A${ta}${tb}[col]B`)).toEqual([["cell", false], ["cell", true]]);
    expect(read(`A${ta}${tb}[col]B[tap:refresh]`)).toEqual([["cell", false], ["cell", true], ["cell", false]]);
  });

  it("reads an icon marker with no name as words, as the tile draws it", () => {
    const read = (line: string) => templateSourceTaps(scanTemplateSource(line)).map((t) => [/on this (\w+)/.exec(t.reading.text)?.[1], t.later]);
    expect(read("A[tap:toggle light.a] [icon:] B[tap:refresh]")).toEqual([["row", false], ["row", true]]);
    expect(read("A [tap:toggle light.a][icon:] x[col]B[tap:refresh]")).toEqual([["cell", false], ["cell", false]]);
    expect(templateTapDrawnCells("A [tap:toggle light.a][icon:] x[col]B[tap:refresh]", 0)).toEqual([0, 1]);
    expect(templateTapDrawnCells("A[tap:toggle light.a] [icon:] B[tap:refresh]", 0)).toBeUndefined();
  });

  it("never calls a marker a second one when the first may not be drawn with it", () => {
    const ta = "[tap:toggle light.a]", tb = "[tap:control light.b]";
    const read = (line: string) => templateSourceTaps(scanTemplateSource(line)).map((t) => [/on this (\w+)/.exec(t.reading.text)?.[1], t.later]);
    // Only one of these is ever drawn, and it is the whole row's.
    const alone = [["row", false], ["row", false]];
    expect(read(`{% if a %}A${ta}{% else %}B${tb}{% endif %}`)).toEqual(alone);
    expect(read(`{%- if a -%}[icon:star]${ta}{%- elif b -%}[icon:moon]${tb}{%- endif -%}`)).toEqual(alone);
    expect(read(`{% if a %}A${ta}\n{% else %}B${tb}\n{% endif %}`)).toEqual(alone);
    // The first is left out some of the time, or the loop may have made a new cell or row.
    expect(read(`{% if a %}A${ta}{% endif %}B${tb}`)).toEqual(alone);
    expect(read(`A${ta}{% for e in x %}B${tb}[col]{% endfor %}`).map((t) => t[1])).toEqual([false, false]);
    expect(read(`A${ta}{% for e in x %}B${tb}\n{% endfor %}`)).toEqual(alone);
    // The words that part the second from its icon may be left out.
    expect(read(`A${ta} ${tb}{% if a %}x {% endif %}[icon:moon] B`).map((t) => t[1])).toEqual([false, false]);
    // The first is there whenever the second is.
    expect(read(`A${ta}{% if a %}B${tb}{% endif %}`)).toEqual([["row", false], ["row", true]]);
    expect(read(`{% if a %}A${ta}${tb}{% else %}B{% endif %}`)).toEqual([["row", false], ["row", true]]);
    expect(read(`{% for e in x %}A${ta}${tb}\n{% endfor %}`)).toEqual([["row", false], ["row", true]]);
    // Beside a cell of its own, each branch still names a cell.
    expect(read(`{% if a %}A${ta}{% else %}B${tb}{% endif %}[col]C[tap:refresh]`)).toEqual([["cell", false], ["cell", false], ["cell", false]]);
  });

  it("knows a marker in a loop", () => {
    const text = "{% for e in lights %}{{ e.name }}[tap:toggle {{ e.entity_id }}]\n{% endfor %}After[tap:refresh]";
    const taps = templateSourceTaps(scanTemplateSource(text));
    expect(taps.map((t) => t.loop)).toEqual(["row", false]);
    expect(templateTapNotes(taps[0]!)).toContain("Each row the loop makes gets this tap.");
    // On one line it makes cells, each with an action of its own.
    const cells = templateSourceTaps(scanTemplateSource("{% for e in lights %}[col]{{ e.name }}[tap:toggle {{ e.entity_id }}]{% endfor %}"));
    expect(templateTapNotes(cells[0]!)).toEqual(["A tap on this cell toggles {{ e.entity_id }}.", "Each cell the loop makes gets this tap."]);
  });
});

describe("templateTapDrawnRows", () => {
  it("uses the lined up rows when the template has no logic", () => {
    const text = "Head\ntests[tap:page Home map]\n\nLights[tap:toggle light.desk]";
    const rendered = text;
    const scan = scanTemplateSource(text);
    const aligned = alignTemplate(scan, templateRows(rendered));
    expect(aligned).toBeDefined();
    expect(templateTapDrawnRows(scan, 1, rendered, aligned)).toEqual([1]);
    expect(templateTapDrawnRows(scan, 3, rendered, aligned)).toEqual([2]);
    expect(templateTapDrawnRows(scan, 2, rendered, aligned)).toEqual([]);
  });

  it("finds every row a loop makes by its marker", () => {
    const text = "Lights\n{% for e in lights %}{{ e.name }}[tap:toggle {{ e.entity_id }}]\n{% endfor %}All off[tap:service light.turn_off]";
    const rendered = "Lights\nDesk[tap:toggle light.desk]\nShelf[tap:toggle light.shelf]\nAll off[tap:service light.turn_off]";
    const scan = scanTemplateSource(text);
    expect(alignTemplate(scan, templateRows(rendered))).toBeUndefined();
    expect(templateTapDrawnRows(scan, 1, rendered, undefined)).toEqual([1, 2]);
    expect(templateTapDrawnRows(scan, 2, rendered, undefined)).toEqual([3]);
    expect(templateTapDrawnRows(scan, 0, rendered, undefined)).toEqual([]);
  });

  it("finds nothing when two source rows could have made a row", () => {
    const text = "{% if a %}A[tap:toggle {{ x }}]\n{% endif %}B[tap:toggle {{ y }}]";
    const rendered = "A[tap:toggle light.a]\nB[tap:toggle light.b]";
    const scan = scanTemplateSource(text);
    expect(templateTapDrawnRows(scan, 0, rendered, undefined)).toEqual([]);
    expect(templateTapDrawnRows(scan, 1, rendered, undefined)).toEqual([]);
  });
});

describe("templateTapDrawnCells", () => {
  const ta = "[tap:toggle light.a]", tb = "[tap:control light.b]";
  const cells = (line: string) => templateTapDrawnCells(line, 0);

  it("names the cells with an action when a row has several", () => {
    expect(cells(`A${ta}[col]B${tb}`)).toEqual([0, 1]);
    expect(cells(`A${ta}[col]B[col align:right] ${tb}[icon:star]`)).toEqual([0, 2]);
    expect(cells(`  ${ta}[icon:star] A [icon:moon]${tb}`)).toEqual([0, 1]);
    expect(cells(`Head ${ta}[color:red][icon:star] A ${tb}[icon:moon] B`)).toEqual([1, 2]);
    expect(cells(`A${ta}[icon:moon] B${tb}`)).toEqual([0, 1]);
    expect(cells(`[col]${ta}[icon:star] A[col]${tb}[icon:moon] B`)).toEqual([0, 1]);
    expect(cells(`A${ta}${tb}[col]B[tap:dance]`)).toEqual([0]);
  });

  it("is undefined when the whole row runs one, or none", () => {
    for (const line of [`A[col]B${tb}[col]C`, `A${ta}[col]B${ta}`, `A[tap:dance]${ta}${tb}`, "A[col]B"]) expect(cells(line), line).toBeUndefined();
    expect(templateTapDrawnCells(`A\n\n${ta}\nB${ta}[col]C${tb}`, 1)).toEqual([0, 1]);
    expect(templateTapDrawnCells("A", 3)).toBeUndefined();
  });
});
