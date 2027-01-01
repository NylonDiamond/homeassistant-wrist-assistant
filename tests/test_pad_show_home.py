"""The actions that show something on an iPad, and its four entities, with Home
Assistant's own services, registries and words (``pad_show_services.py``,
``pad_show_entities.py``).

Skipped without Home Assistant, as ``test_subjects_home.py`` is, which says how
to get one.
"""

from __future__ import annotations

import asyncio
import base64
import importlib
import inspect
import sys
import types
from importlib import metadata
from pathlib import Path
from types import SimpleNamespace
from typing import Any

import pytest

try:
    metadata.version("homeassistant")
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)

from homeassistant import config_entries as ce
from homeassistant import loader
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import frame
import voluptuous as vol  # after Home Assistant, which puts its own in place

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_pad_show_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
ps = importlib.import_module(f"{_PKG}.pad_show")
services = importlib.import_module(f"{_PKG}.pad_show_services")
entities = importlib.import_module(f"{_PKG}.pad_show_entities")
secrets = importlib.import_module(f"{_PKG}.widget_secret_store")

DOMAIN = "wrist_assistant"
SECRET = base64.b64encode(b"s" * 32).decode("ascii")
PAGES = {
    "pad-kitchen": [("A1", "Home", "ipad"), ("B2", "Security", "ipad"), ("C3", "Home", "iphone")],
    "pad-hall": [("D4", "Home", "ipad")],
    "pad-empty": [],
}


def _entry() -> ce.ConfigEntry:
    given = {
        "data": {}, "discovery_keys": types.MappingProxyType({}), "domain": DOMAIN, "minor_version": 1,
        "options": {}, "source": "user", "subentries_data": (), "title": "HouseLit", "unique_id": None, "version": 1,
    }
    known = inspect.signature(ce.ConfigEntry.__init__).parameters
    return ce.ConfigEntry(**{key: value for key, value in given.items() if key in known})


class _Home:
    """A Home Assistant with three iPads and a phone. ``answers`` is what each
    iPad says to what it is shown; one that is missing is not open."""

    def __init__(self, hass: HomeAssistant, entry: Any) -> None:
        self.hass, self.entry = hass, entry
        self.answers: dict[str, str] = {}
        self.shown: dict[str, dict[str, Any]] = {}
        self.off: set[str] = set()
        self.pads = ps.PadShow(hass.loop, listens=lambda pad: pad in PAGES and pad not in self.off)
        self.pads.bind(is_polling=lambda pad: pad in self.answers, wake=self._woken)
        self.store = secrets.WidgetSecretStore(hass)
        for pad, name, form in (("pad-kitchen", "Kitchen iPad", "ipad"), ("pad-hall", "iPad", "ipad"), ("pad-empty", "iPad", "ipad"), ("phone", "Ann's iPhone", None)):
            self.store.register(pad, SECRET, secrets.LABEL_IPHONE_SELF_PROVISION, device_name=name, form=form)
        pages = lambda pad: [{"page_id": i, "name": n, "device_kind": k} for i, n, k in PAGES[pad]]  # noqa: E731
        entry.runtime_data = SimpleNamespace(
            widget_secret_store=self.store, watch_config_store=SimpleNamespace(device_pages=pages), pad_show=self.pads
        )
        hass.data[DOMAIN] = entry.runtime_data
        self.stop = services.async_register(hass, self.pads)
        registry = dr.async_get(hass)
        registry.async_get_or_create(config_entry_id=entry.entry_id, identifiers={(DOMAIN, entry.entry_id)}, name="HouseLit")
        self.ids = {
            pad: registry.async_get_or_create(config_entry_id=entry.entry_id, identifiers={(DOMAIN, f"watch_{pad}")}, name=self.store.get(pad).device_name).id
            for pad in (*PAGES, "phone")
        }

    def _woken(self, pad: str) -> None:
        body: dict[str, Any] = {}
        self.pads.stamp(pad, body)
        self.shown[pad] = body["pad_show"]
        self.hass.loop.call_soon(self.pads.shown, pad, body["pad_show"]["id"], self.answers[pad])

    async def call(self, service: str, pads: Any, **data: Any) -> Any:
        target = [self.ids.get(pad, pad) for pad in pads] if isinstance(pads, list) else self.ids.get(pads, pads)
        if target is not None:
            data["target"] = target
        reply = await self.hass.services.async_call(DOMAIN, service, data, blocking=True, return_response=True)
        return reply["results"]

    async def refused(self, service: str, pads: Any, **data: Any) -> str:
        self.shown.clear()
        with pytest.raises(HomeAssistantError) as caught:
            await self.call(service, pads, **data)
        assert self.shown == {}
        return str(caught.value)


