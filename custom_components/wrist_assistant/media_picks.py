"""What a media player can start, for the tiles that start something.

A dial with the person's stations, a jukebox, a crate of records, a ticket for
the next film, the sounds of the night (app repo
``docs/many_more_looks_plan_2026-12.md``, "Answers the new looks need"). Three
signed ops:

* ``media_picks`` ``{entity_id}``: ``{"picks": [{"id", "name", "kind",
  "picture", "list"?}], "now", "started"}``. ``kind`` is one of
  :data:`KINDS`, ``picture`` says whether there is one, ``list`` names the list
  a film is in on the player ("Continue Watching"). ``now`` is the id of what
  HouseLit started last on the player and ``started`` when (epoch seconds),
  both null after a day.
* ``media_pick_start`` ``{entity_id, id, minutes?, action?, softer?}``: starts
  one, as the bound user. With ``minutes`` the timer that stops the player
  (timed_actions.py) is set first, and when it cannot be set nothing plays. A
  start that fails takes its timer with it. Reply ``{"now", "started",
  "ends_at"?}``.
* ``media_pick_picture`` ``{entity_id, id}``: ``{"jpeg": base64}``, at most
  300 pixels.

Where the picks come from, in this order:

* the player's ``source_list``. A speaker's inputs (line in, HDMI, TV) are
  nothing to start and are left out. A TV has every one, as ``input``.
* the favorites of Music Assistant: radio, playlists and albums.
* what the player lets one browse: its favorites, radio, playlists, channels,
  apps and film lists, two levels of folders at most.
* Home Assistant's own media folder, only for a player that lists media
  sources itself: another one could not play a file of it.

An id is a hash of what is started, so it is the same at every ask and never
says an address or a path. The op that starts takes only an id of this list.

The logic takes its Home Assistant calls from a ``hooks`` object
(:class:`HassHooks` in production), which keeps it testable without Home
Assistant.
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import io
import logging
import re
from collections import OrderedDict
from collections.abc import Awaitable, Callable, Iterable, Sequence
from dataclasses import dataclass, field, replace
from typing import Any, Protocol

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.media_picks"
STORAGE_VERSION = 1

KINDS = ("radio", "playlist", "album", "song", "channel", "film", "app", "input", "sound")

MAX_PICKS = 200
MAX_NAME = 80
# Folders opened in one ask, over both levels.
MAX_FOLDERS = 14
# So long a home is asked for its picks; what came by then is the answer.
TIME_LIMIT = 8.0
# Several tiles and devices ask at once: one look at the player serves them.
FRESH_FOR = 60.0
# The same for a look that did not get all.
PARTLY_FRESH_FOR = 10.0
STARTED_FOR = 24 * 3600
# A start still running after this long is taken for one that works.
START_WAIT = 8.0
TURN_ON_WAIT = 2.0
PICTURE_SIDE = 300
MAX_PICTURE_BYTES = 8 * 1024 * 1024
MAX_PICTURE_PIXELS = 40_000_000
PICTURES_KEPT = 80
PICTURE_KEPT_FOR = 6 * 3600

# MediaPlayerEntityFeature bits, so this file needs no import to be tested.
_PAUSE = 1
_TURN_ON = 128
_TURN_OFF = 256
_PLAY_MEDIA = 512
_SELECT_SOURCE = 2048
_STOP = 4096
_BROWSE_MEDIA = 131072

_MEDIA_SOURCE = "media-source://"
_MEDIA_FOLDER = "media-source://media_source"


class MediaPickError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class Node:
    """One thing of a player's media browser."""

    title: str = ""
    media_class: str = ""
    content_type: str = ""
    content_id: str = ""
    can_play: bool = False
    can_expand: bool = False
    children_class: str = ""
    thumbnail: str | None = None
    children: list[Node] = field(default_factory=list)


@dataclass(frozen=True)
class Pick:
    id: str
    name: str
    kind: str
    # How it starts: ("source", name), ("mass", uri, type) or
    # ("play", content id, content type).
    start: tuple[str, ...]
    art: str | None = None
    # The player's own name of the list a film is in.
    list: str | None = None

    def as_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "id": self.id, "name": self.name, "kind": self.kind, "picture": self.art is not None,
        }
        if self.list is not None and self.kind == "film":
            out["list"] = self.list
        return out


@dataclass
class _Known:
    """The last look at a player: its picks by where they are from."""

    parts: dict[str, list[Pick]]
    picks: list[Pick]
    at: float
    is_whole: bool = True

    def find(self, pick_id: str) -> Pick | None:
        return next((pick for pick in self.picks if pick.id == pick_id), None)


class Hooks(Protocol):
    """What the picks need from Home Assistant."""

    def now(self) -> float:
        """Epoch seconds."""

    def state_of(self, entity_id: str) -> tuple[str, dict[str, Any]] | None: ...

    async def may_control(self, user_id: str | None, entity_id: str) -> bool: ...

    async def call(self, domain: str, service: str, data: dict[str, Any], user_id: str | None, context: Any) -> None:
        """Call the service as the user. Raises :class:`MediaPickError`
        (``not_permitted``, ``failed``)."""

    async def favorites(self, entity_id: str, media_type: str) -> list[dict[str, Any]]:
        """Music Assistant's favorites of a type: ``uri``, ``name``, ``image``."""

    async def browse(self, entity_id: str, content_type: str | None, content_id: str | None) -> Node: ...

    async def media_folder(self, content_id: str) -> Node: ...

    async def picture(self, entity_id: str, art: str) -> bytes | None: ...

    async def in_thread(self, job: Callable[..., Any], *args: Any) -> Any: ...

    def device_started(self, entity_id: str) -> tuple[float, str] | None:
        """What a device said it started (``media_started``): when, and its
        Music Assistant uri."""

    def note_started(self, entity_id: str, play: dict[str, Any]) -> None:
        """A favorite saved next can keep what was started."""

    def timers(self) -> Any | None:
        """The home's timers (timed_actions.py)."""

    async def wait(self, seconds: float) -> None: ...


