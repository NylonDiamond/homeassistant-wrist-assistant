"""An iPhone page made to fill an iPad: where each of its tiles goes.

An iPad page has 36 columns, as the iPad lies on its side, and about 21 rows
on a screen (app repo ``docs/ipad_plan_2026-12.md``). :func:`fill`:

1. cuts the page, which has 12 columns, in pieces: rows that no tile reaches
   out of. Rows no tile is on close. Everything under one heading is one
   piece, or only what comes right after it on a page with too few headings;
2. shares the pieces, in reading order, over two columns of 18 or three of
   12, so that the longest is short: whichever keeps the tiles nearest to the
   shape they have on the iPhone. A page of one piece is one column of 18;
3. lets each column grow to the last row of the screen, but no tile gets
   higher than one looks good (:data:`_MOST`), so a column may end early. A
   heading stays as it is, and a page longer than the screen scrolls;
4. when that leaves too much of the screen empty (:data:`_FULL`), also tries a
   column of 24 beside one of 12 (:func:`_uneven`): a page that is one large
   thing and a few small ones. Tiles side by side may go under each other in
   the narrow one. Whichever leaves the least empty and pulls the tiles the
   least out of shape is the page.

:func:`share` does 1 and 2 with three columns and no growing, for a page
whose tiles come and go (Right Now), and :func:`stretch` does 3 for a column
somebody laid out by hand (``live_pages_pad.py``).

A place is ``{"col", "row", "colSpan", "rowSpan"}``, and a tile to place has
its ``face`` beside it, or none for a plain button. :func:`pad_items` does it
for stored tiles.

The panel has the same rule (``frontend/src/watch-pages/pad-fill.ts``), and
both run the cases of ``frontend/test/fixtures-pages/copy/pad.json``, whose
README says how to change it. Pure, and imports neither the copies
(``library.py``) nor the ready-made pages, which both use it.
"""

from __future__ import annotations

import copy
import math
from collections.abc import Iterable, Mapping, Sequence
from itertools import combinations_with_replacement
from typing import Any, NamedTuple

from .live_tiles import domain_of, tile_face

PAD_COLUMNS = 36
PAD_ROWS = 21
_PHONE_COLUMNS = 12

# How many times as high a piece gets at most. Picked by eye, with the
# twenty-three ready-made pages and six rooms side by side: a car of 17 rows
# and lights of 16 look worse than a column that ends two rows early.
_MOST = 2.0
# A low piece, of up to 4 rows, has more to give before it looks odd.
_LOW_ROWS = 4
_MOST_LOW = 2.5
# A map and a camera are good at any height.
_PICTURES = frozenset({"map", "camera"})
_MOST_PICTURE = 3.0
# On a page of so little that no column gets to the end of the screen.
_MOST_SHORT = 2.6
# In a column of 24 a tile is twice as wide, so it may be this many times as
# high and is no more out of shape than one of twice the height in 18.
_MOST_WIDE = 8 / 3
# A page that covers less of the screen looks unfinished.
_FULL = 0.92
# How much a tile pulled out of shape weighs beside a screen left empty.
_SHAPE = 0.25
# The next good height of a face that is drawn low: a player of 3 rows is
# neither the line nor the picture, so it stays as it is until it gets 5.
_NEXT_HEIGHT = {"player": 5, "scenes": 4, "cabin": 4, "climate": 6, "alarm": 4, "timer": 4}


class _Tile(NamedTuple):
    """A tile on its way: which one of the page it is, its place, its face."""

    at: int
    col: int
    row: int
    cols: int
    rows: int
    face: str | None


class _Piece(NamedTuple):
    """Rows of a page that no tile reaches out of, counted from 0."""

    rows: int
    tiles: list[_Tile]

    @property
    def is_head(self) -> bool:
        return len(self.tiles) == 1 and self.tiles[0].face == "head"


def _round(value: float) -> int:
    # As JavaScript does. Python's round(4.5) is 4.
    return math.floor(value + 0.5)


def _read(tiles: Iterable[Mapping[str, Any]]) -> list[_Tile]:
    out = []
    for at, tile in enumerate(tiles):
        cols = min(max(tile["colSpan"], 1), _PHONE_COLUMNS)
        col = min(max(tile["col"], 0), _PHONE_COLUMNS - cols)
        out.append(_Tile(at, col, max(tile["row"], 0), cols, max(tile["rowSpan"], 1), tile.get("face")))
    return out