def _run(tmp_path, monkeypatch, work) -> None:
    monkeypatch.setattr(ps, "COMING_S", 0.05)

    async def run() -> None:
        hass = HomeAssistant(str(tmp_path))
        if hasattr(frame, "async_setup"):
            frame.async_setup(hass)
        loader.async_setup(hass)
        hass.config_entries = ce.ConfigEntries(hass, {})
        await hass.config_entries.async_initialize()
        for registry in (dr, er):
            if hasattr(registry, "async_setup"):
                registry.async_setup(hass)
            await registry.async_load(hass, **(
                {"load_empty": True} if "load_empty" in inspect.signature(registry.async_load).parameters else {}
            ))
        entry = _entry()
        hass.config_entries._entries[entry.entry_id] = entry  # noqa: SLF001
        hass.states.async_set("camera.door", "idle", {"friendly_name": "Front Door"})
        home = _Home(hass, entry)
        await work(home)
        home.stop()
        assert not hass.services.has_service(DOMAIN, "show_page")
        home.pads.async_shutdown()
        await hass.async_stop(force=True)

    asyncio.run(asyncio.wait_for(run(), 60))


def test_what_each_action_sends(tmp_path, monkeypatch) -> None:
    async def work(home) -> None:
        home.answers = {"pad-kitchen": "shown", "pad-hall": "busy"}
        assert await home.call("show_page", "pad-kitchen", page="security") == {"Kitchen iPad": "shown"}
        assert home.shown["pad-kitchen"]["page_id"] == "B2"
        # Each iPad has its own Home, and an iPad's page goes before an iPhone's.
        assert await home.call("show_page", ["pad-kitchen", "pad-hall"], page="Home") == {"Kitchen iPad": "shown", "iPad": "busy"}
        assert (home.shown["pad-kitchen"]["page_id"], home.shown["pad-hall"]["page_id"]) == ("A1", "D4")
        await home.call("show_camera", "pad-hall", camera="camera.door")
        assert {k: v for k, v in home.shown["pad-hall"].items() if k != "id"} == {"kind": "camera", "camera": "camera.door", "title": "Front Door", "seconds": 60}
        await home.call("show_message", "pad-hall", message=" Dinner \n", title="", icon="mdi:food", seconds="15")
        assert {k: v for k, v in home.shown["pad-hall"].items() if k != "id"} == {"kind": "message", "message": "Dinner", "icon": "mdi:food", "seconds": 15}
        await home.call("show_message", "pad-hall", message="a" * 2000)
        assert len(home.shown["pad-hall"]["message"]) == 500
        await home.call("show_clock", "pad-hall")
        assert set(home.shown["pad-hall"]) == {"id", "kind"}
        # Two iPads of one name, one of them asleep, one switched off.
        home.off.add("pad-empty")
        assert await home.call("show_clock", ["pad-hall", "pad-empty"]) == {"iPad": "busy", "iPad 2": "off"}
        home.answers.pop("pad-kitchen")
        assert await home.call("show_clock", ["pad-hall", "pad-kitchen"]) == {"iPad": "busy", "Kitchen iPad": "not_open"}
        # One of the two is no longer in the home.
        assert await home.call("show_clock", ["gone", "pad-hall", "pad-hall"]) == {"iPad": "busy"}
        # YAML with `target: {device_id: ...}`.
        reply = await home.hass.services.async_call(
            DOMAIN, "show_clock", {}, target={"device_id": home.ids["pad-hall"]}, blocking=True, return_response=True
        )
        assert reply["results"] == {"iPad": "busy"}

    _run(tmp_path, monkeypatch, work)


