"""A page's looks on three levels: this tile, all tiles of its kind, the whole page.

A page in the library can hold looks for its tiles, and a tile can keep its
own (app repo ``docs/page_editor_plan_2026-12.md``, section 5)::

    page: "styles": {"page": {"color": "#5b8def"},
                     "kinds": {"light": {"tileControl": "slider"}}}
    tile: "own": ["color"]

A device never sees either key. It gets each tile with the values the layers
give it (:func:`resolve_page`), so every app draws them, old ones too, and a
light added later takes the look of the lights by itself.

The table (``page_styles.json``: which keys a layer can hold, the groups of
kinds, the tiles that follow nothing) is a copy of the panel's
``page-styles.json``, and the cases in ``frontend/test/fixtures-pages/styles``
hold this file, the panel and the iPhone app together. The rules in words are
in that folder's README.

A device's save comes back with the values already in its tiles.
:func:`keep_styles` puts it back over the stored page: what the device did
not change still follows its layer.

Pure, with no Home Assistant import. Every function returns new objects and
never changes what it is given.
"""

from __future__ import annotations

import copy
import json
import math
from collections.abc import Callable, Iterable, Mapping
from pathlib import Path
from typing import Any

STYLES_KEY = "styles"
OWN_KEY = "own"
_PAGE_LAYER = "page"
_KIND_LAYERS = "kinds"

TABLE: dict[str, Any] = json.loads(
    (Path(__file__).parent / "page_styles.json").read_text(encoding="utf-8")
)
KEYS: dict[str, dict[str, Any]] = TABLE["keys"]
_GROUP_OF = {kind: group for group, kinds in TABLE["groups"].items() for kind in kinds}
_SPEAKER: dict[str, str] = TABLE["speaker"]
_NO_PARTS = frozenset(TABLE["noParts"]["kinds"])
_PICTURE: dict[str, Any] = TABLE["noParts"]["picture"]
# The keys that move together, by each of their keys. Any other key is alone.
_BUNDLE_OF = {key: tuple(keys) for keys in TABLE["bundles"].values() for key in keys}
# What JSON holds for each of the table's types. ``enum`` is not checked
# against its words: a newer app may know more of them.
_IS_TYPE: dict[str, Callable[[Any], bool]] = {
    "bool": lambda value: isinstance(value, bool),
    "int": lambda value: _is_number(value) and float(value).is_integer(),
    "number": lambda value: _is_number(value),
    "json": lambda value: isinstance(value, dict),
}
_TYPE_WORDS = {"bool": "true or false", "int": "a whole number", "number": "a number", "json": "an object"}


class StylesError(ValueError):
    """A page's ``styles`` or a tile's ``own`` that a save may not hold."""


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def bundle_of(key: str) -> tuple[str, ...]:
    """The keys that move together with ``key``, itself with them."""
    return _BUNDLE_OF.get(key, (key,))


# ── reading ──────────────────────────────────────────────────────────────


def _layers(page: Mapping[str, Any]) -> tuple[Mapping[str, Any], Mapping[str, Any]]:
    """The page's own layer and its kind layers, each ``{}`` when it has none."""
    styles = page.get(STYLES_KEY)
    if not isinstance(styles, Mapping):
        return {}, {}
    whole, kinds = styles.get(_PAGE_LAYER), styles.get(_KIND_LAYERS)
    return (
        whole if isinstance(whole, Mapping) else {},
        kinds if isinstance(kinds, Mapping) else {},
    )


def has_styles(page: Mapping[str, Any]) -> bool:
    """Whether a page sets anything for more than one tile. Empty layers are none."""
    whole, kinds = _layers(page)
    return bool(whole) or any(isinstance(layer, Mapping) and layer for layer in kinds.values())


def _tiles(page: Mapping[str, Any]) -> list[Any]:
    tiles = page.get("items")
    return tiles if isinstance(tiles, list) else []


def _is_styled(page: Mapping[str, Any]) -> bool:
    """Whether a page or one of its tiles has a key a device must not see."""
    return STYLES_KEY in page or any(
        isinstance(tile, Mapping) and OWN_KEY in tile for tile in _tiles(page)
    )


def own_keys(tile: Mapping[str, Any]) -> list[str]:
    """The keys a tile keeps for itself, as its ``own`` lists them."""
    held = tile.get(OWN_KEY)
    return [key for key in held if isinstance(key, str)] if isinstance(held, list) else []


def kind_group(tile: Mapping[str, Any]) -> str | None:
    """The group of tiles "All lights" means for a tile, or None for one
    with no parts of its own (a template, a designer tile, a header, a spacer,
    a camera's picture), which follows no layer."""
    entity_id = tile.get("entityId")
    kind = entity_id.split(".", 1)[0] if isinstance(entity_id, str) else ""
    if not kind or kind in _NO_PARTS:
        return None
    if kind in _PICTURE["kinds"] and tile.get(_PICTURE["key"]) == _PICTURE["value"]:
        return None
    group = _GROUP_OF.get(kind, kind)
    # The tile's own control, never a layer's: a layer that could move a tile
    # to another group would be read from there next.
    if group == _SPEAKER["of"] and tile.get(_SPEAKER["key"]) == _SPEAKER["value"]:
        return _SPEAKER["group"]
    return group


def resolve_tile(tile: Mapping[str, Any], page: Mapping[str, Any]) -> dict[str, Any]:
    """One tile of ``page`` as a device gets it: with the values its layers
    give it, and no ``own``. A copy, whose keys stay in their places; a new one goes
    to its sorted place, as the phone's sorted-key encoder writes."""
    out = {key: copy.deepcopy(value) for key, value in tile.items() if key != OWN_KEY}
    group = kind_group(tile)
    if group is None:
        return out
    whole, kinds = _layers(page)
    layer = kinds.get(group)
    layer = layer if isinstance(layer, Mapping) else {}
    if not whole and not layer:
        return out
    own = set(own_keys(tile))
    for key, spec in KEYS.items():
        if key in own:
            continue
        if key in layer:
            value = layer[key]
        elif key in whole and not spec.get("kindOnly"):
            value = whole[key]
        else:
            continue
        if value is None:
            if not spec.get("required"):
                out.pop(key, None)
                continue
            value = spec["default"]
        out = with_key(out, key, copy.deepcopy(value))
    return out


def resolve_page(page: Mapping[str, Any]) -> dict[str, Any]:
    """The page as a device gets it, with no ``styles`` and no ``own``. A copy;
    of a page with neither, exactly as it is."""
    if not _is_styled(page):
        return copy.deepcopy(dict(page))
    out: dict[str, Any] = {}
    for key, value in page.items():
        if key == STYLES_KEY:
            continue
        if key == "items" and isinstance(value, list):
            out[key] = [
                resolve_tile(tile, page) if isinstance(tile, Mapping) else copy.deepcopy(tile)
                for tile in value
            ]
            continue
        out[key] = copy.deepcopy(value)
    return out


def with_key(document: Mapping[str, Any], key: str, value: Any) -> dict[str, Any]:
    """``document`` with ``key`` set: in its place when present, else at its
    sorted place among the keys, as the phone's sorted-key encoder writes."""
    if key in document:
        return {k: (value if k == key else v) for k, v in document.items()}
    out: dict[str, Any] = {}
    for k, v in document.items():
        if key not in out and k > key:
            out[key] = value
        out[k] = v
    out.setdefault(key, value)
    return out
