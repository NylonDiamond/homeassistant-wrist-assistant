"""In-process tests for the signed ops that make a page of a phone's own
(``home_map_page_add``, ``ready_page_choices``, ``ready_page_add``) when an
iPad asks for a page of 36 columns. ``test_home_map_page_add.py`` and
``test_ready_page.py`` have the ops themselves; both load the real views.
"""

from __future__ import annotations

import pytest
import test_home_map_page_add as base
from test_home_map_page_add import env  # noqa: F401 (a fixture)
from test_ready_page import _ask, ops  # noqa: F401 (ops is a fixture)


def _ipad(e) -> None:
    """The iPhone of the fixture says that it is an iPad."""
    e.domain.widget_secret_store.entries[base.IPHONE].form = "ipad"
    is_ipad = base._load("device_platform").is_ipad_entry
    e.ops.update(is_ipad=is_ipad, ONLY_IPADS="Only an iPad has iPad pages.", SCREEN_ROWS={"watch": 13, "iphone": 22})
    e.pages._is_ipad = lambda owner: is_ipad(e.domain.widget_secret_store.get(owner))


def _floor(e) -> str:
    return e.maps.get()[0]["floors"][0]["id"]


def test_a_map_page_of_an_ipads_own(env) -> None:  # noqa: F811
    _ipad(env)
    ask = {"floor_id": _floor(env), "device_kind": "ipad"}
    small = base.add(env, {"floor_id": _floor(env)})
    wide = base.add(env, ask)
    assert small.status == wide.status == 200 and not wide.body["already"], "one of each kind"
    phone, pad = base.listed(env)[-2:]
    assert "columns" not in phone and phone["items"][0]["colSpan"] == 12
    assert [pad[key] for key in ("columns", "fitToScreen", "tileGap", "mapPage")] == [36, True, "large", True]
    assert [pad["items"][0][key] for key in ("gridCol", "gridRow", "colSpan", "rowSpan")] == [0, 0, 36, 21]
    assert base.add(env, ask).body["page_id"] == wide.body["page_id"]
    assert base.add(env, {"floor_id": _floor(env)}).body["page_id"] == small.body["page_id"]


def test_an_iphone_gets_no_ipads_page(env) -> None:  # noqa: F811
    before = base.record(env).revision
    reply = base.add(env, {"floor_id": _floor(env), "device_kind": "ipad"})
    assert (reply.status, reply.body["error"]) == (409, "wrong_kind")
    assert reply.body["message"] == "Only an iPad has iPad pages."
    assert base.record(env).revision == before
    assert base.add(env, {"floor_id": _floor(env), "device_kind": "car"}).body["error"] == "invalid"


@pytest.mark.parametrize("ipad", [True, False])
def test_a_ready_made_page_of_an_ipads_own(ops, ipad) -> None:  # noqa: F811
    asked = []

    def build(_hass, kind, page_id, _new_id, *, device_kind="iphone", **_more):
        asked.append(device_kind)
        return {"id": page_id, "name": kind, "items": []}

    ops.ops["build_ready_page"] = build
    ops.ops["_READY_PAGE_STATUS"]["wrong_kind"] = 409
    if not ipad:
        reply = _ask(ops, "_op_ready_page_add", {"kind": "house", "device_kind": "ipad"})
        assert (reply.status, reply.body["error"]) == (409, "wrong_kind") and asked == []
        return
    _ipad(ops)
    assert _ask(ops, "_op_ready_page_add", {"kind": "house", "device_kind": "ipad"}).status == 200
    assert _ask(ops, "_op_ready_page_add", {"kind": "home"}).status == 200
    assert asked == ["ipad", "iphone"]
    pad, phone = base.listed(ops)[-2:]
    assert pad["columns"] == 36 and "columns" not in phone


def test_what_an_ipad_may_pick_from(ops) -> None:  # noqa: F811
    asked = []

    async def choices(_hass, _newer, _looks, device_kind="iphone", *, subjects):
        assert subjects is False, "an app that does not say its build is offered none of them"
        asked.append(device_kind)
        return {"rooms": [], "speakers": [], "pages": []}

    ops.ops["async_ready_choices"] = choices
    ops.ops["_READY_PAGE_STATUS"]["wrong_kind"] = 409
    _ipad(ops)
    entry = ops.domain.widget_secret_store.entries[base.IPHONE]
    entry.form = None
    assert _ask(ops, "_op_ready_page_choices", {"device_kind": "ipad"}).body["error"] == "wrong_kind"
    assert _ask(ops, "_op_ready_page_choices", {"device_kind": "watch"}).status == 400
    entry.form = "ipad"
    assert _ask(ops, "_op_ready_page_choices", {"device_kind": "ipad"}).status == 400, "until there are any"
    ops.ops["SCREEN_ROWS"]["ipad"] = 21
    assert _ask(ops, "_op_ready_page_choices", {"device_kind": "ipad"}).status == 200
    assert _ask(ops, "_op_ready_page_choices", {}).status == 200
    assert asked == ["ipad", "iphone"]


def test_the_capability_and_the_wiring() -> None:
    init = (base._PKG_DIR / "__init__.py").read_text()
    assert "register_capability(IPAD_PAGES_CAPABILITY)" in init
    assert "is_ipad=lambda owner: is_ipad_entry(widget_secret_store.get(owner))" in init
    views = base._VIEWS.read_text()
    assert views.count('"wrong_kind": 409,') == 2
