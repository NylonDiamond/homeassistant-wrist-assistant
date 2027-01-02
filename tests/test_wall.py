"""What an iPad on the wall follows (``wall.py``) and the signed
``wall_get``: from the mocks' house, a small one and an empty one, and only
what the person may read."""

from __future__ import annotations

import ast
import asyncio
import types
from pathlib import Path
from typing import Any

import pytest
import test_home_map_page_add as base
from live_home_rows import AREAS, FLOORS, mock_home, thing

_VIEWS = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "wa_v2_views.py"


@pytest.fixture(scope="module")
def lib():
    with base._loaded():
        for name in ("starter_page", "new_tile", "ready_page", "live_tiles", "live_home"):
            base._load(name)
        yield types.SimpleNamespace(
            wall=base._load("wall"), modules=__import__("sys").modules, home=__import__("sys").modules[f"{base._PKG}.live_home"]
        )


def _of(lib, *things) -> dict[str, Any]:
    rows, states = [row for row, _ in things], {row["id"]: state for row, state in things}
    return lib.wall.wall_choices(lib.home.Home(rows, states, AREAS, FLOORS))


def test_the_mocks_house(lib) -> None:
    rows, states = mock_home(())
    got = lib.wall.wall_choices(lib.home.Home(rows, states, AREAS, FLOORS))
    assert set(got) == set(lib.wall.KEYS) - {"doorbells"}
    assert got["weather"] == "weather.home"
    assert got["calendars"][0] == "calendar.family" and got["calendars"][-1] == "calendar.holidays"
    assert set(got["people"]) == {"person.alex", "person.sam", "person.mia"}
    # The garage door and the gate first, then the doors and windows. The
    # front door's own sensor is there: a lock says nothing about open.
    assert got["openings"][:2] == ["cover.garage", "cover.gate"]
    assert {"binary_sensor.front_door", "binary_sensor.patio_door", "binary_sensor.kitchen_window"} <= set(got["openings"])
    # The front door first, and no car.
    assert got["locks"][0] == "lock.front_door"
    assert not any("car" in one for one in got["locks"])
    assert "binary_sensor.hall_motion" in got["motions"]
    # No door of a machine, no shade.
    assert not any(one in got["openings"] for one in ("cover.left", "cover.kitchen", "binary_sensor.washer_door"))


def test_an_empty_home(lib) -> None:
    assert _of(lib) == {
        "weather": None, "calendars": [], "people": [], "openings": [], "locks": [], "leaks": [], "motions": [],
        "smokes": [], "alarms": [], "machines": [], "timers": [],
    }


def test_a_garage_door_with_a_sensor_of_its_own_is_one_door(lib) -> None:
    got = _of(
        lib,
        thing("cover.garage", "Garage Door", "outside", "closed", device_class="garage", device_id="g"),
        thing("binary_sensor.garage_contact", "Contact", "outside", "off", device_class="garage_door", device_id="g"),
        thing("cover.gate", "Gate", "outside", "closed", device_class="gate"),
        thing("binary_sensor.gate", "gate", "outside", "off", device_class="opening"),
        thing("binary_sensor.shed", "Shed Door", "outside", "off", device_class="door"),
        thing("binary_sensor.fridge", "Fridge Door", "kitchen", "off", device_class="door"),
    )
    assert got["openings"] == ["cover.garage", "cover.gate", "binary_sensor.shed"]


def test_sensors_of_somebody_and_of_water(lib) -> None:
    got = _of(
        lib,
        *(thing(f"binary_sensor.{kind}", kind.title(), "hall", "off", device_class=kind)
          for kind in ("motion", "occupancy", "presence", "moisture", "sound", "door")),
    )
    assert set(got["motions"]) == {"binary_sensor.motion", "binary_sensor.occupancy", "binary_sensor.presence"}
    assert got["leaks"] == ["binary_sensor.moisture"]


def test_smoke_and_gas_and_the_alarm(lib) -> None:
    got = _of(
        lib,
        *(thing(f"binary_sensor.{kind}", kind.title(), "hall", "off", device_class=kind)
          for kind in ("smoke", "gas", "carbon_monoxide", "heat", "moisture")),
        thing("alarm_control_panel.home", "Alarm", None, "disarmed"),
    )
    assert set(got["smokes"]) == {"binary_sensor.smoke", "binary_sensor.gas", "binary_sensor.carbon_monoxide"}
    assert got["alarms"] == ["alarm_control_panel.home"]


