"""Pure tests for a page's looks on three levels (``page_styles.py``).

The shared cases of ``frontend/test/fixtures-pages/styles``, which the panel
and the iPhone app read too, and the shared table in step with the panel's
two files.
"""

from __future__ import annotations

import copy
import importlib.util
import json
import random
from pathlib import Path

import pytest

_ROOT = Path(__file__).resolve().parents[1]
_DIR = _ROOT / "custom_components" / "wrist_assistant"
_PANEL = _ROOT / "frontend" / "src" / "watch-pages"
_CASES = sorted((_ROOT / "frontend" / "test" / "fixtures-pages" / "styles").glob("*.json"))

_spec = importlib.util.spec_from_file_location("wa_page_styles_under_test", _DIR / "page_styles.py")
ps = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ps)

TABLE = json.loads((_PANEL / "page-styles.json").read_text(encoding="utf-8"))


# ── the shared files ─────────────────────────────────────────────────────


def test_the_table_is_the_panels_byte_for_byte() -> None:
    assert (_DIR / "page_styles.json").read_bytes() == (_PANEL / "page-styles.json").read_bytes(), (
        "custom_components/wrist_assistant/page_styles.json differs from "
        "frontend/src/watch-pages/page-styles.json; copy the panel's over it"
    )


def test_every_key_is_a_tile_key_with_the_same_default() -> None:
    tile = json.loads((_PANEL / "page-keys.json").read_text(encoding="utf-8"))["types"]["tile"]["keys"]
    for key, spec in TABLE["keys"].items():
        held = tile[key]
        assert spec["type"] == held["type"], key
        assert spec.get("required", False) == held["required"], key
        assert ("default" in spec) == ("default" in held), key
        assert spec.get("default") == held.get("default"), key


def test_the_bundles_and_groups_overlap_nowhere() -> None:
    bundled = [key for keys in TABLE["bundles"].values() for key in keys]
    assert len(bundled) == len(set(bundled)) and set(bundled) <= set(TABLE["keys"])
    kinds = [kind for kinds in TABLE["groups"].values() for kind in kinds]
    assert len(kinds) == len(set(kinds)) and not set(kinds) & set(TABLE["noParts"]["kinds"])


def test_there_are_enough_cases() -> None:
    names = [json.loads(path.read_text(encoding="utf-8"))["name"] for path in _CASES]
    assert len(names) >= 15 and len(names) == len(set(names))


@pytest.mark.parametrize("path", _CASES, ids=lambda path: path.stem)
def test_shared_case(path: Path) -> None:
    case = json.loads(path.read_text(encoding="utf-8"))
    page = copy.deepcopy(case["page"])
    assert ps.resolve_page(page) == case["resolved"]
    assert page == case["page"], "the page given was changed"
    # Resolved again it stays: a device's page has nothing left to follow.
    assert ps.resolve_page(case["resolved"]) == case["resolved"]


# ── a device's save ──────────────────────────────────────────────────────


def _page(styles: dict | None, *tiles: dict) -> dict:
    page = {"id": "P", "name": "Home", "items": list(tiles)}
    return page if styles is None else {**page, "styles": styles}


def _light(tile_id: str = "T1", **keys) -> dict:
    return {"id": tile_id, "entityId": f"light.{tile_id.lower()}", "color": "#d94f70", **keys}


BLUE = {"page": {"color": "#5b8def"}, "kinds": {"light": {"tileControl": "slider"}}}


def _saved(held: dict, change=lambda page: None) -> tuple[dict, dict]:
    """What the library holds after a device changed what it was given, and
    what the device sent."""
    sent = ps.resolve_page(held)
    change(sent)
    before = copy.deepcopy((held, sent))
    out = ps.keep_styles(held, sent)
    assert (held, sent) == before, "a page given was changed"
    return out, sent


def test_a_save_that_changes_nothing_leaves_the_page_as_it_is() -> None:
    held = _page(BLUE, _light(), _light("T2", own=["color"]), {"id": "S", "entityId": "switch.s"})
    out, _sent = _saved(held)
    assert json.dumps(out, sort_keys=True) == json.dumps(held, sort_keys=True)


def test_a_changed_value_is_the_tiles_own_and_the_rest_still_follows() -> None:
    held = _page(BLUE, _light(), _light("T2"))
    out, sent = _saved(held, lambda page: page["items"][0].update(color="#111111", gridCol=6))
    assert out["items"][0] == {**_light(), "color": "#111111", "gridCol": 6, "own": ["color"]}
    assert out["items"][1] == held["items"][1]
    assert out["styles"] == BLUE
    assert ps.resolve_page(out) == sent
    # The lights become red: the first keeps its own, and both stay sliders.
    out["styles"] = {"page": {"color": "#ff0000"}, "kinds": BLUE["kinds"]}
    assert [t["color"] for t in ps.resolve_page(out)["items"]] == ["#111111", "#ff0000"]