def test_what_is_refused_says_why(tmp_path, monkeypatch) -> None:
    async def work(home) -> None:
        home.answers = {"pad-kitchen": "shown", "pad-hall": "shown"}
        said = await home.refused("show_page", "pad-kitchen", page="Securty")
        assert said == 'Kitchen iPad has no page "Securty". It has Home and Security.'
        # Before anything is shown on the one that does have it.
        assert "iPad has no page" in await home.refused("show_page", ["pad-kitchen", "pad-hall"], page="Security")
        assert "no pages yet" in await home.refused("show_page", "pad-empty", page="Home")
        assert "Ann's iPhone is not an iPad" in await home.refused("show_clock", "phone")
        assert "no longer in Home Assistant" in await home.refused("show_clock", "gone")
        assert "Pick the iPad" in await home.refused("show_clock", None)
        assert "There is no camera camera.attic" in await home.refused("show_camera", "pad-hall", camera="camera.attic")
        assert "message is empty" in await home.refused("show_message", "pad-hall", message="  ")
        for data in ({"camera": "light.door"}, {"camera": "camera.door", "seconds": 5}, {"camera": "camera.door", "seconds": 601}, {}):
            with pytest.raises(vol.Invalid):
                await home.call("show_camera", "pad-hall", **data)
        home.answers.clear()
        with pytest.raises(HomeAssistantError, match="Kitchen iPad did not answer. Open HouseLit") as caught:
            await home.call("show_clock", "pad-kitchen")
        # Nothing a person wrote is wrong, so it is no mistake in the call.
        assert not isinstance(caught.value, ServiceValidationError)

    _run(tmp_path, monkeypatch, work)


def test_a_camera_the_person_may_not_see(tmp_path, monkeypatch) -> None:
    async def work(home) -> None:
        home.answers = {"pad-hall": "shown"}
        home.store.get("pad-hall").user_id = "kid"
        seen = {"ok": False}
        user = SimpleNamespace(is_active=True, permissions=SimpleNamespace(check_entity=lambda *_: seen["ok"]))
        people = {"kid": user}

        async def get_user(user_id: str) -> Any:
            return people.get(user_id)

        home.hass.auth = SimpleNamespace(async_get_user=get_user)
        assert "may not show Front Door" in await home.refused("show_camera", "pad-hall", camera="camera.door")
        seen["ok"] = True
        assert await home.call("show_camera", "pad-hall", camera="camera.door") == {"iPad": "shown"}
        people.clear()
        assert "may not show Front Door" in await home.refused("show_camera", "pad-hall", camera="camera.door")

    _run(tmp_path, monkeypatch, work)


