"""A new tile of one entity, as the panel's Add tile makes it.

The iPhone's page editor asks for its new tiles here (the signed
``page_tiles_make``), so a light added on the phone and one added in the panel
start with the same icon, color, label and size. The table
(``tile_defaults.json``) is a copy of the panel's ``tile-defaults.json``, and
the cases of ``frontend/test/fixtures-pages/add`` hold this file and the
panel's ``tile-new.ts`` together. The starter page and the ready-made pages
have looks of their own for the few kinds they use.

Pure but for :func:`make_tiles`, which reads Home Assistant's states and
registries.
"""

from __future__ import annotations

import copy
import json
import math
import re
from collections.abc import Callable, Collection, Iterable, Mapping
from pathlib import Path
from typing import Any

from .live_tiles import (
    FACES,
    LIVE_CONTROL,
    LIVE_KEY,
    LIVE_KIND,
    LOOK_FACES,
    SUBJECT_FACES,
    faces_without_entity,
    first_face,
    found_roles,
    size_kind,
    start_as,
)
from .page_keys import TILE_KEYS
from .starter_page import entity_label, is_tv_remote

TABLE: dict[str, Any] = json.loads(
    (Path(__file__).parent / "tile_defaults.json").read_text(encoding="utf-8")
)
_THEMES: dict[str, dict[str, Any]] = TABLE["themes"]
_ROUTES: dict[str, list[dict[str, Any]]] = {kind["domain"]: kind["routes"] for kind in TABLE["addable"]}
# What a new page is drawn in, so what a tile for no named page is too.
DEFAULT_THEME: str = TABLE["watchFallbackTheme"]
# At most this many tiles for one ask.
MAX_TILES = 100

_ENTITY_ID = re.compile(r"[a-z0-9_]+\.[^\s.]+")
_NUMBER = re.compile(r"[+-]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?")


class NewTileError(ValueError):
    """An entity no tile can be made of. The text says which."""


def _fresh() -> dict[str, Any]:
    """The keys every new tile has, with what a new one holds."""
    return {
        key: copy.deepcopy(spec["new"] if "new" in spec else spec["default"])
        for key, spec in TILE_KEYS.items()
        if spec.get("fresh") and ("new" in spec or "default" in spec)
    }


def is_addable(entity_id: Any) -> bool:
    """Whether there is a tile for an entity: one of a kind the Add tile
    lists."""
    return (
        isinstance(entity_id, str)
        and _ENTITY_ID.fullmatch(entity_id) is not None
        and entity_id.split(".", 1)[0] in _ROUTES
    )


def _role_color(page: Mapping[str, Any], role: str) -> str | None:
    """A role's color in the page's theme, as a gradient on a page that uses
    them. A page with no theme the app has takes the Add tile's own."""
    name = page.get("themeOverride")
    theme = _THEMES.get(name) if isinstance(name, str) else None
    theme = theme or _THEMES[TABLE["addFallbackTheme"]]
    colors = theme["gradientRoles" if page.get("useGradientColors") is True else "roles"]
    return colors.get(role)


def _in_band(value: float | None, band: Mapping[str, Any]) -> bool:
    return (
        value is not None
        and ("atLeast" not in band or value >= band["atLeast"])
        and ("below" not in band or value < band["below"])
    )


def _state_look(domain: str, state: str, device_class: Any) -> tuple[str, str] | None:
    """Icon and color of a sensor by its class and state, fixed colors that no
    theme changes."""
    rules = TABLE["sensorState"]
    base = rules["byDomain"].get(domain)
    if base is None:
        return None
    name = device_class.lower() if isinstance(device_class, str) else ""
    spec = rules["deviceClasses"].get(name)
    if spec is None:
        return base["icon"], base["hex"]
    if "iconBands" not in spec and "hexBands" not in spec:
        return spec.get("icon") or base["icon"], spec.get("hex") or base["hex"]
    value = float(state) if _NUMBER.fullmatch(state) else None
    if value is not None and not math.isfinite(value):
        value = None

    def band(bands: str, key: str, other: str) -> str:
        found = next((b[key] for b in spec.get(bands, ()) if _in_band(value, b)), None)
        return found or spec.get(other) or base[key]

    return band("iconBands", "icon", "otherIcon"), band("hexBands", "hex", "otherHex")


