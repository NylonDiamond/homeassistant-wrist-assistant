"""Put it back (``put_back.py``, ``put_back_values.py``): what is noted before a
change, what is put back and what is left alone, that nothing opens that was not
confirmed, and the remembered rooms. Runs against a small stand-in for Home
Assistant whose bus says each call before it runs, as the real one does.
"""

from __future__ import annotations

import asyncio
import importlib
import itertools
import sys
import types
from pathlib import Path
from typing import Any

import pytest

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_put_back_under_test"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
_const = types.ModuleType(f"{_PKG}.const")
_const.DOMAIN = "wrist_assistant"
sys.modules[f"{_PKG}.const"] = _const
pv = importlib.import_module(f"{_PKG}.put_back_values")
pb = importlib.import_module(f"{_PKG}.put_back")
house = importlib.import_module(f"{_PKG}.house")

_ids = itertools.count()


class Context:
    def __init__(self, user_id: str | None = None, parent_id: str | None = None) -> None:
        self.id = f"c{next(_ids)}"
        self.user_id = user_id
        self.parent_id = parent_id


class Store:
    saved: dict[str, Any] = {}

    def __init__(self, hass, version, key) -> None:
        self.key = key

    async def async_load(self):
        return Store.saved.get(self.key)

    async def async_save(self, data) -> None:
        Store.saved[self.key] = data


class Home:
    """Does what it is asked at once, unless a thing is in ``broken``."""

    def __init__(self, states: dict[str, tuple[str, dict[str, Any]]], areas: dict[str, str] | None = None) -> None:
        self.table = {key: types.SimpleNamespace(entity_id=key, state=s, attributes=dict(a)) for key, (s, a) in states.items()}
        self.calls: list[tuple[str, str, dict[str, Any]]] = []
        self.broken: set[str] = set()
        self.slow: set[str] = set()
        self.now = 1000.0
        self.states = types.SimpleNamespace(
            get=self.table.get,
            async_all=lambda domain=None: [s for k, s in self.table.items() if domain is None or k.startswith(domain + ".")],
        )
        self.services = types.SimpleNamespace(async_call=self._call)
        self.forbidden: set[str] = set()
        self.data: dict[str, Any] = {}
        user = types.SimpleNamespace(
            is_active=True,
            permissions=types.SimpleNamespace(check_entity=lambda one, _policy: one not in self.forbidden),
        )

        async def get_user(user_id):
            return user if user_id in ("ann", "bob") else None

        self.auth = types.SimpleNamespace(async_get_user=get_user)
        self.entries = {
            key: types.SimpleNamespace(
                entity_id=key, area_id=(areas or {}).get(key), device_id=None, disabled_by=None, hidden_by=None,
                entity_category=None, device_class=None, original_device_class=None, options={}, name=None,
                original_name=None,
            )
            for key in states
        }
        self.back = pb.PutBack(self, now=lambda: self.now)

    def async_create_task(self, coro, name=None):
        return asyncio.get_running_loop().create_task(coro, name=name)

    def set(self, entity_id: str, state: str, context: Context | None = None, **attributes: Any) -> None:
        old = self.table[entity_id]
        kept = {} if state == "off" and entity_id.startswith("light.") else old.attributes
        keep = {k: v for k, v in old.attributes.items() if k in ("friendly_name", "supported_features", "device_class", "entity_id", "code_format")}
        new = types.SimpleNamespace(entity_id=entity_id, state=state, attributes={**keep, **kept, **attributes})
        self.table[entity_id] = new
        self.back.async_state_changed(
            types.SimpleNamespace(data={"entity_id": entity_id, "new_state": new}, context=context or Context())
        )

    async def _call(self, domain, service, data, blocking=True, context=None):
        self.back.async_call_service(
            types.SimpleNamespace(data={"domain": domain, "service": service, "service_data": data}, context=context)
        )
        self.calls.append((domain, service, data))
        if domain == "scene":
            for one, state in {"light.hall": "on", "light.porch": "off"}.items():
                await self._call("light", f"turn_{state}", {"entity_id": one}, context=context)
            return
        if domain == "script":
            await self._call("light", "turn_on", {"entity_id": "light.hall"}, context=context)
            return
        named = data.get("entity_id", ())
        for one in [named] if isinstance(named, str) else named:
            if one in self.broken:
                raise RuntimeError("it does not answer")
            held = self.table.get(one)
            members = held.attributes.get("entity_id") if held is not None else None
            if members:
                await self._call(domain, service, {**data, "entity_id": list(members)}, context=context)
                self.set(one, self.table[members[0]].state, context, **{
                    k: v for k, v in data.items() if k == "brightness"
                })
            elif held is not None and one not in self.slow:
                self._do(one, service, data, context)

    def _do(self, one, service, data, context) -> None:
        state = self.table[one].state
        extra = {k: v for k, v in data.items() if k not in ("entity_id", "code")}
        if service in ("turn_on", "turn_off"):
            self.set(one, service[5:], context, **extra)
        elif service == "toggle":
            self.set(one, "off" if state == "on" else "on", context)
        elif service in ("lock", "unlock"):
            self.set(one, service + "ed", context)
        elif service in ("open_cover", "close_cover"):
            up = service == "open_cover"
            at = {"current_position": 100 if up else 0} if "current_position" in self.table[one].attributes else {}
            self.set(one, "open" if up else "closed", context, **at)
        elif service == "set_cover_position":
            self.set(one, "open" if data["position"] else "closed", context, current_position=data["position"])
        elif service == "set_hvac_mode":
            self.set(one, data["hvac_mode"], context)
        elif service == "volume_set":
            self.set(one, state, context, volume_level=data["volume_level"])
        elif service == "volume_mute":
            self.set(one, state, context, is_volume_muted=data["is_volume_muted"])
        else:
            self.set(one, state, context, **extra)

    def made_of(self, entity_id: str, **actions: Any) -> None:
        """A switch or a light made from a template."""
        held = types.SimpleNamespace(_action_scripts={k: types.SimpleNamespace(sequence=v) for k, v in actions.items()})
        self.data[entity_id.split(".")[0]] = types.SimpleNamespace(get_entity=lambda one: held if one == entity_id else None)

    def automation(self, trigger: str, *steps: Any) -> None:
        held = types.SimpleNamespace(
            entity_id="automation.a", _trigger_config=[{"trigger": "state", "entity_id": trigger}],
            action_script=types.SimpleNamespace(sequence=list(steps)),
        )
        self.data["automation"] = types.SimpleNamespace(
            entities=[held], get_entity=lambda one: held if one == "automation.a" else None
        )

    # What a device of this home does.
    async def tap(self, domain, service, entity_id, user="ann", device="phone", context=None, **data):
        context = context or Context(user)
        self.back.note_context(context.id, user, device)
        try:
            # Each thing in a task of its own, as the ops do.
            await asyncio.create_task(
                self._call(domain, service, {"entity_id": entity_id, **data}, context=context), name=f"wrist_assistant_{entity_id}"
            )
        except RuntimeError:
            pass
        return context

    async def last(self, user="ann", device="phone"):
        return (await self.back.async_get(user, device))["last"]

    async def do(self, change, confirmed=None, user="ann", device="phone", **more):
        context = Context(user)
        self.back.note_context(context.id, user, device)
        self.calls.clear()
        return await self.back.async_do(change["id"], confirmed, user, device, context, **more)


