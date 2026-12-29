"""Leaving and Hush: one tap for the whole house.

The app's Leaving and Hush tiles, pull menu icons and Quick Actions icons
(app repo ``docs/leaving_hush_plan_2026-12.md``). Nothing rides the delta: a
device asks with the signed ``house_get`` when a menu opens or while a tile
shows, and after every change.

``house_get`` (``{full?}``) answers:

- ``leave``: the things that are on and that Leaving turns off.
- ``kept``: the things that are on and that Leaving keeps on.
- ``playing``: the players that play now, each with ``how`` Hush makes it
  quiet (``pause``, ``mute`` or ``volume``).
- ``hushed``: the players Hush made quiet that are still quiet, each with
  its ``how``. Empty when the house is not hushed.
- ``undo``: true while this user's last Leaving can be put back.
- ``all`` (only with ``full``): every thing Leaving may touch, each with
  ``rule`` ``off`` (Leaving turns it off), ``keep`` (kept on) or ``skip``
  (a switch or plug Leaving leaves alone), for the keep editor.

Rows are ``entity_id``, ``name``, ``domain``, ``state`` and ``on``, and a
media player's ``kind`` (``tv`` or ``speaker``, ``player_kind``) for the
Leaving list's switches.

Leaving takes lights, fans and media players. Switches and input booleans
are skipped unless the user added them, since a plug may run a fridge. A
thing that is disabled, hidden (a group's members included, since the group
covers them) or has an entity category is never touched.

``house_leave`` (``{skip?}``) turns off ``leave`` except ``skip`` (kept on
this time only) and keeps how they were, so ``house_undo`` puts them back
with Home Assistant's own scene restore. Of a light group each lamp that was on
is kept, not the group: turned on as one it would light every lamp in it. The
saved state lives in memory: a restart loses it.

``house_hush`` (``{to: "hush" | "play"}``) makes every playing player quiet,
or brings back the ones it made quiet. A player that can pause is paused,
else muted, else set to volume 0 and its volume kept. A player someone
changed in the meantime is left alone. The hushed list is the house's, so
every device and person sees it.

A player often says it stopped a moment after its call is over. So a change
waits up to 2 s for the things to say so before it answers, and a player that
takes longer stays hushed for 15 s, or its second tap could not play it again.

``house_rules_set`` (``{keep?, add?, lockup_skip?, lockup_add?}``) saves
this user's keep list, the switches they added and Lock Up's check list. A
list left out stays as it is.

Lock Up (app repo ``docs/lock_up_plan_2026-12.md``, capability
``house_lockup``) rides every house reply as ``lockup``: the locks and the
garage, gate and door covers (``things``), the doors and windows that are
open (``open``) and the alarm (``alarm``), with ``all`` under ``full``. A
thing or sensor counts when it or its device has an area, so a car's lock
stays out, unless the person added it (``lockup_add``); ``lockup_skip`` never
checks it. ``house_lock_up`` locks and closes, waits up to 30 s for each to
say so, then arms the alarm away unless a thing did not get there or a door
is open (``held``).

:func:`plan_house`, :func:`hush_how`, :func:`still_quiet`,
:func:`plan_lockup`, :func:`lockup_arm_step` and :func:`lockup_failed` are
pure and tested without Home Assistant.
"""

from __future__ import annotations

import asyncio
import logging
import re
import time
from collections.abc import Callable, Iterable, Mapping
from typing import Any

_LOGGER = logging.getLogger(__name__)

STORE_KEY = "wrist_assistant.house"
STORE_VERSION = 1
DATA_KEY = "wrist_assistant_house"

MAX_ROWS = 200
MAX_RULES = 500
# How long a change waits for its calls before it answers.
SET_TIMEOUT_S = 10.0
# How long it then waits for the things to say they changed.
SETTLE_S = 2.0
# How long a hushed player that still says it plays counts as hushed.
HUSH_GRACE_S = 15.0
# How long Undo stays, so a forgotten one never puts the house back a day later.
UNDO_FOR_S = 6 * 3600

LEAVE_DOMAINS = frozenset({"light", "fan", "media_player"})
ADD_DOMAINS = frozenset({"switch", "input_boolean"})
ALL_DOMAINS = LEAVE_DOMAINS | ADD_DOMAINS
MEDIA_OFF = frozenset({"off", "standby", "unavailable", "unknown"})
MEDIA_PLAYING = frozenset({"playing", "buffering"})
DOMAIN_ORDER = {"light": 0, "fan": 1, "media_player": 2, "switch": 3, "input_boolean": 3}

# Lock Up: the kinds it covers, the cover classes it closes and the door
# and window classes it checks.
LOCKUP_COVER_CLASSES = frozenset({"garage", "gate", "door"})
LOCKUP_SENSOR_CLASSES = frozenset({"door", "window", "garage_door", "opening"})
LOCKUP_DOMAINS = frozenset({"lock", "cover", "binary_sensor", "alarm_control_panel"})
LOCKUP_KIND_ORDER = {"lock": 0, "garage": 1}
# How long Lock Up waits for the locks and covers to say locked or closed.
LOCKUP_WAIT_S = 30.0
# AlarmControlPanelEntityFeature.ARM_CUSTOM_BYPASS.
ALARM_ARM_CUSTOM_BYPASS = 16
NOT_THERE = frozenset({"unavailable", "unknown"})
# Each person's saved lists: Leaving's keep list and added switches, and
# Lock Up's skipped and added things.
RULE_KEYS = ("keep", "add", "lockup_skip", "lockup_add")

