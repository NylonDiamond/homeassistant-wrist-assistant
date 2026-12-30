"""The entities a poll asks for whole (``whole_entities``) and what comes with
every state: ``last_changed``.

A session that names a live tile's entities gets every attribute of them, at
once when one is new in the list, and a session that does not gets the slim set
as before. The coordinator is the real one, with Home Assistant stubbed as in
``test_delta_coordinator_inprocess``.
"""

from __future__ import annotations

import asyncio
import json
from datetime import timedelta

import pytest

from test_delta_coordinator_inprocess import _Event, _State, coordinator  # noqa: F401

PRICE = "sensor.price"
LOCK = "lock.front"
HOURS = [{"start": n, "price": 0.2} for n in range(24)]


def _set(hass, coord, entity_id, state, **attributes):
    new = _State(entity_id, state, attributes)
    hass.states._by_id[entity_id] = new
    coord._handle_state_changed(_Event(new))
    return new


async def _poll(coord, since=None, entities=None, whole=None, watch="w1", **more):
    asked = {"config_hash": "x", "timeout": 0, "slim": True, "compact": True, "attribute_diffs": True, "lean": True}
    status, body = await coord.handle_poll(
        watch_id=watch, since=since, entities=entities, whole_entities=whole, **{**asked, **more}
    )
    return status, body


def _event(body, entity_id):
    found = [event for event in body["events"] if event["entity_id"] == entity_id]
    assert len(found) == 1, body["events"]
    return found[0]


def test_only_the_session_that_asked_gets_it_whole(coordinator) -> None:
    _, hass, coord = coordinator

    async def go():
        _set(hass, coord, PRICE, "1", friendly_name="Price", raw_today=HOURS)
        _, one = await _poll(coord, entities=[PRICE], whole=[PRICE])
        _, two = await _poll(coord, entities=[PRICE], watch="w2")
        assert _event(one, PRICE)["attributes"] == {"friendly_name": "Price", "raw_today": HOURS}
        assert _event(two, PRICE)["attributes"] == {"friendly_name": "Price"}
        # A change, and a change of the attribute alone.
        _set(hass, coord, PRICE, "2", friendly_name="Price", raw_today=HOURS)
        _, one = await _poll(coord, since=one["next_cursor"])
        _, two = await _poll(coord, since=two["next_cursor"], watch="w2")
        assert _event(one, PRICE)["attributes"] == _event(two, PRICE)["attributes"] == {}
        _set(hass, coord, PRICE, "2", friendly_name="Price", raw_today=HOURS[1:])
        _, one = await _poll(coord, since=one["next_cursor"])
        _, two = await _poll(coord, since=two["next_cursor"], watch="w2")
        assert _event(one, PRICE)["attributes"] == {"raw_today": HOURS[1:]}
        assert "events" not in two

    asyncio.run(go())


@pytest.mark.parametrize("compact", [True, False])
@pytest.mark.parametrize("diffs", [True, False])
def test_one_that_becomes_whole_is_sent_at_once_and_once(coordinator, compact, diffs) -> None:
    _, hass, coord = coordinator
    how = {"compact": compact, "attribute_diffs": diffs}

    def attributes(body):
        event = _event(body, LOCK)
        return event["attributes"] if compact else event["new_state"]["attributes"]

    async def go():
        _set(hass, coord, LOCK, "locked", friendly_name="Front", changed_by="Ann")
        _, body = await _poll(coord, entities=[LOCK], **how)
        assert attributes(body) == {"friendly_name": "Front"}
        status, body = await _poll(coord, since=body["next_cursor"], entities=[LOCK], whole=[LOCK], **how)
        assert status == 200
        assert attributes(body) == {"friendly_name": "Front", "changed_by": "Ann"}
        assert _event(body, LOCK).get("attrs_full", False) is diffs
        cursor = body["next_cursor"]
        assert (await _poll(coord, since=cursor, **how))[0] == 204
        # The same list again is no news to a lean device.
        assert (await _poll(coord, since=cursor, entities=[LOCK], whole=[LOCK], **how))[0] == 204
        # No longer whole: the next change says what to forget.
        await _poll(coord, since=cursor, entities=[LOCK], **how)
        _set(hass, coord, LOCK, "unlocked", friendly_name="Front", changed_by="Ben")
        _, body = await _poll(coord, since=cursor, **how)
        assert attributes(body) == ({"_removed": ["changed_by"]} if diffs else {"friendly_name": "Front"})

    asyncio.run(go())


def test_a_slim_cover_says_which_tilts_are_open_and_closed(coordinator) -> None:
    """The watch's Tilt page is slim. A cover of an older Home Assistant says
    neither, and gets neither."""
    _, hass, coord = coordinator
    old = {"current_position": 0, "current_tilt_position": 100, "supported_features": 255}

    async def go():
        _set(hass, coord, "cover.old", "closed", **old, supported_speeds=["slow"])
        _set(hass, coord, "cover.new", "closed", **old, open_tilt_position=50, closed_tilt_positions=[0, 100])
        _, body = await _poll(coord, entities=["cover.old", "cover.new"])
        assert _event(body, "cover.old")["attributes"] == old
        assert _event(body, "cover.new")["attributes"] == {**old, "open_tilt_position": 50, "closed_tilt_positions": [0, 100]}

    asyncio.run(go())


