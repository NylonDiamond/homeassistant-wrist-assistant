"""Unit tests for the lights' favorites (``light_favorites.py``).

In-process with stubbed Home Assistant modules, as ``test_timed_actions.py``
loads the timers, and a ``FakeHooks`` in place of Home Assistant's states and
services.

Covered: the look a favorite keeps in each colour mode, an off look, the call
that brings a look back, a cover's position and tilt and the calls that bring
them back, saving new and into an old favorite, renaming,
deleting, applying as the user, the refusals (not a light, a blank name, no
such favorite, rights, a full list, a light with no state), the snapshot the
delta reply carries, a listener on every change, a restart that reads the
lists back from disk, and a media player's look: its speakers and their
volume, a TV's source and sound mode, what it plays (started, the song, a
picked item, nothing), the calls that bring it back, the choices, and the
Music Hub's one list with its leader and the speakers it stops.
"""

from __future__ import annotations

import asyncio
import contextlib
import importlib.util
import sys
import types
from pathlib import Path
from typing import Any

import pytest
from test_http_actions_store import FakeStore

_PKG_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_light_favorites_test_pkg"
KEY = "wrist_assistant.light_favorites"
LAMP = "light.office_lamps"


def _stub(name: str, **attrs: object) -> None:
    module = sys.modules.get(name) or types.ModuleType(name)
    for key, value in attrs.items():
        setattr(module, key, value)
    sys.modules[name] = module


