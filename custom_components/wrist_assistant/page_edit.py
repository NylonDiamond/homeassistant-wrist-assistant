"""One edit of a page, and putting it on the page as it is by now.

An editor never sends a page. It sends what changed, key by key, each with
the value it started from (app repo ``docs/page_editor_plan_2026-12.md``,
section 4)::

    {"page":   {"set": {"name": "Movie"}, "was": {"name": "TV"}},
     "styles": {"set": {"page": {"color": "#d94f70"}}, "was": {}, "clear": {}},
     "tiles":  [{"id": "...", "set": {...}, "was": {...}, "own": [], "follow": []}],
     "add":    [{tile}], "remove": [{"id": "..."}]}

So two people can change one page at once. A key nobody else touched takes
the new value. A key both changed takes the new value too, and the answer
names what it replaced (a clash), for "Use theirs". Keys that only mean
something together (a place, the lists of ``page_list_units.json``) are
compared as one. A tile that is added again (its answer was lost) keeps what
somebody gave it since. The rules in words, and the cases that hold this file, the
panel and the iPhone app together, are in
``frontend/test/fixtures-pages/edits``.

:func:`read_edit` checks what an editor sent and :func:`apply_edit` puts it
on a page. Both are pure, with no Home Assistant import, and never change what
they are given. ``page`` is the library's raw page, with ``styles`` and
``own``.
"""

from __future__ import annotations

import copy
import json
from bisect import insort
from collections.abc import Collection, Iterable, Mapping
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, NamedTuple

from .page_keys import (
    PAGE_KEYS,
    REQUIRED_TILE_DEFAULTS,
    TILE_KEYS,
    is_number,
    is_uuid,
    values_fault,
    with_required,
)
from .page_styles import KEYS as STYLE_KEYS
from .page_styles import OWN_KEY, STYLES_KEY, own_keys, same_json, with_key

# Never set by an edit: the page's own identity and tiles, its looks (which
# have their own part of an edit), what each device keeps for itself, and the
# columns, which come from the kind of the page.
RESERVED_PAGE_KEYS = frozenset(
    {"id", "items", "screens", "styles", "isSystemPage", "isHidden", "linkId", "columns"}
)
_RESERVED_TILE_KEYS = frozenset({"id", OWN_KEY})
# Lists in one edit. A page holds far fewer tiles.
MAX_TILES = 500
MAX_KEYS = 500

_LISTS: dict[str, Any] = json.loads(
    (Path(__file__).parent / "page_list_units.json").read_text(encoding="utf-8")
)
PLACE_KEYS: tuple[str, ...] = tuple(_LISTS["place"])
_SLIDE_MAPS = frozenset(_LISTS["slides"]["maps"])
# The keys that are compared as one, and the ones that go along with them
# without calling for the rest by themselves.
_UNITS: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...] = (
    (PLACE_KEYS, ()),
    *(
        ((unit["ids"], *(key for key, _ in unit["parallel"]), *unit["keyed"]), tuple(unit["with"]))
        for unit in _LISTS["lists"]
    ),
    (tuple(_LISTS["slides"]["maps"]), ()),
)


class EditError(ValueError):
    """An edit that cannot be put on any page. The text says why."""


class Change(NamedTuple):
    """Keys with their new values, and the ones the editor started from.
    ``None`` is no key."""

    set: dict[str, Any]
    was: dict[str, Any]


class LayerChange(NamedTuple):
    """The same for one layer of ``styles``, where ``None`` is a value and a
    key can be taken out."""

    set: dict[str, Any]
    was: dict[str, Any]
    clear: tuple[str, ...]


class TileChange(NamedTuple):
    id: str
    change: Change
    own: tuple[str, ...]
    follow: tuple[str, ...]


@dataclass(frozen=True)
class PageEdit:
    page: Change = field(default_factory=lambda: Change({}, {}))
    # By group, the page's own layer under None.
    styles: dict[str | None, LayerChange] = field(default_factory=dict)
    tiles: tuple[TileChange, ...] = ()
    add: tuple[dict[str, Any], ...] = ()
    remove: tuple[str, ...] = ()