# MediaPlayerEntityFeature bits, so this file needs no import to be tested.
MEDIA_PAUSE = 1
MEDIA_VOLUME_SET = 4
MEDIA_VOLUME_MUTE = 8
MEDIA_TURN_OFF = 256


class HouseError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def _text(raw: Any) -> str | None:
    return raw.strip() if isinstance(raw, str) and raw.strip() else None


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def is_on(domain: str, state: str) -> bool:
    """Whether Leaving would turn it off: on, or a media player not off."""
    if domain == "media_player":
        return state not in MEDIA_OFF
    return state == "on"


def hush_how(features: int) -> str | None:
    """How Hush makes a player quiet, or None when it cannot."""
    if features & MEDIA_PAUSE:
        return "pause"
    if features & MEDIA_VOLUME_MUTE:
        return "mute"
    if features & MEDIA_VOLUME_SET:
        return "volume"
    return None


def still_quiet(how: str, state: str, attributes: Mapping[str, Any]) -> bool:
    """Whether a player Hush made quiet is still as Hush left it."""
    if how == "pause":
        return state == "paused"
    if how == "mute":
        return attributes.get("is_volume_muted") is True and state not in MEDIA_OFF
    if how == "volume":
        level = attributes.get("volume_level")
        return isinstance(level, (int, float)) and level <= 0.001 and state not in MEDIA_OFF
    return False


def keep_hushed(item: dict[str, Any], state: str, attributes: Mapping[str, Any], now: float) -> bool:
    """Whether a player stays on the hushed list: it is quiet as Hush left it,
    or it was never quiet yet and Hush asked it a moment ago (``at``). Once it
    was quiet (``quiet``), any change is someone's own."""
    if still_quiet(item["how"], state, attributes):
        item["quiet"] = True
        return True
    return not item.get("quiet") and state in MEDIA_PLAYING and now - item.get("at", 0.0) < HUSH_GRACE_S


_TV_WORD = re.compile(r"(?<![a-z])tv(?![a-z])", re.IGNORECASE)


def player_kind(attributes: Mapping[str, Any], name: str) -> str:
    """A media player's kind for the Leaving list's switches: ``tv`` or ``speaker``.

    Its ``device_class`` decides; with none, a name with the word TV is a TV.
    """
    device_class = attributes.get("device_class")
    if device_class == "tv":
        return "tv"
    if device_class in ("speaker", "receiver"):
        return "speaker"
    return "tv" if _TV_WORD.search(name) else "speaker"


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


def _row(entity_id: str, state: str, attributes: Mapping[str, Any]) -> dict[str, Any]:
    domain = domain_of(entity_id)
    name = _text(attributes.get("friendly_name")) or entity_id
    row = {
        "entity_id": entity_id,
        "name": name,
        "domain": domain,
        "state": state,
        "on": is_on(domain, state),
    }
    if domain == "media_player":
        row["kind"] = player_kind(attributes, name)
    return row


def _order(row: Mapping[str, Any]) -> tuple[Any, ...]:
    return (DOMAIN_ORDER.get(row["domain"], 9), row["name"].casefold(), row["entity_id"])


def plan_house(
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
    may_control: Callable[[str], bool],
    keep: Iterable[str],
    add: Iterable[str],
) -> dict[str, list[dict[str, Any]]]:
    """The house as Leaving and Hush see it.

    ``entries`` are registry entries as ``{"entity_id", "disabled", "hidden",
    "category"}``. Answers ``all`` (every thing with its ``rule``), ``leave``,
    ``kept`` and ``playing`` (rows with ``how``), each sorted lights first.
    """
    keep_set, add_set = set(keep), set(add)
    every: list[dict[str, Any]] = []
    seen: set[str] = set()
    for entry in entries:
        entity_id = entry.get("entity_id")
        if not isinstance(entity_id, str) or entity_id in seen:
            continue
        domain = domain_of(entity_id)
        if domain not in ALL_DOMAINS:
            continue
        if entry.get("disabled") or entry.get("hidden") or entry.get("category"):
            continue
        if not may_control(entity_id):
            continue
        found = state_of(entity_id)
        if found is None or found[0] in ("unavailable", "unknown"):
            continue
        seen.add(entity_id)
        row = _row(entity_id, found[0], found[1])
        if domain in ADD_DOMAINS:
            row["rule"] = "off" if entity_id in add_set else "skip"
        else:
            row["rule"] = "keep" if entity_id in keep_set else "off"
        if domain == "media_player":
            features = found[1].get("supported_features", 0)
            how = hush_how(features if isinstance(features, int) else 0)
            if how is not None:
                row["how"] = how
        every.append(row)
    every.sort(key=_order)
    leave = [row for row in every if row["on"] and row["rule"] == "off"]
    kept = [row for row in every if row["on"] and row["rule"] == "keep"]
    playing = [row for row in every if row["domain"] == "media_player" and row["state"] in MEDIA_PLAYING and "how" in row]
    return {"all": every, "leave": leave, "kept": kept, "playing": playing}