def test_a_change_and_the_first_whole_set_are_one_event(coordinator) -> None:
    _, hass, coord = coordinator

    async def go():
        _set(hass, coord, LOCK, "locked", changed_by="Ann")
        _, body = await _poll(coord, entities=[LOCK])
        _set(hass, coord, LOCK, "unlocked", changed_by="Ben")
        _, body = await _poll(coord, since=body["next_cursor"], entities=[LOCK], whole=[LOCK])
        event = _event(body, LOCK)
        assert (event["state"], event["attributes"], event["attrs_full"]) == ("unlocked", {"changed_by": "Ben"}, True)
        assert (await _poll(coord, since=body["next_cursor"]))[0] == 204

    asyncio.run(go())


def test_nothing_more_to_say_is_not_said(coordinator) -> None:
    _, hass, coord = coordinator

    async def go():
        _set(hass, coord, LOCK, "locked", friendly_name="Front")
        _, body = await _poll(coord, entities=[LOCK])
        # Slim already, or not there, or not in the list of entities.
        whole = [LOCK, "sensor.gone", "sensor.other"]
        assert (await _poll(coord, since=body["next_cursor"], entities=[LOCK, "sensor.gone"], whole=whole))[0] == 204
        assert coord._sessions["w1"].whole == {LOCK, "sensor.gone"}
        assert coord._sessions["w1"].whole_due == set()

    asyncio.run(go())


def test_what_a_lost_reply_carried_is_sent_again(coordinator) -> None:
    _, hass, coord = coordinator

    async def go():
        _set(hass, coord, LOCK, "locked", changed_by="Ann")
        _, body = await _poll(coord, entities=[LOCK])
        await _poll(coord, since=body["next_cursor"], entities=[LOCK], whole=[LOCK])
        # The device never read that. It starts over with its attributes.
        _, body = await _poll(coord, since=body["next_cursor"], entities=[LOCK], whole=[LOCK], attrs_reset=True)
        assert _event(body, LOCK)["attributes"] == {"changed_by": "Ann"}
        # An older reply was lost: seen from the cursor.
        cursor = body["next_cursor"]
        _set(hass, coord, "sensor.other", "1")
        _set(hass, coord, LOCK, "unlocked", changed_by="Ben")
        await _poll(coord, since=cursor)
        _, body = await _poll(coord, since=cursor)
        event = _event(body, LOCK)
        assert (event["attributes"], event["attrs_full"]) == ({"changed_by": "Ben"}, True)

    asyncio.run(go())


def test_a_first_whole_set_that_never_arrived_is_sent_again_though_nothing_changed(coordinator) -> None:
    _, hass, coord = coordinator

    async def go():
        _set(hass, coord, LOCK, "locked", changed_by="Ann")
        _set(hass, coord, PRICE, "1", raw_today=HOURS)
        both = [LOCK, PRICE]
        _, body = await _poll(coord, entities=both, whole=[PRICE])
        cursor = body["next_cursor"]
        _, lost = await _poll(coord, since=cursor, entities=both, whole=both)
        assert _event(lost, LOCK)["attributes"] == {"changed_by": "Ann"} and lost["next_cursor"] > cursor
        # Wrist down before it was read: the same poll once more, with the
        # list and without. What had arrived before stays out of it.
        for lists in ({"entities": both, "whole": both}, {}):
            status, body = await _poll(coord, since=cursor, **lists)
            assert status == 200 and [event["entity_id"] for event in body["events"]] == [LOCK]
            assert _event(body, LOCK)["attributes"] == {"changed_by": "Ann"}
        # It arrived now. Another device's cursor is still good.
        assert (await _poll(coord, since=body["next_cursor"], entities=both, whole=both))[0] == 204
        assert (await _poll(coord, since=cursor, entities=both, watch="w2"))[0] == 204
        _set(hass, coord, LOCK, "unlocked", changed_by="Ann")
        _, body = await _poll(coord, since=body["next_cursor"])
        assert _event(body, LOCK)["attributes"] == {}

    asyncio.run(go())


