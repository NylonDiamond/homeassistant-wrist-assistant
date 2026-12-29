// The live tiles' table of record (`live-tiles.json`) and its rules
// (`live-tiles.ts`). App repo docs/live_tiles_plan_2026-12.md.

import { headNote } from "../src/watch-pages/live/time.js";
import { describe, expect, it } from "vitest";
import raw from "../src/watch-pages/live-tiles.json";
import {
  LIVE_FACES, LIVE_FEELS, LIVE_ID_PREFIX, LIVE_PAGES, type LiveEntity, type LiveFace, type LiveHome, type LiveOption, isLiveEntityId,
  liveChoiceFor, liveFace, liveFaceFits, liveFacesFor, liveFacesWithoutEntity, liveFirstFace, liveHasWord, liveInSeason, liveIsLook, liveMark,
  liveOption, liveOptionAccepts, liveOptionShows, liveOptionValue, livePage, livePageMissing, liveRole, liveRoleFound, liveRoleOffers,
  liveSizeFits, liveTileFace, liveTileFaces, readLive, setLiveFace, setLiveOption, setLiveRole,
} from "../src/watch-pages/live-tiles.js";
import type { WatchPageTile, WatchPagesDocument } from "../src/watch-pages/model.js";

const FACES = ["light", "lamp", "dimmer", "roundlight", "lightlevels", "lightcolors", "roomlights", "lock", "garagedoor", "bolt", "letin", "alldoors", "room",
  "scenes", "climate", "climode", "heatpull", "heatsteps", "heatpresets", "heatrooms", "heatday", "shade", "shadebuttons", "shadeslider", "shadestops",
  "curtain", "awning", "shaderow", "fan", "fanspeeds", "fanlight", "number", "select", "humid", "heater", "valve", "vacuum", "camera", "camact", "camlog",
  "weather", "sensor", "temps", "calendar", "energy", "usebar", "daychart", "plug", "rocker", "toggle", "push", "onfor", "sliderun", "automation", "fourkeys",
  "appliance", "printer", "packages", "petfeeder", "pool", "plants", "guestwifi", "internet", "batteries", "updates", "nursery", "tv", "record", "knob",
  "speakers", "tvrockers", "inputs", "keys", "apps", "person", "map", "opening", "still", "alarm", "house", "routine", "timer", "wakeup", "count", "daysuntil",
  "trashday", "sunpath", "todo", "car", "cabin", "head"];
/** The later looks, by board. */
const LOOKS: Readonly<Record<number, string>> = {
  41: "townhouses pullcord brickfire waxcandle moonlamp nightowl lampdots chandelier litnumber stainedglass colorwheel " +
    "lighthouse lampsentence neonname irisblades shelfstrip",
  42: "streetdoor drawbridge housefront keypins zipper doorhanger fridgeajar vaultbars sunpatch flowershutters lightcrack " +
    "sleepyhouse catflap waxseal moonshade doorplan",
  43: "radiator galileo warmwords cozycat fogwindow acribbons paintcard heatroller glasskettle colorchip knitblanket twoneedles " +
    "paperfan heatclothes hazeview bedhalves teststrip",
  44: "tunerdial cassette vumeter wirebirds woofer coverframe fortissimo dinnerbell rabbit bigtitle jukebox setlist patchcables " +
    "musicbox recordcrate sleepsounds",
  45: "marquee tubetv filmleader slimremote reelpick velvetnight channelpad colorcard soundbar projector cinemaseats gamepad " +
    "sleepcircle bronzekeys filmticket screenhearts",
  46: "famclock luggage harbor almosthome homeline doormat citylines roadsign littlehouse initials inorout postcard catbasket " +
    "doorhooks dinnertable dogwalk dayribbons phoneshelf footsteps",
  47: "steelsafe keyswitch guarddog laserbeams underglass beacon helpcord canary smokelamp peephole snapprints videowall puddle " +
    "cockpit bellboard allquiet",
  48: "suntree spinningmeter cheaphills glowjar nightcandle sunorange watermain bathtub inkchart daybill chargepump yesno " +
    "monthquilt tapelimit oddoneout serverrack",
  49: "skysentence umbrella peakweek barometer alpinehouse dressedbear woolyear dandelion tideboat moonphase snowglobe " +
    "frontpage pixelsky sunclock windsock yeartree",
  50: "flipclock wordclock eggtimer roundclock greeting worldclock familylines candletimer horizondays stationboard receiptlist " +
    "fridgedoor birthdaycake handtally adventstreet",
  51: "cutglass latticepie magnetdoor dishsign stepscale washline sandrake robotmood walnutdash flipkey reachring frostglass " +
    "thirstbeds aquaglass hencoop weeklids nightdive",
  52: "brassplate wordrings eclipse knifeswitch cardhand glowtubes spiritlevel marblejar litsign litwords hundreddots telegraph " +
    "datestamp scenedice woodruler arcadestick",
  53: "gamescore stadiumboard photoframe photofull announce intercom",
  54: "chores starchart mealweek chalkmenu babylog babyday",
  55: "glucose steadyriver standdesk deskside medicines pillbottles",
  56: "grill steakcut tank realtank sauna saunaglass",
  57: "litterbox litterglobe adblock mothlamp inklevels inkbottles",
  60: "heatlevel printjob solarday serverload",
  59: "poolnow plantbeds trashnext finditem windnow",
  58: "airnow whitenoise bigclock fill weight sleepnight",
};
const PAGES = ["home", "security", "night", "climate", "tv", "lights", "cleaning", "energy", "family", "morning", "kitchen", "outside", "car",
  "now", "shades", "office", "nursery", "guests", "away", "party", "pets", "pool", "upkeep"];
