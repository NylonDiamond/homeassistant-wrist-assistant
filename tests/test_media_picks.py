"""Unit tests for what a player can start (``media_picks.py``).

In-process with stubbed Home Assistant modules, as ``test_light_favorites.py``
loads the favorites, and a ``FakeHooks`` in place of Home Assistant. What a
real one answers is in ``test_media_picks_home.py``.

Covered: which sources are inputs, the kinds, the two levels of folders, Music
Assistant's favorites, one thing found twice, the limits in number and time,
what a failed part leaves, the start with and without its timer, a start that
is slow or fails late, what was started last, and the pictures.
"""

from __future__ import annotations

import asyncio
import base64
import io
from types import SimpleNamespace
from typing import Any

import pytest
import test_light_favorites as base
from PIL import Image

SPEAKER, TV = "media_player.kitchen", "media_player.den"
ALL = 1 | 128 | 256 | 512 | 2048 | 4096 | 131072


@pytest.fixture
def mod():
    with base.loaded_module():
        yield base._load_into_pkg("media_picks")


class FakeTimers:
    def __init__(self, hooks) -> None:
        self.hooks = hooks
        self.timers: dict[str, SimpleNamespace] = {}
        self.refuses = False
        self.softer = None

    def get(self, entity_id):
        return self.timers.get(entity_id)

    async def async_start(self, entity_id, minutes, end, user_id, *, until=None, softer=False, sound=None):
        if self.refuses:
            error = RuntimeError("no")
            error.code, error.message = "failed", "no"
            raise error
        ends_at = until if until is not None else self.hooks.clock + minutes * 60
        self.softer = softer
        self.timers[entity_id] = SimpleNamespace(
            ends_at=float(ends_at), end=end, user_id=user_id, softer=softer, sound=sound
        )
        return int(ends_at)

    async def async_change(self, entity_id, user_id, *, end=None):
        assert end == "cancel"
        del self.timers[entity_id]


class FakeHooks:
    def __init__(self, mod) -> None:
        self.mod = mod
        self.clock = 1_000_000.0
        self.states: dict[str, tuple[str, dict[str, Any]]] = {}
        self.tree: dict[str | None, Any] = {}
        self.files: dict[str, Any] = {}
        self.library: dict[str, Any] = {}
        self.calls: list[tuple[str, str, dict[str, Any]]] = []
        self.browsed: list[str | None] = []
        self.allowed = True
        self.fails: Exception | None = None
        self.slow: asyncio.Event | None = None
        self.on_call = lambda: None
        self.device: tuple[float, str] | None = None
        self.noted: list[tuple[str, dict[str, Any]]] = []
        self.home_timers: FakeTimers | None = FakeTimers(self)
        self.art: dict[str, bytes] = {}
        self.fetched: list[str] = []

    def now(self):
        return self.clock

    def state_of(self, entity_id):
        return self.states.get(entity_id)

    async def may_control(self, user_id, entity_id):
        return self.allowed

    async def call(self, domain, service, data, user_id, context):
        self.calls.append((domain, service, data))
        self.on_call()
        if self.slow is not None:
            await self.slow.wait()
        if self.fails is not None:
            raise self.fails

    @staticmethod
    async def _answer(found):
        if isinstance(found, Exception):
            raise found
        if found == "never":
            await asyncio.Event().wait()
        return found

    async def favorites(self, entity_id, media_type):
        return await self._answer(self.library.get(media_type, []))

    async def browse(self, entity_id, content_type, content_id):
        self.browsed.append(content_id)
        return await self._answer(self.tree[content_id])

    async def media_folder(self, content_id):
        return await self._answer(self.files[content_id])

    async def picture(self, entity_id, art):
        self.fetched.append(art)
        return self.art.get(art)

    async def in_thread(self, job, *args):
        return job(*args)

    def device_started(self, entity_id):
        return self.device

    def note_started(self, entity_id, play):
        self.noted.append((entity_id, play))

    def timers(self):
        return self.home_timers

    async def wait(self, seconds):
        self.calls.append(("wait", "", {}))


@pytest.fixture
def hooks(mod):
    made = FakeHooks(mod)
    made.states[SPEAKER] = ("idle", {
        "device_class": "speaker", "supported_features": 2048 | 4096, "source_list": ["Line-in", "Jazz24", "BBC 6"],
    })
    return made