@pytest.fixture(autouse=True)
def stubbed():
    saved = dict(sys.modules)
    homes: list[Home] = []

    def stub(name: str, **attrs: object) -> None:
        module = types.ModuleType(name)
        for key, value in attrs.items():
            setattr(module, key, value)
        sys.modules[name] = module

    Store.saved = {}
    for name in ("homeassistant", "homeassistant.auth", "homeassistant.helpers"):
        stub(name)
        sys.modules[name].__path__ = []
    consts = types.ModuleType("homeassistant.auth.permissions.const")
    consts.POLICY_CONTROL, consts.POLICY_READ = "control", "read"
    stub("homeassistant.auth.permissions", const=consts)
    sys.modules["homeassistant.auth.permissions.const"] = consts
    registry = types.ModuleType("homeassistant.helpers.entity_registry")
    registry.async_get = lambda hass: types.SimpleNamespace(async_get=hass.entries.get, entities=hass.entries)
    registry.async_entries_for_device = lambda held, device: [
        one for one in held.entities.values() if one.device_id == device
    ]
    devices = types.ModuleType("homeassistant.helpers.device_registry")
    devices.async_get = lambda hass: types.SimpleNamespace(async_get=lambda _: None)
    areas = types.ModuleType("homeassistant.helpers.area_registry")
    names = {"kitchen": "Kitchen", "hall": "Hall"}
    areas.async_get = lambda hass: types.SimpleNamespace(
        async_get_area=lambda one: types.SimpleNamespace(id=one, name=names[one]) if one in names else None
    )
    for name, module in (("entity_registry", registry), ("device_registry", devices), ("area_registry", areas)):
        sys.modules[f"homeassistant.helpers.{name}"] = module
        setattr(sys.modules["homeassistant.helpers"], name, module)
    stub("homeassistant.helpers.storage", Store=Store)
    yield homes
    for key in list(sys.modules):
        if key not in saved:
            del sys.modules[key]
    sys.modules.update(saved)


COLOR = {"color_mode": "color_temp", "color_temp_kelvin": 2700}
STATES: dict[str, tuple[str, dict[str, Any]]] = {
    "light.hall": ("on", {"friendly_name": "Hall Light", "brightness": 204, **COLOR}),
    "light.porch": ("off", {"friendly_name": "Porch Light"}),
    "light.one": ("on", {"friendly_name": "One", "brightness": 102, **COLOR}),
    "light.two": ("off", {"friendly_name": "Two"}),
    "light.kitchen": ("on", {"friendly_name": "Kitchen Lights", "brightness": 102, "entity_id": ["light.one", "light.two"]}),
    "switch.fan": ("off", {"friendly_name": "Desk Fan"}),
    "switch.gate": ("on", {"friendly_name": "Gate Opener"}),
    "lock.front": ("unlocked", {"friendly_name": "Front Door"}),
    "lock.back": ("locked", {"friendly_name": "Back Door"}),
    "lock.code": ("unlocked", {"friendly_name": "Side Door", "code_format": "^\\d{4}$"}),
    "cover.garage": ("open", {"friendly_name": "Garage", "device_class": "garage"}),
    "cover.shade": ("open", {"friendly_name": "Shade", "device_class": "shade", "supported_features": 15, "current_position": 60}),
    "cover.what": ("open", {"friendly_name": "Something", "supported_features": 15, "current_position": 50}),
    "climate.home": ("heat", {"friendly_name": "Heating", "temperature": 68}),
    "media_player.tv": ("playing", {"friendly_name": "TV", "volume_level": 0.3, "is_volume_muted": False, "supported_features": 4 | 8 | 128 | 256}),
    "alarm_control_panel.home": ("disarmed", {"friendly_name": "Alarm"}),
    "scene.evening": ("x", {"friendly_name": "Evening", "entity_id": ["light.hall", "light.porch"]}),
}
AREAS = {key: "kitchen" for key in ("light.kitchen", "lock.front", "lock.back", "cover.shade", "climate.home", "media_player.tv", "switch.fan", "alarm_control_panel.home")}


