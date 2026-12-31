"""WebSocket commands for the panel's Watch settings view, and the phone's
watch config live line.

The panel reads a watch's stored config, saves it, and lists and restores its
history over the authenticated WebSocket the frontend already holds, the same
way the complication editor talks to ``complication_ws.py``. The devices never
read or write through these; they use the signed ``watch_config_get`` /
``watch_config_put`` ops in ``wa_v2_views.py``.

The panel is open to every signed-in user. A read hands out a watch's whole
page config, so every command that names a watch (``owner_watch_id``, or
``watch_id`` for the voice list) is allowed only for one the caller may
manage (``may_manage_owner`` in ``panel_access.py``): an administrator any
watch, anyone else a device bound to their own user. Anything else is
refused ``unauthorized`` before it is read. ``summary`` answers an
administrator about every watch and anyone else about their own.

``subscribe`` is the iPhone app's live line over its own WebSocket, so that a
panel save reaches it while it is open rather than on its next foreground.
All it is ever told is revision numbers, the same way
``complications/owner_subscribe`` tells it only tokens. The documents still
travel only over the signed get. It follows the same owner rule.

Commands:

    wrist_assistant/watch_config/get            {owner_watch_id, kind}
    wrist_assistant/watch_config/summary        {}
    wrist_assistant/watch_config/save           {owner_watch_id, kind,
                                                 base_revision, document}
    wrist_assistant/watch_config/history        {owner_watch_id, kind}
    wrist_assistant/watch_config/history_entry  {owner_watch_id, kind, revision}
    wrist_assistant/watch_config/restore        {owner_watch_id, kind, revision,
                                                 base_revision}
    wrist_assistant/watch_config/subscribe      {owner_watch_id}
    wrist_assistant/watch_voices/get            {watch_id}
    wrist_assistant/watch_pages/link            {source_id, units, targets,
                                                 kind: "voice", replace?}
    wrist_assistant/watch_pages/places          {kind?: "voice"}
    wrist_assistant/library/pick                {owner_id, kind, item_id, on? | unit?}
    wrist_assistant/library/menus/create        {unit, name, sections}
    wrist_assistant/library/menus/copy          {owner_id, unit, name}
    wrist_assistant/library/menus/rename        {item_id, name}
    wrist_assistant/library/menus/delete        {item_id}
    wrist_assistant/library/menus/clear         {owner_id, revision}
    wrist_assistant/library/delete              {kind, item_id}
    wrist_assistant/library/summary             {}
    wrist_assistant/library/item                {kind, item_id}
    wrist_assistant/library/item/save           {kind, item_id, base_revision,
                                                 document, knows_kinds?,
                                                 knows_styles?, knows_ipad?}
    wrist_assistant/library/page/edit           {item_id, edit_id,
                                                 base_revision, page?, styles?,
                                                 tiles?, add?, remove?,
                                                 knows_ipad?}
    wrist_assistant/library/subscribe           {}
    wrist_assistant/library/item/create         {kind, document, device_kind?}
    wrist_assistant/ready_page/choices          {device_kind?}
    wrist_assistant/ready_page/build            {kind, page_id, name?, area_id?,
                                                 entity_ids?, device_kind?, live?}
    wrist_assistant/library/fork_page           {item_id, owner_ids, name?}
    wrist_assistant/library/copy_to_kind        {item_id, device_kind,
                                                 with_item_ids?, name?,
                                                 owner_ids?}
    wrist_assistant/library/page/versions       {item_id}
    wrist_assistant/library/page/version        {item_id, version_id}
    wrist_assistant/library/page/restore        {item_id, version_id, knows_ipad?}
    wrist_assistant/library/looks               {}
    wrist_assistant/library/looks/save          {name?, arrange}
    wrist_assistant/library/looks/delete        {look_id}

(The item is ``item_id`` and the look ``look_id``, where the plan says ``id``:
a WebSocket message's own ``id`` is its message number.)

Pages, status pages and menus live once, in the home's library
(``library.py``), and each device picks from it; its records are built from
the library and its picks. The ``library/*`` commands tick and untick items
on devices, make, copy, rename and delete menus, delete items, list the
whole library with who picks what, and read and save one item in the
library itself (``library/item``, ``library/item/save``: an item's own
revision, compare and swap like a record save, for an item no device
picks as much as for one many do), and make a copy of a page for some of
the devices that use it (``library/fork_page``). ``library/page/edit`` changes
a page key by key instead of saving it whole, so two people can edit one page
at once, and ``library/subscribe`` tells of every change of an item, also of
one no device has. A page is for one kind of
device, a watch, an iPhone or an iPad (``device_kind``), and
``library/copy_to_kind`` makes a copy for another. An iPad has iPhone pages
beside its own. Two pages of one home can have the same page id,
one of each kind, so these commands name a page by its key in the library
(``item_id``), and say the id its devices know beside it (``page_id``). The
three ``library/looks`` commands are the home's own looks for a tile
(``looks_store.py``), named arrangements that no page depends on. Only a
watch's voice settings still link watch to watch, copy by copy (``page_links.py``): ``watch_pages/link`` and
``watch_pages/places`` serve kind ``voice`` alone and refuse pages, status
pages and menus ``invalid``. A link's refusals add ``unknown_device``,
``unit_taken`` (a target with its own phrase library, unless ``replace``)
and ``awaiting_move`` (a target watch whose iPhone may still move its own
setup here, which a link made first would leave behind).

``watch_voices/get`` is the voice list a watch reported over the signed
``watch_voices_put`` (see ``watch_voices_store.py``), for the panel's Watch
voice picker. It is not a watch config record and has no revision.

Every refusal is a WebSocket error with the store's code: ``invalid``,
``unavailable``, ``no_record``, ``conflict``, ``not_found``,
``not_for_iphone`` (a kind an iPhone may not own, saved or restored for an
iPhone, see ``WATCH_CONFIG_PHONE_KINDS``) or ``wrong_kind`` (a watch's page on
an iPhone, or the other way round), plus ``unauthorized`` for a watch
that is not the caller's (not the store's). A
conflict's
message always begins ``stored revision is <N>``, which is how the panel
learns the revision to reload at; an error carries no data besides its code
and message.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr

from .const import DOMAIN, WATCH_CONFIG_PANEL_KINDS
from .device_lookup import page_changed_by, paired_device_name
from .library import IPAD_KIND, IPHONE_KIND, new_item_id
from .listener_relay import (
    HTTP_ACTIONS_DELIVERY,
    WATCH_CONFIG,
    WATCH_CONFIG_DELIVERY,
    WATCH_LIBRARY,
    listener_relay,
)
from .looks_store import LooksStoreError
from .page_links import LINK_UNITS
from .panel_access import is_admin, may_manage_owner, may_take_item, require_owner
from .watch_config_store import (
    WatchConfigChange,
    WatchConfigDelivery,
    WatchConfigStore,
    WatchConfigStoreError,
    WatchLibraryChange,
    short_hash,
    template_budget_reply,
)

if TYPE_CHECKING:
    from .looks_store import LooksStore
    from .watch_voices_store import WatchVoicesStore

_LOGGER = logging.getLogger(__name__)

_CMD_GET = f"{DOMAIN}/watch_config/get"
_CMD_SUMMARY = f"{DOMAIN}/watch_config/summary"
_CMD_SAVE = f"{DOMAIN}/watch_config/save"
_CMD_HISTORY = f"{DOMAIN}/watch_config/history"
_CMD_HISTORY_ENTRY = f"{DOMAIN}/watch_config/history_entry"
_CMD_RESTORE = f"{DOMAIN}/watch_config/restore"
_CMD_SUBSCRIBE = f"{DOMAIN}/watch_config/subscribe"
_CMD_SUBSCRIBE_DELIVERY = f"{DOMAIN}/watch_config/subscribe_delivery"
_CMD_VOICES_GET = f"{DOMAIN}/watch_voices/get"
_CMD_PAGES_LINK = f"{DOMAIN}/watch_pages/link"
_CMD_PAGES_PLACES = f"{DOMAIN}/watch_pages/places"
_CMD_LIBRARY_PICK = f"{DOMAIN}/library/pick"
_CMD_LIBRARY_MENUS_CREATE = f"{DOMAIN}/library/menus/create"
_CMD_LIBRARY_MENUS_COPY = f"{DOMAIN}/library/menus/copy"
_CMD_LIBRARY_MENUS_RENAME = f"{DOMAIN}/library/menus/rename"
_CMD_LIBRARY_MENUS_DELETE = f"{DOMAIN}/library/menus/delete"
_CMD_LIBRARY_MENUS_CLEAR = f"{DOMAIN}/library/menus/clear"
_CMD_LIBRARY_DELETE = f"{DOMAIN}/library/delete"
_CMD_LIBRARY_SUMMARY = f"{DOMAIN}/library/summary"
_CMD_LIBRARY_ITEM = f"{DOMAIN}/library/item"
_CMD_LIBRARY_ITEM_SAVE = f"{DOMAIN}/library/item/save"
_CMD_LIBRARY_PAGE_EDIT = f"{DOMAIN}/library/page/edit"
_CMD_LIBRARY_PAGE_VERSIONS = f"{DOMAIN}/library/page/versions"
_CMD_LIBRARY_PAGE_VERSION = f"{DOMAIN}/library/page/version"
_CMD_LIBRARY_PAGE_RESTORE = f"{DOMAIN}/library/page/restore"
_CMD_LIBRARY_SUBSCRIBE = f"{DOMAIN}/library/subscribe"
_CMD_LIBRARY_ITEM_CREATE = f"{DOMAIN}/library/item/create"
_CMD_READY_PAGE_BUILD = f"{DOMAIN}/ready_page/build"
_CMD_READY_PAGE_CHOICES = f"{DOMAIN}/ready_page/choices"
_CMD_LIBRARY_FORK_PAGE = f"{DOMAIN}/library/fork_page"
_CMD_LIBRARY_COPY_TO_KIND = f"{DOMAIN}/library/copy_to_kind"
_CMD_LIBRARY_LOOKS = f"{DOMAIN}/library/looks"
_CMD_LIBRARY_LOOKS_SAVE = f"{DOMAIN}/library/looks/save"
_CMD_LIBRARY_LOOKS_DELETE = f"{DOMAIN}/library/looks/delete"


# The kinds whose documents are a list of items, and the key holding it.
_ITEM_LISTS = {"pages": "pages", "status_pages": "statusPages", "control_center": "entities"}


def _item_count(kind: str, document: Any) -> int | None:
    """How many items a record lists, as its editor lists them, or None for a
    kind that is not a list. The watch's own system pages are not the
    household's, so they are not counted; a missing or malformed list is
    none. The panel's ``watchConfigCount`` reads a document the same way."""
    key = _ITEM_LISTS.get(kind)
    if key is None:
        return None
    items = document.get(key) if isinstance(document, dict) else None
    if not isinstance(items, list):
        return 0
    return sum(
        1
        for item in items
        if isinstance(item, dict) and not (kind == "pages" and item.get("isSystemPage") is True)
    )


