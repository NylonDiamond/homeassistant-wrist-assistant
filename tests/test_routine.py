"""A routine that runs in Home Assistant (``routine.py``): what it may do and
never does, the steps and their results, one press as one run, the undo, and
whose rights it has. The ops run against a small stand-in for Home Assistant,
with the modules they import stubbed (as in ``test_house_lockup``).
"""

from __future__ import annotations

import asyncio
import importlib
import itertools
import sys
import types
from pathlib import Path
from typing import Any

import pytest

from test_house_lockup import _HomeAssistantError, _ServiceValidationError, _State
from test_house_lockup import _States as _BaseStates

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_routine_under_test"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
rt = importlib.import_module(f"{_PKG}.routine")
house = importlib.import_module(f"{_PKG}.house")

DIM = {"supported_color_modes": ["color_temp"]}


# ── what it may do ────────────────────────────────────────────────────


def test_every_step_it_runs_is_one_of_the_table() -> None:
    for (kind, key), (_, roles) in rt.ACTIONS.items():
        step = next(step for step in rt.TYPES[kind]["steps"] if step["key"] == key)
        assert step["role"] in roles
        assert set(roles) <= rt.ROLES.keys()
    assert rt.SECURES == {"night", "leaving"}
    # Good Morning opens and turns on: none of it runs here.
    assert not [kind for kind, _ in rt.ACTIONS if kind == "morning"]


_STATES = {
    "lock": ["locked", "unlocked", "jammed", "open", "unknown"],
    "cover": ["open", "closed", "opening", "closing", "unknown"],
    "light": ["on", "off", "unavailable"],
    "switch": ["on", "off"],
    "climate": ["off", "heat", "cool", "heat_cool", "auto", "dry", "fan_only"],
    "media_player": ["off", "playing", "idle", "paused", "unavailable"],
    "alarm_control_panel": ["disarmed", "armed_away"],
    "script": ["off"],
}


def test_no_state_of_no_thing_makes_it_open_unlock_or_turn_on() -> None:
    actions = {action for action, _ in rt.ACTIONS.values()}
    made = set()
    for action, (domain, states) in itertools.product(actions, _STATES.items()):
        for state, goal, features, level, now in itertools.product(states, (None, 5.0, 90.0), (0, 1, 256, 4095), (3, 200, None), (60, None)):
            attributes = {
                **DIM, "supported_features": features, "brightness": level, "temperature": now, "min_temp": 7,
                "target_temp_low": 61, "target_temp_high": 75, "hvac_modes": ["heat", "cool"],
            }
            call = rt.call_for(action, f"{domain}.a", state, attributes, goal)
            if call is None:
                continue
            assert call[0] == domain and call[2]["entity_id"] == f"{domain}.a"
            made.add(call[:2])
            if call[1] == "turn_on":
                assert state == "on" and call[2]["brightness_pct"] == rt.LOW_PCT and (level is None or level > 30)
            if call[1] == "set_temperature":
                assert call[2].get("temperature", 0) < 60 and call[2].get("target_temp_low", 0) < 61
                assert call[2].get("target_temp_high", 75) == 75
    assert made == {
        ("lock", "lock"), ("cover", "close_cover"), ("light", "turn_off"), ("light", "turn_on"),
        ("media_player", "turn_off"), ("media_player", "media_pause"), ("climate", "set_temperature"),
    }


def test_the_heating_only_goes_down() -> None:
    def call(state, goal=65.0, **attributes):
        found = rt.call_for("lower", "climate.a", state, attributes, goal)
        return found and {key: value for key, value in found[2].items() if key != "entity_id"}

    assert call("heat", temperature=70) == {"temperature": 65}
    assert call("heat", temperature=62) is None
    assert call("heat", temperature=70, min_temp=68) == {"temperature": 68}
    assert call("heat", goal=None, temperature=70) is None
    assert call("off", temperature=70) is call("cool", temperature=70) is None
    # A valve with a program of its own, and a thermostat that cools too.
    assert call("auto", temperature=70, hvac_modes=["heat", "auto"]) == {"temperature": 65}
    assert call("auto", temperature=70, hvac_modes=["cool", "auto"], hvac_action="idle") is None
    assert call("auto", temperature=70, hvac_modes=["cool", "auto"], hvac_action="heating") == {"temperature": 65}
    assert call("heat_cool", target_temp_low=68, target_temp_high=76) == {"target_temp_low": 65, "target_temp_high": 76}
    assert rt.heat_goal("night", None, celsius=False) == 65
    assert rt.heat_goal("night", None, celsius=True) == 18.5
    assert rt.heat_goal("night", 19.0, celsius=True) == 19
    assert rt.heat_goal("movie", None, celsius=True) is None


