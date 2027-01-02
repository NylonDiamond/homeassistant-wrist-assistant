"""Who uses an iPhone or a watch: Everyone, Guest or Kids.

App repo ``docs/night_plan_2027-01.md``, section 1. Somebody at home says it per
device, because a family often shares one Home Assistant account: what a device may
do comes from its own way, never from the user it is bound to alone. An iPad has a
lock of its own and is not in this.

* A Guest or Kids device shows the pages picked for it. It learns them from its
  poll, as ``who`` (:meth:`WhoBook.wire`).
* Home Assistant refuses what that device may not do, from any app, widget or
  button, with ``locked_way`` (:meth:`WhoBook.stops`, rules in
  ``who_gate.py``).
* One PIN of the home opens such a device until nobody touched it for two minutes.
  It is kept as a salted slow hash and is never sent back.

Signed ops: ``who_get {}`` gives ``{"may_set", "pin", "devices": [{"id", "name",
"kind", "is_me", "way", "pages", "opens_doors", "open", "choices", "knows"}]}``,
where ``open`` is the pages that are open now and ``pages`` null until somebody
picked. ``who_set {"device_id", "way"?, "pages"?, "opens_doors"?, "for_way"?}`` and
``who_pin_set {"pin"}`` answer the same. ``for_way`` is the way that pages or doors
were picked for: ``changed`` when it is no longer the way of now. ``who_unlock {"pin"}`` gives
``{"open_for": seconds}``, ``wrong_pin`` or ``wait`` with ``seconds``. While it is
open, ``who_unlock {"stay": true}`` says that somebody still touches the device, and
``{"stay": false}`` shuts it now. The panel has the first three as websocket
commands, for an administrator.
"""

from __future__ import annotations

import asyncio
import hashlib
import hmac
import logging
import os
import time
from collections.abc import Callable, Iterable, Mapping
from typing import TYPE_CHECKING, Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import callback

from . import who_gate
from .const import DOMAIN, LIBRARY_OWNER_ID

if TYPE_CHECKING:
    from homeassistant.components.websocket_api import ActiveConnection
    from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

STORE_KEY = f"{DOMAIN}.who"
STORE_VERSION = 1

EVERYONE, GUEST, KIDS = "everyone", "guest", "kids"
WAYS = (EVERYONE, GUEST, KIDS)
# The pages a way starts with, by name, as on the iPad (``PadWay.firstPages``).
FIRST_PAGES = {GUEST: frozenset({"home", "our home", "guests", "guest"}), KIDS: frozenset({"kids", "chores"})}
STAYS_OPEN_S = 120
# The iPad's own waits (``PadLockTries``).
FREE_TRIES = 5
WAITS_S = (30, 60, 300, 900, 3600)
ROUNDS = 210_000
MAX_PAGES = 200

LOCKED_WAY = "locked_way"
LOCKED_WORDS = "Ask for the PIN"


class WhoError(Exception):
    """A refusal an op answers with: ``code``, a message, and more fields."""

    def __init__(self, code: str, message: str, **more: Any) -> None:
        super().__init__(message)
        self.code = code
        self.more = more


def is_pin(raw: Any) -> bool:
    return isinstance(raw, str) and 4 <= len(raw) <= 6 and raw.isascii() and raw.isdigit()


def _hash(pin: str, salt: bytes, rounds: int) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", pin.encode(), salt, rounds)


def make_pin(pin: str) -> dict[str, Any]:
    salt = os.urandom(16)
    return {"salt": salt.hex(), "hash": _hash(pin, salt, ROUNDS).hex(), "rounds": ROUNDS, "digits": len(pin)}


def fits(pin: str, kept: Mapping[str, Any]) -> bool:
    return hmac.compare_digest(_hash(pin, bytes.fromhex(kept["salt"]), kept["rounds"]), bytes.fromhex(kept["hash"]))