def _link_failures(hass: HomeAssistant, owners: list[str]) -> list[dict[str, Any]]:
    """The linked copies a save or restore could not keep in step, as the
    panel names them: ``[{"owner": <id>, "name": <name or null>}]``. The name
    is what its user calls the device (``paired_device_name``), null for an
    owner the secret store does not know."""
    if not owners:
        return []
    secrets = getattr(hass.data.get(DOMAIN), "widget_secret_store", None)
    device_registry = dr.async_get(hass)
    failures: list[dict[str, Any]] = []
    for owner in owners:
        entry = secrets.get(owner) if secrets is not None else None
        name = paired_device_name(device_registry, entry, owner) if entry is not None else None
        failures.append({"owner": owner, "name": name})
    return failures


def _store(hass: HomeAssistant) -> WatchConfigStore | None:
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        return None
    return getattr(domain_data, "watch_config_store", None)


def _may_follow_owner(
    hass: HomeAssistant, connection: ActiveConnection, owner: str
) -> bool:
    """Whether the signed-in user may hear about `owner`'s saves.

    The rule every owner scoped panel command follows, ``may_manage_owner``
    in ``panel_access.py``: an administrator any watch, every signed-in
    user the Library, anyone else only a device bound to their own user.
    Kept under this name for the phone's live line and its tests.
    """
    return may_manage_owner(hass, connection, owner)


def _voices_store(hass: HomeAssistant) -> WatchVoicesStore | None:
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        return None
    return getattr(domain_data, "watch_voices_store", None)


def _looks_store(hass: HomeAssistant) -> LooksStore | None:
    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        return None
    return getattr(domain_data, "looks_store", None)


