"""A routine that runs in Home Assistant: the whole moment of one press.

The routine tile of the apps (face ``routine`` of ``live_tiles.json``: Good
Night, Good Morning, Leaving, Movie) has a list of steps. Sent from a watch one
by one, a dropped connection leaves the house half done, so the steps that shut
the house down run here (capability ``routine_run``):

- ``routine_run`` (``{run, type?, skip?, heat?, with?, wait?}``) starts a run.
  The device makes the id ``run``, so sending the same press again starts
  nothing and answers how it is.
- ``routine_get`` (``{run, rev?, wait?}``) answers as soon as the run moved.
- ``routine_undo`` (``{run}``) stops what has not started and puts back lights,
  heating, players and shades as they were. What did not go back is in
  ``not_back`` and stays kept, so a second undo tries that again; when nothing
  went back it is refused with ``failed``.

All three answer the run: its ``steps``, each with a ``state``, how many things
it ``changed`` and the ones that ``failed`` with why, and ``open``, what is
still open now.

**What it can do is a list, not a rule.** :data:`ACTIONS` names each step that
runs here and :func:`call_for` is the only place that makes a call: lock, close,
turn off, pause, dim, set the heating lower. A step that opens or turns on is
answered as ``device`` and is the device's own to do. So nothing a tile or a
request says can open the house from here. The undo never touches a lock or a
door of any kind, only what :func:`may_put_back` allows.

Every call has the context of the device's user, and a thing that user may not
control is not asked. A run lives in memory for ten minutes and belongs to its
user; it goes on when the request that started it is gone.

A light group is its lamps here (:func:`lamps_of`): turned on as a group it
lights every one of them, also those that were off.

:func:`plan_steps`, :func:`call_for`, :func:`heat_goal`, :func:`lamps_of` and
:func:`may_put_back` are pure and tested without Home Assistant.
"""

from __future__ import annotations

import asyncio
import logging
import math
import time
from collections.abc import Callable, Iterable, Mapping
from typing import Any

from .house import (
    MAX_ROWS,
    MEDIA_OFF,
    MEDIA_PAUSE,
    MEDIA_PLAYING,
    MEDIA_TURN_OFF,
    NOT_THERE,
    SET_TIMEOUT_S,
    HouseError,
    _features,
    _ids,
    _text,
    _user,
    _wait_secure,
    domain_of,
    lockup_problem,
    lockup_thing_secure,
)
from .live_tiles import FACES, role_found

_LOGGER = logging.getLogger(__name__)

DATA_KEY = "wrist_assistant_routines"

_FACE = FACES["routine"]
TYPES: dict[str, dict[str, Any]] = {
    choice["value"]: choice for option in _FACE["set"] if option["key"] == "type" for choice in option["choices"]
}
DEFAULT_TYPE: str = next(option["default"] for option in _FACE["set"] if option["key"] == "type")
ROLES: dict[str, dict[str, Any]] = {role["role"]: role for role in _FACE["with"]}
# The covers an undo may open again: those that say they are a shade.
SHADE_CLASSES = frozenset(ROLES["shades"]["classes"])

# The steps that run here, by the routine and the step, each with what it does
# and the roles it does it to. A step that is not here is the device's.
ACTIONS: dict[tuple[str, str], tuple[str, tuple[str, ...]]] = {
    ("night", "lock"): ("secure", ("locks",)),
    ("night", "garage"): ("secure", ("garages",)),
    ("night", "lights"): ("off", ("lights",)),
    ("night", "heat"): ("lower", ("heat",)),
    ("leaving", "lights"): ("off", ("lights",)),
    ("leaving", "tvs"): ("off", ("tvs",)),
    ("leaving", "heat"): ("lower", ("heat",)),
    # Lock up, as the last thing: the garage too.
    ("leaving", "lock"): ("secure", ("locks", "garages")),
    ("movie", "shades"): ("shut", ("shades",)),
    ("movie", "lights"): ("low", ("lights",)),
}
# The routines that end with what is still open.
SECURES = frozenset(kind for (kind, _), (action, _) in ACTIONS.items() if action == "secure")