def run(story) -> Home:
    home = Home(STATES, AREAS)
    asyncio.run(story(home))
    return home


def opened(home: Home) -> list[Any]:
    return [
        call for call in home.calls
        if call[1] in ("unlock", "open", "open_cover", "set_cover_position") or call[0] == "switch" and call[1] == "turn_on"
    ]


# ── the last change ───────────────────────────────────────────────────


def test_a_dimmed_light_comes_back_and_is_named() -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        last = await home.last()
        assert last["things"] == [
            {"entity_id": "light.hall", "name": "Hall Light", "domain": "light", "from": "80%", "to": "20%"}
        ]
        assert await home.do(last) == {"changed": 1, "ask": [], "code": [], "failed": [], "skipped": 0}
        assert home.calls == [("light", "turn_on", {"entity_id": "light.hall", "brightness": 204})]
        # Putting back is no change of its own.
        assert await home.last() is None
        with pytest.raises(house.HouseError):
            await home.do(last)

    run(story)


def test_a_slider_is_one_change_from_before_its_first_call() -> None:
    async def story(home):
        for level in range(200, 20, -10):
            await home.tap("light", "turn_on", "light.hall", brightness=level)
            home.now += 0.4
        last = await home.last()
        assert last["things"][0]["from"] == "80%"
        await home.do(last)
        assert home.calls[0][2]["brightness"] == 204
        assert await home.last() is None

    run(story)


def test_an_off_light_gets_its_brightness_and_color_back() -> None:
    async def story(home):
        await home.tap("light", "turn_off", "light.hall")
        await home.do(await home.last())
        assert home.calls == [("light", "turn_on", {"entity_id": "light.hall", "brightness": 204, "color_temp_kelvin": 2700})]

    run(story)


def test_the_changes_come_back_one_by_one_newest_first() -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        home.now += 5
        await home.tap("light", "turn_off", "light.hall")
        home.now += 5
        await home.tap("switch", "turn_on", "switch.fan")
        first = await home.last()
        assert [(one["name"], one["from"]) for one in first["things"]] == [("Desk Fan", "Off")]
        await home.do(first)
        await home.do(await home.last())
        assert home.calls[0][2]["brightness"] == 51
        last = await home.last()
        assert last["things"][0]["from"] == "80%"
        await home.do(last)
        assert home.table["light.hall"].attributes["brightness"] == 204
        assert await home.last() is None

    run(story)


def test_a_group_goes_back_lamp_by_lamp_and_is_named_as_the_group() -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.kitchen", brightness=255)
        last = await home.last()
        assert [(one["name"], one["from"]) for one in last["things"]] == [("Kitchen Lights", "40%")]
        reply = await home.do(last)
        assert reply["changed"] == 1
        # The lamp that was off goes off again, which a group call cannot do.
        assert sorted(home.calls, key=str) == [
            ("light", "turn_off", {"entity_id": "light.two"}),
            ("light", "turn_on", {"entity_id": "light.one", "brightness": 102}),
        ]

    run(story)


def test_what_somebody_else_changed_since_is_left_alone() -> None:
    async def story(home):
        context = await home.tap("light", "turn_on", "light.hall", brightness=51)
        await home.tap("switch", "turn_on", "switch.fan", context=context)
        home.set("light.hall", "on", Context("bob"), brightness=150)
        last = await home.last()
        assert [one["entity_id"] for one in last["things"]] == ["switch.fan"]
        reply = await home.do(last)
        assert (reply["changed"], reply["skipped"]) == (1, 1)
        assert [call[2]["entity_id"] for call in home.calls] == ["switch.fan"]

    run(story)


@pytest.mark.parametrize("later", [1, 5, 60])
def test_a_hand_at_the_switch_is_somebody_else(later) -> None:
    async def story(home):
        await home.tap("switch", "turn_on", "switch.fan")
        home.now += later
        home.set("switch.fan", "off")
        # As it was before: nothing to put back, and the older one shows.
        assert await home.last() is None
        await home.tap("light", "turn_off", "light.hall")
        home.now += later
        home.set("light.hall", "on", brightness=10)
        assert await home.last() is None

    run(story)


def test_a_light_turned_on_and_dimmed_by_another_stays() -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.porch", brightness=200)
        home.now += 60
        home.set("light.porch", "on", Context("bob"), brightness=40)
        assert await home.last() is None

    run(story)


def test_a_lamp_that_says_it_late_or_a_little_off_is_still_this_change() -> None:
    async def story(home):
        home.slow.add("light.hall")
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        last = await home.last()
        assert last["things"][0]["name"] == "Hall Light"
        home.now += 2
        home.set("light.hall", "on", brightness=52)
        home.now += 40
        home.set("light.hall", "on", brightness=50)
        home.slow.clear()
        assert (await home.do(last))["changed"] == 1

    run(story)


def test_a_call_that_failed_or_changed_nothing_shows_the_one_before() -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        home.now += 5
        home.broken.add("switch.fan")
        await home.tap("switch", "turn_on", "switch.fan")
        await home.tap("lock", "lock", "lock.back")
        home.now += 5
        assert (await home.last())["things"][0]["name"] == "Hall Light"

    run(story)


