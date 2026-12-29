"""The family book, the photo frame and saying words in rooms in a real Home
Assistant: one of its own starts in a folder of the test, with speakers, a voice,
a satellite, a calendar and a media folder.

Home Assistant is no part of the test requirements, so these are skipped
without it. To run them:

    uv venv --python 3.14 /tmp/ha && VIRTUAL_ENV=/tmp/ha uv pip install homeassistant -r tests/requirements.txt
    /tmp/ha/bin/python -m pytest tests/test_subjects_home.py
"""

from __future__ import annotations

import asyncio
import base64
import importlib
import io
import json
import logging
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
_PKG = "wa_subjects_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
fb = importlib.import_module(f"{_PKG}.family_book")
fp = importlib.import_module(f"{_PKG}.frame_pictures")
an = importlib.import_module(f"{_PKG}.announce")

PLAYER = '''
from homeassistant.components.media_player import MediaPlayerEntity, MediaPlayerEntityFeature as F, MediaPlayerState

PLAYERS = {}


class Player(MediaPlayerEntity):
    _attr_should_poll = False
    _attr_state = MediaPlayerState.IDLE
    _attr_supported_features = F.VOLUME_SET | F.PLAY_MEDIA
    _attr_volume_level = 0.2

    def __init__(self, name):
        self._attr_name = self._attr_unique_id = name
        self.told = []

    async def async_set_volume_level(self, volume):
        self._attr_volume_level = volume
        self.told.append(("volume", volume))
        self.async_write_ha_state()

    async def async_play_media(self, media_type, media_id, **kwargs):
        self.told.append(("play", media_type))


async def async_setup_platform(hass, config, add, discovery_info=None):
    for name in ("kitchen", "den"):
        PLAYERS[name] = Player(name)
    add(PLAYERS.values())
'''

CALENDAR = '''
from datetime import timedelta
from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.util import dt as dt_util


class Dinners(CalendarEntity):
    _attr_name = "dinners"

    @property
    def event(self):
        return None

    async def async_get_events(self, hass, start, end):
        today = dt_util.start_of_local_day()
        return [
            CalendarEvent(start=today + timedelta(hours=18), end=today + timedelta(hours=19), summary="Curry"),
            CalendarEvent(start=today.date() + timedelta(days=1), end=today.date() + timedelta(days=2), summary="Pizza"),
        ]


async def async_setup_platform(hass, config, add, discovery_info=None):
    add([Dinners()])
'''

SWITCH = '''
from homeassistant.components.switch import SwitchEntity
from homeassistant.exceptions import HomeAssistantError

BLOCKERS = []


class Blocker(SwitchEntity):
    """An ad blocker that says what it is only when it is read."""

    _attr_should_poll = False
    _attr_name = _attr_unique_id = "Pi-hole"
    _attr_is_on = True
    is_blocking = True
    is_late = False

    async def _set(self, on):
        self.is_blocking = on
        if self.is_late:
            raise HomeAssistantError("no answer in time")
        self._attr_is_on = on
        self.async_write_ha_state()

    async def async_turn_on(self, **kwargs):
        await self._set(True)

    async def async_turn_off(self, **kwargs):
        await self._set(False)

    def say(self, on, available=True):
        self._attr_is_on, self._attr_available = on, available
        self.async_write_ha_state()


async def async_setup_platform(hass, config, add, discovery_info=None):
    BLOCKERS.append(Blocker())
    add(BLOCKERS)
'''

CONFIG = """
homeassistant:
  name: Test
  time_zone: America/Denver
  auth_providers:
    - type: homeassistant
  media_dirs:
    local: {media}
http:
  server_host: 127.0.0.1
  server_port: {port}
websocket_api:
media_source:
media_player:
  - platform: subjecttest
calendar:
  - platform: subjecttest
switch:
  - platform: subjecttest
tts:
"""


