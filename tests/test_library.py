"""Pure tests for ``library.py``: one library, devices pick.

The module imports ``page_links`` from its package and nothing from Home
Assistant, so both are loaded from their files into a stand-in package.
"""

from __future__ import annotations

import copy
import importlib.util
import json
import sys
import types
from pathlib import Path

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_library_test_pkg"
_pkg = types.ModuleType(_PKG)
_pkg.__path__ = []
sys.modules[_PKG] = _pkg


def _load(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


_load("live_tiles")
page_links = _load("page_links")
_load("page_styles")
lib = _load("library")

_FRONTEND = Path(__file__).resolve().parents[1] / "frontend"

WATCH = "watch-A"
WATCH_2 = "watch-B"
WATCH_3 = "watch-C"
PHONE = "phone-1"
NAMES = {WATCH: "Jesse's Apple Watch", WATCH_2: "Chen's Apple Watch", WATCH_3: "Spare Watch", PHONE: "Jesse's iPhone"}
ORDER = [WATCH, WATCH_2, WATCH_3, PHONE]
KINDS = {WATCH: "watch", WATCH_2: "watch", WATCH_3: "watch", PHONE: "iphone"}

SYSTEM = "AAAAAAAA-0000-4000-8000-0000000000FF"
HOME = "AAAAAAAA-0000-4000-8000-000000000001"
LIGHTS = "AAAAAAAA-0000-4000-8000-000000000002"
SOLO = "AAAAAAAA-0000-4000-8000-000000000003"
DOORS = "BBBBBBBB-0000-4000-8000-000000000001"
STARTERS = [f"00000000-0000-0000-0000-00000000000{n}" for n in range(1, 6)]
STARTER = STARTERS[0]
LINK = "3f0c5b2a9d1e4c7f8a6b0d2e4f6a8c0e"
MENU_LINK = "9d1e3f0c5b2a4c7f8a6b0d2e4f6a8c0e"


def _tile(n: int, entity_id: str) -> dict:
    return {"id": f"T{n}", "entityId": entity_id}


def _pages(lights_name: str = "Lights", *, hidden: bool | None = True, link: str | None = None) -> dict:
    lights = {"id": LIGHTS, "name": lights_name, "items": [_tile(1, "light.a")]}
    if hidden is not None:
        lights["isHidden"] = hidden
    if link is not None:
        lights["linkId"] = link
    return {
        "schemaVersion": 1,
        "pages": [
            {"id": SYSTEM, "name": "Settings", "isSystemPage": True, "items": []},
            {
                "id": HOME,
                "name": "Home",
                "items": [_tile(1, f"page.{LIGHTS}"), _tile(2, f"status_page.{DOORS}"), _tile(3, f"status_page.{STARTER}")],
            },
            lights,
        ],
    }


def _status(doors_rows: int = 0, *, starter_name: str = "Batteries", doors_link: str | None = None) -> dict:
    starters = [
        {"id": sid, "name": starter_name if sid == STARTER else f"Starter {i}", "isSystemDefault": True, "rows": [], "rowStyle": "plain"}
        for i, sid in enumerate(STARTERS, start=1)
    ]
    doors = {"id": DOORS, "name": "Doors", "rows": [{"id": f"R{n}"} for n in range(doors_rows)]}
    if doors_link is not None:
        doors["linkId"] = doors_link
    return {"schemaVersion": 1, "statusPages": [*starters, doors]}


def _slot(n: int, action: dict) -> dict:
    return {"id": f"S{n}", "action": action, "isVisible": True, "position": "topLeft"}


def _menus(beam: str = "auroraWash", light: bool = True, links: dict | None = None) -> dict:
    doc = {
        "entityRadial": {
            "allSlots": [_slot(1, {"type": "assist"})],
            "lightInheritsAll": light,
            "lightSlots": [_slot(2, {"type": "navigateToPage", "pageId": LIGHTS})],
            "schemaVersion": 1,
        },
        "pageSwitcher": {"displayMode": "icon", "schemaVersion": 1},
        "quickAction": {
            "beamStyle": beam,
            "schemaVersion": 1,
            "slots": [
                _slot(1, {"type": "navigateToPage", "pageId": HOME}),
                _slot(2, {"type": "showStatusPage", "pageId": DOORS}),
                _slot(5, {"type": "speakPhrase", "phraseId": "P1"}),
            ],
        },
        "schemaVersion": 1,
    }
    if links:
        doc = page_links._with_key(doc, "linkIds", links)
    return doc


def _record(pages=None, status=None, menus=None, **more) -> dict:
    out = {}
    if pages is not None:
        out["pages"] = pages
    if status is not None:
        out["status_pages"] = status
    if menus is not None:
        out["menus"] = menus
    out.update(more)
    return out


def _strip(document: dict) -> dict:
    """A document less its link keys, as the apps send it."""
    out = {k: copy.deepcopy(v) for k, v in document.items() if k != "linkIds"}
    for key in ("pages", "statusPages"):
        if isinstance(out.get(key), list):
            out[key] = [{k: v for k, v in p.items() if k != "linkId"} for p in out[key]]
    return out


def _ids(document: dict, key: str = "pages") -> list[str]:
    return [p["id"] for p in document[key]]


def _page(document: dict, page_id: str, key: str = "pages") -> dict:
    return next(p for p in document[key] if p["id"].upper() == page_id.upper())


def _back(library: dict, owner: str, kind: str, document: dict, **more) -> lib.MapBack:
    return lib.map_back(library, owner, kind, document, device_kind=KINDS[owner], **more)


def _pick(library: dict, owner: str, *args) -> lib.Change:
    return lib.pick_page(library, owner, *args, device_kind=KINDS.get(owner, "watch"))


def _migrate(records: dict) -> lib.MigrationResult:
    before = copy.deepcopy(records)
    result = lib.migrate(records, ORDER, NAMES, KINDS)
    assert records == before, "migrate changed its input"
    return result


# ── migration: pages and status pages ────────────────────────────────────


def test_identical_copies_are_one_item_picked_by_both() -> None:
    records = {WATCH: _record(_pages(), _status()), WATCH_2: _record(_pages(hidden=False), _status())}
    result = _migrate(records)
    library = result.library
    assert sorted(library["pages"]) == sorted([HOME, LIGHTS])
    assert "isHidden" not in library["pages"][LIGHTS]
    assert sorted(library["status_pages"]) == sorted([*STARTERS, DOORS])
    assert library["picks"][WATCH]["pages"][2] == {"id": LIGHTS, "isHidden": True}
    assert library["picks"][WATCH_2]["pages"][2] == {"id": LIGHTS, "isHidden": False}
    assert library["picks"][WATCH]["pages"][0]["page"]["isSystemPage"] is True
    assert result.renamed == {}
    # Shared, but no record carries a link mark, so neither changes.
    assert result.changed == {}
    for owner in (WATCH, WATCH_2):
        built = lib.materialise(library, owner, "pages", records[owner]["pages"])
        assert built == records[owner]["pages"]


def test_one_device_alone_is_unchanged() -> None:
    records = {WATCH: _record(_pages(), _status(), _menus())}
    result = _migrate(records)
    assert result.changed == {}
    for kind in ("pages", "status_pages", "menus"):
        assert lib.materialise(result.library, WATCH, kind, records[WATCH][kind]) == records[WATCH][kind]


def test_linked_copies_are_one_item_even_when_they_differ() -> None:
    records = {
        WATCH: _record(_pages(link=LINK), _status()),
        WATCH_2: _record(_pages("Lights (stale)", link=LINK), _status()),
    }
    result = _migrate(records)
    assert result.library["pages"][LIGHTS]["name"] == "Lights"
    assert "linkId" not in result.library["pages"][LIGHTS]
    assert result.renamed == {}
    built = lib.materialise(result.library, WATCH_2, "pages", records[WATCH_2]["pages"])
    assert _page(built, LIGHTS)["name"] == "Lights"
    assert "linkId" not in _page(built, LIGHTS), "the old token is dropped, nothing in its place"
    assert result.changed == {WATCH: ["pages"], WATCH_2: ["pages"]}


def test_only_the_same_token_joins_a_differing_copy() -> None:
    other = _pages("Other lights", link=LINK)
    records = {WATCH: _record(_pages(link=LINK)), WATCH_2: _record(other)}
    result = _migrate(records)
    # Same id, other content, same token: still linked, so one item.
    assert len(result.library["pages"]) == 2
    records[WATCH_2]["pages"]["pages"][2]["linkId"] = "another"
    result = _migrate(records)
    assert len(result.library["pages"]) == 4
    assert set(result.renamed[WATCH_2]["pages"]) == {LIGHTS, HOME}


def test_a_taken_id_with_other_content_gets_a_new_id_and_its_references_follow() -> None:
    complication = {"name": "Lights", "openPageId": LIGHTS.lower(), "tapAction": {"type": "openPage"},
                    "elements": [{"kind": "tap", "payload": {"openPageId": HOME}}, {"kind": "text"}]}
    rooms = {"schemaVersion": 1, "roomQuickJumpFallbackPageId": LIGHTS,
             "roomQuickJumpMappings": {"kitchen": LIGHTS, "hall": "STAY_ON_CURRENT_PAGE"}}
    records = {
        WATCH: _record(_pages(), _status(), _menus()),
        WATCH_2: _record(_pages("Lamps"), _status(), _menus(), rooms=rooms),
    }
    result = _migrate(records)
    library = result.library
    new_lights = result.renamed[WATCH_2]["pages"][LIGHTS]
    # HOME on watch B was equal, but its tile now opens the new page, so it
    # is another page too.
    new_home = result.renamed[WATCH_2]["pages"][HOME]
    assert result.renamed[WATCH_2]["status_pages"] == {}
    assert library["pages"][LIGHTS]["name"] == "Lights"
    assert library["pages"][new_lights]["name"] == "Lamps"
    assert new_lights == new_lights.upper() and len(new_lights) == 36
    assert library["pages"][new_home]["items"][0]["entityId"] == f"page.{new_lights}"
    assert library["pages"][HOME]["items"][0]["entityId"] == f"page.{LIGHTS}"
    assert [p["id"] for p in library["picks"][WATCH_2]["pages"]] == [SYSTEM, new_home, new_lights]
    # Its menus open the new pages, so they are a menu of their own.
    menus_b = lib.materialise(library, WATCH_2, "menus", records[WATCH_2]["menus"])
    assert menus_b["quickAction"]["slots"][0]["action"]["pageId"] == new_home
    assert menus_b["entityRadial"]["lightSlots"][0]["action"]["pageId"] == new_lights
    assert "linkIds" not in menus_b
    assert len(library["menus"]) == 4
    # The rooms record is rewritten; the stay sentinel is left alone.
    assert result.rewritten[WATCH_2]["rooms"]["roomQuickJumpFallbackPageId"] == new_lights
    assert result.rewritten[WATCH_2]["rooms"]["roomQuickJumpMappings"] == {"kitchen": new_lights, "hall": "STAY_ON_CURRENT_PAGE"}
    assert result.changed[WATCH_2] == ["pages", "menus", "rooms"]
    # Status pages are still shared, A's pages and menus are its own: A's
    # records are left exactly as they were.
    assert WATCH not in result.changed
    # The complication report: the caller rewrites with the pages map.
    moved = lib.rename_complication(complication, result.renamed[WATCH_2]["pages"])
    assert moved["openPageId"] == new_lights
    assert moved["elements"][0]["payload"]["openPageId"] == new_home
    assert moved["elements"][1] == {"kind": "text"}
    assert lib.rename_complication(complication, {SOLO: "X"}) is None


def test_a_taken_status_page_id_rewrites_tiles_and_slots() -> None:
    records = {
        WATCH: _record(_pages(), _status(), _menus()),
        WATCH_2: _record(_pages(), _status(doors_rows=2), _menus()),
    }
    result = _migrate(records)
    new_doors = result.renamed[WATCH_2]["status_pages"][DOORS]
    assert set(result.renamed[WATCH_2]["pages"]) == {HOME}
    new_home = result.renamed[WATCH_2]["pages"][HOME]
    library = result.library
    assert len(library["status_pages"][new_doors]["rows"]) == 2
    assert library["pages"][new_home]["items"][1]["entityId"] == f"status_page.{new_doors}"
    # LIGHTS is still one page on both.
    assert lib.pickers(library, "pages")[LIGHTS] == [WATCH, WATCH_2]
    menus_b = lib.materialise(library, WATCH_2, "menus")
    assert menus_b["quickAction"]["slots"][1]["action"]["pageId"] == new_doors
    # The entity menus are still the same, so still one menu.
    assert library["picks"][WATCH_2]["menus"]["entity"] == library["picks"][WATCH]["menus"]["entity"]
    assert "linkIds" not in menus_b


def test_starters_on_three_devices() -> None:
    records = {
        WATCH: _record(status=_status()),
        WATCH_2: _record(status=_status()),
        WATCH_3: _record(status=_status(starter_name="Power")),
        PHONE: _record(status=_status(starter_name="Power")),
    }
    result = _migrate(records)
    library = result.library
    # The common case: the five starters, picked by every device that had
    # them the same.
    for sid in STARTERS[1:]:
        assert lib.pickers(library, "status_pages")[sid] == sorted(ORDER)
    assert lib.pickers(library, "status_pages")[STARTER] == [WATCH, WATCH_2]
    fork = result.renamed[WATCH_3]["status_pages"][STARTER]
    # The phone's copy is the same as watch C's: one new item, not two.
    assert result.renamed[PHONE]["status_pages"] == {STARTER: fork}
    assert lib.pickers(library, "status_pages")[fork] == sorted([PHONE, WATCH_3])
    assert library["status_pages"][fork]["isSystemDefault"] is True
    assert len(library["status_pages"]) == 7


def test_picks_keep_each_device_s_order_and_hidden_state() -> None:
    mine = _pages()
    theirs = _pages(hidden=None)
    theirs["pages"].reverse()
    records = {WATCH: _record(mine), WATCH_2: _record(theirs)}
    result = _migrate(records)
    assert [p["id"] for p in result.library["picks"][WATCH_2]["pages"]] == [LIGHTS, HOME, SYSTEM]
    assert result.library["picks"][WATCH_2]["pages"][0] == {"id": LIGHTS}
    built = lib.materialise(result.library, WATCH_2, "pages", theirs)
    assert _ids(built) == [LIGHTS, HOME, SYSTEM]
    assert "isHidden" not in built["pages"][0]


def test_ids_differing_only_in_case_are_one_item() -> None:
    lower = _pages()
    lower["pages"][2]["id"] = LIGHTS.lower()
    result = _migrate({WATCH: _record(_pages()), WATCH_2: _record(lower)})
    assert sorted(result.library["pages"]) == sorted([HOME, LIGHTS])
    assert result.renamed == {}


# ── migration: menus ─────────────────────────────────────────────────────


def test_identical_menus_are_one_menu_of_each_kind() -> None:
    records = {WATCH: _record(menus=_menus()), WATCH_2: _record(menus=_menus())}
    result = _migrate(records)
    menus = result.library["menus"]
    assert sorted(m["name"] for m in menus.values()) == ["Anywhere menu", "Entity quick menu"]
    anywhere = result.library["picks"][WATCH]["menus"]["anywhere"]
    assert menus[anywhere]["kind"] == "anywhere"
    assert set(menus[anywhere]["sections"]) == {"quickAction", "pageSwitcher"}
    assert result.library["picks"][WATCH_2]["menus"] == result.library["picks"][WATCH]["menus"]
    built = lib.materialise(result.library, WATCH, "menus", records[WATCH]["menus"])
    assert built == records[WATCH]["menus"], "one menu on both, and no link marks"
    assert result.changed == {}


def test_differing_menus_are_named_after_their_first_device() -> None:
    records = {
        WATCH: _record(menus=_menus()),
        WATCH_2: _record(menus=_menus(beam="plain")),
        WATCH_3: _record(menus=_menus(beam="plain", light=False)),
    }
    result = _migrate(records)
    names = {m["name"] for m in result.library["menus"].values() if m["kind"] == "anywhere"}
    assert names == {"Jesse's Apple Watch's menu", "Chen's Apple Watch's menu"}
    entity = {m["name"] for m in result.library["menus"].values() if m["kind"] == "entity"}
    assert entity == {"Jesse's Apple Watch's menu", "Spare Watch's menu"}
    picks = result.library["picks"]
    assert picks[WATCH_2]["menus"]["anywhere"] == picks[WATCH_3]["menus"]["anywhere"]
    assert picks[WATCH]["menus"]["entity"] == picks[WATCH_2]["menus"]["entity"]


def test_linked_menus_are_one_menu_and_drop_the_old_token() -> None:
    records = {
        WATCH: _record(menus=_menus(links={"anywhere": MENU_LINK})),
        WATCH_2: _record(menus=_menus(beam="stale", links={"anywhere": MENU_LINK})),
    }
    result = _migrate(records)
    anywhere = result.library["picks"][WATCH]["menus"]["anywhere"]
    assert result.library["picks"][WATCH_2]["menus"]["anywhere"] == anywhere
    assert result.library["menus"][anywhere]["sections"]["quickAction"]["beamStyle"] == "auroraWash"
    assert result.library["menus"][anywhere]["name"] == "Anywhere menu"
    built = lib.materialise(result.library, WATCH_2, "menus", records[WATCH_2]["menus"])
    assert built["quickAction"]["beamStyle"] == "auroraWash"
    assert "linkIds" not in built
    assert MENU_LINK not in json.dumps(result.library)


def test_a_linked_menu_whose_slots_follow_a_fork_is_not_joined_by_its_token() -> None:
    """Both watches carry one old token on the Entity quick menu, whose
    light slot opens Lights. The second watch's Lights differs and was never
    linked (a fan-out that failed on a cap), so it forks and that watch's
    slot is rewritten to the fork. Joining by the token would throw that
    rewrite away and leave its slot on the first watch's Lights, which it
    does not pick."""
    records = {
        WATCH: _record(_pages(), menus=_menus(links={"entity": MENU_LINK})),
        WATCH_2: _record(_pages("Other lights"), menus=_menus(links={"entity": MENU_LINK})),
    }
    result = _migrate(records)
    fork = result.renamed[WATCH_2]["pages"][LIGHTS]
    picks = result.library["picks"]
    assert picks[WATCH]["menus"]["entity"] != picks[WATCH_2]["menus"]["entity"]
    mine = result.library["menus"][picks[WATCH_2]["menus"]["entity"]]
    assert mine["sections"]["entityRadial"]["lightSlots"][0]["action"]["pageId"] == fork
    theirs = result.library["menus"][picks[WATCH]["menus"]["entity"]]
    assert theirs["sections"]["entityRadial"]["lightSlots"][0]["action"]["pageId"] == LIGHTS
    # The Anywhere menu, whose slots open Home, is rewritten too (Home's
    # tile opens Lights, so Home forked); it is not joined either.
    assert picks[WATCH]["menus"]["anywhere"] != picks[WATCH_2]["menus"]["anywhere"]


# ── materialise ──────────────────────────────────────────────────────────


def test_migrate_then_materialise_gives_back_every_record_less_its_old_link_keys() -> None:
    records = {
        WATCH: _record(_pages(link=LINK), _status(doors_link=LINK), _menus(links={"anywhere": MENU_LINK})),
        WATCH_2: _record(_pages(hidden=False, link=LINK), _status(doors_link=LINK), _menus(links={"anywhere": MENU_LINK})),
        WATCH_3: _record(_pages(hidden=None), _status(), _menus(light=False)),
        PHONE: _record(_pages(), _status()),
    }
    records[WATCH_3]["menus"]["futureKey"] = {"kept": True}
    result = _migrate(records)
    assert result.renamed == {}
    for owner, held in records.items():
        for kind, record in held.items():
            built = lib.materialise(result.library, owner, kind, record)
            assert built == _strip(record), (owner, kind)
    built = lib.materialise(result.library, WATCH_3, "menus", records[WATCH_3]["menus"])
    assert list(built)[-1] == "futureKey"
    # The watches share HOME and LIGHTS; the iPhone has its own of both,
    # under the same page ids. Every device shares DOORS.
    who = lib.pickers(result.library, "pages")
    assert (who[HOME], who[LIGHTS]) == ([WATCH, WATCH_2, WATCH_3], [WATCH, WATCH_2, WATCH_3])
    phone = [lib.find_page(result.library, "iphone", page_id) for page_id in (HOME, LIGHTS)]
    assert [who[item_id] for item_id in phone] == [[PHONE], [PHONE]]
    assert lib.pickers(result.library, "status_pages")[DOORS] == sorted(ORDER)
    assert result.changed == {
        WATCH: ["status_pages", "pages", "menus"],
        WATCH_2: ["status_pages", "pages", "menus"],
    }, "only the records that carried a link key"


def test_materialise_writes_no_link_keys_on_a_shared_page_or_menu() -> None:
    library = _shared()
    assert lib.pickers(library, "pages")[LIGHTS] == [WATCH, WATCH_2]
    for owner in (WATCH, WATCH_2):
        for kind, key in (("pages", "pages"), ("status_pages", "statusPages")):
            built = lib.materialise(library, owner, kind)
            assert all("linkId" not in page for page in built[key]), (owner, kind)
        assert "linkIds" not in lib.materialise(library, owner, "menus")
    # A template that still carries them (an old record, an old panel save)
    # gives a record without them.
    template = _menus(links={"anywhere": "stale", "entity": "stale"})
    assert lib.materialise(library, WATCH, "menus", template) == _menus()
    pages = _pages(link=LIGHTS)
    assert lib.materialise(library, WATCH, "pages", pages) == _pages()


def test_materialise_is_none_for_an_owner_with_no_picks_of_the_kind() -> None:
    result = _migrate({WATCH: _record(_pages())})
    assert lib.materialise(result.library, WATCH, "menus") is None
    assert lib.materialise(result.library, PHONE, "pages") is None
    built = lib.materialise(result.library, WATCH, "pages")
    assert built == _pages()


def test_materialise_without_a_template_writes_sorted_menus() -> None:
    result = _migrate({WATCH: _record(menus=_menus())})
    assert lib.materialise(result.library, WATCH, "menus") == _menus()


# ── map_back ─────────────────────────────────────────────────────────────


def _shared() -> dict:
    """Watches A and B with the same pages, status pages and menus, and the
    phone with its own pages."""
    phone_pages = {"schemaVersion": 1, "pages": [{"id": SOLO, "name": "Solo", "items": []}]}
    records = {
        WATCH: _record(_pages(), _status(), _menus()),
        WATCH_2: _record(_pages(), _status(), _menus()),
        PHONE: _record(phone_pages),
    }
    return _migrate(records).library


def test_a_page_edit_reaches_every_device_that_picks_it() -> None:
    library = _shared()
    before = copy.deepcopy(library)
    saved = _strip(lib.materialise(library, WATCH, "pages"))
    saved["pages"][2]["name"] = "Lamps"
    result = _back(library, WATCH, "pages", saved)
    assert library == before, "map_back changed its input"
    assert result.library["pages"][LIGHTS]["name"] == "Lamps"
    # Watch A's record is what it sent; watch B, which has Lights too, changes.
    assert result.touched == {WATCH_2: ["pages"]}
    assert _page(lib.materialise(result.library, WATCH_2, "pages"), LIGHTS)["name"] == "Lamps"
    assert result.renamed == {}


def test_a_save_equal_to_the_record_touches_no_one() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH, "pages")
    assert _back(library, WATCH, "pages", saved).touched == {}
    # The same save still carrying old link keys (one naming another page)
    # only touches the saver, whose record drops them; nothing else moves.
    stale = copy.deepcopy(saved)
    _page(stale, LIGHTS)["linkId"] = LIGHTS
    _page(stale, HOME)["linkId"] = LINK
    result = _back(library, WATCH, "pages", stale)
    assert result.touched == {WATCH: ["pages"]}
    assert result.library == library
    assert lib.materialise(result.library, WATCH, "pages", stale) == saved


