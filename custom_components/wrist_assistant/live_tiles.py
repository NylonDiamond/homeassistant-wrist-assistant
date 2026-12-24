"""Live tiles: what a finger does on the tile itself, on both devices.

A tile with ``tileControl`` ``live`` is drawn and used as one of the faces of
the table ``live_tiles.json``, a copy of the panel's ``live-tiles.json``, with a
``live`` object beside it (app repo ``docs/live_tiles_plan_2026-12.md``)::

    {"face": "climate", "with": {"humidity": "sensor.x"}, "set": {"big": "now"}}

This is the part of the panel's ``live-tiles.ts`` the server needs: which face
an entity starts as (:func:`first_face`), the face a stored tile has
(:func:`tile_face`), whether a size holds it (:func:`size_fits`), and the pages
a tile opens (:func:`opens_pages`, :func:`rename_pages`, :func:`drop_page`).
The cases of ``frontend/test/fixtures-pages/live`` hold the two together.

Pure, with no Home Assistant import. An entity here is a mapping with
``entity_id`` and, when known, ``state`` and ``attributes``.
"""

from __future__ import annotations

import json
import math
import re
from collections.abc import Collection, Iterable, Mapping
from pathlib import Path
from typing import Any

TABLE: dict[str, Any] = json.loads(
    (Path(__file__).parent / "live_tiles.json").read_text(encoding="utf-8")
)
# The value of ``tileControl``, the key beside it, and the kind of a tile with
# no single entity.
LIVE_CONTROL: str = TABLE["control"]
LIVE_KEY: str = TABLE["key"]
LIVE_KIND: str = TABLE["idPrefix"].rstrip(".")
FACES: dict[str, dict[str, Any]] = {face["id"]: face for face in TABLE["faces"]}

# The domains whose entities are told apart by their device class.
_CLASSED = frozenset({"sensor", "binary_sensor", "cover", "media_player", "event"})
_NOT_WORDS = re.compile(r"[\W_]+")


# ── an entity ──────────────────────────────────────────────────────────────


def _kind(entity_id: Any) -> str:
    return entity_id.split(".", 1)[0] if isinstance(entity_id, str) else ""


def _attribute(entity: Mapping[str, Any], key: str) -> Any:
    attributes = entity.get("attributes")
    return attributes.get(key) if isinstance(attributes, Mapping) else None


def _device_class(entity: Mapping[str, Any]) -> str:
    raw = _attribute(entity, "device_class")
    return raw.strip().lower() if isinstance(raw, str) else ""


def _is_numeric(entity: Mapping[str, Any]) -> bool:
    if isinstance(_attribute(entity, "unit_of_measurement"), str):
        return True
    try:
        return math.isfinite(float(entity.get("state")))  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return False


def _plain(text: str) -> str:
    return f" {_NOT_WORDS.sub(' ', text.lower()).strip()} "


def _names(entity: Mapping[str, Any]) -> str:
    name = _attribute(entity, "friendly_name")
    return _plain(f"{name if isinstance(name, str) else ''} {entity['entity_id']}")


def _has_word(entity: Mapping[str, Any], words: Iterable[str]) -> bool:
    names = _names(entity)
    return any(_plain(word) in names for word in words)


def _fit_holds(fit: Mapping[str, Any], entity: Mapping[str, Any], found: Collection[str]) -> bool:
    if fit.get("none"):
        return _kind(entity["entity_id"]) == LIVE_KIND
    if _kind(entity["entity_id"]) not in fit.get("domains", ()):
        return False
    own = _device_class(entity)
    if ("classes" in fit and own not in fit["classes"]) or (fit.get("noClass") and own):
        return False
    if "features" in fit:
        raw = _attribute(entity, "supported_features")
        if not isinstance(raw, int) or raw & fit["features"] != fit["features"]:
            return False
    if fit.get("numeric") and not _is_numeric(entity):
        return False
    if "words" in fit and not _has_word(entity, fit["words"]):
        return False
    return all(role in found for role in fit.get("roles", ()))


def found_roles(entity: Mapping[str, Any], beside: Iterable[Mapping[str, Any]]) -> set[str]:
    """The roles a face of the entity asks for (a plug's power meter) that an
    entity ``beside`` it, of its own device, can fill."""
    asked = {
        (face["id"], role)
        for face in TABLE["faces"]
        for fit in face["fits"]
        if _kind(entity["entity_id"]) in fit.get("domains", ())
        for role in fit.get("roles", ())
    }
    others = [other for other in beside if other["entity_id"] != entity["entity_id"]]
    return {
        role["role"]
        for face_id, name in asked
        for role in FACES[face_id]["with"]
        if role["role"] == name and "device" in role["find"]
        and any(_role_score(role, other) > 0 for other in others)
    }