@pytest.fixture
def picks(mod, hooks):
    return mod.MediaPicks(None, hooks)


def run(coro):
    return asyncio.run(coro)


def names(reply) -> list[str]:
    return [pick["name"] for pick in reply["picks"]]


def folder(mod, title, content_id, children=(), media_class="directory"):
    return mod.Node(title, media_class, "folder", content_id, can_expand=True, children=list(children))


def thing(mod, title, content_id=None, media_class="music", content_type="item", art=None):
    return mod.Node(title, media_class, content_type, content_id or title, can_play=True, thumbnail=art)


# ── names and kinds ───────────────────────────────────────────────────


def test_the_sockets_of_a_speaker_are_nothing_to_start(mod) -> None:
    for name in (
        "Line-in", "Line In 2", "TV", "HDMI 1", "HDMI 2 PlayStation", "AUX", "Optical", "Bluetooth", "CD", "CBL/SAT",
        "Blu-ray", "Phono", "Tuner", "USB", "Media Player", "Game", "AirPlay", "DVD/BD", "LineIn",
    ):
        assert mod.is_input(name), name
    for name in ("Jazz24", "BBC Radio 6", "TV Theme Radio", "Spotify", "Radio Paradise", "Game of Jazz", "Sunday", "Input Radio"):
        assert not mod.is_input(name), name


def test_the_sources(mod) -> None:
    def kinds(device_class, *sources, features=2048, **more):
        attributes = {"device_class": device_class, "supported_features": features, "source_list": list(sources), **more}
        return [(pick.name, pick.kind) for pick in mod.source_picks(attributes)]

    assert kinds("speaker", "Line-in", "Jazz24", "Spotify") == [("Jazz24", "radio"), ("Spotify", "app")]
    assert kinds("receiver", "CD", "Internet Radio", "Roon") == [("Internet Radio", "radio"), ("Roon", "app")]
    assert kinds("tv", "HDMI 1", "Netflix") == [("HDMI 1", "input"), ("Netflix", "input")]
    # Without a class, HDMI makes it a TV.
    assert kinds(None, "HDMI 1", "Netflix") == [("HDMI 1", "input"), ("Netflix", "input")]
    assert kinds("speaker", "Queue", mass_player_type="player") == []
    assert kinds("speaker", "Jazz24", features=0) == []
    assert mod.source_picks({"supported_features": 2048}) is None


def test_the_kinds(mod) -> None:
    def kind(folder, tv=False, **node):
        return mod.kind_of(mod.Node("x", **node), folder, tv)

    assert kind("favorites", media_class="genre") == "radio"
    assert kind("favorites", media_class="playlist") == "playlist"
    assert kind("playlist", media_class="directory") == "playlist"
    assert kind("favorites", media_class="track") == "song"
    assert kind("channel", tv=True, media_class="channel") == "channel"
    assert kind("channel", media_class="channel") == "radio"
    assert kind("film", tv=True, media_class="movie") == "film"
    assert kind("app", tv=True, media_class="app") == "app"
    assert kind("favorites", media_class="artist") is None
    assert kind("favorites", media_class="image") is None


def test_a_long_list_gives_way(mod) -> None:
    def many(word, count):
        return [mod.Pick(f"{word}{i}", f"{word}{i}", "radio", ("source", "x")) for i in range(count)]

    shared = mod.fair_share([many("a", 6), many("b", 500), many("c", 90)], 200)
    assert len(shared) == 200
    assert [sum(pick.id[0] == word for pick in shared) for word in "abc"] == [6, 104, 90]
    assert len(mod.fair_share([many("a", 3), []], 200)) == 3


# ── what a player has ─────────────────────────────────────────────────


def test_the_sources_alone_ask_nothing_of_the_player(picks, hooks) -> None:
    reply = run(picks.async_picks(SPEAKER, "u"))
    assert names(reply) == ["Jazz24", "BBC 6"]
    assert reply["now"] is None and reply["started"] is None
    assert reply["picks"][0].keys() == {"id", "name", "kind", "picture"}
    assert hooks.browsed == []


