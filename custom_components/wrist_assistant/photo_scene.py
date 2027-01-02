"""A photo you can control: pictures of a room or a remote, and their spots.

App repo ``docs/night_plan_2027-01.md``, section 5, capability ``photo_scene``.
A scene is a picture and the places in it that do something::

    {"v": 1, "id": <UUID>, "name", "kind": "room" | "remote",
     "size": [width, height], "dark"?: <picture>, "lit": <picture>,
     "spots": [{"id": <UUID>, "x", "y", "w", "h", "entity"?, "command"?,
                "action"?: {...}, "name"?,
                "light"?: {"picture", "gain", "color"?: [r, g, b]}}]}

``x`` and ``y`` are the middle of a spot and ``w`` and ``h`` its size, all 0 to
1 of the picture. ``dark`` is the room with its lamps off, ``lit`` with all of
them on. A lamp's ``light`` is what it alone adds, in linear light times
``gain``, and ``color`` what the lamp's color was then. So a device draws any
mix from these few: dark, plus every light times its level in its color, with
the fine detail of ``lit``. A remote has only ``lit``. ``action`` is a tile's
tap action (``TapActionTypes`` in the app), ``command`` a button of a ``remote``
or a player. A key this version does not know is kept.

A picture is a JPEG named by what is in it, so a device that has the name has
the picture. ``dark`` and ``lit`` are at most 2048 px and 1.5 MB, a light 512
px. They lie beside the store, a folder for each scene, and one that no scene
names any more goes a day later.

A scene belongs to the person who made it, or to the device for one paired
before users were bound. ``rev`` goes up with each save, and a save names the
one it was made from: another one since is a ``conflict``. An entity that is
renamed is followed; one that is removed stays, for the person to see. The
photos of a Home Assistant user who is removed go with them, but for one on a
page of somebody else's device: that one stays and is nobody's, so only an
administrator removes it. Those of a device that had no user become its user's
when it gets one.

Home Assistant answers with nothing at all when the list itself is broken. With
pictures there, that is a lost list and not a home without photos (``lost``): no
picture is swept, and a photo it does not know "cannot be read right now", so no
device drops its own copy. New ones are made as ever.

``mark`` names what is in a scene: after a restored backup of Home Assistant the
same ``rev`` can be another scene.
"""

from __future__ import annotations

import asyncio
import base64
import binascii
import copy
import hashlib
import json
import logging
import math
import os
import re
import shutil
import time
from collections.abc import Callable, Collection
from pathlib import Path
from typing import Any

from .page_images import jpeg_size

_LOGGER = logging.getLogger(__name__)

STORE_KEY = "wrist_assistant.photo_scenes"
STORE_VERSION = 1
# Not the store's name: that is a file in the same place.
FOLDER = "wrist_assistant.photo_scene_pictures"
ENTITY_PREFIX = "photo_scene."
# An owner that is a device (put_back.person_of).
DEVICE_PREFIX = "device:"
# The owner of a photo whose user was removed and that somebody else still shows.
NOBODY = ""

KINDS = ("room", "remote")
MAX_SCENES = 60
MAX_SPOTS = 80
MAX_NAME = 60
MAX_BYTES = 128 * 1024
MAX_SIDE = 2048
MAX_LIGHT_SIDE = 512
MIN_SIDE = 32
MAX_PICTURE = 1536 * 1024
MAX_LIGHT = 256 * 1024
# Of one scene, those that no save names yet too.
MAX_PICTURES = 120
# An editor's Undo may name a picture again.
KEEP_UNNAMED_S = 24 * 3600

_UUID = re.compile(r"[0-9A-Fa-f]{8}(?:-[0-9A-Fa-f]{4}){3}-[0-9A-Fa-f]{12}")
_ENTITY = re.compile(r"[a-z0-9_]+\.[a-z0-9_]+")
_PICTURE = re.compile(r"[0-9a-f]{32}")


class PhotoSceneError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str, **more: Any) -> None:
        super().__init__(message)
        self.code, self.message, self.more = code, message, more


