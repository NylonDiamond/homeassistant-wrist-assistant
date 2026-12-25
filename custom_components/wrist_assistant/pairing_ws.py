"""WebSocket commands that pair a device in the panel: by code, and by QR code.

**By code.** A watch with no iPhone, or an iPhone, posts its id to the
unauthenticated ``/v2/pair/start`` (``WAPairStartView``) and shows the code it
gets back. A signed-in user types the code into the panel, which looks it up
and then confirms it here. The confirm is what approves the pair for the widget secret
store, bound to a Home Assistant user the same way ``register_secret`` binds a
pair to the user behind its bearer.

A device on a current build sends an X25519 public key rather than a secret
(``wa_pair_requests.validate_pair_start``). For such a request the confirm
makes the secret here and keeps a copy sealed to that key, which the device
fetches from ``/v2/pair/status``; the pairing is stored when it does
(``async_pair_status``), never before. An older watch sends its secret, and
the confirm stores that one, as it always did.

**By QR code.** ``pair/offer`` makes a one-use token for an iPhone and answers
the ``wristassistant://pair#...`` link the panel draws as a QR code. The phone
redeems it at ``/v2/pair/redeem`` (``WAPairRedeemView``), and the panel polls
``pair/offer_status`` to learn when. Closing the dialog cancels the offer.

The bound user is whose device it is: it runs with that user's rights, and
Fast alerts for it go to that user's iPhones. The panel asks "Whose watch is
this?" (or iPhone) and sends the answer as ``user_id``; with none (an older
panel) the confirming user is bound, as before.

Every command is open to every signed-in user, so a household member pairs
their own devices, the same as ``/v2/register_secret`` has always let any
user pair through the iPhone's sign-in. What only an administrator may do is
checked inside the commands: pair a device for another user (``_pick_user``),
take over a device bound to someone else (the confirm's
``paired_by_other_user``), and make a QR offer with ``replace``. A
non-administrator also sees and cancels only the QR offers they made
themselves.

Commands:

    wrist_assistant/pair/lookup        {code}
    wrist_assistant/pair/confirm       {code, user_id?, replace?, allow_remote?}
    wrist_assistant/pair/offer         {user_id?, replace?, kind?}
    wrist_assistant/pair/offer_status  {offer_id}
    wrist_assistant/pair/offer_cancel  {offer_id}

The iPhone runs the same lookup and confirm of a watch's code as signed ops
(``pair_lookup``, ``pair_confirm`` in ``wa_v2_views.py``, capability
``phone_confirms_pair``), through ``lookup_code`` and ``async_confirm_code``
here, always for its own user and never as an administrator.

Codes are compared upper-cased with spaces and hyphens dropped. Refusals are
WebSocket errors: ``unavailable`` (the integration is not ready),
``unknown_code`` (no such code, or it expired, or it was already confirmed),
``needs_replace`` (the device is paired already and ``replace`` was not
set), ``needs_allow_remote`` (the request came from outside the home network
and ``allow_remote`` was not set), ``paired_by_other_user``,
``paired_by_no_one`` (a non-admin re-keying a device bound to no one),
``not_a_watch_code`` (the iPhone's ops only: a code of an iPhone),
``unauthorized`` (a non-admin naming another user), ``invalid_user`` (no
such user, a deactivated one, or one Home Assistant made for itself),
``too_many_offers``, and the field checks' own codes (``invalid_watch_id``,
``invalid_field``, ``invalid_secret``, ``invalid_algo``) with
``register_secret``'s texts.
"""

from __future__ import annotations

import asyncio
import base64
import logging
import secrets
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.components.websocket_api import ActiveConnection
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import instance_id as ha_instance_id

from .const import DOMAIN
from .device_lookup import show_reported_device
from .device_platform import default_platform, device_noun, entry_form, general_words
from .logbook_events import log_secret_registered, log_secret_reprovisioned
from .sealed_box import PAIRED_SECRET_BYTES, SealedBoxError, seal_pair_secret
from .wa_pair_requests import (
    OFFER_STATE_EXPIRED,
    OFFER_STATE_REDEEMED,
    PAIR_KIND_IPHONE,
    PAIR_KIND_WATCH,
    PairFields,
    PairOfferStore,
    PairRequestStore,
    ParkedPairing,
    build_offer_url,
    validate_pair_fields,
)
from .widget_secret_store import (
    LABEL_IPHONE_SELF_PROVISION,
    LABEL_WATCH_CODE_PAIR,
    WidgetSecretStore,
)