# How low Lights low is, in percent.
LOW_PCT = 10
# How long a step holds the next one back, how long a lock, a garage door or a
# shade has to get there, and how long a request may wait for news.
STEP_GO_ON_S = 3.0
SECURE_WAIT_S = 30.0
MAX_WAIT_S = 40.0
DEFAULT_WAIT_S = 20.0
# How long a run and its undo stay, and how many of one user.
KEEP_FOR_S = 600.0
MAX_RUNS = 50
MAX_ID_CHARS = 64

DIMS_NOT = frozenset({"onoff", "unknown"})
# What a thermostat does when a lower target means less heating.
HEATS = frozenset({"heat", "auto", "heat_cool"})

Call = tuple[str, str, dict[str, Any]]


# ── pure ──────────────────────────────────────────────────────────────


def _number(raw: Any) -> float | None:
    if isinstance(raw, bool) or not isinstance(raw, (int, float)) or not math.isfinite(raw):
        return None
    return float(raw)


def heat_goal(kind: str, asked: float | None, celsius: bool) -> float | None:
    """What the heating goes down to, in Home Assistant's unit: the tile's
    number, else the table's, which is in Fahrenheit."""
    if asked is not None:
        return asked
    fahrenheit = TYPES[kind].get("heat")
    if fahrenheit is None:
        return None
    return round((fahrenheit - 32) * 5 / 9 * 2) / 2 if celsius else float(fahrenheit)


def call_for(action: str, entity_id: str, state: str, attributes: Mapping[str, Any], goal: float | None) -> Call | None:
    """The one call that does ``action`` to a thing as it is now, or None when
    there is nothing to do. The only calls a routine ever makes: every one of
    them locks, closes, turns off, pauses, dims or lowers."""
    domain = domain_of(entity_id)
    target = {"entity_id": entity_id}
    if action == "secure" and domain == "lock":
        return None if state == "locked" else ("lock", "lock", target)
    if action in ("secure", "shut") and domain == "cover":
        return None if state in ("closed", "closing") else ("cover", "close_cover", target)
    if domain == "light" and state == "on":
        if action == "off":
            return "light", "turn_off", target
        if action == "low":
            modes = attributes.get("supported_color_modes")
            dims = isinstance(modes, (list, tuple, set, frozenset)) and any(mode not in DIMS_NOT for mode in modes)
            if not dims:
                return "light", "turn_off", target
            level = _number(attributes.get("brightness"))
            if level is not None and level <= 255 * LOW_PCT / 100 + 1:
                return None
            return "light", "turn_on", {**target, "brightness_pct": LOW_PCT}
    if action == "off" and domain == "media_player" and state not in MEDIA_OFF:
        if _features(attributes) & MEDIA_TURN_OFF:
            return "media_player", "turn_off", target
        if _features(attributes) & MEDIA_PAUSE and state in MEDIA_PLAYING:
            return "media_player", "media_pause", target
    if action == "lower" and domain == "climate" and state in HEATS and goal is not None:
        least = _number(attributes.get("min_temp"))
        goal = goal if least is None else max(goal, least)
        now = _number(attributes.get("temperature"))
        if now is not None:
            # One number for heating and cooling: on a thermostat that cools
            # too, a lower one is less only while it heats.
            modes = attributes.get("hvac_modes")
            cools = isinstance(modes, (list, tuple, set, frozenset)) and not {"cool", "heat_cool"}.isdisjoint(modes)
            if state != "heat" and cools and attributes.get("hvac_action") != "heating":
                return None
            return None if now <= goal else ("climate", "set_temperature", {**target, "temperature": goal})
        low, high = _number(attributes.get("target_temp_low")), _number(attributes.get("target_temp_high"))
        if low is not None and high is not None and low > goal:
            return "climate", "set_temperature", {**target, "target_temp_low": goal, "target_temp_high": high}
    return None


