"""Saying words in rooms: ``announce`` ``{rooms, text, volume?, voice?}`` (app
repo ``docs/new_subjects_plan_2026-12.md``).

``rooms`` are the speakers and the voice assistants of the rooms. A room whose
device is an Assist satellite that can announce says it by
``assist_satellite.announce``, which lowers its own music; any other speaker by
``tts.speak``. The answer is ``{"said": [room], "failed": [room]}``: ``said`` that
the words went out, not that somebody heard them.

``volume`` (percent) is how loud the words are, for speakers that can be set; a
satellite says them as loud as it is. The rules are those of the Dinner bell
(``LiveDinnerBell.swift``): a speaker that is as loud already is left alone, and
each gets its volume back after the time the words take, unless somebody set
another meanwhile. Here they hold also when the next words come before that, and
when the integration unloads or Home Assistant stops.

``voice`` is a ``tts`` entity. With none it is the one of the home's own
assistant, else the first there is.

The words are private: they are in no log line.
"""

from __future__ import annotations

import asyncio
import logging
import re
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

MAX_ROOMS = 30
MAX_TEXT = 250
# How often one person may do it in a minute: it is heard in the whole home.
MAX_SENDS = 10
SENDS_WITHIN_S = 60
# A speaker takes a moment to begin; one that takes longer still goes on.
SAY_WAIT_S = 10
_ANNOUNCE = 1  # AssistSatelliteEntityFeature
_VOLUME_SET = 4  # MediaPlayerEntityFeature
_ROOM = re.compile(r"(media_player|assist_satellite)\.[a-z0-9_]+")
_VOICE = re.compile(r"tts\.[a-z0-9_]+")
_DATA_KEY = f"{DOMAIN}.announce"


class AnnounceError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class _Louder:
    """A speaker that is louder for its words: what it was, what it is now, and
    the wait before it goes back."""

    before: float
    own: float
    context: Any
    cancel: Callable[[], None] | None = None


def length(text: str) -> float:
    """Seconds the words take, with the wait before a speaker begins."""
    return 5 + len(text) / 11


def is_own(now: float | None, own: float, before: float) -> bool:
    """A speaker is as loud as the words made it, or says it late. Another
    volume is a person's, and stays."""
    return now is None or abs(now - own) <= 0.03 or abs(now - before) <= 0.005


def valid_rooms(raw: Any) -> list[str]:
    if (
        not isinstance(raw, list) or not 1 <= len(raw) <= MAX_ROOMS
        or not all(isinstance(one, str) and _ROOM.fullmatch(one) for one in raw)
    ):
        raise AnnounceError("invalid", f"rooms must be 1 to {MAX_ROOMS} media players or assist satellites")
    return list(dict.fromkeys(raw))


def valid_text(raw: Any) -> str:
    text = " ".join(raw.split()) if isinstance(raw, str) else ""
    if not 1 <= len(text) <= MAX_TEXT:
        raise AnnounceError("invalid", f"text must be 1 to {MAX_TEXT} letters")
    return text


def valid_volume(raw: Any) -> float | None:
    if raw is None:
        return None
    if isinstance(raw, bool) or not isinstance(raw, int | float) or not 1 <= raw <= 100:
        raise AnnounceError("invalid", "volume must be 1 to 100")
    return round(raw / 100, 2)


