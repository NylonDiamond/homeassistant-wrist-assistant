"""Wrist Assistant delta API integration."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Callable
from datetime import timedelta
from importlib import import_module
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant import loader
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.const import EVENT_CALL_SERVICE, EVENT_HOMEASSISTANT_STOP, EVENT_STATE_CHANGED
from homeassistant.core import (
    Event,
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import instance_id as ha_instance_id
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.helpers.network import NoURLAvailableError, get_url

from .activity import SOURCE_TIMER as ACTIVITY_SOURCE_TIMER
from .activity import is_by_hand
from .activity import ActivityContexts
from .api import DeltaCoordinator
from .apns_client import APNsClient
from .arrival import arrivals
from .audio_upload import CLEANUP_INTERVAL_SECONDS, async_cleanup_clips
from .batch_snapshot_settings_store import BatchSnapshotSettingsStore
from .calendar_edit import CalendarEdit
from .camera_controls import CameraControls, async_register_clip_check
from .camera_devices import resolve_stream_sibling
from .camera_framing_ws import async_register_camera_framing_commands
from .camera_stream import (
    CameraStreamCoordinator,
    capture_notification_snapshot,
    jpeg_aspect,
)
from .camera_webrtc import CameraWebRTCSessions, webrtc_api_available
from .card_preview_store import CardPreviewStore
from .client_certificate_store import ClientCertificateStore
from .client_certificate_ws import async_register_client_certificate_commands
from .complication_panel import async_register_panel, async_remove_panel
from .complication_push import ComplicationPhonePush
from .complication_store import ComplicationStore, ComplicationStoreError
from .complication_ws import async_register_websocket_commands
from .const import (
    ACTIVITY_CAPABILITY,
    BOOSTS_CAPABILITY,
    DEVICE_TAB_CAPABILITY,
    ROOM_TAB_CAPABILITY,
    HOUSE_SWEEP_CAPABILITY,
    ENERGY_SETTINGS_CAPABILITY,
    FAMILY_BOOK_CAPABILITY,
    FRAME_PICTURES_CAPABILITY,
    ANNOUNCE_CAPABILITY,
    REPORTED_CAPABILITY,
    HOUSE_LOCKUP_CAPABILITY,
    ROOM_FINDER_CAPABILITY,
    MUSIC_BRING_CAPABILITY,
    ENTITY_INDEX_CAPABILITY,
    PHOTO_SCENE_CAPABILITY,
    PUT_BACK_CAPABILITY,
    REWIND_CAPABILITY,
    AUTOMATION_RUNS_CAPABILITY,
    HOME_CHECK_CAPABILITY,
    LIGHT_COLOR_CAPABILITY,
    LIVE_PAGES_CAPABILITY,
    LIVE_WATTS_CAPABILITY,
    ROUTINE_RUN_CAPABILITY,
    WHOLE_ENTITIES_CAPABILITY,
    CALENDAR_EDIT_CAPABILITY,
    COMFORT_CHART_CAPABILITY,
    VACUUM_VIEW_CAPABILITY,
    DOORBELL_CAPABILITY,
    CAMERA_CONTROLS_CAPABILITY,
    CAMERA_TALK_CAPABILITY,
    LIVE_ACTIVITIES_CAPABILITY,
    ARRIVAL_CAPABILITY,
    LIVE_ACTIVITIES_FCM_CAPABILITY,
    CLIENT_CERTIFICATE_CAPABILITY,
    DEVICE_PLATFORMS_CAPABILITY,
    DOMAIN,
    HOME_MAP_CAPABILITY,
    HOME_MAP_DECOR_CAPABILITY,
    HOME_MAP_PAGE_ADD_CAPABILITY,
    LIVE_TILES_CAPABILITY,
    READY_PAGES_CAPABILITY,
    PAD_SHOW_CAPABILITY,
    PAGE_CREATE_READY_CAPABILITY,
    PAGE_EDIT_CAPABILITY,
    PAGE_VERSIONS_CAPABILITY,
    PAGE_KINDS_CAPABILITY,
    IPAD_PAGES_CAPABILITY,
    HOME_MAP_SCANS_CAPABILITY,
    HTTP_ACTIONS_CAPABILITY,
    MOVE_FINISHED_CAPABILITY,
    LIBRARY_OWNER_ID,
    PAD_DOORS_CAPABILITY,
    PAGE_IMAGES_CAPABILITY,
    PANEL_CONFIGURATION_URL,
    PHONE_COMPLICATIONS_WAKE_CAPABILITY,
    PHONE_PAGES_CAPABILITY,
    PHONE_VOICE_READ_CAPABILITY,
    PHONE_WATCH_LOOK_CAPABILITY,
    PHONE_WATCH_ROOMS_CAPABILITY,
    PHONE_WATCH_SETTINGS_CAPABILITY,
    PHONE_PAGES_LINK_CAPABILITY,
    PHONE_CONFIRMS_PAIR_CAPABILITY,
    PHONE_PAIRING_CAPABILITY,
    PLATFORMS,
    PUSH_PAIRED_BY_USER_CAPABILITY,
    SEALED_CODE_PAIRING_CAPABILITY,
    STARTER_PAGE_CAPABILITY,
    STARTER_PAGE_PAD_CAPABILITY,
    TIMED_ACTIONS_CAPABILITY,
    TIMED_ACTIONS_KINDS_CAPABILITY,
    COVER_FAVORITES_CAPABILITY,
    LIGHT_FADE_CAPABILITY,
    LIGHT_FAVORITES_CAPABILITY,
    MEDIA_FAVORITES_CAPABILITY,
    TELL_ME_WHEN_CAPABILITY,
    TILE_MARKS_CAPABILITY,
    TILE_PHOTO_EDIT_CAPABILITY,
    TILE_PHOTO_LIST_CAPABILITY,
    TILE_PHOTOS_CAPABILITY,
    TILE_TOUCH_CAPABILITY,
    WA_HMAC_NONCE_TTL_SECONDS,
    WALL_MODE_CAPABILITY,
    WALL_NEEDS_CAPABILITY,
    WATCH_ADDRESSES_CAPABILITY,
    WATCH_CONFIG_CAPABILITY,
    WATCH_CONFIG_CATALOG_CAPABILITY,
    WATCH_CONFIG_CONTROL_CENTER_CAPABILITY,
    WATCH_CONFIG_DELTA_CAPABILITY,
    WATCH_CONFIG_LIVE_CAPABILITY,
    WATCH_CONFIG_MENUS_CAPABILITY,
    WATCH_CONFIG_NOTIFICATION_STYLE_CAPABILITY,
    WATCH_CONFIG_REJECT_REPORT_CAPABILITY,
    WATCH_CONFIG_ROOMS_CAPABILITY,
    WATCH_CONFIG_SEED_CAPABILITY,
    WATCH_CONFIG_SEED_SETUP_CAPABILITY,
    WATCH_CONFIG_STATUS_PAGES_CAPABILITY,
    WATCH_CONFIG_VOICE_CAPABILITY,
    WATCH_LOGS_CAPABILITY,
    WATCH_PAIRING_CAPABILITY,
    WATCH_VOICES_CAPABILITY,
    WHO_CAPABILITY,
    WristAssistantConfigEntry,
    WristAssistantData,
)
from .control_center_move import ControlCenterMover
from .device_lookup import paired_device_name
from .device_platform import general_words, is_ipad_entry
from .entity_index import async_follow as async_follow_entity_index
from .habits_book import HabitBook, async_register_habits_commands
from .home_map_store import HomeMapStore
from .home_map_ws import async_register_home_map_commands
from .http_actions_runner import HTTPActionRunner
from .http_actions_store import HTTPActionsStore
from .http_actions_ws import async_register_http_actions_commands
from .library import clear_complication_page, rename_complication
from .listener_relay import (
    COMPLICATIONS,
    HOME_MAP,
    HTTP_ACTIONS_DELIVERY,
    WATCH_CONFIG,
    WATCH_CONFIG_DELIVERY,
    WATCH_LIBRARY,
    listener_relay,
)
from .notification_snapshot import NotificationSnapshotStore
from .notifications import (
    NotificationTokenStore,
    TokenEntry,
    phone_watch_ids,
    phones_reading_voice,
    purge_dead_token,
    resolve_push_routes,
)
from .page_images_store import PageImagesStore
from .page_images_ws import async_register_page_images_commands
from .pairing_ws import async_register_pairing_commands
from .parts_store import PartsStore
from .photo_lamps import PhotoLamps
from .photo_scene import PhotoScenes
from .photo_scene_ops import async_register_photo_scene_commands, is_shown_to_others
from .put_back import PutBack
from .room_clues import async_follow as async_follow_room_clues
from .snapshot_aspect_store import SnapshotAspectStore
from .snapshot_crop_store import SnapshotCropStore
from .snapshot_stream_store import SnapshotStreamStore
from .timed_actions import HassHooks as TimedActionsHooks
from .timed_actions import TimedActions
from .light_favorites import HassHooks as LightFavoritesHooks
from .light_favorites import LightFavorites
from .tell_me_choices import load_table as load_tell_me_table
from .tell_me_when import HassHooks as TellMeWhenHooks
from .tell_me_when import TellMeWhen
from .doorbell import Doorbells
from .live_activities import HassHooks as LiveActivitiesHooks
from .live_activities import LiveActivities
from .live_watts import LiveWatts
from .looks_store import LooksStore
from .announce import announcer
from .family_book import FamilyBook
from .device_platform import is_ipad_entry
from .pad_show import SETTING as PAD_SHOW_SETTING
from .pad_show import PadShow
from .pad_show_services import async_register as async_register_pad_services
from .subjects_ws import async_register_subjects_commands
from .frame_pictures_ws import async_register_frame_pictures_commands
from .media_picks_ws import async_register_media_picks_commands
from .tile_marks import TileMarks
from .comfort import Comfort
from .vacuum_view import VacuumView
from .wa_pair_requests import PairOfferStore, PairRequestStore
from .wa_stream_tokens import BatchSnapshotTokenStore, StreamTokenStore
from .wa_v2_views import (
    WAActionView,
    WABatchSnapshotView,
    WACameraClipView,
    WADeltaView,
    WANotificationSnapshotLiveView,
    WANotificationSnapshotView,
    WAPairRedeemView,
    WAPairStartView,
    WAPairStatusView,
    WARegisterSecretView,
    WAStreamView,
    WAVersionView,
)
from .watch_addresses import addresses_hash_for
from .watch_config_store import WatchConfigChange, WatchConfigStore, WatchConfigStoreError
from .watch_config_ws import async_register_watch_config_commands
from .watch_logs_store import WatchLogsStore
from .watch_voices_store import WatchVoicesStore
from .who import WhoBook, async_register_who_commands
from .widget_hmac import WANonceCache
from .widget_secret_store import WidgetSecretStore

_LOGGER = logging.getLogger(__name__)
SERVICE_FORCE_RESYNC = "force_resync"
SERVICE_SEND_NOTIFICATION = "send_notification"

_ACTION_SCHEMA = vol.Schema(
    {
        vol.Optional("title"): cv.string,
        vol.Optional("label"): cv.string,
        vol.Optional("domain"): cv.string,
        vol.Optional("service"): cv.string,
        vol.Optional("service_data"): dict,
        vol.Optional("entity_id"): cv.string,
        vol.Optional("state"): cv.string,
        vol.Optional("friendly_name"): cv.string,
        vol.Optional("attributes"): dict,
        vol.Optional("icon"): cv.string,
        vol.Optional("confirm"): cv.boolean,
        vol.Optional("expanded"): cv.boolean,
    }
)
_SEND_NOTIFICATION_SCHEMA = vol.Schema(
    {
        vol.Optional("message"): cv.string,
        vol.Optional("title"): cv.string,
        vol.Optional("target"): cv.string,
        vol.Optional("image"): cv.string,
        vol.Optional("actions"): vol.All(
            cv.ensure_list, [_ACTION_SCHEMA], vol.Length(min=1, max=4)
        ),
        vol.Optional("data"): dict,
        vol.Optional("sound"): cv.string,
        vol.Optional("push_type", default="alert"): vol.In(["alert", "background"]),
        # Optional per-notification snapshot sizing (the blueprint's quality
        # dropdown maps a tier to these). Omitted → default 1024px / q80. Clamped
        # downstream in capture_notification_snapshot.
        vol.Optional("snapshot_width"): vol.Coerce(int),
        vol.Optional("snapshot_quality"): vol.Coerce(int),
        vol.Optional("tag"): cv.string,
        vol.Optional("group"): cv.string,
        vol.Optional("priority"): vol.In(
            ["passive", "active", "time-sensitive", "critical"]
        ),
    }
)


def _strip_none(value):
    """Recursively drop None values from the custom push payload.

    A JSON ``null`` anywhere in the notification's custom data breaks the
    iPhone→watch mirror path — iOS can't represent null when forwarding the
    notification's userInfo to the wrist, so it drops the entire custom blob
    (including ``actions``) and the watch renders no buttons. Direct-to-watch
    delivery tolerates null, so the symptom only showed in Fast/mirror mode.
    Stripping null here is the belt-and-suspenders guard regardless of source
    (enriched attributes, or user-supplied ``data``).
    """
    if isinstance(value, dict):
        return {k: _strip_none(v) for k, v in value.items() if v is not None}
    if isinstance(value, list):
        return [_strip_none(v) for v in value if v is not None]
    return value


def _mint_snapshot_url(
    hass: HomeAssistant,
    runtime_data: WristAssistantData,
    image_source: object,
) -> tuple[str | None, str, float | None] | None:
    """Reserve a snapshot token + token-authed URL *without* capturing yet.

    Returns ``(absolute_url, token, cached_aspect)`` or None for no image
    source. The bytes are filled in by ``_capture_snapshot_into`` running in
    the background, so the capture never blocks the alert; the device's fetch
    waits briefly for the in-flight capture. ``cached_aspect`` is this camera's
    last-known snapshot width/height (None the first time we see it) so the
    client can reserve the image's footprint up front.

    The token rides in the push as ``snapshot_token``, which a current app
    redeems through the signed ``notification_snapshot`` op: that needs no
    URL in the push, since the app already knows how to reach this Home
    Assistant. The URL is for apps that predate the token. It uses the
    external HA URL when configured so the device can fetch it away from home;
    users without remote access get an internal URL that only resolves on the
    LAN. With no reachable URL at all it is None (and logged), and the token
    still serves the signed op.
    """
    if not isinstance(image_source, str) or not image_source:
        return None
    store = runtime_data.notification_snapshot_store
    token = store.reserve(entity_id=image_source)
    cached_aspect = runtime_data.snapshot_aspect_store.get(image_source)
    try:
        base = get_url(hass, prefer_external=True)
    except NoURLAvailableError:
        _LOGGER.warning(
            "No reachable Home Assistant URL; notification snapshot link for %s "
            "omitted, and only an app that sends the snapshot token shows it",
            image_source,
        )
        return None, token, cached_aspect
    url = f"{base}/api/wrist_assistant/notification/snapshot/{token}"
    return url, token, cached_aspect


async def _capture_snapshot_into(
    hass: HomeAssistant,
    runtime_data: WristAssistantData,
    image_source: str,
    token: str,
    *,
    width: int | None = None,
    quality: int | None = None,
) -> None:
    """Background: capture the camera frame and hand it to the reserved token.

    Runs concurrently with the rest of the push so a slow camera delays only the
    image, never the alert (the moment is still frozen at capture time). On
    success, remembers the snapshot's aspect for this camera so subsequent pushes
    can carry it up front. ``width``/``quality`` are the optional per-notification
    sizing (the blueprint's quality dropdown); None → integration default. Never
    raises — a failed capture marks the token failed so a waiting GET 404s and
    the client fetches the image on demand via camera_entity_id.
    """
    store = runtime_data.notification_snapshot_store
    # Apply the user's saved per-camera framing (set via the iOS app). None when
    # this camera was never framed → full-frame capture.
    crop = runtime_data.snapshot_crop_store.get(image_source)
    try:
        jpeg = await capture_notification_snapshot(
            hass, image_source, viewport=crop, width=width, quality=quality
        )
    except Exception as err:  # noqa: BLE001 — never let a bad camera kill the task
        _LOGGER.warning("Snapshot capture failed for %s: %s", image_source, err)
        jpeg = None
    if not jpeg:
        store.fail(token)
        return
    store.fulfill(token, jpeg)
    aspect = await hass.async_add_executor_job(jpeg_aspect, jpeg)
    if aspect:
        runtime_data.snapshot_aspect_store.set(image_source, aspect)


def _resolve_stream_entity(
    hass: HomeAssistant, runtime_data: WristAssistantData, entity_id: object
) -> str | None:
    """Live-streamable entity to open when a notification snapshot is tapped.

    Honors the user's explicit per-camera override (set via the iOS app) first,
    then falls back to auto-resolution by device grouping. None for non-cameras.
    """
    if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
        return None
    override = runtime_data.snapshot_stream_store.get(entity_id)
    if override:
        return override
    return resolve_stream_sibling(hass, entity_id)


# This HA install's stable instance UUID, cached for the process. Stamped onto
# every push so a multi-instance app can map the alert back to the originating
# instance (HAInstance.id is app-local, so the app keys off this server-side id).
_HA_INSTANCE_UUID: str | None = None


async def _get_ha_instance_uuid(hass: HomeAssistant) -> str | None:
    """Return this HA install's stable instance UUID (process-cached).

    ``instance_id.async_get`` reads from a Store on first call; we memoize the
    string so the hot push path doesn't touch it again. Defensive: any failure
    just skips the stamp (it's purely additive — older apps ignore it).
    """
    global _HA_INSTANCE_UUID
    if _HA_INSTANCE_UUID is None:
        try:
            _HA_INSTANCE_UUID = await ha_instance_id.async_get(hass)
        except Exception:  # noqa: BLE001 - never let the UUID lookup break a push
            _LOGGER.debug("wa: instance UUID unavailable; skipping instanceId stamp")
            return None
    return _HA_INSTANCE_UUID


def _rename_complication_pages(
    complication_store: ComplicationStore, owner: str, renames: dict[str, str]
) -> list[str]:
    """Point one owner's complication taps at pages the library gave new
    ids (``{old: new}``): the tap of a design and of each of its tap layers
    (``library.rename_complication``), each design saved as its next
    revision. A design the store refuses is logged and left as it was; its
    tap then opens the page it named, which the device no longer lists.
    Answers the names of the designs saved, for a Make a copy to list."""
    saved: list[str] = []
    for record in complication_store.list(owner):
        document = rename_complication(record.document, renames)
        if document is None:
            continue
        try:
            complication_store.save(
                owner, document, base_revision=record.revision, updated_by="library"
            )
        except ComplicationStoreError as err:
            _LOGGER.warning(
                "Could not point complication %s of %s at its renamed page: %s",
                record.id,
                owner,
                err,
            )
            continue
        name = document.get("name")
        saved.append(name.strip() if isinstance(name, str) and name.strip() else "Untitled")
    return saved


def _clear_complication_page(
    complication_store: ComplicationStore, owner: str, page_id: str
) -> None:
    """Make one owner's complication taps that opened a page it lost do
    nothing (``library.clear_complication_page``), each design saved as its
    next revision. A design the store refuses is logged and left as it was."""
    for record in complication_store.list(owner):
        document = clear_complication_page(record.document, page_id)
        if document is None:
            continue
        try:
            complication_store.save(
                owner, document, base_revision=record.revision, updated_by="library"
            )
        except ComplicationStoreError as err:
            _LOGGER.warning(
                "Could not clear a page that is gone from complication %s of %s: %s",
                record.id,
                owner,
                err,
            )


def _pad_listens(
    secret_store: WidgetSecretStore, config_store: WatchConfigStore
) -> Callable[[str], bool]:
    """Whether the home may show things on this device (``pad_show.py``): an
    iPad whose person did not turn it off. On until they do."""

    def listens(device_id: str) -> bool:
        if not is_ipad_entry(secret_store.get(device_id)):
            return False
        try:
            record = config_store.get(device_id, "behavior")
        except WatchConfigStoreError:
            return True
        return record is None or record.document.get(PAD_SHOW_SETTING) is not False

    return listens


def _device_label(
    hass: HomeAssistant, data: WristAssistantData, device_id: str
) -> str:
    """What a person calls a paired watch or iPhone, for an error they read.

    The name on its device page (a rename there wins), then the name the app
    reported, then the short form the device page falls back to
    (``device_lookup.paired_device_name``). Never the bare id: nobody knows
    their watch by it.
    """
    return paired_device_name(
        dr.async_get(hass), data.widget_secret_store.get(device_id), device_id
    )


def enrich_actions(hass: HomeAssistant, actions: list[dict]) -> list[dict]:
    """Enrich action dicts with entity state for entity-driven watch buttons.

    The watch parses actions as entity actions (requiring entity_id + state).
    This looks up the current entity state and domain-relevant attributes
    from Home Assistant and adds them to each action dict. Used by the
    ``send_notification`` service and by Tell me when's pushes
    (tell_me_when.py), whose button is frozen at the state it fires on.
    """
    _DOMAIN_ATTRS: dict[str, list[str]] = {
        "light": ["brightness"],
        "cover": ["current_position"],
        "fan": ["percentage"],
        "climate": ["temperature", "min_temp", "max_temp", "temperature_unit"],
        "media_player": ["volume_level", "is_volume_muted", "media_title", "media_artist"],
    }
    enriched = []
    for action in actions:
        a = dict(action)
        entity_id = a.get("entity_id")
        if entity_id:
            state_obj = hass.states.get(entity_id)
            if state_obj:
                a.setdefault("state", state_obj.state)
                a.setdefault(
                    "friendly_name",
                    state_obj.attributes.get("friendly_name", entity_id),
                )
                domain = entity_id.split(".")[0]
                attrs: dict = {}
                for key in _DOMAIN_ATTRS.get(domain, []):
                    # HA keeps attribute keys present-but-None when a light
                    # is off (brightness=None, etc.). A JSON null in the
                    # custom payload breaks the iPhone→watch notification
                    # mirror path: iOS can't represent null when forwarding
                    # the notification's userInfo to the wrist, so it drops
                    # the whole `actions` blob and the watch shows no
                    # buttons. (Direct-to-watch delivery tolerates it, which
                    # is why only Fast/mirror mode lost buttons when off.)
                    # Only copy real values.
                    val = state_obj.attributes.get(key)
                    if val is not None:
                        attrs[key] = val
                if attrs:
                    a.setdefault("attributes", attrs)
        enriched.append(a)
    return enriched


async def _deliver_push(
    hass: HomeAssistant,
    data: WristAssistantData,
    *,
    title: str | None,
    message: str | None,
    image_source: object = None,
    enriched_actions: list | None = None,
    extra_data: dict | None = None,
    sound: str | None = None,
    push_type: str = "alert",
    target_watch_ids: list[str] | None = None,
    snapshot_width: int | None = None,
    snapshot_quality: int | None = None,
) -> dict:
    """Build the notification payload and deliver it via the relay.

    Shared by the ``send_notification`` service and the v2
    ``send_test_notification`` op. Captures the camera snapshot (applying the
    user's saved crop), sets the WA_ACTIONS category whenever there's custom
    content to render, resolves the targets to their per-platform token maps,
    and pushes to each honoring its delivery mode.

    ``enriched_actions`` must already be enriched (callers that accept raw
    action dicts run them through ``enrich_actions`` first). ``target_watch_ids``
    selects which watches (or iPhones) to push to; ``None`` broadcasts to every
    watch. ``failures`` is keyed by the id each failed token is filed under.
    Returns ``{"sent", "failed", "failures"}``; raises HomeAssistantError
    when the APNs client is unavailable, no target is registered, or every push
    fails — matching the prior service behavior.
    """
    client = data.apns_client
    if client is None:
        raise HomeAssistantError(
            "HouseLit could not start sending notifications. Check the "
            "Home Assistant logs for details, then reload the integration."
        )
    store = data.notification_store

    extra_data = dict(extra_data or {})
    if enriched_actions:
        extra_data["actions"] = enriched_actions

    # Snapshot: when an `image:` source is passed (a `camera.*` OR an `image.*`
    # entity, e.g. a 3D-printer job snapshot), reserve the token + URL now
    # (instant) and embed it, then capture the frame in the background so a slow
    # source delays only the image, not the alert. The device fetches the URL on
    # arrival; WANotificationSnapshotView waits briefly for the in-flight
    # capture. A pre-built `snapshot_url` is honored as-is.
    #
    # The token rides on its own as `snapshot_token` too. A current app sends
    # it in the signed `notification_snapshot` op, so the picture needs a
    # paired device and not just the push. The URL stays for apps that
    # predate the token, for one release, and then goes.
    snapshot_token: str | None = None
    if image_source is not None and not extra_data.get("snapshot_url"):
        minted = _mint_snapshot_url(hass, data, image_source)
        if minted:
            snapshot_url, snapshot_token, snapshot_aspect = minted
            extra_data["snapshot_token"] = snapshot_token
            if snapshot_url:
                extra_data["snapshot_url"] = snapshot_url
            # Aspect (cached from this camera's last snapshot) lets the client
            # reserve the image's footprint up front so nothing resizes when the
            # image arrives. Absent on the first push per camera; learned then.
            if snapshot_aspect:
                extra_data["snapshot_aspect"] = snapshot_aspect
        # Carry the source camera whenever the image is a camera — set regardless
        # of whether the snapshot URL was minted. The client uses it to
        # (a) open the live stream on a snapshot tap, and (b) fetch the image on
        # demand when the embedded URL 404s (capture still in flight and slow, or
        # the URL isn't reachable from where the device is) — so the notification
        # still shows an image instead of buttons-only.
        if isinstance(image_source, str) and image_source.startswith("camera."):
            extra_data.setdefault("camera_entity_id", image_source)
            # The snapshot variant can't stream — hand the watch the device's
            # live-streamable sibling so the tapped-open view plays live.
            stream_entity = _resolve_stream_entity(hass, data, image_source)
            if stream_entity:
                extra_data.setdefault("camera_stream_entity_id", stream_entity)
        elif isinstance(image_source, str) and image_source.startswith("image."):
            # An `image.*` source (e.g. a 3D-printer snapshot) can't stream, but
            # the watch can deep-link a snapshot tap to that entity's on-device
            # image view (where it can be zoomed and refreshed). Carry the entity
            # id for that tap target; the id is instance-scoped by the push's
            # stamped instanceId, so the view fetches from the origin instance.
            extra_data.setdefault("image_entity_id", image_source)

    # Start the capture now so it overlaps payload build + the APNs/relay send;
    # by the time the device GETs the URL the bytes are often already there.
    # image_source is a str whenever snapshot_token is set (only that branch
    # mints one).
    if snapshot_token is not None and isinstance(image_source, str):
        hass.async_create_task(
            _capture_snapshot_into(
                hass,
                data,
                image_source,
                snapshot_token,
                width=snapshot_width,
                quality=snapshot_quality,
            ),
            name=f"wa_snapshot_capture_{snapshot_token[:8]}",
        )

    # Every *visible* push carries the WA_ACTIONS category. Three reasons it must:
    #   • a snapshot-only push (no action rows) — else it degrades to a plain
    #     system notification with no image;
    #   • a camera push whose send-time capture failed (no snapshot_url) — so the
    #     client renders and can fetch the image on demand from `camera_entity_id`,
    #     rather than silently degrading to buttons-only;
    #   • a plain title+message push (no actions, no camera) — because the iPhone
    #     app suppresses any non-WA_ACTIONS notification while it is foreground
    #     (see `willPresent` in WristAssistantApp.swift), so a category-less plain
    #     alert never surfaces there at all. Carrying WA_ACTIONS routes it through
    #     the shared NotificationContentView, which renders title/message cleanly
    #     with no rows and no image — verified safe on both the iPhone content
    #     extension and the watch Long Look.
    # Only the silent `background` (content-available) push stays uncategorized —
    # it has no visible UI to render. The action/snapshot/camera checks are kept
    # so this stays purely additive: anything categorized before still is.
    category = (
        "WA_ACTIONS"
        if (
            push_type == "alert"
            or enriched_actions
            or extra_data.get("snapshot_url")
            or extra_data.get("snapshot_token")
            or extra_data.get("camera_entity_id")
        )
        else None
    )
    # Stamp the originating HA instance's stable UUID so a multi-instance app can
    # map the alert back to the right instance — and the watch can auto-switch to
    # it on tap. Additive + global: HAInstance.id is app-local (per install), so
    # the app keys off this server-stamped UUID. setdefault so an explicit caller
    # override wins; older apps simply ignore the field. Survives _strip_none (a
    # non-empty string). Covers the test-notification path too — it routes through
    # _deliver_push.
    ha_uuid = await _get_ha_instance_uuid(hass)
    if ha_uuid:
        extra_data.setdefault("instanceId", ha_uuid)
    # Default interruption-level to "active": alerts + haptic when the user is
    # available, but respects Focus / Do Not Disturb / sleep.
    extra_data.setdefault("priority", "active")
    # Strip any None values so a JSON null can't break the mirror path.
    extra_data = _strip_none(extra_data)

    # Resolve the targets to the tokens to send to, routing per each watch's
    # "delivery_mode" (resolve_push_routes in notifications.py). "mirror"
    # (default): the phones of the watch's Home Assistant user (iOS mirrors to
    # the wrist in ~1s; nothing when the phone is away). "direct": the watch's
    # own token (reliable when away; ~15s when the phone is present). Each
    # falls back to the other. One device token is sent once per alert. A
    # silent background push goes only to a watch's own token: iOS does not
    # mirror a content-available push to the wrist.
    routes = resolve_push_routes(
        data.widget_secret_store.all_entries,
        store.all_entries,
        store.delivery_modes(),
        target_watch_ids,
        push_type=push_type,
    )
    for route in routes:
        _LOGGER.debug(
            "deliver_push routing targets=%s -> id=%s platform=%s",
            route.targets,
            route.store_id,
            route.entry.platform,
        )
    if not routes:
        names = ", ".join(
            _device_label(hass, data, wid) for wid in target_watch_ids or ()
        )
        if push_type == "background":
            # A silent push goes to a watch's own registration only (see
            # resolve_push_routes), so the fix is always on the watch.
            if names:
                raise HomeAssistantError(
                    f"{names} has not registered for background pushes. They go "
                    "to a watch only: open HouseLit on it once, then try "
                    "again."
                )
            raise HomeAssistantError(
                "No watch has registered for background pushes yet. Open "
                "HouseLit on the watch once, then try again."
            )
        if names:
            raise HomeAssistantError(
                f"{names} has not registered for notifications yet. Open "
                "HouseLit on it once, then try again."
            )
        raise HomeAssistantError(
            "No watch has registered for notifications yet. Pair a watch in the "
            "HouseLit panel, then open the app on it once."
        )

    sent = 0
    failure_map: dict[str, str] = {}
    routed: list[tuple[str, TokenEntry]] = [
        (route.store_id, route.entry) for route in routes
    ]

    async def _send_one(watch_id: str, tok_entry: TokenEntry) -> tuple[bool, str | None, str]:
        # A mirrored (iOS) push with no sound delivers to the wrist silently AND
        # without a haptic — the user never perceives it. Force at least the
        # default alert sound when the chosen token is the companion iPhone.
        # Only there: an FCM push (android, wearos) is a data message the app
        # draws itself, and it picks its own sound, so none is forced on it.
        # A silent background push never carries a sound: the relay would put
        # it beside content-available.
        target_sound = sound
        if push_type == "background":
            target_sound = None
        elif tok_entry.platform == "ios" and not target_sound:
            target_sound = "default"
        return await client.send_push(
            watch_id=watch_id,
            device_token=tok_entry.device_token,
            title=title,
            body=message,
            category=category,
            data=extra_data,
            sound=target_sound,
            push_type=push_type,
            environment=tok_entry.environment,
            platform=tok_entry.platform,
        )

    # Fan out: every watch's relay round trip runs concurrently, so a
    # multi-watch household gets the alert on all wrists at once instead of
    # one relay RTT apart. Exceptions are folded into failure_map so one bad
    # target never hides the others' results.
    results = await asyncio.gather(
        *(_send_one(wid, tok) for wid, tok in routed), return_exceptions=True
    )
    for (watch_id, tok_entry), result in zip(routed, results, strict=True):
        if isinstance(result, BaseException):
            _LOGGER.warning(
                "deliver_push raised for watch_id=%s platform=%s: %s",
                watch_id,
                tok_entry.platform,
                result,
            )
            failure_map[watch_id] = "exception"
            continue
        success, reason, used_env = result
        if success:
            sent += 1
            _LOGGER.debug(
                "deliver_push delivered watch_id=%s platform=%s env=%s",
                watch_id,
                tok_entry.platform,
                used_env,
            )
            if used_env != tok_entry.environment:
                # Only while the entry still holds the token that was sent; a
                # token registered during the send is not overwritten.
                store.register_if_current(
                    watch_id,
                    tok_entry.device_token,
                    platform=tok_entry.platform,
                    environment=used_env,
                )
        else:
            purge_dead_token(store, watch_id, tok_entry, reason)
            failure_map[watch_id] = reason or "unknown"

    if failure_map and sent == 0:
        reasons = ", ".join(
            f"{_device_label(hass, data, wid)}: {r}" for wid, r in failure_map.items()
        )
        raise HomeAssistantError(
            f"No notification could be sent ({reasons}). If a device was "
            "reinstalled, open HouseLit on it once so it registers again."
        )

    if failure_map:
        reasons = ", ".join(f"{wid}: {r}" for wid, r in failure_map.items())
        _LOGGER.warning("Some push notifications failed: %s", reasons)

    return {"sent": sent, "failed": len(failure_map), "failures": failure_map}


# entry.data flag marking that the one-time "Connected watches" disable has
# run for this entry. See _disable_connected_watches_once.
_CONNECTED_WATCHES_DISABLED_FLAG = "connected_watches_default_disabled"


async def _disable_connected_watches_once(
    hass: HomeAssistant, entry: WristAssistantConfigEntry
) -> None:
    """One-time: disable the 'Connected watches' sensor for existing entries.

    `_attr_entity_registry_enabled_default = False` only takes effect when an
    entity is first registered, so users who installed before that default was
    set keep the entity enabled on upgrade. This flips it off once for them.

    Guarded by a flag in entry.data so it runs a single time: a user who
    deliberately re-enables the sensor afterward won't have it disabled again
    on the next restart. We only touch entities that are currently enabled
    (disabled_by is None), so a user who already hid it by hand is untouched
    either way."""
    if entry.data.get(_CONNECTED_WATCHES_DISABLED_FLAG):
        return

    ent_reg = er.async_get(hass)
    unique_id = f"wrist_assistant_{entry.entry_id}_active_watches"
    entity_id = ent_reg.async_get_entity_id("sensor", DOMAIN, unique_id)
    if entity_id is not None:
        reg_entry = ent_reg.async_get(entity_id)
        if reg_entry is not None and reg_entry.disabled_by is None:
            ent_reg.async_update_entity(
                entity_id, disabled_by=er.RegistryEntryDisabler.INTEGRATION
            )
            _LOGGER.debug("Disabled legacy-enabled 'Connected watches' sensor")

    # Mark done regardless of whether the entity existed — a fresh install
    # already gets it disabled by default, so we never need to run again.
    hass.config_entries.async_update_entry(
        entry, data={**entry.data, _CONNECTED_WATCHES_DISABLED_FLAG: True}
    )


# entry.data flag marking that the one-time statistics-unit cleanup has run.
_STATS_UNITS_DROPPED_FLAG = "stats_units_dropped"

# Unique-id suffixes of the MEASUREMENT sensors whose redundant unit
# ("watches"/"phones"/"entities") was dropped. Their long-term statistics
# metadata still carries the old unit, so the recorder raises a `units_changed`
# repair per sensor on upgrade. See _clear_stale_statistic_units_once.
_DROPPED_UNIT_SUFFIXES = (
    "_active_watches",
    "_watch_count",
    "_phone_count",
    "_monitored_entities",
    "_subscribed_entities",
)


async def _clear_stale_statistic_units_once(
    hass: HomeAssistant, entry: WristAssistantConfigEntry
) -> None:
    """One-time: realign statistics metadata after dropping redundant units.

    These count sensors carry `state_class = MEASUREMENT`, so the recorder
    minted long-term statistics tagged with their original unit. A later change
    dropped those units as redundant (the label already says "watches"), but the
    stored statistics metadata still holds the old unit — so on upgrade the
    recorder raises one `units_changed` repair per sensor ("the unit … changed
    to '' which can't be converted to … 'entities'").

    We rewrite each sensor's statistics metadata unit to None — exactly what the
    repair's recommended "update the historic values without converting" button
    does — so the recorder's hourly statistics validation stops re-reporting the
    mismatch. That validation only runs at xx:50, though, so to also clear any
    *already-raised* repair on this first restart we delete the issue outright;
    rewriting the metadata is what keeps it from coming back at the next pass.
    Done automatically here so existing users never see the repair. Guarded by an
    entry.data flag; fresh installs never had a unit, so this is a no-op for
    them."""
    if entry.data.get(_STATS_UNITS_DROPPED_FLAG):
        return
    # The metadata lives in the recorder DB; nothing to update without it. Skip
    # without setting the flag so we retry on the next start once it's loaded.
    if "recorder" not in hass.config.components:
        return

    # statistic_id == entity_id for sensor statistics. Resolve the affected
    # entities from the registry (per-watch ids vary, so match by suffix).
    ent_reg = er.async_get(hass)
    statistic_ids = [
        reg_entry.entity_id
        for reg_entry in er.async_entries_for_config_entry(ent_reg, entry.entry_id)
        if reg_entry.domain == "sensor"
        and reg_entry.unique_id.endswith(_DROPPED_UNIT_SUFFIXES)
    ]

    if statistic_ids:
        try:
            # Imported lazily: only needed on this one-time path, and keeps the
            # module importable if the recorder API ever shifts.
            from homeassistant.components.recorder.statistics import (
                async_update_statistics_metadata,
            )

            for statistic_id in statistic_ids:
                # A count has no unit class either. Naming it is required:
                # since HA 2026.10 a unit change without a unit class is
                # reported as deprecated, and from 2026.11 it raises.
                async_update_statistics_metadata(
                    hass,
                    statistic_id,
                    new_unit_class=None,
                    new_unit_of_measurement=None,
                )
                # Clear any repair already raised for this sensor. The issue is
                # owned by the `sensor` recorder platform (not our DOMAIN), keyed
                # `units_changed_<statistic_id>`. Deleting a non-existent issue
                # is a no-op, so this is safe whether or not the repair showed.
                ir.async_delete_issue(
                    hass, "sensor", f"units_changed_{statistic_id}"
                )
        except (ImportError, TypeError):
            # An older Home Assistant: no such function (ImportError), or one
            # without the unit class argument (TypeError). Its recorder never
            # stored the unit class this rewrites around, and a fresh install
            # never had the old unit, so there is nothing to tidy and nothing
            # for the user to dismiss. No warning, no traceback.
            _LOGGER.debug(
                "No statistics units to realign on this Home Assistant version",
                exc_info=True,
            )
        except Exception:  # noqa: BLE001 — cosmetic cleanup must never fail setup
            # The recorder API is stable, but should it ever change, a failed
            # statistics tidy-up should degrade to "user dismisses the repair by
            # hand", never to "the integration won't start".
            _LOGGER.warning(
                "Could not realign statistics units; the 'units changed' repair "
                "may need to be dismissed manually",
                exc_info=True,
            )
        else:
            _LOGGER.debug(
                "Realigned statistics metadata (dropped unit) for %d sensor(s): %s",
                len(statistic_ids),
                ", ".join(statistic_ids),
            )

    hass.config_entries.async_update_entry(
        entry, data={**entry.data, _STATS_UNITS_DROPPED_FLAG: True}
    )


CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


async def async_setup(hass: HomeAssistant, _config: dict[str, Any]) -> bool:
    """Open the version route as soon as Home Assistant sets this integration
    up, before the entry loads its stores. Until now it was 404 there, which
    an app reads as an integration too old to have the route. With no entry
    loaded it answers 503 ``restarting``. It needs nothing from the entry and
    outlives a reload, so it is registered once, here."""
    hass.http.register_view(WAVersionView(hass))
    return True


async def async_setup_entry(hass: HomeAssistant, entry: WristAssistantConfigEntry) -> bool:
    """Set up HouseLit from a config entry."""
    coordinator = DeltaCoordinator(hass)
    # The coordinator listens to state changes from its constructor. Home
    # Assistant runs the on_unload callbacks of a setup that fails partway,
    # so registering its shutdown first means a failed setup never leaves
    # that listener running. A normal unload shuts it down too, and a second
    # shutdown does nothing.
    entry.async_on_unload(coordinator.async_shutdown)
    # The product was renamed to HouseLit. An entry made before keeps the title
    # it was made with, so it is renamed here once. A title the person chose
    # themselves stays as it is.
    if entry.title == "Wrist Assistant":
        hass.config_entries.async_update_entry(entry, title="HouseLit")
    camera_stream_coordinator = CameraStreamCoordinator()
    notification_store = NotificationTokenStore(hass)
    await notification_store.async_load()
    widget_secret_store = WidgetSecretStore(hass)
    await widget_secret_store.async_load()
    # The secret store decides whether a device exists. A poll from a device
    # removed while its request was in flight opens no session and gets no body.
    coordinator.attach_device_check(
        lambda watch_id: widget_secret_store.get(watch_id) is not None
    )
    # Each watch's and iPhone's address record rides its poll as a hash
    # (watch_addresses.py).
    coordinator.attach_addresses(
        lambda watch_id: addresses_hash_for(hass, widget_secret_store, watch_id)
    )
    # Whether a watch's iPhone may still move its setup here rides its poll,
    # so a watch that was told to wait hears when the wait is over.
    coordinator.attach_move_wait(
        lambda watch_id: (
            widget_secret_store.may_await_move(watch_id)
            if widget_secret_store.is_paired_watch(watch_id)
            else None
        )
    )
    # What a device last reported rides its poll, so it reports again after a
    # restored backup or a new pair left the store behind.
    coordinator.attach_stored_metadata(widget_secret_store.stored_metadata)
    # Step 6, once per install: an iPhone's push token filed under its
    # companion watch moves to the phone's own id, where it now lives and
    # where routing pairs it with the watches of the same user.
    try:
        notification_store.migrate_ios_tokens_to_phones(widget_secret_store.all_entries)
    except Exception:
        _LOGGER.exception("Moving iPhone push tokens to their phones failed; continuing setup")
    stream_token_store = StreamTokenStore()
    batch_snapshot_token_store = BatchSnapshotTokenStore()
    # Removing a device takes back the stream tokens it has not used yet,
    # along with closing the streams it has running.
    camera_stream_coordinator.attach_token_stores(
        (stream_token_store, batch_snapshot_token_store)
    )
    # Watches waiting for a user to confirm their pairing code. Memory only:
    # a restart drops them and the watch asks for a new code.
    pair_request_store = PairRequestStore()
    # The panel's QR offers for an iPhone. Memory only, like the codes: a
    # restart drops them and the panel shows a new one.
    pair_offer_store = PairOfferStore()
    notification_snapshot_store = NotificationSnapshotStore()
    snapshot_crop_store = SnapshotCropStore(hass)
    await snapshot_crop_store.async_load()
    snapshot_stream_store = SnapshotStreamStore(hass)
    await snapshot_stream_store.async_load()
    snapshot_aspect_store = SnapshotAspectStore(hass)
    await snapshot_aspect_store.async_load()
    batch_snapshot_settings_store = BatchSnapshotSettingsStore(hass)
    await batch_snapshot_settings_store.async_load()
    complication_store = ComplicationStore(hass)
    await complication_store.async_load()
    # Designs whose device went away before this build released them (or
    # whose watch came back under a new id) belong in the Library, not under
    # an id nothing signs with. The owners listing sweeps too; this catches
    # them before any panel opens. Housekeeping only: a failure here must not
    # fail setup and take notifications and cameras down with it.
    try:
        released = complication_store.release_orphans(
            set(widget_secret_store.all_watch_ids), updated_by="orphan-sweep"
        )
    except Exception:
        _LOGGER.exception("Orphaned complication sweep failed; continuing setup")
        released = []
    if released:
        _LOGGER.info("Released orphaned complication owner(s) into the Library: %s", released)
    # Parts: the panel's library of saved layer sets. Nothing else reads it,
    # so it is loaded here and handed straight to the WebSocket commands.
    parts_store = PartsStore(hass)
    await parts_store.async_load()
    # The home's own looks for a tile, for the page editors.
    looks_store = LooksStore(hass)
    await looks_store.async_load()
    # Card previews: one PNG per record for the panel's Browse grid. Records
    # deleted while the integration was down leave a preview behind, so the
    # sweep runs here, once, against what the store still holds.
    card_preview_store = CardPreviewStore(hass)
    await card_preview_store.async_load()
    try:
        await card_preview_store.async_prune(
            {
                (owner, record.id)
                for owner in complication_store.owners()
                for record in complication_store.list(owner)
            }
        )
    except Exception:
        _LOGGER.exception("Card preview sweep failed; continuing setup")
    # Watch config documents (the phone's pages in step 1). An unreadable file
    # is contained inside the store and never fails setup. The store asks the
    # secret store whether a watch is paired before the panel may create that
    # watch's first record; it is handed questions, not the secret store.
    # An iPhone never has a watch's config, but it owns its own pages and
    # settings (phone pages): the second question keeps every write for an
    # iPhone to the phone's kinds and settings, and lets the panel start a
    # phone's first record of one of them. The third keeps a page link from
    # making the first record of a watch whose iPhone may still move its own
    # setup here (the panel's `has_iphone`).
    #
    # The store also keeps the home's one library of pages, status pages and
    # menus, which every device's records are built from (library.py). The
    # first start with it builds the library from the records; a page it
    # gives a new id there (another device's different page held the id) is
    # followed into that device's complication taps, which live in the
    # complication store loaded above. A menu the library makes is named
    # after its device.
    def _device_name(owner: str) -> str | None:
        secret_entry = widget_secret_store.get(owner)
        if secret_entry is None:
            return None
        return paired_device_name(dr.async_get(hass), secret_entry, owner)

    def _rename_pages(owner: str, renames: dict[str, str]) -> list[str]:
        return _rename_complication_pages(complication_store, owner, renames)

    def _clear_page(owner: str, page_id: str) -> None:
        _clear_complication_page(complication_store, owner, page_id)

    watch_config_store = WatchConfigStore(
        hass,
        is_paired=widget_secret_store.is_paired_watch,
        is_iphone=widget_secret_store.is_paired_iphone,
        may_await_move=widget_secret_store.may_await_move,
        device_name=_device_name,
        rename_pages=_rename_pages,
        clear_page=_clear_page,
        any_paired=lambda: bool(widget_secret_store.all_watch_ids),
        is_ipad=lambda owner: is_ipad_entry(widget_secret_store.get(owner)),
    )
    await watch_config_store.async_load()
    # Custom complications ride the watch's long-poll: the owner's store
    # token on every reply, the watch's ack on every request, and a panel
    # save wakes the parked poll so the watch pulls at once.
    coordinator.attach_complication_store(complication_store)
    # Watch config rides it too: the signer's revision of every kind a watch
    # applies on every reply, and a save of any of them wakes that owner's
    # parked poll so the watch pulls at once, with no phone in the path. The
    # store only knows it has listeners; the coordinator's listener picks the
    # seven kinds and leaves the complication token alone (renotify=False).
    coordinator.attach_watch_config_store(watch_config_store)
    entry.async_on_unload(
        watch_config_store.async_add_listener(coordinator.watch_config_changed)
    )
    # An iPhone owns no voice. Its reply names the voice it reads from its
    # user's watches, and a save of one of those wakes it.
    coordinator.attach_phone_voice(
        read=lambda device_id: (
            watch_config_store.newest_record(
                phone_watch_ids(widget_secret_store.all_entries, device_id), "voice"
            )
            if widget_secret_store.is_paired_iphone(device_id)
            else None
        ),
        readers=lambda watch_id: phones_reading_voice(
            widget_secret_store.all_entries, watch_id
        ),
    )
    # Each watch's installed speech voices, for the panel's Watch voice
    # picker. The poll asks a watch for its list when the hash it reports is
    # not the stored one; an unreadable file is logged and starts empty.
    watch_voices_store = WatchVoicesStore(hass)
    await watch_voices_store.async_load()
    coordinator.attach_watch_voices_store(watch_voices_store)
    # The home's HTTP action library (step 4d batch 4): one record for every
    # device, its revision on every delta reply, and a save or a hand-over
    # wakes every parked poll so each watch pulls the new public list. An
    # unreadable file is contained in the store and never fails setup. The
    # runner sends an action for a device or for the panel's Test, and closes
    # its sessions on unload.
    http_actions_store = HTTPActionsStore(hass)
    await http_actions_store.async_load()
    coordinator.attach_http_actions_store(http_actions_store)
    entry.async_on_unload(
        http_actions_store.async_add_listener(coordinator.http_actions_changed)
    )
    http_action_runner = HTTPActionRunner(hass)
    # The home's page background photos (step 4d batch 6). A photo no page
    # names, nor any older pages revision the panel could restore, is
    # marked, and deleted seven days later, by a sweep that runs
    # here once and then after every write of any watch's pages, whoever
    # made it: every such write reaches the watch config store's listeners.
    # Housekeeping only: a failed sweep must not fail setup.
    # A library page no device picks counts as a history document, so its
    # photo stays until the page is deleted from the library.
    page_images_store = PageImagesStore(
        hass,
        pages=lambda: watch_config_store.documents("pages"),
        history=watch_config_store.page_photo_history,
    )
    await page_images_store.async_load()
    try:
        await page_images_store.async_start()
    except Exception:
        _LOGGER.exception("Page photo sweep failed; continuing setup")
    entry.async_on_unload(
        watch_config_store.async_add_listener(page_images_store.pages_changed)
    )
    # The home's map (home_map_store.py): saved by the iPhone and the panel,
    # read by every device, its rev on every delta reply as `home_map_rev`.
    # Any save wakes every parked poll, so each watch hears the new rev at
    # once and fetches the map. An unreadable file is left alone and refused.
    home_map_store = HomeMapStore(hass)
    await home_map_store.async_load()
    coordinator.attach_home_map_store(home_map_store)
    entry.async_on_unload(home_map_store.async_add_listener(coordinator.home_map_changed))
    # Each Home Assistant user's client certificate (link removal, step 4): a
    # phone hands it over sealed, every device of that user fetches it sealed,
    # and the user's revision rides the poll. A change wakes the parked polls
    # of that user's devices. An unreadable file is left alone and refused.
    client_certificate_store = ClientCertificateStore(hass)
    await client_certificate_store.async_load()

    def _bound_user(watch_id: str) -> str | None:
        secret_entry = widget_secret_store.get(watch_id)
        return secret_entry.user_id if secret_entry is not None else None

    coordinator.attach_client_certificate_store(client_certificate_store, _bound_user)
    entry.async_on_unload(
        client_certificate_store.async_add_listener(coordinator.client_certificate_changed)
    )
    # An HTTP action that presents a client certificate sends its user's
    # from here, and a change of that user's record drops the runner's
    # session for the old one.
    entry.async_on_unload(
        http_action_runner.attach_client_certificate_store(client_certificate_store)
    )
    # Each device's latest log upload, for its diagnostics download. The start
    # of day drops index entries whose file is gone and stray files.
    # Housekeeping only: a failure must not fail setup.
    watch_logs_store = WatchLogsStore(hass)
    await watch_logs_store.async_load()
    try:
        await watch_logs_store.async_start()
    except Exception:
        _LOGGER.exception("Watch log sweep failed; continuing setup")

    # Register server capabilities
    # HA-owned custom complications: iOS checks this before offering the
    # read-only replica screen and the complications_sync / restore ops.
    coordinator.register_capability("custom_complications")
    # The iPhone is a complication owner in its own right: the app checks this
    # before pulling its own records for the lock screen widgets.
    coordinator.register_capability("custom_complications_iphone")
    # A slot holds one document per shape: the create batch and the store both
    # take several records at one slot as long as they draw different shapes
    # (the (slot, shape) check in wa_v2_views.py, _op_complications_create).
    # The iPhone app checks this before moving its presets across as one
    # document per shape, since an older server would refuse the second one as
    # a slot conflict.
    coordinator.register_capability("custom_complications_slot_per_shape")
    # The preset move's read-only status op (wa_v2_views.py,
    # _op_complications_move_status): which derived ids are live or
    # tombstoned, and the token the watch has applied. The app deletes a
    # moved preset only on that proof, so without this capability it never
    # starts a move.
    coordinator.register_capability("custom_complications_move_status")
    coordinator.register_capability("gzip")
    coordinator.register_capability("slim_payloads")
    # Lean delta replies (api.py, DeltaCoordinator._lean_reply): a poll with
    # `lean: true` gets only what differs from what it holds, `caps_hash`
    # stands in for the capability list, and `epoch` names the cursor's
    # coordinator. Also promises that a need_entities reply keeps the
    # device's cursor or answers 410, and that changes are buffered with no
    # session open. The watch sends `lean` only when it sees this.
    coordinator.register_capability("delta_lean")
    coordinator.register_capability("camera_batch")
    # Progressive batch snapshot stream: one connection serves N cameras, each
    # JPEG flushed as it's ready (op=snapshots_open → /v2/snapshots/<token>).
    coordinator.register_capability("batch_camera_snapshots")
    coordinator.register_capability("camera_devices")
    coordinator.register_capability("push_notifications")
    # Watch transport over HMAC. The watch app uses this to confirm v2 ops
    # (full vocabulary on /v2/action, long-poll on /v2/delta, camera streams
    # via /v2/stream/<token> handshake) are available before sending
    # bearer-free requests.
    coordinator.register_capability("watch_hmac_v2")
    # Long-term statistics as a chart source (op=statistics). Cheap to
    # advertise, and it lets iOS hide the control on a box whose integration
    # predates it rather than letting the watch ask and get nothing back.
    coordinator.register_capability("statistics_series")
    # The watch config ops (wa_v2_views.py, _op_watch_config_get and
    # _op_watch_config_put). The phone keeps its pages to itself unless it
    # sees this, so an older integration is never sent a request it would
    # answer with "unknown op".
    coordinator.register_capability(WATCH_CONFIG_CAPABILITY)
    # The watch config live line (watch_config_ws.py, watch_config/subscribe):
    # an open phone app hears about a panel save at once instead of on its
    # next foreground. Advertised apart from the ops so a phone can tell an
    # integration that stores its config from one that also announces saves.
    coordinator.register_capability(WATCH_CONFIG_LIVE_CAPABILITY)
    # The unreadable report on watch_config_get (`unreadable_revision`): a
    # device that fetched a revision it could not decode says so, and the
    # panel shows it instead of reading that save as delivered.
    coordinator.register_capability(WATCH_CONFIG_REJECT_REPORT_CAPABILITY)
    # The `catalog` kind: the phone's library of HTTP actions and status
    # pages, published for the panel's tile picker (an older phone lists its
    # macros too; macros were removed and the panel ignores that list). The
    # phone sends it only when it sees this, since an older integration
    # refuses the kind.
    coordinator.register_capability(WATCH_CONFIG_CATALOG_CAPABILITY)
    # The `menus` kind: the Anywhere menu, the Entity quick menu and the page
    # switcher's style, named on the delta reply and editable (and creatable
    # for a paired watch) in the panel. The phone mirrors its menus and the
    # watch pulls them only when it sees this, since an older integration
    # refuses the kind.
    coordinator.register_capability(WATCH_CONFIG_MENUS_CAPABILITY)
    # The `voice`, `notification_style` and `status_pages` kinds (step 4d
    # batch 2), each like `menus`: named on the delta reply and editable (and
    # creatable for a paired watch) in the panel. The phone mirrors a kind and
    # the watch pulls it only when it sees that kind's capability, since an
    # older integration refuses the kind.
    coordinator.register_capability(WATCH_CONFIG_VOICE_CAPABILITY)
    coordinator.register_capability(WATCH_CONFIG_NOTIFICATION_STYLE_CAPABILITY)
    coordinator.register_capability(WATCH_CONFIG_STATUS_PAGES_CAPABILITY)
    # The `control_center` kind (step 4d batch 5), the watch's Control Center
    # list, the same way.
    coordinator.register_capability(WATCH_CONFIG_CONTROL_CENTER_CAPABILITY)
    # The `rooms` kind (step 8), the rooms of a home that is not the watch's
    # main house, the same way.
    coordinator.register_capability(WATCH_CONFIG_ROOMS_CAPABILITY)
    # A watch's seed: its own watch settings or notification style, sent
    # once when Home Assistant holds no record of the kind.
    coordinator.register_capability(WATCH_CONFIG_SEED_CAPABILITY)
    # The same seed for the watch's own setup of a home (pages, menus, voice,
    # status pages, Control Center list), into an empty record only, once the
    # watch's iPhone can no longer move its setup here.
    coordinator.register_capability(WATCH_CONFIG_SEED_SETUP_CAPABILITY)
    # `watch_config` on every delta reply and the wake on a save (attached
    # above): the watch's trigger to pull its own pages, behavior, menus,
    # voice, notification style, status pages, Control Center list and rooms.
    coordinator.register_capability(WATCH_CONFIG_DELTA_CAPABILITY)
    # The watch's voice list (watch_voices_store.py): `voices_hash` read on
    # every poll, `voices_wanted` on the reply, and the watch_voices_put op.
    # The watch reports its voices only when it sees this.
    coordinator.register_capability(WATCH_VOICES_CAPABILITY)
    # Pairing by code (wa_v2_views.py, WAPairStartView, and pairing_ws.py): a
    # watch with no iPhone offers it only when /version lists this.
    coordinator.register_capability(WATCH_PAIRING_CAPABILITY)
    # Sealed code pairing (wa_pair_requests.validate_pair_start, the confirm
    # in pairing_ws.py, WAPairStatusView): a device sends an X25519 public
    # key in place of its secret only when /version lists this.
    coordinator.register_capability(SEALED_CODE_PAIRING_CAPABILITY)
    # iPhone pairing with no Home Assistant token: the panel's QR offer,
    # WAPairRedeemView, an iPhone by code, and the signed rekey op.
    coordinator.register_capability(PHONE_PAIRING_CAPABILITY)
    # An iPhone confirms its watch's code with the signed pair_lookup and
    # pair_confirm ops, for its own user (wa_v2_views.py).
    coordinator.register_capability(PHONE_CONFIRMS_PAIR_CAPABILITY)
    # Each paired watch's and iPhone's home network and internet address
    # (watch_addresses.py): the signed addresses_get and addresses_set ops,
    # and `addresses` on the device's delta reply (attached above). The
    # device asks for its addresses after pairing, and sends the ones set on
    # it, only when it sees this.
    coordinator.register_capability(WATCH_ADDRESSES_CAPABILITY)
    # Phone pages: an iPhone owns its own pages, status pages, menus, rooms
    # and settings in the watch config store, the panel may start them, and
    # the phone polls /v2/delta for them signed as itself. The phone holds
    # that poll, and the panel lists phones in the Pages editor, only when
    # they see this.
    coordinator.register_capability(PHONE_PAGES_CAPABILITY)
    # The phone's poll carries the complication token it holds, compared but
    # never filed as its ack, so a commit wakes it with the new token.
    coordinator.register_capability(PHONE_COMPLICATIONS_WAKE_CAPABILITY)
    # An iPhone reads the voice of its user's watches (`_phone_style_record`,
    # `DeltaCoordinator.attach_phone_voice`). The phone asks only when it sees
    # this.
    coordinator.register_capability(PHONE_VOICE_READ_CAPABILITY)
    coordinator.register_capability(PHONE_WATCH_SETTINGS_CAPABILITY)
    # And a watch's notification look and voice defaults, with the voices it
    # reported (`_phone_watch_settings_owner`, `_op_watch_voices_get`).
    coordinator.register_capability(PHONE_WATCH_LOOK_CAPABILITY)
    coordinator.register_capability(PHONE_WATCH_ROOMS_CAPABILITY)
    # Pages on several devices (library.py): one library page each device
    # picks, and the signed phone_pages_offer and phone_pages_link_watch
    # ops. The phone offers a watch's pages only when it sees this.
    coordinator.register_capability(PHONE_PAGES_LINK_CAPABILITY)
    # The home's HTTP action library (http_actions_store.py): the signed
    # http_actions_hand_over, http_actions_get and http_action_run ops and
    # `http_actions` on every delta reply. The phone hands its library over,
    # and a watch runs actions through Home Assistant, only when it sees this.
    coordinator.register_capability(HTTP_ACTIONS_CAPABILITY)
    # The home's page photos (page_images_store.py): the signed
    # page_image_get and page_image_put ops. A watch fetches the photos its
    # pages name, and a phone hands its own over, only when it sees this.
    coordinator.register_capability(PAGE_IMAGES_CAPABILITY)
    # Photo tiles in the same store: PNGs, a photo's kind, label and entity
    # id, and a tile's iconPhotoId counted as a use. The phone sends a photo
    # it made for a tile only when it sees this.
    coordinator.register_capability(TILE_PHOTOS_CAPABILITY)
    # The signed page_image_list op: the icon photos with their label and
    # entity id. The phone marks the things that already have a photo only
    # when it sees this.
    coordinator.register_capability(TILE_PHOTO_LIST_CAPABILITY)
    # Edit packs in the same store, and the signed page_image_edit_get and
    # page_image_replace ops. The phone offers to edit a photo it made, and
    # moves the tiles to the edited copy, only when it sees this.
    coordinator.register_capability(TILE_PHOTO_EDIT_CAPABILITY)
    # The home map (home_map_store.py): the signed home_map_get, home_map_put
    # and areas_get ops, `home_map_rev` on the delta reply, and the panel's
    # home_map commands. The iPhone offers a scan, and the watch the Home map
    # tile, only when it sees this.
    coordinator.register_capability(HOME_MAP_CAPABILITY)
    # Each room as the iPhone scanned it, kept beside the map: home_map_put
    # takes `scanned` and the panel reads them with home_map/scans. The
    # iPhone names the rooms a scan saved only when it sees this.
    coordinator.register_capability(HOME_MAP_SCANS_CAPABILITY)
    # The signed home_map_page_add: an iPhone puts a map page on its own
    # pages through the library. The iPhone offers it only when it sees this.
    coordinator.register_capability(HOME_MAP_PAGE_ADD_CAPABILITY)
    # The map takes the home style of the iPhone's realistic 3D look.
    coordinator.register_capability(HOME_MAP_DECOR_CAPABILITY)
    # Ready-made Room and Music pages (ready_page.py): the signed
    # ready_page_choices and ready_page_add. The iPhone offers New Page only
    # when it sees this.
    coordinator.register_capability(READY_PAGES_CAPABILITY)
    # Live tiles are kept, copied and made (live_tiles.py).
    coordinator.register_capability(LIVE_TILES_CAPABILITY)
    # A poll asks for the entities of live tiles with every attribute.
    coordinator.register_capability(WHOLE_ENTITIES_CAPABILITY)
    # The pages of live tiles (live_pages.py), asked for with the same ops.
    coordinator.register_capability(LIVE_PAGES_CAPABILITY)
    # A page is for a watch or for an iPhone, never both (library.py). An app
    # says "copied" rather than "shared" of a page it takes from the other
    # kind of device only when it sees this.
    coordinator.register_capability(PAGE_KINDS_CAPABILITY)
    # An iPad has pages of 36 columns beside the iPhone's (library.py), and a
    # person's phones and iPads reach each other's pages.
    coordinator.register_capability(IPAD_PAGES_CAPABILITY)
    # Tells an iPhone it can edit its pages, and its watches' pages, key by
    # key through the signed page ops (pages_list, page_get, page_edit, ...).
    coordinator.register_capability(PAGE_EDIT_CAPABILITY)
    coordinator.register_capability(PAGE_VERSIONS_CAPABILITY)
    coordinator.register_capability(PAGE_CREATE_READY_CAPABILITY)
    # Each user's client certificate (client_certificate_store.py): the
    # signed client_certificate_put, client_certificate_get and
    # client_certificate_delete ops and `client_certificate` on the delta
    # reply. The phone hands its certificate over, and a watch fetches it,
    # only when it sees this. The panel imports it over the WebSocket
    # (client_certificate_ws.py), and a phone's put no longer replaces it.
    coordinator.register_capability(CLIENT_CERTIFICATE_CAPABILITY)
    # The signed watch_logs_put op (watch_logs_store.py). The watch offers to
    # send its logs to Home Assistant only when it sees this.
    coordinator.register_capability(WATCH_LOGS_CAPABILITY)
    # A phone's push token filed under the phone and paired with its user's
    # watches (notifications.resolve_push_routes), the companion-free status
    # and test push replies, and the phone signed notification style read.
    # The phone stops naming a watch only when it sees this.
    coordinator.register_capability(PUSH_PAIRED_BY_USER_CAPABILITY)
    # An iPhone says its move is finished (the signed `move_finished` op). It
    # sends that only when it sees this.
    coordinator.register_capability(MOVE_FINISHED_CAPABILITY)
    # Android phones and Wear OS watches (device_platform.py): the platform
    # field, their models and FCM push. The Android apps register a push
    # token only when they see this.
    coordinator.register_capability(DEVICE_PLATFORMS_CAPABILITY)
    # A new iPhone's starter page (the signed `starter_page_make`): one page
    # of the home's main devices, made in the library and picked onto the
    # iPhone, and onto one of its user's watches when asked. The iPhone asks
    # only when it sees this.
    coordinator.register_capability(STARTER_PAGE_CAPABILITY)
    # An iPad asks for the Home page that fills its screen.
    coordinator.register_capability(STARTER_PAGE_PAD_CAPABILITY)
    # Timers (timed_actions.py): a device starts one with the signed
    # timed_action_start, Home Assistant turns the entity off or on when the
    # time is up, and the running timers ride every delta reply with a body
    # as `timers`. Any change wakes every parked poll. A timer whose entity
    # reaches its end state some other way is dropped then. The apps show
    # the Timer menu slot only when they see this.
    # Activity (activity.py): every signed op's context and every Timer
    # call's is noted, and a state change in one of them marks the entity,
    # so the Activity tab can say "on iPhone" or "By Timer".
    activity_contexts = ActivityContexts()
    timed_actions_hooks = TimedActionsHooks(hass)
    timed_actions_hooks.note_context = lambda context_id: activity_contexts.note_context(
        context_id, ACTIVITY_SOURCE_TIMER
    )
    timed_actions = TimedActions(hass, timed_actions_hooks)
    await timed_actions.async_load()
    coordinator.attach_timed_actions(timed_actions)
    entry.async_on_unload(timed_actions.async_add_listener(coordinator.timed_actions_changed))
    entry.async_on_unload(timed_actions.async_shutdown)

    @callback
    def _timer_entity_changed(event: Event) -> None:
        entity_id = event.data.get("entity_id")
        if not isinstance(entity_id, str) or not timed_actions.follows(entity_id):
            return
        new_state = event.data.get("new_state")
        old_state = event.data.get("old_state")
        hass.async_create_task(
            timed_actions.async_note_state(
                entity_id,
                None if new_state is None else new_state.state,
                None if old_state is None else old_state.state,
                by_hand=is_by_hand(event.context, activity_contexts.source_of(event.context.id)),
                attrs=None if new_state is None else dict(new_state.attributes),
                attrs_before=None if old_state is None else dict(old_state.attributes),
            )
        )

    entry.async_on_unload(hass.bus.async_listen(EVENT_STATE_CHANGED, _timer_entity_changed))

    @callback
    def _light_called(event: Event) -> None:
        if event.data.get("domain") in ("light", "homeassistant"):
            timed_actions.note_call(
                event.data.get("service"),
                event.data.get("service_data"),
                is_timers=activity_contexts.source_of(event.context.id) == ACTIVITY_SOURCE_TIMER,
            )

    entry.async_on_unload(hass.bus.async_listen(EVENT_CALL_SERVICE, _light_called))
    coordinator.register_capability(TIMED_ACTIONS_CAPABILITY)
    coordinator.register_capability(TIMED_ACTIONS_KINDS_CAPABILITY)
    # Slow fades (light_fade.py): a light's timer takes `fade`.
    coordinator.register_capability(LIGHT_FADE_CAPABILITY)
    # Boosts (docs/boost_plan_2026-12.md in the app repo): a timer that
    # changes a climate, water heater, humidifier or fan now and puts it back.
    coordinator.register_capability(BOOSTS_CAPABILITY)

    @callback
    def _activity_change(event: Event) -> None:
        entity_id = event.data.get("entity_id")
        new_state = event.data.get("new_state")
        if isinstance(entity_id, str) and new_state is not None:
            activity_contexts.note_change(event.context.id, entity_id, new_state.last_updated.timestamp())

    entry.async_on_unload(hass.bus.async_listen(EVENT_STATE_CHANGED, _activity_change))
    coordinator.register_capability(ACTIVITY_CAPABILITY)
    # Device (device_parts.py): the signed device_get op reads the registries
    # when a device asks, so nothing is set up here.
    coordinator.register_capability(DEVICE_TAB_CAPABILITY)
    # Room (room.py): room_get and room_set read the registries when a
    # device asks, so nothing is set up here either.
    coordinator.register_capability(ROOM_TAB_CAPABILITY)
    # Leaving and Hush (house.py): read the registries when a device asks;
    # the keep lists load from their Store on first use.
    coordinator.register_capability(HOUSE_SWEEP_CAPABILITY)
    # Lock Up (house.py): rides the house replies, and its check lists live
    # in the same Store.
    coordinator.register_capability(HOUSE_LOCKUP_CAPABILITY)
    # Which room (room_clues.py) and Bring It Here (music_bring.py): read the
    # registries and the states when a device asks. When a motion sensor went off
    # is followed here: its state does not tell that from coming back.
    entry.async_on_unload(async_follow_room_clues(hass))
    coordinator.register_capability(ROOM_FINDER_CAPABILITY)
    coordinator.register_capability(MUSIC_BRING_CAPABILITY)
    # Find (entity_index.py): the list of the home is made when a device asks and
    # dropped when the home changes.
    entry.async_on_unload(async_follow_entity_index(hass))
    coordinator.register_capability(ENTITY_INDEX_CAPABILITY)
    # Put it back (put_back.py): every signed op's context is noted, and the
    # bus says each service call just before it runs, so how its things were is
    # noted in one place, whatever made the change.
    put_back = PutBack(hass)

    @callback
    def _note_before_call(event: Event) -> None:
        put_back.async_call_service(event)

    @callback
    def _note_after_call(event: Event) -> None:
        put_back.async_state_changed(event)

    entry.async_on_unload(hass.bus.async_listen(EVENT_CALL_SERVICE, _note_before_call))
    entry.async_on_unload(hass.bus.async_listen(EVENT_STATE_CHANGED, _note_after_call))

    @callback
    def _put_back_user_removed(event: Event) -> None:
        user_id = event.data.get("user_id")
        if isinstance(user_id, str):
            hass.async_create_task(put_back.drop_user(user_id))

    entry.async_on_unload(hass.bus.async_listen("user_removed", _put_back_user_removed))
    coordinator.register_capability(PUT_BACK_CAPABILITY)
    # A photo you can control (photo_scene.py), and its lamps one at a time. Lamps
    # a restart or a reload cut off are put back as soon as Home Assistant is up.
    photo_scenes = PhotoScenes(hass)
    await photo_scenes.async_load()

    def _photo_user_of(device_id: str) -> str | None:
        return getattr(widget_secret_store.get(device_id), "user_id", None)

    await photo_scenes.async_sync_owners(_photo_user_of)

    @callback
    def _photo_owners_changed() -> None:
        hass.async_create_task(photo_scenes.async_sync_owners(_photo_user_of))

    @callback
    def _photo_user_removed(event: Event) -> None:
        user_id = event.data.get("user_id")
        if isinstance(user_id, str):
            hass.async_create_task(photo_scenes.async_drop_person(user_id, lambda scene_id: is_shown_to_others(hass, scene_id, user_id)))

    entry.async_on_unload(widget_secret_store.async_add_listener(_photo_owners_changed))
    entry.async_on_unload(hass.bus.async_listen("user_removed", _photo_user_removed))
    photo_lamps = PhotoLamps(hass)
    await photo_lamps.async_load()

    async def _photo_lamps_back(_hass: HomeAssistant) -> None:
        await photo_lamps.async_started()

    @callback
    def _photo_entity_renamed(event: Event) -> None:
        old, new = event.data.get("old_entity_id"), event.data.get("entity_id")
        if event.data.get("action") == "update" and isinstance(old, str) and isinstance(new, str) and old != new:
            photo_lamps.renamed(old, new)
            hass.async_create_task(photo_scenes.async_rename_entity(old, new))

    entry.async_on_unload(async_at_started(hass, _photo_lamps_back))
    entry.async_on_unload(hass.bus.async_listen("entity_registry_updated", _photo_entity_renamed))
    coordinator.register_capability(PHOTO_SCENE_CAPABILITY)
    # Habits (habits_book.py): off until an admin turns it on, then one look at
    # the recorder each night.
    habit_book = HabitBook(hass)
    await habit_book.async_load()
    entry.async_on_unload(habit_book.async_start())
    # Rewind (rewind.py): reads the recorder when a map asks.
    coordinator.register_capability(REWIND_CAPABILITY)
    # Last Runs (automation_runs.py): reads Home Assistant's traces when asked.
    coordinator.register_capability(AUTOMATION_RUNS_CAPABILITY)
    # Routines (routine.py): a run lives in memory from its first request on.
    coordinator.register_capability(ROUTINE_RUN_CAPABILITY)
    # Home Check (home_check.py): reads the registries, the recorder and the
    # backup manager when a device asks; the hides load from their Store on
    # first use.
    coordinator.register_capability(HOME_CHECK_CAPABILITY)
    # Live watts (live_watts.py): the links follow the registries, and a
    # power sensor's change wakes the devices subscribed to its switch.
    live_watts = LiveWatts(hass)
    coordinator.attach_live_watts(live_watts)
    entry.async_on_unload(live_watts.async_start())
    coordinator.register_capability(LIVE_WATTS_CAPABILITY)
    # Energy settings (energy_settings.py): read when a device asks.
    coordinator.register_capability(ENERGY_SETTINGS_CAPABILITY)
    # Tile marks (tile_marks.py): counts and "done" marks no entity holds.
    tile_marks = TileMarks(hass)
    await tile_marks.async_load()
    coordinator.register_capability(TILE_MARKS_CAPABILITY)
    # The family book (family_book.py): chores, the baby and
    # medicines. Its number rides every delta reply with a body as
    # `family_book`, and a change wakes every parked poll.
    family_book = FamilyBook(hass)
    await family_book.async_load()
    coordinator.attach_family_book(family_book)
    entry.async_on_unload(family_book.async_add_listener(coordinator.family_book_changed))
    coordinator.register_capability(FAMILY_BOOK_CAPABILITY)
    # Saying words in rooms (announce.py) works when a device asks. A speaker that is louder for
    # its words gets its volume back at the latest now.
    coordinator.register_capability(ANNOUNCE_CAPABILITY)
    # When a sensor last said the same again (reported.py).
    coordinator.register_capability(REPORTED_CAPABILITY)
    # A light's tile in its light's color, or in its own (page_styles.json).
    coordinator.register_capability(LIGHT_COLOR_CAPABILITY)
    # What a tap, a hold and a slide do on any tile, also with another device.
    coordinator.register_capability(TILE_TOUCH_CAPABILITY)

    async def _announce_over() -> None:
        await announcer(hass).async_shutdown()

    entry.async_on_unload(_announce_over)
    # Comfort (comfort.py): a thermostat's chart and its open door warning.
    # A paused thermostat goes back on when its door closes, so the pauses
    # are loaded and watched from setup on.
    comfort = Comfort(hass)
    await comfort.async_load()
    comfort.async_start()
    entry.async_on_unload(comfort.async_shutdown)
    coordinator.register_capability(COMFORT_CHART_CAPABILITY)
    # Vacuum view (vacuum_view.py): a robot's rooms by area, its map picture
    # and its parts. It keeps the cleans it started in memory only.
    vacuum_view = VacuumView(hass)
    entry.async_on_unload(vacuum_view.async_shutdown)
    coordinator.register_capability(VACUUM_VIEW_CAPABILITY)
    # Doorbell (doorbell.py): who gets each doorbell's ring, set with the
    # signed doorbell_* ops. The ring listener starts once Home Assistant has
    # started, as Tell me when's rules do.
    doorbells = Doorbells(hass)
    await doorbells.async_load()
    entry.async_on_unload(doorbells.async_shutdown)

    @callback
    def _doorbell_user_removed(event: Event) -> None:
        user_id = event.data.get("user_id")
        if isinstance(user_id, str):
            doorbells.drop_user(user_id)

    entry.async_on_unload(hass.bus.async_listen("user_removed", _doorbell_user_removed))
    coordinator.register_capability(DOORBELL_CAPABILITY)
    coordinator.register_capability(CAMERA_TALK_CAPABILITY)
    # Wall mode (wall.py): the op reads the registries when an iPad asks.
    coordinator.register_capability(WALL_MODE_CAPABILITY)
    coordinator.register_capability(WALL_NEEDS_CAPABILITY)
    # The pictures behind its clock (frame_pictures.py), read from Home
    # Assistant's media folders when an iPad asks.
    coordinator.register_capability(FRAME_PICTURES_CAPABILITY)
    # A locked iPad (pad_doors.py): the op reads the scripts when it asks.
    coordinator.register_capability(PAD_DOORS_CAPABILITY)
    # Calendars by days (calendar_edit.py): read, add, change and remove.
    coordinator.register_capability(CALENDAR_EDIT_CAPABILITY)
    # The home shows things on an iPad (pad_show.py), and hears how it is.
    pad_show = PadShow(hass.loop, listens=_pad_listens(widget_secret_store, watch_config_store))
    coordinator.attach_pad_show(pad_show)

    @callback
    def _pads_polling() -> None:
        pad_show.keep_only(coordinator.real_sessions)

    @callback
    def _pad_config_changed(change: WatchConfigChange) -> None:
        if change.kind in ("behavior", "pages"):
            pad_show.settings_changed(change.owner_watch_id)

    entry.async_on_unload(coordinator.async_add_session_listener(_pads_polling))
    entry.async_on_unload(watch_config_store.async_add_listener(_pad_config_changed))
    entry.async_on_unload(pad_show.async_shutdown)
    coordinator.register_capability(PAD_SHOW_CAPABILITY)
    # Camera full screen buttons (camera_controls.py): the parts are read
    # from the registries when a device asks; what it keeps is a siren to
    # turn off and the clips it downloaded, dropped on unload.
    camera_controls = CameraControls(hass)
    entry.async_on_unload(camera_controls.async_shutdown)
    coordinator.register_capability(CAMERA_CONTROLS_CAPABILITY)
    # Live Activities (live_activities.py): the iPhones' tokens, each
    # person's Lock Screen switches and the running cards, kept on disk. The
    # timers' listeners and the state tracker start once Home Assistant has
    # started, with the relay client in place. The app sends its tokens only
    # when it sees the capability.
    live_activities = LiveActivities(hass, LiveActivitiesHooks(hass), timed_actions)
    await live_activities.async_load()
    # Stops its tracker, listeners and clocks on a setup that fails too. A
    # second shutdown after _DEBOUNCED_STORES' does nothing.
    entry.async_on_unload(live_activities.async_shutdown)

    @callback
    def _live_user_removed(event: Event) -> None:
        user_id = event.data.get("user_id")
        if isinstance(user_id, str):
            live_activities.drop_user(user_id)

    entry.async_on_unload(hass.bus.async_listen("user_removed", _live_user_removed))
    coordinator.register_capability(LIVE_ACTIVITIES_CAPABILITY)
    # An Android phone's cards go as FCM data pushes (live_activities.py).
    coordinator.register_capability(LIVE_ACTIVITIES_FCM_CAPABILITY)
    # Arriving home (arrival.py): each iPhone's switch and things are read
    # from disk when it asks; its card is a Live Activity.
    coordinator.register_capability(ARRIVAL_CAPABILITY)
    # Who uses each iPhone and watch (who.py): its way rides the poll, and the
    # signed calls of a Kids or Guest device are looked at first.
    who = WhoBook(hass)
    await who.async_load()
    coordinator.attach_who(who.wire)
    entry.async_on_unload(who.async_add_listener(coordinator.who_changed))
    entry.async_on_unload(watch_config_store.async_add_listener(who.pages_changed))
    coordinator.register_capability(WHO_CAPABILITY)
    # Favorites (light_favorites.py): each light's saved looks, made and
    # brought back with the signed light_favorite_* ops, ride every delta
    # reply with a body as `light_favorites`. The apps show the Favorites tab
    # only when they see this.
    light_favorites = LightFavorites(hass, LightFavoritesHooks(hass))
    await light_favorites.async_load()
    coordinator.attach_light_favorites(light_favorites)
    entry.async_on_unload(light_favorites.async_add_listener(coordinator.light_favorites_changed))
    coordinator.register_capability(LIGHT_FAVORITES_CAPABILITY)
    coordinator.register_capability(COVER_FAVORITES_CAPABILITY)
    coordinator.register_capability(MEDIA_FAVORITES_CAPABILITY)
    # Tell me when (tell_me_when.py): a person's alerts on their devices,
    # made with the signed alert_* ops from the choices of one table
    # (tell_me_presets.json, read in the executor). Home Assistant keeps the
    # rules and sends the push to the device that made each one. The tiles
    # with an alert ride every delta reply with a body as `alerts`, filtered
    # to the device's user, and a change wakes only that user's polls. The
    # rules are judged once Home Assistant has started. The apps show the
    # Tell me tab only when they see the capability.
    tell_me_when: TellMeWhen | None = None
    try:
        tell_me_table = await hass.async_add_executor_job(
            load_tell_me_table, Path(__file__).parent / "tell_me_presets.json"
        )
    except Exception:  # noqa: BLE001 (setup goes on without the alerts)
        _LOGGER.exception("Could not read the Tell me when table; alerts are off")
    else:
        tell_me_when = TellMeWhen(hass, TellMeWhenHooks(hass), tell_me_table)
        await tell_me_when.async_load()
        coordinator.attach_tell_me_when(tell_me_when)
        entry.async_on_unload(tell_me_when.async_add_listener(coordinator.tell_me_changed))
        # Stops its tracker, listeners and clocks on a setup that fails too,
        # which never reaches async_unload_entry. A second shutdown after
        # _DEBOUNCED_STORES' does nothing.
        entry.async_on_unload(tell_me_when.async_shutdown)
        # Rules of a device bound to no user follow it once it is bound.
        entry.async_on_unload(widget_secret_store.async_add_listener(tell_me_when.async_sync_owners))

        @callback
        def _user_removed(event: Event) -> None:
            user_id = event.data.get("user_id")
            if isinstance(user_id, str):
                tell_me_when.async_drop_user(user_id)

        # A removed Home Assistant user's alerts go with them.
        entry.async_on_unload(hass.bus.async_listen("user_removed", _user_removed))
        coordinator.register_capability(TELL_ME_WHEN_CAPABILITY)

    runtime_data = WristAssistantData(
        coordinator=coordinator,
        camera_stream_coordinator=camera_stream_coordinator,
        notification_store=notification_store,
        widget_secret_store=widget_secret_store,
        stream_token_store=stream_token_store,
        batch_snapshot_token_store=batch_snapshot_token_store,
        notification_snapshot_store=notification_snapshot_store,
        snapshot_crop_store=snapshot_crop_store,
        snapshot_stream_store=snapshot_stream_store,
        snapshot_aspect_store=snapshot_aspect_store,
        batch_snapshot_settings_store=batch_snapshot_settings_store,
        complication_store=complication_store,
        parts_store=parts_store,
        looks_store=looks_store,
        card_preview_store=card_preview_store,
        watch_config_store=watch_config_store,
        pair_request_store=pair_request_store,
        pair_offer_store=pair_offer_store,
        watch_voices_store=watch_voices_store,
        http_actions_store=http_actions_store,
        http_action_runner=http_action_runner,
        page_images_store=page_images_store,
        home_map_store=home_map_store,
        client_certificate_store=client_certificate_store,
        watch_logs_store=watch_logs_store,
    )
    # The iPhone's live camera tiles negotiate WebRTC through the webrtc_* ops
    # (camera_webrtc.py). The app looks for the capability before it tries,
    # and keeps its MJPEG tiles on a Home Assistant without the API.
    if webrtc_api_available():
        webrtc_sessions = CameraWebRTCSessions()
        webrtc_sessions.start(hass.loop)
        runtime_data.webrtc_sessions = webrtc_sessions
        coordinator.register_capability("camera_webrtc")
    runtime_data.timed_actions = timed_actions
    runtime_data.light_favorites = light_favorites
    runtime_data.who = who
    runtime_data.tile_marks = tile_marks
    runtime_data.family_book = family_book
    runtime_data.tell_me_when = tell_me_when
    runtime_data.activity_contexts = activity_contexts
    runtime_data.put_back = put_back
    runtime_data.photo_scenes = photo_scenes
    runtime_data.photo_lamps = photo_lamps
    runtime_data.habit_book = habit_book
    runtime_data.doorbells = doorbells
    runtime_data.live_activities = live_activities
    runtime_data.live_watts = live_watts
    runtime_data.comfort = comfort
    runtime_data.calendar_edit = CalendarEdit(hass)
    runtime_data.vacuum_view = vacuum_view
    runtime_data.camera_controls = camera_controls
    runtime_data.pad_show = pad_show
    entry.runtime_data = runtime_data
    hass.data[DOMAIN] = runtime_data

    @callback
    def _drop_runtime_data() -> None:
        # A setup that fails after this line leaves no half built entry in
        # hass.data. A normal unload has already popped it, and a later
        # setup's own data is never this one.
        if hass.data.get(DOMAIN) is runtime_data:
            hass.data.pop(DOMAIN, None)

    entry.async_on_unload(_drop_runtime_data)
    # Live panel and phone subscriptions stay open across a reload; point
    # them at this entry's stores (see listener_relay.py).
    listener_relay(hass, COMPLICATIONS).follow(complication_store)
    listener_relay(hass, WATCH_CONFIG).follow(watch_config_store)
    listener_relay(hass, WATCH_CONFIG_DELIVERY).follow(watch_config_store)
    listener_relay(hass, WATCH_LIBRARY).follow(watch_config_store)
    listener_relay(hass, HTTP_ACTIONS_DELIVERY).follow(http_actions_store)
    listener_relay(hass, HOME_MAP).follow(home_map_store)

    if not hass.data.get(f"{DOMAIN}_views_registered"):
        # The panel is open to every signed-in user; who may do what is
        # decided per command (panel_access.py): a device's own things only
        # for its user or an admin, the home's shared libraries for everyone,
        # the gallery key for admins.
        # Panel-facing complication editor API, owner scoped.
        # Registered once per HA process, like the HTTP views below.
        async_register_websocket_commands(hass)
        # The panel's Watch settings view, beside the editor's, and the
        # phone's watch config live line, owner scoped.
        async_register_watch_config_commands(hass)
        # The panel's pairing-code lookup and confirm, and the QR offers
        # (any signed-in user; pairing for someone else is admin only).
        async_register_pairing_commands(hass)
        # The panel's HTTP actions screen: the home's library and the Test
        # card (any signed-in user).
        async_register_http_actions_commands(hass)
        # The panel's page photos: list, fetch, upload, delete (any
        # signed-in user).
        async_register_page_images_commands(hass)
        # The panel's home map: read and save (any signed-in user).
        async_register_home_map_commands(hass)
        # The panel's camera framing: list, save, send a test (any
        # signed-in user; a test goes to the caller's own devices).
        async_register_camera_framing_commands(hass)
        # What the panel's live tiles ask: what a player can start, what a
        # script asks for, prices, a usual day and marks (any signed-in user,
        # each for what that user may control or read).
        async_register_media_picks_commands(hass)
        # The folders of pictures an iPad on the wall can show (any signed-in
        # user, as Home Assistant's own media).
        async_register_frame_pictures_commands(hass)
        # The family book and the photo frame, as the devices ask them (any
        # signed-in user; what only a parent changes is checked inside).
        async_register_subjects_commands(hass)
        # What people here do by hand at about the same time (admin only).
        async_register_habits_commands(hass)
        # Who uses each iPhone and watch, and the PIN (admin only).
        async_register_who_commands(hass)
        # The photos one can control, for the page editor (admin only).
        async_register_photo_scene_commands(hass)
        # A check of a camera's recordings, step by step (admin only).
        async_register_clip_check(hass)
        # The panel's client certificate import: status, put, delete, each
        # for the signed-in user's own certificate (any signed-in user).
        async_register_client_certificate_commands(hass)
        # v2 transport: /v2/* HMAC for all watch traffic. A pair comes from
        # the iPhone's sign-in through WARegisterSecretView (bearer), or from
        # a code the watch gets from WAPairStartView (no auth, stores only a
        # pending request) and a user confirms in the panel. WAVersionView,
        # the unauthenticated metadata for the apps' version check, is already
        # registered (async_setup).
        nonce_cache = WANonceCache(ttl_seconds=WA_HMAC_NONCE_TTL_SECONDS)
        hass.data[f"{DOMAIN}_nonce_cache"] = nonce_cache
        hass.http.register_view(WARegisterSecretView(hass))
        hass.http.register_view(WAPairStartView(hass))
        # A sealed code pairing fetches its secret here once confirmed, and
        # an iPhone redeems a QR offer here. Both unauthenticated: the box
        # opens only for the device, and the redeem only with the QR token.
        hass.http.register_view(WAPairStatusView(hass))
        hass.http.register_view(WAPairRedeemView(hass))
        hass.http.register_view(WAActionView(hass, nonce_cache))
        hass.http.register_view(WADeltaView(hass, nonce_cache))
        # Stream view auths via single-use token instead of HMAC headers —
        # the token is minted by op=stream_open and bound to (watch_id,
        # entity_id) for ~30 s, which is the lifetime an attacker has to
        # brute-force a 192-bit secret.
        hass.http.register_view(WAStreamView(hass))
        # Batch snapshot stream: auths via single-use token (minted by
        # op=snapshots_open), same model as WAStreamView — one connection
        # progressively delivers every camera on a page.
        hass.http.register_view(WABatchSnapshotView(hass))
        # Snapshot view auths via a multi-use TTL token (minted by
        # send_notification when a push carries a camera image) rather than HMAC
        # — the iOS content extension and watch long look fetch it with a plain
        # GET. See WANotificationSnapshotView / notification_snapshot.py.
        hass.http.register_view(WANotificationSnapshotView(hass))
        hass.http.register_view(WANotificationSnapshotLiveView(hass))
        # A camera's recording for the full screen view (camera_controls.py),
        # authed by a token signed with the device's secret that camera_clip
        # hands out, good for ten minutes and for every range AVPlayer asks.
        hass.http.register_view(WACameraClipView(hass))

        hass.data[f"{DOMAIN}_views_registered"] = True

    # The sidebar panel is re-registered on every setup and removed on unload.
    # `panel_custom` does not replace an existing entry, it refuses one, so
    # `async_register_panel` drops the old registration first and swallows a
    # refusal either way (see complication_panel.py).
    integration = await loader.async_get_integration(hass, DOMAIN)
    await async_register_panel(hass, str(integration.version))

    apns_client = await _create_apns_client(hass)
    if apns_client is None:
        runtime_data.apns_client = None
        _LOGGER.warning("APNs client unavailable")
    else:
        runtime_data.apns_client = apns_client
        _LOGGER.info("APNs client ready")

    # An iPhone owner parks no long-poll, so the wake above cannot reach it.
    # This is its counterpart: a save commits, and the phone is sent one silent
    # background push so it pulls the same records a watch is handed. Built
    # here rather than beside the store because it needs the relay client,
    # which only exists a few lines up.
    complication_push = ComplicationPhonePush(
        hass,
        notification_store=notification_store,
        widget_secret_store=widget_secret_store,
        apns_client=runtime_data.apns_client,
        complication_store=complication_store,
    )
    runtime_data.complication_push = complication_push
    complication_store.async_set_push_callback(complication_push.on_commit)

    # The old Control Center list becomes complication controls
    # (control_center_move.py). Started only now, after the wake and the
    # push hooks are in, so a control it creates reaches the watch the same
    # way a panel save does. Once for every owner, then after every save of
    # an owner's `control_center` record. Each run is its own short job on
    # the loop, and a failure is logged there, never raised into setup.
    control_center_mover = ControlCenterMover(
        complication_store,
        watch_config_store,
        is_paired=widget_secret_store.is_paired_watch,
        schedule=hass.loop.call_soon,
    )
    entry.async_on_unload(control_center_mover.close)
    entry.async_on_unload(
        watch_config_store.async_add_listener(control_center_mover.watch_config_changed)
    )
    control_center_mover.schedule_all()

    @callback
    def _handle_stop(_event) -> None:
        coordinator.async_shutdown()
        camera_stream_coordinator.shutdown()
        stream_token_store.shutdown()
        batch_snapshot_token_store.shutdown()
        pair_request_store.shutdown()
        pair_offer_store.shutdown()
        complication_push.shutdown()
        if runtime_data.webrtc_sessions is not None:
            runtime_data.webrtc_sessions.shutdown()

    entry.async_on_unload(
        hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, _handle_stop)
    )

    # Periodically drop idle watch sessions. _prune_sessions also runs on the
    # inbound delta path, but when every watch goes quiet simultaneously
    # nothing triggers it — and the "Connected watches" count stays stuck on
    # its last value (e.g. shows "1" long after the last poll). 60s tick gives
    # a worst-case stale window of SESSION_TTL + 60s before the count drops.
    @callback
    def _prune_idle_sessions(_now) -> None:
        # Must be a @callback (not a bare lambda): async_track_time_interval
        # infers the job type from the outermost callable, and an undecorated
        # function is treated as HassJobType.Executor — i.e. run in a worker
        # thread. _prune_sessions fires logbook events via hass.bus.async_fire,
        # which is loop-only, so running it off-loop trips HA's thread-safety
        # guard. Decorating keeps the whole prune path on the event loop.
        coordinator.async_prune_idle_sessions()

    entry.async_on_unload(
        async_track_time_interval(
            hass,
            _prune_idle_sessions,
            timedelta(seconds=60),
        )
    )

    # Broadcast clips live in the public /local/ folder. Each upload sweeps
    # the old ones, but the last clip of the day would otherwise sit there
    # until the next upload; this timer (and the sweep at setup) bounds it.
    @callback
    def _sweep_audio_clips(_now) -> None:
        hass.async_create_task(async_cleanup_clips(hass))

    entry.async_on_unload(
        async_track_time_interval(
            hass,
            _sweep_audio_clips,
            timedelta(seconds=CLEANUP_INTERVAL_SECONDS),
        )
    )
    hass.async_create_task(async_cleanup_clips(hass))

    # Watches and iPhones hang under the hub device, and on Home Assistant
    # 2026.8 and later their DeviceInfo names it by registry id, so it must
    # exist before any platform builds one. Same fields as the hub sensors'
    # DeviceInfo in sensor.py.
    dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(DOMAIN, entry.entry_id)},
        name="HouseLit",
        manufacturer="HouseLit",
        model="Hub",
        entry_type=dr.DeviceEntryType.SERVICE,
        configuration_url=PANEL_CONFIGURATION_URL,
    )

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    await _disable_connected_watches_once(hass, entry)
    await _clear_stale_statistic_units_once(hass, entry)

    await _install_bundled_blueprints(hass)

    async def _handle_force_resync(call: ServiceCall) -> None:
        coordinator.async_force_resync()

    hass.services.async_register(DOMAIN, SERVICE_FORCE_RESYNC, _handle_force_resync)
    entry.async_on_unload(
        lambda: hass.services.async_remove(DOMAIN, SERVICE_FORCE_RESYNC)
    )

    async def _handle_send_notification(call: ServiceCall) -> ServiceResponse:
        data = hass.data[DOMAIN]
        target_raw = call.data.get("target")

        # Resolve device_id → watch_id
        target: str | None = None
        if target_raw:
            dev_reg = dr.async_get(hass)
            device = dev_reg.async_get(target_raw)
            # General copy: "iPhone" while every paired device is an Apple
            # one, as it always was, "phone" once an Android device is paired.
            secret_store = getattr(data, "widget_secret_store", None)
            phone = general_words(
                secret_store.all_entries if secret_store is not None else {}, "iPhone", "phone"
            )
            if device is None:
                raise HomeAssistantError(
                    f"No device has the id {target_raw}. Pick the watch or "
                    f"{phone} again as the target."
                )
            # Paired watches and iPhones are filed as "watch_<id>"; the hub
            # device (the config entry id) is not a target.
            for ident_domain, identifier in device.identifiers:
                if ident_domain == DOMAIN and identifier.startswith("watch_"):
                    target = identifier.removeprefix("watch_")
                    break
            if target is None:
                name = device.name_by_user or device.name or target_raw
                raise HomeAssistantError(
                    f"{name} is not a watch or {phone} paired with "
                    "HouseLit. Pick one of those as the target."
                )

        actions = call.data.get("actions")
        extra_data = dict(call.data.get("data") or {})
        for key in ("tag", "group", "priority"):
            if (val := call.data.get(key)) is not None:
                extra_data[key] = val

        return await _deliver_push(
            hass,
            data,
            title=call.data.get("title"),
            message=call.data.get("message"),
            image_source=call.data.get("image"),
            enriched_actions=enrich_actions(hass, actions) if actions else None,
            extra_data=extra_data,
            sound=call.data.get("sound"),
            push_type=call.data.get("push_type", "alert"),
            target_watch_ids=[target] if target else None,
            snapshot_width=call.data.get("snapshot_width"),
            snapshot_quality=call.data.get("snapshot_quality"),
        )

    hass.services.async_register(
        DOMAIN,
        SERVICE_SEND_NOTIFICATION,
        _handle_send_notification,
        schema=_SEND_NOTIFICATION_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    entry.async_on_unload(
        lambda: hass.services.async_remove(DOMAIN, SERVICE_SEND_NOTIFICATION)
    )
    entry.async_on_unload(async_register_pad_services(hass, pad_show))

    if tell_me_when is not None:
        # Judged only now, with hass.data[DOMAIN] and the relay client in
        # place: on a reload async_at_started runs at once, and a rule judged
        # earlier would find nothing to route through and lose its push.
        async def _start_tell_me_when(_hass: HomeAssistant) -> None:
            await tell_me_when.async_start()

        entry.async_on_unload(async_at_started(hass, _start_tell_me_when))

    async def _start_doorbells(_hass: HomeAssistant) -> None:
        await doorbells.async_start()

    entry.async_on_unload(async_at_started(hass, _start_doorbells))

    # Started only now, with hass.data[DOMAIN] and the relay client in place,
    # as Tell me when's rules are.
    async def _start_live_activities(_hass: HomeAssistant) -> None:
        await live_activities.async_start()

    entry.async_on_unload(async_at_started(hass, _start_live_activities))

    return True


async def async_unload_entry(hass: HomeAssistant, entry: WristAssistantConfigEntry) -> bool:
    """Unload a config entry."""
    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unload_ok:
        async_remove_panel(hass)
        data: WristAssistantData | None = hass.data.pop(DOMAIN, None)
        if data is not None:
            data.coordinator.async_shutdown()
            data.camera_stream_coordinator.shutdown()
            data.stream_token_store.shutdown()
            data.batch_snapshot_token_store.shutdown()
            data.pair_request_store.shutdown()
            data.pair_offer_store.shutdown()
            if data.webrtc_sessions is not None:
                data.webrtc_sessions.shutdown()
            # A reload builds a fresh one. Without this the old instance's
            # parked timers still fire, against a relay client and a store
            # this entry has already let go of.
            if data.complication_push is not None:
                data.complication_push.shutdown()
            await data.http_action_runner.async_shutdown()
            if data.photo_lamps is not None:
                await data.photo_lamps.async_unload()
            await _async_shutdown_stores(data)
            # Let go of the old stores. The live subscriptions stay open and
            # follow the stores of the next setup.
            listener_relay(hass, COMPLICATIONS).release()
            listener_relay(hass, WATCH_CONFIG).release()
            listener_relay(hass, WATCH_CONFIG_DELIVERY).release()
            listener_relay(hass, WATCH_LIBRARY).release()
            listener_relay(hass, HTTP_ACTIONS_DELIVERY).release()
            listener_relay(hass, HOME_MAP).release()
    return unload_ok


# Every store in the runtime data that saves through a debounce, by attribute.
_DEBOUNCED_STORES = (
    "widget_secret_store",
    "notification_store",
    "complication_store",
    "watch_config_store",
    "watch_voices_store",
    "http_actions_store",
    "page_images_store",
    "home_map_store",
    "client_certificate_store",
    "watch_logs_store",
    "parts_store",
    "looks_store",
    "tile_marks",
    "family_book",
    "card_preview_store",
    "snapshot_crop_store",
    "snapshot_stream_store",
    "snapshot_aspect_store",
    # Tell me when's phases and clocks save on a debounce; its shutdown also
    # stops its listeners and clocks.
    "tell_me_when",
    # So do the Live Activities' runs and what was sent.
    "live_activities",
)


async def _async_shutdown_stores(data: WristAssistantData) -> None:
    """Write every store's waiting debounced save now and stop it saving.

    A debounced save left on an unloaded instance fires after the entry is
    gone: after a file was deleted by hand or by a device's removal, writing
    pairings, push tokens or a private key back to disk, or after a reload's
    or a re-add's new instance already read the file, which then loses that
    change or reuses a revision number for different content. Each store's
    async_shutdown writes the save at once, which cancels the timer, and
    refuses any later one. One store failing to write must not keep the
    others from it.
    """
    for name in _DEBOUNCED_STORES:
        store = getattr(data, name, None)
        if store is None:
            continue
        try:
            await store.async_shutdown()
        except Exception:  # noqa: BLE001 (the rest must still be written)
            _LOGGER.exception("Could not write the pending save of %s on unload", name)


async def async_remove_config_entry_device(
    hass: HomeAssistant, entry: ConfigEntry, device_entry: dr.DeviceEntry
) -> bool:
    """Allow removal of a watch/iPhone device from the UI and tear down its state.

    Returning True alone makes HA drop the device from the registry, but the
    integration's secret_store and notification_store would still hold the
    pairing entry on disk. On next restart sensor.py's _check_new_secrets
    loop iterates `all_entries` and re-creates the device — so the deletion
    silently reverts after a reload. Strip the corresponding entries here so
    UI removals actually stick (and so leftover dev/test pairings can be
    cleaned up without editing storage files by hand).

    Removal is refused while the integration is not loaded (disabled, unloaded,
    or waiting to retry setup). The stores are not in memory then, so nothing
    could be torn down: HA would drop the registry device, but the secret,
    push tokens, watch config, logs and voices would stay on disk, the next
    load would bring the device back, and its key would still sign requests.
    HA tells the user only "Failed to remove device entry, rejected by
    integration", so the log says why and what to do.
    """
    # Watch and iPhone devices use the (DOMAIN, "watch_<watch_id>") identifier
    # — see widget_secret_store._make_device_info. The service ("Delta
    # Coordinator") device uses (DOMAIN, entry.entry_id) instead; we leave
    # those untouched. Multiple identifiers are theoretically possible, so
    # iterate rather than assume one.
    watch_ids: list[str] = []
    for domain_str, ident in device_entry.identifiers:
        if domain_str != DOMAIN:
            continue
        if not ident.startswith("watch_"):
            continue
        watch_id = ident[len("watch_"):]
        # The Library is not a device and has no registry entry of its own, so
        # this can only be reached by a device someone registered under the
        # reserved id. Refuse it anyway: deleting a device must never erase the
        # home's shelf of designs, which belongs to no device and cannot be
        # re-provisioned back into existence.
        if watch_id == LIBRARY_OWNER_ID:
            continue
        watch_ids.append(watch_id)

    if not watch_ids:
        # Nothing of ours to tear down (the service device, say).
        return True

    domain_data: WristAssistantData | None = hass.data.get(DOMAIN)
    if domain_data is None or entry.state is not ConfigEntryState.LOADED:
        _LOGGER.warning(
            "Refused to remove device %s (%s): the HouseLit integration "
            "is not loaded (state: %s), so its pairing secret, push tokens and "
            "watch settings cannot be deleted and the device would come back "
            "with its key still valid. Enable the integration and wait for it "
            "to finish loading, then remove the device again",
            device_entry.name_by_user or device_entry.name or device_entry.id,
            ", ".join(watch_ids),
            getattr(entry.state, "value", entry.state),
        )
        return False

    for watch_id in watch_ids:
        # Close its live session first: the parked poll ends without a body,
        # and no session listener can bring its entities (and with them the
        # registry device) back once HA deletes them below.
        domain_data.coordinator.drop_session(watch_id)
        # And its camera streams: a running one stops, and a stream token it
        # was handed but has not used can no longer open one.
        domain_data.camera_stream_coordinator.close_device(watch_id)
        # A forgotten iPhone ends the wait of the watches that named it.
        for released in domain_data.widget_secret_store.remove(watch_id):
            domain_data.coordinator.wake_watch(released)
        domain_data.notification_store.remove(watch_id)
        # Same teardown the panel's Forget action performs. The device's
        # designs move to the Library (Unassigned in the panel) rather than
        # dying with it: a complication is its own thing, linked to devices,
        # and removing the device only breaks the link.
        domain_data.complication_store.release_owner(
            watch_id, updated_by=f"device-removed:{watch_id}"
        )
        # Its watch config goes with it, as on the panel's Forget, and so
        # does the voice list it reported.
        domain_data.watch_config_store.forget_owner(watch_id)
        domain_data.watch_voices_store.forget(watch_id)
        # And the logs it sent. Its user's client certificate stays: it is the
        # user's, and their other devices still use it.
        domain_data.watch_logs_store.forget(watch_id)
        # The home's HTTP action library stays; only the device's hand-over
        # and delivery marks go, so its phone may hand over again if it is
        # paired anew.
        domain_data.http_actions_store.forget(watch_id)
        # Its alerts go when they belong to no user; a user's alerts stay and
        # reach that person's other devices.
        tell_me_when = getattr(domain_data, "tell_me_when", None)
        if tell_me_when is not None:
            tell_me_when.async_drop_owner(watch_id)
        # And its doorbell alerts, as its Tell me when alerts.
        doorbells = getattr(domain_data, "doorbells", None)
        if doorbells is not None:
            doorbells.drop_owner(watch_id)
        # And its Live Activity tokens and its own Lock Screen switches.
        live_activities = getattr(domain_data, "live_activities", None)
        if live_activities is not None:
            live_activities.drop_device(watch_id)
        # And the rooms it had remembered, when it belongs to no user.
        put_back = getattr(domain_data, "put_back", None)
        if put_back is not None:
            await put_back.drop_device(watch_id)
        # And what it chose for arriving home.
        await arrivals(hass).drop_device(watch_id)
        # And who used it.
        if domain_data.who is not None:
            await domain_data.who.drop_device(watch_id)

    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Keep every stored file when the integration is removed.

    People remove and re-add an integration to fix things, and Home
    Assistant's dialog says only that the devices and entities go. Removing
    the files as well used to cost every pairing key, push token, page,
    complication, HTTP action, page photo and client certificate: the watch
    and the phone had to pair again and the panel started empty. So nothing
    is deleted here. A re-added entry loads the same files at setup, and its
    devices come back from the kept pairings with their keys still valid.

    The log says what was kept and how to wipe it for good: every
    ``.storage/wrist_assistant*`` file and folder, deleted while Home
    Assistant is stopped. A single device still goes with its own Remove,
    which does delete its key and records.

    Home Assistant unloads a loaded entry before it calls this, and the
    unload writes every store's waiting save and stops it. A failed unload
    still leads here with the old stores alive, so their waiting saves are
    written now: a kept file must not miss the last change.
    """
    data: WristAssistantData | None = hass.data.pop(DOMAIN, None)
    if data is not None:
        await _async_shutdown_stores(data)
    _LOGGER.info(
        "HouseLit was removed, but its stored data was kept: device "
        "pairings and push tokens, watch pages and settings, custom "
        "complications, HTTP actions, page photos, client certificates, "
        "Tell me when alerts and watch logs. Adding the integration again picks all of it up. To "
        "delete it for good, stop Home Assistant and delete every "
        "file and folder named .storage/wrist_assistant*"
    )


async def _create_apns_client(hass: HomeAssistant) -> APNsClient | None:
    """Create push relay client for hosted APNs delivery."""
    from homeassistant.helpers.aiohttp_client import async_get_clientsession

    domain_data = hass.data.get(DOMAIN)
    if domain_data is None:
        _LOGGER.warning("Push relay unavailable because runtime data is missing")
        return None

    try:
        return APNsClient(
            relay_base_url="https://push.houselit.app",
            notification_store=domain_data.notification_store,
            http_session=async_get_clientsession(hass),
        )
    except Exception:
        _LOGGER.exception("Failed to create push relay client")
        return None


async def _install_bundled_blueprints(hass: HomeAssistant) -> None:
    """Copy bundled blueprint files into the HA blueprints directory.

    Runs the file copy in the executor to avoid blocking the event loop.
    Overwrites existing files so updates ship with new integration versions.

    After writing, resets the domain's blueprint cache so the new file takes
    effect on this restart. Without it, a script or an automation that already
    uses the blueprint caches the old version earlier in startup (before this config
    entry sets up and overwrites the file), so the update wouldn't surface
    until a *second* restart.
    """
    for domain in ("script", "automation"):
        await _install_blueprints_of(hass, domain)


async def _install_blueprints_of(hass: HomeAssistant, domain: str) -> None:
    src_dir = Path(__file__).parent / "blueprints" / domain
    dest_dir = Path(hass.config.path("blueprints")) / domain / DOMAIN

    def _copy() -> list[str]:
        if not src_dir.is_dir():
            return []
        dest_dir.mkdir(parents=True, exist_ok=True)
        installed: list[str] = []
        for src_file in src_dir.iterdir():
            if src_file.suffix in (".yaml", ".yml") and src_file.is_file():
                dest_file = dest_dir / src_file.name
                dest_file.write_text(src_file.read_text())
                installed.append(src_file.name)
        return installed

    try:
        installed = await hass.async_add_executor_job(_copy)
        if installed:
            _LOGGER.debug("Installed bundled blueprints: %s", installed)
            # Drop the domain's cached blueprints so the freshly written files
            # are re-read this session rather than on the next restart.
            # Mirrors what the domain's reload service does internally.
            try:
                module = import_module(f"homeassistant.components.{domain}")
                await module.async_get_blueprints(hass).async_reset_cache()
            except Exception:  # noqa: BLE001 — cache reset is best-effort
                _LOGGER.debug("Could not reset the %s blueprint cache", domain, exc_info=True)
    except Exception:
        _LOGGER.warning("Failed to install bundled blueprints", exc_info=True)