def _plain(row: Mapping[str, Any], *keys: str) -> dict[str, Any]:
    out = {key: row[key] for key in ("entity_id", "name", "domain", "state", "on", "kind") if key in row}
    for key in keys:
        if key in row:
            out[key] = row[key]
    return out


# ── Lock Up ───────────────────────────────────────────────────────────

# A door or window sensor of these is not a way into the house.
_NOT_A_DOOR = re.compile(r"(?<![a-z])(fridge|refrigerator|freezer|oven|dishwasher|mailbox)", re.IGNORECASE)


def lockup_kind(domain: str, device_class: Any) -> str | None:
    """What Lock Up makes of an entity: ``lock``, ``garage`` (a garage, gate
    or door cover), ``sensor`` (a door or window), ``alarm``, or None."""
    if domain == "lock":
        return "lock"
    if domain == "cover":
        return "garage" if device_class in LOCKUP_COVER_CLASSES else None
    if domain == "binary_sensor":
        return "sensor" if device_class in LOCKUP_SENSOR_CLASSES else None
    if domain == "alarm_control_panel":
        return "alarm"
    return None


def lockup_thing_secure(kind: str, state: str) -> bool:
    """A lock that says locked, a cover that says closed."""
    return state == ("locked" if kind == "lock" else "closed")


def lockup_problem(state: str | None) -> str | None:
    """``jammed``, ``unavailable`` (or unknown) or None."""
    if state == "jammed":
        return "jammed"
    if state is None or state in NOT_THERE:
        return "unavailable"
    return None


def alarm_code_required(attributes: Mapping[str, Any]) -> bool:
    """Whether the panel needs a code to arm: it has a code format and does
    not say the code is optional for arming."""
    return bool(attributes.get("code_format")) and attributes.get("code_arm_required") is not False


def plan_lockup(
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any], int | None] | None],
    may_control: Callable[[str], bool],
    may_read: Callable[[str], bool],
    skip: Iterable[str],
    add: Iterable[str],
) -> dict[str, Any]:
    """The house as Lock Up sees it.

    ``entries`` are registry entries as ``{"entity_id", "disabled", "hidden",
    "category", "area", "device_class", "full_name"}``, ``area`` true when the
    entity or its device has one, ``device_class`` the registry's, read when
    the state has none, and ``full_name`` what to call it when its friendly
    name is not enough ("Channel 1"). ``state_of`` answers ``(state, attributes, since)``.
    Answers ``things``, ``open``, ``alarm``, ``secure`` and ``all``.
    """
    skip_set, add_set = set(skip), set(add)
    every: list[dict[str, Any]] = []
    things: list[dict[str, Any]] = []
    opened: list[dict[str, Any]] = []
    alarms: list[dict[str, Any]] = []
    seen: set[str] = set()
    for entry in entries:
        entity_id = entry.get("entity_id")
        if not isinstance(entity_id, str) or entity_id in seen:
            continue
        domain = domain_of(entity_id)
        if domain not in LOCKUP_DOMAINS:
            continue
        if entry.get("disabled") or entry.get("hidden") or entry.get("category"):
            continue
        found = state_of(entity_id)
        if found is None:
            continue
        state, attributes, since = found
        kind = lockup_kind(domain, attributes.get("device_class") or entry.get("device_class"))
        if kind is None:
            continue
        if not (may_read(entity_id) if kind == "sensor" else may_control(entity_id)):
            continue
        seen.add(entity_id)
        name = _text(attributes.get("friendly_name")) or entity_id
        if kind == "alarm":
            if entity_id in skip_set:
                continue
            alarms.append(
                {
                    "entity_id": entity_id,
                    "name": name,
                    "state": state,
                    "secure": state.startswith("armed_"),
                    "code_required": alarm_code_required(attributes),
                    "code_format": _text(attributes.get("code_format")),
                    "bypass": bool(_features(attributes) & ALARM_ARM_CUSTOM_BYPASS),
                }
            )
            continue
        # A sensor's kind is its device class: door, window, garage_door, opening.
        row_kind = (attributes.get("device_class") or entry.get("device_class")) if kind == "sensor" else kind
        if entity_id in skip_set:
            rule = "skip"
        elif entity_id in add_set:
            rule = "added"
        elif not entry.get("area") or (kind == "sensor" and _NOT_A_DOOR.search(name)):
            rule = "out"
        else:
            rule = "in"
        # Only what is told: the rule above reads the friendly name.
        name = entry.get("full_name") or name
        every.append({"entity_id": entity_id, "name": name, "kind": row_kind, "rule": rule})
        if rule not in ("in", "added"):
            continue
        if kind == "sensor":
            if state == "on":
                opened.append({"entity_id": entity_id, "name": name, "kind": row_kind, "since": since})
            continue
        secure = lockup_thing_secure(kind, state)
        things.append(
            {
                "entity_id": entity_id,
                "name": name,
                "kind": kind,
                "state": state,
                "secure": secure,
                "problem": None if secure else lockup_problem(state),
            }
        )

    def by_name(row: Mapping[str, Any]) -> tuple[str, str]:
        return (row["name"].casefold(), row["entity_id"])

    things.sort(key=lambda row: (LOCKUP_KIND_ORDER.get(row["kind"], 9), *by_name(row)))
    opened.sort(key=by_name)
    every.sort(key=lambda row: (LOCKUP_KIND_ORDER.get(row["kind"], 2), *by_name(row)))
    # The first by name, one that answers before one that does not.
    alarms.sort(key=lambda row: (row["state"] in NOT_THERE, *by_name(row)))
    alarm = alarms[0] if alarms else None
    secure = all(row["secure"] for row in things) and (alarm is None or alarm["secure"])
    return {"secure": secure, "things": things, "open": opened, "alarm": alarm, "all": every}


