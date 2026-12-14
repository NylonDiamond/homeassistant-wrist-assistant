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

The signed ops:

* ``light_favorite_save`` ``{entity_id, name, id?}``: the light's look now,
  as a new favorite, or into the favorite ``id`` (a new ``name`` renames it
  too).
* ``light_favorite_rename`` ``{entity_id, id, name}``.
* ``light_favorite_delete`` ``{entity_id, id}``.
* ``light_favorite_apply`` ``{entity_id, id}``: the light goes to the look, as
  the bound user. A cover goes to its ``position``, then its ``tilt``.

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
_DOMAINS = ("light.", "cover.")
# CoverEntityFeature.SET_POSITION and SET_TILT_POSITION.
_COVER_SET_POSITION = 4
_COVER_SET_TILT = 128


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


def _valid_entity(entity_id: Any) -> str:
    if not isinstance(entity_id, str) or not entity_id.startswith(_DOMAINS) or len(entity_id) < 7:
        raise LightFavoriteError("invalid", "entity_id must be a light or a cover")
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


class LightFavorites:
    """Every light's and cover's saved looks, on disk."""

    def __init__(self, hass: HomeAssistant, hooks: Hooks) -> None:
        self._hooks = hooks
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._lists: dict[str, list[dict[str, Any]]] = {}
        self._listeners: list[Callable[[], None]] = []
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
        self, entity_id: Any, name: Any, user_id: str | None, fav_id: Any = None
    ) -> list[dict[str, Any]]:
        """The light's look now, as a new favorite or into ``fav_id``."""
        entity_id = await self._checked(entity_id, user_id)
        now = self._hooks.state_of(entity_id)
        if now is None or now[0] in ("unavailable", "unknown"):
            raise LightFavoriteError("unavailable", "the light has no state now")
        if entity_id.startswith("cover."):
            look = cover_look_from_state(now[1])
            if not look:
                raise LightFavoriteError("invalid", "the cover has no position to keep")
        else:
            look = look_from_state(now[0], now[1])
        if fav_id is not None:
            old = self._find(entity_id, fav_id)
            look["id"] = old["id"]
            look["name"] = _valid_name(name) if name is not None else old["name"]
            looks = self._lists[entity_id]
            looks[looks.index(old)] = look
        else:
            look["name"] = _valid_name(name)
            looks = self._lists.setdefault(entity_id, [])
            if len(looks) >= MAX_PER_LIGHT:
                raise LightFavoriteError("full", f"a light keeps at most {MAX_PER_LIGHT} favorites")
            look["id"] = self._hooks.new_id()
            looks.append(look)
        await self._changed()
        return self.looks(entity_id)

    async def async_rename(self, entity_id: Any, fav_id: Any, name: Any, user_id: str | None) -> list[dict[str, Any]]:
        entity_id = await self._checked(entity_id, user_id)
        look = self._find(entity_id, fav_id)
        look["name"] = _valid_name(name)
        await self._changed()
        return self.looks(entity_id)

    async def async_delete(self, entity_id: Any, fav_id: Any, user_id: str | None) -> list[dict[str, Any]]:
        entity_id = await self._checked(entity_id, user_id)
        look = self._find(entity_id, fav_id)
        looks = self._lists[entity_id]
        looks.remove(look)
        if not looks:
            del self._lists[entity_id]
        await self._changed()
        return self.looks(entity_id)

    async def async_apply(self, entity_id: Any, fav_id: Any, user_id: str | None) -> list[dict[str, Any]]:
        entity_id = await self._checked(entity_id, user_id)
        look = self._find(entity_id, fav_id)
        if entity_id.startswith("cover."):
            for service, data in cover_calls_for(look, entity_id):
                await self._hooks.call("cover", service, data, user_id)
        else:
            service, data = service_for(look, entity_id)
            await self._hooks.call("light", service, data, user_id)
        return self.looks(entity_id)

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
