"""Vacuum view: rooms by area, the robot's own map and its parts.

The app's vacuum control (app repo ``docs/vacuum_view_plan_2026-12.md``).
One view for every robot: each part of the reply is there only when the
robot gives Home Assistant what it needs, so no brand has code of its own.

A device asks with the signed ``vacuum_get`` (``{entity_id}``) as the control
opens and while it shows, and gets:

``{"entity_id", "rooms"?, "needs_match"?, "at"?, "at_name"?, "run"?,
"map"?, "parts"?, "total"?}``

- ``rooms``: ``[{"id", "name"}]``, the Home Assistant areas the person
  matched to the robot's rooms (the vacuum's ``area_mapping`` in the entity
  registry), by name. Only for a robot with Home Assistant's Clean by room
  (``VacuumEntityFeature.CLEAN_AREA``) and at least one matched area.
- ``needs_match``: true for a robot with Clean by room and no matched area.
- ``at``: the area the robot is in, from a ``current_room`` sensor of its
  device. ``at_name`` is that sensor's own word for the room.
- ``run``: ``{"areas", "done"}`` while a clean started with ``vacuum_clean``
  runs: the areas asked for, in order, and those the robot spent
  ``DONE_AFTER_S`` cleaning in and then left. Kept in memory only.
- ``map``: true when the robot's device has a map picture (an ``image``
  entity, or a ``camera`` named as a map). ``vacuum_map`` answers its bytes.
- ``parts``: ``[{"id", "name", "hours"?, "percent"?, "low", "reset"}]``, the
  device's part sensors (a filter, a brush), lowest first. ``reset`` is true
  when the device has a reset button for the part.
- ``total``: ``{"hours"?, "cleans"?}`` from the device's total sensors.

``vacuum_clean`` (``{entity_id, areas}``) calls ``vacuum.clean_area`` with the
areas in the order given. ``vacuum_part_reset`` (``{entity_id, part}``)
presses the part's reset button. Both answer as ``vacuum_get``.

The pure rules (:func:`rooms_of`, :func:`area_of_segment`,
:func:`segment_of`, :func:`build_parts`, :func:`map_entity`,
:class:`Run`) are tested without Home Assistant.
"""

from __future__ import annotations

import asyncio
import logging
import math
import re
import time
from collections.abc import Callable, Iterable, Mapping
from typing import Any

_LOGGER = logging.getLogger(__name__)

# VacuumEntityFeature.CLEAN_AREA, for a core whose enum cannot be imported.
CLEAN_AREA_FEATURE = 16384

MAX_ROOMS = 60
MAX_PARTS = 16
# A part with this much left or less is low: of its life when the robot
# gives the life, else in hours.
LOW_PERCENT = 30
LOW_HOURS = 15
# A room counts as done after the robot spent this long cleaning in it and
# then left: a robot crosses other rooms on its way.
DONE_AFTER_S = 120
# A clean that never reached "cleaning" is forgotten after this long (a robot
# may wash its mop first).
START_GRACE_S = 300
# How long a reply waits for the robot's own answer. The app gives a signed
# op 10 s; a call still running then runs on, and the next get shows it.
CLEAN_TIMEOUT_S = 7
RESET_TIMEOUT_S = 7
# A map picture over this is drawn smaller before it is sent.
MAP_MAX_BYTES = 700_000
MAP_MAX_SIDE = 1024

ACTIVE_STATES = frozenset({"cleaning", "paused"})
ENDED_STATES = frozenset({"docked", "returning", "idle", "error", "unavailable", "unknown"})
NO_STATE = frozenset({"", "unknown", "unavailable", "none"})

# Words that mark a sensor as "how much of a part is left".
_PART_MARK = re.compile(r"\b(remaining|time left|life left|lifespan|life)\b", re.IGNORECASE)
# Sensors that carry such a word and are no part.
_NOT_A_PART = re.compile(r"\b(battery|charge|charging|cleaning time|clean time|total|area|map)\b", re.IGNORECASE)
_RESET_NOISE = frozenset({"reset", "consumable", "consumables", "lifespan", "life", "timer", "the", "time", "left", "remaining"})
_HOURS = {"h": 1.0, "hr": 1.0, "hours": 1.0, "min": 1 / 60, "s": 1 / 3600, "d": 24.0}


class VacuumError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


# ── pure rules ────────────────────────────────────────────────────────


