"""The signed ops of a photo you can control (``photo_scene_ops.py``), over the
real pages store: who reads and changes a scene, and how it gets on a page."""

from __future__ import annotations

import asyncio
import json
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from test_page_edit_ops import (  # noqa: F401
    BOBS,
    BOBS_PHONE,
    MINE,
    PHONE,
    WATCH,
    _load,
    _pages,
    _tile,
    env,
)
from test_photo_scene import ROOM, Hass, b64, jpeg, scene, spot
from test_watch_config_ops_inprocess import _Ctx
from test_watch_config_store import _PKG, _FakeStore


def user(name: str, *, blind: tuple[str, ...] = ()) -> Any:
    return types.SimpleNamespace(
        id=name, is_admin=False, is_active=True,
        permissions=types.SimpleNamespace(check_entity=lambda entity_id, _policy: entity_id not in blind),
    )


@pytest.fixture
def photo(env, tmp_path):  # noqa: F811
    def stub(name: str, **attrs: Any) -> None:
        sys.modules[name] = module = types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)

    def as_is(*_args: Any, **_kwargs: Any) -> Any:
        return lambda run: run

    stub("voluptuous", Required=lambda name: name, Optional=lambda name: name)
    stub("homeassistant.auth")
    stub("homeassistant.auth.permissions")
    stub("homeassistant.auth.permissions.const", POLICY_READ="read", POLICY_CONTROL="control")
    stub(
        "homeassistant.components.websocket_api", ActiveConnection=object, websocket_command=as_is,
        require_admin=lambda run: run, async_response=lambda run: run, async_register_command=lambda *_: None,
    )
    stub("homeassistant.components", websocket_api=sys.modules["homeassistant.components.websocket_api"])
    core = sys.modules["homeassistant.core"]
    core.callback, core.HomeAssistant = (lambda run: run), object
    sys.modules["homeassistant.helpers.storage"].Store = _FakeStore
    sys.modules[_PKG].__path__ = [str(_load("page_keys").__file__).rsplit("/", 1)[0]]
    env.ops = _load("photo_scene_ops")
    env.scenes = sys.modules[f"{_PKG}.photo_scene"].PhotoScenes(Hass(tmp_path))
    asyncio.run(env.scenes.async_load())
    return env


def ask(env, op: str, signer: str = PHONE, who: Any = None, **body: Any) -> Any:  # noqa: F811
    ctx = _Ctx(env.store, signer, body, env.secrets, who or user(env.secrets.entries[signer].user_id))
    ctx.domain_data.photo_scenes = env.scenes
    ctx.signed_bytes = lambda data, content_type: types.SimpleNamespace(status=200, body=data)
    return asyncio.run(getattr(env.ops, "op_" + op.removeprefix("photo_scene_").removeprefix("photo_"))(ctx))


def ok(env, op: str, **body: Any) -> dict[str, Any]:  # noqa: F811
    reply = ask(env, op, **body)
    assert reply.status == 200 and reply.body["ok"] is True, reply.body
    json.dumps(reply.body)
    return reply.body


def refused(env, op: str, **body: Any) -> str:  # noqa: F811
    reply = ask(env, op, **body)
    assert reply.status >= 400 and reply.body["message"], reply.body
    return reply.body["error"]


def saved(env, **more: Any) -> str:  # noqa: F811
    lit = ok(env, "photo_scene_picture_put", id=ROOM, data=b64(jpeg(1200, 800)))["picture"]
    ok(env, "photo_scene_put", scene=scene(lit=lit, spots=[spot(1), spot(2, entity="lock.front")], **more), base=0)
    return lit


def pages(env, owner: str) -> list[dict[str, Any]]:  # noqa: F811
    return env.store.get(owner, "pages").document["pages"]


