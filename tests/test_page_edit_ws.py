"""In-process tests for ``wrist_assistant/library/page/edit`` and
``wrist_assistant/library/subscribe``, over the devices of
``test_watch_pages_link_ws.py`` (alice's watch and iPhone, bob's watch). The
store's own rules are in ``test_page_edit_store.py``.
"""

from __future__ import annotations

import types

import pytest
from test_library_ws import _codes, _ok, ctx  # noqa: F401 (ctx is a fixture)
from test_watch_config_ws import ALICE, BOB, DOMAIN, ROOT, env  # noqa: F401 (env: the links fixture's own)
from test_watch_pages_link_ws import (  # noqa: F401 (links is a fixture)
    DOORS,
    HOME,
    LIGHTS,
    WATCH,
    WATCH_2,
    _run,
    links,
)

T1 = "DDDDDDDD-0000-4000-8000-000000000001"
SPARE = "CCCCCCCC-0000-4000-8000-000000000002"


def _add(base: int = 1, **more) -> dict:
    return {
        "item_id": LIGHTS,
        "edit_id": "E1",
        "base_revision": base,
        "add": [{"id": T1, "entityId": "light.a", "colSpan": 6, "rowSpan": 4}],
        **more,
    }


def test_an_edit_and_its_answer(ctx) -> None:  # noqa: F811 (the imported fixture)
    reply = _ok(ctx, ctx.ws.ws_library_page_edit, ALICE, **_add())
    assert set(reply) == {"revision", "page", "clashes", "gone", "kept", "template_budget"}
    assert reply["revision"] == 2 and reply["page"]["items"][0]["entityId"] == "light.a"
    assert reply["template_budget"]["scope"] == "page"
    record = ctx.store.get(WATCH, "pages")
    assert record.updated_by == "panel"
    # Sent again it counts once, for the same person only.
    assert _ok(ctx, ctx.ws.ws_library_page_edit, ALICE, **_add())["revision"] == 2
    named = _add(page={"set": {"name": "Lamps"}, "was": {"name": "Lights"}})
    assert _ok(ctx, ctx.ws.ws_library_page_edit, ALICE, **named)["page"]["name"] == "Lights"
    assert _ok(ctx, ctx.ws.ws_library_page_edit, ROOT, **named)["page"]["name"] == "Lamps"


def test_earlier_versions(ctx) -> None:  # noqa: F811
    _ok(ctx, ctx.ws.ws_library_page_edit, ALICE, **_add())
    [version] = _ok(ctx, ctx.ws.ws_library_page_versions, ALICE, item_id=LIGHTS)["versions"]
    assert version["by"] is None
    ask = {"item_id": LIGHTS, "version_id": version["id"]}
    assert _ok(ctx, ctx.ws.ws_library_page_version, ALICE, **ask)["page"]["items"] == []
    for command in ("ws_library_page_version", "ws_library_page_restore"):
        assert _codes(ctx, getattr(ctx.ws, command), BOB, **ask) == ["unauthorized"]
        assert _codes(ctx, getattr(ctx.ws, command), ALICE, **{**ask, "version_id": "x"}) == ["not_found"]
    assert _codes(ctx, ctx.ws.ws_library_page_versions, BOB, item_id=LIGHTS) == ["unauthorized"]
    reply = _ok(ctx, ctx.ws.ws_library_page_restore, ALICE, **ask)
    assert set(reply) == {"revision", "page", "undo", "template_budget"}
    assert reply["page"]["items"] == [] and reply["revision"] == 3
    back = _ok(ctx, ctx.ws.ws_library_page_restore, ALICE, item_id=LIGHTS, version_id=reply["undo"])
    assert back["page"]["items"][0]["entityId"] == "light.a"


def test_who_may_edit_a_page(ctx) -> None:  # noqa: F811
    """Every device that has it must be the caller's, as for a save."""
    assert _codes(ctx, ctx.ws.ws_library_page_edit, BOB, **_add()) == ["unauthorized"]
    ctx.store.library_pick(WATCH_2, "pages", LIGHTS, on=True)
    for user in (ALICE, BOB):
        assert _codes(ctx, ctx.ws.ws_library_page_edit, user, **_add()) == ["unauthorized"]
    assert ctx.store.library_item("pages", LIGHTS)["revision"] == 1
    assert _ok(ctx, ctx.ws.ws_library_page_edit, ROOT, **_add())["revision"] == 2


