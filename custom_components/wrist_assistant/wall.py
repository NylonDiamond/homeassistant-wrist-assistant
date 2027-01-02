"""What an iPad on the wall shows of the home (app repo
docs/ipad_plan_2026-12.md, section 8).

The clock has the weather, the next event, who is home and what is open
beside it, and the camera when somebody rings. The device knows none of this
by itself: ``wall_get`` tells it which entities to follow, picked the way the
ready-made pages pick theirs (``live_home.Home``). Only what the person of the
device may read is looked at, so a weather or a calendar they may not see is
never the one picked.

With ``wall_needs`` it also tells what may need somebody: smoke and gas, the
alarm, the machines that wash, dry and bake, and the timers.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from .live_home import NOT_A_TIMER
from .live_tiles import has_word, name_text

# Of one kind, as many as a device can follow beside its own pages.
MOST = 100
MOTION_CLASSES = frozenset({"motion", "occupancy", "presence"})
SMOKE_CLASSES = frozenset({"smoke", "gas", "carbon_monoxide"})
LEAK_CLASSES = frozenset({"moisture"})
MACHINES = {"washer": "Washer", "dryer": "Dryer", "dish": "Dishwasher", "oven": "Oven"}
# What the appliance tile reads of a machine beside its own sensor.
MACHINE_ROLES = ("state", "left", "done", "program", "power", "temperature", "door")
MOST_MACHINES = 12
KEYS = (
    "weather", "calendars", "people", "openings", "locks", "leaks", "motions", "doorbells",
    "smokes", "alarms", "machines", "timers",
)


def wall_choices(home: Any) -> dict[str, Any]:
    """``weather`` (an id or None) and the lists of ids, the most useful
    first: the garage door and gates lead ``openings``, the front door leads
    ``locks``."""
    gates = home.gates()
    # A garage door with a sensor of its own is one door.
    said = {row["device_id"] for row in gates if row.get("device_id")}
    names = {row["name"].casefold() for row in gates}
    doors = [
        row
        for row in home.way_in()
        if row.get("device_id") not in said and row["name"].casefold() not in names
    ]
    weather = home.weather()

    def ids(rows: list[Any]) -> list[str]:
        return [row["id"] for row in rows][:MOST]

    return {
        "weather": weather["id"] if weather is not None else None,
        "calendars": ids(home.calendars()),
        "people": ids(home.people()),
        "openings": ids([*gates, *doors]),
        "locks": ids(home.locks()),
        "leaks": ids(home.guards("binary_sensor", LEAK_CLASSES)),
        "motions": ids(home.of("binary_sensor", classes=MOTION_CLASSES)),
        "smokes": ids(home.guards("binary_sensor", SMOKE_CLASSES)),
        "alarms": ids(home.guards("alarm_control_panel")),
        "machines": machines(home),
        # A timer that only serves an automation tells nobody anything.
        "timers": ids([row for row in home.timers() if not has_word(name_text(row), NOT_A_TIMER)]),
    }


def machines(home: Any) -> list[dict[str, Any]]:
    """The machines as the ready-made pages find them: ``id``, ``name`` and
    ``live``, the document of the appliance tile with every sensor it reads
    named, so the wall reads a machine just as the tile does."""
    found = home.appliances(*MACHINES)[:MOST_MACHINES]
    out = []
    for one in found:
        row, kind = one["row"], one["type"]
        places = home.places(row)
        beside = {
            role: ids[0] for role in MACHINE_ROLES if (ids := home.fills("appliance", role, places, row))
        }
        # On a strip of plugs the meter is the one of this plug.
        meter = home.meter(row) if row["id"].startswith("switch.") else None
        if meter is not None:
            beside["power"] = meter["id"]
        # Two washers are told apart by their own names.
        twins = sum(other["type"] == kind for other in found) > 1
        out.append({
            "id": row["id"],
            "name": (one["device"] or row["name"]) if twins else MACHINES[kind],
            "live": {"face": "appliance", "with": beside, "set": {"type": kind}},
        })
    return out


async def async_wall(hass: Any, may: Callable[[str], bool]) -> dict[str, Any]:
    """The choices of this home for a person who may read what ``may`` says
    yes to, without the doorbells. The home is read here; laying a big one
    out is no work for the event loop."""
    from .home_areas import home_areas, home_floors
    from .live_home import Home
    from .ready_page import _home

    rows, states = _home(hass)
    rows = [row for row in rows if may(row["id"])]
    states = {entity_id: state for entity_id, state in states.items() if may(entity_id)}
    areas, floors = home_areas(hass), home_floors(hass)
    return await hass.async_add_executor_job(lambda: wall_choices(Home(rows, states, areas, floors)))