_LOGGER = logging.getLogger(__name__)

_CMD_LOOKUP = f"{DOMAIN}/pair/lookup"
_CMD_CONFIRM = f"{DOMAIN}/pair/confirm"
_CMD_OFFER = f"{DOMAIN}/pair/offer"
_CMD_OFFER_STATUS = f"{DOMAIN}/pair/offer_status"
_CMD_OFFER_CANCEL = f"{DOMAIN}/pair/offer_cancel"

# The label a confirmed code pairing is stored with, by kind. The label is
# what makes an entry an iPhone (`WidgetSecretEntry.device_kind`).
_LABEL_FOR_KIND = {
    PAIR_KIND_WATCH: LABEL_WATCH_CODE_PAIR,
    PAIR_KIND_IPHONE: LABEL_IPHONE_SELF_PROVISION,
}


def _stores(hass: HomeAssistant) -> tuple[PairRequestStore, WidgetSecretStore] | None:
    domain_data = hass.data.get(DOMAIN)
    pair_store = getattr(domain_data, "pair_request_store", None)
    secret_store = getattr(domain_data, "widget_secret_store", None)
    if pair_store is None or secret_store is None:
        return None
    return pair_store, secret_store


def _offer_store(hass: HomeAssistant) -> PairOfferStore | None:
    return getattr(hass.data.get(DOMAIN), "pair_offer_store", None)


def _user_id(connection: ActiveConnection) -> str | None:
    user = getattr(connection, "user", None)
    return user.id if user is not None else None


def _device_noun(kind: str, platform: str | None = None, form: str | None = None) -> str:
    """"iPhone" or "watch", "iPad" for an iPad and "phone" for an Android phone."""
    return device_noun(kind, platform, form)


def _may_see_offer(connection: ActiveConnection, offer: Any) -> bool:
    """Whether the caller may read or cancel a QR offer.

    An administrator any offer; anyone else only one they made themselves
    (``admin_id`` records the maker, whoever they are). The offer id is a
    hash of a secret token and is handed only to its maker, so this is a
    second lock rather than the only one.
    """
    user = getattr(connection, "user", None)
    if user is None:
        return False
    if getattr(user, "is_admin", False):
        return True
    return offer.admin_id is not None and offer.admin_id == user.id


@callback
def async_register_pairing_commands(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_pair_lookup)
    websocket_api.async_register_command(hass, ws_pair_confirm)
    websocket_api.async_register_command(hass, ws_pair_offer)
    websocket_api.async_register_command(hass, ws_pair_offer_status)
    websocket_api.async_register_command(hass, ws_pair_offer_cancel)


def store_paired_device(
    hass: HomeAssistant,
    secret_store: WidgetSecretStore,
    fields: PairFields,
    *,
    user_id: str | None,
) -> str:
    """Write a pairing the panel approved, and everything that goes with it.

    Shared by the code confirm here and the QR redeem
    (``WAPairRedeemView``), so both make the same entry, the same Logbook
    row, the same binding and the same device rename. ``fields`` must carry
    the secret by now. Returns the store's ``new``, ``rekey`` or
    ``idempotent``.
    """
    watch_id = fields.watch_id
    existing = secret_store.get(watch_id)
    # An admin may hand a device over to another user, but the change of
    # owner should be visible in the log, not only in the store.
    if existing is not None and existing.user_id is not None and existing.user_id != user_id:
        _LOGGER.warning(
            "Pairing of watch_id=%s rebinds it from user %s to user %s",
            watch_id,
            existing.user_id,
            user_id,
        )
    # Pairing the same watch again (Replace, after the app was reinstalled,
    # say) keeps the iPhone it was paired with, which the panel names on its
    # card. Only while it stays with the same person: a watch taken over by
    # another user must not keep pointing at the old owner's phone. The code
    # label still keeps `watch_has_iphone` false, since no phone holds this
    # new key.
    owner_iphone_id = (
        existing.owner_iphone_id
        if existing is not None and existing.user_id in (None, user_id)
        else None
    )
    result = secret_store.register(
        watch_id=watch_id,
        secret_b64=fields.secret_b64,
        label=fields.label,
        algo=fields.algo,
        app_version=fields.app_version,
        app_build=fields.app_build,
        owner_iphone_id=owner_iphone_id,
        device_name=fields.device_name,
        screen_size=fields.screen_size,
        user_id=user_id,
        platform=fields.platform,
        form=fields.form,
    )
    if result == "new":
        log_secret_registered(
            hass, watch_id=watch_id, label=fields.label, app_version=fields.app_version
        )
    elif result == "rekey":
        log_secret_reprovisioned(
            hass, watch_id=watch_id, label=fields.label, app_version=fields.app_version
        )
    # A phone that was paired here before takes the watches that named it
    # when they were paired, if they are bound to no one. Only one that was
    # here before: an id no entry holds (never seen, or forgotten) is just
    # a name the pairing device chose, and must not collect the old watches
    # of whatever phone once had it.
    if user_id is not None and existing is not None:
        secret_store.bind_owned_watches(watch_id, user_id)
    # What the delta coordinator told the earlier pairing does not hold for
    # the app that paired now: its first poll must hear about the custom
    # complications at once, not one long poll later.
    coordinator = getattr(hass.data.get(DOMAIN), "coordinator", None)
    if coordinator is not None:
        coordinator.note_paired(watch_id)
    # A device that was paired before keeps its registry entry; show the name
    # it reports now. A user's own rename (`name_by_user`) still wins on display.
    if fields.device_name is not None or fields.form is not None:
        show_reported_device(
            dr.async_get(hass), watch_id, fields.device_name, secret_store.get(watch_id)
        )
    return result


