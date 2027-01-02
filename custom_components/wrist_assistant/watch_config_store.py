"""Watch config documents kept in Home Assistant, one record per watch per kind.

Part of moving watch configuration out of the phone (see
``docs/pages_in_home_assistant_step1.md``, ``..._step2.md`` and
``..._step3.md`` and ``..._step4.md`` in the app repo). A record has three
parties:

* The iPhone mirror. With its switch on, the phone uploads its page config
  (kind ``pages``), its watch behavior settings (kind ``behavior``), its
  menus (kind ``menus``: the Anywhere menu, the Entity quick menu and the
  page switcher's style), its voice settings (kind ``voice``: the voice
  defaults and the phrase library), its notification style (kind
  ``notification_style``), its status pages (kind ``status_pages``) and its
  Control Center list (kind ``control_center``) here after each edit, and pulls a newer copy back down when it has nothing
  unsent. For a home that is not the watch's main house it uploads that
  home's rooms (kind ``rooms``) once, in place of the behavior settings. It also publishes its library catalog (kind ``catalog``), which
  only the phone writes.
* The panel. It may read, save and restore every kind but the catalog, and
  read the catalog (see ``watch_config_ws.py``), and it may make a watch's
  first record of those kinds.
* The watch's own pull. The watch reads its records over the signed get when
  the delta reply names a newer revision. It writes two kinds back: its
  ``behavior`` record, when Connect via changes on the watch, and a seed
  (``seed`` on :meth:`WatchConfigStore.put`): its own copy of a kind in
  ``WATCH_CONFIG_SEED_KINDS`` (``behavior`` and ``notification_style``, and
  since ``watch_config_seed_setup`` its own pages, menus, voice, status pages
  and Control Center list), sent once when Home Assistant holds no record of
  it. A watch whose iPhone cannot move its setup here (no copy of the watch's
  key, a phone replaced, the watch paired again by code) would otherwise show
  the panel no pages, and the panel's first save would replace the watch's
  own. The phone, when
  there is one, also picks a panel save up on its next check, or at once
  over the live line while the app is open.

The first record of a kind comes from the iPhone mirror, from the panel, or
from the watch's seed (``base_revision`` 0 with nothing stored). The panel's
create is taken only for a watch the secret store knows: a watch with no
phone never uploads its pages, so without it that watch would have no pages
or settings at all, and an id nothing has paired as must never gain a record
the panel invented. A seed is never taken while the watch's iPhone may still
move its own setup here (``awaiting_move``), so it never makes the first
record that move skips: the iPhone holds the whole setup, while a free plan's
watch may hold one page of it. Once the move has had its chance
(``widget_secret_store.watch_move_may_still_come``) the watch's copy is the
best there is, and goes only into an empty record, never over one.

An iPhone is an owner too (phone pages, app repo
``docs/phone_pages_mvp_2026-10.md``): it owns its own pages, status pages,
menus, rooms and settings (``WATCH_CONFIG_PHONE_KINDS``), never a watch's,
and pulls them signed as itself. Every write for an iPhone owner is refused
any other kind, and its ``behavior`` keeps only the settings the panel's
catalog marks for the iPhone (:func:`phone_behavior_document`). The panel may
create a phone's first record of one of its kinds, as it may a watch's.

A record is keyed on the watch, not the phone: the owner is the id that signed
the request, which is the watch's own pair even when the phone sends it. The
watch must own its config from the first day, because the step where it reads
the record itself signs with that same id.

Each record carries:

* ``revision``: whole number, one more on every accepted save. Saves are
  compare-and-swap on it, so two writers can never silently overwrite each
  other; a forced save is the one exception, and it files what it replaced.
* ``hash``: SHA-256 of the document, as lowercase hex. For a device save it is
  the client's own, stored as opaque metadata and never recomputed here,
  because the client hashes its own serialized bytes and Python's
  re-serialization of the same JSON is not byte for byte what Swift wrote (key
  order, slash escaping, number spelling). The only promise is that the hash
  handed back is the one the writer sent. A panel save has no client hash, so
  the server computes one (:func:`canonical_hash`).
* ``updated_at`` / ``updated_by``: server time of the save, and the signing id
  of the writer, or ``panel`` for a panel save (a panel create included).
* ``document``: the JSON object exactly as parsed from the request, never
  rewritten. It is checked at the envelope (an object, a page config's
  ``pages`` is a list, under its kind's size cap) and, for a page config, a
  catalog, the menus, the voice settings and the status pages, at the shape
  the watch or the panel cannot survive without (:func:`validate_document`).
  The server does not understand tiles, slots, phrases, rows or settings.
* ``history``: the last few documents a save replaced, each with the
  revision, hash, time and writer it had. The signed get never returns it; the
  panel lists it and restores from it (:meth:`WatchConfigStore.history`,
  :meth:`WatchConfigStore.restore`), so a forced save, a wrong pull or a bad
  panel save loses nothing that cannot be put back.
* ``delivered_revision`` / ``delivered_at``: the highest revision a device is
  known to hold, and when that became known. Moved by a signed get that carried
  the document or answered "you already have it", and by a signed put (the
  device that wrote a revision holds it). The panel compares it with
  ``revision`` to say whether the phone has picked a panel save up yet. Files
  written before these fields existed load with 0 and no time.
* ``rejected_revision`` / ``rejected_at``: the last revision a device reported
  it fetched and could not decode, and when (0 and no time for never). Set by
  a signed get carrying ``unreadable_revision`` equal to the stored revision.
  A later save simply has a higher revision, so the panel reads "could not
  read this save" only while the two are equal, and then it outranks delivery
  (the get that fetched the document counted as a delivery before the device
  knew it could not read it). It is cleared by a forget, and by the device
  confirming it holds that revision or a later one: a signed get whose
  ``since_revision`` names the stored revision without a report about it.
  Only that confirmation clears it. A get that merely carried the document
  out proves nothing about whether the device could read it, and a put is the
  iPhone mirror writing, not the watch reading, so both move
  ``delivered_revision`` and leave the report standing. Files written before
  these fields existed load with 0 and no time.
* ``rejected_reason``: the device's own short words for why it could not use
  ``rejected_revision`` ("too large for the watch"), or ``None`` when it gave
  none. It travels beside ``unreadable_revision`` as ``reason`` and is kept
  and cleared with the report; the panel shows it after "could not use this
  save". Cut to :data:`REJECT_REASON_MAX_CHARS`, control characters dropped.
* ``multiple_pages``: on a pages record, the plan the watch last said it is
  on: ``True`` when it shows every page, ``False`` on the free plan (first
  page only), ``None`` when it never said (an older watch app). Sent as
  ``multiple_pages`` on the signed pages get. The panel shows its free plan
  note only for ``False``. Files written before the field load with ``None``.

Storage is one Home Assistant ``Store`` file per owner, holding every kind for
that owner, plus a small index naming the owners. A document can be large
(the cap is ``WATCH_CONFIG_MAX_DOCUMENT_BYTES``), so one watch's save must not
rewrite another watch's file. The index only changes when an owner appears or
goes away, and once per start for ``revision_floor``.

Saves are debounced, so a hard kill can lose a revision a device was already
handed. Counting on from the file would then hand the same number out again
for a different document, which a device holding it never fetches. So a load
that finds an index sets ``revision_floor`` above every revision an earlier
run can have handed out (:func:`_revision_floor`) and writes it to the index
before returning, and every new revision, a first one included, is above it.
A restore from a backup brings an old floor back, so the floor also moves by
a per-start step taken from the clock, and the watch compares each kind's
hash (:func:`short_hash`) beside its revision: a number can repeat after a
restore, a hash of a different document cannot.

Listeners (:meth:`WatchConfigStore.async_add_listener`) hear one
:class:`WatchConfigChange` per kind whose revision moved: every accepted save,
device or panel, a panel create and a restore included; revision 0 for each
kind a forget removed; and for a move, the target's resulting revisions and
revision 0 for each of the source's kinds. Delivery is not a change, and
neither is an unreadable report: a signed get that only moves
``delivered_revision`` or ``rejected_revision`` tells none of them. This is
what the phone's live line (``watch_config/subscribe`` in
``watch_config_ws.py``) and the watch's delta wake ride on.

The library (``library.py``, app repo ``docs/one_library_plan_2026-10.md``):
every page, status page and menu lives once, in the home's library
(``wrist_assistant.library_v3``), and each owner picks from it. The ``pages``,
``status_pages`` and ``menus`` records are the materialised form: built from
the library and the owner's picks, so the apps read them as before. Every
accepted write of one of them, by any writer, is mapped back into the
library before it is stored, and every other record the change reaches is
rebuilt and written as a new revision there in the same call, so an edit
on one device reaches every device that picked the item. The records carry
no link keys: a ``linkId`` or ``linkIds`` still in an old record or a save
is dropped, and is never a pick, a fork or an unlink. The first start with
the library builds it from the records, and a library from before version 3,
whose pages were for a watch and an iPhone at once, is split once into a page
for each (``_split_library``; its file, ``wrist_assistant.library``, is never
written again). The index notes that split, so a library file that is gone
later is told from a first start: the library then comes from its second copy
(``wrist_assistant.library_v3_copy``, written a while after a change) and the
records, which hold every device's pages as last saved
(``_async_lost_library``, ``_recover_library``). A page is for one kind of device now, so an edit reaches every
device of that kind that picked it, and an iPhone's copy of a watch's setup
(``link_device``, the signed ``phone_pages_link_watch``) copies the pages once
and picks the menus. A
watch's voice settings still link copy by copy (``page_links.py``,
``link_units``): the phrase library with its defaults is one unit, kept in
step on every write (``_spread_links``), and the watch's own speech settings
never travel. Only watches hold voice, so an iPhone is never a voice
target.

Deliveries and reports have listeners of their own
(:meth:`WatchConfigStore.async_add_delivery_listener`), heard only by the panel's Home
(``watch_config/subscribe_delivery``), so the watch is never woken by its own
pick up.
"""

from __future__ import annotations

import asyncio
import copy
import hashlib
import json
import logging
import math
import re
import time
from collections import OrderedDict
from collections.abc import Callable, Container, Iterable, Mapping
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any, NamedTuple

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import (
    DELTA_MAX_DESIGN_TEMPLATE_CHARS,
    DESIGNER_MAX_DESIGN_BYTES,
    DESIGNER_MAX_LAYERS,
    DESIGNER_TILE_KIND,
    LIVE_MAX_BYTES,
    LIVE_MAX_LIST,
    LIVE_MAX_TEXT,
    PAD_BEHAVIOR_KEYS,
    PHONE_BEHAVIOR_DECODE_KEYS,
    PHONE_BEHAVIOR_KEYS,
    SHOW_TEMPLATE_MAX_CHARS,
    TEMPLATE_BUDGET_LIMIT,
    WATCH_CONFIG_HISTORY_LIMIT,
    WATCH_CONFIG_KINDS,
    WATCH_CONFIG_MAX_DOCUMENT_BYTES,
    WATCH_CONFIG_PANEL_KINDS,
    WATCH_CONFIG_PANEL_WRITER,
    WATCH_CONFIG_PHONE_KINDS,
    WATCH_CONFIG_SEED_KINDS,
    WATCH_CONFIG_STORAGE_KEY,
    WATCH_CONFIG_STORAGE_VERSION,
    WATCH_LIBRARY_COPY_STORAGE_KEY,
    WATCH_LIBRARY_STORAGE_KEY,
    WATCH_LIBRARY_STORAGE_VERSION,
    WATCH_LIBRARY_V2_STORAGE_KEY,
)
from .library import (
    HIDDEN_KEY,
    IPAD_KIND,
    IPHONE_KIND,
    LIBRARY_KINDS,
    MENU_UNITS,
    ONLY_IPADS,
    PAD_COLUMNS,
    PAD_LOOK,
    PAGE_KINDS,
    WATCH_KIND,
    WATCH_SKIPPED_TILE_KINDS,
    KindCopy,
    LibraryError,
    adopt_unpicked,
    arrange_pages,
    changed_owners,
    copied_tiles,
    copy_menu,
    copy_page,
    copy_picks,
    copy_to_kind,
    create_item,
    create_menu,
    delete_item,
    device_kind_of_item,
    empty_library,
    find_page,
    fits_columns,
    follow_older_menus,
    fork_page,
    give_pages,
    held_renames,
    hold_renames,
    is_one_picture,
    is_pad_page,
    item_revision,
    kind_shown,
    join_pages,
    joined_left_out,
    kinds_held,
    map_back,
    materialise,
    menu_targets,
    migrate,
    move_picks,
    new_item_id,
    new_menu_name,
    page_family,
    page_id_of_item,
    part_menus,
    pick_menu,
    pick_page,
    picked_ids,
    picked_item,
    picked_kind,
    pickers,
    unpick_menu,
    raise_item_revisions,
    rename_menu,
    rename_refs,
    replace_item,
    room_words,
    split_differences,
    split_pages,
    stamp_item_revisions,
    stored_item_id,
    to_own_kind,
    validate_library,
    without_lost_links,
)
from .library import clear_menus as library_clear_menus
from .library import forget as library_forget
from .library import reach as library_reach
from .live_tiles import DRESS_KEY, HOLD_KEY, LIVE_KEY, SLIDE_KEY, TAP_KEY
from .page_links import (
    LINK_UNITS,
    LinkOps,
    PageLinkError,
    apply_unit_link,
    ids_in,
    link_ops,
    listed_page_ids,
    rooms_from_behavior,
    unit_link_places,
    unit_links,
    without_unit_links,
)
from .page_edit import EditError, EditResult, apply_edit, read_edit, read_new_page
from .page_keys import is_uuid
from .page_styles import STYLES_KEY, StylesError, check_styles, layer_values, with_key
from .page_versions import PageVersions

# The kinds still linked copy by copy (page_links.py): only the voice
# settings. Pages, status pages and menus live in the library.
_COPY_LINKED_KINDS: tuple[str, ...] = tuple(LINK_UNITS)

# Who the store names as the writer of what the first start with the
# library rewrote.
_MIGRATION_WRITER = "library"

# An id that begins like this is a phone's. Most phones have a plain UUID, as
# watches do, which says nothing.
_IPHONE_ID_PREFIX = "iphone:"

_LOGGER = logging.getLogger(__name__)

_SAVE_DEBOUNCE_SECONDS = 1
# How long after a change of the library its second copy is written. Far from
# the write of the file itself, so a power cut never meets both.
_LIBRARY_COPY_SECONDS = 10 * 60
# How far item revisions go up when the library is made again from an earlier
# copy: more edits than one page gets in its life.
_LOST_ITEM_REVISIONS = 100_000

# How long a reply waits for a write it would like on disk first. Past this it
# goes out anyway, and the delayed save finishes the job.
_SAVE_BEFORE_REPLY_SECONDS = 5

# How far above the highest stored revision (and the stored floor) the next
# start's revisions begin: far more saves than one debounce chain, the most a
# hard kill can lose, ever holds.
_REVISION_MARGIN = 1000