def test_hiding_a_page_is_the_device_s_own() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH_2, "pages")
    saved["pages"][2]["isHidden"] = False
    result = _back(library, WATCH_2, "pages", saved)
    # Only the saver's record changes, and it is exactly what it saved.
    assert result.touched == {}
    assert lib.materialise(result.library, WATCH_2, "pages", saved) == saved
    assert result.library["picks"][WATCH]["pages"][2] == {"id": LIGHTS, "isHidden": True}
    assert result.library["picks"][WATCH_2]["pages"][2] == {"id": LIGHTS, "isHidden": False}


def test_a_save_that_drops_a_page_drops_the_pick_only() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH, "pages")
    saved["pages"] = [p for p in saved["pages"] if p["id"] != LIGHTS]
    result = _back(library, WATCH, "pages", saved)
    assert LIGHTS in result.library["pages"]
    assert [p["id"] for p in result.library["picks"][WATCH]["pages"]] == [SYSTEM, HOME]
    # Watch B, now alone with it, is not touched.
    assert result.touched == {}
    assert lib.pickers(result.library, "pages")[LIGHTS] == [WATCH_2]


def test_a_save_that_adds_a_new_id_makes_an_item() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH, "pages")
    saved["pages"].insert(1, {"id": "CCCCCCCC-0000-4000-8000-000000000001", "name": "New", "items": []})
    result = _back(library, WATCH, "pages", saved)
    assert result.library["pages"]["CCCCCCCC-0000-4000-8000-000000000001"]["name"] == "New"
    assert result.library["picks"][WATCH]["pages"][1] == {"id": "CCCCCCCC-0000-4000-8000-000000000001"}
    assert result.touched == {}