def test_an_id_stays_and_says_nothing(mod, hooks) -> None:
    first = run(mod.MediaPicks(None, hooks).async_picks(SPEAKER, None))
    second = run(mod.MediaPicks(None, hooks).async_picks(SPEAKER, None))
    assert first == second
    assert all(len(pick["id"]) == 17 and "Jazz" not in pick["id"] for pick in first["picks"])


def _browser(mod, hooks, **attributes):
    hooks.states[SPEAKER] = ("idle", {
        "device_class": "speaker", "supported_features": ALL, "source_list": ["Jazz24"], **attributes,
    })
    hooks.tree = {
        None: folder(mod, "Player", "", [
            folder(mod, "Artists", "artists"), folder(mod, "Playlists", "lists"), folder(mod, "Favorites", "fav"),
        ]),
        "fav": folder(mod, "Favorites", "fav", [
            folder(mod, "Radio", "fav/radio"), thing(mod, "Sunday", "s1", "playlist"), thing(mod, "Miles", "m", "artist"),
        ]),
        "fav/radio": folder(mod, "Radio", "fav/radio", [
            thing(mod, "Jazz24", "j", "genre", art="http://a/j.png"), thing(mod, "Night", "n", "genre"),
            folder(mod, "Deeper", "fav/radio/deep"),
        ]),
        "lists": folder(mod, "Playlists", "lists", [
            thing(mod, "Sunday", "s1", "playlist"), thing(mod, "Monday", "s2", "playlist"),
        ]),
    }


def test_two_levels_of_the_folders_worth_it(mod, picks, hooks) -> None:
    _browser(mod, hooks)
    reply = run(picks.async_picks(SPEAKER, None))
    assert names(reply) == ["Jazz24", "Sunday", "Night", "Monday"]
    # No artists and nothing below the second level.
    assert sorted(map(str, hooks.browsed)) == ["None", "fav", "fav/radio", "lists"]
    # The source took the picture its twin among the favorites has.
    assert [pick["picture"] for pick in reply["picks"]] == [True, False, False, False]
    # One look serves the asks of the next minute.
    run(picks.async_picks(SPEAKER, None))
    assert len(hooks.browsed) == 4
    hooks.clock += 61
    run(picks.async_picks(SPEAKER, None))
    assert len(hooks.browsed) == 8


def test_a_part_that_fails_is_as_it_was(mod, picks, hooks) -> None:
    _browser(mod, hooks)
    before = run(picks.async_picks(SPEAKER, None))
    hooks.clock += 61
    hooks.tree[None] = RuntimeError("gone")
    assert run(picks.async_picks(SPEAKER, None))["picks"] == before["picks"]
    hooks.states[SPEAKER] = ("unavailable", {})
    hooks.clock += 61
    assert run(picks.async_picks(SPEAKER, None))["picks"] == before["picks"]


def test_a_tv_that_is_off_keeps_its_list(picks, hooks) -> None:
    hooks.states[TV] = ("on", {"device_class": "tv", "supported_features": 2048, "source_list": ["HDMI 1"]})
    run(picks.async_picks(TV, None))
    hooks.states[TV] = ("off", {"device_class": "tv", "supported_features": 2048})
    hooks.clock += 61
    assert names(run(picks.async_picks(TV, None))) == ["HDMI 1"]


def test_a_slow_folder_costs_only_itself(mod, picks, hooks, monkeypatch) -> None:
    monkeypatch.setattr(mod, "TIME_LIMIT", 0.05)
    _browser(mod, hooks)
    hooks.tree["lists"] = "never"
    assert names(run(picks.async_picks(SPEAKER, None))) == ["Jazz24", "Sunday", "Night"]
    # It is not taken for the whole answer: one a little later looks again.
    _browser(mod, hooks)
    hooks.clock += 11
    assert "Monday" in names(run(picks.async_picks(SPEAKER, None)))


@pytest.mark.parametrize("sources", [None, ["Jazz24"]])
def test_one_look_serves_all_who_waited_for_it(mod, picks, hooks, monkeypatch, sources) -> None:
    monkeypatch.setattr(mod, "TIME_LIMIT", 0.05)
    hooks.states[SPEAKER] = ("idle", {"supported_features": 512 | 2048 | 131072, "source_list": sources})
    hooks.tree[None] = "never"

    async def five():
        return await asyncio.gather(*(picks.async_picks(SPEAKER, None) for _ in range(5)), return_exceptions=True)

    replies = run(five())
    assert hooks.browsed == [None]
    assert all(names(one) == ["Jazz24"] if sources else one.code == "failed" for one in replies)


