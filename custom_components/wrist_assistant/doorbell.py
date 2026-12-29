"""Doorbell: a ring sends a person's devices the live door camera.

The app's Ring tab (app repo ``docs/doorbell_plan_2026-12.md``). A doorbell is
a device with a camera and a ring entity: an ``event`` entity of device class
``doorbell``, or a binary sensor named for a visitor or a ring (Reolink's
``visitor``; binary sensors have no doorbell class). Everything else comes
from the same device and its area: the light the alert's button works, the doorbell's own quick reply messages, and whether its camera
can talk (Home Assistant's two-way audio, a Labs feature in 2026.11, which
needs WebRTC and the camera's integration to say so). The lock its Unlock
works is the one of that very door or none (:func:`pick_lock`).

A person turns the alerts on per doorbell with ``doorbell_set``. Like Tell me
when, the alert belongs to the person (their user key) and goes to the device
that turned it on last, routed as the test notification is
(:func:`tell_me_when.route_targets`). A ring sends a time-sensitive push with
the camera's picture (and its live stream on a tap), Unlock and Light as
buttons, the Doorbell Tone sound and ``wa_doorbell`` naming the camera, which
makes the iPhone open its doorbell view and the watch its Ring page. One ring
alert per doorbell per ``RING_GAP_S``: a button pressed twice is one visitor.

Talk. The iPhone talks live over WebRTC: its offer carries a microphone
track, and go2rtc sends it on to the camera's speaker, so it needs nothing
here beyond ``talk`` in the reply. The watch has no WebRTC: it records a clip,
uploads it with ``audio_upload`` and asks ``doorbell_say``, which tells go2rtc
to play that file on the camera (``POST /api/streams?dst=...&src=...``).

Home Assistant's two-way audio says yes for every WebRTC camera: it never
asks the camera. A stream through a Reolink NVR, say, carries no talk-back
line at all. So ``talk`` is true only when go2rtc's probe of the camera's
stream shows one (an audio media the camera takes, :func:`has_backchannel`),
asked at most once per ``TALK_CHECK_S`` per camera.

``say`` is wider: the doorbell can play a clip. With live talk it plays
through go2rtc; without, a Reolink camera may still take one over Reolink's
own protocol, as the Reolink app talks through an NVR (:mod:`.reolink_talk`).
So a Reolink doorbell behind an NVR has ``say`` and not ``talk``: the watch
and the iPhone record a clip and send it.
"""

from __future__ import annotations

import asyncio
import logging
import re
import secrets as _secrets
import time
from collections.abc import Awaitable, Callable, Collection, Iterable, Mapping
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

STORE_KEY = f"{DOMAIN}.doorbells"
STORE_VERSION = 1
SAVE_DELAY_S = 1.0

# How long a camera's talk-back probe holds: a yes, and a no or a failure.
TALK_CHECK_S = 6 * 3600.0
TALK_RETRY_S = 300.0

# One alert per doorbell in this many seconds.
RING_GAP_S = 20.0
# Doorbells one person may have alerts for, and the home in all.
PER_USER = 8
PER_HOME = 64
# Quick replies the reply carries, and the longest one.
MAX_REPLIES = 12
MAX_REPLY_CHARS = 80

TITLE_FALLBACK = "Doorbell"
RING_BODY = "Someone is at the door"
TEST_BODY = "Test ring. This is what a ring looks like."
RING_SOUND = "Doorbell-Tone.caf"
# How long a request waits on the first Reolink speaker check (an NVR login).
SAY_WAIT_S = 8.0
# The most cameras checked for a speaker in one home.
CAMERA_TALK_MAX = 32
RING_LEVEL = "time-sensitive"

# A binary sensor is a ring when its registry key or object id says so.
_RING_KEYS = frozenset({"visitor", "doorbell", "ding", "ring", "ringing", "doorbell_press"})
_RING_SUFFIXES = ("_visitor", "_doorbell", "_ding", "_ringing", "_ring", "_doorbell_press", "_button_pressed")
# Event types of a doorbell event entity that mean a ring.
_RING_EVENTS = frozenset({"ring", "pressed", "press", "ding", "doorbell"})
# The quick reply select of a doorbell (Reolink).
_REPLY_KEYS = frozenset({"play_quick_reply_message"})
# Words that make one light of several in a room the doorbell's.
_LIGHT_WORDS = ("porch", "front", "entry", "entrance", "door", "outdoor", "outside", "stoop")
# Words of a name that say nothing about which door it is.
_NO_PLACE = frozenset(
    {
        "door", "doors", "lock", "locks", "smart", "deadbolt", "bolt", "latch", "keypad", "the",
        "doorbell", "bell", "camera", "cam", "video", "ring",
    }
)
_SAME_PLACE = {
    "entry": "front", "entrance": "front", "entryway": "front", "foyer": "front", "main": "front", "rear": "back",
    "hallway": "hall",
}
# Places with a door of their own that is not the front door, and rooms.
_ELSEWHERE = frozenset(
    {
        "back", "backyard", "side", "garage", "shed", "gate", "garden", "yard", "patio", "deck", "pool", "lawn", "terrace",
        "balcony", "basement", "cellar", "barn", "coop", "cabin", "cottage", "guest", "studio", "shop", "workshop",
        "apartment", "car", "driveway",
    }
)
_PLACES = _ELSEWHERE | {
    "front", "hall", "kitchen", "office", "laundry", "mudroom", "bedroom", "bathroom", "closet", "attic", "cabinet", "safe",
    "mailbox", "upstairs", "downstairs", "left", "right", "north", "south", "east", "west",
}
_WORD = re.compile(r"[^\W_]+")
_SKIP_STATES = frozenset({"unknown", "unavailable", "none", ""})
# A clip file name as audio_upload makes it.
_CLIP_NAME = re.compile(r"^[A-Za-z0-9_-]{8,80}\.(m4a|aac|mp3|wav|caf|ogg|opus)$")