def wait_after(wrong: int) -> int:
    return 0 if wrong < FREE_TRIES else WAITS_S[min(wrong - FREE_TRIES, len(WAITS_S) - 1)]


def open_pages(way: str, picked: list[str] | None, choices: list[dict[str, Any]]) -> list[str]:
    """The pages a way opens, of the ones the device has. Never none in the bar:
    the first one stays."""
    if way == EVERYONE:
        return [page["id"] for page in choices]
    if picked is not None:
        wanted = {one.upper() for one in picked}
        found = [page for page in choices if page["id"].upper() in wanted]
    else:
        found = [page for page in choices if page["name"].strip().lower() in FIRST_PAGES[way]]
    if all(page["hidden"] for page in found):
        found += [page for page in choices if not page["hidden"]][:1]
    return [page["id"] for page in found]


class WhoBook:
    """Each device's way and the home's PIN."""

    def __init__(self, hass: Any, now: Callable[[], float] = time.time, clock: Callable[[], float] = time.monotonic) -> None:
        from homeassistant.helpers.storage import Store

        self._hass = hass
        self._now = now
        self._clock = clock
        self._store = Store(hass, STORE_VERSION, STORE_KEY)
        self._pin: dict[str, Any] | None = None
        # device id → {"way", "rules": {way: {"pages", "opens_doors", "first"}}, "knows", "wrong", "at"}.
        # What each way had stays, so going back to it brings it back. "first": the
        # pages that were found by their names, while nobody picked (:meth:`_find_first`).
        self._devices: dict[str, dict[str, Any]] = {}
        # device id → until when the PIN opens it. Shut again by a restart.
        self._open: dict[str, float] = {}
        self._lock = asyncio.Lock()
        self._listeners: list[Callable[[], None]] = []

    async def async_load(self) -> None:
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        pin = data.get("pin")
        if isinstance(pin, dict) and {"salt", "hash", "rounds", "digits"} <= pin.keys():
            self._pin = pin
        devices = data.get("devices")
        for device_id, raw in (devices.items() if isinstance(devices, dict) else ()):
            if isinstance(raw, dict) and raw.get("way") in WAYS and isinstance(raw.get("rules"), dict):
                self._devices[device_id] = raw

    async def _save(self) -> None:
        await self._store.async_save({"pin": self._pin, "devices": self._devices})

    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Called when a device's way, its pages or the PIN changed."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    def _changed(self) -> None:
        for listener in list(self._listeners):
            listener()

    # ── what a device is ──────────────────────────────────────────────

    @property
    def has_pin(self) -> bool:
        return self._pin is not None

    def _entry(self, device_id: str) -> Any:
        """Its pairing, when it is a device that can have a way. One that has one keeps
        it, whatever its app says it is: else it would set itself free."""
        from .device_platform import FCM_PLATFORMS, is_ipad_entry

        secrets = getattr(self._hass.data.get(DOMAIN), "widget_secret_store", None)
        entry = secrets.get(device_id) if secrets is not None and device_id != LIBRARY_OWNER_ID else None
        if entry is None or self._devices.get(device_id, {}).get("way", EVERYONE) != EVERYONE:
            return entry
        return None if is_ipad_entry(entry) or getattr(entry, "platform", None) in FCM_PLATFORMS else entry

    def way(self, device_id: str) -> str:
        held = self._devices.get(device_id)
        return held["way"] if held is not None and held["way"] != EVERYONE and self._entry(device_id) is not None else EVERYONE

    def _rules(self, device_id: str) -> tuple[list[str] | None, bool]:
        """Its picked pages and whether its doors open, in the way of now."""
        way = self.way(device_id)
        if way == EVERYONE:
            return None, True
        held = self._devices[device_id]["rules"].get(way, {})
        pages = held.get("pages")
        return (pages if isinstance(pages, list) else None), held.get("opens_doors") is True

    def _wanted(self, device_id: str) -> list[str] | None:
        """The ids of its pages: picked, or found by their names. None: none was found yet."""
        pages = self._rules(device_id)[0]
        if pages is not None or (way := self.way(device_id)) == EVERYONE:
            return pages
        return self._devices[device_id]["rules"].get(way, {}).get("first") or None

    def _find_first(self, device_id: str) -> bool:
        """While nobody picked, the pages named for the way of now are kept by their
        ids: one stays the child's under a new name, and one made later is found.
        Whether there is a new one."""
        way = self.way(device_id)
        if way == EVERYONE or self._rules(device_id)[0] is not None:
            return False
        rules = self._devices[device_id]["rules"].setdefault(way, {"pages": None, "opens_doors": False})
        held = rules.get("first") or []
        new = [page["id"] for page in self._choices(device_id) if page["name"].strip().lower() in FIRST_PAGES[way] and page["id"] not in held]
        if new:
            rules["first"] = held + new
        return bool(new)

    @callback
    def pages_changed(self, change: Any) -> None:
        """A device's pages are others now, or have other names."""
        if change.kind == "pages" and self._find_first(change.owner_watch_id):
            self._hass.async_create_task(self._save())
            self._changed()

    def is_open(self, device_id: str) -> bool:
        return self._clock() < self._open.get(device_id, 0)

    def wire(self, device_id: str) -> dict[str, Any] | None:
        """What its poll carries as ``who``, with the ``hash`` a device says it
        holds. None for an iPad and an Android device."""
        if self._entry(device_id) is None:
            return None
        opens_doors = self._rules(device_id)[1]
        out = {"way": self.way(device_id), "pages": self._wanted(device_id), "opens_doors": opens_doors, "digits": self._pin["digits"] if self._pin else 0}
        return {**out, "hash": hashlib.sha256(repr(sorted(out.items())).encode()).hexdigest()[:16]}

    async def async_note_knows(self, device_id: str) -> None:
        """Its app hides pages: it asked for its way."""
        held = self._devices.get(device_id)
        if (held is not None and held.get("knows")) or self._entry(device_id) is None:
            return
        self._record(device_id)["knows"] = True
        await self._save()

    def knows(self, device_id: str) -> bool:
        return self._devices.get(device_id, {}).get("knows") is True

    def _record(self, device_id: str) -> dict[str, Any]:
        return self._devices.setdefault(device_id, {"way": EVERYONE, "rules": {}})

    async def drop_device(self, device_id: str) -> None:
        """A device was removed: paired again it is everyone's."""
        self._open.pop(device_id, None)
        if self._devices.pop(device_id, None) is not None:
            await self._save()

    # ── setting it ────────────────────────────────────────────────────

    def _choices(self, device_id: str) -> list[dict[str, Any]]:
        from .watch_config_store import WatchConfigStoreError

        store = getattr(self._hass.data.get(DOMAIN), "watch_config_store", None)
        try:
            pages = store.device_pages(device_id) if store is not None else []
        except WatchConfigStoreError:
            return []
        return [{"id": page["page_id"], "name": page["name"], "hidden": page["hidden"]} for page in pages]

    def reply(self, device_ids: Iterable[str], may_set: bool, me: str | None = None) -> dict[str, Any]:
        """``who_get``, of the devices in this that can have a way."""
        from homeassistant.helpers import device_registry as dr

        from .device_lookup import paired_device_name

        registry = dr.async_get(self._hass)
        devices = []
        for device_id in device_ids:
            entry = self._entry(device_id)
            if entry is None:
                continue
            pages, opens_doors = self._rules(device_id)
            choices = self._choices(device_id)
            devices.append({
                "id": device_id,
                "name": paired_device_name(registry, entry, device_id),
                "kind": entry.device_kind,
                "is_me": device_id == me,
                "way": self.way(device_id),
                "pages": pages,
                "opens_doors": opens_doors,
                "open": open_pages(self.way(device_id), self._wanted(device_id), choices),
                "choices": choices,
                "knows": self.knows(device_id),
            })
        devices.sort(key=lambda row: (not row["is_me"], row["name"].casefold(), row["id"]))
        return {"may_set": may_set, "pin": self.has_pin, "devices": devices}

    async def async_set(self, device_id: Any, way: Any, pages: Any, opens_doors: Any, for_way: Any = None) -> None:
        if not isinstance(device_id, str) or self._entry(device_id) is None:
            raise WhoError("not_found", "no such iPhone or watch")
        if way is not None and way not in WAYS:
            raise WhoError("invalid", "way must be one of: " + ", ".join(WAYS))
        if opens_doors is not None and not isinstance(opens_doors, bool):
            raise WhoError("invalid", "opens_doors must be true or false")
        if pages is not None and not (isinstance(pages, list) and len(pages) <= MAX_PAGES and all(isinstance(one, str) for one in pages)):
            raise WhoError("invalid", "pages must be a list of page ids")
        if for_way is not None and for_way != self.way(device_id):
            # A page picked for a child must not open for the guest of now.
            raise WhoError("changed", "Somebody else just changed who uses it. Look again.")
        way = way or self.way(device_id)
        if way == EVERYONE and (pages is not None or opens_doors is not None):
            raise WhoError("invalid", "everyone has every page and every door")
        held = self._record(device_id)
        # Only what was named: another parent may have set the rest a moment ago.
        rules = held["rules"].setdefault(way, {"pages": None, "opens_doors": False}) if way != EVERYONE else {}
        if pages is not None:
            rules["pages"] = list(dict.fromkeys(pages))
        if opens_doors is not None:
            rules["opens_doors"] = opens_doors
        held["way"] = way
        self._find_first(device_id)
        # Handed over: what the PIN opened is shut.
        self._open.pop(device_id, None)
        await self._save()
        self._changed()

    async def async_set_pin(self, pin: Any) -> None:
        if pin is not None and not is_pin(pin):
            raise WhoError("invalid", "the PIN is 4 to 6 digits")
        made = None if pin is None else await self._hass.async_add_executor_job(make_pin, pin)
        async with self._lock:
            self._pin = made
            self._open.clear()
            for held in self._devices.values():
                held.pop("wrong", None)
                held.pop("at", None)
            await self._save()
        self._changed()

    async def async_unlock(self, device_id: str, pin: Any, stay: Any = None) -> dict[str, Any]:
        """Opens a device for a while, or keeps it open, or shuts it."""
        if self._entry(device_id) is None:
            raise WhoError("not_found", "this device has no way of its own")
        if pin is None:
            if stay is True and self.is_open(device_id):
                return self._opened(device_id)
            self._open.pop(device_id, None)
            return {"open_for": 0}
        async with self._lock:
            kept, held = self._pin, self._record(device_id)
            if kept is None:
                raise WhoError("no_pin", "No PIN is set. Ask a parent.")
            left = self._left(held)
            if left > 0:
                raise WhoError("wait", "Too many wrong PINs", seconds=left)
            # Written down before it is looked at, so a restart in that moment wins nothing.
            held["wrong"], held["at"] = held.get("wrong", 0) + 1, self._now()
            await self._save()
            if not is_pin(pin) or not await self._hass.async_add_executor_job(fits, pin, kept):
                raise WhoError("wrong_pin", "Wrong PIN", tries=max(0, FREE_TRIES - held["wrong"]), seconds=self._left(held))
            held.pop("wrong", None)
            held.pop("at", None)
            await self._save()
            return self._opened(device_id)

    def _opened(self, device_id: str) -> dict[str, Any]:
        self._open[device_id] = self._clock() + STAYS_OPEN_S
        return {"open_for": STAYS_OPEN_S}

    def _left(self, held: Mapping[str, Any]) -> int:
        """Seconds until the next try. A clock that went back starts the wait again."""
        wait = wait_after(held.get("wrong", 0))
        return max(0, round(wait - max(0, self._now() - held.get("at", 0)))) if wait else 0

    # ── what it may not do ────────────────────────────────────────────

    def stops(self, device_id: str, op: str, body: Mapping[str, Any]) -> bool:
        """Whether Home Assistant refuses this signed call of the device."""
        if self.way(device_id) == EVERYONE or op in who_gate.HARMLESS:
            return False
        if self.is_open(device_id):
            if op not in who_gate.LOOKED_AT:
                # Somebody is busy here.
                self._opened(device_id)
            return False
        if op not in who_gate.DOORS | who_gate.LOOKED_AT:
            # A change, or an op that is in no list.
            return True
        if op in who_gate.LOOKED_AT:
            return self._changes_what_is_there(device_id, op, body)
        if self._rules(device_id)[1]:
            return False
        try:
            return who_gate.may_open(op, body, self._gate(device_id))
        except Exception:  # noqa: BLE001 (what cannot be read stays shut)
            _LOGGER.exception("Could not tell whether %s of %s opens a door", op, device_id)
            return True

    def _changes_what_is_there(self, device_id: str, op: str, body: Mapping[str, Any]) -> bool:
        data = self._hass.data[DOMAIN]
        if op == "pair_confirm":
            # A child's watch that pairs again keeps its way. Any other is everyone's.
            code = body.get("code")
            store = getattr(data, "pair_request_store", None)
            request = store.get(code) if store is not None and isinstance(code, str) else None
            return request is not None and self.way(request.watch_id) == EVERYONE
        # Its first record is the app's own, and so is how a watch connects.
        kind, owner = body.get("kind"), body.get("owner_watch_id")
        if owner is not None and owner != device_id:
            return True
        is_watch = getattr(self._entry(device_id), "device_kind", None) == "watch"
        return not (is_watch and kind == "behavior") and not data.watch_config_store.holds_no_record(device_id, kind)

    def _gate(self, device_id: str) -> who_gate.Gate:
        from .pad_doors import is_door
        from .unattended import home_of, sounds_like_door

        home = home_of(self._hass, for_guests=True)
        data = self._hass.data[DOMAIN]

        def asked() -> dict[str, bool]:
            record = data.watch_config_store.get(device_id, "pages")
            return who_gate.asked_of(record.document) if record is not None else {}

        def timer_end(entity_id: str) -> str | None:
            timer = data.timed_actions.get(entity_id) if data.timed_actions is not None else None
            return None if timer is None else timer.end

        return who_gate.Gate(lambda entity_id: is_door(home, entity_id), asked, timer_end, home.things_in, sounds_like_door)

    def asks_first(self, device_id: str) -> Callable[[str], bool]:
        """Whether a tile of this device asks before it runs a thing. None does on
        a device that may do everything now."""
        if self.way(device_id) == EVERYONE or self.is_open(device_id) or self._rules(device_id)[1]:
            return lambda _: False
        return self._gate(device_id).asks


