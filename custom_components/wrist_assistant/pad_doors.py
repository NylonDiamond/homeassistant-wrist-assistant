"""What opens a door, for an iPad that somebody locked.

Lock this iPad (app repo ``docs/ipad_hub_plan_2027-01.md``, section 8) keeps
guests and children from the locks, the garage and the alarm. The iPad stops
such a call before it sends it, and it cannot see by itself what a script or a
scene does: ``pad_doors_get`` tells it, read with the same rules that keep a
timer from opening a door (``unattended.py``).

The answer names every thing that was looked at, with whether it opens
something. The iPad asks for its PIN for one that is missing, so a script made
a minute ago is closed until it has been looked at.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import Any

from .unattended import Home, _is_guard, _says_so, home_of, opens

# Garages, gates and doors, as the tiles ask before they open one
# (``TileTouches.isDoor`` in the app).
DOOR_CLASSES = frozenset({"garage", "gate", "door"})
# What runs something else: only Home Assistant knows what.
RUNS = frozenset({"script", "scene", "automation", "button", "input_button", "group", "switch", "input_boolean"})
ALWAYS = frozenset({"lock", "alarm_control_panel", "valve"})
LOOKED_AT = RUNS | ALWAYS | {"cover"}


def is_door(home: Home, entity_id: str) -> bool:
    """Whether to start, press or open it may open a door or end the alarm."""
    domain = entity_id.split(".", 1)[0]
    if domain in ALWAYS:
        return True
    if domain == "cover":
        held = home.class_of(entity_id)
        # A cover of no class is mostly a shade: only its name can say more.
        return held in DOOR_CLASSES or not held and _says_so(f"{home.name_of(entity_id)} {entity_id}")
    if domain in ("switch", "input_boolean"):
        # A name is no proof here: the garage's light has one too. A group of
        # switches is told by what is in it.
        return any(_opens_as_member(home, one) for one in home.members_of(entity_id))
    if domain == "group":
        return any(_opens_as_member(home, one) for one in home.members_of(entity_id))
    return opens(home, entity_id)


def _opens_as_member(home: Home, entity_id: str) -> bool:
    domain = entity_id.split(".", 1)[0]
    if domain in ("group", "script", "automation", "scene", "button", "input_button"):
        return opens(home, entity_id) or any(_is_guard(home, one) for one in home.members_of(entity_id))
    return _is_guard(home, entity_id)


def doors(home: Home, entity_ids: Iterable[str]) -> dict[str, bool]:
    """Each thing that was looked at, with whether it opens something."""
    return {one: is_door(home, one) for one in sorted(entity_ids) if one.split(".", 1)[0] in LOOKED_AT}


def pad_doors(hass: Any, may_read: Callable[[str], bool]) -> dict[str, Any]:
    """The reply of ``pad_doors_get``."""
    return {"doors": doors(home_of(hass), (one for one in hass.states.async_entity_ids() if may_read(one)))}
