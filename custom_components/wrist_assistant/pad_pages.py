"""What an iPad's pages need beside the library (app repo
``docs/ipad_plan_2026-12.md``).

:func:`narrow` puts the tiles of an iPad's page, which has 36 columns, in the
12 of an iPhone's, for a copy. The picture an iPad draws when it is narrow is
the app's own (``Shared/Pad/PadTurn.swift``) and is never stored; a copy is
made once and then changed by hand, so this one only has to be tidy.

:func:`without_pad_parts` leaves out what only an iPad draws.

:func:`beside` puts the tiles of two or three iPhone pages in the columns of
one iPad page.

:func:`persons_devices` reads the secret store's entries: which devices are one
person's. What a device is, ``device_platform.py`` says.

Pure, with no Home Assistant import.
"""

from __future__ import annotations

import copy
import math
from collections.abc import Callable, Iterable, Mapping, Sequence
from itertools import pairwise
from typing import Any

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


def _lines(part: Sequence[Place], start: int, down: float) -> dict[int, int]:
    """Where the edges of the tiles of a part lie when it is ``down`` as high,
    by the row each is at. A tile of one row keeps it, and moves on what is
    under it."""
    out: dict[int, int] = {}
    last = 0
    for edge in sorted({t["row"] for t in part} | {t["row"] + t["rowSpan"] for t in part}):
        under = [out[t["row"]] + 1 for t in part if t["row"] + t["rowSpan"] == edge]
        out[edge] = last = max(_round((edge - start) * down), last, *under)
    return out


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
        rows = _lines(part, start, down)
        for tile in part:
            col = min(_round((tile["col"] - left) * across), _PHONE_COLUMNS - 1)
            end = _round((tile["col"] - left + tile["colSpan"]) * across)
            row, last = rows[tile["row"]], rows[tile["row"] + tile["rowSpan"]]
            out[tile["at"]] = {
                "col": col,
                "row": top + row,
                "colSpan": min(max(end - col, 1), _PHONE_COLUMNS - col),
                "rowSpan": last - row,
            }
        return top + rows[start + height]

    def lay(part: Sequence[Place], left: int, right: int, top: int) -> int:
        for way, piece in _parts(part, left, right):
            if not way:
                top = put(piece, left, right, top)
                continue
            edges = [left, *(left + cut for cut in way), right]
            for start, end in pairwise(edges):
                if lane := [t for t in piece if start <= t["col"] < end]:
                    top = lay(lane, start, end, top) if end - start > 18 else put(lane, start, end, top)
        return top

    lay(given, 0, _COLUMNS, 0)
    return out


# The rows a room's own tile and a calendar's have on an iPhone
# (``live-tiles.json``).
_ROOM_ROWS = 5
_CALENDAR_ROWS = 8
# The options of the week board, which a calendar's tile does not have.
_WEEK_KEYS = ("weekView", "weekFrom")


def without_pad_parts(tiles: Sequence[dict[str, Any]]) -> list[dict[str, Any]]:
    """Tiles of an iPad's page as another device can draw them: the live home
    map is the still one, the pane of the room picked on it is the tile of the
    room it starts with, and the week board is the tile of its calendars. Those
    are lower; whoever places the tiles closes the rows under them."""
    out = [{key: value for key, value in tile.items() if key != "homeMapLive"} for tile in tiles]
    for tile in out:
        live = tile.get("live")
        if not isinstance(live, Mapping):
            continue
        options = live.get("set")
        if live.get("face") == "weekboard":
            kept = {key: value for key, value in options.items() if key not in _WEEK_KEYS} if isinstance(options, Mapping) else {}
            tile["live"] = {**{key: value for key, value in live.items() if key != "set"}, "face": "calendar", **({"set": kept} if kept else {})}
            tile["rowSpan"] = min(tile.get("rowSpan", _CALENDAR_ROWS), _CALENDAR_ROWS)
        if live.get("face") != "roompane":
            continue
        area = options.get("area") if isinstance(options, Mapping) else None
        tile["live"] = {"face": "room", **({"set": {"area": area}} if area else {})}
        tile["rowSpan"] = min(tile.get("rowSpan", _ROOM_ROWS), _ROOM_ROWS)
    return out


