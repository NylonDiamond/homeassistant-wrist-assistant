"""Unit tests for Lock Up (``house.py``, app repo ``docs/lock_up_plan_2026-12.md``).

The pure part is loaded on its own; ``house_lock_up`` and ``house_rules_set``
run against a small stand-in for Home Assistant, with the modules they import
stubbed. Covered: what counts (the area rule, what is never checked, the
kinds), the secure flags, the alarm, the arm rules (held for a jammed lock,
held for an open door, bypass, anyway, a refused code) and the check lists.
"""

from __future__ import annotations

import asyncio
import sys
import types
from datetime import UTC, datetime
from typing import Any

import pytest
from device_lookup_loader import load_beside


@pytest.fixture(scope="module")
def house():
    return load_beside("house")


# ── what counts ───────────────────────────────────────────────────────

SINCE = 1765650000
STATES: dict[str, tuple[str, dict[str, Any]]] = {
    "lock.front_door": ("unlocked", {"friendly_name": "Front Door"}),
    "lock.back_door": ("locked", {"friendly_name": "Back Door"}),
    "lock.entryway": ("unavailable", {"friendly_name": "Entryway"}),
    "lock.side": ("jammed", {"friendly_name": "Side Door"}),
    "lock.car": ("unlocked", {"friendly_name": "Car doors"}),
    "lock.hidden": ("unlocked", {"friendly_name": "Hidden lock"}),
    "lock.setting": ("unlocked", {"friendly_name": "Lock setting"}),
    "lock.secret": ("unlocked", {"friendly_name": "Not mine"}),
    "cover.garage": ("open", {"friendly_name": "Garage", "device_class": "garage"}),
    "cover.gate": ("closed", {"friendly_name": "Gate", "device_class": "gate"}),
    "cover.blind": ("open", {"friendly_name": "Blind", "device_class": "blind"}),
    "cover.shed": ("open", {"friendly_name": "Shed door"}),
    "binary_sensor.door_two": ("on", {"friendly_name": "Door Two", "device_class": "door"}),
    "binary_sensor.window": ("off", {"friendly_name": "Bedroom window", "device_class": "window"}),
    "binary_sensor.fridge": ("on", {"friendly_name": "Fridge door", "device_class": "door"}),
    "binary_sensor.mailbox": ("on", {"friendly_name": "Mailbox", "device_class": "opening"}),
    "binary_sensor.motion": ("on", {"friendly_name": "Hall motion", "device_class": "motion"}),
    "binary_sensor.car_door": ("on", {"friendly_name": "Car door", "device_class": "door"}),
    "alarm_control_panel.home": (
        "disarmed",
        {"friendly_name": "Test Alarm", "code_format": "number", "code_arm_required": True, "supported_features": 2 | 16},
    ),
    "light.kitchen": ("on", {"friendly_name": "Kitchen"}),
}
NO_AREA = {"lock.car", "binary_sensor.car_door", "alarm_control_panel.home"}
ENTRIES: list[dict[str, Any]] = [
    {"entity_id": key, "area": key not in NO_AREA} for key in STATES
]
for _entry in ENTRIES:
    if _entry["entity_id"] == "lock.hidden":
        _entry["hidden"] = True
    if _entry["entity_id"] == "lock.setting":
        _entry["category"] = "config"
    # The registry knows the shed's class while its state does not say it.
    if _entry["entity_id"] == "cover.shed":
        _entry["device_class"] = "door"


def plan(house, skip=(), add=(), states=None):
    table = STATES if states is None else states

    def state_of(entity_id):
        found = table.get(entity_id)
        return (found[0], found[1], SINCE) if found is not None else None

    return house.plan_lockup(
        ENTRIES,
        state_of,
        lambda entity_id: entity_id != "lock.secret",
        lambda entity_id: True,
        skip,
        add,
    )


def ids(rows):
    return [row["entity_id"] for row in rows]