async def async_pair_status(
    hass: HomeAssistant,
    pair_store: PairRequestStore,
    secret_store: WidgetSecretStore,
    watch_id: str,
) -> tuple[str, dict[str, str] | None]:
    """What ``/v2/pair/status`` answers, storing a sealed pairing on the
    first fetch of its box.

    The confirm parked the pairing with the box rather than storing it. The
    first time the box is handed out, the pairing goes through the shared
    write (``store_paired_device``) and the file is written at once, before
    the box leaves: a device that opens it and checks the key with
    ``verify_identity`` finds Home Assistant holding it, and no crash can
    lose a key the device was already given. Later fetches hand out the same
    box and store nothing. Anyone may fetch the box (only the device can
    open it), so a stranger's fetch stores the pairing early, which the
    confirm had decided anyway.
    """
    state, box = pair_store.status(watch_id)
    if state == "confirmed":
        parked = pair_store.take_parked(watch_id)
        if parked is not None:
            parked.result = store_paired_device(
                hass, secret_store, parked.fields, user_id=parked.user_id
            )
            await secret_store.async_save_now()
            _LOGGER.info(
                "Stored the sealed pairing of watch_id=%s as its box was fetched (%s)",
                watch_id,
                parked.result,
            )
    return state, box


# How long a sealed confirm waits for its device to fetch the box before it
# answers `waiting`. A device on the code screen polls every two or three
# seconds, so this covers a few polls.
_DELIVERY_WAIT_SECONDS = 10.0
_DELIVERY_POLL_SECONDS = 0.25


async def _wait_for_delivery(parked: ParkedPairing | None) -> str:
    """The store's result for a parked pairing once its box is fetched, or
    ``waiting`` when no fetch came within ``_DELIVERY_WAIT_SECONDS``."""
    if parked is None:
        return "waiting"
    waited = 0.0
    while parked.result is None and waited < _DELIVERY_WAIT_SECONDS:
        await asyncio.sleep(_DELIVERY_POLL_SECONDS)
        waited += _DELIVERY_POLL_SECONDS
    return parked.result if parked.result is not None else "waiting"


# ── by code ──────────────────────────────────────────────────────────────

# A refusal of the shared code bodies below, as (error code, message). The
# panel's commands send it as a WebSocket error, the iPhone's signed ops
# (``wa_v2_views._op_pair_lookup``, ``_op_pair_confirm``) as a signed body.
PairRefusal = tuple[str, str]


def _wrong_kind_refusal(
    kind: str, platform: str | None, only_kind: str | None, form: str | None = None
) -> PairRefusal | None:
    """The refusal of a code whose device is not of ``only_kind``, or None.

    The iPhone's ops take a watch's code only: an iPhone's code stays a job
    for the panel, so the words say where to type it.
    """
    if only_kind is None or kind == only_kind:
        return None
    noun = _device_noun(kind, platform, form)
    article = "an" if noun.lower().startswith("i") else "a"
    return (
        f"not_a_{only_kind}_code",
        (
            f"This code is for {article} {noun}, not a {_device_noun(only_kind)}. Type it "
            "in Home Assistant: HouseLit, Devices, Pair."
        ),
    )


