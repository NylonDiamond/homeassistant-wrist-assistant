"""Media picks and script fields in a real Home Assistant.

A Home Assistant of its own starts in a folder of the test, with two players
that keep what they are told, Music Assistant's actions, a media folder and
scripts, and the real timers and favorites of the integration.

Home Assistant is no part of the test requirements, so these are skipped
without it. To run them:

    uv venv --python 3.14 /tmp/ha && VIRTUAL_ENV=/tmp/ha uv pip install homeassistant -r tests/requirements.txt
    /tmp/ha/bin/python -m pytest tests/test_media_picks_home.py
"""

from __future__ import annotations

import asyncio
import base64
import importlib
import io
import socket
import sys
import types
from importlib import metadata
from pathlib import Path
from types import SimpleNamespace

import pytest

try:
    metadata.version("homeassistant")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

from PIL import Image

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_media_picks_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
mp = importlib.import_module(f"{_PKG}.media_picks")
sf = importlib.import_module(f"{_PKG}.script_fields")
ta = importlib.import_module(f"{_PKG}.timed_actions")
lf = importlib.import_module(f"{_PKG}.light_favorites")

PLATFORM = '''
from homeassistant.components import media_source
from homeassistant.components.media_player import (
    BrowseMedia, MediaPlayerEntity, MediaPlayerEntityFeature as F, MediaPlayerState,
)
from homeassistant.exceptions import HomeAssistantError

PLAYERS = {}


def node(title, media_class, kind, content_id, play=False, art=None, children=None):
    return BrowseMedia(
        title=title, media_class=media_class, media_content_type=kind, media_content_id=content_id,
        can_play=play, can_expand=not play, thumbnail=art, children=children,
    )


class Player(MediaPlayerEntity):
    _attr_should_poll = False

    def __init__(self, name, device_class, sources):
        self._attr_name = name
        self._attr_unique_id = name
        self._attr_device_class = device_class
        self._attr_source_list = sources
        self._attr_state = MediaPlayerState.IDLE
        self._attr_supported_features = (
            F.SELECT_SOURCE | F.PLAY_MEDIA | F.BROWSE_MEDIA | F.STOP | F.PAUSE | F.TURN_ON | F.TURN_OFF
        )
        self.told = []
        self.refuses = False
        PLAYERS[name] = self

    def _tell(self, *what):
        self.told.append(what)
        if self.refuses and what[0] in ("source", "play"):
            raise HomeAssistantError("no")
        self.async_write_ha_state()

    async def async_turn_on(self):
        self._attr_state = MediaPlayerState.IDLE
        self._tell("on")

    async def async_turn_off(self):
        self._attr_state = MediaPlayerState.OFF
        self._tell("off")

    async def async_media_stop(self):
        self._attr_state = MediaPlayerState.IDLE
        self._tell("stop")

    async def async_select_source(self, source):
        self._attr_state = MediaPlayerState.PLAYING
        self._tell("source", source)

    async def async_play_media(self, media_type, media_id, **kwargs):
        if media_source.is_media_source_id(media_id):
            found = await media_source.async_resolve_media(self.hass, media_id, self.entity_id)
            media_id = found.url
        self._attr_state = MediaPlayerState.PLAYING
        self._tell("play", media_type, media_id)

    async def async_get_browse_image(self, media_content_type, media_content_id, media_image_id=None):
        from PIL import Image
        import io
        out = io.BytesIO()
        Image.new("RGBA", (900, 600), (200, 30, 30, 128)).save(out, "PNG")
        self.told.append(("image", media_content_type, media_content_id))
        return out.getvalue(), "image/png"

    async def async_browse_media(self, media_content_type=None, media_content_id=None):
        if media_content_id is None:
            files = await media_source.async_browse_media(self.hass, None)
            files = files.children if files.domain is None else [files]
            return node("Player", "directory", "root", "", children=[
                node("Library", "directory", "library", "lib"),
                node("Favorites", "directory", "favorites", "fav"), *files,
            ])
        if media_content_id == "fav":
            return node("Favorites", "directory", "favorites", "fav", children=[
                node("Radio", "genre", "favorites_folder", "fav/radio"),
                node("Playlists", "playlist", "favorites_folder", "fav/lists"),
            ])
        if media_content_id == "fav/radio":
            art = self.get_browse_image_url("favorite", "FV:2/a b", "3")
            return node("Radio", "directory", "x", "fav/radio", children=[
                node("Jazz24", "genre", "favorite", "FV:2/a b", True, art),
                node("Night FM", "genre", "favorite", "http://user:secret@radio/night", True),
            ])
        if media_content_id == "fav/lists":
            return node("Playlists", "directory", "x", "fav/lists", children=[
                node("Sunday", "playlist", "favorite", "FV:2/9", True),
            ])
        raise AssertionError(media_content_id)


async def async_setup_platform(hass, config, async_add_entities, discovery_info=None):
    async_add_entities([
        Player("kitchen", "speaker", ["Line-in", "TV", "Jazz24", "Soul Kitchen"]),
        Player("den", "tv", ["HDMI 1", "Netflix"]),
    ])
'''