def test_nothing_at_all_is_told_as_a_failure(mod, picks, hooks) -> None:
    hooks.states[SPEAKER] = ("idle", {"supported_features": 512 | 131072})
    hooks.tree[None] = RuntimeError("gone")
    with pytest.raises(mod.MediaPickError) as refusal:
        run(picks.async_picks(SPEAKER, None))
    assert refusal.value.code == "failed"
    # A player that has nothing says so.
    hooks.clock += 11
    hooks.tree[None] = folder(mod, "Player", "")
    assert run(picks.async_picks(SPEAKER, None))["picks"] == []


def test_music_assistants_favorites(mod, picks, hooks) -> None:
    hooks.states[SPEAKER] = ("idle", {"supported_features": ALL, "mass_player_type": "player", "source_list": ["Queue"]})
    hooks.library = {
        "radio": [{"uri": "library://radio/1", "name": "Jazz24", "image": "http://a/1.png"}],
        "playlist": [{"uri": "library://playlist/5", "name": "Sunday", "image": None}, {"name": "No address"}],
        "album": RuntimeError("no"),
    }
    hooks.tree = {
        None: folder(mod, "Music", "", [folder(mod, "Playlists", "playlists")]),
        "playlists": folder(mod, "Playlists", "playlists", [
            thing(mod, "Sunday", "library://playlist/5", "playlist"), thing(mod, "Monday", "library://playlist/6", "playlist"),
        ]),
    }
    reply = run(picks.async_picks(SPEAKER, None))
    assert [(pick["name"], pick["kind"]) for pick in reply["picks"]] == [
        ("Jazz24", "radio"), ("Sunday", "playlist"), ("Monday", "playlist"),
    ]
    assert run(picks.async_start(SPEAKER, reply["picks"][1]["id"], None))["now"] == reply["picks"][1]["id"]
    play = {"media_id": "library://playlist/5", "media_type": "playlist"}
    assert hooks.calls == [("music_assistant", "play_media", {"entity_id": SPEAKER, **play})]
    # A favorite saved next can keep it.
    assert hooks.noted == [(SPEAKER, {**play, "name": "Sunday"})]


def test_the_media_folder_only_where_the_player_lists_it(mod, picks, hooks) -> None:
    root = "media-source://media_source"
    hooks.files = {
        root: folder(mod, "My media", root, [
            thing(mod, "rain_on-roof.mp3", f"{root}/m/rain_on-roof.mp3", content_type="audio/mpeg"),
            thing(mod, "cat.jpg", f"{root}/m/cat.jpg", content_type="image/jpeg"), folder(mod, "sleep", f"{root}/m/sleep"),
        ]),
        f"{root}/m/sleep": folder(mod, "sleep", f"{root}/m/sleep", [
            thing(mod, "Waves.flac", f"{root}/m/sleep/Waves.flac", content_type="audio/flac"),
            thing(mod, "Night.mp4", f"{root}/m/sleep/Night.mp4", content_type="video/mp4"),
        ]),
    }
    hooks.states[SPEAKER] = ("idle", {"supported_features": ALL, "device_class": "speaker"})
    hooks.tree[None] = folder(mod, "Player", "", [])
    assert names(run(picks.async_picks(SPEAKER, None))) == []
    hooks.tree[None] = folder(mod, "Player", "", [folder(mod, "My media", root)])
    hooks.clock += 61
    reply = run(picks.async_picks(SPEAKER, None))
    assert [(pick["name"], pick["kind"]) for pick in reply["picks"]] == [("Rain on roof", "sound"), ("Waves", "sound")]
    assert "media" not in str(reply)


