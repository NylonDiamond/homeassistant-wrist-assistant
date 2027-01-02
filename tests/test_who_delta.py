"""Who uses a device, on its poll (``DeltaCoordinator.attach_who``)."""

from __future__ import annotations

import asyncio

from test_delta_coordinator_inprocess import _poll, coordinator  # noqa: F401


def _way(name: str) -> dict:
    return {"way": name, "pages": None, "opens_doors": False, "digits": 4, "hash": f"hash-{name}"}


def test_a_device_hears_its_way_once_per_change(coordinator) -> None:  # noqa: F811
    module, _hass, coord = coordinator
    ways = {"w1": _way("everyone")}
    coord.attach_who(ways.get)
    held = lambda value: module.HeldConfig(who=value)  # noqa: E731

    async def run() -> None:
        _, body = await _poll(coord, entities=[], held=held(""))
        assert body["who"] == _way("everyone")
        cursor = body["next_cursor"]
        # It holds it: the poll waits, and says nothing of it.
        parked = asyncio.create_task(_poll(coord, since=cursor, held=held("hash-everyone"), timeout=5))
        await asyncio.sleep(0.05)
        assert not parked.done()
        ways["w1"] = _way("kids")
        coord.who_changed()
        status, body = await asyncio.wait_for(parked, 2)
        assert status == 200 and body["who"] == _way("kids")
        # That reply was lost: the next poll is told at once, but only once.
        status, body = await _poll(coord, since=cursor, held=held("hash-everyone"), timeout=5)
        assert status == 204 or body["who"] == _way("kids")
        # There and back, and there again.
        ways["w1"] = _way("everyone")
        coord.who_changed()
        ways["w1"] = _way("kids")
        coord.who_changed()
        status, body = await _poll(coord, since=cursor, held=held("hash-everyone"), timeout=5)
        assert status == 200 and body["who"] == _way("kids")

    asyncio.run(run())


def test_an_older_app_and_a_device_without_ways_hear_nothing(coordinator) -> None:  # noqa: F811
    module, _hass, coord = coordinator
    coord.attach_who({"w1": _way("kids")}.get)

    async def run() -> None:
        for watch_id, held in (("w1", None), ("w1", module.HeldConfig()), ("pad", module.HeldConfig(who=""))):
            _, body = await _poll(coord, watch_id=watch_id, entities=[], held=held)
            assert "who" not in body

    asyncio.run(run())


def test_a_lean_reply_carries_it_too(coordinator) -> None:  # noqa: F811
    module, _hass, coord = coordinator
    coord.attach_who({"w1": _way("kids")}.get)

    async def run() -> None:
        _, body = await _poll(coord, entities=[], lean=True, held=module.HeldConfig(who="hash-everyone"))
        assert body["who"] == _way("kids")
        _, body = await _poll(coord, entities=[], lean=True, held=module.HeldConfig(who="hash-kids"))
        assert "who" not in body

    asyncio.run(run())
