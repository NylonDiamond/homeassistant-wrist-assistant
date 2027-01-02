"""An automation's last runs (``automation_runs.py``), read from traces of a
real Home Assistant 2026.12 (``fixtures/automation_runs/traces.json``, its demo
home), with a password and a template in them that must never come out.
"""

from __future__ import annotations

import asyncio
import copy
import importlib
import json
import sys
import time
import types
from datetime import UTC, datetime
from pathlib import Path
from types import SimpleNamespace

import pytest

_PKG = "wa_automation_runs_pkg"
_ROOT = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
if _PKG not in sys.modules:
    _package = types.ModuleType(_PKG)
    _package.__path__ = [str(_ROOT)]
    sys.modules[_PKG] = _package
ar = importlib.import_module(f"{_PKG}.automation_runs")

TRACES = json.loads((Path(__file__).parent / "fixtures" / "automation_runs" / "traces.json").read_text())
NAMES = {
    "binary_sensor.movement_backyard": "Hallway Motion",
    "light.kitchen_lights": "Kitchen Lights",
    "light.ceiling_lights": "Ceiling Lights",
    "light.bed_light": "Bed Light",
    "lock.front_door": "Front Door",
    "lock.openable_lock": "Openable Lock",
    "climate.heatpump": "Heat Pump",
    "scene.romantic_lights": "Romantic Lights",
    "script.wa_night": "Night Script",
    "zone.home": "Home",
    "person.alex": "Alex",
    "binary_sensor.back_door": "Back Door",
    "sensor.outside": "Outside",
    "input_text.gate_code": "Gate Code",
}


def _names(**more) -> ar.Names:
    known = {
        "entity": NAMES.get,
        "device_class": {"binary_sensor.movement_backyard": "motion", "binary_sensor.back_door": "door"}.get,
        "area_of": {"binary_sensor.movement_backyard": "Hallway"}.get,
        "area": {"living_room": "Living Room"}.get,
        "clock": lambda when: datetime.fromtimestamp(when, UTC).strftime("%-I:%M %p"),
    }
    return ar.Names(**{**known, **more})


def _trace(item_id: str, how: str | None = None, by_hand: bool = False) -> dict:
    return copy.deepcopy(
        next(
            t for t in TRACES
            if t["item_id"] == item_id and (how is None or t["script_execution"] == how)
            and (not by_hand or t["trigger"] is None)
        )
    )


def _run(item_id: str, how: str | None = None, by_hand: bool = False, **more) -> dict:
    return ar.build_run(_trace(item_id, how, by_hand), _names(**more))


def _steps(run: dict) -> list[str]:
    return [("+ " if step["ok"] else "- ") + step["what"] for step in run["steps"]]


# ── real runs ─────────────────────────────────────────────────────────


def test_a_run_that_went_well() -> None:
    run = _run("night_motion")
    assert run["why"] == "Motion in the Hallway"
    assert run["result"] == "ran" and "detail" not in run
    assert _steps(run) == ["+ Turn on Kitchen Lights", "+ Wait 1 second", "+ Turn off Kitchen Lights and Ceiling Lights"]
    assert run["t"] == pytest.approx(datetime(2027, 1, 2, 8, 54, 37, tzinfo=UTC).timestamp(), abs=1)


def test_run_by_hand_and_by_another_automation() -> None:
    trace = _trace("night_motion", by_hand=True)
    assert ar.why(trace, _names()) == "Run by hand"
    parent = trace["context"]["parent_id"]
    assert ar.why(trace, _names(run_of={parent: "Night Script"}.get)) == "Run by Night Script"


def test_a_condition_that_stops_it() -> None:
    run = _run("night_zone")
    assert (run["result"], run["detail"]) == ("stopped", "nobody was home")
    assert _steps(run) == ["- Check for one of 2 things", "- Check the time", "- Turn on Ceiling Lights"]


def test_a_condition_on_a_thing_that_is_gone() -> None:
    assert _run("night_home")["detail"] == "something it checks is gone"


