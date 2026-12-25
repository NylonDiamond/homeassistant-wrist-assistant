"""What an iPad on the wall shows of the home (app repo
docs/ipad_plan_2026-12.md, section 8).

The clock has the weather, the next event, who is home and what is open
beside it, and the camera when somebody rings. The device knows none of this
by itself: ``wall_get`` tells it which entities to follow, picked the way the
ready-made pages pick theirs (``live_home.Home``). Only what the person of the
device may read is looked at, so a weather or a calendar they may not see is
never the one picked.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

# Of one kind, as many as a device can follow beside its own pages.
MOST = 100
MOTION_CLASSES = frozenset({"motion", "occupancy", "presence"})
KEYS = ("weather", "calendars", "people", "openings", "locks", "leaks", "motions", "doorbells")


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
        "leaks": ids(home.leaks()),
        "motions": ids(home.of("binary_sensor", classes=MOTION_CLASSES)),
    }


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