def test_things_are_locks_then_garages_with_an_area(house) -> None:
    result = plan(house)
    assert ids(result["things"]) == [
        "lock.back_door",
        "lock.entryway",
        "lock.front_door",
        "lock.side",
        "cover.garage",
        "cover.gate",
        "cover.shed",
    ]
    kinds = {row["entity_id"]: row["kind"] for row in result["things"]}
    assert kinds["lock.front_door"] == "lock"
    assert kinds["cover.gate"] == "garage"
    assert kinds["cover.shed"] == "garage"


def test_thing_rows(house) -> None:
    rows = {row["entity_id"]: row for row in plan(house)["things"]}
    assert rows["lock.front_door"] == {
        "entity_id": "lock.front_door",
        "name": "Front Door",
        "kind": "lock",
        "state": "unlocked",
        "secure": False,
        "problem": None,
    }
    assert rows["lock.back_door"]["secure"] is True
    assert rows["lock.entryway"]["problem"] == "unavailable"
    assert rows["lock.side"]["problem"] == "jammed"
    assert rows["cover.gate"]["secure"] is True
    assert rows["cover.garage"]["secure"] is False


def test_never_checked(house) -> None:
    result = plan(house)
    every = ids(result["things"]) + ids(result["open"])
    for entity_id in (
        "lock.car",  # no area
        "lock.hidden",
        "lock.setting",
        "lock.secret",  # the person may not control it
        "cover.blind",
        "binary_sensor.fridge",
        "binary_sensor.mailbox",
        "binary_sensor.motion",
        "binary_sensor.car_door",
        "light.kitchen",
    ):
        assert entity_id not in every, entity_id


def test_open_doors_and_windows(house) -> None:
    assert plan(house)["open"] == [
        {"entity_id": "binary_sensor.door_two", "name": "Door Two", "kind": "door", "since": SINCE},
    ]


def test_the_alarm(house) -> None:
    assert plan(house)["alarm"] == {
        "entity_id": "alarm_control_panel.home",
        "name": "Test Alarm",
        "state": "disarmed",
        "secure": False,
        "code_required": True,
        "code_format": "number",
        "bypass": True,
    }


def test_code_required(house) -> None:
    assert house.alarm_code_required({"code_format": "number"})
    assert not house.alarm_code_required({"code_format": "number", "code_arm_required": False})
    assert not house.alarm_code_required({"code_format": None, "code_arm_required": True})


def test_the_first_alarm_by_name_that_answers(house) -> None:
    states = {
        "alarm_control_panel.b": ("disarmed", {"friendly_name": "B panel"}),
        "alarm_control_panel.a": ("unavailable", {"friendly_name": "A panel"}),
        "alarm_control_panel.c": ("armed_away", {"friendly_name": "C panel"}),
    }
    entries = [{"entity_id": key} for key in states]
    result = house.plan_lockup(
        entries, lambda e: (*states[e], None), lambda e: True, lambda e: True, (), ()
    )
    assert result["alarm"]["entity_id"] == "alarm_control_panel.b"
    assert result["alarm"]["bypass"] is False
    assert result["alarm"]["code_required"] is False


def test_secure(house) -> None:
    states = {
        "lock.front_door": ("locked", {"friendly_name": "Front Door"}),
        "cover.garage": ("closed", {"friendly_name": "Garage", "device_class": "garage"}),
        "binary_sensor.door_two": ("on", {"friendly_name": "Door Two", "device_class": "door"}),
    }
    # No alarm: every thing locked or closed is secure, an open door or not.
    assert plan(house, states=states)["secure"] is True
    states["alarm_control_panel.home"] = ("disarmed", {"friendly_name": "Test Alarm"})
    assert plan(house, states=states)["secure"] is False
    for state in ("arming", "pending"):
        states["alarm_control_panel.home"] = (state, {"friendly_name": "Test Alarm"})
        assert plan(house, states=states)["secure"] is False, state
    states["alarm_control_panel.home"] = ("armed_away", {"friendly_name": "Test Alarm"})
    result = plan(house, states=states)
    assert result["secure"] is True
    assert result["alarm"]["secure"] is True
    states["lock.front_door"] = ("unlocked", {"friendly_name": "Front Door"})
    assert plan(house, states=states)["secure"] is False