def test_a_save_that_adds_another_device_s_page_shares_it() -> None:
    library = _shared()
    mine = {"id": "CCCCCCCC-0000-4000-8000-000000000002", "name": "Mine", "items": []}
    library = _back(library, WATCH_3, "pages", {"schemaVersion": 1, "pages": [mine]}).library
    saved = lib.materialise(library, WATCH, "pages")
    saved["pages"].append(mine)
    result = _back(library, WATCH, "pages", saved)
    assert lib.pickers(result.library, "pages")[mine["id"]] == [WATCH, WATCH_3]
    assert result.touched == {}, "the other watch's record is as it was"


def test_a_save_that_names_an_iphone_s_page_makes_the_watch_s_own() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH, "pages")
    saved["pages"].append({"id": SOLO, "name": "Solo on the watch", "items": []})
    result = _back(library, WATCH, "pages", saved)
    assert result.renamed == {}, "the id is free on a watch"
    assert lib.pickers(result.library, "pages")[SOLO] == [PHONE]
    mine = lib.find_page(result.library, "watch", SOLO)
    assert mine != SOLO and lib.pickers(result.library, "pages")[mine] == [WATCH]
    assert result.library["pages"][SOLO]["name"] == "Solo"
    assert result.touched == {}, "the phone's record is as it was"


