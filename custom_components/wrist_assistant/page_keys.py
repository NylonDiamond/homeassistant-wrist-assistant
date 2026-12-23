"""The keys of a page and a tile, and whether the apps can read a value.

``page_keys.json`` is a copy of the panel's ``page-keys.json``, the table the
iPhone app's own models are checked against: each key with its type, whether
it must be there, and its default. One value of the wrong type makes a whole
page unreadable on a watch, so what an editor sends key by key is held to the
table before it is stored (:mod:`page_edit`). The panel checks a whole page
the same way (``valueProblem`` in ``merge.ts``).

A key the table does not know is left alone: a newer app may write it.

Pure, with no Home Assistant import.
"""

from __future__ import annotations

import copy
import json
import math
import re
from collections.abc import Mapping
from pathlib import Path
from typing import Any

TABLE: dict[str, Any] = json.loads(
    (Path(__file__).parent / "page_keys.json").read_text(encoding="utf-8")
)
_ENUMS: dict[str, list[str]] = TABLE["enums"]
_TYPES: dict[str, dict[str, Any]] = {name: held["keys"] for name, held in TABLE["types"].items()}
PAGE_KEYS = _TYPES["page"]
TILE_KEYS = _TYPES["tile"]
# The tile keys that must be there, with what a new tile holds. ``id`` and
# ``entityId`` have no such value.
REQUIRED_TILE_DEFAULTS: dict[str, Any] = {
    key: spec["default"] for key, spec in TILE_KEYS.items() if spec["required"] and "default" in spec
}

_HEX = re.compile(r"#?[0-9A-Fa-f]{6}(?:[0-9A-Fa-f]{2})?")
_UUID = re.compile(r"[0-9A-Fa-f]{8}(?:-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}")
_COLOR_WORDS = frozenset(
    {"#RAINBOW", "#THEME", "yellow", "blue", "red", "green", "purple", "orange", "white"}
)
# The watch's own whole numbers are 32 bits long.
_INT_MIN, _INT_MAX = -(2**31), 2**31 - 1
# The type whose missing keys are filled in before a tile is stored
# (:func:`with_required`). Nothing fills in those of an object inside a page or
# a tile, and the apps decode one with a key short as no object at all, a
# page's `groups` as no pages at all: there every such key must be sent.
_FILLED_IN = "tile"


def is_uuid(value: Any) -> bool:
    return isinstance(value, str) and _UUID.fullmatch(value) is not None


def _is_color(value: str, *, empty: bool) -> bool:
    if value == "":
        return empty
    if value in _COLOR_WORDS or _HEX.fullmatch(value):
        return True
    parts = value.split("|")
    return len(parts) == 3 and parts[0] == "GRADIENT" and all(map(_HEX.fullmatch, parts[1:]))


def is_number(value: Any) -> bool:
    """Whether a JSON value is a number, which true and false are not."""
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _one_fault(kind: str, spec: Mapping[str, Any], value: Any) -> str | None:
    """What is wrong with one value of type ``kind``, as words after its name."""
    if kind == "bool":
        return None if isinstance(value, bool) else "is not true or false"
    if kind == "number":
        return None if is_number(value) else "is not a number"
    if kind == "int":
        if not is_number(value) or not float(value).is_integer():
            return "is not a whole number"
        return None if _INT_MIN <= value <= _INT_MAX else "is out of range"
    if kind == "object":
        if not isinstance(value, Mapping):
            return "is not an object"
        return _object_fault(spec["ref"], value) if "ref" in spec else None
    if kind not in ("string", "symbol", "entity", "uuid", "color", "enum"):
        # Any JSON at all, which the apps read on its own, and a type of a
        # newer table.
        return None
    if not isinstance(value, str):
        return "is not text"
    if kind == "uuid" and not is_uuid(value):
        return "is not a UUID"
    if kind == "color" and not _is_color(value, empty=spec.get("empty") is True):
        return "is not a color"
    if kind == "enum" and spec.get("strict") is not False:
        allowed = _ENUMS.get(spec.get("enum", ""))
        if allowed is not None and value not in allowed:
            return "is not one of its choices"
    return None


def _object_fault(name: str, held: Mapping[str, Any]) -> str | None:
    """What is wrong inside an object of a known type, a key that must be
    there (its default does not help, :data:`_FILLED_IN`) and is not among it."""
    for key, spec in _TYPES.get(name, {}).items():
        value = held.get(key)
        if value is None:
            if spec["required"] and (name != _FILLED_IN or "default" not in spec):
                return f"has no {key}"
        elif (fault := value_fault(spec, value)) is not None:
            return f"has a {key} that {fault}"
    return None


def value_fault(spec: Mapping[str, Any], value: Any) -> str | None:
    """What makes ``value`` unreadable for the key ``spec`` describes, as
    words after the key's name, or None when the apps read it."""
    kind = spec["type"]
    of = spec.get("of", "")
    if kind == "array":
        if not isinstance(value, list):
            return "is not a list"
        parts = value
    elif kind == "map":
        if not isinstance(value, Mapping):
            return "is not an object"
        parts = list(value.values())
    elif kind == "slideMap":
        if not isinstance(value, list) or len(value) % 2:
            return "is not a list of directions and values"
        if any(way not in _ENUMS["SlideDirection"] for way in value[::2]):
            return "has an unknown direction"
        parts = value[1::2]
    else:
        return _one_fault(kind, spec, value)
    for part in parts:
        if (fault := _one_fault(of, spec, part)) is not None:
            return f"holds a value that {fault}"
    return None


def values_fault(keys: Mapping[str, Mapping[str, Any]], values: Mapping[str, Any]) -> str | None:
    """The first of ``values`` the apps could not read, as a sentence, or
    None. ``keys`` is :data:`PAGE_KEYS` or :data:`TILE_KEYS`. ``null`` and a
    key the table does not know are passed over."""
    for key, value in values.items():
        if value is not None and key in keys and (fault := value_fault(keys[key], value)) is not None:
            return f"{key} {fault}"
    return None


def with_required(tile: Mapping[str, Any]) -> dict[str, Any]:
    """A new tile with every key the apps need, in the sorted order the
    phone writes. A ``null`` is no key."""
    held = {key: value for key, value in tile.items() if value is not None}
    return dict(sorted({**copy.deepcopy(REQUIRED_TILE_DEFAULTS), **held}.items()))
