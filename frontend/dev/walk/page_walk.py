"""Walks through the page editor as a person does, and says what went wrong.

    uv run --with playwright python3 dev/walk/page_walk.py [--shots FOLDER] [--only NAME]

It adds devices, drops, trades, pulls, tidies, dresses and undoes, on an
iPhone's page and on a watch's, at a wide window, a laptop's and a phone's. After
every step no two tiles may touch, pointing may not save anything, and in the
end undo has to give back the first page, byte for byte.
"""

from __future__ import annotations

import argparse
import sys
import time
import traceback
from pathlib import Path

from editor import Editor, now, serve
from playwright.sync_api import sync_playwright

CEILING, SOFA, SHELF, FLOOR = "light.lounge_ceiling", "light.lounge_sofa_lamp", "light.lounge_shelf", "light.lounge_floor_lamp"
CLIMATE, PLAYER, TV, FAN, WINDOW = "climate.lounge", "media_player.lounge", "switch.lounge_tv", "fan.lounge", "binary_sensor.lounge_window"
DESK, HEATER, DOOR = "light.lounge_desk", "switch.lounge_heater", "lock.lounge_balcony"


def open_add(e: Editor) -> None:
    if not e.there(".at-devs"):
        e.js("w.ed().openAddTile()")
        e.wait()


def close_add(e: Editor) -> None:
    e.js("w.ed().addTileOpen = false")
    e.wait()


def row(e: Editor, entity: str):
    name = e.js("window.__harness.hass().states[a]?.attributes.friendly_name", entity)
    e.at(".at-box input").fill(name)
    e.wait()
    found = e.page.locator(f"wa-page-editor .at-row[aria-label^='{name}']").first
    found.scroll_into_view_if_needed()
    return found


def plus(e: Editor, entity: str) -> None:
    """The plus of a row adds its first look at once; the row opens them all."""
    row(e, entity).locator(".at-mark").click()


def middle(b: dict) -> tuple[float, float]:
    return b["x"] + b["w"] / 2, b["y"] + b["h"] / 2


def adding(e: Editor) -> None:
    """Three devices, by a click, by Enter and by a drag."""
    page = e.stored()
    open_add(e)
    e.check("add list")
    with e.quiet("pointing at a device"):
        row(e, DESK).hover()
        e.wait(300)
        e.shot("add hover")
    with e.one_step("a click on a device"):
        plus(e, DESK)
        e.wait()
        if DESK not in e.entities() and e.there(".pe-stage-toast button"):
            e.say("full" in e.toast(), f"adding said {e.toast()!r}")
            e.at(".pe-stage-toast button").click()
            e.wait()
    e.say(DESK in e.entities(), "the desk lamp is not on the page")
    e.check("added by a click")
    e.at(".at-box input").fill("")
    e.at(".at-box input").click()
    e.page.keyboard.type("heater")
    e.wait()
    with e.one_step("Enter in the search"):
        e.key("Enter")
        e.wait()
    e.say(HEATER in e.entities(), "the heater is not on the page")
    e.check("added by Enter")
    b = row(e, DOOR).bounding_box()
    t = e.box(TV)
    phone = e.js("w.ed().stacked")
    # A finger scrolls the list on a phone, so nothing is dragged from it.
    with e.one_step("a device dragged in"):
        plus(e, DOOR) if phone else e.drag((b["x"] + 60, b["y"] + b["height"] / 2), (t["x"] + t["w"] / 2, t["y"] + 2), shot="drag in")
    e.say(DOOR in e.entities(), "the door is not on the page")
    e.check("dragged in")
    with e.one_step("a second click takes it out"):
        plus(e, DOOR)
        e.wait()
    e.say(DOOR not in e.entities(), "the door is still on the page")
    close_add(e)
    e.check("three devices")
    e.undo_all()
    e.say(e.stored() == page, "undo of the adds is not the first page")


def picking(e: Editor) -> None:
    """A device by one of its looks, then the tile in another one."""
    page = e.stored()
    open_add(e)
    with e.quiet("opening a device's looks"):
        row(e, DESK).click()
        e.wait(500)
        e.shot("looks")
    cards = e.page.locator("wa-page-editor .at-looks .tl-card")
    keys = [cards.nth(i).get_attribute("data-look") for i in range(cards.count())]
    e.say(keys[0] == "light" and keys[-2:] == ["plain:button", "plain:slider"], f"the looks are {keys}")
    wide = e.js("[...w.r().querySelectorAll('.at-looks')].some((el) => el.scrollWidth > el.clientWidth + 1)")
    e.say(not wide, "the looks scroll sideways")
    look = "wa-page-editor .at-looks .tl-card[data-look='lamp']"
    with e.one_step("a click on a look"):
        e.page.locator(look).click()
        e.wait()
        if DESK not in e.entities() and e.there(".pe-stage-toast button"):
            e.at(".pe-stage-toast button").click()
            e.wait()
    face = "w.page().items.find((t) => t.entityId === a)?.live?.face"
    e.say(e.js(face, DESK) == "lamp", f"the desk lamp is a {e.js(face, DESK)}")
    e.check("added by its look")
    with e.one_step("a second click on the look"):
        e.page.locator(look).click()
        e.wait()
    e.say(DESK not in e.entities(), "the desk lamp is still on the page")
    # The keys: down to the device, Enter opens it, Enter again adds the first look.
    e.at(".at-box input").click()
    e.key("Escape")
    e.wait()
    e.say(not e.there(".at-looks"), "Escape did not shut the looks")
    e.key("ArrowDown")
    e.key("Enter")
    e.wait(500)
    e.say(e.there(".at-looks .tl-card.hl"), "Enter did not go to the first look")
    with e.one_step("Enter on a look"):
        e.key("Enter")
        e.wait()
    e.say(DESK in e.entities(), "Enter on a look added nothing")
    close_add(e)
    e.pick(SOFA)
    e.wait(400)
    # Some looks show at first; the rest are behind All looks.
    if not e.there(".lv-looks .tl-card[data-look=lightlevels]"):
        e.at(".lv-looks button:has-text('All looks')").click()
        e.wait()
    levels = e.at(".lv-looks .tl-card[data-look=lightlevels]")
    levels.scroll_into_view_if_needed()
    e.shot("works as")
    with e.one_step("another look for a tile"):
        levels.click()
        e.wait(500)
        if e.js(face, SOFA) != "lightlevels" and e.there(".pe-stage-toast button"):
            e.at(".pe-stage-toast button").click()
            e.wait()
    e.say(e.js(face, SOFA) == "lightlevels", f"the sofa lamp is a {e.js(face, SOFA)}. {e.toast()}")
    e.check("another look")
    e.undo_all()
    e.say(e.stored() == page, "undo of the looks is not the first page")