def test_a_status_pages_save_maps_back_the_same_way() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH, "status_pages")
    _page(saved, DOORS, "statusPages")["rows"] = [{"id": "R1"}]
    saved["statusPages"] = [p for p in saved["statusPages"] if p["id"] != STARTERS[4]]
    result = _back(library, WATCH, "status_pages", saved)
    assert result.library["status_pages"][DOORS]["rows"] == [{"id": "R1"}]
    assert STARTERS[4] in result.library["status_pages"]
    assert result.touched == {WATCH_2: ["status_pages"]}


def test_a_menus_save_updates_the_picked_menus_for_everyone() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH, "menus")
    saved["quickAction"]["beamStyle"] = "plain"
    result = _back(library, WATCH, "menus", saved)
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    assert result.library["menus"][anywhere]["sections"]["quickAction"]["beamStyle"] == "plain"
    assert result.touched == {WATCH_2: ["menus"]}
    assert len(result.library["menus"]) == 2


def test_a_menus_save_with_no_pick_makes_menus_and_picks_them() -> None:
    library = _shared()
    result = _back(library, PHONE, "menus", _menus(beam="phone"), owner_name="Jesse's iPhone")
    picks = result.library["picks"][PHONE]["menus"]
    assert set(picks) == {"anywhere", "entity"}
    assert picks["anywhere"] not in library["menus"]
    assert result.library["menus"][picks["anywhere"]]["name"] == "Jesse's iPhone's menu"
    assert result.library["menus"][picks["anywhere"]]["sections"]["quickAction"]["beamStyle"] == "phone"
    assert result.touched == {}
    assert lib.materialise(result.library, PHONE, "menus", _menus(beam="phone")) == _menus(beam="phone")


