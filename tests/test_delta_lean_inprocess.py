"""In-process tests for the lean delta contract and the cleanup beside it.

Uses the coordinator fixture of ``test_delta_coordinator_inprocess.py`` (api.py
over stubbed Home Assistant modules) and pulls the delta view's input helpers
out of ``wa_v2_views.py`` by name.

Covered:

* ``caps_hash`` over the fixed vector, the same hex the watch's own test holds.
* Lean replies: what is left out when the device already holds it, what is
  filled in when it does not, the epoch, and the 410 for a cursor from
  another epoch. A poll without ``lean`` is answered exactly as before.
* ``attrs_full`` on every attribute set sent without a baseline.
* A lean watch's resent entity list keeps the baselines of the entities still
  in it; an older watch's resets them.
* A change that tells a watch nothing (same state, no attribute moved) is
  left out, and a woken poll with nothing else goes back to waiting.
* A woken poll waits WAKE_COALESCE_SECONDS, so a burst is one reply.
* The complication token: any reply carrying a token the watch has not
  applied counts as telling it, and a report still lagging after that is
  told once more.
* A held watch config revision is a confirmed delivery, clearing an
  unreadable report.
* A template that raised still re-renders when its entity changes.
* The first sync is logged once per device.
* The view's input caps and the lean fields it reads.
* The revision floor of the watch config store and the HTTP action library.
"""

from __future__ import annotations

import __future__
import ast
import asyncio
import threading
import time
import types
from datetime import timedelta
from pathlib import Path
from typing import Any

import pytest

from test_delta_coordinator_inprocess import (  # noqa: F401
    _Event,
    _FakeComplicationStore,
    _State,
    _change,
    _device_put,
    _pages_doc,
    _poll,
    _watch_config_store,
    coordinator,
)
from test_http_actions import action, library
from test_http_actions_store import FakeStore, loaded_package, new_store

_VIEWS = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "wa_v2_views.py"

CAPS_VECTOR_HEX = "d7d085b4544fef4a"


def _set(hass, coord, entity_id: str, state: str, attributes: dict | None = None):
    """Write a state with attributes and fire its change."""
    s = _State(entity_id, state, attributes)
    hass.states._by_id[entity_id] = s
    coord._handle_state_changed(_Event(s))
    return s


# ── caps_hash ────────────────────────────────────────────────────────────


def test_caps_hash_matches_the_fixed_vector(coordinator) -> None:
    module, _hass, coord = coordinator
    assert module.capabilities_hash(["gzip", "slim_payloads"]) == CAPS_VECTOR_HEX
    assert module.capabilities_hash(["slim_payloads", "gzip"]) == CAPS_VECTOR_HEX
    # Sorted before hashing: ["b", "a"] hashes "a,b".
    assert module.capabilities_hash(["b", "a"]) == module.capabilities_hash(["a", "b"])
    coord.register_capability("delta_lean")
    assert coord._caps_hash == module.capabilities_hash(coord.capabilities)


# ── lean replies ─────────────────────────────────────────────────────────


def _attach_numbers(coord, *, library_revision: int = 3, certificate: int = 7):
    coord.attach_http_actions_store(
        types.SimpleNamespace(available=True, revision=library_revision)
    )
    coord.attach_client_certificate_store(
        types.SimpleNamespace(available=True, revision=lambda _user: certificate),
        lambda _watch: "user-1",
    )


def test_a_lean_reply_leaves_out_what_the_device_holds(coordinator) -> None:
    module, hass, coord = coordinator
    complications = _FakeComplicationStore()
    complications.tokens["w1"] = 5
    coord.attach_complication_store(complications)
    store, _const = _watch_config_store()
    coord.attach_watch_config_store(store)
    _device_put(store, "pages")
    _attach_numbers(coord)
    ent = "light.lean"
    hass.states.set(ent, "off")
    held = module.HeldConfig(
        watch_config={
            "pages": 1, "behavior": 0, "menus": 0, "voice": 0,
            "notification_style": 0, "status_pages": 0, "control_center": 0, "rooms": 0,
        },
        http_actions=3,
        client_certificate=7,
    )

    async def run() -> None:
        # First lean poll: no caps_hash, no epoch. The list, its hash and the
        # epoch are filled in; false flags are left out.
        status, body = await _poll(
            coord, entities=[ent], lean=True, held=held, complications_token=5
        )
        assert status == 200, body
        assert body["capabilities"] == coord.capabilities
        assert body["caps_hash"] == coord._caps_hash
        assert body["epoch"] == coord.epoch
        assert "need_entities" not in body and "resync_required" not in body
        assert [e["entity_id"] for e in body["events"]] == [ent]
        for key in ("watch_config", "http_actions", "client_certificate", "complications_token"):
            assert key not in body, key
        cursor = body["next_cursor"]

        # A quiet reply carrying a moved cursor, to a device holding it all.
        _change(hass, coord, "sensor.noise", "1")
        status, body = await _poll(
            coord, since=cursor, entities=[ent], timeout=0, lean=True, held=held,
            complications_token=5, caps_hash=coord._caps_hash, epoch=coord.epoch,
        )
        assert status == 200
        assert body == {"next_cursor": cursor + 1, "watch_config_hashes": {"pages": "1" * 16}}

        # A kind, a number and the token that moved are the only ones named.
        store.panel_save("w1", "pages", _pages_doc("Renamed"), base_revision=1)
        coord._http_actions_store.revision = 4
        complications.tokens["w1"] = 6
        _change(hass, coord, "sensor.noise", "2")
        status, body = await _poll(
            coord, since=cursor + 1, entities=[ent], timeout=0, lean=True, held=held,
            complications_token=5, caps_hash=coord._caps_hash, epoch=coord.epoch,
        )
        assert status == 200
        assert body == {
            "next_cursor": cursor + 2,
            "watch_config": {"pages": 2},
            "watch_config_hashes": {"pages": store.get("w1", "pages").hash[:16]},
            "http_actions": 4,
            "complications_token": 6,
        }

    asyncio.run(run())


def test_every_reply_names_the_hash_beside_each_revision(coordinator) -> None:
    """``watch_config_hashes`` sits beside ``watch_config``: the first 16 hex
    digits of each kind's stored hash, a kind with no record left out."""
    module, hass, coord = coordinator
    store, _const = _watch_config_store()
    coord.attach_watch_config_store(store)
    _device_put(store, "pages")
    _device_put(store, "menus", digest="2" * 64)
    ent = "light.hashes"
    hass.states.set(ent, "off")

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent])
        assert status == 200
        assert body["watch_config"]["pages"] == store.get("w1", "pages").revision
        assert body["watch_config"]["behavior"] == 0
        assert body["watch_config_hashes"] == {"pages": "1" * 16, "menus": "2" * 16}
        # The revisions alone are what the server records as sent.
        assert coord._watch_config_sent["w1"] == body["watch_config"]

    asyncio.run(run())


def test_a_lean_reply_carries_every_hash(coordinator) -> None:
    """The watch reports no hashes on its poll, so a lean reply carries them
    whole, even when every revision matches what the watch holds: a restore
    from a backup can repeat a revision under a different document."""
    module, hass, coord = coordinator
    store, _const = _watch_config_store()
    coord.attach_watch_config_store(store)
    pages = _device_put(store, "pages")
    ent = "light.lean_hashes"
    hass.states.set(ent, "off")
    revisions = {kind: 0 for kind in module.DELTA_WATCH_CONFIG_KINDS}
    revisions["pages"] = pages.revision
    held = module.HeldConfig(watch_config=revisions)

    async def run() -> None:
        status, body = await _poll(
            coord, entities=[ent], lean=True, held=held, epoch=coord.epoch,
            caps_hash=coord._caps_hash,
        )
        assert status == 200, body
        assert "watch_config" not in body
        assert body["watch_config_hashes"] == {"pages": "1" * 16}

    asyncio.run(run())


def test_a_lean_reply_fills_in_a_stale_caps_hash_and_absent_numbers(coordinator) -> None:
    module, hass, coord = coordinator
    store, _const = _watch_config_store()
    coord.attach_watch_config_store(store)
    _attach_numbers(coord)
    ent = "light.fill"
    hass.states.set(ent, "off")

    async def run() -> None:
        status, body = await _poll(
            coord, entities=[ent], lean=True, caps_hash="0000000000000000",
            held=module.HeldConfig(watch_config={"pages": 0}),
        )
        assert body["capabilities"] == coord.capabilities
        assert body["caps_hash"] == coord._caps_hash
        # Kinds the poll did not report count as different; pages matched.
        assert "pages" not in body["watch_config"]
        assert body["watch_config"]["menus"] == 0
        assert body["http_actions"] == 3 and body["client_certificate"] == 7

    asyncio.run(run())


