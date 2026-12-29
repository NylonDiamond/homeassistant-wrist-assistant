"""Pictures for the photo frame, of Home Assistant's own media folders.

Three things for the apps and the panel (app repo
``docs/new_subjects_plan_2026-12.md``):

* ``frame_folders`` ``{}`` answers ``{"folders": [{"id", "name", "count"}]}``: the
  folders that hold a picture, the outer ones first.
* ``frame_list`` ``{source}`` answers ``{"rev", "pictures": [{"id", "at",
  "name"}]}``: the pictures of one such folder, not of those inside it, the
  newest file first, at most :data:`MAX_PICTURES`.
* ``frame_picture`` ``{id, width}`` answers ``{"jpeg": base64, "at"?}``: one of
  them, small, the right way up, and ``at`` when it was taken, when it says so.

What may be opened: only a file inside one of Home Assistant's media folders,
also after every link on the way is followed, and only one that ``frame_list``
gave to this same user. An id is a hash that names no path. The ids are kept in
memory only, so after a restart an id is ``not_found`` until the device asks for
the list again, which gives the same file the same id: what a device kept of it
is still good. A file that changed has another. Home Assistant lets every signed-in user
look at its media, and has no rights by folder.

What goes out is drawn anew, so nothing of the file comes along: no place, no
camera, no comment, no profile. The work is in the executor, at most
:data:`AT_ONCE` at a time, and a file that is too large is never decoded.
"""

from __future__ import annotations

import asyncio
import base64
import contextlib
import heapq
import io
import logging
import os
import stat
import time
from collections import OrderedDict
from collections.abc import Callable, Mapping
from datetime import datetime, tzinfo
from hashlib import blake2b
from typing import Any

from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

SOURCE = "media-source://media_source/"
ENDINGS = frozenset({".jpg", ".jpeg", ".png", ".webp", ".gif"})
FORMATS = ("JPEG", "PNG", "WEBP", "GIF")
MAX_PICTURES = 500
MAX_WIDTH = 1200
MAX_WATCH_WIDTH = 420
MIN_WIDTH = 40
# How high a picture may be beside its width, so a long strip stays small.
HIGH = 1.5
MAX_BYTES = 40 * 1024 * 1024
# A JPEG is read at a part of its size, the others only whole.
MAX_JPEG_PIXELS = 110_000_000
MAX_PIXELS = 30_000_000
QUALITY = 82
# A camera's folder may hold very many files: how much one look goes through.
MAX_FOLDERS = 300
MAX_DEPTH = 6
MAX_ENTRIES = 60_000
MAX_LOOK_S = 15
FOLDERS_FOR_S = 60
AT_ONCE = 2
MAX_WAITING = 24
# The ids a user holds: a few frames' lists. The oldest go.
MAX_IDS = 5000
MAX_USERS = 40
_DATA_KEY = f"{DOMAIN}.frame_pictures"


class FrameError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


# ── on the disk (in the executor) ─────────────────────────────────────


def _is_picture(name: str) -> bool:
    return not name.startswith(".") and os.path.splitext(name)[1].lower() in ENDINGS


def inside(base: str, location: str) -> str | None:
    """The real path of ``location`` in the folder ``base``, None for one that
    is not in it, or that is or is inside something hidden."""
    parts = location.split("/") if location else []
    if "\0" in location or "\\" in location or any(not part or part.startswith(".") for part in parts):
        return None
    root = os.path.realpath(base)
    path = os.path.realpath(os.path.join(root, *parts))
    return path if path == root or path.startswith(root.rstrip(os.sep) + os.sep) else None