def may_put_back(action: str, entity_id: str, device_class: Any) -> bool:
    """Whether an undo may touch a thing: never what a step locked up, nor a
    garage, a gate or a door that somebody has among the shades, nor a cover
    that does not say what it is."""
    if action == "secure":
        return False
    domain = domain_of(entity_id)
    return domain in ("light", "climate", "media_player") or (domain == "cover" and device_class in SHADE_CLASSES)


def lamps_of(ids: Iterable[str], attributes_of: Callable[[str], Mapping[str, Any] | None]) -> list[str]:
    """The lights with each group as the lamps in it (its ``entity_id``), also
    those of a group in a group. ``attributes_of`` answers None for a light the
    home has not; a group none of whose lamps it has stays itself."""
    out: dict[str, None] = {}
    seen: set[str] = set()

    def add(entity_id: str) -> None:
        if entity_id in seen:
            return
        seen.add(entity_id)
        members = (attributes_of(entity_id) or {}).get("entity_id")
        members = sorted(members) if isinstance(members, (set, frozenset)) else members
        known = [
            one
            for one in (members if isinstance(members, (list, tuple)) else ())
            if isinstance(one, str) and domain_of(one) == "light" and attributes_of(one) is not None
        ]
        for one in known:
            add(one)
        if not known:
            out[entity_id] = None

    for entity_id in ids:
        add(entity_id)
    return list(out)


def plan_steps(kind: str, skip: Iterable[str], lists: Mapping[str, Iterable[str]]) -> list[dict[str, Any]]:
    """The routine's steps in the table's order without the skipped ones,
    each with its things: ``waiting`` for one that runs here, ``none`` for one
    with nothing in its role, ``device`` for one that is the device's."""
    gone = set(skip)
    steps: list[dict[str, Any]] = []
    for spec in TYPES[kind]["steps"]:
        if spec["key"] in gone:
            continue
        action, roles = ACTIONS.get((kind, spec["key"]), (None, ()))
        ids = list(
            dict.fromkeys(
                entity_id
                for role in roles
                for entity_id in lists.get(role, ())
                if domain_of(entity_id) in ROLES[role]["domains"]
            )
        )
        steps.append(
            {
                "key": spec["key"],
                "action": action,
                "ids": ids,
                "state": "device" if action is None else "waiting" if ids else "none",
                "changed": 0,
                "count": len(ids),
                "failed": [],
            }
        )
    return steps


# ── on a real Home Assistant ──────────────────────────────────────────


class _Run:
    def __init__(self, run_id: str, kind: str, steps: list[dict[str, Any]], lists: dict[str, list[str]]) -> None:
        self.id = run_id
        self.kind = kind
        self.steps = steps
        self.lists = lists
        self.goal: float | None = None
        self.at = time.monotonic()
        self.rev = 1
        self.moved = asyncio.Event()
        self.stopped = False
        self.undone = False
        # Each thing it changed that may be put back, as it was before, and
        # what an undo could not put back.
        self.before: dict[str, Any] = {}
        self.not_back: dict[str, str] = {}
        # The call to each of them, which an undo has to let land first.
        self.calls: dict[str, asyncio.Task[Any]] = {}

    @property
    def done(self) -> bool:
        return not any(step["state"] in ("waiting", "running") for step in self.steps)

    @property
    def can_undo(self) -> bool:
        return not self.undone and (bool(self.before) or not self.done)

    def set(self, step: dict[str, Any], state: str) -> None:
        step["state"] = state
        self.bump()

    def bump(self) -> None:
        self.rev += 1
        self.moved.set()
        self.moved = asyncio.Event()

    async def wait(self, enough: Callable[[], bool], seconds: float) -> None:
        until = time.monotonic() + seconds
        while not enough() and (left := until - time.monotonic()) > 0:
            try:
                await asyncio.wait_for(self.moved.wait(), left)
            except TimeoutError:
                return