CONFIG = """
homeassistant:
  media_dirs:
    media: {media}
http:
  server_host: 127.0.0.1
  server_port: {port}
media_source:
media_player:
  - platform: picktest
input_boolean:
  one:
    name: One
  two:
    name: Two
script:
  evening:
    alias: Evening
    fields:
      mood:
        name: Mood
        required: true
        default: calm
        selector:
          select:
            options:
              - label: Calm and quiet
                value: calm
              - label: Party
                value: party
      candles:
        selector:
          boolean:
      room:
        selector:
          area:
      thing:
        selector:
          entity:
            filter:
              - domain: input_boolean
      player:
        selector:
          entity:
            filter:
              - domain: media_player
                supported_features:
                  - media_player.MediaPlayerEntityFeature.PLAY_MEDIA
              - domain: input_boolean
                supported_features:
                  - light.LightEntityFeature.EFFECT
      warm:
        name: Warmth
        default: 21.0
        selector:
          number:
            min: 19
            max: 22
            unit_of_measurement: "°C"
      level:
        selector:
          number:
            min: 0
            max: 100
      wait:
        selector:
          duration:
      words:
        selector:
          text:
    sequence: []
  plain:
    sequence: []
"""


def _port() -> int:
    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        return one.getsockname()[1]


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    """A Home Assistant that runs, and a way to ask it something."""
    from homeassistant import bootstrap, runner

    folder = tmp_path_factory.mktemp("home")
    media = folder / "media"
    (media / "sleep").mkdir(parents=True)
    (media / "rain_on_roof.mp3").write_bytes(b"x")
    (media / "sleep" / "Ocean-waves.mp3").write_bytes(b"x")
    (media / "sleep" / "film.mp4").write_bytes(b"x")
    (media / "notes.txt").write_text("x")
    platform = folder / "custom_components" / "picktest"
    platform.mkdir(parents=True)
    (platform / "__init__.py").write_text("")
    (platform / "manifest.json").write_text('{"domain": "picktest", "name": "Pick test", "version": "1.0.0"}')
    (platform / "media_player.py").write_text(PLATFORM)
    (folder / "configuration.yaml").write_text(CONFIG.format(media=media, port=_port()))
    # The folder's own custom_components, not this repo's.
    repo = str(Path(__file__).resolve().parents[1])
    path, sys.path[:] = list(sys.path), [str(folder), *(one for one in sys.path if one not in ("", repo))]
    sys.modules.pop("custom_components", None)
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    async def start():
        hass = await bootstrap.async_setup_hass(runner.RuntimeConfig(
            config_dir=str(folder), skip_pip=False, log_no_color=True, log_rotate_days=None,
        ))
        assert hass is not None and not hass.config.recovery_mode
        await hass.async_start()
        await hass.async_block_till_done()
        return hass

    hass = loop.run_until_complete(asyncio.wait_for(start(), 300))
    from custom_components.picktest import media_player as players

    yield SimpleNamespace(hass=hass, run=loop.run_until_complete, players=players.PLAYERS)
    loop.run_until_complete(hass.async_stop(force=True))
    sys.path[:] = path
    for name in [name for name in sys.modules if name.split(".")[0] == "custom_components"]:
        del sys.modules[name]