def test_a_poll_without_lean_is_answered_as_before(coordinator) -> None:
    module, hass, coord = coordinator
    _attach_numbers(coord)
    ent = "light.old"
    hass.states.set(ent, "off")

    async def run() -> None:
        status, body = await _poll(
            coord, entities=[ent], caps_hash=coord._caps_hash, epoch="nope",
            held=module.HeldConfig(http_actions=3, client_certificate=7),
        )
        assert status == 200
        assert body["capabilities"] == coord.capabilities
        assert body["need_entities"] is False and body["resync_required"] is False
        assert body["http_actions"] == 3 and body["client_certificate"] == 7
        assert body["epoch"] == coord.epoch and "caps_hash" not in body
        cursor = body["next_cursor"]
        # An epoch on a poll without lean is judged too (R5-066): the first
        # poll of a new client is full, and its cursor may predate a restart.
        status, body = await _poll(coord, since=cursor, entities=[ent], timeout=0, epoch="nope")
        assert status == 410 and body["resync_required"] is True
        status, body = await _poll(coord, since=cursor, entities=[ent], timeout=0, epoch=coord.epoch)
        assert status == 204
        status, body = await _poll(coord, since=cursor, entities=[ent], timeout=0)
        assert status == 204

    asyncio.run(run())


def test_a_lean_cursor_from_another_epoch_answers_410(coordinator) -> None:
    _module, hass, coord = coordinator
    ent = "light.epoch"
    hass.states.set(ent, "off")

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], lean=True)
        cursor = body["next_cursor"]
        assert body["epoch"] == coord.epoch

        status, body = await _poll(
            coord, since=cursor, entities=[ent], timeout=0, lean=True, epoch="0123456789abcdef"
        )
        assert status == 410, body
        assert body["resync_required"] is True
        assert body["epoch"] == coord.epoch
        assert "need_entities" not in body
        assert "events" not in body

        # A device with no session yet is also asked for its list.
        status, body = await _poll(
            coord, watch_id="w2", since=cursor, timeout=0, lean=True, epoch="0123456789abcdef"
        )
        assert status == 410 and body["need_entities"] is True

        # The right epoch, or none, is not judged.
        status, _ = await _poll(
            coord, since=cursor, entities=[ent], timeout=0, lean=True, epoch=coord.epoch
        )
        assert status == 204
        status, _ = await _poll(coord, since=cursor, entities=[ent], timeout=0, lean=True)
        assert status == 204

    asyncio.run(run())


def test_every_coordinator_has_its_own_epoch(coordinator) -> None:
    module, hass, coord = coordinator
    assert len(coord.epoch) == 16
    assert module.DeltaCoordinator(hass).epoch != coord.epoch


# ── attribute baselines ──────────────────────────────────────────────────


@pytest.mark.parametrize("compact", [False, True])
def test_full_attribute_sets_are_marked(coordinator, compact) -> None:
    _module, hass, coord = coordinator
    ent = "light.marked"
    hass.states._by_id[ent] = _State(ent, "off", {"brightness": 1})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True, compact=compact)
        assert [e.get("attrs_full") for e in body["events"]] == [True]
        cursor = body["next_cursor"]

        # A diff against the snapshot's baseline is not marked.
        _set(hass, coord, ent, "on", {"brightness": 2})
        status, body = await _poll(
            coord, since=cursor, timeout=0, attribute_diffs=True, compact=compact
        )
        (event,) = body["events"]
        assert "attrs_full" not in event
        cursor = body["next_cursor"]

        # A change with no baseline (the session lapsed) is marked.
        coord._sessions["w1"].last_seen -= _module.SESSION_TTL + timedelta(seconds=1)
        coord._prune_sessions()
        _set(hass, coord, ent, "off", {"brightness": 3})
        await _poll(coord, since=cursor, entities=None)
        status, body = await _poll(
            coord, since=cursor, entities=[ent], timeout=0, attribute_diffs=True, compact=compact
        )
        (event,) = body["events"]
        assert event["attrs_full"] is True
        attrs = event["attributes"] if compact else event["new_state"]["attributes"]
        assert attrs == {"brightness": 3}

    asyncio.run(run())


def test_without_attribute_diffs_nothing_is_marked(coordinator) -> None:
    _module, hass, coord = coordinator
    ent = "light.plain"
    hass.states._by_id[ent] = _State(ent, "off", {"brightness": 1})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent])
        assert "attrs_full" not in body["events"][0]
        _set(hass, coord, ent, "on", {"brightness": 2})
        status, body = await _poll(coord, since=body["next_cursor"], entities=[ent], timeout=0)
        assert "attrs_full" not in body["events"][0]

    asyncio.run(run())


def test_a_lean_resent_list_keeps_the_baselines_still_in_it(coordinator) -> None:
    _module, hass, coord = coordinator
    a, b = "light.a", "light.b"
    hass.states._by_id[a] = _State(a, "off", {"brightness": 1, "friendly_name": "A"})
    hass.states._by_id[b] = _State(b, "off", {"brightness": 1})

    async def run() -> None:
        status, body = await _poll(coord, entities=[a, b], attribute_diffs=True, lean=True)
        cursor = body["next_cursor"]
        session = coord._sessions["w1"]
        assert set(session.last_sent_attrs) == {a, b}

        # The list is sent again without b: a's baseline stays, b's goes.
        status, _ = await _poll(
            coord, since=cursor, entities=[a], timeout=0, attribute_diffs=True, lean=True,
            epoch=coord.epoch,
        )
        assert set(session.last_sent_attrs) == {a} and set(session.last_sent_state) == {a}
        _set(hass, coord, a, "on", {"brightness": 2, "friendly_name": "A"})
        status, body = await _poll(
            coord, since=cursor, entities=[a], timeout=0, attribute_diffs=True, lean=True,
            epoch=coord.epoch,
        )
        (event,) = body["events"]
        assert event["new_state"]["attributes"] == {"brightness": 2}
        assert "attrs_full" not in event

    asyncio.run(run())


def test_an_older_watch_s_resent_list_resets_the_baselines(coordinator) -> None:
    """An older watch empties its attribute cache whenever it sends its list
    (each loop start) and keeps its cursor, so it must get full sets again."""
    _module, hass, coord = coordinator
    a = "light.a"
    hass.states._by_id[a] = _State(a, "off", {"brightness": 1, "friendly_name": "A"})

    async def run() -> None:
        status, body = await _poll(coord, entities=[a], attribute_diffs=True)
        cursor = body["next_cursor"]
        _set(hass, coord, a, "on", {"brightness": 2, "friendly_name": "A"})
        status, body = await _poll(
            coord, since=cursor, entities=[a], timeout=0, attribute_diffs=True
        )
        (event,) = body["events"]
        assert event["new_state"]["attributes"] == {"brightness": 2, "friendly_name": "A"}
        assert event["attrs_full"] is True

    asyncio.run(run())


@pytest.mark.parametrize("cause", ["attrs_reset", "lost_reply", "no_diffs"])
def test_baselines_go_when_the_device_cannot_hold_them(coordinator, cause) -> None:
    """A lean watch keeps its cursor and its list, so the session's baselines
    must follow its attribute cache: they go when it says it emptied the cache,
    when it polls from before a reply written with diffs (that reply never
    reached it), and when it polls without diffs."""
    _module, hass, coord = coordinator
    a = "light.a"
    hass.states._by_id[a] = _State(a, "off", {"brightness": 1, "friendly_name": "A"})
    lean = {"attribute_diffs": True, "lean": True, "entities": None, "timeout": 0}

    async def run() -> None:
        _, body = await _poll(coord, entities=[a], attribute_diffs=True, lean=True)
        cursor = body["next_cursor"]
        _set(hass, coord, a, "on", {"brightness": 2, "friendly_name": "A"})
        _, body = await _poll(coord, since=cursor, epoch=coord.epoch, **lean)
        (event,) = body["events"]
        assert "attrs_full" not in event
        sent_from = cursor
        cursor = body["next_cursor"]

        extra: dict[str, Any] = {}
        since = cursor
        if cause == "attrs_reset":
            extra["attrs_reset"] = True
        elif cause == "lost_reply":
            # The reply above never arrived: the device polls from before it.
            since = sent_from
        else:
            _, _ = await _poll(
                coord, since=cursor, epoch=coord.epoch, timeout=0, lean=True
            )
        _set(hass, coord, a, "on", {"brightness": 3, "friendly_name": "A"})
        _, body = await _poll(coord, since=since, epoch=coord.epoch, **{**lean, **extra})
        # A lost reply's change comes again first, now as a full set; the one
        # after it diffs against that.
        first, *rest = body["events"]
        assert first["attrs_full"] is True
        assert first["new_state"]["attributes"]["friendly_name"] == "A"
        assert [e["new_state"]["attributes"] for e in rest] == (
            [{"brightness": 3}] if cause == "lost_reply" else []
        )

    asyncio.run(run())