class DoorbellError(Exception):
    """A doorbell op refused: ``code`` is what the app reads."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def domain_of(entity_id: str) -> str:
    return entity_id.split(".", 1)[0]


def is_ring_entity(entity_id: str, translation_key: str | None, device_class: str | None) -> bool:
    """Whether an entity is a doorbell's ring."""
    domain = domain_of(entity_id)
    if domain == "event":
        return device_class == "doorbell"
    if domain != "binary_sensor":
        return False
    if translation_key and translation_key.lower() in _RING_KEYS:
        return True
    object_id = entity_id.split(".", 1)[1].lower()
    return object_id.endswith(_RING_SUFFIXES)


def ring_started(entity_id: str, old: Any, new: Any) -> bool:
    """Whether a state change is a ring: a doorbell event that fired (its
    state is the time it fired) with a ring's event type, or a ring sensor
    that went from off to on. ``old`` and ``new`` are states or None."""
    if new is None:
        return False
    new_state = str(getattr(new, "state", "") or "").lower()
    if new_state in _SKIP_STATES:
        return False
    old_state = str(getattr(old, "state", "") or "").lower() if old is not None else ""
    if domain_of(entity_id) == "event":
        if old_state == new_state or old_state in ("unavailable",):
            return False
        event_type = (getattr(new, "attributes", None) or {}).get("event_type")
        return event_type is None or str(event_type).lower() in _RING_EVENTS
    return old_state == "off" and new_state == "on"


def pick_light(candidates: Iterable[tuple[str, str]]) -> str | None:
    """The doorbell's light among a room's: the only one, else the only one
    named for a porch or a door. ``candidates`` are (entity_id, name)."""
    found = sorted(candidates)
    if len(found) == 1:
        return found[0][0]
    named = [entity_id for entity_id, name in found if any(word in (name or "").lower() for word in _LIGHT_WORDS)]
    return named[0] if len(named) == 1 else None


def _words(name: str) -> set[str]:
    return set(_WORD.findall((name or "").lower()))


def _which(name: str) -> frozenset[str]:
    """The words of a name that tell which door it is: ``front`` of "Front
    Door Lock" and of "Main Entrance", nothing of "Doorbell"."""
    return frozenset(_SAME_PLACE.get(word, word) for word in _words(name) - _NO_PLACE)


def pick_lock(
    names: Iterable[str],
    area: str,
    own: Iterable[tuple[str, str]],
    home: Iterable[tuple[str, str, bool]],
    in_area: Collection[str],
) -> str | None:
    """The lock of the door a doorbell hangs at, or None: a wrong one would
    open another door to whoever rings.

    ``names`` are the doorbell's, the best first, and ``area`` its area's.
    ``own`` are the locks of its device as (entity_id, name), ``home`` all as
    (entity_id, name, whether it answers), ``in_area`` the ids in its area.

    In this order:

    * the one of its own device; of several the one with its name;
    * the one with its name. A doorbell that has no name but Doorbell is the
      front door's, unless its area is another place (a garage, a back yard);
    * the only lock of its area, when that is called a door and names no other
      place than the doorbell or its area does: "Front Door" or "Door Lock",
      never "Shed".

    Where several are as good, none."""
    names = [name for name in names if name]
    own, home = sorted(own), sorted(home)
    if len(own) == 1:
        return own[0][0]
    area_places = _which(area) & _PLACES
    elsewhere = bool(area_places & _ELSEWHERE) and "front" not in area_places
    which = [_which(name) for name in names]
    said = next((words & _PLACES for words in which if words & _PLACES), frozenset())
    if not said and not elsewhere and any(not words and _words(name) & {"doorbell", "bell"} for name, words in zip(names, which)):
        said = frozenset({"front"})
        which.append(said)
    called = {words for words in which if words and words & _PLACES in (said, frozenset())}
    literal = {frozenset(_words(name) - _NO_PLACE) for name, words in zip(names, which) if words in called}

    locks = [(entity_id, name, True) for entity_id, name in own] or home
    twins = [lock for lock in locks if frozenset(_words(lock[1]) - _NO_PLACE) in literal]
    if len(twins) > 1:
        # One lock under two integrations: the entity that answers.
        twins = [lock for lock in twins if lock[2]] or twins
    named = (
        twins
        or [lock for lock in locks if _which(lock[1]) in called]
        or [lock for lock in locks if said and _which(lock[1]) & _PLACES == said]
    )
    if named or own:
        if len(named) > 1:
            named = [lock for lock in named if lock[0] in in_area]
        return named[0][0] if len(named) == 1 else None
    near = [lock for lock in home if lock[0] in in_area]
    if len(near) != 1:
        return None
    entity_id, name, _answers = near[0]
    lock_words = _which(name)
    places = lock_words & _PLACES
    if not places <= (said or area_places | (frozenset() if elsewhere else {"front"})):
        return None
    is_door = bool(_words(name) & {"door", "doors"}) or "front" in places
    if is_door and (places or not lock_words):
        return entity_id
    return entity_id if any(lock_words & words for words in which) else None


