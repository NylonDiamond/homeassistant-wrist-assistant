"""Habits: what people here do by hand at about the same time.

"You turn off the porch light around 11 most nights. Want me to do that?" This
file only finds such habits (app repo ``docs/habits_plan_2027-01.md``). It
makes no automation and tells nobody by itself.

**What is kept.** Nothing until an admin turns it on. Then once a night, and once
at the start for the days the recorder still has, each thing people switch is
noted with when it changed, to what, and by whom in one letter: ``p`` a person
through an app, a dashboard or by voice, ``h`` at the thing itself or in its
maker's app or with a remote (an automation that only passes a button on is a
hand, :func:`is_press`), ``a`` an automation, and ``s`` a script or a scene that a person
started. No names and no user ids. ``KEEP_DAYS`` days, in the home's own storage.

**What is a habit.** A thing that a person brings to the same state (off, locked,
closed) within ``WINDOW`` of one time, on most days. What counts is what an
automation at that time would have done (:func:`_try_out`): ``right`` are the
days somebody did it about then, ``wrong`` the days the thing was in use then
and stayed so, and on other days it had nothing to do.

**What is none**, and most changes are that:

- what an automation did, and what changed with it a moment later;
- a thing that only follows others (a group, a switch shown as a light);
- a thing that comes back from being away, or a device that says all it has at
  once (``BURST``), as after a restart;
- a setting of a device, or a thing its owner hid;
- what comes at the very same second of each day, or of each sunset: a schedule
  somewhere else does that already;
- what happens all day long, so also about then;
- what only ends a moment: a door locked again after a few minutes outside
  (``BRIEF``).

What opens, unlocks or disarms is never one (:func:`goal_of`, and
``unattended.py`` for scripts and switches).
"""

from __future__ import annotations

import re
from bisect import bisect_right
from collections import defaultdict
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from statistics import median
from typing import Any

KEEP_DAYS = 56
# Fewer days than this say nothing yet, and an offer needs so many.
LEAST_DAYS = 7
# So many of them when it is about work days or weekends alone.
LEAST_PART = 5
READY_DAYS = 14
# A day with fewer changes by hand than this: nobody was home.
LIVED_IN = 3
# An automation has to be right on so much of the days, two right ones for each
# wrong one taken off.
STRONG = 0.5

WINDOW = 25 * 60
# The times tried, and how exactly a schedule comes back.
STEP = 5 * 60
EXACT_S = 20
# A habit that is turned back this soon was none that day.
STAYS = 20 * 60
# What was on or open for less than this was a moment, not something left so.
BRIEF = 15 * 60
BURST = 4
BURST_S = 10
# What the same kind of thing says so soon after a change came with it.
ECHO_S = 5
TOGETHER_S = 150
# An entity that changes more often in a day is no habit of anybody.
MOST_A_DAY = 60

NOT_KNOWN = frozenset({"unavailable", "unknown", "", None})
BY_HAND = frozenset({"p", "h"})
RUNS = frozenset({"script", "scene"})
SWITCHED = frozenset({"light", "switch", "fan", "input_boolean", "humidifier"})
DOMAINS = SWITCHED | RUNS | {"cover", "lock"}
# Platforms whose things only follow others. A switch shown as a light stands
# for the switch, so there the switch is the one left out (``Thing.follows``).
GROUPS = frozenset({"group"})
DOORS = frozenset({"garage", "gate", "door"})

_COVER = {"closing": "closed", "opening": "open"}
_LOCK = {"locking": "locked", "unlocking": "unlocked"}


@dataclass(frozen=True)
class Thing:
    """What the finder has to know of an entity."""

    name: str
    device_id: str | None = None
    device_class: str | None = None
    # It only shows what others do, or is a setting: never a habit of its own.
    follows: bool = False
    # It may open a door: never offered.
    opens: bool = False


@dataclass(frozen=True)
class Raw:
    """A state as the recorder has it. ``who`` is ``p``, ``a`` or ``s`` when the
    context says so, else ``h``."""

    at: float
    entity_id: str
    state: str | None
    who: str = "h"