def test_the_plan() -> None:
    lists = {"locks": ["lock.a", "light.x", "lock.a"], "garages": ["cover.g"], "lights": [], "heat": ["climate.a"]}
    steps = rt.plan_steps("night", ["heat", "nothing"], lists)
    assert [(step["key"], step["state"], step["ids"]) for step in steps] == [
        ("lock", "waiting", ["lock.a"]), ("garage", "waiting", ["cover.g"]), ("lights", "none", []),
    ]
    assert [step["state"] for step in rt.plan_steps("morning", [], {"plugs": ["switch.a"]})] == ["device"] * 4
    assert [(s["key"], s["state"]) for s in rt.plan_steps("movie", [], {"shades": ["cover.a"], "tvs": ["media_player.a"]})] == [
        ("shades", "waiting"), ("lights", "none"), ("tvs", "device"),
    ]
    assert rt.plan_steps("leaving", [], lists)[-1]["ids"] == ["lock.a", "cover.g"]


# ── a run ─────────────────────────────────────────────────────────────


class _Unauthorized(_HomeAssistantError):
    pass


class _States(_BaseStates):
    """A state is never changed, only another one put in its place."""

    def set(self, entity_id: str, state: str, **attributes: Any) -> None:
        self.table[entity_id] = _State(entity_id, state, {**self.table[entity_id].attributes, **attributes})
        super().set(entity_id, state)


class _Services:
    """Does what is asked a moment later, unless ``broken`` says otherwise:
    a state it lands in, None for nothing, or an exception."""

    def __init__(self, hass) -> None:
        self.hass = hass
        self.calls: list[tuple[str, str, dict[str, Any]]] = []
        self.contexts: list[Any] = []
        self.broken: dict[str, Any] = {}
        self.slow: dict[str, float] = {}

    async def async_call(self, domain, service, data, blocking, context) -> None:
        assert blocking is True
        self.calls.append((domain, service, data))
        self.contexts.append(context)
        entity_id = data["entity_id"]
        await asyncio.sleep(self.slow.get(entity_id, 0.001))
        lands = {"lock": "locked", "close_cover": "closed", "turn_off": "off", "media_pause": "paused"}.get(service)
        if entity_id in self.broken:
            lands = self.broken[entity_id]
            if isinstance(lands, Exception):
                raise lands
        if service == "set_temperature":
            self.hass.states.set(entity_id, self.hass.states.get(entity_id).state, temperature=data["temperature"])
        if lands is not None:
            self.hass.states.set(entity_id, lands)


class _Hass:
    def __init__(self, states) -> None:
        self.data: dict[str, Any] = {}
        self.listeners: list[Any] = []
        self.states = _States(self)
        self.states.table = {key: _State(key, state, dict(more)) for key, (state, more) in states.items()}
        self.services = _Services(self)
        self.config = types.SimpleNamespace(units=types.SimpleNamespace(temperature_unit="°F"))
        self.hidden: dict[str, set[str]] = {}
        self.auth = types.SimpleNamespace(async_get_user=self._user)
        self.put_back: list[Any] = []
        self.off_at_undo: list[str] = []
        self.wont_go_back: dict[str, Exception] = {}

    async def _user(self, user_id):
        if user_id == "gone":
            return None

        def check(entity_id, policy):
            return entity_id not in self.hidden.get(policy, ())

        return types.SimpleNamespace(id=user_id, is_active=True, permissions=types.SimpleNamespace(check_entity=check))

    def async_create_task(self, coro, name=None):
        return asyncio.get_running_loop().create_task(coro, name=name)


