"""Pictures of Home Assistant's own media folders, for the clock of an iPad on
the wall (app repo ``docs/ipad_hub_plan_2027-01.md``, section 5; capability
``frame_pictures``).

Three signed ops, and ``frame_folders`` over the panel's WebSocket:

* ``frame_folders`` ``{}``: ``{"folders": [{"id", "name", "count"}]}``, every
  folder with a picture in it or below it, at most :data:`MAX_FOLDERS`, those
  nearest to the top first when there are more. An id is
  the folder's ``media-source://media_source/...``, what the setting keeps.
* ``frame_list`` ``{source}``: ``{"rev", "pictures": [{"id"}]}``, those of the
  folder and of the folders in it, the newest file first, at most
  :data:`MAX_PICTURES`. ``rev`` changes when the list does.
* ``frame_picture`` ``{id, width?}``: ``{"jpeg": base64, "at"?}``, at most
  ``width`` (and :data:`MAX_SIDE`) pixels on its long side, the right way up,
  with nothing left in it but the picture. ``at`` is when it was taken, as the
  camera wrote it ("2026-07-04T18:30:00", no time zone).

An id of a picture is a hash and is good only for somebody ``frame_list`` gave
it to. What was given is kept in memory: after a restart it is ``not_found``,
and the device asks for the list again. The ids are the same as before then,
unless a file changed.

Nothing outside the media folders is read: a path is checked as written and
again with every link followed, a link to a folder is never entered, and the
file that is opened is not a link. Hidden files, and the small copies a NAS
keeps beside its pictures, are left out.

Files and pictures are read in worker threads, one picture at a time for each
device and one at a time in all: a large one takes a few hundred megabytes, and
Home Assistant may run on a small computer.
"""

from __future__ import annotations

import asyncio
import base64
from collections import OrderedDict
from collections.abc import Callable, Iterator, Mapping
from dataclasses import dataclass
import hashlib
import heapq
import io
import logging
import os
import re
import stat
import time
from typing import Any

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

PREFIX = "media-source://media_source/"
ENDINGS = (".jpg", ".jpeg", ".png", ".webp", ".gif")
FORMATS = ("JPEG", "PNG", "WEBP", "GIF")

MAX_PICTURES = 500
MAX_FOLDERS = 200
MAX_DEPTH = 8
# One look at a folder ends after so many files or seconds, with what it has:
# the folder may be a whole archive on a slow NAS.
MAX_ENTRIES = 60_000
TIME_LIMIT = 12.0
# Asking again within this time is answered from the last look.
FRESH_FOR = 30.0

MAX_SIDE = 2400
MIN_SIDE = 200
MAX_BYTES = 40 * 1024 * 1024
# A JPEG is read at half its size or less. One that comes in passes
# (progressive) is held whole while it is read, and so is every other kind. With
# these limits the worst of each took about 300 MB when it was measured.
MAX_JPEG_PIXELS = 110_000_000
MAX_PROGRESSIVE_PIXELS = 36_000_000
MAX_PRINT_PIXELS = 24_000_000
MAX_PIXELS = 42_000_000
MAX_OTHER_PIXELS = 25_000_000
MAX_WEBP_PIXELS = 14_000_000
QUALITY = 85

# What is remembered: the lists of so many people, so many for each.
MAX_READERS = 50
MAX_LISTS = 4
# One that is drawn and one that waits; a device that asks for more is refused.
MAX_WAITING = 3

_SKIPPED = frozenset({"@eadir", "#recycle", "#snapshot", "$recycle.bin", "lost+found", "__macosx"})


class FrameError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass(frozen=True)
class Found:
    """A picture in a folder: ``path`` is the real one, all links followed."""

    id: str
    root: str
    path: str
    changed: int


def _is_inside(path: str, root: str) -> bool:
    return path == root or path.startswith(root.rstrip(os.sep) + os.sep)


def _is_shown(name: str) -> bool:
    return not name.startswith(".") and name.casefold() not in _SKIPPED


def _is_picture(name: str) -> bool:
    return name.casefold().endswith(ENDINGS)


def split_source(source: Any, media_dirs: Mapping[str, str]) -> tuple[str, str, list[str]]:
    """The media folder's name, its real path and the folders down to what
    ``source`` names. Raises ``not_found`` for anything that is no plain way
    down from one of the media folders."""
    missing = FrameError("not_found", "no such folder")
    if not isinstance(source, str) or not source.startswith(PREFIX) or len(source) > 2000:
        raise missing
    name, *parts = source[len(PREFIX) :].rstrip("/").split("/")
    base = media_dirs.get(name)
    if not isinstance(base, str) or not base:
        raise missing
    if len(parts) > MAX_DEPTH or any(
        part in ("", ".", "..") or "\\" in part or not part.isprintable() or not _is_shown(part) for part in parts
    ):
        raise missing
    return name, os.path.realpath(base), parts