@dataclass
class Day:
    """One day: seconds after midnight, for each thing how it began and each
    change ``(at, goal, who)``."""

    day: str
    weekday: int
    sunrise: float | None = None
    sunset: float | None = None
    began: dict[str, str] = field(default_factory=dict)
    changes: dict[str, list[tuple[int, str, str]]] = field(default_factory=dict)

    @property
    def by_hand(self) -> int:
        return sum(1 for rows in self.changes.values() for row in rows if row[2] in BY_HAND)

    def state_at(self, entity_id: str, at: float) -> str | None:
        rows = self.changes.get(entity_id, [])
        found = bisect_right(rows, at, key=lambda row: row[0])
        return rows[found - 1][1] if found else self.began.get(entity_id)


_PRESSED = re.compile(
    r"^(state of (event|input_button|button)\."
    r"|state of sensor\.\w*(action|click|button)"
    r"|mqtt topic .*(action|click|button|remote|dimmer|switch)"
    r"|event '?\w*(zha|hue|deconz|lutron|zwave_js|homekit|button|click|tag_scanned|notification_action)"
    r"|sentence|tag )",
    re.IGNORECASE,
)


def is_press(source: Any) -> bool:
    """Whether what started an automation, in Home Assistant's own words
    (``source`` of ``automation_triggered``), is somebody's finger or voice."""
    return isinstance(source, str) and _PRESSED.search(source.strip()) is not None


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def goal_of(entity_id: str, state: str | None) -> str | None:
    """What a state is as the end of a change, or None when it is no end."""
    if state in NOT_KNOWN:
        return None
    domain = domain_of(entity_id)
    if domain in SWITCHED:
        return state if state in ("on", "off") else None
    if domain == "cover":
        goal = _COVER.get(state, state)
        return goal if goal in ("open", "closed") else None
    if domain == "lock":
        goal = _LOCK.get(state, state)
        return goal if goal in ("locked", "unlocked") else None
    if domain == "script":
        return "run" if state == "on" else None
    if domain == "scene":
        return "run"
    return None


def may_offer(entity_id: str, goal: str, thing: Thing) -> bool:
    """Never what opens, unlocks or starts something that could."""
    if goal == "unlocked" or thing.follows:
        return False
    if goal == "closed" and domain_of(entity_id) == "cover":
        return True
    if goal == "open" and thing.device_class in DOORS:
        return False
    return not thing.opens


# ── a day ─────────────────────────────────────────────────────────────


def sift(rows: Iterable[Raw], things: Mapping[str, Thing], start: float) -> tuple[dict[str, str], dict[str, list[tuple[int, str, str]]]]:
    """A day's states as what they began with and the changes somebody or
    something made, in order."""
    began: dict[str, str] = {}
    now: dict[str, str | None] = {}
    known: list[tuple[float, str, str, str]] = []
    for row in sorted(rows, key=lambda item: item.at):
        thing = things.get(row.entity_id)
        domain = domain_of(row.entity_id)
        if thing is None or thing.follows or domain not in DOMAINS:
            continue
        goal = goal_of(row.entity_id, row.state)
        if domain in RUNS:
            # A scene's state is when it ran last, and a script's is on while it runs.
            if goal is not None and row.at > start and (domain == "script" or now.get(row.entity_id) is not None):
                known.append((row.at, row.entity_id, goal, row.who))
            now[row.entity_id] = row.state if row.state not in NOT_KNOWN else None
            continue
        if goal is None:
            # Away, or on its way: what it comes back as is no change.
            if row.state in NOT_KNOWN:
                now[row.entity_id] = None
            continue
        before = now.get(row.entity_id)
        now[row.entity_id] = goal
        began.setdefault(row.entity_id, goal)
        if before is None or before == goal or row.at <= start:
            continue
        known.append((row.at, row.entity_id, goal, row.who))

    told: dict[str, list[float]] = defaultdict(list)
    for at, entity_id, _goal, who in known:
        device = things[entity_id].device_id
        if who == "h" and device:
            told[device].append(at)

    changes: dict[str, list[tuple[int, str, str]]] = defaultdict(list)
    led: dict[tuple[str, str], tuple[float, str]] = {}
    for at, entity_id, goal, who in known:
        key = (domain_of(entity_id), goal)
        if who == "h":
            device = things[entity_id].device_id
            if device and sum(1 for other in told[device] if abs(other - at) <= BURST_S) > BURST:
                continue
            leader = led.get(key)
            if leader is not None and at - leader[0] <= ECHO_S:
                who = leader[1]
        else:
            led[key] = (at, who)
        changes[entity_id].append((int(at - start), goal, who))
    return began, {entity_id: rows for entity_id, rows in changes.items() if len(rows) <= MOST_A_DAY}


