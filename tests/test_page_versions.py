"""Tests for the earlier versions of the library's pages
(``page_versions.py``): one for each editing session, ten of a page, little
space, and what of an old page can come back. Who may ask is in
``test_page_edit_ops.py`` and ``test_page_edit_ws.py``.
"""

from __future__ import annotations

import asyncio
import random
import sys

import pytest
from test_watch_config_store import _PKG, _FakeStore, _Hass, _loaded_module

KEY = "wrist_assistant.page_versions"
ID = "AAAAAAAA-0000-4000-8000-000000000001"
OTHER = "AAAAAAAA-0000-4000-8000-000000000002"
PHOTO = "BBBBBBBB-0000-4000-8000-000000000001"


@pytest.fixture
def mod(monkeypatch):
    with _loaded_module() as store_mod:
        versions = sys.modules[f"{_PKG}.page_versions"]
        clock = [1000.0]
        monkeypatch.setattr(versions.time, "time", lambda: clock[0])
        versions.clock, versions.store_mod = clock, store_mod
        yield versions


def _page(n: int, **keys) -> dict:
    return {"id": ID, "name": f"Page {n}", "items": [], **keys}


def _names(held, now: dict | None = None) -> list[str]:
    return [held.page(ID, v["id"])["name"] for v in held.list(ID, now or _page(-1))]


def test_a_session_is_one_version(mod) -> None:
    held = mod.PageVersions(_Hass())
    for n in range(5):
        held.changed(ID, _page(n), "phone")
        mod.clock[0] += 300
    assert _names(held) == ["Page 0"], "never ten minutes without a change"
    held.changed(ID, _page(5), "panel:alice")
    assert _names(held) == ["Page 5", "Page 0"], "somebody else's first change"
    held.changed(ID, _page(6), "phone")
    held.changed(ID, _page(7), "panel:alice")
    assert len(_names(held)) == 2, "two people at once do not fill it"
    mod.clock[0] += 600
    held.changed(ID, _page(8), "phone")
    assert _names(held) == ["Page 8", "Page 5", "Page 0"]
    assert [v["by"] for v in held.list(ID, _page(-1))] == ["phone", "panel", "phone"]
    assert held.list(ID, _page(-1))[0]["until"] == mod.clock[0]


def test_home_assistant_itself_is_no_device(mod) -> None:
    held = mod.PageVersions(_Hass())
    held.changed(ID, _page(0), "library")
    assert [v["by"] for v in held.list(ID, _page(-1))] == ["panel"]


def test_ten_versions_and_never_the_same_twice(mod) -> None:
    held = mod.PageVersions(_Hass())
    for n in [*range(14), 9]:
        held.end_session(ID)
        held.changed(ID, _page(n), "phone")
    names = _names(held)
    assert names == ["Page 9", "Page 13", "Page 12", "Page 11", "Page 10", *(f"Page {n}" for n in (8, 7, 6, 5, 4))]
    assert _names(held, _page(9))[0] == "Page 13", "the page as it is now is no earlier version"


def test_the_home_keeps_to_its_space(mod, monkeypatch) -> None:
    monkeypatch.setattr(mod, "MAX_TOTAL_CHARS", 6000)
    held, noise = mod.PageVersions(_Hass()), random.Random(1)
    for n in range(8):
        mod.clock[0] += 700
        text = "".join(chr(noise.randrange(33, 127)) for _ in range(1000))
        held.changed(ID if n % 2 else OTHER, _page(n, title=text), "phone")
    report = held.diagnostics()
    assert report["chars"] <= 6000 and 3 <= report["versions"] < 8
    assert _names(held)[0] == "Page 7", "the oldest go first"


def test_it_survives_a_restart_and_a_damaged_file(mod) -> None:
    held = mod.PageVersions(_Hass())
    held.changed(ID, _page(1, backgroundImageId=PHOTO), "phone")
    held.changed(OTHER, _page(2), "phone")
    fresh = mod.PageVersions(_Hass())
    asyncio.run(fresh.async_load({ID}))
    assert _names(fresh) == ["Page 1"] and fresh.list(OTHER, {}) == []
    [photo] = fresh.photo_pages()[0]["items"]
    assert photo["iconPhotoId"].upper() == PHOTO, "the photo sweep keeps it"
    _FakeStore.files[KEY]["versions"][ID] += [5, {"id": "x"}, {"id": "Y", "until": 1, "by": "p", "packed": "!"}]
    fresh = mod.PageVersions(_Hass())
    asyncio.run(fresh.async_load({ID}))
    assert len(fresh.list(ID, {})) == 2 and fresh.page(ID, "Y") is None
    fresh.forget(ID)
    assert ID not in _FakeStore.files[KEY]["versions"]
    _FakeStore.unreadable.add(KEY)
    broken = mod.PageVersions(_Hass())
    asyncio.run(broken.async_load({ID}))
    assert broken.list(ID, {}) == []


def _tile(tile_id: int, entity_id: str) -> dict:
    return {
        "id": f"DDDDDDDD-0000-4000-8000-{tile_id:012}", "entityId": entity_id, "gridCol": 0,
        "gridRow": 4 * tile_id, "colSpan": 6, "rowSpan": 4,
    }


def test_an_old_page_comes_back_without_links_to_pages_that_are_gone(mod) -> None:
    store = mod.store_mod.WatchConfigStore(_Hass(), is_paired=lambda _o: True)
    asyncio.run(store.async_load())
    home = {"id": ID, "name": "Home", "items": [_tile(1, f"page.{OTHER}"), _tile(2, "light.a")]}
    den = {"id": OTHER, "name": "Den", "items": []}
    store.panel_save("W", "pages", {"schemaVersion": 1, "pages": [home, den]}, base_revision=0)
    store.library_edit_page(
        ID, {"edit_id": "1", "base_revision": 1, "remove": [{"id": _tile(1, "")["id"]}]}, writer="phone"
    )
    [version] = store.library_page_versions(ID)
    assert len(store.library_page_version(ID, version["id"])["items"]) == 2
    store.library_delete("pages", OTHER)
    page = store.library_restore_page(ID, version["id"], writer="phone")["page"]
    assert [tile["entityId"] for tile in page["items"]] == ["light.a"]
    store.library_delete("pages", ID)
    assert store.library_diagnostics()["earlier_versions"]["versions"] == 0