# ── reading names and kinds ───────────────────────────────────────────


def _id(*parts: str) -> str:
    return "p" + hashlib.sha256("\0".join(parts).encode()).hexdigest()[:16]


def _name(value: Any) -> str:
    return " ".join(value.split())[:MAX_NAME].strip() if isinstance(value, str) else ""


def _features(attributes: dict[str, Any]) -> int:
    value = attributes.get("supported_features")
    return int(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else 0


def is_mass(attributes: dict[str, Any]) -> bool:
    """A Music Assistant player."""
    return isinstance(attributes.get("mass_player_type"), str)


_INPUT_WORDS = frozenset(
    "hdmi av tv live antenna tuner usb component composite input display port displayport dtv atv line in aux "
    "auxiliary optical digital analog analogue coaxial coax bluetooth phono airplay arc earc spdif toslink cd dvd bd "
    "blu ray bluray game sat cbl cable satellite media player server dvr vcr pc computer audio video front rear "
    "stereo xlr rca".split()
)
# Somebody's own word may stand beside these: "HDMI 1 PlayStation".
_INPUT_PHRASE = re.compile(r"^hdmi|\bline[ -]?in\b|\blinein\b|\baux\b|\bbluetooth\b|\boptical\b|\bphono\b")
_STREAMING = re.compile(
    r"spotify|tidal|deezer|qobuz|pandora|napster|soundcloud|youtube|apple|amazon|netflix|disney|hulu|plex|"
    r"audible|tunein|iheart|prime|hbo|twitch|emby|jellyfin"
)
_RADIO = re.compile(r"\b(radio|radios|station|stations|fm|dab|webradio)\b")


def is_input(name: str) -> bool:
    """Whether a source is a socket rather than something to listen to."""
    lower = name.lower()
    if _INPUT_PHRASE.search(lower):
        return True
    words = re.findall(r"[^\W\d_]+", lower)
    return all(word in _INPUT_WORDS or len(word) == 1 for word in words)


def is_tv(attributes: dict[str, Any]) -> bool:
    device_class = attributes.get("device_class")
    if device_class:
        return device_class in ("tv", "projector")
    # One without a class that has HDMI is a TV or a box on one.
    sources = attributes.get("source_list")
    return isinstance(sources, (list, tuple)) and any(
        isinstance(name, str) and name.lower().startswith("hdmi") for name in sources
    )


def source_picks(attributes: dict[str, Any]) -> list[Pick] | None:
    """What the player's ``source_list`` can start, None when it has none now."""
    sources = attributes.get("source_list")
    if not isinstance(sources, (list, tuple)):
        return None
    # The list of a Music Assistant player is its own queue and what is cast
    # to it, nothing to pick.
    if is_mass(attributes) or not _features(attributes) & _SELECT_SOURCE:
        return []
    tv, speaker = is_tv(attributes), attributes.get("device_class") == "speaker"
    out: list[Pick] = []
    for source in sources:
        name = _name(source)
        if not name or (not tv and is_input(name)):
            continue
        lower = name.lower()
        if tv:
            kind = "input"
        elif _RADIO.search(lower):
            kind = "radio"
        elif _STREAMING.search(lower) or not speaker:
            kind = "app"
        else:
            # A speaker's sources are its saved stations. A playlist among
            # them gets its kind from the player's own favorites.
            kind = "radio"
        out.append(Pick(_id("source", source), name, kind, ("source", source)))
    return out


# The folders worth opening, best first, and what an unclear thing in each is.
_FOLDERS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bfavou?rites?\b|\bsaved\b|\bpresets?\b"), "favorites"),
    (re.compile(r"\bradios?\b|\bstations?\b"), "radio"),
    (re.compile(r"\bplaylists?\b"), "playlist"),
    (re.compile(r"\bchannels?\b"), "channel"),
    (re.compile(r"continue watching|up next|on deck|next up|\bwatch ?list\b|\brecommended\b"), "film"),
    (re.compile(r"\bapps?\b"), "app"),
    (re.compile(r"\bmovies?\b|\bfilms?\b"), "film"),
)
_KIND_OF = {
    "app": "app", "game": "app", "playlist": "playlist", "podcast": "playlist", "album": "album", "track": "song",
    "song": "song", "movie": "film", "video": "film", "tv_show": "film", "tvshow": "film", "season": "film",
    "episode": "film", "radio": "radio", "station": "radio", "channel": "channel",
}
_NEVER = frozenset({"artist", "composer", "contributing_artist", "image", "url"})