@pytest.mark.parametrize(
    ("domain", "service", "entity_id"),
    [
        ("script", "turn_on", "script.movie"), ("script", "movie", "script.movie"), ("button", "press", "button.x"),
        ("media_player", "media_next_track", "media_player.tv"), ("alarm_control_panel", "alarm_arm_away", "alarm_control_panel.home"),
        ("vacuum", "start", "vacuum.x"), ("scene", "turn_on", "scene.of_a_bridge"),
    ],
)
def test_after_a_change_nothing_takes_back_no_older_one_shows(domain, service, entity_id) -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        home.now += 1
        home.table.pop("scene.evening")
        call = home._call
        if domain == "scene":
            context = Context("ann")
            home.back.note_context(context.id, "ann", "phone")
            home.back.async_call_service(types.SimpleNamespace(
                data={"domain": domain, "service": service, "service_data": {"entity_id": entity_id}}, context=context
            ))
        else:
            await home.tap(domain, service, entity_id)
        assert call and await home.last() is None
        # The next change is the last one again.
        home.now += 5
        await home.tap("switch", "turn_on", "switch.fan")
        assert (await home.last())["things"][0]["name"] == "Desk Fan"

    run(story)


def test_asking_for_something_is_no_change() -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        home.now += 5
        for domain, service in (("todo", "get_items"), ("weather", "get_forecasts"), ("media_player", "browse_media"), ("notify", "send_message"), ("homeassistant", "update_entity")):
            await home.tap(domain, service, "media_player.tv")
        assert (await home.last())["things"][0]["name"] == "Hall Light"

    run(story)


def test_a_scene_goes_back_as_one() -> None:
    async def story(home):
        home.set("light.hall", "off")
        home.set("light.porch", "on", brightness=77)
        await home.tap("scene", "turn_on", "scene.evening")
        last = await home.last()
        assert {(one["name"], one["from"]) for one in last["things"]} == {("Hall Light", "Off"), ("Porch Light", "30%")}
        await home.do(last)
        assert home.table["light.hall"].state == "off"
        assert home.table["light.porch"].attributes["brightness"] == 77

    run(story)


def test_changes_are_each_persons_own() -> None:
    async def story(home):
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        await home.tap("switch", "turn_on", "switch.fan", user="bob", device="watch")
        assert [one["name"] for one in (await home.last())["things"]] == ["Hall Light"]
        assert [one["name"] for one in (await home.last("bob"))["things"]] == ["Desk Fan"]
        with pytest.raises(house.HouseError):
            await home.do(await home.last(), user="bob")
        # Nobody else's calls are noted, such as Home Assistant's own page.
        await home._call("switch", "turn_off", {"entity_id": "switch.fan"}, context=Context("ann"))
        assert [one["name"] for one in (await home.last())["things"]] == ["Hall Light"]
        # A device with no person yet has its own.
        await home.tap("light", "turn_on", "light.porch", user=None, device="old")
        assert (await home.last(None, "old"))["things"][0]["name"] == "Porch Light"
        assert await home.last(None, "other") is None

    run(story)


def test_it_is_gone_after_half_an_hour_and_ten_are_kept() -> None:
    async def story(home):
        for turn in range(14):
            home.now += 5
            await home.tap("switch", "toggle", "switch.fan")
            assert len(home.back._changes["ann"]) == min(turn + 1, 10)
        home.now += 31 * 60
        assert await home.last() is None
        assert not home.back._follows

    run(story)


def test_heating_volume_and_mute() -> None:
    async def story(home):
        await home.tap("climate", "set_temperature", "climate.home", temperature=74)
        last = await home.last()
        assert (last["things"][0]["from"], last["things"][0]["to"]) == ("68°", "74°")
        await home.do(last)
        assert home.calls == [("climate", "set_temperature", {"entity_id": "climate.home", "temperature": 68})]
        home.now += 5
        await home.tap("climate", "set_hvac_mode", "climate.home", hvac_mode="off")
        await home.do(await home.last())
        assert [call[1] for call in home.calls] == ["set_hvac_mode", "set_temperature"]
        home.now += 5
        await home.tap("media_player", "volume_set", "media_player.tv", volume_level=0.8)
        await home.tap("media_player", "volume_mute", "media_player.tv", is_volume_muted=True)
        last = await home.last()
        assert last["things"][0]["from"] == "Volume 30%"
        await home.do(last)
        assert [call[1] for call in home.calls] == ["volume_set", "volume_mute"]

    run(story)


def test_noting_never_breaks_the_call() -> None:
    async def story(home):
        def boom(*_):
            raise ValueError("no")

        home.states.get = boom
        await home.tap("light", "turn_off", "light.hall")
        assert home.table["light.hall"].state == "off"
        home.back.async_call_service(types.SimpleNamespace(context=None, data=None))
        home.back.async_state_changed(types.SimpleNamespace(context=None, data=None))

    run(story)


def test_an_op_with_contexts_of_its_own_and_what_it_plans_for_later() -> None:
    async def story(home):
        later = []

        async def timer():
            await asyncio.sleep(0.02)
            await home._call("light", "turn_off", {"entity_id": "light.hall"}, context=Context("ann"))

        with pb.device_op("ann", "phone"):
            await home._call("light", "turn_on", {"entity_id": "light.porch"}, context=Context("ann"))
            home.now += 5
            await home._call("switch", "turn_on", {"entity_id": "switch.fan"}, context=Context("ann"))
            later.append(asyncio.create_task(timer()))
        await asyncio.gather(*later)
        # One op, one change, and the timer's end is not a hand.
        assert [one["name"] for one in (await home.last())["things"]] == ["Porch Light", "Desk Fan"]

    run(story)


