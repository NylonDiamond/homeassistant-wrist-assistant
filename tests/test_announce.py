"""Tests for saying words in rooms (``announce.py``), with stubbed Home
Assistant modules: which device says it, who may, how loud and back again, and
that the words are in no log line.
"""

from __future__ import annotations

import asyncio
import importlib
import logging
import sys
import types
from pathlib import Path
from types import SimpleNamespace

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_announce_pkg"
KITCHEN, DEN, BATH = "media_player.kitchen", "media_player.den", "media_player.bath"
SATELLITE = "assist_satellite.bath"
WORDS = "Dinner is ready"
# Each thing's device.
DEVICES = {KITCHEN: "k", DEN: "d", BATH: "b", SATELLITE: "b"}


class _Hass:
    def __init__(self) -> None:
        self.data: dict = {}
        self.calls: list[tuple] = []
        self.fails: set[str] = set()
        self.slow: set[str] = set()
        self.later: list = []
        self.stops: list = []
        self.held = {
            KITCHEN: ("idle", {"volume_level": 0.2, "supported_features": 4}), DEN: ("off", {"supported_features": 0}),
            BATH: ("idle", {"volume_level": 0.3, "supported_features": 4}), SATELLITE: ("idle", {"supported_features": 1}),
            "tts.cloud": ("unknown", {}), "tts.piper": ("unknown", {}),
        }
        self.states = SimpleNamespace(get=self._state, async_all=lambda domain: [
            self._state(one) for one in self.held if one.startswith(domain + ".")])
        self.auth = SimpleNamespace(async_get_user=self._user)
        self.services = SimpleNamespace(async_call=self._call)
        self.bus = SimpleNamespace(async_listen_once=lambda event, heard: self.stops.append((event, heard)))

    def _state(self, entity_id):
        held = self.held.get(entity_id)
        return held and SimpleNamespace(entity_id=entity_id, state=held[0], attributes=held[1])

    async def _user(self, user_id):
        may = {"all": set(self.held), "guest": {KITCHEN, BATH}, "gone": set()}.get(user_id)
        return None if may is None else SimpleNamespace(
            is_active=user_id != "gone", permissions=SimpleNamespace(check_entity=lambda one, policy: policy == "control" and one in may))

    async def _call(self, domain, service, data, blocking, context):
        assert blocking
        where = data.get("media_player_entity_id", [data.get("entity_id")])[0]
        self.calls.append((f"{domain}.{service}", where, data, context))
        if where in self.slow and service == "speak":
            await asyncio.sleep(3600)
        if where in self.fails and service in ("speak", "announce"):
            raise RuntimeError(f"could not say {data.get('message')}")
        if service == "volume_set":
            self.held[where][1]["volume_level"] = data["volume_level"]

    def async_create_task(self, work):
        return asyncio.get_running_loop().create_task(work)

    def volumes(self, where=KITCHEN) -> list[float]:
        return [data["volume_level"] for name, one, data, _ in self.calls if name == "media_player.volume_set" and one == where]

    def said(self) -> list[tuple[str, str]]:
        return [(name, where) for name, where, _, _ in self.calls if name != "media_player.volume_set"]


@pytest.fixture
def an(monkeypatch):
    def stub(name: str, **held) -> None:
        module = types.ModuleType(name)
        module.__path__ = []
        for key, value in held.items():
            setattr(module, key, value)
        monkeypatch.setitem(sys.modules, name, module)

    def later(hass, seconds, act):
        one = [seconds, act]
        hass.later.append(one)
        return lambda: hass.later.remove(one) if one in hass.later else None

    entries = {one: SimpleNamespace(entity_id=one, device_id=device) for one, device in DEVICES.items()}
    registry = SimpleNamespace(
        async_get=lambda hass: SimpleNamespace(async_get=entries.get),
        async_entries_for_device=lambda _, device: [one for one in entries.values() if one.device_id == device],
    )
    for name in ("homeassistant", "homeassistant.auth", "homeassistant.auth.permissions", "homeassistant.components"):
        stub(name)
    stub("homeassistant.core", HomeAssistant=object, callback=lambda f: f)
    stub("homeassistant.auth.permissions.const", POLICY_CONTROL="control")
    stub("homeassistant.helpers", entity_registry=registry)
    stub("homeassistant.helpers.event", async_call_later=later)
    stub("homeassistant.components.assist_pipeline", async_get_pipeline=lambda hass: SimpleNamespace(
        tts_engine="tts.piper", tts_language="en-US", tts_voice="amy"))
    package = types.ModuleType(_PKG)
    package.__path__ = [str(_DIR)]
    monkeypatch.setitem(sys.modules, _PKG, package)
    stub(f"{_PKG}.const", DOMAIN="wrist_assistant")
    yield importlib.import_module(f"{_PKG}.announce")
    sys.modules.pop(f"{_PKG}.announce", None)