def _folder_rank(node: Node) -> tuple[int, str] | None:
    """The place of a folder in the list, and its kind. None: not opened."""
    # The class speaks for a home in another language.
    words = f"{node.title} {node.content_id} {node.content_type} {node.children_class}".lower().replace("_", " ")
    for rank, (pattern, kind) in enumerate(_FOLDERS):
        if pattern.search(words):
            return rank, kind
    return None


def kind_of(node: Node, folder: str, tv: bool) -> str | None:
    """The kind of a thing in a folder, None for one that is left out."""
    media_class, content_type = node.media_class.lower(), node.content_type.lower()
    if media_class in _NEVER or content_type in _NEVER:
        return None
    kind = _KIND_OF.get(media_class) or _KIND_OF.get(content_type)
    if kind is None:
        # Players file a station under music, genre or nothing at all.
        kind = ("channel" if tv else "radio") if folder == "favorites" else folder
    if kind == "channel" and not tv:
        return "radio"
    return kind


def _browse_pick(node: Node, folder: str, tv: bool, mass: bool, inside: str | None) -> Pick | None:
    name = _name(node.title)
    if not name or not node.can_play or not node.content_id or node.content_id.startswith(_MEDIA_SOURCE):
        return None
    kind = kind_of(node, folder, tv)
    if kind is None:
        return None
    if mass:
        return Pick(_id("mass", node.content_id), name, kind, ("mass", node.content_id, _MASS_TYPE.get(kind, "")), node.thumbnail)
    return Pick(
        _id("play", node.content_type, node.content_id), name, kind,
        ("play", node.content_id, node.content_type), node.thumbnail, _name(inside) or None,
    )


# The kinds of Music Assistant that are picks, by its own name of the type.
_MASS_KINDS = ("radio", "playlist", "album")
_MASS_TYPE = {"radio": "radio", "playlist": "playlist", "album": "album", "song": "track"}


def _file_pick(node: Node, tv: bool) -> Pick | None:
    """A file of Home Assistant's media folder."""
    group = (node.content_type or "").split("/")[0].lower()
    if not node.can_play or not node.content_id or group not in (("audio", "video") if tv else ("audio",)):
        return None
    # A file's name is what people read: "rain_on_roof.mp3" is Rain on roof.
    stem = re.sub(r"\.[A-Za-z0-9]{2,5}$", "", node.title)
    name = _name(re.sub(r"_|(?<=\w)-(?=\w)", " ", stem))
    if not name:
        return None
    return Pick(
        _id("play", node.content_type, node.content_id), name[0].upper() + name[1:],
        "sound" if group == "audio" else "film", ("play", node.content_id, node.content_type), node.thumbnail,
    )