def test_a_menus_save_ignores_link_ids_it_carries() -> None:
    library = _shared()
    saved = lib.materialise(library, WATCH, "menus")
    saved["linkIds"] = {"anywhere": "something-else"}
    result = _back(library, WATCH, "menus", saved)
    assert result.library == library
    assert result.touched == {WATCH: ["menus"]}


def test_a_first_record_with_another_starter_forks_with_fork_conflicts() -> None:
    library = _shared()
    upload = _status(starter_name="Power")
    plain = _back(library, PHONE, "status_pages", upload)
    # Without it, the upload is an edit of the shared starter.
    assert plain.library["status_pages"][STARTER]["name"] == "Power"
    assert plain.touched == {WATCH: ["status_pages"], WATCH_2: ["status_pages"]}
    forked = _back(library, PHONE, "status_pages", upload, fork_conflicts=True)
    new = forked.renamed["status_pages"][STARTER]
    assert forked.library["status_pages"][STARTER]["name"] == "Batteries"
    assert forked.library["status_pages"][new]["name"] == "Power"
    assert forked.library["picks"][PHONE]["status_pages"][0]["id"] == new
    assert WATCH not in forked.touched and WATCH_2 not in forked.touched
    assert forked.touched[PHONE] == ["status_pages"]


def test_fork_conflicts_rewrites_the_owner_s_shared_pages_as_its_own_copies() -> None:
    library = _shared()
    # Watch C picks the shared pages first, then uploads other starters.
    library = _back(library, WATCH_3, "pages", lib.materialise(library, WATCH, "pages")).library
    result = _back(library, WATCH_3, "status_pages", _status(starter_name="Power"), fork_conflicts=True)
    new_starter = result.renamed["status_pages"][STARTER]
    new_home = result.renamed["pages"][HOME]
    lib_after = result.library
    assert lib_after["pages"][HOME]["items"][2]["entityId"] == f"status_page.{STARTER}"
    assert lib_after["pages"][new_home]["items"][2]["entityId"] == f"status_page.{new_starter}"
    assert lib.pickers(lib_after, "pages")[HOME] == [WATCH, WATCH_2]
    assert lib.pickers(lib_after, "pages")[LIGHTS] == [WATCH, WATCH_2, WATCH_3]
    assert result.touched == {WATCH_3: ["status_pages", "pages"]}


def test_map_back_refuses_what_is_not_a_library_kind() -> None:
    with pytest.raises(lib.LibraryError) as err:
        _back(lib.empty_library(), WATCH, "voice", {})
    assert err.value.code == "invalid"


# ── pick helpers ─────────────────────────────────────────────────────────


def test_pick_page_appends_with_reach_and_takes_off() -> None:
    library = _shared()
    pages, status = lib.reach(library, [HOME], "watch")
    assert pages == [HOME, LIGHTS]
    assert sorted(status) == sorted([DOORS, STARTER])
    assert lib.reach(library, [HOME], "iphone") == ([], []), "the iPhone has no such page"
    library = _pick(library, WATCH_3, "pages", LIGHTS, True).library
    result = _pick(library, WATCH_3, "pages", HOME.lower(), True, status)
    assert [p["id"] for p in result.library["picks"][WATCH_3]["pages"]] == [LIGHTS, HOME]
    assert sorted(p["id"] for p in result.library["picks"][WATCH_3]["status_pages"]) == sorted([DOORS, STARTER])
    assert result.touched == {WATCH_3: ["status_pages", "pages"]}, "only the device ticked"
    again = _pick(result.library, WATCH_3, "pages", HOME, True)
    assert again.touched == {} and again.library == result.library
    off = _pick(result.library, WATCH_3, "pages", HOME, False)
    assert [p["id"] for p in off.library["picks"][WATCH_3]["pages"]] == [LIGHTS]
    assert HOME in off.library["pages"]
    assert off.touched == {WATCH_3: ["pages"]}
    with pytest.raises(lib.LibraryError) as err:
        _pick(library, PHONE, "pages", SYSTEM, True)
    assert err.value.code == "not_found"


def test_untick_on_an_unknown_owner_adds_no_owner() -> None:
    library = _shared()
    result = _pick(library, "watch-Z", "pages", HOME, False)
    assert "watch-Z" not in result.library["picks"]


def test_pick_copy_and_rename_menus() -> None:
    library = _shared()
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    entity = library["picks"][WATCH]["menus"]["entity"]
    copied = lib.copy_menu(library, WATCH_2, "anywhere", "Chen's menu")
    assert copied.library["menus"][copied.id]["name"] == "Chen's menu"
    assert copied.library["picks"][WATCH_2]["menus"]["anywhere"] == copied.id
    assert copied.touched == {}, "the same sections, so no record changes"
    assert "linkIds" not in lib.materialise(copied.library, WATCH, "menus")
    back = lib.pick_menu(copied.library, WATCH_2, "anywhere", anywhere)
    assert back.library["picks"][WATCH_2]["menus"]["anywhere"] == anywhere
    renamed = lib.rename_menu(back.library, copied.id, "  Spare  ")
    assert renamed["menus"][copied.id]["name"] == "Spare"
    with pytest.raises(lib.LibraryError) as err:
        lib.pick_menu(library, WATCH, "anywhere", entity)
    assert err.value.code == "invalid"
    with pytest.raises(lib.LibraryError) as err:
        lib.pick_menu(library, WATCH, "anywhere", "nope")
    assert err.value.code == "not_found"
    with pytest.raises(lib.LibraryError) as err:
        lib.copy_menu(library, PHONE, "anywhere", "Phone")
    assert err.value.code == "not_found"
    with pytest.raises(lib.LibraryError) as err:
        lib.rename_menu(library, anywhere, " ")
    assert err.value.code == "invalid"