def test_an_op_s_own_tasks_are_noted_and_what_they_set_off_is_not() -> None:
    """Lock Up, Leaving and the Room page call each thing in a task of its own."""
    async def story(home):
        context = Context("ann")
        home.back.note_context(context.id, "ann", "phone")
        inner = home._do

        def do(one, service, data, ctx):
            inner(one, service, data, ctx)
            if one == "lock.front":
                # A lock made of a switch.
                home.back.async_call_service(types.SimpleNamespace(
                    data={"domain": "switch", "service": "turn_on", "service_data": {"entity_id": "switch.fan"}}, context=ctx
                ))
                inner("switch.fan", "turn_on", {}, ctx)

        home._do = do
        await asyncio.gather(*(
            asyncio.create_task(home._call(*call, context=context), name=f"wrist_assistant_lock_up_{call[2]['entity_id']}")
            for call in (
                ("light", "turn_off", {"entity_id": "light.hall"}), ("lock", "lock", {"entity_id": "lock.front"}),
                ("cover", "close_cover", {"entity_id": "cover.garage"}),
            )
        ))
        last = await home.last()
        assert [one["entity_id"] for one in last["things"]] == ["light.hall", "lock.front", "cover.garage"]
        reply = await home.do(last)
        assert len(reply["ask"]) == 2 and opened(home) == []

    run(story)


def test_what_was_said_to_assist_is_noted_by_its_kind() -> None:
    async def story(home):
        context = await home.tap("conversation", "process", "conversation.home")
        for domain, service, entity_id in (
            ("light", "turn_off", "light.hall"), ("light", "turn_on", "light.porch"), ("switch", "turn_on", "switch.fan"),
        ):
            await home._call(domain, service, {"entity_id": entity_id}, context=context)
        assert [one["entity_id"] for one in (await home.last())["things"]] == ["light.hall", "light.porch"]

    run(story)


# ── locks and doors ───────────────────────────────────────────────────


def test_a_switch_of_a_door_asks_whichever_way_it_turns() -> None:
    async def story(home):
        home.set("switch.gate", "off")
        await home.tap("switch", "turn_on", "switch.gate")
        assert (await home.do(await home.last()))["ask"][0]["entity_id"] == "switch.gate"
        # By its name or by the lock its device has.
        home.now += 5
        home.entries["switch.fan"].device_id = home.entries["lock.back"].device_id = "bolt"
        await home.tap("switch", "turn_on", "switch.fan")
        assert (await home.do(await home.last()))["ask"][0]["entity_id"] == "switch.fan"
        assert home.calls == []

    run(story)



@pytest.mark.parametrize(
    ("domain", "close", "entity_id", "kind", "opens"),
    [
        ("lock", "lock", "lock.front", "lock", "unlock"),
        ("cover", "close_cover", "cover.garage", "garage", "open_cover"),
        ("cover", "close_cover", "cover.what", "door", "set_cover_position"),
        ("switch", "turn_off", "switch.gate", "door", "turn_on"),
    ],
)
def test_opening_asks_first_and_all_else_goes_back_at_once(domain, close, entity_id, kind, opens) -> None:
    async def story(home):
        context = await home.tap("light", "turn_off", "light.hall")
        await home.tap(domain, close, entity_id, context=context)
        last = await home.last()
        assert len(last["things"]) == 2
        for wrong in (None, [], ["lock.back"], ["light.hall"]):
            reply = await home.do(last, wrong)
            assert opened(home) == []
            assert [(one["entity_id"], one["kind"]) for one in reply["ask"]] == [(entity_id, kind)]
        assert home.table["light.hall"].state == "on"
        reply = await home.do(last, [entity_id])
        assert (reply["changed"], reply["ask"], reply["skipped"]) == (1, [], 0)
        assert [call[1] for call in home.calls] == [opens]
        assert await home.last() is None

    run(story)


@pytest.mark.parametrize(
    ("domain", "opens", "entity_id", "closes"),
    [("lock", "unlock", "lock.back", "lock"), ("cover", "open_cover", "cover.garage", "close_cover")],
)
def test_back_to_locked_or_closed_is_at_once(domain, opens, entity_id, closes) -> None:
    async def story(home):
        if domain == "cover":
            home.set(entity_id, "closed")
        await home.tap(domain, opens, entity_id)
        reply = await home.do(await home.last())
        assert reply["ask"] == [] and reply["changed"] == 1
        assert [call[1] for call in home.calls] == [closes]

    run(story)


def test_a_door_somebody_moved_since_is_not_asked_about() -> None:
    async def story(home):
        await home.tap("lock", "lock", "lock.front")
        last = await home.last()
        home.set("lock.front", "unlocked", Context("bob"))
        home.set("lock.front", "locked", Context("bob"))
        home.now += 60
        # As this change left it: still asked about.
        assert (await home.do(last))["ask"]
        home.set("lock.front", "jammed")
        assert await home.last() is None
        with pytest.raises(house.HouseError):
            home.back._changes.clear()
            await home.do(last, ["lock.front"])
        assert opened(home) == []

    run(story)


def test_a_door_opened_again_since_stays_as_it_is() -> None:
    async def story(home):
        await home.tap("cover", "close_cover", "cover.garage")
        last = await home.last()
        home.set("cover.garage", "open", Context("bob"))
        reply = await home.do(last, ["cover.garage"])
        assert home.calls == [] and reply["changed"] == 0

    run(story)


def test_a_door_this_person_may_not_control_is_refused_even_when_confirmed() -> None:
    async def story(home):
        await home.tap("lock", "lock", "lock.front")
        last = await home.last()
        home.forbidden.add("lock.front")
        assert await home.last() is None
        reply = await home.do(last, ["lock.front"])
        assert home.calls == [] and reply["ask"] == [] and reply["skipped"] == 1

    run(story)