def _load_into_pkg(name: str):
    spec = importlib.util.spec_from_file_location(f"{_PKG}.{name}", _PKG_DIR / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    sys.modules[f"{_PKG}.{name}"] = module
    spec.loader.exec_module(module)
    return module


@contextlib.contextmanager
def loaded_module():
    saved = dict(sys.modules)
    FakeStore.files, FakeStore.writes, FakeStore.removed = {}, [], []
    FakeStore.unreadable = set()
    FakeStore.deferred, FakeStore.pending = False, {}
    try:
        _stub("homeassistant")
        _stub("homeassistant.helpers")
        _stub("homeassistant.helpers.storage", Store=FakeStore)
        _stub("homeassistant.core", HomeAssistant=type("HomeAssistant", (), {}), callback=lambda f: f)
        pkg = types.ModuleType(_PKG)
        pkg.__path__ = []
        sys.modules[_PKG] = pkg
        _load_into_pkg("const")
        yield _load_into_pkg("light_favorites")
    finally:
        for key in list(sys.modules):
            if key not in saved:
                del sys.modules[key]
        sys.modules.update(saved)


class FakeHooks:
    def __init__(self, mod) -> None:
        self.mod = mod
        self.states: dict[str, tuple[str, dict[str, Any]]] = {}
        self.calls: list[tuple[str, dict[str, Any], str | None]] = []
        self.denied: set[str] = set()
        self.next = 0
        self.clock = 1000.0
        self.waits: list[float] = []

    def state_of(self, entity_id: str):
        return self.states.get(entity_id)

    async def may_control(self, user_id, entity_id) -> bool:
        return user_id not in self.denied

    async def call(self, domain, service, data, user_id) -> None:
        self.calls.append((domain, service, data, user_id))

    def new_id(self) -> str:
        self.next += 1
        return f"f{self.next}"

    def now(self) -> float:
        return self.clock

    async def wait(self, seconds: float) -> None:
        self.waits.append(seconds)


def run(coro):
    return asyncio.run(coro)


@pytest.fixture
def env():
    with loaded_module() as mod:
        hooks = FakeHooks(mod)
        favorites = mod.LightFavorites(object(), hooks)
        yield mod, hooks, favorites


WARM = ("on", {
    "brightness": 153, "color_mode": "color_temp", "color_temp_kelvin": 2700,
    "rgb_color": [255, 167, 87], "effect": "none",
})
RED = ("on", {"brightness": 13, "color_mode": "hs", "hs_color": [0.0, 100.0], "rgb_color": [255, 0, 0]})


def test_look_keeps_brightness_white_and_swatch(env):
    mod, _, _ = env
    assert mod.look_from_state(*WARM) == {
        "on": True, "brightness": 153, "color_mode": "color_temp",
        "color_temp_kelvin": 2700, "swatch": [255, 167, 87],
    }


def test_look_keeps_each_colour_mode_and_effect(env):
    mod, _, _ = env
    assert mod.look_from_state(*RED)["hs_color"] == [0.0, 100.0]
    rgbw = mod.look_from_state("on", {"color_mode": "rgbw", "rgbw_color": [1, 2, 3, 4], "effect": "Rainbow"})
    assert rgbw["rgbw_color"] == [1, 2, 3, 4] and rgbw["effect"] == "Rainbow"
    xy = mod.look_from_state("on", {"color_mode": "xy", "xy_color": [0.31234567, 0.3]})
    assert xy["xy_color"] == [0.3123, 0.3]
    assert "brightness" not in mod.look_from_state("on", {"color_mode": "onoff"})


def test_off_look_is_only_off(env):
    mod, _, _ = env
    assert mod.look_from_state("off", {"brightness": 100}) == {"on": False}


def test_service_brings_the_look_back(env):
    mod, _, _ = env
    look = mod.look_from_state(*WARM)
    assert mod.service_for(look, LAMP) == ("turn_on", {
        "entity_id": LAMP, "brightness": 153, "color_temp_kelvin": 2700,
    })
    red = mod.look_from_state(*RED)
    assert mod.service_for(red, LAMP)[1]["hs_color"] == [0.0, 100.0]
    assert mod.service_for({"on": False}, LAMP) == ("turn_off", {"entity_id": LAMP})


def test_save_rename_delete_and_snapshot(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    seen = []
    favorites.async_add_listener(lambda: seen.append(favorites.rev))
    looks = run(favorites.async_save(LAMP, "  Reading  ", "u1"))
    assert [(look["id"], look["name"]) for look in looks] == [("f1", "Reading")]
    hooks.states[LAMP] = RED
    run(favorites.async_save(LAMP, "Night", "u1"))
    run(favorites.async_rename(LAMP, "f1", "Book", "u1"))
    snap = favorites.snapshot()
    assert [look["name"] for look in snap[LAMP]] == ["Book", "Night"]
    assert snap[LAMP][1]["swatch"] == [255, 0, 0]
    run(favorites.async_delete(LAMP, "f2", "u1"))
    run(favorites.async_delete(LAMP, "f1", "u1"))
    assert favorites.snapshot() == {}
    assert seen == [1, 2, 3, 4, 5]
    assert FakeStore.files[KEY] == {"lights": {}}


def test_save_into_a_favorite_keeps_its_id_and_name(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    run(favorites.async_save(LAMP, "Reading", "u1"))
    hooks.states[LAMP] = RED
    looks = run(favorites.async_save(LAMP, None, "u1", "f1"))
    assert looks[0]["id"] == "f1" and looks[0]["name"] == "Reading"
    assert looks[0]["hs_color"] == [0.0, 100.0]
    looks = run(favorites.async_save(LAMP, "Red", "u1", "f1"))
    assert looks[0]["name"] == "Red" and len(looks) == 1


def test_apply_calls_as_the_user(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    run(favorites.async_save(LAMP, "Reading", "u1"))
    run(favorites.async_apply(LAMP, "f1", "u2"))
    assert hooks.calls == [
        ("light", "turn_on", {"entity_id": LAMP, "brightness": 153, "color_temp_kelvin": 2700}, "u2")
    ]


@pytest.mark.parametrize(
    ("call", "code"),
    [
        (lambda f: f.async_save("switch.x", "A", "u1"), "invalid"),
        (lambda f: f.async_save(LAMP, "   ", "u1"), "invalid"),
        (lambda f: f.async_save("light.gone", "A", "u1"), "unavailable"),
        (lambda f: f.async_rename(LAMP, "nope", "A", "u1"), "not_found"),
        (lambda f: f.async_delete(LAMP, "", "u1"), "invalid"),
        (lambda f: f.async_apply(LAMP, "f1", "denied"), "not_permitted"),
    ],
)
def test_refusals(env, call, code):
    mod, hooks, favorites = env
    hooks.states[LAMP] = WARM
    hooks.denied.add("denied")
    run(favorites.async_save(LAMP, "Reading", "u1"))
    with pytest.raises(mod.LightFavoriteError) as err:
        run(call(favorites))
    assert err.value.code == code


SHADE = "cover.den_shade"
# Open, close, position, stop and tilt.
TILTS = {"supported_features": 1 | 2 | 4 | 8 | 128, "current_position": 40, "current_tilt_position": 25}


def test_a_cover_keeps_its_position_and_tilt(env):
    mod, hooks, favorites = env
    assert mod.cover_look_from_state(TILTS) == {"position": 40, "tilt": 25}
    # Only what the cover can be set to.
    assert mod.cover_look_from_state({**TILTS, "supported_features": 1 | 2 | 4}) == {"position": 40}
    assert mod.cover_look_from_state({**TILTS, "supported_features": 1 | 2 | 128}) == {"tilt": 25}
    assert mod.cover_look_from_state({"supported_features": 1 | 2}) == {}
    assert mod.cover_look_from_state({"supported_features": 4, "current_position": 140.4}) == {"position": 100}
    hooks.states[SHADE] = ("open", TILTS)
    looks = run(favorites.async_save(SHADE, "Movie", "u1"))
    assert looks == [{"position": 40, "tilt": 25, "name": "Movie", "id": "f1"}]
    assert favorites.snapshot() == {SHADE: looks}
    assert FakeStore.files[KEY] == {"lights": {SHADE: looks}}


def test_a_cover_goes_to_its_position_then_its_tilt(env):
    _, hooks, favorites = env
    hooks.states[SHADE] = ("open", TILTS)
    run(favorites.async_save(SHADE, "Movie", "u1"))
    hooks.states[SHADE] = ("closed", {"supported_features": 1 | 2 | 4, "current_position": 0})
    run(favorites.async_save(SHADE, "Closed", "u1"))
    run(favorites.async_apply(SHADE, "f1", "u2"))
    run(favorites.async_apply(SHADE, "f2", "u2"))
    assert hooks.calls == [
        ("cover", "set_cover_position", {"entity_id": SHADE, "position": 40}, "u2"),
        ("cover", "set_cover_tilt_position", {"entity_id": SHADE, "tilt_position": 25}, "u2"),
        ("cover", "set_cover_position", {"entity_id": SHADE, "position": 0}, "u2"),
    ]


def test_a_cover_with_no_position_keeps_nothing(env):
    mod, hooks, favorites = env
    hooks.states["cover.garage"] = ("closed", {"supported_features": 1 | 2 | 8})
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_save("cover.garage", "Shut", "u1"))
    assert err.value.code == "invalid"
    assert favorites.snapshot() == {}


def test_a_light_keeps_twelve(env):
    mod, hooks, favorites = env
    hooks.states[LAMP] = WARM
    for n in range(mod.MAX_PER_LIGHT):
        run(favorites.async_save(LAMP, f"L{n}", "u1"))
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_save(LAMP, "One more", "u1"))
    assert err.value.code == "full"


def test_names_are_cut_to_forty(env):
    _, hooks, favorites = env
    hooks.states[LAMP] = WARM
    looks = run(favorites.async_save(LAMP, "x" * 60, "u1"))
    assert len(looks[0]["name"]) == 40


def test_restart_reads_the_lists_back(env):
    mod, hooks, favorites = env
    hooks.states[LAMP] = WARM
    run(favorites.async_save(LAMP, "Reading", "u1"))
    FakeStore.files[KEY]["lights"]["switch.bad"] = [{"id": "x", "name": "y"}]
    again = mod.LightFavorites(object(), hooks)
    run(again.async_load())
    assert again.snapshot() == favorites.snapshot()


# ── a media player's favorites ────────────────────────────────────────

KITCHEN = "media_player.kitchen"
LOUNGE = "media_player.lounge"
OFFICE = "media_player.office"
TV = "media_player.receiver"
MASS = 4 | 512 | 524288  # VOLUME_SET, PLAY_MEDIA, GROUPING


def speaker(name, volume, state="playing", members=(), **more):
    return (state, {
        "friendly_name": name, "volume_level": volume, "mass_player_type": "player",
        "group_members": list(members), "source": "Music Assistant Queue",
        **{"supported_features": MASS, **more},
    })


def music(hooks, members=(KITCHEN, LOUNGE), state="playing"):
    hooks.states[KITCHEN] = speaker(
        "Kitchen", 0.42, state, members, media_content_id="apple_music://track/1", media_title="Blue in Green",
        media_artist="Miles Davis",
    )
    hooks.states[LOUNGE] = speaker("Lounge", 0.3)
    hooks.states[OFFICE] = speaker("Office", 0.35)


JAZZ = {"media_id": "library://playlist/7", "media_type": "playlist", "name": "Dinner Jazz"}


def test_a_speaker_keeps_its_group_and_each_volume_and_no_source(env):
    mod, hooks, _ = env
    music(hooks)
    look = mod.media_look_from_state(KITCHEN, hooks.states[KITCHEN][1], hooks.state_of)
    assert look == {"speakers": [
        {"entity_id": KITCHEN, "name": "Kitchen", "volume": 42},
        {"entity_id": LOUNGE, "name": "Lounge", "volume": 30},
    ]}


def test_a_new_favorite_plays_what_was_started_else_the_song_else_nothing(env):
    mod, hooks, favorites = env
    music(hooks)
    looks = run(favorites.async_save(KITCHEN, None, "u1", play="auto"))
    assert looks[0]["name"] == "Blue in Green"
    assert looks[0]["play"] == {
        "media_id": "apple_music://track/1", "media_type": "track", "name": "Blue in Green", "radio": True,
    }
    run(favorites.async_note_started(KITCHEN, JAZZ["media_id"], "playlist", "Dinner Jazz", "u1"))
    looks = run(favorites.async_save(KITCHEN, None, "u1", play="auto"))
    assert looks[1]["name"] == "Dinner Jazz" and looks[1]["play"] == JAZZ
    music(hooks, state="idle")
    looks = run(favorites.async_save(KITCHEN, None, "u1", play="auto"))
    assert "play" not in looks[2] and looks[2]["name"] == "Kitchen + Lounge"
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_save(KITCHEN, None, "u1", play="started"))
    assert err.value.code == "nothing_started"


def test_what_was_started_is_forgotten_after_a_day(env):
    _, hooks, favorites = env
    music(hooks)
    run(favorites.async_note_started(KITCHEN, JAZZ["media_id"], "playlist", "Dinner Jazz", "u1"))
    assert favorites.started(LOUNGE, "playing", {"group_members": [KITCHEN, LOUNGE]}) == JAZZ
    hooks.clock += 24 * 3600 + 1
    assert favorites.started(KITCHEN, *hooks.states[KITCHEN]) is None


def test_a_picked_item_is_kept_and_a_save_into_it_keeps_what_it_plays(env):
    _, hooks, favorites = env
    music(hooks)
    looks = run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ))
    assert looks[0]["play"] == JAZZ
    music(hooks, members=(KITCHEN, LOUNGE, OFFICE))
    looks = run(favorites.async_save(KITCHEN, None, "u1", "f1", keeps_play=True))
    assert looks[0]["play"] == JAZZ and looks[0]["name"] == "Dinner Jazz"
    assert [s["entity_id"] for s in looks[0]["speakers"]] == [KITCHEN, LOUNGE, OFFICE]