HOUSE = {
    "lock.front": ("unlocked", {"friendly_name": "Front Door"}),
    "lock.back": ("locked", {"friendly_name": "Back Door"}),
    "cover.garage": ("open", {"friendly_name": "Garage", "device_class": "garage"}),
    "cover.shade": ("open", {"friendly_name": "Shade", "device_class": "shade", "current_position": 60}),
    "light.sofa": ("on", {"friendly_name": "Sofa", "brightness": 200, **DIM}),
    "light.hall": ("on", {"friendly_name": "Hall", "supported_color_modes": ["onoff"]}),
    "light.off": ("off", {"friendly_name": "Off", **DIM}),
    "climate.home": ("heat", {"friendly_name": "Home", "temperature": 70}),
    "media_player.tv": ("on", {"friendly_name": "TV", "supported_features": 256}),
    "binary_sensor.patio": ("on", {"friendly_name": "Patio Door", "device_class": "door"}),
    "binary_sensor.window": ("off", {"friendly_name": "Window", "device_class": "window"}),
}
NIGHT = {
    "locks": ["lock.front", "lock.back"], "garages": ["cover.garage"], "lights": ["light.sofa", "light.hall", "light.off"],
    "heat": "climate.home", "check": ["binary_sensor.patio", "binary_sensor.window"],
}


@pytest.fixture
def hass(monkeypatch):
    def stub(name: str, **attrs: object) -> None:
        module = types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)

    made = _Hass(HOUSE)

    def track(_hass, entity_ids, callback):
        item = (set(entity_ids), callback)
        made.listeners.append(item)
        return lambda: made.listeners.remove(item)

    async def reproduce(_hass, states, context=None):
        for state in states:
            if state.entity_id in made.wont_go_back:
                raise made.wont_go_back[state.entity_id]
            if made.states.get(state.entity_id).state == "off":
                made.off_at_undo.append(state.entity_id)
            made.put_back.append((state.entity_id, state.state))
            made.states.set(state.entity_id, state.state)

    for name in ("homeassistant", "homeassistant.auth", "homeassistant.auth.permissions", "homeassistant.helpers"):
        stub(name)
    stub("homeassistant.core", callback=lambda fn: fn)
    stub("homeassistant.exceptions", HomeAssistantError=_HomeAssistantError, Unauthorized=_Unauthorized)
    stub("homeassistant.auth.permissions.const", POLICY_CONTROL="control", POLICY_READ="read")
    stub("homeassistant.helpers.event", async_track_state_change_event=track)
    stub("homeassistant.helpers.state", async_reproduce_state=reproduce)
    # What a home's own rows are, for a role the device left out.
    stub(
        f"{_PKG}.home_areas",
        home_entities=lambda _hass: [
            {"id": key, "name": more["friendly_name"], "device_class": more.get("device_class"), "entity_category": None,
             "hidden": key == "light.off"}
            for key, (_, more) in HOUSE.items()
        ],
    )
    return made


def _run(hass, user="ann", **payload):
    return rt.async_routine_run(hass, {"run": "r1", **payload}, user, lambda: f"by {user}")


def _steps(reply):
    return {step["key"]: (step["state"], step["changed"], step["count"]) for step in reply["steps"]}


def test_good_night(hass) -> None:
    reply = asyncio.run(_run(hass, **{"with": NIGHT}))
    assert reply["done"] and reply["type"] == "night" and reply["undo"] and not reply["undone"]
    assert _steps(reply) == {"lock": ("done", 1, 2), "garage": ("done", 1, 1), "lights": ("done", 2, 3), "heat": ("done", 1, 1)}
    assert [call[:2] for call in hass.services.calls] == [
        ("lock", "lock"), ("cover", "close_cover"), ("light", "turn_off"), ("light", "turn_off"), ("climate", "set_temperature"),
    ]
    assert set(hass.services.contexts) == {"by ann"}
    assert hass.states.get("climate.home").attributes["temperature"] == 65
    (left,) = reply["open"]
    assert (left["name"], left["kind"], left["state"]) == ("Patio Door", "door", "on") and isinstance(left["since"], int)
    assert not hass.listeners


def test_a_role_left_out_is_found_and_an_empty_one_is_none(hass) -> None:
    reply = asyncio.run(_run(hass, **{"with": {"locks": [], "heat": None}, "skip": ["garage"]}))
    # The hidden light is no part of the house.
    assert _steps(reply) == {"lock": ("none", 0, 0), "lights": ("done", 2, 2), "heat": ("done", 1, 1)}
    # The garage counts as open though its step is left out.
    assert [row["entity_id"] for row in reply["open"]] == ["cover.garage", "binary_sensor.patio"]


