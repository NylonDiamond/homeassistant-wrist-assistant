"""The family book: chores, dinners, the baby's day and medicines.

Most homes have no entity for these, so the integration keeps them (app repo
``docs/new_subjects_plan_2026-12.md``, "The family book"). One file for the
home, made on the first change, and what is damaged in it is left out. A file that
cannot be read is no empty book: every ask is ``unavailable`` then and nothing is
saved over it, and it is read again, at an ask and by itself (:data:`READ_AGAIN_S`).
One that is no JSON any more Home Assistant puts aside itself, and says so.

Every change raises :attr:`FamilyBook.rev`, which rides every delta reply with a
body as ``family_book``, and wakes every parked poll: a device that shows such a
tile asks again. The number is the time of the change where it can be, so it
goes up also after a file from a backup, or a power cut before the last save.

All times are unix seconds. All days are ``YYYY-MM-DD`` in Home Assistant's own
time zone, counted as dates, so a day of 23 or 25 hours is one day. A week
starts on Monday, and a weekday is 0 (Monday) to 6 (Sunday).

Who may: everybody paired reads and ticks, and changes dinners, the baby's log
and medicines. Chores, rewards and what a parent looks at only a parent changes:
an administrator of Home Assistant (:class:`Who`). A refusal is a
:class:`BookError` with ``invalid``, ``not_found``, ``not_permitted``, ``full`` or
``unavailable``.

Points: what a tick gave stands on the tick, so taking it back takes exactly
that back, from the child that got it, also after the job was changed. A job has
one tick a day, so it never counts twice. A child that spent points and then
takes a tick back owes them: its balance may be under zero inside, and is said
as 0, or the same tick would give them a second time.

The streak: which jobs a day had is written down once the day is over
(:meth:`FamilyBook._roll`), so a job that is changed or removed later does not
change a day that was. A day with no job, or one that only waits for a parent,
neither counts nor ends it. Days older than :data:`DONE_DAYS` are folded into
one number a child.

Names, logs and medicines are private: nothing here writes one to the log, and
no diagnostics, push, shared page or export reads this file.
"""

from __future__ import annotations

import asyncio
import logging
import re
import secrets
import unicodedata
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from itertools import combinations
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import FAMILY_BOOK_STORAGE_KEY, FAMILY_BOOK_STORAGE_VERSION

_LOGGER = logging.getLogger(__name__)

_SAVE_DEBOUNCE_SECONDS = 1
# How long after a file could not be read it is tried again by itself: soon, then
# at this pace. An ask tries it sooner, but not each one.
READ_AGAIN_S = (30, 300)
READ_AGAIN_AT_ASK_S = 10

MAX_KIDS = 12
MAX_JOBS = 60
MAX_REWARDS = 30
MAX_BABIES = 4
MAX_PEOPLE = 12
MAX_MEDICINES = 60
MAX_TIMES = 12
# A guard, not a budget: 90 days of four babies with 30 marks a day.
MAX_LOG = 12_000
MAX_EXTRAS = 400

MAX_NAME = 40
MAX_TEXT = 120
MAX_NOTE = 400
MAX_POINTS = 1000
MAX_COST = 100_000

# How long ticks can be changed: this week and the seven days before are shown.
DONE_DAYS = 13
UNDO_S = 600
# How long the id of an ask is remembered: the same one again is the same press.
ASKED_S = 600
MAX_REQUEST = 64
# A dinner: how far back one is kept (for the ones written most), how far ahead
# one may stand, and how much one ask may name.
MEAL_BACK_DAYS = 400
MEAL_AHEAD_DAYS = 366
MAX_MEAL_DAYS = 31
OFTEN = 12
# A calendar's event that starts from this hour on is a dinner.
DINNER_HOUR = 15
BABY_DAYS = 90
BABY_HOURS = 48
MAX_BABY_HOURS = 14 * 24
MAX_SPAN_S = 24 * 3600
TAKEN_DAYS = 7
# A dose with no time that is sent again this soon is the same one.
SAME_DOSE_S = 60
# How far ahead of this clock a device's may be.
AHEAD_S = 120

KINDS = ("bottle", "breast", "wet", "dirty", "sleep", "pump", "bath", "medicine")
_WITH_AMOUNT = frozenset({"bottle", "pump", "medicine"})
_WITH_END = frozenset({"sleep", "breast", "pump"})
UNITS = ("ml", "oz", "mg", "g", "drops")
SIDES = ("left", "right")
WHENS = ("morning", "afternoon", "evening")
DINNERS = ("fish", "taco", "pizza", "bowl", "pasta", "burger", "cloche")
FORMS = ("tablet", "capsule", "softgel")

_COLOR = re.compile(r"#?([0-9a-fA-F]{6})")
_ICON = re.compile(r"[A-Za-z0-9._:-]{1,60}")
_PERSON = re.compile(r"person\.[a-z0-9_]{1,200}")
_DAY = re.compile(r"\d{4}-\d{2}-\d{2}", re.ASCII)
_TIME = re.compile(r"([01]\d|2[0-3]):[0-5]\d", re.ASCII)
_ID = re.compile(r"[a-z0-9]{8}")
_LETTERS = "abcdefghjkmnpqrstuvwxyz23456789"


