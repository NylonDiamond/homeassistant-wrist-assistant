"""Unit tests for the Activity tab's rows (``activity.py``).

The module's pure part needs nothing from Home Assistant, so it is loaded on
its own. Covered: each cause the logbook can give (an automation, a script, a
person through a HouseLit iPhone or watch, a person elsewhere, a system user,
a Timer, another entity, an action with no user, an outside integration, the
device itself), a lock's ``changed_by`` on the newest row, message rows,
order and the cap, the automations the rows name, and the context notes
(marks within the slack, pruning after a day, the cap on contexts).
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "activity.py"
NOW = 1_800_000_000.0


@pytest.fixture(scope="module")
def act():
    spec = importlib.util.spec_from_file_location("wa_activity_test", _PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules["wa_activity_test"] = module
    spec.loader.exec_module(module)
    yield module
    sys.modules.pop("wa_activity_test", None)


PEOPLE = {"u1": ("Jesse", False), "u2": ("Chen", False), "sys": ("Home Assistant Cloud", True)}
DEVICES = {"phone1": "iphone", "watch1": "watch"}


def rows(act, entries, marks=None, **kw):
    marks = marks or {}

    def source_at(entity_id, when):
        return marks.get((entity_id, when))

    return act.build_rows(
        entries,
        entity_id=kw.pop("entity_id", "light.dining"),
        source_at=source_at,
        device_via=DEVICES.get,
        person_name=PEOPLE.get,
        **kw,
    )


def one(act, entry, **kw):
    entry = {"entity_id": "light.dining", "when": NOW, "state": "on", **entry}
    return rows(act, [entry], **kw)[0]["by"]


def test_an_automation_did_it(act):
    by = one(
        act,
        {
            "context_event_type": "automation_triggered",
            "context_domain": "automation",
            "context_entity_id": "automation.hallway_motion",
            "context_name": "Hallway motion",
            "context_user_id": "u1",
        },
    )
    assert by == {"kind": "automation", "entity_id": "automation.hallway_motion", "name": "Hallway motion"}


def test_a_script_did_it(act):
    by = one(
        act,
        {
            "context_event_type": "script_started",
            "context_domain": "script",
            "context_entity_id": "script.goodnight",
            "context_entity_id_name": "Goodnight",
        },
    )
    assert by == {"kind": "script", "entity_id": "script.goodnight", "name": "Goodnight"}


def test_a_person_on_a_houselit_iphone(act):
    by = one(act, {"context_user_id": "u1"}, marks={("light.dining", NOW): "phone1"})
    assert by == {"kind": "person", "name": "Jesse", "via": "iphone"}


def test_a_person_on_a_houselit_watch(act):
    by = one(act, {"context_user_id": "u2"}, marks={("light.dining", NOW): "watch1"})
    assert by == {"kind": "person", "name": "Chen", "via": "watch"}


def test_a_person_elsewhere_has_no_device(act):
    assert one(act, {"context_user_id": "u1"}) == {"kind": "person", "name": "Jesse"}


def test_a_houselit_device_with_no_user_still_says_the_device(act):
    assert one(act, {}, marks={("light.dining", NOW): "phone1"}) == {"kind": "person", "via": "iphone"}


def test_a_gone_user_is_a_person_with_no_name(act):
    assert one(act, {"context_user_id": "gone"}) == {"kind": "person"}


def test_a_system_user_is_an_integration(act):
    assert one(act, {"context_user_id": "sys"}) == {"kind": "integration", "name": "Home Assistant Cloud"}


def test_a_timer_did_it(act):
    by = one(act, {"context_user_id": "u1"}, marks={("light.dining", NOW): "timer"})
    assert by == {"kind": "timer"}


def test_another_entity_set_it_off(act):
    by = one(
        act,
        {
            "context_entity_id": "switch.wall",
            "context_entity_id_name": "Wall switch",
            "context_state": "on",
        },
    )
    assert by == {"kind": "entity", "entity_id": "switch.wall", "name": "Wall switch"}


def test_an_action_with_no_user(act):
    by = one(act, {"context_event_type": "call_service", "context_domain": "light", "context_service": "turn_on"})
    assert by == {"kind": "service", "name": "light.turn_on"}


def test_an_outside_integration(act):
    by = one(act, {"context_event_type": "homekit_state_change", "context_domain": "homekit"})
    assert by == {"kind": "integration", "name": "homekit"}


def test_no_cause_is_the_device_itself(act):
    assert one(act, {}) == {"kind": "device"}


def test_a_lock_names_its_newest_change(act):
    entries = [
        {"entity_id": "lock.front", "when": NOW, "state": "unlocked"},
        {"entity_id": "lock.front", "when": NOW - 60, "state": "locked"},
    ]
    got = rows(act, entries, entity_id="lock.front", changed_by="Keypad, code 3")
    assert got[0]["by"] == {"kind": "device", "name": "Keypad, code 3"}
    assert got[1]["by"] == {"kind": "device"}


def test_changed_by_never_hides_a_known_cause(act):
    entries = [{"entity_id": "lock.front", "when": NOW, "state": "locked", "context_user_id": "u1"}]
    got = rows(act, entries, entity_id="lock.front", changed_by="Keypad")
    assert got[0]["by"] == {"kind": "person", "name": "Jesse"}


def test_messages_rows_order_and_cap(act):
    entries = [
        {"entity_id": "light.dining", "when": NOW - 10, "state": "off"},
        {"entity_id": "light.dining", "when": NOW, "message": "triggered by state of binary_sensor.motion"},
        {"entity_id": "light.dining", "when": NOW - 5},
        {"entity_id": "light.other", "when": NOW - 1, "state": "on"},
        {"entity_id": "light.dining", "when": "2027-01-15T07:59:40+00:00", "state": "on"},
        {"entity_id": "light.dining", "when": None, "state": "on"},
    ]
    got = rows(act, entries)
    assert [r.get("state") or r.get("message") for r in got] == [
        "triggered by state of binary_sensor.motion",
        "off",
        "on",
    ]
    assert rows(act, entries, limit=1)[0]["t"] == NOW


def test_the_automations_the_rows_name(act):
    auto = {"context_event_type": "automation_triggered", "context_domain": "automation"}
    entries = [
        {"entity_id": "light.dining", "when": NOW, "state": "on", **auto, "context_entity_id": "automation.a"},
        {"entity_id": "light.dining", "when": NOW - 1, "state": "off", **auto, "context_entity_id": "automation.b"},
        {"entity_id": "light.dining", "when": NOW - 2, "state": "on", **auto, "context_entity_id": "automation.a"},
    ]
    assert act.automations_in(rows(act, entries)) == ["automation.a", "automation.b"]


def test_contexts_mark_only_their_own_changes(act):
    clock = [NOW]
    notes = act.ActivityContexts(now=lambda: clock[0])
    notes.note_context("c1", "phone1")
    notes.note_change("c1", "light.dining", NOW + 0.2)
    notes.note_change("c2", "light.dining", NOW + 5)
    notes.note_change(None, "light.dining", NOW + 6)
    assert notes.source_at("light.dining", NOW) == "phone1"
    assert notes.source_at("light.dining", NOW + 5) is None
    assert notes.source_at("light.kitchen", NOW) is None


def test_the_nearest_mark_wins(act):
    notes = act.ActivityContexts(now=lambda: NOW)
    notes.note_context("c1", "phone1")
    notes.note_context("c2", "watch1")
    notes.note_change("c1", "light.dining", NOW)
    notes.note_change("c2", "light.dining", NOW + 1.5)
    assert notes.source_at("light.dining", NOW + 1.2) == "watch1"
    assert notes.source_at("light.dining", NOW + 0.3) == "phone1"


def test_contexts_and_marks_go_after_a_day(act):
    clock = [NOW]
    notes = act.ActivityContexts(now=lambda: clock[0])
    notes.note_context("c1", "phone1")
    notes.note_change("c1", "light.dining", NOW)
    clock[0] = NOW + act.CONTEXT_KEEP_SECONDS + 10
    notes.note_context("c2", "phone1")
    assert not notes.knows("c1")
    assert notes.source_at("light.dining", NOW) is None


def test_contexts_are_capped(act):
    notes = act.ActivityContexts(now=lambda: NOW)
    for index in range(act.MAX_CONTEXTS + 5):
        notes.note_context(f"c{index}", "phone1")
    assert not notes.knows("c0")
    assert notes.knows(f"c{act.MAX_CONTEXTS + 4}")


def test_a_device_via_names_the_android_apps(act):
    from types import SimpleNamespace as NS

    assert act.device_via_of(NS(device_kind="iphone", platform=None)) == "iphone"
    assert act.device_via_of(NS(device_kind="iphone", platform="ios")) == "iphone"
    assert act.device_via_of(NS(device_kind="iphone", platform="android")) == "android"
    assert act.device_via_of(NS(device_kind="watch", platform=None)) == "watch"
    assert act.device_via_of(NS(device_kind="watch", platform="wearos")) == "wearos"
    # A platform that does not fit the kind reads as the Apple one.
    assert act.device_via_of(NS(device_kind="watch", platform="android")) == "watch"
    assert act.device_via_of(NS(device_kind="iphone", platform="wearos")) == "iphone"


def test_a_change_from_an_android_phone_names_it(act):
    marks = {("light.dining", NOW): "a1"}
    entry = {"entity_id": "light.dining", "when": NOW, "state": "on", "context_user_id": "u1"}
    got = act.build_rows(
        [entry],
        entity_id="light.dining",
        source_at=lambda e, w: marks.get((e, w)),
        device_via={"a1": "android"}.get,
        person_name=PEOPLE.get,
    )[0]["by"]
    assert got.get("via") == "android"


def test_who_made_a_change_as_a_paused_ad_blocker_asks_it(act):
    from types import SimpleNamespace as NS

    notes = act.ActivityContexts(now=lambda: NOW)
    notes.note_context("ours", act.SOURCE_TIMER)
    notes.note_context("tap", "phone1")

    def by_hand(context_id, user_id=None, parent_id=None):
        return act.is_by_hand(NS(id=context_id, user_id=user_id, parent_id=parent_id), notes.source_of(context_id))

    # A person in Home Assistant, an automation, and a device bound to no user.
    assert by_hand("a", user_id="u1") and by_hand("b", parent_id="run") and by_hand("tap")
    # What an integration reads by itself, and the timer's own call as its user.
    assert not by_hand("poll") and not by_hand("ours", user_id="u1") and not by_hand(None)
    setup = (Path(act.__file__).parent / "__init__.py").read_text()
    assert "by_hand=is_by_hand(event.context, activity_contexts.source_of(event.context.id))," in setup
