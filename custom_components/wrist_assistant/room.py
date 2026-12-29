"""Room: everything in the room of one entity, with All off.

The app's Room page, in the More tab of every control (app repo
``docs/more_tab_plan_2026-12.md``). A device asks with the signed
``room_get`` (``{entity_id}``) when the page opens, and again while it is on
screen, so nothing is added to the delta:

``{"entity_id", "area": {"id", "name"} | null, "things": [...], "more": n}``

- ``area``: the entity's own area, else its device's, as Home Assistant
  itself reads it. ``null`` when it is in no area.
- ``things``: the area's lights, switches, fans, media players, input
  booleans and humidifiers that the user may read, not disabled, not hidden
  by the user and with no entity category. A light a group hides (Home
  Assistant hides a group's members) is listed, and so is the asked entity
  whatever it is (asked 2026-12-12: a dimmer in a lamp group was missing); lights first, then switches, fans and
  speakers, each by name, with offline things last: ``entity_id``, ``name``,
  ``domain``, ``state``, ``on``, and ``brightness`` (0 to 100) for a light
  that is on. At most ``MAX_THINGS``; ``more`` counts the rest.

``room_set`` (``{entity_id, to, target?}``) turns things of that room off or
on and answers with ``changed`` and the room as it is after:

- no ``target``: the room's lights only (Lights off, Lights on), never
  its plugs, TVs and speakers (asked 2026-12-12);
- ``target``: that one thing of the room.

Off is ``<domain>.turn_off``; a media player that cannot turn off is paused.
On is ``<domain>.turn_on``; a media player that cannot turn on plays. A
thing the user may not control is skipped. The calls run as the user, so
the logbook names the person.

:func:`build_things` and :func:`plan_calls` are pure and tested without
Home Assistant.
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Callable, Iterable, Mapping
from typing import Any

_LOGGER = logging.getLogger(__name__)

MAX_THINGS = 40
# How long room_set waits for the calls before it answers.
SET_TIMEOUT_S = 10.0

ROOM_DOMAINS = frozenset({"light", "switch", "fan", "media_player", "input_boolean", "humidifier"})
MEDIA_ON = frozenset({"on", "playing", "buffering"})
# The list's order: lights first, then plugs and switches, then fans and
# humidifiers, then speakers and TVs (asked 2026-12-12: a light far down an
# A to Z list was not seen).
DOMAIN_ORDER = {"light": 0, "switch": 1, "input_boolean": 1, "fan": 2, "humidifier": 2, "media_player": 3}

# MediaPlayerEntityFeature bits, so this file needs no import to be tested.
MEDIA_PAUSE = 1
MEDIA_TURN_ON = 128
MEDIA_TURN_OFF = 256
MEDIA_PLAY = 16384


class RoomError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def _text(raw: Any) -> str | None:
    return raw.strip() if isinstance(raw, str) and raw.strip() else None


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def is_on(domain: str, state: str) -> bool:
    """Whether a thing counts as on: ``on``, or a media player that plays."""
    if domain == "media_player":
        return state in MEDIA_ON
    return state == "on"


def thing_dict(entity_id: str, state: str, attributes: Mapping[str, Any]) -> dict[str, Any]:
    """One row of ``things``."""
    domain = domain_of(entity_id)
    on = is_on(domain, state)
    row: dict[str, Any] = {
        "entity_id": entity_id,
        "name": _text(attributes.get("friendly_name")) or entity_id,
        "domain": domain,
        "state": state,
        "on": on,
    }
    brightness = attributes.get("brightness")
    if domain == "light" and on and isinstance(brightness, (int, float)) and not isinstance(brightness, bool):
        row["brightness"] = max(1, min(100, round(brightness / 255 * 100)))
    return row


def build_things(
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
    may_read: Callable[[str], bool],
    keep: str | None = None,
) -> tuple[list[dict[str, Any]], int]:
    """The room's rows and how many more there were past ``MAX_THINGS``.

    ``entries`` are the area's registry entries as ``{"entity_id",
    "disabled", "hidden", "category", "full_name"}``, ``hidden`` true only for
    a thing the user hid and ``full_name`` what to call it when its friendly
    name is not enough ("Channel 1"). A thing is listed when its domain is a room domain, it is not
    disabled or hidden, it has no category, the user may read it and it has
    a state. ``keep`` (the asked entity) skips the hidden and category test.
    """
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()
    for entry in entries:
        entity_id = entry.get("entity_id")
        if not isinstance(entity_id, str) or entity_id in seen:
            continue
        if domain_of(entity_id) not in ROOM_DOMAINS:
            continue
        if entry.get("disabled"):
            continue
        if entity_id != keep and (entry.get("hidden") or entry.get("category")):
            continue
        if not may_read(entity_id):
            continue
        found = state_of(entity_id)
        if found is None:
            continue
        seen.add(entity_id)
        row = thing_dict(entity_id, found[0], found[1])
        row["name"] = entry.get("full_name") or row["name"]
        rows.append(row)
    rows.sort(
        key=lambda row: (
            row["state"] == "unavailable",
            DOMAIN_ORDER.get(row["domain"], 9),
            row["name"].casefold(),
            row["entity_id"],
        )
    )
    return rows[:MAX_THINGS], max(0, len(rows) - MAX_THINGS)


def plan_calls(
    things: Iterable[Mapping[str, Any]],
    to: str,
    target: str | None,
    features_of: Callable[[str], int],
    may_control: Callable[[str], bool],
) -> list[tuple[str, str, str]]:
    """The service calls of ``room_set``: ``(domain, service, entity_id)``.

    ``things`` are the room's rows (:func:`build_things`). With ``target``
    only that row is changed; else only the room's lights. A row already at
    ``to``, one the user may
    not control and a media player that can do neither way are skipped.
    """
    calls: list[tuple[str, str, str]] = []
    for thing in things:
        entity_id = thing["entity_id"]
        domain = thing["domain"]
        if target is not None:
            if entity_id != target:
                continue
        elif domain != "light":
            continue
        if bool(thing["on"]) == (to == "on"):
            continue
        if not may_control(entity_id):
            continue
        if domain == "media_player":
            features = features_of(entity_id)
            if to == "off":
                if features & MEDIA_TURN_OFF:
                    calls.append((domain, "turn_off", entity_id))
                elif features & MEDIA_PAUSE and thing["state"] in ("playing", "buffering"):
                    calls.append((domain, "media_pause", entity_id))
            elif features & MEDIA_TURN_ON and thing["state"] in ("off", "standby"):
                calls.append((domain, "turn_on", entity_id))
            elif features & MEDIA_PLAY:
                calls.append((domain, "media_play", entity_id))
            continue
        calls.append((domain, "turn_off" if to == "off" else "turn_on", entity_id))
    return calls


# ── on a real Home Assistant ──────────────────────────────────────────


async def _user(hass: Any, user_id: str | None, entity_id: str) -> Any:
    """The user, after the checks every room op makes."""
    from homeassistant.auth.permissions.const import POLICY_READ

    if not isinstance(entity_id, str) or "." not in entity_id:
        raise RoomError("invalid", "entity_id is required")
    if hass.states.get(entity_id) is None:
        raise RoomError("not_found", "no such entity")
    if user_id is None:
        return None
    user = await hass.auth.async_get_user(user_id)
    if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
        raise RoomError("not_permitted", "this user may not read that entity")
    return user


def _room(hass: Any, entity_id: str, user: Any) -> tuple[dict[str, Any] | None, list[dict[str, Any]], int]:
    """The area of ``entity_id`` and its things, for ``user``."""
    from homeassistant.auth.permissions.const import POLICY_READ
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    from .device_lookup import effective_area_id, full_entity_name

    entities = er.async_get(hass)
    devices = dr.async_get(hass)

    def area_of(entry: Any) -> str | None:
        if entry.area_id:
            return entry.area_id
        return effective_area_id(devices, devices.async_get(entry.device_id)) if entry.device_id else None

    own = entities.async_get(entity_id)
    area_id = area_of(own) if own is not None else None
    area = ar.async_get(hass).async_get_area(area_id) if area_id else None
    if area is None:
        return None, [], 0

    entries = [
        {
            "entity_id": item.entity_id,
            "disabled": item.disabled_by is not None,
            # A group hides its members (hidden_by integration): those stay.
            "hidden": getattr(getattr(item, "hidden_by", None), "value", None) == "user",
            "category": getattr(item.entity_category, "value", item.entity_category),
            "full_name": full_entity_name(devices, item, hass.states),
        }
        for item in entities.entities.values()
        if domain_of(item.entity_id) in ROOM_DOMAINS and area_of(item) == area.id
    ]

    def state_of(target: str) -> tuple[str, Mapping[str, Any]] | None:
        found = hass.states.get(target)
        return (found.state, found.attributes) if found is not None else None

    def may_read(target: str) -> bool:
        return user is None or bool(user.permissions.check_entity(target, POLICY_READ))

    things, more = build_things(entries, state_of, may_read, keep=entity_id)
    return {"id": area.id, "name": area.name}, things, more


def _reply(entity_id: str, area: dict[str, Any] | None, things: list[dict[str, Any]], more: int) -> dict[str, Any]:
    reply: dict[str, Any] = {"entity_id": entity_id, "area": area, "things": things}
    if more:
        reply["more"] = more
    return reply


async def async_room(hass: Any, entity_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``room_get`` reply's fields beside ``ok``."""
    user = await _user(hass, user_id, entity_id)
    area, things, more = _room(hass, entity_id, user)
    return _reply(entity_id, area, things, more)