def wrong_entry_refusal(existing: Any, only_kind: str | None) -> PairRefusal | None:
    """The refusal of a code whose id belongs to a paired device of another
    kind than ``only_kind``, or None.

    A device names its own id when it asks for a code, so a watch's code can
    carry the id of a paired iPhone. Confirmed with Replace it would re-key
    that iPhone and turn it into a watch, and the iPhone would lose its pair.
    Replace never changes this, as for the QR redeem's ``not_an_iphone``.
    """
    if only_kind is None or existing is None or existing.device_kind == only_kind:
        return None
    noun = _device_noun(
        existing.device_kind, getattr(existing, "platform", None), entry_form(existing)
    )
    return (
        f"not_a_{only_kind}",
        (
            f"This code uses the id of a paired {noun}, so it cannot pair a "
            f"{_device_noun(only_kind)}. Replace does not change that."
        ),
    )


def takeover_refusal(
    existing: Any, user_id: str | None, *, caller_is_admin: bool, noun: str
) -> PairRefusal | None:
    """Why the caller may not give a paired device a new key, or None.

    A non-admin may re-key only a device that is theirs; a device bound to
    someone else or to no one needs an administrator, as in register_secret,
    where a non-admin binds an unbound device only with its own key. A
    confirm always brings a new key. Checked before Replace, which they could
    tick and still never get past this. The iPhone's signed confirm is never
    an administrator's, whoever its user is.
    """
    if existing is None or caller_is_admin:
        return None
    if existing.user_id is not None and existing.user_id != user_id:
        return (
            "paired_by_other_user",
            (
                f"This {noun} is paired to another person. Only an administrator "
                "can replace that pairing."
            ),
        )
    if existing.user_id is None:
        return (
            "paired_by_no_one",
            (
                f"This {noun} was paired before devices belonged to a person. Only "
                "an administrator can replace that pairing."
            ),
        )
    return None


def lookup_code(
    pair_store: PairRequestStore,
    secret_store: WidgetSecretStore,
    code: str,
    *,
    user_id: str | None,
    only_kind: str | None = None,
) -> tuple[dict[str, Any] | None, PairRefusal | None]:
    """What a code stands for, seen by ``user_id``: the answer of the
    panel's ``pair/lookup`` and the iPhone's ``pair_lookup``, or a refusal.

    The only refusal is a code of another kind than ``only_kind``; an
    unknown or expired code is ``{"found": false}``. Looking up changes
    nothing.
    """
    now = pair_store.now()
    pending = pair_store.get(code, now=now)
    if pending is None:
        return {"found": False}, None
    fields = pending.fields
    refusal = _wrong_kind_refusal(pending.kind, fields.platform, only_kind, fields.form)
    if refusal is not None:
        return None, refusal
    existing = secret_store.get(fields.watch_id)
    return {
        "found": True,
        "watch_id": fields.watch_id,
        "kind": pending.kind,
        # The platform the device runs, its kind's Apple one when it
        # said none, so the panel names an Android phone as a phone.
        "platform": fields.platform or default_platform(pending.kind),
        # `ipad` for an iPad's code, and left out for every other device.
        **({} if fields.form is None else {"form": fields.form}),
        "device_name": fields.device_name,
        "screen_size": fields.screen_size,
        "app_version": fields.app_version,
        "app_build": fields.app_build,
        "expires_in": pair_store.expires_in(pending, now=now),
        "remote": pending.remote,
        "age_seconds": pair_store.age_seconds(pending, now=now),
        "already_paired": existing is not None,
        "paired_by_other_user": bool(
            existing is not None
            and existing.user_id is not None
            and existing.user_id != user_id
        ),
        "bound_user_id": existing.user_id if existing is not None else None,
        "needs_replace": existing is not None,
        "needs_allow_remote": pending.remote_public,
    }, None


