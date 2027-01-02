"""Arriving home: the garage, the door and the porch light on the Lock Screen.

The app's arrival card (app repo ``docs/magic_plan_2027-01.md``, section 1,
whose ops and keys are binding here). The iPhone notices that its person comes
home and sends ``arrival_here``: only "here", never a place. Home Assistant
then starts a Live Activity of kind ``arrival`` (``live_activities.py``, which
also runs its buttons) with up to three things on it.

* ``arrival_get`` ``{}`` gives ``{"on", "things": [{"entity_id", "name",
  "domain", "device_class", "kind": "garage" | "door" | "light", "picked"}],
  "home": {"latitude", "longitude", "radius"} | null}``.
* ``arrival_set`` ``{"on"?, "things"?}`` gives the same.
* ``arrival_here`` ``{"test"?}`` gives ``{"shown": "activity" | "alert" |
  "off" | "recent"}``. With ``activity`` and ``alert`` also ``card`` (the
  card's id, its ``entity_id`` in ``live_action``), and with ``alert`` (no
  Live Activity could start) ``things``, so the iPhone shows a notification of
  its own with the same buttons.

Kept per device: each person's phone has its own switch and its own things.
Until things are picked they are guessed. Only what the person bound to the
device may read and control is listed, shown or changed.
"""

from __future__ import annotations

import asyncio
import logging
import re
import time
from collections.abc import Callable, Iterable, Mapping
from typing import Any

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

STORE_KEY = f"{DOMAIN}.arrival"
STORE_VERSION = 1
DATA_KEY = f"{DOMAIN}_arrival"

KIND_GARAGE = "garage"
KIND_DOOR = "door"
KIND_LIGHT = "light"
# The card's order, and the list's.
KIND_ORDER = (KIND_GARAGE, KIND_DOOR, KIND_LIGHT)
MAX_THINGS = 3
MAX_LISTED = 400
# One card for each coming home.
RECENT_S = 600
# The same answer again for an ask sent twice because its reply got lost.
SAME_ASK_S = 30

DOMAINS = ("cover", "lock", "light", "switch")
_GARAGE_CLASSES = frozenset({"garage", "gate"})
# A switch is a light here only when its name says so.
_LIGHT_WORDS = re.compile(r"(?<![a-z])(light|lights|lamp|lamps)(?![a-z])", re.IGNORECASE)
# The first words that fit name the one to guess.
_DOOR_GUESSES = ("front", "main", "entry", "entrance", "house")
_LIGHT_GUESSES = ("porch", "front door", "entry", "entrance", "driveway", "front", "outdoor", "outside", "exterior")