# ── the rules ─────────────────────────────────────────────────────────


def _bad(message: str) -> PhotoSceneError:
    return PhotoSceneError("invalid", message)


def scene_id_of(raw: Any) -> str:
    """An id as it is kept: in upper case, as the apps write theirs."""
    if not isinstance(raw, str) or not _UUID.fullmatch(raw):
        raise _bad("id must be a UUID")
    return raw.upper()


def tile_entity_id(scene_id: str) -> str:
    return f"{ENTITY_PREFIX}{scene_id}"


def _share(raw: Any, where: str, least: float = 0.0) -> float:
    if isinstance(raw, bool) or not isinstance(raw, (int, float)) or not math.isfinite(raw) or not least <= raw <= 1:
        raise _bad(f"{where} must be a number from {least:g} to 1")
    return round(float(raw), 4)


def _name(raw: Any, where: str) -> str:
    if not isinstance(raw, str) or not raw.strip() or len(raw.strip()) > MAX_NAME:
        raise _bad(f"{where} must be a text of at most {MAX_NAME} characters")
    return raw.strip()


def _picture(raw: Any, where: str) -> str:
    if not isinstance(raw, str) or not _PICTURE.fullmatch(raw):
        raise _bad(f"{where} must be the name of a picture")
    return raw


def _light(raw: Any, where: str) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise _bad(f"{where} must be an object")
    gain = raw.get("gain")
    if isinstance(gain, bool) or not isinstance(gain, (int, float)) or not 0 < gain <= 1000:
        raise _bad(f"{where}.gain must be a number over 0")
    out = {**raw, "picture": _picture(raw.get("picture"), f"{where}.picture"), "gain": round(float(gain), 4)}
    if (color := raw.get("color")) is not None:
        if not isinstance(color, list) or len(color) != 3:
            raise _bad(f"{where}.color must be three numbers")
        out["color"] = [_share(part, f"{where}.color") for part in color]
    return out


def _spot(raw: Any, where: str) -> dict[str, Any]:
    if not isinstance(raw, dict):
        raise _bad(f"{where} must be an object")
    out = {key: value for key, value in raw.items() if value is not None}
    if not isinstance(raw.get("id"), str) or not _UUID.fullmatch(raw["id"]):
        raise _bad(f"{where}.id must be a UUID")
    for key in ("x", "y"):
        out[key] = _share(raw.get(key), f"{where}.{key}")
    for key in ("w", "h"):
        out[key] = _share(raw.get(key), f"{where}.{key}", 0.005)
    if "entity" in out and (not isinstance(out["entity"], str) or not _ENTITY.fullmatch(out["entity"])):
        raise _bad(f"{where}.entity must be an entity id")
    if "command" in out and (not isinstance(out["command"], str) or not 0 < len(out["command"]) <= 200):
        raise _bad(f"{where}.command must be a short text")
    if "action" in out and (not isinstance(out["action"], dict) or not isinstance(out["action"].get("type"), str)):
        raise _bad(f"{where}.action must be an action with a type")
    if "entity" not in out and "action" not in out:
        raise _bad(f"{where} needs an entity or an action")
    if "name" in out:
        out["name"] = _name(out["name"], f"{where}.name")
    if "light" in out:
        out["light"] = _light(out["light"], f"{where}.light")
    return out