@dataclass(frozen=True)
class EditResult:
    """A page after an edit. ``clashes`` names each value it replaced that
    the editor did not know of: ``{"tile", "keys", "theirs"}``, for the page's
    looks with ``"styles"`` too: ``"page"`` for the whole page's, ``"kinds.<group>"``
    for a group's (there is a group named ``page``, the Go to page tiles). ``gone`` are the
    tiles it changes that are not there any more, ``kept`` the ones it
    removes that somebody changed since, and ``touched`` the ids in upper case
    of those it changed or added."""

    page: dict[str, Any]
    clashes: list[dict[str, Any]]
    gone: list[str]
    kept: list[str]
    touched: frozenset[str]


# ── reading what an editor sent ──────────────────────────────────────────


def _object(value: Any, where: str, allowed: Collection[str] | None = None) -> dict[str, Any]:
    if value is None:
        return {}
    if not isinstance(value, Mapping):
        raise EditError(f"{where} must be an object")
    if len(value) > MAX_KEYS:
        raise EditError(f"{where} has more than {MAX_KEYS} keys")
    if allowed is not None and (more := [key for key in value if key not in allowed]):
        raise EditError(f'{where} has the unknown key "{more[0]}"')
    return dict(value)


def _list(value: Any, where: str) -> list[Any]:
    if value is None:
        return []
    if not isinstance(value, list):
        raise EditError(f"{where} must be a list")
    if len(value) > MAX_TILES:
        raise EditError(f"{where} has more than {MAX_TILES} entries")
    return value


def _names(value: Any, where: str) -> tuple[str, ...]:
    held = _list(value, where)
    for key in held:
        if not isinstance(key, str) or key not in STYLE_KEYS:
            raise EditError(f"{where} names a key no look can hold")
    return tuple(dict.fromkeys(held))


def _tile_id(value: Any, where: str) -> str:
    if not isinstance(value, str) or not value:
        raise EditError(f"{where}.id must be a non-empty string")
    return value


def _refuse_values(keys: Mapping[str, Any], values: Mapping[str, Any], where: str) -> None:
    if (fault := values_fault(keys, values)) is not None:
        raise EditError(f"{where}: {fault}")


def _read_page(value: Any) -> Change:
    held = _object(value, "page", ("set", "was"))
    change = Change(_object(held.get("set"), "page.set"), _object(held.get("was"), "page.was"))
    for key, new in change.set.items():
        if key in RESERVED_PAGE_KEYS:
            raise EditError(f"page.set cannot hold {key}")
        if key == "name" and new is None:
            raise EditError("page.set: name must be text")
    _refuse_values(PAGE_KEYS, change.set, "page.set")
    return change


def _read_styles(value: Any) -> dict[str | None, LayerChange]:
    held = _object(value, "styles", ("set", "was", "clear"))
    parts: dict[str, dict[str | None, Any]] = {}
    for part in ("set", "was", "clear"):
        layers = _object(held.get(part), f"styles.{part}", ("page", "kinds"))
        kinds = _object(layers.get("kinds"), f"styles.{part}.kinds")
        parts[part] = {None: layers.get("page"), **kinds}
    out: dict[str | None, LayerChange] = {}
    for group in dict.fromkeys((*parts["set"], *parts["clear"])):
        where = "page" if group is None else f"kinds.{group}"
        new = _object(parts["set"].get(group), f"styles.set.{where}")
        clear = _names(parts["clear"].get(group), f"styles.clear.{where}")
        if both := [key for key in clear if key in new]:
            raise EditError(f"styles sets and clears {both[0]}")
        _refuse_values(TILE_KEYS, new, f"styles.set.{where}")
        if new or clear:
            was = _object(parts["was"].get(group), f"styles.was.{where}")
            out[group] = LayerChange(new, was, clear)
    return out


def _read_tile(value: Any, where: str) -> TileChange:
    held = _object(value, where, ("id", "set", "was", "own", "follow"))
    tile_id = _tile_id(held.get("id"), where)
    change = Change(_object(held.get("set"), f"{where}.set"), _object(held.get("was"), f"{where}.was"))
    for key, new in change.set.items():
        if key in _RESERVED_TILE_KEYS:
            raise EditError(f"{where}.set cannot hold {key}")
        # A key that must be there is never taken out. One that was not there
        # when a unit was sent whole is no change: it gets its default.
        if new is None and (
            key == "entityId" or (key in REQUIRED_TILE_DEFAULTS and change.was.get(key) is not None)
        ):
            raise EditError(f"{where}.set: {key} cannot be null")
    _refuse_values(TILE_KEYS, change.set, f"{where}.set")
    own = _names(held.get("own"), f"{where}.own")
    follow = _names(held.get("follow"), f"{where}.follow")
    if both := [key for key in own if key in follow]:
        raise EditError(f"{where} keeps and gives up {both[0]}")
    return TileChange(tile_id, change, own, follow)