def book_of(hass: Any) -> WhoBook | None:
    return getattr(hass.data.get(DOMAIN), "who", None)


# ── the signed ops ────────────────────────────────────────────────────

# Every refusal is {"ok": false, "error", "message"}, signed.
_STATUS = {"invalid": 400, "not_found": 404, "not_permitted": 409, "changed": 409, "wrong_pin": 409, "wait": 409, "no_pin": 409, "unavailable": 503}


def _signed(run: Callable[[Any, WhoBook], Any]) -> Callable[[Any], Any]:
    async def handler(ctx: Any) -> Any:
        try:
            book = book_of(ctx.hass)
            if book is None:
                raise WhoError("unavailable", "integration not ready")
            reply = await run(ctx, book)
        except WhoError as err:
            return ctx.signed_json({"ok": False, "error": err.code, "message": str(err), **err.more}, status=_STATUS[err.code])
        return ctx.signed_json({"ok": True, **reply})

    handler.__doc__ = run.__doc__
    return handler


async def _may_set(ctx: Any, book: WhoBook) -> bool:
    """An administrator, and never from a device that is itself Guest or Kids,
    whoever it is bound to."""
    user = await ctx.hass.auth.async_get_user(ctx.user_id) if ctx.user_id else None
    return bool(user is not None and user.is_active and user.is_admin) and book.way(ctx.watch_id) == EVERYONE


