"""In-process tests for the library's WebSocket commands:
``wrist_assistant/library/pick``, ``library/menus/create``,
``library/menus/copy``, ``library/menus/rename``, ``library/menus/delete``,
``library/delete``, ``library/summary``, ``library/item``,
``library/item/save``, ``library/item/create`` and ``library/fork_page``.

Run as ``test_watch_pages_link_ws.py`` runs the link commands, over a real
``WatchConfigStore`` whose pairing checks know two watches and an iPhone
(alice's watch and iPhone, bob's watch). The store's own rules are in
``test_library_store.py``; here the request and result shapes, the error
codes and who may do what.
"""

from __future__ import annotations

import pytest

from test_watch_config_ws import ALICE, BOB, ROOT, env  # noqa: F401 (env: the links fixture's own)
from test_watch_pages_link_ws import (  # noqa: F401 (links is a fixture)
    DOORS,
    HOME,
    LIGHTS,
    PHONE,
    WATCH,
    WATCH_2,
    WATCH_3,
    _run,
    links,
)


@pytest.fixture
def ctx(links):  # noqa: F811 (the imported fixture)
    return links


def _menus(beam: str = "auroraWash") -> dict:
    return {
        "entityRadial": {"allSlots": [], "schemaVersion": 1},
        "pageSwitcher": {"schemaVersion": 1},
        "quickAction": {
            "beamStyle": beam,
            "schemaVersion": 1,
            "slots": [
                {
                    "id": "S1",
                    "action": {"type": "navigateToPage", "pageId": LIGHTS},
                    "isVisible": True,
                    "position": "topLeft",
                }
            ],
        },
        "schemaVersion": 1,
    }


def _ok(ctx, command, user=ROOT, **msg):
    connection = _run(ctx, command, user, **msg)
    assert connection.errors == [], connection.errors
    return connection.results[1]


def _codes(ctx, command, user=ROOT, **msg) -> list[str]:
    connection = _run(ctx, command, user, **msg)
    assert connection.results == {}
    return [error[1] for error in connection.errors]


def _menu_of(ctx, owner: str, unit: str = "anywhere") -> str:
    return ctx.store.library_summary()["picks"][owner]["menus"][unit]


# ── library/menus/create on a focused device ─────────────────────────────


def _new_menu(**extra) -> dict:
    return {
        "unit": "anywhere",
        "name": "Mine",
        "sections": {
            key: value
            for key, value in _menus().items()
            if key in ("quickAction", "pageSwitcher")
        },
        **extra,
    }


def test_a_member_makes_a_first_menu_on_their_own_device_and_nowhere_else(ctx) -> None:
    """R5-027: a person's own device needs a way to its first menu. A menu on no
    device, or on someone else's, stays out of reach."""
    assert _codes(ctx, ctx.ws.ws_library_menus_create, ALICE, **_new_menu()) == ["unauthorized"]
    assert _codes(
        ctx, ctx.ws.ws_library_menus_create, BOB, **_new_menu(owner_id=WATCH, start=_menus())
    ) == ["unauthorized"]
    assert ctx.store.library_summary()["menus"] == {}

    made = _ok(
        ctx, ctx.ws.ws_library_menus_create, ALICE, **_new_menu(owner_id=WATCH, start=_menus())
    )
    assert _menu_of(ctx, WATCH) == made["id"]
    assert ctx.store.library_summary()["menus"][made["id"]]["owners"] == [WATCH]
    assert made["revisions"] == {WATCH: {"menus": ctx.store.get(WATCH, "menus").revision}}
    # It reads back, as the editor it opens in does.
    assert _ok(ctx, ctx.ws.ws_library_item, ALICE, kind="menus", item_id=made["id"])


def test_a_new_menu_never_moves_a_device_off_the_one_it_uses(ctx) -> None:
    """That one would be left on no device, out of its person's reach."""
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    used = _menu_of(ctx, WATCH)
    count = len(ctx.store.library_summary()["menus"])
    assert _codes(ctx, ctx.ws.ws_library_menus_create, ALICE, **_new_menu(owner_id=WATCH)) == [
        "in_use"
    ]
    assert _menu_of(ctx, WATCH) == used
    assert len(ctx.store.library_summary()["menus"]) == count


@pytest.mark.parametrize(
    ("owner", "code"),
    [("ghost", "unauthorized"), ("library", "unknown_device")],
)
def test_a_member_makes_no_menu_for_something_that_is_no_device_of_theirs(ctx, owner, code) -> None:
    assert _codes(
        ctx, ctx.ws.ws_library_menus_create, ALICE, **_new_menu(owner_id=owner, start=_menus())
    ) == [code]
    assert ctx.store.library_summary()["menus"] == {}


def test_a_refused_first_menu_makes_nothing(ctx) -> None:
    """A watch waiting on its iPhone's move, and a device with no menus record
    and no start, leave no stray menu behind."""
    ctx.awaiting.add(WATCH)
    assert _codes(
        ctx, ctx.ws.ws_library_menus_create, ALICE, **_new_menu(owner_id=WATCH, start=_menus())
    ) == ["awaiting_move"]
    assert ctx.store.library_summary()["menus"] == {}
    ctx.awaiting.clear()
    assert _codes(ctx, ctx.ws.ws_library_menus_create, ALICE, **_new_menu(owner_id=WATCH)) == [
        "no_record"
    ]
    assert ctx.store.library_summary()["menus"] == {}