async def async_room_set(
    hass: Any,
    entity_id: Any,
    to: Any,
    target: Any,
    user_id: str | None,
    context: Any,
) -> dict[str, Any]:
    """Runs ``room_set``; the reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_CONTROL

    if to not in ("off", "on"):
        raise RoomError("invalid", "to must be off or on")
    if target is not None and (not isinstance(target, str) or "." not in target):
        raise RoomError("invalid", "target must be an entity id")
    user = await _user(hass, user_id, entity_id)
    area, things, _more = _room(hass, entity_id, user)
    if area is None:
        raise RoomError("not_found", "this entity is in no room")
    if target is not None and not any(thing["entity_id"] == target for thing in things):
        raise RoomError("not_found", "that thing is not in this room")

    def features_of(target_id: str) -> int:
        found = hass.states.get(target_id)
        raw = found.attributes.get("supported_features", 0) if found is not None else 0
        return raw if isinstance(raw, int) else 0

    def may_control(target_id: str) -> bool:
        return user is None or bool(user.permissions.check_entity(target_id, POLICY_CONTROL))

    calls = plan_calls(things, to, target, features_of, may_control)

    async def call(domain: str, service: str, target_id: str) -> bool:
        try:
            await hass.services.async_call(
                domain, service, {"entity_id": target_id}, blocking=True, context=context
            )
        except Exception:  # one thing that fails never stops the rest
            _LOGGER.debug("Room %s.%s failed for %s", domain, service, target_id, exc_info=True)
            return False
        return True

    changed = 0
    if calls:
        # Tasks Home Assistant keeps, so a slow one runs on after the answer
        # (counted as changed) and is never cancelled.
        tasks = [
            hass.async_create_task(call(*item), name=f"wrist_assistant_room_{item[2]}") for item in calls
        ]
        done, pending = await asyncio.wait(tasks, timeout=SET_TIMEOUT_S)
        changed = sum(1 for task in done if task.result()) + len(pending)
    area, things, more = _room(hass, entity_id, user)
    return {"changed": changed, **_reply(entity_id, area, things, more)}