def test_a_favorite_groups_sets_each_volume_then_plays(env):
    _, hooks, favorites = env
    music(hooks)
    run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ))
    # Later the kitchen plays with the office, and the lounge is alone.
    hooks.states[KITCHEN] = speaker("Kitchen", 0.1, "idle", (KITCHEN, OFFICE))
    run(favorites.async_apply(KITCHEN, "f1", "u2"))
    assert hooks.calls == [
        ("media_player", "unjoin", {"entity_id": OFFICE}, "u2"),
        ("media_player", "join", {"entity_id": KITCHEN, "group_members": [LOUNGE]}, "u2"),
        ("media_player", "volume_set", {"entity_id": KITCHEN, "volume_level": 0.42}, "u2"),
        ("media_player", "volume_set", {"entity_id": LOUNGE, "volume_level": 0.3}, "u2"),
        ("music_assistant", "play_media", {
            "entity_id": KITCHEN, "media_id": "library://playlist/7", "media_type": "playlist",
        }, "u2"),
    ]
    # What it started can be kept again.
    hooks.states[KITCHEN] = speaker("Kitchen", 0.42, "playing", (KITCHEN, LOUNGE))
    assert favorites.started(KITCHEN, *hooks.states[KITCHEN]) == JAZZ


def test_a_song_favorite_plays_with_radio_and_a_speaker_that_is_gone_is_skipped(env):
    _, hooks, favorites = env
    music(hooks)
    run(favorites.async_save(KITCHEN, None, "u1", play="song"))
    hooks.states[KITCHEN] = speaker("Kitchen", 0.42, "idle")
    hooks.states[LOUNGE] = ("unavailable", {})
    run(favorites.async_apply(KITCHEN, "f1", "u2"))
    assert [c[1] for c in hooks.calls] == ["volume_set", "play_media"]
    assert hooks.calls[-1][2]["radio_mode"] is True