def look_for_folders(roots: Mapping[str, str]) -> list[dict[str, Any]]:
    """The folders with a picture. A linked folder is not gone into, so no
    loop is ever walked."""
    found: list[dict[str, Any]] = []
    until, left, is_over = time.monotonic() + MAX_LOOK_S, MAX_ENTRIES, False
    waiting: list[tuple[int, str, str]] = [(0, name, "") for name in roots]
    while waiting and not is_over and len(found) < MAX_FOLDERS:
        depth, root, location = waiting.pop(0)
        path = inside(roots[root], location)
        if path is None:
            continue
        count, deeper = 0, []
        with contextlib.suppress(OSError), os.scandir(path) as entries:
            for entry in entries:
                left -= 1
                if left <= 0 or time.monotonic() > until:
                    is_over = True
                    break
                if entry.name.startswith("."):
                    continue
                if entry.is_dir(follow_symlinks=False):
                    deeper.append(f"{location}/{entry.name}" if location else entry.name)
                elif _is_picture(entry.name):
                    count += 1
        if count:
            found.append({
                "id": f"{SOURCE}{root}/{location}" if location else f"{SOURCE}{root}",
                "name": " / ".join(location.split("/")) if location else root, "count": count,
            })
        if depth < MAX_DEPTH:
            waiting += [(depth + 1, root, one) for one in sorted(deeper, key=str.casefold)]
    return found


def look_for_pictures(base: str, location: str) -> list[tuple[int, str, int]] | None:
    """``(when the file changed, its name, its size)``, the newest first. None
    when there is no such folder."""
    path = inside(base, location)
    if path is None or not os.path.isdir(path):
        return None

    def files() -> Any:
        left = MAX_ENTRIES
        with os.scandir(path) as entries:
            for entry in entries:
                left -= 1
                if left <= 0:
                    return
                if not _is_picture(entry.name):
                    continue
                with contextlib.suppress(OSError):
                    if entry.is_symlink() and inside(base, f"{location}/{entry.name}" if location else entry.name) is None:
                        continue
                    held = entry.stat()
                    if stat.S_ISREG(held.st_mode) and 0 < held.st_size <= MAX_BYTES:
                        yield max(0, int(held.st_mtime)), entry.name, held.st_size

    try:
        return heapq.nlargest(MAX_PICTURES, files())
    except OSError:
        return None


def read_picture(base: str, location: str, width: int, zone: tzinfo) -> tuple[bytes, int | None] | None:
    """The picture as a small JPEG and when it was taken. None for a file that
    is gone, too large, no picture or not in the folder any more."""
    path = inside(base, location)
    if path is None or not _is_picture(os.path.basename(path)):
        return None
    try:
        # Nothing on the way was a link a moment ago; the last part cannot
        # have become one, and a pipe does not hold the thread.
        handle = os.open(path, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0))
    except OSError:
        return None
    with os.fdopen(handle, "rb") as file:
        held = os.fstat(file.fileno())
        if not stat.S_ISREG(held.st_mode) or not 0 < held.st_size <= MAX_BYTES:
            return None
        try:
            return _drawn(file, width, zone)
        except Exception as err:  # noqa: BLE001 (a broken file has many ways to say so)
            _LOGGER.debug("A picture could not be read: %s", type(err).__name__)
            return None