def test_a_device_back_after_its_session_ended_gets_only_what_it_lacks(coordinator) -> None:
    module, hass, coord = coordinator
    both = {"entities": [LOCK, PRICE], "whole": [LOCK, PRICE]}

    def away():
        coord._sessions["w1"].last_seen -= module.SESSION_TTL + timedelta(minutes=1)

    async def back(cursor, **more):
        _, body = await _poll(coord, since=cursor, **more)
        assert body["need_entities"] is True and body["next_cursor"] == cursor
        return await _poll(coord, since=cursor, **{**both, **more})

    async def go():
        _set(hass, coord, LOCK, "locked", changed_by="Ann")
        _set(hass, coord, PRICE, "1", raw_today=HOURS)
        _, body = await _poll(coord, **both)
        cursor = body["next_cursor"]
        assert (await _poll(coord, since=cursor))[0] == 204
        away()
        assert (await back(cursor))[0] == 204
        # What changed meanwhile comes whole.
        away()
        _set(hass, coord, LOCK, "unlocked", changed_by="Ben")
        _, body = await back(cursor)
        event = _event(body, LOCK)
        assert len(body["events"]) == 1 and (event["attributes"], event["attrs_full"]) == ({"changed_by": "Ben"}, True)
        # One that emptied its cache, or is no lean one, starts over.
        for how in ({"attrs_reset": True}, {"lean": False}):
            cursor = body["next_cursor"]
            assert (await _poll(coord, since=cursor))[0] == 204
            away()
            _, body = await back(cursor, **how)
            assert {event["entity_id"] for event in body["events"]} == {LOCK, PRICE}
        # One that no longer had it in its list, too.
        cursor = body["next_cursor"]
        await _poll(coord, since=cursor, entities=[LOCK], whole=[LOCK])
        away()
        _, body = await back(cursor)
        assert [event["entity_id"] for event in body["events"]] == [PRICE]
        # Gone for a day, or taken off the home: nothing is kept.
        away()
        coord._whole_held["w1"].last_seen -= module.WHOLE_HELD_TTL
        coord._prune_sessions()
        assert not coord._whole_held

    asyncio.run(go())


def test_a_full_page_of_changes_comes_before_the_whole_sets(coordinator, monkeypatch) -> None:
    module, hass, coord = coordinator

    async def go():
        _set(hass, coord, LOCK, "locked", changed_by="Ann")
        _, body = await _poll(coord, entities=[LOCK, "light.a"])
        monkeypatch.setattr(module, "MAX_EVENTS_PER_RESPONSE", 1)
        _set(hass, coord, "light.a", "on")
        _set(hass, coord, LOCK, "unlocked", changed_by="Ben")
        _set(hass, coord, LOCK, "locked", changed_by="Cat")
        said = []
        _, body = await _poll(coord, since=body["next_cursor"], entities=[LOCK, "light.a"], whole=[LOCK])
        for _ in range(4):
            said += [(event["entity_id"], event["state"]) for event in body["events"]]
            status, more = await _poll(coord, since=body["next_cursor"])
            if status == 204:
                break
            body = more
        assert said == [("light.a", "on"), (LOCK, "unlocked"), (LOCK, "locked")]

    asyncio.run(go())


def test_what_never_goes(coordinator) -> None:
    module, hass, coord = coordinator

    async def go():
        long = "x" * module.WHOLE_ATTRIBUTE_MAX_BYTES
        _set(
            hass, coord, "camera.door", "idle",
            access_token="s3cret", entity_picture="/api/p", motion_detection=True, api_key="k",
            huge=2**70, broken="\ud800", long=long, deep={"list": [long]}, some={"list": [1, "a", None, 0.5]},
        )
        _set(hass, coord, "media_player.tv", "on", source_list=[long], access_token="s3cret")
        _, body = await _poll(coord, entities=["camera.door", "media_player.tv"], whole=["camera.door", "media_player.tv"])
        assert _event(body, "camera.door")["attributes"] == {
            "entity_picture": "/api/p", "motion_detection": True, "some": {"list": [1, "a", None, 0.5]},
        }
        # The slim set is never made smaller.
        assert _event(body, "media_player.tv")["attributes"] == {"source_list": [long]}
        # One value for every session that wants it, built once.
        _set(hass, coord, "camera.door", "recording", brand="B", access_token="n3w")
        _, body = await _poll(coord, since=body["next_cursor"])
        event = _event(body, "camera.door")
        assert event["attributes"]["brand"] == "B" and "n3w" not in json.dumps(body)
        assert coord._events[-1].payload["new_state"]["attributes"]["access_token"] == "n3w"

    asyncio.run(go())


def test_the_session_forgets_them_with_its_list(coordinator) -> None:
    _, hass, coord = coordinator

    async def go():
        _set(hass, coord, LOCK, "locked", changed_by="Ann")
        await _poll(coord, entities=[LOCK], whole=[LOCK])
        _, body = await _poll(coord, since=1, config_hash="new")
        assert body["need_entities"] is True
        assert coord._sessions["w1"].whole == set()

    asyncio.run(go())


@pytest.mark.parametrize("slim", [True, False])
@pytest.mark.parametrize("compact", [True, False])
def test_every_state_says_when_it_last_changed(coordinator, slim, compact) -> None:
    _, hass, coord = coordinator

    async def go():
        state = _set(hass, coord, LOCK, "locked")
        state.last_changed = state.last_updated - timedelta(minutes=12)
        _, body = await _poll(coord, entities=[LOCK], slim=slim, compact=compact)
        event = _event(body, LOCK)
        for held in (event,) if compact else (event, event["new_state"]):
            assert held["last_updated"] - held["last_changed"] == pytest.approx(720)
        moved = _set(hass, coord, LOCK, "unlocked")
        _, body = await _poll(coord, since=body["next_cursor"], slim=slim, compact=compact)
        event = _event(body, LOCK)
        for held in (event,) if compact else (event, event["new_state"]):
            assert held["last_changed"] == moved.last_changed.timestamp()

    asyncio.run(go())