def test_the_entities(tmp_path, monkeypatch) -> None:
    async def work(home) -> None:
        added: list[Any] = []
        # An iPad that said how it is before this start.
        er.async_get(home.hass).async_get_or_create("sensor", DOMAIN, entities.unique_id("pad-hall", "battery"))
        entities.async_follow(home.hass, home.entry, "sensor", entities.SENSORS, added.extend)
        entities.async_follow(home.hass, home.entry, "binary_sensor", entities.BINARY_SENSORS, added.extend)
        assert [one.unique_id for one in added] == ["wrist_assistant_pad-hall_pad_battery", "wrist_assistant_pad-hall_pad_page"]
        assert not any(one.available for one in added)
        home.pads.report("pad-kitchen", {"in_use": True, "on_wall": False, "page_id": "b2", "battery": 55, "charging": False})
        battery, page, charging, in_use = added[2:]
        assert all(one.available for one in added[2:])
        assert (battery.native_value, page.native_value, charging.is_on, in_use.is_on) == (55, "Security", False, True)
        home.pads.report("pad-kitchen", {"in_use": False, "on_wall": True, "page_id": "A1"})
        assert (battery.native_value, page.native_value, charging.is_on, in_use.is_on) == (None, "Clock", None, False)
        assert page.extra_state_attributes == {"on_wall": True, "page_id": "A1"}
        home.pads.report("pad-kitchen", {"in_use": False, "on_wall": False, "page_id": "gone"})
        assert page.native_value is None and len(added) == 6
        # Five minutes without a poll, or turned off.
        home.pads.keep_only([])
        assert not battery.available
        home.pads.report("pad-kitchen", {"in_use": False, "on_wall": True})
        home.off.add("pad-kitchen")
        home.pads.settings_changed("pad-kitchen")
        assert not battery.available
        home.off.clear()
        # Removed and paired again: new ones.
        home.store.remove("pad-kitchen")
        home.store.register("pad-kitchen", SECRET, secrets.LABEL_IPHONE_SELF_PROVISION, device_name="Kitchen iPad", form="ipad")
        home.pads.report("pad-kitchen", {"in_use": False, "on_wall": True})
        assert len(added) == 10

    _run(tmp_path, monkeypatch, work)


def test_the_two_blueprints_work_as_automations(tmp_path, monkeypatch) -> None:
    from homeassistant.const import __version__
    from homeassistant.helpers import condition, entity, template, trigger
    from homeassistant.setup import async_setup_component

    if tuple(int(part) for part in __version__.split(".")[:2]) < (2024, 10):
        pytest.skip("the blueprints ask for 2024.10")
    there = tmp_path / "blueprints" / "automation" / DOMAIN
    there.mkdir(parents=True)
    for name in ("ipad_camera_on_motion.yaml", "ipad_page_at_a_time.yaml"):
        (there / name).write_text((_DIR / "blueprints" / "automation" / name).read_text("utf-8"), "utf-8")

    async def work(home) -> None:
        hass = home.hass
        # What Home Assistant's start does before the first integration.
        for helper in (entity, template, condition, trigger):
            if hasattr(helper, "async_setup"):
                done = helper.async_setup(hass)
                if inspect.isawaitable(done):
                    await done
        home.answers = {"pad-hall": "shown"}
        hass.states.async_set("binary_sensor.porch", "off")

        def made(name: str, **given: Any) -> dict[str, Any]:
            return {"id": name, "alias": name, "use_blueprint": {"path": f"{DOMAIN}/{name}.yaml", "input": given}}

        # The second iPad is asleep: the one that is open is shown the camera all the same.
        both = [home.ids["pad-hall"], home.ids["pad-kitchen"]]
        assert await async_setup_component(hass, "automation", {"automation": [
            made("ipad_camera_on_motion", motion=["binary_sensor.porch"], camera="camera.door", ipad=both, seconds=15),
            made("ipad_page_at_a_time", time="07:00:00", ipad=[home.ids["pad-hall"]], page="home"),
        ]})
        await hass.async_start()
        await hass.async_block_till_done()
        assert {one.state for one in hass.states.async_all("automation")} == {"on"}

        hass.states.async_set("binary_sensor.porch", "on")
        await hass.async_block_till_done()
        item = home.shown["pad-hall"]
        assert (item["kind"], item["camera"], item["seconds"]) == ("camera", "camera.door", 15)

        await hass.services.async_call("automation", "trigger", {"entity_id": "automation.ipad_page_at_a_time"}, blocking=True)
        await hass.async_block_till_done()
        assert (home.shown["pad-hall"]["kind"], home.shown["pad-hall"]["page_id"]) == ("page", "D4")

    _run(tmp_path, monkeypatch, work)
