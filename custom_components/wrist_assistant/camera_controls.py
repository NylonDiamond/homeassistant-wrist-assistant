"""Camera full screen buttons: a camera's siren, floodlight, privacy mode,
detections, recordings and PTZ, read and set from the live full screen view.

App repo contract: ``docs/camera_full_screen_plan_2026-12.md``. Capability
``camera_controls``. Signed ops:

- ``camera_parts`` (``{entity_id}``): the parts.
- ``camera_act`` (``{entity_id, action, value?}``): acts, then the parts.
- ``camera_clip`` (``{entity_id, at}``): ``url``, ``start``, ``end`` and
  ``content_type`` of the recording that holds ``at``.

The parts::

    {"entity_id", "siren": {"entity_id", "duration"} | null,
     "light": {"entity_id", "on"} | null, "privacy": {"entity_id", "on"} | null,
     "active": kind | null, "events": [{"kind", "at", "end"}],
     "recordings": bool, "ptz": {"presets": [{"id", "name"}], "move"} | null}

Every part is an entity of the camera's own Home Assistant device (a camera of
an NVR channel is on that channel's device). Detection sensors are the
device's binary sensors of a kind (by translation key, else by the words of
the entity's own name), or of device class ``motion`` or ``occupancy``.

Recordings come from the Reolink integration's media source: the files of the
camera's channel on the day of ``at`` (camera time). The phone plays one
without a Home Assistant token through ``WACameraClipView``: a URL holding a
token signed with the device's own secret, good for ten minutes. The view
downloads the file from the Reolink host once, keeps it for a while, and
serves it from disk, byte ranges included, which AVPlayer needs.

The parts, events and token are pure and tested without Home Assistant.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import time
from collections.abc import Callable, Iterable, Mapping, Sequence
from datetime import datetime, timedelta, tzinfo
from typing import Any

_LOGGER = logging.getLogger(__name__)

# The detection kinds, most specific first. The motion chip shows the first
# one on, and a motion event close to a more specific one is dropped.
KINDS: tuple[str, ...] = ("visitor", "package", "person", "vehicle", "animal", "face", "motion")
# The words that name each kind in a translation key or an entity's name.
KIND_WORDS: dict[str, frozenset[str]] = {
    "visitor": frozenset({"visitor"}),
    "package": frozenset({"package", "parcel"}),
    "person": frozenset({"person", "people", "human"}),
    "vehicle": frozenset({"vehicle", "car"}),
    "animal": frozenset({"animal", "pet", "dog", "cat"}),
    "face": frozenset({"face"}),
    "motion": frozenset({"motion"}),
}
# A sensor whose name holds one of these watches a line or a zone, not the
# picture: it would only repeat the plain sensor's events.
QUALIFIER_WORDS = frozenset({"crossline", "intrusion", "linger", "loiter", "loitering"})
MOTION_CLASSES = frozenset({"motion", "occupancy"})

EVENT_HOURS = 24
MAX_EVENTS = 20
# A motion event this close to a more specific one is the same moment.
MOTION_MERGE_S = 60
# How long the events of a camera are kept while none of its sensors moved.
EVENTS_HOLD_S = 60.0

SIREN_SECONDS = 10
SIREN_DURATION_FEATURE = 16  # SirenEntityFeature.DURATION
MOVE_PULSE_S = 0.5
MAX_PRESETS = 20
MOVES = ("left", "right", "up", "down")

ACTIONS = frozenset(
    {
        "siren_on",
        "siren_off",
        "light_on",
        "light_off",
        "privacy_on",
        "privacy_off",
        "preset",
        "move",
    }
)

CLIP_TOKEN_TTL_S = 600
CLIP_URL = "/api/wrist_assistant/v2/clip/{token}"
CLIP_CONTENT_TYPE = "video/mp4"
HLS_PREFIX = "/api/reolink/hls/"
HLS_CONTENT_TYPE = "application/x-mpegURL"
# The recording's edges may miss ``at`` by this much and still hold it.
CLIP_SLACK_S = 10
CLIP_STREAM = "sub"
MAX_CLIP_BYTES = 256 * 1024 * 1024
CLIP_FILES_KEPT = 4
CLIP_FILE_HOLD_S = 900.0
CLIP_DOWNLOAD_TIMEOUT_S = 120.0
BROWSE_HOLD_S = 30.0
REOLINK = "reolink"
_TOKEN_LABEL = b"wa-camera-clip\n"


class CameraError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def _text(raw: Any) -> str | None:
    if not isinstance(raw, str):
        return None
    text = raw.strip()
    return text or None


def _slug(text: str) -> str:
    out = []
    for char in text.lower():
        out.append(char if char.isalnum() else "_")
    return "_".join(part for part in "".join(out).split("_") if part)


def own_words(entity_id: str, name: str | None, device_name: str | None) -> set[str]:
    """The words of an entity's own name, without its device's: "motion" for
    ``binary_sensor.reolink_video_doorbell_poe_w_motion``."""
    object_id = entity_id.split(".", 1)[-1]
    device_slug = _slug(device_name) if device_name else ""
    if device_slug and object_id.startswith(device_slug + "_"):
        object_id = object_id[len(device_slug) + 1 :]
    words = set(object_id.split("_"))
    if (text := _text(name)) is not None:
        lowered = _slug(text)
        if device_slug and lowered.startswith(device_slug + "_"):
            lowered = lowered[len(device_slug) + 1 :]
        elif device_slug and lowered == device_slug:
            lowered = ""
        words |= set(lowered.split("_"))
    words.discard("")
    return words


def sensor_kind(
    entity_id: str,
    translation_key: str | None,
    device_class: str | None,
    name: str | None,
    device_name: str | None,
) -> str | None:
    """The detection kind of a binary sensor of the camera's device, or None
    when it is not a detection sensor."""
    if domain_of(entity_id) != "binary_sensor":
        return None
    words = set((translation_key or "").lower().replace("-", "_").split("_")) - {""}
    if not words:
        words = own_words(entity_id, name, device_name)
    if words & QUALIFIER_WORDS:
        return None
    for kind in KINDS:
        if words & KIND_WORDS[kind]:
            return kind
    if device_class in MOTION_CLASSES:
        return "motion"
    return None


def _is_floodlight(words: set[str], translation_key: str | None) -> bool:
    if translation_key in ("floodlight", "spotlight"):
        return True
    return bool(words & {"floodlight", "spotlight", "flood"})


def _is_side_light(words: set[str], translation_key: str | None) -> bool:
    """A light of a camera that is not its floodlight: a status LED, the
    infrared lights."""
    if translation_key in ("status_led", "ir_lights", "infrared_lights"):
        return True
    return bool(words & {"status", "led", "ir", "infrared", "indicator"})


def find_parts(
    device_name: str | None,
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
    may_read: Callable[[str], bool],
) -> dict[str, Any]:
    """The entities that are a camera's parts, from its device's registry
    entries (``{entity_id, disabled, translation_key, device_class}``).

    Returns ``{"siren", "light", "privacy", "preset", "moves": {direction:
    entity_id}, "stop", "sensors": {entity_id: kind}}``, each entity id or
    None.
    """
    found: dict[str, Any] = {
        "siren": None,
        "light": None,
        "privacy": None,
        "preset": None,
        "moves": {},
        "stop": None,
        "sensors": {},
    }
    other_lights: list[str] = []
    for entry in sorted(entries, key=lambda item: str(item.get("entity_id"))):
        entity_id = entry.get("entity_id")
        if not isinstance(entity_id, str) or "." not in entity_id or entry.get("disabled"):
            continue
        current = state_of(entity_id)
        if current is None or not may_read(entity_id):
            continue
        _state, attributes = current
        domain = domain_of(entity_id)
        key = _text(entry.get("translation_key"))
        name = _text(attributes.get("friendly_name"))
        words = own_words(entity_id, name, device_name)
        if key:
            words |= set(key.split("_"))
        if domain == "siren":
            if found["siren"] is None or key == "siren":
                found["siren"] = entity_id
        elif domain == "light":
            if _is_floodlight(words, key):
                found["light"] = found["light"] or entity_id
            elif not _is_side_light(words, key):
                other_lights.append(entity_id)
        elif domain == "switch":
            # Privacy mode, never a privacy mask or zone.
            if key == "privacy_mode" or (key is None and "privacy" in words and not words & {"mask", "zone"}):
                found["privacy"] = found["privacy"] or entity_id
        elif domain == "select":
            if key == "ptz_preset" or {"ptz", "preset"} <= words:
                found["preset"] = found["preset"] or entity_id
        elif domain == "button":
            # Reolink's ptz_left and so on by key, any other by its id.
            for command in (*MOVES, "stop"):
                if key == f"ptz_{command}" or (key is None and entity_id.endswith(f"_ptz_{command}")):
                    if command == "stop":
                        found["stop"] = found["stop"] or entity_id
                    else:
                        found["moves"].setdefault(command, entity_id)
        elif domain == "binary_sensor":
            kind = sensor_kind(entity_id, key, _text(entry.get("device_class")) or _text(attributes.get("device_class")), name, device_name)
            if kind is not None:
                found["sensors"][entity_id] = kind
    if found["light"] is None and len(other_lights) == 1:
        found["light"] = other_lights[0]
    return found


def active_kind(sensors: Mapping[str, str], state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None]) -> str | None:
    """The most specific kind whose sensor is on now."""
    on = set()
    for entity_id, kind in sensors.items():
        current = state_of(entity_id)
        if current is not None and current[0] == "on":
            on.add(kind)
    return next((kind for kind in KINDS if kind in on), None)


def build_events(
    changes: Mapping[str, Sequence[tuple[str, float]]],
    kinds: Mapping[str, str],
    since: float,
) -> list[dict[str, Any]]:
    """The detections since ``since``, newest first, at most ``MAX_EVENTS``.

    ``changes`` are each sensor's recorded states in time order as ``(state,
    epoch seconds)``. A detection starts when a sensor turns on and ends at
    its next other state (``end`` null while it is still on). A motion event
    within a minute of a more specific one is dropped.
    """
    events: list[dict[str, Any]] = []
    for entity_id, rows in changes.items():
        kind = kinds.get(entity_id)
        if kind is None:
            continue
        previous: str | None = None
        current: dict[str, Any] | None = None
        for state, at in rows:
            if state == "on" and previous != "on":
                current = {"kind": kind, "at": round(at), "end": None}
                if at >= since:
                    events.append(current)
            elif state != "on" and previous == "on" and current is not None:
                current["end"] = round(at)
                current = None
            previous = state
    specific = [event["at"] for event in events if event["kind"] != "motion"]
    kept = [
        event
        for event in events
        if event["kind"] != "motion" or not any(abs(event["at"] - at) <= MOTION_MERGE_S for at in specific)
    ]
    # One kind that turns on again within a minute of its last end is the
    # same detection: a sensor that flickers off and on shows once.
    kept.sort(key=lambda event: (event["kind"], event["at"]))
    merged: list[dict[str, Any]] = []
    for event in kept:
        last = merged[-1] if merged and merged[-1]["kind"] == event["kind"] else None
        if last is not None and (last["end"] is None or event["at"] - last["end"] <= MOTION_MERGE_S):
            if last["end"] is not None:
                last["end"] = event["end"]
            continue
        merged.append(dict(event))
    merged.sort(key=lambda event: (-event["at"], KINDS.index(event["kind"])))
    return merged[:MAX_EVENTS]


def parts_reply(
    entity_id: str,
    found: Mapping[str, Any],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
    events: list[dict[str, Any]],
    recordings: bool,
) -> dict[str, Any]:
    """The parts as ``camera_parts`` answers them."""

    def state(target: str | None) -> tuple[str, Mapping[str, Any]]:
        current = state_of(target) if target else None
        return current if current is not None else ("unavailable", {})

    siren = None
    if found.get("siren"):
        features = state(found["siren"])[1].get("supported_features", 0)
        siren = {
            "entity_id": found["siren"],
            "duration": bool(isinstance(features, int) and features & SIREN_DURATION_FEATURE),
        }
    light = {"entity_id": found["light"], "on": state(found["light"])[0] == "on"} if found.get("light") else None
    privacy = {"entity_id": found["privacy"], "on": state(found["privacy"])[0] == "on"} if found.get("privacy") else None
    ptz = None
    presets: list[dict[str, str]] = []
    if found.get("preset"):
        options = state(found["preset"])[1].get("options")
        if isinstance(options, list):
            presets = [{"id": str(option), "name": str(option)} for option in options if isinstance(option, (str, int))][
                :MAX_PRESETS
            ]
    move = bool(found.get("moves"))
    if presets or move:
        ptz = {"presets": presets, "move": move}
    return {
        "entity_id": entity_id,
        "siren": siren,
        "light": light,
        "privacy": privacy,
        "active": active_kind(found.get("sensors", {}), state_of),
        "events": events,
        "recordings": recordings,
        "ptz": ptz,
    }


def plan_act(
    action: Any,
    value: Any,
    found: Mapping[str, Any],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
) -> tuple[str, str, dict[str, Any]]:
    """The service call ``camera_act`` makes: ``(domain, service, data)``.

    Raises ``CameraError``: ``invalid`` for an unknown action or value,
    ``no_part`` when the camera's device has no such part, ``privacy`` for
    turning the siren or the light on while privacy mode is on. Turning them
    off is never held, so Stop always works.
    """
    if not isinstance(action, str) or action not in ACTIONS:
        raise CameraError("invalid", "unknown action")
    privacy = found.get("privacy")
    privacy_on = bool(privacy) and (state_of(privacy) or ("off", {}))[0] == "on"
    if action in ("siren_on", "siren_off"):
        siren = found.get("siren")
        if not siren:
            raise CameraError("no_part", "this camera has no siren")
        if action == "siren_off":
            return "siren", "turn_off", {"entity_id": siren}
        if privacy_on:
            raise CameraError("privacy", "privacy mode is on")
        features = (state_of(siren) or ("", {}))[1].get("supported_features", 0)
        data: dict[str, Any] = {"entity_id": siren}
        if isinstance(features, int) and features & SIREN_DURATION_FEATURE:
            data["duration"] = SIREN_SECONDS
        return "siren", "turn_on", data
    if action in ("light_on", "light_off"):
        light = found.get("light")
        if not light:
            raise CameraError("no_part", "this camera has no floodlight")
        if action == "light_on" and privacy_on:
            raise CameraError("privacy", "privacy mode is on")
        return "light", "turn_on" if action == "light_on" else "turn_off", {"entity_id": light}
    if action in ("privacy_on", "privacy_off"):
        if not privacy:
            raise CameraError("no_part", "this camera has no privacy mode")
        return "switch", "turn_on" if action == "privacy_on" else "turn_off", {"entity_id": privacy}
    if action == "preset":
        select = found.get("preset")
        if not select:
            raise CameraError("no_part", "this camera has no places")
        options = (state_of(select) or ("", {}))[1].get("options")
        if not isinstance(value, str) or not isinstance(options, list) or value not in [str(o) for o in options]:
            raise CameraError("invalid", "unknown place")
        return "select", "select_option", {"entity_id": select, "option": value}
    # move
    if not found.get("moves"):
        raise CameraError("no_part", "this camera cannot move")
    if value not in MOVES:
        raise CameraError("invalid", "value must be left, right, up or down")
    button = found["moves"].get(value)
    if not button:
        raise CameraError("no_part", f"this camera cannot move {value}")
    return "button", "press", {"entity_id": button}


# ── the clip token ─────────────────────────────────────────────────────


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _token_sig(secret: bytes, body: str) -> str:
    return _b64(hmac.new(secret, _TOKEN_LABEL + body.encode("ascii"), hashlib.sha256).digest())


def mint_clip_token(
    secret: bytes,
    watch_id: str,
    entity_id: str,
    media_id: str,
    *,
    now: float | None = None,
    ttl: float = CLIP_TOKEN_TTL_S,
) -> tuple[str, int]:
    """A token for one recording, signed with the device's own secret and
    good for ``ttl`` seconds. Returns ``(token, expires_at)``."""
    expires = int((time.time() if now is None else now) + ttl)
    body = _b64(json.dumps({"w": watch_id, "e": entity_id, "m": media_id, "x": expires}, separators=(",", ":")).encode())
    return f"{body}.{_token_sig(secret, body)}", expires


def read_clip_token(
    token: str,
    secret_for: Callable[[str], bytes | None],
    *,
    now: float | None = None,
) -> dict[str, Any] | None:
    """The claims of a clip token (``w`` device, ``e`` camera, ``m`` media
    id, ``x`` expiry), or None when it is malformed, tampered with, signed by
    no known device or expired."""
    if not isinstance(token, str) or token.count(".") != 1 or len(token) > 4096:
        return None
    body, sig = token.split(".")
    try:
        claims = json.loads(_unb64(body))
    except (ValueError, TypeError):
        return None
    if not isinstance(claims, dict):
        return None
    watch_id, expires = claims.get("w"), claims.get("x")
    if not isinstance(watch_id, str) or not isinstance(expires, int) or isinstance(expires, bool):
        return None
    if not isinstance(claims.get("e"), str) or not isinstance(claims.get("m"), str):
        return None
    secret = secret_for(watch_id)
    if not secret:
        return None
    if not hmac.compare_digest(_token_sig(secret, body), sig):
        return None
    if expires <= (time.time() if now is None else now):
        return None
    return claims


# ── recordings ─────────────────────────────────────────────────────────


def time_id_epoch(time_id: str, zone: tzinfo) -> float | None:
    """A Reolink time id (``YYYYMMDDHHMMSS``, camera time) in epoch seconds."""
    if not isinstance(time_id, str) or len(time_id) != 14 or not time_id.isdigit():
        return None
    try:
        moment = datetime(
            int(time_id[0:4]),
            int(time_id[4:6]),
            int(time_id[6:8]),
            int(time_id[8:10]),
            int(time_id[10:12]),
            int(time_id[12:14]),
            tzinfo=zone,
        )
    except ValueError:
        return None
    return moment.timestamp()


def file_times(identifier: str, zone: tzinfo) -> tuple[float, float] | None:
    """The start and end of a Reolink media source ``FILE|...`` item."""
    parts = identifier.split("|", 6)
    if len(parts) != 7 or parts[0] != "FILE":
        return None
    start, end = time_id_epoch(parts[5], zone), time_id_epoch(parts[6], zone)
    if start is None or end is None or end < start:
        return None
    return start, end


def pick_file(files: Iterable[tuple[str, float, float]], at: float) -> tuple[str, float, float] | None:
    """The file holding ``at``, the latest start winning; else the closest
    within ``CLIP_SLACK_S`` of its edges."""
    holding = [item for item in files if item[1] <= at < item[2]]
    if holding:
        return max(holding, key=lambda item: item[1])
    near = [
        (min(abs(item[1] - at), abs(at - item[2])), item)
        for item in files
        if item[1] - CLIP_SLACK_S <= at <= item[2] + CLIP_SLACK_S
    ]
    return min(near, key=lambda pair: pair[0])[1] if near else None


def hls_path(url: str) -> str | None:
    """A Reolink HLS playlist address (``/api/reolink/hls/.../playlist.m3u8``
    with its ``authSig``), as a path the phone joins to the home's address;
    None for any other address."""
    path = url.split("?", 1)[0]
    if not path.startswith(HLS_PREFIX) or not path.endswith(".m3u8") or "authSig=" not in url:
        return None
    return url


def parse_proxy_url(url: str) -> tuple[str, int, str, str, str] | None:
    """The parts of a Reolink playback proxy URL
    (``/api/reolink/video/{entry}/{channel}/{stream}/{vod_type}/{b64 name}``):
    ``(entry_id, channel, stream, vod_type, filename)``."""
    prefix = "/api/reolink/video/"
    path = url.split("?", 1)[0]
    if not path.startswith(prefix):
        return None
    parts = path[len(prefix) :].split("/")
    if len(parts) != 5 or not parts[1].lstrip("-").isdigit():
        return None
    try:
        filename = base64.urlsafe_b64decode(parts[4].encode()).decode("utf-8")
    except (ValueError, UnicodeDecodeError):
        return None
    return parts[0], int(parts[1]), parts[2], parts[3], filename


# ── on a real Home Assistant ──────────────────────────────────────────


def _state_reader(hass: Any) -> Callable[[str], tuple[str, Mapping[str, Any]] | None]:
    def state_of(target: str) -> tuple[str, Mapping[str, Any]] | None:
        found = hass.states.get(target)
        return (found.state, found.attributes) if found is not None else None

    return state_of


class CameraControls:
    """The camera full screen ops, with what they keep between asks: each
    camera's events, the sirens to turn off and the downloaded clips."""

    def __init__(self, hass: Any) -> None:
        self._hass = hass
        self._events: dict[str, tuple[float, tuple[Any, ...], list[dict[str, Any]]]] = {}
        self._siren_offs: dict[str, Any] = {}
        self._browsed: dict[str, tuple[float, list[str]]] = {}
        self._clips: dict[str, tuple[float, asyncio.Task[str]]] = {}
        self._clip_dir: str | None = None

    # ── who and what ──

    async def _user(self, user_id: str | None, entity_id: Any) -> Any:
        from homeassistant.auth.permissions.const import POLICY_READ

        if not isinstance(entity_id, str) or domain_of(entity_id) != "camera":
            raise CameraError("invalid", "entity_id must be a camera")
        if self._hass.states.get(entity_id) is None:
            raise CameraError("not_found", "no such camera")
        if user_id is None:
            return None
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active or not user.permissions.check_entity(entity_id, POLICY_READ):
            raise CameraError("not_permitted", "this user may not read that camera")
        return user

    def _found(self, entity_id: str, user: Any) -> tuple[dict[str, Any], str | None]:
        """The camera's parts and its device id."""
        from homeassistant.auth.permissions.const import POLICY_READ
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        entities = er.async_get(self._hass)
        own = entities.async_get(entity_id)
        device = dr.async_get(self._hass).async_get(own.device_id) if own is not None and own.device_id else None
        if device is None:
            return find_parts(None, [], _state_reader(self._hass), lambda _e: True), None
        device_name = _text(getattr(device, "name_by_user", None)) or _text(getattr(device, "name", None))
        entries = [
            {
                "entity_id": item.entity_id,
                "disabled": item.disabled_by is not None,
                "translation_key": getattr(item, "translation_key", None),
                "device_class": getattr(item, "device_class", None) or getattr(item, "original_device_class", None),
            }
            for item in er.async_entries_for_device(entities, device.id)
        ]

        def may_read(target: str) -> bool:
            return user is None or bool(user.permissions.check_entity(target, POLICY_READ))

        return find_parts(device_name, entries, _state_reader(self._hass), may_read), device.id

    # ── camera_parts ──

    async def async_parts(self, entity_id: Any, user_id: str | None) -> dict[str, Any]:
        user = await self._user(user_id, entity_id)
        return await self._reply(entity_id, user)

    async def _reply(self, entity_id: str, user: Any) -> dict[str, Any]:
        found, device_id = self._found(entity_id, user)
        events = await self._async_events(device_id or entity_id, found["sensors"])
        return parts_reply(entity_id, found, _state_reader(self._hass), events, self.recordings(entity_id))

    async def _async_events(self, key: str, sensors: Mapping[str, str]) -> list[dict[str, Any]]:
        if not sensors:
            return []
        now = time.time()
        marks = []
        for entity_id in sorted(sensors):
            found = self._hass.states.get(entity_id)
            changed = getattr(found, "last_changed", None) if found is not None else None
            marks.append((entity_id, changed.timestamp() if isinstance(changed, datetime) else None))
        signature = tuple(marks)
        held = self._events.get(key)
        if held is not None and held[1] == signature and now - held[0] < EVENTS_HOLD_S:
            return held[2]
        since = now - EVENT_HOURS * 3600
        changes = await self._async_history(list(sensors), since, now)
        events = build_events(changes, sensors, since)
        self._events[key] = (now, signature, events)
        return events

    async def _async_history(self, entity_ids: list[str], since: float, now: float) -> dict[str, list[tuple[str, float]]]:
        """Each sensor's states of the window, oldest first, from the recorder."""
        if "recorder" not in self._hass.config.components:
            return {}
        try:
            from datetime import UTC

            from homeassistant.components.recorder import get_instance
            from homeassistant.components.recorder.history import (
                state_changes_during_period,
            )
        except ImportError:  # pragma: no cover (a core without the recorder)
            return {}
        start = datetime.fromtimestamp(since, UTC)
        end = datetime.fromtimestamp(now, UTC)
        hass = self._hass

        def read() -> dict[str, list[tuple[str, float]]]:
            out: dict[str, list[tuple[str, float]]] = {}
            for entity_id in entity_ids:
                # Only changes inside the window: a sensor already on at its
                # start is not a detection of the window.
                rows = state_changes_during_period(
                    hass, start, end, entity_id, no_attributes=True, include_start_time_state=False
                )
                changes = []
                for row in rows.get(entity_id, []) if isinstance(rows, dict) else []:
                    stamp = getattr(row, "last_changed_timestamp", None)
                    if stamp is None:
                        changed = getattr(row, "last_changed", None)
                        stamp = changed.timestamp() if isinstance(changed, datetime) else None
                    if stamp is not None:
                        changes.append((str(row.state), float(stamp)))
                changes.sort(key=lambda pair: pair[1])
                out[entity_id] = changes
            return out

        try:
            return await get_instance(hass).async_add_executor_job(read)
        except Exception as err:  # noqa: BLE001 (no events beats no buttons)
            _LOGGER.debug("Could not read the detections of %s: %s", entity_ids, err)
            return {}

    # ── camera_act ──

    async def async_act(
        self, entity_id: Any, action: Any, value: Any, user_id: str | None, context: Any
    ) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        user = await self._user(user_id, entity_id)
        found, _device_id = self._found(entity_id, user)
        domain, service, data = plan_act(action, value, found, _state_reader(self._hass))
        target = data["entity_id"]
        if user is not None and not user.permissions.check_entity(target, POLICY_CONTROL):
            raise CameraError("not_permitted", "this user may not control that part")
        if domain == "siren":
            self._cancel_siren_off(target)
        try:
            await self._hass.services.async_call(domain, service, data, blocking=True, context=context)
            if action == "move" and found.get("stop"):
                await asyncio.sleep(MOVE_PULSE_S)
                await self._hass.services.async_call(
                    "button", "press", {"entity_id": found["stop"]}, blocking=True, context=context
                )
        except CameraError:
            raise
        except Exception as err:
            _LOGGER.debug("Camera %s %s on %s failed: %s", action, service, target, err)
            raise CameraError("failed", "Home Assistant could not do that") from err
        if action == "siren_on" and "duration" not in data:
            self._siren_off_later(target, context)
        return await self._reply(entity_id, user)

    def _cancel_siren_off(self, siren: str) -> None:
        handle = self._siren_offs.pop(siren, None)
        if handle is not None:
            handle.cancel()

    def _siren_off_later(self, siren: str, context: Any) -> None:
        """Turns a siren that takes no duration off after ``SIREN_SECONDS``."""

        async def off() -> None:
            self._siren_offs.pop(siren, None)
            try:
                await self._hass.services.async_call(
                    "siren", "turn_off", {"entity_id": siren}, blocking=True, context=context
                )
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Could not turn the siren %s off: %s", siren, err)

        self._siren_offs[siren] = self._hass.loop.call_later(
            SIREN_SECONDS, lambda: self._hass.async_create_task(off(), name=f"wrist_assistant_siren_off_{siren}")
        )

    # ── recordings ──

    def _reolink(self, entity_id: str) -> tuple[Any, str, int] | None:
        """The Reolink host, config entry id and channel of a camera, as the
        Reolink media source finds them."""
        try:
            from homeassistant.helpers import entity_registry as er

            entry = er.async_get(self._hass).async_get(entity_id)
            if entry is None or entry.platform != REOLINK or not entry.config_entry_id:
                return None
            config_entry = self._hass.config_entries.async_get_entry(entry.config_entry_id)
            host = getattr(getattr(config_entry, "runtime_data", None), "host", None)
            api = getattr(host, "api", None)
            if api is None:
                return None
            ch_id = str(entry.unique_id).split("_")[1]
            channel = api.channel_for_uid(ch_id) if len(ch_id) > 3 else int(ch_id)
            if channel is None or channel < 0:
                return None
            return host, config_entry.entry_id, channel
        except Exception as err:  # noqa: BLE001 (another Reolink build: no recordings)
            _LOGGER.debug("No Reolink channel for %s: %s", entity_id, err)
            return None

    def recordings(self, entity_id: str) -> bool:
        """Whether ``camera_clip`` can give a clip of this camera."""
        if "media_source" not in self._hass.config.components:
            return False
        found = self._reolink(entity_id)
        if found is None:
            return False
        host, _entry_id, channel = found
        try:
            return bool(host.api.supported(channel, "replay")) and bool(host.api.hdd_info)
        except Exception:  # noqa: BLE001
            return False

    def _zone(self, host: Any) -> tzinfo:
        try:
            zone = host.api.timezone()
            if zone is not None:
                return zone
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("No Reolink time zone: %s", err)
        from homeassistant.util import dt as dt_util

        return dt_util.get_default_time_zone()

    async def _async_day_files(self, entry_id: str, channel: int, day: datetime) -> list[str]:
        """The ``FILE|...`` identifiers of a channel's day."""
        identifier = f"DAY|{entry_id}|{channel}|{CLIP_STREAM}|{day.year}|{day.month}|{day.day}"
        held = self._browsed.get(identifier)
        now = time.monotonic()
        if held is not None and now - held[0] < BROWSE_HOLD_S:
            return held[1]
        from homeassistant.components import media_source

        browsed = await media_source.async_browse_media(self._hass, f"media-source://{REOLINK}/{identifier}")
        files = []
        for child in getattr(browsed, "children", None) or []:
            child_id = getattr(child, "identifier", None)
            if not isinstance(child_id, str):
                content_id = str(getattr(child, "media_content_id", ""))
                child_id = content_id.split(f"media-source://{REOLINK}/", 1)[-1]
            if child_id.startswith("FILE|"):
                files.append(child_id)
        self._browsed[identifier] = (now, files)
        return files

    async def async_clip(
        self, entity_id: Any, at: Any, user_id: str | None, watch_id: str, secret: bytes
    ) -> dict[str, Any]:
        await self._user(user_id, entity_id)
        if isinstance(at, bool) or not isinstance(at, (int, float)) or at <= 0:
            raise CameraError("invalid", "at must be epoch seconds")
        if not self.recordings(entity_id):
            raise CameraError("not_supported", "this camera has no recordings Home Assistant can play")
        found = self._reolink(entity_id)
        if found is None:
            raise CameraError("not_supported", "this camera has no recordings Home Assistant can play")
        host, entry_id, channel = found
        zone = self._zone(host)
        moment = datetime.fromtimestamp(float(at), zone)
        days = [moment]
        if moment.hour == 0 and moment.minute < 10:
            days.append(moment - timedelta(days=1))
        files: list[tuple[str, float, float]] = []
        try:
            for day in days:
                for identifier in await self._async_day_files(entry_id, channel, day):
                    times = file_times(identifier, zone)
                    if times is not None:
                        files.append((identifier, *times))
        except Exception as err:
            _LOGGER.debug("Could not list the recordings of %s: %s", entity_id, err)
            raise CameraError("no_recording", "the camera could not list its recordings") from err
        picked = pick_file(files, float(at))
        if picked is None:
            raise CameraError("no_recording", "no recording holds that moment")
        media_id, start, end = picked
        # Home Assistant 2026.12 and later play an NVR's recording as HLS
        # through Reolink's own view: the playlist's address carries its own
        # signature and its pieces a session in the path, so the phone plays
        # it as it is, without a Home Assistant token.
        hls = await self._async_hls(media_id)
        if hls is not None:
            return {"url": hls, "start": round(start), "end": round(end), "content_type": HLS_CONTENT_TYPE}
        # Only a file the Reolink side hands over as one is served.
        await self._async_resolve(media_id)
        token, _expires = mint_clip_token(secret, watch_id, entity_id, media_id)
        self.prefetch(media_id)
        return {
            "url": CLIP_URL.format(token=token),
            "start": round(start),
            "end": round(end),
            "content_type": CLIP_CONTENT_TYPE,
        }

    # ── the clip files ──

    def prefetch(self, media_id: str) -> None:
        """Starts the download, so the file is near ready when asked."""
        try:
            self._clip_task(media_id)
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Could not start the clip download: %s", err)

    def _clip_task(self, media_id: str) -> asyncio.Task[str]:
        now = time.monotonic()
        held = self._clips.get(media_id)
        if held is not None and not (held[1].done() and (held[1].cancelled() or held[1].exception() is not None)):
            self._clips[media_id] = (now, held[1])
            return held[1]
        task = self._hass.async_create_task(self._async_download(media_id), name="wrist_assistant_camera_clip")
        task.add_done_callback(_note_failure)
        self._clips[media_id] = (now, task)
        self._hass.async_create_task(self._async_trim(), name="wrist_assistant_camera_clip_trim")
        return task

    async def _async_trim(self) -> None:
        """Drops the clips asked for longest ago past the few kept."""
        now = time.monotonic()
        order = sorted(self._clips.items(), key=lambda item: item[1][0], reverse=True)
        for index, (media_id, (asked, task)) in enumerate(order):
            if index < CLIP_FILES_KEPT and now - asked < CLIP_FILE_HOLD_S:
                continue
            if not task.done():
                continue
            self._clips.pop(media_id, None)
            if not task.cancelled() and task.exception() is None:
                await self._hass.async_add_executor_job(_remove, task.result())

    async def async_clip_file(self, media_id: str) -> str:
        """The path of a downloaded clip. Raises ``CameraError`` when the
        Reolink host cannot give it."""
        task = self._clip_task(media_id)
        return await asyncio.wait_for(asyncio.shield(task), CLIP_DOWNLOAD_TIMEOUT_S)

    async def _async_hls(self, media_id: str) -> str | None:
        """The Reolink HLS playlist's signed path for a file, or None when the
        media source hands it over another way."""
        from homeassistant.components import media_source

        try:
            play = await media_source.async_resolve_media(self._hass, f"media-source://{REOLINK}/{media_id}", None)
        except Exception as err:
            raise CameraError("no_recording", f"the recording could not be opened: {err}") from err
        return hls_path(str(getattr(play, "url", "")))

    async def _async_resolve(self, media_id: str) -> tuple[str, int, str, str, str]:
        """Where the Reolink media source reads a file: its playback proxy's
        parts. A recording it plays only as a live stream (a camera's RTMP
        playback) is ``not_supported``."""
        from homeassistant.components import media_source

        try:
            play = await media_source.async_resolve_media(self._hass, f"media-source://{REOLINK}/{media_id}", None)
        except Exception as err:
            raise CameraError("no_recording", f"the recording could not be opened: {err}") from err
        parsed = parse_proxy_url(str(getattr(play, "url", "")))
        if parsed is None:
            raise CameraError("not_supported", "this recording is not a file Home Assistant can hand over")
        return parsed

    async def _async_download(self, media_id: str) -> str:
        import tempfile

        entry_id, channel, stream, vod_type, filename = await self._async_resolve(media_id)
        config_entry = self._hass.config_entries.async_get_entry(entry_id)
        host = getattr(getattr(config_entry, "runtime_data", None), "host", None)
        if host is None:
            raise CameraError("no_recording", "the Reolink integration is not loaded")
        if self._clip_dir is None:
            self._clip_dir = await self._hass.async_add_executor_job(
                lambda: tempfile.mkdtemp(prefix="wrist_assistant_clips_")
            )
        path = f"{self._clip_dir}/{hashlib.sha256(media_id.encode()).hexdigest()[:32]}.mp4"
        await self._async_fetch(host, channel, stream, vod_type, filename, path)
        return path

    async def _async_fetch(self, host: Any, channel: int, stream: str, vod_type: str, filename: str, path: str) -> None:
        """Downloads one file from the Reolink host to ``path``, as the
        Reolink integration's own playback proxy reads it."""
        from aiohttp import ClientTimeout
        from homeassistant.helpers.aiohttp_client import async_get_clientsession
        from reolink_aio.enums import VodRequestType

        try:
            from homeassistant.util.ssl import SSLCipherList

            session = async_get_clientsession(self._hass, verify_ssl=False, ssl_cipher=SSLCipherList.INSECURE)
        except (ImportError, TypeError, AttributeError):
            session = async_get_clientsession(self._hass, verify_ssl=False)

        kinds = [vod_type]
        if vod_type == VodRequestType.PLAYBACK.value:
            kinds.append(VodRequestType.DOWNLOAD.value)
        last_error = "no answer"
        for kind in kinds:
            for attempt in range(2):
                try:
                    _mime, url = await host.api.get_vod_source(channel, filename, stream, VodRequestType(kind))
                    response = await session.get(
                        url, timeout=ClientTimeout(connect=15, sock_connect=15, sock_read=15, total=None)
                    )
                except Exception as err:  # noqa: BLE001
                    last_error = str(host.api.hide_password(str(err)))
                    if attempt == 0:
                        try:
                            await host.api.expire_session(unsubscribe=False)
                        except Exception as err:  # noqa: BLE001
                            _LOGGER.debug("Reolink session renewal failed: %s", err)
                    continue
                try:
                    if response.status >= 400 or response.content_type not in (
                        "video/mp4",
                        "application/octet-stream",
                        "apolication/octet-stream",
                    ):
                        last_error = f"{response.status} {response.content_type}"
                        break
                    await self._async_write(response, path)
                    return
                finally:
                    response.release()
        raise CameraError("no_recording", f"the Reolink host did not give the recording ({last_error})")

    async def _async_write(self, response: Any, path: str) -> None:
        handle = await self._hass.async_add_executor_job(open, path + ".part", "wb")
        size = 0
        try:
            buffer = bytearray()
            async for chunk in response.content.iter_chunked(256 * 1024):
                size += len(chunk)
                if size > MAX_CLIP_BYTES:
                    raise CameraError("no_recording", "the recording is too large")
                buffer += chunk
                if len(buffer) >= 2 * 1024 * 1024:
                    data, buffer = bytes(buffer), bytearray()
                    await self._hass.async_add_executor_job(handle.write, data)
            if buffer:
                await self._hass.async_add_executor_job(handle.write, bytes(buffer))
        except BaseException:
            await self._hass.async_add_executor_job(handle.close)
            await self._hass.async_add_executor_job(_remove, path + ".part")
            raise
        await self._hass.async_add_executor_job(handle.close)
        if size == 0:
            await self._hass.async_add_executor_job(_remove, path + ".part")
            raise CameraError("no_recording", "the recording is empty")
        await self._hass.async_add_executor_job(_rename, path + ".part", path)

    async def async_shutdown(self) -> None:
        for handle in self._siren_offs.values():
            handle.cancel()
        self._siren_offs.clear()
        for _asked, task in self._clips.values():
            if not task.done():
                task.cancel()
        self._clips.clear()
        if self._clip_dir is not None:
            import shutil

            directory, self._clip_dir = self._clip_dir, None
            await self._hass.async_add_executor_job(lambda: shutil.rmtree(directory, ignore_errors=True))