def test_skip_and_add(house) -> None:
    result = plan(house, skip=["lock.front_door", "binary_sensor.door_two"], add=["lock.car", "binary_sensor.fridge"])
    assert "lock.front_door" not in ids(result["things"])
    assert "lock.car" in ids(result["things"])
    assert ids(result["open"]) == ["binary_sensor.fridge"]
    rules = {row["entity_id"]: row["rule"] for row in result["all"]}
    assert rules["lock.front_door"] == "skip"
    assert rules["binary_sensor.door_two"] == "skip"
    assert rules["lock.car"] == "added"
    assert rules["binary_sensor.fridge"] == "added"
    assert rules["binary_sensor.car_door"] == "out"
    assert rules["lock.back_door"] == "in"
    assert rules["binary_sensor.window"] == "in"
    # Never a candidate: hidden, a category, a blind, motion, the alarm.
    for entity_id in ("lock.hidden", "lock.setting", "cover.blind", "binary_sensor.motion", "alarm_control_panel.home"):
        assert entity_id not in rules, entity_id
    # Things first, then the doors and windows.
    kinds = [row["kind"] for row in result["all"]]
    assert kinds.index("garage") > kinds.index("lock")
    assert kinds.index("door") > kinds.index("garage")


def test_public_shape(house) -> None:
    result = plan(house)
    assert set(house._lockup_public(result, False)) == {"secure", "things", "open", "alarm"}
    assert set(house._lockup_public(result, True)) == {"secure", "things", "open", "alarm", "all"}


# ── the arm rules ─────────────────────────────────────────────────────

ALARM = {"entity_id": "alarm_control_panel.home", "state": "disarmed", "bypass": True}


def step(house, alarm=ALARM, **kw):
    args = {"arm": True, "failed": False, "open_ids": [], "skip": [], "bypass": False, "anyway": False}
    args.update(kw)
    return house.lockup_arm_step(alarm, **args)


def test_arms_away(house) -> None:
    assert step(house) == (None, "alarm_arm_away")


def test_no_arming(house) -> None:
    assert step(house, arm=False) == (None, None)
    assert step(house, alarm=None) == (None, None)
    assert step(house, alarm={**ALARM, "state": "armed_home"}) == (None, None)
    assert step(house, alarm={**ALARM, "state": "arming"}) == (None, None)


def test_held_for_a_thing_that_did_not_lock(house) -> None:
    assert step(house, failed=True) == ("jammed", None)
    assert step(house, failed=True, anyway=True) == (None, "alarm_arm_away")


def test_held_for_an_open_door(house) -> None:
    assert step(house, open_ids=["binary_sensor.door_two"]) == ("open", None)
    # Skipped this time: arms away.
    assert step(house, open_ids=["binary_sensor.door_two"], skip=["binary_sensor.door_two"]) == (None, "alarm_arm_away")


def test_bypass(house) -> None:
    door = ["binary_sensor.door_two"]
    assert step(house, open_ids=door, bypass=True) == (None, "alarm_arm_custom_bypass")
    assert step(house, open_ids=door, skip=door, bypass=True) == (None, "alarm_arm_custom_bypass")
    assert step(house, open_ids=door, bypass=True, alarm={**ALARM, "bypass": False}) == (None, "alarm_arm_away")
    # Nothing open: a plain arm.
    assert step(house, bypass=True) == (None, "alarm_arm_away")


def test_jammed_holds_before_open(house) -> None:
    assert step(house, failed=True, open_ids=["binary_sensor.door_two"]) == ("jammed", None)