def test_a_favorite_with_nothing_to_play_leaves_the_music(env):
    _, hooks, favorites = env
    music(hooks)
    looks = run(favorites.async_save(KITCHEN, "Dinner", "u1"))
    assert "play" not in looks[0] and looks[0]["name"] == "Dinner"
    run(favorites.async_apply(KITCHEN, "f1", "u2"))
    assert [c[1] for c in hooks.calls] == ["volume_set", "volume_set"]


def test_a_receiver_keeps_its_source_sound_mode_and_volume(env):
    _, hooks, favorites = env
    features = 4 | 128 | 2048 | 65536
    hooks.states[TV] = ("on", {
        "friendly_name": "Receiver", "supported_features": features, "volume_level": 0.55,
        "source": "Apple TV", "sound_mode": "Dolby Surround",
    })
    looks = run(favorites.async_save(TV, None, "u1", play="auto"))
    assert looks == [{
        "speakers": [{"entity_id": TV, "name": "Receiver", "volume": 55}],
        "source": "Apple TV", "sound_mode": "Dolby Surround", "name": "Apple TV", "id": "f1",
    }]
    hooks.states[TV] = ("off", {"friendly_name": "Receiver", "supported_features": features})
    run(favorites.async_apply(TV, "f1", "u2"))
    assert hooks.waits == [2.0]
    assert hooks.calls == [
        ("media_player", "turn_on", {"entity_id": TV}, "u2"),
        ("media_player", "volume_set", {"entity_id": TV, "volume_level": 0.55}, "u2"),
        ("media_player", "select_source", {"entity_id": TV, "source": "Apple TV"}, "u2"),
        ("media_player", "select_sound_mode", {"entity_id": TV, "sound_mode": "Dolby Surround"}, "u2"),
    ]