def test_a_condition_in_the_middle() -> None:
    run = _run("night_midstop")
    assert (run["result"], run["detail"]) == ("stopped", "Front Door was locked")
    assert _steps(run) == [
        "+ Set its values", "+ Turn on Bed Light", "- Check that Front Door is unlocked", "- Turn off Bed Light",
    ]


def test_a_failed_step_has_home_assistants_own_words() -> None:
    run = _run("night_noservice")
    assert (run["result"], run["detail"]) == ("failed", "Action notify.not_there not found")
    assert _steps(run) == ["+ Turn on Ceiling Lights", "- Send a notification", "- Turn off Ceiling Lights"]


def test_a_failed_step_that_it_goes_on_after() -> None:
    run = _run("night_goeson")
    assert run["result"] == "ran"
    assert _steps(run) == ["+ Unlock Openable Lock", "- Set the temperature of Heat Pump", "+ Turn off Ceiling Lights"]


def test_a_choose_shows_only_the_way_it_took() -> None:
    assert _steps(_run("night_choose")) == [
        "+ The kitchen light is on", "+ Turn off Kitchen Lights", "+ Turn off Ceiling Lights", "+ Repeat 2 times",
        "+ Send the event wa_inside", "+ Turn on Bed Light", "+ Wait 1 second", "+ Turn off Bed Light",
    ]


def test_a_stop_and_a_stop_with_an_error() -> None:
    assert _run("night_stop", "finished")["result"] == "ran"
    run = _run("night_stop", "aborted")
    assert (run["result"], run["detail"]) == ("failed", "The garage is open")


def test_a_wait_that_took_too_long() -> None:
    run = _run("night_wait")
    assert (run["result"], run["detail"]) == ("failed", "It waited too long")
    assert _steps(run)[0] == "+ Wait for a template, it took too long"


def test_still_running_and_not_started_again() -> None:
    trace = next(t for t in TRACES if t["item_id"] == "night_long" and t["state"] == "running")
    run = ar.build_run(trace, _names())
    assert run["result"] == "running" and "detail" not in run
    assert _steps(run) == ["+ Turn on lights in Living Room", "+ Wait 1 hour", "- Turn off Bed Light"]
    again = _run("night_long", "failed_single")
    assert (again["result"], again["detail"]) == ("stopped", "it was still running")
    assert not any(step["ok"] for step in again["steps"])


def test_triggers_of_every_kind_in_words() -> None:
    whys = {ar.why(t, _names()) for t in TRACES if t["item_id"] == "night_clock"}
    assert whys == {"A template came true", "Ceiling Lights turned on", "Kitchen Lights went above 10"}
    assert ar.why(_trace("night_zone"), _names()) == "The event wa_night"


# ── what never comes out ──────────────────────────────────────────────


def test_no_secret_and_no_template_in_any_run() -> None:
    assert "hunter2" in json.dumps(TRACES)
    said = json.dumps([ar.build_run(trace, _names()) for trace in TRACES])
    assert "hunter2" not in said and "{{" not in said and "is_state" not in said


def test_an_error_that_quotes_what_was_sent() -> None:
    trace = _trace("night_noservice")
    for error in (
        "Invalid code hunter2secret for the alarm",
        "Login failed: {'password': 'hunter2secret'}",
        "No answer from https://example.com/hook/abcdef?key=hunter2",
        "Bad token eyJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJhYmMifQ",
        "UndefinedError: 'hunter2tpl' is undefined when rendering template",
    ):
        trace["error"] = error
        detail = ar.build_run(trace, _names())["detail"]
        assert "hunter2" not in detail and "eyJ" not in detail and "abcdef" not in detail, detail
    trace["error"] = "Invalid code hunter2secret for the alarm"
    assert ar.build_run(trace, _names())["detail"] == "Invalid code … for the alarm"


def test_a_number_code_is_hidden_too() -> None:
    trace = _trace("night_goeson")
    trace["trace"]["action/0"][0]["result"]["params"]["service_data"]["code"] = 48213
    trace["error"], trace["script_execution"] = "Code 48213 is wrong", "error"
    assert ar.build_run(trace, _names())["detail"] == "Code … is wrong"


