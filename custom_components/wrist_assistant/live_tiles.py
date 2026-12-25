"""Live tiles: what a finger does on the tile itself, on both devices.

A tile with ``tileControl`` ``live`` is drawn and used as one of the faces of
the table ``live_tiles.json``, a byte for byte copy of the panel's
``frontend/src/watch-pages/live-tiles.json``, with a ``live`` object beside it
(app repo ``docs/live_tiles_plan_2026-12.md``)::

    {"face": "climate", "with": {"humidity": "sensor.x"}, "set": {"big": "now"}}

This is the part of the panel's ``live-tiles.ts`` the server needs, in one
place: which faces an entity has (:func:`face_fits`, :func:`first_face`), what
fills a role (:func:`role_found`, :func:`found_roles`), what a new tile stores
(:func:`live_fields`), the face a stored tile has (:func:`tile_face`,
:func:`tile_faces`), whether
a size holds it (:func:`size_fits`), which apps draw them (:func:`draws_live`),
the pages a tile opens (:func:`opens_pages`, :func:`rename_pages`,
:func:`drop_page`), and a tile or a page without its passwords, for whatever
leaves the home (:func:`strip_secrets`, :func:`without_secrets`). The cases of ``frontend/test/fixtures-pages/live`` hold the
two together.

A face is its id, a key of :data:`FACES`. An entity is a mapping, a registry
row or a state: ``id`` or ``entity_id``, and when known ``name``,
``device_class``, ``state`` and ``attributes``; a name or a class the row does
not say is read from the attributes.

Pure, with no Home Assistant import.
"""

from __future__ import annotations

import json
import math
import re
from collections.abc import Collection, Iterable, Mapping, Sequence
from pathlib import Path
from typing import Any

TABLE: dict[str, Any] = json.loads(
    (Path(__file__).parent / "live_tiles.json").read_text(encoding="utf-8")
)
# The value of ``tileControl``, the key beside it, and the start and the kind
# of a tile's id with no single entity.
LIVE_CONTROL: str = TABLE["control"]
LIVE_KEY: str = TABLE["key"]
ID_PREFIX: str = TABLE["idPrefix"]
LIVE_KIND: str = ID_PREFIX.rstrip(".")
FACES: dict[str, dict[str, Any]] = {face["id"]: face for face in TABLE["faces"]}
# The options that hold a password (``secret``), of any face.
_SECRETS: frozenset[str] = frozenset(
    option["key"] for face in TABLE["faces"] for option in face["set"] if option.get("secret")
)
PAGES: dict[str, dict[str, Any]] = {page["id"]: page for page in TABLE["pages"]}
OUTSIDE_WORDS: tuple[str, ...] = tuple(TABLE["outsideWords"])

# The first app that draws live tiles, by platform (device_platform.py). A
# platform that is not here has no such app yet.
MIN_APP_VERSION: dict[str, tuple[int, int, int]] = {
    "ios": (3, 3, 0),
    "watchos": (3, 3, 0),
    "android": (0, 2, 0),
    "wearos": (0, 2, 0),
}
# And the first build of exactly that version: builds of 3.3.0 without live
# tiles are out. Build numbers start again with each version, so a later
# version passes on its own.
# A Wear OS build is the phone's plus 100000000.
MIN_APP_BUILD: dict[str, int] = {"ios": 6, "watchos": 6, "android": 6, "wearos": 100000006}

# The domains whose entities are told apart by their device class.
_CLASSED = frozenset({"sensor", "binary_sensor", "cover", "media_player", "event"})
_NOT_WORDS = re.compile(r"[\W_]+")


def draws_live(app_version: Any, app_build: Any, platform: Any, kind: str | None, said: Any = None) -> bool:
    """Whether a device draws live tiles: what its app ``said`` when it asked
    for itself, else its stored ``app_version``, ``app_build`` and ``platform``
    (``kind`` is ``iphone`` or ``watch``). A device that never told its version
    does not, nor one of the first version that never told its build."""
    if isinstance(said, bool):
        return said
    from .device_platform import resolve_platform

    runs = resolve_platform(size_kind(kind) if kind else kind, platform)
    least = MIN_APP_VERSION.get(runs)
    found = re.match(r"\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?", app_version) if isinstance(app_version, str) else None
    if least is None or found is None:
        return False
    have = tuple(int(part or 0) for part in found.groups())
    if have != least:
        return have > least
    build = re.match(r"\s*(\d+)", app_build) if isinstance(app_build, str) else None
    return build is not None and int(build[1]) >= MIN_APP_BUILD[runs]


# ── an entity ────────────────────────────────────────────────────────────


def domain_of(entity_id: Any) -> str:
    return entity_id.split(".", 1)[0] if isinstance(entity_id, str) else ""


def _id(row: Mapping[str, Any]) -> str:
    return row["id"] if "id" in row else row["entity_id"]


def _attributes(row: Mapping[str, Any]) -> Mapping[str, Any]:
    found = row.get("attributes")
    return found if isinstance(found, Mapping) else {}


def plain_words(text: str) -> str:
    return f" {_NOT_WORDS.sub(' ', text.lower()).strip()} "


