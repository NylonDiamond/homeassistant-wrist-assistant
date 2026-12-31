"""In-process tests for an iPad's pages in the panel's commands
(``watch_config_ws.py``), over the devices of ``test_watch_pages_link_ws.py``
with alice's iPhone turned into an iPad. The store's own rules are in
``test_library_ipad_store.py``.
"""

from __future__ import annotations

import asyncio
import types

import pytest
from test_library_ipad_store import load_pad_fill
from test_page_edit_ops import _load
from test_library_ws import _codes, _ok, ctx  # noqa: F401 (ctx is a fixture)
from test_watch_config_store import _PKG
from test_watch_config_ws import ALICE, BOB, env  # noqa: F401 (env: the links fixture's own)
from test_watch_pages_link_ws import LIGHTS, PHONE, WATCH, WATCH_2, _run, links  # noqa: F401 (links is a fixture)

WALL = "CCCCCCCC-0000-4000-8000-000000000001"
SOLO = "CCCCCCCC-0000-4000-8000-000000000002"
T1 = "DDDDDDDD-0000-4000-8000-000000000001"


def _doc(page_id: str, name: str, cols: int) -> dict:
    tile = {"id": T1, "entityId": "light.a", "gridCol": 0, "gridRow": 0, "colSpan": cols, "rowSpan": 4}
    return {"schemaVersion": 1, "pages": [{"id": page_id, "name": name, "items": [tile]}]}


@pytest.fixture
def pad(ctx):  # noqa: F811 (the imported fixture)
    """alice's iPad with a page of its own and an iPhone's."""
    ctx.store._is_ipad = lambda owner: owner == PHONE
    ctx.store.panel_save(PHONE, "pages", _doc(SOLO, "Solo", 6), base_revision=0)
    made = _ok(ctx, ctx.ws.ws_library_item_create, kind="pages", document=_doc(WALL, "Wall", 30), device_kind="ipad")
    assert made["id"] == WALL
    ctx.store.library_pick(PHONE, "pages", WALL, on=True)
    return ctx


def test_the_kind_of_an_ipads_page_is_told(pad) -> None:
    pages = _ok(pad, pad.ws.ws_library_summary, ALICE)["pages"]
    assert (pages[WALL]["device_kind"], pages[SOLO]["device_kind"]) == ("ipad", "iphone")
    item = _ok(pad, pad.ws.ws_library_item, ALICE, kind="pages", item_id=WALL)
    assert item["device_kind"] == "ipad" and item["document"]["pages"][0]["columns"] == 36


def _reload(pad, command, **msg) -> None:
    connection = _run(pad, command, ALICE, **msg)
    [(_id, code, message)] = connection.errors
    assert code == "invalid" and "reload the panel" in message


def test_a_panel_that_does_not_know_an_ipads_page_changes_none(pad) -> None:
    ws = pad.ws
    edit = {"item_id": WALL, "edit_id": "E1", "base_revision": 1, "page": {"set": {"name": "Hall"}}}
    _reload(pad, ws.ws_library_page_edit, **edit)
    assert _ok(pad, ws.ws_library_page_edit, ALICE, **edit, knows_ipad=True)["page"]["name"] == "Hall"

    save = {"kind": "pages", "item_id": WALL, "base_revision": 2, "document": _doc(WALL, "Wall", 24),
            "knows_kinds": True, "knows_styles": True}
    _reload(pad, ws.ws_library_item_save, **save)
    assert _ok(pad, ws.ws_library_item_save, ALICE, **save, knows_ipad=True)["revision"] == 3

    versions = _ok(pad, ws.ws_library_page_versions, ALICE, item_id=WALL)["versions"]
    back = {"item_id": WALL, "version_id": versions[-1]["id"]}
    _reload(pad, ws.ws_library_page_restore, **back)
    assert _ok(pad, ws.ws_library_page_restore, ALICE, **back, knows_ipad=True)["page"]["columns"] == 36

    record = pad.store.get(PHONE, "pages")
    whole = {"owner_watch_id": PHONE, "kind": "pages", "base_revision": record.revision}
    _reload(pad, ws.ws_watch_config_save, **whole, document=record.document)
    _reload(pad, ws.ws_watch_config_restore, **whole, revision=record.history[-1].revision)
    _ok(pad, ws.ws_watch_config_save, ALICE, **whole, document=record.document, knows_ipad=True)
    whole["base_revision"] = pad.store.get(PHONE, "pages").revision
    _ok(pad, ws.ws_watch_config_restore, ALICE, **whole, revision=record.history[-1].revision, knows_ipad=True)
    assert pad.store.library_item("pages", WALL)["device_kind"] == "ipad"


