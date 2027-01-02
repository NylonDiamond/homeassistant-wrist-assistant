"""Bring It Here: what plays in another room goes on in this one.

``music_here`` (``{area_id}``) answers ``from``, the players that play
elsewhere and could go on here, each ``entity_id``, ``name``, ``title``,
``artist`` and ``way``, and ``to``, the speaker of the area they would go on
with, or null.

``way`` is ``queue`` for two Music Assistant players
(``music_assistant.transfer_queue``) and ``join`` for two players of one
platform that can be grouped: the new one joins, and once it plays the old one
leaves. Anything else is not offered, and never a TV. A player this person may
not control is not offered either.

``music_bring`` (``{from, to}``) does it and answers ``{"playing": bool}``. The
volume here stays as it is. When it does not play here within 8 seconds the
old player goes on, and ``playing`` is false.

:func:`plan_here` and :func:`arrived` are pure and tested without Home Assistant.
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Callable, Iterable, Mapping
from typing import Any

from .house import MEDIA_PLAYING, HouseError, _user, player_kind

_LOGGER = logging.getLogger(__name__)

DATA_KEY = "wrist_assistant_music_bring"
MUSIC_ASSISTANT = "music_assistant"
# MediaPlayerEntityFeature.GROUPING, so this file needs no import to be tested.
GROUPING = 524288
# How long the music may take to play here.
ARRIVE_S = 8.0
# How long the old player has to go quiet, and the new one to go on without it.
LEAVE_S = 4.0
MAX_ROWS = 12
AWAY = frozenset({"unavailable", "unknown"})


def _text(raw: Any) -> str | None:
    return raw.strip() if isinstance(raw, str) and raw.strip() else None


def _members(player: Mapping[str, Any]) -> list[str]:
    raw = player["attributes"].get("group_members")
    return [one for one in raw if isinstance(one, str)] if isinstance(raw, (list, tuple)) else []


def _groups(player: Mapping[str, Any]) -> bool:
    features = player["attributes"].get("supported_features", 0)
    return isinstance(features, int) and bool(features & GROUPING)


def way_between(source: Mapping[str, Any], target: Mapping[str, Any]) -> str | None:
    """``queue``, ``join`` or None. ``source`` and ``target`` are players as
    :func:`plan_here` takes them."""
    if source["entity_id"] == target["entity_id"] or source["platform"] != target["platform"]:
        return None
    if player_kind(source["attributes"], source["name"]) == "tv" or player_kind(target["attributes"], target["name"]) == "tv":
        return None
    # It plays here already.
    if target["entity_id"] in _members(source):
        return None
    if source["platform"] == MUSIC_ASSISTANT:
        # A line in or another app on the player has no queue to move.
        app = source["attributes"].get("app_id")
        if app in (None, MUSIC_ASSISTANT):
            return "queue"
    return "join" if source["platform"] and _groups(source) and _groups(target) else None


def plan_here(players: Iterable[Mapping[str, Any]], area_id: str) -> dict[str, Any]:
    """``from`` and ``to`` for an area. ``players`` are ``{"entity_id", "name",
    "platform", "area_id", "state", "attributes"}``, only those the person may
    control."""
    every = [one for one in players if one["state"] not in AWAY]
    here = [one for one in every if one["area_id"] == area_id and player_kind(one["attributes"], one["name"]) != "tv"]
    playing = [one for one in every if one["area_id"] != area_id and one["state"] in MEDIA_PLAYING]
    ids = {one["entity_id"] for one in playing}
    # A group plays one thing: only the player that leads it is listed.
    playing = [one for one in playing if not (_members(one) and _members(one)[0] != one["entity_id"] and _members(one)[0] in ids)]

    best: tuple[int, Mapping[str, Any] | None, list[tuple[Mapping[str, Any], str]]] = (-1, None, [])
    for target in sorted(here, key=lambda one: (one["platform"] != MUSIC_ASSISTANT, one["name"].casefold(), one["entity_id"])):
        ways = [(one, way) for one in playing if (way := way_between(one, target)) is not None]
        if len(ways) > best[0]:
            best = (len(ways), target, ways)
    _count, target, ways = best

    rows: list[dict[str, Any]] = []
    for one, way in sorted(ways, key=lambda pair: (pair[0]["name"].casefold(), pair[0]["entity_id"])):
        row: dict[str, Any] = {"entity_id": one["entity_id"], "name": one["name"], "way": way}
        if title := _text(one["attributes"].get("media_title")):
            row["title"] = title
        if artist := _text(one["attributes"].get("media_artist")):
            row["artist"] = artist
        rows.append(row)
    return {
        "from": rows[:MAX_ROWS],
        "to": {"entity_id": target["entity_id"], "name": target["name"]} if target is not None else None,
    }


def arrived(
    state: str,
    attributes: Mapping[str, Any],
    way: str,
    source: str,
    title: str | None,
    was_playing: bool,
) -> bool:
    """Whether the music plays here now. A player that played something of its
    own before counts only once it plays the other's song, or is in its group."""
    if state != "playing":
        return False
    if not was_playing:
        return True
    if way == "join":
        return source in (attributes.get("group_members") or ())
    return title is not None and _text(attributes.get("media_title")) == title


