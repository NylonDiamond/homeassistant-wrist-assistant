"""Ready-made pages: a room, music, or one of the forty-eight pages of live
tiles, with every tile already in its place.

A ready-made page is a plain page of plain tiles. Nothing in it is special:
each tile is one the panel's Add tile makes, with a place, a size and what it
is under the finger (``tileControl``: a slider, two buttons, a player, a
speaker, a search bar or favorites), and a person can change all of it after.

Two callers, one layout:

- the panel's New page (From a room, Music) asks over the WebSocket
  (``ready_page/build``) with what the person ticked, and saves the page
  itself;
- the iPhone's New page asks with the signed ``ready_page_choices`` for the
  home's rooms and speakers, and with ``ready_page_add`` puts the page on its
  own pages, as ``home_map_page_add`` does.

**A room**, from the top: its thermostat (one step down and up), a line that
counts the lights that are on with All off beside it, the lights that dim as
sliders, its shades with up and down, what plays, then everything else as
small buttons. Few things are drawn big and many are drawn small: the lights
take the height the rest leaves of one screen (:data:`SCREEN_ROWS`).

**Music**: what plays with the volume of all speakers beside it, each speaker
(a tap adds it, a slide sets its volume), the favorites and the search bar.
The big picture gives way as speakers are added.

**The pages of live tiles** (Home, Security, Good Night and forty-five more) are
in ``live_pages.py``, ``live_pages_more.py``, ``live_pages_looks.py`` and
``live_pages_subjects.py``. A device
whose app draws live tiles gets its room page made of them too; an older app gets
the one above (``live``).

A page is for one kind of device (``device_kind``). Both kinds get the same
tiles in the same order; a watch's screen has fewer rows, so what takes the
rest of the screen is lower there, and a long page scrolls. An ``ipad`` page
is the iPhone's made to fill the screen, or one of the few laid out for it
(``live_pages_pad.py``).

Pure but for the last part, which reads Home Assistant's registries.
``tests/fixtures/ready_page/ready_page.json`` holds pages made here, and the
panel's ``ready-page-fixture.test.ts`` checks that each tile holds what its
own Add tile writes.
"""

from __future__ import annotations

import copy
import json
from collections.abc import Callable, Collection, Iterable, Mapping, Sequence
from typing import Any

from .starter_page import (
    _GRID_COLUMNS,
    _PAGE_KEYS,
    _TILE_KEYS,
    MAIN_DOMAINS,
    _domain,
    _kind,
    _look,
    _plugs,
    _sorted,
    entity_label,
)

# About how many rows each kind of page shows without a scroll, by
# ``library.DEVICE_KINDS``. An iPad's page has 36 columns, the others 12.
SCREEN_ROWS = {"watch": 13, "iphone": 22, "ipad": 21}
# At most this many lights as sliders; the rest are small buttons.
MAX_SLIDERS = 12
MAX_SPEAKERS = 12
# At most this many things on a room page.
MAX_THINGS = 48

MUSIC_PAGE_NAME = "Music"

# What a room page takes besides the main devices: what says whether a door
# or a window is open.
OPENING_CLASSES = frozenset({"door", "window", "opening", "garage_door"})

COVER_DOMAINS = ("cover", "valve")
# MediaPlayerEntityFeature.GROUPING and .VOLUME_SET.
GROUPING_BIT = 524288
VOLUME_SET_BIT = 4

MUSIC_ASSISTANT = "music_assistant"

# The Music tile and the template tile as Add tile makes them
# (``tile-app.json`` ``musicHub.add``, ``template.add``).
_HUB = {"icon": "music.note.house", "color": "#E89545", "customLabel": "Music", "showAlbumArt": True}
_TEMPLATE = {"icon": "chevron.left.forwardslash.chevron.right", "customLabel": "Template"}

# The look of domains the starter page has none for (``tile-defaults.json``).
_MORE_LOOKS: dict[str, tuple[str, str]] = {
    "binary_sensor": ("sensor", "#8E8E93"),
    "sensor": ("sensor", "#8E8E93"),
    "scene": ("play", "#FFB357"),
    "script": ("scroll", "#746BFF"),
}

