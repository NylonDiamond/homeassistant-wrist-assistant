"""Put it back on a real Home Assistant: its bus says a call before it runs, its
groups and scenes call their members in the same context, and a lock, a garage
and a lamp of it go back. Skipped where Home Assistant is not installed.
"""

from __future__ import annotations

import asyncio
import importlib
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

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_put_back_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
_const = types.ModuleType(f"{_PKG}.const")
_const.DOMAIN = "wrist_assistant"
sys.modules[f"{_PKG}.const"] = _const
pb = importlib.import_module(f"{_PKG}.put_back")

CONFIG = """
http:
  server_host: 127.0.0.1
  server_port: {port}
input_boolean:
  a:
  b:
  bolt:
    initial: false
  gate:
    initial: true
  guest:
    initial: false
input_number:
  a:
    min: 0
    max: 255
    initial: 102
template:
  - light:
      - name: A
        unique_id: a
        state: "{{{{ is_state('input_boolean.a', 'on') }}}}"
        level: "{{{{ states('input_number.a') | int }}}}"
        turn_on:
          action: input_boolean.turn_on
          target: {{entity_id: input_boolean.a}}
        turn_off:
          action: input_boolean.turn_off
          target: {{entity_id: input_boolean.a}}
        set_level:
          - action: input_number.set_value
            target: {{entity_id: input_number.a}}
            data: {{value: "{{{{ brightness }}}}"}}
          - action: input_boolean.turn_on
            target: {{entity_id: input_boolean.a}}
      - name: B
        unique_id: b
        state: "{{{{ is_state('input_boolean.b', 'on') }}}}"
        turn_on:
          action: input_boolean.turn_on
          target: {{entity_id: input_boolean.b}}
        turn_off:
          action: input_boolean.turn_off
          target: {{entity_id: input_boolean.b}}
  - switch:
      - name: Night Mode
        unique_id: night
        turn_on:
          action: lock.lock
          target: {{entity_id: lock.front}}
        turn_off:
          action: lock.unlock
          target: {{entity_id: lock.front}}
  - lock:
      - name: Front
        unique_id: front
        state: "{{{{ is_state('input_boolean.bolt', 'on') }}}}"
        lock:
          action: input_boolean.turn_on
          target: {{entity_id: input_boolean.bolt}}
        unlock:
          action: input_boolean.turn_off
          target: {{entity_id: input_boolean.bolt}}
  - cover:
      - name: Garage
        unique_id: garage
        device_class: garage
        state: "{{{{ is_state('input_boolean.gate', 'on') }}}}"
        open_cover:
          action: input_boolean.turn_on
          target: {{entity_id: input_boolean.gate}}
        close_cover:
          action: input_boolean.turn_off
          target: {{entity_id: input_boolean.gate}}
automation:
  - alias: Welcome
    triggers:
      - trigger: state
        entity_id: input_boolean.guest
    conditions: "{{{{ false }}}}"
    actions:
      - action: cover.open_cover
        target: {{entity_id: cover.garage}}
light:
  - platform: group
    name: Both
    unique_id: both
    entities: [light.a, light.b]
scene:
  - name: Evening
    entities:
      light.b: "on"
      light.a: "off"
script:
  movie:
    sequence:
      - action: light.turn_off
        target: {{entity_id: light.a}}
"""


@pytest.fixture(scope="module")
def home(tmp_path_factory):
    from homeassistant import block_async_io, bootstrap, runner
    from homeassistant.const import EVENT_CALL_SERVICE, EVENT_STATE_CHANGED
    from homeassistant.core import Context, callback

    with socket.socket() as one:
        one.bind(("127.0.0.1", 0))
        port = one.getsockname()[1]
    folder = tmp_path_factory.mktemp("home")
    (folder / "configuration.yaml").write_text(CONFIG.format(port=port))
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    async def start():
        block_async_io.enable = lambda: None
        hass = await bootstrap.async_setup_hass(runner.RuntimeConfig(
            config_dir=str(folder), skip_pip=False, log_no_color=True, log_rotate_days=None,
        ))
        assert hass is not None and not hass.config.recovery_mode
        await hass.async_start()
        await hass.async_block_till_done()
        user = await hass.auth.async_create_user("Ann", group_ids=["system-users"])
        return hass, user.id

    hass, user_id = loop.run_until_complete(asyncio.wait_for(start(), 300))
    back = pb.PutBack(hass)
    hass.bus.async_listen(EVENT_CALL_SERVICE, callback(lambda event: back.async_call_service(event)))
    hass.bus.async_listen(EVENT_STATE_CHANGED, callback(lambda event: back.async_state_changed(event)))

    def tap(domain, service, entity_id, **data):
        # Each tap is a change of its own here.
        for change in back._changes.get(user_id, []):
            change.last -= 10

        async def go():
            context = Context(user_id=user_id)
            back.note_context(context.id, user_id, "phone")
            await hass.services.async_call(domain, service, {"entity_id": entity_id, **data}, blocking=True, context=context)
            await hass.async_block_till_done()

        loop.run_until_complete(go())

    def tap_room(area_id):
        async def go():
            context = Context(user_id=user_id)
            back.note_context(context.id, user_id, "phone")
            await hass.services.async_call("light", "turn_off", {"area_id": area_id}, blocking=True, context=context)
            await hass.async_block_till_done()

        loop.run_until_complete(go())

    def do(last, confirmed=None):
        async def go():
            context = Context(user_id=user_id)
            back.note_context(context.id, user_id, "phone")
            reply = await back.async_do(last["id"], confirmed, user_id, "phone", context)
            await hass.async_block_till_done()
            return reply

        return loop.run_until_complete(go())

    yield SimpleNamespace(
        hass=hass, tap=tap, tap_room=tap_room, do=do, back=back, user_id=user_id, run=loop.run_until_complete,
        last=lambda: loop.run_until_complete(back.async_get(user_id, "phone"))["last"],
        state=lambda one: hass.states.get(one),
    )
    loop.run_until_complete(hass.async_stop(force=True))