def test_a_poll_from_the_last_reply_keeps_the_baselines(coordinator) -> None:
    _module, hass, coord = coordinator
    a = "light.a"
    hass.states._by_id[a] = _State(a, "off", {"brightness": 1, "friendly_name": "A"})

    async def run() -> None:
        _, body = await _poll(coord, entities=[a], attribute_diffs=True, lean=True)
        cursor = body["next_cursor"]
        for level in (2, 3):
            _set(hass, coord, a, "on", {"brightness": level, "friendly_name": "A"})
            _, body = await _poll(
                coord, since=cursor, epoch=coord.epoch, timeout=0,
                attribute_diffs=True, lean=True,
            )
            (event,) = body["events"]
            assert "attrs_full" not in event
            assert event["new_state"]["attributes"] == {"brightness": level}
            cursor = body["next_cursor"]

    asyncio.run(run())


# ── no-op changes and the coalesce ───────────────────────────────────────


def test_a_change_that_tells_the_watch_nothing_is_left_out(coordinator) -> None:
    _module, hass, coord = coordinator
    ent = "sensor.same"
    hass.states._by_id[ent] = _State(ent, "21", {"unit_of_measurement": "C"})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]

        # Same state, same attributes (only last_updated moved): left out,
        # and the cursor still moves past it.
        _set(hass, coord, ent, "21", {"unit_of_measurement": "C"})
        status, body = await _poll(coord, since=cursor, timeout=0, attribute_diffs=True)
        assert status == 200 and body["events"] == []
        assert body["next_cursor"] == cursor + 1

        # An attribute that moved, or a new state, is sent.
        _set(hass, coord, ent, "21", {"unit_of_measurement": "F"})
        _set(hass, coord, ent, "22", {"unit_of_measurement": "F"})
        status, body = await _poll(coord, since=cursor + 1, timeout=0, attribute_diffs=True)
        assert [e["state"] for e in body["events"]] == ["21", "22"]

    asyncio.run(run())


def test_without_attribute_diffs_a_repeat_is_still_sent(coordinator) -> None:
    _module, hass, coord = coordinator
    ent = "sensor.same2"
    hass.states._by_id[ent] = _State(ent, "21")

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent])
        _set(hass, coord, ent, "21")
        status, body = await _poll(coord, since=body["next_cursor"], entities=[ent], timeout=0)
        assert [e["state"] for e in body["events"]] == ["21"]

    asyncio.run(run())


def test_a_poll_woken_only_by_no_ops_goes_back_to_waiting(coordinator) -> None:
    module, hass, coord = coordinator
    ent = "sensor.wait"
    hass.states._by_id[ent] = _State(ent, "1", {"unit_of_measurement": "W"})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]
        held = asyncio.create_task(
            _poll(coord, since=cursor, timeout=10, attribute_diffs=True)
        )
        await asyncio.sleep(0.05)
        _set(hass, coord, ent, "1", {"unit_of_measurement": "W"})
        await asyncio.sleep(module.WAKE_COALESCE_SECONDS + 0.2)
        assert not held.done(), "a no-op change answered the poll"
        assert coord._waiters.get("w1") is not None

        _set(hass, coord, ent, "2", {"unit_of_measurement": "W"})
        status, body = await asyncio.wait_for(held, timeout=2)
        assert status == 200
        assert [e["state"] for e in body["events"]] == ["2"]
        assert body["next_cursor"] == coord._cursor

    asyncio.run(run())


def test_a_poll_with_only_no_ops_still_ends_inside_its_timeout(coordinator) -> None:
    _module, hass, coord = coordinator
    ent = "sensor.wait2"
    hass.states._by_id[ent] = _State(ent, "1")

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]
        started = hass.loop.time()
        held = asyncio.create_task(_poll(coord, since=cursor, timeout=1, attribute_diffs=True))
        await asyncio.sleep(0.05)
        _set(hass, coord, ent, "1")
        status, body = await asyncio.wait_for(held, timeout=3)
        assert hass.loop.time() - started < 1.5
        # The cursor moved past the no-op, so a small 200 hands it back.
        assert status == 200 and body["events"] == []
        assert body["next_cursor"] == cursor + 1

    asyncio.run(run())


def test_a_poll_on_a_shut_down_coordinator_ends_at_once(coordinator) -> None:
    """An entry reload that shut the coordinator down while a poll read its
    body must not leave that poll parked for its whole timeout."""
    _module, hass, coord = coordinator
    ent = "sensor.reload"
    hass.states._by_id[ent] = _State(ent, "1")

    async def run() -> None:
        _, body = await _poll(coord, entities=[ent])
        coord.async_shutdown()
        started = hass.loop.time()
        status, reply = await asyncio.wait_for(
            _poll(coord, since=body["next_cursor"], timeout=10), timeout=2
        )
        assert hass.loop.time() - started < 1
        assert (status, reply) == (204, None)
        assert coord._waiters == {}

    asyncio.run(run())


def _counted_collects(coord) -> list[int]:
    """Counts the coordinator's collects from here on."""
    calls: list[int] = []
    collect = coord._collect

    async def counted(*args, **kwargs):
        calls.append(args[1])
        return await collect(*args, **kwargs)

    coord._collect = counted
    return calls


def test_changes_the_first_collect_covered_do_not_wake_a_held_poll(coordinator) -> None:
    module, hass, coord = coordinator
    ent = "sensor.covered"
    hass.states._by_id[ent] = _State(ent, "1")

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]
        # A busy house: changes past the cursor, none of them news to this poll.
        for _ in range(3):
            _set(hass, coord, "sensor.elsewhere", "x")
        calls = _counted_collects(coord)
        held = asyncio.create_task(_poll(coord, since=cursor, timeout=5, attribute_diffs=True))
        await asyncio.sleep(module.WAKE_COALESCE_SECONDS + 0.2)
        assert not held.done()
        # One collect, and no spare pause and scan after it.
        assert calls == [cursor]
        coord._waiters["w1"].set()
        coord._waiters.pop("w1")
        await asyncio.wait_for(held, timeout=2)

    asyncio.run(run())


def test_a_change_during_the_first_collect_s_renders_still_wakes_the_held_poll(coordinator) -> None:
    module, hass, coord = coordinator
    ent = "sensor.during"
    hass.states._by_id[ent] = _State(ent, "1")

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]
        evaluate = coord._evaluate_templates
        landed: list[int] = []

        async def change_while_rendering(*args, **kwargs):
            # The scan took its cursor before this, as a render's await lets a
            # change in. Only the first collect's render does it.
            if not landed:
                landed.append(coord._cursor)
                _set(hass, coord, ent, "2")
            return await evaluate(*args, **kwargs)

        coord._evaluate_templates = change_while_rendering
        started = hass.loop.time()
        status, body = await asyncio.wait_for(
            _poll(coord, since=cursor, timeout=10, attribute_diffs=True), timeout=3
        )
        # Woken at once, not left for the poll's whole window.
        assert hass.loop.time() - started < module.WAKE_COALESCE_SECONDS + 1
        assert status == 200
        assert [e["state"] for e in body["events"]] == ["2"]
        assert body["next_cursor"] == coord._cursor

    asyncio.run(run())


def test_a_poll_the_device_gave_up_never_moves_the_newer_poll_s_baselines(coordinator) -> None:
    """The device restarts its loop while a poll is held: the old one has no
    reader. A change landing while the new poll renders its first templates
    used to wake the old one, which moved the baselines and wrote its reply
    to the closed connection; the new poll then diffed the change away and
    the watch kept the old value."""
    module, hass, coord = coordinator
    ent = "climate.burst"
    _set(hass, coord, ent, "heat", {"temperature": 20})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True, lean=True)
        cursor = body["next_cursor"]
        old_poll = asyncio.create_task(
            _poll(coord, since=cursor, timeout=10, attribute_diffs=True, lean=True)
        )
        await asyncio.sleep(0.05)
        assert "w1" in coord._waiters

        evaluate = coord._evaluate_templates
        landed: list[bool] = []

        async def change_while_rendering(*args, **kwargs):
            # Only the new poll's first render lets the change in, and holds
            # long enough for the old poll to collect it if it still could.
            if not landed:
                landed.append(True)
                _set(hass, coord, ent, "heat", {"temperature": 22})
                await asyncio.sleep(module.WAKE_COALESCE_SECONDS + 0.3)
            return await evaluate(*args, **kwargs)

        coord._evaluate_templates = change_while_rendering
        status, body = await asyncio.wait_for(
            _poll(coord, since=cursor, timeout=10, attribute_diffs=True, lean=True), timeout=5
        )
        old_status, _old_body = await asyncio.wait_for(old_poll, timeout=2)
        assert old_status == 204
        assert status == 200
        assert ent in [e["entity_id"] for e in body["events"]], body["events"]

    asyncio.run(run())


