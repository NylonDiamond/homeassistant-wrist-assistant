"""Tile marks: a count, or a "done", that no entity of the home holds.

Glasses of water today, walks this week, the bins that are out (app repo
``docs/more_tiles_plan_2026-12.md``). The home keeps them, so every device in
it sees the same one. The key says what a mark is and when it starts again:

- ``count:day:water`` at midnight, ``count:week:walks`` on Monday and
  ``count:never:books`` only when somebody sets it back;
- ``done:2026-12-25:recycling`` is done for that date. It is kept, and may still
  be set, for :data:`DONE_DAYS` days after it.

Midnight is the one of Home Assistant's own time zone, so a phone on a trip
reads the same count as the watch at home. The last part is the tile's name in
lower case words with ``-`` between, at most :data:`MAX_SLUG` letters.

The signed ops ``tile_mark_get``, ``tile_mark_set`` and ``tile_marks_get``
answer :func:`_reply`. A mark that started again, or that nobody set yet, is 0
and not done, with no time. A count has the times of its last :data:`MAX_TIMES`
steps up, so ``back`` can take the last one back. Storage is one file, made on the first set; one that is missing or
damaged starts empty rather than failing setup.
"""

from __future__ import annotations

from collections.abc import Mapping
from datetime import date, timedelta
import logging
import re
import unicodedata
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import TILE_MARKS_STORAGE_KEY, TILE_MARKS_STORAGE_VERSION

_LOGGER = logging.getLogger(__name__)

_SAVE_DEBOUNCE_SECONDS = 1

# Far more than one home counts. The oldest go, so a full file never refuses.
MAX_MARKS = 300
MAX_COUNT = 999
# The steps up that are remembered, and how many marks one ask may name.
MAX_TIMES = 10
MAX_ASKED = 100
DONE_DAYS = 8
MAX_SLUG = 60
# The same name in code points: a letter of some languages is several.
_MAX_KEY_CHARS = 400

_COUNT = re.compile(r"count:(day|week|never):([^:]+)")
_DONE = re.compile(r"done:(\d{4}-\d{2}-\d{2}):([^:]+)", re.ASCII)
# Zero width joiners stand inside the words of some languages.
_JOINERS = "\u200c\u200d"
_CHANGES = ("by", "n", "on", "back")