def test_delete_a_page_clears_picks_and_slots_and_keeps_tiles() -> None:
    library = _shared()
    result = lib.delete_item(library, "pages", LIGHTS)
    assert LIGHTS not in result.library["pages"]
    for owner in (WATCH, WATCH_2):
        assert LIGHTS not in [p["id"] for p in result.library["picks"][owner]["pages"]]
    entity = result.library["menus"][library["picks"][WATCH]["menus"]["entity"]]
    assert entity["sections"]["entityRadial"]["lightSlots"] == []
    assert result.library["pages"][HOME]["items"][0]["entityId"] == f"page.{LIGHTS}"
    assert result.touched == {WATCH: ["pages", "menus"], WATCH_2: ["pages", "menus"]}
    cleared = lib.delete_item(library, "pages", LIGHTS, clear_tiles=True)
    assert [t["id"] for t in cleared.library["pages"][HOME]["items"]] == ["T2", "T3"]


def test_delete_a_status_page_clears_its_status_slots() -> None:
    library = _shared()
    result = lib.delete_item(library, "status_pages", DOORS)
    anywhere = result.library["menus"][library["picks"][WATCH]["menus"]["anywhere"]]
    assert [s["id"] for s in anywhere["sections"]["quickAction"]["slots"]] == ["S1", "S5"]
    assert result.library["pages"][HOME]["items"][1]["entityId"] == f"status_page.{DOORS}"


def test_a_menu_in_use_is_not_deleted() -> None:
    library = _shared()
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    with pytest.raises(lib.LibraryError) as err:
        lib.delete_item(library, "menus", anywhere)
    assert err.value.code == "in_use"
    copied = lib.copy_menu(library, WATCH, "anywhere", "Mine")
    copied = lib.copy_menu(copied.library, WATCH_2, "anywhere", "Theirs")
    result = lib.delete_item(copied.library, "menus", anywhere)
    assert anywhere not in result.library["menus"]
    assert result.touched == {}
    with pytest.raises(lib.LibraryError) as err:
        lib.delete_item(library, "pages", "nope")
    assert err.value.code == "not_found"


def test_the_menu_page_actions_are_the_tables_page_payloads() -> None:
    table = json.loads((_FRONTEND / "src" / "watch-menus" / "menu-actions.json").read_text())
    wanted = {
        action["raw"]: (spec["key"], spec["target"])
        for action in table["actions"]
        for spec in action.get("payload", [])
        if spec.get("type") == "uuid" and spec.get("target") in ("page", "statusPage")
    }
    kinds = {"pages": "page", "status_pages": "statusPage"}
    assert {
        action: (lib._MENU_PAGE_KEY, kinds[kind]) for kind, action in lib._MENU_ACTIONS.items()
    } == wanted


def test_menu_targets_walks_every_slot_list_of_the_units_asked() -> None:
    menus = _menus()
    assert lib.menu_targets(menus) == ([HOME, LIGHTS], [DOORS])
    assert lib.menu_targets(menus, ["anywhere"]) == ([HOME], [DOORS])
    radial = menus["entityRadial"]
    radial["entityOverrides"] = {
        "climate.hallway": [_slot(3, {"type": "showStatusPage", "pageId": STARTER})]
    }
    radial["allSlots"].append(_slot(4, {"type": "navigateToPage", "pageId": LIGHTS.lower()}))
    radial["allSlots"].append(_slot(5, {"type": "showStatusPage"}))
    assert lib.menu_targets(menus, ["entity"]) == ([LIGHTS.lower()], [STARTER]), "each id once"
    assert lib.menu_targets(menus) == ([HOME, LIGHTS.lower()], [DOORS, STARTER])
    assert lib.menu_targets(None) == ([], [])


def test_create_menu_makes_a_menu_no_one_picks() -> None:
    library = _shared()
    before = copy.deepcopy(library)
    sections = {"quickAction": {"slots": []}, "pageSwitcher": {"displayMode": "name"}}
    made = lib.create_menu(library, "anywhere", "  Guest menu ", sections)
    assert library == before, "create_menu changed its input"
    assert made.touched == {}
    assert made.library["menus"][made.id] == {
        "name": "Guest menu",
        "kind": "anywhere",
        "sections": sections,
    }
    assert lib.pickers(made.library, "menus")[made.id] == []
    sections["quickAction"]["slots"].append({"id": "S1"})
    assert made.library["menus"][made.id]["sections"]["quickAction"]["slots"] == [], "a copy"
    for unit, name, bad in (
        ("both", "Menu", {}),
        ("entity", " ", {"entityRadial": {}}),
        ("entity", "Menu", {"entityRadial": {}, "pageSwitcher": {}}),
        ("anywhere", "Menu", {"quickAction": {}}),
        ("anywhere", "Menu", {"quickAction": {}, "pageSwitcher": []}),
    ):
        with pytest.raises(lib.LibraryError) as err:
            lib.create_menu(library, unit, name, bad)
        assert err.value.code == "invalid", (unit, name, bad)


def test_copy_picks_adds_what_the_target_lacks() -> None:
    library = _pick(_shared(), WATCH_3, "pages", LIGHTS, True).library
    result = lib.copy_picks(library, WATCH, WATCH_3, ["pages", "status_pages", "menus"])
    spare = result.library["picks"][WATCH_3]
    assert spare["pages"] == [{"id": LIGHTS}, {"id": HOME}], "what it had stays as it was"
    assert len(spare["status_pages"]) == 6
    assert spare["menus"] == library["picks"][WATCH]["menus"]
    assert result.touched[WATCH_3] == ["status_pages", "pages", "menus"]
    fresh = lib.copy_picks(_shared(), WATCH, WATCH_3, ["pages"])
    assert fresh.library["picks"][WATCH_3]["pages"][1] == {"id": LIGHTS, "isHidden": True}
    # The menus stay shared; a caller that wants them its own copies them.
    own = lib.copy_menu(result.library, WATCH_3, "anywhere", "Spare menu")
    assert own.library["menus"][own.id]["sections"] == result.library["menus"][spare["menus"]["anywhere"]]["sections"]


def test_move_and_forget() -> None:
    library = _shared()
    moved = lib.move_picks(library, WATCH_2, WATCH_3, ["pages", "menus"], device_kind="watch")
    assert WATCH_2 not in moved.library["picks"]
    assert moved.library["picks"][WATCH_3]["pages"] == library["picks"][WATCH_2]["pages"]
    assert "status_pages" not in moved.library["picks"][WATCH_3]
    # Watch A, which shared everything with B, is not touched.
    assert WATCH not in moved.touched
    gone = lib.forget(library, WATCH_2)
    assert gone.touched == {WATCH_2: ["status_pages", "pages", "menus"]}
    assert HOME in gone.library["pages"]
    assert lib.materialise(gone.library, WATCH, "pages") == lib.materialise(_migrate({WATCH: _record(_pages())}).library, WATCH, "pages")


# ── the stored shape ─────────────────────────────────────────────────────