@pytest.fixture
def hass():
    return _Hass()


def _say(an, hass, rooms, text=WORDS, by="all", **more):
    return asyncio.run(an.announcer(hass).async_announce(rooms, text, by, "ctx", **more))


def _refusal(an, hass, *args, **more) -> str:
    with pytest.raises(an.AnnounceError) as refused:
        _say(an, hass, *args, **more)
    assert hass.calls == [], "a refusal said something"
    return refused.value.code


def _over(hass) -> list[float]:
    """The words are over: every wait that is left ends."""
    waits = [one[0] for one in hass.later]

    async def run():
        for one in list(hass.later):
            await one[1](None)
    asyncio.run(run())
    return waits


def test_a_satellite_says_it_itself_and_a_speaker_by_a_voice(an, hass) -> None:
    assert _say(an, hass, [KITCHEN, BATH, KITCHEN], " Dinner\n is  ready ") == {"said": [KITCHEN, BATH], "failed": []}
    assert sorted(hass.said()) == [("assist_satellite.announce", SATELLITE), ("tts.speak", KITCHEN)]
    [spoken] = [data for name, _, data, _ in hass.calls if name == "tts.speak"]
    assert spoken == {
        "entity_id": "tts.piper", "language": "en-US", "options": {"voice": "amy"}, "media_player_entity_id": [KITCHEN], "message": WORDS,
    }
    assert {context for *_, context in hass.calls} == {"ctx"} and hass.volumes() == []


def test_a_room_that_is_named_twice_says_it_once(an, hass) -> None:
    assert _say(an, hass, [SATELLITE, BATH]) == {"said": [SATELLITE, BATH], "failed": []}
    assert hass.said() == [("assist_satellite.announce", SATELLITE)]
    # Music Assistant's own player of the same speaker.
    hass.calls.clear()
    hass.held[KITCHEN][1]["friendly_name"] = "Kitchen"
    hass.held["media_player.mass"] = ("idle", {"friendly_name": "Kitchen", "mass_player_type": "player"})
    assert _say(an, hass, ["media_player.mass", KITCHEN])["said"] == ["media_player.mass", KITCHEN]
    assert hass.said() == [("tts.speak", KITCHEN)]


def test_a_satellite_that_cannot_announce_leaves_it_to_its_speaker(an, hass) -> None:
    hass.held[SATELLITE] = ("idle", {"supported_features": 0})
    assert _say(an, hass, [SATELLITE])["said"] == [SATELLITE] and hass.said() == [("tts.speak", BATH)]


def test_a_room_that_is_away_or_fails_is_named(an, hass, caplog) -> None:
    caplog.set_level(logging.DEBUG, logger=_PKG)
    hass.held[DEN] = ("unavailable", {})
    hass.fails = {KITCHEN}
    reply = _say(an, hass, [KITCHEN, DEN, BATH, "media_player.nothere"], by=None, volume=60)
    assert reply == {"said": [BATH], "failed": [KITCHEN, DEN, "media_player.nothere"]}
    assert "RuntimeError" in caplog.text and "Dinner" not in caplog.text
    # The one that said nothing gets its volume back at once.
    assert _over(hass) == [0] and hass.volumes() == [0.6, 0.2]


def test_one_that_takes_long_still_says_it(an, hass, monkeypatch) -> None:
    monkeypatch.setattr(an, "SAY_WAIT_S", 0.05)
    hass.slow = {KITCHEN}
    assert _say(an, hass, [KITCHEN]) == {"said": [KITCHEN], "failed": []}


def test_who_may(an, hass) -> None:
    assert _refusal(an, hass, [KITCHEN, DEN], by="guest") == "not_permitted"
    assert _refusal(an, hass, [KITCHEN], by="gone") == _refusal(an, hass, [KITCHEN], by="nobody") == "not_permitted"
    assert _say(an, hass, [KITCHEN], by="guest")["said"] == [KITCHEN]
    # Its device's satellite is one this user may not control.
    hass.calls.clear()
    assert _say(an, hass, [BATH], by="guest")["said"] == [BATH] and hass.said() == [("tts.speak", BATH)]


