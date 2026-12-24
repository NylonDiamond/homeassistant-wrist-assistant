"""Live tiles as Home Assistant reads them: which face an entity has, what
fills a role, how small a tile may be, and what a new live tile stores.

The table (``live_tiles.json``) is a byte for byte copy of the panel's
``frontend/src/watch-pages/live-tiles.json``, the table of record of the app
repo's ``docs/live_tiles_plan_2026-12.md``. The rules here are the panel's
``live-tiles.ts``, only the ones a ready-made page needs (``live_pages.py``).

An entity here is a plain row: ``id``, ``name``, ``device_class``,
``device_id``, ``area_id``, and its ``attributes`` and ``state`` when known.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

import json
import math
import re
from collections.abc import Iterable, Mapping, Sequence
from pathlib import Path
from typing import Any

from .device_platform import PLATFORM_IOS, PLATFORM_WATCHOS, resolve_platform

TABLE: dict[str, Any] = json.loads(
    (Path(__file__).parent / "live_tiles.json").read_text(encoding="utf-8")
)
CONTROL: str = TABLE["control"]
KEY: str = TABLE["key"]
ID_PREFIX: str = TABLE["idPrefix"]
FACES: dict[str, dict[str, Any]] = {face["id"]: face for face in TABLE["faces"]}
PAGES: dict[str, dict[str, Any]] = {page["id"]: page for page in TABLE["pages"]}
OUTSIDE_WORDS: tuple[str, ...] = tuple(TABLE["outsideWords"])

# The first app that draws live tiles, by platform. A platform that is not
# here has no such app yet.
MIN_APP_VERSION: dict[str, tuple[int, ...]] = {PLATFORM_IOS: (3, 3), PLATFORM_WATCHOS: (3, 3)}

# The domains whose entities are told apart by their device class.
_CLASSED = frozenset({"sensor", "binary_sensor", "cover", "media_player", "event"})
_NOT_WORDS = re.compile(r"[\W_]+")


def draws_live(app_version: Any, platform: Any, kind: str | None, said: Any = None) -> bool:
    """Whether a device draws live tiles: what its app ``said`` when it asked
    for itself, else its stored ``app_version`` and ``platform`` (``kind`` is
    ``iphone`` or ``watch``). A device that never told its version does not."""
    if isinstance(said, bool):
        return said
    least = MIN_APP_VERSION.get(resolve_platform(kind, platform))
    found = re.match(r"\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?", app_version) if isinstance(app_version, str) else None
    if least is None or found is None:
        return False
    return tuple(int(part or 0) for part in found.groups()) >= least


# ── an entity ────────────────────────────────────────────────────────────


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def plain_words(text: str) -> str:
    return f" {_NOT_WORDS.sub(' ', text.lower()).strip()} "


def has_word(text: str, words: Iterable[str]) -> bool:
    """Whether one of the words stands in the text as a word of its own:
    "washer" is in "Washer Status" and not in "Dishwasher"."""
    plain = plain_words(text)
    return any(plain_words(word) in plain for word in words)


def name_text(row: Mapping[str, Any]) -> str:
    name = row.get("name")
    return f"{name if isinstance(name, str) else ''} {row['id']}"


def device_class(row: Mapping[str, Any]) -> str:
    raw = row.get("device_class")
    return raw.strip().lower() if isinstance(raw, str) else ""


def _attributes(row: Mapping[str, Any]) -> Mapping[str, Any]:
    found = row.get("attributes")
    return found if isinstance(found, Mapping) else {}


def has_features(row: Mapping[str, Any], bits: int) -> bool:
    raw = _attributes(row).get("supported_features")
    return isinstance(raw, int) and not isinstance(raw, bool) and raw & bits == bits


def is_numeric(row: Mapping[str, Any]) -> bool:
    if isinstance(_attributes(row).get("unit_of_measurement"), str):
        return True
    try:
        return math.isfinite(float(row.get("state")))  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return False


def _fit_holds(fit: Mapping[str, Any], row: Mapping[str, Any], found: Iterable[str]) -> bool:
    if fit.get("none"):
        return row["id"].startswith(ID_PREFIX)
    if domain_of(row["id"]) not in fit["domains"]:
        return False
    if "classes" in fit and device_class(row) not in fit["classes"]:
        return False
    if fit.get("noClass") and device_class(row):
        return False
    if "features" in fit and not has_features(row, fit["features"]):
        return False
    if fit.get("numeric") and not is_numeric(row):
        return False
    if "words" in fit and not has_word(name_text(row), fit["words"]):
        return False
    return all(role in found for role in fit.get("roles", ()))


def face_fits(face: str, row: Mapping[str, Any], found: Iterable[str] = ()) -> bool:
    """Whether the face is offered for the entity. ``found`` are the roles
    something was found for."""
    return any(_fit_holds(fit, row, found) for fit in FACES[face]["fits"])


def first_face(row: Mapping[str, Any]) -> str | None:
    """The face a tile of the entity shows with none written."""
    return next(
        (
            face
            for face, spec in FACES.items()
            if any(fit.get("first") and _fit_holds(fit, row, ()) for fit in spec["fits"])
        ),
        None,
    )


def size_fits(face: str, kind: str, cols: int, rows: int) -> bool:
    """Whether a tile of this size has room for the face on that kind of
    device; a smaller one is drawn as a button."""
    return any(cols >= c and rows >= r for c, r in FACES[face]["size"][kind]["least"])


# ── roles and options ────────────────────────────────────────────────────


def _role(face: str, role: str) -> dict[str, Any]:
    return next(one for one in FACES[face]["with"] if one["role"] == role)


def _score(role: Mapping[str, Any], row: Mapping[str, Any]) -> int:
    if domain_of(row["id"]) not in role["domains"]:
        return 0
    word = "words" in role and has_word(name_text(row), role["words"])
    if role.get("named") and not word:
        return 0
    if "classes" not in role and "words" not in role:
        return 1
    classed = "classes" in role and (
        device_class(row) in role["classes"] or domain_of(row["id"]) not in _CLASSED
    )
    return (2 if word else 0) + (1 if classed else 0)


def role_found(face: str, role: str, places: Mapping[str, Sequence[Mapping[str, Any]]]) -> list[str]:
    """What fills the role when the tile says nothing (``reads.find``)."""
    spec = _role(face, role)
    for place in spec["find"]:
        fits = [
            (-score, name_text(row).casefold(), row["id"])
            for row in places.get(place, ())
            if (score := _score(spec, row))
        ]
        if fits:
            fits.sort()
            return [entity_id for *_, entity_id in (fits if spec["many"] else fits[:1])]
    return []


def auto_choice(face: str, key: str, row: Mapping[str, Any]) -> str | None:
    """The choice of an ``auto`` option read from the entity (``reads.auto``)."""
    choices = next(one for one in FACES[face]["set"] if one["key"] == key)["choices"]
    best: tuple[int, str] | None = None
    for choice in choices:
        if "domains" in choice and domain_of(row["id"]) not in choice["domains"]:
            continue
        if "classes" in choice and device_class(row) not in choice["classes"]:
            continue
        if "features" in choice and not has_features(row, choice["features"]):
            continue
        if "words" in choice and not has_word(name_text(row), choice["words"]):
            continue
        rank = 2 if "words" in choice else 1 if choice.keys() & {"classes", "domains", "features"} else 0
        if best is None or rank > best[0]:
            best = rank, choice["value"]
    return best[1] if best else choices[0]["value"]


def live_fields(
    face: str,
    row: Mapping[str, Any],
    roles: Mapping[str, str | Sequence[str]] | None = None,
    options: Mapping[str, Any] | None = None,
) -> dict[str, Any]:
    """``tileControl`` and ``live`` of a tile of ``row`` with this face, as
    the table's ``write`` says: the entity's own first face is left out, and
    so is an option at its default, and an empty part."""
    defaults = {one["key"]: one["default"] for one in FACES[face]["set"]}
    live: dict[str, Any] = {}
    if first_face(row) != face:
        live["face"] = face
    if roles:
        live["with"] = {
            role: value if isinstance(value, str) else list(value) for role, value in sorted(roles.items())
        }
    kept = {key: value for key, value in sorted((options or {}).items()) if value != defaults[key]}
    if kept:
        live["set"] = kept
    return {"tileControl": CONTROL, **({KEY: live} if live else {})}
