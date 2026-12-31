"""Home Check's updates with Home Assistant's own Marketplace code: an update of
a custom integration goes through the Marketplace's repository, its update entity
and the registries, and Home Check must say that it waits for a restart.

Until 2026.12 the Marketplace made a repair for it. Since 2027.1 it keeps the
repository's id in a set of its own. Both must give the same row.

Only the download is made up. Home Assistant is no part of the test
requirements, so these are skipped without it, and before 2026.11, which has no
Marketplace. To run them:

    uv venv --python 3.14 /tmp/ha && VIRTUAL_ENV=/tmp/ha uv pip install homeassistant -r tests/requirements.txt \\
        sqlalchemy fnv-hash-fast psutil-home-assistant aiogithubapi==26.0.0
    /tmp/ha/bin/python -m pytest tests/test_home_check_home.py
"""

from __future__ import annotations

import asyncio
import importlib
import json
import logging
import sys
import types
from datetime import timedelta
from importlib import metadata
from pathlib import Path
from types import MappingProxyType, SimpleNamespace

import pytest

try:
    _VERSION = tuple(int(part) for part in metadata.version("homeassistant").split(".")[:2])
except metadata.PackageNotFoundError:
    pytest.skip("Home Assistant is not installed here", allow_module_level=True)
if _VERSION < (2026, 11):
    pytest.skip("this Home Assistant has no Marketplace", allow_module_level=True)
pytest.importorskip("aiogithubapi")

from homeassistant import config_entries as ce
from homeassistant import loader
from homeassistant.components.lovelace.const import LOVELACE_DATA
from homeassistant.components.marketplace import base as market
from homeassistant.components.marketplace.coordinator import MarketplaceUpdateCoordinator
from homeassistant.components.marketplace.repositories.integration import IntegrationRepository
from homeassistant.components.marketplace.update import RepositoryUpdateEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import floor_registry as fr
from homeassistant.helpers import frame
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers import label_registry as lr
from homeassistant.helpers.entity_platform import EntityPlatform

_DIR = Path(__file__).resolve().parents[1] / "custom_components" / "wrist_assistant"
_PKG = "wa_home_check_home"
_package = types.ModuleType(_PKG)
_package.__path__ = [str(_DIR)]
sys.modules[_PKG] = _package
hc = importlib.import_module(f"{_PKG}.home_check")

KEEPS_A_SET = _VERSION >= (2027, 1)


