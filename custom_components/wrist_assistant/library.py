"""The library: every page, status page and menu once, picked by devices.

A home keeps each page, status page and menu once, in the library. Each
device (a watch or an iPhone) only picks from it: which pages, in what order
and which hidden there; which status pages, in what order; one Anywhere menu
and one Entity quick menu. An edit on any device is an edit of the library
item, so every device that picked it gets it. A device that wants another
version takes a copy, which is a new item. Plan: app repo
``docs/one_library_plan_2026-10.md``. It replaces the links of
``page_links.py`` for these three kinds (voice still links there).

The apps see no change. The store still writes one ``pages``,
``status_pages`` and ``menus`` record per device, built here from the
library and that device's picks (:func:`materialise`), and a save of one of
those records is turned back into library and picks writes (:func:`map_back`).
The first start with this code builds the library from the records it finds
(:func:`migrate`).

The shape at version 3 (:func:`validate_library`)::

    {
      "version": 3,
      "pages":        {"<item id>": {page object, no isHidden, no linkId}},
      "page_info":    {"<item id>": {"device_kind": "watch" | "iphone" | "ipad",
                                     "page_id": "<the page object's id>"}},
      "status_pages": {"<id>": {status page object, no isHidden, no linkId}},
      "menus":        {"<id>": {"name": "Anywhere menu",
                                "kind": "anywhere" | "entity",
                                "sections": {"quickAction": ..., "pageSwitcher": ...}
                                          or {"entityRadial": ...}}},
      "picks": {
        "<owner id>": {
          "pages":        [{"id": "<item id>", "isHidden"?: ...},
                           {"id": "<page id>", "page": {a system page}}, ...],
          "status_pages": [{"id": "<id>", "isHidden"?: ...}, ...],
          "menus":        {"anywhere"?: "<menu id>", "entity"?: "<menu id>"}
        }
      },
      "hashes":    {"<owner id>": {"<kind>": "<hash>"}},
      "revisions": {"<owner id>": {"<kind>": <revision>}},
      "renames":   {"<owner id>": {"pages": {"<old id>": "<new id>"},
                                   "status_pages": {"<old id>": "<new id>"}}},
      "item_revisions": {"pages":        {"<item id>": <revision>},
                         "status_pages": {"<id>": <revision>},
                         "menus":        {"<menu id>": <revision>}},
      "split_from"?: "<hash of the version 2 file this one was made from>"
    }

A page is for one kind of device, ``watch`` or ``iphone`` (an Android phone is
``iphone``, a Wear OS watch is ``watch``), and has two ids (app repo
``docs/page_editor_plan_2026-12.md``):

* the *item id* is its key here, unique in the home. The panel's editors, the
  picks and ``item_revisions`` name a page by it;
* the *page id* is the ``id`` in the page object, the one a device, a menu
  slot, a tile, a complication, a map pin and a widget know. It is unique
  only inside one kind, so ``X`` can be a watch's page and an iPhone's page,
  and a reference to ``X`` opens the one of the device that reads it. Menus,
  status pages, ``renames`` and every reference stay in page ids.

Most pages have both ids the same (:func:`_new_page_key`). Use
:func:`find_page` to get from a page id to its item.

An iPad is an ``iphone`` that says it is an iPad (app repo
``docs/ipad_plan_2026-12.md``), and there is a third kind of page, ``ipad``,
of 36 columns:

* A device holds the pages of :func:`kinds_held`: an iPad those of an iPhone
  too, nobody else an iPad's. Where a function here is given the kind of an
  *owner*, ``ipad`` is an iPad.
* An iPhone's and an iPad's pages are one family (:func:`page_family`), and a
  page id is unique inside a family, so in an iPad's record, its menus and its
  links an id is always one page. A copy for an iPad has an id of its own.
* The page says it too: ``columns`` is 36 in an iPad's page and in no other.
  Only :func:`_put_page` and :func:`_page_for_kind` write it, from the kind.
  Read from the file it wins over ``page_info``: a build from before iPads
  takes such a page for another kind's, and this one takes it back.
* A tile has the sizes, looks and parts of an iPhone there
  (:func:`drawn_as`).

Where this differs from the plan's sketch, it is to keep each device's
records exactly as they were:

* ``isHidden`` is in a pick only when the record had the key, so a page that
  never had it does not gain ``isHidden: false``. Status pages carry it the
  same way, since the store keeps it per device today.
* A system page (``isSystemPage: true``) is the device's own and never an
  item: its pick holds the whole page object, in its place in the order.
* ``hashes`` and ``revisions`` are room for the store to remember each
  record as last written, so it can tell at the next start a record changed
  by older code (a later revision) from one whose save never reached the
  disk (an earlier one). Nothing here reads them.
* ``renames`` is the page and status page ids the library gave an owner's
  pages new ids for (a migration, or a first upload under an id another
  page holds), so the store can point the owner's later first records of
  the other kinds at them. Nothing here reads it either.
* ``item_revisions`` is each item's own revision, so the panel can edit an
  item in the library itself (one no device picks) with the same compare
  and swap a record save has. Every item has one: it starts at 1 when the
  item is made and goes up by 1 whenever its content changes, by any path
  (a record save mapped back, a library save of the item, a menu's rename,
  a delete that drops a slot or tile from it). A menu's name is content.
  Every function here that returns a library keeps them up to date
  (:func:`stamp_item_revisions`).

A materialised record carries no link keys: no ``linkId`` on a page or
status page, no ``linkIds`` on a menus document. Records written before step
4 of the plan carried them on every item two or more devices picked, and a
panel that loaded one may still send them back. Wherever they arrive they
are read as if absent: an item stored here never holds ``linkId``, and a
materialised menus document drops any ``linkIds`` its template carries. Only
the one-time :func:`migrate` reads them, as the old link tokens that join
copies of one page or menu.

Until version 3 one page served both kinds: its tiles were one list and an
optional ``screens`` key placed them on each::

    "screens": {"watch":  {"<tile id>": {"col": 0, "row": 0, "colSpan": 6, "rowSpan": 4}},
                "iphone": {"<tile id>": {...}}}

A tile absent from a screen's map was off there; a page without the key read
as both screens equal to the tiles' own ``gridCol``, ``gridRow``, ``colSpan``
and ``rowSpan``, with the kinds the watch skips off on the watch. Such a
library still validates in its own shape (``page_info`` empty), and
:func:`split_pages` turns it into this one, once: each page becomes what
:func:`stamp_page` made of it for a device, so no device's record changes.
Every other function here is for version 3. No page in it holds ``screens``;
where one still arrives with the key (an old panel tab, a page copied as text)
it becomes the page of the kind it is saved for (:func:`_page_for_kind`).

A page can hold looks for its tiles in ``styles`` (all tiles of a kind, or the
whole page), and a tile names in ``own`` the values it keeps for itself. Both
are the library's alone (``page_styles.py``): a record is built with the values
in its tiles, and a save of one leaves both as they are but for the values it
changed, which become the tile's own.

Pure, with no Home Assistant import, so it is tested on its own. Every
function returns new objects and never changes what it is given. Ids are
compared ignoring case (the app reads them as UUIDs) and new ones are
upper-case UUIDs, as the app makes them.
"""

from __future__ import annotations

import copy
import logging
import uuid
from collections.abc import Callable, Container, Iterable, Mapping, Sequence
from typing import Any, NamedTuple

from .live_tiles import FACES as LIVE_FACES
from .live_tiles import drop_page, opens_pages, rename_pages, size_fits, tile_faces
from .page_links import link_reach
from .page_styles import (
    STYLES_KEY,
    clean_styles,
    has_styles,
    keep_styles,
    resolve_page,
    resolve_tile,
    with_key,
)

_LOGGER = logging.getLogger(__name__)

# The library's own version, in its ``version`` key. 3 is the first whose
# pages are for one kind of device: one read at 1 or 2 is split once
# (:func:`split_pages`).
LIBRARY_VERSION = 3

# The kinds the library holds, in the order they are built: status pages
# before pages (a page's tiles open status pages) and pages before menus.
LIBRARY_KINDS: tuple[str, ...] = ("status_pages", "pages", "menus")

# The kinds as ``item_revisions`` lists them.
_ITEM_KINDS: tuple[str, ...] = ("pages", "status_pages", "menus")

# The two list kinds, and the key of each one's list in a device's document.
LIST_KEYS: dict[str, str] = {"pages": "pages", "status_pages": "statusPages"}

# A menus document's two units, and the top-level keys each one is made of.
# The page switcher is style only, so it goes with the Anywhere menu.
MENU_UNITS: dict[str, tuple[str, ...]] = {
    "anywhere": ("quickAction", "pageSwitcher"),
    "entity": ("entityRadial",),
}

# A menu's name when it is the only one of its kind.
MENU_NAMES: dict[str, str] = {"anywhere": "Anywhere menu", "entity": "Entity quick menu"}

# The per-device key on a page, and the link keys older records and old
# panel saves may still carry (read only by the migration, dropped
# everywhere else).
HIDDEN_KEY = "isHidden"
LINK_KEY = "linkId"
LINK_IDS_KEY = "linkIds"

# The device's own keys that hold page ids, in a `rooms` record or in a
# watch's `behavior` (`page_links.ROOM_KEYS`, the two of them about pages).
_ROOM_PAGE_KEY = "roomQuickJumpFallbackPageId"
_ROOM_MAPPINGS_KEY = "roomQuickJumpMappings"

# The tile kinds that open a page, and the one that opens a status page.
_PAGE_TILE_KINDS = ("page", "show_page")
_STATUS_TILE_KIND = "status_page"

# The menu actions that open a page or a status page, by the kind they open
# (`menu-actions.json`, the `uuid` payloads whose `target` is `page` or
# `statusPage`). Both name it in `pageId`.
_MENU_ACTIONS: dict[str, str] = {"pages": "navigateToPage", "status_pages": "showStatusPage"}
_MENU_PAGE_KEY = "pageId"

# The kinds of device a page can be for, named as the secret store names
# them (``DEVICE_KIND_WATCH`` and ``DEVICE_KIND_IPHONE``), and as a person
# reads them. To the secret store an iPad is an iPhone.
WATCH_KIND = "watch"
IPHONE_KIND = "iphone"
IPAD_KIND = "ipad"
PAGE_KINDS: tuple[str, ...] = (WATCH_KIND, IPHONE_KIND, IPAD_KIND)
# The two screens a page from before version 3 was for (:data:`SCREENS_KEY`).
SCREEN_KINDS: tuple[str, ...] = (WATCH_KIND, IPHONE_KIND)
_KIND_WORDS: dict[str, str] = {WATCH_KIND: "watch", IPHONE_KIND: "iPhone", IPAD_KIND: "iPad"}

# What the key of a page's other half is made in, when a watch and an iPhone
# both have a page of one id (:func:`_half_key`). Never change it: a split
# that could not be written is made again at the next start with the same keys.
_HALF_NAMESPACE = uuid.UUID("2f6b1c1e-7d0a-4b52-9a55-3c1d5e0f7a63")

# The screens key of a page from before version 3 (its two maps are named as
# the kinds are), and each screen entry's keys by the tile field it is
# stamped into.
SCREENS_KEY = "screens"
_GRID_FIELDS: tuple[tuple[str, str], ...] = (
    ("col", "gridCol"),
    ("row", "gridRow"),
    ("colSpan", "colSpan"),
    ("rowSpan", "rowSpan"),
)
# What the app reads for a tile field that is missing (page-keys.json).
_GRID_DEFAULTS: dict[str, int] = {"col": 0, "row": 0, "colSpan": 6, "rowSpan": 4}
_GRID_COLUMNS = 12
# A tile is at most the grid's width across. Down it has no limit: the tile
# fields have none and the panel's resize grows a tile past 12 rows, so a
# screen holds any rowSpan from 1.
_MAX_SPAN = 12
# How many columns a page has: 36 in an iPad's page, and no key in any other.
COLUMNS_KEY = "columns"
PAD_COLUMNS = 36
# How every new page of an iPad is drawn until somebody says otherwise: it fits
# the screen, and has the large space between its tiles, as the mocks have it.
# The panel has the same (``PAD_LOOK`` in page-kind.ts).
PAD_LOOK = {"fitToScreen": True, "tileGap": "large"}
# Said to whoever puts one anywhere else.
ONLY_IPADS = "Only an iPad has iPad pages."

# The tile kinds the watch does not draw, so no watch page holds one:
# ``const.PHONE_ONLY_TILE_KINDS``, repeated so this module keeps importing
# nothing (tests/test_library_page_kinds.py keeps the two equal).
WATCH_SKIPPED_TILE_KINDS = frozenset({"map", "chart", "text_field", "web"})


class LibraryError(Exception):
    """A library change that cannot be made. ``code`` is the stable reason:
    ``not_found``, ``in_use``, ``wrong_kind`` (a page of one kind of device
    for a device of the other) or ``invalid``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class Change(NamedTuple):
    """A new library, and what it changes on the devices: for each owner
    whose materialised records differ, the kinds that do, in
    :data:`LIBRARY_KINDS` order. The store rematerialises exactly those."""

    library: dict[str, Any]
    touched: dict[str, list[str]]


class Copied(NamedTuple):
    """:func:`copy_menu`'s and :func:`create_menu`'s result: a
    :class:`Change` plus the new menu's id."""

    library: dict[str, Any]
    touched: dict[str, list[str]]
    id: str


class KindCopy(NamedTuple):
    """:func:`copy_to_kind`'s result: a :class:`Copied` (``id`` is the new
    item's) plus the new page's ``page_id``, and ``left_out``, the tiles the
    copy lacks and why, ``[{"name": ..., "reason": ...}]`` in the page's
    order, in words for a person."""

    library: dict[str, Any]
    touched: dict[str, list[str]]
    id: str
    page_id: str
    left_out: list[dict[str, str]]


class Given(NamedTuple):
    """:func:`give_pages`'s and :func:`move_picks`'s result: a
    :class:`Change`, plus ``added``, the page ids the device did not have
    before, and ``renamed``, ``{the page's id: the id this device has it
    under}`` for a page that could not keep its id there. The caller points
    the device's rooms and complications at those, which live elsewhere.
    ``stayed`` is how many pages of an iPad did not go along."""

    library: dict[str, Any]
    touched: dict[str, list[str]]
    added: list[str]
    renamed: dict[str, str]
    stayed: int = 0


class Split(NamedTuple):
    """:func:`split_pages`'s result: the version 3 ``library``, and by page
    id what became of the pages, for the log and the diagnostics.

    * ``halved``: became a watch's page and an iPhone's page.
    * ``unpicked``: on no device (they may be in ``halved`` too).
    * ``dropped_layouts``: only one kind of device used it, so the layout it
      had for the other kind is gone. The version 2 file still has it."""

    library: dict[str, Any]
    halved: list[str]
    unpicked: list[str]
    dropped_layouts: list[str]


class Forked(NamedTuple):
    """:func:`fork_page`'s result: a :class:`Copied` (``id`` is the copy's)
    plus, in plain words, what it pointed at the copy and what it could not.
    Each is a list of ``{"owner_id": ..., "what": ...}``, in the order the
    owners were named: ``rewritten`` the menu slots and page links that open
    the copy now, ``kept`` the page links left on the original because the
    page holding them is shared with a device that keeps the original."""

    library: dict[str, Any]
    touched: dict[str, list[str]]
    id: str
    rewritten: list[dict[str, str]]
    kept: list[dict[str, str]]


class MapBack(NamedTuple):
    """:func:`map_back`'s result.

    ``touched`` is as in :class:`Change`. The saving owner is in it for the
    saved kind only when what it saved differs from its materialised record
    (a stale link key dropped, an id renamed). ``renamed`` is
    ``{kind: {old id: new id}}`` for the pages and status pages the save
    gave new ids (only with ``fork_conflicts``), so the caller can rewrite
    the owner's rooms and complications (:func:`rename_refs`,
    :func:`rename_complication`). Empty otherwise."""

    library: dict[str, Any]
    touched: dict[str, list[str]]
    renamed: dict[str, dict[str, str]]


class MigrationResult(NamedTuple):
    """:func:`migrate`'s result.

    * ``library``: the library built from the records.
    * ``changed``: for each owner, the kinds whose record must be written
      again: a library kind whose :func:`materialise` (with the record as
      template) differs from the record, and ``rooms`` or ``behavior`` when
      ``rewritten`` holds a new one.
    * ``renamed``: for each owner that had an id taken by another device,
      ``{"pages": {old: new}, "status_pages": {old: new}}``. The caller
      rewrites that owner's complications with the ``pages`` map
      (:func:`rename_complication`): complications live in another store.
    * ``rewritten``: for each owner, its ``rooms`` and ``behavior`` documents
      with renamed page ids rewritten, only those that changed. They are the
      device's own, not library kinds, so they are written as they are.
    """

    library: dict[str, Any]
    changed: dict[str, list[str]]
    renamed: dict[str, dict[str, dict[str, str]]]
    rewritten: dict[str, dict[str, dict[str, Any]]]


class _All:
    """A container holding everything: every item of a saved kind updates
    its library item."""

    def __contains__(self, _item: object) -> bool:
        return True


_ALL = _All()


# ── small helpers ────────────────────────────────────────────────────────


def _key(value: Any) -> str | None:
    """An id as compared: upper case, or None for no usable id."""
    return value.upper() if isinstance(value, str) and value else None


def new_item_id() -> str:
    """A new page, status page or menu id, as the app writes ids."""
    return str(uuid.uuid4()).upper()


def _items(document: Any, key: str) -> list[dict[str, Any]]:
    """The objects of a document's list that have an id, in order."""
    raw = document.get(key) if isinstance(document, dict) else None
    if not isinstance(raw, list):
        return []
    return [item for item in raw if isinstance(item, dict) and _key(item.get("id")) is not None]


def _is_system_page(page: Mapping[str, Any]) -> bool:
    return page.get("isSystemPage") is True


def _content(page: Mapping[str, Any]) -> dict[str, Any]:
    """A page as the library keeps it: every key but ``isHidden`` and
    ``linkId``."""
    return {k: copy.deepcopy(v) for k, v in page.items() if k not in (HIDDEN_KEY, LINK_KEY)}


def _same_content(a: Mapping[str, Any], b: Mapping[str, Any]) -> bool:
    """Whether two copies of a page are the same page, by every key but
    ``isHidden``, ``linkId`` and the spelling of the id."""
    drop = ("id", HIDDEN_KEY, LINK_KEY)
    return {k: v for k, v in a.items() if k not in drop} == {
        k: v for k, v in b.items() if k not in drop
    }


def _index(held: Mapping[str, Any]) -> dict[str, str]:
    """The ids of a library kind by their compared form."""
    return {k: stored for stored in held if (k := _key(stored)) is not None}


def _slot_lists(section: Any) -> list[list[Any]]:
    """Every slot list of a menus section: the Anywhere menu's ``slots``,
    the Entity quick menu's ``*Slots`` lists and each ``entityOverrides``
    list (the lists the store's menus guard checks)."""
    if not isinstance(section, dict):
        return []
    lists = [section["slots"]] if isinstance(section.get("slots"), list) else []
    lists += [v for k, v in section.items() if k.endswith("Slots") and isinstance(v, list)]
    overrides = section.get("entityOverrides")
    if isinstance(overrides, dict):
        lists += [v for v in overrides.values() if isinstance(v, list)]
    return lists


def _check_kind(kind: str, allowed: Iterable[str] = LIBRARY_KINDS) -> None:
    if kind not in allowed:
        raise LibraryError("invalid", f"{kind!r} is not a library kind")


def _check_unit(unit: str) -> None:
    if unit not in MENU_UNITS:
        raise LibraryError("invalid", f"{unit!r} is not a menu unit")


def _check_name(name: Any) -> str:
    if not isinstance(name, str) or not name.strip():
        raise LibraryError("invalid", "a name must be a non-empty string")
    return name.strip()


# ── tiles and places ─────────────────────────────────────────────────────


def _whole(value: Any) -> int | None:
    """A whole number as JSON gives one (``3`` or ``3.0``), else None."""
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return None


def _tile_kind(tile: Mapping[str, Any]) -> str:
    """The kind of a tile: its entity id up to the first dot."""
    entity_id = tile.get("entityId")
    return entity_id.split(".", 1)[0] if isinstance(entity_id, str) else ""


def _page_tiles(page: Mapping[str, Any]) -> list[dict[str, Any]]:
    """A page's tiles that have an id, in order, the first of each id."""
    raw = page.get("items")
    seen: set[str] = set()
    out: list[dict[str, Any]] = []
    for tile in raw if isinstance(raw, list) else []:
        if isinstance(tile, dict) and (key := _key(tile.get("id"))) is not None and key not in seen:
            seen.add(key)
            out.append(tile)
    return out