def test_a_value_taken_off_is_the_tiles_own_too() -> None:
    out, sent = _saved(_page(BLUE, _light()), lambda page: page["items"][0].pop("color"))
    assert out["items"][0] == {"id": "T1", "entityId": "light.t1", "own": ["color"]}
    assert ps.resolve_page(out) == sent


def test_a_changed_border_takes_its_whole_bundle() -> None:
    border = {"borderStyle": "line", "borderThickness": "thick", "borderColor": "#ffffff"}
    held = _page({"page": border}, _light(borderStyle="none", borderThickness="extraThin"))
    out, sent = _saved(held, lambda page: page["items"][0].update(borderColor="#000000"))
    tile = out["items"][0]
    assert (tile["borderStyle"], tile["borderThickness"], tile["borderColor"]) == ("line", "thick", "#000000")
    assert tile["own"] == TABLE["bundles"]["border"]
    assert ps.resolve_page(out) == sent


def test_a_default_an_app_writes_or_leaves_out_is_no_change() -> None:
    held = _page(BLUE, _light(dimWhenOff=True), _light("T2"))

    def encode(page: dict) -> None:
        del page["items"][0]["dimWhenOff"]
        page["items"][1].update(patternScale=1.0, tileAnimation="none", labelColorHex=None)

    out, _sent = _saved(held, encode)
    assert out["items"][:2] == held["items"]


def test_true_is_not_one() -> None:
    held = _page({"page": {"colorOpacity": 1}}, _light())
    out, _sent = _saved(held, lambda page: page["items"][0].update(colorOpacity=True))
    assert out["items"][0]["own"] == ["colorOpacity"]


def test_a_new_tile_keeps_the_look_it_was_sent_with() -> None:
    new = _light("NEW", tileControl="steps")
    out, sent = _saved(_page(BLUE, _light()), lambda page: page["items"].append(new))
    assert out["items"][1] == {**new, "own": ["color", "tileControl"]}
    assert ps.resolve_page(out) == sent


def test_a_tile_moved_to_another_group_looks_as_it_was_sent() -> None:
    styles = {"kinds": {"player": {"color": "#111111"}, "speaker": {"color": "#222222", "showLabel": False}}}
    held = _page(styles, {"id": "T", "entityId": "media_player.den", "showLabel": True})
    out, sent = _saved(held, lambda page: page["items"][0].update(tileControl="speaker"))
    assert out["items"][0]["own"] == ["tileControl", "color", "showLabel"]
    assert ps.resolve_page(out) == sent
    # And so for another entity in the same tile.
    out, sent = _saved(held, lambda page: page["items"][0].update(entityId="light.den"))
    assert ps.resolve_page(out) == sent and out["items"][0]["color"] == "#111111"


def test_a_tile_without_parts_has_nothing_of_its_own() -> None:
    held = _page(BLUE, {"id": "T", "entityId": "template.1", "color": "#d94f70"})
    out, _sent = _saved(held, lambda page: page["items"][0].update(color="#000000"))
    assert out["items"][0] == {"id": "T", "entityId": "template.1", "color": "#000000"}


def test_a_page_without_styles_is_taken_as_sent() -> None:
    held = _page(None, _light(), _light("T2", own=["color"]))

    def change(page: dict) -> None:
        for tile in page["items"]:
            tile["color"] = "#000000"

    out, sent = _saved(held, change)
    assert out["items"] == [sent["items"][0], {**sent["items"][1], "own": ["color"]}]
    plain = _page(None, _light())
    out, sent = _saved(plain, change)
    assert json.dumps(out) == json.dumps(sent)


def test_a_page_as_the_library_holds_it_is_taken_whole() -> None:
    sent = _page({"page": {"color": "#000000"}}, _light(own=["color"]))
    assert ps.keep_styles(_page(BLUE, _light()), sent) == sent


