"""Comfort (comfort.py): the chart, the short answer for now and the doors.

Everything here is pure: the module is loaded by path, without Home
Assistant.
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

MODULE = Path(__file__).resolve().parent.parent / "custom_components" / "wrist_assistant" / "comfort.py"


@pytest.fixture(scope="module")
def mod():
    spec = importlib.util.spec_from_file_location("wa_comfort_under_test", MODULE)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def heat(mod, at, room, action="idle", low=68, high=77, humidity=30):
    return mod.read_row(
        at,
        "heat_cool",
        {
            "current_temperature": room,
            "target_temp_low": low,
            "target_temp_high": high,
            "current_humidity": humidity,
            "hvac_action": action,
        },
    )


def test_the_set_points_follow_the_mode(mod):
    both = {"temperature": None, "target_temp_low": 68, "target_temp_high": 77}
    one = {"temperature": 70}
    assert mod.set_points("heat_cool", both) == (68, 77)
    assert mod.set_points("heat", one) == (70, None)
    assert mod.set_points("cool", one) == (None, 70)
    assert mod.set_points("auto", one) == (70, 70)
    assert mod.set_points("heat", both) == (68, None)
    assert mod.set_points("off", both) == (None, None)
    assert mod.set_points("fan_only", one) == (None, None)


def test_a_row_reads_the_room_and_what_it_does(mod):
    row = heat(mod, 10, 66, "heating")
    assert (row.t, row.lo, row.hi, row.hum, row.action, row.mode) == (66, 68, 77, 30, "heat", "heat_cool")
    assert heat(mod, 10, 80, "cooling").action == "cool"
    assert heat(mod, 10, 70, "fan").action is None
    gone = mod.read_row(10, "unavailable", {"current_temperature": 66})
    assert (gone.t, gone.mode, gone.action) == (None, None, None)


def test_hold_keeps_the_last_value(mod):
    points = [(10, 1.0), (20, None), (30, 3.0)]
    assert mod.hold(points, [0, 10, 15, 20, 29, 30, 99]) == [None, 1.0, 1.0, None, None, 3.0, 3.0]


def test_the_runs_are_clipped_and_joined(mod):
    rows = [
        heat(mod, 0, 67, "heating"),
        heat(mod, 100, 67, "heating"),
        heat(mod, 300, 68),
        heat(mod, 500, 67, "heating"),
        heat(mod, 900, 79, "cooling"),
    ]
    assert mod.run_spans(rows, 50, 1000) == [[50, 300, "heat"], [500, 900, "heat"], [900, 1000, "cool"]]
    assert mod.run_seconds(mod.run_spans(rows, 50, 1000), "heat") == 650
    assert mod.run_seconds(mod.run_spans(rows, 50, 1000), "cool") == 100


def test_held_counts_only_points_with_a_set_point(mod):
    t = [68, 67.6, 67, None, 78, 70]
    lo = [68, 68, 68, 68, 68, None]
    hi = [77, 77, 77, 77, 77, None]
    # 68 and 67.6 hold, 67 and 78 do not; no reading and no set point do not count.
    assert mod.held_percent(t, lo, hi, 0.5) == 50
    assert mod.held_percent([None], [68], [None], 0.5) is None


def test_the_rate_reads_the_lowest_in_a_run_and_the_highest_after_it(mod):
    # The room goes on falling as the heat starts and rising after it stops.
    rows = [
        heat(mod, 0, 68),
        heat(mod, 600, 68, "heating"),
        heat(mod, 900, 67, "heating"),
        heat(mod, 1800, 67),
        heat(mod, 2400, 69),
    ]
    spans = mod.run_spans(rows, 0, 3000)
    assert spans == [[600, 1800, "heat"]]
    # 67 to 69 over a 20 minute run.
    assert mod.degrees_per_minute(rows, spans, "heat", "°F") == pytest.approx(0.1)
    assert mod.degrees_per_minute(rows, spans, "cool", "°F") is None
    # A run under five minutes says nothing.
    short = [heat(mod, 0, 67, "heating"), heat(mod, 200, 69)]
    assert mod.degrees_per_minute(short, mod.run_spans(short, 0, 300), "heat", "°F") is None


def test_the_eta_is_in_steps_of_five_minutes(mod):
    assert mod.eta_minutes(2, 0.1) == 20
    assert mod.eta_minutes(2, 0.09) == 25
    assert mod.eta_minutes(0.2, 0.1) == 5
    assert mod.eta_minutes(2, None) is None
    assert mod.eta_minutes(0, 0.1) is None
    assert mod.eta_minutes(30, 0.1) is None


def test_now_says_how_long_to_the_set_point(mod):
    now = mod.now_dict(heat(mod, 0, 66, "heating"), lambda kind: 0.1 if kind == "heat" else None, 33.4)
    assert now == {
        "t": 66, "lo": 68, "hi": 77, "mode": "heat_cool", "action": "heat",
        "eta_min": 20, "to": 68, "out": 33.4, "hum": 30,
    }
    # At the set point, idle, or with no rate: no answer.
    assert mod.now_dict(heat(mod, 0, 68, "heating"), lambda kind: 0.1, None)["eta_min"] is None
    assert mod.now_dict(heat(mod, 0, 66), lambda kind: 0.1, None)["to"] is None
    assert mod.now_dict(heat(mod, 0, 66, "heating"), lambda kind: None, None)["to"] is None
    cool = mod.now_dict(heat(mod, 0, 79, "cooling"), lambda kind: 0.05, None)
    assert (cool["to"], cool["eta_min"]) == (77, 40)


def test_the_chart_has_one_value_a_point(mod):
    now = 100_000.0
    step, steps = mod.RANGES["h6"]
    start = now - step * steps
    rows = [heat(mod, start - 50, 67, "heating"), heat(mod, start + 900, 68), heat(mod, now, 68.04)]
    chart = mod.chart_dict("h6", rows, [(start + 300, 33.26)], now, "°F")
    assert (chart["range"], chart["start"], chart["step"]) == ("h6", int(start), 300)
    assert len(chart["t"]) == len(chart["lo"]) == len(chart["out"]) == steps + 1
    assert chart["t"][:4] == [67, 67, 67, 68] and chart["t"][-1] == 68
    assert chart["out"][:3] == [None, 33.3, 33.3]
    assert chart["runs"] == [[int(start), int(start + 900), "heat"]]
    assert (chart["heated_s"], chart["cooled_s"]) == (900, 0)
    # 67 against 68 misses for the first three points.
    assert chart["held"] == round((steps + 1 - 3) / (steps + 1) * 100)


def test_the_units(mod):
    assert mod.convert_temp(2.4, "°C", "°F") == pytest.approx(36.32)
    assert mod.convert_temp(50, "°F", "°C") == pytest.approx(10)
    assert mod.convert_temp(50, None, "°F") == 50
    assert mod.tidy(68.04) == 68 and isinstance(mod.tidy(68.04), int)
    assert mod.tidy(67.46) == 67.5
    assert mod.number(True) is None and mod.number("7") == 7 and mod.number("nan") is None


def test_the_homes_own_weather_comes_first(mod):
    ids = ["weather.pirateweather", "weather.tomorrow_io", "sensor.x", "weather.home_2", "weather.forecast_home"]
    assert mod.weather_order(ids) == [
        "weather.forecast_home", "weather.home_2", "weather.pirateweather", "weather.tomorrow_io",
    ]


def door(entity_id, name, device=None, device_class="door", **more):
    return {
        "entity_id": entity_id, "name": name, "device_class": device_class, "device_id": device,
        "device_name": more.get("device_name"), "disabled": more.get("disabled", False),
        "hidden": more.get("hidden", False),
    }


ROWS = [
    door("binary_sensor.door_two_contact", "Door Two", "d2"),
    door("binary_sensor.refrigerator_door", "Refrigerator Door", "fridge"),
    *[door(f"binary_sensor.car_{part}", f"Car {part}", "car") for part in ("trunk", "hood", "left")],
    door("binary_sensor.window", "Window", "w1", device_class="window"),
    door("binary_sensor.garage", "Garage", "g1", device_class="garage_door"),
    door("binary_sensor.old", "Old", "o1", disabled=True),
    door("binary_sensor.hidden", "Hidden", "h1", hidden=True),
    door("binary_sensor.motion", "Motion", "m1", device_class="motion"),
]


def test_the_rule_watches_house_doors_and_windows(mod):
    doors = mod.door_list(ROWS)
    watched = [item["entity_id"] for item in doors if item["on"]]
    assert watched == ["binary_sensor.door_two_contact", "binary_sensor.window"]
    listed = {item["entity_id"] for item in doors}
    # A disabled sensor and one that is no door are not listed at all.
    assert "binary_sensor.old" not in listed and "binary_sensor.motion" not in listed
    assert {"binary_sensor.garage", "binary_sensor.car_trunk", "binary_sensor.hidden"} <= listed


def test_a_persons_choice_stands_over_the_rule(mod):
    doors = mod.door_list(ROWS, skip=["binary_sensor.window"], add=["binary_sensor.garage"])
    assert [item["entity_id"] for item in doors if item["on"]] == [
        "binary_sensor.door_two_contact", "binary_sensor.garage",
    ]
    assert mod.choice_after([], [], "d", on=False, by_rule=True) == (["d"], [])
    assert mod.choice_after(["d"], [], "d", on=True, by_rule=True) == ([], [])
    assert mod.choice_after([], [], "g", on=True, by_rule=False) == ([], ["g"])
    assert mod.choice_after([], ["g"], "g", on=False, by_rule=False) == ([], [])


def test_the_door_open_longest_counts_after_two_minutes(mod):
    doors = mod.door_list(ROWS)
    states = {
        "binary_sensor.door_two_contact": ("on", 1000.0),
        "binary_sensor.window": ("on", 1300.0),
        "binary_sensor.car_trunk": ("on", 0.0),
    }
    assert mod.open_door(doors, states.get, 1360.0) == {
        "entity_id": "binary_sensor.door_two_contact", "name": "Door Two", "open_s": 360,
    }
    # Open for under two minutes is somebody walking through.
    assert mod.open_door(doors, states.get, 1100.0) is None
    assert mod.open_door(doors, states.get, 1100.0, least=0)["open_s"] == 100
    assert mod.open_door(doors, {"binary_sensor.window": ("off", 0.0)}.get, 9999.0) is None


def test_what_ends_a_pause(mod):
    pause = {"door": "binary_sensor.door_two_contact", "back": "heat_cool", "armed": False}
    room = {"current_temperature": 64}
    assert mod.pause_ends(pause, pause["door"], "off", {}, "°F") == "resume"
    assert mod.pause_ends(pause, pause["door"], "on", {}, "°F") is None
    assert mod.pause_ends(pause, pause["door"], "unavailable", {}, "°F") is None
    # A late report of the old mode, before the thermostat went off, is no hand.
    assert mod.pause_ends(pause, "climate.x", "heat_cool", room, "°F") is None
    assert mod.pause_ends(pause, "climate.x", "off", room, "°F") == "armed"
    armed = {**pause, "armed": True}
    assert mod.pause_ends(armed, "climate.x", "off", room, "°F") is None
    assert mod.pause_ends(armed, "climate.x", "heat", room, "°F") == "forget"
    assert mod.pause_ends(armed, "climate.x", "unavailable", room, "°F") is None
    # Too cold: the heat comes back with the door still open.
    assert mod.pause_ends(armed, "climate.x", "off", {"current_temperature": 49}, "°F") == "resume"
    assert mod.pause_ends(armed, "climate.x", "off", {"current_temperature": 9.5}, "°C") == "resume"