def test_failed(house) -> None:
    rows = [
        {"entity_id": "lock.a", "name": "A", "kind": "lock"},
        {"entity_id": "lock.b", "name": "B", "kind": "lock"},
        {"entity_id": "lock.c", "name": "C", "kind": "lock"},
        {"entity_id": "cover.d", "name": "D", "kind": "garage"},
        {"entity_id": "cover.e", "name": "E", "kind": "garage"},
    ]
    now = {"lock.a": "locked", "lock.b": "jammed", "lock.c": "unavailable", "cover.d": "open", "cover.e": "closed"}
    assert house.lockup_failed(rows, now.get) == [
        {"entity_id": "lock.b", "name": "B", "problem": "jammed"},
        {"entity_id": "lock.c", "name": "C", "problem": "unavailable"},
        {"entity_id": "cover.d", "name": "D", "problem": "timeout"},
    ]
    # What the lock says comes before its code.
    now["lock.a"] = "unlocked"
    problems = {row["name"]: row["problem"] for row in house.lockup_failed(rows, now.get, {"lock.a", "lock.b", "lock.c"})}
    assert problems == {"A": "lock_code", "B": "jammed", "C": "unavailable", "D": "timeout"}


def test_rules_update(house) -> None:
    old = {"keep": ["light.porch"], "add": ["switch.heater"], "lockup_skip": ["lock.side"], "lockup_add": []}
    # A list left out stays as it is.
    assert house.rules_update(old, lockup_add=["lock.car", "light.x"]) == {
        "keep": ["light.porch"],
        "add": ["switch.heater"],
        "lockup_skip": ["lock.side"],
        "lockup_add": ["lock.car"],
    }
    assert house.rules_update(old, keep=[], lockup_skip=["binary_sensor.door_two", "binary_sensor.door_two"]) == {
        "keep": [],
        "add": ["switch.heater"],
        "lockup_skip": ["binary_sensor.door_two"],
        "lockup_add": [],
    }
    with pytest.raises(house.HouseError):
        house.rules_update(old, lockup_skip="lock.side")


# ── house_lock_up on a stand-in Home Assistant ─────────────────────────


class _HomeAssistantError(Exception):
    pass


class _ServiceValidationError(_HomeAssistantError):
    pass


class _Store:
    saved: Any = None

    def __init__(self, hass: Any, version: int, key: str) -> None:
        pass

    async def async_load(self) -> Any:
        return None

    async def async_save(self, data: Any) -> None:
        _Store.saved = data


class _State:
    def __init__(self, entity_id: str, state: str, attributes: dict[str, Any]) -> None:
        self.entity_id = entity_id
        self.state = state
        self.attributes = attributes
        self.last_changed = datetime.fromtimestamp(SINCE, UTC)


class _States:
    def __init__(self, hass: _Hass) -> None:
        self.hass = hass
        self.table: dict[str, _State] = {}

    def get(self, entity_id: str) -> _State | None:
        return self.table.get(entity_id)

    def async_all(self, domain: str) -> list[_State]:
        return [s for key, s in self.table.items() if key.startswith(f"{domain}.")]

    def set(self, entity_id: str, state: str) -> None:
        self.table[entity_id].state = state
        for ids_, callback in list(self.hass.listeners):
            if entity_id in ids_:
                callback(types.SimpleNamespace(data={"entity_id": entity_id}))


class _Services:
    def __init__(self, hass: _Hass) -> None:
        self.hass = hass
        self.calls: list[tuple[str, str, dict[str, Any]]] = []
        # What each lock or cover does when asked: a state after a beat, or nothing.
        self.lands: dict[str, str | None] = {}
        self.good_code = "1234"
        # Locks that refuse to lock.
        self.refuses: set[str] = set()

    async def async_call(self, domain: str, service: str, data: dict[str, Any], blocking: bool, context: Any) -> None:
        self.calls.append((domain, service, data))
        entity_id = data["entity_id"]
        if domain == "alarm_control_panel":
            if data.get("code") != self.good_code:
                raise _ServiceValidationError("Invalid alarm code provided")
            self.hass.states.set(entity_id, "arming")
            return
        if entity_id in self.refuses:
            raise _ServiceValidationError("Code for this lock does not match")
        target = self.lands.get(entity_id)
        await asyncio.sleep(0.01)
        if target is not None:
            self.hass.states.set(entity_id, target)