const upTo = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const face = (id: string): LiveFace => liveFace(id)!;
const option = (id: string, key: string): LiveOption => liveOption(face(id), key)!;
const entity = (entity_id: string, device_class?: string, more: Record<string, unknown> = {}, state = "on"): LiveEntity =>
  ({ entity_id, state, attributes: { ...(device_class === undefined ? {} : { device_class }), ...more } });

/** Every text of the table a person reads, with where it stands. */
function words(): [string, string][] {
  const out: [string, string][] = [];
  for (const f of LIVE_FACES) {
    out.push([f.id, f.name], [f.id, f.for], [f.id, f.tap], [f.id, (f as LiveFace & { hold: string }).hold]);
    for (const axis of [f.y, f.x]) if (axis) out.push([f.id, axis.label], [f.id, axis.words]);
    for (const role of f.with) out.push([f.id, role.label], [f.id, role.what ?? ""]);
    for (const o of f.set) {
      out.push([f.id, o.label], [f.id, o.why ?? ""]);
      for (const c of o.choices ?? []) out.push([f.id, c.label], ...(c.steps ?? []).map((s): [string, string] => [f.id, s.label]), ...(c.levels ?? []).map((l): [string, string] => [f.id, l.words]));
    }
  }
  for (const p of LIVE_PAGES) out.push([p.id, p.name], [p.id, p.line], [p.id, p.fills], ...[...p.needs, ...p.better].map((n): [string, string] => [p.id, n.words]));
  return out;
}