def entity_look(
    entity_id: str,
    page: Mapping[str, Any],
    *,
    state: str | None = None,
    device_class: Any = None,
    tv_remote: bool = False,
) -> tuple[str | None, str | None]:
    """Icon and color of a new tile (``watchEntityDefaults``)."""
    domain = entity_id.split(".", 1)[0]
    spec = TABLE["domains"].get(domain)
    if spec is None:
        return TABLE["otherDomains"]["icon"], TABLE["otherDomains"]["color"]
    if spec.get("stateRules") and state is not None:
        found = _state_look(domain, state, device_class)
        if found is not None:
            return found
    look = spec["tvRemote"] if tv_remote and "tvRemote" in spec else spec
    apple = "appleIcon" in look and "apple" in entity_id.lower()
    color = _role_color(page, look["role"]) if "role" in look else look.get("hex")
    return look["appleIcon"] if apple else look["icon"], color


def calendar_color(entity_id: str) -> str:
    """The color a new calendar tile gives its calendar (``watchCalendarColor``):
    djb2 over the entity id in 64 bits, into the swatches of one theme."""
    swatches = _THEMES[TABLE["calendar"]["swatchTheme"]]["expandedSwatchHexes"]
    value = 5381
    for letter in entity_id:
        value = (value * 33 + ord(letter)) & 0xFFFF_FFFF_FFFF_FFFF
    if value >= 1 << 63:
        value -= 1 << 64
    return str(swatches[abs(value) % len(swatches)]).upper()


def new_entity_tile(
    entity_id: str,
    tile_id: str,
    page: Mapping[str, Any],
    *,
    friendly_name: str | None = None,
    state: str | None = None,
    device_class: Any = None,
    tv_remote: bool = False,
    device_entity_ids: Iterable[str] = (),
) -> dict[str, Any]:
    """A new tile of one entity (``newWatchEntityTile``): every key a new tile
    has, its look, its label and its size, at the page's first cell.
    ``device_entity_ids`` are, for a remote, the entities of its device: the
    first player among them is the one it plays on. :class:`NewTileError` for
    a kind there is no tile for."""
    if not is_addable(entity_id):
        raise NewTileError(f"there is no tile for {entity_id}")
    routes = _ROUTES[entity_id.split(".", 1)[0]]
    route = next((r for r in routes if r.get("preferred")), routes[0])
    icon, color = entity_look(
        entity_id, page, state=state, device_class=device_class, tv_remote=tv_remote
    )
    tile = {
        **_fresh(),
        "id": tile_id.upper(),
        "entityId": entity_id,
        "customLabel": entity_label(entity_id, friendly_name),
        "colSpan": TABLE["tile"]["colSpan"],
        "rowSpan": TABLE["tile"]["rowSpan"],
        **copy.deepcopy(route["extras"]),
    }
    if icon is not None:
        tile["icon"] = icon
    if color is not None:
        tile["color"] = color
    if route.get("writesCalendarSourceColor"):
        tile["calendarSourceColors"] = {entity_id: calendar_color(entity_id)}
    if route.get("linksDeviceMediaPlayer"):
        player = next((e for e in device_entity_ids if e.startswith("media_player.")), None)
        if player is not None:
            tile["associatedMediaPlayerId"] = player
    return dict(sorted(tile.items()))


def _live_sized(tile: dict[str, Any], face: str, device: str) -> dict[str, Any]:
    columns, rows = FACES[face]["size"][size_kind(device)]["first"]
    return {**tile, "tileControl": LIVE_CONTROL, "colSpan": columns, "rowSpan": rows}