@pytest.mark.parametrize("more", [
    {"rooms": []}, {"rooms": KITCHEN}, {"rooms": ["light.a"]}, {"rooms": [5]}, {"rooms": [KITCHEN + "\n"]}, {"rooms": ["all"]},
    {"rooms": [f"media_player.a{at}" for at in range(31)]}, {"text": ""}, {"text": " \n"}, {"text": None}, {"text": "x" * 251},
    {"volume": 0}, {"volume": 101}, {"volume": True}, {"volume": "60"}, {"volume": float("nan")}, {"volume": 10**400},
    {"voice": "light.a"}, {"voice": 5}, {"voice": ""},
])
def test_what_is_refused(an, hass, more) -> None:
    asked = {"rooms": [KITCHEN], "text": WORDS, **more}
    assert _refusal(an, hass, asked.pop("rooms"), asked.pop("text"), **asked) == "invalid"


def test_the_voice(an, hass, monkeypatch) -> None:
    def spoken(**more):
        hass.calls.clear()
        _say(an, hass, [KITCHEN], by=None, **more)
        return next(data["entity_id"] for name, _, data, _ in hass.calls if name == "tts.speak")

    assert spoken(voice="tts.cloud") == "tts.cloud" and spoken() == "tts.piper"
    # The assistant's is away, then there is no assistant.
    hass.held["tts.piper"] = ("unavailable", {})
    assert spoken() == "tts.cloud"
    monkeypatch.delitem(sys.modules, "homeassistant.components.assist_pipeline")
    assert spoken() == "tts.cloud"
    del hass.held["tts.cloud"]
    hass.calls.clear()
    assert _refusal(an, hass, [KITCHEN]) == "no_voice"
    # A satellite brings its own.
    assert _say(an, hass, [KITCHEN, BATH]) == {"said": [BATH], "failed": [KITCHEN]}


def test_not_too_often(an, hass) -> None:
    now = [1000.0]
    held = hass.data["wrist_assistant.announce"] = an.Announcer(hass, lambda: now[0])
    for _ in range(10):
        _say(an, hass, [KITCHEN])
    hass.calls.clear()
    assert _refusal(an, hass, [KITCHEN]) == "too_many"
    assert _say(an, hass, [KITCHEN], by="guest")["said"]
    now[0] += 60
    assert _say(an, hass, [KITCHEN])["said"] and len(held._sends["all"]) == 1


def test_it_is_loud_for_the_words_and_goes_back(an, hass) -> None:
    _say(an, hass, [KITCHEN, DEN, BATH], volume=55)
    names = [name for name, where, _, _ in hass.calls if where == KITCHEN]
    # Loud first. One that has no volume just says it, and so does a satellite.
    assert names == ["media_player.volume_set", "tts.speak"] and hass.volumes() == [0.55]
    assert hass.volumes(DEN) == hass.volumes(BATH) == []
    assert _over(hass) == [pytest.approx(5 + len(WORDS) / 11)] and hass.volumes() == [0.55, 0.2]
    # As loud already: left alone.
    hass.later.clear(), hass.calls.clear()
    _say(an, hass, [KITCHEN], volume=20)
    assert hass.volumes() == [] and hass.later == []


@pytest.mark.parametrize(("now", "goes_back"), [(0.55, True), (0.57, True), (None, True), (0.2, True), (0.4, False), (0.9, False)])
def test_a_volume_somebody_set_stays(an, hass, now, goes_back) -> None:
    _say(an, hass, [KITCHEN], volume=55)
    hass.held[KITCHEN][1]["volume_level"] = now
    _over(hass)
    assert hass.volumes() == ([0.55, 0.2] if goes_back else [0.55])


def test_words_over_words_go_back_to_the_first_volume(an, hass) -> None:
    _say(an, hass, [KITCHEN], volume=55)
    _say(an, hass, [KITCHEN], volume=80)
    # The first wait is off, or it would be low in the middle of the second.
    assert len(hass.later) == 1
    _over(hass)
    assert hass.volumes() == [0.55, 0.8, 0.2]


def test_a_stop_gives_every_volume_back(an, hass) -> None:
    _say(an, hass, [KITCHEN], volume=55)
    [(event, stop)] = hass.stops
    assert event == "homeassistant_stop"
    asyncio.run(stop(None))
    assert hass.volumes() == [0.55, 0.2] and hass.later == []
    asyncio.run(an.announcer(hass).async_shutdown())
    assert hass.volumes() == [0.55, 0.2]


def test_the_op_is_there() -> None:
    views, setup = ((_DIR / name).read_text() for name in ("wa_v2_views.py", "__init__.py"))
    assert '"announce": _op_announce,' in views and "register_capability(ANNOUNCE_CAPABILITY)" in setup
    assert "announcer(hass).async_shutdown()" in setup
