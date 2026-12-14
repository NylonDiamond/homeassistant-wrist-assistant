"""The vacuum view's pure rules (vacuum_view.py): rooms by area, where the
robot is, its parts and their reset buttons, its map picture and a clean's
progress. The entities are those of a real Eufy S1 Pro and a Roborock."""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

# Loaded by path, without Home Assistant: the rules here are pure.
_MODULE = Path(__file__).resolve().parent.parent / "custom_components" / "wrist_assistant" / "vacuum_view.py"
_spec = importlib.util.spec_from_file_location("wa_vacuum_view_under_test", _MODULE)
_mod = importlib.util.module_from_spec(_spec)
sys.modules[_spec.name] = _mod
_spec.loader.exec_module(_mod)

DONE_AFTER_S = _mod.DONE_AFTER_S
START_GRACE_S = _mod.START_GRACE_S
Run = _mod.Run
area_of_segment = _mod.area_of_segment
build_parts = _mod.build_parts
clean_mapping = _mod.clean_mapping
map_entity = _mod.map_entity
part_name = _mod.part_name
rooms_of = _mod.rooms_of
segment_of = _mod.segment_of
total_of = _mod.total_of

MAPPING = {"fireplace": ["0"], "kitchen": ["2"], "stairs": ["3", "4"]}
AREAS = {"fireplace": "Fireplace", "kitchen": "Kitchen", "stairs": "Stairs"}


def entry(entity_id: str, name: str, disabled: bool = False) -> dict:
    return {"entity_id": entity_id, "name": name, "disabled": disabled}


def states(table: dict):
    def state_of(entity_id: str):
        found = table.get(entity_id)
        if found is None:
            return None
        return (str(found[0]), found[1])

    return state_of


EUFY = [
    entry("sensor.down_filter_remaining", "Filter Remaining"),
    entry("sensor.down_rolling_brush_remaining", "Rolling Brush Remaining"),
    entry("sensor.down_side_brush_remaining", "Side Brush Remaining"),
    entry("sensor.down_sensor_remaining", "Sensor Remaining"),
    entry("sensor.down_mopping_cloth_remaining", "Mopping Cloth Remaining"),
    entry("sensor.down_battery", "Battery"),
    entry("sensor.down_cleaning_time", "Cleaning Time"),
    entry("sensor.down_total_cleaning_time", "Total Cleaning Time"),
    entry("sensor.down_total_cleaning_count", "Total Cleaning Count"),
    entry("sensor.down_current_room", "Current Room"),
    entry("button.down_reset_filter", "Reset Filter"),
    entry("button.down_reset_rolling_brush", "Reset Rolling Brush"),
    entry("button.down_reset_side_brush", "Reset Side Brush"),
    entry("button.down_reset_sensors", "Reset Sensors"),
    entry("button.down_reset_cleaning_tray", "Reset Cleaning Tray"),
    entry("button.down_reset_mopping_cloth", "Reset Mopping Cloth"),
    entry("camera.down_camera", "Camera"),
    entry("camera.down_map", "Map"),
]
EUFY_STATES = states(
    {
        "sensor.down_filter_remaining": (0, {"unit_of_measurement": "h", "total_life_hours": 60}),
        "sensor.down_rolling_brush_remaining": (94, {"unit_of_measurement": "h", "total_life_hours": 180}),
        "sensor.down_side_brush_remaining": (94, {"unit_of_measurement": "h", "total_life_hours": 180}),
        "sensor.down_sensor_remaining": (252, {"unit_of_measurement": "h", "total_life_hours": 360}),
        "sensor.down_mopping_cloth_remaining": (37, {"unit_of_measurement": "h", "total_life_hours": 60}),
        "sensor.down_battery": (100, {"unit_of_measurement": "%", "device_class": "battery"}),
        "sensor.down_cleaning_time": (12, {"unit_of_measurement": "min"}),
        "sensor.down_total_cleaning_time": (88.6833, {"unit_of_measurement": "h"}),
        "sensor.down_total_cleaning_count": (111, {}),
    }
)


def test_the_mapping_keeps_only_areas_with_segments() -> None:
    assert clean_mapping({"a": ["1", 2], "b": [], "c": "x", 5: ["1"]}) == {"a": ["1", "2"]}
    assert clean_mapping(None) == {}


def test_rooms_are_the_matched_areas_by_name() -> None:
    rooms = rooms_of(MAPPING, AREAS.get)
    assert rooms == [
        {"id": "fireplace", "name": "Fireplace"},
        {"id": "kitchen", "name": "Kitchen"},
        {"id": "stairs", "name": "Stairs"},
    ]


def test_an_area_home_assistant_no_longer_has_is_left_out() -> None:
    assert rooms_of({"gone": ["1"], "kitchen": ["2"]}, AREAS.get) == [{"id": "kitchen", "name": "Kitchen"}]


def test_a_segment_reads_as_its_area() -> None:
    assert area_of_segment(MAPPING, "4") == "stairs"
    assert area_of_segment(MAPPING, "9") is None
    assert area_of_segment(MAPPING, None) is None


def test_the_current_room_is_read_by_its_id_then_by_its_name() -> None:
    segments = [{"id": "0", "name": "Study"}, {"id": "2", "name": "Kitchen"}]
    assert segment_of("Study", {"room_id": 0}, segments) == "0"
    assert segment_of("kitchen", {}, segments) == "2"
    assert segment_of("unknown", {}, segments) is None
    assert segment_of("Hall", {}, segments) is None
    # Two rooms with one name: the name says nothing.
    assert segment_of("Room", {}, [{"id": "1", "name": "Room"}, {"id": "2", "name": "Room"}]) is None


