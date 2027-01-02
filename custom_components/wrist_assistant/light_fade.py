"""A light that goes out or comes up slowly: the rules of a timer's ``fade``.

App repo ``docs/night_plan_2027-01.md``, section 2. ``timed_actions.py`` keeps
the timer, calls the light and asks here where the light should be now, when the
next step is due and whether a change was the fade's own. Nothing here knows
Home Assistant, so all of it can be tested with a clock of its own.

- **Off** goes from the level of the start down to nothing, over the whole time.
  **On** starts ``minutes`` before the time and comes up to ``whole``, the level
  the light has otherwise. Levels are Home Assistant's, 0 to 255.
- **Steps**, never one long ``transition``, which many lamps do not take: one
  percent of the light each, and at least :data:`STEP_S` apart.
- **Whose change was it.** A lamp rounds what it was sent, a slow mesh lamp says
  an older level late, and one that cannot go so low says its own lowest again.
  None of these is a person. So every level that was sent, or that the lamp said
  when it was sent one, is the fade's own for :data:`LATE_S`, give or take
  :data:`SLACK`. Any other level is somebody's.
- **A group** is its real lamps, each with a fade of its own (``lamps``): each goes
  from its own level, and has its own level and white back later.
- **After it** a lamp would come on at one percent for ever, since most keep the
  last level they had. :class:`Kept` holds the level from before. It is given back
  only when Home Assistant saw a call that turns the lamp on and names no level, for
  a lamp that was off, within :data:`ASKED_S`, and the lamp then says the faint level.
  A lamp that comes on any other way stays as it is, and the level is forgotten: a dim
  lamp harms nobody, a bright one at three in the morning does.
- **A lamp at full after a restart** had no power meanwhile. It goes back to where it
  should be by now. Any other level off its way is somebody's.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

# The longest a light may take to come up. Going out takes the whole time.
MAX_ON_MINUTES = 60
FULL = 255
# One percent, the lowest level a fade sends and its smallest step.
STEP = FULL / 100
LOWEST = 3
STEP_S = 5.0
# How long a level that was sent may still come back as news, and how far a lamp
# may be from it.
LATE_S = 30.0
SLACK = 8
# A light that comes up starts as warm as a candle, where it can.
WARM_KELVIN = 2200
# The warm white of most lamps, when nobody knows what a light had.
USUAL_KELVIN = 2700
# How far a color has to move (in the xy plane) to be somebody's, and below which
# level it says nothing: a dim lamp rounds its color too.
COLOR_SLACK = 0.05
COLOR_FROM = 26
KELVIN_SLACK = 0.1
# How long a lamp that is told to come up may say first how it was last.
SETTLES_S = 10.0
# A light whose time to be up passed while nothing ran: how late it may still come up,
# and the least it takes then.
TOO_LATE_S = 30 * 60
LEAST_UP_S = 5 * 60
# How long after a call a lamp that comes on did so because of it.
ASKED_S = 10.0

# The color modes that only go on and off, and those with a color of their own.
_NO_LEVEL = frozenset({"onoff", "unknown"})
_COLORS = frozenset({"hs", "xy", "rgb", "rgbw", "rgbww"})
_NO_EFFECT = frozenset({None, "", "none", "None", "off", "Off"})


def number(value: Any) -> float | None:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def can_dim(attrs: dict[str, Any]) -> bool:
    modes = attrs.get("supported_color_modes")
    return isinstance(modes, (list, tuple, set, frozenset)) and any(str(mode) not in _NO_LEVEL for mode in modes)


def has_color(attrs: dict[str, Any]) -> bool:
    """Whether the light shows a color, not a white."""
    return str(attrs.get("color_mode")) in _COLORS


def warm_start(attrs: dict[str, Any], usual: float | None) -> tuple[int, int] | None:
    """From which white to which a light comes up, None when it cannot or is that
    warm already."""
    modes = attrs.get("supported_color_modes")
    if not isinstance(modes, (list, tuple, set, frozenset)) or "color_temp" not in {str(mode) for mode in modes}:
        return None
    low, high = number(attrs.get("min_color_temp_kelvin")), number(attrs.get("max_color_temp_kelvin"))

    def within(kelvin: float) -> int:
        return round(min(high or kelvin, max(low or kelvin, kelvin)))

    start, end = within(WARM_KELVIN), within(usual or USUAL_KELVIN)
    return (start, end) if start < end else None


@dataclass
class Fade:
    """One timer's fade. What is stored is what a restart needs to go on."""

    end: str
    # How many minutes it takes to come up. Of no use on the way out.
    minutes: int
    # The level the light has otherwise: before it went out, or once it is up.
    whole: int | None = None
    # From the white it starts with to its own, when it comes up warm.
    kelvin: tuple[int, int] | None = None
    # The white it has otherwise, when it began to go out before it had it back.
    white: int | None = None
    # When this way began and at what level. None before that.
    since: float | None = None
    level: float | None = None
    # Not stored. What was sent or said and when, as (when, level).
    told: list[tuple[float, float]] = field(default_factory=list)
    last: int | None = None
    # Just read from disk: what happened meanwhile is not known.
    is_fresh: bool = False
    # When a light on its way up was sent on.
    sent_on_at: float | None = None
    # When a light on its way up was read from disk and has not moved since.
    is_read: bool = False
    # Until when any level is the fade's own: another timer has just moved the lamp.
    trusts_until: float = 0.0
    # The last level the lamp said.
    said: float | None = None
    # Somebody turned the lamp off meanwhile: it is not called any more.
    is_left: bool = False
    # Another timer took the lamp over for good.
    is_taken: bool = False
    # The real lamps of a group, each on its own way. Empty for a lamp.
    lamps: dict[str, Fade] = field(default_factory=dict)

    def parts(self, entity_id: str) -> dict[str, Fade]:
        """Each lamp that goes slowly, of the light the timer is on."""
        return self.lamps or {entity_id: self}

    @property
    def is_done_with(self) -> bool:
        """Whether the lamp is not this fade's any more."""
        return self.is_left or self.is_taken

    def after_another(self, now: float) -> None:
        """Another timer moved the lamp: what it says now is nobody's, and it is sent
        on at the next step."""
        self.last, self.told, self.trusts_until = None, [], now + LATE_S

    @property
    def is_out(self) -> bool:
        """Whether it goes out."""
        return self.end == "off"

    @property
    def is_under_way(self) -> bool:
        return self.since is not None

    def as_dict(self) -> dict[str, Any]:
        out = {"minutes": self.minutes, "whole": self.whole, "since": self.since, "level": self.level}
        if self.kelvin is not None:
            out["kelvin"] = list(self.kelvin)
        if self.white is not None:
            out["white"] = self.white
        if self.is_left:
            out["left"] = True
        if self.is_taken:
            out["taken"] = True
        if self.lamps:
            out["lamps"] = {one: part.as_dict() for one, part in self.lamps.items()}
        return out

    @classmethod
    def from_dict(cls, raw: Any, end: str) -> Fade | None:
        if not isinstance(raw, dict) or number(raw.get("minutes")) is None or end not in ("off", "on"):
            return None
        whole, kelvin = number(raw.get("whole")), raw.get("kelvin")
        ramp = None
        if isinstance(kelvin, list) and len(kelvin) == 2 and all(number(one) for one in kelvin):
            ramp = (int(kelvin[0]), int(kelvin[1]))
        fade = cls(
            end, int(raw["minutes"]), None if whole is None else int(whole), ramp,
            None, number(raw.get("since")), number(raw.get("level")),
        )
        white = number(raw.get("white"))
        fade.white = None if white is None else int(white)
        fade.is_fresh = fade.is_under_way
        fade.is_read = not fade.is_out
        fade.is_left, fade.is_taken = raw.get("left") is True, raw.get("taken") is True
        lamps = raw.get("lamps")
        for one, held in lamps.items() if isinstance(lamps, dict) else ():
            part = cls.from_dict(held, end)
            if part is not None:
                fade.lamps[one] = part
        return fade

    @property
    def own_white(self) -> int | None:
        return self.kelvin[1] if self.kelvin is not None else self.white

    @property
    def end_look(self) -> dict[str, Any]:
        """What ``light.turn_on`` takes once it is up."""
        out: dict[str, Any] = {"brightness": self.whole or FULL}
        if self.own_white is not None:
            out["color_temp_kelvin"] = self.own_white
        return out

    # ── the way ───────────────────────────────────────────────────────

    def begins_at(self, now: float, ends_at: float) -> float:
        """When it starts to move: a light that goes out does so at once."""
        return now if self.is_out or self.is_under_way else max(now, ends_at - self.minutes * 60)

    def begin(self, now: float, level: float | None) -> None:
        """It moves from here, from ``level`` (None: not known yet)."""
        self.since, self.level = now, level

    def turn_to(self, now: float, ended_at: float) -> None:
        """Its time was changed: it goes on from where it is now."""
        for part in self.lamps.values():
            part.turn_to(now, ended_at)
        if self.since is None:
            return
        level, white = self.level_at(now, ended_at), self.kelvin_at(now, ended_at)
        if self.kelvin is not None and white is not None:
            self.kelvin = (white, self.kelvin[1])
        self.begin(now, level)
        self.is_fresh = False

    def _share(self, now: float, ends_at: float) -> float:
        whole = ends_at - (self.since if self.since is not None else ends_at)
        return 1.0 if whole <= 0 else min(1.0, max(0.0, (now - (self.since or 0)) / whole))

    @property
    def _goal(self) -> float:
        return 0.0 if self.is_out else float(self.whole or FULL)

    def level_at(self, now: float, ends_at: float) -> int | None:
        """The level to be at now, None before it began."""
        if self.since is None or self.level is None:
            return None
        level = self.level + (self._goal - self.level) * self._share(now, ends_at)
        least = LOWEST if not self.is_out or self.level >= LOWEST else 1
        return max(least, min(FULL, round(level)))

    def kelvin_at(self, now: float, ends_at: float) -> int | None:
        if self.kelvin is None or self.since is None:
            return None
        warm, own = self.kelvin
        return round(warm + (own - warm) * self._share(now, ends_at))

    def next_step_at(self, now: float, ends_at: float) -> float:
        """One percent further, or :data:`STEP_S` from now if that is later."""
        if self.since is None or self.level is None:
            return now + STEP_S
        way = abs(self._goal - self.level)
        return now + (STEP_S if way < 1 else max(STEP_S, (ends_at - self.since) * STEP / way))

    # ── whose change it was ───────────────────────────────────────────

    def note(self, now: float, *levels: float | None) -> None:
        """Levels that are the fade's own from now on."""
        # The last ones stay, however long ago: a long fade takes few steps.
        newest = max((when for when, _ in self.told), default=now)
        self.told = [one for one in self.told if one[0] > now - LATE_S or one[0] == newest]
        self.told += [(now, float(level)) for level in levels if level is not None]

    def is_own(self, now: float, level: float) -> bool:
        """Whether the fade may have brought the light to ``level``."""
        if now < self.trusts_until:
            return True
        newest = max((when for when, _ in self.told), default=now)
        own = [one for when, one in self.told if when > now - LATE_S or when == newest]
        return not own or min(own) - SLACK <= level <= max(own) + SLACK

    def was_left_alone(self, now: float, ends_at: float, level: float) -> bool:
        """After a restart: whether the light is somewhere on its way still, or at
        full, as a lamp is that had no power."""
        goal = self.level_at(now, ends_at)
        if goal is None or self.level is None or level >= FULL - SLACK / 2:
            return True
        return min(goal, self.level) - SLACK <= level <= max(goal, self.level) + SLACK