def pick_porch(candidates: Iterable[tuple[str, str]]) -> str | None:
    """With no room to go by: the home's only light named for a porch."""
    found = sorted(entity_id for entity_id, name in candidates if "porch" in (name or "").lower())
    return found[0] if len(found) == 1 else None


def clean_replies(options: Any) -> list[str]:
    """A quick reply select's messages, without its off choice."""
    if not isinstance(options, (list, tuple)):
        return []
    replies: list[str] = []
    for option in options:
        if not isinstance(option, str):
            continue
        text = option.strip()
        if not text or text.lower() in ("off", "none") or len(text) > MAX_REPLY_CHARS or text in replies:
            continue
        replies.append(text)
    return replies[:MAX_REPLIES]


def user_key(owner: str, user_id: str | None) -> str:
    return user_id if user_id else f"device:{owner}"


def clip_ok(filename: Any) -> bool:
    return isinstance(filename, str) and _CLIP_NAME.match(filename) is not None


def has_backchannel(probe: Any) -> bool:
    """Whether a go2rtc stream probe shows a talk-back line.

    The probe lists each producer's medias as ``"kind, direction, codecs"``.
    A camera's talk-back is an audio media it takes, ``sendonly`` from the
    stream's side (go2rtc's word for what a consumer may send).
    """
    if not isinstance(probe, Mapping):
        return False
    for producer in probe.get("producers") or []:
        if not isinstance(producer, Mapping):
            continue
        for media in producer.get("medias") or []:
            parts = [part.strip().lower() for part in str(media).split(",")]
            if len(parts) >= 2 and parts[0] == "audio" and parts[1] == "sendonly":
                return True
    return False