def _role_score(role: Mapping[str, Any], entity: Mapping[str, Any]) -> int:
    """How well the entity fills the role by itself: 0 not at all."""
    kind = _kind(entity["entity_id"])
    if kind not in role["domains"]:
        return 0
    words, classes = role.get("words"), role.get("classes")
    word = words is not None and _has_word(entity, words)
    if role.get("named") and not word:
        return 0
    if classes is None and words is None:
        return 1
    classed = classes is not None and (_device_class(entity) in classes or kind not in _CLASSED)
    return (2 if word else 0) + (1 if classed else 0)


def face_fits(face: Mapping[str, Any], entity: Mapping[str, Any], found: Collection[str] = ()) -> bool:
    """Whether the face is for the entity. ``found`` as :func:`found_roles`."""
    return any(_fit_holds(fit, entity, found) for fit in face["fits"])


def first_face(entity: Mapping[str, Any], found: Collection[str] = ()) -> dict[str, Any] | None:
    """The face a new tile of the entity starts as, or None for one that has
    only faces to pick."""
    return next(
        (
            face
            for face in TABLE["faces"]
            if any(fit.get("first") and _fit_holds(fit, entity, found) for fit in face["fits"])
        ),
        None,
    )


def faces_without_entity() -> list[dict[str, Any]]:
    """The faces of a tile with no single entity."""
    return [face for face in TABLE["faces"] if any(fit.get("none") for fit in face["fits"])]


# ── a tile ─────────────────────────────────────────────────────────────────


def _live(tile: Mapping[str, Any]) -> Mapping[str, Any]:
    held = tile.get(LIVE_KEY)
    return held if isinstance(held, Mapping) else {}


def _options(tile: Mapping[str, Any]) -> Mapping[str, Any]:
    held = _live(tile).get("set")
    return held if isinstance(held, Mapping) else {}


def is_live(tile: Mapping[str, Any]) -> bool:
    """Whether the tile is drawn and used as a live tile. One with no single
    entity is never anything else, whatever its ``tileControl`` says."""
    return tile.get("tileControl") == LIVE_CONTROL or _kind(tile.get("entityId")) == LIVE_KIND


def tile_face(tile: Mapping[str, Any]) -> dict[str, Any] | None:
    """The face a stored tile is drawn as, by its entity id alone, or None
    where a button is drawn or only the entity's device class could say."""
    if not is_live(tile) or not isinstance(tile.get("entityId"), str):
        return None
    named = _live(tile).get("face")
    if not isinstance(named, str) or not named:
        return first_face({"entity_id": tile["entityId"]})
    face, kind = FACES.get(named), _kind(tile["entityId"])
    if face is None:
        return None
    fits = any(
        kind == LIVE_KIND if fit.get("none") else kind in fit.get("domains", ())
        for fit in face["fits"]
    )
    return face if fits else None


def size_fits(face: Mapping[str, Any], device_kind: str, columns: int, rows: int) -> bool:
    """Whether a tile of this size has room for the face on ``watch`` or
    ``iphone``; a smaller one is drawn as a button."""
    return any(columns >= c and rows >= r for c, r in face["size"][device_kind]["least"])


# ── the pages a tile opens ─────────────────────────────────────────────────


def _page_options(tile: Mapping[str, Any]) -> list[dict[str, Any]]:
    face = FACES.get(str(_live(tile).get("face")))
    return [option for option in face["set"] if option["kind"] == "page"] if face else []


def opens_pages(tile: Mapping[str, Any]) -> list[str]:
    """The ids of the person's own pages a live tile opens (a room tile set to
    open one). A page picked for an option that is not in use is not opened."""
    if not is_live(tile):
        return []
    held = _options(tile)
    return [
        held[option["key"]]
        for option in _page_options(tile)
        if isinstance(held.get(option["key"]), str)
        and held[option["key"]]
        and all(held.get(key) == value for key, value in option.get("when", {}).items())
    ]


def rename_pages(tile: Mapping[str, Any], names: Mapping[str, str]) -> None:
    """Point the pages a live tile names at their new ids, in place. ``names``
    is by the old id in upper case."""
    held = _options(tile)
    for option in _page_options(tile):
        page = held.get(option["key"])
        if isinstance(page, str) and page.upper() in names:
            held[option["key"]] = names[page.upper()]  # type: ignore[index]


def drop_page(tile: dict[str, Any], gone: Collection[str]) -> bool:
    """Take a page that is gone (an id in upper case) out of a live tile, in
    place: a tap does what the face does by itself. Whether it held one."""
    changed = False
    for option in _page_options(tile):
        held = _options(tile)
        page = held.get(option["key"])
        if not isinstance(page, str) or page.upper() not in gone:
            continue
        for key in (option["key"], *option.get("when", {})):
            held.pop(key, None)  # type: ignore[attr-defined]
        if not held:
            del tile[LIVE_KEY]["set"]
        changed = True
    return changed
