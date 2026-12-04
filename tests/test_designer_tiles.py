"""Offline tests for designer tiles (app repo
docs/designer_tile_plan_2026-12.md): a page tile of kind ``designer`` that
carries its own complication document as ``design``.

* A panel save, a restore and a library page save hold a designer tile's
  ``design`` to its budget (48 KB as compact JSON, 64 layers, a template of
  16384 code points, ``entities`` a list of strings) and refuse it over,
  never cut. A device save skips the check, as it skips the tile level.
* The old tile layers' drop leaves a designer tile's design alone, on a save
  and on load, and still takes ``design`` off every other tile.
* A copied page gives a designer tile a new own id.
* The delta renders a ``design_`` key as text (``parse_result=False``) and
  its event always carries the render as ``text``, with ``lines`` empty so
  the JSON goes once; one over the design text cap (64K) is an error. Every other key renders as
  before. A ``design_`` template may be 16384 code points, any other 4096.
* The coordinator lists ``designer_tiles``.

Nothing here talks to a live Home Assistant.
"""

from __future__ import annotations

import asyncio
import copy
import json
from typing import Any

import pytest

from test_delta_coordinator_inprocess import _change, _poll, coordinator  # noqa: F401
from test_delta_lean_inprocess import _RenderInfo, _const_values, _view_helpers
from test_library_fork import LIGHTS, PHONE, _fork, _library, lib
from test_old_tile_designs import _device_put
from test_watch_config_store import OWNER, _new, mod  # noqa: F401 (mod: fixture)
from test_watch_config_ws import ROOT, env  # noqa: F401 (env: the links fixture's own)
from test_watch_pages_link_ws import (  # noqa: F401 (links is a fixture)
    LIGHTS as LINKED_LIGHTS,
    WATCH,
    _run,
    links,
)

PAGE = "6F1C2D0E-0000-4000-8000-000000000001"
TILE = "1B6E1F4C-6E83-4B5E-9C5C-7F3A2D1E0A11"
DESIGNER = "designer.7D0B3C1A-1111-4000-8000-000000000001"
VALUES = '{"t0": "21.5 °C", "g0": 0.4}'


def _design(**keys: Any) -> dict[str, Any]:
    design: dict[str, Any] = {
        "version": 1,
        "slotIndex": 0,
        "supportedFamilies": ["rectangular"],
        "elements": [{"id": "E1", "kind": "text", "payload": {"text": "{t0}"}}],
        "perFamily": {"rectangular": {"placements": {"E1": {"x": 0, "y": 0, "w": 1, "h": 1}}}},
        "template": '{"t0": "{{ states(\'sensor.t\') }} °C"}',
        "entities": ["sensor.t"],
    }
    design.update(keys)
    return design


def _tile(*, entity_id: str = DESIGNER, tile_id: str = TILE, **keys: Any) -> dict[str, Any]:
    tile: dict[str, Any] = {"id": tile_id, "entityId": entity_id, "colSpan": 12, "rowSpan": 6}
    tile.update(keys)
    return tile


def _pages(*tiles: dict) -> dict:
    return {"schemaVersion": 1, "pages": [{"id": PAGE, "name": "Home", "items": list(tiles)}]}


def _compact_size(value: Any) -> int:
    return len(json.dumps(value, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))


def _padded_to(size: int) -> dict[str, Any]:
    """A design of exactly ``size`` bytes as compact JSON."""
    design = _design(note="")
    design["note"] = "x" * (size - _compact_size(design))
    assert _compact_size(design) == size
    return design


# ── the budget on a panel save ───────────────────────────────────────────


def test_a_designer_tile_keeps_its_design_through_a_panel_save(mod) -> None:  # noqa: F811
    store = _new(mod)
    _device_put(store, OWNER, _pages(_tile()))
    sent = _pages(_tile(design=_design()), _tile(entity_id="person.chen", tile_id="T2"))
    record = store.panel_save(OWNER, "pages", copy.deepcopy(sent), base_revision=1)
    assert record.document == sent
    # Null is a designer tile not designed yet.
    blank = _pages(_tile(design=None))
    assert store.panel_save(OWNER, "pages", copy.deepcopy(blank), base_revision=2).document == blank