def twice(e: Editor) -> None:
    """A device the page has, added again, taken out again and duplicated."""
    page = e.stored()
    ids = lambda: [t["id"] for t in e.js("w.tiles()") if t["entity"] == SOFA]  # noqa: E731
    first = ids()
    open_add(e)
    with e.quiet("pointing at a device on the page"):
        row(e, SOFA).hover()
        e.wait(300)
        e.shot("on this page")
    e.say("On this page" in row(e, SOFA).inner_text(), "the row does not say it is on the page")
    with e.one_step("a second tile of a device"):
        plus(e, SOFA)
        e.wait()
        if ids() == first and e.there(".pe-stage-toast button"):
            e.at(".pe-stage-toast button").click()
            e.wait()
    e.say(len(ids()) == 2, "the device is not there twice")
    e.say(row(e, SOFA).get_attribute("aria-selected") == "true", "the row added is not checked")
    e.check("there twice")
    e.at(".at-box input").fill("")
    e.wait()
    e.shot("the list with one twice")
    plus(e, SOFA)
    e.wait()
    e.say(ids() == first, "a second click did not take out just the new tile")
    e.check("taken out", shot=False)
    close_add(e)

    def alone(tile: str) -> None:
        # On a phone the settings of the tile picked before lie over the page.
        e.js("w.ed().selectTile(undefined)")
        e.wait()
        e.pick(tile)

    alone(SOFA)
    e.at(".pe-screen").focus()
    with e.one_step("Cmd+D on a device"):
        e.key("Meta+d")
        e.wait()
        if ids() == first and e.there(".pe-stage-toast button"):
            e.at(".pe-stage-toast button").click()
            e.wait()
    e.say(len(ids()) == 2, f"Cmd+D made no copy: {e.toast()}")
    copy = next(i for i in ids() if i not in first)
    alone(copy)
    e.say(e.js("w.ed().pickedIds()") == [copy], "a click on the copy picks another tile")
    e.check("the copy picked")
    e.js("w.ed().selectTile(undefined)")
    e.wait()
    e.carry(copy, *middle(e.box(PLAYER)), shot="the copy held")
    e.check("the copy moved")
    alone(copy)
    open_sheet(e)
    dup = e.at(".pe-strip-dup")
    e.say(dup.is_enabled(), "Duplicate is off for a device")
    dup.scroll_into_view_if_needed()
    e.shot("duplicate in the tile's settings")
    e.saved_up()
    e.say(e.js("w.saved()")["page"].count(SOFA) >= 2, "the copy is not saved")
    e.undo_all()
    e.say(e.stored() == page, "undo of the second tile is not the first page")


def moving(e: Editor) -> None:
    page = e.stored()
    was_a, was_t = e.place(SOFA), e.place(TV)
    e.carry(SOFA, *middle(e.box(TV)), shot="held over a tile")
    e.say(e.place(TV) != was_t and e.place(SOFA)[:2] != was_a[:2], "they did not trade")
    e.say("Keep sizes" in e.toast() or e.place(SOFA)[2:] == was_a[2:], f"no Keep sizes, only {e.toast()!r}")
    e.check("traded")
    if e.there(".pe-stage-toast button"):
        with e.one_step("Keep sizes"):
            e.at(".pe-stage-toast button").click()
            e.wait(450)
        e.say(e.place(SOFA)[2:] == was_a[2:], f"the size was {was_a[2:]} and is {e.place(SOFA)[2:]}")
        e.check("kept sizes")
    e.undo_all()
    with e.one_step("a drop on a tile"):
        e.carry(SOFA, *middle(e.box(TV)))
    e.undo_all()
    # Between two rows.
    p, c = e.box(PLAYER), e.box(FAN)
    with e.one_step("a drop between two rows"):
        e.carry(FAN, p["x"] + p["w"] / 2, p["y"] - 1, shot="held between rows")
    e.say(e.place(FAN)[2] == 12, f"no row of its own: {e.place(FAN)}")
    e.check("a row of its own")
    e.undo_all()
    # Beside a tile.
    p = e.box(CLIMATE)
    e.carry(WINDOW, p["x"] + p["w"] - 6, p["y"] + p["h"] / 2, shot="held beside")
    e.check("beside")
    e.undo_all()
    # Off the page, and Escape.
    was = e.stored()
    b = e.box(FAN)
    e.carry(FAN, 6, 300, shot="held off the page")
    e.say(e.stored() == was, "a drop off the page changed it")
    e.drag(middle(b), middle(e.box(CEILING)), up=False)
    e.key("Escape")
    e.page.mouse.up()
    e.wait()
    e.say(e.stored() == was, "Escape did not stop the drag")
    e.check("escaped")
    # Option keeps the sizes.
    e.carry(SOFA, *middle(e.box(TV)), option=True, shot="held with Option")
    e.check("with Option")
    e.undo_all()
    e.say(e.stored() == page, "undo of the moves is not the first page")


