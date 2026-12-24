"""Pure tests for pages of one kind of device (``library.py``, version 3).

A page is for watches or for iPhones (app repo
``docs/page_editor_plan_2026-12.md``). Here: the split of an older library,
which must leave every device's record exactly as it was; the two ids of a
page; what opens a page on each kind; the edits that stay inside one kind;
and the one-time copy to the other kind.

Loaded from its file into a stand-in package, as ``test_library.py`` does.
"""

from __future__ import annotations

import ast
import copy
import importlib.util
import json
import random
import sys
import types
from pathlib import Path

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_library_page_kinds_test_pkg"
_pkg = types.ModuleType(_PKG)
_pkg.__path__ = []
sys.modules[_PKG] = _pkg


def _load(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


_load("live_tiles")
_load("page_links")
_load("page_styles")
lib = _load("library")

WATCH = "watch-A"
WATCH_2 = "watch-B"
PHONE = "phone-1"
PHONE_2 = "phone-2"
KINDS = {WATCH: "watch", WATCH_2: "watch", PHONE: "iphone", PHONE_2: "iphone"}
HOME = "AAAAAAAA-0000-4000-8000-000000000001"
LIGHTS = "AAAAAAAA-0000-4000-8000-000000000002"
SOLO = "AAAAAAAA-0000-4000-8000-000000000003"
SYSTEM = "AAAAAAAA-0000-4000-8000-0000000000FF"
DOORS = "BBBBBBBB-0000-4000-8000-000000000001"
MENU = "MENU-1"


def _dumps(value) -> str:
    """JSON with the keys in their own order: equal only for equal bytes."""
    return json.dumps(value)


def _tile(tile_id: str, entity_id: str, col=0, row=0, cols=6, rows=4, **more) -> dict:
    return {
        "colSpan": cols, "entityId": entity_id, "gridCol": col, "gridRow": row, "id": tile_id,
        "rowSpan": rows, **more,
    }


def _page(page_id: str, *tiles: dict, **more) -> dict:
    return {"id": page_id, "items": list(tiles), "name": more.pop("name", page_id[-1]), **more}


def _apart(page: dict) -> dict:
    """The page arranged apart: on the iPhone its tiles are half as wide."""
    screens = lib.page_screens(page)
    for place in screens["iphone"].values():
        place["colSpan"] = max(1, place["colSpan"] // 2)
    return {**page, "screens": screens}


def _v2(pages: list[dict], picks: dict, **more) -> dict:
    return lib.validate_library(
        {"version": 2, "pages": {p["id"]: p for p in pages}, "picks": picks, **more}
    )


def _split(library: dict) -> lib.Split:
    before = copy.deepcopy(library)
    split = lib.split_pages(library, KINDS.get)
    assert library == before, "the split changed its input"
    return split


def _record(library: dict, owner: str) -> dict:
    return lib.materialise(library, owner, "pages")


def _slot(n: int, page_id: str, kind: str = "navigateToPage") -> dict:
    return {"id": f"S{n}", "action": {"type": kind, "pageId": page_id}, "position": "top"}


def _menu(*slots: dict) -> dict:
    return {
        "name": "Anywhere menu",
        "kind": "anywhere",
        "sections": {"quickAction": {"slots": list(slots)}, "pageSwitcher": {}},
    }


def _both() -> dict:
    """Home links to Lights. Both are on a watch and an iPhone, which share a
    menu with a slot for each and for a status page; Solo is the iPhone's."""
    v2 = _v2(
        [
            _page(HOME, _tile("T1", f"page.{LIGHTS}"), _tile("T2", f"status_page.{DOORS}", 6)),
            _apart(_page(LIGHTS, _tile("T1", "light.a"), _tile("M1", "map.home", 0, 4, 12, 6))),
            _page(SOLO, _tile("T1", f"show_page.{HOME.lower()}")),
        ],
        {
            WATCH: {"pages": [{"id": HOME}, {"id": LIGHTS, "isHidden": True}], "menus": {"anywhere": MENU}},
            PHONE: {
                "pages": [{"id": LIGHTS, "isHidden": False}, {"id": HOME}, {"id": SOLO}],
                "menus": {"anywhere": MENU},
            },
        },
        menus={MENU: _menu(_slot(1, HOME), _slot(2, LIGHTS), _slot(3, DOORS, "showStatusPage"))},
        status_pages={DOORS: {"id": DOORS, "name": "Doors", "rows": []}},
    )
    return _split(v2).library


def _invariants(library: dict) -> None:
    """What every version 3 library keeps."""
    assert set(library["pages"]) == set(library["page_info"]) == set(library["item_revisions"]["pages"])
    ids = [(i["device_kind"], i["page_id"].upper()) for i in library["page_info"].values()]
    assert len(ids) == len(set(ids)), "one page of an id in each kind"
    for item_id, page in library["pages"].items():
        info = library["page_info"][item_id]
        assert info["page_id"] == page["id"]
        assert "screens" not in page and "isHidden" not in page
        if info["device_kind"] == "watch":
            kinds = {lib._tile_kind(t) for t in page["items"] if isinstance(t, dict)}
            assert not kinds & lib.WATCH_SKIPPED_TILE_KINDS
    assert lib.validate_library(json.loads(json.dumps(library))) == library


def test_the_watch_skipped_kinds_are_const_s_phone_only_kinds() -> None:
    tree = ast.parse((_DIR / "const.py").read_text())
    for node in tree.body:
        if isinstance(node, ast.Assign) and getattr(node.targets[0], "id", None) == "PHONE_ONLY_TILE_KINDS":
            assert frozenset(ast.literal_eval(node.value.args[0])) == lib.WATCH_SKIPPED_TILE_KINDS
            return
    raise AssertionError("PHONE_ONLY_TILE_KINDS is not in const.py")


# ── the split: nothing changes on any device ─────────────────────────────


def _random_library(rng: random.Random) -> dict:
    """A version 2 library with what a home's may hold: pages with and
    without screens, tiles off on one, tiles with no id, kinds the watch
    skips, missing places, hidden picks, a system page, pages on no device."""
    entities = [
        "light.a", "map.x", "chart.y", "web.z", "text_field.t", "template.q", "designer.d",
        "page.A0", "show_page.a1", "status_page.S0", "spacer.s", "camera.c",
    ]
    pages = {}
    for n in range(rng.randint(1, 6)):
        items = []
        for t in range(rng.randint(0, 8)):
            tile: dict = {"entityId": rng.choice(entities)}
            if rng.random() > 0.1:
                tile["id"] = f"t{t}"
            for field in ("gridCol", "gridRow", "colSpan", "rowSpan"):
                if rng.random() > 0.3:
                    tile[field] = rng.choice([rng.randint(0, 12), rng.randint(1, 6), 2.0])
            items.append(tile)
        rng.shuffle(items)
        page: dict = {"id": f"A{n}", "items": items, "name": f"Page {n}"}
        if rng.random() > 0.8:
            page["mapPage"] = True
        if rng.random() > 0.4:
            screens = lib.page_screens(page)
            for places in screens.values():
                for tile_id in list(places):
                    if rng.random() < 0.2:
                        del places[tile_id]
                    elif rng.random() < 0.6:
                        places[tile_id]["row"] = rng.randint(0, 20)
            page["screens"] = screens
        pages[page["id"]] = page
    picks: dict = {}
    for owner in rng.sample(list(KINDS), rng.randint(0, 4)):
        listed: list = []
        for page_id in rng.sample(list(pages), rng.randint(0, len(pages))):
            pick: dict = {"id": page_id.lower() if rng.random() < 0.1 else page_id}
            if rng.random() < 0.4:
                pick["isHidden"] = rng.random() < 0.5
            listed.append(pick)
        if rng.random() < 0.3:
            system = {"id": "SYS", "isSystemPage": True, "items": [{"id": "x", "entityId": "map.s"}]}
            listed.insert(0, {"id": "SYS", "page": system})
        picks[owner] = {"pages": listed}
    return lib.validate_library(
        {"version": rng.choice([1, 2]), "pages": pages, "picks": picks,
         "item_revisions": {"pages": {page_id: rng.randint(1, 9) for page_id in pages}}}
    )


def _old_record(library: dict, owner: str) -> dict:
    """The record a version 2 build made: each picked page stamped for the
    owner's kind, with the pick's ``isHidden``."""
    pages = []
    for pick in library["picks"][owner]["pages"]:
        if "page" in pick:
            pages.append(copy.deepcopy(pick["page"]))
            continue
        page = lib.stamp_page(library["pages"][pick["id"]], KINDS[owner])
        if "isHidden" in pick:
            page["isHidden"] = pick["isHidden"]
        pages.append(page)
    return {"schemaVersion": 1, "pages": pages}


def test_no_record_changes_in_the_split_of_a_thousand_homes() -> None:
    rng = random.Random(20261223)
    halved = lone = 0
    for n in range(1000):
        library = _random_library(rng)
        split = _split(library)
        for owner in library["picks"]:
            assert _dumps(_record(split.library, owner)) == _dumps(_old_record(library, owner)), n
        assert lib.split_differences(library, split.library, KINDS.get) == []
        again = lib.split_pages(copy.deepcopy(library), KINDS.get)
        assert _dumps(again.library) == _dumps(split.library), "the same home, the same split"
        assert lib.split_pages(split.library, KINDS.get).library == split.library, "never twice"
        assert split.library["version"] == lib.LIBRARY_VERSION
        # No page is lost, and each half is in the kind of who picks it.
        assert {p["id"] for p in split.library["pages"].values()} == set(library["pages"])
        for item_id, owners in lib.pickers(split.library, "pages").items():
            assert {KINDS[o] for o in owners} <= {lib.device_kind_of_item(split.library, item_id)}
        _invariants(split.library)
        halved += len(split.halved)
        lone += len(library["pages"]) - len(split.halved)
    assert halved > 300 and lone > 300, "the homes are of both sorts"


def test_a_save_of_what_a_device_holds_changes_nothing_after_the_split() -> None:
    rng = random.Random(7)
    for _ in range(200):
        library = _split(_random_library(rng)).library
        for owner in library["picks"]:
            result = lib.map_back(
                library, owner, "pages", _record(library, owner), device_kind=KINDS[owner]
            )
            assert result.touched == {} and result.renamed == {}
            assert _dumps(result.library) == _dumps(library)


def test_the_check_names_a_page_the_split_got_wrong() -> None:
    v2 = _v2([_page(HOME, _tile("T1", "light.a"))], {WATCH: {"pages": [{"id": HOME}]}})
    after = _split(v2).library
    after["pages"][HOME]["items"][0]["gridRow"] = 3
    assert lib.split_differences(v2, after, KINDS.get) == [(WATCH, HOME)]
    after["picks"][WATCH]["pages"] = []
    assert lib.split_differences(v2, after, KINDS.get) == [(WATCH, "")]
    del after["picks"][WATCH]
    assert lib.split_differences(v2, after, KINDS.get) == [(WATCH, "")]


# ── the split: each row of the table ─────────────────────────────────────


def _kinds_of(library: dict, page_id: str = HOME) -> list[str]:
    return [i["device_kind"] for i in library["page_info"].values() if i["page_id"] == page_id]


@pytest.mark.parametrize(
    ("owners", "kind"), [((WATCH, WATCH_2), "watch"), ((PHONE, PHONE_2), "iphone")]
)
def test_a_page_one_kind_uses_is_that_kind_s_under_its_own_key(owners, kind) -> None:
    page = _apart(_page(HOME, _tile("T1", "light.a"), _tile("M1", "map.home", 0, 4)))
    split = _split(_v2([page], {o: {"pages": [{"id": HOME, "isHidden": True}]} for o in owners}))
    assert split.library["page_info"] == {HOME: {"device_kind": kind, "page_id": HOME}}
    assert split.library["pages"][HOME] == lib.stamp_page(page, kind)
    assert split.library["picks"][owners[0]]["pages"] == [{"id": HOME, "isHidden": True}]
    assert (split.halved, split.unpicked, split.dropped_layouts) == ([], [], [HOME])


def test_a_page_both_use_becomes_two_with_one_page_id() -> None:
    page = _apart(_page(HOME, _tile("T1", "light.a"), _tile("M1", "map.home", 0, 4)))
    v2 = _v2(
        [page, _page(SOLO)],
        {
            PHONE: {"pages": [{"id": SOLO}, {"id": HOME, "isHidden": True}]},
            WATCH: {"pages": [{"id": HOME}, {"id": SOLO}]},
        },
        item_revisions={"pages": {HOME: 6, SOLO: 2}},
    )
    split = _split(v2)
    library = split.library
    assert split.halved == [HOME, SOLO] and split.dropped_layouts == []
    phone = lib.find_page(library, "iphone", HOME.lower())
    assert lib.find_page(library, "watch", HOME) == HOME, "the watch's page keeps the key"
    assert phone == phone.upper() and phone != HOME
    assert library["pages"][phone]["id"] == library["pages"][HOME]["id"] == HOME
    assert [t["id"] for t in library["pages"][HOME]["items"]] == ["T1"]
    assert [(t["id"], t["colSpan"]) for t in library["pages"][phone]["items"]] == [("T1", 3), ("M1", 3)]
    # The iPhone's picks name its half in the same place, hidden as it was.
    assert library["picks"][PHONE]["pages"][1] == {"id": phone, "isHidden": True}
    assert library["picks"][WATCH]["pages"][0] == {"id": HOME}
    # An editor open since before the split hears of it.
    assert lib.item_revision(library, "pages", HOME) == 7
    assert lib.item_revision(library, "pages", phone) == 1


def test_the_key_of_the_iphone_s_half_never_changes() -> None:
    # A split that never reached the disk is made again with the same keys.
    assert lib._half_key("iphone", HOME) == lib._half_key("iphone", HOME.lower())
    assert lib._half_key("iphone", HOME) == "C567676F-445B-561F-9C5C-572063AB4D30"
    assert lib._half_key("watch", HOME) != lib._half_key("iphone", HOME)


def test_a_page_on_no_device_is_two_only_when_arranged_apart() -> None:
    page = _page(HOME, _tile("T1", "light.a"))
    owners = {WATCH: {"pages": []}, PHONE: {"pages": []}}
    apart = _split(_v2([_apart(page)], owners))
    assert _kinds_of(apart.library) == ["watch", "iphone"]
    assert HOME in apart.library["pages"]
    assert (apart.halved, apart.unpicked, apart.dropped_layouts) == ([HOME], [HOME], [])
    same = {**page, "screens": lib.page_screens(page)}
    for lone in (page, same):
        split = _split(_v2([lone], owners))
        assert _kinds_of(split.library) == ["watch"]
        assert (split.halved, split.unpicked) == ([], [HOME])


@pytest.mark.parametrize(
    ("page", "owners", "kind"),
    [
        (_page(HOME, _tile("H1", "home_map.x"), mapPage=True), (WATCH, PHONE), "iphone"),
        (_page(HOME, _tile("C1", "chart.x")), (WATCH, PHONE), "iphone"),
        (_page(HOME, _tile("T1", "light.a")), (PHONE, PHONE_2), "iphone"),
        (_page(HOME, _tile("T1", "light.a")), (WATCH, PHONE), "watch"),
        (_page(HOME, _tile("T1", "light.a")), (), "watch"),
    ],
)
def test_a_page_on_no_device_goes_to_the_kind_it_suits(page, owners, kind) -> None:
    split = _split(_v2([page], {owner: {"pages": []} for owner in owners}))
    assert _kinds_of(split.library) == [kind]
    assert split.library["pages"][HOME] == page


def test_an_owner_nobody_knows_is_a_watch() -> None:
    v2 = _v2([_page(HOME, _tile("C1", "chart.x"))], {"stranger": {"pages": [{"id": HOME}]}})
    assert _kinds_of(_split(v2).library) == ["watch"]


def test_the_split_leaves_the_rest_as_it_was() -> None:
    more = {
        "menus": {MENU: _menu(_slot(1, HOME))},
        "status_pages": {DOORS: {"id": DOORS, "name": "Doors", "rows": []}},
        "hashes": {WATCH: {"pages": "abc"}},
        "revisions": {WATCH: {"pages": 4}},
        "renames": {PHONE: {"pages": {"OLD": HOME}, "status_pages": {}}},
    }
    owners = {WATCH: {"pages": [{"id": HOME}]}, PHONE: {"pages": [{"id": HOME}]}}
    v2 = _v2([_page(HOME)], owners, **more)
    split = _split(v2).library
    for key in more:
        assert split[key] == v2[key], key


# ── the stored shape ─────────────────────────────────────────────────────


def test_validate_holds_pages_by_their_key() -> None:
    library = _both()
    _invariants(library)
    raw = json.loads(json.dumps(library))
    raw["split_from"] = "abc123"
    raw["pages"]["TWIN"] = _page(LIGHTS.lower())
    raw["page_info"]["TWIN"] = {"device_kind": "iphone", "page_id": LIGHTS}
    raw["pages"][HOME.lower()] = _page("OTHER")
    raw["pages"]["SYS"] = {"id": SYSTEM, "isSystemPage": True}
    raw["pages"]["LOST"] = _page("LOST-ID", _tile("T1", "map.x"), screens=None)
    raw["pages"]["DAMAGED"] = _page("D")
    raw["page_info"]["DAMAGED"] = {"device_kind": "tablet"}
    raw["page_info"]["gone"] = {"device_kind": "watch", "page_id": "gone"}
    clean = lib.validate_library(raw)
    assert clean["split_from"] == "abc123"
    assert set(clean["pages"]) == {*library["pages"], "LOST", "DAMAGED"}
    assert clean["page_info"]["LOST"] == {"device_kind": "iphone", "page_id": "LOST-ID"}, "it has a map"
    assert clean["page_info"]["DAMAGED"] == {"device_kind": "watch", "page_id": "D"}
    assert clean["picks"] == library["picks"]
    _invariants(clean)


def test_validate_leaves_an_owner_one_page_of_an_id() -> None:
    raw = json.loads(json.dumps(_both()))
    phone = lib.find_page(raw, "iphone", HOME)
    raw["picks"][WATCH]["pages"].append({"id": phone})
    assert lib.validate_library(raw)["picks"][WATCH]["pages"] == _both()["picks"][WATCH]["pages"]


def test_a_library_from_before_the_split_keeps_its_shape() -> None:
    v2 = _v2([_apart(_page(HOME, _tile("T1", "light.a")))], {})
    assert v2["version"] == 2 and v2["page_info"] == {} and "screens" in v2["pages"][HOME]


# ── what opens a page ────────────────────────────────────────────────────


def test_one_reference_opens_each_kind_s_own_page() -> None:
    library = _both()
    watch, phone = (lib.find_page(library, kind, LIGHTS) for kind in ("watch", "iphone"))
    assert watch != phone
    # The tile, the shared menu's slot and a room all still name one id.
    for owner in (WATCH, PHONE):
        assert LIGHTS in [p["id"] for p in _record(library, owner)["pages"]]
        slots = lib.materialise(library, owner, "menus")["quickAction"]["slots"]
        assert [s["action"]["pageId"] for s in slots] == [HOME, LIGHTS, DOORS]
        home = next(p for p in _record(library, owner)["pages"] if p["id"] == HOME)
        assert home["items"][0]["entityId"] == f"page.{LIGHTS}"
    assert lib.picked_ids(library, PHONE, "pages") == {HOME, LIGHTS, SOLO}
    assert lib.picked_ids(library, WATCH, "pages") == {HOME, LIGHTS}
    assert lib.find_page(library, "watch", SOLO) is None
    assert lib.picked_kind(library, PHONE) == "iphone"
    assert lib.picked_kind(library, "stranger") is None


def test_the_pages_a_page_reaches_are_of_its_own_kind() -> None:
    library = _both()
    assert lib.reach(library, [SOLO], "iphone") == ([HOME, LIGHTS, SOLO], [DOORS])
    assert lib.reach(library, [SOLO], "watch") == ([], [])
    phone_lights = library["pages"][lib.find_page(library, "iphone", LIGHTS)]
    phone_lights["items"].append(_tile("T9", f"page.{SOLO}"))
    assert lib.reach(library, [LIGHTS], "iphone") == ([HOME, LIGHTS, SOLO], [DOORS])
    assert lib.reach(library, [LIGHTS], "watch") == ([LIGHTS], [])


# ── edits stay in one kind ───────────────────────────────────────────────


@pytest.mark.parametrize(("owner", "other"), [(WATCH, PHONE), (PHONE, WATCH)])
def test_a_device_s_save_never_reaches_the_other_kind(owner, other) -> None:
    library = _both()
    sent = _record(library, owner)
    for page in sent["pages"]:
        page["name"] += ", changed"
        page["items"].append(_tile("NEW", "switch.n", 0, 9))
    result = lib.map_back(library, owner, "pages", sent, device_kind=KINDS[owner])
    assert result.touched == {} and result.renamed == {}
    assert _dumps(_record(result.library, owner)) == _dumps(sent)
    assert _record(result.library, other) == _record(library, other)
    for item_id in library["pages"]:
        moved = lib.device_kind_of_item(library, item_id) == KINDS[owner]
        assert lib.item_revision(result.library, "pages", item_id) == lib.item_revision(
            library, "pages", item_id
        ) + moved
    _invariants(result.library)


def test_a_save_reaches_the_other_devices_of_its_kind() -> None:
    library = lib.copy_picks(_both(), WATCH, WATCH_2, ["pages"]).library
    sent = _record(library, WATCH)
    sent["pages"][0]["name"] = "Casa"
    result = lib.map_back(library, WATCH, "pages", sent, device_kind="watch")
    assert result.touched == {WATCH_2: ["pages"]}


def test_a_watch_save_never_keeps_a_tile_the_watch_does_not_draw() -> None:
    library = _both()
    sent = _record(library, WATCH)
    sent["pages"][0]["items"].append(_tile("C1", "chart.power"))
    result = lib.map_back(library, WATCH, "pages", sent, device_kind="watch")
    assert result.touched == {WATCH: ["pages"]}, "its record is written again without the chart"
    _invariants(result.library)


def test_a_device_read_as_the_other_kind_never_writes() -> None:
    # A secret store that lost the iPhone's entry reads it as a watch.
    library = _both()
    with pytest.raises(lib.LibraryError) as err:
        lib.map_back(library, PHONE, "pages", _record(library, PHONE), device_kind="watch")
    assert err.value.code == "wrong_kind"


def test_a_page_goes_only_on_its_own_kind_of_device() -> None:
    library = _both()
    phone = lib.find_page(library, "iphone", LIGHTS)
    for owner, item_id in ((WATCH, phone), (WATCH, SOLO), (PHONE_2, LIGHTS)):
        with pytest.raises(lib.LibraryError) as err:
            lib.pick_page(library, owner, "pages", item_id, True, device_kind=KINDS[owner])
        assert err.value.code == "wrong_kind", (owner, item_id)
    picked = lib.pick_page(library, PHONE_2, "pages", phone, True, [DOORS], device_kind="iphone")
    assert picked.library["picks"][PHONE_2]["pages"] == [{"id": phone}]
    assert picked.touched == {PHONE_2: ["status_pages", "pages"]}
    off = lib.pick_page(picked.library, PHONE, "pages", phone, False, device_kind="iphone")
    assert off.touched == {PHONE: ["pages"]}, "the watch's page of the same id stays on it"
    with pytest.raises(lib.LibraryError) as err:
        lib.copy_picks(library, WATCH, PHONE, ["pages"])
    assert err.value.code == "wrong_kind"
    assert lib.copy_picks(library, WATCH, PHONE_2, ["menus"]).touched == {PHONE_2: ["menus"]}


def test_a_page_needs_a_kind_to_be_made() -> None:
    library = _both()
    for kind in (None, "tablet"):
        with pytest.raises(lib.LibraryError) as err:
            lib.create_item(library, "pages", _page("NEW"), device_kind=kind)
        assert err.value.code == "invalid"
    made = lib.create_item(library, "pages", _page(SOLO, _tile("M1", "map.x")), device_kind="watch")
    assert made.id == lib.find_page(made.library, "watch", SOLO) != SOLO
    assert made.library["pages"][made.id]["items"] == [], "no tile the watch does not draw"
    assert made.library["pages"][SOLO] == library["pages"][SOLO]
    with pytest.raises(lib.LibraryError) as err:
        lib.create_item(made.library, "pages", _page(SOLO.lower()), device_kind="watch")
    assert err.value.code == "invalid", "one page of an id in each kind"
    _invariants(made.library)


def test_an_old_panel_s_save_of_a_page_is_refused() -> None:
    library = _both()
    phone = lib.find_page(library, "iphone", LIGHTS)
    content = {**library["pages"][phone], "name": "Lamps"}
    with pytest.raises(lib.LibraryError) as err:
        lib.replace_item(library, "pages", phone, content)
    assert err.value.code == "invalid" and "reload the panel" in err.value.message
    change = lib.replace_item(library, "pages", phone, content, knows_kinds=True)
    assert change.touched == {PHONE: ["pages"]}
    assert lib.device_kind_of_item(change.library, phone) == "iphone"
    # The page names its page id, never the item's.
    with pytest.raises(lib.LibraryError) as err:
        lib.replace_item(library, "pages", phone, {**content, "id": phone}, knows_kinds=True)
    assert err.value.code == "invalid"
    # A status page and a menu are for both, so any panel saves them.
    doors = {"id": DOORS, "name": "Gates", "rows": []}
    assert lib.replace_item(library, "status_pages", DOORS, doors).library["status_pages"][DOORS] == doors


# ── delete one half ──────────────────────────────────────────────────────


@pytest.mark.parametrize(("kind", "owner", "other"), [("watch", WATCH, PHONE), ("iphone", PHONE, WATCH)])
def test_deleting_one_half_leaves_the_other_and_what_opens_it(kind, owner, other) -> None:
    library = _both()
    item_id = lib.find_page(library, kind, LIGHTS)
    change = lib.delete_item(library, "pages", item_id, clear_tiles=True)
    assert change.touched == {owner: ["pages"]}, "the other device hears nothing"
    assert lib.find_page(change.library, kind, LIGHTS) is None
    assert LIGHTS not in lib.picked_ids(change.library, owner, "pages")
    home = change.library["pages"][lib.find_page(change.library, kind, HOME)]
    assert [t["id"] for t in home["items"]] == ["T2"], "its own link to it went"
    # The menu they share still opens the page on the other device.
    assert change.library["menus"] == library["menus"]
    assert _record(change.library, other) == _record(library, other)
    _invariants(change.library)
    # With the last half gone, so is the slot.
    last = lib.find_page(change.library, KINDS[other], LIGHTS)
    gone = lib.delete_item(change.library, "pages", last, clear_tiles=True)
    slots = gone.library["menus"][MENU]["sections"]["quickAction"]["slots"]
    assert [s["id"] for s in slots] == ["S1", "S3"]
    assert gone.touched == {owner: ["menus"], other: ["pages", "menus"]}


def test_a_menu_only_one_kind_uses_loses_the_slot() -> None:
    library = _both()
    menus = {**library["menus"], "OWN": _menu(_slot(1, LIGHTS)), "SPARE": _menu(_slot(1, LIGHTS))}
    library = lib.validate_library({**library, "menus": menus})
    library = lib.pick_menu(library, WATCH, "anywhere", "OWN").library
    change = lib.delete_item(library, "pages", LIGHTS)
    slots = {m: menu["sections"]["quickAction"]["slots"] for m, menu in change.library["menus"].items()}
    assert slots["OWN"] == [], "the watch has no such page any more"
    assert len(slots[MENU]) == 3, "the iPhone's menu still opens its own"
    assert len(slots["SPARE"]) == 1, "a menu on no device keeps it while a page of the id is left"


def test_a_system_page_loses_the_link_only_on_the_kind_deleted_from() -> None:
    library = _both()
    for owner in (WATCH, PHONE):
        system = _page(SYSTEM, _tile("T1", f"page.{LIGHTS}"), isSystemPage=True)
        library["picks"][owner]["pages"].insert(0, {"id": SYSTEM, "page": system})
    change = lib.delete_item(library, "pages", LIGHTS, clear_tiles=True)
    left = {o: change.library["picks"][o]["pages"][0]["page"]["items"] for o in (WATCH, PHONE)}
    assert left[WATCH] == [] and len(left[PHONE]) == 1


def test_deleting_a_status_page_clears_both_kinds() -> None:
    change = lib.delete_item(_both(), "status_pages", DOORS, clear_tiles=True)
    assert change.touched == {WATCH: ["pages", "menus"], PHONE: ["pages", "menus"]}


# ── make a copy stays in the kind ────────────────────────────────────────


def test_make_a_copy_of_an_iphone_s_half() -> None:
    library = _both()
    phone = lib.find_page(library, "iphone", LIGHTS)
    forked = lib.fork_page(library, phone, [PHONE], names={PHONE: "Jesse's iPhone"})
    assert forked.library["page_info"][forked.id] == {"device_kind": "iphone", "page_id": forked.id}
    assert _record(forked.library, WATCH) == _record(library, WATCH)
    home = forked.library["pages"][lib.find_page(forked.library, "iphone", HOME)]
    assert home["items"][0]["entityId"] == f"page.{forked.id}", "the iPhone's link opens the copy"
    # The watch uses the menu too, so the iPhone gets one of its own.
    assert forked.library["menus"][MENU] == library["menus"][MENU]
    slots = lib.materialise(forked.library, PHONE, "menus")["quickAction"]["slots"]
    assert slots[1]["action"]["pageId"] == forked.id
    # The ids the devices know are page ids.
    assert lib.held_renames(forked.library, PHONE)["pages"] == {LIGHTS: forked.id}
    with pytest.raises(lib.LibraryError) as err:
        lib.fork_page(library, phone, [WATCH])
    assert err.value.code == "invalid"
    _invariants(forked.library)


# ── copy to the other kind ───────────────────────────────────────────────


def _places(page: dict) -> dict[str, tuple]:
    """Each tile's place by its entity: col, row, columns, rows."""
    return {
        t["entityId"]: tuple(lib._tile_geometry(t)[k] for k in ("col", "row", "colSpan", "rowSpan"))
        for t in page["items"]
    }


def _one(kind: str, *tiles: dict, **more) -> dict:
    return lib.create_item(
        lib.empty_library(), "pages", _page(HOME, *tiles, **more), device_kind=kind
    ).library


def test_copy_an_iphone_page_to_the_watch() -> None:
    library = _both()
    phone = lib.find_page(library, "iphone", LIGHTS)
    before = copy.deepcopy(library)
    made = lib.copy_to_kind(library, phone, "watch", "  Lights on my watch ")
    assert library == before
    page = made.library["pages"][made.id]
    assert made.page_id == page["id"] == made.id not in (LIGHTS, phone)
    assert made.library["page_info"][made.id] == {"device_kind": "watch", "page_id": made.page_id}
    assert page["name"] == "Lights on my watch"
    assert made.left_out == [{"name": "Map", "reason": "The watch cannot show this tile"}]
    assert [t["entityId"] for t in page["items"]] == ["light.a"]
    assert page["items"][0]["id"] not in ("T1", "")
    assert made.touched == {} and lib.pickers(made.library, "pages")[made.id] == []
    assert made.library["pages"][phone] == library["pages"][phone]
    _invariants(made.library)


def test_copy_a_watch_page_to_the_iphone() -> None:
    library = _both()
    # Solo is only the iPhone's, and the watch gets a page only it has.
    library = lib.create_item(library, "pages", _page("WATCH-ONLY"), device_kind="watch").library
    home = library["pages"][HOME]
    home["items"] += [
        _tile("T3", "page.WATCH-ONLY", 0, 4, customLabel=" Workout "),
        _tile("T4", f"show_page.{HOME}", 6, 4),
        _tile("T5", "template.ABC", 0, 8, templateString="{{ 1 }}"),
    ]
    made = lib.copy_to_kind(library, HOME, "iphone")
    page = made.library["pages"][made.id]
    assert page["name"] == home["name"]
    assert made.left_out == [{"name": "Workout", "reason": "The iPhone does not have the page it opens"}]
    opens = [t["entityId"] for t in page["items"]]
    assert opens[:3] == [f"page.{LIGHTS}", f"status_page.{DOORS}", f"show_page.{made.page_id}"]
    assert opens[3].startswith("template.") and opens[3] != "template.ABC"
    assert not {t["id"] for t in page["items"]} & {t["id"] for t in home["items"]}
    # From now on neither follows the other.
    picked = lib.pick_page(made.library, PHONE, "pages", made.id, True, device_kind="iphone").library
    sent = _record(picked, PHONE)
    sent["pages"][-1]["name"] = "Changed"
    after = lib.map_back(picked, PHONE, "pages", sent, device_kind="iphone")
    assert after.library["pages"][HOME] == home and after.touched == {}
    _invariants(made.library)


def test_a_copy_gives_each_tile_the_size_it_needs() -> None:
    cases = [
        ("light.tiny", {}, (1, 1), (2, 2)),
        ("light.plain", {}, (4, 2), (4, 2)),
        ("light.slider", {"tileControl": "slider"}, (6, 2), (6, 3)),
        ("light.low", {"tileControl": "slider"}, (2, 6), (3, 6)),
        ("climate.a", {"tileControl": "steps"}, (4, 2), (5, 2)),
        ("climate.b", {"tileControl": "steps"}, (3, 4), (3, 4)),
        ("climate.c", {"tileControl": "steps"}, (2, 3), (3, 4)),
        ("media_player.a", {"tileControl": "player"}, (4, 2), (6, 2)),
        ("media_player.b", {"tileControl": "player"}, (6, 3), (6, 4)),
        ("media_player.c", {"tileControl": "speaker"}, (3, 3), (3, 3)),
        ("divider.x", {}, (12, 1), (12, 1)),
        ("spacer.x", {}, (1, 1), (1, 1)),
        ("designer.x", {}, (1, 3), (1, 3)),
    ]
    for entity_id, more, size, wanted in cases:
        library = _one("iphone", _tile("T1", entity_id, 0, 0, *size, **more))
        page = lib.copy_to_kind(library, HOME, "watch", keep_page_id=True).library
        (tile,) = page["pages"][lib.find_page(page, "watch", HOME)]["items"]
        assert (tile["colSpan"], tile["rowSpan"]) == wanted, entity_id


def test_what_overlaps_goes_down_and_empty_rows_close() -> None:
    library = _one(
        "iphone",
        _tile("T1", "climate.a", 0, 2, 4, 2, tileControl="steps"),
        _tile("T2", "light.b", 4, 2, 4, 2),
        _tile("T3", "light.c", 8, 2, 4, 2),
        _tile("M1", "map.home", 0, 4, 12, 8),
        _tile("T4", "light.d", 0, 12, 12, 2),
        _tile("T5", "light.edge", 11, 20, 1, 2),
    )
    made = lib.copy_to_kind(library, HOME, "watch")
    assert _places(made.library["pages"][made.id]) == {
        "climate.a": (0, 0, 5, 2),
        "light.c": (8, 0, 4, 2),
        "light.b": (4, 2, 4, 2),
        "light.d": (0, 4, 12, 2),
        "light.edge": (10, 6, 2, 2),
    }


def test_a_copy_never_overlaps_and_never_leaves_an_empty_row() -> None:
    rng = random.Random(99)
    for _ in range(500):
        tiles = [
            _tile(f"T{n}", rng.choice(["light.a", "chart.b", "divider.c", "climate.d"]),
                  rng.randint(0, 11), rng.randint(0, 15), rng.randint(1, 12), rng.randint(1, 5),
                  **rng.choice([{}, {"tileControl": "steps"}, {"tileControl": "player"}, {"tileControl": "slider"}]))
            for n in range(rng.randint(0, 10))
        ]
        source, target = rng.choice([("watch", "iphone"), ("iphone", "watch")])
        library = _one(source, *tiles)
        made = lib.copy_to_kind(library, HOME, target)
        page = made.library["pages"][made.id]
        assert len(page["items"]) + len(made.left_out) == len(library["pages"][HOME]["items"])
        cells = [
            (t["gridCol"] + c, t["gridRow"] + r)
            for t in page["items"] for c in range(t["colSpan"]) for r in range(t["rowSpan"])
        ]
        assert len(cells) == len(set(cells)), "no two tiles share a cell"
        assert all(col < 12 for col, _row in cells)
        rows = {row for _col, row in cells}
        assert rows == set(range(len(rows))), "no empty row"
        # A copy that already fits stays where it is.
        back = lib.copy_to_kind(made.library, made.id, source, "Back")
        assert [t["gridRow"] for t in back.library["pages"][back.id]["items"]] == [
            t["gridRow"] for t in page["items"]
        ]


def test_a_copy_that_keeps_the_page_id_is_the_other_half() -> None:
    """What the older apps' starter page and "Use pages from a watch" need:
    the same ids, so the menus, the rooms and a second request find it."""
    library = _one("watch", _tile("T1", "light.a"), _tile("T2", "page.LATER", 6), _tile("T3", "template.X", 0, 4))
    made = lib.copy_to_kind(library, HOME, "iphone", keep_page_id=True)
    assert made.page_id == HOME and made.id == lib.find_page(made.library, "iphone", HOME) != HOME
    assert made.left_out == [], "the page it opens is copied next"
    assert made.library["pages"][made.id] == library["pages"][HOME]
    with pytest.raises(lib.LibraryError) as err:
        lib.copy_to_kind(made.library, HOME, "iphone", keep_page_id=True)
    assert err.value.code == "invalid", "that kind has one: find_page first"
    _invariants(made.library)


def test_copy_refusals() -> None:
    library = _both()
    for args, code in (
        (("nope", "iphone"), "not_found"),
        ((SOLO, "iphone"), "wrong_kind"),
        ((SOLO, "tablet"), "invalid"),
        ((SOLO, "watch", " "), "invalid"),
    ):
        with pytest.raises(lib.LibraryError) as err:
            lib.copy_to_kind(library, *args)
        assert err.value.code == code, args


# ── after a time back on an older build ──────────────────────────────────


def test_what_an_older_build_made_on_no_device_is_taken_in() -> None:
    library = _both()
    older = _v2(
        [
            _page(HOME, name="Renamed there"),
            _apart(_page("NEW", _tile("T1", "light.n"))),
            _page("PICKED"),
        ],
        {WATCH: {"pages": [{"id": "PICKED"}]}},
        menus={MENU: _menu(), "SPARE": _menu(_slot(1, "NEW"))},
        status_pages={"SP": {"id": "SP", "name": "New", "rows": []}},
    )
    after = lib.adopt_unpicked(library, older, KINDS.get)
    assert sorted(_kinds_of(after, "NEW")) == ["iphone", "watch"]
    assert _kinds_of(after, "PICKED") == [], "it is in the watch's record, which is folded in"
    assert after["pages"][HOME] == library["pages"][HOME]
    assert set(after["menus"]) == {MENU, "SPARE"} and after["menus"][MENU] == library["menus"][MENU]
    assert set(after["status_pages"]) == {DOORS, "SP"}
    assert after["picks"] == library["picks"]
    assert lib.changed_owners(library, after) == {}
    assert lib.adopt_unpicked(after, older, KINDS.get) == after
    _invariants(after)


def test_each_device_goes_on_the_menu_an_older_build_left_it_on() -> None:
    library = _both()
    own = {**_menu(_slot(1, LIGHTS)), "name": "Watch's own"}
    older = _v2(
        [_page(HOME)],
        {
            WATCH: {"pages": [{"id": HOME}], "menus": {"anywhere": "OWN"}},
            PHONE: {"pages": [{"id": HOME}], "menus": {"anywhere": MENU}},
            "NEW-PHONE": {"menus": {"anywhere": MENU}},
        },
        menus={MENU: _menu(_slot(1, HOME)), "OWN": own},
    )
    after = lib.follow_older_menus(library, older)
    assert {o: p.get("menus") for o, p in after["picks"].items()} == {
        WATCH: {"anywhere": "OWN"}, PHONE: {"anywhere": MENU}, "NEW-PHONE": {"anywhere": MENU},
    }
    assert after["menus"]["OWN"] == own
    assert after["menus"][MENU]["name"] == library["menus"][MENU]["name"]
    assert after["pages"] == library["pages"]
    # Back on the standard menu there, so here too, and the menu stays.
    older["picks"][PHONE].pop("menus")
    after = lib.follow_older_menus(library, older)
    assert after["picks"][PHONE]["menus"] == {} and MENU in after["menus"]
    # A device the older build never knew is left as it is.
    older["picks"].clear()
    assert lib.follow_older_menus(library, older) == library


def test_changed_owners_is_every_record_that_comes_out_another_way() -> None:
    """It looks at what a record is built from before it builds one. Held here
    against building them all, for a change of each thing one is built from."""
    library = _both()
    library["pages"]["NOBODYS"] = _page("NOBODYS")
    library["page_info"]["NOBODYS"] = {"device_kind": "watch", "page_id": "NOBODYS"}

    def held(change) -> dict[str, list[str]]:
        after = copy.deepcopy(library)
        change(after)
        found = lib.changed_owners(library, after)
        slow: dict[str, list[str]] = {}
        for owner in sorted({*library["picks"], *after["picks"]}):
            for kind in lib.LIBRARY_KINDS:
                if lib.materialise(library, owner, kind) != lib.materialise(after, owner, kind):
                    slow.setdefault(owner, []).append(kind)
        assert found == slow
        return found

    assert held(lambda after: None) == {}
    assert held(lambda after: after["pages"]["NOBODYS"].update(name="New")) == {}
    assert held(lambda after: after["pages"][HOME].update(name="New")) == {WATCH: ["pages"]}
    assert held(lambda after: after["menus"][MENU]["sections"]["quickAction"].update(slots=[])) == {
        PHONE: ["menus"], WATCH: ["menus"],
    }
    assert held(lambda after: after["picks"][PHONE]["pages"].reverse()) == {PHONE: ["pages"]}
    assert held(lambda after: after["picks"][WATCH]["pages"][0].update(isHidden=True)) == {WATCH: ["pages"]}
    assert held(lambda after: after["picks"][WATCH].pop("menus")) == {WATCH: ["menus"]}
    assert held(lambda after: after["pages"].pop(HOME)) == {WATCH: ["pages"]}
    assert held(lambda after: after["picks"].pop(PHONE)) == {PHONE: ["pages", "menus"]}
