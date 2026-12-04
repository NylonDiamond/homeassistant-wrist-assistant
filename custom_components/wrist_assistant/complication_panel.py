"""Sidebar panel registration for the custom complication editor.

The panel is a prebuilt ES module (``frontend/wrist-assistant-panel.js``) plus
the chunks it imports from ``frontend/chunks/``, built from ``frontend/src`` by
esbuild and committed so HACS installs need no build step. HA serves the whole
folder from a static path under ``/wrist_assistant_static`` and mounts the
entry module in the sidebar as a custom panel that receives the live ``hass``
object.

The module URL carries the integration version as a cache-buster: browsers
cache panel modules aggressively and a stale bundle after an upgrade is the
first thing users would otherwise report. The chunks need none: each is named
by a hash of its content, and the entry names them, so a changed chunk changes
the entry.

The bundle is about 3.3 MB of JavaScript on first open. The static handler
(aiohttp's ``FileResponse``) sends a ``.gz`` beside a file to a browser that
accepts gzip, so each ``.js`` gets one, written here when the panel registers
(about 1 MB in all). They are made on the box, not committed: CI checks the
committed bundle byte for byte, and zlib output differs between machines.
"""

from __future__ import annotations

import gzip
import hashlib
import logging
import os
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.core import HomeAssistant

from .const import DOMAIN, PANEL_URL_PATH

_LOGGER = logging.getLogger(__name__)

_STATIC_URL = f"/{DOMAIN}_static"
_BUNDLE_NAME = "wrist-assistant-panel.js"
_SIDEBAR_ICON_SCRIPT = "houselit-sidebar-icon.js"
_SIDEBAR_ICON_URL_KEY = f"{DOMAIN}_sidebar_icon_url"
_WEBCOMPONENT = "wrist-assistant-panel"


def _frontend_dir() -> Path:
    return Path(__file__).parent / "frontend"


def _bundle_digest(bundle: Path) -> str:
    return hashlib.sha256(bundle.read_bytes()).hexdigest()[:12]


def _write_gzip_siblings(directory: Path) -> int:
    """Give every ``.js`` of the bundle a ``.gz`` beside it, and drop any
    ``.js.gz`` whose ``.js`` is gone. Returns how many were written.

    A ``.gz`` carries its ``.js``'s modification time, and one whose time
    differs is written again, so a rebuilt or updated entry never goes out
    as its old compressed copy past the next registration. Each is written to
    a temporary name and moved into place, so a half-written file is never
    served. A folder that cannot be written (a read-only install) keeps
    serving the plain files, as before.
    """
    written = 0
    folders = [directory, directory / "chunks"]
    for folder in folders:
        for script in folder.glob("*.js"):
            packed = script.with_name(script.name + ".gz")
            try:
                stat = script.stat()
                try:
                    if packed.stat().st_mtime_ns == stat.st_mtime_ns:
                        continue
                except FileNotFoundError:
                    pass
                temporary = packed.with_name(packed.name + ".tmp")
                temporary.write_bytes(
                    gzip.compress(script.read_bytes(), compresslevel=9, mtime=0)
                )
                os.utime(temporary, ns=(stat.st_atime_ns, stat.st_mtime_ns))
                os.replace(temporary, packed)
                written += 1
            except OSError as err:
                _LOGGER.debug("No gzip copy of %s: %s", script.name, err)
                return written
        for packed in folder.glob("*.js.gz"):
            if not packed.with_suffix("").exists():
                try:
                    packed.unlink()
                except OSError:
                    pass
    return written


def _set_sidebar_icon_url(hass: HomeAssistant, url: str | None) -> None:
    previous_url = hass.data.get(_SIDEBAR_ICON_URL_KEY)
    if previous_url == url:
        return

    if previous_url is not None:
        frontend.remove_extra_js_url(hass, previous_url)
        frontend.remove_extra_js_url(hass, previous_url, es5=True)
        hass.data.pop(_SIDEBAR_ICON_URL_KEY)

    if url is not None:
        frontend.add_extra_js_url(hass, url)
        frontend.add_extra_js_url(hass, url, es5=True)
        hass.data[_SIDEBAR_ICON_URL_KEY] = url