def test_validate_library_round_trips_and_drops_junk() -> None:
    library = _shared()
    assert lib.validate_library(json.loads(json.dumps(library))) == library
    assert lib.validate_library(None) == lib.empty_library()
    raw = copy.deepcopy(library)
    raw["pages"]["x"] = {"name": "no id"}
    raw["pages"]["dup"] = {"id": HOME.lower(), "name": "dup"}
    raw["pages"]["sys"] = {"id": "S", "isSystemPage": True}
    raw["menus"]["bad"] = {"name": "Bad", "kind": "nowhere", "sections": {}}
    raw["menus"]["half"] = {"kind": "entity", "sections": {"entityRadial": {}, "quickAction": {}}}
    raw["picks"][WATCH]["pages"].append({"id": "missing"})
    raw["picks"][WATCH]["pages"].append({"id": HOME.lower(), "isHidden": True})
    raw["picks"][WATCH]["menus"]["anywhere"] = "half"
    raw["picks"][""] = {}
    raw["hashes"] = {WATCH: {"pages": "abc", "menus": 3}}
    clean = lib.validate_library(raw)
    assert set(clean["pages"]) == {HOME, LIGHTS, SOLO}
    assert set(clean["menus"]) == set(library["menus"]) | {"half"}
    assert clean["menus"]["half"] == {"name": "Entity quick menu", "kind": "entity", "sections": {"entityRadial": {}}}
    assert clean["picks"][WATCH]["pages"] == library["picks"][WATCH]["pages"]
    assert "anywhere" not in clean["picks"][WATCH]["menus"]
    assert "" not in clean["picks"]
    assert clean["hashes"] == {WATCH: {"pages": "abc"}}
    raw["revisions"] = {WATCH: {"pages": 4, "menus": "4", "status_pages": True}, PHONE: []}
    raw["renames"] = {WATCH: {"pages": {HOME: "NEW", "": "X", "Y": 3}}, PHONE: {"pages": {}}}
    clean = lib.validate_library(raw)
    assert clean["revisions"] == {WATCH: {"pages": 4}}
    assert clean["renames"] == {WATCH: {"pages": {HOME: "NEW"}, "status_pages": {}}}
    assert lib.validate_library(json.loads(json.dumps(clean))) == clean


def test_renames_are_held_per_owner_and_follow_a_later_rename() -> None:
    library = lib.hold_renames(lib.empty_library(), WATCH, {"status_pages": {STARTER: "S1"}})
    library = lib.hold_renames(library, WATCH, {"status_pages": {"s1": "S2"}, "pages": {HOME: "H"}})
    assert lib.held_renames(library, WATCH) == {
        "pages": {HOME: "H"},
        "status_pages": {STARTER: "S2", "s1": "S2"},
    }
    assert lib.held_renames(library, PHONE) == {"pages": {}, "status_pages": {}}
    assert lib.hold_renames(library, PHONE, {}) == library
    moved = lib.move_picks(library, WATCH, WATCH_3, [], device_kind="watch").library
    assert WATCH not in moved["renames"]
    assert lib.held_renames(moved, WATCH_3) == lib.held_renames(library, WATCH)
    assert WATCH not in lib.forget(library, WATCH).library["renames"]


def test_no_function_changes_the_library_it_is_given() -> None:
    library = _shared()
    before = copy.deepcopy(library)
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    _pick(library, WATCH_3, "pages", HOME, True, [DOORS])
    _pick(library, WATCH, "pages", HOME, False)
    lib.pick_menu(library, PHONE, "anywhere", anywhere)
    lib.copy_menu(library, WATCH, "anywhere", "Copy")
    lib.rename_menu(library, anywhere, "Renamed")
    lib.delete_item(library, "pages", LIGHTS, clear_tiles=True)
    lib.delete_item(library, "status_pages", DOORS)
    lib.copy_picks(library, WATCH, WATCH_3, ["pages", "status_pages", "menus"])
    lib.copy_to_kind(library, HOME, "iphone", "Home on the iPhone")
    lib.create_item(library, "pages", {"id": HOME, "items": []}, device_kind="iphone")
    lib.replace_item(library, "pages", HOME, {**library["pages"][HOME], "name": "X"}, knows_kinds=True)
    lib.move_picks(library, WATCH, WATCH_3, ["pages"], device_kind="watch")
    lib.forget(library, WATCH)
    _back(library, WATCH, "menus", _menus(beam="x"))
    _back(library, PHONE, "status_pages", _status(starter_name="Power"), fork_conflicts=True)
    lib.materialise(library, WATCH, "pages", _pages())
    lib.hold_renames(library, WATCH, {"pages": {HOME: "NEW"}})
    assert library == before


def test_rename_refs_leaves_other_kinds_and_tiles_alone() -> None:
    doc = _pages()
    out = lib.rename_refs("pages", doc, {LIGHTS: "NEW"})
    assert doc == _pages()
    assert out["pages"][1]["items"][0]["entityId"] == "page.NEW"
    assert out["pages"][1]["items"][1]["entityId"] == f"status_page.{DOORS}"
    assert out["pages"][2]["id"] == "NEW"
    assert lib.rename_refs("voice", {"phrases": []}, {LIGHTS: "NEW"}) == {"phrases": []}


# ── each item's own revision ─────────────────────────────────────────────


def _revs(library: dict, kind: str) -> dict:
    return library["item_revisions"][kind]


def test_every_item_starts_at_revision_one() -> None:
    library = _shared()
    for kind in ("pages", "status_pages", "menus"):
        assert set(_revs(library, kind)) == set(library[kind])
        assert set(_revs(library, kind).values()) == {1}


def test_a_content_change_moves_only_that_item_on() -> None:
    library = _shared()
    saved = _strip(lib.materialise(library, WATCH, "pages"))
    saved["pages"][2]["name"] = "Lamps"
    once = _back(library, WATCH, "pages", saved).library
    assert _revs(once, "pages")[LIGHTS] == 2
    assert _revs(once, "pages")[HOME] == 1
    assert _revs(once, "status_pages") == _revs(library, "status_pages")
    again = _back(once, WATCH_2, "pages", lib.materialise(once, WATCH_2, "pages")).library
    assert _revs(again, "pages") == _revs(once, "pages"), "an unchanged save moves nothing on"
    hidden = _strip(lib.materialise(once, WATCH, "pages"))
    hidden["pages"][2]["isHidden"] = False
    assert _revs(_back(once, WATCH, "pages", hidden).library, "pages")[LIGHTS] == 2, (
        "isHidden is a pick, not content"
    )


def test_a_menu_save_and_a_rename_move_the_menu_on() -> None:
    library = _shared()
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    entity = library["picks"][WATCH]["menus"]["entity"]
    saved = _back(library, WATCH, "menus", _menus(beam="flare")).library
    assert _revs(saved, "menus") == {anywhere: 2, entity: 1}
    renamed = lib.rename_menu(saved, anywhere, "Front door")
    assert _revs(renamed, "menus")[anywhere] == 3
    assert _revs(lib.rename_menu(renamed, anywhere, "Front door"), "menus")[anywhere] == 3