def _text(raw: Any) -> str | None:
    if not isinstance(raw, str):
        return None
    text = raw.strip()
    return text or None


def _number(raw: Any) -> float | None:
    if isinstance(raw, bool):
        return None
    if isinstance(raw, str):
        try:
            raw = float(raw)
        except ValueError:
            return None
    if not isinstance(raw, (int, float)) or not math.isfinite(raw):
        return None
    return float(raw)


def clean_mapping(raw: Any) -> dict[str, list[str]]:
    """The vacuum's ``area_mapping`` as ``{area_id: [segment ids]}``, without
    an area that has no segment."""
    if not isinstance(raw, Mapping):
        return {}
    out: dict[str, list[str]] = {}
    for area_id, segments in raw.items():
        if not isinstance(area_id, str) or not isinstance(segments, (list, tuple)):
            continue
        ids = [str(segment) for segment in segments if isinstance(segment, (str, int)) and not isinstance(segment, bool)]
        if ids:
            out[area_id] = ids
    return out


def rooms_of(mapping: Mapping[str, list[str]], area_name: Callable[[str], str | None]) -> list[dict[str, str]]:
    """The matched areas Home Assistant still has, by name."""
    rooms = [
        {"id": area_id, "name": name}
        for area_id in mapping
        if (name := _text(area_name(area_id))) is not None
    ]
    rooms.sort(key=lambda room: (room["name"].lower(), room["id"]))
    return rooms[:MAX_ROOMS]


def area_of_segment(mapping: Mapping[str, list[str]], segment: str | None) -> str | None:
    """The area a segment of the robot's map is matched to."""
    if segment is None:
        return None
    for area_id, segments in mapping.items():
        if segment in segments:
            return area_id
    return None


def segment_of(state: Any, attributes: Mapping[str, Any], segments: Any) -> str | None:
    """The segment id a ``current_room`` sensor names: its ``room_id``
    attribute, else the one segment whose name is the sensor's state."""
    for key in ("room_id", "segment_id"):
        raw = attributes.get(key)
        if isinstance(raw, (str, int)) and not isinstance(raw, bool) and str(raw) != "":
            return str(raw)
    name = _text(state)
    if name is None or name.lower() in NO_STATE or not isinstance(segments, (list, tuple)):
        return None
    found = [
        str(item.get("id"))
        for item in segments
        if isinstance(item, Mapping) and _text(item.get("name")) and item["name"].strip().lower() == name.lower()
    ]
    return found[0] if len(found) == 1 else None


def _stem(word: str) -> str:
    return word[:-1] if len(word) > 3 and word.endswith("s") else word


def _words(name: str) -> frozenset[str]:
    return frozenset(_stem(word) for word in re.findall(r"[a-z0-9]+", name.lower()) if word not in _RESET_NOISE)


def part_name(name: str) -> str:
    """A part's name without the words that say it is a count: "Rolling
    brush" for "Rolling Brush Remaining"."""
    rest = _PART_MARK.sub(" ", name)
    rest = re.sub(r"\s+", " ", rest).strip(" -:·")
    if not rest:
        return name.strip()
    return rest[0].upper() + rest[1:].lower()


def _hours_text(hours: float) -> float | int:
    return round(hours, 1) if hours < 10 else round(hours)