describe("the table", () => {
  it("has every face and page once", () => {
    expect(LIVE_FACES).toHaveLength(332);
    expect(LIVE_FACES.filter((f) => !liveIsLook(f)).map((f) => f.id).sort()).toEqual([...FACES].sort());
    for (const [board, ids] of Object.entries(LOOKS)) expect(LIVE_FACES.filter((f) => f.board === Number(board)).map((f) => f.id), board).toEqual(ids.split(" "));
    // The later pages stand after the first ones, on boards of their own.
    expect(LIVE_PAGES.slice(0, PAGES.length).map((p) => p.id)).toEqual(PAGES);
    expect(LIVE_PAGES.slice(0, PAGES.length).map((p) => p.board)).toEqual([...upTo(1, 13), ...upTo(31, 40)]);
    expect(LIVE_PAGES.slice(PAGES.length).every((p) => p.board > 40)).toBe(true);
    expect(new Set(LIVE_PAGES.map((p) => p.id)).size).toBe(LIVE_PAGES.length);
  });

  it("covers boards 1 to 23, 31 to 38 and 41 to 60", () => {
    expect([...new Set(LIVE_FACES.flatMap((f) => (f.board === null ? [] : [f.board])))].sort((a, b) => a - b)).toEqual([...upTo(1, 23), ...upTo(31, 38), ...upTo(41, 60)]);
  });

  it("says of every face what kind of look it is", () => {
    for (const f of LIVE_FACES) expect(LIVE_FEELS, f.id).toContain(f.feel);
    for (const feel of LIVE_FEELS) expect(LIVE_FACES.some((f) => f.feel === feel), feel).toBe(true);
  });

  it("speaks plainly", () => {
    expect(JSON.stringify(raw)).not.toMatch(/[\u2013\u2014]| - /);
    // A record is an album's cover, not a device.
    for (const [where, text] of words()) expect(text.replace("The cover as a record", ""), where).not.toMatch(/\b(entity|entities|cover|hvac|domain|service|toggle|binary|boolean|config|state)\b/i);
  });

  it("has sizes on the grid, and first and drawn ones that fit", () => {
    for (const f of LIVE_FACES) {
      for (const device of ["iphone", "watch"] as const) {
        const { least, first, drawn } = f.size[device];
        expect(least.length, f.id).toBeGreaterThan(0);
        for (const [c, r] of [...least, first, ...drawn]) expect(c >= 1 && c <= 12 && r >= 1 && liveSizeFits(f, device, c, r), `${f.id} ${device} ${c}x${r}`).toBe(true);
      }
    }
  });

  it("has whole roles and options", () => {
    for (const f of LIVE_FACES) {
      expect(new Set(f.with.map((r) => r.role)).size, f.id).toBe(f.with.length);
      expect(new Set(f.set.map((o) => o.key)).size, f.id).toBe(f.set.length);
      if (f.partOf !== undefined) expect(liveFace(f.partOf)).toBeDefined();
      for (const role of f.with) {
        expect(role.find.length, `${f.id} ${role.role}`).toBeGreaterThan(0);
        if (role.named) expect(role.words, `${f.id} ${role.role}`).toBeDefined();
      }
      for (const o of f.set) {
        if (o.kind === "book") expect(["kid", "baby", "who"], `${f.id} ${o.key}`).toContain(o.key);
        if (o.kind === "folder") expect([o.key, o.default], f.id).toEqual(["folder", null]);
        if (o.kind === "choice" || o.kind === "several") expect(new Set(o.choices?.map((c) => c.value)).size, `${f.id} ${o.key}`).toBe(o.choices!.length);
        // Without one, what it does by itself is said beside it.
        if (o.default === null) expect(o.auto === true || o.kind === "area" || o.kind === "page" || o.kind === "book" || o.kind === "folder" || o.kind === "date" || o.why?.startsWith("Empty: ") === true, `${f.id} ${o.key}`).toBe(true);
        else expect(liveOptionAccepts(o, o.default), `${f.id} ${o.key}`).toEqual(o.default);
        for (const [key, value] of Object.entries(o.when ?? {})) expect(liveOptionAccepts(option(f.id, key), value)).toBe(value);
        for (const step of o.choices?.flatMap((c) => c.steps ?? []) ?? []) expect(liveRole(f, step.role), `${f.id} ${step.key}`).toBeDefined();
      }
    }
  });

  it("gives an entity one first face at most", () => {
    const seen = new Map<string, string>();
    for (const f of LIVE_FACES) {
      for (const fit of f.fits.filter((one) => one.first)) {
        for (const domain of fit.domains!) {
          for (const kind of fit.classes ?? [fit.noClass ? "none" : fit.roles ? `with ${fit.roles.join()}` : "any"]) {
            const key = `${domain} ${kind}${fit.has === undefined ? "" : ` ${fit.has}`}`;
            expect(seen.get(key), key).toBeUndefined();
            seen.set(key, f.id);
          }
        }
      }
    }
  });

  it("has examples that read as written", () => {
    for (const f of LIVE_FACES) {
      const tile = f.example as WatchPageTile;
      const live = readLive(tile);
      expect(liveTileFace(tile, entity(String(tile.entityId), f.fits.find((fit) => fit.first)?.classes?.[0]))?.id, f.id).toBe(f.id);
      expect(["iphone", "watch"].some((d) => liveSizeFits(f, d as "iphone", tile.colSpan as number, tile.rowSpan as number)), f.id).toBe(true);
      for (const [role, ids] of Object.entries(live.with)) for (const id of ids) expect(liveRole(f, role)?.domains, `${f.id} ${role}`).toContain(id.split(".")[0]);
      for (const [key, value] of Object.entries(live.set)) expect(liveOptionAccepts(option(f.id, key), value), `${f.id} ${key}`).toEqual(value);
    }
  });

  it("makes the pages of faces there are", () => {
    for (const p of LIVE_PAGES) {
      expect(p.needs.length, p.id).toBeGreaterThan(0);
      for (const id of [...p.faces.iphone, ...p.faces.watch]) expect(liveFace(id) !== undefined || id in raw.plain, `${p.id} ${id}`).toBe(true);
    }
  });
});