def folder_path(source: Any, media_dirs: Mapping[str, str]) -> tuple[str, str]:
    """The real paths of the media folder and of the folder in it. A link that
    leads out of the media folder is ``not_found``."""
    _name, root, parts = split_source(source, media_dirs)
    try:
        path = os.path.realpath(os.path.join(root, *parts))
        if not _is_inside(path, root) or not os.path.isdir(path):
            raise FrameError("not_found", "no such folder")
    except (OSError, ValueError) as err:
        raise FrameError("not_found", "no such folder") from err
    return root, path


class _Look:
    """The limits one look at the folders has, over all of them."""

    def __init__(self) -> None:
        self._until = time.monotonic() + TIME_LIMIT
        self._left = MAX_ENTRIES

    @property
    def is_over(self) -> bool:
        return self._left <= 0 or time.monotonic() > self._until

    def walk(self, path: str, depth: int = 0) -> Iterator[tuple[tuple[str, ...], os.DirEntry[str]]]:
        """Every picture file, with the folders down to it. What cannot be
        read is left out."""
        stack: list[tuple[str, tuple[str, ...]]] = [(path, ())]
        while stack and not self.is_over:
            at, parts = stack.pop()
            deeper: list[tuple[str, tuple[str, ...]]] = []
            try:
                with os.scandir(at) as entries:
                    for entry in entries:
                        self._left -= 1
                        if self.is_over:
                            break
                        # A name that is no text cannot be asked for again.
                        if not _is_shown(entry.name) or not entry.name.isprintable():
                            continue
                        try:
                            # A link to a folder may lead anywhere, also back.
                            if entry.is_dir(follow_symlinks=False):
                                if depth + len(parts) < MAX_DEPTH:
                                    deeper.append((entry.path, (*parts, entry.name)))
                            elif _is_picture(entry.name) and entry.is_file():
                                yield parts, entry
                        except OSError:
                            continue
            except OSError:
                continue
            # The last name is looked at first: folders are mostly named by year
            # or day, and a look that ends early has the newest then.
            stack += sorted(deeper)


def find_folders(media_dirs: Mapping[str, str]) -> list[dict[str, Any]]:
    """Every folder with pictures, each with how many it and the folders in it
    have. Runs in a worker thread."""
    look = _Look()
    out: list[dict[str, Any]] = []
    depths: list[int] = []
    for name, base in media_dirs.items():
        if "/" in name or not isinstance(base, str):
            continue
        counts: dict[tuple[str, ...], int] = {}
        for parts, _entry in look.walk(os.path.realpath(base)):
            for depth in range(len(parts) + 1):
                counts[parts[:depth]] = counts.get(parts[:depth], 0) + 1
        # "local" is what Home Assistant calls its one folder.
        whole = "Media" if name == "local" else name
        for parts, count in sorted(counts.items(), key=lambda one: [part.casefold() for part in one[0]]):
            out.append({
                "id": PREFIX + "/".join((name, *parts)),
                "name": " / ".join(parts) if parts else whole,
                "count": count,
            })
            depths.append(len(parts))
    if len(out) <= MAX_FOLDERS:
        return out
    # A folder for each day must not leave out the other years, or the next
    # media folder: those at the top are kept.
    kept = sorted(range(len(out)), key=depths.__getitem__)[:MAX_FOLDERS]
    return [out[at] for at in sorted(kept)]


def find_pictures(source: Any, media_dirs: Mapping[str, str]) -> list[Found]:
    """The pictures of a folder, the newest first. Runs in a worker thread."""
    root, path = folder_path(source, media_dirs)
    depth = 0 if path == root else len(os.path.relpath(path, root).split(os.sep))

    def found() -> Iterator[tuple[int, str, str, int]]:
        for _parts, entry in _Look().walk(path, depth):
            try:
                real = os.path.realpath(entry.path) if entry.is_symlink() else entry.path
                if not _is_inside(real, root):
                    continue
                info = entry.stat()
            except (OSError, ValueError):
                continue
            yield info.st_mtime_ns, real, entry.path, info.st_size

    out: dict[str, Found] = {}
    for changed, real, _shown, size in heapq.nlargest(MAX_PICTURES, found()):
        key = hashlib.sha256(f"{real}\0{changed}\0{size}".encode("utf-8", "surrogatepass")).hexdigest()[:20]
        out.setdefault(key, Found(key, root, real, changed))
    return list(out.values())