def build_parts(
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
) -> list[dict[str, Any]]:
    """The device's parts, lowest first. Each carries ``button``, the entity
    id of its reset button or None, which the reply turns into ``reset``.

    ``entries`` are the device's registry entries as ``{entity_id, name,
    disabled}``; ``name`` is the entity's own name without the device's.
    """
    sensors: list[Mapping[str, Any]] = []
    buttons: list[tuple[str, frozenset[str]]] = []
    for entry in entries:
        entity_id = entry.get("entity_id")
        name = _text(entry.get("name"))
        if not isinstance(entity_id, str) or name is None or entry.get("disabled"):
            continue
        domain = entity_id.split(".", 1)[0]
        if domain == "button" and "reset" in name.lower():
            buttons.append((entity_id, _words(name)))
        elif domain == "sensor" and _PART_MARK.search(name) and not _NOT_A_PART.search(name):
            sensors.append(entry)

    parts: list[dict[str, Any]] = []
    for entry in sensors:
        entity_id = entry["entity_id"]
        found = state_of(entity_id)
        if found is None:
            continue
        state, attributes = found
        value = _number(state)
        if value is None or value < 0:
            continue
        if attributes.get("device_class") == "battery":
            continue
        unit = _text(attributes.get("unit_of_measurement")) or ""
        part: dict[str, Any] = {"id": entity_id, "name": part_name(entry["name"])}
        if unit == "%":
            part["percent"] = max(0, min(100, round(value)))
        elif unit.lower() in _HOURS:
            hours = value * _HOURS[unit.lower()]
            part["hours"] = _hours_text(hours)
            life = _number(attributes.get("total_life_hours"))
            if life is not None and life > 0:
                part["percent"] = max(0, min(100, round(hours / life * 100)))
        else:
            continue
        if "percent" in part:
            part["low"] = part["percent"] <= LOW_PERCENT
        else:
            part["low"] = part["hours"] <= LOW_HOURS
        words = _words(part["name"])
        part["button"] = _reset_button(words, buttons)
        parts.append(part)

    def order(part: Mapping[str, Any]) -> tuple[float, str]:
        if "percent" in part:
            return (float(part["percent"]), part["name"].lower())
        # No life known: an hour count stands after the low ones by its hours.
        return (min(100.0, float(part["hours"]) / 2 + (0 if part["low"] else LOW_PERCENT)), part["name"].lower())

    parts.sort(key=order)
    return parts[:MAX_PARTS]


def _reset_button(words: frozenset[str], buttons: list[tuple[str, frozenset[str]]]) -> str | None:
    """The reset button of a part: the one with the part's words, else the
    only one whose words hold the part's or are held by them."""
    if not words:
        return None
    for entity_id, button_words in buttons:
        if button_words == words:
            return entity_id
    near = [entity_id for entity_id, button_words in buttons if button_words and (button_words <= words or words <= button_words)]
    return near[0] if len(near) == 1 else None


def map_entity(entries: Iterable[Mapping[str, Any]]) -> str | None:
    """The entity that holds the robot's map picture: an ``image`` of the
    device, else a ``camera`` whose name or id says map."""
    image: str | None = None
    camera: str | None = None
    for entry in entries:
        entity_id = entry.get("entity_id")
        if not isinstance(entity_id, str) or entry.get("disabled"):
            continue
        domain, _, object_id = entity_id.partition(".")
        says_map = bool(re.search(r"(^|[^a-z])map([^a-z]|$)", f"{object_id} {entry.get('name') or ''}".lower().replace("_", " ")))
        if domain == "image" and (image is None or says_map):
            image = entity_id
        elif domain == "camera" and says_map and camera is None:
            camera = entity_id
    return image or camera


def total_of(
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
) -> dict[str, Any]:
    """How long and how often the robot cleaned in all, from its sensors."""
    out: dict[str, Any] = {}
    for entry in entries:
        entity_id = entry.get("entity_id")
        if not isinstance(entity_id, str) or not entity_id.startswith("sensor.") or entry.get("disabled"):
            continue
        found = state_of(entity_id)
        if found is None:
            continue
        value = _number(found[0])
        if value is None or value < 0:
            continue
        if entity_id.endswith("total_cleaning_time") and "hours" not in out:
            unit = (_text(found[1].get("unit_of_measurement")) or "h").lower()
            if unit in _HOURS:
                out["hours"] = round(value * _HOURS[unit], 1)
        elif entity_id.endswith("total_cleaning_count") and "cleans" not in out:
            out["cleans"] = round(value)
    return out


class Run:
    """One clean started with ``vacuum_clean``: the areas asked for and the
    rooms the robot was seen to finish."""

    def __init__(self, areas: list[str], now: float) -> None:
        self.areas = list(areas)
        self.started = now
        self.cleaned = False
        self._at: str | None = None
        self._since = now
        self._cleaning = False
        self._spent: dict[str, float] = {}

    def note(self, area: str | None, cleaning: bool, now: float) -> None:
        """The robot is in ``area`` now, and is cleaning or not."""
        if self._at is not None and self._cleaning:
            self._spent[self._at] = self._spent.get(self._at, 0.0) + max(0.0, now - self._since)
        self._at = area if area in self.areas else None
        self._since = now
        self._cleaning = cleaning
        if cleaning:
            self.cleaned = True

    def done(self) -> list[str]:
        """The asked areas the robot cleaned in for long enough and left."""
        return [area for area in self.areas if area != self._at and self._spent.get(area, 0.0) >= DONE_AFTER_S]

    def ended(self, state: str, now: float) -> bool:
        """Whether the clean is over: the robot stopped after it cleaned, or
        it never began."""
        if state in ACTIVE_STATES:
            return False
        if self.cleaned:
            return state in ENDED_STATES
        return now - self.started > START_GRACE_S

    def view(self) -> dict[str, Any]:
        return {"areas": list(self.areas), "done": self.done()}