def test_a_thing_the_user_may_not_read_is_something() -> None:
    said = json.dumps([ar.build_run(t, _names(entity=lambda _id: None)) for t in TRACES])
    assert not any(name in said for name in NAMES.values() if name != "Home")
    assert not any(entity_id in said for entity_id in NAMES)


def test_a_template_as_a_name_is_no_name() -> None:
    trace = _trace("night_motion")
    trace["config"]["actions"][0]["alias"] = "{{ 'hunter2tpl' }}"
    trace["config"]["actions"][1]["alias"] = "Let them walk by"
    assert _steps(ar.build_run(trace, _names()))[:2] == ["+ Turn on Kitchen Lights", "+ Let them walk by"]


# ── words for what the demo home has not ──────────────────────────────


def _because(trigger: dict, config: dict | None = None) -> str:
    return ar.why(
        {
            "timestamp": {"start": "2027-01-02T07:00:00.004+00:00"},
            "trigger": "x",
            "config": {"triggers": [config or {}]},
            "trace": {"trigger/0": [{"changed_variables": {"trigger": trigger}}]},
        },
        _names(),
    )


@pytest.mark.parametrize(
    ("trigger", "config", "words"),
    [
        ({"platform": "time"}, None, "At 7:00 AM"),
        ({"platform": "time_pattern"}, None, "On its schedule"),
        ({"platform": "sun", "event": "sunset"}, None, "At sunset"),
        ({"platform": "sun", "event": "sunset"}, {"offset": "-00:30:00"}, "30 minutes before sunset"),
        ({"platform": "sun", "event": "sunrise"}, {"offset": {"hours": 1}}, "1 hour after sunrise"),
        ({"platform": "sun.sunset"}, None, "Sunset"),
        ({"platform": "homeassistant", "event": "start"}, None, "Home Assistant started"),
        ({"platform": "webhook", "webhook_id": "hunter2"}, None, "A webhook"),
        ({"platform": "numeric_state", "entity_id": "sensor.outside", "below": 5}, None, "Outside went below 5"),
        ({"platform": "door.opened", "entity_id": "binary_sensor.back_door"}, None, "Back Door opened"),
        ({"platform": "motion.detected", "entity_id": "binary_sensor.movement_backyard"}, None, "Motion in the Hallway"),
        ({"platform": "time"}, {"alias": "Time to get up"}, "Time to get up"),
        ({"platform": "something_new"}, None, "One of its triggers"),
    ],
)
def test_why(trigger: dict, config: dict | None, words: str) -> None:
    assert _because(trigger, config) == words


@pytest.mark.parametrize(
    ("entity_id", "before", "after", "words"),
    [
        ("person.alex", "not_home", "home", "Alex came home"),
        ("person.alex", "home", "not_home", "Alex left"),
        ("binary_sensor.back_door", "off", "on", "Back Door opened"),
        ("lock.front_door", "unlocked", "locked", "Front Door was locked"),
        ("light.bed_light", "on", "on", "Bed Light changed"),
        ("climate.heatpump", "off", "heat_cool", "Heat Pump is now heat cool"),
        ("light.unknown", "off", "on", "Something changed"),
    ],
)
def test_a_state_that_changed(entity_id: str, before: str, after: str, words: str) -> None:
    for state in (lambda s: {"state": s}, lambda s: SimpleNamespace(state=s)):
        # A State in memory, a dict once Home Assistant saved it.
        said = {"platform": "state", "entity_id": entity_id, "from_state": state(before), "to_state": state(after)}
        assert _because(said) == words


def _stopped(config, *leaves: dict, key: str = "conditions") -> str:
    trace = {"condition/0": [{"result": {"result": False}}]}
    for index, leaf in enumerate(leaves):
        trace[f"condition/0/entity_id/{index}"] = [{"result": {"result": False, **leaf}}]
    run = ar.build_run(
        {
            "run_id": "1", "state": "stopped", "script_execution": "failed_conditions", "trigger": "x",
            "timestamp": {"start": datetime(2027, 1, 2, tzinfo=UTC)}, "config": {key: config}, "trace": trace,
        },
        _names(),
    )
    assert run["result"] == "stopped"
    return run["detail"]