def fair_share(lists: Sequence[list[Pick]], most: int) -> list[Pick]:
    """The lists one after another, ``most`` in all. A long one gives way to
    the short ones, so five hundred channels never push out the favorites."""
    left, take = most, [0] * len(lists)
    open_lists = [place for place, items in enumerate(lists) if items]
    while left > 0 and open_lists:
        each = max(1, left // len(open_lists))
        for place in list(open_lists):
            more = min(each, len(lists[place]) - take[place], left)
            take[place] += more
            left -= more
            if take[place] >= len(lists[place]):
                open_lists.remove(place)
    return [pick for place, items in enumerate(lists) for pick in items[: take[place]]]


def join_parts(parts: dict[str, list[Pick]]) -> list[Pick]:
    """One list of all the picks, each thing once. A source that the player
    also has among its favorites takes the picture and the kind from there."""
    sources = parts.get("sources", [])
    others = [parts.get(part, []) for part in ("favorites", "browse", "folder")]
    twins: dict[str, Pick] = {}
    for items in others:
        for pick in items:
            twins.setdefault(pick.name.casefold(), pick)
    merged: list[Pick] = []
    taken: set[str] = set()
    for pick in sources:
        twin = twins.get(pick.name.casefold())
        if twin is not None and twin.kind != "film":
            # Every source of a TV stays an input.
            pick = replace(pick, art=twin.art, kind=pick.kind if pick.kind == "input" else twin.kind)
            if pick.kind != "input":
                taken.add(pick.name.casefold())
        merged.append(pick)
    ids: set[str] = set()

    def fresh(items: Iterable[Pick], names: bool) -> list[Pick]:
        out = []
        for pick in items:
            # One station may stand among the favorites and under radio too.
            twice = f"{pick.kind} {pick.name.casefold()}" if pick.kind in ("radio", "playlist", "app") else pick.id
            if pick.id in ids or twice in ids or (names and pick.name.casefold() in taken):
                continue
            ids.update((pick.id, twice))
            out.append(pick)
        return out

    return fair_share([fresh(merged, False), *(fresh(items, True) for items in others)], MAX_PICKS)


def shrink(data: bytes) -> bytes | None:
    """The picture as a JPEG of 300 pixels at most, None when it is none.
    Runs in a worker thread."""
    from PIL import Image

    try:
        with Image.open(io.BytesIO(data)) as opened:
            image = opened
            if image.width * image.height > MAX_PICTURE_PIXELS:
                return None
            image.draft("RGB", (PICTURE_SIDE * 2, PICTURE_SIDE * 2))
            if image.mode == "P":
                image = image.convert("RGBA")
            image.thumbnail((PICTURE_SIDE, PICTURE_SIDE))
            if image.mode in ("RGBA", "LA", "PA") or "transparency" in image.info:
                # A station's logo is mostly drawn for white paper.
                clear = image.convert("RGBA")
                small = Image.new("RGB", clear.size, (255, 255, 255))
                small.paste(clear, mask=clear.getchannel("A"))
            else:
                small = image.convert("RGB")
            out = io.BytesIO()
            small.save(out, "JPEG", quality=84, optimize=True)
            return out.getvalue()
    except Exception as err:  # noqa: BLE001 (Pillow has an error of its own per format)
        _LOGGER.debug("A pick's picture could not be read: %s", type(err).__name__)
        return None


# ── the picks ─────────────────────────────────────────────────────────


class MediaPicks:
    """What each player can start, and what was started last."""

    def __init__(self, hass: HomeAssistant, hooks: Hooks) -> None:
        self._hooks = hooks
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._loaded = False
        self._loading = asyncio.Lock()
        # What was started last on each player: (when, id).
        self._started: dict[str, tuple[float, str]] = {}
        self._known: dict[str, _Known] = {}
        self._looks: dict[str, asyncio.Lock] = {}
        self._starts: dict[str, asyncio.Lock] = {}
        self._pictures: OrderedDict[tuple[str, str], tuple[float, bytes]] = OrderedDict()
        self._fetches = asyncio.Semaphore(4)
        # Starts that are still running, so none is lost to the collector.
        self._running: set[asyncio.Task[None]] = set()

    # ── what was started ──────────────────────────────────────────────

    async def _load(self) -> None:
        async with self._loading:
            if self._loaded:
                return
            try:
                data = await self._store.async_load()
            except Exception:  # noqa: BLE001 (an unreadable file starts empty)
                _LOGGER.warning("Could not read what was started last; starting with nothing")
                data = None
            started = data.get("started") if isinstance(data, dict) else None
            for entity_id, row in (started.items() if isinstance(started, dict) else ()):
                if isinstance(row, dict) and isinstance(row.get("id"), str) and isinstance(row.get("at"), (int, float)):
                    self._started.setdefault(entity_id, (float(row["at"]), row["id"]))
            self._loaded = True

    async def _note(self, entity_id: str, entry: tuple[float, str] | None) -> None:
        if entry is None:
            self._started.pop(entity_id, None)
        else:
            self._started[entity_id] = entry
        oldest = self._hooks.now() - STARTED_FOR
        self._started = {key: one for key, one in self._started.items() if one[0] >= oldest}
        await self._store.async_save(
            {"started": {key: {"at": at, "id": pick} for key, (at, pick) in sorted(self._started.items())}}
        )

    def _last(self, entity_id: str, attributes: dict[str, Any]) -> dict[str, Any]:
        """``now`` and ``started``. A speaker that follows another plays what
        that one was started with."""
        members = attributes.get("group_members")
        if isinstance(members, (list, tuple)) and entity_id in members and isinstance(members[0], str):
            entity_id = members[0]
        found = [one for one in (self._started.get(entity_id), self._device_started(entity_id)) if one is not None]
        at, pick = max(found, default=(0.0, ""))
        if self._hooks.now() - at > STARTED_FOR:
            return {"now": None, "started": None}
        return {"now": pick, "started": int(at)}

    def _device_started(self, entity_id: str) -> tuple[float, str] | None:
        said = self._hooks.device_started(entity_id)
        return None if said is None or not said[1] else (said[0], _id("mass", said[1]))

    # ── the ops ───────────────────────────────────────────────────────

    async def _checked(self, entity_id: Any, user_id: str | None) -> tuple[str, tuple[str, dict[str, Any]]]:
        if not isinstance(entity_id, str) or not re.fullmatch(r"media_player\.[a-z0-9_]+", entity_id):
            raise MediaPickError("invalid", "entity_id must be a media player")
        if not await self._hooks.may_control(user_id, entity_id):
            raise MediaPickError("not_permitted", "this user may not control that player")
        now = self._hooks.state_of(entity_id)
        if now is None:
            raise MediaPickError("not_found", "no such player")
        return entity_id, now

    async def async_picks(self, entity_id: Any, user_id: str | None) -> dict[str, Any]:
        entity_id, now = await self._checked(entity_id, user_id)
        await self._load()
        known = await self._look(entity_id, now)
        return {"picks": [pick.as_dict() for pick in known.picks], **self._last(entity_id, now[1])}

    async def _find(self, entity_id: str, now: tuple[str, dict[str, Any]], pick_id: Any) -> Pick:
        if not isinstance(pick_id, str) or not pick_id or len(pick_id) > 40:
            raise MediaPickError("invalid", "id is required")
        known = self._known.get(entity_id)
        # An id stays what it was, so an old look serves a tap at once.
        pick = known.find(pick_id) if known is not None else None
        if pick is None:
            pick = (await self._look(entity_id, now, anew=known is not None)).find(pick_id)
        if pick is not None:
            return pick
        raise MediaPickError("not_found", "the player does not have that any more")

    async def async_start(
        self, entity_id: Any, pick_id: Any, user_id: str | None, *,
        minutes: Any = None, action: Any = None, softer: bool = False, context: Any = None,
    ) -> dict[str, Any]:
        entity_id, now = await self._checked(entity_id, user_id)
        if minutes is not None and action not in (None, "off"):
            raise MediaPickError("invalid", "action must be off")
        if now[0] == "unavailable":
            raise MediaPickError("unavailable", "the player has no state now")
        await self._load()
        pick = await self._find(entity_id, now, pick_id)
        # Two taps at once: the second waits, so each start keeps its timer.
        async with self._starts.setdefault(entity_id, asyncio.Lock()):
            if minutes is None:
                await self._begin(entity_id, now, pick, user_id, context, None)
                return self._last(entity_id, {})
            timers = self._hooks.timers()
            if timers is None:
                raise MediaPickError("unavailable", "timers are not ready")
            if not _features(now[1]) & (_STOP | _PAUSE | _TURN_OFF):
                # The timers let one at rest pass, but this one is about to play.
                raise MediaPickError("invalid", "this player cannot be stopped")
            old = timers.get(entity_id)
            sound = pick.kind == "sound" and self._is_free_to_repeat(entity_id, now[1])
            ends_at = await self._set_timer(timers, entity_id, user_id, softer, sound, minutes=minutes)

            async def undo() -> None:
                """Nothing plays, so its end goes too and an older one is back."""
                mine = timers.get(entity_id)
                if mine is not None and int(mine.ends_at) != ends_at:
                    return
                try:
                    soonest = int(self._hooks.now()) + 61
                    if old is not None and (mine is not None or old.ends_at > soonest):
                        # What played may still play, so an old one that is
                        # about over ends it as soon as a timer can.
                        until = max(int(old.ends_at), soonest)
                        await timers.async_start(
                            entity_id, None, old.end, old.user_id, until=until, softer=old.softer, sound=old.sound
                        )
                    elif mine is not None:
                        await timers.async_change(entity_id, user_id, end="cancel")
                except Exception:  # noqa: BLE001 (the start's own error is the one to tell)
                    _LOGGER.warning("The timer of %s could not be taken back", entity_id)

            try:
                await self._begin(entity_id, now, pick, user_id, context, undo)
            except MediaPickError:
                await undo()
                raise
            if timers.get(entity_id) is None:
                # A player is idle for a moment between two things, and a timer
                # goes when its player stops. It is set once more.
                try:
                    await self._set_timer(timers, entity_id, user_id, softer, sound, until=ends_at)
                except MediaPickError:
                    await self._stop(entity_id, user_id, context)
                    await self._note(entity_id, None)
                    raise
            return {**self._last(entity_id, {}), "ends_at": ends_at}

    def _is_free_to_repeat(self, entity_id: str, attrs: dict[str, Any]) -> bool:
        """Whether a sound that starts now is what makes the player go round.
        One on repeat already is so by its owner's wish, unless a sound that
        HouseLit started before did it."""
        if attrs.get("repeat") != "one":
            return True
        known, last = self._known.get(entity_id), self._started.get(entity_id)
        before = known.find(last[1]) if known is not None and last is not None else None
        return before is not None and before.kind == "sound"

    async def _set_timer(
        self, timers: Any, entity_id: str, user_id: str | None, softer: bool, sound: bool, *,
        minutes: Any = None, until: Any = None,
    ) -> int:
        try:
            return int(await timers.async_start(
                entity_id, minutes, "off", user_id, until=until, softer=softer, sound=sound
            ))
        except Exception as err:
            code = getattr(err, "code", None)
            if not isinstance(code, str):
                raise
            raise MediaPickError(code, getattr(err, "message", str(err))) from err

    async def _begin(
        self, entity_id: str, now: tuple[str, dict[str, Any]], pick: Pick, user_id: str | None, context: Any,
        undo: Callable[[], Awaitable[None]] | None,
    ) -> None:
        """Start the pick and note it. A start that is slow counts as one that
        works, and is taken back when it fails later."""

        async def run() -> None:
            features = _features(now[1])
            if now[0] in ("off", "standby") and features & _TURN_ON and pick.start[0] != "mass":
                await self._hooks.call("media_player", "turn_on", {"entity_id": entity_id}, user_id, context)
                await self._hooks.wait(TURN_ON_WAIT)
            domain, service, data = call_for(pick, entity_id)
            await self._hooks.call(domain, service, data, user_id, context)

        before = self._started.get(entity_id)
        task = asyncio.ensure_future(run())
        self._running.add(task)
        task.add_done_callback(self._running.discard)
        await asyncio.wait({task}, timeout=START_WAIT)
        if task.done():
            task.result()
        entry = (self._hooks.now(), pick.id)
        await self._note(entity_id, entry)
        if pick.start[0] == "mass":
            self._hooks.note_started(
                entity_id, {"media_id": pick.start[1], "media_type": pick.start[2] or "track", "name": pick.name}
            )
        if task.done():
            return

        async def settle() -> None:
            try:
                await task
            except Exception as err:  # noqa: BLE001 (a device's own exception type)
                _LOGGER.warning("%s did not start after all: %s", entity_id, err)
                if self._started.get(entity_id) == entry:
                    await self._note(entity_id, before)
                if undo is not None:
                    await undo()

        late = asyncio.ensure_future(settle())
        self._running.add(late)
        late.add_done_callback(self._running.discard)

    async def _stop(self, entity_id: str, user_id: str | None, context: Any) -> None:
        now = self._hooks.state_of(entity_id)
        features = _features(now[1]) if now is not None else 0
        service = "media_stop" if features & _STOP else "media_pause" if features & _PAUSE or not features & _TURN_OFF else "turn_off"
        try:
            await self._hooks.call("media_player", service, {"entity_id": entity_id}, user_id, context)
        except MediaPickError as err:
            _LOGGER.warning("%s could not be stopped: %s", entity_id, err.message)

    async def async_picture(self, entity_id: Any, pick_id: Any, user_id: str | None) -> dict[str, Any]:
        entity_id, now = await self._checked(entity_id, user_id)
        pick = await self._find(entity_id, now, pick_id)
        if pick.art is None:
            raise MediaPickError("no_picture", "it has no picture")
        key = (entity_id, pick.id)
        kept = self._pictures.get(key)
        if kept is not None and self._hooks.now() - kept[0] < PICTURE_KEPT_FOR:
            self._pictures.move_to_end(key)
            return {"jpeg": base64.b64encode(kept[1]).decode()}
        async with self._fetches:
            data = await self._hooks.picture(entity_id, pick.art)
            small = await self._hooks.in_thread(shrink, data) if data else None
        if small is None:
            raise MediaPickError("no_picture", "its picture could not be had")
        self._pictures[key] = (self._hooks.now(), small)
        while len(self._pictures) > PICTURES_KEPT:
            self._pictures.popitem(last=False)
        return {"jpeg": base64.b64encode(small).decode()}

    # ── looking at a player ───────────────────────────────────────────

    async def _look(self, entity_id: str, now: tuple[str, dict[str, Any]], anew: bool = False) -> _Known:
        asked = self._hooks.now()
        async with self._looks.setdefault(entity_id, asyncio.Lock()):
            known = self._known.get(entity_id)
            # Another ask may have looked while this one waited.
            if known is not None and known.at > (
                asked if anew else asked - (FRESH_FOR if known.is_whole else PARTLY_FRESH_FOR)
            ):
                return self._told(known)
            if now[0] == "unavailable":
                if known is None:
                    raise MediaPickError("unavailable", "the player has no state now")
                return self._told(known)
            parts, is_whole = await self._ask(entity_id, now[1])
            for part, items in (known.parts if known is not None else {}).items():
                # What could not be read this time is as it was.
                parts.setdefault(part, items)
            picks = join_parts(parts)
            known = _Known(parts, picks, self._hooks.now(), is_whole)
            self._known[entity_id] = known
            return self._told(known)

    @staticmethod
    def _told(known: _Known) -> _Known:
        if not known.picks and not known.is_whole:
            raise MediaPickError("failed", "the player did not say what it has")
        return known

    async def _ask(self, entity_id: str, attributes: dict[str, Any]) -> tuple[dict[str, list[Pick]], bool]:
        """The picks by where they are from, and whether all could be read. A
        part that could not is missing."""
        features = _features(attributes)
        found: dict[str, list[Pick]] = {}
        sources = source_picks(attributes)
        if sources is not None:
            found["sources"] = sources
        jobs: list[Awaitable[bool]] = []
        if features & _PLAY_MEDIA:
            if is_mass(attributes):
                jobs.append(self._ask_favorites(entity_id, found))
            if features & _BROWSE_MEDIA:
                jobs.append(self._ask_browser(entity_id, attributes, found))
        if not jobs:
            return found, True
        tasks = [asyncio.ensure_future(job) for job in jobs]
        try:
            _, late = await asyncio.wait(tasks, timeout=TIME_LIMIT)
        finally:
            for task in tasks:
                task.cancel()
        answers = await asyncio.gather(*tasks, return_exceptions=True)
        return found, not late and all(answer is True for answer in answers)

    async def _ask_favorites(self, entity_id: str, found: dict[str, list[Pick]]) -> bool:
        by_kind: dict[str, list[Pick]] = {}

        async def one(kind: str) -> None:
            picks = []
            for item in await self._hooks.favorites(entity_id, kind):
                uri, name = item.get("uri"), _name(item.get("name"))
                if isinstance(uri, str) and uri and name:
                    art = item.get("image")
                    picks.append(Pick(
                        _id("mass", uri), name, kind, ("mass", uri, kind), art if isinstance(art, str) and art else None
                    ))
            by_kind[kind] = picks
            found["favorites"] = fair_share([by_kind.get(one, []) for one in _MASS_KINDS], MAX_PICKS)

        answers = await asyncio.gather(*(one(kind) for kind in _MASS_KINDS), return_exceptions=True)
        for answer in answers:
            if isinstance(answer, Exception):
                _LOGGER.debug("Music Assistant's favorites for %s: %s", entity_id, answer)
        return len(by_kind) == len(_MASS_KINDS)

    async def _ask_browser(self, entity_id: str, attributes: dict[str, Any], found: dict[str, list[Pick]]) -> bool:
        tv, mass = is_tv(attributes), is_mass(attributes)
        try:
            root = await self._hooks.browse(entity_id, None, None)
        except Exception as err:  # noqa: BLE001 (a player's own exception type)
            _LOGGER.debug("%s could not be browsed: %s", entity_id, err)
            return False
        has_files = root.content_id.startswith(_MEDIA_SOURCE) or any(
            child.content_id.startswith(_MEDIA_SOURCE) for child in root.children
        )
        budget = [MAX_FOLDERS]
        # A small player answers one or two at a time.
        turns = asyncio.Semaphore(3)
        whole = [True]

        async def folder(node: Node) -> Node | None:
            if budget[0] <= 0:
                return None
            budget[0] -= 1
            try:
                async with turns:
                    return await self._hooks.browse(entity_id, node.content_type, node.content_id)
            except Exception as err:  # noqa: BLE001 (a player's own exception type)
                _LOGGER.debug("A folder of %s could not be read: %s", entity_id, err)
                whole[0] = False
                return None

        lists: dict[tuple[int, int, int], list[Pick]] = {}

        def show() -> None:
            # Told after every folder, so a slow one costs only itself.
            found["browse"] = fair_share([lists[place] for place in sorted(lists)], MAX_PICKS)

        def things(node: Node, kind: str, inside: str | None) -> list[Pick]:
            made = (_browse_pick(child, kind, tv, mass, inside) for child in node.children)
            return [pick for pick in made if pick is not None]

        async def open_first(place: int, node: Node, rank: int, kind: str) -> None:
            opened = await folder(node)
            if opened is None:
                return
            lists[rank, place, 0] = things(opened, kind, node.title)
            show()
            deeper = []
            for number, child in enumerate(opened.children):
                if child.can_expand and not child.can_play and not child.content_id.startswith(_MEDIA_SOURCE):
                    inner = _folder_rank(child)
                    deeper.append(open_second(rank, place, number + 1, child, inner[1] if inner is not None else kind))
            await asyncio.gather(*deeper)

        async def open_second(rank: int, place: int, number: int, node: Node, kind: str) -> None:
            opened = await folder(node)
            if opened is not None:
                lists[rank, place, number] = things(opened, kind, node.title)
                show()

        own = _folder_rank(root)
        lists[-1, 0, 0] = things(root, own[1] if own is not None else "favorites", root.title)
        show()
        ranked = []
        for place, child in enumerate(root.children):
            rank = _folder_rank(child)
            if rank is None or not child.can_expand or child.can_play or child.content_id.startswith(_MEDIA_SOURCE):
                continue
            # A speaker has no films to show.
            if rank[1] == "film" and not tv and attributes.get("device_class"):
                continue
            ranked.append((rank[0], place, child, rank[1]))
        ranked.sort(key=lambda row: row[:2])
        jobs: list[Awaitable[Any]] = [open_first(place, child, rank, kind) for rank, place, child, kind in ranked]
        if has_files:
            jobs.append(self._ask_files(tv, found))
        answers = await asyncio.gather(*jobs)
        return whole[0] and False not in answers

    async def _ask_files(self, tv: bool, found: dict[str, list[Pick]]) -> bool:
        """Home Assistant's own media folder, two levels."""
        try:
            root = await self._hooks.media_folder(_MEDIA_FOLDER)
        except Exception as err:  # noqa: BLE001 (a folder that is not there)
            _LOGGER.debug("The media folder could not be read: %s", err)
            return True
        lists = [[pick for child in root.children if (pick := _file_pick(child, tv)) is not None]]
        found["folder"] = lists[0]
        whole = True
        for child in [child for child in root.children if child.can_expand][:MAX_FOLDERS]:
            try:
                opened = await self._hooks.media_folder(child.content_id)
            except Exception as err:  # noqa: BLE001 (a folder that is gone)
                _LOGGER.debug("A media folder could not be read: %s", err)
                whole = False
                continue
            lists.append([pick for item in opened.children if (pick := _file_pick(item, tv)) is not None])
            found["folder"] = fair_share(lists, MAX_PICKS)
        return whole


def call_for(pick: Pick, entity_id: str) -> tuple[str, str, dict[str, Any]]:
    """The service that starts a pick."""
    how, thing, *more = pick.start
    if how == "source":
        return "media_player", "select_source", {"entity_id": entity_id, "source": thing}
    if how == "mass":
        data = {"entity_id": entity_id, "media_id": thing}
        if more[0]:
            data["media_type"] = more[0]
        return "music_assistant", "play_media", data
    return "media_player", "play_media", {
        "entity_id": entity_id, "media_content_id": thing, "media_content_type": more[0],
    }


# ── Home Assistant ────────────────────────────────────────────────────


def _node(item: Any, deep: bool = True) -> Node:
    """A ``BrowseMedia`` as a :class:`Node`, with its children."""

    def text(name: str) -> str:
        value = getattr(item, name, None)
        return str(getattr(value, "value", value)) if value is not None else ""

    thumbnail = getattr(item, "thumbnail", None)
    return Node(
        title=text("title"), media_class=text("media_class"), content_type=text("media_content_type"),
        content_id=text("media_content_id"), can_play=bool(getattr(item, "can_play", False)),
        can_expand=bool(getattr(item, "can_expand", False)), children_class=text("children_media_class"),
        thumbnail=thumbnail if isinstance(thumbnail, str) and thumbnail else None,
        children=[_node(child, False) for child in getattr(item, "children", None) or ()] if deep else [],
    )


class HassHooks:
    """:class:`Hooks` on a real Home Assistant."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        # The integration's runtime data: its favorites and its timers. Set at
        # each op, as a reload makes new ones.
        self.data: Any = None

    def now(self) -> float:
        import time

        return time.time()

    def state_of(self, entity_id: str) -> tuple[str, dict[str, Any]] | None:
        state = self._hass.states.get(entity_id)
        return None if state is None else (state.state, dict(state.attributes))

    async def may_control(self, user_id: str | None, entity_id: str) -> bool:
        if user_id is None:
            # A device paired before users were bound, as the service op does.
            return True
        from homeassistant.auth.permissions.const import POLICY_CONTROL

        user = await self._hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            return False
        return bool(user.permissions.check_entity(entity_id, POLICY_CONTROL))

    async def call(self, domain: str, service: str, data: dict[str, Any], user_id: str | None, context: Any) -> None:
        from homeassistant.core import Context
        from homeassistant.exceptions import Unauthorized

        try:
            await self._hass.services.async_call(
                domain, service, data, blocking=True, context=context or Context(user_id=user_id)
            )
        except Unauthorized as err:
            raise MediaPickError("not_permitted", "this user may not control that player") from err
        except Exception as err:  # noqa: BLE001 (a player's library has its own)
            _LOGGER.warning("%s.%s for %s failed: %s", domain, service, data.get("entity_id"), err)
            raise MediaPickError("failed", "the player did not take it") from err

    async def favorites(self, entity_id: str, media_type: str) -> list[dict[str, Any]]:
        from homeassistant.helpers import entity_registry as er

        entry = er.async_get(self._hass).async_get(entity_id)
        if entry is None or entry.config_entry_id is None:
            return []
        reply = await self._hass.services.async_call(
            "music_assistant", "get_library",
            {
                "config_entry_id": entry.config_entry_id, "media_type": media_type, "favorite": True,
                "limit": MAX_PICKS, "order_by": "name",
            },
            blocking=True, return_response=True,
        )
        items = reply.get("items") if isinstance(reply, dict) else None
        return [item for item in items or [] if isinstance(item, dict)]

    def _player(self, entity_id: str) -> Any:
        component = self._hass.data.get("media_player")
        return component.get_entity(entity_id) if component is not None else None

    async def browse(self, entity_id: str, content_type: str | None, content_id: str | None) -> Node:
        player = self._player(entity_id)
        if player is None:
            raise MediaPickError("not_found", "no such player")
        return _node(await player.async_browse_media(content_type, content_id))

    async def media_folder(self, content_id: str) -> Node:
        from homeassistant.components import media_source

        return _node(await media_source.async_browse_media(self._hass, content_id))

    async def picture(self, entity_id: str, art: str) -> bytes | None:
        import aiohttp
        from homeassistant.helpers.aiohttp_client import async_get_clientsession
        from homeassistant.helpers.network import NoURLAvailableError, get_url
        from yarl import URL

        try:
            url = URL(art)
            # A picture the player keeps for itself is asked of the player: its
            # address holds a token and needs no way round over the network.
            own = f"/api/media_player_proxy/{entity_id}/browse_media/"
            if url.path.startswith(own):
                player = self._player(entity_id)
                content_type, _, content_id = url.path[len(own):].partition("/")
                if player is None or not content_id:
                    return None
                async with asyncio.timeout(10):
                    data, _ = await player.async_get_browse_image(
                        content_type, content_id, url.query.get("media_image_id")
                    )
                return data if data and len(data) <= MAX_PICTURE_BYTES else None
            if art.startswith("/") and not art.startswith("//"):
                art = get_url(self._hass, prefer_external=False) + art
            elif url.scheme not in ("http", "https"):
                return None
            async with async_get_clientsession(self._hass).get(art, timeout=aiohttp.ClientTimeout(total=10)) as reply:
                if reply.status != 200:
                    return None
                data = bytearray()
                async for piece in reply.content.iter_chunked(65536):
                    data += piece
                    if len(data) > MAX_PICTURE_BYTES:
                        return None
                return bytes(data)
        except (TimeoutError, ValueError, aiohttp.ClientError, NoURLAvailableError) as err:
            # The address is not logged: it may hold a token.
            _LOGGER.debug("A picture for %s could not be had: %s", entity_id, type(err).__name__)
            return None
        except Exception as err:  # noqa: BLE001 (a player's own exception type)
            _LOGGER.debug("A picture for %s could not be had: %s", entity_id, type(err).__name__)
            return None

    async def in_thread(self, job: Callable[..., Any], *args: Any) -> Any:
        return await self._hass.async_add_executor_job(job, *args)

    def device_started(self, entity_id: str) -> tuple[float, str] | None:
        import time

        favorites = getattr(self.data, "light_favorites", None)
        entry = (getattr(favorites, "_started", None) or {}).get(entity_id)
        if entry is None:
            return None
        # Theirs is a clock that only goes up; ours is the time of day.
        return time.time() - (time.monotonic() - entry[0]), str(entry[1].get("media_id") or "")

    def note_started(self, entity_id: str, play: dict[str, Any]) -> None:
        favorites = getattr(self.data, "light_favorites", None)
        if favorites is not None:
            favorites.note_started(entity_id, play)

    def timers(self) -> Any | None:
        return getattr(self.data, "timed_actions", None)

    async def wait(self, seconds: float) -> None:
        await asyncio.sleep(seconds)


def media_picks(hass: HomeAssistant, data: Any) -> MediaPicks:
    """The home's picks, made at the first ask."""
    key = f"{DOMAIN}_media_picks"
    kept = hass.data.get(key)
    if kept is None:
        hooks = HassHooks(hass)
        kept = hass.data[key] = (MediaPicks(hass, hooks), hooks)
    if data is not None:
        kept[1].data = data
    return kept[0]
