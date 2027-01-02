"""The lamps of a room, one at a time, for a phone that watches them.

Find My Lamps (app repo ``docs/night_plan_2027-01.md``, section 5) turns the
lamps somebody ticked off, then each on alone, while the phone's camera looks.
Here is that, and above all the way back: how each lamp was is written down
before the first one is touched, and they go back to it at the end, at Stop,
:data:`SILENCE_S` after the phone was last heard of, when the integration
unloads, and after a restart of Home Assistant that came in between.

A slow lamp may still say "off" when it was told to come on, and come on later.
So each one told to is noted, told to go off whatever it says, and owed until it
came on and is as it was, or for :data:`LATE_S`.

``photo_lamps`` with a ``step``:

- ``start`` with ``entity_ids``: notes them and turns them all off. Gives
  ``{"lamps": [id], "away": [id]}``; ``away`` cannot be reached and is left out.
- ``only`` with ``entity_ids`` (or one ``entity_id``): those on, as bright as they
  go and warm, all others off. None is the dark room. Gives ``{"on": [id],
  "colors": {id: [r, g, b]}}``.
- ``here``: the phone is still there. Every other step says so too.
- ``stop``: puts them back. Gives ``{"back": <how many>, "failed": [name]}``.

Only lights and switches are ever touched, no switch that opens a door, and
none the person may not control. One phone at a time (``busy``).

A lamp that was off has one more thing to go back to: the level it comes on
with. It is read the moment the lamp first comes on, and set again before the
lamp goes off.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import Callable, Iterable
from typing import Any

from .photo_scene import PhotoSceneError
from .put_back_values import Values, calls_back, differs, members_of, values_of

_LOGGER = logging.getLogger(__name__)

STORE_KEY = "wrist_assistant.photo_lamps"
STORE_VERSION = 1

DOMAINS = frozenset({"light", "switch"})
MAX_LAMPS = 40
SILENCE_S = 20.0
# After a restart this much later somebody has put the room right by hand.
STALE_S = 3600.0
# How long a step waits for the lamps to say they did it.
OFF_S = 4.0
ON_S = 3.0
# For its own level, before it is made bright: as long as both, for the slow ones.
LEVEL_S = 4.5
CALL_S = 6.0
# A lamp told to come on that never said so may still do it this long after.
LATE_S = 30.0
# And one that came on late this long after: it was told twice, its level too.
LATE_AGAIN_S = 3.0
# A lamp that did not go back is asked again after these; one that cannot be
# reached for as long as the last ones take.
AGAIN_S = (2.0, 5.0, 15.0, 60.0, 300.0, 600.0, 1200.0, 1500.0)
TRIES_THERE = 3
WARM_K = 2700


class PhotoLamps:
    """One phone's look at the lamps of one room."""

    def __init__(self, hass: Any, now: Callable[[], float] = time.time) -> None:
        from homeassistant.helpers.storage import Store

        self._hass = hass
        self._now = now
        self._store = Store(hass, STORE_VERSION, STORE_KEY)
        self._lock = asyncio.Lock()
        # Who looks, and when it was last heard of.
        self._device: str | None = None
        self._user_id: str | None = None
        self._heard = 0.0
        # What was ticked, each with the lamps in it: itself, or a group's.
        self._parts: dict[str, list[str]] = {}
        # How each lamp was, until it is so again.
        self._was: dict[str, Values] = {}
        # The level an off lamp came on with, until it has it again.
        self._level: dict[str, Values] = {}
        # When each lamp was last told to come on, until it said it is.
        self._told: dict[str, float] = {}
        self._watch: asyncio.Task[None] | None = None
        self._again: asyncio.Task[None] | None = None

    # ── what the home says ────────────────────────────────────────────

    def _values(self, entity_id: str) -> Values | None:
        state = self._hass.states.get(entity_id)
        return None if state is None else values_of(entity_id, state.state, state.attributes)

    def _attributes(self, entity_id: str) -> Any:
        """Empty for one that is not there, which is then a lamp of no group."""
        state = self._hass.states.get(entity_id)
        return {} if state is None else state.attributes

    def _name(self, entity_id: str) -> str:
        return str(self._attributes(entity_id).get("friendly_name") or entity_id)

    async def _until(self, done: Callable[[], bool], ids: Iterable[str], timeout: float) -> bool:
        """Waits for the lamps to say so. Follows their changes, no polling."""
        from homeassistant.core import callback
        from homeassistant.helpers.event import async_track_state_change_event

        if done():
            return True
        wake = asyncio.Event()

        @callback
        def changed(_event: Any) -> None:
            if done():
                wake.set()

        unsub = async_track_state_change_event(self._hass, list(ids), changed)
        try:
            await asyncio.wait_for(wake.wait(), timeout)
        except TimeoutError:
            return done()
        finally:
            unsub()
        return True

    async def _call(self, calls: Iterable[tuple[str, str, dict[str, Any]]], context: Any) -> None:
        """Side by side, each for itself: one that fails never stops the rest."""

        async def one(domain: str, service: str, data: dict[str, Any]) -> None:
            try:
                await self._hass.services.async_call(domain, service, data, blocking=True, context=context)
            except Exception:
                _LOGGER.debug("%s.%s failed for %s", domain, service, data, exc_info=True)

        tasks = [self._hass.async_create_task(one(*call), name=f"photo lamps {call[2].get('entity_id')}") for call in calls]
        if tasks:
            await asyncio.wait(tasks, timeout=CALL_S)

    # ── the steps ─────────────────────────────────────────────────────

    async def start(self, device: str, user_id: str | None, entity_ids: Any, context: Any, may_touch: Callable[[str], bool]) -> dict[str, Any]:
        ids = self._ids(entity_ids)
        if not ids:
            raise PhotoSceneError("invalid", "entity_ids must name a lamp")
        parts = {one: members_of(one, self._attributes) for one in ids}
        for one in {lamp for held in parts.values() for lamp in held} | set(ids):
            if one.split(".", 1)[0] not in DOMAINS or not may_touch(one):
                raise PhotoSceneError("not_permitted", f"{self._name(one)} cannot be used for this.")
        async with self._lock:
            if self._device not in (None, device) and self._now() - self._heard <= SILENCE_S:
                raise PhotoSceneError("busy", "Another phone is finding lamps right now.")
            self._stop_again()
            away = [one for one, held in parts.items() if not any(self._values(lamp) for lamp in held)]
            parts = {one: held for one, held in parts.items() if one not in away}
            # What an earlier look has not put back yet counts as it was then.
            owed = dict(self._was)
            lamps = dict.fromkeys(lamp for held in parts.values() for lamp in held)
            self._note(lamps)
            self._device, self._user_id, self._heard, self._parts = device, user_id, self._now(), parts
            # Before the first lamp is touched.
            await self._save()
            self._start_watch()
            # Of an earlier look, what is not in this one goes back now.
            await self._put_back([lamp for lamp in owed if lamp not in lamps], context)
            await self._only([], context)
            self._heard = self._now()
        return {"lamps": list(parts), "away": away}

    async def only(self, device: str, entity_ids: Any, context: Any) -> dict[str, Any]:
        ids = self._ids(entity_ids)
        async with self._lock:
            self._mine(device)
            self._heard = self._now()
            if any(one not in self._parts for one in ids):
                raise PhotoSceneError("invalid", "only a lamp of the start can be turned on")
            await self._only(ids, context)
            self._heard = self._now()
            on = [one for one in ids if any(map(self._is_on, self._parts.get(one, ())))]
            colors = {}
            for one in on:
                color = self._attributes(one).get("rgb_color")
                if isinstance(color, (list, tuple)) and len(color) == 3:
                    colors[one] = [round(part / 255, 3) for part in color]
            return {"on": on, "colors": colors}

    def here(self, device: str) -> dict[str, Any]:
        self._mine(device)
        self._heard = self._now()
        return {}

    async def stop(self, device: str | None, context: Any, if_silent: bool = False) -> dict[str, Any]:
        """Puts everything back. ``device`` None is Home Assistant itself, and
        ``if_silent`` only when nothing was heard of the phone meanwhile."""
        async with self._lock:
            if if_silent and self._now() - self._heard < SILENCE_S:
                return {}
            if device is not None:
                if self._device is None:
                    # Home Assistant was first: it did it, or is still at it.
                    return {"back": 0, "failed": self._not_back()}
                self._mine(device)
            count = len(self._was)
            self._device, self._parts = None, {}
            self._stop_watch()
            await self._put_back(list(self._was), context)
            failed = self._not_back()
            self._go_on()
            return {"back": count - len(failed), "failed": failed}

    def _not_back(self) -> list[str]:
        """What says something else than it was. One that only may come on yet
        is looked after without a word."""
        return [self._name(lamp) for lamp in self._was if not self._is_back(lamp)]

    def _ids(self, raw: Any) -> list[str]:
        if raw is None:
            return []
        if not isinstance(raw, list) or len(raw) > MAX_LAMPS or not all(isinstance(one, str) and "." in one for one in raw):
            raise PhotoSceneError("invalid", f"entity_ids must be a list of at most {MAX_LAMPS} entity ids")
        return list(dict.fromkeys(raw))

    def _mine(self, device: str) -> None:
        if self._device != device:
            raise PhotoSceneError("no_start", "The lamps went back to how they were. Start again.")

    # ── on and off ────────────────────────────────────────────────────

    def _note(self, lamps: Iterable[str]) -> bool:
        """Writes down how those are that are not noted yet. Whether there were any."""
        new = {lamp: values for lamp in lamps if lamp not in self._was and (values := self._values(lamp)) is not None}
        self._was.update(new)
        return bool(new)

    async def _only(self, ids: list[str], context: Any) -> None:
        # One of a group that could not be reached before is there now. One that
        # still is not is left alone: nobody knows how it was.
        if self._note(lamp for held in self._parts.values() for lamp in held):
            await self._save()
        lit = {lamp for one in ids for lamp in self._parts.get(one, ()) if lamp in self._was}
        dark = sorted({lamp for held in self._parts.values() for lamp in held if lamp in self._was} - lit)
        await asyncio.gather(self._off(dark, context), self._on(sorted(lit), context))

    def _is_on(self, lamp: str) -> bool:
        return bool((self._values(lamp) or {}).get("on"))

    def _hear_late(self) -> None:
        """Of the lamps that had not said they came on, which say so now."""
        for lamp, told in self._told.items():
            if self._is_on(lamp):
                self._told[lamp] = min(told, self._now() - LATE_S + LATE_AGAIN_S)

    def _late(self, lamp: str) -> float:
        """For how many seconds it may still come on; 0 when it will not."""
        told = self._told.get(lamp)
        return 0.0 if told is None else max(0.0, told + LATE_S - self._now())

    async def _off(self, lamps: list[str], context: Any) -> None:
        on = [lamp for lamp in lamps if self._is_on(lamp) or self._late(lamp)]
        # First the level it comes on with next time.
        levels = [lamp for lamp in on if lamp in self._level and self._is_on(lamp)]
        await self._call([call for lamp in levels for call in self._level_back(lamp)], context)
        for lamp in levels:
            self._level.pop(lamp, None)
        await self._call([self._turn_off(lamp) for lamp in on], context)
        await self._until(lambda: not any(map(self._is_on, on)), on, OFF_S)
        if levels:
            await self._save()

    async def _on(self, lamps: list[str], context: Any) -> None:
        self._told.update(dict.fromkeys(lamps, self._now()))
        unknown = [
            lamp for lamp in lamps
            if lamp.startswith("light.") and not self._was.get(lamp, {}).get("on") and lamp not in self._level
        ]
        if unknown:
            await self._call([("light", "turn_on", {"entity_id": lamp}) for lamp in unknown if not self._is_on(lamp)], context)
            await self._until(lambda: all(map(self._is_on, unknown)), unknown, LEVEL_S)
            for lamp in unknown:
                values = self._values(lamp)
                if values and values.get("on") and len(values) > 1:
                    self._level[lamp] = values
            await self._save()
            # One that says nothing yet is not made bright: its level would be lost.
            lamps = [lamp for lamp in lamps if lamp not in unknown or self._is_on(lamp)]
        await self._call([self._full(lamp) for lamp in lamps], context)
        await self._until(lambda: all(map(self._is_on, lamps)), lamps, ON_S)
        for lamp in filter(self._is_on, lamps):
            self._told.pop(lamp, None)

    def _full(self, lamp: str) -> tuple[str, str, dict[str, Any]]:
        domain = lamp.split(".", 1)[0]
        data: dict[str, Any] = {"entity_id": lamp}
        if domain == "light":
            modes = {str(getattr(mode, "value", mode)) for mode in self._attributes(lamp).get("supported_color_modes") or []}
            if modes - {"onoff"}:
                data["brightness"] = 255
            if "color_temp" in modes:
                low, high = (self._attributes(lamp).get(key) for key in ("min_color_temp_kelvin", "max_color_temp_kelvin"))
                data["color_temp_kelvin"] = min(max(WARM_K, low or WARM_K), high or WARM_K)
        return domain, "turn_on", data

    def _turn_off(self, lamp: str) -> tuple[str, str, dict[str, Any]]:
        return lamp.split(".", 1)[0], "turn_off", {"entity_id": lamp}

    def _level_back(self, lamp: str) -> list[tuple[str, str, dict[str, Any]]]:
        level = self._level[lamp]
        return calls_back(lamp, level, set(level) - {"on"}, self._values(lamp) or {}, self._attributes(lamp))

    # ── the way back ──────────────────────────────────────────────────

    async def _put_back(self, lamps: list[str], context: Any) -> None:
        """Each lamp as it was. What says it is so again is no longer owed,
        unless it may still come on."""
        self._hear_late()
        # One that was renamed meanwhile is asked again under its new name.
        there = [lamp for lamp in lamps if lamp in self._was and self._values(lamp) is not None]
        off = [lamp for lamp in there if not self._was[lamp].get("on")]
        on = [lamp for lamp in there if self._was[lamp].get("on")]
        await asyncio.gather(
            self._off(off, context),
            self._call(
                [
                    call for lamp in on
                    for call in calls_back(lamp, self._was[lamp], set(self._was[lamp]), self._values(lamp) or {}, self._attributes(lamp))
                ],
                context,
            ),
        )
        await self._until(lambda: all(self._is_back(lamp) for lamp in there), there, ON_S)
        self._hear_late()
        self._settle(there)
        await self._save()

    def _settle(self, lamps: Iterable[str]) -> None:
        for lamp in list(lamps):
            if lamp in self._was and self._is_back(lamp) and not self._late(lamp):
                self._forget(lamp)

    def _is_back(self, lamp: str) -> bool:
        was, now = self._was.get(lamp), self._values(lamp)
        return was is not None and now is not None and not differs(was, now)

    def _came(self, lamp: str) -> bool:
        """It came on late: on, and not as it was. One that was on, and is as it
        was again, did not."""
        return lamp in self._was and self._is_on(lamp) and not self._is_back(lamp)

    def _context(self) -> Any:
        from homeassistant.core import Context

        return Context(user_id=self._user_id)

    def _go_on(self) -> None:
        """Asks the lamps that did not go back again, later."""
        self._stop_again()
        if self._was:
            self._again = self._hass.async_create_background_task(self._keep_trying(), "photo lamps go back")

    async def _keep_trying(self) -> None:
        tries: dict[str, int] = {}
        for wait in AGAIN_S:
            await self._wait(wait)
            async with self._lock:
                if self._device is not None:
                    return
                if not self._was:
                    return await self._save()
                for lamp in list(self._was):
                    if self._hass.states.get(lamp) is None:
                        # Renamed or removed.
                        self._forget(lamp)
                    elif self._values(lamp) is not None:
                        tries[lamp] = tries.get(lamp, 0) + 1
                await self._put_back(list(self._was), self._context())
                for lamp in [one for one, count in tries.items() if count >= TRIES_THERE and not self._late(one)]:
                    # It is there and says something else: that is its own doing.
                    self._forget(lamp)
                await self._save()
                if not self._was:
                    return
        async with self._lock:
            if self._device is None:
                _LOGGER.warning("These lamps could not be put back: %s", ", ".join(sorted(self._was)))
                self._was, self._level, self._told = {}, {}, {}
                await self._save()

    async def _wait(self, seconds: float) -> None:
        """Until the next try. A lamp that comes on late meanwhile goes back at
        once, and one that did not for long enough is no longer owed."""
        end = time.monotonic() + seconds
        while (left := end - time.monotonic()) > 0:
            self._settle(self._was)
            late = {lamp: self._late(lamp) for lamp in self._was if self._late(lamp)}
            if not late:
                if self._was:
                    await asyncio.sleep(left)
                return
            if await self._until(lambda: any(map(self._came, late)), late, min(left, *late.values()) + 0.01):
                async with self._lock:
                    if self._device is not None:
                        return
                    await self._put_back([lamp for lamp in late if self._came(lamp)], self._context())

    def _forget(self, lamp: str) -> None:
        for held in (self._was, self._level, self._told):
            held.pop(lamp, None)

    def _stop_again(self) -> None:
        if self._again is not None and self._again is not asyncio.current_task():
            self._again.cancel()
        self._again = None

    def _start_watch(self) -> None:
        self._stop_watch()
        self._watch = self._hass.async_create_background_task(self._watch_phone(), "photo lamps phone")

    def _stop_watch(self) -> None:
        if self._watch is not None and self._watch is not asyncio.current_task():
            self._watch.cancel()
        self._watch = None

    async def _watch_phone(self) -> None:
        while self._device is not None:
            left = SILENCE_S - (self._now() - self._heard)
            if left <= 0:
                _LOGGER.info("The phone that looked at the lamps is gone: they go back")
                await self.stop(None, self._context(), if_silent=True)
                continue
            await asyncio.sleep(min(max(left, 0.05), SILENCE_S))

    # ── kept over a restart ───────────────────────────────────────────

    async def _save(self) -> None:
        if self._was:
            await self._store.async_save({"at": self._now(), "user_id": self._user_id, "was": self._was, "level": self._level})
        else:
            await self._store.async_save({})

    async def async_load(self) -> None:
        """Reads what a restart cut off, before a phone can start anew: the dark
        room it left is not how the lamps were."""
        try:
            held = await self._store.async_load()
        except Exception:
            _LOGGER.exception("The lamps that were being looked at cannot be read")
            return
        was = held.get("was") if isinstance(held, dict) else None
        if not isinstance(was, dict) or not was:
            return
        if self._now() - float(held.get("at") or 0) > STALE_S:
            await self._store.async_save({})
            return
        self._was = {lamp: dict(values) for lamp, values in was.items() if isinstance(values, dict)}
        self._level = {lamp: dict(values) for lamp, values in (held.get("level") or {}).items() if lamp in self._was}
        self._user_id = held.get("user_id")
        # Any of them may have been told to come on just before.
        self._told = dict.fromkeys(self._was, self._now())

    async def async_started(self) -> None:
        """Home Assistant is up, and the lamps with it: they go back now. Not
        under a phone that looks again already; its own end does it."""
        if self._was and self._device is None:
            await self.stop(None, self._context())

    async def async_unload(self) -> None:
        """The integration goes: the lamps first."""
        if self._was:
            await self.stop(None, self._context())
        self._stop_again()
        self._stop_watch()

    def renamed(self, old: str, new: str) -> None:
        """A lamp got a new id while it is looked at."""
        for held in (self._was, self._level, self._told):
            if old in held:
                held[new] = held.pop(old)
        self._parts = {new if one == old else one: [new if lamp == old else lamp for lamp in held] for one, held in self._parts.items()}