class Announcer:
    """The speakers that are louder just now, and who said how much."""

    def __init__(self, hass: HomeAssistant, now: Callable[[], float] = time.time) -> None:
        self._hass = hass
        self._now = now
        self._louder: dict[str, _Louder] = {}
        self._sends: dict[str | None, list[float]] = {}

    # ── who may, and how each room says it ────────────────────────────

    async def _user(self, user_id: str | None) -> Any:
        if user_id is None:
            # A device paired before users were bound.
            return None
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise AnnounceError("not_permitted", "this user may not do that")
        return user

    def _count(self, user_id: str | None) -> None:
        now = self._now()
        sends = [at for at in self._sends.get(user_id, ()) if 0 <= now - at < SENDS_WITHIN_S]
        if len(sends) >= MAX_SENDS:
            raise AnnounceError("too_many", "that was a lot at once, wait a minute")
        self._sends[user_id] = [*sends, now]

    def _attributes(self, entity_id: str) -> dict[str, Any] | None:
        """None for one that is not there now."""
        state = self._hass.states.get(entity_id)
        return None if state is None or state.state == "unavailable" else dict(state.attributes)

    def _features(self, entity_id: str) -> int:
        held = (self._attributes(entity_id) or {}).get("supported_features")
        return int(held) if isinstance(held, int) and not isinstance(held, bool) else 0

    def _beside(self, entity_id: str, domain: str) -> list[str]:
        """The things of another kind of the same device."""
        from homeassistant.helpers import entity_registry as er

        registry = er.async_get(self._hass)
        entry = registry.async_get(entity_id)
        if entry is None or not entry.device_id:
            return []
        return sorted(
            one.entity_id for one in er.async_entries_for_device(registry, entry.device_id) if one.entity_id.startswith(f"{domain}.")
        )

    def _sayer(self, room: str, may: Callable[[str], bool]) -> str | None:
        """What says it in a room: its device's satellite, else its speaker."""
        is_satellite = room.startswith("assist_satellite.")
        satellites = [room] if is_satellite else self._beside(room, "assist_satellite")
        for one in satellites:
            if may(one) and self._features(one) & _ANNOUNCE:
                return one
        for one in self._beside(room, "media_player") if is_satellite else [room]:
            if may(one) and self._attributes(one) is not None:
                return one
        return None

    def _sayers(self, rooms: list[str], may: Callable[[str], bool]) -> dict[str, str | None]:
        """Each room's. Music Assistant has a speaker a second time, which would
        say it a second time: that one goes with the first."""
        found = {room: self._sayer(room, may) for room in rooms}
        names: dict[Any, str] = {}
        for sayer in found.values():
            held = self._attributes(sayer) if sayer is not None else None
            if sayer is not None and held is not None and "mass_player_type" not in held:
                names.setdefault(held.get("friendly_name"), sayer)
        for room, sayer in found.items():
            held = self._attributes(sayer) if sayer is not None else None
            if held is not None and "mass_player_type" in held and held.get("friendly_name"):
                found[room] = names.get(held["friendly_name"], sayer)
        return found

    def _voice(self, asked: Any) -> dict[str, Any] | None:
        """What ``tts.speak`` is called with, None in a home with no voice."""
        if asked is not None:
            if not isinstance(asked, str) or not _VOICE.fullmatch(asked):
                raise AnnounceError("invalid", "voice must be a tts entity")
            return {"entity_id": asked} if self._attributes(asked) is not None else None
        try:
            from homeassistant.components.assist_pipeline import async_get_pipeline

            own = async_get_pipeline(self._hass)
            if isinstance(own.tts_engine, str) and _VOICE.fullmatch(own.tts_engine) and self._attributes(own.tts_engine) is not None:
                data: dict[str, Any] = {"entity_id": own.tts_engine}
                if own.tts_language:
                    data["language"] = own.tts_language
                if own.tts_voice:
                    data["options"] = {"voice": own.tts_voice}
                return data
        except Exception:  # noqa: BLE001 (a home without an assistant)
            _LOGGER.debug("The home's assistant names no voice")
        voices = sorted(
            state.entity_id for state in self._hass.states.async_all("tts") if state.state != "unavailable"
        )
        return {"entity_id": voices[0]} if voices else None

    # ── saying it ─────────────────────────────────────────────────────

    async def async_announce(
        self, rooms: Any, text: Any, user_id: str | None, context: Any, *, volume: Any = None, voice: Any = None
    ) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        asked, words, level = valid_rooms(rooms), valid_text(text), valid_volume(volume)
        user = await self._user(user_id)

        def may(entity_id: str) -> bool:
            return user is None or bool(user.permissions.check_entity(entity_id, POLICY_CONTROL))

        if not all(map(may, asked)):
            raise AnnounceError("not_permitted", "this user may not control every one of these rooms")
        sayers = self._sayers(asked, may)
        told = {one for one in sayers.values() if one is not None}
        speaker = self._voice(voice)
        if speaker is None:
            if told and not any(one.startswith("assist_satellite.") for one in told):
                raise AnnounceError("no_voice", "Home Assistant has no voice to say it with")
            told = {one for one in told if one.startswith("assist_satellite.")}
        self._count(user_id)

        def say(one: str) -> Awaitable[bool]:
            if one.startswith("assist_satellite."):
                return self._call("assist_satellite", "announce", {"entity_id": one, "message": words}, context)
            assert speaker is not None
            return self._speak(one, words, speaker, level, context)

        tasks = {one: self._hass.async_create_task(say(one)) for one in sorted(told)}
        if tasks:
            await asyncio.wait(tasks.values(), timeout=SAY_WAIT_S)
        # One that is not done yet is still at it.
        said = {one for one, task in tasks.items() if not task.done() or task.result()}
        return {
            "said": [room for room in asked if sayers[room] in said], "failed": [room for room in asked if sayers[room] not in said],
        }

    async def _call(self, domain: str, service: str, data: dict[str, Any], context: Any) -> bool:
        try:
            await self._hass.services.async_call(domain, service, data, blocking=True, context=context)
        except Exception as err:  # noqa: BLE001 (one room never stops the others)
            # Not what it says: that may hold the words.
            _LOGGER.info("%s.%s failed for %s: %s", domain, service, data.get("entity_id"), type(err).__name__)
            return False
        return True

    async def _speak(self, player: str, words: str, speaker: dict[str, Any], level: float | None, context: Any) -> bool:
        # Its volume stays up while these words are on their way too.
        self._hold(player)
        if level is not None:
            await self._raise(player, level, context)
        is_said = await self._call("tts", "speak", {**speaker, "media_player_entity_id": [player], "message": words}, context)
        self._plan_back(player, length(words) if is_said else 0)
        return is_said

    # ── how loud ──────────────────────────────────────────────────────

    def _level(self, player: str) -> float | None:
        held = (self._attributes(player) or {}).get("volume_level")
        return float(held) if isinstance(held, int | float) and not isinstance(held, bool) else None

    async def _raise(self, player: str, level: float, context: Any) -> None:
        now, held = self._level(player), self._louder.get(player)
        if now is None or not self._features(player) & _VOLUME_SET:
            return
        # What it was before the first of several words, unless somebody set
        # it since.
        before = held.before if held is not None and is_own(now, held.own, held.before) else now
        if abs(now - level) < 0.01 and held is None:
            return
        # Known before the call: a stop in the middle gives it back too.
        self._louder[player] = _Louder(before, level, context)
        if await self._call("media_player", "volume_set", {"entity_id": player, "volume_level": level}, context):
            return
        if held is not None:
            self._louder[player] = held
        else:
            self._louder.pop(player, None)

    def _hold(self, player: str) -> None:
        held = self._louder.get(player)
        if held is not None and held.cancel is not None:
            held.cancel()
            held.cancel = None

    def _plan_back(self, player: str, wait: float) -> None:
        from homeassistant.helpers.event import async_call_later

        held = self._louder.get(player)
        if held is None:
            return
        self._hold(player)

        async def back(_now: Any) -> None:
            await self._back(player, held)

        held.cancel = async_call_later(self._hass, wait, back)

    async def _back(self, player: str, held: _Louder) -> None:
        if self._louder.get(player) is not held:
            return
        del self._louder[player]
        if held.cancel is not None:
            held.cancel()
        if is_own(self._level(player), held.own, held.before):
            await self._call("media_player", "volume_set", {"entity_id": player, "volume_level": held.before}, held.context)

    async def async_shutdown(self, _event: Any = None) -> None:
        """Give every volume back now: on unload, and when Home Assistant
        stops."""
        await asyncio.gather(*(self._back(player, held) for player, held in list(self._louder.items())))


@callback
def announcer(hass: HomeAssistant) -> Announcer:
    """The home's one, made on the first ask."""
    held = hass.data.get(_DATA_KEY)
    if held is None:
        held = hass.data[_DATA_KEY] = Announcer(hass)
        hass.bus.async_listen_once("homeassistant_stop", held.async_shutdown)
    return held
