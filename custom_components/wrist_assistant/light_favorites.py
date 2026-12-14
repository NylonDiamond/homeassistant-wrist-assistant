"""Favorites: saved looks of a light, brought back with one tap.

The app's Favorites tab (app repo ``docs/control_tabs_plan_2026-12.md``). A
look is what a light is doing when it is saved: on or off, its brightness,
and its colour or white temperature in the light's own colour mode, and its
effect. Each light keeps its own list, so every device of every user shows the
same looks. Home Assistant keeps them on disk.

A cover keeps favorites too (capability ``cover_favorites``, app repo
"Shades" in the same plan): the look of a cover is where it stands,
``position`` (0 to 100, 100 open), and its slats, ``tilt`` (0 to 100), each
only when the cover can be set to it. The same ops take a cover's
``entity_id``, the same file keeps its list and the same delta key carries
it.

A media player keeps favorites too (capability ``media_favorites``, app repo
``docs/media_favorites_plan_2026-12.md``). Its look is ``speakers`` (the
player first, then the speakers that play with it, each ``{entity_id, name,
volume}`` with the volume 0 to 100 only for a speaker that takes a level),
its ``source`` and ``sound_mode`` (never the source of a Music Assistant
player, which is its own queue), and ``play``, what it starts:
``{media_id, media_type, name, radio}``, only on a Music Assistant player.
Home Assistant tells which song plays and never which playlist it came from,
so ``play`` is a thing a person picked: the device says what it started
(``media_started``, kept in memory for a day), or sends the item itself.

The Music Hub keeps favorites too. A hub is a tile of the apps and no entity,
so every hub of a home shares one list under the key ``music_hub.all``. The
ops take ``hub: true``: ``entity_id`` is then the speaker that leads the hub
now, which a save reads and the choices and ``media_started`` are about. A
save and the choices take ``speakers``, the speakers the hub has ticked to
play together, which stand for the leader's group (a hub ticks its speakers
before any music joins them). A
rename or a delete needs no ``entity_id``. An apply takes the leader now as
``entity_id`` and the hub's speakers as ``speakers``: the favorite's first
speaker that answers leads, but a favorite that plays nothing is led by the
leader now when it is one of its speakers and has music on, so the music goes
on; a favorite that plays something first stops the hub's other speakers that
play (a follower leaves its group).

The signed ops:

* ``light_favorite_save`` ``{entity_id, name, id?}``: the light's look now,
  as a new favorite, or into the favorite ``id`` (a new ``name`` renames it
  too).
* ``light_favorite_rename`` ``{entity_id, id, name}``.
* ``light_favorite_delete`` ``{entity_id, id}``.
* ``light_favorite_apply`` ``{entity_id, id}``: the light goes to the look, as
  the bound user. A cover goes to its ``position``, then its ``tilt``. A media
  player turns on (only one that keeps a source or a sound mode), groups its
  speakers, sets each volume, its source and its sound mode, then starts
  ``play``. A speaker of the group that fails is skipped: one that cannot
  group is never joined, and when the join of all fails each speaker is
  joined by itself.

For a media player, ``light_favorite_save`` takes ``play`` and needs no
``name`` (the look is named by what it plays, else its source, else its
speakers). ``play`` is ``"started"`` (what a device started here),
``"song"`` (the song now, then more like it), ``"auto"`` (the first of those
two there is, else nothing), ``"none"``, or ``{media_id, media_type, name}``.
Without ``play`` a new favorite plays nothing, and a save into ``id`` keeps
what that favorite plays. Two more ops:

* ``media_started`` ``{entity_id, media_id, media_type, name}``: a device
  started that on the player. ``{"ok": true}``.
* ``media_favorite_choices`` ``{entity_id}``: what a new favorite would keep
  and could play: ``speakers``, ``source``, ``sound_mode``, ``plays`` (a Music
  Assistant player), ``started`` (``{name, media_type}``) and ``song``
  (``{name, artist}``), each null when there is none.

Each answers ``{"ok": true, "favorites": [...]}``, that light's list. All the
lists ride every delta reply with a body as ``light_favorites``
(``{entity_id: [look, ...]}``), and any change wakes every parked poll.

The logic takes its Home Assistant calls from a ``hooks`` object
(:class:`HassHooks` in production), which keeps it testable without Home
Assistant.
"""

from __future__ import annotations

import logging
import math
import secrets
from collections.abc import Callable
from typing import Any, Protocol

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.light_favorites"
STORAGE_VERSION = 1