class TileMarkError(Exception):
    """A refusal; ``code`` is the stable machine-readable reason."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def _inside(letter: str) -> bool:
    """Whether a character only goes with the letter before it."""
    return letter in _JOINERS or unicodedata.category(letter)[0] == "M"


def _is_slug(text: str) -> bool:
    if text != text.lower() or sum(not _inside(letter) for letter in text) > MAX_SLUG:
        return False
    words = text.split("-")
    # A name that was cut at the limit may end with the line.
    if len(words) > 1 and not words[-1]:
        words.pop()
    return all(
        word and word[0].isalnum() and all(letter.isalnum() or _inside(letter) for letter in word)
        for word in words
    )


def _checked(raw: Any) -> tuple[str, str | date]:
    """A key and what makes it start again: ``day``, ``week``, ``never`` or
    the date it is done for."""
    if isinstance(raw, str) and len(raw) <= _MAX_KEY_CHARS:
        # The same letters written two ways are one name.
        key = unicodedata.normalize("NFC", raw)
        if (found := _COUNT.fullmatch(key)) and _is_slug(found[2]):
            return key, found[1]
        if (found := _DONE.fullmatch(key)) and _is_slug(found[2]):
            try:
                return key, date.fromisoformat(found[1])
            except ValueError:
                pass
    raise TileMarkError("invalid", "entity_id must be count:day:name, count:week:name, count:never:name or done:date:name")


def _whole(raw: Any) -> int | None:
    """A whole number, also one written as 1.0."""
    if isinstance(raw, bool) or not isinstance(raw, int | float):
        return None
    return int(raw) if raw == raw and abs(raw) < 1e12 and raw == int(raw) else None


def _is_over(every: str | date, at: int, today: date) -> bool:
    """Whether a mark set at ``at`` started again since. A clock that went
    back does not start one again."""
    if isinstance(every, date):
        return today > every + timedelta(days=DONE_DAYS)
    if every == "never":
        return False
    since = today if every == "day" else today - timedelta(days=today.weekday())
    return dt_util.as_local(dt_util.utc_from_timestamp(at)).date() < since


def _reply(mark: Mapping[str, Any] | None) -> dict[str, Any]:
    """``{"n", "on", "at", "times"}``: the count, whether it is done, when it
    was last set as epoch seconds, or None, and when it last went up, the
    newest first."""
    if mark is None:
        return {"n": 0, "on": False, "at": None, "times": []}
    return {**mark, "times": list(mark["times"])}


def _times(raw: Any) -> list[int]:
    """The times of a stored mark. One from before they were kept has none."""
    held = [at for one in raw if (at := _whole(one)) is not None and at >= 0] if isinstance(raw, list) else []
    return held[:MAX_TIMES]


class TileMarks:
    """The home's marks by key, the one set longest ago first."""

    def __init__(self, hass: HomeAssistant) -> None:
        # A debounced save is waiting (see async_shutdown), and whether the
        # entry has unloaded, after which this instance saves nothing.
        self._save_pending = False
        self._closed = False
        self._marks: dict[str, dict[str, Any]] = {}
        self._store: Store = Store(hass, TILE_MARKS_STORAGE_VERSION, TILE_MARKS_STORAGE_KEY)

    async def async_load(self) -> None:
        """Read the marks from disk, less any that is not one."""
        try:
            data = await self._store.async_load()
        except Exception:  # noqa: BLE001 (a damaged file must not fail setup)
            _LOGGER.warning("Could not read the tile marks; starting with none", exc_info=True)
            return
        held = data.get("marks") if isinstance(data, dict) else None
        good = []
        for raw, mark in held.items() if isinstance(held, dict) else ():
            try:
                key, _ = _checked(raw)
            except TileMarkError:
                continue
            if not isinstance(mark, dict):
                continue
            n, on, at = _whole(mark.get("n")), mark.get("on"), _whole(mark.get("at"))
            if n is not None and 0 <= n <= MAX_COUNT and isinstance(on, bool) and at is not None and at >= 0:
                good.append((key, {"n": n, "on": on, "at": at, "times": _times(mark.get("times"))}))
        good.sort(key=lambda one: one[1]["at"])
        self._marks = dict(good)
        self._tidy()

    def _schedule_save(self) -> None:
        if self._closed:
            return
        self._save_pending = True
        self._store.async_delay_save(self._serialize, _SAVE_DEBOUNCE_SECONDS)

    async def async_shutdown(self) -> None:
        """Called on unload: write a save still waiting out its debounce now,
        which cancels the delayed one, and save nothing after."""
        self._closed = True
        if not self._save_pending:
            return
        self._save_pending = False
        await self._store.async_save(self._serialize())

    def _serialize(self) -> dict[str, Any]:
        return {"marks": {key: _reply(mark) for key, mark in self._marks.items()}}

    def _tidy(self) -> None:
        """Drop what started again, and the oldest over the limit."""
        today = dt_util.now().date()
        for key in [key for key, mark in self._marks.items() if _is_over(_checked(key)[1], mark["at"], today)]:
            del self._marks[key]
        while len(self._marks) > MAX_MARKS:
            del self._marks[next(iter(self._marks))]

    def _held(self, key: str, every: str | date) -> dict[str, Any] | None:
        mark = self._marks.get(key)
        return None if mark is None or _is_over(every, mark["at"], dt_util.now().date()) else mark

    def get(self, raw_key: Any) -> dict[str, Any]:
        """What the mark is now."""
        return _reply(self._held(*_checked(raw_key)))

    def get_many(self, raw_keys: Any) -> dict[str, dict[str, Any]]:
        """Several marks, each under the key as it was asked."""
        if not isinstance(raw_keys, list) or not 1 <= len(raw_keys) <= MAX_ASKED:
            raise TileMarkError("invalid", f"entity_ids must be a list of 1 to {MAX_ASKED} keys")
        # Checked first: one that is no key is no key of the answer.
        checked = [(raw, _checked(raw)) for raw in raw_keys]
        return {raw: _reply(self._held(*key)) for raw, key in checked}

    def set(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        """Change one mark and answer it: a count by ``by`` or to ``n``, a done
        mark to ``on``, and ``back`` takes a count's last step up back. A count
        stays between 0 and :data:`MAX_COUNT`. Refused as ``invalid``: another
        key, none or several of the four, one of another kind, and a date that
        is over."""
        key, every = _checked(payload.get("entity_id"))
        asked = [name for name in _CHANGES if payload.get(name) is not None]
        if len(asked) != 1:
            raise TileMarkError("invalid", "send one of by, n, on and back")
        change = asked[0]
        held = self._held(key, every)
        n, on, times = 0, False, list(held["times"]) if held is not None else []
        at = int(dt_util.utcnow().timestamp())
        if isinstance(every, date):
            on = payload["on"] if change == "on" else None  # type: ignore[assignment]
            if not isinstance(on, bool):
                raise TileMarkError("invalid", "a done mark takes on, true or false")
            if _is_over(every, 0, dt_util.now().date()):
                raise TileMarkError("invalid", "that day is over")
        elif change == "back":
            if payload["back"] is not True:
                raise TileMarkError("invalid", "back is true")
            if held is None or held["n"] == 0:
                return _reply(held)
            n, times = held["n"] - 1, times[1:]
            if n == 0:
                del self._marks[key]
                self._schedule_save()
                return _reply(None)
            # As if the last step never was. One whose earlier steps are not
            # known keeps its time, so it starts again when it should.
            at = times[0] if times else held["at"]
        else:
            number = _whole(payload[change]) if change != "on" else None
            if number is None:
                raise TileMarkError("invalid", "a count takes by or n, a whole number")
            before = held["n"] if held is not None else 0
            n = max(0, min(MAX_COUNT, number + (before if change == "by" else 0)))
            if n > before:
                times = [at, *times][:MAX_TIMES]
            elif n == 0:
                times = []
        # Out and in again: the one set last stands last.
        self._marks.pop(key, None)
        mark = {"n": n, "on": on, "at": at, "times": times}
        self._marks[key] = mark
        self._tidy()
        self._schedule_save()
        return _reply(mark)