# ── the pieces ───────────────────────────────────────────────────────────


def _cut(tiles: Iterable[_Tile]) -> list[_Piece]:
    """The pieces from the top down, as small as they can be."""
    out: list[_Piece] = []
    end = 0
    for tile in sorted(tiles, key=lambda one: (one.row, one.col, one.at)):
        if not out or tile.row >= end:
            out.append(_Piece(0, []))
            start = end = tile.row
        end = max(end, tile.row + tile.rows)
        out[-1].tiles.append(tile._replace(row=tile.row - start))
        out[-1] = _Piece(end - start, out[-1].tiles)
    return out


def _joined(pieces: Iterable[_Piece]) -> _Piece:
    """Pieces under each other as one."""
    tiles: list[_Tile] = []
    top = 0
    for piece in pieces:
        tiles += [tile._replace(row=tile.row + top) for tile in piece.tiles]
        top += piece.rows
    return _Piece(top, tiles)


def _groups(pieces: Sequence[_Piece], sections: bool) -> list[_Piece]:
    """The pieces that may stand in different columns: a heading keeps the
    piece after it, and with ``sections`` all up to the next heading."""
    out: list[list[_Piece]] = []
    for piece in pieces:
        after_head = bool(out) and out[-1][-1].is_head
        in_section = sections and bool(out) and out[-1][0].is_head and not piece.is_head
        if after_head or in_section:
            out[-1].append(piece)
        else:
            out.append([piece])
    return [_joined(group) for group in out]


def _shared(tiles: Sequence[_Tile], count: int) -> list[_Piece]:
    """The page as at most ``count`` columns in reading order: of all ways
    the one whose longest column is shortest, then the most even one."""
    pieces = _cut(tiles)
    groups = _groups(pieces, sections=True)
    if len(groups) < count:
        groups = _groups(pieces, sections=False)
    count = min(count, len(groups))
    if not count:
        return []
    tops = [0]
    for group in groups:
        tops.append(tops[-1] + group.rows)
    best: tuple[tuple[int, int], list[int]] | None = None
    for inner in combinations_with_replacement(range(len(groups) + 1), count - 1):
        cuts = [0, *inner, len(groups)]
        heights = [tops[b] - tops[a] for a, b in zip(cuts, cuts[1:])]
        score = max(heights), sum(rows * rows for rows in heights)
        if best is None or score < best[0]:
            best = score, cuts
    cuts = best[1]
    return [_joined(groups[a:b]) for a, b in zip(cuts, cuts[1:])]


# ── growing ──────────────────────────────────────────────────────────────


def _most(piece: _Piece, short: bool, wide: bool = False) -> int:
    if all(tile.face in _PICTURES for tile in piece.tiles):
        return _round(piece.rows * _MOST_PICTURE)
    if wide:
        return _round(piece.rows * _MOST_WIDE)
    if short:
        return _round(piece.rows * _MOST_SHORT)
    return _round(piece.rows * (_MOST_LOW if piece.rows <= _LOW_ROWS else _MOST))


def _good(piece: _Piece, rows: int) -> int:
    """The good height of a piece that would get ``rows``: what is drawn low
    stays low, or gets its next good height when it is nearly there."""
    if rows == piece.rows:
        return rows
    nexts = [
        _NEXT_HEIGHT[tile.face] for tile in piece.tiles if tile.rows == piece.rows and tile.face in _NEXT_HEIGHT
    ]
    if all(rows >= least for least in nexts):
        return rows
    return max(nexts) if rows >= max(nexts) - 1 else piece.rows


def _scaled(piece: _Piece, rows: int) -> _Piece:
    by = rows / piece.rows
    tiles = []
    for tile in piece.tiles:
        # Both edges, so that what lay on one line still does.
        top = _round(tile.row * by)
        tiles.append(tile._replace(row=top, rows=_round((tile.row + tile.rows) * by) - top))
    return _Piece(rows, tiles)


