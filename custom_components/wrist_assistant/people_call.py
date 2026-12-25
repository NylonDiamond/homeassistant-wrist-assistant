"""Calling people by their phones: dinner is ready, and where is my phone.

Two things for the apps (app repo ``docs/many_more_looks_plan_2026-12.md``),
both through the Home Assistant app on a phone, by its ``notify.mobile_app_``
action:

* ``people_call`` ``{entity_ids, message}`` sends persons a message with a
  Coming button, and answers as ``people_call_get`` ``{}`` does: ``{"at",
  "message", "sent": [person], "no_phone": [person], "coming": {person: t}}``.
  The last call is kept for an hour, in memory only: a restart forgets it. A new
  one takes its place. With none ``at`` is null and the lists are empty.
* ``phone_ring`` ``{entity_id}`` makes the phone of a person, a tracker or a
  battery sensor ring loud, also when it is silent: ``{"sent": bool}``, false
  when no phone with the Home Assistant app is behind it.

A person's phones are the devices of their own trackers that the Home Assistant
app made. ``sent`` says that the message went out, not that it was seen. Each
person's button has a name of its own nobody can guess, so what comes back
(``mobile_app_notification_action``) says who pressed it.
"""

from __future__ import annotations

import asyncio
import logging
import secrets
import time
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass, field
from typing import Any

from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

EVENT_ACTION = "mobile_app_notification_action"
KEEP_S = 3600
MAX_PEOPLE = 20
MAX_MESSAGE = 200
# How often one person may ring or call in a minute: a phone rings aloud, also
# at night, so nobody makes it go on and on.
MAX_SENDS = 10
SENDS_WITHIN_S = 60
# A phone's own push takes a moment; one that takes longer still goes on.
SEND_WAIT_S = 8
_DATA_KEY = f"{DOMAIN}.people_call"
_MOBILE_APP = "mobile_app"


class CallError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(frozen=True)
class Phone:
    """A device with the Home Assistant app: its ``notify`` action."""

    service: str
    is_apple: bool
    # An iPad or a Mac hears a message, but is not somebody's phone.
    is_phone: bool = True


@dataclass
class Call:
    at: float
    message: str
    sent: list[str]
    no_phone: list[str]
    # Who presses the button with this name.
    actions: dict[str, str] = field(default_factory=dict)
    coming: dict[str, int] = field(default_factory=dict)


def call_data(action: str) -> dict[str, Any]:
    """What goes with a call, for both kinds of phone: each leaves out what is
    the other's."""
    return {
        "actions": [{"action": action, "title": "Coming", "icon": "sfsymbols:figure.walk"}],
        # The next call takes the place of the last one.
        "tag": "houselit-call",
        "push": {"interruption-level": "time-sensitive"},
        "ttl": 0,
        "priority": "high",
    }


def ring_data(phone: Phone) -> dict[str, Any]:
    """The loudest a phone may: the critical sound of an iPhone and the alarm
    stream of an Android phone are heard also when it is silent."""
    if phone.is_apple:
        return {
            "tag": "houselit-ring",
            "push": {"interruption-level": "critical", "sound": {"name": "default", "critical": 1, "volume": 1.0}},
        }
    return {"tag": "houselit-ring", "ttl": 0, "priority": "high", "channel": "alarm_stream"}


def is_phone(registration: Mapping[str, Any]) -> bool:
    text = f"{registration.get('model') or ''} {registration.get('os_name') or ''}".lower()
    return not any(word in text for word in ("ipad", "mac", "watch", "tablet", "vision"))


def valid_message(raw: Any) -> str:
    text = " ".join(raw.split()) if isinstance(raw, str) else ""
    if not 1 <= len(text) <= MAX_MESSAGE:
        raise CallError("invalid", f"message must be 1 to {MAX_MESSAGE} letters")
    return text


