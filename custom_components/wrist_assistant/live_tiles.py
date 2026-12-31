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
a size holds it (:func:`size_fits`), which apps draw them (:func:`draws_live`)
and which the later looks and the styles too (:func:`draws_looks`,
:func:`needs_looks`) and the tiles for new subjects (:func:`draws_subjects`,
:func:`needs_subjects`), the pages a tile opens (:func:`opens_pages`, :func:`rename_pages`,
:func:`drop_page`), and a tile or a page without its passwords, for whatever
leaves the home (:func:`strip_secrets`, :func:`without_secrets`). The cases of
``frontend/test/fixtures-pages/live`` hold the two together.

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
from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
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
# The options that name somebody of the family book (kind ``book``): a child, a
# baby, a person with medicines. Another face may have words under such a key.
_BOOK_KEYS: frozenset[str] = frozenset({"kid", "baby", "who"})
# What only this home knows: those, and a folder of its pictures (kind ``folder``).
_HOME_KEYS: frozenset[str] = _BOOK_KEYS | {"folder"}
PAGES: dict[str, dict[str, Any]] = {page["id"]: page for page in TABLE["pages"]}
OUTSIDE_WORDS: tuple[str, ...] = tuple(TABLE["outsideWords"])
# The faces of the second round of looks (boards 41 and on), and the key of a
# whole style, on a page or on a tile. Apps that draw live tiles were out before
# either, and read such a tile as a button and pass the key over.
LOOK_FACES: frozenset[str] = frozenset(
    face["id"] for face in TABLE["faces"] if (face["board"] or 0) >= 41
)
# The look a ready-made page takes in place of an older one, by the older one:
# one that is read at once (:func:`modern_face`).
MODERN: dict[str, str] = TABLE["modern"]
# What a new tile starts as where that is not its first face (:func:`start_as`).
STARTS: dict[str, Any] = TABLE["starts"]
PLAIN_START: dict[str, Any] = {"size": STARTS["plain"]}
# Those for new subjects (boards 53 and on: a game, the family book, a grill) and
# those the ready-made pages are made of since (boards 58 to 60),
# which are later looks too: an app that draws these draws all of them.
SUBJECT_FACES: frozenset[str] = frozenset(
    face["id"] for face in TABLE["faces"] if (face["board"] or 0) >= 53
)
# The two for an ad blocker, whose pause must never last (timed_actions.py).
AD_BLOCKER_FACES = ("adblock", "mothlamp")
# Those of a switch that only a hold and a slide over the whole tile may turn on.
SLIDE_TO_START_FACES: frozenset[str] = frozenset({"sauna", "saunaglass"})
DRESS_KEY = "dress"
# What a finger that holds and slides sets on a tile (``slides`` of the table).
SLIDE_KEY = "slide"
# The tile keys that say what a tap and what a hold does.
TAP_KEY = "tapDoes"
HOLD_KEY = "holdDoes"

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
# The same for what :func:`needs_looks` names.
MIN_LOOKS_VERSION: dict[str, tuple[int, int, int]] = dict.fromkeys(MIN_APP_VERSION, (3, 3, 0))
MIN_LOOKS_BUILD: dict[str, int] = {"ios": 7, "watchos": 7, "android": 7, "wearos": 100000007}
# And for what :func:`needs_subjects` names.
MIN_SUBJECTS_VERSION: dict[str, tuple[int, int, int]] = dict.fromkeys(MIN_APP_VERSION, (3, 3, 0))
MIN_SUBJECTS_BUILD: dict[str, int] = {"ios": 10, "watchos": 10, "android": 8, "wearos": 100000008}
# And the first build that reads a tile's own hold and slide (SLIDE_KEY; the
# panel has the same in MIN_BUILD_FOR_SLIDES of version.ts): an older app passes
# the key over and does what the design does.
MIN_SLIDES_VERSION: dict[str, tuple[int, int, int]] = dict.fromkeys(MIN_APP_VERSION, (3, 3, 0))
MIN_SLIDES_BUILD: dict[str, int] = {"ios": 11, "watchos": 11, "android": 8, "wearos": 100000008}
# And the first build that reads TAP_KEY, HOLD_KEY and a slide that sets another
# device (MIN_BUILD_FOR_TOUCH of version.ts): an older app passes them over.
MIN_TOUCH_VERSION: dict[str, tuple[int, int, int]] = dict.fromkeys(MIN_APP_VERSION, (3, 3, 0))
MIN_TOUCH_BUILD: dict[str, int] = {"ios": 12, "watchos": 12, "android": 9, "wearos": 100000009}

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
    return _is_from(app_version, app_build, platform, kind, MIN_APP_VERSION, MIN_APP_BUILD)