def has_word(text: str, words: Iterable[str]) -> bool:
    """Whether one of the words stands in the text as a word of its own:
    "washer" is in "Washer Status" and not in "Dishwasher"."""
    plain = plain_words(text)
    return any(plain_words(word) in plain for word in words)


def name_text(row: Mapping[str, Any]) -> str:
    name = row.get("name") or _attributes(row).get("friendly_name")
    return f"{name if isinstance(name, str) else ''} {_id(row)}"


def device_class(row: Mapping[str, Any]) -> str:
    raw = row.get("device_class") or _attributes(row).get("device_class")
    return raw.strip().lower() if isinstance(raw, str) else ""


def has_features(row: Mapping[str, Any], bits: int) -> bool:
    raw = _attributes(row).get("supported_features")
    return isinstance(raw, int) and not isinstance(raw, bool) and raw & bits == bits


def has_color_mode(row: Mapping[str, Any], modes: Collection[str]) -> bool:
    own = _attributes(row).get("supported_color_modes")
    return isinstance(own, (list, tuple, set, frozenset)) and any(mode in modes for mode in own)


def is_numeric(row: Mapping[str, Any]) -> bool:
    if isinstance(_attributes(row).get("unit_of_measurement"), str):
        return True
    try:
        return math.isfinite(float(row.get("state")))  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return False


def _fit_holds(fit: Mapping[str, Any], row: Mapping[str, Any], found: Collection[str]) -> bool:
    if fit.get("none"):
        return _id(row).startswith(ID_PREFIX)
    if domain_of(_id(row)) not in fit["domains"]:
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
    if "modes" in fit and not has_color_mode(row, fit["modes"]):
        return False
    if "has" in fit and _attributes(row).get(fit["has"]) is not True:
        return False
    return all(role in found for role in fit.get("roles", ()))


def face_fits(face: str, row: Mapping[str, Any], found: Collection[str] = ()) -> bool:
    """Whether the face is offered for the entity. ``found`` are the roles
    something was found for (:func:`found_roles`)."""
    return any(_fit_holds(fit, row, found) for fit in FACES[face]["fits"])


def first_face(row: Mapping[str, Any], found: Collection[str] = ()) -> str | None:
    """The face a tile of the entity shows with none written, and with
    ``found`` the one a new tile of it starts as (a switch with a meter is a
    plug). None for one that has only faces to pick."""
    return next(
        (
            face
            for face, spec in FACES.items()
            if any(fit.get("first") and _fit_holds(fit, row, found) for fit in spec["fits"])
        ),
        None,
    )


def faces_without_entity() -> list[str]:
    """The faces of a tile with no single entity."""
    return [face for face, spec in FACES.items() if any(fit.get("none") for fit in spec["fits"])]


def size_kind(kind: str) -> str:
    """The kind of device whose sizes hold for a page of ``kind``: the table
    has none of an iPad, whose tiles are an iPhone's."""
    return "iphone" if kind == "ipad" else kind


def size_fits(face: str, kind: str, cols: int, rows: int) -> bool:
    """Whether a tile of this size has room for the face on ``watch``,
    ``iphone`` or ``ipad``; a smaller one is drawn as a button."""
    return any(cols >= c and rows >= r for c, r in FACES[face]["size"][size_kind(kind)]["least"])


# ── roles and options ────────────────────────────────────────────────────


def _role(face: str, role: str) -> dict[str, Any]:
    return next(one for one in FACES[face]["with"] if one["role"] == role)


def not_words(face: str, role: str) -> Sequence[str]:
    """The words of what never fills the role by itself (``not``)."""
    return _role(face, role).get("not", ())


def _score(role: Mapping[str, Any], row: Mapping[str, Any]) -> int:
    """How well the entity fills the role by itself: 0 not at all."""
    if domain_of(_id(row)) not in role.get("own", role["domains"]):
        return 0
    word = "words" in role and has_word(name_text(row), role["words"])
    if role.get("named") and not word:
        return 0
    if "not" in role and has_word(name_text(row), role["not"]):
        return 0
    if "classes" not in role and "words" not in role:
        return 1
    classed = "classes" in role and (
        device_class(row) in role["classes"] or domain_of(_id(row)) not in _CLASSED
    )
    return (2 if word else 0) + (1 if classed else 0)


def _shows(role: Mapping[str, Any], row: Mapping[str, Any], place: str) -> bool:
    """Whether an entity may fill a role by itself: nothing hidden or turned
    off, and only a role with ``all`` (batteries, updates) takes what is for
    setup or for diagnostics. A diagnostic sensor is of use on its own device
    too. A row that does not say is taken."""
    if row.get("hidden") or row.get("disabled"):
        return False
    category = row.get("entity_category")
    return bool(role.get("all")) or category != "config" and (place == "device" or category != "diagnostic")