def test_a_player_with_nothing_to_keep_is_refused(env):
    mod, hooks, favorites = env
    hooks.states["media_player.tablet"] = ("idle", {"friendly_name": "Tablet", "supported_features": 512})
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_save("media_player.tablet", None, "u1", play="auto"))
    assert err.value.code == "invalid"


def test_the_choices_say_what_a_favorite_would_keep_and_could_play(env):
    mod, hooks, favorites = env
    music(hooks)
    run(favorites.async_note_started(KITCHEN, JAZZ["media_id"], "playlist", "Dinner Jazz", "u1"))
    choices = run(favorites.async_choices(KITCHEN, "u1"))
    assert choices["plays"] is True
    assert choices["started"] == {"name": "Dinner Jazz", "media_type": "playlist"}
    assert choices["song"] == {"name": "Blue in Green", "artist": "Miles Davis"}
    assert [s["volume"] for s in choices["speakers"]] == [42, 30]
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_choices(LAMP, "u1"))
    assert err.value.code == "invalid"


# ── the Music Hub's favorites ─────────────────────────────────────────

HUB = "music_hub.all"


def test_a_hub_keeps_one_list_for_the_home(env):
    mod, hooks, favorites = env
    music(hooks)
    looks = run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ, hub=True))
    assert favorites.snapshot() == {HUB: looks} and mod.HUB_KEY == HUB
    assert [s["entity_id"] for s in looks[0]["speakers"]] == [KITCHEN, LOUNGE]
    looks = run(favorites.async_rename(None, "f1", "Dinner", "u1", hub=True))
    assert looks[0]["name"] == "Dinner"
    again = mod.LightFavorites(object(), hooks)
    run(again.async_load())
    assert again.snapshot() == favorites.snapshot()
    assert run(favorites.async_delete(None, "f1", "u1", hub=True)) == []
    with pytest.raises(mod.LightFavoriteError) as err:
        run(favorites.async_save(LAMP, "x", "u1", hub=True))
    assert err.value.code == "invalid"