def test_a_design_at_its_limits_is_taken(mod) -> None:  # noqa: F811
    store = _new(mod)
    _device_put(store, OWNER, _pages(_tile()))
    at_limits = _design(elements=[{"id": f"E{i}"} for i in range(64)], note="")
    at_limits["note"] = "x" * (48 * 1024 - _compact_size(at_limits))
    assert _compact_size(at_limits) == 48 * 1024
    record = store.panel_save(OWNER, "pages", _pages(_tile(design=at_limits)), base_revision=1)
    assert record.document["pages"][0]["items"][0]["design"] == at_limits

    # 16384 code points, each of them more than one byte: the cap is in
    # characters, as the delta's.
    template = "é" * 16384
    record = store.panel_save(
        OWNER, "pages", _pages(_tile(design=_design(template=template))), base_revision=2
    )
    assert record.document["pages"][0]["items"][0]["design"]["template"] == template
    # Each key is optional.
    bare = {"version": 1}
    record = store.panel_save(OWNER, "pages", _pages(_tile(design=bare)), base_revision=3)
    assert record.document["pages"][0]["items"][0]["design"] == bare


@pytest.mark.parametrize(
    ("design", "words"),
    [
        ("a design", "design must be an object"),
        ([], "design must be an object"),
        ({"elements": {}}, "design.elements must be a list"),
        ({"elements": [{}] * 65}, "has 65 layers; a design is limited to 64"),
        ({"template": 1}, "design.template must be a string"),
        ({"template": "x" * 16385}, "design.template is 16385 characters"),
        ({"entities": "sensor.t"}, "design.entities must be a list of entity ids"),
        ({"entities": ["sensor.t", 2]}, "design.entities must be a list of entity ids"),
    ],
)
def test_a_design_out_of_shape_or_over_budget_is_refused(mod, design, words) -> None:  # noqa: F811
    store = _new(mod)
    _device_put(store, OWNER, _pages(_tile()))
    with pytest.raises(mod.WatchConfigValidationError, match=words) as err:
        store.panel_save(OWNER, "pages", _pages(_tile(design=design)), base_revision=1)
    assert 'document.pages[0] (id "' in str(err.value) and ".items[0].design" in str(err.value)
    assert store.get(OWNER, "pages").revision == 1, "nothing is cut and saved"


def test_a_design_over_48_kb_is_refused_with_its_size(mod) -> None:  # noqa: F811
    store = _new(mod)
    _device_put(store, OWNER, _pages(_tile()))
    over = _padded_to(48 * 1024 + 1)
    with pytest.raises(mod.WatchConfigValidationError, match=r"is 49153 bytes; a design is limited to 49152"):
        store.panel_save(OWNER, "pages", _pages(_tile(design=over)), base_revision=1)


def test_a_restore_holds_a_design_to_the_budget_and_keeps_a_good_one(mod) -> None:  # noqa: F811
    store = _new(mod)
    # A device save skips the tile level, so it stores a design over budget.
    _device_put(store, OWNER, _pages(_tile(design={"elements": [{}] * 65})))
    store.panel_save(OWNER, "pages", _pages(_tile(design=_design())), base_revision=1)
    assert store.get(OWNER, "pages").revision == 2
    with pytest.raises(mod.WatchConfigValidationError, match="65 layers"):
        store.restore(OWNER, "pages", 1, base_revision=2)
    store.panel_save(OWNER, "pages", _pages(_tile()), base_revision=2)
    restored = store.restore(OWNER, "pages", 2, base_revision=3)
    assert restored.document == _pages(_tile(design=_design()))


def test_a_device_save_skips_the_design_check(mod) -> None:  # noqa: F811
    store = _new(mod)
    record = _device_put(store, OWNER, _pages(_tile(design="not checked here")))
    assert record.document["pages"][0]["items"][0]["design"] == "not checked here"


def test_a_library_page_save_holds_the_design_to_the_budget(links) -> None:  # noqa: F811
    store = links.store
    item = store.library_item("pages", LINKED_LIGHTS)
    item["document"]["pages"][0]["items"] = [_tile(design=_design())]
    connection = _run(
        links,
        links.ws.ws_library_item_save,
        ROOT,
        kind="pages",
        item_id=LINKED_LIGHTS,
        base_revision=item["revision"],
        document=item["document"],
    )
    assert connection.errors == []
    saved = store.library_item("pages", LINKED_LIGHTS)
    assert saved["document"]["pages"][0]["items"] == [_tile(design=_design())]
    page = next(p for p in store.get(WATCH, "pages").document["pages"] if p["id"] == LINKED_LIGHTS)
    assert page["items"] == [_tile(design=_design())]

    saved["document"]["pages"][0]["items"] = [_tile(design=_design(template="x" * 16385))]
    connection = _run(
        links,
        links.ws.ws_library_item_save,
        ROOT,
        kind="pages",
        item_id=LINKED_LIGHTS,
        base_revision=saved["revision"],
        document=saved["document"],
    )
    assert len(connection.errors) == 1 and "16385 characters" in connection.errors[0][2]
    assert store.library_item("pages", LINKED_LIGHTS)["revision"] == saved["revision"]