def _port() -> int:
    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        return one.getsockname()[1]


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    """A Home Assistant that runs, with the book, and two people in it."""
    from homeassistant import bootstrap, runner

    folder = tmp_path_factory.mktemp("home")
    media = folder / "media"
    (media / "trips").mkdir(parents=True)
    Image.new("RGB", (1600, 1200), (200, 30, 30)).save(media / "trips" / "a.jpg")
    platform = folder / "custom_components" / "subjecttest"
    platform.mkdir(parents=True)
    (platform / "__init__.py").write_text("")
    (platform / "manifest.json").write_text('{"domain": "subjecttest", "name": "Subject test", "version": "1.0.0"}')
    (platform / "media_player.py").write_text(PLAYER)
    (platform / "calendar.py").write_text(CALENDAR)
    (platform / "switch.py").write_text(SWITCH)
    (folder / "configuration.yaml").write_text(CONFIG.format(media=media, port=_port()))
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
        mum = await hass.auth.async_create_user("Mum", group_ids=["system-admin"])
        kid = await hass.auth.async_create_user("Emma", group_ids=["system-users"])
        book = fb.FamilyBook(hass)
        await book.async_load()
        return hass, {"mum": mum, "kid": kid}, book

    hass, people, book = loop.run_until_complete(asyncio.wait_for(start(), 300))
    from custom_components.subjecttest import media_player as players

    from custom_components.subjecttest import switch as blockers

    yield SimpleNamespace(
        hass=hass, run=loop.run_until_complete, people=people, book=book, players=players.PLAYERS, blocker=blockers.BLOCKERS[0]
    )
    loop.run_until_complete(book.async_shutdown())
    loop.run_until_complete(hass.async_stop(force=True))
    sys.path[:] = path
    for name in [name for name in sys.modules if name.split(".")[0] == "custom_components"]:
        del sys.modules[name]


@pytest.fixture
def signed(home):
    """Ask as a paired device does. Answers ``(status, reply)``."""
    from homeassistant.core import Context

    views = importlib.import_module(f"{_PKG}.wa_v2_views")

    def ask(op: str, by="mum", **payload):
        ctx = SimpleNamespace(
            hass=home.hass, domain_data=SimpleNamespace(family_book=home.book, widget_secret_store=None), payload=payload, watch_id="w",
            user_id=home.people[by].id if by else None, new_context=Context, signed_json=lambda body, status=200: (status, body),
        )
        return home.run(views._OP_HANDLERS[op](ctx))

    return ask


@pytest.fixture
def panel(home, monkeypatch):
    """Ask over Home Assistant's own WebSocket code, with what it logs."""
    from homeassistant.components.websocket_api.connection import ActiveConnection

    ws = importlib.import_module(f"{_PKG}.subjects_ws")
    ws.async_register_subjects_commands(home.hass)
    monkeypatch.setitem(home.hass.data, "wrist_assistant", SimpleNamespace(family_book=home.book))

    def ask(op: str, by="mum", **payload):
        said = []

        async def run():
            connection = ActiveConnection(logging.getLogger("test.socket"), home.hass, said.append, home.people[by], None, None)
            connection.async_handle({"id": 7, "type": f"wrist_assistant/{op}", **payload})
            async with asyncio.timeout(10):
                while not said:
                    await asyncio.sleep(0.01)
        home.run(run())
        [reply] = said
        reply = json.loads(reply) if isinstance(reply, bytes | str) else reply
        assert reply["id"] == 7
        return reply["result"] if reply["success"] else reply["error"]["code"]

    return ask


def test_a_phone_and_the_panel_share_one_book(home, signed, panel) -> None:
    status, reply = signed("chores_edit", kid={"name": "Emma"})
    assert (status, reply["ok"], reply["is_parent"], reply["time_zone"]) == (200, True, True, "America/Denver")
    kid = reply["id"]
    job = panel("chores_edit", job={"kid": kid, "name": "Dishes", "points": 5, "check": True})["id"]
    assert signed("chore_done", by="kid", job=job, on=True)[1]["waiting"][0]["job"] == job
    today = panel("chores_get", by="kid")["today"]
    assert panel("chore_check", by="kid", job=job, day=today, ok=True) == "not_permitted"
    assert signed("chore_check", by="kid", job=job, day=today, ok=True)[1]["error"] == "not_permitted"
    reply = panel("chore_check", job=job, day=today, ok=True)
    assert reply["kids"][0]["points"] == 5 and reply["done"][today][job]["by"] == "Emma"
    assert signed("chores_edit", kid={"name": ""})[0] == 400
    # The panel says ``entry`` for the line of the log.
    panel("baby_edit", baby={"name": "Mia"})
    line = panel("baby_add", kind="sleep")["id"]
    assert panel("baby_change", entry=line, end=None)["sleeping"] == line
    assert panel("baby_remove", entry=line)["log"] == [] and panel("baby_remove", entry=line) == "not_found"
    assert signed("medicines_edit", who={"name": "Ann"})[0] == 200


