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


def make_tiles(
    hass: Any, entity_ids: Any, new_id: Callable[[], str], page: Mapping[str, Any] | None = None
) -> list[dict[str, Any]]:
    """A new tile for each of ``entity_ids``, in their order, with no place:
    the editor finds one for its size (``colSpan``, ``rowSpan``). ``page`` is
    the page they are for, whose theme colors them. An entity Home Assistant
    has no state of gets the look of its kind. :class:`NewTileError` for a
    list of another shape, too many, and an entity there is no tile for."""
    if (
        not isinstance(entity_ids, list)
        or not entity_ids
        or not all(isinstance(entity_id, str) for entity_id in entity_ids)
    ):
        raise NewTileError("entity_ids must be a list of entity ids")
    if len(entity_ids) > MAX_TILES:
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
            if entry is not None and entry.device_id and entity_id.startswith("remote.")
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
        del tile["gridCol"], tile["gridRow"]
        tiles.append(tile)
    return tiles