# ── library/pick ─────────────────────────────────────────────────────────


def test_pick_answers_the_revisions_it_wrote(ctx) -> None:
    result = _ok(
        ctx, ctx.ws.ws_library_pick, owner_id=WATCH_3, kind="pages", item_id=HOME, on=True
    )
    other = ctx.store.get(WATCH_3, "pages")
    assert [p["id"] for p in other.document["pages"]] == [HOME]
    # Only that watch's records: Home and Doors, which Home's tile brought
    # along. The first watch, which has both, is not written.
    assert result == {
        "revisions": {
            WATCH_3: {
                "status_pages": ctx.store.get(WATCH_3, "status_pages").revision,
                "pages": other.revision,
            },
        }
    }
    off = _ok(ctx, ctx.ws.ws_library_pick, owner_id=WATCH_3, kind="pages", item_id=HOME, on=False)
    assert ctx.store.get(WATCH_3, "pages").document["pages"] == []
    assert set(off["revisions"]) == {WATCH_3}


def test_pick_of_a_menu_takes_a_unit(ctx) -> None:
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    ctx.store.panel_save(PHONE, "menus", _menus("none"), base_revision=0)
    menu_id = _menu_of(ctx, WATCH)
    _ok(ctx, ctx.ws.ws_library_pick, owner_id=PHONE, kind="menus", unit="anywhere", item_id=menu_id)
    phone = ctx.store.get(PHONE, "menus").document
    assert phone["quickAction"]["beamStyle"] == "auroraWash"
    assert "linkIds" not in phone
    assert _menu_of(ctx, PHONE) == menu_id


@pytest.mark.parametrize(
    ("msg", "code"),
    [
        ({"owner_id": PHONE, "kind": "pages", "item_id": "nope", "on": True}, "not_found"),
        ({"owner_id": PHONE, "kind": "pages", "item_id": HOME}, "invalid"),
        ({"owner_id": PHONE, "kind": "behavior", "item_id": HOME, "on": True}, "invalid"),
        ({"owner_id": PHONE, "kind": "menus", "item_id": HOME, "unit": "both"}, "invalid"),
        ({"owner_id": "ghost", "kind": "pages", "item_id": HOME, "on": True}, "unknown_device"),
    ],
)
def test_pick_refusals_carry_the_store_s_code(ctx, msg, code) -> None:
    assert _codes(ctx, ctx.ws.ws_library_pick, **msg) == [code]


def test_pick_onto_a_watch_awaiting_its_move_answers_awaiting_move(ctx) -> None:
    ctx.awaiting.add(WATCH_2)
    codes = _codes(
        ctx, ctx.ws.ws_library_pick, owner_id=WATCH_2, kind="pages", item_id=LIGHTS, on=True
    )
    assert codes == ["awaiting_move"]


def test_a_non_admin_may_pick_only_on_their_own_devices(ctx) -> None:
    assert _ok(
        ctx, ctx.ws.ws_library_pick, ALICE, owner_id=WATCH_3, kind="pages", item_id=HOME, on=True
    )
    codes = _codes(
        ctx, ctx.ws.ws_library_pick, ALICE, owner_id=WATCH_2, kind="pages", item_id=HOME, on=True
    )
    assert codes == ["unauthorized"]


def test_a_non_admin_may_not_pick_an_item_only_another_user_s_device_has(ctx) -> None:
    """Bob's summary never shows Alice's Lights, so a pick by id must be
    refused too, or he could put her page on his watch and edit it on hers
    from there."""
    before = ctx.store.get(WATCH, "pages").revision
    codes = _codes(
        ctx, ctx.ws.ws_library_pick, BOB, owner_id=WATCH_2, kind="pages", item_id=LIGHTS, on=True
    )
    assert codes == ["unauthorized"]
    assert ctx.store.get(WATCH_2, "pages") is None
    assert ctx.store.get(WATCH, "pages").revision == before
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    codes = _codes(
        ctx,
        ctx.ws.ws_library_pick,
        BOB,
        owner_id=WATCH_2,
        kind="menus",
        unit="anywhere",
        item_id=_menu_of(ctx, WATCH),
    )
    assert codes == ["unauthorized"]
    # An item no device has is an administrator's, as the summary shows it.
    ctx.store.library_pick(WATCH, "pages", LIGHTS, on=False)
    codes = _codes(
        ctx, ctx.ws.ws_library_pick, ALICE, owner_id=WATCH, kind="pages", item_id=LIGHTS, on=True
    )
    assert codes == ["unauthorized"]
    assert _ok(
        ctx, ctx.ws.ws_library_pick, ROOT, owner_id=WATCH_2, kind="pages", item_id=LIGHTS, on=True
    )
    # Taking an item off one's own device needs only the device.
    assert _ok(
        ctx, ctx.ws.ws_library_pick, BOB, owner_id=WATCH_2, kind="pages", item_id=LIGHTS, on=False
    )


def test_a_non_admin_may_start_a_device_s_menus_from_a_menu_their_watch_uses(ctx) -> None:
    """Alice's iPhone has no menus; it may take the menu her watch uses, and
    starts from her watch's record, with an Entity quick menu of its own."""
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    ctx.store.panel_save(WATCH_2, "menus", _menus("none"), base_revision=0)
    _ok(
        ctx,
        ctx.ws.ws_library_pick,
        ALICE,
        owner_id=PHONE,
        kind="menus",
        unit="anywhere",
        item_id=_menu_of(ctx, WATCH),
    )
    assert ctx.store.get(PHONE, "menus").document["quickAction"]["beamStyle"] == "auroraWash"
    assert _menu_of(ctx, PHONE, "entity") not in (_menu_of(ctx, WATCH, "entity"), _menu_of(ctx, WATCH_2, "entity"))


