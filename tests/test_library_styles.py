"""Looks for several tiles at once (a page's ``styles``) through the library
and the real store: what each device's record holds, and that ``styles`` and
``own`` stay in the library through a device's save, a restore, a fork, a copy
for the other kind of device and a restart.

``test_page_styles.py`` has the rules themselves.
"""

from __future__ import annotations

import copy

import pytest
from test_library_page_kinds import PHONE as PURE_PHONE
from test_library_page_kinds import lib
from test_library_store import (  # noqa: F401 (env is a fixture)
    HASH,
    PHONE,
    WATCH,
    WATCH_2,
    _doc,
    _page,
    _save,
    env,
)
from test_watch_config_store import LIBRARY_KEY, _FakeStore

PAGE = "AAAAAAAA-0000-4000-8000-000000000001"
OTHER = "AAAAAAAA-0000-4000-8000-000000000002"
CORNERS = {"v": 1, "parts": {"icon": {"spot": "tl"}, "name": {"spot": "bl"}, "state": {"spot": "tr"}}}
STYLES = {"page": {"color": "#5b8def", "arrange": CORNERS}, "kinds": {"light": {"arrange": None, "tileControl": "slider"}}}


def _tile(tile_id: str, entity_id: str, row: int = 0, **keys) -> dict:
    return {
        "id": tile_id, "entityId": entity_id, "gridCol": 0, "gridRow": row, "colSpan": 6,
        "rowSpan": 4, "color": "#d94f70", **keys,
    }


def _raw(**keys) -> dict:
    """The page as the library holds it: a light that follows, one with a color
    of its own, and a switch."""
    return {
        "id": PAGE,
        "name": "Home",
        "items": [
            _tile("SOFA", "light.sofa"),
            _tile("SHELF", "light.shelf", 4, own=["color"]),
            _tile("TV", "switch.tv", 8),
        ],
        "styles": copy.deepcopy(STYLES),
        **keys,
    }


def _drawn() -> list[tuple]:
    return [
        ("SOFA", "#5b8def", "slider", None),
        ("SHELF", "#d94f70", "slider", None),
        ("TV", "#5b8def", None, CORNERS),
    ]


def _looks(page: dict) -> list[tuple]:
    assert "styles" not in page and not any("own" in tile for tile in page["items"])
    return [(t["id"], t["color"], t.get("tileControl"), t.get("arrange")) for t in page["items"]]


# ── the pure library ─────────────────────────────────────────────────────


def test_a_page_is_stamped_with_its_looks_before_its_places() -> None:
    page = _raw(screens={"watch": {"SOFA": {"col": 6, "row": 0, "colSpan": 6, "rowSpan": 4}}, "iphone": {}})
    [tile] = lib.stamp_page(page, "watch")["items"]
    assert (tile["color"], tile["tileControl"], tile["gridCol"]) == ("#5b8def", "slider", 6)
    assert _looks(lib.stamp_page(_raw(), "iphone")) == _drawn()


def test_a_page_with_no_styles_is_the_same_page() -> None:
    page = {k: v for k, v in _raw().items() if k != "styles"}
    del page["items"][1]["own"]
    assert list(lib.stamp_page(page, "iphone").items()) == list(page.items())


def test_a_file_loses_only_what_no_layer_can_hold() -> None:
    raw = lib.empty_library()
    raw["pages"][PAGE] = _raw(styles={"page": {"color": 3, "name": "x"}, "kinds": {"cover": {}, "light": {"color": "#111111"}}})
    raw["page_info"][PAGE] = {"device_kind": "iphone", "page_id": PAGE}
    held = lib.validate_library(raw)["pages"][PAGE]
    assert held["styles"] == {"page": {}, "kinds": {"light": {"color": "#111111"}}}
    assert held["items"] == _raw()["items"]


def _library(page: dict, device_kind: str = "iphone") -> tuple[dict, str]:
    made = lib.create_item(lib.empty_library(), "pages", page, device_kind=device_kind)
    return made.library, made.id


def test_a_fork_keeps_the_looks_and_what_is_the_tiles_own() -> None:
    library, item_id = _library(_raw())
    library = lib.pick_page(library, PURE_PHONE, "pages", item_id, True, device_kind="iphone").library
    forked = lib.fork_page(library, item_id, [PURE_PHONE])
    page = forked.library["pages"][forked.id]
    assert page["styles"] == STYLES
    assert [tile.get("own") for tile in page["items"]] == [None, ["color"], None]