class Doorbells:
    """The doorbell alerts of a home, their ring listener and the ops."""

    def __init__(
        self,
        hass: HomeAssistant,
        *,
        push: Callable[..., Any] | None = None,
        secrets: Callable[[], Mapping[str, Any] | None] | None = None,
        now: Callable[[], float] = time.time,
        probe: Callable[[str], Awaitable[bool | None]] | None = None,
        reolink: Any = None,
    ) -> None:
        self._hass = hass
        # Clips over Reolink's own protocol (tests stub it).
        if reolink is None:
            from .reolink_talk import ReolinkTalk

            reolink = ReolinkTalk(hass)
        self._reolink = reolink
        # Camera entity id to (takes a Reolink clip, checked at).
        self._say_checks: dict[str, tuple[bool, float]] = {}
        self._say_asking: dict[str, asyncio.Task[bool]] = {}
        # Asks go2rtc whether a camera has a talk-back line (tests stub it).
        self._probe = probe
        # Camera entity id to (talks, checked at) from go2rtc's probe.
        self._talk_checks: dict[str, tuple[bool, float]] = {}
        self._store: Store[dict[str, Any]] = Store(hass, STORE_VERSION, STORE_KEY)
        # id -> {"id", "ring", "camera", "owner", "user_id"}
        self._subs: dict[str, dict[str, Any]] = {}
        self._unsub_track: Callable[[], None] | None = None
        self._tracked: frozenset[str] = frozenset()
        self._last_ring: dict[str, float] = {}
        self._push = push
        self._secrets = secrets
        self._now = now
        self._started = False

    # MARK: Load, start, stop

    async def async_load(self) -> None:
        data = await self._store.async_load()
        subs = (data or {}).get("subs") if isinstance(data, dict) else None
        if isinstance(subs, list):
            for raw in subs:
                sub = self._valid(raw)
                if sub is not None:
                    self._subs[sub["id"]] = sub

    @staticmethod
    def _valid(raw: Any) -> dict[str, Any] | None:
        if not isinstance(raw, dict):
            return None
        sub_id, ring, camera, owner = raw.get("id"), raw.get("ring"), raw.get("camera"), raw.get("owner")
        if not all(isinstance(value, str) and value for value in (sub_id, ring, camera, owner)):
            return None
        if not camera.startswith("camera.") or "." not in ring:
            return None
        user_id = raw.get("user_id")
        return {
            "id": sub_id,
            "ring": ring,
            "camera": camera,
            "owner": owner,
            "user_id": user_id if isinstance(user_id, str) and user_id else None,
        }

    async def async_start(self) -> None:
        self._started = True
        self._retrack()

    async def async_shutdown(self) -> None:
        self._started = False
        if self._unsub_track is not None:
            self._unsub_track()
            self._unsub_track = None
        self._tracked = frozenset()
        await self._store.async_save(self._serialize())
        try:
            await self._reolink.async_shutdown()
        except Exception as err:  # noqa: BLE001
            _LOGGER.debug("Reolink talk shutdown: %s", err)

    def _serialize(self) -> dict[str, Any]:
        return {"subs": sorted(self._subs.values(), key=lambda sub: sub["id"])}

    def _save_later(self) -> None:
        self._store.async_delay_save(self._serialize, SAVE_DELAY_S)

    def _retrack(self) -> None:
        if not self._started:
            return
        wanted = frozenset(sub["ring"] for sub in self._subs.values())
        if wanted == self._tracked:
            return
        if self._unsub_track is not None:
            self._unsub_track()
            self._unsub_track = None
        self._tracked = wanted
        if not wanted:
            return
        from homeassistant.helpers.event import async_track_state_change_event

        @callback
        def handle(event: Any) -> None:
            data = event.data
            self.on_state(data["entity_id"], data.get("old_state"), data.get("new_state"))

        self._unsub_track = async_track_state_change_event(self._hass, sorted(wanted), handle)

    # MARK: Who has it on

    def subs_for(self, owner: str, user_id: str | None) -> dict[str, dict[str, Any]]:
        """This person's alerts, by ring entity."""
        key = user_key(owner, user_id)
        return {sub["ring"]: sub for sub in self._subs.values() if user_key(sub["owner"], sub["user_id"]) == key}

    def drop_owner(self, owner: str) -> int:
        """A forgotten device: its alerts go when they belong to no user."""
        gone = [sub_id for sub_id, sub in self._subs.items() if sub["owner"] == owner and not sub["user_id"]]
        for sub_id in gone:
            del self._subs[sub_id]
        if gone:
            self._save_later()
            self._retrack()
        return len(gone)

    def drop_user(self, user_id: str) -> int:
        gone = [sub_id for sub_id, sub in self._subs.items() if sub["user_id"] == user_id]
        for sub_id in gone:
            del self._subs[sub_id]
        if gone:
            self._save_later()
            self._retrack()
        return len(gone)

    # MARK: The ring

    @callback
    def on_state(self, entity_id: str, old: Any, new: Any) -> None:
        if not ring_started(entity_id, old, new):
            return
        now = self._now()
        if now - self._last_ring.get(entity_id, 0.0) < RING_GAP_S:
            return
        self._last_ring[entity_id] = now
        for sub in [sub for sub in self._subs.values() if sub["ring"] == entity_id]:
            self._hass.async_create_task(self._ring(sub, test=False), name="wrist_assistant_doorbell_ring")

    async def _ring(self, sub: dict[str, Any], *, test: bool) -> bool:
        from .tell_me_when import route_targets

        secrets = self._secrets() if self._secrets is not None else self._hass_secrets()
        targets = route_targets(secrets, sub["owner"], sub["user_id"]) if secrets is not None else []
        if not targets:
            _LOGGER.info("No device to send the doorbell ring of %s to", sub["ring"])
            return False
        found = self.find(sub["camera"])
        title = (found.get("name") if found else None) or TITLE_FALLBACK
        actions = [{"entity_id": entity_id} for entity_id in (found or {}).get("buttons", [])]
        extra = {
            "priority": RING_LEVEL,
            "tag": f"doorbell_{sub['ring']}",
            "group": "doorbell",
            "wa_doorbell": sub["camera"],
        }
        if found and (
            (found.get("talk") and self._held_talk(sub["camera"])) or self._held_say(sub["camera"])
        ):
            extra["wa_doorbell_talk"] = True
        push = self._push or self._hass_push
        try:
            return bool(
                await push(
                    title=title,
                    message=TEST_BODY if test else RING_BODY,
                    camera=sub["camera"],
                    actions=actions,
                    extra=extra,
                    targets=targets,
                )
            )
        except Exception:
            _LOGGER.warning("Could not send the doorbell ring of %s", sub["ring"], exc_info=True)
            return False

    def _hass_secrets(self) -> Mapping[str, Any] | None:
        data = self._hass.data.get(DOMAIN)
        store = getattr(data, "widget_secret_store", None)
        return store.all_entries if store is not None else None

    async def _hass_push(
        self,
        *,
        title: str,
        message: str,
        camera: str,
        actions: list[dict[str, Any]],
        extra: dict[str, Any],
        targets: list[str],
    ) -> bool:
        from homeassistant.exceptions import HomeAssistantError

        from . import _deliver_push, enrich_actions

        data = self._hass.data.get(DOMAIN)
        if data is None:
            return False
        try:
            result = await _deliver_push(
                self._hass,
                data,
                title=title,
                message=message,
                image_source=camera,
                enriched_actions=enrich_actions(self._hass, actions) or None,
                extra_data=extra,
                sound=RING_SOUND,
                push_type="alert",
                target_watch_ids=list(targets),
            )
        except HomeAssistantError as err:
            _LOGGER.warning("Could not send the doorbell ring for %s: %s", camera, err)
            return False
        return bool(result.get("sent"))

    # MARK: Finding a doorbell's parts

    def find(self, entity_id: str) -> dict[str, Any] | None:
        """A doorbell from any of its entities: ``{name, camera, cameras,
        ring, lock?, light?, replies?, talk, buttons}``, or None when the
        entity's device has no camera and ring."""
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        entities = er.async_get(self._hass)
        entry = entities.async_get(entity_id)
        if entry is None or not entry.device_id:
            return None
        device = dr.async_get(self._hass).async_get(entry.device_id)
        if device is None:
            return None
        siblings = [
            item
            for item in er.async_entries_for_device(entities, device.id)
            if item.disabled_by is None and self._hass.states.get(item.entity_id) is not None
        ]
        rings = sorted(
            item.entity_id
            for item in siblings
            if is_ring_entity(item.entity_id, item.translation_key, self._device_class(item))
        )
        cameras = sorted(item.entity_id for item in siblings if domain_of(item.entity_id) == "camera")
        if not rings or not cameras:
            return None
        camera = entity_id if entity_id in cameras else cameras[0]
        found: dict[str, Any] = {
            "name": (device.name_by_user or device.name or "").strip() or TITLE_FALLBACK,
            "camera": camera,
            "cameras": cameras,
            "ring": rings[0],
            "talk": self._talks(camera),
        }
        lock = pick_lock(
            [(device.name_by_user or device.name or "").strip(), self._name(camera)],
            self._area_name(entry, device),
            [(item.entity_id, self._name(item.entity_id)) for item in siblings if domain_of(item.entity_id) == "lock"],
            [
                (state.entity_id, self._name(state.entity_id), state.state not in ("unavailable", "unknown"))
                for state in self._hass.states.async_all("lock")
            ],
            {entity_id for entity_id, _name in self._area_entities(entry, device, "lock")},
        )
        if lock:
            found["lock"] = lock
        lights = sorted(item.entity_id for item in siblings if domain_of(item.entity_id) == "light")
        light = lights[0] if lights else self._light_in_area(entry, device)
        if light is None:
            light = pick_porch(self._home_entities("light"))
        if light:
            found["light"] = light
        for item in siblings:
            if domain_of(item.entity_id) == "select" and (item.translation_key or "") in _REPLY_KEYS:
                state = self._hass.states.get(item.entity_id)
                replies = clean_replies(state.attributes.get("options") if state is not None else None)
                if replies:
                    found["replies"] = {"entity_id": item.entity_id, "options": replies}
                break
        found["buttons"] = [entity for entity in (found.get("lock"), found.get("light")) if entity]
        return found

    def _device_class(self, item: Any) -> str | None:
        state = self._hass.states.get(item.entity_id)
        if state is not None and state.attributes.get("device_class"):
            return state.attributes.get("device_class")
        return item.device_class or item.original_device_class

    def _area_id(self, entry: Any, device: Any) -> str | None:
        from homeassistant.helpers import device_registry as dr

        from .device_lookup import effective_area_id

        return entry.area_id or effective_area_id(dr.async_get(self._hass), device)

    def _area_entities(self, entry: Any, device: Any, domain_name: str) -> list[tuple[str, str]]:
        from homeassistant.helpers import device_registry as dr
        from homeassistant.helpers import entity_registry as er

        area_id = self._area_id(entry, device)
        if not area_id:
            return []
        entities = er.async_get(self._hass)
        in_area: dict[str, Any] = {item.entity_id: item for item in er.async_entries_for_area(entities, area_id)}
        for other in dr.async_entries_for_area(dr.async_get(self._hass), area_id):
            for item in er.async_entries_for_device(entities, other.id):
                if item.area_id in (None, area_id):
                    in_area.setdefault(item.entity_id, item)
        found: list[tuple[str, str]] = []
        for item in in_area.values():
            if domain_of(item.entity_id) != domain_name or item.disabled_by is not None:
                continue
            state = self._hass.states.get(item.entity_id)
            if state is None:
                continue
            found.append((item.entity_id, str(state.attributes.get("friendly_name") or item.entity_id)))
        return found

    def _name(self, entity_id: str) -> str:
        state = self._hass.states.get(entity_id)
        return str((state.attributes.get("friendly_name") if state is not None else None) or entity_id.split(".", 1)[1])

    def _area_name(self, entry: Any, device: Any) -> str:
        from homeassistant.helpers import area_registry as ar

        area_id = self._area_id(entry, device)
        area = ar.async_get(self._hass).async_get_area(area_id) if area_id else None
        return str(area.name) if area is not None else ""

    def _light_in_area(self, entry: Any, device: Any) -> str | None:
        return pick_light(self._area_entities(entry, device, "light"))

    def _home_entities(self, domain_name: str) -> list[tuple[str, str]]:
        """Every entity of a domain that is not unavailable, with its name."""
        return [
            (state.entity_id, str(state.attributes.get("friendly_name") or state.entity_id))
            for state in self._hass.states.async_all(domain_name)
            if state.state not in ("unavailable", "unknown")
        ]

    def _talks(self, camera_entity_id: str) -> bool:
        from .camera_webrtc import get_camera

        try:
            camera = get_camera(self._hass, camera_entity_id)
            capabilities = getattr(camera, "camera_capabilities", None)
            return bool(getattr(capabilities, "two_way_audio", False))
        except Exception:  # noqa: BLE001 (no talk when the camera cannot say)
            return False

    def all_doorbells(self) -> list[dict[str, Any]]:
        """Every doorbell of the home, one per device."""
        from homeassistant.helpers import entity_registry as er

        entities = er.async_get(self._hass)
        seen: set[str] = set()
        doorbells: list[dict[str, Any]] = []
        for item in list(entities.entities.values()):
            if item.disabled_by is not None or not item.device_id or item.device_id in seen:
                continue
            if not is_ring_entity(item.entity_id, item.translation_key, self._device_class(item)):
                continue
            seen.add(item.device_id)
            found = self.find(item.entity_id)
            if found is not None:
                doorbells.append(found)
        return sorted(doorbells, key=lambda found: found["camera"])

    # MARK: Ops

    async def _user(self, user_id: str | None) -> Any:
        if user_id is None:
            return None
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise DoorbellError("not_permitted", "this user may not use the doorbell")
        return user

    @staticmethod
    def _may(user: Any, entity_id: str, policy: str) -> bool:
        return user is None or user.permissions.check_entity(entity_id, policy)

    async def _found_for(self, entity_id: Any, user_id: str | None, policy: str) -> tuple[dict[str, Any], Any]:
        if not isinstance(entity_id, str) or "." not in entity_id:
            raise DoorbellError("invalid", "entity_id is required")
        if self._hass.states.get(entity_id) is None:
            raise DoorbellError("not_found", "no such entity")
        user = await self._user(user_id)
        if not self._may(user, entity_id, policy):
            raise DoorbellError("not_permitted", "this user may not use that camera")
        found = self.find(entity_id)
        if found is None:
            raise DoorbellError("not_a_doorbell", "this device has no camera and ring")
        if not self._may(user, found["ring"], policy):
            raise DoorbellError("not_permitted", "this user may not read the doorbell's ring")
        return found, user

    # MARK: Talk

    def _held_talk(self, camera: str) -> bool:
        """The last probe's answer, without asking again (a ring is not kept waiting)."""
        held = self._talk_checks.get(camera)
        return bool(held and held[0])

    async def _talk(self, found: dict[str, Any], camera: str) -> bool:
        """Whether the camera really takes sound: Home Assistant says it can
        and go2rtc's probe shows a talk-back line."""
        if not found.get("talk"):
            return False
        held = self._talk_checks.get(camera)
        now = self._now()
        if held is not None:
            talks, at = held
            if now - at < (TALK_CHECK_S if talks else TALK_RETRY_S):
                return talks
        try:
            probed = await (self._probe(camera) if self._probe else probe_talk(self._hass, camera))
        except Exception as err:  # noqa: BLE001 (no talk when go2rtc cannot say)
            _LOGGER.debug("talk-back probe of %s failed: %s", camera, err)
            probed = None
        talks = probed is True
        self._talk_checks[camera] = (talks, now)
        return talks

    def _held_say(self, camera: str) -> bool:
        held = self._say_checks.get(camera)
        return bool(held and held[0])

    async def _reolink_says(self, camera: str, *, wait: float = SAY_WAIT_S) -> bool:
        """Whether a Reolink camera's speaker takes a clip over Reolink's own
        protocol, held as the go2rtc probe is. The first check logs in to
        the NVR, which can be slow: past ``wait`` it goes on in the
        background and this answers with what was held."""
        held = self._say_checks.get(camera)
        now = self._now()
        if held is not None:
            says, at = held
            if now - at < (TALK_CHECK_S if says else TALK_RETRY_S):
                return says
        task = self._say_asking.get(camera)
        if task is None:
            task = asyncio.ensure_future(self._ask_reolink(camera, now))
            self._say_asking[camera] = task
        try:
            return await asyncio.wait_for(asyncio.shield(task), wait)
        except TimeoutError:
            return bool(held and held[0])

    async def _ask_reolink(self, camera: str, now: float) -> bool:
        try:
            says = bool(await self._reolink.can_talk(camera))
        except Exception as err:  # noqa: BLE001 (no clip when the camera cannot say)
            _LOGGER.debug("Reolink talk check of %s failed: %s", camera, err)
            says = False
        finally:
            self._say_asking.pop(camera, None)
        self._say_checks[camera] = (says, now)
        return says

    async def _with_talk(self, found: dict[str, Any], camera: str) -> dict[str, Any]:
        talk = await self._talk(found, camera)
        say = talk or await self._reolink_says(camera)
        return {**found, "talk": talk, "say": say}

    def _view(self, found: dict[str, Any], user: Any, subs: dict[str, dict[str, Any]], *, from_camera: str | None = None) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ

        view: dict[str, Any] = {
            "name": found["name"],
            "camera": from_camera if from_camera in found["cameras"] else found["camera"],
            "cameras": found["cameras"],
            "ring": found["ring"],
            "talk": found["talk"],
            "say": bool(found.get("say", found["talk"])),
            "on": found["ring"] in subs,
        }
        for key in ("lock", "light"):
            if found.get(key) and self._may(user, found[key], POLICY_READ):
                view[key] = found[key]
                state = self._hass.states.get(found[key])
                if state is not None and state.attributes.get("friendly_name"):
                    view[f"{key}_name"] = str(state.attributes["friendly_name"])
        replies = found.get("replies")
        if replies and self._may(user, replies["entity_id"], POLICY_CONTROL):
            view["replies"] = replies
        return view

    async def async_list(self, owner: str, user_id: str | None) -> list[dict[str, Any]]:
        from homeassistant.auth.permissions.const import POLICY_READ

        user = await self._user(user_id)
        subs = self.subs_for(owner, user_id)
        return [
            self._view(await self._with_talk(found, found["camera"]), user, subs)
            for found in self.all_doorbells()
            if self._may(user, found["camera"], POLICY_READ) and self._may(user, found["ring"], POLICY_READ)
        ]

    async def async_get(self, owner: str, user_id: str | None, entity_id: Any) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_READ

        found, user = await self._found_for(entity_id, user_id, POLICY_READ)
        camera = entity_id if entity_id in found["cameras"] else found["camera"]
        found = await self._with_talk(found, camera)
        return self._view(found, user, self.subs_for(owner, user_id), from_camera=entity_id)

    async def async_set(self, owner: str, user_id: str | None, entity_id: Any, on: Any) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_READ

        if not isinstance(on, bool):
            raise DoorbellError("invalid", "on must be true or false")
        found, user = await self._found_for(entity_id, user_id, POLICY_READ)
        mine = self.subs_for(owner, user_id)
        sub = mine.get(found["ring"])
        camera = entity_id if entity_id in found["cameras"] else found["camera"]
        if on:
            if sub is None:
                if len(mine) >= PER_USER:
                    raise DoorbellError("too_many", f"at most {PER_USER} doorbells for one person")
                if len(self._subs) >= PER_HOME:
                    raise DoorbellError("too_many", f"at most {PER_HOME} doorbell alerts in a home")
                sub_id = _secrets.token_hex(6)
                self._subs[sub_id] = {
                    "id": sub_id,
                    "ring": found["ring"],
                    "camera": camera,
                    "owner": owner,
                    "user_id": user_id,
                }
            else:
                # The device that turned it on last gets the ring.
                sub["owner"] = owner
                sub["camera"] = camera
        elif sub is not None:
            del self._subs[sub["id"]]
        self._save_later()
        self._retrack()
        found = await self._with_talk(found, camera)
        return self._view(found, user, self.subs_for(owner, user_id), from_camera=entity_id)

    async def async_test(self, owner: str, user_id: str | None, entity_id: Any) -> bool:
        from homeassistant.auth.permissions.const import POLICY_READ

        found, _user = await self._found_for(entity_id, user_id, POLICY_READ)
        camera = entity_id if entity_id in found["cameras"] else found["camera"]
        sub = {"id": "test", "ring": found["ring"], "camera": camera, "owner": owner, "user_id": user_id}
        return await self._ring(sub, test=True)

    async def async_say(self, user_id: str | None, entity_id: Any, filename: Any) -> None:
        """Play an uploaded clip on the doorbell's speaker: through go2rtc when
        the stream has a talk-back line, else over Reolink's own protocol,
        which answers at once and plays in the background."""
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        found, _user = await self._found_for(entity_id, user_id, POLICY_CONTROL)
        if not clip_ok(filename):
            raise DoorbellError("invalid", "filename must be a clip audio_upload made")
        camera = entity_id if entity_id in found["cameras"] else found["camera"]
        live = await self._talk(found, camera)
        if not live and not await self._reolink_says(camera, wait=25.0):
            raise DoorbellError("no_talk", "this doorbell has no speaker Home Assistant can reach")

        await self._play(camera, filename, live=live)

    async def _play(self, camera: str, filename: str, *, live: bool) -> None:
        from .audio_upload import clips_dir

        path = clips_dir(self._hass) / filename
        exists = await self._hass.async_add_executor_job(path.is_file)
        if not exists:
            raise DoorbellError("not_found", "no such clip")
        if live:
            await play_clip(self._hass, camera, str(path))
            return
        self._hass.async_create_task(self._speak(camera, str(path)))

    async def _speak(self, camera: str, path: str) -> None:
        try:
            await self._reolink.play(camera, path)
        except Exception as err:  # noqa: BLE001 (the op already answered)
            _LOGGER.warning("The camera %s did not play a clip: %s", camera, err)

    # MARK: Any camera with a speaker

    def _speaker_candidates(self) -> list[str]:
        """Cameras that may have a speaker: Home Assistant's two-way audio
        flag, or a Reolink camera (checked over its own protocol)."""
        cameras = []
        for state in self._hass.states.async_all("camera"):
            if state.state in ("unavailable", "unknown"):
                continue
            camera = state.entity_id
            if self._talks(camera) or self._reolink.is_reolink(camera):
                cameras.append(camera)
        return cameras[:CAMERA_TALK_MAX]

    async def _camera_says(self, camera: str, *, wait: float = SAY_WAIT_S) -> tuple[bool, bool]:
        """(live talk, takes a clip) for any camera."""
        live = await self._talk({"talk": self._talks(camera)}, camera)
        if live:
            return True, True
        return False, await self._reolink_says(camera, wait=wait)

    async def async_camera_talk_list(self, user_id: str | None) -> dict[str, Any]:
        """The cameras this person may read whose speaker takes a clip.
        ``pending`` while a first check still runs: ask again in a while."""
        from homeassistant.auth.permissions.const import POLICY_READ

        user = await self._user(user_id)
        cameras = [camera for camera in self._speaker_candidates() if self._may(user, camera, POLICY_READ)]
        answers = await asyncio.gather(*(self._camera_says(camera) for camera in cameras))
        return {
            "cameras": [camera for camera, (_live, says) in zip(cameras, answers, strict=True) if says],
            "pending": any(camera in self._say_asking for camera in cameras),
        }

    async def async_camera_say(self, user_id: str | None, entity_id: Any, filename: Any) -> None:
        """Play an uploaded clip on any camera's speaker, as ``async_say``."""
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
            raise DoorbellError("invalid", "entity_id must be a camera")
        if self._hass.states.get(entity_id) is None:
            raise DoorbellError("not_found", "no such entity")
        user = await self._user(user_id)
        if not self._may(user, entity_id, POLICY_CONTROL):
            raise DoorbellError("not_permitted", "this user may not use that camera")
        if not clip_ok(filename):
            raise DoorbellError("invalid", "filename must be a clip audio_upload made")
        live, says = await self._camera_says(entity_id, wait=25.0)
        if not says:
            raise DoorbellError("no_talk", "this camera has no speaker Home Assistant can reach")
        await self._play(entity_id, filename, live=live)


