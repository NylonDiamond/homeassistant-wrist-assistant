"""HMAC-authenticated /v2/* endpoints for the bearer-free watch transport.

The watch app no longer carries an HA bearer token. Every request from the
watch is HMAC-signed using a per-watch secret registered with HA at pair-time.
A pair comes from the iPhone's sign-in through `register_secret`
(`WARegisterSecretView`), or from a code the watch shows and a user confirms
in the panel (`WAPairStartView`, then `pairing_ws.py`). Read-style responses
are HMAC-signed back so a wrong host can't feed the watch forged data.

Endpoints registered here:

* `POST /api/wrist_assistant/v2/register_secret` (bearer),
  `POST /api/wrist_assistant/v2/pair/start` (no auth) and
  `POST /api/wrist_assistant/v2/pair/redeem` (no auth): the ways a pair
  starts. All check the fields with `validate_pair_fields`. A sealed code
  pairing fetches its secret from `POST /api/wrist_assistant/v2/pair/status`
  (no auth) once a user confirms it.

* `POST /api/wrist_assistant/v2/action` — small JSON ops dispatched by
  `X-WA-Op`. Vocabulary covers services, single-entity reads, batch reads,
  info summaries, snapshots, templates, Music Assistant queries, push
  registration, audio uploads, camera batches/devices, and remote commands.
  Service-style ops (todo / calendar / weather / notify / tts / conversation
  / assist_satellite / mass_search / etc.) all go through `op=service` with
  optional `return_response: true` since they're just service calls — there's
  no need for a separate op per HA service. `op=bundle` answers a whole watch
  face's text sources at once (template, states, history, statistics, lists)
  so a face-wide refresh is one signed request rather than one per source per
  complication; the readers behind it live in `bundle_ops`.

* `POST /api/wrist_assistant/v2/delta` — long-poll wrapper around the existing
  delta coordinator, with HMAC auth and a signed response body (post-gzip).

* `GET  /api/wrist_assistant/v2/stream/{token}` — multipart MJPEG stream. The
  token is a single-use opaque handshake artifact minted by `op=stream_open`;
  HMAC headers don't apply to this endpoint because per-frame signing isn't
  worth the cost. The token store binds the token to (watch_id, entity_id,
  params) for ~30 s; first GET consumes it and runs the frame loop until the
  client disconnects. Watch reconnects by re-handshaking.

Stream lifecycle on /v2/action:
  * `op=stream_open`   — mint a token, get back a signed URL.
  * `op=stream_update` — change viewport / width / quality / fps mid-stream.
  * `op=stream_close`  — release an unused token (no-op if already consumed).

Why share one nonce cache between /v2/action and /v2/delta?
The op string is part of the canonical input the HMAC signs, so a nonce
captured against `op=service` cannot be replayed against `op=delta` even
with the same body. One cache is cheaper than several, and replay protection
holds.
"""

from __future__ import annotations

import asyncio
import base64
import copy
import functools
import gzip
import hmac
import json
import logging
import math
import time
import uuid
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any

import orjson
import voluptuous as vol
from aiohttp.web import Request, Response, StreamResponse
from homeassistant import loader
from homeassistant.components.camera import async_get_image
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import Context, HomeAssistant, ServiceResponse
from homeassistant.exceptions import (
    HomeAssistantError,
    ServiceNotFound,
    Unauthorized,
)
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import instance_id as ha_instance_id

try:
    # Home Assistant 2026.5 and later keep it here.
    from homeassistant.components.http.auth_util import async_user_not_allowed_do_auth
except ImportError:
    # Earlier releases define it in the auth middleware module.
    from homeassistant.components.http.auth import async_user_not_allowed_do_auth

from . import page_editor_ops, photo_scene_ops, who_gate
from .audio_upload import MAX_UPLOAD_SIZE, async_cleanup_clips, async_save_clip
from .bundle_ops import (
    BundleRequestError,
    OpError,
    async_history_result,
    async_list_result,
    async_run_bundle,
    async_state_result,
    async_statistics_result,
    async_template_result,
    normalize_bundle_request,
)
from .camera_devices import build_camera_device_groups, resolve_stream_sibling
from .camera_stream import (
    _UNSET,
    DEFAULT_FPS,
    DEFAULT_QUALITY,
    DEFAULT_WIDTH,
    MAX_BATCH_CAMERAS,
    MAX_BATCH_SNAPSHOT_CAMERAS,
    MAX_FPS,
    MAX_QUALITY,
    MAX_WIDTH,
    MIN_FPS,
    MIN_QUALITY,
    MIN_WIDTH,
    NOTIF_SNAPSHOT_MAX_BYTES,
    NOTIF_SNAPSHOT_MAX_HEIGHT,
    NOTIF_SNAPSHOT_MAX_WIDTH,
    SNAPSHOT_CAMERA_TIMEOUT,
    SNAPSHOT_DEFAULT_QUALITY,
    SNAPSHOT_MAX_BYTES,
    SNAPSHOT_MAX_HEIGHT,
    SNAPSHOT_MAX_WIDTH,
    SNAPSHOT_SLOW_CAMERA_TIMEOUT,
    ViewportState,
    _process_frame,
    _process_snapshot,
    batch_snapshot_box,
    capture_notification_snapshot,
    jpeg_aspect,
    run_batch_snapshot_stream,
    run_mjpeg_stream,
)
from .camera_webrtc import MAX_CAMERAS_PER_CALL as MAX_WEBRTC_CAMERAS_PER_CALL
from .camera_webrtc import MAX_OFFER_BYTES as MAX_WEBRTC_OFFER_BYTES
from .camera_webrtc import (
    CameraWebRTCSessions,
    WebRTCOfferError,
    camera_supports_webrtc,
)
from .camera_webrtc import client_configuration as webrtc_client_configuration
from .camera_webrtc import get_camera as get_webrtc_camera
from .client_certificate_store import (
    SOURCE_ANDROID as CLIENT_CERTIFICATE_SOURCE_ANDROID,
    SOURCE_IPHONE as CLIENT_CERTIFICATE_SOURCE_IPHONE,
    ClientCertificateError,
)
from .complication_store import (
    ComplicationConflictError,
    ComplicationStoreError,
    ComplicationValidationError,
    shapes_of,
    validate_document,
)
from .complication_ws import _seconds_since_poll
from .const import (
    APP_UPDATE_MESSAGE,
    COMPLICATION_MAX_PER_OWNER,
    COMPLICATION_MAX_SCHEMA_VERSION,
    DELTA_MAX_DESIGN_TEMPLATE_CHARS,
    DESIGN_TEMPLATE_PREFIX,
    DOMAIN,
    MIN_SUPPORTED_APP_PROTOCOL_VERSION,
    WA_PROTOCOL_VERSION,
    WA_STREAM_TOKEN_TTL_SECONDS,
    WATCH_LOGS_MAX_BODY_BYTES,
    WristAssistantData,
)
from .device_lookup import paired_device_name, show_reported_device
from .device_platform import (
    FCM_PLATFORMS,
    default_platform,
    device_noun,
    entry_form,
    is_ipad_entry,
    resolve_platform,
)
from .home_areas import home_areas, home_entities, home_floors
from .home_map_store import (
    HomeMapConflictError,
    HomeMapError,
    HomeMapInvalidError,
    HomeMapTooLargeError,
    HomeMapUnavailableError,
)
from .http_actions_runner import HTTPActionRefusal, run_input_problem
from .http_actions_store import HTTPActionsStoreError, HTTPActionsUnavailableError
from .library import ONLY_IPADS, is_pad_page, new_item_id
from .logbook_events import (
    log_hmac_failure,
    log_push_token_registered,
    log_secret_registered,
    log_secret_reprovisioned,
)
from .map_page import home_map_entity_id, map_floor, map_page_name, new_map_page
from .notifications import (
    DELIVERY_MODE_MIRROR,
    PLATFORM_IOS,
    is_iphone_entry,
    phone_family_watch_ids,
    phone_watch_ids,
    resolve_push_routes,
    watch_phone_ids,
)
from .page_images import content_type as page_image_content_type
from .page_images import normalize_id as normalize_page_image_id
from .page_images_store import (
    PageImagesError,
    PageImagesInvalidError,
    PageImagesNotFoundError,
    PageImagesTooLargeError,
    PageImagesUnavailableError,
)
from .page_images_store import (
    decode_data as decode_page_image,
)
from .page_images_store import (
    decode_edit as decode_page_image_edit,
)
from .page_links import listed_page_ids
from .pairing_ws import (
    async_confirm_code,
    async_pair_status,
    lookup_code,
    store_paired_device,
    takeover_refusal,
    wrong_entry_refusal,
)
from .live_tiles import slides_to_start
from .panel_access import device_may_take_item
from .sealed_box import (
    PAIRED_SECRET_BYTES,
    SealedBoxError,
    open_box,
    open_offer_secret,
    seal,
)
from .ready_page import (
    SCREEN_ROWS,
    ReadyPageError,
    async_hourly,
    async_ready_choices,
    build_ready_page,
    device_draws_live,
    device_draws_looks,
    device_draws_subjects,
)
from .starter_page import (
    PAD_TILE_ATTRIBUTES,
    fills_pad,
    named_entity_ids,
    new_starter_page,
    starter_sections,
    tile_count,
    tile_entity_ids,
    tile_state,
)
from .wa_pair_requests import (
    OFFER_STATE_EXPIRED,
    OFFER_STATE_OPEN,
    PAIR_KIND_IPHONE,
    PAIR_KIND_WATCH,
    PAIR_POLL_AFTER_SECONDS,
    PAIR_START_FIELDS,
    REGISTER_ID_MAX_LEN,
    REGISTER_TEXT_MAX_LEN,
    ConfirmedPairWaiting,
    PairStartRefused,
    normalize_offer_id,
    remote_is_public,
    validate_pair_fields,
    validate_pair_start,
)
from .template_guard import caller_for
from .watch_addresses import (
    INVALID_URL_ERROR,
    InvalidAddressError,
    device_addresses,
    update_device_addresses,
)
from .watch_config_store import (
    WatchConfigConflictError,
    WatchConfigLinkError,
    WatchConfigStoreError,
    WatchConfigUnavailableError,
    WatchConfigValidationError,
    short_hash,
)
from .watch_logs_store import WatchLogsError
from .watch_voices_store import VOICES_HASH_RE, WatchVoicesValidationError
from .who import (
    LOCKED_WAY,
    LOCKED_WORDS,
    op_who_get,
    op_who_pin_set,
    op_who_set,
    op_who_unlock,
)
from .widget_hmac import (
    WAHMACError,
    WANonceCache,
    precheck_wa_request,
    refusal_reply,
    sign_response,
    validate_wa_request,
)
from .widget_secret_store import LABEL_IPHONE_SELF_PROVISION

_LOGGER = logging.getLogger(__name__)


def _prebind_relay_token(
    hass: HomeAssistant, domain_data: WristAssistantData, watch_id: str, platform: str
) -> None:
    """Mint the relay_token for a just-registered device in the background.

    Without this the FIRST push after registration pays an extra relay round
    trip (``/v1/register``) before ``/v1/push/send``, because ``send_push`` only
    binds lazily. Doing it now, off the request path, means the first alert
    goes out in one RTT. Best effort: a relay outage here is logged by the
    client and ``send_push`` simply falls back to binding lazily.
    """
    client = domain_data.apns_client
    if client is None:
        return

    async def _run() -> None:
        try:
            await client.ensure_relay_token(watch_id, platform)
        except Exception:  # noqa: BLE001 — background best-effort
            _LOGGER.debug("relay token prebind failed for %s/%s", watch_id, platform)

    hass.async_create_task(
        _run(), name=f"wrist_assistant_relay_prebind_{watch_id}_{platform}"
    )


# ── shared dispatch context ───────────────────────────────────────────────


@dataclass
class _OpContext:
    """Per-request state passed to op handlers.

    `body` is the raw request bytes (already HMAC-validated). For JSON ops the
    handler receives `payload` pre-parsed; raw-body ops (audio_upload) read
    `body` directly.
    """

    hass: HomeAssistant
    domain_data: WristAssistantData
    payload: dict[str, Any]
    body: bytes
    secret_bytes: bytes
    watch_id: str
    version: int
    request: Request
    op: str
    algo: str
    nonce: str = ""
    """The request's nonce, which a bound reply's signature names."""
    user_id: str | None = None
    """The Home Assistant user the device's secret is bound to (see
    `WidgetSecretEntry.user_id`). None for an entry that predates binding."""

    def new_context(self) -> Context:
        """A `Context` for anything this request does to Home Assistant.

        Carries the bound user so service calls and events run with that
        user's rights and are attributed to them, exactly as the mobile_app
        webhook does. With no bound user this is a plain anonymous context,
        which is what Home Assistant would have made on its own.

        The context is noted as this device's, so the Activity tab can say
        which device made a change (`activity.py`).
        """
        context = Context(user_id=self.user_id)
        contexts = getattr(self.domain_data, "activity_contexts", None)
        if contexts is not None:
            contexts.note_context(context.id, self.watch_id)
        put_back = getattr(self.domain_data, "put_back", None)
        if put_back is not None:
            put_back.note_context(context.id, self.user_id, self.watch_id)
        return context

    def undo_context(self) -> Context:
        """A context for an op that puts things back: what it changes is not a
        change Put Back takes back (`put_back.py`)."""
        context = self.new_context()
        put_back = getattr(self.domain_data, "put_back", None)
        if put_back is not None:
            put_back.keep_quiet(context.id)
        return context

    def signed_json(
        self,
        body: dict[str, Any],
        *,
        status: int = 200,
        compress: bool = True,
    ) -> Response:
        """Serialize JSON, sign it, return with X-WA-Ts/X-WA-Sig headers.

        `OPT_NON_STR_KEYS` lets us round-trip HA state attributes that contain
        nested dicts with non-string keys (e.g. a `number` entity's
        `reserved_values: {0: "..."}`). Without it, `orjson.dumps` raises
        `TypeError: Dict key must be str` and the op handler 500s.

        Response is gzipped when the client supports it and the body is large
        enough to benefit. Signing happens against the un-gzipped JSON bytes
        because watchOS URLSession decompresses transparently before the watch
        verifies; signing the wire bytes would never verify. ``compress=False``
        is for a picture: it gets little smaller, and that would hold up Home
        Assistant for a tenth of a second and more.
        """
        json_bytes = orjson.dumps(
            body, default=str, option=orjson.OPT_NON_STR_KEYS
        )
        accept_encoding = self.request.headers.get("Accept-Encoding", "")
        gzip_ok = compress and "gzip" in accept_encoding and len(json_bytes) > 256

        ts = int(time.time())
        sig = sign_response(
            self.secret_bytes,
            self.op,
            self.watch_id,
            ts,
            json_bytes,
            version=self.version,
            algo=self.algo,
            nonce=self.nonce,
        )

        headers = {"X-WA-Ts": str(ts), "X-WA-Sig": sig}
        if gzip_ok:
            wire_body = gzip.compress(json_bytes, compresslevel=1)
            headers["Content-Encoding"] = "gzip"
        else:
            wire_body = json_bytes

        return Response(
            body=wire_body,
            status=status,
            content_type="application/json",
            headers=headers,
        )

    def signed_bytes(
        self,
        body: bytes,
        *,
        status: int = 200,
        content_type: str = "application/octet-stream",
        extra_headers: dict[str, str] | None = None,
    ) -> Response:
        """Sign arbitrary bytes and return the response with HMAC headers."""
        ts = int(time.time())
        sig = sign_response(
            self.secret_bytes,
            self.op,
            self.watch_id,
            ts,
            body,
            version=self.version,
            algo=self.algo,
            nonce=self.nonce,
        )
        headers = {"X-WA-Ts": str(ts), "X-WA-Sig": sig}
        if extra_headers:
            headers.update(extra_headers)
        return Response(
            body=body,
            status=status,
            content_type=content_type,
            headers=headers,
        )


# The body of the signed 403 a device gets when the Home Assistant user its
# key is bound to was deleted. Unlike a plain 401 (unknown key, bad
# signature), pairing again with the same key cannot help, and the device can
# say why. Signed, so the device knows this Home Assistant said it.
USER_GONE_ERROR = "user_gone"
USER_GONE_MESSAGE = (
    "The Home Assistant user this device was paired to no longer exists. "
    "Pair it again."
)

# The same signed 403 when the bound user still exists but may not sign in
# on this request: disabled, or local only and the request came from outside
# the home. The key is fine and pairing again cannot help, so the device must
# keep its key and say who can fix it, rather than read a plain 401 as a key
# Home Assistant no longer knows.
NOT_ALLOWED_ERROR = "not_allowed"
NOT_ALLOWED_MESSAGE = (
    "The Home Assistant user this device was paired to is turned off, or may "
    "only sign in at home. Ask a Home Assistant admin."
)

# Devices already logged as refused for a deleted user, so the INFO line is
# written once per device per run rather than on every poll.
_USER_GONE_LOGGED: set[str] = set()


async def _async_bound_user_refusal(
    hass: HomeAssistant, user_id: str | None, request: Request
) -> str | None:
    """Why the user a secret is bound to may not act on this request, or
    None when they may (see ``_async_bound_user_ok``). ``USER_GONE_ERROR``
    when Home Assistant has no such user any more, ``NOT_ALLOWED_ERROR`` when
    the user is disabled or local only on a remote request."""
    if user_id is None:
        return None
    user = await hass.auth.async_get_user(user_id)
    if user is None:
        return USER_GONE_ERROR
    if async_user_not_allowed_do_auth(hass, user, request) is not None:
        return NOT_ALLOWED_ERROR
    return None


def _user_gone_response(
    validated: Any, secret_bytes: bytes, view: str
) -> Response:
    """The signed 403 for a device whose bound user was deleted, logged at
    INFO once per device."""
    if validated.watch_id not in _USER_GONE_LOGGED:
        _USER_GONE_LOGGED.add(validated.watch_id)
        _LOGGER.info(
            "Refused %s from %s: the Home Assistant user its key is bound to "
            "was deleted. Remove the device in the HouseLit panel, or "
            "pair it again",
            view,
            validated.watch_id,
        )
    return _signed_refusal_response(
        validated, secret_bytes, USER_GONE_ERROR, USER_GONE_MESSAGE
    )


def _not_allowed_response(validated: Any, secret_bytes: bytes) -> Response:
    """The signed 403 for a device whose bound user is disabled, or local
    only on a request from outside the home."""
    return _signed_refusal_response(
        validated, secret_bytes, NOT_ALLOWED_ERROR, NOT_ALLOWED_MESSAGE
    )


def _signed_refusal_response(
    validated: Any,
    secret_bytes: bytes,
    error: str,
    message: str,
    status: int = 403,
) -> Response:
    """A signed ``{"ok": false, "error", "message"}`` refusal (403 unless
    `status` says otherwise) for a good signature whose bound user may not
    act, signed with the device's own key over the request's op so the device
    can trust the reason."""
    json_bytes = orjson.dumps({"ok": False, "error": error, "message": message})
    ts = int(time.time())
    sig = sign_response(
        secret_bytes,
        validated.op,
        validated.watch_id,
        ts,
        json_bytes,
        version=validated.version,
        algo=validated.algo,
        nonce=validated.nonce,
    )
    return Response(
        body=json_bytes,
        status=status,
        content_type="application/json",
        headers={"X-WA-Ts": str(ts), "X-WA-Sig": sig},
    )


def _locked_way_response(ctx: _OpContext, knows: bool) -> Response:
    """The signed refusal of a call that a Kids or Guest device may not make. It
    says nothing of the key or the user. An app that does not know the word gets a
    409 for a tap, as ``NOT_PERMITTED_STATUS`` says why; of a setting it owes, a 403
    is what it keeps and sends again."""
    is_tap = ctx.op in who_gate.DOORS
    return _signed_refusal_response(ctx, ctx.secret_bytes, LOCKED_WAY, LOCKED_WORDS, status=409 if is_tap and not knows else 403)


async def _async_bound_user_ok(
    hass: HomeAssistant, user_id: str | None, request: Request
) -> bool:
    """Whether the user a secret is bound to may still act, on this request.

    A secret outlives Home Assistant's own tokens, so this is where a
    disabled or deleted user loses the devices they paired: the HMAC still
    verifies, but the request is refused. An unbound entry (paired before
    user binding, not yet re-provisioned) passes; there is no user to check.
    The lookup is an in-memory dictionary read, not I/O.

    The rest is Home Assistant's own check for its tokens
    (`async_user_not_allowed_do_auth`): the user must be active, and a user
    marked local only is refused unless the request comes from the local
    network and not through Home Assistant Cloud. A signed request runs as
    that user, so it gets no further than the user's own token would.
    """
    return await _async_bound_user_refusal(hass, user_id, request) is None


async def _async_device_may_stream(
    hass: HomeAssistant, watch_id: str, request: Request
) -> bool:
    """Whether a device may still use a camera stream token it was handed.

    The checks a signed request gets in ``WAActionView.post``, run again when
    the token is used and while the stream runs: the token was minted by a
    signed request, but the device may have been removed, or its user
    disabled, since. No integration loaded (a reload) counts as no.
    """
    domain_data: WristAssistantData | None = hass.data.get(DOMAIN)
    if domain_data is None:
        return False
    secret_entry = domain_data.widget_secret_store.get(watch_id)
    if secret_entry is None or secret_entry.secret_bytes is None:
        return False
    return await _async_bound_user_ok(hass, secret_entry.user_id, request)


def _note_signed_use(domain_data: WristAssistantData, watch_id: str, secret_b64: str) -> None:
    """Tell the pairing store a request from ``watch_id`` was signed with
    ``secret_b64``.

    A device that signs with the secret from its sealed pairing box has
    opened the box, so the box is dropped and a new ``pair/start`` for the
    id is no longer refused (``PairRequestStore.note_signed_use``). Both
    signed views call this once the signature checks out.
    """
    pair_store = getattr(domain_data, "pair_request_store", None)
    if pair_store is not None and pair_store.note_signed_use(watch_id, secret_b64):
        _LOGGER.debug(
            "watch_id=%s signed with its sealed pairing's secret; its box is dropped",
            watch_id,
        )


def _log_signed_request_rejected(
    hass: HomeAssistant,
    domain_data: WristAssistantData,
    request: Request,
    reason: str,
) -> None:
    """The Logbook row for a refused signature, left out when it is expected.

    A known watch pairing again by code polls ``verify_identity`` with its
    new secret while Home Assistant still holds the old one, so every poll
    fails ``bad_signature`` until a user confirms the code. Those failures
    are the pairing working, not a fault; a row for each, every few seconds,
    would bury the Logbook. While the watch id has a pending request it is
    treated as unknown, which ``log_hmac_failure`` never logs.
    """
    attempted_watch = request.headers.get("X-WA-Watch", "")
    pair_store = getattr(domain_data, "pair_request_store", None)
    pairing = bool(
        attempted_watch and pair_store is not None and pair_store.has_pending(attempted_watch)
    )
    log_hmac_failure(
        hass,
        watch_id=attempted_watch,
        reason=reason,
        is_known_watch=not pairing
        and domain_data.widget_secret_store.get(attempted_watch) is not None,
    )


# ── /v2/action view ──────────────────────────────────────────────────────


class WAActionView(HomeAssistantView):
    """HMAC-authenticated dispatch for small ops.

    Lives at `/api/wrist_assistant/v2/action`. Validates HMAC, parses the JSON
    body, looks up the op handler in `_OP_HANDLERS`, returns the handler's
    Response. Unknown op → 400. Auth failure → 401 (uniform reason regardless
    of which check failed; debug log carries the specific tag), save a
    timestamp outside the window, which says ``clock_off`` and the server's
    time (``refusal_reply``). One
    exception: a good signature from a device whose bound Home Assistant
    user was deleted gets a signed 403 ``{"ok": false, "error":
    "user_gone", "message"}`` (``_user_gone_response``), as the delta view
    does, so the device can say that pairing again is the way back. A bound
    user that is disabled, or local only on a remote request, gets the same
    signed 403 with ``"not_allowed"`` (``_not_allowed_response``), so the
    device keeps its key instead of reading a 401 as a forgotten one.
    """

    url = "/api/wrist_assistant/v2/action"
    name = "api:wrist_assistant_v2_action"
    # HMAC handles auth; HA's bearer middleware is bypassed.
    requires_auth = False

    def __init__(self, hass: HomeAssistant, nonce_cache: WANonceCache) -> None:
        self._hass = hass
        self._nonce_cache = nonce_cache

    async def post(self, request: Request) -> Response:
        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return _not_loaded_reply(self._hass)

        # Every check that needs no body comes first, so a stranger who
        # knows no paired watch never gets a body read, and the read is then
        # held to the largest body an op takes.
        try:
            precheck_wa_request(request, domain_data.widget_secret_store)
        except WAHMACError as err:
            _LOGGER.debug("WA HMAC rejected (v2/action): %s", err.reason)
            _log_signed_request_rejected(self._hass, domain_data, request, err.reason)
            text, content_type = refusal_reply(err)
            return Response(status=401, text=text, content_type=content_type)
        body = await _read_capped_body(request, ACTION_MAX_BODY_BYTES)
        if body is None:
            return Response(status=413, text="Request body too large")

        try:
            validated = validate_wa_request(
                request,
                body,
                domain_data.widget_secret_store,
                self._nonce_cache,
            )
        except WAHMACError as err:
            _LOGGER.debug("WA HMAC rejected (v2/action): %s", err.reason)
            _log_signed_request_rejected(self._hass, domain_data, request, err.reason)
            text, content_type = refusal_reply(err)
            return Response(status=401, text=text, content_type=content_type)

        secret_entry = domain_data.widget_secret_store.get(validated.watch_id)
        if secret_entry is None or secret_entry.secret_bytes is None:
            # Race with deletion between validate and dispatch, or storage
            # corruption — either way, treat as unknown.
            return Response(status=401, text="Unauthorized")
        _note_signed_use(domain_data, validated.watch_id, secret_entry.secret_b64)
        refusal = await _async_bound_user_refusal(
            self._hass, secret_entry.user_id, request
        )
        if refusal == USER_GONE_ERROR:
            return _user_gone_response(validated, secret_entry.secret_bytes, "v2/action")
        if refusal is not None:
            _LOGGER.debug(
                "WA request refused (v2/action): bound user of %s is disabled "
                "or local only on a remote request",
                validated.watch_id,
            )
            return _not_allowed_response(validated, secret_entry.secret_bytes)

        # Audio upload sends raw bytes; everything else is JSON.
        if validated.op == "audio_upload":
            payload: dict[str, Any] = {}
        else:
            try:
                parsed = orjson.loads(body) if body else {}
            except (ValueError, orjson.JSONDecodeError):
                return Response(status=400, text="Invalid JSON body")
            if not isinstance(parsed, dict):
                return Response(status=400, text="Expected JSON object body")
            payload = parsed

        ctx = _OpContext(
            hass=self._hass,
            domain_data=domain_data,
            payload=payload,
            body=body,
            secret_bytes=secret_entry.secret_bytes,
            watch_id=validated.watch_id,
            version=validated.version,
            request=request,
            op=validated.op,
            algo=validated.algo,
            nonce=validated.nonce,
            user_id=secret_entry.user_id,
        )

        handler = _OP_HANDLERS.get(validated.op)
        if handler is None:
            return Response(status=400, text=f"Unknown op: {validated.op}")

        # A Kids or Guest device (who.py), from whatever app, widget or button.
        who = getattr(domain_data, "who", None)
        if who is not None and who.stops(validated.watch_id, validated.op, payload):
            return _locked_way_response(ctx, who.knows(validated.watch_id))

        try:
            return await handler(ctx)
        except HomeAssistantError as err:
            _LOGGER.warning("Op %s failed: %s", validated.op, err)
            return ctx.signed_json({"ok": False, "error": str(err)}, status=502)
        except Exception:
            _LOGGER.exception("Unexpected error in op %s", validated.op)
            return Response(status=500, text="Internal error")


# ── /v2/delta view ───────────────────────────────────────────────────────

# Input caps on a delta poll. A real watch sends a few hundred entity ids in
# a few KB; these leave room for the largest home and refuse the rest before
# any of it reaches the coordinator.
DELTA_MAX_TEMPLATES = 100
# The body cap covers the template caps this server advertises: 256 KiB for
# the entity lists and ordinary templates, as before designer tiles, plus
# every one of the 100 templates at a designer tile's 16384 code points,
# twice over for JSON escaping (a quote goes as two bytes). Without the room
# a device with many designs got a 413 for the whole poll, and every update
# stopped with it.
DELTA_MAX_BODY_BYTES = 256 * 1024 + 2 * DELTA_MAX_TEMPLATES * DELTA_MAX_DESIGN_TEMPLATE_CHARS

# The longest body /v2/action reads. The largest op body is a watch's logs
# (``WATCH_LOGS_MAX_BODY_BYTES``, 2 MiB); the room over it lets a slightly
# larger upload still reach that op and hear its own ``too_large``.
ACTION_MAX_BODY_BYTES = WATCH_LOGS_MAX_BODY_BYTES + 1024 * 1024

# The longest body the pairing views and register_secret read. Every field
# they take is at most a few hundred characters
# (``wa_pair_requests.REGISTER_TEXT_MAX_LEN``), so a real body is well under
# 4 KiB; anything near this cap is not a pairing.
PAIR_MAX_BODY_BYTES = 16 * 1024
DELTA_MAX_ENTITIES = 2000
# Every template key but a designer tile's (`design_`), which may be up to
# `DELTA_MAX_DESIGN_TEMPLATE_CHARS` (const.py); see `_template_char_cap`.
DELTA_MAX_TEMPLATE_CHARS = 4096
DELTA_MAX_SUMMARY_ENTITIES = 2000
DELTA_MAX_CUSTOM_ENTITIES = 2000
# The longest `caps_hash` or `epoch` read from a lean poll. Both are 16 hex
# digits as this server writes them; anything longer reads as absent.
_DELTA_TOKEN_MAX_CHARS = 64


def _not_loaded_status(hass: HomeAssistant) -> int:
    """What a view answers while the integration has no data to serve.

    404 with no config entry: the views stay registered after the entry is
    deleted, until the next restart, and nothing is loading then, so an app
    must read a missing integration. 503 with an entry that is loading or that
    failed, which says try again. An app asks ``/version`` only after a delta
    404, so every view has to agree.
    """
    return 503 if hass.config_entries.async_entries(DOMAIN) else 404


def _not_loaded_reply(hass: HomeAssistant) -> Response:
    """`_not_loaded_status` for a view that answers plain text."""
    return Response(status=_not_loaded_status(hass), text="Integration not loaded")


async def _read_capped_body(request: Request, limit: int) -> bytes | None:
    """The request body, or None when it is longer than ``limit`` bytes.

    A declared length over the limit is refused before anything is read, and
    a body with no declared length (chunked) is read only up to the limit.
    """
    declared = request.content_length
    if declared is not None and declared > limit:
        return None
    chunks: list[bytes] = []
    size = 0
    while True:
        chunk = await request.content.read(64 * 1024)
        if not chunk:
            return b"".join(chunks)
        size += len(chunk)
        if size > limit:
            return None
        chunks.append(chunk)


class _BodyTooLarge(ValueError):
    """A body over its view's cap. A ValueError, so a view that does not
    catch it on its own answers it as invalid JSON."""


async def _read_capped_json(request: Request, limit: int) -> Any:
    """The JSON body, read only up to ``limit`` bytes. Raises
    ``_BodyTooLarge`` over the cap, and ValueError (UnicodeDecodeError among
    them) for a body that is not JSON, as ``request.json()`` does."""
    raw = await _read_capped_body(request, limit)
    if raw is None:
        raise _BodyTooLarge("request body too large")
    return json.loads(raw)


def _template_char_cap(key: Any) -> int:
    """The longest template a delta poll may send under ``key``, in code
    points: ``DELTA_MAX_DESIGN_TEMPLATE_CHARS`` for a designer tile's
    (``design_``), ``DELTA_MAX_TEMPLATE_CHARS`` for any other."""
    if isinstance(key, str) and key.startswith(DESIGN_TEMPLATE_PREFIX):
        return DELTA_MAX_DESIGN_TEMPLATE_CHARS
    return DELTA_MAX_TEMPLATE_CHARS


def _delta_over_caps(payload: dict[str, Any]) -> str | None:
    """Why a delta poll asks for more than the caps allow, or None. Counted on
    what was sent, before junk entries are filtered out."""
    entities = payload.get("entities")
    if isinstance(entities, list) and len(entities) > DELTA_MAX_ENTITIES:
        return f"entities is limited to {DELTA_MAX_ENTITIES} ids"
    templates = payload.get("templates")
    if isinstance(templates, dict):
        if len(templates) > DELTA_MAX_TEMPLATES:
            return f"templates is limited to {DELTA_MAX_TEMPLATES} entries"
        for key, value in templates.items():
            cap = _template_char_cap(key)
            if not isinstance(value, str) or len(value) <= cap:
                continue
            if cap == DELTA_MAX_TEMPLATE_CHARS:
                return f"a template is limited to {DELTA_MAX_TEMPLATE_CHARS} characters"
            return f"a designer tile's template is limited to {cap} characters"
    have = payload.get("template_have")
    if isinstance(have, dict) and len(have) > DELTA_MAX_TEMPLATES:
        return f"template_have is limited to {DELTA_MAX_TEMPLATES} entries"
    summary = payload.get("summary_entities")
    if isinstance(summary, dict):
        total = sum(len(ids) for ids in summary.values() if isinstance(ids, list))
        if total > DELTA_MAX_SUMMARY_ENTITIES:
            return f"summary_entities is limited to {DELTA_MAX_SUMMARY_ENTITIES} ids"
    custom = payload.get("custom_entity_ids")
    if isinstance(custom, list) and len(custom) > DELTA_MAX_CUSTOM_ENTITIES:
        return f"custom_entity_ids is limited to {DELTA_MAX_CUSTOM_ENTITIES} ids"
    return None


async def _readable_whole(hass: HomeAssistant, raw: list[Any], user_id: str | None) -> list[str]:
    """The entities a poll asks for with every attribute (``whole_entities``,
    the ones live tiles show). Any of its entities may be: a page of a big
    home names hundreds, and one left out would lack what its tile draws. One
    the device's user may not read stays as slim as it was before live tiles."""
    from homeassistant.auth.permissions.const import POLICY_READ

    asked = [eid for eid in raw if isinstance(eid, str) and eid][:DELTA_MAX_ENTITIES]
    if user_id is None:
        return asked
    user = await hass.auth.async_get_user(user_id)
    if user is None:
        return []
    return [eid for eid in asked if user.permissions.check_entity(eid, POLICY_READ)]


def _lean_request(payload: dict[str, Any]) -> tuple[bool, str | None, str | None]:
    """``(lean, caps_hash, epoch)`` from a delta poll. ``caps_hash`` is read
    only with ``lean: true``. ``epoch`` is read on every poll: the first poll
    of a new client on the device is full, and its cursor can come from
    before a restart (R5-066). A value that is not a short string reads as
    absent."""

    def token(raw: Any) -> str | None:
        if isinstance(raw, str) and 0 < len(raw) <= _DELTA_TOKEN_MAX_CHARS:
            return raw
        return None

    epoch = token(payload.get("epoch"))
    if payload.get("lean") is not True:
        return False, None, epoch
    return True, token(payload.get("caps_hash")), epoch


def _held_revision(raw: Any) -> int | None:
    """A revision a device reports holding: a whole number from 0 up, or
    None for anything else (a bool included)."""
    if isinstance(raw, int) and not isinstance(raw, bool) and raw >= 0:
        return raw
    return None


def _held_hash(raw: Any) -> str | None:
    """A hash a device reports holding (the ``addresses`` one): a short
    non-empty string, or None for anything else."""
    if isinstance(raw, str) and 0 < len(raw) <= _DELTA_TOKEN_MAX_CHARS:
        return raw
    return None


def _held_revisions(raw: Any) -> dict[str, int] | None:
    """The ``watch_config`` revisions a device reports holding, kind by
    kind. A kind whose revision is not one is left out; anything but an
    object reads as absent."""
    if not isinstance(raw, dict):
        return None
    held = {
        kind: revision
        for kind, value in raw.items()
        if isinstance(kind, str) and (revision := _held_revision(value)) is not None
    }
    return held or None


class WADeltaView(HomeAssistantView):
    """HMAC-authenticated long-poll wrapper for delta updates.

    Holds the connection up to MAX_TIMEOUT_SECONDS while waiting for state changes.
    Response body is gzipped when the client advertises it; HMAC signs the
    bytes shipped on the wire (post-gzip), so an attacker can't substitute
    a different uncompressed body that decompresses identically.
    """

    url = "/api/wrist_assistant/v2/delta"
    name = "api:wrist_assistant_v2_delta"
    requires_auth = False

    def __init__(self, hass: HomeAssistant, nonce_cache: WANonceCache) -> None:
        self._hass = hass
        self._nonce_cache = nonce_cache

    async def post(self, request: Request) -> Response:
        from .api import (  # local import — avoids module-load cycle
            DEFAULT_TIMEOUT_SECONDS,
            MAX_TIMEOUT_SECONDS,
            MIN_TIMEOUT_SECONDS,
            HeldConfig,
        )

        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return _not_loaded_reply(self._hass)

        # Every check that needs no body comes first, as for v2/action, so a
        # stranger who knows no paired watch never makes Home Assistant read
        # a body of up to DELTA_MAX_BODY_BYTES.
        try:
            precheck_wa_request(request, domain_data.widget_secret_store)
        except WAHMACError as err:
            _LOGGER.debug("WA HMAC rejected (v2/delta): %s", err.reason)
            _log_signed_request_rejected(self._hass, domain_data, request, err.reason)
            text, content_type = refusal_reply(err)
            return Response(status=401, text=text, content_type=content_type)
        body = await _read_capped_body(request, DELTA_MAX_BODY_BYTES)
        if body is None:
            return Response(status=413, text="Request body too large")

        try:
            validated = validate_wa_request(
                request,
                body,
                domain_data.widget_secret_store,
                self._nonce_cache,
            )
        except WAHMACError as err:
            _LOGGER.debug("WA HMAC rejected (v2/delta): %s", err.reason)
            _log_signed_request_rejected(self._hass, domain_data, request, err.reason)
            text, content_type = refusal_reply(err)
            return Response(status=401, text=text, content_type=content_type)

        secret_entry = domain_data.widget_secret_store.get(validated.watch_id)
        if secret_entry is None or secret_entry.secret_bytes is None:
            return Response(status=401, text="Unauthorized")
        _note_signed_use(domain_data, validated.watch_id, secret_entry.secret_b64)
        refusal = await _async_bound_user_refusal(
            self._hass, secret_entry.user_id, request
        )
        if refusal == USER_GONE_ERROR:
            return _user_gone_response(validated, secret_entry.secret_bytes, "v2/delta")
        if refusal is not None:
            _LOGGER.debug(
                "WA request refused (v2/delta): bound user of %s is disabled "
                "or local only on a remote request",
                validated.watch_id,
            )
            return _not_allowed_response(validated, secret_entry.secret_bytes)

        try:
            payload = orjson.loads(body) if body else {}
        except (ValueError, orjson.JSONDecodeError):
            return Response(status=400, text="Invalid JSON body")
        if not isinstance(payload, dict):
            return Response(status=400, text="Expected JSON object body")
        over_caps = _delta_over_caps(payload)
        if over_caps is not None:
            return Response(status=400, text=over_caps)

        # Cross-check: the watch_id in the HMAC header is the source of truth.
        # If the body's watch_id disagrees, reject — a confused client should
        # not be allowed to address another watch's session.
        body_watch_id = payload.get("watch_id")
        if isinstance(body_watch_id, str) and body_watch_id and body_watch_id != validated.watch_id:
            _LOGGER.debug("v2/delta watch_id mismatch (header vs body)")
            return Response(status=400, text="watch_id mismatch")

        # Use the HMAC-validated watch_id; ignore whatever the body said.
        watch_id = validated.watch_id
        config_hash = payload.get("config_hash")
        since = payload.get("since")
        entities = payload.get("entities")
        timeout = payload.get("timeout", DEFAULT_TIMEOUT_SECONDS)

        if not isinstance(config_hash, str) or not config_hash:
            return Response(status=400, text="config_hash is required")
        # Only an iPhone app with phone pages polls as itself, so this is
        # what lets the panel offer the phone for pages.
        domain_data.widget_secret_store.note_phone_pages(watch_id)
        # A watch from before the setup move polling after its wait ended has
        # had its chance to send its own setup (`seed_pending`), if its app is
        # new enough to send one.
        domain_data.widget_secret_store.note_move_end_heard(watch_id)
        if since is not None and not isinstance(since, (str, int)):
            return Response(status=400, text="since must be a cursor")
        if entities is not None and not isinstance(entities, list):
            return Response(status=400, text="entities must be an array of entity IDs")

        normalized_entities: list[str] | None = None
        if entities is not None:
            normalized_entities = [
                eid for eid in entities if isinstance(eid, str) and eid
            ]

        whole_entities: list[str] | None = None
        raw_whole = payload.get("whole_entities")
        if normalized_entities is not None and isinstance(raw_whole, list) and raw_whole:
            whole_entities = await _readable_whole(self._hass, raw_whole, secret_entry.user_id)

        if not isinstance(timeout, int):
            return Response(status=400, text="timeout must be an integer")
        # 0 is a probe ("answer now", see DeltaCoordinator.handle_poll) and
        # passes through untouched; anything else is clamped to the long-poll
        # window as before.
        if timeout != 0:
            timeout = max(MIN_TIMEOUT_SECONDS, min(timeout, MAX_TIMEOUT_SECONDS))

        force_delta = payload.get("force_delta", False) is True
        slim = payload.get("slim", False) is True
        compact = payload.get("compact", False) is True
        attribute_diffs = payload.get("attribute_diffs", False) is True
        include_summary = payload.get("include_summary", False) is True
        raw_threshold = payload.get("battery_threshold", 20)
        battery_threshold = max(
            5,
            min(95, int(raw_threshold) if isinstance(raw_threshold, (int, float)) else 20),
        )

        raw_summary_entities = payload.get("summary_entities")
        summary_entities: dict[str, list[str]] | None = None
        if isinstance(raw_summary_entities, dict):
            summary_entities = {}
            for d, ids in raw_summary_entities.items():
                if isinstance(d, str) and isinstance(ids, list):
                    summary_entities[d] = [
                        eid for eid in ids if isinstance(eid, str) and eid
                    ]

        raw_custom = payload.get("custom_entity_ids")
        custom_entity_ids: list[str] | None = None
        if isinstance(raw_custom, list):
            custom_entity_ids = [
                eid for eid in raw_custom if isinstance(eid, str) and eid
            ]

        raw_templates = payload.get("templates")
        templates: dict[str, str] | None = None
        if isinstance(raw_templates, dict):
            templates = {
                k: v
                for k, v in raw_templates.items()
                if isinstance(k, str) and isinstance(v, str) and k and v
            }

        # The template tiles' and designer tiles' texts the device holds, by
        # key, each as its hash (`tile_text_hash`), read only beside a
        # template list. Junk entries are dropped.
        raw_have = payload.get("template_have")
        template_have: dict[str, str] | None = None
        if templates is not None and isinstance(raw_have, dict):
            template_have = {
                k: v
                for k, v in raw_have.items()
                if isinstance(k, str) and isinstance(v, str) and k and 0 < len(v) <= 16
            }

        # The custom-complication store token the watch last applied. Its
        # ack for the panel's "Send to watch", and what the coordinator
        # compares against to hand out the current token. Absent from apps
        # that predate it; junk reads as absent.
        raw_complications_token = payload.get("complications_token")
        complications_token: int | None = None
        if (
            isinstance(raw_complications_token, int)
            and not isinstance(raw_complications_token, bool)
            and raw_complications_token >= 0
        ):
            complications_token = raw_complications_token

        # The watch's hash of its installed speech voices, sent by a watch
        # that sees the watch_voices capability. A reply with a body then says
        # whether the list stored here is stale (`voices_wanted`). Absent from
        # older watches; anything but 64 lowercase hex digits reads as absent.
        raw_voices_hash = payload.get("voices_hash")
        voices_hash: str | None = None
        if isinstance(raw_voices_hash, str) and VOICES_HASH_RE.fullmatch(raw_voices_hash):
            voices_hash = raw_voices_hash

        # The config numbers the device holds, under the keys a reply carries
        # them: `watch_config` ({kind: revision}), `http_actions`,
        # `client_certificate`, `addresses` and `who` (hashes). The coordinator
        # compares them with the current ones so a hint whose reply was lost
        # still reaches the device (see HeldConfig). Absent from older apps;
        # junk reads as absent, and a junk kind is left out.
        held = HeldConfig(
            watch_config=_held_revisions(payload.get("watch_config")),
            http_actions=_held_revision(payload.get("http_actions")),
            client_certificate=_held_revision(payload.get("client_certificate")),
            addresses=_held_hash(payload.get("addresses")),
            who=_held_hash(payload.get("who")) or ("" if "who" in payload else None),
        )
        # Its app hides the pages of a Kids or Guest device (who.py).
        who = getattr(domain_data, "who", None)
        if who is not None and held.who is not None:
            await who.async_note_knows(watch_id)

        # A watch that sees `delta_lean` sends `lean: true`, with the hash of
        # the capability list it holds and the epoch its cursor came from, and
        # gets replies that leave out what it already holds (see
        # DeltaCoordinator._lean_reply). Older apps send none of it.
        lean, caps_hash, epoch = _lean_request(payload)
        # The device emptied its attribute cache since its last poll, so the
        # session's diff baselines must go too (DeltaCoordinator).
        attrs_reset = payload.get("attrs_reset", False) is True

        # An iPhone polls for its own pages (phone_pages), signed as itself.
        # Four fields of the poll are the watch's, never the phone's: a
        # `device_token` would be filed as a watchOS token under the phone's
        # id, and a `delivery_mode` under it would mean nothing. A
        # `complications_token` is never the phone's ack: only its
        # complication sync acks (`applied_token`). An iPhone that sees
        # `phone_complications_wake` sends the store token it holds there,
        # and it reaches the coordinator as `complications_seen`: what the
        # poll compares with to answer at once with a newer token, once per
        # change, as a watch is told, so the phone pulls only then. A
        # `voices_hash` would ask the phone to send a voice list under its id.
        # The other three are ignored for a phone, not refused, so the poll
        # still answers.
        signer_is_iphone = is_iphone_entry(secret_entry)
        complications_seen: int | None = None
        if signer_is_iphone:
            complications_seen = complications_token
            complications_token = None
            voices_hash = None

        # Push notification token registration piggybacks on long-poll.
        device_token = payload.get("device_token")
        notification_store = domain_data.notification_store
        if (
            notification_store is not None
            and not signer_is_iphone
            and isinstance(device_token, str)
            and device_token
        ):
            apns_env = payload.get("apns_environment", "production")
            if apns_env not in ("development", "production"):
                apns_env = "production"
            # A watch's own token, filed under its platform: watchOS for an
            # Apple Watch (every watch that ever sent one here), Wear OS for
            # a Wear watch, whose token the relay then sends through FCM.
            token_platform = (
                "wearos" if getattr(secret_entry, "platform", None) == "wearos" else "watchos"
            )
            token_result = notification_store.register(
                watch_id, device_token, platform=token_platform, environment=apns_env
            )
            if token_result == "new":
                log_push_token_registered(self._hass, watch_id=watch_id, is_new=True)
            elif token_result == "updated":
                log_push_token_registered(self._hass, watch_id=watch_id, is_new=False)
            if token_result in ("new", "updated"):
                _prebind_relay_token(self._hass, domain_data, watch_id, token_platform)

        # The watch reports its per-user notification delivery mode here so
        # send_notification can route mirror (iPhone) vs direct (watch). Stored
        # per watch_id; unknown/absent values leave the default ("mirror").
        if notification_store is not None and not signer_is_iphone:
            delivery_mode = payload.get("delivery_mode")
            if isinstance(delivery_mode, str) and delivery_mode in ("mirror", "direct"):
                notification_store.set_watch_metadata(
                    watch_id, "delivery_mode", delivery_mode
                )

        coordinator = domain_data.coordinator
        status, body_dict = await coordinator.handle_poll(
            watch_id=watch_id,
            since=since,
            config_hash=config_hash,
            entities=normalized_entities,
            timeout=timeout,
            force_delta=force_delta,
            battery_threshold=battery_threshold,
            summary_entities=summary_entities,
            slim=slim,
            compact=compact,
            attribute_diffs=attribute_diffs,
            include_summary=(
                include_summary
                or force_delta
                or summary_entities is not None
                or custom_entity_ids is not None
            ),
            templates=templates,
            template_have=template_have,
            template_caller=caller_for(secret_entry.user_id, validated.watch_id),
            custom_entity_ids=custom_entity_ids,
            complications_token=complications_token,
            complications_seen=complications_seen,
            voices_hash=voices_hash,
            held=held,
            lean=lean,
            caps_hash=caps_hash,
            epoch=epoch,
            attrs_reset=attrs_reset,
            whole_entities=whole_entities,
        )

        if status == 204 or body_dict is None:
            # No body to sign — sign empty bytes so the watch can still verify
            # the timestamp and confirm the response came from the registered host.
            ts = int(time.time())
            sig = sign_response(
                secret_entry.secret_bytes,
                validated.op,
                watch_id,
                ts,
                b"",
                version=validated.version,
                algo=validated.algo,
                nonce=validated.nonce,
            )
            return Response(
                status=status,
                headers={"X-WA-Ts": str(ts), "X-WA-Sig": sig},
            )

        # `OPT_NON_STR_KEYS` covers state attributes whose nested dicts use
        # non-string keys (e.g. a `number` entity's `reserved_values:
        # {0: "..."}`); see `_OpContext.signed_json`.
        json_bytes = orjson.dumps(body_dict, option=orjson.OPT_NON_STR_KEYS)

        # Sign the JSON bytes (pre-gzip). watchOS URLSession transparently
        # decompresses gzip-encoded responses even when the request set
        # `Accept-Encoding: gzip` explicitly, so the watch always sees the
        # JSON bytes — signing the wire (gzipped) bytes would fail to verify.
        ts = int(time.time())
        sig = sign_response(
            secret_entry.secret_bytes,
            validated.op,
            watch_id,
            ts,
            json_bytes,
            version=validated.version,
            algo=validated.algo,
            nonce=validated.nonce,
        )

        # Gzip when the client supports it and the body is large enough to
        # benefit. The wire body is gzip(json_bytes); signing happened above
        # against json_bytes so transport-layer compression is invisible to
        # the verifier.
        accept_encoding = request.headers.get("Accept-Encoding", "")
        if "gzip" in accept_encoding and len(json_bytes) > 256:
            wire_body = gzip.compress(json_bytes, compresslevel=1)
            content_encoding = "gzip"
        else:
            wire_body = json_bytes
            content_encoding = None

        headers = {"X-WA-Ts": str(ts), "X-WA-Sig": sig}
        if content_encoding:
            headers["Content-Encoding"] = content_encoding

        return Response(
            body=wire_body,
            status=status,
            content_type="application/json",
            headers=headers,
        )


# ── op handlers ──────────────────────────────────────────────────────────


# The signed refusal for a service call Home Assistant refused for the bound
# user's rights: an admin-only service (`async_register_admin_service`) or an
# entity a group policy does not let them control. Only this call was
# refused, so it is its own code, not `not_allowed`: a device reads that one
# as the whole user turned off and says so on its connection status.
NOT_PERMITTED_ERROR = "not_permitted"
NOT_PERMITTED_MESSAGE = (
    "Your Home Assistant user may not do this. Ask a Home Assistant admin."
)
# 409, not 403: apps before 3.2 read any 403 on a call as a failed sign-in,
# go offline and retry a queued widget tap for ten minutes. A 409 is a plain
# failed call to them. Current apps read `not_permitted` at any 4xx.
NOT_PERMITTED_STATUS = 409

# How long a service call that answers without its response may run before
# the device is told it was sent. Home Assistant checks the user's rights at
# the very start of the handler, before any device I/O, so a refusal lands
# well inside this; a call still running after it is answered `ok` and runs
# on, as a non-blocking call always has.
SERVICE_REFUSAL_WINDOW_SECONDS = 0.3


def _log_service_failure(domain: str, service: str, err: BaseException) -> None:
    """Log a service call that failed after its device was answered, the way
    Home Assistant logs a failed non-blocking call."""
    if isinstance(err, Unauthorized):
        _LOGGER.warning("Unauthorized service called %s/%s", domain, service)
    else:
        _LOGGER.error(
            "Error executing service %s.%s", domain, service, exc_info=err
        )


def _log_late_service_failure(
    domain: str, service: str, task: asyncio.Task
) -> None:
    """Done callback of a call that outlived the window. Retrieves the
    exception, so asyncio never warns that it was never retrieved."""
    if task.cancelled():
        _LOGGER.debug("Service call %s.%s was cancelled", domain, service)
        return
    err = task.exception()
    if err is not None:
        _log_service_failure(domain, service, err)


async def _async_call_service_briefly(
    hass: HomeAssistant,
    domain: str,
    service: str,
    service_data: dict[str, Any],
    context: Context,
) -> None:
    """A service call that answers without its response, but not blind.

    A non-blocking `async_call` runs the handler in Home Assistant's own
    background task, so a refusal of the user (`Unauthorized`) is only
    logged and the device is told it worked. This runs the blocking call in
    a task and waits for it at most `SERVICE_REFUSAL_WINDOW_SECONDS`. An
    error raised inside the window is raised here for `_op_service` to
    answer. A known device failure must not receive a success reply. A call
    still running is left to run on, kept
    by Home Assistant's task set like its own non-blocking calls, with a
    done callback that logs whatever it ends with.
    """
    task = hass.async_create_task(
        hass.services.async_call(
            domain, service, service_data, blocking=True, context=context
        ),
        name=f"wrist_assistant_service_{domain}.{service}",
    )
    on_done = functools.partial(_log_late_service_failure, domain, service)
    try:
        await asyncio.wait({task}, timeout=SERVICE_REFUSAL_WINDOW_SECONDS)
    except asyncio.CancelledError:
        # The request went away; the call does not.
        task.add_done_callback(on_done)
        raise
    if not task.done():
        task.add_done_callback(on_done)
        return
    if task.cancelled():
        raise HomeAssistantError("Service call was cancelled before acceptance")
    err = task.exception()
    if err is not None:
        raise err


def _not_permitted_response(ctx: _OpContext, domain: str, service: str) -> Response:
    """The signed refusal for a service call refused for the user's rights."""
    _LOGGER.warning(
        "Refused %s.%s for %s: its Home Assistant user may not call it",
        domain,
        service,
        ctx.watch_id,
    )
    return _signed_refusal_response(
        ctx,
        ctx.secret_bytes,
        NOT_PERMITTED_ERROR,
        NOT_PERMITTED_MESSAGE,
        status=NOT_PERMITTED_STATUS,
    )


SLIDE_TO_START_MESSAGE = "Update HouseLit on this device to start the sauna."


def _would_start_by_a_tap(ctx: _OpContext, domain: str, service: str, data: dict[str, Any]) -> bool:
    """Whether this call starts a sauna from an app that is too old for its tile.

    The tile of a sauna starts the heat only with a slide over the whole of it.
    An older app draws it as a plain button, so on a sauna that is a switch one
    tap would do it. Such an app may not start a switch that has that tile on its
    own pages; it still turns it off. Every other call is left alone."""
    if domain not in ("switch", "homeassistant") or service not in ("turn_on", "toggle"):
        return False
    named = data.get("entity_id")
    switches = [
        entity_id for entity_id in (
            [one.strip() for one in named.split(",")] if isinstance(named, str) else named if isinstance(named, list) else ()
        )
        if isinstance(entity_id, str) and entity_id.startswith("switch.")
        and getattr(ctx.hass.states.get(entity_id), "state", None) != "on"
    ]
    if not switches:
        return False
    secrets, config = ctx.domain_data.widget_secret_store, ctx.domain_data.watch_config_store
    entry = secrets.get(ctx.watch_id) if secrets is not None else None
    if config is None or device_draws_subjects(entry, "iphone" if _caller_is_iphone(ctx) else "watch"):
        return False
    try:
        record = config.get(ctx.watch_id, "pages")
    except WatchConfigUnavailableError:
        return False
    return record is not None and any(slides_to_start(record.document, entity_id) for entity_id in switches)


def _starts_with_a_slide(ctx: _OpContext, entity_id: str) -> bool:
    """Whether the device's pages have a tile of this switch that starts it only
    with a slide: Put Back does not start it either."""
    config = getattr(ctx.domain_data, "watch_config_store", None)
    if config is None:
        return False
    try:
        record = config.get(ctx.watch_id, "pages")
    except WatchConfigUnavailableError:
        return False
    return record is not None and slides_to_start(record.document, entity_id)


async def _op_service(ctx: _OpContext) -> Response:
    """Generic service call. Optionally returns the service response.

    Body shape:
        {
          "domain": "<domain>",
          "service": "<service>",
          "entity_id": "<entity_id>"?,
          "service_data": {...}?,
          "return_response": <bool>?,    # opt-in for return_response services
        }

    All non-direct-state ops route through this — todo/calendar/weather/
    notify/tts/conversation/assist_satellite/mass_search/etc. The watch sends
    the same shape it would have sent to /api/services/<domain>/<service>.

    Reply: {"ok": true, "response"?: ...}. A call the bound user may not make
    is a signed 409 {"ok": false, "error": "not_permitted", "message"}; the
    other failures are a signed 404 (no such service), 400 (data the schema
    rejects) or 502 {"ok": false, "error": <message>}.
    """
    domain = ctx.payload.get("domain")
    service = ctx.payload.get("service")
    if not isinstance(domain, str) or not domain:
        return Response(status=400, text="domain required")
    if not isinstance(service, str) or not service:
        return Response(status=400, text="service required")

    service_data: dict[str, Any] = {}
    entity_id = ctx.payload.get("entity_id")
    if isinstance(entity_id, str) and entity_id:
        service_data["entity_id"] = entity_id
    extra = ctx.payload.get("service_data")
    if isinstance(extra, dict):
        # Body-level entity_id wins if both are set.
        for key, value in extra.items():
            if isinstance(key, str) and key not in service_data:
                service_data[key] = value

    if _would_start_by_a_tap(ctx, domain, service, service_data):
        return ctx.signed_json({"ok": False, "error": SLIDE_TO_START_MESSAGE}, status=400)

    return_response = ctx.payload.get("return_response") is True

    # The call runs as the user who paired the device. That is what makes
    # Home Assistant apply its admin-only check (`async_register_admin_service`
    # only checks when the context names a user) and what puts the person's
    # name in the logbook. No allow-list here: Home Assistant's own rules for
    # that user are the rules, and a refusal under them is answered as one
    # (`not_permitted`), not as a call that worked or a failed one.
    context = ctx.new_context()
    try:
        if return_response:
            response_data: ServiceResponse = await ctx.hass.services.async_call(
                domain,
                service,
                service_data,
                blocking=True,
                return_response=True,
                context=context,
            )
            return ctx.signed_json({"ok": True, "response": response_data})
        else:
            await _async_call_service_briefly(
                ctx.hass, domain, service, service_data, context
            )
            return ctx.signed_json({"ok": True})
    except Unauthorized:
        # Before `HomeAssistantError`, which it is.
        return _not_permitted_response(ctx, domain, service)
    except ServiceNotFound as err:
        return ctx.signed_json(
            {"ok": False, "error": f"Service not found: {err}"}, status=404
        )
    except vol.Invalid as err:
        # Bad service_data (e.g. an unexpected key from an older watch app
        # version). Voluptuous validation errors aren't HomeAssistantError, so
        # without this they bubble up as an unhandled 500. Return a clean 400.
        _LOGGER.warning(
            "Invalid data for service %s.%s: %s", domain, service, err
        )
        return ctx.signed_json(
            {"ok": False, "error": f"Invalid service data: {err}"}, status=400
        )
    except HomeAssistantError as err:
        _LOGGER.warning(
            "Service %s.%s failed: %s", domain, service, err
        )
        return ctx.signed_json({"ok": False, "error": str(err)}, status=502)
    except Exception as err:  # noqa: BLE001 (a device's own exception type)
        # A handler that failed inside the refusal window with an error of its
        # own type (a library's timeout, a ValueError). The device is told it
        # failed, signed and with the message, rather than an unsigned 500.
        _log_service_failure(domain, service, err)
        return ctx.signed_json(
            {"ok": False, "error": str(err) or type(err).__name__}, status=502
        )


# Timers (timed_actions.py). Each refusal is signed
# {"ok": false, "error", "message"}, so the app branches on ``error``.
_TIMED_ACTION_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "no_timer": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
    "failed": 502,
    "unavailable": 503,
}


def _timed_action_refusal(ctx: _OpContext, code: str, message: str) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": code, "message": message},
        status=_TIMED_ACTION_STATUS.get(code, 400),
    )


# Favorites (light_favorites.py). Each refusal is signed
# {"ok": false, "error", "message"}, as the timers' are.
_LIGHT_FAVORITE_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "full": 409,
    "nothing_started": 409,
    "nothing_playing": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
    "failed": 502,
    "unavailable": 503,
}


async def _light_favorite_op(ctx: _OpContext, run: Any, reply: Any = None) -> Response:
    from .light_favorites import LightFavoriteError

    favorites = getattr(ctx.domain_data, "light_favorites", None)
    if favorites is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "favorites are not ready"}, status=503
        )
    try:
        looks = await run(favorites)
    except LightFavoriteError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_LIGHT_FAVORITE_STATUS.get(err.code, 400),
        )
    if reply is not None:
        return ctx.signed_json({"ok": True, **reply(looks)})
    return ctx.signed_json({"ok": True, "favorites": looks})


async def _op_light_favorite_save(ctx: _OpContext) -> Response:
    """Save the light's look now: ``{entity_id, name, id?}``. With ``id`` the
    look goes into that favorite (``name`` optional). A media player's save
    takes ``play`` and needs no ``name``, and every favorites op takes
    ``hub: true`` for the Music Hub's list (light_favorites.py). Reply
    ``{"ok": true, "favorites": [...]}``, the light's list."""
    p = ctx.payload
    return await _light_favorite_op(
        ctx, lambda f: f.async_save(
            p.get("entity_id"), p.get("name"), ctx.user_id, p.get("id"),
            play=p.get("play"), keeps_play="play" not in p, hub=p.get("hub") is True,
            speakers=p.get("speakers"),
        )
    )


async def _op_media_started(ctx: _OpContext) -> Response:
    """A device started something on a media player:
    ``{entity_id, media_id, media_type, name}``. A favorite saved next can
    keep it (light_favorites.py). Reply ``{"ok": true}``."""
    p = ctx.payload
    return await _light_favorite_op(
        ctx,
        lambda f: f.async_note_started(
            p.get("entity_id"), p.get("media_id"), p.get("media_type"), p.get("name"), ctx.user_id
        ),
        reply=lambda _: {},
    )


async def _op_media_favorite_choices(ctx: _OpContext) -> Response:
    """What a new favorite of a media player would keep and could play:
    ``{entity_id}``. Reply ``{"ok": true, "speakers", "source", "sound_mode",
    "plays", "started", "song"}``."""
    p = ctx.payload
    return await _light_favorite_op(
        ctx, lambda f: f.async_choices(p.get("entity_id"), ctx.user_id, p.get("speakers")),
        reply=lambda choices: choices,
    )


# What a player can start (media_picks.py) and what a script asks for
# (script_fields.py). Each refusal is signed {"ok": false, "error",
# "message"}, never a 404.
_MEDIA_PICK_STATUS = {
    "invalid": 400,
    "not_found": 409,
    "no_picture": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
    "failed": 502,
    "unavailable": 503,
}


async def _media_pick_op(ctx: _OpContext, run: Any) -> Response:
    from .media_picks import MediaPickError, media_picks

    try:
        reply = await run(media_picks(ctx.hass, ctx.domain_data))
    except MediaPickError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_MEDIA_PICK_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_media_picks(ctx: _OpContext) -> Response:
    """What a player can start: ``{entity_id}``. Reply ``{"ok": true,
    "picks": [{"id", "name", "kind", "picture", "list"?}], "now", "started"}``,
    the last two what HouseLit started last there and when."""
    return await _media_pick_op(ctx, lambda picks: picks.async_picks(ctx.payload.get("entity_id"), ctx.user_id))


async def _op_media_pick_start(ctx: _OpContext) -> Response:
    """Start one: ``{entity_id, id, minutes?, action?, softer?}``. With
    ``minutes`` the timer that stops it is set too, or nothing plays. Reply
    ``{"ok": true, "now", "started", "ends_at"?}``."""
    p = ctx.payload
    return await _media_pick_op(
        ctx, lambda picks: picks.async_start(
            p.get("entity_id"), p.get("id"), ctx.user_id, minutes=p.get("minutes"),
            action=p.get("action"), softer=p.get("softer") is True, context=ctx.new_context(),
        )
    )


async def _op_media_pick_picture(ctx: _OpContext) -> Response:
    """Its picture: ``{entity_id, id}``. Reply ``{"ok": true, "jpeg":
    base64}``, at most 300 pixels."""
    p = ctx.payload
    return await _media_pick_op(ctx, lambda picks: picks.async_picture(p.get("entity_id"), p.get("id"), ctx.user_id))


async def _op_script_fields_get(ctx: _OpContext) -> Response:
    """What a script asks for: ``{entity_id}``. Reply ``{"ok": true,
    "fields": [{"key", "name", "required", "default", "choices"?}]}``."""
    from .script_fields import ScriptFieldsError, async_script_fields

    try:
        reply = await async_script_fields(ctx.hass, ctx.payload.get("entity_id"), ctx.user_id)
    except ScriptFieldsError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_MEDIA_PICK_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_light_favorite_rename(ctx: _OpContext) -> Response:
    """Rename a favorite: ``{entity_id, id, name}``."""
    p = ctx.payload
    return await _light_favorite_op(
        ctx, lambda f: f.async_rename(
            p.get("entity_id"), p.get("id"), p.get("name"), ctx.user_id, hub=p.get("hub") is True
        )
    )


async def _op_light_favorite_delete(ctx: _OpContext) -> Response:
    """Delete a favorite: ``{entity_id, id}``."""
    p = ctx.payload
    return await _light_favorite_op(
        ctx, lambda f: f.async_delete(p.get("entity_id"), p.get("id"), ctx.user_id, hub=p.get("hub") is True)
    )


async def _op_light_favorite_apply(ctx: _OpContext) -> Response:
    """Bring a favorite back: ``{entity_id, id}``, as the bound user."""
    from .put_back import device_op

    p = ctx.payload
    with device_op(ctx.user_id, ctx.watch_id):
        return await _light_favorite_op(
            ctx, lambda f: f.async_apply(
                p.get("entity_id"), p.get("id"), ctx.user_id, hub=p.get("hub") is True, speakers=p.get("speakers")
            )
        )


async def _op_timed_action_start(ctx: _OpContext) -> Response:
    """Start a timer: ``{entity_id, minutes, end}``, ``end`` ``off`` or ``on``.
    With the capability ``timed_actions_kinds`` it may run on a lock, cover,
    valve or vacuum, with that domain's ends (``END_TABLE``), and ``until``
    may stand for ``minutes`` on any of them.
    With the capability ``activity`` an automation may be paused (``end``
    ``on``), and ``until`` (``"morning"`` or an epoch time) may stand for
    ``minutes``.
    With the capability ``boosts`` a climate, water heater, humidifier or fan
    takes ``end`` ``restore`` and ``set``, the change to make now; Home
    Assistant puts the values from before back when the time is up.
    A siren and a media player take ``off``, a button ``press`` and a script
    ``run``, those two only with ``until`` and never for a thing that opens or
    unlocks. ``softer`` turns a player down over its last two minutes.
    With the capability ``light_fade`` a light that dims takes ``fade``, how many
    minutes it takes to come up; with ``end`` ``off`` it goes out over the whole
    time, whatever the number.

    The entity is set to the other state now if it is not there yet, as the
    bound user, and to ``end`` when the time is up. Reply
    ``{"ok": true, "ends_at": epoch seconds}``.
    """
    from .put_back import device_op
    from .timed_actions import TimedActionError

    timers = getattr(ctx.domain_data, "timed_actions", None)
    if timers is None:
        return _timed_action_refusal(ctx, "unavailable", "timers are not ready")
    try:
        with device_op(ctx.user_id, ctx.watch_id):
            ends_at = await timers.async_start(
                ctx.payload.get("entity_id"),
                ctx.payload.get("minutes"),
                ctx.payload.get("end"),
                ctx.user_id,
                until=ctx.payload.get("until"),
                values=ctx.payload.get("set"),
                softer=ctx.payload.get("softer") is True,
                fade=ctx.payload.get("fade"),
            )
    except TimedActionError as err:
        return _timed_action_refusal(ctx, err.code, err.message)
    return ctx.signed_json({"ok": True, "ends_at": ends_at})


async def _op_timed_action_change(ctx: _OpContext) -> Response:
    """Change a running timer: ``{entity_id, minutes}`` (the new time left),
    ``{entity_id, end: "now"}`` (the end action now) or
    ``{entity_id, end: "cancel"}`` (drop it). With ``timed_actions_kinds``,
    ``{entity_id, until}`` sets a new end time. Reply
    ``{"ok": true, "ends_at"}`` or ``{"ok": true, "ended": true}``.
    """
    from .put_back import device_op
    from .timed_actions import TimedActionError

    timers = getattr(ctx.domain_data, "timed_actions", None)
    if timers is None:
        return _timed_action_refusal(ctx, "unavailable", "timers are not ready")
    try:
        with device_op(ctx.user_id, ctx.watch_id):
            ends_at = await timers.async_change(
                ctx.payload.get("entity_id"),
                ctx.user_id,
                minutes=ctx.payload.get("minutes"),
                end=ctx.payload.get("end"),
                until=ctx.payload.get("until"),
            )
    except TimedActionError as err:
        return _timed_action_refusal(ctx, err.code, err.message)
    if ends_at is None:
        return ctx.signed_json({"ok": True, "ended": True})
    return ctx.signed_json({"ok": True, "ends_at": ends_at})


# Tell me when (tell_me_when.py). Each refusal is signed
# {"ok": false, "error", "message"}, as the timers' are.
_TELL_ME_STATUS = {
    "invalid": 400,
    "no_choice": 400,
    "not_found": 404,
    "no_alert": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
    "too_many": 409,
    "unavailable": 503,
}


async def _tell_me_op(ctx: _OpContext, run: Any) -> Response:
    """Run one Tell me when op: ``run(engine)`` gives the reply's fields
    beside ``ok``, or raises ``TellMeError``."""
    from .tell_me_when import TellMeError

    engine = getattr(ctx.domain_data, "tell_me_when", None)
    if engine is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "Alerts are not ready."}, status=503
        )
    try:
        reply = await run(engine)
    except TellMeError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_TELL_ME_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_alert_choices(ctx: _OpContext) -> Response:
    """The alerts that fit an entity: ``{entity_id}``. Reply ``{"ok": true,
    "entity_id", "name", "choices": [...], "alerts": [rule views of this
    person on that tile]}``."""
    return await _tell_me_op(
        ctx, lambda engine: engine.async_choices(ctx.payload.get("entity_id"), ctx.user_id, ctx.watch_id)
    )


async def _op_alert_subscribe(ctx: _OpContext) -> Response:
    """Make an alert, or update the same one: ``{entity_id, choice, repeat,
    value?}``. Reply ``{"ok": true, "alert": rule view, "updated": bool}``.
    The rule is on disk before the reply."""
    return await _tell_me_op(
        ctx, lambda engine: engine.async_subscribe(ctx.watch_id, ctx.user_id, ctx.payload)
    )


async def _op_alert_list(ctx: _OpContext) -> Response:
    """Every alert of this person: ``{}``. Reply ``{"ok": true, "rev",
    "alerts": [rule views]}``, every time first, then once, then broken."""
    from .tell_me_when import user_key

    async def run(engine: Any) -> dict[str, Any]:
        return {
            "rev": engine.rev(user_key(ctx.watch_id, ctx.user_id)),
            "alerts": engine.list_for(ctx.watch_id, ctx.user_id),
        }

    return await _tell_me_op(ctx, run)


async def _op_alert_cancel(ctx: _OpContext) -> Response:
    """Stop alerts of this person: ``{id}``, ``{tile, choice}`` or ``{tile}``.
    Reply ``{"ok": true, "removed": n}``; none is ``no_alert``."""

    async def run(engine: Any) -> dict[str, Any]:
        return {"removed": await engine.async_cancel(ctx.watch_id, ctx.user_id, ctx.payload)}

    return await _tell_me_op(ctx, run)


# Activity (activity.py). Each refusal is signed
# {"ok": false, "error", "message"}, as the timers' are.
_ACTIVITY_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
    "no_logbook": 409,
    "failed": 502,
}


async def _op_activity_get(ctx: _OpContext) -> Response:
    """An entity's changes of the last day, each with its cause:
    ``{entity_id}``. Reply ``{"ok": true, "entity_id", "rows": [{"t",
    "state" | "message", "by": {"kind", "name"?, "entity_id"?, "via"?}}],
    "automations": {id: {"name"?, "on", "paused_until"?}}}``, newest first.
    """
    from .activity import ActivityError, async_activity

    try:
        reply = await async_activity(ctx.hass, ctx.domain_data, ctx.payload.get("entity_id"), ctx.user_id)
    except ActivityError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_ACTIVITY_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


# Device (device_parts.py). Each refusal is signed
# {"ok": false, "error", "message"}, as the activity's are.
_DEVICE_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
}


async def _op_device_get(ctx: _OpContext) -> Response:
    """The rest of an entity's device: ``{entity_id}``. Reply ``{"ok": true,
    "entity_id", "device": {"name", "manufacturer"?, "model"?, "model_id"?,
    "sw_version"?, "hw_version"?, "area"?} | null, "parts": [{"entity_id",
    "name", "state", "category"?, ...}], "more"?, "automations":
    [{"entity_id", "name", "on", "last_triggered"?}]}``.
    """
    from .device_parts import DeviceError, async_device

    try:
        reply = await async_device(ctx.hass, ctx.payload.get("entity_id"), ctx.user_id)
    except DeviceError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_DEVICE_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


_ROOM_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
}


async def _op_room_get(ctx: _OpContext) -> Response:
    """Everything in the room of an entity: ``{entity_id}``. Reply ``{"ok":
    true, "entity_id", "area": {"id", "name"} | null, "things": [{"entity_id",
    "name", "domain", "state", "on", "brightness"?}], "more"?}``."""
    from .room import RoomError, async_room

    try:
        reply = await async_room(ctx.hass, ctx.payload.get("entity_id"), ctx.user_id)
    except RoomError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_ROOM_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_room_set(ctx: _OpContext) -> Response:
    """Turns things of an entity's room off or on: ``{entity_id, to: "off" |
    "on", target?}``. Reply ``{"ok": true, "changed", ...room_get}``."""
    from .room import RoomError, async_room_set

    try:
        reply = await async_room_set(
            ctx.hass,
            ctx.payload.get("entity_id"),
            ctx.payload.get("to"),
            ctx.payload.get("target"),
            ctx.user_id,
            ctx.new_context(),
        )
    except RoomError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_ROOM_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})

# Vacuum view (vacuum_view.py): a robot's rooms by area, its map picture and
# its parts. Each refusal is signed {"ok": false, "error", "message"}.
_VACUUM_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
    "no_rooms": 409,
    "no_reset": 409,
    "no_map": 409,
    "failed": 502,
    "unavailable": 503,
}


async def _vacuum_op(ctx: _OpContext, run: Any) -> Any:
    """Runs ``run`` on the vacuum view; a refusal is the signed reply."""
    from .vacuum_view import VacuumError

    view = getattr(ctx.domain_data, "vacuum_view", None)
    if view is None:
        raise VacuumError("unavailable", "the vacuum view is not ready")
    return await run(view)


def _vacuum_refusal(ctx: _OpContext, err: Any) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": err.code, "message": err.message},
        status=_VACUUM_STATUS.get(err.code, 400),
    )


async def _op_vacuum_get(ctx: _OpContext) -> Response:
    """A robot's view: ``{entity_id}``. Reply ``{"ok": true, "entity_id",
    "rooms"?: [{"id", "name"}], "needs_match"?, "at"?, "at_name"?, "run"?:
    {"areas", "done"}, "map"?, "parts"?: [{"id", "name", "hours"?,
    "percent"?, "low", "reset"}], "total"?: {"hours"?, "cleans"?}}``."""
    from .vacuum_view import VacuumError

    p = ctx.payload
    try:
        reply = await _vacuum_op(ctx, lambda v: v.async_get(p.get("entity_id"), ctx.user_id))
    except VacuumError as err:
        return _vacuum_refusal(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_vacuum_clean(ctx: _OpContext) -> Response:
    """Cleans rooms in order: ``{entity_id, areas: [area id]}``. Reply as
    ``vacuum_get``."""
    from .vacuum_view import VacuumError

    p = ctx.payload
    try:
        reply = await _vacuum_op(
            ctx, lambda v: v.async_clean(p.get("entity_id"), p.get("areas"), ctx.user_id, ctx.new_context())
        )
    except VacuumError as err:
        return _vacuum_refusal(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_vacuum_part_reset(ctx: _OpContext) -> Response:
    """Says a part is new: ``{entity_id, part}``, ``part`` an id from
    ``vacuum_get``'s ``parts``. Reply as ``vacuum_get``."""
    from .vacuum_view import VacuumError

    p = ctx.payload
    try:
        reply = await _vacuum_op(
            ctx, lambda v: v.async_part_reset(p.get("entity_id"), p.get("part"), ctx.user_id, ctx.new_context())
        )
    except VacuumError as err:
        return _vacuum_refusal(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_vacuum_map(ctx: _OpContext) -> Response:
    """The robot's own map picture: ``{entity_id}``. The body is the
    picture's bytes (PNG or JPEG), signed as the snapshot's are."""
    from .vacuum_view import VacuumError

    p = ctx.payload
    try:
        content, kind = await _vacuum_op(ctx, lambda v: v.async_map(p.get("entity_id"), ctx.user_id))
    except VacuumError as err:
        return _vacuum_refusal(ctx, err)
    return ctx.signed_bytes(
        content,
        content_type=kind,
        extra_headers={"Cache-Control": "no-cache, no-store, must-revalidate"},
    )


# Live watts (live_watts.py). A switch with no power meter is a signed
# no_power, never a 404.
_POWER_STATUS = {
    "invalid": 400,
    "no_power": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
}


async def _op_power_get(ctx: _OpContext) -> Response:
    """What a plug, light or fan draws: ``{entity_id}``. Reply ``{"ok": true,
    "entity_id", "power_entity", "energy_entity" | null, "w" | null,
    "today_kwh" | null, "series": [[epoch_seconds, watts], ...]}``."""
    from .live_watts import PowerError, async_power

    coordinator = getattr(ctx.domain_data, "coordinator", None)
    try:
        reply = await async_power(
            ctx.hass,
            getattr(coordinator, "live_watts", None),
            ctx.payload.get("entity_id"),
            ctx.user_id,
        )
    except PowerError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_POWER_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_energy_get(ctx: _OpContext) -> Response:
    """The person's Energy settings, for the energy tiles: ``{}``. Reply
    ``{"ok": true, "energy": {"energy_sources", "device_consumption", ...} |
    null, "cost_sensors": {"<meter>": "<its cost sensor>"}}``
    (energy_settings.py)."""
    from .energy_settings import async_energy_settings

    return ctx.signed_json({"ok": True, **await async_energy_settings(ctx.hass, ctx.user_id)})


# Prices (prices.py), what is usual (usual.py, usual_day.py) and ringing a phone
# (phone_ring.py). Each refusal is signed {"ok": false,
# "error", "message"}, never a 404.
_ANSWER_STATUS = {
    "invalid": 400,
    "not_found": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
    "no_prices": 409,
    "no_history": 409,
    "no_meter": 409,
    "too_many": 429,
    "failed": 502,
}


async def _answer(ctx: _OpContext, asked: Any, refusal: type[Exception]) -> Response:
    try:
        reply = await asked
    except refusal as err:
        code, message = getattr(err, "code", "failed"), getattr(err, "message", "")
        return ctx.signed_json(
            {"ok": False, "error": code, "message": message}, status=_ANSWER_STATUS.get(code, 400)
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_prices_get(ctx: _OpContext) -> Response:
    """What power costs today and as far ahead as is known: ``{entity_id}``,
    a price sensor. Reply ``{"ok": true, "unit": "EUR/kWh", "prices":
    [[start, price], ...]}``, each stretch once."""
    from .prices import PricesError, async_prices

    return await _answer(ctx, async_prices(ctx.hass, ctx.payload.get("entity_id"), ctx.user_id), PricesError)


async def _op_usual_get(ctx: _OpContext) -> Response:
    """Today beside a usual day: ``{entity_id}``, a meter. Reply ``{"ok":
    true, "today", "by_now", "day", "days"}`` in the sensor's own unit, the
    mean of the last 30 days up to this hour and for a whole day."""
    from .usual import UsualError, async_usual

    return await _answer(ctx, async_usual(ctx.hass, ctx.payload.get("entity_id"), ctx.user_id), UsualError)


async def _op_usual_day_get(ctx: _OpContext) -> Response:
    """How a sensor goes on a usual day: ``{entity_id}``. Reply ``{"ok": true,
    "days", "slots"}``, 48 half hours from midnight by the home's clock, each
    ``[low, middle, high]`` of the last 7 days or null."""
    from .usual import UsualError
    from .usual_day import async_usual_day

    return await _answer(ctx, async_usual_day(ctx.hass, ctx.payload.get("entity_id"), ctx.user_id), UsualError)


async def _op_reported_get(ctx: _OpContext) -> Response:
    """When sensors last said anything, also the same again: ``{entity_ids}``,
    at most 20. Reply ``{"ok": true, "reported": {entity_id: {"at": t,
    "changed": t}}}``, without those that are not there or that this user may
    not read."""
    from .reported import ReportedError, async_reported

    return await _answer(ctx, async_reported(ctx.hass, ctx.payload.get("entity_ids"), ctx.user_id), ReportedError)


async def _op_phone_ring(ctx: _OpContext) -> Response:
    """Make a phone ring loud: ``{entity_id}``, a person, a tracker or a
    battery sensor. Reply ``{"ok": true, "sent": bool}``, false when no phone
    with the Home Assistant app is behind it."""
    from .phone_ring import RingError, phone_ring

    return await _answer(
        ctx,
        phone_ring(ctx.hass).async_ring(ctx.payload.get("entity_id"), ctx.user_id, ctx.new_context()),
        RingError,
    )


# The family book (family_book.py) and saying words in rooms (announce.py). Their refusals are signed as those above.
_ANSWER_STATUS |= {"full": 409, "no_voice": 409, "unavailable": 503}


def _family_op(op: str) -> Callable[[_OpContext], Awaitable[Response]]:
    """An op of the family book, one of ``family_book.OPS``. What each takes and
    answers is in the plan (app repo docs/new_subjects_plan_2026-12.md) and in
    the method of its name."""

    async def run(ctx: _OpContext) -> Response:
        from .family_book import BookError, async_run

        book = getattr(ctx.domain_data, "family_book", None)
        return await _answer(ctx, async_run(ctx.hass, book, op, ctx.payload, ctx.user_id), BookError)

    return run


async def _op_announce(ctx: _OpContext) -> Response:
    """Say words in rooms: ``{rooms, text, volume?, voice?}``. Reply ``{"ok":
    true, "said": [room], "failed": [room]}``."""
    from .announce import AnnounceError, announcer

    p = ctx.payload
    return await _answer(
        ctx,
        announcer(ctx.hass).async_announce(
            p.get("rooms"), p.get("text"), ctx.user_id, ctx.new_context(), volume=p.get("volume"), voice=p.get("voice")
        ),
        AnnounceError,
    )


def _tile_marks(ctx: _OpContext, act: Callable[[Any], Any], key: str = "mark") -> Response:
    """The signed reply of a tile mark op, or its refusal: ``invalid`` 400,
    ``unavailable`` 503 while the integration is not ready."""
    from .tile_marks import TileMarkError

    marks = getattr(ctx.domain_data, "tile_marks", None)
    if marks is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "integration not ready"},
            status=503,
        )
    try:
        answer = act(marks)
    except TileMarkError as err:
        return ctx.signed_json({"ok": False, "error": err.code, "message": err.message}, status=400)
    return ctx.signed_json({"ok": True, key: answer})


async def _op_tile_mark_get(ctx: _OpContext) -> Response:
    """A count or a "done" that no entity holds: ``{entity_id}``, its key
    (tile_marks.py). Reply ``{"ok": true, "mark": {"n", "on", "at" | null,
    "times"}}``, ``times`` the last ten steps up of a count, newest first."""
    return _tile_marks(ctx, lambda marks: marks.get(ctx.payload.get("entity_id")))


async def _op_tile_marks_get(ctx: _OpContext) -> Response:
    """Many at once: ``{entity_ids}``, their keys, at most 100. Reply
    ``{"ok": true, "marks": {key: mark}}``."""
    return _tile_marks(ctx, lambda marks: marks.get_many(ctx.payload.get("entity_ids")), "marks")


async def _op_tile_mark_set(ctx: _OpContext) -> Response:
    """Change one: ``{entity_id}`` and one of ``by``, ``n`` (a count),
    ``back`` (true takes the last step of a count back) and ``on`` (done). Reply as for ``tile_mark_get``, what it is now."""
    return _tile_marks(ctx, lambda marks: marks.set(ctx.payload))


# Comfort (comfort.py): a thermostat's chart, its short answer for now and
# the open door. Every refusal is signed, never a 404.
_COMFORT_STATUS = {
    "invalid": 400,
    "not_found": 409,
    "cannot_pause": 409,
    "paused": 409,
    "not_paused": 409,
    "no_door": 409,
    "failed": 502,
    "unavailable": 503,
    "not_permitted": NOT_PERMITTED_STATUS,
}


async def _comfort_op(ctx: _OpContext, run: Any) -> Response:
    from .comfort import ComfortError

    comfort = getattr(ctx.domain_data, "comfort", None)
    if comfort is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "comfort is not ready"}, status=503
        )
    try:
        reply = await run(comfort)
    except ComfortError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_COMFORT_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_comfort_get(ctx: _OpContext) -> Response:
    """A thermostat now, and its chart with ``range``: ``{entity_id, range?:
    "h6" | "h24" | "d7"}``. Reply ``{"ok": true, "entity_id", "unit", "now",
    "door", "paused", "doors"}`` and the chart's keys (comfort.py)."""
    p = ctx.payload
    return await _comfort_op(ctx, lambda c: c.async_get(p.get("entity_id"), p.get("range"), ctx.user_id))


async def _op_comfort_pause(ctx: _OpContext) -> Response:
    """Turns a thermostat off while a watched door is open: ``{entity_id}``.
    Reply as ``comfort_get`` without a range."""
    p = ctx.payload
    return await _comfort_op(ctx, lambda c: c.async_pause(p.get("entity_id"), ctx.user_id, ctx.new_context()))


async def _op_comfort_resume(ctx: _OpContext) -> Response:
    """Puts a paused thermostat's mode back: ``{entity_id}``. Reply as
    ``comfort_get`` without a range."""
    p = ctx.payload
    return await _comfort_op(ctx, lambda c: c.async_resume(p.get("entity_id"), ctx.user_id, ctx.new_context()))


async def _op_comfort_doors_get(ctx: _OpContext) -> Response:
    """Every door and window, with whether the thermostat watches it:
    ``{entity_id}``. Reply ``{"ok": true, "entity_id", "doors": [{"entity_id",
    "name", "on", "open"}]}``."""
    p = ctx.payload
    return await _comfort_op(ctx, lambda c: c.async_doors(p.get("entity_id"), ctx.user_id))


async def _op_comfort_doors_set(ctx: _OpContext) -> Response:
    """Watches a door or stops: ``{entity_id, door, on}``. Reply as
    ``comfort_doors_get``."""
    p = ctx.payload
    return await _comfort_op(
        ctx, lambda c: c.async_set_door(p.get("entity_id"), p.get("door"), p.get("on"), ctx.user_id)
    )


_HOUSE_STATUS = {
    "invalid": 400,
    "not_found": 409,
    "no_undo": 409,
    "busy": 409,
    "failed": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
}


def _house_refused(ctx: _OpContext, err: Exception) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": err.code, "message": str(err)},  # type: ignore[attr-defined]
        status=_HOUSE_STATUS.get(err.code, 400),  # type: ignore[attr-defined]
    )


async def _put_back_op(ctx: _OpContext, run: Any) -> Response:
    """Runs one op of put_back.py: ``run(put_back)`` gives the reply's fields
    beside ``ok``, or raises ``HouseError``."""
    from .house import HouseError

    put_back = getattr(ctx.domain_data, "put_back", None)
    if put_back is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "Put Back is not ready."}, status=503
        )
    try:
        reply = await run(put_back)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_put_back_get(ctx: _OpContext) -> Response:
    """This person's last change that can be put back: ``{}``. Reply ``{"ok":
    true, "last": {"id", "at", "things": [{"entity_id", "name", "domain",
    "from", "to"}]} | null}`` (put_back.py)."""
    return await _put_back_op(ctx, lambda p: p.async_get(ctx.user_id, ctx.watch_id))


async def _op_put_back_do(ctx: _OpContext) -> Response:
    """Puts it back: ``{id, confirmed?}``. Reply ``{"ok": true, "changed",
    "ask": [{"entity_id", "name", "kind"}], "skipped", "code", "failed"}``.
    Nothing unlocks or opens that is not in ``confirmed``, nor does a Kids or
    Guest device move what its own tiles ask about."""
    who = getattr(ctx.hass.data[DOMAIN], "who", None)
    asks = who.asks_first(ctx.watch_id) if who is not None else lambda _: False
    return await _put_back_op(
        ctx, lambda p: p.async_do(
            ctx.payload.get("id"), ctx.payload.get("confirmed"), ctx.user_id, ctx.watch_id, ctx.undo_context(),
            may_start=lambda one: not _starts_with_a_slide(ctx, one), asks=asks,
        )
    )


async def _op_room_remember(ctx: _OpContext) -> Response:
    """Keeps a room as it is now: ``{area_id}``. Reply as
    ``room_remembered``."""
    return await _put_back_op(
        ctx, lambda p: p.async_remember(ctx.payload.get("area_id"), ctx.user_id, ctx.watch_id)
    )


async def _op_room_remembered(ctx: _OpContext) -> Response:
    """The remembered rooms: ``{area_id?}``. Reply ``{"ok": true, "rooms":
    [{"area_id", "name", "at", "count", "things"?}]}``, ``things`` what
    differs now, with ``area_id``."""
    return await _put_back_op(
        ctx, lambda p: p.async_remembered(ctx.payload.get("area_id"), ctx.user_id, ctx.watch_id)
    )


async def _op_room_put_back(ctx: _OpContext) -> Response:
    """Puts a remembered room back: ``{area_id, confirmed?}``. Reply as
    ``put_back_do``."""
    return await _put_back_op(
        ctx, lambda p: p.async_room_put_back(
            ctx.payload.get("area_id"), ctx.payload.get("confirmed"), ctx.user_id, ctx.watch_id, ctx.new_context(),
            may_start=lambda one: not _starts_with_a_slide(ctx, one),
        )
    )


async def _op_room_forget(ctx: _OpContext) -> Response:
    """Forgets a remembered room: ``{area_id}``. Reply ``{"ok": true,
    "rooms"}``, the ones left."""
    return await _put_back_op(
        ctx, lambda p: p.async_forget(ctx.payload.get("area_id"), ctx.user_id, ctx.watch_id)
    )


async def _op_house_get(ctx: _OpContext) -> Response:
    """Leaving and Hush as the house is now: ``{full?}``. Reply ``{"ok": true,
    "leave", "kept", "playing", "hushed", "undo", "all"?, "lockup"}``
    (house.py)."""
    from .house import HouseError, async_house

    try:
        reply = await async_house(ctx.hass, ctx.payload.get("full"), ctx.user_id)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_house_leave(ctx: _OpContext) -> Response:
    """Leaving: turns off the house but what is kept, ``{skip?}``. Reply
    ``{"ok": true, "changed", ...house_get}``."""
    from .house import HouseError, async_house_leave

    try:
        reply = await async_house_leave(ctx.hass, ctx.payload.get("skip"), ctx.user_id, ctx.new_context())
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_house_undo(ctx: _OpContext) -> Response:
    """Puts back this user's last Leaving. Reply ``{"ok": true, "changed",
    ...house_get}``, or ``no_undo``."""
    from .house import HouseError, async_house_undo

    try:
        reply = await async_house_undo(ctx.hass, ctx.user_id, ctx.undo_context())
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_house_hush(ctx: _OpContext) -> Response:
    """Hush: ``{to: "hush" | "play"}``. Reply ``{"ok": true, "changed",
    ...house_get}``."""
    from .house import HouseError, async_house_hush

    try:
        reply = await async_house_hush(ctx.hass, ctx.payload.get("to"), ctx.user_id, ctx.new_context())
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_house_rules_set(ctx: _OpContext) -> Response:
    """Saves what Leaving keeps on and the switches it turns off too, and
    what Lock Up never checks or checks too: ``{keep?, add?, lockup_skip?,
    lockup_add?}``, a list left out kept as it is. Reply ``{"ok": true,
    ...house_get with all}``."""
    from .house import HouseError, async_house_rules_set

    try:
        reply = await async_house_rules_set(
            ctx.hass,
            ctx.payload.get("keep"),
            ctx.payload.get("add"),
            ctx.user_id,
            lockup_skip=ctx.payload.get("lockup_skip"),
            lockup_add=ctx.payload.get("lockup_add"),
        )
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_house_lock_up(ctx: _OpContext) -> Response:
    """Lock Up: locks and closes, then arms the alarm away, ``{skip?, arm?,
    bypass?, code?, anyway?}``. Reply ``{"ok": true, "result", "held_for",
    "changed", "failed", "armed", ...house_get}`` (house.py)."""
    from .house import HouseError, async_house_lock_up

    try:
        reply = await async_house_lock_up(ctx.hass, ctx.payload, ctx.user_id, ctx.new_context())
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_room_clues(ctx: _OpContext) -> Response:
    """The areas somebody moved in a moment ago: ``{}``. Reply ``{"ok": true,
    "areas": [{"area_id", "name", "ago"}]}`` (room_clues.py)."""
    from .house import HouseError
    from .room_clues import async_room_clues

    try:
        reply = await async_room_clues(ctx.hass, ctx.user_id)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_entity_index(ctx: _OpContext) -> Response:
    """Every thing of the home for Find: ``{hash?}``. Reply ``{"ok": true, "hash",
    "areas", "entities", "on"}`` or ``{"ok": true, "unchanged": true, "on"}``
    (entity_index.py)."""
    from .entity_index import async_entity_index
    from .house import HouseError

    try:
        reply = await async_entity_index(ctx.hass, ctx.payload.get("hash"), ctx.user_id)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_music_here(ctx: _OpContext) -> Response:
    """What plays elsewhere and could go on in an area: ``{area_id}``. Reply
    ``{"ok": true, "from", "to"}`` (music_bring.py)."""
    from .house import HouseError
    from .music_bring import async_music_here

    try:
        reply = await async_music_here(ctx.hass, ctx.payload.get("area_id"), ctx.user_id)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_music_bring(ctx: _OpContext) -> Response:
    """Bring It Here: ``{from, to}``. Reply ``{"ok": true, "playing"}``."""
    from .house import HouseError
    from .music_bring import async_music_bring

    p = ctx.payload
    try:
        reply = await async_music_bring(ctx.hass, p.get("from"), p.get("to"), ctx.user_id, ctx.new_context())
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


_REWIND_STATUS = {
    "invalid": 400,
    "no_history": 409,
    "failed": 409,
    "replaced": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
}


async def _op_rewind_get(ctx: _OpContext) -> Response:
    """How the things on the map were over one day: ``{entity_ids, day?}`` or
    ``{entity_ids, start, end}``. Reply ``{"ok": true, "day", "time_zone",
    "start", "end", "now", "oldest", "things", "marks", "people", "sun"}``
    (rewind.py)."""
    from .rewind import RewindError, async_rewind

    try:
        reply = await async_rewind(ctx.hass, ctx.payload, ctx.user_id, ctx.watch_id)
    except RewindError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": str(err)},
            status=_REWIND_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_automation_runs(ctx: _OpContext) -> Response:
    """An automation's last runs in plain words: ``{entity_id}``. Reply
    ``{"ok": true, "runs", "last_triggered"?}`` (automation_runs.py)."""
    from .automation_runs import async_automation_runs
    from .house import HouseError

    try:
        reply = await async_automation_runs(ctx.hass, ctx.payload.get("entity_id"), ctx.user_id)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_routine_run(ctx: _OpContext) -> Response:
    """Runs a routine tile's steps here: ``{run, type?, skip?, heat?, with?,
    wait?}``. Reply ``{"ok": true, "run", "type", "rev", "done", "undone",
    "undo", "steps", "open"}`` (routine.py)."""
    from .house import HouseError
    from .routine import async_routine_run

    try:
        reply = await async_routine_run(ctx.hass, ctx.payload, ctx.user_id, ctx.new_context)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_routine_get(ctx: _OpContext) -> Response:
    """How a run is, once it is past ``rev``: ``{run, rev?, wait?}``. Reply as
    ``routine_run``, or ``not_found``."""
    from .house import HouseError
    from .routine import async_routine_get

    try:
        reply = await async_routine_get(ctx.hass, ctx.payload, ctx.user_id)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_routine_undo(ctx: _OpContext) -> Response:
    """Stops a run and puts back what it changed, never a lock or a door:
    ``{run}``. Reply as ``routine_run``, with what did not go back in
    ``not_back``, or ``no_undo``, or ``failed`` when nothing went back."""
    from .house import HouseError
    from .routine import async_routine_undo

    try:
        reply = await async_routine_undo(ctx.hass, ctx.payload, ctx.user_id, ctx.undo_context)
    except HouseError as err:
        return _house_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


_HOME_CHECK_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "busy": 409,
    "no_backup": 409,
    # 409, as not_permitted: apps before 3.2 read a 403 as a failed sign-in.
    "not_admin": NOT_PERMITTED_STATUS,
    "not_permitted": NOT_PERMITTED_STATUS,
}


def _home_check_refused(ctx: _OpContext, err: Exception) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": err.code, "message": str(err)},  # type: ignore[attr-defined]
        status=_HOME_CHECK_STATUS.get(err.code, 400),  # type: ignore[attr-defined]
    )


async def _op_home_check_get(ctx: _OpContext) -> Response:
    """Home Check as the house is now. Reply ``{"ok": true, "count",
    "batteries", "offline", "offline_waiting", "offline_gone", "updates",
    "backup", "hidden", "job", "admin"}`` (home_check.py)."""
    from .home_check import HomeCheckError, async_home_check_get

    try:
        reply = await async_home_check_get(ctx.hass, ctx.user_id)
    except HomeCheckError as err:
        return _home_check_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_home_check_hide(ctx: _OpContext) -> Response:
    """Hides a row for this person: ``{key, how, off?}``, ``how`` one of
    ``week``, ``battery``, ``forever``, ``off`` true undoes. Reply the check."""
    from .home_check import HomeCheckError, async_home_check_hide

    try:
        reply = await async_home_check_hide(ctx.hass, ctx.payload, ctx.user_id)
    except HomeCheckError as err:
        return _home_check_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_home_check_install(ctx: _OpContext) -> Response:
    """Starts installing an update, after a backup when asked: ``{entity_id,
    backup}``. Answers at once with the check and its ``job``."""
    from .home_check import HomeCheckError, async_home_check_install

    try:
        reply = await async_home_check_install(ctx.hass, ctx.payload, ctx.user_id, ctx.new_context())
    except HomeCheckError as err:
        return _home_check_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_home_check_skip(ctx: _OpContext) -> Response:
    """Skips an update's version, or clears the skip: ``{entity_id, off?}``.
    Reply the check."""
    from .home_check import HomeCheckError, async_home_check_skip

    try:
        reply = await async_home_check_skip(ctx.hass, ctx.payload, ctx.user_id, ctx.new_context())
    except HomeCheckError as err:
        return _home_check_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_home_check_backup(ctx: _OpContext) -> Response:
    """Starts a backup with the automatic backup settings. Answers at once
    with the check and its ``job``."""
    from .home_check import HomeCheckError, async_home_check_backup

    try:
        reply = await async_home_check_backup(ctx.hass, ctx.user_id, ctx.new_context())
    except HomeCheckError as err:
        return _home_check_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


async def _op_home_check_restart(ctx: _OpContext) -> Response:
    """Restarts Home Assistant, for an admin only (else ``not_admin``).
    Reply ``{"ok": true}``."""
    from .home_check import HomeCheckError, async_home_check_restart

    try:
        reply = await async_home_check_restart(ctx.hass, ctx.user_id, ctx.new_context())
    except HomeCheckError as err:
        return _home_check_refused(ctx, err)
    return ctx.signed_json({"ok": True, **reply})


_DOORBELL_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
    "not_a_doorbell": 404,
    "too_many": 409,
    "no_talk": 409,
    "failed": 502,
    "unavailable": 503,
}


async def _doorbell_op(ctx: _OpContext, run: Any) -> Response:
    """Run a doorbell op: a refusal is a signed ``{"ok": false, "error",
    "message"}`` whose code the app reads."""
    from .doorbell import DoorbellError

    doorbells = getattr(ctx.domain_data, "doorbells", None)
    if doorbells is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "Doorbells are not ready"}, status=503
        )
    try:
        reply = await run(doorbells)
    except DoorbellError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_DOORBELL_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_doorbell_list(ctx: _OpContext) -> Response:
    """Every doorbell this person may see: ``{}``. Reply ``{"ok": true,
    "doorbells": [view]}``, a view being ``{name, camera, cameras, ring,
    talk, on, lock?, light?, replies?: {entity_id, options}}``."""

    async def run(doorbells: Any) -> dict[str, Any]:
        return {"doorbells": await doorbells.async_list(ctx.watch_id, ctx.user_id)}

    return await _doorbell_op(ctx, run)


async def _op_pad_doors_get(ctx: _OpContext) -> Response:
    """What may open a door, for an iPad that is locked. Reply ``{"ok": true,
    "doors": {entity_id: bool}}`` with every script, scene, button and cover
    this user may read (pad_doors.py)."""
    from homeassistant.auth.permissions.const import POLICY_READ

    from .pad_doors import pad_doors
    from .routine import _allows

    user = await ctx.hass.auth.async_get_user(ctx.user_id) if ctx.user_id is not None else None
    if ctx.user_id is not None and (user is None or not user.is_active):
        return ctx.signed_json(
            {"ok": False, "error": "not_permitted", "message": "This iPad's user may not read the home."},
            status=NOT_PERMITTED_STATUS,
        )
    return ctx.signed_json({"ok": True, **pad_doors(ctx.hass, _allows(user, POLICY_READ))})


async def _op_wall_get(ctx: _OpContext) -> Response:
    """What an iPad on the wall shows of the home (capability ``wall_mode``):
    ``{}``. Reply ``{"ok": true, "weather": <id> | null, "calendars",
    "people", "openings", "locks", "leaks", "motions", "doorbells": [id]}``,
    the doorbells by their camera, and only what the device's user may read
    (``wall.py``). With the capability ``wall_needs`` also ``"smokes",
    "alarms", "timers": [id]`` and ``"machines": [{"id", "name", "live"}]``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    from .doorbell import DoorbellError
    from .wall import async_wall

    user = await ctx.hass.auth.async_get_user(ctx.user_id) if ctx.user_id is not None else None
    if ctx.user_id is not None and (user is None or not user.is_active):
        return ctx.signed_json(
            {"ok": False, "error": "not_permitted", "message": "this user may not read the home"}, status=403
        )
    choices = await async_wall(
        ctx.hass, lambda entity_id: user is None or user.permissions.check_entity(entity_id, POLICY_READ)
    )
    doorbells = getattr(ctx.domain_data, "doorbells", None)
    rings: list[str] = []
    if doorbells is not None:
        try:
            rings = [view["camera"] for view in await doorbells.async_list(ctx.watch_id, ctx.user_id)]
        except DoorbellError as err:
            _LOGGER.debug("no doorbells for the wall: %s", err)
    return ctx.signed_json({"ok": True, **choices, "doorbells": rings})


_FRAME_STATUS = {
    "not_found": 409,
    "no_picture": 409,
    "too_many": 429,
    "not_permitted": NOT_PERMITTED_STATUS,
}


async def _frame_op(ctx: _OpContext, run: Any) -> Response:
    """Run an op of frame_pictures.py: a refusal is a signed ``{"ok": false,
    "error", "message"}`` whose code the app reads."""
    from .frame_pictures import FrameError, frame_pictures

    try:
        reply = await run(frame_pictures(ctx.hass))
    except FrameError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message}, status=_FRAME_STATUS.get(err.code, 400)
        )
    return ctx.signed_json({"ok": True, **reply}, compress="jpeg" not in reply)


async def _op_frame_folders(ctx: _OpContext) -> Response:
    """The folders of pictures in Home Assistant's media: ``{}``. Reply
    ``{"ok": true, "folders": [{"id", "name", "count"}]}``."""
    return await _frame_op(ctx, lambda pictures: pictures.async_folders(ctx.user_id))


async def _op_frame_list(ctx: _OpContext) -> Response:
    """The pictures of one, the newest first: ``{source}``. Reply ``{"ok":
    true, "rev", "pictures": [{"id"}]}``, at most 500."""
    return await _frame_op(ctx, lambda pictures: pictures.async_list(ctx.payload.get("source"), ctx.user_id))


async def _op_frame_picture(ctx: _OpContext) -> Response:
    """A picture of a list this user was given: ``{id, width?}``, ``width``
    the most pixels on its long side. Reply ``{"ok": true, "jpeg": base64,
    "at"?}``."""
    p = ctx.payload
    return await _frame_op(
        ctx, lambda pictures: pictures.async_picture(p.get("id"), p.get("width"), ctx.user_id, ctx.watch_id)
    )


# Calendars by days (calendar_edit.py, capability ``calendar_edit``). Every
# refusal is signed, never a 404.
_CALENDAR_EDIT_STATUS = {
    "invalid": 400,
    "not_found": 409,
    "not_supported": 409,
    "failed": 502,
    "not_permitted": NOT_PERMITTED_STATUS,
}


async def _calendar_edit_op(ctx: _OpContext, run: Any) -> Response:
    from .calendar_edit import CalendarEditError

    calendars = getattr(ctx.domain_data, "calendar_edit", None)
    if calendars is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "The calendars are not ready"}, status=503
        )
    try:
        reply = await run(calendars)
    except CalendarEditError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_CALENDAR_EDIT_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_calendar_list(ctx: _OpContext) -> Response:
    """Every calendar this person may see: ``{}``. Reply ``{"ok": true,
    "calendars": [{"id", "name", "can_add", "can_change", "can_remove"}],
    "time_zone"}``."""
    return await _calendar_edit_op(ctx, lambda c: c.async_list(ctx.user_id))


async def _op_events_get(ctx: _OpContext) -> Response:
    """What is in some calendars: ``{calendars, from, to}``, days, ``to`` the
    one after the last. Reply ``{"ok": true, "events": [...], "failed": [id],
    "time_zone"}`` (calendar_edit.py)."""
    return await _calendar_edit_op(ctx, lambda c: c.async_events(ctx.payload, ctx.user_id))


async def _op_event_add(ctx: _OpContext) -> Response:
    """A new event: ``{calendar, title, start, end, all_day, place?, note?,
    request}``. Reply ``{"ok": true}``, also for the same ``request`` again."""
    return await _calendar_edit_op(ctx, lambda c: c.async_add(ctx.payload, ctx.user_id, ctx.new_context()))


async def _op_event_change(ctx: _OpContext) -> Response:
    """An event as it should be: ``{calendar, uid, recurrence_id?, range?}``
    and the keys of ``event_add``. Reply ``{"ok": true}``."""
    return await _calendar_edit_op(ctx, lambda c: c.async_change(ctx.payload, ctx.user_id, ctx.new_context()))


async def _op_event_remove(ctx: _OpContext) -> Response:
    """Takes an event away: ``{calendar, uid, recurrence_id?, range?}``. Reply
    ``{"ok": true}``."""
    return await _calendar_edit_op(ctx, lambda c: c.async_remove(ctx.payload, ctx.user_id, ctx.new_context()))


async def _op_pad_shown(ctx: _OpContext) -> Response:
    """What an iPad did with a ``pad_show`` of its poll (pad_show.py): ``{id,
    result}``, one of ``shown``, ``busy``, ``locked``, ``off`` and
    ``not_open``. Reply ``{"ok": true}``, also for one nobody waits for."""
    return _pad_show_op(ctx, lambda pads: pads.shown(ctx.watch_id, ctx.payload.get("id"), ctx.payload.get("result")))


async def _op_pad_report(ctx: _OpContext) -> Response:
    """How an iPad is: ``{in_use, on_wall, page_id?, battery?, charging?}``.
    Reply ``{"ok": true}``."""
    return _pad_show_op(ctx, lambda pads: pads.report(ctx.watch_id, ctx.payload))


def _pad_show_op(ctx: _OpContext, act: Callable[[Any], dict[str, Any]]) -> Response:
    from .pad_show import PadShowError

    pads = getattr(ctx.domain_data, "pad_show", None)
    if pads is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "integration not ready"}, status=503
        )
    try:
        reply = act(pads)
    except PadShowError as err:
        return ctx.signed_json({"ok": False, "error": err.code, "message": err.message}, status=400)
    return ctx.signed_json({"ok": True, **reply})


async def _op_doorbell_get(ctx: _OpContext) -> Response:
    """One doorbell from any of its entities: ``{entity_id}``. Reply ``{"ok":
    true, "doorbell": view}``; ``not_a_doorbell`` when its device has no
    camera and ring."""

    async def run(doorbells: Any) -> dict[str, Any]:
        return {"doorbell": await doorbells.async_get(ctx.watch_id, ctx.user_id, ctx.payload.get("entity_id"))}

    return await _doorbell_op(ctx, run)


async def _op_doorbell_set(ctx: _OpContext) -> Response:
    """Turn this person's ring alerts on or off: ``{entity_id, on}``. On sends
    the ring to this device from now on. Reply ``{"ok": true, "doorbell":
    view}``."""

    async def run(doorbells: Any) -> dict[str, Any]:
        view = await doorbells.async_set(
            ctx.watch_id, ctx.user_id, ctx.payload.get("entity_id"), ctx.payload.get("on")
        )
        return {"doorbell": view}

    return await _doorbell_op(ctx, run)


async def _op_doorbell_test(ctx: _OpContext) -> Response:
    """Send this device a test ring: ``{entity_id}``. Reply ``{"ok": true,
    "sent": bool}``."""

    async def run(doorbells: Any) -> dict[str, Any]:
        return {"sent": await doorbells.async_test(ctx.watch_id, ctx.user_id, ctx.payload.get("entity_id"))}

    return await _doorbell_op(ctx, run)


async def _op_doorbell_say(ctx: _OpContext) -> Response:
    """Play a clip on the doorbell's speaker: ``{entity_id, filename}``, the
    file name ``audio_upload`` answered. Reply ``{"ok": true}``, or
    ``no_talk`` when the doorbell cannot talk in Home Assistant."""

    async def run(doorbells: Any) -> dict[str, Any]:
        await doorbells.async_say(ctx.user_id, ctx.payload.get("entity_id"), ctx.payload.get("filename"))
        return {}

    return await _doorbell_op(ctx, run)


async def _op_camera_talk_list(ctx: _OpContext) -> Response:
    """The cameras whose speaker takes a clip: ``{}``. Reply ``{"ok": true,
    "cameras": [entity_id], "pending": bool}``; ``pending`` while a first
    check (a Reolink NVR login) still runs."""

    async def run(doorbells: Any) -> dict[str, Any]:
        return await doorbells.async_camera_talk_list(ctx.user_id)

    return await _doorbell_op(ctx, run)


async def _op_camera_say(ctx: _OpContext) -> Response:
    """Play a clip on a camera's speaker: ``{entity_id, filename}``, the file
    name ``audio_upload`` answered. Reply ``{"ok": true}``, or ``no_talk``."""

    async def run(doorbells: Any) -> dict[str, Any]:
        await doorbells.async_camera_say(ctx.user_id, ctx.payload.get("entity_id"), ctx.payload.get("filename"))
        return {}

    return await _doorbell_op(ctx, run)


# Camera full screen buttons (camera_controls.py). Each refusal is signed
# {"ok": false, "error", "message"}, as the doorbell's are.
_CAMERA_STATUS = {
    "invalid": 400,
    "not_found": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
    "no_part": 409,
    "privacy": 409,
    "no_recording": 404,
    "not_supported": 409,
    "failed": 502,
    "unavailable": 503,
}


async def _camera_op(ctx: _OpContext, run: Any) -> Response:
    """Run a camera full screen op: a refusal is a signed ``{"ok": false,
    "error", "message"}`` whose code the app reads."""
    from .camera_controls import CameraError

    controls = getattr(ctx.domain_data, "camera_controls", None)
    if controls is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "Camera controls are not ready"}, status=503
        )
    try:
        reply = await run(controls)
    except CameraError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_CAMERA_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_camera_parts(ctx: _OpContext) -> Response:
    """A camera's parts: ``{entity_id}``. Reply ``{"ok": true, "entity_id",
    "siren", "light", "privacy", "active", "events", "recordings", "ptz"}``."""

    async def run(controls: Any) -> dict[str, Any]:
        return await controls.async_parts(ctx.payload.get("entity_id"), ctx.user_id)

    return await _camera_op(ctx, run)


async def _op_camera_act(ctx: _OpContext) -> Response:
    """Sets a part of a camera: ``{entity_id, action, value?}``. Reply the
    parts, or ``no_part``, ``privacy`` or ``invalid``."""

    async def run(controls: Any) -> dict[str, Any]:
        return await controls.async_act(
            ctx.payload.get("entity_id"),
            ctx.payload.get("action"),
            ctx.payload.get("value"),
            ctx.user_id,
            ctx.new_context(),
        )

    return await _camera_op(ctx, run)


async def _op_camera_clip(ctx: _OpContext) -> Response:
    """The recording that holds a moment: ``{entity_id, at}``. Reply ``{"ok":
    true, "url", "start", "end", "content_type"}``, or ``no_recording`` or
    ``not_supported``."""

    async def run(controls: Any) -> dict[str, Any]:
        return await controls.async_clip(
            ctx.payload.get("entity_id"),
            ctx.payload.get("at"),
            ctx.user_id,
            ctx.watch_id,
            ctx.secret_bytes,
        )

    return await _camera_op(ctx, run)


# Live Activities (live_activities.py). Each refusal is signed
# {"ok": false, "error", "message"}, as the timers' are.
_LIVE_STATUS = {
    "invalid": 400,
    "not_live": 400,
    "not_iphone": 403,
    "not_found": 404,
    "no_timer": 404,
    "not_permitted": NOT_PERMITTED_STATUS,
    "ask_first": 409,
    "failed": 502,
    "unavailable": 503,
}


async def _live_op(ctx: _OpContext, run: Any) -> Response:
    """Run one Live Activities op: ``run(engine)`` gives the reply's fields
    beside ``ok``, or raises ``LiveError``."""
    from .live_activities import LiveError

    engine = getattr(ctx.domain_data, "live_activities", None)
    if engine is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "Live Activities are not ready"}, status=503
        )
    try:
        reply = await run(engine)
    except LiveError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=_LIVE_STATUS.get(err.code, 400),
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_live_token_put(ctx: _OpContext) -> Response:
    """This iPhone's Live Activity tokens: ``{"kind": "start", "token",
    "environment", "home"}`` (its push to start token for this home) or
    ``{"kind": "update", "entity_id", "activity_id", "token"}`` (one
    activity's update token). A null token takes it back. An Android phone
    turns its cards on or off with ``{"kind": "start", "transport": "fcm",
    "enabled", "home"}`` (they go to its own FCM token), and a card swiped
    away is its update with a null token. Only a phone puts tokens
    (``not_iphone``). Reply ``{"ok": true}``."""
    if not _caller_is_iphone(ctx):
        return ctx.signed_json(
            {"ok": False, "error": "not_iphone", "message": "Only an iPhone has Live Activities"},
            status=_LIVE_STATUS["not_iphone"],
        )

    async def run(engine: Any) -> dict[str, Any]:
        await engine.async_token_put(ctx.watch_id, ctx.payload)
        return {}

    return await _live_op(ctx, run)


async def _op_live_set(ctx: _OpContext) -> Response:
    """The Lock Screen switch of one thing for this person: ``{entity_id,
    on}``. A thing of no kind is ``not_live``. Reply ``{"ok": true, "on":
    [entity ids]}``."""

    async def run(engine: Any) -> dict[str, Any]:
        on = await engine.async_set(ctx.watch_id, ctx.user_id, ctx.payload.get("entity_id"), ctx.payload.get("on"))
        return {"on": on}

    return await _live_op(ctx, run)


async def _op_live_list(ctx: _OpContext) -> Response:
    """This person's switched on things: ``{entity_ids?}``. Reply ``{"ok":
    true, "on": [entity ids], "kinds": {entity_id: kind}}``, the kind of each
    entity id asked about that has one."""

    async def run(engine: Any) -> dict[str, Any]:
        return engine.list_for(ctx.watch_id, ctx.user_id, ctx.payload.get("entity_ids"))

    return await _live_op(ctx, run)


async def _op_live_action(ctx: _OpContext) -> Response:
    """A card's button: ``{entity_id, action}``, ``action`` one of
    ``plus15``, ``end``, ``close``, ``dock``, ``stop``, ``pause``,
    ``resume``, ``disarm``, ``dismiss``, or an arrival card's with its
    ``thing``: ``ask``, ``open`` (``ask_first`` without an ``ask`` just
    before), ``close``, ``turn_on``, ``turn_off``, ``done``. Done as the bound user. Reply ``{"ok": true}``."""

    async def run(engine: Any) -> dict[str, Any]:
        await engine.async_action(ctx.watch_id, ctx.user_id, ctx.payload, ctx.new_context())
        return {}

    return await _live_op(ctx, run)


# Arriving home (arrival.py). Each refusal is signed as the Live Activities'.
_ARRIVAL_STATUS = {
    "invalid": 400,
    "not_iphone": 403,
    "not_found": 404,
    "nothing": 409,
    "not_permitted": NOT_PERMITTED_STATUS,
    "unavailable": 503,
}


async def _arrival_op(ctx: _OpContext, run: Any) -> Response:
    """Run one arrival op: ``run(arrivals)`` gives the reply's fields beside
    ``ok``. Only a phone has an arrival card."""
    from .arrival import ArrivalError, arrivals

    try:
        if not _caller_is_iphone(ctx):
            raise ArrivalError("not_iphone", "Only an iPhone has an arrival card")
        reply = await run(arrivals(ctx.hass))
    except ArrivalError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": str(err)}, status=_ARRIVAL_STATUS.get(err.code, 400)
        )
    return ctx.signed_json({"ok": True, **reply})


async def _op_arrival_get(ctx: _OpContext) -> Response:
    """This iPhone's arrival card: ``{}``. Reply ``{"ok": true, "on",
    "things", "home"}`` (arrival.py)."""
    return await _arrival_op(ctx, lambda kept: kept.async_get(ctx.watch_id, ctx.user_id))


async def _op_arrival_set(ctx: _OpContext) -> Response:
    """Its switch and its things: ``{on?, things?}``. Reply as
    ``arrival_get``."""
    return await _arrival_op(
        ctx, lambda kept: kept.async_set(ctx.watch_id, ctx.user_id, ctx.payload.get("on"), ctx.payload.get("things"))
    )


async def _op_arrival_here(ctx: _OpContext) -> Response:
    """Its person is home: ``{test?}``. Reply ``{"ok": true, "shown":
    "activity" | "alert" | "off" | "recent", "card"?, "things"?}``."""
    live = getattr(ctx.domain_data, "live_activities", None)
    return await _arrival_op(
        ctx, lambda kept: kept.async_here(ctx.watch_id, ctx.user_id, ctx.payload.get("test"), live)
    )


def _op_failed(ctx: _OpContext, err: OpError) -> Response:
    """Answer a core reader's failure the way the single op always has.

    A core reader in `bundle_ops` raises rather than building a Response, so
    the bundle can put the message in `errors` instead. `OpError` carries the
    status and, when the single op signed a JSON body for that failure, the
    body itself; a plain-text refusal carries none.
    """
    if err.body is None:
        return Response(status=err.status, text=str(err))
    return ctx.signed_json(err.body, status=err.status)


async def _op_state(ctx: _OpContext) -> Response:
    """Single-entity state read. Shape: `bundle_ops.async_state_result`."""
    try:
        result = await async_state_result(ctx.hass, ctx.payload)
    except OpError as err:
        return _op_failed(ctx, err)
    return ctx.signed_json(result)


async def _op_history(ctx: _OpContext) -> Response:
    """Single-entity state-change history for the watch's chart view.

    Payload and reply shapes: `bundle_ops.async_history_result`.
    """
    try:
        result = await async_history_result(ctx.hass, ctx.payload)
    except OpError as err:
        return _op_failed(ctx, err)
    return ctx.signed_json(result)


async def _op_statistics(ctx: _OpContext) -> Response:
    """Long-term statistics for a complication chart, as one series string.

    Payload and reply shapes: `bundle_ops.async_statistics_result`.
    """
    try:
        result = await async_statistics_result(ctx.hass, ctx.payload)
    except OpError as err:
        return _op_failed(ctx, err)
    return ctx.signed_json(result)


async def _op_list(ctx: _OpContext) -> Response:
    """Calendar, to-do or forecast rows for a complication's list layer.

    Payload and reply shapes: `bundle_ops.async_list_result`.
    """
    try:
        result = await async_list_result(ctx.hass, ctx.payload)
    except OpError as err:
        return _op_failed(ctx, err)
    return ctx.signed_json(result)


def _template_caller(ctx: _OpContext) -> str:
    """Who a signed template render counts against: the device's bound user,
    so one person's devices share one set of limits."""
    return caller_for(ctx.user_id, ctx.watch_id)


async def _op_bundle(ctx: _OpContext) -> Response:
    """Every text source on one watch face, in a single signed round trip.

    A face-wide refresh asks each complication's sources at once instead of
    one signed request per source per complication. Body:

        {
          "template":   "<jinja source>"?,
          "states":     ["<entity_id>", ...]?,
          "history":    [{"key": "<opaque>", ...history payload...}, ...]?,
          "statistics": [{"key": "<opaque>", ...statistics payload...}, ...]?,
          "lists":      [{"key": "<opaque>", ...list payload...}, ...]?
        }

    Every item's payload is exactly what its single op takes, and every
    answer is exactly what its single op returns, because both call the same
    reader in `bundle_ops`. The keys are the caller's own and come back
    untouched. Reply shape and the `errors` map: `async_run_bundle`.

    A malformed request (a section that is not an array, an item with no key,
    a repeated key, more items than the caps allow) is a 400 and nothing
    runs. A single item that fails is not: it lands in `errors` and the rest
    of the face still draws.
    """
    try:
        asked = normalize_bundle_request(ctx.payload)
    except BundleRequestError as err:
        return Response(status=400, text=str(err))

    template_result = functools.partial(async_template_result, caller=_template_caller(ctx))
    return ctx.signed_json(
        await async_run_bundle(ctx.hass, asked, template_result=template_result)
    )


async def _op_states_batch(ctx: _OpContext) -> Response:
    """Multi-entity state read with optional per-domain filters.

    Payload shape:
        {
          "custom_entity_ids": ["camera.front", ...]?,
          "fetch_domains": {"sensor": ["temperature", ...] | null}?,
          "all": <bool>?,    # opt-in for "every state in HA"
        }

    When `all` is true and no other filters are given, returns every state
    in HA (replaces the watch's old GET `/api/states` call, which is gone in
    bearer-free mode).
    """
    raw_custom = ctx.payload.get("custom_entity_ids")
    custom_entity_ids: list[str] = []
    if isinstance(raw_custom, list):
        custom_entity_ids = [
            eid for eid in raw_custom if isinstance(eid, str) and eid
        ]

    raw_fetch_domains = ctx.payload.get("fetch_domains")
    fetch_domains: dict[str, list[str] | None] = {}
    if isinstance(raw_fetch_domains, dict):
        for domain, dc_list in raw_fetch_domains.items():
            if isinstance(domain, str):
                if isinstance(dc_list, list):
                    fetch_domains[domain] = [
                        dc for dc in dc_list if isinstance(dc, str) and dc
                    ]
                else:
                    fetch_domains[domain] = None

    return_all = ctx.payload.get("all") is True

    seen_ids: set[str] = set()
    states_out: list[dict[str, Any]] = []

    def append_state(state) -> None:
        if state is None or state.entity_id in seen_ids:
            return
        seen_ids.add(state.entity_id)
        states_out.append(
            {
                "entity_id": state.entity_id,
                "state": state.state,
                "attributes": dict(state.attributes),
                "last_updated": state.last_updated.isoformat()
                if state.last_updated
                else None,
                "last_changed": state.last_changed.isoformat()
                if state.last_changed
                else None,
            }
        )

    if return_all and not custom_entity_ids and not fetch_domains:
        for state in ctx.hass.states.async_all():
            append_state(state)
    else:
        for eid in custom_entity_ids:
            append_state(ctx.hass.states.get(eid))

        for domain, dc_filter in fetch_domains.items():
            domain_prefix = f"{domain}."
            dc_set = set(dc_filter) if dc_filter else None
            for state in ctx.hass.states.async_all(domain):
                if not state.entity_id.startswith(domain_prefix):
                    continue
                if dc_set is not None:
                    if state.attributes.get("device_class") not in dc_set:
                        continue
                append_state(state)

    return ctx.signed_json({"states": states_out})


async def _op_info(ctx: _OpContext) -> Response:
    """Info-summary read. Mirrors `/api/wrist_assistant/summary`."""
    coordinator = ctx.domain_data.coordinator

    include_details = ctx.payload.get("include_details", True) is True
    raw_threshold = ctx.payload.get("battery_threshold", 20)
    battery_threshold = max(
        5,
        min(95, int(raw_threshold) if isinstance(raw_threshold, (int, float)) else 20),
    )

    raw_summary_entities = ctx.payload.get("summary_entities")
    summary_entities: dict[str, list[str]] | None = None
    if isinstance(raw_summary_entities, dict):
        summary_entities = {}
        for d, ids in raw_summary_entities.items():
            if isinstance(d, str) and isinstance(ids, list):
                summary_entities[d] = [
                    eid for eid in ids if isinstance(eid, str) and eid
                ]

    raw_custom = ctx.payload.get("custom_entity_ids")
    custom_entity_ids: list[str] | None = None
    if isinstance(raw_custom, list):
        custom_entity_ids = [
            eid for eid in raw_custom if isinstance(eid, str) and eid
        ]

    raw_fetch_domains = ctx.payload.get("fetch_domains")
    fetch_domains: dict[str, list[str] | None] | None = None
    if isinstance(raw_fetch_domains, dict):
        fetch_domains = {}
        for d, dc_list in raw_fetch_domains.items():
            if isinstance(d, str):
                if isinstance(dc_list, list):
                    fetch_domains[d] = [
                        dc for dc in dc_list if isinstance(dc, str) and dc
                    ]
                else:
                    fetch_domains[d] = None

    return ctx.signed_json(
        {
            "info_summary": coordinator._compute_info_summary(
                include_details=include_details,
                battery_threshold=battery_threshold,
                summary_entities=summary_entities,
                custom_entity_ids=custom_entity_ids,
                fetch_domains=fetch_domains,
            ),
            "capabilities": coordinator._sorted_capabilities,
        }
    )


async def _op_snapshot(ctx: _OpContext) -> Response:
    """Single resized JPEG. Body is binary; HMAC headers sign the bytes."""
    entity_id = ctx.payload.get("entity_id")
    if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
        return Response(status=400, text="entity_id required and must be a camera")

    state = ctx.hass.states.get(entity_id)
    if state is None:
        return Response(status=404, text="Camera entity not found")

    # `hd` opts into the larger notification-snapshot budget (1024px / 250KB)
    # instead of the complication-optimized 400px tier. Used by the framing
    # editor's preview, where a crisp full-frame still matters and the payload
    # is fetched once. Absent/false keeps the small, complication-sized tier.
    hd = bool(ctx.payload.get("hd"))
    max_w = NOTIF_SNAPSHOT_MAX_WIDTH if hd else SNAPSHOT_MAX_WIDTH
    max_h = NOTIF_SNAPSHOT_MAX_HEIGHT if hd else SNAPSHOT_MAX_HEIGHT
    max_bytes = NOTIF_SNAPSHOT_MAX_BYTES if hd else SNAPSHOT_MAX_BYTES

    width = _bound_int(ctx.payload.get("width"), max_w, MIN_WIDTH, max_w)
    max_height = _bound_int(ctx.payload.get("max_height"), max_h, MIN_WIDTH, max_h)
    quality = _bound_int(
        ctx.payload.get("quality"),
        SNAPSHOT_DEFAULT_QUALITY,
        MIN_QUALITY,
        MAX_QUALITY,
    )

    # Body uses `width`/`height` keys (Swift JSON convention); the
    # ViewportState dataclass uses `w`/`h`. The shared parser takes both and
    # clamps every field to the unit square, so NaN, infinity or a huge number
    # cannot reach the crop's int() conversion.
    viewport = _parse_stream_viewport(ctx.payload.get("viewport"))

    # `slow_camera` comes from the iPhone's Get Camera Image Shortcut, which has
    # no tap budget to protect, so a cloud or wake-up camera gets the 10 s the
    # old bearer camera_proxy path allowed. Complication and notification
    # fetches never send it and keep the short timeout.
    camera_timeout = (
        SNAPSHOT_SLOW_CAMERA_TIMEOUT
        if ctx.payload.get("slow_camera") is True
        else SNAPSHOT_CAMERA_TIMEOUT
    )
    try:
        image = await async_get_image(ctx.hass, entity_id, timeout=camera_timeout)
    except HomeAssistantError:
        return Response(status=503, text="Camera unavailable")
    if image is None or image.content is None:
        return Response(status=503, text="No image available")

    processed = await ctx.hass.async_add_executor_job(
        _process_snapshot,
        image.content,
        viewport,
        width,
        max_height,
        quality,
        max_bytes,
    )
    if processed is None:
        return Response(status=503, text="Image exceeds size budget")

    # Warm the persisted aspect from this fetch so the *first* notification for
    # this camera can reserve the image's footprint (no black bars) — the iOS
    # framing page fetches a snapshot per camera on entry, which is usually long
    # before any push fires. Only when this fetch's viewport equals the saved
    # crop: the framing list always sends the saved crop (so its shape matches
    # the notification's), but the framing *editor* previews arbitrary in-progress
    # crops — caching those would reserve the wrong shape. Square bounding box on
    # both paths means the aspect here equals the notification's regardless of the
    # 220px-vs-1024px size difference. Per-entity only (variants differ in aspect).
    if ctx.domain_data.snapshot_crop_store.matches_saved(entity_id, viewport):
        aspect = await ctx.hass.async_add_executor_job(jpeg_aspect, processed)
        if aspect:
            ctx.domain_data.snapshot_aspect_store.set(entity_id, aspect)

    return ctx.signed_bytes(
        processed,
        content_type="image/jpeg",
        extra_headers={
            "Cache-Control": "no-cache, no-store, must-revalidate",
        },
    )


async def _op_notification_snapshot(ctx: _OpContext) -> Response:
    """The picture a notification push named by its ``snapshot_token``.

    Body:  {"token": <the push's snapshot_token>, "live"?: true}
    Reply: 200, the image bytes, signed like every other reply. Without
           ``live``, the frame captured when the push was sent, waited for
           briefly while that capture still runs. With ``live``, a fresh
           frame from the same camera while the token has live captures
           left, else the frozen one.
    Refusal: 400 for a missing token; 404 for a token that is unknown,
             expired, or whose capture failed (alike by design).

    The push carries only the token, so what rides through the relay and
    Apple's push service opens nothing on its own: the picture needs a
    device paired to this Home Assistant as well. The plain token URLs
    (`WANotificationSnapshotView`) stay for apps that predate the token.
    """
    token = ctx.payload.get("token")
    if not isinstance(token, str) or not token:
        return Response(status=400, text="token required")
    if ctx.payload.get("live") is True:
        frame = await _notification_snapshot_live_frame(ctx.hass, ctx.domain_data, token)
        cache_control = "no-store"
    else:
        frame = await _notification_snapshot_frame(ctx.domain_data, token)
        cache_control = "private, max-age=600"
    if frame is None:
        return Response(status=404, text="Not Found")
    data, content_type = frame
    return ctx.signed_bytes(
        data,
        content_type=content_type,
        extra_headers={"Cache-Control": cache_control},
    )


async def _op_template(ctx: _OpContext) -> Response:
    """Render a Jinja template. Body: {template, variables?}.

    Payload and reply shapes: `bundle_ops.async_template_result`. The single
    op answers the native render; `op=bundle` flattens it to text first,
    because a bundled face wants one string per complication rather than five
    JSON types.
    """
    try:
        result = await async_template_result(
            ctx.hass, ctx.payload, caller=_template_caller(ctx)
        )
    except OpError as err:
        return _op_failed(ctx, err)
    return ctx.signed_json(result)


async def _op_services_list(ctx: _OpContext) -> Response:
    """List services for a domain. Used by the watch to enumerate the user's
    available `notify.*` services without calling `/api/services` directly.

    Body: {"domain": "<domain>"}
    """
    domain = ctx.payload.get("domain")
    if not isinstance(domain, str) or not domain:
        return Response(status=400, text="domain required")

    services_for_domain = ctx.hass.services.async_services().get(domain, {})
    services = [
        {"service": svc_name, "name": getattr(svc, "name", None) or svc_name}
        for svc_name, svc in services_for_domain.items()
    ]
    services.sort(key=lambda item: item["service"])
    return ctx.signed_json({"domain": domain, "services": services})


async def _op_config_entries_list(ctx: _OpContext) -> Response:
    """List config entries, optionally filtered by domain. Used by the watch
    to discover the Music Assistant `entry_id` without calling
    `/api/config/config_entries/entry` directly.

    Body: {"domain": "<domain>"?}  # optional filter
    """
    domain_filter = ctx.payload.get("domain")
    if domain_filter is not None and not isinstance(domain_filter, str):
        return Response(status=400, text="domain must be a string")

    entries: list[dict[str, Any]] = []
    for entry in ctx.hass.config_entries.async_entries():
        if domain_filter and entry.domain != domain_filter:
            continue
        entries.append(
            {
                "entry_id": entry.entry_id,
                "domain": entry.domain,
                "title": entry.title,
            }
        )
    return ctx.signed_json({"entries": entries})


async def _op_mass_players(ctx: _OpContext) -> Response:
    """Music Assistant player info."""
    from .api import _get_mass_client

    mass_client = _get_mass_client(ctx.hass)
    if mass_client is None:
        return ctx.signed_json({"available": False, "players": []})

    players = []
    for player in mass_client.players:
        info = {
            "player_id": player.player_id,
            "provider": player.provider,
            "can_group_with": sorted(player.can_group_with),
            "type": player.type.value
            if hasattr(player.type, "value")
            else str(player.type),
        }
        if hasattr(player, "display_name") and player.display_name:
            info["display_name"] = player.display_name
        elif hasattr(player, "name") and player.name:
            info["display_name"] = player.name
        players.append(info)
    return ctx.signed_json({"available": True, "players": players})


async def _op_mass_queue(ctx: _OpContext) -> Response:
    """Music Assistant queue contents for a given queue id."""
    from .api import _get_mass_client

    queue_id = ctx.payload.get("queue_id")
    if not isinstance(queue_id, str) or not queue_id:
        return Response(status=400, text="queue_id required")

    mass_client = _get_mass_client(ctx.hass)
    if mass_client is None:
        return ctx.signed_json({"available": False, "items": []})

    raw_limit = ctx.payload.get("limit", 50)
    raw_offset = ctx.payload.get("offset", 0)
    try:
        limit = int(raw_limit)
        offset = int(raw_offset)
    except (TypeError, ValueError):
        return Response(status=400, text="limit/offset must be integers")
    limit = max(1, min(limit, 200))
    offset = max(0, offset)

    try:
        queue = mass_client.player_queues.get(queue_id)
        current_index = queue.current_index if queue else None
        raw_items = await mass_client.player_queues.get_queue_items(
            queue_id, limit=limit, offset=offset
        )
    except Exception:  # noqa: BLE001
        return ctx.signed_json(
            {"available": True, "current_index": None, "items": []}
        )

    items = []
    for idx, item in enumerate(raw_items, start=offset):
        artist = None
        album = None
        image_url = None
        if hasattr(item, "media_item") and item.media_item:
            mi = item.media_item
            if hasattr(mi, "artists") and mi.artists:
                artist = (
                    mi.artists[0].name
                    if hasattr(mi.artists[0], "name")
                    else str(mi.artists[0])
                )
            if hasattr(mi, "album") and mi.album:
                album = mi.album.name if hasattr(mi.album, "name") else str(mi.album)
        if hasattr(item, "image") and item.image:
            image_url = (
                item.image.path
                if hasattr(item.image, "path")
                else str(item.image)
            )
        items.append(
            {
                "queue_item_id": item.queue_item_id,
                "name": item.name,
                "duration": item.duration,
                "index": idx,
                "artist": artist,
                "album": album,
                "image_url": image_url,
            }
        )

    return ctx.signed_json(
        {
            "available": True,
            "current_index": current_index,
            "items": items,
        }
    )


async def _op_mass_play_queue_item(ctx: _OpContext) -> Response:
    """Skip the queue to a specific queue item (or numeric index).

    Body: {"queue_id": "<id>", "queue_item_id": "<id>"}  # or "index": <int>
    """
    from .api import _get_mass_client

    queue_id = ctx.payload.get("queue_id")
    if not isinstance(queue_id, str) or not queue_id:
        return Response(status=400, text="queue_id required")

    item_id = ctx.payload.get("queue_item_id")
    if item_id is None:
        item_id = ctx.payload.get("index")
    if item_id is None:
        return Response(status=400, text="queue_item_id or index required")

    mass_client = _get_mass_client(ctx.hass)
    if mass_client is None:
        return ctx.signed_json({"ok": False, "error": "Music Assistant not available"}, status=503)

    try:
        await mass_client.player_queues.play_index(queue_id, item_id)
    except Exception as err:  # noqa: BLE001
        return ctx.signed_json({"ok": False, "error": str(err)}, status=500)

    return ctx.signed_json({"ok": True})


async def _op_fire_event(ctx: _OpContext) -> Response:
    """Fire a custom event on the HA event bus.

    Body: {"event_type": "wrist_assistant_*", "event_data": {...}?}

    Restricted to event types matching `wrist_assistant_*` so a misrouted
    request can't fire arbitrary HA events.
    """
    event_type = ctx.payload.get("event_type")
    if not isinstance(event_type, str) or not event_type:
        return Response(status=400, text="event_type required")
    if not event_type.startswith("wrist_assistant_"):
        return Response(status=400, text="event_type must start with wrist_assistant_")

    event_data = ctx.payload.get("event_data") or {}
    if not isinstance(event_data, dict):
        return Response(status=400, text="event_data must be an object")

    ctx.hass.bus.async_fire(event_type, event_data, context=ctx.new_context())
    return ctx.signed_json({"ok": True})


async def _op_remote_command(ctx: _OpContext) -> Response:
    """Server-side hold loop for remote D-pad navigation.

    Body: {entity_id, action: "hold_start"|"hold_stop", command?, hold_secs?}
    """
    entity_id = ctx.payload.get("entity_id")
    action = ctx.payload.get("action")
    if not isinstance(entity_id, str) or not entity_id:
        return Response(status=400, text="entity_id required")
    if action not in ("hold_start", "hold_stop"):
        return Response(status=400, text="action must be hold_start or hold_stop")

    holds = _remote_command_holds(ctx.hass)

    if action == "hold_stop":
        task = holds.pop(entity_id, None)
        if task is not None:
            task.cancel()
        return ctx.signed_json({"ok": True})

    # hold_start
    command = ctx.payload.get("command")
    if not isinstance(command, str) or not command:
        return Response(status=400, text="command required for hold_start")
    raw_hold = ctx.payload.get("hold_secs", 0.2)
    try:
        hold_secs = float(raw_hold)
    except (TypeError, ValueError):
        hold_secs = 0.2
    hold_secs = max(0.05, min(hold_secs, 1.0))

    existing = holds.pop(entity_id, None)
    if existing is not None:
        existing.cancel()

    holds[entity_id] = ctx.hass.async_create_task(
        _remote_command_hold_loop(
            ctx.hass, entity_id, command, hold_secs, holds, ctx.new_context()
        )
    )
    return ctx.signed_json({"ok": True})


# Remote-command hold tasks are tracked in hass.data so they survive across
# requests. Keyed by entity_id; cancelled when hold_stop arrives or another
# hold_start preempts.
_REMOTE_HOLDS_KEY = f"{DOMAIN}.v2_remote_holds"
_REMOTE_HOLD_TIMEOUT_SECONDS = 10.0


def _remote_command_holds(hass: HomeAssistant) -> dict[str, asyncio.Task]:
    holds = hass.data.get(_REMOTE_HOLDS_KEY)
    if holds is None:
        holds = {}
        hass.data[_REMOTE_HOLDS_KEY] = holds
    return holds


async def _remote_command_hold_loop(
    hass: HomeAssistant,
    entity_id: str,
    command: str,
    hold_secs: float,
    holds: dict[str, asyncio.Task],
    context: Context,
) -> None:
    """Repeat a remote command on a hold cadence until cancelled or timeout.

    Every repeat carries the context of the request that started the hold,
    so the whole hold is one user's action.

    On the way out it removes its own entry from ``holds``, and only its
    own. A second ``hold_start`` for the same entity cancels this task and
    files the new one under the same key before this ``finally`` runs, so
    removing whatever sits there would drop the new hold: ``hold_stop`` would
    then find nothing to cancel and the new hold would repeat until the
    timeout.
    """
    this_task = asyncio.current_task()
    try:
        elapsed = 0.0
        while elapsed < _REMOTE_HOLD_TIMEOUT_SECONDS:
            await hass.services.async_call(
                "remote",
                "send_command",
                {
                    "entity_id": entity_id,
                    "command": command,
                    "hold_secs": hold_secs,
                },
                context=context,
            )
            await asyncio.sleep(hold_secs)
            elapsed += hold_secs
    except asyncio.CancelledError:
        pass
    finally:
        if holds.get(entity_id) is this_task:
            del holds[entity_id]


def _resolve_companion_target(
    ctx: _OpContext,
) -> tuple[str | None, Response | None]:
    """Resolve the watch_id an op should act on, honoring an optional
    ``companion_watch_id`` while enforcing that the caller owns it.

    An iPhone signs with its own identity (``ctx.watch_id``) but acts on its
    paired watch's entry via ``companion_watch_id``, where the push token
    lives. Without an ownership check, any authenticated device on a shared
    HA instance (multi-user, or a household with several paired watches) could
    name *another* user's watch and read or mutate its entry.

    A caller may act on another entry only when both are bound to the same
    Home Assistant user. That binding is what the server itself knows; the
    phone and the watch are separate devices with no link between them, so
    sharing a user is the only thing that makes a watch the caller's.

    * An unbound caller (a legacy entry) may only target itself. It has no
      user to compare, and a code-paired watch records no owning phone, so
      letting it through would hand it any user's watch.
    * An unbound or unknown companion is refused for the same reason.
    * When the watch also records an ``owner_iphone_id`` (an older pairing),
      that must name the caller too. It is a value the registering client
      asserts about itself, so it only narrows the user check, never
      replaces it.

    Returns ``(target_watch_id, None)`` on success, or ``(None, response)`` with
    a 403 when the caller names a companion it does not own.
    """
    companion = ctx.payload.get("companion_watch_id")
    if not (isinstance(companion, str) and companion):
        return ctx.watch_id, None
    if companion == ctx.watch_id:
        return companion, None
    store = ctx.domain_data.widget_secret_store
    entry = store.get(companion) if store is not None else None
    owner = entry.owner_iphone_id if entry is not None else None
    bound_user = entry.user_id if entry is not None else None
    same_user = (
        ctx.user_id is not None
        and bound_user is not None
        and bound_user == ctx.user_id
    )
    if not same_user or (owner is not None and owner != ctx.watch_id):
        _LOGGER.warning(
            "Rejected cross-watch op=%s: caller %s is not owner of companion %s",
            ctx.op,
            ctx.watch_id,
            companion,
        )
        return None, Response(status=403, text="not authorized for companion watch")
    return companion, None


async def _op_notifications_register(ctx: _OpContext) -> Response:
    """Register a push device token for this watch."""
    store = ctx.domain_data.notification_store
    if store is None:
        return ctx.signed_json(
            {"ok": False, "error": "notifications unavailable"}, status=503
        )

    device_token = ctx.payload.get("device_token")
    platform = ctx.payload.get("platform", "watchos")
    environment = ctx.payload.get("environment", "production")

    if not isinstance(device_token, str) or not device_token:
        return Response(status=400, text="device_token required")
    if environment not in ("development", "production"):
        environment = "production"
    platform = platform if isinstance(platform, str) and platform else "watchos"
    # Imported here so the op also runs on its own, as `_deliver_push` is.
    from .device_platform import is_fcm_platform, platform_fits_kind

    if is_fcm_platform(platform):
        # An Android phone registers `android` and a Wear watch `wearos`, each
        # under its own id. A token of the other device's platform would route
        # as the wrong one (a phone's alert sent as a watch's own), so it is
        # refused. FCM has no sandbox, so the environment is always production.
        secrets = ctx.domain_data.widget_secret_store
        signer = secrets.get(ctx.watch_id) if secrets is not None else None
        if signer is not None and not platform_fits_kind(platform, signer.device_kind):
            return Response(status=400, text=f"platform {platform} does not fit this device")
        environment = "production"

    # The HMAC-validated identity is the storage key, for every platform. Since
    # step 6 an iPhone's token lives under the phone's own id, and routing
    # pairs it with the watches of the same Home Assistant user
    # (notifications.resolve_push_routes), so the phone never names a watch.
    # An older app still sends companion_watch_id with an iOS token. It no
    # longer moves the token, but it is still checked (a 403 for a watch the
    # caller does not own, see _resolve_companion_target), so that app gets
    # the answer it always got, and the reply speaks about that watch.
    target_watch_id = ctx.watch_id
    companion: str | None = None
    if platform == PLATFORM_IOS:
        resolved, denied = _resolve_companion_target(ctx)
        if denied is not None:
            return denied
        if resolved != ctx.watch_id:
            companion = resolved

    token_result = store.register(
        target_watch_id,
        device_token,
        platform=platform,
        environment=environment,
    )
    if token_result == "new":
        log_push_token_registered(ctx.hass, watch_id=target_watch_id, is_new=True)
    elif token_result == "updated":
        log_push_token_registered(ctx.hass, watch_id=target_watch_id, is_new=False)
    if token_result in ("new", "updated"):
        _prebind_relay_token(ctx.hass, ctx.domain_data, target_watch_id, platform)
    if platform == PLATFORM_IOS:
        # The same phone's token filed under a watch (an older registration,
        # or one the step 6 move could not place) would only be a second copy
        # of this one, and a stale one after a reinstall.
        store.drop_ios_copies(device_token, target_watch_id)
    # Echo the platforms so the caller can self-confirm the token actually
    # landed: the iPhone app checks the mirror (ios) path is wired before
    # showing its Notifications row green. See _push_status_fields.
    return ctx.signed_json({"ok": True, **_push_status_fields(ctx, store, companion)})


def _caller_is_iphone(ctx: _OpContext) -> bool:
    """Whether the signer is an iPhone entry in the widget secret store."""
    secrets = ctx.domain_data.widget_secret_store
    return secrets is not None and is_iphone_entry(secrets.get(ctx.watch_id))


def _entry_platform(entry: Any, kind: str) -> str:
    """A secret store entry's platform (`device_platform.resolve_platform`),
    or the Apple one of ``kind`` for no entry."""
    if entry is None:
        return default_platform(kind)
    return resolve_platform(getattr(entry, "device_kind", kind), getattr(entry, "platform", None))


def _caller_runs_android(ctx: _OpContext) -> bool:
    """Whether the signer is an Android phone or a Wear OS watch. Only for
    the words of a refusal; every rule reads the kind."""
    secrets = getattr(ctx.domain_data, "widget_secret_store", None)
    entry = secrets.get(ctx.watch_id) if secrets is not None else None
    return entry is not None and getattr(entry, "platform", None) in FCM_PLATFORMS


def _caller_is_ipad(ctx: _OpContext) -> bool:
    """Whether the signer is an iPad that said so. Only for words."""
    secrets = getattr(ctx.domain_data, "widget_secret_store", None)
    return secrets is not None and is_ipad_entry(secrets.get(ctx.watch_id))


def _phone_noun(ctx: _OpContext) -> str:
    """The phone in a refusal's words: "iPhone" to an Apple device, as it
    always was, "iPad" to an iPad and "phone" to an Android one."""
    if _caller_is_ipad(ctx):
        return "iPad"
    return "phone" if _caller_runs_android(ctx) else "iPhone"


def _a_phone(ctx: _OpContext) -> str:
    """`_phone_noun` with its article: "an iPhone", "an iPad" or "a phone"."""
    noun = _phone_noun(ctx)
    return f"a {noun}" if noun == "phone" else f"an {noun}"


def _push_status_fields(
    ctx: _OpContext, store: Any, companion: str | None
) -> dict[str, Any]:
    """The push fields of the notifications_register and _status replies.

    * An iPhone that names no watch (step 6, ``push_paired_by_user``): its
      own ``platforms``, ``watches`` (how many watches' Fast alerts reach
      it: its user's watches, see `phone_watch_ids`) and ``fast_watches``
      (how many of them use "mirror").
    * An older app naming its companion watch: that watch's ``platforms``
      plus "ios" when the caller holds an iOS token (it now lives under the
      phone), and the watch's ``delivery_mode``, so the old rows stay green.
    * Anything else (a watch): its own ``platforms`` and ``delivery_mode``.

    Platform names only, never tokens.
    """
    own = set(store.get_entries(ctx.watch_id))
    if companion is not None:
        platforms = set(store.get_entries(companion))
        if PLATFORM_IOS in own:
            platforms.add(PLATFORM_IOS)
        return {
            "platforms": sorted(platforms),
            "delivery_mode": store.get_watch_metadata(
                companion, "delivery_mode", DELIVERY_MODE_MIRROR
            ),
        }
    if _caller_is_iphone(ctx):
        entries = ctx.domain_data.widget_secret_store.all_entries
        # Only the watches this phone can bring an alert to: an iPhone an
        # Apple Watch's, an Android phone a Wear OS watch's. In a home of
        # Apple devices that is every watch of the phone's user, as it always
        # was (`phone_family_watch_ids`).
        watch_ids = phone_family_watch_ids(entries, ctx.watch_id)
        modes = store.delivery_modes()
        return {
            "platforms": sorted(own),
            "watches": len(watch_ids),
            "fast_watches": sum(
                1
                for watch_id in watch_ids
                if modes.get(watch_id, DELIVERY_MODE_MIRROR) == DELIVERY_MODE_MIRROR
            ),
        }
    return {
        "platforms": sorted(own),
        "delivery_mode": store.get_watch_metadata(
            ctx.watch_id, "delivery_mode", DELIVERY_MODE_MIRROR
        ),
    }


async def _op_notifications_status(ctx: _OpContext) -> Response:
    """Report which push platforms are registered, for the caller's rows.

    Lets the iPhone app verify the mirror (``ios``) token actually landed in HA
    before claiming notifications are fully set up. Since step 6 an iPhone
    that names no watch reads its own platforms and how many of its user's
    watches use Fast; an older app naming ``companion_watch_id`` reads that
    watch, with "ios" added when the caller holds one. The companion is still
    checked (a 403 for a watch the caller does not own). See
    ``_push_status_fields`` for the reply. Returns only platform *names*
    (never tokens), so this is strictly less sensitive than the register write.
    """
    store = ctx.domain_data.notification_store
    if store is None:
        return ctx.signed_json(
            {"ok": False, "error": "notifications unavailable"}, status=503
        )

    target_watch_id, denied = _resolve_companion_target(ctx)
    if denied is not None:
        return denied
    companion = target_watch_id if target_watch_id != ctx.watch_id else None
    return ctx.signed_json({"ok": True, **_push_status_fields(ctx, store, companion)})


async def _op_send_test_notification(ctx: _OpContext) -> Response:
    """Send a *real* camera notification back to the requesting device.

    Powers the iPhone app's test notification. It fires an actual push through
    the same pipeline a doorbell event would use (real snapshot capture with
    the camera's saved crop, real token-authed ``snapshot_url``, real relay
    delivery), so what arrives is exactly what a live notification would look
    like.

    Body: {"camera": "camera.x", "title"?, "message"?, "companion_watch_id"?}.
    An iPhone caller that names no watch is routed as a real alert to its
    user's watches of its own family (an Android phone's Wear OS watches, an
    iPhone's Apple Watches), or to itself alone when there is none here. An
    older app's ``companion_watch_id`` (checked as for the other push ops)
    targets that watch, and a watch caller targets itself. Mirror delivery
    lands on the iPhone and watchOS mirrors it to the wrist when the phone is
    locked. Returns {"ok": bool, ...}; ``ok:false`` with
    ``reason:"no_push_token"`` when nothing the targets lead to holds a token.
    """
    store = ctx.domain_data.notification_store
    if store is None:
        return ctx.signed_json(
            {"ok": False, "error": "notifications unavailable"}, status=503
        )

    # Camera is OPTIONAL. When present, the test push includes a real snapshot,
    # framed with the camera's saved crop. When absent, it's a
    # plain test push — used by the app's advanced setup check to verify the
    # end-to-end notification pipeline without needing a camera entity.
    camera = ctx.payload.get("camera")
    if camera is not None and (
        not isinstance(camera, str) or not camera.startswith("camera.")
    ):
        return Response(status=400, text="camera must be a camera.* entity id")
    image_source = camera if isinstance(camera, str) and camera.startswith("camera.") else None

    target_watch_id, denied = _resolve_companion_target(ctx)
    if denied is not None:
        return denied

    # Step 6: an iPhone that names no watch is routed as a real alert to its
    # user's watches (so it lands wherever a real one would), or to itself
    # alone when its user has no watch here. An older app naming its
    # companion, and a watch testing itself, target that one watch as before.
    # A phone's watches are those of its own family, as its push rows count
    # them (`_push_status_fields`): a Wear watch's alert goes through the
    # Android phone and an Apple Watch's through the iPhone, so without this
    # an Android phone's test would also land on its user's iPhone, and the
    # other way round. An Android phone whose user has only Apple Watches
    # tests itself.
    secrets = ctx.domain_data.widget_secret_store.all_entries
    targets = [target_watch_id]
    if target_watch_id == ctx.watch_id and _caller_is_iphone(ctx):
        targets = phone_family_watch_ids(secrets, ctx.watch_id) or [ctx.watch_id]
    if not resolve_push_routes(
        secrets, store.all_entries, store.delivery_modes(), targets
    ):
        return ctx.signed_json({"ok": False, "reason": "no_push_token"})

    title = ctx.payload.get("title")
    if not isinstance(title, str) or not title:
        title = "Test notification"
    message = ctx.payload.get("message")
    if not isinstance(message, str) or not message:
        message = "Your HouseLit setup is working." if image_source is None else "Camera snapshot framing test"

    # Optional sample action buttons. The advanced setup check sends a few
    # self-contained demo entities (entity_id + state + friendly_name +
    # attributes already supplied by the app) so the test push arrives with the
    # full interactive WA_ACTIONS UI — buttons and all — exactly like a real
    # notification. These IDs are fakes that won't exist in this HA, so we pass
    # them straight through without state enrichment (the watch/extension renders
    # from the supplied fields). Cap at 4 (matches the watch/extension row limit).
    actions_raw = ctx.payload.get("actions")
    enriched_actions = None
    if isinstance(actions_raw, list):
        action_dicts = [a for a in actions_raw if isinstance(a, dict)][:4]
        if action_dicts:
            enriched_actions = action_dicts

    # Lazy import: _deliver_push lives in the package __init__, importing it at
    # module load would be circular (this module is imported during setup).
    from . import _deliver_push

    try:
        result = await _deliver_push(
            ctx.hass,
            ctx.domain_data,
            title=title,
            message=message,
            image_source=image_source,
            enriched_actions=enriched_actions,
            target_watch_ids=targets,
        )
    except HomeAssistantError as err:
        return ctx.signed_json({"ok": False, "reason": str(err)})

    sent = result.get("sent", 0)
    return ctx.signed_json({"ok": sent > 0, "sent": sent})


# The key the phone apps route on (`RemotePushRouter.openProKey` on the
# iPhone, `PushMessage.OPEN_PRO_KEY` on Android): a tap on an alert that holds
# it opens the app's Pro screen.
_OPEN_PRO_PUSH_KEY = "wa_open_pro"


async def _op_pro_open_on_phone(ctx: _OpContext) -> Response:
    """Ask the watch's phone to show Pro, from the watch's Pro screen.

    The phone and the watch never talk to each other, and no watch app can
    bring a phone app to the front. So this sends the phones of the watch's
    Home Assistant user an alert, and a tap on it opens the app's Pro screen.
    With the app open, the app shows Pro at once and no banner.

    Pro is bought in each store, so the phones are those of the watch's own
    family (`watch_phone_ids`, `mirror_platform`): an Apple Watch asks the
    user's iPhones over APNs, a Wear OS watch the user's Android phones over
    FCM, where `wa_open_pro` rides in the data like every other key. An
    Android phone of an Apple Watch's user is never asked, since a Play
    purchase does not unlock an Apple Watch, nor the other way round.

    Returns {"ok": bool, ...}; ``ok:false`` with ``reason:"no_phone"`` when the
    user has no phone of the watch's family here with a push token, and
    ``reason:"not_a_watch"`` for a phone caller. The watch says what to do by
    hand in those cases.
    """
    store = ctx.domain_data.notification_store
    if store is None:
        return ctx.signed_json(
            {"ok": False, "error": "notifications unavailable"}, status=503
        )
    if _caller_is_iphone(ctx):
        return ctx.signed_json({"ok": False, "reason": "not_a_watch"})

    # The watch's own id is in this list when an old app left an iOS token under
    # it. As a target it could route back to the watch, so it is left out.
    secrets = ctx.domain_data.widget_secret_store.all_entries
    phones = [
        phone_id
        for phone_id in watch_phone_ids(secrets, store.all_entries, ctx.watch_id)
        if phone_id != ctx.watch_id
    ]
    # The iPhone beside the watch, not the iPad on the wall. An iPad is asked
    # only when it is all there is.
    phones = [p for p in phones if not is_ipad_entry(secrets.get(p))] or phones
    if not phones:
        return ctx.signed_json({"ok": False, "reason": "no_phone"})

    # Lazy import: see `_op_send_test_notification`.
    from . import _deliver_push

    try:
        result = await _deliver_push(
            ctx.hass,
            ctx.domain_data,
            title="Get Pro",
            message="Tap to open HouseLit Pro.",
            extra_data={_OPEN_PRO_PUSH_KEY: True},
            target_watch_ids=phones,
        )
    except HomeAssistantError as err:
        return ctx.signed_json({"ok": False, "reason": str(err)})

    sent = result.get("sent", 0)
    return ctx.signed_json({"ok": sent > 0, "sent": sent})


async def _op_audio_upload(ctx: _OpContext) -> Response:
    """Receive an audio clip for broadcast.

    The HMAC-signed body is the raw audio bytes — there's no JSON wrapper. The
    server saves the file under /config/www/wrist_assistant/ under a random
    name (that folder is served without authentication, see `audio_upload`)
    and returns the URL the media player can pull.
    """
    audio = ctx.body
    if len(audio) > MAX_UPLOAD_SIZE:
        return Response(status=413, text="File too large")
    if not audio:
        return Response(status=400, text="Empty body")

    # Background cleanup of stale files; the timer in __init__ covers the gap
    # after the last upload.
    ctx.hass.async_create_task(async_cleanup_clips(ctx.hass))

    filename, local_url = await async_save_clip(ctx.hass, audio)
    return ctx.signed_json(
        {"ok": True, "url": local_url, "filename": filename, "size": len(audio)}
    )


async def _op_camera_batch(ctx: _OpContext) -> Response:
    """Parallel snapshot fetch for multiple cameras (returns base64 in JSON)."""
    cameras = ctx.payload.get("cameras")
    if not isinstance(cameras, list) or not cameras:
        return Response(status=400, text="cameras array required")

    cameras = cameras[:MAX_BATCH_CAMERAS]

    async def _fetch_one(spec: Any) -> dict | None:
        # An entry that is not an object (a bare string, null, a number) names
        # no camera, so it is skipped like an entry with a bad entity_id rather
        # than failing the whole batch.
        if not isinstance(spec, dict):
            return None
        entity_id = spec.get("entity_id")
        if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
            return None
        width = _bound_int(spec.get("width"), DEFAULT_WIDTH, MIN_WIDTH, MAX_WIDTH)
        quality = _bound_int(spec.get("quality"), DEFAULT_QUALITY, MIN_QUALITY, MAX_QUALITY)
        viewport = _parse_stream_viewport(spec.get("viewport"))

        try:
            image = await async_get_image(ctx.hass, entity_id, timeout=5)
            if image is None or image.content is None:
                return {"entity_id": entity_id, "data": None, "size": 0}
            processed, _, _ = await ctx.hass.async_add_executor_job(
                _process_frame, image.content, viewport, width, quality
            )
            b64 = base64.b64encode(processed).decode("ascii")
            return {"entity_id": entity_id, "data": b64, "size": len(processed)}
        except (HomeAssistantError, Exception):  # noqa: BLE001
            _LOGGER.debug("Batch snapshot failed for %s", entity_id, exc_info=True)
            return {"entity_id": entity_id, "data": None, "size": 0}

    results = await asyncio.gather(*[_fetch_one(spec) for spec in cameras])
    snapshots = [r for r in results if r is not None]
    return ctx.signed_json({"snapshots": snapshots})


async def _op_entity_image(ctx: _OpContext) -> Response:
    """Return the rendered image bytes for an `image.*` entity.

    Used by the watch to render `image.*` controls without a bearer token.
    Body: {"entity_id": "image.X"}

    Falls back to an entity_picture attribute fetch only for relative
    `/local/...` paths — external URLs aren't fetched server-side because
    that would unbounded-amplify watch traffic against arbitrary hosts.
    """
    entity_id = ctx.payload.get("entity_id")
    if not isinstance(entity_id, str) or not entity_id:
        return Response(status=400, text="entity_id required")

    if not entity_id.startswith("image."):
        return Response(status=400, text="entity_id must be image.*")

    try:
        from homeassistant.components.image import async_get_image as _img_get
    except ImportError:
        return Response(status=501, text="image domain not available")

    try:
        image = await _img_get(ctx.hass, entity_id, timeout=10)
    except HomeAssistantError as err:
        _LOGGER.debug("entity_image: %s failed: %s", entity_id, err)
        return Response(status=503, text="Image unavailable")
    if image is None or image.content is None:
        return Response(status=503, text="No image available")

    return ctx.signed_bytes(
        image.content,
        content_type=image.content_type or "image/jpeg",
    )


async def _op_entity_picture(ctx: _OpContext) -> Response:
    """Return the `entity_picture` bytes for any entity that carries one.

    A person's profile photo, a media player's cover art, a weather icon: they
    are all the same attribute, and it is a path on this HA instance (e.g.
    `/api/image/serve/<id>/512x512` for a UI-uploaded photo, `/local/...` for a
    static file, `/api/media_player_proxy/...` for cover art). We fetch it
    server-side over the instance's own URL and sign the bytes, so neither the
    watch nor the widget needs a bearer token, the same trust model as
    `entity_image`.

    Only relative paths are fetched. An absolute `http(s)://` entity_picture
    (a gravatar, or Spotify's art) is refused rather than proxied, so this op
    can't be turned into an open relay against arbitrary hosts. That refusal is
    a signed 400 carrying `reason: "external"`, which is what lets the caller
    tell "hosted somewhere else" apart from "the fetch failed".

    Registered twice: as `entity_picture`, and as `person_picture`, the name it
    was born under and the one the watch app's person tiles still send.
    Body: {"entity_id": "<any entity id>"}
    """
    entity_id = ctx.payload.get("entity_id")
    if not isinstance(entity_id, str) or not entity_id:
        return Response(status=400, text="entity_id required")

    state = ctx.hass.states.get(entity_id)
    if state is None:
        return Response(status=404, text="Unknown entity")

    picture = state.attributes.get("entity_picture")
    if not isinstance(picture, str) or not picture:
        return Response(status=404, text="No entity_picture")

    # Only fetch paths on this instance. Reject absolute/external URLs and any
    # non-path value (e.g. a `data:` URI) — see the anti-amplification note above.
    if "://" in picture or not picture.startswith("/"):
        return ctx.signed_json({"ok": False, "reason": "external"}, status=400)

    import aiohttp
    from homeassistant.helpers.aiohttp_client import async_get_clientsession
    from homeassistant.helpers.network import NoURLAvailableError, get_url

    try:
        base = get_url(ctx.hass, prefer_external=False)
    except NoURLAvailableError:
        return Response(status=503, text="No reachable HA URL")

    session = async_get_clientsession(ctx.hass)
    try:
        async with session.get(
            base + picture, timeout=aiohttp.ClientTimeout(total=10)
        ) as resp:
            if resp.status != 200:
                _LOGGER.debug(
                    "entity_picture: %s -> HTTP %s", entity_id, resp.status
                )
                return Response(status=503, text="Picture unavailable")
            data = await resp.read()
            content_type = resp.headers.get("Content-Type", "image/jpeg")
    except (TimeoutError, aiohttp.ClientError) as err:
        _LOGGER.debug("entity_picture: %s fetch failed: %s", entity_id, err)
        return Response(status=503, text="Picture fetch failed")

    if not data:
        return Response(status=503, text="Empty picture")

    # A 1500 px album cover would blow the widget's 100 KB per-image budget on
    # its way to the watch, so anything over that budget goes through the same
    # crop-free downscale a complication snapshot gets. Under it the bytes are
    # passed through untouched: re-encoding a small avatar would only flatten
    # its transparency onto black and cost a JPEG generation for nothing.
    if len(data) > SNAPSHOT_MAX_BYTES:
        try:
            processed = await ctx.hass.async_add_executor_job(
                _process_snapshot,
                data,
                ViewportState(),
                SNAPSHOT_MAX_WIDTH,
                SNAPSHOT_MAX_HEIGHT,
                SNAPSHOT_DEFAULT_QUALITY,
                SNAPSHOT_MAX_BYTES,
            )
        except Exception as err:  # noqa: BLE001 (a picture Pillow cannot read)
            _LOGGER.debug("entity_picture: %s downscale failed: %s", entity_id, err)
            processed = None
        if processed is None:
            return Response(status=503, text="Picture exceeds size budget")
        data = processed
        content_type = "image/jpeg"

    return ctx.signed_bytes(data, content_type=content_type or "image/jpeg")


async def _op_camera_devices(ctx: _OpContext) -> Response:
    """Camera devices grouped by physical device."""
    devices = build_camera_device_groups(ctx.hass)
    return ctx.signed_json({"devices": devices})


# ── camera framing ops, kept for app 3.0.x ───────────────────────────────
#
# Kept for app 3.0.x: its iPhone Camera Framing screen and Camera Settings
# still call these, and the integration ships weeks before the app that
# drops them. Camera framing lives in the panel now (`camera_framing_ws`),
# over the same stores, so a crop saved from either place is the one alerts
# use. Same request and reply shapes as v3.0.0. Remove them once no 3.0.x
# app is left.

# The most camera ids one framing write takes. A phone sends the variants of
# one camera, a handful; this only stops a paired device filling the store.
_LEGACY_FRAMING_MAX_IDS = 64


def _legacy_camera_ids(payload: dict[str, Any]) -> list[str]:
    """Camera ids from `entity_ids` (a list) or `entity_id` (one), de-duplicated."""
    raw = payload.get("entity_ids")
    if isinstance(raw, list):
        ids = [e for e in raw if isinstance(e, str) and e.startswith("camera.")]
    else:
        single = payload.get("entity_id")
        ids = [single] if isinstance(single, str) and single.startswith("camera.") else []
    return list(dict.fromkeys(ids))


def _legacy_camera_ids_refusal(entity_ids: list[str]) -> Response | None:
    if not entity_ids:
        return Response(status=400, text="entity_id(s) required and must be cameras")
    if len(entity_ids) > _LEGACY_FRAMING_MAX_IDS:
        return Response(status=400, text="too many entity_ids")
    return None


async def _op_set_snapshot_crop(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x. Save a camera's alert framing to each of its variants.

    Body: {"entity_ids": [...] | "entity_id", "viewport": {x, y, w|width,
    h|height}, "open_zoomed"?: bool}. A full frame clears the crop. Each id's
    cached aspect is dropped so the next alert measures the new shape.
    Reply: {"ok": true, "count": n}.
    """
    entity_ids = _legacy_camera_ids(ctx.payload)
    refusal = _legacy_camera_ids_refusal(entity_ids)
    if refusal is not None:
        return refusal
    viewport = _parse_stream_viewport(ctx.payload.get("viewport"))
    raw_open_zoomed = ctx.payload.get("open_zoomed")
    open_zoomed = raw_open_zoomed if isinstance(raw_open_zoomed, bool) else None
    crop_store = ctx.domain_data.snapshot_crop_store
    aspect_store = ctx.domain_data.snapshot_aspect_store
    for entity_id in entity_ids:
        crop_store.set(entity_id, viewport)
        # After set(), so the crop exists for the store's "true only with a
        # crop" rule. Left alone when not sent (3.0.x never sends it).
        if open_zoomed is not None:
            crop_store.set_open_zoomed(entity_id, open_zoomed)
        aspect_store.delete(entity_id)
    return ctx.signed_json({"ok": True, "count": len(entity_ids)})


async def _op_get_snapshot_crop(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x. A camera's saved crop.

    Body: {"entity_id": "camera.x"}.
    Reply: {"viewport": {x, y, w, h} | null, "open_zoomed": bool}, null for
    the full frame.
    """
    entity_id = ctx.payload.get("entity_id")
    if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
        return Response(status=400, text="entity_id required and must be a camera")
    store = ctx.domain_data.snapshot_crop_store
    crop = store.get(entity_id)
    viewport = (
        {"x": crop.x, "y": crop.y, "w": crop.w, "h": crop.h} if crop is not None else None
    )
    return ctx.signed_json(
        {"viewport": viewport, "open_zoomed": store.get_open_zoomed(entity_id)}
    )


async def _op_snapshot_crops_status(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x. Which of the named cameras have a saved crop.

    Body: {"entity_ids": [...]}. Reply: {"framed": [...]}, in the order asked.
    """
    raw = ctx.payload.get("entity_ids")
    ids = [e for e in raw if isinstance(e, str)] if isinstance(raw, list) else []
    store = ctx.domain_data.snapshot_crop_store
    return ctx.signed_json({"framed": [e for e in ids if store.get(e) is not None]})


async def _op_set_stream_entity(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x. Save or clear the live stream a tapped alert opens.

    Body: {"entity_ids": [...] | "entity_id", "stream_entity"?: "camera.y"}.
    A missing, null or non-camera `stream_entity` clears the override (3.0.x
    leaves it out to go back to auto). Reply: {"ok": true, "count": n}.
    """
    entity_ids = _legacy_camera_ids(ctx.payload)
    refusal = _legacy_camera_ids_refusal(entity_ids)
    if refusal is not None:
        return refusal
    raw = ctx.payload.get("stream_entity")
    stream_entity = raw if isinstance(raw, str) and raw.startswith("camera.") else None
    store = ctx.domain_data.snapshot_stream_store
    for entity_id in entity_ids:
        if stream_entity:
            store.set(entity_id, stream_entity)
        else:
            store.delete(entity_id)
    return ctx.signed_json({"ok": True, "count": len(entity_ids)})


async def _op_get_stream_entity(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x. A camera's live stream override and the auto pick.

    Body: {"entity_id": "camera.x"}.
    Reply: {"override": "camera.y" | null, "auto": "camera.z" | null}.
    """
    entity_id = ctx.payload.get("entity_id")
    if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
        return Response(status=400, text="entity_id required and must be a camera")
    return ctx.signed_json(
        {
            "override": ctx.domain_data.snapshot_stream_store.get(entity_id),
            "auto": resolve_stream_sibling(ctx.hass, entity_id),
        }
    )


async def _op_get_snapshot_concurrency(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x. How many cameras a batch snapshot stream grabs at
    once, 0 for unlimited. Reply: {"concurrency": n}."""
    store = ctx.domain_data.batch_snapshot_settings_store
    return ctx.signed_json({"concurrency": store.concurrency})


async def _op_set_snapshot_concurrency(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x. Set the batch snapshot concurrency for the home.

    Body: {"concurrency": n}, clamped to 0 (unlimited) through
    MAX_BATCH_SNAPSHOT_CONCURRENCY; anything not a number is 0.
    Reply: {"ok": true, "concurrency": stored}, the clamped value.

    The value applies to the next stream and is saved to disk at once, so a
    reload right after leaves nothing pending.
    """
    store = ctx.domain_data.batch_snapshot_settings_store
    value = await store.async_set_concurrency(ctx.payload.get("concurrency"))
    return ctx.signed_json({"ok": True, "concurrency": value})


async def _op_watch_secret_status(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x: whether a watch's key is registered here.

    The 3.0.x iPhone fills its "Watch Integration Key" row with it, for a
    home where it holds no copy of the watch's key. An iPhone signs as itself
    and names its watch with ``companion_watch_id`` (``notifications_status``
    targets the same way). The reply is a boolean, never the key.
    Reply: {"ok": true, "registered": <bool>}
    """
    store = ctx.domain_data.widget_secret_store
    target_watch_id, denied = _resolve_companion_target(ctx)
    if denied is not None:
        return denied
    return ctx.signed_json({"ok": True, "registered": store.get(target_watch_id) is not None})


async def _op_webhook_provision(ctx: _OpContext) -> Response:
    """Kept for app 3.0.x: Wrist Webhooks were retired (cb37c003).

    3.0.x turns an unknown op into "the integration doesn't support webhooks
    yet, update it", which is wrong now. This refusal reads there as "Webhook
    setup failed: Wrist Webhooks were retired". The feature was Debug builds
    only in 3.0.1, so no shipped app reaches it.
    """
    return ctx.signed_json(
        {"ok": False, "error": "Webhooks were retired"}, status=410
    )


# ── camera stream lifecycle ──────────────────────────────────────────────


def _parse_stream_viewport(raw: Any) -> ViewportState:
    """Parse a viewport mapping from JSON. Accepts both `width`/`height`
    (Swift JSON convention) and `w`/`h` (dataclass shape).

    Every field is clamped to the unit square (width and height to at least
    0.01), and a missing, malformed or NaN field takes its full-frame default,
    so the crop's int() conversions never see NaN or infinity. Shared by
    snapshot, camera_batch, stream_open and snapshots_open.
    """
    if not isinstance(raw, dict):
        return ViewportState()
    return ViewportState(
        x=_bound_float(raw.get("x"), 0.0, 0.0, 1.0),
        y=_bound_float(raw.get("y"), 0.0, 0.0, 1.0),
        w=_bound_float(raw.get("width", raw.get("w")), 1.0, 0.01, 1.0),
        h=_bound_float(raw.get("height", raw.get("h")), 1.0, 0.01, 1.0),
    )


def _bound_int(value: Any, default: int, lo: int, hi: int) -> int:
    # int() of an infinite float raises OverflowError, of NaN ValueError.
    try:
        v = int(value) if value is not None else default
    except (TypeError, ValueError, OverflowError):
        v = default
    return max(lo, min(hi, v))


def _bound_float(value: Any, default: float, lo: float, hi: float) -> float:
    # float() of an integer too large for a float raises OverflowError, and
    # NaN ("nan" parses) would slip through min/max, so both take the default.
    # Infinity and huge numbers clamp to the nearest bound like any other.
    try:
        v = float(value) if value is not None else default
    except (TypeError, ValueError, OverflowError):
        v = default
    if math.isnan(v):
        v = default
    return max(lo, min(hi, v))


async def _op_stream_open(ctx: _OpContext) -> Response:
    """Mint a single-use token bound to a camera stream session.

    Body shape:
        {
          "entity_id": "camera.front",
          "width": 400, "quality": 75, "fps": 2.0,
          "viewport": {"x": ..., "y": ..., "w"|"width": ..., "h"|"height": ...},
          "apply_saved_crop": true
        }

    `apply_saved_crop` (used by the notification live stream) falls back to the
    camera's saved Camera Framing crop when no explicit `viewport` is given,
    so the live view matches the framed snapshot.

    Response carries a relative URL the watch should fetch immediately; the
    URL is good for one connection and expires ~30 s after issue. It also
    includes the camera's `saved_crop` (or null) and `open_zoomed` flag so the
    in-app full-screen view can start pre-zoomed to the framed region.
    """
    entity_id = ctx.payload.get("entity_id")
    if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
        return Response(status=400, text="entity_id required and must be a camera")

    state = ctx.hass.states.get(entity_id)
    if state is None:
        return Response(status=404, text="Camera entity not found")

    width = _bound_int(ctx.payload.get("width"), DEFAULT_WIDTH, MIN_WIDTH, MAX_WIDTH)
    quality = _bound_int(
        ctx.payload.get("quality"), DEFAULT_QUALITY, MIN_QUALITY, MAX_QUALITY
    )
    fps = _bound_float(ctx.payload.get("fps"), DEFAULT_FPS, MIN_FPS, MAX_FPS)
    raw_viewport = ctx.payload.get("viewport")
    viewport = _parse_stream_viewport(raw_viewport)
    crop_store = ctx.domain_data.snapshot_crop_store
    stored_crop = crop_store.get(entity_id)
    # Honor the user's saved per-camera framing (iOS app → Camera Framing) for
    # streams that opt in. The notification live stream sets apply_saved_crop so
    # it matches the framed snapshot; the in-app full-screen view sends neither a
    # viewport nor the flag, so it stays full-frame (it seeds a *client-side*
    # zoom from `saved_crop` below instead, which stays zoomable). Only falls
    # back when the client gave no explicit viewport. Mirrors
    # capture_notification_snapshot.
    if not isinstance(raw_viewport, dict) and ctx.payload.get("apply_saved_crop"):
        if stored_crop is not None:
            viewport = stored_crop

    token, expires_at = ctx.domain_data.stream_token_store.mint(
        watch_id=ctx.watch_id,
        entity_id=entity_id,
        width=width,
        quality=quality,
        fps=fps,
        viewport=viewport,
        ttl_seconds=WA_STREAM_TOKEN_TTL_SECONDS,
    )

    # Surface the saved crop + open-zoomed flag so the in-app full-screen view
    # can start pre-zoomed to the framed region without a second round-trip. The
    # stream itself stays full-frame (no viewport sent), so the Crown can zoom
    # back out. Older watch apps ignore these extra fields.
    saved_crop = (
        {"x": stored_crop.x, "y": stored_crop.y, "w": stored_crop.w, "h": stored_crop.h}
        if stored_crop is not None
        else None
    )

    return ctx.signed_json(
        {
            "ok": True,
            "token": token,
            "stream_url": f"/api/wrist_assistant/v2/stream/{token}",
            "expires_at": int(expires_at),
            "fps": fps,
            "saved_crop": saved_crop,
            "open_zoomed": crop_store.get_open_zoomed(entity_id),
        }
    )


async def _op_snapshots_open(ctx: _OpContext) -> Response:
    """Mint a single-use token for a progressive batch-snapshot stream.

    Body:
        { "cameras": [ {"entity_id": "camera.x", "width": 220,
                        "max_height": 140}, ... ],
          "quality": 75 }

    `max_height` is optional and bounds the other side of the box the image is
    fitted into. Left out, the box stays square (`width` on both sides), which
    is what every caller before it asked for and what the watch's camera tiles
    still want.

    Returns a relative URL the watch fetches immediately; the multipart stream
    flushes each camera's JPEG as it's ready. See run_batch_snapshot_stream.
    """
    raw = ctx.payload.get("cameras")
    if not isinstance(raw, list) or not raw:
        return Response(status=400, text="cameras array required")

    quality = _bound_int(
        ctx.payload.get("quality"), SNAPSHOT_DEFAULT_QUALITY, MIN_QUALITY, MAX_QUALITY
    )

    cameras: list[tuple[str, int, int]] = []
    seen: set[str] = set()
    for spec in raw[:MAX_BATCH_SNAPSHOT_CAMERAS]:
        if not isinstance(spec, dict):
            continue
        entity_id = spec.get("entity_id")
        if (
            not isinstance(entity_id, str)
            or not entity_id.startswith("camera.")
            or entity_id in seen
            or ctx.hass.states.get(entity_id) is None
        ):
            continue
        # The bounding box lives next to the size constants in camera_stream,
        # which is also what lets it be checked without a Home Assistant.
        width, max_height = batch_snapshot_box(
            spec.get("width"), spec.get("max_height")
        )
        cameras.append((entity_id, width, max_height))
        seen.add(entity_id)

    if not cameras:
        return Response(status=400, text="no valid camera entities")

    token, expires_at = ctx.domain_data.batch_snapshot_token_store.mint(
        watch_id=ctx.watch_id,
        cameras=cameras,
        quality=quality,
        ttl_seconds=WA_STREAM_TOKEN_TTL_SECONDS,
    )

    return ctx.signed_json(
        {
            "ok": True,
            "token": token,
            "stream_url": f"/api/wrist_assistant/v2/snapshots/{token}",
            "expires_at": int(expires_at),
            "count": len(cameras),
        }
    )


async def _op_stream_update(ctx: _OpContext) -> Response:
    """Change params on an active stream session.

    Sessions are keyed by `(watch_id, entity_id)` on the stream coordinator.
    The watch_id is taken from the HMAC headers, not the body, so a confused
    client can't update another watch's session.
    """
    coordinator = ctx.domain_data.camera_stream_coordinator

    entity_id = ctx.payload.get("entity_id")
    if not isinstance(entity_id, str) or not entity_id:
        return Response(status=400, text="entity_id required")

    raw_viewport = ctx.payload.get("viewport")
    viewport: ViewportState | None = None
    if raw_viewport is not None:
        viewport = _parse_stream_viewport(raw_viewport)
    elif any(k in ctx.payload for k in ("x", "y", "w", "h")):
        # Back-compat: some callers may flatten the viewport into the body.
        viewport = _parse_stream_viewport(ctx.payload)

    width = (
        _bound_int(ctx.payload.get("width"), DEFAULT_WIDTH, MIN_WIDTH, MAX_WIDTH)
        if "width" in ctx.payload
        else None
    )
    quality = (
        _bound_int(
            ctx.payload.get("quality"), DEFAULT_QUALITY, MIN_QUALITY, MAX_QUALITY
        )
        if "quality" in ctx.payload
        else None
    )
    fps = (
        _bound_float(ctx.payload.get("fps"), DEFAULT_FPS, MIN_FPS, MAX_FPS)
        if "fps" in ctx.payload
        else None
    )

    # quality_level resolves through the camera device groups to produce a
    # source_entity_id override (sd vs hd substream). Empty string from the
    # client means "clear override".
    source_entity_override: object = _UNSET
    quality_level = ctx.payload.get("quality_level")
    if quality_level is not None:
        if quality_level in ("sd", "hd"):
            resolved = coordinator.resolve_quality_level(
                ctx.hass, entity_id, quality_level
            )
            if resolved:
                source_entity_override = resolved if resolved != entity_id else None
            else:
                source_entity_override = None
        else:
            return Response(
                status=400, text="quality_level must be 'sd' or 'hd'"
            )

    updated = coordinator.update_session(
        ctx.watch_id,
        entity_id,
        viewport=viewport,
        width=width,
        source_entity_id=source_entity_override,
        quality=quality,
        fps=fps,
    )
    if not updated:
        return ctx.signed_json(
            {"ok": False, "error": "no_active_stream"}, status=404
        )

    session = coordinator._sessions.get((ctx.watch_id, entity_id))
    body: dict[str, Any] = {"ok": True}
    if session is not None and session.source_width > 0:
        body["source_width"] = session.source_width
        body["source_height"] = session.source_height
    return ctx.signed_json(body)


async def _op_stream_close(ctx: _OpContext) -> Response:
    """Release a pending or unused stream token.

    Once the watch has connected to /v2/stream/<token>, the token is already
    consumed and `release` is a no-op — disconnecting the HTTP stream itself
    is what tears down the session via the coordinator's finally block.

    Body: `{"token": "..."}` (preferred) or `{"entity_id": "..."}` for forward
    compat with future cancellation flows.
    """
    token = ctx.payload.get("token")
    released = False
    if isinstance(token, str) and token:
        released = ctx.domain_data.stream_token_store.release(token)
    return ctx.signed_json({"ok": True, "released": released})


# ── camera WebRTC signaling (the iPhone's live tiles, camera_webrtc.py) ──


def _webrtc_sessions(ctx: _OpContext) -> CameraWebRTCSessions | None:
    return ctx.domain_data.webrtc_sessions


async def _op_webrtc_cameras(ctx: _OpContext) -> Response:
    """Which cameras can play WebRTC, and what each one plays.

    Body: `{"entity_ids": ["camera.x", ...], "quality_level": "sd"|"hd"}`.
    `quality_level` picks a device's sub or main stream the way
    `stream_update` does; left out, each camera plays itself.

    Reply: `{"cameras": {"camera.x": {"webrtc": bool, "source":
    "camera.x_sub", "client": {...}}}}`. `client` is the source camera's
    WebRTC client configuration as the frontend gets it (ICE servers and any
    data channel), present only when `webrtc` is true.
    """
    raw = ctx.payload.get("entity_ids")
    if not isinstance(raw, list) or not raw:
        return Response(status=400, text="entity_ids array required")
    quality_level = ctx.payload.get("quality_level")
    if quality_level is not None and quality_level not in ("sd", "hd"):
        return Response(status=400, text="quality_level must be 'sd' or 'hd'")

    available = _webrtc_sessions(ctx) is not None
    coordinator = ctx.domain_data.camera_stream_coordinator
    cameras: dict[str, Any] = {}
    for entity_id in raw[:MAX_WEBRTC_CAMERAS_PER_CALL]:
        if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
            continue
        source = entity_id
        if quality_level is not None:
            source = (
                coordinator.resolve_quality_level(ctx.hass, entity_id, quality_level)
                or entity_id
            )
        entry: dict[str, Any] = {"webrtc": False, "source": source}
        if available:
            try:
                camera = get_webrtc_camera(ctx.hass, source)
            except HomeAssistantError:
                camera = None
            if camera is not None and camera_supports_webrtc(camera):
                entry["webrtc"] = True
                entry["client"] = webrtc_client_configuration(camera)
        cameras[entity_id] = entry
    return ctx.signed_json({"ok": True, "cameras": cameras})


async def _op_webrtc_offer(ctx: _OpContext) -> Response:
    """Hand the phone's WebRTC offer to a camera and return its answer.

    Body: `{"entity_id": "camera.x", "offer": "<sdp>"}`. The entity is the
    `source` webrtc_cameras named. Reply: `{"ok": true, "session_id",
    "answer", "candidates": [...]}`, or `{"ok": false, "error": code,
    "message"}` when the camera cannot play WebRTC (`unsupported`) or the
    exchange failed (`offer_failed`, `timeout`, or the provider's own code).
    """
    sessions = _webrtc_sessions(ctx)
    if sessions is None:
        return ctx.signed_json(
            {"ok": False, "error": "unsupported", "message": "No WebRTC on this Home Assistant"}
        )
    entity_id = ctx.payload.get("entity_id")
    offer = ctx.payload.get("offer")
    if not isinstance(entity_id, str) or not entity_id.startswith("camera."):
        return Response(status=400, text="entity_id required and must be a camera")
    if not isinstance(offer, str) or not offer or len(offer) > MAX_WEBRTC_OFFER_BYTES:
        return Response(status=400, text="offer required")
    if ctx.hass.states.get(entity_id) is None:
        return Response(status=404, text="Camera entity not found")

    try:
        camera = get_webrtc_camera(ctx.hass, entity_id)
    except HomeAssistantError as err:
        return ctx.signed_json({"ok": False, "error": "offer_failed", "message": str(err)})
    if not camera_supports_webrtc(camera):
        return ctx.signed_json(
            {"ok": False, "error": "unsupported", "message": "Camera does not support WebRTC"}
        )

    try:
        result = await sessions.async_offer(ctx.watch_id, entity_id, camera, offer)
    except WebRTCOfferError as err:
        _LOGGER.debug("WebRTC offer for %s failed: %s %s", entity_id, err.code, err.message)
        return ctx.signed_json({"ok": False, "error": err.code, "message": err.message})
    return ctx.signed_json({"ok": True, **result})


async def _op_webrtc_candidates(ctx: _OpContext) -> Response:
    """Swap candidates on a session still being set up.

    Body: `{"session_id", "candidates": [{"candidate", "sdpMid",
    "sdpMLineIndex"}, ...]}` (the list may be empty: the call then only
    collects the server's). Reply: `{"ok": true, "candidates": [...]}`, with
    `error` and `message` when the camera has since reported a failure, or
    `{"ok": false, "error": "gone"}` for a session that no longer exists.
    """
    sessions = _webrtc_sessions(ctx)
    session_id = ctx.payload.get("session_id")
    candidates = ctx.payload.get("candidates") or []
    if not isinstance(session_id, str) or not isinstance(candidates, list):
        return Response(status=400, text="session_id and candidates required")
    result = (
        await sessions.async_candidates(ctx.watch_id, session_id, candidates)
        if sessions is not None
        else None
    )
    if result is None:
        return ctx.signed_json({"ok": False, "error": "gone"})
    return ctx.signed_json({"ok": True, **result})


async def _op_webrtc_keepalive(ctx: _OpContext) -> Response:
    """Keep the phone's sessions open. Body: `{"session_ids": [...]}`.
    Reply: `{"ok": true, "alive": [...]}`, the ones that still are."""
    sessions = _webrtc_sessions(ctx)
    raw = ctx.payload.get("session_ids")
    if not isinstance(raw, list):
        return Response(status=400, text="session_ids array required")
    alive = sessions.keepalive(ctx.watch_id, raw) if sessions is not None else []
    return ctx.signed_json({"ok": True, "alive": alive})


async def _op_webrtc_close(ctx: _OpContext) -> Response:
    """Close the phone's sessions. Body: `{"session_ids": [...]}`."""
    sessions = _webrtc_sessions(ctx)
    raw = ctx.payload.get("session_ids")
    if not isinstance(raw, list):
        return Response(status=400, text="session_ids array required")
    closed = sessions.close(ctx.watch_id, raw) if sessions is not None else 0
    return ctx.signed_json({"ok": True, "closed": closed})


async def _op_verify_identity(ctx: _OpContext) -> Response:
    """Mutual-HMAC identity probe used by the iOS app before sending a bearer.

    The iOS app calls this against the local URL it's about to send a bearer
    to. Because the request must HMAC-verify against a key registered with
    this HA instance, AND the response is signed with the same key, a wrong
    server at the same private IP (e.g. on a coffee-shop LAN with subnet
    collision) cannot produce a valid response. The signature is the identity
    proof — the body carries no other secret.
    """
    return ctx.signed_json({"ok": True, "ts": int(time.time())})


async def _op_update_metadata(ctx: _OpContext) -> Response:
    """HMAC-signed metadata refresh for an already-registered watch.

    Body: `{app_version?, app_build?, device_name?, screen_size?,
    model?, standard_settings?, platform?, form?}`. The first five are optional strings;
    omitted/empty fields are left unchanged. `model` is the machine ("Watch7,12"). `standard_settings` is an optional boolean: the
    watch says whether it runs only the standard settings. Anything else there
    is ignored.

    A device skips this op while what it reports has not changed. A reply with
    a body from the delta poll carries what is stored (`stored_metadata`), so a
    device can send this again when a restored backup or a new pair left the
    stored values behind.

    An `owner_iphone_id` in the body, which older apps still send, is
    ignored and the stored one kept. There is no owner phone any more, and a
    signer that could name one could name another person's iPhone and, while
    its own entry is bound to no user, be bound to that person's user
    through it. So this op never changes who a device runs as.

    This exists so a registered watch never needs the HA bearer token to keep
    its diagnostic sensors current. The bearer-authed `register_secret` path
    used to double as the metadata-update channel, which meant a watch holding
    a stale bearer (e.g. the non-active watch after a sign-out/in on the
    iPhone) fired a doomed authenticated request on every cold start — each
    one writing a "Login attempt failed" warning + persistent notification in
    HA and counting toward `ip_ban`'s threshold. HMAC failures stay inside
    this integration, so this path can never pollute HA's auth log.

    Identity comes from the validated HMAC (`ctx.watch_id`), so a watch can
    only update its own entry, and only metadata — never secret material.
    Watches newer than this integration get 400 "Unknown op" from the
    dispatch table and fall back to the bearer path themselves; watches too
    old to know this op simply keep using the bearer path.
    """

    def _clean(key: str) -> str | None:
        value = ctx.payload.get(key)
        if isinstance(value, str):
            stripped = value.strip()
            if stripped:
                return stripped
        return None

    fields = {
        key: _clean(key)
        for key in ("app_version", "app_build", "device_name", "screen_size", "model")
    }
    # The same cap, and the same refusal, as a pairing's fields get in
    # `validate_pair_fields`. These land in the secret store file, which is
    # rewritten on every save, and the name in the device registry, so a
    # signed refresh must not be a way around the limit pairing enforces.
    for key, value in fields.items():
        if value is not None and len(value) > REGISTER_TEXT_MAX_LEN:
            return Response(status=400, text=f"{key} too long")

    device_name = fields["device_name"]
    known = ctx.domain_data.widget_secret_store.get(ctx.watch_id)
    version_was = known.app_version if known is not None else None
    ok = ctx.domain_data.widget_secret_store.update_metadata(
        ctx.watch_id,
        app_version=fields["app_version"],
        app_build=fields["app_build"],
        device_name=device_name,
        screen_size=fields["screen_size"],
        standard_settings=(
            ctx.payload["standard_settings"]
            if isinstance(ctx.payload.get("standard_settings"), bool)
            else None
        ),
        # What the app runs (`device_platform.py`). An Apple app sends none,
        # which leaves the stored one alone; the store ignores a word that is
        # not one of the four or not this device's kind's, as it ignores a
        # field over the cap, so a watch can never report itself a phone.
        platform=ctx.payload.get("platform"),
        # `ipad` from an iPad. An iPad that paired as an iPhone becomes an
        # iPad here. A word the store does not know leaves what is stored.
        form=ctx.payload.get("form"),
        model=fields["model"],
    )
    if not ok:
        # Entry vanished between HMAC validation and dispatch (concurrent
        # removal). Signed 410 tells the watch its registration is gone.
        return ctx.signed_json({"ok": False, "error": "not registered"}, status=410)

    # A new version is what the panel's wait lines read, and a device may not
    # report it again, so it is on disk before the reply. It happens once per
    # app update, and every other refresh keeps the debounce.
    if fields["app_version"] is not None and fields["app_version"] != version_was:
        await ctx.domain_data.widget_secret_store.async_save_before_reply()

    # Same registry propagation as the register_secret view: surface a renamed
    # watch immediately instead of waiting for the next HA restart. Manual
    # renames (`name_by_user`) always win on display and are left untouched.
    entry = ctx.domain_data.widget_secret_store.get(ctx.watch_id)
    if device_name is not None or is_ipad_entry(entry):
        show_reported_device(dr.async_get(ctx.hass), ctx.watch_id, device_name, entry)

    # Echo the stored entry so the caller (and the live test suite) can
    # confirm what actually persisted — it's the watch's own data, signed
    # back to the watch that owns it.
    return ctx.signed_json(
        {
            "ok": True,
            "app_version": entry.app_version if entry else None,
            "app_build": entry.app_build if entry else None,
            "owner_iphone_id": entry.owner_iphone_id if entry else None,
            "device_name": entry.device_name if entry else None,
            "screen_size": entry.screen_size if entry else None,
            "user_bound": bool(entry is not None and entry.user_id),
            # Only for a device that said its platform, so an Apple app's
            # reply is the one it always was.
            **(
                {"platform": entry.device_platform}
                if getattr(entry, "platform", None) is not None
                else {}
            ),
            **({"form": entry_form(entry)} if is_ipad_entry(entry) else {}),
        }
    )


async def _op_addresses_get(ctx: _OpContext) -> Response:
    """The caller's own two addresses (watch_addresses.py). The caller is a
    watch or an iPhone, each signed as itself and given its own record.

    Body:  {}
    Reply: {"ok": true, "local_url": str|null, "remote_url": str|null,
            "local_source": "auto"|"set"|"none",
            "remote_source": "auto"|"set"|"none", "hash": str}

    Each ``*_url`` is the address to use: the one set, Home Assistant's own
    on ``auto`` (null when it has none), null on ``none``. ``hash`` is the
    ``addresses`` value delta replies carry, so the watch pulls again only
    when that moves. A device with no entry (the race with removal) gets the
    signed 410 ``update_metadata`` answers.
    """
    found = device_addresses(ctx.hass, ctx.domain_data.widget_secret_store, ctx.watch_id)
    if found is None:
        return ctx.signed_json({"ok": False, "error": "not registered"}, status=410)
    record, _detected = found
    return ctx.signed_json(record.as_wire())


async def _op_addresses_set(ctx: _OpContext) -> Response:
    """Set the caller's own addresses.

    Body:  {"local_url"?: str|null, "remote_url"?: str|null}. A key that is
           absent is left alone, a non-empty string sets that address, ""
           sets none, and null goes back to auto.
    Reply: the ``addresses_get`` reply, for the record as it now stands.
    Refusal: signed 400 {"ok": false, "error": "invalid_url", "field":
             "local_url"|"remote_url"} for a value that is not an http or
             https address with a host and no path, and nothing changes.

    Only the signer's own record: nothing in the body names another device.
    """
    try:
        found = update_device_addresses(
            ctx.hass,
            ctx.domain_data.widget_secret_store,
            getattr(ctx.domain_data, "coordinator", None),
            ctx.watch_id,
            ctx.payload,
        )
    except InvalidAddressError as err:
        return ctx.signed_json(
            {"ok": False, "error": INVALID_URL_ERROR, "field": err.field}, status=400
        )
    if found is None:
        return ctx.signed_json({"ok": False, "error": "not registered"}, status=410)
    record, _detected = found
    return ctx.signed_json(record.as_wire())


# The largest `sealed.box` a re-key takes: 32 secret bytes and the 16 byte
# tag are 64 base64 characters; this leaves room and nothing more.
_REKEY_MAX_BOX_CHARS = 128


async def _op_rekey(ctx: _OpContext) -> Response:
    """Swap the caller's secret for a new one it made itself.

    Body: ``{"sealed": <sealed_box.py envelope>}``, sealed with the caller's
    current secret (``derive_key`` over the old secret and the caller's id),
    associated data ``rekey``, plaintext the 32 raw bytes of the new secret.
    The new secret never crosses the network in the clear, and only the
    holder of the old one can make the box, which the signature on the
    request already proved besides.

    One store write swaps the secret and keeps everything else, the bound
    user included (``WidgetSecretStore.async_replace_secret``), so a re-key
    never changes whose device it is. That write reaches the file before the
    reply is made. The reply, ``{"ok": true}``, is signed with the NEW
    secret: a device that verifies it knows Home Assistant holds the new key,
    on disk, before it drops the old one. This is what the phone's
    ``rotate()`` uses in place of ``register_secret`` with a token.

    Refusals are signed with the old secret, which still stands: 400
    ``bad_box`` (no envelope, a malformed one, one that does not open, or a
    plaintext that is not 32 bytes) and 410 when the entry went in a race
    with removal.
    """
    try:
        new_secret = open_box(
            ctx.secret_bytes,
            ctx.watch_id,
            "rekey",
            ctx.payload.get("sealed"),
            max_box_chars=_REKEY_MAX_BOX_CHARS,
        )
    except SealedBoxError as err:
        return ctx.signed_json(
            {"ok": False, "error": "bad_box", "message": err.message}, status=400
        )
    if len(new_secret) != PAIRED_SECRET_BYTES:
        return ctx.signed_json(
            {
                "ok": False,
                "error": "bad_box",
                "message": f"the new secret must be {PAIRED_SECRET_BYTES} bytes",
            },
            status=400,
        )
    store = ctx.domain_data.widget_secret_store
    # Awaited: the new key is on disk before the reply below is signed with it.
    if not await store.async_replace_secret(
        ctx.watch_id, base64.b64encode(new_secret).decode("ascii")
    ):
        return ctx.signed_json({"ok": False, "error": "not registered"}, status=410)
    entry = store.get(ctx.watch_id)
    log_secret_reprovisioned(
        ctx.hass,
        watch_id=ctx.watch_id,
        label=entry.label if entry is not None else None,
        app_version=entry.app_version if entry is not None else None,
    )
    ctx.secret_bytes = new_secret
    return ctx.signed_json({"ok": True})


# ── an iPhone confirms its watch's code (phone_confirms_pair) ─────────────
#
# The iPhone's way to do what the panel's pair/lookup and pair/confirm do for
# a watch's code: the user types the code the watch shows, or the watch hands
# it over the setup link. The bodies are the panel's (`pairing_ws.lookup_code`,
# `pairing_ws.async_confirm_code`), run for a caller who names no user and is
# never an administrator: the watch is always bound to the iPhone's own user,
# and a watch bound to someone else or to no one stays a panel job.

# The longest code text read. A code is six characters; room for the spaces
# and hyphens a person may type, and nothing near this is a code.
_PAIR_CODE_MAX_CHARS = 32

# The status of each refusal. None is a 404, which an app reads as an
# integration that is missing or still starting.
_PAIR_CODE_REFUSAL_STATUS = {
    "not_an_iphone": 403,
    "no_user": 403,
    USER_GONE_ERROR: 403,
    NOT_ALLOWED_ERROR: 403,
    "paired_by_other_user": 403,
    "paired_by_no_one": 403,
    "needs_replace": 409,
    "needs_allow_remote": 409,
    "not_a_watch_code": 409,
    "not_a_watch": 409,
    "unavailable": 503,
}


def _pair_code_refusal(ctx: _OpContext, code: str, message: str) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": code, "message": message},
        status=_PAIR_CODE_REFUSAL_STATUS.get(code, 400),
    )


async def _pair_code_caller(ctx: _OpContext) -> Response | None:
    """The refusal for a signer that may not look up or confirm a code, or
    None. Only an iPhone entry, bound to a Home Assistant user who still
    exists, is active and is not one Home Assistant made for itself."""
    if not _caller_is_iphone(ctx):
        return _pair_code_refusal(
            ctx, "not_an_iphone", f"Only {_a_phone(ctx)} confirms a watch's code."
        )
    if ctx.user_id is None:
        return _pair_code_refusal(
            ctx,
            "no_user",
            f"This {_phone_noun(ctx)} belongs to no Home Assistant user. Pair it again "
            "to confirm a watch's code.",
        )
    user = await ctx.hass.auth.async_get_user(ctx.user_id)
    if user is None:
        return _pair_code_refusal(ctx, USER_GONE_ERROR, USER_GONE_MESSAGE)
    if not user.is_active or getattr(user, "system_generated", False):
        return _pair_code_refusal(ctx, NOT_ALLOWED_ERROR, NOT_ALLOWED_MESSAGE)
    return None


def _pair_code_payload(ctx: _OpContext) -> tuple[str | None, Response | None]:
    """The typed code, or the refusal of a body without one. ``replace`` and
    ``allow_remote``, when sent, must be true or false."""
    code = ctx.payload.get("code")
    if not isinstance(code, str) or not code.strip() or len(code) > _PAIR_CODE_MAX_CHARS:
        return None, _pair_code_refusal(ctx, "invalid", "code is required")
    for key in ("replace", "allow_remote"):
        if key in ctx.payload and not isinstance(ctx.payload[key], bool):
            return None, _pair_code_refusal(ctx, "invalid", f"{key} must be true or false")
    return code, None


async def _op_pair_lookup(ctx: _OpContext) -> Response:
    """What a watch's code stands for, so the iPhone can show it before the
    user confirms (capability ``phone_confirms_pair``).

    Body:  {"code": <text, as typed>}
    Reply: {"ok": true, "found": false}, for a code unknown, expired or
           already confirmed; or {"ok": true, "found": true, "watch_id",
           "kind": "watch", "platform", "device_name", "screen_size",
           "app_version", "app_build", "expires_in", "remote",
           "age_seconds", "already_paired", "paired_by_other_user",
           "bound_user_id", "needs_replace", "needs_allow_remote",
           "blocked"}: the panel's pair/lookup, seen by the iPhone's user,
           and ``blocked``, the refusal the confirm would make whatever the
           ticks (``not_a_watch``, ``paired_by_other_user``,
           ``paired_by_no_one``), or null.
    Refusal: signed {"ok": false, "error", "message"}: ``not_an_iphone`` 403
             (any signer but an iPhone entry), ``no_user`` 403 (an entry
             bound to no user), ``user_gone`` and ``not_allowed`` 403 (its
             user was deleted, or is turned off), ``invalid`` 400 (no code
             text, or one over 32 characters), ``not_a_watch_code`` 409 (the
             code is a phone's, which the panel pairs), ``unavailable`` 503.

    Looking up changes nothing, and a lookup is never needed before a
    confirm.
    """
    denied = await _pair_code_caller(ctx)
    if denied is not None:
        return denied
    code, denied = _pair_code_payload(ctx)
    if denied is not None:
        return denied
    pair_store = getattr(ctx.domain_data, "pair_request_store", None)
    secret_store = ctx.domain_data.widget_secret_store
    if pair_store is None or secret_store is None:
        return _pair_code_refusal(ctx, "unavailable", "integration not ready")
    answer, refusal = lookup_code(
        pair_store, secret_store, code, user_id=ctx.user_id, only_kind=PAIR_KIND_WATCH
    )
    if refusal is not None:
        return _pair_code_refusal(ctx, *refusal)
    blocked = None
    if answer.get("found"):
        existing = secret_store.get(answer["watch_id"])
        held = wrong_entry_refusal(existing, PAIR_KIND_WATCH) or takeover_refusal(
            existing,
            ctx.user_id,
            caller_is_admin=False,
            noun="watch",
        )
        blocked = held[0] if held is not None else None
        answer = {**answer, "blocked": blocked}
    return ctx.signed_json({"ok": True, **answer})


async def _op_pair_confirm(ctx: _OpContext) -> Response:
    """Pair the watch behind a code to the iPhone's own Home Assistant user
    (capability ``phone_confirms_pair``).

    Body:  {"code": <text, as typed>, "replace"?: <bool>, "allow_remote"?: <bool>}
    Reply: {"ok": true, "watch_id", "kind": "watch", "device_name",
            "result", "user_id"}, as the panel's pair/confirm. ``result``
           is ``new``, ``rekey`` or ``idempotent``, or ``waiting`` for a
           sealed pairing whose watch has not fetched its box within about
           10 seconds; the pairing is stored when the watch's next status
           poll fetches it, so ``waiting`` is a success. ``user_id`` is
           always the signer's own user.
    Refusal: signed {"ok": false, "error", "message"}: the caller and body
             refusals of ``pair_lookup``; ``unknown_code`` 400 (no such
             code, expired, or confirmed already); ``not_a_watch_code`` 409;
             ``not_a_watch`` 409 (the code carries the id of a paired
             iPhone, which a watch's pairing would take over; Replace does
             not change that);
             ``needs_allow_remote`` 409 (the watch asked from outside the
             home network and ``allow_remote`` was not true);
             ``paired_by_other_user`` and ``paired_by_no_one`` 403 (the
             watch is paired to another user, or to no one: only an
             administrator in the panel may replace that); ``needs_replace``
             409 (the watch is paired to this user already and ``replace``
             was not true); the field checks' own codes 400, as for
             ``register_secret``; ``unavailable`` 503. A refusal leaves the
             code waiting, so the same code may be confirmed again with the
             tick it asked for.

    The reply may take up to about 10 seconds: a sealed confirm waits for
    the watch's status poll before it answers, as the panel's does.
    """
    denied = await _pair_code_caller(ctx)
    if denied is not None:
        return denied
    code, denied = _pair_code_payload(ctx)
    if denied is not None:
        return denied
    pair_store = getattr(ctx.domain_data, "pair_request_store", None)
    secret_store = ctx.domain_data.widget_secret_store
    if pair_store is None or secret_store is None:
        return _pair_code_refusal(ctx, "unavailable", "integration not ready")
    reply, refusal = await async_confirm_code(
        ctx.hass,
        pair_store,
        secret_store,
        code,
        user_id=ctx.user_id,
        caller_is_admin=False,
        replace=ctx.payload.get("replace") is True,
        allow_remote=ctx.payload.get("allow_remote") is True,
        only_kind=PAIR_KIND_WATCH,
        confirmed_by=f"iPhone {ctx.watch_id}",
    )
    if refusal is not None:
        return _pair_code_refusal(ctx, *refusal)
    return ctx.signed_json(reply)


# ── /v2/stream/{token} view ──────────────────────────────────────────────


class WAStreamView(HomeAssistantView):
    """MJPEG stream endpoint authenticated by a single-use token.

    The token is minted by `op=stream_open` on /v2/action and is the only
    credential required here — HMAC headers don't apply to a chunked
    multipart response. A leaked token is bounded by:

    * single-use: once claimed, future GETs of the same token return 404;
    * short TTL (~30 s): tokens not claimed in time are evicted;
    * binding: the token's parameters are fixed at mint time, so there's
      no "switch entity_id mid-stream" attack.

    The frame loop body is `run_mjpeg_stream` from `camera_stream.py`.
    """

    url = "/api/wrist_assistant/v2/stream/{token}"
    name = "api:wrist_assistant_v2_stream"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: Request, token: str) -> StreamResponse:
        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return _not_loaded_reply(self._hass)

        entry = domain_data.stream_token_store.claim(token)
        if entry is None:
            # Treat all rejection reasons identically to avoid leaking which
            # check failed (already consumed vs expired vs unknown).
            _LOGGER.debug("Rejected /v2/stream token (missing/expired/consumed)")
            return Response(text="Not Found", status=404)

        # The token stands in for a signature, so the device behind it must
        # still pass what a signed request must: still registered, its user
        # still active. Refused the same way as an unknown token.
        if not await _async_device_may_stream(self._hass, entry.watch_id, request):
            _LOGGER.debug(
                "Rejected /v2/stream token: %s is removed, or its user may not act",
                entry.watch_id,
            )
            return Response(text="Not Found", status=404)

        coordinator = domain_data.camera_stream_coordinator

        # Validate the entity still exists. A token minted against an entity
        # that has since gone away should fail clearly rather than streaming
        # frames from a non-existent camera.
        state = self._hass.states.get(entry.entity_id)
        if state is None or not entry.entity_id.startswith("camera."):
            return Response(text="Camera entity not available", status=404)

        # A session of this connection's own. An older connection for the
        # same camera (one gone half-open on a network change) is told to
        # stop, so the two never share one.
        session = coordinator.open_session(
            entry.watch_id,
            entry.entity_id,
            entry.width,
            entry.quality,
            entry.fps,
            entry.viewport,
        )

        hass = self._hass
        watch_id = entry.watch_id

        async def _still_allowed() -> bool:
            return await _async_device_may_stream(hass, watch_id, request)

        return await run_mjpeg_stream(
            self._hass,
            request,
            coordinator,
            entry.watch_id,
            entry.entity_id,
            session=session,
            authorize=_still_allowed,
        )


class WACameraClipView(HomeAssistantView):
    """A camera's recording, for the full screen view (camera_controls.py).

    The URL is what ``camera_clip`` answers: a token signed with the
    device's own secret, naming the camera and the Reolink media source file,
    good for ten minutes. AVPlayer asks for many byte ranges of one file, so
    the token is not single use; the file is downloaded from the Reolink host
    once and served from disk. Every refusal is the same 404, as the stream
    tokens' are, and a device removed or a user disabled since is refused.
    """

    url = "/api/wrist_assistant/v2/clip/{token}"
    name = "api:wrist_assistant_v2_clip"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: Request, token: str) -> StreamResponse:
        from aiohttp.web import FileResponse

        from .camera_controls import CLIP_CONTENT_TYPE, CameraError, read_clip_token

        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return _not_loaded_reply(self._hass)
        controls = getattr(domain_data, "camera_controls", None)

        def secret_for(watch_id: str) -> bytes | None:
            entry = domain_data.widget_secret_store.get(watch_id)
            return entry.secret_bytes if entry is not None else None

        claims = read_clip_token(token, secret_for)
        if (
            controls is None
            or claims is None
            or self._hass.states.get(claims["e"]) is None
            or not await _async_device_may_stream(self._hass, claims["w"], request)
        ):
            _LOGGER.debug("Rejected /v2/clip token")
            return Response(text="Not Found", status=404)
        try:
            path = await controls.async_clip_file(claims["m"])
        except CameraError as err:
            _LOGGER.debug("No clip for %s: %s", claims["e"], err.message)
            return Response(text="Not Found", status=404)
        except Exception as err:  # noqa: BLE001 (a timeout, or a Reolink build this does not know)
            _LOGGER.warning("Could not fetch the recording of %s: %s", claims["e"], err)
            return Response(text="Not Found", status=404)
        return FileResponse(
            path,
            headers={"Content-Type": CLIP_CONTENT_TYPE, "Cache-Control": "private, max-age=600"},
        )

    head = get


class WABatchSnapshotView(HomeAssistantView):
    """Progressive multipart snapshot stream authed by a single-use token.

    The token is minted by `op=snapshots_open` on /v2/action and bound to the
    requested cameras at mint time. Same auth model as WAStreamView (token, not
    HMAC headers — a chunked multipart response can't carry per-part request
    signatures): single-use, ~30 s TTL, indistinguishable 404 on any rejection.
    The frame loop is `run_batch_snapshot_stream` in camera_stream.py.
    """

    url = "/api/wrist_assistant/v2/snapshots/{token}"
    name = "api:wrist_assistant_v2_snapshots"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: Request, token: str) -> StreamResponse:
        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return _not_loaded_reply(self._hass)

        entry = domain_data.batch_snapshot_token_store.claim(token)
        if entry is None:
            # Indistinguishable from expired/consumed, matching WAStreamView.
            _LOGGER.debug("Rejected /v2/snapshots token (missing/expired/consumed)")
            return Response(text="Not Found", status=404)

        # Same as WAStreamView: the device must still be registered and its
        # user still allowed when the token is used, not only when minted.
        if not await _async_device_may_stream(self._hass, entry.watch_id, request):
            _LOGGER.debug(
                "Rejected /v2/snapshots token: %s is removed, or its user may not act",
                entry.watch_id,
            )
            return Response(text="Not Found", status=404)

        return await run_batch_snapshot_stream(
            self._hass,
            request,
            entry.cameras,
            entry.quality,
            # Read the throttle at stream time (not mint time), so a stored
            # value always applies to the next batch.
            concurrency=domain_data.batch_snapshot_settings_store.concurrency,
        )


# ── /notification/snapshot view ──────────────────────────────────────────

# How long a snapshot GET waits for an in-flight background capture before
# 404ing. Slightly above NOTIF_SNAPSHOT_CAPTURE_TIMEOUT (5 s) so a slow-but-
# responsive camera still resolves on the first fetch; well within iOS's
# notification-service-extension execution budget (~30 s).
SNAPSHOT_FETCH_WAIT_SECONDS = 6.0


async def _notification_snapshot_frame(
    domain_data: WristAssistantData, token: str
) -> tuple[bytes, str] | None:
    """The frame a notification token was captured with, and its type.

    If the push beat the camera, waits briefly for the in-flight capture to
    land instead of giving up. Bounded so a dead or slow camera can't pin the
    connection. None for a token that is missing, expired, failed or still
    pending at the timeout: the caller answers 404 for all of them alike, and
    the client falls back to camera_entity_id.
    """
    entry = await domain_data.notification_snapshot_store.get_wait(
        token, timeout=SNAPSHOT_FETCH_WAIT_SECONDS
    )
    if entry is None or entry.data is None:
        return None
    return entry.data, entry.content_type


async def _notification_snapshot_live_frame(
    hass: HomeAssistant, domain_data: WristAssistantData, token: str
) -> tuple[bytes, str] | None:
    """A fresh frame from a notification token's camera, and its type.

    Applies the camera's saved framing crop. Each token allows only a handful
    of live re-captures (`NotificationSnapshotStore.consume_live`); past them,
    and for a token with no source camera (a pre-built image), the frozen
    frame comes back instead, so a tap is at worst a no-op. A failed capture
    (camera unavailable) gives the frozen frame too. None when there is no
    frame at all: the token is missing or expired, or its send-time capture
    is still in flight.
    """
    store = domain_data.notification_snapshot_store
    entry = store.get(token)
    if entry is None:
        return None
    frozen = (entry.data, entry.content_type) if entry.data is not None else None
    if not entry.entity_id or not store.consume_live(token):
        return frozen

    crop = domain_data.snapshot_crop_store.get(entry.entity_id)
    try:
        jpeg = await capture_notification_snapshot(hass, entry.entity_id, viewport=crop)
    except Exception:  # noqa: BLE001 — never 500 a notification refresh
        jpeg = None
    if not jpeg:
        return frozen
    return jpeg, "image/jpeg"


class WANotificationSnapshotView(HomeAssistantView):
    """Serve a camera snapshot captured for a notification, authed by token.

    The token is minted by `send_notification` when a push carries an `image`
    camera entity; it's embedded in the push as `snapshot_url`. Auth is the
    token lookup (multi-use within a short TTL) rather than HMAC/bearer, so the
    iOS content extension and the watch long look can fetch the image with a
    plain GET. A leaked URL exposes one frame for the TTL window only.

    Kept for apps that predate `snapshot_token`. A current app sends the
    push's token in the signed `notification_snapshot` op instead, so the
    token alone opens nothing.
    """

    url = "/api/wrist_assistant/notification/snapshot/{token}"
    name = "api:wrist_assistant_notification_snapshot"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: Request, token: str) -> Response:
        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return _not_loaded_reply(self._hass)

        frame = await _notification_snapshot_frame(domain_data, token)
        if frame is None:
            return Response(text="Not Found", status=404)
        data, content_type = frame
        return Response(
            body=data,
            content_type=content_type,
            headers={"Cache-Control": "private, max-age=600"},
        )


class WANotificationSnapshotLiveView(HomeAssistantView):
    """Re-capture a *fresh* frame for an existing snapshot token.

    The base snapshot URL serves the frame frozen at send time; this sibling
    re-captures live from the same camera on every GET, applying the camera's
    saved framing crop. Lets the iOS notification's image be tapped to refresh.

    Auth is the same multi-use token lookup as `WANotificationSnapshotView`
    (the content extension can't carry HMAC/bearer). The token already scopes
    which camera may be captured, and each token allows only a handful of
    live re-captures (`NotificationSnapshotStore.consume_live`), so a leaked
    URL is a few fresh frames of one camera, not a ten-minute live feed. Past
    the cap the tap serves the frozen frame. Responses are `no-store` so each
    tap re-fetches.

    Kept for apps that predate `snapshot_token`, like the frozen view above;
    a current app refreshes through the signed `notification_snapshot` op
    with `live`.
    """

    url = "/api/wrist_assistant/notification/snapshot/{token}/live"
    name = "api:wrist_assistant_notification_snapshot_live"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: Request, token: str) -> Response:
        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return _not_loaded_reply(self._hass)

        frame = await _notification_snapshot_live_frame(self._hass, domain_data, token)
        if frame is None:
            return Response(text="Not Found", status=404)
        data, content_type = frame
        return Response(
            body=data,
            content_type=content_type,
            headers={"Cache-Control": "no-store"},
        )


# ── /v2/register_secret view ─────────────────────────────────────────────


class WARegisterSecretView(HomeAssistantView):
    """Bearer-authenticated endpoint where the iPhone app registers a
    device's HMAC secret: its own, and each watch's when the iPhone signs in.
    A watch with no iPhone pairs by code instead (`WAPairStartView` and the
    panel's confirm in `pairing_ws.py`), and never needs a bearer either way.

    The secret is bound to the Home Assistant user behind the bearer. Every
    later request signed with it runs as that user (`_OpContext.new_context`),
    so pairing never grants more than the pairing user already has. Any user
    may pair, as with the Companion app. A watch_id that is already bound to
    someone else can only be re-registered by that same user or by an admin;
    otherwise a second account could silently replace a device's key and take
    over its identity, push registration and complications.

    An entry bound to no one (paired before binding) belongs to whoever holds
    its key, so a non-admin may bind it only by sending that same key, which is
    what the automatic re-provision after an upgrade does. A different key
    needs an admin.
    """

    url = "/api/wrist_assistant/v2/register_secret"
    name = "api:wrist_assistant_v2_register_secret"
    requires_auth = True

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def post(self, request: Request) -> Response:
        domain_data: WristAssistantData | None = self._hass.data.get(DOMAIN)
        if domain_data is None:
            return self.json_message(
                "Integration not loaded", status_code=_not_loaded_status(self._hass)
            )

        try:
            payload = await _read_capped_json(request, PAIR_MAX_BODY_BYTES)
        except _BodyTooLarge:
            return self.json_message("Request body too large", status_code=413)
        except (ValueError, UnicodeDecodeError):
            return self.json_message("Invalid JSON body", status_code=400)
        if not isinstance(payload, dict):
            return self.json_message("Expected JSON object body", status_code=400)

        # The same checks /v2/pair/start and the panel's confirm make, with
        # the same error texts (wa_pair_requests.validate_pair_fields).
        fields, error = validate_pair_fields(payload)
        if error is not None:
            return self.json_message(error.message, status_code=error.status)
        watch_id = fields.watch_id
        secret_b64 = fields.secret_b64
        label = fields.label
        algo = fields.algo
        app_version = fields.app_version
        app_build = fields.app_build
        owner_iphone_id = fields.owner_iphone_id
        device_name = fields.device_name
        screen_size = fields.screen_size
        platform = fields.platform
        form = fields.form

        # HA's auth middleware put the bearer's user here (requires_auth).
        user = request.get("hass_user")
        user_id = user.id if user is not None else None
        is_admin = bool(user is not None and user.is_admin)

        existing = domain_data.widget_secret_store.get(watch_id)
        if (
            existing is not None
            and existing.user_id is not None
            and existing.user_id != user_id
            and not is_admin
        ):
            _LOGGER.warning(
                "Refused register_secret for watch_id=%s: bound to another user",
                watch_id,
            )
            return self.json_message(
                "This device is paired by another user. Ask an admin to forget "
                "it in the HouseLit panel first.",
                status_code=403,
            )
        if (
            existing is not None
            and existing.user_id is None
            and not is_admin
            and not hmac.compare_digest(existing.secret_b64.encode(), secret_b64.encode())
        ):
            _LOGGER.warning(
                "Refused register_secret for watch_id=%s: a new key for a device "
                "bound to no one needs an admin",
                watch_id,
            )
            return self.json_message(
                "This device was paired before devices belonged to a person. Ask "
                "an admin to forget it in the HouseLit panel first.",
                status_code=403,
            )

        register_result = domain_data.widget_secret_store.register(
            watch_id=watch_id,
            secret_b64=secret_b64,
            label=label if isinstance(label, str) else None,
            algo=algo,
            app_version=app_version,
            app_build=app_build,
            owner_iphone_id=owner_iphone_id,
            device_name=device_name,
            screen_size=screen_size,
            user_id=user_id,
            platform=platform,
            form=form,
        )
        if register_result == "new":
            log_secret_registered(
                self._hass,
                watch_id=watch_id,
                label=label if isinstance(label, str) else None,
                app_version=app_version,
            )
        elif register_result == "rekey":
            log_secret_reprovisioned(
                self._hass,
                watch_id=watch_id,
                label=label if isinstance(label, str) else None,
                app_version=app_version,
            )
        # An iPhone re-registers on every app update; its watches never
        # re-send a bearer registration once they hold a secret. Carry the
        # bearer's user across so a watch paired before binding is bound
        # through its owner. Every entry this touches is bound to the
        # bearer's own user and no one else's: the registered entry by
        # `register()`, and watches that named this id by
        # `bind_owned_watches`. An entry registered without a user stays
        # unbound; it never takes the user of the iPhone it names, since
        # that id is only the registering client's word.
        if user_id is not None:
            domain_data.widget_secret_store.bind_owned_watches(watch_id, user_id)
        # Propagate the freshly-reported `device_name` to HA's device registry
        # immediately so the user sees their watch renamed from "Watch
        # DD2509D8" → "Jesse's Apple Watch" without waiting for the next HA
        # restart to re-run entity __init__. Only updates the integration's
        # default name (the `name` field); any user override set via the HA UI
        # (`name_by_user`) wins on display and is left untouched.
        if device_name is not None or form is not None:
            show_reported_device(
                dr.async_get(self._hass),
                watch_id,
                device_name,
                domain_data.widget_secret_store.get(watch_id),
            )
        # `user_bound` tells the app the integration binds secrets to users,
        # so it can stop re-sending this registration; an integration without
        # the field is one the app keeps nudging until it is updated.
        bound_entry = domain_data.widget_secret_store.get(watch_id)
        return self.json(
            {
                "ok": True,
                "protocol_version": WA_PROTOCOL_VERSION,
                "algo": algo,
                "user_bound": bool(bound_entry is not None and bound_entry.user_id),
            }
        )


# ── /v2/pair/start view ──────────────────────────────────────────────────


def _came_through_cloud(hass: HomeAssistant) -> bool:
    """Whether the request being answered came in through Home Assistant
    Cloud's remote access.

    Such a request reaches Home Assistant through the cloud tunnel, and its
    address can look like the machine itself, so the address alone would
    call it local. Home Assistant's own local-only users are checked the same
    way. Looked up lazily and guarded: an install without the cloud
    integration, or a Home Assistant without the helper, answers False.
    """
    try:
        from homeassistant.helpers.network import is_cloud_connection

        return bool(is_cloud_connection(hass))
    except Exception:  # noqa: BLE001
        return False


def _confirmed_pairing_waiting_reason(retry_after: int) -> str:
    """The sentence a 409 ``confirmed_pairing_waiting`` gives the device to
    show, with the wait in whole minutes, rounded up."""
    minutes = max(1, -(-retry_after // 60))
    wait = "a minute" if minutes == 1 else f"{minutes} minutes"
    return (
        "This device was just paired and has not picked up its key yet. "
        f"Try again in {wait}."
    )


class WAPairStartView(HomeAssistantView):
    """Unauthenticated endpoint where a device asks to pair by code.

    The device sends its id with the same fields `register_secret` takes,
    checked by the same rules with the same error texts
    (`wa_pair_requests.validate_pair_start`). Two forms:

    * sealed, current builds: `public_key_b64` (a 32 byte X25519 public key)
      and no `secret_b64`, and `kind` (`watch`, the default, or `iphone`).
      The confirm makes the secret and the device fetches it, sealed to its
      key, from `/v2/pair/status`. Nothing secret crosses the network.
    * old, watches on older builds: `secret_b64`, the device's own secret.
      The device learns of the confirm by polling `verify_identity` with
      it, which answers 401 until then.

    The reply is a six-character code for a user to type into the panel,
    with `server_time` (Unix seconds, on every reply) so a
    device whose secret then fails `verify_identity` can tell a clock off by
    more than the signing window from a refusal. This view only stores the
    request: it writes nothing to the secret
    store, touches no device and logs nothing to the Logbook, so nothing
    signs until a user confirms it (`pairing_ws.py`).

    Requests last ten minutes, one per device (a new start replaces the old
    one), at most four per address and 64 in all wait at once. A new start
    past either takes the place of the oldest (`PairRequestStore.start`), so
    nobody can lock a home out of pairing, and this view has no 429 left for
    them. While a confirmed sealed box waits for the id it answers
    409 `confirmed_pairing_waiting` with `retry_after` (seconds, also in a
    `Retry-After` header) and `reason` (a sentence the device can show; the
    same text is in `message` too) and leaves the box alone, since this
    endpoint needs no sign-in and anyone who saw the id could otherwise throw
    the box away (`PairRequestStore.start`). The box stops waiting once the
    device signs a request with the secret inside it, so only a pairing the
    device has not picked up yet holds a new start back. The address is kept for the panel's lookup, with
    whether it is outside the home network (or came through Home Assistant
    Cloud), in which case the confirm needs the user's `allow_remote`.
    """

    url = "/api/wrist_assistant/v2/pair/start"
    name = "api:wrist_assistant_v2_pair_start"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def post(self, request: Request) -> Response:
        domain_data = self._hass.data.get(DOMAIN)
        pair_store = getattr(domain_data, "pair_request_store", None)
        if pair_store is None:
            return self.json_message(
                "Integration not loaded", status_code=_not_loaded_status(self._hass)
            )

        try:
            payload = await _read_capped_json(request, PAIR_MAX_BODY_BYTES)
        except _BodyTooLarge:
            return self.json_message("Request body too large", status_code=413)
        except (ValueError, UnicodeDecodeError):
            return self.json_message("Invalid JSON body", status_code=400)
        if not isinstance(payload, dict):
            return self.json_message("Expected JSON object body", status_code=400)

        # A device pairing by code has no iPhone to name and no label of its
        # own, so only the fields it may set are read.
        start, error = validate_pair_start(
            {key: payload[key] for key in PAIR_START_FIELDS if key in payload}
        )
        if error is not None:
            return self.json_message(error.message, status_code=error.status)

        try:
            pending = pair_store.start(
                start.fields,
                remote=request.remote,
                remote_public=remote_is_public(request.remote) or _came_through_cloud(self._hass),
                kind=start.kind,
                public_key=start.public_key,
            )
        except ConfirmedPairWaiting as waiting:
            # The id's confirmed box stays where it is; see
            # `PairRequestStore.start` for why a start may not replace it.
            _LOGGER.debug(
                "Pairing start for watch_id=%s from %s refused: a confirmed "
                "pairing waits for %d s",
                waiting.watch_id,
                request.remote,
                waiting.expires_in,
            )
            reason = _confirmed_pairing_waiting_reason(waiting.expires_in)
            return self.json(
                {
                    "ok": False,
                    "error": "confirmed_pairing_waiting",
                    "reason": reason,
                    "message": reason,
                    "retry_after": waiting.expires_in,
                    "server_time": int(time.time()),
                },
                status_code=409,
                headers={"Retry-After": str(waiting.expires_in)},
            )
        except PairStartRefused as refused:
            # No older request was given up. `too_many_pending` and a 429 are
            # what every app build already reads.
            _LOGGER.debug(
                "Pairing start from %s refused for %d s", request.remote, refused.retry_after
            )
            message = "Too many pairings are waiting. Try again soon."
            return self.json(
                {
                    "ok": False,
                    "error": "too_many_pending",
                    "reason": message,
                    "message": message,
                    "retry_after": refused.retry_after,
                    "server_time": int(time.time()),
                },
                status_code=429,
                headers={"Retry-After": str(refused.retry_after)},
            )
        _LOGGER.debug(
            "Pairing code issued for %s watch_id=%s from %s (%s)",
            pending.kind,
            pending.watch_id,
            pending.remote,
            "sealed" if pending.sealed else "secret sent",
        )
        return self.json(
            {
                "ok": True,
                "code": pending.code,
                "expires_in": pair_store.expires_in(pending),
                "poll_after": PAIR_POLL_AFTER_SECONDS,
                "server_time": int(time.time()),
            }
        )


# ── /v2/pair/status view ─────────────────────────────────────────────────


class WAPairStatusView(HomeAssistantView):
    """Unauthenticated endpoint where a sealed code pairing fetches its secret.

    Body `{"watch_id"}`. Answers 200 with one of:

    * `{"state": "pending"}`: the code still waits to be confirmed.
    * `{"state": "confirmed", "server_public_key_b64", "nonce", "box"}`: the
      secret, sealed to the device's X25519 public key
      (`sealed_box.seal_pair_secret`). Kept for ten minutes after the
      confirm, and handed out as often as it is asked for in that time,
      until the device signs a request with the secret inside it.
    * `{"state": "expired"}`: no code and no box, whatever the reason.

    Every state also carries `server_time` (Unix seconds), as the start
    reply does: the key is stored before the device has proved it, so a
    device whose clock is off by more than the signing window would
    otherwise read its failing `verify_identity` as a refusal.

    The confirm parks the pairing with the box; the first fetch of the box
    stores it, on disk, before answering (`pairing_ws.async_pair_status`).
    A box nobody fetched in time, or one lost to a restart, so leaves
    nothing behind. Anyone may ask: only the holder of the device's private
    key can open the box. The device then checks the secret with a signed
    `verify_identity`, as an old-form watch does, and that signed request
    drops the box (`_note_signed_use`). A start for the same id is refused
    while the box waits, so nobody can throw it away before the device
    fetches it.
    """

    url = "/api/wrist_assistant/v2/pair/status"
    name = "api:wrist_assistant_v2_pair_status"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def post(self, request: Request) -> Response:
        domain_data = self._hass.data.get(DOMAIN)
        pair_store = getattr(domain_data, "pair_request_store", None)
        if pair_store is None:
            return self.json_message(
                "Integration not loaded", status_code=_not_loaded_status(self._hass)
            )
        try:
            payload = await _read_capped_json(request, PAIR_MAX_BODY_BYTES)
        except _BodyTooLarge:
            return self.json_message("Request body too large", status_code=413)
        except (ValueError, UnicodeDecodeError):
            return self.json_message("Invalid JSON body", status_code=400)
        if not isinstance(payload, dict):
            return self.json_message("Expected JSON object body", status_code=400)
        watch_id = payload.get("watch_id")
        if not isinstance(watch_id, str) or not watch_id:
            return self.json_message("watch_id required", status_code=400)
        if len(watch_id) > REGISTER_ID_MAX_LEN:
            return self.json_message("watch_id too long", status_code=400)
        secret_store = getattr(domain_data, "widget_secret_store", None)
        if secret_store is None:
            return self.json_message(
                "Integration not loaded", status_code=_not_loaded_status(self._hass)
            )
        state, sealed = await async_pair_status(self._hass, pair_store, secret_store, watch_id)
        return self.json(
            {"state": state, **(sealed or {}), "server_time": int(time.time())}
        )


# ── /v2/pair/redeem view ─────────────────────────────────────────────────


# The largest `sealed.box` a redeem takes: 32 secret bytes and the 16 byte
# tag are 64 base64 characters.
_REDEEM_MAX_BOX_CHARS = 128


class WAPairRedeemView(HomeAssistantView):
    """Unauthenticated endpoint where an iPhone redeems a QR offer.

    Body `{offer_id, device_id, device_name?, model?, app_version?,
    app_build?, sealed}`. `offer_id` is `sha256(token)` in hex. `sealed` is a
    `sealed_box.py` envelope keyed from the QR code's token and the
    `device_id` (`sealed_box.open_offer_secret`), holding the 32 raw bytes
    of the secret the phone made. The token itself never crosses the
    network, so someone watching plain `http://` sees neither it nor the
    secret, and nobody without the QR code can make a box that opens.

    In order: the fields are checked (400, the shared field codes); the
    offer is found (404 `unknown_offer`, also for one already spent or
    cancelled) and must not have run out (410 `expired`); the box must open
    (400 `bad_box`). The offer is not tied to a device id, so a `device_id`
    already here is checked: one that is not an iPhone is refused even with
    Replace (409 `not_an_iphone`); an iPhone bound to no user (409
    `unbound_needs_replace`) or to another user (409 `bound_to_other_user`)
    is refused unless the admin chose Replace on the offer. Then
    the secret is stored with the iPhone label, bound to the offer's user,
    by the same write a code confirm makes (`pairing_ws.store_paired_device`),
    and the offer is spent. A refused redeem leaves the offer open.
    Refusals are `{"ok": false, "error", "message"}`.

    The reply is `{"instance_id", "server_time"}`, signed with the new secret
    exactly as a signed op's reply is (`widget_hmac.sign_response`) with the
    op `pair_redeem` and the `device_id` as the signer: headers `X-WA-Ts` and
    `X-WA-Sig` over `v2|pair_redeem|<device_id>|<ts>|response` and the body
    bytes. The phone checks that signature and that `instance_id` is the QR
    code's `i` before it saves the secret. `server_time` lets it name a
    wrong clock before its first signed request fails.

    `model` is checked for length and not stored: the entry has no field
    for it yet.
    """

    url = "/api/wrist_assistant/v2/pair/redeem"
    name = "api:wrist_assistant_v2_pair_redeem"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    def _refuse(self, status: int, code: str, message: str) -> Response:
        return self.json({"ok": False, "error": code, "message": message}, status_code=status)

    async def post(self, request: Request) -> Response:
        domain_data = self._hass.data.get(DOMAIN)
        offer_store = getattr(domain_data, "pair_offer_store", None)
        secret_store = getattr(domain_data, "widget_secret_store", None)
        if offer_store is None or secret_store is None:
            return self._refuse(
                _not_loaded_status(self._hass), "unavailable", "Integration not loaded"
            )

        try:
            payload = await _read_capped_json(request, PAIR_MAX_BODY_BYTES)
        except _BodyTooLarge:
            return self._refuse(413, "invalid_request", "Request body too large")
        except (ValueError, UnicodeDecodeError):
            return self._refuse(400, "invalid_request", "Invalid JSON body")
        if not isinstance(payload, dict):
            return self._refuse(400, "invalid_request", "Expected JSON object body")

        offer_id = normalize_offer_id(payload.get("offer_id"))
        if offer_id is None:
            return self._refuse(400, "invalid_request", "offer_id must be 64 hex characters")
        device_id = payload.get("device_id")
        claimed = {
            "watch_id": device_id,
            "label": LABEL_IPHONE_SELF_PROVISION,
            "device_name": payload.get("device_name"),
            "app_version": payload.get("app_version"),
            "app_build": payload.get("app_build"),
            # An Android phone says so; an iPhone never has. Checked to be a
            # phone's platform, since only a phone redeems.
            **({} if payload.get("platform") is None else {"platform": payload.get("platform")}),
            # An iPad says what it is and how large its screen is. An iPhone
            # says neither.
            **{key: payload[key] for key in ("form", "screen_size") if payload.get(key) is not None},
        }
        checked, error = validate_pair_fields(claimed, secret_optional=True)
        if error is not None:
            return self._refuse(error.status, error.code, error.message)
        # The phone in the refusals below: "iPhone" as it always was, "iPad"
        # to an iPad and "phone" to an Android phone, which say so
        # (`device_platform.py`).
        phone = device_noun(PAIR_KIND_IPHONE, checked.platform, checked.form)
        a_phone = "a phone" if phone == "phone" else f"an {phone}"
        model = payload.get("model")
        if model is not None and (not isinstance(model, str) or len(model) > REGISTER_TEXT_MAX_LEN):
            return self._refuse(400, "invalid_field", "model too long")

        # The only await, ahead of every read of the stores, so the offer is
        # looked up, checked and spent in one go.
        try:
            instance_uuid = await ha_instance_id.async_get(self._hass)
        except Exception:  # noqa: BLE001
            instance_uuid = None
        if not instance_uuid:
            return self._refuse(503, "unavailable", "Home Assistant has no instance id yet")

        now = offer_store.now()
        state, offer = offer_store.state_of(offer_id, now=now)
        if offer is None or state not in (OFFER_STATE_OPEN, OFFER_STATE_EXPIRED):
            return self._refuse(404, "unknown_offer", "No such QR code. Show a new one.")
        if state == OFFER_STATE_EXPIRED:
            return self._refuse(410, "expired", "This QR code ran out. Show a new one.")
        try:
            secret = open_offer_secret(
                offer.token, device_id, payload.get("sealed"), max_box_chars=_REDEEM_MAX_BOX_CHARS
            )
        except SealedBoxError:
            return self._refuse(400, "bad_box", "The sealed key does not open with this QR code.")
        if len(secret) != PAIRED_SECRET_BYTES:
            return self._refuse(
                400, "bad_box", f"The sealed key must be {PAIRED_SECRET_BYTES} bytes."
            )

        # The QR code is not tied to a device id; the phone names its own. So
        # an id that is already here is only taken over when it is an iPhone
        # and the offer allows it: the same person's iPhone pairing again, or
        # any other with Replace ticked (only an admin may tick it, see
        # `pairing_ws.ws_pair_offer`). Replace means "this iPhone was paired
        # for someone else", never "any device", so a watch is refused even
        # then; it would be re-keyed and turned into an iPhone.
        existing = secret_store.get(device_id)
        if existing is not None and existing.label != LABEL_IPHONE_SELF_PROVISION:
            _LOGGER.warning(
                "Refused QR redeem for watch_id=%s: the id belongs to a watch", device_id
            )
            return self._refuse(
                409,
                "not_an_iphone",
                f"This device id belongs to a paired watch, not {a_phone}, so it "
                "cannot be paired as one. Replace does not change that.",
            )
        if existing is not None and existing.user_id is None and not offer.replace:
            # Paired before devices were tied to a person: nothing says whose
            # it is, so only an admin's explicit Replace takes it over.
            _LOGGER.warning(
                "Refused QR redeem for watch_id=%s: paired for no one", device_id
            )
            return self._refuse(
                409,
                "unbound_needs_replace",
                f"This {phone} was paired before devices belonged to a person. Ask "
                "an admin to show a QR code with Replace ticked.",
            )
        if (
            existing is not None
            and existing.user_id is not None
            and existing.user_id != offer.user_id
            and not offer.replace
        ):
            _LOGGER.warning(
                "Refused QR redeem for watch_id=%s: bound to another user", device_id
            )
            return self._refuse(
                409,
                "bound_to_other_user",
                f"This {phone} is paired for another person. Ask an admin to show a "
                "QR code with Replace ticked.",
            )

        secret_b64 = base64.b64encode(secret).decode("ascii")
        fields, error = validate_pair_fields({**claimed, "secret_b64": secret_b64})
        if error is not None:
            return self._refuse(error.status, error.code, error.message)
        result = store_paired_device(self._hass, secret_store, fields, user_id=offer.user_id)
        offer_store.redeem(
            offer,
            device_id=device_id,
            device_name=fields.device_name,
            now=now,
            platform=fields.platform,
            form=fields.form,
        )
        _LOGGER.info(
            "Paired iphone watch_id=%s by QR offer %s… (%s), user=%s, offered by %s",
            device_id,
            offer_id[:8],
            result,
            offer.user_id,
            offer.admin_id,
        )

        ts = int(time.time())
        body = orjson.dumps({"instance_id": instance_uuid, "server_time": ts})
        sig = sign_response(secret, "pair_redeem", device_id, ts, body, version=WA_PROTOCOL_VERSION)
        return Response(
            body=body,
            status=200,
            content_type="application/json",
            headers={"X-WA-Ts": str(ts), "X-WA-Sig": sig},
        )


# ── version view ─────────────────────────────────────────────────────────


class WAVersionView(HomeAssistantView):
    """Unauthenticated metadata endpoint for the symmetric version handshake.

    The iOS app polls this on launch and on a slow timer. The response carries
    both directions of the version contract:

    * `integration_version` / `wa_protocol_version` — what we are.
    * `min_supported_app_protocol_version` — the oldest app proto we'll talk
      to. Apps below it should surface an "update Wrist Assistant" banner.
    * `app_update_message` — optional override copy for that banner.
    * `capabilities` — the sorted capability list the delta reply also carries,
      so an app can check for a server feature (`custom_complications`) before
      it has a signed identity to ask with.

    Unauthenticated because the bearer may not be configured yet when iOS first
    checks, and the response carries no secrets.

    While the config entry is not loaded (a reload is under way) it answers 503
    with `{"ok": false, "error": "restarting"}` rather than a reply with no
    capabilities, so the app retries instead of taking the home for an old
    integration. With no entry at all it answers 404 `{"ok": false, "error":
    "not_found"}`, like every other view (`_not_loaded_status`).

    **Path stability contract.** This URL lives at `/api/wrist_assistant/version`
    on purpose — outside any `/vN/` segment — so apps too old to talk to the
    current `/vN/*` endpoints can still probe it to learn they need updating.
    Future protocol breaks must keep this path responding even after retiring
    every other endpoint. Don't rename it. Don't move it under `/v3/` etc.
    """

    url = "/api/wrist_assistant/version"
    name = "api:wrist_assistant_version"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: Request) -> Response:
        # The view outlives a config-entry reload, which pops the entry's data
        # and builds it again. Answering 200 in that window meant an empty
        # capability list, which an app reads as an old integration and stops
        # asking. A 503 says "try again", like every other v2 view.
        domain_data = self._hass.data.get(DOMAIN)
        coordinator = getattr(domain_data, "coordinator", None)
        if coordinator is None:
            status = _not_loaded_status(self._hass)
            error = "not_found" if status == 404 else "restarting"
            return self.json({"ok": False, "error": error}, status_code=status)
        # Pull the version off the loaded integration object instead of a
        # hand-synced const. Keeps the user-facing version string in lockstep
        # with manifest.json — the iOS "Update integration" banner copy quotes
        # this verbatim ("you're on v{X}"), so drift used to surface as the
        # banner naming a different release than HACS reports installed.
        # The endpoint is unauthenticated and polled by iOS on launch; if the
        # loader can't resolve us (rapid reload, test fixture without a
        # populated component cache), fall back rather than 500ing the banner.
        try:
            integration = await loader.async_get_integration(self._hass, DOMAIN)
            integration_version = str(integration.version)
        except Exception:  # noqa: BLE001
            integration_version = "unknown"
        # This HA install's stable instance UUID — the matching key a
        # multi-instance app uses to bind a push (stamped with the same id on the
        # `data` dict) back to the right local instance. Same source on both
        # sides, so it's the robust anchor even if the WS-config `instance_id`
        # ever diverges. Additive + unauthenticated; absent → app falls back to
        # the WS-config value.
        try:
            instance_uuid = await ha_instance_id.async_get(self._hass)
        except Exception:  # noqa: BLE001
            instance_uuid = None
        # What this server can do, the same sorted list every delta reply
        # carries. The app needs some of these before it has anything to sign
        # with: the custom-complication move wizard is only offered for a home
        # whose integration reports `custom_complications`, and until now the
        # only way to learn that was a signed poll. The entry registers them
        # all before it publishes its data, so a loaded entry's list is whole.
        payload = {
            "integration_version": integration_version,
            "wa_protocol_version": WA_PROTOCOL_VERSION,
            "min_supported_app_protocol_version": MIN_SUPPORTED_APP_PROTOCOL_VERSION,
            "app_update_message": APP_UPDATE_MESSAGE,
            "capabilities": coordinator.capabilities,
        }
        if instance_uuid:
            payload["instance_id"] = instance_uuid
        return self.json(payload)


# ── custom complications (watch replica pull) ────────────────────────────


async def _op_complications_sync(ctx: _OpContext) -> Response:
    """Return every complication record committed after the caller's token.

    The watch is a read-only replica: it pulls this on app foreground and on
    manual Sync, then applies tombstones first. The owner is always the caller
    (a watch self-provisions under its own id), so no cross-device scoping is
    possible.

    Body: {"since_token": <int>,   # 0 or absent = full collection incl. tombstones
           "presets": [{"slot": <int>, "name": <str>}, ...],  # optional
           "applied_token": <int>}  # optional
    Reply: {"token", "since_token", "max_schema_version", "records": [...]}

    ``applied_token`` is the caller saying which store token it has finished
    applying. The watch reports the same thing on every long-poll request, so
    it never needs this; the iPhone holds no poll, and without it a phone
    owner's panel row could never go green. Advisory like the reports below: a
    value that is not a non-negative integer is ignored rather than refused,
    because the pull itself is what the caller came for.

    ``presets`` is the watch reporting the iPhone presets it renders: which
    slots they occupy and the names the user gave them. The panel cannot see
    presets, and its auto-assigner draws from the same slot pool; without this
    it can put a new custom under a preset, which then masks it. The names let
    the panel list the presets as locked rows. Advisory: bad entries are
    dropped, and an absent key leaves the last report standing (old apps never
    send it). ``preset_slots`` (bare ints) is the shape one pre-release build
    sent and is still accepted.
    """
    raw_since = ctx.payload.get("since_token", 0)
    if isinstance(raw_since, bool) or not isinstance(raw_since, int) or raw_since < 0:
        return Response(status=400, text="since_token must be a non-negative integer")
    store = ctx.domain_data.complication_store
    # ``occupied`` is the whole slot pool minus this server's own records:
    # presets from every home plus customs that live on another Home
    # Assistant, each with a kind and a home name. Newer apps send it and it
    # replaces the preset report (the preset rows are derived from it).
    # Older apps send ``presets`` alone.
    raw_occupied = ctx.payload.get("occupied")
    if isinstance(raw_occupied, list):
        store.set_occupied(ctx.watch_id, raw_occupied)
    else:
        raw_presets = ctx.payload.get("presets", ctx.payload.get("preset_slots"))
        if isinstance(raw_presets, list):
            store.set_presets(ctx.watch_id, raw_presets)
    # The watch's page list (id + name), feeding the panel's "Open the page"
    # tap-action picker. Advisory like the preset report; absent = keep last.
    raw_pages = ctx.payload.get("pages")
    if isinstance(raw_pages, list):
        store.set_pages(ctx.watch_id, raw_pages)
    raw_applied = ctx.payload.get("applied_token")
    if (
        not isinstance(raw_applied, bool)
        and isinstance(raw_applied, int)
        and raw_applied >= 0
    ):
        store.set_applied_token(ctx.watch_id, raw_applied)
    # Stamp the pull itself, whatever it carried. This is what
    # `watch_status.last_sync_seconds` reports, and for a phone owner it is
    # the only sign of life the panel gets.
    store.set_last_sync(ctx.watch_id)
    records = store.changes_since(ctx.watch_id, raw_since)
    forgotten = store.is_forgotten(ctx.watch_id)
    reply = ctx.signed_json(
        {
            "token": store.owner_token(ctx.watch_id),
            "since_token": raw_since,
            "max_schema_version": COMPLICATION_MAX_SCHEMA_VERSION,
            "records": [r.as_dict() for r in records],
            # True when the user forgot this device and nothing has been put
            # on it since. An empty reply on its own means "keep your copies,
            # Restore may want them"; this says the empty is deliberate, and
            # the device drops its copies. Older apps ignore the key.
            "owner_forgotten": forgotten,
        }
    )
    # Said once. The device drops its copies on this reply, and a device
    # that pairs again under the same id must read as a normal owner after
    # it, or the preset move would stop at "forgotten" for good.
    if forgotten:
        store.acknowledge_forgotten(ctx.watch_id)
    return reply


async def _op_complications_restore(ctx: _OpContext) -> Response:
    """Seed an empty HA collection from the watch's last accepted replica.

    Recovery only (integration reinstalled, store wiped). Refused with a
    signed 409 when HA already holds live complications for this owner, so a
    stale watch can never overwrite the panel's data. Not an editing path.

    Body: {"documents": [<CustomComplicationConfig JSON>, ...]}
    Reply: {"ok", "token", "records",
            "skipped": [{"id", "message", "library"}, ...]}

    ``skipped`` lists the documents left out of this watch because an earlier
    one already holds their slot for the same shape; the rest are restored.
    Each left-out design is kept in the Library (``library`` is ``"kept"``),
    or was there already (``"existing"``), so it can be put back from the
    panel (see ``ComplicationStore.restore``). Watch builds that predate the
    field read only ``ok`` and ignore it.
    """
    documents = ctx.payload.get("documents")
    if not isinstance(documents, list):
        return Response(status=400, text="documents must be a list")
    store = ctx.domain_data.complication_store
    skipped: list[dict[str, str]] = []
    try:
        records = store.restore(
            ctx.watch_id,
            documents,
            updated_by=f"watch-restore:{ctx.watch_id}",
            skipped=skipped,
        )
    except ComplicationConflictError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message}, status=409
        )
    except ComplicationStoreError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message}, status=400
        )
    if skipped:
        # The watch drops what HA did not take on its next pull, so this log
        # line says where a left-out design went.
        _LOGGER.warning(
            "Restore for %s left out %d complication(s) whose slot was taken, "
            "keeping them in the Library: %s",
            ctx.watch_id,
            len(skipped),
            "; ".join(f'{s["id"]}: {s["message"]}' for s in skipped),
        )
    return ctx.signed_json(
        {
            "ok": True,
            "token": store.owner_token(ctx.watch_id),
            "records": [r.as_dict() for r in records],
            "skipped": skipped,
        }
    )


async def _op_complications_create(ctx: _OpContext) -> Response:
    """Create complication documents alongside whatever the owner already has.

    The iPhone's one-time preset transfer signs with the watch's pair and
    posts the converted documents here, so unlike ``complications_restore``
    this must coexist with records the panel already authored.

    Body: {"documents": [<CustomComplicationConfig JSON>, ...]}
    Reply: {"ok", "token", "results": [{"id", "slotIndex", "status", "message"?}]}

    Two phases. Structural problems (bad shape, duplicate id/slot inside the
    batch, over the per-owner cap) refuse the whole batch with a signed 400
    and write nothing, so a clean retry is always possible. Per-document
    outcomes then commit in order: "created", "exists" (same id already live,
    the idempotent-retry case; document ids are stable across retries),
    "slot_conflict" (a different live record holds the slot), or "error"
    (the id was deleted on the server; never revive a tombstone).

    Slot conflicts are checked against live records only, never against the
    owner's reported preset slots: at transfer time the presets being handed
    over are still in the report, and the app guarantees it is transferring
    exactly those slots.
    """
    documents = ctx.payload.get("documents")
    if not isinstance(documents, list) or not documents:
        return ctx.signed_json(
            {
                "ok": False,
                "error": "invalid",
                "message": "documents must be a non-empty list",
            },
            status=400,
        )
    store = ctx.domain_data.complication_store

    validated: list[tuple[str, dict[str, Any]]] = []
    batch_ids: set[str] = set()
    # A slot holds at most one document per shape, so two documents in one
    # batch may share a slot number when they draw different shapes (the
    # preset move wizard writes one document per shape at the preset's slot).
    batch_shapes: set[tuple[int, str]] = set()
    try:
        for document in documents:
            cleaned = validate_document(document)
            doc_id = str(uuid.UUID(cleaned["id"])).upper()
            if doc_id in batch_ids:
                raise ComplicationValidationError(f"duplicate document id {doc_id}")
            slot = cleaned["slotIndex"]
            shapes = {(slot, shape) for shape in shapes_of(cleaned)}
            if shapes & batch_shapes:
                raise ComplicationValidationError(
                    f"duplicate slotIndex {slot} in the batch"
                )
            batch_ids.add(doc_id)
            batch_shapes |= shapes
            validated.append((doc_id, cleaned))
    except ComplicationStoreError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message}, status=400
        )

    live = store.list(ctx.watch_id)
    live_by_id = {r.id: r for r in live}
    new_creates = sum(1 for doc_id, _ in validated if doc_id not in live_by_id)
    if len(live) + new_creates > COMPLICATION_MAX_PER_OWNER:
        return ctx.signed_json(
            {
                "ok": False,
                "error": "invalid",
                "message": (
                    f"batch would exceed {COMPLICATION_MAX_PER_OWNER} "
                    "complications for this owner"
                ),
            },
            status=400,
        )

    results: list[dict[str, Any]] = []
    for doc_id, document in validated:
        slot = document["slotIndex"]
        outcome: dict[str, Any] = {"id": doc_id, "slotIndex": slot}
        if doc_id in live_by_id:
            outcome["status"] = "exists"
        elif store.get(ctx.watch_id, doc_id) is not None:
            outcome["status"] = "error"
            # ``reason`` is the machine-readable half: the app used to match
            # the word "deleted" in the message, which any other store error
            # mentioning a deletion would also have matched.
            outcome["reason"] = "deleted"
            outcome["message"] = "id was deleted on the server"
        else:
            shapes = shapes_of(document)
            slot_holder = next(
                (
                    r
                    for r in live
                    if (r.document or {}).get("slotIndex") == slot
                    and shapes_of(r.document) & shapes
                ),
                None,
            )
            if slot_holder is not None:
                outcome["status"] = "slot_conflict"
                outcome["message"] = f"slot {slot} is held by {slot_holder.id}"
            else:
                try:
                    record = store.save(
                        ctx.watch_id,
                        document,
                        base_revision=None,
                        updated_by=f"app-import:{ctx.watch_id}",
                    )
                except ComplicationStoreError as err:
                    outcome["status"] = "error"
                    outcome["message"] = err.message
                else:
                    outcome["status"] = "created"
                    # Claim the slot for later collision checks in this batch.
                    live.append(record)
                    live_by_id[record.id] = record
        results.append(outcome)

    return ctx.signed_json(
        {
            "ok": True,
            "token": store.owner_token(ctx.watch_id),
            "results": results,
        }
    )


async def _op_complications_move_status(ctx: _OpContext) -> Response:
    """What this owner holds and what its watch has applied, changing nothing.

    The iPhone's preset move signs with the watch's pair and needs two things
    before it may delete a preset: which of its derived document ids are live
    or tombstoned (to send only what is missing), and whether the watch has
    applied the token its create returned (proof the face already draws the
    document). ``complications_sync`` answers the first but not the second,
    and a pull signed as the watch stamps ``last_sync`` and would overwrite
    the watch's own reports, so the move must never call it. This op reads
    and returns; it stamps no sync, records no ack, touches no report.

    Body: {}
    Reply: {"ok", "token", "applied_token", "owner_forgotten",
            "max_schema_version", "max_per_owner", "live_count",
            "tombstone_count",
            "live": [{"id", "name", "slotIndex", "shapes"}],
            "tombstones": [<id>, ...]}

    ``applied_token`` is ``None`` when the watch has never acked. The cap
    counts live records only; ``tombstone_count`` is there so the app can
    tell "full" from "mostly deleted" in what it shows the user.
    """
    store = ctx.domain_data.complication_store
    live: list[dict[str, Any]] = []
    tombstones: list[str] = []
    for record in store.list(ctx.watch_id, include_deleted=True):
        if record.deleted:
            tombstones.append(record.id)
            continue
        document = record.document or {}
        live.append(
            {
                "id": record.id,
                "name": document.get("name", ""),
                "slotIndex": document.get("slotIndex"),
                "shapes": sorted(shapes_of(document)),
            }
        )
    return ctx.signed_json(
        {
            "ok": True,
            "token": store.owner_token(ctx.watch_id),
            "applied_token": store.applied_token(ctx.watch_id),
            "owner_forgotten": store.is_forgotten(ctx.watch_id),
            "max_schema_version": COMPLICATION_MAX_SCHEMA_VERSION,
            "max_per_owner": COMPLICATION_MAX_PER_OWNER,
            "live_count": len(live),
            "tombstone_count": len(tombstones),
            "live": live,
            "tombstones": tombstones,
        }
    )


# ── watch config (a watch's pages, settings, menus, voice, notification style,
#    status pages and Control Center list, kept in Home Assistant)
#
# Three parties: the iPhone mirror writes a record with the put op, the panel
# writes one over the WebSocket (``watch_config_ws.py``), and the watch reads
# its own with the get op. The watch writes two things back with the put op:
# its ``behavior`` record when the Connect via choice changes on the watch,
# patching only ``serverMode``, and a seed (``seed: true``): its own watch
# settings or notification style, sent once when Home Assistant holds no
# record of that kind, so the panel shows what the watch really uses. It also
# sends its list of installed voices (watch_voices_put, below), which the
# panel's voice picker reads.


def _watch_config_refusal(ctx: _OpContext, err: WatchConfigStoreError) -> Response:
    """The signed reply for a refused watch_config op.

    A conflict is the one refusal with a fixed shape, because the phone acts on
    it: the stored revision and hash, so it can tell "someone else saved" from
    "my own earlier upload landed and the reply was lost" (the hash is then its
    own). ``hash`` is null when there is no record. Everything else carries the
    store's code and message, as the complication ops do.
    """
    if isinstance(err, WatchConfigConflictError):
        return ctx.signed_json(
            {
                "ok": False,
                "error": "conflict",
                "revision": err.revision,
                "hash": err.hash,
            },
            status=409,
        )
    status = 503 if isinstance(err, WatchConfigUnavailableError) else 400
    return ctx.signed_json(
        {"ok": False, "error": err.code, "message": err.message}, status=status
    )


def _note_main_house(ctx: _OpContext, kind: str) -> None:
    """Keep whether this home is the watch's main house, from one get.

    A watch with several homes takes its watch settings and notification
    style from one of them, its main house, and pulls neither from any
    other. Every get it sends another home carries ``"main_house": false``,
    which marks the watch's entry so the panel says where its settings come
    from instead of offering them here. A get of ``behavior`` without that
    field clears the mark: only the main house is ever asked for it, by the
    watch or by the iPhone signing for it, and a watch with one home, or an
    app from before the field, asks every home it has. Any other get, and any
    value but ``false``, leaves the mark as it is. Never a reason to refuse.

    Never for an iPhone signing as itself (phone pages): a phone has no main
    house. It follows the home it is viewing, and each home holds the phone's
    own settings, so its entry is never marked, whatever the get says. A
    ``false`` there would have the panel send the phone's settings elsewhere.
    """
    if _caller_is_iphone(ctx):
        return
    if ctx.payload.get("main_house") is False:
        main_house = False
    elif kind == "behavior":
        main_house = True
    else:
        return
    ctx.domain_data.widget_secret_store.note_main_house(ctx.watch_id, main_house)


def _phone_style_record(ctx: _OpContext, kind: Any) -> Any:
    """What an iPhone signing as itself reads of its watches, or None.

    Step 6: the phone no longer signs as its watch to read the style it draws
    alerts with. For kind ``notification_style`` from an iPhone entry bound to
    a Home Assistant user, the record is the one saved last among the watches
    whose Fast alerts reach this phone (its user's watches, see
    `phone_watch_ids`); a tie on the save time goes to the higher revision,
    then the higher id. Kind ``voice`` (capability ``phone_voice_read``) reads
    the same way, and also for a phone bound to no user, which
    `phone_watch_ids` gives only the unbound watches that name it as their
    owner. None (the get answers as for any signer, from the signer's own
    record) for any other kind, a watch, a phone bound to no user reading the
    style, or when none of those watches holds a record. A watch whose stored
    config could not be read is skipped.
    """
    if kind not in ("notification_style", "voice") or not _caller_is_iphone(ctx):
        return None
    secrets = ctx.domain_data.widget_secret_store
    caller = secrets.get(ctx.watch_id)
    if kind == "notification_style" and getattr(caller, "user_id", None) is None:
        return None
    return ctx.domain_data.watch_config_store.newest_record(
        phone_watch_ids(secrets.all_entries, ctx.watch_id), kind
    )


def _phone_watch_settings_owner(ctx: _OpContext, reading: bool = False) -> tuple[str | None, Response | None]:
    """Whose record a get or a put is about.

    The signer's own, as ever: ``(signer, None)``, whatever else the body
    names. One exception (capability ``phone_watch_settings``): an iPhone
    signing as itself, for kind ``behavior``, with an ``owner_watch_id``,
    reads or saves the settings of one of its user's watches, the ones
    ``phone_pages_offer`` lists (`phone_watch_ids`): ``(watch id, None)``.
    Kinds ``notification_style`` and ``voice`` take it the same way
    (capability ``phone_watch_look``), and so do ``rooms`` and, when
    ``reading`` (a get), ``pages`` (capability ``phone_watch_rooms``): a put
    of pages that names a watch still saves the iPhone's own. Such a body
    naming any other watch is refused and nothing is read or written,
    ``(None, refusal)``:

    - a watch that is not one of the phone's: 403 ``not_owner``;
    - for ``behavior`` and ``notification_style``, a watch that takes them
      from another home (its entry's ``main_house`` is false): 400
      ``not_main_house``. The watch never pulls those from this home, so a
      save here would never reach it. A voice record is each home's own, so
      ``voice`` is never refused for it.
    - for ``rooms``, a watch that takes its settings from this home: 400
      ``main_house``. Its rooms ride in its ``behavior`` record here, and a
      ``rooms`` record would never reach it.

    A watch, or any other kind, that names an owner is not refused: the name
    is ignored, as it always was, and the signer's own record is meant.
    """
    raw = ctx.payload.get("owner_watch_id")
    kind = ctx.payload.get("kind")
    kinds = ("behavior", "notification_style", "voice", "rooms") + (("pages",) if reading else ())
    if raw is None or kind not in kinds or not _caller_is_iphone(ctx):
        return ctx.watch_id, None

    def refuse(error: str, message: str, status: int = 400) -> tuple[None, Response]:
        return None, ctx.signed_json({"ok": False, "error": error, "message": message}, status=status)

    secrets = ctx.domain_data.widget_secret_store
    if not isinstance(raw, str) or raw not in phone_watch_ids(secrets.all_entries, ctx.watch_id):
        return refuse("not_owner", f"That watch is not one of this {_phone_noun(ctx)}'s watches.", 403)
    main_house = getattr(secrets.get(raw), "main_house", True) is not False
    if kind in ("behavior", "notification_style") and not main_house:
        return refuse("not_main_house", "That watch takes its settings from its main home.")
    if kind == "rooms" and main_house:
        return refuse("main_house", "That watch keeps its rooms with its settings in this home.")
    return raw, None


async def _op_watch_config_get(ctx: _OpContext) -> Response:
    """The caller's stored watch config of one kind.

    The owner is always the id that signed the request, so a device can only
    ever read its own record: the phone signing with the watch's pair, or the
    watch itself pulling with that same signature (the record may have come
    from the iPhone mirror or from the panel). One exception (step 6): an
    iPhone signing as itself for ``notification_style`` or ``voice`` reads the
    newest record among its user's watches, read only (`_phone_style_record`).

    Body:  {"kind": "pages" | "behavior" | "catalog" | "menus" | "voice"
                    | "notification_style" | "status_pages"
                    | "control_center" | "rooms",
            "since_revision": <int>?, "unreadable_revision": <int>?,
            "reason": <str>?, "main_house": false?, "observer": true?}
    Reply: {"ok": true, "kind", "revision", "hash", "short_hash", "updated_at",
            "document"?}

    ``hash`` is the record's full SHA-256 (64 hex digits), which the iPhone
    mirror compares with its own. ``short_hash`` is its first 16 digits
    (``watch_config_store.short_hash``), the value the delta reply's
    ``watch_config_hashes`` names for this kind: what a watch keeps beside
    the revision it applied.

    ``main_house`` changes nothing in the reply; it is kept on the watch's
    entry (`_note_main_house`).

    ``owner_watch_id`` (capability ``phone_watch_settings``) is an iPhone
    reading the settings of one of its user's watches
    (`_phone_watch_settings_owner`). The reply is the watch's record, read as
    an observer reads: no delivery mark, no report, no main house note. With
    no record it also says ``may_start``: whether this iPhone may make the
    watch's first one (`_phone_may_start_watch_settings`).

    ``observer: true`` is the iPhone reading, whichever key signs it: it may
    sign with its watch's pair, and that read is not the watch collecting
    anything. The reply is the same, but the get leaves no trace: no
    delivery mark, no ``unreadable_revision`` report filed, and no main house
    note (not even for ``main_house: false``). Only ``true`` counts; any
    other value is ignored.

    ``document`` is left out when ``since_revision`` equals the stored
    revision, so an up-to-date device downloads a few bytes rather than its
    whole config on every check. With no record the reply is
    ``revision: 0`` with ``hash``, ``short_hash`` and ``updated_at`` null
    and no document. The save history is never sent.

    Every reply about a stored record, but an observer's, marks that revision
    delivered, whether it carried the document or said "you already have
    it": either way the device now holds it. That is what the panel reads to tell a panel save
    that is still waiting from one the watch or the phone has collected.
    An iPhone pulling its own pages (phone pages) marks them the same way:
    the record is its own, so the mark says the phone holds that save.

    The one exception is ``unreadable_revision``: "I fetched this revision of
    this kind and could not decode it", sent only by a device that sees the
    ``watch_config_reject_report`` capability. When it is the stored revision
    the record keeps it as ``rejected_revision`` (the panel then says the
    device could not read that save and offers an earlier one), and this get
    does not count as a delivery of it. Any other value is stale and ignored.
    The reply is the same either way. A value that is not a non-negative
    integer is refused, like a bad ``since_revision``.

    ``reason`` rides beside ``unreadable_revision``: the device's own few
    words for why it could not use the save ("too large for the watch"). It
    is kept with the report as ``rejected_reason`` and shown by the panel.
    It is optional and never refused: anything but a string, or an empty
    one, reads as no reason, and a long one is cut
    (``watch_config_store.reject_reason``). Without ``unreadable_revision``
    it is ignored.

    A get whose ``since_revision`` is the stored revision, with no report
    about it, is the device saying it holds that revision: it read and
    applied it. That delivery is marked confirmed, which clears a standing
    ``rejected_revision`` (the device could not read the save once and has
    read it since, after an app update for instance). A get that carried the
    document out is not a confirmation and leaves the report standing.
    """
    raw_since = ctx.payload.get("since_revision")
    if raw_since is not None and (
        isinstance(raw_since, bool) or not isinstance(raw_since, int) or raw_since < 0
    ):
        return _watch_config_refusal(
            ctx,
            WatchConfigValidationError("since_revision must be a non-negative integer"),
        )
    unreadable = ctx.payload.get("unreadable_revision")
    if unreadable is not None and (
        isinstance(unreadable, bool)
        or not isinstance(unreadable, int)
        or unreadable < 0
    ):
        return _watch_config_refusal(
            ctx,
            WatchConfigValidationError(
                "unreadable_revision must be a non-negative integer"
            ),
        )
    kind = ctx.payload.get("kind")
    store = ctx.domain_data.watch_config_store
    owner, refusal = _phone_watch_settings_owner(ctx, reading=True)
    if refusal is not None:
        return refusal
    if isinstance(owner, str) and not await store.async_ensure_saved(owner):
        # A record Home Assistant could not write is not answered as held:
        # the phone would take it as its move done and delete its key.
        return _watch_config_refusal(
            ctx,
            WatchConfigUnavailableError("Home Assistant could not save to its disk. Try again in a moment."),
        )
    if owner != ctx.watch_id:
        # An iPhone reading its watch's settings: the watch has not collected
        # anything, so nothing is marked.
        try:
            watch_record = store.get(owner, kind)
        except WatchConfigStoreError as err:
            return _watch_config_refusal(ctx, err)
        if watch_record is None:
            return ctx.signed_json(
                {
                    "ok": True,
                    "kind": kind,
                    "revision": 0,
                    "hash": None,
                    "short_hash": None,
                    "updated_at": None,
                    # A home's rooms record the iPhone may start, as the
                    # panel may; the settings only by the rule below.
                    "may_start": kind == "rooms"
                    or (kind == "behavior" and _phone_may_start_watch_settings(ctx, owner)),
                }
            )
        watch_reply: dict[str, Any] = {
            "ok": True,
            "kind": kind,
            "revision": watch_record.revision,
            "hash": watch_record.hash,
            "short_hash": short_hash(watch_record.hash),
            "updated_at": watch_record.updated_at,
        }
        if raw_since != watch_record.revision:
            watch_reply["document"] = watch_record.document
        return ctx.signed_json(watch_reply)
    phone_record = _phone_style_record(ctx, kind)
    if phone_record is not None:
        # Step 6, the phone's read of its user's notification style or voice.
        # Read only: no delivery mark (the watch has not collected it), no report
        # filed, and the phone's entry is no house of any watch.
        reply = {
            "ok": True,
            "kind": kind,
            "revision": phone_record.revision,
            "hash": phone_record.hash,
            "short_hash": short_hash(phone_record.hash),
            "updated_at": phone_record.updated_at,
        }
        if raw_since != phone_record.revision:
            reply["document"] = phone_record.document
        return ctx.signed_json(reply)
    try:
        record = store.get(ctx.watch_id, kind)
    except WatchConfigStoreError as err:
        return _watch_config_refusal(ctx, err)
    observer = ctx.payload.get("observer") is True
    if not observer:
        _note_main_house(ctx, kind)
    if record is None:
        return ctx.signed_json(
            {
                "ok": True,
                "kind": kind,
                "revision": 0,
                "hash": None,
                "short_hash": None,
                "updated_at": None,
            }
        )
    reply: dict[str, Any] = {
        "ok": True,
        "kind": kind,
        "revision": record.revision,
        "hash": record.hash,
        "short_hash": short_hash(record.hash),
        "updated_at": record.updated_at,
    }
    if raw_since != record.revision:
        reply["document"] = record.document
    response = ctx.signed_json(reply)
    # After the reply is built, so a reply that failed to serialize never
    # counts as a delivery (or files a report). A report about the stored
    # revision takes the place of the delivery; a stale one leaves it as usual.
    # An observer's read does neither.
    if observer:
        return response
    store.note_multiple_pages(ctx.watch_id, kind, ctx.payload.get("multiple_pages"))
    if unreadable is None or not store.report_unreadable(
        ctx.watch_id, kind, unreadable, ctx.payload.get("reason")
    ):
        store.mark_delivered(
            ctx.watch_id,
            kind,
            record.revision,
            confirmed=raw_since == record.revision,
        )
    return response


async def _op_move_finished(ctx: _OpContext) -> Response:
    """An iPhone says its move for one watch is finished.

    The iPhone sends this once it has retired its copy of the watch's key.
    Until now only a person or the 24 hour grace ended the wait, so a phone with
    nothing to move left the watch waiting on a phone that was already done.

    Body:  {"watch_id": <str>}
    Reply: {"ok": true, "watch_id": <str>, "changed": <bool>, "polling": <bool>}

    Signed as the iPhone itself. Only the iPhone the watch names as its owner
    (``owner_iphone_id``) may do this. Anyone else gets a signed 403
    ``not_an_iphone`` (a watch) or ``not_owner`` (another iPhone, an unknown id,
    or an id that is not a watch), and nothing changes. A body with no usable id
    is a signed 400 ``invalid_watch``.

    The file is written before the reply, so a 200 outlives a restart. The same
    call again answers 200 with ``changed`` false, and writes and wakes nothing.
    A first call wakes the watch's parked poll, as the panel's button does, and
    that poll answers ``may_await_move: false``. A phone's later upload for a
    kind with no record still lands. Writes no record.

    It also ends the wait of the iPhone's other watches on this home, and wakes
    their polls: it holds one watch's pair per home, so it can never move for
    them. The reply speaks only of the named watch.
    """
    if not _caller_is_iphone(ctx):
        return ctx.signed_json(
            {"ok": False, "error": "not_an_iphone", "message": "Only an iPhone finishes a move."},
            status=403,
        )
    watch_id = ctx.payload.get("watch_id")
    if not isinstance(watch_id, str) or not watch_id:
        return ctx.signed_json(
            {"ok": False, "error": "invalid_watch", "message": "watch_id is required"},
            status=400,
        )
    secrets = ctx.domain_data.widget_secret_store
    changed = secrets.finish_move(watch_id, ctx.watch_id)
    if changed is None:
        return ctx.signed_json(
            {"ok": False, "error": "not_owner", "message": "This iPhone does not own that watch."},
            status=403,
        )
    others = secrets.finish_moves_of_other_watches(watch_id, ctx.watch_id)
    coordinator = getattr(ctx.domain_data, "coordinator", None)
    polling = bool(coordinator is not None and coordinator.is_polling(watch_id))
    if changed or others:
        await secrets.async_save_now()
        if coordinator is not None:
            for ended in ([watch_id] if changed else []) + others:
                coordinator.wake_watch(ended)
    return ctx.signed_json(
        {"ok": True, "watch_id": watch_id, "changed": changed, "polling": polling}
    )


async def _op_watch_config_put(ctx: _OpContext) -> Response:
    """Save the caller's watch config of one kind, compare-and-swap.

    The iPhone mirror's write, the watch's own ``behavior`` write when
    Connect via changes on the watch, and the watch's seed. The panel writes
    over the WebSocket instead.

    Body:  {"kind": "pages" | "behavior" | "catalog" | "menus" | "voice"
                    | "notification_style" | "status_pages"
                    | "control_center" | "rooms",
            "base_revision": <int>, "hash": <sha256 hex>, "document": {...},
            "force": <bool>?, "seed": true?}
    Reply: {"ok": true, "revision": <int>}
    Refusal: signed 409 {"ok": false, "error": "conflict", "revision", "hash"}
             when ``base_revision`` is not the stored revision (0 for no
             record) and ``force`` is not true; signed 400 for a malformed
             request; signed 503 when the stored file could not be read.

    A device saving a first record as a watch (the phone's move signs as the
    watch, and the watch's seed does too) hears 200 only once the record is on
    disk (``async_save_first_record``). The phone stamps the kind and deletes
    its key on that 200, and never sends the kind again. It happens once per
    kind, so the cost is small.

    ``seed: true`` (capability ``watch_config_seed``) is a watch sending its
    own copy of ``behavior`` or ``notification_style`` once, when its get
    answered no record: it makes the first record and nothing else (base 0,
    no force), meets the usual 409 when someone made one first, and is a
    signed 400 ``awaiting_move`` while the watch's iPhone may still move its
    own setup here. Only ``true`` counts; any other value is no seed.

    ``hash`` is the client's own SHA-256 of the document, kept as given and
    handed back by get; the server never recomputes it (see
    ``watch_config_store.py`` for why). ``updated_by`` is the signing id, and
    the saved revision counts as delivered: the device that wrote it holds it.

    An iPhone signing as itself saves its own records (phone pages): a kind
    it may not own is a signed 400 ``not_for_iphone``, and its ``behavior``
    keeps only the phone's settings, hashed by the server when that drops a
    key (``WatchConfigStore.put``).

    ``owner_watch_id`` (capability ``phone_watch_settings``) is an iPhone
    saving the settings of one of its user's watches
    (`_phone_watch_settings_owner`), over the record the watch already has.
    A watch with none gets its first record from the iPhone only on base
    revision 0 and when `_phone_may_start_watch_settings` says so (it runs
    only the standard settings and no move may still come); any other is a
    signed 400 ``no_record`` (its first record is then its own seed, the move
    or the panel's). ``force`` is never taken. The save
    names the phone as its writer, is not marked delivered (the watch has not
    collected it), and wakes the watch's poll as any save does.
    """
    owner, refusal = _phone_watch_settings_owner(ctx)
    if refusal is not None:
        return refusal
    if owner != ctx.watch_id:
        return await _phone_put_watch_settings(ctx, owner)
    store = ctx.domain_data.watch_config_store
    first = not _caller_is_iphone(ctx) and store.holds_no_record(
        ctx.watch_id, ctx.payload.get("kind")
    )
    # A library page this device does not pick is edited only by the rule a
    # panel save follows, answered by the device's bound user. The lookup is
    # an in-memory dictionary read, not I/O.
    user = await ctx.hass.auth.async_get_user(ctx.user_id) if ctx.user_id else None
    admin = bool(user is not None and user.is_active and user.is_admin)
    secrets = ctx.domain_data.widget_secret_store
    try:
        record = store.put(
            ctx.watch_id,
            ctx.payload.get("kind"),
            ctx.payload.get("document"),
            document_hash=ctx.payload.get("hash"),
            base_revision=ctx.payload.get("base_revision"),
            force=ctx.payload.get("force", False),
            seed=ctx.payload.get("seed") is True,
            updated_by=ctx.watch_id,
            may_take=lambda owners: device_may_take_item(
                secrets, ctx.watch_id, ctx.user_id, admin, owners
            ),
        )
    except WatchConfigStoreError as err:
        return _watch_config_refusal(ctx, err)
    if first and not await store.async_save_first_record(ctx.watch_id):
        # The record stays in memory and is written again by the next get
        # (`async_ensure_saved`), but a 200 here would let the phone delete
        # its key over a record a restart may lose.
        return _watch_config_refusal(
            ctx,
            WatchConfigUnavailableError("Home Assistant could not save to its disk. Try again in a moment."),
        )
    return ctx.signed_json({"ok": True, "revision": record.revision})


def _phone_may_start_watch_settings(ctx: _OpContext, owner: str) -> bool:
    """Whether an iPhone may make the first settings record of its watch
    ``owner``, which has none: the watch said it runs only the standard
    settings (``standard_settings``), so a first record of the defaults and
    the iPhone's change loses nothing of its own, and no iPhone may still
    move its setup here (`WidgetSecretStore.may_await_move`), which that
    record would leave nothing to send. A watch with settings of its own
    sends them first as its seed, and one that never said waits for that.
    """
    secrets = ctx.domain_data.widget_secret_store
    entry = secrets.get(owner)
    if getattr(entry, "standard_settings", None) is not True:
        return False
    return not secrets.may_await_move(owner)


async def _phone_put_watch_settings(ctx: _OpContext, owner: str) -> Response:
    """The save half of `_op_watch_config_put` for an iPhone writing its
    watch's settings, once `_phone_watch_settings_owner` named the watch.

    A watch with no settings record gets its first one from the iPhone only
    on base revision 0 and only when `_phone_may_start_watch_settings` says
    so (the get says it too, as ``may_start``); else it is a signed 400
    ``no_record``. Such a first record is on disk before the 200, as the
    watch's own seed is (``async_save_first_record``). A watch with no
    notification look or voice record never gets its first one from the
    iPhone (``no_record``): the watch seeds both itself, and the get's
    ``may_start`` is false for them. A home's ``rooms`` record the iPhone may
    start on base revision 0, as the panel may. Pages never come here: the
    iPhone only reads a watch's pages."""
    store = ctx.domain_data.watch_config_store
    kind = ctx.payload.get("kind")
    first = store.holds_no_record(owner, kind)
    if first and not (
        ctx.payload.get("base_revision") == 0
        and (kind == "rooms" or (kind == "behavior" and _phone_may_start_watch_settings(ctx, owner)))
    ):
        return ctx.signed_json(
            {"ok": False, "error": "no_record", "message": "That watch has no settings in Home Assistant yet."},
            status=400,
        )
    try:
        record = store.put(
            owner,
            ctx.payload.get("kind"),
            ctx.payload.get("document"),
            document_hash=ctx.payload.get("hash"),
            base_revision=ctx.payload.get("base_revision"),
            force=False,
            updated_by=ctx.watch_id,
            writer_holds=False,
        )
    except WatchConfigStoreError as err:
        return _watch_config_refusal(ctx, err)
    if first and not await store.async_save_first_record(owner):
        return _watch_config_refusal(
            ctx,
            WatchConfigUnavailableError("Home Assistant could not save to its disk. Try again in a moment."),
        )
    return ctx.signed_json({"ok": True, "revision": record.revision})


def _not_an_iphone(ctx: _OpContext) -> Response:
    return ctx.signed_json(
        {
            "ok": False,
            "error": "not_an_iphone",
            "message": f"Only {_a_phone(ctx)} takes a watch's pages.",
        },
        status=403,
    )


def _owner_has_pages(store: Any, owner_id: str) -> bool:
    """Whether an owner's pages record lists a page of its own (a system
    page does not count). An unreadable record counts as none."""
    try:
        record = store.get(owner_id, "pages")
    except WatchConfigStoreError:
        return False
    return record is not None and bool(listed_page_ids(record.document))


def _owner_shown_page_count(store: Any, owner_id: str) -> int:
    """How many of an owner's pages its device shows: listed pages (no
    system page) that are not hidden. An unreadable record counts as none."""
    try:
        record = store.get(owner_id, "pages")
    except WatchConfigStoreError:
        return 0
    if record is None or not isinstance(record.document, dict):
        return 0
    listed = set(listed_page_ids(record.document))
    pages = record.document.get("pages")
    return sum(
        1
        for page in (pages if isinstance(pages, list) else [])
        if isinstance(page, dict)
        and page.get("id") in listed
        and page.get("isHidden") is not True
    )


def _home_name(hass: Any) -> str | None:
    """What Home Assistant calls itself, trimmed; None when it has no name."""
    name = getattr(getattr(hass, "config", None), "location_name", None)
    if not isinstance(name, str):
        return None
    return name.strip() or None


async def _op_phone_pages_offer(ctx: _OpContext) -> Response:
    """What the iPhone's ask-once pages screen offers (linked pages, app repo
    ``docs/linked_pages_plan_2026-10.md``).

    Body:  {}
    Reply: {"ok": true, "has_pages": <bool>, "home_name": <str or null>,
            "watches": [{"id", "name", "has_pages", "last_seen_seconds",
                         "app_version", "app_build", "shown_pages"}]}

    ``home_name`` is what Home Assistant calls itself (its
    ``location_name``, as a pairing reply gives it), null when it has none.
    The iPhone shows it on the top card of its Settings, since an iPhone
    paired before the name was sent holds only the home's address.

    ``has_pages`` is whether the phone's own pages record lists a page;
    ``watches`` are its user's watches (`phone_watch_ids`), each with its
    name as its user sees it (``paired_device_name``: a rename on its
    device page wins, never how it paired), whether it lists a page, and
    how long since it last polled (the phone's Apple Watch page), the
    same answer as the panel's chip (`_seconds_since_poll`), null for a
    watch never heard from. ``app_version`` and ``app_build`` are what the
    watch last reported (pairing, then ``update_metadata`` after each app
    update), null when it never said; ``shown_pages`` is how many pages it
    shows (`_owner_shown_page_count`). ``platform`` is what the watch runs
    (``watchos`` or ``wearos``, ``watchos`` for one that never said), so an
    Android phone can tell an Apple Watch from a Wear OS watch.
    Refused ``not_an_iphone`` (403) for a watch.
    """
    secrets = ctx.domain_data.widget_secret_store
    store = ctx.domain_data.watch_config_store
    if secrets is None or store is None or not _caller_is_iphone(ctx):
        return _not_an_iphone(ctx)
    entries = secrets.all_entries
    device_registry = dr.async_get(ctx.hass)
    coordinator = getattr(ctx.domain_data, "coordinator", None)

    def seen_seconds(watch_id: str) -> int | None:
        if coordinator is None:
            return None
        seconds = _seconds_since_poll(ctx.hass, coordinator, watch_id)
        return None if seconds is None else round(seconds)

    return ctx.signed_json(
        {
            "ok": True,
            # A first link the disk refused is held in memory only: the phone
            # keeps offering the watch's pages, with its error line, until
            # the record lands (`holds_unsaved`).
            "has_pages": not store.holds_unsaved(ctx.watch_id)
            and _owner_has_pages(store, ctx.watch_id),
            "home_name": _home_name(ctx.hass),
            "watches": [
                {
                    "id": watch_id,
                    "name": paired_device_name(
                        device_registry, entries.get(watch_id), watch_id
                    ),
                    # A watch whose record the disk refused offers nothing
                    # yet: the link would be refused (`async_ensure_saved`),
                    # and the phone says the move is still running instead.
                    "has_pages": not store.holds_unsaved(watch_id)
                    and _owner_has_pages(store, watch_id),
                    "last_seen_seconds": seen_seconds(watch_id),
                    "app_version": getattr(entries.get(watch_id), "app_version", None),
                    "app_build": getattr(entries.get(watch_id), "app_build", None),
                    "shown_pages": 0
                    if store.holds_unsaved(watch_id)
                    else _owner_shown_page_count(store, watch_id),
                    # What the watch runs (`device_platform.py`), so the
                    # phone names it as an Apple Watch or a Wear OS watch.
                    "platform": _entry_platform(entries.get(watch_id), "watch"),
                }
                for watch_id in phone_watch_ids(entries, ctx.watch_id)
            ],
        }
    )


def _own_items_only(ctx: _OpContext, secrets: Any) -> Callable[[list[str]], bool]:
    """Whether a page the library holds under the id of one being copied is
    this user's to use again (``device_may_take_item``). Their administrator's
    right is left aside: a copy is as good, and it takes nobody's page."""
    return lambda owners: device_may_take_item(secrets, ctx.watch_id, ctx.user_id, False, owners)


async def _op_phone_pages_link_watch(ctx: _OpContext) -> Response:
    """Give the iPhone that signs a copy of every page of one of the user's
    watches ("Use pages from <watch>").

    Body:  {"watch_id": <str>}
    Reply: {"ok": true, "pages": <how many of the watch's pages the phone has>}

    A page is for one kind of device (``WatchConfigStore.link_device``), so
    each page of the watch but its system pages is copied once, under the
    same page id, and an edit on either never reaches the other. The phone
    gets every status page of the watch too, and, for a kind it has no
    record of, the watch's menus, both the same ones from then on, and its
    rooms, given once.
    The phone's parked poll wakes with the new revisions. Refused
    ``not_an_iphone`` (403) for a watch, ``invalid_watch`` (400) for a watch
    that is not one of the phone's user's, and ``no_pages`` (400) for a watch
    that shows no page (all hidden, or gone since the offer); nothing is
    written then. The 409
    for ``id_taken`` stays below but no longer happens: one id is one
    library page.

    A first link, for a phone with no pages record yet, is on disk before the
    reply, as the phone does not offer it again after a 200. A later link
    keeps the debounce. A slow write changes no reply; one the disk refused
    is a signed 503 ``unavailable`` (``async_save_before_reply``).
    """
    secrets = ctx.domain_data.widget_secret_store
    store = ctx.domain_data.watch_config_store
    if secrets is None or store is None or not _caller_is_iphone(ctx):
        return _not_an_iphone(ctx)
    watch_id = ctx.payload.get("watch_id")
    if not isinstance(watch_id, str) or watch_id not in phone_watch_ids(
        secrets.all_entries, ctx.watch_id
    ):
        return ctx.signed_json(
            {
                "ok": False,
                "error": "invalid_watch",
                "message": f"watch_id must be one of this {_phone_noun(ctx)}'s watches",
            },
            status=400,
        )
    if not await store.async_ensure_saved(watch_id):
        # The watch's pages are held in memory only (the disk refused its
        # first record): a link would copy them onto the phone's own record,
        # and a restart would leave the phone with pages the watch lost.
        return _watch_config_refusal(
            ctx,
            WatchConfigUnavailableError("Home Assistant could not save to its disk. Try again in a moment."),
        )
    if _owner_shown_page_count(store, watch_id) == 0:
        # Every page hidden, or the watch's pages gone since the offer: a
        # link would leave the phone with nothing to show, and the phone
        # would take the 200 as its choice made and never ask again.
        return ctx.signed_json(
            {
                "ok": False,
                "error": "no_pages",
                "message": "That watch shows no pages yet.",
            },
            status=400,
        )
    first = store.holds_no_record(ctx.watch_id, "pages")
    try:
        result = store.link_device(
            watch_id, ctx.watch_id, updated_by=ctx.watch_id, may_take=_own_items_only(ctx, secrets)
        )
    except WatchConfigLinkError as err:
        if err.code == "unknown_device":
            return ctx.signed_json(
                {"ok": False, "error": "invalid_watch", "message": err.message}, status=400
            )
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message},
            status=409 if err.code == "id_taken" else 400,
        )
    except WatchConfigStoreError as err:
        return _watch_config_refusal(ctx, err)
    saved = (
        await store.async_save_before_reply(ctx.watch_id)
        if first
        # A retry finds the first attempt's record in memory: it is answered
        # as linked only once that record is on disk.
        else await store.async_ensure_saved(ctx.watch_id)
    )
    if not saved:
        # The phone takes a 200 as its choice made and never offers the link
        # again, so a record the disk refused must not be answered as linked.
        return _watch_config_refusal(
            ctx,
            WatchConfigUnavailableError("Home Assistant could not save to its disk. Try again in a moment."),
        )
    return ctx.signed_json({"ok": True, "pages": len(result["page_ids"])})


async def _op_watch_voices_put(ctx: _OpContext) -> Response:
    """Store the signing watch's installed speech voices.

    The watch sends it when a delta reply says ``voices_wanted: true``, and
    only when it sees the ``watch_voices`` capability. The list is keyed on
    the signing id, so a watch can only ever replace its own.

    Body:  {"voices": [{"id": <str>, "name": <str>, "language": <str>,
                        "quality": <int>}, ...]}
    Reply: {"ok": true, "hash": <sha256 hex>, "count": <int>}
    Refusal: signed 400 {"ok": false, "error": "invalid", "message"} for a
             malformed list (the stored one is left alone); signed 503 when
             the store is not there.

    The server sorts the list by id and computes the hash itself
    (``watch_voices_store.voices_hash``, which spells out the rule). The
    reply hands it back, so a watch whose own hash differs can tell that its
    encoding, not its list, is the difference.
    """
    store = getattr(ctx.domain_data, "watch_voices_store", None)
    if store is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "integration not ready"},
            status=503,
        )
    try:
        entry = store.put(ctx.watch_id, ctx.payload.get("voices"))
    except WatchVoicesValidationError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message}, status=400
        )
    return ctx.signed_json({"ok": True, "hash": entry.hash, "count": len(entry.voices)})


async def _op_watch_voices_get(ctx: _OpContext) -> Response:
    """The speech voices one of the iPhone's watches reported (capability
    ``phone_watch_look``), for the iPhone's Watch Voice picker.

    Body:  {"owner_watch_id": <str>}
    Reply: {"ok": true, "voices": [{"id", "name", "language", "quality"}, ...],
            "updated_at": <iso str> | null}
    Refusal: signed 403 ``not_an_iphone`` for any signer but an iPhone,
             signed 403 ``not_owner`` for a watch that is not one of its
             user's watches (`phone_watch_ids`), signed 503 when the store is
             not there.

    A watch that has not reported yet answers an empty list with a null
    ``updated_at``, as the panel's ``watch_voices/get`` does.
    """
    if not _caller_is_iphone(ctx):
        return ctx.signed_json(
            {"ok": False, "error": "not_an_iphone", "message": "Only an iPhone reads a watch's voices."},
            status=403,
        )
    raw = ctx.payload.get("owner_watch_id")
    secrets = ctx.domain_data.widget_secret_store
    if not isinstance(raw, str) or raw not in phone_watch_ids(secrets.all_entries, ctx.watch_id):
        return ctx.signed_json(
            {
                "ok": False,
                "error": "not_owner",
                "message": f"That watch is not one of this {_phone_noun(ctx)}'s watches.",
            },
            status=403,
        )
    store = getattr(ctx.domain_data, "watch_voices_store", None)
    if store is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "integration not ready"},
            status=503,
        )
    entry = store.get(raw)
    if entry is None:
        return ctx.signed_json({"ok": True, "voices": [], "updated_at": None})
    return ctx.signed_json({"ok": True, "voices": list(entry.voices), "updated_at": entry.updated_at})

# ── HTTP actions (step 4d batch 4) ────────────────────────────────────────
#
# The home keeps one HTTP action library (``http_actions_store.py``). A phone
# hands its own over once, signed as its watch; a device pulls the public
# list (ids, names and the questions to ask, never a URL, header, body or
# global); and a run is sent by Home Assistant (``http_actions_runner.py``).
# Any device with a valid pair may run any action of the home.


def _http_actions_refusal(
    ctx: _OpContext, code: str, message: str, status: int
) -> Response:
    return ctx.signed_json({"ok": False, "error": code, "message": message}, status=status)


def _http_actions_store_refusal(ctx: _OpContext, err: HTTPActionsStoreError) -> Response:
    status = 503 if isinstance(err, HTTPActionsUnavailableError) else 400
    return _http_actions_refusal(ctx, err.code, err.message, status)


# A hand-over is a JSON body around the library, which may be at most 256 KiB
# (``http_actions.MAX_DOCUMENT_BYTES``). The raw body is held to the same
# size before anything reads the library.
_HAND_OVER_MAX_BODY_BYTES = 256 * 1024
# A sealed hand-over holds that same JSON as its plaintext, so the 256 KiB
# applies to the opened bytes. The box is the plaintext plus the 16 byte
# AES-GCM tag in base64 (4/3 the size), and the raw body adds the envelope
# around it, so neither may be held to the plain limit: a library near
# 256 KiB would be refused for being sealed.
_HAND_OVER_MAX_SEALED_BOX_CHARS = 4 * -(-(_HAND_OVER_MAX_BODY_BYTES + 16) // 3)
_HAND_OVER_MAX_SEALED_BODY_BYTES = _HAND_OVER_MAX_SEALED_BOX_CHARS + 1024


async def _async_bound_user_is_active_admin(ctx: _OpContext) -> bool:
    """Whether the device is bound to an active Home Assistant administrator.

    An unbound entry has no user to vouch for it, and a user who was deleted
    or deactivated vouches for nothing either. A user who is not an admin
    may not add to the library, as in the panel. None of them may hand over.
    The lookup is an in-memory dictionary read, not I/O.
    """
    if ctx.user_id is None:
        return False
    user = await ctx.hass.auth.async_get_user(ctx.user_id)
    return (
        user is not None
        and user.is_active
        and user.is_admin
        and not getattr(user, "system_generated", False)
    )


async def _op_http_actions_hand_over(ctx: _OpContext) -> Response:
    """A phone gives the home its HTTP action library, once per owner.

    Body:  {"sealed": <envelope>}, the envelope sealed with the signer's
           secret under the op name ``http_actions_hand_over`` around
           {"document": {HTTPActionConfig}}; or, from apps before the seal,
           {"document": {HTTPActionConfig}} in the clear. A body with a
           ``sealed`` key is always read sealed.
    Reply: {"ok": true, "revision": <int>, "added": <actions added>}
    Refusal: signed 403 {"ok": false, "error": "forbidden", "message"} when
             the device is bound to no active admin; signed 400
             "invalid" for a plain body or a sealed plaintext over 256 KiB
             (a sealed body may be larger by its base64 and envelope), a
             sealed box that is malformed or does not open, a plaintext that
             is not a JSON object, or a library that breaks the rules. None merges
             anything or lists the owner. Signed 503 "unavailable".

    The seal keeps the library's globals (tokens, passwords in headers)
    out of anything that logs or caches the request body on the way.

    Only a device bound to an active admin may hand over. Home Assistant
    sends the library's requests from its own network and fills in its
    globals raw, so whoever adds an action decides where they go. The
    panel's save and test are admin only for that reason
    (``http_actions_ws.py``), and this op must not be a way round them. A
    refused phone keeps its library and says an admin is needed. The owner
    is the signing id: the phone signs as
    its watch. A pure merge (``http_actions.merge_hand_over``): stored
    actions and globals are never changed, a clashing global comes in under
    a new key. A second hand-over from an owner already listed changes
    nothing and answers the stored revision with ``added`` 0. An empty
    library still lists the owner.

    A hand-over that changed the library is on disk before the reply, as the
    phone stamps it done on a 200 and never sends it again. One that changed
    nothing keeps the debounce. A failed or slow write changes no reply.
    """
    store = getattr(ctx.domain_data, "http_actions_store", None)
    if store is None:
        return _http_actions_refusal(ctx, "unavailable", "integration not ready", 503)
    if not await _async_bound_user_is_active_admin(ctx):
        return _http_actions_refusal(
            ctx,
            "forbidden",
            "only a device paired to an active Home Assistant admin can hand over HTTP actions",
            403,
        )
    too_large = f"the library is over {_HAND_OVER_MAX_BODY_BYTES} bytes"
    sealed = "sealed" in ctx.payload
    body_limit = _HAND_OVER_MAX_SEALED_BODY_BYTES if sealed else _HAND_OVER_MAX_BODY_BYTES
    if len(ctx.body) > body_limit:
        return _http_actions_refusal(ctx, "invalid", too_large, 400)
    if sealed:
        try:
            plaintext = open_box(
                ctx.secret_bytes,
                ctx.watch_id,
                "http_actions_hand_over",
                ctx.payload.get("sealed"),
                max_box_chars=_HAND_OVER_MAX_SEALED_BOX_CHARS,
            )
        except SealedBoxError as err:
            return _http_actions_refusal(ctx, "invalid", err.message, 400)
        # The same 256 KiB a plain body has, on the JSON the box held.
        if len(plaintext) > _HAND_OVER_MAX_BODY_BYTES:
            return _http_actions_refusal(ctx, "invalid", too_large, 400)
        try:
            inner = orjson.loads(plaintext)
        except orjson.JSONDecodeError:
            inner = None
        if not isinstance(inner, dict):
            return _http_actions_refusal(
                ctx, "invalid", "the sealed box does not hold a JSON object", 400
            )
        document = inner.get("document")
    else:
        document = ctx.payload.get("document")
    revision_was = store.revision
    try:
        revision, added = store.hand_over(ctx.watch_id, document)
    except HTTPActionsStoreError as err:
        return _http_actions_store_refusal(ctx, err)
    if revision != revision_was:
        await store.async_save_before_reply()
    return ctx.signed_json({"ok": True, "revision": revision, "added": added})


async def _op_http_actions_get(ctx: _OpContext) -> Response:
    """The home's public HTTP action list, for a device's pickers and prompts.

    Body:  {"since_revision": <int>?}
    Reply: {"ok": true, "revision", "hash", "short_hash",
            "handed_over": <bool>, "can_hand_over": <bool>, "document"?}

    ``document`` is the public list (``http_actions.public_list``) and
    ``hash`` its canonical hash; both describe the list, never the stored
    library, which no device is sent. ``short_hash`` is the first 16 digits
    of ``hash`` (``HTTPActionsStore.short_hash``), the value the delta
    reply's ``http_actions_hash`` carries. Both come on every reply, the one
    that leaves the document out included, so a device that holds this
    revision with another list's hash (a revision repeated after a restore
    from a backup) can tell and ask again without ``since_revision``. ``document`` is left out when
    ``since_revision`` is the stored revision, and at revision 0 (``hash``
    then null). ``handed_over`` says whether the signer's phone has given
    its library, and ``can_hand_over`` whether it may (it is bound to an
    active user), so a phone that may not stops asking. A reply about a
    stored revision marks it delivered for the signer, which the panel's
    Home reads.
    """
    store = getattr(ctx.domain_data, "http_actions_store", None)
    if store is None:
        return _http_actions_refusal(ctx, "unavailable", "integration not ready", 503)
    since = ctx.payload.get("since_revision")
    if since is not None and (isinstance(since, bool) or not isinstance(since, int) or since < 0):
        return _http_actions_refusal(
            ctx, "invalid", "since_revision must be a non-negative integer", 400
        )
    try:
        revision, listed, digest = store.public()
    except HTTPActionsStoreError as err:
        return _http_actions_store_refusal(ctx, err)
    reply: dict[str, Any] = {
        "ok": True,
        "revision": revision,
        "hash": digest,
        "short_hash": store.short_hash(),
        "handed_over": store.has_handed_over(ctx.watch_id),
        "can_hand_over": await _async_bound_user_is_active_admin(ctx),
    }
    if listed is not None and since != revision:
        reply["document"] = listed
    response = ctx.signed_json(reply)
    # After the reply is built, as for watch_config_get.
    store.mark_delivered(ctx.watch_id, revision)
    return response


async def _op_http_action_run(ctx: _OpContext) -> Response:
    """Send one of the home's HTTP actions for the signing device.

    Body:  {"id": <action id>, "values": {key: string}, "audio"?: base64}
    Reply: {"ok": true, "status": int | null, "value": string | null,
            "snippet": string, "error": string | null}
    Refusal: signed {"ok": false, "error", "message"}: ``not_found`` 404 (no
             such action), ``needs_setup`` 409 (no URL yet),
             ``missing_audio`` 400 (a voice action with no clip),
             ``invalid`` 400 (a body over 1 MB, more than 64 values, a
             key over 64 or a value over 4096 characters, audio that is
             not base64 or over 512 KiB),
             ``busy`` 429 (four runs of this device still going),
             ``client_certificate_missing`` 409 (the action presents a
             client certificate and the device has no bound user, or
             that user has none), ``client_certificate_unreadable`` 409
             (the stored one does not load), ``unavailable`` 503. The
             watch shows the message of a code it does not know.

    Always 200 once the action was tried, whatever came back: ``status`` is
    null when no answer came and ``error`` then says why in the words the
    watch shows. ``value`` is the reply value with its unit and ``snippet``
    the first line of the answer, as the watch reads them itself.
    """
    problem = run_input_problem(len(ctx.body), ctx.payload)
    if problem is not None:
        return _http_actions_refusal(ctx, "invalid", problem, 400)
    store = getattr(ctx.domain_data, "http_actions_store", None)
    runner = getattr(ctx.domain_data, "http_action_runner", None)
    if store is None or runner is None:
        return _http_actions_refusal(ctx, "unavailable", "integration not ready", 503)
    try:
        document = store.document()
    except HTTPActionsStoreError as err:
        return _http_actions_store_refusal(ctx, err)
    try:
        reply = await runner.async_run(
            document, ctx.payload, device=ctx.watch_id, user_id=ctx.user_id
        )
    except HTTPActionRefusal as err:
        return _http_actions_refusal(ctx, err.code, err.message, err.status)
    return ctx.signed_json(reply)


# ── page background photos (step 4d batch 6) ──────────────────────────────
#
# The home keeps one library of photos (``page_images_store.py``). A device
# fetches the photo a page names by id, built-in ids included, and a phone
# hands over the photos its pages named before Home Assistant held them. Any
# device with a valid pair may do either: the library belongs to the home,
# so there is no companion to resolve.

# Each refusal's HTTP status. ``full`` is a 409 like the other "the stored
# state says no" answers; ``too_large`` is the size refusal HTTP names.
_PAGE_IMAGE_STATUS = {
    "invalid": 400,
    "too_large": 413,
    "full": 409,
    "not_found": 404,
    "unavailable": 503,
}
# A put is a JSON body around a photo of at most 256 KiB and its edit pack
# of at most 1 MiB, both as base64, which is a third bigger (about 1707
# KiB). The raw body is held to a little over that before anything is
# decoded.
_PAGE_IMAGE_PUT_MAX_BODY_BYTES = 1800 * 1024


def _page_image_refusal(ctx: _OpContext, err: PageImagesError) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": err.code, "message": err.message},
        status=_PAGE_IMAGE_STATUS.get(err.code, 400),
    )


async def _op_page_image_get(ctx: _OpContext) -> Response:
    """One page photo's bytes as they are, for a device whose pages name it
    as a background or a tile's photo.

    Body:  {"image_id": <UUID or built-in id>}
    Reply: 200, the JPEG or PNG bytes, ``Content-Type: image/jpeg`` or
           ``image/png``, signed like every other reply.
    Refusal: signed {"ok": false, "error", "message"}: ``not_found`` 404,
             ``invalid`` 400 (not a photo id), ``unavailable`` 503.
    """
    store = getattr(ctx.domain_data, "page_images_store", None)
    if store is None:
        return _page_image_refusal(ctx, PageImagesUnavailableError("integration not ready"))
    try:
        _image_id, data = await store.async_read(ctx.payload.get("image_id"))
    except PageImagesError as err:
        return _page_image_refusal(ctx, err)
    return ctx.signed_bytes(data, content_type=page_image_content_type(data))


async def _op_page_image_put(ctx: _OpContext) -> Response:
    """A phone hands over one photo, under the phone's own id: a photo its
    pages name, or a cut out photo it made for a tile.

    Body:  {"image_id": <UUID>, "data": <base64 JPEG or PNG>,
            "kind"?: "background" | "icon", "label"?: <text>,
            "entity_id"?: <entity id>, "edit"?: <base64 edit pack>}
    Reply: {"ok": true, "status": "stored" | "exists"}
    Refusal: signed {"ok": false, "error", "message"}: ``invalid`` 400 (not
             a photo id, not base64, neither a JPEG nor a PNG, a side under
             16 or over 1024 px, a kind that is neither, a label over 60
             characters, an entity id of the wrong shape, an edit pack that
             is not base64 or does not start with ``WAED``), ``too_large``
             413 (a photo over 256 KiB, an edit pack over 1 MiB, a body over
             1800 KiB), ``full`` 409 (500 photos), ``unavailable`` 503.

    ``kind`` defaults to ``background``; ``label``, ``entity_id`` and
    ``edit`` are optional, and null is the same as absent. ``edit`` is the
    iPhone maker's edit pack (capability ``tile_photo_edit``), kept beside
    the photo for ``page_image_edit_get``. ``exists`` when the id is already
    stored or is a built-in id: the bytes, details and pack are not
    compared, the first write wins.
    """
    store = getattr(ctx.domain_data, "page_images_store", None)
    if store is None:
        return _page_image_refusal(ctx, PageImagesUnavailableError("integration not ready"))
    if len(ctx.body) > _PAGE_IMAGE_PUT_MAX_BODY_BYTES:
        return _page_image_refusal(
            ctx,
            PageImagesTooLargeError(
                f"a put is at most {_PAGE_IMAGE_PUT_MAX_BODY_BYTES // 1024} KB: "
                "a photo of at most 256 KB and its edit pack of at most 1 MB"
            ),
        )
    try:
        image_id = ctx.payload.get("image_id")
        status = await store.async_put(
            image_id,
            decode_page_image(ctx.payload.get("data")),
            kind=ctx.payload.get("kind"),
            label=ctx.payload.get("label"),
            entity_id=ctx.payload.get("entity_id"),
            edit=decode_page_image_edit(ctx.payload.get("edit")),
        )
    except PageImagesError as err:
        return _page_image_refusal(ctx, err)
    return ctx.signed_json({"ok": True, "status": status})


async def _op_page_image_list(ctx: _OpContext) -> Response:
    """The home's icon photos, so a phone can tell which things already have
    one. Any device with a valid pair may ask, as for ``page_image_put``.

    Body:  {} or {"entity_ids": [<entity id>, ...]}
    Reply: {"images": [{"image_id", "kind": "icon", "label"?, "entity_id"?,
            "format": "jpeg" | "png", "updated_at"?, "has_edit"?: true,
            "in_use"?: true}]}
    Refusal: signed {"ok": false, "error", "message"}: ``invalid`` 400
             (``entity_ids`` not a list of strings), ``unavailable`` 503.

    Only photos of kind ``icon``, newest first (the store's order, by when
    each was added). ``label`` and ``entity_id`` are left out when the photo
    has none; ``updated_at`` is when it was added, an ISO time, left out
    when the store has none. ``has_edit`` is there, true, only for a photo
    with an edit pack (``page_image_edit_get``). ``in_use`` is there, true,
    only for a photo a current page names (a tile's ``iconPhotoId`` or a
    page's background), so the maker can mark the photos on a tile.
    ``entity_ids`` keeps only the photos made for one of those entities
    (compared as written); null is the same as absent, and an empty list
    keeps none.
    """
    store = getattr(ctx.domain_data, "page_images_store", None)
    if store is None:
        return _page_image_refusal(ctx, PageImagesUnavailableError("integration not ready"))
    wanted = ctx.payload.get("entity_ids")
    if wanted is not None and (
        not isinstance(wanted, list) or not all(isinstance(e, str) for e in wanted)
    ):
        return _page_image_refusal(
            ctx, PageImagesInvalidError("entity_ids must be a list of entity ids")
        )
    try:
        listed = store.list()["images"]
    except PageImagesError as err:
        return _page_image_refusal(ctx, err)
    keep = None if wanted is None else set(wanted)
    images: list[dict[str, Any]] = []
    for entry in listed:
        if entry["kind"] != "icon":
            continue
        if keep is not None and entry["entity_id"] not in keep:
            continue
        image: dict[str, Any] = {"image_id": entry["id"], "kind": entry["kind"]}
        for key in ("label", "entity_id"):
            if entry[key] is not None:
                image[key] = entry[key]
        image["format"] = entry["format"]
        if isinstance(entry.get("added_at"), str) and entry["added_at"]:
            image["updated_at"] = entry["added_at"]
        if entry.get("used_by"):
            image["in_use"] = True
        if entry.get("has_edit"):
            image["has_edit"] = True
        images.append(image)
    return ctx.signed_json({"images": images})


async def _op_page_image_edit_get(ctx: _OpContext) -> Response:
    """An icon photo's edit pack, so the iPhone's maker can edit the photo
    again (capability ``tile_photo_edit``). Any device with a valid pair may
    ask, as for ``page_image_put``.

    Body:  {"image_id": <UUID>}
    Reply: 200, the pack's bytes as they are,
           ``Content-Type: application/octet-stream``, signed like every
           other reply.
    Refusal: signed {"ok": false, "error", "message"}: ``not_found`` 404 (no
             such photo, or one with no pack), ``invalid`` 400 (not a photo
             id), ``unavailable`` 503.
    """
    store = getattr(ctx.domain_data, "page_images_store", None)
    if store is None:
        return _page_image_refusal(ctx, PageImagesUnavailableError("integration not ready"))
    try:
        data = await store.async_read_edit(ctx.payload.get("image_id"))
    except PageImagesError as err:
        return _page_image_refusal(ctx, err)
    return ctx.signed_bytes(data, content_type="application/octet-stream")


def _page_image_swapped(document: Any, old_id: str, new_id: str) -> tuple[dict[str, Any], int]:
    """A deep copy of a ``pages`` document with every tile's
    ``iconPhotoId`` that names ``old_id`` set to ``new_id``, and how many
    tiles changed. Only a page's ``items`` hold tiles, as for the sweep."""
    swapped = copy.deepcopy(document) if isinstance(document, dict) else {}
    changed = 0
    pages = swapped.get("pages")
    for page in pages if isinstance(pages, list) else ():
        items = page.get("items") if isinstance(page, dict) else None
        for item in items if isinstance(items, list) else ():
            if isinstance(item, dict) and normalize_page_image_id(item.get("iconPhotoId")) == old_id:
                item["iconPhotoId"] = new_id
                changed += 1
    return swapped, changed


async def _op_page_image_replace(ctx: _OpContext) -> Response:
    """Move every tile from a photo to its edited copy (capability
    ``tile_photo_edit``). A photo id names fixed bytes, and every device
    keeps a photo by its id, so the iPhone stores an edited photo under a new
    id and then asks for this.

    Body:  {"image_id": <old UUID>, "with": <new UUID>}
    Reply: {"ok": true, "tiles": <tiles changed>, "owners": <owners saved>,
            "skipped": <owners naming the old photo that were not changed>}
    Refusal: signed {"ok": false, "error", "message"}: ``invalid`` 400 (an id
             that is not a photo id, or ``with`` the same as ``image_id``),
             ``not_found`` 404 (the new photo is not stored),
             ``unavailable`` 503.

    Every owner whose current pages have a tile naming the old photo as its
    ``iconPhotoId`` is saved with the new id there, as a panel save is
    (``WatchConfigStore.panel_save``: a new revision, the history, the
    devices told), when the signing device may change that owner's pages
    (``device_may_take_item``, as for ``watch_config_put``). Each owner is
    read again right before its save, since a linked page saved for one
    owner may already have reached the next. The counts are of what is
    stored after: ``tiles`` and ``owners`` include a linked copy a save
    reached, and ``skipped`` is every owner still naming the old photo (one
    the device may not change, or whose save was refused). A refused save
    never fails the op. The old photo stays, and the sweep removes it once nothing
    names it.
    """
    store = getattr(ctx.domain_data, "page_images_store", None)
    if store is None:
        return _page_image_refusal(ctx, PageImagesUnavailableError("integration not ready"))
    old_id = normalize_page_image_id(ctx.payload.get("image_id"))
    new_id = normalize_page_image_id(ctx.payload.get("with"))
    if old_id is None or new_id is None:
        return _page_image_refusal(
            ctx, PageImagesInvalidError("image_id and with must be photo ids")
        )
    if old_id == new_id:
        return _page_image_refusal(
            ctx, PageImagesInvalidError("with must be another photo than image_id")
        )
    if store.entry(new_id) is None:
        return _page_image_refusal(ctx, PageImagesNotFoundError(f"there is no photo {new_id}"))
    pages_store = getattr(ctx.domain_data, "watch_config_store", None)
    if pages_store is None:
        return _page_image_refusal(ctx, PageImagesUnavailableError("integration not ready"))
    user = await ctx.hass.auth.async_get_user(ctx.user_id) if ctx.user_id else None
    admin = bool(user is not None and user.is_active and user.is_admin)
    secrets = getattr(ctx.domain_data, "widget_secret_store", None)

    def may_take(owners: list[str]) -> bool:
        return device_may_take_item(secrets, ctx.watch_id, ctx.user_id, admin, owners)

    def naming() -> dict[str, int]:
        """Each owner's count of tiles naming the old photo, where it is not
        0."""
        found: dict[str, int] = {}
        for owner in pages_store.owners():
            try:
                record = pages_store.get(owner, "pages")
            except WatchConfigStoreError:
                continue
            if record is None:
                continue
            _document, count = _page_image_swapped(record.document, old_id, new_id)
            if count:
                found[owner] = count
        return found

    before = naming()
    for owner in before:
        # Read again: an earlier save may have reached this owner already.
        try:
            record = pages_store.get(owner, "pages")
        except WatchConfigStoreError:
            continue
        if record is None:
            continue
        document, changed = _page_image_swapped(record.document, old_id, new_id)
        if not changed or not may_take([owner]):
            continue
        try:
            pages_store.panel_save(
                owner,
                "pages",
                document,
                base_revision=record.revision,
                may_take=may_take,
                knows_ipad=True,
            )
        except WatchConfigStoreError as err:
            _LOGGER.warning(
                "Could not move %s's tiles to photo %s: %s", owner, new_id, err.message
            )
    # Counted from what is stored now, so a linked copy a save reached
    # counts too.
    after = naming()
    tiles = sum(count - after.get(owner, 0) for owner, count in before.items())
    owners = sum(1 for owner, count in before.items() if after.get(owner, 0) < count)
    skipped = len(after)
    _LOGGER.info(
        "Moved %d tile(s) of %d owner(s) from photo %s to %s (%d skipped)",
        tiles,
        owners,
        old_id,
        new_id,
        skipped,
    )
    return ctx.signed_json({"ok": True, "tiles": tiles, "owners": owners, "skipped": skipped})


# ── the home map (app repo docs/home_map_plan_2026-10.md) ─────────────────
#
# The home keeps one map (``home_map_store.py``). Any device with a valid
# pair reads it: the watch draws it flat, the iPhone in 3D. Only an iPhone
# saves it, since only the iPhone scans rooms and places pins (the panel
# saves over its own WebSocket). ``areas_get`` gives the iPhone the home's
# areas for its area pick and its device tray. ``home_map_page_add``
# (capability ``home_map_page_add``) puts a map page of one floor on the
# signing iPhone's own pages, through the library as the panel's Add page
# does, and never makes a first pages record.

# Each refusal's HTTP status, as for the page photos. ``conflict`` is a 409
# like the other "the stored state says no" answers.
_HOME_MAP_STATUS = {
    "invalid": 400,
    "too_large": 413,
    "conflict": 409,
    "unavailable": 503,
}
# A put is a JSON body around a map of at most 256 KiB as stored. The raw
# body is held to half as much again before the map is read: room for
# numbers sent with more than the 2 decimals the store keeps.
_HOME_MAP_PUT_MAX_BODY_BYTES = 384 * 1024


def _home_map_refusal(ctx: _OpContext, err: HomeMapError) -> Response:
    """The signed refusal; a ``conflict`` also names the stored ``rev``."""
    body: dict[str, Any] = {"ok": False, "error": err.code, "message": err.message}
    if isinstance(err, HomeMapConflictError):
        body["rev"] = err.rev
    return ctx.signed_json(body, status=_HOME_MAP_STATUS.get(err.code, 400))


async def _op_home_map_get(ctx: _OpContext) -> Response:
    """The home's map, unless the caller already holds its rev.

    Body:  {"rev"?: <the rev the caller holds>}
    Reply: {"ok": true, "not_modified": true, "rev": <int>} when ``rev`` is
           the stored one, else {"ok": true, "doc": <the map> | null,
           "rev": <int>}.
    Refusal: signed {"ok": false, "error", "message"}: ``invalid`` 400 (a
             ``rev`` that is not a whole number of 0 or more),
             ``unavailable`` 503.

    With no map stored, ``doc`` is null and ``rev`` 0, and a caller that
    sends ``rev`` 0 hears ``not_modified``. The delta reply's
    ``home_map_rev`` is the same number.
    """
    store = getattr(ctx.domain_data, "home_map_store", None)
    if store is None:
        return _home_map_refusal(ctx, HomeMapUnavailableError("integration not ready"))
    held = ctx.payload.get("rev")
    if held is not None and (isinstance(held, bool) or not isinstance(held, int) or held < 0):
        return _home_map_refusal(
            ctx, HomeMapInvalidError("rev must be a whole number of 0 or more")
        )
    try:
        doc, rev = store.get()
    except HomeMapError as err:
        return _home_map_refusal(ctx, err)
    if held == rev:
        return ctx.signed_json({"ok": True, "not_modified": True, "rev": rev})
    return ctx.signed_json({"ok": True, "doc": doc, "rev": rev})


async def _op_home_map_put(ctx: _OpContext) -> Response:
    """An iPhone saves the home's map.

    Body:  {"doc": <the whole map>, "base_rev": <the rev it was read at>,
            "scanned"?: [<room id>]}
    Reply: {"ok": true, "rev": <the new rev>}
    Refusal: signed {"ok": false, "error", "message"}: ``not_an_iphone``
             403 (a watch), ``invalid`` 400 (the message says where the map
             leaves the contract, see ``home_map_store.check_document``, or
             where ``scanned`` does), ``too_large`` 413 (a map over 256 KiB,
             or a body over 384 KiB), ``conflict`` 409 with ``rev``, the
             stored one (read again, put the change on top, save again),
             ``unavailable`` 503.

    ``base_rev`` is 0 for the first map. ``scanned`` (``home_map_scans``)
    names the rooms a scan just made or replaced, at most 40, each a room
    of ``doc``: they, and no other room, are kept as scanned beside the map
    (``home_map_store.py``, "Scans"). Left out, or null, as for
    every other edit, the map is saved as before and no room is recorded.
    """
    store = getattr(ctx.domain_data, "home_map_store", None)
    if store is None:
        return _home_map_refusal(ctx, HomeMapUnavailableError("integration not ready"))
    if not _caller_is_iphone(ctx):
        return ctx.signed_json(
            {
                "ok": False,
                "error": "not_an_iphone",
                "message": f"Only {_a_phone(ctx)} saves the home map.",
            },
            status=403,
        )
    if len(ctx.body) > _HOME_MAP_PUT_MAX_BODY_BYTES:
        return _home_map_refusal(
            ctx, HomeMapTooLargeError("a home map is at most 256 KiB")
        )
    try:
        rev = store.save(
            ctx.payload.get("doc"),
            ctx.payload.get("base_rev"),
            scanned=ctx.payload.get("scanned"),
        )
    except HomeMapError as err:
        return _home_map_refusal(ctx, err)
    _LOGGER.debug("%s saved the home map at revision %d", ctx.watch_id, rev)
    return ctx.signed_json({"ok": True, "rev": rev})


# Each refusal of home_map_page_add that the op makes itself, by status. The
# two 409s are "the stored state says no": the map has no such floor, or the
# iPhone holds no pages yet. Any other store refusal answers as a
# watch_config op's does (`_watch_config_refusal`).
_HOME_MAP_PAGE_ADD_STATUS = {
    "invalid": 400,
    "not_an_iphone": 403,
    "unknown_floor": 409,
    "no_pages_record": 409,
    "wrong_kind": 409,
    "unavailable": 503,
}


def _home_map_page_add_refusal(ctx: _OpContext, code: str, message: str) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": code, "message": message},
        status=_HOME_MAP_PAGE_ADD_STATUS.get(code, 400),
    )


async def _op_home_map_page_add(ctx: _OpContext) -> Response:
    """An iPhone puts a map page of one floor on its own pages.

    Body:  {"floor_id": <a floor id of the stored map>, "name"?: <text>,
            "device_kind"?: "ipad", for a page of an iPad's own (capability
            ``ipad_pages``)}
    Reply: {"ok": true, "page_id": <id>, "already": <bool>,
            "revision": <the iPhone's pages record revision now>,
            "free_plan_note": <bool>}
    Refusal: signed {"ok": false, "error", "message"}: ``not_an_iphone`` 403
             (any signer but an iPhone entry, a watch's pair too),
             ``invalid`` 400 (no ``floor_id`` text, a ``name`` that is not
             text or is blank), ``unknown_floor`` 409 (no map, or no floor
             of it with that id), ``no_pages_record`` 409 (the iPhone holds
             no pages yet), ``wrong_kind`` 409 (an iPad's page for no iPad),
             ``unavailable`` 503; any other refusal of the
             store as for ``watch_config_put`` (``_watch_config_refusal``).
             A refusal changes nothing.

    The page is the panel's Add page for an iPhone (``map_page.py``): a new
    last page, visible, ``mapPage`` true, one Home map tile
    ``home_map.<floor id>`` across the top, named ``name`` trimmed, else
    "Home map", or the floor's name on a map of several floors. It is made
    in the library and picked onto the iPhone in one change
    (``WatchConfigStore.library_add_page``), so the iPhone's pages record
    gets a new revision and its parked poll wakes with it. A pages record is
    never made first: that would replace the pages the iPhone runs.

    Asked again: when a page of the iPhone already holds a Home map tile of
    that floor, the reply is ``already`` true with that page's id and
    nothing changes. ``free_plan_note`` is true after an add that leaves the
    iPhone two or more pages while its record says the free plan
    (``multiple_pages`` false): the new page shows a Get Pro mark. Only for
    the iPhone itself: the owner is always the signer.
    """
    pages = getattr(ctx.domain_data, "watch_config_store", None)
    maps = getattr(ctx.domain_data, "home_map_store", None)
    if pages is None or maps is None:
        return _home_map_page_add_refusal(ctx, "unavailable", "integration not ready")
    if not _caller_is_iphone(ctx):
        return _home_map_page_add_refusal(
            ctx, "not_an_iphone", f"Only {_a_phone(ctx)} adds a map page to its own pages."
        )
    floor_id = ctx.payload.get("floor_id")
    if not isinstance(floor_id, str) or not floor_id:
        return _home_map_page_add_refusal(ctx, "invalid", "floor_id is required")
    name = ctx.payload.get("name")
    if name is not None and (not isinstance(name, str) or not name.strip()):
        return _home_map_page_add_refusal(ctx, "invalid", "name must be text that is not blank")
    try:
        doc, _rev = maps.get()
    except HomeMapError as err:
        return _home_map_refusal(ctx, err)
    floor = map_floor(doc, floor_id)
    if floor is None:
        return _home_map_page_add_refusal(
            ctx, "unknown_floor", f"the home map has no floor {floor_id}"
        )
    owner = ctx.watch_id
    try:
        record = pages.get(owner, "pages")
        if record is None:
            return _home_map_page_add_refusal(
                ctx, "no_pages_record", f"This {_phone_noun(ctx)} holds no pages yet."
            )
        page_kind = pages.page_kind_for(owner, ctx.payload.get("device_kind"))
        ipad = page_kind == "ipad"
        held = pages.page_with_tile(owner, home_map_entity_id(floor["id"]), ipad=ipad)
        if held is not None:
            return ctx.signed_json(
                {
                    "ok": True,
                    "page_id": held,
                    "already": True,
                    "revision": record.revision,
                    "free_plan_note": False,
                }
            )
        page = new_map_page(
            new_item_id(),
            name.strip() if name is not None else map_page_name(doc, floor),
            floor["id"],
            new_item_id(),
            ipad=ipad,
        )
        added = pages.library_add_page(
            owner, {"schemaVersion": 1, "pages": [page]}, updated_by=owner, device_kind=page_kind
        )
        record = pages.get(owner, "pages")
    except WatchConfigStoreError as err:
        if err.code in _HOME_MAP_PAGE_ADD_STATUS:
            return _home_map_page_add_refusal(ctx, err.code, err.message)
        return _watch_config_refusal(ctx, err)
    free_plan = record.multiple_pages is False and len(listed_page_ids(record.document)) >= 2
    _LOGGER.info("%s added map page %s of floor %s", owner, added["id"], floor["id"])
    return ctx.signed_json(
        {
            "ok": True,
            "page_id": added["id"],
            "already": False,
            "revision": record.revision,
            "free_plan_note": free_plan,
        }
    )


# ── ready-made pages (ready_pages) ───────────────────────────────────────

_READY_PAGE_STATUS = {
    "invalid": 400,
    "not_an_iphone": 403,
    "unknown_room": 409,
    "empty": 409,
    "app_too_old": 409,
    "no_pages_record": 409,
    "wrong_kind": 409,
    "unavailable": 503,
}


def _ready_page_refusal(ctx: _OpContext, code: str, message: str) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": code, "message": message},
        status=_READY_PAGE_STATUS.get(code, 400),
    )


async def _op_ready_page_choices(ctx: _OpContext) -> Response:
    """What a ready-made page can be made of (capability ``ready_pages``).

    Body:  {"device_kind"?: "ipad", for the pages only an iPad has too
            (capability ``ipad_pages``)}
    Reply: {"ok": true, "rooms": [{"id", "name", "count"}], "speakers":
            [{"entity_id", "name", "on"}], "pages": [{"kind", "name", "icon",
            "line", "ready", "why"?, "ask"?}]} (``ready_page.async_ready_choices``;
            ``pages`` with capability ``live_pages``; the ten newer ones, and
            the nineteen of the later looks, only for an iPhone whose stored
            version draws them).
    Refusal: ``not_an_iphone`` 403, ``invalid`` 400 (another kind),
             ``wrong_kind`` 409 (an iPad's pages for no iPad).
    """
    if not _caller_is_iphone(ctx):
        return _ready_page_refusal(
            ctx, "not_an_iphone", f"Only {_a_phone(ctx)} makes a page of its own."
        )
    entry = ctx.domain_data.widget_secret_store.get(ctx.watch_id)
    asked = {}
    if (device_kind := ctx.payload.get("device_kind")) == "ipad":
        if not is_ipad_entry(entry):
            return _ready_page_refusal(ctx, "wrong_kind", ONLY_IPADS)
        if device_kind not in SCREEN_ROWS:
            return _ready_page_refusal(ctx, "invalid", "There are no ready-made iPad pages yet.")
        asked["device_kind"] = device_kind
    elif device_kind not in (None, "iphone"):
        return _ready_page_refusal(ctx, "invalid", "device_kind must be iphone or ipad")
    newer, looks = device_draws_live(entry, "iphone"), device_draws_looks(entry, "iphone")
    asked["subjects"] = device_draws_subjects(entry, "iphone")
    return ctx.signed_json({"ok": True, **await async_ready_choices(ctx.hass, newer, looks, **asked)})


async def _op_ready_page_add(ctx: _OpContext) -> Response:
    """An iPhone puts a ready-made page on its own pages.

    Body:  {"kind": "room", "area_id": <id>} or {"kind": "music",
            "entity_ids": [<speaker>, ...]}, or with capability
            ``live_pages`` {"kind": <a page's kind>} with what the person
            picked in "area_id" or "entity_ids"; each with an optional
            "name", "page_id", a UUID the iPhone made for this ask, and
            "live", whether this app draws live tiles (else its stored
            version says), and with capability ``ipad_pages``
            "device_kind" "ipad" for a page of an iPad's own.
    Reply: {"ok": true, "page_id", "already": <bool>, "revision": <the
            iPhone's pages record revision now>, "free_plan_note": <bool>}
    Refusal: signed {"ok": false, "error", "message"}: ``not_an_iphone`` 403,
             ``invalid`` 400, ``unknown_room`` 409, ``empty`` 409 (the room
             has nothing to show, or no speaker was picked),
             ``app_too_old`` 409 (a page of live tiles for an app without
             them, or one of the ten newer ones or of the nineteen of the
             later looks or of those with tiles for new subjects for an
             app whose stored version does not draw them, whatever ``live`` says),
             ``no_pages_record`` 409 (the iPhone holds no pages yet),
             ``wrong_kind`` 409 (an iPad's page for no iPad),
             ``unavailable`` 503; any other refusal of the store as for
             ``watch_config_put``. A refusal changes nothing.

    The page (``ready_page.build_ready_page``) is made in the library and
    picked onto the iPhone in one change, as ``home_map_page_add`` does, so
    its parked poll wakes with it. Asked again with the same ``page_id`` (a
    lost reply), the page it already holds is answered with ``already``.
    """
    pages = getattr(ctx.domain_data, "watch_config_store", None)
    if pages is None:
        return _ready_page_refusal(ctx, "unavailable", "integration not ready")
    if not _caller_is_iphone(ctx):
        return _ready_page_refusal(
            ctx, "not_an_iphone", f"Only {_a_phone(ctx)} makes a page of its own."
        )
    page_id = ctx.payload.get("page_id")
    if page_id is None:
        page_id = new_item_id()
    else:
        try:
            page_id = str(uuid.UUID(page_id)).upper()
        except (ValueError, AttributeError, TypeError):
            return _ready_page_refusal(ctx, "invalid", "page_id must be a UUID")
    owner = ctx.watch_id
    # Before the first look at the pages: nothing below waits.
    hourly = await async_hourly(ctx.hass, ctx.payload.get("kind"))
    try:
        record = pages.get(owner, "pages")
        if record is None:
            return _ready_page_refusal(
                ctx, "no_pages_record", f"This {_phone_noun(ctx)} holds no pages yet."
            )
        if _held_page(pages, owner, page_id) is not None:
            return ctx.signed_json(
                {
                    "ok": True,
                    "page_id": page_id,
                    "already": True,
                    "revision": record.revision,
                    "free_plan_note": False,
                }
            )
        entry = ctx.domain_data.widget_secret_store.get(owner)
        page_kind = pages.page_kind_for(owner, ctx.payload.get("device_kind"))
        page = build_ready_page(
            ctx.hass,
            ctx.payload.get("kind"),
            page_id,
            new_item_id,
            name=ctx.payload.get("name"),
            area_id=ctx.payload.get("area_id"),
            entity_ids=ctx.payload.get("entity_ids"),
            device_kind=page_kind,
            live=device_draws_live(entry, "iphone", ctx.payload.get("live")),
            newer=device_draws_live(entry, "iphone"),
            looks=device_draws_looks(entry, "iphone"),
            subjects=device_draws_subjects(entry, "iphone"),
            hourly=hourly,
        )
        added = pages.library_add_page(
            owner, {"schemaVersion": 1, "pages": [page]}, updated_by=owner, device_kind=page_kind
        )
        record = pages.get(owner, "pages")
    except ReadyPageError as err:
        return _ready_page_refusal(ctx, err.code, err.message)
    except WatchConfigStoreError as err:
        if err.code in _READY_PAGE_STATUS:
            return _ready_page_refusal(ctx, err.code, err.message)
        return _watch_config_refusal(ctx, err)
    free_plan = record.multiple_pages is False and len(listed_page_ids(record.document)) >= 2
    _LOGGER.info("%s added a ready-made page of %d tiles", owner, len(page["items"]))
    return ctx.signed_json(
        {
            "ok": True,
            "page_id": added["id"],
            "already": False,
            "revision": record.revision,
            "free_plan_note": free_plan,
        }
    )


# ── a new iPhone's starter page (starter_page) ───────────────────────────
#
# Magic setup (app repo ``docs/magic_setup_2026-11.md``): right after a new
# iPhone pairs, it asks for one page of the home's main devices, and then for
# the same page on its watch. The page is built here (``starter_page.py``).

_STARTER_PAGE_STATUS = {
    "not_an_iphone": 403,
    "not_your_watch": 403,
    "invalid": 400,
    "unknown_device": 409,
    "awaiting_move": 409,
    "not_reported": 409,
    "unknown_page": 409,
    "wrong_kind": 409,
    "unavailable": 503,
}


# How long a watch's starter page waits for the watch to say what it runs
# (``standard_settings``) before it is answered ``not_reported``. A watch
# confirmed by code lands in the store on its status poll and reports on its
# first signed requests, seconds later, so the page waits here rather than
# answering at once: the iPhone apps up to 3.2.0 ask again only after
# ``unknown_device``, and stop at ``not_reported``. Well inside the iPhone's
# 20 s timeout (``StarterPageOps.timeout``).
_STARTER_REPORT_WAIT_SECONDS = 12.0
_STARTER_REPORT_POLL_SECONDS = 0.25


async def _starter_watch_report(store: Any, secrets: Any, watch_id: str) -> Any:
    """The watch's entry once it said what it runs or its own pages landed
    as its seed, or after ``_STARTER_REPORT_WAIT_SECONDS``, whichever comes
    first. None when the watch was forgotten meanwhile. Read again each
    time, as a new pair replaces the entry."""
    waited = 0.0
    while True:
        entry = secrets.get(watch_id)
        if (
            entry is None
            or getattr(entry, "standard_settings", None) is not None
            or not store.holds_no_record(watch_id, "pages")
        ):
            return entry
        if waited >= _STARTER_REPORT_WAIT_SECONDS:
            return entry
        await asyncio.sleep(_STARTER_REPORT_POLL_SECONDS)
        waited += _STARTER_REPORT_POLL_SECONDS


def _starter_page_refusal(ctx: _OpContext, code: str, message: str) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": code, "message": message},
        status=_STARTER_PAGE_STATUS.get(code, 400),
    )


def _starter_page_unsaved(ctx: _OpContext) -> Response:
    return _starter_page_refusal(
        ctx, "unavailable", "Home Assistant could not save to its disk. Try again in a moment."
    )


def _starter_page_store_refusal(ctx: _OpContext, err: WatchConfigStoreError) -> Response:
    """A refusal of the store: its own code when the op names one, else as
    for ``watch_config_put``."""
    if err.code in _STARTER_PAGE_STATUS:
        return _starter_page_refusal(ctx, err.code, err.message)
    return _watch_config_refusal(ctx, err)


def _held_page(store: Any, owner: str, page_id: str) -> dict[str, Any] | None:
    """The page of ``owner``'s pages record whose id is ``page_id``, case
    aside, or None. An unreadable record holds none."""
    try:
        record = store.get(owner, "pages")
    except WatchConfigStoreError:
        return None
    pages = record.document.get("pages") if record is not None else None
    want = page_id.upper()
    for page in pages if isinstance(pages, list) else []:
        if isinstance(page, dict) and str(page.get("id", "")).upper() == want:
            return page
    return None


def _starter_page_states(ctx: _OpContext, page: dict[str, Any]) -> dict[str, Any]:
    """Each tile's entity with a state: ``{"state", "attributes"}``, the
    attributes cut to the ones a tile reads (``starter_page.tile_state``).
    An iPad's page is of live tiles, which name more than one each."""
    out: dict[str, Any] = {}
    if is_pad_page(page):
        for entity_id in named_entity_ids(page, set(ctx.hass.states.async_entity_ids())):
            state = ctx.hass.states.get(entity_id)
            if state is not None:
                out[entity_id] = tile_state(state.state, state.attributes, PAD_TILE_ATTRIBUTES)
        return out
    for entity_id in tile_entity_ids(page):
        state = ctx.hass.states.get(entity_id)
        if state is not None:
            out[entity_id] = tile_state(state.state, state.attributes)
    return out


def _starter_page_made(ctx: _OpContext, store: Any, owner: str, page: dict[str, Any]) -> Response:
    """The iPhone's reply for its starter page, as its record holds it."""
    record = store.get(owner, "pages")
    return ctx.signed_json(
        {
            "ok": True,
            "made": True,
            "page_id": page["id"],
            "revision": record.revision,
            "page": page,
            "states": _starter_page_states(ctx, page),
        }
    )


def _starter_small_page(ctx: _OpContext) -> dict[str, Any] | None:
    """The page an iPhone or a watch starts with, or None for a home with
    nothing to show."""
    sections = starter_sections(home_floors(ctx.hass), home_areas(ctx.hass), home_entities(ctx.hass))
    if not sections:
        return None
    return new_starter_page(
        new_item_id(),
        sections,
        [new_item_id() for _ in range(tile_count(sections))],
        set(ctx.hass.states.async_entity_ids()),
    )


def _starter_pad_page(ctx: _OpContext, owner: str) -> dict[str, Any] | None:
    """The Home page that fills an iPad, of this home's devices, or None for a
    home with too little to fill it."""
    entry = ctx.domain_data.widget_secret_store.get(owner)
    try:
        page = build_ready_page(
            ctx.hass,
            "home",
            new_item_id(),
            new_item_id,
            device_kind="ipad",
            # An app that asks for it draws live tiles.
            live=True,
            newer=True,
            looks=True,
            subjects=device_draws_subjects(entry, "iphone"),
        )
    except ReadyPageError:
        return None
    return page if fills_pad(page) else None


async def _op_starter_page_make(ctx: _OpContext) -> Response:
    """A new iPhone's starter page (capability ``starter_page``), on the
    iPhone, or a copy of it on one of its user's watches.

    Body:  {} for the iPhone itself, or {"watch_id": <id>, "page_id": <the
           page id the iPhone got>} for a watch. An iPad may say
           {"device_kind": "ipad"} (capability ``starter_page_pad``): its
           page is the Home page that fills an iPad, and the page an iPhone
           gets in a home with too little for it.
    Reply, the iPhone: {"ok": true, "made": false, "reason": "has_pages" |
           "nothing_to_show"}, or {"ok": true, "made": true, "page_id",
           "revision": <the iPhone's pages record revision>, "page": <the
           page as the iPhone's record holds it>, "states": {<entity id>:
           {"state", "attributes"}}}.
    Reply, a watch: {"ok": true, "made": false, "reason": "has_pages" |
           "has_own_setup"}, or {"ok": true, "made": true, "revision": <the
           watch's pages record revision>}.
    Refusal: signed {"ok": false, "error", "message"}: ``not_an_iphone`` 403
             (any signer but an iPhone entry, a watch's pair too),
             ``invalid`` 400 (``watch_id`` or ``page_id`` without the other,
             or either not text), ``unknown_device`` 409 (no such paired
             watch: one confirmed with ``result: "waiting"`` lands on its next
             status poll, so the iPhone asks again), ``not_your_watch`` 403
             (a watch not bound to the signer's Home Assistant user, or an
             iPhone's id), ``unknown_page`` 409 (the iPhone holds no library
             page with that id), ``awaiting_move`` 409 (the watch waits for an
             iPhone to move its setup here), ``wrong_kind`` 409 (an iPad's
             page for no iPad), ``not_reported`` 409 (the watch
             has not said since it was paired whether it runs only the
             standard settings, ``standard_settings`` in its
             ``update_metadata``, within ``_STARTER_REPORT_WAIT_SECONDS`` of
             the ask: asked again, as for ``unknown_device``, it lands once
             the watch has said; the iPhone apps up to 3.2.0 do not ask
             again), ``unavailable`` 503 (the first
             record the disk refused, or no store); any other refusal of the
             store as for ``watch_config_put`` (``_watch_config_refusal``).

    The iPhone: one holding a pages record is answered ``has_pages`` and
    nothing changes. Else the page (``starter_page.py``) is made in the
    library and picked onto the iPhone, which makes its first pages record,
    on disk before the 200. A home with nothing to show is answered
    ``nothing_to_show``. Asked again (a lost reply, or a 503), the page this
    op made for the iPhone in this run is answered as made once its record
    is on disk.

    A watch: a copy of the page the iPhone got is put on the watch, under the
    same page id (``WatchConfigStore.library_give_page``; the two never follow
    each other), its first pages record on disk before the 200. Of an iPad's
    page, which no watch can show, the watch gets a page of its own.
    A watch holding a pages record is answered ``has_pages``, or as made
    when that record holds the page already (asked again). The page goes
    only on a watch that said it has no setup of its own
    (``standard_settings`` true, as `_phone_may_start_watch_settings` reads
    it). A watch that said false is answered ``has_own_setup`` and keeps its
    own, which it sends as its seed: a starter page made first would become
    its record and replace them. A watch that has not said yet is waited for
    (``_starter_watch_report``), since a fresh watch says so seconds after
    its pair lands and the iPhone asks right after it confirmed the code.

    A known gap: ``standard_settings`` speaks of the watch's settings, not
    its pages. A watch Forgotten and paired again goes back to the standard
    settings while it keeps pages that were its own seed, so it says true
    and can still get the starter page before its pages seed lands (it then
    pulls the starter page, and its old pages stay in the library). And a
    fresh watch whose settings someone changed says false and gets no page.
    Only a report of its own pages from the watch can close this; Home
    Assistant holds nothing that says it.
    """
    store = getattr(ctx.domain_data, "watch_config_store", None)
    secrets = getattr(ctx.domain_data, "widget_secret_store", None)
    if store is None or secrets is None:
        return _starter_page_refusal(ctx, "unavailable", "integration not ready")
    if not _caller_is_iphone(ctx):
        return _starter_page_refusal(
            ctx, "not_an_iphone", f"Only {_a_phone(ctx)} asks for a starter page."
        )
    if "watch_id" in ctx.payload or "page_id" in ctx.payload:
        return await _starter_page_on_watch(ctx, store, secrets)
    owner = ctx.watch_id
    try:
        page_kind = store.page_kind_for(owner, ctx.payload.get("device_kind"))
    except WatchConfigStoreError as err:
        return _starter_page_store_refusal(ctx, err)
    made = ctx.domain_data.starter_pages.get(owner)
    if not store.holds_no_record(owner, "pages"):
        page = _held_page(store, owner, made) if made is not None else None
        if page is None:
            return ctx.signed_json({"ok": True, "made": False, "reason": "has_pages"})
        if not await store.async_ensure_saved(owner):
            return _starter_page_unsaved(ctx)
        return _starter_page_made(ctx, store, owner, page)
    page = _starter_pad_page(ctx, owner) if page_kind == "ipad" else None
    if page is None:
        page_kind = "iphone"
        page = _starter_small_page(ctx)
        if page is None:
            return ctx.signed_json({"ok": True, "made": False, "reason": "nothing_to_show"})
    try:
        added = store.library_first_page(
            owner, {"schemaVersion": 1, "pages": [page]}, updated_by=owner, device_kind=page_kind
        )
    except WatchConfigStoreError as err:
        if err.code == "has_pages":
            return ctx.signed_json({"ok": True, "made": False, "reason": "has_pages"})
        return _starter_page_store_refusal(ctx, err)
    ctx.domain_data.starter_pages[owner] = added["id"]
    _LOGGER.info(
        "Made starter page %s (%s) of %d tiles for %s",
        added["id"],
        page_kind,
        len(page["items"]),
        owner,
    )
    if not await store.async_save_before_reply(owner):
        # The record stays in memory and is written again on the next ask
        # (`async_ensure_saved`), which then answers it as made.
        return _starter_page_unsaved(ctx)
    held = _held_page(store, owner, added["id"])
    if held is None:
        return _starter_page_unsaved(ctx)
    return _starter_page_made(ctx, store, owner, held)


async def _starter_page_on_watch(ctx: _OpContext, store: Any, secrets: Any) -> Response:
    """The watch half of ``starter_page_make``."""
    watch_id = ctx.payload.get("watch_id")
    page_id = ctx.payload.get("page_id")
    if not isinstance(watch_id, str) or not watch_id or not isinstance(page_id, str) or not page_id:
        return _starter_page_refusal(ctx, "invalid", "watch_id and page_id are required")
    entry = secrets.get(watch_id)
    if entry is None:
        return _starter_page_refusal(
            ctx, "unknown_device", "That watch is not paired with Home Assistant yet."
        )
    if (
        is_iphone_entry(entry)
        or ctx.user_id is None
        or getattr(entry, "user_id", None) != ctx.user_id
    ):
        return _starter_page_refusal(
            ctx, "not_your_watch", f"That watch is not one of this {_phone_noun(ctx)}'s watches."
        )
    if store.library_page_of(ctx.watch_id, page_id) is None:
        return _starter_page_refusal(
            ctx, "unknown_page", f"This {_phone_noun(ctx)} holds no page {page_id}."
        )
    if store.holds_no_record(watch_id, "pages") and not secrets.may_await_move(watch_id):
        # A fresh watch says what it runs seconds after its pair lands.
        entry = await _starter_watch_report(store, secrets, watch_id)
        if entry is None:
            return _starter_page_refusal(
                ctx, "unknown_device", "That watch is not paired with Home Assistant yet."
            )
        if is_iphone_entry(entry) or getattr(entry, "user_id", None) != ctx.user_id:
            return _starter_page_refusal(
                ctx, "not_your_watch", f"That watch is not one of this {_phone_noun(ctx)}'s watches."
            )
    # Read again after the wait: the watch's own seed may have landed.
    if not store.holds_no_record(watch_id, "pages"):
        own = ctx.domain_data.starter_pages.get(watch_id)
        if _held_page(store, watch_id, store.given_page_id(watch_id, page_id)) is None and (
            own is None or _held_page(store, watch_id, own) is None
        ):
            return ctx.signed_json({"ok": True, "made": False, "reason": "has_pages"})
        # Asked again: the page is on the watch already.
        if not await store.async_ensure_saved(watch_id):
            return _starter_page_unsaved(ctx)
        record = store.get(watch_id, "pages")
        return ctx.signed_json({"ok": True, "made": True, "revision": record.revision})
    if secrets.may_await_move(watch_id):
        return _starter_page_refusal(
            ctx,
            "awaiting_move",
            "This watch is waiting for its iPhone to move its pages here.",
        )
    standard = getattr(entry, "standard_settings", None)
    if standard is False:
        return ctx.signed_json({"ok": True, "made": False, "reason": "has_own_setup"})
    if standard is not True:
        return _starter_page_refusal(
            ctx,
            "not_reported",
            "That watch has not told Home Assistant about its own setup yet. Ask again in a moment.",
        )
    held = _held_page(store, ctx.watch_id, page_id)
    try:
        if held is not None and is_pad_page(held):
            # A page as wide as an iPad is none for a watch: it gets the one
            # an iPhone would have given it.
            page = _starter_small_page(ctx)
            if page is None:
                return ctx.signed_json({"ok": True, "made": False, "reason": "nothing_to_show"})
            added = store.library_first_page(
                watch_id, {"schemaVersion": 1, "pages": [page]}, updated_by=ctx.watch_id
            )
            ctx.domain_data.starter_pages[watch_id] = added["id"]
        else:
            store.library_give_page(
                ctx.watch_id,
                watch_id,
                page_id,
                updated_by=ctx.watch_id,
                may_take=_own_items_only(ctx, secrets),
            )
    except WatchConfigStoreError as err:
        return _starter_page_store_refusal(ctx, err)
    _LOGGER.info("Put starter page %s on %s for %s", page_id, watch_id, ctx.watch_id)
    if not await store.async_save_before_reply(watch_id):
        return _starter_page_unsaved(ctx)
    record = store.get(watch_id, "pages")
    return ctx.signed_json({"ok": True, "made": True, "revision": record.revision})


async def _op_areas_get(ctx: _OpContext) -> Response:
    """The home's floors, its areas with the entities in each, and every
    entity.

    Body:  {}
    Reply: {"ok": true,
            "areas": [{"id", "name", "floor_id": <id> | null,
                       "entity_ids": [<id>]}],
            "entities": [{"id", "name", "area_id": <id> | null,
                          "device_class": <str> | null,
                          "device_id": <id> | null,
                          "device_name": <str> | null,
                          "device_model": <str> | null,
                          "entity_category": <str> | null,
                          "hidden": <bool>}],
            "floors": [{"id", "name", "level": <int> | null}],
            "user_name": <str> | null}

    Every area, sorted by name, its entity ids sorted, with the Home
    Assistant floor it is on. ``entities`` is every entity with a state,
    sorted by name, for the iPhone's "All Devices" pick; its device class,
    device, device name and model let the iPhone ask whether a scanned TV
    or fridge is one device of its room. ``entity_category`` (``"config"``,
    ``"diagnostic"``, else null) and ``hidden`` (the registry entry is
    hidden) let both the panel and the iPhone tell which devices wait in a
    room for a pin (the waiting rule); an entity outside the registry has
    null and false. ``floors`` is every
    Home Assistant floor, sorted by level (no level last) then name, for the
    iPhone's "Which floor are you on?" before a scan. Older apps ignore the
    keys they do not know. An entity's own area wins over its device's;
    disabled entities are left out, hidden ones kept (see
    ``home_areas.py``). ``user_name`` is the name of the Home Assistant user
    the calling device is bound to, trimmed, null for a device bound to no
    one or a user with no name: the iPhone's Assist reads "the office" as
    the room that carries that person's name. An area or an entity with
    other names in Home Assistant carries ``"aliases": [<str>]`` too (no key
    for none): Assist reads them as more words for the room or the thing.
    Read only, and open to any paired device.
    """
    user = await ctx.hass.auth.async_get_user(ctx.user_id) if ctx.user_id else None
    name = getattr(user, "name", None)
    return ctx.signed_json({
        "ok": True,
        "areas": home_areas(ctx.hass),
        "entities": home_entities(ctx.hass),
        "floors": home_floors(ctx.hass),
        "user_name": (name.strip() or None) if isinstance(name, str) else None,
    })


# ── the client certificate and the logs (link removal, step 4) ────────────
#
# Home Assistant keeps one client certificate per Home Assistant user
# (``client_certificate_store.py``): a phone hands it over, every device of
# that user fetches it, and both ways it travels in a sealed box
# (``sealed_box.py``) keyed by the caller's own secret, since the home address
# is often plain http. Open to any device bound to a user, admin or not: the
# certificate is the user's own. A device with no bound user (paired before
# user binding and not yet re-provisioned) is refused with a signed 403.

_CLIENT_CERTIFICATE_STATUS = {
    "invalid": 400,
    "fingerprint_mismatch": 400,
    "bad_pkcs12": 400,
    "forbidden": 403,
    "too_large": 413,
    "unavailable": 503,
}
# A put is a JSON body around a sealed box around a .p12 of at most 32 KiB as
# base64: base64 twice over, about 67 KiB at the cap with a long password.
# The raw body is held to this before anything is decoded.
_CLIENT_CERTIFICATE_PUT_MAX_BODY_BYTES = 96 * 1024


def _client_certificate_refusal(ctx: _OpContext, code: str, message: str) -> Response:
    return ctx.signed_json(
        {"ok": False, "error": code, "message": message},
        status=_CLIENT_CERTIFICATE_STATUS.get(code, 400),
    )


def _client_certificate_gate(ctx: _OpContext) -> tuple[Any, Response | None]:
    """The store, or the refusal: ``unavailable`` 503 with no store or an
    unreadable file, ``forbidden`` 403 for a device bound to no user."""
    store = getattr(ctx.domain_data, "client_certificate_store", None)
    if store is None or not store.available:
        return None, _client_certificate_refusal(ctx, "unavailable", "integration not ready")
    if not ctx.user_id:
        return None, _client_certificate_refusal(
            ctx,
            "forbidden",
            "this device is not bound to a Home Assistant user; sign in again to bind it",
        )
    return store, None


def _client_certificate_source(ctx: _OpContext) -> str:
    """The path a device's put or delete is filed under: ``android`` for an
    Android phone or a Wear OS watch, ``iphone`` for an Apple device, as
    before. Both are a phone's path; the panel names the app."""
    if _caller_runs_android(ctx):
        return CLIENT_CERTIFICATE_SOURCE_ANDROID
    return CLIENT_CERTIFICATE_SOURCE_IPHONE


async def _op_client_certificate_put(ctx: _OpContext) -> Response:
    """A phone hands over its client certificate for its bound user.

    Body:  {"sealed": <envelope>}, the envelope sealed with the signer's
           secret under the op name ``client_certificate_put`` around
           {"pkcs12": <base64>, "passphrase": <string>, "fingerprint": <hex>}
    Reply: {"ok": true, "revision": <int>, "changed": <bool>,
            "fingerprint": <hex>}
    Refusal: signed {"ok": false, "error", "message"}: ``invalid`` 400 (a
             sealed box that is malformed or does not open, a plaintext of
             the wrong shape), ``fingerprint_mismatch`` 400 (not the SHA-256
             of the bytes), ``bad_pkcs12`` 400 (does not open with the
             password, or holds no key and certificate), ``too_large`` 413
             (a .p12 over 32 KiB), ``forbidden`` 403 (no bound user),
             ``unavailable`` 503. A refusal leaves the stored one alone.

    The same fingerprint again changes nothing: ``changed`` false and the
    stored revision. A new one adds one to the revision and wakes the polls
    of every device of the user.

    A migration path only, now that the panel imports the certificate
    (``client_certificate_ws.py``): once the panel has written the user's
    record, this changes nothing and answers ``changed`` false with the
    record's revision and fingerprint (null after a removal in the panel),
    the reply the phone already takes as settled, so it stops trying. The
    store logs that once.
    """
    store, refused = _client_certificate_gate(ctx)
    if refused is not None:
        return refused
    if len(ctx.body) > _CLIENT_CERTIFICATE_PUT_MAX_BODY_BYTES:
        return _client_certificate_refusal(ctx, "too_large", "a .p12 is at most 32 KiB")
    try:
        plaintext = open_box(
            ctx.secret_bytes,
            ctx.watch_id,
            "client_certificate_put",
            ctx.payload.get("sealed"),
            max_box_chars=_CLIENT_CERTIFICATE_PUT_MAX_BODY_BYTES,
        )
    except SealedBoxError as err:
        return _client_certificate_refusal(ctx, "invalid", err.message)
    try:
        inner = orjson.loads(plaintext)
    except orjson.JSONDecodeError:
        return _client_certificate_refusal(
            ctx, "invalid", "the sealed box does not hold a JSON object"
        )
    try:
        record, changed = await store.async_put(
            ctx.user_id, inner, source=_client_certificate_source(ctx)
        )
    except ClientCertificateError as err:
        return _client_certificate_refusal(ctx, err.code, err.message)
    return ctx.signed_json(
        {
            "ok": True,
            "revision": record.revision,
            "changed": changed,
            "fingerprint": (
                record.certificate.fingerprint if record.certificate is not None else None
            ),
        }
    )


async def _op_client_certificate_delete(ctx: _OpContext) -> Response:
    """A phone removed its certificate: clear its bound user's.

    Body:  {}
    Reply: {"ok": true, "revision": <int>, "changed": <bool>}
    Refusal: as for the put: ``forbidden`` 403, ``unavailable`` 503.

    The record stays with no certificate and a new revision, so every
    device of the user sees the change on its next poll. With nothing held
    nothing changes (``revision`` 0 when the user never had a record). Nor
    does it change a record the panel wrote: ``changed`` false with its
    revision, as for the put.
    """
    store, refused = _client_certificate_gate(ctx)
    if refused is not None:
        return refused
    try:
        revision, changed = store.delete(ctx.user_id, source=_client_certificate_source(ctx))
    except ClientCertificateError as err:
        return _client_certificate_refusal(ctx, err.code, err.message)
    return ctx.signed_json({"ok": True, "revision": revision, "changed": changed})


async def _op_client_certificate_get(ctx: _OpContext) -> Response:
    """The bound user's certificate, sealed for the caller.

    Body:  {}
    Reply: {"ok": true, "revision": <int>, "present": false}, or
           {"ok": true, "revision": <int>, "present": true,
            "fingerprint": <hex>, "sealed": <envelope>}, the envelope sealed
           with the caller's own secret under the op name
           ``client_certificate_get`` around {"pkcs12": <base64>,
           "passphrase": <string>, "fingerprint": <hex>}. ``revision`` is 0
           when the user never had a record.
    Refusal: as for the put: ``forbidden`` 403, ``unavailable`` 503.
    """
    store, refused = _client_certificate_gate(ctx)
    if refused is not None:
        return refused
    try:
        record = store.get(ctx.user_id)
    except ClientCertificateError as err:
        return _client_certificate_refusal(ctx, err.code, err.message)
    if record is None or record.certificate is None:
        return ctx.signed_json(
            {"ok": True, "revision": record.revision if record else 0, "present": False}
        )
    sealed = seal(
        ctx.secret_bytes,
        ctx.watch_id,
        "client_certificate_get",
        orjson.dumps(record.certificate.as_wire_dict()),
    )
    return ctx.signed_json(
        {
            "ok": True,
            "revision": record.revision,
            "present": True,
            "fingerprint": record.certificate.fingerprint,
            "sealed": sealed,
        }
    )


async def _op_watch_logs_put(ctx: _OpContext) -> Response:
    """A device sends its support bundle for its diagnostics download.

    Body:  {"bundle": <object>}, at most 2 MiB in all
    Reply: {"ok": true, "received_at": <ISO 8601 UTC>, "bytes": <int>}
    Refusal: signed {"ok": false, "error", "message"}: ``too_large`` 413
             (a body over 2 MiB), ``invalid`` 400 (no bundle object),
             ``unavailable`` 503.

    Stored under the signing id, replacing that device's last upload. Any
    paired device may send its own; nothing in the body names another.
    """
    store = getattr(ctx.domain_data, "watch_logs_store", None)
    if store is None:
        return ctx.signed_json(
            {"ok": False, "error": "unavailable", "message": "integration not ready"},
            status=503,
        )
    if len(ctx.body) > WATCH_LOGS_MAX_BODY_BYTES:
        return ctx.signed_json(
            {
                "ok": False,
                "error": "too_large",
                "message": f"logs are at most {WATCH_LOGS_MAX_BODY_BYTES // (1024 * 1024)} MiB",
            },
            status=413,
        )
    try:
        entry = await store.async_put(ctx.watch_id, ctx.payload.get("bundle"))
    except WatchLogsError as err:
        return ctx.signed_json(
            {"ok": False, "error": err.code, "message": err.message}, status=400
        )
    return ctx.signed_json(
        {"ok": True, "received_at": entry.received_at, "bytes": entry.bytes}
    )


# Op dispatch table. Adding a new op = add a key here.
_OP_HANDLERS: dict[str, Any] = {
    "watch_config_get": _op_watch_config_get,
    "watch_config_put": _op_watch_config_put,
    "watch_voices_put": _op_watch_voices_put,
    # An iPhone reads the voices of one of its watches (phone_watch_look).
    "watch_voices_get": _op_watch_voices_get,
    "phone_pages_offer": _op_phone_pages_offer,
    "phone_pages_link_watch": _op_phone_pages_link_watch,
    "http_actions_hand_over": _op_http_actions_hand_over,
    "http_actions_get": _op_http_actions_get,
    "http_action_run": _op_http_action_run,
    "page_image_get": _op_page_image_get,
    "page_image_put": _op_page_image_put,
    "page_image_list": _op_page_image_list,
    "page_image_edit_get": _op_page_image_edit_get,
    "page_image_replace": _op_page_image_replace,
    # The home map (home_map_store.py, home_areas.py).
    "home_map_get": _op_home_map_get,
    "home_map_put": _op_home_map_put,
    "home_map_page_add": _op_home_map_page_add,
    # Ready-made Room and Music pages (ready_page.py).
    "ready_page_choices": _op_ready_page_choices,
    "ready_page_add": _op_ready_page_add,
    # The iPhone's page editor (page_editor_ops.py).
    "my_devices_get": page_editor_ops.op_my_devices_get,
    "pages_list": page_editor_ops.op_pages_list,
    "page_get": page_editor_ops.op_page_get,
    "page_edit": page_editor_ops.op_page_edit,
    "page_versions": page_editor_ops.op_page_versions,
    "page_version": page_editor_ops.op_page_version,
    "page_version_restore": page_editor_ops.op_page_version_restore,
    "page_create": page_editor_ops.op_page_create,
    "page_copy": page_editor_ops.op_page_copy,
    "page_remove": page_editor_ops.op_page_remove,
    "pages_arrange": page_editor_ops.op_pages_arrange,
    "page_tiles_make": page_editor_ops.op_page_tiles_make,
    "looks_list": page_editor_ops.op_looks_list,
    "looks_save": page_editor_ops.op_looks_save,
    "looks_delete": page_editor_ops.op_looks_delete,
    # A new iPhone's starter page, and the same page on its watch
    # (starter_page.py).
    "starter_page_make": _op_starter_page_make,
    # Timers (timed_actions.py).
    "timed_action_start": _op_timed_action_start,
    "timed_action_change": _op_timed_action_change,
    # Tell me when (tell_me_when.py).
    "alert_choices": _op_alert_choices,
    "alert_subscribe": _op_alert_subscribe,
    "alert_list": _op_alert_list,
    # Activity (activity.py).
    "activity_get": _op_activity_get,
    # Device (device_parts.py).
    "device_get": _op_device_get,
    "room_get": _op_room_get,
    "room_set": _op_room_set,
    # Live watts (live_watts.py).
    "power_get": _op_power_get,
    "energy_get": _op_energy_get,
    # Tile marks (tile_marks.py).
    "tile_mark_get": _op_tile_mark_get,
    "tile_mark_set": _op_tile_mark_set,
    "tile_marks_get": _op_tile_marks_get,
    # The family book (family_book.py) and words in rooms (announce.py).
    "chores_get": _family_op("chores_get"),
    "chore_done": _family_op("chore_done"),
    "chore_check": _family_op("chore_check"),
    "reward_take": _family_op("reward_take"),
    "reward_undo": _family_op("reward_undo"),
    "chores_edit": _family_op("chores_edit"),
    "baby_get": _family_op("baby_get"),
    "baby_add": _family_op("baby_add"),
    "baby_change": _family_op("baby_change"),
    "baby_remove": _family_op("baby_remove"),
    "baby_edit": _family_op("baby_edit"),
    "medicines_get": _family_op("medicines_get"),
    "medicine_take": _family_op("medicine_take"),
    "medicines_edit": _family_op("medicines_edit"),
    "announce": _op_announce,
    # Prices, what is usual and ringing a phone
    # (prices.py, usual.py, usual_day.py, phone_ring.py), and when a sensor last
    # said the same again (reported.py).
    "prices_get": _op_prices_get,
    "usual_get": _op_usual_get,
    "usual_day_get": _op_usual_day_get,
    "reported_get": _op_reported_get,
    "phone_ring": _op_phone_ring,
    # Comfort (comfort.py).
    "comfort_get": _op_comfort_get,
    "comfort_pause": _op_comfort_pause,
    "comfort_resume": _op_comfort_resume,
    "comfort_doors_get": _op_comfort_doors_get,
    "comfort_doors_set": _op_comfort_doors_set,
    # Vacuum view (vacuum_view.py).
    "vacuum_get": _op_vacuum_get,
    "vacuum_clean": _op_vacuum_clean,
    "vacuum_part_reset": _op_vacuum_part_reset,
    "vacuum_map": _op_vacuum_map,
    # Leaving and Hush (house.py).
    "automation_runs": _op_automation_runs,
    "house_get": _op_house_get,
    "house_leave": _op_house_leave,
    "house_undo": _op_house_undo,
    "house_hush": _op_house_hush,
    "house_rules_set": _op_house_rules_set,
    # Lock Up (house.py).
    "house_lock_up": _op_house_lock_up,
    # Find (entity_index.py).
    "entity_index": _op_entity_index,
    # Which room (room_clues.py) and Bring It Here (music_bring.py).
    "room_clues": _op_room_clues,
    "music_here": _op_music_here,
    "music_bring": _op_music_bring,
    # Put it back and Remember This Room (put_back.py).
    "put_back_get": _op_put_back_get,
    "put_back_do": _op_put_back_do,
    "room_remember": _op_room_remember,
    "room_remembered": _op_room_remembered,
    "room_put_back": _op_room_put_back,
    "room_forget": _op_room_forget,
    # Rewind (rewind.py).
    "rewind_get": _op_rewind_get,
    # A photo you can control (photo_scene.py, photo_lamps.py).
    "photo_scene_list": photo_scene_ops.op_list,
    "photo_scene_get": photo_scene_ops.op_get,
    "photo_scene_put": photo_scene_ops.op_put,
    "photo_scene_picture": photo_scene_ops.op_picture,
    "photo_scene_picture_put": photo_scene_ops.op_picture_put,
    "photo_scene_remove": photo_scene_ops.op_remove,
    "photo_scene_place": photo_scene_ops.op_place,
    "photo_lamps": photo_scene_ops.op_lamps,
    "routine_run": _op_routine_run,
    "routine_get": _op_routine_get,
    "routine_undo": _op_routine_undo,
    # Home Check (home_check.py).
    "home_check_get": _op_home_check_get,
    "home_check_hide": _op_home_check_hide,
    "home_check_install": _op_home_check_install,
    "home_check_skip": _op_home_check_skip,
    "home_check_backup": _op_home_check_backup,
    "home_check_restart": _op_home_check_restart,
    "doorbell_list": _op_doorbell_list,
    # An iPad on the wall (wall.py).
    "wall_get": _op_wall_get,
    "frame_folders": _op_frame_folders,
    "frame_list": _op_frame_list,
    "frame_picture": _op_frame_picture,
    "pad_doors_get": _op_pad_doors_get,
    # Kids and Guest (who.py).
    "who_get": op_who_get,
    "who_set": op_who_set,
    "who_pin_set": op_who_pin_set,
    "who_unlock": op_who_unlock,
    # Calendars by days (calendar_edit.py).
    "calendar_list": _op_calendar_list,
    "events_get": _op_events_get,
    "event_add": _op_event_add,
    "event_change": _op_event_change,
    "event_remove": _op_event_remove,
    # Home Assistant shows things on an iPad (pad_show.py).
    "pad_shown": _op_pad_shown,
    "pad_report": _op_pad_report,
    "doorbell_get": _op_doorbell_get,
    "doorbell_set": _op_doorbell_set,
    "doorbell_test": _op_doorbell_test,
    "doorbell_say": _op_doorbell_say,
    "camera_talk_list": _op_camera_talk_list,
    "camera_say": _op_camera_say,
    # Camera full screen buttons (camera_controls.py).
    "camera_parts": _op_camera_parts,
    "camera_act": _op_camera_act,
    "camera_clip": _op_camera_clip,
    # Live Activities (live_activities.py).
    "live_token_put": _op_live_token_put,
    "live_set": _op_live_set,
    "live_list": _op_live_list,
    "live_action": _op_live_action,
    # Arriving home (arrival.py).
    "arrival_get": _op_arrival_get,
    "arrival_set": _op_arrival_set,
    "arrival_here": _op_arrival_here,
    "alert_cancel": _op_alert_cancel,
    # Favorites (light_favorites.py).
    "light_favorite_save": _op_light_favorite_save,
    "light_favorite_rename": _op_light_favorite_rename,
    "light_favorite_delete": _op_light_favorite_delete,
    "light_favorite_apply": _op_light_favorite_apply,
    "media_started": _op_media_started,
    "media_favorite_choices": _op_media_favorite_choices,
    # What a player can start (media_picks.py) and what a script asks for
    # (script_fields.py).
    "media_picks": _op_media_picks,
    "media_pick_start": _op_media_pick_start,
    "media_pick_picture": _op_media_pick_picture,
    "script_fields_get": _op_script_fields_get,
    "areas_get": _op_areas_get,
    "client_certificate_put": _op_client_certificate_put,
    "client_certificate_get": _op_client_certificate_get,
    "client_certificate_delete": _op_client_certificate_delete,
    "watch_logs_put": _op_watch_logs_put,
    "complications_sync": _op_complications_sync,
    "complications_restore": _op_complications_restore,
    "complications_create": _op_complications_create,
    "complications_move_status": _op_complications_move_status,
    "service": _op_service,
    "state": _op_state,
    "history": _op_history,
    "statistics": _op_statistics,
    "list": _op_list,
    # One request for a whole face's text sources. Every section is answered
    # by the same reader the single op above calls.
    "bundle": _op_bundle,
    "states_batch": _op_states_batch,
    "info": _op_info,
    "snapshot": _op_snapshot,
    # Kept for app 3.0.x (its iPhone Camera Framing and Camera Settings).
    "set_snapshot_crop": _op_set_snapshot_crop,
    "get_snapshot_crop": _op_get_snapshot_crop,
    "snapshot_crops_status": _op_snapshot_crops_status,
    "get_snapshot_concurrency": _op_get_snapshot_concurrency,
    "set_snapshot_concurrency": _op_set_snapshot_concurrency,
    "set_stream_entity": _op_set_stream_entity,
    "get_stream_entity": _op_get_stream_entity,
    # Kept for app 3.0.x: a clear refusal in place of "update the integration".
    "webhook_provision": _op_webhook_provision,
    # Kept for app 3.0.x (its iPhone's Watch Integration Key row).
    "watch_secret_status": _op_watch_secret_status,
    "notification_snapshot": _op_notification_snapshot,
    "template": _op_template,
    "services_list": _op_services_list,
    "config_entries_list": _op_config_entries_list,
    "mass_players": _op_mass_players,
    "mass_queue": _op_mass_queue,
    "mass_play_queue_item": _op_mass_play_queue_item,
    "remote_command": _op_remote_command,
    "fire_event": _op_fire_event,
    "notifications_register": _op_notifications_register,
    "notifications_status": _op_notifications_status,
    "send_test_notification": _op_send_test_notification,
    "pro_open_on_phone": _op_pro_open_on_phone,
    # An iPhone says its move for a watch is finished.
    "move_finished": _op_move_finished,
    "audio_upload": _op_audio_upload,
    "camera_batch": _op_camera_batch,
    "snapshots_open": _op_snapshots_open,
    "camera_devices": _op_camera_devices,
    "entity_image": _op_entity_image,
    "entity_picture": _op_entity_picture,
    # The name the op was born under. Kept registered because the watch app's
    # person tiles still send it, and an older watch never learns the new one.
    "person_picture": _op_entity_picture,
    "stream_open": _op_stream_open,
    "stream_update": _op_stream_update,
    "stream_close": _op_stream_close,
    # The iPhone's live camera tiles over WebRTC (camera_webrtc.py).
    "webrtc_cameras": _op_webrtc_cameras,
    "webrtc_offer": _op_webrtc_offer,
    "webrtc_candidates": _op_webrtc_candidates,
    "webrtc_keepalive": _op_webrtc_keepalive,
    "webrtc_close": _op_webrtc_close,
    "verify_identity": _op_verify_identity,
    "update_metadata": _op_update_metadata,
    # The caller's home network and internet addresses (watch_addresses.py).
    "addresses_get": _op_addresses_get,
    "addresses_set": _op_addresses_set,
    "rekey": _op_rekey,
    # An iPhone looks up and confirms its watch's code (phone_confirms_pair).
    "pair_lookup": _op_pair_lookup,
    "pair_confirm": _op_pair_confirm,
}