def read_file(found: Found) -> bytes:
    """The file, looked at again: it may be another one since the list."""
    missing = FrameError("not_found", "this picture is gone")
    try:
        if not _is_inside(os.path.realpath(found.path), found.root) or os.path.realpath(found.path) != found.path:
            raise missing
        handle = os.open(found.path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK | getattr(os, "O_CLOEXEC", 0))
    except PermissionError as err:
        raise FrameError("no_picture", "Home Assistant may not open this file") from err
    except (OSError, ValueError) as err:
        raise missing from err
    with os.fdopen(handle, "rb") as file:
        info = os.fstat(file.fileno())
        if not stat.S_ISREG(info.st_mode):
            raise missing
        if info.st_size > MAX_BYTES:
            raise FrameError("no_picture", "this file is too large")
        try:
            data = file.read(MAX_BYTES + 1)
        except OSError as err:
            raise missing from err
    if len(data) > MAX_BYTES:
        raise FrameError("no_picture", "this file is too large")
    return data


_TAKEN = re.compile(r"(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)")


# How a camera was held (EXIF's Orientation), as Pillow's `Transpose`.
_TURNS = {2: 0, 3: 3, 4: 1, 5: 5, 6: 4, 7: 6, 8: 2}


def _taken(exif: Any) -> str | None:
    """When the camera took it, "2026-07-04T18:30:00"."""
    try:
        # DateTimeOriginal is in a part of its own.
        said = exif.get_ifd(0x8769).get(0x9003) or exif.get(0x0132)
    except Exception:  # noqa: BLE001 (broken data of some camera)
        return None
    match = _TAKEN.match(said) if isinstance(said, str) else None
    if match is None or match[1] == "0000" or match[2] == "00":
        return None
    return f"{match[1]}-{match[2]}-{match[3]}T{match[4]}"


def draw(data: bytes, side: int) -> tuple[bytes, str | None]:
    """The picture as a plain JPEG of at most ``side`` pixels, and when it was
    taken. Runs in a worker thread."""
    from PIL import Image

    try:
        with Image.open(io.BytesIO(data), formats=FORMATS) as opened:
            # A second picture in the same file (an iPhone's depth) is not read.
            is_jpeg = opened.format in ("JPEG", "MPO")
            most = MAX_WEBP_PIXELS if opened.format == "WEBP" else MAX_OTHER_PIXELS
            if is_jpeg:
                most = MAX_JPEG_PIXELS
                if opened.info.get("progressive"):
                    # Made for print it has four colors, each as large as the picture.
                    most = MAX_PRINT_PIXELS if opened.mode == "CMYK" else MAX_PROGRESSIVE_PIXELS
            if opened.width * opened.height > most:
                raise FrameError("no_picture", "this picture is too large")
            exif = opened.getexif()
            at, turned = _taken(exif), exif.get(0x0112)
            profile = opened.info.get("icc_profile")
            share = side / max(opened.size)
            if is_jpeg and share < 1:
                opened.draft("RGB", (round(opened.width * share) or 1, round(opened.height * share) or 1))
                if opened.width * opened.height > MAX_PIXELS:
                    raise FrameError("no_picture", "this picture is too large")
            image: Any = opened
            if image.mode not in ("RGB", "RGBA", "L"):
                has_clear = image.mode in ("LA", "PA", "La", "RGBa") or "transparency" in image.info
                image = image.convert("RGBA" if has_clear else "RGB")
            image.thumbnail((side, side))
            if image.mode == "RGBA":
                # The wall is black behind it.
                small = Image.new("RGB", image.size, (0, 0, 0))
                small.paste(image, mask=image.getchannel("A"))
                image = small
            image = _plain_colors(image, profile)
            if turned in _TURNS:
                image = image.transpose(Image.Transpose(_TURNS[turned]))
            # Made anew from its points: nothing that was in the file is in it.
            plain = Image.new("RGB", image.size)
            plain.paste(image)
            out = io.BytesIO()
            plain.save(out, "JPEG", quality=QUALITY, optimize=True, progressive=False)
            return out.getvalue(), at
    except FrameError:
        raise
    except Exception as err:  # noqa: BLE001 (Pillow has an error of its own per format)
        _LOGGER.debug("A picture could not be read: %s", type(err).__name__)
        raise FrameError("no_picture", "this file is no picture that can be read") from err


def _plain_colors(image: Any, profile: Any) -> Any:
    """In the colors every screen knows: a phone's picture would be pale
    without the profile that goes."""
    if image.mode != "RGB":
        image = image.convert("RGB")
    if not isinstance(profile, bytes) or not profile:
        return image
    try:
        from PIL import ImageCms

        known = ImageCms.ImageCmsProfile(io.BytesIO(profile))
        if "srgb" in ImageCms.getProfileDescription(known).casefold():
            return image
        return ImageCms.profileToProfile(image, known, ImageCms.createProfile("sRGB"), outputMode="RGB") or image
    except Exception as err:  # noqa: BLE001 (a profile for another kind of picture, or Pillow without it)
        _LOGGER.debug("The colors of a picture were left as they are: %s", type(err).__name__)
        return image


