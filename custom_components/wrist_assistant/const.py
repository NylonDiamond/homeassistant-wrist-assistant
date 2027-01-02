"""Constants for Wrist Assistant delta API integration."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from homeassistant.config_entries import ConfigEntry

    from .api import DeltaCoordinator
    from .apns_client import APNsClient
    from .batch_snapshot_settings_store import BatchSnapshotSettingsStore
    from .camera_stream import CameraStreamCoordinator
    from .camera_webrtc import CameraWebRTCSessions
    from .card_preview_store import CardPreviewStore
    from .client_certificate_store import ClientCertificateStore
    from .complication_push import ComplicationPhonePush
    from .complication_store import ComplicationStore
    from .family_book import FamilyBook
    from .home_map_store import HomeMapStore
    from .http_actions_runner import HTTPActionRunner
    from .http_actions_store import HTTPActionsStore
    from .live_activities import LiveActivities
    from .looks_store import LooksStore
    from .notification_snapshot import NotificationSnapshotStore
    from .notifications import NotificationTokenStore
    from .page_images_store import PageImagesStore
    from .parts_store import PartsStore
    from .snapshot_aspect_store import SnapshotAspectStore
    from .snapshot_crop_store import SnapshotCropStore
    from .snapshot_stream_store import SnapshotStreamStore
    from .tell_me_when import TellMeWhen
    from .tile_marks import TileMarks
    from .wa_pair_requests import PairOfferStore, PairRequestStore
    from .wa_stream_tokens import BatchSnapshotTokenStore, StreamTokenStore
    from .watch_config_store import WatchConfigStore
    from .watch_logs_store import WatchLogsStore
    from .watch_voices_store import WatchVoicesStore
    from .widget_secret_store import WidgetSecretStore


@dataclass
class WristAssistantData:
    """Runtime data for the Wrist Assistant integration."""

    coordinator: DeltaCoordinator
    camera_stream_coordinator: CameraStreamCoordinator
    notification_store: NotificationTokenStore
    widget_secret_store: WidgetSecretStore
    stream_token_store: StreamTokenStore
    batch_snapshot_token_store: BatchSnapshotTokenStore
    notification_snapshot_store: NotificationSnapshotStore
    snapshot_crop_store: SnapshotCropStore
    snapshot_stream_store: SnapshotStreamStore
    # entity_id → last-computed notification snapshot aspect (width/height). Lets
    # a push carry the image's shape so the client reserves its footprint and
    # nothing shifts when the background-captured image lands. Persisted to disk
    # (see SnapshotAspectStore) so it survives restarts — a camera's aspect is
    # learned once, then carried on every push. Cleared when the camera is
    # re-framed; recomputed on the next capture.
    snapshot_aspect_store: SnapshotAspectStore
    # Installation-wide batch-snapshot tuning (currently just the parallel-grab
    # concurrency; 0 = unlimited). A property of the camera source/NVR, shared
    # across every paired device — set from the iOS Camera Settings, read per
    # batch stream. Persisted so it survives restarts.
    batch_snapshot_settings_store: BatchSnapshotSettingsStore
    # Canonical custom watch complications, scoped by owning watch. HA is the
    # only editor; the watch pulls accepted revisions itself.
    complication_store: ComplicationStore
    # Parts: the home's saved pieces of a complication, as share text. Panel
    # only; nothing on a watch or a phone ever reads it.
    parts_store: PartsStore
    # The home's own looks for a tile ("My look 1"), for the page editors of the
    # panel and the iPhone.
    looks_store: LooksStore
    # The picture each Browse card shows, taken by the panel on save. Panel
    # only, like the parts.
    card_preview_store: CardPreviewStore
    # Watch config documents (the phone's page config in step 1), one record
    # per watch per kind. Read and written over the signed watch_config ops.
    watch_config_store: WatchConfigStore
    # Devices waiting for a user to confirm their pairing code, and the
    # sealed secrets of confirmed ones waiting to be fetched. Memory only;
    # written by /v2/pair/start, confirmed by pairing_ws.py, read by
    # /v2/pair/status.
    pair_request_store: PairRequestStore
    # The panel's open QR offers for an iPhone. Memory only; made by
    # pairing_ws.py, spent by /v2/pair/redeem.
    pair_offer_store: PairOfferStore
    # Each watch's installed speech voices, as the watch last sent them over
    # watch_voices_put. Read by the panel's Watch voice picker.
    watch_voices_store: WatchVoicesStore
    # The home's HTTP action library, edited in the panel and handed over
    # once by each phone, and the sender that runs one for a device. Both
    # are home-wide: every paired device may run every action.
    http_actions_store: HTTPActionsStore
    http_action_runner: HTTPActionRunner
    # The home's page background photos, uploaded in the panel or handed
    # over by a phone, and fetched by id by any paired device.
    page_images_store: PageImagesStore
    # Each Home Assistant user's client certificate, handed over sealed by a
    # phone and fetched sealed by every watch of that user.
    client_certificate_store: ClientCertificateStore
    # Each device's latest log upload, read by its diagnostics download.
    watch_logs_store: WatchLogsStore
    # The home's map: saved by the iPhone and the panel, read by every
    # paired device.
    home_map_store: HomeMapStore
    apns_client: APNsClient | None = field(default=None)
    # Sends a phone owner the background push a watch owner gets as a long-poll
    # wake. Built after the relay client is resolved, so it is None for the
    # moment between the two and on an instance whose relay never came up.
    complication_push: ComplicationPhonePush | None = field(default=None)
    # The iPhone's WebRTC camera signaling sessions (camera_webrtc.py). None on
    # a Home Assistant older than the async WebRTC camera API (2024.11).
    webrtc_sessions: CameraWebRTCSessions | None = field(default=None)
    # The starter page `starter_page_make` made for each iPhone in this run,
    # iPhone id to page id, so an ask again (a reply lost, or a write the disk
    # refused) answers with that page instead of "has pages". Memory only.
    starter_pages: dict[str, str] = field(default_factory=dict)
    # The running timers (timed_actions.py). None until setup loads them.
    timed_actions: Any = field(default=None)
    # The lights' saved looks (light_favorites.py). None until setup loads them.
    light_favorites: Any = field(default=None)
    # Who uses each iPhone and watch, and the PIN (who.py). None until setup
    # loads it.
    who: Any = field(default=None)
    # The counts and "done" marks of tiles (tile_marks.py). None until setup
    # loads them.
    tile_marks: TileMarks | None = field(default=None)
    # The family book (family_book.py). None until setup loads it.
    family_book: FamilyBook | None = field(default=None)
    # Tell me when (tell_me_when.py): every person's alerts. None until setup
    # loads them.
    tell_me_when: TellMeWhen | None = field(default=None)
    # Activity (activity.py): which HouseLit device each recent context came
    # from, for the Activity tab's "on iPhone". Memory only.
    activity_contexts: Any = field(default=None)
    # Put it back (put_back.py): how things were before each signed change.
    put_back: Any = field(default=None)
    # A photo you can control (photo_scene.py), and the lamps one at a time
    # while a phone looks at them (photo_lamps.py).
    photo_scenes: Any = field(default=None)
    photo_lamps: Any = field(default=None)
    # Habits (habits_book.py): the days kept once an admin turned it on.
    habit_book: Any = field(default=None)
    # Doorbell (doorbell.py): who gets each doorbell's ring. None until setup
    # loads it.
    doorbells: Any = field(default=None)
    # Live Activities (live_activities.py): the iPhones' tokens, the Lock
    # Screen switches and the running cards. None until setup loads them.
    live_activities: LiveActivities | None = field(default=None)
    # Live watts (live_watts.py): each switch's power and energy meters.
    # None until setup makes it.
    live_watts: Any = field(default=None)
    # Comfort (comfort.py): the paused thermostats and the watched doors.
    # None until setup loads it.
    comfort: Any = field(default=None)
    # Calendars by days (calendar_edit.py): what was asked to be added lately.
    calendar_edit: Any = field(default=None)
    # Vacuum view (vacuum_view.py): the cleans started by room.
    vacuum_view: Any = field(default=None)
    # Camera full screen buttons (camera_controls.py): the sirens to turn off
    # and the downloaded clips. None until setup makes it.
    camera_controls: Any = field(default=None)
    # What the home shows on an iPad and how each iPad is (pad_show.py).
    # Memory only. None until setup makes it.
    pad_show: Any = field(default=None)


type WristAssistantConfigEntry = ConfigEntry[WristAssistantData]

DOMAIN = "wrist_assistant"
PLATFORMS = ["sensor", "binary_sensor", "text"]
# The sidebar panel's path, and the device page link that opens it. The
# device registry takes an internal path only as `homeassistant://<path>`
# (it requires a host, which here is the panel path); the frontend turns it
# back into `/wrist-assistant`.
PANEL_URL_PATH = "wrist-assistant"
PANEL_CONFIGURATION_URL = f"homeassistant://{PANEL_URL_PATH}"
NOTIFICATION_TOKEN_STORAGE_KEY = "wrist_assistant.notification_tokens"
NOTIFICATION_TOKEN_STORAGE_VERSION = 1
WIDGET_SECRET_STORAGE_KEY = "wrist_assistant.widget_secrets"
WIDGET_SECRET_STORAGE_VERSION = 1
# Per-camera notification snapshot framing (entity_id → normalized crop region).
SNAPSHOT_CROP_STORAGE_KEY = "wrist_assistant.snapshot_crops"
SNAPSHOT_CROP_STORAGE_VERSION = 1
# Per-camera live-stream override (snapshot entity_id → chosen stream entity_id),
# used when a notification snapshot is tapped open on the watch.
SNAPSHOT_STREAM_STORAGE_KEY = "wrist_assistant.snapshot_streams"
SNAPSHOT_STREAM_STORAGE_VERSION = 1
# Installation-wide batch-snapshot tuning (parallel-grab concurrency; 0=unlimited).
BATCH_SNAPSHOT_SETTINGS_STORAGE_KEY = "wrist_assistant.batch_snapshot_settings"
BATCH_SNAPSHOT_SETTINGS_STORAGE_VERSION = 1
# Per-camera notification snapshot aspect (entity_id → width/height). Learned
# from captured frames and persisted so a push can reserve the image's footprint
# even on the first push after a restart.
SNAPSHOT_ASPECT_STORAGE_KEY = "wrist_assistant.snapshot_aspects"
SNAPSHOT_ASPECT_STORAGE_VERSION = 1
# Custom watch complications (owner watch → record id → envelope + document).
# Revisions, tombstones and the collection token live in the envelope; the
# document is the Apple clients' CustomComplicationConfig JSON, stored as-is.
COMPLICATION_STORAGE_KEY = "wrist_assistant.custom_complications"
COMPLICATION_STORAGE_VERSION = 1
# The random key the panel sends to the complication gallery, so an uploader
# can list and delete their own uploads. Made on first use, never derived from
# anything about this Home Assistant.
GALLERY_KEY_STORAGE_KEY = "wrist_assistant.gallery_key"
GALLERY_KEY_STORAGE_VERSION = 1
# Parts: named pieces of a complication, kept as the share text their layers
# make. One library per home, never per watch. Written on the first save, so an
# install that has never saved a part has no file here at all.
PARTS_STORAGE_KEY = "wrist_assistant.parts"
PARTS_STORAGE_VERSION = 1
# The home's own looks for a tile: named arrangements of its parts. Written on
# the first save, like the parts.
LOOKS_STORAGE_KEY = "wrist_assistant.looks"
LOOKS_STORAGE_VERSION = 1
# The counts and "done" marks of tiles that no entity holds (tile_marks.py).
# Written on the first one set.
TILE_MARKS_STORAGE_KEY = "wrist_assistant.tile_marks"
TILE_MARKS_STORAGE_VERSION = 1
# The family book (family_book.py): chores, the baby's log and
# medicines. Private, so nothing but its own ops reads it. Written on the first
# change.
FAMILY_BOOK_STORAGE_KEY = "wrist_assistant.family_book"
FAMILY_BOOK_STORAGE_VERSION = 1
# Earlier versions of the library's pages (page_versions.py). Written on the
# first change of a page.
PAGE_VERSIONS_STORAGE_KEY = "wrist_assistant.page_versions"
PAGE_VERSIONS_STORAGE_VERSION = 1
# Card previews: the index of the PNG each Browse card shows, one per record,
# with the pictures themselves in a folder of their own beside it.
CARD_PREVIEW_STORAGE_KEY = "wrist_assistant.card_previews"
CARD_PREVIEW_STORAGE_VERSION = 1
# Watch config documents (owner watch → kind → envelope + document), see
# watch_config_store.py. This key is the index naming the owners; each owner's
# records live in a file of their own under this key plus a digest of the
# owner id, so one watch's save never rewrites another watch's document.
WATCH_CONFIG_STORAGE_KEY = "wrist_assistant.watch_config"
WATCH_CONFIG_STORAGE_VERSION = 1
# The home's one library of pages, status pages and menus, and each device's
# picks from it (library.py). The watch config store keeps it beside the
# per-device records, which are built from it. The `v3` is the library's own
# version, the first whose pages are for one kind of device.
WATCH_LIBRARY_STORAGE_KEY = "wrist_assistant.library_v3"
WATCH_LIBRARY_STORAGE_VERSION = 1
# A second copy of that file, written some minutes after it. Read only when the
# library's own file is gone (Home Assistant sets one it cannot parse aside),
# for what no device's record says: a page's looks and what is on no device.
WATCH_LIBRARY_COPY_STORAGE_KEY = "wrist_assistant.library_v3_copy"
# The library of the builds before that (versions 1 and 2), where one page
# served a watch and an iPhone. Never written: it is the backup from before the
# pages were split, and what such a build reads when it is put back. Keep it
# for at least two stable releases.
WATCH_LIBRARY_V2_STORAGE_KEY = "wrist_assistant.library"
# The kinds a client may read and write: the page config (`GridConfiguration`
# in the app), the watch behavior settings (`BehaviorPreferences`), the
# library catalog (`WatchLibraryCatalog`: the phone's HTTP actions and status
# pages by id and name, which the panel's tile picker reads; an older phone
# adds its macros, which were removed and are kept unread) and the
# menus (the Anywhere menu, the Entity quick menu and the page switcher's
# style, as `quickAction`, `entityRadial` and `pageSwitcher`). Step 4d batch 2
# adds the voice settings (`TTSConfiguration`: the voice defaults and the
# phrase library), the notification style (`NotificationStyleConfig`) and the
# status pages (`{"schemaVersion": 1, "statusPages": [StatusPageConfig]}`).
# Step 4d batch 5 adds the Control Center list (`{"schemaVersion": 1,
# "entities": [CuratedEntity]}`: the watch's Control Center controls, hidden
# entries and other domains included).
# Step 8 adds the rooms of a home that is not the watch's main house
# (`{"schemaVersion": 1}` plus the six room keys under their `behavior`
# names, every one optional: `roomQuickJumpEnabled`,
# `roomQuickJumpSourceEntityId`, `roomQuickJumpFallbackPageId`,
# `roomQuickJumpMappings`, `roomAutoSwitchEnabled` and
# `pointControlRoomMappingsJSON`). The main house keeps its rooms in
# `behavior`; a second home pulls no `behavior`, so its rooms travel apart
# from the global settings, which stay with the main house.
# A later kind is a new name here and a size cap below, with no change to the
# storage shape.
WATCH_CONFIG_KINDS = frozenset(
    {
        "pages",
        "behavior",
        "catalog",
        "menus",
        "voice",
        "notification_style",
        "status_pages",
        "control_center",
        "rooms",
    }
)
# The kinds the panel may save, and restore from a record's history: pages and
# behavior since the page editor moved into the panel (step 3), menus (step 4d)
# voice, notification style and status pages (step 4d batch 2) and the Control
# Center list (step 4d batch 5) and a second home's rooms (step 8). Never the
# catalog, which only the phone writes. The panel may create the first record
# of one of these kinds, but only for a watch that is paired, or for an iPhone
# of a kind in WATCH_CONFIG_PHONE_KINDS (see WatchConfigStore.panel_save).
WATCH_CONFIG_PANEL_KINDS = frozenset(
    {
        "pages",
        "behavior",
        "menus",
        "voice",
        "notification_style",
        "status_pages",
        "control_center",
        "rooms",
    }
)
# The kinds an iPhone may own (phone pages, app repo
# docs/phone_pages_mvp_2026-10.md): its own pages, status pages, menus, rooms
# and settings, drawn with the watch's own page code. Every write whose owner
# is an iPhone (the device's own put, a panel save, a restore, a move onto
# it) is refused any other kind with the code "not_for_iphone". Reads are
# untouched: the phone's notification style read still answers from its
# user's watches, and every other kind answers the phone's own record, none
# for a kind it may not own.
WATCH_CONFIG_PHONE_KINDS = frozenset(
    {
        "pages",
        "status_pages",
        "menus",
        "rooms",
        "behavior",
    }
)
# The kinds a watch may seed: its own copy of a record, sent once with
# `seed: true` on watch_config_put while Home Assistant holds no record of the
# kind (WatchConfigStore.put). The two its main house keeps for the whole
# watch (`watch_config_seed`), and its own setup of each home: pages, menus,
# voice, status pages and the Control Center list
# (`watch_config_seed_setup`). Every seed is refused `awaiting_move` while the
# watch's iPhone may still move its setup here
# (widget_secret_store.watch_move_may_still_come).
WATCH_CONFIG_SEED_KINDS = frozenset(
    {
        "behavior",
        "notification_style",
        "pages",
        "menus",
        "voice",
        "status_pages",
        "control_center",
    }
)
# The settings an iPhone's `behavior` record keeps: every key the panel's
# catalog (frontend/src/watch-settings-catalog.json) marks with
# `"devices": ["watch", "iphone"]`. A behavior write for an iPhone owner keeps
# these and PHONE_BEHAVIOR_DECODE_KEYS and drops the rest: the watch only
# settings (connection, double pinch, crown, bottom edge swipe, wrist
# motions), the room keys a watch's main house keeps in `behavior` (a phone
# has the `rooms` kind for those) and the developer flags. The runtime does
# not ship frontend/src, so the list lives here too, and
# tests/test_phone_behavior_keys.py keeps it equal to the catalog.
PHONE_BEHAVIOR_KEYS = frozenset(
    {
        # Connection
        "serverMode",
        # Interaction
        "longPressDuration",
        "entityRadialVerticalQuickRadialGestureEnabled",
        "entityRadialVerticalQuickRadialGestureTrigger",
        "entityRadialVerticalQuickRadialGestureSpeed",
        "dismissControlsOnClose",
        "showControlEntityName",
        "automationTriggerSkipConditions",
        "showPendingAnimation",
        "pendingAnimationDisabledDomains",
        "pointControlShowHUD",
        # Navigation
        "phonePageLook",
        "pageTransitionStyle",
        "pageTitleMode",
        "showPageIndicator",
        "pageIndicatorStyle",
        "pageIndicatorOpacity",
        "pageIndicatorPosition",
        "pageIndicatorSize",
        "pageIndicatorColorHex",
        "pullDownAction",
        "pullDownSceneTargetId",
        "pullDownScriptTargetId",
        "topSectionDoubleTapAction",
        "topSectionDoubleTapSceneTargetId",
        "topSectionDoubleTapScriptTargetId",
        "wrapPages",
        "popupBackgroundMaterial",
        # Camera
        "cameraStreamMode",
        "cameraRefreshRate",
        "cameraHDRefreshRate",
        "cameraRefreshOnOpen",
        "cameraRefreshOnOpenDebounce",
        "cameraRefreshOnPageOpenDelay",
        "cameraShowLoadingDots",
        "cameraSwipeSensitivity",
        "cameraSwipeWrap",
    }
)
# The settings only an iPad reads, the catalog's rows marked `["ipad"]`: wall
# mode (wall.py, app repo docs/ipad_plan_2026-12.md section 8). An iPad is an
# iPhone owner, so its `behavior` keeps these beside PHONE_BEHAVIOR_KEYS. On an
# iPhone nothing writes them.
PAD_BEHAVIOR_KEYS = frozenset(
    {
        "wallMode",
        "wallReturnAfter",
        "wallNight",
        "wallNightFrom",
        "wallNightTo",
        "wallNightBrightness",
        "wallMotionEntityId",
        "wallMotionAway",
        "wallDoorbell",
        "wallShowCalendar",
        "wallShowPeople",
        "wallShowDoors",
        "wallShowNeeds",
        "wallPhotos",
        "wallPhotoFolder",
        "wallPhotoEvery",
        "wallFromHome",
    }
)
# The keys an iPhone's `behavior` keeps beside its settings because the app
# cannot decode the document without them: `schemaVersion`, and the four
# `BehaviorPreferences` properties that are not optional in Swift and have no
# row in the catalog (`BEHAVIOR_APP_DEFAULTS` in frontend/src/watch-settings.ts).
# The other properties that are not optional are phone settings already.
PHONE_BEHAVIOR_DECODE_KEYS = frozenset(
    {
        "schemaVersion",
        "crownSensitivity",
        "crownSwitchesPages",
        "doubleTapSpeed",
        "hapticIntensity",
    }
)
# The tile kinds only an iPhone draws, and the tile keys only an iPhone reads
# on tiles both devices draw: the entries the panel's device table
# (frontend/src/watch-pages/tile-devices.json) gives `["iphone"]`.
# tests/test_tile_devices.py keeps them equal to it.
#
# A page in the library is for one kind of device (app repo
# docs/page_editor_plan_2026-12.md). A watch's page never holds one of these
# kinds: a save, a split or a copy leaves them out
# (`library.WATCH_SKIPPED_TILE_KINDS` repeats the kinds;
# tests/test_library_page_kinds.py keeps the two equal). The keys are never
# stripped: a watch ignores a key it does not read.
PHONE_ONLY_TILE_KINDS = frozenset({"map", "chart", "text_field", "web"})
PHONE_ONLY_TILE_KEYS = frozenset(
    {
        "cameraTileLive",
        "cameraTileStream",
        "cameraFullScreenStream",
        "sensorChart",
        "mediaArtwork",
    }
)
# `updated_by` on a record the panel saved, in place of a device's signing id.
WATCH_CONFIG_PANEL_WRITER = "panel"
# Compact UTF-8 JSON size a stored document may reach, per kind. Every kind in
# WATCH_CONFIG_KINDS needs an entry. The page cap is what the watch can hold:
# the watch keeps its pages in its UserDefaults, and watchOS stops an app whose
# whole defaults store passes about 1 MiB. Measured on the simulator, a 992,597
# byte page document applied and a 1,039,905 byte one crashed the app on every
# launch. The watch saves at most 700 KiB of pages
# (`WatchDefaultsBudgetRules` in the app) so the rest of its store keeps room,
# and this cap is the same 716,800 bytes: a save Home Assistant accepts is one
# the watch will use. It was 900 KiB, which Home Assistant accepted and the
# watch then refused as too large, and 2 MiB before that. The behavior settings are a flat object of a few dozen keys, so a much smaller
# cap still leaves plenty.
# A catalog of 200 entries is about 30 KB. The menus are a few dozen slots
# plus per-entity overrides, the same order as the catalog. The voice settings
# hold at most eight phrases, the notification style is a flat object of a
# couple of dozen keys, the status pages are a few pages of rows and the
# Control Center list a few dozen short entries, so the same cap leaves each
# of them plenty. A second home's rooms are six keys, a room map and a zone
# list, so 64 KiB is far more than they need. Home Assistant's HTTP server accepts
# request bodies up to 16 MiB, so the cap, not the server, is what refuses an
# oversized upload.
WATCH_CONFIG_MAX_DOCUMENT_BYTES: dict[str, int] = {
    "pages": 700 * 1024,
    "behavior": 256 * 1024,
    "catalog": 256 * 1024,
    "menus": 256 * 1024,
    "voice": 256 * 1024,
    "notification_style": 256 * 1024,
    "status_pages": 256 * 1024,
    "control_center": 256 * 1024,
    "rooms": 64 * 1024,
}
# Documents a save replaced, kept per record, oldest dropped. Storage only.
WATCH_CONFIG_HISTORY_LIMIT = 5
# What the integration advertises once it serves watch_config_get/put. The
# phone makes no watch_config request at all without it.
WATCH_CONFIG_CAPABILITY = "watch_config"
# What the integration advertises once it serves the watch_config/subscribe
# WebSocket command (watch_config_ws.py). The phone subscribes only when it
# sees this, so an older integration is never sent a command it would answer
# with "unknown_command".
WATCH_CONFIG_LIVE_CAPABILITY = "watch_config_live"
# What the integration advertises once the signed watch_config_get accepts
# `unreadable_revision` (a device saying it fetched a revision it could not
# decode). A device sends the field only when it sees this: an older
# integration would drop the key unread, so the report would go nowhere and
# that get would count as a delivery.
WATCH_CONFIG_REJECT_REPORT_CAPABILITY = "watch_config_reject_report"
# What the integration advertises once it stores the `catalog` kind. The phone
# publishes its library catalog only when it sees this: an older integration
# would refuse the kind as invalid on every upload.
WATCH_CONFIG_CATALOG_CAPABILITY = "watch_config_catalog"
# What the integration advertises once it stores the `menus` kind, carries it
# on the delta reply and lets the panel create its first record. The phone
# mirrors its menus and the watch pulls them only when it sees this: an older
# integration would refuse the kind as invalid.
WATCH_CONFIG_MENUS_CAPABILITY = "watch_config_menus"
# What the integration advertises once it stores the `voice` kind (the voice
# defaults and the phrase library), carries it on the delta reply and lets the
# panel create its first record. The phone mirrors its voice settings and the
# watch pulls them only when it sees this: an older integration would refuse
# the kind as invalid.
WATCH_CONFIG_VOICE_CAPABILITY = "watch_config_voice"
# The same for the `notification_style` kind (the Long Look's look, the watch
# app's sounds and the delivery route).
WATCH_CONFIG_NOTIFICATION_STYLE_CAPABILITY = "watch_config_notification_style"
# The same for the `status_pages` kind.
WATCH_CONFIG_STATUS_PAGES_CAPABILITY = "watch_config_status_pages"
# The same for the `control_center` kind (step 4d batch 5).
WATCH_CONFIG_CONTROL_CENTER_CAPABILITY = "watch_config_control_center"
# The same for the `rooms` kind (step 8): the rooms of a home that is not the
# watch's main house. The phone uploads a second home's rooms and the watch
# pulls them only when it sees this.
WATCH_CONFIG_ROOMS_CAPABILITY = "watch_config_rooms"
# What the integration advertises once watch_config_put takes `seed: true`
# (WATCH_CONFIG_SEED_KINDS): a watch's own copy of a kind Home Assistant holds
# no record of, refused `awaiting_move` while the watch's iPhone may still
# move its setup here. The watch seeds only when it sees this, so an older
# integration, which would take the seed over that move, is never sent one.
WATCH_CONFIG_SEED_CAPABILITY = "watch_config_seed"
# What the integration advertises once a seed may also carry the watch's own
# setup of a home: its pages, menus, voice, status pages and Control Center
# list (WATCH_CONFIG_SEED_KINDS), into an empty record only, and only once the
# watch's iPhone can no longer move its setup here. The watch seeds those only
# when it sees this; an older integration refuses them as malformed.
WATCH_CONFIG_SEED_SETUP_CAPABILITY = "watch_config_seed_setup"
# What the integration advertises once every /v2/delta reply with a body names
# the signer's own `watch_config: {"pages": rev, "behavior": rev}` (0 for a
# kind with no record) and a save of either kind wakes that owner's parked
# poll. The watch uses it as the trigger to pull; the pull itself is the
# signed watch_config_get, gated on WATCH_CONFIG_CAPABILITY. With
# WATCH_CONFIG_MENUS_CAPABILITY the field names `menus` too, and with the
# voice, notification style, status pages, Control Center and rooms
# capabilities those kinds.
WATCH_CONFIG_DELTA_CAPABILITY = "watch_config_delta"
# Each watch's installed speech voices (watch id → list, hash, time), see
# watch_voices_store.py. One small file for every watch: a list is a few
# hundred short entries at most, and it changes only when the watch's voices
# do. The panel's Watch voice picker reads it; nothing else does.
WATCH_VOICES_STORAGE_KEY = "wrist_assistant.watch_voices"
WATCH_VOICES_STORAGE_VERSION = 1
# The most voices one watch_voices_put may carry. A watch with every language
# downloaded has a couple of hundred; this leaves room without letting one
# signed request fill the file.
WATCH_VOICES_MAX_ENTRIES = 500
# What the integration advertises once /v2/delta reads `voices_hash` (the
# watch's own hash of its voice list), answers `voices_wanted: true` when it
# differs from the stored one, and serves the signed watch_voices_put op. The
# watch sends neither the hash nor the list without it.
WATCH_VOICES_CAPABILITY = "watch_voices"
# The home's HTTP action library (step 4d batch 4), see http_actions_store.py:
# one record for the whole home, not one per watch. The document is the
# phone's own HTTPActionConfig JSON, secrets included, which is why nothing
# but the panel's commands (open to every signed-in user, see
# http_actions_ws.py) ever reads it whole; no device is sent it.
HTTP_ACTIONS_STORAGE_KEY = "wrist_assistant.http_actions"
HTTP_ACTIONS_STORAGE_VERSION = 1
# What the integration advertises once it keeps that library, serves the
# signed http_actions_hand_over, http_actions_get and http_action_run ops,
# and names the library's revision as `http_actions` on every delta reply.
# The phone hands its library over, and the watch runs actions through Home
# Assistant, only when it sees this.
HTTP_ACTIONS_CAPABILITY = "http_actions"
# The home's page background photos (step 4d batch 6), see
# page_images_store.py: an index of the custom photos here, and one JPEG per
# photo in a folder of its own beside it. The built-in photos ship with the
# integration and are never in the index.
PAGE_IMAGES_STORAGE_KEY = "wrist_assistant.page_images"
PAGE_IMAGES_STORAGE_VERSION = 1
# What the integration advertises once it keeps those photos and serves the
# signed page_image_get and page_image_put ops. The phone hands its photos
# over, and a watch fetches the photos its pages name, only when it sees this.
PAGE_IMAGES_CAPABILITY = "page_images"
# Photo tiles (app repo docs/photo_tiles_plan_2026-10.md): the same store
# also keeps PNGs, and each photo's kind, label and entity id, and a tile's
# iconPhotoId counts as a use of its photo. The phone sends a tile's photo,
# and the panel offers photos for tiles, only when it sees this.
TILE_PHOTOS_CAPABILITY = "tile_photos"
# The signed page_image_list op: the home's icon photos with their label and
# entity id, so the phone can tell which things already have a photo. The
# phone asks only when it sees this.
TILE_PHOTO_LIST_CAPABILITY = "tile_photo_list"
# Edit packs for icon photos: page_image_put takes an `edit` pack beside the
# photo, page_image_list marks the photos that have one, page_image_edit_get
# reads it back and page_image_replace moves every tile from an old photo to
# its edited copy. The phone offers to edit a photo only when it sees this.
TILE_PHOTO_EDIT_CAPABILITY = "tile_photo_edit"
# The home map (app repo docs/home_map_plan_2026-10.md), see
# home_map_store.py: one document for the home, the floors, rooms and device
# pins, and a rev that goes up by one on each save.
HOME_MAP_STORAGE_KEY = "wrist_assistant.home_map"
HOME_MAP_STORAGE_VERSION = 1
# What the integration advertises once it keeps that map, serves the signed
# home_map_get, home_map_put and areas_get ops, and names the map's rev as
# `home_map_rev` on the delta reply. The iPhone offers to scan, and the watch
# and the panel offer the Home map tile, only when they see this.
HOME_MAP_CAPABILITY = "home_map"
# Each room as the iPhone scanned it, kept beside the map (home_map_store.py,
# "Scans"): its own file, never part of the map document or its rev.
HOME_MAP_SCANS_STORAGE_KEY = "wrist_assistant.home_map_scans"
HOME_MAP_SCANS_STORAGE_VERSION = 1
# What the integration advertises once it keeps those scans: home_map_put
# takes `scanned`, the room ids a scan just saved, and the panel's
# home_map/scans command reads them. The iPhone sends `scanned` only when it
# sees this; an older integration reads no such key and records nothing.
HOME_MAP_SCANS_CAPABILITY = "home_map_scans"
# What the integration advertises once the map takes `decor`, the home style of
# the iPhone's realistic 3D look. An older integration refuses a map that has
# it, so the iPhone keeps the style to itself until it sees this.
HOME_MAP_DECOR_CAPABILITY = "home_map_decor"
# What the integration advertises once it serves the signed
# home_map_page_add: an iPhone that holds pages puts a map page of one floor
# on its own pages, made in the library as the panel's Add page makes it.
# The iPhone offers its one tap only when it sees this.
HOME_MAP_PAGE_ADD_CAPABILITY = "home_map_page_add"
# What the integration advertises once it makes ready-made pages
# (ready_page.py, app repo docs/ready_made_pages_2026-12.md): the signed
# ready_page_choices lists the home's rooms and speakers, and ready_page_add
# puts a Room or a Music page on an iPhone's own pages. The iPhone offers New
# Page only when it sees this.
READY_PAGES_CAPABILITY = "ready_pages"
# What the integration advertises once it keeps live tiles (live_tiles.py, app
# repo docs/live_tiles_plan_2026-12.md): `tileControl` `live` with the `live`
# object beside it, tiles of kind `live` with no single entity, and the page
# key `slideRightAway`; and the signed page_tiles_make takes `live`.
LIVE_TILES_CAPABILITY = "live_tiles"
# A tile's `live` object, checked on a panel save or a restore (`_check_live`
# in watch_config_store.py) and by the panel when saving: at most this many
# bytes as compact UTF-8 JSON, and this many entities in one role or values in
# one option. A routine names every light of the home it turns off, so there is
# room for a big home's; `routine_run` takes as many (`MAX_RULES` in house.py).
LIVE_MAX_BYTES = 32 * 1024
LIVE_MAX_LIST = 500
# And this many characters in one of its texts: a name, a password, a mark. The
# table's own limits (30, 32, 63) are the editor's, counted as a person counts
# letters, so this one leaves room.
LIVE_MAX_TEXT = 500
# What the integration advertises once a delta poll takes `whole_entities`
# (api.py): the entities of live tiles, sent with every attribute rather than
# the slim set.
WHOLE_ENTITIES_CAPABILITY = "whole_entities"
# The forty-eight ready-made pages of live tiles (live_pages.py,
# live_pages_more.py, live_pages_looks.py and live_pages_subjects.py, app repo
# docs/live_pages_2026-12.md): `pages` in ready_page_choices, their
# kinds in ready_page_add and page_create's `ready`, and a room page made of
# live tiles for a device whose app draws them.
LIVE_PAGES_CAPABILITY = "live_pages"
# What the integration advertises once a page in the home's library is for one
# kind of device, a watch or an iPhone (library.py): an edit on one never
# reaches the other, "Use pages from <watch>" and the starter page's watch half
# make copies, and the panel copies a page to the other kind. App repo
# docs/page_editor_plan_2026-12.md.
PAGE_KINDS_CAPABILITY = "page_kinds"
# Pages of 36 columns, which only an iPad has (library.py, app repo
# docs/ipad_plan_2026-12.md): `device_kind` `ipad` where a page is made, copied
# or joined, the signed op `my_devices_get`, and `owner_id` in every page op,
# any device of the same person.
IPAD_PAGES_CAPABILITY = "ipad_pages"

# Capability for editing a page from the iPhone, key by key: the signed ops
# `pages_list`, `page_get`, `page_edit`, `page_create`, `page_copy`,
# `page_remove`, `pages_arrange`, `page_tiles_make`, `looks_list`,
# `looks_save` and `looks_delete`, for the iPhone's own pages and those of its
# user's watches (app repo docs/page_editor_plan_2026-12.md, section 4).
PAGE_EDIT_CAPABILITY = "page_edit"
# Earlier versions of a page: the signed ops `page_versions`, `page_version`
# and `page_version_restore` (page_versions.py, section 10 of that plan).
PAGE_VERSIONS_CAPABILITY = "page_versions"
# `page_create` takes `ready`, a Room or a Music page, for the iPhone's own
# pages and those of its user's watches.
PAGE_CREATE_READY_CAPABILITY = "page_create_ready"
# Each Home Assistant user's client certificate for an mTLS proxy (step 4 of
# the phone watch link removal), see client_certificate_store.py: the .p12
# bytes, its password, its fingerprint and a revision per user. A private
# Store, since it holds a private key and the password that opens it.
CLIENT_CERTIFICATE_STORAGE_KEY = "wrist_assistant.client_certificates"
CLIENT_CERTIFICATE_STORAGE_VERSION = 1
# The largest .p12 a phone may hand over. A client certificate with its key
# and a short chain is two or three KiB; this leaves room for a long chain.
CLIENT_CERTIFICATE_MAX_PKCS12_BYTES = 32 * 1024
# What the integration advertises once it keeps those certificates, serves
# the signed client_certificate_put, client_certificate_get and
# client_certificate_delete ops, and names the bound user's revision as
# `client_certificate` on the delta reply. The phone hands its certificate
# over, and a watch fetches it, only when it sees this.
CLIENT_CERTIFICATE_CAPABILITY = "client_certificate"
# Each device's latest log upload (step 4), see watch_logs_store.py: an index
# of who sent logs and when, and one JSON file per device in a folder of its
# own beside it. Read only by the device's diagnostics download.
WATCH_LOGS_STORAGE_KEY = "wrist_assistant.watch_logs"
WATCH_LOGS_STORAGE_VERSION = 1
# The largest watch_logs_put body. The watch trims its bundle to 1.5 MiB
# before sending; this is the hard stop.
WATCH_LOGS_MAX_BODY_BYTES = 2 * 1024 * 1024
# What the integration advertises once it serves the signed watch_logs_put
# op. The watch offers "Send logs to Home Assistant" only when it sees this.
WATCH_LOGS_CAPABILITY = "watch_logs"
# What the integration advertises once it serves /v2/pair/start and the
# panel's pair/lookup and pair/confirm (pairing_ws.py). A watch with no
# iPhone offers to pair by code only when /version lists this.
WATCH_PAIRING_CAPABILITY = "watch_pairing"
# What the integration advertises once /v2/pair/start takes an X25519
# `public_key_b64` and a `kind`, the confirm makes the secret and seals it to
# that key, and /v2/pair/status hands the sealed copy out. A device sends its
# public key rather than its secret only when /version lists this.
SEALED_CODE_PAIRING_CAPABILITY = "sealed_code_pairing"
# What the integration advertises once an iPhone can pair with no Home
# Assistant token: the panel's QR offer (pair/offer, offer_status,
# offer_cancel) and /v2/pair/redeem, a code confirm that stores an iPhone,
# and the signed `rekey` op. The app requires it.
PHONE_PAIRING_CAPABILITY = "phone_pairing"
# What the integration advertises once an iPhone may look up and confirm a
# watch's pairing code itself, the panel's pair/lookup and pair/confirm as
# the signed `pair_lookup` and `pair_confirm` ops (wa_v2_views.py), bound to
# the iPhone's own user. The iPhone offers "Type your watch's code" and
# answers its watch's setup link only when /version lists this.
PHONE_CONFIRMS_PAIR_CAPABILITY = "phone_confirms_pair"
# What the integration advertises once each paired watch and iPhone has a
# home network and an internet address kept here (watch_addresses.py): the
# signed addresses_get and addresses_set ops, and the record's hash as
# `addresses` on every delta reply with a body to that device. The device
# asks for its addresses after pairing, and sends the ones set on it, only
# when it sees this. The name stayed when iPhones joined.
WATCH_ADDRESSES_CAPABILITY = "watch_addresses"
# What the integration advertises once an iPhone may own pages of its own
# (app repo docs/phone_pages_mvp_2026-10.md, step 1): the watch config store
# keeps an iPhone's pages, status pages, menus, rooms and settings under the
# phone's own id and refuses it every other kind (WATCH_CONFIG_PHONE_KINDS),
# a phone's `behavior` keeps only the phone's settings (PHONE_BEHAVIOR_KEYS),
# the panel may start a phone's first record, and a /v2/delta long poll
# signed by an iPhone is served as the phone's own, with no watch push token,
# delivery mode or main house filed under it. The phone polls for its pages,
# and the panel offers them, only when it sees this.
PHONE_PAGES_CAPABILITY = "phone_pages"
# An iPhone's /v2/delta poll may carry the custom-complication store token
# the phone holds as `complications_token`. For a phone it is never an ack
# (its complication sync acks); the poll compares it as a watch's report, so
# a commit, or the panel's "Send to watch", wakes the phone's parked poll with
# the new token once. The phone sends it, and pulls its complications only
# when the token moves, with a slow fallback, only when it sees this.
PHONE_COMPLICATIONS_WAKE_CAPABILITY = "phone_complications_wake"
# An iPhone reads the voice defaults of its user's watches, read only: the
# signed watch_config_get of `voice`, signed as itself, answers from those
# watches, and the delta reply names that record's revision and hash. The phone
# asks only when it sees this. It owns no voice record, and
# WATCH_CONFIG_PHONE_KINDS stays as it is.
PHONE_VOICE_READ_CAPABILITY = "phone_voice_read"
# An iPhone reads and saves the settings (`behavior`) of its user's watches,
# signed as itself: watch_config_get and watch_config_put take an
# `owner_watch_id` naming one of the watches phone_pages_offer lists. Only
# `behavior`, only a watch that takes its settings from this home, and only
# over a record the watch already has. The app shows a watch's Device Settings
# row only when it sees this (app repo
# docs/device_settings_edit_plan_2026-11.md, step 4).
PHONE_WATCH_SETTINGS_CAPABILITY = "phone_watch_settings"
# The same for a watch's notification look (`notification_style`) and voice
# defaults (`voice`): watch_config_get and watch_config_put take an
# `owner_watch_id` for those two kinds too, over a record the watch already
# has (never a first one), and the signed watch_voices_get reads the speech
# voices that watch reported. A notification look, like the settings, only for
# a watch that takes it from this home; a voice record is each home's own.
# The app shows a watch's Notification Look and Voice rows only when it sees
# this (app repo docs/device_look_voice_plan_2026-11.md).
PHONE_WATCH_LOOK_CAPABILITY = "phone_watch_look"

# The iPhone's Rooms page for a watch. `watch_config_get` takes
# `owner_watch_id` for kind `pages`, read only (the page picker; a put of
# pages naming a watch still saves the iPhone's own), and
# `watch_config_get` and `watch_config_put` take it for kind `rooms`: the rooms
# record of a watch that takes its settings from another home (on its main
# home the rooms ride in `behavior`, which `phone_watch_settings` covers). The
# iPhone may start that record, as the panel may. App repo
# docs/rooms_on_iphone_2026-11.md.
PHONE_WATCH_ROOMS_CAPABILITY = "phone_watch_rooms"
# What the integration advertises once a page can sit on several devices: one
# page in the home's library (library.py), picked by each device, so a save on
# any of them reaches all, and the signed phone_pages_offer and
# phone_pages_link_watch ops. The name is from when such pages were linked
# copies; the shipped iPhone looks for it, so it stays. The iPhone offers to
# take a watch's pages only when it sees this.
PHONE_PAGES_LINK_CAPABILITY = "phone_pages_link"
# What the integration advertises once an iPhone's push token lives under the
# phone's own id and is paired with the watches of the same Home Assistant
# user at send time (notifications.resolve_push_routes). The phone then
# registers, reads its status and sends its test pushes with no
# companion_watch_id, reads the notification style signed as itself, and
# may drop its copy of the watch key.
PUSH_PAIRED_BY_USER_CAPABILITY = "push_paired_by_user"
# What the integration advertises once it takes the signed `move_finished` op:
# an iPhone says it has retired its copy of a watch's key, so the wait for its
# move ends at once. An iPhone sends the op only when it sees this. An older
# integration keeps the 24 hour rule (MOVE_GRACE) and the app sends nothing.
MOVE_FINISHED_CAPABILITY = "move_finished"
# What the integration advertises once it knows the four device platforms
# (`device_platform.py`): it reads `platform` on pair/start, pair/redeem,
# register_secret and update_metadata, names an Android phone and a Wear OS
# watch by their own models, files `android` and `wearos` push tokens and
# sends them through FCM, and gives `platform` back in `stored_metadata` to a
# device that said one. The Android apps look for it before they register a
# push token, and read a reply with it but no `platform` in `stored_metadata`
# as a report that fell behind. An Apple app never reads it.
DEVICE_PLATFORMS_CAPABILITY = "device_platforms"
# A new iPhone's starter page (app repo docs/magic_setup_2026-11.md): the
# signed `starter_page_make` makes one page of the home's main devices in the
# library, picks it onto the iPhone as its first pages record, and onto one
# of its user's watches when asked. The iPhone asks only when it sees this.
STARTER_PAGE_CAPABILITY = "starter_page"
# The same for an iPad (app repo docs/ipad_hub_plan_2027-01.md, section 4):
# `starter_page_make` takes `device_kind: "ipad"` and makes the Home page that
# fills an iPad. An iPad that does not see this gets an iPhone's page.
STARTER_PAGE_PAD_CAPABILITY = "starter_page_pad"
# Timers (timed_actions.py, app repo docs/just_for_a_while_plan_2026-11.md):
# the signed `timed_action_start` and `timed_action_change` ops and `timers`
# on the delta reply. The apps show the Timer menu slot only when they see
# this.
TIMED_ACTIONS_CAPABILITY = "timed_actions"
# Timers for locks, covers, valves and vacuums, and At a time for every
# timer (app repo docs/timer_more_kinds_plan_2026-12.md): `END_TABLE`'s ends,
# `until` on `timed_action_start` and `timed_action_change`, and `at` on a
# timer in `timers`. The apps show those kinds' Timer tab only when they see
# this.
TIMED_ACTIONS_KINDS_CAPABILITY = "timed_actions_kinds"
# Slow fades (light_fade.py, app repo docs/night_plan_2027-01.md, section 2):
# `fade` (minutes) on `timed_action_start` of a light that can dim, and on its
# timer in `timers`. The apps show "Slowly" in a light's Timer only when they see
# this.
LIGHT_FADE_CAPABILITY = "light_fade"
# Boosts (timed_actions.py, app repo docs/boost_plan_2026-12.md): a timer with
# `end` `restore` and `set` on a climate, water heater, humidifier or fan,
# which puts the values from before back at the end, and its `set` and
# `back` in `timers`. The apps show the Boost tab only when they see this.
BOOSTS_CAPABILITY = "boosts"
# Favorites (light_favorites.py, app repo docs/control_tabs_plan_2026-12.md):
# the signed `light_favorite_save`, `_rename`, `_delete` and `_apply` ops and
# `light_favorites` on the delta reply. The apps show the Favorites tab only
# when they see this.
LIGHT_FAVORITES_CAPABILITY = "light_favorites"
# A cover's favorites (light_favorites.py): the same ops take a cover's
# `entity_id` and keep its `position` and `tilt`, and `light_favorites` on the
# delta reply carries its list. The apps show a shade's favorites only when
# they see this.
COVER_FAVORITES_CAPABILITY = "cover_favorites"
# A media player's favorites (light_favorites.py, app repo
# docs/media_favorites_plan_2026-12.md): the same ops take a media player's
# `entity_id` and keep its speakers, their volume, its source, its sound mode
# and what it plays, `light_favorite_save` takes `play`, and the signed
# `media_started` and `media_favorite_choices` say and ask what a device
# started. The apps show a media player's Favorites tab only while this is
# listed.
MEDIA_FAVORITES_CAPABILITY = "media_favorites"
# Tell me when (tell_me_when.py, app repo docs/tell_me_when_plan_2026-12.md):
# the signed `alert_choices`, `alert_subscribe`, `alert_list` and
# `alert_cancel` ops, and `alerts` on the delta reply. The apps show the Tell
# me tab, the bell slot and the list only when they see this.
TELL_ME_WHEN_CAPABILITY = "tell_me_when"
# Activity (activity.py, app repo docs/activity_tab_plan_2026-12.md): the
# signed `activity_get` op, and a Timer that pauses an automation
# (`timed_action_start` on an automation with `end` `on`, and `until`). The
# apps show the Activity tab only when they see this.
ACTIVITY_CAPABILITY = "activity"
# Device (device_parts.py, app repo docs/device_tab_plan_2026-12.md): the
# signed `device_get` op, the other entities of an entity's device with its
# maker, model, firmware and automations. The apps show the Device tab only
# when they see this.
DEVICE_TAB_CAPABILITY = "device_tab"
# Room (room.py, app repo docs/more_tab_plan_2026-12.md): the signed
# `room_get` and `room_set` ops, everything in the room of one entity with
# All off. The apps show the Room row in the More tab only when they see this.
ROOM_TAB_CAPABILITY = "room_tab"
# Leaving and Hush (house.py, app repo docs/leaving_hush_plan_2026-12.md): the
# signed `house_get`, `house_leave`, `house_undo`, `house_hush` and
# `house_rules_set` ops, one tap for the whole house. The apps show the
# Leaving and Hush tiles and menu icons only when they see this.
HOUSE_SWEEP_CAPABILITY = "house_sweep"
# Lock Up (house.py, app repo docs/lock_up_plan_2026-12.md): `lockup` in every
# house reply, the signed `house_lock_up` op and `house_rules_set`'s
# `lockup_skip` and `lockup_add`. The apps show the Lock Up tile and menu
# icons only when they see this.
HOUSE_LOCKUP_CAPABILITY = "house_lockup"
# Which room (room_clues.py, app repo docs/magic_plan_2027-01.md): the signed
# `room_clues` op, the areas somebody moved in a moment ago. The devices
# tell the room themselves and this only helps them; the apps show Which Room in
# Settings only when they see this.
ROOM_FINDER_CAPABILITY = "room_finder"
# Bring It Here (music_bring.py, same plan): the signed `music_here` and
# `music_bring` ops. The apps show Bring It Here only when they see this.
MUSIC_BRING_CAPABILITY = "music_bring"
# Find (entity_index.py, app repo docs/night_plan_2027-01.md, section 3): the
# signed `entity_index` op, every thing of the home in a short list. The apps show
# Find only when they see this.
ENTITY_INDEX_CAPABILITY = "entity_index"
# Put it back (put_back.py, app repo docs/magic_plan_2027-01.md, section 4): the
# signed `put_back_get` and `put_back_do` ops take back a person's last change,
# and `room_remember`, `room_remembered`, `room_put_back` and `room_forget` keep
# a room as it is. The apps show Put Back and Remember This Room only when they
# see this.
PUT_BACK_CAPABILITY = "put_back"
# Rewind (rewind.py, app repo docs/magic_plan_2027-01.md): the signed
# `rewind_get` op, how the things on the Home Map were over one day. The apps
# show the map's clock button only when they see this.
REWIND_CAPABILITY = "rewind"
# An automation's last runs in plain words (automation_runs.py): the signed
# `automation_runs` op. The apps show Last Runs only when they see this.
AUTOMATION_RUNS_CAPABILITY = "automation_runs"
# A photo you can control (photo_scene.py, app repo docs/night_plan_2027-01.md,
# section 5): the signed `photo_scene_*` and `photo_lamps` ops. The apps offer to
# make one only when they see this.
PHOTO_SCENE_CAPABILITY = "photo_scene"
# A routine tile's steps, run here (routine.py): the signed `routine_run`,
# `routine_get` and `routine_undo` ops. Without it the device sends each step.
ROUTINE_RUN_CAPABILITY = "routine_run"
# Home Check (home_check.py, app repo docs/home_check_plan_2026-12.md): the
# signed `home_check_get`, `home_check_hide`, `home_check_install`,
# `home_check_skip`, `home_check_backup` and `home_check_restart` ops, low
# batteries, offline devices, updates and backups in one check. The apps show
# the Home Check tile only when they see this.
HOME_CHECK_CAPABILITY = "home_check"
# Live watts (live_watts.py): `watts` on the delta reply for each subscribed
# plug, light or fan with a power meter on its device, and the signed
# `power_get` op (watts now, the last 24 hours and today's kWh). The apps
# show watts on a tile and its control only when they see this.
LIVE_WATTS_CAPABILITY = "live_watts"
# Energy settings (energy_settings.py): the signed `energy_get` op, what the
# person set up under Energy, for the energy tiles.
ENERGY_SETTINGS_CAPABILITY = "energy_settings"
# Tile marks (tile_marks.py, app repo docs/more_tiles_plan_2026-12.md): the
# signed `tile_mark_get` and `tile_mark_set` ops, a count or a "done" that no
# entity holds. The apps count on a tile only when they see this.
TILE_MARKS_CAPABILITY = "tile_marks"
# The family book (family_book.py, app repo docs/new_subjects_plan_2026-12.md):
# the signed ops of chores, the baby and medicines, and `family_book`
# on the delta reply, a number that goes up with each change. The apps offer
# these tiles only when they see this.
FAMILY_BOOK_CAPABILITY = "family_book"
# Saying words in rooms (announce.py, the same plan): the signed `announce` op.
ANNOUNCE_CAPABILITY = "announce"
# When a sensor last said anything, also the same again (reported.py, the same
# plan): the signed `reported_get` op. The apps ask for it only when they see this.
REPORTED_CAPABILITY = "reported_times"
# `followsLight` in a tile or a page's looks: whether a light's tile is drawn in
# the color its light has. The apps offer the choice only when they see this: an
# older integration refuses a page edit with a look it does not know.
LIGHT_COLOR_CAPABILITY = "light_color"
# `tapDoes` and `holdDoes` of a tile or a kind's looks, and a slide that sets
# another device (`upOn`, `sideOn` in `slide`). The apps write them only when
# they see this, for the same reason.
TILE_TOUCH_CAPABILITY = "tile_touch"
# Comfort (comfort.py, app repo docs/comfort_chart_plan_2026-12.md): the
# signed `comfort_get` (a thermostat's chart, how long to the set point, the
# outside temperature and an open door while it heats), `comfort_pause`,
# `comfort_resume`, `comfort_doors_get` and `comfort_doors_set`. The apps
# show a thermostat's Chart tab only when they see this.
COMFORT_CHART_CAPABILITY = "comfort_chart"
# Vacuum view (vacuum_view.py, app repo docs/vacuum_view_plan_2026-12.md):
# the signed `vacuum_get` (a robot's rooms by area, where it is, its map
# picture and its parts), `vacuum_clean`, `vacuum_part_reset` and
# `vacuum_map`. The apps show a vacuum's Rooms by area, Live and Care tabs
# only when they see this.
VACUUM_VIEW_CAPABILITY = "vacuum_view"
# A ring sends the live door camera, with Unlock, Light and Talk (doorbell.py).
DOORBELL_CAPABILITY = "doorbell"
# Any camera with a speaker takes a spoken clip (camera_talk_list,
# camera_say in doorbell.py): a Talk tab on its control.
CAMERA_TALK_CAPABILITY = "camera_talk"
# Camera full screen buttons (camera_controls.py, app repo
# docs/camera_full_screen_plan_2026-12.md): the signed `camera_parts`,
# `camera_act` and `camera_clip` ops and the clip view. The apps show the
# siren, light, privacy, detections and recordings only when they see this.
CAMERA_CONTROLS_CAPABILITY = "camera_controls"

# Wall mode (wall.py, app repo docs/ipad_plan_2026-12.md section 8): the signed
# `wall_get` op, what an iPad on the wall shows of the home, and the `wall*`
# settings kept in `behavior`. An older integration drops those keys without a
# word, so the app shows the settings only when it sees this.
WALL_MODE_CAPABILITY = "wall_mode"
# What needs the person on that wall (app repo docs/ipad_hub_plan_2027-01.md
# section 5): `wall_get` has `smokes`, `alarms`, `machines` and `timers` too.
WALL_NEEDS_CAPABILITY = "wall_needs"
# Pictures of Home Assistant's media folders behind that clock
# (frame_pictures.py): the signed `frame_folders`, `frame_list` and
# `frame_picture` ops, and `frame_folders` for the panel.
FRAME_PICTURES_CAPABILITY = "frame_pictures"

# `pad_doors_get` (pad_doors.py): which scripts, scenes, buttons and covers may
# open a door, for an iPad that is locked. An iPad asks for its PIN for all of
# them without it.
PAD_DOORS_CAPABILITY = "pad_doors"

# Calendars by days (calendar_edit.py, app repo docs/ipad_hub_plan_2027-01.md
# section 7): the signed `calendar_list`, `events_get`, `event_add`,
# `event_change` and `event_remove` ops. The app shows the family board of an
# iPad and "New event" in a calendar's sheet only when it sees this.
CALENDAR_EDIT_CAPABILITY = "calendar_edit"

# Home Assistant shows things on an iPad (pad_show.py, app repo
# docs/ipad_hub_plan_2027-01.md section 6): `pad_show` and `pad_report_wanted`
# in the poll, the signed `pad_shown` and `pad_report` ops, and the actions
# show_page, show_camera, show_message and show_clock. The app reports how the
# iPad is and shows the setting `wallFromHome` only when it sees this.
PAD_SHOW_CAPABILITY = "pad_show"

# Live Activities (live_activities.py, app repo
# docs/live_activities_plan_2026-12.md): the signed `live_token_put`,
# `live_set`, `live_list` and `live_action` ops, and Live Activity pushes for
# timers, boosts and the things a person switched on. The app sends its
# tokens and shows the Lock Screen switch only when it sees this.
LIVE_ACTIVITIES_CAPABILITY = "live_activities"
# The same cards on an Android phone, as an ongoing notification (a Live
# Update on Android 16) drawn by the app from FCM data pushes (`wa_live`).
# The phone opts in per home with `live_token_put` `{"kind": "start",
# "transport": "fcm", "enabled", "home"}` only when it sees this.
LIVE_ACTIVITIES_FCM_CAPABILITY = "live_activities_fcm"
# Arriving home (arrival.py, app repo docs/magic_plan_2027-01.md section 1):
# the signed `arrival_get`, `arrival_set` and `arrival_here` ops, and the Live
# Activity kind `arrival` with its buttons in `live_action`. The iPhone shows
# the setting, and watches for its person coming home, only when it sees this.
ARRIVAL_CAPABILITY = "arrival"
# Who uses an iPhone or a watch (who.py, app repo docs/night_plan_2027-01.md
# section 1): the signed `who_*` ops, `who` on the poll, and the refusal
# `locked_way`. The apps show nothing of it until they see this.
WHO_CAPABILITY = "who"
# The longest Show tile template a device sends in a delta poll, in code
# points (Python `len`): `DELTA_MAX_TEMPLATE_CHARS` in wa_v2_views.py, and the
# app's `TemplateCondition.subscribable`. A longer one is never sent, so the
# template budget does not count it.
SHOW_TEMPLATE_MAX_CHARS = 4096
# The distinct templates one device sends in a delta poll:
# `DELTA_MAX_TEMPLATES` in wa_v2_views.py, which refuses a poll over it. The
# pages save replies report a page's use against it (`template_budget`).
TEMPLATE_BUDGET_LIMIT = 100
# Designer tiles (app repo docs/designer_tile_plan_2026-12.md): a page tile of
# kind `designer` (`entityId` `designer.<uuid>`) carries its own complication
# document as `design`, drawn by the complication renderer on the watch and
# the iPhone. The coordinator lists this capability (api.py's base set, since
# the delta's `design_` handling is its own); the apps send a design's
# template in the delta only when they see it.
DESIGNER_TILES_CAPABILITY = "designer_tiles"
DESIGNER_TILE_KIND = "designer"
# A design's budget, checked on a panel save or a restore (`_check_design` in
# watch_config_store.py) and by the panel when saving; over it is refused,
# never cut. `design` is at most this many bytes as compact UTF-8 JSON
# (`document_size`), with at most this many layers in its `elements`.
DESIGNER_MAX_DESIGN_BYTES = 48 * 1024
DESIGNER_MAX_LAYERS = 64
# A designer tile's delta key starts with this (`design_<hash>`, the hash as
# for `tile_` keys). api.py repeats it, as it imports nothing from here;
# tests/test_designer_tiles.py keeps the two equal.
DESIGN_TEMPLATE_PREFIX = "design_"
# The longest `design_` template a device sends in a delta poll, in code
# points (Python `len`): the design's compiled `template`, which a save holds
# to the same cap. Every other key keeps `DELTA_MAX_TEMPLATE_CHARS` (4096, in
# wa_v2_views.py), and `design_` keys count in `DELTA_MAX_TEMPLATES` like any
# other.
DELTA_MAX_DESIGN_TEMPLATE_CHARS = 16384
# Highest CustomComplicationConfig schemaVersion this integration can edit.
# Must track `CustomComplicationConfig.currentSchemaVersion` in the app repo.
# A newer document is displayed read-only and never re-saved.
# v5 is shape-identical to v4; it only marks documents with slotIndex > 7 so an
# old app surfaces "needs app update" instead of silently dropping them. The
# panel writes 5 only for slots above 7, keeping low-slot documents byte-stable.
# v6 marks a document an app that predates per-shape support must not draw:
# one missing a canvas shape (rectangular, circular or corner) or one carrying
# Inline (the `inline` object). A document with all three canvas shapes and no
# Inline keeps 4 or 5. The store refuses a document that breaks the pairing.
# v7 adds the four iPhone Home Screen shapes (small, medium, large, xlarge).
# A document naming any of them must say 7, so an app that predates them skips
# it with "needs app update" rather than drawing a shape it does not know.
# A document with only watch shapes keeps the version it would have had.
# v8 adds the list layer, which draws a row template once per item of a source,
# and with it the `item` and `listStat` value kinds. An app that predates them
# cannot draw a row at all and would fail the document on the unknown value
# kind, so anything carrying one must say 8 and be skipped with "needs app
# update" instead. A document with no list and no item value keeps its version.
# v9 adds pages: several faces in one slot, one showing at a time, with a layer
# saying which page it belongs to. The one key in this ladder that cannot
# degrade to "not drawn": an app that ignored it would stack every page on top
# of every other one, which is a broken face rather than a plainer one. So a
# document with pages, or with any layer pinned to a page, must say 9.
# v10 adds the `imageTime` value kind: when a picture layer was fetched, read
# by an ordinary text layer (a picture's "Timestamp" is that text over a
# capsule, in a group). An app on 9 fails the whole document on the unknown
# value kind, the v8 reason again, so a document with one must say 10. The
# older `imageTime` layer kind needs nothing.
COMPLICATION_MAX_SCHEMA_VERSION = 10
COMPLICATION_MAX_DOCUMENT_BYTES = 256 * 1024
COMPLICATION_MAX_LAYERS = 64
# Slot indices 0..COMPLICATION_MAX_SLOTS-1 map onto ComplicationStableSlot on
# the watch. The watch face picker always shows the first 8 slots and grows past
# them only when a higher slot is occupied; 64 is the hard ceiling both sides
# enforce.
COMPLICATION_MAX_SLOTS = 64
# The per-owner record ceiling, which is no longer the slot ceiling.
#
# It used to be: one complication held one slot, so 64 slots and 64 records
# were the same sentence. One shape per document ended that. A slot now holds
# one record per shape (``_slot_shapes`` in complication_store), so a watch
# preset that moves over as rectangular, circular, corner and inline is four
# records in one slot, and the old 64 refused the seventeenth moved preset
# while 48 slots stood empty.
#
# 256 was the watch's real ceiling: 64 slots times its four shapes. A phone has
# more shapes than that and so cannot fill every slot, which is fine.
#
# Raised to 512 on 2026-09-21, when the Control Center control became a document
# of its own rather than something added to a shape. Every control an author
# wants is now one more record, so the old ceiling stopped being "one per shape
# per slot" and started being a real count of designs. Doubling it keeps the
# guard well clear of anyone's real use. Nobody builds 512 designs; the number
# is a storage guard, not a budget, and at COMPLICATION_MAX_DOCUMENT_BYTES
# apiece the worst case an owner can reach is 128 MiB.
#
# The Library (below) counts under the same ceiling and its records carry a
# slotIndex like any other: no device ever reads it, but a design moved onto a
# watch keeps the slot it was made with, and one shared rule is easier to
# trust than a second set of storage rules that applies to one owner. The
# panel picks a free slot among the Library's own records.
COMPLICATION_MAX_PER_OWNER = 512

# The one owner that is not a device: the home's design Library.
#
# Every other owner id belongs to a watch or an iPhone that self-provisioned,
# so a design could not exist without a device to keep it on. The Library is
# where a design lives before it is put on anything, and where it stays when it
# is taken off everything. Nothing polls it and nothing is ever pushed to it:
# the apps fetch their own owner id and know nothing about this one. The store
# treats it as an ordinary owner string, so saving, listing, deleting and the
# revision history all work on it unchanged.
LIBRARY_OWNER_ID = "library"

# Wire-format version of the Wrist Assistant HMAC protocol. The watch app sends
# `X-WA-Version: <int>` on every signed request; the server rejects versions
# that aren't in WA_ACCEPTED_PROTOCOL_VERSIONS.
#
# v2 — full op vocabulary on /v2/action, long-poll on /v2/delta, camera streams
#      via /v2/stream/<token> handshake. The watch app carries no bearer token —
#      every call is HMAC, including the widget extension's complications. v1
#      (the original /widget/action endpoint) was removed in this release.
#
# Bump WA_PROTOCOL_VERSION only when the canonical-string format or header
# set changes incompatibly. Adding ops on the same wire format does NOT
# require a bump — the server returns 400 for unknown ops, the client can
# negotiate via op support flags or by trying the op and falling back.
WA_PROTOCOL_VERSION = 2
# Versions the server is willing to verify signatures for. Currently v2 only.
# When bumping past v2, keep the previous version here for one release window
# so old clients keep working through the rollout, then drop it.
WA_ACCEPTED_PROTOCOL_VERSIONS = frozenset({2})

# Symmetric counterpart to WA_PROTOCOL_VERSION: the oldest app-side wire
# protocol this integration is willing to talk to. WAVersionView surfaces it
# so the iOS app can decide whether to show its "update Wrist Assistant"
# banner — set this above the proto version of any client we want to retire.
#
# Today this matches WA_PROTOCOL_VERSION. The 13 bearer-authed v1 views
# (`/api/watch/*`, plus summary, states_batch, camera, audio, notifications
# and mass under `/api/wrist_assistant/`) were removed in 3.x, so a v1 app
# build can no longer connect at all. Bump this past 2 only when v3+ wire
# changes make v2 apps unable to talk to us.
MIN_SUPPORTED_APP_PROTOCOL_VERSION = 2

# Optional override copy for the "update Wrist Assistant" banner the iOS app
# renders when its proto < MIN_SUPPORTED_APP_PROTOCOL_VERSION. None falls
# back to the app's hardcoded default. Use this when a particular release's
# breaking change deserves more specific guidance than "please update".
APP_UPDATE_MESSAGE: str | None = None

# How far either side of "now" the server tolerates `X-WA-Ts` before rejecting.
# Combined with the nonce-dedupe TTL this defines the replay window.
WA_HMAC_TIMESTAMP_WINDOW_SECONDS = 30
# How long to remember nonces so an in-window replay is rejected. Must exceed
# WA_HMAC_TIMESTAMP_WINDOW_SECONDS plus the longest legitimate request hold
# (long-poll = 55 s) so the same `ts` can't be replayed across a held connection.
WA_HMAC_NONCE_TTL_SECONDS = 90

# How long a stream handshake token is valid before the watch must re-handshake.
# Single-use: the token is consumed when the watch first connects to the stream
# URL; if the connection drops, the watch needs a fresh handshake.
WA_STREAM_TOKEN_TTL_SECONDS = 30