def color_changed(before: dict[str, Any], after: dict[str, Any], fade: Fade, now: float, ends_at: float) -> bool:
    """Whether somebody gave the light another color between two reports."""
    effect = after.get("effect")
    if effect not in _NO_EFFECT and effect != before.get("effect"):
        return True
    level = number(after.get("brightness"))
    if level is None or level < COLOR_FROM:
        return False
    if fade.kelvin is not None and fade.is_under_way:
        # It changes its white by itself: any white near it is its own.
        if after.get("color_temp_kelvin") == before.get("color_temp_kelvin") and after.get("color_mode") == before.get("color_mode"):
            return False
        kelvin, own = number(after.get("color_temp_kelvin")), fade.kelvin_at(now, ends_at)
        if kelvin is None or own is None:
            return has_color(after) and not has_color(before)
        low = fade.kelvin_at(now - LATE_S, ends_at) or own
        return not low * (1 - KELVIN_SLACK) <= kelvin <= own * (1 + KELVIN_SLACK)
    was, now_at = before.get("xy_color"), after.get("xy_color")
    if not _is_xy(was) or not _is_xy(now_at):
        return False
    return ((was[0] - now_at[0]) ** 2 + (was[1] - now_at[1]) ** 2) ** 0.5 > COLOR_SLACK