def _drawn(file: Any, width: int, zone: tzinfo) -> tuple[bytes, int | None] | None:
    from PIL import Image

    with Image.open(file, formats=FORMATS) as image:
        is_jpeg = image.format in ("JPEG", "MPO")
        if image.width * image.height > (MAX_JPEG_PIXELS if is_jpeg else MAX_PIXELS):
            return None
        exif = image.getexif()
        at, profile = _taken(exif, zone), image.info.get("icc_profile")
        turned = exif.get(0x0112) in (5, 6, 7, 8)
        wide, high = (image.height, image.width) if turned else (image.width, image.height)
        share = min(1.0, width / wide, width * HIGH / high)
        size = max(1, round(wide * share)), max(1, round(high * share))
        own = size[::-1] if turned else size
        if is_jpeg:
            image.draft("RGB", own)
        image.load()
        drawn: Any = image
        if drawn.mode in ("P", "PA", "LA", "RGBA") or "transparency" in drawn.info:
            clear = drawn.convert("RGBA").resize(own, Image.Resampling.LANCZOS)
            drawn = Image.new("RGB", own, (255, 255, 255))
            drawn.paste(clear, mask=clear.getchannel("A"))
        else:
            if drawn.mode != "RGB" and not (profile and drawn.mode == "CMYK"):
                drawn, profile = drawn.convert("RGB"), None
            drawn = drawn.resize(own, Image.Resampling.LANCZOS)
        drawn = _plain_colors(drawn, profile)
        # Turned by hand: what was drawn anew has no exif of its own.
        turn = {
            2: Image.Transpose.FLIP_LEFT_RIGHT, 3: Image.Transpose.ROTATE_180, 4: Image.Transpose.FLIP_TOP_BOTTOM,
            5: Image.Transpose.TRANSPOSE, 6: Image.Transpose.ROTATE_270, 7: Image.Transpose.TRANSVERSE,
            8: Image.Transpose.ROTATE_90,
        }.get(exif.get(0x0112))
        if turn is not None:
            drawn = drawn.transpose(turn)
        # Onto a new one: a comment in the file would go along with the old.
        clean = Image.new("RGB", drawn.size)
        clean.paste(drawn)
    out = io.BytesIO()
    clean.save(out, "JPEG", quality=QUALITY, optimize=True)
    return out.getvalue(), at


def _plain_colors(image: Any, profile: Any) -> Any:
    """In the colors every screen has: a phone's picture has more, and looks
    pale without its profile, which does not go along."""
    if profile:
        try:
            from PIL import ImageCms

            return ImageCms.profileToProfile(
                image, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile("sRGB"), outputMode="RGB"
            )
        except Exception:  # noqa: BLE001 (a profile that is none, or a Pillow without them)
            _LOGGER.debug("A picture's profile could not be used")
    return image if image.mode == "RGB" else image.convert("RGB")


def _taken(exif: Any, zone: tzinfo) -> int | None:
    """When it was taken. A camera that names no time zone was at home."""
    try:
        more = exif.get_ifd(0x8769)
        text = more.get(36867) or more.get(36868)
        if not isinstance(text, str):
            return None
        at = datetime.strptime(text.strip("\0 "), "%Y:%m:%d %H:%M:%S")
        if at.year < 1900:
            return None
        offset = more.get(36881)
        if isinstance(offset, str):
            with contextlib.suppress(ValueError):
                return int(datetime.strptime(f"{text.strip(chr(0) + ' ')} {offset.strip(chr(0) + ' ')}", "%Y:%m:%d %H:%M:%S %z").timestamp())
        return int(at.replace(tzinfo=zone).timestamp())
    except Exception:  # noqa: BLE001 (what a camera writes there is its own)
        return None


# ── the ops ───────────────────────────────────────────────────────────


def valid_width(raw: Any, most: int) -> int:
    if isinstance(raw, bool) or not isinstance(raw, int | float) or not MIN_WIDTH <= raw <= 100_000:
        raise FrameError("invalid", f"width must be a number from {MIN_WIDTH} on")
    return min(int(raw), most)