@pytest.fixture
def home(tmp_path, monkeypatch):
    """A Home Assistant with a Marketplace that manages two integrations, both
    on 1.0 with 2.0 out: one that runs, and one that this run never loaded."""
    # Nothing here goes to the network, and someone has read the Marketplace's warning.
    monkeypatch.setattr(market, "async_get_clientsession", lambda _hass: SimpleNamespace())
    monkeypatch.setattr(market.MarketplaceManager, "warning_acceptances", {"u": 1})
    # The custom integrations of this home, not the one of this repo.
    custom = types.ModuleType("custom_components")
    custom.__path__ = [str(tmp_path / "custom_components")]
    monkeypatch.setitem(sys.modules, "custom_components", custom)
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)

    def write(domain: str, version: str) -> None:
        folder = tmp_path / "custom_components" / domain
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "__init__.py").touch()
        (folder / "manifest.json").write_text(
            json.dumps({"domain": domain, "name": domain, "version": version, "config_flow": True, "codeowners": [],
                        "documentation": "https://example.com", "issue_tracker": "https://example.com"})
        )

    async def start():
        hass = HomeAssistant(str(tmp_path))
        frame.async_setup(hass)
        loader.async_setup(hass)
        hass.config_entries = ce.ConfigEntries(hass, {})
        await hass.config_entries.async_initialize()
        for registry in (ar, dr, er, fr, ir, lr):
            if hasattr(registry, "async_setup"):
                registry.async_setup(hass)
            await registry.async_load(hass, load_empty=True)
        hass.data[LOVELACE_DATA] = SimpleNamespace(resource_mode="storage")
        entry = ce.ConfigEntry(
            version=1, minor_version=1, domain="marketplace", title="Marketplace", data={}, options={}, source="system",
            unique_id=None, discovery_keys=MappingProxyType({}), subentries_data=None,
        )
        hass.config_entries._entries[entry.entry_id] = entry
        marketplace = market.MarketplaceManager(hass, entry)
        marketplace.coordinators["integration"] = MarketplaceUpdateCoordinator()

        async def nothing_to_store(*_args, **_kwargs) -> None:
            return None

        marketplace.data.async_write = nothing_to_store
        platform = EntityPlatform(
            hass=hass, logger=logging.getLogger(__name__), domain="update", platform_name="marketplace", platform=None,
            scan_interval=timedelta(seconds=30), entity_namespace=None,
        )
        platform.config_entry = entry
        platform.async_prepare()
        entities = {}
        for repository_id, domain in (("111", "running"), ("222", "sleeping")):
            write(domain, "1.0")
            repository = IntegrationRepository(marketplace, f"someone/{domain}")
            repository.data.id, repository.data.domain, repository.data.config_flow = repository_id, domain, True
            repository.data.installed, repository.data.installed_version, repository.data.last_version = True, "1.0", "2.0"
            repository.data.releases = True
            marketplace.repositories.register(repository)

            async def download(ref, repository=repository, domain=domain) -> None:
                async def put_there() -> None:
                    write(domain, ref)
                    repository.data.installed_version = ref

                await repository._async_run_install(put_there)

            repository._async_install_repository = download
            entities[domain] = RepositoryUpdateEntity(marketplace=marketplace, repository=repository)
        await platform.async_add_entities(entities.values())
        await loader.async_get_integration(hass, "running")
        return hass, entities, marketplace

    async def run_in_time(coro):
        return await asyncio.wait_for(coro, 60)

    def run(coro):
        return loop.run_until_complete(run_in_time(coro))

    hass, entities, marketplace = run(start())

    async def async_get_user(_user_id):
        return SimpleNamespace(id="u", is_admin=True, is_active=True, permissions=SimpleNamespace(check_entity=lambda *_: True))

    hass.auth = SimpleNamespace(async_get_user=async_get_user)

    def update(domain: str) -> None:
        # As the update.install service does it.
        run(entities[domain].async_install_with_progress("2.0", False))

    def rows() -> dict[str, dict]:
        check = run(hc.async_home_check_get(hass, "u"))
        assert check["count"] == len(check["updates"])
        return {row["entity_id"]: row for row in check["updates"]}

    yield SimpleNamespace(hass=hass, entities=entities, marketplace=marketplace, update=update, rows=rows)
    run(hass.async_stop(force=True))
    loop.close()
    asyncio.set_event_loop(None)


def test_an_update_of_running_code_waits_for_a_restart(home) -> None:
    hass = home.hass
    running, sleeping = (home.entities[name].entity_id for name in ("running", "sleeping"))
    before = home.rows()
    assert {entity_id: row["needs_restart"] for entity_id, row in before.items()} == {running: False, sleeping: False}

    home.update("running")
    # Home Assistant no longer calls it an update, and says where it waits.
    assert hass.states.get(running).state == "off"
    assert er.async_get(hass).async_get(running).unique_id == "111"
    repairs = [key for key in ir.async_get(hass).issues if key[1].startswith("restart_required_111_")]
    assert (bool(repairs), hass.data.get("marketplace_pending_restart")) == ((False, {"111"}) if KEEPS_A_SET else (True, None))

    # The same row on either, and the other update is as it was.
    after = home.rows()
    assert after == {
        running: {**before[running], "installed": "2.0", "needs_restart": True},
        sleeping: before[sleeping],
    }


def test_an_update_that_needs_no_restart_leaves_the_list(home) -> None:
    home.update("sleeping")
    assert home.hass.states.get(home.entities["sleeping"].entity_id).state == "off"
    assert list(home.rows()) == [home.entities["running"].entity_id]


def test_a_repository_made_again_keeps_waiting_under_its_new_id(home) -> None:
    home.update("running")
    repository = home.entities["running"].repository
    home.marketplace.async_set_repository_id(repository, "333")
    entity_id = home.entities["running"].entity_id
    assert er.async_get(home.hass).async_get(entity_id).unique_id == "333"
    assert home.rows()[entity_id]["needs_restart"] is True