# ── two or three pages beside each other ─────────────────────────────────


def beside(pages: Sequence[tuple[str, Sequence[dict[str, Any]]]], new_id: Callable[[], str]) -> list[dict[str, Any]]:
    """The tiles of ``pages``, each a name and tiles in their places on 12
    columns, as the columns of an iPad's page, in reading order: three of 12, or
    two of 18. Over each stands its page's name. Only a heading gets lower
    (:func:`_low_headings`), so the page is as long as its longest column."""
    width = _COLUMNS // len(pages)
    out: list[dict[str, Any]] = []
    for at, (name, tiles) in enumerate(pages):
        left = at * width
        out.append({**_heading(name, new_id), "gridCol": left, "gridRow": 0, "colSpan": width, "rowSpan": 1})
        for tile in _low_headings(tiles):
            start, end = (
                math.floor(edge * width / _PHONE_COLUMNS + 0.5)
                for edge in (tile["gridCol"], tile["gridCol"] + tile["colSpan"])
            )
            out.append({**tile, "gridCol": left + start, "colSpan": end - start, "gridRow": tile["gridRow"] + 1})
    out.sort(key=lambda tile: (tile["gridRow"], tile["gridCol"]))
    return out


def _low_headings(tiles: Sequence[dict[str, Any]]) -> list[dict[str, Any]]:
    """The tiles with each heading one row high, as on the ready-made iPad
    pages: an iPhone's has two, which an iPad's rows make an empty line over
    it. What is under it comes up. One with a tile beside it stays."""
    from .live_tiles import domain_of, tile_face

    out = [dict(tile) for tile in tiles]
    for head in out:
        end = head["gridRow"] + head["rowSpan"]
        others = [tile for tile in out if tile is not head]
        if (
            head["rowSpan"] == 1
            or not (domain_of(head.get("entityId")) == "divider" or tile_face(head) == "head")
            or any(tile["gridRow"] < end and tile["gridRow"] + tile["rowSpan"] > head["gridRow"] for tile in others)
        ):
            continue
        for tile in others:
            if tile["gridRow"] >= end:
                tile["gridRow"] -= head["rowSpan"] - 1
        head["rowSpan"] = 1
    return out


def _heading(name: str, new_id: Callable[[], str]) -> dict[str, Any]:
    """A heading as the ready-made pages have (``live_page_maker.Maker.head``),
    which does not say how many are on."""
    from .live_tiles import FACES, ID_PREFIX, live_fields
    from .starter_page import _TILE_KEYS

    entity_id = f"{ID_PREFIX}{new_id()}"
    tile = {
        **copy.deepcopy(_TILE_KEYS),
        "id": new_id(),
        "entityId": entity_id,
        "customLabel": name,
        "icon": FACES["head"]["icon"],
        "color": FACES["head"]["color"].upper(),
        **live_fields("head", {"id": entity_id}, None, {"count": False}),
    }
    return {key: tile[key] for key in sorted(tile)}


# ── whose a device is ────────────────────────────────────────────────────


def persons_devices(entries: Mapping[str, Any], phone_id: str, watch_ids: Iterable[str]) -> list[str]:
    """The devices of the person whose phone or iPad ``phone_id`` is: that one
    first, then their other phones and iPads, then ``watch_ids``, the watches
    ``notifications.phone_watch_ids`` gives it.

    Another phone is theirs only when both are bound to one Home Assistant
    user. A phone bound to nobody, which is what an entry of an old version
    is, has nobody to say so and gets no other phone, an unbound one of the
    same home included: that may be anybody's. A right of an administrator
    makes no device theirs."""
    user_id = getattr(entries.get(phone_id), "user_id", None)
    phones = [
        device_id
        for device_id, entry in sorted(entries.items())
        if user_id
        and device_id != phone_id
        and getattr(entry, "device_kind", None) == "iphone"
        and getattr(entry, "user_id", None) == user_id
    ]
    return list(dict.fromkeys([phone_id, *phones, *watch_ids]))
