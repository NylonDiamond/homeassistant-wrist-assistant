"""Earlier versions of the library's pages, to go back to.

A page is saved about a second after every change, so an editor's own undo
ends when it closes. This store keeps how a page was before each editing
session (app repo ``docs/page_editor_plan_2026-12.md``, section 10): the
first change after a pause of ten minutes, or the first of another writer,
files the page as it was until then. A page equal to one that is kept already
moves that one to the front, so going back and forth never fills the list.

It stays small: at most :data:`MAX_VERSIONS` of a page, compressed, and
:data:`MAX_TOTAL_CHARS` for the home, the oldest going first. A deleted page
takes its versions with it. Storage is one file, made on the first change of
a page; one that is missing or damaged starts empty rather than failing setup,
since no page depends on it.
"""

from __future__ import annotations

import base64
import json
import logging
import time
import uuid
import zlib
from collections.abc import Container, Mapping
from dataclasses import dataclass, field
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import PAGE_VERSIONS_STORAGE_KEY, PAGE_VERSIONS_STORAGE_VERSION
from .page_images import ids_in_pages

_LOGGER = logging.getLogger(__name__)

_SAVE_DEBOUNCE_SECONDS = 10

MAX_VERSIONS = 10
# The compressed pages of the whole home, as the characters of the file.
MAX_TOTAL_CHARS = 2_000_000
# Changes closer together than this are one session.
SESSION_SECONDS = 10 * 60


@dataclass
class _Version:
    """One earlier page. ``until`` is when it was changed into another, in
    seconds, and ``by`` who did that: a device's id or ``panel``."""

    id: str
    until: float
    by: str
    packed: str
    photos: list[str]

    def as_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "until": self.until,
            "by": self.by,
            "packed": self.packed,
            "photos": self.photos,
        }


@dataclass
class _Session:
    """Who changed a page since its last pause, and when it last changed."""

    at: float
    writers: set[str] = field(default_factory=set)