def test_a_scene_goes_up_and_comes_back(photo) -> None:
    lit = saved(photo)
    body = ok(photo, "photo_scene_get", id=ROOM)
    assert body["rev"] == 1 and body["mine"] is True and len(body["scene"]["spots"]) == 2
    assert ok(photo, "photo_scene_get", id=ROOM, have=1, mark=body["mark"]) == {"ok": True, "unchanged": True, "rev": 1}
    # The same number of another scene, as after a restored backup.
    assert ok(photo, "photo_scene_get", id=ROOM, have=1, mark="0" * 16)["scene"] == body["scene"]
    assert ok(photo, "photo_scene_get", id=ROOM, have=7, mark=body["mark"])["rev"] == 1
    assert ask(photo, "photo_scene_picture", id=ROOM, picture=lit).body == jpeg(1200, 800)
    assert refused(photo, "photo_scene_put", scene=scene(lit=lit), base=0) == "conflict"
    row = ok(photo, "photo_scene_list")["scenes"][0]
    assert (row["id"], row["mine"], row["shown"], row["size"]) == (ROOM, True, False, [1200, 800])


def test_somebody_else_reads_it_only_when_a_page_of_theirs_has_it(photo) -> None:
    lit = saved(photo)
    assert refused(photo, "photo_scene_get", signer=BOBS, id=ROOM) == "not_found"
    assert refused(photo, "photo_scene_picture", signer=BOBS, id=ROOM, picture=lit) == "not_found"
    assert ok(photo, "photo_scene_list", signer=BOBS)["scenes"] == []
    tile = _tile(ROOM, f"photo_scene.{ROOM}")
    photo.store.panel_save(BOBS, "pages", _pages({"id": MINE, "name": "Bob", "items": [tile]}), base_revision=1)
    body = ok(photo, "photo_scene_get", signer=BOBS, who=user("bob", blind=("lock.front",)), id=ROOM)
    assert [one["entity"] for one in body["scene"]["spots"]] == ["light.left"] and body["mine"] is False
    assert ask(photo, "photo_scene_picture", signer=BOBS, id=ROOM, picture=lit).status == 200
    assert refused(photo, "photo_scene_put", signer=BOBS, scene=scene(lit=lit), base=1) == "not_yours"
    assert refused(photo, "photo_scene_remove", signer=BOBS, id=ROOM) == "not_yours"
    # Alice's watch is hers.
    assert ok(photo, "photo_scene_get", signer=WATCH, id=ROOM)["mine"] is True


def test_it_goes_on_a_page_below_what_is_there_and_only_once(photo) -> None:
    saved(photo)
    body = ok(photo, "photo_scene_place", id=ROOM, page_id=MINE, **{"as": "tile"})
    assert (body["page_id"], body["already"]) == (MINE, False)
    tile = pages(photo, PHONE)[0]["items"][-1]
    assert (tile["entityId"], tile["gridRow"], tile["colSpan"], tile["rowSpan"]) == (f"photo_scene.{ROOM}", 4, 12, 8)
    assert ok(photo, "photo_scene_place", id=ROOM, page_id=MINE, **{"as": "tile"})["already"] is True
    assert len(pages(photo, PHONE)[0]["items"]) == 2
    assert ok(photo, "photo_scene_list")["scenes"][0]["shown"] is True


def test_a_page_of_its_own(photo) -> None:
    saved(photo)
    body = ok(photo, "photo_scene_place", id=ROOM, **{"as": "page"})
    page = pages(photo, PHONE)[-1]
    assert (page["id"], page["name"], page["photoPage"]) == (body["page_id"], "Bedroom", True)
    assert "mapPage" not in page and len(page["items"]) == 1
    assert ok(photo, "photo_scene_place", id=ROOM, **{"as": "page"}) == {**body, "already": True}