def test_refusals(ctx) -> None:  # noqa: F811
    assert _codes(ctx, ctx.ws.ws_library_page_edit, **_add(item_id="gone")) == ["not_found"]
    assert _codes(ctx, ctx.ws.ws_library_page_edit, **_add(page={"set": {"id": "x"}})) == ["invalid"]
    ctx.hass.data = {}
    assert _codes(ctx, ctx.ws.ws_library_page_edit, **_add()) == ["unavailable"]
    assert _codes(ctx, ctx.ws.ws_library_subscribe) == ["unavailable"]


def _spare(ctx) -> None:
    ctx.store.library_create_item(
        "pages", {"schemaVersion": 1, "pages": [{"id": SPARE, "name": "Spare", "items": []}]}, "watch"
    )


def test_the_panel_hears_of_a_page_on_no_device(ctx) -> None:  # noqa: F811
    connection = _run(ctx, ctx.ws.ws_library_subscribe)
    assert connection.results[1]["revisions"]["pages"] == {HOME: 1, LIGHTS: 1}
    assert connection.results[1]["revisions"]["status_pages"] == {DOORS: 1}
    _spare(ctx)
    _ok(ctx, ctx.ws.ws_library_page_edit, **_add(item_id=SPARE))
    ctx.store.library_delete("pages", SPARE)
    assert connection.events() == [
        {"kind": "pages", "item_id": SPARE, "revision": 1},
        {"kind": "pages", "item_id": SPARE, "revision": 2},
        {"kind": "pages", "item_id": SPARE, "revision": 0},
    ]


def test_everyone_else_hears_only_of_their_own(ctx) -> None:  # noqa: F811
    alice, bob = (_run(ctx, ctx.ws.ws_library_subscribe, user) for user in (ALICE, BOB))
    assert set(alice.results[1]["revisions"]["pages"]) == {HOME, LIGHTS}
    assert bob.results[1]["revisions"]["pages"] == {}
    _spare(ctx)
    ctx.store.library_delete("pages", SPARE)
    assert alice.events() == bob.events() == []
    _ok(ctx, ctx.ws.ws_library_page_edit, **_add())
    ctx.store.library_delete("pages", LIGHTS)
    assert [event["revision"] for event in alice.events() if event["item_id"] == LIGHTS] == [2, 0]
    assert bob.events() == []


def test_the_line_outlives_a_reload_and_ends(ctx) -> None:  # noqa: F811
    connection = _run(ctx, ctx.ws.ws_library_subscribe)
    old = ctx.store
    fresh = ctx.mod.WatchConfigStore(ctx.hass, is_paired=lambda _owner: True)
    fresh._library = old._library
    ctx.hass.data[DOMAIN] = types.SimpleNamespace(watch_config_store=fresh)
    ctx.relay_mod.listener_relay(ctx.hass, ctx.relay_mod.WATCH_LIBRARY).follow(fresh)
    ctx.store = old
    _spare(ctx)
    assert connection.events() == [], "the old store"
    ctx.store = fresh
    _spare(ctx)
    assert len(connection.events()) == 1
    connection.subscriptions[1]()
    fresh.library_delete("pages", SPARE)
    assert len(connection.events()) == 1


def test_setup_follows_and_lets_go_of_the_library() -> None:
    from pathlib import Path

    setup = (Path(__file__).resolve().parents[1] / "custom_components/wrist_assistant/__init__.py").read_text()
    assert "listener_relay(hass, WATCH_LIBRARY).follow(watch_config_store)" in setup
    assert "listener_relay(hass, WATCH_LIBRARY).release()" in setup
    for name in ("PAGE_EDIT", "PAGE_VERSIONS", "PAGE_CREATE_READY"):
        assert f"register_capability({name}_CAPABILITY)" in setup


@pytest.mark.parametrize("command", [
    "ws_library_page_edit", "ws_library_subscribe", "ws_library_page_versions", "ws_library_page_version",
    "ws_library_page_restore",
])
def test_registered(command: str) -> None:
    from pathlib import Path

    text = (Path(__file__).resolve().parents[1] / "custom_components/wrist_assistant/watch_config_ws.py").read_text()
    assert f"async_register_command(hass, {command})" in text
