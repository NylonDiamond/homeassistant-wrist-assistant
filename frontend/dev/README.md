# Page editor harness

`<wa-page-editor>` on a page of its own, without Home Assistant. A fake `hass`
answers the watch config WebSocket commands from an in-memory store that
follows `watch_config_ws.py` and `watch_config_store.py`: compare-and-swap
saves, the page and tile shape guard, history of five, restore, the live
subscribe events, and the same error codes and messages. Behind them is the
home's library (`harness-library.ts`): every page once, for a watch or for an
iPhone, as `library.py` keeps it.

## Run it

From `frontend/`:

    node dev/build-harness.mjs            # once, into dev/dist/
    node dev/build-harness.mjs --watch    # rebuild on every change
    python3 -m http.server 8765 --directory dev

Then open http://localhost:8765/pages-harness.html. With `--watch`, reload the
page after a rebuild.

The editor opens one page of the library:

- `?page=Living room` by name, item id or page id, the first page without it.
- `?kind=iphone` (or `watch`) for the page of that kind.
- `?two` for a second editor on the same page beside the first, in a frame of
  its own as another person's browser: a save in one reaches the other as a
  live event. The log marks its commands `[second editor]`.

- `?livehome` for a home with everything a live tile shows (`live-home.ts`):
  every look a device has in Add tile and Works as, and the ready-made pages
  in New page.
- `?board` for the Pages tab, on the same library: New page, and a click on a
  page opens it in the editor.

- `?panel=/all-pages` for the whole panel on the same library, at that path
  (`/devices`, `/devices/<owner>`). Its commands are answered in
  `harness-panel.ts`; the code `PAD234` pairs an iPad.
- `?ipad` with any of them for a home that has an iPad with pages of its own.

## The Home map

http://localhost:8765/map-harness.html is the map editor alone, on a made-up
home of ten furnished rooms (`map-home.ts`) with lights that are on and off:

- `?kinds` for one room with every piece of the furniture catalog in it.
- `?style=oak` (`light`, `dark`) for the home in that style, `?dark` for the
  panel's dark skin, `?off` for every light off.
- `?quality=high` or `low` for the 3D view's quality.

`shot-map.mjs` opens the same page in a headless Chromium of its own, to click
through it, take pictures and time a frame (`openMap`, `TIME`).

The build never touches the panel's bundle or `build.mjs`. `dev/dist/` is
ignored by git.

## Live tiles

`live-tiles.html` shows the still of every live tile, for the iPhone and the
watch, over a made-up home (`live-home.ts`): `?face=light,shade` for some of
them, `?device=watch`, `?sample` for a home that has nothing for them, `?zoom=2`.

    node dev/shot-live.mjs light --out light.png

makes a PNG of it with headless Chromium (`all`, `--device watch`, `--sample`,
`--zoom 2`), and names every word a tile cuts. It needs no package, only a
Chromium on the Mac.

It builds into a folder of its own, so several may run at once. In a whole style
(`all` for every one, or some of them: `paper,neon`):

    node dev/shot-live.mjs --dress paper light,lock,camera
    node dev/shot-live.mjs --dress paper --kinds
    node dev/shot-live.mjs --dress paper --page

`--kinds` draws the nine kinds of plain facts at five sizes, with `--state rest`,
`half`, `gone` or `long` for a thing at rest, half way, out of reach, or with
long names. `--page`
draws one whole page on both devices, with `--light` for an iPhone in light mode.
`--sizes 12x9,3x2` draws other sizes, in cells.

    node dev/live-ways.mjs ../../wrist-assistant-app

says which faces the app draws in another way in a whole style than the panel
does, and prints the lists `live/dress/pictures.ts` should have.

## Ready pages

    node dev/shot-pages.mjs --out FOLDER
    node dev/shot-pages.mjs storm dinner --device both --out FOLDER

draws the ready pages as an iPhone (402 wide), a watch or an iPad (`--device
ipad`) shows them, over the full demo home of the page tests: one PNG for each
page and one sheet with all of them, or only the sheet with `--sheet`. The pages come from `tests/fixtures/live_pages/`, so
write those again first when a page changed.

## Walk through it

    uv run --with playwright python3 dev/walk/page_walk.py --width 1440 --width 900 --width 390