# ── on a real Home Assistant ──────────────────────────────────────────


def _players(hass: Any, user: Any) -> list[dict[str, Any]]:
    from homeassistant.auth.permissions.const import POLICY_CONTROL
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    from .device_lookup import effective_area_id, full_entity_name

    devices = dr.async_get(hass)
    out: list[dict[str, Any]] = []
    for item in er.async_get(hass).entities.values():
        if not item.entity_id.startswith("media_player.") or item.disabled_by is not None:
            continue
        if item.hidden_by is not None or item.entity_category is not None:
            continue
        found = hass.states.get(item.entity_id)
        if found is None:
            continue
        if user is not None and not user.permissions.check_entity(item.entity_id, POLICY_CONTROL):
            continue
        area_id = item.area_id
        if not area_id and item.device_id:
            area_id = effective_area_id(devices, devices.async_get(item.device_id))
        name = full_entity_name(devices, item, hass.states) or _text(found.attributes.get("friendly_name"))
        out.append(
            {
                "entity_id": item.entity_id,
                "name": name or item.entity_id,
                "platform": item.platform,
                "area_id": area_id,
                "state": found.state,
                "attributes": found.attributes,
            }
        )
    return out


async def _until(
    hass: Any, entity_ids: Iterable[str], test: Callable[[], bool], seconds: float, call: asyncio.Task[bool] | None = None
) -> bool:
    """Waits until ``test`` is true, following the state changes and the end of ``call``."""
    from homeassistant.core import callback
    from homeassistant.helpers.event import async_track_state_change_event

    if test():
        return True
    wake = asyncio.Event()

    @callback
    def changed(_event: Any) -> None:
        if test():
            wake.set()

    unsub = async_track_state_change_event(hass, list(entity_ids), changed)
    if call is not None:
        call.add_done_callback(changed)
    try:
        await asyncio.wait_for(wake.wait(), seconds)
        return True
    except TimeoutError:
        return test()
    finally:
        unsub()
        if call is not None:
            call.remove_done_callback(changed)


async def async_music_here(hass: Any, area_id: Any, user_id: str | None) -> dict[str, Any]:
    """The ``music_here`` reply's fields beside ``ok``."""
    if not isinstance(area_id, str) or not area_id:
        raise HouseError("invalid", "area_id is required")
    user = await _user(hass, user_id)
    return plan_here(_players(hass, user), area_id)