def test_a_copy_for_the_other_kind_keeps_the_looks_and_has_room_for_them() -> None:
    page = _raw()
    page["items"][0].update(colSpan=2, rowSpan=2)
    library, item_id = _library(page)
    copied = lib.copy_to_kind(library, item_id, "watch")
    made = copied.library["pages"][copied.id]
    assert made["styles"] == STYLES
    assert [tile.get("own") for tile in made["items"]] == [None, ["color"], None]
    # A slider by the lights' look, though the tile itself says nothing.
    assert "tileControl" not in made["items"][0]
    assert (made["items"][0]["colSpan"], made["items"][0]["rowSpan"]) == (3, 3)


def test_an_equal_copy_from_another_device_is_the_same_page() -> None:
    library, item_id = _library(_raw())
    sent = {"schemaVersion": 1, "pages": [lib.stamp_page(_raw(), "iphone")]}
    back = lib.map_back(library, PURE_PHONE, "pages", sent, device_kind="iphone", fork_conflicts=True)
    assert back.renamed == {} and list(back.library["pages"]) == [item_id]
    assert back.library["pages"][item_id] == library["pages"][item_id]
    sent["pages"][0]["items"][0]["color"] = "#000000"
    back = lib.map_back(library, PURE_PHONE, "pages", sent, device_kind="iphone", fork_conflicts=True)
    assert list(back.renamed["pages"]) == [PAGE]


# ── the store ────────────────────────────────────────────────────────────


@pytest.fixture
def store(env):  # noqa: F811
    """The page on two watches, saved in the panel."""
    store = env.store_now()
    made = store.library_create_item(
        "pages", {"schemaVersion": 1, "pages": [_raw()]}, "watch"
    )
    for watch in (WATCH, WATCH_2):
        store.library_pick(watch, "pages", made["id"], on=True)
    env.changes.clear()
    return store


def _held(store) -> dict:
    return store.library_item("pages", PAGE)["document"]["pages"][0]


def _item_save(store, page: dict, **knows):
    item = store.library_item("pages", PAGE)
    return store.library_save_item(
        "pages", PAGE, item["revision"], {"schemaVersion": 1, "pages": [page]},
        **{"knows_kinds": True, "knows_styles": True, **knows},
    )


def _put(store, document: dict, owner: str = WATCH):
    revision = store.get(owner, "pages").revision
    return store.put(owner, "pages", document, document_hash=HASH, base_revision=revision, updated_by=owner)


def test_every_device_gets_the_looks_in_its_tiles(env, store) -> None:  # noqa: F811
    assert _held(store) == _raw()
    for watch in (WATCH, WATCH_2):
        assert _looks(_page(_doc(env, watch), PAGE)) == _drawn()


def test_a_new_look_for_the_lights_reaches_every_device_that_shows_them(env, store) -> None:  # noqa: F811
    page = _raw()
    page["styles"]["kinds"]["light"]["color"] = "#ffffff"
    page["items"].append(_tile("NEW", "light.new", 12))
    _item_save(store, page)
    assert sorted(env.changes) == [(WATCH, "pages"), (WATCH_2, "pages")]
    drawn = _looks(_page(_doc(env, WATCH_2), PAGE))
    assert [look[1] for look in drawn] == ["#ffffff", "#d94f70", "#5b8def", "#ffffff"]


def test_a_look_no_tile_draws_wakes_no_device(env, store) -> None:  # noqa: F811
    page = _raw()
    page["styles"]["kinds"]["shade"] = {"color": "#ffffff"}
    assert _item_save(store, page)["revision"] == 2
    assert env.changes == []


def test_a_device_save_keeps_the_looks_and_makes_its_change_the_tiles_own(env, store) -> None:  # noqa: F811
    document = _doc(env, WATCH)
    record = _put(store, document)
    assert (record.hash, record.document) == (HASH, document)
    assert _held(store) == _raw() and store.library_item("pages", PAGE)["revision"] == 1

    tiles = document["pages"][0]["items"]
    tiles[0].update(color="#000000", gridRow=12)
    record = _put(store, document)
    # Stored as sent, so the watch has nothing to fetch again.
    assert (record.hash, record.document) == (HASH, document)
    assert record.delivered_revision == record.revision
    held = _held(store)
    assert held["styles"] == STYLES
    assert held["items"][0] == _tile("SOFA", "light.sofa", 12, color="#000000", own=["color"])
    assert held["items"][1:] == _raw()["items"][1:]
    assert _doc(env, WATCH_2)["pages"] == document["pages"]