def test_movie_dims_what_is_on_and_leaves_the_tv_to_the_device(hass) -> None:
    lights = ["light.sofa", "light.hall", "light.off"]
    reply = asyncio.run(_run(hass, type="movie", **{"with": {"shades": ["cover.shade"], "lights": lights, "tvs": ["media_player.tv"]}}))
    assert _steps(reply) == {"shades": ("done", 1, 1), "lights": ("done", 2, 3), "tvs": ("device", 0, 0)}
    assert reply["open"] == []
    assert ("light", "turn_on", {"entity_id": "light.sofa", "brightness_pct": 10}) in hass.services.calls
    assert not [call for call in hass.services.calls if call[2]["entity_id"] in ("light.off", "media_player.tv")]


def test_what_did_not_get_there(hass, monkeypatch) -> None:
    monkeypatch.setattr(rt, "SECURE_WAIT_S", 0.05)
    hass.states.table |= {
        "lock.jam": _State("lock.jam", "unlocked", {}), "lock.gone": _State("lock.gone", "unavailable", {}),
        "lock.code": _State("lock.code", "unlocked", {"code_format": "^\\d+$"}), "lock.not_mine": _State("lock.not_mine", "unlocked", {"friendly_name": "Secret"}),
        "lock.refused": _State("lock.refused", "unlocked", {}), "lock.bad": _State("lock.bad", "unlocked", {}),
        "lock.old_jam": _State("lock.old_jam", "jammed", {}),
    }
    hass.services.broken = {
        "lock.jam": "jammed", "lock.code": _ServiceValidationError("code"), "lock.refused": _Unauthorized(),
        "lock.bad": ValueError("x"), "cover.garage": "closing",
    }
    hass.hidden = {"control": {"lock.not_mine"}, "read": {"lock.not_mine"}}
    locks = ["lock.front", "lock.jam", "lock.gone", "lock.code", "lock.not_mine", "lock.refused", "lock.bad", "lock.old_jam", "lock.no_such"]
    reply = asyncio.run(_run(hass, skip=["heat"], **{"with": {**NIGHT, "locks": locks}}))
    lock, garage, lights = reply["steps"]
    assert {row["entity_id"]: row["problem"] for row in lock["failed"]} == {
        "lock.jam": "jammed", "lock.gone": "unavailable", "lock.code": "code", "lock.not_mine": "not_permitted",
        "lock.refused": "not_permitted", "lock.bad": "failed", "lock.no_such": "unavailable",
    }
    # One that was jammed and locks now is fine.
    assert (lock["state"], lock["changed"], lock["count"]) == ("failed", 2, 9)
    assert garage["failed"] == [{"entity_id": "cover.garage", "name": "Garage", "problem": "timeout"}]
    assert lights["state"] == "done"
    assert "Secret" not in str(reply) and "lock.not_mine" not in [row["entity_id"] for row in reply["open"]]
    assert {"lock.jam", "lock.gone", "cover.garage"} <= {row["entity_id"] for row in reply["open"]}


def test_a_shade_still_on_its_way_and_one_that_never_says_are_fine(hass, monkeypatch) -> None:
    monkeypatch.setattr(rt, "SECURE_WAIT_S", 0.05)
    hass.states.table["cover.blind"] = _State("cover.blind", "unknown", {"friendly_name": "Blind"})
    hass.services.broken = {"cover.shade": "closing", "cover.blind": None}
    reply = asyncio.run(_run(hass, type="movie", skip=["tvs"], **{"with": {"shades": ["cover.shade", "cover.blind"], "lights": []}}))
    assert _steps(reply) == {"shades": ("done", 2, 2), "lights": ("none", 0, 0)}