# ── on a real Home Assistant ──────────────────────────────────────────


def _features(hass: Any, entity_id: str) -> int:
    found = hass.states.get(entity_id)
    raw = found.attributes.get("supported_features", 0) if found is not None else 0
    return raw if isinstance(raw, int) and not isinstance(raw, bool) else 0


def _clean_area_bit() -> int:
    try:
        from homeassistant.components.vacuum import VacuumEntityFeature

        return int(VacuumEntityFeature.CLEAN_AREA)
    except (ImportError, AttributeError):
        return CLEAN_AREA_FEATURE


def _vacuum_options(hass: Any, entity_id: str) -> Mapping[str, Any]:
    from homeassistant.helpers import entity_registry as er

    entry = er.async_get(hass).async_get(entity_id)
    options = getattr(entry, "options", None) if entry is not None else None
    found = options.get("vacuum") if isinstance(options, Mapping) else None
    return found if isinstance(found, Mapping) else {}


def _device_entries(hass: Any, entity_id: str) -> list[dict[str, Any]]:
    """The entities of the vacuum's device as ``{entity_id, name,
    disabled}``, the vacuum itself left out."""
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    from .device_parts import part_name as without_device

    entities = er.async_get(hass)
    entry = entities.async_get(entity_id)
    if entry is None or not entry.device_id:
        return []
    device = dr.async_get(hass).async_get(entry.device_id)
    device_name = (_text(device.name_by_user) or _text(device.name)) if device is not None else None
    out: list[dict[str, Any]] = []
    for item in er.async_entries_for_device(entities, entry.device_id):
        if item.entity_id == entity_id:
            continue
        name = _text(item.name) or _text(item.original_name)
        if name is None:
            found = hass.states.get(item.entity_id)
            name = without_device(
                found.attributes.get("friendly_name") if found is not None else None, device_name, item.entity_id
            )
        out.append({"entity_id": item.entity_id, "name": name, "disabled": item.disabled_by is not None})
    return out


def _room_sensor(entries: Iterable[Mapping[str, Any]]) -> str | None:
    for entry in entries:
        entity_id = entry.get("entity_id")
        if (
            isinstance(entity_id, str)
            and entity_id.startswith("sensor.")
            and entity_id.endswith("current_room")
            and not entry.get("disabled")
        ):
            return entity_id
    return None


def _where(hass: Any, entity_id: str, sensor: str | None) -> tuple[str | None, str | None]:
    """The area the robot is in and the robot's own word for the room."""
    if sensor is None:
        return None, None
    found = hass.states.get(sensor)
    if found is None:
        return None, None
    options = _vacuum_options(hass, entity_id)
    segment = segment_of(found.state, found.attributes, options.get("last_seen_segments"))
    area = area_of_segment(clean_mapping(options.get("area_mapping")), segment)
    word = _text(found.attributes.get("room_name")) or _text(found.state)
    if word is not None and word.lower() in NO_STATE:
        word = None
    return area, word


async def _user(hass: Any, user_id: str | None, entity_id: Any, policy: str) -> Any:
    if not isinstance(entity_id, str) or not entity_id.startswith("vacuum."):
        raise VacuumError("invalid", "entity_id must be a vacuum")
    if hass.states.get(entity_id) is None:
        raise VacuumError("not_found", "no such vacuum")
    if user_id is None:
        return None
    user = await hass.auth.async_get_user(user_id)
    if user is None or not user.is_active or not user.permissions.check_entity(entity_id, policy):
        raise VacuumError("not_permitted", "this user may not use that vacuum")
    return user