def _tile_geometry(tile: Mapping[str, Any], columns: int = _GRID_COLUMNS) -> dict[str, int]:
    """A tile's place and size from its own fields, read as the app reads
    them: a missing or unusable field is the app's default, and each one is
    brought inside the grid, which has ``columns``."""
    out: dict[str, int] = {}
    for name, field in _GRID_FIELDS:
        value = _whole(tile.get(field))
        out[name] = _GRID_DEFAULTS[name] if value is None else value
    out["col"] = min(max(out["col"], 0), columns - 1)
    out["row"] = max(out["row"], 0)
    out["colSpan"] = min(max(out["colSpan"], 1), columns)
    out["rowSpan"] = max(out["rowSpan"], 1)
    return out


def fits_columns(tile: Mapping[str, Any], columns: int) -> bool:
    """Whether a tile lies inside a grid of ``columns``, a missing field being
    the app's default."""
    held = {field: _whole(tile.get(field, _GRID_DEFAULTS[name])) for name, field in _GRID_FIELDS}
    col, span = held["gridCol"], held["colSpan"]
    return col is not None and span is not None and col >= 0 and span >= 1 and col + span <= columns


def _valid_geometry(raw: Any) -> dict[str, int] | None:
    """A screen entry as stored, or None when it is not one: four whole
    numbers, the column 0 to 11, the row from 0, colSpan 1 to 12 and
    rowSpan from 1. Any other key is dropped."""
    if not isinstance(raw, Mapping):
        return None
    out: dict[str, int] = {}
    for name, _field in _GRID_FIELDS:
        value = _whole(raw.get(name))
        if value is None:
            return None
        out[name] = value
    if not 0 <= out["col"] < _GRID_COLUMNS or out["row"] < 0:
        return None
    if not (1 <= out["colSpan"] <= _MAX_SPAN and out["rowSpan"] >= 1):
        return None
    return out


def _fallback_screens(page: Mapping[str, Any]) -> dict[str, dict[str, dict[str, int]]]:
    """The screens of a page with no ``screens``: both the tiles' own
    fields, every tile on the iPhone and every one but the kinds the watch
    skips on the watch."""
    tiles = _page_tiles(page)
    return {
        WATCH_KIND: {
            t["id"]: _tile_geometry(t) for t in tiles if _tile_kind(t) not in WATCH_SKIPPED_TILE_KINDS
        },
        IPHONE_KIND: {t["id"]: _tile_geometry(t) for t in tiles},
    }


def page_screens(page: Mapping[str, Any]) -> dict[str, dict[str, dict[str, int]]]:
    """The two screens of a page from before version 3, ``{"watch": {tile id:
    geometry}, "iphone": {...}}``: its ``screens`` as stored, or what a page
    without it reads as. A copy."""
    held = page.get(SCREENS_KEY)
    if isinstance(held, Mapping):
        return {
            screen: copy.deepcopy(dict(held[screen])) if isinstance(held.get(screen), Mapping) else {}
            for screen in SCREEN_KINDS
        }
    return _fallback_screens(page)


def _check_device_kind(device_kind: Any) -> None:
    if device_kind not in PAGE_KINDS:
        raise LibraryError("invalid", "device_kind must be watch, iphone or ipad")


def _with_checked_screens(page: Mapping[str, Any], *, strict: bool) -> dict[str, Any]:
    """``page`` with its ``screens`` checked: two maps of tile id to a place
    and size (:func:`_valid_geometry`), each id one of the page's tiles and
    spelled as the tile spells it. A tile in neither map is taken off the
    page (logged). A tile with no id stays: no map can name it, so it reads
    from its own fields on every screen that draws it, as the panel draws
    it. Without ``strict`` what does not fit is dropped: an entry
    that is not one, or for no tile on the page, and the whole key when it
    holds no map at all (the page then reads as one without it). With
    ``strict`` (a save) a key or entry of the wrong shape is ``invalid``;
    an entry for no tile on the page is still only dropped. A page without
    the key comes back as it is."""
    if SCREENS_KEY not in page:
        return dict(page)
    raw = page[SCREENS_KEY]
    rest = {k: v for k, v in page.items() if k != SCREENS_KEY}
    if not isinstance(raw, Mapping) or not any(isinstance(raw.get(s), Mapping) for s in SCREEN_KINDS):
        if strict:
            raise LibraryError("invalid", "screens must hold a watch and an iphone map")
        return rest
    ids = {_key(t["id"]): t["id"] for t in _page_tiles(page)}
    screens: dict[str, dict[str, dict[str, int]]] = {}
    for screen in SCREEN_KINDS:
        held = raw.get(screen, {})
        if not isinstance(held, Mapping):
            if strict:
                raise LibraryError("invalid", f"screens.{screen} must be an object")
            held = {}
        entries: dict[str, dict[str, int]] = {}
        for tile_id, geometry in held.items():
            spelled = ids.get(_key(tile_id))
            if spelled is None:
                continue
            checked = _valid_geometry(geometry)
            if checked is None:
                if strict:
                    raise LibraryError(
                        "invalid",
                        f"screens.{screen}.{tile_id} must hold whole numbers col 0 to 11, "
                        "row from 0, colSpan 1 to 12 and rowSpan from 1",
                    )
                continue
            entries[spelled] = checked
        screens[screen] = entries
    on = {_key(tile_id) for entries in screens.values() for tile_id in entries}
    tiles = page.get("items")
    if isinstance(tiles, list):
        kept = [
            t
            for t in tiles
            if isinstance(t, dict) and ((key := _key(t.get("id"))) is None or key in on)
        ]
        if len(kept) != len(tiles):
            _LOGGER.info(
                "Took %d tile(s) on no screen off page %s",
                len(tiles) - len(kept),
                page.get("id"),
            )
            rest["items"] = kept
    return {k: (screens if k == SCREENS_KEY else rest[k]) for k in page}


def _set_geometry(tile: Mapping[str, Any], geometry: Mapping[str, int]) -> dict[str, Any]:
    """``tile`` with its four fields set to ``geometry``, each in its place
    or at its sorted place among the keys. A field the tile does not have
    stays out when the value is what the app reads for a missing one."""
    out = dict(tile)
    for name, field in _GRID_FIELDS:
        if field not in out and geometry[name] == _GRID_DEFAULTS[name]:
            continue
        out = with_key(out, field, geometry[name])
    return out


def stamp_page(page: Mapping[str, Any], screen: str) -> dict[str, Any]:
    """The page as a device of the kind ``screen`` reads it (an iPad has the
    iPhone's): each tile with the
    looks its page and its kind give it (:func:`page_styles.resolve_page`),
    then in its place (:func:`_placed`). A page with no ``styles`` keeps every
    value it has. A copy."""
    return _placed(resolve_page(page), screen)


def _placed(page: Mapping[str, Any], screen: str) -> dict[str, Any]:
    """The page with its tiles where the kind ``screen`` has them, and no
    ``screens``: what a page from before version 3 is on that kind.

    With ``screens``, each tile on that screen takes the screen's place and
    size into ``gridCol``, ``gridRow``, ``colSpan`` and ``rowSpan``, the
    tiles off it are left out, and the list is in the screen's order, row
    then column (the watch packs in that order). A tile with no id, which no
    screen can name, keeps its own fields there. Without it, the tiles stay
    as they are. Either way the watch's copy lacks the kinds the watch
    skips. A copy."""
    _check_device_kind(screen)
    screen = drawn_as(screen)
    out = {k: copy.deepcopy(v) for k, v in page.items() if k != SCREENS_KEY}
    tiles = out.get("items")
    if not isinstance(tiles, list):
        return out
    held = page.get(SCREENS_KEY)
    if not isinstance(held, Mapping):
        if screen == WATCH_KIND:
            out["items"] = [
                t
                for t in tiles
                if not (isinstance(t, dict) and _tile_kind(t) in WATCH_SKIPPED_TILE_KINDS)
            ]
        return out
    entries = held.get(screen) if isinstance(held.get(screen), Mapping) else {}
    places = {_key(tile_id): geometry for tile_id, geometry in entries.items()}
    placed: list[tuple[dict[str, int], dict[str, Any]]] = []
    for tile in tiles:
        if not isinstance(tile, dict):
            continue
        if (key := _key(tile.get("id"))) is None:
            if not (screen == WATCH_KIND and _tile_kind(tile) in WATCH_SKIPPED_TILE_KINDS):
                placed.append((_tile_geometry(tile), tile))
            continue
        geometry = places.get(key)
        if geometry is not None:
            placed.append((geometry, _set_geometry(tile, geometry)))
    placed.sort(key=lambda pair: (pair[0]["row"], pair[0]["col"]))
    out["items"] = [tile for _geometry, tile in placed]
    return out


def _page_for_kind(page: Mapping[str, Any], device_kind: str, *, strict: bool) -> dict[str, Any]:
    """A page as a library item of ``device_kind`` holds it: no ``screens``
    (a page that still carries the key is taken as that kind's screen has it,
    once checked, :func:`_with_checked_screens`), and on a watch page no tile
    the watch does not draw. Its ``isHidden`` and ``linkId`` stay, and so do its
    ``styles`` and its tiles' ``own``, less what neither can hold (a panel's
    save was refused for that already).

    ``columns`` is as the kind has it. An iPad's page for another kind gets
    its tiles in 12 columns (:func:`_in_phone_columns`), and in an iPad's page
    a tile that reaches over the edge is brought inside."""
    out = _placed(clean_styles(_with_checked_screens(page, strict=strict)), device_kind)
    if device_kind == IPAD_KIND:
        out = _inside_columns(out)
    elif is_pad_page(out):
        out = _in_phone_columns(out, device_kind)
    return _with_columns(out, device_kind)


def is_pad_page(page: Mapping[str, Any]) -> bool:
    """Whether a page says that it is an iPad's."""
    return _whole(page.get(COLUMNS_KEY)) == PAD_COLUMNS


def is_one_picture(page: Mapping[str, Any]) -> bool:
    """A page that is one map or one photo, with no place for tiles."""
    return page.get("mapPage") is True or page.get("photoPage") is True


def _with_columns(page: dict[str, Any], device_kind: str) -> dict[str, Any]:
    """``page`` with ``columns`` as a page of ``device_kind`` has it."""
    if device_kind == IPAD_KIND:
        return page if page.get(COLUMNS_KEY) == PAD_COLUMNS else with_key(page, COLUMNS_KEY, PAD_COLUMNS)
    if COLUMNS_KEY not in page:
        return page
    return {key: value for key, value in page.items() if key != COLUMNS_KEY}


def _inside_columns(page: dict[str, Any]) -> dict[str, Any]:
    """An iPad's page with every tile inside its 36 columns. A tile that is
    already stays the same object."""
    tiles = page.get("items")
    if not isinstance(tiles, list):
        return page

    def inside(tile: Any) -> Any:
        if not isinstance(tile, dict):
            return tile
        place = _tile_geometry(tile, PAD_COLUMNS)
        place["col"] = min(place["col"], PAD_COLUMNS - place["colSpan"])
        now = _set_geometry(tile, place)
        return tile if now == tile else now

    return {**page, "items": [inside(tile) for tile in tiles]}


def _in_phone_columns(page: dict[str, Any], device_kind: str) -> dict[str, Any]:
    """An iPad's page with its tiles in the 12 columns of ``device_kind``: its
    parts under each other (:func:`pad_pages.narrow`), and each tile as large
    as it has to be there. It scrolls: what fits an iPad's screen is two or
    three screens long now."""
    from .pad_pages import narrow, without_pad_parts

    tiles = page.get("items")
    if not isinstance(tiles, list):
        return page
    tiles = without_pad_parts([tile for tile in tiles if isinstance(tile, dict)])
    places = narrow([_tile_geometry(tile, PAD_COLUMNS) for tile in tiles])
    page = {**page, "items": [_set_geometry(tile, place) for tile, place in zip(tiles, places, strict=True)]}
    page = _without_pad_look(page)
    return {**page, "items": _laid_out(page["items"], page, drawn_as(device_kind))}


def _without_pad_look(page: Mapping[str, Any]) -> dict[str, Any]:
    """A page on its way from an iPad to an iPhone. It is two or three screens
    long there, so it does not fit one, and the space an iPad's page has by
    itself is not what an iPhone's has. Another space was picked, and stays."""
    lost = {"fitToScreen", *(["tileGap"] if page.get("tileGap") == PAD_LOOK["tileGap"] else [])}
    return {key: value for key, value in page.items() if key not in lost}


# ── a page's kind and its two ids ────────────────────────────────────────


def drawn_as(device_kind: str) -> str:
    """The kind of device whose tiles a page has: an iPad's page has the
    sizes, looks and parts of an iPhone's, so no table knows an iPad."""
    return IPHONE_KIND if device_kind == IPAD_KIND else device_kind


def page_family(device_kind: str) -> str:
    """The family of a kind of page, named after its first: ``watch``, or
    ``iphone`` for an iPhone's and an iPad's pages. A page id is unique inside
    a family. Also the kind of page a device gets when nobody said which."""
    return IPHONE_KIND if device_kind == IPAD_KIND else device_kind


def kinds_held(device_kind: str) -> frozenset[str]:
    """The kinds of page a device may hold, by its own kind (``ipad`` for an
    iPad)."""
    return frozenset({IPHONE_KIND, IPAD_KIND} if device_kind == IPAD_KIND else {device_kind})


def device_kind_of_item(library: Mapping[str, Any], item_id: str) -> str:
    """The kind of device a page is for, by its stored item id."""
    return library["page_info"][item_id]["device_kind"]


def page_id_of_item(library: Mapping[str, Any], item_id: str) -> str:
    """The id the devices know a page by, by its stored item id."""
    return library["pages"][item_id]["id"]


def _page_index(lib: Mapping[str, Any], device_kind: str) -> dict[str, str]:
    """The item ids of the pages of one kind's family, by their page id as
    compared."""
    family = page_family(device_kind)
    return {
        _key(info["page_id"]): item_id
        for item_id, info in lib["page_info"].items()
        if page_family(info["device_kind"]) == family
    }


def _document_index(lib: Mapping[str, Any], kind: str, device_kind: str) -> dict[str, str]:
    """The items a device of ``device_kind`` can mean by an id in its
    ``kind`` document: its family's pages by page id, or every status page."""
    return _page_index(lib, device_kind) if kind == "pages" else _index(lib[kind])


def find_page(library: Mapping[str, Any], device_kind: str, page_id: Any) -> str | None:
    """The item id of the page of ``device_kind``'s family with ``page_id``
    (compared ignoring case), or None when there is none. The page an iPhone's
    menu names may be an iPad's, which it cannot have (:func:`kinds_held`);
    what a device does have is :func:`picked_item`."""
    _check_device_kind(device_kind)
    return _page_index(library, device_kind).get(_key(page_id))


def picked_item(library: Mapping[str, Any], owner_id: str, page_id: Any) -> str | None:
    """The item id of the page an owner has under ``page_id``, the id its own
    record, its menus and its links know it by. None for a page it does not
    have, its system pages included."""
    key = _key(page_id)
    for pick in library["picks"].get(owner_id, {}).get("pages", []):
        if "page" not in pick and key is not None and _pick_key(library, "pages", pick) == key:
            return pick["id"]
    return None


def picked_ids(library: Mapping[str, Any], owner_id: str, kind: str) -> set[str]:
    """The ids, upper case, of the pages or status pages an owner picks, as
    its own record names them (page ids). A system page is not an item, so it
    is left out."""
    return {
        _pick_key(library, kind, pick)
        for pick in library["picks"].get(owner_id, {}).get(kind, [])
        if "page" not in pick
    }


def _pick_key(lib: Mapping[str, Any], kind: str, pick: Mapping[str, Any]) -> str | None:
    """The compared id a pick has in its owner's record: a page's page id."""
    if kind == "pages" and "page" not in pick and pick["id"] in lib["pages"]:
        return _key(lib["pages"][pick["id"]]["id"])
    return _key(pick["id"])


def picked_kind(library: Mapping[str, Any], owner_id: str) -> str | None:
    """The kind of device an owner is, as the pages it picks say, or None
    for one that picks no page but system pages. One with an iPad's page among
    them is an iPad, wherever that page stands."""
    found = [
        device_kind_of_item(library, pick["id"])
        for pick in library["picks"].get(owner_id, {}).get("pages", [])
        if "page" not in pick and pick["id"] in library["page_info"]
    ]
    return IPAD_KIND if IPAD_KIND in found else next(iter(found), None)


def _half_key(device_kind: str, page_id: str) -> str:
    """The item id of the ``device_kind`` page of an id whose plain key the
    other kind's page has: always the same one for the same two."""
    return str(uuid.uuid5(_HALF_NAMESPACE, f"{device_kind}:{page_id.upper()}")).upper()


def _new_page_key(lib: Mapping[str, Any], device_kind: str, page_id: str) -> str:
    """The item id for a new page: its page id when no item has that key yet,
    else its half's key, else (never in practice) a new one."""
    taken = _index(lib["pages"])
    if _key(page_id) not in taken:
        return page_id
    half = _half_key(device_kind, page_id)
    return half if half not in taken else new_item_id()


def _put_page(lib: dict[str, Any], item_id: str, page: dict[str, Any], device_kind: str) -> None:
    """Hold ``page`` as the item ``item_id`` of ``device_kind``, in place, with
    ``columns`` as that kind has it."""
    lib["pages"][item_id] = _with_columns(page, device_kind)
    lib["page_info"][item_id] = {"device_kind": device_kind, "page_id": page["id"]}


def _lone_kind(page: Mapping[str, Any]) -> str:
    """The kind of a page nothing else says the kind of: an iPad's when it says
    so itself, an iPhone's when it is a map page or holds a tile only an iPhone
    draws, else a watch's."""
    if is_pad_page(page):
        return IPAD_KIND
    tiles = page.get("items")
    phone = page.get("mapPage") is True or any(
        isinstance(tile, dict) and _tile_kind(tile) in WATCH_SKIPPED_TILE_KINDS
        for tile in (tiles if isinstance(tiles, list) else [])
    )
    return IPHONE_KIND if phone else WATCH_KIND


# ── the shape ────────────────────────────────────────────────────────────


def empty_library() -> dict[str, Any]:
    """A library holding nothing and picked by no one."""
    return {
        "version": LIBRARY_VERSION,
        "pages": {},
        "page_info": {},
        "status_pages": {},
        "menus": {},
        "picks": {},
        "hashes": {},
        "revisions": {},
        "renames": {},
        "item_revisions": {kind: {} for kind in _ITEM_KINDS},
    }


def validate_library(raw: Any) -> dict[str, Any]:
    """The library ``raw`` holds, in the shape of :func:`empty_library`.

    What does not fit is dropped rather than refused, so a damaged file
    still loads what it can: an item with no id or one already held
    (ignoring case), a system page, a menu with an unknown kind, a section
    that is not the kind's or not an object, a pick of an item the library
    does not hold or one picked twice, and a menu pick of the wrong kind.
    Items lose ``isHidden`` and ``linkId``; picks use the library's spelling
    of each id.

    Pages are held by their key, which is not their id: two pages may share
    a page id when one is a watch's and one an iPhone's, and never otherwise.
    An iPad's page is one by its ``columns``, whatever its ``page_info`` says,
    and where another page has its id it gets a new one rather than be dropped.
    A page whose ``page_info`` is missing or damaged is given a kind
    (:func:`_lone_kind`) rather than dropped. Nothing here knows which owner
    is a watch, so a pick is not checked against its owner's kind:
    :func:`pick_page` and :func:`map_back` never make a wrong one, and a
    secret store that cannot be read must not cost an iPhone its picks.

    A library from before version 3 (``version`` 1 when it has none) comes
    back in its own shape, for :func:`split_pages`: its pages by their id,
    each with its ``screens`` checked (:func:`_with_checked_screens`), and
    ``page_info`` empty.
    """
    lib = empty_library()
    if not isinstance(raw, dict):
        return lib
    version = _whole(raw.get("version"))
    lib["version"] = version if version is not None and version >= 1 else 1
    if lib["version"] >= LIBRARY_VERSION:
        _take_pages(lib, raw)
        if isinstance(raw.get("split_from"), str) and raw["split_from"]:
            lib["split_from"] = raw["split_from"]
    for kind in LIST_KEYS if lib["version"] < LIBRARY_VERSION else ("status_pages",):
        held = raw.get(kind)
        seen: set[str] = set()
        for page in held.values() if isinstance(held, dict) else []:
            if not isinstance(page, dict) or (key := _key(page.get("id"))) is None or key in seen:
                continue
            if kind == "pages" and _is_system_page(page):
                continue
            seen.add(key)
            content = _content(page)
            if kind == "pages":
                content = _with_checked_screens(content, strict=False)
            lib[kind][page["id"]] = content
    menus = raw.get("menus")
    for menu_id, menu in menus.items() if isinstance(menus, dict) else []:
        if not isinstance(menu_id, str) or not menu_id or not isinstance(menu, dict):
            continue
        unit = menu.get("kind")
        if unit not in MENU_UNITS:
            continue
        sections = menu.get("sections")
        sections = sections if isinstance(sections, dict) else {}
        name = menu.get("name")
        lib["menus"][menu_id] = {
            "name": name.strip() if isinstance(name, str) and name.strip() else MENU_NAMES[unit],
            "kind": unit,
            "sections": {
                k: copy.deepcopy(sections[k])
                for k in MENU_UNITS[unit]
                if isinstance(sections.get(k), dict)
            },
        }
    picks = raw.get("picks")
    for owner, held in picks.items() if isinstance(picks, dict) else []:
        if not isinstance(owner, str) or not owner or not isinstance(held, dict):
            continue
        lib["picks"][owner] = _valid_picks(lib, held)
    hashes = raw.get("hashes")
    for owner, held in hashes.items() if isinstance(hashes, dict) else []:
        if isinstance(owner, str) and owner and isinstance(held, dict):
            kept = {k: v for k, v in held.items() if isinstance(k, str) and isinstance(v, str)}
            if kept:
                lib["hashes"][owner] = kept
    revisions = raw.get("revisions")
    for owner, held in revisions.items() if isinstance(revisions, dict) else []:
        if isinstance(owner, str) and owner and isinstance(held, dict):
            numbers = {
                k: v
                for k, v in held.items()
                if isinstance(k, str) and isinstance(v, int) and not isinstance(v, bool) and v >= 0
            }
            if numbers:
                lib["revisions"][owner] = numbers
    renames = raw.get("renames")
    for owner, held in renames.items() if isinstance(renames, dict) else []:
        if not isinstance(owner, str) or not owner or not isinstance(held, dict):
            continue
        maps = {
            kind: {
                old: new
                for old, new in held[kind].items()
                if isinstance(old, str) and old and isinstance(new, str) and new
            }
            for kind in LIST_KEYS
            if isinstance(held.get(kind), dict)
        }
        if any(maps.values()):
            lib["renames"][owner] = {kind: maps.get(kind, {}) for kind in LIST_KEYS}
    lib["item_revisions"] = _valid_item_revisions(lib, raw.get("item_revisions"))
    return lib


