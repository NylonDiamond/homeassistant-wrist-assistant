"""When a sensor last said anything, also when it said the same again.

Home Assistant tells of a change and not of a repeat: a blood sugar of 112 that
is 112 again five minutes later fires no ``state_changed``, moves neither
``last_changed`` nor ``last_updated``, and is in no delta. Only
``State.last_reported`` moves. A tile that says how old a reading is would call
that fresh reading old.

The signed ``reported_get`` ``{entity_ids}`` (app repo
``docs/new_subjects_plan_2026-12.md``), at most :data:`MOST` ids, answers
``{"reported": {entity_id: {"at", "changed"}}}`` in unix seconds: when it last
said anything, and since when it says what it says now. A device counts ``at``
only for the state it shows, the one that began at ``changed``: back from the
background it may still show the number of an hour ago, while the report is of
another one.

Reports are not sent by themselves: some sensors report every second. A device
asks for the few it shows an age of, and only while their last change is some
minutes ago.

An entity that is not there, or that this user may not read, is left out: it
costs only itself, and nobody learns from it which of the two it is. This keeps
and logs nothing.
"""

from __future__ import annotations

from typing import Any

MOST = 20


class ReportedError(Exception):
    """A refusal the op answers with: ``code`` and a short ``message``."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def _said(state: Any) -> float:
    """The last of the three times. Home Assistant before 2024.3 has no
    ``last_reported``."""
    times = (getattr(state, key, None) for key in ("last_reported", "last_updated", "last_changed"))
    return max(at.timestamp() for at in times if at is not None)


async def async_reported(hass: Any, entity_ids: Any, user_id: str | None) -> dict[str, Any]:
    """The ``reported_get`` reply's fields beside ``ok``."""
    from homeassistant.auth.permissions.const import POLICY_READ

    if not isinstance(entity_ids, list) or not entity_ids or not all(isinstance(one, str) and "." in one for one in entity_ids):
        raise ReportedError("invalid", "entity_ids is a list of entities")
    if len(entity_ids) > MOST:
        raise ReportedError("invalid", f"at most {MOST} entities at once")
    user = None
    if user_id is not None:
        user = await hass.auth.async_get_user(user_id)
        if user is None or not user.is_active:
            raise ReportedError("not_permitted", "this user may not read")
    reported = {}
    for entity_id in entity_ids:
        if user is not None and not user.permissions.check_entity(entity_id, POLICY_READ):
            continue
        state = hass.states.get(entity_id)
        if state is not None:
            reported[entity_id] = {"at": round(_said(state), 3), "changed": round(state.last_changed.timestamp(), 3)}
    return {"reported": reported}