def _read_new_tile(value: Any, where: str) -> dict[str, Any]:
    held = _object(value, where)
    if not is_uuid(held.get("id")):
        raise EditError(f"{where}.id must be a UUID")
    if not isinstance(held.get("entityId"), str) or not held["entityId"]:
        raise EditError(f"{where}.entityId must be a non-empty string")
    _refuse_values(TILE_KEYS, held, where)
    if OWN_KEY in held:
        held[OWN_KEY] = sorted(_names(held[OWN_KEY], f"{where}.own"))
        if not held[OWN_KEY]:
            del held[OWN_KEY]
    return {key: new for key, new in held.items() if new is not None}


def read_edit(body: Mapping[str, Any]) -> PageEdit:
    """What an editor sent, checked (:class:`EditError`): its shape, that
    each value is one the apps can read, and that no key that must be there is
    taken out. ``body`` is the whole request; the parts of an edit are read
    and the rest is not looked at. A new tile comes back as it was sent, less
    its nulls: the page gives it every key the apps need. What a value holds inside (an arrangement, a design) is checked
    with the page, by the store."""
    edit = PageEdit(
        page=_read_page(body.get("page")),
        styles=_read_styles(body.get("styles")),
        tiles=tuple(
            _read_tile(tile, f"tiles[{at}]")
            for at, tile in enumerate(_list(body.get("tiles"), "tiles"))
        ),
        add=tuple(
            _read_new_tile(tile, f"add[{at}]") for at, tile in enumerate(_list(body.get("add"), "add"))
        ),
        remove=tuple(
            _tile_id(_object(tile, f"remove[{at}]", ("id",)).get("id"), f"remove[{at}]")
            for at, tile in enumerate(_list(body.get("remove"), "remove"))
        ),
    )
    changed = [tile.id.upper() for tile in edit.tiles]
    added = [tile["id"].upper() for tile in edit.add]
    removed = [tile_id.upper() for tile_id in edit.remove]
    named = [*changed, *added, *removed]
    if len(set(named)) != len(named):
        raise EditError("an edit names a tile twice")
    return edit


def read_new_page(value: Any, page_id: str, name: str) -> dict[str, Any]:
    """A new page an editor sent whole, or None for an empty one, under its id
    and name: checked as an edit's parts are, its tiles with every key the
    apps need. What a page keeps for a device or for itself (hidden, a system
    page, the screens of old, its columns) does not come along: whoever stores
    an iPad page writes its ``columns``."""
    held = _object(value, "page")
    page = {
        key: new
        for key, new in held.items()
        if new is not None and (key == STYLES_KEY or key not in RESERVED_PAGE_KEYS)
    }
    _refuse_values(PAGE_KEYS, page, "page")
    if STYLES_KEY in page:
        # Read as the change that would make it, for its values.
        _read_styles({"set": page[STYLES_KEY]})
    page["id"], page["name"] = page_id, name
    page["items"] = [
        with_required(_read_new_tile(tile, f"page.items[{at}]"))
        for at, tile in enumerate(_list(held.get("items"), "page.items"))
    ]
    return dict(sorted(page.items()))


# ── putting it on a page ─────────────────────────────────────────────────


def _same(key: str, a: Any, b: Any) -> bool:
    """Whether two values of one key are the same. A slide map is a set of
    (direction, value) pairs: older copies hold them in any order."""
    if key in _SLIDE_MAPS:
        a, b = (dict(zip(m[::2], m[1::2], strict=True)) if _is_slides(m) else m for m in (a, b))
    return same_json(a, b)


def _is_slides(value: Any) -> bool:
    return (
        isinstance(value, list)
        and len(value) % 2 == 0
        and all(isinstance(way, str) for way in value[::2])
        and len(set(value[::2])) * 2 == len(value)
    )


def _put(held: dict[str, Any], key: str, value: Any) -> dict[str, Any]:
    """``held``, which is the caller's own, with ``key`` set or, for None,
    without it."""
    if value is None:
        held.pop(key, None)
        return held
    return with_key(held, key, copy.deepcopy(value))