def pulling(e: Editor) -> None:
    page = e.stored()
    for entity, handle, cols, rows in ((CEILING, "right", 2, 0), (SOFA, "left", -1, 0), (SHELF, "left", -2, 0), (PLAYER, "bottom", 0, 2), (PLAYER, "top", 0, -1), (CLIMATE, "bottom", 0, 1), (SOFA, "bottomRight", 2, 2), (CEILING, "bottom", 0, -2), (TV, "right", 8, 0), (TV, "bottom", 0, 20)):
        what = f"pull {handle} of {entity.split('_')[-1].split('.')[-1]}"
        e.pull(entity, handle, cols, rows, shot=what)
        e.check(what, shot=False)
    e.shot("after all pulls")
    e.undo_all()
    e.say(e.stored() == page, "undo of the pulls is not the first page")
    held_at_the_foot(e)
    e.undo_all()


def held_at_the_foot(e: Editor) -> None:
    """The last tile's bottom edge, pulled to the foot of the stage and held
    there, stops: the page grows with it and must not run away. The page is
    made longer than the stage first, so it scrolls."""
    last = max(e.entities(), key=lambda t: sum(e.place(t)[1::2]))
    for _ in range(3):
        e.pull(last, "bottom", 0, 6)
    e.pick(last)
    e.at(".pe-handle.bottom").scroll_into_view_if_needed()
    b, t, f = e.at(".pe-handle.bottom").bounding_box(), e.box(last), e.at(".pe-frame").bounding_box()
    x, y, cell, was = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2, t["h"] / e.place(last)[3], e.place(last)[3]
    foot = min(f["y"] + f["height"], e.page.viewport_size["height"]) - 8
    # What of the page is still below the stage: the pull scrolls that first.
    below = e.js("""(() => { const d = w.ed().renderRoot.querySelector('.pe-frame > .pe-device'); let b = d.parentElement;
      while (b.scrollHeight <= b.clientHeight + 1 && b.parentElement) b = b.parentElement;
      return Math.max(0, b.scrollHeight - b.clientHeight - b.scrollTop); })()""")
    e.page.mouse.move(x, y)
    e.page.mouse.down()
    e.page.mouse.move(x, max(foot, y + 40), steps=10)
    # The size it would get, as the stage draws the page.
    tall = lambda: e.js("(id => w.ed().gesture.shown.result.places[id.toUpperCase()].rowSpan)(w.ed().gesture.tileId)")
    e.wait(1500)
    first = tall()
    e.wait(800)
    asked = was + (max(foot, y + 40) - y + below) / cell
    e.say(tall() == first, f"a tile held at the foot still grows: {first}, then {tall()} rows")
    e.say(first <= asked + 8, f"a tile held at the foot is {first} rows, asked for {asked:.0f}")
    e.shot("held at the foot")
    e.page.mouse.up()
    e.wait(450)
    e.say(e.place(last)[3] == first, f"let go at {first} rows, got {e.place(last)[3]}")


def several(e: Editor) -> None:
    page = e.stored()
    e.pick(CEILING)
    e.pick(SHELF, add="run")
    e.say(e.js("w.ed().pickedIds().length") == 3, "Shift did not pick three")
    e.check("three picked")
    e.carry(SOFA, *middle(e.box(PLAYER)), shot="three held")
    e.check("three moved")
    e.key("ArrowDown", "ArrowUp")
    e.check("three by keys", shot=False)
    settings_up(e)
    for name in ("Height more", "Height less", "Width less"):
        b = e.at(f".pe-size button[aria-label='{name}']")
        if b.count() and b.is_enabled():
            b.click()
            e.wait()
            e.check(f"three {name}", shot=False)
    e.undo_all()
    e.say(e.stored() == page, "undo of three is not the first page")


def page_bar(e: Editor) -> None:
    page = e.stored()
    for label in ("Scrolls", "One screen", "Scrolls"):
        e.at(".pb-seg button", 0 if label == "One screen" else 1).click()
        e.wait(450)
        e.check(label)
    e.pull(TV, "bottom", 0, 3)
    e.check("tall in a page that scrolls", shot=False)
    e.at(".pb-tidy").click()
    e.wait(450)
    e.check("tidy")
    e.at(".pb-seg button", 0).click()
    e.wait(450)
    e.check("one screen again")
    e.at(".pb-btn[data-tray=look]").click()
    e.wait()
    e.check("look tray")
    for look in ("cards", "big", "calm", "standard"):
        with e.quiet(f"pointing at {look}"):
            e.at(f".pb-look[data-look={look}]").hover()
            e.wait(300)
            e.shot(f"try {look}")
        e.at(f".pb-look[data-look={look}]").click()
        e.wait(400)
        e.check(f"look {look}")
    for control in ("slider", "button"):
        if not e.there(f".pb-works [data-control={control}]"):
            continue
        e.at(f".pb-works [data-control={control}]").click()
        e.wait(400)
        e.check(f"lights as {control}s")
    e.at(".pb-btn[data-tray=look]").click()
    e.page.mouse.move(4, 4)
    e.undo_all()
    e.say(e.stored() == page, "undo of the page bar is not the first page")


def looks(e: Editor) -> None:
    page = e.stored()
    for entity in (CEILING, TV, CLIMATE, PLAYER):
        e.pick(entity)
        keys = e.js("[...w.r().querySelectorAll('.lk-look')].map((b) => b.dataset.look)")
        e.say(len(keys) >= 3, f"{entity} has only {keys}")
        for key in keys:
            with e.quiet(f"pointing at {key}", 1500 if key == keys[-1] else 60):
                e.at(f".lk-look[data-look='{key}']").hover()
                e.wait(60)
            e.at(f".lk-look[data-look='{key}']").click()
            e.wait(120)
            e.check(f"{entity} {key}", shot=False)
        e.shot(f"looks of {entity.split('.')[0]}")
        e.page.mouse.move(4, 4)
        e.undo_all()
    e.say(e.stored() == page, "undo of the looks is not the first page")