def _runs(hass: Any) -> dict[tuple[str, str], _Run]:
    runs = hass.data.setdefault(DATA_KEY, {})
    now = time.monotonic()
    for key in [key for key, run in runs.items() if run.done and now - run.at > KEEP_FOR_S]:
        del runs[key]
    return runs


def _allows(user: Any, policy: str) -> Callable[[str], bool]:
    return lambda entity_id: user is None or bool(user.permissions.check_entity(entity_id, policy))


def _found_lists(hass: Any, roles: Iterable[str], may_read: Callable[[str], bool]) -> dict[str, list[str]]:
    """What fills the roles the device left out, as the table says: of the
    whole home, but nothing hidden, disabled, diagnostic or for setup."""
    from .home_areas import home_entities

    rows = [
        row
        for row in home_entities(hass)
        if not row.get("hidden") and not row.get("disabled") and not row.get("entity_category") and may_read(row["id"])
    ]
    return {role: role_found("routine", role, {"home": rows}) for role in roles}


def _wait_seconds(raw: Any) -> float:
    if raw is None:
        return DEFAULT_WAIT_S
    seconds = _number(raw)
    if seconds is None:
        raise HouseError("invalid", "wait must be a number of seconds")
    return max(0.0, min(MAX_WAIT_S, seconds))


def _run_id(raw: Any) -> str:
    if not isinstance(raw, str) or not 0 < len(raw) <= MAX_ID_CHARS:
        raise HouseError("invalid", "run must be an id of the device's own")
    return raw


def _open_now(hass: Any, run: _Run, may_read: Callable[[str], bool]) -> list[dict[str, Any]]:
    """What is still open, for a routine that locks up."""
    if run.kind not in SECURES:
        return []
    rows: list[dict[str, Any]] = []
    for role in ("locks", "garages", "check"):
        for entity_id in run.lists.get(role, ()):
            found = hass.states.get(entity_id)
            if found is None or domain_of(entity_id) not in ROLES[role]["domains"] or not may_read(entity_id):
                continue
            if role == "check":
                if found.state != "on":
                    continue
            elif lockup_thing_secure("lock" if role == "locks" else "garage", found.state):
                continue
            own = found.attributes.get("device_class")
            if role == "locks":
                kind = "lock"
            elif role == "garages":
                kind = "gate" if own == "gate" else "garage"
            else:
                kind = own if isinstance(own, str) else "door"
            changed = getattr(found, "last_changed", None)
            rows.append(
                {
                    "entity_id": entity_id,
                    "name": _text(found.attributes.get("friendly_name")) or entity_id,
                    "kind": kind,
                    "state": found.state,
                    "since": int(changed.timestamp()) if changed is not None else None,
                }
            )
    return rows[:MAX_ROWS]


def _name(hass: Any, entity_id: str) -> str:
    found = hass.states.get(entity_id)
    return (_text(found.attributes.get("friendly_name")) if found is not None else None) or entity_id


def _reply(hass: Any, user: Any, run: _Run) -> dict[str, Any]:
    from homeassistant.auth.permissions.const import POLICY_READ

    return {
        "run": run.id,
        "type": run.kind,
        "rev": run.rev,
        "done": run.done,
        "undone": run.undone,
        "undo": run.can_undo,
        "not_back": [
            {
                "entity_id": entity_id,
                "name": entity_id if problem == "not_permitted" else _name(hass, entity_id),
                "problem": problem,
            }
            for entity_id, problem in run.not_back.items()
        ][:MAX_ROWS],
        "steps": [
            {key: step[key] for key in ("key", "state", "changed", "count", "failed")} for step in run.steps
        ],
        "open": _open_now(hass, run, _allows(user, POLICY_READ)),
    }