# ── the old layers' drop leaves a designer tile alone ────────────────────


def test_the_drop_takes_the_old_layers_off_every_tile_but_a_designer_tile(mod) -> None:  # noqa: F811
    old = {"v": 1, "owned": ["base.name"], "doc": {"elements": []}}
    document = _pages(
        _tile(design=_design()),
        _tile(entity_id="person.chen", tile_id="T2", design=old),
        # The kind is the part before the first dot.
        _tile(entity_id="designers.x", tile_id="T3", design=old),
    )
    assert mod.drop_tile_designs(document) is True
    items = document["pages"][0]["items"]
    assert items[0]["design"] == _design()
    assert "design" not in items[1] and "design" not in items[2]
    assert mod.drop_tile_designs(document) is False


def test_a_load_keeps_a_designer_tile_s_design_and_writes_nothing(mod) -> None:  # noqa: F811
    store = _new(mod)
    _device_put(store, OWNER, _pages(_tile(design=_design())))
    before = store.get(OWNER, "pages")
    again = _new(mod)
    after = again.get(OWNER, "pages")
    assert (after.revision, after.hash, after.updated_by) == (before.revision, before.hash, OWNER)
    assert after.document["pages"][0]["items"][0]["design"] == _design()
    assert again.library_item("pages", PAGE)["document"]["pages"][0]["items"][0]["design"] == _design()


# ── a copied page ────────────────────────────────────────────────────────


def test_a_copied_page_gives_a_designer_tile_a_new_own_id() -> None:
    assert "designer" in lib._OWN_ID_KINDS
    library = _library()
    library["pages"][LIGHTS]["items"] = [{"id": "T1", "entityId": DESIGNER, "design": _design()}]
    library = lib.validate_library(library)
    forked = _fork(library, [PHONE])
    (tile,) = forked.library["pages"][forked.id]["items"]
    assert tile["entityId"].startswith("designer.") and tile["entityId"] != DESIGNER
    assert tile["design"] == _design()
    assert forked.library["pages"][LIGHTS]["items"][0]["entityId"] == DESIGNER


def _opening(page_id: str) -> dict[str, Any]:
    """A design with a tap layer and a list row tap that open ``page_id``."""
    tap = {"kind": "tap", "payload": {"id": "P1", "action": {"type": "openPage"}, "openPageId": page_id.lower()}}
    row = {"kind": "tap", "payload": {"id": "R1", "action": {"type": "openPage"}, "openPageId": page_id}}
    listing = {"kind": "list", "payload": {"id": "L1", "template": [row]}}
    return _design(elements=[_design()["elements"][0], tap, listing])


def _opened(design: dict[str, Any]) -> list[str]:
    return [design["elements"][1]["payload"]["openPageId"],
            design["elements"][2]["payload"]["template"][0]["payload"]["openPageId"]]


def test_a_copied_page_points_designer_taps_at_the_copy() -> None:
    from test_library_fork import HOME, SOLO

    library = _library()
    # Solo is the iPhone's alone, Home is shared, and Lights opens itself.
    library["pages"][SOLO]["items"].append({"id": "T2", "entityId": DESIGNER, "design": _opening(LIGHTS)})
    library["pages"][HOME]["items"].append(
        {"id": "T2", "entityId": "designer.AAAA0000-0000-4000-8000-000000000002", "design": _opening(LIGHTS)}
    )
    # Lights' screens place only T1, so its designer tile is T1.
    library["pages"][LIGHTS]["items"] = [
        {"id": "T1", "entityId": "designer.AAAA0000-0000-4000-8000-000000000003", "design": _opening(LIGHTS)}
    ]
    library = lib.validate_library(library)
    forked = _fork(library, [PHONE])
    pages = forked.library["pages"]
    assert _opened(pages[SOLO]["items"][1]["design"]) == [forked.id, forked.id]
    assert _opened(pages[forked.id]["items"][0]["design"]) == [forked.id, forked.id]
    assert _opened(pages[LIGHTS]["items"][0]["design"]) == [LIGHTS.lower(), LIGHTS]
    assert _opened(pages[HOME]["items"][1]["design"]) == [LIGHTS.lower(), LIGHTS]
    what = [entry["what"] for entry in forked.rewritten if entry["owner_id"] == PHONE]
    assert "Designer tile tap on Solo" in what and "Designer tile tap on Lights" in what
    kept = [entry["what"] for entry in forked.kept if entry["owner_id"] == PHONE]
    assert any(w.startswith("Designer tile tap on Home") for w in kept)