def test_a_hub_favorite_that_plays_stops_the_hubs_other_speakers(env):
    _, hooks, favorites = env
    music(hooks, members=(KITCHEN,))
    run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ, hub=True))
    # Later the lounge leads the kitchen, and the office plays alone.
    hooks.states[LOUNGE] = speaker("Lounge", 0.3, "playing", (LOUNGE, KITCHEN), supported_features=MASS | 4096)
    hooks.states[KITCHEN] = speaker("Kitchen", 0.1, "playing", (LOUNGE, KITCHEN))
    hooks.states[OFFICE] = speaker("Office", 0.35, supported_features=MASS | 1)
    run(favorites.async_apply(LOUNGE, "f1", "u2", hub=True, speakers=[KITCHEN, LOUNGE, OFFICE, "light.x"]))
    assert [(c[1], c[2]["entity_id"]) for c in hooks.calls] == [
        ("media_stop", LOUNGE),
        ("media_pause", OFFICE),
        ("unjoin", KITCHEN),
        ("volume_set", KITCHEN),
        ("play_media", KITCHEN),
    ]


def test_a_hub_favorite_that_plays_nothing_is_led_by_the_leader_now(env):
    _, hooks, favorites = env
    music(hooks, members=(KITCHEN, LOUNGE, OFFICE))
    run(favorites.async_save(KITCHEN, "Everywhere", "u1", hub=True))
    # Later only the lounge plays.
    hooks.states[KITCHEN] = speaker("Kitchen", 0.1, "idle")
    hooks.states[LOUNGE] = speaker("Lounge", 0.6, "playing")
    run(favorites.async_apply(LOUNGE, "f1", "u2", hub=True, speakers=[KITCHEN, LOUNGE, OFFICE]))
    assert hooks.calls[0] == (
        "media_player", "join", {"entity_id": LOUNGE, "group_members": [KITCHEN, OFFICE]}, "u2"
    )
    assert [c[1] for c in hooks.calls[1:]] == ["volume_set"] * 3
    assert not any(c[1] in ("media_stop", "play_media") for c in hooks.calls)