MAX_PER_LIGHT = 12
MAX_NAME = 40
# The colour attribute each colour mode is restored by.
_COLOR_KEY_BY_MODE = {
    "color_temp": "color_temp_kelvin",
    "hs": "hs_color",
    "xy": "xy_color",
    "rgb": "rgb_color",
    "rgbw": "rgbw_color",
    "rgbww": "rgbww_color",
}
_NO_EFFECT = frozenset({"", "none", "off", "solid", "no effect"})
# What keeps favorites.
_DOMAINS = ("light.", "cover.", "media_player.")
# The one list every Music Hub of the home shares.
HUB_KEY = "music_hub.all"
# CoverEntityFeature.SET_POSITION and SET_TILT_POSITION.
_COVER_SET_POSITION = 4
_COVER_SET_TILT = 128
# MediaPlayerEntityFeature.VOLUME_SET, TURN_ON, SELECT_SOURCE,
# SELECT_SOUND_MODE and GROUPING.
_MEDIA_PAUSE = 1
_MEDIA_VOLUME_SET = 4
_MEDIA_STOP = 4096
_MEDIA_TURN_ON = 128
_MEDIA_SELECT_SOURCE = 2048
_MEDIA_SELECT_SOUND_MODE = 65536
_MEDIA_GROUPING = 524288
# The states in which a player has something on.
_MEDIA_ACTIVE = ("playing", "paused", "buffering", "on")
MAX_SPEAKERS = 16
MAX_MEDIA_ID = 400
MAX_SOURCE = 120
# How long what a device started on a player is remembered, in seconds.
STARTED_FOR = 24 * 3600
# The wait after a TV or a receiver is turned on, before its source is set.
TURN_ON_WAIT = 2.0


