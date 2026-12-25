"""What an iPad's pages need beside the library (app repo
``docs/ipad_plan_2026-12.md``).

:func:`narrow` puts the tiles of an iPad's page, which has 36 columns, in the
12 of an iPhone's, for a copy. The picture an iPad draws when it is narrow is
the app's own (``Shared/Pad/PadTurn.swift``) and is never stored; a copy is
made once and then changed by hand, so this one only has to be tidy.

Pure, with no Home Assistant import.
"""

from __future__ import annotations

import math
from collections.abc import Mapping, Sequence

Place = Mapping[str, int]

_COLUMNS = 36
_PHONE_COLUMNS = 12
# Where the columns of a page, and of a part of 24, may stand beside each
# other, counted from its left edge, the likeliest first: three of 12, two of
# 18, or a wide part with one of 12 beside it.
_CUTS = {36: ((12, 24), (18,), (12,), (24,)), 24: ((12,),)}
# What a part of this many columns keeps of its height when it gets 12. One
# of 18 keeps all: its tiles are higher than wide then, as on an iPhone.
_HEIGHT_KEPT = {24: 2 / 3, 36: 1 / 2}
# A low part, a row of buttons or a line of text, stays as it is.
_LOW_ROWS = 4


def _round(value: float) -> int:
    # Python's round(4.5) is 4, and two edges on one line must stay on one.
    return math.floor(value + 0.5)


def _uncrossed(tiles: Sequence[Place], left: int, right: int) -> frozenset[int]:
    """Where a part from ``left`` to ``right`` can be cut: no tile reaches
    across. Counted from ``left``."""
    ways = _CUTS.get(right - left, ())
    return frozenset(
        cut
        for way in ways
        for cut in way
        if all(t["col"] >= left + cut or t["col"] + t["colSpan"] <= left + cut for t in tiles)
    )


def _parts(tiles: Sequence[Place], left: int, right: int) -> list[tuple[tuple[int, ...], list[Place]]]:
    """A part of a page from the top down, each piece with the columns it is
    cut at (none for one that cannot be): rows no tile reaches out of, and
    those that can be cut at the same columns together, so that a column with
    another beside it stays whole."""
    ways = _CUTS.get(right - left, ())
    bands: list[list[Place]] = []
    end = 0
    for tile in sorted(tiles, key=lambda t: (t["row"], t["col"])):
        if bands and tile["row"] < end:
            bands[-1].append(tile)
        else:
            bands.append([tile])
        end = max(end, tile["row"] + tile["rowSpan"])
    out: list[tuple[frozenset[int], list[Place]]] = []
    for band in bands:
        cuts = _uncrossed(band, left, right)
        both = out[-1][0] & cuts if out else frozenset()
        if any(set(way) <= both for way in ways):
            out[-1] = both, out[-1][1] + band
        else:
            out.append((cuts, band))
    return [(next((way for way in ways if set(way) <= cuts), ()), band) for cuts, band in out]


def narrow(tiles: Sequence[Place]) -> list[dict[str, int]]:
    """The places of the tiles of a page of 36 columns in 12, in the order
    given: the columns of each part of the page under each other from left to
    right, and a part that is wider than 12 made smaller. Every tile is inside
    the 12 columns."""
    given = [{**tile, "at": at} for at, tile in enumerate(tiles)]
    out: list[dict[str, int]] = [{} for _ in tiles]

    def put(part: Sequence[Place], left: int, right: int, top: int) -> int:
        """One uncut part at ``top``; the row under it."""
        start = min(t["row"] for t in part)
        height = max(t["row"] + t["rowSpan"] for t in part) - start
        across = _PHONE_COLUMNS / (right - left)
        down = 1.0 if height <= _LOW_ROWS else _HEIGHT_KEPT.get(right - left, 1.0)
        for tile in part:
            col = min(_round((tile["col"] - left) * across), _PHONE_COLUMNS - 1)
            end = _round((tile["col"] - left + tile["colSpan"]) * across)
            row = _round((tile["row"] - start) * down)
            last = _round((tile["row"] - start + tile["rowSpan"]) * down)
            out[tile["at"]] = {
                "col": col,
                "row": top + row,
                "colSpan": min(max(end - col, 1), _PHONE_COLUMNS - col),
                "rowSpan": max(last - row, 1),
            }
        return top + max(_round(height * down), 1)

    def lay(part: Sequence[Place], left: int, right: int, top: int) -> int:
        for way, piece in _parts(part, left, right):
            if not way:
                top = put(piece, left, right, top)
                continue
            edges = [left, *(left + cut for cut in way), right]
            for start, end in zip(edges, edges[1:], strict=False):
                if lane := [t for t in piece if start <= t["col"] < end]:
                    top = lay(lane, start, end, top) if end - start > 18 else put(lane, start, end, top)
        return top

    lay(given, 0, _COLUMNS, 0)
    return out