def _features(attributes: Mapping[str, Any]) -> int:
    features = attributes.get("supported_features", 0)
    return features if isinstance(features, int) else 0


def lockup_failed(
    rows: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], str | None],
    wants_code: Iterable[str] = (),
) -> list[dict[str, Any]]:
    """The things Lock Up asked to lock or close that do not say so now,
    each with its ``problem``: ``jammed``, ``unavailable``, ``lock_code`` (one
    of ``wants_code``: a lock that wants a code also to lock) or ``timeout``."""
    coded = set(wants_code)
    failed: list[dict[str, Any]] = []
    for row in rows:
        state = state_of(row["entity_id"])
        if state is not None and lockup_thing_secure(row["kind"], state):
            continue
        problem = lockup_problem(state) or ("lock_code" if row["entity_id"] in coded else "timeout")
        failed.append({"entity_id": row["entity_id"], "name": row["name"], "problem": problem})
    return failed


def lockup_arm_step(
    alarm: Mapping[str, Any] | None,
    *,
    arm: bool,
    failed: bool,
    open_ids: Iterable[str],
    skip: Iterable[str],
    bypass: bool,
    anyway: bool,
) -> tuple[str | None, str | None]:
    """What Lock Up does with the alarm once the locks and covers are done:
    ``(held_for, service)``. ``held_for`` is ``jammed`` (a thing did not get
    there) or ``open`` (a door or window is open), else None; ``service`` is
    the alarm service to call, or None to leave the alarm as it is."""
    if not arm or alarm is None or alarm.get("state") != "disarmed":
        return None, None
    if failed and not anyway:
        return "jammed", None
    every_open = list(open_ids)
    skip_set = set(skip)
    if any(entity_id not in skip_set for entity_id in every_open) and not bypass:
        return "open", None
    if bypass and every_open and alarm.get("bypass"):
        return None, "alarm_arm_custom_bypass"
    return None, "alarm_arm_away"


def _lockup_public(plan: Mapping[str, Any], full: bool) -> dict[str, Any]:
    out = {
        "secure": plan["secure"],
        "things": plan["things"][:MAX_ROWS],
        "open": plan["open"][:MAX_ROWS],
        "alarm": plan["alarm"],
    }
    if full:
        out["all"] = plan["all"][:MAX_ROWS]
    return out


# ── on a real Home Assistant ──────────────────────────────────────────


class _House:
    """The house's hushed list, each user's undo and the saved rules."""

    def __init__(self, hass: Any) -> None:
        from homeassistant.helpers.storage import Store

        self.store = Store(hass, STORE_VERSION, STORE_KEY)
        self.rules: dict[str, dict[str, list[str]]] = {}
        # One Lock Up at a time, apart from Leaving and Hush: it may wait 30 s.
        self.lockup_lock = asyncio.Lock()
        self.loaded = False
        self.hushed: list[dict[str, Any]] = []
        # Per user: when, and each thing with the states that bring it back.
        self.undo: dict[str, tuple[float, list[tuple[str, list[Any]]]]] = {}
        self.lock = asyncio.Lock()

    async def load(self) -> None:
        if self.loaded:
            return
        data = await self.store.async_load()
        rules = data.get("rules") if isinstance(data, dict) else None
        if isinstance(rules, dict):
            for user_id, rule in rules.items():
                if isinstance(user_id, str) and isinstance(rule, dict):
                    self.rules[user_id] = {
                        key: [x for x in rule.get(key, []) if isinstance(x, str)][:MAX_RULES]
                        for key in RULE_KEYS
                    }
        self.loaded = True

    def rule(self, user_id: str | None) -> dict[str, list[str]]:
        rule = self.rules.get(user_id or "", {})
        return {key: rule.get(key, []) for key in RULE_KEYS}


def _house(hass: Any) -> _House:
    house = hass.data.get(DATA_KEY)
    if house is None:
        house = hass.data[DATA_KEY] = _House(hass)
    return house


async def _user(hass: Any, user_id: str | None) -> Any:
    if user_id is None:
        return None
    user = await hass.auth.async_get_user(user_id)
    if user is None or not user.is_active:
        raise HouseError("not_permitted", "no such user")
    return user