def valid_people(raw: Any) -> list[str]:
    if (
        not isinstance(raw, list)
        or not 1 <= len(raw) <= MAX_PEOPLE
        or not all(isinstance(one, str) and one.startswith("person.") for one in raw)
    ):
        raise CallError("invalid", f"entity_ids must be 1 to {MAX_PEOPLE} persons")
    return list(dict.fromkeys(raw))


class PeopleCall:
    """The last call of the home, and who said Coming."""

    def __init__(self, hass: HomeAssistant, now: Callable[[], float] = time.time) -> None:
        self._hass = hass
        self._now = now
        self._call: Call | None = None
        self._stops: list[Callable[[], None]] = []
        # When each user last sent something.
        self._sends: dict[str | None, list[float]] = {}

    # ── who may, and which phones ─────────────────────────────────────

    async def _user(self, user_id: str | None) -> Any:
        if user_id is None:
            return None
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise CallError("not_permitted", "this user may not do that")
        return user

    def _count(self, user_id: str | None) -> None:
        """Refuse the one that is too many. One that was refused before is not counted."""
        now = self._now()
        sends = [at for at in self._sends.get(user_id, ()) if 0 <= now - at < SENDS_WITHIN_S]
        if len(sends) >= MAX_SENDS:
            raise CallError("too_many", "that was a lot of calls, wait a minute")
        self._sends[user_id] = [*sends, now]

    def phones_of(self, entity_ids: Iterable[str]) -> list[Phone]:
        """The phones behind trackers and sensors of the Home Assistant app,
        each once."""
        from homeassistant.helpers import entity_registry as er

        registry = er.async_get(self._hass)
        found: dict[str, Phone] = {}
        for entity_id in entity_ids:
            entry = registry.async_get(entity_id)
            if entry is None:
                continue
            owners = [entry]
            if entry.platform != _MOBILE_APP and entry.device_id:
                # Another integration's battery of the same phone.
                owners = er.async_entries_for_device(registry, entry.device_id)
            for one in owners:
                if one.platform != _MOBILE_APP or not one.config_entry_id or one.config_entry_id in found:
                    continue
                phone = self._phone(one.config_entry_id)
                if phone is not None:
                    found[one.config_entry_id] = phone
        return list(found.values())

    def _phone(self, config_entry_id: str) -> Phone | None:
        entry = self._hass.config_entries.async_get_entry(config_entry_id)
        if entry is None:
            return None
        try:
            from homeassistant.components.mobile_app.util import (
                get_notify_service,
                supports_push,
            )

            webhook_id = entry.data["webhook_id"]
            service = get_notify_service(self._hass, webhook_id) if supports_push(self._hass, webhook_id) else None
        except Exception:  # noqa: BLE001 (another integration's own trouble)
            _LOGGER.debug("No phone behind %s", config_entry_id, exc_info=True)
            return None
        if service is None:
            return None
        return Phone(service, entry.data.get("manufacturer") == "Apple", is_phone(entry.data))

    def _trackers(self, person: str) -> list[str]:
        state = self._hass.states.get(person)
        held = state.attributes.get("device_trackers") if state is not None else None
        return [one for one in held if isinstance(one, str)] if isinstance(held, list | tuple) else []

    # ── sending ───────────────────────────────────────────────────────

    async def _send(self, phones: list[Phone], message: str, data: Callable[[Phone], dict[str, Any]], context: Any) -> bool:
        """Whether it went out to at least one of them."""

        async def one(phone: Phone) -> bool:
            try:
                await self._hass.services.async_call(
                    "notify", phone.service, {"message": message, "data": data(phone)}, blocking=True, context=context
                )
            except Exception as err:  # noqa: BLE001 (one phone never stops the others)
                _LOGGER.info("notify.%s did not take a message: %s", phone.service, err)
                return False
            return True

        if not phones:
            return False
        tasks = [self._hass.async_create_task(one(phone)) for phone in phones]
        _, waiting = await asyncio.wait(tasks, timeout=SEND_WAIT_S)
        return bool(waiting) or any(task.result() for task in tasks)

    async def async_call(self, entity_ids: Any, message: Any, user_id: str | None, context: Any) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        people, text = valid_people(entity_ids), valid_message(message)
        user = await self._user(user_id)
        for person in people:
            if user is not None and not user.permissions.check_entity(person, POLICY_CONTROL):
                raise CallError("not_permitted", "this user may not call that person")
            if self._hass.states.get(person) is None:
                raise CallError("not_found", "no such person")
        self._count(user_id)
        # One name each: from their own button nobody can tell another's.
        call = Call(self._now(), text, [], [], {f"HOUSELIT_COMING_{secrets.token_hex(8)}": one for one in people})
        # Heard from now on: an answer may come before the last phone has it.
        self._begin(call)

        async def reach(action: str, person: str) -> bool:
            phones = self.phones_of(self._trackers(person))
            return await self._send(phones, text, lambda _: call_data(action), context)

        reached = await asyncio.gather(*(reach(action, person) for action, person in call.actions.items()))
        for person, sent in zip(people, reached, strict=True):
            (call.sent if sent else call.no_phone).append(person)
        return self._reply(call, user)

    async def async_get(self, user_id: str | None) -> dict[str, Any]:
        return self._reply(self._call, await self._user(user_id))

    @staticmethod
    def _reply(call: Call | None, user: Any) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_READ

        def may(person: str) -> bool:
            return user is None or bool(user.permissions.check_entity(person, POLICY_READ))

        # A call to people this user may not read is not theirs, nor are its words.
        if call is None or not any(map(may, call.actions.values())):
            return {"at": None, "message": "", "sent": [], "no_phone": [], "coming": {}}
        return {
            "at": int(call.at),
            "message": call.message,
            "sent": [one for one in call.sent if may(one)],
            "no_phone": [one for one in call.no_phone if may(one)],
            "coming": {one: at for one, at in call.coming.items() if may(one)},
        }

    async def async_ring(self, entity_id: Any, user_id: str | None, context: Any) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        if not isinstance(entity_id, str) or entity_id.split(".", 1)[0] not in ("person", "device_tracker", "sensor"):
            raise CallError("invalid", "entity_id must be a person, a device_tracker or a battery sensor")
        user = await self._user(user_id)
        if user is not None and not user.permissions.check_entity(entity_id, POLICY_CONTROL):
            raise CallError("not_permitted", "this user may not ring that phone")
        if self._hass.states.get(entity_id) is None:
            raise CallError("not_found", "no such entity")
        is_person = entity_id.startswith("person.")
        self._count(user_id)
        phones = self.phones_of(self._trackers(entity_id) if is_person else [entity_id])
        if is_person:
            phones = [one for one in phones if one.is_phone] or phones
        return {"sent": await self._send(phones, "Somebody is looking for this phone", ring_data, context)}

    # ── who is coming ─────────────────────────────────────────────────

    def _begin(self, call: Call) -> None:
        from homeassistant.helpers.event import async_call_later

        self._stop()
        self._call = call

        @callback
        def over(_now: Any) -> None:
            self._stop()

        self._stops = [
            self._hass.bus.async_listen(EVENT_ACTION, self._pressed),
            async_call_later(self._hass, KEEP_S, over),
        ]

    @callback
    def _pressed(self, event: Any) -> None:
        action = event.data.get("action")
        person = self._call.actions.get(action) if self._call is not None and isinstance(action, str) else None
        if self._call is not None and person is not None:
            self._call.coming.setdefault(person, int(self._now()))

    @callback
    def _stop(self) -> None:
        for stop in self._stops:
            stop()
        self._stops = []
        self._call = None


@callback
def people_call(hass: HomeAssistant) -> PeopleCall:
    """The home's one, made on the first ask. It outlives a reload of the
    integration, so the answers to a call that just went out still count."""
    held = hass.data.get(_DATA_KEY)
    if held is None:
        held = hass.data[_DATA_KEY] = PeopleCall(hass)
    return held