def test_a_burst_after_a_wake_goes_out_as_one_reply(coordinator) -> None:
    module, hass, coord = coordinator
    a, b = "light.scene_a", "light.scene_b"
    hass.states.set(a, "off")
    hass.states.set(b, "off")

    async def run() -> None:
        status, body = await _poll(coord, entities=[a, b])
        cursor = body["next_cursor"]
        held = asyncio.create_task(_poll(coord, since=cursor, entities=[a, b], timeout=10))
        await asyncio.sleep(0.05)
        started = hass.loop.time()
        _change(hass, coord, a, "on")
        await asyncio.sleep(0.05)
        _change(hass, coord, b, "on")
        status, body = await asyncio.wait_for(held, timeout=2)
        assert hass.loop.time() - started >= module.WAKE_COALESCE_SECONDS
        assert [e["entity_id"] for e in body["events"]] == [a, b]

    asyncio.run(run())


def test_a_probe_and_a_snapshot_do_not_wait(coordinator) -> None:
    _module, hass, coord = coordinator
    ent = "light.fast"
    hass.states.set(ent, "off")

    async def run() -> None:
        started = hass.loop.time()
        status, body = await _poll(coord, entities=[ent])
        _change(hass, coord, ent, "on")
        await _poll(coord, since=body["next_cursor"], entities=[ent], timeout=0)
        assert hass.loop.time() - started < 0.1

    asyncio.run(run())


# ── the complication token ───────────────────────────────────────────────


def test_any_reply_carrying_a_new_token_counts_as_telling(coordinator) -> None:
    """The token rode an event reply. A poll still lagging right after it
    parks; one still lagging once the telling is old is told once more (the
    reply may have been lost), and then the poll parks."""
    _module, hass, coord = coordinator
    complications = _FakeComplicationStore()
    coord.attach_complication_store(complications)
    ent = "light.tok"
    hass.states.set(ent, "off")

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], complications_token=0)
        cursor = body["next_cursor"]
        complications.tokens["w1"] = 9
        _change(hass, coord, ent, "on")
        status, body = await _poll(
            coord, since=cursor, entities=[ent], timeout=0, complications_token=0
        )
        assert body["complications_token"] == 9 and body["events"]
        assert coord._token_notified["w1"] == 9
        cursor = body["next_cursor"]

        # The poll right after it (the watch's pull still running) parks.
        status, body = await asyncio.wait_for(
            _poll(coord, since=cursor, entities=[ent], timeout=1, complications_token=0),
            timeout=3,
        )
        assert status == 204

        coord._token_notified_at["w1"] -= _module.TOKEN_REPEAT_AFTER_SECONDS
        status, body = await asyncio.wait_for(
            _poll(coord, since=cursor, entities=[ent], timeout=10, complications_token=0),
            timeout=1,
        )
        assert status == 200 and body["complications_token"] == 9
        assert coord._token_repeated["w1"] == 9

        status, body = await asyncio.wait_for(
            _poll(coord, since=cursor, entities=[ent], timeout=1, complications_token=0),
            timeout=3,
        )
        assert status == 204

        # A watch that applied it is never told again.
        status, _ = await _poll(
            coord, since=cursor, entities=[ent], timeout=0, complications_token=9
        )
        assert status == 204

    asyncio.run(run())


# ── a held revision confirms delivery ────────────────────────────────────


def test_a_held_revision_clears_an_unreadable_report(coordinator) -> None:
    module, hass, coord = coordinator
    store, _const = _watch_config_store()
    coord.attach_watch_config_store(store)
    _device_put(store, "pages")
    revision = store.get("w1", "pages").revision
    assert store.report_unreadable("w1", "pages", revision) is True
    assert store.get("w1", "pages").rejected_revision == revision
    ent = "light.m15"
    hass.states.set(ent, "off")

    async def run() -> None:
        # A report that does not match the stored revision changes nothing.
        await _poll(coord, entities=[ent], held=module.HeldConfig(watch_config={"pages": 0}))
        assert store.get("w1", "pages").rejected_revision == revision
        # One that does is a confirmed delivery.
        await _poll(
            coord, entities=[ent], held=module.HeldConfig(watch_config={"pages": revision})
        )
        record = store.get("w1", "pages")
        assert record.rejected_revision == 0
        assert record.delivered_revision == revision

    asyncio.run(run())


# ── templates ────────────────────────────────────────────────────────────


class _RenderInfo:
    def __init__(self, value: Any, entities: set[str]) -> None:
        self._value = value
        self.entities = entities
        self.domains: set[str] = set()
        self.all_states = False

    def result(self) -> Any:
        if isinstance(self._value, Exception):
            raise self._value
        return self._value


def test_a_template_that_raised_renders_again_when_its_entity_changes(coordinator) -> None:
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "unavailable")

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self) -> _RenderInfo:
            state = hass.states.get(sensor).state
            if state == "unavailable":
                return _RenderInfo(ValueError("float of unavailable"), {sensor})
            return _RenderInfo(f"{state} W", {sensor})

    module.Template = _Template

    async def run() -> None:
        status, body = await _poll(
            coord, entities=[], templates={"t1": "{{ states('sensor.source') | float }}"}
        )
        (event,) = body["events"]
        assert event == {
            "entity_id": "template.t1", "lines": [], "error": True, "last_updated": event["last_updated"],
        }
        assert coord._sessions["w1"].template_deps["t1"].entities == frozenset({sensor})

        _change(hass, coord, sensor, "40")
        status, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert [e["lines"] for e in body["events"]] == [["40 W"]]
        assert "error" not in body["events"][0]

    asyncio.run(run())


def test_a_template_error_and_an_empty_render_are_two_answers(coordinator) -> None:
    """A tile's "Show only when" template shows the tile on an error and
    hides it on an empty render, so a change from one to the other is news:
    the event goes out, and only the error carries `error`."""
    module, hass, coord = coordinator
    sensor = "sensor.flag"
    hass.states.set(sensor, "broken")

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self) -> _RenderInfo:
            state = hass.states.get(sensor).state
            if state == "broken":
                return _RenderInfo(ValueError("no"), {sensor})
            return _RenderInfo("" if state == "empty" else state, {sensor})

    module.Template = _Template

    async def run() -> None:
        status, body = await _poll(coord, entities=[], templates={"show_1": "{{ x }}"})
        assert [(e["lines"], e.get("error")) for e in body["events"]] == [([], True)]

        _change(hass, coord, sensor, "empty")
        status, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert [(e["lines"], e.get("error")) for e in body["events"]] == [([], None)]

        _change(hass, coord, sensor, "True")
        status, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert [(e["lines"], e.get("error")) for e in body["events"]] == [(["True"], None)]

        # The same answer again is no news.
        _change(hass, coord, sensor, "True")
        status, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert not body or not body.get("events")

    asyncio.run(run())


# ── a template renders off the loop, under its limits ────────────────────


def _spin_template(hass: Any, sensor: str, slow_sources: set[str], counts: dict[str, int]):
    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self) -> _RenderInfo:
            counts[self.source] = counts.get(self.source, 0) + 1
            if self.source in slow_sources:
                end = time.monotonic() + 30
                while time.monotonic() < end:
                    pass
            return _RenderInfo(hass.states.get(sensor).state, {sensor})

    return _Template


def _fast_guard(module: Any, monkeypatch: Any, **kwargs: Any) -> None:
    guard_mod = module.template_guard
    kwargs.setdefault("render_seconds", 0.1)
    kwargs.setdefault("batch_seconds", 0.5)
    monkeypatch.setattr(guard_mod, "GUARD", guard_mod.TemplateGuard(**kwargs))


def test_a_slow_template_reads_as_an_error_and_is_left_alone(coordinator, monkeypatch) -> None:
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    counts: dict[str, int] = {}
    module.Template = _spin_template(hass, sensor, {"slow"}, counts)
    _fast_guard(module, monkeypatch)

    async def run() -> None:
        status, body = await _poll(coord, entities=[], templates={"bad": "slow", "good": "fine"})
        by_id = {e["entity_id"]: e for e in body["events"]}
        assert by_id["template.bad"]["error"] is True
        assert by_id["template.good"]["lines"] == ["1"]

        # Polls and changes after it leave the slow one alone for a while.
        _change(hass, coord, sensor, "2")
        status, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert [e["entity_id"] for e in body["events"]] == ["template.good"]
        assert counts["slow"] == 1

        # A poll that sends the same templates again does not earn another
        # run either, and still hears that this one has no value.
        status, body = await _poll(
            coord, since=body["next_cursor"], timeout=0, templates={"bad": "slow", "good": "fine"}
        )
        assert counts["slow"] == 1
        by_id = {e["entity_id"]: e for e in body["events"]}
        assert by_id["template.bad"]["error"] is True

        # Then it gets another try.
        session = coord._sessions["w1"]
        session.template_held_back["slow"] = hass.loop.time() - 1
        status, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert counts["slow"] == 2

    asyncio.run(run())