def test_an_older_version_brought_back_keeps_the_looks(env, store) -> None:  # noqa: F811
    before = store.get(WATCH, "pages").revision
    look = _doc(env, WATCH)
    page = _raw()
    page["styles"]["page"]["color"] = "#00ff00"
    _item_save(store, page)
    assert _doc(env, WATCH) != look
    record = store.get(WATCH, "pages")
    store.restore(WATCH, "pages", before, base_revision=record.revision)
    assert _doc(env, WATCH) == look, "it looks as it did then"
    held = _held(store)
    assert held["styles"] == page["styles"]
    assert [tile.get("own") for tile in held["items"]] == [["color"], ["color"], ["color"]]


def test_a_restart_changes_nothing(env, store) -> None:  # noqa: F811
    library = copy.deepcopy(_FakeStore.files[LIBRARY_KEY])
    records = {owner: _doc(env, owner) for owner in (WATCH, WATCH_2)}
    revisions = {owner: store.get(owner, "pages").revision for owner in records}
    env.store_now()
    assert _FakeStore.files[LIBRARY_KEY]["pages"] == library["pages"]
    assert {owner: _doc(env, owner) for owner in records} == records
    assert {owner: env.store.get(owner, "pages").revision for owner in records} == revisions


def test_the_copy_for_the_iphone_is_drawn_with_the_looks(env, store) -> None:  # noqa: F811
    _save(env, PHONE, {"schemaVersion": 1, "pages": [{"id": OTHER, "name": "Mine", "items": []}]})
    made = store.library_copy_to_kind(PAGE, "iphone", None, [PHONE])
    page = _page(_doc(env, PHONE), made["page_id"])
    assert [look[1:] for look in _looks(page)] == [look[1:] for look in _drawn()]


def test_an_older_panel_cannot_save_a_page_with_looks(env, store) -> None:  # noqa: F811
    plain = {k: v for k, v in _raw().items() if k != "styles"}
    for page in (_raw(), plain):
        with pytest.raises(env.mod.WatchConfigValidationError) as err:
            _item_save(store, page, knows_styles=False)
        assert "reload the panel" in err.value.message
    assert _held(store) == _raw()
    # With its looks gone, any panel that knows page kinds may save it again.
    _item_save(store, plain)
    _item_save(store, {**plain, "name": "Home 2"}, knows_styles=False)
    assert _held(store)["name"] == "Home 2"


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"styles": {"page": {"name": "x"}}}, 'styles.page has the unknown key "name"'),
        (
            {"styles": {"kinds": {"light": {"arrange": {"v": 2}}}}},
            "styles.kinds.light.arrange.v must be 1",
        ),
        (
            {"styles": {"page": {"arrange": {"v": 1, "flow": {"parts": {"name": {"scale": 3}}}}}}},
            "styles.page.arrange.flow.parts.name.scale must be a number from 0.6 to 2.4",
        ),
        ({"styles": {"page": {"iconGlow": {"mode": "loud"}}}}, 'styles.page.iconGlow.mode must be "auto", "on" or "off"'),
        ({"items": [_tile("T", "light.a", own=["gridCol"])]}, 'items[0].own has the unknown key "gridCol"'),
    ],
)
def test_a_save_with_a_look_of_another_shape_is_refused(env, store, change, said) -> None:  # noqa: F811
    with pytest.raises(env.mod.WatchConfigValidationError) as err:
        _item_save(store, {**_raw(), **change})
    assert err.value.message == f'document.pages[0] (id "{PAGE}").{said}'
    with pytest.raises(env.mod.WatchConfigValidationError):
        store.library_create_item(
            "pages", {"schemaVersion": 1, "pages": [{**_raw(), **change, "id": OTHER}]}, "watch"
        )
    assert _held(store) == _raw()


def test_a_device_is_never_refused_for_looks_it_should_not_have(env, store) -> None:  # noqa: F811
    document = _doc(env, WATCH)
    document["pages"].append(
        {"id": OTHER, "name": "Odd", "styles": {"page": 3, "kinds": {"light": {"color": "#ffffff"}}},
         "items": [_tile("T", "light.a", own="color")]}
    )
    record = _put(store, document)
    assert _page(record.document, OTHER)["items"] == [_tile("T", "light.a", color="#ffffff")]