def _plan(hass: Any, user: Any, house: _House) -> dict[str, list[dict[str, Any]]]:
    from homeassistant.auth.permissions.const import POLICY_CONTROL
    from homeassistant.helpers import entity_registry as er

    entries = [
        {
            "entity_id": item.entity_id,
            "disabled": item.disabled_by is not None,
            "hidden": item.hidden_by is not None,
            "category": getattr(item.entity_category, "value", item.entity_category),
        }
        for item in er.async_get(hass).entities.values()
        if domain_of(item.entity_id) in ALL_DOMAINS
    ]
    # A thing with no registry entry (set up in YAML) is in the house too.
    known = {entry["entity_id"] for entry in entries}
    for domain in ALL_DOMAINS:
        for state in hass.states.async_all(domain):
            if state.entity_id not in known:
                entries.append({"entity_id": state.entity_id})

    def state_of(target: str) -> tuple[str, Mapping[str, Any]] | None:
        found = hass.states.get(target)
        return (found.state, found.attributes) if found is not None else None

    def may_control(target: str) -> bool:
        return user is None or bool(user.permissions.check_entity(target, POLICY_CONTROL))

    rule = house.rule(getattr(user, "id", None))
    return plan_house(entries, state_of, may_control, rule["keep"], rule["add"])


def _lockup(hass: Any, user: Any, house: _House) -> dict[str, Any]:
    """Lock Up's plan for ``user``, from the registries and the states."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    from .device_lookup import effective_area_id, full_entity_name

    devices = dr.async_get(hass)

    def has_area(item: Any) -> bool:
        if item.area_id:
            return True
        return bool(item.device_id and effective_area_id(devices, devices.async_get(item.device_id)))

    entries = [
        {
            "entity_id": item.entity_id,
            "disabled": item.disabled_by is not None,
            "hidden": item.hidden_by is not None,
            "category": getattr(item.entity_category, "value", item.entity_category),
            "area": has_area(item),
            "device_class": item.device_class or item.original_device_class,
            "full_name": full_entity_name(devices, item, hass.states),
        }
        for item in er.async_get(hass).entities.values()
        if domain_of(item.entity_id) in LOCKUP_DOMAINS
    ]
    # One with no registry entry (set up in YAML) has no area: only an alarm
    # or one the person added counts.
    known = {entry["entity_id"] for entry in entries}
    for domain in LOCKUP_DOMAINS:
        for state in hass.states.async_all(domain):
            if state.entity_id not in known:
                entries.append({"entity_id": state.entity_id})

    def state_of(target: str) -> tuple[str, Mapping[str, Any], int | None] | None:
        found = hass.states.get(target)
        if found is None:
            return None
        changed = getattr(found, "last_changed", None)
        return (found.state, found.attributes, int(changed.timestamp()) if changed is not None else None)

    def may(policy: str) -> Callable[[str], bool]:
        return lambda target: user is None or bool(user.permissions.check_entity(target, policy))

    rule = house.rule(getattr(user, "id", None))
    return plan_lockup(entries, state_of, may(POLICY_CONTROL), may(POLICY_READ), rule["lockup_skip"], rule["lockup_add"])


def _hushed_now(hass: Any, house: _House) -> list[dict[str, Any]]:
    """The hushed list, without the players someone changed since."""
    still: list[dict[str, Any]] = []
    now = time.monotonic()
    for item in house.hushed:
        found = hass.states.get(item["entity_id"])
        if found is not None and keep_hushed(item, found.state, found.attributes, now):
            still.append(item)
    house.hushed = still
    return still


def _reply(hass: Any, user: Any, house: _House, full: bool) -> dict[str, Any]:
    plan = _plan(hass, user, house)
    user_id = getattr(user, "id", None) or ""
    undo = house.undo.get(user_id)
    if undo is not None and time.time() - undo[0] > UNDO_FOR_S:
        house.undo.pop(user_id, None)
        undo = None
    hushed = []
    for item in _hushed_now(hass, house):
        found = hass.states.get(item["entity_id"])
        name = _text(found.attributes.get("friendly_name")) if found is not None else None
        hushed.append({"entity_id": item["entity_id"], "name": name or item["entity_id"], "how": item["how"]})
    quiet = {item["entity_id"] for item in hushed}
    playing = [row for row in plan["playing"] if row["entity_id"] not in quiet]
    reply: dict[str, Any] = {
        "leave": [_plain(row) for row in plan["leave"][:MAX_ROWS]],
        "kept": [_plain(row) for row in plan["kept"][:MAX_ROWS]],
        "playing": [_plain(row, "how") for row in playing[:MAX_ROWS]],
        "hushed": hushed,
        "undo": undo is not None,
    }
    if full:
        reply["all"] = [_plain(row, "rule") for row in plan["all"][:MAX_ROWS]]
    reply["lockup"] = _lockup_public(_lockup(hass, user, house), full)
    return reply


async def _settle(hass: Any, entity_ids: Iterable[str], done: Callable[[str, Any], bool]) -> None:
    """Waits until ``done`` is true for the state of each, or ``SETTLE_S``.
    Follows the state changes, no polling. A thing with no state is done."""
    from homeassistant.core import callback
    from homeassistant.helpers.event import async_track_state_change_event

    ids = list(entity_ids)

    def settled() -> bool:
        return all((found := hass.states.get(one)) is None or done(one, found) for one in ids)

    if settled():
        return
    wake = asyncio.Event()

    @callback
    def changed(_event: Any) -> None:
        if settled():
            wake.set()

    unsub = async_track_state_change_event(hass, ids, changed)
    try:
        await asyncio.wait_for(wake.wait(), SETTLE_S)
    except TimeoutError:
        pass
    finally:
        unsub()


async def _run(hass: Any, calls: list[tuple[str, str, dict[str, Any]]], context: Any) -> tuple[int, set[str]]:
    """Runs the calls side by side: how many went through or still run, and
    the things whose call failed."""

    async def call(domain: str, service: str, data: dict[str, Any]) -> bool:
        try:
            await hass.services.async_call(domain, service, data, blocking=True, context=context)
        except Exception:  # one thing that fails never stops the rest
            _LOGGER.debug("House %s.%s failed for %s", domain, service, data, exc_info=True)
            return False
        return True

    if not calls:
        return 0, set()
    tasks = [
        hass.async_create_task(call(*item), name=f"wrist_assistant_house_{item[2].get('entity_id')}")
        for item in calls
    ]
    _done, pending = await asyncio.wait(tasks, timeout=SET_TIMEOUT_S)
    failed = {
        item[2]["entity_id"]
        for item, task in zip(calls, tasks, strict=True)
        if task not in pending and not task.result()
    }
    return len(calls) - len(failed), failed


def _ids(raw: Any, name: str) -> list[str]:
    if raw is None:
        return []
    if not isinstance(raw, list) or len(raw) > MAX_RULES or not all(isinstance(x, str) and "." in x for x in raw):
        raise HouseError("invalid", f"{name} must be a list of entity ids")
    return list(dict.fromkeys(raw))


async def async_house(hass: Any, full: Any, user_id: str | None) -> dict[str, Any]:
    """The ``house_get`` reply's fields beside ``ok``."""
    user = await _user(hass, user_id)
    house = _house(hass)
    await house.load()
    return _reply(hass, user, house, full is True)