def parts(e: Editor) -> None:
    page = e.stored()
    e.pick(CEILING)

    def part(p: str) -> tuple[float, float]:
        b = e.at(f".lk-part[data-p={p}]").bounding_box()
        assert b is not None, p
        return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

    e.at(".lk-part[data-p=icon]").scroll_into_view_if_needed()
    f = e.at(".lk-face").bounding_box()
    with e.one_step("a part moved"):
        e.drag(part("icon"), (f["x"] + 14, f["y"] + 14), shot="part held")
    e.check("icon at the left")
    with e.one_step("a part stacked"):
        x, y = part("state")
        e.drag(part("name"), (x, y - 12), shot="part over another")
    e.check("name over the value")
    with e.one_step("a part put exactly there"):
        e.drag(part("state"), (f["x"] + f["width"] * .7, f["y"] + f["height"] * .45), option=True)
    e.check("value put freely")
    with e.one_step("a part hidden"):
        e.drag(part("icon"), (f["x"] - 60, f["y"] - 40), shot="part held off the tile")
    e.say(e.there(".lk-gone[data-p=icon]"), "the icon does not wait beside the tile")
    e.check("icon hidden")
    with e.one_step("a part put back"):
        e.at(".lk-gone[data-p=icon]").click()
        e.wait()
    e.check("icon back")
    e.drag(part("state"), part("state"), steps=1)
    slider = e.at(".lk-size input[type=range]")
    slider.focus()
    e.key(*["ArrowRight"] * 5)
    e.check("bigger value")
    e.at(".lk-btn[aria-label=Bold]").click() if e.there(".lk-btn[aria-label=Bold]") else None
    e.wait()
    e.check("bold")
    e.undo_all()
    e.say(e.stored() == page, "undo of the parts is not the first page")


def slider_edge(e: Editor) -> None:
    """The bright edge of a slider's fill never runs through its words."""
    e.at(".pb-btn[data-tray=look]").click()
    e.wait()
    e.at(".pb-works [data-control=slider]").click()
    e.wait(400)
    e.at(".pb-btn[data-tray=look]").click()
    e.page.mouse.move(4, 4)
    lights = [t["entity"] for t in e.js("w.tiles()") if t["entity"].startswith("light.")]
    for n, first in enumerate((10, 40, 70)):
        for i, light in enumerate(lights):
            e.js("(() => { const s = window.__harness.hass().states; s[a[0]] = { ...s[a[0]], state: 'on', attributes: { ...s[a[0]].attributes, brightness: Math.round(a[1] * 2.55) } }; })()", [light, first + i * 6])
        e.wait(900)
        e.shot(f"levels from {first}")
        for tile in e.js("""[...w.r().querySelectorAll('.pe-screen [data-ol-level]')].map((t) => {
          const words = [...t.querySelectorAll('.ol-flow, .ol-name, .ol-state, .ol-glyph')].map((x) => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); }).filter((r) => r.width > 0);
          const bad = [...t.querySelectorAll('.ol-slider-edge')].map((x) => x.getBoundingClientRect()).filter((l) => words.some((r) => l.top < r.bottom && l.bottom > r.top && l.left < r.right && l.right > r.left));
          return [t.textContent.replace(/\\s+/g, ' ').trim(), bad.length]; })"""):
            e.say(tile[1] == 0, f"the edge runs through {tile[0]!r}")


def levels(e: Editor) -> None:
    page = e.stored()
    e.pick(CEILING)
    e.at(".lk-look[data-look=corners]").click()
    e.wait()
    e.pick(SOFA)
    e.at("[data-level=kind]").click()
    e.wait()
    e.check("all lights")
    with e.quiet("pointing at a look for all lights"):
        e.at(".lk-look[data-look=left]").hover()
        e.wait(300)
        e.shot("try for all lights")
    e.at(".lk-look[data-look=text]").click()
    e.wait()
    e.check("a look for all lights")
    keep = e.page.locator("wa-page-editor button", has_text="Keep it")
    if e.say(keep.count() > 0, "no Keep it for the tile that had its own"):
        keep.first.click()
        e.wait()
        e.check("kept its own")
    e.at("[data-level=page]").click()
    e.wait()
    e.check("whole page")
    e.at("[data-level=tile]").click()
    e.undo_all()
    e.say(e.stored() == page, "undo of the levels is not the first page")


def saving(e: Editor) -> None:
    first = e.js("w.saved()")
    e.pick(CEILING)
    e.carry(CEILING, *middle(e.box(SHELF)))
    e.saved_up()
    e.say(e.js("w.saved().revision") > first["revision"], "the change was not saved")
    e.check("saved by itself")
    # Offline and back.
    e.page.evaluate("[...document.querySelectorAll('#strip button')].find((b) => /offline/i.test(b.textContent)).click()")
    e.carry(TV, *middle(e.box(FAN)))
    e.wait(1800)
    e.check("offline")
    said = e.js("(w.ed().barHost ?? w.r()).querySelector('.pe-bar-right').textContent.replace(/\\s+/g, ' ')")
    e.say("no connection" in said.lower(), f"offline says {said!r}")
    e.page.evaluate("[...document.querySelectorAll('#strip button')].find((b) => /online/i.test(b.textContent)).click()")
    e.wait(2500)
    e.saved_up()
    e.check("online again")
    # Put the page back.
    now_page = e.stored()
    e.js("(w.ed().saveMenuOpen = true)")
    e.wait()
    e.shot("save menu")
    back = e.page.locator("wa-page-editor button", has_text="Put the page back")
    if e.say(back.count() > 0, "no Put the page back"):
        back.first.click()
        e.wait()
        e.saved_up()
        e.check("put back")
        e.say(e.js("JSON.stringify(JSON.parse(w.saved().page).items.map((t) => [t.id, t.gridCol, t.gridRow]))") == e.js("JSON.stringify(JSON.parse(a).items.map((t) => [t.id, t.gridCol, t.gridRow]))", first["page"]), "the page is not as it was")
        e.js("w.ed().undo()")
        e.wait(200)
        e.say(e.stored() == now_page, "undo of Put the page back is not the page before it")
        e.saved_up()