# ── pages of the other kind of device ────────────────────────────────────


def test_a_page_goes_only_on_its_own_kind_of_device(ctx) -> None:
    pick = {"owner_id": PHONE, "kind": "pages", "item_id": LIGHTS, "on": True}
    for user in (ROOT, ALICE):
        assert _codes(ctx, ctx.ws.ws_library_pick, user, **pick) == ["wrong_kind"]
    assert ctx.store.get(PHONE, "pages") is None
    # A status page is for every device.
    assert _ok(ctx, ctx.ws.ws_library_pick, ALICE, owner_id=PHONE, kind="status_pages",
               item_id=DOORS, on=True)


def test_copy_to_kind_makes_the_other_kind_s_page_and_puts_it_on_the_devices(ctx) -> None:
    watch = ctx.store.get(WATCH, "pages").revision
    made = _ok(ctx, ctx.ws.ws_library_copy_to_kind, ALICE, item_id=HOME, device_kind="iphone",
               name="Phone home", owner_ids=[PHONE])
    assert set(made) == {"id", "page_id", "revision", "left_out", "revisions"}
    assert made["revision"] == 1
    # The iPhone has no Lights page for Home's other tile to open.
    [left] = made["left_out"]
    assert left["reason"] == "The iPhone does not have the page it opens"
    assert made["page_id"] != HOME
    [page] = ctx.store.get(PHONE, "pages").document["pages"]
    assert (page["id"], page["name"]) == (made["page_id"], "Phone home")
    assert [t["entityId"] for t in page["items"]] == [f"status_page.{DOORS}"]
    held = ctx.store.library_summary()["pages"][made["id"]]
    assert (held["device_kind"], held["page_id"], held["owners"]) == (
        "iphone", made["page_id"], [PHONE],
    )
    # The status page its tile opens came along, and the reply says so.
    assert made["revisions"] == {
        PHONE: {
            "status_pages": ctx.store.get(PHONE, "status_pages").revision,
            "pages": ctx.store.get(PHONE, "pages").revision,
        }
    }
    assert ctx.store.get(WATCH, "pages").revision == watch, "the page it is from is not touched"


def test_copy_to_kind_names_the_tiles_it_left_out(ctx) -> None:
    page = {"id": "MAP", "name": "Map", "items": [
        {"id": "T1", "entityId": "map.home", "customLabel": "Home map"},
        {"id": "T2", "entityId": "light.a"},
    ]}
    _ok(ctx, ctx.ws.ws_library_item_create, kind="pages", device_kind="iphone",
        document={"schemaVersion": 1, "pages": [page]})
    made = _ok(ctx, ctx.ws.ws_library_copy_to_kind, item_id="MAP", device_kind="watch")
    [left] = made["left_out"]
    assert left["name"] == "Home map" and left["reason"]
    assert made["revisions"] == {}, "on no device yet"
    [copied] = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=made["id"])["document"]["pages"]
    assert [t["entityId"] for t in copied["items"]] == ["light.a"]


@pytest.mark.parametrize(
    ("user", "msg", "code"),
    [
        (ROOT, {"item_id": HOME, "device_kind": "watch"}, "wrong_kind"),
        (ROOT, {"item_id": HOME, "device_kind": "iphone", "owner_ids": [WATCH_2]}, "wrong_kind"),
        (ROOT, {"item_id": HOME, "device_kind": "tablet"}, "invalid"),
        (ROOT, {"item_id": HOME, "device_kind": "iphone", "name": ""}, "invalid"),
        (ROOT, {"item_id": "nope", "device_kind": "iphone"}, "not_found"),
        (ROOT, {"item_id": HOME, "device_kind": "iphone", "owner_ids": ["ghost"]}, "unknown_device"),
        # A page on no device is an administrator's to make.
        (ALICE, {"item_id": HOME, "device_kind": "iphone"}, "unauthorized"),
        # Bob may not read Alice's page, nor put his own on her iPhone.
        (BOB, {"item_id": HOME, "device_kind": "iphone", "owner_ids": [WATCH_2]}, "unauthorized"),
        (BOB, {"item_id": HOME, "device_kind": "iphone", "owner_ids": [PHONE]}, "unauthorized"),
    ],
)
def test_copy_to_kind_refusals_make_nothing(ctx, user, msg, code) -> None:
    pages = set(ctx.store.library_summary()["pages"])
    assert _codes(ctx, ctx.ws.ws_library_copy_to_kind, user, **msg) == [code]
    assert set(ctx.store.library_summary()["pages"]) == pages
    assert ctx.store.get(PHONE, "pages") is None


def test_copy_to_kind_answers_unavailable_before_the_integration_is_ready(ctx) -> None:
    ctx.hass.data = {}
    assert _codes(ctx, ctx.ws.ws_library_copy_to_kind, item_id=HOME, device_kind="iphone") == [
        "unavailable"
    ]


# ── library/menus/create ─────────────────────────────────────────────────