def test_why_a_condition_stopped_it() -> None:
    assert _stopped([{"condition": "state", "entity_id": "person.alex", "state": "home"}], {"state": "not_home"}) == "Alex was not home"
    assert _stopped({"condition": "state", "entity_id": "person.alex", "state": "home"}, {"state": "not_home"}, key="condition") == "Alex was not home"
    both = {"condition": "state", "entity_id": ["person.alex", "lock.front_door"], "state": "x"}
    assert _stopped([both], {"state": "x"}, {"state": "unlocked"}) == "Front Door was unlocked"
    warm = {"condition": "numeric_state", "entity_id": "sensor.outside", "above": 20}
    assert _stopped([warm], {"state": 12.5}) == "Outside was 12.5"
    assert _stopped([warm], {}) == "Outside had no value"
    assert _stopped([{"condition": "state", "entity_id": "light.bed_light", "state": "on", "for": "01:00"}], {"state": "on"}) == "Bed Light was on for too short a time"
    assert _stopped([{"condition": "time", "after": "22:00"}]) == "it was not the right time"
    assert _stopped([{"alias": "It is a school day", "condition": "template"}]) == "“It is a school day” was not so"
    assert _stopped("{{ 'hunter2' }}") == "a check did not pass"
    assert _stopped([{"condition": "light.is_on", "target": {"entity_id": "light.bed_light"}}]) == "Bed Light was not on"
    assert _stopped([{"condition": "cover.shade_is_open", "target": {"entity_id": "light.bed_light"}}]) == "Bed Light shade was not open"
    assert _stopped([{"condition": "battery.is_not_low", "target": {"entity_id": "sensor.outside"}}]) == "Outside was low"


def test_a_text_somebody_typed_is_not_said() -> None:
    check = {"condition": "state", "entity_id": "input_text.gate_code", "state": "4821"}
    assert _stopped([check], {"state": "1234"}) == "Gate Code was not as it should be"
    assert ar.check_words(check, _names()) == "Check the text of Gate Code"
    said = {"platform": "state", "entity_id": "input_text.gate_code", "from_state": {"state": "1"}, "to_state": {"state": "4821"}}
    assert _because(said) == "Gate Code changed"


def test_only_the_newest_five_and_no_near_misses() -> None:
    runs = []
    for minute in range(8):
        trace = _trace("night_motion")
        trace["run_id"] = str(minute)
        trace["timestamp"]["start"] = f"2027-01-02T08:0{minute}:00+00:00"
        runs.append(trace)
    runs[7]["not_triggered"] = True
    assert [run["id"] for run in ar.build_runs(runs, _names())] == ["6", "5", "4", "3", "2"]


def test_a_broken_trace_says_little_and_does_not_fail() -> None:
    bare = {"run_id": "1", "timestamp": {"start": "2027-01-02T08:00:00+00:00"}, "state": "stopped"}
    for more in ({}, {"config": None, "trace": None}, {"config": {"actions": "x"}, "trace": {"action/0": []}}, {"script_execution": "error"}):
        run = ar.build_run({**bare, **more}, _names())
        assert run is not None and run["result"] in ("ran", "stopped", "failed")
    assert ar.build_run({}, _names()) is None


def _private(*hidden: str, things: dict[str, str | None] | None = None) -> ar.Private:
    """Made of ids and names, as a home's entities, rooms and devices are."""
    held = things or {"lock.safe": "Mom's Safe", "light.hall": "Hall", "light.hall_2": "Hall Light", "area.panic": "Panic Room"}
    return ar.Private(lambda one: one not in hidden, [(name, lambda one=one: one not in hidden) for one, name in held.items()])