class FramePictures:
    """What each user was given a list of, and the work on it."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        # user → id → (media folder, the place in it)
        self._given: OrderedDict[str, OrderedDict[str, tuple[str, str]]] = OrderedDict()
        self._folders: tuple[float, list[dict[str, Any]]] | None = None
        self._looking = asyncio.Lock()
        self._turns = asyncio.Semaphore(AT_ONCE)
        self._waiting = 0

    def _roots(self) -> dict[str, str]:
        held = getattr(self._hass.config, "media_dirs", None)
        return dict(held) if isinstance(held, Mapping) else {}

    async def _checked(self, user_id: str | None) -> str:
        """The name the user's ids are kept under."""
        if user_id is None:
            # A device paired before users were bound.
            return ""
        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise FrameError("not_permitted", "this user may not look at pictures")
        return user_id

    async def _work[T](self, job: Callable[..., T], *args: Any) -> T:
        """Run in the executor when it is its turn. An ask that is given up does
        not make room before its thread is done."""
        if self._waiting >= MAX_WAITING:
            raise FrameError("too_many", "too many pictures at once, try again in a moment")
        self._waiting += 1

        async def run() -> T:
            try:
                async with self._turns:
                    return await self._hass.async_add_executor_job(job, *args)
            finally:
                self._waiting -= 1

        return await asyncio.shield(self._hass.async_create_task(run()))

    async def async_folders(self, user_id: str | None) -> dict[str, Any]:
        await self._checked(user_id)
        async with self._looking:
            if self._folders is None or time.monotonic() - self._folders[0] > FOLDERS_FOR_S:
                found = await self._work(look_for_folders, self._roots())
                self._folders = time.monotonic(), found
            return {"folders": [dict(one) for one in self._folders[1]]}

    async def async_list(self, source: Any, user_id: str | None) -> dict[str, Any]:
        user = await self._checked(user_id)
        if not isinstance(source, str) or not source.startswith(SOURCE) or len(source) > 1000:
            raise FrameError("invalid", "source must be a folder of Home Assistant's own media")
        from homeassistant.helpers import instance_id

        key = (await instance_id.async_get(self._hass)).encode()[:64]
        root, _, location = source[len(SOURCE):].partition("/")
        base = self._roots().get(root)
        found = await self._work(look_for_pictures, base, location) if base is not None else None
        if found is None:
            raise FrameError("not_found", "no such folder")
        pictures, seen = [], blake2b(digest_size=6)
        given = self._given.setdefault(user, OrderedDict())
        self._given.move_to_end(user)
        while len(self._given) > MAX_USERS:
            self._given.popitem(last=False)
        # The oldest of the list first, so the newest is the last to go.
        for at, name, size in reversed(found):
            place = f"{location}/{name}" if location else name
            seen.update(repr((place, at, size)).encode("utf-8", "surrogatepass"))
            picture_id = blake2b(
                repr((user, root, place, at, size)).encode("utf-8", "surrogatepass"), key=key, digest_size=16
            ).hexdigest()
            given[picture_id] = (root, place)
            given.move_to_end(picture_id)
            title = os.path.splitext(name)[0].encode("utf-8", "replace").decode()
            pictures.append({"id": picture_id, "at": at, "name": title})
        while len(given) > MAX_IDS:
            given.popitem(last=False)
        pictures.reverse()
        return {"rev": int.from_bytes(seen.digest()), "pictures": pictures}

    async def async_picture(self, picture_id: Any, width: Any, user_id: str | None, most: int = MAX_WIDTH) -> dict[str, Any]:
        from homeassistant.util import dt as dt_util

        user = await self._checked(user_id)
        wide = valid_width(width, most)
        place = self._given.get(user, {}).get(picture_id) if isinstance(picture_id, str) else None
        base = self._roots().get(place[0]) if place is not None else None
        if place is None or base is None:
            raise FrameError("not_found", "ask for the list first")
        drawn = await self._work(read_picture, base, place[1], wide, dt_util.get_default_time_zone())
        if drawn is None:
            raise FrameError("no_picture", "that picture could not be had")
        jpeg, at = drawn
        return {"jpeg": base64.b64encode(jpeg).decode(), **({"at": at} if at is not None else {})}


@callback
def frame_pictures(hass: HomeAssistant) -> FramePictures:
    """The home's one, made on the first ask. It outlives a reload of the
    integration, so a frame goes on."""
    held = hass.data.get(_DATA_KEY)
    if held is None:
        held = hass.data[_DATA_KEY] = FramePictures(hass)
    return held