# A sensor's look by its class (``tile-defaults.json`` ``sensorState``), for
# the classes a room page takes; the rest look as the domain does.
_CLASS_LOOKS: dict[str, tuple[str, str]] = {
    "window": ("window.horizontal", "#FF9500"),
    "door": ("door.left.hand.open", "#FF9500"),
    "opening": ("rectangle.portrait.and.arrow.right", "#8E8E93"),
    "garage_door": ("door.garage.open", "#8E8E93"),
}


# ── the parts ────────────────────────────────────────────────────────────


def split_even(count: int, most: int) -> list[int]:
    """``count`` things in as few rows as hold at most ``most`` each, the
    fuller rows first: 5 of at most 4 is 3 and 2, never 4 and 1."""
    if count <= 0:
        return []
    rows = -(-count // most)
    each, over = divmod(count, rows)
    return [each + (1 if index < over else 0) for index in range(rows)]


class _Page:
    """Tiles laid down from the top, row after row."""

    def __init__(self, tile_ids: Iterable[str]) -> None:
        self.items: list[dict[str, Any]] = []
        self.top = 0
        self._ids = iter(tile_ids)

    def next_id(self) -> str:
        return next(self._ids).upper()

    def put(self, fields: Mapping[str, Any], col: int, cols: int, rows: int) -> None:
        tile = {
            **copy.deepcopy(_TILE_KEYS),
            **fields,
            "id": self.next_id(),
            "gridCol": col,
            "gridRow": self.top,
            "colSpan": cols,
            "rowSpan": rows,
        }
        self.items.append(_sorted(tile))

    def rows_of(self, tiles: Sequence[Mapping[str, Any]], most: int, rows: int) -> None:
        """The tiles in rows that fill the width, at most ``most`` in each."""
        at = 0
        for size in split_even(len(tiles), most):
            cols = _GRID_COLUMNS // size
            for place in range(size):
                self.put(tiles[at + place], place * cols, cols, rows)
            at += size
            self.top += rows

    def grid_of(self, tiles: Sequence[Mapping[str, Any]], cols: int, rows: int) -> None:
        """The tiles from the left, each ``cols`` wide."""
        across = _GRID_COLUMNS // cols
        for place, fields in enumerate(tiles):
            if place and place % across == 0:
                self.top += rows
            self.put(fields, place % across * cols, cols, rows)
        if tiles:
            self.top += rows

    def page(self, page_id: str, name: str, icon: str | None = None) -> dict[str, Any]:
        page = {
            **copy.deepcopy(_PAGE_KEYS),
            "id": page_id.upper(),
            "items": self.items,
            "name": name,
        }
        if icon is not None:
            page["switcherIcon"] = icon
        return _sorted(page)


# A room's icon by the words in its name, the first that fits. The iPhone's
# page switcher shows it beside the name.
_ROOM_ICONS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("bed.double.fill", ("bed", "guest", "nursery", "kid")),
    ("fork.knife", ("kitchen", "dining", "pantry")),
    ("shower.fill", ("bath", "shower", "toilet", "powder", "wc")),
    ("car.fill", ("garage", "driveway")),
    ("tree.fill", ("garden", "yard", "patio", "porch", "deck", "outside", "outdoor", "terrace", "balcony")),
    ("desktopcomputer", ("office", "study", "desk")),
    ("washer.fill", ("laundry", "utility")),
    ("figure.stairs", ("stair", "hall", "landing")),
    ("sofa.fill", ("living", "family", "lounge", "den", "sitting", "media", "tv")),
)


def room_icon(room: str) -> str | None:
    """The switcher icon for a room's page; None keeps the page's own house."""
    words = room.casefold().replace("-", " ").split()
    for icon, starts in _ROOM_ICONS:
        if any(word.startswith(starts) for word in words):
            return icon
    return None


def short_name(name: str, room: str) -> str:
    """A thing's name without its room's in front: "Living Room Ceiling" is
    "Ceiling" on the Living Room's own page."""
    head, rest = name[: len(room)], name[len(room) :]
    if room and head.casefold() == room.casefold() and rest[:1] in (" ", "-", ":", "_"):
        short = rest.strip(" -:_")
        if short:
            return short[:1].upper() + short[1:]
    return name


def _number(value: Any) -> int:
    return value if isinstance(value, int) and not isinstance(value, bool) else 0


