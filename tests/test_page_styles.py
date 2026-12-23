"""Pure tests for a page's looks on three levels (``page_styles.py``).

The shared cases of ``frontend/test/fixtures-pages/styles``, which the panel
and the iPhone app read too, and the shared table in step with the panel's
two files.
"""

from __future__ import annotations

import copy
import importlib.util
import json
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
