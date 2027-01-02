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

from .unattended import SWITCHES, Home, _is_a_lights, _named, home_of, opens, sets_off

# Garages, gates and doors, as the tiles ask before they open one
# (``TileTouches.isDoor`` in the app), and a window, for a child.
DOOR_CLASSES = frozenset({"garage", "gate", "door", "window"})
# What runs something else: only Home Assistant knows what.
RUNS = frozenset({"script", "scene", "automation", "button", "input_button", "group", "switch", "input_boolean"})
ALWAYS = frozenset({"lock", "alarm_control_panel", "valve"})
LOOKED_AT = RUNS | ALWAYS | {"cover"}
# What a guest may set. It opens nothing by itself, but an automation may wait for
# it: a list set to "Arrived" that opens the gate. Named only where one does.
HEARD = frozenset({
    "input_select", "input_number", "input_text", "input_datetime", "timer", "counter", "select", "number", "text",
    "light", "fan", "climate", "humidifier", "water_heater", "media_player", "remote", "date", "time", "datetime", "todo", "vacuum",
    "lawn_mower",
})
# What is a lock, an alarm or a garage itself when its name says so: "House Alarm Mode".
_BY_NAME = SWITCHES | {"input_select", "input_number", "input_text", "select", "number", "text", "remote"}
# And what belongs to the device of one.
_BY_DEVICE = frozenset({"switch", "select", "number", "text"})


def is_door(home: Home, entity_id: str, _seen: Iterable[str] = ()) -> bool:
    """Whether to start, press or open it may open a door or end the alarm: by
    what it is, what is in it, what it runs and what an automation does that
    hears it."""
    # One set for the whole look, so groups that hold each other end it.
    seen = _seen if isinstance(_seen, set) else set(_seen)
    if entity_id in seen:
        return False
    domain = entity_id.split(".", 1)[0]
    if domain in ("script", "scene", "automation", "button", "input_button"):
        return opens(home, entity_id, seen) or sets_off(home, entity_id, seen)
    seen.add(entity_id)
    return (
        domain == "siren"
        or _is_way_in(home, entity_id)
        or domain in _BY_NAME and _named(home, entity_id)
        or domain in _BY_DEVICE and not _is_a_lights(home, entity_id) and any(_is_way_in(home, one) for one in home.siblings_of(entity_id))
        or any(is_door(home, one, seen) for one in home.members_of(entity_id))
        or sets_off(home, entity_id, seen)
    )


def _is_way_in(home: Home, entity_id: str) -> bool:
    domain = entity_id.split(".", 1)[0]
    if domain != "cover":
        return domain in ALWAYS
    held = home.class_of(entity_id)
    # A cover of no class is mostly a shade: only its name can say more.
    return held in DOOR_CLASSES or not held and _named(home, entity_id)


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