def test_what_may_cry_is_there_before_its_integration_is(lib) -> None:
    """While Home Assistant starts, and as long as Zigbee is not loaded."""
    def asleep(entity_id: str, name: str, kind: str | None = None) -> Any:
        row, state = thing(entity_id, name, "hall", "unavailable", device_class=kind)
        state["attributes"] = {**state["attributes"], "restored": True}
        return row, state

    got = _of(
        lib,
        thing("binary_sensor.smoke", "Smoke", "hall", "off", device_class="smoke"),
        asleep("binary_sensor.attic_smoke", "Attic Smoke", "smoke"),
        asleep("binary_sensor.sink", "Sink", "moisture"),
        asleep("binary_sensor.hall_motion", "Hall Motion", "motion"),
        asleep("alarm_control_panel.home", "Alarm"),
        asleep("lock.old", "Old Lock"),
    )
    # Those that answer come first: a big home is cut at the end.
    assert got["smokes"] == ["binary_sensor.smoke", "binary_sensor.attic_smoke"]
    assert got["leaks"] == ["binary_sensor.sink"] and got["alarms"] == ["alarm_control_panel.home"]
    # The rest only tells what is there, and waits.
    assert got["motions"] == [] and got["locks"] == []


def test_the_machines_as_their_tile_reads_them(lib) -> None:
    rows, states = mock_home(())
    got = {one["name"]: one for one in lib.wall.wall_choices(lib.home.Home(rows, states, AREAS, FLOORS))["machines"]}
    assert list(got)[:3] == ["Washer", "Dryer", "Dishwasher"]
    assert got["Washer"] == {
        "id": "sensor.washer_status", "name": "Washer",
        "live": {
            "face": "appliance", "set": {"type": "washer"},
            "with": {"left": "sensor.washer_time_remaining", "door": "binary_sensor.washer_door"},
        },
    }


def test_two_washers_have_their_own_names_and_a_plug_its_meter(lib) -> None:
    def plug(key: str, name: str, area: str) -> list[Any]:
        device = {"device_id": f"d_{key}", "device_name": name}
        return [
            thing(f"switch.{key}", name, area, device_class="outlet", **device),
            thing(f"sensor.{key}_power", f"{name} Power", area, "3", {"unit_of_measurement": "W"}, device_class="power", **device),
        ]

    got = _of(lib, *plug("washer", "Washer Cellar", "hall"), *plug("washer_2", "Washer Upstairs", "bedroom"))["machines"]
    assert [one["name"] for one in got] == ["Washer Cellar", "Washer Upstairs"]
    assert got[0]["live"]["with"]["power"] == "sensor.washer_power"


def test_timers_of_people_only(lib) -> None:
    got = _of(
        lib, thing("timer.pasta", "Pasta", "kitchen", "idle"), thing("timer.tea", "Tea", None, "active"),
        thing("timer.hall_motion", "Hall Motion", "hall", "active"),
    )
    assert got["timers"] == ["timer.tea", "timer.pasta"]
    assert _of(lib, thing("timer.hall_motion", "Hall Motion", "hall", "active"))["timers"] == []


def test_a_very_big_home_is_cut(lib) -> None:
    got = _of(lib, *(thing(f"binary_sensor.w{n}", f"Window {n}", "hall", "off", device_class="window") for n in range(150)))
    assert len(got["openings"]) == lib.wall.MOST


def _hass(lib, rows, states) -> types.SimpleNamespace:
    async def job(work):
        return work()

    hass = types.SimpleNamespace(async_add_executor_job=job)
    lib.modules[f"{base._PKG}.ready_page"]._home = lambda _hass: (rows, states)
    areas = types.ModuleType(f"{base._PKG}.home_areas")
    areas.home_areas = lambda _hass: AREAS
    areas.home_floors = lambda _hass: FLOORS
    lib.modules[f"{base._PKG}.home_areas"] = areas
    return hass