def _is_xy(value: Any) -> bool:
    return isinstance(value, (list, tuple)) and len(value) == 2 and all(number(one) is not None for one in value)


@dataclass
class Kept:
    """The level a light had before a fade, until it comes on again."""

    whole: int
    last: int
    kelvin: int | None = None
    user_id: str | None = None
    # When it went out, and when a call turned it on and named no level. Not stored.
    out_at: float | None = None
    asked_at: float | None = None

    def as_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {"whole": self.whole, "last": self.last, "user_id": self.user_id}
        if self.kelvin is not None:
            out["kelvin"] = self.kelvin
        return out

    @classmethod
    def from_dict(cls, raw: Any) -> Kept | None:
        if not isinstance(raw, dict):
            return None
        whole, last, kelvin = number(raw.get("whole")), number(raw.get("last")), number(raw.get("kelvin"))
        if whole is None or last is None:
            return None
        user_id = raw.get("user_id")
        return cls(int(whole), int(last), None if kelvin is None else int(kelvin), user_id if isinstance(user_id, str) else None)

    def is_faint(self, level: float) -> bool:
        """Whether that is the level the fade left the lamp at."""
        return abs(level - self.last) <= SLACK and level < self.whole

    @property
    def look(self) -> dict[str, Any]:
        """What ``light.turn_on`` takes to have it as it was."""
        out: dict[str, Any] = {"brightness": self.whole}
        if self.kelvin is not None:
            out["color_temp_kelvin"] = self.kelvin
        return out