async def _do_step(hass: Any, run: _Run, step: dict[str, Any], user: Any, context: Any) -> None:
    """Runs one step to its end: ``done`` or ``failed``."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL
    from homeassistant.exceptions import Unauthorized

    may_control = _allows(user, POLICY_CONTROL)
    moves = step["action"] in ("secure", "shut")
    problems: dict[str, str] = {}
    calls: list[tuple[str, Call | None]] = []
    # The things to see locked or closed at the end.
    waits: list[dict[str, Any]] = []
    for entity_id in step["ids"]:
        found = hass.states.get(entity_id)
        state = found.state if found is not None else "unavailable"
        if not may_control(entity_id):
            problems[entity_id] = "not_permitted"
            continue
        if moves and (state == "unavailable" or (step["action"] == "secure" and state in NOT_THERE)):
            problems[entity_id] = "unavailable"
            continue
        call = call_for(step["action"], entity_id, state, found.attributes if found is not None else {}, run.goal)
        if call is not None:
            calls.append((entity_id, call))
            if state not in NOT_THERE and may_put_back(
                step["action"], entity_id, found.attributes.get("device_class")
            ):
                run.before.setdefault(entity_id, found)
        elif state == "closing":
            calls.append((entity_id, None))
        # A shade that never says where it is has no end to wait for.
        if moves and state not in ("unknown", "locked", "closed"):
            waits.append({"entity_id": entity_id, "kind": domain_of(entity_id), "jammed": state == "jammed"})

    async def send(entity_id: str, call: Call | None) -> bool:
        if call is None:
            return True
        domain, service, data = call
        try:
            await hass.services.async_call(domain, service, data, blocking=True, context=context)
        except Unauthorized:
            problems[entity_id] = "not_permitted"
        except Exception:  # one thing that fails never stops the rest
            _LOGGER.debug("Routine %s.%s failed for %s", domain, service, entity_id, exc_info=True)
            found = hass.states.get(entity_id)
            wants_code = domain == "lock" and found is not None and found.attributes.get("code_format")
            problems[entity_id] = "code" if wants_code else "failed"
        return entity_id not in problems

    tasks = {
        entity_id: hass.async_create_task(send(entity_id, call), name=f"wrist_assistant_routine_{entity_id}")
        for entity_id, call in calls
    }
    run.calls.update((entity_id, task) for entity_id, task in tasks.items() if entity_id in run.before)
    if tasks:
        if waits:
            # A lock that says jammed already says so until it was tried again.
            jammed = [tasks[row["entity_id"]] for row in waits if row["jammed"]]
            if jammed:
                await asyncio.wait(jammed, timeout=SET_TIMEOUT_S)
            await _wait_secure(hass, waits, [tasks[row["entity_id"]] for row in waits], SECURE_WAIT_S)
        rest = [task for entity_id, task in tasks.items() if not any(row["entity_id"] == entity_id for row in waits)]
        if rest:
            # One that is slower still runs: it counts as sent, as in Leaving.
            await asyncio.wait(rest, timeout=SET_TIMEOUT_S)
    for row in waits:
        entity_id = row["entity_id"]
        found = hass.states.get(entity_id)
        state = found.state if found is not None else None
        if state is not None and lockup_thing_secure(row["kind"], state):
            problems.pop(entity_id, None)
        elif entity_id not in problems and not (step["action"] == "shut" and state == "closing"):
            problems[entity_id] = lockup_problem(state) or "timeout"
    step["changed"] = sum(1 for entity_id, call in calls if call is not None and entity_id not in problems)

    step["failed"] = [
        {
            "entity_id": entity_id,
            "name": entity_id if problems[entity_id] == "not_permitted" else _name(hass, entity_id),
            "problem": problems[entity_id],
        }
        for entity_id in step["ids"]
        if entity_id in problems
    ][:MAX_ROWS]


async def _go(hass: Any, run: _Run, user: Any, context: Any) -> None:
    """The run itself: each step in turn, the next one once it is done or
    has taken :data:`STEP_GO_ON_S`."""

    async def one(step: dict[str, Any]) -> None:
        try:
            await _do_step(hass, run, step, user, context)
        except Exception:  # noqa: BLE001 (a run must come to its end)
            _LOGGER.exception("Routine step %s failed", step["key"])
            step["failed"] = step["failed"] or [
                {"entity_id": entity_id, "name": entity_id, "problem": "failed"} for entity_id in step["ids"][:MAX_ROWS]
            ]
        # An undo that came meanwhile has turned its shades around.
        if step["state"] == "running":
            run.set(step, "failed" if step["failed"] else "done")

    going: list[asyncio.Task[Any]] = []
    for step in run.steps:
        if step["state"] != "waiting":
            continue
        run.set(step, "running")
        task = hass.async_create_task(one(step), name=f"wrist_assistant_routine_{run.kind}_{step['key']}")
        going.append(task)
        await asyncio.wait({task}, timeout=STEP_GO_ON_S)
        if run.stopped:
            break
    if going:
        await asyncio.wait(going)


async def async_routine_run(
    hass: Any, payload: Mapping[str, Any], user_id: str | None, new_context: Callable[[], Any]
) -> dict[str, Any]:
    """Runs ``routine_run``; the reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    run_id = _run_id(payload.get("run"))
    wait = _wait_seconds(payload.get("wait"))
    kind = payload.get("type")
    kind = DEFAULT_TYPE if kind is None else kind
    if not isinstance(kind, str) or kind not in TYPES:
        raise HouseError("invalid", "type is no routine")
    skip = payload.get("skip")
    if skip is not None and (not isinstance(skip, list) or not all(isinstance(key, str) for key in skip)):
        raise HouseError("invalid", "skip must be a list of steps")
    asked = payload.get("heat")
    if asked is not None and _number(asked) is None:
        raise HouseError("invalid", "heat must be a number")
    held = payload.get("with")
    if held is not None and not isinstance(held, Mapping):
        raise HouseError("invalid", "with must be an object")
    lists = {
        role: _ids([value] if isinstance(value, str) else value, f"with.{role}")
        for role, value in (held or {}).items()
        if role in ROLES and value is not None
    }
    user = await _user(hass, user_id)
    runs = _runs(hass)
    key = (user_id or "", run_id)
    run = runs.get(key)
    if run is None:
        # Nothing waits between the look above and the run being kept, so the
        # same press sent twice is one run.
        needed = {role for (one, _), (_, roles) in ACTIONS.items() if one == kind for role in roles}
        if kind in SECURES:
            needed |= {"locks", "garages", "check"}
        if absent := sorted(needed - lists.keys()):
            lists.update(_found_lists(hass, absent, _allows(user, POLICY_READ)))

        def attributes_of(entity_id: str) -> Mapping[str, Any] | None:
            found = hass.states.get(entity_id)
            return found.attributes if found is not None else None

        lists["lights"] = lamps_of(lists.get("lights", ()), attributes_of)
        run = _Run(run_id, kind, plan_steps(kind, skip or (), lists), lists)
        run.goal = heat_goal(kind, _number(asked), str(hass.config.units.temperature_unit) == "°C")
        own = [one for one in runs if one[0] == key[0]]
        if len(own) >= MAX_RUNS:
            # Never one that still runs, and never another user's.
            over = next((one for one in own if runs[one].done), None)
            if over is None:
                raise HouseError("busy", "too many routines run already")
            del runs[over]
        runs[key] = run
        hass.async_create_task(_go(hass, run, user, new_context()), name=f"wrist_assistant_routine_{kind}")
        # So that an answer at once has the first step running.
        await asyncio.sleep(0)
    await run.wait(lambda: run.done, wait)
    return _reply(hass, user, run)