def test_films_say_which_list_they_are_in(mod, picks, hooks) -> None:
    hooks.states[TV] = ("on", {"device_class": "tv", "supported_features": ALL})
    hooks.tree = {
        None: folder(mod, "Plex", "", [folder(mod, "Movies", "movies"), folder(mod, "Recommended", "rec")]),
        "rec": folder(mod, "Recommended", "rec", [folder(mod, "Continue Watching", "cw")]),
        "cw": folder(mod, "Continue Watching", "cw", [thing(mod, "Heat", "1", "movie")]),
        "movies": folder(mod, "Movies", "movies", [thing(mod, "Alien", "2", "movie"), thing(mod, "Heat", "1", "movie")]),
    }
    reply = run(picks.async_picks(TV, None))
    assert [(pick["name"], pick["kind"], pick["list"]) for pick in reply["picks"]] == [
        ("Heat", "film", "Continue Watching"), ("Alien", "film", "Movies"),
    ]


def test_a_home_with_many_asks_a_few(mod, picks, hooks) -> None:
    hooks.states[SPEAKER] = ("idle", {"supported_features": ALL, "device_class": "speaker"})
    inner = [folder(mod, f"Radio {i}", f"r{i}") for i in range(60)]
    hooks.tree = {None: folder(mod, "P", "", [folder(mod, "Favorites", "fav")]), "fav": folder(mod, "Favorites", "fav", inner)}
    for i in range(60):
        hooks.tree[f"r{i}"] = folder(mod, "x", f"r{i}", [thing(mod, f"S {i} {n}") for n in range(40)])
    assert len(run(picks.async_picks(SPEAKER, None))["picks"]) == mod.MAX_PICKS
    assert len(hooks.browsed) == 1 + mod.MAX_FOLDERS


# ── who may, and starting one ─────────────────────────────────────────


def _id(picks, name: str) -> str:
    return next(pick["id"] for pick in run(picks.async_picks(SPEAKER, None))["picks"] if pick["name"] == name)


def test_the_refusals(mod, picks, hooks) -> None:
    jazz = _id(picks, "Jazz24")

    def code(make):
        with pytest.raises(mod.MediaPickError) as refusal:
            run(make())
        return refusal.value.code

    assert code(lambda: picks.async_picks("light.a", None)) == "invalid"
    assert code(lambda: picks.async_picks("media_player.gone", None)) == "not_found"
    assert code(lambda: picks.async_start(SPEAKER, "pnothing", None)) == "not_found"
    assert code(lambda: picks.async_start(SPEAKER, None, None)) == "invalid"
    assert code(lambda: picks.async_start(SPEAKER, "http://a/b.mp3", None)) == "not_found"
    assert code(lambda: picks.async_start(SPEAKER, jazz, None, minutes=5, action="on")) == "invalid"
    hooks.allowed = False
    for make in (
        lambda: picks.async_picks(SPEAKER, "u"), lambda: picks.async_start(SPEAKER, jazz, "u", minutes=5),
        lambda: picks.async_picture(SPEAKER, jazz, "u"),
    ):
        assert code(make) == "not_permitted"
    hooks.allowed = True
    hooks.states[SPEAKER] = ("unavailable", {})
    assert code(lambda: picks.async_start(SPEAKER, jazz, None)) == "unavailable"
    assert hooks.calls == [] and hooks.home_timers.timers == {}


def test_a_start_is_remembered_for_a_day(mod, picks, hooks) -> None:
    jazz = _id(picks, "Jazz24")
    assert run(picks.async_start(SPEAKER, jazz, None)) == {"now": jazz, "started": 1_000_000}
    assert hooks.calls == [("media_player", "select_source", {"entity_id": SPEAKER, "source": "Jazz24"})]
    # On disk, so also after Home Assistant started again.
    fresh = mod.MediaPicks(None, hooks)
    assert run(fresh.async_picks(SPEAKER, None))["now"] == jazz
    # One that follows it plays the same.
    hooks.states[TV] = ("playing", {"group_members": [SPEAKER, TV]})
    assert run(fresh.async_picks(TV, None))["now"] == jazz
    hooks.clock += 24 * 3600 + 1
    reply = run(fresh.async_picks(SPEAKER, None))
    assert reply["now"] is None and reply["started"] is None