class ArrivalError(Exception):
    """A refusal the op answers with: ``code`` and a short message."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


# ── the rules ─────────────────────────────────────────────────────────


def thing_kind(entity_id: str, device_class: Any, name: str) -> str | None:
    """What an entity is on the card, or None for one that cannot be on it."""
    domain = entity_id.split(".", 1)[0]
    if domain == "cover":
        if device_class in _GARAGE_CLASSES:
            return KIND_GARAGE
        return KIND_DOOR if device_class == "door" else None
    if domain == "lock":
        return KIND_DOOR
    if domain == "light":
        return KIND_LIGHT
    if domain == "switch":
        return KIND_LIGHT if _LIGHT_WORDS.search(name) else None
    return None


def _named(rows: list[dict[str, Any]], words: Iterable[str]) -> dict[str, Any] | None:
    for word in words:
        pattern = re.compile(rf"(?<![a-z]){re.escape(word)}(?![a-z])", re.IGNORECASE)
        for row in rows:
            if pattern.search(row["name"]) or pattern.search(row["entity_id"].split(".", 1)[1].replace("_", " ")):
                return row
    return None


def guess_things(rows: Iterable[Mapping[str, Any]]) -> list[str]:
    """One of each kind: the garage door, the front door's lock and the porch
    light. A light that no name points at is not guessed."""
    by_kind: dict[str, list[dict[str, Any]]] = {kind: [] for kind in KIND_ORDER}
    for row in rows:
        by_kind[row["kind"]].append(dict(row))
    garages = by_kind[KIND_GARAGE]
    garage = next((row for row in garages if row.get("device_class") == "garage"), garages[0] if garages else None)
    locks = [row for row in by_kind[KIND_DOOR] if row["domain"] == "lock"]
    doors = locks or by_kind[KIND_DOOR]
    door = _named(doors, _DOOR_GUESSES) or (doors[0] if doors else None)
    light = _named(by_kind[KIND_LIGHT], _LIGHT_GUESSES)
    return [row["entity_id"] for row in (garage, door, light) if row is not None]


def list_things(
    entries: Iterable[Mapping[str, Any]],
    state_of: Callable[[str], tuple[str, Mapping[str, Any]] | None],
    may_use: Callable[[str], bool],
    saved: list[str] | None,
) -> list[dict[str, Any]]:
    """Everything that can be on the card, in its order, each with whether it
    is on it. ``saved`` is None until somebody picked: the guess counts then."""
    rows: list[dict[str, Any]] = []
    for entry in entries:
        entity_id = entry["entity_id"]
        if entry.get("disabled") or entry.get("hidden") or entry.get("category"):
            continue
        found = state_of(entity_id)
        if found is None or not may_use(entity_id):
            continue
        attributes = found[1]
        name = attributes.get("friendly_name")
        if not isinstance(name, str) or not name.strip():
            name = entity_id.split(".", 1)[1].replace("_", " ").title()
        device_class = attributes.get("device_class")
        device_class = device_class if isinstance(device_class, str) else None
        kind = thing_kind(entity_id, device_class, name)
        if kind is None:
            continue
        rows.append(
            {
                "entity_id": entity_id,
                "name": name.strip(),
                "domain": entity_id.split(".", 1)[0],
                "device_class": device_class,
                "kind": kind,
            }
        )
    rows.sort(key=lambda row: (KIND_ORDER.index(row["kind"]), row["name"].casefold(), row["entity_id"]))
    picked = set(guess_things(rows) if saved is None else saved)
    # What is on the card always fits in the list.
    rows.sort(key=lambda row: row["entity_id"] not in picked)
    rows = rows[:MAX_LISTED]
    rows.sort(key=lambda row: (KIND_ORDER.index(row["kind"]), row["name"].casefold(), row["entity_id"]))
    for row in rows:
        row["picked"] = row["entity_id"] in picked
    return rows


def valid_things(raw: Any, listed: Iterable[Mapping[str, Any]]) -> list[str]:
    """The ids of ``arrival_set``: at most three, each once, each one that
    can be on this person's card."""
    if not isinstance(raw, list) or not all(isinstance(one, str) for one in raw):
        raise ArrivalError("invalid", "things must be a list of entity ids")
    things = list(dict.fromkeys(raw))
    if len(things) > MAX_THINGS:
        raise ArrivalError("invalid", f"at most {MAX_THINGS} things fit on the card")
    known = {row["entity_id"] for row in listed}
    for one in things:
        if one not in known:
            raise ArrivalError("not_found", f"{one} cannot be on the card")
    return things


# ── on a real Home Assistant ──────────────────────────────────────────


