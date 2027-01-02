"""What opens a door, for an iPad that somebody locked.

Lock this iPad (app repo ``docs/ipad_hub_plan_2027-01.md``, section 8) keeps
guests and children from the locks, the garage and the alarm. The iPad stops
such a call before it sends it, and it cannot see by itself what a script or a
scene does: ``pad_doors_get`` tells it, read with the rules that keep a timer
from opening a door (``unattended.py``), and stricter ones for a switch.

The answer names every thing that was looked at, with whether it opens
something. The iPad asks for its PIN for one that is missing, so a script made
a minute ago is closed until it has been looked at.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import Any

from .unattended import SWITCHES, Home, _is_guard, _says_so, _started, home_of, opens, sets_off

# Garages, gates and doors, as the tiles ask before they open one
# (``TileTouches.isDoor`` in the app).
DOOR_CLASSES = frozenset({"garage", "gate", "door"})
# What runs something else: only Home Assistant knows what.
RUNS = frozenset({"script", "scene", "automation", "button", "input_button", "group", "switch", "input_boolean"})
ALWAYS = frozenset({"lock", "alarm_control_panel", "valve"})
LOOKED_AT = RUNS | ALWAYS | {"cover"}
# What a guest may set. It opens nothing by itself, but an automation may wait for
# it: a list set to "Arrived" that opens the gate. Named only where one does.
HEARD = frozenset({
    "input_select", "input_number", "input_text", "input_datetime", "timer", "counter", "select", "number", "text",
    "light", "fan", "climate", "humidifier", "water_heater", "media_player", "remote",
})


def is_door(home: Home, entity_id: str) -> bool:
    """Whether to start, press or open it may open a door or end the alarm."""
    domain = entity_id.split(".", 1)[0]
    if domain in ALWAYS:
        return True
    if domain == "cover":
        held = home.class_of(entity_id)
        # A cover of no class is mostly a shade: only its name can say more.
        return held in DOOR_CLASSES or not held and _says_so(f"{home.name_of(entity_id)} {entity_id}")
    if domain in SWITCHES:
        # By its name, what is in it, and the automations that hear it.
        return _started(home, entity_id, frozenset())
    if domain in HEARD:
        return sets_off(home, entity_id)
    if domain == "group":
        return any(_opens_as_member(home, one) for one in home.members_of(entity_id))
    return opens(home, entity_id)


def _opens_as_member(home: Home, entity_id: str) -> bool:
    domain = entity_id.split(".", 1)[0]
    if domain in ("group", "script", "automation", "scene", "button", "input_button"):
        return opens(home, entity_id) or any(_is_guard(home, one) for one in home.members_of(entity_id))
    return _is_guard(home, entity_id) or domain in SWITCHES and _started(home, entity_id, frozenset())


def doors(home: Home, entity_ids: Iterable[str]) -> dict[str, bool]:
    """Each thing that was looked at, with whether it opens something, and of
    the rest the ones that do."""
    found: dict[str, bool] = {}
    for one in sorted(entity_ids):
        domain = one.split(".", 1)[0]
        if domain in LOOKED_AT:
            found[one] = is_door(home, one)
        elif domain in HEARD and is_door(home, one):
            found[one] = True
    return found


def pad_doors(hass: Any, may_read: Callable[[str], bool]) -> dict[str, Any]:
    """The reply of ``pad_doors_get``."""
    return {"doors": doors(home_of(hass, for_guests=True), (one for one in hass.states.async_entity_ids() if may_read(one)))}