async def _asked_reply(ctx: Any, book: WhoBook) -> dict[str, Any]:
    may_set = await _may_set(ctx, book)
    # Who may not set it hears of their own device only.
    return book.reply(ctx.domain_data.widget_secret_store.all_watch_ids if may_set else [ctx.watch_id], may_set, ctx.watch_id)


async def _need_to_set(ctx: Any, book: WhoBook) -> None:
    if not await _may_set(ctx, book):
        raise WhoError("not_permitted", "Only a Home Assistant administrator can set this, and not on a Guest or Kids device.")


async def _get(ctx: Any, book: WhoBook) -> dict[str, Any]:
    """Who uses each iPhone and watch: ``{}``."""
    return await _asked_reply(ctx, book)


async def _set(ctx: Any, book: WhoBook) -> dict[str, Any]:
    """Sets one device: ``{device_id, way?, pages?, opens_doors?, for_way?}``."""
    await _need_to_set(ctx, book)
    asked = ctx.payload
    await book.async_set(asked.get("device_id"), asked.get("way"), asked.get("pages"), asked.get("opens_doors"), asked.get("for_way"))
    return await _asked_reply(ctx, book)


async def _pin_set(ctx: Any, book: WhoBook) -> dict[str, Any]:
    """Sets the home's PIN, or takes it away: ``{pin: "1234" | null}``."""
    await _need_to_set(ctx, book)
    if "pin" not in ctx.payload:
        raise WhoError("invalid", "pin is required")
    await book.async_set_pin(ctx.payload["pin"])
    return await _asked_reply(ctx, book)