def test_create_makes_a_menu_no_device_uses_and_summary_lists_it(ctx) -> None:
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    before = ctx.store.get(WATCH, "menus").revision
    sections = {"quickAction": {"slots": []}, "pageSwitcher": {"displayMode": "icon"}}
    made = _ok(
        ctx, ctx.ws.ws_library_menus_create, unit="anywhere", name="Guest menu", sections=sections
    )
    assert made == {"id": made["id"], "revisions": {}}
    assert ctx.store.get(WATCH, "menus").revision == before, "no device moves off its menu"
    menu = _ok(ctx, ctx.ws.ws_library_summary)["menus"][made["id"]]
    assert menu == {
        "name": "Guest menu",
        "kind": "anywhere",
        "sections": sections,
        "owners": [],
        "revision": 1,
    }
    # A tick puts it on a device.
    _ok(ctx, ctx.ws.ws_library_pick, owner_id=WATCH, kind="menus", unit="anywhere",
        item_id=made["id"])
    assert ctx.store.get(WATCH, "menus").document["quickAction"] == {"slots": []}


def test_a_new_menu_ticked_onto_a_device_with_no_menus_takes_the_start_it_is_sent(ctx) -> None:
    """Bob's watch never saved menus and nobody uses the new menu: without
    ``start`` the tick is refused ``no_record``, with it the watch starts
    from that document."""
    radial = {"entityRadial": {"allSlots": [], "schemaVersion": 1}}
    made = _ok(ctx, ctx.ws.ws_library_menus_create, unit="entity", name="Guest menu", sections=radial)
    tick = {"owner_id": WATCH_2, "kind": "menus", "unit": "entity", "item_id": made["id"]}
    assert _codes(ctx, ctx.ws.ws_library_pick, **tick) == ["no_record"]
    result = _ok(ctx, ctx.ws.ws_library_pick, **tick, start=_menus("none"))
    assert set(result["revisions"]) == {WATCH_2}
    doc = ctx.store.get(WATCH_2, "menus").document
    assert doc["quickAction"]["beamStyle"] == "none"
    assert doc["entityRadial"] == radial["entityRadial"]
    assert _menu_of(ctx, WATCH_2, "entity") == made["id"]
    # Read only for a first menus record: a bad one is not looked at now.
    _ok(ctx, ctx.ws.ws_library_pick, **tick, start={"quickAction": {}})


@pytest.mark.parametrize(
    "msg",
    [
        {"unit": "both", "name": "Menu", "sections": {"entityRadial": {}}},
        {"unit": "entity", "name": "", "sections": {"entityRadial": {}}},
        {"unit": "entity", "name": "Menu", "sections": {}},
        {"unit": "entity", "name": "Menu", "sections": {"entityRadial": {}, "pageSwitcher": {}}},
        {"unit": "anywhere", "name": "Menu", "sections": {"quickAction": {}}},
        {
            "unit": "anywhere",
            "name": "Menu",
            "sections": {"quickAction": {"slots": [{"id": "S1"}, {"id": "s1"}]}, "pageSwitcher": {}},
        },
    ],
)
def test_create_refuses_a_bad_shape_as_invalid(ctx, msg) -> None:
    assert _codes(ctx, ctx.ws.ws_library_menus_create, **msg) == ["invalid"]
    assert ctx.store.library_summary()["menus"] == {}


# ── library/item/create ──────────────────────────────────────────────────


def test_item_create_makes_a_page_no_device_has(ctx) -> None:
    """Administrators only, by ``require_admin`` (pinned in
    test_ws_command_registration)."""
    before = ctx.store.get(WATCH, "pages").revision
    page = {"id": "NEW-PAGE", "name": "Garage", "items": []}
    document = {"schemaVersion": 1, "pages": [page]}
    made = _ok(ctx, ctx.ws.ws_library_item_create, kind="pages", document=document,
               device_kind="iphone")
    assert made == {"id": "NEW-PAGE", "revision": 1}
    assert ctx.store.get(WATCH, "pages").revision == before, "no record is written"
    summary = _ok(ctx, ctx.ws.ws_library_summary)
    assert summary["pages"]["NEW-PAGE"] == {
        "item": page, "owners": [], "revision": 1, "device_kind": "iphone", "page_id": "NEW-PAGE",
    }
    read = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id="NEW-PAGE")
    assert read == {
        "document": document, "revision": 1, "device_kind": "iphone", "page_id": "NEW-PAGE",
    }
    status = {"id": "NEW-STATUS", "name": "Gates", "rows": []}
    made = _ok(ctx, ctx.ws.ws_library_item_create, kind="status_pages",
               document={"schemaVersion": 1, "statusPages": [status]})
    assert made == {"id": "NEW-STATUS", "revision": 1}


@pytest.mark.parametrize(
    "msg",
    [
        {"kind": "menus", "document": {"schemaVersion": 1, "quickAction": {}, "pageSwitcher": {}, "entityRadial": {}}},
        {"kind": "pages", "document": {"schemaVersion": 1, "pages": []}},
        {"kind": "pages", "document": {"schemaVersion": 1, "pages": [{"id": HOME, "name": "Twin", "items": []}]}},
        {"kind": "status_pages", "document": {"schemaVersion": 1, "statusPages": [{"name": "No id", "rows": []}]}},
    ],
)
def test_item_create_refuses_what_is_not_one_new_page(ctx, msg) -> None:
    pages = set(ctx.store.library_summary()["pages"])
    assert _codes(ctx, ctx.ws.ws_library_item_create, **msg, device_kind="watch") == ["invalid"]
    # A page with no kind of device, or one nobody has heard of, neither.
    document = {"schemaVersion": 1, "pages": [{"id": "N", "name": "N", "items": []}]}
    for kind in ({}, {"device_kind": "tablet"}):
        assert _codes(ctx, ctx.ws.ws_library_item_create, kind="pages", document=document, **kind) == [
            "invalid"
        ]
    assert set(ctx.store.library_summary()["pages"]) == pages