def test_rename_refs_points_designer_taps_at_a_renamed_page() -> None:
    doc = _pages(_tile(design=_opening(LIGHTS)), {"id": "T9", "entityId": "light.a", "design": _opening(LIGHTS)})
    renamed = lib.rename_refs("pages", doc, {LIGHTS: "NEW"})
    tiles = renamed["pages"][0]["items"]
    assert _opened(tiles[0]["design"]) == ["NEW", "NEW"]
    # Only a designer tile's design is read.
    assert _opened(tiles[1]["design"]) == [LIGHTS.lower(), LIGHTS]
    assert _opened(doc["pages"][0]["items"][0]["design"]) == [LIGHTS.lower(), LIGHTS], "a copy"
    # A complication's list row taps are renamed too.
    assert _opened(lib.rename_complication(_opening(LIGHTS), {LIGHTS: "NEW"})) == ["NEW", "NEW"]


# ── the delta ────────────────────────────────────────────────────────────


def _recording_template(hass: Any, sensor: str, calls: list[tuple[str, dict]], parsed: Any = None):
    """A template that renders ``VALUES`` with the sensor's state in it, and
    notes the keyword arguments of each render. Parsed (no
    ``parse_result=False``), it answers ``parsed`` when given: what Home
    Assistant's own parse would make of the text."""

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self, **kwargs: Any) -> _RenderInfo:
            calls.append((self.source, kwargs))
            text = VALUES.replace("21.5", hass.states.get(sensor).state)
            if kwargs.get("parse_result", True) and parsed is not None:
                return _RenderInfo(parsed, {sensor})
            return _RenderInfo(f"\n{text}\n", {sensor})

    return _Template


def test_the_capability_and_the_prefix_match_const(coordinator) -> None:  # noqa: F811
    module, _hass, coord = coordinator
    const = _const_values("DESIGNER_TILES_CAPABILITY", "DESIGN_TEMPLATE_PREFIX", "DESIGNER_TILE_KIND")
    assert const["DESIGNER_TILES_CAPABILITY"] in coord._capabilities
    assert const["DESIGNER_TILES_CAPABILITY"] in coord.capabilities
    assert module.DESIGN_TEMPLATE_PREFIX == const["DESIGN_TEMPLATE_PREFIX"] == "design_"
    assert const["DESIGNER_TILE_KIND"] == "designer"


def test_a_design_key_renders_as_text_and_its_event_carries_it_whole(coordinator) -> None:  # noqa: F811
    module, hass, coord = coordinator
    sensor = "sensor.t"
    hass.states.set(sensor, "21.5")
    calls: list[tuple[str, dict]] = []
    # Parsed, Home Assistant would answer a dict, whose str is no JSON.
    module.Template = _recording_template(hass, sensor, calls, parsed={"t0": "21.5 °C", "g0": 0.4})

    async def run() -> None:
        _, body = await _poll(
            coord,
            entities=[sensor],
            templates={"design_a": "da", "tile_b": "tb", "show_c": "sc"},
        )
        assert sorted(calls) == [("da", {"parse_result": False}), ("sc", {}), ("tb", {})]
        by_id = {e["entity_id"]: e for e in body["events"] if e["entity_id"].startswith("template.")}
        design = by_id["template.design_a"]
        assert design["text"] == VALUES
        assert json.loads(design["text"]) == {"t0": "21.5 °C", "g0": 0.4}
        # The JSON goes once, as text; lines stays present and empty.
        assert design["lines"] == []
        assert "error" not in design
        # The other keys are as they were: a parsed dict is no text.
        assert "text" not in by_id["template.tile_b"] and "text" not in by_id["template.show_c"]
        assert by_id["template.tile_b"]["lines"] == [str({"t0": "21.5 °C", "g0": 0.4})]

        _change(hass, coord, sensor, "22")
        _, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        by_id = {e["entity_id"]: e for e in body["events"]}
        assert by_id["template.design_a"]["text"] == VALUES.replace("21.5", "22")

    asyncio.run(run())


def test_a_design_render_with_line_breaks_goes_whole(coordinator) -> None:  # noqa: F811
    module, hass, coord = coordinator
    sensor = "sensor.t"
    hass.states.set(sensor, "1")
    pretty = '{\n  "t0": "1",\n\n  "g0": 0.4\n}'

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self, **kwargs: Any) -> _RenderInfo:
            return _RenderInfo(pretty, {sensor})

    module.Template = _Template

    async def run() -> None:
        _, body = await _poll(coord, entities=[sensor], templates={"design_a": "da"})
        (event,) = [e for e in body["events"] if e["entity_id"] == "template.design_a"]
        assert event["text"] == pretty
        assert event["lines"] == []

    asyncio.run(run())