def clashing(e: Editor) -> None:
    """Somebody else colors and moves tiles while this editor does too."""
    e.saved_up()
    item, pid = e.js("w.ed().libraryItem.id"), e.js("w.ed().currentPage().items.find((t) => t.entityId === a).id", CEILING)
    tv = e.js("w.ed().currentPage().items.find((t) => t.entityId === a).id", TV)
    revision = e.js("w.saved().revision")
    color = e.js("w.ed().currentPage().items.find((t) => t.entityId === a).color ?? null", CEILING)
    send = lambda tiles: e.page.evaluate("(m) => window.__harness.send(m)", {"type": "wrist_assistant/library/page/edit", "item_id": item, "edit_id": f"E{now()}", "base_revision": revision, "tiles": tiles})  # noqa: E731
    e.pick(CEILING)
    e.js("""(() => { const e = w.ed(), p = e.currentPage(), doc = e.draft.document; e.edit({ ...doc, pages: doc.pages.map((x) => x.id !== p.id ? x : { ...x, items: x.items.map((t) => t.id === a ? { ...t, color: "#3D8BFD" } : t) }) }); })()""", pid)
    send([{"id": pid, "set": {"color": "#D94F70"}, "was": {"color": color}}, {"id": tv, "set": {"customLabel": "Telly"}, "was": {"customLabel": "TV"}}])
    e.wait(2500)
    e.saved_up()
    e.check("two people")
    use = e.page.locator("wa-page-editor button", has_text="Use theirs")
    if e.say(use.count() > 0, "no Use theirs"):
        use.first.click()
        e.wait()
        e.saved_up()
        got = e.js("w.ed().currentPage().items.find((t) => t.id === a).color", pid)
        e.say(got == "#D94F70", f"Use theirs left {got}")
        e.check("used theirs")


def keyboard(e: Editor) -> None:
    page = e.stored()
    e.pick(SOFA)
    e.at(".pe-screen").focus()
    for k in ("ArrowRight", "ArrowDown", "ArrowUp", "ArrowLeft", "Shift+ArrowRight", "Shift+ArrowDown", "Shift+ArrowUp", "Shift+ArrowLeft", "Tab", "Shift+Tab"):
        e.key(k)
        e.check(f"key {k}", shot=False)
    n = len(e.entities())
    e.key("Delete")
    e.wait(400)
    e.say(len(e.entities()) == n - 1, "Delete took nothing")
    e.check("deleted")
    e.key("Meta+z")
    e.wait(400)
    e.say(len(e.entities()) == n, "Cmd+Z did not bring the tile back")
    e.key("Meta+a")
    e.wait()
    e.say(e.js("w.ed().pickedIds().length") == n, "Cmd+A did not pick all")
    e.check("all picked")
    e.key("Escape", "Escape")
    e.check("let go", shot=False)
    e.undo_all()
    e.say(e.stored() == page, "undo of the keys is not the first page")


def copying(e: Editor) -> None:
    """A tile, then the page, to the other kind of device."""
    kind = e.js("w.ed().libraryItem && window.__harness.pages().find((p) => p.itemId === w.ed().libraryItem.id).deviceKind")
    other = "watch" if kind == "iphone" else "iphone"
    was = e.stored()
    e.pick(CEILING)
    open_sheet(e)
    e.at(".pe-go-btn").click()
    e.at(".pe-strip-to").click()
    e.wait(500)
    e.shot("where the tile goes")
    e.at(".ck-to:enabled").click()
    e.wait(900)
    e.shot("tile copied")
    e.say(e.there(".ck-done"), "the tile was not copied")
    e.at(".ck-done ~ .new-foot button").click()
    e.say(e.stored() == was, "copying a tile changed its page")
    e.js("w.ed().copyPageOver()")
    e.wait(500)
    e.shot("copy the page")
    e.at(".ck-make").click()
    e.wait(900)
    e.shot("page copied")
    e.say(e.stored() == was, "copying the page changed it")
    e.at(".ck-open").click()
    e.wait(900)
    e.say(e.js("window.__harness.pages().find((p) => p.itemId === w.ed().libraryItem.id).deviceKind") == other, f"the copy is not for {other}")
    e.check("the copy")


def old_features(e: Editor) -> None:
    """Everything the editor did before opens from where it is now."""
    page = e.stored()

    def see(what: str, selector: str) -> None:
        e.wait(450)
        e.say(e.there(selector), f"{what} did not open")
        e.check(what)

    for tray in ("theme", "more"):
        e.at(f".pb-btn[data-tray={tray}]").click()
        see(f"{tray} tray", f".pb-tray[data-tray={tray}]")
        if tray == "more":
            for section, choice, there in (("background", "Image", "[data-section=background] :is(.ps-upload, input[type=file], button)"), ("title", "Pill", "[data-section=title]")):
                e.page.locator(f"wa-page-editor .pb-tray [data-section={section}] .seg button", has_text=choice).first.click()
                see(f"page {choice}", there)
        e.at(f".pb-btn[data-tray={tray}]").click()
    e.pick(CEILING)
    open_sheet(e)
    for n, what in enumerate(("Quick menu", "Hold and slide")):
        e.at("button.ts-does-edit", n).click()
        see(what, ".ts-does-x")
        e.at("button.ts-does-edit", n).click()
    e.page.locator("wa-page-editor .ts-tab-shows button, wa-page-editor .ts-does-card button", has_text="When").first.click()
    see("Show when", ".ts-does-card input")
    e.page.locator("wa-page-editor .ts-part[data-p=icon] button", has_text="Photo").first.click()
    see("a photo for the icon", ".ts-part[data-p=icon]")
    e.js("w.r().querySelector('.tb-more, .pe-more')?.click() ?? (w.ed().topMenuOpen = true)")
    e.wait()
    e.shot("menu")
    e.js("w.ed().topMenuOpen = false")
    e.undo_all()
    e.say(e.stored() == page, "undo is not the first page")