def _kept(hass: Any, raw: Any, user_id: str | None) -> _Run:
    run = _runs(hass).get((user_id or "", _run_id(raw)))
    if run is None:
        raise HouseError("not_found", "no such run")
    return run


async def async_routine_get(hass: Any, payload: Mapping[str, Any], user_id: str | None) -> dict[str, Any]:
    """Runs ``routine_get``; the reply's fields beside ``ok``."""
    wait = _wait_seconds(payload.get("wait"))
    rev = payload.get("rev")
    if rev is not None and (isinstance(rev, bool) or not isinstance(rev, int)):
        raise HouseError("invalid", "rev must be a whole number")
    user = await _user(hass, user_id)
    run = _kept(hass, payload.get("run"), user_id)
    if rev is not None:
        await run.wait(lambda: run.rev > rev or run.done, wait)
    return _reply(hass, user, run)


async def _put_back(hass: Any, was: Any, context: Any) -> str | None:
    """Puts one thing back as it was. Why it did not go, or None."""
    from homeassistant.exceptions import Unauthorized
    from homeassistant.helpers.state import async_reproduce_state

    found = hass.states.get(was.entity_id)
    # Home Assistant passes over a thing that is away without a word.
    if found is None or found.state == "unavailable":
        return "unavailable"
    task = hass.async_create_task(
        async_reproduce_state(hass, [was], context=context), name=f"wrist_assistant_routine_undo_{was.entity_id}"
    )
    done, _ = await asyncio.wait({task}, timeout=SET_TIMEOUT_S)
    if not done:
        task.add_done_callback(lambda late: late.cancelled() or late.exception())
        return "timeout"
    if task.cancelled():
        return "failed"
    if (error := task.exception()) is None:
        return None
    _LOGGER.debug("Routine undo failed for %s", was.entity_id, exc_info=error)
    return "not_permitted" if isinstance(error, Unauthorized) else "failed"