def _raw_picked(raw: Mapping[str, Any]) -> set[str]:
    """The item ids of the pages that devices pick in a library as read."""
    picks = raw.get("picks")
    return {
        pick["id"]
        for held in (picks.values() if isinstance(picks, dict) else ())
        if isinstance(held, dict) and isinstance(held.get("pages"), list)
        for pick in held["pages"]
        if isinstance(pick, dict) and isinstance(pick.get("id"), str)
    }


def _take_pages(lib: dict[str, Any], raw: Mapping[str, Any]) -> None:
    """Put the pages of a version 3 file into ``lib``, each with its kind
    (:func:`validate_library`)."""
    pages = raw.get("pages")
    infos = raw.get("page_info") if isinstance(raw.get("page_info"), dict) else {}
    keys: set[str] = set()
    held: set[tuple[str, str]] = set()
    pages = pages if isinstance(pages, dict) else {}

    def kind_of(item_id: str, page: Mapping[str, Any]) -> str:
        info = infos.get(item_id)
        said = info.get("device_kind") if isinstance(info, dict) else None
        return said if said in PAGE_KINDS and not is_pad_page(page) else _lone_kind(page)

    # Who keeps an id that an iPad's page shares: an iPhone's page, then the one
    # a device has. The older build cannot find an iPad's page by its id, so a
    # save there made a second one and left the first on no device.
    picked = _raw_picked(raw)
    phones: set[str | None] = set()
    on_a_device: set[str | None] = set()
    for item_id, page in pages.items():
        if isinstance(page, dict):
            if kind_of(item_id, page) == IPHONE_KIND:
                phones.add(_key(page.get("id")))
            elif item_id in picked and is_pad_page(page):
                on_a_device.add(_key(page.get("id")))
    for item_id, page in pages.items():
        if (key := _key(item_id)) is None or key in keys or not isinstance(page, dict):
            continue
        page_key = _key(page.get("id"))
        if page_key is None or _is_system_page(page):
            continue
        device_kind = kind_of(item_id, page)
        family = page_family(device_kind)
        if device_kind == IPAD_KIND and (
            page_key in phones
            or (family, page_key) in held
            or (page_key in on_a_device and item_id not in picked)
        ):
            page = {**page, "id": new_item_id()}
            page_key = _key(page["id"])
        if (family, page_key) in held:
            continue
        keys.add(key)
        held.add((family, page_key))
        _put_page(
            lib, item_id, _page_for_kind(_content(page), device_kind, strict=False), device_kind
        )