class LightFavoriteError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class Hooks(Protocol):
    """What the favorites need from Home Assistant."""

    def state_of(self, entity_id: str) -> tuple[str, dict[str, Any]] | None:
        """The state and attributes, or None when the light is gone."""

    async def may_control(self, user_id: str | None, entity_id: str) -> bool: ...

    async def call(self, domain: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        """Call ``<domain>.<service>`` with ``data`` as the user. Raises
        :class:`LightFavoriteError` (``not_permitted``, ``failed``)."""

    def new_id(self) -> str: ...

    def now(self) -> float:
        """Seconds that only go up."""

    async def wait(self, seconds: float) -> None: ...


def _valid_entity(entity_id: Any) -> str:
    if not isinstance(entity_id, str) or not entity_id.startswith(_DOMAINS) or len(entity_id) < 7:
        raise LightFavoriteError("invalid", "entity_id must be a light, a cover or a media player")
    return entity_id


def _valid_name(name: Any) -> str:
    if not isinstance(name, str):
        raise LightFavoriteError("invalid", "name is required")
    cleaned = " ".join(name.split())
    if not cleaned:
        raise LightFavoriteError("invalid", "name is required")
    return cleaned[:MAX_NAME]


def _valid_id(fav_id: Any) -> str:
    if not isinstance(fav_id, str) or not fav_id or len(fav_id) > 40:
        raise LightFavoriteError("invalid", "id is required")
    return fav_id


def _numbers(value: Any, count: int) -> list[float] | None:
    """A list of ``count`` finite numbers, else None."""
    if not isinstance(value, (list, tuple)) or len(value) != count:
        return None
    out: list[float] = []
    for item in value:
        if isinstance(item, bool) or not isinstance(item, (int, float)) or not math.isfinite(item):
            return None
        out.append(item)
    return out


def look_from_state(state: str, attributes: dict[str, Any]) -> dict[str, Any]:
    """The look of a light now: what a favorite keeps."""
    look: dict[str, Any] = {"on": state == "on"}
    if state != "on":
        return look
    brightness = attributes.get("brightness")
    if isinstance(brightness, (int, float)) and not isinstance(brightness, bool) and math.isfinite(brightness):
        look["brightness"] = max(1, min(255, int(round(brightness))))
    mode = attributes.get("color_mode")
    if isinstance(mode, str):
        look["color_mode"] = mode
        key = _COLOR_KEY_BY_MODE.get(mode)
        if key == "color_temp_kelvin":
            kelvin = attributes.get("color_temp_kelvin")
            if isinstance(kelvin, (int, float)) and not isinstance(kelvin, bool) and math.isfinite(kelvin):
                look["color_temp_kelvin"] = int(round(kelvin))
        elif key is not None:
            size = {"hs_color": 2, "xy_color": 2, "rgb_color": 3, "rgbw_color": 4, "rgbww_color": 5}[key]
            values = _numbers(attributes.get(key), size)
            if values is not None:
                look[key] = [round(v, 4) if key in ("hs_color", "xy_color") else int(round(v)) for v in values]
    # What the look shows as: Home Assistant's own RGB for the light in any
    # colour mode, white temperature too.
    rgb = _numbers(attributes.get("rgb_color"), 3)
    if rgb is not None:
        look["swatch"] = [max(0, min(255, int(round(v)))) for v in rgb]
    effect = attributes.get("effect")
    if isinstance(effect, str) and effect.strip().lower() not in _NO_EFFECT:
        look["effect"] = effect
    return look


def service_for(look: dict[str, Any], entity_id: str) -> tuple[str, dict[str, Any]]:
    """The call that brings ``look`` back: ``(service, data)``."""
    if not look.get("on"):
        return "turn_off", {"entity_id": entity_id}
    data: dict[str, Any] = {"entity_id": entity_id}
    if isinstance(look.get("brightness"), int):
        data["brightness"] = look["brightness"]
    key = _COLOR_KEY_BY_MODE.get(look.get("color_mode") or "")
    if key is not None and key in look:
        data[key] = look[key]
    if isinstance(look.get("effect"), str):
        data["effect"] = look["effect"]
    return "turn_on", data


def _percent(value: Any) -> int | None:
    """A whole number from 0 to 100, else None."""
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return None
    return max(0, min(100, int(round(value))))


def cover_look_from_state(attributes: dict[str, Any]) -> dict[str, Any]:
    """The look of a cover now: where it stands and how its slats are, each
    only when the cover can be set to it. Empty for a cover that only opens
    and closes."""
    features = attributes.get("supported_features")
    features = features if isinstance(features, int) and not isinstance(features, bool) else 0
    look: dict[str, Any] = {}
    position = _percent(attributes.get("current_position"))
    if position is not None and features & _COVER_SET_POSITION:
        look["position"] = position
    tilt = _percent(attributes.get("current_tilt_position"))
    if tilt is not None and features & _COVER_SET_TILT:
        look["tilt"] = tilt
    return look


def cover_calls_for(look: dict[str, Any], entity_id: str) -> list[tuple[str, dict[str, Any]]]:
    """The calls that bring a cover's ``look`` back, in order: the position,
    then the slats."""
    calls: list[tuple[str, dict[str, Any]]] = []
    position = _percent(look.get("position"))
    if position is not None:
        calls.append(("set_cover_position", {"entity_id": entity_id, "position": position}))
    tilt = _percent(look.get("tilt"))
    if tilt is not None:
        calls.append(("set_cover_tilt_position", {"entity_id": entity_id, "tilt_position": tilt}))
    return calls


def _features(attributes: dict[str, Any]) -> int:
    features = attributes.get("supported_features")
    return features if isinstance(features, int) and not isinstance(features, bool) else 0


def _is_mass(attributes: dict[str, Any]) -> bool:
    """A Music Assistant player: the only kind a favorite can start music on."""
    return isinstance(attributes.get("mass_player_type"), str)


def _text(value: Any, most: int) -> str | None:
    """A trimmed text of at most ``most`` characters, else None."""
    if not isinstance(value, str):
        return None
    cleaned = " ".join(value.split())
    return cleaned[:most] if cleaned else None


def _volume(attributes: dict[str, Any]) -> int | None:
    """The volume as 0 to 100, for a player that can be set to a level."""
    level = attributes.get("volume_level")
    if isinstance(level, bool) or not isinstance(level, (int, float)) or not math.isfinite(level):
        return None
    if not _features(attributes) & _MEDIA_VOLUME_SET:
        return None
    return max(0, min(100, int(round(level * 100))))


def _group_members(attributes: dict[str, Any]) -> list[str]:
    members = attributes.get("group_members")
    if not isinstance(members, (list, tuple)):
        return []
    return [m for m in members if isinstance(m, str) and m.startswith("media_player.")]


def media_look_from_state(
    entity_id: str,
    attributes: dict[str, Any],
    state_of: Callable[[str], tuple[str, dict[str, Any]] | None],
    together: Any = None,
) -> dict[str, Any]:
    """The look of a media player now, without what plays: the speakers that
    play with it and each one's volume, and its source and sound mode. The
    player itself is the first speaker. A Music Assistant player keeps no
    source: its source is its own queue. ``together`` is the Music Hub's own
    list of the speakers that play together, which stands for the player's
    group: a hub ticks its speakers before any music joins them."""
    ids = [entity_id]
    if isinstance(together, (list, tuple)):
        for member in together:
            if (
                isinstance(member, str) and member.startswith("media_player.") and member not in ids
                and len(ids) < MAX_SPEAKERS and state_of(member) is not None
            ):
                ids.append(member)
    elif _features(attributes) & _MEDIA_GROUPING:
        for member in _group_members(attributes):
            if member not in ids and len(ids) < MAX_SPEAKERS:
                ids.append(member)
    speakers: list[dict[str, Any]] = []
    for speaker_id in ids:
        if speaker_id == entity_id:
            attrs = attributes
        else:
            other = state_of(speaker_id)
            attrs = other[1] if other is not None else {}
        speaker: dict[str, Any] = {
            "entity_id": speaker_id,
            "name": _text(attrs.get("friendly_name"), 60) or speaker_id,
        }
        volume = _volume(attrs)
        if volume is not None:
            speaker["volume"] = volume
        speakers.append(speaker)
    look: dict[str, Any] = {"speakers": speakers}
    features = _features(attributes)
    if features & _MEDIA_SELECT_SOURCE and not _is_mass(attributes):
        source = _text(attributes.get("source"), MAX_SOURCE)
        if source is not None:
            look["source"] = source
    if features & _MEDIA_SELECT_SOUND_MODE:
        sound_mode = _text(attributes.get("sound_mode"), MAX_SOURCE)
        if sound_mode is not None:
            look["sound_mode"] = sound_mode
    return look


def _speaker_ids(look: dict[str, Any]) -> list[str]:
    return [
        s["entity_id"] for s in look.get("speakers") or []
        if isinstance(s, dict) and isinstance(s.get("entity_id"), str) and s["entity_id"].startswith("media_player.")
    ]


def media_look_keeps_something(look: dict[str, Any]) -> bool:
    speakers = look.get("speakers") or []
    return bool(
        look.get("play") or look.get("source") or look.get("sound_mode")
        or len(speakers) > 1 or any("volume" in s for s in speakers)
    )


def media_play(raw: Any) -> dict[str, Any]:
    """What a favorite plays, as the device or the memory gave it:
    ``{media_id, media_type, name, radio}``."""
    if not isinstance(raw, dict):
        raise LightFavoriteError("invalid", "play must name what to play")
    media_id = raw.get("media_id")
    media_type = raw.get("media_type")
    if not isinstance(media_id, str) or not media_id.strip() or len(media_id) > MAX_MEDIA_ID:
        raise LightFavoriteError("invalid", "play.media_id is required")
    if not isinstance(media_type, str) or not media_type.strip() or len(media_type) > 24:
        raise LightFavoriteError("invalid", "play.media_type is required")
    play: dict[str, Any] = {
        "media_id": media_id.strip(),
        "media_type": media_type.strip().lower(),
        "name": _text(raw.get("name"), MAX_NAME) or media_id.strip()[:MAX_NAME],
    }
    if raw.get("radio") is True:
        play["radio"] = True
    return play


def media_song(state: str, attributes: dict[str, Any]) -> dict[str, Any] | None:
    """The song a Music Assistant player plays now, as a thing to play: the
    song, then more like it. None while nothing plays."""
    if state not in _MEDIA_ACTIVE or not _is_mass(attributes):
        return None
    media_id = attributes.get("media_content_id")
    if not isinstance(media_id, str) or not media_id.strip() or len(media_id) > MAX_MEDIA_ID:
        return None
    return {
        "media_id": media_id.strip(),
        "media_type": "track",
        "name": _text(attributes.get("media_title"), MAX_NAME) or "This song",
        "radio": True,
    }


def media_name(look: dict[str, Any]) -> str:
    """A name for a media player's look, by what it plays, else its source,
    else its speakers."""
    play = look.get("play")
    if isinstance(play, dict) and isinstance(play.get("name"), str):
        return play["name"]
    if isinstance(look.get("source"), str):
        return look["source"]
    speakers = look.get("speakers") or []
    if len(speakers) == 2:
        return " + ".join(str(s.get("name")) for s in speakers)
    if len(speakers) > 2:
        return f"{len(speakers)} speakers"
    if speakers and isinstance(speakers[0].get("volume"), int):
        return f"{speakers[0]['volume']}%"
    return look.get("sound_mode") or "Favorite"


class LightFavorites:
    """Every light's and cover's saved looks, on disk."""

    def __init__(self, hass: HomeAssistant, hooks: Hooks) -> None:
        self._hooks = hooks
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._lists: dict[str, list[dict[str, Any]]] = {}
        self._listeners: list[Callable[[], None]] = []
        # What a device started on each media player: (when, play).
        self._started: dict[str, tuple[float, dict[str, Any]]] = {}
        self.rev = 0

    # ── loading and listeners ─────────────────────────────────────────

    async def async_load(self) -> None:
        try:
            data = await self._store.async_load()
        except Exception:  # noqa: BLE001 (an unreadable file starts empty)
            _LOGGER.warning("Could not read the light favorites; starting with none")
            data = None
        lights = data.get("lights") if isinstance(data, dict) else None
        if not isinstance(lights, dict):
            return
        for entity_id, raw in lights.items():
            try:
                if entity_id != HUB_KEY:
                    _valid_entity(entity_id)
            except LightFavoriteError:
                continue
            if not isinstance(raw, list):
                continue
            looks = [
                dict(item) for item in raw
                if isinstance(item, dict) and isinstance(item.get("id"), str) and isinstance(item.get("name"), str)
            ][:MAX_PER_LIGHT]
            if looks:
                self._lists[entity_id] = looks

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(listener)

        def remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return remove

    # ── reading ───────────────────────────────────────────────────────

    def snapshot(self) -> dict[str, list[dict[str, Any]]]:
        """Every light's looks, as the delta reply carries them."""
        return {entity_id: [dict(look) for look in looks] for entity_id, looks in sorted(self._lists.items())}

    def looks(self, entity_id: str) -> list[dict[str, Any]]:
        return [dict(look) for look in self._lists.get(entity_id, [])]

    # ── the ops ───────────────────────────────────────────────────────

    async def _checked(self, entity_id: Any, user_id: str | None) -> str:
        entity_id = _valid_entity(entity_id)
        if not await self._hooks.may_control(user_id, entity_id):
            raise LightFavoriteError("not_permitted", "this user may not control that light")
        return entity_id

    def _find(self, entity_id: str, fav_id: Any) -> dict[str, Any]:
        fav_id = _valid_id(fav_id)
        for look in self._lists.get(entity_id, []):
            if look.get("id") == fav_id:
                return look
        raise LightFavoriteError("not_found", "no such favorite")

    async def async_save(
        self, entity_id: Any, name: Any, user_id: str | None, fav_id: Any = None,
        play: Any = None, keeps_play: bool = False, hub: bool = False, speakers: Any = None,
    ) -> list[dict[str, Any]]:
        """The light's look now, as a new favorite or into ``fav_id``. A media
        player's look plays ``play``; with ``keeps_play`` a save into
        ``fav_id`` keeps what that favorite plays. With ``hub`` the player
        leads the Music Hub, and the look goes into the hubs' list."""
        entity_id = await self._checked(entity_id, user_id)
        key = entity_id
        if hub:
            key = HUB_KEY
            self._checked_media(entity_id)
        now = self._hooks.state_of(entity_id)
        if now is None or now[0] in ("unavailable", "unknown"):
            raise LightFavoriteError("unavailable", "the light has no state now")
        if entity_id.startswith("cover."):
            look = cover_look_from_state(now[1])
            if not look:
                raise LightFavoriteError("invalid", "the cover has no position to keep")
        elif entity_id.startswith("media_player."):
            look = media_look_from_state(
                entity_id, now[1], self._hooks.state_of, together=speakers if hub else None
            )
            if fav_id is not None and keeps_play:
                chosen = self._find(key, fav_id).get("play")
            else:
                chosen = self._play_for(entity_id, now[0], now[1], play)
            if isinstance(chosen, dict):
                look["play"] = dict(chosen)
            if not media_look_keeps_something(look):
                raise LightFavoriteError("invalid", "the player has nothing to keep")
            if name is None and fav_id is None:
                name = media_name(look)
        else:
            look = look_from_state(now[0], now[1])
        if fav_id is not None:
            old = self._find(key, fav_id)
            look["id"] = old["id"]
            look["name"] = _valid_name(name) if name is not None else old["name"]
            looks = self._lists[key]
            looks[looks.index(old)] = look
        else:
            look["name"] = _valid_name(name)
            looks = self._lists.get(key, [])
            if len(looks) >= MAX_PER_LIGHT:
                raise LightFavoriteError("full", f"a light keeps at most {MAX_PER_LIGHT} favorites")
            look["id"] = self._hooks.new_id()
            self._lists.setdefault(key, []).append(look)
        await self._changed()
        return self.looks(key)

    async def _list_key(self, entity_id: Any, fav_id: Any, user_id: str | None, hub: bool) -> str:
        """The list an op is about, after the rights check: the entity's, or
        with ``hub`` the hubs', checked against the favorite's first speaker."""
        if not hub:
            return await self._checked(entity_id, user_id)
        ids = _speaker_ids(self._find(HUB_KEY, fav_id))
        if ids and not await self._hooks.may_control(user_id, ids[0]):
            raise LightFavoriteError("not_permitted", "this user may not control that player")
        return HUB_KEY

    async def async_rename(
        self, entity_id: Any, fav_id: Any, name: Any, user_id: str | None, hub: bool = False
    ) -> list[dict[str, Any]]:
        entity_id = await self._list_key(entity_id, fav_id, user_id, hub)
        look = self._find(entity_id, fav_id)
        look["name"] = _valid_name(name)
        await self._changed()
        return self.looks(entity_id)

    async def async_delete(
        self, entity_id: Any, fav_id: Any, user_id: str | None, hub: bool = False
    ) -> list[dict[str, Any]]:
        entity_id = await self._list_key(entity_id, fav_id, user_id, hub)
        look = self._find(entity_id, fav_id)
        looks = self._lists[entity_id]
        looks.remove(look)
        if not looks:
            del self._lists[entity_id]
        await self._changed()
        return self.looks(entity_id)

    async def async_apply(
        self, entity_id: Any, fav_id: Any, user_id: str | None, hub: bool = False, speakers: Any = None
    ) -> list[dict[str, Any]]:
        if hub:
            return await self._apply_hub(entity_id, fav_id, speakers, user_id)
        entity_id = await self._checked(entity_id, user_id)
        look = self._find(entity_id, fav_id)
        if entity_id.startswith("cover."):
            for service, data in cover_calls_for(look, entity_id):
                await self._hooks.call("cover", service, data, user_id)
        elif entity_id.startswith("media_player."):
            await self._apply_media(entity_id, look, user_id)
        else:
            service, data = service_for(look, entity_id)
            await self._hooks.call("light", service, data, user_id)
        return self.looks(entity_id)

    # ── a media player's favorites ────────────────────────────────────

    def _checked_media(self, entity_id: str) -> str:
        if not entity_id.startswith("media_player."):
            raise LightFavoriteError("invalid", "entity_id must be a media player")
        return entity_id

    def note_started(self, entity_id: str, play: dict[str, Any]) -> None:
        """A device started ``play`` on the player. Kept in memory only."""
        kept = {k: v for k, v in play.items() if k != "radio"}
        self._started[entity_id] = (self._hooks.now(), kept)

    def started(self, entity_id: str, state: str, attributes: dict[str, Any]) -> dict[str, Any] | None:
        """What a device started on the player, or on the speaker it follows,
        while it still plays and for a day at most."""
        if state not in _MEDIA_ACTIVE:
            return None
        members = _group_members(attributes)
        for key in dict.fromkeys([entity_id, *members[:1]]):
            entry = self._started.get(key)
            if entry is None:
                continue
            if self._hooks.now() - entry[0] > STARTED_FOR:
                del self._started[key]
                continue
            return dict(entry[1])
        return None

    def _play_for(self, entity_id: str, state: str, attributes: dict[str, Any], play: Any) -> dict[str, Any] | None:
        """What a new favorite plays: ``play`` is what to play, or one of
        "started", "song", "auto" and "none"."""
        if play is None or play == "none" or not _is_mass(attributes):
            return None
        if isinstance(play, dict):
            return media_play(play)
        started = self.started(entity_id, state, attributes)
        song = media_song(state, attributes)
        if play == "started":
            if started is None:
                raise LightFavoriteError("nothing_started", "nothing was started from the app")
            return started
        if play == "song":
            if song is None:
                raise LightFavoriteError("nothing_playing", "no song plays now")
            return song
        if play == "auto":
            return started or song
        raise LightFavoriteError("invalid", "play is not one of the choices")

    async def async_note_started(
        self, entity_id: Any, media_id: Any, media_type: Any, name: Any, user_id: str | None
    ) -> None:
        entity_id = self._checked_media(await self._checked(entity_id, user_id))
        self.note_started(entity_id, media_play({"media_id": media_id, "media_type": media_type, "name": name}))

    async def async_choices(self, entity_id: Any, user_id: str | None, speakers: Any = None) -> dict[str, Any]:
        """What a new favorite of the player would keep, and what it could
        play. ``speakers`` is a Music Hub's list of the speakers that play
        together."""
        entity_id = self._checked_media(await self._checked(entity_id, user_id))
        now = self._hooks.state_of(entity_id)
        if now is None or now[0] in ("unavailable", "unknown"):
            raise LightFavoriteError("unavailable", "the player has no state now")
        look = media_look_from_state(entity_id, now[1], self._hooks.state_of, together=speakers)
        started = self.started(entity_id, now[0], now[1]) if _is_mass(now[1]) else None
        song = media_song(now[0], now[1])
        return {
            "speakers": look["speakers"],
            "source": look.get("source"),
            "sound_mode": look.get("sound_mode"),
            "plays": _is_mass(now[1]),
            "started": None if started is None else {"name": started["name"], "media_type": started["media_type"]},
            "song": None if song is None else {
                "name": song["name"], "artist": _text(now[1].get("media_artist"), MAX_NAME),
            },
        }

    async def _soft_call(self, domain: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        """A call for one speaker of several: a failure of it is logged, and
        the rest goes on. A refusal for rights still ends the favorite."""
        try:
            await self._hooks.call(domain, service, data, user_id)
        except LightFavoriteError as err:
            if err.code == "not_permitted":
                raise
            _LOGGER.warning("Favorite: %s.%s for %s failed: %s", domain, service, data.get("entity_id"), err.message)

    async def _apply_hub(
        self, leader_now: Any, fav_id: Any, hub_speakers: Any, user_id: str | None
    ) -> list[dict[str, Any]]:
        """Bring a hub's favorite back. The favorite's first speaker that
        answers leads; a favorite that plays nothing is led by the leader now
        when it is one of its speakers and has music on."""
        look = self._find(HUB_KEY, fav_id)
        ids = _speaker_ids(look)
        plays = isinstance(look.get("play"), dict)
        answering = [i for i in ids if self._reachable(i) is not None]
        lead = answering[0] if answering else None
        if len(ids) > 1:
            # Of several speakers, one that can lead a group leads.
            lead = next(
                (i for i in answering if _features(self._reachable(i)[1]) & _MEDIA_GROUPING), lead
            )
        if not plays and isinstance(leader_now, str) and leader_now in ids:
            now = self._reachable(leader_now)
            if now is not None and now[0] in ("playing", "paused", "buffering"):
                lead = leader_now
        if lead is None:
            raise LightFavoriteError("unavailable", "none of the favorite's speakers answers now")
        if not await self._hooks.may_control(user_id, lead):
            raise LightFavoriteError("not_permitted", "this user may not control that player")
        if plays and isinstance(hub_speakers, (list, tuple)):
            # The lead's own followers leave in `_apply_media`. A speaker the
            # lead follows now is not one of those: it is stopped here.
            lead_group = _group_members(self._reachable(lead)[1])
            if lead_group and lead_group[0] != lead:
                lead_group = []
            for other in dict.fromkeys(hub_speakers):
                if not isinstance(other, str) or not other.startswith("media_player."):
                    continue
                if other in ids or other in lead_group:
                    continue
                now = self._reachable(other)
                if now is None or now[0] not in ("playing", "buffering"):
                    continue
                members = _group_members(now[1])
                features = _features(now[1])
                if members and members[0] != other:
                    await self._soft_call("media_player", "unjoin", {"entity_id": other}, user_id)
                elif features & _MEDIA_STOP:
                    await self._soft_call("media_player", "media_stop", {"entity_id": other}, user_id)
                elif features & _MEDIA_PAUSE:
                    await self._soft_call("media_player", "media_pause", {"entity_id": other}, user_id)
        speakers = [s for s in look.get("speakers") or [] if isinstance(s, dict)]
        speakers.sort(key=lambda s: s.get("entity_id") != lead)
        await self._apply_media(lead, {**look, "speakers": speakers}, user_id)
        return self.looks(HUB_KEY)

    def _reachable(self, entity_id: str) -> tuple[str, dict[str, Any]] | None:
        now = self._hooks.state_of(entity_id)
        return None if now is None or now[0] in ("unavailable", "unknown") else now

    async def _apply_media(self, entity_id: str, look: dict[str, Any], user_id: str | None) -> None:
        """Bring a media player's look back, in order: on (a TV or a
        receiver), the speakers that play together, each volume, the source,
        the sound mode, then what plays."""
        now = self._reachable(entity_id)
        if now is None:
            raise LightFavoriteError("unavailable", "the player has no state now")
        state, attributes = now
        features = _features(attributes)
        source = look.get("source") if isinstance(look.get("source"), str) else None
        sound_mode = look.get("sound_mode") if isinstance(look.get("sound_mode"), str) else None
        if state in ("off", "standby") and features & _MEDIA_TURN_ON and (source or sound_mode):
            await self._hooks.call("media_player", "turn_on", {"entity_id": entity_id}, user_id)
            await self._hooks.wait(TURN_ON_WAIT)
        speakers = [
            s for s in (look.get("speakers") or [])
            if isinstance(s, dict) and isinstance(s.get("entity_id"), str)
        ]
        want = [s["entity_id"] for s in speakers if s["entity_id"] != entity_id]
        if features & _MEDIA_GROUPING:
            members = _group_members(attributes)
            if members and members[0] != entity_id and entity_id in members:
                # It follows another speaker: it leaves that group first.
                await self._soft_call("media_player", "unjoin", {"entity_id": entity_id}, user_id)
                members = []
            for member in members:
                if member != entity_id and member not in want:
                    await self._soft_call("media_player", "unjoin", {"entity_id": member}, user_id)
            # A speaker that cannot group, or whose join fails, is left out:
            # the rest of the favorite still comes back.
            add = []
            for speaker_id in want:
                other = None if speaker_id in members else self._reachable(speaker_id)
                if other is None:
                    continue
                if _features(other[1]) & _MEDIA_GROUPING:
                    add.append(speaker_id)
                else:
                    _LOGGER.warning("Favorite: %s cannot play in a group, left out", speaker_id)
            if add:
                try:
                    await self._hooks.call(
                        "media_player", "join", {"entity_id": entity_id, "group_members": add}, user_id
                    )
                except LightFavoriteError as err:
                    if err.code == "not_permitted":
                        raise
                    _LOGGER.warning("Favorite: join to %s failed: %s", entity_id, err.message)
                    # One speaker may have refused for all: each one by itself.
                    if len(add) > 1:
                        for speaker_id in add:
                            await self._soft_call(
                                "media_player", "join",
                                {"entity_id": entity_id, "group_members": [speaker_id]}, user_id,
                            )
        for speaker in speakers:
            volume = _percent(speaker.get("volume"))
            if volume is None:
                continue
            speaker_id = speaker["entity_id"]
            other = now if speaker_id == entity_id else self._reachable(speaker_id)
            if other is None or not _features(other[1]) & _MEDIA_VOLUME_SET:
                continue
            data = {"entity_id": speaker_id, "volume_level": round(volume / 100, 2)}
            if speaker_id == entity_id:
                await self._hooks.call("media_player", "volume_set", data, user_id)
            else:
                await self._soft_call("media_player", "volume_set", data, user_id)
        if source is not None and features & _MEDIA_SELECT_SOURCE:
            await self._hooks.call("media_player", "select_source", {"entity_id": entity_id, "source": source}, user_id)
        if sound_mode is not None and features & _MEDIA_SELECT_SOUND_MODE:
            await self._hooks.call(
                "media_player", "select_sound_mode", {"entity_id": entity_id, "sound_mode": sound_mode}, user_id
            )
        play = look.get("play")
        if isinstance(play, dict) and isinstance(play.get("media_id"), str) and _is_mass(attributes):
            data = {
                "entity_id": entity_id,
                "media_id": play["media_id"],
                "media_type": play.get("media_type") or "track",
            }
            if play.get("radio") is True:
                data["radio_mode"] = True
            await self._hooks.call("music_assistant", "play_media", data, user_id)
            if play.get("radio") is not True:
                self.note_started(entity_id, play)

    async def _changed(self) -> None:
        self.rev += 1
        await self._store.async_save({"lights": self.snapshot()})
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:  # noqa: BLE001 (one listener never stops the rest)
                _LOGGER.exception("A light favorites listener failed")


class HassHooks:
    """:class:`Hooks` on a real Home Assistant."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    def state_of(self, entity_id: str) -> tuple[str, dict[str, Any]] | None:
        state = self._hass.states.get(entity_id)
        return None if state is None else (state.state, dict(state.attributes))

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        if user_id is None:
            return True
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            return False
        return bool(user.permissions.check_entity(entity_id, POLICY_CONTROL))

    async def call(self, domain: str, service: str, data: dict[str, Any], user_id: str | None) -> None:
        from homeassistant.core import Context
        from homeassistant.exceptions import HomeAssistantError, Unauthorized

        try:
            await self._hass.services.async_call(
                domain, service, data, blocking=True, context=Context(user_id=user_id)
            )
        except Unauthorized as err:
            raise LightFavoriteError("not_permitted", f"this user may not control that {domain}") from err
        except HomeAssistantError as err:
            raise LightFavoriteError("failed", str(err) or type(err).__name__) from err

    def new_id(self) -> str:
        return "f" + secrets.token_hex(5)

    def now(self) -> float:
        import time

        return time.monotonic()

    async def wait(self, seconds: float) -> None:
        import asyncio

        await asyncio.sleep(seconds)
