"""Pure tests for the pages of an iPad (``library.py``, app repo
``docs/ipad_plan_2026-12.md``).

An iPad is an iPhone that may also hold pages of 36 columns. Here: that each
page of its record keeps its own kind, that a page id is one page in the
family of iPhone and iPad pages, that ``columns`` is written from the kind and
heals what an older build made of it, that nobody else ever gets such a page,
and that a home without one is exactly as before.
"""

from __future__ import annotations

import json

import pytest
from test_library_page_kinds import (
    DOORS,
    HOME,
    LIGHTS,
    MENU,
    PHONE,
    PHONE_2,
    SOLO,
    WATCH,
    _both,
    _dumps,
    _load,
    _menu,
    _page,
    _record,
    _slot,
    _tile,
    lib,
)

pads = _load("pad_pages")
_load("starter_page")

PAD = "ipad-1"
WALL = "CCCCCCCC-0000-4000-8000-000000000001"
NEW = "CCCCCCCC-0000-4000-8000-000000000002"


def _wall(**more) -> dict:
    """A page of an iPad: a wide tile, a column beside it that opens Lights,
    and a tile in the last columns."""
    return _page(
        WALL,
        _tile("W1", "climate.a", 0, 0, 24, 12), _tile("W2", f"page.{LIGHTS}", 24, 0, 12, 6),
        _tile("W3", "light.b", 30, 6, 6, 6), **more,
    )


def _made(library: dict, page: dict, kind: str = "ipad") -> dict:
    return lib.create_item(library, "pages", page, device_kind=kind).library


def _on(library: dict, owner: str, item: str, kind: str) -> dict:
    return lib.pick_page(library, owner, "pages", item, True, device_kind=kind).library


@pytest.fixture
def home() -> dict:
    """The home of ``_both`` with an iPad that has its iPhone's Lights and
    Solo with a page of its own between them, and the shared menu."""
    library = _made(_both(), _wall())
    for item in (lib.find_page(library, "iphone", LIGHTS), WALL, SOLO):
        library = _on(library, PAD, item, "ipad")
    return lib.pick_menu(library, PAD, "anywhere", MENU).library


def _kinds(library: dict, owner: str) -> list[str]:
    return [lib.device_kind_of_item(library, pick["id"]) for pick in library["picks"][owner]["pages"]]


# ── nothing changes without one ──────────────────────────────────────────


def test_a_home_without_an_ipad_page_reads_and_saves_as_it_did() -> None:
    library = _both()
    again = lib.validate_library(json.loads(_dumps(library)))
    assert _dumps(again) == _dumps(library)
    assert "columns" not in _dumps(library)
    # The iPhone turns out to be an iPad on a day like any other.
    record = _record(library, PHONE)
    saved = lib.map_back(library, PHONE, "pages", record, device_kind="ipad")
    assert saved.library == library and saved.touched == {}


# ── columns ──────────────────────────────────────────────────────────────


def test_columns_come_from_the_kind() -> None:
    library = _made(_both(), _wall(columns=12))
    assert library["pages"][WALL]["columns"] == 36
    phone = _made(_both(), _page(NEW, _tile("T1", "light.a"), columns=24), "iphone")
    assert "columns" not in phone["pages"][NEW]


def test_a_save_never_changes_the_columns(home) -> None:
    held = home["pages"][WALL]
    without = {k: v for k, v in held.items() if k != "columns"}
    for page in (held, without, {**held, "columns": 24}):
        change = lib.replace_item(
            home, "pages", WALL, page, knows_kinds=True, knows_styles=True, knows_ipad=True
        )
        assert change.library["pages"][WALL]["columns"] == 36
        assert change.touched == {}


def test_an_older_panel_saves_no_ipad_page(home) -> None:
    with pytest.raises(lib.LibraryError) as err:
        lib.replace_item(
            home, "pages", WALL, home["pages"][WALL], knows_kinds=True, knows_styles=True
        )
    assert err.value.code == "invalid" and "reload the panel" in err.value.message