def _from(last) -> dict[str, str]:
    return {one["entity_id"]: one["from"] for one in last["things"]}


@pytest.fixture(autouse=True)
def fresh(home):
    home.tap("light", "turn_on", "light.a", brightness=102)
    home.tap("light", "turn_off", "light.b")
    home.back._changes.clear()
    home.back._follows.clear()


def test_a_lamp(home) -> None:
    home.tap("light", "turn_on", "light.a", brightness=255)
    last = home.last()
    assert _from(last)["light.a"] == "40%"
    assert home.do(last)["changed"] >= 1
    assert home.state("light.a").attributes["brightness"] == 102
    assert home.last() is None


def test_a_group(home) -> None:
    home.tap("light", "turn_off", "light.both")
    assert home.state("light.a").state == "off"
    last = home.last()
    assert next(iter(_from(last))) == "light.both"
    home.do(last)
    assert home.state("light.a").state == "on"
    assert home.state("light.b").state == "off"


def test_a_scene_and_a_script(home) -> None:
    home.tap("scene", "turn_on", "scene.evening")
    assert home.state("light.b").state == "on"
    last = home.last()
    assert {"light.a", "light.b"} <= _from(last).keys()
    home.do(last)
    assert (home.state("light.a").state, home.state("light.b").state) == ("on", "off")
    home.tap("light", "turn_on", "light.b")
    home.tap("script", "turn_on", "script.movie")
    assert home.state("light.a").state == "off"
    assert home.last() is None


def test_a_lock_and_a_garage(home) -> None:
    for domain, close, entity_id, was, now in (
        ("lock", "lock", "lock.front", "unlocked", "locked"),
        ("cover", "close_cover", "cover.garage", "open", "closed"),
    ):
        assert home.state(entity_id).state == was
        home.tap(domain, close, entity_id)
        assert home.state(entity_id).state == now
        last = home.last()
        reply = home.do(last)
        assert [one["entity_id"] for one in reply["ask"]] == [entity_id]
        assert home.state(entity_id).state == now
        assert home.do(last, [entity_id])["changed"] >= 1
        assert home.state(entity_id).state == was


def test_on_and_off_for_any_thing(home) -> None:
    home.tap("homeassistant", "turn_off", "light.a")
    assert _from(home.last())["light.a"] == "40%"
    home.do(home.last())
    assert home.state("light.a").state == "on"


def test_an_op_that_calls_each_thing_in_a_task(home) -> None:
    """As Lock Up does, with a lock and a door each made of a switch."""
    from homeassistant.core import Context

    context = Context(user_id=home.user_id)
    home.back.note_context(context.id, home.user_id, "phone")

    async def go():
        await asyncio.gather(*(
            home.hass.async_create_task(
                home.hass.services.async_call(domain, service, {"entity_id": one}, blocking=True, context=context),
                name=f"wrist_assistant_lock_up_{one}",
            )
            for domain, service, one in (("lock", "lock", "lock.front"), ("cover", "close_cover", "cover.garage"), ("light", "turn_off", "light.both"))
        ))
        await home.hass.async_block_till_done()

    home.run(go())
    last = home.last()
    assert set(_from(last)) == {"lock.front", "cover.garage", "light.both"}
    assert len(home.do(last)["ask"]) == 2
    assert (home.state("lock.front").state, home.state("cover.garage").state) == ("locked", "closed")
    assert home.state("light.a").state == "on"
    home.do(last, ["lock.front", "cover.garage"])
    assert (home.state("lock.front").state, home.state("cover.garage").state) == ("unlocked", "open")


def test_a_switch_that_unlocks_and_one_an_automation_hears(home) -> None:
    for domain, entity_id in (("switch", "switch.night_mode"), ("input_boolean", "input_boolean.guest")):
        # One made from a template says nothing before its first turn.
        home.tap(domain, "turn_off", entity_id)
        home.tap(domain, "turn_on", entity_id)
        last = home.last()
        reply = home.do(last)
        assert [one["entity_id"] for one in reply["ask"]] == [entity_id]
        assert home.state(entity_id).state == "on"
    assert home.state("lock.front").state == "locked"
    home.tap("lock", "unlock", "lock.front")


def test_a_call_for_a_room(home) -> None:
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    async def put():
        area = ar.async_get(home.hass).async_create("Den")
        er.async_get(home.hass).async_update_entity("light.a", area_id=area.id)
        return area.id

    home.tap_room(home.run(put()))
    assert home.state("light.a").state == "off"
    assert _from(home.last()) == {"light.a": "40%"}