does what a person does, in headless Chromium: adds, drops, trades, pulls,
tidies, dresses, copies, goes offline, meets another person's change and undoes
it all. It says what went wrong. `--shots FOLDER` keeps pictures of every step,
`--only moving` runs one walk, `--light` the light skin. Playwright and its
Chromium come from outside `package.json`.

## What is in it

- Three watches: Alex's (46 mm, three iPhone uploads, behavior settings whose
  room quick jump points at Home and Living room), Sam's (42 mm, a panel save
  still waiting for the iPhone) and an Ultra (49 mm, no record). The pages
  come from `test/fixtures-pages/*.json`; every entity they name has a
  made-up state.
- Two iPhones whose app has phone pages, offered beside the watches: Alex's
  holds the iPhone only tiles page (`07-phone-tiles`), drawn in the iPhone
  look, and a Living room with the page id of the watch's Living room, as a
  page both had before the library kept one per kind; Sam's has no record.
- The library commands, with the keys and refusals of the contract (app repo
  `docs/page_editor_plan_2026-12.md`, sections 3 and 4): `library/summary`,
  `item`, `item/save` (refused without `knows_kinds`), `item/create`, `pick`
  (`wrong_kind`), `delete`, `fork_page`, `copy_to_kind`, `page/edit` (with
  its `clashes`, `gone` and `kept`), and `looks`, `looks/save {name,
  arrange}`, `looks/delete {look_id}`. A write files a new `pages` record for
  every device that has the page, with its live event. A page's `styles` and
  a tile's `own` are kept in the library and left out of a device's record,
  which here holds each tile's own values. Status pages and menus are not in
  this library.
- Page, in the strip: every page of the library with its kind, the second
  editor, and what somebody else does to the open page ("Elsewhere"), each
  sent as one `library/page/edit`: a new name, a tile's color, a tile moved,
  a tile removed.
- The iPhone, Library and delivery buttons act on the first device that has
  the open page, and change that page where they can:
  - iPhone: rename, move a tile, reorder pages, style a page (a pattern as
    its one decoration, a title, and borders, a pattern, an effect and state
    bars on its first tiles, for the State, Border, Background and Page
    sections, keys in sorted order as the phone writes them),
    delete a page, add a page.
    Each is a device upload: a new revision signed by the watch, delivered at
    once, and a live event. "Add a page" on the Ultra uploads its first copy.
  - Library: the phone's catalog of HTTP actions and status pages (part
    3e). Alex's and Sam's watches start with the bytes the app's tests
    write (`test/fixtures-catalog/catalog.json`): an unnamed action, one
    that needs setup, one with a reply value, a system status page. Its
    `macros` list, which an older phone still sends, is not read: macros
    were removed, and a page's macro tile shows as removed. Sam's pages
    hold library tiles whose ids the catalog does not list, for "Not on
    the iPhone". The Catalog switch removes the record
    (a live event at revision 0, as with an app older than the kind) and
    publishes it again; "iPhone: add an HTTP action" publishes it with one
    more action, a new revision and a live event. The store refuses a panel
    save or restore of `catalog`, as Home Assistant does. Open
    `pages-harness.html?nocatalog` to start with none.
  - iPhone picks up the save, iPhone cannot read it: delivery and rejection,
    which the element learns on its next check or reload, as in Home
    Assistant (no live event).
  - Next save fails: one `unavailable` refusal for the next save or restore.
  - Go offline: every command and subscribe rejects with the connection-lost
    result `home-assistant-js-websocket` uses (`{type, success: false,
    error: {code: 3, message}}`, so `code` is not at the top), and live events
    are lost.
    "Go online" fires the connection's `ready` event, as Home Assistant's
    socket library does after a reconnect.
  - Admin: off refuses every admin command with `unauthorized`.
  - States tick (on by default): a fresh `hass` object every 500 ms, as
    Home Assistant hands the panel one on every state change. Fields being
    typed in must survive it.
  - Light or Dark, Narrow (390 px and the `narrow` attribute), width.
- Every reply waits about 150 ms. An unknown message type is refused with
  `unknown_command`, warned in the console and marked red in the log.
- `hass` carries Home Assistant's registries as the frontend does
  (`entities`, `devices`, `areas`, in `harness-home.ts`), consistent with the
  states: rooms, a Living Room TV whose `media_player.` and `remote.` share a
  device, sensors of several device classes, calendars and cameras. The
  entity picker reads the areas from them.