async def _async_serve_bundle_directory(hass: HomeAssistant) -> bool:
    """Expose the bundle directory at ``_STATIC_URL``. False when we cannot.

    ``StaticPathConfig`` and ``async_register_static_paths`` arrived in HA
    2024.7.0, which is the floor this integration declares. The import is done
    here rather than at module scope so an older core loses only the panel: an
    ``ImportError`` at the top of this module would travel up through
    ``__init__.py`` and take the whole integration down at import time, with
    nothing in the log to say why.
    """
    try:
        from homeassistant.components.http import StaticPathConfig
    except ImportError:
        register = getattr(hass.http, "register_static_path", None)
        if register is None:
            _LOGGER.warning(
                "This Home Assistant core can serve neither static path style; "
                "the HouseLit panel is not available"
            )
            return False
        _LOGGER.warning(
            "Home Assistant core is older than 2024.7.0; serving the "
            "HouseLit panel through the deprecated blocking static path"
        )
        register(_STATIC_URL, str(_frontend_dir()), True)
        return True

    await hass.http.async_register_static_paths(
        [StaticPathConfig(_STATIC_URL, str(_frontend_dir()), cache_headers=True)]
    )
    return True


async def async_register_panel(hass: HomeAssistant, version: str) -> None:
    bundle = _frontend_dir() / _BUNDLE_NAME
    if not bundle.is_file():
        _LOGGER.warning(
            "Complication panel bundle missing at %s; sidebar panel not registered",
            bundle,
        )
        return

    # Before the folder is served, and again on every reload, so a panel
    # update brings its compressed copies with it.
    written = await hass.async_add_executor_job(_write_gzip_siblings, _frontend_dir())
    if written:
        _LOGGER.debug("Wrote %d gzip copies of the HouseLit panel", written)

    flag = f"{DOMAIN}_static_registered"
    if not hass.data.get(flag):
        if not await _async_serve_bundle_directory(hass):
            return
        hass.data[flag] = True

    # Cache-bust on the bundle's own content, not the integration version: a
    # dev deploy that only touches the JS would otherwise serve the browser's
    # stale copy until the next version bump.
    digest = await hass.async_add_executor_job(_bundle_digest, bundle)

    # Load the icon with the Home Assistant shell so it is available on pages
    # that have not loaded the panel bundle.
    icon_script = _frontend_dir() / _SIDEBAR_ICON_SCRIPT
    try:
        icon_digest = await hass.async_add_executor_job(_bundle_digest, icon_script)
        icon_url = f"{_STATIC_URL}/{_SIDEBAR_ICON_SCRIPT}?v={icon_digest}"
        sidebar_icon = "houselit:eave-fold"
    except OSError:
        _LOGGER.warning("HouseLit sidebar icon script unavailable at %s", icon_script)
        icon_url = None
        sidebar_icon = "mdi:home-lightbulb"

    _set_sidebar_icon_url(hass, icon_url)

    # `panel_custom.async_register_panel` raises ValueError when the path is
    # already registered, so drop the previous registration first. A second
    # `async_setup_entry` without an intervening unload (a reload that failed
    # halfway, a second config entry) would otherwise fail setup over a
    # sidebar entry. The try/except is the belt to that brace: whatever else
    # panel registration ever refuses, it must not be what stops the watch
    # from talking to Home Assistant.
    frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    try:
        await panel_custom.async_register_panel(
            hass,
            webcomponent_name=_WEBCOMPONENT,
            frontend_url_path=PANEL_URL_PATH,
            module_url=f"{_STATIC_URL}/{_BUNDLE_NAME}?v={version}-{digest}",
            sidebar_title="HouseLit",
            sidebar_icon=sidebar_icon,
            # Every signed-in user, so each household member can look after
            # their own devices. What each command allows is decided per
            # command (see panel_access.py), not here.
            require_admin=False,
            config={"version": version},
        )
    except ValueError as err:
        _set_sidebar_icon_url(hass, None)
        _LOGGER.warning("HouseLit sidebar panel not registered: %s", err)


def async_remove_panel(hass: HomeAssistant) -> None:
    frontend.async_remove_panel(hass, PANEL_URL_PATH)
    _set_sidebar_icon_url(hass, None)