async def _unlock(ctx: Any, book: WhoBook) -> dict[str, Any]:
    """Opens this device for a while: ``{pin}``, or ``{stay}``."""
    return await book.async_unlock(ctx.watch_id, ctx.payload.get("pin"), ctx.payload.get("stay"))


op_who_get, op_who_set, op_who_pin_set, op_who_unlock = (_signed(run) for run in (_get, _set, _pin_set, _unlock))


# ── the panel ─────────────────────────────────────────────────────────


@callback
def async_register_who_commands(hass: HomeAssistant) -> None:
    for command in (ws_who_get, ws_who_set, ws_who_pin_set):
        websocket_api.async_register_command(hass, command)


async def _panel(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any], change: Any = None) -> None:
    book = book_of(hass)
    try:
        if book is None:
            raise WhoError("unavailable", "integration not ready")
        if change is not None:
            await change(book)
    except WhoError as err:
        connection.send_error(msg["id"], err.code, str(err))
        return
    connection.send_result(msg["id"], book.reply(hass.data[DOMAIN].widget_secret_store.all_watch_ids, True))


@websocket_api.websocket_command({vol.Required("type"): "wrist_assistant/who_get"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_who_get(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _panel(hass, connection, msg)


@websocket_api.websocket_command({
    vol.Required("type"): "wrist_assistant/who_set",
    vol.Required("device_id"): str,
    vol.Optional("way"): str,
    vol.Optional("pages"): [str],
    vol.Optional("opens_doors"): bool,
    vol.Optional("for_way"): str,
})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_who_set(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _panel(
        hass, connection, msg, lambda book: book.async_set(msg["device_id"], msg.get("way"), msg.get("pages"), msg.get("opens_doors"), msg.get("for_way")),
    )


@websocket_api.websocket_command({
    vol.Required("type"): "wrist_assistant/who_pin_set",
    vol.Required("pin"): vol.Any(str, None),
})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_who_pin_set(hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]) -> None:
    await _panel(hass, connection, msg, lambda book: book.async_set_pin(msg["pin"]))