def _pack(page: Mapping[str, Any]) -> str:
    raw = json.dumps(page, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return base64.b64encode(zlib.compress(raw.encode(), 9)).decode()


def _unpack(packed: str) -> dict[str, Any]:
    page = json.loads(zlib.decompress(base64.b64decode(packed)))
    if not isinstance(page, dict):
        raise ValueError("not a page")
    return page


def _read(raw: Any) -> _Version | None:
    if not isinstance(raw, dict):
        return None
    version_id, until, by, packed = (raw.get(key) for key in ("id", "until", "by", "packed"))
    if not (isinstance(version_id, str) and isinstance(packed, str) and isinstance(by, str)):
        return None
    if isinstance(until, bool) or not isinstance(until, int | float):
        return None
    photos = raw.get("photos")
    return _Version(
        version_id,
        float(until),
        by,
        packed,
        [p for p in photos if isinstance(p, str)] if isinstance(photos, list) else [],
    )


class PageVersions:
    """The earlier versions of every library page, by item id, newest first."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store = Store(hass, PAGE_VERSIONS_STORAGE_VERSION, PAGE_VERSIONS_STORAGE_KEY)
        self._held: dict[str, list[_Version]] = {}
        self._sessions: dict[str, _Session] = {}
        self._save_pending = False
        self._closed = False

    async def async_load(self, pages: Container[str]) -> None:
        """Read them from disk, less those of a page the library has no more."""
        try:
            data = await self._store.async_load()
        except Exception:
            _LOGGER.exception("Could not read the earlier versions of pages; starting without")
            return
        held = data.get("versions") if isinstance(data, dict) else None
        for item_id, raws in (held.items() if isinstance(held, dict) else ()):
            if item_id not in pages or not isinstance(raws, list):
                continue
            versions = [version for raw in raws if (version := _read(raw)) is not None]
            if versions:
                self._held[item_id] = versions[:MAX_VERSIONS]

    def _schedule_save(self) -> None:
        if self._closed:
            return
        self._save_pending = True
        self._store.async_delay_save(self._serialize, _SAVE_DEBOUNCE_SECONDS)

    def _serialize(self) -> dict[str, Any]:
        self._save_pending = False
        return {
            "versions": {
                item_id: [version.as_dict() for version in versions]
                for item_id, versions in self._held.items()
            }
        }

    async def async_shutdown(self) -> None:
        """Called on unload: write a save still waiting, and save nothing after."""
        self._closed = True
        if self._save_pending:
            await self._store.async_save(self._serialize())

    async def async_remove(self) -> None:
        """Delete the file (the integration is removed)."""
        self._held.clear()
        await self._store.async_remove()

    def changed(self, item_id: str, before: Mapping[str, Any], writer: str) -> None:
        """A page became another; ``before`` is how it was. Filed when this
        change opens a session, or is the first of this writer in one."""
        now = time.time()
        session = self._sessions.get(item_id)
        if session is None or not 0 <= now - session.at < SESSION_SECONDS:
            session = self._sessions[item_id] = _Session(now)
        session.at = now
        if writer in session.writers:
            return
        session.writers.add(writer)
        packed = _pack(before)
        versions = self._held.setdefault(item_id, [])
        same = next((version for version in versions if version.packed == packed), None)
        if same is not None:
            versions.remove(same)
            same.until, same.by = now, _who(writer)
        else:
            same = _Version(
                str(uuid.uuid4()).upper(),
                now,
                _who(writer),
                packed,
                sorted(ids_in_pages({"pages": [dict(before)]})),
            )
        versions.insert(0, same)
        del versions[MAX_VERSIONS:]
        self._trim()
        self._schedule_save()

    def _trim(self) -> None:
        """Forget the oldest of the home while all of them are too much."""
        total = sum(len(v.packed) for versions in self._held.values() for v in versions)
        while total > MAX_TOTAL_CHARS:
            item_id = min(self._held, key=lambda held: self._held[held][-1].until)
            total -= len(self._held[item_id].pop().packed)
            if not self._held[item_id]:
                del self._held[item_id]

    def end_session(self, item_id: str) -> None:
        """The next change of the page files it, however soon it comes."""
        self._sessions.pop(item_id, None)

    def forget(self, item_id: str) -> None:
        """The page is deleted."""
        self._sessions.pop(item_id, None)
        if self._held.pop(item_id, None) is not None:
            self._schedule_save()

    def list(self, item_id: str, current: Mapping[str, Any]) -> list[dict[str, Any]]:
        """``{"id", "until", "by"}`` of a page's versions, the newest first,
        but for one that is the page as it is now."""
        packed = _pack(current)
        return [
            {"id": version.id, "until": version.until, "by": version.by}
            for version in self._held.get(item_id, [])
            if version.packed != packed
        ]

    def page(self, item_id: str, version_id: Any) -> dict[str, Any] | None:
        """The page as it was then, None for a version that is not kept."""
        for version in self._held.get(item_id, []):
            if isinstance(version_id, str) and version.id == version_id.upper():
                try:
                    return _unpack(version.packed)
                except (ValueError, zlib.error):
                    _LOGGER.warning("The version %s of page %s cannot be read", version.id, item_id)
                    return None
        return None

    def id_of(self, item_id: str, page: Mapping[str, Any]) -> str | None:
        """The kept version that is this very page."""
        packed = _pack(page)
        return next((v.id for v in self._held.get(item_id, []) if v.packed == packed), None)

    def photo_pages(self) -> list[dict[str, Any]]:
        """Pages that name every photo of a kept version, for the photo sweep."""
        photos = {p for versions in self._held.values() for v in versions for p in v.photos}
        return [{"items": [{"iconPhotoId": photo} for photo in sorted(photos)]}] if photos else []

    def diagnostics(self) -> dict[str, int]:
        """Counts only: never a name or a page."""
        versions = [v for held in self._held.values() for v in held]
        return {"versions": len(versions), "chars": sum(len(v.packed) for v in versions)}


def _who(writer: str) -> str:
    """A device's id, or ``panel`` for anybody and anything in Home Assistant:
    a signed-in user of the panel, and the library's own tidying up."""
    return "panel" if writer.split(":", 1)[0] in ("panel", "library") else writer