@pytest.fixture
def picks(home):
    hass = home.hass
    timers = ta.TimedActions(hass, ta.HassHooks(hass))
    favorites = lf.LightFavorites(hass, lf.HassHooks(hass))
    hass.data.pop(f"{mp.DOMAIN}_media_picks", None)
    made = mp.media_picks(hass, SimpleNamespace(timed_actions=timers, light_favorites=favorites))
    for player in home.players.values():
        player.told.clear()
        player.refuses = False
    yield SimpleNamespace(made=made, timers=timers, favorites=favorites)
    timers.async_shutdown()


def _named(reply):
    return {pick["name"]: pick for pick in reply["picks"]}


SPEAKER, TV = "media_player.kitchen", "media_player.den"


def test_what_a_speaker_can_start(home, picks) -> None:
    reply = home.run(picks.made.async_picks(SPEAKER, None))
    assert [(pick["name"], pick["kind"], pick["picture"]) for pick in reply["picks"]] == [
        ("Jazz24", "radio", True), ("Soul Kitchen", "radio", False),
        ("Night FM", "radio", False), ("Sunday", "playlist", False),
        ("Rain on roof", "sound", False), ("Ocean waves", "sound", False),
    ]
    assert reply["now"] is None and reply["started"] is None
    # No address and no path in what is told, and the same ids next time.
    assert "secret" not in str(reply) and "FV:" not in str(reply) and "media" not in str(reply)
    home.hass.data.pop(f"{mp.DOMAIN}_media_picks")
    again = home.run(mp.media_picks(home.hass, None).async_picks(SPEAKER, None))
    assert again["picks"] == reply["picks"]


def test_a_tv_has_every_input_and_films(home, picks) -> None:
    reply = home.run(picks.made.async_picks(TV, None))
    kinds = {name: pick["kind"] for name, pick in _named(reply).items()}
    assert kinds["HDMI 1"] == kinds["Netflix"] == "input"
    assert kinds["Film"] == "film" and kinds["Ocean waves"] == "sound"


def test_each_way_to_start(home, picks) -> None:
    player = home.players["kitchen"]
    names = _named(home.run(picks.made.async_picks(SPEAKER, None)))
    for name, told in (
        ("Soul Kitchen", ("source", "Soul Kitchen")),
        ("Sunday", ("play", "favorite", "FV:2/9")),
        ("Rain on roof", ("play", "audio/mpeg", "/media/media/rain_on_roof.mp3")),
    ):
        player.told.clear()
        reply = home.run(picks.made.async_start(SPEAKER, names[name]["id"], None))
        assert player.told == [told]
        assert reply["now"] == names[name]["id"] and "ends_at" not in reply
        assert home.hass.states.get(SPEAKER).state == "playing"
    # Another start of the app remembers it.
    fresh = mp.MediaPicks(home.hass, picks.made._hooks)
    assert home.run(fresh.async_picks(SPEAKER, None))["now"] == names["Rain on roof"]["id"]


def test_the_picture_is_a_small_jpeg(home, picks) -> None:
    names = _named(home.run(picks.made.async_picks(SPEAKER, None)))
    reply = home.run(picks.made.async_picture(SPEAKER, names["Jazz24"]["id"], None))
    with Image.open(io.BytesIO(base64.b64decode(reply["jpeg"]))) as image:
        assert image.format == "JPEG" and image.size == (300, 200)
    # The player is asked itself, with the id its address held.
    assert home.players["kitchen"].told == [("image", "favorite", "FV:2/a b")]
    with pytest.raises(mp.MediaPickError) as refusal:
        home.run(picks.made.async_picture(SPEAKER, names["Sunday"]["id"], None))
    assert refusal.value.code == "no_picture"


def test_the_start_goes_with_its_timer(home, picks) -> None:
    player = home.players["kitchen"]
    names = _named(home.run(picks.made.async_picks(SPEAKER, None)))
    reply = home.run(picks.made.async_start(SPEAKER, names["Sunday"]["id"], None, minutes=30, action="off", softer=True))
    timer = picks.timers.get(SPEAKER)
    assert timer.end == "off" and int(timer.ends_at) == reply["ends_at"] and timer.softer is True
    assert ("play", "favorite", "FV:2/9") in player.told
    # A start that fails takes its timer with it, and the older one is back.
    player.refuses = True
    with pytest.raises(mp.MediaPickError) as refusal:
        home.run(picks.made.async_start(SPEAKER, names["Sunday"]["id"], None, minutes=5, action="off"))
    assert refusal.value.code == "failed"
    assert int(picks.timers.get(SPEAKER).ends_at) == reply["ends_at"]
    # Its end stops the music.
    home.run(picks.timers.async_change(SPEAKER, None, end="now"))
    assert player.told[-1] == ("stop",)