async def _go2rtc(hass: HomeAssistant, camera_entity_id: str) -> tuple[Any, Any, Any, str]:
    """The go2rtc provider, REST client and stream name of a camera, with
    its stream added. Only the go2rtc Home Assistant runs itself: an
    external server cannot read the clip files, and its probe is not ours."""
    from .camera_webrtc import get_camera

    try:
        camera = get_camera(hass, camera_entity_id)
    except Exception as err:
        raise DoorbellError("no_talk", "the camera is not ready") from err
    provider = getattr(camera, "_webrtc_provider", None)
    rest = getattr(provider, "_rest_client", None)
    client = getattr(rest, "_client", None)
    if provider is None or rest is None or client is None or getattr(provider, "domain", None) != "go2rtc":
        raise DoorbellError("no_talk", "this camera does not stream through go2rtc")
    try:
        from homeassistant.components.go2rtc.const import HA_MANAGED_URL
        from homeassistant.components.go2rtc.util import get_camera_identifier
    except ImportError as err:
        raise DoorbellError("no_talk", "go2rtc is not available") from err
    base = str(getattr(client, "_base_url", ""))
    if base.rstrip("/") != HA_MANAGED_URL.rstrip("/"):
        raise DoorbellError("no_talk", "only the go2rtc Home Assistant runs itself")
    identifier = get_camera_identifier(camera)
    if identifier not in await rest.streams.list():
        # The stream is added the first time something watches the camera.
        await provider._update_stream_source(camera)
    return provider, rest, client, identifier