class BookError(Exception):
    """A refusal; ``code`` is the stable machine-readable reason."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(frozen=True)
class Who:
    """Who asks: their name in Home Assistant, and whether they are a parent.
    A device bound to no user is none."""

    name: str = ""
    is_parent: bool = False


async def async_who(hass: HomeAssistant, user_id: str | None) -> Who:
    """The user a device is bound to, read anew at each ask: an administrator
    may be one no longer."""
    user = await hass.auth.async_get_user(user_id) if user_id is not None else None
    if user is None or not user.is_active:
        return Who()
    return Who(_line(user.name)[:MAX_NAME] if isinstance(user.name, str) else "", bool(user.is_admin))


# ── reading what was sent ─────────────────────────────────────────────


def _line(raw: str) -> str:
    """One line of text, without control characters and halves of a letter, which
    no file can hold. The joiners inside an emoji and inside the words of some
    languages stay."""
    return " ".join("".join(" " if unicodedata.category(letter) in ("Cc", "Cs") else letter for letter in raw).split())


def _text(raw: Any, what: str, most: int) -> str:
    text = _line(raw) if isinstance(raw, str) else ""
    if not 1 <= len(text) <= most:
        raise BookError("invalid", f"{what} must be 1 to {most} letters")
    return text


def _number(raw: Any) -> float | None:
    if isinstance(raw, bool) or not isinstance(raw, int | float) or not -1e15 < raw < 1e15:
        return None
    return float(raw)


def _seconds(raw: Any) -> int | None:
    """A time of a stored line, None for one that is none."""
    value = _number(raw)
    return int(value) if value is not None and 0 <= value < 4e9 else None


def _whole(raw: Any, what: str, least: int, most: int) -> int:
    """A whole number, also one written as 1.0, as Swift does."""
    value = _number(raw)
    if value is None or value != int(value) or not least <= value <= most:
        raise BookError("invalid", f"{what} must be a whole number from {least} to {most}")
    return int(value)


def _amount(raw: Any, what: str, *, is_zero_fine: bool = False) -> int | float:
    value = _number(raw)
    if value is None or not (0 <= value if is_zero_fine else 0 < value) or value > 9999:
        raise BookError("invalid", f"{what} must be a number up to 9999")
    value = round(value, 2)
    return int(value) if value == int(value) else value


def _bool(raw: Any, what: str) -> bool:
    if not isinstance(raw, bool):
        raise BookError("invalid", f"{what} must be true or false")
    return raw


def _one_of(raw: Any, what: str, words: tuple[str, ...]) -> str:
    if raw not in words:
        raise BookError("invalid", f"{what} must be one of {', '.join(words)}")
    return raw


def _matching(raw: Any, what: str, pattern: re.Pattern[str]) -> str:
    if not isinstance(raw, str) or pattern.fullmatch(raw) is None:
        raise BookError("invalid", f"{what} is not one")
    return raw


def _color(raw: Any) -> str:
    return "#" + _matching(raw, "color", _COLOR)[-6:].upper()


def _icon(raw: Any) -> str:
    return _matching(raw, "icon", _ICON)


def _person(raw: Any) -> str:
    return _matching(raw, "person", _PERSON)


def _day(raw: Any, what: str = "day") -> date:
    try:
        return date.fromisoformat(_matching(raw, what, _DAY))
    except ValueError:
        raise BookError("invalid", f"{what} must be YYYY-MM-DD") from None


def _weekdays(raw: Any) -> list[int]:
    if not isinstance(raw, list) or not raw or len(raw) > 7:
        raise BookError("invalid", "days must be weekdays, 0 (Monday) to 6 (Sunday)")
    return sorted({_whole(one, "a weekday", 0, 6) for one in raw})


def _times(raw: Any) -> list[str]:
    if not isinstance(raw, list) or len(raw) > MAX_TIMES:
        raise BookError("invalid", f"times must be at most {MAX_TIMES} times of day")
    return sorted({_matching(one, "a time", _TIME) for one in raw})


def _object(raw: Any, what: str) -> Mapping[str, Any]:
    if not isinstance(raw, Mapping):
        raise BookError("invalid", f"{what} must be an object")
    return raw


# What each kind of thing may hold: the key, how it is read, and whether it can
# be taken away with null.
type _Field = tuple[Callable[[Any], Any], bool]

_KID: dict[str, _Field] = {
    "name": (lambda raw: _text(raw, "name", MAX_NAME), False), "color": (_color, False), "person": (_person, True),
}
_JOB: dict[str, _Field] = {
    "name": (lambda raw: _text(raw, "name", MAX_NAME), False), "icon": (_icon, False),
    "points": (lambda raw: _whole(raw, "points", 0, MAX_POINTS), False), "days": (_weekdays, True),
    "once": (lambda raw: _day(raw, "once").isoformat(), True),
    "when": (lambda raw: _one_of(raw, "when", WHENS), True), "check": (lambda raw: _bool(raw, "check"), False),
}
_REWARD: dict[str, _Field] = {
    "name": (lambda raw: _text(raw, "name", MAX_NAME), False), "icon": (_icon, False),
    "cost": (lambda raw: _whole(raw, "cost", 1, MAX_COST), False),
}
_BABY: dict[str, _Field] = {
    "name": (lambda raw: _text(raw, "name", MAX_NAME), False), "born": (lambda raw: _day(raw, "born").isoformat(), True),
}
_WHO: dict[str, _Field] = _KID
_MEDICINE: dict[str, _Field] = {
    "name": (lambda raw: _text(raw, "name", MAX_NAME), False), "dose": (lambda raw: _text(raw, "dose", MAX_NAME), True),
    "times": (_times, False), "days": (_weekdays, True), "as_needed": (lambda raw: _bool(raw, "as_needed"), False),
    "left": (lambda raw: _amount(raw, "left", is_zero_fine=True), True), "full": (lambda raw: _amount(raw, "full"), True),
    "per": (lambda raw: _amount(raw, "per"), False), "form": (lambda raw: _one_of(raw, "form", FORMS), True),
}


def _merged(held: Mapping[str, Any], sent: Mapping[str, Any], fields: Mapping[str, _Field]) -> dict[str, Any]:
    """The thing with what was sent. A key that is not one of its own (its
    points, which a device sends back as it got them) is passed over."""
    out = dict(held)
    for key, (read, is_optional) in fields.items():
        if key not in sent:
            continue
        if sent[key] is None and is_optional:
            out.pop(key, None)
        else:
            out[key] = read(sent[key])
    if "name" not in out:
        raise BookError("invalid", "name is required")
    return out


# ── the book ──────────────────────────────────────────────────────────


class FamilyBook:
    """The home's chores, dinners, babies and medicines."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store: Store = Store(hass, FAMILY_BOOK_STORAGE_VERSION, FAMILY_BOOK_STORAGE_KEY)
        # A debounced save is waiting (see async_shutdown), and whether the
        # entry has unloaded, after which this instance saves nothing.
        self._save_pending = False
        self._closed = False
        self._listeners: list[Callable[[], None]] = []
        # Whether the file was read, or there is none. Else when it was tried last,
        # how often, and the wait for the next try.
        self.is_read = False
        self._tried_at = 0
        self._tries = 0
        self._cancel_read: Callable[[], None] | None = None
        self._reading = asyncio.Lock()
        self._empty()

    def _empty(self) -> None:
        self.rev = 0
        self._kids: dict[str, dict[str, Any]] = {}
        self._jobs: dict[str, dict[str, Any]] = {}
        self._rewards: dict[str, dict[str, Any]] = {}
        # day → job → {"at", "by", "ok", "kid", "p"}: ``p`` the points it gave.
        self._done: dict[str, dict[str, dict[str, Any]]] = {}
        # day → kid → the jobs that day had, for the days that are over.
        self._had: dict[str, dict[str, list[str]]] = {}
        # The last day that is written down in ``_had``.
        self._rolled: str | None = None
        self._meals: dict[str, dict[str, Any]] = {}
        self._babies: dict[str, dict[str, Any]] = {}
        # Each with its ``id`` and its ``baby``, the one that began last last.
        self._log: list[dict[str, Any]] = []
        self._people: dict[str, dict[str, Any]] = {}
        self._medicines: dict[str, dict[str, Any]] = {}
        # day → medicine → time → {"at", "n"}: ``n`` what went off ``left``.
        self._taken: dict[str, dict[str, dict[str, dict[str, Any]]]] = {}
        self._extra: list[dict[str, Any]] = []
        # The id of an ask that must count once → when it came.
        self._asked: dict[str, int] = {}

    # ── the file ──────────────────────────────────────────────────────

    async def async_load(self) -> None:
        """Read the book from disk, less what is damaged. A file that cannot be
        read is left as it is and tried again later."""
        self._tried_at = self._now()
        self._tries += 1
        try:
            data = await self._store.async_load()
            if data is not None and not isinstance(data, dict):
                raise TypeError("the file holds no book")
            self._read(data or {})
        except Exception as err:  # noqa: BLE001 (must not fail setup)
            # Without its text, which may hold a line of the file.
            _LOGGER.warning("Could not read the family book (%s); it is left as it is and read again later", type(err).__name__)
            self._empty()
            self._read_later()
            return
        self.is_read = True

    @callback
    def _read_later(self) -> None:
        if self._closed or self._cancel_read is not None:
            return
        from homeassistant.helpers.event import async_call_later

        async def again(_now: Any) -> None:
            self._cancel_read = None
            await self.async_read_again()

        self._cancel_read = async_call_later(self._hass, READ_AGAIN_S[min(self._tries, len(READ_AGAIN_S)) - 1], again)

    async def async_read_again(self, *, wait: int = 0) -> bool:
        """Whether the book can be used, after another try to read it when it
        could not and the last try is ``wait`` seconds ago."""
        async with self._reading:
            if self.is_read or self._closed or 0 <= self._now() - self._tried_at < wait:
                return self.is_read
            await self.async_load()
            if not self.is_read:
                return False
            if self._cancel_read is not None:
                self._cancel_read()
                self._cancel_read = None
        # Who shows such a tile was told number 0.
        self._tell()
        return True

    def _read(self, data: Mapping[str, Any]) -> None:
        rev = _number(data.get("rev"))
        self.rev = int(rev) if rev is not None and rev >= 0 else 0
        for key, fields, extra in (
            ("kids", _KID, self._load_kid), ("jobs", _JOB, self._load_job), ("rewards", _REWARD, None),
            ("babies", _BABY, None), ("people", _WHO, None), ("medicines", _MEDICINE, self._load_medicine),
        ):
            held: dict[str, dict[str, Any]] = getattr(self, f"_{key}")
            for thing_id, raw in _rows(data.get(key)):
                try:
                    _matching(thing_id, "id", _ID)
                    thing = _merged({}, raw, fields)
                    if extra is not None:
                        extra(thing, raw)
                except BookError:
                    continue
                held[thing_id] = thing
        self._load_chores(data)
        self._load_meals(data)
        self._load_log(data)
        self._load_taken(data)
        for medicine_id, medicine in self._medicines.items():
            medicine.setdefault("since", self._first_dose(medicine_id))
        asked = data.get("asked")
        for request, at in asked.items() if isinstance(asked, dict) else ():
            if isinstance(request, str) and _seconds(at) is not None:
                self._asked[request] = int(at)
        self._roll()

    @staticmethod
    def _load_kid(kid: dict[str, Any], raw: Mapping[str, Any]) -> None:
        kid.setdefault("color", "#4A90D9")
        balance, run = _number(raw.get("balance")), _number(raw.get("run"))
        kid["balance"], kid["run"] = int(balance or 0), max(0, int(run or 0))
        last = raw.get("last")
        if isinstance(last, dict) and _seconds(last.get("at")) is not None and _number(last.get("cost")) is not None:
            kid["last"] = {"reward": str(last.get("reward")), "cost": int(last["cost"]), "at": int(last["at"])}

    def _load_job(self, job: dict[str, Any], raw: Mapping[str, Any]) -> None:
        if not _is_in(raw.get("kid"), self._kids) or ("days" in job) == ("once" in job):
            raise BookError("invalid", "a job of nobody, or of no day")
        job["kid"] = raw["kid"]
        job["since"] = raw["since"] if _is_day(raw.get("since")) else self._today().isoformat()
        for key, start in (("icon", "checkmark"), ("points", 0), ("check", False)):
            job.setdefault(key, start)

    def _load_medicine(self, medicine: dict[str, Any], raw: Mapping[str, Any]) -> None:
        if not _is_in(raw.get("who"), self._people):
            raise BookError("invalid", "a medicine of nobody")
        medicine["who"] = raw["who"]
        if _is_day(raw.get("since")):
            medicine["since"] = raw["since"]
        for key, start in (("times", []), ("as_needed", False), ("per", 1)):
            medicine.setdefault(key, start)
        most = _number(raw.get("most"))
        if most is not None and "left" in medicine:
            medicine["most"] = _tidy(most)
        _keep_most(medicine)

    def _load_chores(self, data: Mapping[str, Any]) -> None:
        rolled = data.get("rolled")
        self._rolled = rolled if _is_day(rolled) else None
        for day, jobs in _rows(data.get("done")):
            for job, tick in _rows(jobs) if _is_day(day) else ():
                at, points = _seconds(tick.get("at")), _number(tick.get("p"))
                if at is None or points is None or not isinstance(tick.get("ok"), bool):
                    continue
                self._done.setdefault(day, {})[job] = {
                    "at": at, "by": str(tick.get("by") or ""), "ok": tick["ok"], "kid": str(tick.get("kid")), "p": int(points),
                }
        for day, kids in _rows(data.get("had")):
            if _is_day(day):
                self._had[day] = {
                    kid: [one for one in jobs if isinstance(one, str)] for kid, jobs in kids.items() if isinstance(jobs, list)
                }

    def _load_meals(self, data: Mapping[str, Any]) -> None:
        for day, raw in _rows(data.get("meals")):
            try:
                if _is_day(day):
                    self._meals[day] = _meal(raw)
            except BookError:
                continue

    def _load_log(self, data: Mapping[str, Any]) -> None:
        log = data.get("log")
        for raw in log if isinstance(log, list) else ():
            if not isinstance(raw, dict) or not _is_in(raw.get("baby"), self._babies) or raw.get("kind") not in KINDS:
                continue
            at, end = _seconds(raw.get("at")), _seconds(raw.get("end"))
            if at is None or not isinstance(raw.get("id"), str):
                continue
            entry = {key: raw[key] for key in ("id", "baby", "kind", "amount", "unit", "side", "by") if raw.get(key) is not None}
            entry["at"] = at
            if end is not None:
                entry["end"] = end
            self._log.append(entry)
        self._log.sort(key=lambda one: one["at"])

    def _load_taken(self, data: Mapping[str, Any]) -> None:
        for day, medicines in _rows(data.get("taken")):
            for medicine, times in _rows(medicines) if _is_day(day) else ():
                for time, dose in _rows(times):
                    at = _seconds(dose.get("at"))
                    if at is not None and _TIME.fullmatch(time):
                        self._taken.setdefault(day, {}).setdefault(medicine, {})[time] = {
                            "at": at, "n": _number(dose.get("n")) or 0,
                        }
        extra = data.get("extra")
        for raw in extra if isinstance(extra, list) else ():
            if isinstance(raw, dict) and isinstance(raw.get("medicine"), str) and _seconds(raw.get("at")) is not None:
                self._extra.append({"medicine": raw["medicine"], "at": int(raw["at"]), "n": _number(raw.get("n")) or 0})

    def _first_dose(self, medicine_id: str) -> str:
        """The first day a medicine from before ``since`` was taken, else today."""
        days = [day for day, medicines in self._taken.items() if medicines.get(medicine_id)]
        days += [_day_of(one["at"]).isoformat() for one in self._extra if one["medicine"] == medicine_id]
        return min(days, default=self._today().isoformat())

    def _serialize(self) -> dict[str, Any]:
        return {
            "rev": self.rev, "kids": self._kids, "jobs": self._jobs, "rewards": self._rewards, "done": self._done,
            "had": self._had, "rolled": self._rolled, "meals": self._meals, "babies": self._babies, "log": self._log,
            "people": self._people, "medicines": self._medicines, "taken": self._taken, "extra": self._extra,
            "asked": self._asked,
        }

    def _schedule_save(self) -> None:
        if self._closed or not self.is_read:
            return
        self._save_pending = True
        self._store.async_delay_save(self._serialize, _SAVE_DEBOUNCE_SECONDS)

    async def async_shutdown(self) -> None:
        """Called on unload: write a save still waiting out its debounce now,
        which cancels the delayed one, and save nothing after."""
        self._closed = True
        if self._cancel_read is not None:
            self._cancel_read()
            self._cancel_read = None
        if not self._save_pending:
            return
        self._save_pending = False
        await self._store.async_save(self._serialize())

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call ``listener`` after any change. Returns the remove."""
        self._listeners.append(listener)

        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    def _changed(self) -> None:
        self.rev = max(self.rev + 1, self._now())
        self._schedule_save()
        self._tell()

    def _tell(self) -> None:
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:  # noqa: BLE001 (one listener never stops the rest)
                _LOGGER.exception("A family book listener failed")

    # ── days ──────────────────────────────────────────────────────────

    def _clock(self) -> dict[str, Any]:
        """What every page begins with: its number, and the day and the time
        zone it goes by."""
        zone = getattr(getattr(self._hass, "config", None), "time_zone", None)
        clock = {"rev": self.rev, "today": self._today().isoformat()}
        return {**clock, "time_zone": zone} if isinstance(zone, str) else clock

    @staticmethod
    def _now() -> int:
        return int(dt_util.utcnow().timestamp())

    @staticmethod
    def _today() -> date:
        return dt_util.now().date()

    def _roll(self) -> None:
        """Write down which jobs the days that are over had, and drop what is
        older than it is kept. Run before anything is read or changed: nothing
        changed since the last time, so the jobs of now are those of then."""
        today = self._today()
        day = _next(date.fromisoformat(self._rolled)) if self._rolled is not None else today
        # A home that was off for long: the days before are over all the same,
        # and nobody ticked anything on them.
        day = max(day, today - timedelta(days=DONE_DAYS + 1))
        while day < today:
            had = {kid: self._jobs_of(kid, day) for kid in self._kids}
            self._had[day.isoformat()] = {kid: jobs for kid, jobs in had.items() if jobs}
            day = _next(day)
        last = (today - timedelta(days=1)).isoformat()
        if self._rolled is None or self._rolled < last:
            self._rolled = last
        self._fold((today - timedelta(days=DONE_DAYS)).isoformat())
        for held, days in ((self._meals, MEAL_BACK_DAYS), (self._taken, TAKEN_DAYS)):
            _drop_before(held, (today - timedelta(days=days)).isoformat())
        now = self._now()
        oldest = now - BABY_DAYS * 86400
        if self._log and self._log[0]["at"] < oldest:
            self._log = [one for one in self._log if one["at"] >= oldest]
        first = today - timedelta(days=TAKEN_DAYS)
        self._extra = [one for one in self._extra if _day_of(one["at"]) >= first]
        self._asked = {request: at for request, at in self._asked.items() if 0 <= now - at < ASKED_S}

    def _fold(self, first: str) -> None:
        """Add the days before ``first`` to each child's own number, and drop
        them and the jobs that were for one of them alone."""
        for day in sorted(day for day in self._had if day < first):
            for kid_id, kid in self._kids.items():
                whole = self._was_whole(kid_id, day)
                if whole is not None:
                    kid["run"] = kid["run"] + 1 if whole else 0
            del self._had[day]
        _drop_before(self._done, first)
        for job_id in [job_id for job_id, job in self._jobs.items() if job.get("once", first) < first]:
            del self._jobs[job_id]

    def _jobs_of(self, kid: str, day: date) -> list[str]:
        return [job_id for job_id, job in self._jobs.items() if job["kid"] == kid and _is_on(job, day)]

    def _was_whole(self, kid: str, day: str, jobs: Iterable[str] | None = None) -> bool | None:
        """Whether every job of the day was done. None with no job, or when the
        only ones that are not wait for a parent."""
        jobs = self._had.get(day, {}).get(kid, []) if jobs is None else jobs
        ticks = [self._done.get(day, {}).get(job) for job in jobs]
        if not ticks:
            return None
        if any(tick is None for tick in ticks):
            return False
        return True if all(tick["ok"] for tick in ticks if tick is not None) else None

    def _streak(self, kid: str) -> int:
        today = self._today()
        # Today counts once it is whole, and does not end it before.
        count = 1 if self._was_whole(kid, today.isoformat(), self._jobs_of(kid, today)) else 0
        for day in sorted((day for day in self._had if day < today.isoformat()), reverse=True):
            whole = self._was_whole(kid, day)
            if whole is False:
                return count
            count += whole is True
        return count + int(self._kids[kid]["run"])

    def ids(self) -> dict[str, list[str]]:
        """Who and what is in the book, by id alone: what a ready-made page asks
        to know whether it has something to show."""
        return {"kids": list(self._kids), "babies": list(self._babies), "medicines": list(self._medicines)}

    # ── chores ────────────────────────────────────────────────────────

    def chores_get(self, who: Who) -> dict[str, Any]:
        self._roll()
        today, now = self._today(), self._now()
        first = (today - timedelta(days=today.weekday() + 7)).isoformat()
        kids = []
        for kid_id, kid in self._kids.items():
            row = {
                "id": kid_id, **{key: kid[key] for key in _KID if key in kid},
                "points": max(0, kid["balance"]), "streak": self._streak(kid_id),
            }
            last = kid.get("last")
            if last is not None and 0 <= now - last["at"] < UNDO_S:
                row["took"] = {"reward": last["reward"], "at": last["at"]}
            kids.append(row)
        done = {
            day: ticks for day in sorted(self._done) if day >= first
            and (ticks := {
                job: {key: tick[key] for key in ("at", "by", "ok")} for job, tick in self._done[day].items() if job in self._jobs
            })
        }
        return {
            **self._clock(), "kids": kids,
            "jobs": [{"id": job_id, **job} for job_id, job in self._jobs.items()], "done": done,
            "rewards": [{"id": reward_id, **reward} for reward_id, reward in self._rewards.items()],
            "waiting": sorted(
                (
                    {"job": job, "day": day, "at": tick["at"]}
                    for day, ticks in self._done.items() for job, tick in ticks.items() if not tick["ok"] and job in self._jobs
                ),
                key=lambda one: one["at"],
            ),
            "is_parent": who.is_parent,
        }

    def _tick(self, payload: Mapping[str, Any]) -> tuple[str, dict[str, Any], str, dict[str, Any] | None]:
        """The job, the day and the tick an ask is about."""
        job_id = payload.get("job")
        job = self._jobs.get(job_id) if isinstance(job_id, str) else None
        if job is None:
            raise BookError("not_found", "no such job")
        today = self._today()
        day = today if payload.get("day") is None else _day(payload["day"])
        if not today - timedelta(days=today.weekday() + 7) <= day <= today:
            raise BookError("invalid", "that day is over, or not here yet")
        return str(job_id), job, day.isoformat(), self._done.get(day.isoformat(), {}).get(str(job_id))

    def _untick(self, job_id: str, day: str, tick: Mapping[str, Any]) -> None:
        self._pay(tick["kid"], -tick["p"])
        del self._done[day][job_id]
        if not self._done[day]:
            del self._done[day]

    def _pay(self, kid_id: str, points: int) -> None:
        kid = self._kids.get(kid_id)
        if kid is not None:
            kid["balance"] += points

    def chore_done(self, payload: Mapping[str, Any], who: Who) -> dict[str, Any]:
        self._roll()
        job_id, job, day, tick = self._tick(payload)
        if _bool(payload.get("on"), "on"):
            is_ok = who.is_parent or not job["check"]
            if tick is None:
                kid = self._whose(job_id, job, day)
                if kid is None:
                    raise BookError("invalid", "that day does not have this job")
                points = job["points"] if is_ok else 0
                self._done.setdefault(day, {})[job_id] = {
                    "at": self._now(), "by": who.name, "ok": is_ok, "kid": kid, "p": points,
                }
                self._pay(kid, points)
                self._changed()
            elif is_ok and not tick["ok"]:
                self._approve(job, tick)
        elif tick is not None:
            self._untick(job_id, day, tick)
            self._changed()
        return self.chores_get(who)

    def _whose(self, job_id: str, job: Mapping[str, Any], day: str) -> str | None:
        """Whose job it was on that day, None when it was nobody's. One whose
        weekdays changed since may be ticked for its new ones too, which the
        streak does not ask for."""
        had = next((kid for kid, jobs in self._had.get(day, {}).items() if job_id in jobs), None)
        return had or (job["kid"] if _is_on(job, _day(day)) else None)

    def _approve(self, job: Mapping[str, Any], tick: dict[str, Any]) -> None:
        tick["ok"], tick["p"] = True, job["points"]
        self._pay(tick["kid"], tick["p"])
        self._changed()

    def chore_check(self, payload: Mapping[str, Any], who: Who) -> dict[str, Any]:
        _only_parent(who)
        self._roll()
        is_ok = _bool(payload.get("ok"), "ok")
        job_id, job, day, tick = self._tick(payload)
        if tick is None:
            raise BookError("not_found", "nobody did that job on that day")
        if not is_ok:
            # Not yet: it is to do again.
            self._untick(job_id, day, tick)
            self._changed()
        elif not tick["ok"]:
            self._approve(job, tick)
        return self.chores_get(who)

    def _kid(self, raw: Any) -> dict[str, Any]:
        kid = self._kids.get(raw) if isinstance(raw, str) else None
        if kid is None:
            raise BookError("not_found", "no such child")
        return kid

    def reward_take(self, payload: Mapping[str, Any], who: Who) -> dict[str, Any]:
        _only_parent(who)
        self._roll()
        kid = self._kid(payload.get("kid"))
        request = payload.get("request")
        if request is not None and (not isinstance(request, str) or not 0 < len(request) <= MAX_REQUEST):
            raise BookError("invalid", "request must be an id of the device's own")
        if request in self._asked:
            # The same press, sent again when its answer did not arrive.
            return self.chores_get(who)
        reward_id = payload.get("reward")
        reward = self._rewards.get(reward_id) if isinstance(reward_id, str) else None
        if reward is None:
            raise BookError("not_found", "no such reward")
        if kid["balance"] < reward["cost"]:
            raise BookError("invalid", "not enough points for that")
        kid["balance"] -= reward["cost"]
        kid["last"] = {"reward": reward_id, "cost": reward["cost"], "at": self._now()}
        if request is not None:
            self._asked[request] = self._now()
        self._changed()
        return self.chores_get(who)

    def reward_undo(self, payload: Mapping[str, Any], who: Who) -> dict[str, Any]:
        _only_parent(who)
        self._roll()
        kid = self._kid(payload.get("kid"))
        last = kid.get("last")
        if last is None or not 0 <= self._now() - last["at"] < UNDO_S:
            raise BookError("not_found", "there is no reward to give back")
        kid["balance"] += last["cost"]
        del kid["last"]
        self._changed()
        return self.chores_get(who)

    def chores_edit(self, payload: Mapping[str, Any], who: Who) -> dict[str, Any]:
        _only_parent(who)
        self._roll()
        what, sent, is_gone = _asked(payload, ("kid", "job", "reward"))
        held, most = {"kid": (self._kids, MAX_KIDS), "job": (self._jobs, MAX_JOBS), "reward": (self._rewards, MAX_REWARDS)}[what]
        thing_id, before = _held(held, sent)
        if is_gone:
            self._remove(held, thing_id, before)
            if what == "kid":
                for job_id in [job_id for job_id, job in self._jobs.items() if job["kid"] == thing_id]:
                    del self._jobs[job_id]
                for kids in self._had.values():
                    kids.pop(str(thing_id), None)
            self._changed()
            return self.chores_get(who)
        if what == "kid":
            after = _merged(before or {"color": "#4A90D9", "balance": 0, "run": 0}, sent, _KID)
        elif what == "reward":
            after = _merged(before or {"icon": "gift"}, sent, _REWARD)
            if "cost" not in after:
                raise BookError("invalid", "cost is required")
        else:
            after = self._job(before, sent)
        thing_id = self._put(held, most, thing_id, after)
        return {**self.chores_get(who), "id": thing_id}

    def _job(self, before: Mapping[str, Any] | None, sent: Mapping[str, Any]) -> dict[str, Any]:
        if sent.get("days") is not None and sent.get("once") is not None:
            raise BookError("invalid", "a job has days or once, not both")
        start = {"icon": "checkmark", "points": 0, "check": False, "since": self._today().isoformat()}
        job = _merged(before or start, sent, _JOB)
        # The one that was sent takes the place of the other.
        if sent.get("once") is not None:
            job.pop("days", None)
            if _day(job["once"]) < self._today() and (before or {}).get("once") != job["once"]:
                raise BookError("invalid", "that day is over")
        elif sent.get("days") is not None:
            job.pop("once", None)
        if "days" not in job and "once" not in job:
            job["days"] = list(range(7))
        if before is None or "kid" in sent:
            self._kid(sent.get("kid"))
            job["kid"] = sent["kid"]
        return job

    def _put(self, held: dict[str, dict[str, Any]], most: int, thing_id: str | None, after: dict[str, Any]) -> str:
        """Keep a thing, new or changed, and answer its id."""
        if thing_id is None:
            if len(held) >= most:
                raise BookError("full", f"at most {most} of these")
            thing_id = self._new_id()
        elif held[thing_id] == after:
            return thing_id
        held[thing_id] = after
        self._changed()
        return thing_id

    @staticmethod
    def _remove(held: dict[str, dict[str, Any]], thing_id: str | None, before: Any) -> None:
        if thing_id is None or before is None:
            raise BookError("invalid", "id is required")
        del held[thing_id]

    def _new_id(self) -> str:
        while True:
            made = "".join(secrets.choice(_LETTERS) for _ in range(8))
            if not any(made in held for held in (self._kids, self._jobs, self._rewards, self._babies, self._people, self._medicines)):
                return made

    # ── dinners ───────────────────────────────────────────────────────

    def meal_days(self, payload: Mapping[str, Any]) -> tuple[date, int]:
        """The first day an ask names, and how many."""
        start = self._today() if payload.get("from") is None else _day(payload["from"], "from")
        days = 7 if payload.get("days") is None else _whole(payload["days"], "days", 1, MAX_MEAL_DAYS)
        if abs((start - self._today()).days) > MEAL_BACK_DAYS:
            raise BookError("invalid", "from is too far away")
        return start, days

    def meals_get(self, payload: Mapping[str, Any], planned: Mapping[str, str] | None = None) -> dict[str, Any]:
        """``planned``: a calendar's dinners by day, for the days the book has
        nothing for."""
        self._roll()
        start, count = self.meal_days(payload)
        meals: dict[str, dict[str, Any]] = {}
        for at in range(count):
            day = (start + timedelta(days=at)).isoformat()
            if day in self._meals:
                meals[day] = {**self._meals[day], "from": "book"}
            elif planned and planned.get(day):
                meals[day] = {"text": planned[day], "from": "calendar"}
        return {**self._clock(), "meals": meals, "often": self._often()}

    def _often(self) -> list[str]:
        """The dinners written most, each as it was written last."""
        found: dict[str, tuple[int, str, str]] = {}
        for day in sorted(self._meals):
            text = self._meals[day]["text"]
            key = text.casefold()
            found[key] = (found[key][0] + 1 if key in found else 1, day, text)
        return [text for _, _, text in sorted(found.values(), reverse=True)[:OFTEN]]

    def meal_set(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        self._roll()
        today, day = self._today(), _day(payload.get("day"))
        if not today - timedelta(days=MAX_MEAL_DAYS) <= day <= today + timedelta(days=MEAL_AHEAD_DAYS):
            raise BookError("invalid", "that day is too far away")
        key, text = day.isoformat(), payload.get("text")
        if text is None or (isinstance(text, str) and not _line(text)):
            meal = None
        else:
            meal = _meal(payload)
        if self._meals.get(key) != meal:
            if meal is None:
                del self._meals[key]
            else:
                self._meals[key] = meal
            self._changed()
        return {"rev": self.rev, "day": key, "meal": None if meal is None else {**meal, "from": "book"}}

    # ── the baby ──────────────────────────────────────────────────────

    def _baby(self, raw: Any, *, is_needed: bool) -> str | None:
        """The baby an ask is about: the one it names, or the only one."""
        if raw is None or raw == "":
            if len(self._babies) == 1:
                return next(iter(self._babies))
            if is_needed:
                raise BookError(*(("invalid", "say which baby") if self._babies else ("not_found", "there is no baby yet")))
            return None
        if not _is_in(raw, self._babies):
            raise BookError("not_found", "no such baby")
        return str(raw)

    def baby_get(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        self._roll()
        baby = self._baby(payload.get("baby"), is_needed=False)
        hours = BABY_HOURS if payload.get("hours") is None else _whole(payload["hours"], "hours", 1, MAX_BABY_HOURS)
        since = self._now() - hours * 3600
        log = [
            one for one in reversed(self._log)
            if (baby is None or one["baby"] == baby) and (one["at"] >= since or one.get("end", 0) >= since or _runs(one))
        ]
        return {
            **self._clock(), "babies": [{"id": baby_id, **row} for baby_id, row in self._babies.items()],
            "log": [dict(one) for one in log], "sleeping": next((one["id"] for one in log if _runs(one)), None),
        }

    def _moment(self, raw: Any, what: str) -> int:
        """A time up to now. A device's clock may be a little ahead."""
        value, now = _number(raw), self._now()
        if value is None or not now - BABY_DAYS * 86400 <= value <= now + AHEAD_S:
            raise BookError("invalid", f"{what} must be a time of the last {BABY_DAYS} days")
        return min(int(value), now)

    def _entry(self, before: Mapping[str, Any], sent: Mapping[str, Any], *, is_new: bool = False) -> dict[str, Any]:
        """A line of the log with what was sent, each part only where its kind
        has it."""
        entry, kind = dict(before), before["kind"]
        if sent.get("at") is not None:
            entry["at"] = self._moment(sent["at"], "at")
        for key, kinds, read in (
            ("end", _WITH_END, lambda raw: self._moment(raw, "end")), ("amount", _WITH_AMOUNT, lambda raw: _amount(raw, "amount")),
            ("unit", _WITH_AMOUNT, lambda raw: _one_of(raw, "unit", UNITS)), ("side", {"breast"}, lambda raw: _one_of(raw, "side", SIDES)),
        ):
            if kind not in kinds:
                if sent.get(key) is not None:
                    raise BookError("invalid", f"{kind} has no {key}")
                entry.pop(key, None)
            elif key in sent:
                entry.pop(key, None)
                if sent[key] is not None:
                    entry[key] = read(sent[key])
        if not is_new and _runs(before) and sent.get("end") is not None:
            # Nobody ended it for more than a day. No sleep is that long.
            entry["end"] = min(entry["end"], entry["at"] + MAX_SPAN_S)
        if "end" in entry and not 0 <= entry["end"] - entry["at"] <= MAX_SPAN_S:
            raise BookError("invalid", "end must be up to a day after at")
        return entry

    def baby_add(self, payload: Mapping[str, Any], who: Who) -> dict[str, Any]:
        self._roll()
        baby = self._baby(payload.get("baby"), is_needed=True)
        kind = _one_of(payload.get("kind"), "kind", KINDS)
        entry = self._entry({"id": self._new_id(), "baby": baby, "kind": kind, "at": self._now()}, payload, is_new=True)
        if who.name:
            entry["by"] = who.name
        if len(self._log) >= MAX_LOG:
            raise BookError("full", "the log is full")
        if _runs(entry):
            self._begin_sleep(entry)
        self._log.append(entry)
        self._log.sort(key=lambda one: one["at"])
        self._changed()
        return {**self.baby_get({"baby": payload.get("baby")}), "id": entry["id"]}

    def _begin_sleep(self, entry: dict[str, Any]) -> None:
        """A new sleep ends the one that runs. One that is written down later
        and began before another sleep ended by when that one began."""
        for one in self._log:
            if one["kind"] != "sleep" or one["baby"] != entry["baby"] or one["id"] == entry["id"]:
                continue
            if one["at"] > entry["at"]:
                entry["end"] = min(one["at"], entry["at"] + MAX_SPAN_S, entry.get("end", one["at"]))
            elif _runs(one):
                one["end"] = min(entry["at"], one["at"] + MAX_SPAN_S)

    def _line_of(self, payload: Mapping[str, Any]) -> int:
        for at, one in enumerate(self._log):
            if one["id"] == payload.get("id"):
                return at
        raise BookError("not_found", "no such line in the log")

    def baby_change(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        self._roll()
        at = self._line_of(payload)
        before = self._log[at]
        kind = before["kind"] if payload.get("kind") is None else _one_of(payload["kind"], "kind", KINDS)
        if kind != before["kind"] and "sleep" in (kind, before["kind"]):
            raise BookError("invalid", "a sleep stays a sleep")
        entry = self._entry({**before, "kind": kind}, payload)
        if _runs(entry) and not _runs(before) and any(
            one["kind"] == "sleep" and one["baby"] == entry["baby"] and (one["at"] > entry["at"] or _runs(one))
            for one in self._log if one is not before
        ):
            raise BookError("invalid", "there is a later sleep, or one that runs")
        if entry != before:
            self._log[at] = entry
            self._log.sort(key=lambda one: one["at"])
            self._changed()
        return self.baby_get({"baby": entry["baby"]})

    def baby_remove(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        self._roll()
        gone = self._log.pop(self._line_of(payload))
        self._changed()
        return self.baby_get({"baby": gone["baby"]})

    def baby_edit(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        self._roll()
        _, sent, is_gone = _asked(payload, ("baby",))
        baby_id, before = _held(self._babies, sent)
        if is_gone:
            self._remove(self._babies, baby_id, before)
            self._log = [one for one in self._log if one["baby"] != baby_id]
            self._changed()
            return self.baby_get({})
        after = _merged(before or {}, sent, _BABY)
        if "born" in after and after["born"] > self._today().isoformat():
            raise BookError("invalid", "born must not be ahead")
        baby_id = self._put(self._babies, MAX_BABIES, baby_id, after)
        return {**self.baby_get({}), "id": baby_id}

    # ── medicines ─────────────────────────────────────────────────────

    def medicines_get(self) -> dict[str, Any]:
        self._roll()
        taken = {
            day: rows for day in sorted(self._taken)
            if (rows := {
                medicine: {time: dose["at"] for time, dose in sorted(times.items())}
                for medicine, times in self._taken[day].items() if times and medicine in self._medicines
            })
        }
        return {
            **self._clock(),
            "people": [{"id": person_id, **row} for person_id, row in self._people.items()],
            "medicines": [{"id": medicine_id, **_with_full(row)} for medicine_id, row in self._medicines.items()], "taken": taken,
            "extra": [{"medicine": one["medicine"], "at": one["at"]} for one in self._extra if one["medicine"] in self._medicines],
        }

    def medicine_take(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        self._roll()
        medicine_id = payload.get("medicine")
        medicine = self._medicines.get(medicine_id) if isinstance(medicine_id, str) else None
        if medicine is None:
            raise BookError("not_found", "no such medicine")
        is_on, today = _bool(payload.get("on"), "on"), self._today()
        day = today if payload.get("day") is None else _day(payload["day"])
        if not today - timedelta(days=TAKEN_DAYS) <= day <= today:
            raise BookError("invalid", "that day is over, or not here yet")
        if payload.get("time") is None:
            self._take_extra(str(medicine_id), medicine, day, is_on)
            return self.medicines_get()
        time = _matching(payload["time"], "time", _TIME)
        doses = self._taken.get(day.isoformat(), {}).get(str(medicine_id), {})
        if is_on and time not in doses:
            if time not in medicine["times"] or not _is_on(medicine, day):
                raise BookError("invalid", "that medicine has no such time on that day")
            self._taken.setdefault(day.isoformat(), {}).setdefault(str(medicine_id), {})[time] = {
                "at": self._now(), "n": self._use(medicine),
            }
            self._changed()
        elif not is_on and time in doses:
            self._give_back(medicine, doses.pop(time)["n"])
            self._changed()
        return self.medicines_get()

    def _take_extra(self, medicine_id: str, medicine: dict[str, Any], day: date, is_on: bool) -> None:
        """A dose with no time of its own, or the last one of the day back."""
        now = self._now()
        own = [one for one in self._extra if one["medicine"] == medicine_id and _day_of(one["at"]) == day]
        if is_on:
            if not medicine["as_needed"]:
                raise BookError("invalid", "time is required for that medicine")
            if day != self._today():
                raise BookError("invalid", "a dose with no time is of today")
            if own and 0 <= now - own[-1]["at"] < SAME_DOSE_S:
                return
            if len(self._extra) >= MAX_EXTRAS:
                raise BookError("full", "too many doses in a week")
            self._extra.append({"medicine": medicine_id, "at": now, "n": self._use(medicine)})
        elif own:
            self._extra.remove(own[-1])
            self._give_back(medicine, own[-1]["n"])
        else:
            return
        self._changed()

    @staticmethod
    def _use(medicine: dict[str, Any]) -> int | float:
        """Take one dose off what is left, and answer how much that was."""
        if "left" not in medicine:
            return 0
        used = min(medicine["left"], medicine["per"])
        medicine["left"] = _tidy(medicine["left"] - used)
        return used

    @staticmethod
    def _give_back(medicine: dict[str, Any], used: int | float) -> None:
        if "left" in medicine and used:
            medicine["left"] = _tidy(medicine["left"] + used)
            _keep_most(medicine)

    def medicines_edit(self, payload: Mapping[str, Any]) -> dict[str, Any]:
        self._roll()
        what, sent, is_gone = _asked(payload, ("who", "medicine"))
        held, most = (self._people, MAX_PEOPLE) if what == "who" else (self._medicines, MAX_MEDICINES)
        thing_id, before = _held(held, sent)
        if is_gone:
            self._remove(held, thing_id, before)
            if what == "who":
                for medicine_id in [one for one, row in self._medicines.items() if row["who"] == thing_id]:
                    del self._medicines[medicine_id]
            self._changed()
            return self.medicines_get()
        if what == "who":
            after = _merged(before or {"color": "#4A90D9"}, sent, _WHO)
        else:
            if before is not None and "full" not in before and sent.get("full") == before.get("most"):
                # A device sends a row back as it got it: nobody set this.
                sent = {key: value for key, value in sent.items() if key != "full"}
            start = {"times": [], "as_needed": False, "per": 1, "since": self._today().isoformat()}
            after = _merged(before or start, sent, _MEDICINE)
            _keep_most(after)
            if before is None or "who" in sent:
                if not _is_in(sent.get("who"), self._people):
                    raise BookError("not_found", "no such person")
                after["who"] = sent["who"]
            if after["as_needed"]:
                after["times"] = []
                after.pop("days", None)
            elif not after["times"]:
                raise BookError("invalid", "a medicine has times, or is as_needed")
            if before is not None and thing_id is not None:
                self._move_doses(thing_id, before["times"], after["times"])
        thing_id = self._put(held, most, thing_id, after)
        return {**self.medicines_get(), "id": thing_id}

    def _move_doses(self, medicine_id: str, before: list[str], after: list[str]) -> None:
        """A dose that was taken stays taken when its time is changed. Which new
        time took the place of which old one is read from the times themselves, so
        a dose that is gone never stands for another one of the day."""
        for medicines in self._taken.values():
            doses = medicines.get(medicine_id, {})
            # One that is as needed for a while has no times to compare.
            gone = [time for time in before or sorted(doses) if time not in after]
            moved = _paired(gone, [time for time in after if time not in before])
            for old, new in moved.items():
                if old in doses and new not in doses:
                    doses[new] = doses.pop(old)


# ── small parts ───────────────────────────────────────────────────────


def _only_parent(who: Who) -> None:
    if not who.is_parent:
        raise BookError("not_permitted", "only a parent may do that: an administrator of Home Assistant")


def _asked(payload: Mapping[str, Any], kinds: tuple[str, ...]) -> tuple[str, Mapping[str, Any], bool]:
    """Which one thing an edit is about, what was sent of it, and whether it
    goes."""
    named = [kind for kind in kinds if payload.get(kind) is not None]
    if len(named) != 1:
        raise BookError("invalid", f"send one of {', '.join(kinds)}")
    is_gone = False if payload.get("remove") is None else _bool(payload["remove"], "remove")
    return named[0], _object(payload[named[0]], named[0]), is_gone


def _held(held: Mapping[str, dict[str, Any]], sent: Mapping[str, Any]) -> tuple[str | None, dict[str, Any] | None]:
    """The thing an edit names, or neither for a new one."""
    thing_id = sent.get("id")
    if thing_id is None:
        return None, None
    if not isinstance(thing_id, str) or thing_id not in held:
        raise BookError("not_found", "no such id")
    return thing_id, held[thing_id]


def _meal(raw: Mapping[str, Any]) -> dict[str, Any]:
    meal = {"text": _text(raw.get("text"), "text", MAX_TEXT)}
    if isinstance(raw.get("note"), str) and not _line(raw["note"]):
        raw = {**raw, "note": None}
    if raw.get("note") is not None:
        meal["note"] = _text(raw["note"], "note", MAX_NOTE)
    if raw.get("icon") is not None:
        meal["icon"] = _one_of(raw["icon"], "icon", DINNERS)
    return meal


def _rows(raw: Any) -> list[tuple[str, dict[str, Any]]]:
    """The objects of a stored object, by their key."""
    return [(key, one) for key, one in raw.items() if isinstance(key, str) and isinstance(one, dict)] if isinstance(raw, dict) else []


def _is_in(raw: Any, held: Mapping[str, Any]) -> bool:
    return isinstance(raw, str) and raw in held


def _is_day(raw: Any) -> bool:
    try:
        _day(raw)
    except BookError:
        return False
    return True


def _next(day: date) -> date:
    return day + timedelta(days=1)


def _day_of(at: int) -> date:
    return dt_util.as_local(dt_util.utc_from_timestamp(at)).date()


def _is_on(thing: Mapping[str, Any], day: date) -> bool:
    """Whether a job or a medicine is for that day."""
    if day.isoformat() < thing.get("since", ""):
        return False
    if "once" in thing:
        return thing["once"] == day.isoformat()
    return "days" not in thing or day.weekday() in thing["days"]


def _runs(entry: Mapping[str, Any]) -> bool:
    return entry["kind"] == "sleep" and "end" not in entry


def _keep_most(medicine: dict[str, Any]) -> None:
    """The most it ever held stands in for a ``full`` nobody set."""
    if "left" in medicine:
        medicine["most"] = max(medicine.get("most", 0), medicine["left"])
    else:
        medicine.pop("most", None)


def _with_full(medicine: Mapping[str, Any]) -> dict[str, Any]:
    row = {key: value for key, value in medicine.items() if key != "most"}
    return {"full": medicine["most"], **row} if medicine.get("most") else row


def _minute(time: str) -> int:
    return int(time[:2]) * 60 + int(time[3:])


def _paired(old: list[str], new: list[str]) -> dict[str, str]:
    """Which of the new times of day took the place of which old one: in their
    order, and with more of one kind those that are nearest."""
    few, many = sorted((old, new), key=len)
    nearest = min(
        combinations(many, len(few)),
        key=lambda some: sum(abs(_minute(one) - _minute(other)) for one, other in zip(few, some, strict=True)),
    )
    return dict(zip(few, nearest, strict=True)) if few is old else dict(zip(nearest, few, strict=True))


def _tidy(value: float) -> int | float:
    value = round(value, 2)
    return int(value) if value == int(value) else value


def _drop_before(held: dict[str, Any], first: str) -> None:
    for day in [day for day in held if day < first]:
        del held[day]


# ── a calendar of dinners ─────────────────────────────────────────────


def dinners(events: Iterable[Mapping[str, Any]], first: date, days: int) -> dict[str, str]:
    """A calendar's dinner of each day, by its events as ``calendar.get_events``
    answers them: the first that starts from :data:`DINNER_HOUR` on, else the
    first of the whole day. A breakfast is no dinner."""
    timed: dict[str, tuple[datetime, str]] = {}
    whole: dict[str, str] = {}
    for event in events:
        start, summary = event.get("start"), event.get("summary")
        text = _line(summary)[:MAX_TEXT].strip() if isinstance(summary, str) else ""
        if not text or not isinstance(start, str):
            continue
        if _is_day(start):
            day, end = _day(start), event.get("end")
            until = _day(end) if _is_day(end) else _next(day)
            # Each day of one that goes over several.
            for at in range(max(0, (first - day).days), min((until - day).days, (first - day).days + days)):
                whole.setdefault((day + timedelta(days=at)).isoformat(), text)
            continue
        moment = dt_util.parse_datetime(start)
        if moment is None:
            continue
        moment = dt_util.as_local(moment)
        key = moment.date().isoformat()
        if moment.hour >= DINNER_HOUR and (key not in timed or moment < timed[key][0]):
            timed[key] = (moment, text)
    return {**whole, **{day: text for day, (_, text) in timed.items()}}


async def async_planned(hass: HomeAssistant, entity_id: Any, first: date, days: int, user_id: str | None) -> dict[str, str]:
    """A calendar's dinners, as the user may read them."""
    from homeassistant.auth.permissions.const import POLICY_READ
    from homeassistant.core import Context

    if not isinstance(entity_id, str) or not re.fullmatch(r"calendar\.[a-z0-9_]+", entity_id):
        raise BookError("invalid", "entity_id must be a calendar")
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise BookError("not_permitted", "this user may not read that calendar")
    if hass.states.get(entity_id) is None:
        return {}
    start = dt_util.start_of_local_day(first)
    end = dt_util.start_of_local_day(first + timedelta(days=days))
    try:
        async with asyncio.timeout(10):
            reply = await hass.services.async_call(
                "calendar", "get_events",
                {"entity_id": entity_id, "start_date_time": start.isoformat(), "end_date_time": end.isoformat()},
                blocking=True, return_response=True, context=Context(user_id=user_id),
            )
    except Exception as err:  # noqa: BLE001 (the book's own dinners still show)
        _LOGGER.debug("A calendar of dinners could not be read: %s", type(err).__name__)
        return {}
    own = reply.get(entity_id) if isinstance(reply, dict) else None
    events = own.get("events") if isinstance(own, dict) else None
    return dinners([one for one in events if isinstance(one, dict)] if isinstance(events, list) else [], first, days)


# ── the ops, by name ──────────────────────────────────────────────────


async def _async_meals(book: FamilyBook, payload: Mapping[str, Any], user_id: str | None, hass: HomeAssistant) -> dict[str, Any]:
    planned = None
    if payload.get("entity_id") is not None:
        planned = await async_planned(hass, payload["entity_id"], *book.meal_days(payload), user_id)
    return book.meals_get(payload, planned)


_OPS: dict[str, Callable[[FamilyBook, Mapping[str, Any], Who], dict[str, Any]]] = {
    "chores_get": lambda book, _, who: book.chores_get(who),
    "chore_done": lambda book, payload, who: book.chore_done(payload, who),
    "chore_check": lambda book, payload, who: book.chore_check(payload, who),
    "reward_take": lambda book, payload, who: book.reward_take(payload, who),
    "reward_undo": lambda book, payload, who: book.reward_undo(payload, who),
    "chores_edit": lambda book, payload, who: book.chores_edit(payload, who),
    "meal_set": lambda book, payload, _: book.meal_set(payload),
    "baby_get": lambda book, payload, _: book.baby_get(payload),
    "baby_add": lambda book, payload, who: book.baby_add(payload, who),
    "baby_change": lambda book, payload, _: book.baby_change(payload),
    "baby_remove": lambda book, payload, _: book.baby_remove(payload),
    "baby_edit": lambda book, payload, _: book.baby_edit(payload),
    "medicines_get": lambda book, _payload, _who: book.medicines_get(),
    "medicine_take": lambda book, payload, _: book.medicine_take(payload),
    "medicines_edit": lambda book, payload, _: book.medicines_edit(payload),
}
# Every op of the book, for the signed ops and the panel's WebSocket.
OPS: tuple[str, ...] = (*_OPS, "meals_get")


async def async_run(
    hass: HomeAssistant, book: FamilyBook | None, op: str, payload: Mapping[str, Any], user_id: str | None
) -> dict[str, Any]:
    """Do one op as the user, for a device and for the panel alike."""
    if book is None:
        raise BookError("unavailable", "integration not ready")
    if not book.is_read and not await book.async_read_again(wait=READ_AGAIN_AT_ASK_S):
        raise BookError("unavailable", "the family book could not be read; nothing in it is lost")
    if op == "meals_get":
        return await _async_meals(book, payload, user_id, hass)
    return _OPS[op](book, payload, await async_who(hass, user_id))