def test_the_loop_answers_while_a_delta_template_runs(coordinator, monkeypatch) -> None:
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    module.Template = _spin_template(hass, sensor, {"slow"}, {})
    _fast_guard(module, monkeypatch, render_seconds=0.3)

    async def run() -> None:
        late: list[float] = []

        async def beat() -> None:
            while True:
                before = time.monotonic()
                await asyncio.sleep(0.01)
                late.append(time.monotonic() - before - 0.01)

        beater = asyncio.create_task(beat())
        await _poll(coord, entities=[], templates={"bad": "slow"})
        beater.cancel()
        assert len(late) > 5
        assert max(late) < 0.15

    asyncio.run(run())


def test_home_assistant_in_debug_mode_times_first_and_renders_on_the_loop(coordinator) -> None:
    """In debug mode ``async_render_to_info`` refuses any thread but the loop."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    hass.config = types.SimpleNamespace(debug=True)
    loop_thread = threading.get_ident()

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        async def async_render_will_timeout(self, timeout: float) -> bool:
            assert timeout == module.template_guard.RENDER_SECONDS
            return self.source == "slow"

        def async_render_to_info(self) -> _RenderInfo:
            assert threading.get_ident() == loop_thread
            return _RenderInfo(hass.states.get(sensor).state, {sensor})

    module.Template = _Template

    async def run() -> None:
        _, body = await _poll(coord, entities=[], templates={"bad": "slow", "good": "fine"})
        by_id = {e["entity_id"]: e for e in body["events"]}
        assert by_id["template.bad"]["error"] is True
        assert by_id["template.good"]["lines"] == ["1"]

    asyncio.run(run())


def test_a_refused_render_keeps_the_value_and_comes_due_again(coordinator, monkeypatch) -> None:
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    module.Template = _spin_template(hass, sensor, set(), {})
    guard_mod = module.template_guard
    _fast_guard(module, monkeypatch)

    async def run() -> None:
        status, body = await _poll(coord, entities=[], templates={"t1": "fine"})
        assert body["events"][0]["lines"] == ["1"]
        session = coord._sessions["w1"]

        real = guard_mod.GUARD.async_run

        async def refuse(_caller, jobs, **_kw):
            return [guard_mod.Outcome(guard_mod.BUDGET, error="later") for _ in jobs]

        guard_mod.GUARD.async_run = refuse
        _change(hass, coord, sensor, "2")
        status, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert not body or not body.get("events")
        assert session.template_values["t1"] == "1"
        assert "t1" not in session.template_deps

        guard_mod.GUARD.async_run = real
        status, body = await _poll(coord, since=coord._cursor, timeout=0)
        assert body["events"][0]["lines"] == ["2"]

    asyncio.run(run())


def test_a_render_a_newer_poll_overtook_writes_nothing(coordinator, monkeypatch) -> None:
    """Its reply has no reader, so the newer poll must still find the change."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    module.Template = _spin_template(hass, sensor, set(), {})
    guard_mod = module.template_guard
    _fast_guard(module, monkeypatch)

    async def run() -> None:
        status, body = await _poll(coord, entities=[], templates={"t1": "fine"})
        session = coord._sessions["w1"]
        cursor = body["next_cursor"]
        _change(hass, coord, sensor, "2")

        real = guard_mod.GUARD.async_run
        overtaken = asyncio.Event()
        entered = asyncio.Event()

        async def held(caller, jobs, **kw):
            entered.set()
            await overtaken.wait()
            return await real(caller, jobs, **kw)

        guard_mod.GUARD.async_run = held
        old_poll = asyncio.create_task(_poll(coord, since=cursor, timeout=0))
        await entered.wait()
        guard_mod.GUARD.async_run = real
        status, body = await _poll(coord, since=cursor, timeout=0)
        assert body["events"][0]["lines"] == ["2"]
        overtaken.set()
        await old_poll
        assert session.template_values["t1"] == "2"

    asyncio.run(run())


def test_a_change_during_the_first_renders_wakes_the_poll(coordinator, monkeypatch) -> None:
    """The poll was not waiting yet, so nothing else would wake it."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    other = "light.other"
    hass.states.set(sensor, "1")
    hass.states.set(other, "off")
    module.Template = _spin_template(hass, sensor, set(), {})
    guard_mod = module.template_guard
    _fast_guard(module, monkeypatch)

    async def run() -> None:
        status, body = await _poll(coord, entities=[other], templates={"t1": "fine"})
        cursor = body["next_cursor"]
        session = coord._sessions["w1"]
        session.template_deps.pop("t1")

        real = guard_mod.GUARD.async_run

        async def change_during(caller, jobs, **kw):
            answer = await real(caller, jobs, **kw)
            _change(hass, coord, other, "on")
            return answer

        guard_mod.GUARD.async_run = change_during
        status, body = await asyncio.wait_for(_poll(coord, since=cursor, timeout=5), 2)
        guard_mod.GUARD.async_run = real
        assert status == 200
        assert other in [e["entity_id"] for e in body["events"]]

    asyncio.run(run())


# ── a lost reply keeps no template value ─────────────────────────────────


def test_a_lost_reply_sends_a_template_s_value_again(coordinator) -> None:
    """R5-025. A reply marks its values as sent when it is built. A device that
    polls from before that reply never got it."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    light = "light.other"
    hass.states.set(sensor, "21")
    hass.states.set(light, "off")
    module.Template = _spin_template(hass, sensor, set(), {})
    lean = {"attribute_diffs": True, "lean": True, "entities": None, "timeout": 0}

    async def run() -> None:
        _, body = await _poll(
            coord, entities=[sensor], attribute_diffs=True, lean=True, templates={"t1": "x"}
        )
        cursor = body["next_cursor"]
        _change(hass, coord, sensor, "22")
        _, lost = await _poll(coord, since=cursor, epoch=coord.epoch, **lean)
        assert "template.t1" in [e["entity_id"] for e in lost["events"]]

        # The same cursor again, with no list: the value comes again, once.
        _, again = await _poll(coord, since=cursor, epoch=coord.epoch, **lean)
        assert [e["lines"] for e in again["events"] if e["entity_id"] == "template.t1"] == [["22"]]
        _, after = await _poll(coord, since=again["next_cursor"], epoch=coord.epoch, **lean)
        assert not after or not after.get("events")

    asyncio.run(run())


def test_attrs_reset_sends_a_template_s_value_again(coordinator) -> None:
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "21")
    module.Template = _spin_template(hass, sensor, set(), {})
    lean = {"attribute_diffs": True, "lean": True, "entities": None, "timeout": 0}

    async def run() -> None:
        _, body = await _poll(
            coord, entities=[sensor], attribute_diffs=True, lean=True, templates={"t1": "x"}
        )
        cursor = body["next_cursor"]
        _, reset = await _poll(coord, since=cursor, epoch=coord.epoch, attrs_reset=True, **lean)
        assert [e["lines"] for e in reset["events"] if e["entity_id"] == "template.t1"] == [["21"]]

    asyncio.run(run())