def special_tiles(e: Editor) -> None:
    """Template, chart, map, camera, web and text tiles, one after another."""
    for t in e.js("w.tiles()"):
        e.js("w.ed().selectTile(a)", t["id"])
        e.wait(250)
        kind = t["entity"].split(".")[0]
        e.say(e.js("w.r().querySelectorAll('.ff.open').length") >= 2, f"{kind} has no settings")
        e.say(not e.there(".ff-jump"), f"{kind} has chips to jump with")
        names = e.js("[...w.r().querySelectorAll('.column.inspector input[aria-label=Name]')].filter((n) => n.offsetWidth > 0).length")
        e.say(names <= 1, f"{kind} has its name {names} times")
        e.check(kind)
        if kind == "template":
            e.page.locator("wa-page-editor button", has_text="Open large").first.click()
            e.wait(500)
            e.check("template large")
            e.key("Escape")
            e.wait()
            e.say(e.js("w.ed().selectedTileId") == t["id"], "Escape in the large template let go of the tile")


def auto_page(e: Editor) -> None:
    e.check("auto page")
    for n in range(e.page.locator("wa-page-editor .sm-rule-chip, wa-page-editor .sm-chips button").count()):
        e.page.locator("wa-page-editor .sm-rule-chip, wa-page-editor .sm-chips button").nth(n).click()
        e.wait(300)
        e.check(f"rule {n + 1}", shot=n == 0)
        if e.js("w.r().querySelector('dialog[open]') !== null"):
            e.key("Escape")


def new_page(e: Editor) -> None:
    """New page for Both makes two pages, each arranged for its own screen."""
    p = e.page
    e.wait(900)
    e.shot("pages")
    p.locator("button", has_text="New page").first.click()
    p.locator("[data-for=both]").click()
    p.locator("[data-start=room]").click()
    p.locator("input.new-name").fill("Den")
    p.locator(".np-area select").select_option(label="Living Room")
    e.wait(400)
    e.shot("new page for both")
    p.locator("button[type=submit]", has_text="Make both").click()
    # The harness answers as slowly as a home does, so wait for the sheet to go.
    began = time.monotonic()
    p.locator("form.lib-new-form").wait_for(state="detached", timeout=10000)
    e.say(time.monotonic() - began < 6, "making both pages takes over six seconds")
    e.wait(300)
    made = p.evaluate("window.__harness.pages().filter((x) => x.page.name === 'Den').map((x) => [x.deviceKind, x.pageId, x.page.items.length])")
    e.say(sorted(m[0] for m in made) == ["iphone", "watch"], f"Both made {made}")
    e.say(len({m[1] for m in made}) == 2, "the two pages share an id")
    for line in e.errors:
        e.say(False, line)
    e.errors.clear()
    e.shot("made")


def new_page_rows(e: Editor) -> None:
    """Room and Music list each device with its symbol, its name and its kind."""
    p = e.page
    e.wait(900)
    p.locator("button", has_text="New page").first.click()
    p.locator("[data-start=room]").click()
    p.locator(".np-area select").select_option(label="Living Room")
    e.wait(400)
    p.locator(".np-check").first.scroll_into_view_if_needed()
    e.shot("room rows")
    rows = p.locator(".np-check")
    e.say(rows.count() > 3, "the room lists nothing")
    e.say("Light" in " ".join(rows.all_inner_texts()), "no row says it is a light")
    box = rows.first.locator("input")
    was = box.is_checked()
    rows.first.click()
    e.say(box.is_checked() != was, "a click on a row does not tick it")
    p.keyboard.press("Space")
    e.say(box.is_checked() == was, "Space does not tick a row")
    e.shot("a row by the keys")
    p.locator("[data-start=music]").click()
    e.wait(900)
    p.locator(".np-check").first.scroll_into_view_if_needed()
    e.say("Media player" in p.locator(".np-check").first.inner_text(), "a speaker does not say its kind")
    e.shot("music rows")
    for line in e.errors:
        e.say(False, line)


def versions(e: Editor) -> None:
    """Earlier versions: one large, used, and taken back with Undo."""
    p = e.page
    was = e.stored()
    # A change that has not gone yet is sent first, and is what Undo gives back.
    e.pick(SOFA)
    e.key("Delete")
    now_there = e.stored()
    e.say(now_there != was, "Delete took nothing off")
    e.at(".tb-more").click()
    e.at(".pe-menu-versions").click()
    e.shot("versions loading")
    e.at(".pv-card[data-version]").wait_for()
    e.wait(700)
    e.shot("versions")
    cards = p.locator("wa-page-editor .pv-card[data-version]")
    e.say(cards.count() >= 3, f"{cards.count()} versions")
    words = " | ".join(cards.all_inner_texts())
    for part in ("Before today", "Before yesterday", "Changed on Alex's iPhone", "Changed in Home Assistant"):
        e.say(part in words, f"no card says {part}: {words}")
    height = p.locator("wa-page-editor .lib-versions").bounding_box()["height"]
    p.locator("wa-page-editor .pv-card", has_text="Alex").click()
    e.wait()
    e.say(p.locator("wa-page-editor .lib-versions").bounding_box()["height"] == height, "the dialog changes its height")
    e.say(e.js("w.ed().shadowRoot.activeElement?.className ?? ''").find("pv-use") >= 0, "Use this version has no focus")
    e.shot("one version")
    p.keyboard.press("Escape")
    e.wait()
    e.say(e.there(".pv-card[data-version]"), "Escape on one version closes the dialog")
    p.locator("wa-page-editor .pv-card", has_text="Alex").click()
    e.at(".pv-use").click()
    e.wait(900)
    back = e.stored()
    e.say(back != now_there, "the page is as it was")
    e.say(not e.there(".lib-versions"), "the dialog is still open")
    e.say("back to how it was" in p.locator("#toast").inner_text(), "no toast")
    e.say(e.js("w.ed().draft.undoDepth") == 0, "the page that came back has undo steps of the one before")
    e.say(e.js("w.ed().stageToast") is None, "the removal still offers its Undo")
    e.shot("back")
    p.locator("#toast button").click()
    e.wait(900)
    e.say(e.stored() == now_there, "Undo did not bring the page back")
    e.saved_up()
    e.say(e.stored() == now_there, "the page changed after Undo")
    for line in e.errors:
        e.say(False, line)


