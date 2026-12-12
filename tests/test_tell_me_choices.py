"""The Tell me when table and choice builder (``tell_me_choices.py``).

``tests/fixtures-tell-me-when/`` is a copy of the app's
``WristAssistantTests/Fixtures/tell-me-when`` (``scripts/sync-complication-
fixtures.sh`` there). ``presets.json`` is the table and ``cases.json`` holds
entities with the exact choices the builder gives them, the push words for
each choice, the domains that get a Tell me tab, and how values and times are
written. The app decodes the same cases, so the two sides cannot read the
table differently without a named case failing here or there.

Also covered: the caps equal the module's constants, the runtime copy
``tell_me_presets.json`` is byte-identical to the fixture, every choice in
the table is well formed and short enough, every preset is reached by some
case, and the subscribe-time value check of ``choice_with_value``.

The module is pure, so it loads straight from its file with no Home
Assistant stubs.
"""

from __future__ import annotations

import importlib.util
import json
import math
from pathlib import Path
from typing import Any

import pytest

_ROOT = Path(__file__).resolve().parents[1]
_PKG_DIR = _ROOT / "custom_components" / "wrist_assistant"
_FIXTURES = Path(__file__).resolve().parent / "fixtures-tell-me-when"
_RUNTIME = _PKG_DIR / "tell_me_presets.json"