def test_a_poll_without_diffs_does_not_resend_every_template(coordinator) -> None:
    """Why the clear is not in ``clear_baselines``, which runs on every such poll."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "21")
    counts: dict[str, int] = {}
    module.Template = _spin_template(hass, sensor, set(), counts)

    async def run() -> None:
        _, body = await _poll(coord, entities=[sensor], templates={"t1": "x"})
        cursor = body["next_cursor"]
        result = await _poll(coord, since=cursor, timeout=0)
        assert result[1] is None or not result[1].get("events")
        assert counts["x"] == 1

    asyncio.run(run())


# ── the first sync is logged once ────────────────────────────────────────


def test_the_first_sync_is_logged_once_per_device(coordinator) -> None:
    module, hass, coord = coordinator
    logged: list[str] = []
    module.log_first_sync = lambda _hass, *, watch_id: logged.append(watch_id)
    ent = "light.log"
    hass.states.set(ent, "off")

    async def run() -> None:
        await _poll(coord, entities=[ent])
        coord._sessions["w1"].last_seen -= module.SESSION_TTL + timedelta(seconds=1)
        coord._prune_sessions()
        await _poll(coord, entities=[ent])
        await _poll(coord, watch_id="w2", entities=[ent])
        assert logged == ["w1", "w2"]
        # A device removed and paired again is a first sync again.
        coord.drop_session("w1")
        await _poll(coord, entities=[ent])
        assert logged == ["w1", "w2", "w1"]

    asyncio.run(run())


# ── the view's input caps and lean fields ────────────────────────────────


def _view_helpers() -> dict[str, Any]:
    names = {
        "_read_capped_body",
        "_delta_over_caps",
        "_template_char_cap",
        "_lean_request",
        "DELTA_MAX_BODY_BYTES",
        "DELTA_MAX_ENTITIES",
        "DELTA_MAX_TEMPLATES",
        "DELTA_MAX_TEMPLATE_CHARS",
        "DELTA_MAX_SUMMARY_ENTITIES",
        "DELTA_MAX_CUSTOM_ENTITIES",
        "_DELTA_TOKEN_MAX_CHARS",
    }
    tree = ast.parse(_VIEWS.read_text(), filename=str(_VIEWS))
    wanted = [
        node
        for node in tree.body
        if (isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name in names)
        or (
            isinstance(node, ast.Assign)
            and isinstance(node.targets[0], ast.Name)
            and node.targets[0].id in names
        )
    ]
    assert len(wanted) == len(names)
    # The two names the caps import from const.py, read out of the real one.
    const = _const_values("DELTA_MAX_DESIGN_TEMPLATE_CHARS", "DESIGN_TEMPLATE_PREFIX")
    namespace: dict[str, Any] = {"Any": Any, "Request": object, **const}
    exec(  # noqa: S102
        compile(
            ast.Module(body=wanted, type_ignores=[]),
            str(_VIEWS),
            "exec",
            flags=__future__.annotations.compiler_flag,
            dont_inherit=True,
        ),
        namespace,
    )
    return namespace


def _const_values(*names: str) -> dict[str, Any]:
    """Each of ``names`` as const.py gives it, read without importing it."""
    tree = ast.parse(_VIEWS.with_name("const.py").read_text())
    found = {
        node.targets[0].id: ast.literal_eval(node.value)
        for node in tree.body
        if isinstance(node, ast.Assign)
        and isinstance(node.targets[0], ast.Name)
        and node.targets[0].id in names
    }
    assert set(found) == set(names)
    return found


class _Content:
    def __init__(self, data: bytes) -> None:
        self._data = data
        self.read_total = 0

    async def read(self, n: int) -> bytes:
        chunk, self._data = self._data[:n], self._data[n:]
        self.read_total += len(chunk)
        return chunk


def test_a_body_over_the_cap_is_refused_before_it_is_read() -> None:
    views = _view_helpers()
    limit = views["DELTA_MAX_BODY_BYTES"]
    assert limit == 256 * 1024 + 2 * 100 * 16384
    read = views["_read_capped_body"]

    big = types.SimpleNamespace(content_length=limit + 1, content=_Content(b"x" * (limit + 1)))
    assert asyncio.run(read(big, limit)) is None
    assert big.content.read_total == 0

    # No declared length: read only up to the cap.
    chunked = types.SimpleNamespace(content_length=None, content=_Content(b"x" * (limit * 4)))
    assert asyncio.run(read(chunked, limit)) is None
    assert chunked.content.read_total <= limit + 64 * 1024

    fine = types.SimpleNamespace(content_length=5, content=_Content(b"hello"))
    assert asyncio.run(read(fine, limit)) == b"hello"


def test_over_cap_fields_are_refused() -> None:
    views = _view_helpers()
    over = views["_delta_over_caps"]
    assert over({"entities": ["light.a"] * 2000}) is None
    assert "entities" in over({"entities": ["light.a"] * 2001})
    assert over({"templates": {str(i): "x" for i in range(100)}}) is None
    assert "templates" in over({"templates": {str(i): "x" for i in range(101)}})
    assert over({"templates": {"t": "x" * 4096}}) is None
    assert "template" in over({"templates": {"t": "x" * 4097}})
    assert over({"summary_entities": {"light": ["l"] * 1000, "sensor": ["s"] * 1000}}) is None
    assert "summary_entities" in over(
        {"summary_entities": {"light": ["l"] * 1000, "sensor": ["s"] * 1001}}
    )
    assert over({"custom_entity_ids": ["x"] * 2000}) is None
    assert "custom_entity_ids" in over({"custom_entity_ids": ["x"] * 2001})
    assert over({}) is None


def test_the_view_reads_caps_hash_only_with_lean_and_the_epoch_always() -> None:
    lean = _view_helpers()["_lean_request"]
    assert lean({"caps_hash": "abc", "epoch": "def"}) == (False, None, "def")
    assert lean({"lean": 1, "caps_hash": "abc"}) == (False, None, None)
    assert lean({"epoch": "x" * 65}) == (False, None, None)
    assert lean({"lean": True, "caps_hash": "abc", "epoch": "def"}) == (True, "abc", "def")
    assert lean({"lean": True, "caps_hash": "", "epoch": 4}) == (True, None, None)
    assert lean({"lean": True, "caps_hash": "x" * 65}) == (True, None, None)


def test_the_view_passes_the_lean_fields_and_caps_on() -> None:
    source = _VIEWS.read_text()
    assert "lean=lean," in source and "caps_hash=caps_hash," in source and "epoch=epoch," in source
    assert "_read_capped_body(request, DELTA_MAX_BODY_BYTES)" in source
    assert "status=413" in source
    assert "status if status == 204 else status" not in source


def test_the_lean_capability_is_registered_at_setup() -> None:
    init = (_VIEWS.parent / "__init__.py").read_text()
    assert 'coordinator.register_capability("delta_lean")' in init


# ── revision floors ──────────────────────────────────────────────────────


def test_a_library_revision_lost_in_a_hard_kill_is_never_handed_out_again() -> None:
    with loaded_package() as loaded:
        mod = loaded.store_mod
        # A fresh install counts from 1: nothing was ever handed out.
        first = new_store(mod)
        assert first.save(library(action()), base_revision=0) == 1
        assert "revision_floor" not in FakeStore.files[mod.HTTP_ACTIONS_STORAGE_KEY]

        # A restart sets a floor and writes it before handing anything out.
        FakeStore.deferred = True
        second = new_store(mod)
        floor = second._revision_floor
        assert floor >= 1 + mod._REVISION_MARGIN
        assert FakeStore.files[mod.HTTP_ACTIONS_STORAGE_KEY]["revision_floor"] == floor
        lost = second.save(library(action(name="Two")), base_revision=1)
        assert lost == floor + 1

        # Killed inside the debounce: the save never lands.
        FakeStore.pending.clear()
        FakeStore.deferred = False
        third = new_store(mod)
        assert third.revision == 1
        again = third.save(library(action(name="Three")), base_revision=1)
        assert again > lost


def test_a_watch_config_revision_lost_in_a_hard_kill_is_never_handed_out_again() -> None:
    from test_watch_config_store import INDEX_KEY, _FakeStore, _Hass, _loaded_module

    with _loaded_module() as mod:
        first = mod.WatchConfigStore(_Hass())
        asyncio.run(first.async_load())
        record = first.put(
            "watch-A", "behavior", {}, document_hash="1" * 64, base_revision=0,
            updated_by="watch-A",
        )
        assert record.revision == 1
        on_disk = {k: dict(v) if isinstance(v, dict) else v for k, v in _FakeStore.files.items()}

        second = mod.WatchConfigStore(_Hass())
        asyncio.run(second.async_load())
        floor = second._revision_floor
        assert floor >= 1 + mod._REVISION_MARGIN
        assert _FakeStore.files[INDEX_KEY]["revision_floor"] == floor
        lost = second.put(
            "watch-A", "behavior", {"wrapPages": True}, document_hash="2" * 64,
            base_revision=1, updated_by="watch-A",
        ).revision
        # A kind created in this run starts above the floor too.
        created = second.put(
            "watch-A", "voice", {"schemaVersion": 1, "phrases": []}, document_hash="3" * 64,
            base_revision=0, updated_by="watch-A",
        ).revision
        assert lost == floor + 1 and created == floor + 1

        # Killed inside the debounce: the owner file is as it was, but the
        # floor written at load is on disk.
        owner_key = mod._owner_key("watch-A")
        _FakeStore.files[owner_key] = on_disk[owner_key]
        third = mod.WatchConfigStore(_Hass())
        asyncio.run(third.async_load())
        assert third.get("watch-A", "behavior").revision == 1
        assert third.get("watch-A", "voice") is None
        again = third.put(
            "watch-A", "behavior", {"wrapPages": False}, document_hash="4" * 64,
            base_revision=1, updated_by="watch-A",
        ).revision
        voice = third.put(
            "watch-A", "voice", {"schemaVersion": 1, "phrases": []}, document_hash="5" * 64,
            base_revision=0, updated_by="watch-A",
        ).revision
        assert again > lost and voice > created



# ── a template tile's whole text rides the delta ─────────────────────────


def _counting_template(hass: Any, sensor: str, counts: dict[str, int], value=None):
    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self) -> _RenderInfo:
            counts[self.source] = counts.get(self.source, 0) + 1
            state = hass.states.get(sensor).state
            return _RenderInfo(value(state) if value else f"top {state}\n\nbottom", {sensor})

    return _Template


def test_the_text_hash_is_the_apps(coordinator) -> None:
    """The same vectors as the app's `TemplateLiveResultsTests`."""
    module, _hass, _coord = coordinator
    assert module.tile_text_hash("") == "cbf29ce484222325"
    assert module.tile_text_hash("a") == "af63dc4c8601ec8c"
    assert module.tile_text_hash("top 1\n\nbottom") == module.tile_text_hash("top 1\n\nbottom")