def _is_revision(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value >= 1


def _valid_item_revisions(lib: Mapping[str, Any], raw: Any) -> dict[str, dict[str, int]]:
    """Each item's revision from ``raw``, for the items ``lib`` holds (pages
    and status pages matched ignoring case, menus by exact id); an item with
    no usable entry (a library written before items had revisions) starts
    at 1."""
    held = raw if isinstance(raw, dict) else {}
    out: dict[str, dict[str, int]] = {}
    for kind in _ITEM_KINDS:
        given = held.get(kind) if isinstance(held.get(kind), dict) else {}
        if kind == "menus":
            found = {k: v for k, v in given.items() if isinstance(k, str)}
            out[kind] = {
                item_id: found[item_id] if _is_revision(found.get(item_id)) else 1
                for item_id in lib[kind]
            }
            continue
        folded = {
            key: v for k, v in given.items() if (key := _key(k)) is not None and _is_revision(v)
        }
        out[kind] = {item_id: folded.get(_key(item_id), 1) for item_id in lib[kind]}
    return out


def _item_content(kind: str, item: Mapping[str, Any]) -> Any:
    """What counts as an item's content for its revision: a page or status
    page whole, a menu's name and sections."""
    if kind == "menus":
        return (item.get("name"), item.get("sections"))
    return item


def stamp_item_revisions(before: Mapping[str, Any], after: Mapping[str, Any]) -> dict[str, Any]:
    """``after`` with its ``item_revisions`` brought up to date against
    ``before``: an item ``before`` did not hold starts at 1, one whose
    content differs goes up by 1 from ``before``'s revision (an item with no
    entry there counts as 1), an unchanged one keeps it, and a gone one
    loses its entry. A new object; neither argument changes. Every function
    here that returns a changed library calls it, so a caller that changes
    a library some other way calls it too."""
    was = before.get("item_revisions") if isinstance(before.get("item_revisions"), dict) else {}
    out: dict[str, dict[str, int]] = {}
    for kind in _ITEM_KINDS:
        old_items = before.get(kind, {})
        old_revs = was.get(kind) if isinstance(was.get(kind), dict) else {}
        revs: dict[str, int] = {}
        for item_id, item in after[kind].items():
            if item_id not in old_items:
                revs[item_id] = 1
                continue
            rev = old_revs.get(item_id)
            rev = rev if _is_revision(rev) else 1
            if _item_content(kind, old_items[item_id]) != _item_content(kind, item):
                rev += 1
            revs[item_id] = rev
        out[kind] = revs
    return {**after, "item_revisions": out}


def item_revision(library: Mapping[str, Any], kind: str, item_id: str) -> int:
    """The revision of an item the library holds, by its stored id (1 when
    it has no entry)."""
    rev = library.get("item_revisions", {}).get(kind, {}).get(item_id)
    return rev if _is_revision(rev) else 1


def stored_item_id(library: Mapping[str, Any], kind: str, item_id: Any) -> str:
    """The library's own spelling of an item id: pages and status pages
    compared ignoring case, a menu by its exact id first and then ignoring
    case. ``not_found`` when the library holds no such item, ``invalid``
    for another kind."""
    _check_kind(kind)
    if kind == "menus" and isinstance(item_id, str) and item_id in library["menus"]:
        return item_id
    stored = _index(library[kind]).get(_key(item_id))
    if stored is None:
        raise LibraryError("not_found", f"the library holds no {kind} item {item_id}")
    return stored


def held_renames(library: Mapping[str, Any], owner_id: str) -> dict[str, dict[str, str]]:
    """The ids the library renamed for an owner, ``{"pages": {old: new},
    "status_pages": {old: new}}`` (empty maps when none). A copy."""
    held = library.get("renames", {}).get(owner_id, {})
    return {kind: dict(held.get(kind, {})) for kind in LIST_KEYS}


def hold_renames(
    library: Mapping[str, Any], owner_id: str, renamed: Mapping[str, Mapping[str, str]]
) -> dict[str, Any]:
    """The library with more of an owner's renamed ids remembered. A rename
    of an id that was itself the new id of an earlier rename moves that
    earlier one on too, so every old id names the latest."""
    lib = copy.deepcopy(dict(library))
    held = held_renames(lib, owner_id)
    for kind in LIST_KEYS:
        fresh = _renames(renamed.get(kind, {}))
        if not fresh:
            continue
        maps = held[kind]
        for old, new in list(maps.items()):
            maps[old] = fresh.get(_key(new), new)
        maps.update(renamed.get(kind, {}))
    if any(held.values()):
        lib.setdefault("renames", {})[owner_id] = held
    return lib


def _valid_picks(lib: Mapping[str, Any], held: Mapping[str, Any]) -> dict[str, Any]:
    """One owner's picks, checked against the items ``lib`` holds. A record
    holds each page id once, so of two pages with one page id (a watch's and
    an iPhone's) only the first stays."""
    out: dict[str, Any] = {}
    for kind in LIST_KEYS:
        raw = held.get(kind)
        if not isinstance(raw, list):
            continue
        index = _index(lib[kind])
        seen: set[str] = set()
        entries: list[dict[str, Any]] = []
        for pick in raw:
            if not isinstance(pick, dict) or (key := _key(pick.get("id"))) is None:
                continue
            local = pick.get("page")
            if kind == "pages" and isinstance(local, dict):
                if _key(local.get("id")) != key or key in seen:
                    continue
                seen.add(key)
                entries.append({"id": local["id"], "page": copy.deepcopy(local)})
                continue
            if key not in index:
                continue
            entry: dict[str, Any] = {"id": index[key]}
            if (key := _pick_key(lib, kind, entry)) in seen:
                continue
            seen.add(key)
            if HIDDEN_KEY in pick:
                entry[HIDDEN_KEY] = copy.deepcopy(pick[HIDDEN_KEY])
            entries.append(entry)
        out[kind] = entries
    menus = held.get("menus")
    if isinstance(menus, dict):
        out["menus"] = {
            unit: menus[unit]
            for unit in MENU_UNITS
            if isinstance(menus.get(unit), str)
            and lib["menus"].get(menus[unit], {}).get("kind") == unit
        }
    return out


# ── reading ──────────────────────────────────────────────────────────────


def _pick_counts(lib: Mapping[str, Any], kind: str) -> dict[str, int]:
    """How many owners pick each item of a kind, by the item's id (menus: by
    menu id). A system page's own pick is not an item and is not counted."""
    counts: dict[str, int] = {}
    for held in lib["picks"].values():
        if kind == "menus":
            for menu_id in set(held.get("menus", {}).values()):
                counts[menu_id] = counts.get(menu_id, 0) + 1
            continue
        for pick in held.get(kind, []):
            if "page" not in pick:
                counts[pick["id"]] = counts.get(pick["id"], 0) + 1
    return counts


def pickers(library: Mapping[str, Any], kind: str) -> dict[str, list[str]]:
    """Every item of a kind with the owners that pick it, sorted, including
    the items no one picks (an empty list): what a library summary lists."""
    _check_kind(kind)
    out: dict[str, list[str]] = {item_id: [] for item_id in library[kind]}
    for owner, held in sorted(library["picks"].items()):
        if kind == "menus":
            for menu_id in dict.fromkeys(held.get("menus", {}).values()):
                if menu_id in out:
                    out[menu_id].append(owner)
            continue
        for pick in held.get(kind, []):
            if "page" not in pick and pick["id"] in out:
                out[pick["id"]].append(owner)
    return out


def materialise(
    library: Mapping[str, Any],
    owner_id: str,
    kind: str,
    template: Mapping[str, Any] | None = None,
) -> dict[str, Any] | None:
    """The ``kind`` document the apps read for one owner, built from its
    picks. None when the owner has no picks of that kind (it never had a
    record, or the library has not met it): the caller leaves its record as
    it is, or writes none.

    ``template`` is the owner's own document (its stored record, or the one
    it just saved). Every key of it the library does not own is kept as it
    is and where it is (``schemaVersion``, a key a newer app added); with no
    template the document is ``{"schemaVersion": 1, ...}``.

    * Pages and status pages: the list is the picks in order, each the
      library item as it is with the pick's ``isHidden`` when it has one. A
      page's tiles have the looks its ``styles`` give them
      (:func:`page_styles.resolve_page`); no record holds ``styles`` or
      ``own``. A system page is the pick's own object.
      The list is built from the items, so a ``linkId`` in the template's
      list never survives.
    * Menus: ``quickAction`` and ``pageSwitcher`` from the picked Anywhere
      menu, ``entityRadial`` from the picked Entity quick menu, each placed
      where the template has it or at its sorted place. A unit with no pick
      keeps the template's sections. A ``linkIds`` the template carries (an
      old record, or an old panel save) is dropped.
    """
    _check_kind(kind)
    held = library["picks"].get(owner_id)
    if not isinstance(held, dict) or kind not in held:
        return None
    base: dict[str, Any] = (
        copy.deepcopy(dict(template)) if isinstance(template, Mapping) else {"schemaVersion": 1}
    )
    if kind == "menus":
        return _materialise_menus(library, held["menus"], base)
    out: list[dict[str, Any]] = []
    for pick in held[kind]:
        if "page" in pick:
            out.append(copy.deepcopy(pick["page"]))
            continue
        item = library[kind].get(pick["id"])
        if item is None:
            continue
        page = resolve_page(item) if kind == "pages" else copy.deepcopy(item)
        if HIDDEN_KEY in pick:
            page[HIDDEN_KEY] = copy.deepcopy(pick[HIDDEN_KEY])
        out.append(page)
    base[LIST_KEYS[kind]] = out
    return base


def _materialise_menus(
    library: Mapping[str, Any], picked: Mapping[str, str], base: dict[str, Any]
) -> dict[str, Any]:
    doc = base
    for unit, keys in MENU_UNITS.items():
        menu = library["menus"].get(picked.get(unit, ""))
        if menu is None:
            continue
        for key in keys:
            if key in menu["sections"]:
                doc = with_key(doc, key, copy.deepcopy(menu["sections"][key]))
            else:
                doc.pop(key, None)
    # A stale mark from before the library dropped them: never written.
    return {k: v for k, v in doc.items() if k != LINK_IDS_KEY}


def changed_owners(
    before: Mapping[str, Any],
    after: Mapping[str, Any],
    saved: tuple[str, str, Mapping[str, Any]] | None = None,
) -> dict[str, list[str]]:
    """For each owner, the kinds whose materialised record differs between
    two libraries. ``saved`` (owner, kind, document) is a document that owner
    just saved: that kind is compared against it instead, with it as the
    template."""
    out: dict[str, list[str]] = {}
    # Building every record of every device costs far more than looking at what
    # it is built from, and most changes are of one item.
    other = {
        kind: {i for i in {**before[kind], **after[kind]} if before[kind].get(i) != after[kind].get(i)}
        for kind in LIBRARY_KINDS
    }

    def untouched(owner: str, kind: str) -> bool:
        held = after["picks"].get(owner, {}).get(kind)
        if before["picks"].get(owner, {}).get(kind) != held:
            return False
        ids = (held or {}).values() if kind == "menus" else (pick["id"] for pick in held or [])
        return other[kind].isdisjoint(ids)

    for owner in sorted(set(before["picks"]) | set(after["picks"])):
        for kind in LIBRARY_KINDS:
            if saved is not None and saved[0] == owner and saved[1] == kind:
                was: Any = saved[2]
                now: Any = materialise(after, owner, kind, saved[2])
            elif untouched(owner, kind):
                continue
            else:
                was = materialise(before, owner, kind)
                now = materialise(after, owner, kind)
            if was != now:
                out.setdefault(owner, []).append(kind)
    return out


def reach(
    library: Mapping[str, Any], page_ids: Iterable[str], device_kind: str
) -> tuple[list[str], list[str]]:
    """The pages and status pages that ``page_ids`` open on a device of
    ``device_kind``: those pages, every page their Go to page and Peek page
    tiles open in turn, and every status page any of them opens
    (``page_links.link_reach`` over its family's pages; the other family's are
    never met). Page ids, not item ids (:func:`find_page` for those), as the
    library spells them."""
    _check_device_kind(device_kind)
    pages_doc = {"pages": [library["pages"][i] for i in _page_index(library, device_kind).values()]}
    status_doc = {"statusPages": list(library["status_pages"].values())}
    return link_reach(pages_doc, status_doc, page_ids)


def menu_targets(
    menus_doc: Any, units: Iterable[str] | None = None
) -> tuple[list[str], list[str]]:
    """The page ids and status page ids a menus document's slots open, each
    once in the order first met, as stored. ``units`` limits the walk to
    those units' sections (every unit when None). Only Go to page and
    Status page slots count; a speak phrase or HTTP action slot points at
    something else."""
    if not isinstance(menus_doc, dict):
        return [], []
    names = MENU_UNITS if units is None else units
    actions = {action: kind for kind, action in _MENU_ACTIONS.items()}
    found: dict[str, dict[str, str]] = {"pages": {}, "status_pages": {}}
    for unit in names:
        for key in MENU_UNITS[unit]:
            for slots in _slot_lists(menus_doc.get(key)):
                for slot in slots:
                    action = slot.get("action") if isinstance(slot, dict) else None
                    if not isinstance(action, dict) or action.get("type") not in actions:
                        continue
                    page_id = action.get(_MENU_PAGE_KEY)
                    if (page_key := _key(page_id)) is None:
                        continue
                    found[actions[action["type"]]].setdefault(page_key, page_id)
    return list(found["pages"].values()), list(found["status_pages"].values())


# ── renaming references ──────────────────────────────────────────────────


def _renames(mapping: Mapping[str, str]) -> dict[str, str]:
    return {k: new for old, new in mapping.items() if (k := _key(old)) is not None}


def rename_refs(
    kind: str,
    document: Any,
    pages: Mapping[str, str] | None = None,
    status_pages: Mapping[str, str] | None = None,
) -> Any:
    """``document`` (of ``kind``) with every reference to a renamed page or
    status page pointing at its new id (``{old: new}``, old ids compared
    ignoring case). A copy, even when nothing changes.

    * pages: each page's own id, the tiles ``page.<id>``,
      ``show_page.<id>`` and ``status_page.<id>`` (only the id part), and
      each tap layer of a designer tile's ``design`` (``openPageId``).
    * status_pages: each status page's own id.
    * menus: the ``pageId`` of Go to page and Status page slots.
    * rooms and behavior: the room fallback page and the room mappings.
    Any other kind comes back as a copy.
    """
    page_map = _renames(pages or {})
    status_map = _renames(status_pages or {})
    doc = copy.deepcopy(document)
    if not isinstance(doc, dict) or not (page_map or status_map):
        return doc
    if kind == "pages":
        for page in _items(doc, "pages"):
            page["id"] = page_map.get(_key(page["id"]), page["id"])
            tiles = page.get("items")
            for tile in tiles if isinstance(tiles, list) else []:
                if isinstance(tile, dict):
                    _rename_tile(tile, page_map, status_map)
    elif kind == "status_pages":
        for page in _items(doc, "statusPages"):
            page["id"] = status_map.get(_key(page["id"]), page["id"])
    elif kind == "menus":
        for keys in MENU_UNITS.values():
            for key in keys:
                for slots in _slot_lists(doc.get(key)):
                    for slot in slots:
                        _rename_slot(slot, page_map, status_map)
    elif kind in ("rooms", "behavior"):
        fallback = doc.get(_ROOM_PAGE_KEY)
        if isinstance(fallback, str) and _key(fallback.strip()) in page_map:
            doc[_ROOM_PAGE_KEY] = page_map[_key(fallback.strip())]
        mappings = doc.get(_ROOM_MAPPINGS_KEY)
        if isinstance(mappings, dict):
            doc[_ROOM_MAPPINGS_KEY] = {
                room: page_map.get(_key(target), target) if isinstance(target, str) else target
                for room, target in mappings.items()
            }
    return doc


def room_words(before: Any, after: Any) -> list[str]:
    """What :func:`rename_refs` changed in a ``rooms`` or ``behavior``
    document, in plain words: "room fallback page", then "room <room>" for
    each room mapping that opens another page now."""
    if not isinstance(before, dict) or not isinstance(after, dict):
        return []
    words = ["room fallback page"] if before.get(_ROOM_PAGE_KEY) != after.get(_ROOM_PAGE_KEY) else []
    was = before.get(_ROOM_MAPPINGS_KEY)
    now = after.get(_ROOM_MAPPINGS_KEY)
    if isinstance(was, dict) and isinstance(now, dict):
        words += [f"room {room}" for room in now if was.get(room) != now[room]]
    return words


# A designer tile (app repo docs/designer_tile_plan_2026-12.md) carries its
# own complication document under this key, whose tap layers may open a page.
_DESIGNER_KIND = "designer"
_DESIGN_KEY = "design"


def _tap_payloads(document: Any) -> Iterable[dict[str, Any]]:
    """The payload of each tap layer of a complication document (a designer
    tile's ``design`` too): the top level layers, and the row layers of each
    list's row template, whose taps run per row. Groups and document pages
    are flat, so nothing else nests a layer."""
    elements = document.get("elements") if isinstance(document, dict) else None
    for element in elements if isinstance(elements, list) else []:
        payload = element.get("payload") if isinstance(element, dict) else None
        if not isinstance(payload, dict):
            continue
        if element.get("kind") == "tap":
            yield payload
        elif element.get("kind") == "list":
            rows = payload.get("template")
            for row in rows if isinstance(rows, list) else []:
                row_payload = row.get("payload") if isinstance(row, dict) else None
                if row.get("kind") == "tap" and isinstance(row_payload, dict):
                    yield row_payload


def _rename_taps(document: Any, names: Mapping[str, str]) -> bool:
    """Point each tap layer of ``document`` that opens a renamed page at the
    new id (``openPageId``; the name stays), in place. True when one moved."""
    changed = False
    for payload in _tap_payloads(document):
        if _key(payload.get("openPageId")) in names:
            payload["openPageId"] = names[_key(payload["openPageId"])]
            changed = True
    return changed


def _design_opens(tile: Mapping[str, Any], key: str) -> bool:
    """Whether a designer tile has a tap layer that opens the page ``key``."""
    return _tile_kind(tile) == _DESIGNER_KIND and any(
        _key(payload.get("openPageId")) == key for payload in _tap_payloads(tile.get(_DESIGN_KEY))
    )


def _rename_tile(tile: dict[str, Any], page_map: Mapping[str, str], status_map: Mapping[str, str]) -> None:
    if _tile_kind(tile) == _DESIGNER_KIND and page_map:
        _rename_taps(tile.get(_DESIGN_KEY), page_map)
    if page_map:
        rename_pages(tile, page_map)
    entity_id = tile.get("entityId")
    if not isinstance(entity_id, str) or "." not in entity_id:
        return
    prefix, target = entity_id.split(".", 1)
    names = page_map if prefix in _PAGE_TILE_KINDS else status_map if prefix == _STATUS_TILE_KIND else None
    if names and _key(target) in names:
        tile["entityId"] = f"{prefix}.{names[_key(target)]}"


def _rename_slot(slot: Any, page_map: Mapping[str, str], status_map: Mapping[str, str]) -> None:
    action = slot.get("action") if isinstance(slot, dict) else None
    if not isinstance(action, dict):
        return
    names = (
        page_map
        if action.get("type") == _MENU_ACTIONS["pages"]
        else status_map
        if action.get("type") == _MENU_ACTIONS["status_pages"]
        else None
    )
    target = _key(action.get(_MENU_PAGE_KEY))
    if names and target in names:
        action[_MENU_PAGE_KEY] = names[target]


def rename_complication(document: Any, pages: Mapping[str, str]) -> dict[str, Any] | None:
    """A complication document with its tap, and each tap layer, that opens
    a renamed page pointing at the new id (``openPageId``; the name stays).
    None when nothing in it opens one. Complications never open a status
    page."""
    names = _renames(pages)
    if not isinstance(document, dict) or not names:
        return None
    doc = copy.deepcopy(document)
    changed = False
    if _key(doc.get("openPageId")) in names:
        doc["openPageId"] = names[_key(doc["openPageId"])]
        changed = True
    changed = _rename_taps(doc, names) or changed
    return doc if changed else None


def clear_complication_page(document: Any, page_id: str) -> dict[str, Any] | None:
    """A complication document with its tap, and each tap layer, that opens
    the page ``page_id`` doing nothing: the page and its name go, and an "open
    a page" action becomes none, as the panel clears them
    (``clearPageFromComplication``). None when nothing in it opens the page."""
    key = _key(page_id)
    if not isinstance(document, dict) or key is None:
        return None
    doc = copy.deepcopy(document)
    changed = False
    for holder, action in ((doc, "tapAction"), *((tap, "action") for tap in _tap_payloads(doc))):
        if _key(holder.get("openPageId")) != key:
            continue
        del holder["openPageId"]
        holder.pop("openPageName", None)
        held = holder.get(action)
        if isinstance(held, dict) and held.get("type") == "openPage":
            holder[action] = {"type": "none"}
        changed = True
    return doc if changed else None


# ── folding one owner's documents into the library ───────────────────────


class _Links:
    """What a migration remembers between owners: the old link tokens each
    item (by its stored id) was met under, and the new ids given to each
    taken id."""

    def __init__(self) -> None:
        self.tokens: dict[tuple[str, str], set[str]] = {}
        self.menus: dict[tuple[str, str], str] = {}
        self.forks: dict[tuple[str, str], list[str]] = {}


class _Merged(NamedTuple):
    renamed: dict[str, dict[str, str]]
    docs: dict[str, Any]
    new_menus: list[str]


def _merge_owner(
    lib: dict[str, Any],
    owner: str,
    docs: Mapping[str, Any],
    own: Mapping[str, Container[str]],
    *,
    links: _Links | None = None,
    owner_name: str | None = None,
    device_kind: str,
    may_join: Callable[[str, str], bool] | None = None,
) -> _Merged:
    """Fold one owner's documents into ``lib`` (a private copy, changed in
    place) and make them that owner's picks, for the kinds ``docs`` holds.

    A page or status page whose id the library does not hold becomes an
    item. One it holds is the same item when the copies are equal (but for
    ``isHidden`` and ``linkId``), when they share an old link token
    (``links``), or when ``own`` holds its compared id: then this copy's
    content is the item's. Any other copy is another page under a taken id,
    so it gets a new id (or a migration's earlier new id for an equal or
    linked copy of the same page), and every reference to it in ``docs`` is
    rewritten. That can make another page differ, so the walk repeats until
    nothing more is renamed.

    ``may_join`` (kind, stored id), when given, is whether this save may
    make the owner pick an item it holds a copy of. An equal copy it says
    no to is another page too: a pick gives the right to read and change the
    item, and a starter status page's id and content are known to anyone.

    A page is met only among the pages of the family of ``device_kind``, the
    owner's kind: an id only a page of the other family has is free, and the
    two never touch each other. Each page is taken as its kind holds it first
    (:func:`_page_for_kind`). In an iPad's record that is a kind for each page
    (:func:`_kind_in_record`). A page of a kind the owner may not hold, an
    iPad's under an iPhone's id, is never this owner's: its copy is another
    page, and gets a new id.

    Menus, per unit: the picked menu takes the sections when ``own`` holds
    the unit, or stays picked when its sections are equal. Otherwise a
    migration (``links``) picks a menu with the same old link token or the
    same sections, and anything else makes a new menu.
    """
    docs = {k: copy.deepcopy(v) for k, v in docs.items() if isinstance(v, dict)}
    mine = _held_kinds(lib, owner, device_kind, asked=may_join is not None)
    if isinstance(docs.get("pages"), dict) and isinstance(docs["pages"].get("pages"), list):
        index = _page_index(lib, device_kind)
        docs["pages"]["pages"] = [
            _page_for_kind(
                page, _kind_in_record(lib, index, page, device_kind, mine), strict=links is None
            )
            if isinstance(page, dict) and not _is_system_page(page)
            else page
            for page in docs["pages"]["pages"]
        ]
    as_given = docs.get("menus")
    renamed: dict[str, dict[str, str]] = {"pages": {}, "status_pages": {}}
    origin: dict[tuple[str, str], str] = {}
    moved: set[tuple[str, str]] = set()
    while True:
        fresh: dict[str, dict[str, str]] = {"pages": {}, "status_pages": {}}
        for kind in ("status_pages", "pages"):
            if kind not in docs:
                continue
            index = _document_index(lib, kind, device_kind)
            for page in _items(docs[kind], LIST_KEYS[kind]):
                if kind == "pages" and _is_system_page(page):
                    continue
                key = _key(page["id"])
                held = index.get(key)
                if held is None:
                    continue
                if kind != "pages" or device_kind_of_item(lib, held) in mine:
                    if key in own.get(kind, ()):
                        continue
                    if (may_join is None or may_join(kind, held)) and _joins(
                        lib, kind, page, held, links
                    ):
                        continue
                first = origin.get((kind, key), key)
                fork = None if (kind, key) in moved else _fork_for(lib, kind, page, first, links, index)
                fresh[kind][page["id"]] = fork or new_item_id()
        if not any(fresh.values()):
            break
        docs = {
            k: rename_refs(k, d, fresh["pages"], fresh["status_pages"]) for k, d in docs.items()
        }
        for kind, names in fresh.items():
            for old, new in names.items():
                first = origin.pop((kind, _key(old)), _key(old))
                origin[(kind, _key(new))] = first
                moved.add((kind, _key(new)))
                was = next((o for o, n in renamed[kind].items() if _key(n) == _key(old)), old)
                renamed[kind][was] = new
    picks = lib["picks"].setdefault(owner, {})
    for kind in ("status_pages", "pages"):
        if kind in docs:
            picks[kind] = _commit_pages(
                lib, kind, docs[kind], own.get(kind, ()), links, origin, device_kind
            )
    new_menus: list[str] = []
    if "menus" in docs:
        # A unit whose slots the renames rewrote is no longer the menu its
        # old link token names: it opens this owner's own copy of a page.
        rewritten = {
            unit
            for unit, keys in MENU_UNITS.items()
            if any(as_given.get(k) != docs["menus"].get(k) for k in keys)
        }
        picks["menus"] = _commit_menus(
            lib,
            picks.get("menus", {}),
            docs["menus"],
            own.get("menus", ()),
            links,
            owner_name,
            new_menus,
            rewritten,
        )
    return _Merged({k: v for k, v in renamed.items() if v}, docs, new_menus)


def _held_kinds(
    lib: Mapping[str, Any], owner: str, device_kind: str, *, asked: bool
) -> frozenset[str]:
    """The kinds of page a save of an owner may hold: those of its device, and
    any it picks already. An iPad whose secret was lost and that did not say
    yet that it is one keeps the pages it has. So does a record found on disk,
    with nobody who ``asked``: a page in it that says it is an iPad's is one."""
    picked = {
        device_kind_of_item(lib, pick["id"])
        for pick in lib["picks"].get(owner, {}).get("pages", [])
        if "page" not in pick and pick["id"] in lib["page_info"]
    }
    more = picked if asked else {*picked, IPAD_KIND}
    family = page_family(device_kind)
    return kinds_held(device_kind) | {kind for kind in more if page_family(kind) == family}


def _kind_in_record(
    lib: Mapping[str, Any],
    index: Mapping[str, str],
    page: Mapping[str, Any],
    device_kind: str,
    mine: Container[str],
) -> str:
    """The kind of one page of a device's own record. It is the kind of the
    page the library holds under its id (``index``), so an app that knows
    nothing of ``columns`` turns no page into another kind. A new page says it
    itself, and is an iPhone's in the record of an iPad when it does not."""
    held = index.get(_key(page.get("id")))
    if held is not None and (kind := device_kind_of_item(lib, held)) in mine:
        return kind
    return IPAD_KIND if IPAD_KIND in mine and is_pad_page(page) else page_family(device_kind)


def _joins(
    lib: Mapping[str, Any],
    kind: str,
    page: Mapping[str, Any],
    held: str,
    links: _Links | None,
) -> bool:
    """Whether ``page`` (as its own kind of device holds it) is the library
    item ``held``: an equal copy, or one that carried a link token the item
    was met under. A device's copy of a page is the page as it is given one,
    with the looks of its ``styles`` in its tiles."""
    item = lib[kind][held]
    if kind == "pages" and STYLES_KEY not in page:
        item = resolve_page(item)
    if _same_content(page, item):
        return True
    token = page.get(LINK_KEY)
    return (
        links is not None
        and isinstance(token, str)
        and token in links.tokens.get((kind, held), set())
    )


def _fork_for(
    lib: Mapping[str, Any],
    kind: str,
    page: Mapping[str, Any],
    first: str,
    links: _Links | None,
    index: Mapping[str, str],
) -> str | None:
    """A new id a migration already gave another copy of the page first met
    as ``first`` that this copy joins, so equal or linked copies on later
    devices stay one item. ``index`` is the items the device can mean
    (:func:`_document_index`)."""
    if links is None:
        return None
    for fork in links.forks.get((kind, first), []):
        held = index.get(_key(fork))
        if held is not None and _joins(lib, kind, page, held, links):
            return fork
    return None


def _commit_pages(
    lib: dict[str, Any],
    kind: str,
    document: Mapping[str, Any],
    own: Container[str],
    links: _Links | None,
    origin: Mapping[tuple[str, str], str],
    device_kind: str,
) -> list[dict[str, Any]]:
    """The owner's picks of a list kind from its document, adding or
    updating the items they name. A new page takes a key of its own when the
    other family has its id already (:func:`_new_page_key`), and is of the kind
    :func:`_kind_in_record` made it. A page the library holds keeps its
    ``styles`` and each tile's ``own``, which the document cannot have
    (:func:`page_styles.keep_styles`)."""
    index = _document_index(lib, kind, device_kind)
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for page in _items(document, LIST_KEYS[kind]):
        key = _key(page["id"])
        if key in seen:
            continue
        seen.add(key)
        if kind == "pages" and _is_system_page(page):
            out.append({"id": page["id"], "page": copy.deepcopy(page)})
            continue
        stored = index.get(key)
        if stored is None:
            if kind == "pages":
                page_kind = IPAD_KIND if is_pad_page(page) else page_family(device_kind)
                stored = _new_page_key(lib, page_kind, page["id"])
                _put_page(lib, stored, _content(page), page_kind)
            else:
                stored = page["id"]
                lib[kind][stored] = _content(page)
            index[key] = stored
            first = origin.get((kind, key))
            if links is not None and first is not None and first != key:
                links.forks.setdefault((kind, first), []).append(page["id"])
        elif key in own:
            spelled = lib[kind][stored]["id"]
            content = {k: (spelled if k == "id" else v) for k, v in _content(page).items()}
            if kind == "pages":
                content = keep_styles(lib[kind][stored], content)
            lib[kind][stored] = content
        token = page.get(LINK_KEY)
        if links is not None and isinstance(token, str) and token:
            links.tokens.setdefault((kind, stored), set()).add(token)
        pick: dict[str, Any] = {"id": stored}
        if HIDDEN_KEY in page:
            pick[HIDDEN_KEY] = copy.deepcopy(page[HIDDEN_KEY])
        out.append(pick)
    return out


def _commit_menus(
    lib: dict[str, Any],
    current: Mapping[str, str],
    document: Mapping[str, Any],
    own: Container[str],
    links: _Links | None,
    owner_name: str | None,
    new_menus: list[str],
    rewritten: Container[str] = (),
) -> dict[str, str]:
    """The owner's menu picks from its menus document, updating, joining or
    making the menus they name. The old link token of a unit in
    ``rewritten`` (its slots were pointed at renamed pages) is not
    followed: it joins a menu only by equal sections."""
    out: dict[str, str] = {}
    tokens = document.get(LINK_IDS_KEY) if isinstance(document.get(LINK_IDS_KEY), dict) else {}
    for unit, keys in MENU_UNITS.items():
        sections = {k: copy.deepcopy(document[k]) for k in keys if isinstance(document.get(k), dict)}
        picked = current.get(unit) if current.get(unit) in lib["menus"] else None
        if not sections:
            if picked is not None:
                out[unit] = picked
            continue
        token = tokens.get(unit) if isinstance(tokens.get(unit), str) and tokens.get(unit) else None
        if unit in rewritten:
            token = None
        if picked is not None and unit in own:
            lib["menus"][picked]["sections"] = sections
            out[unit] = picked
        elif picked is not None and lib["menus"][picked]["sections"] == sections:
            out[unit] = picked
        else:
            match = _menu_match(lib, unit, sections, token, links)
            if match is None:
                match = new_item_id()
                lib["menus"][match] = {
                    "name": new_menu_name(lib, unit, owner_name),
                    "kind": unit,
                    "sections": sections,
                }
                new_menus.append(match)
            out[unit] = match
        if links is not None and token is not None:
            links.menus.setdefault((unit, token), out[unit])
    return out


def _menu_match(
    lib: Mapping[str, Any],
    unit: str,
    sections: Mapping[str, Any],
    token: str | None,
    links: _Links | None,
) -> str | None:
    """In a migration, the menu of ``unit`` this one is: the one first met
    under the same old link token, else one with the same sections."""
    if links is None:
        return None
    if token is not None and links.menus.get((unit, token)) in lib["menus"]:
        return links.menus[(unit, token)]
    return next(
        (
            menu_id
            for menu_id, menu in lib["menus"].items()
            if menu["kind"] == unit and menu["sections"] == sections
        ),
        None,
    )


def new_menu_name(lib: Mapping[str, Any], unit: str, owner_name: str | None) -> str:
    """A name for a new menu of ``unit``: the plain name when it is the only
    one, else "<device>'s menu", else the plain name with a number."""
    taken = {menu["name"] for menu in lib["menus"].values() if menu["kind"] == unit}
    if not taken:
        return MENU_NAMES[unit]
    if owner_name and f"{owner_name}'s menu" not in taken:
        return f"{owner_name}'s menu"
    n = 2
    while f"{MENU_NAMES[unit]} {n}" in taken:
        n += 1
    return f"{MENU_NAMES[unit]} {n}"


# ── from version 2: one page for both kinds becomes one for each ─────────


def _arranged_apart(page: Mapping[str, Any]) -> bool:
    """Whether a page's ``screens`` say more than its tiles do: they are
    not what the page reads as without them (:func:`_fallback_screens`)."""
    held = page.get(SCREENS_KEY)
    return isinstance(held, Mapping) and page_screens(page) != _fallback_screens(page)


def split_pages(library: Mapping[str, Any], kind_of: Callable[[str], str | None]) -> Split:
    """A version 1 or 2 library (:func:`validate_library`) as version 3,
    each page for one kind of device. ``kind_of`` names an owner's kind; one
    it does not know is a watch, so the caller must not split while its
    secret store knows none of the owners.

    By the owners that pick a page:

    * only watches, or only iPhones: a page of that kind, under its key;
    * both: two pages with the same page id. The watch's keeps the key, the
      iPhone's gets :func:`_half_key`, and the iPhones' picks name that one;
    * nobody: two pages when it was arranged apart, so no layout is lost,
      else one, for the iPhone when it is a map page, has a tile only an
      iPhone draws or the home has only iPhones, else for the watch.

    A page's content becomes :func:`stamp_page` of it for its kind, which is
    what a device of that kind was sent, so every record stays exactly the
    same (:func:`split_differences` proves it) and no reference changes: a
    page id opens the reader's own half. A page that says it is an iPad's (an
    older build was put back for a while) is one again on the iPhone's side. Menus, status pages, renames, hashes
    and record revisions stay as they are. Each page whose content changed
    moves its item revision on, so an editor open since before reads it
    again. The same library always splits the same way, and one already at
    version 3 comes back as it is."""
    if library["version"] >= LIBRARY_VERSION:
        return Split(copy.deepcopy(dict(library)), [], [], [])
    lib = copy.deepcopy(dict(library))
    kinds = {owner: drawn_as(_kind_or_watch(kind_of(owner))) for owner in lib["picks"]}
    only_phones = bool(kinds) and set(kinds.values()) == {IPHONE_KIND}
    lib.update(version=LIBRARY_VERSION, pages={}, page_info={})
    result = Split(lib, [], [], [])
    keys = set(_index(library["pages"]))
    item_of: dict[tuple[str, str], str] = {}
    for item_id, owners in pickers(library, "pages").items():
        page = library["pages"][item_id]
        found = {kinds[owner] for owner in owners}
        apart = _arranged_apart(page)
        if not owners:
            result.unpicked.append(page["id"])
            found = set(SCREEN_KINDS) if apart else {IPHONE_KIND if only_phones else drawn_as(_lone_kind(page))}
        elif len(found) == 1 and apart:
            result.dropped_layouts.append(page["id"])
        if len(found) == 2:
            result.halved.append(page["id"])
        for n, device_kind in enumerate(kind for kind in SCREEN_KINDS if kind in found):
            key = item_id
            if n:
                key = _half_key(device_kind, page["id"])
                key = key if key not in keys else new_item_id()
            pad = device_kind == IPHONE_KIND and is_pad_page(page)
            _put_page(lib, key, stamp_page(page, device_kind), IPAD_KIND if pad else device_kind)
            item_of[(device_kind, item_id)] = key
    for owner, held in lib["picks"].items():
        for pick in held.get("pages", []):
            if "page" not in pick:
                pick["id"] = item_of[(kinds[owner], pick["id"])]
    return result._replace(library=stamp_item_revisions(library, lib))


def split_differences(
    before: Mapping[str, Any], after: Mapping[str, Any], kind_of: Callable[[str], str | None]
) -> list[tuple[str, str]]:
    """Each (owner, page id) whose page a device would read differently from
    ``after`` than from ``before``, the version 2 library it was split from
    (page id ``""`` when it is the list of pages itself). Empty unless the
    split is wrong: the store's check of its own work."""
    out: list[tuple[str, str]] = []
    for owner in sorted(set(before["picks"]) | set(after["picks"])):
        device_kind = _kind_or_watch(kind_of(owner))
        was = materialise(before, owner, "pages")
        now = materialise(after, owner, "pages")
        if was is None or now is None:
            out += [(owner, "")] if was is not now else []
            continue
        old = [
            page if _is_system_page(page) else stamp_page(page, device_kind) for page in was["pages"]
        ]
        if [page["id"] for page in old] != [page["id"] for page in now["pages"]]:
            out.append((owner, ""))
            continue
        out += [(owner, a["id"]) for a, b in zip(old, now["pages"], strict=True) if a != b]
    return out


def kind_shown(
    document: Any, owner_id: str, older: Mapping[str, Any] | None = None
) -> str | None:
    """The kind of device a ``pages`` document was made for, as far as the
    document says, or None. For an owner nobody knows any more: taken for a
    watch, an iPhone would lose its layout.

    A page of an iPad's columns says iPad, a map page or a tile only an iPhone
    draws says iPhone. Else, with
    ``older``, the version 2 library the document was built from, the first
    page that is not the same on both kinds and is here as one of them has it
    says which."""
    pages = _items(document, LIST_KEYS["pages"])
    said = {_lone_kind(page) for page in pages if not _is_system_page(page)}
    for kind in (IPAD_KIND, IPHONE_KIND):
        if kind in said:
            return kind
    here = {_key(page["id"]): _content(page) for page in pages}
    for pick in (older or {}).get("picks", {}).get(owner_id, {}).get("pages", []):
        page = older["pages"].get(pick["id"]) if "page" not in pick else None
        held = here.get(_key(pick["id"]))
        if page is None or held is None:
            continue
        shown = [kind for kind in SCREEN_KINDS if _same_content(stamp_page(page, kind), held)]
        if len(shown) == 1:
            return shown[0]
    return None


def to_own_kind(
    library: Mapping[str, Any], owner_id: str, device_kind: str, kind_of: Callable[[str], str]
) -> dict[str, Any]:
    """``library`` with an owner that picks pages of the other family off them:
    a split that did not know what it is took it for the other kind. A page
    only devices of ``device_kind`` pick becomes that kind's. Any other pick
    goes, and the caller folds the owner's record in again as a first one,
    which makes the page anew from what the device has."""
    lib = copy.deepcopy(dict(library))
    who = pickers(lib, "pages")
    kept = []
    for pick in lib["picks"][owner_id].get("pages", []):
        family = page_family(device_kind)
        if "page" not in pick and page_family(device_kind_of_item(lib, pick["id"])) != family:
            page_id = page_id_of_item(lib, pick["id"])
            if find_page(lib, device_kind, page_id) is not None or any(
                page_family(kind_of(owner)) != family for owner in who[pick["id"]]
            ):
                continue
            _put_page(lib, pick["id"], lib["pages"][pick["id"]], family)
        kept.append(pick)
    lib["picks"][owner_id]["pages"] = kept
    return stamp_item_revisions(library, lib)


def part_menus(
    library: Mapping[str, Any],
    documents: Mapping[str, Mapping[str, Any]],
    names: Mapping[str, str],
) -> dict[str, Any]:
    """``library``, an earlier one than the devices' records are from, with
    each device on a menu that holds what its ``menus`` document says
    (``documents``, by owner). Done before the records are folded in: a
    record does not say which menu it is, so the menu one device was given of
    its own since would land in the one it shared before, on every device
    that has that one.

    A device whose menu holds what it has stays on it. The others go to a menu
    that held just that already, else change their own when nobody stays on
    it (devices that still have the same keep sharing it), else join the ones
    that changed alike, else get a menu of their own, named with ``names``."""
    lib = copy.deepcopy(dict(library))
    for unit, keys in MENU_UNITS.items():
        before = {
            menu_id: copy.deepcopy(menu["sections"])
            for menu_id, menu in lib["menus"].items()
            if menu["kind"] == unit
        }
        left: list[tuple[str, str | None, dict[str, Any]]] = []
        # The menus somebody has as they were, so nobody may change them.
        settled: set[str | None] = set()
        for owner in sorted({*lib["picks"], *documents}):
            picked = lib["picks"].get(owner, {}).get("menus", {}).get(unit)
            document = documents.get(owner, {})
            sections = {k: document[k] for k in keys if isinstance(document.get(k), dict)}
            if not sections or (picked is not None and before[picked] == sections):
                settled.add(picked)
                continue
            menu_id = next((m for m, held in before.items() if held == sections), None)
            if menu_id is None:
                left.append((owner, picked, sections))
                continue
            settled.add(menu_id)
            lib["picks"].setdefault(owner, {}).setdefault("menus", {})[unit] = menu_id
        for owner, picked, sections in sorted(left, key=lambda entry: (entry[1] is None, entry[0])):
            menu_id = None
            if picked is not None:
                if picked not in settled:
                    lib["menus"][picked]["sections"] = copy.deepcopy(sections)
                if lib["menus"][picked]["sections"] == sections:
                    menu_id = picked
            if menu_id is None:
                menu_id = _menu_match(lib, unit, sections, None, _Links())
            if menu_id is None:
                menu_id = new_item_id()
                lib["menus"][menu_id] = {
                    "name": new_menu_name(lib, unit, names.get(owner)),
                    "kind": unit,
                    "sections": copy.deepcopy(sections),
                }
            settled.add(menu_id)
            lib["picks"].setdefault(owner, {}).setdefault("menus", {})[unit] = menu_id
    return stamp_item_revisions(library, lib)


def raise_item_revisions(library: Mapping[str, Any], by: int) -> dict[str, Any]:
    """``library`` with every item's revision ``by`` higher: more than an
    editor can hold of a later copy of the library that was lost, so none
    takes the page it has for the newest."""
    lib = copy.deepcopy(dict(library))
    for held in lib["item_revisions"].values():
        for item_id in held:
            held[item_id] += by
    return lib


def follow_older_menus(
    library: Mapping[str, Any], older: Mapping[str, Any], unchanged: Container[str] = frozenset()
) -> dict[str, Any]:
    """``library`` with every device on the menus an older build left it on
    (``older`` is its version 2 file, read again after a time back on that
    build). Done before the records are folded in: a record says what a menu
    holds and not which one it is, so the menu a device got of its own there
    would land in the one it shares here, on every device that has that one.
    A menu it is put on holds what the older build's does, which is what its
    devices were sent last.

    A device in ``unchanged`` (nobody changed its menus there) keeps the menu
    it has here, unless the older build made the one it left it on. That build
    never heard of a menu made here, so it puts such a device back on the one
    it shared before."""
    lib = copy.deepcopy(dict(library))
    index = _index(lib["menus"])
    held_here = set(index)
    for owner, held in older["picks"].items():
        now = lib["picks"].get(owner, {}).get("menus", {})
        there = held.get("menus", {})
        if all(_key(now.get(unit)) == _key(there.get(unit)) for unit in MENU_UNITS):
            continue
        picks: dict[str, str] = dict(now) if owner in unchanged else {}
        for unit, menu_id in there.items():
            if unit in picks and _key(menu_id) in held_here:
                continue
            stored = picks[unit] = index.setdefault(_key(menu_id), menu_id)
            if _key(now.get(unit)) == _key(stored):
                continue
            menu = copy.deepcopy(older["menus"][menu_id])
            lib["menus"][stored] = {**menu, "name": lib["menus"].get(stored, menu)["name"]}
        lib["picks"].setdefault(owner, {})["menus"] = picks
    return stamp_item_revisions(library, lib)


def adopt_unpicked(
    library: Mapping[str, Any], older: Mapping[str, Any], kind_of: Callable[[str], str | None]
) -> dict[str, Any]:
    """``library`` with what an older build made since and put on no device:
    each page, status page and menu of ``older`` (its version 2 file, read
    again after a time back on that build) that nobody picks there and whose
    id ``library`` does not hold, pages split as :func:`split_pages` splits
    them. What a device does pick is in its record, which the store folds in
    itself. An item deleted here while the older build's file still had it
    comes back, on no device: the two cannot be told apart."""
    split = split_pages(older, kind_of).library
    lib = copy.deepcopy(dict(library))
    held = {_key(page["id"]) for page in lib["pages"].values()}
    for item_id, owners in pickers(split, "pages").items():
        page = split["pages"][item_id]
        if owners or _key(page["id"]) in held:
            continue
        device_kind = device_kind_of_item(split, item_id)
        key = _new_page_key(lib, device_kind, page["id"])
        _put_page(lib, key, copy.deepcopy(page), device_kind)
    for kind in ("status_pages", "menus"):
        index = _index(lib[kind])
        for item_id, owners in pickers(split, kind).items():
            if not owners and _key(item_id) not in index:
                lib[kind][item_id] = copy.deepcopy(split[kind][item_id])
    return stamp_item_revisions(library, lib)


# ── migration ────────────────────────────────────────────────────────────


def _kind_or_watch(device_kind: str | None) -> str:
    """An owner's kind of device as its caller knows it: one it does not know
    is a watch."""
    return device_kind if device_kind in PAGE_KINDS else WATCH_KIND


def migrate(
    records: Mapping[str, Mapping[str, Any]],
    owner_order: Sequence[str],
    names: Mapping[str, str],
    kinds: Mapping[str, str] | None = None,
) -> MigrationResult:
    """Build the library from every owner's ``pages``, ``status_pages`` and
    ``menus`` documents (``records``: owner id to kind to document; ``rooms``
    and ``behavior`` are read for the page ids they name). Owners are taken
    in ``owner_order``, then any others sorted.

    * Pages and status pages, by id across owners: linked copies (the same
      ``linkId`` on the same id) and equal copies (but for ``linkId`` and
      ``isHidden``) are one item, with the first owner's content. Under a
      taken id with other content, a later owner's page gets a new id, and
      that owner's tiles, menu slots and room links to it are rewritten
      (``renamed`` tells the caller, for its complications). An equal or
      linked copy of that same page on a later owner joins the same new id.
      A starter status page follows the same rule.
    * Menus, per owner and unit: units with the same ``linkIds`` token, or
      the same sections, are one menu. A menu is named "Anywhere menu" or
      "Entity quick menu" when it is the only one of its kind, else after
      the first owner that uses it ("Jesse's Apple Watch's menu").
    * Picks come from each record's order and ``isHidden``; a system page
      stays the owner's own.

    ``kinds`` names each owner's kind of device (a watch when it names none).
    Pages are met among the owners of one kind only: a watch's page and an
    iPhone's page under one id, equal or not, are two pages, and neither
    changes.
    """
    lib = empty_library()
    kinds = kinds or {}
    links = _Links()
    order = list(dict.fromkeys(o for o in owner_order if o in records))
    order += sorted(o for o in records if o not in set(order))
    first_owner: dict[str, str] = {}
    renamed: dict[str, dict[str, dict[str, str]]] = {}
    rewritten: dict[str, dict[str, dict[str, Any]]] = {}
    for owner in order:
        held = records[owner]
        docs = {
            kind: held[kind]
            for kind in (*LIBRARY_KINDS, "rooms", "behavior")
            if isinstance(held.get(kind), dict)
        }
        if not any(kind in docs for kind in LIBRARY_KINDS):
            continue
        merged = _merge_owner(
            lib, owner, docs, {}, links=links, device_kind=_kind_or_watch(kinds.get(owner))
        )
        for menu_id in merged.new_menus:
            first_owner[menu_id] = owner
        if merged.renamed:
            renamed[owner] = {
                "pages": merged.renamed.get("pages", {}),
                "status_pages": merged.renamed.get("status_pages", {}),
            }
        for kind in ("rooms", "behavior"):
            if kind in docs and merged.docs[kind] != docs[kind]:
                rewritten.setdefault(owner, {})[kind] = merged.docs[kind]
    for unit in MENU_UNITS:
        of_unit = [m for m, menu in lib["menus"].items() if menu["kind"] == unit]
        for n, menu_id in enumerate(of_unit, start=1):
            name = names.get(first_owner.get(menu_id, ""))
            lib["menus"][menu_id]["name"] = (
                MENU_NAMES[unit]
                if len(of_unit) == 1
                else f"{name}'s menu"
                if isinstance(name, str) and name
                else f"{MENU_NAMES[unit]} {n}"
            )
    changed: dict[str, list[str]] = {}
    for owner in order:
        for kind in (*LIBRARY_KINDS, "rooms", "behavior"):
            record = records[owner].get(kind)
            if not isinstance(record, dict):
                continue
            if kind in LIBRARY_KINDS:
                differs = materialise(lib, owner, kind, record) != record
            else:
                differs = kind in rewritten.get(owner, {})
            if differs:
                changed.setdefault(owner, []).append(kind)
    lib = stamp_item_revisions(empty_library(), lib)
    return MigrationResult(lib, changed, renamed, rewritten)


# ── map-back: a saved document into the library ──────────────────────────


def map_back(
    library: Mapping[str, Any],
    owner_id: str,
    kind: str,
    document: Mapping[str, Any],
    *,
    device_kind: str,
    fork_conflicts: bool = False,
    owner_name: str | None = None,
    may_take: Callable[[list[str]], bool] | None = None,
) -> MapBack:
    """Turn one owner's saved ``kind`` document into library and picks
    writes.

    * Pages and status pages: each page in the document updates the item of
      its id, less ``isHidden`` and ``linkId``; an id the library does not
      hold makes a new item. The document's order and ``isHidden`` are the
      owner's picks, so an id missing from it is no longer picked, but its
      item stays.
    * Menus: ``quickAction`` and ``pageSwitcher`` update the owner's picked
      Anywhere menu, ``entityRadial`` its picked Entity quick menu. A unit
      it picks nothing for yet makes a new menu, named with ``owner_name``
      when another menu of the kind exists, and picks it. ``linkIds`` in the
      document means nothing here: never a pick, a fork or an unlink, so a
      save carrying a stale one (or a restore of a revision that held one)
      maps onto the menus the owner uses now, like any other save.

    ``fork_conflicts`` is for an owner's first record of the kind (the
    iPhone's one-time upload of a watch's setup): a page or status page
    under an id the owner does not pick yet, whose content differs from the
    library's item, is another page, not an edit. It gets a new id, and the
    owner's other records are folded back in with that id rewritten
    (``renamed``); any of its items that the rewrite changes and that
    another owner also picks become the owner's own copies.

    ``device_kind`` is the owner's kind of device (``ipad`` for an iPad, whose
    pages each keep their own kind). A page id means its family's
    page: one only the other family has is a new page here, and no save
    of a watch reaches an iPhone's page, or the other way round. A page still
    sent with ``screens`` (by a panel tab older than the split) is taken as
    this kind's screen has it. An owner whose picks are of the other kind is
    refused ``wrong_kind``: a secret store that lost its entry must not write
    an iPhone's layout over a watch's page.

    ``may_take`` is who is saving, for a save someone asked for: given the
    owners that pick an item, whether that person may put it on this owner.
    With it, a page or status page edits its item only when this owner picks
    it or ``may_take`` says yes. Any other page under a held id, an equal
    copy too, is another page and gets a new id, in any save. None is a save
    with nobody behind it (a record found changed on disk), which edits as
    its id says. A menu never needs it: a save only ever edits the menus the
    owner picks.
    """
    _check_kind(kind)
    _check_device_kind(device_kind)
    if not isinstance(document, Mapping):
        raise LibraryError("invalid", "document must be an object")
    picked = picked_kind(library, owner_id)
    if picked is not None and page_family(picked) != page_family(device_kind):
        raise LibraryError(
            "wrong_kind", f"the pages of {owner_id} are not {_KIND_WORDS[device_kind]} pages"
        )
    lib = copy.deepcopy(dict(library))
    allowed = None if may_take is None else _item_judge(library, owner_id, may_take)
    if not fork_conflicts:
        own: Container[str] = (
            _ALL
            if allowed is None
            else _taken_ids(library, kind, document, allowed, device_kind)
        )
        merged = _merge_owner(
            lib,
            owner_id,
            {kind: document},
            {kind: own},
            owner_name=owner_name,
            device_kind=device_kind,
            may_join=allowed,
        )
    if fork_conflicts or merged.renamed:
        # A page that got a new id is opened from the owner's other records
        # too, so those are folded back with it, as a first record's are.
        lib = copy.deepcopy(dict(library))
        owned = _own_items(library, owner_id, kind)
        if not fork_conflicts:
            owned[kind] = own
        merged = _merge_owner(
            lib,
            owner_id,
            _owner_docs(library, owner_id, kind, document),
            owned,
            owner_name=owner_name,
            device_kind=device_kind,
            may_join=allowed,
        )
    lib = stamp_item_revisions(library, lib)
    return MapBack(
        lib, changed_owners(library, lib, (owner_id, kind, document)), merged.renamed
    )


def _item_judge(
    library: Mapping[str, Any], owner: str, may_take: Callable[[list[str]], bool]
) -> Callable[[str, str], bool]:
    """Whether a save of ``owner`` may touch one page or status page
    (kind, stored id): the owner picks it, or ``may_take`` says yes for the
    owners that do."""
    held = library["picks"].get(owner, {})
    picked = {
        kind: {_key(pick["id"]) for pick in held.get(kind, []) if "page" not in pick}
        for kind in LIST_KEYS
    }
    who = {kind: pickers(library, kind) for kind in LIST_KEYS}

    def allowed(kind: str, stored: str) -> bool:
        return _key(stored) in picked[kind] or may_take(who[kind].get(stored, []))

    return allowed


def _taken_ids(
    library: Mapping[str, Any],
    kind: str,
    document: Mapping[str, Any],
    allowed: Callable[[str, str], bool],
    device_kind: str,
) -> Container[str]:
    """What a normal save of ``kind`` edits: the document's pages whose items
    this save may touch, by compared id, or every unit for menus (a save
    only edits the menus the owner picks)."""
    if kind == "menus":
        return set(MENU_UNITS)
    index = _document_index(library, kind, device_kind)
    return {
        key
        for page in _items(document, LIST_KEYS[kind])
        if (stored := index.get(key := _key(page["id"]))) is not None and allowed(kind, stored)
    }


def _owner_docs(
    library: Mapping[str, Any],
    owner: str,
    kind: str,
    document: Mapping[str, Any],
) -> dict[str, Any]:
    """The owner's documents of every library kind it has picks of, with the
    saved one in place of its own kind."""
    docs: dict[str, Any] = {}
    for other in LIBRARY_KINDS:
        held = document if other == kind else materialise(library, owner, other)
        if held is not None:
            docs[other] = held
    return docs


def _own_items(library: Mapping[str, Any], owner: str, kind: str) -> dict[str, Container[str]]:
    """What a fork-mode save of ``kind`` updates in place, by the compared id
    the owner's documents have for it: the saved kind's items the owner
    picks (every unit for menus), and of the other kinds the items the owner
    alone picks."""
    held = library["picks"].get(owner, {})
    own: dict[str, Container[str]] = {}
    for other in LIBRARY_KINDS:
        counts = _pick_counts(library, other)
        if other == "menus":
            units = held.get("menus", {})
            own[other] = (
                set(MENU_UNITS)
                if other == kind
                else {u for u, m in units.items() if counts.get(m, 0) == 1}
            )
            continue
        own[other] = {
            _pick_key(library, other, pick)
            for pick in held.get(other, [])
            if "page" not in pick and (other == kind or counts.get(pick["id"], 0) == 1)
        }
    return own


# ── picks ────────────────────────────────────────────────────────────────


def _change(before: Mapping[str, Any], after: dict[str, Any]) -> Change:
    after = stamp_item_revisions(before, after)
    return Change(after, changed_owners(before, after))


def _stored_id(lib: Mapping[str, Any], kind: str, item_id: Any) -> str:
    stored = _index(lib[kind]).get(_key(item_id))
    if stored is None:
        raise LibraryError("not_found", f"the library holds no {kind} item {item_id}")
    return stored


def pick_page(
    library: Mapping[str, Any],
    owner_id: str,
    kind: str,
    item_id: str,
    on: bool,
    reach: Iterable[str] = (),
    *,
    device_kind: str,
) -> Change:
    """Put a page or status page on an owner (``on``) at the end of its
    order, visible, or take it off (its item stays). ``item_id`` is a page's
    item id, ``device_kind`` the owner's kind of device: a page of a kind it
    may not hold (:func:`kinds_held`) is ``wrong_kind``
    (:func:`copy_to_kind` makes one it can have). Putting a page on also
    puts on each status page of ``reach`` the owner lacks, the status pages
    its tiles open (:func:`reach`, ``page_links.link_reach``); an id there
    the library does not hold is skipped. ``not_found`` for an item the
    library does not hold."""
    _check_kind(kind, LIST_KEYS)
    _check_device_kind(device_kind)
    lib = copy.deepcopy(dict(library))
    stored = _stored_id(lib, kind, item_id)
    if not on:
        held = lib["picks"].get(owner_id, {})
        if kind in held:
            held[kind] = [p for p in held[kind] if "page" in p or p["id"] != stored]
        return _change(library, lib)
    if kind == "pages" and device_kind_of_item(lib, stored) not in kinds_held(device_kind):
        raise LibraryError(
            "wrong_kind", f"page {stored} is not a page for the {_KIND_WORDS[device_kind]}"
        )
    held = lib["picks"].setdefault(owner_id, {})
    _add_pick(lib, held, kind, stored)
    if kind == "pages":
        index = _index(lib["status_pages"])
        for status_id in reach:
            if (found := index.get(_key(status_id))) is not None:
                _add_pick(lib, held, "status_pages", found)
    return _change(library, lib)


def arrange_pages(
    library: Mapping[str, Any],
    owner_id: str,
    order: Iterable[str] = (),
    hide: Iterable[str] = (),
    show: Iterable[str] = (),
) -> Change:
    """One device's pages in another order, some hidden or shown. The ids are
    the page ids its record has (compared ignoring case). The pages in
    ``order`` take the places those pages have now, in that order, and every
    other one keeps its place, its system pages too. An id the device has no
    page for is passed over: the page went while somebody dragged it. No page
    itself changes."""
    lib = copy.deepcopy(dict(library))
    picks = lib["picks"].get(owner_id, {}).get("pages")
    if not picks:
        return _change(library, lib)
    held = {_pick_key(lib, "pages", pick): pick for pick in picks if "page" not in pick}
    for ids, hidden in ((hide, True), (show, False)):
        for page_id in ids:
            pick = held.get(_key(page_id))
            if pick is not None and bool(pick.get(HIDDEN_KEY)) != hidden:
                pick[HIDDEN_KEY] = hidden
    named = [key for key in dict.fromkeys(map(_key, order)) if key in held]
    places = iter(named)
    lib["picks"][owner_id]["pages"] = [
        held[next(places)]
        if "page" not in pick and _pick_key(lib, "pages", pick) in named
        else pick
        for pick in picks
    ]
    return _change(library, lib)


def _add_pick(lib: Mapping[str, Any], held: dict[str, Any], kind: str, stored: str) -> None:
    """Pick ``stored`` last in ``held``, in place, unless a pick there has
    its id already."""
    picks = held.setdefault(kind, [])
    pick = {"id": stored}
    if all(_pick_key(lib, kind, p) != _pick_key(lib, kind, pick) for p in picks):
        picks.append(pick)


def pick_menu(library: Mapping[str, Any], owner_id: str, unit: str, menu_id: str) -> Change:
    """Make ``menu_id`` the owner's menu for ``unit``. ``not_found`` for a
    menu the library does not hold, ``invalid`` for one of the other
    unit."""
    _check_unit(unit)
    menu = library["menus"].get(menu_id)
    if menu is None:
        raise LibraryError("not_found", f"the library holds no menu {menu_id}")
    if menu["kind"] != unit:
        raise LibraryError("invalid", f"menu {menu_id} is not an {unit} menu")
    lib = copy.deepcopy(dict(library))
    lib["picks"].setdefault(owner_id, {}).setdefault("menus", {})[unit] = menu_id
    return _change(library, lib)


def copy_menu(library: Mapping[str, Any], owner_id: str, unit: str, name: str) -> Copied:
    """A new menu named ``name`` with the sections of the owner's current
    menu for ``unit``, picked by that owner in its place ("Make a copy for
    this watch"). ``not_found`` when the owner picks no menu for the unit,
    ``invalid`` for an empty name."""
    _check_unit(unit)
    name = _check_name(name)
    current = library["picks"].get(owner_id, {}).get("menus", {}).get(unit)
    if current not in library["menus"]:
        raise LibraryError("not_found", f"the device has no {unit} menu")
    lib = copy.deepcopy(dict(library))
    new_id = new_item_id()
    lib["menus"][new_id] = {
        "name": name,
        "kind": unit,
        "sections": copy.deepcopy(library["menus"][current]["sections"]),
    }
    lib["picks"][owner_id]["menus"][unit] = new_id
    change = _change(library, lib)
    return Copied(change.library, change.touched, new_id)


# The name of the shared menu a device goes back to when it is unticked from
# the one it used (:func:`unpick_menu`).
STANDARD_MENU_NAMES: dict[str, str] = {
    "anywhere": "Standard Anywhere menu",
    "entity": "Standard Entity quick menu",
}


def unpick_menu(
    library: Mapping[str, Any], owner_id: str, unit: str, menu_id: str, sections: Mapping[str, Any]
) -> Change:
    """The owner stops using ``menu_id`` for ``unit`` and goes back to the
    standard menu: the library menu of that unit holding exactly
    ``sections`` (the app's defaults, which the panel sends), made and
    named :data:`STANDARD_MENU_NAMES` when the library has none. A record
    needs both units, so "no menu" is that shared menu, ticked like any
    other. An owner that does not use ``menu_id`` for ``unit`` changes
    nothing. ``invalid`` as :func:`create_menu` for bad ``sections``."""
    _check_unit(unit)
    used = library["picks"].get(owner_id, {}).get("menus", {}).get(unit)
    if used is None or _key(used) != _key(menu_id):
        return _change(library, copy.deepcopy(dict(library)))
    wanted = {key: sections.get(key) for key in MENU_UNITS[unit]} if isinstance(sections, Mapping) else None
    standard = next(
        (
            mid
            for mid, menu in sorted(library["menus"].items())
            if menu["kind"] == unit and _key(mid) != _key(menu_id) and menu["sections"] == wanted
        ),
        None,
    )
    lib: Mapping[str, Any] = library
    if standard is None:
        made = create_menu(library, unit, STANDARD_MENU_NAMES[unit], sections if isinstance(sections, Mapping) else {})
        lib, standard = made.library, made.id
    picked = pick_menu(lib, owner_id, unit, standard)
    return _change(library, picked.library)


def create_menu(
    library: Mapping[str, Any], unit: str, name: str, sections: Mapping[str, Any]
) -> Copied:
    """A new menu of ``unit`` named ``name`` holding ``sections``, picked by
    no one (the Menus tab's New menu; a tick then puts it on a device), so
    no record changes. ``sections`` holds exactly the unit's keys
    (:data:`MENU_UNITS`), each an object; the store checks what is inside
    them. ``invalid`` for an unknown unit, an empty name or another shape."""
    _check_unit(unit)
    name = _check_name(name)
    if not isinstance(sections, Mapping) or set(sections) != set(MENU_UNITS[unit]):
        raise LibraryError(
            "invalid", f"sections must hold exactly {', '.join(MENU_UNITS[unit])}"
        )
    for key in MENU_UNITS[unit]:
        if not isinstance(sections[key], dict):
            raise LibraryError("invalid", f"sections.{key} must be an object")
    lib = copy.deepcopy(dict(library))
    new_id = new_item_id()
    lib["menus"][new_id] = {
        "name": name,
        "kind": unit,
        "sections": {key: copy.deepcopy(sections[key]) for key in MENU_UNITS[unit]},
    }
    change = _change(library, lib)
    return Copied(change.library, change.touched, new_id)


def create_item(
    library: Mapping[str, Any],
    kind: str,
    content: Mapping[str, Any],
    *,
    device_kind: str | None = None,
) -> Copied:
    """A new page or status page in the library, picked by no one (the
    Pages and Status pages tabs' New page; a tick then puts it on a
    device), so no record changes. ``content`` is the page object the panel
    made, with its id; it is kept as :func:`replace_item` keeps one
    (``isHidden`` and ``linkId`` dropped). ``device_kind`` is the kind of
    device a page is for, which a page needs and a status page ignores. The
    ``id`` in the result is the item id: a page's own id, unless the other
    family has a page of that id. ``invalid`` for a menu, a page with
    no kind or no id, an id the library already holds (for a page: in the
    same family) or a system page."""
    _check_kind(kind, ("pages", "status_pages"))
    if not isinstance(content, Mapping) or _key(content.get("id")) is None:
        raise LibraryError("invalid", "the page needs an id")
    if kind == "pages" and _is_system_page(content):
        raise LibraryError("invalid", "a system page is never a library item")
    if kind == "pages":
        if device_kind is None:
            raise LibraryError(
                "invalid",
                "a page is for one kind of device now, and this panel is older than "
                "that: reload the panel to make one",
            )
        _check_device_kind(device_kind)
    new_id = str(content["id"])
    if _key(new_id) in _document_index(library, kind, device_kind or WATCH_KIND):
        raise LibraryError("invalid", f"the library already holds {kind} item {new_id}")
    lib = copy.deepcopy(dict(library))
    if kind == "pages":
        page = _page_for_kind(_content(content), device_kind, strict=True)
        new_id = _new_page_key(lib, device_kind, new_id)
        _put_page(lib, new_id, page, device_kind)
    else:
        lib[kind][new_id] = _content(content)
    change = _change(library, lib)
    return Copied(change.library, change.touched, new_id)


# What a person calls a tile that opens a page, by its kind.
_PAGE_TILE_NAMES: dict[str, str] = {"page": "Go to page tile", "show_page": "Peek page tile"}


def _tile_words(page: Mapping[str, Any], key: str) -> list[str]:
    """Each tile of ``page`` that opens the page ``key``, in plain words,
    once each: "Go to page tile on Home"."""
    name = page.get("name") if isinstance(page.get("name"), str) and page["name"] else "a page"
    words: dict[str, None] = {}
    tiles = page.get("items")
    for tile in tiles if isinstance(tiles, list) else []:
        entity_id = tile.get("entityId") if isinstance(tile, dict) else None
        if not isinstance(entity_id, str) or "." not in entity_id:
            continue
        prefix, target = entity_id.split(".", 1)
        if prefix in _PAGE_TILE_NAMES and _key(target) == key:
            words[f"{_PAGE_TILE_NAMES[prefix]} on {name}"] = None
        elif _design_opens(tile, key):
            words[f"Designer tile tap on {name}"] = None
        elif key in map(_key, opens_pages(tile)):
            words[f"Live tile tap on {name}"] = None
    return list(words)


def _spot(position: Any) -> str:
    """A slot's position as a person reads it: ``topLeft`` is "Top left"."""
    if not isinstance(position, str) or not position:
        return "slot"
    spaced = "".join(f" {c.lower()}" if c.isupper() else c for c in position).strip()
    return spaced[:1].upper() + spaced[1:]


def _slot_words(sections: Mapping[str, Any], key: str) -> list[str]:
    """The position of each Go to page slot of a menu's sections that opens
    the page ``key``, as :func:`_spot` names it, once each."""
    words: dict[str, None] = {}
    for section in sections.values():
        for slots in _slot_lists(section):
            for slot in slots:
                action = slot.get("action") if isinstance(slot, dict) else None
                if (
                    isinstance(action, dict)
                    and action.get("type") == _MENU_ACTIONS["pages"]
                    and _key(action.get(_MENU_PAGE_KEY)) == key
                ):
                    words[_spot(slot.get("position"))] = None
    return list(words)


# Entity id kinds whose part after the dot is an id of the tile's own
# (``spacer.<id>``, ``template.<id>``, ``designer.<id>``, ``live.<id>``): a copy takes a new
# one, as the panel's ``OWN_ID_KINDS`` in ``edit.ts``. A designer tile's id
# after the dot is made by the panel for that tile alone (app repo
# docs/designer_tile_plan_2026-12.md), as a template tile's is, so a copy
# must not share it.
_OWN_ID_KINDS = frozenset(
    {"spacer", "template", "music_hub", "point_control", "multicam", "designer", "live"}
)


def _with_new_tile_ids(page: Mapping[str, Any]) -> dict[str, Any]:
    """A copy of ``page`` whose tiles have ids of their own, as the panel's
    Duplicate makes one (``watchPageCopy``): each tile with an id gets a new
    one, and a kind with an own id in its entity id gets a new own id, so a
    device that shows both pages never meets one tile twice (a template's
    text is held by its own id). A tile with no id keeps none. Groups stay: a
    tile names its group, not the other way round."""
    out = copy.deepcopy(dict(page))
    tiles = out.get("items")
    if not isinstance(tiles, list):
        return out
    for tile in tiles:
        if not isinstance(tile, dict):
            continue
        if _key(tile.get("id")) is not None:
            tile["id"] = new_item_id()
        entity_id = tile.get("entityId")
        if isinstance(entity_id, str) and _tile_kind(tile) in _OWN_ID_KINDS and "." in entity_id:
            tile["entityId"] = f"{_tile_kind(tile)}.{new_item_id()}"
    return out


def fork_page(
    library: Mapping[str, Any],
    item_id: str,
    owner_ids: Sequence[str],
    *,
    name: str | None = None,
    names: Mapping[str, str] | None = None,
) -> Forked:
    """Make a copy of a page for some of the devices that use it (the page
    menu's Make a copy): from then on the copy and the original are two
    pages, and a change to one never reaches the other. The original keeps
    its id and stays on every other device. ``item_id`` is the page's item
    id. The copy is for the same kind of device, and the other kind's page of
    the same id is not touched.

    * The copy is a new page with the original's content under a new id (its
      item id too), named ``name`` when one is given, its tiles with ids
      of their own (:func:`_with_new_tile_ids`).
    * Each of ``owner_ids`` uses the copy in the original's place, at the
      same spot in its order, hidden or not as it was.
    * On those devices, what opened the original opens the copy. A Go to
      page or Peek page tile on a page only they use is pointed at the copy
      in place, the copy's own tiles included; one on a page another device
      uses too stays on the original (``kept``), since changing it would
      change that device's page. A menu slot is pointed at the copy in the
      menu itself when only they use the menu; a menu another device uses
      too is copied for them, with the slots pointed at the copy, under a
      new name (:func:`new_menu_name`, after the one device when only one
      of them uses it, from ``names``). A system page is the device's own,
      so its tiles are pointed at the copy too.
    * The library remembers the new id for each of them (:func:`hold_renames`),
      so a first record or a restore that still names the original lands on
      the copy. Their complications and rooms live elsewhere: the caller
      points them at the copy (:func:`rename_complication`,
      :func:`rename_refs`).

    ``not_found`` for a page the library does not hold. ``invalid`` for no
    devices, or a device that does not use the page, or an empty name."""
    stored = _stored_id(library, "pages", item_id)
    if (
        isinstance(owner_ids, (str, bytes))
        or not isinstance(owner_ids, Sequence)
        or not owner_ids
        or not all(isinstance(owner, str) and owner for owner in owner_ids)
    ):
        raise LibraryError("invalid", "name at least one device for the copy")
    owners = list(dict.fromkeys(owner_ids))
    page_id = page_id_of_item(library, stored)
    for owner in owners:
        held = library["picks"].get(owner, {})
        if not any("page" not in p and p["id"] == stored for p in held.get("pages", [])):
            raise LibraryError("invalid", f"{owner} does not use page {stored}")
    lib = copy.deepcopy(dict(library))
    new_id = new_item_id()
    content = _with_new_tile_ids(lib["pages"][stored])
    content["id"] = new_id
    if name is not None:
        content["name"] = _check_name(name)
    _put_page(lib, new_id, content, device_kind_of_item(library, stored))
    for owner in owners:
        for pick in lib["picks"][owner]["pages"]:
            if "page" not in pick and pick["id"] == stored:
                pick["id"] = new_id
    lib, rewritten, kept = _repointed(lib, owners, page_id, new_id, names)
    change = _change(library, lib)
    return Forked(
        change.library,
        change.touched,
        new_id,
        [{"owner_id": o, "what": w} for o in owners for w in rewritten[o]],
        [{"owner_id": o, "what": w} for o in owners for w in kept[o]],
    )


def _repointed(
    lib: dict[str, Any],
    owners: Sequence[str],
    page_id: str,
    new_id: str,
    names: Mapping[str, str] | None,
) -> tuple[dict[str, Any], dict[str, list[str]], dict[str, list[str]]]:
    """``lib`` (a private copy, changed in place) with everything that opens
    ``page_id`` on ``owners`` opening ``new_id``, the page they have in its
    place, as :func:`fork_page` says: their menus, the pages only they use and
    their system pages, and the id remembered for each of them. With it, what
    was rewritten and what was kept, in words, by owner."""
    key = _key(page_id)
    moving = set(owners)
    page_map = {page_id: new_id}
    rewritten: dict[str, list[str]] = {owner: [] for owner in owners}
    kept: dict[str, list[str]] = {owner: [] for owner in owners}

    for unit in MENU_UNITS:
        users = pickers(lib, "menus")
        groups: dict[str, list[str]] = {}
        for owner in owners:
            menu_id = lib["picks"][owner].get("menus", {}).get(unit)
            if menu_id in lib["menus"]:
                groups.setdefault(menu_id, []).append(owner)
        for menu_id, mine in groups.items():
            menu = lib["menus"][menu_id]
            spots = _slot_words(menu["sections"], key)
            if not spots:
                continue
            sections = rename_refs("menus", menu["sections"], page_map)
            if set(users[menu_id]) <= moving:
                menu["sections"] = sections
                label = menu["name"]
            else:
                fork_id = new_item_id()
                owner_name = names.get(mine[0]) if names and len(mine) == 1 else None
                fork_name = new_menu_name(lib, unit, owner_name)
                lib["menus"][fork_id] = {"name": fork_name, "kind": unit, "sections": sections}
                for owner in mine:
                    lib["picks"][owner]["menus"][unit] = fork_id
                label = f"{fork_name}, a copy of {menu['name']}"
            for owner in mine:
                rewritten[owner] += [f"menu slot {spot} in {label}" for spot in spots]

    users = pickers(lib, "pages")
    for held_id, page in lib["pages"].items():
        mine = [owner for owner in owners if owner in users[held_id]]
        words = _tile_words(page, key) if mine else []
        if not words:
            continue
        if set(users[held_id]) <= moving:
            lib["pages"][held_id] = rename_refs("pages", {"pages": [page]}, page_map)["pages"][0]
            for owner in mine:
                rewritten[owner] += words
        else:
            for owner in mine:
                kept[owner] += [f"{w} still opens the original: that page is shared" for w in words]
    for owner in owners:
        for pick in lib["picks"][owner].get("pages", []):
            if "page" in pick and (words := _tile_words(pick["page"], key)):
                pick["page"] = rename_refs("pages", {"pages": [pick["page"]]}, page_map)["pages"][0]
                rewritten[owner] += words
        lib = hold_renames(lib, owner, {"pages": dict(page_map)})
    return lib, rewritten, kept


# The smallest tile that is readable, and the kinds that keep whatever size
# they have: a header line, a spacer, and a designer tile, whose shape is its
# design's.
_SMALLEST_TILE = (2, 2)
_ANY_SIZE_KINDS = frozenset({"divider", "spacer", "designer"})
# Those that never get larger to fill a row.
_KEEPS_SIZE_KINDS = frozenset({"divider", "designer"})


def _control_fits(control: Any, columns: int, rows: int) -> bool:
    """Whether a tile of this size is drawn as what it is under the finger
    (``tileControl``); a smaller one is a plain button. The panel's
    ``watchTileControlFits`` and the apps' ``fits`` rules, which are the same
    on a watch and an iPhone."""
    if control in ("slider", "speaker"):
        return columns >= 3 and rows >= 3
    if control == "steps":
        return (columns >= 5 and rows >= 2) or (columns >= 4 and rows >= 3) or (columns >= 3 and rows >= 4)
    if control == "player":
        return columns >= {2: 6, 3: 8, 4: 6}.get(rows, 4 if rows >= 5 else _GRID_COLUMNS + 1)
    return True


def _size_works(tile: Mapping[str, Any], device_kind: str, columns: int, rows: int) -> bool:
    """Whether the tile, its page's looks in it, is drawn as what it is at
    this size on ``device_kind``."""
    if _tile_kind(tile) in _ANY_SIZE_KINDS:
        return True
    # A live tile needs what its face needs on that device.
    if faces := tile_faces(tile):
        return all(size_fits(face, device_kind, columns, rows) for face in faces)
    return _control_fits(tile.get("tileControl"), columns, rows)


def _grown(
    tile: Mapping[str, Any], columns: int, rows: int, device_kind: str
) -> tuple[int, int]:
    """The size a copied tile gets on ``device_kind``: its own, or the nearest
    larger one it needs to be readable and to be drawn as what it is."""
    if _tile_kind(tile) in _ANY_SIZE_KINDS:
        return columns, rows
    columns, rows = max(columns, _SMALLEST_TILE[0]), max(rows, _SMALLEST_TILE[1])
    # Five rows and the full width hold every control but a live tile's face,
    # which has the tallest of its least sizes.
    tallest = max(
        (r for face in tile_faces(tile) for _c, r in LIVE_FACES[face]["size"][device_kind]["least"]), default=5
    )

    def fits(c: int, r: int) -> bool:
        return _size_works(tile, device_kind, c, r)

    if fits(columns, rows):
        return columns, rows
    # Of two equal ones the narrower wins: it pushes nothing at its side down.
    sizes = [
        (c, r)
        for c in range(columns, _GRID_COLUMNS + 1)
        for r in range(rows, max(rows, tallest) + 1)
        if fits(c, r)
    ]
    return min(sizes, key=lambda size: (size[0] * size[1], size[0]))


class _Copied:
    """A tile on its way to the other kind of device: where it was, and the
    place it gets."""

    def __init__(self, tile: dict[str, Any], page: Mapping[str, Any], device_kind: str) -> None:
        self.tile = tile
        self.was = _tile_geometry(tile)
        self.drawn = resolve_tile(tile, page)
        self.device_kind = device_kind
        columns, rows = _grown(self.drawn, self.was["colSpan"], self.was["rowSpan"], device_kind)
        self.grew = (columns, rows) != (self.was["colSpan"], self.was["rowSpan"])
        self.size = columns, rows
        self.place = {**self.was, "colSpan": columns, "rowSpan": rows}
        self.place["col"] = max(0, min(self.place["col"], _GRID_COLUMNS - columns))

    @property
    def kind(self) -> str:
        return _tile_kind(self.tile)

    def works(self) -> bool:
        return _size_works(self.drawn, self.device_kind, self.place["colSpan"], self.place["rowSpan"])


def _laid_out(
    tiles: Iterable[dict[str, Any]], page: Mapping[str, Any], device_kind: str
) -> list[dict[str, Any]]:
    """Copied tiles of ``page`` in their places on the other kind of device:
    each keeps its place (both have 12 columns) and its size, or grows for
    what it is drawn as there (:func:`_grown`, with the page's ``styles``);
    one that then lies on another goes down until it is free. The rows no tile
    is on close, and the list is in reading order.

    On a page with live tiles that leaves no holes. Such a page is taken in
    bands, the parts that no tile reaches across, and a band stays as it is
    unless a tile of it grew or is left out (:func:`_band`). The panel has the
    same rule (``laidOut`` in ``copy-to-kind.ts``), and both run the cases of
    ``frontend/test/fixtures-pages/copy``."""
    copied = sorted(
        (_Copied(tile, page, device_kind) for tile in tiles), key=lambda one: (one.was["row"], one.was["col"])
    )
    items = page.get("items")
    before = [_tile_geometry(tile) for tile in items if isinstance(tile, dict)] if isinstance(items, list) else []
    live = any(tile_faces(one.drawn) for one in copied)
    if live:
        bands = _bands([*before, *(one.was for one in copied)])
    else:
        bands = [(0, max((place["row"] + place["rowSpan"] for place in before), default=0) + 1)]
    top = 0
    for start, end in bands:
        inside = [one for one in copied if start <= one.was["row"] < end]
        if not inside:
            continue
        _band(inside, [place for place in before if start <= place["row"] < end], live)
        for one in inside:
            one.place["row"] += top
        top = max(one.place["row"] + one.place["rowSpan"] for one in inside)
    copied.sort(key=lambda one: (one.place["row"], one.place["col"]))
    return [_set_geometry(one.tile, one.place) for one in copied]


def _bands(places: Iterable[Mapping[str, int]]) -> list[tuple[int, int]]:
    """The parts of a page that no tile reaches across, from row to row."""
    bands: list[tuple[int, int]] = []
    for place in sorted(places, key=lambda place: place["row"]):
        start, end = place["row"], place["row"] + place["rowSpan"]
        if bands and start < bands[-1][1]:
            bands[-1] = bands[-1][0], max(bands[-1][1], end)
        else:
            bands.append((start, end))
    return bands


def _band(tiles: list[_Copied], before: list[dict[str, int]], live: bool) -> None:
    """Places the tiles of one band, given in reading order, from row 0 on.
    ``before`` is what was in it, with the tiles that are left out.

    Each keeps its place, or goes down until it is free. On a ``live`` page,
    when a tile of the band grew or was left out:

    * a band that had room left over stays so while every tile keeps its row;
    * else tiles get longer to the end of the band, where that fills it;
    * else the band is laid out anew, row by row (:func:`_in_rows`)."""
    placed: list[dict[str, int]] = []
    for one in tiles:
        while under := [other for other in placed if _overlap(other, one.place)]:
            one.place["row"] = min(other["row"] + other["rowSpan"] for other in under)
        placed.append(one.place)
    kept_rows = all(one.place["row"] == one.was["row"] for one in tiles)
    _close_rows(placed)
    lost = len(before) > len(tiles)
    if not live or not (lost or any(one.grew for one in tiles)):
        return
    if kept_rows and not lost and not _is_full(before):
        return
    height = max(place["row"] + place["rowSpan"] for place in placed)
    for one in tiles:
        if one.kind in _KEEPS_SIZE_KINDS:
            continue
        others = [place for place in placed if place is not one.place]
        while one.place["row"] + one.place["rowSpan"] < height:
            longer = {**one.place, "rowSpan": one.place["rowSpan"] + 1}
            if any(_overlap(longer, other) for other in others):
                break
            one.place["rowSpan"] += 1
    if not (_is_full(placed) and all(one.works() for one in tiles)):
        _in_rows(tiles)


def _in_rows(tiles: list[_Copied]) -> None:
    """Tiles side by side in reading order, as many as a row holds: half tiles
    stand two in a row. The narrowest get the columns that are left, and all
    are as tall as the tallest. A header has a row for itself, and a designer
    tile keeps its shape."""
    rows: list[list[_Copied]] = []
    for one in tiles:
        columns, height = one.size
        one.place["colSpan"], one.place["rowSpan"] = (_GRID_COLUMNS if one.kind == "divider" else columns), height
        if rows and sum(other.place["colSpan"] for other in rows[-1]) + one.place["colSpan"] <= _GRID_COLUMNS:
            rows[-1].append(one)
        else:
            rows.append([one])
    top = 0
    for row in rows:
        free = [one for one in row if one.kind not in _KEEPS_SIZE_KINDS]
        for _ in range(_GRID_COLUMNS - sum(one.place["colSpan"] for one in row) if free else 0):
            min(free, key=lambda one: one.place["colSpan"]).place["colSpan"] += 1
        height = max(one.place["rowSpan"] for one in row)
        # A player of some widths needs more rows than one that is lower.
        for more in range(_GRID_COLUMNS):
            for one in free:
                one.place["rowSpan"] = height + more
            if all(one.works() for one in free):
                break
        col = 0
        for one in row:
            one.place["row"], one.place["col"] = top, col
            col += one.place["colSpan"]
        top += max(one.place["rowSpan"] for one in row)


def _close_rows(places: Iterable[dict[str, int]]) -> None:
    """Takes out the rows no tile is on, in place."""
    places = list(places)
    used = {r for place in places for r in range(place["row"], place["row"] + place["rowSpan"])}
    closed = {row: n for n, row in enumerate(sorted(used))}
    for place in places:
        place["row"] = closed[place["row"]]


def _is_full(places: Iterable[Mapping[str, int]]) -> bool:
    """Whether the tiles leave no hole between their first and last row."""
    cells = {
        (row, col)
        for place in places
        for row in range(place["row"], place["row"] + place["rowSpan"])
        for col in range(place["col"], min(place["col"] + place["colSpan"], _GRID_COLUMNS))
    }
    rows = {row for row, _col in cells}
    return bool(rows) and len(cells) == _GRID_COLUMNS * (max(rows) - min(rows) + 1)


def _overlap(a: Mapping[str, int], b: Mapping[str, int]) -> bool:
    return (
        a["row"] < b["row"] + b["rowSpan"]
        and b["row"] < a["row"] + a["rowSpan"]
        and a["col"] < b["col"] + b["colSpan"]
        and b["col"] < a["col"] + a["colSpan"]
    )


# What a person calls a tile with no label of its own, for the kinds a copy
# can leave out.
_TILE_WORDS: dict[str, str] = {
    "map": "Map", "chart": "Chart", "text_field": "Text field", "web": "Web page",
    "page": "Go to page", "show_page": "Peek page",
}


def _tile_name(tile: Mapping[str, Any]) -> str:
    label = tile.get("customLabel")
    if isinstance(label, str) and label.strip():
        return label.strip()
    return _TILE_WORDS.get(_tile_kind(tile)) or str(tile.get("entityId") or "Tile")


def copy_to_kind(
    library: Mapping[str, Any],
    item_id: str,
    device_kind: str,
    name: str | None = None,
    *,
    keep_page_id: bool = False,
) -> KindCopy:
    """A copy of a page for another kind of device ("Copy to my watch",
    "Copy to my iPhone", "Copy to my iPad"), on no device yet: the caller puts it on some
    (:func:`pick_page`), and from then on the two never follow each other.

    * The copy is a new page: a new page id, tiles with ids of their own
      (:func:`_with_new_tile_ids`), and what opened the page on itself opens
      the copy. ``name`` names it, else it keeps the name.
    * It lacks the tiles the other kind does not draw, and each Go to page
      and Peek page tile whose page the other kind does not have; both are
      named in ``left_out``.
    * The rest keep their places, as far as they fit (:func:`_laid_out`). For
      an iPad they are made to fill its screen (:func:`_filled`), and an iPad's
      page gets its parts under each other (:func:`_in_phone_columns`).

    ``keep_page_id`` is for the two ops of older apps that used to share one
    page between a watch and an iPhone (the starter page and "Use pages from
    a watch"): the copy has the same page id and tile ids, as a page split in
    two has, so menus, rooms and a repeated request still find it, and every
    page link stays, since the pages it opens are copied the same way.

    ``not_found`` for a page the library does not hold, ``wrong_kind`` for
    one that is of ``device_kind`` already, ``invalid`` for another kind, an
    empty ``name``, or, with ``keep_page_id``, a page id that kind has
    (:func:`find_page` first)."""
    _check_device_kind(device_kind)
    stored = _stored_id(library, "pages", item_id)
    if device_kind_of_item(library, stored) == device_kind:
        raise LibraryError(
            "wrong_kind", f"page {stored} is for the {_KIND_WORDS[device_kind]} already"
        )
    page, left_out = _page_copy(library, stored, device_kind, name, keep_page_id)
    return _with_copy(library, page, device_kind, left_out)


def copy_page(
    library: Mapping[str, Any],
    item_id: str,
    device_kind: str,
    page_id: str,
    name: str | None = None,
) -> KindCopy:
    """A copy of a page under ``page_id``, the id its maker chose, for a device
    of ``device_kind``: the same kind the page is for (Duplicate, "Copy to my
    other watch") or another (:func:`copy_to_kind`, whose rules it follows).
    It is on no device yet. A copy for the same kind lacks nothing and has
    every tile in its place.

    ``not_found`` for a page the library does not hold, ``invalid`` for a page
    id its family has already or an empty ``name``."""
    _check_device_kind(device_kind)
    stored = _stored_id(library, "pages", item_id)
    if _key(page_id) in _page_index(library, device_kind):
        raise LibraryError("invalid", f"the library already holds page {page_id}")
    if device_kind_of_item(library, stored) != device_kind:
        page, left_out = _page_copy(library, stored, device_kind, name, False, page_id)
        return _with_copy(library, page, device_kind, left_out)
    page = rename_refs(
        "pages",
        {"pages": [_with_new_tile_ids(library["pages"][stored])]},
        {page_id_of_item(library, stored): page_id},
    )["pages"][0]
    if name is not None:
        page["name"] = _check_name(name)
    return _with_copy(library, page, device_kind, [])


# What a page holds one of each: the tiles about the whole house, and a floor's
# map (``ONCE_KINDS`` in the panel's ``tile-new.ts``).
_ONCE_KINDS = frozenset({"house", "find", "home_map"})


def join_pages(
    library: Mapping[str, Any],
    item_ids: Sequence[str],
    name: str | None = None,
    page_id: str | None = None,
) -> KindCopy:
    """One new iPad page made of two or three pages, each a column with its
    name over it (:func:`pad_pages.beside`), in the order given. Like
    :func:`copy_to_kind`'s, it is on no device yet and never follows them.

    * Its own keys, as its background and its theme, are the first page's.
      Looks a page has for several tiles, and a style other than the first
      page's, are written on the tiles, since a page has one of each.
    * It lacks what a copy lacks, a tile that opens one of the joined pages,
      and a whole house tile or a floor's map that a page before it has. All
      are named in ``left_out``.

    ``page_id`` is the new page's, else a new one. ``not_found`` for a page
    the library does not hold, ``wrong_kind`` for an iPad's own page, which is
    three columns already, and ``invalid`` for another number of pages, one
    page twice, a page that makes its own tiles, a page id the family has and
    an empty ``name``."""
    if page_id is not None and _key(page_id) in _page_index(library, IPAD_KIND):
        raise LibraryError("invalid", f"the library already holds page {page_id}")
    page, left_out = _joined(library, item_ids, name)
    page["id"] = page_id or new_item_id()
    return _with_copy(library, page, IPAD_KIND, left_out)


def joined_left_out(library: Mapping[str, Any], item_ids: Sequence[str]) -> list[dict[str, str]]:
    """What :func:`join_pages` leaves out of these pages, for an ask that is
    sent again."""
    return _joined(library, item_ids, None)[1]


def _joined(
    library: Mapping[str, Any], item_ids: Sequence[str], name: str | None
) -> tuple[dict[str, Any], list[dict[str, str]]]:
    from .pad_pages import beside

    stored = [_stored_id(library, "pages", item_id) for item_id in item_ids]
    if len(stored) not in (2, 3) or len(set(stored)) != len(stored):
        raise LibraryError("invalid", "an iPad page is made of two or three different pages")
    joined = {_key(page_id_of_item(library, item_id)) for item_id in stored}
    left_out: list[dict[str, str]] = []
    columns: list[tuple[str, list[dict[str, Any]]]] = []
    groups: list[Any] = []
    once: set[str] = set()
    for item_id in stored:
        page = library["pages"][item_id]
        title = str(page.get("name") or "Page")
        if device_kind_of_item(library, item_id) == IPAD_KIND:
            raise LibraryError("wrong_kind", f"{title} is an iPad page already")
        if page.get("dynamicConfig") is not None:
            raise LibraryError("invalid", f"{title} makes its own tiles, so it cannot be joined")
        tiles, lacks = copied_tiles(library, item_id, IPAD_KIND)
        left_out += lacks
        kept = []
        for tile in copy.deepcopy(tiles):
            kind, _dot, target = str(tile.get("entityId")).partition(".")
            if kind in _PAGE_TILE_KINDS and _key(target) in joined:
                left_out.append({"name": _tile_name(tile), "reason": "The page it opens is on this one"})
                continue
            if kind in _ONCE_KINDS:
                if tile["entityId"].upper() in once:
                    left_out.append({"name": _tile_name(tile), "reason": "It is on this page already"})
                    continue
                once.add(tile["entityId"].upper())
            drop_page(tile, joined)
            kept.append(tile)
        page = {**page, "items": _laid_out(kept, page, IPHONE_KIND)}
        page = _with_own_groups(resolve_page(page), groups)
        page = _with_own_dress(page, library["pages"][stored[0]].get("dress"))
        groups += page.get("groups") or []
        columns.append((title, [_with_place(tile) for tile in page["items"]]))
    first = resolve_page({**library["pages"][stored[0]], "items": []})
    page = {
        key: value for key, value in first.items() if key not in ("mapPage", "photoPage", "slideRightAway", "watchFitToScreen")
    }
    page = _with_new_tile_ids({**page, "items": beside(columns, new_item_id)})
    page.update(groups=groups, name=first["name"] if name is None else _check_name(name))
    return {**page, **PAD_LOOK}, left_out


def _with_own_dress(page: dict[str, Any], there: Any) -> dict[str, Any]:
    """``page`` with its whole style (``dress``) on each tile, for a page of the
    style ``there``. A heading has no ground of its own, so it takes the one it
    stands on."""
    dress = page.get("dress")
    if dress == there:
        return page

    def own(tile: dict[str, Any]) -> dict[str, Any]:
        if "dress" in tile or _tile_kind(tile) == "divider" or tile_faces(tile) == ["head"]:
            return tile
        return {**tile, "dress": dress or "none"}

    return {**page, "items": [own(tile) for tile in page["items"]]}


def _with_own_groups(page: dict[str, Any], taken: Sequence[Any]) -> dict[str, Any]:
    """``page`` with a new id for each group that has the id of one in
    ``taken``, as a copied page's have: two pages' tiles are never one group."""
    ids = {_key(group.get("id")) for group in taken if isinstance(group, dict)}
    renamed = {
        _key(group["id"]): new_item_id()
        for group in page.get("groups") or []
        if isinstance(group, dict) and _key(group.get("id")) in ids - {None}
    }
    if not renamed:
        return page

    def own(held: Any, key: str) -> Any:
        new = renamed.get(_key(held.get(key))) if isinstance(held, dict) else None
        return {**held, key: new} if new is not None else held

    return {
        **page,
        "groups": [own(group, "id") for group in page["groups"]],
        "items": [own(tile, "groupId") for tile in page["items"]],
    }


def _with_copy(
    library: Mapping[str, Any],
    page: dict[str, Any],
    device_kind: str,
    left_out: list[dict[str, str]],
) -> KindCopy:
    """The library with a copy that :func:`_page_copy` made in it."""
    lib = copy.deepcopy(dict(library))
    new_id = _new_page_key(lib, device_kind, page["id"])
    _put_page(lib, new_id, page, device_kind)
    change = _change(library, lib)
    return KindCopy(change.library, change.touched, new_id, page["id"], left_out)


def _openable(library: Mapping[str, Any], device_kind: str) -> set[str | None]:
    """The page ids, as compared, a page for ``device_kind`` can open: those of
    the pages a device of that kind may hold."""
    held = kinds_held(device_kind)
    infos = library["page_info"].values()
    return {_key(info["page_id"]) for info in infos if info["device_kind"] in held}


def copied_tiles(
    library: Mapping[str, Any],
    item_id: str,
    device_kind: str,
    *,
    keep_page_id: bool = False,
    page: Mapping[str, Any] | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, str]]]:
    """The tiles of a page a copy for ``device_kind`` takes along, as they
    are, and what it leaves out: ``{"name", "reason"}`` each. Between two
    devices of one kind nothing is left out. ``page`` is the page when its
    tiles have other places by now."""
    old_id = page_id_of_item(library, item_id)
    there = _openable(library, device_kind)
    same_kind = device_kind_of_item(library, item_id) == device_kind
    left_out: list[dict[str, str]] = []
    tiles: list[dict[str, Any]] = []
    items = (library["pages"][item_id] if page is None else page).get("items")
    for tile in items if isinstance(items, list) else []:
        if not isinstance(tile, dict):
            continue
        kind = _tile_kind(tile)
        target = _key(tile["entityId"].partition(".")[2]) if kind in _PAGE_TILE_KINDS else None
        if same_kind:
            tiles.append(tile)
            continue
        if device_kind == WATCH_KIND and kind in WATCH_SKIPPED_TILE_KINDS:
            reason = "The watch cannot show this tile"
        elif target is not None and not keep_page_id and target != _key(old_id) and target not in there:
            reason = f"The {_KIND_WORDS[device_kind]} does not have the page it opens"
        else:
            # A live tile that opened a page the other kind lacks stays, and
            # its tap does what the tile does by itself.
            lost = set() if keep_page_id else {
                _key(page) for page in opens_pages(tile)
            } - {_key(old_id), *there}
            if lost:
                tile = copy.deepcopy(tile)
                drop_page(tile, lost)
            tiles.append(tile)
            continue
        left_out.append({"name": _tile_name(tile), "reason": reason})
    return tiles, left_out