def test_it_goes_on_without_the_request_and_the_same_press_is_one_run(hass, monkeypatch) -> None:
    monkeypatch.setattr(rt, "STEP_GO_ON_S", 0.01)
    hass.services.slow["lock.front"] = 0.05

    async def go():
        first = await _run(hass, wait=0, **{"with": NIGHT})
        assert not first["done"] and _steps(first)["lock"][0] == "running" and _steps(first)["heat"][0] == "waiting"
        # The watch is gone, and comes back with the same press.
        lost = asyncio.ensure_future(_run(hass, **{"with": NIGHT}))
        await asyncio.sleep(0.005)
        lost.cancel()
        # The slow lock does not hold up the lights.
        seen, rev = [], first["rev"]
        while True:
            now = await rt.async_routine_get(hass, {"run": "r1", "rev": rev, "wait": 1}, "ann")
            assert now["rev"] > rev
            rev = now["rev"]
            seen.append({key: state for key, (state, _, _) in _steps(now).items()})
            if now["done"]:
                break
        assert any(step["lights"] == "done" and step["lock"] == "running" for step in seen)
        again = await _run(hass, **{"with": NIGHT})
        assert again == await rt.async_routine_get(hass, {"run": "r1"}, "ann") == now
        # Nothing more comes, so nobody waits for it.
        assert await asyncio.wait_for(rt.async_routine_get(hass, {"run": "r1", "rev": rev, "wait": 30}, "ann"), 1) == now
        assert len(hass.services.calls) == 5

    asyncio.run(go())


def test_undo_puts_back_all_but_locks_and_doors(hass) -> None:
    # A garage door that never said what it is.
    hass.states.table["cover.old"] = _State("cover.old", "open", {})

    async def go():
        await _run(hass, **{"with": {**NIGHT, "garages": ["cover.garage", "cover.old"]}})
        assert hass.states.get("cover.old").state == "closed"
        reply = await rt.async_routine_undo(hass, {"run": "r1"}, "ann", lambda: "undo")
        assert reply["undone"] and not reply["undo"]
        assert sorted(hass.put_back) == [("climate.home", "heat"), ("light.hall", "on"), ("light.sofa", "on")]
        with pytest.raises(house.HouseError) as err:
            await rt.async_routine_undo(hass, {"run": "r1"}, "ann", lambda: "undo")
        assert err.value.code == "no_undo"
        # A garage door that somebody has among the shades stays shut too.
        await _run(hass, run="r2", type="movie", **{"with": {"shades": ["cover.shade", "cover.garage"], "lights": []}})
        hass.put_back.clear()
        hass.hidden = {"control": {"light.sofa"}}
        await rt.async_routine_undo(hass, {"run": "r2"}, "ann", lambda: "undo")
        assert [entity_id for entity_id, _ in hass.put_back] == ["cover.shade"]

    asyncio.run(go())


def test_undo_while_it_runs_stops_the_rest(hass, monkeypatch) -> None:
    monkeypatch.setattr(rt, "STEP_GO_ON_S", 0.05)
    hass.services.slow["light.sofa"] = 0.02

    async def go():
        await _run(hass, wait=0, type="leaving", **{"with": {**NIGHT, "tvs": ["media_player.tv"]}})
        await asyncio.sleep(0.005)
        reply = await rt.async_routine_undo(hass, {"run": "r1"}, "ann", lambda: "undo")
        await asyncio.sleep(0.05)
        reply = await rt.async_routine_get(hass, {"run": "r1"}, "ann")
        assert reply["done"] and [step["state"] for step in reply["steps"]] == ["done", "stopped", "stopped", "stopped"]
        assert {call[0] for call in hass.services.calls} == {"light"}
        # The slow lamp was off before it was put back, never after.
        assert sorted(hass.put_back) == [("light.hall", "on"), ("light.sofa", "on")]
        assert sorted(hass.off_at_undo) == ["light.hall", "light.sofa"]

    asyncio.run(go())


def _movie(shades=(), lights=()):
    return {"type": "movie", "skip": ["tvs"], "with": {"shades": list(shades), "lights": list(lights)}}


def test_an_undo_never_opens_what_does_not_say_it_is_a_shade(hass) -> None:
    for own in (None, "", "garage", "gate", "door", "window", "damper"):
        assert not rt.may_put_back("shut", "cover.a", own)
    assert all(rt.may_put_back("shut", "cover.a", own) for own in ("awning", "blind", "curtain", "shade", "shutter"))
    hass.states.table["cover.garage_door"] = _State("cover.garage_door", "open", {"friendly_name": "Garage Door"})

    async def go():
        reply = await _run(hass, **_movie(["cover.garage_door"]))
        assert hass.states.get("cover.garage_door").state == "closed" and not reply["undo"]
        with pytest.raises(house.HouseError) as err:
            await rt.async_routine_undo(hass, {"run": "r1"}, "ann", lambda: "undo")
        assert err.value.code == "no_undo" and not hass.put_back

    asyncio.run(go())


