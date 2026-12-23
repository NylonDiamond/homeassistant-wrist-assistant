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


# ── a device's save ──────────────────────────────────────────────────────


def same_json(a: Any, b: Any) -> bool:
    """Whether two JSON values are the same: a missing key and ``null`` are
    one, 1 and 1.0 are one, and a number is never true or false."""
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, Mapping) and isinstance(b, Mapping):
        return all(same_json(a.get(key), b.get(key)) for key in {*a, *b})
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(map(same_json, a, b))
    return a == b


def _reads_same(key: str, a: Mapping[str, Any], b: Mapping[str, Any]) -> bool:
    """Whether a device reads one key the same from two tiles. An app's own
    encoder writes a default it was not sent, or leaves one out."""
    default = KEYS[key].get("default")
    one, other = a.get(key), b.get(key)
    return same_json(default if one is None else one, default if other is None else other)


def _bundles(keys: Iterable[str]) -> list[str]:
    """``keys`` with the ones that move together with them, in the table's order."""
    found = {member for key in keys for member in bundle_of(key)}
    return [key for key in KEYS if key in found]


def _take(tile: dict[str, Any], keys: Iterable[str], source: Mapping[str, Any]) -> dict[str, Any]:
    """``tile`` with ``keys`` as ``source`` has them, missing where it has none."""
    for key in keys:
        if key in source:
            tile = with_key(tile, key, copy.deepcopy(source[key]))
        else:
            tile.pop(key, None)
    return tile


def _kept_tile(
    held: Mapping[str, Any] | None, sent: Mapping[str, Any], page: Mapping[str, Any], layered: bool
) -> dict[str, Any]:
    """One tile a device sent, over the stored one (:func:`keep_styles`)."""
    out = {key: value for key, value in sent.items() if key != OWN_KEY}
    plain = kind_group(sent) is None and (held is None or kind_group(held) is None)
    if not layered or plain:
        if held is not None and OWN_KEY in held:
            out = with_key(out, OWN_KEY, copy.deepcopy(held[OWN_KEY]))
        return out
    own = [] if held is None else own_keys(held)
    changed: list[str] = []
    if held is not None:
        given = resolve_tile(held, page)
        changed = _bundles(key for key in KEYS if not _reads_same(key, sent, given))
        out = _take(out, (key for key in KEYS if key not in changed), held)
    # Each round makes more keys the tile's own, so this ends. The second one
    # is for a tile the save moved to another group (another entity, a player
    # made a speaker): what that group's layer would change stays as sent.
    while True:
        out = _take(out, changed, sent)
        own += [key for key in changed if key not in own]
        if own:
            out = with_key(out, OWN_KEY, own)
        drawn = resolve_tile(out, page)
        changed = _bundles(key for key in KEYS if not _reads_same(key, sent, drawn))
        if not changed or set(changed) <= set(own):
            return out


def keep_styles(held: Mapping[str, Any], sent: Mapping[str, Any]) -> dict[str, Any]:
    """The library's page after a device saved ``sent`` over ``held``, which
    it was given as :func:`resolve_page` makes it.

    The page keeps its ``styles``. In each tile a value equal to the one the
    device was given keeps what is stored, so the tile still follows its
    layer. A changed one is written with its whole bundle and joins the
    tile's ``own``. A new tile keeps the look it was sent with. So the device
    gets back exactly what it saved. The same goes for an older revision that
    is restored.

    On a page with no ``styles`` everything is as sent, and nothing joins an
    ``own``. A ``sent`` that has ``styles`` itself is a page as the library
    holds it, which no device ever has, and is taken as it is."""
    if STYLES_KEY in sent or not _is_styled(held):
        return dict(sent)
    layered = has_styles(held)
    stored: dict[str, Mapping[str, Any]] = {}
    for tile in _tiles(held):
        if isinstance(tile, Mapping) and isinstance(tile.get("id"), str):
            stored.setdefault(tile["id"].upper(), tile)
    out = dict(sent)
    if isinstance(sent.get("items"), list):
        out["items"] = [
            _kept_tile(stored.get(str(tile.get("id")).upper()), tile, held, layered)
            if isinstance(tile, Mapping)
            else tile
            for tile in sent["items"]
        ]
    if STYLES_KEY in held:
        out = with_key(out, STYLES_KEY, copy.deepcopy(held[STYLES_KEY]))
    return out


# ── the shape ────────────────────────────────────────────────────────────


def _is_group(name: Any) -> bool:
    """Whether tiles can be in a kind group of this name: ``cover`` is in
    ``shade``, so nothing would ever read a layer called ``cover``."""
    return (
        isinstance(name, str)
        and name != ""
        and name.replace("_", "").isalnum()
        and name not in _NO_PARTS
        and _GROUP_OF.get(name, name) == name
    )