class _Hass:
    def __init__(self) -> None:
        self.data: dict[str, Any] = {}
        self.listeners: list[tuple[set[str], Any]] = []
        self.states = _States(self)
        self.services = _Services(self)

    def async_create_task(self, coro: Any, name: str | None = None) -> asyncio.Task:
        return asyncio.get_running_loop().create_task(coro, name=name)


class _Entry:
    def __init__(self, entity_id: str, area_id: str | None = None, device_id: str | None = None) -> None:
        self.entity_id = entity_id
        self.area_id = area_id
        self.device_id = device_id
        self.disabled_by = None
        self.hidden_by = None
        self.entity_category = None
        self.device_class = None
        self.original_device_class = None


@pytest.fixture
def stubbed():
    saved = dict(sys.modules)

    def stub(name: str, **attrs: object) -> None:
        module = sys.modules.get(name) or types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        sys.modules[name] = module

    registry: dict[str, list[_Entry]] = {"entries": []}
    devices = {
        "device.porch": types.SimpleNamespace(area_id="porch"),
        # A garage controller and its two doors, and one that is in no room.
        "device.controller": types.SimpleNamespace(area_id="garage", name="Freezer room"),
        "device.left": types.SimpleNamespace(area_id=None, parent_device_id="device.controller", name="left"),
        "device.right": types.SimpleNamespace(area_id="shed", parent_device_id="device.controller"),
        "device.loose": types.SimpleNamespace(area_id=None),
        "device.loose_part": types.SimpleNamespace(area_id=None, parent_device_id="device.loose"),
    }

    def track(hass: _Hass, entity_ids: list[str], callback: Any) -> Any:
        item = (set(entity_ids), callback)
        hass.listeners.append(item)
        return lambda: hass.listeners.remove(item)

    stub("homeassistant")
    stub("homeassistant.core", callback=lambda fn: fn)
    stub("homeassistant.exceptions", HomeAssistantError=_HomeAssistantError, ServiceValidationError=_ServiceValidationError)
    stub("homeassistant.auth")
    stub("homeassistant.auth.permissions")
    stub("homeassistant.auth.permissions.const", POLICY_CONTROL="control", POLICY_READ="read")
    stub("homeassistant.helpers")
    stub("homeassistant.helpers.storage", Store=_Store)
    stub("homeassistant.helpers.event", async_track_state_change_event=track)
    stub(
        "homeassistant.helpers.entity_registry",
        async_get=lambda hass: types.SimpleNamespace(entities={e.entity_id: e for e in registry["entries"]}),
    )
    stub(
        "homeassistant.helpers.device_registry",
        async_get=lambda hass: types.SimpleNamespace(async_get=devices.get),
    )
    yield registry
    for key in list(sys.modules):
        if key not in saved:
            del sys.modules[key]
    sys.modules.update(saved)


def home(registry: dict[str, list[_Entry]], states: dict[str, tuple[str, dict[str, Any]]]) -> _Hass:
    hass = _Hass()
    for entity_id, (state, attributes) in states.items():
        hass.states.table[entity_id] = _State(entity_id, state, dict(attributes))
        if not entity_id.startswith("alarm_control_panel."):
            # The porch lock's area is its device's.
            if entity_id == "lock.porch":
                registry["entries"].append(_Entry(entity_id, device_id="device.porch"))
            else:
                registry["entries"].append(_Entry(entity_id, area_id="hall"))
    return hass


HOME = {
    "lock.front_door": ("unlocked", {"friendly_name": "Front Door"}),
    "lock.porch": ("unlocked", {"friendly_name": "Porch"}),
    "cover.garage": ("open", {"friendly_name": "Garage", "device_class": "garage"}),
    "binary_sensor.door_two": ("off", {"friendly_name": "Door Two", "device_class": "door"}),
    "alarm_control_panel.home": (
        "disarmed",
        {"friendly_name": "Test Alarm", "code_format": "number", "supported_features": 2 | 16},
    ),
}


def lock_up(house, hass, **payload):
    return asyncio.run(house.async_house_lock_up(hass, payload, None, None))