class FramePictures:
    """What was given to whom, and who waits for a picture."""

    def __init__(
        self,
        media_dirs: Callable[[], Mapping[str, str]],
        in_thread: Callable[..., Any],
        may_see: Callable[[str | None], Any],
        now: Callable[[], float] = time.monotonic,
    ) -> None:
        self._media_dirs = media_dirs
        self._in_thread = in_thread
        self._may_see = may_see
        self._now = now
        # By person, the folders they asked for with the pictures in each.
        self._given: OrderedDict[str | None, OrderedDict[str, dict[str, Found]]] = OrderedDict()
        self._lists: dict[str, tuple[float, list[Found]]] = {}
        self._folders: tuple[float, list[dict[str, Any]]] | None = None
        self._looks = asyncio.Lock()
        self._drawing = asyncio.Semaphore(1)
        self._turns: dict[str, asyncio.Lock] = {}
        self._waiting: dict[str, int] = {}

    async def _checked(self, user_id: str | None) -> None:
        if not await self._may_see(user_id):
            raise FrameError("not_permitted", "this user may not see the home's pictures")

    async def async_folders(self, user_id: str | None, anew: bool = False) -> dict[str, Any]:
        """``anew``: somebody just put pictures there and asks for another look."""
        await self._checked(user_id)
        async with self._looks:
            if anew or self._folders is None or self._now() - self._folders[0] > FRESH_FOR:
                found = await self._in_thread(find_folders, dict(self._media_dirs()))
                self._folders = (self._now(), found)
            return {"folders": self._folders[1]}

    async def async_list(self, source: Any, user_id: str | None) -> dict[str, Any]:
        await self._checked(user_id)
        media_dirs = dict(self._media_dirs())
        split_source(source, media_dirs)
        async with self._looks:
            self._lists = {key: one for key, one in self._lists.items() if self._now() - one[0] <= FRESH_FOR}
            if source not in self._lists:
                self._lists[source] = (self._now(), await self._in_thread(find_pictures, source, media_dirs))
            pictures = self._lists[source][1]
        given = self._given.setdefault(user_id, OrderedDict())
        self._given.move_to_end(user_id)
        given[source] = {one.id: one for one in pictures}
        given.move_to_end(source)
        while len(given) > MAX_LISTS:
            given.popitem(last=False)
        while len(self._given) > MAX_READERS:
            self._given.popitem(last=False)
        rev = hashlib.sha256("\n".join(one.id for one in pictures).encode()).hexdigest()[:16]
        return {"rev": rev, "pictures": [{"id": one.id} for one in pictures]}

    async def async_picture(self, picture_id: Any, width: Any, user_id: str | None, device: str) -> dict[str, Any]:
        await self._checked(user_id)
        found = next(
            (
                pictures[picture_id]
                for pictures in reversed(self._given.get(user_id, OrderedDict()).values())
                if isinstance(picture_id, str) and picture_id in pictures
            ),
            None,
        )
        if found is None:
            raise FrameError("not_found", "ask for the list first")
        side = MAX_SIDE
        if isinstance(width, (int, float)) and not isinstance(width, bool) and width == width:
            side = int(min(MAX_SIDE, max(MIN_SIDE, width)))
        if self._waiting.get(device, 0) >= MAX_WAITING:
            raise FrameError("too_many", "one picture after the other")
        self._waiting[device] = self._waiting.get(device, 0) + 1
        try:
            async with self._turns.setdefault(device, asyncio.Lock()), self._drawing:
                jpeg, at = await self._in_thread(_read_and_draw, found, side)
        finally:
            self._waiting[device] -= 1
            if not self._waiting[device]:
                del self._waiting[device]
                self._turns.pop(device, None)
        return {"jpeg": base64.b64encode(jpeg).decode(), **({"at": at} if at is not None else {})}


def _read_and_draw(found: Found, side: int) -> tuple[bytes, str | None]:
    return draw(read_file(found), side)


def frame_pictures(hass: Any) -> FramePictures:
    """The one of this home, made when it is first asked for."""
    known = hass.data.get(f"{DOMAIN}_frame_pictures")
    if known is None:

        async def may_see(user_id: str | None) -> bool:
            # A device paired before users were bound reads the home, as for
            # the other ops. Home Assistant shows its media to everybody who
            # may sign in.
            if user_id is None:
                return True
            user = await hass.auth.async_get_user(user_id)
            return user is not None and bool(user.is_active)

        known = FramePictures(lambda: hass.config.media_dirs, hass.async_add_executor_job, may_see)
        hass.data[f"{DOMAIN}_frame_pictures"] = known
    return known