def as_live_tile(
    tile: Mapping[str, Any],
    entity: Mapping[str, Any],
    device: str,
    beside: Iterable[Mapping[str, Any]] = (),
    looks: bool = True,
    subjects: bool = True,
) -> dict[str, Any]:
    """A new tile of an entity as what its kind starts as (``start_as``): its
    live tile at the first size of its face on ``watch`` or ``iphone``, or a
    plain tile with a use of its own; the tile as it is for a plain button. An
    older look with a newer one that is read at once starts as that one
    (``modern_face``). ``beside`` are the entities of its device: a switch with a power
    meter among them is a plug, and then the face is written, since the
    entity alone does not say it (``newWatchEntityTile`` with ``live``).
    ``looks`` False is for an app that does not draw the later looks
    (``live_tiles.draws_looks``), and ``subjects`` False for one without the
    tiles for new subjects (``live_tiles.draws_subjects``)."""
    face, plain = start_as(entity, found_roles(entity, beside), looks, subjects)
    if face is None:
        columns, rows = plain["size"][size_kind(device)]
        control = {"tileControl": plain["control"]} if "control" in plain else {}
        return dict(sorted({**tile, **control, "colSpan": columns, "rowSpan": rows}.items()))
    out = _live_sized(dict(tile), face, device)
    if first_face(entity, (), looks, subjects) != face:
        out[LIVE_KEY] = {"face": face}
    return dict(sorted(out.items()))


def new_face_tile(
    face_id: Any,
    tile_id: str,
    own_id: str,
    device: str,
    area: Mapping[str, Any] | None = None,
    beside: Any = None,
    name: Any = None,
) -> dict[str, Any]:
    """A new live tile with no single entity (a room, scenes, energy), at its
    first size, at the page's first cell. Its roles fill themselves. ``area``
    (``id``, ``name``) is the room it is for, when its face has that option.
    ``beside`` are roles picked already (``{"level": "sensor.x"}``, the car it
    is for) and ``name`` its label, when not the face's or the room's.
    :class:`NewTileError` for a face that is for an entity.
    ``newWatchLiveTile`` in the panel makes the same tile."""
    if face_id not in faces_without_entity():
        raise NewTileError(f"there is no live tile {face_id}")
    face = FACES[face_id]
    live: dict[str, Any] = {"face": face["id"]}
    if beside:
        roles = {role["role"] for role in face["with"]}
        if not isinstance(beside, dict) or not all(
            role in roles and isinstance(entity_id, str) for role, entity_id in beside.items()
        ):
            raise NewTileError(f"with must be roles of {face['id']}, each with an entity")
        live["with"] = dict(beside)
    label = face["name"]
    option = next((option for option in face["set"] if option["kind"] == "area"), None)
    if option is not None and area is not None:
        live["set"] = {option["key"]: area["id"]}
        label = area["name"] if option.get("needed") else f"{area['name']} {face['name']}"
    elif option is not None and option.get("needed"):
        raise NewTileError(f"the live tile {face['id']} needs area_id")
    tile = {
        **_fresh(),
        "id": tile_id.upper(),
        "entityId": f"{LIVE_KIND}.{own_id.upper()}",
        "customLabel": name if isinstance(name, str) and name else label,
        "icon": face["icon"],
        "color": face["color"].upper(),
        LIVE_KEY: live,
    }
    return dict(sorted(_live_sized(tile, face_id, device).items()))