async def async_house_leave(hass: Any, skip: Any, user_id: str | None, context: Any) -> dict[str, Any]:
    """Runs ``house_leave``; the reply's fields beside ``ok``."""
    skip_ids = set(_ids(skip, "skip"))
    user = await _user(hass, user_id)
    house = _house(hass)
    await house.load()
    async with house.lock:
        plan = _plan(hass, user, house)
        targets = [row for row in plan["leave"] if row["entity_id"] not in skip_ids]
        saved = [(row["entity_id"], _as_it_was(hass, row["entity_id"])) for row in targets]
        calls: list[tuple[str, str, dict[str, Any]]] = []
        for row in targets:
            domain, entity_id = row["domain"], row["entity_id"]
            if domain == "media_player":
                found = hass.states.get(entity_id)
                features = found.attributes.get("supported_features", 0) if found is not None else 0
                features = features if isinstance(features, int) else 0
                if features & MEDIA_TURN_OFF:
                    calls.append((domain, "turn_off", {"entity_id": entity_id}))
                elif features & MEDIA_PAUSE and row["state"] in MEDIA_PLAYING:
                    calls.append((domain, "media_pause", {"entity_id": entity_id}))
                continue
            calls.append((domain, "turn_off", {"entity_id": entity_id}))
        changed, failed = await _run(hass, calls, context)
        paused = {data["entity_id"] for _, service, data in calls if service == "media_pause"}
        await _settle(
            hass,
            [data["entity_id"] for _, _, data in calls if data["entity_id"] not in failed],
            lambda one, found: (
                found.state not in MEDIA_PLAYING if one in paused else not is_on(domain_of(one), found.state)
            ),
        )
        if changed:
            house.undo[getattr(user, "id", None) or ""] = (time.time(), [one for one in saved if one[1]])
    return {"changed": changed, **_reply(hass, user, house, False)}


def _as_it_was(hass: Any, entity_id: str) -> list[Any]:
    """The states that bring the thing back: its own, or those of the lamps
    that are on in a light group."""

    def attributes_of(one: str) -> Mapping[str, Any] | None:
        found = hass.states.get(one)
        return found.attributes if found is not None else None

    lamps = lamps_of([entity_id], attributes_of) if domain_of(entity_id) == "light" else [entity_id]
    found = [state for one in lamps if (state := hass.states.get(one)) is not None]
    return found if lamps == [entity_id] else [state for state in found if state.state == "on"]


