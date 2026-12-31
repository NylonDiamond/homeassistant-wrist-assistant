"""Where is my phone: a phone that rings loud, through the Home Assistant app.

``phone_ring`` ``{entity_id}`` (app repo ``docs/many_more_looks_plan_2026-12.md``)
makes the phone of a person, a tracker or a battery sensor ring, also when it is
silent, by its ``notify.mobile_app_`` action: ``{"sent": bool}``, false when no
phone with the Home Assistant app is behind it. ``sent`` says that the message
went out, not that it was heard.

A person's phones are the devices of their own trackers that the Home Assistant
app made.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from typing import Any

from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

# How often one person may ring in a minute: a phone rings aloud, also
# at night, so nobody makes it go on and on.
MAX_SENDS = 10
SENDS_WITHIN_S = 60
# A phone's own push takes a moment; one that takes longer still goes on.
SEND_WAIT_S = 8
_DATA_KEY = f"{DOMAIN}.phone_ring"
_MOBILE_APP = "mobile_app"


class RingError(Exception):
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
    # An iPad or a Mac rings too, but is not somebody's phone.
    is_phone: bool = True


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


class PhoneRing:
    """Who may ring which phone, and how often."""

    def __init__(self, hass: HomeAssistant, now: Callable[[], float] = time.time) -> None:
        self._hass = hass
        self._now = now
        # When each user last rang one.
        self._sends: dict[str | None, list[float]] = {}

    # ── who may, and which phones ─────────────────────────────────────

    async def _user(self, user_id: str | None) -> Any:
        if user_id is None:
            return None
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise RingError("not_permitted", "this user may not do that")
        return user

    def _count(self, user_id: str | None) -> None:
        """Refuse the one that is too many. One that was refused before is not counted."""
        now = self._now()
        sends = [at for at in self._sends.get(user_id, ()) if 0 <= now - at < SENDS_WITHIN_S]
        if len(sends) >= MAX_SENDS:
            raise RingError("too_many", "that was a lot of rings, wait a minute")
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

    async def async_ring(self, entity_id: Any, user_id: str | None, context: Any) -> dict[str, Any]:
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        if not isinstance(entity_id, str) or entity_id.split(".", 1)[0] not in ("person", "device_tracker", "sensor"):
            raise RingError("invalid", "entity_id must be a person, a device_tracker or a battery sensor")
        user = await self._user(user_id)
        if user is not None and not user.permissions.check_entity(entity_id, POLICY_CONTROL):
            raise RingError("not_permitted", "this user may not ring that phone")
        if self._hass.states.get(entity_id) is None:
            raise RingError("not_found", "no such entity")
        is_person = entity_id.startswith("person.")
        self._count(user_id)
        phones = self.phones_of(self._trackers(entity_id) if is_person else [entity_id])
        if is_person:
            phones = [one for one in phones if one.is_phone] or phones
        return {"sent": await self._send(phones, "Somebody is looking for this phone", ring_data, context)}

@callback
def phone_ring(hass: HomeAssistant) -> PhoneRing:
    """The home's one, made on the first ask. It outlives a reload of the
    integration, so the rings of the last minute still count."""
    held = hass.data.get(_DATA_KEY)
    if held is None:
        held = hass.data[_DATA_KEY] = PhoneRing(hass)
    return held