def _note_failure(task: asyncio.Task[Any]) -> None:
    """Reads a download's failure, so one nobody waited for is not logged as
    never retrieved."""
    if not task.cancelled() and (err := task.exception()) is not None:
        _LOGGER.debug("Camera clip download failed: %s", err)


def _remove(path: str) -> None:
    import os

    try:
        os.remove(path)
    except OSError:
        pass


def _rename(source: str, target: str) -> None:
    import os

    os.replace(source, target)


# ── a check for an admin, from the websocket ──────────────────────────


def async_register_clip_check(hass: Any) -> None:
    """``wrist_assistant/camera_clip_check``: runs each step of
    ``camera_clip`` for a camera and a moment and says where it stops. Admin
    only; it changes nothing but the clip cache."""
    import voluptuous as vol
    from homeassistant.components import websocket_api

    @websocket_api.require_admin
    @websocket_api.websocket_command(
        {
            vol.Required("type"): "wrist_assistant/camera_clip_check",
            vol.Required("entity_id"): str,
            vol.Required("at"): vol.Coerce(float),
            vol.Optional("download", default=False): bool,
        }
    )
    @websocket_api.async_response
    async def ws_clip_check(hass: Any, connection: Any, msg: dict[str, Any]) -> None:
        steps: dict[str, Any] = {}
        controls = None
        for entry in hass.config_entries.async_entries("wrist_assistant"):
            controls = getattr(getattr(entry, "runtime_data", None), "camera_controls", None) or controls
        if controls is None:
            connection.send_result(msg["id"], {"stop": "not_loaded"})
            return
        entity_id, at = msg["entity_id"], msg["at"]
        try:
            steps["media_source"] = "media_source" in hass.config.components
            found = controls._reolink(entity_id)
            steps["reolink"] = None if found is None else {"entry": found[1], "channel": found[2]}
            if found is None:
                raise CameraError("not_supported", "no Reolink channel")
            host, entry_id, channel = found
            steps["replay"] = bool(host.api.supported(channel, "replay"))
            steps["hdd"] = bool(host.api.hdd_info)
            steps["recordings"] = controls.recordings(entity_id)
            zone = controls._zone(host)
            moment = datetime.fromtimestamp(at, zone)
            steps["zone"] = str(zone)
            steps["moment"] = moment.isoformat()
            files: list[tuple[str, float, float]] = []
            names = await controls._async_day_files(entry_id, channel, moment)
            steps["day_files"] = len(names)
            steps["first_files"] = names[:2]
            for identifier in names:
                times = file_times(identifier, zone)
                if times is not None:
                    files.append((identifier, *times))
            steps["timed_files"] = len(files)
            picked = pick_file(files, at)
            steps["picked"] = picked
            if picked is None:
                raise CameraError("no_recording", "no recording holds that moment")
            steps["resolved"] = list(await controls._async_resolve(picked[0]))
            if msg["download"]:
                started = time.monotonic()
                path = await controls.async_clip_file(picked[0])
                steps["download_s"] = round(time.monotonic() - started, 1)
                steps["bytes"] = await hass.async_add_executor_job(os.path.getsize, path)
            steps["stop"] = None
        except CameraError as err:
            steps["stop"] = f"{err.code}: {err}"
        except Exception as err:  # noqa: BLE001
            steps["stop"] = f"{type(err).__name__}: {err}"
        connection.send_result(msg["id"], steps)

    websocket_api.async_register_command(hass, ws_clip_check)
