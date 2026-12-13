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
with Home Assistant's own scene restore. The saved state lives in memory: a
restart loses it.

``house_hush`` (``{to: "hush" | "play"}``) makes every playing player quiet,
or brings back the ones it made quiet. A player that can pause is paused,
else muted, else set to volume 0 and its volume kept. A player someone
changed in the meantime is left alone. The hushed list is the house's, so
every device and person sees it.

``house_rules_set`` (``{keep, add}``) saves this user's keep list and the
switches they added.

:func:`plan_house`, :func:`hush_how` and :func:`still_quiet` are pure and
tested without Home Assistant.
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
# How long Undo stays, so a forgotten one never puts the house back a day later.
UNDO_FOR_S = 6 * 3600

LEAVE_DOMAINS = frozenset({"light", "fan", "media_player"})
ADD_DOMAINS = frozenset({"switch", "input_boolean"})
ALL_DOMAINS = LEAVE_DOMAINS | ADD_DOMAINS
MEDIA_OFF = frozenset({"off", "standby", "unavailable", "unknown"})
MEDIA_PLAYING = frozenset({"playing", "buffering"})
DOMAIN_ORDER = {"light": 0, "fan": 1, "media_player": 2, "switch": 3, "input_boolean": 3}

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


# ── on a real Home Assistant ──────────────────────────────────────────


class _House:
    """The house's hushed list, each user's undo and the saved rules."""

    def __init__(self, hass: Any) -> None:
        from homeassistant.helpers.storage import Store

        self.store = Store(hass, STORE_VERSION, STORE_KEY)
        self.rules: dict[str, dict[str, list[str]]] = {}
        self.loaded = False
        self.hushed: list[dict[str, Any]] = []
        self.undo: dict[str, tuple[float, list[Any]]] = {}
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
                        "keep": [x for x in rule.get("keep", []) if isinstance(x, str)][:MAX_RULES],
                        "add": [x for x in rule.get("add", []) if isinstance(x, str)][:MAX_RULES],
                    }
        self.loaded = True

    def rule(self, user_id: str | None) -> dict[str, list[str]]:
        return self.rules.get(user_id or "", {"keep": [], "add": []})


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


def _hushed_now(hass: Any, house: _House) -> list[dict[str, Any]]:
    """The hushed list, without the players someone changed since."""
    still: list[dict[str, Any]] = []
    for item in house.hushed:
        found = hass.states.get(item["entity_id"])
        if found is not None and still_quiet(item["how"], found.state, found.attributes):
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
    reply: dict[str, Any] = {
        "leave": [_plain(row) for row in plan["leave"][:MAX_ROWS]],
        "kept": [_plain(row) for row in plan["kept"][:MAX_ROWS]],
        "playing": [_plain(row, "how") for row in plan["playing"][:MAX_ROWS]],
        "hushed": hushed,
        "undo": undo is not None,
    }
    if full:
        reply["all"] = [_plain(row, "rule") for row in plan["all"][:MAX_ROWS]]
    return reply


async def _run(hass: Any, calls: list[tuple[str, str, dict[str, Any]]], context: Any) -> int:
    """Runs the calls side by side; how many went through or still run."""

    async def call(domain: str, service: str, data: dict[str, Any]) -> bool:
        try:
            await hass.services.async_call(domain, service, data, blocking=True, context=context)
        except Exception:  # one thing that fails never stops the rest
            _LOGGER.debug("House %s.%s failed for %s", domain, service, data, exc_info=True)
            return False
        return True

    if not calls:
        return 0
    tasks = [
        hass.async_create_task(call(*item), name=f"wrist_assistant_house_{item[2].get('entity_id')}")
        for item in calls
    ]
    done, pending = await asyncio.wait(tasks, timeout=SET_TIMEOUT_S)
    return sum(1 for task in done if task.result()) + len(pending)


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
        saved = [hass.states.get(row["entity_id"]) for row in targets]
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
        changed = await _run(hass, calls, context)
        if changed:
            house.undo[getattr(user, "id", None) or ""] = (time.time(), [s for s in saved if s is not None])
    return {"changed": changed, **_reply(hass, user, house, False)}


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
        states = [
            state
            for state in undo[1]
            if user is None or user.permissions.check_entity(state.entity_id, POLICY_CONTROL)
        ]
        try:
            await asyncio.wait_for(async_reproduce_state(hass, states, context=context), SET_TIMEOUT_S)
        except TimeoutError:
            pass
    return {"changed": len(states), **_reply(hass, user, house, False)}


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
        if to == "hush":
            plan = _plan(hass, user, house)
            have = {item["entity_id"] for item in _hushed_now(hass, house)}
            for row in plan["playing"]:
                entity_id, how = row["entity_id"], row["how"]
                if entity_id in have:
                    continue
                item: dict[str, Any] = {"entity_id": entity_id, "how": how}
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
            changed = await _run(hass, calls, context)
        else:
            back = [item for item in _hushed_now(hass, house) if may_control(item["entity_id"])]
            for item in back:
                entity_id = item["entity_id"]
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
            changed = await _run(hass, calls, context)
    return {"changed": changed, **_reply(hass, user, house, False)}


async def async_house_rules_set(hass: Any, keep: Any, add: Any, user_id: str | None) -> dict[str, Any]:
    """Saves this user's keep list and added switches; the full reply."""
    keep_ids, add_ids = _ids(keep, "keep"), _ids(add, "add")
    user = await _user(hass, user_id)
    house = _house(hass)
    await house.load()
    async with house.lock:
        house.rules[getattr(user, "id", None) or ""] = {
            "keep": [x for x in keep_ids if domain_of(x) in LEAVE_DOMAINS],
            "add": [x for x in add_ids if domain_of(x) in ADD_DOMAINS],
        }
        await house.store.async_save({"rules": house.rules})
    return _reply(hass, user, house, True)