def test_a_tile_over_the_edge_comes_inside() -> None:
    tiles = [_tile("T1", "light.a", 30, 0, 12, 4), _tile("T2", "light.b", 40, 4, 50, 4), _tile("T3", "light.c", 35, 8, 1)]
    held = _made(_both(), _page(WALL, *tiles))["pages"][WALL]["items"]
    assert [(t["gridCol"], t["colSpan"]) for t in held] == [(24, 12), (0, 36), (35, 1)]


@pytest.mark.parametrize("info", ["watch", "iphone", None, "gone"])
def test_the_page_says_it_is_an_ipads_whatever_an_older_build_wrote(home, info) -> None:
    raw = json.loads(_dumps(home))
    if info == "gone":
        del raw["page_info"][WALL]
    else:
        raw["page_info"][WALL]["device_kind"] = info
    healed = lib.validate_library(raw)
    assert _dumps(healed) == _dumps(home)


def test_a_page_of_the_same_id_costs_no_page(home) -> None:
    """An older build let two pages have one id. The iPad's gets a new one."""
    raw = json.loads(_dumps(home))
    raw["pages"][WALL]["id"] = raw["page_info"][WALL]["page_id"] = SOLO
    healed = lib.validate_library(raw)
    assert len(healed["pages"]) == len(home["pages"])
    assert lib.page_id_of_item(healed, SOLO) == SOLO
    assert lib.page_id_of_item(healed, WALL) not in (SOLO, WALL)
    assert _kinds(healed, PAD) == ["iphone", "ipad", "iphone"]


def test_of_two_ipad_pages_with_one_id_the_one_in_use_keeps_it(home) -> None:
    """The older build looks for an iPad's page among the iPhone's, so a save
    there makes a second one of that id. The first is on no device any more."""
    raw = json.loads(_dumps(home))
    raw["pages"]["second"] = {**raw["pages"][WALL], "name": "Newer"}
    raw["page_info"][WALL]["device_kind"] = "watch"
    raw["page_info"]["second"] = {"device_kind": "iphone", "page_id": WALL}
    for pick in raw["picks"][PAD]["pages"]:
        pick["id"] = "second" if pick["id"] == WALL else pick["id"]
    healed = lib.validate_library(raw)
    assert _kinds(healed, PAD) == ["iphone", "ipad", "iphone"]
    assert lib.picked_item(healed, PAD, WALL) == "second" and healed["pages"]["second"]["name"] == "Newer"
    assert lib.page_id_of_item(healed, WALL) != WALL and len(healed["pages"]) == len(home["pages"]) + 1


def test_a_library_made_again_from_the_records_has_the_ipads_page(home) -> None:
    records = {owner: {"pages": _record(home, owner)} for owner in (WATCH, PHONE, PAD)}
    for kind in ("ipad", "iphone"):  # Its secret may be from before it said so.
        made = lib.migrate(records, [], {}, {WATCH: "watch", PHONE: "iphone", PAD: kind})
        assert made.changed == {} and made.renamed == {}
        assert _kinds(made.library, PAD) == ["iphone", "ipad", "iphone"]


def test_an_older_library_with_an_ipads_page_is_split_with_it() -> None:
    """The version 2 build was put back for a while: it knows no kinds, and
    keeps the key."""
    v2 = lib.validate_library(
        {
            "version": 2,
            "pages": {WALL: {**_wall(), "columns": 36}, SOLO: _page(SOLO, _tile("T1", "light.a"))},
            "picks": {PAD: {"pages": [{"id": SOLO}, {"id": WALL}]}},
        }
    )
    for kind in ("ipad", "iphone"):
        split = lib.split_pages(v2, {PAD: kind}.get).library
        assert _kinds(split, PAD) == ["iphone", "ipad"]
        assert lib.split_differences(v2, split, {PAD: kind}.get) == []
        assert split["pages"][WALL]["items"][2]["gridCol"] == 30