async def async_house_undo(hass: Any, user_id: str | None, context: Any) -> dict[str, Any]:
    """Runs ``house_undo``: puts back this user's last Leaving."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL
    from homeassistant.helpers.state import async_reproduce_state

    user = await _user(hass, user_id)
    house = _house(hass)
    await house.load()
    async with house.lock:
        undo = house.undo.pop(getattr(user, "id", None) or "", None)
        if undo is None or time.time() - undo[0] > UNDO_FOR_S:
            raise HouseError("no_undo", "there is nothing to put back")
        back = [one for one in undo[1] if user is None or user.permissions.check_entity(one[0], POLICY_CONTROL)]
        # A lamp may be there by itself and in a group: once is enough.
        states = list({state.entity_id: state for _, held in back for state in held}.values())
        try:
            await asyncio.wait_for(async_reproduce_state(hass, states, context=context), SET_TIMEOUT_S)
        except TimeoutError:
            pass
    return {"changed": len(back), **_reply(hass, user, house, False)}


async def async_house_hush(hass: Any, to: Any, user_id: str | None, context: Any) -> dict[str, Any]:
    """Runs ``house_hush``: ``hush`` makes the playing players quiet, ``play`` brings them back."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL

    if to not in ("hush", "play"):
        raise HouseError("invalid", "to must be hush or play")
    user = await _user(hass, user_id)
    house = _house(hass)
    await house.load()

    def may_control(target: str) -> bool:
        return user is None or bool(user.permissions.check_entity(target, POLICY_CONTROL))

    async with house.lock:
        calls: list[tuple[str, str, dict[str, Any]]] = []
        # How each player asked now is made quiet, or was.
        asked: dict[str, str] = {}
        if to == "hush":
            plan = _plan(hass, user, house)
            have = {item["entity_id"] for item in _hushed_now(hass, house)}
            for row in plan["playing"]:
                entity_id, how = row["entity_id"], row["how"]
                if entity_id in have:
                    continue
                item: dict[str, Any] = {"entity_id": entity_id, "how": how, "at": time.monotonic()}
                if how == "pause":
                    calls.append(("media_player", "media_pause", {"entity_id": entity_id}))
                elif how == "mute":
                    calls.append(("media_player", "volume_mute", {"entity_id": entity_id, "is_volume_muted": True}))
                else:
                    found = hass.states.get(entity_id)
                    level = found.attributes.get("volume_level") if found is not None else None
                    if not isinstance(level, (int, float)) or level <= 0.001:
                        continue
                    item["volume"] = float(level)
                    calls.append(("media_player", "volume_set", {"entity_id": entity_id, "volume_level": 0}))
                house.hushed.append(item)
                asked[entity_id] = how
            changed, failed = await _run(hass, calls, context)
            house.hushed = [item for item in house.hushed if item["entity_id"] not in failed]
            await _settle(
                hass,
                asked.keys() - failed,
                lambda one, found: (
                    found.state not in MEDIA_PLAYING or still_quiet(asked[one], found.state, found.attributes)
                ),
            )
        else:
            back = [item for item in _hushed_now(hass, house) if may_control(item["entity_id"])]
            for item in back:
                entity_id = item["entity_id"]
                asked[entity_id] = item["how"]
                if item["how"] == "pause":
                    calls.append(("media_player", "media_play", {"entity_id": entity_id}))
                elif item["how"] == "mute":
                    calls.append(("media_player", "volume_mute", {"entity_id": entity_id, "is_volume_muted": False}))
                else:
                    calls.append(
                        ("media_player", "volume_set", {"entity_id": entity_id, "volume_level": item.get("volume", 0.3)})
                    )
            gone = {item["entity_id"] for item in back}
            house.hushed = [item for item in house.hushed if item["entity_id"] not in gone]
            changed, failed = await _run(hass, calls, context)
            await _settle(
                hass,
                asked.keys() - failed,
                lambda one, found: not still_quiet(asked[one], found.state, found.attributes),
            )
    return {"changed": changed, **_reply(hass, user, house, False)}


def rules_update(
    old: Mapping[str, list[str]],
    keep: Any = None,
    add: Any = None,
    lockup_skip: Any = None,
    lockup_add: Any = None,
) -> dict[str, list[str]]:
    """A person's lists after ``house_rules_set``: each list sent replaces
    the saved one, each left out stays as it is."""
    wanted = {
        "keep": (keep, LEAVE_DOMAINS),
        "add": (add, ADD_DOMAINS),
        "lockup_skip": (lockup_skip, LOCKUP_DOMAINS),
        "lockup_add": (lockup_add, LOCKUP_DOMAINS - {"alarm_control_panel"}),
    }
    new: dict[str, list[str]] = {}
    for key, (raw, domains) in wanted.items():
        if raw is None:
            new[key] = list(old.get(key, []))
        else:
            new[key] = [x for x in _ids(raw, key) if domain_of(x) in domains]
    return new


async def async_house_rules_set(
    hass: Any,
    keep: Any,
    add: Any,
    user_id: str | None,
    lockup_skip: Any = None,
    lockup_add: Any = None,
) -> dict[str, Any]:
    """Saves this user's keep list, added switches and Lock Up's check list;
    the full reply."""
    user = await _user(hass, user_id)
    house = _house(hass)
    await house.load()
    async with house.lock:
        user_key = getattr(user, "id", None) or ""
        house.rules[user_key] = rules_update(house.rule(user_key), keep, add, lockup_skip, lockup_add)
        await house.store.async_save({"rules": house.rules})
    return _reply(hass, user, house, True)


def _flag(raw: Any, name: str, default: bool) -> bool:
    if raw is None:
        return default
    if not isinstance(raw, bool):
        raise HouseError("invalid", f"{name} must be true or false")
    return raw