def draws_looks(app_version: Any, app_build: Any, platform: Any, kind: str | None) -> bool:
    """Whether a device draws the later looks and the whole styles too, as
    :func:`draws_live` reads its stored version. What an app says of itself is
    no answer here: one from before them says that it draws live tiles."""
    return _is_from(app_version, app_build, platform, kind, MIN_LOOKS_VERSION, MIN_LOOKS_BUILD)


def draws_subjects(app_version: Any, app_build: Any, platform: Any, kind: str | None) -> bool:
    """Whether a device draws the tiles for new subjects too, as
    :func:`draws_looks` reads its stored version."""
    return _is_from(app_version, app_build, platform, kind, MIN_SUBJECTS_VERSION, MIN_SUBJECTS_BUILD)


def draws_slides(app_version: Any, app_build: Any, platform: Any, kind: str | None) -> bool:
    """Whether a device reads what a hold and a slide sets on a tile
    (``slide``), as :func:`draws_looks` reads its stored version."""
    return _is_from(app_version, app_build, platform, kind, MIN_SLIDES_VERSION, MIN_SLIDES_BUILD)


def reads_touch(app_version: Any, app_build: Any, platform: Any, kind: str | None) -> bool:
    """Whether a device reads what a tap and a hold do on a tile (``tapDoes``,
    ``holdDoes``) and a slide that sets another device, as :func:`draws_looks`
    reads its stored version."""
    return _is_from(app_version, app_build, platform, kind, MIN_TOUCH_VERSION, MIN_TOUCH_BUILD)


def _is_from(
    app_version: Any,
    app_build: Any,
    platform: Any,
    kind: str | None,
    versions: Mapping[str, tuple[int, int, int]],
    builds: Mapping[str, int],
) -> bool:
    from .device_platform import resolve_platform

    runs = resolve_platform(size_kind(kind) if kind else kind, platform)
    least = versions.get(runs)
    found = re.match(r"\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?", app_version) if isinstance(app_version, str) else None
    if least is None or found is None:
        return False
    have = tuple(int(part or 0) for part in found.groups())
    if have != least:
        return have > least
    build = re.match(r"\s*(\d+)", app_build) if isinstance(app_build, str) else None
    return build is not None and int(build[1]) >= builds[runs]


def needs_looks(held: Mapping[str, Any]) -> bool:
    """Whether a page or a tile has something only :func:`draws_looks` apps
    draw: a style, or a face of the later looks. A tile whose device class
    could make it one of either kind counts as an older one."""
    if held.get(DRESS_KEY) not in (None, "", "none"):
        return True
    items = held.get("items")
    if isinstance(items, list):
        return any(needs_looks(tile) for tile in items if isinstance(tile, Mapping))
    faces = tile_faces(held)
    return bool(faces) and LOOK_FACES.issuperset(faces)


def needs_subjects(held: Mapping[str, Any]) -> bool:
    """Whether a page or a tile has something only :func:`draws_subjects` apps
    draw, as :func:`needs_looks` says it of the later looks."""
    items = held.get("items")
    if isinstance(items, list):
        return any(needs_subjects(tile) for tile in items if isinstance(tile, Mapping))
    faces = tile_faces(held)
    return bool(faces) and SUBJECT_FACES.issuperset(faces)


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


def _strings(row: Mapping[str, Any], key: str) -> list[str]:
    """The texts of a list among the attributes, none where there is no list."""
    held = _attributes(row).get(key)
    return [one for one in held if isinstance(one, str)] if isinstance(held, (list, tuple, set, frozenset)) else []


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
    if any(key not in _attributes(row) for key in fit.get("attributes", ())):
        return False
    if any(set(values).isdisjoint(_strings(row, key)) for key, values in fit.get("lists", {}).items()):
        return False
    if "units" in fit and _attributes(row).get("unit_of_measurement") not in fit["units"]:
        return False
    if fit.get("group") and not _strings(row, "entity_id"):
        return False
    return all(role in found for role in fit.get("roles", ()))


def face_fits(face: str, row: Mapping[str, Any], found: Collection[str] = ()) -> bool:
    """Whether the face is offered for the entity. ``found`` are the roles
    something was found for (:func:`found_roles`)."""
    return any(_fit_holds(fit, row, found) for fit in FACES[face]["fits"])


def is_ad_blocker(row: Mapping[str, Any]) -> bool:
    """Whether the switch is an ad blocker: one of its faces is offered for it."""
    return any(face_fits(face, row) for face in AD_BLOCKER_FACES)


def slides_to_start(document: Mapping[str, Any], entity_id: str) -> bool:
    """Whether a device's pages have a tile of this switch that starts it only
    with a slide."""
    pages = document.get("pages")
    return any(
        isinstance(tile, Mapping) and tile.get("entityId") == entity_id and is_live(tile)
        and _live(tile).get("face") in SLIDE_TO_START_FACES
        for page in (pages if isinstance(pages, list) else ()) if isinstance(page, Mapping)
        for tile in (page.get("items") if isinstance(page.get("items"), list) else ())
    )