def test_locks_closes_then_arms(house, stubbed) -> None:
    hass = home(stubbed, HOME)
    hass.services.lands = {"lock.front_door": "locked", "lock.porch": "locked", "cover.garage": "closed"}
    reply = lock_up(house, hass, code="1234")
    assert reply["result"] == "done"
    assert reply["held_for"] is None
    assert reply["changed"] == 3
    assert reply["failed"] == []
    assert reply["armed"] is True
    assert ("alarm_control_panel", "alarm_arm_away", {"entity_id": "alarm_control_panel.home", "code": "1234"}) in hass.services.calls
    assert ("cover", "close_cover", {"entity_id": "cover.garage"}) in hass.services.calls
    # The house rides along, Lock Up in it.
    assert reply["lockup"]["alarm"]["state"] == "arming"
    assert reply["lockup"]["secure"] is False
    assert all(row["secure"] for row in reply["lockup"]["things"])
    assert "leave" in reply and "all" not in reply["lockup"]


def test_a_part_of_a_product_is_in_its_room(house, stubbed) -> None:
    """A child device (Home Assistant 2026.9) with no area of its own is in
    its parent's, so its door is locked up with the rest."""
    hass = _Hass()
    for part in ("left", "right", "loose_part"):
        for entity_id, state in ((f"cover.{part}", "open"), (f"lock.{part}", "unlocked"), (f"binary_sensor.{part}", "off")):
            attributes = {"friendly_name": part, "device_class": "garage" if entity_id.startswith("cover") else "door"}
            hass.states.table[entity_id] = _State(entity_id, state, attributes)
            stubbed["entries"].append(_Entry(entity_id, device_id=f"device.{part}"))
    hass.services.lands = {"cover.left": "closed", "cover.right": "closed", "lock.left": "locked", "lock.right": "locked"}
    reply = lock_up(house, hass, arm=False)
    assert reply["changed"] == 4
    assert set(ids(reply["lockup"]["things"])) == set(hass.services.lands)
    assert hass.states.get("cover.loose_part").state == "open"
    # Its name is its product's and its own; one in another room goes without.
    # And "Freezer" in the product's name does not make its door a freezer's.
    assert {row["name"] for row in reply["lockup"]["things"]} == {"Freezer room left", "right"}
    every = {row["entity_id"]: row["rule"] for row in asyncio.run(house.async_house(hass, True, None))["lockup"]["all"]}
    assert every["binary_sensor.left"] == every["binary_sensor.right"] == "in"
    assert {entity_id for entity_id, rule in every.items() if rule == "out"} == {
        "cover.loose_part", "lock.loose_part", "binary_sensor.loose_part",
    }


def test_a_wrong_code_is_a_failed_entry(house, stubbed) -> None:
    hass = home(stubbed, HOME)
    hass.services.lands = {"lock.front_door": "locked", "lock.porch": "locked", "cover.garage": "closed"}
    reply = lock_up(house, hass, code="0000")
    assert reply["result"] == "done"
    assert reply["armed"] is False
    assert reply["failed"] == [{"entity_id": "alarm_control_panel.home", "name": "Test Alarm", "problem": "code"}]


def test_a_jammed_lock_holds_the_alarm(house, stubbed) -> None:
    hass = home(stubbed, HOME)
    hass.services.lands = {"lock.front_door": "jammed", "lock.porch": "locked", "cover.garage": "closed"}
    reply = lock_up(house, hass, code="1234")
    assert reply["result"] == "held"
    assert reply["held_for"] == "jammed"
    assert reply["armed"] is False
    assert reply["changed"] == 2
    assert reply["failed"] == [{"entity_id": "lock.front_door", "name": "Front Door", "problem": "jammed"}]
    assert not any(call[0] == "alarm_control_panel" for call in hass.services.calls)
    # Arm anyway.
    reply = lock_up(house, hass, code="1234", anyway=True)
    assert reply["armed"] is True
    assert reply["result"] == "done"