def _is_apart(role: Mapping[str, Any], own: Mapping[str, Any] | None, row: Mapping[str, Any]) -> bool:
    """Whether the entity is of another thing of the same kind than the tile's
    own: the hot tub's heater is no pool's."""
    if own is None:
        return False
    groups = role.get("apart", ())
    mine = [has_word(name_text(own), words) for words in groups]
    theirs = [has_word(name_text(row), words) for words in groups]
    return any(mine) and any(theirs) and not any(a and b for a, b in zip(mine, theirs, strict=True))


def is_apart(face: str, role: str, own: Mapping[str, Any], row: Mapping[str, Any]) -> bool:
    """``_is_apart`` for a role of a face."""
    return _is_apart(_role(face, role), own, row)


def role_found(
    face: str,
    role: str,
    places: Mapping[str, Sequence[Mapping[str, Any]]],
    own: Mapping[str, Any] | None = None,
) -> list[str]:
    """What fills the role when the tile, of the entity ``own``, says nothing
    (``reads.find``)."""
    spec = _role(face, role)
    for place in spec["find"]:
        fits = [
            # Among equals of a role of one the earlier domain wins.
            (-score, 0 if spec["many"] else spec["domains"].index(domain_of(_id(row))), name_text(row).casefold(), _id(row))
            for row in places.get(place, ())
            if _shows(spec, row, place) and not _is_apart(spec, own, row) and (score := _score(spec, row))
        ]
        if fits:
            fits.sort()
            return [entity_id for *_, entity_id in (fits if spec["many"] else fits[:1])]
    return []


def found_roles(row: Mapping[str, Any], beside: Iterable[Mapping[str, Any]]) -> set[str]:
    """The roles a face of the entity asks for (a plug's power meter) that an
    entity ``beside`` it, of its own device, can fill."""
    asked = {
        (face, role)
        for face, spec in FACES.items()
        for fit in spec["fits"]
        if domain_of(_id(row)) in fit.get("domains", ())
        for role in fit.get("roles", ())
    }
    others = [other for other in beside if _id(other) != _id(row)]
    return {
        role
        for face, role in asked
        if "device" in (spec := _role(face, role))["find"]
        and any(_shows(spec, other, "device") and _score(spec, other) > 0 for other in others)
    }


def auto_choice(face: str, key: str, row: Mapping[str, Any]) -> str | None:
    """The choice of an ``auto`` option read from the entity (``reads.auto``)."""
    choices = next(one for one in FACES[face]["set"] if one["key"] == key)["choices"]
    best: tuple[int, str] | None = None
    for choice in choices:
        if "domains" in choice and domain_of(_id(row)) not in choice["domains"]:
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
    return {"tileControl": LIVE_CONTROL, **({LIVE_KEY: live} if live else {})}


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
    return tile.get("tileControl") == LIVE_CONTROL or domain_of(tile.get("entityId")) == LIVE_KIND


def tile_face(tile: Mapping[str, Any]) -> str | None:
    """The face a stored tile is drawn as, by its entity id alone, or None
    where a button is drawn or only the entity's device class could say."""
    if not is_live(tile) or not isinstance(tile.get("entityId"), str):
        return None
    named = _live(tile).get("face")
    if not isinstance(named, str) or not named:
        return first_face({"id": tile["entityId"]})
    if named not in FACES:
        return None
    kind = domain_of(tile["entityId"])
    fits = any(
        kind == LIVE_KIND if fit.get("none") else kind in fit.get("domains", ())
        for fit in FACES[named]["fits"]
    )
    return named if fits else None


def tile_faces(tile: Mapping[str, Any]) -> list[str]:
    """The faces a stored tile may be drawn as, by its entity id alone: the
    one it stores, or every first face of its kind, since a cover, a
    temperature or a TV is told by its device class."""
    if not is_live(tile) or _live(tile).get("face"):
        face = tile_face(tile)
        return [face] if face else []
    kind = domain_of(tile.get("entityId"))
    return [
        face
        for face, spec in FACES.items()
        if any(fit.get("first") and kind in fit.get("domains", ()) for fit in spec["fits"])
    ]


# ── what stays in the home ─────────────────────────────────────────────────


def strip_secrets(tile: Mapping[str, Any]) -> dict[str, Any]:
    """A copy of a tile without its passwords (an option with ``secret``),
    and without a ``set`` or ``live`` that is empty then. An option left over
    from another face goes too. Copies between the devices of one home keep
    them; anything that leaves the home does not."""
    held = tile.get(LIVE_KEY)
    options = held.get("set") if isinstance(held, Mapping) else None
    if not isinstance(options, Mapping) or _SECRETS.isdisjoint(options):
        return dict(tile)
    live = {**held, "set": {key: value for key, value in options.items() if key not in _SECRETS}}
    if not live["set"]:
        del live["set"]
    out = {**tile, LIVE_KEY: live}
    if not live:
        del out[LIVE_KEY]
    return out


def without_secrets(value: Any) -> Any:
    """A copy of a page, a document of pages or whatever holds them, with
    every tile as :func:`strip_secrets` leaves it."""
    if isinstance(value, Mapping):
        return {key: without_secrets(one) for key, one in strip_secrets(value).items()}
    if isinstance(value, list | tuple):
        return [without_secrets(one) for one in value]
    return value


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