# ── a record with both kinds ─────────────────────────────────────────────


def test_every_page_of_an_ipads_record_keeps_its_kind(home) -> None:
    record = _record(home, PAD)
    assert [page.get("columns") for page in record["pages"]] == [None, 36, None]
    same = lib.map_back(home, PAD, "pages", record, device_kind="ipad")
    assert same.library == home and same.touched == {} and same.renamed == {}
    # In any order, with a change in each, and from an app that drops the key.
    record["pages"].reverse()
    for page in record["pages"]:
        page["name"] = f"{page['name']}!"
        page.pop("columns", None)
    saved = lib.map_back(home, PAD, "pages", record, device_kind="ipad").library
    assert _kinds(saved, PAD) == ["iphone", "ipad", "iphone"]
    assert saved["pages"][WALL]["columns"] == 36 and saved["pages"][WALL]["name"].endswith("!")
    assert len(saved["pages"]) == len(home["pages"]), "nothing was copied"
    assert _record(saved, PHONE)["pages"][0]["name"].endswith("!"), "the iPhone shares Lights"


def test_an_ipad_that_did_not_say_yet_what_it_is_keeps_its_pages(home) -> None:
    record = _record(home, PAD)
    record["pages"][1]["name"] = "Wall"
    saved = lib.map_back(home, PAD, "pages", record, device_kind="iphone", may_take=lambda _o: False)
    assert _kinds(saved.library, PAD) == ["iphone", "ipad", "iphone"] and saved.renamed == {}
    assert saved.library["pages"][WALL]["name"] == "Wall"


def test_a_new_page_in_an_ipads_record_is_what_it_says() -> None:
    record = {"schemaVersion": 1, "pages": [{**_wall(), "columns": 36}, _page(NEW, _tile("T1", "light.a"))]}
    saved = lib.map_back(_both(), PAD, "pages", record, device_kind="ipad", fork_conflicts=True)
    assert _kinds(saved.library, PAD) == ["ipad", "iphone"] and saved.renamed == {}


def test_no_other_device_gets_an_ipads_page_by_its_id(home) -> None:
    """An iPhone whose person may change every page of the home still cannot
    put its own page over the iPad's, or hold that one."""
    record = _record(home, PHONE)
    record["pages"].append(_page(WALL, _tile("T1", "light.a"), name="Mine"))
    for may_take in (lambda _o: True, lambda _o: False):
        saved = lib.map_back(home, PHONE, "pages", record, device_kind="iphone", may_take=may_take)
        assert saved.library["pages"][WALL] == home["pages"][WALL]
        assert set(_kinds(saved.library, PHONE)) == {"iphone"} and list(saved.renamed["pages"]) == [WALL]


def test_a_page_of_36_columns_from_an_iphone_is_an_iphones() -> None:
    record = {"schemaVersion": 1, "pages": [{**_wall(), "columns": 36}]}
    saved = lib.map_back(_both(), PHONE_2, "pages", record, device_kind="iphone", may_take=lambda _o: True)
    page = saved.library["pages"][WALL]
    assert _kinds(saved.library, PHONE_2) == ["iphone"] and "columns" not in page
    assert all(t["gridCol"] + t["colSpan"] <= 12 for t in page["items"])


# ── one family of ids ────────────────────────────────────────────────────


def test_an_id_is_one_page_among_iphone_and_ipad_pages(home) -> None:
    for page_id, kind in ((SOLO, "ipad"), (WALL, "iphone"), (WALL.lower(), "ipad")):
        with pytest.raises(lib.LibraryError) as err:
            _made(home, _page(page_id), kind)
        assert err.value.code == "invalid"
    with pytest.raises(lib.LibraryError):
        lib.copy_page(home, SOLO, "iphone", WALL)
    # A watch's page may have it, as it may an iPhone's.
    both = _made(home, _page(WALL, _tile("T1", "light.a")), "watch")
    assert lib.find_page(both, "watch", WALL) != lib.find_page(both, "ipad", WALL) == WALL