describe("which face an entity has", () => {
  it.each([
    [entity("light.a"), "light"], [entity("lock.a"), "lock"], [entity("cover.a", "garage"), "garagedoor"], [entity("cover.a", "gate"), "lock"], [entity("cover.a", "blind"), "shade"], [entity("cover.a"), "lock"],
    [entity("valve.a", "water"), "valve"], [entity("switch.a", "outlet"), "plug"], [entity("binary_sensor.a", "moisture"), "opening"], [entity("sensor.a", "carbon_dioxide"), "sensor"],
    [entity("media_player.a", "tv"), "tv"], [entity("lawn_mower.a"), "vacuum"], [entity("house.leaving"), "house"], [entity("todo.a"), "todo"],
    [entity("switch.a"), "toggle"], [entity("scene.a"), "push"], [entity("button.a", "restart"), "sliderun"], [entity("cover.a", "curtain"), "curtain"],
    [entity("binary_sensor.a", "smoke"), "smokelamp"], [entity("binary_sensor.a", "gas"), "canary"], [entity("siren.a"), "beacon"], [entity("sensor.a", "weight"), "stepscale"], [entity("sensor.moon_phase", "enum"), "moonphase"],
    [entity("input_datetime.a", undefined, { has_time: true, has_date: false }), "wakeup"], [entity("input_datetime.a", undefined, { has_time: false, has_date: true }), "daysuntil"],
  ])("%o starts as %s", (own, id) => expect(liveFirstFace(own)?.id).toBe(id));

  it.each([[entity("valve.a", "gas")], [entity("media_player.a", "speaker")], [entity("sensor.a", "energy")], [entity("input_datetime.a")], [entity("live.a")]])(
    "%o starts as a button", (own) => expect(liveFirstFace(own)).toBeUndefined());

  it("makes a switch with a power meter a plug", () => {
    expect(liveFirstFace(entity("switch.a"), ["power"])?.id).toBe("plug");
    expect(liveFacesFor(entity("switch.a"), ["power"]).map((f) => f.id)).toEqual(["plug", "valve", "rocker", "toggle", "onfor", "appliance", "cabin",
      "washline", "frostglass", "brassplate", "eclipse", "knifeswitch", "litsign"]);
  });

  it("offers a TV its other faces, and its volume only when it can be set", () => {
    expect(liveFacesFor(entity("media_player.a", "tv", { supported_features: 2052 })).map((f) => f.id)).toEqual(["tv", "number", "record", "knob", "tvrockers", "inputs", "keys", "apps",
      "wirebirds", "coverframe", "fortissimo", "bigtitle", "marquee", "tubetv", "filmleader", "slimremote", "reelpick", "channelpad", "soundbar", "cinemaseats", "screenhearts", "hundreddots", "woodruler"]);
    const still = liveFacesFor(entity("media_player.a", "tv")).map((f) => f.id);
    expect(still).toEqual(expect.arrayContaining(["tv", "record", "tvrockers", "keys", "marquee"]));
    for (const id of ["knob", "number", "fortissimo", "soundbar"]) expect(still, id).not.toContain(id);
  });

  it("offers a plain number only when it is one", () => {
    expect(liveFaceFits(face("sensor"), entity("sensor.a", undefined, {}, "12.5"))).toBe(true);
    expect(liveFaceFits(face("sensor"), entity("sensor.a", undefined, { unit_of_measurement: "W" }, "unavailable"))).toBe(true);
    expect(liveFaceFits(face("sensor"), entity("sensor.a", undefined, {}, "home"))).toBe(false);
  });

  it("asks for what a thing can do, what it measures in, and what a group holds", () => {
    const fits = (fit: Partial<LiveFace["fits"][number]>, own: LiveEntity) => liveFaceFits({ ...face("light"), fits: [{ domains: [own.entity_id.split(".")[0]!], ...fit }] }, own);
    expect(fits({ lists: { hvac_modes: ["cool", "heat_cool"] } }, entity("climate.a", undefined, { hvac_modes: ["off", "cool"] }))).toBe(true);
    expect(fits({ lists: { hvac_modes: ["cool"] } }, entity("climate.a", undefined, { hvac_modes: ["off", "heat"] }))).toBe(false);
    expect(fits({ lists: { hvac_modes: ["cool"] } }, entity("climate.a"))).toBe(false);
    expect(fits({ units: ["kWh"] }, entity("sensor.a", undefined, { unit_of_measurement: "kWh" }))).toBe(true);
    expect(fits({ units: ["kWh"] }, entity("sensor.a", undefined, { unit_of_measurement: "W" }))).toBe(false);
    expect(fits({ group: true }, entity("light.a", undefined, { entity_id: ["light.b"] }))).toBe(true);
    expect(fits({ group: true }, entity("light.a"))).toBe(false);
    // An attribute counts when it is there, also with nothing in it.
    expect(fits({ attributes: ["team_abbr", "date"] }, entity("sensor.a", undefined, { team_abbr: "HAR", date: null }))).toBe(true);
    expect(fits({ attributes: ["team_abbr", "date"] }, entity("sensor.a", undefined, { date: "2026-12-16" }))).toBe(false);
  });

  it("offers one of a season only in it, by the home's own day", () => {
    const street = face("adventstreet");
    expect(street.season).toEqual([11, 20, 12, 24]);
    const at = (iso: string, zone = "UTC") => liveInSeason(street, zone, new Date(iso));
    expect([at("2026-11-19T12:00:00Z"), at("2026-11-20T00:00:00Z"), at("2026-12-24T23:59:00Z"), at("2026-12-25T00:00:00Z")]).toEqual([false, true, true, false]);
    // It is the 25th in Auckland while Denver still has the 24th.
    expect([at("2026-12-24T12:00:00Z", "Pacific/Auckland"), at("2026-12-25T05:00:00Z", "America/Denver")]).toEqual([false, true]);
    // Over New Year.
    const winter = { ...street, season: [12, 20, 1, 6] as [number, number, number, number] };
    expect(["2026-12-19", "2026-12-31", "2027-01-06", "2027-01-07"].map((day) => liveInSeason(winter, "UTC", new Date(`${day}T12:00:00Z`)))).toEqual([false, true, true, false]);
    expect(liveInSeason(face("light"), "UTC")).toBe(true);
  });

  it("asks for what a tile may be drawn as only where its id says so", () => {
    const kinds = (entityId: string) => liveTileFaces({ entityId, tileControl: "live" }).map((f) => f.id);
    expect(kinds("sensor.kitchen")).not.toEqual(expect.arrayContaining(["moonphase"]));
    expect(kinds("sensor.kitchen")).not.toContain("stepscale");
    expect(kinds("sensor.moon_phase")).toContain("moonphase");
    // A siren has no older one.
    expect(kinds("siren.hall")).toEqual(["beacon"]);
  });

  it("gives a tile with no entity every face made for that", () => {
    expect(liveFacesWithoutEntity().map((f) => f.id)).toEqual(expect.arrayContaining(["room", "scenes", "energy", "routine", "still", "map", "car", "head"]));
    expect(isLiveEntityId(`${LIVE_ID_PREFIX}1`)).toBe(true);
  });
});