def test_a_design_render_that_fails_or_is_too_long_is_an_error(coordinator) -> None:  # noqa: F811
    module, hass, coord = coordinator
    sensor = "sensor.t"
    hass.states.set(sensor, "ok")
    cap = module.DESIGN_TEXT_MAX_CHARS
    assert cap == 64 * 1024 > module.TILE_TEXT_MAX_CHARS

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self, **kwargs: Any) -> _RenderInfo:
            if self.source == "raises":
                return _RenderInfo(ValueError("no such sensor"), {sensor})
            return _RenderInfo("x" * (cap if self.source == "fits" else cap + 1), {sensor})

    module.Template = _Template

    async def run() -> None:
        _, body = await _poll(
            coord,
            entities=[sensor],
            templates={"design_a": "raises", "design_b": "long", "design_c": "fits"},
        )
        by_id = {e["entity_id"]: e for e in body["events"] if e["entity_id"].startswith("template.")}
        for key in ("template.design_a", "template.design_b"):
            assert by_id[key]["error"] is True and by_id[key]["lines"] == [] and "text" not in by_id[key]
        assert by_id["template.design_c"]["text"] == "x" * cap

    asyncio.run(run())


def test_a_held_design_text_is_not_rendered_again_when_the_list_changes(coordinator) -> None:  # noqa: F811
    module, hass, coord = coordinator
    sensor = "sensor.t"
    hass.states.set(sensor, "21.5")
    calls: list[tuple[str, dict]] = []
    module.Template = _recording_template(hass, sensor, calls)

    async def run() -> None:
        _, body = await _poll(coord, entities=[sensor], templates={"design_a": "da"})
        _, body = await _poll(
            coord,
            since=body["next_cursor"],
            entities=[sensor],
            templates={"design_a": "da", "design_b": "db"},
            template_have={"design_a": module.tile_text_hash(VALUES)},
            timeout=0,
        )
        assert [source for source, _ in calls] == ["da", "db"]
        assert [e["entity_id"] for e in body["events"] if e["entity_id"].startswith("template.")] == [
            "template.design_b"
        ]

    asyncio.run(run())


# ── the view's cap ───────────────────────────────────────────────────────


def test_a_design_template_may_be_16384_code_points_and_no_other() -> None:
    views = _view_helpers()
    over = views["_delta_over_caps"]
    assert views["DELTA_MAX_DESIGN_TEMPLATE_CHARS"] == 16384
    assert over({"templates": {"design_a": "é" * 16384}}) is None
    assert over({"templates": {"design_a": "x" * 16385}}) == (
        "a designer tile's template is limited to 16384 characters"
    )
    # Every other key keeps 4096, a tile_ key and a key that only has design
    # inside it among them.
    for key in ("tile_a", "show_a", "a_design_b", "Design_a"):
        assert over({"templates": {key: "x" * 4096}}) is None
        assert over({"templates": {key: "x" * 4097}}) == "a template is limited to 4096 characters"
    # They count in the 100.
    templates = {f"design_{i}": "x" * 16384 for i in range(100)}
    assert over({"templates": templates}) is None
    templates["tile_z"] = "x"
    assert over({"templates": templates}) == "templates is limited to 100 entries"


def test_a_poll_of_design_templates_at_their_cap_fits_the_body_cap() -> None:
    """A device may send every design_ template at 16384 code points; the
    body cap must hold such a poll, quotes escaped, with a large home's
    entities beside it, or the whole poll is a 413."""
    views = _view_helpers()
    limit = views["DELTA_MAX_BODY_BYTES"]
    over = views["_delta_over_caps"]
    quoted = ('{"t": "{{ states(\'sensor.t\') }}"}' * 1000)[:16384]
    entities = [f"sensor.a_rather_long_entity_name_{i:04d}" for i in range(2000)]

    sixteen = {f"design_{i:016x}": quoted for i in range(16)}
    body = {"entities": entities, "templates": sixteen}
    assert over(body) is None
    assert len(json.dumps(body).encode("utf-8")) < limit

    # All 100 at the cap, half their characters quotes, still fit.
    worst = {f"design_{i:016x}": ('"x' * 8192) for i in range(100)}
    body = {"templates": worst}
    assert over(body) is None
    assert len(json.dumps(body).encode("utf-8")) < limit