def test_an_error_does_not_name_a_thing_this_person_may_not_read() -> None:
    def words(error: str) -> str:
        trace = _trace("night_noservice")
        trace["error"] = error
        return ar.build_run(trace, _names(without_private=_private("lock.safe")))["detail"]

    assert words("Entity lock.safe does not support this") == "Entity something does not support this"
    assert words("Could not open 'mom's SAFE' (lock.safe).") == "Could not open 'something' (something)."
    assert words("No answer from light.hall, Hall, lock.safer") == "No answer from light.hall, Hall, lock.safer"
    assert words("Action notify.not_there not found") == "Action notify.not_there not found"


def test_the_longest_name_counts_and_a_word_inside_another_does_not() -> None:
    clean = _private("light.hall")
    assert clean("Hall, Hall Light, Hallway, the hall") == "something, Hall Light, Hallway, the something"
    odd = _private("a", "b", "c", things={"a": "(Old) Lamp", "b": "İn", "c": "***", "d": None, "e": ""})
    assert odd("the (old) lamp. İn ***") == "the something. something ***"
    assert odd("") == ""


@pytest.mark.parametrize("step", [
    {"alias": "Open Mom's Safe", "action": "lock.unlock", "target": {"entity_id": "lock.safe"}},
    {"alias": "Open Mom's Safe", "choose": [], "default": []},
    {"alias": "Open Mom's Safe", "if": [], "then": []},
    {"alias": "Open Mom's Safe", "condition": "state", "entity_id": "lock.safe", "state": "locked"},
    {"event": "Mom's Safe"},
])
def test_what_somebody_wrote_in_an_automation_names_no_private_thing(step: dict) -> None:
    trace = {
        "run_id": "1", "state": "stopped", "script_execution": "finished", "trigger": "x",
        "timestamp": {"start": "2027-01-02T03:00:00+00:00"},
        "config": {"triggers": [{"trigger": "state", "alias": "Mom's Safe was unlocked"}], "actions": [step]},
        "trace": {"trigger/0": [{"changed_variables": {"trigger": {"platform": "state", "idx": "0"}}}], "action/0": [{"result": {}}]},
    }
    run = ar.build_run(trace, _names(without_private=_private("lock.safe")))
    assert "safe" not in json.dumps(run).lower() and "something" in json.dumps(run)
    assert "Mom's Safe was unlocked" in json.dumps(ar.build_run(trace, _names()))


def test_thousands_of_private_names_take_no_time() -> None:
    hidden = {f"sensor.private_{at}": f"Private Thing {at}" for at in range(6000)}
    started = time.perf_counter()
    clean = _private(*hidden, things=hidden)
    made = time.perf_counter() - started
    text = "Set private thing 4711 and Private Thing 3 to on, said sensor.private_12 " * 3
    started = time.perf_counter()
    said = clean(text)
    took = time.perf_counter() - started
    assert "rivate" not in said and said.count("something") == 9
    # A few ms for all of them, and much less for a text. With room for a busy Mac.
    print(f"made in {made * 1000:.1f} ms, a text in {took * 1000:.2f} ms")
    assert made < 0.25 and took < 0.1


# ── on a Home Assistant ───────────────────────────────────────────────


class _Hass:
    def __init__(self, state, user=None) -> None:
        self.states = SimpleNamespace(get=lambda entity_id: state if entity_id == "automation.hall" else None)

        async def get_user(_user_id):
            return user

        self.auth = SimpleNamespace(async_get_user=get_user)


@pytest.fixture(autouse=True)
def _const(monkeypatch) -> None:
    for name in ("homeassistant", "homeassistant.auth", "homeassistant.auth.permissions"):
        monkeypatch.setitem(sys.modules, name, types.ModuleType(name))
    const = types.ModuleType("homeassistant.auth.permissions.const")
    const.POLICY_READ = "read"
    monkeypatch.setitem(sys.modules, const.__name__, const)


def _ask(hass, entity_id="automation.hall", user_id=None):
    return asyncio.run(ar.async_automation_runs(hass, entity_id, user_id))


def test_an_automation_without_an_id_has_only_when_it_last_ran() -> None:
    when = datetime(2027, 1, 2, 8, 0, tzinfo=UTC)
    assert _ask(_Hass(SimpleNamespace(attributes={"last_triggered": when}))) == {"runs": [], "last_triggered": when.timestamp()}
    assert _ask(_Hass(SimpleNamespace(attributes={"last_triggered": None}))) == {"runs": []}