describe("a tile", () => {
  it("reads roles as lists and passes over what it does not know", () => {
    const tile = { entityId: "climate.a", tileControl: "live", live: { with: { humidity: "sensor.x", lights: ["light.a", 3], none: [] }, set: { big: "huge", other: 1 } } };
    expect(readLive(tile)).toEqual({ with: { humidity: ["sensor.x"], lights: ["light.a"], none: [] }, set: { big: "huge", other: 1 } });
    expect(liveOptionValue(face("climate"), tile, "big")).toBe("now");
    expect(readLive({ live: 4 })).toEqual({ with: {}, set: {} });
  });

  it("is a button when its face is unknown, missing or not for its entity", () => {
    const tile = (entityId: string, name?: string) => ({ entityId, tileControl: "live", ...(name ? { live: { face: name } } : {}) });
    expect(liveTileFace(tile("light.a"))?.id).toBe("light");
    expect(liveTileFace(tile("live.a", "room"))?.id).toBe("room");
    expect(liveTileFace(tile("live.a"))).toBeUndefined();
    expect(liveTileFace(tile("light.a", "later"))).toBeUndefined();
    expect(liveTileFace(tile("light.a", "climate"))).toBeUndefined();
    expect(liveTileFace({ ...tile("light.a"), tileControl: "slider" })).toBeUndefined();
  });

  it("reads what an entity is by class, and by name between looks of its class", () => {
    const type = option("opening", "type");
    expect(liveChoiceFor(type, entity("binary_sensor.patio_door", "door"))).toBe("glass");
    expect(liveChoiceFor(type, entity("binary_sensor.patio", "motion"))).toBe("motion");
    expect(liveChoiceFor(type, entity("binary_sensor.front", "door"))).toBe("door");
    expect(liveChoiceFor(option("sensor", "type"), entity("sensor.freezer", "temperature"))).toBe("freezer");
    expect(liveChoiceFor(option("sensor", "type"), entity("sensor.freezer", "humidity"))).toBe("humidity");
    expect(liveChoiceFor(option("sensor", "type"), entity("sensor.a", "pressure"))).toBe("other");
    expect(liveChoiceFor(option("shade", "type"), entity("cover.a", "blind", { supported_features: 255 }))).toBe("blinds");
    expect(liveChoiceFor(option("shade", "type"), entity("cover.a", "blind", { supported_features: 15 }))).toBe("roller");
    expect(liveChoiceFor(option("appliance", "type"), entity("sensor.dishwasher_state"))).toBe("dish");
    expect(liveChoiceFor(option("lock", "type"), entity("cover.a", "gate"))).toBe("gate");
  });

  it("takes only values of the option", () => {
    expect(liveOptionAccepts(option("valve", "minutes"), 500)).toBe(120);
    expect(liveOptionAccepts(option("valve", "minutes"), "15")).toBeUndefined();
    expect(liveOptionAccepts(option("number", "marks"), ["Sit=29", "Stand", "Up=", "Sit=29", 4])).toEqual(["Sit=29"]);
    expect(liveOptionAccepts(option("still", "watch"), ["locks", "pets"])).toEqual(["locks"]);
    expect(liveMark("A=b=-2.5")).toEqual({ name: "A=b", value: -2.5 });
  });

  it("finds whole words only", () => {
    expect(liveHasWord("sensor.dishwasher_state", ["washer"])).toBe(false);
    expect(liveHasWord("Tesla Time to full", ["time to full"])).toBe(true);
  });
});