class VacuumView:
    """Answers the vacuum ops and keeps the cleans it started."""

    def __init__(self, hass: Any) -> None:
        self._hass = hass
        self._runs: dict[str, Run] = {}
        self._unsubs: dict[str, Callable[[], None]] = {}

    # ── the reply ──

    def _rooms(self, entity_id: str) -> tuple[list[dict[str, str]], bool]:
        """The rooms to offer, and whether the robot cleans by room at all."""
        from homeassistant.helpers import area_registry as ar

        if not _features(self._hass, entity_id) & _clean_area_bit():
            return [], False
        areas = ar.async_get(self._hass)

        def area_name(area_id: str) -> str | None:
            area = areas.async_get_area(area_id)
            return area.name if area is not None else None

        mapping = clean_mapping(_vacuum_options(self._hass, entity_id).get("area_mapping"))
        return rooms_of(mapping, area_name), True

    def _state_of(self, target: str) -> tuple[str, Mapping[str, Any]] | None:
        found = self._hass.states.get(target)
        return (found.state, found.attributes) if found is not None else None

    def _view(self, entity_id: str) -> dict[str, Any]:
        hass = self._hass
        entries = _device_entries(hass, entity_id)
        reply: dict[str, Any] = {"entity_id": entity_id}
        rooms, by_room = self._rooms(entity_id)
        if rooms:
            reply["rooms"] = rooms
        elif by_room:
            reply["needs_match"] = True
        area, word = _where(hass, entity_id, _room_sensor(entries))
        if area is not None:
            reply["at"] = area
        if word is not None:
            reply["at_name"] = word
        run = self._runs.get(entity_id)
        if run is not None:
            found = hass.states.get(entity_id)
            if run.ended(found.state if found is not None else "unavailable", time.monotonic()):
                self._end(entity_id)
            else:
                reply["run"] = run.view()
        if map_entity(entries) is not None:
            reply["map"] = True
        parts = build_parts(entries, self._state_of)
        if parts:
            reply["parts"] = [
                {**{key: value for key, value in part.items() if key != "button"}, "reset": part["button"] is not None}
                for part in parts
            ]
        total = total_of(entries, self._state_of)
        if total:
            reply["total"] = total
        return reply

    async def async_get(self, entity_id: Any, user_id: str | None) -> dict[str, Any]:
        """The ``vacuum_get`` reply's fields beside ``ok``."""
        from homeassistant.auth.permissions.const import POLICY_READ

        await _user(self._hass, user_id, entity_id, POLICY_READ)
        return self._view(entity_id)

    # ── clean by room ──

    async def async_clean(self, entity_id: Any, areas: Any, user_id: str | None, context: Any) -> dict[str, Any]:
        """Runs ``vacuum_clean``; the reply is ``vacuum_get``'s."""
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        await _user(self._hass, user_id, entity_id, POLICY_CONTROL)
        if not isinstance(areas, list) or not areas or not all(isinstance(area, str) for area in areas):
            raise VacuumError("invalid", "areas must be a list of area ids")
        rooms, _by_room = self._rooms(entity_id)
        offered = {room["id"] for room in rooms}
        if not offered:
            raise VacuumError("no_rooms", "this vacuum has no rooms matched to areas")
        asked = list(dict.fromkeys(areas))
        if any(area not in offered for area in asked):
            raise VacuumError("invalid", "an area is not one of this vacuum's rooms")
        await self._call(
            "vacuum", "clean_area", {"entity_id": entity_id, "cleaning_area_id": asked}, context, CLEAN_TIMEOUT_S
        )
        self._start(entity_id, asked)
        return self._view(entity_id)

    def _start(self, entity_id: str, areas: list[str]) -> None:
        from homeassistant.core import callback
        from homeassistant.helpers.event import async_track_state_change_event

        self._end(entity_id)
        run = Run(areas, time.monotonic())
        self._runs[entity_id] = run
        sensor = _room_sensor(_device_entries(self._hass, entity_id))

        @callback
        def changed(_event: Any) -> None:
            self._note(entity_id, sensor)

        watched = [entity_id, *([sensor] if sensor else [])]
        self._unsubs[entity_id] = async_track_state_change_event(self._hass, watched, changed)
        self._note(entity_id, sensor)

    def _note(self, entity_id: str, sensor: str | None) -> None:
        run = self._runs.get(entity_id)
        if run is None:
            return
        found = self._hass.states.get(entity_id)
        state = found.state if found is not None else "unavailable"
        now = time.monotonic()
        area, _word = _where(self._hass, entity_id, sensor)
        run.note(area, state == "cleaning", now)
        if run.ended(state, now):
            self._end(entity_id)

    def _end(self, entity_id: str) -> None:
        self._runs.pop(entity_id, None)
        unsub = self._unsubs.pop(entity_id, None)
        if unsub is not None:
            unsub()

    # ── parts ──

    async def async_part_reset(self, entity_id: Any, part: Any, user_id: str | None, context: Any) -> dict[str, Any]:
        """Runs ``vacuum_part_reset``; the reply is ``vacuum_get``'s."""
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        user = await _user(self._hass, user_id, entity_id, POLICY_CONTROL)
        if not isinstance(part, str):
            raise VacuumError("invalid", "part is required")
        parts = build_parts(_device_entries(self._hass, entity_id), self._state_of)
        found = next((item for item in parts if item["id"] == part), None)
        if found is None:
            raise VacuumError("not_found", "this vacuum has no such part")
        button = found["button"]
        if button is None:
            raise VacuumError("no_reset", "Home Assistant has no reset for this part")
        if user is not None and not user.permissions.check_entity(button, POLICY_CONTROL):
            raise VacuumError("not_permitted", "this user may not reset that part")
        await self._call("button", "press", {"entity_id": button}, context, RESET_TIMEOUT_S)
        return self._view(entity_id)

    async def _call(self, domain: str, service: str, data: dict[str, Any], context: Any, timeout: float) -> None:
        """A service call that may be slow: past ``timeout`` it runs on and
        counts as asked. One that fails is a ``failed`` refusal."""
        task = self._hass.async_create_task(
            self._hass.services.async_call(domain, service, data, blocking=True, context=context),
            name=f"wrist_assistant_vacuum_{service}",
        )
        done, _pending = await asyncio.wait([task], timeout=timeout)
        if not done:
            _LOGGER.debug("%s.%s for %s is slow", domain, service, data.get("entity_id"))
            return
        err = task.exception()
        if err is not None:
            _LOGGER.debug("%s.%s failed for %s: %s", domain, service, data.get("entity_id"), err)
            raise VacuumError("failed", str(err) or "Home Assistant refused") from err

    # ── the map picture ──

    async def async_map(self, entity_id: Any, user_id: str | None) -> tuple[bytes, str]:
        """The robot's map picture: its bytes and their content type."""
        from homeassistant.auth.permissions.const import POLICY_READ

        user = await _user(self._hass, user_id, entity_id, POLICY_READ)
        source = map_entity(_device_entries(self._hass, entity_id))
        if source is None:
            raise VacuumError("no_map", "this vacuum sends no map picture")
        if user is not None and not user.permissions.check_entity(source, POLICY_READ):
            raise VacuumError("not_permitted", "this user may not read that map")
        try:
            if source.startswith("image."):
                from homeassistant.components.image import async_get_image as get_image
            else:
                from homeassistant.components.camera import async_get_image as get_image
            image = await get_image(self._hass, source, timeout=10)
        except Exception as err:
            _LOGGER.debug("No map picture from %s", source, exc_info=True)
            raise VacuumError("no_map", "the map picture is not ready") from err
        content = getattr(image, "content", None)
        if not isinstance(content, (bytes, bytearray)) or not content:
            raise VacuumError("no_map", "the map picture is not ready")
        kind = _text(getattr(image, "content_type", None)) or "image/png"
        if len(content) <= MAP_MAX_BYTES:
            return bytes(content), kind
        small = await self._hass.async_add_executor_job(_smaller, bytes(content))
        if small is None:
            raise VacuumError("no_map", "the map picture is too large")
        return small, "image/png"

    def async_shutdown(self) -> None:
        """Stops watching every clean."""
        for entity_id in list(self._unsubs):
            self._end(entity_id)
        self._runs.clear()


def _smaller(content: bytes) -> bytes | None:
    """A large map picture drawn at most ``MAP_MAX_SIDE`` across, as PNG."""
    try:
        from io import BytesIO

        from PIL import Image

        with Image.open(BytesIO(content)) as image:
            image.thumbnail((MAP_MAX_SIDE, MAP_MAX_SIDE))
            out = BytesIO()
            image.save(out, format="PNG", optimize=True)
        data = out.getvalue()
        return data if len(data) <= MAP_MAX_BYTES * 2 else None
    except Exception:
        _LOGGER.debug("Could not shrink a map picture", exc_info=True)
        return None