def test_new_items_start_at_one_and_picks_move_nothing_on() -> None:
    library = _shared()
    made = lib.create_menu(library, "entity", "Guest", {"entityRadial": {}})
    assert _revs(made.library, "menus")[made.id] == 1
    copied = lib.copy_menu(library, WATCH, "anywhere", "Mine")
    assert _revs(copied.library, "menus")[copied.id] == 1
    picked = _pick(library, WATCH_3, "pages", HOME, True, [DOORS]).library
    assert picked["item_revisions"] == library["item_revisions"]
    first = _back(library, PHONE, "status_pages", _status(starter_name="Power"), fork_conflicts=True)
    fresh = set(first.library["status_pages"]) - set(library["status_pages"])
    assert fresh and all(_revs(first.library, "status_pages")[i] == 1 for i in fresh)


def test_a_delete_drops_the_entry_and_moves_on_what_it_cleared() -> None:
    library = _shared()
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    entity = library["picks"][WATCH]["menus"]["entity"]
    gone = lib.delete_item(library, "status_pages", DOORS, clear_tiles=True).library
    assert DOORS not in _revs(gone, "status_pages")
    # The Anywhere menu lost its Status page slot, Home its status tile.
    assert _revs(gone, "menus") == {anywhere: 2, entity: 1}
    assert _revs(gone, "pages")[HOME] == 2
    assert _revs(gone, "pages")[LIGHTS] == 1
    spare = lib.create_menu(library, "entity", "Spare", {"entityRadial": {}})
    assert spare.id not in _revs(lib.delete_item(spare.library, "menus", spare.id).library, "menus")


def test_an_older_library_file_loads_with_every_item_at_one() -> None:
    library = _shared()
    raw = json.loads(json.dumps(library))
    del raw["item_revisions"]
    assert lib.validate_library(raw)["item_revisions"] == library["item_revisions"]
    raw["item_revisions"] = {
        "pages": {HOME.lower(): 4, LIGHTS: 0, "gone": 9},
        "status_pages": {DOORS: True},
        "menus": {k: 3 for k in library["menus"]} | {"gone": 2},
    }
    clean = lib.validate_library(raw)
    assert _revs(clean, "pages") == {HOME: 4, LIGHTS: 1, SOLO: 1}
    assert _revs(clean, "status_pages")[DOORS] == 1
    assert _revs(clean, "menus") == {k: 3 for k in library["menus"]}


def test_replace_item_edits_one_item_for_every_device_that_picks_it() -> None:
    library = _shared()
    before = copy.deepcopy(library)
    page = {**library["pages"][LIGHTS], "id": LIGHTS.lower(), "name": "Lamps", "isHidden": True, "linkId": LINK}
    change = lib.replace_item(library, "pages", LIGHTS.lower(), page, knows_kinds=True)
    assert library == before
    assert change.library["pages"][LIGHTS] == {**library["pages"][LIGHTS], "name": "Lamps"}
    assert _revs(change.library, "pages")[LIGHTS] == 2
    assert change.touched == {WATCH: ["pages"], WATCH_2: ["pages"]}
    built = lib.materialise(change.library, WATCH, "pages")
    assert _page(built, LIGHTS)["isHidden"] is True, "each device keeps its own pick"
    same = lib.replace_item(library, "pages", LIGHTS, library["pages"][LIGHTS], knows_kinds=True)
    assert same.touched == {} and same.library["item_revisions"] == library["item_revisions"]
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    sections = {"quickAction": {"slots": []}, "pageSwitcher": {"displayMode": "dots"}}
    menu = lib.replace_item(library, "menus", anywhere, sections)
    assert menu.library["menus"][anywhere]["sections"] == sections
    assert menu.library["menus"][anywhere]["name"] == library["menus"][anywhere]["name"]
    assert _revs(menu.library, "menus")[anywhere] == 2
    assert menu.touched == {WATCH: ["menus"], WATCH_2: ["menus"]}


def test_replace_item_refuses_another_item_or_shape() -> None:
    library = _shared()
    anywhere = library["picks"][WATCH]["menus"]["anywhere"]
    cases = [
        ("pages", LIGHTS, {**library["pages"][HOME]}, "invalid"),
        ("pages", LIGHTS, {**library["pages"][LIGHTS], "isSystemPage": True}, "invalid"),
        ("pages", "missing", {"id": "missing", "name": "x", "items": []}, "not_found"),
        ("menus", anywhere, {"entityRadial": {}}, "invalid"),
        ("menus", anywhere, {"quickAction": {}, "pageSwitcher": []}, "invalid"),
        ("menus", "missing", {"entityRadial": {}}, "not_found"),
        ("voice", "x", {}, "invalid"),
    ]
    for kind, item_id, content, code in cases:
        with pytest.raises(lib.LibraryError) as err:
            lib.replace_item(library, kind, item_id, content, knows_kinds=True)
        assert err.value.code == code, (kind, item_id)


def test_create_item_adds_a_page_no_device_has() -> None:
    library = _shared()
    before = copy.deepcopy(library)
    page = {"id": "new-1", "name": "Garage", "items": [], "isHidden": True, "linkId": LINK}
    made = lib.create_item(library, "pages", page, device_kind="watch")
    assert library == before
    assert made.id == "new-1"
    assert made.library["pages"]["new-1"] == {"id": "new-1", "name": "Garage", "items": []}
    assert made.library["page_info"]["new-1"] == {"device_kind": "watch", "page_id": "new-1"}
    assert made.touched == {}, "no device picks it, so no record changes"
    assert _revs(made.library, "pages")["new-1"] == 1
    assert lib.pickers(made.library, "pages")["new-1"] == []
    status = lib.create_item(library, "status_pages", {"id": "SP-9", "name": "Gates", "rows": []})
    assert status.library["status_pages"]["SP-9"] == {"id": "SP-9", "name": "Gates", "rows": []}
    assert _revs(status.library, "status_pages")["SP-9"] == 1


def test_create_item_refuses_a_menu_a_held_id_or_a_system_page() -> None:
    library = _shared()
    cases = [
        ("menus", {"id": "M1"}),
        ("voice", {"id": "V1"}),
        ("pages", {"name": "No id", "items": []}),
        ("pages", {"id": LIGHTS.lower(), "name": "Twin", "items": []}),
        ("pages", {"id": "sys", "name": "Settings", "isSystemPage": True, "items": []}),
        ("status_pages", {"id": DOORS, "name": "Twin", "rows": []}),
        ("pages", "not an object"),
    ]
    for kind, content in cases:
        with pytest.raises(lib.LibraryError) as err:
            lib.create_item(library, kind, content, device_kind="watch")
        assert err.value.code == "invalid", (kind, content)


def test_replace_item_changes_nothing_it_is_given() -> None:
    library = _shared()
    before = copy.deepcopy(library)
    content = copy.deepcopy(library["status_pages"][DOORS])
    lib.replace_item(library, "status_pages", DOORS, {**content, "name": "Gates"})
    lib.stamp_item_revisions(library, lib.rename_menu(library, next(iter(library["menus"])), "X"))
    assert library == before