describe("a temperature that is no room's", () => {
  it("has no type of its own, until the person picks one", () => {
    const sensor = face("sensor");
    const tile = (entityId: string, set?: Record<string, string>) => ({ id: "T", entityId, tileControl: "live", ...(set ? { live: { set } } : {}) }) as never;
    const type = (id: string, set?: Record<string, string>) => liveOptionValue(sensor, tile(id, set), "type", entity(id, "temperature"));
    expect(type("sensor.bedroom_temperature")).toBe("temp");
    expect(type("sensor.fridge_temperature")).toBe("other");
    expect(type("sensor.car_inside")).toBe("other");
    expect(type("sensor.fridge_temperature", { type: "temp" })).toBe("temp");
    expect(type("sensor.freezer_temperature")).toBe("freezer");
    expect(type("sensor.pool_outdoor")).toBe("outside");
  });
});

describe("roles found by themselves", () => {
  it("takes the first place that has one, a word before a class", () => {
    const humidity = liveRole(face("climate"), "humidity")!;
    expect(liveRoleFound(humidity, { device: [entity("sensor.t", "temperature")], area: [entity("sensor.b", "humidity"), entity("sensor.a", "humidity")] })).toEqual(["sensor.a"]);
    const range = liveRole(face("car"), "range")!;
    expect(liveRoleFound(range, { device: [entity("sensor.odometer", "distance")] })).toEqual([]);
    expect(liveRoleFound(range, { device: [entity("sensor.odometer", "distance"), entity("sensor.car_range", "distance")] })).toEqual(["sensor.car_range"]);
    expect(liveRoleFound(liveRole(face("humid"), "water")!, { device: [entity("sensor.a"), entity("sensor.water_level")] })).toEqual(["sensor.water_level"]);
  });

  it("gives a fridge its own temperature before the freezer's", () => {
    const named = (id: string, friendly_name: string, kind: string) => entity(id, kind, { friendly_name });
    const role = liveRole(face("appliance"), "temperature")!;
    const cold = [named("sensor.a", "Garage Fridge Freezer Temperature", "temperature"), named("sensor.b", "Garage Fridge Temperature", "temperature")];
    expect(liveRoleFound(role, { device: cold }, named("binary_sensor.door", "Garage Fridge Door", "door"))).toEqual(["sensor.b"]);
  });

  it("never gives a pool the heater or the pump of the hot tub", () => {
    const face = liveFace("pool")!;
    const named = (entity_id: string, friendly_name: string) => ({ entity_id, state: "on", attributes: { friendly_name } });
    const pool = named("sensor.pool_water", "Pool Water");
    const tub = named("climate.hot_tub", "Hot Tub");
    const pumps = [named("switch.hot_tub_pump", "Hot Tub Pump"), named("switch.pool_pump", "Pool Pump")];
    expect(liveRoleFound(liveRole(face, "heater")!, { home: [tub] }, pool)).toEqual([]);
    expect(liveRoleFound(liveRole(face, "heater")!, { home: [tub] })).toEqual(["climate.hot_tub"]);
    expect(liveRoleFound(liveRole(face, "pump")!, { area: pumps }, pool)).toEqual(["switch.pool_pump"]);
    expect(liveRoleFound(liveRole(face, "pump")!, { area: [named("switch.pump", "Pump")] }, pool)).toEqual(["switch.pump"]);
  });

  it("never takes a vacuum's filter for the time it has left, though a person can", () => {
    const minutes = liveRole(face("vacuum"), "minutes")!;
    const filter = entity("sensor.x_filter_time_left", "duration");
    expect(liveRoleFound(minutes, { device: [filter, entity("sensor.x_sensor_time_left", "duration"), entity("sensor.x_time_left", "duration")] })).toEqual(["sensor.x_time_left"]);
    expect(liveRoleFound(minutes, { device: [filter] })).toEqual([]);
    expect(liveRoleOffers(minutes, filter)).toBe(true);
  });

  it("takes a car's door lock and its climate, not the cable's lock or the charge switch", () => {
    const lock = liveRole(face("car"), "lock")!;
    const cabin = liveRole(face("car"), "climate")!;
    const locks = [entity("lock.model_3_charge_cable_lock"), entity("lock.model_3_lock")];
    expect(liveRoleFound(lock, { device: locks })).toEqual(["lock.model_3_lock"]);
    expect(liveRoleFound(lock, { device: locks.slice(0, 1) })).toEqual([]);
    expect(liveRoleOffers(lock, locks[0]!)).toBe(true);
    const switches = [entity("switch.a_charge"), entity("switch.a_heating"), entity("switch.a_seat_heating")];
    const protection = entity("climate.a_cabin_overheat_protection");
    expect(liveRoleFound(cabin, { device: [...switches, protection, entity("climate.car")] })).toEqual(["climate.car"]);
    expect(liveRoleFound(cabin, { device: switches })).toEqual(["switch.a_heating"]);
    expect(liveRoleFound(cabin, { device: [switches[0]!, switches[2]!, protection] })).toEqual([]);
    expect(liveRoleFound(cabin, { device: [entity("switch.e_golf_climatisation"), entity("switch.a_block_heater"), entity("switch.a_defrost")] })).toEqual(["switch.e_golf_climatisation"]);
    expect(liveRoleFound(lock, { device: ["lock.a_tailgate", "lock.a_glove_box", "lock.a_sentry_mode"].map((id) => entity(id)) })).toEqual([]);
    expect(liveRoleOffers(cabin, switches[0]!)).toBe(true);
  });

  it("never warms or cools a car with the house", () => {
    expect(liveRoleFound(liveRole(face("routine"), "heat")!, { home: [entity("climate.a_car_cabin"), entity("climate.hall")] })).toEqual(["climate.hall"]);
  });

  it("fills a role with what the tile's own group holds", () => {
    const role = { ...liveRole(face("room"), "lights")!, find: ["members" as const, "area" as const] };
    const group = entity("light.group", undefined, { entity_id: ["light.b", "switch.c", "light.a"] });
    expect(liveRoleFound(role, { area: [entity("light.z")] }, group)).toEqual(["light.b", "light.a"]);
    expect(liveRoleFound({ ...role, many: false }, {}, group)).toEqual(["light.b"]);
    expect(liveRoleFound(role, { area: [entity("light.z")] }, entity("light.plain"))).toEqual(["light.z"]);
  });

  it("never finds what the person has to pick, and gives many for a role of many", () => {
    expect(liveRoleFound(liveRole(face("tv"), "speaker")!, { ask: [entity("media_player.a", "speaker")] })).toEqual([]);
    expect(liveRoleFound(liveRole(face("room"), "lights")!, { area: [entity("light.b"), entity("light.a"), entity("switch.a")] })).toEqual(["light.a", "light.b"]);
  });

  it("offers a person what has no class too", () => {
    const humidity = liveRole(face("climate"), "humidity")!;
    expect(liveRoleOffers(humidity, entity("sensor.a"))).toBe(true);
    expect(liveRoleOffers(humidity, entity("sensor.a", "temperature"))).toBe(false);
  });
});