def _layer_fault(key: Any, value: Any, *, of_page: bool) -> str | None:
    """What is wrong with one entry of a layer, or None."""
    spec = KEYS.get(key)
    if spec is None:
        return f'has the unknown key "{key}"'
    if of_page and spec.get("kindOnly"):
        return f"cannot hold {key}: it is for a tile or a kind"
    if value is None or _IS_TYPE.get(spec["type"], lambda held: isinstance(held, str))(value):
        return None
    return f".{key} must be {_TYPE_WORDS.get(spec['type'], 'a string')} or null"


def _own_fault(own: Any) -> str | None:
    if own is None:
        return None
    if not isinstance(own, list) or not all(isinstance(key, str) for key in own):
        return "must be a list of keys"
    for key in own:
        if key not in KEYS:
            return f'has the unknown key "{key}"'
    return None if len(set(own)) == len(own) else "names a key twice"


def _refuse(where: str, fault: str) -> None:
    raise StylesError(where + fault if fault.startswith(".") else f"{where} {fault}")


def _check_layer(layer: Any, where: str, *, of_page: bool) -> None:
    if not isinstance(layer, Mapping):
        _refuse(where, "must be an object")
    for key, value in layer.items():
        if (fault := _layer_fault(key, value, of_page=of_page)) is not None:
            _refuse(where, fault)


def check_styles(page: Mapping[str, Any]) -> None:
    """Refuse (:class:`StylesError`, naming the place inside the page) a
    ``styles`` or an ``own`` of another shape than the table says. Both are
    closed: a key no layer can hold would be a setting that silently does
    nothing, and a value of another type would reach every tile of a kind, on
    every device. ``null`` for the whole key is none."""
    styles = page.get(STYLES_KEY)
    if styles is not None:
        if not isinstance(styles, Mapping):
            _refuse(STYLES_KEY, "must be an object")
        for key in styles:
            if key not in (_PAGE_LAYER, _KIND_LAYERS):
                _refuse(STYLES_KEY, f'has the unknown key "{key}"')
        if _PAGE_LAYER in styles:
            _check_layer(styles[_PAGE_LAYER], f"{STYLES_KEY}.{_PAGE_LAYER}", of_page=True)
        kinds = styles.get(_KIND_LAYERS, {})
        where = f"{STYLES_KEY}.{_KIND_LAYERS}"
        if not isinstance(kinds, Mapping):
            _refuse(where, "must be an object")
        for name, layer in kinds.items():
            if not _is_group(name):
                _refuse(where, f'has "{name}", which is no kind group')
            _check_layer(layer, f"{where}.{name}", of_page=False)
    for index, tile in enumerate(_tiles(page)):
        if isinstance(tile, Mapping) and (fault := _own_fault(tile.get(OWN_KEY))) is not None:
            _refuse(f"items[{index}].{OWN_KEY}", fault)


def layer_values(page: Mapping[str, Any]) -> list[tuple[str, str, Any]]:
    """Every value a page's layers hold: ``(the layer's place inside the page,
    key, value)``, for a check of what is inside a value."""
    whole, kinds = _layers(page)
    named = [(f"{STYLES_KEY}.{_PAGE_LAYER}", whole)]
    named += [
        (f"{STYLES_KEY}.{_KIND_LAYERS}.{name}", layer)
        for name, layer in kinds.items()
        if isinstance(layer, Mapping)
    ]
    return [(where, key, value) for where, layer in named for key, value in layer.items()]


def clean_styles(page: Mapping[str, Any]) -> dict[str, Any]:
    """``page`` less what :func:`check_styles` would refuse, for a file and
    for a device's save, which are never refused for it. A page with neither
    key comes back as it is."""
    if not _is_styled(page):
        return dict(page)
    out = dict(page)
    if STYLES_KEY in out:
        styles = out[STYLES_KEY]
        if not isinstance(styles, Mapping):
            del out[STYLES_KEY]
        else:
            whole, kinds = _layers(page)
            held: dict[str, Any] = {}
            if isinstance(styles.get(_PAGE_LAYER), Mapping):
                held[_PAGE_LAYER] = _clean_layer(whole, of_page=True)
            if isinstance(styles.get(_KIND_LAYERS), Mapping):
                held[_KIND_LAYERS] = {
                    name: _clean_layer(layer, of_page=False)
                    for name, layer in kinds.items()
                    if _is_group(name) and isinstance(layer, Mapping)
                }
            out[STYLES_KEY] = held
    if isinstance(out.get("items"), list):
        out["items"] = [
            _clean_own(tile) if isinstance(tile, Mapping) and OWN_KEY in tile else tile
            for tile in out["items"]
        ]
    return out


def _clean_layer(layer: Mapping[str, Any], *, of_page: bool) -> dict[str, Any]:
    return {k: v for k, v in layer.items() if _layer_fault(k, v, of_page=of_page) is None}


def _clean_own(tile: Mapping[str, Any]) -> dict[str, Any]:
    keys = [key for key in dict.fromkeys(own_keys(tile)) if key in KEYS]
    if keys:
        return {k: (keys if k == OWN_KEY else v) for k, v in tile.items()}
    return {k: v for k, v in tile.items() if k != OWN_KEY}