def test_what_a_device_started_counts_too(mod, picks, hooks) -> None:
    jazz = _id(picks, "Jazz24")
    run(picks.async_start(SPEAKER, jazz, None))
    hooks.device = (hooks.clock + 5, "library://radio/1")
    hooks.clock += 10
    reply = run(picks.async_picks(SPEAKER, None))
    assert reply["now"] == mod._id("mass", "library://radio/1") and reply["started"] == 1_000_005


def test_a_tv_that_is_off_goes_on_first(picks, hooks) -> None:
    jazz = _id(picks, "Jazz24")
    hooks.states[SPEAKER] = ("off", {"supported_features": 128 | 2048, "source_list": ["Jazz24"]})
    run(picks.async_start(SPEAKER, jazz, None))
    assert [call[1] for call in hooks.calls] == ["turn_on", "", "select_source"]


def test_the_timer_is_set_before_the_music(picks, hooks) -> None:
    jazz = _id(picks, "Jazz24")
    seen = []
    hooks.on_call = lambda: seen.append(SPEAKER in hooks.home_timers.timers)
    reply = run(picks.async_start(SPEAKER, jazz, "u", minutes=30, action="off", softer=True))
    assert seen == [True]
    assert reply == {"now": jazz, "started": 1_000_000, "ends_at": 1_001_800}
    assert hooks.home_timers.softer is True


def test_no_timer_no_music(mod, picks, hooks) -> None:
    jazz = _id(picks, "Jazz24")
    hooks.home_timers.refuses = True
    with pytest.raises(mod.MediaPickError):
        run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    hooks.home_timers = None
    with pytest.raises(mod.MediaPickError) as refusal:
        run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    assert refusal.value.code == "unavailable"
    assert hooks.calls == [] and run(picks.async_picks(SPEAKER, None))["now"] is None


def test_a_player_that_never_stops_gets_no_music_for_a_while(mod, picks, hooks) -> None:
    jazz = _id(picks, "Jazz24")
    hooks.states[SPEAKER] = ("idle", {"supported_features": 2048, "source_list": ["Jazz24"]})
    with pytest.raises(mod.MediaPickError) as refusal:
        run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    assert refusal.value.code == "invalid" and hooks.calls == [] and hooks.home_timers.timers == {}


def test_no_music_no_timer(mod, picks, hooks) -> None:
    jazz, timers = _id(picks, "Jazz24"), hooks.home_timers
    hooks.fails = mod.MediaPickError("failed", "no")
    with pytest.raises(mod.MediaPickError):
        run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    assert timers.timers == {} and run(picks.async_picks(SPEAKER, None))["now"] is None
    # One that ran before runs on.
    hooks.fails = None
    ends_at = run(picks.async_start(SPEAKER, jazz, None, minutes=60))["ends_at"]
    hooks.fails = mod.MediaPickError("failed", "no")
    with pytest.raises(mod.MediaPickError):
        run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    assert timers.timers[SPEAKER].ends_at == ends_at


def test_what_plays_on_still_ends_when_its_timer_was_about_over(mod, picks, hooks) -> None:
    jazz, timers = _id(picks, "Jazz24"), hooks.home_timers
    run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    hooks.clock += 1800 - 40
    hooks.fails = mod.MediaPickError("failed", "no")
    with pytest.raises(mod.MediaPickError):
        run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    assert timers.timers[SPEAKER].ends_at == hooks.clock + 61


def test_a_timer_lost_while_the_music_changed_is_set_again(mod, picks, hooks) -> None:
    jazz, timers = _id(picks, "Jazz24"), hooks.home_timers
    hooks.on_call = lambda: timers.timers.pop(SPEAKER, None)
    reply = run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    assert timers.timers[SPEAKER].ends_at == reply["ends_at"] == 1_001_800

    def lose() -> None:
        timers.timers.pop(SPEAKER, None)
        timers.refuses = True

    # When it cannot be, the music does not play all night.
    hooks.calls.clear()
    hooks.on_call = lose
    with pytest.raises(mod.MediaPickError):
        run(picks.async_start(SPEAKER, jazz, None, minutes=30))
    assert [call[1] for call in hooks.calls] == ["select_source", "media_stop"]
    assert run(picks.async_picks(SPEAKER, None))["now"] is None