def test_a_page_goes_only_where_it_may(home) -> None:
    for owner, kind in ((PHONE, "iphone"), (WATCH, "watch")):
        with pytest.raises(lib.LibraryError) as err:
            _on(home, owner, WALL, kind)
        assert err.value.code == "wrong_kind"
    with pytest.raises(lib.LibraryError) as err:
        _on(home, PAD, HOME, "ipad")  # The watch's half.
    assert err.value.code == "wrong_kind"
    assert lib.picked_kind(home, PAD) == "ipad" and lib.picked_kind(home, PHONE) == "iphone"
    assert lib.picked_item(home, PAD, WALL.lower()) == WALL
    assert lib.picked_item(home, PHONE, WALL) is None and lib.picked_item(home, PAD, None) is None


def test_what_an_ipads_page_opens(home) -> None:
    pages, status = lib.reach(home, [WALL], "ipad")
    assert (set(pages), status) == ({WALL, LIGHTS}, [])


def test_deleting_an_ipads_page_clears_what_opened_it(home) -> None:
    solo = {**home["pages"][SOLO], "items": [_tile("T1", f"page.{WALL}"), _tile("T2", "light.a", 6)]}
    library = lib.replace_item(home, "pages", SOLO, solo, knows_kinds=True).library
    library = lib.replace_item(library, "menus", MENU, _menu(_slot(1, HOME), _slot(2, WALL))["sections"]).library
    gone = lib.delete_item(library, "pages", WALL, clear_tiles=True).library
    assert [t["id"] for t in gone["pages"][SOLO]["items"]] == ["T2"]
    assert WALL not in _dumps(gone["menus"]) and WALL not in _dumps(gone["picks"])
    version = lib.without_lost_links(gone, SOLO, solo)
    assert [t["id"] for t in version["items"]] == ["T2"]
    assert [t["id"] for t in lib.without_lost_links(library, SOLO, solo)["items"]] == ["T1", "T2"]


def test_make_a_copy_of_an_ipads_page(home) -> None:
    forked = lib.fork_page(home, WALL, [PAD], name="Two")
    page = forked.library["pages"][forked.id]
    assert lib.device_kind_of_item(forked.library, forked.id) == "ipad" and page["columns"] == 36
    assert [lib._tile_geometry(t, 36) for t in page["items"]] == [
        lib._tile_geometry(t, 36) for t in home["pages"][WALL]["items"]
    ]


# ── 36 columns in 12 ─────────────────────────────────────────────────────


def _at(*places: tuple[int, int, int, int]) -> list[dict]:
    return [dict(zip(("col", "row", "colSpan", "rowSpan"), place, strict=True)) for place in places]


def _narrow(*places) -> list[tuple[int, ...]]:
    out = pads.narrow(_at(*places))
    for a, one in enumerate(out):
        assert 0 <= one["col"] and one["col"] + one["colSpan"] <= 12 and one["colSpan"] >= 1 and one["rowSpan"] >= 1
        for other in out[a + 1 :]:
            assert not lib._overlap(one, other)
    return [tuple(one[key] for key in ("col", "row", "colSpan", "rowSpan")) for one in out]


def test_three_columns_go_under_each_other() -> None:
    """Whole, though rows line up here and there."""
    assert _narrow((0, 0, 12, 4), (12, 0, 12, 4), (24, 0, 12, 4), (0, 4, 6, 3), (6, 4, 6, 3), (24, 4, 12, 2)) == [
        (0, 0, 12, 4), (0, 7, 12, 4), (0, 11, 12, 4), (0, 4, 6, 3), (6, 4, 6, 3), (0, 15, 12, 2),
    ]


def test_a_wide_part_gets_smaller_and_a_low_one_keeps_its_height() -> None:
    assert _narrow((0, 0, 24, 18), (24, 0, 12, 6), (0, 18, 24, 3)) == [
        (0, 0, 12, 12), (0, 15, 12, 6), (0, 12, 12, 3),
    ]
    assert _narrow((0, 0, 36, 10), (0, 10, 12, 4), (12, 10, 12, 4)) == [(0, 0, 12, 5), (0, 5, 12, 4), (0, 9, 12, 4)]