def _grouped(change: Change) -> list[tuple[str, ...]]:
    """The keys a change sets, in the units they are compared by. An editor
    sends a unit whole. Of one sent in part only what ``set`` names counts:
    ``was`` is what an editor remembers, checked against nothing, so it is
    never written."""
    left = dict.fromkeys(change.set)
    out: list[tuple[str, ...]] = []
    for keys, along in _UNITS:
        if any(key in left for key in keys):
            mine = tuple(key for key in (*keys, *along) if key in left)
            out.append(mine)
            for key in mine:
                left.pop(key, None)
    return out + [(key,) for key in sorted(left)]


def _apply_tile(
    tile: dict[str, Any], edit: TileChange, clashes: list[dict[str, Any]]
) -> tuple[dict[str, Any], bool]:
    """One tile with its changes, and whether they moved or sized it."""
    placed = False
    new = edit.change.set
    for keys in _grouped(edit.change):
        as_new = all(_same(key, tile.get(key), new[key]) for key in keys)
        if not as_new and not all(_same(key, tile.get(key), edit.change.was.get(key)) for key in keys):
            theirs = {key: copy.deepcopy(tile.get(key)) for key in keys}
            clashes.append({"tile": edit.id, "keys": list(keys), "theirs": theirs})
        for key in keys:
            value = new[key]
            tile = _put(tile, key, REQUIRED_TILE_DEFAULTS.get(key) if value is None else value)
        placed = placed or (not as_new and keys[0] in PLACE_KEYS)
    if edit.own or edit.follow:
        own = {key for key in own_keys(tile) if key not in edit.follow} | set(edit.own)
        tile = _put(tile, OWN_KEY, sorted(own) or None)
    return tile, placed


def _as_change(tile: Mapping[str, Any]) -> TileChange:
    """A tile to add as a change of the one with its id that is there: it
    landed before and its answer was lost, so what is there may hold what
    somebody gave it since. With no ``was``, each key that differs is a clash
    and one the tile to add does not have stays as it is. It says what it has
    of a unit, though: a list without its other half is none of the two."""
    new = {key: value for key, value in tile.items() if key not in _RESERVED_TILE_KEYS}
    for keys, _along in _UNITS:
        if any(key in new for key in keys):
            new.update({key: None for key in keys if key not in new})
    return TileChange(tile["id"], Change(new, {}), tuple(own_keys(tile)), ())


def _apply_styles(
    page: dict[str, Any], edits: Mapping[str | None, LayerChange], clashes: list[dict[str, Any]]
) -> dict[str, Any]:
    """The page with its layers changed. A layer left empty goes, and
    ``styles`` with the last one."""

    def held(value: Any) -> dict[str, Any]:
        return dict(value) if isinstance(value, Mapping) else {}

    styles = held(page.get(STYLES_KEY))
    kinds = held(styles.get("kinds"))
    for group, edit in sorted(edits.items(), key=lambda entry: entry[0] or ""):
        layer = held(styles.get("page") if group is None else kinds.get(group))
        for key in sorted((*edit.set, *edit.clear)):
            # Here no key and ``null`` are two things.
            def equal(there: Mapping[str, Any], other: Mapping[str, Any], key: str = key) -> bool:
                return (key in there) == (key in other) and same_json(there.get(key), other.get(key))

            if not equal(layer, edit.was) and not equal(layer, edit.set):
                clashes.append(
                    {
                        "tile": None,
                        "styles": "page" if group is None else f"kinds.{group}",
                        "keys": [key],
                        "theirs": {key: copy.deepcopy(layer[key])} if key in layer else {},
                    }
                )
            if key in edit.set:
                layer = with_key(layer, key, copy.deepcopy(edit.set[key]))
            else:
                layer.pop(key, None)
        if group is None:
            styles = _put(styles, "page", layer or None)
        else:
            kinds = _put(kinds, group, layer or None)
    styles = _put(styles, "kinds", kinds or None)
    return _put(page, STYLES_KEY, styles or None)


def _id_of(tile: Any) -> str | None:
    """A tile's id as ids are compared: the apps read them in any case."""
    held = tile.get("id") if isinstance(tile, Mapping) else None
    return held.upper() if isinstance(held, str) and held else None


