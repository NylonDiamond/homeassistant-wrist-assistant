"""Rows of tiles whose looks and sizes are chosen together: what the
ready-made pages of live tiles are laid with.

- :class:`Thing` is one thing of a row and the looks it can have;
  :func:`thing` makes one of a device, :func:`free` one with no single device.
- :func:`rows_of` puts things in as few full rows as they stand well in.
- :func:`settle` is for a whole page: a tile that took the Modern look
  (``Maker.modern``) stands at a size that look was drawn for, and nothing is
  on the page twice.

Pure, so it is tested without Home Assistant.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Mapping, Sequence
from dataclasses import dataclass
from functools import lru_cache
from itertools import combinations
from typing import Any

from .live_home import Row
from .live_page_maker import Band, Maker, Tile
from .live_tiles import (
    DRESS_KEY,
    FACES,
    ID_PREFIX,
    LIVE_CONTROL,
    LIVE_KEY,
    face_fits,
    first_face,
    size_fits,
)

Size = tuple[int, int]
_COLS = (3, 4, 5, 6, 7, 8, 9, 12)
_ROWS = range(1, 13)
_PLAYER = {"iphone": ((12, 2),), "watch": ((12, 3),)}


@dataclass(frozen=True)
class Thing:
    """One thing of a row: the looks it can have, the best first, the sizes
    the page wants the first of them at, and what makes the tile. One in a
    style is drawn plainly by it, at any size (``dressed``)."""

    faces: tuple[str, ...]
    make: Callable[[str], Tile]
    like: tuple[Size, ...] = ()
    dressed: bool = False


def drawn_sizes(face: str, kind: str) -> tuple[Size, ...]:
    """The sizes a look was drawn for, on this kind of device."""
    if face == "player":
        return _PLAYER[kind]
    if face not in FACES:
        return ()
    return tuple((cols, rows) for cols, rows in FACES[face]["size"][kind]["drawn"])


def stands_well(face: str, kind: str, cols: int, rows: int) -> bool:
    """Whether a look was drawn for this size, or for one a row lower: a
    little more room than it needs is what lets two tiles stand side by side."""
    drawn = drawn_sizes(face, kind)
    return (cols, rows) in drawn or (cols, rows - 1) in drawn


@lru_cache(maxsize=1024)
def _sizes(faces: tuple[str, ...], like: tuple[Size, ...], dressed: bool, kind: str) -> dict[int, dict[int, tuple[float, str]]]:
    """By height and width what a size costs, and the look at it: nothing for
    the one the page wants, a little for another the look was drawn for, much
    for one it only has room for. A size the page wants that the look was not
    drawn for only says how high the tile should be."""
    out: dict[int, dict[int, tuple[float, str]]] = {}
    for at, face in enumerate(faces):
        player = face == "player"
        drawn = drawn_sizes(face, kind)
        wanted = tuple(size for size in like if dressed or not drawn or size in drawn) if at == 0 else ()
        near = like[0] if at == 0 and like else drawn[0]
        for cols in _COLS:
            for rows in _ROWS:
                size = (cols, rows)
                if player:
                    if size not in drawn and not (dressed and cols >= 6 and rows >= 3 + 2 * (kind != "iphone")):
                        continue
                elif face in FACES and not size_fits(face, kind, cols, rows) or face not in FACES and size not in like:
                    continue
                # A wider tile than the one wanted is a lower one.
                off = abs(rows - near[1] * min(1, near[0] / cols))
                cost = 8 * at + (
                    3 * wanted.index(size) if size in wanted
                    else 5 + off if size in drawn
                    else 6 + off if stands_well(face, kind, cols, rows)
                    else (4 if dressed else 20) + off + abs(cols - near[0])
                )
                best = out.setdefault(rows, {})
                if cols not in best or cost < best[cols][0]:
                    best[cols] = (cost, face)
    return out


def _row(m: Maker, things: Sequence[Thing]) -> tuple[float, int, list[tuple[int, str]]] | None:
    """The best single row of these: its cost, height, and the width and look
    of each."""
    sizes = [_sizes(one.faces, one.like, one.dressed, m.kind) for one in things]
    best: tuple[float, int, list[tuple[int, str]]] | None = None
    for rows in _ROWS:
        ways: dict[int, tuple[float, list[tuple[int, str]]]] = {0: (0, [])}
        for size in sizes:
            more: dict[int, tuple[float, list[tuple[int, str]]]] = {}
            for wide_so_far, (cost, held) in ways.items():
                for cols, (own, face) in size.get(rows, {}).items():
                    total = wide_so_far + cols
                    if total <= 12 and (total not in more or cost + own < more[total][0]):
                        more[total] = (cost + own, [*held, (cols, face)])
            ways = more
        if 12 in ways and (best is None or ways[12][0] < best[0]):
            best = (ways[12][0], rows, ways[12][1])
    return best


def rows_of(m: Maker, *things: Thing | None) -> list[Band]:
    """Those there are of the things in as few rows as they stand well in."""
    here = [one for one in things if one is not None]
    best: tuple[float, list[tuple[Sequence[Thing], int, list[tuple[int, str]]]]] | None = None
    for cuts in (cut for count in range(len(here)) for cut in combinations(range(1, len(here)), count)):
        parts = [here[a:b] for a, b in zip((0, *cuts), (*cuts, len(here)), strict=True)]
        rows = [_row(m, part) for part in parts]
        if any(row is None for row in rows):
            continue
        cost = 5 * len(cuts) + sum(row[0] for row in rows if row is not None)
        if best is None or cost < best[0]:
            best = cost, [(part, row[1], row[2]) for part, row in zip(parts, rows, strict=True) if row is not None]
    return [
        [(cols, [(one.make(face), high)]) for one, (cols, face) in zip(part, places, strict=True)]
        for part, high, places in (best[1] if best else ())
    ]


def dressed(tile: Tile, style: str | None) -> Tile:
    return tile if style is None else {**tile, DRESS_KEY: style}


def thing(
    m: Maker,
    row: Row | None,
    *faces: str,
    phone: Sequence[Size] = (),
    watch: Sequence[Size] = (),
    label: str | None = None,
    roles: Mapping[str, Any] | None = None,
    options: Mapping[str, Any] | None = None,
    in_room: bool = True,
    style: str | None = None,
) -> Thing | None:
    """A thing of the home with the first of the looks it can have. ``roles``
    and ``options`` are of the first look. An older look with nothing Modern
    for this thing comes after the others that fit."""
    if row is None:
        return None
    fits: dict[str, str] = {}
    for face in faces:
        if face == "player":
            fits.setdefault(face, face)
        elif face_fits(face, row):
            fits.setdefault(m.modern(face, row), face)
    if not fits:
        own = first_face(row, subjects=False)
        if own is None:
            return None
        fits = {m.modern(own, row): own}
    found = sorted(fits, key=m.is_older)

    def make(face: str) -> Tile:
        if face == "player":
            tile = m.player(row, in_room)
            assert tile is not None
            if label is not None:
                tile["customLabel"] = label
        else:
            own = fits[face] == faces[0]
            tile = m.entity(face, row, label, roles if own else None, options if own else None, in_room)
        return dressed(tile, style)

    like = tuple(phone if m.phone else watch) if fits[found[0]] == faces[0] else ()
    return Thing(tuple(found), make, like, style is not None)


def free(
    m: Maker, face: str, make: Callable[[], Tile | None], phone: Sequence[Size] = (), watch: Sequence[Size] = (),
    style: str | None = None,
) -> Thing:
    """A tile with no single entity."""
    return Thing((m.modern(face),), lambda _face: dressed(make() or {}, style), tuple(phone if m.phone else watch), style is not None)


def look_of(m: Maker, tile: Tile) -> str:
    """The look of a tile of the page: a live one that is its device's first
    look does not write it. Empty for a plain button."""
    if tile.get("tileControl") == "player":
        return "player"
    if tile.get("tileControl") != LIVE_CONTROL:
        return ""
    entity_id = tile["entityId"]
    held = tile.get(LIVE_KEY, {}).get("face")
    return held or first_face(m.home.by_id.get(entity_id, {"id": entity_id})) or ""


def whole(m: Maker, tile: Tile | None, *like: Size) -> Thing | None:
    """A tile that is made already, at the size nearest to the ones wanted."""
    return None if tile is None else Thing((look_of(m, tile),), lambda _face: tile, like)


def big_room(m: Maker, area_id: str) -> Thing | None:
    """A whole room as the big tile of its page."""
    return whole(m, m.room(area_id), *(((12, 8), (12, 5)) if m.phone else ((12, 9), (12, 5))))


# ── a whole page ─────────────────────────────────────────────────────────


def _said(m: Maker, tile: Tile) -> tuple[Any, ...] | None:
    """What a live tile shows, to find the same one again."""
    look = look_of(m, tile)
    if not look or look == "head":
        return None
    live = tile.get(LIVE_KEY, {})
    entity_id = "" if tile["entityId"].startswith(ID_PREFIX) else tile["entityId"]
    return look, entity_id, repr(live.get("with")), repr(live.get("set")), tile.get("customLabel") if not entity_id else ""


def _is_off(m: Maker, tile: Tile, cols: int, rows: int) -> bool:
    """Whether a tile that took the Modern look is at a size it has no
    drawing for."""
    face = look_of(m, tile)
    return (tile["entityId"], face) in m.swapped and not stands_well(face, m.kind, cols, rows)


def settle(m: Maker, bands: Iterable[Band]) -> list[Band]:
    """The rows of a page made for the older looks, with the Modern ones in
    them: laid again where a look would stand at a size it was not drawn for,
    and closed where two older looks became the same tile."""
    seen: set[tuple[Any, ...]] = set()
    out: list[Band] = []
    for band in bands:
        again = False
        kept: list[tuple[int, Tile, int]] = []
        for cols, tiles in band:
            for tile, rows in tiles:
                said = _said(m, tile)
                if said is not None and said in seen:
                    again = True
                    continue
                if said is not None:
                    seen.add(said)
                again = again or _is_off(m, tile, cols, rows)
                kept.append((cols, tile, rows))
        if not again:
            out.append(band)
            continue
        out += rows_of(m, *(whole(m, tile, (cols, rows), (12, rows)) for cols, tile, rows in kept))
    return out