def test_a_group_is_its_lamps() -> None:
    lights = {
        "light.up": {"entity_id": ["light.a", "light.bed", "light.gone", "switch.x"]}, "light.bed": {"entity_id": {"light.b", "light.a", "light.up"}},
        "light.a": {}, "light.b": {}, "light.empty": {"entity_id": ["light.gone"]},
    }
    assert rt.lamps_of(["light.up", "light.b", "light.empty", "light.no"], lights.get) == [
        "light.a", "light.b", "light.empty", "light.no",
    ]


def test_a_group_dims_and_comes_back_only_where_a_lamp_was_on(hass) -> None:
    hass.states.table["light.up"] = _State("light.up", "on", {**DIM, "entity_id": ["light.sofa", "light.off"]})

    async def go():
        reply = await _run(hass, **_movie(lights=["light.up"]))
        assert hass.services.calls == [("light", "turn_on", {"entity_id": "light.sofa", "brightness_pct": 10})]
        assert _steps(reply)["lights"] == ("done", 1, 2)
        hass.services.calls.clear()
        # With the lamps beside it each is asked once.
        await _run(hass, run="r2", **{"with": {**NIGHT, "lights": ["light.up", "light.sofa", "light.off"]}}, skip=["heat"])
        assert [call for call in hass.services.calls if call[0] == "light"] == [("light", "turn_off", {"entity_id": "light.sofa"})]
        await rt.async_routine_undo(hass, {"run": "r2"}, "ann", lambda: "undo")
        assert hass.put_back == [("light.sofa", "on")]

    asyncio.run(go())


def test_the_undo_of_leaving_lights_only_the_lamps_of_a_group_that_were_on(hass, monkeypatch) -> None:
    hass.states.table["light.up"] = _State("light.up", "on", {**DIM, "entity_id": ["light.sofa", "light.off"]})
    store = types.SimpleNamespace(load=lambda: asyncio.sleep(0), lock=asyncio.Lock(), undo={})
    leave = [{"entity_id": one, "domain": one.split(".")[0], "state": "on"} for one in ("light.up", "light.sofa", "light.hall", "media_player.tv")]
    monkeypatch.setattr(house, "_house", lambda _hass: store)
    monkeypatch.setattr(house, "_plan", lambda *_: {"leave": leave})
    monkeypatch.setattr(house, "_reply", lambda *_: {})

    async def go():
        assert (await house.async_house_leave(hass, None, "ann", None))["changed"] == 4
        assert [call[2]["entity_id"] for call in hass.services.calls] == ["light.up", "light.sofa", "light.hall", "media_player.tv"]
        # Four things, and of the group the one lamp that was on.
        assert (await house.async_house_undo(hass, "ann", None))["changed"] == 4
        assert hass.put_back == [("light.sofa", "on"), ("light.hall", "on"), ("media_player.tv", "on")]

    asyncio.run(go())


def test_an_undo_says_what_did_not_go_back_and_tries_it_again(hass, monkeypatch) -> None:
    hass.wont_go_back = {"climate.home": _HomeAssistantError("bridge")}

    async def undo():
        return await rt.async_routine_undo(hass, {"run": "r1"}, "ann", lambda: "undo")

    async def go():
        reply = await _run(hass, **{"with": NIGHT})
        assert reply["not_back"] == []
        hass.states.table["light.hall"] = _State("light.hall", "unavailable", {"friendly_name": "Hall"})
        reply = await undo()
        assert hass.put_back == [("light.sofa", "on")]
        assert sorted(reply["not_back"], key=lambda row: row["entity_id"]) == [
            {"entity_id": "climate.home", "name": "Home", "problem": "failed"},
            {"entity_id": "light.hall", "name": "Hall", "problem": "unavailable"},
        ]
        assert not reply["undone"] and reply["undo"]
        # Nothing at all: that is no success.
        with pytest.raises(house.HouseError) as err:
            await undo()
        assert err.value.code == "failed"
        # The bridge is back, and what went back before is left alone.
        hass.wont_go_back.clear()
        hass.states.table["light.hall"] = _State("light.hall", "off", {"friendly_name": "Hall"})
        reply = await undo()
        assert reply["undone"] and not reply["undo"] and reply["not_back"] == []
        assert sorted(hass.put_back) == [("climate.home", "heat"), ("light.hall", "on"), ("light.sofa", "on")]

    asyncio.run(go())


