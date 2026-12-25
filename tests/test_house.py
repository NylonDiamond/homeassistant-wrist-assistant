"""Unit tests for Leaving and Hush (``house.py``).

The pure part needs nothing from Home Assistant, so it is loaded on its own.
Covered: what Leaving turns off and keeps, the switches it skips unless
added, what is never touched, the order, how Hush makes each player quiet,
when a hushed player still counts as hushed, and that a change answers with
what the players say after it, also when they are slow to say it.
"""

from __future__ import annotations

import asyncio
import importlib.util
import sys
import types
from pathlib import Path

import pytest

_PATH = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant" / "house.py"


@pytest.fixture(scope="module")
def house():
    spec = importlib.util.spec_from_file_location("wa_house_test", _PATH)
    module = importlib.util.module_from_spec(spec)
    sys.modules["wa_house_test"] = module
    spec.loader.exec_module(module)
    yield module
    sys.modules.pop("wa_house_test", None)


STATES = {
    "light.kitchen": ("on", {"friendly_name": "Kitchen ceiling"}),
    "light.porch": ("on", {"friendly_name": "Porch light"}),
    "light.hall": ("off", {"friendly_name": "Hall"}),
    "fan.office": ("on", {"friendly_name": "Office fan"}),
    "media_player.kitchen": ("playing", {"friendly_name": "Kitchen speaker", "supported_features": 1 | 4 | 8}),
    "media_player.bedroom": ("playing", {"friendly_name": "Bedroom speaker", "supported_features": 4 | 8}),
    "media_player.tv": ("paused", {"friendly_name": "Living Room TV", "supported_features": 1 | 256}),
    "media_player.radio": ("playing", {"friendly_name": "Old radio", "supported_features": 0}),
    "media_player.off": ("off", {"friendly_name": "Den TV", "supported_features": 256}),
    "switch.fridge": ("on", {"friendly_name": "Fridge plug"}),
    "switch.heater": ("on", {"friendly_name": "Heater plug"}),
    "light.member": ("on", {"friendly_name": "Lamp in a group"}),
    "light.setting": ("on", {"friendly_name": "LED setting"}),
    "light.gone": ("unavailable", {"friendly_name": "Gone"}),
    "light.secret": ("on", {"friendly_name": "Not mine"}),
    "sensor.temp": ("21", {"friendly_name": "Temperature"}),
}
ENTRIES = [{"entity_id": key} for key in STATES]
ENTRIES[list(STATES).index("light.member")] = {"entity_id": "light.member", "hidden": True}
ENTRIES[list(STATES).index("light.setting")] = {"entity_id": "light.setting", "category": "config"}


def plan(house, keep=(), add=()):
    return house.plan_house(
        ENTRIES,
        lambda entity_id: STATES.get(entity_id),
        lambda entity_id: entity_id != "light.secret",
        keep,
        add,
    )


def ids(rows):
    return [row["entity_id"] for row in rows]


def test_leaving_turns_off_lights_fans_and_players(house) -> None:
    result = plan(house)
    assert ids(result["leave"]) == [
        "light.kitchen",
        "light.porch",
        "fan.office",
        "media_player.bedroom",
        "media_player.kitchen",
        "media_player.tv",
        "media_player.radio",
    ]
    assert result["kept"] == []


def test_kept_things_stay_on(house) -> None:
    result = plan(house, keep=["light.porch"])
    assert "light.porch" not in ids(result["leave"])
    assert ids(result["kept"]) == ["light.porch"]


def test_switches_only_when_added(house) -> None:
    assert "switch.heater" not in ids(plan(house)["leave"])
    result = plan(house, add=["switch.heater"])
    assert ids(result["leave"])[-1] == "switch.heater"
    rules = {row["entity_id"]: row["rule"] for row in result["all"]}
    assert rules["switch.fridge"] == "skip"
    assert rules["switch.heater"] == "off"
    assert rules["light.hall"] == "off"


def test_never_touched(house) -> None:
    every = ids(plan(house)["all"])
    for entity_id in ("light.member", "light.setting", "light.gone", "light.secret", "sensor.temp"):
        assert entity_id not in every
    # An off thing is in the editor's list but not in Leaving's.
    assert "light.hall" in every
    assert "media_player.off" in every
    assert "media_player.off" not in ids(plan(house)["leave"])


def test_hush_how(house) -> None:
    assert house.hush_how(1 | 4 | 8) == "pause"
    assert house.hush_how(4 | 8) == "mute"
    assert house.hush_how(4) == "volume"
    assert house.hush_how(0) is None


def test_playing_lists_only_players_hush_can_quiet(house) -> None:
    playing = plan(house)["playing"]
    assert [(row["entity_id"], row["how"]) for row in playing] == [
        ("media_player.bedroom", "mute"),
        ("media_player.kitchen", "pause"),
    ]


def test_still_quiet(house) -> None:
    assert house.still_quiet("pause", "paused", {})
    assert not house.still_quiet("pause", "playing", {})
    assert house.still_quiet("mute", "playing", {"is_volume_muted": True})
    assert not house.still_quiet("mute", "playing", {"is_volume_muted": False})
    assert not house.still_quiet("mute", "off", {"is_volume_muted": True})
    assert house.still_quiet("volume", "playing", {"volume_level": 0})
    assert not house.still_quiet("volume", "playing", {"volume_level": 0.4})