def first_face(
    row: Mapping[str, Any], found: Collection[str] = (), looks: bool = True, subjects: bool = True
) -> str | None:
    """The face a tile of the entity shows with none written, and with
    ``found`` the one a new tile of it starts as (a switch with a meter is a
    plug). None for one that has only faces to pick. ``looks`` False is for an
    app that does not draw the later looks (:func:`draws_looks`): a smoke
    detector has no first face there. ``subjects`` False is for one that draws
    those and not the tiles for new subjects (:func:`draws_subjects`)."""
    return next(
        (
            face
            for face, spec in FACES.items()
            if (looks or face not in LOOK_FACES)
            and (subjects or face not in SUBJECT_FACES)
            and any(fit.get("first") and _fit_holds(fit, row, found) for fit in spec["fits"])
        ),
        None,
    )


def start_as(
    row: Mapping[str, Any], found: Collection[str] = (), looks: bool = True, subjects: bool = True
) -> tuple[str | None, Mapping[str, Any]]:
    """What a new tile of the entity starts as: a face, or a plain tile's size
    with what it is under the finger, no ``control`` for a plain button
    (``starts`` of the table; ``liveStart`` in the panel)."""
    kind = row["entity_id"].split(".", 1)[0]
    first = first_face(row, found, looks, subjects)
    if first is None:
        other = STARTS["else"].get(kind)
        if other is not None and _face_offered(other, looks, subjects) and face_fits(other, row, found):
            return other, {}
        return None, STARTS["controls"].get(kind, PLAIN_START)
    if first in STARTS["instead"]:
        instead = STARTS["instead"][first]
        if instead is None:
            return None, PLAIN_START
        if _face_offered(instead, looks, subjects) and face_fits(instead, row, found):
            return instead, {}
    return modern_face(first, row, subjects, looks), {}


def _face_offered(face: str, looks: bool, subjects: bool) -> bool:
    return (looks or face not in LOOK_FACES) and (subjects or face not in SUBJECT_FACES)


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


def _strays(role: Mapping[str, Any], own: Mapping[str, Any] | None, row: Mapping[str, Any]) -> int:
    """How many such words the entity has that the tile's own has not: beside a
    fridge its own sensor comes before the one of its freezer."""
    if own is None:
        return 0
    return sum(
        has_word(name_text(row), words) and not has_word(name_text(own), words) for words in role.get("apart", ())
    )


def is_apart(face: str, role: str, own: Mapping[str, Any], row: Mapping[str, Any]) -> bool:
    """``_is_apart`` for a role of a face."""
    return _is_apart(_role(face, role), own, row)


def role_found(
    face: str,
    role: str,
    places: Mapping[str, Sequence[Mapping[str, Any]]],
    own: Mapping[str, Any] | None = None,
    energy: Callable[[str], Sequence[str]] | None = None,
) -> list[str]:
    """What fills the role when the tile, of the entity ``own``, says nothing
    (``reads.find``). ``energy`` gives what the Energy settings name for a role
    (:func:`energy_found`)."""
    spec = _role(face, role)
    for place in spec["find"]:
        if place in ("members", "energy"):
            # A group and the Energy settings name theirs themselves: no word
            # or class is asked of these.
            if place == "members":
                named = [] if own is None else [
                    one for one in _strings(own, "entity_id") if domain_of(one) in spec["domains"]
                ]
            else:
                named = [] if energy is None else list(energy(role))
            if named:
                return named if spec["many"] else named[:1]
            continue
        fits = [
            # Among equals of a role of one the earlier domain wins.
            (
                -score,
                _strays(spec, own, row),
                0 if spec["many"] else spec["domains"].index(domain_of(_id(row))),
                name_text(row).casefold(),
                _id(row),
            )
            for row in places.get(place, ())
            if (own is None or _id(row) != _id(own)) and _shows(spec, row, place) and not _is_apart(spec, own, row) and (score := _score(spec, row))
        ]
        if fits:
            fits.sort()
            return [entity_id for *_, entity_id in (fits if spec["many"] else fits[:1])]
    return []


# The roles the Energy settings fill with a meter, and the kind of source each
# is the meter of. Any other role of theirs is the live power of its own kind.
_METERS = {"meter": "grid", "water": "water", "gas": "gas"}
_ENTITY_ID = re.compile(r"[a-z0-9_]+\.[a-z0-9_]+")