async def _wait_secure(hass: Any, rows: list[dict[str, Any]], calls: list[Any], timeout: float) -> None:
    """Waits until every row says locked or closed, jammed, or its call
    failed, or until ``timeout``. Follows the state changes, no polling."""
    from homeassistant.core import callback
    from homeassistant.helpers.event import async_track_state_change_event

    wake = asyncio.Event()
    gave_up: set[str] = set()

    def settled() -> bool:
        for row in rows:
            if row["entity_id"] in gave_up:
                continue
            found = hass.states.get(row["entity_id"])
            state = found.state if found is not None else None
            if state is None or not (lockup_thing_secure(row["kind"], state) or state == "jammed"):
                return False
        return True

    @callback
    def changed(_event: Any) -> None:
        if settled():
            wake.set()

    def call_done(entity_id: str) -> Callable[[Any], None]:
        def done(task: Any) -> None:
            if task.cancelled() or task.exception() is not None or task.result() is False:
                gave_up.add(entity_id)
                if settled():
                    wake.set()

        return done

    unsub = async_track_state_change_event(hass, [row["entity_id"] for row in rows], changed)
    try:
        for row, task in zip(rows, calls, strict=True):
            task.add_done_callback(call_done(row["entity_id"]))
        if not settled():
            try:
                await asyncio.wait_for(wake.wait(), timeout)
            except TimeoutError:
                pass
    finally:
        unsub()


async def async_house_lock_up(
    hass: Any,
    payload: Mapping[str, Any],
    user_id: str | None,
    context: Any,
) -> dict[str, Any]:
    """Runs ``house_lock_up`` (``{skip?, arm?, bypass?, code?, anyway?}``):
    locks and closes, waits, then arms. The reply's fields beside ``ok``."""
    from homeassistant.exceptions import HomeAssistantError

    skip_ids = set(_ids(payload.get("skip"), "skip"))
    arm = _flag(payload.get("arm"), "arm", True)
    bypass = _flag(payload.get("bypass"), "bypass", False)
    anyway = _flag(payload.get("anyway"), "anyway", False)
    code = payload.get("code")
    if code is not None and not isinstance(code, str):
        raise HouseError("invalid", "code must be a string")
    user = await _user(hass, user_id)
    house = _house(hass)
    await house.load()
    wants_code: set[str] = set()

    async def call(domain: str, service: str, entity_id: str) -> bool:
        try:
            await hass.services.async_call(domain, service, {"entity_id": entity_id}, blocking=True, context=context)
        except Exception:  # one thing that fails never stops the rest
            _LOGGER.debug("Lock Up %s.%s failed for %s", domain, service, entity_id, exc_info=True)
            found = hass.states.get(entity_id)
            if domain == "lock" and found is not None and found.attributes.get("code_format"):
                wants_code.add(entity_id)
            return False
        return True

    async with house.lockup_lock:
        plan = _lockup(hass, user, house)
        targets = [row for row in plan["things"] if not row["secure"] and row["entity_id"] not in skip_ids]
        # One that does not answer is not asked: it fails as unavailable.
        asked = [row for row in targets if row["state"] not in NOT_THERE]
        tasks = [
            hass.async_create_task(
                call(*(("lock", "lock") if row["kind"] == "lock" else ("cover", "close_cover")), row["entity_id"]),
                name=f"wrist_assistant_lock_up_{row['entity_id']}",
            )
            for row in asked
        ]
        if asked:
            await _wait_secure(hass, asked, tasks, LOCKUP_WAIT_S)

        def state_now(target: str) -> str | None:
            found = hass.states.get(target)
            return found.state if found is not None else None

        failed = lockup_failed(targets, state_now, wants_code)
        changed = sum(1 for row in asked if lockup_thing_secure(row["kind"], state_now(row["entity_id"]) or ""))
        alarm = plan["alarm"]
        if alarm is not None and alarm["entity_id"] in skip_ids:
            alarm = None
        if alarm is not None:
            # As it is now, after the wait.
            alarm = {**alarm, "state": state_now(alarm["entity_id"]) or alarm["state"]}
        held_for, service = lockup_arm_step(
            alarm,
            arm=arm,
            failed=bool(failed),
            open_ids=[row["entity_id"] for row in plan["open"]],
            skip=skip_ids,
            bypass=bypass,
            anyway=anyway,
        )
        armed = False
        if service is not None and alarm is not None:
            data: dict[str, Any] = {"entity_id": alarm["entity_id"]}
            if code:
                data["code"] = code
            task = hass.async_create_task(
                hass.services.async_call("alarm_control_panel", service, data, blocking=True, context=context),
                name=f"wrist_assistant_lock_up_{alarm['entity_id']}",
            )
            done, _ = await asyncio.wait({task}, timeout=SET_TIMEOUT_S)
            error: BaseException | None = None
            if task in done:
                error = RuntimeError("cancelled") if task.cancelled() else task.exception()
            if task not in done:
                # Still arming, never cancelled: the next house_get says how it went.
                task.add_done_callback(lambda late: late.cancelled() or late.exception())
            if error is None:
                armed = True
            elif isinstance(error, HomeAssistantError):
                # A wrong or missing code is refused this way.
                failed.append({"entity_id": alarm["entity_id"], "name": alarm["name"], "problem": "code"})
            else:
                _LOGGER.debug("Lock Up could not arm %s", alarm["entity_id"], exc_info=error)
                failed.append({"entity_id": alarm["entity_id"], "name": alarm["name"], "problem": "unavailable"})
    return {
        "result": "held" if held_for else "done",
        "held_for": held_for,
        "changed": changed,
        "failed": failed,
        "armed": armed,
        **_reply(hass, user, house, False),
    }