def _page_copy(
    library: Mapping[str, Any],
    stored: str,
    device_kind: str,
    name: str | None,
    keep_page_id: bool,
    page_id: str | None = None,
) -> tuple[dict[str, Any], list[dict[str, str]]]:
    """The page :func:`copy_to_kind` makes of the item ``stored``, and what it
    left out. ``page_id`` is the copy's, else a new one."""
    old_id = page_id_of_item(library, stored)
    if keep_page_id and _key(old_id) in _page_index(library, device_kind):
        raise LibraryError(
            "invalid", f"the {_KIND_WORDS[device_kind]} already has a page {old_id}"
        )
    page = copy.deepcopy(library["pages"][stored])
    if device_kind_of_item(library, stored) == IPAD_KIND:
        page = _with_columns(_in_phone_columns(page, device_kind), page_family(device_kind))
    tiles, left_out = copied_tiles(library, stored, device_kind, keep_page_id=keep_page_id, page=page)
    if "items" in page:
        page["items"] = _laid_out(copy.deepcopy(tiles), page, drawn_as(device_kind))
        if device_kind == IPAD_KIND:
            page = _filled(page)
    if not keep_page_id:
        page = rename_refs(
            "pages", {"pages": [_with_new_tile_ids(page)]}, {old_id: page_id or new_item_id()}
        )["pages"][0]
    if name is not None:
        page["name"] = _check_name(name)
    return page, left_out