def test_a_hub_save_keeps_the_speakers_the_hub_ticked(env):
    _, hooks, favorites = env
    # Nothing plays and nothing is joined: the hub only ticked two speakers.
    music(hooks, members=(), state="idle")
    looks = run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ, hub=True, speakers=[KITCHEN, OFFICE, "media_player.gone"]))
    assert [(s["entity_id"], s["volume"]) for s in looks[0]["speakers"]] == [(KITCHEN, 42), (OFFICE, 35)]
    choices = run(favorites.async_choices(KITCHEN, "u1", [OFFICE, LOUNGE]))
    assert [s["entity_id"] for s in choices["speakers"]] == [KITCHEN, OFFICE, LOUNGE]
    # One player's save never reads a list from the device.
    looks = run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ, speakers=[KITCHEN, OFFICE]))
    assert [s["entity_id"] for s in looks[0]["speakers"]] == [KITCHEN]


# ── a speaker that cannot join ────────────────────────────────────────

NO_GROUP = 4 | 512  # VOLUME_SET, PLAY_MEDIA


def test_a_speaker_that_cannot_group_is_left_out_and_the_rest_comes_back(env):
    _, hooks, favorites = env
    music(hooks, members=(), state="idle")
    hooks.states[OFFICE] = speaker("Office", 0.35, "idle", supported_features=NO_GROUP)
    run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ, hub=True, speakers=[LOUNGE, OFFICE]))
    run(favorites.async_apply(KITCHEN, "f1", "u2", hub=True, speakers=[KITCHEN, LOUNGE, OFFICE]))
    assert hooks.calls[0] == ("media_player", "join", {"entity_id": KITCHEN, "group_members": [LOUNGE]}, "u2")
    assert [(c[1], c[2]["entity_id"]) for c in hooks.calls[1:]] == [
        ("volume_set", KITCHEN), ("volume_set", LOUNGE), ("volume_set", OFFICE), ("play_media", KITCHEN),
    ]


def test_a_hub_favorite_is_led_by_a_speaker_that_can_group(env):
    _, hooks, favorites = env
    music(hooks, members=(), state="idle")
    run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ, hub=True, speakers=[LOUNGE]))
    # Later the kitchen, the favorite's first speaker, cannot lead a group.
    hooks.states[KITCHEN] = speaker("Kitchen", 0.42, "idle", supported_features=NO_GROUP)
    run(favorites.async_apply(None, "f1", "u2", hub=True, speakers=[KITCHEN, LOUNGE]))
    assert hooks.calls[-1][2]["entity_id"] == LOUNGE and hooks.calls[-1][1] == "play_media"
    assert not any(c[1] == "join" for c in hooks.calls)


def test_a_join_that_fails_for_all_joins_each_speaker_by_itself(env):
    mod, hooks, favorites = env
    music(hooks, members=(), state="idle")
    run(favorites.async_save(KITCHEN, None, "u1", play=JAZZ, hub=True, speakers=[LOUNGE, OFFICE]))
    record = hooks.call

    async def call(domain, service, data, user_id):
        await record(domain, service, data, user_id)
        if service == "join" and OFFICE in data["group_members"]:
            raise mod.LightFavoriteError("failed", "the office cannot join")

    hooks.call = call
    run(favorites.async_apply(KITCHEN, "f1", "u2", hub=True, speakers=[KITCHEN, LOUNGE, OFFICE]))
    assert [c[2]["group_members"] for c in hooks.calls if c[1] == "join"] == [[LOUNGE, OFFICE], [LOUNGE], [OFFICE]]
    assert hooks.calls[-1][1] == "play_media"