def versions_board(e: Editor) -> None:
    """The same from a card's menu in the Pages tab."""
    p = e.page
    e.wait(900)
    card = p.locator("wa-all-pages .ap-card", has_text="Lounge").first
    card.scroll_into_view_if_needed()
    card.locator("button[aria-haspopup=menu]").first.click()
    p.get_by_text("Earlier versions…").first.click()
    p.locator(".pv-card[data-version]").first.wait_for()
    e.wait(900)
    e.shot("versions from a card")
    p.locator(".pv-card[data-version]").last.click()
    p.locator(".pv-use").click()
    e.wait(900)
    e.say("back to how it was" in p.locator("#toast").inner_text(), "no toast")
    for line in e.errors:
        e.say(False, line)


def add_all(e: Editor) -> None:
    """A room's Add all, a search's and a kind's: one step each, shown before."""
    p = e.page
    open_add(e)
    wide = not e.js("w.ed().stacked")
    e.shot("add all of the page's room")
    name = p.locator("wa-page-editor .at-room", has=p.locator(".at-all")).last.locator(".at-room-h b").inner_text()
    room = p.locator("wa-page-editor .at-room", has=p.locator(".at-room-h b", has_text=name)).last
    button = room.locator(".at-all")
    button.scroll_into_view_if_needed()
    e.wait()
    e.shot("add all")
    count = len(e.entities())
    if wide:
        with e.quiet("pointing at Add all"):
            button.hover()
            e.wait(600)
            scrolls = not e.js("w.ed().moves.movePage(w.page()).one")
            e.say(not scrolls or p.locator("wa-page-editor .pe-tile.maybe").count() > 1, "pointing at Add all shows nothing")
            e.shot("add all hover")
    with e.one_step("Add all in a room"):
        button.click()
        e.wait(500)
        # A page of one screen has no room for a whole room of live tiles.
        if len(e.entities()) == count and e.there(".pe-stage-toast button"):
            e.at(".pe-stage-toast button").click()
            e.wait(500)
    e.check("a room added")
    added = len(e.entities()) - count
    e.say(added > 1, f"Add all added {added}")
    e.say(f"{added} tiles added" in e.at(".at-count").inner_text(), "the bar does not count them")
    e.say(room.locator(".at-all").count() == 0, "Add all is still there with nothing left to add")
    e.at(".at-undo").click()
    e.wait()
    e.say(len(e.entities()) == count, "Undo did not take them all off")
    e.at(".at-filter").select_option(index=0)
    e.at(".at-box input").fill("a")
    e.wait(500)
    whole = e.at(".at-all")
    e.shot("add all of a search")
    e.say(int(whole.inner_text().split()[-1]) > 24, f"the search says {whole.inner_text()}")
    was = e.stored()
    whole.click()
    e.wait()
    e.say(e.stored() == was, "more than 24 were added without asking")
    e.say("tiles?" in e.at(".at-ask").inner_text(), "no question")
    e.shot("add all asks")
    e.at(".at-all.quiet").click()
    e.wait()
    e.say(not e.there(".at-ask"), "Cancel leaves the question")
    # By the keys: up from the first device to Add all, Enter asks, Enter adds.
    e.at(".at-box input").focus()
    e.key("ArrowDown", "ArrowUp", "Enter")
    e.say(e.there(".at-ask"), "Enter on Add all does not ask")
    began = now()
    e.key("Enter")
    e.wait(100)
    print(f"      many added in {now() - began:.1f} s")
    e.shot("many added")
    for line in e.errors:
        e.say(False, line)


def gone(e: Editor) -> None:
    """Devices Home Assistant does not have any more: tag, line and card."""
    p = e.page
    e.say(not e.there(".pe-gone-line") and not e.there(".pe-gone-tag"), "something is said to be gone")
    e.js("window.__harness.forget(...a)", [SHELF, TV])
    e.wait(600)
    e.shot("two gone")
    e.say("2 tiles are not in Home Assistant" in e.at(".pe-gone-line").inner_text(), "the line does not count them")
    e.say(p.locator("wa-page-editor .pe-gone-tag").count() == 2, "not two tags")
    e.at(".pe-gone-line").click()
    e.wait()
    first = e.js("w.ed().selectedTileId")
    e.say(e.there(".pe-gone-card"), "no card in the settings")
    e.shot("the first")
    e.at(".pe-gone-line").click()
    e.wait()
    e.say(e.js("w.ed().selectedTileId") != first, "the line does not go on to the next")
    e.at(".pe-gone-line").click()
    e.wait()
    with e.one_step("Pick another"):
        e.at(".pe-gone-pick").click()
        e.wait(600)
        e.say(e.there(".ts-entity-pick .ent-box.open"), "Pick another opens no list")
        p.keyboard.type("desk lamp")
        e.wait()
        e.shot("pick another")
        p.keyboard.press("Enter")
        e.wait()
    e.say(DESK in e.entities() and SHELF not in e.entities(), "the tile shows no other device")
    e.say("1 tile is not in Home Assistant" in e.at(".pe-gone-line").inner_text(), "the line still counts two")
    e.at(".pe-gone-line").click()
    e.wait()
    with e.one_step("Remove"):
        e.at(".pe-gone-del").click()
        e.wait()
    e.say(not e.there(".pe-gone-line") and not e.there(".pe-gone-card"), "it still says something is gone")
    for line in e.errors:
        e.say(False, line)