describe("the setters", () => {
  const page = (tile: WatchPageTile): WatchPagesDocument => ({ pages: [{ id: "P", items: [{ id: "T", ...tile }] }] });
  const tile = (document: WatchPagesDocument) => (document.pages as { items: WatchPageTile[] }[])[0]!.items[0]!;

  it("keeps when a count starts again as the look changes", () => {
    const every = (from: Record<string, unknown>, to: string) => (tile(setLiveFace(page({ entityId: "live.1", tileControl: "live", live: from }), "P", "T", to)).live as { set?: Record<string, unknown> }).set?.every;
    expect(every({ face: "marblejar" }, "fill")).toBe("never");
    expect(every({ face: "fill" }, "marblejar")).toBe("day");
    expect(every({ face: "marblejar", set: { every: "week" } }, "fill")).toBe("week");
    expect(every({ face: "handtally" }, "fill")).toBeUndefined();
  });

  it("writes a face, and leaves the first one out", () => {
    const start = page({ entityId: "climate.a" });
    const first = setLiveFace(start, "P", "T", "climate");
    expect(tile(first)).toEqual({ id: "T", entityId: "climate.a", tileControl: "live" });
    const modes = setLiveFace(first, "P", "T", "climode");
    expect(tile(modes).live).toEqual({ face: "climode" });
    expect(tile(setLiveFace(modes, "P", "T", "climate"))).not.toHaveProperty("live");
    expect(setLiveFace(start, "P", "T", "light")).toBe(start);
    expect(tile(setLiveFace(page({ entityId: "switch.a" }), "P", "T", "plug", entity("switch.a"), ["power"])).live).toEqual({ face: "plug" });
    expect(tile(setLiveFace(page({ entityId: "live.1" }), "P", "T", "energy")).live).toEqual({ face: "energy" });
  });

  it("writes a role and takes it back", () => {
    const lights = liveRole(face("room"), "lights")!;
    const start = page({ entityId: "live.1", tileControl: "live", live: { face: "room", later: 1 } });
    const some = setLiveRole(start, "P", "T", lights, ["light.a", "switch.b", "light.a"]);
    expect(tile(some).live).toEqual({ face: "room", later: 1, with: { lights: ["light.a"] } });
    expect(tile(setLiveRole(some, "P", "T", lights, [])).live).toEqual({ face: "room", later: 1, with: { lights: [] } });
    expect(tile(setLiveRole(some, "P", "T", lights, null)).live).toEqual({ face: "room", later: 1 });
    expect(tile(setLiveRole(start, "P", "T", liveRole(face("room"), "tv")!, ["media_player.a"])).live).toMatchObject({ with: { tv: "media_player.a" } });
  });

  it("writes an option that is not the default, and nothing else", () => {
    const how = option("lock", "how");
    const start = page({ entityId: "lock.a", tileControl: "live" });
    const tap = setLiveOption(start, "P", "T", how, "tap");
    expect(tile(tap).live).toEqual({ set: { how: "tap" } });
    expect(tile(setLiveOption(tap, "P", "T", how, "slide"))).not.toHaveProperty("live");
    expect(setLiveOption(start, "P", "T", how, "shout")).toBe(start);
  });

  it("shows the page to open only when a tap opens one", () => {
    const room = { entityId: "live.1", tileControl: "live", live: { face: "room" } };
    expect(liveOptionShows(face("room"), room, option("room", "page"))).toBe(false);
    expect(liveOptionShows(face("room"), { ...room, live: { set: { opens: "page" } } }, option("room", "page"))).toBe(true);
  });
});