def make_tiles(
    hass: Any,
    entity_ids: Any,
    new_id: Callable[[], str],
    page: Mapping[str, Any] | None = None,
    live: Any = None,
    faces: Any = None,
    looks: bool = True,
    subjects: bool = True,
) -> list[dict[str, Any]]:
    """A new tile for each of ``entity_ids``, in their order, with no place:
    the editor finds one for its size (``colSpan``, ``rowSpan``). ``page`` is
    the page they are for, whose theme colors them. An entity Home Assistant
    has no state of gets the look of its kind.

    ``live`` (``watch`` or ``iphone``, the device the page is for) makes each
    one its live tile when its kind has one. With it ``faces`` asks, after the
    entities, for live tiles that have none: ``{"face", "area_id"?,
    "with"?, "name"?}`` each, and ``entity_ids`` may then be absent.
    ``looks`` False is for a device whose app does not draw the later looks: a
    siren stays a button there, and a later look is refused. ``subjects`` False
    says the same of the tiles for new subjects.

    :class:`NewTileError` for a list of another shape, too many, and an
    entity, a face or a room there is no tile for."""
    if live is not None and live not in ("watch", "iphone"):
        raise NewTileError("live must be watch or iphone")
    if faces is not None and (
        live is None
        or not isinstance(faces, list)
        or not all(isinstance(one, dict) for one in faces)
    ):
        raise NewTileError("faces must be a list of live tiles, with live beside it")
    if faces and entity_ids is None:
        entity_ids = []
    if (
        not isinstance(entity_ids, list)
        or not (entity_ids or faces)
        or not all(isinstance(entity_id, str) for entity_id in entity_ids)
    ):
        raise NewTileError("entity_ids must be a list of entity ids")
    if len(entity_ids) + len(faces or []) > MAX_TILES:
        raise NewTileError(f"at most {MAX_TILES} tiles at once")
    from homeassistant.helpers import entity_registry as er

    registry = er.async_get(hass)
    state_ids: Collection[str] = {state.entity_id for state in hass.states.async_all()}
    tiles = []
    for entity_id in entity_ids:
        found = hass.states.get(entity_id)
        attributes = found.attributes if found is not None else {}
        entry = registry.async_get(entity_id)
        beside = (
            [other.entity_id for other in er.async_entries_for_device(registry, entry.device_id)]
            if entry is not None
            and entry.device_id
            and (live is not None or entity_id.startswith("remote."))
            else []
        )
        friendly = attributes.get("friendly_name")
        tile = new_entity_tile(
            entity_id,
            new_id(),
            page if page is not None else {"themeOverride": DEFAULT_THEME},
            friendly_name=friendly if isinstance(friendly, str) and friendly != entity_id else None,
            state=found.state if found is not None else None,
            device_class=attributes.get("device_class"),
            tv_remote=is_tv_remote(
                {"id": entity_id, "device_class": attributes.get("device_class")}, state_ids
            ),
            device_entity_ids=beside,
        )
        if live is not None:
            tile = as_live_tile(
                tile,
                _entity(hass, entity_id),
                live,
                [
                    _entity(hass, other) | _registry_says(registry.async_get(other))
                    for other in beside
                    if other != entity_id
                ],
                looks,
                subjects,
            )
        tiles.append(tile)
    for one in faces or []:
        if (not looks and one.get("face") in LOOK_FACES) or (not subjects and one.get("face") in SUBJECT_FACES):
            raise NewTileError("this live tile needs a newer app")
        tiles.append(
            new_face_tile(
                one.get("face"),
                new_id(),
                new_id(),
                live,
                _area(hass, one.get("area_id")),
                one.get("with"),
                one.get("name"),
            )
        )
    for tile in tiles:
        del tile["gridCol"], tile["gridRow"]
    return tiles


def _entity(hass: Any, entity_id: str) -> dict[str, Any]:
    found = hass.states.get(entity_id)
    if found is None:
        return {"entity_id": entity_id}
    return {"entity_id": entity_id, "state": found.state, "attributes": found.attributes}


def _registry_says(entry: Any) -> dict[str, Any]:
    """Whether a person sees the entity, as ``live_tiles`` asks it: a power
    meter that somebody hid makes no plug."""
    category = getattr(entry, "entity_category", None)
    return {
        "hidden": getattr(entry, "hidden_by", None) is not None,
        "disabled": getattr(entry, "disabled_by", None) is not None,
        "entity_category": getattr(category, "value", category),
    }


def _area(hass: Any, area_id: Any) -> dict[str, str] | None:
    if area_id is None:
        return None
    from homeassistant.helpers import area_registry as ar

    area = ar.async_get(hass).async_get_area(area_id) if isinstance(area_id, str) else None
    if area is None:
        raise NewTileError(f"there is no room {area_id}")
    return {"id": area.id, "name": area.name}
