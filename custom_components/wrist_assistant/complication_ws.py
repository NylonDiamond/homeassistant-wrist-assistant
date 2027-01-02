"""WebSocket API for the custom complication editor panel.

The HA frontend panel is the only editor of custom complications. It talks to
this module over the authenticated WebSocket the frontend already holds. The
watch never uses these commands; it pulls over the HMAC-signed
``/v2/action`` ops in ``wa_v2_views.py``.

The panel is open to every signed-in user, and who may do what is decided per
command (``panel_access.py``):

* Every command that names an owner (``owner_watch_id``, ``watch_id``, both
  sides of ``move_owner``, the phone's ``owner_subscribe``) is allowed only
  for an owner the caller may manage: an administrator any owner, anyone
  else a device bound to their own user, and everyone the Library. Anything
  else is refused ``unauthorized`` before it is read.
* ``owners`` lists every row to an administrator and only the caller's own
  devices plus the Library to anyone else. ``subscribe`` with no owner
  filter likewise sends a non-administrator only their own owners' commits.
* Parts, the renders the preview draws with (``render_values``,
  ``history_series``, ``statistics_series``, ``list_items``) are the home's,
  open to every signed-in user.
* ``gallery_key`` stays admin only.

``owner_subscribe`` is the iPhone app's live line over its own WebSocket. All
it is ever told is a number: the token of a commit for the owner it named.
The designs themselves still travel only over the signed
``complications_sync`` pull.

Commands:

    wrist_assistant/complications/owners
    wrist_assistant/devices/forget            {watch_id, force?}
    wrist_assistant/devices/end_move_wait     {watch_id}
    wrist_assistant/complications/list        {owner_watch_id}
    wrist_assistant/complications/get         {owner_watch_id, id}
    wrist_assistant/complications/save        {owner_watch_id, document, base_revision?}
    wrist_assistant/complications/delete      {owner_watch_id, id, base_revision?}
    wrist_assistant/complications/subscribe   {owner_watch_id?}
    wrist_assistant/complications/owner_subscribe {owner_id}
    wrist_assistant/complications/history     {owner_watch_id, complication_id}
    wrist_assistant/complications/history_get {owner_watch_id, complication_id,
                                               revision}
    wrist_assistant/complications/history_restore
                                              {owner_watch_id, complication_id,
                                               revision, base_revision?}
    wrist_assistant/complications/move_owner  {source_owner_watch_id,
                                               target_owner_watch_id}
    wrist_assistant/complications/watch_status {owner_watch_id}
    wrist_assistant/complications/render_values {templates: {key: jinja}}
    wrist_assistant/complications/history_series
                                              {requests: {key: {entity_id,
                                                                minutes,
                                                                points}}}
    wrist_assistant/complications/statistics_series
                                              {requests: {key: {entity_id,
                                                                minutes,
                                                                period,
                                                                type}}}
    wrist_assistant/complications/list_items
                                              {requests: {key: {source,
                                                                entities |
                                                                entity_id,
                                                                hours | status |
                                                                sort | type,
                                                                limit}}}
    wrist_assistant/gallery_key
    wrist_assistant/complications/parts_list
    wrist_assistant/complications/parts_save   {name, text, part_id?}
    wrist_assistant/complications/parts_delete {part_id}
    wrist_assistant/complications/preview_save {owner_watch_id, complication_id,
                                                revision, png, meta}
    wrist_assistant/complications/preview_get  {owner_watch_id, complication_id,
                                                revision}

``save`` is all-or-nothing: the browser submits the whole document plus the
revision it loaded. A mismatch returns error code ``conflict`` with the
current record so the panel can offer reload / save-as-copy / discard. There
is deliberately no force flag; last-write-wins is not a path that exists.

The three ``history`` commands are the panel's save history: the list carries
no document bodies, ``history_get`` fetches one for the preview, and
``history_restore`` writes an old body back through ``save`` as a new
revision, so putting a restore back is itself one more entry rather than a
special case. Not to be confused with ``history_series``, which is recorder
data for a chart.

``devices/forget`` is the odd one out: it is not a complication command at
all, it drops a provisioned device from the widget secret store. It lives
here because ``owners`` is what surfaces that store to a human, so the list
and the way to prune it stay in one file.

``gallery_key`` hands the panel the random key it sends to the complication
gallery (see ``gallery_key_store.py``). It is the one admin only command
here: the key is what lets someone delete this home's gallery uploads, which
are the home's public face rather than any one person's.

The three ``parts_*`` commands are Parts, the home's library of saved layer
sets (see ``parts_store.py``). A part is share text, so nothing about the house
is in one. Parts are shared by the household, so every signed-in user may
read and change them.

The two ``preview_*`` commands are the Browse grid's card pictures (see
``card_preview_store.py``). The panel draws a card once on save and sends it
here as a PNG; ``list`` names each record's current preview, and
``preview_get`` hands the bytes back over this authenticated socket, since a
preview can hold a camera frame and has no business at a public address.
"""

from __future__ import annotations

import base64
import binascii
import functools
import logging
from collections.abc import Callable
from copy import deepcopy
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.template import Template
from homeassistant.util import dt as dt_util

from .bundle_ops import template_text as _template_text
from .card_preview_store import CardPreviewError, CardPreviewStore
from .complication_store import (
    ComplicationChange,
    ComplicationConflictError,
    ComplicationStore,
    ComplicationStoreError,
)
from .const import COMPLICATION_MAX_SCHEMA_VERSION, DOMAIN, LIBRARY_OWNER_ID
from .device_lookup import find_paired_device
from .device_platform import entry_form, is_ipad_entry, paired_platforms
from .gallery_key_store import gallery_key_store
from .history_series import (
    COMBINE_ALL,
    COMBINE_ANY,
    MODE_NUMERIC,
    MODE_STATES,
    HistorySeriesError,
    async_history_series_detail,
    normalize_combine,
    normalize_mode,
)
from .list_items import (
    FORECAST_TYPES,
    SORTS,
    STATUSES,
    ListItemsError,
    async_list_items,
)
from .listener_relay import COMPLICATIONS, listener_relay
from .panel_access import is_admin, may_manage_owner, may_take_item, require_owner
from .parts_store import PartsStore, PartsStoreError
from .template_guard import (
    MAX_TEMPLATE_CHARS,
    async_guarded_jobs,
    limit_output,
    preview_caller_for,
    template_too_long_text,
)
from .statistics_series import (
    PERIODS,
    STAT_TYPES,
    StatisticsSeriesError,
    async_statistics_series,
)
from .watch_addresses import (
    INVALID_URL_ERROR,
    InvalidAddressError,
    device_addresses,
    update_device_addresses,
)
from .watch_config_store import WatchConfigPhoneKindError, WatchConfigStoreError
from .widget_secret_store import (
    DEVICE_KIND_IPHONE,
    DEVICE_KIND_LIBRARY,
)

_LOGGER = logging.getLogger(__name__)

_CMD_OWNERS = f"{DOMAIN}/complications/owners"
_CMD_LIST = f"{DOMAIN}/complications/list"
_CMD_GET = f"{DOMAIN}/complications/get"
_CMD_SAVE = f"{DOMAIN}/complications/save"
_CMD_DELETE = f"{DOMAIN}/complications/delete"
_CMD_SUBSCRIBE = f"{DOMAIN}/complications/subscribe"
_CMD_OWNER_SUBSCRIBE = f"{DOMAIN}/complications/owner_subscribe"
_CMD_MOVE_OWNER = f"{DOMAIN}/complications/move_owner"
_CMD_RENDER = f"{DOMAIN}/complications/render_values"
# The most templates one preview asks for at once. A page has at most the
# delta's 100 subscriptions, each with a Show only when beside it.
RENDER_VALUES_MAX_KEYS = 256
# The save history of one record. Named apart from `_CMD_HISTORY` below, which
# is recorder data for a chart and has nothing to do with past revisions.
_CMD_SAVE_HISTORY = f"{DOMAIN}/complications/history"
_CMD_SAVE_HISTORY_GET = f"{DOMAIN}/complications/history_get"
_CMD_SAVE_HISTORY_RESTORE = f"{DOMAIN}/complications/history_restore"
_CMD_HISTORY = f"{DOMAIN}/complications/history_series"
_CMD_STATISTICS = f"{DOMAIN}/complications/statistics_series"
_CMD_LIST_ITEMS = f"{DOMAIN}/complications/list_items"
_CMD_NUDGE = f"{DOMAIN}/complications/nudge"
_CMD_WATCH_STATUS = f"{DOMAIN}/complications/watch_status"
_CMD_FORGET = f"{DOMAIN}/devices/forget"
_CMD_END_MOVE_WAIT = f"{DOMAIN}/devices/end_move_wait"
_CMD_RENAME = f"{DOMAIN}/devices/rename"
# As long as a name gets before the device sheet and the sidebar cut it off.
_RENAME_MAX_CHARS = 100
_CMD_ADDRESSES = f"{DOMAIN}/devices/addresses"
_CMD_SET_ADDRESSES = f"{DOMAIN}/devices/set_addresses"
_CMD_GALLERY_KEY = f"{DOMAIN}/gallery_key"
_CMD_PARTS_LIST = f"{DOMAIN}/complications/parts_list"
_CMD_PARTS_SAVE = f"{DOMAIN}/complications/parts_save"
_CMD_PARTS_DELETE = f"{DOMAIN}/complications/parts_delete"
_CMD_PREVIEW_SAVE = f"{DOMAIN}/complications/preview_save"
_CMD_PREVIEW_GET = f"{DOMAIN}/complications/preview_get"