async def probe_talk(hass: HomeAssistant, camera_entity_id: str) -> bool | None:
    """Whether go2rtc's probe of the camera's stream shows a talk-back line.

    None when it cannot tell (no go2rtc, the camera did not answer). The
    probe opens the camera's stream once, as a viewer would."""
    try:
        _provider, _rest, client, identifier = await _go2rtc(hass, camera_entity_id)
        resp = await client.request(
            "GET",
            "/api/streams",
            params={"src": identifier, "video": "all", "audio": "all", "microphone": ""},
        )
        return has_backchannel(await resp.json(content_type=None))
    except DoorbellError:
        return False
    except Exception as err:  # noqa: BLE001 (a camera that did not answer)
        _LOGGER.debug("go2rtc could not probe %s: %s", camera_entity_id, err)
        return None


async def play_clip(hass: HomeAssistant, camera_entity_id: str, path: str) -> None:
    """Ask Home Assistant's go2rtc to play a file on a camera's speaker.

    Reaches into the go2rtc provider Home Assistant made for the camera:
    there is no public call for this yet.
    """
    try:
        _provider, _rest, client, identifier = await _go2rtc(hass, camera_entity_id)
        await client.request(
            "POST",
            "/api/streams",
            params={"dst": identifier, "src": f"ffmpeg:{path}#audio=pcma#input=file"},
        )
    except DoorbellError:
        raise
    except Exception as err:
        _LOGGER.warning("go2rtc could not play a clip on %s: %s", camera_entity_id, err)
        raise DoorbellError("failed", "the doorbell did not play the clip") from err