# ── finding ───────────────────────────────────────────────────────────


@dataclass
class Habit:
    """Something done at about one time. ``at`` is seconds after midnight, or
    with ``sun`` after sunrise or sunset."""

    entity_id: str
    goal: str
    at: int
    sun: str | None
    days: str
    of: int
    right: int
    wrong: int
    spread: int
    times: dict[str, int] = field(default_factory=dict)
    with_it: list[tuple[str, str]] = field(default_factory=list)

    @property
    def strength(self) -> float:
        return (self.right - 2 * self.wrong) / self.of if self.of else 0.0


_DAYS = {
    "every": frozenset(range(7)),
    "weekdays": frozenset(range(5)),
    "weekends": frozenset({5, 6}),
}


def _base(day: Day, sun: str | None) -> float | None:
    if sun is None:
        return 0.0
    return day.sunset if sun == "sunset" else day.sunrise


def _hits(days: Sequence[Day], done: Mapping[str, list[int]], center: float, sun: str | None) -> dict[str, int]:
    """For each day the one nearest to ``center``, as seconds after midnight."""
    found: dict[str, int] = {}
    for day in days:
        base = _base(day, sun)
        near = [at for at in done.get(day.day, []) if base is not None and abs(at - base - center) <= WINDOW]
        if near:
            found[day.day] = min(near, key=lambda at: abs(at - base - center))
    return found


def _offsets(days: Sequence[Day], hits: Mapping[str, int], sun: str | None) -> list[float]:
    return [hits[day.day] - base for day in days if day.day in hits and (base := _base(day, sun)) is not None]


def _off(days: Sequence[Day], hits: Mapping[str, int], center: float, sun: str | None) -> float:
    """How far from ``center`` the days are, in the middle."""
    return median(abs(at - center) for at in _offsets(days, hits, sun))


def _spread(values: Sequence[float]) -> float:
    middle = median(values)
    return median(abs(value - middle) for value in values)


def _try_out(days: Sequence[Day], entity_id: str, goal: str, center: float, sun: str | None, hits: Mapping[str, int]) -> tuple[int, int]:
    """How often an automation then would have been right, and wrong."""
    right = wrong = 0
    for day in days:
        base = _base(day, sun)
        if base is None:
            continue
        rows = day.changes.get(entity_id, [])
        if day.day in hits:
            at = hits[day.day]
            back = any(at < row[0] <= at + STAYS and row[1] != goal for row in rows)
            right, wrong = (right, wrong + 1) if back else (right + 1, wrong)
        elif goal != "run":
            when = base + center
            state = day.state_at(entity_id, when)
            if state is not None and state != goal and day.state_at(entity_id, when + STAYS) != goal:
                wrong += 1
        else:
            wrong += 1
    return right, wrong


def _is_busy(days: Sequence[Day], done: Mapping[str, list[int]], center: float, sun: str | None, share: float) -> bool:
    """Whether it happens as much in the hours around, so about then by chance."""
    around = 2 * 3600 + WINDOW
    others = sum(
        1 for day in days if (base := _base(day, sun)) is not None
        for at in done.get(day.day, []) if WINDOW < abs(at - base - center) <= around
    )
    expected = others / len(days) * (2 * WINDOW) / (2 * (around - WINDOW))
    chance = 1 - 2.718281828 ** -expected
    return share < chance + 0.35


def _is_automated(days: Sequence[Day], entity_id: str, goal: str, center: float, sun: str | None) -> bool:
    done = {day.day: [row[0] for row in day.changes.get(entity_id, []) if row[1] == goal and row[2] == "a"] for day in days}
    return len(_hits(days, done, center, sun)) >= max(2, 0.25 * len(days))


def _is_brief(days: Sequence[Day], entity_id: str, hits: Mapping[str, int]) -> bool:
    """Whether the thing was mostly the other way for only a moment before."""
    lasted = []
    for day in days:
        if day.day in hits:
            before = [row[0] for row in day.changes.get(entity_id, []) if row[0] < hits[day.day]]
            lasted.append(hits[day.day] - (before[-1] if before else 0))
    return bool(lasted) and median(lasted) < BRIEF