def test_a_slow_start_counts_until_it_fails(mod, picks, hooks, monkeypatch) -> None:
    monkeypatch.setattr(mod, "START_WAIT", 0.02)
    jazz, timers = _id(picks, "Jazz24"), hooks.home_timers

    async def go():
        hooks.slow = asyncio.Event()
        reply = await picks.async_start(SPEAKER, jazz, None, minutes=30)
        assert reply["now"] == jazz and SPEAKER in timers.timers
        hooks.fails = mod.MediaPickError("failed", "no")
        hooks.slow.set()
        await asyncio.sleep(0.02)
        return await picks.async_picks(SPEAKER, None)

    assert run(go())["now"] is None
    assert timers.timers == {}


def _repeats(hooks, repeat: str | None) -> None:
    hooks.states[SPEAKER] = (hooks.states[SPEAKER][0], {**hooks.states[SPEAKER][1], "repeat": repeat})


def test_a_timer_knows_that_its_pick_is_a_sound_that_goes_round(mod, picks, hooks) -> None:
    root = "media-source://media_source"
    hooks.files = {root: folder(mod, "My media", root, [
        thing(mod, f"{name}.mp3", f"{root}/{name}.mp3", content_type="audio/mpeg") for name in ("rain", "waves")
    ])}
    hooks.states[SPEAKER] = (
        "idle", {"supported_features": ALL, "device_class": "speaker", "source_list": ["Jazz24"], "repeat": "off"}
    )
    hooks.tree[None] = folder(mod, "Player", "", [folder(mod, "My media", root)])
    jazz, rain, waves = _id(picks, "Jazz24"), _id(picks, "Rain"), _id(picks, "Waves")

    def start(pick: str) -> bool:
        run(picks.async_start(SPEAKER, pick, None, minutes=30))
        return hooks.home_timers.timers[SPEAKER].sound

    assert start(rain) is True
    # The next one finds the repeat that the first had set.
    _repeats(hooks, "one")
    assert start(waves) is True
    # A start that fails has the old one's end back, with its sound.
    hooks.fails = mod.MediaPickError("failed", "no")
    with pytest.raises(mod.MediaPickError):
        start(jazz)
    assert hooks.home_timers.timers[SPEAKER].sound is True
    hooks.fails = None
    # Music goes round because its owner wanted it, so also a sound after it.
    assert start(jazz) is False
    assert start(rain) is False


# ── pictures ──────────────────────────────────────────────────────────


def _image(size, mode="RGB", kind="PNG", color=None) -> bytes:
    out = io.BytesIO()
    Image.new(mode, size, color or (10, 20, 30)[: len(mode)]).save(out, kind)
    return out.getvalue()


def test_a_picture_is_shrunk(mod) -> None:
    def read(data):
        image = Image.open(io.BytesIO(mod.shrink(data)))
        assert image.format == "JPEG" and image.mode == "RGB"
        return image

    assert read(_image((1200, 600))).size == (300, 150)
    assert read(_image((900, 900), kind="JPEG")).size == (300, 300)
    assert read(_image((40, 40))).size == (40, 40)
    assert read(_image((600, 300), "P", color=0)).size == (300, 150)
    # A clear logo stands on white, not on black.
    clear = read(_image((50, 50), "RGBA", color=(0, 0, 0, 0)))
    assert min(clear.getpixel((25, 25))) > 250
    assert mod.shrink(b"<svg/>") is None and mod.shrink(_image((9000, 9000), "L", color=0)) is None


def test_the_picture_op(mod, picks, hooks) -> None:
    _browser(mod, hooks)
    jazz, night = _id(picks, "Jazz24"), _id(picks, "Night")
    hooks.art["http://a/j.png"] = _image((600, 600))
    reply = run(picks.async_picture(SPEAKER, jazz, None))
    assert Image.open(io.BytesIO(base64.b64decode(reply["jpeg"]))).size == (300, 300)
    assert run(picks.async_picture(SPEAKER, jazz, None)) == reply and len(hooks.fetched) == 1
    hooks.clock += mod.PICTURE_KEPT_FOR + 1
    hooks.art.clear()
    for pick_id in (jazz, night):
        with pytest.raises(mod.MediaPickError) as refusal:
            run(picks.async_picture(SPEAKER, pick_id, None))
        assert refusal.value.code == "no_picture"