describe("the pages a home can fill", () => {
  const home = (entities: LiveHome["entities"], more: Partial<LiveHome> = {}): LiveHome => ({ entities, rooms: 0, energy: false, devices: [], ...more });
  const missing = (id: string, own: LiveHome) => livePageMissing(livePage(id)!, own);

  it("says what is missing", () => {
    for (const page of LIVE_PAGES) expect(livePageMissing(page, home([])), page.id).toEqual(page.needs.map((need) => need.words));
  });

  it("takes any one of what a page asks", () => {
    expect(missing("security", home([entity("lock.a")]))).toEqual([]);
    expect(missing("security", home([entity("binary_sensor.a", "window")]))).toEqual([]);
    expect(missing("security", home([entity("binary_sensor.a", "motion"), entity("cover.a", "shade")]))).toHaveLength(1);
    expect(missing("climate", home([entity("sensor.a", "temperature")]))).toHaveLength(1);
    expect(missing("climate", home([entity("sensor.a", "temperature"), entity("sensor.b", "temperature")]))).toEqual([]);
    expect(missing("outside", home([{ ...entity("light.a"), area_name: "Back yard" }]))).toEqual([]);
    for (const area_name of ["Backyard", "Deck", "Front Lawn", "Pool"]) expect(missing("outside", home([{ ...entity("light.a"), area_name }])), area_name).toEqual([]);
    expect(missing("outside", home([{ ...entity("light.a"), area_name: "Kitchen" }]))).toHaveLength(1);
    expect(missing("energy", home([], { energy: true }))).toEqual([]);
    expect(missing("car", home([], { devices: ["car"] }))).toEqual([]);
    expect(missing("home", home([], { rooms: 2 }))).toEqual([]);
  });
});

describe("a heading", () => {
  const all = (...pairs: [string, string, Record<string, unknown>?][]) => pairs.map(([entity_id, state, attributes]) => ({ entity_id, state, attributes: attributes ?? {} }));
  it("counts in the word of its things", () => {
    expect(headNote(all(["light.a", "on"], ["light.b", "off"]))).toBe("1 on");
    expect(headNote(all(["cover.a", "open"], ["cover.b", "opening"], ["cover.c", "closed"]))).toBe("2 open");
    expect(headNote(all(["lock.a", "unlocked"], ["lock.b", "locked"]))).toBe("1 unlocked");
    expect(headNote(all(["lock.a", "locked"]))).toBe("All locked");
    expect(headNote(all(["cover.a", "closed"], ["lock.b", "locked"]))).toBe("All closed");
    expect(headNote(all(["media_player.a", "playing"]))).toBe("1 playing");
    expect(headNote(all(["binary_sensor.a", "on", { device_class: "window" }]))).toBe("1 open");
    expect(headNote(all(["light.a", "off"], ["cover.b", "closed"]))).toBe("All off");
    expect(headNote(all(["cover.a", "unavailable"]))).toBe("");
  });
});