def _attributes(states: Mapping[str, Mapping[str, Any]], entity_id: str) -> Mapping[str, Any]:
    found = states.get(entity_id)
    attributes = found.get("attributes") if found is not None else None
    return attributes if isinstance(attributes, Mapping) else {}


def _state(states: Mapping[str, Mapping[str, Any]], entity_id: str) -> str:
    found = states.get(entity_id)
    return str(found.get("state") or "") if found is not None else ""


def light_dims(attributes: Mapping[str, Any]) -> bool:
    """Whether a light has a brightness to set (``TileSliderRules.dims``)."""
    modes = attributes.get("supported_color_modes")
    if not isinstance(modes, (list, tuple, set, frozenset)) or not modes:
        return attributes.get("color_mode") != "onoff"
    return any(str(getattr(mode, "value", mode)) not in ("onoff", "unknown") for mode in modes)


def _entity_fields(
    row: Mapping[str, Any], room: str, state_ids: Collection[str], control: str | None = None
) -> dict[str, Any]:
    """What a tile of one entity holds beside its place."""
    entity_id = row["id"]
    name = row.get("name")
    friendly = name if isinstance(name, str) and name and name != entity_id else None
    icon, color = _look(row, state_ids)
    if icon is None and _domain(entity_id) in ("binary_sensor", "sensor"):
        icon, color = _CLASS_LOOKS.get(str(row.get("device_class") or "").lower(), _MORE_LOOKS[_domain(entity_id)])
    elif icon is None:
        icon, color = _MORE_LOOKS.get(_domain(entity_id), (None, None))
    fields: dict[str, Any] = {
        "entityId": entity_id,
        "customLabel": short_name(entity_label(entity_id, friendly), room),
    }
    if icon is not None:
        fields["icon"] = icon
    if color is not None:
        fields["color"] = color
    if control is not None:
        fields["tileControl"] = control
    return fields


def _lights_line(lights: Sequence[str], template_id: str) -> dict[str, Any]:
    """"Lights, 2 on": counts the lights of this page only."""
    listed = json.dumps(list(lights))
    return {
        **_TEMPLATE,
        "entityId": f"template.{template_id.upper()}",
        "customLabel": "Lights",
        "templateString": (
            f"{{% set on = {listed} | select('is_state', 'on') | list | count %}}"
            "Lights  {{ on ~ ' on' if on else 'off' }}"
        ),
    }


def _all_off(lights: Sequence[str], template_id: str) -> dict[str, Any]:
    """"All off": one tap area over the whole tile. The lights are one text
    with commas, which Home Assistant reads as a list: apps up to 3.2 drop a
    list from an area's data."""
    return {
        **_TEMPLATE,
        "entityId": f"template.{template_id.upper()}",
        "customLabel": "All off",
        "templateString": "All off",
        "templateTaps": [
            {
                "x": 0,
                "y": 0,
                "w": 1,
                "h": 1,
                "action": "service",
                "service": "light.turn_off",
                "entity": ", ".join(lights),
            }
        ],
    }


# ── a room ───────────────────────────────────────────────────────────────


def room_rows(
    area_id: str,
    entities: Iterable[Mapping[str, Any]],
    states: Mapping[str, Mapping[str, Any]],
) -> list[dict[str, Any]]:
    """The things of a room a page shows when nobody picked them: the main
    devices and plugs (the starter page's rule) and its doors and windows,
    nothing hidden, disabled or of a category. A light group whose lamps are
    all listed too is left out, and of players with one name (the same
    speaker, two integrations) Music Assistant's stays."""
    rows = [dict(row) for row in entities if row.get("area_id") == area_id]
    plugs = _plugs(rows)
    taken = [
        row
        for row in rows
        if _kind(row, MAIN_DOMAINS)
        or row["id"] in plugs
        or (_kind(row, ("binary_sensor",)) and row.get("device_class") in OPENING_CLASSES)
    ]
    ids = {row["id"] for row in taken}
    players: dict[str, dict[str, Any]] = {}
    for row in taken:
        if _domain(row["id"]) != "media_player":
            continue
        key = str(row.get("name") or row["id"]).casefold()
        held = players.get(key)
        if held is None or (
            held.get("platform") != MUSIC_ASSISTANT and row.get("platform") == MUSIC_ASSISTANT
        ):
            players[key] = row
    kept = {row["id"] for row in players.values()}

    def is_double(row: Mapping[str, Any]) -> bool:
        entity_id = row["id"]
        if _domain(entity_id) == "media_player":
            return entity_id not in kept
        if _domain(entity_id) != "light":
            return False
        members = _attributes(states, entity_id).get("entity_id")
        if not isinstance(members, (list, tuple, set)) or not members:
            return False
        return all(member in ids and member != entity_id for member in members)

    return [row for row in taken if not is_double(row)]