def _store(hass: HomeAssistant) -> ComplicationStore | None:
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        return None
    return domain_data.complication_store


def may_follow_owner(
    hass: HomeAssistant, connection: ActiveConnection, owner: str
) -> bool:
    """Whether the signed-in user may hear about `owner`'s commits.

    The same rule as every owner scoped command, ``may_manage_owner`` in
    ``panel_access.py``: an administrator any owner, every signed-in user
    the Library, anyone else only a device bound to their own user. Kept
    under this name for the phone's live line and its tests.
    """
    return may_manage_owner(hass, connection, owner)


def _previews(hass: HomeAssistant) -> CardPreviewStore | None:
    """The Browse grid's card pictures, or None before the integration is ready."""
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        return None
    return getattr(domain_data, "card_preview_store", None)


def _parts(hass: HomeAssistant) -> PartsStore | None:
    """The home's Parts library, or None before the integration is ready."""
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        return None
    return getattr(domain_data, "parts_store", None)


def _is_phone(hass: HomeAssistant, owner: str) -> bool:
    """Whether ``owner`` is an iPhone entry in the secret store."""
    secrets = getattr(hass.data.get(DOMAIN), "widget_secret_store", None)
    entry = secrets.get(owner) if secrets is not None else None
    return entry is not None and entry.device_kind == DEVICE_KIND_IPHONE


def _poll_state(hass: HomeAssistant, coordinator: Any, owner: str) -> tuple[bool, float | None]:
    """``polling`` and ``last_poll_seconds`` for the complication chips.

    Always ``(False, None)`` for an iPhone owner. A phone may hold a long
    poll of its own here (its pages, ``phone_pages``), but its complications
    reach it by push, never on that poll, so the chips read its sync and push
    fields instead, as ``owners`` already does.
    """
    if _is_phone(hass, owner):
        return False, None
    polling = bool(coordinator and coordinator.is_polling(owner))
    return polling, _seconds_since_poll(hass, coordinator, owner)


def _seconds_since_poll(hass: HomeAssistant, coordinator: Any, owner: str) -> float | None:
    """How long since this watch last polled, in seconds, or None.

    The coordinator's own clock is the live answer, but it lives in memory, so
    a restart wipes it and the chip would fall back to the very claim this is
    here to stop: a green "On watch" about a watch nobody has heard from. The
    watch's Last activity sensor is a RestoreSensor holding the same moment
    across restarts, so it answers for the gap until the watch polls again.
    """
    live = coordinator.seconds_since_poll(owner) if coordinator else None
    if live is not None:
        return live
    entity_id = er.async_get(hass).async_get_entity_id(
        "sensor", DOMAIN, f"wrist_assistant_{owner}_last_activity"
    )
    if entity_id is None:
        return None
    state = hass.states.get(entity_id)
    if state is None:
        return None
    seen = dt_util.parse_datetime(state.state)
    if seen is None:
        return None
    return max(0.0, (dt_util.utcnow() - seen).total_seconds())


def _send_store_error(
    connection: ActiveConnection, msg_id: int, err: ComplicationStoreError
) -> None:
    if isinstance(err, ComplicationConflictError):
        # The frontend needs the current record to render the conflict
        # screen; ``send_error`` only carries a string, so send it as a
        # result with ``ok: false`` instead.
        connection.send_result(
            msg_id,
            {
                "ok": False,
                "error": err.code,
                "message": err.message,
                "current": err.current.as_dict() if err.current else None,
            },
        )
        return
    connection.send_error(msg_id, err.code, err.message)


@callback
def async_register_websocket_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_owners)
    websocket_api.async_register_command(hass, ws_list)
    websocket_api.async_register_command(hass, ws_get)
    websocket_api.async_register_command(hass, ws_save)
    websocket_api.async_register_command(hass, ws_delete)
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_owner_subscribe)
    websocket_api.async_register_command(hass, ws_save_history)
    websocket_api.async_register_command(hass, ws_save_history_get)
    websocket_api.async_register_command(hass, ws_save_history_restore)
    websocket_api.async_register_command(hass, ws_move_owner)
    websocket_api.async_register_command(hass, ws_render_values)
    websocket_api.async_register_command(hass, ws_history_series)
    websocket_api.async_register_command(hass, ws_statistics_series)
    websocket_api.async_register_command(hass, ws_list_items)
    websocket_api.async_register_command(hass, ws_nudge)
    websocket_api.async_register_command(hass, ws_watch_status)
    websocket_api.async_register_command(hass, ws_forget_device)
    websocket_api.async_register_command(hass, ws_end_move_wait)
    websocket_api.async_register_command(hass, ws_rename_device)
    websocket_api.async_register_command(hass, ws_device_addresses)
    websocket_api.async_register_command(hass, ws_set_device_addresses)
    websocket_api.async_register_command(hass, ws_gallery_key)
    websocket_api.async_register_command(hass, ws_parts_list)
    websocket_api.async_register_command(hass, ws_parts_save)
    websocket_api.async_register_command(hass, ws_parts_delete)
    websocket_api.async_register_command(hass, ws_preview_save)
    websocket_api.async_register_command(hass, ws_preview_get)


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): _CMD_GALLERY_KEY})
@websocket_api.async_response
async def ws_gallery_key(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The key the panel sends to the complication gallery.

    Made on the first request and kept after that. Never the instance UUID:
    the gallery is public, and the key should identify the uploads and nothing
    else.
    """
    key = await gallery_key_store(hass).async_get_key()
    connection.send_result(msg["id"], {"key": key})


# ── Parts ──────────────────────────────────────────────────────────────
#
# One library per home. A part is the share text of a few layers, so the three
# commands below move strings and nothing else: the panel draws the picture
# itself from the text rather than keeping a picture beside it. The library is
# the household's, so every signed-in user may read and change it.


@websocket_api.websocket_command({vol.Required("type"): _CMD_PARTS_LIST})
@callback
def ws_parts_list(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Every saved part, newest change first."""
    store = _parts(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    connection.send_result(msg["id"], {"parts": store.list()})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_PARTS_SAVE,
        vol.Required("name"): str,
        vol.Required("text"): str,
        # Absent adds a part; present replaces the one with this id, which is
        # how both renaming and saving over a part are spelled.
        vol.Optional("part_id"): str,
    }
)
@callback
def ws_parts_save(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store = _parts(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    try:
        part = store.save(msg.get("part_id"), msg["name"], msg["text"])
    except PartsStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"part": part})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_PARTS_DELETE,
        vol.Required("part_id"): str,
    }
)
@callback
def ws_parts_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store = _parts(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    try:
        store.delete(msg["part_id"])
    except PartsStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"ok": True})


def _seed_still_due(domain_data: Any, secret_store: Any, device_id: str) -> bool:
    """The owner row's ``seed_pending``: the store's rule, and Home Assistant
    still lacks at least one of the records the panel's Devices tab lists. A
    record of each means nothing more is waited for there, whoever made it."""
    if not secret_store.seed_pending(device_id):
        return False
    records = getattr(domain_data, "watch_config_store", None)
    if records is None:
        return True
    return any(records.holds_no_record(device_id, kind) for kind in ("pages", "status_pages", "menus"))


async def _gone_user_ids(hass: HomeAssistant, user_ids: set[str]) -> set[str]:
    """The ids among ``user_ids`` that Home Assistant no longer has a user
    for. A device bound to one is refused with ``user_gone`` on every signed
    call (see ``wa_v2_views._async_bound_user_refusal``)."""
    auth = getattr(hass, "auth", None)
    if auth is None:
        return set()
    gone: set[str] = set()
    for user_id in user_ids:
        if await auth.async_get_user(user_id) is None:
            gone.add(user_id)
    return gone