def test_no_timer_no_music(home, picks) -> None:
    player = home.players["kitchen"]
    names = _named(home.run(picks.made.async_picks(SPEAKER, None)))
    for minutes in (0, 5000, "soon"):
        with pytest.raises(mp.MediaPickError) as refusal:
            home.run(picks.made.async_start(SPEAKER, names["Sunday"]["id"], None, minutes=minutes, action="off"))
        assert refusal.value.code == "invalid"
    assert not [told for told in player.told if told[0] in ("play", "source")]


def test_a_player_somebody_may_not_control(home, picks, monkeypatch) -> None:
    from homeassistant.auth.permissions import PolicyPermissions

    names = _named(home.run(picks.made.async_picks(SPEAKER, None)))
    reader = SimpleNamespace(is_active=True, permissions=PolicyPermissions({"entities": {"all": {"read": True}}}, None))

    async def get_user(_id):
        return reader

    monkeypatch.setattr(home.hass.auth, "async_get_user", get_user)
    for ask in (
        picks.made.async_picks(SPEAKER, "u"), picks.made.async_start(SPEAKER, names["Sunday"]["id"], "u"),
        picks.made.async_picture(SPEAKER, names["Jazz24"]["id"], "u"), sf.async_script_fields(home.hass, "script.evening", "u"),
    ):
        with pytest.raises((mp.MediaPickError, sf.ScriptFieldsError)) as refusal:
            home.run(ask)
        assert refusal.value.code == "not_permitted"
    assert home.players["kitchen"].told == []


def test_what_a_script_asks_for(home) -> None:
    from homeassistant.helpers import area_registry as ar

    areas = ar.async_get(home.hass)
    made = [areas.async_get_or_create(name).id for name in ("Office", "Den")]
    fields = home.run(sf.async_script_fields(home.hass, "script.evening", None))["fields"]
    assert [field["key"] for field in fields] == [
        "mood", "candles", "room", "thing", "player", "warm", "level", "wait", "words",
    ]
    by_key = {field["key"]: field for field in fields}
    assert by_key["mood"] == {
        "key": "mood", "name": "Mood", "required": True, "default": "calm",
        "choices": [{"value": "calm", "name": "Calm and quiet"}, {"value": "party", "name": "Party"}],
    }
    assert by_key["candles"]["name"] == "Candles" and by_key["candles"]["default"] is None
    assert by_key["candles"]["choices"] == [{"value": True, "name": "On"}, {"value": False, "name": "Off"}]
    assert by_key["room"]["choices"] == [{"value": made[1], "name": "Den"}, {"value": made[0], "name": "Office"}]
    assert [one["value"] for one in by_key["thing"]["choices"]] == ["input_boolean.one", "input_boolean.two"]
    # The features' names are read, so no input boolean is among these.
    assert [one["value"] for one in by_key["player"]["choices"]] == [TV, SPEAKER]
    assert by_key["warm"]["default"] == 21 and [one["name"] for one in by_key["warm"]["choices"]] == [
        "19°C", "20°C", "21°C", "22°C",
    ]
    for key in ("level", "wait", "words"):
        assert "choices" not in by_key[key]
    assert home.run(sf.async_script_fields(home.hass, "script.plain", None)) == {"fields": []}
    for entity_id, code in (("script.gone", "not_found"), ("light.a", "invalid"), (None, "invalid")):
        with pytest.raises(sf.ScriptFieldsError) as refusal:
            home.run(sf.async_script_fields(home.hass, entity_id, None))
        assert refusal.value.code == code