def test_the_capability_is_listed(coordinator) -> None:
    _module, _hass, coord = coordinator
    assert "template_tile_text" in coord._capabilities


def test_a_template_tile_s_event_carries_its_whole_text(coordinator) -> None:
    """Blank lines kept, for `tile_` keys only, and only for a text render."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    counts: dict[str, int] = {}
    module.Template = _counting_template(hass, sensor, counts)

    async def run() -> None:
        _, body = await _poll(
            coord, entities=[sensor], templates={"tile_a": "a", "show_b": "b"}
        )
        by_id = {e["entity_id"]: e for e in body["events"] if e["entity_id"].startswith("template.")}
        assert by_id["template.tile_a"]["text"] == "top 1\n\nbottom"
        assert by_id["template.tile_a"]["lines"] == ["top 1", "bottom"]
        assert "text" not in by_id["template.show_b"]

        _change(hass, coord, sensor, "2")
        _, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        by_id = {e["entity_id"]: e for e in body["events"]}
        assert by_id["template.tile_a"]["text"] == "top 2\n\nbottom"

    asyncio.run(run())


def test_a_render_that_is_not_text_goes_without_it(coordinator) -> None:
    """A number reads by the app's rule, not Python's: the tile asks itself."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    module.Template = _counting_template(hass, sensor, {}, value=lambda state: int(state))

    async def run() -> None:
        _, body = await _poll(coord, entities=[sensor], templates={"tile_a": "a"})
        (event,) = [e for e in body["events"] if e["entity_id"] == "template.tile_a"]
        assert event["lines"] == ["1"]
        assert "text" not in event

    asyncio.run(run())


