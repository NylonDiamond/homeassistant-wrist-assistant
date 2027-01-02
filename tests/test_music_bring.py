"""Unit tests for Bring It Here (``music_bring.py``): what is offered, which
way it goes, and that the old player goes on when the new one stays quiet."""

from __future__ import annotations

import asyncio
import sys
import types
from types import SimpleNamespace

import pytest
from device_lookup_loader import load_beside

GROUPING = 524288


@pytest.fixture(scope="module")
def music():
    load_beside("house")
    return load_beside("music_bring")


def player(name, area, state="idle", platform="sonos", **attributes):
    attributes.setdefault("supported_features", GROUPING)
    return {
        "entity_id": f"media_player.{name}",
        "name": name.replace("_", " ").title(),
        "platform": platform,
        "area_id": area,
        "state": state,
        "attributes": attributes,
    }


def test_music_assistant_moves_the_queue_and_the_rest_joins(music):
    queue = music.plan_here(
        [
            player("den", "den", "playing", "music_assistant", media_title="Song", media_artist="Band", app_id="music_assistant"),
            player("kitchen", "kitchen", platform="music_assistant", supported_features=0),
        ],
        "kitchen",
    )
    assert queue == {
        "from": [{"entity_id": "media_player.den", "name": "Den", "way": "queue", "title": "Song", "artist": "Band"}],
        "to": {"entity_id": "media_player.kitchen", "name": "Kitchen"},
    }
    join = music.plan_here([player("den", "den", "playing"), player("kitchen", "kitchen")], "kitchen")
    assert [row["way"] for row in join["from"]] == ["join"]


@pytest.mark.parametrize(
    "source",
    [
        {"platform": "cast"},
        {"supported_features": 0},
        {"device_class": "tv"},
        {"state": "paused"},
        {"state": "unavailable"},
    ],
)
def test_what_cannot_go_on_is_not_offered(music, source):
    source = {"state": "playing", **source}
    here = music.plan_here([player("den", "den", **source), player("kitchen", "kitchen")], "kitchen")
    assert here["from"] == []
    assert here["to"] == {"entity_id": "media_player.kitchen", "name": "Kitchen"}


def test_never_to_a_tv_or_nothing(music):
    den = player("den", "den", "playing")
    assert music.plan_here([den, player("kitchen_tv", "kitchen")], "kitchen") == {"from": [], "to": None}
    assert music.plan_here([den], "kitchen") == {"from": [], "to": None}
    assert music.plan_here([den, player("kitchen", "kitchen", "unavailable")], "kitchen")["to"] is None


def test_a_line_in_of_music_assistant_has_no_queue(music):
    den = player("den", "den", "playing", "music_assistant", app_id="line_in", supported_features=0)
    here = music.plan_here([den, player("kitchen", "kitchen", platform="music_assistant")], "kitchen")
    assert here["from"] == []


def test_a_group_is_one_row_and_one_that_plays_here_is_none(music):
    group = ["media_player.den", "media_player.hall"]
    players = [
        player("den", "den", "playing", group_members=group),
        player("hall", "hall", "playing", group_members=group),
        player("kitchen", "kitchen"),
    ]
    assert [row["entity_id"] for row in music.plan_here(players, "kitchen")["from"]] == ["media_player.den"]
    players[0]["attributes"]["group_members"] = [*group, "media_player.kitchen"]
    players[1]["attributes"]["group_members"] = [*group, "media_player.kitchen"]
    assert music.plan_here(players, "kitchen")["from"] == []


def test_the_speaker_most_of_it_can_go_to_is_picked(music):
    players = [
        player("den", "den", "playing"),
        player("amp", "kitchen", platform="cast"),
        player("sonos_kitchen", "kitchen"),
    ]
    assert music.plan_here(players, "kitchen")["to"]["entity_id"] == "media_player.sonos_kitchen"


def test_arrived(music):
    assert music.arrived("playing", {}, "queue", "media_player.den", "Song", False)
    assert not music.arrived("buffering", {}, "queue", "media_player.den", "Song", False)
    # It played its own thing before: only the other's song counts.
    assert not music.arrived("playing", {"media_title": "Old"}, "queue", "media_player.den", "Song", True)
    assert music.arrived("playing", {"media_title": "Song"}, "queue", "media_player.den", "Song", True)
    assert not music.arrived("playing", {"group_members": []}, "join", "media_player.den", None, True)
    assert music.arrived("playing", {"group_members": ["media_player.den"]}, "join", "media_player.den", None, True)


# ── with players that answer ──────────────────────────────────────────