def test_a_lock_that_never_answers_times_out(house, stubbed, monkeypatch) -> None:
    monkeypatch.setattr(house, "LOCKUP_WAIT_S", 0.2)
    hass = home(stubbed, HOME)
    hass.services.lands = {"lock.front_door": None, "lock.porch": "locked", "cover.garage": "closed"}
    reply = lock_up(house, hass, arm=False)
    assert reply["result"] == "done"
    assert reply["armed"] is False
    assert reply["failed"] == [{"entity_id": "lock.front_door", "name": "Front Door", "problem": "timeout"}]


def test_a_lock_that_wants_its_code_says_so(house, stubbed, monkeypatch) -> None:
    monkeypatch.setattr(house, "LOCKUP_WAIT_S", 0.2)
    states = dict(HOME)
    states["lock.front_door"] = ("unlocked", {"friendly_name": "Front Door", "code_format": "^[a-z]+$"})
    hass = home(stubbed, states)
    hass.services.lands = {"lock.porch": "locked", "cover.garage": "closed"}
    # Both refuse, and only one of them has a code.
    hass.services.refuses = {"lock.front_door", "lock.porch"}
    reply = lock_up(house, hass, code="1234")
    assert reply["result"] == "held"
    assert reply["armed"] is False
    assert {row["name"]: row["problem"] for row in reply["failed"]} == {"Front Door": "lock_code", "Porch": "timeout"}
    # A lock with a code that locks without it is fine.
    hass.services.refuses = set()
    hass.services.lands["lock.front_door"] = "locked"
    reply = lock_up(house, hass, code="1234")
    assert reply["failed"] == []
    assert reply["armed"] is True


def test_an_open_door_holds_then_bypass_arms(house, stubbed) -> None:
    states = dict(HOME)
    states["binary_sensor.door_two"] = ("on", {"friendly_name": "Door Two", "device_class": "door"})
    hass = home(stubbed, states)
    hass.services.lands = {"lock.front_door": "locked", "lock.porch": "locked", "cover.garage": "closed"}
    reply = lock_up(house, hass, code="1234")
    assert (reply["result"], reply["held_for"], reply["armed"]) == ("held", "open", False)
    reply = lock_up(house, hass, code="1234", bypass=True, skip=["binary_sensor.door_two"])
    assert reply["armed"] is True
    assert hass.services.calls[-1] == (
        "alarm_control_panel",
        "alarm_arm_custom_bypass",
        {"entity_id": "alarm_control_panel.home", "code": "1234"},
    )


def test_skip_leaves_a_thing_as_it_is(house, stubbed) -> None:
    hass = home(stubbed, HOME)
    hass.services.lands = {"lock.porch": "locked", "cover.garage": "closed"}
    reply = lock_up(house, hass, skip=["lock.front_door"], arm=False)
    assert reply["changed"] == 2
    assert not any(call[2]["entity_id"] == "lock.front_door" for call in hass.services.calls)


def test_bad_bodies_are_refused(house, stubbed) -> None:
    hass = home(stubbed, HOME)
    for body in ({"arm": "yes"}, {"skip": "lock.front_door"}, {"code": 1234}, {"anyway": 1}):
        with pytest.raises(house.HouseError):
            lock_up(house, hass, **body)


def test_rules_set_keeps_what_is_left_out(house, stubbed) -> None:
    hass = home(stubbed, HOME)
    reply = asyncio.run(house.async_house_rules_set(hass, ["light.porch"], None, None))
    reply = asyncio.run(
        house.async_house_rules_set(hass, None, None, None, lockup_skip=["lock.porch"], lockup_add=None)
    )
    assert _Store.saved["rules"][""] == {"keep": ["light.porch"], "add": [], "lockup_skip": ["lock.porch"], "lockup_add": []}
    rules = {row["entity_id"]: row["rule"] for row in reply["lockup"]["all"]}
    assert rules["lock.porch"] == "skip"
    assert rules["lock.front_door"] == "in"
    assert "lock.porch" not in ids(reply["lockup"]["things"])