def _by_name(rows: Iterable[Mapping[str, Any]]) -> list[Mapping[str, Any]]:
    return sorted(rows, key=lambda row: (str(row.get("name") or row["id"]).casefold(), row["id"]))


def _is_tv(row: Mapping[str, Any]) -> bool:
    return row.get("device_class") == "tv"


# The small buttons' order; anything else comes after, in name order.
_SMALL_ORDER = (
    "light", "media_player", "fan", "climate", "cover", "valve", "switch", "input_boolean",
    "lock", "vacuum", "humidifier", "water_heater", "alarm_control_panel", "scene", "script",
    "binary_sensor",
)


def new_room_page(
    page_id: str,
    name: str,
    room: str,
    rows: Iterable[Mapping[str, Any]],
    states: Mapping[str, Mapping[str, Any]],
    new_id: Callable[[], str],
    device_kind: str = "iphone",
) -> dict[str, Any]:
    """A room's page of ``rows`` (``home_entities`` rows, with ``platform``
    when known), named ``name``. ``room`` is the area's name, which leaves
    the front of each thing's label."""
    rows = [dict(row) for row in rows][:MAX_THINGS]
    state_ids = set(states)
    ids: list[str] = [new_id() for _ in range(len(rows) + 2)]
    page = _Page(ids)

    def of(*domains: str) -> list[Mapping[str, Any]]:
        return _by_name(row for row in rows if _domain(row["id"]) in domains)

    climates = of("climate")
    dimmers = [row for row in of("light") if light_dims(_attributes(states, row["id"]))]
    shades = of(*COVER_DOMAINS)
    players = [row for row in of("media_player") if not _is_tv(row)]
    # What plays first, then Music Assistant's, then by name.
    players.sort(
        key=lambda row: (
            {"playing": 0, "paused": 1}.get(_state(states, row["id"]), 2),
            row.get("platform") != MUSIC_ASSISTANT,
        )
    )
    big = climates[:1] + dimmers[:MAX_SLIDERS] + shades[:6] + players[:1]
    placed = {row["id"] for row in big}
    small = sorted(
        (row for row in _by_name(rows) if row["id"] not in placed),
        key=lambda row: _SMALL_ORDER.index(_domain(row["id"]))
        if _domain(row["id"]) in _SMALL_ORDER
        else len(_SMALL_ORDER),
    )
    lights = [row["id"] for row in of("light")]
    sliders = [_entity_fields(row, room, state_ids, "slider") for row in dimmers[:MAX_SLIDERS]]
    shade_tiles = [_entity_fields(row, room, state_ids, "steps") for row in shades[:6]]
    # Three across, or two wide ones when there are only two.
    small_cols = 6 if len(small) in (1, 2) else 4
    small_rows = -(-len(small) // (_GRID_COLUMNS // small_cols))

    if climates:
        page.put(_entity_fields(climates[0], room, state_ids, "steps"), 0, _GRID_COLUMNS, 3)
        page.top += 3
    counts_lights = len(lights) >= 2
    if counts_lights:
        page.put(_lights_line(lights, new_id()), 0, 8, 2)
        page.put(_all_off(lights, new_id()), 8, 4, 2)
        page.top += 2
    if sliders:
        light_rows = len(split_even(len(sliders), 4))
        others = page.top + 2 * len(split_even(len(shade_tiles), 2)) + (2 if players else 0) + 2 * small_rows
        free = (SCREEN_ROWS[device_kind] - others) // light_rows
        most = 9 if light_rows == 1 else 6
        height = max(4, min(most, free))
        # One light alone is as wide as the page: tall too, it would be all
        # there is.
        page.rows_of(sliders, 4, min(height, 5) if len(sliders) == 1 else height)
    page.rows_of(shade_tiles, 2, 2)
    if players:
        page.put(_entity_fields(players[0], room, state_ids, "player"), 0, _GRID_COLUMNS, 2)
        page.top += 2
    page.grid_of([_entity_fields(row, room, state_ids) for row in small], small_cols, 2)
    return page.page(page_id, name, room_icon(room))


# ── music ────────────────────────────────────────────────────────────────


def speaker_rows(
    entities: Iterable[Mapping[str, Any]], states: Mapping[str, Mapping[str, Any]]
) -> list[dict[str, Any]]:
    """The home's speakers a music page can hold: Music Assistant's players,
    or with none of those every player that can join a group, or with none of
    those every player that takes a volume; never a TV, nothing hidden or
    disabled. By name."""
    players = [
        dict(row)
        for row in entities
        if _kind(row, ("media_player",)) and not _is_tv(row)
        and _state(states, row["id"]) != "unavailable"
    ]

    def features(row: Mapping[str, Any]) -> int:
        return _number(_attributes(states, row["id"]).get("supported_features"))

    found = (
        [row for row in players if row.get("platform") == MUSIC_ASSISTANT]
        or [row for row in players if features(row) & GROUPING_BIT]
        or [row for row in players if features(row) & VOLUME_SET_BIT]
    )
    return [dict(row) for row in _by_name(found)]


def new_music_page(
    page_id: str,
    name: str,
    speakers: Iterable[Mapping[str, Any]],
    state_ids: Collection[str],
    new_id: Callable[[], str],
    device_kind: str = "iphone",
) -> dict[str, Any]:
    """The music page of these speakers."""
    speakers = [dict(row) for row in speakers][:MAX_SPEAKERS]
    listed = [row["id"] for row in speakers]
    page = _Page(new_id() for _ in range(len(speakers) + 4))

    def hub(control: str, label: str, icon: str) -> dict[str, Any]:
        return {
            **_HUB,
            "icon": icon,
            "entityId": f"music_hub.{new_id().upper()}",
            "customLabel": label,
            "musicHubSpeakerIds": list(listed),
            "tileControl": control,
        }

    several = len(speakers) >= 2
    speaker_row_count = len(split_even(len(speakers), 4)) if several else 0
    speaker_height = 4 if speaker_row_count == 1 else 3
    rest = SCREEN_ROWS[device_kind] - 4 - 2 - speaker_row_count * speaker_height
    hero = max(6, min(10, rest))
    page.put(hub("player", "Music", "music.note"), 0, 9, hero)
    page.put(hub("slider", "All" if several else "Volume", "speaker.wave.2"), 9, 3, hero)
    page.top += hero
    if several:
        page.rows_of(
            [_entity_fields(row, "", state_ids, "speaker") for row in speakers], 4, speaker_height
        )
    page.put(hub("favorites", "Favorites", "star.fill"), 0, _GRID_COLUMNS, 4)
    page.top += 4
    page.put(hub("search", "Search music", "magnifyingglass"), 0, _GRID_COLUMNS, 2)
    page.top += 2
    return page.page(page_id, name, "music.note")


# ── on a real Home Assistant ─────────────────────────────────────────────


class ReadyPageError(Exception):
    """A refusal: ``code`` (``invalid``, ``unknown_room``, ``empty``,
    ``app_too_old``) and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def _home(hass: Any) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    """Every entity as ``home_entities`` lists it, with the integration it
    comes from, and every state."""
    from homeassistant.helpers import entity_registry as er

    from .home_areas import home_entities

    registry = er.async_get(hass)
    rows = home_entities(hass)
    for row in rows:
        entry = registry.async_get(row["id"])
        row["platform"] = entry.platform if entry is not None else None
    states = {
        state.entity_id: {"state": state.state, "attributes": state.attributes}
        for state in hass.states.async_all()
    }
    return rows, states


def _energy_settings(hass: Any) -> Any:
    """The person's Energy settings, or None. Home Assistant's own manager of
    them, which its Energy integration makes as it starts, holds them in
    ``data``, in the form of its version (``energy_settings.as_before``); asked
    for in the first moments of a start it may not be there."""
    from .energy_settings import as_before

    return as_before(getattr(getattr(hass, "data", {}).get("energy_manager"), "data", None))


def live_home(
    hass: Any, rows: list[dict[str, Any]], states: dict[str, dict[str, Any]], hourly: Collection[str] = ()
) -> Any:
    """The home as the pages of live tiles read it (``live_home.Home``)."""
    from .home_areas import home_areas, home_floors
    from .live_home import Home

    return Home(rows, states, home_areas(hass), home_floors(hass), _energy_settings(hass), _book_ids(hass), hourly)


# The pages with a tile of what power costs in the next hours.
HOURLY_PAGE_IDS = ("laundry", "sunpower")


async def async_hourly(hass: Any, kind: Any) -> frozenset[str]:
    """What :func:`build_ready_page` has to know before it makes a page of
    ``kind`` and may not wait for: the price of the home's power, when it
    changes through the day (``prices.async_has_hours``). Empty for a page with
    no tile of it."""
    if kind not in HOURLY_PAGE_IDS:
        return frozenset()
    from .prices import async_has_hours

    found = [row["id"] for row in live_home(hass, *_home(hass)).found("cheaphills", "price")]
    return frozenset([one for one in found if await async_has_hours(hass, one)])


def _book_ids(hass: Any) -> dict[str, list[str]] | None:
    """Who is in the family book (``family_book.py``), by id alone, or None
    before the integration has one."""
    from .const import DOMAIN

    book = getattr(getattr(hass, "data", {}).get(DOMAIN), "family_book", None)
    return book.ids() if book is not None and book.is_read else None


def device_draws_live(entry: Any, kind: str, said: Any = None) -> bool:
    """Whether a paired device draws live tiles, by its stored entry
    (``live_tiles.draws_live``)."""
    from .live_tiles import draws_live

    said_by_entry = (getattr(entry, name, None) for name in ("app_version", "app_build", "platform"))
    return draws_live(*said_by_entry, kind, said)


def _home_map(hass: Any) -> dict[str, Any] | None:
    """The stored map of the home (``home_map_store.py``), or None."""
    from .const import DOMAIN

    store = getattr(getattr(hass, "data", {}).get(DOMAIN), "home_map_store", None)
    return store.get()[0] if store is not None and store.available else None


def device_draws_looks(entry: Any, kind: str) -> bool:
    """Whether a paired device draws the later looks and the whole styles, by
    its stored version (``live_tiles.draws_looks``)."""
    from .live_tiles import draws_looks

    return draws_looks(*(getattr(entry, name, None) for name in ("app_version", "app_build", "platform")), kind)


def device_draws_subjects(entry: Any, kind: str) -> bool:
    """Whether a paired device draws the tiles for new subjects, by its stored
    version (``live_tiles.draws_subjects``)."""
    from .live_tiles import draws_subjects

    return draws_subjects(*(getattr(entry, name, None) for name in ("app_version", "app_build", "platform")), kind)


def device_draws_slides(entry: Any, kind: str) -> bool:
    """Whether a paired device reads what a hold and a slide sets on a tile, by
    its stored version (``live_tiles.draws_slides``)."""
    from .live_tiles import draws_slides

    return draws_slides(*(getattr(entry, name, None) for name in ("app_version", "app_build", "platform")), kind)


def device_reads_touch(entry: Any, kind: str) -> bool:
    """Whether a paired device reads what a tap and a hold do on a tile, by its
    stored version (``live_tiles.reads_touch``)."""
    from .live_tiles import reads_touch

    return reads_touch(*(getattr(entry, name, None) for name in ("app_version", "app_build", "platform")), kind)


async def async_ready_choices(
    hass: Any, newer: bool | None = None, looks: bool | None = None, device_kind: str = "iphone",
    subjects: bool | None = None,
) -> dict[str, Any]:
    """What a ready-made page can be made of: ``rooms`` (``id``, ``name``,
    ``count`` of things its page would hold; a room with none is left out)
    in floor order, ``speakers`` (``entity_id``, ``name``, ``on`` for one
    that plays or is paused), and ``pages``, the pages of live tiles and
    whether this home can fill each (``live_pages.page_choices``), without
    ``newer`` only those any app with live tiles draws, without ``looks`` none
    with the later looks, and without ``subjects`` none with the tiles for new
    subjects. The panel, which is no device, says nothing and gets them all; who
    asks for a device and says only ``newer`` gets none of the last two. For ``ipad`` also the pages only an iPad has
    (``live_pages_pad.pad_choices``).

    The home is read here and the rest runs in the executor: forty-eight pages
    laid out twice for a home of thousands of entities is no work for the
    event loop."""
    from .home_areas import home_areas, home_floors
    from .live_home import Home
    from .live_pages import page_choices
    from .starter_page import _area_order

    looks = newer is None if looks is None else looks
    subjects = newer is None if subjects is None else subjects
    newer = newer is not False
    rows, states = _home(hass)
    areas, floors, energy = home_areas(hass), home_floors(hass), _energy_settings(hass)
    book = _book_ids(hass)
    home_map = _home_map(hass) if device_kind == "ipad" else None

    def pages() -> list[dict[str, Any]]:
        home = Home(rows, states, areas, floors, energy, book)
        if device_kind != "ipad":
            return page_choices(home, newer, looks, subjects)
        from .live_pages_pad import pad_choices

        return pad_choices(home, newer, looks, home_map, subjects)

    def work() -> dict[str, Any]:
        names = {area["id"]: area["name"] for area in areas}
        rooms = []
        for area_id in _area_order(floors, areas):
            count = len(room_rows(area_id, rows, states))
            if count:
                rooms.append({"id": area_id, "name": names[area_id], "count": count})
        speakers = [
            {
                "entity_id": row["id"],
                "name": row["name"],
                "on": _state(states, row["id"]) in ("playing", "paused"),
            }
            for row in speaker_rows(rows, states)
        ]
        return {"rooms": rooms, "speakers": speakers, "pages": pages()}

    return await hass.async_add_executor_job(work)


def build_ready_page(
    hass: Any,
    kind: Any,
    page_id: str,
    new_id: Callable[[], str],
    *,
    name: Any = None,
    area_id: Any = None,
    entity_ids: Any = None,
    device_kind: Any = "iphone",
    live: bool = False,
    newer: bool = False,
    looks: bool = False,
    subjects: bool = False,
    hourly: Collection[str] = (),
) -> dict[str, Any]:
    """The page itself, for one kind of device (``device_kind``: ``watch``,
    ``iphone`` or ``ipad``, which has a few pages more). ``kind`` ``room`` needs ``area_id``, and takes
    ``entity_ids`` for a page of those things alone (else the room's own,
    :func:`room_rows`); ``music`` takes ``entity_ids``, the speakers (else
    every speaker of the home). ``name`` is the room's, or Music, when none
    is given.

    ``live`` says that the device draws live tiles: a room is then made of
    them, and ``kind`` may be one of ``live_pages.PAGE_IDS``. Such a page
    takes what the person picked where the home has more than one: a room in
    ``area_id`` (Good Night, Kitchen, Office and the other pages of one room), a
    TV, a car, a team or a style in ``entity_ids``. ``newer`` says that its version draws the faces of
    ``live_pages.NEWER_PAGE_IDS`` too: an app that says it draws live tiles
    may be one from before them, so for a device this is
    :func:`device_draws_live` with nothing said. ``looks`` says the same of
    ``live_pages.LOOKS_PAGE_IDS`` (:func:`device_draws_looks`), and
    ``subjects`` of ``live_pages.SUBJECTS_PAGE_IDS``
    (:func:`device_draws_subjects`). ``hourly`` is what :func:`async_hourly`
    answered for this ``kind``."""
    if not isinstance(device_kind, str) or device_kind not in SCREEN_ROWS:
        raise ReadyPageError("invalid", "device_kind must be watch, iphone or ipad")
    from .home_areas import home_areas

    if name is not None and (not isinstance(name, str) or not name.strip()):
        raise ReadyPageError("invalid", "name must be text that is not blank")
    if entity_ids is not None and (
        not isinstance(entity_ids, list) or not all(isinstance(e, str) for e in entity_ids)
    ):
        raise ReadyPageError("invalid", "entity_ids must be a list of entity ids")
    if device_kind == "ipad":
        return _build_pad_page(hass, kind, page_id, new_id, name, area_id, entity_ids, live, newer, looks, subjects, hourly)
    rows, states = _home(hass)
    if kind == "room":
        area = next((a for a in home_areas(hass) if a["id"] == area_id), None)
        if area is None:
            raise ReadyPageError("unknown_room", "Home Assistant has no such room")
        if entity_ids is None:
            things = room_rows(area["id"], rows, states)
        else:
            wanted = set(entity_ids)
            things = [row for row in rows if row["id"] in wanted]
        if live:
            from .live_pages import live_room_page, live_room_rows

            home = live_home(hass, rows, states)
            shown = (
                live_room_rows(home, area["id"])
                if entity_ids is None
                else [home.by_id[row["id"]] for row in things]
            )
            if shown:
                return live_room_page(
                    home, area["id"], shown, page_id, new_id, device_kind, name.strip() if name else None,
                    subjects=subjects,
                )
        if not things:
            raise ReadyPageError("empty", f"{area['name']} has nothing to show")
        return new_room_page(
            page_id,
            name.strip() if name else area["name"],
            area["name"],
            things,
            states,
            new_id,
            device_kind,
        )
    if kind == "music":
        speakers = speaker_rows(rows, states)
        if entity_ids is not None:
            wanted = set(entity_ids)
            speakers = [row for row in rows if row["id"] in wanted and _domain(row["id"]) == "media_player"]
        if not speakers:
            raise ReadyPageError("empty", "Pick at least one speaker")
        return new_music_page(
            page_id,
            name.strip() if name else MUSIC_PAGE_NAME,
            speakers,
            set(states),
            new_id,
            device_kind,
        )
    from .live_pages import LOOKS_PAGE_IDS, NEWER_PAGE_IDS, PAGE_IDS, SUBJECTS_PAGE_IDS, live_page

    if not isinstance(kind, str) or kind not in PAGE_IDS:
        raise ReadyPageError("invalid", "kind must be room, music or one of the pages")
    if (
        not live or (kind in NEWER_PAGE_IDS and not newer) or (kind in LOOKS_PAGE_IDS and not looks)
        or (kind in SUBJECTS_PAGE_IDS and not subjects)
    ):
        raise ReadyPageError("app_too_old", "This page needs a newer HouseLit")
    page = live_page(
        live_home(hass, rows, states, hourly),
        kind,
        page_id,
        new_id,
        device_kind,
        name=name.strip() if name else None,
        pick=next(iter(entity_ids), None) if entity_ids else area_id,
        subjects=subjects,
    )
    if not page["items"]:
        raise ReadyPageError("empty", "This home has nothing for that page yet")
    return page


def _build_pad_page(
    hass: Any,
    kind: Any,
    page_id: str,
    new_id: Callable[[], str],
    name: str | None,
    area_id: Any,
    entity_ids: list[str] | None,
    live: bool,
    newer: bool,
    looks: bool,
    subjects: bool,
    hourly: Collection[str],
) -> dict[str, Any]:
    """:func:`build_ready_page` for an iPad: a layout of its own, or the
    iPhone's page made to fill. No iPad page is made for an app that draws no
    live tiles."""
    from .live_pages_pad import PAD_LAYOUTS, PAD_PAGES, filled, pad_page

    if not live:
        raise ReadyPageError("app_too_old", "This page needs a newer HouseLit")
    if not isinstance(kind, str) or kind not in PAD_LAYOUTS:
        return filled(
            build_ready_page(
                hass, kind, page_id, new_id, name=name, area_id=area_id, entity_ids=entity_ids,
                live=live, newer=newer, looks=looks, subjects=subjects, hourly=hourly,
            )
        )
    page = pad_page(
        live_home(hass, *_home(hass), hourly),
        kind,
        page_id,
        new_id,
        name=name.strip() if name else None,
        pick=next(iter(entity_ids), None) if entity_ids else area_id,
        home_map=_home_map(hass),
        subjects=subjects,
    )
    if not page["items"]:
        raise ReadyPageError("empty", PAD_PAGES[kind]["why"] if kind in PAD_PAGES else "This home has nothing for that page yet")
    return page