def _best(days: Sequence[Day], name: str, entity_id: str, goal: str, why: dict[str, int]) -> Habit | None:
    done = {day.day: [row[0] for row in day.changes.get(entity_id, []) if row[1] == goal and row[2] in BY_HAND] for day in days}
    if sum(1 for times in done.values() if times) < max(4, 0.5 * len(days)):
        return None
    best: tuple[float, float, str | None, dict[str, int], int, int] | None = None
    for sun in (None, "sunset", "sunrise"):
        centers = {
            round((at - base) / STEP) * STEP for day in days if (base := _base(day, sun)) is not None for at in done[day.day]
        }
        for center in sorted(centers):
            # Only near the sun's own time does the sun say when.
            if sun is not None and abs(center) > 2 * 3600:
                continue
            hits = _hits(days, done, center, sun)
            if len(hits) < max(4, 0.5 * len(days)):
                continue
            right, wrong = _try_out(days, entity_id, goal, center, sun, hits)
            # The clock wins when the sun says it no better.
            score = (right - 2 * wrong) - (0.5 if sun else 0) - _off(days, hits, center, sun) / WINDOW
            if best is None or score > best[0]:
                best = (score, center, sun, hits, right, wrong)
    if best is None:
        return None
    _score, center, sun, hits, right, wrong = best
    if any(_spread(_offsets(days, hits, other) or [0, 999]) <= EXACT_S for other in (None, "sunset", "sunrise")):
        why["schedule"] += 1
    elif _is_automated(days, entity_id, goal, center, sun):
        why["automated"] += 1
    elif _is_busy(days, done, center, sun, len(hits) / len(days)):
        why["busy"] += 1
    elif goal != "run" and _is_brief(days, entity_id, hits):
        why["brief"] += 1
    else:
        spread = int(_spread(_offsets(days, hits, sun)))
        return Habit(entity_id, goal, int(center), sun, name, len(days), right, wrong, spread, hits)
    return None


def _together(one: Habit, other: Habit) -> bool:
    both = [day for day in one.times if day in other.times]
    close = sum(1 for day in both if abs(one.times[day] - other.times[day]) <= TOGETHER_S)
    return close >= 3 and close >= 0.6 * min(len(one.times), len(other.times))


def find(days: Sequence[Day], things: Mapping[str, Thing]) -> tuple[list[Habit], dict[str, int]]:
    """The habits, best first, each with what is done along with it, and how
    many were left out and why."""
    why: dict[str, int] = {"schedule": 0, "automated": 0, "busy": 0, "brief": 0, "wrong": 0}
    lived = [day for day in days if day.by_hand >= LIVED_IN]
    found: list[Habit] = []
    if len(lived) < LEAST_DAYS:
        return [], why
    pairs = sorted({
        (entity_id, row[1]) for day in lived for entity_id, rows in day.changes.items() for row in rows if row[2] in BY_HAND
    })
    for entity_id, goal in pairs:
        thing = things.get(entity_id)
        if thing is None or not may_offer(entity_id, goal, thing):
            continue
        ways = []
        for name, weekdays in _DAYS.items():
            some = [day for day in lived if day.weekday in weekdays]
            if len(some) >= LEAST_PART and (habit := _best(some, name, entity_id, goal, why)):
                ways.append(habit)
        if not ways:
            continue
        # Every day is the plainest, so part of the week has to be clearly better.
        best = max(ways, key=lambda habit: habit.strength + (0.2 if habit.days == "every" else 0))
        if best.strength < STRONG:
            why["wrong"] += 1
            continue
        found.append(best)

    found.sort(key=lambda habit: (-habit.strength, habit.spread, habit.entity_id))
    led: list[Habit] = []
    for habit in found:
        leader = next((one for one in led if _together(one, habit)), None)
        if leader is None:
            led.append(habit)
        else:
            leader.with_it.append((habit.entity_id, habit.goal))
    return led, why


def name_for(wanted: Iterable[str], groups: Mapping[str, Sequence[str]], things: Mapping[str, Thing]) -> list[str]:
    """What to call these things: a group's name when they are most of it, the
    biggest first, then each of the rest by its own."""
    left = list(dict.fromkeys(wanted))
    names: list[str] = []
    for group in sorted(groups, key=lambda item: (-len(groups[item]), item)):
        members = [item for item in groups[group] if item in things]
        here = [item for item in members if item in left]
        if group in things and len(here) >= 2 and len(here) >= 0.66 * len(members):
            names.append(things[group].name)
            left = [item for item in left if item not in here]
    return names + [things[item].name for item in left]