def test_item_create_answers_unavailable_before_the_integration_is_ready(ctx) -> None:
    ctx.hass.data = {}
    document = {"schemaVersion": 1, "pages": [{"id": "N", "name": "N", "items": []}]}
    assert _codes(ctx, ctx.ws.ws_library_item_create, kind="pages", document=document) == ["unavailable"]


def test_create_answers_unavailable_before_the_integration_is_ready(ctx) -> None:
    ctx.hass.data = {}
    msg = {"unit": "entity", "name": "Menu", "sections": {"entityRadial": {}}}
    assert _codes(ctx, ctx.ws.ws_library_menus_create, **msg) == ["unavailable"]


# Administrators only: ``@websocket_api.require_admin``, which Home Assistant
# runs before the handler (a no-op stand-in here), is pinned by
# test_ws_command_registration.py.


# ── library/fork_page ────────────────────────────────────────────────────


def test_fork_page_makes_a_copy_for_the_named_device_and_says_what_moved(ctx) -> None:
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    shared = _menu_of(ctx, WATCH)
    ctx.store.library_pick(WATCH_3, "pages", LIGHTS, on=True)
    ctx.store.library_pick(WATCH_3, "menus", shared, unit="anywhere")
    watch = ctx.store.get(WATCH, "pages").revision
    result = _ok(
        ctx,
        ctx.ws.ws_library_fork_page,
        ALICE,
        item_id=LIGHTS,
        owner_ids=[WATCH_3],
        name="Lights (kitchen)",
    )
    new = result["item_id"]
    other = ctx.store.get(WATCH_3, "pages")
    assert [p["id"] for p in other.document["pages"]] == [new]
    assert other.document["pages"][0]["name"] == "Lights (kitchen)"
    menus = ctx.store.get(WATCH_3, "menus")
    assert menus.document["quickAction"]["slots"][0]["action"]["pageId"] == new
    assert result == {
        "item_id": new,
        "rewritten": [
            {"owner_id": WATCH_3, "what": f"menu slot Top left in {WATCH_3}'s menu, a copy of Anywhere menu"}
        ],
        "kept": [],
        "revisions": {WATCH_3: {"pages": other.revision, "menus": menus.revision}},
        "link_failures": [],
    }
    assert ctx.store.get(WATCH, "pages").revision == watch
    assert _menu_of(ctx, WATCH) == shared


@pytest.mark.parametrize(
    ("user", "msg", "code"),
    [
        (ROOT, {"item_id": "nope", "owner_ids": [WATCH]}, "not_found"),
        (ROOT, {"item_id": LIGHTS, "owner_ids": []}, "invalid"),
        (ROOT, {"item_id": LIGHTS, "owner_ids": [PHONE]}, "invalid"),
        (ROOT, {"item_id": LIGHTS, "owner_ids": ["ghost"]}, "unknown_device"),
        (ALICE, {"item_id": LIGHTS, "owner_ids": [WATCH, WATCH_2]}, "unauthorized"),
        (BOB, {"item_id": LIGHTS, "owner_ids": [WATCH]}, "unauthorized"),
    ],
)
def test_fork_page_refusals_carry_the_store_s_code(ctx, user, msg, code) -> None:
    assert _codes(ctx, ctx.ws.ws_library_fork_page, user, **msg) == [code]


def test_fork_page_answers_unavailable_before_the_integration_is_ready(ctx) -> None:
    ctx.hass.data = {}
    msg = {"item_id": LIGHTS, "owner_ids": [WATCH]}
    assert _codes(ctx, ctx.ws.ws_library_fork_page, **msg) == ["unavailable"]


# ── library/menus/copy, rename, delete ───────────────────────────────────


def test_clear_takes_a_device_back_to_no_menus(ctx) -> None:
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    shared = _menu_of(ctx, WATCH)
    revision = ctx.store.library_pick(PHONE, "menus", shared, unit="anywhere")["revisions"][PHONE]["menus"]
    assert _codes(ctx, ctx.ws.ws_library_menus_clear, owner_id=PHONE, revision=revision - 1) == ["stale"]
    assert _ok(ctx, ctx.ws.ws_library_menus_clear, owner_id=PHONE, revision=revision) == {"revisions": {}}
    assert "menus" not in ctx.store.library_summary()["picks"].get(PHONE, {})
    assert _menu_of(ctx, WATCH) == shared, "the other device keeps it"


def test_copy_rename_and_delete_a_menu(ctx) -> None:
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    shared = _menu_of(ctx, WATCH)
    ctx.store.library_pick(PHONE, "menus", shared, unit="anywhere")
    copied = _ok(
        ctx, ctx.ws.ws_library_menus_copy, owner_id=PHONE, unit="anywhere", name="Phone menu"
    )
    assert copied == {"id": copied["id"], "revisions": {}}, "the same sections: no record changes"
    assert _menu_of(ctx, PHONE) == copied["id"] != shared
    assert _ok(ctx, ctx.ws.ws_library_menus_rename, item_id=copied["id"], name="Travel") == {}
    assert ctx.store.library_summary()["menus"][copied["id"]]["name"] == "Travel"
    assert _codes(ctx, ctx.ws.ws_library_menus_delete, item_id=shared) == ["in_use"]
    ctx.store.library_pick(WATCH, "menus", copied["id"], unit="anywhere")
    assert _ok(ctx, ctx.ws.ws_library_menus_delete, item_id=shared) == {
        "revisions": {},
        "link_failures": [],
    }
    assert shared not in ctx.store.library_summary()["menus"]