def test_a_held_text_is_not_rendered_again_when_the_list_changes(coordinator) -> None:
    """A page change sends a new list. A tile whose text the device holds
    keeps it: no render, no event. A new tile renders; a wrong hash renders."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    counts: dict[str, int] = {}
    module.Template = _counting_template(hass, sensor, counts)
    held = module.tile_text_hash("top 1\n\nbottom")

    async def run() -> None:
        _, body = await _poll(coord, entities=[sensor], templates={"tile_a": "a"})
        assert counts == {"a": 1}

        _, body = await _poll(
            coord,
            since=body["next_cursor"],
            entities=[sensor],
            templates={"tile_a": "a", "tile_c": "c"},
            template_have={"tile_a": held},
            timeout=0,
        )
        assert counts == {"a": 1, "c": 1}
        assert [e["entity_id"] for e in body["events"] if e["entity_id"].startswith("template.")] == [
            "template.tile_c"
        ]

        # A hash that is not the kept text's: sent again.
        _, body = await _poll(
            coord,
            since=body["next_cursor"],
            entities=[sensor],
            templates={"tile_a": "a", "tile_c": "c"},
            template_have={"tile_a": "0", "tile_c": module.tile_text_hash("top 1\n\nbottom")},
            timeout=0,
        )
        assert counts == {"a": 2, "c": 1}
        assert [e["entity_id"] for e in body["events"] if e["entity_id"].startswith("template.")] == [
            "template.tile_a"
        ]

        # A kept tile still follows its entity.
        _change(hass, coord, sensor, "2")
        _, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert sorted(e["text"] for e in body["events"] if e["entity_id"].startswith("template.")) == [
            "top 2\n\nbottom", "top 2\n\nbottom"
        ]

    asyncio.run(run())


def test_without_have_a_new_list_sends_every_value_again(coordinator) -> None:
    """A stopped poll may have lost a reply, so a list alone keeps nothing."""
    module, hass, coord = coordinator
    sensor = "sensor.source"
    hass.states.set(sensor, "1")
    counts: dict[str, int] = {}
    module.Template = _counting_template(hass, sensor, counts)

    async def run() -> None:
        _, body = await _poll(coord, entities=[sensor], templates={"tile_a": "a"})
        _, body = await _poll(
            coord, since=body["next_cursor"], entities=[sensor], templates={"tile_a": "a"}, timeout=0
        )
        assert counts == {"a": 2}
        assert [e["entity_id"] for e in body["events"]] == ["template.tile_a"]

    asyncio.run(run())


# ── a template over a domain or every state is rate limited ──────────────


def _domain_template(hass: Any, sensor: str, counts: dict[str, int], *, all_states: bool = False):
    """A template that reads the whole ``sensor`` domain (or every state)."""

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self) -> _RenderInfo:
            counts[self.source] = counts.get(self.source, 0) + 1
            info = _RenderInfo(hass.states.get(sensor).state, set())
            if all_states:
                info.all_states = True
            else:
                info.domains = {"sensor"}
            return info

    return _Template


def test_a_domain_template_renders_at_most_once_a_second_and_the_last_value_lands(coordinator) -> None:
    """50 changes in 2 s to a sensor a domain template reads: a device that
    polls again after each reply sees a handful of renders, not one per
    wake, and the last value still reaches it."""
    module, hass, coord = coordinator
    sensor = "sensor.power"
    hass.states.set(sensor, "0")
    counts: dict[str, int] = {}
    module.Template = _domain_template(hass, sensor, counts)

    async def run() -> None:
        hass.loop = asyncio.get_running_loop()
        _, body = await _poll(coord, entities=[], templates={"tile_sum": "{{ states.sensor }}"})
        assert body["events"][0]["lines"] == ["0"]
        cursor = body["next_cursor"]
        first = counts["{{ states.sensor }}"]

        async def burst() -> None:
            for i in range(1, 51):
                _change(hass, coord, sensor, str(i))
                await asyncio.sleep(0.04)

        changes = asyncio.create_task(burst())
        seen: list[str] = []
        started = hass.loop.time()
        while hass.loop.time() - started < 4.5:
            _, body = await _poll(coord, since=cursor, timeout=3)
            if body is None:
                continue
            cursor = body.get("next_cursor", cursor)
            seen.extend(e["lines"][0] for e in body.get("events", []) if e["entity_id"] == "template.tile_sum")
            if changes.done() and seen and seen[-1] == "50":
                break
        await changes
        renders = counts["{{ states.sensor }}"] - first
        assert seen[-1] == "50"
        assert renders <= 4, renders

    asyncio.run(run())


def test_an_all_states_template_waits_its_longer_interval(coordinator, monkeypatch) -> None:
    module, hass, coord = coordinator
    sensor = "sensor.any"
    hass.states.set(sensor, "a")
    counts: dict[str, int] = {}
    module.Template = _domain_template(hass, sensor, counts, all_states=True)
    monkeypatch.setattr(module, "ALL_STATES_RENDER_INTERVAL_SECONDS", 0.6)

    async def run() -> None:
        hass.loop = asyncio.get_running_loop()
        _, body = await _poll(coord, entities=[], templates={"tile_all": "{{ states }}"})
        cursor = body["next_cursor"]
        _change(hass, coord, sensor, "b")
        started = hass.loop.time()
        _, body = await _poll(coord, since=cursor, timeout=3)
        waited = hass.loop.time() - started
        assert [e["lines"] for e in body["events"]] == [["b"]]
        assert 0.4 < waited < 1.5
        assert counts["{{ states }}"] == 2
        # Named entities only: no limit, as before.
        assert module.DeltaCoordinator._render_interval(
            module._TemplateDeps(entities=frozenset({sensor}), domains=frozenset(), all_states=False)
        ) == 0.0

    asyncio.run(run())


def test_a_held_back_change_survives_a_resent_list_with_have(coordinator) -> None:
    """R2P-1: a domain template's change inside its interval is held back,
    and a reply for another entity moves the cursor past it. The device then
    sends its list again with ``template_have`` for the old text (a stopped
    poll). The held back change must still reach it, at once."""
    module, hass, coord = coordinator
    sensor, light = "sensor.locks", "light.desk"
    hass.states.set(sensor, "1 unlocked")
    hass.states.set(light, "off")
    counts: dict[str, int] = {}
    module.Template = _domain_template(hass, sensor, counts)
    templates = {"tile_locks": "{{ states.sensor }}"}

    async def run() -> None:
        hass.loop = asyncio.get_running_loop()
        _, body = await _poll(coord, entities=[light], templates=templates)
        assert [e["lines"] for e in body["events"] if e["entity_id"] == "template.tile_locks"] == [["1 unlocked"]]

        # Inside the 1 s limit: the template change is held back, the light's
        # goes out, and the cursor moves past both.
        _change(hass, coord, sensor, "2 unlocked")
        _change(hass, coord, light, "on")
        _, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        assert [e["entity_id"] for e in body["events"]] == [light]
        assert "tile_locks" in coord._sessions["w1"].template_dirty

        # The stopped poll's resend: the device still holds the old text.
        started = hass.loop.time()
        _, body = await _poll(
            coord,
            since=body["next_cursor"],
            entities=[light],
            templates=templates,
            template_have={"tile_locks": module.tile_text_hash("1 unlocked")},
            timeout=3,
        )
        assert [e["lines"] for e in body["events"] if e["entity_id"] == "template.tile_locks"] == [["2 unlocked"]]
        assert hass.loop.time() - started < 0.5

    asyncio.run(run())


def test_a_removed_device_s_template_wake_is_cancelled(coordinator) -> None:
    """R2P-4: drop_session and shutdown cancel the timed wake, and an old
    handle that fires never clears a newer one."""
    module, hass, coord = coordinator
    sensor = "sensor.power"
    hass.states.set(sensor, "0")
    module.Template = _domain_template(hass, sensor, {})

    async def run() -> None:
        hass.loop = asyncio.get_running_loop()
        _, body = await _poll(coord, entities=[], templates={"tile_sum": "{{ states.sensor }}"})
        _change(hass, coord, sensor, "1")
        _, body = await _poll(coord, since=body["next_cursor"], timeout=0)
        handle = coord._sessions["w1"].template_wake
        assert handle is not None and not handle.cancelled()
        coord.drop_session("w1")
        assert handle.cancelled()

        _, body = await _poll(coord, entities=[], templates={"tile_sum": "{{ states.sensor }}"})
        _change(hass, coord, sensor, "2")
        await _poll(coord, since=body["next_cursor"], timeout=0)
        session = coord._sessions["w1"]
        newer = session.template_wake
        assert newer is not None
        coord._template_wake_fired("w1", newer.when() - 10)
        assert session.template_wake is newer
        coord.async_shutdown()
        assert newer.cancelled() and session.template_wake is None

    asyncio.run(run())


def test_a_template_that_reads_a_new_entity_wakes_the_held_poll_for_it(coordinator) -> None:
    """A branch that moves to another entity while the value stays the same
    must still wake the held poll when that entity changes (PS-03)."""
    module, hass, coord = coordinator
    mode, inside, outside = "input_select.mode", "sensor.inside", "sensor.outside"
    hass.states.set(mode, "home")
    hass.states.set(inside, "20")
    hass.states.set(outside, "20")

    class _Template:
        def __init__(self, source: str, _hass: Any) -> None:
            self.source = source

        def async_render_to_info(self) -> _RenderInfo:
            read = outside if hass.states.get(mode).state == "away" else inside
            return _RenderInfo(hass.states.get(read).state, {mode, read})

    module.Template = _Template

    async def run() -> None:
        hass.loop = asyncio.get_running_loop()
        _, body = await _poll(coord, entities=[], templates={"tile_t": "branch"})
        cursor = body["next_cursor"]

        async def later() -> None:
            await asyncio.sleep(0.3)
            # The branch flips; the value stays 20, so the poll keeps waiting.
            _change(hass, coord, mode, "away")
            await asyncio.sleep(0.4)
            _change(hass, coord, outside, "5")

        task = asyncio.create_task(later())
        started = hass.loop.time()
        _, body = await _poll(coord, since=cursor, timeout=5)
        await task
        assert [e["lines"] for e in body["events"]] == [["5"]]
        assert hass.loop.time() - started < 2.0

    asyncio.run(run())


# ── baselines move only with a reply that goes out ───────────────────────


def _block_first_render(coord):
    """Hold the next collect's renders until the returned event is set, and
    say when it got there."""
    evaluate = coord._evaluate_templates
    entered = asyncio.Event()
    release = asyncio.Event()

    async def held(*args, **kwargs):
        if not entered.is_set():
            entered.set()
            await release.wait()
        return await evaluate(*args, **kwargs)

    coord._evaluate_templates = held
    return entered, release


def test_a_poll_superseded_during_its_renders_leaves_the_change_unsent(coordinator) -> None:
    """The newer poll comes from the same cursor, so it must still send the
    change the overtaken poll scanned but never delivered."""
    module, hass, coord = coordinator
    ent = "light.overtaken"
    _set(hass, coord, ent, "off", {"brightness": 10})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]
        old = asyncio.create_task(
            _poll(coord, since=cursor, timeout=10, attribute_diffs=True)
        )
        await asyncio.sleep(0.05)
        entered, release = _block_first_render(coord)
        _set(hass, coord, ent, "on", {"brightness": 200})
        await asyncio.wait_for(entered.wait(), timeout=3)

        status, body = await asyncio.wait_for(
            _poll(coord, since=cursor, timeout=10, attribute_diffs=True), timeout=3
        )
        assert status == 200
        assert [e["state"] for e in body["events"]] == ["on"]
        release.set()
        # The newer poll answered from its first collect without parking, so
        # the older one may still go out; either way the change was sent.
        await asyncio.wait_for(old, timeout=3)
        session = coord._sessions["w1"]
        assert session.last_sent_state[ent] == "on"
        assert session.last_sent_attrs[ent]["brightness"] == 200

    asyncio.run(run())


def test_a_poll_cancelled_during_its_renders_leaves_the_change_unsent(coordinator) -> None:
    module, hass, coord = coordinator
    ent = "light.cancelled"
    _set(hass, coord, ent, "off", {"brightness": 10})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]
        old = asyncio.create_task(
            _poll(coord, since=cursor, timeout=10, attribute_diffs=True)
        )
        await asyncio.sleep(0.05)
        entered, _release = _block_first_render(coord)
        _set(hass, coord, ent, "on", {"brightness": 200})
        await asyncio.wait_for(entered.wait(), timeout=3)
        old.cancel()
        with pytest.raises(asyncio.CancelledError):
            await old

        status, body = await _poll(coord, since=cursor, timeout=0, attribute_diffs=True)
        assert status == 200
        assert [e["state"] for e in body["events"]] == ["on"]

    asyncio.run(run())


def test_a_delivered_collect_still_moves_the_baselines(coordinator) -> None:
    """With nothing in the way, the reply's baselines stand: the same change
    is not sent twice."""
    module, hass, coord = coordinator
    ent = "light.delivered"
    _set(hass, coord, ent, "off", {"brightness": 10})

    async def run() -> None:
        status, body = await _poll(coord, entities=[ent], attribute_diffs=True)
        cursor = body["next_cursor"]
        _set(hass, coord, ent, "on", {"brightness": 200})
        status, body = await _poll(coord, since=cursor, timeout=0, attribute_diffs=True)
        assert [e["state"] for e in body["events"]] == ["on"]
        session = coord._sessions["w1"]
        assert session.last_sent_state[ent] == "on"
        assert session.last_sent_attrs[ent]["brightness"] == 200

    asyncio.run(run())


def test_the_family_books_number_rides_every_reply_and_a_change_wakes_a_poll(coordinator) -> None:
    _module, hass, coord = coordinator
    ent = "light.lean"
    hass.states.set(ent, "off")
    book = types.SimpleNamespace(rev=7, kids="Emma")

    async def run() -> None:
        _status, body = await _poll(coord, entities=[ent], lean=True)
        assert "family_book" not in body
        coord.attach_family_book(book)
        _status, body = await _poll(coord, entities=[ent], lean=True)
        assert body["family_book"] == 7
        cursor = body["next_cursor"]
        parked = asyncio.create_task(_poll(coord, since=cursor, entities=[ent], timeout=5, lean=True, epoch=coord.epoch))
        await asyncio.sleep(0.05)
        assert not parked.done()
        book.rev = 9
        coord.family_book_changed()
        status, body = await asyncio.wait_for(parked, 2)
        assert status == 200 and body["family_book"] == 9 and "Emma" not in str(body)
        # Told once: the next one waits again.
        parked = asyncio.create_task(_poll(coord, since=body["next_cursor"], entities=[ent], timeout=5, lean=True, epoch=coord.epoch))
        await asyncio.sleep(0.05)
        assert not parked.done()
        parked.cancel()
        # A change between two polls is answered at once.
        book.rev = 10
        status, body = await asyncio.wait_for(_poll(coord, since=body["next_cursor"], entities=[ent], timeout=5, lean=True, epoch=coord.epoch), 2)
        assert status == 200 and body["family_book"] == 10

    asyncio.run(run())