def test_a_watch_gets_the_part_picked_for_it(photo) -> None:
    saved(photo)
    asked = {"id": ROOM, "as": "page", "owner_watch_id": WATCH}
    body = ok(photo, "photo_scene_place", crop=[0.1, 0.2, 0.4, 0.5], **asked)
    page = pages(photo, WATCH)[-1]
    assert page["id"] == body["page_id"] and page["items"][0]["photoCrop"] == [0.1, 0.2, 0.4, 0.5]
    # Another part later is a change of that page, not a second one.
    assert ok(photo, "photo_scene_place", crop=[0.5, 0.2, 0.4, 0.5], **asked)["already"] is True
    assert [one["items"][0].get("photoCrop") for one in pages(photo, WATCH) if one.get("photoPage")] == [[0.5, 0.2, 0.4, 0.5]]


def test_what_cannot_be_placed(photo) -> None:
    saved(photo)
    assert refused(photo, "photo_scene_place", id=ROOM, **{"as": "poster"}) == "invalid"
    assert refused(photo, "photo_scene_place", id=ROOM, page_id=MINE, crop=[0, 0, 2, 2], **{"as": "tile"}) == "invalid"
    assert refused(photo, "photo_scene_place", signer=WATCH, id=ROOM, **{"as": "page"}) == "not_an_iphone"
    assert refused(photo, "photo_scene_place", signer=BOBS_PHONE, id=ROOM, **{"as": "page"}) == "not_found"
    assert refused(photo, "photo_scene_place", id=ROOM, owner_watch_id=BOBS, **{"as": "page"}) != ""
    page = ok(photo, "photo_scene_place", id=ROOM, **{"as": "page"})["page_id"]
    assert refused(photo, "photo_scene_place", id=ROOM, page_id=page, crop=[0, 0, 0.5, 0.5], **{"as": "tile"}) == "not_for_tiles"
    # The list says so first.
    assert {one["page_id"]: one["one_picture"] for one in photo.store.device_pages(PHONE)} == {MINE: False, page: True}


def test_it_is_removed_and_its_tile_finds_nothing(photo) -> None:
    saved(photo)
    ok(photo, "photo_scene_place", id=ROOM, page_id=MINE, **{"as": "tile"})
    ok(photo, "photo_scene_remove", id=ROOM)
    assert refused(photo, "photo_scene_get", id=ROOM) == "not_found"
    assert ok(photo, "photo_scene_list")["scenes"] == []


def test_a_photo_on_somebody_elses_page_is_known_as_shown(photo) -> None:
    saved(photo)
    hass = types.SimpleNamespace(data={photo.ops.DOMAIN: types.SimpleNamespace(watch_config_store=photo.store, widget_secret_store=photo.secrets)})
    mine = photo.secrets.entries[PHONE].user_id
    ok(photo, "photo_scene_place", id=ROOM, page_id=MINE, **{"as": "tile"})
    # Only their own devices have it.
    assert photo.ops.is_shown_to_others(hass, ROOM, mine) is False
    tile = _tile(ROOM, f"photo_scene.{ROOM}")
    photo.store.panel_save(BOBS, "pages", _pages({"id": MINE, "name": "Bob", "items": [tile]}), base_revision=1)
    assert photo.ops.is_shown_to_others(hass, ROOM, mine) is True
    # A wall iPad of no user, and a device that is gone.
    photo.secrets.entries[BOBS].user_id = None
    assert photo.ops.is_shown_to_others(hass, ROOM, mine) is True
    del photo.secrets.entries[BOBS]
    assert photo.ops.is_shown_to_others(hass, ROOM, mine) is False


def test_setup_reads_the_lamps_first_and_listens_to_who_goes() -> None:
    """Before an op can come: a phone that starts at once would take the dark
    room a restart left for how it was."""
    setup = (Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "__init__.py").read_text()
    assert setup.index("await photo_lamps.async_load()") < setup.index("photo_lamps.async_started()") < setup.index("runtime_data.photo_lamps = photo_lamps")
    assert 'async_listen("user_removed", _photo_user_removed)' in setup
    assert "async_add_listener(_photo_owners_changed)" in setup