def test_a_lock_with_a_code_is_left_to_its_own_control() -> None:
    async def story(home):
        await home.tap("lock", "lock", "lock.code", code="1234")
        last = await home.last()
        reply = await home.do(last, ["lock.code"])
        assert home.calls == [] and reply["ask"] == []
        assert reply["code"] == [{"entity_id": "lock.code", "name": "Side Door"}]
        # With its code kept in Home Assistant it is a lock like another.
        home.now += 5
        home.set("lock.code", "unlocked")
        home.entries["lock.code"].options = {"lock": {"default_code": "1234"}}
        await home.tap("lock", "lock", "lock.code")
        assert (await home.do(await home.last()))["ask"][0]["entity_id"] == "lock.code"

    run(story)


def test_a_shade_goes_back_without_a_question_and_a_door_may_close_a_little() -> None:
    async def story(home):
        await home.tap("cover", "close_cover", "cover.shade")
        assert (await home.last())["things"][0]["from"] == "60% Open"
        await home.do(await home.last())
        assert home.calls == [("cover", "set_cover_position", {"entity_id": "cover.shade", "position": 60})]
        home.now += 5
        await home.tap("cover", "open_cover", "cover.what")
        reply = await home.do(await home.last())
        assert reply["ask"] == []
        assert home.calls == [("cover", "set_cover_position", {"entity_id": "cover.what", "position": 50})]

    run(story)


def test_a_garage_that_still_moves() -> None:
    async def story(home):
        home.slow.add("cover.garage")
        context = await home.tap("cover", "close_cover", "cover.garage")
        home.set("cover.garage", "closing", context)
        home.now += 15
        home.set("cover.garage", "closed")
        home.slow.clear()
        last = await home.last()
        assert last["things"][0]["from"] == "Open"
        assert (await home.do(last))["ask"][0]["kind"] == "garage"

    run(story)


def test_a_door_that_does_not_answer_can_be_tried_again() -> None:
    async def story(home):
        await home.tap("lock", "lock", "lock.front")
        last = await home.last()
        home.broken.add("lock.front")
        reply = await home.do(last, ["lock.front"])
        assert reply["failed"] == ["Front Door"] and reply["changed"] == 0
        home.broken.clear()
        assert (await home.do(last))["ask"]
        assert (await home.do(last, ["lock.front"]))["changed"] == 1

    run(story)


def test_a_sauna_is_not_started() -> None:
    async def story(home):
        await home.tap("switch", "turn_on", "switch.fan")
        home.now += 5
        await home.tap("switch", "turn_off", "switch.fan")
        reply = await home.do(await home.last(), may_start=lambda one: one != "switch.fan")
        assert home.calls == [] and reply["skipped"] == 1

    run(story)


def test_no_values_make_an_opening_call_that_is_not_seen_as_one() -> None:
    """Whatever a cover or a lock says before and now: a call that opens it is
    known as opening."""
    covers = [
        {"open": is_open, **({} if at is None else {"position": at})}
        for is_open in (True, False) for at in (None, 0, 30, 100)
    ]
    for was, now, features in itertools.product(covers, covers, (0, 15)):
        keys = pv.differs(was, now) | {"open"}
        for call in pv.calls_back("cover.a", was, keys, now, {"supported_features": features}):
            if call[1] == "open_cover":
                assert pv.opens([call], now)
            if call[1] == "set_cover_position" and call[2]["position"] > now.get("position", -1):
                assert pv.opens([call], now)
    assert pv.opens(pv.calls_back("lock.a", {"locked": False}, {"locked"}, {"locked": True}, {}), {"locked": True})
    assert pv.door_kind("cover.a", None) == "door"
    assert pv.door_kind("cover.a", "gate") == "door"
    assert pv.door_kind("cover.a", "blind") is None


# ── remember this room ────────────────────────────────────────────────


def test_a_room_is_remembered_put_back_and_forgotten() -> None:
    async def story(home):
        back = home.back
        # What a lock is made of is not remembered beside the lock.
        home.entries["switch.hidden"] = types.SimpleNamespace(**{
            **vars(home.entries["switch.fan"]), "entity_id": "switch.hidden", "hidden_by": "integration",
        })
        home.table["switch.hidden"] = types.SimpleNamespace(entity_id="switch.hidden", state="on", attributes={})
        reply = await back.async_remember("kitchen", "ann", "phone")
        room = reply["rooms"][0]
        # The group as its two lamps, and never the alarm.
        assert (room["name"], room["at"], room["count"], room["things"]) == ("Kitchen", 1000.0, 8, [])
        saved = Store.saved[pb.STORE_KEY]["people"]["ann"]["kitchen"]["things"]
        assert set(saved) == {
            "light.one", "light.two", "lock.front", "lock.back", "cover.shade", "climate.home", "media_player.tv", "switch.fan",
        }
        assert saved["media_player.tv"] == {"volume": 0.3, "muted": False}

        home.set("light.one", "off")
        home.set("light.two", "on", brightness=255)
        home.set("lock.front", "locked")
        home.set("lock.back", "unlocked")
        home.set("media_player.tv", "off")
        home.now += 9 * 3600
        assert "switch.hidden" not in saved
        # After a restart it is read from the disk.
        back = home.back = pb.PutBack(home, now=lambda: home.now)
        room = (await back.async_remembered("kitchen", "ann", "phone"))["rooms"][0]
        assert [(one["name"], one["from"], one["to"]) for one in room["things"]] == [
            ("One", "40%", "Off"), ("Two", "Off", "100%"), ("Back Door", "Locked", "Unlocked"), ("Front Door", "Unlocked", "Locked"),
        ]
        assert (await back.async_remembered(None, "bob", "phone"))["rooms"] == []

        context = Context("ann")
        back.note_context(context.id, "ann", "phone")
        home.calls.clear()
        reply = await back.async_room_put_back("kitchen", None, "ann", "phone", context)
        assert [one["entity_id"] for one in reply["ask"]] == ["lock.front"]
        assert reply["changed"] == 3 and opened(home) == []
        assert home.table["lock.back"].state == "locked"
        reply = await back.async_room_put_back("kitchen", ["lock.front"], "ann", "phone", context)
        assert reply["changed"] == 1 and home.table["lock.front"].state == "unlocked"

        # It is a change of its own: Put Back takes it back.
        assert len((await home.last())["things"]) == 4
        assert (await back.async_forget("kitchen", "ann", "phone"))["rooms"] == []
        with pytest.raises(house.HouseError):
            await back.async_room_put_back("kitchen", None, "ann", "phone", context)
        for area in (None, "attic", 7):
            with pytest.raises(house.HouseError):
                await back.async_remember(area, "ann", "phone")

    run(story)