def test_the_signed_ops(home, picks) -> None:
    from homeassistant.core import Context

    views = importlib.import_module(f"{_PKG}.wa_v2_views")
    data = SimpleNamespace(timed_actions=picks.timers, light_favorites=picks.favorites)

    def ask(op: str, **payload):
        ctx = SimpleNamespace(
            hass=home.hass, domain_data=data, payload=payload, user_id=None, new_context=Context,
            signed_json=lambda body, status=200: (status, body),
        )
        return home.run(views._OP_HANDLERS[op](ctx))

    status, reply = ask("media_picks", entity_id=SPEAKER)
    assert status == 200 and reply["ok"] is True
    names = _named(reply)
    status, reply = ask("media_pick_start", entity_id=SPEAKER, id=names["Sunday"]["id"])
    assert (status, reply["ok"], reply["now"]) == (200, True, names["Sunday"]["id"])
    assert ask("media_pick_picture", entity_id=SPEAKER, id=names["Jazz24"]["id"])[1]["jpeg"]
    status, reply = ask("media_pick_start", entity_id=SPEAKER, id="gone")
    assert (status, reply["ok"], reply["error"]) == (409, False, "not_found")
    assert len(ask("script_fields_get", entity_id="script.evening")[1]["fields"]) == 9
    assert ask("script_fields_get", entity_id="script.gone") == (
        409, {"ok": False, "error": "not_found", "message": "no such script"},
    )


def test_the_panels_commands(home, picks) -> None:
    ws = importlib.import_module(f"{_PKG}.media_picks_ws")
    ws.async_register_media_picks_commands(home.hass)
    commands = home.hass.data["websocket_api"]

    async def ask(**message):
        user = await home.hass.auth.async_create_user("Owner", group_ids=["system-admin"])
        said = []
        connection = SimpleNamespace(
            user=user, send_result=lambda _id, reply: said.append(reply),
            send_error=lambda _id, code, text: said.append(code),
            async_handle_exception=lambda _msg, err: said.append(err),
        )
        handler, schema = commands[message["type"]]
        handler(home.hass, connection, schema({"id": 1, **message}))
        async with asyncio.timeout(10):
            while not said:
                await asyncio.sleep(0.01)
        return said

    [reply] = home.run(ask(type="wrist_assistant/media_picks", entity_id=SPEAKER))
    assert "Sunday" in _named(reply)
    [reply] = home.run(ask(type="wrist_assistant/script_fields_get", entity_id="script.evening"))
    assert len(reply["fields"]) == 9
    assert home.run(ask(type="wrist_assistant/media_picks", entity_id="media_player.gone")) == ["not_found"]
    assert home.run(ask(type="wrist_assistant/script_fields_get", entity_id="light.a")) == ["invalid"]
    # What a sensor costs or uses, and the marks, which are the home's. This
    # home has no recorder, so it has no usual day.
    home.hass.states.async_set("sensor.warm", "21", {"state_class": "measurement"})
    assert home.run(ask(type="wrist_assistant/prices_get", entity_id="sensor.warm")) == ["no_prices"]
    assert home.run(ask(type="wrist_assistant/usual_get", entity_id="sensor.warm")) == ["no_history"]
    assert home.run(ask(type="wrist_assistant/usual_day_get", entity_id="sensor.warm")) == ["no_history"]
    [reply] = home.run(ask(type="wrist_assistant/reported_get", entity_ids=["sensor.warm", "sensor.gone"]))
    assert list(reply["reported"]) == ["sensor.warm"] and reply["reported"]["sensor.warm"].keys() == {"at", "changed"}
    assert home.run(ask(type="wrist_assistant/reported_get", entity_ids=["sensor.warm"] * 21)) == ["invalid"]
    marks = {"type": "wrist_assistant/tile_marks_get", "entity_ids": ["tile:a"]}
    before = home.hass.data.pop(mp.DOMAIN, None)
    assert home.run(ask(**marks)) == ["unavailable"]
    asked = []
    held = SimpleNamespace(get_many=lambda keys: asked.extend(keys) or {"tile:a": {"count": 2}})
    home.hass.data[mp.DOMAIN] = SimpleNamespace(tile_marks=held)
    assert home.run(ask(**marks)) == [{"marks": {"tile:a": {"count": 2}}}] and asked == ["tile:a"]
    home.hass.data.pop(mp.DOMAIN)
    if before is not None:
        home.hass.data[mp.DOMAIN] = before