def test_whatever_a_device_saves_it_gets_back() -> None:
    """Rolled pages and edits: the device's next page is the one it sent, and
    what it left alone is stored as before."""
    roll = random.Random(20261223)
    values = {
        "color": ["#111111", "#222222", None], "showLabel": [True, False, None],
        "tileControl": ["slider", "speaker", "player", None], "borderStyle": ["none", "line", None],
        "borderColor": ["#333333", None], "arrange": [{"v": 1}, {"v": 1, "parts": {}}, None],
        "tileAnimation": ["aurora", "none", None], "patternScale": [1, 2, None],
    }
    entities = ["light.a", "media_player.a", "cover.a", "template.a", "music_hub.a"]

    def some(share: float) -> dict:
        return {key: roll.choice(held) for key, held in values.items() if roll.random() < share}

    def tile(n: int) -> dict:
        look = {key: value for key, value in some(0.5).items() if value is not None}
        own = roll.sample(sorted(values), roll.randrange(3))
        return {"id": f"T{n}", "entityId": roll.choice(entities), **look, **({"own": own} if own else {})}

    for _ in range(400):
        page = {key: value for key, value in some(0.4).items() if key != "tileControl"}
        kinds = {group: some(0.4) for group in ("light", "player", "speaker", "shade") if roll.random() < 0.7}
        held = _page({"page": page, "kinds": kinds}, *(tile(n) for n in range(4)))
        assert ps.keep_styles(held, ps.resolve_page(held)) == held

        def change(sent: dict) -> None:
            for item in sent["items"]:
                for key, value in some(0.2).items():
                    item[key] = value
                if roll.random() < 0.1:
                    item["entityId"] = roll.choice(entities)
            if roll.random() < 0.3:
                sent["items"].append({"id": "NEW", "entityId": roll.choice(entities), **some(0.4)})

        out, sent = _saved(held, change)
        drawn = ps.resolve_page(out)
        for a, b in zip(drawn["items"], sent["items"], strict=True):
            assert all(ps._reads_same(key, a, b) for key in ps.KEYS), (held, sent, out)
            assert (a["id"], a["entityId"]) == (b["id"], b["entityId"])


# ── the shape ────────────────────────────────────────────────────────────


def test_every_shared_page_but_the_broken_ones_may_be_saved() -> None:
    broken = {"the control and the tap are never the page's", "a key no layer can hold is passed over"}
    for path in _CASES:
        case = json.loads(path.read_text(encoding="utf-8"))
        if case["name"] in broken:
            with pytest.raises(ps.StylesError):
                ps.check_styles(case["page"])
            cleaned = ps.clean_styles(case["page"])
            ps.check_styles(cleaned)
            assert ps.resolve_page(cleaned) == case["resolved"]
        else:
            ps.check_styles(case["page"])
            assert ps.clean_styles(case["page"]) == case["page"]


@pytest.mark.parametrize(
    ("styles", "said"),
    [
        ([], "styles must be an object"),
        ({"rooms": {}}, 'styles has the unknown key "rooms"'),
        ({"page": None}, "styles.page must be an object"),
        ({"page": {"customLabel": "x"}}, 'styles.page has the unknown key "customLabel"'),
        ({"page": {"tileControl": "slider"}}, "styles.page cannot hold tileControl: it is for a tile or a kind"),
        ({"page": {"color": 3}}, "styles.page.color must be a string or null"),
        ({"page": {"showLabel": 1}}, "styles.page.showLabel must be true or false or null"),
        ({"page": {"borderGlow": True}}, "styles.page.borderGlow must be a number or null"),
        ({"page": {"borderGlow": float("nan")}}, "styles.page.borderGlow must be a number or null"),
        ({"page": {"decimalPlaces": 1.5}}, "styles.page.decimalPlaces must be a whole number or null"),
        ({"page": {"arrange": "left"}}, "styles.page.arrange must be an object or null"),
        ({"kinds": []}, "styles.kinds must be an object"),
        ({"kinds": {"cover": {}}}, 'styles.kinds has "cover", which is no kind group'),
        ({"kinds": {"template": {}}}, 'styles.kinds has "template", which is no kind group'),
        ({"kinds": {"": {}}}, 'styles.kinds has "", which is no kind group'),
        ({"kinds": {"light": None}}, "styles.kinds.light must be an object"),
        ({"kinds": {"light": {"icon": 1}}}, "styles.kinds.light.icon must be a string or null"),
    ],
)
def test_a_layer_of_another_shape_is_refused_and_dropped_from_a_file(styles, said) -> None:
    page = _page(styles, _light())
    with pytest.raises(ps.StylesError) as err:
        ps.check_styles(page)
    assert str(err.value) == said
    cleaned = ps.clean_styles(page)
    ps.check_styles(cleaned)
    assert not ps.has_styles(cleaned) and cleaned["items"] == page["items"]


@pytest.mark.parametrize(
    ("own", "said", "kept"),
    [
        ("color", "must be a list of keys", None),
        (["color", 3], "must be a list of keys", ["color"]),
        (["color", "gridCol"], 'has the unknown key "gridCol"', ["color"]),
        (["color", "color"], "names a key twice", ["color"]),
    ],
)
def test_an_own_of_another_shape_is_refused_and_dropped_from_a_file(own, said, kept) -> None:
    page = _page(None, _light("T0"), _light(own=own))
    with pytest.raises(ps.StylesError) as err:
        ps.check_styles(page)
    assert str(err.value) == f"items[1].own {said}"
    assert ps.clean_styles(page)["items"][1].get("own") == kept
    ps.check_styles(ps.clean_styles(page))


def test_null_is_none() -> None:
    page = {**_page(None, _light(own=None)), "styles": None}
    ps.check_styles(page)
    assert not ps.has_styles(page)
    assert ps.resolve_page(page) == _page(None, _light())