def _revision_floor(saved_floor: int, highest: int, now: float | None = None) -> int:
    """Where revisions continue after a load that found an index.

    Above the stored floor and the highest stored revision by
    ``_REVISION_MARGIN``, and never below the minutes since 1970, which also
    clears an index that lost both; then a per-start step on top: the current
    Unix second modulo the margin. The result is written to the index before
    any revision goes out (see ``async_load``).

    The step is there for a restore from a backup. The backup brings the
    stored floor and revisions back, so without it every start from the same
    file computes the same floor (the minutes term only overtakes the margin
    some 16 hours later, and then two starts in one minute agree) and the
    first save after each start reuses a number
    an earlier run already handed out for a different document. A watch
    still holding that number would never fetch the new one. The clock is
    the one thing a backup cannot bring back, so two starts from the same
    file land on the same floor only when they start on the same second
    modulo the margin, and even then the record hash the watch also compares
    (:func:`short_hash`) tells the documents apart. Seconds rather than a
    random draw so a test can pin it, and modulo the margin so each start
    moves the floor by at most twice the margin, which keeps revisions far
    inside the 32-bit integer a watch reads them into.
    """
    now = time.time() if now is None else now
    step = int(now) % _REVISION_MARGIN
    return (
        max(int(now // 60), max(saved_floor, highest) + _REVISION_MARGIN) + step
    )

# The list key a kind's document must carry, for the kinds that have one: a
# page config without its page list is not a page config, while the behavior
# settings are a flat object whose every key is optional ("absent means the
# default"), so an object is enough. The page list's own shape is checked by
# _check_pages below. The same holds for the phrase library of the voice
# settings (`phrases`, which the app's decoder requires) and the status pages
# (`statusPages`, the list the document wraps) and the Control Center list
# (`entities`, likewise); the notification style is a flat object like the
# behavior settings.
_KIND_LIST_KEYS: dict[str, str] = {
    "pages": "pages",
    "voice": "phrases",
    "status_pages": "statusPages",
    "control_center": "entities",
}

# A SHA-256 digest as lowercase hex. Lowercase only, and refused otherwise
# rather than folded: the phone compares the hash it remembers with the one it
# computes, and a server that quietly lowercased an uppercase hash would hand
# back a value the phone never computes, which reads as an edit on every pull.
_HASH_RE = re.compile(r"[0-9a-f]{64}")

# How many hex digits of a record's hash the watch is shown (see short_hash).
SHORT_HASH_LENGTH = 16


def short_hash(document_hash: str | None) -> str | None:
    """The hash a watch compares beside a revision: the first
    ``SHORT_HASH_LENGTH`` (16) characters of the record's stored ``hash``.

    The stored hash is SHA-256 as 64 lowercase hex digits: the client's own
    for a device save, :func:`canonical_hash` for a panel save. 16 of them
    are 64 bits, plenty to tell two documents of one watch apart. A revision
    alone can repeat after Home Assistant is restored from a backup (see
    :func:`_revision_floor`); the hash cannot, so a watch pulls a kind when
    either differs from what it holds.

    ``None`` for a record with no hash (an empty one off a hand-edited
    file): nothing to compare, so the watch goes by the revision alone. The
    delta reply's ``watch_config_hashes``, the signed get's ``short_hash``
    and the panel summary's ``hash`` all carry this same value."""
    if not document_hash:
        return None
    return document_hash[:SHORT_HASH_LENGTH]


class _CheckedStore(Store):
    """A ``Store`` that knows whether its last write reached the disk.

    Home Assistant's ``Store`` logs a write it could not make (a full or
    read-only disk) and returns as if it had saved. A first record must not
    be answered 200 then: the phone stamps the kind and deletes its key on
    that reply, and a restart would bring back revision 0 with the watch's
    setup gone (:meth:`WatchConfigStore.async_ensure_saved`). The flag is set
    by every write, delayed or not. If a later Home Assistant renames the
    method, the flag simply stays false, which is how this store behaved
    before it had one.
    """

    write_failed = False

    async def _async_write_data(self, *args: Any, **kwargs: Any) -> None:
        try:
            await super()._async_write_data(*args, **kwargs)
        except BaseException:
            self.write_failed = True
            raise
        self.write_failed = False


class WatchConfigStoreError(Exception):
    """Base class; ``code`` is the stable machine-readable reason."""

    code = "error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class WatchConfigValidationError(WatchConfigStoreError):
    """The request or its document envelope is malformed."""

    code = "invalid"


class WatchConfigConflictError(WatchConfigStoreError):
    """``base_revision`` does not match the stored revision.

    Carries the stored revision and hash (0 and ``None`` when there is no
    record), which is what the signed 409 tells the client.
    """

    code = "conflict"

    def __init__(self, message: str, revision: int, document_hash: str | None) -> None:
        super().__init__(message)
        self.revision = revision
        self.hash = document_hash


class WatchConfigNoRecordError(WatchConfigStoreError):
    """A panel write with nothing stored to write over.

    A restore, or a panel save on a base above 0, with no record. Also a panel
    save on base 0 for an owner the secret store does not know: the panel
    creates a first record only for a paired watch, so it never invents a
    document for an id nothing signs as.
    """

    code = "no_record"


class WatchConfigNotFoundError(WatchConfigStoreError):
    """A history revision the record does not hold (never saved, or dropped
    past the history limit)."""

    code = "not_found"


class WatchConfigPhoneKindError(WatchConfigStoreError):
    """A write of a kind an iPhone may not own, for an iPhone owner.

    Phone pages: an iPhone owns its pages, status pages, menus, rooms and
    settings (``WATCH_CONFIG_PHONE_KINDS``) and nothing else, whoever writes:
    the phone's own put, the panel's save or restore, or a move onto it.
    """

    code = "not_for_iphone"


class WatchConfigLinkError(WatchConfigStoreError):
    """A pick, a library change or a voice link that cannot be made.

    ``code`` is the reason: ``unknown_device`` for a device that is not a
    paired one, ``not_found`` for an item the library does not hold (or a
    source with no voice settings), ``in_use`` for a menu a device still
    uses, ``stale`` for an Undo of a menus record that has moved on since,
    ``unit_taken`` for a target with its own phrase library
    (:meth:`WatchConfigStore.link_units`), ``awaiting_move`` for a watch
    whose iPhone may still move its own setup here (the write would make the
    first record that move skips).
    """

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


class WatchConfigUnavailableError(WatchConfigStoreError):
    """The owner's file could not be read at startup.

    Reads and writes are both refused for that owner until a restart finds a
    readable file. Answering "no record" instead would invite the phone to
    upload over a file that may be fine or worth recovering by hand.
    """

    code = "unavailable"


def _note_failures(into: list[str] | None, failed: list[str]) -> None:
    """Hand the owners a fan out left behind to a caller that asked for
    them (``link_failures`` on a panel save or restore)."""
    if into is not None:
        into.extend(failed)


def _now_iso() -> str:
    return datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _owner_key(owner_watch_id: str) -> str:
    """The storage key of one owner's file.

    Owner ids are not guaranteed to be safe in a file name (an iPhone's has a
    colon in it); a digest always is, and never collides in practice. The
    owner's id is written inside the file, so a human reading ``.storage`` can
    still tell whose it is.
    """
    digest = hashlib.sha256(owner_watch_id.encode()).hexdigest()[:32]
    return f"{WATCH_CONFIG_STORAGE_KEY}.{digest}"


def document_size(document: Any) -> int:
    """The size the cap is measured against: compact UTF-8 JSON, in bytes.

    No whitespace and non-ASCII left unescaped, so it is close to what a
    compact client encoder sends. It is a guard on what lands on disk, not a
    promise about the request body, which may differ by a few escapes.
    """
    try:
        encoded = json.dumps(document, separators=(",", ":"), ensure_ascii=False)
    except (TypeError, ValueError) as err:
        raise WatchConfigValidationError("document is not JSON serializable") from err
    return len(encoded.encode("utf-8"))


def validate_kind(kind: Any) -> str:
    """The kind, if this server stores it."""
    if not isinstance(kind, str) or kind not in WATCH_CONFIG_KINDS:
        raise WatchConfigValidationError(
            f"kind must be one of {', '.join(sorted(WATCH_CONFIG_KINDS))}"
        )
    return kind


def phone_behavior_document(document: dict[str, Any]) -> tuple[dict[str, Any], list[str]]:
    """An iPhone's ``behavior`` document: only the phone's settings.

    Keeps the keys the panel's catalog marks for the iPhone
    (``PHONE_BEHAVIOR_KEYS``) or the iPad (``PAD_BEHAVIOR_KEYS``) and the ones
    the app needs to decode the document (``PHONE_BEHAVIOR_DECODE_KEYS``), in
    the order they came, and
    returns the dropped keys, sorted. What goes is a watch only setting, the
    room keys a watch's main house keeps in ``behavior`` (a phone has the
    ``rooms`` kind for those), a developer flag, or a key this build does not
    know. A new object; the values are the same ones.
    """
    kept = {
        key: value
        for key, value in document.items()
        if key in PHONE_BEHAVIOR_KEYS or key in PAD_BEHAVIOR_KEYS or key in PHONE_BEHAVIOR_DECODE_KEYS
    }
    return kept, sorted(key for key in document if key not in kept)


def validate_document(kind: str, document: Any, *, check_items: bool = False) -> int:
    """Check the envelope and shape of one document and return its size in bytes.

    An object, its kind's list key present and a list when the kind has one,
    and under the kind's cap. A page config's pages are then checked for the
    shape the watch needs to survive (see :func:`_check_pages`): the page
    level always, the tile level only with ``check_items``, which a panel save
    and a restore pass and a device save does not. A catalog's entries are
    checked for an id and a name (see :func:`_check_catalog`), the menus'
    sections and slot lists for their shape (see :func:`_check_menus`), the
    voice settings' phrases and defaults (see :func:`_check_voice`) and the
    status pages' pages and rows (see :func:`_check_status_pages`) and the
    Control Center list's entries (see :func:`_check_control_center`). The
    notification style and the rooms, like the behavior settings, are any
    object.

    The server guards the shape, not the content. No key's value is looked at
    beyond the ids and the shape of a tile's icon glow and arrangement: the app is the only thing that understands a tile or a
    setting, and a server that half understood one would refuse configs a
    newer app writes. A designer tile's ``design`` is held to its budget
    (:func:`_check_design`), and that is all that is read of it.

    With ``check_items`` a page config also loses the old layers (``design``,
    :func:`drop_tile_designs`) of every tile but a designer tile in place,
    before its size is measured: a panel tab opened before layers went still
    sends them, and its save goes through without them rather than being
    refused.
    """
    if not isinstance(document, dict):
        raise WatchConfigValidationError("document must be a JSON object")
    list_key = _KIND_LIST_KEYS.get(kind)
    if list_key is not None and not isinstance(document.get(list_key), list):
        raise WatchConfigValidationError(f"document.{list_key} must be a list")
    if kind == "pages" and check_items:
        drop_tile_designs(document)
    size = document_size(document)
    limit = WATCH_CONFIG_MAX_DOCUMENT_BYTES[kind]
    if size > limit:
        raise WatchConfigValidationError(
            f"document is {size} bytes; the limit for {kind} is {limit}"
        )
    if kind == "pages":
        _check_pages(document["pages"], check_items=check_items)
    elif kind == "catalog":
        _check_catalog(document)
    elif kind == "menus":
        _check_menus(document)
    elif kind == "voice":
        _check_voice(document)
    elif kind == "status_pages":
        _check_status_pages(document["statusPages"])
    elif kind == "control_center":
        _check_control_center(document["entities"])
    return size


# The phrase library's cap, `TTSConfiguration.maxPhrases` in the app.
_VOICE_MAX_PHRASES = 8
# The voice settings' keys besides the phrases that the guard checks when
# present, each with the JSON type it must have. `schemaVersion` and the last
# three are optionals in the app, so null is taken for them too; the defaults
# are not, but a document without them is left to the app's own decode (the
# contract asks for the shape only).
_VOICE_STRING_KEYS = ("defaultTTSEngine",)
_VOICE_OPTIONAL_STRING_KEYS = ("defaultAssistAgentId", "watchSpeechVoiceIdentifier")
_VOICE_OPTIONAL_BOOL_KEYS = ("watchSpeakReplyInSilentMode",)


def _check_voice(document: dict[str, Any]) -> None:
    """The voice settings' shape guard, for every writer.

    ``phrases`` (present and a list, see ``_KIND_LIST_KEYS``) holds at most
    eight objects, each with a non-empty string ``id``, no two sharing one:
    menus point at phrases by id, so a phrase with no id or a shared one
    would send a slot to the wrong phrase. ``defaultSpeakers`` is a list of
    strings when present, ``defaultTTSEngine`` a string, ``schemaVersion`` an
    integer, and ``defaultAssistAgentId``, ``watchSpeechVoiceIdentifier`` and
    ``watchSpeakReplyInSilentMode`` a string, a string and a bool (or null).
    No phrase key besides ``id`` is looked at, and no other key at all, so a
    newer app can add some.
    """
    phrases = document["phrases"]
    if len(phrases) > _VOICE_MAX_PHRASES:
        raise WatchConfigValidationError(
            f"document.phrases holds {len(phrases)} phrases; "
            f"the limit is {_VOICE_MAX_PHRASES}"
        )
    seen: dict[str, int] = {}
    for index, phrase in enumerate(phrases):
        where = f"document.phrases[{index}]"
        if not isinstance(phrase, dict):
            raise WatchConfigValidationError(f"{where} must be an object")
        phrase_id = phrase.get("id")
        if not isinstance(phrase_id, str) or not phrase_id:
            raise WatchConfigValidationError(f"{where}.id must be a non-empty string")
        folded = phrase_id.upper()
        if folded in seen:
            raise WatchConfigValidationError(
                f'{where} has the phrase id "{phrase_id}" of '
                f"document.phrases[{seen[folded]}]; phrase ids must be unique"
            )
        seen[folded] = index
    if "defaultSpeakers" in document:
        speakers = document["defaultSpeakers"]
        if not isinstance(speakers, list) or not all(
            isinstance(speaker, str) for speaker in speakers
        ):
            raise WatchConfigValidationError(
                "document.defaultSpeakers must be a list of strings"
            )
    if "schemaVersion" in document:
        version = document["schemaVersion"]
        if version is not None and (isinstance(version, bool) or not isinstance(version, int)):
            raise WatchConfigValidationError("document.schemaVersion must be an integer")
    for key in _VOICE_STRING_KEYS:
        if key in document and not isinstance(document[key], str):
            raise WatchConfigValidationError(f"document.{key} must be a string")
    for key in _VOICE_OPTIONAL_STRING_KEYS:
        if document.get(key) is not None and not isinstance(document[key], str):
            raise WatchConfigValidationError(f"document.{key} must be a string")
    for key in _VOICE_OPTIONAL_BOOL_KEYS:
        if document.get(key) is not None and not isinstance(document[key], bool):
            raise WatchConfigValidationError(f"document.{key} must be a bool")


def _check_status_pages(pages: list[Any]) -> None:
    """The status pages' shape guard, for every writer.

    Each page is an object with a non-empty string ``id``, no two pages
    sharing one, and a string ``name``. Its ``rows`` is a list of objects,
    each with a non-empty string ``id``, no two in the page sharing one. The
    same id in two pages is not refused: each page is a list of its own.

    The watch decodes the whole list or nothing, so a page or row with no id
    (the app's decoder requires both) must not land whoever writes it. Tiles
    and menu slots point at pages by id, so two pages sharing one would open
    the wrong page. Ids are compared ignoring case, as for pages: the app
    reads them as UUIDs. No other key is looked at, so a newer app can add
    some.
    """
    seen: dict[str, int] = {}
    for index, page in enumerate(pages):
        where = f"document.statusPages[{index}]"
        if not isinstance(page, dict):
            raise WatchConfigValidationError(f"{where} must be an object")
        page_id = page.get("id")
        if not isinstance(page_id, str) or not page_id:
            raise WatchConfigValidationError(f"{where}.id must be a non-empty string")
        folded = page_id.upper()
        if folded in seen:
            raise WatchConfigValidationError(
                f'{where} has the page id "{page_id}" of '
                f"document.statusPages[{seen[folded]}]; page ids must be unique"
            )
        seen[folded] = index
        if not isinstance(page.get("name"), str):
            raise WatchConfigValidationError(f"{where}.name must be a string")
        rows = page.get("rows")
        if not isinstance(rows, list):
            raise WatchConfigValidationError(f"{where}.rows must be a list")
        seen_rows: dict[str, int] = {}
        for row_index, row in enumerate(rows):
            at = f"{where}.rows[{row_index}]"
            if not isinstance(row, dict):
                raise WatchConfigValidationError(f"{at} must be an object")
            row_id = row.get("id")
            if not isinstance(row_id, str) or not row_id:
                raise WatchConfigValidationError(f"{at}.id must be a non-empty string")
            folded_row = row_id.upper()
            if folded_row in seen_rows:
                raise WatchConfigValidationError(
                    f'{at} has the row id "{row_id}" of rows[{seen_rows[folded_row]}]; '
                    "row ids must be unique in a page"
                )
            seen_rows[folded_row] = row_index


# The string keys every Control Center entry carries besides its `entityId`.
# The app's decoder (`CuratedEntity`) requires all of them.
_CONTROL_CENTER_STRING_KEYS = ("displayName", "iconName", "domain")


def _check_control_center(entities: list[Any]) -> None:
    """The Control Center list's shape guard, for every writer.

    Each entry is an object with a non-empty string ``entityId``, no two
    entries sharing one, and a string ``displayName``, ``iconName`` and
    ``domain``. The watch decodes the whole list or nothing, so an entry
    missing one of these (the app's decoder requires all four) must not land
    whoever writes it, and a control that offers the same entity twice is
    one the phone's editor cannot make. Entity ids are compared as written:
    Home Assistant's are lowercase. No other key is looked at, so a newer app
    can add some, and the domain is not checked against the ones the watch
    shows: an entry in any other domain is stored and never drawn.
    """
    seen: dict[str, int] = {}
    for index, entity in enumerate(entities):
        where = f"document.entities[{index}]"
        if not isinstance(entity, dict):
            raise WatchConfigValidationError(f"{where} must be an object")
        entity_id = entity.get("entityId")
        if not isinstance(entity_id, str) or not entity_id:
            raise WatchConfigValidationError(
                f"{where}.entityId must be a non-empty string"
            )
        if entity_id in seen:
            raise WatchConfigValidationError(
                f'{where} has the entity id "{entity_id}" of '
                f"document.entities[{seen[entity_id]}]; entity ids must be unique"
            )
        seen[entity_id] = index
        for key in _CONTROL_CENTER_STRING_KEYS:
            if not isinstance(entity.get(key), str):
                raise WatchConfigValidationError(f"{where}.{key} must be a string")


# The sections a menus document carries, every one required: the Anywhere
# menu (`QuickActionConfig`), the Entity quick menu (`EntityRadialConfig`) and
# the page switcher's style (`PageSwitcherConfig`). Both apps read a missing
# section as "refuse the document", never as "reset that menu", so a writer
# that drops one cannot wipe a menu by accident.
_MENUS_SECTION_KEYS = ("quickAction", "entityRadial", "pageSwitcher")


def _menus_probe(sections: dict[str, Any]) -> dict[str, Any]:
    """A whole menus document holding one menu's ``sections``, every other
    section a blank object, keys sorted as the phone writes them: what the
    menus guard (:func:`_check_menus`) needs to look at one menu, and the
    document a library read of a menu returns. The blanks are never saved:
    a library save of a menu reads only its own unit's sections."""
    whole = {"schemaVersion": 1, **{key: {} for key in _MENUS_SECTION_KEYS}, **sections}
    return {key: whole[key] for key in sorted(whole)}


def _check_menus(document: dict[str, Any]) -> None:
    """The menus' shape guard, for every writer.

    ``quickAction``, ``entityRadial`` and ``pageSwitcher`` are each present
    and an object. ``quickAction.slots`` and every key of ``entityRadial``
    whose name ends in ``Slots`` are slot lists (see :func:`_check_slot_list`),
    and ``entityRadial.entityOverrides`` is absent or an object whose every
    value is a slot list. A slot with no id is given a new one on every decode
    and two slots sharing one confuse the editor, so neither may land whoever
    writes it. No other key is looked at, so a newer app can add some.
    """
    for key in _MENUS_SECTION_KEYS:
        if key not in document:
            raise WatchConfigValidationError(f"document.{key} is required")
        if not isinstance(document[key], dict):
            raise WatchConfigValidationError(f"document.{key} must be an object")
    quick_action = document["quickAction"]
    if "slots" in quick_action:
        _check_slot_list(quick_action["slots"], "document.quickAction.slots")
    entity_radial = document["entityRadial"]
    for key, slots in entity_radial.items():
        if key.endswith("Slots"):
            _check_slot_list(slots, f"document.entityRadial.{key}")
    if "entityOverrides" not in entity_radial:
        return
    overrides = entity_radial["entityOverrides"]
    if not isinstance(overrides, dict):
        raise WatchConfigValidationError(
            "document.entityRadial.entityOverrides must be an object"
        )
    for entity_id, slots in overrides.items():
        _check_slot_list(
            slots, f'document.entityRadial.entityOverrides["{entity_id}"]'
        )


def _check_slot_list(slots: Any, where: str) -> None:
    """One menu slot list: a list of objects, each with a non-empty string
    ``id``, no two in the list sharing one.

    Ids are compared ignoring case, as for pages: the app reads them as UUIDs,
    which parse the same either way. The same id in two different lists is
    not refused: each list is a menu of its own.
    """
    if not isinstance(slots, list):
        raise WatchConfigValidationError(f"{where} must be a list")
    seen: dict[str, int] = {}
    for index, slot in enumerate(slots):
        at = f"{where}[{index}]"
        if not isinstance(slot, dict):
            raise WatchConfigValidationError(f"{at} must be an object")
        slot_id = slot.get("id")
        if not isinstance(slot_id, str) or not slot_id:
            raise WatchConfigValidationError(f"{at}.id must be a non-empty string")
        folded = slot_id.upper()
        if folded in seen:
            raise WatchConfigValidationError(
                f'{at} has the slot id "{slot_id}" of {where}[{seen[folded]}]; '
                "slot ids must be unique in a list"
            )
        seen[folded] = index


# The library lists a catalog may carry, each optional. Macros were removed,
# but an older phone still sends its `macros` list, so it stays accepted (and
# checked) here; the panel no longer reads it.
_CATALOG_LIST_KEYS = ("httpActions", "macros", "statusPages")


def _check_catalog(document: dict[str, Any]) -> None:
    """The library catalog's shape guard, for every writer.

    ``httpActions``, ``macros`` and ``statusPages`` are each absent or a list,
    and each entry an object with a non-empty string ``id`` and a string
    ``name``. What the panel's picker needs to list an entry and point a tile
    at it; ``macros`` is only an older phone's leftover, kept so its catalog
    is still accepted. No other key is looked at, so a newer app can add some.
    """
    for list_key in _CATALOG_LIST_KEYS:
        if list_key not in document:
            continue
        entries = document[list_key]
        if not isinstance(entries, list):
            raise WatchConfigValidationError(f"document.{list_key} must be a list")
        for index, entry in enumerate(entries):
            where = f"document.{list_key}[{index}]"
            if not isinstance(entry, dict):
                raise WatchConfigValidationError(f"{where} must be an object")
            entry_id = entry.get("id")
            if not isinstance(entry_id, str) or not entry_id:
                raise WatchConfigValidationError(f"{where}.id must be a non-empty string")
            if not isinstance(entry.get("name"), str):
                raise WatchConfigValidationError(f"{where}.name must be a string")


def _check_pages(pages: list[Any], *, check_items: bool) -> None:
    """The page config's shape guard, in two levels.

    Every writer: each page is an object with a non-empty string ``id``, and
    no two pages share one. Duplicate page ids crash the watch, and a page with
    no id is given a new one on every decode, so neither may land whoever
    writes it.

    With ``check_items`` (a panel save or a restore): ``items`` is a list when
    present, each item an object with a non-empty string ``id`` and
    ``entityId``, no two items in one page share an id, a tile's
    ``iconGlow`` (the glow behind its icon) has the shape the apps read
    (:func:`_check_icon_glow`), and so has its ``arrange`` (where its parts
    sit, :func:`check_arrange`), and its ``iconPhotoId`` is a UUID
    (:func:`_check_icon_photo`) and its ``iconPhotoLook`` a string
    (:func:`_check_icon_photo_look`), and a designer tile's ``design`` and a
    live tile's ``live`` keep to their budgets (:func:`_check_design`,
    :func:`_check_live`), and the ``dress`` of the page and of a tile is a
    style's id (:func:`_check_dress`). A device save skips this level on
    purpose: a phone refused for a fault in its own old tiles could never
    upload again, while the panel can always fix what it sends.

    Ids are compared ignoring case. The app reads them as UUIDs, which parse
    the same either way, so ``"ab"`` and ``"AB"`` are one id on the watch.
    """
    seen: dict[str, int] = {}
    for index, page in enumerate(pages):
        where = f"document.pages[{index}]"
        if not isinstance(page, dict):
            raise WatchConfigValidationError(f"{where} must be an object")
        page_id = page.get("id")
        if not isinstance(page_id, str) or not page_id:
            raise WatchConfigValidationError(f"{where}.id must be a non-empty string")
        folded = page_id.upper()
        if folded in seen:
            raise WatchConfigValidationError(
                f'{where} has the page id "{page_id}" of '
                f"document.pages[{seen[folded]}]; page ids must be unique"
            )
        seen[folded] = index
        if check_items:
            _check_items(page, f'{where} (id "{page_id}")')


def _check_items(page: dict[str, Any], where: str) -> None:
    """The tile level of :func:`_check_pages` for one page. ``where`` names
    the page by index and id, so a refusal says which page to look at.

    Before the tiles, what the page sets for several of them at once
    (``styles``) and each tile's ``own``: a closed shape
    (:func:`page_styles.check_styles`), whose arrangements and glows are
    checked as a tile's are. A device never sends either key. The page's own
    ``dress`` is read here too."""
    # A null style is none, as for a tile's glow.
    if page.get(DRESS_KEY) is not None:
        _check_dress(page[DRESS_KEY], where)
    try:
        check_styles(page)
    except StylesError as err:
        raise WatchConfigValidationError(f"{where}.{err}") from err
    for layer, key, value in layer_values(page):
        if value is not None and key == _ARRANGE_KEY:
            check_arrange(value, f"{where}.{layer}")
        elif value is not None and key == _ICON_GLOW_KEY:
            _check_icon_glow(value, f"{where}.{layer}")
        elif value is not None and key in (TAP_KEY, HOLD_KEY):
            _check_touch(value, f"{where}.{layer}.{key}")
    if "items" not in page:
        return
    items = page["items"]
    if not isinstance(items, list):
        raise WatchConfigValidationError(f"{where}.items must be a list")
    seen: dict[str, int] = {}
    for index, item in enumerate(items):
        at = f"{where}.items[{index}]"
        if not isinstance(item, dict):
            raise WatchConfigValidationError(f"{at} must be an object")
        for key in ("id", "entityId"):
            value = item.get(key)
            if not isinstance(value, str) or not value:
                raise WatchConfigValidationError(f"{at}.{key} must be a non-empty string")
        folded = item["id"].upper()
        if folded in seen:
            raise WatchConfigValidationError(
                f'{at} has the item id "{item["id"]}" of items[{seen[folded]}]; '
                "item ids must be unique in a page"
            )
        seen[folded] = index
        # A null glow is no setting, as the panel and the apps read it: a
        # writer that nulls the key instead of deleting it must not leave a
        # tile the panel cannot save.
        if item.get(_ICON_GLOW_KEY) is not None:
            _check_icon_glow(item[_ICON_GLOW_KEY], at)
        # A null arrangement is Default, as for the glow.
        if item.get(_ARRANGE_KEY) is not None:
            check_arrange(item[_ARRANGE_KEY], at)
        # A null photo is no photo, as for the glow.
        if item.get(_ICON_PHOTO_KEY) is not None:
            _check_icon_photo(item[_ICON_PHOTO_KEY], at)
        # A null look is the normal look, as for the photo.
        if item.get(_ICON_PHOTO_LOOK_KEY) is not None:
            _check_icon_photo_look(item[_ICON_PHOTO_LOOK_KEY], at)
        # A null design is a designer tile not designed yet, as for the glow.
        # Any other tile lost its design before this (drop_tile_designs).
        if _is_designer_tile(item) and item.get(_DESIGN_KEY) is not None:
            _check_design(item[_DESIGN_KEY], at)
        # A null style is the page's, as for the glow.
        if item.get(DRESS_KEY) is not None:
            _check_dress(item[DRESS_KEY], at)
        # A null object is a live tile with nothing changed, as for the glow.
        if item.get(LIVE_KEY) is not None:
            _check_live(item[LIVE_KEY], at)
        # A null slide is the design's own, as for the glow.
        if item.get(SLIDE_KEY) is not None:
            _check_slide(item[SLIDE_KEY], at)
        # A null tap or hold is the usual one, as for the glow.
        for key in (TAP_KEY, HOLD_KEY):
            if item.get(key) is not None:
                _check_touch(item[key], f"{at}.{key}")


def _check_touch(does: Any, where: str) -> None:
    """The guard for what a tap or a hold does (``tapDoes``, ``holdDoes`` of a
    tile or a kind's looks), and for the device a slide sets (``upOn``,
    ``sideOn``). Run only where :func:`_check_items` runs: a panel save or a
    restore, never a device save.

    An object of a few short texts. Which actions, modes and devices there are
    is not read, as for a slide.
    """
    if not isinstance(does, dict) or len(does) > 8:
        raise WatchConfigValidationError(f"{where} must be an object of a few short texts")
    for key, value in does.items():
        if value is not None and not (isinstance(value, str) and len(value) <= _TOUCH_MAX_TEXT):
            raise WatchConfigValidationError(f"{where}.{key} must be a text, {_TOUCH_MAX_TEXT} characters at most")


# An entity id is 255 characters at most.
_TOUCH_MAX_TEXT = 255


def _check_slide(slide: Any, at: str) -> None:
    """The guard for the ``slide`` of a tile, run only where
    :func:`_check_items` runs: a panel save or a restore, never a device save.

    An object: ``on`` true or false, ``up`` and ``side`` a short word each, and
    ``upOn`` and ``sideOn`` another device (:func:`_check_touch`). Which
    words there are is not read: an app passes over one it does not know, so a
    newer panel's goes through.
    """
    where = f"{at}.{SLIDE_KEY}"
    if not isinstance(slide, dict) or len(slide) > 8:
        raise WatchConfigValidationError(f"{where} must be an object of on, up and side")
    for key, value in slide.items():
        if key == "on":
            if not isinstance(value, bool):
                raise WatchConfigValidationError(f"{where}.on must be true or false")
        elif key in ("upOn", "sideOn"):
            if value is not None:
                _check_touch(value, f"{where}.{key}")
        elif value is not None and not (isinstance(value, str) and len(value) <= 40):
            raise WatchConfigValidationError(f"{where}.{key} must be a word, 40 characters at most")


# A whole style's id, as the table ``dresses.json`` of the panel and the apps
# has them, or ``none``.
_DRESS_RE = re.compile(r"[a-z][a-z0-9_-]{0,23}")


def _check_dress(dress: Any, at: str) -> None:
    """The guard for the ``dress`` of a page or a tile, run only where
    :func:`_check_items` runs: a panel save or a restore, never a device save.

    A short word in lower case. Which styles there are is not read: the apps
    draw their own look for one they do not know and keep it, so a newer
    panel's goes through.
    """
    if not isinstance(dress, str) or not _DRESS_RE.fullmatch(dress):
        raise WatchConfigValidationError(
            f"{at}.{DRESS_KEY} must be the name of a style: a word in lower case, 24 characters at most"
        )


def _check_live(live: Any, at: str) -> None:
    """The tile level's guard for one tile's ``live`` (``live_tiles.py``), run
    only where :func:`_check_items` runs: a panel save or a restore, never a
    device save. ``at`` names the tile by page and index.

    An object of at most ``LIVE_MAX_BYTES`` as compact UTF-8 JSON: ``face`` a
    string, ``with`` an object of entity ids (each a string or a list of
    strings) and ``set`` an object of strings, numbers, booleans or lists of
    strings, no list over ``LIVE_MAX_LIST`` long and no text over
    ``LIVE_MAX_TEXT``. So nothing in it is deeper
    than a list in an object in it. Each part is optional, and null is taken as
    absent. Which faces, roles and options there are is not read, so a newer
    panel's go through, and a key beside the three is let be when it is no
    deeper than they are.
    """
    where = f"{at}.{LIVE_KEY}"
    if not isinstance(live, dict):
        raise WatchConfigValidationError(f"{where} must be an object")
    try:
        size = document_size(live)
    except (WatchConfigValidationError, RecursionError) as err:
        raise WatchConfigValidationError(f"{where} is not JSON serializable") from err
    if size > LIVE_MAX_BYTES:
        raise WatchConfigValidationError(
            f"{where} is {size} bytes; it is limited to {LIVE_MAX_BYTES}"
        )
    if live.get("face") is not None and not isinstance(live["face"], str):
        raise WatchConfigValidationError(f"{where}.face must be a string")

    def is_strings(value: Any) -> bool:
        return isinstance(value, list) and all(isinstance(one, str) for one in value)

    for part, words in (
        ("with", "an entity id or a list of them"),
        ("set", "a string, a number, true or false, or a list of strings"),
    ):
        held = live.get(part)
        if held is None:
            continue
        if not isinstance(held, dict):
            raise WatchConfigValidationError(f"{where}.{part} must be an object")
        for key, value in held.items():
            single = str if part == "with" else (str, int, float)
            if value is not None and not isinstance(value, single) and not is_strings(value):
                raise WatchConfigValidationError(f"{where}.{part}.{key} must be {words}")
            if isinstance(value, list) and len(value) > LIVE_MAX_LIST:
                raise WatchConfigValidationError(
                    f"{where}.{part}.{key} has {len(value)} values; it is limited to {LIVE_MAX_LIST}"
                )
            # Never the text itself in the words: it may be a password.
            for text in value if isinstance(value, list) else [value]:
                if isinstance(text, str) and len(text) > LIVE_MAX_TEXT:
                    raise WatchConfigValidationError(
                        f"{where}.{part}.{key} has a text of {len(text)} characters; it is limited to {LIVE_MAX_TEXT}"
                    )
    for key, value in live.items():
        if key not in ("face", "with", "set") and _depth(value) > 2:
            raise WatchConfigValidationError(f"{where}.{key} is too deep")


def _depth(value: Any) -> int:
    """How many objects and lists lie in each other, from this value in."""
    inside = value.values() if isinstance(value, dict) else value if isinstance(value, list) else None
    return 0 if inside is None else 1 + max(map(_depth, inside), default=0)


# A designer tile's design (app repo docs/designer_tile_plan_2026-12.md,
# "Tile"): a complication document of its own, with its compiled values
# template and the entities those values read.
_DESIGN_KEY = "design"
_DESIGN_TEMPLATE_KEY = "template"
_DESIGN_ENTITIES_KEY = "entities"
_DESIGN_LAYERS_KEY = "elements"


def _is_designer_tile(item: Mapping[str, Any]) -> bool:
    """Whether a tile is a designer tile: its entity id's kind, the part
    before the first dot, is ``designer``."""
    entity_id = item.get("entityId")
    return isinstance(entity_id, str) and entity_id.split(".", 1)[0] == DESIGNER_TILE_KIND


def _check_design(design: Any, at: str) -> None:
    """The tile level's guard for one designer tile's ``design``, run only
    where :func:`_check_items` runs: a panel save or a restore, never a device
    save. ``at`` names the tile by page and index.

    The design is an object of at most ``DESIGNER_MAX_DESIGN_BYTES`` as
    compact UTF-8 JSON (:func:`document_size`), its ``elements`` a list of at
    most ``DESIGNER_MAX_LAYERS`` layers, its ``template`` a string of at most
    ``DELTA_MAX_DESIGN_TEMPLATE_CHARS`` code points (what a device may send in
    the delta), and its ``entities`` a list of strings. Each is optional, and
    null is taken as absent. Over the budget is refused, never cut: the panel
    holds the design to the same budget, so only a panel that skipped it
    lands here. The layers themselves are not read: the apps draw them and
    the panel checks them.
    """
    where = f"{at}.{_DESIGN_KEY}"
    if not isinstance(design, dict):
        raise WatchConfigValidationError(f"{where} must be an object")
    try:
        size = document_size(design)
    except WatchConfigValidationError as err:
        raise WatchConfigValidationError(f"{where} is not JSON serializable") from err
    if size > DESIGNER_MAX_DESIGN_BYTES:
        raise WatchConfigValidationError(
            f"{where} is {size} bytes; a design is limited to {DESIGNER_MAX_DESIGN_BYTES}"
        )
    layers = design.get(_DESIGN_LAYERS_KEY)
    if layers is not None:
        if not isinstance(layers, list):
            raise WatchConfigValidationError(f"{where}.{_DESIGN_LAYERS_KEY} must be a list")
        if len(layers) > DESIGNER_MAX_LAYERS:
            raise WatchConfigValidationError(
                f"{where} has {len(layers)} layers; a design is limited to {DESIGNER_MAX_LAYERS}"
            )
    template = design.get(_DESIGN_TEMPLATE_KEY)
    if template is not None:
        if not isinstance(template, str):
            raise WatchConfigValidationError(f"{where}.{_DESIGN_TEMPLATE_KEY} must be a string")
        if len(template) > DELTA_MAX_DESIGN_TEMPLATE_CHARS:
            raise WatchConfigValidationError(
                f"{where}.{_DESIGN_TEMPLATE_KEY} is {len(template)} characters; "
                f"a design's template is limited to {DELTA_MAX_DESIGN_TEMPLATE_CHARS}"
            )
    entities = design.get(_DESIGN_ENTITIES_KEY)
    if entities is not None and (
        not isinstance(entities, list) or not all(isinstance(e, str) for e in entities)
    ):
        raise WatchConfigValidationError(
            f"{where}.{_DESIGN_ENTITIES_KEY} must be a list of entity ids"
        )


# A tile's photo (app repo docs/photo_tiles_plan_2026-10.md, "Tile key"): the
# id of a photo in the page photo store, drawn in place of the tile's icon.
# Absent is no photo. The phone writes UUIDs in upper case; any case is taken,
# as the store folds it.
_ICON_PHOTO_KEY = "iconPhotoId"
_UUID_RE = re.compile(
    r"[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}", re.IGNORECASE
)


def _check_icon_photo(photo_id: Any, at: str) -> None:
    """The tile level's guard for one tile's ``iconPhotoId``, run only where
    :func:`_check_items` runs: a panel save or a restore, never a device save.
    ``at`` names the tile by page and index.

    The id is a string shaped like a UUID, in any case. Whether a photo is
    stored under it is not checked: a device draws the tile's icon until the
    photo is there, and the photo may arrive from the phone after the save.
    """
    if not isinstance(photo_id, str) or not _UUID_RE.fullmatch(photo_id):
        raise WatchConfigValidationError(f"{at}.{_ICON_PHOTO_KEY} must be a photo's UUID")


# How a tile with a photo draws (app repo docs/photo_tiles_plan_2026-10.md,
# "Clear look"): "clear" is the Clear look, no fill and the photo over the
# name. Absent is the normal look, and so is any other string, so a look a
# later app adds never stops a save.
_ICON_PHOTO_LOOK_KEY = "iconPhotoLook"


def _check_icon_photo_look(look: Any, at: str) -> None:
    """The tile level's guard for one tile's ``iconPhotoLook``, run only where
    :func:`_check_items` runs: a panel save or a restore, never a device save.
    ``at`` names the tile by page and index.

    The look is a string. Its value is not checked: the apps read anything
    but ``"clear"`` as the normal look.
    """
    if not isinstance(look, str):
        raise WatchConfigValidationError(f"{at}.{_ICON_PHOTO_LOOK_KEY} must be a string")


# The glow behind a tile's icon (app repo docs/tile_layers_contract_2026-10.md,
# section 14), and the modes it takes.
_ICON_GLOW_KEY = "iconGlow"
_ICON_GLOW_MODES = ("auto", "on", "off")


def _check_icon_glow(glow: Any, at: str) -> None:
    """The tile level's guard for one tile's ``iconGlow``, run only where
    :func:`_check_items` runs: a panel save or a restore, never a device save.
    ``at`` names the tile by page and index.

    The setting is an object; when present, ``mode`` is ``"auto"``, ``"on"``
    or ``"off"``, ``size`` and ``brightness`` are finite numbers (a JSON
    ``true`` is not one), and ``color`` is a string. Ranges and colour forms
    are not checked: the apps clamp the numbers and read a colour they do not
    know as white. The panel refuses the same (``tileGlowProblems``).
    """
    where = f"{at}.{_ICON_GLOW_KEY}"
    if not isinstance(glow, dict):
        raise WatchConfigValidationError(f"{where} must be an object")
    if "mode" in glow and glow["mode"] not in _ICON_GLOW_MODES:
        raise WatchConfigValidationError(f'{where}.mode must be "auto", "on" or "off"')
    for key in ("size", "brightness"):
        if key not in glow:
            continue
        value = glow[key]
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            raise WatchConfigValidationError(f"{where}.{key} must be a number")
    if "color" in glow and not isinstance(glow["color"], str):
        raise WatchConfigValidationError(f"{where}.color must be a string")


# A tile's Arrangement (app repo docs/page_editor_calm_plan_2026-10.md, "The
# Arrangement key"): where its own parts sit when it is set to Free. Absent
# is Default, every part in its native place.
_ARRANGE_KEY = "arrange"
_ARRANGE_VERSION = 1
_ARRANGE_KEYS = ("v", "parts", "flow")
_ARRANGE_PARTS = ("icon", "name", "state", "bar", "button")
_ARRANGE_PART_KEYS = ("spot", "dx", "dy", "scale", "hidden")
_ARRANGE_SPOTS = ("tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br")
# Inclusive ranges: a move as a share of the tile's width or height, and a
# size as a share of the part's native one.
_ARRANGE_OFFSET_RANGE = (-0.5, 0.5)
_ARRANGE_SCALE_RANGE = (0.8, 1.5)
# The stacked layout (``flow``, frontend/test/fixtures-arrange/README.md):
# parts at one spot stand one over the other in ``order``. ``parts`` is
# written beside it for an app that does not know it.
_FLOW_KEYS = ("parts", "order")
_FLOW_PARTS = ("icon", "name", "state", "note")
_FLOW_PART_KEYS = ("spot", "dx", "dy", "scale", "hidden", "bold")
_FLOW_SCALE_RANGE = (0.6, 2.4)


def _is_number_in(value: Any, bounds: tuple[float, float]) -> bool:
    """A finite JSON number (a JSON ``true`` is not one) within ``bounds``,
    both ends included."""
    return (
        not isinstance(value, bool)
        and isinstance(value, (int, float))
        and math.isfinite(value)
        and bounds[0] <= value <= bounds[1]
    )


def check_arrange(arrange: Any, at: str) -> None:
    """The tile level's guard for one tile's ``arrange``, run only where
    :func:`_check_items` runs: a panel save or a restore, never a device save.
    ``at`` names the tile by page and index.

    The setting is an object with ``v`` 1 and, when present, ``parts``: an
    object keyed by ``icon``, ``name``, ``state``, ``bar`` and ``button``, so at
    most five. Each part is an object with, when present, ``spot`` one of the nine spots
    (``tl`` to ``br``), ``dx`` and ``dy`` finite numbers from -0.5 to 0.5,
    ``scale`` a finite number from 0.8 to 1.5 and ``hidden`` a bool. ``flow``,
    when present, is an object with ``parts`` of the same shape (``icon``,
    ``name``, ``state`` and ``note``, with a ``scale`` from 0.6 to 2.4 and a
    ``bold`` bool) and ``order``, a list of those names, each once. Any
    other key, at any level, is refused: unlike the rest of a tile, this is
    a closed shape the apps place parts by, and a key one of them does not
    know would be a setting that silently does nothing.
    """
    where = f"{at}.{_ARRANGE_KEY}"
    if not isinstance(arrange, dict):
        raise WatchConfigValidationError(f"{where} must be an object")
    for key in arrange:
        if key not in _ARRANGE_KEYS:
            raise WatchConfigValidationError(f'{where} has the unknown key "{key}"')
    version = arrange.get("v")
    # A JSON true would compare equal to 1 in Python; the apps read an integer.
    if isinstance(version, bool) or not isinstance(version, int) or version != _ARRANGE_VERSION:
        raise WatchConfigValidationError(f"{where}.v must be {_ARRANGE_VERSION}")
    if "parts" in arrange:
        _check_arrange_parts(
            arrange["parts"],
            f"{where}.parts",
            _ARRANGE_PARTS,
            _ARRANGE_PART_KEYS,
            _ARRANGE_SCALE_RANGE,
        )
    if "flow" not in arrange:
        return
    flow, where = arrange["flow"], f"{where}.flow"
    if not isinstance(flow, dict):
        raise WatchConfigValidationError(f"{where} must be an object")
    for key in flow:
        if key not in _FLOW_KEYS:
            raise WatchConfigValidationError(f'{where} has the unknown key "{key}"')
    if "parts" in flow:
        _check_arrange_parts(
            flow["parts"], f"{where}.parts", _FLOW_PARTS, _FLOW_PART_KEYS, _FLOW_SCALE_RANGE
        )
    if "order" in flow:
        order = flow["order"]
        if (
            not isinstance(order, list)
            or any(name not in _FLOW_PARTS for name in order)
            or len(set(order)) != len(order)
        ):
            raise WatchConfigValidationError(
                f"{where}.order must list {', '.join(_FLOW_PARTS)}, each at most once"
            )


def _check_arrange_parts(
    parts: Any,
    where: str,
    names: tuple[str, ...],
    keys: tuple[str, ...],
    scales: tuple[float, float],
) -> None:
    """The ``parts`` of an arrangement or of its flow: ``names`` may be in
    it, each with ``keys`` and a size within ``scales``."""
    if not isinstance(parts, dict):
        raise WatchConfigValidationError(f"{where} must be an object")
    for name, part in parts.items():
        if name not in names:
            raise WatchConfigValidationError(
                f'{where} has the unknown part "{name}"; the parts are '
                f"{', '.join(names[:-1])} and {names[-1]}"
            )
        at_part = f"{where}.{name}"
        if not isinstance(part, dict):
            raise WatchConfigValidationError(f"{at_part} must be an object")
        for key in part:
            if key not in keys:
                raise WatchConfigValidationError(f'{at_part} has the unknown key "{key}"')
        if "spot" in part and part["spot"] not in _ARRANGE_SPOTS:
            raise WatchConfigValidationError(
                f"{at_part}.spot must be one of {', '.join(_ARRANGE_SPOTS)}"
            )
        for key in ("dx", "dy"):
            if key in part and not _is_number_in(part[key], _ARRANGE_OFFSET_RANGE):
                raise WatchConfigValidationError(
                    f"{at_part}.{key} must be a number from -0.5 to 0.5"
                )
        if "scale" in part and not _is_number_in(part["scale"], scales):
            raise WatchConfigValidationError(
                f"{at_part}.scale must be a number from {scales[0]} to {scales[1]}"
            )
        for key in ("hidden", "bold"):
            if key in part and not isinstance(part[key], bool):
                raise WatchConfigValidationError(f"{at_part}.{key} must be true or false")


# The key tile layers kept on a tile. Layers were taken out before they were
# released (app repo docs/page_editor_calm_plan_2026-10.md), and what a tile
# still carries of them is dropped, never converted: on a panel save or a
# restore (:func:`validate_document`) and once on load
# (:meth:`WatchConfigStore._drop_old_tile_designs`). A designer tile keeps
# the same key for its own design (:func:`_check_design`), so its tile is
# never touched.
_OLD_TILE_DESIGN_KEY = _DESIGN_KEY


def _drop_designs_from_pages(pages: Any) -> bool:
    """Take ``design`` off every tile but a designer tile of every page in
    a list of pages, in place. True when one was there. Anything that is not
    a page or a tile is left alone."""
    dropped = False
    for page in pages if isinstance(pages, list) else []:
        items = page.get("items") if isinstance(page, dict) else None
        for item in items if isinstance(items, list) else []:
            if (
                isinstance(item, dict)
                and _OLD_TILE_DESIGN_KEY in item
                and not _is_designer_tile(item)
            ):
                del item[_OLD_TILE_DESIGN_KEY]
                dropped = True
    return dropped


def drop_tile_designs(document: Any) -> bool:
    """Take the old tile layers (``design``) off every tile but a designer
    tile of a pages document, in place. True when one was there."""
    pages = document.get("pages") if isinstance(document, dict) else None
    return _drop_designs_from_pages(pages)


def template_budget(document: Any) -> int:
    """How many distinct delta templates a pages document asks a device to
    send: the Show tile templates of every tile on every page, each text
    counted once (tiles with the same text share one ``show_<hash>`` key on
    the device).

    A ``showWhenTemplate`` counts when it is a non-blank string of at most
    ``SHOW_TEMPLATE_MAX_CHARS`` code points, the ones a device sends
    (``TemplateCondition.subscribable`` in the app). The pages save replies
    set this against ``TEMPLATE_BUDGET_LIMIT`` (:func:`template_budget_reply`).
    Anything that is not a pages document, or a page or tile that is not an
    object, counts nothing.
    """
    seen: set[str] = set()
    pages = document.get("pages") if isinstance(document, dict) else None
    for page in pages if isinstance(pages, list) else []:
        items = page.get("items") if isinstance(page, dict) else None
        for item in items if isinstance(items, list) else []:
            if not isinstance(item, dict):
                continue
            show = item.get("showWhenTemplate")
            if isinstance(show, str) and show.strip() and len(show) <= SHOW_TEMPLATE_MAX_CHARS:
                seen.add(show)
    return len(seen)


def template_budget_reply(document: Any, scope: str) -> dict[str, Any]:
    """``template_budget`` for a pages save reply: ``{"used", "limit",
    "scope"}``, ``scope`` being ``"device"`` for a device's whole record and
    ``"page"`` for one library page saved on its own."""
    return {"used": template_budget(document), "limit": TEMPLATE_BUDGET_LIMIT, "scope": scope}


def canonical_hash(document: dict[str, Any]) -> str:
    """The hash the server writes for a panel save: SHA-256 of compact,
    sorted-key JSON, as lowercase hex.

    Exactly ``json.dumps(document, sort_keys=True, separators=(",", ":"),
    ensure_ascii=False)`` encoded as UTF-8: keys in code point order, no
    whitespace, non-ASCII unescaped and ``/`` not escaped. The phone hashes its
    own encoder's bytes, which escape ``/`` and may order keys differently, so
    it should not expect to arrive at this value for the same document. A
    phone that compares its own hash with this one reads the panel's save as a
    local change and uploads it back once, which is harmless but visible as an
    extra revision.
    """
    encoded = json.dumps(
        document, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    )
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def _validate_revision(revision: Any) -> int:
    """A history revision to look up: a whole number of at least 1."""
    if isinstance(revision, bool) or not isinstance(revision, int) or revision < 1:
        raise WatchConfigValidationError("revision must be a positive integer")
    return revision


def _validate_base_revision(base_revision: Any) -> int:
    if (
        isinstance(base_revision, bool)
        or not isinstance(base_revision, int)
        or base_revision < 0
    ):
        raise WatchConfigValidationError("base_revision must be a non-negative integer")
    return base_revision


def validate_hash(document_hash: Any) -> str:
    """The client's document hash: 64 lowercase hex characters."""
    if not isinstance(document_hash, str) or not _HASH_RE.fullmatch(document_hash):
        raise WatchConfigValidationError(
            "hash must be a SHA-256 digest in lowercase hex"
        )
    return document_hash


def _text_or_none(value: Any) -> str | None:
    """A stored string field, or ``None`` when it is absent, empty or junk."""
    return value if isinstance(value, str) and value else None


# The longest reason an unreadable report keeps. The watch sends a few words;
# anything longer is cut rather than refused, so the report itself still lands.
REJECT_REASON_MAX_CHARS = 120


def reject_reason(value: Any) -> str | None:
    """A device's reason for an unreadable report, made safe to keep and show.

    ``None`` for anything but a string, and for one that is empty once control
    characters are dropped and runs of white space are made one space. Longer
    than :data:`REJECT_REASON_MAX_CHARS` is cut to it. Never refuses: a bad
    reason must not cost the report it came with.
    """
    if not isinstance(value, str):
        return None
    text = " ".join(
        "".join(ch if ch.isprintable() else " " for ch in value).split()
    )
    return text[:REJECT_REASON_MAX_CHARS].rstrip() or None


@dataclass
class WatchConfigHistoryEntry:
    """One document a later save replaced, with that revision's own envelope.

    Every entry this build files carries all four envelope fields. ``None``
    is for one read off disk without a field (hand-edited, or written by a
    build that left it empty): the entry is kept, and the panel shows the
    field as unknown.
    """

    revision: int
    hash: str | None
    updated_at: str | None
    updated_by: str | None
    document: dict[str, Any]

    def as_dict(self) -> dict[str, Any]:
        return {
            "revision": self.revision,
            "hash": self.hash,
            "updated_at": self.updated_at,
            "updated_by": self.updated_by,
            "document": self.document,
        }

    def summary(self) -> dict[str, Any]:
        """The entry as the panel's history list shows it: the envelope and
        the document's size (compact UTF-8 JSON, as the cap measures it), but
        never the document."""
        return {
            "revision": self.revision,
            "hash": self.hash,
            "updated_at": self.updated_at,
            "updated_by": self.updated_by,
            "size": document_size(self.document),
        }

    @classmethod
    def from_dict(cls, raw: Any) -> WatchConfigHistoryEntry | None:
        """One entry off disk, or ``None`` for anything unusable.

        Junk drops rather than refuses: history is a safety net, and a
        hand-edited file must not cost someone their current config. Only a
        whole-number revision and an object document are required; a missing
        envelope field reads as ``None``.
        """
        if not isinstance(raw, dict):
            return None
        revision = raw.get("revision")
        document = raw.get("document")
        if isinstance(revision, bool) or not isinstance(revision, int):
            return None
        if not isinstance(document, dict):
            return None
        return cls(
            revision=revision,
            hash=_text_or_none(raw.get("hash")),
            updated_at=_text_or_none(raw.get("updated_at")),
            updated_by=_text_or_none(raw.get("updated_by")),
            document=document,
        )


@dataclass
class WatchConfigRecord:
    """One owner's document of one kind, plus its envelope."""

    owner_watch_id: str
    kind: str
    revision: int
    hash: str
    updated_at: str
    updated_by: str
    document: dict[str, Any]
    # Past documents, oldest first. No signed reply carries it; the panel
    # lists and restores it.
    history: list[WatchConfigHistoryEntry] = field(default_factory=list)
    # Measured on save and on load, never written to disk. Diagnostics report
    # it so a large config is visible without anyone reading the document.
    size_bytes: int = 0
    # The highest revision a device is known to hold (0 for none), and when
    # that became known (``None`` for never). See the module docstring.
    delivered_revision: int = 0
    delivered_at: str | None = None
    # The last revision a device reported it could not decode (0 for none),
    # and when (``None`` for never). See the module docstring.
    rejected_revision: int = 0
    rejected_at: str | None = None
    # The device's words for why, when it gave any. Kept and cleared with
    # ``rejected_revision``.
    rejected_reason: str | None = None
    # The watch's plan, pages only. See the module docstring.
    multiple_pages: bool | None = None

    def as_storage_dict(self) -> dict[str, Any]:
        stored: dict[str, Any] = {
            "revision": self.revision,
            "hash": self.hash,
            "updated_at": self.updated_at,
            "updated_by": self.updated_by,
            "delivered_revision": self.delivered_revision,
            "delivered_at": self.delivered_at,
            "rejected_revision": self.rejected_revision,
            "rejected_at": self.rejected_at,
            "rejected_reason": self.rejected_reason,
            "document": self.document,
        }
        if self.multiple_pages is not None:
            stored["multiple_pages"] = self.multiple_pages
        if self.history:
            stored["history"] = [entry.as_dict() for entry in self.history]
        return stored

    def mark_delivered(self, revision: int, *, confirmed: bool = False) -> bool:
        """Record that a device holds ``revision``. Returns whether anything
        moved.

        ``delivered_revision`` only ever forwards, and never past the record's
        own revision, so a reply carrying an older copy cannot make a newer
        save look delivered.

        ``confirmed`` means the device itself said it holds ``revision`` (it
        asked from that revision), not merely that the document was sent to
        it. Only then is an unreadable report about that revision
        or an earlier one cleared: the device has since read and applied it,
        and the panel must stop offering to restore an older save. A plain
        delivery leaves the report alone, because the get that carries the
        document out counts as a delivery before the device has tried to
        read it.
        """
        revision = min(revision, self.revision)
        moved = False
        if confirmed and 0 < self.rejected_revision <= revision:
            self.rejected_revision = 0
            self.rejected_at = None
            self.rejected_reason = None
            moved = True
        if revision > self.delivered_revision:
            self.delivered_revision = revision
            self.delivered_at = _now_iso()
            moved = True
        return moved

    def mark_rejected(self, reason: str | None = None) -> bool:
        """Record that a device could not decode the current revision, and
        why when it said (``reason``, already cleaned by
        :func:`reject_reason`). Returns whether anything moved.

        Always the current revision: a report about an older one says nothing
        about what is stored now. A repeat keeps the first time, so a phone
        reporting on every check costs no disk write after the first. A repeat
        that gives a reason the report lacks, or a different one, updates the
        reason only; a repeat with no reason keeps the one already given.
        """
        if self.rejected_revision == self.revision:
            if reason is None or reason == self.rejected_reason:
                return False
            self.rejected_reason = reason
            return True
        self.rejected_revision = self.revision
        self.rejected_at = _now_iso()
        self.rejected_reason = reason
        return True

    def history_entry(self, revision: int) -> WatchConfigHistoryEntry | None:
        """The history entry filed at ``revision``, or ``None``.

        The newest one when two share a revision, which a move onto a watch
        that already had a record can cause (the other watch's document is
        filed with its own numbering).
        """
        for entry in reversed(self.history):
            if entry.revision == revision:
                return entry
        return None

    @classmethod
    def from_dict(
        cls, owner_watch_id: str, kind: str, raw: Any
    ) -> WatchConfigRecord | None:
        if not isinstance(raw, dict):
            return None
        revision = raw.get("revision")
        document = raw.get("document")
        if isinstance(revision, bool) or not isinstance(revision, int) or revision < 1:
            return None
        if not isinstance(document, dict):
            return None
        history_raw = raw.get("history")
        history = (
            [
                entry
                for item in history_raw
                if (entry := WatchConfigHistoryEntry.from_dict(item)) is not None
            ]
            if isinstance(history_raw, list)
            else []
        )
        try:
            size = document_size(document)
        except WatchConfigValidationError:
            return None
        # Absent from every file written before delivery was tracked, which
        # reads as "not known to be delivered". Junk reads the same way: the
        # next device get sets it right, and a record is never dropped for it.
        delivered_revision = raw.get("delivered_revision", 0)
        if (
            isinstance(delivered_revision, bool)
            or not isinstance(delivered_revision, int)
            or delivered_revision < 0
        ):
            delivered_revision = 0
        delivered_at = _text_or_none(raw.get("delivered_at"))
        # The same for the unreadable report, which files written before it
        # existed lack: 0 and no time. One past the record's revision cannot
        # be about anything stored, so it reads as none too.
        rejected_revision = raw.get("rejected_revision", 0)
        if (
            isinstance(rejected_revision, bool)
            or not isinstance(rejected_revision, int)
            or not 0 < rejected_revision <= revision
        ):
            rejected_revision = 0
        rejected_at = _text_or_none(raw.get("rejected_at"))
        rejected_reason = reject_reason(raw.get("rejected_reason"))
        multiple_pages = raw.get("multiple_pages")
        return cls(
            owner_watch_id=owner_watch_id,
            kind=kind,
            revision=revision,
            hash=str(raw.get("hash", "")),
            updated_at=str(raw.get("updated_at", "")),
            updated_by=str(raw.get("updated_by", "")),
            document=document,
            history=history[-WATCH_CONFIG_HISTORY_LIMIT:],
            size_bytes=size,
            delivered_revision=min(delivered_revision, revision),
            delivered_at=delivered_at if delivered_revision > 0 else None,
            rejected_revision=rejected_revision,
            rejected_at=rejected_at if rejected_revision > 0 else None,
            rejected_reason=rejected_reason if rejected_revision > 0 else None,
            multiple_pages=multiple_pages if isinstance(multiple_pages, bool) else None,
        )

    def remember(self, entry: WatchConfigHistoryEntry) -> None:
        """File a document into the history, oldest dropped past the limit."""
        self.history.append(entry)
        if len(self.history) > WATCH_CONFIG_HISTORY_LIMIT:
            del self.history[: len(self.history) - WATCH_CONFIG_HISTORY_LIMIT]

    def current_as_history(self) -> WatchConfigHistoryEntry:
        return WatchConfigHistoryEntry(
            revision=self.revision,
            hash=self.hash,
            updated_at=self.updated_at,
            updated_by=self.updated_by,
            document=self.document,
        )


@dataclass(frozen=True)
class WatchConfigChange:
    """What a listener receives: one owner's ``kind`` now stands at ``revision``.

    Revision 0 means the owner holds nothing of that kind any more (a forget,
    or the source side of a move). Only the number travels, on purpose: the
    live line it feeds is open to any signed-in user, and the document still
    reaches the phone only through the signed get.
    """

    owner_watch_id: str
    kind: str
    revision: int


ChangeListener = Callable[[WatchConfigChange], None]


@dataclass(frozen=True)
class WatchLibraryChange:
    """What a library listener receives: one library item (a page by its item
    id) now stands at ``revision``, 0 when the library holds it no more. Only
    the number travels, as for :class:`WatchConfigChange`."""

    kind: str
    item_id: str
    revision: int


LibraryListener = Callable[[WatchLibraryChange], None]


class _EditSession(NamedTuple):
    """The edits one writer makes of one page, as one entry in a device's
    history: who and what, the revision the last of them left the record at,
    and when that was."""

    editor: tuple[str, str]
    revision: int
    at: float


# How long after an edit the next one of the same page still belongs to it.
_EDIT_SESSION_SECONDS = 10 * 60
# The edits remembered by their id, so one sent again (its answer was lost)
# changes nothing. Newest kept.
_EDITS_REMEMBERED = 500
_EDIT_ID_MAX_CHARS = 100


@dataclass(frozen=True)
class WatchConfigDelivery:
    """What a delivery listener receives: what a device holds of one owner's
    ``kind`` moved, by a delivery or an unreadable report. No revision
    travels: the panel reads where every kind stands from its summary."""

    owner_watch_id: str
    kind: str


DeliveryListener = Callable[[WatchConfigDelivery], None]


class _LibrarySave(NamedTuple):
    """A save of a library kind, worked out before anything is written: the
    document the record will hold, whether that is the document as sent, its
    size, the library after the save, the page and status page ids the save
    gave new ids (``{kind: {old: new}}``), and whether any id in what is
    stored differs from what was sent (this save's forks, or ids an earlier
    first record of the owner renamed), which a device cannot know."""

    document: dict[str, Any]
    kept: bool
    size: int
    library: dict[str, Any]
    renamed: dict[str, dict[str, str]]
    rewritten: bool


# Whether an owner id has a pair in the secret store: the one question the
# panel's create path asks (see WatchConfigStore.panel_save). The same shape
# answers whether an owner is an iPhone (see WatchConfigStore._for_owner).
PairedCheck = Callable[[str], bool]
# Given the owners that pick a library item, whether whoever is saving may put
# it on a device of theirs (``panel_access.may_take_item``).
ItemJudge = Callable[[list[str]], bool]


def _tiles_by_id(page: Mapping[str, Any]) -> dict[str, Any]:
    """A page's tiles by their id, in upper case."""
    items = page.get("items")
    return {
        tile["id"].upper(): tile
        for tile in (items if isinstance(items, list) else [])
        if isinstance(tile, dict) and isinstance(tile.get("id"), str)
    }


def _takeable(
    lib: Mapping[str, Any], kind: str, ids: list[str], may_take: ItemJudge
) -> list[str]:
    """The ``ids`` of a page or status page kind whoever is saving may take.
    An id the library does not hold stays, for the code after to skip."""
    who = pickers(lib, kind)
    index = {k.upper(): k for k in who}
    return [
        i
        for i in ids
        if (stored := index.get(i.upper())) is None or may_take(who[stored])
    ]


# To a panel that was open since before iPads had pages of their own.
OLD_PANEL_IPAD = (
    "this page is for an iPad, and this panel is older than that: reload the panel to change it"
)


class WatchConfigStore:
    """Every owner's watch config records, one storage file per owner."""

    def __init__(
        self,
        hass: HomeAssistant,
        *,
        is_paired: PairedCheck | None = None,
        is_iphone: PairedCheck | None = None,
        may_await_move: PairedCheck | None = None,
        device_name: Callable[[str], str | None] | None = None,
        rename_pages: Callable[[str, dict[str, str]], list[str] | None] | None = None,
        clear_page: Callable[[str, str], None] | None = None,
        any_paired: Callable[[], bool] | None = None,
        is_ipad: PairedCheck | None = None,
    ) -> None:
        """``is_paired`` answers whether an owner id is a paired watch in the
        secret store (an iPhone entry does not count). Setup passes
        ``WidgetSecretStore.is_paired_watch``; without it no
        owner counts as paired, so the panel can never create a record (what
        a store made only to remove its files, or a test, wants).

        ``is_iphone`` answers whether an owner id is a paired iPhone. Setup
        passes ``WidgetSecretStore.is_paired_iphone``. Every write for such an
        owner keeps to the phone's kinds and settings (:meth:`_for_owner`),
        and the panel may create its first record of one of those kinds.
        Without it no owner is an iPhone, as before phone pages. ``is_ipad``
        answers whether such an owner said that it is an iPad, which may hold
        an iPad's pages too (:meth:`_kind_of`).

        ``may_await_move`` answers whether an iPhone may still move a watch's
        own setup here (the owner list's ``has_iphone``). Setup passes
        ``WidgetSecretStore.may_await_move``. A pick, a copy or a voice link
        never makes such a watch's first record of a kind (``awaiting_move``, see
        :meth:`_check_not_awaiting_move`). Without it no watch waits.

        ``device_name`` names an owner as its user calls it, for the menus
        the library makes ("Jesse's Apple Watch's menu"); without it, or
        when it has no name, the owner id stands in. ``rename_pages`` is told
        ``(owner, {old page id: new page id})`` when the library gives one
        of an owner's pages a new id (the first start's migration, or a
        device's first upload of a page under an id another page holds), so
        setup can point that owner's complication taps at the new id; they
        live in another store. It may answer the names of the designs it
        pointed there, which a Make a copy lists. ``clear_page`` is told
        ``(owner, page id)`` when an iPhone's editor took a page off a device,
        so setup can make that device's taps that opened it do nothing. The
        panel does that itself after its own changes.

        ``any_paired`` answers whether the secret store knows any device at
        all. While it knows none, no library is made (:meth:`_knows_a_device`).
        Without it, one always is."""
        self._hass = hass
        self._is_paired = is_paired
        self._is_iphone = is_iphone
        self._is_ipad = is_ipad
        self._any_paired = any_paired
        # What the owners the secret store does not know are, as far as this
        # start could tell (:meth:`_guess_kinds`).
        self._guessed_kinds: dict[str, str] = {}
        self._may_await_move = may_await_move
        self._device_name = device_name
        self._rename_pages = rename_pages
        self._clear_page = clear_page
        # The library (library.py) and its file. Loaded after the records;
        # unreadable refuses every write of a library kind until a restart.
        self._library: dict[str, Any] = empty_library()
        self._library_file: Store = _CheckedStore(
            hass, WATCH_LIBRARY_STORAGE_VERSION, WATCH_LIBRARY_STORAGE_KEY
        )
        # The file of the builds whose pages were for a watch and an iPhone at
        # once. Only ever read: it is the backup from before the split, and
        # what an older build put back reads.
        self._old_library_file: Store = _CheckedStore(
            hass, WATCH_LIBRARY_STORAGE_VERSION, WATCH_LIBRARY_V2_STORAGE_KEY
        )
        # The library's second copy (WATCH_LIBRARY_COPY_STORAGE_KEY).
        self._library_copy_file: Store = _CheckedStore(
            hass, WATCH_LIBRARY_STORAGE_VERSION, WATCH_LIBRARY_COPY_STORAGE_KEY
        )
        # How the library's pages were before each editing session.
        self._versions = PageVersions(hass)
        self._library_failed = False
        self._library_save_pending = False
        self._library_copy_pending = False
        # The hash of the older build's file this home's library was split
        # from, as the index keeps it: with the library's own file gone it
        # says that the older one is out of date, not still to be split.
        self._split_mark: str | None = None
        # The owner order of the index as read, which the migration follows.
        self._index_order: list[str] = []
        self._listeners: list[ChangeListener] = []
        # Deliveries and unreadable reports, apart from the change listeners
        # (see the module docstring).
        self._delivery_listeners: list[DeliveryListener] = []
        # Those of the library itself (`async_add_library_listener`).
        self._library_listeners: list[LibraryListener] = []
        # Edits of a page key by key (`library_edit_page`), all in memory
        # only. What each answered, by (item, writer, edit id); for each page
        # the revision its tiles are followed from, and each tile's last
        # change since, by its id in upper case; the running session of each
        # owner's pages record.
        self._edits: OrderedDict[tuple[str, str, str], dict[str, Any]] = OrderedDict()
        self._tile_changes: dict[str, tuple[int, dict[str, int]]] = {}
        self._edit_sessions: dict[str, _EditSession] = {}
        # owner_watch_id → kind → record
        self._records: dict[str, dict[str, WatchConfigRecord]] = {}
        # One Store per owner, kept for the life of this instance so a forget
        # followed by a new save reuses the object whose pending write the
        # removal cancelled, rather than racing a second one at the same file.
        self._files: dict[str, Store] = {}
        # Owners whose file could not be read; see WatchConfigUnavailableError.
        self._failed_owners: set[str] = set()
        # Set when the index could not be read. Every owner is then unknown,
        # so everything is refused until a restart.
        self._load_failed = False
        self._index: Store = _CheckedStore(
            hass, WATCH_CONFIG_STORAGE_VERSION, WATCH_CONFIG_STORAGE_KEY
        )
        # Debounced saves still waiting (see async_shutdown), and whether the
        # entry has unloaded, after which this instance saves nothing.
        self._index_save_pending = False
        self._pending_owners: set[str] = set()
        # Owners whose first record is being written now
        # (`async_save_first_record`): a get waits for it before it answers.
        self._first_saves: dict[str, asyncio.Event] = {}
        # Owners whose first record was answered "try again" (the disk
        # refused it, the write raised, or it took too long): every later
        # check writes their files again until one lands
        # (`async_ensure_saved`), as a retry finds the record in memory and
        # is no longer a first record.
        self._unconfirmed: set[str] = set()
        self._closed = False
        # Every new revision is above this (see _revision_floor). 0 until a
        # load finds an index: a fresh install has handed nothing out.
        self._revision_floor = 0

    # ── persistence ────────────────────────────────────────────────────

    def _next_revision(self, current: int) -> int:
        """The revision a save of a record now at ``current`` (0 for none)
        gets."""
        return max(current, self._revision_floor) + 1

    def _file(self, owner_watch_id: str) -> Store:
        store = self._files.get(owner_watch_id)
        if store is None:
            store = _CheckedStore(
                self._hass, WATCH_CONFIG_STORAGE_VERSION, _owner_key(owner_watch_id)
            )
            self._files[owner_watch_id] = store
        return store

    async def _async_read_index(self) -> list[str] | None:
        """The owner ids the index names, or ``None`` when it is unreadable."""
        index = await self._async_read_index_file()
        return None if index is None else index[0]

    async def _async_read_index_file(self) -> tuple[list[str], int | None, str | None] | None:
        """``(owners, saved floor, split mark)`` from the index, the floor None
        when there is no index (0 for one written before the floor existed),
        the mark None in a home that split no library (or that an older
        build, which drops the mark, started in since). ``None`` when it is
        unreadable."""
        try:
            data = await self._index.async_load()
        except Exception:
            _LOGGER.exception(
                "Could not read .storage/%s; watch config is unavailable until "
                "Home Assistant restarts with a readable file",
                WATCH_CONFIG_STORAGE_KEY,
            )
            return None
        if not data:
            return [], None, None
        owners = data.get("owners") if isinstance(data, dict) else None
        if not isinstance(owners, list):
            _LOGGER.error(
                "Could not read .storage/%s: expected an owner list; watch "
                "config is unavailable until Home Assistant restarts with a "
                "readable file",
                WATCH_CONFIG_STORAGE_KEY,
            )
            return None
        floor = data.get("revision_floor")
        if isinstance(floor, bool) or not isinstance(floor, int) or floor < 0:
            floor = 0
        owners = [owner for owner in owners if isinstance(owner, str) and owner]
        return owners, floor, _text_or_none(data.get("library_split_from"))

    async def async_load(self) -> None:
        """Read the index, then every owner file it names.

        A failure is contained the way ``ComplicationStore.async_load``
        contains one: setup carries on, and whatever could not be read is
        never saved over. An unreadable index refuses everything; an
        unreadable owner file refuses that owner alone.
        """
        index = await self._async_read_index_file()
        if index is None:
            self._load_failed = True
            return
        owners, saved_floor, self._split_mark = index
        self._index_order = list(owners)
        dropped = False
        for owner in owners:
            try:
                data = await self._file(owner).async_load()
            except Exception:
                self._failed_owners.add(owner)
                _LOGGER.exception(
                    "Could not read the watch config file for %s; refusing its "
                    "reads and saves until Home Assistant restarts with a "
                    "readable file",
                    owner,
                )
                continue
            raw_records = data.get("records") if isinstance(data, dict) else None
            if data and not isinstance(raw_records, dict):
                self._failed_owners.add(owner)
                _LOGGER.error(
                    "Watch config file for %s is not the shape this store "
                    "writes; refusing its reads and saves",
                    owner,
                )
                continue
            records: dict[str, WatchConfigRecord] = {}
            for kind, raw in (raw_records or {}).items():
                if not isinstance(kind, str):
                    continue
                # A kind this build does not know is still kept on disk, its
                # document, revision, hash and history unchanged: a downgrade
                # must not erase what a newer build stored. It is held in
                # memory only to be written back (with this build's delivery
                # fields added, which a newer build reads the same way).
                record = WatchConfigRecord.from_dict(owner, kind, raw)
                if record is not None:
                    records[kind] = record
            if records:
                self._records[owner] = records
            else:
                # Listed but empty or missing: nothing to keep an entry for.
                dropped = True
        if saved_floor is not None:
            highest = max(
                (r.revision for by_kind in self._records.values() for r in by_kind.values()),
                default=0,
            )
            self._revision_floor = _revision_floor(saved_floor, highest)
            # Written now, before any revision above it is handed out, so the
            # next start's floor clears every revision this run gives out.
            try:
                await self._index.async_save(self._serialize_index())
                dropped = False
            except Exception:  # noqa: BLE001 (the debounced save retries it)
                _LOGGER.exception("Could not write the watch config revision floor")
                dropped = True
        if dropped:
            self._schedule_index_save()
        # After the floor is written, so every record the library rewrites
        # gets a revision above it.
        await self._async_load_library()
        await self._versions.async_load(self._library["pages"])
        await self._async_mark_split()
        self._drop_old_tile_designs()
        _LOGGER.debug(
            "Loaded watch config for %d owner(s), %d unreadable",
            len(self._records),
            len(self._failed_owners),
        )

    # ── the library: load, migration, materialisation ──────────────────
    #
    # The home's pages, status pages and menus live once, in the library
    # (library.py); each owner's `pages`, `status_pages` and `menus` records
    # are built from it and the owner's picks (`materialise`). Every accepted
    # write of one of those records, by any writer, is turned back into
    # library and picks writes (`map_back`) before it is stored, and every
    # other record the change reaches is rebuilt and written through
    # `_write` (`_apply_library`). `_write` never maps back, so nothing
    # recurses. The records stay valid at every step: going back to code
    # without the library loses only the library, which the next start with
    # it builds again.

    async def _async_load_library(self) -> None:
        """Read the library, or make it the first time.

        * Its file is there: it is read and never made again. Each record
          whose hash is not the one the library last wrote or read for it (a
          save by older code after a rollback, or an owner that could not be
          read then) is mapped back as a save of that owner. When the older
          build's file is not the one this library was split from, such a
          build has run since. So each device is first put on the menus that
          build left it on (:func:`library.follow_older_menus`), and the
          pages, status pages and menus it made and put on no device are
          taken over too (:func:`library.adopt_unpicked`).
        * Only the older build's file is there: its pages are split, once,
          into a watch's and an iPhone's (:meth:`_split_library`). That file
          is left as it is, for the way back.
        * Its file is gone, but it was there (Home Assistant sets a file it
          cannot parse aside, after a power cut for example): the library is
          made again from an earlier one and the devices' records, and no
          device changes (:meth:`_async_lost_library`).
        * Neither: a start with no library yet. :func:`migrate` builds it
          from every readable record, and each record the migration changes
          (an id taken by another device's different page, an old link token)
          is written again as a new revision.

        An unreadable file refuses the library's kinds until a restart, and
        so does a library to make while the secret store knows no device at
        all (:meth:`_knows_a_device`): it came back empty, and what each owner
        is would only be a guess. Nothing is written then, and the next start
        tries again. An owner it does not know beside others it does is
        guessed (:meth:`_guess_kinds`)."""
        if self._load_failed:
            return
        try:
            raw = await self._library_file.async_load()
        except Exception:
            self._library_failed = True
            _LOGGER.exception(
                "Could not read .storage/%s; pages, status pages and menus "
                "cannot be saved until Home Assistant restarts with a readable file",
                WATCH_LIBRARY_STORAGE_KEY,
            )
            return
        older = None
        try:
            older = await self._old_library_file.async_load()
        except Exception:
            if raw is None:
                self._library_failed = True
                _LOGGER.exception(
                    "Could not read .storage/%s; pages, status pages and menus "
                    "cannot be saved until Home Assistant restarts with a readable file",
                    WATCH_LIBRARY_V2_STORAGE_KEY,
                )
                return
            _LOGGER.warning(
                "Could not read .storage/%s, the library from before pages were for "
                "one kind of device; it is only the way back, so nothing else changes",
                WATCH_LIBRARY_V2_STORAGE_KEY,
                exc_info=True,
            )
        lost = await self._async_lost_library(older) if raw is None else None
        if raw is None and lost is None and not self._knows_a_device(older):
            self._library_failed = True
            _LOGGER.error(
                "No device is paired, so nothing says which pages are a watch's and "
                "which an iPhone's, and they were not sorted by device. They are "
                "served as they are, and pages, status pages and menus cannot be "
                "saved until Home Assistant restarts with a paired device",
            )
            return
        if raw is not None:
            held = validate_library(raw)
            self._guess_kinds(held)
            self._library = split_pages(held, self._kind_of).library
            if older is not None and canonical_hash(older) != self._library.get("split_from"):
                self._follow_older_build(older)
            else:
                self._reconcile_library()
        elif lost is not None:
            self._library = lost
            self._guess_kinds(lost)
            self._recover_library(older)
        elif older is not None:
            self._split_library(older)
            self._reconcile_library()
        else:
            self._migrate_library()
        # A home with nothing to put in a library writes no file yet.
        changed = (
            raw != self._library
            if raw is not None
            else older is not None or self._library != empty_library()
        )
        if changed:
            try:
                await self._library_file.async_save(self._serialize_library())
            except Exception:
                _LOGGER.exception("Could not write the library; the debounced save retries it")
                self._schedule_library_save()
            else:
                if self._library_file.write_failed:
                    # Home Assistant logged it. A restart before a write lands
                    # makes the same library again, item ids included.
                    self._schedule_library_save()
            self._schedule_library_copy()

    async def _async_mark_split(self) -> None:
        """Note in the index which file the library was split from, once
        (:attr:`_split_mark`)."""
        split_from = self._library.get("split_from")
        if self._library_failed or split_from is None or split_from == self._split_mark:
            return
        self._split_mark = split_from
        try:
            await self._index.async_save(self._serialize_index())
        except Exception:
            _LOGGER.exception("Could not note the split library in the watch config index")
            self._schedule_index_save()

    async def _async_lost_library(self, older: Any) -> dict[str, Any] | None:
        """An earlier library of a home whose library file is gone, or None
        when it never had one: the second copy, some minutes old at most, or
        else the older build's file, split once more. That one is as old as
        the split, so it is only for a home whose index says it was split
        from that very file."""
        try:
            held = await self._library_copy_file.async_load()
        except Exception:
            held = None
            _LOGGER.warning(
                "Could not read .storage/%s, the second copy of the library",
                WATCH_LIBRARY_COPY_STORAGE_KEY,
                exc_info=True,
            )
        library = validate_library(held) if isinstance(held, dict) and held else None
        if library is None and older is not None and self._split_mark == canonical_hash(older):
            before = validate_library(older)
            self._guess_kinds(before)
            library = {
                **split_pages(before, self._kind_of).library,
                "split_from": self._split_mark,
            }
        if library is None:
            return None
        _LOGGER.error(
            "The library of pages, .storage/%s, is gone. It is made again from what each "
            "device has and from %s, and no device changes",
            WATCH_LIBRARY_STORAGE_KEY,
            "its second copy" if held else "the one from before pages were sorted by device",
        )
        return raise_item_revisions(library, _LOST_ITEM_REVISIONS)

    def _recover_library(self, older: Any) -> None:
        """Bring an earlier library (:meth:`_async_lost_library`) up to the
        devices' records, which are what every save since left. So a menu
        that held one thing for two devices then may be two by now
        (:func:`library.part_menus`), and a page is the home's own by its id,
        on a device paired since too: no record is the upload of another
        setup, which :meth:`_reconcile_library` would give new ids."""
        if older is not None and canonical_hash(older) != self._library.get("split_from"):
            self._follow_older_build(older)
        documents = {
            owner: by_kind["menus"].document
            for owner, by_kind in self._records.items()
            if "menus" in by_kind
        }
        names = {owner: self._owner_name(owner) for owner in documents}
        self._library = part_menus(self._library, documents, names)
        self._reconcile_library(
            {owner: dict.fromkeys(LIBRARY_KINDS) for owner in self._records}
        )

    def _knows_a_device(self, older: Any) -> bool:
        """Whether the secret store knows any device while a library is to be
        made. An empty one came back empty (it was lost), and the next start
        may have it back; one with other devices in it never gets the old ones
        back, so nothing waits for them. True too when there is nothing to
        sort: no owner ``older``, the older build's file, has picks for, or,
        with none, with a record of a library kind."""
        if self._any_paired is None or self._any_paired():
            return True
        present = set(self._records) | self._failed_owners
        if older is not None:
            return not present & set(validate_library(older)["picks"])
        return not any(
            owner in self._failed_owners
            or any(kind in self._records[owner] for kind in LIBRARY_KINDS)
            for owner in present
        )

    def _guess_kinds(self, library: Mapping[str, Any]) -> None:
        """Work out what each owner is that the secret store does not know
        (it was lost, or the device was unpaired), before the library sorts
        its pages: an iPhone taken for a watch loses its layout. ``library``
        is the one about to be used, of any version. In this order: the
        pages it has there, its id, a record only a watch can have, and its
        pages record (:func:`library.kind_shown`). Nothing said either way is
        a watch, whose pages then are the same on both."""
        self._guessed_kinds = {}
        for owner in sorted({*library["picks"], *self._records, *self._failed_owners}):
            if self._owner_is_iphone(owner) or self._owner_is_paired(owner):
                continue
            records = self._records.get(owner, {})
            pages = records["pages"].document if "pages" in records else None
            picked = picked_kind(library, owner)
            if picked is not None:
                kind = picked
            elif owner.startswith(_IPHONE_ID_PREFIX):
                kind = IPHONE_KIND
            elif any(k in WATCH_CONFIG_KINDS - WATCH_CONFIG_PHONE_KINDS for k in records):
                kind = WATCH_KIND
            else:
                kind = kind_shown(pages, owner, library if not library["page_info"] else None)
            self._guessed_kinds[owner] = kind or WATCH_KIND
            if picked is None and pages is not None and self._is_iphone is not None:
                _LOGGER.warning(
                    "%s has pages but is not paired; they are taken for %s's",
                    owner,
                    "an iPad" if kind == IPAD_KIND else "an iPhone" if kind == IPHONE_KIND else "a watch",
                )

    def _split_library(self, older: Any) -> None:
        """Make the library from the file of a build whose pages were for a
        watch and an iPhone at once (:func:`library.split_pages`): each page
        becomes a watch's, an iPhone's or both, with exactly what each device
        was sent and the same page id, so no record changes. That is checked:
        a page that did come out another way is logged, and its device gets
        it as a new revision with the old one in its history."""
        before = validate_library(older)
        self._guess_kinds(before)
        split = split_pages(before, self._kind_of)
        self._library = {**split.library, "split_from": canonical_hash(older)}
        for owner, page_id in split_differences(before, self._library, self._kind_of):
            _LOGGER.error(
                "Sorting pages by device changed %s on %s; its earlier version is in the history",
                f"page {page_id}" if page_id else "the list of pages",
                owner,
            )
        _LOGGER.info(
            "Sorted %d page(s) by device: %d became a page for the watch and one for the "
            "iPhone, %d are on no device, and %d had a layout for a kind of device that "
            "did not use them, which stays in .storage/%s",
            len(before["pages"]),
            len(split.halved),
            len(split.unpicked),
            len(split.dropped_layouts),
            WATCH_LIBRARY_V2_STORAGE_KEY,
        )

    def _follow_older_build(self, older: Any) -> None:
        """Take over what an older build, put back for a while, did.

        It read the library as it was before the split, so it put devices back
        on menus and pages they had shared then, and wrote again the records
        that no longer matched. What only that build wrote, with nobody
        saving anything after it, is no wish of anyone's: this library still
        has those records and gives them back
        (:meth:`_rewritten_by_older_build`). Everything else is followed: the
        menus it left each device on (:func:`library.follow_older_menus`), the
        records people changed there (:meth:`_reconcile_library`) and what it
        made and put on no device (:func:`library.adopt_unpicked`)."""
        there = validate_library(older)
        given_back, changed_too = self._rewritten_by_older_build(there)
        noted = self._library["hashes"]
        unchanged = {
            owner
            for owner, by_kind in self._records.items()
            if "menus" in by_kind
            and (
                (owner, "menus") in given_back
                or noted.get(owner, {}).get("menus") == by_kind["menus"].hash
            )
        }
        self._library = follow_older_menus(self._library, there, unchanged)
        self._reconcile_library(there["picks"], given_back)
        before = len(self._library["pages"])
        self._library = {
            **adopt_unpicked(self._library, there, self._kind_of),
            "split_from": canonical_hash(older),
        }
        _LOGGER.info(
            "An older version of the integration ran since the last start; %d page(s) it "
            "made for no device were added to the library",
            len(self._library["pages"]) - before,
        )
        for records, words in (
            (given_back, "They are as they were before it again"),
            (changed_too, "They were changed there after that and stay so; what they "
             "were before is in the history"),
        ):
            if records:
                _LOGGER.warning(
                    "The older version changed records by itself, to what devices shared "
                    "before: %s. %s",
                    ", ".join(f"{kind} of {self._owner_name(owner)}" for owner, kind in sorted(records)),
                    words,
                )

    def _rewritten_by_older_build(
        self, there: Mapping[str, Any]
    ) -> tuple[set[tuple[str, str]], set[tuple[str, str]]]:
        """The (owner, kind) records the older build wrote by itself since this
        library last saw them: those nobody saved after that, and those
        somebody did. Known from who wrote each revision since, so a record
        whose history no longer goes back that far is in neither. ``there`` is
        the older build's library. An owner it gave pages new ids is in the
        second: its other records and its complications name those by now."""
        alone: set[tuple[str, str]] = set()
        mixed: set[tuple[str, str]] = set()
        for owner, by_kind in self._records.items():
            renamed = held_renames(there, owner) != held_renames(self._library, owner)
            for kind in LIBRARY_KINDS:
                record = by_kind.get(kind)
                noted = self._library["revisions"].get(owner, {}).get(kind)
                if record is None or noted is None or record.revision <= noted:
                    continue
                if all(entry.revision != noted for entry in record.history):
                    continue
                since = [entry.updated_by for entry in record.history if entry.revision > noted]
                writers = {record.updated_by, *since}
                if writers == {_MIGRATION_WRITER} and not renamed:
                    alone.add((owner, kind))
                elif _MIGRATION_WRITER in writers:
                    mixed.add((owner, kind))
        return alone, mixed

    def _drop_old_tile_designs(self) -> None:
        """Take the old tile layers (``design``) off every stored tile but a
        designer tile, whose design it is, once.

        Run on load, after the library. The library's pages and the system
        pages its picks hold lose the key first, and every record the change
        reaches is built again as its next revision (:meth:`_apply_library`),
        so each device pulls its tiles without layers. Then any ``pages``
        record that still has one (an owner the library builds nothing for,
        or a library that could not be read) is written again without it.
        Nothing is written when no tile but a designer tile has the key,
        which after the first start with this build is every start: a device
        save is the only
        writer that can still store one (it skips the tile level), and the
        next start drops that too. The history is left as it was; a restore
        drops the key on its way in (:func:`validate_document`)."""
        if self._load_failed:
            return
        written = 0
        if not self._library_failed:
            library = copy.deepcopy(self._library)
            pages = list(library["pages"].values())
            for held in library["picks"].values():
                pages.extend(
                    pick["page"]
                    for pick in held.get("pages", [])
                    if isinstance(pick, dict) and isinstance(pick.get("page"), dict)
                )
            if _drop_designs_from_pages(pages):
                library = stamp_item_revisions(self._library, library)
                done, _failed = self._apply_library(library, _MIGRATION_WRITER)
                written += len(done)
        for owner in sorted(self._records):
            if owner in self._failed_owners:
                continue
            record = self._records[owner].get("pages")
            if record is None:
                continue
            document = copy.deepcopy(record.document)
            if drop_tile_designs(document):
                # Its hash is not noted: the library builds nothing for it,
                # so the next start folds it in as it would have anyway.
                self._write_quietly(owner, "pages", document, _MIGRATION_WRITER)
                written += 1
        if written:
            _LOGGER.info("Dropped old tile layers; %d record(s) written again", written)

    def _migrate_library(self) -> None:
        """Build the library from the records (the first start with it).

        Owners are taken in the index's order, which is the owner ids
        sorted. So where two copies of one page differ, whether linked (a
        fan-out that failed on a cap left them apart) or not, the owner
        whose id sorts first keeps its content under the id; which copy was
        edited last is not known here. The ids the migration renamed are
        kept in the library for each owner's later first records."""
        records = {
            owner: {
                kind: record.document
                for kind, record in by_kind.items()
                if kind in (*LIBRARY_KINDS, "rooms", "behavior")
            }
            for owner, by_kind in self._records.items()
            if owner not in self._failed_owners
        }
        names = {owner: self._owner_name(owner) for owner in records}
        self._guess_kinds(self._library)
        kinds = {owner: self._kind_of(owner) for owner in records}
        result = migrate(records, self._index_order, names, kinds)
        self._library = result.library
        for owner, renamed in sorted(result.renamed.items()):
            self._library = hold_renames(self._library, owner, renamed)
        for owner, by_kind in sorted(result.rewritten.items()):
            for kind, document in by_kind.items():
                self._write_quietly(owner, kind, document, _MIGRATION_WRITER)
        self._sync_records(_MIGRATION_WRITER)
        for owner, renamed in sorted(result.renamed.items()):
            self._tell_page_renames(owner, renamed.get("pages", {}))
        _LOGGER.info(
            "Built the library from %d device(s): %d page(s), %d status page(s), "
            "%d menu(s); %d device(s) had records written again",
            len(result.library["picks"]),
            len(result.library["pages"]),
            len(result.library["status_pages"]),
            len(result.library["menus"]),
            len(result.changed),
        )

    def _reconcile_library(
        self,
        older_picks: Mapping[str, Any] | None = None,
        given_back: Container[tuple[str, str]] = frozenset(),
    ) -> None:
        """Fold into the library what changed in the records behind its back.

        An owner the library still names but no record holds (forgotten by
        older code) is forgotten. Each readable record of a library kind
        whose hash is not the one the library noted for it is mapped back as
        that owner's save, in index order, a first one for a kind the owner
        picks nothing of (:func:`library.map_back` with ``fork_conflicts``),
        with the ids the library renamed for the owner so far (this run's
        and earlier ones) rewritten in it first, exactly as a first upload
        is (:meth:`_prepare_library_save`). A record at a revision below the
        one the library noted for it is not mapped back: its own save never
        reached the disk while the library's did (a hard crash inside the
        save window), so the library is the newer of the two. Then every
        record that differs from what the library now builds is written
        again, those stale ones included, but for one that could not be
        mapped back: it stays as it is, and the next start tries again.

        ``older_picks`` are the picks in the file of an older build that ran
        since. A device that build knew and this library does not was paired
        there, so its pages are the home's own, by id, and no upload of
        another setup. ``given_back`` are the (owner, kind) records only that
        build changed (:meth:`_rewritten_by_older_build`): they are not mapped
        back either, but built again.

        A known iPhone that picks a watch's pages (it was not paired when the
        pages were sorted, and nothing told that it is one) is given iPhone
        pages made from its own record, else no save of its pages would ever
        be taken."""
        lib = self._library
        for owner in sorted(lib["picks"]):
            if owner not in self._records and owner not in self._failed_owners:
                lib = library_forget(lib, owner).library
        taken_for_watch = {
            owner
            for owner in lib["picks"]
            if self._owner_is_iphone(owner)
            and picked_kind(lib, owner) == WATCH_KIND
            and "pages" in self._records.get(owner, {})
        }
        for owner in sorted(taken_for_watch):
            lib = to_own_kind(lib, owner, IPHONE_KIND, self._kind_of)
            _LOGGER.warning("%s is an iPhone but had a watch's pages; they are its own now", owner)
        order = list(dict.fromkeys([*self._index_order, *sorted(self._records)]))
        mapped = 0
        left: set[tuple[str, str]] = set()
        for owner in order:
            if owner in self._failed_owners:
                continue
            for kind in LIBRARY_KINDS:
                record = self._records.get(owner, {}).get(kind)
                if record is None or (owner, kind) in given_back:
                    continue
                own_again = kind == "pages" and owner in taken_for_watch
                if lib["hashes"].get(owner, {}).get(kind) == record.hash and not own_again:
                    continue
                noted = lib["revisions"].get(owner, {}).get(kind)
                if noted is not None and record.revision < noted:
                    _LOGGER.info(
                        "The %s of %s on disk is older than the library; building it again",
                        kind,
                        owner,
                    )
                    continue
                first = own_again or (
                    kind not in lib["picks"].get(owner, {})
                    and kind not in (older_picks or {}).get(owner, {})
                )
                document = record.document
                if first:
                    renames = held_renames(lib, owner)
                    document = rename_refs(
                        kind, document, renames["pages"], renames["status_pages"]
                    )
                try:
                    result = map_back(
                        lib,
                        owner,
                        kind,
                        document,
                        fork_conflicts=first,
                        owner_name=self._owner_name(owner),
                        device_kind=self._kind_of(owner),
                    )
                except LibraryError as err:
                    _LOGGER.warning("Could not fold %s of %s into the library: %s", kind, owner, err)
                    left.add((owner, kind))
                    continue
                lib = hold_renames(result.library, owner, result.renamed)
                mapped += 1
                self._follow_renames(owner, result.renamed, _MIGRATION_WRITER)
        self._library = lib
        self._sync_records(_MIGRATION_WRITER, left)
        if mapped:
            _LOGGER.info("Folded %d record(s) changed outside the library back into it", mapped)

    def _sync_records(
        self, updated_by: str, skip: Container[tuple[str, str]] = frozenset()
    ) -> None:
        """Write again every readable record of a library kind that differs
        from what the library builds for it, and note every record's hash,
        less the (owner, kind) records in ``skip``."""
        for owner in sorted(self._records):
            if owner in self._failed_owners:
                continue
            for kind in LIBRARY_KINDS:
                record = self._records[owner].get(kind)
                if record is None or (owner, kind) in skip:
                    continue
                document = materialise(self._library, owner, kind, record.document)
                if document is not None and document != record.document:
                    self._write_quietly(owner, kind, document, updated_by)
                self._note_hash(owner, kind, save=False)

    def _write_quietly(
        self, owner_watch_id: str, kind: str, document: dict[str, Any], updated_by: str
    ) -> bool:
        """:meth:`_write`, with a refusal (a cap) logged rather than raised.
        Whether the record was written."""
        try:
            self._write(owner_watch_id, kind, document, updated_by)
        except WatchConfigStoreError as err:
            _LOGGER.warning(
                "Could not write the %s of %s from the library: %s",
                kind,
                owner_watch_id,
                err.message,
            )
            return False
        return True

    def _serialize_library(self) -> dict[str, Any]:
        return self._library

    def _schedule_library_save(self) -> None:
        if self._load_failed or self._library_failed or self._closed:
            return
        self._library_save_pending = True
        self._library_file.async_delay_save(self._serialize_library, _SAVE_DEBOUNCE_SECONDS)
        self._schedule_library_copy()

    def _serialize_library_copy(self) -> dict[str, Any]:
        self._library_copy_pending = False
        return self._library

    def _schedule_library_copy(self) -> None:
        """Write the second copy in a while, with every change until then. One
        already waiting is not put off, so it comes during a long session too."""
        if self._library_copy_pending:
            return
        self._library_copy_pending = True
        self._library_copy_file.async_delay_save(
            self._serialize_library_copy, _LIBRARY_COPY_SECONDS
        )

    def _set_library(
        self, library: dict[str, Any], writer: str = WATCH_CONFIG_PANEL_WRITER
    ) -> None:
        if library == self._library:
            return
        before, self._library = self._library, library
        self._schedule_library_save()
        for kind in sorted(LIBRARY_KINDS):
            for item_id in {**before[kind], **library[kind]}:
                was = item_revision(before, kind, item_id) if item_id in before[kind] else 0
                now = item_revision(library, kind, item_id) if item_id in library[kind] else 0
                if was == now:
                    continue
                if kind == "pages":
                    old, new = before[kind].get(item_id), library[kind].get(item_id)
                    self._follow_tiles(item_id, was, now, old, new)
                    if new is None:
                        self._versions.forget(item_id)
                    elif old is not None and old != new:
                        self._versions.changed(item_id, old, writer)
                self._notify_library(WatchLibraryChange(kind, item_id, now))

    def _follow_tiles(
        self,
        item_id: str,
        was: int,
        now: int,
        before: Mapping[str, Any] | None,
        after: Mapping[str, Any] | None,
    ) -> None:
        """Note which tiles of a page its new revision changed, for an edit
        that removes one somebody changed since (:meth:`_changed_since`)."""
        if before is None or after is None or now < was:
            self._tile_changes.pop(item_id, None)
            return
        held = _tiles_by_id(before)
        _since, changes = self._tile_changes.setdefault(item_id, (was, {}))
        tiles = _tiles_by_id(after)
        for tile_id, tile in tiles.items():
            if held.get(tile_id) != tile:
                changes[tile_id] = now
        for tile_id in changes.keys() - tiles.keys():
            del changes[tile_id]

    def _changed_since(self, item_id: str, base_revision: int) -> set[str]:
        """The tiles of a page, by id in upper case, that changed after
        ``base_revision``. All of them when this run cannot know (the base is
        from before a restart), so a tile is never taken away unseen."""
        current = item_revision(self._library, "pages", item_id)
        if base_revision == current:
            return set()
        since, changes = self._tile_changes.get(item_id, (current, {}))
        if since <= base_revision < current:
            return {tile_id for tile_id, revision in changes.items() if revision > base_revision}
        return set(_tiles_by_id(self._library["pages"][item_id]))

    def _note_hash(self, owner_watch_id: str, kind: str, *, save: bool = True) -> None:
        """Remember the hash and revision of the owner's record of a library
        kind, as it now stands in step with the library (see
        :meth:`_reconcile_library`)."""
        record = self._records.get(owner_watch_id, {}).get(kind)
        if record is None or kind not in LIBRARY_KINDS:
            return
        held = self._library["hashes"].setdefault(owner_watch_id, {})
        revisions = self._library["revisions"].setdefault(owner_watch_id, {})
        if held.get(kind) == record.hash and revisions.get(kind) == record.revision:
            return
        held[kind] = record.hash
        revisions[kind] = record.revision
        if save:
            self._schedule_library_save()

    def _check_library(self) -> None:
        if self._library_failed:
            raise WatchConfigUnavailableError(
                "the stored library could not be read; restart Home Assistant"
            )

    def _owner_name(self, owner_watch_id: str) -> str:
        """What the owner is called, for a menu named after it."""
        if self._device_name is not None:
            try:
                name = self._device_name(owner_watch_id)
            except Exception:
                # A name is never worth a refusal.
                _LOGGER.debug("Could not name %s", owner_watch_id, exc_info=True)
                name = None
            if isinstance(name, str) and name.strip():
                return name.strip()
        return owner_watch_id

    def _tell_page_renames(self, owner_watch_id: str, pages: dict[str, str]) -> list[str]:
        """Point the owner's complications at renamed pages, and answer the
        names of the designs that moved (none when setup does not say)."""
        if not pages or self._rename_pages is None:
            return []
        try:
            names = self._rename_pages(owner_watch_id, dict(pages))
        except Exception:
            _LOGGER.exception("Could not point the complications of %s at renamed pages", owner_watch_id)
            return []
        return [name for name in names or [] if isinstance(name, str)]

    def _follow_renames(
        self, owner_watch_id: str, renamed: dict[str, dict[str, str]], updated_by: str
    ) -> list[str]:
        """After a save gave some of an owner's pages or status pages new ids:
        point its rooms (the ``rooms`` record, or a watch's ``behavior``) and
        its complications at the new ids. The library remembers them for the
        owner's later first records (``renames``, :func:`library.hold_renames`),
        which its caller has already done. Answers, in plain words, what now
        opens the new ids (:func:`library.room_words`, then "complication
        <name>" for each design)."""
        pages = renamed.get("pages", {})
        status = renamed.get("status_pages", {})
        if not pages and not status:
            return []
        words: list[str] = []
        for kind in ("rooms", "behavior"):
            document = self._document(owner_watch_id, kind)
            if document is None:
                continue
            renamed_doc = rename_refs(kind, document, pages, status)
            if renamed_doc != document and self._write_quietly(
                owner_watch_id, kind, renamed_doc, updated_by
            ):
                words +=[w for w in room_words(document, renamed_doc) if w not in words]
        names = self._tell_page_renames(owner_watch_id, pages)
        return words + [f"complication {name}" for name in names]

    def _apply_library(
        self,
        library: dict[str, Any],
        updated_by: str,
        *,
        first: str | None = None,
        strict: bool = False,
        refuse_awaiting: bool = False,
        skip: frozenset[tuple[str, str]] = frozenset(),
        seeds: dict[tuple[str, str], dict[str, Any]] | None = None,
        base: dict[str, Any] | None = None,
        editor: tuple[str, str] | None = None,
    ) -> tuple[list[tuple[str, str]], list[str]]:
        """Make ``library`` the store's and write every record it changes.

        The records written are those of the owners and kinds the change
        reaches (:func:`library.changed_owners`), ``first``'s before the
        others', each owner's kinds in :data:`library.LIBRARY_KINDS` order
        (a status page before the page whose tile opens it, a page before
        the menu that opens it), each built with the owner's record as its
        template (or the ``seeds`` document for an owner with none yet). A
        record already equal to what the library builds is not written, so
        no device wakes for nothing. ``skip`` names records the caller
        writes itself.

        A record the change would create for a watch whose iPhone may still
        move that kind here is never made: refused ``awaiting_move`` before
        anything changes with ``refuse_awaiting``, else left out. With
        ``strict`` every record is checked first and a refusal (a cap)
        raises before anything changes; otherwise a record that cannot take
        the change is logged and left as it was, and its owner is returned
        among the failures. ``base`` is the library the change is measured
        from, when the store's already holds it (a move). ``editor`` is who
        edits which page key by key (:meth:`_replace`). Returns ``(records
        written, failed owners)``.
        """
        touched = changed_owners(self._library if base is None else base, library)
        order = ([first] if first in touched else []) + sorted(o for o in touched if o != first)
        writes: list[tuple[str, str, dict[str, Any]]] = []
        for owner in order:
            if owner in self._failed_owners:
                continue
            for kind in touched[owner]:
                if (owner, kind) in skip:
                    continue
                record = self._records.get(owner, {}).get(kind)
                template = record.document if record is not None else (seeds or {}).get((owner, kind))
                document = materialise(library, owner, kind, template)
                if document is None or (record is not None and record.document == document):
                    continue
                if record is None and self._awaits_move(owner, kind):
                    if refuse_awaiting:
                        self._check_not_awaiting_move(owner, kind)
                    _LOGGER.info(
                        "Left %s of %s alone: its iPhone may still move its own here",
                        kind,
                        owner,
                    )
                    continue
                writes.append((owner, kind, document))
        if strict:
            for owner, kind, document in writes:
                self._check_owner_kind(owner, kind)
                validate_document(kind, document)
        self._set_library(library, updated_by if editor is None else editor[0])
        written: list[tuple[str, str]] = []
        failed: list[str] = []
        for owner, kind, document in writes:
            try:
                self._write(owner, kind, document, updated_by, editor=editor)
            except WatchConfigStoreError as err:
                if owner not in failed:
                    failed.append(owner)
                _LOGGER.warning(
                    "Could not write the %s of %s from the library: %s",
                    kind,
                    owner,
                    err.message,
                )
                continue
            self._note_hash(owner, kind)
            written.append((owner, kind))
        return written, sorted(failed)

    def _revisions_of(self, written: list[tuple[str, str]]) -> dict[str, dict[str, int]]:
        """The new revision of each record written, by owner and kind."""
        out: dict[str, dict[str, int]] = {}
        for owner, kind in written:
            record = self._records.get(owner, {}).get(kind)
            if record is not None:
                out.setdefault(owner, {})[kind] = record.revision
        return out

    def _serialize_index(self) -> dict[str, Any]:
        data: dict[str, Any] = {"owners": sorted(set(self._records) | self._failed_owners)}
        if self._revision_floor:
            data["revision_floor"] = self._revision_floor
        if self._split_mark is not None:
            data["library_split_from"] = self._split_mark
        return data

    def _serialize_owner(self, owner_watch_id: str) -> dict[str, Any]:
        return {
            "owner_watch_id": owner_watch_id,
            "records": {
                kind: record.as_storage_dict()
                for kind, record in self._records.get(owner_watch_id, {}).items()
            },
        }

    def _schedule_index_save(self) -> None:
        if self._load_failed or self._closed:
            return
        self._index_save_pending = True
        self._index.async_delay_save(self._serialize_index, _SAVE_DEBOUNCE_SECONDS)

    def _schedule_owner_save(self, owner_watch_id: str) -> None:
        if self._closed:
            return
        self._pending_owners.add(owner_watch_id)
        self._file(owner_watch_id).async_delay_save(
            lambda: self._serialize_owner(owner_watch_id), _SAVE_DEBOUNCE_SECONDS
        )

    def holds_no_record(self, owner_watch_id: Any, kind: Any) -> bool:
        """Whether this owner has no record of this kind in memory. False for
        an id or a kind that is not a string. The save itself still refuses
        anything malformed."""
        return (
            isinstance(owner_watch_id, str)
            and isinstance(kind, str)
            and self._records.get(owner_watch_id, {}).get(kind) is None
        )

    async def async_save_first_record(self, owner_watch_id: str) -> bool:
        """Write a device's first record of a kind now, not after the debounce.

        The caller answers only after this, because a phone that hears 200
        stamps the kind and deletes its key: a crash inside the debounce would
        lose the record for good. Writes the owner's file, and the index and
        the library when they wait too, since a new owner is found through the
        index and a page's content lives in the library. Each of these cancels
        its delayed save. Nothing after shutdown, which wrote the last state.

        False when Home Assistant could not write one of them
        (:meth:`async_ensure_saved`): the caller then answers ``unavailable``
        instead of 200, so the phone keeps its key and tries again.
        """
        if self._closed:
            return True
        done = asyncio.Event()
        earlier = self._first_saves.get(owner_watch_id)
        self._first_saves[owner_watch_id] = done
        try:
            if owner_watch_id in self._pending_owners:
                self._pending_owners.discard(owner_watch_id)
                await self._file(owner_watch_id).async_save(self._serialize_owner(owner_watch_id))
            if self._index_save_pending:
                self._index_save_pending = False
                await self._index.async_save(self._serialize_index())
            if self._library_save_pending:
                self._library_save_pending = False
                await self._library_file.async_save(self._serialize_library())
            landed = await self.async_ensure_saved(owner_watch_id, wait=False)
            if not landed:
                self._unconfirmed.add(owner_watch_id)
            return landed
        finally:
            done.set()
            if self._first_saves.get(owner_watch_id) is done:
                if earlier is not None and not earlier.is_set():
                    self._first_saves[owner_watch_id] = earlier
                else:
                    self._first_saves.pop(owner_watch_id, None)

    async def async_ensure_saved(self, owner_watch_id: str, *, wait: bool = True) -> bool:
        """Whether the owner's file, the index and the library are on disk as
        Home Assistant last wrote them.

        A file whose last write failed (:class:`_CheckedStore`) is written
        again now, so a disk that has room again ends the refusals by itself.
        False while any of the three still fails. The signed get answers
        ``unavailable`` then, as for an unreadable file: without that, a phone
        whose first save was refused would read the record held in memory on
        its retry, take it as saved, and delete its key, and a restart would
        bring back revision 0. True after shutdown and for a file that was
        never written. The owner's file is written again only while the owner
        has records, so a forgotten owner's file is not made again.

        With ``wait`` (the get's call), a first record of this owner still
        being written is waited for, up to ``_SAVE_BEFORE_REPLY_SECONDS``:
        until it lands, memory holds a revision a restart may not, and a get
        that answered it would let the phone count its move as done. Still
        writing after that is False, a retryable ``unavailable``.
        """
        if self._closed:
            return True
        writing = self._first_saves.get(owner_watch_id) if wait else None
        if writing is not None:
            try:
                async with asyncio.timeout(_SAVE_BEFORE_REPLY_SECONDS):
                    await writing.wait()
            except TimeoutError:
                return False
        landed = True
        unconfirmed = owner_watch_id in self._unconfirmed
        files: list[tuple[Store, Callable[[], dict[str, Any]]]] = []
        if owner_watch_id in self._records:
            files.append(
                (self._file(owner_watch_id), lambda: self._serialize_owner(owner_watch_id))
            )
        if not self._load_failed:
            files.append((self._index, self._serialize_index))
            if not self._library_failed:
                files.append((self._library_file, self._serialize_library))
        for store, serialize in files:
            if not unconfirmed and not getattr(store, "write_failed", False):
                continue
            try:
                await store.async_save(serialize())
            except Exception:  # noqa: BLE001 (answered as not landed)
                _LOGGER.warning("Could not write %s's watch config", owner_watch_id, exc_info=True)
                landed = False
                continue
            if getattr(store, "write_failed", False):
                landed = False
        if unconfirmed and landed:
            self._unconfirmed.discard(owner_watch_id)
        if not landed:
            _LOGGER.warning(
                "Home Assistant could not write %s's watch config to its disk; "
                "the device is told to try again",
                owner_watch_id,
            )
        return landed

    def holds_unsaved(self, owner_watch_id: str) -> bool:
        """Whether a file this owner's records need (its own, the index or
        the library) failed its last write, or its first record was answered
        "try again" and has not landed since, so what memory holds may not
        survive a restart. No I/O: :meth:`async_ensure_saved` is what writes
        it again. False after shutdown."""
        if self._closed:
            return False
        if owner_watch_id in self._unconfirmed:
            return True
        stores: list[Store] = [self._index, self._library_file]
        if owner_watch_id in self._records:
            stores.append(self._file(owner_watch_id))
        return any(getattr(store, "write_failed", False) for store in stores)

    async def async_save_before_reply(self, owner_watch_id: str) -> bool:
        """:meth:`async_save_first_record` for a reply that goes out anyway.

        A write that raised is logged, and the delayed saves are set going
        again, so the next one retries what this one did not finish. False
        when Home Assistant said the disk refused it
        (:meth:`async_ensure_saved`), when the write raised, and when it did
        not finish in time:
        the record is not on disk yet, so the caller answers ``unavailable``
        and the phone asks again rather than count a link a crash would
        lose.
        """
        try:
            async with asyncio.timeout(_SAVE_BEFORE_REPLY_SECONDS):
                return await self.async_save_first_record(owner_watch_id)
        except asyncio.CancelledError:
            self._schedule_every_save(owner_watch_id)
            raise
        except TimeoutError:
            _LOGGER.warning("Writing %s's records took too long; the device is told to try again", owner_watch_id)
            self._unconfirmed.add(owner_watch_id)
            self._schedule_every_save(owner_watch_id)
            return False
        except Exception:  # noqa: BLE001 (answered as "try again")
            _LOGGER.warning(
                "Could not write %s's records before replying", owner_watch_id, exc_info=True
            )
            self._unconfirmed.add(owner_watch_id)
            self._schedule_every_save(owner_watch_id)
            return False

    def _schedule_every_save(self, owner_watch_id: str) -> None:
        """Set the owner's file, the index and the library saving again."""
        self._schedule_owner_save(owner_watch_id)
        self._schedule_index_save()
        self._schedule_library_save()

    async def async_shutdown(self) -> None:
        """Called on unload: write every save still waiting out its debounce
        now, which cancels the delayed ones, and save nothing after.

        Without it a reload's new instance reads revision N while this one
        writes N+1 a moment later, and the next save there reuses N+1 for
        different content, which a watch that applied the first N+1 never
        pulls. And an uninstall that follows removes files no one writes
        again."""
        self._closed = True
        owners = sorted(self._pending_owners)
        self._pending_owners.clear()
        for owner in owners:
            await self._file(owner).async_save(self._serialize_owner(owner))
        if self._index_save_pending:
            self._index_save_pending = False
            await self._index.async_save(self._serialize_index())
        if self._library_save_pending:
            self._library_save_pending = False
            await self._library_file.async_save(self._serialize_library())
        if self._library_copy_pending:
            await self._library_copy_file.async_save(self._serialize_library_copy())
        await self._versions.async_shutdown()

    def _remove_owner_file(self, owner_watch_id: str) -> None:
        """Delete one owner's file, from a synchronous caller.

        ``Store.async_remove`` cancels the pending debounced write before it
        unlinks, so a save scheduled just before the forget never lands.
        """
        self._pending_owners.discard(owner_watch_id)
        self._hass.async_create_task(
            self._file(owner_watch_id).async_remove(),
            name=f"wrist_assistant_watch_config_remove_{owner_watch_id}",
        )

    async def async_remove(self) -> None:
        """Delete every owner file and the index (the integration is removed).

        Reads the index itself, so it works on a fresh instance after the
        entry is unloaded, which is how ``async_remove_entry`` calls it.
        """
        owners = await self._async_read_index() or []
        for owner in set(owners) | set(self._records):
            await self._file(owner).async_remove()
        self._records.clear()
        await self._index.async_remove()
        await self._library_file.async_remove()
        await self._library_copy_file.async_remove()
        await self._old_library_file.async_remove()
        await self._versions.async_remove()
        self._library = empty_library()

    # ── change notification ────────────────────────────────────────────

    @callback
    def async_add_listener(self, listener: ChangeListener) -> Callable[[], None]:
        self._listeners.append(listener)

        def _remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return _remove

    @callback
    def async_add_delivery_listener(self, listener: DeliveryListener) -> Callable[[], None]:
        """Hear every delivery and unreadable report that moved what a device
        holds. Kept apart from ``async_add_listener`` on purpose: the watch's
        delta wake rides on those, and a delivery heard there would wake the
        watch that was just delivered to. Only the panel's Home listens here
        (``watch_config/subscribe_delivery``)."""
        self._delivery_listeners.append(listener)

        def _remove() -> None:
            if listener in self._delivery_listeners:
                self._delivery_listeners.remove(listener)

        return _remove

    @callback
    def async_add_library_listener(self, listener: LibraryListener) -> Callable[[], None]:
        """Hear every library item that is made, changes or goes, also one no
        device has, which the change listeners never hear of. The panel's
        Library listens here (``library/subscribe``). The library holds the
        change by then; the records it reaches are written next, in the same
        call."""
        self._library_listeners.append(listener)

        def _remove() -> None:
            if listener in self._library_listeners:
                self._library_listeners.remove(listener)

        return _remove

    def _notify_library(self, change: WatchLibraryChange) -> None:
        for listener in list(self._library_listeners):
            try:
                listener(change)
            except Exception:
                _LOGGER.exception("Watch library change listener failed")

    def _notify_delivery(self, owner_watch_id: str, kind: str) -> None:
        delivery = WatchConfigDelivery(owner_watch_id, kind)
        for listener in list(self._delivery_listeners):
            try:
                listener(delivery)
            except Exception:
                _LOGGER.exception("Watch config delivery listener failed")

    def _notify(self, owner_watch_id: str, kind: str, revision: int) -> None:
        """Tell every listener that ``kind`` of the owner is at ``revision``.

        Called after the change is in memory, so a listener that reads the
        store sees it. A listener that raises is logged and skipped: the save
        it was told about has already been accepted and must stay accepted.
        A kind this build does not know (kept on disk for a newer build) is
        never announced, since no get here could serve it.
        """
        if kind not in WATCH_CONFIG_KINDS:
            return
        change = WatchConfigChange(owner_watch_id, kind, revision)
        for listener in list(self._listeners):
            try:
                listener(change)
            except Exception:
                _LOGGER.exception("Watch config change listener failed")

    # ── reads ──────────────────────────────────────────────────────────

    def _check_available(self, owner_watch_id: str) -> None:
        if self._load_failed or owner_watch_id in self._failed_owners:
            raise WatchConfigUnavailableError(
                "the stored watch config could not be read; restart Home Assistant"
            )

    def owners(self) -> list[str]:
        return sorted(self._records)

    def get(self, owner_watch_id: str, kind: Any) -> WatchConfigRecord | None:
        """The owner's record of that kind, or ``None`` when there is none."""
        kind = validate_kind(kind)
        self._check_available(owner_watch_id)
        return self._records.get(owner_watch_id, {}).get(kind)

    def newest_record(self, owner_ids: Iterable[str], kind: Any) -> WatchConfigRecord | None:
        """The record of ``kind`` saved last among ``owner_ids``, or ``None``.

        A tie on the save time goes to the higher revision, then the higher id.
        An owner whose stored config could not be read is skipped. Reading
        changes nothing on the record.
        """
        newest: WatchConfigRecord | None = None
        newest_key: tuple = ()
        for owner_id in owner_ids:
            try:
                record = self.get(owner_id, kind)
            except WatchConfigStoreError:
                continue
            if record is None:
                continue
            key = (record.updated_at or "", record.revision, owner_id)
            if newest is None or key > newest_key:
                newest, newest_key = record, key
        return newest

    def revisions(self, owner_watch_id: str) -> dict[str, int]:
        """The owner's current revision of every kind it holds a record of.

        Empty when it holds none. Only the kinds this build serves: one kept
        on disk for a newer build could not be fetched by any get here. What
        the live line answers at subscribe time, so a save that landed while
        the phone's socket was down is caught then.
        """
        self._check_available(owner_watch_id)
        return {
            kind: record.revision
            for kind, record in sorted(self._records.get(owner_watch_id, {}).items())
            if kind in WATCH_CONFIG_KINDS
        }

    def short_hashes(self, owner_watch_id: str) -> dict[str, str]:
        """The owner's :func:`short_hash` of every kind :meth:`revisions`
        names, leaving out a record that has no hash."""
        self._check_available(owner_watch_id)
        found: dict[str, str] = {}
        for kind, record in sorted(self._records.get(owner_watch_id, {}).items()):
            if kind not in WATCH_CONFIG_KINDS:
                continue
            digest = short_hash(record.hash)
            if digest is not None:
                found[kind] = digest
        return found

    def documents(self, kind: Any) -> tuple[dict[str, dict[str, Any]], bool]:
        """Every owner's current document of ``kind``, and whether that is
        all of them.

        The second value is False when the index or any owner's file could
        not be read: what those hold is unknown, so a caller deciding that
        nothing uses something (the page photo sweep) must not act on it.
        The documents are the stored objects, not copies; read only.
        """
        kind = validate_kind(kind)
        found = {
            owner: by_kind[kind].document
            for owner, by_kind in self._records.items()
            if kind in by_kind
        }
        return found, not (self._load_failed or self._failed_owners)

    def history_documents(self, kind: Any) -> tuple[dict[str, list[dict[str, Any]]], bool]:
        """Every owner's history documents of ``kind``, oldest first, and
        whether that is all of them.

        The documents :meth:`restore` can bring back, so a caller keeping
        what a restore would need (the page photo sweep) counts them as well
        as :meth:`documents`. An owner whose record has no history is left
        out. The second value is as in :meth:`documents`. The documents are
        the stored objects, not copies; read only.
        """
        kind = validate_kind(kind)
        found = {
            owner: [entry.document for entry in by_kind[kind].history]
            for owner, by_kind in self._records.items()
            if kind in by_kind and by_kind[kind].history
        }
        return found, not (self._load_failed or self._failed_owners)

    def history(self, owner_watch_id: str, kind: Any) -> list[WatchConfigHistoryEntry]:
        """The owner's history of that kind, newest first.

        Empty when there is no record, or a record nothing has replaced yet.
        The current document is not in it: that is the record itself.
        """
        record = self.get(owner_watch_id, kind)
        return list(reversed(record.history)) if record is not None else []

    def history_entry(
        self, owner_watch_id: str, kind: Any, revision: Any
    ) -> WatchConfigHistoryEntry:
        """One history entry by revision, or :class:`WatchConfigNotFoundError`
        when the record has none at that revision (or there is no record)."""
        revision = _validate_revision(revision)
        record = self.get(owner_watch_id, kind)
        entry = record.history_entry(revision) if record is not None else None
        if entry is None:
            raise WatchConfigNotFoundError(
                f"revision {revision} of {kind} is not in the history"
            )
        return entry

    def diagnostics(self) -> dict[str, dict[str, dict[str, Any]]]:
        """Revision, size, times, delivery and the unreadable report per owner
        and kind. Never a document."""
        report: dict[str, dict[str, dict[str, Any]]] = {
            owner: {
                kind: {
                    "revision": record.revision,
                    "size_bytes": record.size_bytes,
                    "updated_at": record.updated_at,
                    "updated_by": record.updated_by,
                    "delivered_revision": record.delivered_revision,
                    "delivered_at": record.delivered_at,
                    "rejected_revision": record.rejected_revision,
                    "rejected_at": record.rejected_at,
                    "rejected_reason": record.rejected_reason,
                    "multiple_pages": record.multiple_pages,
                    "history_count": len(record.history),
                }
                for kind, record in sorted(by_kind.items())
            }
            for owner, by_kind in sorted(self._records.items())
        }
        for owner in sorted(self._failed_owners):
            report[owner] = {"unreadable": {}}
        return report

    # ── writes ─────────────────────────────────────────────────────────

    def put(
        self,
        owner_watch_id: str,
        kind: Any,
        document: Any,
        *,
        document_hash: Any,
        base_revision: Any,
        force: Any = False,
        seed: bool = False,
        updated_by: str,
        may_take: ItemJudge | None = None,
        writer_holds: bool = True,
    ) -> WatchConfigRecord:
        """Save one document, compare-and-swap on the revision.

        ``writer_holds`` is false when the device that signed is not the
        record's owner (an iPhone saving its watch's settings): the save is
        then not marked delivered, so the panel says it waits for the watch
        until the watch's own get collects it.

        Accepted when ``base_revision`` equals the stored revision (0 when
        there is no record), or when ``force`` is true.

        ``may_take`` answers for the device that signed (:func:`library.map_back`):
        a page it may not take gets a new id here and never changes the item.

        ``seed`` is a watch's own copy of a kind its Home Assistant holds no
        record of, sent once so the panel shows the watch's real settings
        and pages rather than the defaults and none. It only ever makes a
        first record: the kind
        must be one of ``WATCH_CONFIG_SEED_KINDS``, the owner a watch (never
        an iPhone), ``base_revision`` 0 and ``force`` off, else it is
        refused as malformed. A stored record is the usual 409 conflict, and
        with none it is refused ``awaiting_move`` while the watch's iPhone
        may still move its own setup here (:meth:`_check_not_awaiting_move`),
        so the seed never makes the first record that move skips. Every accepted save
        replacing a document files that document in the history first, so a
        forced save never loses the copy it overwrote. Everything about the
        request is checked before the revision is, so a malformed save is
        refused as malformed even when it is also stale.

        Only the page level of the shape guard applies here, never the tile
        level (see :func:`_check_pages`), so a device is never refused for a
        fault in its own older tiles.

        For an iPhone owner (phone pages) the kind must be one a phone owns,
        and a ``behavior`` document keeps only the phone's settings
        (:meth:`_for_owner`). When that drops a key, the stored hash is the
        server's (:func:`canonical_hash`) of what was kept rather than the
        client's of what it sent, so the record's hash describes its
        document.
        """
        if not isinstance(owner_watch_id, str) or not owner_watch_id:
            raise WatchConfigValidationError("owner_watch_id is required")
        kind = validate_kind(kind)
        document, trimmed = self._for_owner(owner_watch_id, kind, document)
        size = validate_document(kind, document)
        document_hash = validate_hash(document_hash)
        if trimmed:
            document_hash = canonical_hash(document)
        if not isinstance(force, bool):
            raise WatchConfigValidationError("force must be true or false")
        if not force:
            _validate_base_revision(base_revision)
        if seed:
            if kind not in WATCH_CONFIG_SEED_KINDS:
                raise WatchConfigValidationError(
                    f"a watch does not seed its {kind.replace('_', ' ')}"
                )
            if self._owner_is_iphone(owner_watch_id):
                raise WatchConfigValidationError("only a watch seeds its records")
            if force or base_revision != 0:
                raise WatchConfigValidationError(
                    "a seed makes a first record: base_revision 0, no force"
                )
        self._check_available(owner_watch_id)

        by_kind = self._records.get(owner_watch_id, {})
        existing = by_kind.get(kind)
        stored_revision = existing.revision if existing is not None else 0
        if not force and base_revision != stored_revision:
            raise WatchConfigConflictError(
                f"stored revision is {stored_revision}, save was based on "
                f"{base_revision}",
                stored_revision,
                existing.hash if existing is not None else None,
            )
        if seed:
            self._check_not_awaiting_move(owner_watch_id, kind)

        before = existing.document if existing is not None else None
        prep = None
        if kind in LIBRARY_KINDS:
            # Into the library first. What is stored is what the library
            # builds for this device; when that is not the document as sent
            # (a stale link key dropped, a page given a new id), the hash is
            # the server's, so it describes what is stored.
            prep = self._prepare_library_save(
                owner_watch_id, kind, document, existing, panel=False, may_take=may_take
            )
            if not prep.kept:
                document_hash = canonical_hash(prep.document)
            document, size = prep.document, prep.size
        if existing is None:
            record = WatchConfigRecord(
                owner_watch_id=owner_watch_id,
                kind=kind,
                revision=self._next_revision(0),
                hash=document_hash,
                updated_at=_now_iso(),
                updated_by=updated_by,
                document=document,
                size_bytes=size,
            )
            new_owner = owner_watch_id not in self._records
            self._records.setdefault(owner_watch_id, {})[kind] = record
            if new_owner:
                self._schedule_index_save()
        else:
            record = existing
            self._replace(record, document, document_hash, size, updated_by)
        # The device that wrote this revision holds it. Without this a phone's
        # own upload would read in the panel as "waiting for the iPhone" until
        # its next get. Not when the library gave one of its pages a new id,
        # now or at an earlier first upload: then the device holds something
        # else and must pull this. A dropped link key alone does not count;
        # the app never reads it.
        if writer_holds and (prep is None or not prep.rewritten):
            record.mark_delivered(record.revision)
        self._schedule_owner_save(owner_watch_id)
        # Announced even though the writer already knows: the phone's own
        # upload echoes back to it, and it ignores a revision it has stored.
        self._notify(owner_watch_id, kind, record.revision)
        if prep is not None:
            self._finish_library_save(owner_watch_id, kind, prep, updated_by)
        else:
            self._spread_links(record, before)
        return record

    def _replace(
        self,
        record: WatchConfigRecord,
        document: dict[str, Any],
        document_hash: str,
        size: int,
        updated_by: str,
        *,
        editor: tuple[str, str] | None = None,
    ) -> None:
        """Make ``document`` the record's next revision, filing the current one
        into the history first. Every save that replaces a document, device or
        panel, a restore included, goes through here.

        ``editor`` is ``(writer, page item)`` for an edit of a page key by key
        (:meth:`library_edit_page`), which is saved about a second after each
        change. Such edits, each less than ten minutes after the last with
        nothing else saved between them, are one entry: the history keeps the
        document from before the first."""
        now = time.monotonic()
        held = self._edit_sessions.pop(record.owner_watch_id, None) if record.kind == "pages" else None
        same = (
            held is not None
            and held.editor == editor
            and held.revision == record.revision
            and now - held.at < _EDIT_SESSION_SECONDS
        )
        if not same:
            record.remember(record.current_as_history())
        record.revision = self._next_revision(record.revision)
        if editor is not None and record.kind == "pages":
            self._edit_sessions[record.owner_watch_id] = _EditSession(editor, record.revision, now)
        record.hash = document_hash
        record.updated_at = _now_iso()
        record.updated_by = updated_by
        record.document = document
        record.size_bytes = size

    def panel_save(
        self,
        owner_watch_id: str,
        kind: Any,
        document: Any,
        *,
        base_revision: Any,
        link_failures: list[str] | None = None,
        may_take: ItemJudge | None = None,
        knows_ipad: bool = False,
    ) -> WatchConfigRecord:
        """Save a document edited in the panel, compare-and-swap on the revision.

        ``may_take`` answers for the signed-in user (:func:`library.map_back`):
        a page they may not take gets a new id here and never changes the item.
        ``knows_ipad`` is a panel that knows an iPad's page: an older one may
        save no pages of a device that has one.

        Stricter than a device save, on purpose:

        * Only the kinds in ``WATCH_CONFIG_PANEL_KINDS`` (every kind but the
          catalog).
        * The tile level of the page shape guard as well as the page level
          (:func:`validate_document` with ``check_items``). The panel builds
          what it sends, so it can always fix a fault there.
        * A new record only for a paired watch. ``base_revision`` 0 with no
          stored record creates the first revision when the secret store knows the
          owner (``is_paired``), and is refused with
          :class:`WatchConfigNoRecordError` otherwise, so the panel never
          invents a document for an id nothing signs as. A base above 0 with
          no record is ``no_record`` too, and a base of 0 over a stored record
          is a conflict: someone made the first copy since the panel looked.
        * No ``force``. A stale base is a conflict, and the panel reloads.
        * For an iPhone owner (phone pages), only a kind a phone owns, and a
          ``behavior`` document keeps only the phone's settings
          (:meth:`_for_owner`). The panel may create a phone's first record
          of such a kind, as it may a paired watch's.

        The server computes the hash (:func:`canonical_hash`) and writes
        ``updated_by`` as ``panel``. Delivery is left where it was (0 for a
        record the panel created), which is what makes the panel show the
        save as waiting until a device's next get collects it.

        A library kind then reaches every other device that picks what the
        save changed; linked voice settings are handed on to the other copies
        (:meth:`_spread_links`). The save stands even when a record cannot
        take it; each owner left out of step is appended to ``link_failures``
        when the caller passes a list, so the panel can say which device
        missed it.
        """
        if not isinstance(owner_watch_id, str) or not owner_watch_id:
            raise WatchConfigValidationError("owner_watch_id is required")
        kind = self._panel_kind(kind)
        document, _trimmed = self._for_owner(owner_watch_id, kind, document)
        size = validate_document(kind, document, check_items=True)
        base_revision = _validate_base_revision(base_revision)
        self._check_available(owner_watch_id)
        self._check_pages_known(owner_watch_id, kind, document, knows_ipad)

        existing = self._records.get(owner_watch_id, {}).get(kind)
        if existing is None:
            if base_revision != 0:
                raise self._no_record(kind)
            if not (
                self._owner_is_paired(owner_watch_id)
                or self._owner_is_iphone(owner_watch_id)
            ):
                raise WatchConfigNoRecordError(
                    f"there is no stored {kind} record and this watch is not "
                    "paired; pair it before starting its config here"
                )
            return self._panel_write(
                owner_watch_id, kind, document, size, None, link_failures, may_take=may_take
            )
        self._check_panel_base(existing, base_revision, "save")
        return self._panel_write(
            owner_watch_id, kind, document, size, existing, link_failures, may_take=may_take
        )

    def _check_pages_known(
        self, owner_watch_id: str, kind: str, document: Mapping[str, Any], knows_ipad: bool
    ) -> None:
        """Refuse an older panel the whole pages of a device with an iPad's page
        among them, whether it is in ``document`` or left out of it, and check
        the places of one it sends."""
        if kind != "pages":
            return
        sent = [page for page in document["pages"] if is_pad_page(page)]
        if not knows_ipad and (sent or picked_kind(self._library, owner_watch_id) == IPAD_KIND):
            raise WatchConfigValidationError(OLD_PANEL_IPAD)
        for page in sent:
            self._check_tiles_for(IPAD_KIND, _tiles_by_id(page).values())

    def _panel_write(
        self,
        owner_watch_id: str,
        kind: str,
        document: dict[str, Any],
        size: int,
        existing: WatchConfigRecord | None,
        link_failures: list[str] | None,
        *,
        restored: bool = False,
        may_take: ItemJudge | None = None,
    ) -> WatchConfigRecord:
        """A panel save or restore once every check passed: a library kind
        goes into the library first and is stored as the library builds it;
        the voice settings are handed on to their linked copies."""
        before = existing.document if existing is not None else None
        prep = None
        if kind in LIBRARY_KINDS:
            prep = self._prepare_library_save(
                owner_watch_id,
                kind,
                document,
                existing,
                panel=True,
                restored=restored,
                may_take=may_take,
            )
            document, size = prep.document, prep.size
        if existing is None:
            record = self._panel_create(owner_watch_id, kind, document, size)
        else:
            record = self._panel_commit(existing, document, size)
        if prep is not None:
            failed = self._finish_library_save(owner_watch_id, kind, prep, WATCH_CONFIG_PANEL_WRITER)
        else:
            failed = self._spread_links(record, before)
        _note_failures(link_failures, failed)
        return record

    # ── map-back: a saved record into the library ──────────────────────

    def _prepare_library_save(
        self,
        owner_watch_id: str,
        kind: str,
        document: dict[str, Any],
        existing: WatchConfigRecord | None,
        *,
        panel: bool,
        restored: bool = False,
        may_take: ItemJudge | None = None,
    ) -> _LibrarySave:
        """Map one owner's saved document back into the library
        (:func:`library.map_back`), changing nothing yet.

        * ``may_take`` is who is saving: a page under a held id the owner
          does not pick and they may not take gets a new id, and the ids
          this owner was already given new ones for are renamed first, like
          a restore's, so saving the same old id again edits the owner's
          own copy rather than making another. It also limits the pages a
          menus save brings to other devices.

        * A first record of the kind (``existing`` None: the iPhone's
          one-time upload of a watch's setup, or a panel start) forks: a
          page under an id the library holds with other content is another
          page and gets a new id. Ids an earlier first upload of this owner
          renamed are renamed in this one first.
        * A restore (``restored``) renames those same ids first too, but for
          an old id the owner picks now (it chose that item itself later):
          a revision from before the library gave the owner's copy a new id
          still names the old one, which is now another device's item, and
          must update the owner's own copy, never that item.
        * A ``linkId`` or ``linkIds`` the document still carries (loaded
          from a record written before the library dropped them, or a
          restored revision) means nothing: a menus save or restore maps
          onto the menus the device uses now, like any save.
        * A menus save that adds a Go to page or Status page slot to a menu
          other devices use brings that page (with what it reaches) to them.

        The document stored is what the library builds for the owner with
        the saved one as template; it is checked whole here, and so is any
        other record of the same owner the save changes, so a save is never
        half made."""
        self._check_library()
        before_doc = existing.document if existing is not None else None
        sent: dict[str, Any] = document
        if existing is None or restored or may_take is not None:
            renames = held_renames(self._library, owner_watch_id)
            if existing is not None:
                for held_kind, ids in renames.items():
                    picked = picked_ids(self._library, owner_watch_id, held_kind)
                    renames[held_kind] = {
                        old: new for old, new in ids.items() if old.upper() not in picked
                    }
            if renames["pages"] or renames["status_pages"]:
                sent = rename_refs(kind, sent, renames["pages"], renames["status_pages"])
        try:
            result = map_back(
                self._library,
                owner_watch_id,
                kind,
                sent,
                fork_conflicts=existing is None,
                owner_name=self._owner_name(owner_watch_id),
                device_kind=self._kind_of(owner_watch_id),
                may_take=may_take,
            )
            lib = result.library
            if result.renamed:
                lib = hold_renames(lib, owner_watch_id, result.renamed)
            if kind == "menus":
                lib = self._with_slot_pages(lib, owner_watch_id, before_doc, sent, may_take)
        except LibraryError as err:
            raise WatchConfigValidationError(err.message) from err
        stored = materialise(lib, owner_watch_id, kind, sent)
        if stored is None:  # map_back always leaves picks of the kind
            stored = sent
        kept = stored == document
        final = document if kept else stored
        # The same guard the save itself met (the tile level for the panel):
        # what the library changes is ids, and stale link keys dropped,
        # never tiles.
        size = validate_document(kind, final, check_items=panel)
        touched = changed_owners(self._library, lib)
        for other in touched.get(owner_watch_id, []):
            if other == kind:
                continue
            record = self._records.get(owner_watch_id, {}).get(other)
            built = materialise(lib, owner_watch_id, other, record.document if record else None)
            if built is not None:
                validate_document(other, built)
        # Ids the device cannot know were rewritten (a fork of this save, or
        # of an earlier first record of the owner): the device holds
        # something else and must pull what is stored.
        rewritten = bool(result.renamed) or sent != document
        return _LibrarySave(final, kept, size, lib, result.renamed, rewritten)

    def _finish_library_save(
        self, owner_watch_id: str, kind: str, prep: _LibrarySave, updated_by: str
    ) -> list[str]:
        """After the saving record is written: the library takes the save,
        every other record it changes is written by the same writer, and
        renamed pages are followed. Returns the owners whose record could
        not take the change (the save stands; ``link_failures``)."""
        _written, failed = self._apply_library(
            prep.library,
            updated_by,
            first=owner_watch_id,
            skip=frozenset({(owner_watch_id, kind)}),
        )
        self._note_hash(owner_watch_id, kind)
        self._follow_renames(owner_watch_id, prep.renamed, updated_by)
        return failed

    def _copy_name(self, owner_watch_id: str) -> str:
        return f"{self._owner_name(owner_watch_id)}'s menu"

    def _with_slot_pages(
        self,
        lib: dict[str, Any],
        owner_watch_id: str,
        before_doc: dict[str, Any] | None,
        saved_doc: dict[str, Any],
        may_take: ItemJudge | None = None,
    ) -> dict[str, Any]:
        """The library with the pages a menus save newly opens put on the
        other devices that use the same menu: each page a Go to page slot
        opens that ``before_doc`` did not, with the pages and status pages
        it reaches (:func:`library.reach`), and each status page a new
        Status page slot opens, appended where a device lacks it. A slot the
        menu already had brings nothing, even where the page was taken off:
        that was the device's own choice. A watch whose iPhone may still
        move its own pages here is left alone. A page ``may_take`` says no
        to stays where it is: a slot naming its id brings it to nobody."""
        picked = lib["picks"].get(owner_watch_id, {}).get("menus", {})
        for unit, menu_id in picked.items():
            others = [
                other
                for other, held in sorted(lib["picks"].items())
                if other != owner_watch_id
                and other not in self._failed_owners
                and held.get("menus", {}).get(unit) == menu_id
            ]
            lib = self._bring_slot_pages(lib, unit, before_doc, saved_doc, others, may_take)
        return lib

    def _bring_slot_pages(
        self,
        lib: dict[str, Any],
        unit: str,
        before_doc: dict[str, Any] | None,
        saved_doc: dict[str, Any],
        owners: list[str],
        may_take: ItemJudge | None = None,
    ) -> dict[str, Any]:
        """``lib`` with the pages the ``unit`` sections of ``saved_doc`` newly
        open (beside ``before_doc``'s) put on each of ``owners`` that lacks
        them, with what they reach (:meth:`_with_slot_pages`), less any
        ``may_take`` says no to."""
        if not owners:
            return lib
        old_pages, old_status = menu_targets(before_doc, [unit])
        new_pages, new_status = menu_targets(saved_doc, [unit])
        had_pages = {i.upper() for i in old_pages}
        had_status = {i.upper() for i in old_status}
        status_index = {k.upper(): k for k in lib["status_pages"]}
        wanted = [i for i in new_pages if i.upper() not in had_pages]
        status = [
            status_index[i.upper()]
            for i in new_status
            if i.upper() not in had_status and i.upper() in status_index
        ]
        if not wanted and not status:
            return lib
        base = lib
        for other in owners:
            # A slot's page id is the other device's own kind of page. An
            # iPad's page goes to no iPhone, nor what only that one opens.
            device_kind = self._kind_of(other)
            pages = [i for i in wanted if self._may_hold(base, device_kind, i)]
            reach_pages, reach_status = library_reach(base, pages, device_kind)
            items = [
                find_page(base, device_kind, i)
                for i in reach_pages
                if self._may_hold(base, device_kind, i)
            ]
            status_ids = list(dict.fromkeys([*reach_status, *status]))
            if may_take is not None:
                items = _takeable(base, "pages", items, may_take)
                status_ids = _takeable(base, "status_pages", status_ids, may_take)
            lib = self._pick_all(lib, other, items, status_ids, quiet=True)
        return lib

    @staticmethod
    def _may_hold(lib: Mapping[str, Any], device_kind: str, page_id: str) -> bool:
        """Whether the page ``page_id`` means on a device of ``device_kind`` is
        there, and is one it may hold."""
        item_id = find_page(lib, device_kind, page_id)
        return item_id is not None and device_kind_of_item(lib, item_id) in kinds_held(device_kind)

    def _pick_all(
        self,
        lib: dict[str, Any],
        owner_watch_id: str,
        item_ids: list[str],
        status_ids: list[str],
        *,
        quiet: bool = False,
    ) -> dict[str, Any]:
        """``lib`` with each of ``status_ids`` and ``item_ids`` picked by the
        owner where it is not yet (appended, visible). ``quiet`` leaves out
        a kind that would make the first record of a watch awaiting its
        iPhone's move, rather than leaving that to a refusal."""
        for kind, ids in (("status_pages", status_ids), ("pages", item_ids)):
            if not ids:
                continue
            if quiet and self._awaits_move(owner_watch_id, kind):
                continue
            for item_id in ids:
                lib = pick_page(
                    lib, owner_watch_id, kind, item_id, True, device_kind=self._kind_of(owner_watch_id)
                ).library
        return lib

    def restore(
        self,
        owner_watch_id: str,
        kind: Any,
        revision: Any,
        *,
        base_revision: Any,
        link_failures: list[str] | None = None,
        may_take: ItemJudge | None = None,
        knows_ipad: bool = False,
    ) -> WatchConfigRecord:
        """Make a history entry's document the record's next revision.

        A panel save in every respect but where the document comes from: the
        same kinds, the same ``no_record`` and ``conflict`` refusals on
        ``base_revision``, the same shape guard with the tile level, the
        server's hash, ``updated_by`` ``panel``, the current document filed
        into the history, listeners told, and the other devices whose record
        could not take it appended to ``link_failures``. The entry stays in the
        history too, until five later saves push it out.

        Refused with :class:`WatchConfigNotFoundError` when the record holds
        no entry at ``revision``. The stale base is checked first, so a panel
        whose list is out of date is told to reload rather than that an entry
        it saw is gone. An entry a device wrote may fail the tile level (a
        device save never checks it); that is refused as ``invalid`` and the
        record is left alone.

        For an iPhone owner the kind must be one a phone owns, refused before
        anything else, and the restored ``behavior`` keeps only the phone's
        settings (:meth:`_for_owner`).
        """
        if not isinstance(owner_watch_id, str) or not owner_watch_id:
            raise WatchConfigValidationError("owner_watch_id is required")
        kind = self._panel_kind(kind)
        self._check_owner_kind(owner_watch_id, kind)
        revision = _validate_revision(revision)
        base_revision = _validate_base_revision(base_revision)
        self._check_available(owner_watch_id)

        existing = self._panel_target(owner_watch_id, kind, base_revision, "restore")
        entry = existing.history_entry(revision)
        if entry is None:
            raise WatchConfigNotFoundError(
                f"revision {revision} of {kind} is not in the history"
            )
        # A copy: the entry stays in the history, and the record's document
        # must not be the same object as the one filed there.
        document = copy.deepcopy(entry.document)
        document, _trimmed = self._for_owner(owner_watch_id, kind, document)
        size = validate_document(kind, document, check_items=True)
        self._check_pages_known(owner_watch_id, kind, document, knows_ipad)
        return self._panel_write(
            owner_watch_id,
            kind,
            document,
            size,
            existing,
            link_failures,
            restored=True,
            may_take=may_take,
        )

    @staticmethod
    def _panel_kind(kind: Any) -> str:
        kind = validate_kind(kind)
        if kind not in WATCH_CONFIG_PANEL_KINDS:
            raise WatchConfigValidationError(
                f"the panel cannot save {kind}; it may save "
                f"{', '.join(sorted(WATCH_CONFIG_PANEL_KINDS))}"
            )
        return kind

    def _owner_is_paired(self, owner_watch_id: str) -> bool:
        """Whether the secret store knows the owner as a watch. False when no
        check was handed in (see ``__init__``)."""
        return self._is_paired is not None and bool(self._is_paired(owner_watch_id))

    def _owner_is_iphone(self, owner_watch_id: str) -> bool:
        """Whether the secret store knows the owner as an iPhone. False when
        no check was handed in (see ``__init__``)."""
        return self._is_iphone is not None and bool(self._is_iphone(owner_watch_id))

    def _kind_of(self, owner_watch_id: str) -> str:
        """What the owner is to the library, as the secret store knows it:
        ``watch``, ``iphone`` or, for an iPhone that says it is an iPad,
        ``ipad``. It says which pages the owner may hold
        (:func:`library.kinds_held`) and never the kind of one page: a new page
        is ``library.page_family`` of it unless somebody asked for another. An
        owner the secret store does not know is what this start took it for
        (:meth:`_guess_kinds`), else a watch."""
        if self._owner_is_iphone(owner_watch_id):
            is_ipad = self._is_ipad is not None and self._is_ipad(owner_watch_id)
            return IPAD_KIND if is_ipad else IPHONE_KIND
        guess = self._guessed_kinds.get(owner_watch_id, WATCH_KIND)
        if guess != WATCH_KIND and self._owner_is_paired(owner_watch_id):
            return WATCH_KIND
        return guess

    def _check_owner_kind(self, owner_watch_id: str, kind: str) -> None:
        """Refuse a kind an iPhone may not own, for an iPhone owner."""
        if kind not in WATCH_CONFIG_PHONE_KINDS and self._owner_is_iphone(owner_watch_id):
            raise WatchConfigPhoneKindError(
                f"an iPhone cannot own {kind}; it may own "
                f"{', '.join(sorted(WATCH_CONFIG_PHONE_KINDS))}"
            )

    def _for_owner(
        self, owner_watch_id: str, kind: str, document: Any
    ) -> tuple[Any, bool]:
        """The document as the owner may hold it, and whether keys were
        dropped.

        A watch's (any owner but an iPhone) is returned as it is. An iPhone's
        must be of a kind a phone owns (:class:`WatchConfigPhoneKindError`
        otherwise), and its ``behavior`` keeps only the phone's settings
        (:func:`phone_behavior_document`). The dropping is silent for the
        save, logged at debug; the record and its hash then say what was
        kept, so the panel sees it on its next read. Anything but an object
        is returned for :func:`validate_document` to refuse.
        """
        self._check_owner_kind(owner_watch_id, kind)
        if kind != "behavior" or not isinstance(document, dict):
            return document, False
        if not self._owner_is_iphone(owner_watch_id):
            return document, False
        kept, dropped = phone_behavior_document(document)
        if not dropped:
            return document, False
        _LOGGER.debug(
            "Kept the iPhone settings of %s's behavior, dropped %s",
            owner_watch_id,
            ", ".join(dropped),
        )
        return kept, True

    @staticmethod
    def _no_record(kind: str) -> WatchConfigNoRecordError:
        return WatchConfigNoRecordError(
            f"there is no stored {kind} record to save over"
        )

    @staticmethod
    def _check_panel_base(
        existing: WatchConfigRecord, base_revision: int, action: str
    ) -> None:
        """The ``conflict`` check of a panel write. ``action`` names the write
        in the message, which always begins ``stored revision is <N>``."""
        if base_revision != existing.revision:
            raise WatchConfigConflictError(
                f"stored revision is {existing.revision}, {action} was based on "
                f"{base_revision}",
                existing.revision,
                existing.hash,
            )

    def _panel_target(
        self, owner_watch_id: str, kind: str, base_revision: int, action: str
    ) -> WatchConfigRecord:
        """The record a restore replaces, after the ``no_record`` and
        ``conflict`` checks. A restore never creates: ``base_revision`` 0 or
        no stored record is ``no_record``."""
        existing = self._records.get(owner_watch_id, {}).get(kind)
        if base_revision == 0 or existing is None:
            raise self._no_record(kind)
        self._check_panel_base(existing, base_revision, action)
        return existing

    def _panel_create(
        self, owner_watch_id: str, kind: str, document: dict[str, Any], size: int
    ) -> WatchConfigRecord:
        """The first revision of a kind the owner holds no record of, written by the
        panel: the server's hash, ``updated_by`` ``panel``, no history, and
        nothing delivered yet. Listeners are told, so the watch's parked poll
        wakes and pulls it."""
        record = WatchConfigRecord(
            owner_watch_id=owner_watch_id,
            kind=kind,
            revision=self._next_revision(0),
            hash=canonical_hash(document),
            updated_at=_now_iso(),
            updated_by=WATCH_CONFIG_PANEL_WRITER,
            document=document,
            size_bytes=size,
        )
        new_owner = owner_watch_id not in self._records
        self._records.setdefault(owner_watch_id, {})[kind] = record
        if new_owner:
            self._schedule_index_save()
        self._schedule_owner_save(owner_watch_id)
        self._notify(owner_watch_id, kind, record.revision)
        return record

    def _panel_commit(
        self, record: WatchConfigRecord, document: dict[str, Any], size: int
    ) -> WatchConfigRecord:
        self._replace(
            record,
            document,
            canonical_hash(document),
            size,
            WATCH_CONFIG_PANEL_WRITER,
        )
        self._schedule_owner_save(record.owner_watch_id)
        self._notify(record.owner_watch_id, record.kind, record.revision)
        return record

    # ── records Home Assistant writes itself ───────────────────────────
    #
    # The library rebuilds every record a change reaches (`_apply_library`),
    # and linked voice settings are kept in step copy by copy: every
    # accepted write of a voice record (a device put, a panel save or create,
    # a restore) is handed on to each other owner holding one of its links
    # (`_spread_links`). Everything runs in the one call that made the
    # write, on the event loop, so no other write lands between them.

    def _write(
        self,
        owner_watch_id: str,
        kind: str,
        document: dict[str, Any],
        updated_by: str,
        *,
        editor: tuple[str, str] | None = None,
    ) -> WatchConfigRecord:
        """Write a document Home Assistant made itself (a record the library
        rebuilt, a linked voice copy kept in step or its link dropped, a
        device's rooms copied) as the owner's next revision, or its first. The server's hash, ``updated_by``
        as given, delivery left where it was so the panel shows it waiting,
        listeners told so the device wakes. It never spreads links itself: its
        callers write every owner a change reaches, so a write never sets off
        another one."""
        self._check_owner_kind(owner_watch_id, kind)
        self._check_available(owner_watch_id)
        size = validate_document(kind, document)
        existing = self._records.get(owner_watch_id, {}).get(kind)
        if existing is None:
            record = WatchConfigRecord(
                owner_watch_id=owner_watch_id,
                kind=kind,
                revision=self._next_revision(0),
                hash=canonical_hash(document),
                updated_at=_now_iso(),
                updated_by=updated_by,
                document=document,
                size_bytes=size,
            )
            new_owner = owner_watch_id not in self._records
            self._records.setdefault(owner_watch_id, {})[kind] = record
            if new_owner:
                self._schedule_index_save()
        else:
            record = existing
            self._replace(
                record, document, canonical_hash(document), size, updated_by, editor=editor
            )
        self._schedule_owner_save(owner_watch_id)
        self._notify(owner_watch_id, kind, record.revision)
        return record

    def _spread_links(self, record: WatchConfigRecord, before: Any) -> list[str]:
        """Hand a write of a kind still linked copy by copy (the voice
        settings, :data:`_COPY_LINKED_KINDS`) on to the other owners.

        Each other owner whose document of the kind holds one of the saved
        document's links gets its linked units replaced by the saved ones
        (:func:`page_links.fan_out_units`). And a link the write took away
        (``before`` held it, the saved document does not) that is now left
        on exactly one other owner is dropped there. Each owner that changes
        gets one new revision, written by whoever made the save. An owner
        whose copy cannot take the change (over its size cap) is logged and
        left as it was; the save itself stands. Returns those owners, sorted,
        for the panel to name (empty when every copy took it).
        """
        ops = link_ops(record.kind) if record.kind in _COPY_LINKED_KINDS else None
        if ops is None:
            return []
        owner = record.owner_watch_id
        saved = ops.ids(record.document)
        lost = ops.ids(before) - saved
        if not saved and not lost:
            return []
        failed: list[str] = []
        others, held, last_copies = self._link_holders(record.kind, ops, owner, lost)
        for other, other_record in sorted(others.items()):
            document = (
                ops.fan_out(record.document, other_record.document)
                if held[other] & saved
                else None
            )
            for link in sorted(held[other] & last_copies):
                dropped = ops.drop(
                    document if document is not None else other_record.document, link
                )
                if dropped is not None:
                    document = dropped
            if document is None:
                continue
            try:
                self._write(other, record.kind, document, record.updated_by)
            except WatchConfigStoreError as err:
                failed.append(other)
                _LOGGER.warning(
                    "Could not keep the linked %s of %s in step with %s: %s",
                    record.kind,
                    other,
                    owner,
                    err.message,
                )
        return failed

    def _link_holders(
        self, kind: str, ops: LinkOps, owner: str | None, lost: set[str]
    ) -> tuple[dict[str, WatchConfigRecord], dict[str, set[str]], set[str]]:
        """Every owner but ``owner`` (and any unreadable one) holding a record
        of ``kind``, the links each holds, and which of the ``lost`` links are
        now left on exactly one of them: its last copy, no longer linked.
        ``owner`` None counts every owner."""
        others = {
            other: by_kind[kind]
            for other, by_kind in self._records.items()
            if other != owner and other not in self._failed_owners and kind in by_kind
        }
        held = {other: ops.ids(other_record.document) for other, other_record in others.items()}
        last_copies = {
            link
            for link in lost
            if sum(1 for links in held.values() if link in links) == 1
        }
        return others, held, last_copies

    def _drop_last_copies(
        self, owner: str | None, lost_by_kind: dict[str, set[str]], updated_by: str
    ) -> None:
        """After ``owner``'s records went (or, for ``owner`` None, after a
        link replaced some of a kind's links), drop each lost link that is now
        left on exactly one owner, as one new revision there (the same
        last-copy rule as :meth:`_spread_links`, with nothing to fan out). An
        owner whose copy cannot take the change is logged and left."""
        for kind, lost in lost_by_kind.items():
            ops = link_ops(kind)
            if not lost or ops is None:
                continue
            others, held, last_copies = self._link_holders(kind, ops, owner, lost)
            for other, other_record in sorted(others.items()):
                document = None
                for link in sorted(held[other] & last_copies):
                    dropped = ops.drop(
                        document if document is not None else other_record.document, link
                    )
                    if dropped is not None:
                        document = dropped
                if document is None:
                    continue
                try:
                    self._write(other, kind, document, updated_by)
                except WatchConfigStoreError as err:
                    _LOGGER.warning(
                        "Could not drop the last link of %s on %s after %s: %s",
                        kind,
                        other,
                        f"{owner} went" if owner is not None else "a link replaced it",
                        err.message,
                    )

    def _check_link_owner(self, owner_watch_id: Any) -> str:
        """A link's source or target: a paired watch or iPhone."""
        if not isinstance(owner_watch_id, str) or not (
            self._owner_is_paired(owner_watch_id) or self._owner_is_iphone(owner_watch_id)
        ):
            raise WatchConfigLinkError(
                "unknown_device", f"{owner_watch_id} is not a paired device"
            )
        self._check_available(owner_watch_id)
        return owner_watch_id

    def _awaits_move(self, owner_watch_id: str, kind: str) -> bool:
        """Whether ``owner_watch_id`` holds no record of ``kind`` while its
        iPhone may still move its own one here. The panel's rule
        (``noRecordStart`` is ``wait``): the move sends a kind only while Home
        Assistant holds none, so a record made first leaves the watch's own
        setup behind for good."""
        return (
            self._may_await_move is not None
            and self._document(owner_watch_id, kind) is None
            and bool(self._may_await_move(owner_watch_id))
        )

    def _check_not_awaiting_move(self, owner_watch_id: str, kind: str) -> None:
        """Refuse a write that would make a watch's first record of ``kind``
        while its iPhone may still move that kind here (:meth:`_awaits_move`)."""
        if self._awaits_move(owner_watch_id, kind):
            raise WatchConfigLinkError(
                "awaiting_move",
                "This watch is waiting for its iPhone to move its "
                f"{kind.replace('_', ' ')} here. Open HouseLit on that "
                "iPhone first.",
            )

    def _document(self, owner_watch_id: str, kind: str) -> dict[str, Any] | None:
        record = self._records.get(owner_watch_id, {}).get(kind)
        return record.document if record is not None else None

    def _check_targets(self, source_owner: str, targets: Any, what: str) -> list[str]:
        """A link's targets: a list of paired devices, none of them the
        source, each once."""
        if not isinstance(targets, list) or not all(isinstance(t, str) for t in targets):
            raise WatchConfigValidationError("targets must be a list of device ids")
        for target in targets:
            if target == source_owner:
                raise WatchConfigValidationError(what)
            self._check_link_owner(target)
        return list(dict.fromkeys(targets))

    def _commit_writes(
        self, writes: list[tuple[str, str, dict[str, Any]]], updated_by: str
    ) -> None:
        """Check every write, then make them all, so a link is never half
        written for a document over its cap."""
        for owner, kind, document in writes:
            self._check_owner_kind(owner, kind)
            validate_document(kind, document)
        for owner, kind, document in writes:
            self._write(owner, kind, document, updated_by)

    @staticmethod
    def _copy_hidden(lib: dict[str, Any], source_owner: str, target: str, ids: list[str]) -> None:
        """Give ``target``'s picks of the status pages ``ids`` (in ``lib``, a
        private copy, changed in place) the source's ``isHidden`` where the
        source's pick has one."""
        wanted = {i.upper() for i in ids}
        source = {
            pick["id"].upper(): pick
            for pick in lib["picks"].get(source_owner, {}).get("status_pages", [])
        }
        for pick in lib["picks"].get(target, {}).get("status_pages", []):
            key = pick["id"].upper()
            if key in wanted and "isHidden" in source.get(key, {}):
                pick["isHidden"] = copy.deepcopy(source[key]["isHidden"])

    def link_device(
        self,
        source_owner: Any,
        target_owner: Any,
        *,
        updated_by: str,
        may_take: ItemJudge | None = None,
    ) -> dict[str, Any]:
        """Give one device every page of another (the iPhone's signed
        ``phone_pages_link_watch``, "Use pages from <watch>").

        Every page the source has but its system pages, and every status
        page, appended to the target's own in the source's order with the
        source's ``isHidden``, where the target does not have it yet. From a
        watch to an iPhone (or the other way round) each page is copied once
        under the same page id, and neither follows the other after that;
        between two devices of one kind they share the page
        (:func:`library.give_pages`, where ``may_take`` answers for the
        device that asked). Then, for a target with no record of the kind,
        the source's menus (the target uses the same Anywhere and Entity
        quick menu, so an edit of either reaches both) and its rooms, copied
        once: the ids are the same, so both open the target's own pages. A
        source whose rooms live in its ``behavior`` (a watch's main house)
        gives the room keys from there. Neither is put on a watch whose
        iPhone may still move that kind here (:meth:`_awaits_move`).

        Refused, before anything is written: ``unknown_device`` (a source or
        target that is not a paired device), ``invalid``, and
        ``awaiting_move`` for a target watch with no record of a kind this
        writes while its iPhone may still move its own here.

        Returns ``{"targets": {target: {"pages": [ids added],
        "status_pages": [ids added], "adopted_status_pages": []}},
        "page_ids": [every page of the source], "copied": [kinds given
        once]}``, and ``"ipad_pages_stayed"``: how many pages of an iPad did
        not go along to a device that is none, when there are any.
        """
        self._check_library()
        source_owner = self._check_link_owner(source_owner)
        target_owner = self._check_link_owner(target_owner)
        if target_owner == source_owner:
            raise WatchConfigValidationError("a device cannot be given its own pages")
        page_ids = listed_page_ids(self._document(source_owner, "pages"))
        status_ids = ids_in(self._document(source_owner, "status_pages"), "statusPages")
        lib = self._library
        copied: list[str] = []
        seeds: dict[tuple[str, str], dict[str, Any]] = {}
        menus_doc = self._document(source_owner, "menus")
        had_status = picked_ids(lib, target_owner, "status_pages")
        try:
            if (
                menus_doc is not None
                and lib["picks"].get(source_owner, {}).get("menus")
                and self._document(target_owner, "menus") is None
                and not self._awaits_move(target_owner, "menus")
            ):
                # Before the pages: a page that cannot keep its id on the
                # target is followed in the menus it has.
                lib = copy_picks(lib, source_owner, target_owner, ["menus"]).library
                seeds[(target_owner, "menus")] = without_unit_links(menus_doc)
                copied.append("menus")
            lib = self._pick_all(lib, target_owner, [], status_ids)
            given = give_pages(
                lib,
                target_owner,
                lib["picks"].get(source_owner, {}).get("pages", []),
                device_kind=self._kind_of(target_owner),
                may_take=may_take,
                owner_name=self._owner_name(target_owner),
            )
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        lib = given.library
        new_status = [i for i in status_ids if i.upper() not in had_status]
        self._copy_hidden(lib, source_owner, target_owner, new_status)
        rooms = None
        if self._document(target_owner, "rooms") is None and not self._awaits_move(
            target_owner, "rooms"
        ):
            rooms = self._document(source_owner, "rooms")
            if rooms is None:
                rooms = rooms_from_behavior(self._document(source_owner, "behavior"))
            if rooms is not None:
                rooms = rename_refs("rooms", without_unit_links(rooms), given.renamed)
                self._check_owner_kind(target_owner, "rooms")
                validate_document("rooms", rooms)
        self._apply_library(
            lib, updated_by, first=source_owner, strict=True, refuse_awaiting=True, seeds=seeds
        )
        if rooms is not None:
            self._write(target_owner, "rooms", rooms, updated_by)
            copied.append("rooms")
        self._follow_renames(target_owner, {"pages": given.renamed}, updated_by)
        _LOGGER.info(
            "Put %d page(s) and %d status page(s) of %s on %s, gave %s",
            len(page_ids),
            len(status_ids),
            source_owner,
            target_owner,
            ", ".join(copied) or "nothing else",
        )
        return {
            "targets": {
                target_owner: {
                    "pages": given.added,
                    "status_pages": new_status,
                    "adopted_status_pages": [],
                }
            },
            "page_ids": page_ids,
            "copied": copied,
            **({"ipad_pages_stayed": given.stayed} if given.stayed else {}),
        }

    def library_give_page(
        self,
        source_owner: str,
        target_owner: str,
        page_id: str,
        *,
        updated_by: str,
        may_take: ItemJudge | None = None,
    ) -> None:
        """Put one page of a device on another as :meth:`link_device` puts
        all of them, with the status pages its tiles open: the signed
        ``starter_page_make`` for a watch, whose page is a copy of the
        iPhone's under the same id. Refused ``not_found`` when the source has
        no such page, ``wrong_kind`` for an iPad's page and no iPad, and as
        :meth:`library_pick` is."""
        self._check_library()
        target_owner = self._check_link_owner(target_owner)
        item_id = self.library_page_of(source_owner, page_id)
        if item_id is None:
            raise WatchConfigLinkError("not_found", f"{source_owner} has no page {page_id}")
        device_kind = self._kind_of(target_owner)
        try:
            given = give_pages(
                self._library,
                target_owner,
                [{"id": item_id}],
                device_kind=device_kind,
                may_take=may_take,
                owner_name=self._owner_name(target_owner),
            )
            if given.stayed:
                raise LibraryError("wrong_kind", f"page {page_id} is for an iPad")
            status = library_reach(given.library, given.added, device_kind)[1]
            if may_take is not None:
                status = _takeable(given.library, "status_pages", status, may_take)
            lib = self._pick_all(given.library, target_owner, [], status)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        self._apply_library(
            lib, updated_by, first=target_owner, strict=True, refuse_awaiting=True
        )
        self._follow_renames(target_owner, {"pages": given.renamed}, updated_by)

    def library_page_of(self, owner_watch_id: str, page_id: Any) -> str | None:
        """The item id of the library page a device has under ``page_id``
        (:func:`library.picked_item`)."""
        return picked_item(self._library, owner_watch_id, page_id)

    def given_page_id(self, owner_watch_id: str, page_id: str) -> str:
        """The id a device has a page under that it was given as ``page_id``:
        the same, but for one that could not keep it
        (:func:`library.give_pages`)."""
        renames = held_renames(self._library, owner_watch_id)["pages"]
        return next((new for old, new in renames.items() if old.upper() == page_id.upper()), page_id)

    def link_places(self) -> dict[str, dict[str, Any]]:
        """For each voice link id, its unit and the owners that hold it:
        ``{"voice": {linkId: {"unit": "phrases", "owners": [owner, ...]}}}``.
        Only the voice settings link; who has a page, status page or menu
        is ``library_summary``. An owner whose file could not be read is
        left out."""
        places: dict[str, dict[str, Any]] = {}
        for kind in _COPY_LINKED_KINDS:
            documents = {
                owner: by_kind[kind].document
                for owner, by_kind in self._records.items()
                if kind in by_kind and owner not in self._failed_owners
            }
            places[kind] = unit_link_places(documents, kind)
        return places

    def link_units(
        self,
        kind: Any,
        source_owner: Any,
        units: Any,
        targets: Any,
        *,
        replace: Any = False,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
    ) -> dict[str, Any]:
        """Put units of one watch's voice settings on other watches
        (``watch_pages/link`` with kind ``voice``, :data:`LINK_UNITS`).

        The voice settings (unit ``phrases``) link copy by copy: each target
        is given the source's phrase library and defaults under one link id,
        kept in step on every save of any copy (:meth:`_spread_links`); a
        target holding no voice yet is given the source's document less the
        watch's own speech settings (:func:`page_links.apply_unit_link`).
        Pages, status pages and menus never link: each lives once in the
        library and a device picks it (:meth:`library_pick`).

        Refused, before anything is written: ``invalid`` for any kind but
        ``voice`` (a library kind among them) or a unit it does not name,
        ``unknown_device``, ``not_for_iphone`` for a target that may not own
        the kind (``WATCH_CONFIG_PHONE_KINDS``), ``not_found`` for a source
        with no record of the kind, ``unit_taken`` for a target that holds
        its own unit (another link, or other contents, never a blank unit
        such as a new watch's voice settings) unless ``replace`` is true,
        and ``awaiting_move``. A voice link that ``replace`` took off a
        target and is then left on one owner only is dropped there.

        Returns ``{"targets": {target: {"pages": [], "status_pages": [],
        "adopted_status_pages": [], "units": [units written]}},
        "link_ids": {unit: linkId}}``.
        """
        if kind in LIBRARY_KINDS:
            raise WatchConfigValidationError(
                f"{kind.replace('_', ' ')} no longer link: a device picks them from the library "
                "(library/pick); only voice links"
            )
        if kind not in LINK_UNITS:
            raise WatchConfigValidationError(
                f"kind must be one of {', '.join(sorted(LINK_UNITS))}"
            )
        if (
            not isinstance(units, list)
            or not units
            or not all(isinstance(unit, str) and unit in LINK_UNITS[kind] for unit in units)
        ):
            raise WatchConfigValidationError(
                f"units must be a non-empty list of {', '.join(LINK_UNITS[kind])}"
            )
        if not isinstance(replace, bool):
            raise WatchConfigValidationError("replace must be true or false")
        units = list(dict.fromkeys(units))
        source_owner = self._check_link_owner(source_owner)
        target_list = self._check_targets(
            source_owner, targets, f"a device's {kind} cannot be linked to itself"
        )
        for target in target_list:
            self._check_owner_kind(target, kind)
        source_doc = self._document(source_owner, kind)
        if source_doc is None:
            raise WatchConfigLinkError("not_found", f"{source_owner} has no {kind}")
        reply_targets: dict[str, dict[str, list[str]]] = {
            target: {"pages": [], "status_pages": [], "adopted_status_pages": []}
            for target in target_list
        }
        source = source_doc
        plans: list[tuple[str, dict[str, Any] | None, dict[str, Any], list[str]]] = []
        replaced: set[str] = set()
        link_ids_out: dict[str, str] = {}
        try:
            for target in target_list:
                before = self._document(target, kind)
                document = before
                written: list[str] = []
                held = unit_links(before, kind)
                for unit in units:
                    source, new, link = apply_unit_link(source, document, kind, unit, replace)
                    link_ids_out[unit] = link
                    if held.get(unit) not in (None, link):
                        replaced.add(held[unit])
                    if new != document:
                        written.append(unit)
                    document = new
                plans.append((target, before, document, written))
        except PageLinkError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        writes: list[tuple[str, str, dict[str, Any]]] = []
        if source != source_doc:
            writes.append((source_owner, kind, source))
        for target, before, document, written in plans:
            reply_targets[target]["units"] = written
            if document != before:
                if before is None:
                    self._check_not_awaiting_move(target, kind)
                writes.append((target, kind, document))
        self._commit_writes(writes, updated_by)
        self._drop_last_copies(None, {kind: replaced}, updated_by)
        if writes:
            _LOGGER.info(
                "Linked %s (%s) of %s to %s",
                kind,
                ", ".join(units),
                source_owner,
                ", ".join(reply_targets),
            )
        return {"targets": reply_targets, "link_ids": link_ids_out}

    # ── the library's own ops (library/* in watch_config_ws.py) ────────

    def library_summary(self) -> dict[str, Any]:
        """Every library item with the owners that pick it and its revision,
        and each owner's picks: ``{"pages": {id: {"item": page, "owners":
        [...], "revision": n, "device_kind", "page_id"}}, "status_pages": {id:
        {"item", "owners", "revision"}}, "menus": {id: {"name",
        "kind", "sections", "owners", "revision"}}, "picks": {owner:
        picks}}``. A page's key, and the id in a pick, is its item id;
        ``page_id`` is the one its devices know it by. An item no one picks lists no owners. An owner whose file
        could not be read is left out. The objects are copies."""

        def readable(owners: list[str]) -> list[str]:
            return [owner for owner in owners if owner not in self._failed_owners]

        lib = self._library
        out: dict[str, Any] = {}
        for kind in ("pages", "status_pages"):
            out[kind] = {
                item_id: {
                    "item": copy.deepcopy(lib[kind][item_id]),
                    "owners": readable(owners),
                    "revision": item_revision(lib, kind, item_id),
                    **self._page_info(kind, item_id),
                }
                for item_id, owners in pickers(lib, kind).items()
            }
        out["menus"] = {
            menu_id: {
                "name": lib["menus"][menu_id]["name"],
                "kind": lib["menus"][menu_id]["kind"],
                "sections": copy.deepcopy(lib["menus"][menu_id]["sections"]),
                "owners": readable(owners),
                "revision": item_revision(lib, "menus", menu_id),
            }
            for menu_id, owners in pickers(lib, "menus").items()
        }
        out["picks"] = {
            owner: copy.deepcopy(held)
            for owner, held in sorted(lib["picks"].items())
            if owner not in self._failed_owners
        }
        return out

    def library_revisions(self) -> dict[str, dict[str, int]]:
        """The revision of every library item, by kind."""
        return {
            kind: {item_id: item_revision(self._library, kind, item_id) for item_id in self._library[kind]}
            for kind in sorted(LIBRARY_KINDS)
        }

    def _page_info(self, kind: str, item_id: str) -> dict[str, str]:
        """What the panel is told of a page beside its content: the kind of
        device it is for, and the id those devices know it by. Nothing for
        the other kinds."""
        if kind != "pages":
            return {}
        return {
            "device_kind": device_kind_of_item(self._library, item_id),
            "page_id": page_id_of_item(self._library, item_id),
        }

    def library_item_owners(self, kind: Any, item_id: Any) -> list[str] | None:
        """The owners that pick one library item, or None when the library
        holds no such item or kind. The id is resolved as the item ops
        resolve it (:func:`stored_item_id`), so a permission check and the op
        it guards always name the same item."""
        if kind not in LIBRARY_KINDS or not isinstance(item_id, str):
            return None
        try:
            stored = stored_item_id(self._library, kind, item_id)
        except LibraryError:
            return None
        return pickers(self._library, kind)[stored]

    def _library_item_id(self, kind: Any, item_id: Any) -> tuple[str, str]:
        """``(kind, stored id)`` of one library item, for the item ops.
        Refused ``invalid`` for another kind or no id, ``not_found`` for an
        item the library does not hold."""
        if kind not in LIBRARY_KINDS:
            raise WatchConfigValidationError(
                f"kind must be one of {', '.join(sorted(LIBRARY_KINDS))}"
            )
        if not isinstance(item_id, str) or not item_id:
            raise WatchConfigValidationError("item_id is required")
        try:
            return kind, stored_item_id(self._library, kind, item_id)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err

    def library_item(self, kind: Any, item_id: Any) -> dict[str, Any]:
        """One library item as a whole document of its kind
        (``library/item``), for the panel's editors to edit it in the
        library itself: ``{"document", "revision"}``, plus ``"name"`` for a
        menu, and ``"device_kind"`` and ``"page_id"`` for a page.

        The document has the shape a device's record of the kind has, so the
        editors read it as they read a record: pages ``{"schemaVersion": 1,
        "pages": [the page]}``, status pages ``{"schemaVersion": 1,
        "statusPages": [the page]}`` (no ``isHidden``: that is a device's
        pick), and a menu a menus document whose own unit's sections are the
        menu's and whose other unit's are blank objects
        (:func:`_menus_probe`). ``revision`` is the item's own
        (``item_revisions``), never a record's.

        Refused ``invalid`` for another kind and ``not_found`` for an item
        the library does not hold."""
        self._check_library()
        kind, stored = self._library_item_id(kind, item_id)
        revision = item_revision(self._library, kind, stored)
        if kind == "menus":
            menu = self._library["menus"][stored]
            return {
                "document": _menus_probe(copy.deepcopy(menu["sections"])),
                "revision": revision,
                "name": menu["name"],
            }
        page = copy.deepcopy(self._library[kind][stored])
        return {
            "document": {"schemaVersion": 1, _KIND_LIST_KEYS[kind]: [page]},
            "revision": revision,
            **self._page_info(kind, stored),
        }

    def library_save_item(
        self,
        kind: Any,
        item_id: Any,
        base_revision: Any,
        document: Any,
        *,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
        knows_kinds: bool = False,
        knows_styles: bool = False,
        knows_ipad: bool = False,
        may_take: ItemJudge | None = None,
    ) -> dict[str, Any]:
        """Save one library item edited in the library itself
        (``library/item/save``), compare and swap on the item's revision.

        ``may_take`` limits the pages a menu's new slots bring to its devices
        (:meth:`_bring_slot_pages`).

        ``base_revision`` is compared first: one other than the item's
        revision is a ``conflict`` whatever the document holds, so a stale
        editor always reads the item again before it hears anything else. (A
        record save checks the shape first, to match a device's save; no
        device saves a library item, so there is nothing here to match.)

        ``document`` is a whole document of the kind, as :meth:`library_item`
        gives it. It meets the guard a panel save of the kind meets
        (:func:`validate_document` with ``check_items``). Then the item is
        taken out of it: for pages and status pages the one page, whose id
        must be ``item_id`` (refused ``invalid`` for no page, another id
        beside it or a system page); for a menu its own unit's sections, the
        other unit's being ignored. ``base_revision`` other than the item's
        revision is a ``conflict``, its message beginning ``stored revision
        is <N>`` as a record save's does; the panel reads the item again.

        Content equal to the item's writes nothing and answers the current
        revision. Otherwise the item takes it, its revision goes up by 1 and
        every device that picks it gets its record built again by the path a
        record save's map-back takes (:meth:`_apply_library`): each record
        that changes gets a new revision, a history entry and a wake-up for
        its listeners, and every one is checked first, so a cap refuses the
        save before anything is written. A menu save that adds a Go to page
        or Status page slot brings that page, with what it reaches, to every
        device using the menu that lacks it, as a record save brings it to
        the other devices. An item no device picks writes no record.
        ``knows_kinds`` is a panel that knows a page is for one kind of
        device; an older one may not save a page (:func:`replace_item`).
        ``knows_styles`` is one that knows a page can hold looks for several
        tiles; an older one may not save a page that does. ``knows_ipad`` is
        one that knows an iPad's page, whose tiles have to be inside its 36
        columns; an older one may save none.

        Refused ``invalid``, ``not_found`` or ``conflict``. Returns
        ``{"revision": <the item's revision>}``."""
        self._check_library()
        kind, stored = self._library_item_id(kind, item_id)
        base_revision = _validate_base_revision(base_revision)
        current = item_revision(self._library, kind, stored)
        if base_revision != current:
            raise WatchConfigConflictError(
                f"stored revision is {current}, save was based on {base_revision}",
                current,
                None,
            )
        validate_document(kind, document, check_items=True)
        if kind == "menus":
            unit = self._library["menus"][stored]["kind"]
            before = self._library["menus"][stored]["sections"]
            content: dict[str, Any] = {key: document[key] for key in MENU_UNITS[unit]}
        else:
            pages = document[_KIND_LIST_KEYS[kind]]
            if len(pages) != 1:
                raise WatchConfigValidationError(
                    f"the document must hold exactly one page, {stored}"
                )
            content = pages[0]
        try:
            change = replace_item(
                self._library,
                kind,
                stored,
                content,
                knows_kinds=knows_kinds,
                knows_styles=knows_styles,
                knows_ipad=knows_ipad,
            )
        except LibraryError as err:
            raise WatchConfigValidationError(err.message) from err
        if kind == "pages" and device_kind_of_item(self._library, stored) == IPAD_KIND:
            self._check_tiles_for(IPAD_KIND, _tiles_by_id(content).values())
        if item_revision(change.library, kind, stored) == current:
            return {"revision": current}
        lib = change.library
        if kind == "menus":
            users = [
                owner
                for owner in pickers(lib, "menus")[stored]
                if owner not in self._failed_owners
            ]
            lib = self._bring_slot_pages(lib, unit, before, content, users, may_take)
        self._apply_library(lib, updated_by, strict=True)
        _LOGGER.info("Saved %s %s in the library", kind, stored)
        return {"revision": item_revision(self._library, kind, stored)}

    def library_edit_page(
        self,
        item_id: Any,
        body: Any,
        *,
        writer: str,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
        knows_ipad: bool = False,
    ) -> dict[str, Any]:
        """Put one editor's changes on a library page as it is now, key by key
        (:mod:`page_edit`): ``library/page/edit`` for the panel, the signed
        ``page_edit`` for an iPhone.

        ``body`` holds ``edit_id``, ``base_revision`` (the page's revision the
        editor started from) and the parts of the edit. ``writer`` is who
        edits, a device or a signed-in user. Reading the page, the merge and
        every write happen in this one call on the event loop, so nothing
        lands between them and there is no conflict to refuse: a stale base
        only means somebody else changed the page, whose changes stay but for
        the keys this edit sets too, which ``clashes`` names.

        * The same ``edit_id`` from the same writer again changes nothing and
          is answered as it was, with the page as it is now.
        * A tile it removes stays, and is named in ``kept``, when it changed
          after ``base_revision``, or when that cannot be known.
        * Every device that has the page gets its record built again, as for
          :meth:`library_save_item`. Nothing here says a device holds it, so
          an iPhone's edit of a watch's page still shows as not collected.
          The edits of one session are one entry in each device's history
          (:meth:`_replace`).
        * An edit that changes nothing writes nothing.

        Refused, with nothing written: ``not_found``, and ``invalid`` for an
        edit :func:`page_edit.read_edit` refuses, a tile the page's device
        cannot show, one it puts outside the 36 columns of an iPad's page, an
        iPad's page from a panel that does not ``knows_ipad``, or a page or a
        record that would be too large. Values
        nobody touched are not checked, so an old fault in another tile never
        keeps an edit out. Returns ``{"revision", "page", "clashes", "gone",
        "kept"}``, the page as the library holds it."""
        self._check_library()
        _kind, stored = self._library_item_id("pages", item_id)
        self._check_knows_ipad(stored, knows_ipad)
        if not isinstance(body, Mapping):
            raise WatchConfigValidationError("the edit must be an object")
        edit_id = body.get("edit_id")
        if not isinstance(edit_id, str) or not 0 < len(edit_id) <= _EDIT_ID_MAX_CHARS:
            raise WatchConfigValidationError(
                f"edit_id must be a text of at most {_EDIT_ID_MAX_CHARS} characters"
            )
        base_revision = _validate_base_revision(body.get("base_revision"))
        remembered = (stored, writer, edit_id.upper())
        if remembered not in self._edits:
            try:
                edit = read_edit(body)
            except EditError as err:
                raise WatchConfigValidationError(str(err)) from err
            result = apply_edit(
                self._library["pages"][stored], edit, self._changed_since(stored, base_revision)
            )
            self._check_edited(
                stored, result, styles=bool(edit.styles), dress=DRESS_KEY in edit.page.set
            )
            try:
                change = replace_item(
                    self._library,
                    "pages",
                    stored,
                    result.page,
                    knows_kinds=True,
                    knows_styles=True,
                    knows_ipad=True,
                )
            except LibraryError as err:
                raise WatchConfigValidationError(err.message) from err
            if change.library != self._library:
                self._apply_library(change.library, updated_by, strict=True, editor=(writer, stored))
            self._edits[remembered] = {
                "clashes": result.clashes,
                "gone": result.gone,
                "kept": result.kept,
            }
            if len(self._edits) > _EDITS_REMEMBERED:
                self._edits.popitem(last=False)
        return {
            "revision": item_revision(self._library, "pages", stored),
            "page": copy.deepcopy(self._library["pages"][stored]),
            **copy.deepcopy(self._edits[remembered]),
        }

    # ── earlier versions of a page (page_versions.py) ───────────────────

    def library_page_versions(self, item_id: Any) -> list[dict[str, Any]]:
        """How a page was before each editing session, the newest first:
        ``{"id", "until": <seconds>, "by": <a device's id, or "panel">}``.
        ``until`` is when it was changed and ``by`` who did that. One that is
        the page as it is now is left out. Refused ``not_found`` for a page the
        library does not hold."""
        self._check_library()
        _kind, stored = self._library_item_id("pages", item_id)
        return self._versions.list(stored, self._library["pages"][stored])

    def library_page_version(self, item_id: Any, version_id: Any) -> dict[str, Any]:
        """One earlier version of a page, ``styles`` and ``own`` included, but
        for tiles that open a page the home has no more. Refused ``not_found``."""
        self._check_library()
        _kind, stored = self._library_item_id("pages", item_id)
        page = self._versions.page(stored, version_id)
        if page is None:
            raise WatchConfigNotFoundError("that version of the page is not kept any more")
        return without_lost_links(self._library, stored, page)

    def _check_knows_ipad(self, item_id: str, knows_ipad: bool) -> None:
        """Refuse an iPad's page to a panel from before there were any. It has
        no way to show 36 columns, so what it sends is made for another page."""
        if not knows_ipad and device_kind_of_item(self._library, item_id) == IPAD_KIND:
            raise WatchConfigValidationError(OLD_PANEL_IPAD)

    def library_restore_page(
        self,
        item_id: Any,
        version_id: Any,
        *,
        writer: str,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
        knows_ipad: bool = False,
    ) -> dict[str, Any]:
        """Make a page what it was in one of its versions, for every device
        that has it. The page as it is now is filed first, so going back can
        be undone: ``undo`` is its version, None when nothing changed. Asked
        again it changes nothing. Refused ``not_found``, and ``invalid`` for a
        page a device could not take or, from a panel that does not
        ``knows_ipad``, an iPad's. Returns ``{"revision", "page", "undo"}``."""
        page = self.library_page_version(item_id, version_id)
        _kind, stored = self._library_item_id("pages", item_id)
        self._check_knows_ipad(stored, knows_ipad)
        now = self._library["pages"][stored]
        validate_document("pages", {"schemaVersion": 1, "pages": [page]})
        try:
            change = replace_item(
                self._library,
                "pages",
                stored,
                page,
                knows_kinds=True,
                knows_styles=True,
                knows_ipad=True,
            )
        except LibraryError as err:
            raise WatchConfigValidationError(err.message) from err
        undo = None
        if change.library["pages"][stored] != now:
            self._versions.end_session(stored)
            self._apply_library(change.library, updated_by, strict=True, editor=(writer, stored))
            undo = self._versions.id_of(stored, now)
            _LOGGER.info("Put page %s back to an earlier version", stored)
        return {
            "revision": item_revision(self._library, "pages", stored),
            "page": copy.deepcopy(self._library["pages"][stored]),
            "undo": undo,
        }

    def _check_edited(
        self, item_id: str, result: EditResult, *, styles: bool, dress: bool
    ) -> None:
        """The guard a panel save meets (:func:`validate_document` with
        ``check_items``), for the tiles an edit changed or added and, with
        ``styles``, the page's looks, with ``dress`` its style, and the cap for
        the whole page. It works
        on the tiles of ``result.page`` themselves, so a tile loses its old
        layers here as in a panel save."""
        page = result.page
        touched = [
            tile for tile_id, tile in _tiles_by_id(page).items() if tile_id in result.touched
        ]
        self._check_tiles_for(device_kind_of_item(self._library, item_id), touched)
        part = {"id": page["id"], "items": touched}
        if styles and STYLES_KEY in page:
            part[STYLES_KEY] = page[STYLES_KEY]
        if dress and DRESS_KEY in page:
            part[DRESS_KEY] = page[DRESS_KEY]
        validate_document("pages", {"schemaVersion": 1, "pages": [part]}, check_items=True)
        validate_document("pages", {"schemaVersion": 1, "pages": [page]})

    @staticmethod
    def _check_tiles_for(device_kind: str, tiles: Iterable[Mapping[str, Any]]) -> None:
        """Refuse a tile a watch cannot show on a watch's page, which the
        library would drop without a word, and one outside the columns of an
        iPad's page, which it would move. An iPhone's and a watch's places are
        not looked at, as they never were: old pages may hold any."""
        if device_kind == IPAD_KIND:
            for tile in tiles:
                if not fits_columns(tile, PAD_COLUMNS):
                    raise WatchConfigValidationError(
                        f"tile {tile.get('id')} is not inside the {PAD_COLUMNS} columns of an iPad page"
                    )
        if device_kind != WATCH_KIND:
            return
        for tile in tiles:
            entity_id = tile.get("entityId")
            if isinstance(entity_id, str) and entity_id.split(".", 1)[0] in WATCH_SKIPPED_TILE_KINDS:
                raise WatchConfigValidationError(f"a watch cannot show {entity_id}")

    # ── one device's pages, for the signed page ops ────────────────────

    def device_pages(self, owner_watch_id: str) -> list[dict[str, Any]]:
        """The library pages of one device, in its order: ``{"item_id",
        "page_id", "device_kind", "name", "icon", "hidden", "revision",
        "tiles": <how many>, "one_picture": <a map or a photo, no place for
        tiles>, "owners": [every device that has it]}``. Its
        system pages are no library pages."""
        self._check_library()
        self._check_available(owner_watch_id)
        who = pickers(self._library, "pages")
        out: list[dict[str, Any]] = []
        for pick in self._library["picks"].get(owner_watch_id, {}).get("pages", []):
            page = self._library["pages"].get(pick["id"]) if "page" not in pick else None
            if page is None:
                continue
            out.append(
                {
                    "item_id": pick["id"],
                    "page_id": page["id"],
                    "device_kind": device_kind_of_item(self._library, pick["id"]),
                    "name": page.get("name") or "Page",
                    "icon": page.get("switcherIcon"),
                    "hidden": pick.get(HIDDEN_KEY) is True,
                    "revision": item_revision(self._library, "pages", pick["id"]),
                    "tiles": len(_tiles_by_id(page)),
                    "one_picture": is_one_picture(page),
                    "owners": who[pick["id"]],
                }
            )
        return out

    def _device_page(self, owner_watch_id: str, page_id: Any) -> str:
        """The item id of a page a device has, refused ``not_found``."""
        self._check_library()
        self._check_available(owner_watch_id)
        item_id = self.library_page_of(owner_watch_id, page_id)
        if item_id is None:
            raise WatchConfigLinkError("not_found", f"{owner_watch_id} has no page {page_id}")
        return item_id

    def device_page(self, owner_watch_id: str, page_id: Any) -> dict[str, Any]:
        """One page of a device as the library holds it, ``styles`` and
        ``own`` included: ``{"item_id", "page", "revision", "device_kind",
        "owners"}``. Refused ``not_found`` for a page it does not have."""
        item_id = self._device_page(owner_watch_id, page_id)
        return {
            "item_id": item_id,
            "page": copy.deepcopy(self._library["pages"][item_id]),
            "revision": item_revision(self._library, "pages", item_id),
            "device_kind": device_kind_of_item(self._library, item_id),
            "owners": pickers(self._library, "pages")[item_id],
        }

    def pages_revision(self, owner_watch_id: str) -> int:
        """The revision of the owner's pages record, 0 for none."""
        record = self._records.get(owner_watch_id, {}).get("pages")
        return record.revision if record is not None else 0

    def _made_page(self, owner_watch_id: str, page_id: Any) -> dict[str, Any] | None:
        """The answer for a page a device was asked to make when it has it
        already (the first answer was lost), or None. Refused ``invalid`` for
        an id that is no UUID, which the apps could not read."""
        if not is_uuid(page_id):
            raise WatchConfigValidationError("the new page's id must be a UUID")
        item_id = self.library_page_of(owner_watch_id, page_id)
        if item_id is None:
            return None
        return {
            "page_id": page_id_of_item(self._library, item_id),
            "revision": item_revision(self._library, "pages", item_id),
            "already": True,
        }

    def device_page_create(
        self,
        owner_watch_id: str,
        page_id: Any,
        name: Any,
        page: Any = None,
        *,
        updated_by: str,
        may_take: ItemJudge | None = None,
        device_kind: str | None = None,
    ) -> dict[str, Any]:
        """A new page last on one device, under the id its maker chose:
        empty, or with the content of ``page``. ``device_kind`` ``ipad`` makes
        an iPad's page, which only an iPad may have (``wrong_kind``); with
        none it is the device's own kind, an iPhone's for an iPad. Asked again,
        it is answered with ``already``. Refused as :meth:`library_add_page` is, and
        ``invalid`` for an id that is no UUID or that another page of this
        home has, an empty name, content the apps could not read, or a tile
        the device cannot show. ``{"page_id", "revision": <the page's>,
        "already"}``."""
        owner_watch_id = self._check_holds_pages(owner_watch_id)
        if (made := self._made_page(owner_watch_id, page_id)) is not None:
            return made
        if not isinstance(name, str) or not name.strip():
            raise WatchConfigValidationError("name must be a non-empty string")
        try:
            content = read_new_page(page, page_id.upper(), name.strip())
        except EditError as err:
            raise WatchConfigValidationError(str(err)) from err
        page_kind = self.page_kind_for(owner_watch_id, device_kind)
        self._check_tiles_for(page_kind, content["items"])
        if page_kind == IPAD_KIND and page is None:
            for key, value in PAD_LOOK.items():
                content = with_key(content, key, value)
        self.library_add_page(
            owner_watch_id,
            {"schemaVersion": 1, "pages": [content]},
            updated_by=updated_by,
            may_take=may_take,
            device_kind=page_kind,
        )
        return {**self._made_page(owner_watch_id, page_id), "already": False}

    def page_kind_for(self, owner_watch_id: str, device_kind: Any = None) -> str:
        """The kind of a new page for one device: what was asked for, refused
        ``wrong_kind`` where the device may not hold it, else the device's own
        (an iPhone's for an iPad)."""
        owner_kind = self._kind_of(owner_watch_id)
        if device_kind is None:
            return page_family(owner_kind)
        if device_kind not in PAGE_KINDS:
            raise WatchConfigValidationError(
                f"device_kind must be one of {', '.join(PAGE_KINDS)}"
            )
        if device_kind not in kinds_held(owner_kind):
            raise WatchConfigLinkError(
                "wrong_kind",
                ONLY_IPADS
                if device_kind == IPAD_KIND
                else f"{owner_watch_id} has no pages of that kind",
            )
        return device_kind

    def device_page_copy(
        self,
        owner_watch_id: str,
        page_id: Any,
        target_owner: str,
        new_page_id: Any,
        name: Any = None,
        *,
        device_kind: str | None = None,
        join: Iterable[Any] = (),
        updated_by: str,
        may_take: ItemJudge | None = None,
    ) -> dict[str, Any]:
        """A copy of a device's page, last on ``target_owner``, which may be
        the same device, under the id its maker chose (:func:`library.copy_page`).
        The two never follow each other. It brings the status pages its tiles
        open, less those ``may_take`` says no to. Asked again, it is
        answered with ``already``. ``device_kind`` ``ipad`` makes it to fill an
        iPad's screen; with none a copy is what the page is, where the target
        may have such a page, else the target's own kind. With ``join``, one
        or two more pages of the same device, it is one iPad page of them all
        beside each other (:func:`library.join_pages`), whatever
        ``device_kind`` says.

        Refused ``not_found`` for a page the device does not have, ``invalid``
        for an id that is no UUID or that another page has, or an empty name,
        ``no_pages_record`` for a target that holds no pages yet,
        ``wrong_kind`` for an iPad's page and no iPad, and ``awaiting_move``.
        ``{"page_id", "revision", "already", "left_out": [{"name",
        "reason"}]}``."""
        joined, target_owner, kind = self._to_copy(
            owner_watch_id, page_id, target_owner, device_kind, join
        )
        if (made := self._made_page(target_owner, new_page_id)) is not None:
            return {**made, "left_out": self._left_out(joined, kind)}
        try:
            copied = self._page_copied(joined, kind, new_page_id.upper(), name)
            status = library_reach(copied.library, [copied.page_id], kind)[1]
            if may_take is not None:
                status = _takeable(copied.library, "status_pages", status, may_take)
            lib = pick_page(
                copied.library,
                target_owner,
                "pages",
                copied.id,
                True,
                status,
                device_kind=self._kind_of(target_owner),
            ).library
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        self._apply_library(lib, updated_by, first=target_owner, strict=True, refuse_awaiting=True)
        return {
            **self._made_page(target_owner, new_page_id),
            "already": False,
            "left_out": copied.left_out,
        }

    def device_page_copy_preview(
        self,
        owner_watch_id: str,
        page_id: Any,
        target_owner: str,
        name: Any = None,
        *,
        device_kind: str | None = None,
        join: Iterable[Any] = (),
    ) -> dict[str, Any]:
        """The page :meth:`device_page_copy` would make, to look at. Nothing is
        kept. The same refusals but those of the new page's id, as it has none
        yet. ``{"page", "left_out"}``."""
        joined, _target, kind = self._to_copy(
            owner_watch_id, page_id, target_owner, device_kind, join
        )
        try:
            copied = self._page_copied(joined, kind, new_item_id(), name)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        return {"page": copied.library["pages"][copied.id], "left_out": copied.left_out}

    def _to_copy(
        self,
        owner_watch_id: str,
        page_id: Any,
        target_owner: str,
        device_kind: str | None,
        join: Iterable[Any],
    ) -> tuple[list[str], str, str]:
        """What a copy is made of (one page, or those to join), the device it
        is for and the kind of page it is there."""
        item_id = self._device_page(owner_watch_id, page_id)
        joined = [item_id, *(self._device_page(owner_watch_id, other) for other in join)]
        target_owner = self._check_holds_pages(target_owner)
        if len(joined) > 1:
            device_kind = IPAD_KIND
        elif device_kind is None:
            own = device_kind_of_item(self._library, item_id)
            device_kind = own if own in kinds_held(self._kind_of(target_owner)) else None
        return joined, target_owner, self.page_kind_for(target_owner, device_kind)

    def _page_copied(self, joined: list[str], kind: str, page_id: str, name: Any) -> KindCopy:
        """The library with the copy in it, on no device yet."""
        if len(joined) > 1:
            return join_pages(self._library, joined, name, page_id)
        return copy_page(self._library, joined[0], kind, page_id, name)

    def _left_out(self, joined: list[str], kind: str) -> list[dict[str, str]]:
        """What a copy that was made before had left out."""
        if len(joined) == 1:
            return copied_tiles(self._library, joined[0], kind)[1]
        try:
            return joined_left_out(self._library, joined)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err

    def device_page_remove(
        self,
        owner_watch_id: str,
        page_id: Any,
        *,
        updated_by: str,
        may_change: ItemJudge | None = None,
    ) -> None:
        """Take a page off one device. One that no device has left is deleted,
        as :meth:`library_delete` does, but for the menu slots and tiles that
        open it in a menu or on a page ``may_change`` says no to: somebody
        else's stay as they are. The device's complications that opened the
        page open nothing then. Refused ``not_found`` for a page the device
        does not have."""
        item_id = self._device_page(owner_watch_id, page_id)
        lib = pick_page(
            self._library,
            owner_watch_id,
            "pages",
            item_id,
            False,
            device_kind=self._kind_of(owner_watch_id),
        ).library
        page_id = page_id_of_item(self._library, item_id)
        if not pickers(lib, "pages")[item_id]:
            lib = delete_item(
                lib, "pages", item_id, clear_tiles=True, may_change=may_change
            ).library
        self._apply_library(lib, updated_by, first=owner_watch_id, strict=True)
        if self._clear_page is None:
            return
        try:
            self._clear_page(owner_watch_id, page_id)
        except Exception:
            _LOGGER.exception(
                "Could not clear page %s from the complications of %s", page_id, owner_watch_id
            )

    def device_pages_arrange(
        self,
        owner_watch_id: str,
        order: Iterable[str] = (),
        hide: Iterable[str] = (),
        show: Iterable[str] = (),
        *,
        updated_by: str,
    ) -> None:
        """One device's pages in another order, some hidden or shown
        (:func:`library.arrange_pages`). No other device changes."""
        self._check_library()
        self._check_available(owner_watch_id)
        change = arrange_pages(self._library, owner_watch_id, order, hide, show)
        self._apply_library(change.library, updated_by, first=owner_watch_id, strict=True)

    def library_pick(
        self,
        owner_watch_id: Any,
        kind: Any,
        item_id: Any,
        *,
        on: Any = None,
        unit: Any = None,
        start: Any = None,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
        may_read: Callable[[str], bool] | None = None,
        may_take: ItemJudge | None = None,
    ) -> dict[str, Any]:
        """Tick or untick a library item on one device (``library/pick``).

        ``may_read`` limits the devices a first menus record may be started
        from to those the caller may manage (every device when None).
        ``may_take`` limits the status pages a page brings along, so a tile
        naming another person's status page never puts it on this device.

        Pages and status pages: ``on`` true appends the item to the device's
        order, visible; putting a page on also puts on the status pages its
        tiles open (:func:`library.reach`). ``on`` false takes it off; the
        item stays in the library. A menu with ``on`` false: the device stops
        using it for ``unit`` and uses the standard menu of that unit instead
        (:func:`library.unpick_menu`), made of the defaults in ``start``,
        which is then required. Menus: ``unit`` (``anywhere`` or
        ``entity``) and the menu ``item_id`` the device uses for it from
        now on; a device with no menus record yet starts from a device that
        uses that menu, keeping a copy of that device's other menu as its
        own, or, when no device with menus uses it (a menu just made with
        New menu), from ``start``, a whole menus document (the panel sends
        the app's defaults), whose other menu becomes a new library menu of
        the device's own (:meth:`_first_menus`). ``start`` is read only
        then. Only the device's own records are written (its pages and the
        status pages they bring along, or its menus); no other device's
        record changes.

        Refused, before anything is written: ``invalid`` (``start`` too, when
        it is read and is not a valid menus document), ``unknown_device``,
        ``not_for_iphone``, ``not_found`` for an item the library does not
        hold, ``wrong_kind`` for a page of the other kind of device, ``no_record`` for a menu no device with menus uses picked onto
        a device with none and no ``start``, and ``awaiting_move`` for a
        watch whose iPhone may still move its own setup here.

        Returns ``{"revisions": {owner: {kind: revision}}}`` for the records
        written."""
        self._check_library()
        owner_watch_id = self._check_link_owner(owner_watch_id)
        if kind not in LIBRARY_KINDS:
            raise WatchConfigValidationError(
                f"kind must be one of {', '.join(sorted(LIBRARY_KINDS))}"
            )
        self._check_owner_kind(owner_watch_id, kind)
        if not isinstance(item_id, str) or not item_id:
            raise WatchConfigValidationError("id is required")
        seeds: dict[tuple[str, str], dict[str, Any]] = {}
        try:
            if kind == "menus":
                if unit not in MENU_UNITS:
                    raise WatchConfigValidationError(
                        f"unit must be one of {', '.join(MENU_UNITS)}"
                    )
                if on is False:
                    # Unticked: back to the standard menu of that unit, made
                    # of the defaults in ``start`` (``unpick_menu``).
                    if not isinstance(start, dict):
                        raise WatchConfigValidationError("start must be a menus document")
                    defaults = copy.deepcopy(start)
                    validate_document("menus", defaults)
                    change = unpick_menu(
                        self._library,
                        owner_watch_id,
                        unit,
                        item_id,
                        {key: defaults[key] for key in MENU_UNITS[unit]},
                    )
                    if change.library == self._library:
                        return {"revisions": {}}
                    written, _failed = self._apply_library(
                        change.library,
                        updated_by,
                        first=owner_watch_id,
                        strict=True,
                        refuse_awaiting=True,
                    )
                    return {"revisions": self._revisions_of(written)}
                change = pick_menu(self._library, owner_watch_id, unit, item_id)
                if self._document(owner_watch_id, "menus") is None:
                    lib, seed = self._first_menus(
                        change.library, owner_watch_id, unit, item_id, may_read, start
                    )
                    change = change._replace(library=lib)
                    seeds[(owner_watch_id, "menus")] = seed
            else:
                if not isinstance(on, bool):
                    raise WatchConfigValidationError("on must be true or false")
                device_kind = self._kind_of(owner_watch_id)
                status = []
                if kind == "pages" and on:
                    page_id = page_id_of_item(
                        self._library, stored_item_id(self._library, kind, item_id)
                    )
                    status = library_reach(self._library, [page_id], device_kind)[1]
                if may_take is not None:
                    status = _takeable(self._library, "status_pages", status, may_take)
                change = pick_page(
                    self._library,
                    owner_watch_id,
                    kind,
                    item_id,
                    on,
                    status,
                    device_kind=device_kind,
                )
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        written, _failed = self._apply_library(
            change.library,
            updated_by,
            first=owner_watch_id,
            strict=True,
            refuse_awaiting=True,
            seeds=seeds,
        )
        return {"revisions": self._revisions_of(written)}

    def _first_menus(
        self,
        lib: dict[str, Any],
        owner_watch_id: str,
        unit: str,
        menu_id: str,
        may_read: Callable[[str], bool] | None = None,
        start: Any = None,
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        """For a menu picked onto a device with no menus record yet: the
        device starts from the record of a readable device that uses that menu
        (the first by id that ``may_read`` allows), with that device's menu
        of the other unit as the device's own copy, so only the picked menu
        is shared. ``(library, seed document)``.

        With no such device (nobody with menus uses the menu yet), the device
        starts from ``start``, a whole menus document checked by the same
        guard every menus document meets: its other unit becomes a new
        library menu the device uses, named as a first save names one.
        Refused ``no_record`` when there is no ``start`` either, since a
        menus record needs both units."""
        source = next(
            (
                other
                for other in pickers(lib, "menus").get(menu_id, [])
                if other != owner_watch_id
                and other not in self._failed_owners
                and (may_read is None or may_read(other))
                and self._document(other, "menus") is not None
            ),
            None,
        )
        if source is None:
            if start is None:
                raise WatchConfigNoRecordError(
                    "the device has no menus yet and no device uses this menu to "
                    "start them from; give it menus first"
                )
            return self._menus_from_start(lib, owner_watch_id, unit, start)
        for other, other_id in lib["picks"].get(source, {}).get("menus", {}).items():
            if other == unit:
                continue
            lib = pick_menu(lib, owner_watch_id, other, other_id).library
            lib = copy_menu(lib, owner_watch_id, other, self._copy_name(owner_watch_id)).library
        return lib, without_unit_links(self._document(source, "menus"))

    def _menus_from_start(
        self, lib: dict[str, Any], owner_watch_id: str, unit: str, start: Any
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        """:meth:`_first_menus` with no device to start from: the menus
        document ``start`` is the seed, and each unit but ``unit`` (picked
        already) becomes a new library menu the device uses."""
        if not isinstance(start, dict):
            raise WatchConfigValidationError("start must be a menus document")
        seed = copy.deepcopy(start)
        validate_document("menus", seed)
        for other, keys in MENU_UNITS.items():
            if other == unit:
                continue
            name = new_menu_name(lib, other, self._owner_name(owner_watch_id))
            made = create_menu(lib, other, name, {key: seed[key] for key in keys})
            lib = pick_menu(made.library, owner_watch_id, other, made.id).library
        return lib, seed

    def library_clear_menus(self, owner_watch_id: Any, revision: Any) -> dict[str, Any]:
        """Take a device back to no menus record (``library/menus/clear``):
        the Undo of its first menu pick, the one write ``library/pick`` cannot
        take back since it always names a menu.

        ``revision`` is the record's revision as that pick left it. Refused
        ``stale`` when the record has moved on since, so an Undo never throws
        away a later edit. A device with no record has nothing to take back.
        The menus stay in the library, and no other device changes.

        Listeners hear revision 0, as for a forgotten device. The revision
        floor rises past the one removed, so a later first record never reuses
        its number for different content.

        Returns ``{"revisions": {}}``: no record is written."""
        self._check_library()
        owner_watch_id = self._check_link_owner(owner_watch_id)
        self._check_owner_kind(owner_watch_id, "menus")
        self._check_available(owner_watch_id)
        record = self._records.get(owner_watch_id, {}).get("menus")
        if record is None:
            return {"revisions": {}}
        if record.revision != revision:
            raise WatchConfigLinkError(
                "stale", "the device's menus changed after that pick, so it stays as it is"
            )
        self._set_library(library_clear_menus(self._library, owner_watch_id).library)
        del self._records[owner_watch_id]["menus"]
        self._revision_floor = max(self._revision_floor, record.revision)
        self._schedule_index_save()
        self._schedule_owner_save(owner_watch_id)
        self._notify(owner_watch_id, "menus", 0)
        return {"revisions": {}}

    def library_copy_menu(
        self,
        owner_watch_id: Any,
        unit: Any,
        name: Any,
        *,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
    ) -> dict[str, Any]:
        """A new menu made from the device's current one for ``unit``, used
        by that device in its place ("Make a copy for this watch",
        ``library/menus/copy``). Refused ``invalid`` (an empty name, an
        unknown unit), ``unknown_device`` and ``not_found`` (the device uses
        no menu for the unit). Returns ``{"id": <new menu id>, "revisions":
        {owner: {kind: revision}}}``."""
        self._check_library()
        owner_watch_id = self._check_link_owner(owner_watch_id)
        try:
            copied = copy_menu(self._library, owner_watch_id, unit, name)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        written, _failed = self._apply_library(
            copied.library, updated_by, first=owner_watch_id, strict=True
        )
        return {"id": copied.id, "revisions": self._revisions_of(written)}

    def library_create_item(
        self, kind: Any, document: Any, device_kind: Any = None
    ) -> dict[str, Any]:
        """A new page or status page in the library that no device has yet
        (the Pages and Status pages tabs' New page, ``library/item/create``);
        the panel then opens it in the library, and a tick puts it on a
        device.

        ``document`` is a whole document of the kind holding the one new
        page, as ``library/item`` would give it back, and meets the guard a
        panel save of the kind meets (:func:`validate_document` with
        ``check_items``). ``device_kind`` is the kind of device a page is for,
        which a page needs. No record is written, so no device changes.

        Refused ``invalid`` for a menu, a page with no kind, an iPad's page
        with a tile outside its columns, a document of
        another shape or with other than one page, a system page, or an id
        the library already holds. Returns ``{"id": <the item's id>,
        "revision": 1}``."""
        self._check_library()
        if kind not in ("pages", "status_pages"):
            raise WatchConfigValidationError("kind must be pages or status_pages")
        validate_document(kind, document, check_items=True)
        pages = document[_KIND_LIST_KEYS[kind]]
        if len(pages) != 1:
            raise WatchConfigValidationError("the document must hold exactly one page")
        if kind == "pages" and device_kind == IPAD_KIND:
            self._check_tiles_for(IPAD_KIND, _tiles_by_id(pages[0]).values())
        try:
            created = create_item(self._library, kind, pages[0], device_kind=device_kind)
        except LibraryError as err:
            raise WatchConfigValidationError(err.message) from err
        self._set_library(created.library)
        _LOGGER.info("Made %s %s in the library", kind, created.id)
        return {"id": created.id, "revision": item_revision(self._library, kind, created.id)}

    def _check_holds_pages(self, owner_watch_id: Any) -> str:
        """An owner a new page may be added to: one that holds a pages record
        already. Refused ``no_pages_record`` for any other, as a first record
        made of one page alone would replace the pages the device runs."""
        owner_watch_id = self._check_link_owner(owner_watch_id)
        if self._document(owner_watch_id, "pages") is None or "pages" not in self._library[
            "picks"
        ].get(owner_watch_id, {}):
            raise WatchConfigLinkError(
                "no_pages_record",
                f"{owner_watch_id} holds no pages yet; a first record is never made here",
            )
        return owner_watch_id

    def library_add_page(
        self,
        owner_watch_id: Any,
        document: Any,
        *,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
        may_take: ItemJudge | None = None,
        device_kind: str | None = None,
    ) -> dict[str, Any]:
        """A new page made in the library and put on one device that already
        holds pages, as the panel's New page and its tick do
        (:meth:`library_create_item`, then :meth:`library_pick`). The signed
        ``home_map_page_add`` calls it for an iPhone's own map page.

        Never a first record: an owner with no pages record, or whose picks
        hold no pages, is refused ``no_pages_record`` and nothing changes,
        since a first record made of this page alone would replace the
        pages the device runs (the panel's ``mayMakeFirst``). A pick that is
        refused takes the new page out of the library again, so a refusal
        leaves the library as it was. ``may_take`` limits the status pages its
        tiles bring along, as for :meth:`library_pick`. ``device_kind`` is as
        for :meth:`device_page_create`.

        Refused as those two are, and ``no_pages_record``. Returns ``{"id":
        <the page's id>, "revisions": {owner: {kind: revision}}}``."""
        self._check_library()
        owner_watch_id = self._check_holds_pages(owner_watch_id)
        page_kind = self.page_kind_for(owner_watch_id, device_kind)
        before = self._library
        created = self.library_create_item("pages", document, page_kind)
        try:
            picked = self.library_pick(
                owner_watch_id,
                "pages",
                created["id"],
                on=True,
                updated_by=updated_by,
                may_take=may_take,
            )
        except WatchConfigStoreError:
            self._set_library(before)
            raise
        return {
            "id": page_id_of_item(self._library, created["id"]),
            "revisions": picked["revisions"],
        }

    def library_first_page(
        self,
        owner_watch_id: Any,
        document: Any,
        *,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
        device_kind: str | None = None,
    ) -> dict[str, Any]:
        """A new page made in the library and put on one device that holds
        no pages yet, which makes its first pages record of that page alone.
        The signed ``starter_page_make`` calls it for a new iPhone's starter
        page. The other side of :meth:`library_add_page`, which never makes
        a first record. ``device_kind`` ``ipad`` makes an iPad's page
        (``wrong_kind`` where the device is none).

        An owner that already holds a pages record is refused
        ``has_pages`` and nothing changes. A pick that is refused takes the
        new page out of the library again. The caller writes the first
        record to disk before it answers
        (:meth:`async_save_before_reply`).

        Refused as :meth:`library_create_item` and :meth:`library_pick` are,
        and ``has_pages``. Returns ``{"id": <the page's id>, "revisions":
        {owner: {kind: revision}}}``."""
        self._check_library()
        owner_watch_id = self._check_link_owner(owner_watch_id)
        if self._document(owner_watch_id, "pages") is not None:
            raise WatchConfigLinkError(
                "has_pages", f"{owner_watch_id} holds pages already"
            )
        before = self._library
        created = self.library_create_item("pages", document, self.page_kind_for(owner_watch_id, device_kind))
        try:
            picked = self.library_pick(
                owner_watch_id, "pages", created["id"], on=True, updated_by=updated_by
            )
        except WatchConfigStoreError:
            self._set_library(before)
            raise
        return {
            "id": page_id_of_item(self._library, created["id"]),
            "revisions": picked["revisions"],
        }

    def page_with_tile(self, owner_watch_id: str, entity_id: str, *, ipad: bool = False) -> str | None:
        """The id of the first page in the owner's pages record (system pages
        aside, hidden ones counted) holding a tile whose ``entityId`` is
        ``entity_id``, case aside, or None. Of an iPad's pages with ``ipad``,
        else of the others."""
        want = entity_id.upper()
        document = self._document(owner_watch_id, "pages")
        pages = document.get("pages") if isinstance(document, dict) else None
        for page in pages if isinstance(pages, list) else []:
            if not isinstance(page, dict) or page.get("isSystemPage") is True or is_pad_page(page) != ipad:
                continue
            items = page.get("items")
            for tile in items if isinstance(items, list) else []:
                held = tile.get("entityId") if isinstance(tile, dict) else None
                if isinstance(held, str) and held.upper() == want and isinstance(page.get("id"), str):
                    return page["id"]
        return None

    def library_fork_page(
        self,
        item_id: Any,
        owner_ids: Any,
        name: Any = None,
        *,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
    ) -> dict[str, Any]:
        """Make a copy of a page for some of the devices that use it (the
        page menu's Make a copy, ``library/fork_page``): those devices use
        the copy in its place, and what opened the page on them opens the
        copy (:func:`library.fork_page`), their rooms and complications too.
        The original keeps its id and stays on every other device. Every
        record that changes is written.

        Refused ``invalid`` (no devices, a device that does not use the
        page, an empty ``name``), ``unknown_device`` and ``not_found`` (a
        page the library does not hold).

        Returns ``{"item_id": <the copy's id>, "rewritten": [{"owner_id",
        "what"}, ...], "kept": [...], "revisions": {owner: {kind:
        revision}}, "link_failures": [owners whose record could not take
        it]}``. ``rewritten`` names in plain words what opens the copy now,
        device by device in the order named: menu slots, page links, rooms,
        complications. ``kept`` names the page links left on the original
        because the page holding them is shared with another device."""
        self._check_library()
        if not isinstance(item_id, str) or not item_id:
            raise WatchConfigValidationError("item_id is required")
        if not isinstance(owner_ids, list) or not owner_ids:
            raise WatchConfigValidationError("owner_ids must name at least one device")
        owners = list(dict.fromkeys(self._check_link_owner(owner) for owner in owner_ids))
        names = {owner: self._owner_name(owner) for owner in owners}
        try:
            old_id = page_id_of_item(
                self._library, stored_item_id(self._library, "pages", item_id)
            )
            forked = fork_page(self._library, item_id, owners, name=name, names=names)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        written, failed = self._apply_library(forked.library, updated_by, strict=True)
        rewritten: list[dict[str, str]] = []
        for owner in owners:
            rewritten += [entry for entry in forked.rewritten if entry["owner_id"] == owner]
            moved = self._follow_renames(owner, {"pages": {old_id: forked.id}}, updated_by)
            rewritten += [{"owner_id": owner, "what": what} for what in moved]
        _LOGGER.info("Made page %s a copy of %s for %s", forked.id, old_id, ", ".join(owners))
        return {
            "item_id": forked.id,
            "rewritten": rewritten,
            "kept": forked.kept,
            "revisions": self._revisions_of(written),
            "link_failures": failed,
        }

    def library_copy_to_kind(
        self,
        item_id: Any,
        device_kind: Any,
        name: Any = None,
        owner_ids: Any = None,
        *,
        with_item_ids: Any = None,
        updated_by: str = WATCH_CONFIG_PANEL_WRITER,
        may_take: ItemJudge | None = None,
    ) -> dict[str, Any]:
        """A copy of a page for another kind of device ("Copy to my watch",
        "Copy to my iPhone", ``library/copy_to_kind``), made once: a new page
        that neither follows the original nor is followed by it
        (:func:`library.copy_to_kind`). It goes last on each of
        ``owner_ids``, with the status pages its tiles open (less those
        ``may_take`` says no to), or on no device when none is named.
        ``with_item_ids``, one or two more pages, makes one iPad page of them
        all beside each other (:func:`library.join_pages`).

        Refused, with nothing made: ``invalid`` (another kind, an empty
        ``name``, pages that cannot be joined), ``wrong_kind`` (the page is for that kind already, or a
        device is not of it), ``not_found``, ``unknown_device`` and
        ``awaiting_move`` for a watch whose iPhone may still move its own
        pages here.

        Returns ``{"id": <the copy's item id>, "page_id", "revision",
        "left_out": [{"name", "reason"}], "revisions": {owner: {kind:
        revision}}}``."""
        self._check_library()
        if not isinstance(item_id, str) or not item_id:
            raise WatchConfigValidationError("item_id is required")
        if device_kind not in PAGE_KINDS:
            raise WatchConfigValidationError(
                f"device_kind must be one of {', '.join(PAGE_KINDS)}"
            )
        others = with_item_ids or []
        if not isinstance(others, list) or not all(isinstance(other, str) for other in others):
            raise WatchConfigValidationError("with_item_ids must be a list of page items")
        if others and device_kind != IPAD_KIND:
            raise WatchConfigValidationError("only an iPad page is made of several pages")
        owner_ids = [] if owner_ids is None else owner_ids
        if not isinstance(owner_ids, list):
            raise WatchConfigValidationError("owner_ids must be a list of device ids")
        owners = list(dict.fromkeys(self._check_link_owner(owner) for owner in owner_ids))
        try:
            copied = (
                join_pages(self._library, [item_id, *others], name)
                if others
                else copy_to_kind(self._library, item_id, device_kind, name)
            )
            lib = copied.library
            status = library_reach(lib, [copied.page_id], device_kind)[1] if owners else []
            if may_take is not None:
                status = _takeable(lib, "status_pages", status, may_take)
            for owner in owners:
                lib = pick_page(
                    lib,
                    owner,
                    "pages",
                    copied.id,
                    True,
                    status,
                    device_kind=self._kind_of(owner),
                ).library
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        written, _failed = self._apply_library(lib, updated_by, strict=True, refuse_awaiting=True)
        _LOGGER.info("Made page %s a copy of %s for the %s", copied.id, item_id, device_kind)
        return {
            "id": copied.id,
            "page_id": copied.page_id,
            "revision": item_revision(self._library, "pages", copied.id),
            "left_out": copied.left_out,
            "revisions": self._revisions_of(written),
        }

    def library_create_menu(
        self,
        unit: Any,
        name: Any,
        sections: Any,
        *,
        owner_id: str | None = None,
        start: Any = None,
        may_read: Callable[[str], bool] | None = None,
    ) -> dict[str, Any]:
        """A new library menu that no device uses yet (the Menus tab's New
        menu, ``library/menus/create``); a tick then puts it on a device.

        ``sections`` holds exactly the unit's keys as a menus document holds
        them (``quickAction`` and ``pageSwitcher`` for ``anywhere``,
        ``entityRadial`` for ``entity``), checked by the same guard every
        menus document meets (:func:`_check_menus`): each an object, every
        slot list a list of slots with unique ids. No record is written, so
        no device changes and ``revisions`` is empty.

        With ``owner_id`` the menu goes straight onto that device as its first
        of the unit (:meth:`library_pick`, with ``start`` and ``may_read``),
        or nothing is made. A device already using a menu of the unit is
        refused ``in_use``: moving it off would leave that menu on no device,
        where only an administrator could reach it again.

        Refused ``invalid`` for an unknown unit, an empty name or sections of
        another shape. Returns ``{"id": <new menu id>, "revisions": {}}``, with
        the records written under ``revisions`` for a device."""
        self._check_library()
        if not isinstance(unit, str) or unit not in MENU_UNITS:
            raise WatchConfigValidationError(f"unit must be one of {', '.join(MENU_UNITS)}")
        if not isinstance(sections, dict):
            raise WatchConfigValidationError("sections must be an object")
        if owner_id is not None:
            self._check_link_owner(owner_id)
            if unit in self._library["picks"].get(owner_id, {}).get("menus", {}):
                raise WatchConfigLinkError(
                    "in_use", f"{owner_id} already uses a menu of this kind"
                )
        before = self._library
        try:
            created = create_menu(self._library, unit, name, sections)
        except LibraryError as err:
            raise WatchConfigValidationError(err.message) from err
        # The menus guard needs every section; the other unit's are blanks
        # it does not look inside.
        validate_document("menus", _menus_probe(sections))
        self._set_library(created.library)
        _LOGGER.info("Made the %s menu %s in the library", unit, created.id)
        if owner_id is None:
            return {"id": created.id, "revisions": {}}
        try:
            picked = self.library_pick(
                owner_id, "menus", created.id, unit=unit, start=start, may_read=may_read
            )
        except WatchConfigStoreError:
            self._set_library(before)
            raise
        return {"id": created.id, "revisions": picked["revisions"]}

    def library_rename_menu(self, menu_id: Any, name: Any) -> None:
        """Rename a library menu (``library/menus/rename``). No record holds a
        menu's name, so no device changes. Refused ``not_found`` or
        ``invalid`` (an empty name)."""
        self._check_library()
        if not isinstance(menu_id, str):
            raise WatchConfigValidationError("id is required")
        try:
            lib = rename_menu(self._library, menu_id, name)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        self._set_library(lib)

    def library_delete(
        self, kind: Any, item_id: Any, *, updated_by: str = WATCH_CONFIG_PANEL_WRITER
    ) -> dict[str, Any]:
        """Delete an item from the library (``library/delete``).

        A page or status page goes from every device that picks it, and the
        menu slots and tiles that opened it go too, as the panel's delete
        everywhere clears them (:func:`library.delete_item` with
        ``clear_tiles``); every record that changes is written. A menu is
        refused ``in_use`` while any device uses it. ``not_found`` for an
        item the library does not hold, ``invalid`` for another kind.

        Returns ``{"revisions": {owner: {kind: revision}}, "link_failures":
        [owners whose record could not take it]}``."""
        self._check_library()
        if kind not in LIBRARY_KINDS:
            raise WatchConfigValidationError(
                f"kind must be one of {', '.join(sorted(LIBRARY_KINDS))}"
            )
        if not isinstance(item_id, str) or not item_id:
            raise WatchConfigValidationError("id is required")
        try:
            change = delete_item(self._library, kind, item_id, clear_tiles=True)
        except LibraryError as err:
            raise WatchConfigLinkError(err.code, err.message) from err
        written, failed = self._apply_library(change.library, updated_by)
        _LOGGER.info("Deleted %s %s from the library", kind, item_id)
        return {"revisions": self._revisions_of(written), "link_failures": failed}

    def library_diagnostics(self) -> dict[str, Any]:
        """How much the library holds, counts only: never a name or a page."""
        lib = self._library
        return {
            "readable": not (self._load_failed or self._library_failed),
            "pages": len(lib["pages"]),
            "pages_for": {
                device_kind: sum(
                    1 for info in lib["page_info"].values() if info["device_kind"] == device_kind
                )
                for device_kind in PAGE_KINDS
            },
            # Made from the file of a build whose pages were for both kinds.
            "split": "split_from" in lib,
            "earlier_versions": self._versions.diagnostics(),
            "status_pages": len(lib["status_pages"]),
            "menus": len(lib["menus"]),
            "devices": len(lib["picks"]),
            "shared": {
                kind: sum(1 for owners in pickers(lib, kind).values() if len(owners) >= 2)
                for kind in LIBRARY_KINDS
            },
        }

    def page_photo_history(self) -> tuple[dict[str, list[dict[str, Any]]], bool]:
        """:meth:`history_documents` of the pages, plus the library's pages
        as one more document under the key ``""`` (never an owner id), so
        the page photo sweep keeps a photo that only a library page no
        device picks names, or an earlier version of one."""
        found, complete = self.history_documents("pages")
        pages = [*self._library["pages"].values(), *self._versions.photo_pages()]
        if pages:
            found = {**found, "": [{"pages": pages}]}
        return found, complete and not self._library_failed

    def mark_delivered(
        self, owner_watch_id: str, kind: str, revision: int, *, confirmed: bool = False
    ) -> bool:
        """Record that the owner's device holds ``revision`` of ``kind``.

        Called by the signed get for every reply about a stored record, the
        ones that carry the document and the ones that answer "you already
        have it". Saves only when something moves, so a phone checking in on
        every foreground costs no disk write once it is up to date.

        ``confirmed`` is for the "you already have it" case: the device asked
        from ``revision`` itself, so it has read and applied it. That clears
        an unreadable report about ``revision`` or an earlier one (see
        ``WatchConfigRecord.mark_delivered``). A get that carried the document
        out passes ``confirmed=False`` and leaves the report standing.
        """
        record = self._records.get(owner_watch_id, {}).get(kind)
        if record is None or not record.mark_delivered(revision, confirmed=confirmed):
            return False
        self._schedule_owner_save(owner_watch_id)
        self._notify_delivery(owner_watch_id, kind)
        return True

    def note_multiple_pages(
        self, owner_watch_id: str, kind: str, multiple_pages: Any
    ) -> bool:
        """A device says which plan it is on (``multiple_pages``, see the
        module docstring). Returns whether anything moved.

        Called by the signed pages get. Anything but a bool, and any kind but
        pages, changes nothing. Saves and tells the delivery feed only when
        the value moves, so a watch checking in costs no disk write.
        """
        if kind != "pages" or not isinstance(multiple_pages, bool):
            return False
        record = self._records.get(owner_watch_id, {}).get(kind)
        if record is None or record.multiple_pages is multiple_pages:
            return False
        record.multiple_pages = multiple_pages
        self._schedule_owner_save(owner_watch_id)
        self._notify_delivery(owner_watch_id, kind)
        return True

    def report_unreadable(
        self, owner_watch_id: str, kind: str, revision: int, reason: Any = None
    ) -> bool:
        """A device says it fetched ``revision`` of ``kind`` and could not
        decode it. Returns whether that is the stored revision.

        Called by the signed get carrying ``unreadable_revision``, with its
        ``reason`` when the device gave one (cleaned by :func:`reject_reason`;
        junk reads as none). Only a report about the stored revision counts:
        it sets ``rejected_revision``, ``rejected_reason`` and
        ``rejected_at`` (the first report's time, kept through repeats; a
        repeat may add or change the reason), and the caller must then not
        mark that revision delivered. A report
        about any other revision is stale (a newer save already replaced what
        the device could not read) and changes nothing. Since delivery never
        runs past the stored revision, that also means a report about a
        revision older than one already delivered never flags anything. Saves
        only when the value moves. Tells no change listener, since the
        revision did not change; a report that moved is told to the delivery
        feed.
        """
        record = self._records.get(owner_watch_id, {}).get(kind)
        if record is None or revision != record.revision:
            return False
        if record.mark_rejected(reject_reason(reason)):
            self._schedule_owner_save(owner_watch_id)
            self._notify_delivery(owner_watch_id, kind)
        return True

    @callback
    def forget_owner(self, owner_watch_id: str, *, updated_by: str | None = None) -> bool:
        """Delete everything stored for one watch. Returns whether there was any.

        Called beside the complication store's release on both forget paths.
        Unlike a complication there is nothing to tombstone: a watch config is
        not replicated to anything that could resurrect it, and the phone reads
        the empty answer as "upload", which is right for a device that is
        paired again. The file is removed, not emptied, and that includes a
        file that could not be read: the user asked for the device to go, and
        an unreadable copy of its config has nobody left to recover it for.

        Listeners hear revision 0 for each kind removed, so a phone forgotten
        while open stops treating its stored revision as current. An
        unreadable file had no kinds anyone could see, so it announces none.

        The owner's picks leave the library; the items stay, and no other
        owner's pages, status pages or menus change. A linked voice library
        (page_links.py) left on exactly one other owner is no longer linked
        to anything, so the link mark is dropped there, as that owner's next
        revision written by ``updated_by`` (``forget:<owner>`` when not
        given), after the forget's own announcements.
        """
        had = owner_watch_id in self._records or owner_watch_id in self._failed_owners
        records = self._records.pop(owner_watch_id, {})
        removed = sorted(records)
        lost = {
            kind: ops.ids(records[kind].document)
            for kind in _COPY_LINKED_KINDS
            if kind in records and (ops := link_ops(kind)) is not None
        }
        self._failed_owners.discard(owner_watch_id)
        if had:
            self._remove_owner_file(owner_watch_id)
            self._schedule_index_save()
            _LOGGER.info("Forgot watch config for %s", owner_watch_id)
        for kind in removed:
            self._notify(owner_watch_id, kind, 0)
        writer = updated_by or f"forget:{owner_watch_id}"
        if not self._library_failed and owner_watch_id in self._library["picks"]:
            self._apply_library(library_forget(self._library, owner_watch_id).library, writer)
        elif any(
            owner_watch_id in self._library[notes] for notes in ("hashes", "revisions", "renames")
        ):
            for notes in ("hashes", "revisions", "renames"):
                self._library[notes].pop(owner_watch_id, None)
            self._schedule_library_save()
        self._drop_last_copies(owner_watch_id, lost, writer)
        return had

    @callback
    def check_move_owner(self, source_owner: str, target_owner: str) -> None:
        """Refuse a move onto an iPhone that :meth:`move_owner` would refuse,
        changing nothing.

        Raises :class:`WatchConfigPhoneKindError` when the target is an iPhone
        and the source holds a kind a phone may not own, or a ``behavior``
        with a key that is not a phone setting. Any other move passes,
        whatever it is: between watches, onto a phone of records a phone may
        hold, or from an owner with nothing stored. The complication move
        asks this before it moves any design, so a move is never split
        between designs that moved and a config that could not.
        """
        if not self._owner_is_iphone(target_owner):
            return
        for kind, source_record in sorted(self._records.get(source_owner, {}).items()):
            self._check_owner_kind(target_owner, kind)
            if kind == "behavior" and isinstance(source_record.document, dict):
                _kept, dropped = phone_behavior_document(source_record.document)
                if dropped:
                    raise WatchConfigPhoneKindError(
                        "the behavior moving onto this iPhone holds settings "
                        f"an iPhone does not keep: {', '.join(dropped)}"
                    )

    def ipad_pages_staying(self, source_owner: str, target_owner: str) -> int:
        """How many pages of ``source_owner`` a move to ``target_owner`` leaves
        behind, because only an iPad has them. Asked before the move."""
        if IPAD_KIND in kinds_held(self._kind_of(target_owner)):
            return 0
        if self._document(target_owner, "pages") is not None:
            return 0
        return sum(
            1
            for pick in self._library["picks"].get(source_owner, {}).get("pages", [])
            if "page" not in pick and device_kind_of_item(self._library, pick["id"]) == IPAD_KIND
        )

    def _has_only_ipad_pages(self, owner_watch_id: str) -> bool:
        """Whether every page of a device is an iPad's own. (Only a watch has
        system pages, and it has none of these.)"""
        picks = self._library["picks"].get(owner_watch_id, {}).get("pages", [])
        return bool(picks) and all(
            "page" not in pick and device_kind_of_item(self._library, pick["id"]) == IPAD_KIND
            for pick in picks
        )

    def move_owner(
        self,
        source_owner: str,
        target_owner: str,
        *,
        updated_by: str,
        may_take: ItemJudge | None = None,
    ) -> list[str]:
        """Carry one watch's config onto another watch. Returns the kinds moved.

        The reinstall recovery path, run beside the complication move: a
        reinstalled watch can come back under a new id, and its config must
        follow it. Per kind:

        * The target holds nothing of that kind: the record moves whole, with
          its revision, hash and history unchanged. The document did not
          change, so a phone that synced it before still reads it as in step.
          Its delivery is reset to nothing: it said which revision the device
          signing as the old id held, and nothing signing as the new id has
          asked yet. The panel then reads "waiting to be collected" until the
          first get under the new id (the watch's own pull, or the iPhone
          mirror's), which is the honest answer. Its
          unreadable report moves with it: the document is the same one the
          device could not read.
        * The target already holds one: the target's record stays. It is what
          the device under the new id has been working with since it came
          back, so it is the newer truth. The source's current document is filed into
          the target's history, so nothing is lost. Its own older history is
          not carried: it would push the target's past documents out of a
          five-entry list.

        The source is then forgotten. An owner whose file is unreadable on
        either side is refused, so a move never writes over something this
        instance could not read.

        Listeners hear the forget of the source (revision 0 per kind, from
        :meth:`forget_owner`), then the target's resulting revision of every
        kind moved, the kept ones included: their history grew, and a repeat
        of a revision the phone holds costs it nothing.

        A move onto an iPhone (phone pages) is refused whole, with
        :class:`WatchConfigPhoneKindError` and nothing changed, when the
        source holds a kind a phone may not own or a ``behavior`` with a key
        that is not a phone setting: a record moves whole, history and all,
        so it is never trimmed on the way (:meth:`check_move_owner`).

        A page is for one kind of device, so between a watch and an iPhone the
        target gets copies of the source's pages, once, under the same page
        ids, in the same order (:func:`library.move_picks`, where ``may_take``
        answers for the person moving). An iPad's pages stay in the library
        when the target is no iPad (:meth:`ipad_pages_staying` tells how many),
        and where it has no others, no ``pages`` record moves: an iPhone with
        an empty one would get no starter page. A ``pages`` record that
        changes for the target (a tile the watch cannot show) goes one
        revision on, with the one that moved in its history. The source's own pages stay in the library.
        """
        if not isinstance(source_owner, str) or not source_owner:
            raise WatchConfigValidationError("source_owner_watch_id is required")
        if not isinstance(target_owner, str) or not target_owner:
            raise WatchConfigValidationError("target_owner_watch_id is required")
        if source_owner == target_owner:
            raise WatchConfigValidationError(
                "the source and the target are the same watch"
            )
        self._check_available(source_owner)
        self._check_available(target_owner)
        moving = self._records.get(source_owner)
        if not moving:
            return []
        self.check_move_owner(source_owner, target_owner)
        if self._has_only_ipad_pages(source_owner) and self.ipad_pages_staying(source_owner, target_owner):
            moving = {kind: record for kind, record in moving.items() if kind != "pages"}
            if not moving:
                self.forget_owner(source_owner, updated_by=updated_by)
                return []
        new_owner = target_owner not in self._records
        target = self._records.setdefault(target_owner, {})
        moved: list[str] = []
        whole: list[str] = []
        for kind, source_record in sorted(moving.items()):
            existing = target.get(kind)
            if existing is None:
                record = copy.deepcopy(source_record)
                record.owner_watch_id = target_owner
                record.delivered_revision = 0
                record.delivered_at = None
                target[kind] = record
                whole.append(kind)
            else:
                existing.remember(copy.deepcopy(source_record.current_as_history()))
            moved.append(kind)
        self._schedule_owner_save(target_owner)
        if new_owner:
            self._schedule_index_save()
        # The picks go with the records that moved whole; for a kind the
        # target kept, its own picks stay and the source's go. The library
        # moves now, so the forget below finds no picks of the source to
        # drop; the records the move reaches are written once it has
        # announced.
        before_move = None
        if not self._library_failed and source_owner in self._library["picks"]:
            before_move = self._library
            given = move_picks(
                self._library,
                source_owner,
                target_owner,
                [k for k in whole if k in LIBRARY_KINDS],
                device_kind=self._kind_of(target_owner),
                may_take=may_take,
                owner_name=self._owner_name(target_owner),
            )
            renamed = given.renamed
            self._set_library(given.library)
        self.forget_owner(source_owner, updated_by=updated_by)
        for kind in moved:
            self._notify(target_owner, kind, target[kind].revision)
        if before_move is not None:
            self._apply_library(self._library, updated_by, base=before_move)
            for kind in whole:
                self._note_hash(target_owner, kind)
            self._follow_renames(target_owner, {"pages": renamed}, updated_by)
        _LOGGER.info(
            "Moved watch config (%s) from %s to %s by %s",
            ", ".join(moved),
            source_owner,
            target_owner,
            updated_by,
        )
        return moved