def test_what_is_sent_is_checked() -> None:
    async def story(home):
        await home.tap("lock", "lock", "lock.front")
        last = await home.last()
        for wrong in ("lock.front", {"lock.front": True}, [1], ["a"] * 101):
            with pytest.raises(house.HouseError):
                await home.do(last, wrong)
        with pytest.raises(house.HouseError):
            await home.do({"id": None}, ["lock.front"])
        with pytest.raises(house.HouseError):
            await home.back.async_get("nobody", "phone")
        assert opened(home) == []

    run(story)


# ── what opens a door by itself ───────────────────────────────────────

UNLOCK = {"action": "lock.unlock", "target": {"entity_id": "lock.front"}}


def test_a_switch_whose_own_action_unlocks_asks() -> None:
    """"Night Mode" turned on, which off unlocks the front door."""
    async def story(home):
        home.table["switch.fan"].attributes["friendly_name"] = "Night Mode"
        home.made_of("switch.fan", turn_on=[{"action": "lock.lock"}], turn_off=[UNLOCK])
        await home.tap("switch", "turn_on", "switch.fan")
        last = await home.last()
        reply = await home.do(last)
        assert home.calls == [] and [one["entity_id"] for one in reply["ask"]] == ["switch.fan"]
        assert (await home.do(last, ["switch.fan"]))["changed"] == 1

        # A remembered room is no way round it.
        await home.back.async_remember("kitchen", "ann", "phone")
        home.set("switch.fan", "on")
        context = Context("ann")
        home.calls.clear()
        reply = await home.back.async_room_put_back("kitchen", None, "ann", "phone", context)
        assert home.calls == [] and [one["entity_id"] for one in reply["ask"]] == ["switch.fan"]

    run(story)


@pytest.mark.parametrize(
    ("heard", "domain", "service", "entity_id", "data"),
    [
        ("switch.fan", "switch", "turn_on", "switch.fan", {}),
        ("light.hall", "light", "turn_off", "light.hall", {}),
        # The lamp moves its group.
        ("light.kitchen", "light", "turn_off", "light.one", {}),
        ("climate.home", "climate", "set_temperature", "climate.home", {"temperature": 60}),
        ("media_player.tv", "media_player", "volume_set", "media_player.tv", {"volume_level": 0.9}),
        ("cover.shade", "cover", "close_cover", "cover.shade", {}),
    ],
)
def test_what_an_automation_waits_for_to_open_a_door_asks(heard, domain, service, entity_id, data) -> None:
    async def story(home):
        home.automation(heard, UNLOCK)
        await home.tap(domain, service, entity_id, **data)
        reply = await home.do(await home.last())
        assert home.calls == [] and [one["entity_id"] for one in reply["ask"]] == [entity_id]
        # One that only turns on a light asks nothing.
        home.automation(heard, {"action": "light.turn_on", "target": {"entity_id": "light.porch"}})
        reply = await home.do(await home.last())
        assert reply["ask"] == [] and reply["changed"] == 1

    run(story)


def test_what_a_tile_of_a_child_s_device_asks_about_is_not_moved() -> None:
    async def story(home):
        await home.tap("switch", "turn_on", "switch.fan")
        last = await home.last()
        reply = await home.do(last, asks=lambda one: one == "switch.fan")
        assert home.calls == [] and [one["entity_id"] for one in reply["ask"]] == ["switch.fan"]
        assert (await home.do(last))["changed"] == 1

    run(story)


# ── what somebody changed since ───────────────────────────────────────


def test_a_heating_set_to_another_mode_since_is_theirs() -> None:
    async def story(home):
        await home.tap("climate", "set_temperature", "climate.home", temperature=72)
        last = await home.last()
        home.now += 60
        home.set("climate.home", "cool", Context("bob"))
        assert await home.last() is None
        assert (await home.do(last))["skipped"] == 1 and home.calls == []

    run(story)


@pytest.mark.parametrize("before_it_is_off", [False, True])
def test_a_light_or_heating_turned_off_since_shows_no_older_change(before_it_is_off) -> None:
    async def story(home):
        await home.tap("switch", "turn_on", "switch.fan")
        home.now += 5
        if before_it_is_off:
            await home.tap("climate", "set_temperature", "climate.home", temperature=72)
            home.now += 60
            home.set("climate.home", "off", Context("bob"))
        else:
            await home.tap("light", "turn_on", "light.hall", brightness=51)
            home.now += 60
            home.set("light.hall", "off")
        assert await home.last() is None

    run(story)


