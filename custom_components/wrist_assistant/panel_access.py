"""Who may do what through the panel's WebSocket commands.

The sidebar panel is open to every signed-in Home Assistant user, not only
administrators, so each household member can look after their own watch and
iPhone. That splits the commands three ways:

* Owner scoped: anything about one device (its complications, its pages and
  settings, its status, forgetting it) is allowed only for a device the
  caller may manage (``may_manage_owner``). Each such command calls
  ``require_owner`` before it reads or writes anything.
* Shared: the home's own libraries (Parts, page photos, camera framing, the
  complication Library) and the renders the editor previews with are open
  to every signed-in user, read and write. They belong to the household
  rather than to one person.
* Admin only: the little that is about the home's public face rather than
  any one person's devices (the gallery key), which keeps
  ``@websocket_api.require_admin``, and changing or testing HTTP actions,
  which hold the home's tokens and send requests from Home Assistant on its
  own network (``http_actions_ws``; anyone else reads only their public
  list).

The device signed ops in ``wa_v2_views.py`` do not come through here; they
run as the device's bound user.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from .const import DOMAIN, LIBRARY_OWNER_ID

if TYPE_CHECKING:
    from homeassistant.components.websocket_api import ActiveConnection
    from homeassistant.core import HomeAssistant

# The refusal every owner scoped command sends, the same words the phone's
# live lines have always used.
UNAUTHORIZED = "unauthorized"
NOT_YOURS = "not a device paired to this user"


def is_admin(connection: ActiveConnection) -> bool:
    """Whether the connection's user is a Home Assistant administrator."""
    user = getattr(connection, "user", None)
    return bool(user is not None and getattr(user, "is_admin", False))


def may_manage_owner(
    hass: HomeAssistant, connection: ActiveConnection, owner: str
) -> bool:
    """Whether the signed-in user may read and change ``owner``'s things.

    An administrator may manage any owner, orphans and unknown ids included,
    since an administrator looks after the whole home. Every signed-in user
    may manage the Library (``LIBRARY_OWNER_ID``): it is the home's shelf of
    designs that are on no device, shared by the household like Parts.
    Anyone else may manage only a device paired to them, one whose
    secret-store entry is bound to their user. A device bound to no user
    (paired before binding), one bound to someone else, and an id with no
    entry at all are refused: nothing says they are the caller's.
    """
    user = getattr(connection, "user", None)
    if user is None:
        return False
    if getattr(user, "is_admin", False):
        return True
    if owner == LIBRARY_OWNER_ID:
        return True
    user_id = getattr(user, "id", None)
    domain_data = hass.data.get(DOMAIN)
    secrets = getattr(domain_data, "widget_secret_store", None)
    entry = secrets.get(owner) if secrets is not None else None
    return (
        user_id is not None
        and entry is not None
        and entry.user_id is not None
        and entry.user_id == user_id
    )


def may_take_item(
    hass: HomeAssistant, connection: ActiveConnection, owners: list[str]
) -> bool:
    """Whether the signed-in user may put a library item on a device of
    theirs, given the owners that pick it: an administrator any item, anyone
    else an item a device they manage already has. An item no device has is
    an administrator's."""
    return is_admin(connection) or any(
        may_manage_owner(hass, connection, owner) for owner in owners
    )


def _device_shares_user(secrets: Any, device_id: str, user_id: str | None, owner: str) -> bool:
    """Whether ``owner`` belongs to the person a device's signed op answers
    for: the user it is bound to, or, for a device bound to nobody, another
    unbound device of the same iPhone. No device bound to a user is ever the
    second, so nobody with a login can reach one by claiming a phone."""
    entry = secrets.get(owner)
    if entry is None:
        return False
    if user_id is not None:
        return entry.user_id == user_id
    mine = secrets.get(device_id)
    if mine is None or mine.user_id is not None or entry.user_id is not None:
        return False
    return (entry.owner_iphone_id or owner) == (mine.owner_iphone_id or device_id)


def device_may_take_item(
    secrets: Any,
    device_id: str,
    user_id: str | None,
    is_admin_user: bool,
    owners: list[str],
) -> bool:
    """:func:`may_take_item` for a device's signed save, which has no
    connection, so its bound user answers: their administrator's right, the
    Library, and any device bound to them. A device bound to no user has
    nobody to answer for it. It may take only what the device itself has, or
    another unbound device of the same iPhone has, since an old pair of an
    iPhone and its watch shares a setup (:func:`_device_shares_user`).
    """
    if is_admin_user or device_id in owners:
        return True
    if secrets is None:
        return False
    return any(
        (user_id is not None and owner == LIBRARY_OWNER_ID)
        or _device_shares_user(secrets, device_id, user_id, owner)
        for owner in owners
    )


def owners_of_others(
    secrets: Any,
    device_id: str,
    user_id: str | None,
    is_admin_user: bool,
    owners: list[str],
) -> list[str]:
    """Of the devices that have a library item, those that are not the person's
    whose device signs the request: an item may be changed only when every
    device that has it is theirs, as in the panel (``require_owner`` over all
    of them), since the change reaches each one. None for an administrator's
    device. A device the secret store does not know is nobody's."""
    if is_admin_user:
        return []
    return [
        owner
        for owner in owners
        if owner != device_id
        and (secrets is None or not _device_shares_user(secrets, device_id, user_id, owner))
    ]


def device_may_change_item(
    secrets: Any,
    device_id: str,
    user_id: str | None,
    is_admin_user: bool,
    owners: list[str],
) -> bool:
    """Whether a device's signed op may change a library item, which reaches
    every device that has it (:func:`owners_of_others`). One no device has is
    an administrator's."""
    if not owners:
        return is_admin_user
    return not owners_of_others(secrets, device_id, user_id, is_admin_user, owners)


def require_owner(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    *owners: str,
) -> bool:
    """True when the caller may manage every one of ``owners``.

    Otherwise sends the ``unauthorized`` error for ``msg`` and returns False,
    so a command reads ``if not require_owner(...): return`` and touches
    nothing. A move names two owners, and both must be the caller's.
    """
    if all(may_manage_owner(hass, connection, owner) for owner in owners):
        return True
    connection.send_error(msg["id"], UNAUTHORIZED, NOT_YOURS)
    return False