@pytest.mark.parametrize("patience", [0.05, 0.005])
def test_an_undo_while_a_shade_is_told_to_close_ends_open(hass, monkeypatch, patience) -> None:
    monkeypatch.setattr(rt, "STEP_GO_ON_S", patience)
    hass.services.slow["cover.shade"] = 0.02

    async def go():
        await _run(hass, wait=0, **_movie(["cover.shade"]))
        await asyncio.sleep(0.002)
        reply = await rt.async_routine_undo(hass, {"run": "r1"}, "ann", lambda: "undo")
        assert _steps(reply)["shades"][0] == "stopped" and reply["undone"]
        await asyncio.sleep(0.04)
        assert hass.states.get("cover.shade").state == "open"

    asyncio.run(go())


def test_many_runs_push_out_no_one_else_s_and_none_that_runs(hass, monkeypatch) -> None:
    monkeypatch.setattr(rt, "MAX_RUNS", 3)
    hass.services.slow["lock.front"] = 0.05

    async def go():
        await _run(hass, wait=0, **{"with": NIGHT})
        for number in range(6):
            await _run(hass, "ben", run=f"b{number}", type="morning")
            await _run(hass, run=f"a{number}", type="morning")
        assert not (await rt.async_routine_get(hass, {"run": "r1"}, "ann"))["done"]
        await _run(hass, **{"with": NIGHT})
        assert [call[2]["entity_id"] for call in hass.services.calls].count("lock.front") == 1
        assert len(hass.data[rt.DATA_KEY]) == 6
        # All of one's own still run: no more, and none is lost.
        for number in range(2):
            hass.services.slow[f"light.{number}"] = 0.05
            hass.states.table[f"light.{number}"] = _State(f"light.{number}", "on", {})
            await _run(hass, "cat", run=f"c{number}", wait=0, type="leaving", **{"with": {**NIGHT, "lights": [f"light.{number}"]}})
        monkeypatch.setattr(rt, "MAX_RUNS", 2)
        with pytest.raises(house.HouseError) as err:
            await _run(hass, "cat", run="c9", type="morning")
        assert err.value.code == "busy"

    asyncio.run(go())


def test_a_run_is_its_user_s_and_ends(hass, monkeypatch) -> None:
    async def go():
        await _run(hass, **{"with": NIGHT})
        for user in ("ben", None):
            with pytest.raises(house.HouseError) as err:
                await rt.async_routine_get(hass, {"run": "r1"}, user)
            assert err.value.code == "not_found"
        with pytest.raises(house.HouseError) as err:
            await _run(hass, user="gone")
        assert err.value.code == "not_permitted"
        monkeypatch.setattr(rt, "KEEP_FOR_S", -1)
        with pytest.raises(house.HouseError):
            await rt.async_routine_get(hass, {"run": "r1"}, "ann")

    asyncio.run(go())


@pytest.mark.parametrize(
    "payload",
    [
        {"run": None}, {"run": ""}, {"run": "x" * 65}, {"type": "party"}, {"type": 3}, {"skip": "heat"}, {"skip": [1]},
        {"heat": "warm"}, {"heat": True}, {"heat": float("nan")}, {"wait": "long"}, {"with": []}, {"with": {"locks": [3]}},
    ],
)
def test_refused(hass, payload) -> None:
    with pytest.raises(house.HouseError) as err:
        asyncio.run(_run(hass, **payload))
    assert err.value.code == "invalid" and not hass.services.calls


def test_the_ops_and_the_capability_are_there() -> None:
    views = (_DIR / "wa_v2_views.py").read_text()
    for op in ("routine_run", "routine_get", "routine_undo", "energy_get"):
        assert f'"{op}": _op_{op},' in views
    setup = (_DIR / "__init__.py").read_text()
    for name in ("ROUTINE_RUN", "ENERGY_SETTINGS", "WHOLE_ENTITIES"):
        assert f"register_capability({name}_CAPABILITY)" in setup