def _load_module():
    spec = importlib.util.spec_from_file_location(
        "wa_tell_me_choices_test", _PKG_DIR / "tell_me_choices.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


tmc = _load_module()
TABLE = tmc.load_table(_FIXTURES / "presets.json")
CASES_FILE = json.loads((_FIXTURES / "cases.json").read_text(encoding="utf-8"))
CASES = CASES_FILE["cases"]

REQUIRED_KEYS = ("id", "kind", "params", "label", "short", "short_detail", "title", "body", "level", "repeat")
OPTIONAL_KEYS = (
    "for_s",
    "cooldown_s",
    "value",
    "adjust",
    "action",
    "action_target",
    "watch",
    "options_from",
    "unit",
    "unit_attribute",
)
WORD_KEYS = ("label", "short", "short_detail", "title", "body")


def _all_choices() -> list[tuple[str, dict[str, Any]]]:
    found = [("battery", TABLE["battery"]), ("offline", TABLE["offline"])]
    for index, preset in enumerate(TABLE["presets"]):
        where = f"presets[{index}] {json.dumps(preset['match'], ensure_ascii=False)}"
        found += [(where, choice) for choice in preset["choices"]]
    return found


def _related(case: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in (case.get("related") or {}).items() if value}


# ---------------------------------------------------------------------------
# The files


def test_runtime_table_is_the_fixture_byte_for_byte() -> None:
    assert _RUNTIME.read_bytes() == (_FIXTURES / "presets.json").read_bytes(), (
        "custom_components/wrist_assistant/tell_me_presets.json differs from "
        "tests/fixtures-tell-me-when/presets.json; copy the app's presets.json over both"
    )


def test_limits_are_the_module_constants() -> None:
    assert TABLE["limits"] == {
        "per_user": tmc.PER_USER,
        "per_home": tmc.PER_HOME,
        "per_tile": tmc.PER_TILE,
        "max_choices": tmc.MAX_CHOICES,
        "min_gap_s": tmc.MIN_GAP_S,
        "user_per_hour": tmc.USER_PER_HOUR,
        "home_per_hour": tmc.HOME_PER_HOUR,
    }


def test_there_are_enough_cases() -> None:
    assert CASES_FILE["version"] == 1
    assert len(CASES) >= 40
    names = [case["name"] for case in CASES]
    assert len(names) == len(set(names)), "case names repeat"


def test_load_table_refuses_another_version(tmp_path: Path) -> None:
    path = tmp_path / "presets.json"
    path.write_text(json.dumps({"version": 2, "presets": []}))
    with pytest.raises(ValueError):
        tmc.load_table(path)


# ---------------------------------------------------------------------------
# The table itself


@pytest.mark.parametrize(("where", "choice"), _all_choices(), ids=lambda v: v if isinstance(v, str) else v["id"])
def test_every_choice_is_well_formed(where: str, choice: dict[str, Any]) -> None:
    for key in REQUIRED_KEYS:
        assert key in choice, f"{where} {choice.get('id')}: no {key}"
    unknown = set(choice) - set(REQUIRED_KEYS) - set(OPTIONAL_KEYS)
    assert not unknown, f"{where} {choice['id']}: unknown keys {unknown}"
    assert choice["kind"] in tmc.KINDS
    assert choice["level"] in tmc.LEVELS
    assert choice["repeat"] in tmc.REPEATS
    assert set(choice["params"]) <= set(tmc._PARAM_DEFAULTS[choice["kind"]]), (
        f"{where} {choice['id']}: params {choice['params']} not of kind {choice['kind']}"
    )
    assert 0 <= choice.get("for_s", 0) <= tmc.MAX_FOR_S
    assert choice.get("cooldown_s", 0) >= 0
    if choice["kind"] == "changed" or choice["kind"] == "bus_event":
        assert choice.get("for_s", 0) == 0, "a changed or bus event choice fires at once"
    if "action" in choice:
        assert choice["action"] in TABLE["actions"], f"{where} {choice['id']}: unknown action"
    assert choice.get("action_target", "self") in tmc.ACTION_TARGETS
    assert choice.get("watch", "self") in tmc.WATCHES
    for key in WORD_KEYS:
        words = choice[key]
        assert isinstance(words, str) and words.strip(), f"{where} {choice['id']}: empty {key}"
        assert len(words) <= tmc.MAX_WORDS, f"{where} {choice['id']}: {key} over {tmc.MAX_WORDS}"
        assert "!" not in words, f"{where} {choice['id']}: no exclamation marks"
        assert words == words.strip()
    if choice["kind"] in ("above", "below"):
        assert "value" in choice, f"{where} {choice['id']}: a threshold needs a value"


def test_choice_ids_never_repeat_inside_a_preset() -> None:
    for preset in TABLE["presets"]:
        ids = [choice["id"] for choice in preset["choices"]]
        assert len(ids) == len(set(ids)), f"{preset['match']}: ids repeat"
        # The two added after a preset's own choices keep their ids free.
        assert not {"battery", "offline"} & set(ids), preset["match"]


def test_every_preset_holds_no_more_than_max_choices() -> None:
    for preset in TABLE["presets"]:
        assert len(preset["choices"]) <= tmc.MAX_CHOICES, preset["match"]


def test_actions_are_well_formed() -> None:
    assert set(TABLE["actions"]) == {"close", "lock", "turn_off"}
    for key, action in TABLE["actions"].items():
        assert action["domains"], key
        assert "{action_name}" in action["label"], key


def test_skip_domains_have_no_preset() -> None:
    preset_domains = {preset["match"]["domain"] for preset in TABLE["presets"]}
    assert not preset_domains & set(TABLE["skip_domains"])


def test_every_preset_is_reached_by_a_case() -> None:
    reached = set()
    for case in CASES:
        preset = tmc.preset_for(TABLE, case["entity"])
        if preset is not None:
            reached.add(id(preset))
    missing = [preset["match"] for preset in TABLE["presets"] if id(preset) not in reached]
    assert not missing, f"no case reaches {missing}"


# ---------------------------------------------------------------------------
# The cases


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
def test_case_choices(case: dict[str, Any]) -> None:
    got = tmc.build_choices(TABLE, case["entity"], _related(case))
    assert got == case["expect"]
    assert len(got) <= TABLE["limits"]["max_choices"]


@pytest.mark.parametrize("case", CASES, ids=[case["name"] for case in CASES])
def test_case_words(case: dict[str, Any]) -> None:
    by_id = {choice["id"]: choice for choice in case["expect"]}
    for words in case["words"]:
        choice = by_id[words["choice"]]
        assert tmc.fill_words(choice["title"], words["vars"]) == words["title"]
        assert tmc.fill_words(choice["body"], words["vars"]) == words["body"]
        assert "{" not in words["title"] + words["body"]


@pytest.mark.parametrize("item", CASES_FILE["offers"], ids=lambda item: item["domain"] or "(empty)")
def test_offers(item: dict[str, Any]) -> None:
    assert tmc.offers(TABLE, item["domain"]) is item["offers"]


def test_offers_cover_the_table() -> None:
    listed = {item["domain"] for item in CASES_FILE["offers"]}
    domains = {preset["match"]["domain"] for preset in TABLE["presets"]}
    assert domains | set(TABLE["skip_domains"]) <= listed
    case_domains = {tmc.domain_of(case["entity"]["entity_id"]) for case in CASES}
    assert domains <= case_domains, f"no case for {domains - case_domains}"


@pytest.mark.parametrize("item", CASES_FILE["formats"], ids=lambda item: f"{item['value']}{item['unit']}")
def test_formats(item: dict[str, Any]) -> None:
    assert tmc.format_value(item["value"], item["unit"]) == item["text"]


@pytest.mark.parametrize("item", CASES_FILE["durations"], ids=lambda item: str(item["seconds"]))
def test_durations(item: dict[str, Any]) -> None:
    assert tmc.format_for(item["seconds"]) == item["text"]


# ---------------------------------------------------------------------------
# Rules the cases rely on, said once more by hand


def _entity(entity_id: str, state: str, **attributes: Any) -> dict[str, Any]:
    return {"entity_id": entity_id, "state": state, "attributes": attributes}


FREEZER = _entity(
    "sensor.freezer", "-18", device_class="temperature", unit_of_measurement="°C", friendly_name="Freezer"
)
WASHER_STATE = _entity(
    "sensor.washer_state", "washing", device_class="enum", friendly_name="Washer",
    options=["idle", "washing", "spinning", "finished"],
)
LOCK = _entity("lock.front_door", "locked", friendly_name="Front Door")
BATTERY = _entity(
    "sensor.front_door_battery", "60", device_class="battery", unit_of_measurement="%",
    friendly_name="Front Door Battery",
)


def test_a_battery_tile_gets_no_sibling_battery() -> None:
    tile = dict(BATTERY, entity_id="sensor.phone_battery")
    ids = [choice["id"] for choice in tmc.build_choices(TABLE, tile, {"battery": BATTERY})]
    assert "battery" not in ids


def test_the_list_is_cut_and_offline_only_takes_room() -> None:
    ids = [choice["id"] for choice in tmc.build_choices(TABLE, LOCK, {"battery": BATTERY})]
    assert ids == ["unlocked", "unlocked_10", "jammed", "battery"]
    ids = [choice["id"] for choice in tmc.build_choices(TABLE, LOCK)]
    assert ids == ["unlocked", "unlocked_10", "jammed", "offline"]


def test_a_value_is_checked_and_rounded_to_its_step() -> None:
    choice = tmc.choice_with_value(TABLE, FREEZER, None, "warmer", -12.4)
    assert choice["value"] == -12
    assert choice["label"] == "Warmer than -12°"
    assert choice["short"] == "-12°"
    assert choice["params"]["hysteresis"] == 1
    assert tmc.choice_with_value(TABLE, FREEZER, None, "warmer", 5)["value"] == 5
    assert tmc.choice_with_value(TABLE, FREEZER, None, "warmer")["value"] == -10
    # Sent back as it was offered.
    assert tmc.choice_with_value(TABLE, FREEZER, None, "warmer", -10)["value"] == -10


@pytest.mark.parametrize("value", [6, -31, True, False, math.nan, math.inf, "-12", [1], {"v": 1}])
def test_a_bad_value_is_invalid(value: Any) -> None:
    with pytest.raises(tmc.ChoiceError) as caught:
        tmc.choice_with_value(TABLE, FREEZER, None, "warmer", value)
    assert caught.value.code == "invalid"


def test_a_choice_not_offered_is_no_choice() -> None:
    with pytest.raises(tmc.ChoiceError) as caught:
        tmc.choice_with_value(TABLE, FREEZER, None, "opens")
    assert caught.value.code == "no_choice"
    # A sibling battery that is not there is not offered either.
    with pytest.raises(tmc.ChoiceError) as caught:
        tmc.choice_with_value(TABLE, LOCK, None, "battery", 20)
    assert caught.value.code == "no_choice"


def test_a_sibling_battery_takes_its_own_range() -> None:
    choice = tmc.choice_with_value(TABLE, LOCK, {"battery": BATTERY}, "battery", 22)
    assert choice["value"] == 20
    assert choice["label"] == "Battery under 20%"
    assert choice["watch"] == "sensor.front_door_battery"


def test_a_choice_with_no_range_takes_no_other_value() -> None:
    garage = _entity("cover.garage", "closed", device_class="garage", friendly_name="Garage")
    assert tmc.choice_with_value(TABLE, garage, None, "opens")["value"] is None
    with pytest.raises(tmc.ChoiceError) as caught:
        tmc.choice_with_value(TABLE, garage, None, "opens", 3)
    assert caught.value.code == "invalid"


def test_a_becomes_choice_takes_one_of_its_options() -> None:
    choice = tmc.choice_with_value(TABLE, WASHER_STATE, None, "becomes", "finished")
    assert choice["value"] == "finished"
    assert choice["params"]["to"] == ["finished"]
    assert choice["label"] == "Becomes Finished"
    for value in ("done", 3, ["finished"]):
        with pytest.raises(tmc.ChoiceError):
            tmc.choice_with_value(TABLE, WASHER_STATE, None, "becomes", value)


def test_choice_view_sends_only_what_a_device_draws() -> None:
    garage = _entity("cover.garage", "closed", device_class="garage", friendly_name="Garage")
    view = tmc.choice_view(tmc.build_choices(TABLE, garage)[1])
    assert view == {
        "id": "left_open_10",
        "kind": "state",
        "label": "Open for 10 min",
        "short": "10 min",
        "short_detail": "still open",
        "repeat": "every",
        "level": "time-sensitive",
        "action_label": "Close Garage",
    }
    view = tmc.choice_view(tmc.build_choices(TABLE, FREEZER)[0])
    assert view["value"] == -10 and view["unit"] == "°C"
    assert view["adjust"] == {"min": -30, "max": 5, "step": 1}
    view = tmc.choice_view(tmc.build_choices(TABLE, WASHER_STATE)[0])
    assert view["options"] == ["idle", "washing", "spinning", "finished"]
    assert view["value"] == "spinning"


def test_word_vars_read_the_live_states() -> None:
    choice = tmc.build_choices(TABLE, LOCK, {"battery": BATTERY})[3]
    low = dict(BATTERY, state="12")
    words = tmc.word_vars(choice, LOCK, low)
    assert words["name"] == "Front Door"
    assert words["now"] == "12%"
    assert words["value"] == "15%"
    assert words["related"] == "Front Door Battery"
    assert tmc.fill_words(choice["title"], words) == "Front Door battery is low"
    assert tmc.fill_words(choice["body"], words) == "At 12%, under 15%."


def test_fill_words_leaves_no_hole() -> None:
    assert tmc.fill_words("{name}", {}) == ""
    assert tmc.fill_words("At {now} now.", {"now": None}) == "At now."
    assert tmc.fill_words("{name} is {state}", {"name": "Hall", "state": "Open"}) == "Hall is Open"
    assert tmc.fill_words(None, {"name": "x"}) == ""


def test_format_edges() -> None:
    assert tmc.format_for(None) == "0 s"
    assert tmc.format_for(-5) == "0 s"
    assert tmc.format_for(3725) == "1 hr 2 min"
    assert tmc.format_value(None, "W") == ""
    assert tmc.format_value(True, "W") == ""
    assert tmc.format_value(0.1 + 0.2, "kW") == "0.3 kW"
    assert tmc.reading("nan") is None
    assert tmc.reading("inf") is None
    assert tmc.reading(True) is None
    assert tmc.reading(" 21.5 ") == 21.5