# How many rows of an iPad page show at once, about.
_PAD_ROWS = 21


def _filled(page: dict[str, Any]) -> dict[str, Any]:
    """A page of 12 columns with its tiles made to fill an iPad's screen
    (:func:`pad_fill.pad_items`). A map page is its one map over the whole page,
    and a photo page its one photo. A
    smart page makes its own tiles, so it has none to place."""
    from .pad_fill import pad_items

    items = page["items"]
    page = {**page, **PAD_LOOK}
    if is_one_picture(page):
        whole = {"col": 0, "row": 0, "colSpan": PAD_COLUMNS, "rowSpan": _PAD_ROWS}
        return {**page, "items": [_set_geometry(tile, whole) for tile in items[:1]] + items[1:]}
    return {**page, "items": pad_items([_with_place(tile) for tile in items])}


def _with_place(tile: Mapping[str, Any]) -> dict[str, Any]:
    """The tile with its whole place in it: one may leave out what the app
    then takes for it (:data:`_GRID_DEFAULTS`)."""
    place = _tile_geometry(tile)
    return {**tile, **{field: place[name] for name, field in _GRID_FIELDS}}


def _page_for_owner(
    lib: dict[str, Any],
    owner_id: str,
    device_kind: str,
    stored: str,
    may_take: Callable[[list[str]], bool] | None,
    renamed: dict[str, str],
) -> str:
    """The item ``owner_id``, a device of ``device_kind``, can have for the
    page ``stored`` another device has, making it in ``lib`` in place when
    there is none:

    * the page itself, when the device may hold its kind;
    * its family's own page of that id, when it has one ``may_take`` (as in
      :func:`map_back`) lets this device have. It is an earlier copy, or the
      other half of a page split in two;
    * a copy under the same page id, when the family has none
      (:func:`copy_to_kind` with ``keep_page_id``). For an iPad that is an
      iPhone's page: only a person's own ask makes one for the whole screen;
    * else a copy with ids of its own, added to ``renamed``: the page of that
      id is another person's, and an id must never be enough to get it."""
    held = kinds_held(device_kind)
    if device_kind_of_item(lib, stored) in held:
        return stored
    page_id = page_id_of_item(lib, stored)
    half = find_page(lib, device_kind, page_id)
    if half is not None:
        users = pickers(lib, "pages")
        if device_kind_of_item(lib, half) in held and (
            owner_id in users[half] or may_take is None or may_take(users[half])
        ):
            return half
        own = find_page(lib, device_kind, held_renames(lib, owner_id)["pages"].get(page_id))
        if own is not None and owner_id in users[own]:
            return own
    page_kind = page_family(device_kind)
    page, _left_out = _page_copy(lib, stored, page_kind, None, half is None)
    if half is not None:
        renamed[page_id] = page["id"]
    new_id = _new_page_key(lib, page_kind, page["id"])
    _put_page(lib, new_id, page, page_kind)
    return new_id