class Home:
    """States, services and the one helper ``music_bring`` uses."""

    def __init__(self, music, monkeypatch, players, act):
        self.all = {one["entity_id"]: one for one in players}
        self.calls = []
        self.tasks = []
        self.contexts = []
        self.act = act
        self.data = {}
        self.listeners = []
        self.states = SimpleNamespace(get=self.get)
        self.services = SimpleNamespace(async_call=self.call)
        core, event = types.ModuleType("homeassistant.core"), types.ModuleType("homeassistant.helpers.event")
        core.callback = lambda function: function

        def track(_hass, _ids, listener):
            self.listeners.append(listener)
            return lambda: self.listeners.remove(listener)

        event.async_track_state_change_event = track
        for name in ("homeassistant", "homeassistant.helpers"):
            if name not in sys.modules:
                monkeypatch.setitem(sys.modules, name, types.ModuleType(name))
        monkeypatch.setitem(sys.modules, "homeassistant.core", core)
        monkeypatch.setitem(sys.modules, "homeassistant.helpers.event", event)
        monkeypatch.setattr(music, "_players", lambda _hass, _user: list(self.all.values()))
        monkeypatch.setattr(music, "ARRIVE_S", 0.1)
        monkeypatch.setattr(music, "LEAVE_S", 0.05)

    def get(self, entity_id):
        found = self.all.get(entity_id)
        return SimpleNamespace(state=found["state"], attributes=found["attributes"]) if found else None

    def set(self, name, state=None, **attributes):
        one = self.all[f"media_player.{name}"]
        self.all[one["entity_id"]] = {**one, "state": state or one["state"], "attributes": {**one["attributes"], **attributes}}
        for listener in list(self.listeners):
            listener(None)

    async def call(self, domain, service, data, blocking, context):
        self.calls.append((service, data["entity_id"].split(".")[1]))
        self.tasks.append(asyncio.current_task())
        self.contexts.append(context)
        self.last = data
        self.act(self, service, data["entity_id"].split(".")[1])

    def async_create_task(self, coro, name=None):
        return asyncio.get_running_loop().create_task(coro, name=name)


def _bring_in(music, home, source="den", target="kitchen"):
    return music.async_music_bring(home, f"media_player.{source}", f"media_player.{target}", None, "the op's")


def bring(music, home, source="den", target="kitchen"):
    return asyncio.run(_bring_in(music, home, source, target))


def test_a_queue_goes_over_and_the_old_one_stops(music, monkeypatch):
    def act(home, service, name):
        if service == "transfer_queue":
            home.set("den", "idle")
            home.set("kitchen", "playing")

    home = Home(music, monkeypatch, [player("den", "den", "playing", "music_assistant"), player("kitchen", "kitchen", platform="music_assistant")], act)
    assert bring(music, home) == {"playing": True}
    assert home.calls == [("transfer_queue", "kitchen")]
    assert home.last["source_player"] == "media_player.den"


def test_a_queue_that_does_not_play_here_goes_back(music, monkeypatch):
    def act(home, service, name):
        if service == "transfer_queue":
            home.set("den", "playing" if name == "den" else "idle")

    home = Home(music, monkeypatch, [player("den", "den", "playing", "music_assistant"), player("kitchen", "kitchen", platform="music_assistant")], act)
    assert bring(music, home) == {"playing": False}
    assert home.calls == [("transfer_queue", "kitchen"), ("transfer_queue", "den")]
    assert home.get("media_player.den").state == "playing"


def test_a_join_lets_the_old_one_go_and_keeps_the_others(music, monkeypatch):
    def act(home, service, name):
        if service == "join":
            home.group = home.last["group_members"]
            home.set("kitchen", "playing")
        elif service == "unjoin" and name == "den":
            home.set("den", "idle")

    group = ["media_player.den", "media_player.hall"]
    home = Home(music, monkeypatch, [player("den", "den", "playing", group_members=group), player("kitchen", "kitchen")], act)
    assert bring(music, home) == {"playing": True}
    assert home.group == ["media_player.hall", "media_player.kitchen"]
    assert home.calls == [("join", "den"), ("unjoin", "den")]
    # Put It Back takes each call for this op's: one context, a named task for each.
    assert home.contexts == ["the op's"] * 2
    assert len(set(home.tasks)) == 2
    assert all(task.get_name().startswith("wrist_assistant_") for task in home.tasks)


