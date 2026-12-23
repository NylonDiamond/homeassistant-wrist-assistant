"""In-process tests for what became of a page's two screens inside
``WatchConfigStore``.

A page once held the layout of both kinds of device under ``screens``
(``test_library_screens.py`` has how they are read). Now each kind has its
own page: the start that splits an older library gives each device the screen
it had, and from then on an edit of either page stays with its kind.
"""

from __future__ import annotations

import copy

import pytest
from test_library_page_kinds_store import (  # noqa: F401 (env is a fixture)
    HOME,
    LIGHTS,
    _item,
    _leave,
    _older_library,
    env,
)
from test_library_store import HASH, PHONE, WATCH, WATCH_2, _doc, _page
from test_watch_config_store import LIBRARY_KEY, _FakeStore


@pytest.fixture
def store(env):  # noqa: F811 (the imported fixture)
    """Lights on two watches and an iPhone, arranged apart, just split."""
    _leave(env.mod, _older_library())
    return env.store_now()


def _lights(env, owner: str) -> list[tuple]:  # noqa: F811
    return [
        (t["id"], t["gridCol"], t["gridRow"], t["colSpan"])
        for t in _page(_doc(env, owner), LIGHTS)["items"]
    ]


def test_each_device_s_record_carries_its_own_screen(env, store) -> None:  # noqa: F811
    watch = [("T1", 0, 0, 6), ("T2", 6, 0, 6)]
    assert _lights(env, WATCH) == _lights(env, WATCH_2) == watch, "the watch never drew the map"
    assert _lights(env, PHONE) == [("T1", 0, 0, 12), ("T2", 0, 4, 3), ("M1", 0, 8, 12)]
    for owner in (WATCH, WATCH_2, PHONE):
        assert all("screens" not in page for page in _doc(env, owner)["pages"])


def test_an_iphone_put_moves_the_iphone_only(env, store) -> None:  # noqa: F811
    watch, tiles = store.get(WATCH, "pages").revision, _lights(env, WATCH)
    record = store.get(PHONE, "pages")
    sent = copy.deepcopy(record.document)
    _page(sent, LIGHTS)["items"][0]["colSpan"] = 9
    store.put(PHONE, "pages", sent, document_hash=HASH, base_revision=record.revision, updated_by=PHONE)
    assert env.changes == [(PHONE, "pages")]
    assert store.get(WATCH, "pages").revision == watch, "no watch record moves"
    assert _lights(env, WATCH) == tiles
    held = store.library_item("pages", _item(store, PHONE, LIGHTS))["document"]["pages"][0]
    assert held["items"][0]["colSpan"] == 9


def test_a_watch_put_keeps_the_map_for_the_iphone(env, store) -> None:  # noqa: F811
    phone = _doc(env, PHONE)
    record = store.get(WATCH, "pages")
    sent = copy.deepcopy(record.document)
    _page(sent, LIGHTS)["name"] = "Lights, from the watch"
    store.put(WATCH, "pages", sent, document_hash=HASH, base_revision=record.revision, updated_by=WATCH)
    assert _page(_doc(env, WATCH_2), LIGHTS)["name"] == "Lights, from the watch"
    assert _doc(env, PHONE) == phone, "the iPhone's page is its own, map and name"


def test_a_panel_save_of_the_iphone_s_page_reaches_the_iphone_only(env, store) -> None:  # noqa: F811
    item_id = _item(store, PHONE, LIGHTS)
    item = store.library_item("pages", item_id)
    assert (item["device_kind"], item["page_id"]) == ("iphone", LIGHTS)
    item["document"]["pages"][0]["items"][2]["gridRow"] = 12
    store.library_save_item("pages", item_id, item["revision"], item["document"], knows_kinds=True)
    assert env.changes == [(PHONE, "pages")]
    assert _lights(env, PHONE)[2] == ("M1", 0, 12, 12)


def test_the_screens_are_read_once_and_leave_the_library(env, store) -> None:  # noqa: F811
    held = _FakeStore.files[LIBRARY_KEY]
    assert all("screens" not in page for page in held["pages"].values())
    written = copy.deepcopy(held)
    env.store_now()
    assert _FakeStore.files[LIBRARY_KEY] == written, "the next start changes nothing"
    assert [p["id"] for p in _doc(env, WATCH)["pages"]] == [HOME, LIGHTS]