def test_an_open_panel_hears_that_the_book_changed(home, signed, panel) -> None:
    from homeassistant.components.websocket_api.connection import ActiveConnection

    said = []

    async def listen():
        connection = ActiveConnection(logging.getLogger("test.socket"), home.hass, said.append, home.people["kid"], None, None)
        connection.async_handle({"id": 3, "type": "wrist_assistant/family_book_subscribe"})
        return connection

    def heard():
        rows = [json.loads(one) if isinstance(one, bytes | str) else one for one in said]
        return [row["event"] for row in rows if row["type"] == "event"]

    connection = home.run(listen())
    first = heard()
    assert [list(one) for one in first] == [["rev"]] and first[0]["rev"] == home.book.rev
    signed("chores_edit", kid={"name": "Emma"})
    # Only the number, never who or what.
    assert heard()[1:] == [{"rev": home.book.rev}] and home.book.rev > first[0]["rev"]
    connection.subscriptions.pop(3)()
    panel("baby_edit", baby={"name": "Mia"})
    assert len(heard()) == 2


def test_nothing_that_is_refused_is_written_to_the_log(panel, caplog) -> None:
    caplog.set_level(logging.INFO)
    for op, payload in (
        ("chores_edit", {"kid": {"name": "Secretly" * 9}}), ("meal_set", {"day": "Secretly", "text": "Secretly"}),
        ("medicines_edit", {"medicine": "Secretly"}), ("baby_add", {"kind": "Secretly", "baby": {"Secretly": 1}}),
        ("frame_picture", {"entry": "Secretly", "width": "Secretly"}), ("frame_list", {"source": ["Secretly"]}),
    ):
        assert panel(op, **payload) in ("invalid", "not_found")
    assert "Secretly" not in caplog.text


def test_a_calendar_fills_the_dinners(signed) -> None:
    status, reply = signed("meals_get", entity_id="calendar.dinners", days=3)
    assert status == 200 and list(reply["meals"].values()) == [{"text": one, "from": "calendar"} for one in ("Curry", "Pizza")]
    assert signed("meals_get", entity_id="calendar.nothere")[1]["meals"] == {}


def test_a_frame_of_the_media_folder(signed, panel) -> None:
    [folder] = signed("frame_folders", by="kid")[1]["folders"]
    assert folder == {"id": "media-source://media_source/local/trips", "name": "trips", "count": 1}
    [picture] = signed("frame_list", by="kid", source=folder["id"])[1]["pictures"]
    status, reply = signed("frame_picture", by="kid", id=picture["id"], width=4000)
    # This device is no iPhone.
    assert status == 200 and Image.open(io.BytesIO(base64.b64decode(reply["jpeg"]))).size == (420, 315)
    assert signed("frame_picture", id=picture["id"], width=400) == (
        409, {"ok": False, "error": "not_found", "message": "ask for the list first"})
    [own] = panel("frame_list", source=folder["id"])["pictures"]
    drawn = panel("frame_picture", entry=own["id"], width=4000)
    assert Image.open(io.BytesIO(base64.b64decode(drawn["jpeg"]))).size == (1200, 900)
    assert signed("frame_list", source="media-source://media_source/local/../..")[1]["error"] == "not_found"


def test_a_book_the_disk_does_not_give_is_left_alone(home) -> None:
    async def run() -> None:
        book = fb.FamilyBook(home.hass)
        file = Path(home.hass.config.path(".storage", "wrist_assistant.family_book"))
        await home.book._store.async_save(home.book._serialize())
        kept, mum = file.read_text(), home.people["mum"].id
        file.chmod(0)
        try:
            await book.async_load()
            with pytest.raises(fb.BookError) as refused:
                await fb.async_run(home.hass, book, "chores_edit", {"kid": {"name": "Leo"}}, mum)
            assert refused.value.code == "unavailable" and not book.is_read
        finally:
            file.chmod(0o600)
        assert file.read_text() == kept
        assert await book.async_read_again()
        reply = await fb.async_run(home.hass, book, "chores_get", {}, mum)
        assert reply["kids"] == (await fb.async_run(home.hass, home.book, "chores_get", {}, mum))["kids"]
        await book.async_shutdown()

    home.run(run())