- Alex's last upload ends with a "Special tiles" page (part 3f): a remote
  and a TV media player standing in for one, a climate tile, two cameras, a
  group of four (one camera with no snapshot, one unavailable), a vacuum, a
  mower, two people, an alarm panel, a calendar and a weather tile. Their
  settings have what they read: the remote's and the vacuum's devices in
  the entity registry (the remote's "Use <player>" suggestion, the vacuum's
  discovery with two selects, two switches and a battery sensor), two
  scripts for quick actions, a receiver for the volume player, a second
  calendar, and `cameraRefreshOnOpenDebounce: "30s"` in Alex's behavior
  document for the Camera task's "Default (On/30s)". The element's picture
  loader is a stand-in: a stand-in snapshot's size comes from its data URL
  after 250 ms, so Detect camera ratio works with no network, and a camera
  with no snapshot does not load.
  The page also ends with two app tiles (part 3f batch 2): a template tile
  holding the Home Status preset, which a stand-in `render_values` renders
  (each `states.<domain> | selectattr('state','eq','<x>') | list | count`
  counted in the harness's states, any other expression "42", an unclosed
  `{{` the syntax error), and a music hub whose kitchen speaker plays with
  album art. `config_entries/get` lists a Music Assistant entry and
  `cloud/status` says logged in and connected.
- Page photos (part 4d batch 6, `harness-photos.ts`): the
  `page_images/list`, `get`, `upload` and `delete` commands with the store's
  checks and refusal codes. The 15 built-in photos are drawn here as small
  JPEGs (the phone's assets are not served), and the library starts with one
  photo. Alex's first page shows the Aurora photo, his second the library
  photo at 60% with some blur; Sam's first page names a photo the store does
  not have, for "Photo missing". A photo is in use while any watch's stored
  pages name it.
- Alex's devices run app 3.3.0 (`?app=3.0.1` for another version), Sam's an
  old one, so both ways a tile is drawn can be seen.
- Two pages to look at, on Alex's iPhone and on his watch
  (`harness-show.ts`): `?page=Lounge`, a room as people have one, and
  `?page=Everything`, forty tiles. The Lounge has a lamp, a heater and a
  door that are not on its page yet.
- The panel's own symbols, from the files the build copies beside the
  harness, and the panel's own color tokens, which the build reads from
  `src/panel.ts`. `?standins` draws plain marks for a few dozen names, which
  arrive 600 ms after the page loads as the panel's symbol file does.
  `?noicons` is an element with no provider.
- `pages-harness.html?many=3000` adds that many more entities (lights,
  switches, sensors and the rest, some of kinds the watch has no tile for),
  to try the Add tile list on a large home.

## The Rooms editor

`pages-harness.html?rooms` mounts `<wa-rooms-editor>` on the same store.
Alex's behavior record has a room sensor (`sensor.alex_room`, now
`living_room`), a page for the living room, a fallback page and one point
control target. `config/area_registry/list` answers the home's areas (the
living room with the alias Lounge), and `history/history_during_period`
gives Alex's sensor a day of rooms. The Ultra has no behavior record, for the
"no settings yet" state.

## The panel harness

`panel-harness.html` mounts the whole panel the same way, with a
complication open in the editor: one watch, a few complications taken from
`test/fixtures/*.json`, a state for every entity they name, canned replies
for the commands the panel sends on its way in. It is for looking at the
panel's own styles (the form rules it shares with the page editor among
them), not for saves. `#open=rules` opens the fixture of that name, `#dark`
the dark skin. Symbols draw as placeholders: the symbol file is not served.

## From the console

    __harness.record()                       // shown watch, pages
    __harness.record("harness-watch-alex", "behavior")
    __harness.log                            // every command, reply, error, event
    __harness.pages()                        // the library: item id, page id, kind, revision, devices
    __harness.open(itemId)                   // open another page
    __harness.send({type: "wrist_assistant/library/looks"})  // a command from elsewhere
    __harness.reset()                        // reseed, clear the log, fresh element
    __harness.delay(1500)                    // slow every reply (150 ms by default)
    __harness.ticks()                        // fresh hass objects handed over so far