async def async_music_bring(hass: Any, source_id: Any, target_id: Any, user_id: str | None, context: Any) -> dict[str, Any]:
    """Runs ``music_bring``; the reply's fields beside ``ok``."""
    if not isinstance(source_id, str) or not isinstance(target_id, str):
        raise HouseError("invalid", "from and to are required")
    user = await _user(hass, user_id)
    players = {one["entity_id"]: one for one in _players(hass, user)}
    source, target = players.get(source_id), players.get(target_id)
    if source is None or target is None:
        raise HouseError("not_permitted", "no such player for this user")
    way = way_between(source, target)
    if way is None or source["state"] not in MEDIA_PLAYING or target["state"] in AWAY:
        raise HouseError("not_found", "this cannot go on there")
    busy: set[str] = hass.data.setdefault(DATA_KEY, set())
    if busy & {source_id, target_id}:
        raise HouseError("busy", "the music is on its way already")
    busy |= {source_id, target_id}
    try:
        return {"playing": await _bring(hass, source, target, way, context)}
    finally:
        busy -= {source_id, target_id}


async def _bring(hass: Any, source: Mapping[str, Any], target: Mapping[str, Any], way: str, context: Any) -> bool:
    source_id, target_id = source["entity_id"], target["entity_id"]
    title = _text(source["attributes"].get("media_title"))
    was_playing = target["state"] in MEDIA_PLAYING

    def plays(entity_id: str) -> bool:
        found = hass.states.get(entity_id)
        return found is not None and found.state in MEDIA_PLAYING

    def is_here() -> bool:
        found = hass.states.get(target_id)
        if found is None:
            return False
        if arrived(found.state, found.attributes, way, source_id, title, was_playing):
            return True
        # A stream with no title, or a song that ended on the way: the queue went over,
        # the old player is quiet and this one plays.
        moved = way == "queue" and running.done() and not running.cancelled() and running.result()
        return moved and found.state == "playing" and not plays(source_id)

    def together() -> bool:
        """Whether the target is still in a group with the old player."""
        found = hass.states.get(target_id)
        return found is not None and source_id in (found.attributes.get("group_members") or ())

    async def call(domain: str, service: str, entity_id: str, **data: Any) -> bool:
        try:
            async with asyncio.timeout(ARRIVE_S):
                await hass.services.async_call(
                    domain, service, {"entity_id": entity_id, **data}, blocking=True, context=context
                )
        except Exception:  # what the call did is read from the players
            _LOGGER.debug("Bring It Here: %s.%s failed for %s", domain, service, entity_id, exc_info=True)
            return False
        return True

    def start(domain: str, service: str, entity_id: str, **data: Any) -> asyncio.Task[bool]:
        # Each call in a task of its own: that is how Put It Back knows every one
        # of them for this op's (put_back.py).
        return hass.async_create_task(
            call(domain, service, entity_id, **data), name=f"wrist_assistant_music_bring_{service}_{entity_id}"
        )

    both = [source_id, target_id]
    if way == "queue":
        running = start(MUSIC_ASSISTANT, "transfer_queue", target_id, source_player=source_id, auto_play=True)
    else:
        group = [one for one in _members(source) if one != source_id] + [target_id]
        running = start("media_player", "join", source_id, group_members=group)
    # The call may answer late or not at all: whether it plays here decides.
    here = await _until(hass, both, is_here, ARRIVE_S, running)
    if not running.done():
        await asyncio.wait({running}, timeout=LEAVE_S)

    parted = True
    if here and way == "join":
        parted = await start("media_player", "unjoin", source_id)
        if parted:
            await _until(hass, both, lambda: not together() and not plays(source_id), LEAVE_S)
        # Without its leader a group of some makers goes quiet.
        here = await _until(hass, both, lambda: plays(target_id), LEAVE_S)
    if here:
        # A pause of the one that leads the group would stop this room too: then both play on.
        if parted and not together() and plays(source_id):
            await start("media_player", "media_pause", source_id)
        return True

    # It did not play here: the old player goes on.
    if way == "join":
        # Out of the group again, when it got in: its own group stays as it was.
        if together():
            await start("media_player", "unjoin", target_id)
    elif not plays(source_id):
        await start(MUSIC_ASSISTANT, "transfer_queue", source_id, source_player=target_id, auto_play=True)
    if not await _until(hass, both, lambda: plays(source_id), 2.0):
        await start("media_player", "media_play", source_id)
    return False