def test_two_columns_of_18_get_the_widths_of_an_iphone_back() -> None:
    assert _narrow((0, 0, 9, 8), (9, 0, 9, 8), (18, 0, 6, 5), (24, 0, 12, 5)) == [
        (0, 0, 6, 8), (6, 0, 6, 8), (0, 8, 4, 5), (4, 8, 8, 5),
    ]


def test_a_part_of_24_is_cut_again() -> None:
    assert _narrow((0, 0, 12, 10), (12, 0, 24, 4), (12, 4, 12, 6), (24, 4, 12, 6)) == [
        (0, 0, 12, 10), (0, 10, 12, 4), (0, 14, 12, 6), (0, 20, 12, 6),
    ]


def test_an_ipads_page_scrolls_on_an_iphone(home) -> None:
    """It fits the iPad's screen, and is three screens long there."""
    held = {**home["pages"][WALL], "fitToScreen": True, "tileGap": "large"}
    library = lib.replace_item(home, "pages", WALL, held, knows_kinds=True, knows_styles=True, knows_ipad=True).library
    for made in (lib.copy_to_kind(library, WALL, "iphone"), lib.copy_page(library, WALL, "iphone", NEW)):
        page = made.library["pages"][made.id]
        assert not {"fitToScreen", "tileGap", "columns"} & page.keys()
    own = lib.replace_item(library, "pages", WALL, {**held, "tileGap": "medium"}, knows_kinds=True, knows_styles=True, knows_ipad=True).library
    made = lib.copy_to_kind(own, WALL, "iphone")
    assert made.library["pages"][made.id]["tileGap"] == "medium", "a space somebody picked stays"
    same = lib.copy_page(library, WALL, "ipad", NEW)
    assert same.library["pages"][same.id]["fitToScreen"] is True


def test_nothing_and_one_tile() -> None:
    assert pads.narrow([]) == []
    assert _narrow((5, 7, 1, 1)) == [(5, 0, 1, 1)]


def test_status_pages_have_no_kind(home) -> None:
    assert lib.pick_page(home, PAD, "status_pages", DOORS, True, device_kind="ipad").touched == {
        PAD: ["status_pages"]
    }


# ── pages beside each other ──────────────────────────────────────────────

G1 = "EEEEEEEE-0000-4000-8000-000000000001"


def _joinable(*more: dict) -> dict:
    """Two iPhone pages, whatever each holds, and those of ``home``."""
    library = _both()
    for page in more:
        library = _made(library, page, "iphone")
    return library


def _places(page: dict) -> dict[str, tuple[int, ...]]:
    return {
        tile.get("customLabel") or tile["entityId"]: tuple(
            tile[key] for key in ("gridCol", "gridRow", "colSpan", "rowSpan")
        )
        for tile in page["items"]
    }


A, B, C = (f"FFFFFFFF-0000-4000-8000-00000000000{n}" for n in "ABC")


def test_three_pages_are_the_columns_of_one() -> None:
    library = _joinable(
        _page(A, _tile("T1", "light.a", 0, 0, 6, 4), _tile("T2", "light.b", 6, 0, 6, 4), name="One", backgroundColor="#111111"),
        _page(B, _tile("T1", "light.c", 0, 0, 12, 3), name="Two", backgroundColor="#222222"),
        _page(C, _tile("T1", "light.d", 0, 0, 4, 9), name="Three"),
    )
    made = lib.join_pages(library, [A, B, C], page_id=NEW)
    page = made.library["pages"][made.id]
    assert lib.device_kind_of_item(made.library, made.id) == "ipad" and made.page_id == NEW and made.left_out == []
    assert _places(page) == {
        "One": (0, 0, 12, 1), "Two": (12, 0, 12, 1), "Three": (24, 0, 12, 1),
        "light.a": (0, 1, 6, 4), "light.b": (6, 1, 6, 4), "light.c": (12, 1, 12, 3), "light.d": (24, 1, 4, 9),
    }
    assert [page[key] for key in ("name", "columns", "fitToScreen", "tileGap", "backgroundColor")] == ["One", 36, True, "large", "#111111"]
    ids = [tile["id"] for tile in page["items"]]
    assert len(set(ids)) == len(ids) and "T1" not in ids
    heading = page["items"][0]
    assert heading["live"] == {"face": "head", "set": {"count": False}} and heading["entityId"].startswith("live.")
    assert made.touched == {} and {key: made.library["pages"][key] for key in library["pages"]} == library["pages"]