@pytest.mark.parametrize(
    ("domain", "service", "entity_id", "data", "after", "theirs"),
    [
        ("climate", "set_temperature", "climate.home", {"temperature": 72}, 20, {"temperature": 75}),
        ("light", "turn_on", "light.hall", {"brightness": 255}, 5, {"brightness": 20}),
        ("light", "turn_on", "light.hall", {"brightness_pct": 100}, 2, {"brightness": 20}),
        # The call named no value: it came on, and was at rest.
        ("light", "turn_on", "light.porch", {}, 5, {"brightness": 20}),
        ("media_player", "volume_set", "media_player.tv", {"volume_level": 0.6}, 3, {"volume_level": 0.1}),
        ("cover", "set_cover_position", "cover.shade", {"position": 20}, 15, {"current_position": 90}),
    ],
)
def test_the_dial_or_an_automation_soon_after_is_somebody_else(domain, service, entity_id, data, after, theirs) -> None:
    async def story(home):
        do = home._do

        def as_percent(one, name, held, context):
            held = dict(held)
            if (percent := held.pop("brightness_pct", None)) is not None:
                held["brightness"] = percent * 2.55
            if one == "light.porch":
                held.setdefault("brightness", 255)
            do(one, name, held, context)

        home._do = as_percent
        await home.tap(domain, service, entity_id, **data)
        last = await home.last()
        assert last is not None
        home.now += after
        # No user and no parent: a dial, or an automation at a set time.
        home.set(entity_id, home.table[entity_id].state, **theirs)
        assert await home.last() is None
        assert (await home.do(last))["skipped"] == 1 and home.calls == []

    run(story)


def test_a_slow_fade_is_still_this_change() -> None:
    async def story(home):
        home.slow.add("light.porch")
        await home.tap("light", "turn_on", "light.porch", brightness=200, transition=8)
        for level in (40, 90, 150, 200):
            home.now += 2
            home.set("light.porch", "on", brightness=level)
        home.slow.clear()
        last = await home.last()
        assert last["things"][0]["to"] == "78%"
        assert (await home.do(last))["changed"] == 1

    run(story)


# ── what cannot be read, and who goes ─────────────────────────────────


@pytest.mark.parametrize("old", [False, True])
def test_a_call_for_a_room_is_noted_on_every_home_assistant(old) -> None:
    def read(hass, selection):
        data = selection.data if old else selection
        return types.SimpleNamespace(
            referenced=set(), indirectly_referenced={"light.hall", "switch.fan"} if data["area_id"] == "hall" else set()
        )

    helpers = sys.modules["homeassistant.helpers"]
    module = types.ModuleType("homeassistant.helpers.service" if old else "homeassistant.helpers.target")
    module.async_extract_referenced_entity_ids = read
    if not old:
        module.TargetSelectorData = dict
    sys.modules[module.__name__] = module
    setattr(helpers, module.__name__.rsplit(".", 1)[1], module)

    async def story(home):
        context = Context("ann")
        home.back.note_context(context.id, "ann", "phone")
        home.back.async_call_service(types.SimpleNamespace(
            data={"domain": "light", "service": "turn_off", "service_data": {"area_id": "hall"}}, context=context
        ))
        home.set("light.hall", "off", context)
        assert [one["entity_id"] for one in (await home.last())["things"]] == ["light.hall"]

    run(story)


@pytest.mark.parametrize(
    ("domain", "service", "data"),
    [
        ("light", "turn_off", {"area_id": "hall"}), ("homeassistant", "turn_off", {"label_id": "night"}),
        ("music_assistant", "transfer_queue", {"entity_id": "media_player.tv"}), ("hue", "activate_scene", {"entity_id": "scene.x"}),
    ],
)
def test_a_change_that_cannot_be_read_hides_the_older_one(domain, service, data) -> None:
    """Here neither helper of Home Assistant is there to tell a room's things."""
    async def story(home):
        await home.tap("light", "turn_on", "light.hall", brightness=51)
        home.now += 1
        context = Context("ann")
        home.back.note_context(context.id, "ann", "phone")
        home.back.async_call_service(types.SimpleNamespace(
            data={"domain": domain, "service": service, "service_data": data}, context=context
        ))
        assert await home.last() is None

    run(story)


def test_an_integration_s_question_hides_nothing() -> None:
    for domain, service in (("music_assistant", "search"), ("music_assistant", "get_library"), ("tts", "speak"), ("calendar", "create_event")):
        assert pv.kind_of(domain, service) is None


def test_a_removed_device_or_user_leaves_nothing_behind() -> None:
    async def story(home):
        back = home.back
        for user, device in (("ann", "phone"), ("bob", "phone"), (None, "old")):
            await back.async_remember("kitchen", user, device)
            await home.tap("switch", "toggle", "switch.fan", user=user, device=device)
        kept = Store.saved[pb.STORE_KEY]["people"]
        await back.drop_device("phone")
        assert set(kept) == {"ann", "bob", "device:old"}
        # Also when the rooms were not read since the start.
        home.back = back = pb.PutBack(home, now=lambda: home.now)
        await back.drop_device("old")
        await back.drop_user("ann")
        await back.drop_user("nobody")
        assert set(Store.saved[pb.STORE_KEY]["people"]) == {"bob"}
        await home.tap("switch", "toggle", "switch.fan", user="bob")
        await back.drop_user("bob")
        assert Store.saved[pb.STORE_KEY]["people"] == {}
        assert not back._changes and not back._follows and not back._contexts

    run(story)