def test_player_kind(house) -> None:
    assert house.player_kind({"device_class": "tv"}, "Den") == "tv"
    assert house.player_kind({"device_class": "speaker"}, "Den TV") == "speaker"
    assert house.player_kind({"device_class": "receiver"}, "Amp") == "speaker"
    assert house.player_kind({}, "[LG] webOS TV OLED48C2PUA") == "tv"
    assert house.player_kind({}, "Bedroom Nest") == "speaker"
    assert house.player_kind({}, "Tvorak speaker") == "speaker"


def test_keep_hushed(house) -> None:
    item = {"entity_id": "media_player.a", "how": "pause", "at": 100.0}
    # Asked a moment ago and not quiet yet, then too long ago.
    assert house.keep_hushed(dict(item), "playing", {}, 100.0 + house.HUSH_GRACE_S - 1)
    assert not house.keep_hushed(dict(item), "playing", {}, 100.0 + house.HUSH_GRACE_S)
    assert not house.keep_hushed(dict(item), "off", {}, 101.0)
    # Quiet once: when it plays again someone played it.
    assert house.keep_hushed(item, "paused", {}, 101.0)
    assert not house.keep_hushed(item, "playing", {}, 102.0)


# ── a change and its answer ───────────────────────────────────────────


class _SlowHome:
    """Players that say what they do ``late`` seconds after their call ends."""

    def __init__(self, late: float, players=("media_player.a", "media_player.b")) -> None:
        self.data: dict = {}
        self.late = late
        self.refuses: set[str] = set()
        self.table = {
            key: types.SimpleNamespace(state="playing", attributes={"friendly_name": key, "supported_features": 1 | 256})
            for key in players
        }
        self.states = types.SimpleNamespace(get=self.table.get)
        self.services = types.SimpleNamespace(async_call=self.call)
        self.listeners: list = []

    async def call(self, _domain, service, data, blocking, context) -> None:
        if data["entity_id"] in self.refuses:
            raise RuntimeError("no")
        to = {"media_pause": "paused", "media_play": "playing", "turn_off": "off"}[service]
        asyncio.get_running_loop().call_later(self.late, self.say, data["entity_id"], to)

    def say(self, entity_id, state) -> None:
        self.table[entity_id].state = state
        for listener in list(self.listeners):
            listener(None)

    def async_create_task(self, coro, name=None):
        return asyncio.get_running_loop().create_task(coro, name=name)


@pytest.fixture
def slow(house, monkeypatch):
    def stub(name: str, **attrs: object) -> None:
        module = types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)

    def track(home, _ids, listener):
        home.listeners.append(listener)
        return lambda: home.listeners.remove(listener)

    class Store:
        def __init__(self, *_args) -> None: ...

        async def async_load(self):
            return None

    for name in ("homeassistant", "homeassistant.auth", "homeassistant.auth.permissions", "homeassistant.helpers"):
        stub(name)
    stub("homeassistant.core", callback=lambda fn: fn)
    stub("homeassistant.auth.permissions.const", POLICY_CONTROL="control", POLICY_READ="read")
    stub("homeassistant.helpers.event", async_track_state_change_event=track)
    stub("homeassistant.helpers.storage", Store=Store)

    def plan_now(home, _user, _house):
        return house.plan_house(
            [{"entity_id": key} for key in home.table],
            lambda one: (home.table[one].state, home.table[one].attributes),
            lambda _one: True,
            (),
            (),
        )

    monkeypatch.setattr(house, "_plan", plan_now)
    monkeypatch.setattr(house, "_lockup", lambda *_: {})
    monkeypatch.setattr(house, "_lockup_public", lambda *_: {})
    monkeypatch.setattr(house, "SETTLE_S", 0.3)
    return _SlowHome


def test_hush_answers_when_the_players_are_quiet(house, slow) -> None:
    async def go():
        home = slow(0.05)
        reply = await house.async_house_hush(home, "hush", None, None)
        assert reply["changed"] == 2 and reply["playing"] == [] and len(reply["hushed"]) == 2
        reply = await house.async_house_hush(home, "play", None, None)
        assert reply["changed"] == 2 and len(reply["playing"]) == 2 and reply["hushed"] == []
        assert home.listeners == []

    asyncio.run(go())


def test_a_player_slower_than_the_wait_stays_hushed(house, slow) -> None:
    async def go():
        home = slow(0.5)
        reply = await house.async_house_hush(home, "hush", None, None)
        assert reply["playing"] == [] and ids(reply["hushed"]) == ["media_player.a", "media_player.b"]
        await asyncio.sleep(0.4)
        # A second tap can still play them again.
        assert len((await house.async_house(home, None, None))["hushed"]) == 2
        assert (await house.async_house_hush(home, "play", None, None))["changed"] == 2

    asyncio.run(go())


def test_a_player_that_refuses_is_not_hushed(house, slow) -> None:
    async def go():
        home = slow(0.01)
        home.refuses = {"media_player.a"}
        reply = await house.async_house_hush(home, "hush", None, None)
        assert reply["changed"] == 1
        assert ids(reply["playing"]) == ["media_player.a"] and ids(reply["hushed"]) == ["media_player.b"]

    asyncio.run(go())


def test_leaving_answers_when_the_players_are_off(house, slow) -> None:
    async def go():
        reply = await house.async_house_leave(slow(0.05), None, None, None)
        assert reply["changed"] == 2 and reply["playing"] == [] and reply["leave"] == []

    asyncio.run(go())