def _stays_on_ipad(lib: Mapping[str, Any], item_id: str, device_kind: str) -> bool:
    """Whether a page is an iPad's and ``device_kind`` is no iPad: with a whole
    setup it does not go along, and it is never copied without being asked."""
    return IPAD_KIND not in kinds_held(device_kind) and device_kind_of_item(lib, item_id) == IPAD_KIND


def give_pages(
    library: Mapping[str, Any],
    owner_id: str,
    picks: Iterable[Mapping[str, Any]],
    *,
    device_kind: str,
    may_take: Callable[[list[str]], bool] | None = None,
    owner_name: str | None = None,
) -> Given:
    """Put the pages of another device's ``picks`` on ``owner_id``, a device
    of ``device_kind``: each it does not have yet at the end of its order, in
    the picks' order and hidden where they say so. System pages are left out.

    A page of a kind the owner may hold is picked, and the two devices share it.
    An iPad's page stays behind for anything but an iPad, counted in ``stayed``. A
    page of the other family is copied, once, under the same page id, so the
    menus, the rooms and a repeated request that name it find it on this
    device too; from then on the two pages never follow each other
    (:func:`_page_for_owner`, which says when an id cannot be kept). Where one
    could not, the owner's menus and own pages open the copy
    (:func:`_repointed`; ``owner_name`` names a menu copied for it)."""
    _check_device_kind(device_kind)
    lib = copy.deepcopy(dict(library))
    added: list[str] = []
    renamed: dict[str, str] = {}
    stayed = 0
    have = {_pick_key(lib, "pages", p) for p in lib["picks"].get(owner_id, {}).get("pages", [])}
    for pick in picks:
        if "page" in pick or _pick_key(lib, "pages", pick) in have:
            continue
        stored = _stored_id(lib, "pages", pick["id"])
        if _stays_on_ipad(lib, stored, device_kind):
            stayed += 1
            continue
        stored = _page_for_owner(lib, owner_id, device_kind, stored, may_take, renamed)
        page_id = page_id_of_item(lib, stored)
        if _key(page_id) in have:
            continue
        have.add(_key(page_id))
        added.append(page_id)
        entry = {"id": stored}
        if HIDDEN_KEY in pick:
            entry[HIDDEN_KEY] = copy.deepcopy(pick[HIDDEN_KEY])
        lib["picks"].setdefault(owner_id, {}).setdefault("pages", []).append(entry)
    for old, new in renamed.items():
        lib = _repointed(lib, [owner_id], old, new, {owner_id: owner_name or ""})[0]
    change = _change(library, lib)
    return Given(change.library, change.touched, added, renamed, stayed)


