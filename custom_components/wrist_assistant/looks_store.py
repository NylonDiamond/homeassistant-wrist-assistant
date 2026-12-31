"""The home's own looks: named arrangements of a tile's parts.

The page editor draws ready looks (Left, Big value, Corners) with the tile
itself, and beside them the ones this home kept ("My look 1"). A look is a
tile's ``arrange`` under a name (app repo ``docs/page_editor_plan_2026-12.md``,
section 6). Using one copies it into a tile or a page's ``styles``, so
deleting a look changes no tile.

They belong to the home, not to a page or a device: the panel and every
iPhone that edits pages show the same ones. Storage is one file, made on the first
save; one that is missing or damaged starts empty rather than failing setup.
"""

from __future__ import annotations

import copy
import logging
import uuid
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import LOOKS_STORAGE_KEY, LOOKS_STORAGE_VERSION
from .watch_config_store import WatchConfigValidationError, check_arrange

_LOGGER = logging.getLogger(__name__)

_SAVE_DEBOUNCE_SECONDS = 1

# Far past what anyone keeps, and few enough to send whole with every reply.
MAX_LOOKS = 100
MAX_NAME_LENGTH = 40


class LooksStoreError(Exception):
    """Base class; ``code`` is the stable machine-readable reason."""

    code = "error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class LooksValidationError(LooksStoreError):
    """The look is malformed, its name is taken, or it is one too many."""

    code = "invalid"


class LookNotFoundError(LooksStoreError):
    """This home has no look with that id."""

    code = "not_found"


class LooksStore:
    """The home's saved looks, in the order they were made."""

    def __init__(self, hass: HomeAssistant) -> None:
        # A debounced save is waiting (see async_shutdown), and whether the
        # entry has unloaded, after which this instance saves nothing.
        self._save_pending = False
        self._closed = False
        self._looks: dict[str, dict[str, Any]] = {}
        self._store: Store = Store(hass, LOOKS_STORAGE_VERSION, LOOKS_STORAGE_KEY)

    async def async_load(self) -> None:
        """Read the looks from disk, less any that is not one."""
        try:
            data = await self._store.async_load()
        except Exception:  # noqa: BLE001 (a file nobody can read must not fail setup)
            # Nothing is saved over it either: what it holds may be fine.
            self._closed = True
            _LOGGER.warning("Could not read the saved looks. None are shown, and none are saved until a restart", exc_info=True)
            return
        held = data.get("looks") if isinstance(data, dict) else None
        for raw in held if isinstance(held, list) else []:
            if not isinstance(raw, dict):
                continue
            look_id, name, arrange = raw.get("id"), raw.get("name"), raw.get("arrange")
            if not (isinstance(look_id, str) and look_id and isinstance(name, str) and name):
                continue
            try:
                check_arrange(arrange, "look")
            except WatchConfigValidationError as err:
                _LOGGER.warning("Left out the saved look %s: %s", name, err.message)
                continue
            self._looks[look_id] = {"id": look_id, "name": name, "arrange": arrange}

    def _schedule_save(self) -> None:
        if self._closed:
            return
        self._save_pending = True
        self._store.async_delay_save(self._serialize, _SAVE_DEBOUNCE_SECONDS)

    async def async_shutdown(self) -> None:
        """Called on unload: write a save still waiting out its debounce now,
        which cancels the delayed one, and save nothing after."""
        self._closed = True
        if not self._save_pending:
            return
        self._save_pending = False
        await self._store.async_save(self._serialize())

    def _serialize(self) -> dict[str, Any]:
        return {"looks": list(self._looks.values())}

    def list(self) -> list[dict[str, Any]]:
        """Every look, ``{"id", "name", "arrange"}``, the oldest first. Copies."""
        return copy.deepcopy(list(self._looks.values()))

    def save(self, name: Any, arrange: Any) -> dict[str, Any]:
        """Keep an arrangement under a name and answer the look.

        With no name it is the next free "My look 1", "My look 2": the home
        counts, so two people who keep one at the same moment both do. A look
        sent again, the same name with the same arrangement, is the one that is
        there. The same name (whatever its case) with another arrangement is refused rather
        than written over somebody's look."""
        try:
            check_arrange(arrange, "look")
        except WatchConfigValidationError as err:
            raise LooksValidationError(err.message) from err
        clean = self._free_name() if name is None else _clean_name(name)
        for look in self._looks.values():
            if look["name"].casefold() != clean.casefold():
                continue
            if look["arrange"] == arrange:
                return copy.deepcopy(look)
            raise LooksValidationError(f'this home already has a look called "{look["name"]}"')
        if len(self._looks) >= MAX_LOOKS:
            raise LooksValidationError(
                f"this home already has {MAX_LOOKS} saved looks. Delete one first."
            )
        look = {
            "id": str(uuid.uuid4()).upper(),
            "name": clean,
            "arrange": copy.deepcopy(arrange),
        }
        self._looks[look["id"]] = look
        self._schedule_save()
        return copy.deepcopy(look)

    def _free_name(self) -> str:
        taken = {look["name"].casefold() for look in self._looks.values()}
        n = 1
        while f"my look {n}" in taken:
            n += 1
        return f"My look {n}"

    def delete(self, look_id: Any) -> None:
        """Forget a look. No tile changes. An id this home does not have is
        refused, so an editor can say so."""
        if not isinstance(look_id, str) or self._looks.pop(look_id, None) is None:
            raise LookNotFoundError("no such look")
        self._schedule_save()


def _clean_name(raw: Any) -> str:
    name = raw.strip() if isinstance(raw, str) else ""
    if not name:
        raise LooksValidationError("a look needs a name")
    if len(name) > MAX_NAME_LENGTH:
        raise LooksValidationError(f"a look's name is at most {MAX_NAME_LENGTH} characters")
    return name
