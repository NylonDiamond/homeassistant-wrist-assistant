"""In-process tests for ``wrist_assistant/complications/move_owner`` from an
iPad: a whole setup goes to an iPhone without the pages only an iPad has, and
the answer says how many stayed. Over the devices of ``test_complication_ws.py``.
"""

from __future__ import annotations

import pytest
from test_complication_ws import DOMAIN, env  # noqa: F401 (env is a fixture)

PAD_PAGE = "CCCCCCCC-0000-4000-8000-000000000001"
PAGE = "CCCCCCCC-0000-4000-8000-000000000002"


@pytest.mark.parametrize(("onto", "stayed"), [("an iPhone", 1), ("an iPad", 0)])
def test_moving_an_ipad(env, onto: str, stayed: int) -> None:  # noqa: F811
    env.add_phone("pad-old", device_name="Old iPad")
    env.add_phone("new", device_name="New")
    pads = {"pad-old"} | ({"new"} if onto == "an iPad" else set())
    store = env.hass.data[DOMAIN].watch_config_store
    store._is_ipad = lambda owner: owner in pads
    pages = [{"id": PAGE, "name": "Home", "items": []}, {"id": PAD_PAGE, "name": "Wall", "columns": 36, "items": []}]
    store.put(
        "pad-old", "pages", {"schemaVersion": 1, "pages": pages}, document_hash="a" * 64, base_revision=0,
        updated_by="pad-old",
    )
    env.save_document("pad-old")
    result = env.call(env.ws.ws_move_owner, source_owner_watch_id="pad-old", target_owner_watch_id="new")
    assert result.get("ipad_pages_stayed", 0) == stayed and ("ipad_pages_stayed" in result) == bool(stayed)
    moved = [page["id"] for page in store.get("new", "pages").document["pages"]]
    assert moved == [PAGE] + [PAD_PAGE] * (1 - stayed)
    assert PAD_PAGE in store.library_summary()["pages"], "it is still in the home's library"