def test_only_what_the_person_may_read(lib, monkeypatch) -> None:
    rows, states = mock_home(())
    monkeypatch.setitem(lib.modules, f"{base._PKG}.home_areas", lib.modules.get(f"{base._PKG}.home_areas") or types.ModuleType("x"))
    monkeypatch.setattr(lib.modules[f"{base._PKG}.ready_page"], "_home", None)
    hass = _hass(lib, rows, states)
    hidden = {"calendar.family", "person.sam", "lock.front_door", "weather.home", "sensor.washer_time_remaining"}
    got = asyncio.run(lib.wall.async_wall(hass, lambda entity_id: entity_id not in hidden))
    said = str(got)
    assert not any(f"'{one}'" in said for one in hidden)
    # The next best one takes its place.
    assert got["calendars"] == ["calendar.holidays"]
    assert got["weather"] is None and got["locks"]


# ── the op ───────────────────────────────────────────────────────────────


class _Refused(Exception):
    code, message = "not_permitted", "no"


def _ask(lib, user_id: str | None, users: dict[str, Any], doorbells: Any, monkeypatch) -> tuple[dict[str, Any], int]:
    tree = ast.parse(_VIEWS.read_text())
    op = next(node for node in tree.body if isinstance(node, ast.AsyncFunctionDef) and node.name == "_op_wall_get")
    asked: list[str] = []

    async def wall(_hass, may):
        asked.extend(one for one in ("light.a", "light.b") if may(one))
        return {"weather": None, "locks": list(asked)}

    consts = types.ModuleType("homeassistant.auth.permissions.const")
    consts.POLICY_READ = "read"
    for name in ("homeassistant.auth", "homeassistant.auth.permissions"):
        monkeypatch.setitem(lib.modules, name, types.ModuleType(name))
    monkeypatch.setitem(lib.modules, "homeassistant.auth.permissions.const", consts)
    bell = types.ModuleType(f"{base._PKG}.doorbell")
    bell.DoorbellError = _Refused
    monkeypatch.setitem(lib.modules, f"{base._PKG}.doorbell", bell)
    monkeypatch.setattr(lib.wall, "async_wall", wall)
    space: dict[str, Any] = {
        "__name__": f"{base._PKG}.wa_v2_views", "__package__": base._PKG, "_OpContext": object, "Response": object,
        "_LOGGER": types.SimpleNamespace(debug=lambda *_: None),
    }
    exec(compile(ast.Module([op], []), str(_VIEWS), "exec"), space)  # noqa: S102

    async def get_user(one):
        return users.get(one)

    ctx = types.SimpleNamespace(
        hass=types.SimpleNamespace(auth=types.SimpleNamespace(async_get_user=get_user)),
        user_id=user_id, watch_id="PAD", domain_data=types.SimpleNamespace(doorbells=doorbells),
        signed_json=lambda body, status=200: (body, status),
    )
    return asyncio.run(space["_op_wall_get"](ctx))


def _user(active: bool = True, reads: tuple[str, ...] = ("light.b",)) -> Any:
    return types.SimpleNamespace(
        is_active=active, permissions=types.SimpleNamespace(check_entity=lambda one, policy: policy == "read" and one in reads)
    )


class _Doorbells:
    def __init__(self, error: bool = False) -> None:
        self.error, self.asked = error, []

    async def async_list(self, watch_id, user_id):
        self.asked.append((watch_id, user_id))
        if self.error:
            raise _Refused
        return [{"camera": "camera.front", "ring": "event.front"}]


def test_the_op_reads_as_the_device_s_user(lib, monkeypatch) -> None:
    bells = _Doorbells()
    body, status = _ask(lib, "u1", {"u1": _user()}, bells, monkeypatch)
    assert status == 200
    assert body == {"ok": True, "weather": None, "locks": ["light.b"], "doorbells": ["camera.front"]}
    assert bells.asked == [("PAD", "u1")]


def test_a_device_bound_to_nobody_reads_the_home(lib, monkeypatch) -> None:
    body, _ = _ask(lib, None, {}, None, monkeypatch)
    assert body["locks"] == ["light.a", "light.b"] and body["doorbells"] == []


@pytest.mark.parametrize("users", [{}, {"u1": _user(active=False)}])
def test_a_user_who_is_gone_reads_nothing(lib, monkeypatch, users) -> None:
    body, status = _ask(lib, "u1", users, _Doorbells(), monkeypatch)
    assert (status, body["error"]) == (403, "not_permitted")


def test_doorbells_that_cannot_answer_leave_the_rest(lib, monkeypatch) -> None:
    body, status = _ask(lib, "u1", {"u1": _user()}, _Doorbells(error=True), monkeypatch)
    assert status == 200 and body["doorbells"] == []