def apply_edit(
    page: Mapping[str, Any], edit: PageEdit, changed: Collection[str] = frozenset()
) -> EditResult:
    """``edit`` on ``page`` as it is now. ``changed`` are the tiles, by id in
    upper case, that somebody changed since the page the editor started from:
    one the edit removes then stays, and is named in ``kept``."""
    out = dict(page)
    clashes: list[dict[str, Any]] = []
    for key in sorted(edit.page.set):
        new, there = edit.page.set[key], out.get(key)
        if not _same(key, there, edit.page.was.get(key)) and not _same(key, there, new):
            clashes.append({"tile": None, "keys": [key], "theirs": {key: copy.deepcopy(there)}})
        out = _put(out, key, new)
    if edit.styles:
        out = _apply_styles(out, edit.styles, clashes)
    if not (edit.tiles or edit.add or edit.remove):
        return EditResult(out, clashes, [], [], frozenset())

    items = list(out["items"]) if isinstance(out.get("items"), list) else []
    index: dict[str, int] = {}
    for at, tile in enumerate(items):
        if (tile_id := _id_of(tile)) is not None:
            index.setdefault(tile_id, at)
    gone: list[str] = []
    kept: list[str] = []
    touched: set[str] = set()
    placed: set[str] = set()
    for change in edit.tiles:
        folded = change.id.upper()
        if folded not in index:
            gone.append(change.id)
            continue
        at = index[folded]
        items[at], moved = _apply_tile(dict(items[at]), change, clashes)
        touched.add(folded)
        if moved:
            placed.add(folded)
    for tile in edit.add:
        folded = tile["id"].upper()
        moved = True
        if folded in index:
            at = index[folded]
            items[at], moved = _apply_tile(dict(items[at]), _as_change(tile), clashes)
        else:
            index[folded] = len(items)
            items.append(with_required(tile))
        touched.add(folded)
        if moved:
            placed.add(folded)
    removed: set[str] = set()
    for tile_id in edit.remove:
        folded = tile_id.upper()
        if folded in index:
            if folded in changed:
                kept.append(tile_id)
            else:
                removed.add(folded)
    items = [tile for tile in items if _id_of(tile) not in removed]
    if placed:
        items = _settled(items, placed)
    out = with_key(out, "items", items)
    return EditResult(out, clashes, gone, kept, frozenset(touched))


# ── tiles on each other ──────────────────────────────────────────────────


class _Place(NamedTuple):
    col: int
    row: int
    cols: int
    rows: int

    def overlaps(self, other: _Place) -> bool:
        return (
            self.col < other.col + other.cols
            and other.col < self.col + self.cols
            and self.row < other.row + other.rows
            and other.row < self.row + self.rows
        )


def _top(place: _Place) -> int:
    return place.row


def _place(tile: Mapping[str, Any]) -> _Place:
    def whole(key: str, least: int) -> int:
        value = tile.get(key)
        if not is_number(value):
            value = REQUIRED_TILE_DEFAULTS[key]
        return int(max(least, min(10_000, value)))

    return _Place(whole("gridCol", 0), whole("gridRow", 0), whole("colSpan", 1), whole("rowSpan", 1))


def _settled(items: Iterable[Any], fixed: Collection[str]) -> list[Any]:
    """The tiles with none under one of ``fixed`` (ids the edit placed): those
    stay, and what they cover goes down, from the top. Tiles that lay on each
    other before, with neither of them moved, are left alone."""
    out = list(items)
    # The tiles nothing may lie under, and with them the ones that stayed,
    # which only a tile that goes down has to pass. That list is by row: a
    # tile that goes down looks at each place in it once, so a page of
    # hundreds of tiles on one spot takes no time either.
    moved: list[_Place] = []
    rest: list[tuple[_Place, int]] = []
    for at, tile in enumerate(out):
        if not isinstance(tile, Mapping):
            continue
        if _id_of(tile) in fixed:
            moved.append(_place(tile))
        else:
            rest.append((_place(tile), at))
    held = sorted(moved, key=_top)
    for start, at in sorted(rest, key=lambda entry: (entry[0].row, entry[0].col, entry[1])):
        now = start
        if any(start.overlaps(wall) for wall in moved):
            for wall in held:
                if wall.row >= now.row + now.rows:
                    break
                if now.overlaps(wall):
                    now = now._replace(row=wall.row + wall.rows)
        insort(held, now, key=_top)
        if now == start:
            continue
        moved.append(now)
        tile = dict(out[at])
        for key, value in zip(PLACE_KEYS, now, strict=True):
            tile = with_key(tile, key, value)
        out[at] = tile
    return out