def test_two_pages_share_the_width() -> None:
    library = _joinable(
        _page(A, *(_tile(f"T{n}", f"light.{n}", 3 * n, 0, 3, 4) for n in range(4)), name="One"),
        _page(B, _tile("T1", "light.c", 0, 0, 7, 3), name="Two"),
    )
    page = lib.join_pages(library, [B, A], "Both").library["pages"]
    [page] = [p for p in page.values() if p.get("columns") == 36]
    places = _places(page)
    assert page["name"] == "Both" and places["Two"] == (0, 0, 18, 1) and places["One"] == (18, 0, 18, 1)
    assert places["light.c"] == (0, 1, 11, 3)
    row = [places[f"light.{n}"] for n in range(4)]
    assert [p[0] + p[2] for p in row] == [q[0] for q in row[1:]] + [36], "no hole and no overlap"


def test_what_a_joined_page_lacks() -> None:
    """A tile about the whole house twice, and what opens a page that is on
    this one now. A live tile keeps its place and loses only its tap."""
    room = {"id": "T4", "entityId": f"live.{G1}", "gridRow": 9, "colSpan": 12, "tileControl": "live",
            "live": {"face": "room", "set": {"area": "kitchen", "opens": "page", "page": B}}}
    library = _joinable(
        _page(A, _tile("T1", "house.lock_up", 0, 0, 12, 4), _tile("T2", f"page.{B}", 0, 4), _tile("T3", f"page.{SOLO}", 6, 4), room, name="One"),
        _page(B, _tile("T1", "house.lock_up", 0, 0, 12, 4), _tile("T2", "home_map.G", 0, 4), _tile("T3", "light.a", 0, 8, 12, 4), name="Two"),
        _page(C, _tile("T1", "home_map.g", 0, 0), _tile("T2", "home_map.h", 6, 0), name="Three"),
    )
    made = lib.join_pages(library, [A, B, C])
    assert [one["reason"] for one in made.left_out] == [
        "The page it opens is on this one", "It is on this page already", "It is on this page already",
    ]
    assert lib.joined_left_out(library, [A, B, C]) == made.left_out
    tiles = {tile["entityId"]: tile for tile in made.library["pages"][made.id]["items"]}
    assert f"page.{SOLO}" in tiles and f"page.{B}" not in tiles and "home_map.h" in tiles
    [room] = [tile for tile in tiles.values() if tile.get("live", {}).get("face") == "room"]
    assert room["live"]["set"] == {"area": "kitchen"} and B not in _dumps(tiles)
    assert (room["gridCol"], room["colSpan"]) == (0, 12), "a place it left out"


def test_looks_and_groups_go_with_the_tiles() -> None:
    def page(item: str, color: str) -> dict:
        return _page(
            item, {**_tile("T1", "light.a"), "groupId": G1}, name=color,
            styles={"kinds": {"light": {"color": color}}}, groups=[{"id": G1, "name": color}],
        )

    made = lib.join_pages(_joinable(page(A, "#111111"), page(B, "#222222")), [A, B])
    joined = made.library["pages"][made.id]
    lights = [tile for tile in joined["items"] if tile["entityId"] == "light.a"]
    assert [tile["color"] for tile in lights] == ["#111111", "#222222"] and "styles" not in joined
    assert [tile["groupId"] for tile in lights] == [group["id"] for group in joined["groups"]]
    assert len({group["id"] for group in joined["groups"]}) == 2