def test_every_command_takes_the_flag(pad) -> None:
    """Before it is asked, the schema lets it through."""
    source = (pad.ws.__spec__.loader.get_data(pad.ws.__file__)).decode()
    assert source.count('vol.Optional("knows_ipad", default=False): bool') == 5


def test_a_page_goes_to_an_ipad_only(pad) -> None:
    load_pad_fill()
    copy = {"item_id": SOLO, "device_kind": "ipad"}
    assert _codes(pad, pad.ws.ws_library_copy_to_kind, ALICE, **copy, owner_ids=[WATCH]) == ["wrong_kind"]
    made = _ok(pad, pad.ws.ws_library_copy_to_kind, ALICE, **copy, owner_ids=[PHONE])
    assert pad.store.library_item("pages", made["id"])["device_kind"] == "ipad"
    assert _codes(pad, pad.ws.ws_library_copy_to_kind, ALICE, item_id=WALL, device_kind="ipad", owner_ids=[PHONE]) == [
        "wrong_kind"
    ]
    assert _codes(pad, pad.ws.ws_library_pick, owner_id=WATCH, kind="pages", item_id=WALL, on=True) == ["wrong_kind"]
    outside = _doc(LIGHTS.replace("A", "E"), "Wide", 40)
    assert _codes(pad, pad.ws.ws_library_item_create, kind="pages", document=outside, device_kind="ipad") == ["invalid"]


def test_pages_beside_each_other(pad) -> None:
    _load("starter_page")
    join = {"item_id": SOLO, "device_kind": "ipad", "with_item_ids": [LIGHTS]}
    made = _ok(pad, pad.ws.ws_library_copy_to_kind, ALICE, **join, owner_ids=[PHONE], name="Both")
    page = pad.store.library_item("pages", made["id"])["document"]["pages"][0]
    assert (page["name"], page["columns"]) == ("Both", 36) and PHONE in made["revisions"]
    for wrong in ({"device_kind": "watch"}, {"with_item_ids": [SOLO]}):
        assert _codes(pad, pad.ws.ws_library_copy_to_kind, ALICE, **{**join, **wrong}, owner_ids=[PHONE]) == ["invalid"]
    # Every page has to be one the caller may read, and the device theirs.
    pad.store.library_pick(WATCH_2, "pages", LIGHTS, on=True)
    assert _codes(pad, pad.ws.ws_library_copy_to_kind, BOB, **join, owner_ids=[WATCH_2]) == ["unauthorized"]
    assert _codes(pad, pad.ws.ws_library_copy_to_kind, BOB, **{**join, "item_id": LIGHTS, "with_item_ids": [SOLO]},
                  owner_ids=[WATCH_2]) == ["unauthorized"]


def test_the_ready_made_pages_of_an_ipad(pad, monkeypatch) -> None:
    import sys

    ready = types.ModuleType(f"{_PKG}.ready_page")
    monkeypatch.setitem(sys.modules, ready.__name__, ready)
    ready.ReadyPageError = type("ReadyPageError", (Exception,), {})
    asked = []

    async def choices(_hass, newer=None, looks=None, device_kind="iphone", subjects=None):
        asked.append(device_kind)
        return {"pages": []}

    ready.async_ready_choices = choices
    ready.build_ready_page = lambda _hass, kind, page_id, _new, **more: {
        "id": page_id, "name": kind, "items": [], "kind": more["device_kind"], "hourly": more["hourly"],
    }

    async def hourly(_hass, kind):
        return {f"sensor.{kind}"}

    ready.async_hourly = hourly
    ready.SCREEN_ROWS = {"watch": 13, "iphone": 22}

    def ask(run=pad.ws.ws_ready_page_choices, **msg):
        connection = types.SimpleNamespace(errors=[], results={})
        connection.send_error = lambda _id, code, message: connection.errors.append(code)
        connection.send_result = lambda _id, result: connection.results.update(result)
        asyncio.run(getattr(run, "__wrapped__", run)(pad.hass, connection, {"id": 1, **msg}))
        return connection

    assert ask().results == {"pages": []} and ask(device_kind="iphone").errors == []
    assert ask(device_kind="ipad").errors == ["invalid"], "until there are any"
    ready.SCREEN_ROWS["ipad"] = 21
    assert ask(device_kind="ipad").errors == [] and asked == ["iphone", "iphone", "ipad"]

    page = ask(pad.ws.ws_ready_page_build, kind="home", page_id=WALL, device_kind="ipad").results["page"]
    assert page["kind"] == "ipad" and page["hourly"] == {"sensor.home"}