def energy_found(
    role: str,
    settings: Mapping[str, Any] | None,
    beside: Callable[[str], Iterable[Mapping[str, Any]]] = lambda _meter: (),
) -> list[str]:
    """What the person's Energy settings name for a role (``reads.find``,
    energy): the live power of a source or of the single devices, the meters of
    the grid, the water and the gas, what these cost, the devices that are in no
    other (``lines``) or the sensor of the grid's price. ``beside`` gives the
    entities of a meter's own device: where no power sensor is named, the one
    there is taken."""
    if not isinstance(settings, Mapping):
        return []

    def rows(held: Mapping[str, Any], key: str) -> list[Mapping[str, Any]]:
        found = held.get(key)
        return [row for row in found if isinstance(row, Mapping)] if isinstance(found, list) else []

    def entities(found: Iterable[Any]) -> list[str]:
        # A statistic from outside ("energy:grid") is no entity.
        return list(dict.fromkeys(one for one in found if isinstance(one, str) and _ENTITY_ID.fullmatch(one)))

    def inside(row: Mapping[str, Any]) -> list[Mapping[str, Any]]:
        # Older settings keep the meters of the grid in a list of the row.
        return [row, *rows(row, "flow_from")]

    def meters(row: Mapping[str, Any]) -> list[Any]:
        own = row.get("stat_energy_from") or row.get("stat_consumption")
        return [own, *(one.get("stat_energy_from") for one in rows(row, "flow_from"))]

    def power(row: Mapping[str, Any]) -> list[Any]:
        rates = [one.get("stat_rate") for one in (row, *rows(row, "power"))]
        if any(isinstance(rate, str) for rate in rates):
            return rates
        meter = next((one for one in meters(row) if isinstance(one, str)), None)
        near = beside(meter) if meter is not None else ()
        return [_id(one) for one in near if device_class(one) == "power" and not one.get("hidden") and not one.get("disabled")][:1]

    sources = rows(settings, "energy_sources")
    devices = rows(settings, "device_consumption")
    if role == "cost":
        return entities(one.get("stat_cost") for row in sources for one in inside(row))
    if role == "price":
        return entities(one.get("entity_energy_price") for row in sources if row.get("type") == "grid" for one in inside(row))
    if role == "lines":
        return entities(row.get("stat_consumption") for row in devices if not row.get("included_in_stat"))
    of = _METERS.get(role, role)
    chosen = devices if role == "devices" else [row for row in sources if row.get("type") == of]
    return entities(one for row in chosen for one in (meters(row) if role in _METERS else power(row)))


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
        if "units" in choice and _attributes(row).get("unit_of_measurement") not in choice["units"]:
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
    temperature or a TV is told by its device class. One of the later looks is
    among them only when its words are in the id (a moon) or the kind has no
    other: else every sensor would get the room a moon or a scale needs."""
    if not is_live(tile) or _live(tile).get("face"):
        face = tile_face(tile)
        return [face] if face else []
    entity_id = tile.get("entityId")
    kind = domain_of(entity_id)
    found = [
        (face, "words" in fit)
        for face, spec in FACES.items()
        for fit in spec["fits"]
        if fit.get("first")
        and kind in fit.get("domains", ())
        and ("words" not in fit or has_word(entity_id, fit["words"]))
    ]
    older = any(face not in LOOK_FACES for face, _ in found)
    return list(dict.fromkeys(face for face, named in found if named or not older or face not in LOOK_FACES))


def modern_face(
    face: str, row: Mapping[str, Any] | None = None, subjects: bool = True, looks: bool = True
) -> str:
    """The look a ready-made page and a new tile take in place of this one: the
    table's ``modern`` when it fits the thing (``row``, none for a tile with no
    single entity) and the app draws it (``subjects``, ``looks``), else the same."""
    new = MODERN.get(face)
    if new is None or (not subjects and new in SUBJECT_FACES) or (not looks and new in LOOK_FACES):
        return face
    if row is None:
        return new if any(fit.get("none") for fit in FACES[new]["fits"]) else face
    return new if face_fits(new, row) else face


# ── what stays in the home ─────────────────────────────────────────────────


def strip_secrets(tile: Mapping[str, Any]) -> dict[str, Any]:
    """A copy of a tile without its passwords (an option with ``secret``) and
    without who of the family book it is about, and without a ``set`` or
    ``live`` that is empty then. An option left over from another face goes too. Copies between the devices of one home keep
    them; anything that leaves the home does not."""
    held = tile.get(LIVE_KEY)
    options = held.get("set") if isinstance(held, Mapping) else None
    if not isinstance(options, Mapping):
        return dict(tile)
    face = FACES.get(str(held.get("face")))  # type: ignore[union-attr]
    words = {option["key"] for option in face["set"] if option["kind"] not in ("book", "folder")} if face else set()
    private = _SECRETS | (_HOME_KEYS - words)
    if private.isdisjoint(options):
        return dict(tile)
    live = {**held, "set": {key: value for key, value in options.items() if key not in private}}  # type: ignore[dict-item]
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