def test_a_part_name_drops_the_counting_words() -> None:
    assert part_name("Rolling Brush Remaining") == "Rolling brush"
    assert part_name("Main brush time left") == "Main brush"
    assert part_name("Filter lifespan") == "Filter"
    assert part_name("Remaining") == "Remaining"


def test_eufy_parts_come_lowest_first_with_their_reset_buttons() -> None:
    parts = build_parts(EUFY, EUFY_STATES)
    assert [part["name"] for part in parts] == ["Filter", "Rolling brush", "Side brush", "Mopping cloth", "Sensor"]
    filter_part = parts[0]
    assert filter_part == {
        "id": "sensor.down_filter_remaining",
        "name": "Filter",
        "hours": 0,
        "percent": 0,
        "low": True,
        "button": "button.down_reset_filter",
    }
    by_name = {part["name"]: part for part in parts}
    assert by_name["Sensor"]["button"] == "button.down_reset_sensors"
    assert by_name["Mopping cloth"]["button"] == "button.down_reset_mopping_cloth"
    assert by_name["Rolling brush"]["percent"] == 52
    assert not by_name["Rolling brush"]["low"]


def test_the_battery_and_the_cleaning_time_are_no_parts() -> None:
    ids = {part["id"] for part in build_parts(EUFY, EUFY_STATES)}
    assert "sensor.down_battery" not in ids
    assert "sensor.down_cleaning_time" not in ids
    assert "sensor.down_total_cleaning_time" not in ids


def test_roborock_parts_in_seconds_and_a_longer_button_name() -> None:
    entries = [
        entry("sensor.s7_main_brush_time_left", "Main brush time left"),
        entry("sensor.s7_filter_time_left", "Filter time left"),
        entry("button.s7_reset_main_brush_consumable", "Reset main brush consumable"),
        entry("button.s7_reset_air_filter_consumable", "Reset air filter consumable"),
    ]
    table = states(
        {
            "sensor.s7_main_brush_time_left": (36000, {"unit_of_measurement": "s"}),
            "sensor.s7_filter_time_left": (720000, {"unit_of_measurement": "s"}),
        }
    )
    parts = build_parts(entries, table)
    assert [(part["name"], part["hours"], part["low"]) for part in parts] == [
        ("Main brush", 10, True),
        ("Filter", 200, False),
    ]
    assert parts[0]["button"] == "button.s7_reset_main_brush_consumable"
    assert parts[1]["button"] == "button.s7_reset_air_filter_consumable"
    assert "percent" not in parts[0]


def test_a_percent_part_and_a_part_with_no_button() -> None:
    entries = [entry("sensor.deebot_filter_lifespan", "Filter lifespan")]
    parts = build_parts(entries, states({"sensor.deebot_filter_lifespan": (24, {"unit_of_measurement": "%"})}))
    assert parts == [
        {"id": "sensor.deebot_filter_lifespan", "name": "Filter", "percent": 24, "low": True, "button": None}
    ]


def test_a_disabled_or_unreadable_part_is_left_out() -> None:
    entries = [
        entry("sensor.a_filter_remaining", "Filter Remaining", disabled=True),
        entry("sensor.a_brush_remaining", "Brush Remaining"),
    ]
    assert build_parts(entries, states({"sensor.a_brush_remaining": ("unknown", {"unit_of_measurement": "h"})})) == []


def test_the_map_is_an_image_or_a_camera_named_map() -> None:
    assert map_entity(EUFY) == "camera.down_map"
    assert map_entity([entry("camera.down_camera", "Camera")]) is None
    assert map_entity([entry("image.s7_downstairs", "Downstairs"), entry("camera.s7_map", "Map")]) == "image.s7_downstairs"
    assert map_entity([entry("image.s7_downstairs", "Downstairs", disabled=True)]) is None


def test_the_totals_come_from_the_total_sensors() -> None:
    assert total_of(EUFY, EUFY_STATES) == {"hours": 88.7, "cleans": 111}
    assert total_of([], EUFY_STATES) == {}


def test_a_room_is_done_after_the_robot_cleaned_in_it_and_left() -> None:
    run = Run(["fireplace", "kitchen"], now=0)
    run.note("fireplace", cleaning=True, now=10)
    assert run.done() == []
    run.note("kitchen", cleaning=True, now=10 + DONE_AFTER_S)
    assert run.done() == ["fireplace"]
    assert run.view() == {"areas": ["fireplace", "kitchen"], "done": ["fireplace"]}


def test_a_room_only_crossed_is_not_done() -> None:
    run = Run(["fireplace", "kitchen"], now=0)
    run.note("kitchen", cleaning=True, now=0)
    run.note("fireplace", cleaning=True, now=20)
    assert run.done() == []


def test_time_on_the_dock_before_cleaning_does_not_count() -> None:
    run = Run(["fireplace", "kitchen"], now=0)
    run.note("fireplace", cleaning=False, now=0)
    run.note("kitchen", cleaning=True, now=DONE_AFTER_S * 2)
    assert run.done() == []


def test_a_clean_ends_when_the_robot_stops_after_it_cleaned() -> None:
    run = Run(["kitchen"], now=0)
    assert not run.ended("docked", now=30)
    run.note("kitchen", cleaning=True, now=40)
    assert not run.ended("cleaning", now=50)
    assert not run.ended("paused", now=60)
    assert run.ended("returning", now=70)
    assert run.ended("docked", now=80)


def test_a_clean_that_never_began_is_forgotten() -> None:
    run = Run(["kitchen"], now=0)
    assert not run.ended("docked", now=START_GRACE_S)
    assert run.ended("docked", now=START_GRACE_S + 1)