@pytest.mark.parametrize(
    ("command", "msg", "code"),
    [
        ("ws_library_menus_copy", {"owner_id": PHONE, "unit": "anywhere", "name": "X"}, "not_found"),
        ("ws_library_menus_copy", {"owner_id": WATCH, "unit": "both", "name": "X"}, "invalid"),
        ("ws_library_menus_rename", {"item_id": "nope", "name": "X"}, "not_found"),
        ("ws_library_menus_delete", {"item_id": "nope"}, "not_found"),
        ("ws_library_delete", {"kind": "rooms", "item_id": HOME}, "invalid"),
        ("ws_library_delete", {"kind": "pages", "item_id": "nope"}, "not_found"),
    ],
)
def test_menu_and_delete_refusals_carry_the_store_s_code(ctx, command, msg, code) -> None:
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    assert _codes(ctx, getattr(ctx.ws, command), **msg) == [code]


def test_a_non_admin_may_change_only_what_their_own_devices_have(ctx) -> None:
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    ctx.store.panel_save(WATCH_2, "menus", _menus("none"), base_revision=0)
    alices = _menu_of(ctx, WATCH)
    bobs = _menu_of(ctx, WATCH_2)
    assert _ok(ctx, ctx.ws.ws_library_menus_rename, ALICE, item_id=alices, name="Mine") == {}
    assert _codes(ctx, ctx.ws.ws_library_menus_rename, ALICE, item_id=bobs, name="Mine") == [
        "unauthorized"
    ]
    # A page no device has is an administrator's.
    ctx.store.library_pick(WATCH, "pages", LIGHTS, on=False)
    assert _codes(ctx, ctx.ws.ws_library_delete, ALICE, kind="pages", item_id=LIGHTS) == [
        "unauthorized"
    ]
    assert _ok(ctx, ctx.ws.ws_library_delete, ROOT, kind="pages", item_id=LIGHTS)


def test_delete_of_a_page_answers_the_revisions_and_clears_its_tiles(ctx) -> None:
    result = _ok(ctx, ctx.ws.ws_library_delete, kind="pages", item_id=LIGHTS)
    watch = ctx.store.get(WATCH, "pages")
    assert result == {"revisions": {WATCH: {"pages": watch.revision}}, "link_failures": []}
    [home] = watch.document["pages"]
    assert [t["entityId"] for t in home["items"]] == [f"status_page.{DOORS}"]


# ── library/summary ──────────────────────────────────────────────────────


def test_summary_lists_every_item_with_who_picks_it(ctx) -> None:
    ctx.store.library_pick(WATCH_2, "pages", LIGHTS, on=True)
    summary = _ok(ctx, ctx.ws.ws_library_summary)
    assert set(summary) == {"pages", "status_pages", "menus", "picks"}
    assert summary["pages"][LIGHTS]["owners"] == [WATCH, WATCH_2]
    assert summary["pages"][LIGHTS]["item"]["name"] == "Lights"
    assert summary["pages"][HOME]["owners"] == [WATCH]
    assert summary["status_pages"][DOORS]["owners"] == [WATCH]
    assert summary["picks"][WATCH_2] == {"pages": [{"id": LIGHTS}]}


def test_summary_for_a_non_admin_names_only_their_devices(ctx) -> None:
    ctx.store.library_pick(WATCH_2, "pages", LIGHTS, on=True)
    ctx.store.panel_save(
        WATCH_2,
        "status_pages",
        {"schemaVersion": 1, "statusPages": [{"id": "BOB-STATUS", "name": "Bob's", "rows": []}]},
        base_revision=0,
    )
    summary = _ok(ctx, ctx.ws.ws_library_summary, ALICE)
    assert summary["pages"][LIGHTS]["owners"] == [WATCH]
    assert "BOB-STATUS" not in summary["status_pages"]
    assert set(summary["picks"]) == {WATCH}


def test_the_library_commands_answer_unavailable_before_the_integration_is_ready(ctx) -> None:
    ctx.hass.data = {}
    assert _codes(ctx, ctx.ws.ws_library_summary) == ["unavailable"]
    assert _codes(
        ctx, ctx.ws.ws_library_pick, owner_id=PHONE, kind="pages", item_id=HOME, on=True
    ) == ["unavailable"]


# ── library/item and library/item/save ───────────────────────────────────


def test_item_answers_a_document_of_its_kind_and_its_revision(ctx) -> None:
    page = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=LIGHTS)
    assert page == {
        "document": {"schemaVersion": 1, "pages": [{"id": LIGHTS, "name": "Lights", "items": []}]},
        "revision": 1,
        "device_kind": "watch",
        "page_id": LIGHTS,
    }
    status = _ok(ctx, ctx.ws.ws_library_item, kind="status_pages", item_id=DOORS)
    assert status["document"]["statusPages"] == [{"id": DOORS, "name": "Doors", "rows": []}]
    ctx.store.panel_save(WATCH, "menus", _menus(), base_revision=0)
    menu = _ok(ctx, ctx.ws.ws_library_item, kind="menus", item_id=_menu_of(ctx, WATCH))
    assert set(menu) == {"document", "revision", "name"}
    assert menu["document"]["quickAction"] == _menus()["quickAction"]
    assert menu["document"]["entityRadial"] == {}
    assert _codes(ctx, ctx.ws.ws_library_item, kind="pages", item_id="missing") == ["not_found"]
    assert _codes(ctx, ctx.ws.ws_library_item, kind="voice", item_id=LIGHTS) == ["invalid"]