def _grown(column: _Piece, rows: int, short: bool, wide: bool = False) -> _Piece:
    """A column whose pieces grow until it is ``rows`` high, or as far as
    each may. A ``wide`` one is 24 columns."""
    pieces = _cut(column.tiles)
    free = [piece for piece in pieces if not piece.is_head]
    want = rows - sum(piece.rows for piece in pieces if piece.is_head)
    # What is only a line gets a little less. In whole numbers: Python adds up
    # fractions more exactly than JavaScript, and a page would differ by a row.
    weights = [piece.rows * (4 if piece.rows < 3 else 5) for piece in free]
    total = sum(weights)
    most = [_most(piece, short, wide) for piece in free]
    high = [
        _good(piece, max(piece.rows, min(_round(weight / total * want), limit)))
        for piece, weight, limit in zip(free, weights, most)
    ]
    left = want - sum(high)
    order = sorted(range(len(free)), key=lambda at: -free[at].rows)
    moved = True
    while left and moved:
        moved = False
        step = 1 if left > 0 else -1
        for at in order:
            to = high[at] + step
            if left and free[at].rows <= to <= most[at] and _good(free[at], to) == to:
                high[at], left, moved = to, left - step, True
    heights = iter(high)
    return _joined(piece if piece.is_head else _scaled(piece, next(heights)) for piece in pieces)


def _placed(count: int, columns: Iterable[_Piece], *widths: int) -> list[dict[str, int]]:
    """The places of the ``count`` tiles of a page, in the page's order, with
    each column as wide as its one of ``widths``, or all as the only one."""
    out: list[dict[str, int]] = [{} for _ in range(count)]
    start = 0
    for place, column in enumerate(columns):
        width = widths[place % len(widths)]
        by = width / _PHONE_COLUMNS
        for tile in column.tiles:
            left, right = _round(tile.col * by), _round((tile.col + tile.cols) * by)
            out[tile.at] = {"col": start + left, "row": tile.row, "colSpan": right - left, "rowSpan": tile.rows}
        start += width
    return out


# ── columns that are not equal ───────────────────────────────────────────


def _loosened(column: _Piece, alone: bool) -> _Piece:
    """A column with less side by side, for one of 12 that has rows to spare: a
    row of two or four that are alike in two rows, or with ``alone`` every tile
    in a row of its own."""
    out: list[_Piece] = []
    for piece in _cut(column.tiles):
        count = len(piece.tiles)
        width = _PHONE_COLUMNS // count
        if count == 1:
            out.append(piece)
        elif alone:
            out += [_Piece(tile.rows, [tile._replace(col=0, row=0, cols=_PHONE_COLUMNS)]) for tile in piece.tiles]
        elif count in (2, 4) and all(tile.cols == width and tile.rows == piece.rows for tile in piece.tiles):
            half = count // 2
            out += [
                _Piece(piece.rows, [
                    tile._replace(col=at * 2 * width, cols=2 * width) for at, tile in enumerate(piece.tiles[start : start + half])
                ])
                for start in (0, half)
            ]
        else:
            out.append(piece)
    return _joined(out)


def _cost(given: Sequence[_Tile], places: Sequence[Mapping[str, int]], columns: int, rows: int) -> int:
    """What is wrong with a page of places that fit the screen: what it leaves
    empty, and how far its tiles are out of shape. In millionths, so that two
    languages find the same page the best."""
    screen = columns * rows
    area = [place["colSpan"] * place["rowSpan"] for place in places]
    bent = 0.0
    for tile, place, cells in zip(given, places, area):
        if tile.face != "head" and tile.face not in _PICTURES:
            bent += cells * abs(math.log(place["rowSpan"] / tile.rows * tile.cols / place["colSpan"]))
    return _round((1 - sum(area) / screen + _SHAPE * bent / screen) * 1_000_000)


def _uneven(given: Sequence[_Tile], rows: int) -> list[list[dict[str, int]]]:
    """The page in every way with a column of 24 and one of 12 after it, as
    far as both fit ``rows``. What comes first on a page is what it is about,
    so that is in the wide one."""
    groups = _groups(_cut(given), sections=False)
    out = []
    for at in range(1, len(groups)):
        wide, side = _joined(groups[:at]), _joined(groups[at:])
        if wide.rows > rows:
            break
        tall = _grown(wide, rows, short=False, wide=True)
        for low in (side, _loosened(side, alone=False), _loosened(side, alone=True)):
            if low.rows > rows:
                continue
            high = _grown(low, rows, short=False)
            if high.rows < rows:
                high = _grown(low, rows, short=True)
            out.append(_placed(len(given), (tall, high), 2 * _PHONE_COLUMNS, _PHONE_COLUMNS))
    return out