def test_a_paused_ad_blocker_comes_back_on(home) -> None:
    """The timers as setup wires them, and an ad blocker with the contexts Home
    Assistant itself gives its reports."""
    from homeassistant.const import EVENT_STATE_CHANGED
    from homeassistant.core import Context, callback

    ta, act = (importlib.import_module(f"{_PKG}.{name}") for name in ("timed_actions", "activity"))
    hass, blocker, ads = home.hass, home.blocker, "switch.pi_hole"

    async def run() -> None:
        contexts, hooks = act.ActivityContexts(), ta.HassHooks(hass)
        hooks.note_context = lambda context_id: contexts.note_context(context_id, act.SOURCE_TIMER)
        timers = ta.TimedActions(hass, hooks)
        await timers.async_load()
        reasons: list[str] = []
        timers.async_add_end_listener(lambda _timer, reason: reasons.append(reason))

        @callback
        def changed(event) -> None:
            if timers.follows(event.data["entity_id"]):
                old, new = event.data["old_state"], event.data["new_state"]
                hass.async_create_task(timers.async_note_state(
                    ads, new and new.state, old and old.state, by_hand=act.is_by_hand(event.context, contexts.source_of(event.context.id)),
                ))

        stop = hass.bus.async_listen(EVENT_STATE_CHANGED, changed)
        assert hooks.is_ad_blocker(ads) and not hooks.is_ad_blocker("switch.heater")
        guest = await hass.auth.async_create_user("Guest", group_ids=["system-admin"])

        async def pause(user=home.people["mum"]) -> None:
            reasons.clear()
            assert await timers.async_start(ads, 5, "on", user.id)
            await hass.async_block_till_done()
            assert not blocker.is_blocking and ads in timers.snapshot()

        # One old reading right after the call: Home Assistant puts it in the
        # call's own context, which has a person in it.
        await pause()
        blocker.say(True)
        await hass.async_block_till_done()
        assert hass.states.get(ads).context.user_id == home.people["mum"].id
        assert timers.follows(ads) and timers.snapshot() == {} and reasons == []
        blocker.say(False)
        await hass.async_block_till_done()
        assert ads in timers.snapshot()
        # Somebody turns it on in Home Assistant.
        await hass.services.async_call("switch", "turn_on", {"entity_id": ads}, blocking=True, context=Context(user_id=guest.id))
        await hass.async_block_till_done()
        assert not timers.follows(ads) and reasons == ["already_there"] and blocker.is_blocking
        # It goes off and says that it failed, and says off only later.
        blocker.is_late, reasons[:] = True, []
        with pytest.raises(ta.TimedActionError):
            await timers.async_start(ads, 5, "on", guest.id)
        assert not blocker.is_blocking and timers.follows(ads) and timers.snapshot() == {}
        blocker.is_late = False
        blocker.say(False)
        await hass.async_block_till_done()
        assert ads in timers.snapshot()
        # Its time is up, and who paused it is no user any more.
        await hass.auth.async_remove_user(guest)
        await timers._async_fire(ads)
        await hass.async_block_till_done()
        assert blocker.is_blocking and hass.states.get(ads).state == "on" and reasons == ["time_up"] and not timers.follows(ads)
        # It is away at the end, and is asked again when it is back.
        await pause()
        blocker.say(False, available=False)
        await timers._async_fire(ads)
        await hass.async_block_till_done()
        assert not blocker.is_blocking and reasons == []
        blocker.say(False)
        await hass.async_block_till_done()
        assert blocker.is_blocking and reasons == ["time_up"]
        stop()
        timers.async_shutdown()

    home.run(run())


def test_words_in_rooms(home, signed) -> None:
    from homeassistant.components.tts import TextToSpeechEntity
    from homeassistant.helpers.entity_component import DATA_INSTANCES

    assert signed("announce", rooms=["media_player.kitchen"], text="Dinner")[1]["error"] == "no_voice"

    class Voice(TextToSpeechEntity):
        _attr_name = _attr_unique_id = "voice"
        entity_id = "tts.voice"
        _attr_default_language = "en"
        _attr_supported_languages = ["en"]

        async def async_get_tts_audio(self, message, language, options):
            return "mp3", b"x"

    home.run(home.hass.data[DATA_INSTANCES]["tts"].async_add_entities([Voice()]))
    status, reply = signed("announce", rooms=["media_player.kitchen", "media_player.gone"], text="Dinner", volume=55)
    assert (status, reply) == (200, {"ok": True, "said": ["media_player.kitchen"], "failed": ["media_player.gone"]})
    assert home.players["kitchen"].told == [("volume", 0.55), ("play", "music")]
    home.run(an.announcer(home.hass).async_shutdown())
    assert home.players["kitchen"].told[-1] == ("volume", 0.2) and home.players["den"].told == []
    assert signed("announce", rooms=[], text="Dinner")[0] == 400