def check_scene(raw: Any) -> dict[str, Any]:
    """The scene as it is kept, or a refusal that says where it is wrong."""
    if not isinstance(raw, dict):
        raise _bad("scene must be an object")
    out = {key: value for key, value in raw.items() if value is not None}
    out["v"] = 1
    out["id"] = scene_id_of(raw.get("id"))
    out["name"] = _name(raw.get("name"), "name")
    if raw.get("kind") not in KINDS:
        raise _bad("kind must be room or remote")
    size = raw.get("size")
    if not isinstance(size, list) or len(size) != 2 or not all(
        isinstance(side, int) and not isinstance(side, bool) and MIN_SIDE <= side <= MAX_SIDE for side in size
    ):
        raise _bad(f"size must be two whole numbers from {MIN_SIDE} to {MAX_SIDE}")
    out["lit"] = _picture(raw.get("lit"), "lit")
    if "dark" in out:
        out["dark"] = _picture(out["dark"], "dark")
    spots = raw.get("spots")
    if not isinstance(spots, list) or len(spots) > MAX_SPOTS:
        raise _bad(f"spots must be a list of at most {MAX_SPOTS}")
    out["spots"] = [_spot(spot, f"spots[{at}]") for at, spot in enumerate(spots)]
    if len({spot["id"].upper() for spot in out["spots"]}) != len(spots):
        raise _bad("two spots have the same id")
    if len(json.dumps(out)) > MAX_BYTES:
        raise PhotoSceneError("too_large", "the scene is too large")
    return out


def pictures_of(scene: dict[str, Any]) -> set[str]:
    """Every picture a scene names."""
    named = {scene.get("dark"), scene.get("lit")} | {spot["light"]["picture"] for spot in scene["spots"] if "light" in spot}
    return {name for name in named if name}


def mark_of(scene: dict[str, Any]) -> str:
    """A short name for exactly this scene."""
    return hashlib.sha256(json.dumps(scene, sort_keys=True).encode()).hexdigest()[:16]


def entities_of(spot: dict[str, Any]) -> set[str]:
    """What a spot is about: its own entity and the one its action names."""
    held = (spot.get("entity"), (spot.get("action") or {}).get("entityId"))
    return {one for one in held if isinstance(one, str) and one}


def check_picture(data: bytes, is_light: bool) -> tuple[int, int]:
    """A JPEG of a size that is kept, its width and height."""
    most, side = (MAX_LIGHT, MAX_LIGHT_SIDE) if is_light else (MAX_PICTURE, MAX_SIDE)
    if len(data) > most:
        raise PhotoSceneError("too_large", f"a picture here is at most {most // 1024} KB")
    size = jpeg_size(data)
    if size is None:
        raise _bad("the picture must be a JPEG")
    if not (MIN_SIDE <= min(size) and max(size) <= side):
        raise _bad(f"a picture here is {MIN_SIDE} to {side} px on each side")
    return size


def renamed(scene: dict[str, Any], old: str, new: str) -> dict[str, Any] | None:
    """The scene with one entity under its new id, or None when it has none."""
    if not any(old in entities_of(spot) for spot in scene["spots"]):
        return None
    scene = copy.deepcopy(scene)
    for spot in scene["spots"]:
        if spot.get("entity") == old:
            spot["entity"] = new
        if (spot.get("action") or {}).get("entityId") == old:
            spot["action"]["entityId"] = new
    return scene


# ── the store ─────────────────────────────────────────────────────────