def test_reading_an_item_says_when_the_caller_may_not_save_it(ctx) -> None:
    """Alice's page is on Bob's watch too: she reads it, and only an
    administrator may change it for both."""
    assert "editable" not in _ok(ctx, ctx.ws.ws_library_item, ALICE, kind="pages", item_id=LIGHTS)
    ctx.store.library_pick(WATCH_2, "pages", LIGHTS, on=True)
    assert _ok(ctx, ctx.ws.ws_library_item, ALICE, kind="pages", item_id=LIGHTS)["editable"] is False
    assert "editable" not in _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=LIGHTS)


def test_a_page_is_saved_only_by_a_panel_that_knows_its_kind(ctx) -> None:
    """A tab open since before the split still shows both screens. It never
    sends knows_kinds, and its save would put one kind's page on the other, so
    it is told to reload. A status page has no kind and saves as before."""
    item = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=LIGHTS)
    args = {
        "kind": "pages",
        "item_id": LIGHTS,
        "base_revision": item["revision"],
        "document": item["document"],
    }
    item["document"]["pages"][0]["name"] = "Lamps"
    for old in ({}, {"knows_screens": True}, {"knows_kinds": False}):
        refused = _run(ctx, ctx.ws.ws_library_item_save, **args, **old)
        [(_, code, message)] = refused.errors
        assert code == "invalid" and "reload the panel" in message
    assert ctx.store.library_item("pages", LIGHTS)["revision"] == item["revision"]
    after = _ok(ctx, ctx.ws.ws_library_item_save, **args, knows_kinds=True)
    assert after["revision"] == item["revision"] + 1

    status = _ok(ctx, ctx.ws.ws_library_item, kind="status_pages", item_id=DOORS)
    status["document"]["statusPages"][0]["name"] = "Gates"
    assert _ok(
        ctx, ctx.ws.ws_library_item_save, kind="status_pages", item_id=DOORS,
        base_revision=status["revision"], document=status["document"],
    )["revision"] == 2


def test_what_an_older_panel_sends_gets_past_home_assistants_own_check(ctx) -> None:
    """A tab open since 3.2.0 sends knows_screens with every save. Home
    Assistant refuses a key a command does not name before the command runs,
    in words nobody can use, and would keep out its menus and status pages."""
    known = {marker.args[0] for marker in ctx.ws.ws_library_item_save.schema}
    assert {"kind", "item_id", "base_revision", "document", "knows_screens"} <= known


def test_an_older_panel_is_told_to_reload_to_make_a_page(ctx) -> None:
    page = {"id": "NEW", "name": "New", "items": []}
    ask = {"kind": "pages", "document": {"schemaVersion": 1, "pages": [page]}}
    [(_, code, message)] = _run(ctx, ctx.ws.ws_library_item_create, **ask).errors
    assert code == "invalid" and "reload the panel" in message


def test_item_save_answers_the_new_revision_and_writes_the_pickers(ctx) -> None:
    ctx.store.library_pick(WATCH_2, "pages", LIGHTS, on=True)
    before = {o: ctx.store.get(o, "pages").revision for o in (WATCH, WATCH_2)}
    item = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=LIGHTS)
    item["document"]["pages"][0]["name"] = "Lamps"
    result = _ok(
        ctx,
        ctx.ws.ws_library_item_save,
        kind="pages",
        item_id=LIGHTS,
        base_revision=item["revision"],
        document=item["document"],
        knows_kinds=True,
    )
    assert result == {"revision": 2, "template_budget": {"used": 0, "limit": 100, "scope": "page"}}
    for owner in (WATCH, WATCH_2):
        record = ctx.store.get(owner, "pages")
        assert record.revision > before[owner]
        assert next(p for p in record.document["pages"] if p["id"] == LIGHTS)["name"] == "Lamps"
    summary = _ok(ctx, ctx.ws.ws_library_summary)
    assert summary["pages"][LIGHTS]["revision"] == 2
    assert summary["pages"][HOME]["revision"] == 1
    conflict = _run(
        ctx,
        ctx.ws.ws_library_item_save,
        kind="pages",
        item_id=LIGHTS,
        base_revision=1,
        document=item["document"],
        knows_kinds=True,
    )
    [(_, code, message)] = conflict.errors
    assert code == "conflict" and message.startswith("stored revision is 2,")
    assert _codes(
        ctx,
        ctx.ws.ws_library_item_save,
        kind="pages",
        item_id=LIGHTS,
        base_revision=2,
        document={"schemaVersion": 1, "pages": [{"id": HOME, "name": "Home", "items": []}]},
        knows_kinds=True,
    ) == ["invalid"]
    assert _codes(
        ctx,
        ctx.ws.ws_library_item_save,
        kind="pages",
        item_id="missing",
        base_revision=1,
        document=item["document"],
        knows_kinds=True,
    ) == ["not_found"]