def test_who_may_ask() -> None:
    state = SimpleNamespace(attributes={})

    def user(may: bool, active: bool = True):
        return SimpleNamespace(is_active=active, permissions=SimpleNamespace(check_entity=lambda _id, _policy: may))

    assert _ask(_Hass(state, user(True)), user_id="u") == {"runs": []}
    for hass, entity_id, user_id, code in (
        (_Hass(state, user(False)), "automation.hall", "u", "not_permitted"),
        (_Hass(state, user(True, active=False)), "automation.hall", "u", "not_permitted"),
        (_Hass(state), "automation.hall", "gone", "not_permitted"),
        (_Hass(state), "automation.other", None, "not_found"),
        (_Hass(state), "light.hall", None, "invalid"),
        (_Hass(state), None, None, "invalid"),
    ):
        with pytest.raises(ar.HouseError) as err:
            _ask(hass, entity_id, user_id)
        assert err.value.code == code


def test_a_room_or_a_device_is_as_private_as_what_is_in_it(monkeypatch) -> None:
    """With Home Assistant's own registries: a room by its things and its devices."""
    def entry(entity_id, area_id=None, device_id=None):
        return SimpleNamespace(entity_id=entity_id, area_id=area_id, device_id=device_id)

    entries = [
        entry("lock.safe", "panic"), entry("light.panic", device_id="lamp"), entry("light.hall", "hall"), entry("lock.hall", "hall"),
    ]
    areas = {one: SimpleNamespace(id=one, name=name) for one, name in (("panic", "Panic Room"), ("hall", "Hall"), ("attic", "Attic"))}
    devices = {"lamp": SimpleNamespace(id="lamp", area_id="panic", name_by_user=None, name="Secret Lamp")}
    registries = {
        "area_registry": SimpleNamespace(async_get_area=areas.get, async_list_areas=areas.values),
        "device_registry": SimpleNamespace(async_get=devices.get, devices=devices),
        "entity_registry": SimpleNamespace(entities={one.entity_id: one for one in entries}),
    }
    for name in ("helpers", "util"):
        monkeypatch.setitem(sys.modules, f"homeassistant.{name}", types.ModuleType(f"homeassistant.{name}"))
    monkeypatch.setattr(sys.modules["homeassistant.util"], "dt", SimpleNamespace(), raising=False)
    for name, registry in registries.items():
        module = types.ModuleType(name)
        module.async_get = lambda _hass, registry=registry: registry
        module.async_entries_for_device = lambda _all, one: [item for item in entries if item.device_id == one]
        monkeypatch.setattr(sys.modules["homeassistant.helpers"], name, module, raising=False)
    states = [SimpleNamespace(entity_id=one.entity_id, attributes={"friendly_name": one.entity_id.split(".")[1]}) for one in entries]
    hass = SimpleNamespace(states=SimpleNamespace(async_all=lambda: states, get=lambda _one: None))
    hidden = {"lock.safe", "light.panic", "lock.hall"}

    names = ar._names(hass, lambda one: one not in hidden, {}, False)
    assert [names.area(one) for one in ("panic", "hall", "attic", "gone")] == [None, "Hall", "Attic", None]
    assert names.device("lamp") is None
    assert names.without_private("Panic Room, secret lamp, Attic") == "something, something, Attic"
    step = {"action": "light.turn_on", "target": {"area_id": "panic"}}
    assert ar._call_words(step, {}, names) == "Turn on something"
    everything = ar._names(hass, lambda _one: True, {}, True)
    assert ar._call_words(step, {}, everything) == "Turn on lights in Panic Room"
    assert everything.without_private("Panic Room") == "Panic Room"


def test_the_op_and_its_capability_are_there() -> None:
    assert '"automation_runs": _op_automation_runs,' in (_ROOT / "wa_v2_views.py").read_text()
    assert "register_capability(AUTOMATION_RUNS_CAPABILITY)" in (_ROOT / "__init__.py").read_text()