class PhotoScenes:
    """The home's scenes, each ``{"owner", "rev", "scene"}``."""

    def __init__(self, hass: Any, now: Callable[[], float] = time.time) -> None:
        from homeassistant.helpers.storage import Store

        self._hass = hass
        self._now = now
        self._store = Store(hass, STORE_VERSION, STORE_KEY)
        self._dir = Path(hass.config.path(".storage", FOLDER))
        self._scenes: dict[str, dict[str, Any]] = {}
        # A file that cannot be read is left alone, and nothing is saved over it.
        self._is_readable = False
        # The list got lost, its pictures did not.
        self._is_lost = False
        self._has_saved = False
        self._lock = asyncio.Lock()

    async def async_load(self) -> None:
        try:
            data = await self._store.async_load()
            held = data.get("scenes") if isinstance(data, dict) else None
            self._has_saved = held is not None
            self._is_lost = data.get("lost") is True if self._has_saved else await self._hass.async_add_executor_job(self._has_folders)
            for scene_id, row in (held or {}).items():
                try:
                    scene = check_scene(row["scene"])
                    self._scenes[scene_id] = {"owner": str(row["owner"]), "rev": int(row["rev"]), "scene": scene}
                except (PhotoSceneError, KeyError, TypeError, ValueError):
                    _LOGGER.warning("Left out a photo scene that cannot be read: %s", scene_id)
                    raise
        except Exception:
            _LOGGER.exception("The photo scenes cannot be read; they are left as they are")
            self._scenes = {}
            return
        self._is_readable = True
        if self._is_lost:
            _LOGGER.error("The list of photo scenes is gone, its pictures are there: they are kept. A backup brings the list back")
            return
        await self._hass.async_add_executor_job(self._sweep_folders, set(self._scenes))

    def _check(self) -> None:
        if not self._is_readable:
            raise PhotoSceneError("unavailable", "The photos cannot be read right now.")

    def _missing(self) -> PhotoSceneError:
        """What to say of a photo that is not in the list."""
        if self._is_lost:
            return PhotoSceneError("unavailable", "This photo cannot be read right now.")
        return PhotoSceneError("not_found", "That photo is not there any more.")

    async def _save(self) -> None:
        await self._store.async_save({"scenes": self._scenes, **({"lost": True} if self._is_lost else {})})
        self._has_saved = True

    # Reading.

    def row(self, scene_id: Any) -> dict[str, Any]:
        self._check()
        row = self._scenes.get(scene_id_of(scene_id))
        if row is None:
            raise self._missing()
        return row

    def rows(self) -> list[dict[str, Any]]:
        self._check()
        return sorted(self._scenes.values(), key=lambda row: (row["scene"]["name"].casefold(), row["scene"]["id"]))

    async def async_read(self, scene_id: Any, picture: Any) -> bytes:
        """A picture's bytes. Only one the scene names, or that waits for its save."""
        path = self._dir / scene_id_of(scene_id) / f"{_picture(picture, 'picture')}.jpg"
        self._check()

        def read() -> bytes | None:
            try:
                return path.read_bytes()
            except FileNotFoundError:
                return None

        data = await self._hass.async_add_executor_job(read)
        if data is None:
            raise PhotoSceneError("not_found", "That picture is not there any more.")
        return data

    # Writing.

    def _owned(self, scene_id: str, person: str) -> dict[str, Any] | None:
        row = self._scenes.get(scene_id)
        if row is not None and row["owner"] != person:
            raise PhotoSceneError("not_yours", "Somebody else made this photo.")
        return row

    async def async_put_picture(self, scene_id: Any, raw: Any, is_light: bool, person: str) -> str:
        """Keeps a picture for a scene, also before the scene is saved. Its name."""
        self._check()
        scene_id = scene_id_of(scene_id)
        self._owned(scene_id, person)
        try:
            data = base64.b64decode(raw if isinstance(raw, str) else "", validate=True)
        except (binascii.Error, ValueError) as err:
            raise _bad("data must be a picture in base64") from err
        check_picture(data, is_light)
        name = hashlib.sha256(data).hexdigest()[:32]
        folder = self._dir / scene_id

        def write() -> bool:
            folder.mkdir(parents=True, exist_ok=True)
            target = folder / f"{name}.jpg"
            if not target.exists():
                if len(files := list(folder.iterdir())) >= MAX_PICTURES:
                    row = self._scenes.get(scene_id)
                    self._tidy(files, pictures_of(row["scene"]) if row is not None else set())
                    if sum(1 for _ in folder.iterdir()) >= MAX_PICTURES:
                        return False
                partial = folder / f"{name}.part"
                partial.write_bytes(data)
                os.replace(partial, target)
            else:
                os.utime(target)
            return True

        async with self._lock:
            if scene_id not in self._scenes and len(self._scenes) >= MAX_SCENES:
                raise PhotoSceneError("full", f"A home keeps at most {MAX_SCENES} photos.")
            if not self._has_saved:
                # From the first picture on there is a list, so that one that is
                # gone is known to be lost.
                await self._save()
            if not await self._hass.async_add_executor_job(write):
                raise PhotoSceneError("full", "This photo has too many pictures. Try again tomorrow.")
        return name

    async def async_put(
        self, raw: Any, base: Any, person: str, may_read: Callable[[str], bool] = lambda _entity_id: True
    ) -> dict[str, Any]:
        """Saves a scene made from the revision ``base``, 0 for a new one. What
        was sent twice, because its answer got lost, is one save."""
        self._check()
        scene = check_scene(raw)
        if isinstance(base, bool) or not isinstance(base, int) or base < 0:
            raise _bad("base must be a whole number of 0 or more")
        scene_id = scene["id"]
        async with self._lock:
            row = self._owned(scene_id, person)
            if row is not None and row["scene"] == scene:
                return row
            rev = row["rev"] if row is not None else 0
            if row is None and base and self._is_lost:
                raise self._missing()
            if rev != base:
                raise PhotoSceneError("conflict", "This photo was changed on another device.", rev=rev)
            if row is None and len(self._scenes) >= MAX_SCENES:
                raise PhotoSceneError("full", f"A home keeps at most {MAX_SCENES} photos.")
            known = {one for spot in row["scene"]["spots"] for one in entities_of(spot)} if row is not None else set()
            asked = {one for spot in scene["spots"] for one in entities_of(spot)} - known
            if any(not may_read(one) for one in asked):
                raise PhotoSceneError("not_permitted", "You may not use one of these devices.")
            named, before = pictures_of(scene), pictures_of(row["scene"]) if row is not None else set()
            missing = await self._hass.async_add_executor_job(self._settle, scene_id, named, before - named)
            if missing:
                raise PhotoSceneError("no_picture", "A picture of this photo did not arrive.", pictures=sorted(missing))
            row = self._scenes[scene_id] = {"owner": person, "rev": rev + 1, "scene": scene}
            await self._save()
            return row

    async def async_remove(self, scene_id: Any, person: str) -> None:
        """Takes the scene away with its pictures. One that is gone is gone."""
        self._check()
        scene_id = scene_id_of(scene_id)
        async with self._lock:
            if self._owned(scene_id, person) is None:
                if self._is_lost:
                    raise self._missing()
                return
            del self._scenes[scene_id]
            await self._save()
            await self._hass.async_add_executor_job(lambda: shutil.rmtree(self._dir / scene_id, ignore_errors=True))

    async def async_drop_person(self, person: str, is_shown: Callable[[str], bool] = lambda _scene_id: False) -> None:
        """A Home Assistant user was removed: their photos go, but those that
        ``is_shown`` says somebody else's device shows. They are nobody's then."""
        for scene_id in [one for one, row in self._scenes.items() if row["owner"] == person]:
            if not is_shown(scene_id):
                await self.async_remove(scene_id, person)
                continue
            async with self._lock:
                if (row := self._owned(scene_id, person)) is not None:
                    row["owner"] = NOBODY
                    await self._save()

    async def async_sync_owners(self, user_of: Callable[[str], str | None]) -> None:
        """A device that had no Home Assistant user has one: its photos are that
        user's. Known by the id it pairs with, as its pages are."""
        async with self._lock:
            moved = False
            for row in self._scenes.values():
                if row["owner"].startswith(DEVICE_PREFIX) and (user := user_of(row["owner"][len(DEVICE_PREFIX):])):
                    row["owner"], moved = user, True
            if moved:
                await self._save()

    async def async_rename_entity(self, old: str, new: str) -> None:
        """An entity has a new id: the spots keep to it."""
        if not self._is_readable:
            return
        async with self._lock:
            moved = False
            for row in self._scenes.values():
                if (scene := renamed(row["scene"], old, new)) is not None:
                    row["scene"], row["rev"], moved = scene, row["rev"] + 1, True
            if moved:
                await self._save()

    # The files, in the executor.

    def _settle(self, scene_id: str, named: set[str], dropped: set[str]) -> set[str]:
        """Which of ``named`` are not there. Takes away what nothing has named for
        a day, counted from when it was dropped."""
        folder = self._dir / scene_id
        try:
            files = list(folder.iterdir())
        except FileNotFoundError:
            return named
        missing = named - {path.stem for path in files if path.suffix == ".jpg"}
        if missing:
            return missing
        self._tidy(files, named, dropped)
        return set()

    def _tidy(self, files: list[Path], named: set[str], dropped: Collection[str] = ()) -> None:
        now = self._now()
        for path in files:
            try:
                if path.stem in dropped:
                    os.utime(path, (now, now))
                elif path.stem not in named and now - path.stat().st_mtime > KEEP_UNNAMED_S:
                    path.unlink()
            except OSError:
                _LOGGER.debug("Could not tidy %s", path, exc_info=True)

    def _has_folders(self) -> bool:
        try:
            return any(path.is_dir() for path in self._dir.iterdir())
        except FileNotFoundError:
            return False

    def _sweep_folders(self, known: set[str]) -> None:
        """Folders of scenes that were never saved."""
        try:
            folders = list(self._dir.iterdir())
        except FileNotFoundError:
            return
        for folder in folders:
            try:
                if folder.name not in known and self._now() - folder.stat().st_mtime > KEEP_UNNAMED_S:
                    shutil.rmtree(folder, ignore_errors=True)
            except OSError:
                _LOGGER.debug("Could not tidy %s", folder, exc_info=True)