def to_page(e: Editor) -> None:
    """Tiles to another page of the same kind: a move and a copy, and back."""
    p = e.page
    here = e.js("w.ed().libraryItem.id")
    other = """window.__harness.pages().find((q) => q.itemId === a)"""
    was = e.stored()
    e.pick(CEILING)
    e.pick(SOFA, add=True)
    open_sheet(e)
    e.at(".pe-go-btn").scroll_into_view_if_needed()
    e.at(".pe-go-btn").click()
    e.wait()
    e.shot("the menu of two")
    e.at(".pe-go-move").click()
    e.wait(400)
    e.shot("which page")
    row = e.at(".lib-to-page .ck-to:enabled")
    to = row.get_attribute("data-to")
    e.say(to != here, "the page itself is in the list")
    before = e.js(other, to)
    row.click()
    e.at(".pe-stage-toast").wait_for()
    e.wait()
    e.shot("moved")
    after = e.js(other, to)
    e.say(len(after["page"]["items"]) == len(before["page"]["items"]) + 2, "two tiles did not go there")
    e.say(SOFA not in e.entities() and CEILING not in e.entities(), "they are still here")
    e.say("Moved to" in e.toast(), f"it says {e.toast()}")
    e.at(".pe-stage-toast button", 1).click()
    e.wait(900)
    e.say(e.stored() == was, "Undo did not bring them back")
    e.say(e.js(other, to)["page"] == before["page"], "Undo did not leave the other page as it was")
    e.js("w.ed().redo()")
    e.wait(900)
    e.say(SOFA not in e.entities() and len(e.js(other, to)["page"]["items"]) == len(after["page"]["items"]), "Redo did not move them again")
    e.js("w.ed().undo()")
    e.wait(900)
    e.say(e.stored() == was and e.js(other, to)["page"] == before["page"], "the second undo did not bring them back")
    e.js("w.ed().sheetFull = false")
    e.js("w.ed().selectTile(w.ed().readingIds(w.ed().currentPage())[0])")
    e.wait()
    open_sheet(e)
    e.at(".pe-go-btn").click()
    e.wait()
    e.shot("the menu of one")
    p.keyboard.press("ArrowDown")
    e.wait(100)
    p.keyboard.press("Enter")
    e.wait(400)
    e.at(f".lib-to-page .ck-to[data-to='{to}']").click()
    e.at(".pe-stage-toast").wait_for()
    e.wait()
    e.shot("copied")
    e.say(e.stored() == was, "a copy changed this page")
    e.at(".pe-stage-toast button").click()
    e.wait(900)
    e.say(e.js("w.ed().libraryItem.id") == to, "Go to page does not open it")
    e.say(e.entities()[-1] == CLIMATE, "the copy is not at the bottom")
    e.check("the other page")
    for line in e.errors:
        e.say(False, line)


def settings_up(e: Editor) -> None:
    """On a phone a drag leaves the settings as a bar at the foot, with Edit."""
    if e.there(".pe-sheet-edit"):
        e.at(".pe-sheet-edit").click()
        e.wait(450)


def open_sheet(e: Editor) -> None:
    """On a phone the tile's settings are a sheet: pull it all the way up."""
    if e.js("w.ed().stacked"):
        e.js("w.ed().sheetFull = true")
        e.wait(450)


WALKS = [adding, picking, twice, moving, pulling, several, page_bar, looks, parts, slider_edge, levels, keyboard, saving, clashing, copying, old_features, special_tiles, auto_page, new_page, new_page_rows, versions, versions_board, add_all, gone, to_page]
# The walks that open another page than Lounge, or the Pages tab.
OPENS = {"special_tiles": {"iphone": "page=iPhone extras", "watch": "page=Special tiles"}, "auto_page": {"watch": "page=Openings"}, "new_page": {"iphone": "board"}, "new_page_rows": {"iphone": "board"}, "versions_board": {"iphone": "board"}}
SEES = {"new_page": "wa-all-pages button", "new_page_rows": "wa-all-pages button", "versions_board": "wa-all-pages button", "auto_page": "wa-page-editor .pe-canvas"}


def main() -> int:
    ask = argparse.ArgumentParser(description=__doc__)
    ask.add_argument("--shots", type=Path)
    ask.add_argument("--only", action="append")
    ask.add_argument("--kind", action="append")
    ask.add_argument("--width", type=int, action="append")
    ask.add_argument("--light", action="store_true")
    ask.add_argument("--built", action="store_true", help="the harness is built already, so several walks can run side by side")
    args = ask.parse_args()
    sys.stdout.reconfigure(line_buffering=True)
    if args.shots is not None:
        args.shots.mkdir(parents=True, exist_ok=True)
    base = serve(build=not args.built)
    wrong = 0
    with sync_playwright() as playwright:
        for kind in args.kind or ["iphone", "watch"]:
            for width in args.width or [1440]:
                for walk in WALKS:
                    if args.only and walk.__name__ not in args.only:
                        continue
                    query = OPENS.get(walk.__name__, {kind: f"kind={kind}&page=Lounge"}).get(kind)
                    if query is None:
                        continue
                    began = now()
                    e = Editor(playwright, base, query, until=SEES.get(walk.__name__, "wa-page-editor .pe-screen"), width=width, height=844 if width < 600 else 900, dark=not args.light, shots=args.shots, name=f"{kind}-{width}-{walk.__name__}")
                    try:
                        walk(e)
                    except Exception as error:  # noqa: BLE001 the walk goes on with the next one
                        line = [f.lineno for f in traceback.extract_tb(error.__traceback__) if f.filename == __file__][-1]
                        e.say(False, f"stopped at line {line}: {str(error)[:300]}")
                    print(f"{'ok   ' if not e.failed else 'WRONG'} {e.name} {now() - began:.0f} s")
                    wrong += len(e.failed)
                    e.close()
    print(f"RESULT: {wrong} wrong" if wrong else "RESULT: all well")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