def test_a_whole_style_goes_with_the_tiles() -> None:
    """The joined page has the first one's. A tile of another page says its
    own, but a heading stands on the page's ground."""
    head = {"id": "T3", "entityId": f"live.{G1}", "gridRow": 8, "colSpan": 12, "rowSpan": 1,
            "tileControl": "live", "live": {"face": "head"}}
    library = _joinable(
        _page(A, _tile("T1", "light.a", 0, 0, 12, 4), name="One", dress="paper"),
        _page(B, _tile("T1", "light.b", 0, 0, 12, 4), {**_tile("T2", "light.c", 0, 4, 12, 4), "dress": "neon"}, head, name="Two"),
        _page(C, _tile("T1", "light.d", 0, 0, 12, 4), name="Three", dress="neon"),
    )

    def dresses(*ids: str) -> tuple:
        made = lib.join_pages(library, ids)
        page = made.library["pages"][made.id]
        return page.get("dress"), {t["entityId"]: t["dress"] for t in page["items"] if "dress" in t}

    assert dresses(A, B, C) == ("paper", {"light.b": "none", "light.c": "neon", "light.d": "neon"})
    assert dresses(B, A) == (None, {"light.c": "neon", "light.a": "paper"})


def test_what_cannot_be_joined(home) -> None:
    library = _made(_made(home, _page(A, _tile("T1", "light.a")), "iphone"), _page(B, dynamicConfig={"rules": []}), "iphone")
    for ids, code in (
        ([A], "invalid"), ([A, A], "invalid"), ([A, SOLO, LIGHTS, HOME], "invalid"), ([A, B], "invalid"),
        ([A, WALL], "wrong_kind"), ([A, "gone"], "not_found"),
    ):
        with pytest.raises(lib.LibraryError) as err:
            lib.join_pages(library, ids)
        assert err.value.code == code
    with pytest.raises(lib.LibraryError):
        lib.join_pages(library, [A, SOLO], page_id=WALL)


def test_a_watchs_page_beside_an_iphones() -> None:
    library = _made(_joinable(_page(A, _tile("T1", "light.a"), name="One")), _page(B, _tile("T1", "light.b"), name="Two"), "watch")
    made = lib.join_pages(library, [A, B])
    assert {"One", "Two"} <= set(_places(made.library["pages"][made.id]))


def test_what_only_an_ipad_draws_becomes_what_every_device_has(home) -> None:
    pane = {**_tile("W2", "live.W2", 24, 0, 12, 11), "live": {"face": "roompane", "set": {"area": "bedroom"}}}
    page = _page(
        WALL, {**_tile("W1", "home_map.f1", 0, 0, 24, 18), "homeMapLive": True}, pane,
        _tile("W3", "climate.a", 24, 11, 12, 6), _tile("W4", "scene.a", 0, 18, 24, 3),
    )
    library = lib.replace_item(home, "pages", WALL, page, knows_kinds=True, knows_styles=True, knows_ipad=True).library
    stored = lib.find_page(library, "ipad", WALL)
    for kind in ("iphone", "watch"):
        made = lib.copy_to_kind(library, stored, kind)
        tiles = {tile["entityId"].partition(".")[0]: tile for tile in made.library["pages"][made.id]["items"]}
        assert all("homeMapLive" not in tile for tile in tiles.values())
        room = tiles["live"]
        assert room["live"] == {"face": "room", "set": {"area": "bedroom"}} and room["rowSpan"] <= 5
        # No hole under it.
        assert tiles["climate"]["gridRow"] == room["gridRow"] + room["rowSpan"]
    # The iPad's own keeps both.
    held = library["pages"][stored]["items"]
    assert held[0]["homeMapLive"] is True and held[1]["live"]["face"] == "roompane"