class Arrivals:
    """Each device's switch and things, and when it last came home."""

    def __init__(self, hass: Any, now: Callable[[], float] = time.time) -> None:
        from homeassistant.helpers.storage import Store

        self._hass = hass
        self._now = now
        self._store = Store(hass, STORE_VERSION, STORE_KEY)
        self._loaded = False
        # device id → {"on": bool, "things": [entity ids] or None}.
        self._devices: dict[str, dict[str, Any]] = {}
        # device id → when its last card came, and the answer then.
        self._last: dict[str, tuple[float, dict[str, Any]]] = {}
        # device id → its ask that is still on the way.
        self._asks: dict[str, asyncio.Task[dict[str, Any]]] = {}

    async def _load(self) -> None:
        if self._loaded:
            return
        data = await self._store.async_load()
        devices = data.get("devices") if isinstance(data, dict) else None
        if isinstance(devices, dict) and not self._loaded:
            for device_id, raw in devices.items():
                if isinstance(device_id, str) and isinstance(raw, dict):
                    things = raw.get("things")
                    kept = [x for x in things if isinstance(x, str)][:MAX_THINGS] if isinstance(things, list) else None
                    self._devices[device_id] = {"on": raw.get("on") is True, "things": kept}
        self._loaded = True

    async def _save(self) -> None:
        await self._store.async_save({"devices": self._devices})

    async def drop_device(self, device_id: str) -> None:
        """A device was removed: what it chose goes."""
        await self._load()
        self._last.pop(device_id, None)
        if self._devices.pop(device_id, None) is not None:
            await self._save()

    async def _user(self, user_id: str | None) -> Any:
        if user_id is None:
            return None
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise ArrivalError("not_permitted", "no such user")
        return user

    def _may_use(self, user: Any) -> Callable[[str], bool]:
        from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ

        def may(entity_id: str) -> bool:
            return user is None or (
                bool(user.permissions.check_entity(entity_id, POLICY_READ))
                and bool(user.permissions.check_entity(entity_id, POLICY_CONTROL))
            )

        return may

    def _listed(self, user: Any, device_id: str) -> list[dict[str, Any]]:
        from homeassistant.helpers import entity_registry as er

        entries = [
            {
                "entity_id": item.entity_id,
                "disabled": item.disabled_by is not None,
                "hidden": item.hidden_by is not None,
                "category": getattr(item.entity_category, "value", item.entity_category),
            }
            for item in er.async_get(self._hass).entities.values()
            if item.entity_id.split(".", 1)[0] in DOMAINS
        ]
        # A thing with no registry entry (set up in YAML) can be on it too.
        known = {entry["entity_id"] for entry in entries}
        for domain in DOMAINS:
            entries += [
                {"entity_id": state.entity_id}
                for state in self._hass.states.async_all(domain)
                if state.entity_id not in known
            ]

        def state_of(entity_id: str) -> tuple[str, Mapping[str, Any]] | None:
            found = self._hass.states.get(entity_id)
            return (found.state, found.attributes) if found is not None else None

        return list_things(entries, state_of, self._may_use(user), self._devices.get(device_id, {}).get("things"))

    def _home(self, user: Any) -> dict[str, float] | None:
        """Where home is, from ``zone.home``, for a person who may see it."""
        from homeassistant.auth.permissions.const import POLICY_READ

        zone = self._hass.states.get("zone.home")
        if zone is None or (user is not None and not user.permissions.check_entity("zone.home", POLICY_READ)):
            return None
        try:
            return {
                "latitude": float(zone.attributes["latitude"]),
                "longitude": float(zone.attributes["longitude"]),
                "radius": float(zone.attributes.get("radius") or 100),
            }
        except (KeyError, TypeError, ValueError):
            return None

    def _reply(self, user: Any, device_id: str) -> dict[str, Any]:
        return {
            "on": self._devices.get(device_id, {}).get("on", False),
            "things": self._listed(user, device_id),
            "home": self._home(user),
        }

    async def async_get(self, device_id: str, user_id: str | None) -> dict[str, Any]:
        user = await self._user(user_id)
        await self._load()
        return self._reply(user, device_id)

    async def async_set(self, device_id: str, user_id: str | None, on: Any, things: Any) -> dict[str, Any]:
        user = await self._user(user_id)
        await self._load()
        if on is not None and not isinstance(on, bool):
            raise ArrivalError("invalid", "on must be true or false")
        old = self._devices.get(device_id, {"on": False, "things": None})
        new = dict(old)
        if on is not None:
            new["on"] = on
        if things is not None:
            new["things"] = valid_things(things, self._listed(user, device_id))
        if new != old or device_id not in self._devices:
            self._devices[device_id] = new
            await self._save()
        return self._reply(user, device_id)

    async def async_here(self, device_id: str, user_id: str | None, test: Any, live: Any) -> dict[str, Any]:
        """The person is home: their card, unless it is off or one just came.
        ``test`` is the app's Try It Now, which always shows one.

        An ask that comes while the one before still waits for the relay gets
        that one's answer. Each waits for a task of its own, so the iPhone
        that hung up does not stop it."""
        if test is not None and not isinstance(test, bool):
            raise ArrivalError("invalid", "test must be true or false")
        if test:
            return await self._here(device_id, user_id, True, live)
        task = self._asks.get(device_id)
        if task is None:
            task = self._hass.async_create_task(
                self._here(device_id, user_id, False, live), name="wrist_assistant_arrival_here"
            )
            self._asks[device_id] = task
            task.add_done_callback(lambda done: self._asked(device_id, done))
        return await asyncio.shield(task)

    def _asked(self, device_id: str, task: asyncio.Task[dict[str, Any]]) -> None:
        self._asks.pop(device_id, None)
        # Nobody may be left to hear how it failed.
        if not task.cancelled():
            task.exception()

    async def _here(self, device_id: str, user_id: str | None, test: bool, live: Any) -> dict[str, Any]:
        user = await self._user(user_id)
        await self._load()
        if not test:
            if not self._devices.get(device_id, {}).get("on", False):
                return {"shown": "off"}
            last = self._last.get(device_id)
            if last is not None and 0 <= (age := self._now() - last[0]) < RECENT_S:
                # The iPhone asks again only when it heard no answer, and a
                # notification is not shown before it hears one.
                return last[1] if age < SAME_ASK_S or last[1]["shown"] == "alert" else {"shown": "recent"}
        things = [row for row in self._listed(user, device_id) if row["picked"]][:MAX_THINGS]
        if not things:
            if test:
                raise ArrivalError("nothing", "Pick something for the card first")
            return {"shown": "off"}
        if live is None:
            raise ArrivalError("unavailable", "Live Activities are not ready")
        reply = await live.async_arrive(device_id, user_id, things, getattr(self._hass.config, "location_name", None))
        if not test:
            self._last[device_id] = (self._now(), reply)
        return reply


def arrivals(hass: Any) -> Arrivals:
    """The home's one, made on the first ask. It outlives a reload."""
    held = hass.data.get(DATA_KEY)
    if held is None:
        held = hass.data[DATA_KEY] = Arrivals(hass)
    return held