@callback
def async_register_watch_config_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_watch_config_get)
    websocket_api.async_register_command(hass, ws_watch_config_summary)
    websocket_api.async_register_command(hass, ws_watch_config_save)
    websocket_api.async_register_command(hass, ws_watch_config_history)
    websocket_api.async_register_command(hass, ws_watch_config_history_entry)
    websocket_api.async_register_command(hass, ws_watch_config_restore)
    websocket_api.async_register_command(hass, ws_watch_config_subscribe)
    websocket_api.async_register_command(hass, ws_watch_config_subscribe_delivery)
    websocket_api.async_register_command(hass, ws_watch_voices_get)
    websocket_api.async_register_command(hass, ws_watch_pages_link)
    websocket_api.async_register_command(hass, ws_watch_pages_places)
    websocket_api.async_register_command(hass, ws_library_pick)
    websocket_api.async_register_command(hass, ws_library_menus_create)
    websocket_api.async_register_command(hass, ws_library_menus_copy)
    websocket_api.async_register_command(hass, ws_library_menus_rename)
    websocket_api.async_register_command(hass, ws_library_menus_delete)
    websocket_api.async_register_command(hass, ws_library_menus_clear)
    websocket_api.async_register_command(hass, ws_library_delete)
    websocket_api.async_register_command(hass, ws_library_summary)
    websocket_api.async_register_command(hass, ws_library_item)
    websocket_api.async_register_command(hass, ws_library_item_save)
    websocket_api.async_register_command(hass, ws_library_page_edit)
    websocket_api.async_register_command(hass, ws_library_subscribe)
    websocket_api.async_register_command(hass, ws_library_item_create)
    websocket_api.async_register_command(hass, ws_ready_page_choices)
    websocket_api.async_register_command(hass, ws_ready_page_build)
    websocket_api.async_register_command(hass, ws_library_fork_page)
    websocket_api.async_register_command(hass, ws_library_copy_to_kind)
    websocket_api.async_register_command(hass, ws_library_looks)
    websocket_api.async_register_command(hass, ws_library_looks_save)
    websocket_api.async_register_command(hass, ws_library_looks_delete)
    websocket_api.async_register_command(hass, ws_library_page_versions)
    websocket_api.async_register_command(hass, ws_library_page_version)
    websocket_api.async_register_command(hass, ws_library_page_restore)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_GET,
        vol.Required("owner_watch_id"): str,
        vol.Required("kind"): str,
    }
)
@callback
def ws_watch_config_get(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """One watch's stored record of one kind, with its delivery state.

    Result: {"kind", "revision", "hash", "updated_at", "updated_by",
             "delivered_revision", "delivered_at",
             "rejected_revision", "rejected_at", "rejected_reason",
             "multiple_pages", "document"?}

    With no record, ``revision``, ``delivered_revision`` and
    ``rejected_revision`` are 0, the strings are null, and there is no
    ``document``: the view's "no record yet" state, which the panel's start
    button (a save over base 0) or the iPhone mirror's first upload ends.
    ``rejected_revision`` equal to ``revision`` means a device fetched this
    save and could not decode it, which outranks delivery; any lower value is
    an old report a later save has replaced, and 0 also follows the device
    confirming it has since read the save. ``rejected_reason`` is the
    device's own words for why, null when it gave none (an older watch app
    never does). ``multiple_pages`` is the plan the watch last said it is on
    (pages only): false on the free plan, null when it never said. Reading
    changes nothing,
    delivery included: the panel is not the device.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    kind = msg["kind"]
    try:
        record = store.get(msg["owner_watch_id"], kind)
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    if record is None:
        connection.send_result(
            msg["id"],
            {
                "kind": kind,
                "revision": 0,
                "hash": None,
                "updated_at": None,
                "updated_by": None,
                "delivered_revision": 0,
                "delivered_at": None,
                "rejected_revision": 0,
                "rejected_at": None,
                "rejected_reason": None,
                "multiple_pages": None,
            },
        )
        return
    connection.send_result(
        msg["id"],
        {
            "kind": kind,
            "revision": record.revision,
            "hash": record.hash,
            "updated_at": record.updated_at,
            "updated_by": record.updated_by,
            "delivered_revision": record.delivered_revision,
            "delivered_at": record.delivered_at,
            "rejected_revision": record.rejected_revision,
            "rejected_at": record.rejected_at,
            "rejected_reason": record.rejected_reason,
            "multiple_pages": record.multiple_pages,
            "document": record.document,
        },
    )


@websocket_api.websocket_command({vol.Required("type"): _CMD_SUMMARY})
@callback
def ws_watch_config_summary(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Where every watch's panel-written records have got to, in one answer.

    Result: {"owners": {<owner_watch_id>: {<kind>: {"revision", "hash",
             "delivered_revision", "rejected_revision", "items"?}}},
             "http_actions"?: {"revision", "delivered": {<owner id>: <n>}}}

    The panel's Home asks this to say which watches are still waiting, where
    it used to read every record of every watch, document and all. Only
    numbers travel: no document, no names. ``hash`` is the record's short
    hash (``watch_config_store.short_hash``, the first 16 hex digits of its
    SHA-256, null for a record with none), the value the watch is shown
    beside the revision in the delta reply's ``watch_config_hashes``. ``items`` is how many
    the record lists, on the kinds whose editors list items (`_ITEM_LISTS`):
    the pages (the watch's own system pages left out), the status pages and
    the Control Center controls. Home puts it on each watch's card. Only the kinds the panel
    writes are listed, a kind with no record is left out, and so is a watch
    whose stored file could not be read: the panel then says nothing about
    that watch rather than calling it fine. Reading changes nothing.

    ``http_actions`` is the home's one HTTP action library (step 4d batch
    4): its revision and the last revision each device pulled, so Home can
    say which watch still waits for it. It is left out when the library's
    file could not be read, and on an integration that has no library.

    An administrator hears about every watch. Anyone else hears only about
    the watches they may manage (``may_manage_owner``), in ``owners`` and in
    ``http_actions.delivered`` alike, so the two never name a watch the
    other leaves out. The library's ``revision`` is the home's and is the
    same for everyone.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    admin = is_admin(connection)

    def listed(owner: str) -> bool:
        return admin or may_manage_owner(hass, connection, owner)

    owners: dict[str, dict[str, dict[str, Any]]] = {}
    for owner_watch_id in store.owners():
        if not listed(owner_watch_id):
            continue
        kinds: dict[str, dict[str, Any]] = {}
        try:
            for kind in sorted(WATCH_CONFIG_PANEL_KINDS):
                record = store.get(owner_watch_id, kind)
                if record is None:
                    continue
                numbers: dict[str, Any] = {
                    "revision": record.revision,
                    "hash": short_hash(record.hash),
                    "delivered_revision": record.delivered_revision,
                    "rejected_revision": record.rejected_revision,
                }
                items = _item_count(kind, record.document)
                if items is not None:
                    numbers["items"] = items
                kinds[kind] = numbers
        except WatchConfigStoreError:
            continue
        owners[owner_watch_id] = kinds
    result: dict[str, Any] = {"owners": owners}
    http_actions = getattr(hass.data.get(DOMAIN), "http_actions_store", None)
    if http_actions is not None and http_actions.available:
        delivered = http_actions.delivered()
        result["http_actions"] = {
            "revision": http_actions.revision,
            "delivered": {
                owner: revision for owner, revision in delivered.items() if listed(owner)
            },
        }
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SAVE,
        vol.Required("owner_watch_id"): str,
        vol.Required("kind"): str,
        vol.Required("base_revision"): int,
        vol.Required("document"): dict,
        vol.Optional("knows_ipad", default=False): bool,
    }
)
@callback
def ws_watch_config_save(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Save one watch's page config, behavior settings, menus, voice
    settings, notification style, status pages or Control Center list as
    edited in the panel.

    Result: {"revision": <new revision>, "link_failures": [{"owner", "name"}],
    "template_budget"?: {"used", "limit", "scope": "device"}}

    The panel sends the whole document, keys it does not show included, and
    the store keeps it as sent. ``base_revision`` 0 with nothing stored
    creates revision 1 for a paired watch (the result is then
    ``{"revision": 1}``). Refused with ``no_record`` when nothing is stored
    and either the base is above 0 or the watch is not paired, with
    ``conflict`` when ``base_revision`` is not the stored revision (message
    ``stored revision is <N>, save was based on <M>``, a base of 0 over a
    stored record included), and with ``invalid`` for an unknown kind or a
    malformed document, one that fails its kind's shape guard included (the
    message names the page, slot list, phrase, row or entry by where it
    sits).
    The hash is computed here and ``updated_by`` is ``panel``; the replaced
    document goes into the record's history like any save.

    For an iPhone owner (phone pages) ``base_revision`` 0 with nothing stored
    creates its first record too, of a kind a phone owns; any other kind is
    refused ``not_for_iphone``. A phone's ``behavior`` keeps only the phone's
    settings, the rest dropped without a word: ``get`` then shows what was
    kept.

    ``link_failures`` lists the other devices holding a linked copy of a
    saved page that could not take the change (over their size cap): the
    save stands, those copies stay as they were. ``name`` is the device's
    name, null for one the secret store does not know. Empty when every copy
    took it, and for a kind that is never linked.

    ``template_budget``, for ``pages`` only, counts the distinct delta
    templates the saved pages ask the device to send (Show tile templates,
    ``watch_config_store.template_budget``) against the 100 a delta poll
    takes. The save stands whatever the count, and the panel says when it is
    over.

    ``knows_ipad`` is true from a panel that knows an iPad's pages. Without it
    the pages of an iPad that has one are refused ``invalid`` ("reload the
    panel"), since an older panel would save them as an iPhone's.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    failed: list[str] = []
    try:
        record = store.panel_save(
            msg["owner_watch_id"],
            msg["kind"],
            msg["document"],
            base_revision=msg["base_revision"],
            link_failures=failed,
            knows_ipad=msg.get("knows_ipad", False),
            may_take=lambda owners: may_take_item(hass, connection, owners),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    _LOGGER.info(
        "Panel saved %s for %s at revision %d",
        record.kind,
        record.owner_watch_id,
        record.revision,
    )
    result: dict[str, Any] = {
        "revision": record.revision,
        "link_failures": _link_failures(hass, failed),
    }
    if record.kind == "pages":
        result["template_budget"] = template_budget_reply(record.document, "device")
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_HISTORY,
        vol.Required("owner_watch_id"): str,
        vol.Required("kind"): str,
    }
)
@callback
def ws_watch_config_history(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The documents later saves replaced, newest first, without the documents.

    Result: {"entries": [{"revision", "hash", "updated_at", "updated_by",
                          "size"}, ...]}

    At most five entries; the current document is not one of them (``get``
    returns it). ``size`` is the document's compact UTF-8 JSON size in bytes.
    ``hash``, ``updated_at`` and ``updated_by`` are null for an entry stored
    without them. Empty when there is no record or nothing has been replaced
    yet. Two entries can share a revision after a move onto a watch that
    already had a record; ``history_entry`` and ``restore`` then mean the
    newer one.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    try:
        entries = store.history(msg["owner_watch_id"], msg["kind"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(
        msg["id"], {"entries": [entry.summary() for entry in entries]}
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_HISTORY_ENTRY,
        vol.Required("owner_watch_id"): str,
        vol.Required("kind"): str,
        vol.Required("revision"): int,
    }
)
@callback
def ws_watch_config_history_entry(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """One history entry with its document, for the panel to show before a
    restore.

    Result: {"revision", "hash", "updated_at", "updated_by", "document"}

    Refused with ``not_found`` when the record holds no entry at that
    revision, or there is no record.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    try:
        entry = store.history_entry(msg["owner_watch_id"], msg["kind"], msg["revision"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], entry.as_dict())


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_RESTORE,
        vol.Required("owner_watch_id"): str,
        vol.Required("kind"): str,
        vol.Required("revision"): int,
        vol.Required("base_revision"): int,
        vol.Optional("knows_ipad", default=False): bool,
    }
)
@callback
def ws_watch_config_restore(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Save a history entry's document as the record's next revision.

    Result: {"revision": <new revision>, "link_failures": [{"owner", "name"}]}

    A panel save of the old document: ``updated_by`` is ``panel``, the hash
    is computed here, the replaced document goes into the history, delivery
    is left where it was, and the phone hears of it like any save. The same
    refusals as ``save`` (``no_record``, ``conflict`` with ``stored revision
    is <N>, restore was based on <M>``, ``invalid`` when the old document
    fails the shape guard), plus ``not_found`` when the record holds no entry
    at ``revision``. A stale ``base_revision`` is a conflict even when the
    entry is also gone. ``link_failures`` and ``knows_ipad`` are ``save``'s.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_watch_id"]):
        return
    failed: list[str] = []
    try:
        record = store.restore(
            msg["owner_watch_id"],
            msg["kind"],
            msg["revision"],
            base_revision=msg["base_revision"],
            link_failures=failed,
            knows_ipad=msg.get("knows_ipad", False),
            may_take=lambda owners: may_take_item(hass, connection, owners),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    _LOGGER.info(
        "Panel restored %s revision %d for %s as revision %d",
        record.kind,
        msg["revision"],
        record.owner_watch_id,
        record.revision,
    )
    connection.send_result(
        msg["id"],
        {"revision": record.revision, "link_failures": _link_failures(hass, failed)},
    )


@websocket_api.websocket_command({vol.Required("type"): _CMD_SUBSCRIBE_DELIVERY})
@callback
def ws_watch_config_subscribe_delivery(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Tell the panel's Home the moment a device picks up what Home waits on.

    Result: null
    Event:  {"owner_watch_id": owner, "kind": kind}

    One event each time what a device holds of a watch config record moves
    (a delivery, or an unreadable report: ``mark_delivered`` and
    ``report_unreadable``), and each time a device's pulled revision of the
    HTTP action library moves (kind ``http_actions``). Home answers with its
    ``watch_config/summary``, which says where every kind stands, so only
    the owner and the kind travel here.

    Kept off ``watch_config/subscribe`` and the store's change listeners on
    purpose: the watch's delta wake rides on those, and a delivery heard
    there would wake the watch that was just delivered to.

    An administrator hears about every device. Anyone else hears only about
    the devices they may manage (``may_manage_owner``), asked on each event
    as ``watch_config/summary`` asks, so a device paired to them later is
    heard too.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    admin = is_admin(connection)

    def _send(owner: str, kind: str) -> None:
        if not admin and not may_manage_owner(hass, connection, owner):
            return
        connection.send_message(
            websocket_api.event_message(msg["id"], {"owner_watch_id": owner, "kind": kind})
        )

    @callback
    def _on_delivery(delivery: WatchConfigDelivery) -> None:
        _send(delivery.owner_watch_id, delivery.kind)

    @callback
    def _on_http_actions(owner: str) -> None:
        _send(owner, "http_actions")

    # Through the relays, as for watch_config/subscribe: a reload replaces
    # the stores but keeps this subscription open.
    config_relay = listener_relay(hass, WATCH_CONFIG_DELIVERY)
    config_relay.follow(store)
    removers = [config_relay.add_listener(_on_delivery)]
    http_actions = getattr(hass.data.get(DOMAIN), "http_actions_store", None)
    actions_relay = listener_relay(hass, HTTP_ACTIONS_DELIVERY)
    if http_actions is not None:
        actions_relay.follow(http_actions)
    removers.append(actions_relay.add_listener(_on_http_actions))

    def _unsubscribe() -> None:
        for remove in removers:
            remove()

    connection.subscriptions[msg["id"]] = _unsubscribe
    connection.send_result(msg["id"], None)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_SUBSCRIBE,
        vol.Required("owner_watch_id"): str,
    }
)
@callback
def ws_watch_config_subscribe(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Tell an open iPhone app the moment one watch's stored config changes.

    Result: {"revisions": {kind: revision, ...}}
    Event:  {"kind": kind, "revision": revision}

    The result names every kind the watch has a record of (an empty object
    when it has none), so a save that landed while the socket was down is
    caught at subscribe time. After that, every accepted save for that watch
    sends an event, whoever made it: the phone's own upload echoes back, and
    the phone ignores a revision it already holds. A forget sends revision 0
    for each kind it removed, and a move sends the target's revisions to the
    target's subscribers. Other watches are never mentioned.

    Only numbers travel here. The phone answers an event with its normal
    signed ``watch_config_get``, which is where the document comes from. An
    owner whose file could not be read answers ``unavailable`` and is not
    subscribed, the same refusal its get would meet.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg["owner_watch_id"]
    if not _may_follow_owner(hass, connection, owner):
        connection.send_error(
            msg["id"], "unauthorized", "not a device paired to this user"
        )
        return
    try:
        revisions = store.revisions(owner)
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return

    @callback
    def _on_change(change: WatchConfigChange) -> None:
        if change.owner_watch_id != owner:
            return
        connection.send_message(
            websocket_api.event_message(
                msg["id"], {"kind": change.kind, "revision": change.revision}
            )
        )

    # Through the relay, not the store: a config entry reload replaces the
    # store but keeps this subscription open (see listener_relay.py).
    relay = listener_relay(hass, WATCH_CONFIG)
    relay.follow(store)
    connection.subscriptions[msg["id"]] = relay.add_listener(_on_change)
    connection.send_result(msg["id"], {"revisions": revisions})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_PAGES_LINK,
        vol.Required("source_id"): str,
        vol.Optional("page_ids"): [str],
        vol.Required("targets"): [str],
        vol.Optional("kind"): str,
        vol.Optional("units"): [str],
        vol.Optional("replace"): bool,
    }
)
@callback
def ws_watch_pages_link(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Put a watch's voice settings on other watches, linked.

    Request: {source_id, targets, kind: "voice", units: ["phrases"], replace?}
    Result:  {"targets": {<target id>: {"pages": [], "status_pages": [],
                                        "adopted_status_pages": [],
                                        "units": [units written]}},
              "link_ids": {"phrases": <linkId>}}

    The phrase library and its defaults go onto each target under one link
    id, never the watch's own speech settings, and from then on a save of
    any copy reaches every copy (``WatchConfigStore.link_units``). Only
    watches hold voice.

    Pages, status pages and menus no longer link: each lives once in the
    library and a device picks it (``library/pick``). A ``kind`` of
    ``pages``, ``status_pages`` or ``menus``, or none (the old default was
    pages), is refused ``invalid`` with a message saying so.

    Checked whole before anything is written. Refused ``unknown_device`` (a
    source or target that is not a paired device), ``not_found`` (no voice
    settings on the source), ``unit_taken`` (a target with its own phrase
    library, unless ``replace``), ``not_for_iphone`` (voice is a watch's
    alone), ``awaiting_move``, ``invalid``, and ``unauthorized`` for a
    device the caller may not manage: the source and every target follow
    the ``save`` rule.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["source_id"], *msg["targets"]):
        return
    try:
        result = store.link_units(
            msg.get("kind", "pages"),
            msg["source_id"],
            msg.get("units"),
            msg["targets"],
            replace=msg.get("replace", False),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {vol.Required("type"): _CMD_PAGES_PLACES, vol.Optional("kind"): str}
)
@callback
def ws_watch_pages_places(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Which watches hold each linked voice library, for the voice editor's
    Devices menu.

    Result: {"voice": {<linkId>: {"unit": "phrases", "owners": [owner id, ...]}}}

    Only the devices the caller may manage are named (all of them for an
    administrator), and a link none of them holds is left out. Who has a
    page, status page or menu is ``library/summary``: a ``kind`` of
    ``pages``, ``status_pages`` or ``menus`` is refused ``invalid``.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    kind = msg.get("kind", "voice")
    if kind not in LINK_UNITS:
        connection.send_error(
            msg["id"],
            "invalid",
            f"only voice links; who has {kind.replace('_', ' ')} is library/summary",
        )
        return
    admin = is_admin(connection)
    result: dict[str, dict[str, Any]] = {}
    for linked, places in store.link_places().items():
        shown: dict[str, Any] = {}
        for link, place in places.items():
            kept = [o for o in place["owners"] if admin or may_manage_owner(hass, connection, o)]
            if kept:
                shown[link] = {**place, "owners": kept}
        result[linked] = shown
    connection.send_result(msg["id"], result)


# ── the library: one of every page, status page and menu, devices pick ──


def _may_change_item(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    store: WatchConfigStore,
    kind: str,
    item_id: str,
) -> bool:
    """Whether the caller may rename or delete one library item: they must
    manage every device that picks it (``require_owner``), and an item no
    device picks is an administrator's. An id the library does not hold is
    let through, so the store answers ``not_found`` (or ``invalid`` for a
    kind it does not hold)."""
    owners = store.library_item_owners(kind, item_id)
    if owners is None:
        return True
    if not owners and not is_admin(connection):
        connection.send_error(msg["id"], "unauthorized", "only an administrator may change this")
        return False
    return require_owner(hass, connection, msg, *owners)


def _may_take_item(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    store: WatchConfigStore,
    kind: str,
    item_id: str,
) -> bool:
    """Whether the caller may put one library item on a device of theirs: an
    item is theirs to take when a device they manage already has it, and an
    item no device has is an administrator's, as ``library/summary`` shows
    them. Otherwise anyone could pull another user's page onto their own
    watch by id and then edit it there, which a link never allowed (the
    starter status pages have fixed ids). An id the library does not hold is
    let through, so the store answers ``not_found``."""
    owners = store.library_item_owners(kind, item_id)
    if owners is None or may_take_item(hass, connection, owners):
        return True
    connection.send_error(msg["id"], "unauthorized", "no device of yours has this item")
    return False


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_PICK,
        vol.Required("owner_id"): str,
        vol.Required("kind"): str,
        vol.Required("item_id"): str,
        vol.Optional("on"): bool,
        vol.Optional("unit"): str,
        vol.Optional("start"): dict,
    }
)
@callback
def ws_library_pick(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Tick or untick a library item on one device.

    Request: {owner_id, kind: "pages" | "status_pages", item_id, on} or
             {owner_id, kind: "menus", unit: "anywhere" | "entity", item_id,
              on?, start?}; a menu with ``on`` false goes back to the
              standard menu made of ``start`` (required then)
    Result:  {"revisions": {<owner id>: {<kind>: <revision>}}}

    A page or status page ticked on goes at the end of the device's order,
    visible; a page brings the status pages its tiles open. Ticked off, the
    device no longer has it; the item stays in the library. A menu is the
    one the device uses for that unit from then on
    (``WatchConfigStore.library_pick``). ``start`` is a whole menus document
    (the panel sends the app's defaults) that a device with no menus record
    starts from when no device with menus uses the menu yet, as after New
    menu; it is read only then. ``revisions`` names every record written,
    which are only that device's own.
    Refused ``invalid``, ``unknown_device``, ``not_for_iphone``,
    ``wrong_kind`` (a page for the other kind of device), ``not_found``,
    ``no_record``, ``awaiting_move``, and ``unauthorized``
    for a device the caller may not manage, or for an item put on that no
    device the caller manages has (for anyone but an administrator).
    Taking an item off needs only the device.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_id"]):
        return
    # A menu unticked only goes back to the standard menu: it takes nothing.
    taking = (msg["kind"] == "menus" and msg.get("on") is not False) or msg.get("on") is True
    if taking and not _may_take_item(hass, connection, msg, store, msg["kind"], msg["item_id"]):
        return
    try:
        result = store.library_pick(
            msg["owner_id"],
            msg["kind"],
            msg["item_id"],
            on=msg.get("on"),
            unit=msg.get("unit"),
            start=msg.get("start"),
            may_read=None
            if is_admin(connection)
            else lambda owner: may_manage_owner(hass, connection, owner),
            may_take=lambda owners: may_take_item(hass, connection, owners),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_MENUS_COPY,
        vol.Required("owner_id"): str,
        vol.Required("unit"): str,
        vol.Required("name"): str,
    }
)
@callback
def ws_library_menus_copy(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Make a copy of the menu a device uses for a unit, as a new library
    menu named ``name``, and use it there in its place ("Make a copy for
    this watch").

    Result: {"id": <new menu id>, "revisions": {<owner id>: {<kind>: <revision>}}}

    Refused ``invalid`` (an empty name, an unknown unit), ``unknown_device``,
    ``not_found`` (the device uses no menu for the unit) and
    ``unauthorized``.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_id"]):
        return
    try:
        result = store.library_copy_menu(msg["owner_id"], msg["unit"], msg["name"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_MENUS_CREATE,
        vol.Required("unit"): str,
        vol.Required("name"): str,
        vol.Required("sections"): dict,
        vol.Optional("owner_id"): str,
        vol.Optional("start"): dict,
    }
)
@callback
def ws_library_menus_create(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Make a new library menu that no device uses yet (the Menus tab's New
    menu). A tick (``library/pick``) then puts it on a device; no device
    moves off its menu here.

    Request: {unit: "anywhere" | "entity", name, sections, owner_id?, start?}
    Result:  {"id": <new menu id>, "revisions": {<owner id>: {<kind>: <revision>}}}

    ``sections`` is the menu's sections exactly as a menus document holds
    them for the unit: ``quickAction`` and ``pageSwitcher`` for
    ``anywhere``, ``entityRadial`` for ``entity`` (the panel sends the app's
    defaults), checked as every menus document is
    (``WatchConfigStore.library_create_menu``). With no ``owner_id``, only
    for an administrator (a menu no device uses is an administrator's), and
    ``revisions`` is empty.

    ``owner_id`` makes the menu that device's first of the unit, for anyone
    who may manage the device: a focused device's New menu, as New page
    makes a page there. ``start`` is ``library/pick``'s, for a device with
    no menus record. Refused as a pick is, ``in_use`` when the device already
    uses a menu of the unit, and nothing is made.

    Refused ``invalid`` (an unknown unit, an empty name, sections of another
    shape) and ``unauthorized``.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owner = msg.get("owner_id")
    if owner is None:
        if not is_admin(connection):
            connection.send_error(
                msg["id"], "unauthorized", "only an administrator may make a menu no device uses"
            )
            return
    elif not require_owner(hass, connection, msg, owner):
        return
    try:
        result = store.library_create_menu(
            msg["unit"],
            msg["name"],
            msg["sections"],
            owner_id=owner,
            start=msg.get("start"),
            may_read=None
            if is_admin(connection)
            else lambda other: may_manage_owner(hass, connection, other),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_MENUS_RENAME,
        vol.Required("item_id"): str,
        vol.Required("name"): str,
    }
)
@callback
def ws_library_menus_rename(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Rename a library menu. No device's record holds a menu's name, so
    nothing is written but the library.

    Result: {}

    Refused ``not_found``, ``invalid`` (an empty name) and ``unauthorized``
    for a menu used by a device the caller may not manage (or, used by none,
    for anyone but an administrator).
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_change_item(hass, connection, msg, store, "menus", msg["item_id"]):
        return
    try:
        store.library_rename_menu(msg["item_id"], msg["name"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_ITEM,
        vol.Required("kind"): str,
        vol.Required("item_id"): str,
    }
)
@callback
def ws_library_item(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """One library item as a whole document of its kind, for the panel's
    editors to edit it in the library itself.

    Request: {kind: "pages" | "status_pages" | "menus", item_id}
    Result:  {"document": {...}, "revision": <the item's revision>,
              "name"?: <a menu's name>,
              "device_kind"?: "watch" | "iphone" | "ipad", "page_id"?: <a page's id
              as its devices know it>, "editable"?: false}

    ``editable`` is there, and false, only when the caller may read the item
    and not save it: somebody else has it too (``_may_change_item``).

    The document has the shape of a device's record of the kind, holding
    only this item: ``{"schemaVersion": 1, "pages": [page]}``,
    ``{"schemaVersion": 1, "statusPages": [page]}``, or a menus document
    whose own unit's sections are the menu's and whose other unit's are
    blank (``WatchConfigStore.library_item``). Refused ``invalid`` for
    another kind, ``not_found``, and ``unauthorized`` for an item no device
    the caller manages has (an item no device has is an administrator's), as
    ``library/summary`` lists them.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_take_item(hass, connection, msg, store, msg["kind"], msg["item_id"]):
        return
    try:
        result = store.library_item(msg["kind"], msg["item_id"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    owners = store.library_item_owners(msg["kind"], msg["item_id"]) or []
    if not all(may_manage_owner(hass, connection, owner) for owner in owners):
        result = {**result, "editable": False}
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_ITEM_SAVE,
        vol.Required("kind"): str,
        vol.Required("item_id"): str,
        vol.Required("base_revision"): int,
        vol.Required("document"): dict,
        vol.Optional("knows_kinds", default=False): bool,
        vol.Optional("knows_styles", default=False): bool,
        vol.Optional("knows_ipad", default=False): bool,
        # Read no more. A tab open since before pages had a kind sends it with
        # every save, and has to get past here to be told to reload, or to
        # save a menu or a status page as it always could.
        vol.Optional("knows_screens"): bool,
    }
)
@callback
def ws_library_item_save(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Save one library item edited in the library itself, compare and swap
    on the item's revision.

    Request: {kind, item_id, base_revision, document, knows_kinds?,
              knows_styles?, knows_ipad?}
    Result:  {"revision": <the item's revision>,
              "template_budget"?: {"used", "limit", "scope": "page"}}

    ``document`` is a whole document of the kind, as ``library/item`` gives
    it; only the item is read from it (a menu's own unit's sections). Every
    device that picks the item gets its record built again, as after a
    record save (``WatchConfigStore.library_save_item``); content equal to
    the item's writes nothing. Refused ``invalid`` (another kind, a
    document that fails its kind's guard, a page document holding another
    page), ``not_found``, ``conflict`` (its message begins ``stored
    revision is <N>``; read the item again), and ``unauthorized`` for an
    item a device the caller may not manage has (or that no device has, for
    anyone but an administrator), since the save writes every one of them.

    ``knows_kinds`` is true from a panel that knows a page is for one kind
    of device. From an older panel, a tab open since before that, the save of
    a page is ``invalid`` (``replace_item``). ``knows_styles`` is true from one
    that knows a page can hold looks for several tiles (``styles``); without
    it the save of a page that does is ``invalid`` too. ``knows_ipad`` is the
    same for an iPad's page.

    ``template_budget``, for a page only, is the record save's count
    (:func:`ws_watch_config_save`) for the saved page alone: each device that
    picks it adds its other pages' templates to it.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_change_item(hass, connection, msg, store, msg["kind"], msg["item_id"]):
        return
    try:
        result = store.library_save_item(
            msg["kind"],
            msg["item_id"],
            msg["base_revision"],
            msg["document"],
            knows_kinds=msg.get("knows_kinds", False),
            knows_styles=msg.get("knows_styles", False),
            knows_ipad=msg.get("knows_ipad", False),
            may_take=lambda owners: may_take_item(hass, connection, owners),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    if msg["kind"] == "pages":
        # The store took exactly one page out of the document, so the
        # document's count is the page's.
        result = {**result, "template_budget": template_budget_reply(msg["document"], "page")}
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_PAGE_EDIT,
        vol.Required("item_id"): str,
        vol.Required("edit_id"): str,
        vol.Required("base_revision"): int,
        vol.Optional("page"): dict,
        vol.Optional("styles"): dict,
        vol.Optional("tiles"): list,
        vol.Optional("add"): list,
        vol.Optional("remove"): list,
        vol.Optional("knows_ipad", default=False): bool,
    }
)
@callback
def ws_library_page_edit(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Put one editor's changes on a page, key by key, as it is by now.

    Request: {item_id, edit_id: <UUID>, base_revision,
              page?:   {"set": {key: value}, "was": {key: value}},
              styles?: {"set": {"page"?, "kinds"?}, "was", "clear"},
              tiles?:  [{"id", "set", "was", "own"?, "follow"?}],
              add?:    [<tile>], remove?: [{"id"}], knows_ipad?}
    Result:  {"revision": <the page's>, "page": <the page as the library
              holds it>, "clashes": [{"tile": <id> | null, "styles"?,
              "keys", "theirs": {key: value}}], "gone": [<tile id>],
              "kept": [<tile id>], "template_budget": {...}}

    The rules are those of the signed ``page_edit`` (app repo
    ``docs/page_editor_plan_2026-12.md``, section 4;
    ``WatchConfigStore.library_edit_page``): there is no conflict, a key
    somebody else changed meanwhile takes this edit's value and is named in
    ``clashes`` with theirs. The same ``edit_id`` from the same user again
    changes nothing. ``template_budget`` and ``knows_ipad`` are as for
    ``library/item/save``.

    Refused ``invalid``, ``not_found``, and ``unauthorized`` as
    ``library/item/save`` is, since the edit reaches every device that has
    the page.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_change_item(hass, connection, msg, store, "pages", msg["item_id"]):
        return
    user_id = getattr(getattr(connection, "user", None), "id", None)
    try:
        result = store.library_edit_page(
            msg["item_id"], msg, writer=f"panel:{user_id}", knows_ipad=msg.get("knows_ipad", False)
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    budget = template_budget_reply({"schemaVersion": 1, "pages": [result["page"]]}, "page")
    connection.send_result(msg["id"], {**result, "template_budget": budget})


@websocket_api.websocket_command(
    {vol.Required("type"): _CMD_LIBRARY_PAGE_VERSIONS, vol.Required("item_id"): str}
)
@callback
def ws_library_page_versions(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """How a page was before each editing session (``page_versions.py``).

    Request: {item_id}
    Result:  {"versions": [{"id", "until": <seconds>, "by": <name> | null}]},
             the newest first

    ``until`` is when the page was changed from this, and ``by`` the device
    that did that, null for this panel. Whoever may read the page may read
    them. Refused ``not_found`` and ``unauthorized`` as ``library/item`` is.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_take_item(hass, connection, msg, store, "pages", msg["item_id"]):
        return
    try:
        versions = store.library_page_versions(msg["item_id"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    secrets = getattr(hass.data.get(DOMAIN), "widget_secret_store", None)
    registry = dr.async_get(hass)

    def name(by: str) -> str | None:
        return page_changed_by(registry, secrets.get(by) if secrets is not None else None, by)

    connection.send_result(
        msg["id"], {"versions": [{**held, "by": name(held["by"])} for held in versions]}
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_PAGE_VERSION,
        vol.Required("item_id"): str,
        vol.Required("version_id"): str,
    }
)
@callback
def ws_library_page_version(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """One earlier version of a page, for its picture.

    Request: {item_id, version_id}
    Result:  {"page": <the page as the library held it>}
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_take_item(hass, connection, msg, store, "pages", msg["item_id"]):
        return
    try:
        page = store.library_page_version(msg["item_id"], msg["version_id"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"page": page})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_PAGE_RESTORE,
        vol.Required("item_id"): str,
        vol.Required("version_id"): str,
        vol.Optional("knows_ipad", default=False): bool,
    }
)
@callback
def ws_library_page_restore(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Make a page what it was in one of its versions.

    Request: {item_id, version_id, knows_ipad?}
    Result:  {"revision", "page", "undo": <version id> | null,
              "template_budget": {...}}

    The page as it was until now is a version too, named by ``undo``, which is null
    when nothing changed. Refused as ``library/page/edit`` is.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_change_item(hass, connection, msg, store, "pages", msg["item_id"]):
        return
    user_id = getattr(getattr(connection, "user", None), "id", None)
    try:
        result = store.library_restore_page(
            msg["item_id"],
            msg["version_id"],
            writer=f"panel:{user_id}",
            knows_ipad=msg.get("knows_ipad", False),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    budget = template_budget_reply({"schemaVersion": 1, "pages": [result["page"]]}, "page")
    connection.send_result(msg["id"], {**result, "template_budget": budget})


@websocket_api.websocket_command({vol.Required("type"): _CMD_LIBRARY_SUBSCRIBE})
@callback
def ws_library_subscribe(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Tell an open panel the moment a library item changes, whoever changed
    it, also one that is on no device.

    Result: {"revisions": {"menus" | "pages" | "status_pages":
                           {<item id>: <revision>}}}
    Event:  {"kind", "item_id", "revision"}, revision 0 for an item the
            library holds no more

    The result names what the caller sees in ``library/summary``, so a change
    while the socket was down is caught at subscribe time. Only numbers
    travel: the panel reads the item again (``library/item``). Its own changes
    echo back, and it passes over a revision it holds. An administrator hears
    of everything, anyone else only of items a device they may manage has.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return

    def _sees(kind: str, item_id: str) -> bool:
        # The store of now: a reload may have replaced it since.
        current = _store(hass)
        owners = current.library_item_owners(kind, item_id) if current is not None else None
        return owners is not None and may_take_item(hass, connection, owners)

    told = {
        kind: {item_id: revision for item_id, revision in held.items() if _sees(kind, item_id)}
        for kind, held in store.library_revisions().items()
    }
    # An item that went has no devices left to ask about.
    known = {(kind, item_id) for kind, held in told.items() for item_id in held}

    @callback
    def _on_change(change: WatchLibraryChange) -> None:
        key = (change.kind, change.item_id)
        if change.revision == 0:
            if key not in known:
                return
            known.discard(key)
        elif _sees(*key):
            known.add(key)
        else:
            return
        connection.send_message(
            websocket_api.event_message(
                msg["id"],
                {"kind": change.kind, "item_id": change.item_id, "revision": change.revision},
            )
        )

    # Through the relay, as for watch_config/subscribe.
    relay = listener_relay(hass, WATCH_LIBRARY)
    relay.follow(store)
    connection.subscriptions[msg["id"]] = relay.add_listener(_on_change)
    connection.send_result(msg["id"], {"revisions": told})


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_ITEM_CREATE,
        vol.Required("kind"): str,
        vol.Required("document"): dict,
        vol.Optional("device_kind"): str,
    }
)
@callback
def ws_library_item_create(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Make a new page or status page in the library that no device has yet
    (the Pages and Status pages tabs' New page). The panel opens it in the
    library; a tick (``library/pick``) then puts it on a device.

    Request: {kind: "pages" | "status_pages", document,
              device_kind?: "watch" | "iphone" | "ipad"}
    Result:  {"id": <the item's id>, "revision": 1}

    ``device_kind`` is the kind of device a page is for; a page needs it.

    ``document`` is a whole document of the kind holding the one new page,
    as ``library/item`` gives one back, checked as a panel save of the kind
    is (``WatchConfigStore.library_create_item``). No record is written.
    Administrators only (a page no device has is an administrator's).
    Refused ``invalid`` (a menu, another shape, other than one page, a
    system page, an id the library holds) and ``unauthorized``.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    try:
        result = store.library_create_item(
            msg["kind"], msg["document"], msg.get("device_kind")
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {vol.Required("type"): _CMD_READY_PAGE_CHOICES, vol.Optional("device_kind"): str}
)
@websocket_api.async_response
async def ws_ready_page_choices(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The rooms and speakers a ready-made page can be made of
    (``ready_page.async_ready_choices``), for New page's Music start.

    Result: {"rooms": [{"id", "name", "count"}], "speakers": [{"entity_id",
    "name", "on"}], "pages": [{"kind", "name", "icon", "line", "ready", "why"?,
    "ask"?}]}. Administrators only, as making a page is. ``device_kind``
    ``ipad`` adds the pages only an iPad has.
    """
    from .ready_page import SCREEN_ROWS, async_ready_choices

    asked = {}
    if msg.get("device_kind") == IPAD_KIND:
        if IPAD_KIND not in SCREEN_ROWS:
            connection.send_error(msg["id"], "invalid", "There are no ready-made iPad pages yet.")
            return
        asked["device_kind"] = IPAD_KIND
    connection.send_result(msg["id"], await async_ready_choices(hass, **asked))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_READY_PAGE_BUILD,
        vol.Required("kind"): str,
        vol.Required("page_id"): str,
        vol.Optional("name"): str,
        vol.Optional("area_id"): str,
        vol.Optional("entity_ids"): [str],
        vol.Optional("device_kind", default=IPHONE_KIND): str,
        vol.Optional("live", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_ready_page_build(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """A Room or Music page with every tile in its place, laid out for the
    kind of device it is for (``device_kind``, an iPhone when a panel older
    than that says none; ``ready_page.build_ready_page``). With ``live``, which
    the panel says when every device the page is for draws live tiles, a room
    is made of those and ``kind`` may be one of the pages of live tiles.
    Nothing is saved: the panel saves it with ``library/item/create``.

    Result: {"page": <the page>}. Refused ``invalid``, ``unknown_room``,
    ``empty`` and ``app_too_old`` (a page of live tiles without ``live``).
    Administrators only.
    """
    from .ready_page import ReadyPageError, async_hourly, build_ready_page

    try:
        page = build_ready_page(
            hass,
            msg["kind"],
            msg["page_id"],
            new_item_id,
            name=msg.get("name"),
            area_id=msg.get("area_id"),
            entity_ids=msg.get("entity_ids"),
            device_kind=msg.get("device_kind", IPHONE_KIND),
            live=msg.get("live", False),
            # The panel, whose preview is no device, tells the versions of the
            # devices the page is for itself.
            newer=True,
            looks=True,
            subjects=True,
            hourly=await async_hourly(hass, msg["kind"]),
        )
    except ReadyPageError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"page": page})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_FORK_PAGE,
        vol.Required("item_id"): str,
        vol.Required("owner_ids"): [str],
        vol.Optional("name"): str,
    }
)
@callback
def ws_library_fork_page(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Make a copy of a page for some of the devices that use it (the page
    menu's Make a copy). Those devices use the copy in its place, and what
    opened the page on them (menu slots, page links, rooms, complications)
    opens the copy; a menu shared with another device is copied for them.
    The original keeps its id and stays on every other device.

    Request: {item_id, owner_ids: [device id, ...], name?}
    Result:  {"item_id": <the copy's id>,
              "rewritten": [{"owner_id": ..., "what": "menu slot Top left in Anywhere menu"}, ...],
              "kept": [{"owner_id": ..., "what": ...}, ...],
              "revisions": {<owner id>: {<kind>: <revision>}},
              "link_failures": [owner ids]}

    ``kept`` names the page links left on the original because the page
    holding them is shared with another device. Every device named must be
    the caller's (``WatchConfigStore.library_fork_page``). Refused
    ``invalid`` (no devices, a device that does not use the page, an empty
    name), ``unknown_device``, ``not_found`` and ``unauthorized``.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, *msg["owner_ids"]):
        return
    try:
        result = store.library_fork_page(msg["item_id"], msg["owner_ids"], msg.get("name"))
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_COPY_TO_KIND,
        vol.Required("item_id"): str,
        vol.Required("device_kind"): str,
        vol.Optional("with_item_ids"): [str],
        vol.Optional("name"): str,
        vol.Optional("owner_ids"): [str],
    }
)
@callback
def ws_library_copy_to_kind(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Copy a page for another kind of device ("Copy to my watch", "Copy to my
    iPhone", "Copy to my iPad"). Made once: the two pages never follow each
    other.

    Request: {item_id, device_kind: "watch" | "iphone" | "ipad", name?,
              with_item_ids?: [one or two more pages],
              owner_ids?: [device id, ...]}
    Result:  {"id": <the copy's item id>, "page_id": <the id its devices know
              it by>, "revision": <the copy's revision>,
              "left_out": [{"name": "Front door map", "reason": "The watch
              cannot show this tile"}, ...],
              "revisions": {<owner id>: {<kind>: <revision>}}}

    A page for an iPad is made to fill its screen. With ``with_item_ids`` it is
    those pages beside each other, ``item_id``'s first, with their names over
    them; the caller must be able to read each.

    The copy goes last on each of ``owner_ids``, devices of that kind, or on
    no device yet. ``left_out`` names the tiles it lacks
    (``WatchConfigStore.library_copy_to_kind``). A page with no device is an
    administrator's to make, as ``library/item/create`` has it. Refused
    ``invalid``, ``wrong_kind`` (the page is for that kind already, or a
    device named is not), ``not_found``, ``unknown_device``,
    ``awaiting_move`` and ``unauthorized`` (a device the caller may not
    manage, or a page none of the caller's devices has).
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    owners = msg.get("owner_ids") or []
    if not owners and not is_admin(connection):
        connection.send_error(
            msg["id"], "unauthorized", "only an administrator may make a page no device has"
        )
        return
    if owners and not require_owner(hass, connection, msg, *owners):
        return
    others = msg.get("with_item_ids") or []
    if not all(
        _may_take_item(hass, connection, msg, store, "pages", item_id) for item_id in (msg["item_id"], *others)
    ):
        return
    try:
        result = store.library_copy_to_kind(
            msg["item_id"],
            msg["device_kind"],
            msg.get("name"),
            owners,
            with_item_ids=others,
            may_take=lambda held: may_take_item(hass, connection, held),
        )
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


def _send_delete(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    store: WatchConfigStore,
    kind: str,
) -> None:
    try:
        result = store.library_delete(kind, msg["item_id"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(
        msg["id"],
        {
            "revisions": result["revisions"],
            "link_failures": _link_failures(hass, result["link_failures"]),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_MENUS_DELETE,
        vol.Required("item_id"): str,
    }
)
@callback
def ws_library_menus_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Delete a library menu that no device uses.

    Result: {"revisions": {}, "link_failures": []}

    Refused ``in_use`` while any device uses it, ``not_found`` and
    ``unauthorized`` (a menu no device uses is an administrator's).
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_change_item(hass, connection, msg, store, "menus", msg["item_id"]):
        return
    _send_delete(hass, connection, msg, store, "menus")


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_MENUS_CLEAR,
        vol.Required("owner_id"): str,
        vol.Required("revision"): int,
    }
)
@callback
def ws_library_menus_clear(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Take a device back to no menus: the Undo of its first menu pick.

    Result: {"revisions": {}}

    ``revision`` is the menus record's revision as that pick left it. Refused
    ``stale`` when the record moved on since, ``unknown_device``,
    ``not_for_iphone``, and ``unauthorized`` for a device the caller may not
    manage (``WatchConfigStore.library_clear_menus``).
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["owner_id"]):
        return
    try:
        result = store.library_clear_menus(msg["owner_id"], msg["revision"])
    except WatchConfigStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_DELETE,
        vol.Required("kind"): str,
        vol.Required("item_id"): str,
    }
)
@callback
def ws_library_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Delete a page, status page or menu from the library.

    Result: {"revisions": {<owner id>: {<kind>: <revision>}},
             "link_failures": [{"owner", "name"}]}

    A page or status page goes from every device that has it, and the menu
    slots and tiles that opened it go with it, everywhere
    (``WatchConfigStore.library_delete``); ``revisions`` names every record
    written, and ``link_failures`` the devices whose record could not take
    it. A menu is refused ``in_use`` while any device uses it. Refused
    ``invalid`` for another kind, ``not_found``, and ``unauthorized`` for an
    item a device the caller may not manage has (or that no device has, for
    anyone but an administrator).
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not _may_change_item(hass, connection, msg, store, msg["kind"], msg["item_id"]):
        return
    _send_delete(hass, connection, msg, store, msg["kind"])


@websocket_api.websocket_command({vol.Required("type"): _CMD_LIBRARY_SUMMARY})
@callback
def ws_library_summary(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Every library item and the devices that pick it, for the Pages,
    Status pages and Menus tabs, in one read.

    Result: {"pages": {<item id>: {"item": <page>, "owners": [owner id, ...],
                              "revision": <the item's revision>,
                              "device_kind": "watch" | "iphone" | "ipad",
                              "page_id": <the id its devices know it by>}},
             "status_pages": {<id>: {"item": <status page>, "owners": [...],
                                     "revision": <n>}},
             "menus": {<id>: {"name", "kind": "anywhere" | "entity",
                              "sections": {...}, "owners": [...],
                              "revision": <n>}},
             "picks": {<owner id>: {"pages": [{"id", "isHidden"?} | {"id", "page"}],
                                    "status_pages": [{"id", "isHidden"?}],
                                    "menus": {"anywhere"?: <id>, "entity"?: <id>}}}}

    An administrator hears about everything. Anyone else hears only about
    the devices they may manage (``may_manage_owner``): ``owners`` and
    ``picks`` name only those, and an item none of them picks is left out.
    """
    store = _store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    summary = store.library_summary()
    if is_admin(connection):
        connection.send_result(msg["id"], summary)
        return

    def listed(owner: str) -> bool:
        return may_manage_owner(hass, connection, owner)

    result: dict[str, Any] = {}
    for kind in ("pages", "status_pages", "menus"):
        shown: dict[str, Any] = {}
        for item_id, entry in summary[kind].items():
            kept = [owner for owner in entry["owners"] if listed(owner)]
            if kept:
                shown[item_id] = {**entry, "owners": kept}
        result[kind] = shown
    result["picks"] = {owner: held for owner, held in summary["picks"].items() if listed(owner)}
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_VOICES_GET,
        vol.Required("watch_id"): str,
    }
)
@callback
def ws_watch_voices_get(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """The speech voices one watch has installed, as it last reported them.

    Result: {"voices": [{"id", "name", "language", "quality"}, ...],
             "updated_at": <ISO time> | null}

    Sorted by id. An empty list with a null time when the watch has sent
    none yet: one that predates the watch_voices capability, or one that has
    not polled since. The panel's picker groups the list by language and
    offers "System voice" for no choice. Only for a watch the caller may
    manage, like every other read of one watch.
    """
    store = _voices_store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    if not require_owner(hass, connection, msg, msg["watch_id"]):
        return
    entry = store.get(msg["watch_id"])
    if entry is None:
        connection.send_result(msg["id"], {"voices": [], "updated_at": None})
        return
    connection.send_result(
        msg["id"], {"voices": list(entry.voices), "updated_at": entry.updated_at}
    )


# ── the home's own looks ─────────────────────────────────────────────────
#
# A look is a named arrangement of a tile's parts. Like the parts of the
# complication editor they are the household's, so every signed-in user may
# read, keep and delete them, and doing so changes no page. Each command
# answers the whole list, as the iPhone's ops do.


@websocket_api.websocket_command({vol.Required("type"): _CMD_LIBRARY_LOOKS})
@callback
def ws_library_looks(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Every look this home kept, the oldest first.

    Result: {"looks": [{"id", "name", "arrange"}, ...]}
    """
    store = _looks_store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    connection.send_result(msg["id"], {"looks": store.list()})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_LOOKS_SAVE,
        vol.Optional("name"): str,
        vol.Required("arrange"): dict,
    }
)
@callback
def ws_library_looks_save(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Keep a tile's arrangement for the whole home.

    Request: {name?, arrange}
    Result:  {"look": {"id", "name", "arrange"}, "looks": [...]}

    With no ``name`` it is the next free "My look 1". Refused ``invalid`` for
    an arrangement a tile could not be saved with, a name another look has, and
    one look too many (``LooksStore.save``).
    """
    store = _looks_store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    try:
        look = store.save(msg.get("name"), msg["arrange"])
    except LooksStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"look": look, "looks": store.list()})


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LIBRARY_LOOKS_DELETE,
        vol.Required("look_id"): str,
    }
)
@callback
def ws_library_looks_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Forget one of the home's looks. A tile that has it keeps it.

    Request: {look_id}
    Result:  {"looks": [...]}

    Refused ``not_found`` for an id this home does not have.
    """
    store = _looks_store(hass)
    if store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    try:
        store.delete(msg["look_id"])
    except LooksStoreError as err:
        connection.send_error(msg["id"], err.code, err.message)
        return
    connection.send_result(msg["id"], {"looks": store.list()})