def test_a_group_that_dies_without_its_leader_plays_on_there(music, monkeypatch):
    def act(home, service, name):
        if service == "join":
            home.set("kitchen", "playing")
        elif service == "unjoin":
            home.set("den", "idle")
            home.set("kitchen", "idle")
        elif service == "media_play":
            home.set(name, "playing")

    monkeypatch.setattr(music.asyncio, "wait_for", _quick(asyncio.wait_for))
    home = Home(music, monkeypatch, [player("den", "den", "playing"), player("kitchen", "kitchen")], act)
    assert bring(music, home) == {"playing": False}
    assert home.calls[-1] == ("media_play", "den")
    assert home.get("media_player.den").state == "playing"


def test_a_failed_call_says_so_and_the_old_one_plays_on(music, monkeypatch):
    def act(home, service, name):
        if service == "join":
            raise RuntimeError("no")

    home = Home(music, monkeypatch, [player("den", "den", "playing"), player("kitchen", "kitchen")], act)
    assert bring(music, home) == {"playing": False}
    assert home.calls == [("join", "den")]


def test_one_that_joined_and_stayed_quiet_leaves_again(music, monkeypatch):
    def act(home, service, name):
        if service == "join":
            home.set("kitchen", "idle", group_members=["media_player.den", "media_player.kitchen"])

    home = Home(music, monkeypatch, [player("den", "den", "playing"), player("kitchen", "kitchen")], act)
    assert bring(music, home) == {"playing": False}
    assert home.calls == [("join", "den"), ("unjoin", "kitchen")]


@pytest.mark.parametrize("fails", [True, False])
def test_one_that_still_leads_the_group_is_not_paused(music, monkeypatch, fails):
    """A pause of the leader would stop this room too: both play on."""

    def act(home, service, name):
        if service == "join":
            home.set("kitchen", "playing", group_members=["media_player.den", "media_player.kitchen"])
        elif service == "unjoin" and fails:
            raise RuntimeError("no")

    home = Home(music, monkeypatch, [player("den", "den", "playing"), player("kitchen", "kitchen")], act)
    assert bring(music, home) == {"playing": True}
    assert home.calls == [("join", "den"), ("unjoin", "den")]


def test_one_that_left_and_plays_on_alone_is_paused(music, monkeypatch):
    def act(home, service, name):
        if service == "join":
            home.set("kitchen", "playing", group_members=["media_player.den", "media_player.kitchen"])
        elif service == "unjoin":
            home.set("kitchen", group_members=["media_player.kitchen"])

    home = Home(music, monkeypatch, [player("den", "den", "playing"), player("kitchen", "kitchen")], act)
    assert bring(music, home) == {"playing": True}
    assert home.calls[-1] == ("media_pause", "den")


@pytest.mark.parametrize("titles", [({}, {}), ({"media_title": "Old"}, {"media_title": "Next"})])
def test_a_queue_over_one_that_played_counts_without_its_title(music, monkeypatch, titles):
    """A stream with no title, or a song that ended on the way."""
    before, after = titles

    def act(home, service, name):
        if service == "transfer_queue":
            home.set("den", "idle")
            home.set("kitchen", "playing", **after)

    players = [
        player("den", "den", "playing", "music_assistant", **before),
        player("kitchen", "kitchen", "playing", "music_assistant", media_title="Mine"),
    ]
    home = Home(music, monkeypatch, players, act)
    # The end of the call is what tells it, so nothing may wait for the time to run out.
    monkeypatch.setattr(music, "ARRIVE_S", 30)
    assert asyncio.run(asyncio.wait_for(_bring_in(music, home), 5)) == {"playing": True}
    assert home.calls == [("transfer_queue", "kitchen")]


def test_a_queue_that_stayed_with_the_old_one_is_not_here(music, monkeypatch):
    players = [
        player("den", "den", "playing", "music_assistant"),
        player("kitchen", "kitchen", "playing", "music_assistant", media_title="Mine"),
    ]
    home = Home(music, monkeypatch, players, lambda *_: None)
    assert bring(music, home) == {"playing": False}
    assert home.calls == [("transfer_queue", "kitchen")]


def test_refusals(music, monkeypatch):
    home = Home(music, monkeypatch, [player("den", "den", "playing"), player("kitchen_tv", "kitchen"), player("kitchen", "kitchen")], lambda *_: None)
    for source, target, code in (
        ("den", "nowhere", "not_permitted"),
        ("den", "kitchen_tv", "not_found"),
        ("kitchen", "den", "not_found"),
    ):
        with pytest.raises(Exception) as caught:
            bring(music, home, source, target)
        assert caught.value.code == code
    home.data[music.DATA_KEY] = {"media_player.den"}
    with pytest.raises(Exception) as caught:
        bring(music, home)
    assert caught.value.code == "busy"
    assert home.calls == []


def _quick(wait_for):
    return lambda awaitable, seconds: wait_for(awaitable, min(seconds, 0.05))