# ── its tile and its page ─────────────────────────────────────────────

# The widths of a page's grid: a watch's and an iPhone's, and an iPad's.
COLUMNS = {"watch": 12, "iphone": 12, "ipad": 36}


def tile_rows(size: list[int], columns: int) -> int:
    """How high a tile across the page is, so that its picture fits it."""
    return max(columns // 3, min(columns * 4 // 3, round(columns * size[1] / size[0])))


def check_crop(raw: Any) -> list[float] | None:
    """The part of the picture a watch shows: ``[x, y, w, h]``."""
    if raw is None:
        return None
    if not isinstance(raw, list) or len(raw) != 4:
        raise _bad("crop must be four numbers")
    x, y = (_share(raw[at], "crop") for at in (0, 1))
    w, h = (_share(raw[at], "crop", 0.05) for at in (2, 3))
    if x + w > 1.001 or y + h > 1.001:
        raise _bad("crop must lie in the picture")
    return [x, y, w, h]


def new_tile(scene: dict[str, Any], tile_id: str, kind: str, row: int, crop: list[float] | None) -> dict[str, Any]:
    """The tile of a scene across the page, under what is there. The page edit
    fills in the keys every tile has."""
    columns = COLUMNS[kind]
    size = scene["size"] if crop is None else [round(scene["size"][0] * crop[2] * 100), round(scene["size"][1] * crop[3] * 100)]
    tile: dict[str, Any] = {
        "id": tile_id.upper(),
        "entityId": tile_entity_id(scene["id"]),
        "customLabel": scene["name"],
        "icon": "photo.fill",
        "color": "#FFB340",
        "gridRow": row,
        "gridCol": 0,
        "colSpan": columns,
        "rowSpan": tile_rows(size, columns),
    }
    if crop is not None:
        tile["photoCrop"] = crop
    return tile


def next_row(page: dict[str, Any]) -> int:
    """The first row under every tile of a page."""
    rows = [0]
    for tile in page.get("items") or []:
        if isinstance(tile, dict):
            at, span = tile.get("gridRow"), tile.get("rowSpan")
            rows.append(int(at if isinstance(at, (int, float)) else 0) + int(span if isinstance(span, (int, float)) else 1))
    return max(rows)


def holds(page: dict[str, Any], scene_id: str) -> bool:
    """Whether a page has a tile of the scene."""
    want = tile_entity_id(scene_id).upper()
    return any(isinstance(tile, dict) and str(tile.get("entityId", "")).upper() == want for tile in page.get("items") or [])