@websocket_api.websocket_command({vol.Required("type"): _CMD_OWNERS})
@websocket_api.async_response
async def ws_owners(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Every provisioned device, with how many live complications it owns.

    Owners come from the widget secret store (a device self-provisions under
    its own id), not from the complication store, so a watch with nothing
    saved yet still shows up as a target for the first complication.

    iPhones are owners too, because the phone draws its own complications on
    the lock screen rather than mirroring the watch's. ``device_kind`` says
    which is which, and is null on an orphan row, where no store entry is left
    to ask. The panel reads it to decide which shapes to offer (no corner on a
    phone) and what the send state can say (a phone holds no long-poll, so a
    save reaches it as a background push rather than a wake, and only when
    this server holds its token). Watches sort first so the list a household
    with one phone and one watch sees does not reorder itself.

    Names come from HA's device registry first and the secret store second.
    The store holds what the device reported at provision time, which on
    current watchOS is the plain model name rather than anything per-device,
    so two watches in one household can arrive with the same one. The
    registry holds whatever the user renamed the device to, and
    ``paired_iphone_name`` tells apart the two that are still called the
    same thing. One lookup serves both kinds: ``build_device_info`` registers
    an iPhone under the same ``watch_<id>`` identifier a watch gets.

    ``paired_iphone_id`` is the same pairing by owner id rather than by name,
    which is what lets the panel group a household's devices by person without
    guessing from two names that may well match each other.

    ``has_iphone`` says an iPhone may still move the watch's own setup here
    (`may_await_move`), so the panel's watch editors wait for that move
    instead of offering to start a fresh record over it. ``owner_iphone_moves``
    says that iPhone already runs an app that moves, so the wait lines do not
    tell anyone to update it. ``another_iphone_moves`` says another iPhone of
    the same Home Assistant user already runs such an app, for the same words,
    and it changes nothing about the wait. ``holds_old_setup``, ``seed_pending``,
    ``seed_may_land`` and ``standard_settings`` tell the panel what a first Save
    would replace.

    ``user_id`` is the Home Assistant user the device's key is bound to, or a
    watch's paired iPhone's user when the watch's own key predates binding;
    null when neither is bound. The panel matches it to a ``person`` entity
    to group a household's devices by the person they belong to, with that
    person's name and picture. ``polling``, ``last_seen_seconds`` and
    ``pending_changes`` are Home's line about each device: whether a watch
    holds a long-poll now, how long since it last polled (a phone: since it
    last pulled), and how many designs its next pull brings. They are
    ``watch_status``'s fields under the names Home reads, read once with the
    list rather than on a timer per device.

    ``user_gone`` is true when the device's own key is bound to a Home
    Assistant user that no longer exists: every signed call it makes is
    refused (``user_gone``), and the panel says so and offers only Remove.

    One row is not a device: the Library (``LIBRARY_OWNER_ID``), always
    present and always last. It is the home's shelf for designs that are on no
    device yet, or have been taken off every device without being thrown away.
    Nothing provisions under it and nothing fetches it, so its row is written
    here rather than read from any store: only the complication count and the
    token are real. It is listed even when this home has no devices at all,
    because somewhere to build is the one thing a home in that state needs.

    An administrator gets every row. Anyone else gets only the rows they may
    manage (``may_manage_owner``): their own devices and the Library, never
    another person's device or an orphan. Their own watch can still name a
    paired iPhone that is someone else's; ``paired_iphone_id`` and
    ``paired_iphone_name`` are then null, so every id the reply names is a
    row in it.

    ``capabilities`` beside the rows is the list the delta reply carries,
    sorted. The panel lists iPhones in its Pages editor only when it holds
    ``phone_pages``. Empty while the coordinator is not up yet.
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    admin = is_admin(connection)

    def listed(owner: str) -> bool:
        return admin or may_manage_owner(hass, connection, owner)

    store: ComplicationStore = domain_data.complication_store
    secret_store = domain_data.widget_secret_store
    # Asked first, so everything below runs in one go with nothing awaited
    # between the reads.
    gone_users = await _gone_user_ids(
        hass,
        {entry.user_id for entry in secret_store.all_entries.values() if entry.user_id},
    )
    # An owner the secret store no longer knows is a device that went away
    # (forgotten on an older build, or back under a new id). Its designs move
    # to the Library here, so the list below never shows an orphan and nobody
    # has to press Move.
    released = store.release_orphans(
        set(secret_store.all_watch_ids), updated_by="orphan-sweep"
    )
    if released:
        _LOGGER.info("Released orphaned complication owner(s) into the Library: %s", released)
    device_registry = dr.async_get(hass)

    def registry_name(device_id: str) -> str | None:
        """What HA calls this device, honouring a manual rename."""
        device = find_paired_device(device_registry, device_id)
        if device is None:
            return None
        return device.name_by_user or device.name

    owners: list[dict[str, Any]] = []
    # The Library is listed at the end from its own literal row, so the orphan
    # loop below must not reach it: it owns records and has no secret store
    # entry, which is exactly what that loop calls an orphan.
    seen: set[str] = {LIBRARY_OWNER_ID}
    coordinator = getattr(domain_data, "coordinator", None)
    entries = secret_store.all_entries
    for device_id, entry in entries.items():
        # Seen even when it is not listed, so another person's device is
        # left out rather than listed below as an orphan.
        seen.add(device_id)
        if not listed(device_id):
            continue
        paired_id = entry.owner_iphone_id
        if paired_id and not listed(paired_id):
            # Not this caller's phone, so not a row of this reply either.
            paired_id = None
        paired_name: str | None = None
        paired_entry = secret_store.get(paired_id) if paired_id else None
        if paired_id:
            paired_name = registry_name(paired_id) or (
                paired_entry.device_name if paired_entry is not None else None
            )
        phone = entry.device_kind == DEVICE_KIND_IPHONE
        seen_seconds = (
            store.seconds_since_sync(device_id)
            if phone
            else _seconds_since_poll(hass, coordinator, device_id)
        )
        owners.append(
            {
                "owner_watch_id": device_id,
                "device_kind": entry.device_kind,
                # What the device runs: "ios" or "watchos" for an Apple app
                # (which never says), "android" or "wearos" for the Android
                # apps. The panel's words, previews and version gates read it.
                "platform": entry.device_platform,
                # Only on an iPad's row: "ipad". An iPad keeps the kind
                # "iphone", since an older panel tab takes any other word for
                # a watch.
                **({"form": entry_form(entry)} if is_ipad_entry(entry) else {}),
                "device_name": registry_name(device_id) or entry.device_name,
                "paired_iphone_name": paired_name,
                "paired_iphone_id": paired_id or None,
                "app_version": entry.app_version,
                # Build number beside the version. Build numbers restart at 1
                # on every new version, so it only means anything read with
                # `app_version`; the panel's split migration needs it because
                # the per-shape slot resolver landed part-way through a beta.
                "app_build": entry.app_build,
                # When the device was paired, re-keyed or last sent its app
                # version (`last_provision`), as ISO 8601. The panel's This
                # watch card shows it. Null when the store never had one.
                "last_provision": (
                    entry.last_provision.isoformat()
                    if entry.last_provision is not None
                    else None
                ),
                "screen_size": entry.screen_size,
                # The machine, as an Apple app reports it ("Watch7,12"). The
                # panel has the names. Null until the app has said.
                "model": entry.model,
                "complication_count": len(store.list(device_id)),
                "token": store.owner_token(device_id),
                # Null when this watch has never reported an applied token:
                # its app predates custom complications, or it has not opened
                # this home yet. Either way nothing sent here reaches it.
                "applied_token": store.applied_token(device_id),
                # False while the watch takes its watch settings and
                # notification style from another home, its main house
                # (`_note_main_house`). True for a phone and for every watch
                # that never said otherwise.
                "main_house": entry.main_house,
                # Whether this iPhone's app shows its own pages (it has polled
                # as itself, `note_phone_pages`). The panel offers a phone for
                # pages only then. False for a watch.
                "phone_pages": entry.phone_pages,
                # Whether an iPhone may still move this watch's setup here:
                # the one rule that also refuses the watch's own seed
                # (`may_await_move`). The panel then waits for that move
                # rather than offering to start a fresh record over it.
                # False for a phone.
                "has_iphone": secret_store.may_await_move(device_id),
                # Whether the iPhone that paired this watch already runs an
                # app that moves (it polled as itself). The panel then never
                # says to update it, whatever the wait says. False for a phone.
                "owner_iphone_moves": secret_store.owner_iphone_moves(device_id),
                # Whether another iPhone of this watch's user runs such an
                # app: the same iPhone paired again, most often. Only words
                # read it. False for a phone.
                "another_iphone_moves": secret_store.another_iphone_moves(device_id),
                # A watch from before the setup move, which holds a setup of
                # its own that Home Assistant may not have seen. The panel
                # asks before a first Save replaces it. False for a phone.
                "holds_old_setup": entry.holds_old_setup,
                # The wait has ended, that watch has not polled since, and Home
                # Assistant still lacks a record its Devices tab lists, so its
                # own setup may still come. Only words and an ask follow.
                "seed_pending": _seed_still_due(domain_data, secret_store, device_id),
                # That watch has polled, within the last minutes, so its seed
                # may still be landing. After that a kind with no record has
                # nothing coming. Only words and an ask follow.
                "seed_may_land": secret_store.seed_may_land(device_id),
                # The watch said it runs only the standard settings.
                "standard_settings": entry.standard_settings,
                # The Home Assistant user this device belongs to, through its
                # paired iPhone for a watch whose own key was never bound.
                "user_id": entry.user_id
                or (paired_entry.user_id if paired_entry is not None else None),
                # Its own key's user was deleted in Home Assistant.
                "user_gone": entry.user_id is not None and entry.user_id in gone_users,
                "polling": bool(not phone and coordinator and coordinator.is_polling(device_id)),
                "last_seen_seconds": None if seen_seconds is None else round(seen_seconds),
                "pending_changes": store.pending_changes(device_id),
                "is_orphan": False,
            }
        )
    # An owner whose watch entry was removed still has records; list it so
    # the data is reachable rather than orphaned. `is_orphan` is what the
    # panel offers the Move action on, so it says so rather than making the
    # browser infer it from a missing name.
    for owner in store.owners():
        # An orphan is nobody's device any more, so only an administrator
        # sees it (and may move its designs).
        if owner in seen or store.is_empty(owner) or not listed(owner):
            continue
        owners.append(
            {
                "owner_watch_id": owner,
                # Null rather than "watch": the entry that would have said is
                # the one that went missing, and a guess here would send the
                # panel's shape list and gate down the wrong branch.
                "device_kind": None,
                "platform": None,
                "device_name": None,
                "paired_iphone_name": None,
                "paired_iphone_id": None,
                "app_version": None,
                "app_build": None,
                "screen_size": None,
                "complication_count": len(store.list(owner)),
                "token": store.owner_token(owner),
                "applied_token": store.applied_token(owner),
                "is_orphan": True,
            }
        )
    # Watches first, then phones, each block by name. An orphan sorts with the
    # watches, which is where it has always sorted; its records were a watch's
    # until the entry disappeared.
    owners.sort(
        key=lambda o: (
            o["device_kind"] == DEVICE_KIND_IPHONE,
            o["device_name"] or "",
            o["owner_watch_id"],
        )
    )
    # The Library, always, after every device. Appended rather than sorted in
    # because its place in the list is fixed: it is not a device, so it belongs
    # under them rather than among them, and a home with no devices at all
    # still gets it. Nothing polls it and nothing is pushed to it, so the
    # fields that describe a device's link to this server are all null and
    # `applied_token` is None rather than the token: there is no device to
    # apply anything.
    owners.append(
        {
            "owner_watch_id": LIBRARY_OWNER_ID,
            "device_kind": DEVICE_KIND_LIBRARY,
            "platform": None,
            "device_name": "Library",
            "paired_iphone_name": None,
            "paired_iphone_id": None,
            "app_version": None,
            "app_build": None,
            "screen_size": None,
            "complication_count": len(store.list(LIBRARY_OWNER_ID)),
            "token": store.owner_token(LIBRARY_OWNER_ID),
            "applied_token": None,
            "is_orphan": False,
        }
    )
    connection.send_result(
        msg["id"],
        {
            "owners": owners,
            "max_schema_version": COMPLICATION_MAX_SCHEMA_VERSION,
            "token": store.token,
            "capabilities": list(getattr(coordinator, "capabilities", None) or []),
            # The platforms of every paired device, whoever asks: a person who
            # is not an administrator gets only their own rows, and the
            # panel's general copy says phone and watch once any Android
            # device is paired here (`device_platform.paired_platforms`).
            "paired_platforms": paired_platforms(entries),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_FORGET,
        vol.Required("watch_id"): str,
        vol.Optional("force", default=False): bool,
    }
)
@callback
def ws_forget_device(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Drop one provisioned device from the widget secret store.

    The same teardown ``async_remove_config_entry_device`` performs when an
    admin deletes the device from HA's UI, reachable without a device
    registry entry to click on. That matters for anything that provisions an
    id and then wants it gone again: the HTTP test suite registers throwaway
    identities on every run, and without this each run left an entry behind
    that the ``owners`` list then offered as a real watch.

    A device that still holds a push token or a live complication is refused
    with ``in_use`` unless ``force`` is set, so a mistyped id cannot silently
    unregister somebody's watch. Removal is not reversible: the device has to
    re-provision, which the app does on its next foreground identity check,
    and its designs move to the Library (Unassigned in the panel) rather than
    being erased with it (see ``ComplicationStore.release_owner``).

    The Library is refused by the same check every other id goes through: it
    has no entry in the secret store, so it answers ``not_found``, which is
    the true thing to say about an owner that was never a device. ``force``
    does not get past it either, since the entry is looked up first.

    A non-administrator may forget only their own device; any other id is
    refused ``unauthorized`` before it is looked up.
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return

    watch_id = msg["watch_id"]
    if not require_owner(hass, connection, msg, watch_id):
        return
    if domain_data.widget_secret_store.get(watch_id) is None:
        connection.send_error(
            msg["id"], "not_found", f"no registered device with id {watch_id}"
        )
        return

    if not msg["force"]:
        blockers: list[str] = []
        if domain_data.notification_store.get_entries(watch_id):
            blockers.append("a registered push token")
        if not domain_data.complication_store.is_empty(watch_id):
            blockers.append("live complications")
        if blockers:
            connection.send_error(
                msg["id"],
                "in_use",
                f"{watch_id} still has {' and '.join(blockers)}; "
                "pass force to remove it anyway",
            )
            return

    # Close its live session first, as the removal from HA's device page
    # does: the parked poll ends without a body (the watch config forget
    # below would otherwise wake it into one more reply), and no session
    # listener can re-add its entities, and with them a device with no
    # secret, once the registry device goes below.
    domain_data.coordinator.drop_session(watch_id)
    # Its camera streams end too, and any stream token it has not used yet
    # stops working, as on the removal from HA's device page.
    domain_data.camera_stream_coordinator.close_device(watch_id)
    # A forgotten iPhone ends the wait of the watches that named it.
    for released in domain_data.widget_secret_store.remove(watch_id):
        domain_data.coordinator.wake_watch(released)
    domain_data.notification_store.remove(watch_id)
    # Its designs move to the Library and everything else it held (presets,
    # pages, occupied slots, the applied token) goes. A complication is its
    # own thing, linked to devices; the device leaving only breaks the link.
    had_records = bool(domain_data.complication_store.list(watch_id, include_deleted=True))
    moved = domain_data.complication_store.release_owner(
        watch_id, updated_by=f"forget:{watch_id}"
    )
    # The watch config (its pages, in step 1) belongs to the device alone, so
    # unlike a design it has nowhere to move to and is deleted.
    watch_config_removed = domain_data.watch_config_store.forget_owner(watch_id)
    # So is the voice list it reported, which describes that watch alone.
    voices_store = getattr(domain_data, "watch_voices_store", None)
    if voices_store is not None:
        voices_store.forget(watch_id)
    # And the logs it sent.
    logs_store = getattr(domain_data, "watch_logs_store", None)
    if logs_store is not None:
        logs_store.forget(watch_id)
    # The home's HTTP action library stays; the device's marks on it go.
    http_actions_store = getattr(domain_data, "http_actions_store", None)
    if http_actions_store is not None:
        http_actions_store.forget(watch_id)
    # Its Tell me when alerts go when they belong to no user; a user's alerts
    # stay and reach that person's other devices.
    tell_me_when = getattr(domain_data, "tell_me_when", None)
    if tell_me_when is not None:
        tell_me_when.async_drop_owner(watch_id)
    # And who used it.
    who = getattr(domain_data, "who", None)
    if who is not None:
        hass.async_create_task(who.drop_device(watch_id))

    # Removing the store entry strips the device's entities on the next
    # listener pass, but the device registry record itself would linger as an
    # empty shell until a restart pruned it. Drop it here so the UI matches
    # the store, exactly as the UI-initiated removal leaves things.
    device_registry = dr.async_get(hass)
    device = find_paired_device(device_registry, watch_id)
    if device is not None:
        device_registry.async_remove_device(device.id)

    _LOGGER.info("Forgot device watch_id=%s (force=%s)", watch_id, msg["force"])
    connection.send_result(
        msg["id"],
        {
            "ok": True,
            "watch_id": watch_id,
            "device_removed": device is not None,
            "complications_removed": had_records,
            "complications_moved_to_library": moved,
            "watch_config_removed": watch_config_removed,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_END_MOVE_WAIT,
        vol.Required("watch_id"): str,
    }
)
@callback
def ws_end_move_wait(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The panel's "Use what is on the watch": stop waiting for this watch's
    iPhone, which a person says is gone.

    Writes no record. The next delta reply says ``may_await_move: false``, and
    the watch then seeds its own copy, so this wakes its parked poll. A watch
    with no parked poll hears on its next one. The panel's wait lines read
    ``has_iphone``, false from now on. Repeating it changes nothing. A phone's
    move that does come later still lands for any kind that has no record.

    ``not_found`` for an id that is not a paired watch. The owner check is the
    one ``devices/rename`` makes. Result: ``{ok, watch_id, changed, polling}``,
    with ``polling`` whether the watch holds a poll here now.
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    watch_id = msg["watch_id"]
    if not require_owner(hass, connection, msg, watch_id):
        return
    changed = domain_data.widget_secret_store.end_move_wait(watch_id)
    if changed is None:
        connection.send_error(
            msg["id"], "not_found", f"no paired watch with id {watch_id}"
        )
        return
    coordinator = domain_data.coordinator
    polling = coordinator.is_polling(watch_id)
    coordinator.wake_watch(watch_id)
    connection.send_result(
        msg["id"],
        {"ok": True, "watch_id": watch_id, "changed": changed, "polling": polling},
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_RENAME,
        vol.Required("watch_id"): str,
        vol.Required("name"): vol.Any(str, None),
    }
)
@callback
def ws_rename_device(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Give one device the name Home Assistant shows for it.

    The same rename as on the device's page in Settings, Devices: it sets
    the registry's ``name_by_user``, so every list in Home Assistant and the
    ``owners`` reply show it. ``null`` (or a blank name) drops the rename,
    and the name the device reports shows again.

    This exists because Home Assistant core keeps
    ``config/device_registry/update`` to administrators, and a household
    member should still be able to name their own watch. So the panel calls
    this instead, and the owner check is what stands in for the admin one: a
    non-administrator may rename only a device paired to them.

    Result: {"ok": true, "watch_id", "name"} with ``name`` as stored (null
    when the rename was dropped).
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return

    watch_id = msg["watch_id"]
    if not require_owner(hass, connection, msg, watch_id):
        return
    if domain_data.widget_secret_store.get(watch_id) is None:
        connection.send_error(
            msg["id"], "not_found", f"no registered device with id {watch_id}"
        )
        return

    name = msg["name"]
    if name is not None:
        name = name.strip() or None
    if name is not None and len(name) > _RENAME_MAX_CHARS:
        connection.send_error(
            msg["id"], "invalid_name", f"a name is at most {_RENAME_MAX_CHARS} characters"
        )
        return

    device_registry = dr.async_get(hass)
    device = find_paired_device(device_registry, watch_id)
    if device is None:
        connection.send_error(
            msg["id"], "not_found", "Home Assistant has no device entry for it"
        )
        return
    device_registry.async_update_device(device.id, name_by_user=name)
    _LOGGER.info("Renamed device watch_id=%s name=%r", watch_id, name)
    connection.send_result(msg["id"], {"ok": True, "watch_id": watch_id, "name": name})


def _addresses_result(watch_id: str, found: tuple[Any, Any]) -> dict[str, Any]:
    """The panel's view of a device's addresses: the record the device gets
    from ``addresses_get``, with what Home Assistant detects beside it."""
    record, detected = found
    return {**record.as_wire(), "watch_id": watch_id, "detected": detected.as_dict()}


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_ADDRESSES,
        vol.Required("watch_id"): str,
    }
)
@callback
def ws_device_addresses(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """One device's home network and internet address (watch_addresses.py).

    Result: {"ok": true, "watch_id", "local_url", "remote_url",
    "local_source", "remote_source", "hash", "detected": {"internal",
    "external", "cloud"}}. The device is a watch or an iPhone. Each
    ``*_url`` is the address the device uses and
    each ``*_source`` is ``auto``, ``set`` or ``none``; ``detected`` is what
    Home Assistant's Settings, System, Network give, which an ``auto`` slot
    follows. A non-administrator may read only a device paired to them.
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    watch_id = msg["watch_id"]
    if not require_owner(hass, connection, msg, watch_id):
        return
    found = device_addresses(hass, domain_data.widget_secret_store, watch_id)
    if found is None:
        connection.send_error(
            msg["id"], "not_found", f"no registered device with id {watch_id}"
        )
        return
    connection.send_result(msg["id"], _addresses_result(watch_id, found))


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SET_ADDRESSES,
        vol.Required("watch_id"): str,
        vol.Optional("local_url"): vol.Any(str, None),
        vol.Optional("remote_url"): vol.Any(str, None),
    }
)
@callback
def ws_set_device_addresses(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Set one device's addresses, as the watch's ``addresses_set`` does.

    ``local_url`` and ``remote_url`` each: left out to keep it, a non-empty
    string for that address, ``""`` for none, null for automatic. A value
    that is not an http or https address with a host and no path is refused
    ``invalid_url`` (the message names the field) and nothing changes. A
    change moves the record's hash and wakes the device's poll, so the
    watch or iPhone picks it up at once. Result: as for ``devices/addresses``. The owner
    check is the one ``devices/rename`` makes.
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    watch_id = msg["watch_id"]
    if not require_owner(hass, connection, msg, watch_id):
        return
    payload = {key: msg[key] for key in ("local_url", "remote_url") if key in msg}
    try:
        found = update_device_addresses(
            hass,
            domain_data.widget_secret_store,
            getattr(domain_data, "coordinator", None),
            watch_id,
            payload,
        )
    except InvalidAddressError as err:
        connection.send_error(
            msg["id"],
            INVALID_URL_ERROR,
            f"{err.field} must be an http:// or https:// address with no path",
        )
        return
    if found is None:
        connection.send_error(
            msg["id"], "not_found", f"no registered device with id {watch_id}"
        )
        return
    connection.send_result(msg["id"], _addresses_result(watch_id, found))


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIST,
        vol.Required("owner_watch_id"): str,
        vol.Optional("include_deleted", default=False): bool,
    }
)
@callback
def ws_list(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_watch_id"]
    if not require_owner(hass, connection, msg, owner):
        return
    domain_data = hass.data.get(DOMAIN)
    coordinator = domain_data.coordinator if domain_data is not None else None
    records = store.list(owner, include_deleted=msg["include_deleted"])
    previews = _previews(hass)
    polling, last_poll_seconds = _poll_state(hass, coordinator, owner)
    connection.send_result(
        msg["id"],
        {
            "owner_watch_id": owner,
            "token": store.owner_token(owner),
            # The token the watch last said it applied. Equal to `token`
            # means everything here is on the wrist ("Send to watch" is
            # green); a lower number means not yet; null means this watch has
            # never acked at all, so there is nothing here to wake.
            "applied_token": store.applied_token(owner),
            # How many designs its next pull will bring; null before its
            # first ack. The chip says "2 changes waiting" with it.
            "pending_changes": store.pending_changes(owner),
            # Whether this watch holds a long-poll on this server right now,
            # which is the only way a save can reach it without the user
            # tapping Sync now on the watch. False for an iPhone owner
            # (`_poll_state`).
            "polling": polling,
            # Seconds since the watch last polled, or null when it has not
            # polled since this server started. "On watch" is true forever
            # once the tokens match, so this is what stops a green tick from
            # implying a watch that went flat two hours ago is still listening.
            "last_poll_seconds": last_poll_seconds,
            "max_schema_version": COMPLICATION_MAX_SCHEMA_VERSION,
            # iPhone presets on this watch (slot + name, its last sync
            # report). The panel's auto-assigner must skip these slots (a
            # custom written under a preset is masked at render time) and
            # lists the presets by name as locked rows.
            "presets": store.presets(owner),
            # Every slot something other than this server's records holds:
            # the presets above plus customs on another home, each with a
            # kind and a home name. The panel lists them as locked rows and
            # its auto-assigner skips them all.
            "occupied": store.occupied(owner),
            # Watch-app pages (id + name, watch order), for the "Open the
            # page" tap-action picker.
            "pages": store.pages(owner),
            "records": [r.as_dict() for r in records],
            # The Browse card picture of each record that has a current one,
            # by record id: which shape on which device, and the size it was
            # drawn at. The bytes come from preview_get. Beside the records
            # rather than inside them, since a record is the sync shape every
            # replica reads.
            "previews": previews.previews_for(owner, records) if previews else {},
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_GET,
        vol.Required("owner_watch_id"): str,
        vol.Required("complication_id"): str,
    }
)
@callback
def ws_get(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    record = store.get(msg["owner_watch_id"], msg["complication_id"].upper())
    if record is None:
        connection.send_error(msg["id"], "not_found", "no such complication")
        return
    connection.send_result(msg["id"], {"record": record.as_dict()})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SAVE,
        vol.Required("owner_watch_id"): str,
        vol.Required("document"): dict,
        vol.Optional("base_revision"): vol.Any(int, None),
    }
)
@callback
def ws_save(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    user = connection.user
    updated_by = f"ha-panel:{user.name or user.id}" if user else "ha-panel"
    try:
        record = store.save(
            msg["owner_watch_id"],
            msg["document"],
            base_revision=msg.get("base_revision"),
            updated_by=updated_by,
        )
    except ComplicationStoreError as err:
        _send_store_error(connection, msg["id"], err)
        return
    connection.send_result(msg["id"], {"ok": True, "record": record.as_dict()})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_DELETE,
        vol.Required("owner_watch_id"): str,
        vol.Required("complication_id"): str,
        vol.Optional("base_revision"): vol.Any(int, None),
    }
)
@callback
def ws_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    user = connection.user
    updated_by = f"ha-panel:{user.name or user.id}" if user else "ha-panel"
    try:
        record = store.delete(
            msg["owner_watch_id"],
            msg["complication_id"],
            base_revision=msg.get("base_revision"),
            updated_by=updated_by,
        )
    except ComplicationStoreError as err:
        _send_store_error(connection, msg["id"], err)
        return
    previews = _previews(hass)
    if previews is not None:
        hass.async_create_task(previews.async_remove(record.owner_watch_id, record.id))
    connection.send_result(msg["id"], {"ok": True, "record": record.as_dict()})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SAVE_HISTORY,
        vol.Required("owner_watch_id"): str,
        vol.Required("complication_id"): str,
    }
)
@callback
def ws_save_history(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Past revisions of one record, newest first, with no document bodies.

    The bodies are what makes a history expensive to send, and the list only
    needs enough to tell two entries apart. The preview fetches one at a time
    through ``history_get``.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_watch_id"]
    if not require_owner(hass, connection, msg, owner):
        return
    record_id = msg["complication_id"].upper()
    record = store.get(owner, record_id)
    if record is None:
        connection.send_error(msg["id"], "not_found", "no such complication")
        return
    connection.send_result(
        msg["id"],
        {
            "owner_watch_id": owner,
            "complication_id": record_id,
            # The revision the record is on now. It is not in `entries`: it is
            # what the editor already has open.
            "revision": record.revision,
            "entries": [entry.summary() for entry in store.history(owner, record_id)],
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SAVE_HISTORY_GET,
        vol.Required("owner_watch_id"): str,
        vol.Required("complication_id"): str,
        vol.Required("revision"): int,
    }
)
@callback
def ws_save_history_get(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """One past revision's document, for the history dialog's preview."""
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    entry = store.history_entry(
        msg["owner_watch_id"], msg["complication_id"].upper(), msg["revision"]
    )
    if entry is None:
        connection.send_error(msg["id"], "not_found", "no such revision")
        return
    connection.send_result(
        msg["id"], {"entry": {**entry.summary(), "document": entry.document}}
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SAVE_HISTORY_RESTORE,
        vol.Required("owner_watch_id"): str,
        vol.Required("complication_id"): str,
        vol.Required("revision"): int,
        vol.Optional("base_revision"): vol.Any(int, None),
    }
)
@callback
def ws_save_history_restore(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Put a past revision back, as a new one.

    Nothing rewinds: the old body is saved through the ordinary ``save`` path
    on top of the record's current revision, so the restore is a revision of
    its own and the revision it replaced becomes the newest history entry.
    Undoing a restore is then just another restore.

    ``base_revision`` is optional and defaults to whatever the record is on.
    A panel that sends the revision it has open gets the usual conflict reply
    when someone else saved first.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_watch_id"]
    if not require_owner(hass, connection, msg, owner):
        return
    record_id = msg["complication_id"].upper()
    current = store.get(owner, record_id)
    if current is None:
        connection.send_error(msg["id"], "not_found", "no such complication")
        return
    entry = store.history_entry(owner, record_id, msg["revision"])
    if entry is None:
        connection.send_error(msg["id"], "not_found", "no such revision")
        return
    base_revision = msg.get("base_revision")
    if base_revision is None:
        base_revision = current.revision
    user = connection.user
    updated_by = f"ha-panel:{user.name or user.id}" if user else "ha-panel"
    try:
        record = store.save(
            owner,
            # The stored entry must survive a save that mutates what it is
            # handed, so the restore works on a copy of it.
            deepcopy(entry.document),
            base_revision=base_revision,
            updated_by=updated_by,
        )
    except ComplicationStoreError as err:
        _send_store_error(connection, msg["id"], err)
        return
    connection.send_result(
        msg["id"],
        {"ok": True, "record": record.as_dict(), "restored_revision": entry.revision},
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SUBSCRIBE,
        vol.Optional("owner_watch_id"): str,
    }
)
@callback
def ws_subscribe(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Push every commit (save, delete, restore) and every watch ack to the
    panel as an event.

    Lets a second tab or a second admin see that the record they hold is now
    stale before they try to save it, and lets "Send to watch" go green the
    moment the watch reports the token it applied (``record`` is null on
    those, ``applied_token`` carries the news). Optional owner filter.

    A named owner must be one the caller may manage, or the subscribe is
    refused ``unauthorized``. With no filter an administrator hears every
    owner and anyone else only the owners they may manage, asked on each
    event so a device paired to them later is heard too.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner_filter = msg.get("owner_watch_id")
    if owner_filter is not None and not require_owner(hass, connection, msg, owner_filter):
        return
    admin = is_admin(connection)

    @callback
    def _on_change(change: ComplicationChange) -> None:
        if owner_filter is not None and change.owner_watch_id != owner_filter:
            return
        if (
            owner_filter is None
            and not admin
            and not may_manage_owner(hass, connection, change.owner_watch_id)
        ):
            return
        connection.send_message(
            websocket_api.event_message(
                msg["id"],
                {
                    "owner_watch_id": change.owner_watch_id,
                    "token": change.token,
                    "record": change.record.as_dict() if change.record else None,
                    "applied_token": change.applied_token,
                },
            )
        )

    # Through the relay, not the store: a config entry reload replaces the
    # store but keeps this subscription open (see listener_relay.py).
    relay = listener_relay(hass, COMPLICATIONS)
    relay.follow(store)
    connection.subscriptions[msg["id"]] = relay.add_listener(_on_change)
    connection.send_result(msg["id"], {"token": store.token})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_OWNER_SUBSCRIBE,
        vol.Required("owner_id"): str,
    }
)
@callback
def ws_owner_subscribe(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Tell an open iPhone app the moment its complications change.

    The phone parks no long poll, and a silent push is rationed by iOS and
    can arrive late or not at all. While the app is open it already holds a
    WebSocket to HA, so this rides on it: every commit for the named owner
    sends ``{"token": n}``, and the app answers with its normal signed pull.

    The watch's own acks are left out (they carry no record and nothing to
    pull), and so is every other owner. A forget is sent, with token 0, so a
    phone that was forgotten while open blanks its widgets straight away.
    The result carries the owner's current token, so a commit that landed
    while the socket was down is caught at subscribe time too.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_id"]
    if not may_follow_owner(hass, connection, owner):
        connection.send_error(
            msg["id"], "unauthorized", "not a device paired to this user"
        )
        return

    @callback
    def _on_change(change: ComplicationChange) -> None:
        if change.owner_watch_id != owner or change.applied_token is not None:
            return
        connection.send_message(
            websocket_api.event_message(msg["id"], {"token": change.token})
        )

    # Through the relay, as in ws_subscribe, so a reload does not end it.
    relay = listener_relay(hass, COMPLICATIONS)
    relay.follow(store)
    connection.subscriptions[msg["id"]] = relay.add_listener(_on_change)
    connection.send_result(msg["id"], {"token": store.owner_token(owner)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_WATCH_STATUS,
        vol.Required("owner_watch_id"): str,
    }
)
@callback
def ws_watch_status(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Just the owner's reachability, for the panel's header chip.

    The panel used to learn this only from a list reply, and a list arrives on
    a change or a save. Nothing fires when a watch simply stops polling or
    starts again, so a chip opened next to a watch on the wrist kept saying so
    for as long as the tab stayed open. This is the same few fields without
    the records, cheap enough to ask for on a timer.

    ``last_sync_seconds`` is the phone's answer to ``last_poll_seconds``. For
    an iPhone owner ``polling`` is always false and ``last_poll_seconds``
    always null (`_poll_state`), even while the phone holds a long poll for
    its own pages: its complications never ride it. What reaches a phone is a
    background push instead: ``push_available`` says whether this server holds
    a token to send one to, and ``last_push_seconds`` says how long ago it last
    tried. Both are false and null for a watch owner, which is woken rather
    than pushed.
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_watch_id"]
    if not require_owner(hass, connection, msg, owner):
        return
    coordinator = domain_data.coordinator
    store = domain_data.complication_store
    push = domain_data.complication_push
    polling, last_poll_seconds = _poll_state(hass, coordinator, owner)
    connection.send_result(
        msg["id"],
        {
            "polling": polling,
            "last_poll_seconds": last_poll_seconds,
            "last_sync_seconds": store.seconds_since_sync(owner),
            "token": store.owner_token(owner),
            "applied_token": store.applied_token(owner),
            "pending_changes": store.pending_changes(owner),
            # Whether a save to this owner can reach a phone at all: an iPhone
            # owner this server holds an APNs token for. False for every watch,
            # and false for a phone that has never registered one, which is
            # what the panel turns into "open the app on it once".
            "push_available": push is not None and push.push_available(owner),
            # Seconds since the last push attempt for this owner, this HA run.
            # Null when there has been none; the stamp is in memory with the
            # rate limit it feeds.
            "last_push_seconds": push.seconds_since_push(owner) if push else None,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_NUDGE,
        vol.Required("owner_watch_id"): str,
    }
)
@callback
def ws_nudge(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The panel's "Send to watch" and its "Refresh now" for a phone.

    For a watch this wakes the parked long-poll so the watch is handed the
    current token again. Changes nothing in the store: a watch that already
    applied the current token gets nothing from it, and the ack that turns the
    button green arrives on the watch's next poll request either way.
    ``polling`` is whether there was a poll to wake at all.

    For an iPhone owner there is no poll to wake, so this sends the background
    push instead, at once, past both of the timers a save goes through. A
    phone may hold a long poll for its own pages (``phone_pages``), which
    the wake answers like any other, but its complications never ride it, so
    ``polling`` is false for a phone all the same (`_poll_state`).
    ``pushed`` is whether one was dispatched and ``push_available`` whether
    this server holds a token to dispatch it to; both are false for a watch.
    Nothing here waits for the phone. The relay answers later and the phone
    acks later still, on the pull the push asks it to make, which is the same
    ack the panel already watches for.

    An owner that can be neither woken nor pushed is answered, not refused:
    false in every flag and nothing done. That covers a watch out of range and
    a phone that has not registered a token yet.
    """
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_watch_id"]
    if not require_owner(hass, connection, msg, owner):
        return
    coordinator = domain_data.coordinator
    polling, last_poll_seconds = _poll_state(hass, coordinator, owner)
    coordinator.wake_watch(owner, renotify=True)
    push = domain_data.complication_push
    push_available = push is not None and push.push_available(owner)
    connection.send_result(
        msg["id"],
        {
            "polling": polling,
            "last_poll_seconds": last_poll_seconds,
            "token": domain_data.complication_store.owner_token(owner),
            "applied_token": domain_data.complication_store.applied_token(owner),
            "pending_changes": domain_data.complication_store.pending_changes(owner),
            "pushed": push.push_now(owner, "refresh") if push_available else False,
            "push_available": push_available,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_MOVE_OWNER,
        vol.Required("source_owner_watch_id"): str,
        vol.Required("target_owner_watch_id"): str,
    }
)
@callback
def ws_move_owner(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Hand one watch's complications to another watch.

    Reinstalling the watch app can change the id the watch signs with, which
    leaves its complications under an owner no device answers for. ``owners``
    lists such an owner as an orphan; this is the only way to get its records
    back onto a watch, because Restore cannot help once the reinstall has
    wiped the watch's own copies.

    The target must be a registered device. ``owners`` and setup both run the
    orphan sweep, which moves the designs of any owner the secret store does
    not know into the Library and tombstones them there. A move to a watch
    that has not paired yet would therefore be undone on the panel's next
    list, and the watch would pair to find only tombstones. The panel only
    offers registered devices, and a watch that has not paired yet can be
    given its designs once it has. The Library is no target either: it has no
    entry, and this command is about putting designs back on a device.

    Both sides must be owners the caller may manage. For anyone but an
    administrator that means from their own device or the Library to their
    own device; an orphan is nobody's, so only an administrator moves one.

    A move onto an iPhone whose watch config the phone may not hold is
    refused whole with ``not_for_iphone`` before anything moves
    (``WatchConfigStore.check_move_owner``).

    The pages only an iPad has stay in the library when the target is none.
    The result then has ``ipad_pages_stayed``, how many.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(
        hass, connection, msg, msg["source_owner_watch_id"], msg["target_owner_watch_id"]
    ):
        return
    user = connection.user
    updated_by = f"ha-panel:{user.name or user.id}" if user else "ha-panel"
    target = msg["target_owner_watch_id"]
    if hass.data[DOMAIN].widget_secret_store.get(target) is None:
        connection.send_error(
            msg["id"],
            "not_found",
            f"{target} is not a registered device; pair it first, then move",
        )
        return
    watch_config_store = hass.data[DOMAIN].watch_config_store
    # A config an iPhone may not hold (phone pages: a kind or a setting that
    # is the watch's alone) refuses the whole move before any design moves,
    # so a move onto a phone is never split into designs that moved and a
    # config that stayed behind.
    try:
        watch_config_store.check_move_owner(msg["source_owner_watch_id"], target)
    except WatchConfigPhoneKindError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    try:
        records = store.move_owner(
            msg["source_owner_watch_id"], target, updated_by=updated_by
        )
    except ComplicationStoreError as err:
        _send_store_error(connection, msg["id"], err)
        return
    # The watch's config follows its designs onto the new id. Only after the
    # designs moved, so a refused move leaves both owners as they were. A
    # config that cannot be carried (an unreadable file on either side) is
    # logged rather than failing a move that has already been committed.
    watch_config_moved: list[str] = []
    ipad_pages_stayed = watch_config_store.ipad_pages_staying(msg["source_owner_watch_id"], target)
    try:
        watch_config_moved = watch_config_store.move_owner(
            msg["source_owner_watch_id"],
            target,
            updated_by=updated_by,
            may_take=lambda owners: may_take_item(hass, connection, owners),
        )
    except WatchConfigStoreError as err:
        ipad_pages_stayed = 0
        _LOGGER.warning(
            "Moved complications from %s to %s but not the watch config: %s",
            msg["source_owner_watch_id"],
            target,
            err.message,
        )
    connection.send_result(
        msg["id"],
        {
            "records": [record.as_dict() for record in records],
            "token": store.owner_token(target),
            "watch_config_moved": watch_config_moved,
            **({"ipad_pages_stayed": ipad_pages_stayed} if ipad_pages_stayed else {}),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_RENDER,
        vol.Required("templates"): {str: str},
    }
)
@websocket_api.async_response
async def ws_render_values(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Render a batch of Jinja templates for the preview.

    The browser resolves plain entity states from ``hass.states`` itself; only
    Jinja needs the server, because the browser must not reimplement Home
    Assistant's template engine. Each key resolves independently so one bad
    template does not blank the whole preview: ``{key: {ok, value}}`` or
    ``{key: {ok: false, error}}``. Renders exactly as the watch's signed
    ``template`` op does, ``parse_result`` included, and flattens the native
    result to text the way the watch's decoder does (``bundle_ops``'s
    ``template_text``, which ``op=bundle`` uses too), so the browser and the
    wrist read one string rather than two formattings of one render.

    The renders run under ``template_guard``'s limits, off the event loop and
    charged to this user's previews, apart from the budget their devices use. A
    template stopped by one of them is that key's error. A render refused for
    now says nothing about the template, and carries ``refused`` so the panel
    keeps what it had.
    """
    results: dict[str, dict[str, Any]] = {}
    keys: list[str] = []
    sources: list[str] = []
    jobs: list[Callable[[], Any]] = []
    for key, template_str in msg["templates"].items():
        if not template_str.strip():
            results[key] = {"ok": False, "error": "empty template"}
        elif len(template_str) > MAX_TEMPLATE_CHARS:
            results[key] = {"ok": False, "error": template_too_long_text()}
        elif len(keys) >= RENDER_VALUES_MAX_KEYS:
            results[key] = {
                "ok": False,
                "error": f"A preview renders at most {RENDER_VALUES_MAX_KEYS} templates at once",
            }
        else:
            keys.append(key)
            sources.append(template_str)
            jobs.append(functools.partial(_render_native, hass, template_str))
    caller = preview_caller_for(getattr(connection.user, "id", None))
    outcomes = await async_guarded_jobs(caller, jobs, keys=sources)
    for key, outcome in zip(keys, outcomes):
        if outcome.ok:
            results[key] = {"ok": True, "value": _template_text(outcome.value)}
        elif outcome.refused:
            results[key] = {"ok": False, "error": outcome.error, "refused": True}
        else:
            results[key] = {"ok": False, "error": outcome.error}
    connection.send_result(msg["id"], {"results": results})


def _render_native(hass: HomeAssistant, template_str: str) -> Any:
    """One preview render. Runs in the guard's worker thread."""
    return limit_output(Template(template_str, hass)).async_render(parse_result=True)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_HISTORY,
        vol.Required("requests"): {
            str: {
                vol.Required("entity_id"): str,
                vol.Required("minutes"): int,
                vol.Required("points"): int,
                # Absent means numeric, which is what every caller before the
                # state timeline asked for.
                vol.Optional("mode"): vol.In([MODE_NUMERIC, MODE_STATES]),
                vol.Optional("gaps", default=False): bool,
                # An aggregate timeline: these entities merged into one strip.
                # Absent is the single-entity query every caller made before.
                vol.Optional("entities"): [str],
                vol.Optional("combine"): vol.In([COMBINE_ANY, COMBINE_ALL]),
            }
        },
    }
)
@websocket_api.async_response
async def ws_history_series(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Recorder history for the preview's chart layers, one series per key.

    The browser cannot answer this from ``hass.states``: a state object knows
    only the present. It could call HA's own history API and bucket the rows
    itself, but then the editor's arithmetic and the watch's would be two
    implementations of the same average, free to drift. This runs the module
    the watch's signed ``op=history`` runs, so what the preview draws is what
    the wrist draws.

    Keys are the caller's own; the reply mirrors them. Each resolves
    independently, so one entity with no recorder coverage does not blank the
    other charts: ``{key: {ok, series}}`` or ``{key: {ok: false, error}}``.

    A numeric every-reading request (``points`` 0) also gets ``readings``, the
    count found in the span, and ``averaged``, true when there were more than
    fit and the server averaged the span instead. The editor explains the
    averaging from these; the watch's signed reply never carries them.
    """
    results: dict[str, dict[str, Any]] = {}
    for key, request in msg["requests"].items():
        entity_id = request["entity_id"]
        if not entity_id:
            results[key] = {"ok": False, "error": "entity_id required"}
            continue
        try:
            fetched = await async_history_series_detail(
                hass,
                entity_id,
                request["minutes"],
                request["points"],
                mode=normalize_mode(request.get("mode")),
                gaps=request["gaps"],
                # An aggregate timeline merges these into one strip; the cap
                # above twenty comes back as this key's own error rather than
                # blanking the other layers' series.
                entities=request.get("entities"),
                combine=normalize_combine(request.get("combine")),
            )
        except HistorySeriesError as err:
            results[key] = {"ok": False, "error": str(err)}
            continue
        result: dict[str, Any] = {"ok": True, "series": fetched.series}
        if fetched.readings is not None:
            result["readings"] = fetched.readings
            result["averaged"] = bool(fetched.averaged)
        results[key] = result
    connection.send_result(msg["id"], {"results": results})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_STATISTICS,
        vol.Required("requests"): {
            str: {
                vol.Required("entity_id"): str,
                vol.Required("minutes"): int,
                vol.Required("period"): vol.In(list(PERIODS)),
                vol.Required("type"): vol.In(list(STAT_TYPES)),
                vol.Optional("gaps", default=False): bool,
            }
        },
    }
)
@websocket_api.async_response
async def ws_statistics_series(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Long-term statistics for the preview's chart layers, one series per key.

    The sibling of ``history_series`` and the same bargain: the browser runs
    the module the watch's signed ``op=statistics`` runs, so the editor's
    hourly energy bars and the wrist's are one implementation rather than two
    that are free to drift.

    ``period`` and ``type`` are validated here rather than normalised,
    because the panel writes them from its own fixed pickers; a spelling this
    module does not serve is a panel bug worth seeing. The watch's op is the
    forgiving side, since it replays whatever a stored document holds.

    Keys are the caller's own; the reply mirrors them. Each resolves
    independently, so one entity with no statistics does not blank the other
    charts: ``{key: {ok, series}}`` or ``{key: {ok: false, error}}``.
    """
    results: dict[str, dict[str, Any]] = {}
    for key, request in msg["requests"].items():
        entity_id = request["entity_id"]
        if not entity_id:
            results[key] = {"ok": False, "error": "entity_id required"}
            continue
        try:
            series = await async_statistics_series(
                hass,
                entity_id,
                request["minutes"],
                request["period"],
                request["type"],
                gaps=request["gaps"],
            )
        except StatisticsSeriesError as err:
            results[key] = {"ok": False, "error": str(err)}
            continue
        results[key] = {"ok": True, "series": series}
    connection.send_result(msg["id"], {"results": results})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIST_ITEMS,
        vol.Required("requests"): {
            str: {
                # Checked in the handler rather than with `vol.In`, so a
                # source this command does not serve comes back as that one
                # key's error instead of failing the whole message.
                vol.Required("source"): str,
                vol.Optional("entities"): [str],
                vol.Optional("entity_id"): str,
                vol.Optional("hours"): int,
                vol.Optional("status"): vol.In(list(STATUSES)),
                vol.Optional("sort"): vol.In(list(SORTS)),
                vol.Optional("type"): vol.In(list(FORECAST_TYPES)),
                vol.Optional("limit"): int,
            }
        },
    }
)
@websocket_api.async_response
async def ws_list_items(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Calendar, to-do and forecast rows for the preview's list layers.

    The third sibling of ``history_series`` and ``statistics_series``, and the
    same bargain: the browser runs the module the watch's signed ``op=list``
    runs, so the rows the editor lays out are the rows the wrist draws, capped
    and sorted the same way.

    Only the three service-backed sources come through here. A list whose
    source is ``entities``, ``attribute`` or ``template`` is Jinja, and its
    items arrive with the rest of the face's rendered values through
    ``render_values``; asking for one here is a panel bug worth seeing, so it
    comes back as that key's error rather than quietly returning nothing.

    Keys are the caller's own; the reply mirrors them. Each resolves
    independently, so one calendar the user has since removed does not blank
    the other lists: ``{key: {ok, items, total}}`` or
    ``{key: {ok: false, error}}``. ``total`` is the count before the row slice,
    which is what a ``listStat total`` draws.
    """
    results: dict[str, dict[str, Any]] = {}
    for key, request in msg["requests"].items():
        try:
            fetched = await async_list_items(hass, request)
        except ListItemsError as err:
            results[key] = {"ok": False, "error": str(err)}
            continue
        except HomeAssistantError as err:
            results[key] = {"ok": False, "error": str(err)}
            continue
        results[key] = {"ok": True, "items": fetched.items, "total": fetched.total}
    connection.send_result(msg["id"], {"results": results})


# ── Card previews ──────────────────────────────────────────────────────


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_PREVIEW_SAVE,
        vol.Required("owner_watch_id"): str,
        vol.Required("complication_id"): str,
        vol.Required("revision"): int,
        # Base64 of the PNG. The socket carries JSON, and a card is small.
        vol.Required("png"): str,
        vol.Required("meta"): dict,
    }
)
@websocket_api.async_response
async def ws_preview_save(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Keep the picture of one revision of one record.

    Refused as ``stale`` when the record has moved on since the picture was
    drawn: a picture of revision 4 filed under revision 5 would show the old
    design with nothing to say so. The panel draws again from the newer one.
    """
    store = _store(hass)
    previews = _previews(hass)
    if store is None or previews is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    record = store.get(msg["owner_watch_id"], msg["complication_id"].upper())
    if record is None or record.deleted:
        connection.send_error(msg["id"], "not_found", "no such complication")
        return
    if record.revision != msg["revision"]:
        connection.send_result(
            msg["id"], {"ok": False, "error": "stale", "revision": record.revision}
        )
        return
    try:
        data = base64.b64decode(msg["png"], validate=True)
    except (binascii.Error, ValueError):
        connection.send_error(msg["id"], "invalid", "png is not base64")
        return
    try:
        preview = await previews.async_put(
            record.owner_watch_id, record.id, record.revision, data, msg["meta"]
        )
    except CardPreviewError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"ok": True, "preview": preview})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_PREVIEW_GET,
        vol.Required("owner_watch_id"): str,
        vol.Required("complication_id"): str,
        vol.Required("revision"): int,
    }
)
@websocket_api.async_response
async def ws_preview_get(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The PNG of one record's preview, as base64, if it is of that revision."""
    previews = _previews(hass)
    if previews is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_watch_id"]
    if not require_owner(hass, connection, msg, owner):
        return
    record_id = msg["complication_id"].upper()
    if previews.revision_of(owner, record_id) != msg["revision"]:
        connection.send_error(msg["id"], "not_found", "no preview of that revision")
        return
    data = await previews.async_read(owner, record_id)
    if data is None:
        connection.send_error(msg["id"], "not_found", "no preview of that revision")
        return
    connection.send_result(
        msg["id"],
        {"revision": msg["revision"], "png": base64.b64encode(data).decode("ascii")},
    )