async def _undo(hass: Any, run: _Run, may_control: Callable[[str], bool], context: Any) -> None:
    """Puts back what the run changed. What did not go stays in
    ``run.before`` for the next try, with why in ``run.not_back``."""

    async def late(was: Any, call: asyncio.Task[Any]) -> None:
        await asyncio.wait({call}, timeout=SECURE_WAIT_S)
        await _put_back(hass, was, context)

    async def back(entity_id: str, was: Any) -> str | None:
        if not may_control(entity_id):
            return "not_permitted"
        # A light on its way to off, or a shade on its way down, would land
        # after it was put back.
        call = run.calls.get(entity_id)
        if call is not None and not call.done():
            await asyncio.wait({call}, timeout=STEP_GO_ON_S)
        problem = await _put_back(hass, was, context)
        if call is not None and not call.done():
            # Slower than that: once more when it has landed.
            hass.async_create_task(late(was, call), name=f"wrist_assistant_routine_late_{entity_id}")
        return problem

    kept = dict(run.before)
    problems = await asyncio.gather(*(back(entity_id, was) for entity_id, was in kept.items()))
    run.not_back = {entity_id: problem for entity_id, problem in zip(kept, problems, strict=True) if problem}
    run.before = {entity_id: kept[entity_id] for entity_id in run.not_back}
    run.undone = not run.not_back
    run.bump()


async def async_routine_undo(
    hass: Any, payload: Mapping[str, Any], user_id: str | None, new_context: Callable[[], Any]
) -> dict[str, Any]:
    """Runs ``routine_undo``; the reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL

    user = await _user(hass, user_id)
    run = _kept(hass, payload.get("run"), user_id)
    if not run.can_undo or time.monotonic() - run.at > KEEP_FOR_S:
        raise HouseError("no_undo", "there is nothing to put back")
    run.undone = run.stopped = True
    for step in run.steps:
        if step["state"] == "waiting" or (step["state"] == "running" and step["action"] == "shut"):
            step["state"] = "stopped"
    run.bump()
    tried = len(run.before)
    # It goes on when the request is gone.
    await asyncio.shield(
        hass.async_create_task(
            _undo(hass, run, _allows(user, POLICY_CONTROL), new_context()), name="wrist_assistant_routine_undo"
        )
    )
    if tried and len(run.not_back) == tried:
        raise HouseError("failed", "nothing could be put back")
    return _reply(hass, user, run)