def test_an_item_no_device_has_is_an_administrator_s_to_read_and_save(ctx) -> None:
    ctx.store.library_pick(WATCH, "pages", LIGHTS, on=False)
    item = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=LIGHTS)
    assert _codes(ctx, ctx.ws.ws_library_item, ALICE, kind="pages", item_id=LIGHTS) == [
        "unauthorized"
    ]
    save = {"kind": "pages", "item_id": LIGHTS, "base_revision": 1, "document": item["document"],
            "knows_kinds": True}
    assert _codes(ctx, ctx.ws.ws_library_item_save, ALICE, **save) == ["unauthorized"]
    item["document"]["pages"][0]["name"] = "Spare lights"
    revision = ctx.store.get(WATCH, "pages").revision
    assert _ok(ctx, ctx.ws.ws_library_item_save, **save) == {
        "revision": 2,
        "template_budget": {"used": 0, "limit": 100, "scope": "page"},
    }
    assert ctx.store.get(WATCH, "pages").revision == revision, "no record is written"


def test_a_non_admin_reads_and_saves_only_what_their_devices_have(ctx) -> None:
    assert _ok(ctx, ctx.ws.ws_library_item, ALICE, kind="pages", item_id=HOME)["revision"] == 1
    assert _codes(ctx, ctx.ws.ws_library_item, BOB, kind="pages", item_id=HOME) == ["unauthorized"]
    ctx.store.library_pick(WATCH_2, "pages", LIGHTS, on=True)
    item = ctx.store.library_item("pages", LIGHTS)
    save = {"kind": "pages", "item_id": LIGHTS, "base_revision": 1, "document": item["document"],
            "knows_kinds": True}
    # Bob's watch has Lights now, so Bob may read it, but a save writes
    # Alice's watch too.
    assert _ok(ctx, ctx.ws.ws_library_item, BOB, kind="pages", item_id=LIGHTS)["revision"] == 1
    assert _codes(ctx, ctx.ws.ws_library_item_save, BOB, **save) == ["unauthorized"]
    assert _codes(ctx, ctx.ws.ws_library_item_save, ALICE, **save) == ["unauthorized"]
    ctx.store.library_pick(WATCH_2, "pages", LIGHTS, on=False)
    assert _ok(ctx, ctx.ws.ws_library_item_save, ALICE, **save) == {
        "revision": 1,
        "template_budget": {"used": 0, "limit": 100, "scope": "page"},
    }


def test_the_item_commands_answer_unavailable_before_the_integration_is_ready(ctx) -> None:
    ctx.hass.data = {}
    assert _codes(ctx, ctx.ws.ws_library_item, kind="pages", item_id=HOME) == ["unavailable"]
    assert _codes(
        ctx,
        ctx.ws.ws_library_item_save,
        kind="pages",
        item_id=HOME,
        base_revision=1,
        document={"schemaVersion": 1, "pages": []},
    ) == ["unavailable"]


# ── looks for several tiles, and the home's own looks ────────────────────

_CORNERS = {"v": 1, "parts": {"icon": {"spot": "tl"}, "name": {"spot": "bl"}, "state": {"spot": "tr"}}}


def test_a_page_with_looks_is_saved_by_a_panel_that_knows_them_only(ctx) -> None:
    item = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=LIGHTS)
    page = item["document"]["pages"][0]
    page["styles"] = {"page": {"arrange": _CORNERS}}
    save = {"kind": "pages", "item_id": LIGHTS, "base_revision": item["revision"],
            "document": item["document"], "knows_kinds": True}
    assert _codes(ctx, ctx.ws.ws_library_item_save, **save) == ["invalid"]
    saved = _ok(ctx, ctx.ws.ws_library_item_save, **save, knows_styles=True)
    held = _ok(ctx, ctx.ws.ws_library_item, kind="pages", item_id=LIGHTS)
    assert held["document"]["pages"][0]["styles"] == page["styles"]
    # Now also when the older panel sends the page without them.
    del page["styles"]
    save["base_revision"] = saved["revision"]
    connection = _run(ctx, ctx.ws.ws_library_item_save, **save)
    assert connection.errors[0][1] == "invalid" and "reload the panel" in connection.errors[0][2]


def test_anyone_in_the_home_keeps_lists_and_deletes_its_looks(ctx) -> None:
    assert _ok(ctx, ctx.ws.ws_library_looks) == {"looks": []}
    first = _ok(ctx, ctx.ws.ws_library_looks_save, ALICE, arrange=_CORNERS)
    look = {"id": first["look"]["id"], "name": "My look 1", "arrange": _CORNERS}
    assert first == {"look": look, "looks": [look]}
    second = _ok(ctx, ctx.ws.ws_library_looks_save, BOB, name="Quiet", arrange={"v": 1})
    assert [entry["name"] for entry in second["looks"]] == ["My look 1", "Quiet"]
    assert _ok(ctx, ctx.ws.ws_library_looks_delete, BOB, look_id=look["id"]) == {
        "looks": [second["look"]]
    }
    assert _codes(ctx, ctx.ws.ws_library_looks_delete, look_id=look["id"]) == ["not_found"]
    assert _codes(ctx, ctx.ws.ws_library_looks_save, arrange={"v": 2}) == ["invalid"]
    ctx.hass.data = {}
    assert _codes(ctx, ctx.ws.ws_library_looks) == ["unavailable"]
    assert _codes(ctx, ctx.ws.ws_library_looks_save, arrange=_CORNERS) == ["unavailable"]
    assert _codes(ctx, ctx.ws.ws_library_looks_delete, look_id="x") == ["unavailable"]