async def async_confirm_code(
    hass: HomeAssistant,
    pair_store: PairRequestStore,
    secret_store: WidgetSecretStore,
    code: str,
    *,
    user_id: str | None,
    caller_is_admin: bool,
    replace: bool,
    allow_remote: bool,
    only_kind: str | None = None,
    confirmed_by: str | None = None,
) -> tuple[dict[str, Any] | None, PairRefusal | None]:
    """Pair the device behind a code, bound to ``user_id``: the body of the
    panel's ``pair/confirm`` and the iPhone's ``pair_confirm``.

    ``user_id`` is already picked (``_pick_user`` for the panel, the
    signer's own user for the iPhone). Answers the reply
    {"ok": true, "watch_id", "kind", "device_name", "result", "user_id"},
    or a refusal that leaves the code waiting. ``confirmed_by`` is only for
    the log line. Every rule is in ``ws_pair_confirm``'s note.
    """
    pending = pair_store.get(code)
    if pending is None:
        return None, ("unknown_code", "No pairing with that code. Codes last 10 minutes.")
    noun = _device_noun(pending.kind, pending.fields.platform, pending.fields.form)
    stored = pending.fields
    watch_id = stored.watch_id
    refusal = _wrong_kind_refusal(pending.kind, stored.platform, only_kind, stored.form)
    if refusal is not None:
        return None, refusal
    existing = secret_store.get(watch_id)
    refusal = wrong_entry_refusal(existing, only_kind)
    if refusal is not None:
        _LOGGER.warning(
            "Refused pair confirm for watch_id=%s: the id belongs to a paired %s",
            watch_id,
            existing.device_kind,
        )
        return None, refusal

    if pending.remote_public and not allow_remote:
        return None, (
            "needs_allow_remote",
            (
                f"This code came from outside your network. Tick \"I expect this {noun}\" "
                "to pair it anyway."
            ),
        )
    refusal = takeover_refusal(existing, user_id, caller_is_admin=caller_is_admin, noun=noun)
    if refusal is not None:
        _LOGGER.warning(
            "Refused pair confirm for watch_id=%s: %s",
            watch_id,
            "bound to another user" if refusal[0] == "paired_by_other_user" else "bound to no one",
        )
        return None, refusal
    if existing is not None and not replace:
        return None, (
            "needs_replace",
            f"This {noun} is paired already. Tick Replace to give it a new key.",
        )

    secret_b64 = stored.secret_b64
    if pending.sealed:
        secret_b64 = base64.b64encode(secrets.token_bytes(PAIRED_SECRET_BYTES)).decode("ascii")
    fields, error = validate_pair_fields(
        {
            "watch_id": watch_id,
            "secret_b64": secret_b64,
            "label": _LABEL_FOR_KIND.get(pending.kind, LABEL_WATCH_CODE_PAIR),
            "algo": stored.algo,
            "app_version": stored.app_version,
            "app_build": stored.app_build,
            "device_name": stored.device_name,
            "screen_size": stored.screen_size,
            **({} if stored.platform is None else {"platform": stored.platform}),
            **({} if stored.form is None else {"form": stored.form}),
        },
        kind=pending.kind,
    )
    if error is not None:
        return None, (error.code, error.message)

    sealed_reply: dict[str, str] | None = None
    if pending.sealed:
        # Sealed before anything is written, so a key that cannot take a box
        # (checked at start already) leaves the store untouched.
        try:
            sealed_reply = seal_pair_secret(
                pending.public_key, watch_id, base64.b64decode(fields.secret_b64)
            )
        except SealedBoxError as err:
            return None, ("invalid_public_key", err.message)

    if sealed_reply is not None:
        # Nothing is stored until the device fetches its box: see
        # `async_pair_status`. The box lives only in memory, so a key stored
        # now could outlive it and leave a pairing nobody holds the key to.
        parked = pair_store.confirm_sealed(
            pending, sealed_reply, fields=fields, user_id=user_id
        )
        result = await _wait_for_delivery(parked)
    else:
        # The old form: the device made this secret and holds it already.
        result = store_paired_device(hass, secret_store, fields, user_id=user_id)
        pair_store.remove(pending.code)
    _LOGGER.info(
        "Paired %s watch_id=%s by code (%s%s), user=%s, confirmed by %s",
        pending.kind,
        watch_id,
        result,
        ", sealed" if sealed_reply is not None else "",
        user_id,
        confirmed_by,
    )
    return {
        "ok": True,
        "watch_id": watch_id,
        "kind": pending.kind,
        "device_name": fields.device_name,
        "result": result,
        "user_id": user_id,
    }, None


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_LOOKUP,
        vol.Required("code"): str,
    }
)
@callback
def ws_pair_lookup(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """What a code stands for, so the user can check it before confirming.

    Result: {"found": true, "watch_id", "kind", "device_name", "screen_size",
             "app_version", "app_build", "expires_in", "remote",
             "age_seconds", "already_paired", "paired_by_other_user",
             "bound_user_id", "needs_replace", "needs_allow_remote"}
         or {"found": false}

    ``kind`` is ``watch`` or ``iphone``. ``expires_in`` is whole seconds
    left. ``remote`` is the address the request came from (a string, or null
    when unknown) and ``age_seconds`` whole seconds since it was made, so the
    user can tell their own device's code from a stranger's.
    ``already_paired`` means the id holds a secret already, and
    ``paired_by_other_user`` that the secret is bound to another user than
    the user looking. ``bound_user_id`` is the user the device is bound to
    now (null when it is new or unbound), so the panel can offer that user
    first when a known device pairs again.

    ``needs_replace`` and ``needs_allow_remote`` are what the confirm will
    insist on, worked out with the same rules, so the panel shows the Replace
    box and the "I expect this watch" box exactly when the confirm would
    refuse without them. ``needs_allow_remote`` also covers a request that
    came in through Home Assistant Cloud, whose address can look local.
    Looking up changes nothing. The body is ``lookup_code``, shared with the
    iPhone's signed ``pair_lookup``.
    """
    stores = _stores(hass)
    if stores is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    pair_store, secret_store = stores
    answer, _refusal = lookup_code(
        pair_store, secret_store, msg["code"], user_id=_user_id(connection)
    )
    connection.send_result(msg["id"], answer)


async def _pick_user(
    hass: HomeAssistant, caller: Any, requested: str | None, *, noun: str = "watch"
) -> tuple[str | None, tuple[str, str] | None]:
    """The user to bind, or the refusal as (code, message).

    No ``user_id``, or the caller's own: the caller. Another user: only an
    admin may name one (the commands are open to every signed-in user, so
    this is what stops a household member binding a device to someone
    else), and the user must exist, be active and not be one Home Assistant
    made for itself (Supervisor, the content user).
    """
    caller_id = caller.id if caller is not None else None
    if requested is None or requested == caller_id:
        return caller_id, None
    if caller is None or not caller.is_admin:
        article = "an" if noun.lower().startswith("i") else "a"
        return None, (
            "unauthorized",
            f"Only an administrator can pair {article} {noun} for another user.",
        )
    user = await hass.auth.async_get_user(requested)
    if user is None or not user.is_active or getattr(user, "system_generated", False):
        return None, ("invalid_user", f"Pick an active Home Assistant user for this {noun}.")
    return user.id, None


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_CONFIRM,
        vol.Required("code"): str,
        vol.Optional("user_id"): str,
        vol.Optional("replace"): bool,
        vol.Optional("allow_remote"): bool,
    }
)
@websocket_api.async_response
async def ws_pair_confirm(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Pair the device behind a code, bound to the user it belongs to.

    Result: {"ok": true, "watch_id", "kind", "device_name", "result", "user_id"}

    ``user_id`` in the message is whose device it is (see ``_pick_user``);
    without it the confirming user. The reply names the user bound.
    ``result`` is ``new``, ``rekey`` or ``idempotent``, as the store reports
    it, or ``waiting`` for a sealed pairing whose device has not fetched its
    box yet.

    Two ticks guard against pairing the wrong thing. ``replace: true`` is
    required when the id is paired already, by anyone: a code for a known id
    would otherwise quietly re-key it, and whoever asked for that code would
    then hold the device's identity, push routes and designs. And
    ``allow_remote: true`` is required when the request came from outside
    the home network, so a stranger's code typed by mistake pairs nothing.
    Either refusal leaves the code waiting, so the user can tick the box
    and confirm again. A non-admin may never re-key a device bound to
    someone else or to no one (``takeover_refusal``).

    A sealed request gets its secret here: 32 random bytes, sealed to the
    device's public key for ``/v2/pair/status``. It is not stored yet: the
    pairing is parked with the box, and the device's first fetch of the box
    makes the shared write (``async_pair_status``). The confirm waits a few
    seconds for that fetch, so the usual reply comes after the device holds
    its key and the panel finds it among the devices; past the wait it
    answers ``waiting`` and the write happens whenever the fetch comes. An
    old-form request stores the secret it brought, at once, through the
    same write (``store_paired_device``). The label comes from the kind, so
    a confirmed iPhone is an iPhone. Either way the request goes, so a
    second confirm of the same code is ``unknown_code``.

    The body after the user pick is ``async_confirm_code``, shared with the
    iPhone's signed ``pair_confirm``.
    """
    stores = _stores(hass)
    if stores is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    pair_store, secret_store = stores
    user = getattr(connection, "user", None)
    # Only the user pick awaits ahead of every read of the stores, so the
    # checks and the write run in one go as the synchronous command did. The
    # sealed wait comes after the write's decision.
    peek = pair_store.get(msg["code"])
    noun = _device_noun(peek.kind, peek.fields.platform, peek.fields.form) if peek is not None else "watch"
    user_id, refusal = await _pick_user(hass, user, msg.get("user_id"), noun=noun)
    if refusal is not None:
        connection.send_error(msg["id"], *refusal)
        return
    reply, refusal = await async_confirm_code(
        hass,
        pair_store,
        secret_store,
        msg["code"],
        user_id=user_id,
        caller_is_admin=bool(user is not None and user.is_admin),
        replace=msg.get("replace") is True,
        allow_remote=msg.get("allow_remote") is True,
        confirmed_by=user.id if user is not None else None,
    )
    if refusal is not None:
        connection.send_error(msg["id"], *refusal)
        return
    connection.send_result(msg["id"], reply)


# ── by QR code ───────────────────────────────────────────────────────────


def _clean_url(value: Any) -> str | None:
    if isinstance(value, str) and value.strip():
        return value.strip().rstrip("/")
    return None


def home_urls(hass: HomeAssistant) -> tuple[str | None, str | None, str | None]:
    """The home, away and Home Assistant Cloud addresses for a QR offer.

    The first two are the ones set under Settings, Network. Many homes leave
    the home address on Automatic, so when it is not set the home address is
    the one Home Assistant works out for itself (its own network address and
    port); without it a fresh phone would have nowhere to redeem. The third
    is the Nabu Casa remote address, only while the cloud integration is
    loaded with an active subscription and remote access on
    (``async_remote_ui_url`` refuses otherwise). A plan that ran out keeps
    its address, which then no longer answers, so it is left out. Each lookup is guarded on its own, so a missing or
    broken one only leaves its field out of the link.
    """
    config = getattr(hass, "config", None)
    try:
        internal = _clean_url(getattr(config, "internal_url", None))
    except Exception:  # noqa: BLE001
        internal = None
    if internal is None:
        try:
            from homeassistant.helpers.network import get_url

            internal = _clean_url(
                get_url(
                    hass,
                    allow_internal=True,
                    allow_external=False,
                    allow_cloud=False,
                    allow_ip=True,
                    prefer_external=False,
                )
            )
        except Exception:  # noqa: BLE001
            internal = None
    try:
        external = _clean_url(getattr(config, "external_url", None))
    except Exception:  # noqa: BLE001
        external = None
    cloud_url: str | None = None
    try:
        if "cloud" in getattr(config, "components", ()):
            from homeassistant.components import cloud

            if cloud.async_active_subscription(hass):
                cloud_url = _clean_url(cloud.async_remote_ui_url(hass))
    except Exception:  # noqa: BLE001
        cloud_url = None
    return internal, external, cloud_url


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_OFFER,
        vol.Optional("user_id"): str,
        vol.Optional("replace"): bool,
        vol.Optional("kind"): vol.In([PAIR_KIND_IPHONE]),
    }
)
@websocket_api.async_response
async def ws_pair_offer(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Make a QR offer for an iPhone.

    Result: {"offer_id", "url", "expires_in"}

    ``user_id`` is whose iPhone it is, checked like the confirm's; without it
    the caller. ``replace: true`` lets the redeem take over a phone id that is
    bound to another user, or to none; only an administrator may send it
    (``unauthorized`` otherwise). ``kind`` may be sent and can only be
    ``iphone``.
    ``url`` is the ``wristassistant://pair#...`` link
    (``wa_pair_requests.build_offer_url``): this home's instance id, the
    token, its home, away and cloud addresses and its name. ``offer_id`` is
    ``sha256(token)`` in hex, for ``offer_status`` and ``offer_cancel``; the
    token is in the link only. Lasts five minutes; at most 16 may be open
    (``too_many_offers``).
    """
    offer_store = _offer_store(hass)
    if offer_store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    user = getattr(connection, "user", None)
    # A QR code is for whichever phone scans it, an iPhone or an Android
    # phone, so its words are general copy: "iPhone" while every device
    # paired here is an Apple one, as they always were, "phone" once an
    # Android device is paired (`device_platform.general_words`).
    secret_store = getattr(hass.data.get(DOMAIN), "widget_secret_store", None)
    entries = secret_store.all_entries if secret_store is not None else {}
    noun = general_words(entries, "iPhone", "phone")
    user_id, refusal = await _pick_user(hass, user, msg.get("user_id"), noun=noun)
    if refusal is not None:
        connection.send_error(msg["id"], *refusal)
        return
    # Replace lets whichever phone redeems the code take over an id bound to
    # another person (or to no one), and the redeem cannot tell whose phone
    # it is. So only an administrator may offer it.
    if msg.get("replace") is True and not (user is not None and user.is_admin):
        connection.send_error(
            msg["id"],
            "unauthorized",
            "Only an administrator can show a QR code that replaces another pairing.",
        )
        return
    try:
        instance_id = await ha_instance_id.async_get(hass)
    except Exception:  # noqa: BLE001
        instance_id = None
    if not instance_id:
        connection.send_error(msg["id"], "unavailable", "Home Assistant has no instance id yet.")
        return
    internal, external, cloud_url = home_urls(hass)
    offer = offer_store.create(
        user_id=user_id,
        admin_id=user.id if user is not None else None,
        replace=msg.get("replace") is True,
    )
    if offer is None:
        connection.send_error(
            msg["id"], "too_many_offers", "Too many QR codes are open. Close one and try again."
        )
        return
    url = build_offer_url(
        instance_id=instance_id,
        token=offer.token,
        internal_url=internal,
        external_url=external,
        cloud_url=cloud_url,
        home_name=getattr(getattr(hass, "config", None), "location_name", None),
    )
    # The offer id is a hash of the token, but only its head is logged all
    # the same; the token and the link are never logged.
    _LOGGER.info(
        "QR offer %s… made for user=%s by %s%s",
        offer.offer_id[:8],
        user_id,
        offer.admin_id,
        " (may replace)" if offer.replace else "",
    )
    connection.send_result(
        msg["id"],
        {
            "offer_id": offer.offer_id,
            "url": url,
            "expires_in": offer_store.expires_in(offer),
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_OFFER_STATUS,
        vol.Required("offer_id"): str,
    }
)
@callback
def ws_pair_offer_status(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """What became of a QR offer. The panel polls it every two seconds.

    Result: {"state": "open"} or {"state": "expired"}
         or {"state": "redeemed", "device_name", "user_id", "device_id"}

    An offer that is unknown, cancelled, or lost to a restart reads as
    ``expired``, which is what the panel should say about it anyway: "This
    code ran out. Show a new one." ``device_name`` is what the phone reported
    (null when it sent none), ``user_id`` the user it was bound to, and
    ``device_id`` the phone's id, which the panel opens its device sheet on.

    A non-administrator is told only about an offer they made; anyone else's
    reads as ``expired``, as an unknown one does, so nothing is said about
    it at all.
    """
    offer_store = _offer_store(hass)
    if offer_store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    state, offer = offer_store.state_of(msg["offer_id"])
    if offer is not None and not _may_see_offer(connection, offer):
        state, offer = OFFER_STATE_EXPIRED, None
    result: dict[str, Any] = {"state": state}
    if state == OFFER_STATE_REDEEMED and offer is not None:
        result["device_name"] = offer.device_name
        result["user_id"] = offer.user_id
        result["device_id"] = offer.device_id
        # An iPhone never says, so a phone that said nothing is an iPhone.
        result["platform"] = offer.platform or default_platform(PAIR_KIND_IPHONE)
        if offer.form is not None:
            result["form"] = offer.form
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): _CMD_OFFER_CANCEL,
        vol.Required("offer_id"): str,
    }
)
@callback
def ws_pair_offer_cancel(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    """Drop a QR offer, so its code no longer pairs anything.

    Result: {"ok": true, "cancelled": bool}, ``cancelled`` true when the
    offer was still open. Cancelling an unknown, spent or lapsed offer is not
    an error. A redeemed phone stays paired; Remove in the Devices card is
    how it goes.

    A non-administrator may cancel only an offer they made. Anyone else's is
    left alone and answered like an unknown one, ``cancelled`` false.
    """
    offer_store = _offer_store(hass)
    if offer_store is None:
        connection.send_error(msg["id"], "unavailable", "integration not ready")
        return
    offer = offer_store.get(msg["offer_id"])
    if offer is not None and not _may_see_offer(connection, offer):
        connection.send_result(msg["id"], {"ok": True, "cancelled": False})
        return
    connection.send_result(msg["id"], {"ok": True, "cancelled": offer_store.cancel(msg["offer_id"])})