def rename_menu(library: Mapping[str, Any], menu_id: str, name: str) -> dict[str, Any]:
    """The library with a menu renamed. A name is not in any record, so no
    device changes, but it is the menu's content: a new name moves the
    menu's revision on. ``not_found`` or ``invalid`` (an empty name)."""
    name = _check_name(name)
    if menu_id not in library["menus"]:
        raise LibraryError("not_found", f"the library holds no menu {menu_id}")
    lib = copy.deepcopy(dict(library))
    lib["menus"][menu_id]["name"] = name
    return stamp_item_revisions(library, lib)


def replace_item(
    library: Mapping[str, Any],
    kind: str,
    item_id: str,
    content: Mapping[str, Any],
    *,
    knows_kinds: bool = False,
    knows_styles: bool = False,
    knows_ipad: bool = False,
) -> Change:
    """The library with one item's content replaced, as an edit of the item
    in the library itself (the panel's library mode), and what that changes
    on every device that picks it.

    * Pages and status pages: ``content`` is the page object. Its id must be
      the item's page id (ignoring case); the item keeps the library's
      spelling of it, and ``isHidden`` and ``linkId`` are dropped, as a
      record save drops them. A system page is never an item. A page keeps
      its kind of device, and only a panel that ``knows_kinds`` may save one:
      a tab from before the split still shows both screens and would write
      one kind's page as the other's, so its save is ``invalid``. So is one
      of a page with ``styles`` from a panel that does not ``knows_styles``:
      it draws the tiles without them and writes where nothing shows. And so
      is one of an iPad's page from a panel that does not ``knows_ipad``.
    * Menus: ``content`` is the menu's sections, exactly the keys of its
      unit (:data:`MENU_UNITS`), each an object. The name stays.

    The store checks the shape inside first, with the guard a record save
    of the kind meets. ``not_found`` for an item the library does not hold,
    ``invalid`` for content of another shape."""
    _check_kind(kind)
    stored = stored_item_id(library, kind, item_id)
    if not isinstance(content, Mapping):
        raise LibraryError("invalid", "content must be an object")
    # The editor saves about once a second: only what changes is copied.
    lib = {**library, kind: dict(library[kind])}
    if kind == "menus":
        unit = lib["menus"][stored]["kind"]
        if set(content) != set(MENU_UNITS[unit]) or not all(
            isinstance(content[key], dict) for key in MENU_UNITS[unit]
        ):
            raise LibraryError(
                "invalid", f"sections must hold exactly {', '.join(MENU_UNITS[unit])}"
            )
        lib["menus"][stored] = {
            **lib["menus"][stored],
            "sections": {key: copy.deepcopy(content[key]) for key in MENU_UNITS[unit]},
        }
        return _change(library, lib)
    spelled = lib[kind][stored]["id"]
    if _key(content.get("id")) != _key(spelled):
        raise LibraryError("invalid", f"the page is not {kind} item {stored}")
    if kind == "pages" and _is_system_page(content):
        raise LibraryError("invalid", "a system page is never a library item")
    if kind == "pages" and not knows_kinds:
        raise LibraryError(
            "invalid",
            "a page is for one kind of device now, and this panel is older than "
            "that: reload the panel to save it",
        )
    if kind == "pages" and not knows_styles and (has_styles(lib[kind][stored]) or has_styles(content)):
        raise LibraryError(
            "invalid",
            "this page has looks for several tiles at once, and this panel is "
            "older than that: reload the panel to save it",
        )
    if kind == "pages" and not knows_ipad and device_kind_of_item(lib, stored) == IPAD_KIND:
        raise LibraryError(
            "invalid",
            "this page is for an iPad, and this panel is older than that: reload "
            "the panel to save it",
        )
    page = {k: (spelled if k == "id" else v) for k, v in _content(content).items()}
    if kind == "pages":
        page = _page_for_kind(page, device_kind_of_item(lib, stored), strict=True)
    lib[kind][stored] = page
    return _change(library, lib)


def delete_item(
    library: Mapping[str, Any],
    kind: str,
    item_id: str,
    *,
    clear_tiles: bool = False,
    may_change: Callable[[list[str]], bool] | None = None,
) -> Change:
    """Delete an item from the library.

    A page or status page goes from every owner's picks, and every menu
    slot that opened it (Go to page or Status page) goes from every menu,
    as the panel's delete everywhere does (``clearPageFromMenus``). The
    tiles that open it stay, as they do today, unless ``clear_tiles``.
    ``may_change`` is who deletes, when that person may not change everything:
    given the owners that pick a menu or a page, whether they may change it.
    One they may not keeps its slot or tile, which then opens nothing. The
    caller clears complication taps itself: they live in another store. A
    menu any owner still picks is refused with ``in_use``.

    A page is deleted for its own family. The other family's page of
    the same id stays, with every tile on that family's pages that opens it,
    and so does a menu's slot while a device that uses the menu still has a
    page of that id (or, for a menu on no device, while the library has one).
    ``not_found`` for an id the library does not hold."""
    _check_kind(kind)
    lib = copy.deepcopy(dict(library))
    if kind == "menus":
        if item_id not in lib["menus"]:
            raise LibraryError("not_found", f"the library holds no menu {item_id}")
        if pickers(lib, "menus")[item_id]:
            raise LibraryError("in_use", f"menu {item_id} is still used by a device")
        del lib["menus"][item_id]
        return _change(library, lib)
    stored = _stored_id(lib, kind, item_id)
    key = _key(lib[kind][stored]["id"])
    del lib[kind][stored]
    family = page_family(lib["page_info"].pop(stored)["device_kind"]) if kind == "pages" else None
    for held in lib["picks"].values():
        if kind in held:
            held[kind] = [p for p in held[kind] if "page" in p or p["id"] != stored]
    # The owners a reference to the id still opens a page on: only a page's
    # other half can be left.
    opens = {
        owner
        for owner, held in lib["picks"].items()
        if any(_pick_key(lib, kind, p) == key for p in held.get(kind, []))
    }
    half_left = kind == "pages" and any(_key(page["id"]) == key for page in lib["pages"].values())
    action = _MENU_ACTIONS[kind]
    users = pickers(lib, "menus")
    for menu_id, menu in lib["menus"].items():
        if opens & set(users[menu_id]) or (half_left and not users[menu_id]):
            continue
        if may_change is not None and not may_change(users[menu_id]):
            continue
        for section in menu["sections"].values():
            _drop_slots(section, action, key)
    if clear_tiles:
        prefixes = _PAGE_TILE_KINDS if kind == "pages" else (_STATUS_TILE_KIND,)
        who = pickers(lib, "pages")
        pages = [
            page
            for held_id, page in lib["pages"].items()
            if (family is None or page_family(device_kind_of_item(lib, held_id)) == family)
            and (may_change is None or may_change(who[held_id]))
        ]
        for owner, held in lib["picks"].items():
            picked = picked_kind(library, owner)
            if family is not None and picked is not None and page_family(picked) != family:
                continue
            if owner not in opens and (may_change is None or may_change([owner])):
                pages += [p["page"] for p in held.get("pages", []) if "page" in p]
        for page in pages:
            _drop_tiles(page, prefixes, key)
    return _change(library, lib)


def _drop_slots(section: Any, action: str, key: str) -> None:
    """Take out of a section, in place, every slot running ``action`` on
    the page ``key``."""
    if not isinstance(section, dict):
        return
    def keep(slot: Any) -> bool:
        act = slot.get("action") if isinstance(slot, dict) else None
        return not (
            isinstance(act, dict)
            and act.get("type") == action
            and _key(act.get(_MENU_PAGE_KEY)) == key
        )

    if isinstance(section.get("slots"), list):
        section["slots"] = [s for s in section["slots"] if keep(s)]
    for name, value in list(section.items()):
        if name.endswith("Slots") and isinstance(value, list):
            section[name] = [s for s in value if keep(s)]
    overrides = section.get("entityOverrides")
    if isinstance(overrides, dict):
        for entity_id, slots in list(overrides.items()):
            if isinstance(slots, list):
                overrides[entity_id] = [s for s in slots if keep(s)]


def _drop_tiles(page: dict[str, Any], prefixes: Iterable[str], key: str) -> None:
    tiles = page.get("items")
    if not isinstance(tiles, list):
        return
    def opens(tile: Any) -> bool:
        entity_id = tile.get("entityId") if isinstance(tile, dict) else None
        if not isinstance(entity_id, str) or "." not in entity_id:
            return False
        prefix, target = entity_id.split(".", 1)
        return prefix in prefixes and _key(target) == key

    page["items"] = [t for t in tiles if not opens(t)]
    if "page" in prefixes:
        for tile in page["items"]:
            if isinstance(tile, dict):
                drop_page(tile, {key})


def without_lost_links(
    library: Mapping[str, Any], item_id: str, page: Mapping[str, Any]
) -> dict[str, Any]:
    """An earlier version of the page ``item_id``, less the tiles that open a
    page or a status page the home has no more. A link the page has now too
    stays, whatever it opens."""
    family = page_family(device_kind_of_item(library, item_id))
    ids = {
        _key(other["id"])
        for held_id, other in library["pages"].items()
        if page_family(device_kind_of_item(library, held_id)) == family
    }
    there = {prefix: ids for prefix in _PAGE_TILE_KINDS}
    there[_STATUS_TILE_KIND] = {_key(other["id"]) for other in library["status_pages"].values()}
    items = library["pages"][item_id].get("items")
    held = {
        str(tile.get("entityId")).casefold()
        for tile in (items if isinstance(items, list) else [])
        if isinstance(tile, dict)
    }

    def lost(tile: Any) -> bool:
        entity_id = tile.get("entityId") if isinstance(tile, dict) else None
        if not isinstance(entity_id, str):
            return False
        prefix, _dot, target = entity_id.partition(".")
        return (
            prefix in there
            and _key(target) not in there[prefix]
            and entity_id.casefold() not in held
        )

    out = dict(page)
    if isinstance(out.get("items"), list):
        out["items"] = [tile for tile in out["items"] if not lost(tile)]
        opened = {
            _key(page)
            for tile in (items if isinstance(items, list) else [])
            if isinstance(tile, dict)
            for page in opens_pages(tile)
        }
        for at, tile in enumerate(out["items"]):
            gone = {_key(page) for page in opens_pages(tile)} if isinstance(tile, dict) else set()
            gone -= there["page"] | opened
            if gone:
                out["items"][at] = tile = copy.deepcopy(tile)
                drop_page(tile, gone)
    return out


def copy_picks(
    library: Mapping[str, Any], from_owner: str, to_owner: str, kinds: Iterable[str]
) -> Change:
    """Give ``to_owner`` the picks of ``from_owner`` for ``kinds``: each page
    and status page it lacks, appended in the source's order with the
    source's ``isHidden`` (a system page is never copied), and for menus the
    source's menu of each unit it picks nothing for yet. The menus are then
    shared; a caller that wants the copy unshared follows with
    :func:`copy_menu`. What the target already picks stays as it is. Pages go
    only where the target may hold them all: ``wrong_kind`` when it picks pages
    of another kind (:func:`copy_to_kind` is the way across). A target that
    picks no page yet has no kind here, so the caller checks that one."""
    kinds = list(kinds)
    for kind in kinds:
        _check_kind(kind)
    theirs, mine = picked_kind(library, from_owner), picked_kind(library, to_owner)
    if "pages" in kinds and None not in (theirs, mine) and theirs not in kinds_held(mine):
        raise LibraryError(
            "wrong_kind", f"the pages of {from_owner} are not for the kind of device {to_owner} is"
        )
    lib = copy.deepcopy(dict(library))
    source = lib["picks"].get(from_owner, {})
    target = lib["picks"].setdefault(to_owner, {})
    for kind in kinds:
        if kind not in source:
            continue
        if kind == "menus":
            held = target.setdefault("menus", {})
            for unit, menu_id in source["menus"].items():
                held.setdefault(unit, menu_id)
            continue
        picks = target.setdefault(kind, [])
        have = {_pick_key(lib, kind, p) for p in picks}
        for pick in source[kind]:
            if "page" not in pick and (key := _pick_key(lib, kind, pick)) not in have:
                picks.append(copy.deepcopy(pick))
                have.add(key)
    return _change(library, lib)


def move_picks(
    library: Mapping[str, Any],
    source: str,
    target: str,
    kinds: Iterable[str],
    *,
    device_kind: str,
    may_take: Callable[[list[str]], bool] | None = None,
    owner_name: str | None = None,
) -> Given:
    """Carry ``source``'s picks of ``kinds`` (the kinds whose record moved
    whole) to ``target`` in place of its own, then forget ``source``. The ids
    renamed for ``source`` go to ``target`` too, beside its own (its own win),
    since its records now hold them. ``device_kind`` is the target's: where
    the source was of the other family, the target gets the pages as
    :func:`give_pages` gives them, each in its place in the order, and the
    source's own stay in the library. So do an iPad's when the target is none
    (``stayed``)."""
    kinds = list(kinds)
    for kind in kinds:
        _check_kind(kind)
    _check_device_kind(device_kind)
    lib = copy.deepcopy(dict(library))
    held = lib["picks"].pop(source, {})
    for kind in kinds:
        if kind in held:
            lib["picks"].setdefault(target, {})[kind] = held[kind]
    lib["hashes"].pop(source, None)
    lib.get("revisions", {}).pop(source, None)
    moved = lib.get("renames", {}).pop(source, None)
    if moved:
        mine = held_renames(lib, target)
        lib["renames"][target] = {kind: {**moved.get(kind, {}), **mine[kind]} for kind in LIST_KEYS}
    renamed: dict[str, str] = {}
    picks = lib["picks"].get(target, {}).get("pages", []) if "pages" in kinds else []
    whole = len(picks)
    picks[:] = [
        pick for pick in picks if "page" in pick or not _stays_on_ipad(lib, pick["id"], device_kind)
    ]
    stayed = whole - len(picks)
    for pick in picks:
        if "page" not in pick:
            pick["id"] = _page_for_owner(lib, target, device_kind, pick["id"], may_take, renamed)
    added = [page_id_of_item(lib, pick["id"]) for pick in picks if "page" not in pick]
    for old, new in renamed.items():
        lib = _repointed(lib, [target], old, new, {target: owner_name or ""})[0]
    change = _change(library, lib)
    return Given(change.library, change.touched, added, renamed, stayed)


def clear_menus(library: Mapping[str, Any], owner_id: str) -> Change:
    """The library with the owner using no menus, as before its first menu
    pick. The menus stay, and no other owner's records change."""
    lib = copy.deepcopy(dict(library))
    picks = lib["picks"].get(owner_id)
    if picks is not None:
        picks.pop("menus", None)
        if not picks:
            lib["picks"].pop(owner_id)
    for notes in ("hashes", "revisions"):
        held = lib.get(notes, {}).get(owner_id)
        if held is not None:
            held.pop("menus", None)
            if not held:
                lib[notes].pop(owner_id)
    return _change(library, lib)


def forget(library: Mapping[str, Any], owner_id: str) -> Change:
    """The library without an owner's picks. Its items stay, and no other
    owner's records change."""
    lib = copy.deepcopy(dict(library))
    lib["picks"].pop(owner_id, None)
    for notes in ("hashes", "revisions", "renames"):
        lib.get(notes, {}).pop(owner_id, None)
    return _change(library, lib)