# ── what others call ─────────────────────────────────────────────────────


def fill(tiles: Iterable[Mapping[str, Any]], columns: int = PAD_COLUMNS, rows: int = PAD_ROWS) -> list[dict[str, int]]:
    """The places of the tiles of a 12 column page on one of ``columns`` that
    fills ``rows``, in the order given. No tile gets smaller, and none lies on
    another that did not before."""
    given = _read(tiles)
    across = columns // _PHONE_COLUMNS
    best: tuple[float, list[_Piece], int] | None = None
    for count in (max(across - 1, 1), across):
        shared = _shared(given, count)
        if not shared:
            return []
        # One lone column is not as wide as the page.
        width = min(columns // len(shared), _PHONE_COLUMNS * 3 // 2)
        longest = max(column.rows for column in shared) * width / _PHONE_COLUMNS
        off = abs(math.log(rows / longest))
        if best is None or off < best[0]:
            best = off, shared, width
    _, shared, width = best
    grown = [_grown(column, rows, short=False) for column in shared]
    if max(column.rows for column in grown) < rows:
        grown = [_grown(column, rows, short=True) for column in shared]
    out = _placed(len(given), grown, width)
    full = sum(place["colSpan"] * place["rowSpan"] for place in out) / (columns * rows)
    if columns != PAD_COLUMNS or full >= _FULL or max(column.rows for column in grown) > rows:
        return out
    # The first of the best, so the page above when no other is better.
    return min([out, *_uneven(given, rows)], key=lambda places: _cost(given, places, columns, rows))


def share(tiles: Iterable[Mapping[str, Any]], columns: int = PAD_COLUMNS) -> list[dict[str, int]]:
    """The same tiles in columns of 12, each as big as it is."""
    given = _read(tiles)
    return _placed(len(given), _shared(given, columns // _PHONE_COLUMNS), _PHONE_COLUMNS)


def face_of(tile: Mapping[str, Any]) -> str | None:
    """The face of a stored tile, as far as this file asks."""
    if domain_of(tile.get("entityId")) == "divider":
        return "head"
    return "player" if tile.get("tileControl") == "player" else tile_face(tile)


def stretch(tiles: Iterable[Mapping[str, Any]], rows: int) -> list[dict[str, int]]:
    """The places of the tiles of one column of 12 that grows to ``rows``, or
    as far as looks good."""
    given = _read(tiles)
    return _placed(len(given), [_grown(_joined(_cut(given)), rows, short=False)] if given else [], _PHONE_COLUMNS)


def _whole(value: Any, default: int) -> int:
    return int(value) if isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) else default


def comes_and_goes(items: Sequence[Mapping[str, Any]]) -> bool:
    """Whether most tiles of a page are away until something happens (Right
    Now): none of them should grow into a room that is only there while the
    others are gone."""
    return 2 * sum(1 for item in items if item.get("showWhen") or item.get("showWhenTemplate")) > len(items)


def pad_items(items: Iterable[Mapping[str, Any]], *, grow: bool | None = None) -> list[dict[str, Any]]:
    """The tiles of an iPhone page as an iPad page of 36 columns holds them,
    in reading order: made to fill it, or only shared without ``grow`` (when
    that is not said, for a page that :func:`comes_and_goes`)."""
    items = [copy.deepcopy(dict(item)) for item in items]
    if grow is None:
        grow = not comes_and_goes(items)
    given = [
        {
            "col": _whole(item.get("gridCol"), 0), "row": _whole(item.get("gridRow"), 0),
            "colSpan": _whole(item.get("colSpan"), 1), "rowSpan": _whole(item.get("rowSpan"), 1), "face": face_of(item),
        }
        for item in items
    ]
    for item, place in zip(items, fill(given) if grow else share(given)):
        item.update(gridCol=place["col"], gridRow=place["row"], colSpan=place["colSpan"], rowSpan=place["rowSpan"])
    return sorted(items, key=lambda item: (item["gridRow"], item["gridCol"]))
